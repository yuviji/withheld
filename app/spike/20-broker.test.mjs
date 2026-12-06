// The broker's refusal paths that a live run can't produce on demand. Run: node --test 20-broker.test.mjs
// Fault injection, NOT gate evidence: a local relay passes every call to the real registry and alters one answer.
// Payments are really signed by #1735's wallet, but none should be co-signed or sent, so this spends nothing.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { AccountAddress } from '@concordium/web-sdk';
import { decodePaymentSignatureHeader, encodePaymentSignatureHeader } from '@x402/core/http';
import { account, post, signDeposit, startBroker } from './deposit-harness.mjs';
import { REGISTRY } from './mcp.mjs';
import { addressOf } from './registry.mjs';

const AGENT = 1735;
const AMOUNT = '1000000';
const INDEXER = 'https://agent-registry-indexer.concordium.com';
let alter; // (toolName or indexer path, answer, nthCallOfThatTool) => answer
let calls;
let relay;
let broker;
let walletBefore;

before(async () => {
  relay = http.createServer(async (req, res) => {
    if (req.method === 'GET') {
      const name = req.url.split('?')[0];
      const answer = await (await fetch(`${INDEXER}${req.url}`)).json();
      calls[name] = (calls[name] ?? 0) + 1;
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(alter(name, answer, calls[name])));
      return;
    }
    let body = '';
    for await (const chunk of req) body += chunk;
    const { name } = JSON.parse(body).params;
    const real = await fetch(`${REGISTRY}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: req.headers.accept }, body });
    const reply = await real.json();
    calls[name] = (calls[name] ?? 0) + 1;
    const answer = reply.result.structuredContent ?? JSON.parse(reply.result.content[0].text);
    reply.result = { content: [{ type: 'text', text: JSON.stringify(alter(name, answer, calls[name])) }] };
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(reply));
  });
  await new Promise((r) => relay.listen(0, '127.0.0.1', r));
  process.env.REGISTRY_URL = `http://127.0.0.1:${relay.address().port}`;
  process.env.INDEXER_URL = process.env.REGISTRY_URL;
  broker = await startBroker(AMOUNT);
  walletBefore = await account(addressOf('owner-wallet'));
});
beforeEach(() => {
  calls = {};
  alter = (_, answer) => answer;
});
after(async () => {
  broker?.stop();
  relay.closeAllConnections();
  relay.close();
  assert.equal(broker.signatures(), 0);
  assert.equal(broker.submissions(), 0);
  assert.deepEqual(await account(addressOf('owner-wallet')), walletBefore);
});

// The broker reads the registry three times: for the unpaid request, for the paid one, and just before signing.
async function refusedAt(stage, failed, change = (_, answer) => answer, tamper = (headers) => headers) {
  const { headers } = await signDeposit(AGENT, 'owner-wallet', AMOUNT);
  alter = change;
  const { status, body } = await post(AGENT, await tamper(headers));
  assert.equal(status, 403, JSON.stringify(body));
  assert.equal(body.stage, stage);
  assert.deepEqual(body.failed, failed);
  assert.equal(body.brokerSignature, null);
}

test('the unpaid request: the payment checks did not run, so they are neither passes nor refusals', async () => {
  alter = (name, answer) => (name === 'is_active' ? { exists: true, status: 'Revoked', active: false } : answer);
  const { status, body } = await post(AGENT);
  assert.equal(status, 403, JSON.stringify(body));
  assert.deepEqual(body.failed, ['status']);
  for (const name of ['payer', 'walletAgents', 'memo']) assert.equal(body.checks[name].ok, null, name);
  assert.equal(body.checks.owner.ok, true);
});

test('a revoke that lands after the first check is caught just before signing', () => refusedAt(
  'before-signing', ['status'],
  (name, answer, n) => (name === 'is_active' && n === 3 ? { exists: true, status: 'Revoked', active: false } : answer),
));
test('a wallet change that lands after the first check is caught just before signing', () => refusedAt(
  'before-signing', ['payer'],
  (name, answer, n) => (name === 'get_agent_wallet' && n === 3 ? { agent_wallet: addressOf('agent') } : answer),
));
test('an agent owned by someone other than the client on file', () => refusedAt(
  'on-request', ['owner'],
  (name, answer) => (name === 'agent_of' ? { ...answer, owner_account: addressOf('agent') } : answer),
));
test('a card that no longer matches its on-chain hash', () => refusedAt(
  'on-request', ['card'],
  (name, answer) => (name === 'verify_agent_card' ? { ...answer, match: false } : answer),
));
test('an agent with no card', () => refusedAt(
  'on-request', ['card'],
  (name, answer) => (name === 'verify_agent_card' ? { on_chain_uri: null, on_chain_hash_hex: null, match: null } : answer),
));
test('a registry answer the broker cannot read', () => refusedAt(
  'on-request', ['registry'],
  (name, answer) => (name === 'get_agent_wallet' ? null : answer),
));

// Wallet binding: these edit rows of the indexer's agent list.
const onList = (edit, from = 1) => (name, answer, n) => (name === '/agents' && n >= from ? { ...answer, agents: answer.agents.map(edit) } : answer);
const bindAgent = (id, change) => (a) => (a.token_id === id ? { ...a, ...change } : a);

test('another Active agent has the same wallet', () => refusedAt(
  'on-request', ['walletAgents'], onList(bindAgent(1737, { status: 'Active' })),
));
test('another Active agent has the same wallet under a different address of that account', () => refusedAt(
  'on-request', ['walletAgents'],
  onList(bindAgent(0, { status: 'Active', agent_wallet: AccountAddress.getAlias(AccountAddress.fromBase58(addressOf('owner-wallet')), 7).address })),
));
test('another Active agent takes the wallet after the first check', async () => {
  const pages = Math.ceil((await (await fetch(`${INDEXER}/agents?network=testnet&limit=1`)).json()).total / 500);
  await refusedAt('before-signing', ['walletAgents'], onList(bindAgent(1737, { status: 'Active' }), pages + 1));
});
test('an agent list with a missing page', () => refusedAt(
  'on-request', ['registry'], (name, answer) => (name === '/agents' ? { ...answer, agents: answer.agents.slice(1) } : answer),
));
test('an indexer that answers for another network', () => refusedAt(
  'on-request', ['registry'], onList((a) => ({ ...a, network: 'devnet' })),
));

// The signed memo.
const edit = (headers, change) => {
  const payment = decodePaymentSignatureHeader(headers['PAYMENT-SIGNATURE']);
  change(payment);
  return { 'PAYMENT-SIGNATURE': encodePaymentSignatureHeader(payment) };
};
test('a payment whose memo was signed for an older reference', async () => {
  const older = await signDeposit(AGENT, 'owner-wallet', AMOUNT);
  const { signedTransaction } = decodePaymentSignatureHeader(older.headers['PAYMENT-SIGNATURE']).payload;
  await refusedAt('on-request', ['memo'], undefined, (headers) => edit(headers, (p) => { p.payload.signedTransaction = signedTransaction; }));
});
test('a payment with no memo', () => refusedAt(
  'on-request', ['memo'], undefined,
  (headers) => edit(headers, ({ payload: { signedTransaction: tx } }) => {
    tx.payload.type = 'transfer';
    delete tx.payload.memo;
  }),
));
test('a reference works for one paid attempt only', () => refusedAt(
  'on-request', ['memo'], undefined,
  async (headers) => {
    alter = onList(bindAgent(1737, { status: 'Active' }));
    const first = await post(AGENT, headers);
    assert.deepEqual(first.body.failed, ['walletAgents']);
    alter = (_, answer) => answer;
    return headers;
  },
));
test('a memo rewritten to the right reference no longer matches the signature', async () => {
  const older = await signDeposit(AGENT, 'owner-wallet', AMOUNT);
  const fresh = await signDeposit(AGENT, 'owner-wallet', AMOUNT);
  const { memo } = decodePaymentSignatureHeader(fresh.headers['PAYMENT-SIGNATURE']).payload.signedTransaction.payload;
  const { status } = await post(AGENT, edit(older.headers, (p) => {
    p.accepted = decodePaymentSignatureHeader(fresh.headers['PAYMENT-SIGNATURE']).accepted;
    p.payload.signedTransaction.payload.memo = memo;
  }));
  assert.equal(status, 402); // x402's own answer to an invalid signature
});

// End to end, on testnet: starts the facilitator and two resource servers (one gated on a Revoked agent, one on an Active
// agent), signs ONE payment from the agent account, and sends that same payment to both. Spends 0.01 test CCD.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import readline from 'node:readline';
import { x402Client, x402HTTPClient } from '@x402/core/client';
import { explorerTx, proxyOk, readSecret } from './lib.mjs';
import { HttpsConcordiumScheme, loadAccount, NETWORK } from './x402-https.mjs';

const REVOKED = { port: 4404, tokenId: process.env.REVOKED_TOKEN_ID ?? '15' };
const ACTIVE = { port: 4403, tokenId: process.env.ACTIVE_TOKEN_ID ?? '1726' };
const url = ({ port }) => `http://127.0.0.1:${port}/fact`;

const children = [];
async function start(label, script, env = {}) {
  const child = spawn(process.execPath, [new URL(script, import.meta.url).pathname], {
    env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  children.push(child);
  const ready = new Promise((resolve) => {
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
      console.log(`[${label}] ${line}`);
      if (line.includes('ready')) resolve();
    });
  });
  const exited = once(child, 'exit').then(([code]) => { throw new Error(`${label} exited early (${code})`); });
  exited.catch(() => {});
  await Promise.race([ready, exited]);
}

const roles = ['agent', 'owner', 'sponsor'];
async function accounts() {
  const entries = await Promise.all(roles.map(async (role) => {
    const { finalizedBalance: b } = await proxyOk(`/v2/accBalance/${readSecret(`${role}.json`).address}`);
    return [role, { microCcd: BigInt(b.accountAmount), nextNonce: b.accountNonce }];
  }));
  return Object.fromEntries(entries);
}
function check(ok, label) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) process.exitCode = 1;
}

try {
  await start('facilitator', './10-facilitator.mjs');
  await start('revoked', './11-resource-server.mjs', { AGENT_TOKEN_ID: REVOKED.tokenId, PORT: String(REVOKED.port) });
  await start('active', './11-resource-server.mjs', { AGENT_TOKEN_ID: ACTIVE.tokenId, PORT: String(ACTIVE.port) });

  const core = new x402Client().register(NETWORK, new HttpsConcordiumScheme(loadAccount('agent')));
  core.setSpendControls({ allowedAssets: [{ network: NETWORK, asset: 'CCD', maxAmountPerPayment: '10000' }] });
  const client = new x402HTTPClient(core);

  const before = await accounts();

  const unpaidRevoked = await fetch(url(REVOKED));
  check(unpaidRevoked.status === 403, `revoked agent ${REVOKED.tokenId}, no payment: ${unpaidRevoked.status} ${await unpaidRevoked.text()}`);

  const unpaid = await fetch(url(ACTIVE));
  const required = client.getPaymentRequiredResponse((name) => unpaid.headers.get(name), await unpaid.json());
  check(unpaid.status === 402, `active agent ${ACTIVE.tokenId}, no payment: ${unpaid.status} ${JSON.stringify(required.accepts)}`);

  const payment = await client.createPaymentPayload(required);
  const { header, payload } = payment.payload.signedTransaction;
  console.log(`signed by agent: ${JSON.stringify({ header, payload })}`);
  const headers = client.encodePaymentSignatureHeader(payment);

  const paidRevoked = await fetch(url(REVOKED), { headers });
  check(paidRevoked.status === 403, `revoked agent ${REVOKED.tokenId}, valid payment attached: ${paidRevoked.status} ${await paidRevoked.text()}`);
  const { agent: afterRefusal } = await accounts();
  check(
    afterRefusal.nextNonce === before.agent.nextNonce && afterRefusal.microCcd === before.agent.microCcd,
    'refused payment took nothing from the agent account',
  );

  const forged = structuredClone(payment);
  forged.payload.senderPublicKey = loadAccount('owner').publicKey;
  const forgedRes = await fetch(url(ACTIVE), { headers: client.encodePaymentSignatureHeader(forged) });
  check(forgedRes.status === 402, `payment with someone else's public key: ${forgedRes.status} ${await forgedRes.text()}`);

  const started = Date.now();
  const paid = await fetch(url(ACTIVE), { headers });
  const body = await paid.text();
  const receipt = paid.headers.get('payment-response');
  const settlement = receipt && client.getPaymentSettleResponse((name) => paid.headers.get(name));
  check(paid.status === 200, `active agent ${ACTIVE.tokenId}, same payment: ${paid.status} ${body} in ${Date.now() - started} ms`);
  console.log(`settlement: ${JSON.stringify(settlement)}`);
  if (settlement?.success) {
    console.log(explorerTx(settlement.transaction));
    const after = await accounts();
    const change = Object.fromEntries(roles.map((r) => [r, Number(after[r].microCcd - before[r].microCcd)]));
    console.log(`balance change in microCCD: ${JSON.stringify(change)}`);
    check(change.agent === -10000 && change.owner === 10000 && change.sponsor < 0, 'agent paid only the price; sponsor paid the fee');

    const replay = await fetch(url(ACTIVE), { headers });
    check(replay.status === 402, `same payment sent again: ${replay.status}`);
  }
} finally {
  for (const child of children) child.kill();
}

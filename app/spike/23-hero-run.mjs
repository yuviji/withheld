// The hero run, on testnet, start to finish with no human step: one agent with its own payment wallet makes a deposit,
// its owner revokes it, and its next signed deposit is refused. Usage: node 23-hero-run.mjs <label> <walletRole>
// Like gate 5, the second payment is signed while the agent is still Active, so the revoke is the only thing that changes.
// Revoking is permanent: one run per agent. Writes ../gate5-hero-run.json (public data only), also when a step fails.
import fs from 'node:fs';
import { decodePaymentSignatureHeader } from '@x402/core/http';
import { account, check, isPayable, post, pt, signDeposit, startBroker } from './deposit-harness.mjs';
import { explorerTx, proxy, proxyOk, readSecret, sleep } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { addressOf, CIS8004, readRecord, recordFinal, saveRecord, signUpdate, submitRaw } from './registry.mjs';

const AMOUNT = '1000000';
const POLL_MS = 200;
const SETTLE_WAIT_MS = 20_000;
const OUR_OTHER_AGENTS = [1735, 1736, 1737, 1738, 1739];
const OUT = new URL('../gate5-hero-run.json', import.meta.url);

const [label, walletRole] = process.argv.slice(2);
const record = readRecord();
const { tokenId, badge } = record[`register${label}`] ?? {};
const card = record[`pinCard${label}`];
if (!card || !walletRole || OUR_OTHER_AGENTS.includes(tokenId)) throw new Error('usage: node 23-hero-run.mjs <label of a fresh agent> <walletRole>');
const revokeStep = `revoke${label}`;
if (record[revokeStep]) throw new Error(`agent ${tokenId} was already used for a run`);

const payer = addressOf(walletRole);
const brokerAddress = addressOf('sponsor');
const stamp = (ms) => ({ utc: new Date(ms).toISOString(), pt: `${pt(ms)} PT` });
const seconds = (from, to) => Number(((to - from) / 1000).toFixed(3));
const same = (a, b) => a.accNonce === b.accNonce && a.microCcd === b.microCcd;
const signatureHex = (byKey) => byKey?.[0]?.[0] ?? null;
const snapshot = async () => {
  const [payerWallet, broker] = await Promise.all([account(payer), account(brokerAddress)]);
  return { readAt: stamp(Date.now()), payerWallet, broker };
};
const registryState = async (id, itsBadge) => {
  const [isActive, { body }] = await Promise.all([mcp('is_active', { token_id: id }), checkBadge(itsBadge)]);
  return { readAt: stamp(Date.now()), is_active: isActive, badge_valid: body.badge_valid };
};
const must = (ok, message) => { if (!check(ok, message)) throw new Error(`stopped: ${message}`); };

const run = {
  network: 'Concordium testnet',
  agent: { name: card.name, id: tokenId, badge, badgeCheck: `https://agent-registry-mcp.concordium.com/v1/badge-check/${badge}`, cardUri: card.agentUri, cardSha256: card.sha256 },
  owner: addressOf('owner'),
  payerWallet: payer,
  broker: brokerAddress,
  amount: { ccd: Number(AMOUNT) / 1e6, microCcd: AMOUNT, asset: 'CCD (test)' },
  balances: {},
  registry: {},
};
const broker = await startBroker(AMOUNT);
try {
  console.log('\n0. Before');
  const wallets = await Promise.all([tokenId, ...OUR_OTHER_AGENTS].map(async (id) => [id, (await mcp('get_agent_wallet', { token_id: id })).agent_wallet]));
  run.registry.agentWallets = Object.fromEntries(wallets);
  must(wallets[0][1] === payer && wallets.slice(1).every(([, w]) => w !== payer), `${payer} is the wallet of agent ${tokenId} and of none of our other agents`);
  const servedCard = await (await fetch(card.agentUri)).json();
  must(servedCard.name === card.name, `the pinned card is served with the name "${servedCard.name}"`);
  run.registry.before = await registryState(tokenId, badge);
  run.registry.agent1735Before = await registryState(1735, record.registerA.badge);
  must(run.registry.before.is_active.active === true && run.registry.before.badge_valid === true, `agent ${tokenId} is active, badge_valid true`);
  run.balances.beforeAccepted = await snapshot();

  console.log('\n1. Deposit');
  const first = await signDeposit(tokenId, walletRole, AMOUNT);
  const accepted = await post(tokenId, first.headers);
  run.accepted = {
    sent: stamp(accepted.sentAt),
    answered: stamp(accepted.answeredAt),
    http: { status: accepted.status, body: accepted.body },
    agentSignatureHex: signatureHex(first.signatures.sender),
    brokerSignatureHex: signatureHex(accepted.body.brokerSignature),
    x402Payment: decodePaymentSignatureHeader(first.headers['PAYMENT-SIGNATURE']),
  };
  must(accepted.status === 200, `accepted: HTTP ${accepted.status} ${accepted.body.transaction}`);
  run.accepted.chain = await proxyOk(`/v0/submissionStatus/${accepted.body.transaction}`);
  must(run.accepted.chain.status === 'finalized' && run.accepted.chain.outcome === 'success', 'the deposit is finalized on chain');
  run.balances.afterAccepted = await snapshot();

  console.log('\n2. The agent signs its next deposit');
  const next = await signDeposit(tokenId, walletRole, AMOUNT);
  const nextSignedAt = Date.now();
  const payable = await isPayable(next.headers['PAYMENT-SIGNATURE'], next.accepts[0]);
  must(payable.isValid === true, 'x402 verify says that payment is valid, before the revoke');
  const signaturesBefore = broker.signatures();
  const submissionsBefore = broker.submissions();

  console.log('\n3. The owner revokes');
  const built = await mcp('build_revoke', { token_id: tokenId, reason: 'demo revoke', sender: addressOf('owner') });
  const { hash, raw } = await signUpdate('owner', built, CIS8004);
  saveRecord(revokeStep, { hash, sender: 'owner', receiveName: built.receive_name, parameterHex: built.parameter_hex, tokenId, badge });
  const revokeSubmittedAt = Date.now();
  run.revoke = { hash, submitted: stamp(revokeSubmittedAt) };
  await submitRaw(raw);
  let revokeFinalizedAt;
  while (!revokeFinalizedAt) {
    const { body } = await proxy(`/v0/submissionStatus/${hash}`);
    if (body?.status === 'finalized') {
      revokeFinalizedAt = Date.now();
      if (body.outcome !== 'success') throw new Error(`revoke failed: ${JSON.stringify(body)}`);
    } else if (Date.now() - revokeSubmittedAt > 120_000) throw new Error(`revoke ${hash} not finalized: ${JSON.stringify(body)}`);
    else await sleep(POLL_MS);
  }
  run.revoke.finalizedSeen = stamp(revokeFinalizedAt);

  console.log('\n4. The agent sends its next deposit');
  const refused = await post(tokenId, next.headers);
  run.refused = {
    signedByAgent: stamp(nextSignedAt),
    sent: stamp(refused.sentAt),
    answered: stamp(refused.answeredAt),
    http: { status: refused.status, body: refused.body },
    agentSignatureHex: signatureHex(next.signatures.sender),
    brokerSignatureHex: signatureHex(refused.body.brokerSignature),
    transactionHash: null,
    x402Payment: decodePaymentSignatureHeader(next.headers['PAYMENT-SIGNATURE']),
    x402VerifyBeforeRevoke: payable,
  };
  run.seconds = {
    revokeSubmittedToFinalizedSeen: seconds(revokeSubmittedAt, revokeFinalizedAt),
    revokeFinalizedSeenToRefusal: seconds(revokeFinalizedAt, refused.answeredAt),
    revokeSubmittedToRefusal: seconds(revokeSubmittedAt, refused.answeredAt),
  };
  // A revoked agent is also no longer an Active agent of its own wallet.
  check(refused.status === 403 && refused.body.failed?.join() === 'status,walletAgents', `refused: HTTP ${refused.status}, failed only: ${refused.body.failed}`);
  run.balances.afterRefusal = await snapshot();
  // Same payment, same checks as before the revoke, to show it had not expired or gone stale when the broker refused it.
  run.refused.x402VerifyAfterRefusal = await isPayable(next.headers['PAYMENT-SIGNATURE'], next.accepts[0]);
  check(run.refused.x402VerifyAfterRefusal.isValid === true, 'x402 verify still says the refused payment is valid');
  run.registry.after = await registryState(tokenId, badge);
  check(run.registry.after.is_active.active === false, `registry after: ${JSON.stringify(run.registry.after.is_active)}`);

  await sleep(Math.max(0, refused.answeredAt + SETTLE_WAIT_MS - Date.now()));
  run.balances.twentySecondsAfterRefusal = await snapshot();
  run.refused.brokerSignaturesMade = broker.signatures() - signaturesBefore;
  run.refused.transactionsSubmitted = broker.submissions() - submissionsBefore;
  check(run.refused.brokerSignatureHex === null && run.refused.brokerSignaturesMade === 0, 'the broker never signed the refused payment');
  check(run.refused.transactionsSubmitted === 0, 'nothing was submitted');
  const { afterAccepted, afterRefusal, twentySecondsAfterRefusal } = run.balances;
  for (const who of ['payerWallet', 'broker']) {
    run.refused[`${who}Unchanged`] = same(afterAccepted[who], afterRefusal[who]) && same(afterAccepted[who], twentySecondsAfterRefusal[who]);
    check(run.refused[`${who}Unchanged`], `${who} nonce and balance unchanged by the refusal: ${JSON.stringify(twentySecondsAfterRefusal[who])}`);
  }
  run.registry.agent1735After = await registryState(1735, record.registerA.badge);
  check(run.registry.agent1735After.is_active.active === true, 'agent 1735 is still active');
  run.revoke.costCcd = (await recordFinal(revokeStep, hash)).costCcd;

  // Block times come from the wallet proxy's account history, which has no entry for a credential deployment.
  const histories = await Promise.all([addressOf('owner'), payer].map((a) => proxyOk(`/v1/accTransactions/${a}?order=descending&limit=20`)));
  const history = histories.flatMap((h) => h.transactions);
  run.payerWalletHistory = histories[1].transactions.map((t) => ({ hash: t.transactionHash, events: t.details.events, outcome: t.details.outcome }));
  const hashes = {
    walletDeployment: readSecret(`${walletRole}.json`).deployTx,
    funding: record[`fund-${walletRole}`].hash,
    register: record[`register${label}`].hash,
    setAgentWallet: record[`setAgentWallet${label}-${walletRole}`].hash,
    setAgentURI: card.hash,
    acceptedDeposit: accepted.body.transaction,
    revoke: hash,
  };
  run.transactions = {};
  for (const [name, txHash] of Object.entries(hashes)) {
    const { status, outcome } = await proxyOk(`/v0/submissionStatus/${txHash}`);
    const blockTime = history.find((t) => t.transactionHash === txHash)?.blockTime;
    run.transactions[name] = { hash: txHash, status, outcome, blockTime: blockTime ? stamp(Math.round(blockTime * 1000)) : null, ccdscan: explorerTx(txHash) };
    check(status === 'finalized' && outcome === 'success', `${name} ${txHash} ${status}/${outcome}`);
  }
  console.log(JSON.stringify(run.seconds));
} catch (err) {
  run.error = err.stack;
  throw err;
} finally {
  broker.stop();
  run.passed = !run.error && process.exitCode === undefined;
  fs.writeFileSync(OUT, `${JSON.stringify(run, null, 2)}\n`);
}

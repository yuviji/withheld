// Times revoke-to-refusal on the broker as it is now, on testnet, one fresh agent per run. Usage: node 25-retiming.mjs <label> <walletRole>
// Same order as 23-hero-run.mjs: deposit accepted, next deposit signed while still Active, owner revokes, that deposit sent and refused.
// Revoking is permanent: one run per agent. Adds to retiming-runs.json (public data only), also when a step fails.
import fs from 'node:fs';
import { account, check, isPayable, post, pt, signDeposit, startBroker } from './deposit-harness.mjs';
import { explorerTx, proxy, proxyOk, sleep } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { addressOf, CIS8004, readRecord, recordFinal, saveRecord, signUpdate, submitRaw } from './registry.mjs';
import { activeAgentsOf } from './wallet-binding.mjs';

const AMOUNT = '1000000';
const POLL_MS = 200;
const SETTLE_WAIT_MS = 20_000; // longer than any deposit took to finalize, so a hidden payment would show up
const NEVER_REVOKE = 1735;
const OUT = new URL('./retiming-runs.json', import.meta.url);

const [label, walletRole] = process.argv.slice(2);
const record = readRecord();
const { tokenId, badge } = record[`register${label}`] ?? {};
const card = record[`pinCard${label}`];
if (!card || !walletRole || tokenId === NEVER_REVOKE) throw new Error('usage: node 25-retiming.mjs <label of a fresh agent> <walletRole>');
const revokeStep = `revoke${label}`;
const runs = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
if (record[revokeStep] || runs[label]) throw new Error(`agent ${tokenId} was already used for a run`);

const payer = addressOf(walletRole);
const owner = addressOf('owner');
const brokerAddress = addressOf('sponsor');
const stamp = (ms) => ({ pt: `${pt(ms)} PT`, utc: new Date(ms).toISOString() });
const seconds = (from, to) => Number(((to - from) / 1000).toFixed(3));
const must = (ok, message) => { if (!check(ok, message)) throw new Error(`stopped: ${message}`); };
const same = (a, b) => a.accNonce === b.accNonce && a.microCcd === b.microCcd;
const snapshot = async () => {
  const [wallet, broker] = await Promise.all([account(payer), account(brokerAddress)]);
  return { readAt: stamp(Date.now()), wallet, broker };
};
const registryState = async (id, itsBadge) => ({
  status: (await mcp('is_active', { token_id: id })).status, badge_valid: (await checkBadge(itsBadge)).body.badge_valid,
});

// The real moment lies between the last request that still said "not finalized" and the answer that said it was.
async function seeFinalized(hash) {
  const deadline = Date.now() + 120_000;
  let notYetAskedAt = null;
  for (;;) {
    const askedAt = Date.now();
    const { body } = await proxy(`/v0/submissionStatus/${hash}`);
    if (body?.status === 'finalized') return { at: Date.now(), notYetAskedAt, outcome: body.outcome };
    if (Date.now() > deadline) throw new Error(`${hash} not finalized: ${JSON.stringify(body)}`);
    notYetAskedAt = askedAt;
    await sleep(POLL_MS);
  }
}
const seen = ({ at, notYetAskedAt }) => ({ ...stamp(at), lastPollNotFinalizedUtc: notYetAskedAt && new Date(notYetAskedAt).toISOString() });

const run = {
  network: 'Concordium testnet', agentId: tokenId, agentName: card.name, badge, wallet: payer, owner, broker: brokerAddress, amountMicroCcd: AMOUNT,
};
let sawSubmission;
const depositFinalized = new Promise((resolve) => { sawSubmission = resolve; }).then(seeFinalized);
depositFinalized.catch(() => {}); // awaited below, after the 200
const broker = await startBroker(AMOUNT, (hash) => sawSubmission(hash));
const brokerSteps = (from) => broker.events.slice(from).map(({ at, event, stage, status }) => ({ at, event, stage, status }));
try {
  console.log('\n0. Before');
  run.before = {
    registry: await registryState(tokenId, badge),
    agent1735: await registryState(NEVER_REVOKE, record.registerA.badge),
    activeAgentsOfWallet: (await activeAgentsOf(payer)).agentIds,
    balances: await snapshot(),
  };
  must(run.before.registry.status === 'Active' && run.before.registry.badge_valid === true, `agent ${tokenId} is Active with badge_valid true`);
  must(run.before.activeAgentsOfWallet.join() === String(tokenId), `${payer} belongs to one Active agent: ${run.before.activeAgentsOfWallet}`);

  console.log('\n1. First deposit');
  const first = await signDeposit(tokenId, walletRole, AMOUNT);
  const acceptedFrom = broker.events.length;
  const accepted = await post(tokenId, first.headers);
  run.accepted = {
    sent: stamp(accepted.sentAt), answered: stamp(accepted.answeredAt), status: accepted.status, body: accepted.body,
  };
  must(accepted.status === 200, `accepted: HTTP ${accepted.status} ${accepted.body.transaction}`);
  const depositSeen = await depositFinalized;
  const chain = await proxyOk(`/v0/submissionStatus/${accepted.body.transaction}`);
  Object.assign(run.accepted, {
    transaction: accepted.body.transaction, explorer: explorerTx(accepted.body.transaction), finalizedSeen: seen(depositSeen), chain,
    brokerSteps: brokerSteps(acceptedFrom),
    secondsSentToHttp200: seconds(accepted.sentAt, accepted.answeredAt),
    secondsSentToFinalizedSeen: seconds(accepted.sentAt, depositSeen.at),
  });
  must(chain.status === 'finalized' && chain.outcome === 'success' && chain.sender === payer && chain.amount === AMOUNT, 'the first deposit is finalized on chain');

  console.log('\n2. The agent signs its next deposit while still Active');
  const next = await signDeposit(tokenId, walletRole, AMOUNT);
  const nextSignedAt = Date.now();
  const payable = await isPayable(next.headers['PAYMENT-SIGNATURE'], next.accepts[0]);
  must(payable.isValid === true, 'x402 alone calls the next payment valid, before the revoke');
  run.beforeRevoke = await snapshot();
  const [signatures, submissions] = [broker.signatures(), broker.submissions()];

  console.log('\n3. The owner revokes');
  const built = await mcp('build_revoke', { token_id: tokenId, reason: 'timing test', sender: owner });
  const { hash, raw } = await signUpdate('owner', built, CIS8004);
  saveRecord(revokeStep, { hash, sender: 'owner', receiveName: built.receive_name, parameterHex: built.parameter_hex, tokenId, badge });
  const revokeSentAt = Date.now();
  await submitRaw(raw);
  const revokeTakenAt = Date.now();
  const revokeSeen = await seeFinalized(hash);

  // Nothing between seeing the revoke finalized and sending the deposit, so the two times below measure only the broker.
  const refusedFrom = broker.events.length;
  const refused = await post(tokenId, next.headers);
  console.log('\n4. The next deposit was sent as soon as the revoke was seen finalized');
  run.revoke = {
    transaction: hash, explorer: explorerTx(hash), submitted: stamp(revokeSentAt), takenByWalletProxy: stamp(revokeTakenAt),
    finalizedSeen: seen(revokeSeen), outcome: revokeSeen.outcome,
    secondsSubmittedToFinalizedSeen: seconds(revokeSentAt, revokeSeen.at),
  };
  must(revokeSeen.outcome === 'success', 'the revoke is finalized');
  run.refused = {
    signedByAgent: stamp(nextSignedAt), sent: stamp(refused.sentAt), answered: stamp(refused.answeredAt), status: refused.status, body: refused.body,
    agentSignature: next.signatures.sender[0][0], x402VerifyBeforeRevoke: payable,
    secondsRevokeSubmittedToAnswer: seconds(revokeSentAt, refused.answeredAt),
    secondsRevokeFinalizedSeenToAnswer: seconds(revokeSeen.at, refused.answeredAt),
    secondsPostToAnswer: seconds(refused.sentAt, refused.answeredAt),
  };
  // A revoked agent is also no longer an Active agent of its own wallet.
  check(refused.status === 403 && refused.body.failed?.join() === 'status,walletAgents', `refused: HTTP ${refused.status}, failed only: ${refused.body.failed}`);
  const after = await snapshot();
  run.refused.x402VerifyAfter = await isPayable(next.headers['PAYMENT-SIGNATURE'], next.accepts[0]);
  check(run.refused.x402VerifyAfter.isValid === true, 'x402 alone still calls the refused payment valid, so it had not expired');
  await sleep(Math.max(0, refused.answeredAt + SETTLE_WAIT_MS - Date.now()));
  const later = await snapshot();
  Object.assign(run.refused, {
    brokerSteps: brokerSteps(refusedFrom),
    balancesRightAfter: after, balances20sLater: later,
    walletUnchanged: [after, later].every((s) => same(s.wallet, run.beforeRevoke.wallet)),
    brokerAccountUnchanged: [after, later].every((s) => same(s.broker, run.beforeRevoke.broker)),
    brokerSignatures: broker.signatures() - signatures, submissions: broker.submissions() - submissions,
  });
  check(run.refused.walletUnchanged && run.refused.brokerAccountUnchanged, `wallet and broker unchanged by the refusal: ${JSON.stringify(later.wallet)}`);
  check(refused.body.brokerSignature === null && run.refused.brokerSignatures === 0 && run.refused.submissions === 0, 'no broker signature, nothing submitted');

  run.after = { registry: await registryState(tokenId, badge), agent1735: await registryState(NEVER_REVOKE, record.registerA.badge) };
  check(run.after.registry.status === 'Revoked' && run.after.agent1735.status === 'Active', `agent ${tokenId} is Revoked, agent ${NEVER_REVOKE} is still Active`);
  run.revoke.costCcd = (await recordFinal(revokeStep, hash)).costCcd;
  const histories = await Promise.all([owner, payer].map((a) => proxyOk(`/v1/accTransactions/${a}?order=descending&limit=20`)));
  const blockTime = (tx) => stamp(Math.round(histories.flatMap((h) => h.transactions).find((t) => t.transactionHash === tx).blockTime * 1000));
  run.accepted.blockTime = blockTime(accepted.body.transaction);
  run.revoke.blockTime = blockTime(hash);
  const { accepted: a, refused: r } = run;
  console.log({ sentTo200: a.secondsSentToHttp200, sentToFinalized: a.secondsSentToFinalizedSeen, revokeTo403: r.secondsRevokeSubmittedToAnswer, finalizedTo403: r.secondsRevokeFinalizedSeenToAnswer, postTo403: r.secondsPostToAnswer });
} catch (err) {
  run.error = err.message;
  throw err;
} finally {
  broker.stop();
  run.passed = !run.error && process.exitCode === undefined;
  runs[label] = run;
  fs.writeFileSync(OUT, `${JSON.stringify(runs, null, 1)}\n`);
}

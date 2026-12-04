// Gate 5, on testnet, one agent per run: deposit accepted, owner revokes, next deposit refused. Usage: node 22-gate5.mjs <D|E|F>
// The second payment is signed while the agent is still Active, so the revoke is the only thing that can change the broker's answer.
// Revoking is permanent. Never touches #1735. Writes gate5-runs.json (public data only).
import fs from 'node:fs';
import { x402Facilitator } from '@x402/core/facilitator';
import { decodePaymentSignatureHeader } from '@x402/core/http';
import { ExactConcordiumScheme as ExactFacilitator } from '@x402/concordium/exact/facilitator';
import { account, check, post, pt, signDeposit, startBroker } from './deposit-harness.mjs';
import { proxy, proxyOk, sleep } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { addressOf, CIS8004, readRecord, recordFinal, saveRecord, signUpdate, submitRaw } from './registry.mjs';
import { httpsFacilitatorSigner, loadAccount, NETWORK } from './x402-https.mjs';

const AMOUNT = '1000000';
const POLL_MS = 200;
const SETTLE_WAIT_MS = 20_000; // longer than any deposit took to finalize, so a hidden payment would show up
const OUT = new URL('./gate5-runs.json', import.meta.url);

const label = process.argv[2];
const { tokenId, badge } = readRecord()[`register${label}`] ?? {};
if (!tokenId || tokenId === 1735) throw new Error('usage: node 22-gate5.mjs <label of a registered test agent>');
const step = `revoke${label}`;
if (readRecord()[step]) throw new Error(`agent ${tokenId} was already used for a run`);

const runs = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const run = { agentId: tokenId, badge, amountMicroCcd: AMOUNT };
runs[label] = run;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const snapshot = async () => ({ wallet: await account(addressOf('owner-wallet')), broker: await account(addressOf('sponsor')) });

// Read-only: would this payment pass every x402 check? This copy has no key to sign with.
async function isPayable(paymentHeader, requirements) {
  const signer = httpsFacilitatorSigner({ address: addressOf('sponsor') });
  const facilitator = new x402Facilitator().register(NETWORK, new ExactFacilitator({ signer }));
  const payment = decodePaymentSignatureHeader(paymentHeader);
  await signer.confirmSenderKey(payment.payload.signedTransaction.header.sender, payment.payload.senderPublicKey);
  return facilitator.verify(payment, requirements);
}

const broker = await startBroker(AMOUNT);
try {
  const badgeBefore = await checkBadge(badge);
  run.badgeValidBefore = badgeBefore.body.badge_valid;
  check(run.badgeValidBefore === true, `agent ${tokenId} starts with badge_valid true`);

  console.log('\n1. First deposit');
  run.start = await snapshot();
  const first = await signDeposit(tokenId, 'owner-wallet', AMOUNT);
  const accepted = await post(tokenId, first.headers);
  run.accepted = {
    sentAt: pt(accepted.sentAt), answeredAt: pt(accepted.answeredAt), status: accepted.status, body: accepted.body, agentSignature: first.signatures,
  };
  if (!check(accepted.status === 200, `accepted: ${accepted.status} ${accepted.body.transaction}`)) throw new Error('no accepted deposit, so nothing is revoked');
  run.accepted.chain = await proxyOk(`/v0/submissionStatus/${accepted.body.transaction}`);
  check(run.accepted.chain.status === 'finalized' && run.accepted.chain.outcome === 'success', 'first deposit finalized on chain');

  console.log('\n2. The agent signs the next deposit while still Active');
  const next = await signDeposit(tokenId, 'owner-wallet', AMOUNT);
  const payable = await isPayable(next.headers['PAYMENT-SIGNATURE'], next.accepts[0]);
  if (!check(payable.isValid === true, `the next payment is valid before the revoke: ${JSON.stringify(payable)}`)) throw new Error('second payment is not valid');
  run.beforeRevoke = await snapshot();
  const signaturesBefore = broker.signatures();
  const submissionsBefore = broker.submissions();

  console.log('\n3. The owner revokes');
  const built = await mcp('build_revoke', { token_id: tokenId, reason: 'gate 5 test', sender: addressOf('owner') });
  const { hash, raw } = await signUpdate('owner', built, CIS8004);
  saveRecord(step, { hash, sender: 'owner', receiveName: built.receive_name, parameterHex: built.parameter_hex, tokenId, badge });
  const revokeSentAt = Date.now();
  await submitRaw(raw);
  let finalizedAt;
  while (!finalizedAt) {
    const { body } = await proxy(`/v0/submissionStatus/${hash}`);
    if (body?.status === 'finalized') {
      finalizedAt = Date.now();
      if (body.outcome !== 'success') throw new Error(`revoke failed: ${JSON.stringify(body)}`);
    } else if (Date.now() - revokeSentAt > 120_000) throw new Error(`revoke ${hash} not finalized`);
    else await sleep(POLL_MS);
  }

  console.log('\n4. The next deposit, sent as soon as the revoke is seen finalized');
  const refused = await post(tokenId, next.headers);
  const seconds = (from, to) => Number(((to - from) / 1000).toFixed(3));
  run.revoke = { hash, sentAt: pt(revokeSentAt), finalizedSeenAt: pt(finalizedAt), secondsToFinalized: seconds(revokeSentAt, finalizedAt) };
  run.refused = {
    sentAt: pt(refused.sentAt), answeredAt: pt(refused.answeredAt), status: refused.status, body: refused.body, agentSignature: next.signatures,
    secondsFromRevokeFinalizedSeen: seconds(finalizedAt, refused.answeredAt),
    secondsFromRevokeSent: seconds(revokeSentAt, refused.answeredAt),
  };
  check(refused.status === 403 && refused.body.failed?.includes('status'), `refused: ${refused.status} failed=${refused.body.failed} brokerSignature=${refused.body.brokerSignature}`);
  const unpaid = await post(tokenId);
  run.refused.unpaidRequestAfterwards = unpaid.status;
  check(unpaid.status === 403, `a new request without payment: ${unpaid.status}`);

  await sleep(SETTLE_WAIT_MS);
  run.afterRefusal = { waitedMs: SETTLE_WAIT_MS, ...(await snapshot()) };
  run.refused.brokerSignatures = broker.signatures() - signaturesBefore;
  run.refused.submissions = broker.submissions() - submissionsBefore;
  check(run.refused.brokerSignatures === 0 && run.refused.submissions === 0, 'no broker signature and nothing submitted');
  check(same(run.beforeRevoke.wallet, run.afterRefusal.wallet), `wallet unchanged: ${JSON.stringify(run.afterRefusal.wallet)}`);
  check(same(run.beforeRevoke.broker, run.afterRefusal.broker), `broker account unchanged: ${JSON.stringify(run.afterRefusal.broker)}`);

  const { costCcd } = await recordFinal(step, hash);
  const agent = await mcp('agent_of', { token_id: tokenId });
  const badgeAfter = await checkBadge(badge);
  run.revoke.costCcd = costCcd;
  run.registryAfter = {
    status: agent.status, revokedAt: agent.revoked_at, agentWallet: agent.agent_wallet,
    checkBadgeHttp: badgeAfter.status, badgeValid: badgeAfter.body.badge_valid,
  };
  console.log(JSON.stringify({ revoke: run.revoke, registryAfter: run.registryAfter }, null, 1));
  console.log(`revoke seen finalized to 403: ${run.refused.secondsFromRevokeFinalizedSeen} s; revoke sent to 403: ${run.refused.secondsFromRevokeSent} s`);
} catch (err) {
  run.error = err.message;
  throw err;
} finally {
  broker.stop();
  run.passed = !run.error && process.exitCode === undefined;
  fs.writeFileSync(OUT, `${JSON.stringify(runs, null, 2)}\n`);
}

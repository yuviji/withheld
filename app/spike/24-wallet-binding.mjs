// The shared-wallet test, on testnet. Agent B is Active with #1735's wallet. Usage: node 24-wallet-binding.mjs <label of B>
// While both are Active, the broker refuses a signed deposit that names either one. After B is revoked, a payment signed for B
// is still refused when sent as #1735, and #1735's own deposit is accepted.
// Revokes B for good, never #1735. Spends 1 test CCD plus fees. Writes wallet-binding-run.json (public data only), also when a step fails.
import fs from 'node:fs';
import { decodePaymentSignatureHeader, encodePaymentSignatureHeader } from '@x402/core/http';
import { account, check, isPayable, post, pt, signDeposit, startBroker } from './deposit-harness.mjs';
import { proxyOk, sleep } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { addressOf, badgeOf, readRecord, sendOnce } from './registry.mjs';
import { activeAgentsOf } from './wallet-binding.mjs';

const A = 1735;
const REVOKED = [1737, 1738, 1739];
const ROLE = 'owner-wallet';
const AMOUNT = '1000000';
const SETTLE_WAIT_MS = 20_000; // longer than any deposit took to finalize, so a hidden payment would show up
const OUT = new URL('./wallet-binding-run.json', import.meta.url);

const label = process.argv[2];
const record = readRecord();
const { tokenId: B, badge } = record[`register${label}`] ?? {};
if (!B || B === A || REVOKED.includes(B) || record[`revoke${label}`]) throw new Error('usage: node 24-wallet-binding.mjs <label of a fresh agent with the shared wallet>');

const wallet = addressOf(ROLE);
const stamp = (ms) => ({ pt: `${pt(ms)} PT`, utc: new Date(ms).toISOString() });
const same = (a, b) => a.accNonce === b.accNonce && a.microCcd === b.microCcd;
const must = (ok, message) => { if (!check(ok, message)) throw new Error(`stopped: ${message}`); };
const snapshot = async () => {
  const [payer, broker] = await Promise.all([account(wallet), account(addressOf('sponsor'))]);
  return { readAt: stamp(Date.now()), payer, broker };
};
const bindings = async (ids) => ({
  readAt: stamp(Date.now()),
  fromNode: Object.fromEntries(await Promise.all(ids.map(async (id) => [id, {
    status: (await mcp('is_active', { token_id: id })).status, wallet: (await mcp('get_agent_wallet', { token_id: id })).agent_wallet,
  }]))),
  activeAgentsOfWallet: await activeAgentsOf(wallet),
});

const broker = await startBroker(AMOUNT);
const run = { network: 'Concordium testnet', agentA: A, agentB: B, badgeB: badge, wallet, broker: addressOf('sponsor'), amountMicroCcd: AMOUNT };

// Sends a signed payment that has to be refused, and reads the accounts before, right after and 20 s later.
async function refused(name, agentId, payment, failed) {
  const payable = await isPayable(payment.headers['PAYMENT-SIGNATURE'], payment.accepts[0]);
  must(payable.isValid === true, 'x402 alone calls this payment valid');
  const before = await snapshot();
  const [signatures, submissions] = [broker.signatures(), broker.submissions()];
  const answer = await post(agentId, payment.headers);
  const after = await snapshot();
  await sleep(SETTLE_WAIT_MS);
  const later = await snapshot();
  run[name] = {
    namedAgent: agentId, sentAt: stamp(answer.sentAt), answeredAt: stamp(answer.answeredAt), ms: answer.answeredAt - answer.sentAt,
    status: answer.status, body: answer.body, x402VerifyBefore: payable,
    walletSignature: payment.signatures.sender[0][0], brokerSignatures: broker.signatures() - signatures, submissions: broker.submissions() - submissions,
    before, after, later,
  };
  must(answer.status === 403 && answer.body.failed.join() === failed && answer.body.brokerSignature === null, `#${agentId}: HTTP ${answer.status}, failed only: ${answer.body.failed}`);
  must(run[name].brokerSignatures === 0 && run[name].submissions === 0, 'no broker signature, nothing submitted');
  must([after, later].every((s) => same(s.payer, before.payer) && same(s.broker, before.broker)), `wallet and broker unchanged: ${JSON.stringify(later.payer)}`);
}

try {
  console.log('\n1. Who has the wallet now');
  run.bindingsBefore = await bindings([A, ...REVOKED, B]);
  const { fromNode, activeAgentsOfWallet } = run.bindingsBefore;
  must(Object.values(fromNode).every((a) => a.wallet === wallet), `all five agents show ${wallet}`);
  must([A, B].every((id) => fromNode[id].status === 'Active') && REVOKED.every((id) => fromNode[id].status === 'Revoked'), `#${A} and #${B} are Active, the rest Revoked`);
  must(activeAgentsOfWallet.agentIds.join() === `${A},${B}`, `Active agents of the wallet: ${activeAgentsOfWallet.agentIds}`);
  run.badgeValidBefore = { [A]: (await checkBadge(await badgeOf(A))).body.badge_valid, [B]: (await checkBadge(badge)).body.badge_valid };
  must(run.badgeValidBefore[A] === true && run.badgeValidBefore[B] === true, 'badge_valid is true for both');

  console.log(`\n2. Both Active: a signed deposit that names #${B}`);
  await refused('refusedNamingB', B, await signDeposit(B, ROLE, AMOUNT), 'walletAgents');
  console.log(`\n3. Both Active: a signed deposit that names #${A}`);
  await refused('refusedNamingA', A, await signDeposit(A, ROLE, AMOUNT), 'walletAgents');

  console.log(`\n4. The wallet signs one more deposit for #${B}, then the owner revokes #${B}`);
  const forB = await signDeposit(B, ROLE, AMOUNT);
  const signedForB = Date.now();
  const revoke = await sendOnce(`revoke${label}`, 'owner', () => mcp('build_revoke', { token_id: B, reason: 'shared wallet test', sender: addressOf('owner') }));
  run.revokeB = { hash: revoke.hash, outcome: revoke.outcome, costCcd: revoke.costCcd, finalizedSeenBy: stamp(Date.now()) };
  run.bindingsAfterRevoke = await bindings([A, ...REVOKED, B]);
  must(run.bindingsAfterRevoke.activeAgentsOfWallet.agentIds.join() === String(A), `only #${A} is an Active agent of the wallet now`);

  console.log(`\n5. The payment signed for #${B}, sent as #${A} with fresh terms for #${A}`);
  const fresh = await signDeposit(A, ROLE, AMOUNT);
  const swapped = decodePaymentSignatureHeader(fresh.headers['PAYMENT-SIGNATURE']);
  swapped.payload.signedTransaction = decodePaymentSignatureHeader(forB.headers['PAYMENT-SIGNATURE']).payload.signedTransaction;
  await refused('refusedSwap', A, { ...forB, accepts: fresh.accepts, headers: { 'PAYMENT-SIGNATURE': encodePaymentSignatureHeader(swapped) } }, 'memo');
  run.refusedSwap.signedForBBy = stamp(signedForB);

  console.log(`\n6. #${A}'s own deposit`);
  const before = await snapshot();
  const [signatures, submissions] = [broker.signatures(), broker.submissions()];
  const own = await signDeposit(A, ROLE, AMOUNT);
  const paid = await post(A, own.headers);
  run.accepted = {
    namedAgent: A, sentAt: stamp(paid.sentAt), answeredAt: stamp(paid.answeredAt), ms: paid.answeredAt - paid.sentAt, status: paid.status, body: paid.body,
    walletSignature: own.signatures.sender[0][0], before,
  };
  must(paid.status === 200, `HTTP ${paid.status} ${paid.body.transaction ?? JSON.stringify(paid.body)}`);
  const chain = await proxyOk(`/v0/submissionStatus/${paid.body.transaction}`);
  const after = await snapshot();
  const moved = (who) => BigInt(after[who].microCcd) - BigInt(before[who].microCcd);
  Object.assign(run.accepted, { chain, after, brokerSignatures: broker.signatures() - signatures, submissions: broker.submissions() - submissions });
  must(chain.status === 'finalized' && chain.outcome === 'success' && chain.sender === wallet && chain.to === addressOf('sponsor') && chain.amount === AMOUNT, `finalized on chain: ${JSON.stringify(chain)}`);
  must(chain.cost === '0' && chain.sponsor?.sponsor === addressOf('sponsor') && moved('payer') === -BigInt(AMOUNT), 'the wallet paid 1 CCD and no fee');
  must(moved('broker') === BigInt(AMOUNT) - BigInt(chain.sponsor.cost), `the broker received 1 CCD and paid the ${Number(chain.sponsor.cost) / 1e6} CCD fee`);
  must(after.payer.accNonce === before.payer.accNonce + 1 && run.accepted.brokerSignatures === 1 && run.accepted.submissions === 1, 'one broker signature, one submission, nonce up by one');

  run.badgeValidAfter = { [A]: (await checkBadge(await badgeOf(A))).body.badge_valid, [B]: (await checkBadge(badge)).body.badge_valid };
  must(run.badgeValidAfter[A] === true, `#${A} still has badge_valid true`);
} catch (err) {
  run.error = err.message;
  throw err;
} finally {
  broker.stop();
  run.passed = !run.error && process.exitCode === undefined;
  fs.writeFileSync(OUT, `${JSON.stringify(run, null, 1)}\n`);
}

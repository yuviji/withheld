// Gate 4, on testnet: the broker accepts a deposit from agent #1735's registered wallet, and refuses the same deposit from another wallet.
// Spends 1 test CCD from the wallet plus the broker's fee. Writes gate4-run.json (public data only).
import fs from 'node:fs';
import { proxyOk, readSecret } from './lib.mjs';
import { account, check, post, pt, signDeposit, startBroker } from './deposit-harness.mjs';

const AGENT = 1735;
const AMOUNT = '1000000';
const address = (role) => readSecret(`${role}.json`).address;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const snapshot = async () => ({
  wallet: await account(address('owner-wallet')), other: await account(address('agent')), broker: await account(address('sponsor')),
});

const broker = await startBroker(AMOUNT);
const record = { agentId: AGENT, amountMicroCcd: AMOUNT };
try {
  const before = await snapshot();

  console.log('\n1. Another wallet (Testy Agent) pays for the same agent');
  const wrong = await signDeposit(AGENT, 'agent', AMOUNT);
  console.log('402 terms:', JSON.stringify(wrong.accepts));
  const refused = await post(AGENT, wrong.headers);
  const afterRefusal = await snapshot();
  check(refused.status === 403 && same(refused.body.failed, ['payer', 'walletAgents']), `403, the two wallet checks failed: ${JSON.stringify(refused.body)}`);
  check(broker.signatures() === 0 && broker.submissions() === 0, 'the broker signed nothing and submitted nothing');
  check(same(before, afterRefusal), `balances and nonces unchanged: ${JSON.stringify(afterRefusal)}`);
  record.refused = {
    sentAt: pt(refused.sentAt), answeredAt: pt(refused.answeredAt), status: refused.status, body: refused.body,
    agentSignature: wrong.signatures, brokerSignatures: broker.signatures(), submissions: broker.submissions(), before, after: afterRefusal,
  };

  console.log("\n2. The agent's registered wallet pays");
  const right = await signDeposit(AGENT, 'owner-wallet', AMOUNT);
  const paid = await post(AGENT, right.headers);
  const after = await snapshot();
  check(paid.status === 200, `200: ${JSON.stringify(paid.body)}`);
  record.accepted = {
    sentAt: pt(paid.sentAt), answeredAt: pt(paid.answeredAt), ms: paid.answeredAt - paid.sentAt, status: paid.status, body: paid.body,
    agentSignature: right.signatures, before: afterRefusal, after,
  };
  if (paid.status === 200) {
    const chain = await proxyOk(`/v0/submissionStatus/${paid.body.transaction}`);
    record.accepted.chain = chain;
    check(
      chain.status === 'finalized' && chain.outcome === 'success' && chain.sender === address('owner-wallet') && chain.to === address('sponsor')
      && chain.amount === AMOUNT && chain.cost === '0' && chain.sponsor?.sponsor === address('sponsor'),
      `finalized on chain: ${JSON.stringify(chain)}`,
    );
    check(BigInt(afterRefusal.wallet.microCcd) - BigInt(after.wallet.microCcd) === BigInt(AMOUNT), 'the wallet paid the deposit and no fee');
    check(broker.signatures() === 1 && broker.submissions() === 1, 'the broker signed once and submitted once');
  }
} finally {
  broker.stop();
  fs.writeFileSync(new URL('./gate4-run.json', import.meta.url), `${JSON.stringify(record, null, 2)}\n`);
}

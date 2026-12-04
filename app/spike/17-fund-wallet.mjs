// Send a little test CCD from the owner to a payment wallet, once. Usage: node 17-fund-wallet.mjs [walletRole] [ccd]
// Only needed while deposits are in CCD: paying in a token, the wallet can hold 0 CCD.
import { proxy, proxyOk } from './lib.mjs';
import { addressOf, readRecord, recordFinal, saveRecord, signTransfer, submitRaw } from './registry.mjs';

const role = process.argv[2] ?? 'owner-wallet';
const microCcd = BigInt(process.argv[3] ?? 20) * 1_000_000n;
const step = `fund-${role}`;
const to = addressOf(role);
const balance = async () => (await proxyOk(`/v2/accBalance/${to}`)).finalizedBalance.accountAmount;

const earlier = readRecord()[step];
if (earlier?.outcome === 'success') {
  console.log(`already funded: ${earlier.hash}`);
} else if (earlier?.hash && (await proxy(`/v0/submissionStatus/${earlier.hash}`)).body?.status !== 'absent') {
  await recordFinal(step, earlier.hash);
} else {
  const balanceBefore = await balance();
  const { hash, raw } = await signTransfer('owner', to, microCcd);
  saveRecord(step, { hash, sender: 'owner', to, microCcd: String(microCcd), balanceBefore });
  console.log('submitted', await submitRaw(raw), 'local hash', hash);
  await recordFinal(step, hash);
  saveRecord(step, { balanceAfter: await balance() });
}
console.log(to, 'holds', await balance(), 'microCCD');

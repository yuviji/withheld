// Top up a judge-path account with test CCD from the main owner, if it is below a floor:
//   node app/judge/scripts/top-up.mjs <agent1799|agent1849|shopWine> [floorCcd=40] [amountCcd=200]
// Runs on our machine only (the owner's key stays in the secrets folder). Testnet CCD, free from the faucet.
import { proxyOk, waitFinalized } from '../../spike/lib.mjs';
import { signTransfer, submitRaw } from '../../spike/registry.mjs';
import { AGENTS, SHOP, txLinks } from '../lib/config.mjs';

const ADDRESSES = { agent1799: AGENTS.owner.wallet, agent1849: AGENTS.owner2.wallet, shopWine: SHOP.sponsor };
const [slot, floor = '40', amount = '200'] = process.argv.slice(2);
const to = ADDRESSES[slot];
if (!to || !/^\d+$/.test(floor) || !/^\d+$/.test(amount)) {
  console.error('usage: node app/judge/scripts/top-up.mjs <agent1799|agent1849|shopWine> [floorCcd] [amountCcd]');
  process.exit(2);
}
const ccd = async () => Number((await proxyOk(`/v2/accBalance/${to}`)).finalizedBalance.accountAmount) / 1e6;
const before = await ccd();
if (before >= Number(floor)) {
  console.log(`${slot} ${to} holds ${before} CCD, at or above ${floor}: nothing sent`);
  process.exit(0);
}
const { hash, raw } = await signTransfer('owner', to, BigInt(amount) * 1_000_000n);
await submitRaw(raw);
console.log('submitted', txLinks(hash));
const final = await waitFinalized(hash);
console.log(JSON.stringify({ outcome: final.outcome, costCcd: Number(final.cost) / 1e6 }));
console.log(`${slot} ${to}: ${before} -> ${await ccd()} CCD`);

// Opens the shops' sponsor accounts on Concordium testnet: deploys the account if it isn't on chain and asks the
// testnet faucet for its free test CCD if it holds less than the sponsor floor. A shop names its identity
// (demo-agents, unless sponsorIdentity says otherwise). Testnet only; keys stay in the secrets folder and are never printed.
//   node app/judge/scripts/open-shops.mjs           read-only: who is on chain, with what balance
//   node app/judge/scripts/open-shops.mjs --go      deploy and fund what is missing
//   node app/judge/scripts/open-shops.mjs --json    the addresses as JSON, for SPONSORS in lib/product/shops.mjs
//   node app/judge/scripts/open-shops.mjs --only a,b   those shop keys only
import { SPONSOR_FLOOR_CCD } from '../../../packages/withheld-shop/index.mjs';
import { balanceOf, deployAccount, faucetDrop, globalOf, waitFinal } from '../lib/product/chain.mjs';
import { DEFAULT_SECRETS, loadIdentities } from '../lib/product/identities.mjs';
import { SHOP_CONFIGS } from '../lib/product/shops.mjs';

const go = process.argv.includes('--go');
const json = process.argv.includes('--json');
const only = process.argv.includes('--only') ? new Set(process.argv[process.argv.indexOf('--only') + 1]?.split(',') ?? []) : null;
const ids = loadIdentities(process.env, { folder: process.env.SPIKE_SECRETS ?? DEFAULT_SECRETS });
if (ids.missing) throw new Error(`identities missing: ${ids.missing.join(', ')}`);
const global = await globalOf();
const floor = BigInt(SPONSOR_FLOOR_CCD) * 1_000_000n;
const ccd = (b) => (b === null ? 'none' : `${(Number(b) / 1e6).toFixed(0)} CCD`);
const out = {};
const log = (...a) => { if (!json) console.log(...a); };

for (const config of Object.values(SHOP_CONFIGS)) {
  if (!Number.isInteger(config.sponsorIndex)) continue;
  if (only && !only.has(config.key)) continue;
  const slot = config.sponsorIdentity ?? 'agent';
  const identity = ids[slot];
  if (!identity) {
    log(`${config.key.padEnd(16)} #${String(config.sponsorIndex).padStart(3)} identity ${slot} not loaded`);
    continue;
  }
  const address = identity.addressOf(config.sponsorIndex, global);
  out[config.key] = address;
  let balance = await balanceOf(address);
  const state = () => `${config.key.padEnd(16)} #${config.sponsorIndex} ${address} ${ccd(balance)}`;
  if (config.sponsor && config.sponsor !== address) throw new Error(`${config.key}: derived address differs from the pinned sponsor`);
  if (!go || (balance !== null && balance >= floor)) { log(state()); continue; }
  try {
    if (balance === null) {
      const { hash } = await deployAccount(identity, config.sponsorIndex);
      await waitFinal(hash);
      balance = await balanceOf(address);
    }
    if (balance === null || balance < floor) {
      const hash = await faucetDrop(address);
      await waitFinal(hash);
      balance = await balanceOf(address);
    }
    log(state(), 'opened');
  } catch (err) {
    log(state(), `FAILED: ${String(err.message ?? err).slice(0, 160)}`);
  }
}
if (json) console.log(JSON.stringify(out, null, 2));

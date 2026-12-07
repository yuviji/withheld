// New testnet accounts for demo owners, agent wallets and shop sponsors, each at the next free credential index of its
// identity (maxAccounts = 200 per test identity). Each index is claimed with one write-once store record, so two servers
// never deploy the same index, and an index already on chain is skipped. The next free index is found by reading (claim
// records and the chain, both cheap reads) and kept per instance; the hourly cap reads one claim record. Store cost per
// new account: one write.
import { balanceOf, deployAccount, faucetDrop, globalOf, waitFinal } from './chain.mjs';

export class AccountsExhausted extends Error {}

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const pad = (i) => String(i).padStart(4, '0');
const tops = new WeakMap(); // store -> Map(identity name -> highest index known to be used)

// Indexes 1.. are used from the bottom up, so "used" (claimed or on chain) holds for a prefix: find its end.
async function highestUsed(used, max) {
  let lo = 0;
  let hi = 1;
  while (hi < max && (await used(hi))) {
    lo = hi;
    hi = Math.min(hi * 2, max);
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (await used(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

// -> credential index, claimed for `purpose`.
//   hourlyCap: at most this many claims on this identity in an hour (the claim `hourlyCap` indexes back is under an hour old).
//   dailyCap: the same over 24 hours.
//   reserve: stop when fewer than this many indexes remain (WITHHELD_ACCOUNT_RESERVE; DEPLOY.md says how to release it).
//   skip: indexes never handed out (the treasury, shop sponsors).
export async function claimIndex(identity, store, purpose, {
  hourlyCap = Infinity, dailyCap = Infinity, reserve = 0, skip = [], now = Date.now, globalContext = globalOf,
  exists = async (address) => (await balanceOf(address)) !== null,
} = {}) {
  const global = await globalContext();
  const claimKey = (i) => `accounts/${identity.name}/${pad(i)}`;
  const used = async (i) => skip.includes(i) || (await store.get(claimKey(i))) !== null || (await exists(identity.addressOf(i, global)));
  if (!tops.has(store)) tops.set(store, new Map());
  const known = tops.get(store);
  let top = known.get(identity.name) ?? (await highestUsed(used, identity.maxAccounts));
  const recent = async (cap, window) => {
    if (!Number.isFinite(cap) || top - cap + 1 <= 0) return false;
    const old = await store.get(claimKey(top - cap + 1));
    return Boolean(old?.at && now() - Date.parse(old.at) < window);
  };
  if (await recent(hourlyCap, HOUR)) throw new AccountsExhausted('That’s a lot of new accounts this hour. Try again later.');
  if (await recent(dailyCap, DAY)) throw new AccountsExhausted('That’s the most new accounts for today. Try again tomorrow.');
  for (let i = top + 1; i < identity.maxAccounts; i += 1) {
    if (identity.maxAccounts - i < reserve) throw new AccountsExhausted('New test accounts are paused to keep the rest for judges.');
    if (skip.includes(i) || (await exists(identity.addressOf(i, global)))) {
      top = i;
      continue;
    }
    if (!(await store.put(claimKey(i), { index: i, purpose, at: new Date(now()).toISOString() }))) {
      top = i;
      continue;
    }
    known.set(identity.name, i);
    return i;
  }
  throw new AccountsExhausted(`No free test accounts left on the ${identity.name} identity.`);
}

// Deploy the account at a claimed index and wait until it is on chain. -> { address, credId, credIndex, deployTx }.
// If the node rejects the credential, that index stays claimed (it is skipped from then on), the server logs it, the
// step says so, and the next index is tried once.
export async function newAccount(identity, store, purpose, { onStep = () => {}, deploy = deployAccount, wait = waitFinal, ...limits } = {}) {
  let refused = null;
  for (let attempt = 0; ; attempt += 1) {
    const credIndex = await claimIndex(identity, store, purpose, limits);
    // The retry line is replaced by this step's next line at once, so the next line carries it.
    onStep({ id: 'deploy', status: 'started', label: `New testnet account (credential ${credIndex}${refused === null ? '' : `; ${refused} was refused`})` });
    try {
      const { address, credId, hash } = await deploy(identity, credIndex);
      await wait(hash);
      onStep({ id: 'deploy', status: 'done', label: `New testnet account ${address}`, tx: hash });
      return { address, credId, credIndex, deployTx: hash };
    } catch (err) {
      console.warn(`withheld: ${identity.name} credential ${credIndex} not deployed (${String(err.message ?? err).slice(0, 120)})`);
      if (attempt >= 1) throw new AccountsExhausted('Concordium testnet didn’t accept a new account just now. Try again in a minute.');
      refused = credIndex;
      onStep({ id: 'deploy', status: 'retry', label: `Credential ${credIndex} wasn’t accepted by the node; trying the next one` });
    }
  }
}

// Fund a new account from the testnet faucet (one drop per account); if the faucet refuses, from the treasury.
// The treasury fallback sends `fallbackMicroCcd` (100 CCD) and only while the treasury holds over `floorMicroCcd`.
export async function fundNew(address, { treasury, sendTransfer, fallbackMicroCcd = 100_000_000n, floorMicroCcd = 2_000_000_000n, onStep = () => {} } = {}) {
  onStep({ id: 'fund', status: 'started', label: 'Test CCD from the testnet faucet' });
  try {
    const hash = await faucetDrop(address);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the testnet faucet', tx: hash });
    return { hash, from: 'faucet' };
  } catch (err) {
    if (!treasury) throw err;
    const left = await balanceOf(treasury.address).catch(() => null);
    if (left === null || left < floorMicroCcd) throw new AccountsExhausted('The testnet faucet didn’t answer and the demo treasury is low. Try again later.');
    const hash = await sendTransfer(treasury, address, fallbackMicroCcd);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the demo treasury', tx: hash });
    return { hash, from: 'treasury' };
  }
}

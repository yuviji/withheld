// New testnet accounts for demo owners, agent wallets and shop sponsors, each at the next free credential index of its
// identity (maxAccounts = 200 per test identity). Each index is claimed with one write-once store record, so two servers
// never deploy the same index, and an index already on chain is skipped. The next free index is found by reading (claim
// records and the chain, both cheap reads) and kept per instance. Store cost per new account: one write.
// Sponsored CCD leaves the treasury only through sponsorBurst. A person does not reach it.
import { balanceOf, deployAccount, faucetDrop, globalOf, waitFinal } from './chain.mjs';

export class AccountsExhausted extends Error {}

// Sends per minute from one client IP, and from one sponsor address. Above either, the send is skipped.
export const SPONSOR_BURST_PER_MINUTE = 120;
const MINUTE_MS = 60_000;
const pad = (i) => String(i).padStart(4, '0');
const tops = new WeakMap(); // store -> Map(identity name -> highest index known to be used)

// In-memory. A refused call records nothing, so a retry in the same minute does not dig the hole deeper.
export function sponsorBurst({ perMinute = SPONSOR_BURST_PER_MINUTE, now = Date.now } = {}) {
  const hits = new Map();
  const fresh = (key, t) => (hits.get(key) ?? []).filter((at) => t - at < MINUTE_MS);
  const room = (key, t) => !key || fresh(key, t).length < perMinute;
  const take = (key, t) => {
    if (!key) return;
    const kept = fresh(key, t);
    kept.push(t);
    hits.set(key, kept);
  };
  return {
    allow({ ip, identity } = {}) {
      const t = now();
      const ipKey = ip ? `ip:${ip}` : '';
      const idKey = identity ? `id:${identity}` : '';
      if (!room(ipKey, t) || !room(idKey, t)) return false;
      take(ipKey, t);
      take(idKey, t);
      return true;
    },
  };
}

export const sponsorSends = sponsorBurst();

// One immediate re-check, then the caller skips the send. No message.
export const sponsorAdmit = (burst, who) => burst.allow(who) || burst.allow(who);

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
//   reserve: stop when fewer than this many indexes remain (WITHHELD_ACCOUNT_RESERVE; DEPLOY.md says how to release it).
//   skip: indexes never handed out (the treasury, shop sponsors).
export async function claimIndex(identity, store, purpose, {
  reserve = 0, skip = [], now = Date.now, globalContext = globalOf,
  exists = async (address) => (await balanceOf(address)) !== null,
} = {}) {
  const global = await globalContext();
  const claimKey = (i) => `accounts/${identity.name}/${pad(i)}`;
  const used = async (i) => skip.includes(i) || (await store.get(claimKey(i))) !== null || (await exists(identity.addressOf(i, global)));
  if (!tops.has(store)) tops.set(store, new Map());
  const known = tops.get(store);
  let top = known.get(identity.name) ?? (await highestUsed(used, identity.maxAccounts));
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
export async function fundNew(address, { treasury, sendTransfer, fallbackMicroCcd = 100_000_000n, floorMicroCcd = 2_000_000_000n, onStep = () => {}, ip, burst = sponsorSends } = {}) {
  onStep({ id: 'fund', status: 'started', label: 'Test CCD from the testnet faucet' });
  try {
    const hash = await faucetDrop(address);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the testnet faucet', tx: hash });
    return { hash, from: 'faucet' };
  } catch (err) {
    if (!treasury) throw err;
    if (!sponsorAdmit(burst, { ip, identity: treasury.address })) throw err;
    const left = await balanceOf(treasury.address).catch(() => null);
    if (left === null || left < floorMicroCcd) throw new AccountsExhausted('The testnet faucet didn’t answer and the treasury is low. Try again later.');
    const hash = await sendTransfer(treasury, address, fallbackMicroCcd);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the treasury', tx: hash });
    return { hash, from: 'treasury' };
  }
}

// New testnet accounts for demo owners, agent wallets and shop sponsors, each at the next free credential index of its
// identity (maxAccounts = 200 per test identity). Per identity the store holds one hint record (the next index to try
// and the claims of the last hour) and one write-once claim per index, so two servers never deploy the same index and
// an index already on chain is skipped. Store cost per new account: one simple read and two writes.
import { balanceOf, deployAccount, faucetDrop, globalOf, waitFinal } from './chain.mjs';

export class AccountsExhausted extends Error {}

const HOUR = 3600_000;
const pad = (i) => String(i).padStart(4, '0');

// -> credential index, claimed for `purpose`.
//   hourlyCap: claims on this identity per hour, across every server (from the hint's record of the last hour).
//   reserve: stop when fewer than this many indexes remain (kept for judges; WITHHELD_ACCOUNT_RESERVE overrides).
export async function claimIndex(identity, store, purpose, {
  hourlyCap = Infinity, reserve = 0, now = Date.now, exists = async (address) => (await balanceOf(address)) !== null,
} = {}) {
  const hintKey = `accounts/${identity.name}/hint`;
  const hint = (await store.get(hintKey)) ?? {};
  const recent = (hint.recent ?? []).filter((t) => now() - t < HOUR);
  if (recent.length >= hourlyCap) throw new AccountsExhausted('That’s a lot of new accounts this hour. Try again later.');
  const global = await globalOf();
  for (let i = Number.isInteger(hint.next) && hint.next > 0 ? hint.next : 1; i < identity.maxAccounts; i += 1) {
    if (identity.maxAccounts - i < reserve) throw new AccountsExhausted('New test accounts are paused to keep the rest for judges.');
    if (await exists(identity.addressOf(i, global))) continue;
    if (!(await store.put(`accounts/${identity.name}/${pad(i)}`, { index: i, purpose, at: new Date(now()).toISOString() }))) continue;
    await store.put(hintKey, { next: i + 1, recent: [...recent, now()] }, { once: false });
    return i;
  }
  throw new AccountsExhausted(`No free test accounts left on the ${identity.name} identity.`);
}

// Deploy the account at a claimed index and wait until it is on chain. -> { address, credId, credIndex, deployTx }.
// If the node rejects the credential, that index stays claimed (it is skipped from then on), the step says so, and the
// next index is tried once.
export async function newAccount(identity, store, purpose, { onStep = () => {}, ...limits } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    const credIndex = await claimIndex(identity, store, purpose, limits);
    onStep({ id: 'deploy', status: 'started', label: `New testnet account (credential ${credIndex})` });
    try {
      const { address, credId, hash } = await deployAccount(identity, credIndex);
      await waitFinal(hash);
      onStep({ id: 'deploy', status: 'done', label: `New testnet account ${address}`, tx: hash });
      return { address, credId, credIndex, deployTx: hash };
    } catch (err) {
      console.warn(`withheld: ${identity.name} credential ${credIndex} not deployed (${String(err.message ?? err).slice(0, 120)})`);
      await store.put(`accounts/${identity.name}/${String(credIndex).padStart(4, '0')}-failed`, { index: credIndex, at: new Date().toISOString() }).catch(() => {});
      if (attempt >= 1) throw new AccountsExhausted('Concordium testnet didn’t accept a new account just now. Try again in a minute.');
      onStep({ id: 'deploy', status: 'retry', label: `Credential ${credIndex} wasn’t accepted by the node; trying the next one` });
    }
  }
}

// Fund a new account from the testnet faucet (one drop per account); if the faucet refuses, from the treasury.
export async function fundNew(address, { treasury, sendTransfer, fallbackMicroCcd = 400_000_000n, onStep = () => {} } = {}) {
  onStep({ id: 'fund', status: 'started', label: 'Test CCD from the testnet faucet' });
  try {
    const hash = await faucetDrop(address);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the testnet faucet', tx: hash });
    return { hash, from: 'faucet' };
  } catch (err) {
    if (!treasury) throw err;
    const hash = await sendTransfer(treasury, address, fallbackMicroCcd);
    await waitFinal(hash);
    onStep({ id: 'fund', status: 'done', label: 'Test CCD from the demo treasury', tx: hash });
    return { hash, from: 'treasury' };
  }
}

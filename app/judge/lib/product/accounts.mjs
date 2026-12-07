// New testnet accounts for demo owners and agent wallets, each at the next free credential index of its identity.
// An index is claimed with a write-once store record, so two servers never deploy the same one; an index already used
// on chain by earlier scripts is skipped. Each identity allows maxAccounts credentials (200 for our test identities).
import { balanceOf, deployAccount, faucetDrop, globalOf, waitFinal } from './chain.mjs';

export class AccountsExhausted extends Error {}

// -> credential index, claimed for `purpose`. Starts after the highest index claimed in the store.
export async function claimIndex(identity, store, purpose, { exists = async (address) => (await balanceOf(address)) !== null } = {}) {
  const global = await globalOf();
  const claimed = (await store.list(`accounts/${identity.name}/`)).map((k) => Number(k.split('/').pop())).filter(Number.isInteger);
  let i = claimed.length ? Math.max(...claimed) + 1 : 1;
  for (; i < identity.maxAccounts; i += 1) {
    if (await exists(identity.addressOf(i, global))) {
      await store.put(`accounts/${identity.name}/${String(i).padStart(4, '0')}`, { index: i, purpose: 'already on chain', at: new Date().toISOString() });
      continue;
    }
    if (await store.put(`accounts/${identity.name}/${String(i).padStart(4, '0')}`, { index: i, purpose, at: new Date().toISOString() })) return i;
  }
  throw new AccountsExhausted(`No free test accounts left on the ${identity.name} identity.`);
}

// Deploy the account at a claimed index and wait until it is on chain. -> { address, credId, credIndex, deployTx }.
export async function newAccount(identity, store, purpose, { onStep = () => {} } = {}) {
  const credIndex = await claimIndex(identity, store, purpose);
  onStep({ id: 'deploy', status: 'started', label: `New testnet account (credential ${credIndex})` });
  const { address, credId, hash } = await deployAccount(identity, credIndex);
  await waitFinal(hash);
  onStep({ id: 'deploy', status: 'done', label: `New testnet account ${address}`, tx: hash });
  return { address, credId, credIndex, deployTx: hash };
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

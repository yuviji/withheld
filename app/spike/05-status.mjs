// Read-only check of every spike account from chain state: balance, nonce, tx outcomes, and that our derived key controls it.
// Prints public data only.
import { ConcordiumHdWallet } from '@concordium/web-sdk/wasm';
import { CRED_NUMBER, IDENTITY_INDEX, IP_IDENTITY, proxyOk, readSecret } from './lib.mjs';

for (const role of ['owner', 'agent', 'sponsor']) {
  const { address, seedHex, deployTx, faucetTx } = readSecret(`${role}.json`);
  const publicKey = ConcordiumHdWallet.fromHex(seedHex, 'Testnet')
    .getAccountPublicKey(IP_IDENTITY, IDENTITY_INDEX, CRED_NUMBER)
    .toString('hex');
  const { finalizedBalance: b } = await proxyOk(`/v2/accBalance/${address}`);
  const keyAccounts = await proxyOk(`/v0/keyAccounts/${publicKey}`);
  const deploy = await proxyOk(`/v0/submissionStatus/${deployTx}`);
  const faucet = await proxyOk(`/v0/submissionStatus/${faucetTx}`);
  console.log({
    role,
    address,
    accountIndex: b.accountIndex,
    balanceCcd: Number(b.accountAmount) / 1e6,
    nextNonce: b.accountNonce,
    keyControlsAccount: JSON.stringify(keyAccounts).includes(address),
    deploy: `${deploy.status}/${deploy.outcome} ${deployTx}`,
    faucet: `${faucet.status}/${faucet.outcome} ${faucetTx}`,
  });
}

// Derive keys from the seed, create the account credential (credNumber 0) and submit it through the wallet proxy.
// Safe to re-run: it stops if the account already exists, and the tx hash is saved before submission.
import {
  createCredentialPayload,
  ConcordiumHdWallet,
  getAccountAddress,
  getCredentialDeploymentTransactionHash,
  buildSignedCredentialForExistingAccount,
  signCredentialTransaction,
} from '@concordium/web-sdk/wasm';
import { AccountAddress, TransactionExpiry } from '@concordium/web-sdk';
import {
  CRED_NUMBER, explorerTx, IDENTITY_INDEX, IP_IDENTITY,
  proxy, proxyOk, readSecret, roleArg, waitFinalized, writeSecret,
} from './lib.mjs';

const role = roleArg();
const secret = readSecret(`${role}.json`);
const idObject = readSecret(`${role}.identity.json`).value;

const globalContext = (await proxyOk('/v0/global')).value;
const provider = (await proxyOk('/v1/ip_info')).find((p) => p.ipInfo.ipIdentity === IP_IDENTITY);

const expiry = TransactionExpiry.futureMinutes(30);
const payload = createCredentialPayload(
  {
    ipInfo: provider.ipInfo,
    arsInfos: provider.arsInfos,
    globalContext,
    idObject,
    revealedAttributes: [], // nothing about the person goes on chain
    seedAsHex: secret.seedHex,
    net: 'Testnet',
    identityIndex: IDENTITY_INDEX,
    credNumber: CRED_NUMBER,
  },
  expiry,
);
const address = AccountAddress.toBase58(getAccountAddress(payload.unsignedCdi.credId));
console.log(`${role}: account address ${address}`);

const existing = await proxy(`/v2/accBalance/${address}`);
if (existing.body?.finalizedBalance) {
  console.log(`${role}: account already exists, index ${existing.body.finalizedBalance.accountIndex}; not deploying again`);
  process.exit(0);
}

const signingKey = ConcordiumHdWallet.fromHex(secret.seedHex, 'Testnet')
  .getAccountSigningKey(IP_IDENTITY, IDENTITY_INDEX, CRED_NUMBER)
  .toString('hex');
const signature = await signCredentialTransaction(payload, signingKey);
const hash = getCredentialDeploymentTransactionHash(payload, [signature]);
const contents = buildSignedCredentialForExistingAccount(payload.unsignedCdi, [signature]);

writeSecret(`${role}.json`, { ...secret, address, credId: payload.unsignedCdi.credId, deployTx: hash });

const body = JSON.stringify({
  v: 0,
  value: {
    credential: { type: 'normal', contents },
    messageExpiry: Number(expiry.expiryEpochSeconds),
  },
});
const submitted = await proxy('/v0/submitCredential', {
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body,
});
console.log(`${role}: submitCredential -> ${submitted.status} ${JSON.stringify(submitted.body)}`);
if (submitted.status !== 200) process.exit(1);
const submissionId = submitted.body.submissionId;
console.log(`${role}: locally computed hash ${hash} (${hash === submissionId ? 'matches' : 'DIFFERS FROM'} submissionId)`);
if (hash !== submissionId) writeSecret(`${role}.json`, { ...readSecret(`${role}.json`), deployTx: submissionId });

const final = await waitFinalized(submissionId);
console.log(JSON.stringify(final, null, 1));
console.log(explorerTx(submissionId));
if (final.outcome !== 'success') process.exit(1);

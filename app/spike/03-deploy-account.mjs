// Derive keys from the seed, create the account credential and submit it through the wallet proxy.
//   node 03-deploy-account.mjs <role>                              first account of the role's own identity (credNumber 0)
//   node 03-deploy-account.mjs <role> <identityRole> <credNumber>  another account from an existing role's identity
// Safe to re-run: it stops if the account already exists, and the tx hash is saved before submission.
import fs from 'node:fs';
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
  proxy, proxyOk, readSecret, roleArg, secretPath, waitFinalized, writeSecret,
} from './lib.mjs';

const role = roleArg();
const identityRole = process.argv[3] ?? role;
const credNumber = Number(process.argv[4] ?? CRED_NUMBER);
if (!Number.isInteger(credNumber) || (identityRole !== role && credNumber === CRED_NUMBER)) {
  throw new Error('a further account needs its own credNumber, 1 or higher');
}
const { seedHex } = readSecret(`${identityRole}.json`);
const idObject = readSecret(`${identityRole}.identity.json`).value;
const signingKey = ConcordiumHdWallet.fromHex(seedHex, 'Testnet')
  .getAccountSigningKey(IP_IDENTITY, IDENTITY_INDEX, credNumber)
  .toString('hex');
// A further account's file holds only its own key, so whoever runs that wallet cannot act as the identity's owner.
const secret = identityRole === role
  ? readSecret(`${role}.json`)
  : { ...(fs.existsSync(secretPath(`${role}.json`)) ? readSecret(`${role}.json`) : {}), identityRole, credNumber, signingKey };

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
    seedAsHex: seedHex,
    net: 'Testnet',
    identityIndex: IDENTITY_INDEX,
    credNumber,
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

const signature = await signCredentialTransaction(payload, signingKey);
const hash = getCredentialDeploymentTransactionHash(payload, [signature]);
const contents = buildSignedCredentialForExistingAccount(payload.unsignedCdi, [signature]);

writeSecret(`${role}.json`, { ...secret, address, credId: payload.unsignedCdi.credId, deployTx: hash });
// Exactly what goes on chain, public by design. The transaction hash covers it, so it stands in for reading it back over gRPC.
fs.writeFileSync(new URL(`./${role}-credential.json`, import.meta.url),
  `${JSON.stringify({ deployTx: hash, messageExpiry: Number(expiry.expiryEpochSeconds), contents }, null, 2)}\n`);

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

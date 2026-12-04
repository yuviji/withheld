// Request the testnet CCD drop for an account and confirm the finalized balance.
// The faucet issues one drop per account; repeat calls return the same submissionId.
import { explorerTx, proxy, proxyOk, readSecret, roleArg, waitFinalized, writeSecret } from './lib.mjs';

const role = roleArg();
const secret = readSecret(`${role}.json`);
if (!secret.address) throw new Error(`no account address for ${role}; run 03-deploy-account.mjs first`);

const balance = async () => (await proxyOk(`/v2/accBalance/${secret.address}`)).finalizedBalance;
const ccd = (microCcd) => `${Number(microCcd) / 1e6} CCD`;

const before = await balance();
if (!before) throw new Error(`${secret.address} does not exist in a finalized state`);
console.log(`${role}: ${secret.address} index ${before.accountIndex}, balance before ${ccd(before.accountAmount)}`);

const drop = await proxy(`/v0/testnetGTUDrop/${secret.address}`, { method: 'PUT' });
console.log(`${role}: testnetGTUDrop -> ${drop.status} ${JSON.stringify(drop.body)}`);
if (drop.status !== 200) process.exit(1);

const hash = drop.body.submissionId;
writeSecret(`${role}.json`, { ...secret, faucetTx: hash });
const final = await waitFinalized(hash);
console.log(JSON.stringify(final, null, 1));
console.log(explorerTx(hash));
if (final.outcome !== 'success') process.exit(1);

const after = await balance();
console.log(`${role}: balance after ${ccd(after.accountAmount)}`);

// Poll the identity provider's code_uri until the identity is issued, then save it outside the repo.
// The code_uri is read from <role>.json, or passed as the second argument the first time.
import { readSecret, roleArg, sleep, writeSecret } from './lib.mjs';

const role = roleArg();
const secret = readSecret(`${role}.json`);
const codeUri = process.argv[3] ?? secret.codeUri;
if (!codeUri) throw new Error(`no code_uri for ${role}`);
if (new URL(codeUri).hostname !== 'id-service.testnet.concordium.com') throw new Error(`unexpected host in ${codeUri}`);

const deadline = Date.now() + 180_000;
let result;
for (;;) {
  const res = await fetch(codeUri, { signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET code_uri -> ${res.status} ${text.slice(0, 500)}`);
  result = JSON.parse(text);
  console.log(`${role}: identity status ${result.status}`);
  if (result.status === 'done') break;
  if (result.status === 'error') throw new Error(`issuance failed: ${result.detail}`);
  if (Date.now() > deadline) throw new Error('identity still pending after 180 s');
  await sleep(3000);
}

const identity = result.token.identityObject;
const request = readSecret(`${role}.idreq.json`);
if (identity.value.preIdentityObject.idCredPub !== request.value.idCredPub) {
  throw new Error('issued identity does not belong to this seed (idCredPub mismatch)');
}
writeSecret(`${role}.json`, { ...secret, codeUri });
writeSecret(`${role}.identity.json`, identity);
const { createdAt, validTo, maxAccounts, chosenAttributes } = identity.value.attributeList;
console.log(`${role}: identity saved; idCredPub matches our request`);
console.log({ createdAt, validTo, maxAccounts, attributes: Object.keys(chosenAttributes) });

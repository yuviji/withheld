// Prove "age >= 18 and EU nationality" about the owner's identity, without revealing either value, and verify it.
// Proofs are written to $OUT_DIR (default: a new directory under /tmp), never to the repo.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { AttributesKeys, TransactionExpiry } from '@concordium/web-sdk'; // keep first: the subpath entrypoints crash on a circular import otherwise
import { IdStatementBuilder } from '@concordium/web-sdk/id';
import {
  createAccountCommitmentInputWithHdWallet, createAccountDID, Web3StatementBuilder,
} from '@concordium/web-sdk/web3-id';
import {
  ConcordiumHdWallet, createCredentialPayload, getIdProof, getVerifiablePresentation, verifyPresentation,
} from '@concordium/web-sdk/wasm';
import { CRED_NUMBER, IDENTITY_INDEX, IP_IDENTITY, proxyOk, readSecret } from './lib.mjs';

const VERIFIER = 'https://web3id-verifier.testnet.concordium.com/v0/verify'; // Concordium's hosted testnet verifier
const OUT_DIR = process.env.OUT_DIR ?? fs.mkdtempSync(`${tmpdir()}/zk-proof-`);

const { seedHex, credId } = readSecret('owner.json');
const idObject = readSecret('owner.identity.json').value;
const globalContext = (await proxyOk('/v0/global')).value;
const provider = (await proxyOk('/v1/ip_info')).find((p) => p.ipInfo.ipIdentity === IP_IDENTITY);
const indices = { identityIndex: IDENTITY_INDEX, credNumber: CRED_NUMBER };
const challenge = randomBytes(32).toString('hex');

function check(ok, label) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) process.exitCode = 1;
}
const errorOf = (fn) => {
  try {
    fn();
    return undefined;
  } catch (err) {
    return String(err.message ?? err);
  }
};
async function hostedVerify(presentation) {
  const res = await fetch(VERIFIER, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: presentation, signal: AbortSignal.timeout(30_000),
  });
  return { status: res.status, text: await res.text() };
}

// 1. ID proof (the older wallet `getIdProof` format).
const idStatement = new IdStatementBuilder().addMinimumAge(18).addEUNationality().getStatement();
const idProofInput = { idObject, globalContext, seedAsHex: seedHex, net: 'Testnet', identityProviderIndex: IP_IDENTITY, ...indices, challenge };
const idProof = getIdProof({ ...idProofInput, statement: idStatement });
fs.writeFileSync(`${OUT_DIR}/id-proof.json`, JSON.stringify({ challenge, statement: idStatement, ...idProof }, null, 1));
check(idProof.credential === credId, `getIdProof made ${idProof.proof.value.proofs.length} proofs for the owner's on-chain credential`);

// 2. The same statement as a verifiable presentation, which is the format the SDK and the hosted verifier can check.
const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
function present(build) {
  const [{ statement }] = new Web3StatementBuilder().addForIdentityCredentials([IP_IDENTITY], build).getStatements();
  return getVerifiablePresentation({
    request: { challenge, credentialStatements: [{ id: createAccountDID('Testnet', credId), statement }] },
    globalContext,
    commitmentInputs: [createAccountCommitmentInputWithHdWallet(
      statement, IP_IDENTITY, idObject.attributeList, wallet, IDENTITY_INDEX, CRED_NUMBER,
    )],
  });
}
const presentation = present((b) => b.addMinimumAge(18).addEUNationality());
const json = presentation.toString();
fs.writeFileSync(`${OUT_DIR}/presentation.json`, json);
const { dob, firstName, lastName } = idObject.attributeList.chosenAttributes;
const leaked = [dob, `"${firstName}"`, `"${lastName}"`].filter((v) => json.includes(v));
check(leaked.length === 0, `presentation (${json.length} bytes) contains no birth date or name`);
console.log(`statement: ${JSON.stringify(presentation.verifiableCredential[0].credentialSubject.statement)}`);

// 3. Hosted verifier: looks up the credential's commitments on chain, so no gRPC is needed here.
const accepted = await hostedVerify(json);
check(accepted.status === 200, `hosted verifier: ${accepted.status} ${accepted.text}`);
if (accepted.status === 200) {
  const response = JSON.parse(accepted.text);
  check(response.challenge === challenge, 'verifier answered for our challenge');
}

const tampered = JSON.stringify({ ...JSON.parse(json), presentationContext: randomBytes(32).toString('hex') });
const rejected = await hostedVerify(tampered);
check(rejected.status === 400, `hosted verifier, challenge swapped: ${rejected.status} ${rejected.text}`);

// 4. Local SDK verification. It needs the credential's attribute commitments as an input. A real verifier must read those
// from chain (gRPC GetAccountInfo). Here they are re-derived from the owner's own seed, so this only tests the maths.
const { unsignedCdi } = createCredentialPayload({
  ipInfo: provider.ipInfo, arsInfos: provider.arsInfos, globalContext, idObject, revealedAttributes: [], seedAsHex: seedHex, net: 'Testnet', ...indices,
}, TransactionExpiry.futureMinutes(5));
// Serialized as three 48-byte commitments, then a u16 count, then (u8 tag, 48-byte commitment) per attribute.
const blob = Buffer.from(unsignedCdi.proofs.commitments, 'hex');
const commitments = {};
for (let i = 0, at = 3 * 48 + 2; i < blob.readUInt16BE(3 * 48); i += 1, at += 49) {
  commitments[AttributesKeys[blob[at]]] = blob.subarray(at + 1, at + 49).toString('hex');
}
console.log(`re-derived commitments for: ${Object.keys(commitments)}`);
const localVerify = (p, cmm) => errorOf(() => verifyPresentation(p, globalContext, [{ type: 'account', commitments: cmm }]));
const local = localVerify(presentation, commitments);
check(local === undefined, `local verifyPresentation, commitments re-derived from the seed: ${local ?? 'valid'}`);
const withoutCommitments = localVerify(presentation, {});
check(withoutCommitments !== undefined, `local verifyPresentation, no commitments: ${withoutCommitments}`);

// 5. Claims that are not true of this person. The prover does not always refuse; the verifier must.
// Last, because a refused claim panics inside the WASM module.
for (const [label, build] of [
  ['age >= 60', (b) => b.addMinimumAge(60)],
  ['nationality US or JP', (b) => b.addMembership('nationality', ['US', 'JP'])],
]) {
  let falseProof;
  const proverError = errorOf(() => { falseProof = present(build); });
  if (proverError) {
    check(true, `false claim "${label}": prover refused: ${proverError}`);
    continue;
  }
  const { status, text } = await hostedVerify(falseProof.toString());
  check(status === 400, `false claim "${label}": prover produced a proof; hosted verifier: ${status} ${text}`);
}
console.log(`saved to ${OUT_DIR}`);

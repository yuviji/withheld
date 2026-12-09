// The owner's Concordium ID proof for one shop challenge, made on our server for a fictional test owner
// ("Demo: a test key proves for a fictional owner"). It uses only the proof material from keys.mjs.
import { IP_IDENTITY, proxy, proxyOk } from '../../spike/lib.mjs';
import {
  BlockHash, createAccountCommitmentInput, createAccountDID, getVerifiablePresentation, VerificationRequestV1,
  VerifiablePresentationV1, Web3StatementBuilder,
} from '../../spike/sdk.mjs';

let globalContext;

// material: { credId, issuer, values, randomness }; challenge: the shop's record ({ hex });
// build: the shop's statement builder for that challenge. Returns the presentation as JSON text.
// Like the wallet's prover, it may make a proof of a false claim (gate 0c): the hosted verifier is what refuses it.
export function missingAttributes(statement, randomness) {
  return [...new Set(statement.map((s) => s.attributeTag))].filter((tag) => randomness?.[tag] === undefined);
}

export async function proveFor(material, challenge, build) {
  const [{ statement }] = new Web3StatementBuilder().addForIdentityCredentials([IP_IDENTITY], build).getStatements();
  const missing = missingAttributes(statement, material.randomness);
  if (missing.length) throw new Error(`missing attribute ${missing.join(',')}`);
  globalContext ??= (await proxyOk('/v0/global')).value;
  const randomness = Object.fromEntries(statement.map((s) => [s.attributeTag, material.randomness[s.attributeTag]]));
  return getVerifiablePresentation({
    request: { challenge: challenge.hex, credentialStatements: [{ id: createAccountDID('Testnet', material.credId), statement }] },
    globalContext,
    commitmentInputs: [createAccountCommitmentInput(statement, material.issuer, { chosenAttributes: material.values }, randomness)],
  }).toString();
}

async function anchorBlock(txHash) {
  const deadline = Date.now() + 15_000;
  for (;;) {
    const { body } = await proxy(`/v0/submissionStatus/${txHash}`);
    if (body?.status === 'finalized') {
      if (body.outcome !== 'success' || typeof body.blockHashes?.[0] !== 'string') throw new Error('verification request anchor failed');
      return body.blockHashes[0];
    }
    if (Date.now() >= deadline) throw new Error('verification request anchor is not finalized');
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

// A Verify & Access V1 presentation for a verification request the service already anchored. Same material as proveFor.
// Returns the presentation JSON. Throws before any network call when the material cannot prove the statement.
export async function proveAudit(material, verificationRequest) {
  const raw = typeof verificationRequest === 'string' ? JSON.parse(verificationRequest) : verificationRequest;
  const statements = raw?.subjectClaims?.[0]?.statements;
  if (!Array.isArray(statements) || statements.length === 0) throw new Error('verification request has no statement');
  const statement = VerifiablePresentationV1.noRevealRequestedStatements(statements);
  const missing = missingAttributes(statement, material.randomness);
  if (missing.length) throw new Error(`missing attribute ${missing.join(',')}`);
  const request = VerificationRequestV1.fromJSON(raw);
  const blockHash = BlockHash.fromHexString(await anchorBlock(raw.transactionRef));
  globalContext ??= (await proxyOk('/v0/global')).value;
  const issuer = material.issuer ?? IP_IDENTITY;
  const randomness = Object.fromEntries(statement.map((s) => [s.attributeTag, material.randomness[s.attributeTag]]));
  const claims = VerifiablePresentationV1.createAccountClaims('Testnet', material.credId, issuer, statement);
  const input = createAccountCommitmentInput(statement, issuer, { chosenAttributes: material.values }, randomness);
  const context = VerifiablePresentationV1.createContext(request.context, [{ label: 'BlockHash', context: blockHash }]);
  return VerifiablePresentationV1.create({ context, subjectClaims: [claims] }, [input], globalContext).toJSON();
}

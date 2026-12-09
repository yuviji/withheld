// The owner's Concordium ID proof for one shop challenge, made on our server for a fictional test owner
// ("Demo: a test key proves for a fictional owner"). It uses only the proof material from keys.mjs.
import { IP_IDENTITY, proxyOk } from '../../spike/lib.mjs';
import {
  createAccountCommitmentInput, createAccountDID, getVerifiablePresentation, Web3StatementBuilder,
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

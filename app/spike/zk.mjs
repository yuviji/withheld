// Concordium ID proofs as verifiable presentations, checked at Concordium's hosted testnet verifier.
import '@concordium/web-sdk'; // keep first: the subpath entrypoints crash on a circular import otherwise
import {
  createAccountCommitmentInputWithHdWallet, createAccountDID, Web3StatementBuilder,
} from '@concordium/web-sdk/web3-id';
import { ConcordiumHdWallet, getVerifiablePresentation } from '@concordium/web-sdk/wasm';
import { IDENTITY_INDEX, IP_IDENTITY } from './lib.mjs';

export const VERIFIER = 'https://web3id-verifier.testnet.concordium.com/v0/verify';

export async function hostedVerify(presentationJson) {
  const res = await fetch(VERIFIER, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: presentationJson, signal: AbortSignal.timeout(30_000),
  });
  return { status: res.status, text: await res.text() };
}

export const errorOf = (fn) => {
  try {
    fn();
    return undefined;
  } catch (err) {
    return String(err.message ?? err);
  }
};

// Returns prove(challenge, build): one presentation for the account credential `credId`, built by `build(statementBuilder)`.
// A claim that is false of the holder may throw "RuntimeError: unreachable" from WASM; later calls still work.
export function prover({ seedHex, idObject, credId, credNumber, globalContext }) {
  const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
  return (challenge, build) => {
    const [{ statement }] = new Web3StatementBuilder().addForIdentityCredentials([IP_IDENTITY], build).getStatements();
    return getVerifiablePresentation({
      request: { challenge, credentialStatements: [{ id: createAccountDID('Testnet', credId), statement }] },
      globalContext,
      commitmentInputs: [createAccountCommitmentInputWithHdWallet(
        statement, IP_IDENTITY, idObject.attributeList, wallet, IDENTITY_INDEX, credNumber,
      )],
    });
  };
}

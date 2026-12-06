// Concordium ID proofs as verifiable presentations, checked at Concordium's hosted testnet verifier.
import { createHash } from 'node:crypto';
import { EU_MEMBERS, MIN_DATE } from '@concordium/web-sdk'; // keep first: the subpath entrypoints crash on a circular import otherwise
import {
  AccountStatementBuild, createAccountCommitmentInputWithHdWallet, createAccountDID, IDENTITY_SUBJECT_SCHEMA, Web3StatementBuilder,
} from '@concordium/web-sdk/web3-id';
import { ConcordiumHdWallet, getVerifiablePresentation } from '@concordium/web-sdk/wasm';
import { IDENTITY_INDEX, IP_IDENTITY } from './lib.mjs';

export const VERIFIER = 'https://web3id-verifier.testnet.concordium.com/v0/verify';
export const EEA = [...EU_MEMBERS, 'IS', 'LI', 'NO'];
export { MIN_DATE };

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

// A merchant's challenge binds the proof to it, to one agent and to one payment.
export const challengeFor = (merchantId, agentTokenId, nonce) => createHash('sha256')
  .update(JSON.stringify([merchantId, String(agentTokenId), nonce])).digest('hex');
// The prover sorts each statement's set, so a merchant compares sets as sets and objects by key.
const canonical = (v) => JSON.stringify(v, (key, x) => {
  if (key === 'set') return [...x].sort();
  return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x;
});
// Two missing statements are not the same statement: both sides must be non-empty arrays.
const isStatement = (v) => Array.isArray(v) && v.length > 0;
export const sameStatement = (a, b) => isStatement(a) && isStatement(b) && canonical(a) === canonical(b);
export const statementOf = (build) => build(new AccountStatementBuild(IDENTITY_SUBJECT_SCHEMA)).getStatement();

// What a merchant must check: the verifier's 200 only says the presentation is valid, not that it answers this request.
export function merchantDecision(verified, { challenge, statement }) {
  if (verified.status !== 200) return `refused: verifier ${verified.status}`;
  const answer = JSON.parse(verified.text);
  if (answer.challenge !== challenge) return 'refused: challenge is not ours';
  if (!sameStatement(answer.credentialStatements?.[0]?.statement, statement)) return 'refused: not the statement we asked for';
  return 'accepted';
}

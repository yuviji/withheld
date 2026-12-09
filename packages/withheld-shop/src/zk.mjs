// Concordium ID proofs as the shop sees them: the challenge it asks, the statement it asks for, and Concordium's
// hosted testnet verifier. The shop never makes a proof; the owner's wallet does.
import { createHash } from 'node:crypto';
import { AccountStatementBuild, EU_MEMBERS, IDENTITY_SUBJECT_SCHEMA, MIN_DATE, Web3StatementBuilder } from './sdk.mjs';

export const VERIFIER = 'https://web3id-verifier.testnet.concordium.com/v0/verify';
export const IDENTITY_PROVIDER = 0; // the testnet's "Test IDP (Personal)"
export const EEA = [...EU_MEMBERS, 'IS', 'LI', 'NO'];
export { EU_MEMBERS, MIN_DATE };

export async function hostedVerify(presentationJson, { url = VERIFIER, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: presentationJson, signal: AbortSignal.timeout(30_000),
  });
  return { status: res.status, text: await res.text() };
}

// A shop's challenge binds a proof to it, to one agent and to one nonce.
export const challengeFor = (shopId, agentId, nonce) => createHash('sha256')
  .update(JSON.stringify([shopId, String(agentId), nonce])).digest('hex');

// The prover sorts each statement's set, so sets compare as sets and objects by key.
const canonical = (v) => JSON.stringify(v, (key, x) => {
  if (key === 'set') return [...x].sort();
  return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x;
});
const isStatement = (v) => Array.isArray(v) && v.length > 0;
export const sameStatement = (a, b) => isStatement(a) && isStatement(b) && canonical(a) === canonical(b);
export const statementOf = (build) => build(new AccountStatementBuild(IDENTITY_SUBJECT_SCHEMA)).getStatement();

// What a wallet's requestVerifiablePresentation takes: [{ idQualifier: { type: 'cred', issuers: [0] }, statement }].
export const web3Statements = (build) => new Web3StatementBuilder().addForIdentityCredentials([IDENTITY_PROVIDER], build).getStatements();

// The verifier's 200 only says the presentation is valid, not that it answers this request.
export function merchantDecision(verified, { challenge, statement }) {
  if (verified.status !== 200) return `refused: verifier ${verified.status}`;
  const answer = JSON.parse(verified.text);
  if (answer.challenge !== challenge) return 'refused: challenge is not ours';
  if (!sameStatement(answer.credentialStatements?.[0]?.statement, statement)) return 'refused: not the statement we asked for';
  return 'accepted';
}

// The account credential a verified presentation is about: "did:ccd:testnet:cred:<credId>" -> credId.
export function credentialOf(verifiedText) {
  try {
    const id = JSON.parse(verifiedText)?.credentialStatements?.[0]?.id;
    const credId = typeof id === 'string' ? id.split(':').at(-1) : undefined;
    return /^[0-9a-f]{96}$/.test(credId ?? '') ? credId : undefined;
  } catch {
    return undefined;
  }
}

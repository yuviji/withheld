// Owners, two kinds behind one interface:
//   demo   a fresh testnet account per session, deployed from a fictional test identity (21 or older, or born 2008);
//          the server signs and proves for it, and every answer says so.
//   wallet the judge's own Concordium Wallet for Web account; the browser signs and proves, the server only builds
//          payloads, checks and reads the chain. Sign-in is a Concordium ID proof from a credential of that account.
// A session is a sealed token (HMAC with the deploy's secret, context.mjs) holding public facts only; nothing is stored.
import { createHash, randomBytes } from 'node:crypto';
import { AttributesKeys, createAccountCommitmentInput, createAccountDID, getVerifiablePresentation } from '../../../spike/sdk.mjs';
import { credentialOf, hostedVerify, proxyHolderOf, web3Statements } from '../../../../packages/withheld-shop/index.mjs';
import { missingAttributes, proveAudit } from '../proof.mjs';
import { fundNew, newAccount } from './accounts.mjs';
import { accountFromKey, globalOf, sendTransfer } from './chain.mjs';

export const DEMO_LABEL = 'Owner';
export const WALLET_LABEL = 'Your Concordium wallet (testnet)';
export const PERSONAS = {
  adult: { identity: 'owner', label: '21 or older' },
  born2008: { identity: 'owner2', label: 'Born 2008' },
  passport: { identity: 'fields-passport', label: 'Passport' },
  licence: { identity: 'fields-licence', label: 'Driving licence' },
  immig: { identity: 'fields-immig', label: 'Immigration card' },
  eid: { identity: 'fields-eid', label: 'MitID' },
  issuer: { identity: 'fields-issuer', label: 'Issued in Berlin' },
  company: { identity: 'fields-company', label: 'Registered in Denmark' },
  mixed: { identity: 'fields-mixed', label: 'Passport and company' },
};
export const SESSION_TTL_MS = 24 * 3600_000;
const SIGN_IN_TTL_MS = 10 * 60_000;
// nationality stays: citizenship shops prove on this path. The judge path does not serve those shops.
export const PROOF_ATTRIBUTES = ['dob', 'countryOfResidence', 'nationality', 'idDocType', 'idDocIssuer', 'idDocIssuedAt', 'idDocExpiresAt', 'legalCountry'];


export class AuthError extends Error {
  constructor(status, message, code = null) {
    super(message);
    this.status = status;
    this.code = code; // a short id the page acts on: expired, rejected, unfinalized, mismatch
  }
}

// The public face of an owner, on every answer.
export const ownerView = (o) => ({
  kind: o.kind, label: o.label, account: o.account, persona: o.persona ?? null, personaLabel: o.persona ? PERSONAS[o.persona].label : null,
  credIndex: o.credIndex ?? null, createdAt: o.createdAt, deployTx: o.deployTx ?? null, fundTx: o.fundTx ?? null,
});

// A new demo owner: deploy, fund from the faucet, open a session. -> { token, owner }.
export async function createDemoOwner(ctx, persona, { onStep = () => {}, ip } = {}) {
  const p = Object.hasOwn(PERSONAS, persona) ? PERSONAS[persona] : null;
  if (!p) throw new AuthError(400, 'persona must be "adult" or "born2008"');
  const identity = ctx.ids?.[p.identity];
  if (!identity) throw new AuthError(503, "This deploy doesn't have that owner.");
  // Where the time goes, in the server log: each step's start (seconds since the call began) and any retry.
  const began = Date.now();
  const trace = [];
  const timed = (e) => {
    trace.push(`${e.id} ${e.status} ${((Date.now() - began) / 1000).toFixed(1)}s`);
    onStep(e);
  };
  const acct = await newAccount(identity, ctx.store, `demo owner (${persona})`, { onStep: timed, ...ctx.caps.demoOwners });
  const fund = await fundNew(acct.address, { treasury: await ctx.treasury().catch(() => null), sendTransfer, onStep: timed, ip });
  console.log(`withheld: demo owner steps: ${trace.join(', ')}, done ${((Date.now() - began) / 1000).toFixed(1)}s`);
  const session = {
    kind: 'demo', label: DEMO_LABEL, persona, identity: p.identity, account: acct.address, credIndex: acct.credIndex, credId: acct.credId,
    deployTx: acct.deployTx, fundTx: fund.hash, createdAt: new Date().toISOString(),
  };
  return { token: ctx.tokens.seal('session', session), owner: ownerView(session), txs: { deploy: acct.deployTx, fund: fund.hash }, fundedFrom: fund.from };
}

// Sign-in for a wallet owner, step 1: a challenge and a statement that reveals nothing (a birth date in a range every
// birth date is in), for the wallet's requestVerifiablePresentation. The challenge travels as a sealed token.
const signInChallenge = (account, nonce) => createHash('sha256').update(JSON.stringify(['withheld-sign-in', account, nonce])).digest('hex');

export function walletChallenge(ctx, account) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{50}$/.test(account ?? '')) throw new AuthError(400, 'Send your testnet account address.');
  const nonce = randomBytes(16).toString('hex');
  const issuedAt = new Date().toISOString();
  return {
    challenge: signInChallenge(account, nonce),
    token: ctx.tokens.seal('sign-in', { account, nonce, issuedAt }),
    credentialStatements: web3Statements((b) => b.addRange('dob', '18000101', '99991231')),
    expiresAt: new Date(Date.parse(issuedAt) + SIGN_IN_TTL_MS).toISOString(),
  };
}

// Step 2: the presentation must be valid at Concordium's verifier, answer our challenge, and come from the
// credential that created `account` (wallet accounts are created by their own credential). -> { token, owner }.
// A replayed sign-in within its 10 minutes only opens another session for the same account, so none is recorded.
export async function walletSession(ctx, { account, token, presentation }, { verify = hostedVerify, holderOf = proxyHolderOf } = {}) {
  const asked = ctx.tokens.open('sign-in', token);
  if (!asked || asked.account !== account) throw new AuthError(400, 'Ask for a sign-in challenge first.');
  if (Date.now() - Date.parse(asked.issuedAt) > SIGN_IN_TTL_MS) throw new AuthError(400, 'The sign-in challenge expired. Ask again.');
  if (typeof presentation !== 'string' && (typeof presentation !== 'object' || presentation === null)) throw new AuthError(400, 'Send the presentation from your wallet.');
  const answer = await verify(typeof presentation === 'string' ? presentation : JSON.stringify(presentation));
  if (answer.status !== 200) throw new AuthError(403, 'Concordium’s verifier didn’t accept the sign-in proof.');
  let echoed;
  try {
    echoed = JSON.parse(answer.text).challenge;
  } catch {
    throw new AuthError(403, 'Concordium’s verifier didn’t accept the sign-in proof.');
  }
  if (echoed !== signInChallenge(account, asked.nonce)) throw new AuthError(403, 'The proof wasn’t made for this sign-in.');
  const credId = credentialOf(answer.text);
  const holder = credId ? await holderOf(credId).catch(() => undefined) : undefined;
  if (holder !== account) throw new AuthError(403, 'The proof isn’t from a credential of this account.');
  const session = { kind: 'wallet', label: WALLET_LABEL, account, credId, createdAt: new Date().toISOString() };
  return { token: ctx.tokens.seal('session', session), owner: ownerView(session) };
}

// The session behind a request's bearer token, with the signing account for a demo owner. Throws AuthError 401.
export function ownerOf(ctx, req) {
  const auth = String(req.headers?.authorization ?? '');
  const session = auth.startsWith('Bearer ') ? ctx.tokens.open('session', auth.slice(7).trim()) : null;
  if (!session || !(Date.now() - Date.parse(session.createdAt) <= SESSION_TTL_MS)) throw new AuthError(401, 'Start an owner session first.');
  if (session.kind !== 'demo') return session;
  const identity = ctx.ids?.[session.identity];
  if (!identity) throw new AuthError(401, 'Start an owner session first.');
  return { ...session, signer: accountFromKey(identity.signingKey(session.credIndex), session.account), identityRef: identity };
}

function attributeMaterial(owner) {
  const identity = owner.identityRef;
  const values = {};
  const randomness = {};
  for (const tag of PROOF_ATTRIBUTES) {
    const value = identity.idObject.attributeList.chosenAttributes[tag];
    if (value === undefined) continue;
    values[tag] = value;
    randomness[tag] = identity.wallet.getAttributeCommitmentRandomness(0, 0, owner.credIndex, AttributesKeys[tag]).toString('hex');
  }
  return { credId: owner.credId, issuer: 0, values, randomness };
}

// A demo owner's Concordium ID proof for a shop's proof request, made on the server from the test identity's seed
// ("Demo: a test key proves for a fictional owner"). Like a wallet, it may build a proof of a false claim; Concordium's
// verifier is what refuses it.
export async function demoProve(owner, request) {
  const { values, randomness } = attributeMaterial(owner);
  const [{ statement }] = request.credentialStatements;
  const missing = missingAttributes(statement, randomness);
  if (missing.length) throw new Error(`missing attribute ${missing.join(',')}`);
  const global = await globalOf();
  return getVerifiablePresentation({
    request: { challenge: request.challenge, credentialStatements: [{ id: createAccountDID('Testnet', owner.credId), statement }] },
    globalContext: global,
    commitmentInputs: [createAccountCommitmentInput(
      statement, 0, { chosenAttributes: values }, Object.fromEntries(statement.map((s) => [s.attributeTag, randomness[s.attributeTag]])),
    )],
  }).toString();
}

// The same attribute material, as a V1 presentation for a verification request the service already anchored.
export function auditPresentation(owner, verificationRequest) {
  return proveAudit(attributeMaterial(owner), verificationRequest);
}

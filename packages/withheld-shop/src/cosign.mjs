// The co-signer's policy check: a shop's own sponsor key co-signs an agent's payment only if every check passes.
// It returns the verdict; it signs nothing, sends nothing and writes nothing to chain.
// A check that could not run is `ok: null`, and `sign` is true only when every check is `ok: true`.
import { randomBytes } from 'node:crypto';
import { ownerLookup } from './owner-lookup.mjs';
import { SHOPS } from './policies.mjs';
import { isAllowlistedToken } from './plt.mjs';
import { readRegistry } from './registry.mjs';
import { challengeFor, hostedVerify, merchantDecision, sameStatement, statementOf } from './zk.mjs';

export { SHOPS };

function shopOf(key) {
  const shop = SHOPS[key];
  if (!shop) throw new TypeError(`unknown shop ${key}; expected one of ${Object.keys(SHOPS).join(', ')}`);
  return shop;
}

// The statement a shop asks for in a challenge issued at `at` (for the wine shop, the 21+ cutoff of that UTC day).
export const statementFor = (shopKey, at) => statementOf((b) => shopOf(shopKey).statement(b, at));

export const CHALLENGE_TTL_MS = 10 * 60_000;

// The shop's open challenges: one per payment, kept by the shop, used once and expiring after `ttlMs`.
// In memory, so a restart drops every open challenge; `now` is injectable for tests.
// The store remembers every nonce it has issued until the process ends, so no nonce is ever issued twice. That memory
// grows by one short entry per challenge; a restart forgets it, which is safe only because `issueChallenge` always
// draws 16 random bytes. Open challenges nobody answered are pruned once they expire.
export function challengeStore({ now = Date.now, ttlMs = CHALLENGE_TTL_MS } = {}) {
  const open = new Map(); // nonce -> record, oldest first
  const closed = new Map(); // nonce -> 'expired' (pruned unanswered) | 'used'
  const isLate = (record) => now() - Date.parse(record.issuedAt) > ttlMs;
  function prune() {
    for (const [nonce, record] of open) {
      if (!isLate(record)) break;
      open.delete(nonce);
      closed.set(nonce, 'expired');
    }
  }
  return {
    // `hex` is what the agent's owner proves against. The statement is fixed here, so a payment that crosses
    // midnight is checked against the age threshold the shop actually asked for.
    // `nonce` is for tests that replay recorded proofs; shops call `issueChallenge`, which never takes one.
    issue(shopKey, agentId, nonce = randomBytes(16).toString('hex')) {
      prune();
      if (open.has(nonce) || closed.has(nonce)) throw new Error('nonce already issued');
      const issuedAt = new Date(now()).toISOString();
      const record = {
        shop: shopKey, agentId: String(agentId), nonce, issuedAt,
        hex: challengeFor(shopOf(shopKey).id, agentId, nonce), statement: statementFor(shopKey, issuedAt),
      };
      open.set(nonce, record);
      return record;
    },
    // Synchronous, so a check can consume before its first await. Given the payment's shop and agent, a nonce issued
    // for another shop or agent comes back as { status: 'mismatch', record } and stays open for its real payment.
    // Otherwise -> { status: 'open', record } once, then { status: 'unknown' }; { status: 'expired' } after `ttlMs`.
    consume(nonce, payment) {
      const record = open.get(nonce);
      if (!record) {
        if (closed.get(nonce) !== 'expired') return { status: 'unknown' };
        closed.set(nonce, 'used');
        return { status: 'expired' };
      }
      if (payment && (record.shop !== payment.shop || record.agentId !== String(payment.agentId))) return { status: 'mismatch', record };
      open.delete(nonce);
      closed.set(nonce, 'used');
      return { status: isLate(record) ? 'expired' : 'open', record };
    },
    openCount: () => open.size,
  };
}

const challenges = challengeStore();
export const issueChallenge = (shopKey, agentId) => challenges.issue(shopKey, agentId);

const lookup = ownerLookup();
export const closeOwnerLookup = () => lookup.close();

// A proof grant (the owner proved once for this shop and agent) is accepted for this long.
export const GRANT_TTL_MS = 30 * 24 * 3600_000;

// Without a consent reader the check reports "not checked", so nothing signs. A demo that wants every fact counted as
// lent passes `consentStub`; a shop reads the owner-only registry key per shop (readers.mjs registryConsent).
const consentNotWired = async () => {};
export const consentStub = Object.assign(async () => true, { stub: true });

const settle = (fn) => Promise.resolve().then(fn).then((value) => ({ value }), (error) => ({ error }));
// The synchronous twin: the value, or undefined if `fn` throws.
function settleNow(fn) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}
const isText = (v) => typeof v === 'string' && v !== '';
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStatement = (v) => Array.isArray(v) && v.length > 0;
function parseRecord(text) {
  const value = settleNow(() => JSON.parse(text));
  return isRecord(value) ? value : undefined;
}

// payment: { shop: 'wine' | 'rail' | 'broker', agentId, payer (base58), proof (presentation JSON), nonce (from the shop's
//            challenge for this payment), amountMicroCcd (for the limit), grant? }
//   grant: { nonce, issuedAt, statement }, the shop's own record of the challenge the owner proved once for this agent.
//   With a grant the proof must answer the grant's challenge; without one it must answer this payment's challenge.
// deps: { challenges: { consume(nonce, { shop, agentId }) } (synchronous), verify(presentationJson) -> { status, text },
//         read(tool, args) (registry MCP), holderOf(credId) -> address, consent({ shop, agentId, fact }) -> boolean,
//         limits?({ agentId }) -> { perPaymentMicroCcd, perDayMicroCcd } | null, spentToday?({ agentId, payer }) -> bigint,
//         unit? (default 'CCD', the word used in the limit's reason) }
// The limit check runs only when `limits` is given.
export async function checkPayment({ shop: shopKey, agentId, payer, proof, nonce, amountMicroCcd, grant }, deps = {}) {
  const shop = shopOf(shopKey);
  const {
    challenges: store = challenges, verify = hostedVerify, read = readRegistry, holderOf = lookup.holderOf, consent = consentNotWired,
    limits, spentToday, unit = 'CCD', now = Date.now,
  } = deps;
  const agent = `Agent ${agentId}`;
  const token = { token_id: Number(agentId) };
  const unreadable = { ok: null, reason: 'not checked: registry unavailable', says: `The ${shop.noun} couldn’t read the registry.` };
  const notForThisPayment = 'The proof wasn’t made for this payment.';
  const checks = [];
  const add = (id, result) => checks.push({ id, ...result });

  // 0. The nonce is one this shop issued for this agent, still open and not expired. Consumed before any await,
  // so two payments carrying the same nonce can't both pass.
  const opened = settleNow(() => store.consume(nonce, { shop: shopKey, agentId: String(agentId) }));
  const challenge = opened?.status === 'open' ? opened.record : undefined;
  const cantCheckAsk = `The ${shop.noun} couldn’t check what it asked for.`;
  if (typeof opened?.then === 'function') {
    settleNow(() => opened.then(undefined, () => {})); // its answer comes too late to use; never let it reject unhandled
    add('challenge', { ok: null, reason: 'not checked: challenge store must answer synchronously', says: cantCheckAsk });
  } else if (!isRecord(opened)) {
    add('challenge', { ok: null, reason: 'not checked: challenge store unavailable', says: cantCheckAsk });
  } else if (opened.status === 'mismatch' || (isRecord(challenge) && (challenge.shop !== shopKey || challenge.agentId !== String(agentId)))) {
    add('challenge', { ok: false, reason: `issued for ${opened.record?.shop}, Agent ${opened.record?.agentId}`, says: notForThisPayment });
  } else if (opened.status === 'expired') {
    const issuedAt = opened.record?.issuedAt;
    add('challenge', { ok: false, reason: issuedAt ? `expired: issued ${issuedAt}` : 'expired', says: `The proof came back too late. The ${shop.noun} didn’t sign.` });
  } else if (!challenge) add('challenge', { ok: false, reason: 'not issued by this shop, or already used', says: notForThisPayment });
  else if (challenge.nonce !== nonce || !isText(nonce) || Number.isNaN(Date.parse(challenge.issuedAt)) || !isStatement(challenge.statement)) {
    add('challenge', { ok: false, reason: 'the shop’s record is incomplete', says: cantCheckAsk });
  } else if (!sameStatement(challenge.statement, settleNow(() => statementFor(shopKey, challenge.issuedAt)))) {
    add('challenge', { ok: false, reason: 'asks another statement than this shop’s rule', says: shop.cantProve(agent) });
  } else add('challenge', { ok: true, reason: `issued by this shop for ${agent}, used once` });
  const issued = checks[0].ok === true;

  const [verified, state, record] = await Promise.all([
    settle(() => verify(typeof proof === 'string' ? proof : JSON.stringify(proof))),
    settle(() => read('is_active', token)),
    settle(() => read('agent_of', token)),
  ]);

  // 1. The presentation is valid at Concordium's hosted verifier.
  const answer = verified.value;
  const body = answer?.status === 200 ? parseRecord(answer.text) : undefined;
  const cantCheck = `The ${shop.noun} couldn’t check the proof.`;
  if (verified.error || typeof answer?.status !== 'number') {
    add('proof', { ok: null, reason: `not checked: verifier ${verified.error ? 'unavailable' : 'answer unreadable'}`, says: cantCheck });
  } else if (answer.status === 400) {
    add('proof', { ok: false, reason: `verifier 400: ${answer.text}`, says: shop.cantProve(agent) });
  } else if (answer.status !== 200) {
    add('proof', { ok: null, reason: `not checked: verifier answered ${answer.status}`, says: cantCheck });
  } else if (!body) add('proof', { ok: null, reason: 'not checked: verifier answer unreadable', says: cantCheck });
  else add('proof', { ok: true, reason: 'valid at Concordium’s hosted verifier' });
  const proven = checks.at(-1).ok === true;
  const noProof = { ok: null, reason: 'not checked: no valid proof' };
  const credId = proven ? body.credentialStatements?.[0]?.id : undefined;
  const credentialId = isText(credId) ? credId.split(':').at(-1) : undefined;
  const noCredential = { ok: null, reason: 'not checked: no credential ID in the verifier’s answer' };

  // 2. It answers this shop's challenge for this agent and this payment, with the statement this shop asked for.
  // The verifier's 200 says only "valid": it accepts a replay to another shop and an 18+ proof sent to a 21+ shop (gate 0b).
  const grantAge = grant ? now() - Date.parse(grant.issuedAt) : 0;
  const asked = grant ?? challenge;
  if (!proven) add('binding', noProof);
  else if (!issued) add('binding', { ok: null, reason: 'not checked: no open challenge' });
  else if (grant && !(isRecord(grant) && isText(grant.nonce) && isStatement(grant.statement) && grantAge >= 0)) {
    add('binding', { ok: false, reason: 'the shop’s grant record is incomplete', says: cantCheckAsk });
  } else if (grant && grantAge > GRANT_TTL_MS) {
    add('binding', { ok: false, reason: `grant expired: proved ${grant.issuedAt}`, says: `The owner’s proof for this ${shop.noun} is too old. The ${shop.noun} didn’t sign.` });
  } else if (grant && !sameStatement(grant.statement, settleNow(() => statementFor(shopKey, grant.issuedAt)))) {
    add('binding', { ok: false, reason: 'the grant asks another statement than this shop’s rule', says: shop.cantProve(agent) });
  } else {
    const decision = merchantDecision(answer, { challenge: challengeFor(shop.id, agentId, asked.nonce), statement: asked.statement });
    if (decision === 'accepted') {
      add('binding', { ok: true, reason: grant ? `answers this shop’s one-time proof request for ${agent}, proved ${grant.issuedAt}` : `answers this shop’s challenge for ${agent} and this payment` });
    } else if (decision === 'refused: challenge is not ours') {
      add('binding', { ok: false, reason: 'challenge is not this payment’s: made for another shop, agent or payment', says: notForThisPayment });
    } else add('binding', { ok: false, reason: 'proves another statement than the one this shop asked for', says: shop.cantProve(agent) });
  }

  // 2b. The broker's own rule: the proving credential is in its client file.
  if (shop.clientFile) {
    const client = shop.clientFile.find((c) => c.credId === credentialId);
    if (!proven) add('customer', noProof);
    else if (!credentialId) add('customer', noCredential);
    else if (client) add('customer', { ok: true, reason: `client ${client.clientNo}` });
    else add('customer', { ok: false, reason: 'the proving credential is not in the client file', says: 'Not a customer of this broker.' });
  }

  // 3. Registry status is Active (is_active, never check-badge's HTTP code: that is 200 for a revoked agent).
  // Only an explicit `exists: false` means "not registered"; any other malformed answer is unreadable.
  const exists = state.error ? undefined : state.value?.exists;
  const status = state.value?.status;
  const registry = exists === false ? 'missing' : exists === true && isText(status) ? 'registered' : 'unreadable';
  const notRegistered = { ok: false, reason: 'not registered', says: `The Agent Registry has no ${agent}.` };
  if (registry === 'unreadable') add('status', unreadable);
  else if (registry === 'missing') add('status', notRegistered);
  else if (state.value.active === true && status === 'Active') add('status', { ok: true, reason: 'Active' });
  else if (status === 'Revoked') add('status', { ok: false, revoked: true, reason: status, says: 'Owner revoked this agent.' });
  else add('status', { ok: false, reason: status, says: `The registry shows ${status}.` });

  // 4. The payer is the agent's own registered wallet.
  const card = record.error || !isRecord(record.value) ? undefined : record.value;
  const wallet = card?.agent_wallet;
  if (registry === 'unreadable') add('payer', unreadable);
  else if (registry === 'missing') add('payer', notRegistered);
  else if (!card) add('payer', unreadable);
  else if (isText(wallet) && payer === wallet) add('payer', { ok: true, reason: `the registered wallet ${wallet}` });
  else add('payer', { ok: false, reason: `paid from ${payer}; registered wallet ${wallet || 'none'}`, says: `Paid from a wallet that isn’t ${agent}’s.` });

  // 5. The proving credential belongs to the agent's registered owner account (gate 0c: one getAccountInfo(credId)).
  // It passes only on two equal, non-empty addresses.
  const owner = card?.owner_account;
  if (!proven) add('owner', noProof);
  else if (registry === 'unreadable') add('owner', unreadable);
  else if (registry === 'missing') add('owner', notRegistered);
  else if (!isText(owner)) add('owner', unreadable);
  else if (!credentialId) add('owner', noCredential);
  else {
    const holder = await settle(() => holderOf(credentialId));
    const lookupFailed = `The ${shop.noun} couldn’t look up ${agent}’s owner.`;
    if (holder.error) add('owner', { ok: null, reason: 'not checked: owner lookup unavailable', says: lookupFailed });
    else if (!isText(holder.value)) add('owner', { ok: null, reason: 'not checked: owner lookup returned nothing', says: lookupFailed });
    else if (holder.value === owner) add('owner', { ok: true, reason: `credential held by the registry owner ${owner}` });
    else add('owner', { ok: false, reason: `credential held by ${holder.value}; registry owner ${owner}`, says: `The proof isn’t from ${agent}’s owner.` });
  }

  // 6. The owner still lends this fact to this shop.
  const consentUnread = `The ${shop.noun} couldn’t read the owner’s consent.`;
  const lent = consent === consentNotWired ? undefined : await settle(() => consent({ shop: shopKey, agentId, fact: shop.fact }));
  if (!lent) add('consent', { ok: null, reason: 'not checked: consent not wired yet', says: consentUnread });
  else if (lent.value === true) add('consent', { ok: true, reason: consent.stub ? 'stub: always lent; not read from chain yet' : 'the owner lends it' });
  else if (lent.value === false) add('consent', { ok: false, withdrawn: true, reason: 'the owner stopped lending it', says: shop.stoppedLine(agent) });
  else add('consent', { ok: null, reason: 'not checked: consent unavailable', says: consentUnread });

  // 7. The payment fits the spending limit the owner set on chain (owner-only metadata), per payment and per day.
  if (limits) add('limit', await limitCheck({ agent, agentId, payer, amountMicroCcd, limits, spentToday, shop, unit }));

  const sign = checks.every((c) => c.ok === true);
  return {
    shop: shopKey,
    agentId: String(agentId),
    sign,
    slipLine: sign ? shop.slipLine : null,
    reason: sign ? null : refusal(checks),
    checks: checks.map(({ id, ok, reason }) => ({ id, ok, reason })),
    stubs: consent.stub ? ['consent'] : [],
    checkedAt: new Date().toISOString(),
  };
}

const ccd = (micro) => {
  const whole = Number(micro) / 1e6;
  return Number.isInteger(whole) ? String(whole) : whole.toFixed(2);
};

async function limitCheck({ agent, agentId, payer, amountMicroCcd, limits, spentToday, shop, unit = 'CCD' }) {
  const unread = { ok: null, reason: 'not checked: limit unavailable', says: `The ${shop.noun} couldn’t read ${agent}’s spending limit.` };
  let amount;
  try {
    amount = BigInt(amountMicroCcd);
  } catch {
    return { ok: null, reason: 'not checked: no payment amount', says: `The ${shop.noun} couldn’t check what it asked for.` };
  }
  const token = isAllowlistedToken(unit);
  const set = await settle(() => limits({ agentId, ...(token ? { asset: unit } : {}) }));
  if (set.error) return unread;
  // A CCD limit is not a token limit. Nothing is converted.
  if (token && (set.value == null || set.value.asset !== unit)) {
    return { ok: false, reason: 'no limit set', says: `I have no limit set for ${unit}. I didn’t try to pay.` };
  }
  if (set.value === null) return { ok: false, reason: 'no limit set', says: `${agent} has no spending limit. The ${shop.noun} didn’t sign.` };
  const { perPaymentMicroCcd, perDayMicroCcd } = set.value ?? {};
  if (typeof perPaymentMicroCcd !== 'bigint' || typeof perDayMicroCcd !== 'bigint') return unread;
  if (amount > perPaymentMicroCcd) {
    return { ok: false, reason: `${ccd(amount)} ${unit} over ${ccd(perPaymentMicroCcd)} ${unit} a payment`, says: `Over ${agent}’s limit of ${ccd(perPaymentMicroCcd)} ${unit} a payment. The ${shop.noun} didn’t sign.` };
  }
  const spent = spentToday ? await settle(() => spentToday({ agentId, payer })) : { error: new Error('no reader') };
  if (spent.error || typeof spent.value !== 'bigint') {
    return { ok: null, reason: 'not checked: today’s payments unavailable', says: `The ${shop.noun} couldn’t read ${agent}’s payments today.` };
  }
  if (spent.value + amount > perDayMicroCcd) {
    return { ok: false, reason: `${ccd(spent.value)} ${unit} paid today; ${ccd(amount)} more is over ${ccd(perDayMicroCcd)} ${unit} a day`, says: `Over ${agent}’s limit of ${ccd(perDayMicroCcd)} ${unit} a day. The ${shop.noun} didn’t sign.` };
  }
  return { ok: true, reason: `${ccd(amount)} ${unit}; ${ccd(spent.value)} of ${ccd(perDayMicroCcd)} ${unit} paid today; ${ccd(perPaymentMicroCcd)} ${unit} a payment` };
}

// One human reason. The owner's own decisions (revoke, consent) explain any refusal, so they come first;
// then the first check that failed, in order; then the first that could not run.
function refusal(checks) {
  const first = (pick) => checks.find(pick)?.says;
  return first((c) => c.revoked) ?? first((c) => c.withdrawn) ?? first((c) => c.ok === false) ?? first((c) => c.ok === null)
    ?? 'The shop didn’t sign.';
}

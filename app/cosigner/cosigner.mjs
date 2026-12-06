// The co-signer's policy check: a shop's own sponsor key co-signs an agent's payment only if every check passes.
// Skeleton: it returns the verdict. It signs nothing, sends nothing and writes nothing to chain.
// A check that could not run is `ok: null`, and `sign` is true only when every check is `ok: true`.
import { randomBytes } from 'node:crypto';
import { mcp } from '../spike/mcp.mjs';
import { grpcHolderLookup } from '../spike/owner-lookup.mjs';
import { challengeFor, hostedVerify, merchantDecision, statementOf } from '../spike/zk.mjs';
import { SHOPS } from './policies.mjs';

export { SHOPS };

function shopOf(key) {
  const shop = SHOPS[key];
  if (!shop) throw new TypeError(`unknown shop ${key}; expected one of ${Object.keys(SHOPS).join(', ')}`);
  return shop;
}

// The shop's own record of what it asked for one payment: kept by the shop, never taken from the agent.
// `hex` is what the agent's owner proves against; the statement is fixed here, so a payment that crosses midnight
// is checked against the age threshold the shop actually asked for.
export function issueChallenge(shopKey, agentId, nonce = randomBytes(16).toString('hex')) {
  const shop = shopOf(shopKey);
  return { shop: shopKey, nonce, hex: challengeFor(shop.id, agentId, nonce), statement: statementOf(shop.statement) };
}

const grpc = grpcHolderLookup();
export const closeOwnerLookup = () => grpc.close();

// TODO: read consent from an owner-only registry key per shop (gate 0's mechanism, RESULTS-gate0.md). Until then
// every fact counts as lent; the check's reason says so.
export const consentStub = Object.assign(async () => true, { stub: true });

const settle = (fn) => Promise.resolve().then(fn).then((value) => ({ value }), (error) => ({ error }));
const credIdOf = (answerText) => JSON.parse(answerText).credentialStatements?.[0]?.id?.split(':').at(-1);

// payment: { shop: 'wine' | 'rail' | 'broker', agentId, payer (base58), proof (presentation JSON), challenge (issueChallenge's record) }
// deps: { verify(presentationJson) -> { status, text }, read(tool, args) (registry MCP), holderOf(credId) -> address, consent({ shop, agentId, fact }) -> boolean }
export async function checkPayment({ shop: shopKey, agentId, payer, proof, challenge }, deps = {}) {
  const shop = shopOf(shopKey);
  if (challenge?.shop !== shopKey) throw new TypeError(`challenge record is for ${challenge?.shop}, not ${shopKey}`);
  const { verify = hostedVerify, read = mcp, holderOf = grpc.holderOf, consent = consentStub } = deps;
  const agent = `Agent ${agentId}`;
  const token = { token_id: Number(agentId) };
  const unreadable = { ok: null, reason: 'not checked: registry unavailable', says: `The ${shop.noun} couldn’t read the registry.` };

  const [verified, state, record] = await Promise.all([
    settle(() => verify(typeof proof === 'string' ? proof : JSON.stringify(proof))),
    settle(() => read('is_active', token)),
    settle(() => read('agent_of', token)),
  ]);
  const registered = state.value?.exists === true;
  const checks = [];
  const add = (id, result) => checks.push({ id, ...result });

  // 1. The presentation is valid at Concordium's hosted verifier.
  const answer = verified.value;
  if (verified.error || ![200, 400].includes(answer.status)) {
    add('proof', {
      ok: null,
      reason: `not checked: verifier ${verified.error ? 'unavailable' : `answered ${answer.status}`}`,
      says: `The ${shop.noun} couldn’t check the proof.`,
    });
  } else if (answer.status === 400) {
    add('proof', { ok: false, reason: `verifier 400: ${answer.text}`, says: shop.cantProve });
  } else {
    add('proof', { ok: true, reason: 'valid at Concordium’s hosted verifier' });
  }
  const proven = checks[0].ok === true;
  const noProof = { ok: null, reason: 'not checked: no valid proof' };

  // 2. It answers this shop's challenge for this agent and this payment, with the statement this shop asked for.
  // The verifier's 200 says only "valid": it accepts a replay to another shop and an 18+ proof sent to a 21+ shop (gate 0b).
  if (!proven) add('binding', noProof);
  else {
    const decision = merchantDecision(answer, { challenge: challengeFor(shop.id, agentId, challenge.nonce), statement: challenge.statement });
    if (decision === 'accepted') add('binding', { ok: true, reason: `answers ${shop.id}’s challenge for ${agent} and this payment` });
    else if (decision === 'refused: challenge is not ours') {
      add('binding', { ok: false, reason: 'challenge is not this payment’s: made for another shop, agent or payment', says: 'The proof wasn’t made for this payment.' });
    } else add('binding', { ok: false, reason: 'proves another statement than the one this shop asked for', says: shop.cantProve });
  }
  const credId = proven ? credIdOf(answer.text) : undefined;

  // 2b. The broker's own rule: the proving credential is in its client file.
  if (shop.clientFile) {
    const client = shop.clientFile.find((c) => c.credId === credId);
    if (!proven) add('customer', noProof);
    else if (client) add('customer', { ok: true, reason: `client ${client.clientNo}` });
    else add('customer', { ok: false, reason: 'the proving credential is not in the client file', says: 'Not a customer of this broker.' });
  }

  // 3. Registry status is Active (is_active, never check-badge's HTTP code: that is 200 for a revoked agent).
  if (state.error) add('status', unreadable);
  else if (!registered) add('status', { ok: false, reason: 'not registered', says: `The Agent Registry has no ${agent}.` });
  else if (state.value.active === true && state.value.status === 'Active') add('status', { ok: true, reason: 'Active' });
  else {
    const says = state.value.status === 'Revoked' ? 'Owner revoked this agent.' : `The registry shows ${state.value.status}.`;
    add('status', { ok: false, reason: String(state.value.status), says });
  }

  // 4. The payer is the agent's own registered wallet.
  const notRegistered = { ok: false, reason: 'not registered', says: `The Agent Registry has no ${agent}.` };
  const wallet = record.value?.agent_wallet;
  if (state.error) add('payer', unreadable);
  else if (!registered) add('payer', notRegistered);
  else if (record.error) add('payer', unreadable);
  else if (typeof wallet === 'string' && payer === wallet) add('payer', { ok: true, reason: `the registered wallet ${wallet}` });
  else add('payer', { ok: false, reason: `paid from ${payer}; registered wallet ${wallet ?? 'none'}`, says: `Paid from a wallet that isn’t ${agent}’s.` });

  // 5. The proving credential belongs to the agent's registered owner account (gate 0c: one getAccountInfo(credId)).
  if (!proven) add('owner', noProof);
  else if (state.error) add('owner', unreadable);
  else if (!registered) add('owner', notRegistered);
  else if (record.error) add('owner', unreadable);
  else {
    const holder = await settle(() => holderOf(credId));
    const owner = record.value.owner_account;
    if (holder.error) {
      add('owner', { ok: null, reason: 'not checked: owner lookup unavailable', says: `The ${shop.noun} couldn’t look up ${agent}’s owner.` });
    } else if (holder.value === owner) add('owner', { ok: true, reason: `credential held by the registry owner ${owner}` });
    else add('owner', { ok: false, reason: `credential held by ${holder.value}; registry owner ${owner}`, says: `The proof isn’t from ${agent}’s owner.` });
  }

  // 6. The owner still lends this fact to this shop.
  const lent = await settle(() => consent({ shop: shopKey, agentId, fact: shop.fact }));
  if (lent.value === true) add('consent', { ok: true, reason: consent.stub ? 'stub: always lent; not read from chain yet' : 'the owner lends it' });
  else if (lent.value === false) {
    add('consent', { ok: false, reason: 'the owner stopped lending it', says: `Owner stopped lending ‘${shop.fact}’ to this ${shop.noun}.` });
  } else add('consent', { ok: null, reason: 'not checked: consent unavailable', says: `The ${shop.noun} couldn’t read the owner’s consent.` });

  const sign = checks.every((c) => c.ok === true);
  return {
    shop: shopKey,
    agentId: String(agentId),
    sign,
    slipLine: sign ? shop.slipLine : null,
    reason: sign ? null : refusal(checks),
    checks: checks.map(({ id, ok, reason }) => ({ id, ok, reason })),
    checkedAt: new Date().toISOString(),
  };
}

// One human reason. The owner's own decisions (revoke, consent) explain any refusal, so they come first;
// then the first check that failed, in order; then the first that could not run.
function refusal(checks) {
  const first = (pick) => checks.find(pick)?.says;
  return first((c) => c.ok === false && c.id === 'status' && c.says === 'Owner revoked this agent.')
    ?? first((c) => c.ok === false && c.id === 'consent')
    ?? first((c) => c.ok === false)
    ?? first((c) => c.ok === null)
    ?? 'The shop didn’t sign.';
}

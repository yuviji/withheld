// The owner proves the shop's fact once per agent: a Concordium ID proof answering the shop's one-time proof request.
// The shop checks it here before keeping it as the owner's grant, and checkPayment checks it again on every payment.
import { challengeFor, credentialOf, merchantDecision } from './zk.mjs';

const settle = (fn) => Promise.resolve().then(fn).then((value) => ({ value }), (error) => ({ error }));

// request: the shop's own record { shop, agentId, nonce, issuedAt, statement }; policy: SHOPS[shop].
// -> { ok, line, credId, owner, checks: [{ id, ok, reason }] }. ok only when every check is ok: true.
export async function checkGrant({ request, policy, presentation }, { verify, read, holderOf }) {
  const agent = `Agent ${request.agentId}`;
  const checks = [];
  const add = (id, ok, reason, says) => checks.push({ id, ok, reason, says });

  const [verified, state, record] = await Promise.all([
    settle(() => verify(typeof presentation === 'string' ? presentation : JSON.stringify(presentation))),
    settle(() => read('is_active', { token_id: Number(request.agentId) })),
    settle(() => read('agent_of', { token_id: Number(request.agentId) })),
  ]);

  const answer = verified.value;
  const cantCheck = `The ${policy.noun} couldn’t check the proof.`;
  if (verified.error || typeof answer?.status !== 'number') add('proof', null, 'not checked: verifier unavailable', cantCheck);
  else if (answer.status === 400) add('proof', false, `verifier 400: ${answer.text}`, policy.cantProve(agent));
  else if (answer.status !== 200) add('proof', null, `not checked: verifier answered ${answer.status}`, cantCheck);
  else add('proof', true, 'valid at Concordium’s hosted verifier');
  const proven = checks[0].ok === true;

  if (!proven) add('binding', null, 'not checked: no valid proof');
  else {
    const decision = merchantDecision(answer, { challenge: challengeFor(policy.id, request.agentId, request.nonce), statement: request.statement });
    if (decision === 'accepted') add('binding', true, `answers ${policy.id}’s proof request for ${agent}`);
    else if (decision === 'refused: challenge is not ours') add('binding', false, 'made for another shop, agent or request', 'The proof wasn’t made for this request.');
    else add('binding', false, 'proves another statement than the one asked for', policy.cantProve(agent));
  }

  const s = state.value;
  if (state.error || typeof s?.exists !== 'boolean') add('status', null, 'not checked: registry unavailable', `The ${policy.noun} couldn’t read the registry.`);
  else if (!s.exists) add('status', false, 'not registered', `The Agent Registry has no ${agent}.`);
  else if (s.active === true && s.status === 'Active') add('status', true, 'Active');
  else add('status', false, String(s.status), s.status === 'Revoked' ? 'Owner revoked this agent.' : `The registry shows ${s.status}.`);

  const owner = record.value?.owner_account;
  const credId = proven ? credentialOf(answer.text) : undefined;
  const lookupFailed = `The ${policy.noun} couldn’t look up ${agent}’s owner.`;
  if (!proven) add('owner', null, 'not checked: no valid proof');
  else if (record.error || typeof owner !== 'string' || !owner) add('owner', null, 'not checked: registry unavailable', `The ${policy.noun} couldn’t read the registry.`);
  else if (!credId) add('owner', null, 'not checked: no credential in the verifier’s answer', lookupFailed);
  else {
    const holder = await settle(() => holderOf(credId));
    if (holder.error || typeof holder.value !== 'string') add('owner', null, 'not checked: owner lookup unavailable', lookupFailed);
    else if (holder.value === owner) add('owner', true, `credential held by the registry owner ${owner}`);
    else add('owner', false, `credential held by ${holder.value}; registry owner ${owner}`, `The proof isn’t from ${agent}’s owner.`);
  }

  const ok = checks.every((c) => c.ok === true);
  const first = (pick) => checks.find(pick)?.says;
  const line = ok ? policy.slipLine : (first((c) => c.ok === false) ?? first((c) => c.ok === null) ?? `The ${policy.noun} didn’t accept the proof.`);
  return { ok, line, credId, owner, checks: checks.map(({ id, ok: o, reason }) => ({ id, ok: o, reason })) };
}

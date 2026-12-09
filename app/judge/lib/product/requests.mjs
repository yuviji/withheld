// The shop's proof request, as the owner app sees it: "Wine shop asks: are you 21 or older?". The agent's run
// stops there; the owner approves (one tap: a test owner's proof is made here, a wallet owner's in the browser) or
// declines; then the agent's run resumes. Requests and answers are sealed tokens the owner app carries; nothing is
// stored. An approval also returns the shop's grant token, which the agent carries to that shop from then on.
import { randomBytes } from 'node:crypto';
import { PROOF_REQUEST_TTL_MS } from '../../../../packages/withheld-shop/index.mjs';
import { recordActivity } from './activity.mjs';
import { presentAudit } from './audit.mjs';
import { AuthError, demoProve } from './owners.mjs';

export function createRequest(ctx, { agentId, owner, shopKey, shopRequest, instruction, ignoreLimit }) {
  const policy = ctx.shops[shopKey].policy;
  const request = {
    id: `req-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`, agentId: String(agentId), owner, shop: shopKey,
    shopName: policy.name, asks: policy.fact, question: policy.question ?? `${policy.name} asks: are you ${policy.fact}?`,
    instruction, ignoreLimit: Boolean(ignoreLimit), createdAt: new Date().toISOString(),
    // What a wallet owner's browser proves: requestVerifiablePresentation(challenge, credentialStatements).
    challenge: shopRequest.challenge, credentialStatements: shopRequest.credentialStatements, shopToken: shopRequest.token,
  };
  return { ...request, token: ctx.tokens.seal('request', request) };
}

export function openRequest(ctx, token, owner) {
  const request = ctx.tokens.open('request', token);
  if (!request) throw new AuthError(400, 'Send the request token from the agent’s run.');
  if (owner && request.owner !== owner.account) throw new AuthError(403, 'This request is for another owner.');
  return request;
}

// The owner's answer, sealed, for the agent's run to resume from. -> { status, line, ... } | null
export function openAnswer(ctx, token, request) {
  const answer = token ? ctx.tokens.open('answer', token) : null;
  return answer?.requestId === request.id ? answer : null;
}

// -> { status: 'approved' | 'refused', line, checks, grant: { token, ... } | null, answer (token) }
export async function approve(ctx, owner, { request: token, presentation } = {}) {
  const request = openRequest(ctx, token, owner);
  if (Date.now() - Date.parse(request.createdAt) > PROOF_REQUEST_TTL_MS) throw new AuthError(400, 'This request expired. Ask the agent again.');
  let proof = presentation;
  let audit = null;
  if (owner.kind === 'demo') {
    try {
      proof = await (ctx.prove ?? demoProve)(owner, request);
    } catch {
      // The test identity doesn't hold this fact, so no proof of it can be built.
      const cant = ctx.shops[request.shop]?.policy?.cantProve;
      const line = typeof cant === 'function' ? cant() : 'That can’t be proved from this identity.';
      await recordActivity(ctx, request.agentId, { kind: 'refused', shop: request.shop, line, instruction: request.instruction }, { resolves: request.id });
      return {
        status: 'refused', line, checks: [{ ok: false, reason: line }], grant: null, provedBy: 'Concordium ID proof',
        answer: ctx.tokens.seal('answer', { requestId: request.id, status: 'refused', line, checks: [], at: new Date().toISOString() }),
      };
    }
    audit = await attachAudit(ctx, owner, request);
  }
  else if (!proof) throw new AuthError(400, 'Send the presentation from your wallet.');
  const result = await ctx.shops[request.shop].grant({
    agentId: request.agentId, request: request.shopToken, presentation: proof, ...(audit ? { audit } : {}),
  });
  const status = result.ok ? 'approved' : 'refused';
  await recordActivity(ctx, request.agentId, result.ok ? null : { kind: 'refused', shop: request.shop, line: result.line, instruction: request.instruction }, { resolves: request.id });
  return {
    status, line: result.line, checks: result.checks, grant: result.grant ?? null,
    provedBy: owner.kind === 'demo' ? 'Concordium ID proof' : 'Your Concordium wallet',
    answer: ctx.tokens.seal('answer', { requestId: request.id, status, line: result.line, checks: result.checks, at: new Date().toISOString() }),
  };
}

// The V1 presentation, when this process can build one. A failure here leaves the v0 grant to stand on its own.
async function attachAudit(ctx, owner, request) {
  try {
    const present = ctx.audit?.present ?? presentAudit;
    const out = await present(owner, request);
    if (!out?.verificationRequest || !out?.presentation) return null;
    return out;
  } catch {
    return null;
  }
}

export async function decline(ctx, owner, { request: token } = {}) {
  const request = openRequest(ctx, token, owner);
  const line = `The owner said no. Nothing was proved to the ${request.shopName}.`;
  await recordActivity(ctx, request.agentId, { kind: 'declined', shop: request.shop, line, instruction: request.instruction }, { resolves: request.id });
  return { status: 'declined', line, answer: ctx.tokens.seal('answer', { requestId: request.id, status: 'declined', line, at: new Date().toISOString() }) };
}

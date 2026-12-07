// The shop's proof request, as the owner app sees it: "Demo wine shop asks: are you 21 or older?". The agent's run
// stops there; the owner approves (one tap: a demo owner's proof is made here, a wallet owner's in the browser) or
// declines; then the agent's run resumes. Requests and answers are write-once store records.
import { randomBytes } from 'node:crypto';
import { AuthError, demoProve } from './owners.mjs';

const rid = () => `req-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;
const isRid = (v) => /^req-[0-9a-z]+-[0-9a-f]{8}$/.test(v ?? '');

export async function createRequest(ctx, { agentId, owner, shopKey, shopRequest, instruction, ignoreLimit }) {
  const policy = ctx.shops[shopKey].policy;
  const request = {
    id: rid(), agentId: String(agentId), owner, shop: shopKey, shopName: policy.name, asks: policy.fact,
    question: `${policy.name} asks: are you ${policy.fact}?`,
    instruction, ignoreLimit: Boolean(ignoreLimit), createdAt: new Date().toISOString(),
    // What a wallet owner's browser proves: requestVerifiablePresentation(challenge, credentialStatements).
    challenge: shopRequest.challenge, credentialStatements: shopRequest.credentialStatements, token: shopRequest.token,
  };
  await ctx.store.put(`requests/${request.id}`, request);
  await ctx.store.put(`requests-by-agent/${agentId}/${request.id}`, { id: request.id });
  return request;
}

export async function requestOf(ctx, id) {
  const request = isRid(id) ? await ctx.store.get(`requests/${id}`) : null;
  if (!request) throw new AuthError(404, 'No such request.');
  return { request, answer: await ctx.store.get(`answers/${id}`) };
}

const publicRequest = (r, answer) => ({
  id: r.id, agentId: r.agentId, shop: r.shop, shopName: r.shopName, asks: r.asks, question: r.question, instruction: r.instruction,
  createdAt: r.createdAt, challenge: r.challenge, credentialStatements: r.credentialStatements, answer: answer ?? null,
});

export async function requestsFor(ctx, agentId, { open = true } = {}) {
  const keys = await ctx.store.list(`requests-by-agent/${agentId}/`);
  const all = await Promise.all(keys.map(async (k) => {
    const id = k.split('/').pop();
    const [r, a] = await Promise.all([ctx.store.get(`requests/${id}`), ctx.store.get(`answers/${id}`)]);
    return r ? publicRequest(r, a) : null;
  }));
  return all.filter((r) => r && (!open || !r.answer)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// -> { status: 'approved' | 'refused', line, checks, grant? }
export async function approve(ctx, owner, id, { presentation } = {}) {
  const { request, answer } = await requestOf(ctx, id);
  if (request.owner !== owner.account) throw new AuthError(403, 'This request is for another owner.');
  if (answer) throw new AuthError(409, 'This request was already answered.');
  let proof = presentation;
  if (owner.kind === 'demo') proof = await demoProve(owner, request);
  else if (!proof) throw new AuthError(400, 'Send the presentation from your wallet.');
  const shop = ctx.shops[request.shop];
  const result = await shop.grant({ agentId: request.agentId, request: request.token, presentation: proof });
  const out = {
    status: result.ok ? 'approved' : 'refused', line: result.line, checks: result.checks, grant: result.grant ?? null,
    provedBy: owner.kind === 'demo' ? 'Demo: a test key proves for a fictional owner' : 'Your Concordium wallet',
    at: new Date().toISOString(),
  };
  if (!(await ctx.store.put(`answers/${id}`, out))) throw new AuthError(409, 'This request was already answered.');
  return out;
}

export async function decline(ctx, owner, id) {
  const { request } = await requestOf(ctx, id);
  if (request.owner !== owner.account) throw new AuthError(403, 'This request is for another owner.');
  const out = { status: 'declined', line: `The owner said no. Nothing was proved to the ${request.shopName}.`, at: new Date().toISOString() };
  if (!(await ctx.store.put(`answers/${id}`, out))) throw new AuthError(409, 'This request was already answered.');
  return out;
}

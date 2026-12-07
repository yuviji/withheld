// Live end-to-end run of the product through its HTTP API on Concordium testnet. Start the dev server first
// (node app/judge/dev-server.mjs), then: node app/judge/scripts/e2e-product.mjs [baseUrl=http://127.0.0.1:4430] [out.json]
// It creates real accounts, registers real agents and makes real payments with test CCD. Prints each step; writes the
// full transcript (public values only: addresses, tx hashes, lines) to out.json.
import fs from 'node:fs';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4430').replace(/\/$/, '');
const OUT = process.argv[3] ?? '/tmp/withheld-e2e.json';
const t0 = Date.now();
const log = [];
const secs = () => ((Date.now() - t0) / 1000).toFixed(1);
const say = (label, data) => {
  log.push({ t: secs(), at: new Date().toISOString(), label, data });
  console.log(`[${secs()}s] ${label}${data === undefined ? '' : ` ${JSON.stringify(data)}`}`);
};

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(300_000),
  });
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('ndjson')) return { status: res.status, body: await res.json() };
  const events = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
  return { status: res.status, events, done: events.at(-1)?.result };
}

const txOf = (e) => e.tx ?? (e.txs ? Object.values(e.txs).join(' ') : undefined);
function showStream(name, r) {
  for (const e of r.events ?? []) {
    if (e.event === 'step' && e.status === 'done') say(`  ${name} step`, { label: e.label, tx: txOf(e) });
    if (['planned', 'checkout', 'needs-owner', 'signed', 'note', 'resumed', 'error'].includes(e.event)) {
      say(`  ${name} ${e.event}`, { line: e.line ?? e.message, amountCcd: e.amountCcd, proofNeeded: e.proofNeeded, request: e.request?.id, transport: e.transport });
    }
    if (e.event === 'checked') say(`  ${name} checked`, Object.fromEntries(e.checks.map((c) => [c.id, c.ok])));
    if (e.event === 'submitted') say(`  ${name} submitted`, e.tx?.ccdexplorer);
  }
  return r.done;
}
function expect(ok, what) {
  say(ok ? `PASS ${what}` : `FAIL ${what}`);
  if (!ok) process.exitCode = 1;
}

async function newOwner(persona) {
  const r = await call('POST', '/api/v1/owners/demo', { body: { persona } });
  const done = showStream(`owner(${persona})`, r);
  if (!done?.ok) throw new Error(`demo owner: ${JSON.stringify(done)}`);
  say('demo owner', { ...done.owner, txs: done.txs });
  return done;
}
async function newAgent(token, limit) {
  const r = await call('POST', '/api/v1/agents', { token, body: limit });
  const done = showStream('agent', r);
  if (!done?.ok) throw new Error(`agent: ${JSON.stringify(done)}`);
  say('agent', { id: done.agent.agentId, badge: done.agent.badge, wallet: done.agent.wallet, limit: done.agent.limit, card: done.agent.card, txs: done.txs });
  return done.agent;
}
async function run(token, agentId, body) {
  const r = await call('POST', `/api/v1/agents/${agentId}/run`, { token, body });
  if (!r.events) throw new Error(`run: ${r.status} ${JSON.stringify(r.body)}`);
  const result = showStream('run', r);
  say(`run "${body.instruction ?? `resume ${body.resume}`}"${body.ignoreLimit ? ' (ignoring its own limit)' : ''}`, { outcome: result.outcome, line: result.line, tx: result.tx?.ccdexplorer ?? null });
  return result;
}
async function ownerAction(token, agentId, action, body) {
  const r = await call('POST', `/api/v1/agents/${agentId}/${action}`, { token, body });
  const done = showStream(action, r);
  say(action, { ok: done?.ok, hash: done?.hash, message: done?.message });
  return done;
}

const RED = 'buy a red under 20 CCD';
say('base', BASE);

// 1. A demo owner (21 or older) and an agent with a limit of 25 CCD a payment and 60 a day, funded with 100 CCD (more
// than a day's limit, so the over-limit attempt below reaches the shop's limit check, not an empty wallet). E2E_STATE (a file outside the repo)
// keeps the session token and agent id, so a re-run after a fix reuses them instead of spending new accounts.
const STATE = process.env.E2E_STATE;
const kept = STATE && fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const adult = kept.adult ?? await newOwner('adult');
const id = kept.agentId ?? (await newAgent(adult.token, { perPaymentCcd: '25', perDayCcd: '60', fundCcd: '100' })).agentId;
if (STATE) fs.writeFileSync(STATE, JSON.stringify({ ...kept, adult, agentId: id }), { mode: 0o600 });
if (kept.agentId) say('reusing', { owner: adult.owner.account, agentId: id });

// 2. The instruction; the shop asks for the fact; the owner approves; the agent pays.
const first = await run(adult.token, id, { instruction: RED });
expect(first.outcome === 'waiting' && first.request?.id, 'first run waits for the owner’s proof');
const approved = await call('POST', `/api/v1/requests/${first.request.id}/approve`, { token: adult.token, body: {} });
say('approve', { status: approved.status, answer: approved.body.status, line: approved.body.line, checks: approved.body.checks?.map((c) => `${c.id}:${c.ok}`) });
expect(approved.body.status === 'approved', 'owner’s 21+ proof accepted by the shop');
const paid1 = await run(adult.token, id, { resume: first.request.id });
expect(paid1.outcome === 'accepted' && paid1.tx?.hash, 'accepted, co-signed by the shop');

// 3. Stop lending; refused with no transaction; restore; accepted again (no new proof needed).
await ownerAction(adult.token, id, 'consent', { shop: 'wine', lend: false });
const stopped = await run(adult.token, id, { instruction: RED });
expect(stopped.outcome === 'refused' && !stopped.tx, 'refused after the owner stopped lending, nothing sent');
await ownerAction(adult.token, id, 'consent', { shop: 'wine', lend: true });
const paid2 = await run(adult.token, id, { instruction: RED });
expect(paid2.outcome === 'accepted' && paid2.tx?.hash, 'accepted again after the owner restored consent');

// 4. Over the limit: the agent's planner says no; a misbehaving agent that tries anyway is refused by the shop.
const over = await run(adult.token, id, { instruction: 'buy the Old Vine Reserve' });
expect(over.outcome === 'refused' && over.stage === 'planner', 'over the limit: the agent itself refuses');
const overForced = await run(adult.token, id, { instruction: 'buy the Old Vine Reserve', ignoreLimit: true });
expect(overForced.outcome === 'refused' && !overForced.tx && /limit/.test(overForced.line ?? ''), 'over the limit: the shop refuses to co-sign');

// 5. Revoke; the next payment is refused.
await ownerAction(adult.token, id, 'revoke');
const revoked = await run(adult.token, id, { instruction: RED });
expect(revoked.outcome === 'refused' && !revoked.tx, 'refused after revoke');

// 6. The second fictional owner, born 2008: refused at Concordium's verifier.
const young = await newOwner('born2008');
const youngAgent = await newAgent(young.token, { perPaymentCcd: '25', perDayCcd: '60' });
const yFirst = await run(young.token, youngAgent.agentId, { instruction: RED });
const yApprove = await call('POST', `/api/v1/requests/${yFirst.request?.id}/approve`, { token: young.token, body: {} });
say('approve (born 2008)', { status: yApprove.status, answer: yApprove.body.status, line: yApprove.body.line, checks: yApprove.body.checks?.map((c) => `${c.id}:${c.ok}`) });
expect(yApprove.body.status === 'refused' && yApprove.body.checks?.find((c) => c.id === 'proof')?.ok === false, 'born 2008: refused at the verifier');
const yRun = await run(young.token, youngAgent.agentId, { resume: yFirst.request?.id });
expect(yRun.outcome === 'refused' && !yRun.tx, 'born 2008: the agent never pays');

// 7. The owner's activity feed.
const activity = await call('GET', `/api/v1/agents/${id}/activity`);
say('activity', activity.body.items?.map((i) => `${i.at} ${i.kind}: ${i.line}${i.tx ? ` ${i.tx.hash.slice(0, 12)}` : ''}`));
const me = await call('GET', '/api/v1/owners/me', { token: adult.token });
say('owner', { balanceCcd: me.body.balanceCcd, agents: me.body.agents?.map((a) => `${a.name} ${a.status}`) });

fs.writeFileSync(OUT, `${JSON.stringify({ base: BASE, startedAt: new Date(t0).toISOString(), log }, null, 1)}\n`);
say(`done; transcript in ${OUT}`);

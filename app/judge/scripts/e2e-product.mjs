// Live end-to-end run of the product through its HTTP API on Concordium testnet. Start the dev server first
// (node app/judge/dev-server.mjs), then: node app/judge/scripts/e2e-product.mjs [--base <url>] [out.json]
// Against a protected Vercel preview: VERCEL_BYPASS=<protection-bypass token> node … --base https://<preview>.vercel.app
// It creates real accounts, registers real agents and makes real payments with test CCD. Prints each step; writes the
// full transcript (public values only: addresses, tx hashes, lines) to out.json.
import fs from 'node:fs';

const argv = process.argv.slice(2);
const baseAt = argv.indexOf('--base');
const BASE = (baseAt >= 0 ? argv[baseAt + 1] : argv.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:4430').replace(/\/$/, '');
const OUT = argv.filter((a, i) => !/^https?:/.test(a) && a !== '--base' && argv[i - 1] !== '--base')[0] ?? '/tmp/withheld-e2e.json';
const BYPASS = process.env.VERCEL_BYPASS ? { 'x-vercel-protection-bypass': process.env.VERCEL_BYPASS } : {};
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
    headers: { 'content-type': 'application/json', ...BYPASS, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(300_000),
  });
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('ndjson')) return { status: res.status, body: await res.json() };
  const events = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
  return { status: res.status, events, done: events.at(-1)?.result };
}

const txOf = (e) => e.tx?.hash ?? (e.txs ? Object.values(e.txs).map((t) => t.hash).join(' ') : undefined);
function showStream(name, r) {
  for (const e of r.events ?? []) {
    if (e.event === 'step' && e.status === 'done') say(`  ${name} step`, { label: e.label, tx: txOf(e) });
    if (['planned', 'checkout', 'needs-owner', 'signed', 'note', 'resumed', 'error'].includes(e.event)) {
      say(`  ${name} ${e.event}`, { line: e.line, planner: e.plannerLabel, why: e.why ?? undefined, tokens: e.plan?.tokens, plannerMs: e.plan?.ms, fallback: e.plan?.fallback, amountCcd: e.amountCcd, proofNeeded: e.proofNeeded, request: e.request?.id, transport: e.transport });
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
  say(`run "${body.instruction ?? 'resume after the owner’s answer'}"${body.ignoreLimit ? ' (ignoring its own limit)' : ''}`, { outcome: result.outcome, line: result.line, tx: result.tx?.ccdexplorer ?? null, checks: result.checks?.map((c) => `${c.id}:${c.ok}`) });
  return result;
}
async function ownerAction(token, agentId, action, body) {
  const r = await call('POST', `/api/v1/agents/${agentId}/${action}`, { token, body });
  const done = showStream(action, r);
  say(action, { ok: done?.ok, tx: done?.tx?.ccdexplorer, line: done?.line });
  return done;
}
async function approve(token, request) {
  const r = await call('POST', '/api/v1/requests/approve', { token, body: { request: request.token } });
  say('approve', { status: r.status, answer: r.body.status, line: r.body.line, checks: r.body.checks?.map((c) => `${c.id}:${c.ok}`), owner: r.body.checks?.find((c) => c.id === 'owner')?.reason });
  return r.body;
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

// 2. The instruction; the shop asks for the fact; the owner approves; the agent pays and keeps the shop's grant token.
const first = await run(adult.token, id, { instruction: RED });
expect(first.outcome === 'waiting' && first.request?.token, 'first run waits for the owner’s proof');
const approved = await approve(adult.token, first.request);
expect(approved.status === 'approved' && approved.grant?.token, 'owner’s 21+ proof accepted by the shop');
const grant = approved.grant.token;
const paid1 = await run(adult.token, id, { resume: first.request.token, answer: approved.answer, grant });
expect(paid1.outcome === 'accepted' && paid1.tx?.hash, 'accepted, co-signed by the shop');
say('owner check at pay', paid1.receipt?.checks?.find((c) => c.id === 'owner')?.reason);
const hex = (v, n) => typeof v === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(v);
const r1 = paid1.receipt ?? {};
expect(hex(r1.agentPublicKey, 64) && hex(r1.paymentSigHex, 128) && hex(r1.sponsorPublicKey, 64) && hex(r1.sponsorSigHex, 128) && r1.sponsorPublicKey !== r1.agentPublicKey,
  'the receipt carries both public keys and both signatures of this payment');

// 3. Stop lending; refused with no transaction; restore; accepted again (no new proof needed).
await ownerAction(adult.token, id, 'consent', { shop: 'wine', lend: false });
const stopped = await run(adult.token, id, { instruction: RED, grant });
expect(stopped.outcome === 'refused' && !stopped.tx, 'refused after the owner stopped lending, nothing sent');
await ownerAction(adult.token, id, 'consent', { shop: 'wine', lend: true });
const paid2 = await run(adult.token, id, { instruction: RED, grant });
expect(paid2.outcome === 'accepted' && paid2.tx?.hash, 'accepted again after the owner restored consent');

// 4. Over the limit: the agent's planner says no; a misbehaving agent that tries anyway is refused by the shop.
const over = await run(adult.token, id, { instruction: 'buy the Old Vine Reserve', grant });
expect(over.outcome === 'refused' && over.stage === 'planner', 'over the limit: the agent itself refuses');
const overForced = await run(adult.token, id, { instruction: 'buy the Old Vine Reserve', ignoreLimit: true, grant });
expect(overForced.outcome === 'refused' && !overForced.tx && /limit/.test(overForced.line ?? ''), 'over the limit: the shop refuses to co-sign');

// 5. Revoke; the next payment is refused.
await ownerAction(adult.token, id, 'revoke');
const revoked = await run(adult.token, id, { instruction: RED, grant });
expect(revoked.outcome === 'refused' && !revoked.tx, 'refused after revoke');

// 6. The second fictional owner, born 2008: refused at Concordium's verifier.
const young = await newOwner('born2008');
const youngAgent = await newAgent(young.token, { perPaymentCcd: '25', perDayCcd: '60' });
const yFirst = await run(young.token, youngAgent.agentId, { instruction: RED });
const yApprove = await approve(young.token, yFirst.request);
expect(yApprove.status === 'refused' && yApprove.checks?.find((c) => c.id === 'proof')?.ok === false, 'born 2008: refused at the verifier (a 200 answer)');
const yRun = await run(young.token, youngAgent.agentId, { resume: yFirst.request.token, answer: yApprove.answer });
expect(yRun.outcome === 'refused' && !yRun.tx && yRun.checks?.length > 0, 'born 2008: the agent never pays, and the result carries the checks');

// 7. The owner's activity feed.
const activity = await call('GET', `/api/v1/agents/${id}/activity`, { token: adult.token });
say('activity', activity.body.items?.map((i) => `${i.at} ${i.kind}: ${i.line}${i.tx ? ` ${i.tx.hash.slice(0, 12)}` : ''}${i.resolved ? ` (resolved: ${i.resolved.status})` : ''}`));
const publicView = await call('GET', `/api/v1/agents/${id}/activity`);
expect(publicView.body.private === false && publicView.body.items.every((i) => i.source === 'chain'), 'activity without the owner’s session shows chain events only');
const receipts = await call('GET', `/api/v1/agents/${id}/receipts`, { token: adult.token });
say('receipts', receipts.body.receipts?.map((r) => `${r.amountCcd} CCD ${r.receiptUrl}`));
const receipt = receipts.body.receipts?.[0] ? await call('GET', receipts.body.receipts[0].receiptUrl) : null;
const long = await call('POST', `/api/v1/agents/${id}/run`, { token: adult.token, body: { instruction: 'x'.repeat(281) } });
expect(long.done?.outcome === 'refused' && /280/.test(long.done?.line ?? ''), 'an instruction over 280 characters is refused plainly');
say('receipt', receipt?.body && { agent: receipt.body.agentName, amountCcd: receipt.body.amountCcd, sponsoredByShop: receipt.body.sponsoredByShop, memo: receipt.body.memo });
const me = await call('GET', '/api/v1/owners/me', { token: adult.token });
say('owner', { balanceCcd: me.body.balanceCcd, deployTx: me.body.owner?.deployTx?.hash, fundTx: me.body.owner?.fundTx?.hash, agents: me.body.agents?.map((a) => `${a.name} ${a.status}`) });
const out = await call('POST', '/api/v1/owners/logout', { token: adult.token });
const after = await call('GET', '/api/v1/owners/me', { token: adult.token });
expect(out.status === 200 && after.status === 401, 'logout ends the session');

fs.writeFileSync(OUT, `${JSON.stringify({ base: BASE, startedAt: new Date(t0).toISOString(), log }, null, 1)}\n`);
say(`done; transcript in ${OUT}`);

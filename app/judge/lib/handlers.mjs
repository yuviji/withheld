// GET /api/state and POST /api/run (CONTRACT.md), as Node (req, res) handlers: the same code runs on Vercel and in
// dev-server.mjs. ctx: { keys (loadKeys()), lock, funds (fundsGuard()), read (registry MCP), recorded(), run (wineRun) }.
import { mcp } from '../../spike/mcp.mjs';
import { AGENTS, SHOP } from './config.mjs';
import { fundsGuard } from './funds.mjs';
import { loadKeys } from './keys.mjs';
import { lockFrom } from './lock.mjs';
import { readRecorded } from './recorded.mjs';
import { wineRun } from './run.mjs';

const MAX_BODY = 1024;
const NO_KEYS = 'This copy of the page has no test keys, so it shows recorded runs only.';
const NO_LOCK_STORE = 'The page couldn’t reach its lock store. Try again in a minute.';

export function defaultContext(env = process.env) {
  return { keys: loadKeys(env), lock: lockFrom(env), funds: fundsGuard(), read: mcp, recorded: readRecorded, run: wineRun };
}

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function withTimeout(promise, ms) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

async function statusOf(read, agentId) {
  try {
    const s = await withTimeout(read('is_active', { token_id: agentId }), 8000);
    return s?.exists === true && typeof s.status === 'string' ? s.status : null;
  } catch {
    return null;
  }
}

// Live runs need the test keys and enough test CCD in the shop's sponsor account and Agent 1799's wallet.
async function liveNow(ctx) {
  if (!ctx.keys.ok) return { ok: false, reason: NO_KEYS };
  return ctx.funds.check();
}

export async function stateHandler(req, res, ctx) {
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });
  const [liveness, busy, ...statuses] = await Promise.all([
    liveNow(ctx),
    ctx.keys.ok ? ctx.lock.busy().catch(() => false) : false,
    ...Object.values(AGENTS).map((a) => statusOf(ctx.read, a.agentId)),
  ]);
  const readAt = new Date().toISOString();
  return json(res, 200, {
    live: liveness.ok,
    liveReason: liveness.reason,
    busy,
    agents: Object.values(AGENTS).map((a, i) => ({
      key: a.key, agentId: a.agentId, name: a.name, badge: a.badge, wallet: a.wallet, ownerLabel: a.ownerLabel,
      status: statuses[i], statusReadAt: readAt,
    })),
    shop: { id: SHOP.id, name: SHOP.name, asks: SHOP.asks, amount: SHOP.amount, currency: SHOP.currency, sponsor: SHOP.sponsor },
    recorded: ctx.recorded(),
  });
}

async function readBody(req) {
  if (req.body !== undefined && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body; // Vercel parsed it
  if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) return JSON.parse(String(req.body));
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > MAX_BODY) throw new Error('too large');
  }
  return JSON.parse(text || '{}');
}

const clientIp = (req) => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';

export async function runHandler(req, res, ctx) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  let body;
  try {
    body = await readBody(req);
  } catch {
    return json(res, 400, { error: 'Send {"shop": "wine", "owner": "owner" | "owner2"}.' });
  }
  if (body?.shop !== SHOP.id || !Object.hasOwn(AGENTS, body?.owner)) {
    return json(res, 400, { error: 'Send {"shop": "wine", "owner": "owner" | "owner2"}.' });
  }
  const liveness = await liveNow(ctx);
  if (!liveness.ok) return json(res, 503, { live: false, message: liveness.reason });
  // The lock first, the rate limit second: a press that finds the page busy doesn't use up one of the visitor's runs.
  let lockId;
  try {
    lockId = await ctx.lock.acquire();
  } catch {
    return json(res, 503, { message: NO_LOCK_STORE });
  }
  if (!lockId) return json(res, 409, { busy: true, message: 'Someone else’s run is going. Try again in a few seconds.' });
  const release = () => ctx.lock.release(lockId).catch(() => {});
  let allowed;
  try {
    allowed = await ctx.lock.allow(clientIp(req));
  } catch {
    await release();
    return json(res, 503, { message: NO_LOCK_STORE });
  }
  if (!allowed) {
    await release();
    return json(res, 429, { message: 'That’s a lot of runs. Try again in a few minutes.' });
  }
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  try {
    // The run goes on if the page closes: once the shop has signed, the payment should still finalize.
    await ctx.run(body.owner, { keys: ctx.keys.keys, emit: (event) => res.writableEnded || res.write(`${JSON.stringify(event)}\n`) });
  } finally {
    await release();
    res.end();
  }
}

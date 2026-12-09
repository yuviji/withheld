// The product's HTTP surface (ARCHITECTURE.md): /api/v1/*, /shops/*, /cards/*, /mcp. One Node (req, res) handler, the same
// on Vercel (api/product.mjs) and in dev-server.mjs. Chain writes stream NDJSON: step events, then done.
// Every error is { line, code? } in plain words; internal detail never reaches a visitor.
import { createHash } from 'node:crypto';
import { ccdText, clientIp, readJson, shopHandler, StoreUnavailable, txLinks } from '../../../../packages/withheld-shop/index.mjs';
import { AccountsExhausted } from './accounts.mjs';
import { BudgetExhausted } from './budget.mjs';
import { activityOf, receiptsOf } from './activity.mjs';
import {
  agentsOf, agentView, attachWalletAgent, cardFor, createAgentDemo, fundAgent, prepareWalletAgent, revokeAgent, setConsent, setLimit,
} from './agents.mjs';
import { balanceOf, waitFinal } from './chain.mjs';
import { networksReader } from './networks.mjs';
import { AuthError, createDemoOwner, ownerOf, ownerView, PERSONAS, walletChallenge, walletSession } from './owners.mjs';
import { approve, decline } from './requests.mjs';
import { listedShopRecord, marketShops, mcpEndpoint, serveStoredShop } from './mcp.mjs';
import { prepareRun, runAgent } from './runner.mjs';

// Per instance, in memory (no store operations); with a Redis store the SHARED kinds are also counted across every
// server (one request per check). Reads and shop routes stay per instance: an owner page polls, and Redis commands
// are the free plan's budget. The store-backed caps on new accounts are in accounts.mjs.
const SHARED = new Set(['owner', 'ownerAll', 'signIn', 'signInAll', 'agent', 'run', 'runAgent', 'runAll', 'write']);
const LIMITS = {
  owner: [3, 3600], ownerAll: [40, 3600],
  signIn: [10, 600], signInAll: [300, 600],
  agent: [6, 3600],
  run: [30, 600], runAgent: [20, 3600], runAll: [150, 3600],
  shop: [60, 600], shopAll: [600, 600], grant: [10, 600],
  write: [30, 600], read: [120, 600], readAll: [1500, 600],
};
export function limiter(now = Date.now) {
  const counts = new Map();
  return (kind, who = 'all') => {
    const [max, windowS] = LIMITS[kind];
    const key = `${kind}:${who}:${Math.floor(now() / 1000 / windowS)}`;
    if (counts.size > 20_000) counts.clear();
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n <= max;
  };
}

const TX_KEYS = new Set(['tx', 'fundTx', 'deployTx']);
const isHash = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
// One transaction shape everywhere: { hash, ccdexplorer, ccdscan }.
export function linked(value) {
  if (Array.isArray(value)) return value.map(linked);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => {
    if (TX_KEYS.has(k) && isHash(v)) return [k, txLinks(v)];
    if (k === 'txs' && v && typeof v === 'object' && !Array.isArray(v)) return [k, Object.fromEntries(Object.entries(v).map(([n, h]) => [n, isHash(h) ? txLinks(h) : linked(h)]))];
    return [k, linked(v)];
  }));
}

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(linked(body)));
}
const fail = (res, status, line, code, extra = {}) => send(res, status, { line, ...(code ? { code } : {}), ...extra });

// When the demo's storage runs out, the API names the recorded run. The product pages do not show that line.
const PAUSED = 'Live runs are paused for now. Watch the recorded run:';
const RECORDED = { recordedUrl: '/judge' };

const plainError = (err) => {
  if (err instanceof AuthError) return { status: err.status, line: err.message, ...(err.code ? { code: err.code } : {}) };
  if (err instanceof AccountsExhausted) return { status: 503, line: err.message, code: 'accounts' };
  if (err instanceof BudgetExhausted) return { status: 503, line: err.message.startsWith('That’s the most') ? err.message : PAUSED, code: 'budget', extra: RECORDED };
  // No shared store, Redis over its command quota or down; Vercel Blob suspended (over its quota), rate-limited or down.
  if (err instanceof StoreUnavailable || /^Blob(StoreSuspended|ServiceRateLimited|ServiceNotAvailable|StoreNotFound)/.test(err?.name ?? '')
    || /suspended|quota|rate.?limit/i.test(String(err?.message ?? ''))) {
    return { status: 503, line: PAUSED, code: 'store', extra: RECORDED };
  }
  if (err instanceof SyntaxError) return { status: 400, line: 'Send JSON.' };
  return { status: 500, line: 'Something broke on our side. Try again in a minute.' };
};

// NDJSON: run(step, emit) emits step lines; its return value is the final `done`. Errors end with `error` then `done`.
async function stream(res, run) {
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  const emit = (event) => res.writableEnded || res.write(`${JSON.stringify(linked(event))}\n`);
  try {
    const result = await run((step) => emit({ event: 'step', ...step }), emit);
    if (result !== undefined) emit({ event: 'done', result: { ok: true, ...result } });
  } catch (err) {
    const { line, code, extra } = plainError(err);
    emit({ event: 'error', line, ...(code ? { code } : {}), ...extra });
    emit({ event: 'done', result: { ok: false, line, ...(code ? { code } : {}), ...extra } });
  } finally {
    res.end();
  }
}

const tokenOf = (req) => {
  const auth = String(req.headers?.authorization ?? '');
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
};
const tokenId = (token) => createHash('sha256').update(token).digest('hex').slice(0, 32);

export function productRouter(ctx, { selfUrl } = {}) {
  const allow = limiter();
  // Every check must pass in memory first; then the shared ones once more in Redis (one request), when there is Redis.
  // A Redis error doesn't block: the per-instance caps already held.
  const allowAll = async (...checks) => {
    if (!checks.every(([kind, who]) => allow(kind, who))) return false;
    const shared = checks.filter(([kind]) => SHARED.has(kind));
    if (!ctx.store.count || !shared.length) return true;
    const t = Date.now() / 1000;
    const adds = shared.map(([kind, who = 'all']) => {
      const [, windowS] = LIMITS[kind];
      return [`rate/${kind}/${String(who).replace(/[^a-z0-9._-]/gi, '-').slice(0, 80)}/${Math.floor(t / windowS)}`, 1, windowS];
    });
    const counts = await ctx.store.count(adds).catch(() => null);
    return !counts || counts.every((n, i) => n <= LIMITS[shared[i][0]][0]);
  };
  const shopAllow = (route, ip) => (route === 'POST /grants' ? allow('grant', ip) : true) && allow('shop', ip) && allow('shopAll');
  const shopRoutes = Object.values(ctx.shops).map((shop) => shopHandler(shop, { allow: shopAllow }));
  const running = new Set();
  const loggedOut = new Map(); // token id -> checked-at ms (true) for this instance; the store holds the shared list
  let transport; // the agent reaches the shops over HTTP when this deploy can call itself, else in process

  async function shopBase(req) {
    if (process.env.WITHHELD_SHOP_TRANSPORT === 'inprocess') return undefined;
    const base = selfUrl ?? process.env.WITHHELD_SELF_URL ?? `${req.headers['x-forwarded-proto'] ?? 'http'}://${req.headers.host}`;
    if (transport?.base === base) return transport.ok ? base : undefined;
    const ok = await fetch(`${base}/shops/wine`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok && r.json()).then((b) => b?.key === 'wine', () => false);
    transport = { base, ok };
    return ok ? base : undefined;
  }

  // The owner behind the bearer token, unless that session logged out. Writes check the shared logout list every time;
  // reads at most once a minute per token per instance. A store that can't answer fails closed.
  async function owned(req, { fresh = false } = {}) {
    const owner = ownerOf(ctx, req);
    const id = tokenId(tokenOf(req));
    const seen = loggedOut.get(id);
    if (seen === true) throw new AuthError(401, 'Start an owner session first.');
    if (fresh || seen === undefined || Date.now() - seen > 60_000) {
      let out;
      try {
        out = await ctx.store.get(`logout/${id}`);
      } catch (err) {
        if (plainError(err).code === 'store') throw err; // over quota or no store: the paused line
        throw new AuthError(503, 'Couldn’t check this session just now. Try again in a moment.');
      }
      if (out) {
        loggedOut.set(id, true);
        throw new AuthError(401, 'Start an owner session first.');
      }
      if (loggedOut.size > 10_000) loggedOut.clear();
      loggedOut.set(id, Date.now());
    }
    return owner;
  }
  const writer = (req) => owned(req, { fresh: true });
  const optionalOwner = (req) => (tokenOf(req) ? owned(req).catch(() => null) : null);
  const ready = () => {
    if (!ctx.ready) throw new AuthError(503, `This deploy isn’t set up for that yet (missing ${ctx.missing.join(', ')}).`);
  };
  const capped = async (...checks) => {
    if (!(await allowAll(...checks))) throw new AuthError(429, 'That’s a lot of requests. Try again in a few minutes.');
  };
  const readCap = (req) => {
    if (!allow('read', clientIp(req)) || !allow('readAll')) throw new AuthError(429, 'That’s a lot of requests. Try again in a few minutes.');
  };

  const networks = ctx.networks ?? networksReader();
  const routes = [
    ['GET', /^\/api\/v1$/, async (req, res) => send(res, 200, {
      product: 'Withheld', network: 'Concordium testnet', ready: ctx.ready, missing: ctx.missing,
      shops: await marketShops(ctx), store: ctx.store.kind, planner: ctx.plan?.kind ?? 'rules',
      walletConnectProjectId: ctx.walletConnectProjectId ?? null,
    })],
    // The store-backed write budget (budget.mjs): counted writes this month, day and hour, against the caps; with Redis
    // also the month's command count. At most one store read a minute per instance (state() is cached).
    ['GET', /^\/api\/v1\/budget$/, async (req, res) => {
      readCap(req);
      const rec = ctx.budget ? await ctx.budget.state() : null;
      const redis = ctx.store.commands ? await ctx.store.commands() : undefined;
      return send(res, 200, rec ? { month: rec.month, day: rec.day, hour: rec.hour, counters: rec.counters ?? {}, caps: ctx.budget.caps, store: ctx.store.kind, redisCommands: redis } : { month: null });
    }],
    // The registry read on testnet and on mainnet, with the same reader; read-only, mainnet kept 5 minutes in memory.
    ['GET', /^\/api\/v1\/networks$/, async (req, res) => {
      readCap(req);
      const out = await networks();
      const slots = Object.values(out.networks);
      return slots.every((n) => n.line) ? fail(res, 503, slots[0].line, 'registry') : send(res, 200, out);
    }],
    ['POST', /^\/api\/v1\/owners\/new$/, async (req, res) => {
      ready();
      const body = await readJson(req);
      if (!Object.hasOwn(PERSONAS, body.persona ?? '')) return fail(res, 400, 'persona must be "adult" or "born2008"');
      if (!(await allowAll(['owner', clientIp(req)], ['ownerAll']))) return fail(res, 429, 'That’s a lot of new owners. Try again in an hour.');
      return stream(res, (step) => createDemoOwner(ctx, body.persona, { onStep: step, ip: clientIp(req) }));
    }],
    ['POST', /^\/api\/v1\/owners\/wallet\/challenge$/, async (req, res) => {
      ready();
      await capped(['signIn', clientIp(req)], ['signInAll']);
      return send(res, 200, walletChallenge(ctx, (await readJson(req)).account));
    }],
    ['POST', /^\/api\/v1\/owners\/wallet\/session$/, async (req, res) => {
      ready();
      await capped(['signIn', clientIp(req)], ['signInAll']);
      return send(res, 200, await walletSession(ctx, await readJson(req)));
    }],
    ['POST', /^\/api\/v1\/owners\/logout$/, async (req, res) => {
      const owner = await writer(req);
      await capped(['write', owner.account]);
      const id = tokenId(tokenOf(req));
      // Kept a little longer than a session lives (24 h), where the store can expire records.
      await ctx.store.put(`logout/${id}`, { at: new Date().toISOString() }, { ttlSeconds: 25 * 3600 });
      loggedOut.set(id, true);
      return send(res, 200, { loggedOut: true });
    }],
    ['GET', /^\/api\/v1\/owners\/me$/, async (req, res) => {
      const owner = await owned(req);
      readCap(req);
      const [balance, agents] = await Promise.all([balanceOf(owner.account).catch(() => null), agentsOf(ctx, owner)]);
      return send(res, 200, { owner: ownerView(owner), balanceCcd: balance != null ? ccdText(balance) : null, agents });
    }],
    ['POST', /^\/api\/v1\/agents$/, async (req, res) => {
      const owner = await writer(req);
      ready();
      const body = await readJson(req);
      if (!(await allowAll(['agent', owner.account]))) return fail(res, 429, 'That’s a lot of agents for one owner. Try again in an hour.');
      if (owner.kind === 'wallet') return send(res, 200, await prepareWalletAgent(ctx, owner, body));
      return stream(res, (step) => createAgentDemo(ctx, owner, body, { onStep: step }));
    }],
    ['POST', /^\/api\/v1\/agents\/attach$/, async (req, res) => {
      const owner = await writer(req);
      ready();
      if (owner.kind !== 'wallet') throw new AuthError(400, 'Only a wallet owner attaches an agent.');
      const body = await readJson(req);
      await capped(['write', owner.account]);
      return stream(res, (step) => attachWalletAgent(ctx, owner, body, { onStep: step, ip: clientIp(req) }));
    }],
    // A wallet owner's transaction, signed in the browser: stream until Concordium finalizes it.
    ['POST', /^\/api\/v1\/tx\/confirm$/, async (req, res) => {
      const owner = await owned(req);
      const { txHash } = await readJson(req);
      if (!isHash(txHash)) throw new AuthError(400, 'Send the transaction hash.');
      await capped(['write', owner.account]);
      return stream(res, async (step) => {
        step({ id: 'finalize', status: 'started', label: 'Waiting for Concordium testnet to finalize it', tx: txHash });
        const final = await waitFinal(txHash).catch((err) => err.final ?? null);
        if (!final) throw new AuthError(504, 'Concordium testnet didn’t finalize it in time. It may still land.');
        if (final.sender !== owner.account) throw new AuthError(403, 'That transaction isn’t from your account.');
        step({ id: 'finalize', status: 'done', label: final.outcome === 'success' ? 'Finalized' : 'Finalized, but the chain rejected it', tx: txHash });
        return { tx: txHash, outcome: final.outcome, rejected: final.outcome === 'success' ? null : 'The chain rejected the transaction.' };
      });
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)$/, async (req, res, [id]) => {
      readCap(req);
      const view = await agentView(ctx, id);
      return view ? send(res, 200, view) : fail(res, 404, `The Agent Registry has no Agent ${id}.`);
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)\/activity$/, async (req, res, [id]) => {
      readCap(req);
      const since = new URL(req.url, 'http://x').searchParams.get('since');
      const out = await activityOf(ctx, id, { owner: await optionalOwner(req), since });
      return out ? send(res, 200, out) : fail(res, 404, `The Agent Registry has no Agent ${id}.`);
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)\/receipts$/, async (req, res, [id]) => {
      const owner = await owned(req);
      readCap(req);
      const view = await agentView(ctx, id);
      if (view?.owner !== owner.account) throw new AuthError(403, `Agent ${id} belongs to another owner.`);
      return send(res, 200, { receipts: await receiptsOf(ctx, view) });
    }],
    ...[['limit', setLimit], ['consent', setConsent], ['revoke', revokeAgent], ['fund', fundAgent]].map(([name, action]) => [
      'POST', new RegExp(`^/api/v1/agents/(\\d+)/${name}$`), async (req, res, [id]) => {
        const owner = await writer(req);
        ready();
        const body = name === 'revoke' ? {} : await readJson(req);
        await capped(['write', owner.account]);
        if (owner.kind === 'wallet') return send(res, 200, await action(ctx, owner, id, body));
        return stream(res, (step) => action(ctx, owner, id, body, { onStep: step }));
      }]),
    ['POST', /^\/api\/v1\/agents\/(\d+)\/run$/, async (req, res, [id]) => {
      const owner = await writer(req);
      ready();
      const body = await readJson(req);
      const shopKey = body.shop ?? 'wine';
      if (!body.resume && !ctx.shops[shopKey]) {
        const listed = await listedShopRecord(ctx.store, shopKey);
        if (listed) return fail(res, 403, `${listed.name} is listed and cannot take a payment. This deploy holds no sponsor key for it.`);
      }
      const prepared = await prepareRun(ctx, owner, id, { shop: shopKey, resume: body.resume, answer: body.answer });
      if (running.has(id)) return fail(res, 409, `Agent ${id} is already working on something. Try again in a few seconds.`, 'busy');
      if (!(await allowAll(['run', clientIp(req)], ['runAgent', id], ['runAll']))) return fail(res, 429, 'That’s a lot of runs. Try again in a few minutes.');
      running.add(id);
      const baseUrl = await shopBase(req);
      return stream(res, async (step, emit) => {
        try {
          await runAgent(ctx, { owner, ...prepared, instruction: body.instruction, pay: body.pay, ignoreLimit: body.ignoreLimit === true, grant: body.grant ?? null, baseUrl, plan: ctx.plan }, emit);
        } finally {
          running.delete(id);
        }
      });
    }],
    ['POST', /^\/api\/v1\/requests\/approve$/, async (req, res) => {
      const owner = await writer(req);
      ready();
      await capped(['write', owner.account]);
      // A refused proof is an answer (200, status "refused"); 403 means the request isn't this owner's.
      return send(res, 200, await approve(ctx, owner, await readJson(req)));
    }],
    ['POST', /^\/api\/v1\/requests\/decline$/, async (req, res) => {
      const owner = await writer(req);
      await capped(['write', owner.account]);
      return send(res, 200, await decline(ctx, owner, await readJson(req)));
    }],
    ['GET', /^\/cards\/(\d+)\.json$/, async (req, res, [id]) => {
      readCap(req);
      let card;
      try {
        card = await cardFor(ctx, id);
      } catch {
        // A failed read isn't "no card": a badge check that gets 404 would call the card missing.
        return fail(res, 503, 'The Agent Registry couldn’t be read. Try again in a moment.');
      }
      if (!card) return fail(res, 404, 'This deploy doesn’t serve a card matching this agent’s pin.', 'no-card');
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' });
      return res.end(card.bytes);
    }],
  ];

  return async (req, res, pathname = new URL(req.url, 'http://x').pathname) => {
    try {
      if (pathname === '/mcp') {
        await mcpEndpoint(ctx, req, res);
        return true;
      }
      if (pathname.startsWith('/shops/')) {
        for (const handle of shopRoutes) if (await handle(req, res, pathname)) return true;
        if (await serveStoredShop(ctx, req, res, pathname, shopAllow)) return true;
        fail(res, 404, 'No such shop.');
        return true;
      }
      for (const [method, pattern, handle] of routes) {
        const m = pattern.exec(pathname);
        if (!m) continue;
        if (req.method !== method) return fail(res, 405, `${method} only.`), true;
        await handle(req, res, m.slice(1));
        return true;
      }
      if (pathname.startsWith('/api/v1') || pathname.startsWith('/cards/')) return fail(res, 404, 'No such route.', 'not-found'), true;
      return false;
    } catch (err) {
      if (res.headersSent) return res.end(), true;
      const { status, line, code, extra } = plainError(err);
      fail(res, status, line, code, extra);
      return true;
    }
  };
}

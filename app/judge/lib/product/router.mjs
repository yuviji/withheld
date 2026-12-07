// The product's HTTP surface (ARCHITECTURE.md): /api/v1/*, /shops/*, /cards/*. One Node (req, res) handler, the same
// on Vercel (api/product.mjs) and in dev-server.mjs. Chain writes stream NDJSON: step events, then done.
import { ccdText, readJson, sendJson, shopHandler } from '../../../../packages/withheld-shop/index.mjs';
import { AccountsExhausted } from './accounts.mjs';
import { activityOf } from './activity.mjs';
import {
  agentsOf, agentView, attachWalletAgent, createAgentDemo, fundAgent, prepareWalletAgent, revokeAgent, setConsent, setLimit,
} from './agents.mjs';
import { cardBytes } from './card.mjs';
import { balanceOf, CIS8004, globalOf } from './chain.mjs';
import { AuthError, createDemoOwner, ownerOf, ownerView, walletChallenge, walletSession } from './owners.mjs';
import { approve, decline, requestsFor } from './requests.mjs';
import { prepareRun, runAgent } from './runner.mjs';

// Per instance. Demo owners and agents spend account budget (200 credentials per test identity), so they are capped.
const LIMITS = { owner: [3, 3600], ownerAll: [40, 3600], agent: [6, 3600], run: [30, 600] };
function limiter(now = Date.now) {
  const counts = new Map();
  return (kind, who) => {
    const [max, windowS] = LIMITS[kind];
    const key = `${kind}:${who}:${Math.floor(now() / 1000 / windowS)}`;
    if (counts.size > 20_000) counts.clear();
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n <= max;
  };
}

const clientIp = (req) => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';

// NDJSON: run(emit) emits step lines; its return value is the final `done`. Errors end with `error` then `done`.
async function stream(res, run) {
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  const emit = (event) => res.writableEnded || res.write(`${JSON.stringify(event)}\n`);
  try {
    const result = await run((step) => emit({ event: 'step', ...step }), emit);
    if (result !== undefined) emit({ event: 'done', result: { ok: true, ...result } });
  } catch (err) {
    const message = err instanceof AuthError || err instanceof AccountsExhausted ? err.message : `Something broke on our side: ${String(err.message ?? err).slice(0, 240)}`;
    emit({ event: 'error', message });
    emit({ event: 'done', result: { ok: false, message } });
  } finally {
    res.end();
  }
}

export function productRouter(ctx, { selfUrl } = {}) {
  const allow = limiter();
  const shopRoutes = Object.values(ctx.shops).map((shop) => shopHandler(shop));
  const running = new Set();
  let transport; // the agent reaches the shops over HTTP when this deploy can call itself, else in process

  async function shopBase(req) {
    if (process.env.WITHHELD_SHOP_TRANSPORT === 'inprocess') return undefined;
    const base = selfUrl ?? process.env.WITHHELD_SELF_URL ?? `${req.headers['x-forwarded-proto'] ?? 'http'}://${req.headers.host}`;
    if (transport?.base === base) return transport.ok ? base : undefined;
    const ok = await fetch(`${base}/shops/wine`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok && r.json()).then((b) => b?.key === 'wine', () => false);
    transport = { base, ok };
    return ok ? base : undefined;
  }

  const owned = async (req) => ownerOf(ctx, req);
  const needsReady = (owner) => {
    if (!ctx.ready) throw new AuthError(503, 'This deploy has no test identities, so it can’t create accounts.');
    return owner;
  };

  const routes = [
    ['GET', /^\/api\/v1$/, async (req, res) => sendJson(res, 200, {
      product: 'Withheld', network: 'Concordium testnet', ready: ctx.ready, missing: ctx.missing,
      shops: Object.values(ctx.shops).map((s) => s.info()), store: ctx.store.kind,
    })],
    ['POST', /^\/api\/v1\/owners\/demo$/, async (req, res) => {
      if (!ctx.ready) return sendJson(res, 503, { message: 'This deploy has no test identities, so it can’t create demo owners.' });
      const body = await readJson(req);
      if (!['adult', 'born2008'].includes(body.persona)) return sendJson(res, 400, { message: 'persona must be "adult" or "born2008"' });
      if (!allow('owner', clientIp(req)) || !allow('ownerAll', 'all')) return sendJson(res, 429, { message: 'That’s a lot of demo owners. Try again in an hour.' });
      return stream(res, (step) => createDemoOwner(ctx, body.persona, { onStep: step }));
    }],
    ['POST', /^\/api\/v1\/owners\/wallet\/challenge$/, async (req, res) => sendJson(res, 200, await walletChallenge(ctx, (await readJson(req)).account))],
    ['POST', /^\/api\/v1\/owners\/wallet\/session$/, async (req, res) => sendJson(res, 200, await walletSession(ctx, await readJson(req)))],
    ['GET', /^\/api\/v1\/owners\/me$/, async (req, res) => {
      const owner = await owned(req);
      const [balance, agents] = await Promise.all([balanceOf(owner.account).catch(() => null), agentsOf(ctx, owner)]);
      return sendJson(res, 200, { owner: ownerView(owner), balanceCcd: balance != null ? ccdText(balance) : null, agents });
    }],
    ['POST', /^\/api\/v1\/agents$/, async (req, res) => {
      const owner = needsReady(await owned(req));
      const body = await readJson(req);
      if (!allow('agent', owner.account)) return sendJson(res, 429, { message: 'That’s a lot of agents for one owner. Try again in an hour.' });
      if (owner.kind === 'wallet') return sendJson(res, 200, await prepareWalletAgent(ctx, owner, body));
      return stream(res, (step) => createAgentDemo(ctx, owner, body, { onStep: step }));
    }],
    ['POST', /^\/api\/v1\/agents\/attach$/, async (req, res) => {
      const owner = await owned(req);
      if (owner.kind !== 'wallet') throw new AuthError(400, 'Only a wallet owner attaches an agent.');
      return sendJson(res, 200, await attachWalletAgent(ctx, owner, await readJson(req)));
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)$/, async (req, res, [id]) => {
      const view = await agentView(ctx, id);
      return sendJson(res, view ? 200 : 404, view ?? { message: `The Agent Registry has no Agent ${id}.` });
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)\/activity$/, async (req, res, [id]) => {
      const out = await activityOf(ctx, id);
      return sendJson(res, out ? 200 : 404, out ?? { message: `The Agent Registry has no Agent ${id}.` });
    }],
    ['GET', /^\/api\/v1\/agents\/(\d+)\/requests$/, async (req, res, [id]) => {
      const owner = await owned(req);
      const view = await agentView(ctx, id);
      if (view?.owner !== owner.account) throw new AuthError(403, `Agent ${id} belongs to another owner.`);
      return sendJson(res, 200, { requests: await requestsFor(ctx, id) });
    }],
    ...[['limit', setLimit], ['consent', setConsent], ['revoke', revokeAgent], ['fund', fundAgent]].map(([name, action]) => [
      'POST', new RegExp(`^/api/v1/agents/(\\d+)/${name}$`), async (req, res, [id]) => {
        const owner = await owned(req);
        const body = name === 'revoke' ? {} : await readJson(req);
        if (owner.kind === 'wallet') return sendJson(res, 200, await action(ctx, owner, id, body));
        return stream(res, (step) => (name === 'revoke' ? action(ctx, owner, id, { onStep: step }) : action(ctx, owner, id, body, { onStep: step })));
      }]),
    ['POST', /^\/api\/v1\/agents\/(\d+)\/run$/, async (req, res, [id]) => {
      const owner = await owned(req);
      const body = await readJson(req);
      const prepared = await prepareRun(ctx, owner, id, { shop: body.shop ?? 'wine', resume: body.resume });
      if (running.has(id)) return sendJson(res, 409, { busy: true, message: `Agent ${id} is already working on something. Try again in a few seconds.` });
      if (!allow('run', clientIp(req))) return sendJson(res, 429, { message: 'That’s a lot of runs. Try again in a few minutes.' });
      running.add(id);
      const baseUrl = await shopBase(req);
      return stream(res, async (step, emit) => {
        try {
          await runAgent(ctx, { owner, ...prepared, instruction: body.instruction, ignoreLimit: body.ignoreLimit === true, baseUrl }, emit);
        } finally {
          running.delete(id);
        }
      });
    }],
    ['POST', /^\/api\/v1\/requests\/(req-[0-9a-z]+-[0-9a-f]{8})\/approve$/, async (req, res, [rid]) => {
      const owner = await owned(req);
      const out = await approve(ctx, owner, rid, await readJson(req));
      return sendJson(res, out.status === 'approved' ? 200 : 403, out);
    }],
    ['POST', /^\/api\/v1\/requests\/(req-[0-9a-z]+-[0-9a-f]{8})\/decline$/, async (req, res, [rid]) => sendJson(res, 200, await decline(ctx, await owned(req), rid))],
    ['GET', /^\/cards\/(\d+)\.json$/, async (req, res, [id]) => {
      let record;
      let badge;
      let walletIndex;
      try {
        [record, badge, walletIndex] = await Promise.all([
          ctx.read('agent_of', { token_id: Number(id) }),
          ctx.read('token_address', { contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: Number(id) }),
          ctx.read('get_metadata', { token_id: Number(id), key: 'withheld.walletIndex' }),
        ]);
      } catch {
        // A failed read isn't "no card": a badge check that gets 404 would call the card missing.
        return sendJson(res, 503, { message: 'The Agent Registry couldn’t be read. Try again in a moment.' });
      }
      const index = walletIndex?.value_hex ? Number(Buffer.from(walletIndex.value_hex, 'hex').toString('utf8')) : NaN;
      if (!record?.owner_account || !badge?.token_address || !Number.isInteger(index) || !ctx.ids) return sendJson(res, 404, { message: 'No Withheld Agent Card for this agent.' });
      const { bytes } = cardBytes({ agentId: id, badge: badge.token_address, owner: record.owner_account, wallet: ctx.ids.agent.addressOf(index, await globalOf()), base: ctx.publicUrl });
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' });
      return res.end(bytes);
    }],
  ];

  return async (req, res, pathname = new URL(req.url, 'http://x').pathname) => {
    try {
      if (pathname.startsWith('/shops/')) {
        for (const handle of shopRoutes) if (await handle(req, res, pathname)) return true;
        sendJson(res, 404, { line: 'No such shop.' });
        return true;
      }
      for (const [method, pattern, handle] of routes) {
        const m = pattern.exec(pathname);
        if (!m) continue;
        if (req.method !== method) return sendJson(res, 405, { message: `${method} only` }), true;
        await handle(req, res, m.slice(1));
        return true;
      }
      if (pathname.startsWith('/api/v1') || pathname.startsWith('/cards/')) return sendJson(res, 404, { message: 'No such route.' }), true;
      return false;
    } catch (err) {
      if (res.headersSent) return res.end(), true;
      if (err instanceof AuthError) sendJson(res, err.status, { message: err.message });
      else if (err instanceof AccountsExhausted) sendJson(res, 503, { message: err.message });
      else if (err instanceof SyntaxError) sendJson(res, 400, { message: 'Send JSON.' });
      else sendJson(res, 500, { message: 'Something broke on our side.', detail: String(err.message ?? err).slice(0, 200) });
      return true;
    }
  };
}

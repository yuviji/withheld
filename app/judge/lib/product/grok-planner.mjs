// The agent's planner on Grok: the product function calls api/planner.py (xAI's official Python SDK) on the same
// deployment, server to server, and keeps every decision that matters on this side. It sends only the instruction,
// the catalog (sku, name, kind, colour, price) and the limit; it checks every sku and quantity Grok answers against
// the catalog, prices the order and checks the owner's limit itself (planner.mjs checkedOrder), and falls back to the
// rule-based planner on anything else: no planner URL or secret, a timeout (8 s), a refusal from the function (no key,
// daily cap, not signed), or an answer that isn't a valid order. Each plan says which planner answered.
import { createHmac, hkdfSync } from 'node:crypto';
import { ccdText } from '../../../../packages/withheld-shop/index.mjs';
import { checkedOrder, plan as rulePlan } from './planner.mjs';

export const HMAC_LABEL = 'withheld-planner-hmac-v1';
export const PLANNER_TIMEOUT_MS = 8000;
export const PLANNERS = { grok: 'planned by Grok', rules: 'rule-based' };
const MAX_LINES = 3;
const MAX_BOTTLES = 3;

// The request-signing key: HKDF-SHA256 of the demo-agents identity's env value under a label of its own, so it is
// never the key that seals sessions (context.mjs) and needs no new secret. api/planner.py derives the same.
export const plannerKey = (seed) => Buffer.from(hkdfSync('sha256', Buffer.from(seed, 'utf8'), Buffer.alloc(0), HMAC_LABEL, 32));
export const signRequest = (key, ts, body) => createHmac('sha256', key).update(`${ts}.${body}`).digest('hex');

// Where api/planner.py answers. A preview calls its own deployment (VERCEL_URL; WITHHELD_PUBLIC_URL is production's);
// production calls its public URL, which isn't behind deployment protection. WITHHELD_PLANNER_URL overrides.
export function plannerUrl(env = process.env) {
  if (env.WITHHELD_PLANNER_URL) return env.WITHHELD_PLANNER_URL;
  if (!env.VERCEL) return null;
  const base = env.VERCEL_ENV === 'production' && env.WITHHELD_PUBLIC_URL ? env.WITHHELD_PUBLIC_URL : env.VERCEL_URL && `https://${env.VERCEL_URL}`;
  return base ? `${base.replace(/\/$/, '')}/api/planner` : null;
}

const clean = (text, max) => String(text ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Grok's answer as an order of catalog lines, or null when it isn't one.
export function validLines(answer, catalog) {
  const skus = new Set(catalog.map((i) => i.sku));
  const items = answer?.items;
  if (!Array.isArray(items) || items.length > MAX_LINES) return null;
  const seen = new Set();
  for (const line of items) {
    if (!line || typeof line.sku !== 'string' || !skus.has(line.sku) || seen.has(line.sku)) return null;
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 3) return null;
    seen.add(line.sku);
  }
  if (items.reduce((n, l) => n + l.qty, 0) > MAX_BOTTLES) return null;
  return items.map(({ sku, qty }) => ({ sku, qty }));
}

const ruleBased = (instruction, catalog, limits, fallback) => ({
  ...rulePlan(instruction, catalog, limits), planner: 'rules', plannerLabel: PLANNERS.rules, ...(fallback ? { fallback } : {}),
});

// -> plan(instruction, catalog, limits): Promise<the rule planner's answer shape + { planner, plannerLabel, why?,
// fallback?, model?, tokens?, cached?, ms }>.
export function grokPlanner({ url, key, bypass, fetchImpl = fetch, timeoutMs = PLANNER_TIMEOUT_MS, now = Date.now } = {}) {
  return Object.assign(plan, { kind: url && key ? 'grok' : 'rules' });
  async function plan(instruction, catalog, limits) {
    if (!url || !key) return ruleBased(instruction, catalog, limits, 'off');
    if (typeof instruction !== 'string' || !instruction.trim()) return ruleBased(instruction, catalog, limits);
    const body = JSON.stringify({
      instruction,
      catalog: catalog.map(({ sku, name, kind, colour, priceCcd }) => ({ sku, name, kind, colour, priceCcd })),
      limits: limits && {
        perPaymentCcd: ccdText(limits.perPaymentMicroCcd), perDayCcd: ccdText(limits.perDayMicroCcd),
        spentTodayCcd: limits.spentTodayMicroCcd === undefined ? null : ccdText(limits.spentTodayMicroCcd),
      },
    });
    const ts = String(now());
    const started = now();
    let res;
    let out;
    try {
      res = await fetchImpl(url, {
        method: 'POST', body, signal: AbortSignal.timeout(timeoutMs),
        headers: {
          'content-type': 'application/json', 'x-withheld-ts': ts, 'x-withheld-sig': signRequest(key, ts, body),
          ...(bypass ? { 'x-vercel-protection-bypass': bypass } : {}),
        },
      });
      out = await res.json();
    } catch (err) {
      return ruleBased(instruction, catalog, limits, err?.name === 'TimeoutError' ? 'timeout' : 'unreachable');
    }
    if (res.status !== 200) return ruleBased(instruction, catalog, limits, out?.code ?? `http-${res.status}`);
    const answer = out?.plan;
    const meta = { planner: 'grok', plannerLabel: PLANNERS.grok, model: out.model, tokens: out.tokens?.total ?? null, cached: Boolean(out.cached), ms: now() - started };
    const why = clean(answer?.why, 120) || undefined;
    if (answer && typeof answer.refused === 'string' && answer.refused.trim() && Array.isArray(answer.items) && answer.items.length === 0) {
      return { ok: false, reason: 'unparsed', line: clean(answer.refused, 200), ...meta };
    }
    const items = validLines(answer, catalog);
    if (!items || !items.length) return ruleBased(instruction, catalog, limits, 'invalid');
    return { ...checkedOrder(items, catalog, limits, { why }), ...meta };
  }
}

// The planner this deploy uses: Grok when the function's URL and the signing secret are known, else rule-based.
export function plannerFromEnv(env = process.env, options = {}) {
  const seed = env.SH_ID_DEMO_AGENTS;
  return grokPlanner({ url: plannerUrl(env), key: seed ? plannerKey(seed) : null, bypass: env.VERCEL_AUTOMATION_BYPASS_SECRET, ...options });
}

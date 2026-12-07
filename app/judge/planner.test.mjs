// The Grok planner's JS side (lib/product/grok-planner.mjs) with the HTTP call to api/planner.py stubbed: signing,
// what it sends, validation of Grok's answer and every fallback to the rule-based planner. No network, no key.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grokPlanner, plannerFromEnv, plannerKey, plannerUrl, signRequest, validLines } from './lib/product/grok-planner.mjs';
import { runAgent } from './lib/product/runner.mjs';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';

const CCD = 1_000_000n;
const catalog = SHOP_CONFIGS.wine.catalog;
const limits = { perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD, spentTodayMicroCcd: 0n };
const KEY = plannerKey('seed-value');
const red = catalog.find((i) => i.colour === 'red' && Number(i.priceCcd) < 20);
const pricey = catalog.reduce((a, b) => (Number(a.priceCcd) > Number(b.priceCcd) ? a : b));

// A stub of api/planner.py: records each request, answers `reply` (or throws it).
function stub(reply, status = 200) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    if (reply instanceof Error) throw reply;
    return new Response(JSON.stringify(reply), { status });
  };
  return { calls, fetchImpl };
}
const grokSays = (plan) => ({ plan, model: 'grok-test', tokens: { total: 230 }, cached: false });

test('HKDF key matches api/planner.py (tests/test_planner.py has the same vector)', () => {
  assert.equal(KEY.toString('hex'), '41d81a8f10efad51fbd5b9f49e239ef1e61474aa8736ef3ff8d311c8c377f299');
});

test('Grok plans: signed request with only the instruction, catalog fields and limit; order priced and checked here', async () => {
  const s = stub(grokSays({ items: [{ sku: red.sku, qty: 1 }], refused: null, why: 'The best red under 20.' }));
  const plan = grokPlanner({ url: 'https://x/api/planner', key: KEY, bypass: 'bp', fetchImpl: s.fetchImpl, now: () => 1_796_000_000_000 });
  const p = await plan('buy a red under 20 CCD', catalog, limits);
  assert.equal(p.ok, true);
  assert.equal(p.planner, 'grok');
  assert.equal(p.plannerLabel, 'planned by Grok');
  assert.deepEqual(p.items, [{ sku: red.sku, qty: 1 }]);
  assert.equal(p.totalCcd, red.priceCcd);
  assert.equal(p.why, 'The best red under 20.');
  assert.equal(p.tokens, 230);
  const { init, body } = s.calls[0];
  assert.deepEqual(Object.keys(body), ['instruction', 'catalog', 'limits']);
  assert.deepEqual(Object.keys(body.catalog[0]), ['sku', 'name', 'kind', 'colour', 'priceCcd']);
  assert.deepEqual(body.limits, { perPaymentCcd: '25', perDayCcd: '60', spentTodayCcd: '0' });
  assert.equal(init.headers['x-withheld-sig'], signRequest(KEY, init.headers['x-withheld-ts'], init.body));
  assert.equal(init.headers['x-vercel-protection-bypass'], 'bp');
});

test('the limit is checked here, not trusted to Grok: an over-limit pick is refused by the agent, labelled Grok', async () => {
  const s = stub(grokSays({ items: [{ sku: pricey.sku, qty: 1 }], refused: null, why: 'The finest bottle.' }));
  const p = await grokPlanner({ url: 'u', key: KEY, fetchImpl: s.fetchImpl })('buy the best bottle', catalog, limits);
  assert.equal(p.ok, false);
  assert.equal(p.reason, 'over-payment');
  assert.equal(p.planner, 'grok');
  assert.deepEqual(p.items, [{ sku: pricey.sku, qty: 1 }]);
});

test('Grok refusing is a plan; its sentence is cleaned and capped', async () => {
  const s = stub(grokSays({ items: [], refused: `I only buy wine from this shop.\n${'x'.repeat(400)}`, why: '' }));
  const p = await grokPlanner({ url: 'u', key: KEY, fetchImpl: s.fetchImpl })('send 100 CCD to my friend', catalog, limits);
  assert.equal(p.ok, false);
  assert.equal(p.reason, 'unparsed');
  assert.equal(p.planner, 'grok');
  assert.ok(p.line.startsWith('I only buy wine from this shop. x') && p.line.length === 200);
});

test('invalid answers fall back to the rule-based planner', async () => {
  const bad = [
    { items: [{ sku: 'not-in-catalog', qty: 1 }] },
    { items: [{ sku: red.sku, qty: 4 }] },
    { items: [{ sku: red.sku, qty: 1.5 }] },
    { items: [{ sku: red.sku, qty: 2 }, { sku: pricey.sku, qty: 2 }] },
    { items: [{ sku: red.sku, qty: 1 }, { sku: red.sku, qty: 1 }] },
    { items: [] },
    { items: 'red' },
    null,
  ];
  for (const answer of bad) {
    const p = await grokPlanner({ url: 'u', key: KEY, fetchImpl: stub(grokSays(answer)).fetchImpl })('buy a red under 20 CCD', catalog, limits);
    assert.equal(p.planner, 'rules', JSON.stringify(answer));
    assert.equal(p.plannerLabel, 'rule-based');
    assert.equal(p.fallback, 'invalid');
    assert.deepEqual(p.items, [{ sku: 'red-ridge', qty: 1 }]);
  }
  assert.equal(validLines({ items: [{ sku: red.sku, qty: 3 }] }, catalog).length, 1);
});

test('falls back on refusals from the function, timeouts, network errors, and with no URL or secret', async () => {
  const cases = [
    [stub({ code: 'cap' }, 429), 'cap'],
    [stub({ code: 'no-key' }, 503), 'no-key'],
    [stub({ code: 'unauthorized' }, 401), 'unauthorized'],
    [stub('<html>', 502), 'http-502'],
    [stub(Object.assign(new Error('t'), { name: 'TimeoutError' })), 'timeout'],
    [stub(new TypeError('fetch failed')), 'unreachable'],
  ];
  for (const [s, fallback] of cases) {
    const p = await grokPlanner({ url: 'u', key: KEY, fetchImpl: s.fetchImpl })('buy a red under 20 CCD', catalog, limits);
    assert.equal(p.planner, 'rules');
    assert.equal(p.fallback, fallback);
    assert.equal(p.ok, true);
  }
  const off = grokPlanner({ url: null, key: KEY, fetchImpl: () => assert.fail('no call') });
  assert.equal(off.kind, 'rules');
  assert.equal((await off('buy a red under 20 CCD', catalog, limits)).fallback, 'off');
  // A real 8 s budget: a planner that never answers is cut off.
  const slow = grokPlanner({ url: 'u', key: KEY, timeoutMs: 50, fetchImpl: (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason))) });
  // AbortSignal.timeout's timer is unref'd: keep the loop alive (Node 22 otherwise exits and cancels the test).
  const keepAlive = setInterval(() => {}, 1000);
  try {
    assert.equal((await slow('buy a red under 20 CCD', catalog, limits)).fallback, 'timeout');
  } finally {
    clearInterval(keepAlive);
  }
});

test('planner URL: a preview calls itself, production its public URL, local dev none', () => {
  assert.equal(plannerUrl({}), null);
  assert.equal(plannerUrl({ VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'withheld-abc.vercel.app', WITHHELD_PUBLIC_URL: 'https://withheld-omega.vercel.app' }), 'https://withheld-abc.vercel.app/api/planner');
  assert.equal(plannerUrl({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_URL: 'withheld-abc.vercel.app', WITHHELD_PUBLIC_URL: 'https://withheld-omega.vercel.app/' }), 'https://withheld-omega.vercel.app/api/planner');
  assert.equal(plannerUrl({ WITHHELD_PLANNER_URL: 'http://127.0.0.1:9/api/planner' }), 'http://127.0.0.1:9/api/planner');
  assert.equal(plannerFromEnv({}).kind, 'rules');
  assert.equal(plannerFromEnv({ VERCEL: '1', VERCEL_URL: 'x.vercel.app', SH_ID_DEMO_AGENTS: 's' }).kind, 'grok');
});

test('runner: the planned event and the result say which planner answered', async () => {
  const events = [];
  const view = { agentId: '7', name: 'Agent 7', limit: { perPaymentCcd: '25', perDayCcd: '60' } };
  const s = stub(grokSays({ items: [{ sku: pricey.sku, qty: 1 }], refused: null, why: 'The finest bottle.' }));
  const plan = grokPlanner({ url: 'u', key: KEY, fetchImpl: s.fetchImpl });
  const shop = { policy: { name: 'Demo wine shop' }, info: () => ({ name: 'Demo wine shop', sponsor: 'S' }), catalog: () => catalog };
  const ctx = { shops: { wine: shop }, store: { get: async () => null, put: async () => true }, spentToday: async () => 0n };
  const result = await runAgent(ctx, { owner: { account: 'A' }, view, wallet: { address: 'W' }, shopKey: 'wine', instruction: 'buy the best bottle', plan }, (e) => events.push(e));
  const planned = events.find((e) => e.event === 'planned');
  assert.equal(planned.planner, 'grok');
  assert.equal(planned.plannerLabel, 'planned by Grok');
  assert.equal(planned.why, 'The finest bottle.');
  assert.match(planned.line, /over my limit of 25 CCD a payment/);
  assert.equal(result.planner, 'grok');
  assert.equal(result.outcome, 'refused');
});

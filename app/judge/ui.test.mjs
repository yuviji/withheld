// Tests for the Withheld front end's plumbing: the API client (NDJSON streams, error lines, session), the page routes
// in vercel.json and the module graph the pages load. No network: fetch is faked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { txLinks } from '../../packages/withheld-shop/index.mjs';
import { pageFor, pageRules } from './lib/pages.mjs';
import { plan } from './lib/product/planner.mjs';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';
import { ApiError, createClient, createSession, decodePaymentRequired, explorerLinks, lineOf, readNdjson, txOf } from './public/withheld/api.mjs';
import { instructionFor, runLine } from './public/withheld/orders.mjs';
import { createStore } from './public/withheld/store.mjs';

const PUBLIC = new URL('./public/', import.meta.url).pathname;
const enc = new TextEncoder();

// A body delivered in the given chunks (strings or byte arrays), as a network would split it.
const chunked = (chunks) => new ReadableStream({
  start(c) {
    for (const x of chunks) c.enqueue(typeof x === 'string' ? enc.encode(x) : x);
    c.close();
  },
});
const ndjson = (chunks, status = 200) => new Response(chunked(chunks), { status, headers: { 'content-type': 'application/x-ndjson; charset=utf-8' } });
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

function memory() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
function client(respond) {
  const calls = [];
  const session = createSession(memory());
  const api = createClient({ session, fetch: async (url, init) => { calls.push({ url, init }); return respond(url, init); } });
  return { api, session, calls };
}

test('NDJSON: lines split across chunks, a multi-byte character split across chunks, a last line without newline', async () => {
  const quote = enc.encode('{"event":"step","id":"a","label":"The agent’s wallet","status":"done"}\n');
  const cut = quote.indexOf(0xe2) + 1; // inside the 3 bytes of ’
  const seen = [];
  const { events, done } = await readNdjson(chunked([
    '{"event":"step","id":"a","sta', 'tus":"started","label":"x"}\n\n', quote.slice(0, cut), quote.slice(cut),
    '{"event":"done","result":{"ok":true,"n":1}}',
  ]), (e) => seen.push(e));
  assert.equal(events.length, 3);
  assert.deepEqual(seen, events);
  assert.equal(events[1].label, 'The agent’s wallet');
  assert.deepEqual(done, { ok: true, n: 1 });
});

test('NDJSON: a line that isn’t JSON is an ApiError, not a silent skip', async () => {
  await assert.rejects(readNdjson(chunked(['{"event":"step"}\n', '<html>\n'])), (e) => e instanceof ApiError && e.events.length === 1);
});

test('stream: the done result is returned; events reach onEvent in order', async () => {
  const { api, session } = client(() => ndjson([
    '{"event":"step","id":"deploy","status":"started","label":"New testnet account"}\n',
    '{"event":"step","id":"deploy","status":"done","label":"New testnet account 3abc","tx":"' + 'a'.repeat(64) + '"}\n',
    '{"event":"done","result":{"ok":true,"token":"t0k","owner":{"kind":"demo","account":"3abc"}}}\n',
  ]));
  const seen = [];
  const out = await api.demoOwner('adult', { onEvent: (e) => seen.push(`${e.event}:${e.status ?? ''}`) });
  assert.deepEqual(seen, ['step:started', 'step:done', 'done:']);
  assert.equal(out.token, 't0k');
  assert.equal(session.token(), 't0k', 'a demo owner’s session is kept');
  assert.equal(session.owner().kind, 'demo');
});

test('stream: error then done ok:false throws the server’s line, with the events so far', async () => {
  const { api, session } = client(() => ndjson([
    '{"event":"step","id":"deploy","status":"started","label":"x"}\n',
    '{"event":"error","message":"No free test accounts left on the owner identity."}\n',
    '{"event":"done","result":{"ok":false,"message":"No free test accounts left on the owner identity."}}\n',
  ]));
  await assert.rejects(api.demoOwner('adult'), (e) => e instanceof ApiError && e.line === 'No free test accounts left on the owner identity.' && e.events.length === 3);
  assert.equal(session.token(), null);
});

test('stream: a stream cut before done says a transaction may still have gone through', async () => {
  const { api, session } = client(() => ndjson(['{"event":"step","id":"x","status":"started","label":"x"}\n']));
  session.set({ token: 't', owner: { kind: 'demo' } });
  await assert.rejects(api.revoke(1865), (e) => e.status === 0 && /may still have gone through/.test(e.line));
});

test('run: the agent’s outcome is a result, not an error, even when refused or broken', async () => {
  const { api, session, calls } = client(() => ndjson([
    '{"event":"planned","ok":true,"line":"Buying Ridge Line Red 2019."}\n',
    '{"event":"error","message":"Something broke on our side: x"}\n',
    '{"event":"done","result":{"outcome":"error","line":"Something broke on our side: x"}}\n',
  ]));
  session.set({ token: 't', owner: { kind: 'demo' } });
  const out = await api.run(1865, { instruction: 'buy a red under 20 CCD' });
  assert.equal(out.outcome, 'error');
  assert.deepEqual(JSON.parse(calls[0].init.body), { shop: 'wine', instruction: 'buy a red under 20 CCD' });
  assert.equal(calls[0].init.headers.authorization, 'Bearer t');
  await api.run(1865, { resume: 'req-abc-12345678', instruction: 'ignored' });
  assert.deepEqual(JSON.parse(calls[1].init.body), { shop: 'wine', resume: 'req-abc-12345678' });
});

test('errors: the server’s message or line, else a plain line for the status', async () => {
  assert.equal(lineOf(400, { message: 'persona must be "adult" or "born2008"' }), 'persona must be "adult" or "born2008"');
  assert.equal(lineOf(404, { line: 'No such receipt.' }), 'No such receipt.');
  assert.equal(lineOf(504, null), 'The server took too long to answer. A transaction may still have gone through: check the activity feed.');
  assert.equal(lineOf(418, {}), 'The server answered 418.');

  const busy = client(() => json({ busy: true, message: 'Agent 1865 is already working on something. Try again in a few seconds.' }, 409));
  busy.session.set({ token: 't', owner: {} });
  await assert.rejects(busy.api.run(1865, { instruction: 'x' }), (e) => e.status === 409 && /already working/.test(e.line));

  const html = client(() => new Response('<html>An error occurred</html>', { status: 502, headers: { 'content-type': 'text/html' } }));
  await assert.rejects(html.api.status(), (e) => e.status === 502 && e.line === 'The server didn’t answer in time.' && e.body === null);

  const down = client(() => { throw new TypeError('fetch failed'); });
  await assert.rejects(down.api.status(), (e) => e instanceof ApiError && e.status === 0);
});

test('errors: an abort passes through as AbortError; 401 clears the session; no token, no request', async () => {
  const aborted = client((url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))));
  const ac = new AbortController();
  const p = aborted.api.agent(1865, { signal: ac.signal });
  ac.abort();
  await assert.rejects(p, (e) => e.name === 'AbortError');

  const expired = client(() => json({ message: 'Start an owner session first.' }, 401));
  expired.session.set({ token: 'old', owner: {} });
  expired.session.setAgent(1865);
  await assert.rejects(expired.api.me(), (e) => e.status === 401);
  assert.equal(expired.session.token(), null);
  assert.equal(expired.session.agent(), null);

  const none = client(() => assert.fail('no request without a token'));
  await assert.rejects(none.api.me(), (e) => e.status === 401 && none.calls.length === 0);
});

test('approve: a refused proof is an answer; a 403 for another owner is an error', async () => {
  const refused = { status: 'refused', line: 'Concordium’s verifier refused the proof.', checks: [{ id: 'proof', ok: false }] };
  const a = client(() => json(refused, 403));
  a.session.set({ token: 't', owner: {} });
  assert.deepEqual(await a.api.approve('req-abc-12345678'), refused);
  assert.equal(a.calls[0].init.body, '{}');
  const b = client(() => json({ message: 'This request is for another owner.' }, 403));
  b.session.set({ token: 't', owner: {} });
  await assert.rejects(b.api.approve('req-abc-12345678', { presentation: '{"p":1}' }), (e) => e.status === 403 && e.line === 'This request is for another owner.');
  assert.deepEqual(JSON.parse(b.calls[0].init.body), { presentation: '{"p":1}' });
});

test('checkout: the 402 is the answer, with the x402 PAYMENT-REQUIRED header decoded', async () => {
  const required = { x402Version: 2, accepts: [{ payTo: '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw', network: 'ccd:testnet' }] };
  const header = Buffer.from(JSON.stringify(required)).toString('base64');
  const { api, calls } = client(() => json({ amountCcd: '18', order: 'tok', proof: { needed: true, asks: '21 or older' } }, 402, { 'payment-required': header }));
  const bill = await api.checkout('wine', { agentId: 1865, items: [{ sku: 'red-ridge', qty: 1 }] });
  assert.equal(bill.amountCcd, '18');
  assert.deepEqual(bill.paymentRequired, required);
  assert.deepEqual(JSON.parse(calls[0].init.body), { agentId: '1865', items: [{ sku: 'red-ridge', qty: 1 }] });
  assert.equal(decodePaymentRequired('not base64 json'), null);
  const wrong = client(() => json({ ok: true }, 200));
  await assert.rejects(wrong.api.checkout('wine', { agentId: 1, items: [] }), /instead of asking for a payment/);
});

test('explorer links: CCDExplorer and CCDScan, the same URLs as the shop’s; a bare hash or the API’s object', () => {
  const hash = 'b'.repeat(64);
  assert.deepEqual(explorerLinks(hash), txLinks(hash));
  assert.deepEqual(txOf(hash), txLinks(hash));
  assert.equal(txOf({ hash, sponsorFeeCcd: '7.34' }).sponsorFeeCcd, '7.34');
  assert.equal(txOf(null), null);
});

test('store: set merges a patch or a function of the state and tells subscribers', () => {
  const s = createStore({ a: 1 });
  const seen = [];
  const off = s.subscribe((st) => seen.push(st.a));
  s.set({ a: 2 });
  s.set((st) => ({ a: st.a + 1 }));
  off();
  s.set({ a: 9 });
  assert.deepEqual(seen, [2, 3]);
  assert.equal(s.get().a, 9);
});

test('checkout hands the agent an instruction its planner reads back as the same bottle and quantity', () => {
  const catalog = SHOP_CONFIGS.wine.catalog;
  const limits = { perPaymentMicroCcd: 1_000_000_000n, perDayMicroCcd: 1_000_000_000n, spentTodayMicroCcd: 0n };
  for (const item of catalog) {
    for (const qty of [1, 2, 3]) {
      const p = plan(instructionFor(item, qty), catalog, limits);
      assert.ok(p.ok, `${instructionFor(item, qty)}: ${p.line}`);
      assert.deepEqual(p.items, [{ sku: item.sku, qty }], instructionFor(item, qty));
    }
  }
});

test('run lines: every streamed agent event the console shows has a line', () => {
  for (const e of [
    { event: 'planned', line: 'Buying x.' }, { event: 'checkout', amountCcd: '18', proofNeeded: true, asks: '21 or older' },
    { event: 'needs-owner', request: { question: 'Demo wine shop asks: are you 21 or older?' } }, { event: 'resumed', line: 'r' },
    { event: 'signed', amountCcd: '18' }, { event: 'checked', sign: false, checks: [] }, { event: 'submitted', tx: { hash: 'c' } },
    { event: 'note', line: 'n' }, { event: 'error', message: 'm' },
  ]) assert.ok(runLine(e)?.text, e.event);
  assert.equal(runLine({ event: 'done' }), null);
});

test('page routes: each vercel.json page rewrite serves a file in public/; the paths the UI links to resolve', () => {
  const rules = pageRules();
  for (const r of rules) assert.ok(fs.existsSync(path.join(PUBLIC, r.destination)), r.destination);
  assert.equal(pageFor(rules, '/judge'), '/judge.html');
  assert.equal(pageFor(rules, '/owner'), '/owner.html');
  assert.equal(pageFor(rules, '/agent'), '/agent.html');
  assert.equal(pageFor(rules, '/docs'), '/docs.html');
  assert.equal(pageFor(rules, '/shop/wine'), '/shop.html');
  assert.equal(pageFor(rules, '/shop/wine/checkout'), '/shop.html');
  assert.equal(pageFor(rules, '/shop/wine/receipt/rcpt-20261206-abc123'), '/receipt.html');
  assert.equal(pageFor(rules, '/shops/wine'), null, 'the shop API is not a page');
  assert.equal(pageFor(rules, '/api/v1/agents'), null);
  assert.ok(fs.existsSync(path.join(PUBLIC, 'index.html')), 'the landing is /');
  const functions = fs.readdirSync(new URL('./api/', import.meta.url)).filter((f) => f.endsWith('.mjs'));
  assert.ok(functions.length <= 12, `Vercel Hobby allows 12 functions, found ${functions.length}`);
});

test('pages load only local modules that exist (no CDN code); the judge page keeps its own assets', () => {
  const missing = [];
  const remote = [];
  const visit = (file, spec) => {
    if (/^https?:/.test(spec)) return remote.push(`${file}: ${spec}`);
    const target = spec.startsWith('/') ? path.join(PUBLIC, spec) : path.resolve(path.dirname(file), spec);
    if (!fs.existsSync(target)) missing.push(`${file}: ${spec}`);
  };
  const html = fs.readdirSync(PUBLIC).filter((f) => f.endsWith('.html'));
  for (const f of html) {
    const text = fs.readFileSync(path.join(PUBLIC, f), 'utf8');
    for (const [, spec] of text.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+\.(?:m?js|css))"/g)) visit(path.join(PUBLIC, f), spec);
  }
  const mods = fs.readdirSync(path.join(PUBLIC, 'withheld'), { recursive: true }).filter((f) => f.endsWith('.mjs') && !f.startsWith('vendor'));
  for (const f of mods) {
    const file = path.join(PUBLIC, 'withheld', f);
    for (const [, spec] of fs.readFileSync(file, 'utf8').matchAll(/(?:from|import\()\s*'([^']+)'/g)) visit(file, spec);
  }
  assert.ok(mods.length >= 9 && html.length >= 7, 'the scan found the pages and modules');
  assert.deepEqual(remote, []);
  assert.deepEqual(missing, []);
  const judge = fs.readFileSync(path.join(PUBLIC, 'judge.html'), 'utf8');
  assert.match(judge, /src="\/judge\.js"/);
  assert.match(fs.readFileSync(path.join(PUBLIC, 'judge.js'), 'utf8'), /fetch\('\/api\/state'/);
});

// Tests for the Withheld front end's plumbing: the API client (NDJSON streams, error lines, session), the page routes
// in vercel.json and the module graph the pages load. No network: fetch is faked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { mock } from 'node:test';
import { txLinks } from '../../packages/withheld-shop/index.mjs';
import { pageFor, pageRules } from './lib/pages.mjs';
import { plan } from './lib/product/planner.mjs';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';
import { ApiError, createClient, createSession, decodePaymentRequired, explorerLinks, lineOf, readNdjson, receiptPage, txOf } from './public/withheld/api.mjs';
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

test('stream: error then done ok:false throws the server’s line and code, with the events so far', async () => {
  const { api, session } = client(() => ndjson([
    '{"event":"step","id":"deploy","status":"started","label":"x"}\n',
    '{"event":"error","line":"The demo has used its writes for this month.","code":"budget"}\n',
    '{"event":"done","result":{"ok":false,"line":"The demo has used its writes for this month.","code":"budget"}}\n',
  ]));
  await assert.rejects(api.demoOwner('adult'), (e) => e instanceof ApiError && e.line === 'The demo has used its writes for this month.' && e.code === 'budget' && e.events.length === 3);
  assert.equal(session.token(), null);
});

test('stream: a stream cut before done says a transaction may still have gone through', async () => {
  const { api, session } = client(() => ndjson(['{"event":"step","id":"x","status":"started","label":"x"}\n']));
  session.set({ token: 't', owner: { kind: 'demo' } });
  await assert.rejects(api.revoke(1865), (e) => e.status === 0 && /may still have gone through/.test(e.line));
});

test('run: the agent’s outcome is a result, not an error; a resumed run sends the request and answer tokens; every run its grant', async () => {
  const { api, session, calls } = client(() => ndjson([
    '{"event":"planned","ok":true,"line":"Buying Ridge Line Red 2019."}\n',
    '{"event":"error","message":"Something broke on our side. Nothing was paid."}\n',
    '{"event":"done","result":{"outcome":"error","line":"Something broke on our side. Nothing was paid."}}\n',
  ]));
  session.set({ token: 't', owner: { kind: 'demo' } });
  const out = await api.run(1865, { instruction: 'buy a red under 20 CCD' });
  assert.equal(out.outcome, 'error');
  assert.deepEqual(JSON.parse(calls[0].init.body), { shop: 'wine', instruction: 'buy a red under 20 CCD' });
  assert.equal(calls[0].init.headers.authorization, 'Bearer t');
  await api.run(1865, { resume: 'request-token', answer: 'answer-token', grant: 'grant-token', instruction: 'ignored' });
  assert.deepEqual(JSON.parse(calls[1].init.body), { shop: 'wine', resume: 'request-token', answer: 'answer-token', grant: 'grant-token' });
});

test('errors: the server’s { line, code }, else a plain line for the status', async () => {
  assert.equal(lineOf(400, { line: 'persona must be "adult" or "born2008"' }), 'persona must be "adult" or "born2008"');
  assert.equal(lineOf(404, { line: 'No such receipt.' }), 'No such receipt.');
  assert.equal(lineOf(504, null), 'The server took too long to answer. A transaction may still have gone through: check the activity.');
  assert.equal(lineOf(418, {}), 'The server answered 418.');

  const busy = client(() => json({ line: 'Agent 1865 is already working on something. Try again in a few seconds.', code: 'busy' }, 409));
  busy.session.set({ token: 't', owner: {} });
  await assert.rejects(busy.api.run(1865, { instruction: 'x' }), (e) => e.status === 409 && e.code === 'busy' && /already working/.test(e.line));

  const full = client(() => json({ line: 'The demo’s storage isn’t available right now. Try again later.', code: 'store' }, 503));
  full.session.set({ token: 't', owner: {} });
  await assert.rejects(full.api.createAgent({ perPaymentCcd: '25', perDayCcd: '60' }), (e) => e.status === 503 && e.code === 'store' && /storage/.test(e.line));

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

test('approve and decline: the request token goes up; a refused proof is a 200 answer; 403 is an error', async () => {
  const refused = { status: 'refused', line: 'Can’t prove 21 or older. The shop didn’t sign.', checks: [{ id: 'proof', ok: false }], grant: null, answer: 'answer-token' };
  const a = client(() => json(refused));
  a.session.set({ token: 't', owner: {} });
  assert.deepEqual(await a.api.approve({ request: 'request-token' }), refused);
  assert.equal(a.calls[0].url, '/api/v1/requests/approve');
  assert.deepEqual(JSON.parse(a.calls[0].init.body), { request: 'request-token' });
  await a.api.decline({ request: 'request-token' });
  assert.equal(a.calls[1].url, '/api/v1/requests/decline');
  const b = client(() => json({ line: 'This request is for another owner.' }, 403));
  b.session.set({ token: 't', owner: {} });
  await assert.rejects(b.api.approve({ request: 'r', presentation: '{"p":1}' }), (e) => e.status === 403 && e.line === 'This request is for another owner.');
  assert.deepEqual(JSON.parse(b.calls[0].init.body), { request: 'r', presentation: '{"p":1}' });
});

test('session: the tab carries each agent’s grant and open request; logout forgets them even when the server fails', async () => {
  const { api, session, calls } = client(() => { throw new TypeError('fetch failed'); });
  session.set({ token: 't', owner: { kind: 'demo' } });
  session.setGrant(1887, 'wine', 'grant-1887');
  session.setPending(1887, { request: { id: 'req-1', token: 'request-token' } });
  session.setPending(1888, { request: { id: 'req-2', token: 'r2' }, answer: 'a2' });
  assert.equal(session.grant(1887), 'grant-1887');
  assert.equal(session.grant(1888), null);
  assert.equal(session.pending(1887).request.token, 'request-token');
  assert.equal(session.pending(1888).answer, 'a2');
  assert.equal(session.grant('1887', 'wine'), 'grant-1887', 'ids as strings or numbers');
  session.setPending(1887, null);
  assert.equal(session.pending(1887), null);
  assert.equal(session.grant(1887), 'grant-1887', 'clearing the request keeps the grant');
  await assert.rejects(api.logout(), (e) => e.status === 0);
  assert.equal(calls[0].url, '/api/v1/owners/logout');
  assert.equal(session.token(), null);
  assert.equal(session.grant(1887), null);
});

test('activity: the session is sent when there is one, never required; since goes in the query', async () => {
  const { api, session, calls } = client(() => json({ line: 'Start an owner session first.' }, 401));
  await assert.rejects(api.activity(1887), (e) => e.status === 401);
  assert.equal(calls[0].init.headers.authorization, undefined);
  session.set({ token: 't', owner: {} });
  await assert.rejects(api.activity(1887, { since: '2026-12-07T04:00:00.000Z' }), (e) => e.status === 401);
  assert.equal(calls[1].url, '/api/v1/agents/1887/activity?since=2026-12-07T04%3A00%3A00.000Z');
  assert.equal(calls[1].init.headers.authorization, 'Bearer t');
  assert.equal(session.token(), 't', 'an optional-auth read never ends the session');
});

test('wallet calls: challenge token to session, attach and tx confirm stream', async () => {
  const { api, session, calls } = client((url) => (url.endsWith('/session') ? json({ token: 'wt', owner: { kind: 'wallet' } })
    : ndjson(['{"event":"step","id":"finalize","status":"started","label":"Waiting"}\n', '{"event":"done","result":{"ok":true,"tx":{"hash":"h"},"outcome":"success","rejected":null}}\n'])));
  await api.walletSession({ account: 'acc', token: 'sign-in-token', presentation: '{}' });
  assert.deepEqual(JSON.parse(calls[0].init.body), { account: 'acc', token: 'sign-in-token', presentation: '{}' });
  assert.equal(session.owner().kind, 'wallet');
  const steps = [];
  const out = await api.confirmTx('h', { onEvent: (e) => steps.push(e.event) });
  assert.equal(out.outcome, 'success');
  assert.deepEqual(steps, ['step', 'done']);
  assert.equal(calls[1].url, '/api/v1/tx/confirm');
  await api.attachAgent({ reservation: 'res', txHash: 'h' });
  assert.deepEqual(JSON.parse(calls[2].init.body), { reservation: 'res', txHash: 'h' });
});

test('checkout: the 402 is the answer, with the x402 PAYMENT-REQUIRED header decoded', async () => {
  const required = { x402Version: 2, accepts: [{ payTo: '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw', network: 'ccd:testnet' }] };
  const header = Buffer.from(JSON.stringify(required)).toString('base64');
  const { api, calls } = client(() => json({ amountCcd: '18', order: 'tok', proof: { needed: true, asks: '21 or older' } }, 402, { 'payment-required': header }));
  const bill = await api.checkout('wine', { agentId: 1865, items: [{ sku: 'red-ridge', qty: 1 }], grant: 'grant-token' });
  assert.equal(bill.amountCcd, '18');
  assert.deepEqual(bill.paymentRequired, required);
  assert.deepEqual(JSON.parse(calls[0].init.body), { agentId: '1865', items: [{ sku: 'red-ridge', qty: 1 }], grant: 'grant-token' });
  assert.equal(decodePaymentRequired('not base64 json'), null);
  const wrong = client(() => json({ ok: true }, 200));
  await assert.rejects(wrong.api.checkout('wine', { agentId: 1, items: [] }), /instead of asking for a payment/);
});

test('explorer links: CCDExplorer and CCDScan, the same URLs as the shop’s; the API’s object passes through; receipt pages', () => {
  const hash = 'b'.repeat(64);
  assert.deepEqual(explorerLinks(hash), txLinks(hash));
  assert.deepEqual(txOf(hash), txLinks(hash));
  assert.equal(txOf({ ...txLinks(hash), sponsorFeeCcd: '7.34' }).sponsorFeeCcd, '7.34');
  assert.equal(txOf(null), null);
  assert.equal(receiptPage('wine', hash), `/shop/wine/receipt/${hash}`);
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
  assert.equal(pageFor(rules, '/observe'), '/observe.html');
  assert.equal(pageFor(rules, '/agent'), '/observe.html', 'old links keep working');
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

test('a 503 with recordedUrl draws no banner and no judge link', async () => {
  const { fail } = await import('./public/withheld/ui.mjs');
  const body = { line: 'Live runs are paused for now. Watch the recorded run:', code: 'budget', recordedUrl: '/judge' };
  const a = client(() => json(body, 503));
  a.session.set({ token: 't', owner: {} });
  const e1 = await a.api.createAgent({ perPaymentCcd: '25', perDayCcd: '60' }).catch((e) => e);
  const quiet = { dataset: {}, textContent: '' };
  fail(quiet, e1);
  assert.equal(quiet.textContent, '');
  assert.equal(quiet.dataset.kind, undefined);
  const b = client(() => ndjson([`{"event":"error","line":"${body.line}","code":"store"}\n`, `${JSON.stringify({ event: 'done', result: { ok: false, ...body, code: 'store' } })}\n`]));
  const e2 = await b.api.demoOwner('adult').catch((e) => e);
  fail(quiet, e2);
  assert.equal(quiet.textContent, '');
  const shown = { dataset: {}, textContent: '' };
  fail(shown, new ApiError(400, 'Send JSON.', { body: { line: 'Send JSON.' } }));
  assert.equal(shown.textContent, 'Send JSON.');
  assert.equal(shown.dataset.kind, 'error');
  const ui = fs.readFileSync(new URL('./public/withheld/ui.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /Recorded runs on the judge page/);
  assert.doesNotMatch(ui, /pausedOf/);
});

test('balances: grouped, always two decimals ("19,846.40 CCD", never "19,846.4")', async () => {
  const { ccd } = await import('./public/withheld/receipt-view.mjs');
  assert.equal(ccd('19846.4'), '19,846.40 CCD');
  assert.equal(ccd('19866.192788'), '19,866.19 CCD');
  assert.equal(ccd('19805.9'), '19,805.90 CCD');
  assert.equal(ccd('0'), '0.00 CCD');
  assert.equal(ccd(null), null);
});

test('activity order: rows already shown and rows just read sort newest first, by time', async () => {
  const { newestFirst } = await import('./public/withheld/ui.mjs');
  const rows = ['2026-12-07T02:00:00Z', '2026-12-07T02:02:00Z', '2026-12-07T01:59:00Z', '2026-12-07T02:00:30Z'];
  assert.deepEqual([...rows].sort(newestFirst), ['2026-12-07T02:02:00Z', '2026-12-07T02:00:30Z', '2026-12-07T02:00:00Z', '2026-12-07T01:59:00Z']);
  assert.equal(newestFirst('a', 'a'), 0);
});

test('one shortener: every page shortens an address or hash the same way; no hand is drawn from an address', async () => {
  const ui = await import('./public/withheld/ui.mjs');
  const view = await import('./public/withheld/receipt-view.mjs');
  const address = '3YTnPsquKnx6ZFZE8MaY5jxxBn4qFtTXkWnPUpC1wyAbUWTbr';
  assert.equal(ui.short(address), '3YTnPsqu…UWTbr'.replace('UWTbr', 'bUWTbr'));
  assert.equal(view.short, ui.short);
  assert.equal(ui.short('abc'), 'abc');
  assert.equal(view.addressHex, undefined, 'the address stand-in is gone');
  for (const file of ['pages/owner.mjs', 'pages/shop.mjs', 'receipt-view.mjs']) {
    assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, 'withheld', file), 'utf8'), /slice\(-5\)|slice\(0, 8\)\}…/, `${file} has its own shortener`);
  }
});

test('signed-out shop page: no empty field to fail on; one Continue to the setup instead', () => {
  const html = fs.readFileSync(path.join(PUBLIC, 'shop.html'), 'utf8');
  const page = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/shop.mjs'), 'utf8');
  assert.match(html, /<a class="btn btn-primary" href="\/owner" id="no-agent" hidden>Continue<\/a>/);
  assert.doesNotMatch(html, /Create an agent|checkout-agent/);
  assert.match(page, /if \(!agent\) \{[^}]*show\(\$\('#checkout-fields'\), false\)[^}]*show\(\$\('#checkout-ask'\), false\)[^}]*show\(\$\('#no-agent'\), true\)/s);
});

test('public copy: no "signs only if" and none of the banned words on the pages a judge reads', () => {
  const banned = /\b(instant|instantly|unlinkable|compliant|KYC'd|at once|take back|nothing else|no one else)\b|signs only|\bonly if\b/i;
  for (const file of ['index.html', 'owner.html', 'shop.html', 'shops.html', 'observe.html', 'receipt.html', 'docs.html', 'judge.html', 'judge.js']) {
    const text = fs.readFileSync(path.join(PUBLIC, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/nothing else shared/gi, '');
    assert.doesNotMatch(text, banned, file);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, 'slip/deposit-slip-hero.html'), 'utf8'), /Signs only if|Co-signs only while/, 'the slip’s rule line');
});

test('receipt page: the ID check row is hidden until the receipt has an audit record', () => {
  const html = fs.readFileSync(path.join(PUBLIC, 'receipt.html'), 'utf8');
  const page = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/receipt.mjs'), 'utf8');
  assert.match(html, /<dt id="r-audit-dt" hidden>ID check<\/dt><dd id="r-audit" hidden><\/dd>/);
  assert.match(page, /txLinks\(r\.audit\?\.record\)/);
  assert.doesNotMatch(page, /\bdemo\b/i);
});

test('docs: the snippet imports withheld-shop and the page says how to install it from this repository', () => {
  const html = fs.readFileSync(path.join(PUBLIC, 'docs.html'), 'utf8');
  assert.match(html, /from 'withheld-shop'/);
  assert.match(html, /npm install \/path\/to\/this-repository\/packages\/withheld-shop/);
});

test('checks ran: the count says how many returned pass or fail, never the rows that read "not checked"', async () => {
  const { checksRan } = await import('./public/withheld/receipt-view.mjs');
  const rows = [{ id: 'payment', ok: true }, { id: 'proof', ok: false }, { id: 'binding', ok: null }, { id: 'status', ok: null }];
  assert.equal(checksRan(rows), 2);
  assert.equal(checksRan([]), 0);
  assert.equal(checksRan(rows.map((r) => ({ ...r, ok: true }))), 4);
  const page = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/purchase.mjs'), 'utf8');
  assert.doesNotMatch(page, /\$\{checks\.length\} of its/, 'the count in the line is checksRan, not the number of rows');
});

test('stepButton: starts as the given label, keeps it until the first step (the timer never writes the idle text back), then counts seconds', async () => {
  const { stepButton } = await import('./public/withheld/ui.mjs');
  mock.timers.enable({ apis: ['setInterval', 'Date'] });
  globalThis.matchMedia = (q) => ({ matches: true });
  try {
    const button = { textContent: 'Start as demo owner' };
    const progress = stepButton(button, { scrollIntoView() {} }, 'Opening a testnet account…');
    assert.equal(button.textContent, 'Opening a testnet account…');
    mock.timers.tick(3000);
    assert.equal(button.textContent, 'Opening a testnet account…', 'after 3 s with no step');
    mock.timers.tick(3000);
    assert.equal(button.textContent, 'Opening a testnet account… 6 s');
    globalThis.matchMedia = () => ({ matches: false });
    mock.timers.tick(1000);
    assert.equal(button.textContent, 'Opening a testnet account…', 'on a desktop the step row counts, the button does not');
    progress.restore();
    assert.equal(button.textContent, 'Start as demo owner');
  } finally {
    delete globalThis.matchMedia;
    mock.timers.reset();
  }
});

test('checks summary: always counted against the shop’s 9 checks, only the ones that ran', async () => {
  const { checksSummary, SHOP_CHECKS } = await import('./public/withheld/receipt-view.mjs');
  const rows = (oks) => oks.map((ok, i) => ({ id: `c${i}`, ok }));
  assert.equal(SHOP_CHECKS, 9);
  assert.equal(checksSummary(rows([true, false, null, null]), { stage: 'proof' }), 'The shop stopped at the proof (2 of its 9 checks ran).');
  assert.equal(checksSummary(rows([true, true, false, null]), {}), 'The shop ran 3 of its 9 checks:');
  assert.equal(checksSummary(rows(Array(9).fill(true).map((v, i) => (i === 4 ? false : v))), {}), 'The shop ran its 9 checks:');
  assert.equal(checksSummary(rows(Array(9).fill(true)), { accepted: true }), 'All 9 checks passed.');
  assert.equal(checksSummary([], {}), '');
});

test('receipt page: the fee reads the same in the footer and in Details (two decimals, the exact figure in the tooltip)', () => {
  const page = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/receipt.mjs'), 'utf8');
  assert.match(page, /fee\(r\.tx\.sponsorFeeCcd\)\} CCD, paid by the shop as sponsor/);
  assert.match(page, /\$\('#r-fee'\)\.title = /);
});

test('money: CCD wholes stay integers, a token keeps two decimals, and nothing is rounded', async () => {
  const { money } = await import('./public/withheld/money.mjs');
  assert.equal(money({ amount: '18', symbol: 'CCD' }), '18 CCD');
  assert.equal(money({ amount: '19,866.40', symbol: 'CCD', group: true, minFraction: 2, decimals: 2 }), '19,866.40 CCD');
  assert.equal(money({ amount: '12', symbol: 'EUDemo' }), '12.00 EUDemo');
  assert.equal(money({ amount: '12.5', symbol: 'EUDemo' }), '12.50 EUDemo');
  assert.equal(money({ amount: '12.3456', symbol: 'EUDemo', decimals: 6 }), '12.3456 EUDemo');
  assert.equal(money({ amount: '1.239', symbol: 'EUDemo', decimals: 2 }), '1.23 EUDemo');
  assert.equal(money({ micro: 7300000n, symbol: 'CCD' }), '7.30 CCD');
});

test('fee: always two decimals', async () => {
  const { fee } = await import('./public/withheld/receipt-view.mjs');
  assert.equal(fee('7.305819'), '7.31');
  assert.equal(fee('7.3'), '7.30');
  assert.equal(fee('0'), '0.00');
  assert.equal(fee(null), null);
});

test('busy button: no spinner (the label is the state), and the label wraps inside the button (no nowrap, no fixed height) so every step line fits at 375 px', () => {
  const css = fs.readFileSync(path.join(PUBLIC, 'withheld/pages.css'), 'utf8');
  const all = [css, fs.readFileSync(path.join(PUBLIC, 'withheld/base.css'), 'utf8')].join('\n');
  assert.doesNotMatch(all, /@keyframes spin|animation: spin|\[aria-busy='true'\]::before/);
  const rule = /\.btn\[aria-busy='true'\] \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(rule, /height: auto/);
  assert.match(rule, /white-space: normal/);
  assert.match(css, /@media \(max-width: 700px\) \{ \.btn\[aria-busy='true'\] \{ min-height: var\(--button-phone\)/);
});

test('landing: the recorded receipt is a payment to the product wine shop, and it names its agent itself (no caption)', () => {
  const src = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/landing.mjs'), 'utf8');
  const html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  const agent = src.match(/agentName: '(Agent \d+)'/)[1];
  assert.doesNotMatch(html, /<figcaption/);
  assert.match(agent, /^Agent \d+$/);
  assert.match(src, /tx: '6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d'/);
  // The /judge page's shop (a different sponsor key) would draw a second hand for the same "Wine shop".
  const judgeShopKey = '19765d9f846944944123492a91b1625022a7682f082f59dc7bdba723a5ed4446';
  assert.ok(!src.includes(judgeShopKey));
  assert.match(src, /shopKey: 'f7e9c3166088becf79227bafa331f0b3b630616a08f13e3723e26e149815aa3c'/);
  // f7e9c316… is the on-chain key of the product shop's sponsor (2yHPLU4B…), which paid this payment's fee.
  assert.equal(SHOP_CONFIGS.wine.sponsor, '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1');
  assert.equal(SHOP_CONFIGS.wine.tokenPayTo, '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw');
  assert.notEqual(SHOP_CONFIGS.wine.tokenPayTo, SHOP_CONFIGS.wine.sponsor);
  const bottle = SHOP_CONFIGS.wine.catalog.find((i) => i.name === src.match(/lines: \[\{ name: '([^']+)'/)[1]);
  assert.equal(bottle?.priceCcd, src.match(/amountCcd: '(\d+)'/)[1]);
});

test('landing: the co-sign writes on every visit, and again when a back/forward restore brings the page back', () => {
  const src = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/landing.mjs'), 'utf8');
  assert.doesNotMatch(src, /sessionStorage|withheld\.inked/);
  assert.match(src, /const reduced = \(\) => matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches;/);
  assert.match(src, /if \(reduced\(\)\) \{\s*\$\('#recorded-receipt'\)\.replaceChildren\(receiptView\(recorded\)\);/);
  assert.match(src, /IntersectionObserver/);
  assert.match(src, /threshold: 0\.6/);
  assert.match(src, /setTimeout\(start, 6000\)/);
  assert.match(src, /document\.fonts\.ready\.then/);
  assert.match(src, /receipt\.cosign\(recorded\)/);
  assert.match(src, /agentWrites: true/);
  assert.match(src, /#hero \.redact/);
  assert.match(src, /word\(\)\?\.classList\.remove\('on'\)/);
  assert.match(src, /word\(\)\?\.classList\.add\('on'\)/);
  assert.match(src, /addEventListener\('pageshow', \(e\) => \{ if \(e\.persisted\) show\(\); \}\)/);
  assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, 'withheld/pages/purchase.mjs'), 'utf8'), /pageshow/);
  assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, 'withheld/pages/receipt.mjs'), 'utf8'), /pageshow/);
});

test('stepButton on a phone: the short form of each step, once (no parenthesis, no source), the full line stays in the step list', async () => {
  const { shortStep } = await import('./public/withheld/ui.mjs');
  assert.equal(shortStep('New testnet account (credential 25)'), 'New testnet account');
  assert.equal(shortStep('New testnet account (credential 25; 24 was refused)'), 'New testnet account');
  assert.equal(shortStep('Test CCD from the testnet faucet'), 'Test CCD');
  assert.equal(shortStep('Credential 7 wasn’t accepted by the node; trying the next one'), 'Trying the next credential');
  assert.equal(shortStep('Opening a testnet account'), 'Opening a testnet account');
});

test('the judge page’s shop is named apart from the product shop, and the slip fallback says so too', () => {
  const judge = fs.readFileSync(path.join(PUBLIC, 'judge.js'), 'utf8');
  assert.match(fs.readFileSync(new URL('./lib/config.mjs', import.meta.url), 'utf8'), /name: 'Judge shop'/);
  assert.ok(!/\?\? 'Wine shop'/.test(judge));
});

test('receipt page states: co-signed and agent Active shows the badge; co-signed with the agent unread is Paid without it; not co-signed is neutral', async () => {
  const { receiptState } = await import('./public/withheld/receipt-state.mjs');
  const r = { sponsoredByShop: true, payer: 'WALLET', agentPublicKey: 'ab'.repeat(32) };
  const view = { status: 'Active', wallet: 'WALLET', walletPublicKey: 'ab'.repeat(32), badge: 'JyP9Wtest' };
  assert.deepEqual(receiptState(r, view), { paid: true, status: 'Active', badge: 'JyP9Wtest' });
  assert.deepEqual(receiptState(r, null), { paid: true, status: null, badge: null }, 'agent lookup failed: Paid, no badge');
  assert.equal(receiptState(r, { ...view, status: 'Revoked' }).badge, null, 'never on a revoked agent');
  assert.equal(receiptState(r, { ...view, wallet: 'OTHER', walletPublicKey: 'cd'.repeat(32) }).badge, null, 'another wallet’s payment');
  assert.equal(receiptState(r, { ...view, wallet: null }).badge, 'JyP9Wtest', 'the wallet’s own key stands in');
  assert.deepEqual(receiptState({ ...r, sponsoredByShop: false }, view), { paid: false, status: 'Active', badge: null });
  assert.equal(receiptState({ ...r, sponsoredByShop: undefined }, view).paid, false);
});

// The wallet-owner module against a stand-in extension (window.concordium) and a faked API.
async function withWallet(concordium, respond, fn) {
  const realFetch = globalThis.fetch;
  globalThis.window = { concordium };
  globalThis.fetch = async (url, init) => respond(String(url), init);
  const { session } = await import('./public/withheld/api.mjs');
  session.set({ token: 't', owner: { kind: 'wallet', account: 'ACCOUNT' } });
  try {
    return await fn(await import('./public/withheld/wallet-owner.mjs'));
  } finally {
    session.clear();
    globalThis.fetch = realFetch;
    delete globalThis.window;
  }
}
const updateTx = (label, receiveName = 'CIS-8004.register') => ({
  type: 'update', label, sender: 'ACCOUNT', contract: { index: 12802, subindex: 0 }, receiveName, maxEnergy: 5000, amountMicroCcd: '0',
  parameter: { hex: '00', json: '00', schema: 'HgEAAAA=', schemaType: 'TypeSchema' },
});

test('wallet owner: a refused or stale wallet request is a WalletError whose line says what to do; the extension’s own words stay in its cause', async () => {
  const stale = new Error('Proof generation was rejected');
  const concordium = {
    connect: async () => 'ACCOUNT',
    requestVerifiablePresentation: async () => { throw stale; },
    sendTransaction: async () => { throw new Error('Signing was rejected'); },
  };
  const respond = () => json({ challenge: 'ab', token: 'tok', credentialStatements: [] });
  await withWallet(concordium, respond, async (w) => {
    const signIn = await w.signIn('ACCOUNT').catch((x) => x);
    assert.equal(signIn.name, 'WalletError');
    assert.equal(signIn.line, 'The wallet didn’t approve the sign-in. Close any open Concordium Wallet window or tab, then press Connect Concordium Wallet again.');
    assert.equal(signIn.cause, stale);
    const prove = await w.prove({ challenge: 'ab', credentialStatements: [] }).catch((x) => x);
    assert.equal(prove.line, w.WALLET_LINES.prove);
    const send = await w.send('ACCOUNT', updateTx('Pin the Agent Card')).catch((x) => x);
    assert.equal(send.line, 'The wallet didn’t sign. Close any open Concordium Wallet window or tab, then try again.');
  });
  // No account from connect and none selected before: the same retry line, never a raw "undefined".
  await withWallet({ connect: async () => undefined, getMostRecentlySelectedAccount: async () => null }, respond, async (w) => {
    const connect = await w.connect().catch((x) => x);
    assert.equal(connect.line, 'The wallet didn’t connect. Close any open Concordium Wallet window or tab, then press Connect Concordium Wallet again.');
  });
  for (const line of Object.values((await import('./public/withheld/wallet-owner.mjs')).WALLET_LINES)) assert.doesNotMatch(line, /error|reject|undefined|extension/i);
});

test('wallet owner create: every step it reports is a stream step, so the button and the step list follow all three signatures to the end', async () => {
  let n = 0;
  const concordium = { sendTransaction: async () => String(++n).repeat(64) };
  const ndjsonDone = (steps, result) => ndjson([...steps.map((s) => `${JSON.stringify({ event: 'step', ...s })}\n`), `${JSON.stringify({ event: 'done', result })}\n`]);
  const respond = (url, init) => {
    if (url.endsWith('/api/v1/agents')) return json({ reservation: 'r', wallet: 'W', walletTx: updateTx('Register your agent') });
    if (url.endsWith('/api/v1/agents/attach')) {
      return ndjsonDone([
        { id: 'register', status: 'done', label: 'Registered as Agent 1967', tx: '1'.repeat(64) },
        { id: 'wallet', status: 'done', label: 'The agent’s wallet W', tx: 'a'.repeat(64) },
      ], { agentId: 1967, wallet: 'W', walletTxs: [updateTx('Bind the agent’s wallet', 'CIS-8004.setAgentWallet'), updateTx('Pin the Agent Card', 'CIS-8004.setAgentURI')] });
    }
    if (url.endsWith('/api/v1/tx/confirm')) {
      const { txHash } = JSON.parse(init.body);
      return ndjsonDone([
        { id: 'finalize', status: 'started', label: 'Waiting for Concordium testnet to finalize it', tx: txHash },
        { id: 'finalize', status: 'done', label: 'Finalized', tx: txHash },
      ], { tx: { hash: txHash }, outcome: 'success' });
    }
    return json({ line: 'unexpected' }, 500);
  };
  const seen = [];
  const onStep = (e) => seen.push(e);
  const out = await withWallet(concordium, respond, (w) => w.createAgent('ACCOUNT', { perPaymentCcd: '25', perDayCcd: '60' }, { onStep }));
  assert.equal(out.agentId, 1967);
  assert.equal(out.txHashes.length, 2, 'the bind and the pin');
  assert.ok(seen.every((e) => e.event === 'step'), 'stepLog and stepButton drop anything that is not a step');
  const started = seen.filter((e) => e.status === 'started').map((e) => e.label);
  assert.deepEqual(started, [
    'Register your agent: confirm in your wallet',
    'Bind the agent’s wallet: confirm in your wallet',
    'Bind the agent’s wallet: waiting for Concordium testnet to finalize it',
    'Pin the Agent Card: confirm in your wallet',
    'Pin the Agent Card: waiting for Concordium testnet to finalize it',
  ]);
  assert.deepEqual(seen.at(-1), { event: 'step', id: 'CIS-8004.setAgentURI', status: 'done', label: 'Pin the Agent Card: finalized', tx: '3'.repeat(64) });
});

test('wallet owner create: a refused pin names the agent and keeps it to finish; Finish re-attaches and signs only the pin', async () => {
  const signed = [];
  let refusePin = true;
  const concordium = {
    sendTransaction: async (account, type, payload) => {
      const name = payload.receiveName.toString();
      if (name === 'CIS-8004.setAgentURI' && refusePin) throw new Error('Signing was rejected');
      signed.push(name);
      return String(signed.length).repeat(64);
    },
  };
  const attaches = [];
  const respond = (url, init) => {
    if (url.endsWith('/api/v1/agents')) return json({ reservation: 'r', wallet: 'W', walletTx: updateTx('Register your agent') });
    if (url.endsWith('/api/v1/agents/attach')) {
      attaches.push(JSON.parse(init.body));
      return ndjson([`${JSON.stringify({ event: 'done', result: { agentId: 1968, wallet: 'W', walletTxs: [
        updateTx('Bind the agent’s wallet', 'CIS-8004.setAgentWallet'), updateTx('Pin the Agent Card', 'CIS-8004.setAgentURI')] } })}\n`]);
    }
    if (url.endsWith('/api/v1/tx/confirm')) return ndjson([`${JSON.stringify({ event: 'done', result: { tx: { hash: JSON.parse(init.body).txHash }, outcome: 'success' } })}\n`]);
    return json({ line: 'unexpected' }, 500);
  };
  let kept = 'unset';
  const keep = (u) => { kept = u; };
  await withWallet(concordium, respond, async (w) => {
    const x = await w.createAgent('ACCOUNT', { perPaymentCcd: '25', perDayCcd: '60' }, { keep }).catch((e) => e);
    assert.equal(x.name, 'WalletError');
    assert.equal(x.line, 'Your account is almost ready: one step is still open. Close any open Concordium Wallet window or tab, then press Finish.');
    const { startedAt, ...rest } = kept;
    assert.ok(Math.abs(Date.now() - startedAt) < 5000, 'the page counts the hour a finish is allowed from here');
    assert.deepEqual(rest, { reservation: 'r', txHash: '1'.repeat(64), agentId: 1968, done: ['CIS-8004.setAgentWallet'], sent: {} });
    assert.deepEqual(signed, ['CIS-8004.register', 'CIS-8004.setAgentWallet']);
    refusePin = false;
    const out = await w.finishAgent('ACCOUNT', kept, { keep });
    assert.equal(out.agentId, 1968);
    assert.deepEqual(signed, ['CIS-8004.register', 'CIS-8004.setAgentWallet', 'CIS-8004.setAgentURI'], 'the bind isn’t signed twice');
    assert.deepEqual(attaches, [{ reservation: 'r', txHash: '1'.repeat(64) }, { reservation: 'r', txHash: '1'.repeat(64) }]);
    assert.equal(kept, null, 'finished: nothing left to offer');
  });
  const { unfinishedLine } = await import('./public/withheld/unfinished.mjs');
  assert.equal(unfinishedLine({ agentId: 7, done: [] }),
    'Your account is open, but the spending wallet isn’t ready yet. Close any open Concordium Wallet window or tab, then press Finish.');
  assert.equal(unfinishedLine({ agentId: 7, done: ['CIS-8004.setAgentWallet'] }, { refused: false }),
    'Your account is almost ready: one step is still open. Press Finish.');
  assert.equal(unfinishedLine({ agentId: null, done: [] }, { refused: false }), 'Your account is open, but the spending wallet isn’t ready yet. Press Finish.');
});

test('wallet owner: no Concordium Wallet in the browser is a WalletError with a line for the Connect button', async () => {
  globalThis.window = {};
  try {
    const w = await import('./public/withheld/wallet-owner.mjs');
    const x = await w.connect().catch((e) => e);
    assert.equal(x.name, 'WalletError');
    assert.equal(x.line, 'Concordium Wallet isn’t in this browser.');
    assert.equal(x.line, w.WALLET_LINES.missingAtConnect);
  } finally {
    delete globalThis.window;
  }
});

test('stepButton: no seconds while the wallet waits on the person; say() puts a line of its own on the button', async () => {
  const { stepButton } = await import('./public/withheld/ui.mjs');
  mock.timers.enable({ apis: ['setInterval', 'Date'] });
  globalThis.matchMedia = (q) => ({ matches: true });
  try {
    const button = { textContent: 'Create agent' };
    const progress = stepButton(button, { scrollIntoView() {}, append() {} }, 'Creating your agent…');
    progress.say('Pin the Agent Card: confirm in your wallet…');
    mock.timers.tick(8000);
    assert.equal(button.textContent, 'Pin the Agent Card: confirm in your wallet…');
    progress.say('Opening Agent 1968…');
    assert.equal(button.textContent, 'Opening Agent 1968…');
    mock.timers.tick(6000);
    assert.equal(button.textContent, 'Opening Agent 1968… 6 s');
    progress.restore();
    assert.equal(button.textContent, 'Create agent');
  } finally {
    delete globalThis.matchMedia;
    mock.timers.reset();
  }
});

test('wallet owner Finish: a bind the wallet sent but whose confirmation was lost is confirmed, never signed again', async () => {
  const signed = [];
  const concordium = { sendTransaction: async (a, t, payload) => { signed.push(payload.receiveName.toString()); return String(signed.length).repeat(64); } };
  let dropConfirm = true;
  const respond = (url, init) => {
    if (url.endsWith('/api/v1/agents')) return json({ reservation: 'r', wallet: 'W', walletTx: updateTx('Register your agent') });
    if (url.endsWith('/api/v1/agents/attach')) {
      return ndjson([`${JSON.stringify({ event: 'done', result: { agentId: 1969, wallet: 'W', walletTxs: [
        updateTx('Bind the agent’s wallet', 'CIS-8004.setAgentWallet'), updateTx('Pin the Agent Card', 'CIS-8004.setAgentURI')] } })}\n`]);
    }
    if (url.endsWith('/api/v1/tx/confirm')) {
      if (dropConfirm) return new Response('<html>timeout</html>', { status: 504 });
      return ndjson([`${JSON.stringify({ event: 'done', result: { tx: { hash: JSON.parse(init.body).txHash }, outcome: 'success' } })}\n`]);
    }
    return json({ line: 'unexpected' }, 500);
  };
  let kept = null;
  const keep = (u) => { kept = u; };
  await withWallet(concordium, respond, async (w) => {
    const x = await w.createAgent('ACCOUNT', { perPaymentCcd: '25', perDayCcd: '60' }, { keep }).catch((e) => e);
    assert.equal(x.name, 'ApiError', 'the confirmation broke, not the wallet');
    assert.deepEqual(kept.sent, { 'CIS-8004.setAgentWallet': '2'.repeat(64) }, 'the hash is kept the moment the wallet sent it');
    assert.deepEqual(kept.done, []);
    dropConfirm = false;
    // The server would leave the bind out once the registry shows it; the page skips it either way.
    await w.finishAgent('ACCOUNT', kept, { keep });
    assert.deepEqual(signed, ['CIS-8004.register', 'CIS-8004.setAgentWallet', 'CIS-8004.setAgentURI'], 'one bind, one pin');
    assert.equal(kept, null);
  });
});

// The owner page's create, with the DOM left out: what it reads, in what order, and where focus goes.
test('owner create flow: the new agent is read before focus moves; a failed read focuses its heading; a refusal after register offers Finish', async () => {
  const { createFlow } = await import('./public/withheld/create-flow.mjs');
  const { WalletError } = await import('./public/withheld/wallet-owner.mjs');
  const order = [];
  let shown = 1966;
  let release;
  const read = new Promise((ok) => { release = ok; });
  const flow = createFlow({
    run: async () => { order.push('run'); return 1967; },
    opening: (id) => order.push(`opening ${id}`),
    loadMe: async (id) => { order.push(`loadMe ${id}`); await read; shown = id; order.push('read'); },
    shownAgentId: () => shown,
  });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(order, ['run', 'opening 1967', 'loadMe 1967'], 'waiting on the read; nothing focused yet');
  release();
  assert.deepEqual(await flow, { agentId: 1967, focus: 'console' });

  const unread = await createFlow({ run: async () => 1967, loadMe: async () => {}, shownAgentId: () => 1966 });
  assert.deepEqual(unread, { agentId: 1967, focus: 'heading' }, 'another agent still on screen: never its console link');

  const u = { reservation: 'r', txHash: 'a'.repeat(64), agentId: 1968, done: [], sent: {}, startedAt: Date.now() };
  const loads = [];
  const refused = await createFlow({
    run: async () => { throw new WalletError('Agent 1968 is registered, but its wallet isn’t bound yet. …'); },
    loadMe: async (id) => loads.push(id), shownAgentId: () => 1968, unfinished: () => u,
  });
  assert.deepEqual(refused, { focus: 'finish', line: 'Agent 1968 is registered, but its wallet isn’t bound yet. …', error: null });
  assert.deepEqual(loads, [1968], 'the half-made agent is shown');

  let cleared = false;
  const gone = await createFlow({
    run: async () => { throw Object.assign(new Error('The chain rejected the register transaction.'), { code: 'rejected' }); },
    loadMe: async () => {}, shownAgentId: () => null, unfinished: () => u, clearUnfinished: () => { cleared = true; },
  });
  assert.ok(cleared);
  assert.deepEqual(gone, { focus: 'create', line: 'Your account can’t be finished: the chain refused its registration. Press Set limit to start again.' });

  const demo = await createFlow({ run: async () => { throw new Error('boom'); }, loadMe: async () => {}, shownAgentId: () => null });
  assert.equal(demo.focus, 'create');
  assert.equal(demo.error.message, 'boom');
});

test('hand-ink: a hand writes on only when the co-signature arrives live; its mask stroke is the real pen path of its sigPath outline', async () => {
  const { centreline, writingMarkup, writesOn } = await import('./public/withheld/hand-ink.mjs');
  assert.equal(writesOn({ live: true }), true);
  assert.equal(writesOn({ live: false }), false, 'a receipt loaded after the fact shows both hands drawn');
  assert.equal(writesOn({ live: true, reduced: true }), false, 'reduced motion: drawn at once');
  assert.equal(writesOn({ live: true, refused: true }), false, 'a refusal has no shop hand to write');
  const sigPath = new Function(`${fs.readFileSync(new URL('./public/slip/sig-path.js', import.meta.url), 'utf8')}; return sigPath;`)();
  const d = sigPath('19765d9f846944944123492a91b1625022a7682f082f59dc7bdba723a5ed4446', '34bae6e2b573033a46f9bfa8fef9f4e8d9061af186e306754e17767c089294c587e397ccc99e18403ae12bf1015fe4d5de290dd51c58a0959b11c016a8f5530b', { x: 2, ruleY: 100, width: 300, height: 80, nib: 1 });
  const pen = centreline(d);
  assert.equal(pen.length, d.split('Z').filter(Boolean).length + 1, 'one centre per pen step, plus the start');
  assert.ok(pen.every(([x, y, r]) => Number.isFinite(x) && Number.isFinite(y) && r > 0));
  assert.ok(pen.at(-1)[0] > pen[0][0], 'the pen travels left to right');
  const svg = writingMarkup(d, 'ink-1', { width: 300, height: 120 });
  assert.match(svg, /<mask id="ink-1"[^>]*>.*class="ink-pen" pathLength="1"/s);
  assert.ok(svg.includes(`<path d="${d}" mask="url(#ink-1)"/>`), 'the outline itself is untouched, only masked');
  assert.equal(writingMarkup('M0 0', 'x', { width: 1, height: 1 }), '<path d="M0 0"/>', 'no pen path: the plain outline');
});

test('agent console: a shop-stage refusal changes the waiting receipt in place, a paid run co-signs it, a stopped wait drops it', async () => {
  const { finishStep, dropOnStop } = await import('./public/withheld/receipt-state.mjs');
  assert.equal(finishStep({ outcome: 'accepted' }, true), 'cosign');
  assert.equal(finishStep({ outcome: 'accepted' }, false), 'build', 'the submitted event was missed and nothing was on screen');
  for (const stage of ['status', 'consent', 'limit', 'proof', undefined]) assert.equal(finishStep({ outcome: 'refused', stage }, true), 'refuse', `refused at ${stage} keeps the same receipt`);
  assert.equal(finishStep({ outcome: 'refused', stage: 'status' }, false), 'build');
  assert.equal(finishStep({ outcome: 'refused', stage: 'planner' }, false), 'clear', 'the planner refuses before anything is signed');
  assert.equal(finishStep({ outcome: 'error' }, true), 'clear');
  assert.equal(finishStep({ outcome: 'waiting' }, false), 'clear');
  assert.equal(dropOnStop(null), false);
  assert.equal(dropOnStop({ dataset: {} }), true, 'still waiting: dropped');
  assert.equal(dropOnStop({ dataset: { cosigned: 'true' } }), false);
  assert.equal(dropOnStop({ dataset: { refused: 'true' } }), false);
});

test('owner app: onboarding is the way in; no test identity or persona is offered on the page', () => {
  const html = fs.readFileSync(path.join(PUBLIC, 'owner.html'), 'utf8');
  for (const gone of [/name="persona"/, /21 or older/, /Born 2008/, /Be the owner/, /id="start"/, /demo-/]) assert.doesNotMatch(html, gone);
  const steps = [...html.matchAll(/<li data-step="(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(steps, ['connect', 'limit', 'shop']);
  for (const s of steps) assert.match(html, new RegExp(`class="ob-panel" data-panel="${s}"`));
  assert.match(html, /chromewebstore\.google\.com\/detail\/concordium-wallet\/mnnkpffndmickbiakofclnpoiajlegmg/);
});

test('shops: the product is Withheld, not one shop: shop pages carry no shop of their own, and an unknown shop says it is not open', () => {
  const shop = fs.readFileSync(path.join(PUBLIC, 'shop.html'), 'utf8');
  assert.doesNotMatch(shop, /[Ww]ine/);
  for (const f of ['index.html', 'owner.html', 'observe.html', 'docs.html']) assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, f), 'utf8'), /<nav[^]*href="\/shop\/wine"[^]*<\/nav>/, f);
  const page = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/shop.mjs'), 'utf8');
  assert.match(page, /x\?\.status === 404[^]*show\(\$\('#closed'\), true\)/);
  const vercel = JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
  assert.equal(vercel.rewrites[0].source, '/shops'); // before /shops/:path*, the shops' API
});

test('spending limit gauge: a meter of what was used, and no used amount when the page does not have one', async () => {
  const html = fs.readFileSync(path.join(PUBLIC, 'owner.html'), 'utf8');
  assert.match(html, /class="gauge-icon"/);
  assert.match(html, /M5 17a7 7 0 1 1 14 0/);
  assert.match(html, /m12 17 3\.5-4\.5/);
  assert.doesNotMatch(html, /gauge-ink/);
  const css = fs.readFileSync(path.join(PUBLIC, 'withheld/pages.css'), 'utf8');
  assert.match(css, /animation: gauge-in 600ms var\(--ease-pen\) both/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.limit-dial \.gauge-fill \{ animation: none; \} \}/);
  assert.match(css, /\.limit-dial \{[^}]*width: 56px/);
  assert.match(css, /\.limit-dial svg \{[^}]*height: 33\.6px/);
  assert.doesNotMatch(css, /\.limit-dial\.section|\#limit-gauge/);
  assert.doesNotMatch(css, /gauge-read|gauge-cap/);
  const onboard = fs.readFileSync(path.join(PUBLIC, 'withheld/onboard.css'), 'utf8');
  assert.match(onboard, /\.ob-dot svg\.gauge-icon \{ width: 34px;[^}]*stroke: var\(--ink\)/);
  assert.match(onboard, /\.ob-rail li\[data-state=done\] \.ob-dot svg\.gauge-icon \{ stroke: var\(--paper\); \}/);
  assert.doesNotMatch(onboard, /rgb\(255 255 255 \/ 0\.35\)/);
  assert.doesNotMatch(onboard, /\.gauge-ink \{ fill: currentColor/);
  assert.doesNotMatch(html, /id="limit-gauge"/);
  const ownerJs = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/owner.mjs'), 'utf8');
  assert.doesNotMatch(ownerJs, /a payment, \$\{limit\.perDayCcd\}|limit-words|limit-gauge/);
  const buy = fs.readFileSync(path.join(PUBLIC, 'withheld/pages/purchase.mjs'), 'utf8');
  assert.doesNotMatch(buy, /Up to \$\{v\.limit\.perPaymentCcd\}|a payment, \$\{v\.limit\.perDayCcd\}/);

  class El {
    constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.className = ''; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    append(...xs) { this.children.push(...xs); }
    addEventListener() {}
    querySelector(sel) {
      const walk = (node) => {
        if (!node || typeof node !== 'object') return null;
        if (sel === '[role="meter"]' && node.attrs?.role === 'meter') return node;
        for (const child of node.children ?? []) {
          const hit = walk(child);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
  }
  const prevDoc = globalThis.document;
  const prevNode = globalThis.Node;
  globalThis.Node = El;
  globalThis.document = {
    createElement: (tag) => new El(tag),
    createElementNS: (ns, tag) => Object.assign(new El(tag), { ns }),
  };
  try {
    const { gaugeModel, limitGauge, limitGaugeFromReason, noteSpend, spendState, spentTodayFromActivity } = await import('./public/withheld/gauge.mjs');
    const used = gaugeModel({ used: 3_000_000n, limit: '10', symbol: 'CCD' });
    assert.equal(used.text, '3 / 10');
    assert.equal(used.label, '3 / 10 CCD');
    assert.equal(used.now, 3);
    assert.equal(used.max, 10);
    assert.equal(used.fraction, 0.3);
    const open = gaugeModel({ limit: '10', symbol: 'CCD' });
    assert.equal(open.known, false);
    assert.equal(open.text, '');
    assert.equal(open.label, '10 CCD');
    assert.equal(open.now, null);
    const token = gaugeModel({ used: '4', limit: '12.5', symbol: 'EUDemo' });
    assert.equal(token.text, '4 / 12.5');
    assert.equal(token.label, '4 / 12.5 EUDemo');
    assert.doesNotMatch(token.text, /CCD/);
    assert.doesNotMatch(token.label, /CCD/);

    const node = limitGauge({ used: '3', limit: '10', cap: '10', symbol: 'CCD' });
    assert.equal(node.attrs.role, 'meter');
    assert.equal(node.attrs['aria-label'], '3 / 10 CCD');
    assert.equal(node.attrs['aria-valuenow'], '3');
    assert.equal(node.attrs['aria-valuemin'], '0');
    assert.equal(node.attrs['aria-valuemax'], '10');
    assert.equal(node.attrs['data-known'], 'true');
    const svg = node.children.find((c) => c.tag === 'svg');
    assert.equal(svg.ns, 'http://www.w3.org/2000/svg');
    const fill = svg.children.find((c) => c.className === 'gauge-fill');
    assert.equal(svg.children.some((c) => c.className === 'gauge-track'), true);
    assert.equal(svg.children.some((c) => c.className === 'gauge-needle'), true);
    assert.match(fill.attrs.style, /--rest:70/);
    assert.match(fill.attrs.d, /M5 17a7 7 0 1 1 14 0/);
    const num = node.children.find((c) => c.className === 'limit-num');
    assert.equal(num.children.join(''), '3 / 10');
    assert.equal(node.children.some((c) => typeof c === 'object' && /a payment|used/.test(JSON.stringify(c.attrs ?? {}))), false);
    const unknown = limitGauge({ limit: '10', symbol: 'CCD' });
    assert.equal(unknown.attrs['aria-label'], '10 CCD');
    assert.equal(unknown.attrs['aria-valuenow'], undefined);
    assert.equal(unknown.attrs['data-known'], 'false');
    assert.equal(unknown.children.some((c) => c.className === 'limit-num'), false);
    assert.equal(unknown.children.find((c) => c.tag === 'svg').children.some((c) => c.className === 'gauge-fill'), false);

    const fromReason = limitGaugeFromReason('18 CCD; 18 of 60 CCD paid today; 25 CCD a payment');
    assert.equal(fromReason.attrs['aria-label'], '18 / 60 CCD');
    assert.match(fromReason.className, /check/);
    assert.equal(limitGaugeFromReason('25 CCD a payment'), null);

    const now = Date.parse('2026-12-09T15:00:00Z');
    const pay = (amount, at, id = amount) => ({ id, kind: 'payment', amountCcd: amount, at });
    assert.equal(spentTodayFromActivity([pay('3', '2026-12-09T12:00:00Z')], { now }), 3_000_000n);
    assert.equal(spentTodayFromActivity([pay('3', '2026-12-08T12:00:00Z')], { now }), 0n);
    assert.equal(spentTodayFromActivity(null), null);
    const packed = Array.from({ length: 50 }, (_, i) => pay('1', '2026-12-09T12:00:00Z', `p${i}`));
    assert.equal(spentTodayFromActivity(packed, { now }), null);
    const state = spendState();
    noteSpend(state, [pay('3', '2026-12-09T12:00:00Z', 'a')], { full: true, now });
    noteSpend(state, [pay('3', '2026-12-09T12:00:00Z', 'a'), pay('2', '2026-12-09T13:00:00Z', 'b')], { full: false, now });
    assert.equal(state.micro, 5_000_000n);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevNode === undefined) delete globalThis.Node;
    else globalThis.Node = prevNode;
  }
});

test('shop art: each wine colour has its engraving, and its label box sits inside the image', async () => {
  const { bottleSrc, labelLines } = await import('./public/withheld/bottle.mjs');
  for (const c of ['red', 'white', 'rosé', 'sparkling']) assert.ok(fs.existsSync(path.join(PUBLIC, bottleSrc(c))), c);
  assert.deepEqual(labelLines('Ridge Line Red 2019'), ['Ridge Line', 'Red 2019']);
});

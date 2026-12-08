// Frames of Moment 3 (stop lending, lend again) on the real owner page, with the API stubbed in the browser: no chain
// writes. The stub's consent write finishes, the page reads the registry back, and the lend card animates; animations
// are paused at 0, 160 and 320 ms. INTERNAL harness.
//   node app/judge/scripts/stop-lending-frames.mjs <outDir>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const out = process.argv[2] ?? '/tmp/stop-lending';
fs.mkdirSync(out, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_CORE);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const file = path.join(PUBLIC, p === '/owner' ? '/owner.html' : decodeURIComponent(p));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });

const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const ndjson = (...lines) => ({ status: 200, contentType: 'application/x-ndjson', body: lines.map((l) => JSON.stringify(l)).join('\n') + '\n' });
const report = {};
const LATE_MS = Number(process.env.LATE_MS ?? 300);

for (const [w, h] of [[1440, 900], [390, 844]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  let lent = true;
  let written = false;
  let reads = 0;
  await context.addInitScript(() => {
    sessionStorage.setItem('withheld.session', JSON.stringify({ token: 't', owner: { account: '3abc', kind: 'demo' } }));
    sessionStorage.setItem('withheld.agent', '1926');
  });
  await page.route(/\/api\/v1/, async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (p === '/api/v1') return route.fulfill(json({ shops: [{ key: 'wine', name: 'Demo wine shop', asks: '21 or older' }] }));
    if (p === '/api/v1/owners/me') return route.fulfill(json({ owner: { kind: 'demo', account: '3abcdefghijklmnopqrstuvwxyz', personaLabel: 'Born 1990' }, balanceCcd: 100, agents: [{ agentId: 1926, name: 'Agent 1926', status: 'Active' }] }));
    if (p === '/api/v1/agents/1926') {
      // After a write, every read after the first answers late: a second render must not restart the strike.
      if (written) { reads += 1; if (reads > 1) await new Promise((r) => setTimeout(r, LATE_MS)); }
      return route.fulfill(json({ agentId: 1926, name: 'Agent 1926', status: 'Active', badge: 'JyP9WR6TY4CNQCwStYRCt', wallet: '3wallet0000000000000000000000', walletBalanceCcd: 50, walletPublicKey: 'ab'.repeat(32), limit: { perPaymentCcd: 20, perDayCcd: 100 }, consent: { wine: lent } }));
    }
    if (p === '/api/v1/agents/1926/consent') { lent = JSON.parse(route.request().postData()).lend; written = true; return route.fulfill(ndjson({ event: 'step', id: 'write', status: 'done', label: 'Written to the Agent Registry', tx: 'a'.repeat(64) }, { event: 'done', result: { tx: 'a'.repeat(64) } })); }
    if (p === '/api/v1/agents/1926/activity') return route.fulfill(json({ items: [], readAt: new Date().toISOString() }));
    if (p === '/api/v1/agents/1926/receipts') return route.fulfill(json({ receipts: [] }));
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"line":"stub: not found"}' });
  });
  page.on('pageerror', (e) => console.log('page error', e.message));
  page.on('requestfailed', (r) => console.log('request failed', r.url()));
  await page.goto(`${base}/owner`);
  await page.waitForSelector('.lend[data-lent=true] .btn', { timeout: 5000 }).catch(async (e) => {
    console.log(await page.evaluate(() => ({ body: document.body.className, lend: document.querySelector('#lend-controls')?.innerHTML.slice(0, 300), h: document.querySelector('#agent-h')?.textContent, err: document.querySelector('[role=alert]')?.textContent })));
    throw e;
  });
  report[`first-load-${w}`] = await page.evaluate(() => ({ change: document.querySelector('.lend').dataset.change ?? null, animations: document.getAnimations().filter((a) => a.animationName?.match(/strike|lift|fact/)).length }));
  const frames = async (tag, want) => {
    // The card renders only after the write was read back; pause every animation the moment it appears.
    await page.waitForFunction((want) => document.querySelector(`.lend[data-change=${want}]`), want, { timeout: 5000 }).catch(async (e) => { console.log(await page.evaluate(() => ({ lend: document.querySelector('#lend-controls').innerHTML.slice(0, 200), err: document.querySelector('[role=alert]')?.textContent, steps: document.querySelector('#write-steps').textContent }))); throw e; });
    const names = await page.evaluate(() => document.getAnimations().map((a) => a.animationName));
    report[`${tag}-${w}-animations`] = names;
    for (const t of [0, 160, 320]) {
      await page.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, t);
      await page.waitForTimeout(60);
      await page.locator('section.lends').screenshot({ path: path.join(out, `${tag}-${String(t).padStart(3, '0')}-${w}.png`) });
    }
    await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
  };
  await page.click('.lend .btn');
  await frames('stop-lending', 'stopped');
  report[`stopped-${w}`] = await page.evaluate(() => ({ struck: document.querySelector('.lend .fact s')?.textContent, shadow: getComputedStyle(document.querySelector('.lend')).boxShadow, btn: document.querySelector('.lend .btn').textContent, btnLines: Math.round(document.querySelector('.lend .btn').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('.lend .btn')).lineHeight)) }));
  await page.waitForTimeout(1200); // the kept card expires
  await page.click('.lend .btn');
  await frames('lend-again', 'lent');
  report[`lent-again-${w}`] = await page.evaluate(() => ({ struck: document.querySelector('.lend .fact s')?.textContent ?? null, strikeScale: getComputedStyle(document.querySelector('.lend .strike, .lend .fact'), '::after').transform, shadow: getComputedStyle(document.querySelector('.lend')).boxShadow }));
  // Real time, nothing paused: stop again with the later read late, and the strike must only ever draw forward.
  await page.waitForTimeout(1200);
  written = false; reads = 0;
  await page.evaluate(() => {
    window.__x = [];
    const t0 = performance.now();
    const f = () => { const a = document.querySelector('.lend .strike'); if (a) window.__x.push(Number(getComputedStyle(a, '::after').transform.split('(')[1]?.split(',')[0] ?? 1)); if (performance.now() - t0 < 2200) requestAnimationFrame(f); };
    f();
  });
  await page.click('.lend .btn');
  await page.waitForSelector('.lend[data-change=stopped]');
  // A second render mid-strike (the agent picker re-reads the agent, late): the kept node must stay and never restart.
  await page.waitForTimeout(40);
  await page.evaluate(() => { window.__lend = document.querySelector('.lend'); document.querySelector('#agent-pick').dispatchEvent(new Event('change')); });
  await page.waitForTimeout(2300);
  report[`second-render-${w}`] = { sameNode: await page.evaluate(() => document.querySelector('.lend') === window.__lend) };
  const xs = await page.evaluate(() => window.__x);
  const drops = xs.filter((x, n) => n && x < xs[n - 1] - 1e-6).length;
  report[`strike-${w}`] = { samples: xs.length, final: xs.at(-1), drops };
  if (!xs.length || drops || !report[`second-render-${w}`].sameNode || xs.at(-1) !== 1) { console.log(JSON.stringify(report, null, 1)); throw new Error(`strike restarted or did not finish (${LATE_MS} ms late read)`); }
  await context.close();
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
server.close();

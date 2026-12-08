// Frames of Moment 2 (the redacted card) on the real owner page and agent console, with the API stubbed in the browser:
// no chain writes. Demo and wallet heads, 1440 / 390 / 375. INTERNAL harness.
//   node app/judge/scripts/ask-card-frames.mjs <outDir>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const out = process.argv[2] ?? '/tmp/ask-card';
fs.mkdirSync(out, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? '/private/tmp/withheld-pw/node_modules/playwright-core/index.mjs');
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const file = path.join(PUBLIC, p === '/owner' ? '/owner.html' : p === '/agent' ? '/agent.html' : decodeURIComponent(p));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const ndjson = (...lines) => ({ status: 200, contentType: 'application/x-ndjson', body: lines.map((l) => JSON.stringify(l)).join('\n') + '\n' });
const request = { id: 'req1', token: 'tk', shopName: 'Demo wine shop', asks: process.env.ASKS ?? '21 or older', question: `Are you ${process.env.ASKS ?? '21 or older'}?`, createdAt: new Date().toISOString() };
const report = {};

async function open(kind, wallet, w, h) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await context.addInitScript(([wallet, request, kind]) => {
    sessionStorage.setItem('withheld.session', JSON.stringify({ token: 't', owner: { account: '3abc', kind: wallet ? 'wallet' : 'demo' } }));
    sessionStorage.setItem('withheld.agent', '1926');
    if (kind === 'owner') sessionStorage.setItem('withheld.carry', JSON.stringify({ 1926: { pending: { request } } }));
  }, [wallet, request, kind]);
  await page.route(/\/api\/v1/, (route) => {
    const p = new URL(route.request().url()).pathname;
    const agent = { agentId: 1926, name: 'Agent 1926', status: 'Active', badge: 'JyP9XeEWhYjc92bBNKjMS', wallet: '3wallet0000000000000000000000', walletBalanceCcd: 50, walletPublicKey: 'ab'.repeat(32), limit: { perPaymentCcd: 20, perDayCcd: 100 }, consent: { wine: false } };
    if (p === '/api/v1') return route.fulfill(json({ shops: [{ key: 'wine', name: 'Demo wine shop', asks: request.asks }] }));
    if (p === '/api/v1/owners/me') return route.fulfill(json({ owner: { kind: wallet ? 'wallet' : 'demo', account: '3abcdefghijklmnopqrstuvwxyz', personaLabel: 'Born 1990' }, balanceCcd: 100, agents: [agent] }));
    if (p === '/api/v1/agents/1926') return route.fulfill(json(agent));
    if (p === '/api/v1/agents/1926/activity') return route.fulfill(json({ items: [], readAt: new Date().toISOString() }));
    if (p === '/api/v1/agents/1926/receipts') return route.fulfill(json({ receipts: [] }));
    if (p === '/api/v1/agents/1926/run') return route.fulfill(ndjson({ event: 'done', result: { outcome: 'waiting', line: request.question, request } }));
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"line":"stub: not found"}' });
  });
  page.on('pageerror', (e) => console.log('page error', e.message));
  return { context, page };
}

const audit = (page, sel) => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  const sizes = new Set([...root.querySelectorAll('*')].filter((e) => e.childNodes && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && getComputedStyle(e).position !== 'absolute').map((e) => getComputedStyle(e).fontSize));
  const card = document.querySelector('.fact-card')?.getBoundingClientRect();
  const dts = [...document.querySelectorAll('.fact-row')].map((r) => `${r.querySelector('dt').textContent}, ${r.querySelector('dd').textContent}`);
  return { sizes: [...sizes], overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, card: card && { w: Math.round(card.width), h: Math.round(card.height), ratio: +(card.width / card.height).toFixed(3) }, dts };
}, sel);

for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390'], [375, 667, '375']]) {
  for (const wallet of [false, true]) {
    if (wallet && tag === '1440') continue;
    const { context, page } = await open('owner', wallet, w, h);
    await page.goto(`${base}/owner`);
    await page.waitForSelector('.ask-card .fact-card', { timeout: 5000 });
    await page.waitForTimeout(400);
    report[`owner-${wallet ? 'wallet-' : ''}${tag}`] = await audit(page, '#requests');
    await page.locator('#requests').screenshot({ path: path.join(out, `owner-ask-card${wallet ? '-wallet' : ''}-${tag}.png`) });
    if (tag === '375' && !wallet) await page.screenshot({ path: path.join(out, 'owner-ask-card-375x667-viewport.png') });
    await context.close();
  }
}
for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
  const { context, page } = await open('agent', false, w, h);
  await page.goto(`${base}/agent`);
  await page.fill('#instruction', 'buy a red under 20 CCD');
  await page.click('#run');
  await page.waitForSelector('#ask:not([hidden]) .fact-card', { timeout: 5000 });
  await page.waitForTimeout(400);
  report[`agent-${tag}`] = await audit(page, '#ask');
  await page.locator('#ask').screenshot({ path: path.join(out, `agent-ask-card-${tag}.png`) });
  await context.close();
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
server.close();

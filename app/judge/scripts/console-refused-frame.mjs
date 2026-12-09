// The agent console's receipt refused in place, after the owner stopped lending: the agent signs, the shop is "Checking
// before it signs.", then the same receipt refuses. A local server stands in for the API (no chain, no shop); the page,
// the receipt and the hands are the real ones, with Agent 1799's recorded keys. INTERNAL harness.
//   PLAYWRIGHT_CORE=<playwright-core/index.mjs> node app/judge/scripts/console-refused-frame.mjs <outDir>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const out = process.argv[2] ?? '/tmp/console-refused';
fs.mkdirSync(out, { recursive: true });
if (!process.env.PLAYWRIGHT_CORE) throw new Error('set PLAYWRIGHT_CORE to the path of playwright-core/index.mjs');
const { chromium } = await import(process.env.PLAYWRIGHT_CORE);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const LINE = 'Owner stopped lending ‘21 or older’ to this shop.';
const agentKey = '20e828d2577cd273fc7d5c4fbae689121722f1cd3c5e65ca1bade933e65b148c';
const paymentSigHex = 'f9b1eb19885123b97168b77a0e2342582878d41e51042cf0f1067339315f1ec19b018751c0466031332c2e71ded96d7f92394ac93255d338d1380b79304c4401';
const json = (res, body) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/api/v1') return json(res, { shops: [{ key: 'wine', name: 'Demo wine shop', asks: '21 or older' }] });
  if (p === '/api/v1/owners/me') return json(res, { owner: { kind: 'demo', account: '3abcdefghijklmnopqrstuvwxyz', personaLabel: 'Born 1990' }, balanceCcd: 100, agents: [{ agentId: 1799, name: 'Agent 1799', status: 'Active' }] });
  if (p === '/api/v1/agents/1799') return json(res, { agentId: 1799, name: 'Agent 1799', status: 'Active', badge: 'JyP9U26JEmrW2MmEkefbm', wallet: '3w', walletBalanceCcd: 50, walletPublicKey: agentKey, limit: { perPaymentCcd: 20, perDayCcd: 100 }, consent: { wine: false } });
  if (p === '/api/v1/agents/1799/run') {
    res.writeHead(200, { 'content-type': 'application/x-ndjson' });
    const send = (e) => res.write(`${JSON.stringify(e)}\n`);
    const lines = [{ name: 'Ridge Line Red 2019', qty: 1, priceCcd: '18', subtotalCcd: '18' }];
    send({ event: 'checkout', amountCcd: '18', lines, proofNeeded: false, asks: '21 or older' });
    send({ event: 'signed', agentPublicKey: agentKey, paymentSigHex, amountCcd: '18', shopName: 'Demo wine shop', slipLine: '21 or older. Nothing else shared.' });
    await new Promise((r) => setTimeout(r, 1500));
    send({ event: 'done', result: { outcome: 'refused', line: LINE, checks: [], amountCcd: '18', stage: 'shop', agentName: 'Agent 1799' } });
    return res.end();
  }
  const file = path.join(PUBLIC, p === '/agent' ? '/observe.html' : decodeURIComponent(p));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('{}');
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(() => {
    sessionStorage.setItem('withheld.session', JSON.stringify({ token: 't', owner: { account: '3abc', kind: 'demo' } }));
    sessionStorage.setItem('withheld.agent', '1799');
  });
  const page = await context.newPage();
  await page.goto(`${base}/agent?agent=1799`);
  await page.fill('#instruction', 'buy a red under 20 CCD');
  await page.click('#run');
  await page.waitForSelector('.receipt-pending svg.hand path');
  const waiting = await page.locator('.receipt').evaluate((el) => Math.round(el.getBoundingClientRect().height));
  await page.waitForSelector('.receipt-refused .refusal', { timeout: 6000 });
  await page.waitForTimeout(900);
  const refused = await page.locator('.receipt').evaluate((el) => ({ h: Math.round(el.getBoundingClientRect().height), text: el.textContent, same: el.dataset.refused }));
  if (/paid|0{6}/.test(refused.text)) throw new Error('the refused receipt says paid');
  console.log(w, { waiting, refused: refused.h, refusedFlag: refused.same });
  await page.locator('#result').screenshot({ path: path.join(out, `stop-lending-refused-${w}.png`) });
  await context.close();
}
await browser.close();
server.close();

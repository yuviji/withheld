// Frames of the onboarding, the shop directory and the storefronts at 1440 and 390, against a running dev server
// (BASE, default http://127.0.0.1:4430). Read-only: the owner's later steps stub /api/v1/owners/me and the agent, so
// no account or agent is created. "preview-*" frames also stub a second shop (rail) to show the multi-shop layout;
// rail is not live until it has a funded sponsor (lib/product/shops.mjs).
//   PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node scripts/onboarding-frames.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
const BASE = process.env.BASE ?? 'http://127.0.0.1:4430';
const out = path.resolve(process.argv[2] ?? '/tmp/withheld-onboarding-frames');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const json = (body, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
const AGENT_KEY = 'bf72f24e1181e6e02b3db7c097b5e41b77c7550e748a9613e342335940cb72dd';
const agent = { agentId: 2031, name: 'Agent 2031', status: 'Active', badge: 'JyP9WR6TY4CNQCwStYRCt', wallet: '3wallet0000000000000000000000', walletBalanceCcd: 50, walletPublicKey: AGENT_KEY, limit: { perPaymentCcd: 25, perDayCcd: 60 }, consent: { wine: true } };
const RAIL = { key: 'rail', name: 'Rail pass', asks: 'lives in the EU/EEA', sponsor: '3rail00000000000000000000000000000000000000000', network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27', currency: 'CCD', proof: 'once per agent' };
const RAIL_CATALOG = [{ sku: 'pass-3day', name: '3-day EU/EEA rail pass', kind: 'pass', priceCcd: '15' }, { sku: 'pass-7day', name: '7-day EU/EEA rail pass', kind: 'pass', priceCcd: '28' }];
const errors = [];

async function shot(name, url, { w, h, owner = null, step = null, rail = false, ready = 'main', wait = 900, before = null } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  if (owner) {
    await context.addInitScript(([step, id]) => {
      sessionStorage.setItem('withheld.session', JSON.stringify({ token: 't', owner: { account: '3abc', kind: 'wallet' } }));
      if (step) sessionStorage.setItem('withheld.onboard', step);
      if (step?.startsWith('shop:')) sessionStorage.setItem('withheld.agent', String(id));
    }, [step, agent.agentId]);
  }
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.route(/\/(api\/v1|shops\/)/, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (owner && p === '/api/v1/owners/me') return route.fulfill(json({ owner: { kind: 'wallet', account: '4Vz7Lw2mQe8NnXq3aB9cD5fG6hJ1kL0pR2sT3uV4wX5yZ6aB7c' }, balanceCcd: 1000, agents: owner === 'agent' ? [agent] : [] }));
    if (owner && p === `/api/v1/agents/${agent.agentId}`) return route.fulfill(json(agent));
    if (owner && p.startsWith(`/api/v1/agents/${agent.agentId}/`)) return route.fulfill(json({ items: [], readAt: new Date().toISOString(), receipts: [] }));
    if (rail && p === '/shops/rail') return route.fulfill(json(RAIL));
    if (rail && p === '/shops/rail/catalog') return route.fulfill(json({ items: RAIL_CATALOG }));
    if (rail && p === '/api/v1') {
      const real = await (await route.fetch()).json();
      return route.fulfill(json({ ...real, shops: [...real.shops, RAIL] }));
    }
    return route.continue();
  });
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForSelector(ready, { state: 'visible', timeout: 15000 });
  if (before) await before(page);
  await page.waitForTimeout(wait);
  const file = path.join(out, `${name}-${w}.png`);
  await page.screenshot({ path: file, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) errors.push(`${name}-${w}: horizontal overflow ${overflow}px`);
  await context.close();
  return file;
}

const frames = [
  ['home', '/', { ready: '#recorded-receipt .receipt', wait: 2600 }],
  ['owner-1-connect', '/owner', { ready: '#ob-install:not([hidden])', wait: 800 }],
  ['owner-2-agent', '/owner', { owner: 'none', step: 'agent', ready: '[data-panel=agent].on' }],
  ['owner-3-limit', '/owner', { owner: 'none', step: 'limit', ready: '[data-panel=limit].on', before: (p) => p.click('.ob-step[data-for=ob-pp][data-by="5"]') }],
  ['owner-4-shop', '/owner', { owner: 'agent', step: `shop:${agent.agentId}`, ready: '#ob-shops .shop-card', wait: 1500 }],
  ['shops', '/shops', { ready: '#shops .shop-card' }],
  ['shop-wine', '/shop/wine', { ready: '#feature-art .engraved.in', wait: 1000 }],
  ['shop-wine-white', '/shop/wine?sku=white-terrace', { ready: '#feature-art .engraved.in', wait: 1000 }],
  ['shop-broker-not-open', '/shop/broker', { ready: '#closed:not([hidden])' }],
  ['preview-shops-with-rail', '/shops', { rail: true, ready: '#shops .shop-card[data-shop=rail]' }],
  ['preview-shop-rail', '/shop/rail', { rail: true, ready: '#feature-art .engraved.in', wait: 1000 }],
];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  for (const [name, url, opts] of frames) console.log(await shot(name, url, { w, h, ...opts }));
}
await browser.close();
console.log(errors.length ? `PROBLEMS\n${errors.join('\n')}` : 'no page errors, no horizontal overflow');

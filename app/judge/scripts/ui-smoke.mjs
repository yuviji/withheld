// Drives the Withheld pages in headless Chrome against a running dev server, on Concordium testnet: a new 21+ demo
// owner, an agent, "buy a red under 20 CCD", the owner's one-tap approval, the accepted receipt; the owner's activity,
// stop/restore lending and revoke (SMOKE_FULL=1); then a born-2008 owner refused. It spends real test accounts.
//   node app/judge/dev-server.mjs &
//   [SMOKE_FULL=1] [SMOKE_ONLY=born2008] node app/judge/scripts/ui-smoke.mjs [baseUrl=http://127.0.0.1:4430] [outDir=/tmp/withheld-ui]
// Screenshots and smoke.json (public values only: addresses, tx hashes, lines) go to outDir, never the repo.
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4430').replace(/\/$/, '');
const OUT = process.argv[3] ?? '/tmp/withheld-ui';
const FULL = process.env.SMOKE_FULL === '1';
const ONLY = process.env.SMOKE_ONLY; // 'born2008': only the refused owner, e.g. to retry it
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? '/workspace/projects/trusted-agents-review/harness/node_modules/playwright-core/index.mjs');
fs.mkdirSync(OUT, { recursive: true });

const t0 = Date.now();
const record = { base: BASE, startedAt: new Date(t0).toISOString(), steps: [] };
const log = (label, data = {}) => {
  const entry = { t: Number(((Date.now() - t0) / 1000).toFixed(1)), label, ...data };
  record.steps.push(entry);
  console.log(`[${entry.t}s] ${label}${Object.keys(data).length ? ` ${JSON.stringify(data)}` : ''}`);
};
let failed = false;
const expect = (ok, what) => {
  log(`${ok ? 'PASS' : 'FAIL'} ${what}`);
  if (!ok) failed = true;
};

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
page.on('pageerror', (e) => log('page error', { message: e.message }));
page.on('console', (m) => m.type() === 'error' && log('console error', { text: m.text() }));
page.on('dialog', (d) => d.dismiss());

const shot = async (name) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
  log('screenshot', { file: path.join(OUT, `${name}.png`) });
};
// Waits until `selector` (or one of a comma list) is visible, failing early with the page's own error line.
async function until(selector, timeout = 240_000) {
  const handle = await page.waitForFunction((sel) => {
    const visible = (el) => el && !el.closest('[hidden]') && el.offsetParent !== null;
    if (sel.split(',').some((one) => visible(document.querySelector(one.trim())))) return 'ok';
    const err = document.querySelector('#error')?.textContent.trim();
    return err ? `error: ${err}` : false;
  }, selector, { timeout, polling: 250 });
  const v = await handle.jsonValue();
  if (v !== 'ok') throw new Error(`waiting for ${selector}: ${v}`);
}
const txIn = (selector) => page.$$eval(`${selector} [data-tx]`, (els) => [...new Set(els.map((e) => e.dataset.tx))]);
const text = (selector) => page.$eval(selector, (e) => e.textContent.trim());

async function newOwner(persona) {
  await page.goto(`${BASE}/owner`);
  await until('#sign-out, #demo-create');
  if (await page.isVisible('#sign-out')) await page.click('#sign-out');
  await until('#demo-create');
  await page.check(`input[name=persona][value=${persona}]`);
  await page.click('#demo-create');
  await until('#owner');
  const owner = { persona, account: await text('#owner-account'), label: await text('#owner-label'), txs: await txIn('#demo-steps') };
  log('owner', owner);
  return owner;
}

async function newAgent(name) {
  await until('#create-agent');
  await page.click('#create-agent');
  await page.waitForFunction(() => document.querySelector('#create-steps li[data-status="done"]:last-child') && document.activeElement?.id === 'open-console'
    || document.querySelector('#error')?.textContent.trim(), null, { timeout: 300_000 });
  const err = (await text('#error')) || null;
  if (err) throw new Error(`agent creation: ${err}`);
  await page.waitForFunction(() => document.querySelector('#agent-status')?.textContent.trim(), null, { timeout: 60_000 });
  const agent = { name: await text('#agent-h'), status: await text('#agent-status'), badge: await text('#agent-badge'), wallet: await text('#agent-wallet'), txs: await txIn('#create-steps') };
  log('agent', agent);
  await shot(`${name}-agent-created`);
  return agent;
}

async function runAndApprove(name, instruction) {
  await page.click('#open-console');
  await until('#instruction');
  await page.fill('#instruction', instruction);
  await page.click('#run');
  await until('#ask, #result');
  if (await page.isVisible('#ask')) {
    log('needs owner', { question: await text('#ask-question') });
    await shot(`${name}-needs-owner`);
    await page.click('#approve');
    await until('#result');
  }
  const result = {
    outcome: await page.$eval('#result', (e) => e.dataset.outcome), heading: await text('#result-h'), line: await text('#result-line'),
    txs: await txIn('#result-tx'), log: await page.$$eval('#run-log li', (els) => els.map((e) => e.textContent.trim())),
  };
  log('result', result);
  await shot(`${name}-result`);
  return result;
}

try {
  if (ONLY !== 'born2008') {
  for (const [name, route, ready] of [['landing', '/', '#status:not(:empty)'], ['judge', '/judge', '#slip[data-drawn]'], ['shop', '/shop/wine', '#catalog li'], ['docs', '/docs', '#status']]) {
    await page.goto(`${BASE}${route}`);
    await page.waitForSelector(ready, { timeout: 30_000 });
    await shot(name);
  }

  // 1. 21 or older: accepted.
  const adult = await newOwner('adult');
  await shot('adult-owner-created');
  const agent = await newAgent('adult');
  const paid = await runAndApprove('adult', 'buy a red under 20 CCD');
  expect(paid.outcome === 'accepted' && paid.txs.length === 1, 'adult: accepted, with the payment’s transaction');
  record.adult = { owner: adult, agent, paid };
  if (await page.isVisible('#result-receipt')) {
    await page.click('#result-receipt');
    await until('#receipt');
    record.adult.receipt = { url: page.url(), tx: await txIn('#r-tx'), fee: await text('#r-fee') };
    log('receipt', record.adult.receipt);
    expect(record.adult.receipt.tx[0] === paid.txs[0], 'receipt page shows the same transaction');
    await shot('adult-receipt');
  }

  // The shop's checkout for this agent (proof already granted now).
  await page.goto(`${BASE}/shop/wine/checkout?sku=red-ridge`);
  await until('#checkout-ask');
  await page.click('#checkout-ask');
  await until('#bill');
  record.adult.bill = { amount: await text('#bill-amount'), payTo: await text('#bill-payto'), proof: await text('#bill-proof') };
  log('checkout 402', record.adult.bill);
  await shot('shop-checkout-402');

  await page.goto(`${BASE}/owner`);
  await page.waitForSelector('#activity li', { timeout: 60_000 });
  await shot('adult-owner-activity');

  if (FULL) {
    const write = async (button) => {
      await page.$eval('#write-steps', (el) => el.replaceChildren());
      await page.click(button);
      await page.waitForFunction(() => document.querySelector('#write-steps li[data-status="done"]') || document.querySelector('#error')?.textContent.trim(), null, { timeout: 120_000 });
      const err = (await text('#error')) || null;
      if (err) throw new Error(`${button}: ${err}`);
      return txIn('#write-steps');
    };
    record.adult.stopLending = await write('#lend-controls button[data-lend="false"]');
    log('stopped lending', { txs: record.adult.stopLending });
    const stopped = await runAndApprove('adult-stopped', 'buy a red under 20 CCD');
    expect(stopped.outcome === 'refused' && stopped.txs.length === 0, 'stopped lending: refused, nothing paid');
    await page.goto(`${BASE}/owner`);
    await page.waitForSelector('#lend-controls button[data-lend="true"]:not([disabled])', { timeout: 60_000 });
    record.adult.restoreLending = await write('#lend-controls button[data-lend="true"]');
    log('restored lending', { txs: record.adult.restoreLending });
    await page.click('#revoke');
    await shot('adult-revoke-confirm');
    record.adult.revoke = await write('#revoke-confirm');
    log('revoked', { txs: record.adult.revoke });
    await page.waitForFunction(() => document.querySelector('#agent-status')?.textContent === 'Revoked', null, { timeout: 60_000 });
    await shot('adult-revoked');
    const after = await runAndApprove('adult-revoked', 'buy a red under 20 CCD');
    expect(after.outcome === 'refused' && after.txs.length === 0, 'revoked: refused, nothing paid');
  }

  }

  // 2. Born 2008: refused at Concordium's verifier, nothing paid.
  const young = await newOwner('born2008');
  const youngAgent = await newAgent('born2008');
  const refused = await runAndApprove('born2008', 'buy a red under 20 CCD');
  expect(refused.outcome === 'refused' && refused.txs.length === 0, 'born 2008: refused, nothing paid');
  record.born2008 = { owner: young, agent: youngAgent, refused };
} catch (err) {
  failed = true;
  log('FAIL', { message: err.message });
  await shot('failure').catch(() => {});
} finally {
  record.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'smoke.json'), `${JSON.stringify(record, null, 1)}\n`);
  log(`transcript in ${path.join(OUT, 'smoke.json')}`);
  await browser.close();
  process.exitCode = failed ? 1 : 0;
}

// Drives the Withheld pages in headless Chrome against a running dev server, on Concordium testnet, and re-shoots the
// design's live screenshots on the way. Every click is a page button; every account, proof and payment is real.
//   1. A 21+ demo owner: agent, "buy a red under 20 CCD", proof in the console, accepted receipt; the 402; stop lending
//      (refused), lend again; the agent's own limit refusal, then "Try anyway" (the shop's limit refusal); revoke
//      (refused).
//   2. A born-2008 owner: the proof answered from the owner app's card, then the console carries on: refused.
//   3. SMOKE_WALLET=1: the wallet-owner path with a stand-in for Concordium Wallet for Web (window.concordium defined in
//      the page; it signs in Node with the key of the 21+ demo owner's own account, rebuilding each parameter from the
//      walletTx's json and schema as the wallet does). Sign-in proof, agent creation (register, attach stream, bind and
//      pin, each confirmed), a run with the wallet's proof, stop lending.
//   node app/judge/dev-server.mjs &
//   (SMOKE_FROM=wallet WALLET_CRED=<n> runs parts 3 and 2 only, e.g. after the dev server stopped mid-run)
//   [SMOKE_WALLET=1] [SHOTS=design/system/shots-live] node app/judge/scripts/ui-smoke.mjs [baseUrl] [outDir=/tmp/withheld-ui]
// smoke.json (public values only: addresses, tx hashes, lines) goes to outDir. Shots: <name>-1440 and -390 are full
// pages at 1440x900 and 390x844; <name>-WxH files already in SHOTS are viewport shots at that size.
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4430').replace(/\/$/, '');
const OUT = process.argv[3] ?? '/tmp/withheld-ui';
const SHOTS = process.env.SHOTS ?? null;
const WALLET = process.env.SMOKE_WALLET === '1';
// SMOKE_FROM=wallet skips part 1 (WALLET_CRED: the demo-adult credential index the stand-in wallet signs for).
const FROM = process.env.SMOKE_FROM ?? null;
const RED = 'buy a red under 20 CCD';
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

const CHROME = process.env.CHROME ?? (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
let page;
async function newPage(setup) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await context.newPage();
  p.on('pageerror', (e) => log('page error', { message: e.message }));
  p.on('console', (m) => m.type() === 'error' && !/status of 40[23]/.test(m.text()) && log('console error', { text: m.text() }));
  if (setup) await setup(p);
  return p;
}

// The design's shots: 1440 and 390 full pages, plus any other size this name already has in SHOTS.
async function shot(name, { sizes = ['1440', '390'] } = {}) {
  if (!SHOTS) return;
  const extra = fs.readdirSync(SHOTS).map((f) => new RegExp(`^${name}-(\\d+x\\d+)\\.png$`).exec(f)?.[1]).filter(Boolean);
  for (const size of [...sizes, ...extra]) {
    const [w, h] = size.includes('x') ? size.split('x').map(Number) : size === '390' ? [390, 844] : [1440, 900];
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(350);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(SHOTS, `${name}-${size}.png`), fullPage: !size.includes('x') });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  log('shot', { name });
}

// Waits until `selector` (or one of a comma list) is visible, failing early with the page's own error line.
async function until(selector, timeout = 240_000) {
  const handle = await page.waitForFunction((sel) => {
    const visible = (el) => el && !el.closest('[hidden]') && el.getClientRects().length > 0;
    if (sel.split(',').some((one) => visible(document.querySelector(one.trim())))) return 'ok';
    const err = document.querySelector('#error')?.textContent.trim();
    return err ? `error: ${err}` : false;
  }, selector, { timeout, polling: 250 });
  const v = await handle.jsonValue();
  if (v !== 'ok') throw new Error(`waiting for ${selector}: ${v}`);
}
const txIn = (selector) => page.$$eval(`${selector} [data-tx]`, (els) => [...new Set(els.map((e) => e.dataset.tx))]);
const text = (selector) => page.$eval(selector, (e) => e.textContent.trim());
const go = async (route) => {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('load').catch(() => {});
};

async function newOwner(persona, name) {
  // The test identities aren't offered on the page: owner.mjs opens one from ?owner=test-<persona> (internal only).
  await go('/owner?onboard=skip');
  await until('#sign-out, #wallet-connect');
  if (await page.isVisible('#sign-out')) {
    await page.click('#sign-out');
    await until('#wallet-connect');
  }
  await go(`/owner?owner=test-${persona}&onboard=skip`);
  await until('#owner-steps li');
  if (persona === 'adult') await shot(`owner-${name}-demo-stream`);
  await until('#owner');
  const owner = { persona, account: await page.$eval('#owner-account', (e) => e.title), txs: await txIn('#owner-txs') };
  log('owner', owner);
  return owner;
}

async function newAgent(name, { limits } = {}) {
  await until('#create-agent, #create-toggle');
  if (!(await page.isVisible('#create-agent'))) await page.click('#create-toggle');
  if (limits) {
    await page.fill('#c-pp', limits[0]);
    await page.fill('#c-pd', limits[1]);
  }
  await page.click('#create-agent');
  await until('#create-steps li');
  await shot(`owner-${name}-creating`);
  await page.waitForFunction(() => document.activeElement?.id === 'open-console' || document.querySelector('#error')?.textContent.trim(), null, { timeout: 300_000 });
  const err = await text('#error');
  if (err) throw new Error(`agent creation: ${err}`);
  const txs = await txIn('#create-steps');
  await page.waitForFunction(() => document.querySelector('#agent-status')?.textContent.trim(), null, { timeout: 60_000 });
  await page.waitForSelector('#activity li', { timeout: 60_000 });
  const agent = { name: await text('#agent-h'), status: await text('#agent-status'), badge: await text('#agent-badge'), wallet: await page.$eval('#agent-wallet', (e) => e.title), txs };
  log('agent', agent);
  return agent;
}

async function result() {
  await until('#result');
  return {
    outcome: await page.$eval('#result', (e) => e.dataset.outcome), heading: await text('#result-h'),
    txs: await txIn('#result'), checks: await page.$$eval('#result-checks tr', (rows) => rows.map((r) => `${r.dataset.id}:${r.dataset.ok}`)),
    log: await page.$$eval('#run-log li', (els) => els.map((e) => e.textContent.trim())),
    receipt: await page.$eval('#result-receipt', (a) => (a.hidden ? null : a.getAttribute('href'))),
  };
}

// In the console: type, send, and when the shop asks, prove it there. -> the result
async function run(name, instruction, { prove = true, shots = true } = {}) {
  await go('/agent');
  await until('#instruction');
  if (shots && name) await shot(`agent-${name}-empty`);
  await page.fill('#instruction', instruction);
  await page.click('#run');
  await until('#ask, #result');
  if (prove && await page.isVisible('#ask')) {
    log('needs owner', { question: await text('#ask-question') });
    if (shots) await shot(`agent-${name}-needs-owner`);
    await page.click('#approve');
    if (shots) await shot(`agent-${name}-proving`, { sizes: ['1440'] }).catch(() => {});
  }
  if (!prove && await page.isVisible('#ask')) return { outcome: 'waiting', question: await text('#ask-question') };
  return result();
}

async function ownerWrite(button) {
  await go('/owner');
  await until('#lend-controls .lend, #revoke');
  await page.$eval('#write-steps', (el) => el.replaceChildren());
  await page.click(button);
  await page.waitForFunction(() => document.querySelector('#write-steps li.done') || document.querySelector('#error')?.textContent.trim(), null, { timeout: 180_000 });
  const err = await text('#error');
  if (err) throw new Error(`${button}: ${err}`);
  return txIn('#write-steps');
}

// ---------- the stand-in wallet (SMOKE_WALLET=1) ----------
async function standInWallet(credIndex) {
  const sdk = await import('../../spike/sdk.mjs');
  const { proxyOk } = await import('../../spike/lib.mjs');
  const { globalOf, submitRaw, waitFinal } = await import('../lib/product/chain.mjs');
  const { loadIdentities } = await import('../lib/product/identities.mjs');
  const { demoProve } = await import('../lib/product/owners.mjs');
  const ids = loadIdentities();
  const global = await globalOf();
  const account = ids.owner.addressOf(credIndex, global);
  const signer = sdk.buildBasicAccountSigner(ids.owner.signingKey(credIndex));
  const stand = { identityRef: ids.owner, credIndex, credId: ids.owner.credIdOf(credIndex, global) };
  const sent = [];
  // What the page's wallet-owner.mjs handed sendTransaction, as plain values (the SDK objects can't cross over).
  async function send({ type, amountMicroCcd, contract, receiveName, maxEnergy, parameterJson, schemaB64, to }) {
    const { nonce } = await proxyOk(`/v0/accNonce/${account}`);
    const header = { sender: sdk.AccountAddress.fromBase58(account), nonce: sdk.SequenceNumber.create(nonce), expiry: sdk.TransactionExpiry.futureMinutes(10) };
    let transaction;
    if (type === 'transfer') {
      transaction = { type: sdk.AccountTransactionType.Transfer, header, payload: { amount: sdk.CcdAmount.fromMicroCcd(BigInt(amountMicroCcd)), toAddress: sdk.AccountAddress.fromBase58(to) } };
    } else {
      const bytes = sdk.serializeTypeValue(parameterJson, Buffer.from(schemaB64, 'base64'));
      transaction = {
        type: sdk.AccountTransactionType.Update, header,
        payload: {
          amount: sdk.CcdAmount.fromMicroCcd(BigInt(amountMicroCcd)), address: sdk.ContractAddress.create(BigInt(contract[0]), BigInt(contract[1])),
          receiveName: sdk.ReceiveName.fromString(receiveName), message: sdk.Parameter.fromHexString(Buffer.from(bytes.buffer ?? bytes).toString('hex')),
          maxContractExecutionEnergy: sdk.Energy.create(BigInt(maxEnergy)),
        },
      };
    }
    const signature = await sdk.signTransaction(transaction, signer);
    const hash = sdk.getAccountTransactionHash(transaction, signature);
    await submitRaw(sdk.serializeAccountTransaction(transaction, signature));
    sent.push({ type, receiveName: receiveName ?? null, hash });
    return hash;
  }
  return {
    account, sent,
    install: async (p) => {
      await p.exposeFunction('standInWallet', async (op, arg) => {
        if (op === 'account') return account;
        if (op === 'prove') return demoProve(stand, arg);
        if (op === 'send') return send(arg);
        throw new Error(`unknown ${op}`);
      });
      await p.addInitScript(() => {
        const call = (op, arg) => window.standInWallet(op, arg);
        window.concordium = {
          connect: () => call('account'),
          getMostRecentlySelectedAccount: () => call('account'),
          requestVerifiablePresentation: async (challenge, credentialStatements) => {
            const text = await call('prove', { challenge, credentialStatements });
            return { toString: () => text };
          },
          sendTransaction: (acct, type, payload, parameterJson, schema) => call('send', payload.toAddress
            ? { type: 'transfer', amountMicroCcd: String(payload.amount.microCcdAmount), to: payload.toAddress.address }
            : {
              type: 'update', amountMicroCcd: String(payload.amount.microCcdAmount), contract: [String(payload.address.index), String(payload.address.subindex)],
              receiveName: payload.receiveName.toString(), maxEnergy: String(payload.maxContractExecutionEnergy.value), parameterJson, schemaB64: schema.value,
            }),
        };
      });
    },
  };
}

try {
  page = await newPage();
  if (!FROM) {
  for (const [name, route, ready] of [['landing', '/', '#status:not(:empty)'], ['docs', '/docs', '#status:not(:empty)'], ['shop', '/shop/wine', '#catalog li'], ['owner-start', '/owner', '#wallet-connect'], ['agent-no-session', '/agent', '#no-session']]) {
    await go(route);
    await page.waitForSelector(ready, { timeout: 30_000, state: 'attached' });
    await shot(name);
  }

  // 1. 21 or older.
  const adult = await newOwner('adult', 'adult');
  await shot('owner-adult-empty');
  const agent = await newAgent('adult');
  await shot('owner-adult-home');
  const paid = await run('adult', RED);
  expect(paid.outcome === 'accepted' && paid.txs.length >= 1 && paid.receipt, 'adult: accepted, with the payment and a receipt link');
  await shot('agent-adult-result');
  record.adult = { owner: adult, agent, paid };

  await go(paid.receipt);
  await until('#receipt');
  record.adult.receipt = { url: paid.receipt, tx: await txIn('#r-tx'), hands: await text('#r-hands') };
  log('receipt', record.adult.receipt);
  expect(record.adult.receipt.tx[0] === paid.txs[0], 'receipt page (read back from the chain) shows the same transaction');
  await shot('receipt-accepted');

  await go(`/shop/wine/checkout?sku=red-ridge`);
  await until('#checkout-ask');
  await page.click('#checkout-ask');
  await until('#bill');
  record.adult.bill = { amount: await text('#bill-amount'), payTo: await page.$eval('#bill-payto', (e) => e.title), proof: await text('#bill-proof') };
  log('checkout 402', record.adult.bill);
  expect(/proved/.test(record.adult.bill.proof), 'checkout with the carried grant: no proof needed');
  await shot('shop-checkout-402');

  await go('/owner');
  await page.waitForSelector('#activity li[data-kind=payment]', { timeout: 90_000 });
  const rows = await page.$$eval('#activity li', (els) => els.map((e) => `${e.dataset.kind}${e.dataset.resolved ? `(${e.dataset.resolved})` : ''}: ${e.querySelector('.what')?.textContent}`));
  log('activity', { rows });
  expect(!rows.some((r) => /^waiting:/.test(r)), 'the answered waiting row shows its answer');
  expect(await page.$('#activity li[data-kind=payment] a[href^="/shop/wine/receipt/"]') !== null, 'the payment row links its receipt');
  await shot('owner-adult-home-paid');

  record.adult.stopLending = await ownerWrite('#lend-controls button[data-lend="false"]');
  log('stopped lending', { txs: record.adult.stopLending });
  await shot('owner-adult-stopped');
  const stopped = await run('adult', RED, { shots: false });
  expect(stopped.outcome === 'refused' && stopped.txs.length === 0 && stopped.checks.includes('consent:false'), 'stopped lending: refused at consent, nothing paid');
  await shot('agent-adult-refused-consent');
  record.adult.stopped = stopped;
  record.adult.lendAgain = await ownerWrite('#lend-controls button[data-lend="true"]');
  log('lend again', { txs: record.adult.lendAgain });

  const own = await run(null, 'buy the Old Vine Reserve', { shots: false });
  expect(own.outcome === 'refused' && own.txs.length === 0, 'over the limit: the agent itself refuses');
  await shot('agent-adult-limit-agent');
  await page.click('.try-anyway button');
  const shopLimit = await result();
  expect(shopLimit.outcome === 'refused' && shopLimit.txs.length === 0 && shopLimit.checks.includes('limit:false'), 'Try anyway: the shop refuses at the limit, nothing paid');
  await shot('agent-adult-limit-shop');
  record.adult.limit = { agent: own, shop: shopLimit };

  await go('/owner');
  await until('#revoke');
  await page.click('#revoke');
  await shot('owner-adult-revoke-sheet');
  await page.$eval('#write-steps', (el) => el.replaceChildren());
  await page.click('#revoke-confirm');
  await page.waitForFunction(() => document.querySelector('#write-steps li.done') || document.querySelector('#error')?.textContent.trim(), null, { timeout: 180_000 });
  record.adult.revoke = await txIn('#write-steps');
  log('revoked', { txs: record.adult.revoke });
  await page.waitForFunction(() => document.querySelector('#agent-status')?.textContent === 'Revoked', null, { timeout: 60_000 });
  await shot('owner-adult-revoked');
  const after = await run(null, RED, { shots: false });
  expect(after.outcome === 'refused' && after.txs.length === 0 && after.checks.includes('status:false'), 'revoked: refused at the registry status, nothing paid');
  await shot('agent-adult-refused-revoked');
  record.adult.revoked = after;
  }

  // 3. The wallet owner, standing in for the extension with the 21+ demo owner's own account.
  if (WALLET) {
    const credIndex = FROM ? Number(process.env.WALLET_CRED) : await page.evaluate(() => JSON.parse(sessionStorage.getItem('withheld.session')).owner.credIndex);
    const stand = await standInWallet(credIndex);
    const main = page;
    page = await newPage(stand.install);
    await go('/owner?onboard=skip');
    await until('#wallet-connect');
    await page.click('#wallet-connect');
    await until('#owner');
    const label = await text('#owner-label');
    expect(label === 'Your Concordium Wallet' && (await page.$eval('#owner-account', (e) => e.title)) === stand.account, 'wallet owner: signed in with the wallet’s proof');
    const wAgent = await newAgent('wallet', { limits: ['20', '40'] });
    expect(/Agent \d+/.test(wAgent.name) && wAgent.status.startsWith('Active'), 'wallet owner: agent registered, wallet bound, card pinned from walletTx payloads');
    await page.waitForFunction(() => /CCD/.test(document.querySelector('#agent-balance')?.textContent ?? '') && !/^0 CCD/.test(document.querySelector('#agent-balance').textContent), null, { timeout: 120_000 }).catch(() => {});
    const wPaid = await run(null, RED, { shots: false });
    expect(wPaid.outcome === 'accepted' && wPaid.txs.length >= 1, 'wallet owner: the wallet’s proof, then accepted');
    const wStop = await ownerWrite('#lend-controls button[data-lend="false"]');
    expect(wStop.length >= 1, 'wallet owner: stop lending signed by the wallet and confirmed by the server');
    record.wallet = { account: stand.account, agent: wAgent, paid: wPaid, stopLending: wStop, sent: stand.sent };
    log('wallet sent', { sent: stand.sent });
    await page.context().close();
    page = main;
  }

  // 2. Born 2008: the proof answered from the owner app.
  const young = await newOwner('born2008', 'born2008');
  const youngAgent = await newAgent('born2008');
  await shot('owner-born2008-home');
  const waiting = await run('born2008', RED, { prove: false });
  expect(waiting.outcome === 'waiting', 'born 2008: the run waits for the owner');
  await shot('agent-born2008-needs-owner');
  await go('/owner');
  await until('#request-list li button');
  await page.click('#request-list li .btn-primary');
  await until('#request-list a.btn');
  await page.click('#request-list a.btn');
  const refused = await result();
  expect(refused.outcome === 'refused' && refused.txs.length === 0 && refused.checks.includes('proof:false'), 'born 2008: refused at the verifier (checks from the resumed run), nothing paid');
  await shot('agent-born2008-result');
  record.born2008 = { owner: young, agent: youngAgent, refused };
  await go('/owner');
  await page.waitForSelector('#activity li[data-kind=waiting][data-resolved]', { timeout: 90_000 }).catch(() => {});
  await shot('owner-born2008-answered', { sizes: ['1440'] });
  await page.click('#sign-out');
  await until('#wallet-connect');
  expect(await page.evaluate(() => sessionStorage.getItem('withheld.session')) === null, 'sign out: logout ends the session');
} catch (err) {
  failed = true;
  log('FAIL', { message: err.message });
  await page.screenshot({ path: path.join(OUT, 'failure.png'), fullPage: true }).catch(() => {});
} finally {
  record.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'smoke.json'), `${JSON.stringify(record, null, 1)}\n`);
  log(`transcript in ${path.join(OUT, 'smoke.json')}`);
  await browser.close();
  process.exitCode = failed ? 1 : 0;
}

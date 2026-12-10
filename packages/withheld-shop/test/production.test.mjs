// Path-to-production options. No network and no transactions: readers are injected, stores are memory, files or a fake Redis.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import {
  GRANT_TTL_MS, NETWORK, checkPayment, configSeparated, createShop, fileStore, grantBook, mainnetReadiness, memoryStore,
  replayDecision, replayGuard, shopConfig, shopHandler, spendingLedger, upstashStore, windowId, windowRefusal,
} from '../index.mjs';
import { signer } from '../src/tokens.mjs';
import { fakeUpstash } from './fake-upstash.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('../../../app/cosigner/fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const WALLET = recorded.registry.agent_of.agent_wallet;
const AT = Date.parse(recorded.recordedAt);
const wine = recorded.cases['wine-owner'];
const grant = { nonce: wine.challenge.nonce, issuedAt: recorded.recordedAt, statement: wine.challenge.statement };
const CCD = 1_000_000n;
const SPONSOR_KEY = '11'.repeat(32);
const secret = createHash('sha256').update(`withheld-shop:wine:${SPONSOR_KEY}`).digest('hex');

const orderStore = (nonce = 'order-nonce-1') => ({
  consume: (n, p) => (n === nonce && p.shop === 'wine' && p.agentId === String(AGENT)
    ? { status: 'open', record: { shop: 'wine', agentId: String(AGENT), nonce, issuedAt: grant.issuedAt, statement: grant.statement } }
    : { status: 'unknown' }),
});
const deps = (over = {}) => ({
  challenges: orderStore(),
  verify: async (proof) => recorded.cases[proof].answer,
  read: async (tool) => recorded.registry[tool],
  holderOf: async (credId) => recorded.holders[credId],
  consent: async () => true,
  limits: async () => ({ perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD }),
  spentToday: async () => 0n,
  now: () => AT + 60_000,
  ...over,
});
const pay = (over = {}) => ({ shop: 'wine', agentId: AGENT, payer: WALLET, proof: 'wine-owner', nonce: 'order-nonce-1', amountMicroCcd: String(18n * CCD), grant, ...over });

function proofToken() {
  return signer(secret).seal('proof', {
    shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt, statement: grant.statement,
  });
}
function orderToken(nonce, at) {
  return signer(secret).seal('order', {
    v: 1, shop: 'wine', agentId: String(AGENT), nonce, lines: [], amountMicroCcd: String(12n * CCD),
    issuedAt: new Date(at).toISOString(), expiresAt: new Date(at + 600_000).toISOString(),
  });
}
function shopWith(over = {}) {
  return createShop({
    key: 'wine',
    catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
    sponsor: { address: 'shop-sponsor', signingKey: SPONSOR_KEY },
    verify: async (p) => recorded.cases[p].answer,
    read: async (tool) => recorded.registry[tool],
    lookup: { holderOf: async (c) => recorded.holders[c] },
    consent: async () => true,
    limits: async () => ({ perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD }),
    spentToday: async () => 0n,
    sponsorBalance: async () => 100n * CCD,
    ...over,
  });
}

function call(handler, method, path, body) {
  const req = new PassThrough();
  Object.assign(req, { method, url: path, headers: { host: 'localhost' } });
  req.end(body === undefined ? undefined : JSON.stringify(body));
  const res = new PassThrough();
  let status;
  res.writeHead = (code) => { status = code; return res; };
  const chunks = [];
  res.on('data', (chunk) => chunks.push(chunk));
  return new Promise((resolve) => {
    res.on('finish', () => resolve({ status, body: JSON.parse(Buffer.concat(chunks).toString() || '{}') }));
    handler(req, res, path);
  });
}

test('the limit check is unchanged when a ledger supplies today’s total', async () => {
  const ledger = spendingLedger({ store: memoryStore(), shop: 'wine', now: () => AT + 60_000 });
  const before = await checkPayment(pay(), deps({ spentToday: async () => ledger.spent({ agentId: AGENT }) }));
  assert.deepEqual(before.checks.map((c) => c.id), ['challenge', 'proof', 'binding', 'status', 'payer', 'owner', 'consent', 'limit']);
  assert.equal(before.sign, true);
  await ledger.charge({ agentId: String(AGENT), amount: 50n * CCD, nonce: 'cd'.repeat(16), caps: { day: 60n * CCD } });
  const after = await checkPayment(pay(), deps({ spentToday: async () => ledger.spent({ agentId: AGENT }) }));
  assert.equal(after.sign, false);
  assert.equal(after.reason, 'Over Agent 1799’s limit of 60 CCD a day. The shop didn’t sign.');
  assert.deepEqual(after.checks.map((c) => c.id), before.checks.map((c) => c.id));
});

test('spending windows: UTC buckets, a cap, a release, and an hour that has ended', async () => {
  assert.equal(windowId('hour', '2026-12-10T12:01:00Z'), windowId('hour', '2026-12-10T12:59:00Z'));
  assert.notEqual(windowId('hour', '2026-12-10T12:59:00Z'), windowId('hour', '2026-12-10T13:00:00Z'));
  assert.equal(windowId('day', '2026-12-10T23:00:00Z'), '2026-12-10');
  assert.equal(windowId('week', '2026-12-07T00:00:00Z'), windowId('week', '2026-12-13T23:00:00Z'));
  assert.notEqual(windowId('week', '2026-12-13T23:00:00Z'), windowId('week', '2026-12-14T00:00:00Z'));
  assert.equal(windowId('month', '2026-12-31T00:00:00Z'), '2026-12');
  assert.equal(windowRefusal({
    agent: 'Agent 1799', kind: 'hour', spent: 18n * CCD, amount: 12n * CCD, cap: 20n * CCD, unit: 'CCD', noun: 'shop',
  }).line, 'Over Agent 1799’s limit of 20 CCD an hour. The shop didn’t sign.');

  let at = Date.parse('2026-12-10T12:30:00Z');
  const ledger = spendingLedger({ store: memoryStore(), shop: 'wine', now: () => at });
  const caps = { hour: 20n * CCD };
  const [first, second] = await Promise.all([
    ledger.charge({ agentId: '9', amount: 18n * CCD, nonce: 'aa'.repeat(16), caps }),
    ledger.charge({ agentId: '9', amount: 18n * CCD, nonce: 'bb'.repeat(16), caps }),
  ]);
  assert.deepEqual([first.ok, second.ok].sort(), [false, true]);
  assert.equal(await ledger.spent({ agentId: '9', kind: 'hour' }), 18n * CCD);
  const winner = first.ok ? 'aa'.repeat(16) : 'bb'.repeat(16);
  assert.equal(await ledger.release({ agentId: '9', amount: 18n * CCD, nonce: winner }), true);
  assert.equal(await ledger.spent({ agentId: '9', kind: 'hour' }), 0n);
  at = Date.parse('2026-12-10T13:05:00Z');
  assert.equal(await ledger.charge({ agentId: '9', amount: 18n * CCD, nonce: 'cc'.repeat(16), caps }).then((r) => r.ok), true);
  assert.equal(await ledger.spent({ agentId: '9', kind: 'hour' }), 18n * CCD);
});

test('redis spending counters roll back every window when one cap is passed', async () => {
  const fake = fakeUpstash();
  const store = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl });
  const ledger = spendingLedger({ store, shop: 'wine', now: () => Date.parse('2026-12-10T12:00:00Z') });
  const over = await ledger.charge({
    agentId: '9', amount: 18n * CCD, nonce: 'd1'.repeat(16), caps: { hour: 100n * CCD, day: 10n * CCD },
  });
  assert.equal(over.ok, false);
  assert.equal(over.kind, 'day');
  assert.equal(await ledger.spent({ agentId: '9', kind: 'hour' }), 0n);
  assert.equal(await ledger.spent({ agentId: '9', kind: 'day' }), 0n);
  const [a, b] = await Promise.all([
    ledger.charge({ agentId: '9', amount: 18n * CCD, nonce: 'd2'.repeat(16), caps: { hour: 20n * CCD } }),
    ledger.charge({ agentId: '9', amount: 18n * CCD, nonce: 'd3'.repeat(16), caps: { hour: 20n * CCD } }),
  ]);
  assert.equal([a, b].filter((r) => r.ok).length, 1);
  assert.equal(await ledger.spent({ agentId: '9', kind: 'hour' }), 18n * CCD);
});

test('replay guard: a used order stays used across a new guard, and a release lets that order through', async () => {
  const dir = fs.mkdtempSync('/tmp/withheld-replay-');
  const nonce = 'ab'.repeat(16);
  const first = replayGuard({ store: fileStore(dir) });
  assert.equal((await first.claim({ shop: 'wine', nonce, agentId: '1' })).ok, true);
  const again = await replayGuard({ store: fileStore(dir) }).claim({ shop: 'wine', nonce, agentId: '1' });
  assert.equal(again.ok, false);
  assert.equal(replayDecision(again).status, 409);
  assert.match(replayDecision(again).line, /already used/);
  assert.equal(await first.markSubmitted({ shop: 'wine', nonce, hash: 'ab'.repeat(32) }), true);
  assert.equal(await first.release({ shop: 'wine', nonce }), false);
  assert.equal((await replayGuard({ store: fileStore(dir) }).claim({ shop: 'wine', nonce, agentId: '1' })).ok, false);
  await fileStore(dir).del(`replay/wine/${nonce}`);
  assert.equal((await first.claim({ shop: 'wine', nonce, agentId: '1' })).ok, true);
  const down = replayGuard({ store: { get: async () => { throw new Error('down'); }, put: async () => { throw new Error('down'); } } });
  assert.equal(replayDecision(await down.claim({ shop: 'wine', nonce, agentId: '1' })).status, 503);
});

test('grant book: expiry is on the token, revocation sticks, and a down store keeps nothing', async () => {
  let clock = AT + 1_000;
  const store = memoryStore();
  const book = grantBook({ store, now: () => clock });
  const shop = shopWith({ now: () => clock, grants: book });
  const issued = await shop.grant({ agentId: String(AGENT), request: proofToken(), presentation: 'wine-owner' });
  assert.equal(issued.ok, true);
  assert.equal(Date.parse(issued.grant.expiresAt) - Date.parse(issued.grant.provedAt), GRANT_TTL_MS);
  const open = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: issued.grant.token });
  assert.equal(open.body.proof.needed, false);

  const revoked = await shop.revokeGrant({ agentId: String(AGENT), grant: issued.grant.token });
  assert.equal(revoked.status, 'revoked');
  const again = await grantBook({ store, now: () => clock }).inspect({
    shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt,
  });
  assert.equal(again.status, 'revoked');
  const asked = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: issued.grant.token });
  assert.equal(asked.body.proof.needed, true);
  const refused = await shop.pay({ order: orderToken('ef'.repeat(16), clock), grant: issued.grant.token });
  assert.equal(refused.status, 403);
  assert.equal(refused.body.line, 'Owner took back the proof lent to this shop. The shop didn’t sign.');
  assert.equal(refused.body.checks[0].id, 'grant');

  const handler = shopHandler(shop);
  const httpRevoke = await call(handler, 'POST', '/shops/wine/grants/revoke', { agentId: String(AGENT), grant: issued.grant.token });
  assert.equal(httpRevoke.status, 200);
  assert.equal(httpRevoke.body.status, 'revoked');

  clock = AT + 500;
  const short = shopWith({ now: () => clock, grantTtlMs: 1_000 });
  const fresh = await short.grant({ agentId: String(AGENT), request: proofToken(), presentation: 'wine-owner' });
  clock = AT + 5_000;
  const old = await short.pay({ order: orderToken('12'.repeat(16), clock), grant: fresh.grant.token });
  assert.equal(old.status, 403);
  assert.equal(old.body.line, 'The owner’s proof for this shop is too old. The shop didn’t sign.');

  const broken = shopWith({
    now: () => AT + 1_000,
    grants: grantBook({ store: { get: async () => { throw new Error('down'); }, put: async () => true }, now: () => AT + 1_000 }),
  });
  await assert.rejects(
    () => broken.grant({ agentId: String(AGENT), request: proofToken(), presentation: 'wine-owner' }),
    (err) => err.status === 503 && /couldn’t record the grant/.test(err.line),
  );
});

test('mainnet config is not the testnet config, and a mainnet shop does not take a payment', async () => {
  const testnet = shopConfig({ network: 'testnet' });
  const mainnet = shopConfig({ network: 'mainnet' });
  assert.equal(testnet.payments, true);
  assert.equal(testnet.chainId, NETWORK);
  assert.equal(testnet.registry.contract.index, 12802);
  assert.equal(testnet.verifier.url.includes('testnet'), true);
  assert.equal(mainnet.payments, false);
  assert.equal(mainnet.chainId, null);
  assert.equal(mainnet.registry.contract.index, 10082);
  assert.equal(mainnet.registry.network, 'mainnet');
  assert.equal(mainnet.verifier.url, null);
  assert.equal(mainnet.walletProxy, null);
  assert.equal(configSeparated(testnet).ok, true);
  assert.equal(configSeparated(mainnet).ok, true);
  assert.equal(configSeparated({ ...mainnet, chainId: NETWORK }).ok, false);
  assert.equal(configSeparated({ ...mainnet, verifier: { url: testnet.verifier.url, identityProvider: 0 } }).ok, false);
  assert.equal(configSeparated({ ...testnet, registry: mainnet.registry }).ok, false);
  const checklist = mainnetReadiness({ features: { grants: true, replay: true, windows: true } });
  assert.equal(checklist.ready, false);
  assert.equal(checklist.items.find((item) => item.id === 'payments').ready, false);
  assert.equal(checklist.items.find((item) => item.id === 'sponsor-key').ready, false);
  assert.equal(checklist.items.find((item) => item.id === 'grants').ready, true);
  assert.equal(JSON.stringify(checklist).includes('signingKey'), false);

  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('network'); };
  try {
    assert.throws(() => shopWith({ network: 'testnet', config: mainnet }), /disagree/);
    const shop = createShop({
      key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
      sponsor: { address: 'shop-sponsor', signingKey: SPONSOR_KEY },
      network: 'mainnet',
      now: () => AT,
      read: async () => { throw new Error('no read'); },
      verify: async () => { throw new Error('no verify'); },
      lookup: { holderOf: async () => { throw new Error('no lookup'); } },
    });
    assert.equal(shop.info().network, NETWORK);
    const checkout = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }] });
    assert.equal(checkout.status, 403);
    assert.equal(checkout.body.line, 'Payments on mainnet are not built. The shop didn’t sign.');
    const paid = await shop.pay({ order: orderToken('34'.repeat(16), AT), paymentHeader: 'x' });
    assert.equal(paid.status, 403);
    assert.equal(paid.body.checks[0].id, 'network');
  } finally {
    globalThis.fetch = original;
  }
});

test('a shop with no extra options still describes itself on the testnet chain id', () => {
  const shop = shopWith();
  assert.equal(shop.info().network, NETWORK);
  assert.equal(shop.info().asks, '21 or older');
  assert.throws(() => shopWith({ spending: spendingLedger({ store: memoryStore(), shop: 'wine' }), windows: { year: 1n } }), /unknown spending window/);
  assert.throws(() => shopWith({ windows: { hour: 1n } }), /spending ledger/);
  assert.throws(() => shopWith({ spending: spendingLedger({ store: memoryStore(), shop: 'wine' }), windows: { hour: true } }), /only the day window/);
});

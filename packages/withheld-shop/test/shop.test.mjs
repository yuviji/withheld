// Unit tests on recorded testnet answers (app/cosigner/fixtures/recorded.json: real hosted-verifier answers and
// registry reads for Agent 1799). No network: the verifier, the registry, the owner lookup, consent, the limit and
// today's payments are injected. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import {
  ccdText, checkGrant, checkPayment, createShop, fileStore, GRANT_TTL_MS, limitValue, memoHex, memoJson, memoryStore, microCcdOf, parseLimit,
  registryConsent, registryLimits, registryReader, SHOPS, walletSpentToday,
} from '../index.mjs';
import { createHash } from 'node:crypto';

import { signer } from '../src/tokens.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('../../../app/cosigner/fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const WALLET = recorded.registry.agent_of.agent_wallet;
const AT = Date.parse(recorded.recordedAt);
const wine = recorded.cases['wine-owner'];
const grant = { nonce: wine.challenge.nonce, issuedAt: recorded.recordedAt, statement: wine.challenge.statement };
const CCD = 1_000_000n;

// One open order with its own nonce; the proof answers the grant's challenge, not the order's.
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
const byId = (r) => Object.fromEntries(r.checks.map((c) => [c.id, c]));

test('a kept proof grant answers a later payment: every check passes, limit included', async () => {
  const r = await checkPayment(pay(), deps());
  assert.deepEqual(Object.fromEntries(r.checks.map((c) => [c.id, c.ok])),
    { challenge: true, proof: true, binding: true, status: true, payer: true, owner: true, consent: true, limit: true });
  assert.equal(r.sign, true);
  assert.equal(r.slipLine, '21 or older. Nothing else shared.');
  assert.match(byId(r).binding.reason, /one-time proof request/);
});

test('over the limit per payment: the shop doesn’t sign, and says the owner’s number', async () => {
  const r = await checkPayment(pay({ amountMicroCcd: String(32n * CCD) }), deps());
  assert.equal(byId(r).limit.ok, false);
  assert.equal(r.sign, false);
  assert.equal(r.reason, 'Over Agent 1799’s limit of 25 CCD a payment. The shop didn’t sign.');
});

test('over the limit per day counts what the wallet already paid today', async () => {
  const r = await checkPayment(pay(), deps({ spentToday: async () => 50n * CCD }));
  assert.equal(byId(r).limit.ok, false);
  assert.equal(r.reason, 'Over Agent 1799’s limit of 60 CCD a day. The shop didn’t sign.');
  const fits = await checkPayment(pay(), deps({ spentToday: async () => 42n * CCD }));
  assert.equal(fits.sign, true);
});

test('the limit fails closed: none set refuses, an unreadable one is not a pass', async () => {
  const none = await checkPayment(pay(), deps({ limits: async () => null }));
  assert.equal(byId(none).limit.ok, false);
  assert.equal(none.reason, 'Agent 1799 has no spending limit. The shop didn’t sign.');
  const broken = await checkPayment(pay(), deps({ limits: async () => { throw new Error('down'); } }));
  assert.equal(byId(broken).limit.ok, null);
  assert.equal(broken.sign, false);
  const noSpend = await checkPayment(pay(), deps({ spentToday: async () => { throw new Error('down'); } }));
  assert.equal(byId(noSpend).limit.ok, null);
  assert.equal(noSpend.sign, false);
});

test('without a limits reader the check list is unchanged (the judge page’s payments)', async () => {
  const { limits, ...rest } = deps();
  const r = await checkPayment(pay(), rest);
  assert.ok(!r.checks.some((c) => c.id === 'limit'));
});

test('withdrawn consent and a revoke outrank the limit in the one reason given', async () => {
  const withdrawn = await checkPayment(pay({ amountMicroCcd: String(32n * CCD) }), deps({ consent: async () => false }));
  assert.equal(withdrawn.reason, 'Owner stopped lending ‘21 or older’ to this shop.');
});

test('a grant too old, or recorded with another statement, is refused', async () => {
  const old = await checkPayment(pay(), deps({ now: () => AT + GRANT_TTL_MS + 1 }));
  assert.equal(byId(old).binding.ok, false);
  assert.equal(old.reason, 'The owner’s proof for this shop is too old. The shop didn’t sign.');
  const adult = JSON.parse(recorded.cases['wine-owner2-18plus'].answer.text).credentialStatements[0].statement;
  const other = await checkPayment(pay({ grant: { ...grant, statement: adult } }), deps());
  assert.equal(byId(other).binding.ok, false);
  assert.equal(other.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
});

test('a grant made for another agent doesn’t bind', async () => {
  const r = await checkPayment(pay({ grant: { ...grant, nonce: 'another-nonce' } }), deps());
  assert.equal(byId(r).binding.ok, false);
  assert.equal(r.sign, false);
});

test('checkGrant: the owner’s proof is kept only if valid, bound, Active and from the registry owner', async () => {
  const request = { shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt, statement: grant.statement };
  const d = { verify: async (p) => recorded.cases[p].answer, read: async (tool) => recorded.registry[tool], holderOf: async (c) => recorded.holders[c] };
  const ok = await checkGrant({ request, policy: SHOPS.wine, presentation: 'wine-owner' }, d);
  assert.equal(ok.ok, true);
  assert.equal(ok.line, '21 or older. Nothing else shared.');
  const young = await checkGrant({ request, policy: SHOPS.wine, presentation: 'wine-owner2' }, d);
  assert.equal(young.ok, false);
  assert.equal(young.line, 'Can’t prove 21 or older. The shop didn’t sign.');
  assert.deepEqual(young.checks.map((c) => c.ok), [false, null, true, null]);
  const stranger = await checkGrant({ request, policy: SHOPS.wine, presentation: 'wine-owner' }, { ...d, holderOf: async () => WALLET });
  assert.equal(stranger.line, 'The proof isn’t from Agent 1799’s owner.');
  const noLookup = await checkGrant({ request, policy: SHOPS.wine, presentation: 'wine-owner' }, { ...d, holderOf: async () => { throw new Error('x'); } });
  assert.equal(noLookup.ok, false);
  assert.equal(noLookup.line, 'The shop couldn’t look up Agent 1799’s owner.');
});

test('limit values are short on chain and round-trip', () => {
  assert.equal(limitValue({ perPaymentCcd: '25', perDayCcd: '60' }), '25/60');
  assert.equal(limitValue({ perPaymentCcd: '2.5', perDayCcd: '60.25' }), '2.50/60.25');
  assert.deepEqual(parseLimit('25/60'), { perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD });
  assert.throws(() => limitValue({ perPaymentCcd: '30', perDayCcd: '20' }));
  assert.throws(() => limitValue({ perPaymentCcd: '0', perDayCcd: '20' }));
  assert.throws(() => limitValue({ perPaymentCcd: '1.234', perDayCcd: '20' }));
  assert.throws(() => parseLimit('{"perPayment":"25"}'));
  assert.equal(microCcdOf('0.000001'), 1n);
  assert.equal(ccdText(18_000_000n), '18');
  assert.equal(ccdText(7_336_368n), '7.336368');
});

test('registry readers: consent across several keys, limits from metadata', async () => {
  const meta = { 'withheld.consent.wine': { value_hex: '' }, 'sameHands.consent.wine': { value_hex: Buffer.from('withdrawn').toString('hex') }, 'withheld.limit': { value_hex: Buffer.from('25/60').toString('hex') } };
  const read = async (tool, { key }) => meta[key] ?? null;
  assert.equal(await registryConsent({ read })({ shop: 'wine', agentId: 1 }), true);
  assert.equal(await registryConsent({ read, keysFor: () => ['withheld.consent.wine', 'sameHands.consent.wine'] })({ shop: 'wine', agentId: 1799 }), false);
  assert.deepEqual(await registryLimits({ read })({ agentId: 1 }), { perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD });
  meta['withheld.limit.EUDemo'] = { value_hex: Buffer.from('4/9').toString('hex') };
  assert.deepEqual(await registryLimits({ read })({ agentId: 1, asset: 'EUDemo' }), { perPaymentMicroCcd: 4n * CCD, perDayMicroCcd: 9n * CCD, asset: 'EUDemo' });
  assert.equal(await registryLimits({ read: async () => null })({ agentId: 1 }), null);
});

test('today’s spend sums only this wallet’s successful outgoing transfers since UTC midnight', async () => {
  const now = Date.parse('2026-12-07T15:00:00Z');
  const tx = (time, type, source, amount, outcome = 'success', origin = 'self') => ({
    id: Math.random(), blockTime: Date.parse(time) / 1000, origin: { type: origin },
    details: { type, outcome, transferSource: source, transferAmount: String(amount) },
  });
  const rows = [
    tx('2026-12-07T14:00:00Z', 'transferWithMemo', 'W', 18_000_000),
    tx('2026-12-07T13:00:00Z', 'transfer', 'OWNER', 100_000_000, 'success', 'account'), // funding in
    tx('2026-12-07T12:00:00Z', 'transferWithMemo', 'W', 5_000_000, 'reject'),
    tx('2026-12-07T01:00:00Z', 'transferWithMemo', 'W', 7_000_000),
    tx('2026-12-06T23:59:00Z', 'transferWithMemo', 'W', 30_000_000), // yesterday
  ];
  const fetchImpl = async () => ({ status: 200, json: async () => ({ transactions: rows }) });
  assert.equal(await walletSpentToday({ now: () => now, fetchImpl })({ payer: 'W' }), 25_000_000n);
});

test('order tokens: only this shop’s secret opens them, for the kind they were sealed as', () => {
  const a = signer('a'.repeat(64));
  const token = a.seal('order', { nonce: 'n1', amountMicroCcd: '18000000' });
  assert.deepEqual(a.open('order', token), { nonce: 'n1', amountMicroCcd: '18000000' });
  assert.equal(a.open('proof', token), null);
  assert.equal(signer('b'.repeat(64)).open('order', token), null);
  const [body, tag] = token.split('.');
  const forged = `${Buffer.from(JSON.stringify({ nonce: 'n1', amountMicroCcd: '1' })).toString('base64url')}.${tag}`;
  assert.equal(a.open('order', forged), null);
  assert.equal(a.open('order', `${body}.${tag}.x`), null);
  assert.throws(() => signer('short'));
});

test('stores are write-once: a second put of the same key is refused (single-use orders)', async () => {
  for (const store of [memoryStore(), fileStore(fs.mkdtempSync('/tmp/withheld-store-test-'))]) {
    assert.equal(await store.put('shops/wine/orders/n1', { a: 1 }), true);
    assert.equal(await store.put('shops/wine/orders/n1', { a: 2 }), false);
    assert.deepEqual(await store.get('shops/wine/orders/n1'), { a: 1 });
    assert.equal(await store.get('shops/wine/orders/missing'), null);
    await store.put('shops/wine/orders/n2', { a: 3 });
    assert.deepEqual(await store.list('shops/wine/orders/'), ['shops/wine/orders/n1', 'shops/wine/orders/n2']);
    await assert.rejects(() => store.put('../escape', {}));
  }
});

test('the memo names agent, shop and order, in the form x402 payloads carry it', () => {
  const memo = memoHex(1865, 'wine', '5f'.repeat(16));
  assert.equal(Buffer.from(memo, 'hex').subarray(2).toString(), `agent 1865 wine ${'5f'.repeat(16)}`);
  assert.equal(memoJson(1865, 'wine', '5f'.repeat(16)), (memo.length / 2).toString(16).padStart(4, '0') + memo);
});

test('createShop keeps no state: the grant is a sealed token the agent carries, valid for its agent and shop only', async () => {
  // The recorded proof answered a challenge issued at the recording time for Agent 1799, so the shop's clock and its
  // proof request are set to match it.
  const shop = createShop({
    key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
    sponsor: { address: WALLET, signingKey: '11'.repeat(32) },
    verify: async (p) => recorded.cases[p].answer, read: async (tool) => recorded.registry[tool],
    lookup: { holderOf: async (c) => recorded.holders[c] }, now: () => AT + 60_000,
  });
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red', qty: 2 }] });
  assert.equal(out.status, 402);
  assert.equal(out.body.amountCcd, '24');
  assert.equal(out.body.proof.needed, true);
  assert.ok(out.headers['PAYMENT-REQUIRED'] ?? out.headers['payment-required']);
  // A proof request token this shop never issued is refused before anything is checked.
  await assert.rejects(shop.grant({ agentId: String(AGENT), request: 'forged.token', presentation: 'wine-owner' }), /didn’t issue this proof request/);
  // The recorded case's own challenge, sealed as this shop's request, stands in for a fresh one.
  const sealed = signer(createHash('sha256').update(`withheld-shop:wine:${'11'.repeat(32)}`).digest('hex'))
    .seal('proof', { shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt, statement: grant.statement });
  const young = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner2' });
  assert.equal(young.ok, false);
  assert.equal(young.grant, undefined);
  const ok = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner' });
  assert.equal(ok.ok, true);
  assert.ok(ok.grant.token.length > 100);
  assert.equal(shop.grantOf(String(AGENT), ok.grant.token).credId, ok.grant.credId);
  assert.equal(shop.grantOf('1800', ok.grant.token), null);
  const kept = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: ok.grant.token });
  assert.equal(kept.body.proof.needed, false);
  await assert.rejects(shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red', qty: 4 }] }), /Quantity must be 1 to 3/);
  await assert.rejects(shop.pay({ order: 'forged', paymentHeader: 'x' }), /didn’t issue this order/);
});

const SPONSOR_KEY = '11'.repeat(32);
const shopSecret = createHash('sha256').update(`withheld-shop:wine:${SPONSOR_KEY}`).digest('hex');
const sealedOrder = () => signer(shopSecret).seal('order', {
  v: 1, shop: 'wine', agentId: '1882', nonce: 'ab'.repeat(16), lines: [], amountMicroCcd: '18000000',
  issuedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 600_000).toISOString(),
});
const floorShop = (sponsorBalance) => createShop({
  key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }], sponsor: { address: WALLET, signingKey: SPONSOR_KEY }, sponsorBalance,
});

test('sponsor floor: under 50 CCD, or unreadable, the shop refuses before checking or signing anything', async () => {
  const low = await floorShop(async () => 49_000_000n).pay({ order: sealedOrder(), paymentHeader: 'x' });
  assert.equal(low.status, 503);
  assert.equal(low.body.line, 'The shop’s test CCD is running low. The shop didn’t sign.');
  assert.equal(low.body.checks[0].ok, false);
  const unread = await floorShop(async () => { throw new Error('proxy down'); }).pay({ order: sealedOrder(), paymentHeader: 'x' });
  assert.equal(unread.status, 503);
  assert.equal(unread.body.line, 'The shop couldn’t read its own balance. The shop didn’t sign.');
  // Above the floor it goes on to x402, which refuses a header that isn't a payment.
  const fine = await floorShop(async () => 20_000_000_000n).pay({ order: sealedOrder(), paymentHeader: 'x' });
  assert.equal(fine.status, 402);
});

test('token sizes: a grant with a real 21+ presentation fits under the token limit with headroom', () => {
  const { presentation, verifierStatus } = JSON.parse(fs.readFileSync(new URL('../fixtures/presentation-21plus.json', import.meta.url), 'utf8'));
  assert.equal(verifierStatus, 200);
  const s = signer('k'.repeat(64));
  const grantToken = s.seal('grant', {
    agentId: '1882', shop: 'wine', nonce: 'ab'.repeat(16), issuedAt: new Date().toISOString(),
    statement: JSON.parse(presentation).verifiableCredential[0].credentialSubject.statement, presentation, credId: 'c'.repeat(96),
  });
  assert.ok(grantToken.length < 8192 * 0.7, `grant token ${grantToken.length} characters`);
  assert.ok(s.open('grant', grantToken));
});

test('network: the shop reads the registry on testnet by default and on mainnet when asked; nothing else', async () => {
  const seen = [];
  const stub = async (url, init) => {
    const call = JSON.parse(init.body).params;
    seen.push(call);
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: '{"ok":true}' }], structuredContent: { ok: true } } }), { status: 200 });
  };
  await registryReader({ fetchImpl: stub })('is_active', { token_id: 1 });
  await registryReader({ network: 'mainnet', fetchImpl: stub })('is_active', { token_id: 1 });
  await registryReader({ network: 'mainnet', fetchImpl: stub })('token_address', { token_id: 1 });
  assert.deepEqual(seen.map((c) => [c.name, c.arguments.network]), [['is_active', 'testnet'], ['is_active', 'mainnet'], ['token_address', undefined]]);

  const original = globalThis.fetch;
  globalThis.fetch = stub;
  try {
    const sponsor = { address: WALLET, signingKey: '11'.repeat(32) };
    const catalog = [{ sku: 'red', name: 'Red', priceCcd: '12' }];
    assert.throws(() => createShop({ key: 'wine', catalog, sponsor, network: 'devnet' }), /network must be/);
    seen.length = 0;
    const shop = createShop({
      key: 'wine', catalog, sponsor, network: 'mainnet', verify: async (p) => recorded.cases[p].answer,
      lookup: { holderOf: async (c) => recorded.holders[c] }, now: () => AT + 60_000,
    });
    const sealed = signer(createHash('sha256').update(`withheld-shop:wine:${'11'.repeat(32)}`).digest('hex'))
      .seal('proof', { shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt, statement: grant.statement });
    await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner' }).catch(() => {});
    assert.ok(seen.length > 0, 'the shop read the registry');
    assert.ok(seen.every((c) => c.arguments.network === 'mainnet'), 'every registry read asked for mainnet');
    assert.ok(seen.every((c) => !c.name.startsWith('build_')), 'no transaction builder was called');
  } finally {
    globalThis.fetch = original;
  }
});

test('a receipt read back from the chain carries the payer wallet’s own public key, so the shop page draws the same hand as the console', async () => {
  const KEY = '0f'.repeat(32);
  const hash = 'ab'.repeat(32);
  const sponsor = { address: 'S'.repeat(50), signingKey: '11'.repeat(32) };
  const nonce = '0123456789abcdef0123456789abcdef';
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const body = String(url).includes('submissionStatus')
      ? { status: 'finalized', outcome: 'success', to: sponsor.address, sender: WALLET, amount: '18000000', cost: '0', blockHashes: ['b'], sponsor: { sponsor: sponsor.address, cost: '7000000' } }
      : { transactions: [{ transactionHash: hash, blockHash: 'b', blockTime: 1, details: { memo: memoHex(AGENT, 'wine', nonce) } }] };
    return new Response(JSON.stringify(body), { status: 200 });
  };
  try {
    const shop = (accountKeyOf) => createShop({ key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }], sponsor, accountKeyOf });
    const asked = [];
    const receipt = await shop(async (a) => { asked.push(a); return KEY; }).receipt(hash);
    assert.equal(receipt.currency, 'CCD');
    assert.equal(receipt.amountCcd, '18');
    assert.equal(receipt.agentPublicKey, KEY);
    assert.deepEqual(asked, [WALLET]);
    assert.equal(receipt.signaturesRecovered, false);
    assert.equal((await shop(async () => { throw new Error('node down'); }).receipt(hash)).agentPublicKey, null, 'an unreadable key is null, not an address stand-in');
  } finally {
    globalThis.fetch = original;
  }
});

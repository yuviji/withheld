// Unit tests for the product backend (lib/product): planner, wallet-owner payloads, Agent Cards, activity decoding,
// wallet sign-in and the router's refusals. No network and no keys: the store is in memory, chain readers are injected.
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { serializeTypeValue } from '../spike/sdk.mjs';
import { memoryStore, tokenSigner } from '../../packages/withheld-shop/index.mjs';
import { decodeMetadataSet } from './lib/product/activity.mjs';
import { consentKeysFor, walletTx } from './lib/product/agents.mjs';
import { cardBytes } from './lib/product/card.mjs';
import { productPath } from './lib/product/instance.mjs';
import { DEMO_LABEL, ownerOf, walletChallenge, walletSession } from './lib/product/owners.mjs';
import { parseInstruction, plan } from './lib/product/planner.mjs';
import { linked, productRouter } from './lib/product/router.mjs';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';

const CCD = 1_000_000n;
const catalog = SHOP_CONFIGS.wine.catalog;
const limits = { perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD, spentTodayMicroCcd: 0n };

test('planner: "buy a red under 20 CCD" picks the best red under 20', () => {
  const p = plan('buy a red under 20 CCD', catalog, limits);
  assert.equal(p.ok, true);
  assert.deepEqual(p.items, [{ sku: 'red-ridge', qty: 1 }]);
  assert.equal(p.totalCcd, '18');
  assert.doesNotThrow(() => JSON.stringify(p));
});

test('planner: ceilings, colours, cheapest, quantity, names', () => {
  assert.deepEqual(plan('get me the cheapest red', catalog, limits).items, [{ sku: 'red-hillside', qty: 1 }]);
  assert.deepEqual(plan('buy 2 whites, max 10 CCD', catalog, limits).items, [{ sku: 'white-lake', qty: 2 }]);
  assert.deepEqual(plan('order a bottle of rosé', catalog, limits).items, [{ sku: 'rose-garden', qty: 1 }]);
  assert.deepEqual(plan('buy something sparkling below 20', catalog, limits).items, [{ sku: 'sparkling-brut', qty: 1 }]);
  assert.deepEqual(plan('buy two reds up to 12 ccd', catalog, limits).items, [{ sku: 'red-hillside', qty: 2 }]);
  assert.deepEqual(plan('buy the Hillside', catalog, limits).items, [{ sku: 'red-hillside', qty: 1 }]);
  const c = parseInstruction('buy 3 bottles of red under 15.5 CCD');
  assert.equal(c.qty, 3);
  assert.equal(c.maxMicroCcd, 15_500_000n);
  assert.equal(c.maxInclusive, false);
});

test('planner: says plainly when it can’t parse or nothing matches', () => {
  assert.equal(plan('hello there', catalog, limits).reason, 'unparsed');
  assert.equal(plan('', catalog, limits).reason, 'unparsed');
  assert.match(plan('what is the weather', catalog, limits).line, /can’t tell what to buy/);
  const none = plan('buy a red under 5 CCD', catalog, limits);
  assert.equal(none.reason, 'no-match');
  assert.equal(none.line, 'Nothing in this shop matches: red, under 5 CCD.');
  assert.equal(plan('buy 6 bottles of red', catalog, limits).reason, 'too-many');
});

test('planner: checks the owner’s limit per payment and per day, and refuses with no limit', () => {
  const over = plan('buy the Old Vine Reserve', catalog, limits);
  assert.equal(over.reason, 'over-payment');
  assert.equal(over.line, 'That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay.');
  assert.deepEqual(over.items, [{ sku: 'red-reserve', qty: 1 }]); // kept, so a misbehaving agent can still try
  assert.equal(plan('buy a red under 20', catalog, { ...limits, spentTodayMicroCcd: 50n * CCD }).reason, 'over-day');
  assert.equal(plan('buy a red under 20', catalog, null).reason, 'no-limit');
  for (const line of [over.line, plan('buy a red under 20', catalog, null).line]) assert.doesNotMatch(line, /instant|first|only|unlinkable|compliant/i);
});

test('wallet payload: the ByteArray type schema serializes to exactly the registry’s parameter bytes', () => {
  const built = {
    sender: 'x', contract_address: { index: 12802, subindex: 0 }, receive_name: 'CIS-8004.setMetadata', suggested_energy: 30000,
    parameter_hex: '080f070000000000000e0000007769746868656c642e6c696d6974020000007b7d',
  };
  const tx = walletTx(built, 'Set the limit');
  assert.equal(tx.type, 'update');
  const bytes = serializeTypeValue(tx.parameter.json, Buffer.from(tx.parameter.schema, 'base64'));
  assert.equal(Buffer.from(bytes.buffer ?? bytes).toString('hex'), built.parameter_hex);
});

test('Agent Card: deterministic bytes, its own URL, the badge and the wallet at creation', () => {
  const input = { agentId: 1865, badge: 'JyP9VGL5iUmknbSqkcn7S', owner: '3c3MhG5fPQMcvGV1R8Hj1waEqZf5kapLSTpXbWTXKGou4smTCZ', wallet: '3vprYkcT6Fwht7JBBSmsvD8SQjm8h37sx3paEtXowLuMhr625V', base: 'https://withheld-omega.vercel.app' };
  const a = cardBytes({ ...input, version: 1 });
  assert.equal(a.sha256, cardBytes({ ...input, version: 1 }).sha256);
  // The hash pinned on chain for Agent 1865 on Dec 7, 2026 (E2E-RESULTS.md): version 1 still reproduces it.
  assert.equal(a.sha256, 'a2fc6bc3c5f0ac20b50c3984b6c54e1b9f9d3581056ecce5b3203a61f8cc31dd');
  const current = JSON.parse(cardBytes(input).bytes);
  assert.doesNotMatch(current.description, /\bonly\b/);
  assert.notEqual(cardBytes(input).sha256, a.sha256);
  const card = JSON.parse(a.bytes);
  assert.equal(card.url, 'https://withheld-omega.vercel.app/cards/1865.json');
  assert.equal(card.name, 'Agent 1865');
  assert.equal(card.capabilities.extensions[0].params.tokenAddress, 'ccd:4221332d34e1694168c2a0c0b3fd0f27/cis-2:JyP9VGL5iUmknbSqkcn7S');
});

test('activity: MetadataSet events decode to key and value; #1799 also reads its older consent key', () => {
  assert.deepEqual(decodeMetadataSet('f30807070000000000001600000073616d6548616e64732e636f6e73656e742e77696e650900000077697468647261776e79c5aa4da2010000'),
    { key: 'sameHands.consent.wine', value: 'withdrawn' });
  assert.deepEqual(consentKeysFor('wine', 1799), ['withheld.consent.wine', 'sameHands.consent.wine']);
  assert.deepEqual(consentKeysFor('wine', 1865), ['withheld.consent.wine']);
});

test('Vercel rewrites reach the product function with the original path', () => {
  assert.equal(productPath({ url: '/api/product?route=api/v1/agents/1865/run' }), '/api/v1/agents/1865/run');
  assert.equal(productPath({ url: '/api/product?route=cards/1865.json' }), '/cards/1865.json');
  assert.equal(productPath({ url: '/shops/wine/catalog' }), '/shops/wine/catalog');
});

const ACCOUNT = '3c3MhG5fPQMcvGV1R8Hj1waEqZf5kapLSTpXbWTXKGou4smTCZ';
const CRED = 'a'.repeat(96);

test('wallet sign-in: valid proof, our sealed challenge, from this account’s credential; nothing stored', async () => {
  const ctx = { tokens: tokenSigner('t'.repeat(64)), store: { put: async () => { throw new Error('no store writes'); }, get: async () => { throw new Error('no store reads'); } } };
  const { challenge, token, credentialStatements } = walletChallenge(ctx, ACCOUNT);
  assert.equal(credentialStatements[0].idQualifier.type, 'cred');
  const answer = (ch) => ({ status: 200, text: JSON.stringify({ challenge: ch, credentialStatements: [{ id: `did:ccd:testnet:cred:${CRED}` }] }) });
  const deps = { verify: async () => answer(challenge), holderOf: async (c) => (c === CRED ? ACCOUNT : undefined) };
  const session = await walletSession(ctx, { account: ACCOUNT, token, presentation: '{}' }, deps);
  assert.equal(session.owner.kind, 'wallet');
  assert.equal(ownerOf(ctx, { headers: { authorization: `Bearer ${session.token}` } }).account, ACCOUNT);
  await assert.rejects(walletSession(ctx, { account: 'X'.repeat(50), token, presentation: '{}' }, deps), /Ask for a sign-in challenge/);
  await assert.rejects(walletSession(ctx, { account: ACCOUNT, token, presentation: '{}' }, { ...deps, holderOf: async () => 'someone else' }), /isn’t from a credential of this account/);
  await assert.rejects(walletSession(ctx, { account: ACCOUNT, token, presentation: '{}' }, { ...deps, verify: async () => ({ status: 400, text: 'bad' }) }), /verifier didn’t accept/);
  await assert.rejects(walletSession(ctx, { account: ACCOUNT, token, presentation: '{}' }, { ...deps, verify: async () => answer('f'.repeat(64)) }), /wasn’t made for this sign-in/);
  assert.throws(() => ownerOf(ctx, { headers: {} }), /Start an owner session/);
  assert.throws(() => ownerOf(ctx, { headers: { authorization: `Bearer ${tokenSigner('u'.repeat(64)).seal('session', { kind: 'wallet', account: ACCOUNT, createdAt: new Date().toISOString() })}` } }), /Start an owner session/);
});

// A request/response pair for the router, without a server.
function call(route, method, path, { body, headers = {} } = {}) {
  const req = new PassThrough();
  Object.assign(req, { method, url: path, headers: { host: 'localhost', ...headers } });
  req.end(body === undefined ? undefined : JSON.stringify(body));
  const res = new PassThrough();
  let status;
  res.writeHead = (s) => { status = s; return res; };
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  return new Promise((resolve) => {
    res.on('finish', () => resolve({ status, body: Buffer.concat(chunks).toString() }));
    route(req, res, path);
  });
}

test('router: plain { line } refusals, and no store operation on any unauthenticated or failed request', async () => {
  const ops = [];
  const base = memoryStore();
  const store = Object.fromEntries(['put', 'get', 'list'].map((op) => [op, (...a) => { ops.push(op); return base[op](...a); }]));
  const ctx = { store, shops: {}, ready: false, missing: ['SH_ID_DEMO_ADULT'], tokens: tokenSigner('t'.repeat(64)), caps: {}, read: async () => { throw new Error('no network in tests'); } };
  const route = productRouter(ctx);
  const cases = [
    ['POST', '/api/v1/owners/demo', { persona: 'adult' }, 503],
    ['POST', '/api/v1/owners/wallet/challenge', { account: 'x' }, 503],
    ['POST', '/api/v1/agents', {}, 401],
    ['POST', '/api/v1/agents/1865/run', { instruction: 'buy a red' }, 401],
    ['POST', '/api/v1/requests/approve', { request: 'forged' }, 401],
    ['POST', '/api/v1/owners/logout', undefined, 401],
    ['GET', '/api/v1/owners/me', undefined, 401],
    ['GET', '/api/v1/agents/1865/receipts', undefined, 401],
    ['GET', '/api/v1/agents/1865/run', undefined, 405],
    ['GET', '/api/v1/nothing', undefined, 404],
    ['GET', '/shops/wine/catalog', undefined, 404],
  ];
  for (const [method, path, body, status] of cases) {
    const out = await call(route, method, path, { body });
    assert.equal(out.status, status, `${method} ${path}`);
    const parsed = JSON.parse(out.body);
    assert.equal(typeof parsed.line, 'string', `${method} ${path} has a line`);
    assert.ok(!('detail' in parsed) && !('message' in parsed), `${method} ${path} has no internal detail`);
  }
  assert.deepEqual(ops, []);
  const forged = await call(route, 'GET', '/api/v1/owners/me', { headers: { authorization: 'Bearer abc.def' } });
  assert.equal(forged.status, 401);
  assert.deepEqual(ops, []);
  const info = await call(route, 'GET', '/api/v1');
  assert.equal(JSON.parse(info.body).ready, false);
  assert.equal(await route({ method: 'GET', url: '/index.html', headers: {} }, {}, '/index.html'), false);
  assert.equal(DEMO_LABEL, 'Demo: a test key proves for a fictional owner');
});

test('one transaction shape: hashes become { hash, ccdexplorer, ccdscan }', () => {
  const h = 'ab'.repeat(32);
  const out = linked({ tx: h, txs: { register: h }, steps: [{ fundTx: h }], walletTx: { type: 'update' }, other: h });
  for (const t of [out.tx, out.txs.register, out.steps[0].fundTx]) assert.deepEqual(Object.keys(t), ['hash', 'ccdexplorer', 'ccdscan']);
  assert.equal(out.other, h);
  assert.deepEqual(out.walletTx, { type: 'update' });
});

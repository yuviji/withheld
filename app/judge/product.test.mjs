// Unit tests for the product backend (lib/product): planner, wallet-owner payloads, Agent Cards, activity decoding,
// wallet sign-in and the router's refusals. No network and no keys: the store is in memory, chain readers are injected.
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { serializeTypeValue } from '../spike/sdk.mjs';
import fs from 'node:fs';
import { memoryStore, storeFromEnv, tokenSigner, upstashStore } from '../../packages/withheld-shop/index.mjs';
import { fakeUpstash } from '../../packages/withheld-shop/test/fake-upstash.mjs';
import { claimIndex, newAccount, sponsorBurst } from './lib/product/accounts.mjs';
import { newestFirst, receiptsOf, recordActivity, sendOrder } from './lib/product/activity.mjs';
import { orderLines } from './lib/product/order-lines.mjs';
import { BudgetExhausted, budgetFor, writeBudget } from './lib/product/budget.mjs';
import { networksReader } from './lib/product/networks.mjs';
import { createRequest } from './lib/product/requests.mjs';
import { MAX_INSTRUCTION } from './lib/product/runner.mjs';
import { decodeMetadataSet, fundingSender } from './lib/product/activity.mjs';
import { agentView, agentWalletAccount, attachWalletAgent, consentKeysFor, treasuryFund, walletsSetIn, walletTx, walletTxsLeft } from './lib/product/agents.mjs';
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
  assert.equal(productPath({ url: '/api/product?route=mcp' }), '/mcp');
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
    ['POST', '/api/v1/owners/new', { persona: 'adult' }, 503],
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
  // The public budget route reads the store at most once a minute per instance, however often it is called.
  ctx.budget = writeBudget(store);
  for (let i = 0; i < 5; i += 1) assert.equal((await call(route, 'GET', '/api/v1/budget')).status, 200);
  assert.deepEqual(ops, ['get']);
  ops.length = 0;
  const info = await call(route, 'GET', '/api/v1');
  assert.equal(JSON.parse(info.body).ready, false);
  assert.equal(JSON.parse(info.body).walletConnectProjectId, null);
  assert.equal(await route({ method: 'GET', url: '/index.html', headers: {} }, {}, '/index.html'), false);
  assert.equal(DEMO_LABEL, 'Owner');
});

test('GET /api/v1 returns the public WalletConnect project id, or null', async () => {
  const ctx = { store: { kind: 'files' }, shops: {}, ready: true, missing: [], plan: { kind: 'rules' }, walletConnectProjectId: 'test-project' };
  const set = JSON.parse((await call(productRouter(ctx), 'GET', '/api/v1')).body);
  assert.equal(set.walletConnectProjectId, 'test-project');
  ctx.walletConnectProjectId = '   ';
  const blank = JSON.parse((await call(productRouter(ctx), 'GET', '/api/v1')).body);
  assert.equal(blank.walletConnectProjectId, '   ', 'the route publishes what the context stored');
  ctx.walletConnectProjectId = null;
  const empty = JSON.parse((await call(productRouter(ctx), 'GET', '/api/v1')).body);
  assert.equal(empty.walletConnectProjectId, null);
});

test('one transaction shape: hashes become { hash, ccdexplorer, ccdscan }', () => {
  const h = 'ab'.repeat(32);
  const out = linked({ tx: h, txs: { register: h }, steps: [{ fundTx: h }], walletTx: { type: 'update' }, other: h });
  for (const t of [out.tx, out.txs.register, out.steps[0].fundTx]) assert.deepEqual(Object.keys(t), ['hash', 'ccdexplorer', 'ccdscan']);
  assert.equal(out.other, h);
  assert.deepEqual(out.walletTx, { type: 'update' });
});

// A stand-in identity: addresses are labels, nothing is derived.
const fakeIdentity = (max = 20) => ({ name: 'test-id', maxAccounts: max, addressOf: (i) => `addr-${i}` });
const noGlobal = async () => ({});

test('claimIndex: next free index past the chain and the claims, skip list and reserve', async () => {
  const store = memoryStore();
  const onChain = new Set(['addr-1', 'addr-2', 'addr-3']);
  const opts = { globalContext: noGlobal, exists: async (a) => onChain.has(a) };
  assert.equal(await claimIndex(fakeIdentity(), store, 'x', opts), 4);
  assert.equal(await claimIndex(fakeIdentity(), memoryStore(), 'x', { ...opts, skip: [4, 5] }), 6);
  // A fresh instance (new store object, same records) finds the top from the claim records.
  const copy = memoryStore();
  await copy.put('accounts/test-id/0004', { index: 4, at: new Date().toISOString() });
  assert.equal(await claimIndex(fakeIdentity(), copy, 'x', opts), 5);
  // A full day of claims does not stop the owner's next index.
  const day = memoryStore();
  for (let i = 1; i <= 40; i += 1) await day.put(`accounts/test-id/${String(i).padStart(4, '0')}`, { index: i, at: new Date().toISOString() });
  assert.equal(await claimIndex(fakeIdentity(80), day, 'x', { globalContext: noGlobal, exists: async () => false }), 41);
  // Reserve: with 20 accounts and a reserve of 17, index 4 leaves 16: refused.
  await assert.rejects(claimIndex(fakeIdentity(20), memoryStore(), 'x', { ...opts, reserve: 17 }), /keep the rest for judges/);
});

test('sponsor burst: past the minute limit the treasury send is skipped, with no line', async () => {
  let t = 1_000_000;
  const burst = sponsorBurst({ perMinute: 2, now: () => t });
  assert.equal(burst.allow({ ip: '10.0.0.1' }), true);
  assert.equal(burst.allow({ ip: '10.0.0.1' }), true);
  assert.equal(burst.allow({ ip: '10.0.0.1' }), false);
  assert.equal(burst.allow({ ip: '10.0.0.2' }), true);
  assert.equal(burst.allow({ identity: 'treasury-a' }), true);
  assert.equal(burst.allow({ identity: 'treasury-a' }), true);
  assert.equal(burst.allow({ identity: 'treasury-a' }), false);
  assert.equal(burst.allow({ identity: 'treasury-b' }), true);
  t += 60_000;
  assert.equal(burst.allow({ ip: '10.0.0.1', identity: 'treasury-a' }), true);
  const treasury = { address: 'T' };
  const sent = [];
  const why = [];
  const gate = sponsorBurst({ perMinute: 1, now: () => 9_000 });
  const deps = () => ({
    balanceOf: async () => 10_000_000_000n,
    receivedFrom: async () => false,
    send: async (_t, w) => { sent.push(w); return 'ab'.repeat(32); },
    store: memoryStore(),
    onSkip: (w) => why.push(w),
  });
  assert.equal(await treasuryFund({ treasury, wallet: 'W1', burst: gate, ip: '9.9.9.9' }, deps()), 'ab'.repeat(32));
  assert.equal(await treasuryFund({ treasury, wallet: 'W2', burst: gate, ip: '9.9.9.9' }, deps()), null);
  assert.deepEqual(why, ['burst']);
  assert.deepEqual(sent, ['W1']);
  assert.equal(why.every((w) => w === 'burst'), true);
});

test('fundingSender names the owner and the treasury, else gives the full address', () => {
  const owner = '3'.repeat(50), treasury = '4'.repeat(50), other = '5'.repeat(50);
  assert.equal(fundingSender(owner, { owner, treasury }), 'its owner');
  assert.equal(fundingSender(treasury, { owner, treasury }), 'the treasury');
  assert.equal(fundingSender(other, { owner, treasury }), other);
  assert.equal(fundingSender(other, { owner }), other);
  assert.equal(fundingSender(undefined, { owner: undefined, treasury: undefined }), 'an unknown account');
});

test('treasuryFund: once per wallet, above the floor', async () => {
  const treasury = { address: 'T' };
  const sent = [];
  const deps = (over = {}) => ({
    balanceOf: async () => 10_000_000_000n, receivedFrom: async () => false, bump: async () => {}, send: async (t, w, a) => { sent.push([w, a]); return 'h'.repeat(64); }, store: memoryStore(), ...over,
  });
  assert.equal(await treasuryFund({ treasury, wallet: 'W', perHour: 10 }, deps()), 'h'.repeat(64));
  assert.deepEqual(sent, [['W', 50_000_000n]]);
  const why = [];
  const onSkip = (w) => why.push(w);
  assert.equal(await treasuryFund({ treasury, wallet: 'W', perHour: 10 }, deps({ receivedFrom: async () => true, onSkip })), null);
  assert.equal(await treasuryFund({ treasury, wallet: 'W', perHour: 10 }, deps({ receivedFrom: async () => { throw new Error('x'); }, onSkip })), null);
  assert.equal(await treasuryFund({ treasury: null, wallet: 'W', perHour: 10 }, deps({ onSkip })), null);
  assert.equal(await treasuryFund({ treasury, wallet: 'W', perHour: 10 }, deps({ send: async () => { throw new Error('x'); }, onSkip })), null);
  assert.deepEqual(why, ['funded', 'unfunded', 'unfunded', 'unfunded'], 'a finish run after a funding says nothing; every other skip tells the owner to send test CCD');
  assert.equal(await treasuryFund({ treasury, wallet: 'W', perHour: 10 }, deps({ balanceOf: async () => 1_999_000_000n })), null);
  assert.equal(await treasuryFund({ treasury: null, wallet: 'W', perHour: 10 }, deps()), null);
  assert.equal(sent.length, 1);
  // Two attach calls back to back, before the first transfer is final (the chain history still shows none): one send.
  const store = memoryStore();
  const twice = [];
  const first = await treasuryFund({ treasury, wallet: 'W2', perHour: 10 }, deps({ store }));
  const second = await treasuryFund({ treasury, wallet: 'W2', perHour: 10 }, deps({ store, onSkip: (w) => twice.push(w) }));
  assert.equal(first, 'h'.repeat(64));
  assert.equal(second, null);
  assert.deepEqual(twice, ['funded']);
  assert.equal(sent.filter(([w]) => w === 'W2').length, 1);
});

test('attach: the bind and the pin the registry already shows aren’t asked for again', async () => {
  const card = { url: 'https://x/cards/7.json', sha256: 'ab'.repeat(32) };
  const built = { parameter_hex: '00', sender: 'O', contract_address: { index: 1, subindex: 0 }, receive_name: 'CIS-8004.x', suggested_energy: 1 };
  const left = (record) => walletTxsLeft({ read: async () => record }, 7, { wallet: 'W', card, setWallet: built, setUri: built }).then((l) => l.map((t) => t.label));
  assert.deepEqual(await left({ agent_wallet: null, agent_uri: null }), ['Set up the spending wallet', 'Save on-chain']);
  assert.deepEqual(await left({ agent_wallet: 'W', agent_uri: null }), ['Save on-chain']);
  assert.deepEqual(await left({ agent_wallet: 'W', agent_uri: card.url, metadata_hash_hex: card.sha256 }), []);
  assert.deepEqual(await left({ agent_wallet: 'W', agent_uri: card.url, metadata_hash_hex: 'cd'.repeat(32) }), ['Save on-chain'], 'another card under the same URL is pinned again');
});

test('attach: a register that can never be finished answers a code, so the owner page offers Create agent again', async () => {
  const at = new Date().toISOString();
  const codeOf = (opened, body) => attachWalletAgent({ tokens: { open: () => opened } }, { account: 'A' }, body).catch((e) => e.code);
  assert.equal(await codeOf(null, { reservation: 'r', txHash: 'a'.repeat(64) }), 'mismatch');
  assert.equal(await codeOf({ owner: 'B', at }, { reservation: 'r', txHash: 'a'.repeat(64) }), 'mismatch');
  assert.equal(await codeOf({ owner: 'A', at }, { reservation: 'r', txHash: 'nope' }), 'mismatch');
});

test('write budget: leases count against the month and the hour, and a spent budget refuses plainly', async () => {
  const store = memoryStore();
  const b = writeBudget(store, { monthCap: 20, hourCap: 13, lease: 5 });
  for (let i = 0; i < 10; i += 1) await b.spend();
  assert.equal((await b.state()).month, 12); // two leases of 5, plus one write each for the lease
  await assert.rejects(async () => { for (let i = 0; i < 10; i += 1) await b.spend(); }, BudgetExhausted);
  const c = writeBudget(memoryStore(), { monthCap: 100, hourCap: 100 });
  await c.bump('treasury fundings', 2);
  await c.bump('treasury fundings', 2);
  await assert.rejects(c.bump('treasury fundings', 2), /most treasury fundings this hour/);
});

test('write budget: the day cap holds on both backends; Redis counters are atomic and cost one request per lease', async () => {
  const day = writeBudget(memoryStore(), { monthCap: 1000, dayCap: 12, hourCap: 1000, lease: 5 });
  for (let i = 0; i < 10; i += 1) await day.spend();
  await assert.rejects(day.spend(), /Live runs are paused for now/);
  const fake = fakeUpstash();
  const redis = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl });
  assert.deepEqual(budgetFor(redis, {}), { monthCap: 60000, dayCap: 3000, hourCap: 600, lease: 5 });
  assert.equal(budgetFor(memoryStore(), { WITHHELD_WRITES_PER_DAY: '50' }).dayCap, 50);
  const b = writeBudget(redis, { monthCap: 100, dayCap: 10, hourCap: 100, lease: 5 });
  assert.equal(b.kind, 'redis-counters');
  for (let i = 0; i < 10; i += 1) await b.spend();
  assert.equal(fake.stats.calls, 2);
  await assert.rejects(b.spend(), BudgetExhausted);
  assert.equal((await b.state()).day, 15); // the refused lease stays counted
  await b.bump('treasury fundings', 1);
  await assert.rejects(b.bump('treasury fundings', 1), /most treasury fundings this hour/);
});

test('router: a spent budget or a store over quota answers 503 with the paused line and the recorded run', async () => {
  const tokens = tokenSigner('t'.repeat(64));
  const session = tokens.seal('session', { kind: 'wallet', label: 'x', account: ACCOUNT, credId: CRED, createdAt: new Date().toISOString() });
  const auth = { authorization: `Bearer ${session}` };
  const base = memoryStore();
  const ctx = { store: { ...base, put: async () => { throw new BudgetExhausted('x'); } }, shops: {}, ready: true, missing: [], tokens, caps: {}, read: async () => { throw new Error('no network'); } };
  const out = await call(productRouter(ctx), 'POST', '/api/v1/owners/logout', { headers: auth });
  assert.equal(out.status, 503);
  assert.deepEqual(JSON.parse(out.body), { line: 'Live runs are paused for now. Watch the recorded run:', code: 'budget', recordedUrl: '/judge' });
  const fake = fakeUpstash({ failWith: 'ERR max requests limit exceeded' });
  const quota = { ...ctx, store: upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl }) };
  const out2 = await call(productRouter(quota), 'POST', '/api/v1/owners/logout', { headers: auth });
  assert.equal(out2.status, 503);
  assert.equal(JSON.parse(out2.body).code, 'store');
});

test('router: with Redis, write caps are shared across instances', async () => {
  const fake = fakeUpstash();
  const store = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl });
  const tokens = tokenSigner('t'.repeat(64));
  const ctx = { store, shops: {}, ready: true, missing: [], tokens, caps: {}, read: async () => { throw new Error('no network'); } };
  const session = tokens.seal('session', { kind: 'wallet', label: 'x', account: ACCOUNT, credId: CRED, createdAt: new Date().toISOString() });
  const auth = { authorization: `Bearer ${session}` };
  // 30 writes per owner per 10 minutes: 15 on each of two instances pass, the 31st is refused on either.
  const a = productRouter(ctx);
  const b = productRouter(ctx);
  for (let i = 0; i < 15; i += 1) {
    assert.equal((await call(a, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth })).status, 400);
    assert.equal((await call(b, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth })).status, 400);
  }
  assert.equal((await call(a, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth })).status, 429);
});

test('activity: approve or decline replays write nothing once the request is answered', async () => {
  let puts = 0;
  const base = memoryStore();
  const ctx = { store: { ...base, put: (...a) => { puts += 1; return base.put(...a); } } };
  await recordActivity(ctx, 7, { kind: 'waiting', requestId: 'req-1', line: 'Waiting' });
  await recordActivity(ctx, 7, null, { resolves: 'req-1' });
  assert.equal(puts, 2);
  await recordActivity(ctx, 7, null, { resolves: 'req-1' });
  await recordActivity(ctx, 7, { kind: 'declined', line: 'x' }, { resolves: 'req-1' });
  await recordActivity(ctx, 7, { kind: 'refused', line: 'x' }, { resolves: 'req-unknown' });
  assert.equal(puts, 2);
  const { items } = await base.get('activity/7');
  assert.equal(items.length, 1);
  assert.equal(items[0].resolved.status, 'approved');
});

test('storeFromEnv: on Vercel without a Blob token there is no store, never a temp directory', async () => {
  const s = await storeFromEnv({ VERCEL: '1' });
  assert.equal(s.kind, 'unavailable');
  await assert.rejects(s.put('a', {}), /no shared store/);
  assert.equal((await storeFromEnv({ WITHHELD_STORE_DIR: fs.mkdtempSync('/tmp/wh-test-') })).kind, 'files');
});

test('logout: honoured by a second instance on its next write, and an unreadable store fails closed', async () => {
  const shared = memoryStore();
  const tokens = tokenSigner('t'.repeat(64));
  const ctx = (store) => ({ store, shops: {}, ready: true, missing: [], tokens, caps: {}, read: async () => { throw new Error('no network'); } });
  const session = tokens.seal('session', { kind: 'wallet', label: 'x', account: ACCOUNT, credId: CRED, createdAt: new Date().toISOString() });
  const auth = { authorization: `Bearer ${session}` };
  const a = productRouter(ctx(shared));
  const b = productRouter(ctx(shared));
  // b has seen the session work (a read).
  assert.equal((await call(b, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth })).status, 400);
  assert.equal((await call(a, 'POST', '/api/v1/owners/logout', { headers: auth })).status, 200);
  // b's next write checks the shared list.
  assert.equal((await call(b, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth })).status, 401);
  const broken = { ...memoryStore(), get: async () => { throw new Error('BlobServiceNotAvailable'); } };
  const c = productRouter(ctx(broken));
  const out = await call(c, 'POST', '/api/v1/requests/decline', { body: { request: 'forged' }, headers: auth });
  assert.equal(out.status, 503);
  assert.match(JSON.parse(out.body).line, /Couldn’t check this session/);
});

test('request tokens: a 280-character instruction fits; a longer one is refused before any token is made', () => {
  const tokens = tokenSigner('t'.repeat(64));
  const ctx = { tokens, shops: { wine: { policy: { name: 'Demo wine shop', fact: '21 or older' } } } };
  const shopRequest = { challenge: 'c'.repeat(64), token: 'x'.repeat(700), credentialStatements: [{ idQualifier: { type: 'cred', issuers: [0] }, statement: [{ type: 'AttributeInRange', attributeTag: 'dob', lower: '18000101', upper: '20051208' }] }] };
  const r = createRequest(ctx, { agentId: 1882, owner: ACCOUNT, shopKey: 'wine', shopRequest, instruction: 'x'.repeat(MAX_INSTRUCTION) });
  assert.ok(r.token.length < 8192 * 0.6, `request token ${r.token.length}`);
  assert.equal(MAX_INSTRUCTION, 280);
});

test('agent wallets: never the treasury’s or the sponsor’s index; a revoked agent’s wallet must be in its AgentWalletSet history', async () => {
  const history = { events: [{ event_name: 'AgentWalletSet', payload: { raw_hex: `f508${'00'.repeat(8)}01${'11'.repeat(32)}${'00'.repeat(8)}` } }] };
  const [addr] = walletsSetIn(history);
  assert.equal(typeof addr, 'string');
  const ctx = { ids: {}, reservedAgentIndexes: [0, 3], read: async () => history };
  assert.equal(await agentWalletAccount(ctx, { walletIndex: 0, wallet: 'anything', status: 'Active' }), null);
  assert.equal(await agentWalletAccount(ctx, { walletIndex: 3, wallet: null, status: 'Revoked' }), null);
});

test('networks: testnet and mainnet read through the same reader, read-only, cached, plain refusal on failure', async () => {
  const calls = [];
  let clock = 1_000_000;
  const answers = {
    contract_info: (n) => ({ network_name: `Concordium ${n}`, cis8004_contract: { index: n === 'mainnet' ? 10082 : 12802, subindex: 0 } }),
    network_status: () => ({ latest_block_height: 55264569 }),
    list_agents: (n) => ({ total: n === 'mainnet' ? 5820 : 1921, agents: [{ token_id: 0, status: 'Active', registered_at: '2026-05-27T13:50:50.532+00:00', agent_uri: '"><img src=x onerror=alert(1)>' }] }),
  };
  let failMainnet = false;
  const readerFor = (network) => async (tool, args) => {
    calls.push([network, tool]);
    if (network === 'mainnet' && failMainnet) throw new Error('registry down: secret detail');
    return answers[tool](network, args);
  };
  const ctx = { shops: {}, ready: false, missing: [], store: memoryStore(), tokens: tokenSigner('t'.repeat(64)), caps: {}, networks: networksReader({ readerFor, now: () => clock }) };
  const route = productRouter(ctx);
  const get = async () => { const out = await call(route, 'GET', '/api/v1/networks'); return { status: out.status, body: JSON.parse(out.body) }; };

  const first = await get();
  assert.equal(first.status, 200);
  assert.equal(first.body.readOnly, true);
  assert.equal(first.body.networks.mainnet.registry.index, 10082);
  assert.equal(first.body.networks.testnet.registry.index, 12802);
  assert.equal(first.body.networks.mainnet.agents, 5820);
  assert.equal(first.body.networks.mainnet.readOnly, true);
  assert.deepEqual(first.body.networks.mainnet.firstAgent, { tokenId: 0, status: 'Active', registeredAt: '2026-05-27T13:50:50.532+00:00' });
  assert.ok(!JSON.stringify(first.body).includes('onerror'), 'an agent’s own text is never passed on');
  assert.ok(calls.every(([, tool]) => ['contract_info', 'network_status', 'list_agents'].includes(tool)), 'only reads');
  assert.equal(calls.length, 6);

  clock += 30_000;
  await get();
  assert.equal(calls.length, 6, 'cached within the TTL');
  clock += 2 * 60_000;
  await get();
  assert.equal(calls.length, 9, 'testnet re-read after a minute, mainnet kept five');
  clock += 4 * 60_000;
  failMainnet = true;
  const failed = await get();
  assert.equal(failed.status, 200);
  assert.equal(failed.body.networks.testnet.registry.index, 12802);
  assert.deepEqual(Object.keys(failed.body.networks.mainnet).sort(), ['line', 'network', 'readOnly']);
  assert.ok(!JSON.stringify(failed.body).includes('secret'));

  const down = productRouter({ ...ctx, networks: async () => ({ readOnly: true, networks: { testnet: { line: 'x.' }, mainnet: { line: 'x.' } } }) });
  const both = await call(down, 'GET', '/api/v1/networks');
  assert.equal(both.status, 503);
  assert.deepEqual(Object.keys(JSON.parse(both.body)).sort(), ['code', 'line']);
});

// One agent, one hand: the wallet's public key comes from its own on-chain credential, in AgentView and in the receipts.
test('agent view and receipts: the hand is drawn from the wallet’s on-chain public key, never an address stand-in', async () => {
  const WALLET = '3YTnPsquKnx6ZFZE8MaY5jxxBn4qFtTXkWnPUpC1wyAbUWTbr'.padEnd(50, 'x');
  const KEY = 'ab'.repeat(32);
  const asked = [];
  const read = async (tool) => ({
    agent_of: { owner_account: 'owner', agent_wallet: WALLET, agent_uri: null },
    is_active: { exists: true, status: 'Active' },
    token_address: { token_address: 'JyP9Xtest' },
  }[tool] ?? null);
  const ctx = { read, shops: {}, accountKey: async (a) => { asked.push(a); return KEY; } };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 404 }); // the wallet proxy: no balance, no transfers
  try {
    const view = await agentView(ctx, 7);
    assert.equal(view.walletPublicKey, KEY);
    assert.deepEqual(asked, [WALLET]);
    assert.equal((await agentView({ ...ctx, accountKey: async () => { throw new Error('node down'); } }, 7)).walletPublicKey, null, 'an unreadable key is null, not a guess');
    assert.equal((await agentView({ read, shops: {} }, 7)).walletPublicKey, null);
    const transfer = { transactionHash: 'h'.repeat(64), blockTime: 1, details: { transferSource: WALLET, type: 'transferWithMemo', outcome: 'success', transferDestination: 'SHOP', transferAmount: '18000000' } };
    globalThis.fetch = async (url) => (String(url).includes('accTransactions')
      ? new Response(JSON.stringify({ transactions: [transfer] }), { status: 200 }) : new Response('{}', { status: 404 }));
    const shop = { key: 'wine', sponsor: 'SHOP', sponsorPublicKey: 'cd'.repeat(32), policy: { name: 'Demo wine shop' } };
    const [receipt] = await receiptsOf({ ...ctx, shops: { wine: shop } }, view);
    assert.equal(receipt.agentPublicKey, KEY);
    assert.equal(receipt.sponsorPublicKey, 'cd'.repeat(32));
    const [fromChain] = await receiptsOf({ ...ctx, shops: { wine: shop } }, { ...view, walletPublicKey: null });
    assert.equal(fromChain.agentPublicKey, KEY, 'a view without a key asks the chain');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('newAccount: a refused credential is said as a retry, and the next attempt’s line carries it so it stays readable', async () => {
  const identity = { name: 'owner', maxAccounts: 200, addressOf: (i) => `addr${i}` };
  const steps = [];
  const deployed = [];
  const out = await newAccount(identity, memoryStore(), 'test', {
    onStep: (e) => steps.push([e.status, e.label]),
    exists: async () => false, globalContext: async () => ({}),
    deploy: async (_id, i) => {
      deployed.push(i);
      if (deployed.length === 1) throw new Error('node said no');
      return { address: `addr${i}`, credId: 'c', hash: 'h' };
    },
    wait: async () => {},
  });
  assert.equal(out.credIndex, deployed[1]);
  assert.deepEqual(steps.map((s) => s[0]), ['started', 'retry', 'started', 'done']);
  assert.match(steps[1][1], new RegExp(`Credential ${deployed[0]} wasn’t accepted`));
  assert.equal(steps[2][1], `New testnet account (credential ${deployed[1]}; ${deployed[0]} was refused)`);
});

test('receipt read-back: a co-signed payment’s lines are saved under its transaction hash before pay answers, and come back only for that hash', async () => {
  const store = memoryStore();
  const hash = 'a'.repeat(64);
  const lines = [{ sku: 'red-ridge', name: 'Ridge Line Red 2019', qty: 1, priceCcd: '18', subtotalCcd: '18' }];
  const base = { key: 'wine', pay: async () => ({ status: 200, body: { id: hash, lines } }), receipt: async (h) => (h === 'unknown' ? null : { id: h, memo: `agent 1933 wine ${'b'.repeat(32)}`, lines: null }) };
  const shop = orderLines(store, 'wine').wrap(base);
  assert.equal((await shop.receipt(hash)).lines, null, 'nothing recorded yet');
  assert.equal((await shop.pay({})).status, 200);
  assert.deepEqual((await shop.receipt(hash)).lines, lines, 'saved by the time pay returned');
  assert.equal((await shop.receipt('c'.repeat(64))).lines, null, 'a copied memo on another transfer gets no lines');
  assert.equal(await shop.receipt('unknown'), null);
  const refused = orderLines(memoryStore(), 'wine').wrap({ ...base, pay: async () => ({ status: 403, body: { id: hash, lines } }) });
  await refused.pay({});
  assert.equal((await refused.receipt(hash)).lines, null, 'only a 200 saves');
  const known = '6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d';
  assert.equal((await shop.receipt(known)).lines[0].name, 'Ridge Line Red 2019', 'the landing’s recorded receipt names its item');
  const down = orderLines({ put: async () => { throw new Error('store down'); }, get: async () => { throw new Error('store down'); } }, 'wine');
  assert.equal((await down.wrap(base).pay({})).status, 200, 'a store that throws never fails the payment');
  assert.equal((await down.wrap(base).receipt(hash)).lines, null);
  const slow = orderLines({ put: () => new Promise(() => {}), get: async () => null }, 'wine', { waitMs: 30 });
  const t0 = Date.now();
  assert.equal((await slow.wrap(base).pay({})).status, 200);
  assert.ok(Date.now() - t0 < 1000, 'a store that never answers is waited on only briefly');
});

test('receipt read-back: the hands’ keys and signatures of a co-signed payment are kept under its hash and come back only when they name the chain’s signers', async () => {
  const hash = 'a'.repeat(64);
  const hands = { agentPublicKey: 'a1'.repeat(32), paymentSigHex: 'b2'.repeat(64), sponsorPublicKey: 'c3'.repeat(32), sponsorSigHex: 'd4'.repeat(64) };
  const chain = (over = {}) => ({ id: hash, lines: null, signaturesRecovered: false, agentPublicKey: hands.agentPublicKey, sponsorPublicKey: hands.sponsorPublicKey, paymentSigHex: null, sponsorSigHex: null, ...over });
  const base = (body) => ({ key: 'wine', pay: async () => ({ status: 200, body }), receipt: async () => chain() });
  const shop = orderLines(memoryStore(), 'wine').wrap(base({ id: hash, lines: null, ...hands }));
  assert.equal((await shop.receipt(hash)).sponsorSigHex, null, 'nothing kept yet');
  await shop.pay({});
  const back = await shop.receipt(hash);
  assert.equal(back.paymentSigHex, hands.paymentSigHex);
  assert.equal(back.sponsorSigHex, hands.sponsorSigHex);
  assert.equal(back.signaturesRecovered, true);
  const other = orderLines(memoryStore(), 'wine').wrap({ ...base({ id: hash, ...hands }), receipt: async () => chain({ sponsorPublicKey: 'ee'.repeat(32) }) });
  await other.pay({});
  assert.equal((await other.receipt(hash)).sponsorSigHex, null, 'a different shop key gets none of them');
  for (const missing of ['agentPublicKey', 'sponsorPublicKey']) {
    const unread = orderLines(memoryStore(), 'wine').wrap({ ...base({ id: hash, lines: null, ...hands }), receipt: async () => chain({ [missing]: null }) });
    await unread.pay({});
    assert.equal((await unread.receipt(hash)).sponsorSigHex, null, `a chain read without ${missing} keeps no kept signatures`);
  }
  const partial = orderLines(memoryStore(), 'wine').wrap(base({ id: hash, lines: null, agentPublicKey: hands.agentPublicKey, sponsorSigHex: hands.sponsorSigHex }));
  await partial.pay({});
  assert.equal((await partial.receipt(hash)).sponsorSigHex, null, 'all four values or none are kept');
});

test('receipt read-back: an ID check is kept as two hashes and its links are rebuilt, including when lines and signatures are already on the receipt', async () => {
  const hash = 'e'.repeat(64);
  const request = 'a'.repeat(64);
  const record = 'b'.repeat(64);
  const lines = [{ sku: 'red-ridge', name: 'Ridge Line Red 2019', qty: 1, priceCcd: '18', subtotalCcd: '18' }];
  const audit = {
    id: 'wine-1933-aaaaaaaaaaaa',
    request: { hash: request, ccdexplorer: 'https://evil.example/request' },
    record: { hash: record, ccdexplorer: 'https://evil.example/record' },
  };
  const chain = { id: hash, lines, signaturesRecovered: true };
  const shop = orderLines(memoryStore(), 'wine').wrap({
    pay: async () => ({ status: 200, body: { id: hash, lines, audit } }),
    receipt: async () => chain,
  });
  assert.equal((await shop.receipt(hash)).audit, undefined);
  await shop.pay({});
  const back = await shop.receipt(hash);
  assert.equal(back.audit.record.hash, record);
  assert.equal(back.audit.record.ccdexplorer, `https://ccdexplorer.io/testnet/transaction/${record}`);
  assert.equal(back.audit.request.ccdscan, `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${request}`);
  assert.equal(JSON.stringify(back.audit).includes('evil.example'), false);
  const only = orderLines(memoryStore(), 'wine').wrap({
    pay: async () => ({ status: 200, body: { id: hash, audit: { request, record } } }),
    receipt: async () => ({ id: hash, lines: null }),
  });
  await only.pay({});
  assert.equal((await only.receipt(hash)).audit.id, undefined);
  assert.equal((await only.receipt(hash)).audit.record.hash, record);
  const refused = orderLines(memoryStore(), 'wine').wrap({
    pay: async () => ({ status: 403, body: { id: hash, audit } }),
    receipt: async () => ({ id: hash, lines: null }),
  });
  await refused.pay({});
  assert.equal((await refused.receipt(hash)).audit, undefined);
  const poisoned = memoryStore();
  await poisoned.put(`order-lines/wine-${hash}`, { lines: null, audit: { request: 'https://evil.example/a', record: 'https://evil.example/b' } });
  const read = orderLines(poisoned, 'wine').wrap({ receipt: async () => ({ id: hash, lines: null }) });
  assert.equal((await read.receipt(hash)).audit, undefined);
});

test('activity: items from one block come newest first by send order (bound, pinned, funded -> funded, pinned, bound)', () => {
  const at = '2026-12-07T09:06:45.033Z';
  const history = [{ tx_hash: 'reg', event_index: 0 }, { tx_hash: 'bind', event_index: 0 }, { tx_hash: 'pin', event_index: 0 }];
  const transfers = [{ transactionHash: 'fund2' }, { transactionHash: 'fund1' }]; // newest first, as the wallet proxy lists them
  const items = [
    { id: 'pin:0', at }, { id: 'fund1', at }, { id: 'bind:0', at }, { id: 'reg:0', at: '2026-12-07T09:06:39.033Z' }, { id: 'fund2', at },
    { id: 'act-1', at },
  ];
  const stored = [{ id: 'act-1' }];
  const sorted = sendOrder(items, { history, transfers, stored }).sort(newestFirst).map((i) => i.id);
  assert.deepEqual(sorted, ['act-1', 'fund2', 'fund1', 'pin:0', 'bind:0', 'reg:0']);
  const again = sendOrder([...items].reverse(), { history, transfers, stored }).sort(newestFirst).map((i) => i.id);
  assert.deepEqual(again, sorted, 'the input order never decides');
});

test('attach: a reservation over an hour old is refused with code expired, so the owner page can say the agent can no longer be finished', async () => {
  const ctx = { tokens: { open: () => ({ owner: 'A', walletIndex: 1, at: new Date(Date.now() - 3601_000).toISOString() }) } };
  const err = await attachWalletAgent(ctx, { account: 'A' }, { reservation: 'r', txHash: 'a'.repeat(64) }).catch((e) => e);
  assert.equal(err.status, 400);
  assert.equal(err.code, 'expired');
  assert.equal(err.message, 'This reservation expired. Start the agent again.');
});

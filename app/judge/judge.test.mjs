// Unit tests for the judge path on recorded answers: no network, no keys. Run: node --test (in app/judge).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { blockTimeOf } from './lib/block-time.mjs';
import { AGENTS, ccdexplorerTx, FUNDS_FLOOR_CCD, KEY_ENV, SHOP, txLinks } from './lib/config.mjs';
import { consentKey, registryConsent } from './lib/consent.mjs';
import { fundsGuard } from './lib/funds.mjs';
import { runHandler, stateHandler } from './lib/handlers.mjs';
import { accountCreatedBy, chainHolderOf, ownerLookup } from './lib/holder.mjs';
import { loadKeys } from './lib/keys.mjs';
import { LIMITS, lockFrom, memoryLock } from './lib/lock.mjs';
import { memoMatches, memoOf, memoText } from './lib/pay.mjs';
import { readRecorded } from './lib/recorded.mjs';
import { checkLabels, labelled, plainReason } from './lib/run.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('./fixtures/recorded.json', import.meta.url), 'utf8'));
const NO_FOLDER = { folder: '/nonexistent' };

// A Node response stand-in: records the head and everything written.
function fakeRes() {
  const res = {
    status: null, headers: null, chunks: [], writableEnded: false, headersSent: false,
    writeHead(status, headers) {
      Object.assign(res, { status, headers, headersSent: true });
      return res;
    },
    write(chunk) {
      res.chunks.push(String(chunk));
      return true;
    },
    end(chunk) {
      if (chunk) res.chunks.push(String(chunk));
      res.writableEnded = true;
    },
    text: () => res.chunks.join(''),
    json: () => JSON.parse(res.text()),
    lines: () => res.text().trim().split('\n').map((l) => JSON.parse(l)),
  };
  return res;
}
function fakeReq(method, body, headers = {}) {
  const req = new PassThrough();
  Object.assign(req, { method, headers, socket: { remoteAddress: '203.0.113.7' } });
  req.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body));
  return req;
}
const recordedRead = async (tool, { token_id: id }) => {
  if (tool === 'is_active') return recorded.registry[`is_active_${id}`];
  throw new Error(`unexpected ${tool}`);
};
const liveKeys = { ok: true, keys: { proofs: {}, agentKeys: {}, shopKeys: {} } };
const funded = { check: async () => ({ ok: true, reason: null }) };
const ctxWith = (over = {}) => ({
  keys: liveKeys, lock: memoryLock(), funds: funded, read: recordedRead, recorded: () => [], run: async () => {}, ...over,
});
const LOW_SHOP = 'The shop’s test CCD is running low; showing recorded runs until it’s topped up.';
const lowFunds = { check: async () => ({ ok: false, reason: LOW_SHOP }) };
const post = (owner = 'owner') => fakeReq('POST', { shop: 'wine', owner });

test('state: no keys means recorded runs only, with a plain reason', async () => {
  const res = fakeRes();
  const runs = [{ id: 'r1', recorded: true, at: '2026-12-06T23:20:27.710Z' }];
  await stateHandler(fakeReq('GET'), res, ctxWith({ keys: { ok: false, missing: [KEY_ENV.shopWine] }, recorded: () => runs }));
  const body = res.json();
  assert.equal(res.status, 200);
  assert.equal(body.live, false);
  assert.match(body.liveReason, /recorded runs only/);
  assert.equal(body.busy, false);
  assert.deepEqual(body.recorded, runs);
  assert.deepEqual(body.shop, { id: 'wine', name: 'Judge shop', asks: '21 or older', amount: '1.00', currency: 'CCD', sponsor: SHOP.sponsor });
});

test('state: agents carry the registry status read live (recorded answers)', async () => {
  const res = fakeRes();
  await stateHandler(fakeReq('GET'), res, ctxWith());
  const { live, liveReason, agents } = res.json();
  assert.equal(live, true);
  assert.equal(liveReason, null);
  assert.deepEqual(agents.map((a) => [a.key, a.agentId, a.name, a.status]), [['owner', 1799, 'Agent 1799', 'Active'], ['owner2', 1849, 'Agent 1849', 'Active']]);
  assert.equal(agents[0].badge, 'JyP9U26JEmrW2MmEkefbm');
  assert.ok(agents.every((a) => !Number.isNaN(Date.parse(a.statusReadAt))));
});

test('state: an unreadable registry is status null, never a guess', async () => {
  const res = fakeRes();
  await stateHandler(fakeReq('GET'), res, ctxWith({ read: async () => { throw new Error('down'); } }));
  assert.deepEqual(res.json().agents.map((a) => a.status), [null, null]);
});

test('state: busy while another run holds the lock', async () => {
  const lock = memoryLock();
  await lock.acquire();
  const res = fakeRes();
  await stateHandler(fakeReq('GET'), res, ctxWith({ lock }));
  assert.equal(res.json().busy, true);
});

test('run: wrong method and bad bodies are refused before anything runs', async () => {
  let ran = 0;
  const run = async () => { ran += 1; };
  for (const [method, body, status] of [['GET', undefined, 405], ['POST', 'not json', 400], ['POST', { shop: 'rail', owner: 'owner' }, 400],
    ['POST', { shop: 'wine', owner: 'toString' }, 400], ['POST', 'x'.repeat(2000), 400]]) {
    const res = fakeRes();
    await runHandler(fakeReq(method, body), res, ctxWith({ run }));
    assert.equal(res.status, status, `${method} ${String(body).slice(0, 30)}`);
  }
  assert.equal(ran, 0);
});

test('run: a host without keys answers 503 and runs nothing', async () => {
  const res = fakeRes();
  await runHandler(fakeReq('POST', { shop: 'wine', owner: 'owner' }), res, ctxWith({ keys: { ok: false, missing: [] }, run: async () => assert.fail('ran') }));
  assert.equal(res.status, 503);
  assert.equal(res.json().live, false);
});

test('run: streams NDJSON from the run, then frees the lock', async () => {
  const lock = memoryLock();
  const seen = [];
  const run = async (owner, { keys, emit }) => {
    seen.push(owner, keys);
    emit({ event: 'asked', statement: '21 or older', challenge: 'ab' });
    emit({ event: 'done', result: { outcome: 'refused' } });
  };
  const res = fakeRes();
  await runHandler(fakeReq('POST', { shop: 'wine', owner: 'owner2' }), res, ctxWith({ lock, run }));
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'application/x-ndjson; charset=utf-8');
  assert.deepEqual(res.lines().map((l) => l.event), ['asked', 'done']);
  assert.deepEqual(seen, ['owner2', liveKeys.keys]);
  assert.equal(res.writableEnded, true);
  assert.equal(await lock.busy(), false);
});

test('run: the lock is freed even when the run throws', async () => {
  const lock = memoryLock();
  const res = fakeRes();
  await assert.rejects(runHandler(fakeReq('POST', { shop: 'wine', owner: 'owner' }), res, ctxWith({ lock, run: async () => { throw new Error('boom'); } })));
  assert.equal(await lock.busy(), false);
  assert.equal(res.writableEnded, true);
});

test('run: 409 busy while another run holds the lock, 429 past the rate limit', async () => {
  const lock = memoryLock();
  await lock.acquire();
  const busy = fakeRes();
  await runHandler(fakeReq('POST', { shop: 'wine', owner: 'owner' }), busy, ctxWith({ lock }));
  assert.equal(busy.status, 409);
  assert.equal(busy.json().busy, true);

  const limited = ctxWith({ lock: memoryLock() });
  let last;
  for (let i = 0; i <= LIMITS.perIp.max; i += 1) {
    last = fakeRes();
    await runHandler(fakeReq('POST', { shop: 'wine', owner: 'owner' }), last, limited);
  }
  assert.equal(last.status, 429);
});

test('run: a busy press uses none of the visitor\'s runs, and a 429 frees the lock', async () => {
  const lock = memoryLock();
  const holder = await lock.acquire();
  const ctx = ctxWith({ lock });
  for (let i = 0; i < LIMITS.perIp.max * 2; i += 1) {
    const res = fakeRes();
    await runHandler(post(), res, ctx);
    assert.equal(res.status, 409);
  }
  await lock.release(holder);
  for (let i = 0; i < LIMITS.perIp.max; i += 1) {
    const res = fakeRes();
    await runHandler(post(), res, ctx);
    assert.equal(res.status, 200, `run ${i + 1} after the busy presses`);
  }
  const limited = fakeRes();
  await runHandler(post(), limited, ctx);
  assert.equal(limited.status, 429);
  assert.equal(await lock.busy(), false, 'a refused press keeps no lock');
});

test('run: a lock store that fails is 503, and frees what it took', async () => {
  const down = { ...memoryLock(), acquire: async () => { throw new Error('down'); } };
  const res = fakeRes();
  await runHandler(post(), res, ctxWith({ lock: down, run: async () => assert.fail('ran') }));
  assert.equal(res.status, 503);
  const lock = memoryLock();
  const half = { ...lock, allow: async () => { throw new Error('down'); } };
  const res2 = fakeRes();
  await runHandler(post(), res2, ctxWith({ lock: half, run: async () => assert.fail('ran') }));
  assert.equal(res2.status, 503);
  assert.equal(await lock.busy(), false);
});

test('funds: under a floor, live runs are off with a plain reason; state and run agree', async () => {
  const state = fakeRes();
  await stateHandler(fakeReq('GET'), state, ctxWith({ funds: lowFunds }));
  assert.equal(state.json().live, false);
  assert.equal(state.json().liveReason, LOW_SHOP);
  const lock = memoryLock();
  const ctx = ctxWith({ funds: lowFunds, lock, run: async () => assert.fail('ran') });
  for (let i = 0; i < LIMITS.perIp.max + 2; i += 1) {
    const res = fakeRes();
    await runHandler(post(), res, ctx);
    assert.equal(res.status, 503);
    assert.deepEqual(res.json(), { live: false, message: LOW_SHOP });
  }
  // None of those presses counted against the visitor once the funds are back.
  const back = ctxWith({ lock });
  for (let i = 0; i < LIMITS.perIp.max; i += 1) {
    const res = fakeRes();
    await runHandler(post(), res, back);
    assert.equal(res.status, 200);
  }
});

test('funds guard: shop and Agent 1799 against their floors, kept 30 s, an unreadable balance switches nothing off', async () => {
  let t = 0;
  let reads = 0;
  let balances;
  const balanceOf = async (address) => {
    reads += 1;
    if (balances === 'down') throw new Error('wallet proxy down');
    return balances[address];
  };
  const guard = () => fundsGuard({ balanceOf, now: () => t });
  const at = (shop, agent) => ({ [SHOP.sponsor]: shop, [AGENTS.owner.wallet]: agent });
  assert.deepEqual(FUNDS_FLOOR_CCD, { shop: 60, agent: 10 });

  balances = at(3000, 600);
  assert.deepEqual(await guard().check(), { ok: true, reason: null });
  balances = at(59.9, 600);
  assert.deepEqual(await guard().check(), { ok: false, reason: LOW_SHOP });
  balances = at(60, 9.5);
  const agentLow = await guard().check();
  assert.equal(agentLow.ok, false);
  assert.equal(agentLow.reason, 'Agent 1799’s wallet is running low on test CCD; showing recorded runs until it’s topped up.');
  balances = at(60, 10);
  assert.equal((await guard().check()).ok, true, 'exactly at the floor is enough');

  const kept = guard();
  balances = at(10, 600);
  reads = 0;
  assert.equal((await kept.check()).ok, false);
  balances = at(3000, 600);
  t += 29_000;
  assert.equal((await kept.check()).ok, false, 'kept for 30 s');
  assert.equal(reads, 2);
  t += 2_000;
  assert.equal((await kept.check()).ok, true, 'read again after 30 s');

  const flaky = guard();
  balances = 'down';
  assert.deepEqual(await flaky.check(), { ok: true, reason: null });
  balances = at(10, 600);
  assert.equal((await flaky.check()).ok, false, 'an unreadable answer is not kept');
});

test('block time: the finalized block\'s slot time from the wallet proxy, only for the block it named', async () => {
  // The wallet proxy's entry for b4e7bb96…bccd (Agent 1799's accepted run through the page's buttons, Dec 6, 2026).
  const hash = 'b4e7bb96f57bc98650f1d3f8cd76a27f33121affc4d164d07d7870b41d63bccd';
  const blockHash = 'e31c23d0d24f4fd0895f71374fef09e6cbebf5ca4f533545d0b04dffad6db3a2';
  const wallet = AGENTS.owner.wallet;
  const entry = { transactionHash: hash, blockHash, blockTime: 1796600527.033 };
  const listing = (...transactions) => async (url) => {
    assert.equal(url, `/v1/accTransactions/${wallet}?order=descending&limit=20`);
    return { status: 200, body: { transactions } };
  };
  const fast = { budgetMs: 200, waitMs: 1 };
  const other = { transactionHash: 'a'.repeat(64), blockHash: 'b'.repeat(64), blockTime: 1796600600.033 };
  assert.equal(await blockTimeOf(hash, blockHash, wallet, { walletProxy: listing(other, entry), ...fast }), '2026-12-06T23:42:07.033Z');
  assert.equal(await blockTimeOf(hash, 'f'.repeat(64), wallet, { walletProxy: listing(entry), ...fast }), null, 'another block');
  assert.equal(await blockTimeOf(hash, undefined, wallet, { walletProxy: listing(entry), ...fast }), null, 'no block named');
  assert.equal(await blockTimeOf(hash, blockHash, wallet, { walletProxy: listing(other), ...fast }), null, 'never listed');
  assert.equal(await blockTimeOf(hash, blockHash, wallet, { walletProxy: async () => ({ status: 502, body: 'bad gateway' }), ...fast }), null);
  assert.equal(await blockTimeOf(hash, blockHash, wallet, { walletProxy: async () => { throw new Error('down'); }, ...fast }), null);
  let calls = 0;
  const lagging = async (url) => (calls++ < 2 ? listing(other) : listing(other, entry))(url);
  assert.equal(await blockTimeOf(hash, blockHash, wallet, { walletProxy: lagging, ...fast }), '2026-12-06T23:42:07.033Z', 'asked again until it is listed');
});

test('run: Vercel\'s parsed body is used as is', async () => {
  const req = fakeReq('POST');
  req.body = { shop: 'wine', owner: 'owner' };
  let owner;
  const res = fakeRes();
  await runHandler(req, res, ctxWith({ run: async (o) => { owner = o; } }));
  assert.equal(owner, 'owner');
});

test('consent: absent or empty is lent, any value is withdrawn, anything else is unreadable', async () => {
  const reader = (answer) => registryConsent(async (tool, args) => {
    assert.equal(tool, 'get_metadata');
    assert.deepEqual(args, { token_id: 1799, key: 'sameHands.consent.wine' });
    return answer;
  });
  const ask = { shop: 'wine', agentId: '1799', fact: '21 or older' };
  assert.equal(await reader(null)(ask), true);
  assert.equal(await reader(recorded.registry.consent_1799_wine_after_restore)(ask), true);
  assert.equal(await reader({ value_hex: '77697468647261776e', value_text: 'withdrawn' })(ask), false);
  await assert.rejects(reader({ nope: 1 })(ask));
  await assert.rejects(reader(undefined)(ask));
  assert.equal(consentKey('rail'), 'sameHands.consent.rail');
});

test('owner lookup over HTTPS: the chain record names the account a credential created (recorded answers)', async () => {
  for (const who of ['owner', 'owner2']) {
    const { credId, address, ccdscan, walletProxy } = recorded.lookups[who];
    assert.equal(accountCreatedBy(credId), address);
    const holder = await chainHolderOf(credId, {
      fetchImpl: async () => new Response(JSON.stringify(ccdscan)), walletProxy: async () => walletProxy,
    });
    assert.equal(holder, AGENTS[who].owner, who);
  }
});

test('owner lookup over HTTPS: anything short of a matching chain record is no answer', async () => {
  const { credId, ccdscan, walletProxy } = recorded.lookups.owner;
  const other = recorded.lookups.owner2.credId;
  const ok = async () => new Response(JSON.stringify(ccdscan));
  // The CCDScan record is for another credential.
  assert.equal(await chainHolderOf(other, { fetchImpl: ok, walletProxy: async () => walletProxy }), undefined);
  // No account at the derived address.
  assert.equal(await chainHolderOf(credId, { fetchImpl: ok, walletProxy: async () => ({ status: 404, body: {} }) }).catch(() => 'threw'), 'threw');
  assert.equal(await chainHolderOf(credId, { fetchImpl: ok, walletProxy: async () => ({ status: 200, body: { finalizedBalance: null } }) }), undefined);
  // CCDScan has no such account, or errors.
  const none = async () => new Response(JSON.stringify({ data: { accountByAddress: null } }));
  assert.equal(await chainHolderOf(credId, { fetchImpl: none, walletProxy: async () => walletProxy }), undefined);
  await assert.rejects(chainHolderOf(credId, { fetchImpl: async () => new Response('{}', { status: 502 }), walletProxy: async () => walletProxy }));
  assert.equal(await chainHolderOf('not-hex', { fetchImpl: ok, walletProxy: async () => walletProxy }), undefined);
});

test('owner lookup: gRPC first; the chain record only when gRPC fails, and it says which answered', async () => {
  let closed = 0;
  const grpcOk = { holderOf: async () => 'A', close: () => { closed += 1; } };
  const viaGrpc = ownerLookup({ grpc: grpcOk, chain: async () => assert.fail('chain used') });
  assert.equal(await viaGrpc.holderOf('c'), 'A');
  assert.equal(viaGrpc.lastSource, 'the gRPC node');
  const grpcDown = { holderOf: async () => { throw new Error('TLS'); }, close: () => { closed += 1; } };
  const viaChain = ownerLookup({ grpc: grpcDown, chain: async () => 'B' });
  assert.equal(await viaChain.holderOf('c'), 'B');
  assert.match(viaChain.lastSource, /chain record/);
  assert.equal(closed, 1);
  const bothDown = ownerLookup({ grpc: grpcDown, chain: async () => { throw new Error('down'); } });
  await assert.rejects(bothDown.holderOf('c'));
});

test('memo: names the agent and the challenge, and the shop rejects any other', () => {
  const nonce = '6c4335c7df78b4fad2d3a4d1c0812fcf';
  assert.equal(memoText(1799, nonce), `agent 1799 wine ${nonce}`);
  const memo = memoOf(1799, nonce).toJSON();
  // The memo on the accepted payment 39f0a0a4…1ff5 as the chain shows it (the signed form adds a 2-byte length).
  assert.equal(memo, `0032${'78306167656e7420313739392077696e65203663343333356337646637386234666164326433613464316330383132666366'}`);
  assert.equal(memoMatches({ type: 'transferWithMemo', memo }, 1799, nonce), true);
  assert.equal(memoMatches({ type: 'transferWithMemo', memo }, 1849, nonce), false);
  assert.equal(memoMatches({ type: 'transferWithMemo', memo }, 1799, 'f'.repeat(32)), false);
  assert.equal(memoMatches({ type: 'transfer' }, 1799, nonce), false);
});

test('locks: one holder at a time, released only by its holder; per-IP limit', async () => {
  const lock = memoryLock();
  const id = await lock.acquire();
  assert.ok(id);
  assert.equal(await lock.acquire(), null);
  await lock.release('someone-else');
  assert.equal(await lock.busy(), true);
  await lock.release(id);
  assert.equal(await lock.busy(), false);
  assert.ok(await lock.acquire(Date.now()));
  assert.ok(await memoryLock().acquire(), 'a fresh instance is free');
  const limits = memoryLock();
  const t = 1_800_000_000_000;
  for (let i = 0; i < LIMITS.perIp.max; i += 1) assert.equal(await limits.allow('a', t), true);
  assert.equal(await limits.allow('a', t), false);
  assert.equal(await limits.allow('b', t), true);
});

test('locks: with a Redis REST store, the lock is SET NX with a TTL and released by compare-and-delete', async () => {
  const calls = [];
  let held = null;
  const fetchImpl = async (url, init) => {
    const args = JSON.parse(init.body);
    calls.push({ url, auth: init.headers.authorization, args });
    let result = null;
    if (args[0] === 'SET') result = held ? null : ((held = args[2]), 'OK');
    if (args[0] === 'GET') result = held;
    if (args[0] === 'EVAL') result = held === args[4] ? ((held = null), 1) : 0;
    if (args[0] === 'INCR') result = 1;
    if (args[0] === 'EXPIRE') result = 1;
    return new Response(JSON.stringify({ result }));
  };
  const lock = lockFrom({ KV_REST_API_URL: 'https://kv.example/', KV_REST_API_TOKEN: 't' }, fetchImpl);
  assert.equal(lock.kind, 'redis');
  const id = await lock.acquire();
  assert.ok(id);
  assert.equal(await lock.acquire(), null);
  assert.equal(await lock.busy(), true);
  await lock.release(id);
  assert.equal(await lock.busy(), false);
  assert.equal(await lock.allow('203.0.113.7'), true);
  assert.deepEqual(calls[0].args.slice(0, 1).concat(calls[0].args.slice(3)), ['SET', 'NX', 'PX', 240_000]);
  assert.equal(calls[0].url, 'https://kv.example');
  assert.equal(calls[0].auth, 'Bearer t');
  assert.equal(lockFrom({}).kind, 'memory');
  assert.equal(lockFrom({ UPSTASH_REDIS_REST_URL: 'https://u', UPSTASH_REDIS_REST_TOKEN: 't' }).kind, 'redis');
});

test('keys: every env var is required and shape-checked; values never appear in the answer', () => {
  const proof = JSON.stringify({ credId: 'a'.repeat(96), issuer: 0, values: { dob: '20000101' }, randomness: { dob: 'b'.repeat(64) } });
  const env = {
    SH_OWNER_PROOF: proof, SH_OWNER2_PROOF: proof, SH_AGENT_1799_KEY: 'c'.repeat(64), SH_AGENT_1849_KEY: 'd'.repeat(64), SH_SHOP_WINE_KEY: 'e'.repeat(64),
  };
  const ok = loadKeys(env, NO_FOLDER);
  assert.equal(ok.ok, true);
  assert.equal(ok.keys.agentKeys[1799], 'c'.repeat(64));
  const broken = loadKeys({ ...env, SH_SHOP_WINE_KEY: 'zz', SH_OWNER2_PROOF: '{"credId":"x"}' }, NO_FOLDER);
  assert.deepEqual(broken, { ok: false, missing: ['SH_OWNER2_PROOF', 'SH_SHOP_WINE_KEY'] });
  assert.deepEqual(loadKeys({}, NO_FOLDER).missing, Object.values(KEY_ENV));
  // Proof material without randomness for a value it carries is refused.
  const noRandomness = JSON.stringify({ credId: 'a'.repeat(96), issuer: 0, values: { dob: '20000101' }, randomness: {} });
  assert.deepEqual(loadKeys({ ...env, SH_OWNER_PROOF: noRandomness }, NO_FOLDER).missing, ['SH_OWNER_PROOF']);
});

test('labels: plain words per check, named for the agent', () => {
  const labels = checkLabels('Agent 1799');
  assert.equal(labels.proof, 'Proof checked at Concordium’s verifier');
  assert.equal(labels.status, 'Agent Registry: Active');
  assert.equal(labels.payer, 'Paid from Agent 1799’s registered wallet');
  assert.equal(labels.owner, 'Proof from Agent 1799’s registered owner');
  assert.equal(labels.consent, 'Owner still lends ‘21 or older’ to this shop');
  assert.equal(labels.binding, 'Proof made for this payment');
  assert.deepEqual(labelled([{ id: 'status', ok: null, reason: 'not checked' }], 'Agent 1849'),
    [{ id: 'status', label: 'Agent Registry: Active', ok: null, reason: 'not checked' }]);
  for (const text of Object.values(labels)) assert.doesNotMatch(text, /instant|compliant|KYC|\d+(\.\d+)? ?s\b/i);
});

test('recorded runs: real, public values only, in the contract\'s shape', () => {
  const runs = readRecorded();
  assert.ok(runs.length >= 2);
  const fields = ['id', 'recorded', 'at', 'shop', 'owner', 'agentId', 'agentName', 'badge', 'outcome', 'slipLine', 'reason', 'checks', 'stubs',
    'amount', 'currency', 'agentPublicKey', 'paymentSigHex', 'shopPublicKey', 'shopSigHex', 'tx', 'finalizedAt'];
  for (const run of runs) {
    for (const f of fields) assert.ok(Object.hasOwn(run, f), `${run.id} lacks ${f}`);
    assert.equal(run.recorded, true);
    assert.deepEqual(run.stubs, []);
    assert.ok(run.checks.every((c) => c.label && [true, false, null].includes(c.ok)));
    const text = JSON.stringify(run);
    assert.doesNotMatch(text, /seed|signingKey|mnemonic|randomness|prfKey|idCredSec/i);
    if (run.outcome === 'accepted') {
      assert.ok(run.checks.every((c) => c.ok === true), `${run.id}: accepted only with every check passing`);
      assert.equal(run.tx.ccdexplorer, ccdexplorerTx(run.tx.hash));
      assert.equal(run.tx.sponsor, SHOP.sponsor);
      assert.equal(run.tx.senderFeeCcd, '0');
      assert.equal(run.slipLine, '21 or older. Nothing else shared.');
      const block = Date.parse(run.finalizedAt);
      assert.ok(run.finalizedAt === null || (block > Date.parse(run.at) && block - Date.parse(run.at) < 300_000), `${run.id}: finalizedAt is null or a block time after the run began`);
    } else {
      assert.equal(run.tx, null);
      assert.equal(run.shopSigHex, null);
    }
  }
  const withdrawn = runs.filter((r) => r.consent);
  assert.deepEqual(withdrawn.map((r) => r.id), ['run-20261206232255-1f0cad']);
  assert.equal(withdrawn[0].slipLine, 'Owner stopped lending ‘21 or older’ to this shop.');
  assert.deepEqual(withdrawn[0].checks.filter((c) => c.ok !== true).map((c) => c.id), ['consent']);
  assert.deepEqual(withdrawn[0].consent, {
    withdrawnTx: txLinks('b5aa72365b2726fbb60d52282120d0d7871db24e0c82cbc7038210b0df11f082'),
    restoredTx: txLinks('98c2e69257446b14989d6314ebc5036447ee9cfa0f567fefa0fdbdb91e670228'),
  });
  const owner2 = runs.find((r) => r.owner === 'owner2');
  assert.equal(owner2.slipLine, 'Can’t prove 21 or older. The shop didn’t sign.');
  assert.deepEqual(owner2.checks.filter((c) => c.ok === false).map((c) => c.id), ['proof']);
  const proof = owner2.checks.find((c) => c.id === 'proof');
  assert.equal(proof.reason, 'Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’.');
  assert.equal(proof.detail, 'verifier 400: "Invalid cryptographic proofs: The credential was not valid.."');
});

test('verifier refusal: plain words on the page, the verifier\'s own message kept as detail', () => {
  const raw = 'verifier 400: "Invalid cryptographic proofs: The credential was not valid.."';
  assert.deepEqual(plainReason({ id: 'proof', reason: raw }), { reason: 'Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’.', detail: raw });
  assert.deepEqual(plainReason({ id: 'proof', reason: 'not checked: verifier unavailable' }), { reason: 'not checked: verifier unavailable' });
  assert.deepEqual(plainReason({ id: 'status', reason: 'Active' }), { reason: 'Active' });
  const [row] = labelled([{ id: 'proof', ok: false, reason: raw }], 'Agent 1849');
  assert.equal(row.detail, raw);
  assert.doesNotMatch(row.reason, /400|cryptographic/);
});

test('the page\'s copies of the slip, signature drawer, badge and clock match their sources (sync-slip.sh -c)', () => {
  const run = spawnSync('bash', [new URL('./public/dev/sync-slip.sh', import.meta.url).pathname, '-c'], { encoding: 'utf8' });
  assert.equal(run.status, 0, `drifted copies; run app/judge/public/dev/sync-slip.sh\n${run.stdout}${run.stderr}`);
});

test('the deployed site is public/ without public/dev/ (no fixture server, no fixture data)', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-site-'));
  const run = spawnSync(process.execPath, [new URL('./scripts/build-site.mjs', import.meta.url).pathname, out], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const files = fs.readdirSync(out, { recursive: true });
  assert.ok(files.includes('index.html') && files.includes('judge.html') && files.includes('judge.js'));
  const shipped = files.map((f) => String(f).replaceAll('\\', '/'));
  assert.ok(shipped.some((f) => f.endsWith('withheld/vendor/walletconnect-sign-client.mjs')), 'WalletConnect bundle is on the site');
  assert.ok(shipped.some((f) => f.endsWith('withheld/vendor/qrcode.mjs')), 'QR bundle is on the site');
  assert.ok(!files.some((f) => f === 'dev' || f.startsWith(`dev${path.sep}`)), 'public/dev/ was copied');
  for (const f of files.filter((x) => /\.(js|mjs|html)$/.test(x))) assert.doesNotMatch(fs.readFileSync(path.join(out, f), 'utf8'), /FIXTURE SERVER|fixture-server/, f);
  const vercel = JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
  assert.equal(vercel.buildCommand, 'node scripts/build-site.mjs');
  assert.equal(vercel.outputDirectory, 'site');
  assert.match(fs.readFileSync(new URL('./.vercelignore', import.meta.url), 'utf8'), /^\/public\/dev\/$/m);
  fs.rmSync(out, { recursive: true, force: true });
});

// The deploy quota: only main and release/** deploy. Vercel matches the keys with minimatch, and when a branch matches
// several keys any true wins, so "**" (every branch, slashes included) switches the rest off.
test('vercel.json: only main and release/** deploy; every other branch, however it is named, makes no deployment', () => {
  const { git } = JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(git.deploymentEnabled, { main: true, 'release/**': true, '**': false });
  if (typeof path.matchesGlob !== 'function') return; // Node 22.5 and later
  const deploys = (branch) => Object.entries(git.deploymentEnabled).some(([glob, on]) => on && path.matchesGlob(branch, glob));
  for (const b of ['lead/ui-style', 'lead/a/b', 'worktree-x', 'someone/else', 'feature', 'leader', 'worktree']) assert.equal(deploys(b), false, b);
  for (const b of ['main', 'release/ui-style', 'release/a/b']) assert.equal(deploys(b), true, b);
});

// A Git build applies .vercelignore to the whole checkout: a bare "fixtures/" dropped app/cosigner/fixtures/ and
// every function crashed at import.
test('.vercelignore patterns are anchored (never match app/cosigner or app/spike)', () => {
  const patterns = fs.readFileSync(new URL('./.vercelignore', import.meta.url), 'utf8').split('\n')
    .map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
  assert.ok(patterns.length > 0);
  for (const p of patterns) assert.match(p, /^!?\//, `unanchored pattern: ${p}`);
});

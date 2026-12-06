// Unit tests for the judge path on recorded answers: no network, no keys. Run: node --test (in app/judge).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { AGENTS, ccdexplorerTx, KEY_ENV, SHOP } from './lib/config.mjs';
import { consentKey, registryConsent } from './lib/consent.mjs';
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
const ctxWith = (over = {}) => ({
  keys: liveKeys, lock: memoryLock(), read: recordedRead, recorded: () => [], run: async () => {}, ...over,
});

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
  assert.deepEqual(body.shop, { id: 'wine', name: 'Demo wine shop', asks: '21 or older', amount: '1.00', currency: 'CCD', sponsor: SHOP.sponsor });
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
      assert.equal(run.slipLine, '21 or older. Name withheld.');
    } else {
      assert.equal(run.tx, null);
      assert.equal(run.shopSigHex, null);
    }
  }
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
  assert.ok(files.includes('index.html') && files.includes('judge.js'));
  assert.ok(!files.some((f) => f === 'dev' || f.startsWith(`dev${path.sep}`)), 'public/dev/ was copied');
  for (const f of files.filter((x) => /\.(js|mjs|html)$/.test(x))) assert.doesNotMatch(fs.readFileSync(path.join(out, f), 'utf8'), /FIXTURE SERVER|fixture-server/, f);
  const vercel = JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
  assert.equal(vercel.buildCommand, 'node scripts/build-site.mjs');
  assert.equal(vercel.outputDirectory, 'site');
  assert.match(fs.readFileSync(new URL('./.vercelignore', import.meta.url), 'utf8'), /^public\/dev\/$/m);
  fs.rmSync(out, { recursive: true, force: true });
});

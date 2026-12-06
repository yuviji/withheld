// Route and slip tests. They replace the testnet with stand-ins, so they spend nothing and prove nothing about the chain.
// Run: node --test (from app/web). The values below are the public ones from the #1741 hero run (app/gate5-hero-run.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { once } from 'node:events';
import http from 'node:http';
import { test } from 'node:test';
import { createApp, HOLD_MS } from './app.mjs';
import { publicChecks, slipFor, zurichTime } from './slip.mjs';

const RUN = JSON.parse(fs.readFileSync(new URL('../../design/pitches/src/run.json', import.meta.url), 'utf8'));
const CARD_HASH = 'a1fa8a40aa623a606f10c952be56a47cdeb46d9e96fc25c2a58b2846e17e39b0';
const brokerChecks = (statusIs) => ({
  status: { ok: statusIs === 'Active', is: statusIs, mustBe: 'Active' },
  payer: { ok: true, is: '3tRyo1ksZ9cxqJX4g5iGTen3DHRQW4eu5eiMpb88cJ7Z2MEr8y', mustBe: '3tRyo1ksZ9cxqJX4g5iGTen3DHRQW4eu5eiMpb88cJ7Z2MEr8y' },
  card: { ok: true, is: CARD_HASH, mustBe: CARD_HASH },
  walletAgents: { ok: statusIs === 'Active', is: statusIs === 'Active' ? ['1741'] : [], mustBe: ['1741'] },
});

function fakes(overrides = {}) {
  const calls = [];
  let clock = Date.parse('2026-12-04T13:03:20Z');
  const deps = {
    config: { agentId: '1741', amountMicroCcd: '1000000', neverRevoke: ['1735'] },
    now: () => clock,
    agentKeyHex: RUN.agentKeyHex,
    brokerKeyHex: RUN.brokerKeyHex,
    readStatus: async () => ({ agentId: '1741', registryStatus: 'Active', badge: RUN.badgeShort, revokedAt: null }),
    requestTerms: async () => ({ status: 402, body: {} }),
    signDeposit: async () => { calls.push('sign'); return { headers: { 'PAYMENT-SIGNATURE': 'x' }, agentSignatureHex: RUN.acceptedPaymentSigHex }; },
    sendDeposit: async (_, headers) => {
      calls.push(['send', headers]);
      return {
        status: 200,
        body: {
          deposit: 'accepted', transaction: RUN.acceptHash, explorer: `https://testnet.ccdscan.io/?dhash=${RUN.acceptHash}`,
          brokerSignature: { 0: { 0: RUN.brokerSigHex } }, checks: { ok: true, failed: [], checks: brokerChecks('Active') },
        },
      };
    },
    revoke: async () => { calls.push('revoke'); return { transaction: '22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8' }; },
    log: (r) => calls.push(['log', r.event]),
    ...overrides,
  };
  return { deps, calls, tick: (ms) => { clock += ms; } };
}

async function serve(deps) {
  const server = http.createServer(createApp(deps)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, json, text, type: res.headers.get('content-type') };
  };
  return { call, close: () => server.close() };
}

// The same shape checks design/build-from-run.sh makes before it draws a slip.
function assertDrawable(run, mode) {
  assert.match(run.agentName, /^[\w .'-]{1,16}$/);
  assert.match(run.badgeShort, /^JyP9X\w{16}$/);
  assert.match(run.amount, /^\d{1,3}\.\d\d$/);
  assert.match(run.agentKeyHex, /^[0-9a-f]{64}$/);
  assert.equal(run.refusedTransactionHash, null);
  assert.equal(run.discloseDisplayName, false);
  if (mode === 'accepted') {
    assert.match(run.acceptHash, /^[0-9a-f]{64}$/);
    assert.match(run.acceptedPaymentSigHex, /^[0-9a-f]{128}$/);
    assert.match(run.brokerSigHex, /^[0-9a-f]{128}$/);
    assert.match(run.brokerKeyHex, /^[0-9a-f]{64}$/);
  } else {
    assert.match(run.revokedAtLocal, /^([01]\d|2[0-3]):[0-5]\d CET$/);
    assert.match(run.refusedPaymentSigHex, /^[0-9a-f]{128}$/);
  }
}

test('zurichTime gives the hero run’s time and marks summer as CEST', () => {
  assert.equal(zurichTime('2026-12-04T13:03:42.605+00:00'), '14:03 CET');
  assert.equal(zurichTime('2026-07-01T12:00:00Z'), '14:00 CEST');
  assert.equal(zurichTime('not a date'), null);
});

test('status comes straight from the live read', async () => {
  const { deps } = fakes();
  const app = await serve(deps);
  const { status, json } = await app.call('GET', '/api/status');
  app.close();
  assert.equal(status, 200);
  assert.equal(json.registryStatus, 'Active');
  assert.equal(json.badge, RUN.badgeShort);
});

test('sign, then send: accepted, broker signature and hash kept, accepted slip drawable', async () => {
  const { deps, calls } = fakes();
  const app = await serve(deps);
  assert.equal((await app.call('POST', '/api/send')).status, 409, 'nothing to send before the agent signs');
  const signed = await app.call('POST', '/api/sign');
  assert.equal(signed.json.held.agentSignatureHex, RUN.acceptedPaymentSigHex);
  assert.equal((await app.call('POST', '/api/sign')).status, 409, 'one held deposit at a time');
  const sent = await app.call('POST', '/api/send');
  assert.equal(sent.status, 200);
  const o = sent.json.outcome;
  assert.equal(o.kind, 'accepted');
  assert.equal(o.transaction, RUN.acceptHash);
  assert.equal(o.brokerSigned, true);
  assert.equal(o.slipUrl, `/slip/${o.id}/deposit-slip-hero.html#accepted`);
  assert.deepEqual(calls[2], ['send', { 'PAYMENT-SIGNATURE': 'x' }]);

  const run = (await app.call('GET', `/slip/${o.id}/run.json`)).json;
  assertDrawable(run, 'accepted');
  assert.equal(run.agentName, 'Agent 1741');
  assert.equal(run.amount, '1.00');
  assert.equal((await app.call('POST', '/api/send')).status, 409, 'a sent deposit is not held any more');
  app.close();
});

test('after a revoke the next deposit is refused: no broker signature, no transaction, revoke slip at 14:03 CET', async () => {
  const { deps } = fakes({
    sendDeposit: async () => ({
      status: 403,
      body: { deposit: 'refused', stage: 'on-request', failed: ['status', 'walletAgents'], brokerSignature: null, checks: brokerChecks('Revoked') },
    }),
    readStatus: async () => ({ registryStatus: 'Revoked', badge: RUN.badgeShort, revokedAt: '2026-12-04T13:03:42.605+00:00' }),
    signDeposit: async () => ({ headers: {}, agentSignatureHex: RUN.refusedPaymentSigHex }),
  });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const o = (await app.call('POST', '/api/send')).json.outcome;
  assert.equal(o.kind, 'refused');
  assert.equal(o.brokerSigned, false);
  assert.equal(o.brokerSignatureHex, null);
  assert.equal(o.transaction, null);
  assert.equal(o.registryStatus, 'Revoked');
  assert.deepEqual(o.failed, ['status', 'walletAgents']);
  assert.equal(o.slipUrl, `/slip/${o.id}/deposit-slip-hero.html`);
  const run = (await app.call('GET', `/slip/${o.id}/run.json`)).json;
  assertDrawable(run, 'refused');
  assert.equal(run.revokedAtLocal, '14:03 CET');
  assert.equal(run.refusedPaymentSigHex, RUN.refusedPaymentSigHex);
  app.close();
});

test('a refusal for another reason gets no revoke slip', async () => {
  const { deps } = fakes({
    sendDeposit: async () => ({ status: 403, body: { deposit: 'refused', stage: 'before-signing', failed: ['walletAgents'], brokerSignature: null, checks: brokerChecks('Active') } }),
  });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const o = (await app.call('POST', '/api/send')).json.outcome;
  app.close();
  assert.equal(o.kind, 'refused');
  assert.equal(o.slipUrl, null);
  assert.match(o.slipUnavailable, /other than a revoke/);
});

test('a revoked agent gets no terms: nothing signed, nothing held, no slip', async () => {
  const { deps, calls } = fakes({
    requestTerms: async () => ({ status: 403, body: { deposit: 'refused', stage: 'on-request', failed: ['status'], checks: { status: { ok: false, is: 'Revoked', mustBe: 'Active' } } } }),
  });
  const app = await serve(deps);
  const { json } = await app.call('POST', '/api/sign');
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(json.refused.stage, 'terms');
  assert.equal(json.refused.slipUrl, null);
  assert.equal(state.held, null);
  assert.ok(!calls.includes('sign'));
});

test('a signed deposit that has waited too long is dropped, not sent', async () => {
  const { deps, calls, tick } = fakes();
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  tick(HOLD_MS + 1);
  const res = await app.call('POST', '/api/send');
  app.close();
  assert.equal(res.status, 409);
  assert.match(res.json.error, /expired/);
  assert.ok(!calls.some((c) => c[0] === 'send'));
});

test('a broker reply that is neither 200 nor 403 is an error, not an outcome', async () => {
  const { deps } = fakes({ sendDeposit: async () => ({ status: 500, body: { error: 'boom' } }) });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const res = await app.call('POST', '/api/send');
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(res.status, 502);
  assert.equal(state.last, null);
});

test('revoke: never #1735, and only with the agent id as confirmation', async () => {
  const standing = fakes();
  standing.deps.config = { ...standing.deps.config, agentId: '1735' };
  let app = await serve(standing.deps);
  assert.equal((await app.call('POST', '/api/revoke', { confirm: '1735' })).status, 403);
  assert.equal((await app.call('GET', '/api/state')).json.canRevoke, false);
  app.close();
  assert.ok(!standing.calls.includes('revoke'));

  const { deps, calls } = fakes();
  app = await serve(deps);
  assert.equal((await app.call('POST', '/api/revoke', {})).status, 400);
  assert.equal((await app.call('POST', '/api/revoke', { confirm: '1741' })).status, 200);
  assert.equal((await app.call('GET', '/api/state')).json.revoked.transaction, '22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8');
  app.close();
  assert.ok(calls.includes('revoke'));
});

test('one testnet action at a time', async () => {
  let release;
  const { deps } = fakes({ revoke: () => new Promise((r) => { release = () => r({ transaction: 'x' }); }) });
  const app = await serve(deps);
  const first = app.call('POST', '/api/revoke', { confirm: '1741' });
  await new Promise((r) => setTimeout(r, 50));
  const second = await app.call('POST', '/api/sign');
  release();
  assert.equal(second.status, 409);
  assert.equal((await first).status, 200);
  app.close();
});

test('a failing testnet call is reported, and the app is free again', async () => {
  const { deps } = fakes({ requestTerms: async () => { throw new Error('registry timed out'); } });
  const app = await serve(deps);
  const res = await app.call('POST', '/api/sign');
  assert.equal(res.status, 502);
  assert.match(res.json.error, /registry timed out/);
  assert.equal((await app.call('GET', '/api/state')).json.busy, null);
  app.close();
});

test('the slip is Jony’s source file, byte for byte, plus the badge SVGs; nothing else is served', async () => {
  const { deps } = fakes();
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const { id } = (await app.call('POST', '/api/send')).json.outcome;
  const design = (f) => fs.readFileSync(new URL(`../../design/${f}`, import.meta.url), 'utf8');
  assert.equal((await app.call('GET', `/slip/${id}/deposit-slip-hero.html`)).text, design('pitches/src/deposit-slip-hero.html'));
  assert.equal((await app.call('GET', `/slip/${id}/sig-path.js`)).text, design('pitches/src/sig-path.js'));
  const badge = await app.call('GET', '/brand/badge/svg/Badge_Light_Square_Logomark.svg');
  assert.equal(badge.status, 200);
  assert.equal(badge.type, 'image/svg+xml');
  for (const path of ['/slip/0000000000000000/run.json', `/slip/${id}/run.json.bak`, '/brand/badge/svg/..%2f..%2fbadge.zip', '/../STATE.md', '/server.mjs']) {
    assert.equal((await app.call('GET', path)).status, 404, path);
  }
  assert.equal((await app.call('GET', '/')).status, 200);
  app.close();
});

test('the page is titled Same Hands', async () => {
  const app = await serve(fakes().deps);
  const page = (await app.call('GET', '/')).text;
  assert.match(page, /<title>Same Hands: /);
  assert.match(page, /<h1>Same Hands<\/h1>/);
  app.close();
});

test('the page never gets an Agent Card hash', () => {
  const rows = publicChecks({ checks: brokerChecks('Active'), failed: [] });
  assert.ok(!JSON.stringify(rows).includes(CARD_HASH));
  assert.deepEqual(rows.find((r) => r.name === 'card'), { name: 'card', label: 'Agent Card matches its on-chain pin', ok: true, is: 'matches', mustBe: 'matches' });
  assert.deepEqual(publicChecks({ checks: {}, failed: ['registry'] }).map((r) => r.ok), [false]);
});

test('no slip without the values it needs', () => {
  const base = { kind: 'accepted', agentId: '1741', badge: RUN.badgeShort, amountMicroCcd: '1000000', agentKeyHex: RUN.agentKeyHex, brokerKeyHex: RUN.brokerKeyHex, agentSignatureHex: RUN.acceptedPaymentSigHex, transaction: RUN.acceptHash };
  assert.equal(slipFor({ ...base, brokerSignatureHex: null }).slip, null);
  assert.equal(slipFor({ ...base, brokerSignatureHex: RUN.brokerSigHex, badge: null }).slip, null);
  assert.equal(slipFor({ ...base, kind: 'refused', failed: ['status'], registryStatus: 'Revoked', revokedAt: null }).slip, null);
  assert.equal(slipFor({ ...base, brokerSignatureHex: RUN.brokerSigHex, badge: 'JyP9U26JEmrW2MmEkefb0' }).slip, null);
});

test('a badge that does not start JyP9X still gets a slip (#1799, the filming agent)', () => {
  const base = { kind: 'accepted', agentId: '1799', badge: 'JyP9U26JEmrW2MmEkefbm', amountMicroCcd: '1000000', agentKeyHex: RUN.agentKeyHex, brokerKeyHex: RUN.brokerKeyHex, agentSignatureHex: RUN.acceptedPaymentSigHex, transaction: RUN.acceptHash, brokerSignatureHex: RUN.brokerSigHex };
  const drawn = slipFor(base);
  assert.equal(drawn.hash, '#accepted');
  assert.equal(drawn.slip.badgeShort, 'JyP9U26JEmrW2MmEkefbm');
  assert.equal(drawn.slip.agentName, 'Agent 1799');
});

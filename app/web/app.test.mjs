// Route and slip tests. They replace the testnet with stand-ins, so they spend nothing and prove nothing about the chain.
// Run: node --test (from app/web). The values below are the public ones from the #1741 hero run (app/gate5-hero-run.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { once } from 'node:events';
import http from 'node:http';
import { test } from 'node:test';
import { createApp, HOLD_MS } from './app.mjs';
import { LIVE_1741_TERMS_REFUSAL } from './dev/fixtures.mjs';
import { zurichClock } from './public/clock.js';
import { liveSlip, publicChecks, refusalReasons, slipFor, zurichTime } from './slip.mjs';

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

test('a refusal for another reason gets its own slip: the AI signature, an empty broker line and the reason, never the revoke line', async () => {
  const shared = { ...brokerChecks('Active'), walletAgents: { ok: false, is: ['1741', '1742'], mustBe: ['1741'] } };
  const { deps } = fakes({
    sendDeposit: async () => ({ status: 403, body: { deposit: 'refused', stage: 'before-signing', failed: ['walletAgents'], brokerSignature: null, checks: shared } }),
  });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const o = (await app.call('POST', '/api/send')).json.outcome;
  const run = (await app.call('GET', `/slip/${o.id}/run.json`)).json;
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(o.kind, 'refused');
  assert.equal(o.slipUrl, `/slip/${o.id}/deposit-slip-hero.html#refused`);
  assert.equal(state.slip.state, 'refused');
  assert.equal(run.reason, 'Another Active agent uses this wallet.');
  assert.equal(run.refusedPaymentSigHex, RUN.acceptedPaymentSigHex, 'the signature the agent really made');
  assert.equal(run.brokerSigHex, null);
  assert.equal(run.revokedAtLocal, null, 'no revoke line on a slip that was not refused for a revoke');
  assert.notEqual(run.verified, true, 'no official badge on a refused slip');
});

test('wrong wallet and bad memo each get their reason on the slip', () => {
  const common = { kind: 'refused', stage: 'on-request', agentId: '1799', badge: 'JyP9U26JEmrW2MmEkefbm', amountMicroCcd: '1000000', agentKeyHex: RUN.agentKeyHex, agentSignatureHex: RUN.refusedPaymentSigHex, registryStatus: 'Active' };
  const wallet = slipFor({ ...common, failed: ['payer', 'walletAgents'], reasons: refusalReasons({ failed: ['payer', 'walletAgents'], checks: { walletAgents: { ok: false, is: [] } } }, '1799') });
  assert.equal(wallet.hash, '#refused');
  assert.equal(wallet.slip.reason, 'Paid from a wallet that isn’t Agent 1799’s.');
  const memo = slipFor({ ...common, failed: ['memo'], reasons: refusalReasons({ failed: ['memo'], checks: {} }, '1799') });
  assert.equal(memo.slip.reason, 'The memo doesn’t match this deposit.');
  // The AI signed and the broker couldn't read the registry: still the AI's signature and an empty broker line, with that reason.
  const down = slipFor({ ...common, registryStatus: null, failed: ['registry'], reasons: refusalReasons({ failed: ['registry'], checks: {} }, '1799') });
  assert.equal(down.hash, '#refused');
  assert.equal(down.slip.reason, 'The broker couldn’t read the registry.');
  assert.equal(down.slip.reasonTail, 'The broker did not sign.');
  assert.equal(wallet.slip.reasonTail, 'The broker checked and did not sign.');
  assert.equal(down.slip.refusedPaymentSigHex, RUN.refusedPaymentSigHex);
  // At the terms step nothing was signed, so there is no slip to draw.
  assert.equal(slipFor({ ...common, stage: 'terms', failed: ['registry'], reasons: ['x'] }).slip, null);
});

test('a revoked agent gets no terms: nothing signed, nothing held, and a slip with both lines empty', async () => {
  const { deps, calls } = fakes({
    requestTerms: async () => ({ status: 403, body: { deposit: 'refused', stage: 'on-request', failed: ['status'], checks: { status: { ok: false, is: 'Revoked', mustBe: 'Active' } } } }),
    readStatus: async () => ({ registryStatus: 'Revoked', badge: RUN.badgeShort, revokedAt: '2026-12-04T13:03:42.605+00:00' }),
  });
  const app = await serve(deps);
  const { json } = await app.call('POST', '/api/sign');
  const state = (await app.call('GET', '/api/state')).json;
  const run = (await app.call('GET', `/slip/${json.refused.id}/run.json`)).json;
  app.close();
  assert.equal(json.refused.stage, 'terms');
  assert.equal(json.refused.slipUrl, `/slip/${json.refused.id}/deposit-slip-hero.html#unsigned`);
  assert.equal(state.slip.state, 'unsigned');
  assert.equal(run.reason, 'The registry shows Revoked.');
  for (const sig of ['refusedPaymentSigHex', 'acceptedPaymentSigHex', 'heldPaymentSigHex', 'brokerSigHex']) assert.ok(!run[sig], `${sig}: the agent signed nothing`);
  assert.equal(run.verified, false);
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

test('a broker 500 on send: an error, not an outcome, and the signed deposit is kept', async () => {
  let answers = [{ status: 500, body: { error: 'boom' } }];
  const { deps, calls } = fakes();
  const accept = deps.sendDeposit;
  deps.sendDeposit = async (...args) => (answers.length ? (calls.push('send-500'), answers.shift()) : accept(...args));
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const res = await app.call('POST', '/api/send');
  let state = (await app.call('GET', '/api/state')).json;
  assert.equal(res.status, 502);
  assert.match(res.json.error, /HTTP 500 with “boom”/);
  assert.match(res.json.error, /still held/);
  assert.match(res.json.error, /takes each reference once/, 'says plainly that a resend will most likely be refused');
  assert.equal(state.last, null);
  assert.equal(state.held.agentSignatureHex, RUN.acceptedPaymentSigHex, 'the signed deposit is still held');
  assert.equal(state.held.expired, false);
  assert.match(state.held.sendError.message, /HTTP 500/);

  // Sending it again is allowed (here the stand-in broker accepts), and so is signing a new one.
  const again = await app.call('POST', '/api/send');
  assert.equal(again.status, 200);
  assert.equal(again.json.outcome.kind, 'accepted');
  state = (await app.call('GET', '/api/state')).json;
  assert.equal(state.held, null, 'gone once our broker has answered');

  answers = [{ status: 500, body: { error: 'boom' } }];
  await app.call('POST', '/api/sign');
  await app.call('POST', '/api/send');
  const replaced = await app.call('POST', '/api/sign');
  assert.equal(replaced.status, 200, 'a deposit our broker errored on can be replaced');
  assert.equal(replaced.json.held.sendError, null);
  app.close();
});

test('a broker that cannot be reached: the error says so and the signed deposit is kept', async () => {
  const { deps } = fakes({ sendDeposit: async () => { throw new Error('fetch failed'); } });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const res = await app.call('POST', '/api/send');
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(res.status, 502);
  assert.match(res.json.error, /Couldn’t reach our broker: fetch failed/);
  assert.equal(state.busy, null);
  assert.ok(state.held);
  assert.equal(state.last, null);
});

test('a 403 from our broker uses up the held deposit', async () => {
  const { deps } = fakes({
    sendDeposit: async () => ({ status: 403, body: { deposit: 'refused', stage: 'on-request', failed: ['memo'], checks: { ...brokerChecks('Active'), memo: { ok: false, is: 'no memo', mustBe: 'agent 1741 deposit <placeholder>' } } } }),
  });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const o = (await app.call('POST', '/api/send')).json.outcome;
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(state.held, null);
  assert.deepEqual(o.reasons, ['The memo doesn’t match this deposit.']);
});

test('the held deposit reports how long it has left, so the page can turn Send off on time', async () => {
  const { deps, tick } = fakes();
  deps.config = { ...deps.config, holdMs: 3000 };
  const app = await serve(deps);
  assert.equal((await app.call('POST', '/api/sign')).json.held.msLeft, 3000);
  tick(1000);
  assert.equal((await app.call('GET', '/api/state')).json.held.msLeft, 2000);
  tick(2000);
  const held = (await app.call('GET', '/api/state')).json.held;
  assert.equal(held.expired, true);
  assert.equal(held.msLeft, 0);
  assert.equal((await app.call('POST', '/api/sign')).status, 200, 'an expired deposit can be replaced');
  app.close();
});

test('a failed revoke is reported, and nothing is recorded as revoked', async () => {
  const { deps } = fakes({ revoke: async () => { throw new Error('revoke finalized but was rejected'); } });
  const app = await serve(deps);
  const res = await app.call('POST', '/api/revoke', { confirm: '1741' });
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(res.status, 502);
  assert.equal(res.json.error, 'The revoke didn’t go through: revoke finalized but was rejected');
  assert.equal(state.revoked, null);
  assert.equal(state.busy, null);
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
  assert.deepEqual(rows.find((r) => r.name === 'card'), { name: 'card', label: 'Agent Card matches its on-chain pin', state: 'pass', is: 'matches', mustBe: 'matches' });
});

test('a registry that could not be read: every check is "not checked", and the read itself fails', () => {
  const rows = publicChecks({ checks: {}, failed: ['registry'] });
  assert.deepEqual(rows.map((r) => [r.name, r.state]), [
    ['status', 'not_checked'], ['payer', 'not_checked'], ['owner', 'not_checked'], ['card', 'not_checked'],
    ['walletAgents', 'not_checked'], ['memo', 'not_checked'], ['registry', 'fail'],
  ]);
  assert.ok(rows.slice(0, 6).every((r) => r.reason === 'couldn’t read the Agent Registry'));
  assert.deepEqual(refusalReasons({ failed: ['registry'], checks: {} }, '1741'), ['The broker couldn’t read the registry.']);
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

test('the live #1741 terms refusal: wallet, shared-wallet and memo say "not checked", never "passes"', async () => {
  const { deps, calls } = fakes({ requestTerms: async () => ({ status: 403, body: LIVE_1741_TERMS_REFUSAL }) });
  const app = await serve(deps);
  const o = (await app.call('POST', '/api/sign')).json.refused;
  app.close();
  const row = (name) => o.checks.find((r) => r.name === name);
  for (const name of ['payer', 'walletAgents', 'memo']) {
    assert.equal(row(name).state, 'not_checked', name);
    assert.equal(row(name).reason, 'no payment yet', name);
    assert.equal(row(name).is, null, name);
  }
  assert.equal(o.checks.filter((r) => ['payer', 'walletAgents', 'memo'].includes(r.name) && r.state === 'pass').length, 0);
  assert.equal(row('status').state, 'fail');
  assert.equal(row('status').is, 'Revoked');
  assert.equal(row('owner').state, 'pass', 'the broker did read the owner');
  assert.equal(row('walletAgents').label, 'Agent is the only Active agent on this wallet');
  assert.ok(!JSON.stringify(o).includes('no payment attached yet'));
  assert.deepEqual(o.reasons, ['The registry shows Revoked.']);
  assert.equal(o.note, 'Our broker gave no payment terms, so the agent had nothing to sign.');
  assert.ok(!calls.includes('sign'));
});

test('every refusal key gets a plain reason', () => {
  const checks = (over) => ({ ...brokerChecks('Active'), ...over });
  const reason = (failed, over = {}) => refusalReasons({ failed, checks: checks(over) }, '1799');
  assert.deepEqual(reason(['payer'], { payer: { ok: false, is: '4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH' } }), ['Paid from a wallet that isn’t Agent 1799’s.']);
  assert.deepEqual(reason(['walletAgents'], { walletAgents: { ok: false, is: ['1799', '1742'] } }), ['Another Active agent uses this wallet.']);
  assert.deepEqual(reason(['memo']), ['The memo doesn’t match this deposit.']);
  assert.deepEqual(reason(['owner']), ['Agent 1799 isn’t our client’s agent.']);
  assert.deepEqual(reason(['card']), ['Its Agent Card doesn’t match its pin.']);
  assert.deepEqual(reason(['status'], { status: { ok: false, is: 'not registered' } }), ['The Agent Registry has no Agent 1799.']);
  // A revoked agent's wallet belongs to no Active agent; that is the revoke, said once.
  assert.deepEqual(reason(['status', 'walletAgents'], { status: { ok: false, is: 'Revoked' }, walletAgents: { ok: false, is: [] } }), ['The registry shows Revoked.']);
  assert.deepEqual(reason(['something-new']), ['Refused for a reason this page can’t name.']);
  // Each reason is also the slip's reason line: 570 px at Inter 28 px holds about 44 characters (measured in Chrome).
  const all = [['payer'], ['walletAgents'], ['memo'], ['owner'], ['card'], ['status'], ['registry'], ['something-new']]
    .flatMap((f) => reason(f, { walletAgents: { ok: false, is: ['1799', '1742'] }, status: { ok: false, is: 'not registered' } }));
  for (const r of all) assert.ok(r.length <= 44, `too long for the slip: ${r}`);
  for (const r of [reason(['payer']), reason(['walletAgents'], { walletAgents: { ok: false, is: ['1', '2'] } }), reason(['memo'])].flat()) {
    assert.doesNotMatch(r, /walletAgents|payer|memo:|is_active/);
  }
});

test('an accepted deposit says the fee was sponsored only when the finalized transaction shows it', async () => {
  const broker = '3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ';
  // The wallet proxy's record of #1799's smoke deposit (38050793…279f), as the README records it.
  const tx = { cost: '0', outcome: 'success', status: 'finalized', sponsor: { cost: '7257162', sponsor: broker } };
  const run = async (over) => {
    const { deps } = fakes({ brokerAddress: broker, ...over });
    const app = await serve(deps);
    await app.call('POST', '/api/sign');
    const o = (await app.call('POST', '/api/send')).json.outcome;
    app.close();
    return o.feePaidByBroker;
  };
  assert.equal(await run({ readTransaction: async () => tx }), true);
  assert.equal(await run({}), false, 'no transaction read, no claim');
  assert.equal(await run({ readTransaction: async () => { throw new Error('proxy down'); } }), false);
  assert.equal(await run({ readTransaction: async () => ({ ...tx, cost: '5000' }) }), false);
  assert.equal(await run({ readTransaction: async () => ({ ...tx, sponsor: { cost: '1', sponsor: 'someone else' } }) }), false);
});

test('one clock: the page and the slip print the same instant the same way', () => {
  const revokedAt = '2026-12-04T13:03:42.605+00:00';
  assert.equal(zurichClock(revokedAt), zurichTime(revokedAt));
  assert.equal(zurichClock(revokedAt, { seconds: true }), '14:03:42 CET');
  assert.equal(zurichClock(null), null);
});

test('the page carries no developer notes, field names, timing claims or native dialogs', () => {
  const page = ['public/index.html', 'public/app.js'].map((f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  for (const banned of ['is_active', 'check-badge', 'badge_valid', 'standing Active', 'Failed:', 'Unavailable:', 'No slip for this answer', 'confirm(', 'toLocaleTimeString', 'instant', 'card shows Revoked']) {
    assert.ok(!page.includes(banned), banned);
  }
  for (const named of ['Agent Registry', 'Verified by Concordium', 'x402']) assert.ok(page.includes(named), named);
  for (const id of ['slip-a', 'slip-b']) assert.match(page, new RegExp(`id="${id}"[^>]*tabindex="-1" aria-hidden="true"`), id);
  for (const id of ['held', 'outcome', 'revoke-result']) assert.match(page, new RegExp(`id="${id}"[^>]*aria-live="polite"`), id);
});

test('the current slip: blank before a deposit, held after signing, and the badge leaves the slip when the registry shows Revoked', async () => {
  let status = 'Active';
  const { deps } = fakes({ readStatus: async () => ({ registryStatus: status, badge: RUN.badgeShort, revokedAt: status === 'Revoked' ? '2026-12-04T13:03:42.605+00:00' : null }) });
  const app = await serve(deps);
  const runOf = async (url) => (await app.call('GET', url.replace(/deposit-slip-hero\.html.*$/, 'run.json'))).json;

  await app.call('GET', '/api/status');
  let slip = (await app.call('GET', '/api/state')).json.slip;
  assert.equal(slip.state, 'blank');
  assert.match(slip.url, /#blank$/);
  let run = await runOf(slip.url);
  assert.equal(run.verified, true, 'Active: the official badge sits in the stub');
  assert.equal(run.agentName, 'Agent 1741');
  assert.equal(run.amount, '1.00');

  await app.call('POST', '/api/sign');
  slip = (await app.call('GET', '/api/state')).json.slip;
  assert.equal(slip.state, 'held');
  run = await runOf(slip.url);
  assert.equal(run.heldPaymentSigHex, RUN.acceptedPaymentSigHex);
  assert.equal(run.signedAtLocal, '14:03 CET');
  assert.equal(run.verified, true);

  status = 'Revoked';
  await app.call('GET', '/api/status');
  slip = (await app.call('GET', '/api/state')).json.slip;
  assert.equal(slip.state, 'held', 'still signed and held');
  assert.equal((await runOf(slip.url)).verified, false, 'no official badge once the registry shows Revoked');
  app.close();
});

test('after a revoke the accepted deposit stays on the slip, without the official badge (#settled)', async () => {
  let status = 'Active';
  const { deps } = fakes({ readStatus: async () => ({ registryStatus: status, badge: RUN.badgeShort, revokedAt: null }) });
  const app = await serve(deps);
  await app.call('GET', '/api/status');
  await app.call('POST', '/api/sign');
  await app.call('POST', '/api/send');
  assert.equal((await app.call('GET', '/api/state')).json.slip.state, 'accepted');
  status = 'Revoked';
  await app.call('GET', '/api/status');
  const slip = (await app.call('GET', '/api/state')).json.slip;
  assert.equal(slip.state, 'accepted');
  assert.match(slip.url, /#settled$/, 'the deposit stands; the badge leaves the stub');
  app.close();
});

test('no badge read, no slip: the page gets a plain reason instead', async () => {
  const { deps } = fakes({ readStatus: async () => { throw new Error('registry down'); } });
  const app = await serve(deps);
  await app.call('GET', '/api/status');
  const slip = (await app.call('GET', '/api/state')).json.slip;
  app.close();
  assert.equal(slip.url, null);
  assert.match(slip.unavailable, /Agent Registry/);
  assert.equal(liveSlip({ agentId: '1799', amountMicroCcd: '1000000', badge: 'JyP9U26JEmrW2MmEkefbm', agentKeyHex: RUN.agentKeyHex, held: { signedAt: 'x', agentSignatureHex: RUN.acceptedPaymentSigHex } }).slip, null);
});

test('the broker\u2019s own "not run" mark (ok: null) is never a pass, even on a paid request', () => {
  const rows = publicChecks({ checks: { ...brokerChecks('Active'), memo: { ok: null, is: 'no payment attached yet', mustBe: 'x' } }, failed: [] });
  assert.equal(rows.find((r) => r.name === 'memo').state, 'not_checked');
  assert.equal(rows.find((r) => r.name === 'memo').reason, 'no payment yet');
  assert.equal(rows.find((r) => r.name === 'payer').state, 'pass');
});

test('a registry our broker couldn\u2019t read when the signed deposit arrived: the refused slip, with that reason', async () => {
  const { deps } = fakes({
    sendDeposit: async () => ({ status: 403, body: { deposit: 'refused', stage: 'on-request', failed: ['registry'], brokerSignature: null, checks: {} } }),
  });
  let reads = 0;
  const live = deps.readStatus;
  deps.readStatus = async (...a) => { reads += 1; if (reads > 1) throw new Error('registry down'); return live(...a); };
  const app = await serve(deps);
  await app.call('GET', '/api/status');
  await app.call('POST', '/api/sign');
  const o = (await app.call('POST', '/api/send')).json.outcome;
  const run = (await app.call('GET', `/slip/${o.id}/run.json`)).json;
  app.close();
  assert.equal(o.slipUrl, `/slip/${o.id}/deposit-slip-hero.html#refused`);
  assert.equal(run.reason, 'The broker couldn’t read the registry.');
  assert.equal(run.badgeShort, RUN.badgeShort, 'the badge from the last read that answered');
  assert.notEqual(run.verified, true);
  assert.equal(o.checks.length, 7);
});

test('a registry our broker couldn\u2019t read at the request for terms: an error beside Sign, nothing signed, no refused slip', async () => {
  const { deps, calls } = fakes({
    requestTerms: async () => ({ status: 403, body: { deposit: 'refused', stage: 'on-request', failed: ['registry'], brokerSignature: null, checks: {} } }),
  });
  const app = await serve(deps);
  await app.call('GET', '/api/status');
  const res = await app.call('POST', '/api/sign');
  const state = (await app.call('GET', '/api/state')).json;
  app.close();
  assert.equal(res.status, 502);
  assert.match(res.json.error, /couldn’t read the Agent Registry.*Nothing was signed/);
  assert.equal(state.last, null);
  assert.equal(state.held, null);
  assert.equal(state.slip.state, 'blank', 'the slip stays as it was');
  assert.ok(!calls.includes('sign'));
});

test('discard: the held deposit is dropped, nothing is sent, and Sign works again', async () => {
  const { deps, calls } = fakes();
  const app = await serve(deps);
  assert.equal((await app.call('POST', '/api/discard')).status, 409, 'nothing to discard');
  await app.call('POST', '/api/sign');
  assert.equal((await app.call('POST', '/api/sign')).status, 409, 'one held deposit at a time');
  const res = await app.call('POST', '/api/discard');
  const state = (await app.call('GET', '/api/state')).json;
  assert.equal(res.status, 200);
  assert.equal(state.held, null);
  assert.equal(state.last, null);
  assert.equal(state.slip.state, 'blank');
  assert.equal((await app.call('POST', '/api/send')).status, 409, 'nothing left to send');
  assert.equal((await app.call('POST', '/api/sign')).status, 200);
  app.close();
  assert.ok(!calls.some((c) => Array.isArray(c) && c[0] === 'send'), 'our broker never saw it');
  assert.ok(calls.some((c) => Array.isArray(c) && c[1] === 'deposit-discarded'));
});

test('discard waits for a testnet call in flight', async () => {
  let release;
  const { deps } = fakes({ sendDeposit: () => new Promise((r) => { release = () => r({ status: 500, body: {} }); }) });
  const app = await serve(deps);
  await app.call('POST', '/api/sign');
  const sending = app.call('POST', '/api/send');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal((await app.call('POST', '/api/discard')).status, 409);
  release();
  await sending;
  app.close();
});

test('no revoke once the registry shows Revoked: the server refuses and the state says so', async () => {
  const { deps, calls } = fakes({ readStatus: async () => ({ registryStatus: 'Revoked', badge: RUN.badgeShort, revokedAt: '2026-12-04T13:03:42.605+00:00' }) });
  const app = await serve(deps);
  assert.equal((await app.call('GET', '/api/state')).json.canRevoke, true, 'before any read');
  await app.call('GET', '/api/status');
  assert.equal((await app.call('GET', '/api/state')).json.canRevoke, false);
  const res = await app.call('POST', '/api/revoke', { confirm: '1741' });
  app.close();
  assert.equal(res.status, 409);
  assert.match(res.json.error, /already shows Agent 1741 Revoked/);
  assert.ok(!calls.includes('revoke'), 'no transaction spent on an error');
});

test('after this app revokes the agent, it never sends a second revoke', async () => {
  const { deps, calls } = fakes();
  const app = await serve(deps);
  assert.equal((await app.call('POST', '/api/revoke', { confirm: '1741' })).status, 200);
  assert.equal((await app.call('GET', '/api/state')).json.canRevoke, false);
  assert.equal((await app.call('POST', '/api/revoke', { confirm: '1741' })).status, 409);
  app.close();
  assert.equal(calls.filter((c) => c === 'revoke').length, 1);
});

test('no running timing figure while a call is in flight', () => {
  const js = fs.readFileSync(new URL('public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /setInterval/);
  assert.doesNotMatch(js, /\} s`/);
});

test('the name comes before the registry in the DOM, and the checks are not counted in their label', () => {
  const html = fs.readFileSync(new URL('public/index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('<h1>') < html.indexOf('id="registry-title"'));
  assert.doesNotMatch(html, /six checks/);
});

// The one-page app's HTTP routes. Every testnet action comes in through `deps` (see live.mjs), so tests can run without funds.
// Nothing here ever holds a key: deps return public values only.
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { liveSlip, publicChecks, refusalReasons, slipFor, TERMS_NOTE } from './slip.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const DESIGN = path.resolve(HERE, '../../design');
const SLIP_FILES = {
  'deposit-slip-hero.html': path.join(DESIGN, 'pitches/src/deposit-slip-hero.html'),
  'sig-path.js': path.join(DESIGN, 'pitches/src/sig-path.js'),
};
const BADGE_DIR = path.join(DESIGN, 'brand/badge/svg');
const PUBLIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
  '/clock.js': ['clock.js', 'text/javascript; charset=utf-8'],
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
export const HOLD_MS = 5 * 60_000 - 15_000; // the broker forgets a deposit reference after 5 minutes
const MAX_BODY = 1024;

export function createApp(deps) {
  const { agentId, amountMicroCcd, neverRevoke = [], holdMs = HOLD_MS } = deps.config;
  const now = deps.now ?? Date.now;
  const outcomes = new Map();
  let held; // the deposit the agent has signed and not yet sent
  let last; // id of the latest outcome
  let busy = null;
  let revoked = null; // the last revoke this app sent
  let lastStatus = null; // the latest registry read: { badge, registryStatus, active, stale }
  const liveSlips = new Map(); // slips drawn before our broker answered, by content hash

  // Every registry read goes through here, so the slip's badge circle follows the latest read.
  async function readStatus() {
    try {
      const s = await deps.readStatus(agentId);
      lastStatus = {
        badge: s.badge ?? lastStatus?.badge ?? null, registryStatus: s.registryStatus ?? null, active: s.registryStatus === 'Active', stale: s.registryStatus == null,
      };
      return s;
    } catch (err) {
      lastStatus = lastStatus && { ...lastStatus, active: false, stale: true };
      throw err;
    }
  }

  // The slip the page shows now: the held deposit, else the last answer, else the blank slip.
  // The official badge never sits on a slip for an agent the latest read doesn't show Active.
  function currentSlip() {
    const heldNow = held && held.expiresAt > now() ? heldView() : null;
    const o = outcomes.get(last);
    if (!heldNow && o) {
      // The deposit stands after a revoke, but the official badge leaves the slip: the twin is drawn as #settled.
      const hash = o.slipHash === '#accepted' && !lastStatus?.active ? '#settled' : o.slipHash;
      return { url: o.slip ? `/slip/${o.id}/deposit-slip-hero.html${hash}` : null, state: o.slipState, unavailable: o.slipUnavailable };
    }
    const drawn = liveSlip({
      agentId, amountMicroCcd, badge: lastStatus?.badge, verified: Boolean(lastStatus?.active && !lastStatus.stale),
      agentKeyHex: deps.agentKeyHex, held: heldNow,
    });
    const state = heldNow ? 'held' : 'blank';
    if (!drawn.slip) return { url: null, state, unavailable: drawn.reason };
    const id = createHash('sha256').update(JSON.stringify(drawn.slip)).digest('hex').slice(0, 16);
    liveSlips.set(id, drawn.slip);
    return { url: `/slip/${id}/deposit-slip-hero.html${drawn.hash}`, state, unavailable: null };
  }

  // One testnet action at a time: two signers on one account would collide on the nonce.
  async function exclusive(name, work, failed) {
    if (busy) return { status: 409, body: { error: `Busy: ${busy}. Wait for it to finish.` } };
    busy = name;
    try {
      return await work();
    } catch (err) {
      return { status: 502, body: { error: `${failed}: ${err.message}` } };
    } finally {
      busy = null;
    }
  }

  const heldView = () => held && {
    agentId: held.agentId, signedAt: new Date(held.signedAt).toISOString(), expiresAt: new Date(held.expiresAt).toISOString(),
    agentSignatureHex: held.agentSignatureHex, expired: held.expiresAt <= now(), msLeft: Math.max(0, held.expiresAt - now()),
    sendError: held.sendError ?? null,
  };

  function keep(outcome) {
    const id = randomBytes(8).toString('hex');
    const drawn = slipFor(outcome);
    const slipState = { '#accepted': 'accepted', '': 'revoked', '#refused': 'refused', '#unsigned': 'unsigned' }[drawn.hash] ?? null;
    const kept = { id, ...outcome, slip: drawn.slip, slipHash: drawn.hash ?? null, slipState, slipUnavailable: drawn.slip ? null : drawn.reason };
    outcomes.set(id, kept);
    last = id;
    deps.log?.({ event: `deposit-${outcome.kind}`, ...outcome });
    return kept;
  }

  const outcomeView = (o) => o && {
    id: o.id, kind: o.kind, stage: o.stage, agentId: o.agentId, at: o.at, httpStatus: o.httpStatus,
    transaction: o.transaction, explorer: o.explorer, brokerSigned: Boolean(o.brokerSignatureHex), brokerSignatureHex: o.brokerSignatureHex,
    agentSignatureHex: o.agentSignatureHex, checks: o.checks, failed: o.failed, registryStatus: o.registryStatus,
    reasons: o.reasons ?? [], note: o.note ?? null, feePaidByBroker: o.feePaidByBroker ?? false, revokedAt: o.revokedAt ?? null,
    slipUrl: o.slip ? `/slip/${o.id}/deposit-slip-hero.html${o.slipHash}` : null, slipUnavailable: o.slipUnavailable,
  };

  async function sign() {
    // A deposit our broker answered with an error may be replaced: its reference may already be used up.
    if (held && held.expiresAt > now() && !held.sendError) {
      return { status: 409, body: { error: 'The agent already holds a signed deposit. Send it first.', held: heldView() } };
    }
    const terms = await deps.requestTerms(agentId);
    if (terms.status === 403 && terms.body?.failed?.includes('registry')) {
      // Nothing was signed, so there is no slip to draw: an error beside Sign, and the slip stays as it was.
      const error = 'Our broker couldn’t read the Agent Registry, so it gave no payment terms. Nothing was signed. Try again.';
      deps.log?.({ event: 'terms-error', agentId, httpStatus: 403, failed: terms.body.failed, message: error });
      return { status: 502, body: { error } };
    }
    if (terms.status === 403) {
      // Our broker gave no payment terms, so the agent had nothing to sign.
      const registryStatus = terms.body?.checks?.status?.is ?? null;
      const status = await readStatus().catch(() => null);
      const kept = keep({
        kind: 'refused', stage: 'terms', agentId, at: new Date(now()).toISOString(), httpStatus: 403, amountMicroCcd,
        failed: terms.body?.failed ?? [], checks: publicChecks(terms.body, { paid: false }), registryStatus,
        reasons: refusalReasons(terms.body ?? {}, agentId), note: TERMS_NOTE, badge: status?.badge ?? null, revokedAt: status?.revokedAt ?? null,
        transaction: null, explorer: null, brokerSignatureHex: null, agentSignatureHex: null,
      });
      return { status: 200, body: { refused: outcomeView(kept) } };
    }
    if (terms.status !== 402) return { status: 502, body: { error: `Our broker answered ${terms.status} to a request for terms.` } };
    const signed = await deps.signDeposit(agentId);
    held = { agentId, headers: signed.headers, agentSignatureHex: signed.agentSignatureHex, signedAt: now(), expiresAt: now() + holdMs };
    deps.log?.({ event: 'agent-signed', agentId, agentSignatureHex: signed.agentSignatureHex });
    return { status: 200, body: { held: heldView() } };
  }

  async function send() {
    if (!held) return { status: 409, body: { error: 'The agent has not signed a deposit yet.' } };
    if (held.expiresAt <= now()) {
      held = undefined;
      return { status: 409, body: { error: 'The signed deposit expired before it was sent. Sign a new one.' } };
    }
    const sending = held;
    let reply;
    try {
      reply = await deps.sendDeposit(sending.agentId, sending.headers);
    } catch (err) {
      return keepAfterError(sending, `Couldn’t reach our broker: ${err.message}. The signed deposit is still held. Send it again, or sign a new one.`);
    }
    const accepted = reply.status === 200 && reply.body?.deposit === 'accepted';
    if (!accepted && reply.status !== 403) {
      // Our broker takes a reference once, whatever the answer, so a resend after an error is most likely refused at the memo check.
      const detail = reply.body?.error ? ` with “${String(reply.body.error).slice(0, 200)}”` : '';
      return keepAfterError(sending, `Our broker answered HTTP ${reply.status}${detail}. The signed deposit is still held, but our broker takes each reference once and will most likely refuse it. Sign a new deposit to try again.`);
    }
    held = undefined; // our broker answered: the reference is used up
    const common = {
      agentId: sending.agentId, at: new Date(now()).toISOString(), httpStatus: reply.status, amountMicroCcd,
      agentSignatureHex: sending.agentSignatureHex, agentKeyHex: deps.agentKeyHex, brokerKeyHex: deps.brokerKeyHex,
    };
    let outcome;
    if (accepted) {
      // The sponsored fee is read from the finalized transaction itself, never assumed.
      const tx = await deps.readTransaction?.(reply.body.transaction).catch(() => null);
      outcome = {
        ...common, kind: 'accepted', stage: 'settled', transaction: reply.body.transaction, explorer: reply.body.explorer,
        brokerSignatureHex: reply.body.brokerSignature?.[0]?.[0] ?? null,
        failed: [], checks: publicChecks(reply.body.checks), registryStatus: reply.body.checks?.checks?.status?.is ?? null,
        feePaidByBroker: Boolean(tx?.outcome === 'success' && tx.cost === '0' && deps.brokerAddress && tx.sponsor?.sponsor === deps.brokerAddress),
      };
    } else {
      outcome = {
        ...common, kind: 'refused', stage: reply.body?.stage ?? null, transaction: null, explorer: null, brokerSignatureHex: null,
        failed: reply.body?.failed ?? [], checks: publicChecks(reply.body), registryStatus: reply.body?.checks?.status?.is ?? null,
        reasons: refusalReasons(reply.body ?? {}, sending.agentId),
      };
    }
    const status = await readStatus().catch(() => null);
    // The badge string names the agent and never changes, so the last one read stands in if this read failed.
    Object.assign(outcome, { badge: status?.badge ?? lastStatus?.badge ?? null, revokedAt: status?.revokedAt ?? null });
    return { status: 200, body: { outcome: outcomeView(keep(outcome)) } };
  }

  function keepAfterError(sending, message) {
    sending.sendError = { message, at: new Date(now()).toISOString() };
    deps.log?.({ event: 'send-error', agentId: sending.agentId, message });
    return { status: 502, body: { error: message, held: heldView() } };
  }

  // Nothing to revoke once the latest read, or this app's own revoke, shows the agent Revoked: no fee spent on an error.
  const alreadyRevoked = () => Boolean(revoked) || lastStatus?.registryStatus === 'Revoked';

  async function revoke(body) {
    if (neverRevoke.includes(String(agentId))) {
      return { status: 403, body: { error: `Agent ${agentId} is the project’s standing Active agent. This app never revokes it.` } };
    }
    if (alreadyRevoked()) return { status: 409, body: { error: `The registry already shows Agent ${agentId} Revoked. There is nothing left to revoke.` } };
    if (String(body?.confirm) !== String(agentId)) return { status: 400, body: { error: `Send {"confirm": "${agentId}"} to revoke.` } };
    const done = await deps.revoke(agentId);
    revoked = done;
    deps.log?.({ event: 'owner-revoked', agentId, ...done });
    return { status: 200, body: { revoke: done } };
  }

  // Drops the held deposit. It was never sent, so our broker never saw it; its reference simply expires.
  function discard() {
    if (busy) return { status: 409, body: { error: `Busy: ${busy}. Wait for it to finish.` } };
    if (!held) return { status: 409, body: { error: 'There is no signed deposit to discard.' } };
    deps.log?.({ event: 'deposit-discarded', agentId: held.agentId, agentSignatureHex: held.agentSignatureHex });
    held = undefined;
    return { status: 200, body: { discarded: true } };
  }

  const routes = {
    'GET /api/status': async () => ({ status: 200, body: await readStatus() }),
    'GET /api/state': async () => ({
      status: 200,
      body: {
        agentId, amountMicroCcd, canRevoke: !neverRevoke.includes(String(agentId)) && !alreadyRevoked(), busy, held: heldView() ?? null,
        last: outcomeView(outcomes.get(last)) ?? null, revoked, slip: currentSlip(),
      },
    }),
    'POST /api/sign': () => exclusive('the agent is signing a deposit', sign, 'The agent couldn’t sign a deposit'),
    'POST /api/send': () => exclusive('our broker is checking a deposit', send, 'The deposit couldn’t be sent'),
    'POST /api/discard': async () => discard(),
    'POST /api/revoke': (body) => exclusive('the owner is revoking the agent', () => revoke(body), 'The revoke didn’t go through'),
  };

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    let reply;
    try {
      const route = routes[`${req.method} ${url.pathname}`];
      if (route) {
        const body = req.method === 'POST' ? await readJson(req) : undefined;
        reply = body === null ? { status: 400, body: { error: 'malformed JSON body' } } : await route(body);
      } else if (req.method === 'GET') {
        reply = serveFile(url.pathname, (id) => outcomes.get(id)?.slip ?? liveSlips.get(id));
      }
    } catch (err) {
      reply = { status: 500, body: { error: err.message } };
    }
    reply ??= { status: 404, body: { error: 'not found' } };
    if (reply.file) {
      res.writeHead(200, { 'content-type': reply.type, 'cache-control': 'no-store' }).end(reply.file);
    } else {
      res.writeHead(reply.status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        .end(JSON.stringify(reply.body));
    }
  };
}

async function readJson(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > MAX_BODY) return null;
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Only named files: the page, Jony's slip source as is, its run.json from a live outcome, and the official badge SVGs.
function serveFile(pathname, slipById) {
  if (PUBLIC[pathname]) {
    const [name, type] = PUBLIC[pathname];
    return { file: fs.readFileSync(path.join(HERE, 'public', name)), type };
  }
  const slip = /^\/slip\/([0-9a-f]{16})\/([\w.-]+)$/.exec(pathname);
  if (slip) {
    const run = slipById(slip[1]);
    if (!run) return undefined;
    if (slip[2] === 'run.json') return { file: JSON.stringify(run), type: 'application/json; charset=utf-8' };
    const file = SLIP_FILES[slip[2]];
    return file && { file: fs.readFileSync(file), type: TYPES[path.extname(file)] };
  }
  const badge = /^\/brand\/badge\/svg\/([\w.-]+\.svg)$/.exec(pathname);
  if (badge && fs.readdirSync(BADGE_DIR).includes(badge[1])) {
    return { file: fs.readFileSync(path.join(BADGE_DIR, badge[1])), type: TYPES['.svg'] };
  }
  return undefined;
}

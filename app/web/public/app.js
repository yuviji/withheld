// The page only shows what the server read or did on testnet. A value that could not be read says "unavailable".
// Every time is on the slip's clock: Zurich, labelled CET.
import { zurichClock } from '/clock.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const at = (iso) => zurichClock(iso, { seconds: true }) ?? 'unavailable';
const ccd = (micro) => (micro == null ? 'unavailable' : `${(Number(micro) / 1e6).toFixed(2)} CCD`);
const or = (v) => (v == null ? 'unavailable' : v);

function fit() {
  document.documentElement.style.setProperty('--z', Math.min(1, document.documentElement.clientWidth / 1600));
}
addEventListener('resize', fit);
fit();

let state = {};
let status = {};
let lastReadAt = null; // the last registry read that answered
let inFlight = false;
let ticking;
let expiry;
const errors = { sign: '', send: '', revoke: '' }; // each cleared only when its own action runs again

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Couldn’t reach the app’s server on this machine.');
  }
  const json = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json;
}

// While a testnet call runs: a running count of seconds (progress only, never part of a result) and every button off.
function working(text) {
  inFlight = true;
  clearInterval(ticking);
  const started = Date.now();
  const show = () => { $('busy').textContent = `${text} ${Math.round((Date.now() - started) / 1000)} s`; };
  show();
  ticking = setInterval(show, 1000);
  for (const b of document.querySelectorAll('button')) b.disabled = true;
}

function idle() {
  inFlight = false;
  clearInterval(ticking);
  $('busy').textContent = '';
  paintButtons();
}

function paintStatus(s) {
  status = s;
  const agent = `Agent ${state.agentId ?? s.agentId}`;
  $('agent').textContent = agent;
  $('badge').textContent = or(s.badge);
  $('verified').hidden = s.registryStatus !== 'Active';
  $('registry-status').textContent = or(s.registryStatus);
  if (s.stale) {
    $('registry-read').textContent = lastReadAt
      ? `Last read ${at(lastReadAt)}. The latest read failed.`
      : 'Couldn’t read the Agent Registry.';
  } else {
    $('registry-read').textContent = s.registryStatus == null
      ? `Couldn’t read the Agent Registry at ${at(s.readAt)}.`
      : `Read from the Agent Registry at ${at(s.readAt)}.`;
  }
  $('wallet').textContent = or(s.payingWallet);
  $('wallet-registered').textContent = s.payingWalletIsRegistered == null
    ? 'Registered wallet: unavailable'
    : s.payingWalletIsRegistered
      ? `The Agent Registry lists it as ${agent}’s wallet.`
      : `Not ${agent}’s registered wallet. The registry lists ${s.registeredWallet}.`;
  $('wallet-balance').textContent = `Balance: ${ccd(s.walletMicroCcd)}`;
}

const VERDICT = { pass: 'passes', fail: 'fails' };

function checksTable(rows) {
  if (!rows?.length) return '';
  return `<table class="checks"><tbody>${rows.map((r) => `<tr class="check-${r.state}">
    <td>${esc(r.label)}</td>
    <td class="is">${r.state === 'not_checked' ? '' : esc(r.is ?? 'unavailable')}</td>
    <td>${r.state === 'not_checked' ? `not checked: ${esc(r.reason)}` : VERDICT[r.state]}</td></tr>`).join('')}</tbody></table>`;
}

function paintHeld(held) {
  clearTimeout(expiry);
  if (!held) { $('held').innerHTML = ''; return; }
  if (held.expired) {
    $('held').innerHTML = '<p>The signed deposit expired before it was sent. Sign a new one.</p>';
    return;
  }
  $('held').innerHTML = `<p class="say">Signed at ${at(held.signedAt)}. Not sent yet.</p>
    <p>Our broker forgets the reference at about ${at(held.expiresAt)}.</p>
    <p class="mono">${esc(held.agentSignatureHex)}</p>`;
  // Expire on the server's count, so Send turns off without a click.
  expiry = setTimeout(() => {
    state.held = { ...held, expired: true };
    paintHeld(state.held);
    paintErrors();
    const hadFocus = document.activeElement === $('send');
    paintButtons();
    if (hadFocus && !inFlight) $('sign').focus();
  }, held.msLeft);
}

function paintOutcome(o) {
  if (!o) { $('outcome').innerHTML = ''; showSlip(null); return; }
  let html;
  if (o.kind === 'accepted') {
    html = `<p class="say">Our broker co-signed. Deposit received.</p>
      <p>${o.feePaidByBroker ? 'x402 payment. Fee paid by our broker; the agent paid 0 CCD in fees.' : 'x402 payment.'}</p>
      <p class="mono">${esc(o.transaction)}</p>
      <a href="${esc(o.explorer)}" target="_blank" rel="noopener">Open the transaction on CCDScan</a>`;
  } else {
    html = `<p class="say">Our broker did not sign. No transaction.</p>
      ${(o.reasons ?? []).map((r) => `<p class="reason">${esc(r)}</p>`).join('')}
      ${o.note ? `<p>${esc(o.note)}</p>` : ''}`;
  }
  $('outcome').innerHTML = `${html}<p class="note">Answered at ${at(o.at)}.</p>${checksTable(o.checks)}`;
  showSlip(o);
}

function showSlip(o) {
  const url = o?.slipUrl;
  $('slip').hidden = !url;
  $('slip-none').hidden = Boolean(o); // only before the first answer; a refusal's reasons sit with the outcome
  if (url && $('slip-frame').dataset.src !== url) {
    $('slip-frame').dataset.src = url;
    $('slip-frame').src = url;
  }
}

// The revoke time comes from the registry, the same value the slip prints, so both read the same.
function paintRevoke(r) {
  if (!r) { $('revoke-result').innerHTML = ''; return; }
  const when = status.registryStatus === 'Revoked' ? zurichClock(status.revokedAt) : null;
  $('revoke-result').innerHTML = `<p class="say">${when ? `Owner revoked this agent at ${when}.` : 'Owner revoked this agent.'}</p>
    <p class="mono">${esc(r.transaction)}</p>
    <a href="${esc(r.explorer)}" target="_blank" rel="noopener">Open the revoke on CCDScan</a>`;
}

function paintErrors() {
  $('sign-error').textContent = errors.sign;
  const kept = state.held && !state.held.expired ? state.held.sendError?.message : '';
  $('send-error').textContent = errors.send || kept || '';
  $('revoke-error').textContent = errors.revoke;
}

function disarmRevoke() {
  $('revoke-confirm').hidden = true;
  $('revoke').hidden = !state.canRevoke;
}

function paintButtons() {
  if (inFlight) return;
  const held = state.held && !state.held.expired;
  $('sign').disabled = Boolean(held && !state.held.sendError);
  $('send').disabled = !held;
  $('refresh').disabled = false;
  const canRevoke = Boolean(state.canRevoke) && status.registryStatus === 'Active';
  $('revoke').disabled = !canRevoke;
  $('revoke-yes').disabled = !canRevoke;
  $('revoke-cancel').disabled = false;
  if (!canRevoke) disarmRevoke();
}

function firstEnabled(...ids) {
  const next = ids.map($).find((b) => !b.disabled && !b.hidden);
  next?.focus();
}

async function loadState() {
  state = await api('GET', '/api/state');
  const agent = `Agent ${state.agentId}`;
  $('agent-explain').textContent = `Asks our broker for x402 payment terms, then signs a ${(Number(state.amountMicroCcd) / 1e6).toFixed(2)} CCD deposit from its registered wallet. The memo names the agent and a one-time reference.`;
  $('revoke-question').textContent = `Revoke ${agent} on testnet? This can’t be undone.`;
  $('revoke-yes').textContent = `Revoke ${agent}`;
  if (!state.canRevoke) $('owner-explain').textContent = `Revoking ${agent} is switched off in this app.`;
  disarmRevoke();
  paintHeld(state.held);
  paintOutcome(state.last);
  paintRevoke(state.revoked);
  paintErrors();
  paintButtons();
}

async function refresh() {
  working('Reading the Agent Registry on testnet.');
  try {
    const s = await api('GET', '/api/status');
    if (s.registryStatus != null) lastReadAt = s.readAt;
    paintStatus(s);
  } catch {
    // Never leave an old status on screen next to a failed read.
    paintStatus({ ...status, registryStatus: null, payingWalletIsRegistered: null, walletMicroCcd: null, stale: true });
  }
  paintRevoke(state.revoked);
  idle();
}

async function act(name, text, path, body) {
  errors[name] = '';
  paintErrors();
  working(text);
  try {
    await api('POST', path, body);
  } catch (err) {
    errors[name] = err.message;
  }
  await loadState().catch(() => {});
  // A send error that kept the deposit is already on the held deposit; show it once.
  if (name === 'send' && errors.send === state.held?.sendError?.message) errors.send = '';
  paintErrors();
  idle();
}

$('refresh').onclick = async () => {
  await refresh();
  $('refresh').focus();
};
$('sign').onclick = async () => {
  await act('sign', 'The agent is asking our broker for terms and signing.', '/api/sign');
  firstEnabled('send', 'sign');
};
$('send').onclick = async () => {
  await act('send', 'Our broker is checking the Agent Registry. An accepted deposit waits for finalization.', '/api/send');
  await refresh();
  firstEnabled('sign', 'send');
};
$('revoke').onclick = () => {
  $('revoke').hidden = true;
  $('revoke-confirm').hidden = false;
  $('revoke-cancel').focus();
};
$('revoke-cancel').onclick = () => {
  disarmRevoke();
  $('revoke').focus();
};
$('revoke-yes').onclick = async () => {
  disarmRevoke();
  await act('revoke', 'The owner is revoking the agent. Waiting for finalization.', '/api/revoke', { confirm: state.agentId });
  await refresh();
  if (state.held && !state.held.expired) firstEnabled('send', 'sign');
  else firstEnabled('sign', 'refresh');
};

loadState().catch((err) => { errors.sign = err.message; paintErrors(); }).then(refresh);

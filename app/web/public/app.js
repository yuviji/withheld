// The page only shows what the server read or did on testnet. A value that could not be read says "Unavailable".
// Every time is on the slip's clock: Zurich, labelled CET.
import { zurichClock } from '/clock.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nb = (t) => t?.replace(' C', '\u00a0C'); // "14:03 CET" never breaks before the zone
const at = (iso) => nb(zurichClock(iso, { seconds: true })) ?? 'unavailable';
const atMinute = (iso) => nb(zurichClock(iso)) ?? 'unavailable';
const ccd = (micro) => (micro == null ? 'unavailable' : `${(Number(micro) / 1e6).toFixed(2)} CCD`);
const shortHash = (h) => (h && h.length > 16 ? `${h.slice(0, 8)}…${h.slice(-4)}` : h);

// The slip is a 1600×1000 figure, scaled to its column (and, on a desktop, to the window's height). Text outside it is never scaled.
function fit() {
  const desktop = matchMedia('(min-width: 1100px)').matches;
  const width = desktop ? document.querySelector('.left').clientWidth : document.documentElement.clientWidth;
  const s = desktop ? Math.min(width / 1600, innerHeight / 1000) : width / 1600;
  document.documentElement.style.setProperty('--s', s.toFixed(4));
}
addEventListener('resize', fit);
fit();

let state = {};
let status = {};
let lastReadAt = null; // the last registry read that answered
let inFlight = false;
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

// While a testnet call runs: one sentence beside the action, announced once, and every button off. No count: no timing figure on the page.
function working(where, text) {
  inFlight = true;
  $(`busy-${where}`).textContent = text;
  for (const b of document.querySelectorAll('button')) b.disabled = true;
}

function idle() {
  inFlight = false;
  for (const el of document.querySelectorAll('.busy')) el.textContent = '';
  paintButtons();
}

const agentName = () => `Agent ${state.agentId ?? status.agentId ?? ''}`.trim();

// A value the read didn't return says "Unavailable" in the page's own type, not in the mono of an address.
function paintValue(el, v) {
  el.textContent = v ?? 'Unavailable';
  el.classList.toggle('mono', v != null);
}

function paintStatus(s) {
  status = s;
  const agent = agentName();
  paintValue($('badge'), s.badge);
  $('verified').hidden = s.registryStatus !== 'Active';
  $('registry-status').textContent = s.registryStatus ?? 'Unavailable';
  if (s.stale) {
    $('registry-read').textContent = lastReadAt ? `Last read ${at(lastReadAt)}. The latest read failed.` : 'Couldn’t read it.';
  } else {
    $('registry-read').textContent = s.registryStatus == null ? `Couldn’t read it at ${at(s.readAt)}.` : `Read at ${at(s.readAt)}.`;
  }
  paintValue($('wallet'), s.payingWallet);
  $('wallet-registered').innerHTML = s.payingWalletIsRegistered == null
    ? 'Registered wallet unavailable'
    : s.payingWalletIsRegistered
      ? `Registered to ${esc(agent)}`
      : `Not ${esc(agent)}’s registered wallet. The registry lists ${s.registeredWallet == null ? 'no wallet it could read' : `<span class="mono">${esc(s.registeredWallet)}</span>`}`;
  $('wallet-balance').textContent = `Balance ${ccd(s.walletMicroCcd)}`;
}

const VERDICT = { pass: 'passes', fail: '<span class="fails">fails</span>' };

function paintChecks(rows, refused) {
  $('checks-wrap').hidden = !rows?.length;
  if (refused) $('checks-wrap').open = true;
  $('checks').innerHTML = rows?.length
    ? `<table class="checks"><tbody>${rows.map((r) => `<tr class="check-${r.state}">
    <td>${esc(r.label)}</td>
    <td${r.is == null ? '' : ' class="is"'}>${r.state === 'not_checked' ? '' : esc(r.is ?? 'Unavailable')}</td>
    <td>${r.state === 'not_checked' ? `not checked: ${esc(r.reason)}` : VERDICT[r.state]}</td></tr>`).join('')}</tbody></table>`
    : '';
}

function paintHeld(held) {
  clearTimeout(expiry);
  // Once the agent has signed anything, its step shows what it did instead of what it does.
  $('agent-explain').hidden = Boolean(held || state.last);
  $('discard').hidden = !held || held.expired;
  if (!held) { $('held').innerHTML = ''; return; }
  if (held.expired) {
    $('held').innerHTML = '<p class="say">The signed deposit expired before it was sent. Sign a new one.</p>';
    return;
  }
  $('held').innerHTML = `<p class="say">Signed at ${at(held.signedAt)}. Not sent yet.</p>
    <p>It expires at about ${atMinute(held.expiresAt)}.</p>`;
  // Expire on the server's count, so Send turns off without a click.
  expiry = setTimeout(() => {
    state.held = { ...held, expired: true };
    const hadFocus = [$('send'), $('discard')].includes(document.activeElement);
    paintHeld(state.held);
    paintErrors();
    paintButtons();
    if (hadFocus && !inFlight) $('sign').focus();
    if (!inFlight) loadState().catch(() => {}); // the slip drops the signature that can no longer be sent
  }, held.msLeft);
}

function paintOutcome(o) {
  // A newer signed deposit replaces the last answer in the Broker step; its checks stay below.
  const showing = o && !(state.held && !state.held.expired);
  $('broker-explain').hidden = Boolean(showing);
  paintChecks(o?.checks, o?.kind === 'refused');
  if (!showing) { $('outcome').innerHTML = ''; return; }
  let html;
  if (o.kind === 'accepted') {
    html = `<p class="say">Co-signed at ${at(o.at)}. Deposit received.</p>
      <p>${o.feePaidByBroker ? 'x402 payment. Fee paid by our broker; the agent paid 0 CCD in fees.' : 'x402 payment.'}</p>
      <p><a href="${esc(o.explorer)}" target="_blank" rel="noopener">Open <span class="mono">${esc(shortHash(o.transaction))}</span> on CCDScan</a></p>`;
  } else {
    // A refusal by an agent the registry still shows Active: the badge alone was not enough.
    const stillActive = o.stage !== 'terms' && o.registryStatus === 'Active' && !o.failed?.includes('status');
    html = `<p class="say">Refused at ${at(o.at)}. No transaction.</p>
      ${(o.reasons ?? []).map((r) => `<p>${esc(r)}</p>`).join('')}
      ${o.note ? `<p>${esc(o.note)}</p>` : ''}
      ${stillActive ? `<p>The registry still shows ${esc(agentName())} Active and verified. Our broker refused on the check above.</p>` : ''}`;
  }
  $('outcome').innerHTML = html;
}

// What the slip says, for the figure's label (the frames themselves are hidden from assistive tech).
function slipLabel(slip, o) {
  const reason = o?.reasons?.[0] ?? '';
  switch (slip?.state) {
    case 'blank': return 'Deposit slip, nothing signed yet. The AI signs. The broker checks.';
    case 'held': return 'Deposit slip. The AI signed. Over to the broker. Not sent yet.';
    case 'accepted': return 'Deposit slip. The AI signed. So did the broker. Deposit received.';
    case 'revoked': return `Deposit slip. The AI signed. The broker didn’t. ${reason}`;
    case 'refused': return `Deposit slip. The AI signed. The broker didn’t. ${reason}`;
    case 'unsigned': return `Deposit slip. No one signed. The broker said no. ${reason}`;
    default: return 'No deposit slip.';
  }
}

// Two frames: the new state loads in the hidden one and replaces the shown one only once it has drawn.
let slipToken = 0;
function showSlip(slip) {
  const fig = $('slip');
  fig.setAttribute('aria-label', slipLabel(slip, state.last));
  fig.dataset.state = slip?.state ?? 'none';
  const frames = [$('slip-a'), $('slip-b')];
  const shown = frames.find((f) => f.classList.contains('on'));
  fig.classList.toggle('no-slip', !slip?.url);
  if (!slip?.url) {
    $('slip-none').textContent = slip?.unavailable ?? 'There is no slip to draw.';
    $('slip-none').hidden = false;
    for (const f of frames) f.classList.remove('on');
    fig.dataset.ready = '1';
    return;
  }
  $('slip-none').hidden = true;
  if (shown?.dataset.src === slip.url) { fig.dataset.ready = '1'; return; }
  const next = frames.find((f) => f !== shown);
  const token = ++slipToken;
  if (next.dataset.src === slip.url) { // already drawn there (a same-URL src would only be a fragment jump, with no load event)
    next.classList.add('on');
    shown?.classList.remove('on');
    fig.dataset.ready = '1';
    return;
  }
  fig.dataset.ready = '0';
  next.dataset.src = slip.url;
  next.src = slip.url;
  const started = Date.now();
  const swap = () => {
    if (token !== slipToken) return;
    let drawn = false;
    try { drawn = next.contentDocument?.querySelector('svg')?.childElementCount > 0; } catch { drawn = true; }
    if (!drawn && Date.now() - started < 4000) { setTimeout(swap, 50); return; }
    next.classList.add('on');
    shown?.classList.remove('on');
    fig.dataset.ready = '1';
  };
  next.onload = () => setTimeout(swap, 50);
}

// The revoke time comes from the registry, the same value the slip prints, so both read the same.
function paintRevoke(r) {
  $('owner-explain').hidden = Boolean(r);
  if (!r) { $('revoke-result').innerHTML = ''; return; }
  const when = status.registryStatus === 'Revoked' ? nb(zurichClock(status.revokedAt)) : null;
  $('revoke-result').innerHTML = `<p class="say">${when ? `Owner revoked ${esc(agentName())} at ${when}.` : `Owner revoked ${esc(agentName())}.`}</p>
    <p><a href="${esc(r.explorer)}" target="_blank" rel="noopener">Open the revoke on CCDScan</a></p>`;
}

function paintErrors() {
  $('sign-error').textContent = errors.sign;
  const kept = state.held && !state.held.expired ? state.held.sendError?.message : '';
  $('send-error').textContent = errors.send || kept || '';
  $('revoke-error').textContent = errors.revoke;
}

function disarmRevoke() {
  $('revoke-confirm').hidden = true;
  $('owner-explain').hidden = Boolean(state.revoked);
  $('revoke').hidden = !state.canRevoke || status.registryStatus === 'Revoked';
}

// One primary action at a time: the next step. Send while a signed deposit waits, otherwise Sign.
function paintButtons() {
  if (inFlight) return;
  const held = state.held && !state.held.expired;
  $('sign').disabled = Boolean(held && !state.held.sendError);
  $('send').disabled = !held;
  $('discard').disabled = !held;
  $('refresh').disabled = false;
  const canRevoke = Boolean(state.canRevoke) && status.registryStatus === 'Active';
  $('revoke').disabled = !canRevoke;
  $('revoke-yes').disabled = !canRevoke;
  $('revoke-cancel').disabled = false;
  if (!canRevoke) disarmRevoke();
  // Refused, and the registry shows Revoked: the story is over and the refused slip is the result. Signing again
  // stays possible, but quiet, so a stray click doesn't replace that slip.
  const over = !held && state.last?.kind === 'refused' && status.registryStatus === 'Revoked';
  const next = held && !state.held.sendError ? 'send' : over ? null : 'sign';
  $('sign').classList.toggle('primary', next === 'sign');
  $('send').classList.toggle('primary', next === 'send');
  $('sign').textContent = over ? 'Try another deposit' : state.last || state.held ? 'Sign a new deposit' : 'Sign a deposit';
}

// Focus moves to the next action without scrolling. On a narrow screen the slip is above the actions, so after an
// action the page brings the slip back into view: the result is on the slip.
function firstEnabled(...ids) {
  const next = ids.map($).find((b) => !b.disabled && !b.hidden);
  next?.focus({ preventScroll: true });
  if (!matchMedia('(min-width: 1100px)').matches) {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('slip').scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  }
}

async function loadState() {
  state = await api('GET', '/api/state');
  const agent = agentName();
  $('agent-explain').textContent = `Asks our broker for x402 payment terms, then signs a ${(Number(state.amountMicroCcd) / 1e6).toFixed(2)} CCD deposit from ${agent}’s registered wallet.`;
  $('revoke-question').textContent = state.held && !state.held.expired
    ? `Revoke ${agent} on testnet? Our broker then refuses its deposits, the signed one too. It can’t be undone.`
    : `Revoke ${agent} on testnet? Our broker then refuses its deposits. It can’t be undone.`;
  $('revoke').textContent = `Revoke ${agent}`;
  $('revoke-yes').textContent = `Yes, revoke ${agent}`;
  // Revoked first: the server also turns canRevoke off then, and that is not "switched off".
  $('owner-explain').textContent = status.registryStatus === 'Revoked'
    ? `The registry shows ${agent} as Revoked. There is nothing left to revoke.`
    : !state.canRevoke
      ? `Revoking ${agent} is switched off in this app.`
      : `Revokes ${agent} in the Agent Registry with a real testnet transaction. It can’t be undone.`;
  disarmRevoke();
  paintHeld(state.held);
  paintOutcome(state.last);
  paintRevoke(state.revoked);
  paintErrors();
  paintButtons();
  showSlip(state.slip);
}

async function readRegistry() {
  try {
    const s = await api('GET', '/api/status');
    if (s.registryStatus != null) lastReadAt = s.readAt;
    paintStatus(s);
  } catch {
    // Never leave an old status on screen next to a failed read.
    paintStatus({ ...status, registryStatus: null, payingWalletIsRegistered: null, walletMicroCcd: null, stale: true });
  }
}

async function refresh() {
  working('registry', 'Reading the Agent Registry on testnet.');
  await readRegistry();
  await loadState().catch((err) => { errors.sign = err.message; });
  paintErrors();
  idle();
}

async function act(name, text, path, body) {
  errors[name] = '';
  paintErrors();
  working(name, text);
  try {
    await api('POST', path, body);
  } catch (err) {
    errors[name] = err.message;
  }
  if (name !== 'sign') await readRegistry(); // a send or a revoke can change what the registry shows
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
  firstEnabled('sign', 'send');
};
$('discard').onclick = async () => {
  await act('sign', 'Discarding the signed deposit.', '/api/discard');
  firstEnabled('sign', 'refresh');
};
$('revoke').onclick = () => {
  $('revoke').hidden = true;
  $('owner-explain').hidden = true; // the question says it all while armed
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
  if (errors.revoke) firstEnabled('revoke', 'sign'); // try again, beside the error
  else if (state.held && !state.held.expired) firstEnabled('send', 'sign');
  else firstEnabled('sign', 'refresh');
};

refresh();

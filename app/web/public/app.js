// The page only shows what the server read or did on testnet. A value that could not be read says "unavailable".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const time = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'unavailable');
const ccd = (micro) => (micro == null ? 'unavailable' : `${(Number(micro) / 1e6).toFixed(2)} CCD`);
const or = (v) => (v == null ? 'unavailable' : v);

function fit() {
  document.documentElement.style.setProperty('--z', Math.min(1, document.documentElement.clientWidth / 1600));
}
addEventListener('resize', fit);
fit();

let state = {};
let status = {};
let ticking;

async function api(method, path, body) {
  const res = await fetch(path, {
    method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json;
}

// While a testnet call runs: a running clock and every button off. `done(message)` stops it and leaves the message.
function working(text) {
  clearInterval(ticking);
  const started = Date.now();
  const show = () => { $('busy').textContent = `${text} ${Math.round((Date.now() - started) / 1000)} s`; };
  show();
  ticking = setInterval(show, 1000);
  for (const b of document.querySelectorAll('button')) b.disabled = true;
}

function done(message = '') {
  clearInterval(ticking);
  $('busy').textContent = message;
  paintButtons();
}

function paintStatus(s) {
  status = s;
  $('agent').textContent = `Agent ${s.agentId}`;
  $('badge').textContent = or(s.badge);
  $('registry-status').textContent = or(s.registryStatus);
  $('registry-read').textContent = s.registryStatus == null
    ? `is_active could not be read at ${time(s.readAt)}.`
    : `The registry shows ${s.registryStatus}. Read from is_active at ${time(s.readAt)}.`;
  $('badge-valid').textContent = s.badgeValid == null
    ? 'check-badge: unavailable'
    : `check-badge: badge_valid ${s.badgeValid}. Status comes from is_active, because check-badge answers 200 for a revoked agent too.`;
  $('wallet').textContent = or(s.payingWallet);
  $('wallet-registered').textContent = s.payingWalletIsRegistered == null
    ? 'Registered wallet: unavailable'
    : s.payingWalletIsRegistered ? 'The registry lists it as this agent’s wallet.' : `Not this agent’s registered wallet (${s.registeredWallet}).`;
  $('wallet-balance').textContent = `Balance: ${ccd(s.walletMicroCcd)}`;
  if (s.unavailable?.length) $('wallet-balance').textContent += `. Unavailable: ${s.unavailable.map((u) => u.read).join(', ')}.`;
}

function checksTable(rows) {
  if (!rows?.length) return '';
  return `<table class="checks"><tbody>${rows.map((r) => `<tr>
    <td>${esc(r.label)}</td>
    <td class="is">${esc(Array.isArray(r.is) ? r.is.join(', ') || 'none' : r.is ?? 'unavailable')}</td>
    <td>${r.ok ? 'passes' : 'fails'}</td></tr>`).join('')}</tbody></table>`;
}

function paintHeld(held) {
  if (!held) { $('held').innerHTML = ''; return; }
  $('held').innerHTML = held.expired
    ? '<p>The signed deposit expired before it was sent. Sign a new one.</p>'
    : `<p class="say">Signed at ${time(held.signedAt)}. Not sent yet.</p>
       <p>Our broker forgets the reference at about ${time(held.expiresAt)}.</p>
       <p class="mono">${esc(held.agentSignatureHex)}</p>`;
}

function paintOutcome(o) {
  if (!o) { $('outcome').innerHTML = ''; showSlip(null); return; }
  let html;
  if (o.kind === 'accepted') {
    html = `<p class="say">Our broker co-signed. Deposit received.</p>
      <p class="mono">${esc(o.transaction)}</p>
      <a href="${esc(o.explorer)}" target="_blank" rel="noopener">Open the transaction on CCDScan</a>`;
  } else {
    const revoked = o.failed?.includes('status') && o.registryStatus === 'Revoked';
    html = `<p class="say">Our broker did not sign. No transaction.</p>
      ${revoked ? '<p>The registry shows Revoked.</p>' : ''}
      ${o.stage === 'terms' ? '<p>Our broker gave the agent no payment terms, so there was nothing to sign.</p>' : ''}
      <p>Failed: ${esc(o.failed?.join(', ') || 'unavailable')}.</p>`;
  }
  $('outcome').innerHTML = `${html}<p class="note">Answered at ${time(o.at)}.</p>${checksTable(o.checks)}`;
  showSlip(o);
}

function showSlip(o) {
  const url = o?.slipUrl;
  $('slip').hidden = !url;
  $('slip-none').hidden = Boolean(url);
  if (url && $('slip-frame').dataset.src !== url) {
    $('slip-frame').dataset.src = url;
    $('slip-frame').src = url;
  }
  if (o && !url) $('slip-none').textContent = `No slip for this answer: ${o.slipUnavailable}`;
}

function paintButtons() {
  if (state.busy) return;
  const held = state.held && !state.held.expired;
  $('sign').disabled = Boolean(held);
  $('send').disabled = !held;
  $('refresh').disabled = false;
  $('revoke').disabled = !state.canRevoke || status.registryStatus !== 'Active';
  if (!state.canRevoke) $('owner-explain').textContent = `Agent ${state.agentId} is the project’s standing Active agent, so this app never revokes it. Start the app with a newly registered agent to try the revoke.`;
}

async function loadState() {
  state = await api('GET', '/api/state');
  $('agent-explain').textContent = `Signs a ${(Number(state.amountMicroCcd) / 1e6).toFixed(2)} CCD deposit to our broker from its registered wallet. The memo names the agent and a one-time reference.`;
  paintHeld(state.held);
  paintOutcome(state.last);
  paintRevoke(state.revoked);
  paintButtons();
}

function paintRevoke(r) {
  $('revoke-result').innerHTML = r ? `<p class="say">Revoked by the owner. Seen finalized at ${time(r.finalizedSeenAt)}.</p>
    <p class="mono">${esc(r.transaction)}</p>
    <a href="${esc(r.explorer)}" target="_blank" rel="noopener">Open the revoke on CCDScan</a>` : '';
}

async function refresh() {
  working('Reading the registry on testnet.');
  let message = '';
  try {
    paintStatus(await api('GET', '/api/status'));
  } catch (err) {
    status = {};
    message = `Registry read failed: ${err.message}`;
  }
  done(message);
}

async function act(text, path, body, after) {
  working(text);
  let message = '';
  try {
    after(await api('POST', path, body));
  } catch (err) {
    message = err.message;
  }
  await loadState().catch(() => {});
  done(message);
}

$('refresh').onclick = refresh;
$('sign').onclick = () => act('The agent is asking our broker for terms and signing.', '/api/sign', null, () => {});
$('send').onclick = () => act('Our broker is checking the registry. An accepted deposit waits for finalization.', '/api/send', null, () => {})
  .then(refresh);
$('revoke').onclick = () => {
  if (!confirm(`Revoke agent ${state.agentId} on testnet? This cannot be undone.`)) return;
  act('The owner is revoking the agent. Waiting for finalization.', '/api/revoke', { confirm: state.agentId }, () => {
  }).then(refresh);
};

loadState().then(refresh);

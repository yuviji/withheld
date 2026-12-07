// The judge page. It talks to the API only through app/judge/CONTRACT.md and shows only what the API read or did on
// testnet. Every time is on the slip's clock: Zurich, labelled CET. No running counter and no timing figure anywhere.
import { zurichClock } from '/clock.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nb = (t) => t?.replace(' C', ' C'); // "14:03 CET" never breaks before the zone
const clock = (iso, seconds = false) => nb(zurichClock(iso, { seconds }));
const day = (iso) => new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', month: 'short', day: 'numeric' }).format(new Date(iso));
const short = (h, a = 8, b = 6) => (h && h.length > a + b + 1 ? `${h.slice(0, a)}…${h.slice(-b)}` : h);
const curly = (s) => String(s ?? '').replace(/'/g, '’');

const frame = $('slip-frame');
let api = { live: false, busy: false, agents: [], shop: null, recorded: [] };
let slip = { state: 'blank', run: null }; // what the slip shows now
let selected = 'owner';
let running = false;
let lastRun = null, lastOutcome = null, lastError = null; // the last finished run, for the next-step line and the retry label
let poll;
const sentence = (s) => { const t = curly(s).trim().replace(/^./, (x) => x.toUpperCase()); return t && !/[.!?]$/.test(t) ? `${t}.` : t; };
const same = (a, b) => curly(a).trim().toLowerCase() === curly(b).trim().toLowerCase();

// ---- Layout: the wide slip only while it can stay legible (its 24 px small type at >= 14 px) ----
const SMALLEST_SLIP = 24, FLOOR = 14, COLUMN = 420;
function layout() {
  const w = document.documentElement.clientWidth;
  const s = (w - COLUMN) / 1600;
  const wide = s >= FLOOR / SMALLEST_SLIP;
  document.documentElement.classList.toggle('wide', wide);
  document.documentElement.classList.toggle('portrait', !wide);
  if (wide) document.documentElement.style.setProperty('--s', s.toFixed(4));
}
addEventListener('resize', layout);
layout();

// ---- The slip: sent in place, never reloaded ----
function agentFor(key) { return api.agents.find((a) => a.key === key) ?? null; }
function agentById(id) { return api.agents.find((a) => a.agentId === id) ?? null; }

function baseRun(agent) {
  return {
    agentName: agent?.name ?? 'Agent', badgeShort: agent?.badge ?? '', verified: agent?.status === 'Active',
    currency: api.shop?.currency ?? 'CCD', amount: api.shop?.amount ?? '1.00', shopName: api.shop?.name ?? 'Demo wine shop (judge page)',
    asks: api.shop?.asks ?? '21 or older',
  };
}

function runFromResult(r) {
  const agent = agentById(r.agentId) ?? agentFor(r.owner);
  return {
    ...baseRun(agent), agentName: r.agentName ?? agent?.name, badgeShort: r.badge ?? agent?.badge,
    currency: r.currency ?? api.shop?.currency, amount: r.amount ?? api.shop?.amount,
    agentKeyHex: r.agentPublicKey, paymentSigHex: r.paymentSigHex, shopKeyHex: r.shopPublicKey, shopSigHex: r.shopSigHex,
    txHash: r.tx?.hash ?? null, slipLine: r.slipLine,
  };
}

function says() {
  const r = slip.run ?? {};
  const line = {
    blank: `${r.agentName} hasn’t signed. The ${r.shopName} line is empty. It signs when the agent’s owner proves ${r.asks}.`,
    held: `${r.agentName} signed. The ${r.shopName} line is empty: it is checking.`,
    accepted: `${r.agentName} signed. So did the ${r.shopName}. Under its signature: ${curly(r.slipLine)}`,
    refused: `${r.paymentSigHex ? `${r.agentName} signed.` : 'No one signed.'} The ${r.shopName} line is empty: ${curly(r.slipLine)}`,
    stopped: `${r.agentName} signed. The run stopped before the ${r.shopName} answered: ${curly(r.reason)}`,
  }[slip.state];
  return line ?? '';
}

function paintSlip(state, run) {
  slip = { state, run };
  frame.contentWindow?.postMessage({ slip }, location.origin);
  $('slip-says').textContent = `Payment slip. ${says()}`; // the figure's only label: the slip's line is read once
}

addEventListener('message', (e) => {
  if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
  if (e.data?.slipReady && slip.run) frame.contentWindow.postMessage({ slip }, location.origin);
  if (e.data?.slipDrawn) {
    if (e.data.slipDrawn.kind === 'portrait') frame.style.height = `${e.data.slipDrawn.height}px`;
    else frame.style.removeProperty('height');
    $('slip').dataset.drawn = e.data.slipDrawn.state;
  }
});

// ---- The runs ----
function paintRuns() {
  for (const key of ['owner', 'owner2']) {
    const agent = agentFor(key);
    const name = agent?.name ?? (key === 'owner' ? 'Agent 1799' : 'The second owner’s agent');
    document.querySelector(`[data-agent="${key}"]`).textContent = name;
    const label = (agent?.ownerLabel ?? (key === 'owner' ? 'Fictional test identity' : 'Fictional test identity, born 2008')).replace(/^F/, 'f');
    document.querySelector(`[data-owner="${key}"]`).textContent = `Owner: ${label}.${/born/.test(label) ? ' The shop never sees the birth date.' : ''}`;
    const button = document.querySelector(`[data-run="${key}"]`);
    const recorded = recordedFor(key);
    button.textContent = !api.live ? `Show ${name}’s run`
      : lastError === key ? `Try ${name} again`
      : `${name} pays ${api.shop?.amount ?? '1.00'} ${api.shop?.currency ?? 'CCD'}`;
    button.disabled = running || (api.live ? api.busy : !recorded);
    // The fill is the next thing to press: Agent 1799 until it has been accepted, then the owner who can't prove it.
    button.classList.toggle('primary', key === (nextIsOwner2() ? 'owner2' : 'owner'));
  }
  $('next').hidden = !nextIsOwner2();
  const consent = consentRun();
  $('also').hidden = !consent;
  document.querySelector('[data-consent]').disabled = running || !consent;
  const off = $('live-off');
  off.hidden = api.live;
  off.textContent = api.live ? '' : `Live runs are paused${pausedBecause(api.liveReason)}. These are real testnet runs we recorded.`;
  if (api.live && api.busy && !running) say('Someone else is running the demo. Try again in a minute.');
  else if (!running && $('working').dataset.kind === 'busy') say('');
}

const nextIsOwner2 = () => lastRun === 'owner' && lastOutcome === 'accepted';

// "Live runs are paused: <why>." Only the reason's first clause is used (the API's "…; showing recorded runs until
// it’s topped up" would repeat the notice). It is folded in lower case when it starts with a plain word; anything
// else (a proper noun such as "Agent 1799’s wallet") is kept as written.
function pausedBecause(reason) {
  const t = curly(reason ?? '').split(/;|, so /)[0].trim().replace(/[.\s]+$/, '');
  if (!t) return '';
  return `: ${/^(The|This|There|Our|We|No|It|Its)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t}`;
}

// The recorded run a button shows: Agent 1799's accepted run first (the hero), else that owner's newest.
function recordedFor(key) {
  const mine = api.recorded.filter((r) => r.owner === key && !isConsentRun(r));
  return mine.find((r) => r.outcome === 'accepted') ?? mine[0] ?? null;
}

// The recorded run where the owner had withdrawn consent for this shop on chain (the third, quiet row).
const isConsentRun = (r) => Boolean(r.consent) || r.checks?.find((c) => c.ok === false)?.id === 'consent';
const consentRun = () => api.recorded.find((r) => r.recorded !== false && r.consent) ?? api.recorded.find(isConsentRun) ?? null;

function say(text, kind = '') {
  $('working').textContent = text;
  $('working').dataset.kind = kind || (text ? 'busy' : '');
}
function fail(text) { $('error').textContent = text; }

async function loadState() {
  const res = await fetch('/api/state', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  api = await res.json();
  api.agents ??= []; api.recorded ??= [];
}

function showBlank(key) {
  selected = key;
  $('recorded').hidden = true;
  paintSlip('blank', baseRun(agentFor(key)));
}

// A finished run, live or recorded: the slip, the result and the checks.
function showResult(r) {
  const run = runFromResult(r);
  if (r.outcome === 'accepted') paintSlip('accepted', run);
  else if (r.outcome === 'refused') paintSlip('refused', run);
  else paintSlip(run.paymentSigHex ? 'stopped' : 'blank', { ...run, reason: r.reason, note: run.paymentSigHex ? undefined : 'Nothing was signed. The run stopped.' });
  $('recorded').hidden = !r.recorded;
  if (r.recorded) $('recorded').textContent = `Recorded run · Concordium testnet · ${day(r.at).replace(' ', '\u00a0')},\u00a0${clock(r.at)}`;
  paintChecks(r.checks);
  paintResult(r);
}

// The page says what the slip can't: why the shop signed or didn't, and what followed. Never the slip's own line again.
function paintResult(r) {
  const el = $('result');
  if (!r) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const links = (tx, label = '') => `<p class="links">${label ? `<span class="what">${esc(label)}</span>` : ''}<span class="mono hash">${esc(short(tx.hash))}</span>
        <a href="${esc(tx.ccdscan)}" target="_blank" rel="noopener">CCDScan</a>
        <a href="${esc(tx.ccdexplorer)}" target="_blank" rel="noopener">CCDExplorer</a></p>`;
  if (r.outcome === 'accepted' && r.tx) {
    const fee = r.tx.senderFeeCcd === '0' ? `; ${esc(r.agentName)} paid the ${esc(r.amount)} ${esc(r.currency)} and no fee` : '';
    const block = r.finalizedAt ? ` In a testnet block at\u00a0${esc(clock(r.finalizedAt, true))}.` : '';
    el.innerHTML = `<p class="say">Every check passed, so the shop’s key co-signed.</p>
      <p>As sponsor it paid the network fee${fee}.${block}</p>
      ${links(r.tx)}`;
  } else if (r.outcome === 'refused') {
    const c = r.consent;
    el.innerHTML = `<p class="say">${esc(cause(r))}</p>
      <p>Without the shop’s signature nothing was sent to testnet.${c?.withdrawnTx && c?.restoredTx ? ' The owner withdrew consent in one testnet transaction before this run and restored it in another after:' : ''}</p>
      ${c?.withdrawnTx ? links(c.withdrawnTx, 'Withdrawn') : ''}${c?.restoredTx ? links(c.restoredTx, 'Restored') : ''}`;
  } else {
    el.innerHTML = r.tx
      ? `<p class="say">Sent, but we didn’t see it finalize.</p><p>Look it up on either explorer before trying again.</p>${links(r.tx)}`
      : '<p class="say">Nothing was paid.</p><p>No transaction from this run reached testnet.</p>';
  }
}

// Why a refused run was refused, in words the slip doesn't already print.
function cause(r) {
  const failed = r.checks?.find((c) => c.ok === false);
  if (failed?.id === 'consent') return 'In the Agent Registry, the owner had withdrawn consent for this shop.';
  const said = [failed?.reason, r.reason].filter(Boolean).map(sentence).find((t) => !same(t, r.slipLine));
  return said ?? (failed ? `${sentence(failed.label).replace(/\.$/, '')}: fails.` : 'A check failed.');
}

const VERDICT = { true: 'passes', false: '<span class="fails">fails</span>', null: 'not checked' };
function paintChecks(checks) {
  $('checks-wrap').hidden = !checks?.length;
  $('checks').innerHTML = (checks ?? []).map((c) => {
    const ok = c.ok === true ? 'true' : c.ok === false ? 'false' : 'null'; // anything but true or false is "not checked"
    const why = ok === 'true' ? '' : esc(curly(c.reason ?? '').replace(/^not checked:?\s*/i, '').replace(/^./, (x) => x.toUpperCase()));
    return `<tr class="${ok === 'null' ? 'not-checked' : ok === 'false' ? 'failed' : 'passed'}">
      <td class="label">${esc(curly(c.label))}</td><td class="verdict">${VERDICT[ok]}</td><td class="why">${why}</td></tr>`;
  }).join('');
}

// One sentence beside the action for each step while testnet works.
const STEP = {
  start: (a) => `Asking the ${api.shop?.name?.replace(/^Demo /, 'demo ') ?? 'demo wine shop (judge page)'} for payment terms for ${a}.`,
  asked: () => 'The shop asked: 21 or older? The owner’s test key is making the proof.',
  proved: (a, e) => (e.ok ? `Proof made. ${a} is signing the payment.` : 'No proof could be made for this owner.'),
  signed: () => 'Signed. The shop is checking the proof and the Agent Registry.',
  checked: (a, e) => (e.sign ? 'Every check passed. The shop is co-signing and sending it to testnet.' : 'A check failed. The shop won’t sign.'),
  submitted: () => 'Sent. Waiting for testnet to finalize it.',
};

function showRecorded(r, key) {
  if (!r) return;
  fail('');
  selected = r.owner;
  showResult(r);
  lastRun = key; lastOutcome = r.outcome;
  paintRuns();
  bringSlipIntoView();
}

async function run(key) {
  fail('');
  if (!api.live) { showRecorded(recordedFor(key), key); return; }
  running = true;
  selected = key;
  const agent = agentFor(key);
  const name = agent?.name ?? 'The agent';
  let current = baseRun(agent);
  showBlank(key);
  paintChecks(null);
  paintResult(null);
  paintRuns();
  say(STEP.start(name), 'run');
  bringSlipIntoView();

  let done = null;
  try {
    const res = await fetch('/api/run', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ shop: api.shop?.id ?? 'wine', owner: key }),
    });
    if (res.status === 409) throw new Error('Someone else is running the demo. Try again in a minute.');
    if (res.status === 429) throw new Error('Too many runs from here. Wait a few minutes, then try again.');
    if (res.status === 503) throw new Error('Live runs just went off on the server. Showing the recorded runs instead.');
    if (res.status === 400 || res.status === 405) throw new Error('The demo server didn’t accept that run. Reload the page and try again.');
    if (!res.ok || !res.body) throw new Error('The demo server didn’t answer. Try again in a minute.');
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done: end } = await reader.read();
      if (value) buffer += value;
      let nl;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const raw = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!raw) continue;
        let e;
        try { e = JSON.parse(raw); } catch { continue; }
        current = step(e, current, name);
        if (e.event === 'done') done = e.result;
      }
      if (end) break;
    }
    if (!done) throw new Error('The run ended without an answer. Nothing more will be sent.');
    showResult(done);
    lastRun = key; lastOutcome = done.outcome; lastError = done.outcome === 'error' ? key : null;
  } catch (err) {
    lastError = key;
    // Said once: on the slip when the agent had signed (the stopped slip prints the reason), else beside the buttons.
    if (current.paymentSigHex) { paintSlip('stopped', { ...current, reason: err.message }); paintResult({ outcome: 'error', tx: current.tx }); }
    else fail(err.message);
  } finally {
    running = false;
    say('');
    loadState().then(() => {
      paintRuns();
      if (!api.live && !done && api.recorded.length) showResult(recordedFor(key) ?? api.recorded[0]);
    }, () => paintRuns()).finally(schedulePoll);
  }
}

function step(e, current, name) {
  const at = clock(new Date().toISOString());
  switch (e.event) {
    case 'asked':
      current = { ...current, note: `Asked at ${at}: ${curly(e.statement ?? api.shop?.asks ?? '21 or older')}?` };
      paintSlip('blank', current);
      break;
    case 'proved':
      current = { ...current, note: e.ok ? 'Proof made with a demo test key.' : 'No proof could be made.' };
      paintSlip('blank', current);
      break;
    case 'signed':
      current = { ...current, note: undefined, agentKeyHex: e.agentPublicKey, paymentSigHex: e.paymentSigHex, signedAtLocal: at };
      paintSlip('held', current);
      break;
    case 'checked':
      paintChecks(e.checks);
      current = { ...current, note: e.sign ? 'Checks passed. The shop is co-signing.' : 'A check failed.' };
      paintSlip('held', current);
      break;
    case 'submitted':
      current = { ...current, note: undefined, shopKeyHex: e.shopPublicKey, shopSigHex: e.shopSigHex, txHash: e.tx?.hash, tx: e.tx,
        slipLine: `${curly(api.shop?.asks ?? '21 or older').replace(/^./, (c) => c.toUpperCase())}. Name withheld.` };
      paintSlip('accepted', current);
      break;
    case 'error': // the done line that follows draws the stopped slip and says why, once
      break;
    default:
  }
  if (STEP[e.event]) say(STEP[e.event](name, e), 'run');
  return current;
}

function bringSlipIntoView() {
  if (matchMedia('(min-width: 700px)').matches) return;
  $('slip').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

for (const b of document.querySelectorAll('[data-run]')) b.addEventListener('click', () => run(b.dataset.run));
document.querySelector('[data-consent]').addEventListener('click', () => showRecorded(consentRun(), 'consent'));

// Re-read the state now and then, often while someone else holds the lock, so the buttons come back on their own
// (and go to recorded runs if live runs pause). Never during our own run; not while the tab is hidden.
function schedulePoll() {
  clearTimeout(poll);
  poll = setTimeout(async () => {
    if (!running && !document.hidden) { try { await loadState(); paintRuns(); } catch { /* keep the last state */ } }
    schedulePoll();
  }, api.busy ? 8000 : 30000);
}

try {
  await loadState();
  paintRuns();
  schedulePoll();
  if (!api.live && api.recorded.length) {
    const first = recordedFor('owner') ?? api.recorded[0];
    showResult(first);
    lastRun = first.owner; lastOutcome = first.outcome; // the fill moves on to the next run to show
    paintRuns();
  } else showBlank('owner');
} catch {
  fail('Couldn’t reach the demo server. The slip below is blank; reload to try again.');
  paintSlip('blank', baseRun(null));
  for (const b of document.querySelectorAll('[data-run]')) b.disabled = true;
}

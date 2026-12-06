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
let lastRun = null; // the owner key of the last finished run, so the primary moves to the other one
let poll;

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
    currency: api.shop?.currency ?? 'CCD', amount: api.shop?.amount ?? '1.00', shopName: api.shop?.name ?? 'Demo wine shop',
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
    blank: `${r.agentName} hasn’t signed. The ${r.shopName} line is empty. It signs only if the agent’s owner proves ${r.asks}.`,
    held: `${r.agentName} signed. The ${r.shopName} line is empty: it is checking.`,
    accepted: `${r.agentName} signed. So did the ${r.shopName}. Under its signature: ${curly(r.slipLine)}`,
    refused: `${r.paymentSigHex ? `${r.agentName} signed.` : 'No one signed.'} The ${r.shopName} line is empty: ${curly(r.slipLine)}`,
  }[slip.state];
  return line ?? '';
}

function paintSlip(state, run) {
  slip = { state, run };
  frame.contentWindow?.postMessage({ slip }, location.origin);
  $('slip').setAttribute('aria-label', `Payment slip. ${says()}`);
  $('slip-says').textContent = says();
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
    document.querySelector(`[data-owner="${key}"]`).textContent = `Owner: ${(agent?.ownerLabel ?? (key === 'owner' ? 'Fictional test identity' : 'Fictional test identity, born 2008')).replace(/^F/, 'f')}`;
    const button = document.querySelector(`[data-run="${key}"]`);
    const recorded = recordedFor(key);
    button.textContent = api.live
      ? `${name} pays ${api.shop?.amount ?? '1.00'} ${api.shop?.currency ?? 'CCD'}`
      : `Show ${name}’s recorded run`;
    button.disabled = running || (api.live ? api.busy : !recorded);
    // One filled button: the run not yet seen.
    button.classList.toggle('primary', lastRun ? key !== lastRun : key === 'owner');
  }
  const off = $('live-off');
  off.hidden = api.live;
  off.textContent = api.live ? '' : `Live runs are off. ${api.liveReason ?? 'The server has no testnet keys right now.'} These are recorded runs from Concordium testnet.`;
  if (api.live && api.busy && !running) say('Someone else is running the demo. Try again in a minute.');
  else if (!running && $('working').dataset.kind === 'busy') say('');
}

function recordedFor(key) { return api.recorded.find((r) => r.owner === key) ?? null; }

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
  else paintSlip(run.paymentSigHex ? 'held' : 'blank', { ...run, note: 'Not sent. The run stopped.' });
  $('recorded').hidden = !r.recorded;
  if (r.recorded) $('recorded').textContent = `Recorded run · testnet · ${day(r.at)}, ${clock(r.at)}`;
  paintChecks(r.checks);
  paintResult(r);
}

function paintResult(r) {
  const el = $('result');
  if (!r) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const fee = r.tx?.senderFeeCcd === '0' ? ` and paid the fee, so ${esc(r.agentName)} paid none` : '';
  if (r.outcome === 'accepted' && r.tx) {
    el.innerHTML = `<p class="say">Paid. The shop learned: ${esc(curly(r.slipLine).replace(/\.$/, ''))}.</p>
      <p>The shop’s key co-signed as sponsor${fee}.${r.finalizedAt ? ` Finalized on testnet at ${esc(clock(r.finalizedAt, true))}.` : ''}</p>
      <p class="links"><span class="mono hash">${esc(short(r.tx.hash, 10, 8))}</span>
        <a href="${esc(r.tx.ccdscan)}" target="_blank" rel="noopener">CCDScan</a>
        <a href="${esc(r.tx.ccdexplorer)}" target="_blank" rel="noopener">CCDExplorer</a></p>`;
  } else if (r.outcome === 'refused') {
    el.innerHTML = `<p class="say">${esc(curly(r.slipLine))}</p>
      <p>${r.reason ? `${esc(curly(r.reason))} ` : ''}Without the shop’s signature nothing was sent to testnet.</p>`;
  } else {
    el.innerHTML = `<p class="say">The run stopped.</p><p>${esc(curly(r.reason ?? 'Something broke on our side.'))}</p>`;
  }
}

const VERDICT = { true: 'passes', false: '<span class="fails">fails</span>', null: 'not checked' };
function paintChecks(checks) {
  $('checks-wrap').hidden = !checks?.length;
  $('checks').innerHTML = (checks ?? []).map((c) => {
    const ok = c.ok === true ? 'true' : c.ok === false ? 'false' : 'null'; // anything but true or false is "not checked"
    const why = ok === 'true' ? '' : esc(curly(c.reason ?? ''));
    return `<tr class="${ok === 'null' ? 'not-checked' : ok === 'false' ? 'failed' : 'passed'}">
      <td>${esc(curly(c.label))}</td><td class="verdict">${VERDICT[ok]}</td><td class="why">${why}</td></tr>`;
  }).join('');
}

// One sentence beside the action for each step while testnet works.
const STEP = {
  start: (a) => `Asking the ${api.shop?.name?.replace(/^Demo /, 'demo ') ?? 'demo wine shop'} for payment terms for ${a}.`,
  asked: () => 'The shop asked: 21 or older? The owner’s test key is making the proof.',
  proved: (a, e) => (e.ok ? `Proof made. ${a} is signing the payment.` : 'No proof could be made for this owner.'),
  signed: () => 'Signed. The shop is checking the proof and the Agent Registry.',
  checked: (a, e) => (e.sign ? 'Every check passed. The shop is co-signing and sending it to testnet.' : 'A check failed. The shop won’t sign.'),
  submitted: () => 'Sent. Waiting for testnet to finalize it.',
};

async function run(key) {
  fail('');
  if (!api.live) {
    const r = recordedFor(key);
    if (r) { selected = key; showResult(r); lastRun = key; paintRuns(); }
    return;
  }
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
    if (res.status === 429) throw new Error('Too many runs from here. Wait a minute, then try again.');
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
    lastRun = key;
  } catch (err) {
    fail(err.message);
    if (current.paymentSigHex) paintSlip('held', { ...current, note: 'Not sent.' });
  } finally {
    running = false;
    say('');
    loadState().then(paintRuns, () => paintRuns());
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
      current = { ...current, note: undefined, shopKeyHex: e.shopPublicKey, shopSigHex: e.shopSigHex, txHash: e.tx?.hash,
        slipLine: `${curly(api.shop?.asks ?? '21 or older').replace(/^./, (c) => c.toUpperCase())}. Name withheld.` };
      paintSlip('accepted', current);
      break;
    case 'error': // the final result says it, under the slip; keep the run going to its done line
      current = { ...current, note: 'Not sent. The run stopped.' };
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

// While someone else holds the lock, check again now and then so the buttons come back on their own.
function watchBusy() {
  clearInterval(poll);
  if (!api.busy) return;
  poll = setInterval(() => loadState().then(() => { paintRuns(); if (!api.busy) clearInterval(poll); }).catch(() => {}), 8000);
}

try {
  await loadState();
  paintRuns();
  watchBusy();
  if (!api.live && api.recorded.length) showResult(api.recorded.find((r) => r.outcome === 'accepted') ?? api.recorded[0]);
  else showBlank('owner');
} catch {
  fail('Couldn’t reach the demo server. The slip below is blank; reload to try again.');
  paintSlip('blank', baseRun(null));
  for (const b of document.querySelectorAll('[data-run]')) b.disabled = true;
}

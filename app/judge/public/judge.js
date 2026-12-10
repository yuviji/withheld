// The judge page. It talks to the API only through app/judge/CONTRACT.md and shows only what the API read or did on
// testnet. Every time the page writes itself is Zurich, labelled CET. No running counter and no timing figure anywhere.
import { zurichClock } from '/clock.js';
import { drawWhenReady, fee, receiptView } from '/withheld/receipt-view.mjs';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nb = (t) => t?.replace(' C', ' C'); // "14:03 CET" never breaks before the zone
const clock = (iso, seconds = false) => nb(zurichClock(iso, { seconds }));
const day = (iso) => new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', month: 'short', day: 'numeric' }).format(new Date(iso));
const short = (h, a = 8, b = 6) => (h && h.length > a + b + 1 ? `${h.slice(0, a)}…${h.slice(-b)}` : h);
const curly = (s) => String(s ?? '').replace(/'/g, '’');

// The receipt names the other signer with words already on this page. The shop's configured name is not printed here.
const shopLabel = 'The shop';

let api = { live: false, busy: false, agents: [], shop: null, recorded: [] };
let selected = 'owner';
let running = false;
let lastRun = null, lastOutcome = null, lastError = null; // the last finished run, for the next-step line and the retry label
let poll;
const sentence = (s) => { const t = curly(s).trim().replace(/^./, (x) => x.toUpperCase()); return t && !/[.!?]$/.test(t) ? `${t}.` : t; };
const same = (a, b) => curly(a).trim().toLowerCase() === curly(b).trim().toLowerCase();

function agentFor(key) { return api.agents.find((a) => a.key === key) ?? null; }
function agentById(id) { return api.agents.find((a) => a.agentId === id) ?? null; }
const asks = () => curly(api.shop?.asks ?? '21 or older');
const factLine = () => `${asks().replace(/^./, (c) => c.toUpperCase())}. Nothing else shared.`;
const amountOf = (r) => ({ amountCcd: r?.amount ?? api.shop?.amount ?? '1.00', currency: r?.currency ?? api.shop?.currency ?? 'CCD' });

function holdStage() {
  const stage = $('judge-stage');
  if (!stage) return;
  const next = Math.ceil(stage.getBoundingClientRect().height);
  const prev = parseFloat(stage.style.minHeight) || 0;
  if (next > prev) stage.style.minHeight = `${next}px`;
}

addEventListener('resize', () => {
  if (running) return;
  const stage = $('judge-stage');
  if (stage) stage.style.minHeight = '';
});

function mount(props) {
  const el = receiptView({ shopName: shopLabel, ...props, detached: true });
  el.classList.add('floating');
  $('receipt-slot').replaceChildren(el);
  drawWhenReady(el);
  return el;
}

function blankSays(agent) {
  const name = agent?.name ?? 'Agent';
  return `${name} hasn’t signed. It signs when the agent’s owner proves ${asks()}.`;
}

function setStatus(el, text) {
  const line = el?.querySelector('.sign-line.checking > span:not(.reserve)');
  if (line && text) line.textContent = text;
}

function showBlank(key, status) {
  selected = key;
  $('recorded').hidden = true;
  const agent = agentFor(key);
  const el = mount({ pending: true, agentName: agent?.name ?? 'Agent', ...amountOf(), line: factLine(), agentSigned: false });
  setStatus(el, status || blankSays(agent));
}

function runOf(r) {
  const agent = agentById(r?.agentId) ?? agentFor(r?.owner) ?? agentFor(selected);
  return {
    agentName: r?.agentName ?? agent?.name ?? 'Agent',
    badge: r?.badge ?? agent?.badge ?? '',
    ...amountOf(r),
    agentKey: r?.agentPublicKey,
    agentSig: r?.paymentSigHex,
    shopKey: r?.shopPublicKey,
    shopSig: r?.shopSigHex,
    signed: Boolean(r?.paymentSigHex),
  };
}

// A finished run, live or recorded: the receipt, the result and the checks.
function showResult(r) {
  const run = runOf(r);
  const base = {
    agentName: run.agentName,
    ...amountOf(r),
    agentKey: run.signed ? run.agentKey : undefined,
    agentSig: run.signed ? run.agentSig : undefined,
    agentSigned: run.signed,
  };
  if (r.outcome === 'accepted') {
    mount({
      ...base,
      line: r.slipLine || factLine(),
      tx: r.tx,
      fee: r.tx?.sponsorFeeCcd != null ? fee(r.tx.sponsorFeeCcd) : null,
      badge: run.badge || null,
      shopKey: run.shopKey,
      shopSig: run.shopSig,
    });
  } else if (r.outcome === 'refused') {
    mount({ ...base, refused: true, line: r.slipLine || r.reason || '' });
  } else if (run.signed) {
    const el = mount({ ...base, line: curly(r.reason || ''), tx: r.tx || undefined, shopKey: null, shopSig: null });
    el.querySelector('.receipt-signs > .sign:last-child')?.classList.add('empty');
  } else {
    const el = mount({ ...base, agentSigned: false, line: 'Nothing was signed. The run stopped.' });
    el.querySelector('.receipt-signs > .sign:last-child')?.classList.add('empty');
  }
  $('recorded').hidden = !r.recorded;
  if (r.recorded) $('recorded').textContent = `Recorded run · Concordium testnet · ${day(r.at).replace(' ', '\u00a0')},\u00a0${clock(r.at)}`;
  if (Array.isArray(r.checks)) paintChecks(r.checks);
  paintResult(r);
}

function showHeld(current) {
  const el = mount({
    pending: true,
    agentWrites: true,
    agentName: current.agentName ?? agentFor(selected)?.name ?? 'Agent',
    ...amountOf(current),
    line: factLine(),
    agentKey: current.agentKeyHex,
    agentSig: current.paymentSigHex,
    agentSigned: true,
  });
  setStatus(el, current.note || (current.signedAtLocal ? `Signed at ${current.signedAtLocal}. Waiting for the shop.` : ''));
}

// The page says what the receipt's line doesn't: why the shop signed or didn't, and what followed.
function paintResult(r) {
  const el = $('result');
  if (!r) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const links = (tx, label = '') => `<p class="links">${label ? `<span class="what">${esc(label)}</span>` : ''}<span class="mono hash">${esc(short(tx.hash))}</span>
        <a href="${esc(tx.ccdscan)}" target="_blank" rel="noopener">CCDScan</a>
        <a href="${esc(tx.ccdexplorer)}" target="_blank" rel="noopener">CCDExplorer</a></p>`;
  if (r.outcome === 'accepted' && r.tx) {
    const feeNote = r.tx.senderFeeCcd === '0' ? `; ${esc(r.agentName)} paid the ${esc(r.amount)} ${esc(r.currency)} and no fee` : '';
    const block = r.finalizedAt ? ` In a testnet block at\u00a0${esc(clock(r.finalizedAt, true))}.` : '';
    el.innerHTML = `<p class="say">Every check passed, so the shop’s key co-signed.</p>
      <p>As sponsor it paid the network fee${feeNote}.${block}</p>`;
  } else if (r.outcome === 'refused') {
    const c = r.consent;
    el.innerHTML = `<p class="say">${esc(cause(r))}</p>
      <p>Without the shop’s signature nothing was sent to testnet.${c?.withdrawnTx && c?.restoredTx ? ' The owner withdrew consent in one testnet transaction before this run and restored it in another after:' : ''}</p>
      ${c?.withdrawnTx ? links(c.withdrawnTx, 'Withdrawn') : ''}${c?.restoredTx ? links(c.restoredTx, 'Restored') : ''}`;
  } else if (r.tx) {
    el.innerHTML = `<p class="say">Sent, but we didn’t see it finalize.</p><p>Look it up on either explorer before trying again.</p>`;
  } else {
    el.innerHTML = '<p class="say">Nothing was paid.</p><p>No transaction from this run reached testnet.</p>';
  }
}

// Why a refused run was refused, in words the receipt line doesn't already print.
function cause(r) {
  const failed = r.checks?.find((c) => c.ok === false);
  if (failed?.id === 'consent') return 'In the Agent Registry, the owner had withdrawn consent for this shop.';
  const said = [failed?.reason, r.reason].filter(Boolean).map(sentence).find((t) => !same(t, r.slipLine));
  return said ?? (failed ? `${sentence(failed.label).replace(/\.$/, '')}: fails.` : 'A check failed.');
}

function paintChecks(checks) {
  const body = $('checks');
  $('checks-wrap').hidden = !checks?.length;
  body.replaceChildren();
  const play = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true;
  let i = 0;
  for (const c of checks ?? []) {
    const ok = c.ok === true ? 'true' : c.ok === false ? 'false' : 'null';
    const word = ok === 'true' ? 'passes' : ok === 'false' ? 'fails' : 'not checked';
    const why = ok === 'true' ? '' : curly(c.reason ?? '').replace(/^not checked:?\s*/i, '').replace(/^./, (x) => x.toUpperCase());
    const tr = document.createElement('tr');
    tr.className = ok === 'null' ? 'not-checked' : ok === 'false' ? 'failed' : 'passed';
    if (play) {
      tr.classList.add('check-in');
      tr.style.setProperty('--i', String(i));
    }
    i += 1;
    const label = document.createElement('td');
    label.className = 'label';
    label.textContent = curly(c.label ?? '');
    const verdict = document.createElement('td');
    verdict.className = ok === 'false' ? 'verdict verdict-fails' : ok === 'null' ? 'verdict verdict-none' : 'verdict';
    verdict.textContent = word;
    const reason = document.createElement('td');
    reason.className = 'reason';
    reason.textContent = why;
    tr.append(label, verdict, reason);
    body.append(tr);
  }
}

// ---- The runs ----
function paintRuns() {
  for (const key of ['owner', 'owner2']) {
    const agent = agentFor(key);
    const name = agent?.name ?? (key === 'owner' ? 'Agent 1799' : 'The second owner’s agent');
    document.querySelector(`[data-agent="${key}"]`).textContent = name;
    const label = agent?.ownerLabel ?? (key === 'owner' ? '21 or older' : 'born 2008');
    document.querySelector(`[data-owner="${key}"]`).textContent = `Owner: ${label}.${/born/i.test(label) ? ' The shop never sees the birth date.' : ''}`;
    const button = document.querySelector(`[data-run="${key}"]`);
    const recorded = recordedFor(key);
    button.textContent = !api.live ? `Show ${name}’s run`
      : lastError === key ? `Try ${name} again`
      : `${name} pays ${api.shop?.amount ?? '1.00'} ${api.shop?.currency ?? 'CCD'}`;
    button.disabled = running || (api.live ? api.busy : !recorded);
    // The fill is the next thing to press: Agent 1799 until it has been accepted, then the owner who can't prove it.
    const next = key === (nextIsOwner2() ? 'owner2' : 'owner');
    button.classList.toggle('btn-primary', next);
    button.classList.toggle('btn-secondary', !next);
  }
  $('next').hidden = !nextIsOwner2();
  const consent = consentRun();
  $('also').hidden = !consent;
  document.querySelector('[data-consent]').disabled = running || !consent;
  const off = $('live-off');
  off.hidden = api.live;
  off.textContent = api.live ? '' : `Live runs are paused${pausedBecause(api.liveReason)}. These are real testnet runs we recorded.`;
  if (api.live && api.busy && !running) say('Someone else is running this. Try again in a minute.');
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

// One sentence beside the action for each step while testnet works.
const STEP = {
  start: (a) => `Asking the shop for payment terms for ${a}.`,
  asked: () => 'The shop asked: 21 or older?',
  proved: (a, e) => (e.ok ? `Proof made. ${a} is signing the payment.` : 'No proof could be made for this owner.'),
  signed: () => 'Signed. The shop is checking the proof and the Agent Registry.',
  checked: (a, e) => (e.sign ? 'Every check passed. The shop is co-signing and sending it to testnet.' : 'A check failed. The shop won’t sign.'),
  submitted: () => 'Sent. Waiting for testnet to finalize it.',
};

function showRecorded(r, key) {
  if (!r) return;
  fail('');
  holdStage();
  selected = r.owner;
  showResult(r);
  lastRun = key; lastOutcome = r.outcome;
  paintRuns();
  bringResultIntoView();
}

async function run(key) {
  fail('');
  if (!api.live) { showRecorded(recordedFor(key), key); return; }
  holdStage();
  running = true;
  selected = key;
  const agent = agentFor(key);
  const name = agent?.name ?? 'The agent';
  let current = { agentName: name, ...amountOf() };
  showBlank(key);
  paintChecks(null);
  paintResult(null);
  paintRuns();
  say(STEP.start(name), 'run');
  bringResultIntoView();

  let done = null;
  try {
    const res = await fetch('/api/run', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ shop: api.shop?.id ?? 'wine', owner: key }),
    });
    if (res.status === 409) throw new Error('Someone else is running this. Try again in a minute.');
    if (res.status === 429) throw new Error('Too many runs from here. Wait a few minutes, then try again.');
    if (res.status === 503) throw new Error('Live runs just went off on the server. Showing the recorded runs instead.');
    if (res.status === 400 || res.status === 405) throw new Error('The server didn’t accept that run. Reload the page and try again.');
    if (!res.ok || !res.body) throw new Error('The server didn’t answer. Try again in a minute.');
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
    if (current.paymentSigHex) showResult({ outcome: 'error', reason: err.message, tx: current.tx, agentName: current.agentName, amount: current.amountCcd, currency: current.currency, paymentSigHex: current.paymentSigHex, agentPublicKey: current.agentKeyHex });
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
      showBlank(selected, current.note);
      break;
    case 'proved':
      current = { ...current, note: e.ok ? 'Proof made.' : 'No proof could be made.' };
      showBlank(selected, current.note);
      break;
    case 'signed':
      current = { ...current, note: undefined, agentKeyHex: e.agentPublicKey, paymentSigHex: e.paymentSigHex, signedAtLocal: at };
      showHeld(current);
      break;
    case 'checked':
      paintChecks(e.checks);
      current = { ...current, note: e.sign ? 'Checks passed. The shop is co-signing.' : 'A check failed.' };
      showHeld(current);
      break;
    case 'submitted':
      current = { ...current, shopKeyHex: e.shopPublicKey, shopSigHex: e.shopSigHex, tx: e.tx, slipLine: factLine() };
      mount({
        agentName: current.agentName,
        ...amountOf(current),
        line: current.slipLine,
        tx: e.tx,
        agentKey: current.agentKeyHex,
        agentSig: current.paymentSigHex,
        shopKey: e.shopPublicKey,
        shopSig: e.shopSigHex,
        agentSigned: true,
      });
      break;
    default:
  }
  if (STEP[e.event]) say(STEP[e.event](name, e), 'run');
  return current;
}

function bringResultIntoView() {
  if (matchMedia('(min-width: 700px)').matches) return;
  $('judge-stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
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
  fail('Couldn’t reach the server. Reload to try again.');
  showBlank('owner');
  for (const b of document.querySelectorAll('[data-run]')) b.disabled = true;
}

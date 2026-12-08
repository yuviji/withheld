// DOM helpers shared by the pages: element helper, transaction links, streamed step logs, busy buttons, focus.
import { txOf } from './api.mjs';

export const $ = (sel, root = document) => root.querySelector(sel);

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

// The one shortener: 8 characters, an ellipsis, 6 characters. Addresses, hashes and badges read the same on every page.
export const short = (s, head = 8, tail = 6) => (s && s.length > head + tail + 1 ? `${s.slice(0, head)}…${s.slice(-tail)}` : s ?? '');

// "abc123…  CCDExplorer · CCDScan" for one transaction (a hash or the API's { hash, ccdexplorer, ccdscan }).
export function txLinks(tx, label) {
  const t = txOf(tx);
  if (!t) return null;
  return h('span', { class: 'tx', dataset: { tx: t.hash } },
    label ? `${label} ` : null,
    h('code', { title: t.hash }, short(t.hash)), ' ',
    h('a', { href: t.ccdexplorer, target: '_blank', rel: 'noopener' }, 'CCDExplorer'), ' · ',
    h('a', { href: t.ccdscan, target: '_blank', rel: 'noopener' }, 'CCDScan'));
}

const TX_NAMES = { setAgentWallet: 'Bind wallet', setAgentURI: 'Pin card', fund: 'Fund', deployWallet: 'Wallet', register: 'Register', deploy: 'Account' };

// One CCDExplorer link for a transaction, named when a step has several ("Bind wallet on CCDExplorer").
export function explorerLink(tx, name) {
  const t = txOf(tx);
  if (!t) return null;
  return h('a', { href: t.ccdexplorer, target: '_blank', rel: 'noopener', title: t.hash, dataset: { tx: t.hash } }, name ? `${name} on CCDExplorer` : 'CCDExplorer');
}

// Newest first by an ISO time, for rows already on the page and rows just read.
export const newestFirst = (a, b) => (a < b ? 1 : a > b ? -1 : 0);

// Account addresses in a line, set in mono and never broken.
export function monoAddresses(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(/\b[1-9A-HJ-NP-Za-km-z]{50}\b/g)) {
    out.push(text.slice(last, m.index), h('span', { class: 'mono', title: m[0] }, short(m[0])));
    last = m.index + m[0].length;
  }
  out.push(String(text).slice(last));
  return out;
}

// A list that shows a chain write's streamed steps: one item per step id, "started" then "done" with its transactions.
// -> onEvent for api calls; pass the <ol> (it should carry aria-live="polite").
// A running step's row carries its true elapsed time ("· 7 s", from 5 s); a wait on the wallet isn't counted.
export function stepLog(list) {
  const items = new Map();
  const since = new Map();
  let tick = null;
  const paint = () => {
    let running = false;
    for (const [id, li] of items) {
      if (li.getAttribute('aria-busy') !== 'true') continue;
      running = true;
      const s = Math.round((Date.now() - since.get(id)) / 1000);
      const sec = li.querySelector('.sec');
      if (sec) sec.textContent = s >= 5 && !/confirm in your wallet…$/.test(li.querySelector('.label')?.textContent ?? '') ? ` · ${s} s` : '';
    }
    if (!running) { clearInterval(tick); tick = null; }
  };
  return (e) => {
    if (e.event === 'error') {
      // The page's alert says the server's line once; here the step that was running stops.
      for (const li of items.values()) {
        if (li.getAttribute('aria-busy') !== 'true') continue;
        li.className = 'step stopped';
        li.setAttribute('aria-busy', 'false');
        const label = li.querySelector('.label');
        // It stopped: no longer running, and a wallet prompt that was refused says so.
        if (label?.lastChild?.nodeType === 3) label.lastChild.textContent = label.lastChild.textContent.replace(/: confirm in your wallet…$/, ': not signed').replace(/…$/, '');
      }
      return;
    }
    if (e.event !== 'step') return;
    let li = items.get(e.id);
    if (!li) {
      li = h('li', { class: 'step' });
      items.set(e.id, li);
      list.append(li);
    }
    li.dataset.status = e.status;
    const running = e.status !== 'done'; // started, or retry (a rejected credential's next index)
    li.className = `step ${running ? 'now' : 'done'}`;
    li.setAttribute('aria-busy', String(running));
    if (e.status === 'started' || !since.has(e.id)) since.set(e.id, Date.now());
    const txs = e.tx ? [explorerLink(e.tx)] : Object.entries(e.txs ?? {}).map(([k, v]) => explorerLink(v, TX_NAMES[k] ?? k));
    li.replaceChildren(h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('span', {}, h('span', { class: 'label t' }, ...monoAddresses(running ? `${e.label}…` : e.label)), running ? h('span', { class: 'sec' }) : '', txs.length ? h('span', { class: 'txs' }, ...txs) : ''));
    if (running && !tick) tick = setInterval(paint, 1000);
  };
}

// A button that says what is happening: it starts as `starting` ("Opening a testnet account…"), then follows the streamed
// step ("New testnet account (credential 13)…", and on a retry the step's own line), and the step list is kept in view.
// -> { onEvent (for api calls), say(text), restore() (call it when the call ends) }.
// On a phone the step list right under the button already says the whole line, so the button gets the short form, once.
export const shortStep = (text) => String(text)
  .replace(/^Credential \d+ wasn’t accepted.*$/, 'Trying the next credential')
  .replace(/\s*\([^)]*\)/g, '')
  .replace(/ from the .*$/, '');
const phone = () => globalThis.matchMedia?.('(max-width: 699px)').matches === true;

export function stepButton(button, steps, starting) {
  const idle = button.textContent;
  const log = stepLog(steps);
  let label = starting ?? idle;
  let since = Date.now();
  const paint = () => {
    const s = Math.round((Date.now() - since) / 1000);
    const text = phone() ? `${shortStep(label.replace(/…$/, ''))}…` : label;
    // A wait on the person (the wallet asking them to confirm) isn't counted: it would read as a nag.
    button.textContent = phone() && s >= 5 && !/confirm in your wallet…$/.test(label) ? `${text} ${s} s` : text;
  };
  paint();
  // The wait is the chain finalizing a transaction; after a few seconds the button counts them so the page never looks stuck.
  const tick = setInterval(paint, 1000);
  return {
    onEvent(e) {
      log(e);
      if (e.event !== 'step' || e.status === 'done') return;
      label = `${e.label}…`;
      since = Date.now();
      paint();
      steps.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    },
    // A line of the button's own, not a step in the list ("Opening Agent 1967…").
    say(text) {
      label = text;
      since = Date.now();
      paint();
    },
    restore() {
      clearInterval(tick);
      button.textContent = idle;
    },
  };
}

// While fn runs: the controls are disabled and marked busy; the status line (optional) says what's happening.
export async function busy(controls, fn, { status, text } = {}) {
  const els = [controls].flat().filter(Boolean);
  for (const el of els) {
    el.disabled = true;
    el.setAttribute('aria-busy', 'true');
  }
  if (status && text) say(status, text);
  try {
    return await fn();
  } finally {
    for (const el of els) {
      el.disabled = false;
      el.removeAttribute('aria-busy');
    }
    if (status && text && status.textContent === text) say(status, '');
  }
}

export function say(el, text, kind = '') {
  if (!el) return;
  el.textContent = text ?? '';
  el.dataset.kind = kind;
}

// Shows a failure in an element with role="alert" (aborts are silent).
export function fail(el, err) {
  if (err?.name === 'AbortError') return;
  const paused = pausedOf(err);
  if (paused && el) {
    // The live demo is paused (the API's 503 with recordedUrl): a calm notice that leads to the recorded runs.
    el.dataset.kind = 'notice';
    el.replaceChildren(paused.line, ' ', h('a', { href: paused.url }, 'Recorded runs on the judge page'));
    return;
  }
  say(el, err?.line ?? err?.message ?? String(err), 'error');
}

// -> { line, url } when an answer says the live demo is paused, else null
export function pausedOf(err) {
  const url = err?.body?.recordedUrl;
  return typeof url === 'string' && url.startsWith('/') ? { line: err.line, url } : null;
}

// Moves focus to the next thing to do (a heading, a button, a field).
export function focusNext(el) {
  if (!el) return;
  if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: false });
}

export const show = (el, on = true) => {
  if (el) el.hidden = !on;
};

// Calls fn every ms while the page is visible; stops when the signal aborts. fn's errors are passed to onError.
export function poll(fn, ms, { signal, onError = () => {} } = {}) {
  let timer = null;
  const tick = async () => {
    timer = null;
    if (signal?.aborted) return;
    if (document.visibilityState === 'visible') await Promise.resolve().then(fn).catch(onError);
    if (!signal?.aborted) timer = setTimeout(tick, ms);
  };
  const wake = () => {
    if (document.visibilityState === 'visible' && timer) {
      clearTimeout(timer);
      tick();
    }
  };
  document.addEventListener('visibilitychange', wake);
  signal?.addEventListener('abort', () => {
    if (timer) clearTimeout(timer);
    document.removeEventListener('visibilitychange', wake);
  });
  tick();
}

export const query = () => new URLSearchParams(location.search);
export const time = (iso) => (iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '');

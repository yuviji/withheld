// DOM helpers shared by the pages: element builder, transaction links, streamed step logs, busy buttons, focus.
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

export const short = (s, head = 10, tail = 6) => (s && s.length > head + tail + 1 ? `${s.slice(0, head)}…${s.slice(-tail)}` : s ?? '');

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

// Account addresses in a line, set in mono and never broken.
export function monoAddresses(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(/\b[1-9A-HJ-NP-Za-km-z]{50}\b/g)) {
    out.push(text.slice(last, m.index), h('span', { class: 'mono', title: m[0] }, `${m[0].slice(0, 8)}…${m[0].slice(-6)}`));
    last = m.index + m[0].length;
  }
  out.push(String(text).slice(last));
  return out;
}

// A list that shows a chain write's streamed steps: one item per step id, "started" then "done" with its transactions.
// -> onEvent for api calls; pass the <ol> (it should carry aria-live="polite").
export function stepLog(list) {
  const items = new Map();
  return (e) => {
    if (e.event === 'error') {
      // The page's alert says the server's line once; here the step that was running stops.
      for (const li of items.values()) {
        if (li.getAttribute('aria-busy') !== 'true') continue;
        li.className = 'step stopped';
        li.setAttribute('aria-busy', 'false');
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
    const txs = e.tx ? [explorerLink(e.tx)] : Object.entries(e.txs ?? {}).map(([k, v]) => explorerLink(v, TX_NAMES[k] ?? k));
    li.replaceChildren(h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('span', {}, h('span', { class: 'label t' }, ...monoAddresses(running ? `${e.label}…` : e.label)), txs.length ? h('span', { class: 'txs' }, ...txs) : ''));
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
export const time = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');

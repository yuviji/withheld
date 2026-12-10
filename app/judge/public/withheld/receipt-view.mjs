// The design system's receipt, check table and key-drawn hands (design/system/DIRECTION.md §7), built from API records.
// Hands use sigPath (/slip/sig-path.js, a classic script the page loads first): a signer's public key sets the hand,
// the payment's signature sets slant and pressure. A record without a public key gets no hand; a signature is never
// borrowed from another payment.
import { txOf } from './api.mjs';
import { writingMarkup, writesOn } from './hand-ink.mjs';
import { money } from './money.mjs';
import { h, short } from './ui.mjs';

export { short };

export const CHECK_LABELS = {
  payment: 'x402 payment signed for this order',
  challenge: 'One-time challenge from this shop',
  proof: 'Proof checked at Concordium’s verifier',
  binding: 'Proof made for this shop',
  status: 'Agent Registry: Active',
  payer: 'Paid from the agent’s registered wallet',
  owner: 'Proof from the agent’s registered owner',
  consent: 'Owner still lends this fact to this shop',
  limit: 'Within the agent’s spending limit',
  customer: 'Already a customer of this broker',
  anchor: 'Verify & Access audit anchor',
};


// "Sun, Dec 6, 7:02 PM PST": the viewer's local time with its zone.
export const when = (iso) => (iso ? new Date(iso).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '');
export const clock = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
export const zone = () => new Date().toLocaleTimeString([], { timeZoneName: 'short' }).split(' ').pop();

// A hand placeholder; drawHands() fills it once fonts and layout are ready.
export function hand(key, sig, label, extra = '') {
  if (!key) return null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `hand ${extra}`.trim());
  svg.dataset.key = key;
  if (sig) svg.dataset.sig = sig;
  if (label) svg.setAttribute('aria-label', label);
  else svg.setAttribute('aria-hidden', 'true');
  return svg;
}

let inkIds = 0;

// The mask is only how the pen draws. Once it has lifted, the outline stands on its own.
function releasePen(svg) {
  if (!svg?.classList.contains('writing')) return;
  svg.querySelector('path[mask]')?.removeAttribute('mask');
  svg.querySelector('defs')?.remove();
  svg.classList.remove('writing');
}

function armPen(svg) {
  if (!svg || svg.dataset.armed) return;
  svg.dataset.armed = '1';
  const pen = svg.querySelector('.ink-pen');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    svg._resolveInk?.(now());
    queueMicrotask(() => releasePen(svg));
  };
  if (!pen) { finish(); return; }
  pen.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, svg.classList.contains('second') ? 1600 : 900);
}

export function drawHands(root = document) {
  const sigPath = globalThis.sigPath;
  if (typeof sigPath !== 'function') return;
  for (const svg of root.querySelectorAll('svg.hand[data-key]')) {
    const box = svg.getBoundingClientRect();
    if (!box.width) continue;
    const w = Math.max(60, Math.round(box.width)), ht = Math.max(24, Math.round(box.height));
    const nib = Math.max(0.5, w / 340);
    const d = sigPath(svg.dataset.key, svg.dataset.sig || svg.dataset.key, { x: 2, ruleY: ht * 0.86, width: w - 6, height: ht * 0.8, nib });
    svg.setAttribute('viewBox', `0 0 ${w} ${ht}`);
    svg.innerHTML = svg.classList.contains('writing') ? writingMarkup(d, `ink-${++inkIds}`, { width: w, height: ht }) : `<path d="${d}"/>`;
    if (svg.classList.contains('writing')) armPen(svg);
  }
}
export const drawWhenReady = (root) => (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => drawHands(root)));

// The registry status a run's `status` check read ("Active", "Revoked", ...), or null when it wasn't read.
export function registryStatus(checks = []) {
  const c = checks.find((x) => x.id === 'status');
  return c && c.ok !== null && /^[A-Z][a-z]+$/.test(c.reason ?? '') ? c.reason : null;
}

// The line under a paid receipt's agent for its live registry status. The shop co-signs only an Active agent, so a
// paid receipt whose agent now reads Revoked was revoked after this payment.
export const paidStatusLine = (status) => (status === 'Revoked' ? 'Revoked since this payment' : null);

// "Dec 6, 9:58 PM PST": a record's UTC time in the viewer's zone, for timestamps inside a reason.
const local = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

// A check's reason as a person reads it: "not checked: " dropped (the verdict says it), the verifier's raw refusal said
// plainly, ISO times in the viewer's zone, account addresses in mono, shortened, with the full value in title.
function reasonNodes(c, asks) {
  let text = String(c.reason ?? '').replace(/^not checked: /, '');
  if (c.id === 'status' && c.ok === true && text === 'Active') text = 'Status read from the registry'; // the label already says Active
  if (c.id === 'proof' && c.ok === false && /^verifier 4\d\d\b/.test(text)) text = `Concordium’s verifier rejected the proof: it doesn’t show ‘${asks}’.`;
  if (c.id === 'anchor' && /^[0-9a-f]{64}$/i.test(text)) return [h('span', { class: 'mono', title: text }, short(text))];
  text = text.replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/g, local);
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/\b[1-9A-HJ-NP-Za-km-z]{50}\b/g)) {
    out.push(text.slice(last, m.index), h('span', { class: 'mono', title: m[0] }, short(m[0])));
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

// How many of a shop's checks actually ran: the ones that came back pass or fail. A check that says "not checked" didn't run.
export const checksRan = (checks = []) => checks.filter((c) => c.ok !== null && c.ok !== undefined).length;

// The wine shop's checks on a payment (design/system/DIRECTION.md §7).
export const SHOP_CHECKS = 9;

// The one line over a run's check table, always counted against all of the shop's checks.
export function checksSummary(checks = [], { accepted = false, stage = null } = {}) {
  const ran = checksRan(checks);
  if (!checks.length) return '';
  if (accepted) return `All ${ran} checks passed.`;
  if (stage === 'proof' && ran < SHOP_CHECKS) return `The shop stopped at the proof (${ran} of its ${SHOP_CHECKS} checks ran).`;
  return ran >= SHOP_CHECKS ? `The shop ran its ${SHOP_CHECKS} checks:` : `The shop ran ${ran} of its ${SHOP_CHECKS} checks:`;
}

const checksPlay = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true;

// asks: the fact the shop asks for, named when the verifier rejects the proof.
// Each row carries --i so the nine checks can arrive in order (transform and opacity only).
export function checksTable(checks = [], { asks = '21 or older' } = {}) {
  const play = checksPlay();
  return h('table', { class: 'checks' }, h('tbody', {}, ...checks.map((c, i) => {
    const word = c.ok === true ? 'passes' : c.ok === false ? 'fails' : 'not checked';
    return h('tr', {
      dataset: { id: c.id, ok: String(c.ok) },
      ...(play ? { class: 'check-in', style: `--i:${i}` } : {}),
    },
      h('td', {}, CHECK_LABELS[c.id] ?? c.label ?? c.id),
      h('td', { class: c.ok === false ? 'verdict-fails' : c.ok === null ? 'verdict-none' : '' }, word),
      h('td', { class: 'reason' }, ...reasonNodes(c, asks)));
  })));
}

export const CHECKING = 'Checking before it signs.';

// The pause after one hand lifts before the next thing on the receipt. Same 400 ms the homepage already waited.
export const BEAT_MS = 400;
export const beatRemaining = (liftedAt, at, beat = BEAT_MS) => (
  liftedAt == null ? beat : Math.max(0, beat - (at - liftedAt))
);
// A cold receipt link, once per tab per transaction. Not the homepage, which has no flag.
export const inkedKey = (tx) => `withheld.inked.${tx}`;
const now = () => globalThis.performance?.now?.() ?? Date.now();

// Measure `probe` at `el's` width and keep `el` at least that tall. The probe is not shown.
export function pinReceiptHeight(el, probe) {
  if (!el || !probe || !el.parentElement || !el.offsetWidth) return;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${el.offsetWidth}px;`;
  el.parentElement.append(probe);
  const height = Math.max(el.offsetHeight, probe.offsetHeight);
  probe.remove();
  probe.style.cssText = '';
  if (height) el.style.minHeight = `${Math.max(height, parseFloat(el.style.minHeight) || 0)}px`;
}
const keep = (t) => (t.length <= 26 ? h('span', { class: 'nb' }, t) : h('span', { class: 'sentence' }, t));
const sentences = (line) => String(line ?? '').match(/[^.]+\.(\s|$)/g)?.map((s) => s.trim()) ?? [String(line ?? '')];
const slipNodes = (line) => sentences(line).flatMap((s, i) => (i ? [' ', keep(s)] : [keep(s)]));

function paySymbol(r) {
  return r.currency && r.currency !== 'CCD' ? r.currency : 'CCD';
}
function priced(amount, symbol) {
  if (amount == null || amount === '') return '';
  return money({ amount, symbol, decimals: 6 });
}
function auditRecord(r) {
  const rec = r.audit?.record;
  const hash = typeof rec === 'string' ? rec : rec?.hash;
  if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) return null;
  return { hash, href: typeof rec === 'object' && rec?.ccdexplorer ? rec.ccdexplorer : `https://ccdexplorer.io/testnet/transaction/${hash}` };
}
function anchorEl(r, { pending = false } = {}) {
  if (r.refused) return null;
  const rec = auditRecord(r);
  if (!rec) {
    if (!pending) return null;
    return h('p', { class: 'sign-anchor reserve', 'aria-hidden': 'true' }, 'ID check on chain ', h('a', { class: 'mono nb' }, short('0'.repeat(64))));
  }
  return h('p', { class: 'sign-anchor t-small muted' }, 'ID check on chain ',
    h('a', { class: 'mono nb', href: rec.href, target: '_blank', rel: 'noopener', title: rec.hash }, short(rec.hash)));
}

// r: { shopName, agentName, agentId, amountCcd, lines?, at?, refused?, line, tx?, fee?, badge?, payer?, sponsor?,
//      agentKey?, agentSig?, shopKey?, shopSig?, agentSigned? (default true), cardUrl?, status?, statusLine?,
//      pending? (the agent signed and the shop hasn't yet: its column says "Checking before it signs." with `line`'s box held, hidden,
//      until el.cosign(next); el.refuse({ line, agentName, at?, status? }) refuses it in place) }
// status: the agent's registry status as read for this payment or just now; the line under the agent's name says it,
// and says nothing when it's unknown. statusLine replaces that line (a paid receipt whose agent was revoked since).
export function receiptView(r) {
  const refused = Boolean(r.refused);
  const pending = Boolean(r.pending) && !refused;
  const motion = writesOn({ live: true, reduced: reducedMotion() });
  const agentWriting = Boolean(pending && r.agentWrites && motion);
  const handsOn = Boolean(r.animateHands && !pending && !refused && motion);
  const agentKey = r.agentKey;
  const shopKey = r.shopKey;
  const signedByAgent = r.agentSigned !== false;
  const badge = !refused && !pending && r.badge
    ? h('p', { class: 'sign-sub' }, h('img', { src: '/withheld/brand/Badge_Light_Square_Logomark.svg', alt: 'Verified by Concordium' }), h('span', { class: 'mono muted', title: r.badge }, short(r.badge)))
    : pending ? h('p', { class: 'sign-sub hold', 'aria-hidden': 'true' })
    : !signedByAgent ? h('p', { class: 'sign-sub muted t-small' }, 'Never signed: the shop asks for the fact before any payment.')
      : r.statusLine || r.status ? h('p', { class: 'sign-sub muted t-small' }, r.statusLine ?? `${r.status} in the Agent Registry`) : null;
  const agentSvg = signedByAgent ? hand(agentKey, r.agentSig, `${r.agentName}'s signature`, agentWriting || handsOn ? 'writing' : '') : null;
  const agent = h('div', { class: signedByAgent ? 'sign' : 'sign empty' },
    h('div', { class: 'sign-mark' }, agentSvg),
    h('div', { class: 'sign-rule' }), h('p', { class: 'sign-name' }, r.agentName), badge);
  const shopLine = pending ? h('p', { class: 'sign-line checking' }, h('span', {}, CHECKING), h('span', { class: 'reserve', 'aria-hidden': 'true' }, ...slipNodes(r.line)))
    : h('p', { class: `sign-line${refused ? ' refusal' : ''}` }, ...slipNodes(r.line));
  const shop = h('div', { class: refused ? 'sign empty' : pending ? 'sign pending' : 'sign' },
    h('div', { class: 'sign-mark' }, refused || pending ? null : hand(shopKey, r.shopSig, "The shop's signature", handsOn ? 'writing second' : '')),
    h('div', { class: 'sign-rule' }), h('p', { class: 'sign-name' }, r.shopName), shopLine);
  const anchor = anchorEl(r, { pending });
  if (anchor) shop.append(anchor);
  const symbol = paySymbol(r);
  const amount = priced(r.amountCcd, symbol);
  const t = txOf(r.tx);
  const nothing = !amount
    ? (symbol === 'CCD' ? 'Nothing was sent to testnet.' : 'Nothing was sent.')
    : (symbol === 'CCD' ? `${amount}. Nothing was sent to testnet.` : `${amount}. Nothing was sent.`);
  // A waiting receipt holds the paid footer's box (hidden), so the receipt doesn't grow when the shop co-signs.
  const foot = pending ? [h('span', {}, 'The shop paid the network fee. ', h('span', { class: 'mono hash' }, short('0'.repeat(64)))), h('span', { class: 'links' }, h('a', {}, 'CCDExplorer'), h('a', {}, 'CCDScan'))] : t
    ? [h('span', {}, r.fee ? `Fee ${r.fee} CCD, paid by the shop. ` : 'The shop paid the network fee. ', h('span', { class: 'mono hash', title: t.hash, dataset: { tx: t.hash } }, short(t.hash))),
      h('span', { class: 'links' }, h('a', { href: t.ccdexplorer, target: '_blank', rel: 'noopener' }, 'CCDExplorer'), h('a', { href: t.ccdscan, target: '_blank', rel: 'noopener' }, 'CCDScan'))]
    : [h('span', {}, nothing)];
  const items = (r.lines ?? []).map((l) => h('p', { class: 'receipt-item' }, h('span', {}, l.name), h('span', { class: 'muted' }, refused ? priced(l.subtotalCcd ?? l.priceCcd, symbol) : `× ${l.qty}`)));
  if (r.lines === null) items.push(h('p', { class: 'receipt-item' }, h('span', { class: 'muted' }, 'Item not on record')));
  const el = h('article', { class: `receipt${refused ? ' receipt-refused' : ''}${pending ? ' receipt-pending' : ''}`, 'aria-label': 'Receipt' },
    h('header', { class: 'receipt-head' },
      h('div', {}, h('p', { class: 'receipt-shop' }, r.shopName), h('p', { class: 'receipt-meta' }, refused ? `${r.agentName} · nothing sent` : pending ? r.agentName : `Paid by ${r.agentName}`, h('br'), when(r.at) || '\u00a0')),
      refused ? h('p', { class: 'receipt-amount refused-word' }, 'Refused') : h('p', { class: 'receipt-amount' }, amount)),
    ...items,
    h('div', { class: 'receipt-signs' }, agent, shop),
    h('hr', { class: 'receipt-tear' }),
    h('footer', pending ? { class: 'receipt-foot hold', 'aria-hidden': 'true' } : { class: 'receipt-foot' }, ...foot));
  if (agentWriting && agentSvg) el.agentInk = new Promise((resolve) => { agentSvg._resolveInk = resolve; });
  if (!r.detached) drawWhenReady(el);
  el.cosign = (next, opts) => cosign(el, next, opts);
  el.refuse = (next, opts) => refuse(el, next, opts);
  return el;
}

// The moment the shop's key co-signs, on a receipt that was waiting for it (design/system/DIRECTION.md §6): the shop's
// hand writes on along its pen path over --dur-ink, then the shop's line takes the place of "Checking before it
// signs." with a --dur-state crossfade. The amount, the badge and the footer wait for that same pen lift.
// If the agent's hand is writing, the shop waits until it lifts and the 400 ms beat passes. `animate: false` draws
// at once. A refused receipt can't be co-signed. Resolves when the shop's line has landed.
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const STATE_MS = () => (reducedMotion() ? 0 : 180);

// Crossfade one node's content: out over --dur-state, `change()`, in over --dur-state. At once when not animating.
function swap(node, change, animate) {
  if (!animate) return change();
  node.classList.add('fade-out');
  setTimeout(() => {
    change();
    node.classList.remove('fade-out');
  }, STATE_MS());
}

// Agent pen lift, then what is left of the 400 ms beat. A pen that never reports still lets the shop sign.
function afterAgent(el) {
  if (!el?.agentInk) return Promise.resolve();
  let capTimer;
  const cap = new Promise((resolve) => { capTimer = setTimeout(() => resolve(null), 8000); });
  return Promise.race([el.agentInk, cap]).then((at) => {
    clearTimeout(capTimer);
    if (typeof at !== 'number') return;
    const remain = beatRemaining(at, now());
    if (remain > 0) return new Promise((r) => setTimeout(r, remain));
  });
}

function cosign(el, next, opts = {}) {
  if (el._cosignPromise) return el._cosignPromise;
  if (el.dataset.cosigned || el.dataset.refused) return Promise.resolve();
  const animate = opts.animate ?? writesOn({ live: true, reduced: reducedMotion() });
  const run = () => applyCosign(el, next, animate);
  el._cosignPromise = animate && el.agentInk ? afterAgent(el).then(run) : Promise.resolve().then(run);
  return el._cosignPromise;
}

function applyCosign(el, next, animate) {
  if (el.dataset.cosigned || el.dataset.refused) return Promise.resolve();
  return new Promise((resolve) => {
    el.dataset.cosigned = 'true';
    const fresh = receiptView({ ...next, pending: false, refused: false, detached: true, agentWrites: false, animateHands: false });
    if (el.reserveFinal) pinReceiptHeight(el, fresh.cloneNode(true));
    if (animate) el.classList.add('signing');
    el.classList.remove('receipt-pending');
    el.querySelector('.receipt-head').replaceWith(fresh.querySelector('.receipt-head'));
    const foot = fresh.querySelector('.receipt-foot');
    if (animate) foot.classList.add('arrive');
    el.querySelector('.receipt-foot').replaceWith(foot);
    const [agent, shop] = el.querySelectorAll('.receipt-signs > .sign');
    agent.replaceWith(fresh.querySelector('.receipt-signs > .sign'));
    const mark = shop.querySelector('.sign-mark');
    const svg = hand(next.shopKey, next.shopSig, "The shop's signature", animate ? 'writing' : '');
    if (svg) mark.append(svg);
    shop.classList.remove('pending');
    const line = shop.querySelector('.sign-line');
    const slip = fresh.querySelector('.sign-line');
    const sign = () => {
      line.className = slip.className;
      line.replaceChildren(...slip.childNodes);
      const have = shop.querySelector('.sign-anchor');
      const next = fresh.querySelector('.sign-anchor');
      if (next && animate && have?.classList.contains('reserve')) next.classList.add('arrive');
      if (!next) have?.remove();
      else if (have) have.replaceWith(next);
      else line.after(next);
    };
    drawHands(el);
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      releasePen(svg);
      el._resolveShopLift?.();
      swap(line, sign, animate);
      if (!animate) resolve();
      else setTimeout(resolve, STATE_MS() * 2);
    };
    const pen = svg?.querySelector('.ink-pen');
    if (!animate || !pen) {
      el.classList.remove('signing');
      settle();
      return;
    }
    pen.addEventListener('animationend', settle, { once: true });
    setTimeout(settle, 900);
  });
}

// The shop's check refused the payment, on a receipt that was waiting for it: in place, no ink. The amount becomes
// "Refused" in the Refused colour, the shop's rule stays empty, "Checking before it signs." becomes the refusal line,
// the footer says nothing was sent. `next`: { line, agentName, at?, status? }.
function refuse(el, next, { animate = !reducedMotion() } = {}) {
  if (el.dataset.cosigned || el.dataset.refused) return;
  el.dataset.refused = 'true';
  const fresh = receiptView({ ...next, shopName: el.querySelector('.receipt-shop').textContent, refused: true, detached: true });
  el.classList.add('receipt-refused');
  const pick = (root, sel) => root.querySelector(sel);
  const amount = pick(el, '.receipt-amount');
  swap(amount, () => { el.classList.remove('receipt-pending'); amount.className = 'receipt-amount refused-word'; amount.textContent = 'Refused'; }, animate);
  pick(el, '.receipt-meta').replaceWith(pick(fresh, '.receipt-meta'));
  const shop = el.querySelectorAll('.receipt-signs > .sign')[1];
  shop.classList.replace('pending', 'declined');
  shop.querySelector('.sign-anchor')?.remove();
  const line = shop.querySelector('.sign-line');
  const refusal = pick(fresh, '.sign-line');
  const lineH = line.offsetHeight;
  const foot = el.querySelector('.receipt-foot');
  const footH = foot.offsetHeight;
  line.style.minHeight = `${lineH}px`;
  // A refusal sentence that wraps grows the line; the held footer gives that height back, so the receipt keeps its height.
  swap(line, () => {
    line.className = refusal.className;
    line.replaceChildren(...refusal.childNodes);
    const grew = line.getBoundingClientRect().height - lineH;
    if (grew > 0) foot.style.minHeight = `${Math.max(0, footH - grew)}px`;
  }, animate);
  // The refused receipt keeps the waiting one's height: the agent's sub-line and the footer hold their waiting boxes.
  const held = el.querySelector('.receipt-signs > .sign .sign-sub');
  const note = pick(fresh, '.receipt-signs > .sign .sign-sub');
  if (note) {
    note.style.minHeight = `${held.offsetHeight}px`;
    held.replaceWith(note);
  }
  // The footer's placeholder is swapped while it is still hidden, then revealed: the paid footer's words never show.
  foot.style.minHeight = `${footH}px`;
  foot.replaceChildren(...pick(fresh, '.receipt-foot').childNodes);
  foot.classList.remove('hold');
  foot.removeAttribute('aria-hidden');
  if (animate) foot.classList.add('arrive');
}

// Always two decimals ("7.305819" -> "7.31", "7.3" -> "7.30").
export const fee = (ccd) => (ccd == null ? null : (Math.round(Number(ccd) * 100) / 100).toFixed(2));

// A balance as people read money: grouped, always two decimals ("19866.4" -> "19,866.40 CCD").
export const ccd = (v) => (v == null || !Number.isFinite(Number(v)) ? null : money({ amount: Number(v).toFixed(2), symbol: 'CCD', decimals: 2, group: true, minFraction: 2 }));

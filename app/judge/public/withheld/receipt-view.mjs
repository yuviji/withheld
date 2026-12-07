// The design system's receipt, check table and key-drawn hands (design/system/DIRECTION.md §7), built from API records.
// Hands use sigPath (/slip/sig-path.js, a classic script the page loads first): a signer's public key sets the hand,
// the payment's signature sets slant and pressure. When a record lacks a public key, the hand is drawn from the
// signer's account address bytes instead (a documented stand-in); a signature is never borrowed from another payment.
import { txOf } from './api.mjs';
import { h } from './ui.mjs';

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
};

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
// The 32 bytes of a Concordium account address, as hex (version byte and checksum dropped). Stand-in key for a hand.
export function addressHex(addr) {
  if (typeof addr !== 'string' || addr.length < 40) return null;
  let n = 0n;
  for (const ch of addr) {
    const i = B58.indexOf(ch);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  return n.toString(16).padStart(74, '0').slice(2, 66);
}

export const short = (s, a = 8, b = 6) => (s && s.length > a + b + 1 ? `${s.slice(0, a)}…${s.slice(-b)}` : s ?? '');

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
    svg.innerHTML = `<path d="${d}"/>`;
  }
}
export const drawWhenReady = (root) => (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => drawHands(root)));

// Account addresses inside a reason: mono, shortened, full value in title.
function reasonNodes(reason) {
  const text = String(reason ?? '').replace(/^not checked: /, '');
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/\b[1-9A-HJ-NP-Za-km-z]{50}\b/g)) {
    out.push(text.slice(last, m.index), h('span', { class: 'mono', title: m[0] }, `${m[0].slice(0, 8)}…${m[0].slice(-5)}`));
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

export function checksTable(checks = []) {
  return h('table', { class: 'checks' }, h('tbody', {}, ...checks.map((c) => {
    const word = c.ok === true ? 'passes' : c.ok === false ? 'fails' : 'not checked';
    return h('tr', { dataset: { id: c.id, ok: String(c.ok) } },
      h('td', {}, CHECK_LABELS[c.id] ?? c.label ?? c.id),
      h('td', { class: c.ok === false ? 'verdict-fails' : c.ok === null ? 'verdict-none' : '' }, word),
      h('td', { class: 'reason' }, ...reasonNodes(c.reason ?? '')));
  })));
}

const keep = (t) => (t.length <= 26 ? h('span', { class: 'nb' }, t) : h('span', { class: 'sentence' }, t));
const sentences = (line) => String(line ?? '').match(/[^.]+\.(\s|$)/g)?.map((s) => s.trim()) ?? [String(line ?? '')];

// r: { shopName, agentName, agentId, amountCcd, lines?, at?, refused?, line, tx?, fee?, badge?, payer?, sponsor?,
//      agentKey?, agentSig?, shopKey?, shopSig?, agentSigned? (default true), cardUrl? }
export function receiptView(r) {
  const refused = Boolean(r.refused);
  const agentKey = r.agentKey ?? addressHex(r.payer);
  const shopKey = r.shopKey ?? addressHex(r.sponsor);
  const signedByAgent = r.agentSigned !== false;
  const badge = !refused && r.badge
    ? h('p', { class: 'sign-sub' }, h('img', { src: '/withheld/brand/Badge_Light_Square_Logomark.svg', alt: 'Verified by Concordium' }), h('span', { class: 'mono muted', title: r.badge }, short(r.badge)))
    : h('p', { class: 'sign-sub muted t-small' }, signedByAgent ? 'Active in the Agent Registry' : 'Never signed: the shop asks for the fact before any payment.');
  const agent = h('div', { class: signedByAgent ? 'sign' : 'sign empty' },
    h('div', { class: 'sign-mark' }, signedByAgent ? hand(agentKey, r.agentSig, `${r.agentName}'s signature`) : null),
    h('div', { class: 'sign-rule' }), h('p', { class: 'sign-name' }, r.agentName), badge);
  const shopLine = h('p', { class: `sign-line${refused ? ' refusal' : ''}` }, ...sentences(r.line).flatMap((s, i) => (i ? [' ', keep(s)] : [keep(s)])));
  const shop = h('div', { class: refused ? 'sign empty' : 'sign' },
    h('div', { class: 'sign-mark' }, refused ? null : hand(shopKey, r.shopSig, "The shop's signature")),
    h('div', { class: 'sign-rule' }), h('p', { class: 'sign-name' }, r.shopName), shopLine);
  const t = txOf(r.tx);
  const foot = t
    ? [h('span', {}, r.fee ? `Fee ${r.fee} CCD, paid by the shop. ` : 'The shop paid the network fee. ', h('span', { class: 'mono hash', title: t.hash, dataset: { tx: t.hash } }, short(t.hash))),
      h('span', { class: 'links' }, h('a', { href: t.ccdexplorer, target: '_blank', rel: 'noopener' }, 'CCDExplorer'), h('a', { href: t.ccdscan, target: '_blank', rel: 'noopener' }, 'CCDScan'))]
    : [h('span', {}, r.amountCcd ? `${r.amountCcd} CCD. Nothing was sent to testnet.` : 'Nothing was sent to testnet.')];
  const items = (r.lines ?? []).map((l) => h('p', { class: 'receipt-item' }, h('span', {}, l.name), h('span', { class: 'muted' }, refused ? `${l.subtotalCcd ?? l.priceCcd} CCD` : `${l.qty} ${l.qty === 1 ? 'bottle' : 'bottles'}`)));
  const el = h('article', { class: `receipt${refused ? ' receipt-refused' : ''}`, 'aria-label': 'Receipt' },
    h('header', { class: 'receipt-head' },
      h('div', {}, h('p', { class: 'receipt-shop' }, r.shopName), h('p', { class: 'receipt-meta' }, refused ? `${r.agentName} · nothing sent` : `Paid by ${r.agentName}`, h('br'), when(r.at) || ' ')),
      refused ? h('p', { class: 'receipt-amount refused-word' }, 'Refused') : h('p', { class: 'receipt-amount' }, `${r.amountCcd} CCD`)),
    ...items,
    h('div', { class: 'receipt-signs' }, agent, shop),
    h('hr', { class: 'receipt-tear' }),
    h('footer', { class: 'receipt-foot' }, ...foot));
  drawWhenReady(el);
  return el;
}

// Two decimals at most, no trailing zeros ("7.336368" -> "7.34").
export const fee = (ccd) => (ccd == null ? null : String(Math.round(Number(ccd) * 100) / 100));

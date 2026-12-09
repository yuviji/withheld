// The spending-limit dial. The arc is today's payments against the daily limit. An unknown total leaves the dial empty.
import { h } from './ui.mjs';

const SCALE = 1_000_000n;
const TRACK = 'M5 17a7 7 0 1 1 14 0';

export function microOf(amount) {
  if (typeof amount === 'bigint') return amount;
  const text = String(amount ?? '').trim().replace(/,/g, '');
  const matched = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!matched) return null;
  const frac = (matched[3] ?? '').padEnd(6, '0').slice(0, 6);
  const sign = matched[1] === '-' ? -1n : 1n;
  return sign * (BigInt(matched[2]) * SCALE + BigInt(frac || '0'));
}

const utcStart = (now) => {
  const day = new Date(now);
  return Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
};

// Whole numbers stay whole. A fraction keeps only the decimals it has.
function shortNum(micro) {
  const neg = micro < 0n;
  const v = neg ? -micro : micro;
  let text = (v / SCALE).toString();
  const frac = (v % SCALE).toString().padStart(6, '0').replace(/0+$/, '');
  if (frac) text += `.${frac}`;
  return neg ? `-${text}` : text;
}

// Today's shop payments already on the activity page. A full page that never reaches yesterday may be missing
// older payments, so the total stays unknown rather than a short count.
export function spentTodayFromActivity(items, { now = Date.now(), pageSize = 50 } = {}) {
  if (!Array.isArray(items)) return null;
  const start = utcStart(now);
  const times = items.map((item) => Date.parse(item?.at)).filter((t) => Number.isFinite(t));
  const oldest = times.length ? Math.min(...times) : null;
  if (items.length >= pageSize && (oldest == null || oldest >= start)) return null;
  let total = 0n;
  for (const item of items) {
    if (item?.kind !== 'payment') continue;
    const at = Date.parse(item.at);
    if (!Number.isFinite(at) || at < start) continue;
    const micro = microOf(item.amountCcd);
    if (micro == null) return null;
    total += micro;
  }
  return total;
}

export function spendState() {
  return { known: false, micro: 0n, ids: new Set() };
}

export function noteSpend(state, items, { full = false, now = Date.now() } = {}) {
  if (full) {
    state.ids.clear();
    const spent = spentTodayFromActivity(items, { now });
    state.known = spent != null;
    state.micro = spent ?? 0n;
    if (state.known) {
      for (const item of items) if (item?.kind === 'payment' && item.id != null) state.ids.add(item.id);
    }
    return state;
  }
  if (!state.known || !Array.isArray(items)) return state;
  const start = utcStart(now);
  for (const item of items) {
    if (item?.kind !== 'payment') continue;
    if (item.id != null && state.ids.has(item.id)) continue;
    const at = Date.parse(item.at);
    if (!Number.isFinite(at) || at < start) {
      if (item.id != null) state.ids.add(item.id);
      continue;
    }
    const micro = microOf(item.amountCcd);
    if (micro == null) {
      state.known = false;
      return state;
    }
    if (item.id != null) state.ids.add(item.id);
    state.micro += micro;
  }
  return state;
}

export function gaugeModel({ used = null, limit, symbol = 'CCD' } = {}) {
  const sym = String(symbol || 'CCD');
  const lim = microOf(limit);
  if (lim == null || lim <= 0n) return null;
  const max = Number(lim) / 1e6;
  const knownMicro = used == null || used === '' ? null : microOf(used);
  if (knownMicro == null) {
    return { known: false, text: '', label: `${shortNum(lim)} ${sym}`, min: 0, max, now: null, fraction: 0 };
  }
  const now = Number(knownMicro) / 1e6;
  const fraction = max === 0 ? 0 : Math.min(1, Math.max(0, now / max));
  const text = `${shortNum(knownMicro)} / ${shortNum(lim)}`;
  return { known: true, text, label: `${text} ${sym}`, min: 0, max, now, fraction };
}

function needle(fraction) {
  const theta = Math.PI * (1 - fraction);
  const x = 12 + 7 * Math.cos(theta);
  const y = 17 - 7 * Math.sin(theta);
  const n = (v) => String(Math.round(v * 100) / 100);
  return `M12 17 L${n(x)} ${n(y)}`;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

// h() builds HTML. A path only paints inside an SVG element.
function svg(tag, props, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') {
      el.setAttribute('class', v);
      if (typeof el.className === 'string') el.className = v;
    } else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c != null && c !== false) el.append(c);
  return el;
}

function dialSvg(model) {
  const parts = [svg('path', { class: 'gauge-track', d: TRACK, 'stroke-width': '1.6' })];
  if (model.known && model.fraction > 0) {
    const rest = (100 * (1 - model.fraction)).toFixed(2);
    parts.push(svg('path', { class: 'gauge-fill', d: TRACK, pathLength: '100', 'stroke-width': '1.9', style: `--arc:100;--rest:${rest}` }));
  }
  if (model.known) parts.push(svg('path', { class: 'gauge-needle', d: needle(model.fraction), 'stroke-width': '1.5' }));
  return svg('svg', { viewBox: '2 7 20 12', 'aria-hidden': 'true' }, ...parts);
}

// size: row (the Limit line), section (the spending-limits block), check (a receipt row).
export function limitGauge({ used = null, limit, symbol = 'CCD', size = 'row' } = {}) {
  const model = gaugeModel({ used, limit, symbol });
  if (!model) return null;
  return h('div', {
    class: `limit-dial ${size}`,
    role: 'meter',
    'aria-valuemin': model.min,
    'aria-valuemax': model.max,
    'aria-label': model.label,
    'data-known': model.known ? 'true' : 'false',
    ...(model.known ? { 'aria-valuenow': model.now } : {}),
  },
  dialSvg(model),
  model.text ? h('span', { class: 'limit-num', 'aria-hidden': 'true' }, model.text) : null);
}

// A check reason that already says what was paid today. Anything else is not a usage figure.
export function limitGaugeFromReason(reason) {
  const matched = /([\d,]+\.?\d*) of ([\d,]+\.?\d*) ([A-Za-z][A-Za-z0-9]*) paid today/.exec(String(reason ?? ''));
  if (!matched) return null;
  return limitGauge({ used: matched[1], limit: matched[2], symbol: matched[3], size: 'check' });
}

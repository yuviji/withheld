// One spending-limit gauge. The fill is used against the limit. An unknown used amount shows the limit and does not invent a total.
import { money } from './money.mjs';
import { h } from './ui.mjs';

const SCALE = 1_000_000n;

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

const figure = (micro, symbol) => money({ micro, symbol, decimals: 6, group: true, minFraction: 2 });

const bare = (micro, symbol) => {
  const full = figure(micro, symbol);
  const suffix = ` ${symbol}`;
  return full.endsWith(suffix) ? full.slice(0, -suffix.length) : full;
};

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
    return { known: false, text: figure(lim, sym), min: 0, max, now: null, fraction: 0 };
  }
  const now = Number(knownMicro) / 1e6;
  const fraction = max === 0 ? 0 : Math.min(1, Math.max(0, now / max));
  return { known: true, text: `${bare(knownMicro, sym)} of ${figure(lim, sym)} used`, min: 0, max, now, fraction };
}

export function limitGauge({ used = null, limit, cap = null, symbol = 'CCD' } = {}) {
  const model = gaugeModel({ used, limit, symbol });
  if (!model) return null;
  const meter = h('div', {
    class: 'gauge',
    role: 'meter',
    'aria-valuemin': model.min,
    'aria-valuemax': model.max,
    'aria-label': model.text,
    'data-known': model.known ? 'true' : 'false',
    ...(model.known ? { 'aria-valuenow': model.now } : {}),
  },
  h('span', { class: 'gauge-track', 'aria-hidden': 'true' },
    h('span', { class: 'gauge-fill', style: `--fill:${model.fraction}` })),
  h('span', { class: 'gauge-read' }, model.text));
  const capMicro = cap == null || cap === '' ? null : microOf(cap);
  if (capMicro == null) return meter;
  return h('div', { class: 'limit-gauge' }, meter,
    h('p', { class: 'gauge-cap' }, `${figure(capMicro, String(symbol || 'CCD'))} a payment`));
}

// A check reason that already says what was paid today. Anything else is not a usage figure.
export function limitGaugeFromReason(reason) {
  const matched = /([\d,]+\.?\d*) of ([\d,]+\.?\d*) ([A-Za-z][A-Za-z0-9]*) paid today/.exec(String(reason ?? ''));
  if (!matched) return null;
  return limitGauge({ used: matched[1], limit: matched[2], symbol: matched[3] });
}

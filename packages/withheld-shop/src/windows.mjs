// Shop-local spending windows. The owner's on-chain limit stays "CCD per payment / CCD per day" and the
// per-payment and per-day checks in cosign.mjs are unchanged. A window is an extra cap this shop enforces
// from its own ledger: hour, day, week or month, aligned to UTC so two servers agree.
export const WINDOW_KINDS = ['hour', 'day', 'week', 'month'];

const TTL_SECONDS = { hour: 2 * 3600, day: 2 * 86400, week: 8 * 86400, month: 32 * 86400 };
const PERIOD = { hour: 'an hour', day: 'a day', week: 'a week', month: 'a month' };

export function windowId(kind, at) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) throw new TypeError('window needs a date');
  if (kind === 'hour') return d.toISOString().slice(0, 13);
  if (kind === 'day') return d.toISOString().slice(0, 10);
  if (kind === 'month') return d.toISOString().slice(0, 7);
  if (kind === 'week') {
    const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
  }
  throw new TypeError(`unknown window ${kind}`);
}

function amountText(micro) {
  const whole = Number(micro) / 1e6;
  return Number.isInteger(whole) ? String(whole) : whole.toFixed(2);
}

function asCount(amount) {
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new TypeError('amount too large for the counter');
  return Number(amount);
}

function normalize(caps) {
  const out = {};
  for (const kind of WINDOW_KINDS) {
    if (caps?.[kind] == null) continue;
    const cap = caps[kind];
    if (typeof cap !== 'bigint' || cap <= 0n) throw new TypeError(`window ${kind} needs a positive cap`);
    out[kind] = cap;
  }
  if (Object.keys(out).length === 0) throw new TypeError('no spending windows');
  return out;
}

const bucketKey = (shop, agentId, asset) => `spend/${shop}/${agentId}/${asset}`;
const seenKey = (shop, nonce) => `spend-seen/${shop}/${nonce}`;
const counterKey = (shop, agentId, asset, kind, id) => `spend/${shop}/${agentId}/${asset}/${kind}/${id}`;

function currentWindows(rec, at) {
  const windows = {};
  for (const [kind, row] of Object.entries(rec?.windows ?? {})) {
    if (row?.id === windowId(kind, at)) windows[kind] = { id: row.id, total: String(row.total) };
  }
  return { windows };
}

export function windowRefusal({ agent, kind, spent, amount, cap, unit, noun }) {
  const period = PERIOD[kind] ?? kind;
  return {
    line: `Over ${agent}’s limit of ${amountText(cap)} ${unit} ${period}. The ${noun} didn’t sign.`,
    reason: `${amountText(spent)} ${unit} in this ${kind}; ${amountText(amount)} more is over ${amountText(cap)} ${unit}`,
  };
}

export function spendingLedger({ store, now = Date.now, shop } = {}) {
  if (!store?.get || !store?.put || !shop) throw new TypeError('spendingLedger needs a store and a shop key');
  let queue = Promise.resolve();
  const exclusive = (fn) => {
    const run = queue.then(fn, fn);
    queue = run.then(() => {}, () => {});
    return run;
  };
  const counters = typeof store.count === 'function' && typeof store.counters === 'function';

  async function chargeLocked({ agentId, asset, amount, nonce, caps }) {
    const kinds = normalize(caps);
    const seen = seenKey(shop, nonce);
    const prior = await store.get(seen);
    if (prior?.ok === true) return { ok: true, idempotent: true, spent: prior.spent, windows: prior.windows };
    const key = bucketKey(shop, String(agentId), asset);
    const rec = currentWindows(await store.get(key), now());
    const ids = {};
    for (const [kind, cap] of Object.entries(kinds)) {
      const soFar = BigInt(rec.windows[kind]?.total ?? 0);
      if (soFar + amount > cap) return { ok: false, kind, spent: String(soFar), cap: String(cap), amount: String(amount) };
      ids[kind] = windowId(kind, now());
      rec.windows[kind] = { id: ids[kind], total: String(soFar + amount) };
    }
    const spent = Object.fromEntries(Object.entries(rec.windows).filter(([kind]) => ids[kind]).map(([kind, row]) => [kind, row.total]));
    await store.put(key, rec, { once: false });
    await store.put(seen, { ok: true, amount: String(amount), asset, agentId: String(agentId), spent, windows: ids }, { once: false });
    return { ok: true, spent, windows: ids };
  }

  async function chargeRedis({ agentId, asset, amount, nonce, caps }) {
    const kinds = normalize(caps);
    const seen = seenKey(shop, nonce);
    const prior = await store.get(seen);
    if (prior?.ok === true) return { ok: true, idempotent: true, spent: prior.spent, windows: prior.windows };
    if (prior?.pending) return { ok: false, reason: 'pending' };
    const wrote = await store.put(seen, { pending: true, ok: false }, { once: true, ttlSeconds: 120 });
    if (!wrote) return { ok: false, reason: 'pending' };
    const who = String(agentId);
    const ids = Object.fromEntries(Object.keys(kinds).map((kind) => [kind, windowId(kind, now())]));
    const entries = Object.entries(kinds);
    let totals;
    try {
      totals = await store.count(entries.map(([kind]) => [counterKey(shop, who, asset, kind, ids[kind]), asCount(amount), TTL_SECONDS[kind]]));
    } catch (error) {
      await store.del?.(seen).catch(() => {});
      throw error;
    }
    const over = entries.findIndex(([kind], i) => BigInt(totals[i]) > kinds[kind]);
    if (over >= 0) {
      await store.count(entries.map(([kind]) => [counterKey(shop, who, asset, kind, ids[kind]), -asCount(amount), TTL_SECONDS[kind]]));
      await store.del?.(seen);
      const [kind] = entries[over];
      const spent = BigInt(totals[over]) - amount;
      return { ok: false, kind, spent: String(spent < 0n ? 0n : spent), cap: String(kinds[kind]), amount: String(amount) };
    }
    const spent = Object.fromEntries(entries.map(([kind], i) => [kind, String(BigInt(totals[i]))]));
    const done = { ok: true, amount: String(amount), asset, agentId: who, spent, windows: ids };
    await store.put(seen, done, { once: false, ttlSeconds: 86_400 });
    return done;
  }

  return {
    async spent({ agentId, asset = 'CCD', kind = 'day' }) {
      if (!WINDOW_KINDS.includes(kind)) throw new TypeError(`unknown window ${kind}`);
      const who = String(agentId);
      if (counters) {
        const [value] = await store.counters([counterKey(shop, who, asset, kind, windowId(kind, now()))]);
        return BigInt(value ?? 0);
      }
      const rec = currentWindows(await store.get(bucketKey(shop, who, asset)), now());
      return BigInt(rec.windows[kind]?.total ?? 0);
    },
    async charge({ agentId, asset = 'CCD', amount, nonce, caps }) {
      if (typeof amount !== 'bigint' || amount <= 0n) throw new TypeError('amount must be a positive bigint');
      if (!nonce) throw new TypeError('charge needs the order nonce');
      try {
        if (counters) return await chargeRedis({ agentId, asset, amount, nonce, caps });
        return await exclusive(() => chargeLocked({ agentId, asset, amount, nonce, caps }));
      } catch (error) {
        if (error instanceof TypeError) throw error;
        return { ok: false, reason: 'unavailable' };
      }
    },
    async release({ agentId, asset = 'CCD', amount, nonce }) {
      if (typeof amount !== 'bigint' || amount <= 0n) return false;
      const undo = async () => {
        const seen = seenKey(shop, nonce);
        const prior = await store.get(seen);
        if (!prior?.ok) return false;
        const who = String(agentId);
        if (counters) {
          const entries = Object.entries(prior.windows ?? {});
          if (entries.length) {
            await store.count(entries.map(([kind, id]) => [counterKey(shop, who, asset, kind, id), -asCount(amount), TTL_SECONDS[kind] ?? TTL_SECONDS.day]));
          }
        } else {
          const key = bucketKey(shop, who, asset);
          const rec = (await store.get(key)) ?? { windows: {} };
          for (const [kind, id] of Object.entries(prior.windows ?? {})) {
            const row = rec.windows?.[kind];
            if (!row || row.id !== id) continue;
            const next = BigInt(row.total) - amount;
            rec.windows[kind] = { id, total: String(next < 0n ? 0n : next) };
          }
          await store.put(key, rec, { once: false });
        }
        if (store.del) await store.del(seen);
        else await store.put(seen, { ok: false, released: true }, { once: false });
        return true;
      };
      try {
        if (counters) return await undo();
        return await exclusive(undo);
      } catch {
        return false;
      }
    },
  };
}

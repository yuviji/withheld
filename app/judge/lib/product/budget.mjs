// A store-backed budget for writes across every server, so no visitor can use up the store's quota, and no single
// day's traffic can spend what judging (Dec 10 and 11) needs.
//   Redis store (store.count): atomic counters per month, day and hour; an instance leases `lease` writes per request.
//   Blob or files: one record per month holds the month's count, today's and this hour's (Vercel Blob Hobby: 2,000
//   advanced operations a month, then the store stops for 30 days). An instance leases `lease` writes at a time (one
//   read and one write of the record), so the budget costs about one write in `lease + 1`. Two instances leasing at the
//   same moment can both succeed on the same reading, so the count can run a lease or two under the truth.
// Either way the count includes leased writes an instance never used, so it runs ahead of the real number.
export class BudgetExhausted extends Error {}

const monthKey = (t) => new Date(t).toISOString().slice(0, 7);
const dayKey = (t) => new Date(t).toISOString().slice(0, 10);
const hourKey = (t) => new Date(t).toISOString().slice(0, 13);

// Blob: 1,900 counted writes a month stays under Hobby's 2,000 however the work spreads over instances (30 counted for
// one full walkthrough on the Vercel preview, about 18 real); 300 a day, 120 an hour (about four walkthroughs).
export const DEFAULT_BUDGET = { monthCap: 1900, dayCap: 300, hourCap: 120, lease: 5 };
// Redis: writes are cheap (one SET, about one command); the cap is the 500,000 commands a month (REDIS_COMMAND_CAP).
export const REDIS_BUDGET = { monthCap: 60_000, dayCap: 3_000, hourCap: 600, lease: 5 };

const MONTH_S = 40 * 86400;
const DAY_S = 2 * 86400;
const HOUR_S = 2 * 3600;
const STATE_TTL_MS = 60_000;
const PAUSED = 'The live demo is paused for now. Watch the recorded run:';

export const budgetFor = (store, env = process.env) => {
  const d = store.count ? REDIS_BUDGET : DEFAULT_BUDGET;
  const num = (name, fallback) => Number(env[name] ?? fallback);
  return {
    monthCap: num('WITHHELD_WRITES_PER_MONTH', d.monthCap), dayCap: num('WITHHELD_WRITES_PER_DAY', d.dayCap),
    hourCap: num('WITHHELD_WRITES_PER_HOUR', d.hourCap), lease: d.lease,
  };
};

// -> { spend(n = 1): Promise<void> (throws BudgetExhausted), bump(kind, cap): Promise<void> (an hourly counter, e.g.
// treasury fundings; throws BudgetExhausted at the cap), state() (cached STATE_TTL_MS per instance), caps }.
export function writeBudget(store, { monthCap = DEFAULT_BUDGET.monthCap, dayCap = DEFAULT_BUDGET.dayCap, hourCap = DEFAULT_BUDGET.hourCap, lease = DEFAULT_BUDGET.lease, now = Date.now } = {}) {
  const caps = { monthCap, dayCap, hourCap, lease };
  const backend = store.count ? counterBackend(store, caps) : recordBackend(store, caps);
  let leased = 0;
  let leasedFor = null;
  let cachedState = null;
  return {
    kind: store.count ? 'redis-counters' : 'record',
    async spend(n = 1) {
      const t = now();
      if (leasedFor !== hourKey(t)) leased = 0; // a lease is good for the hour it was taken in
      if (leased >= n) {
        leased -= n;
        return;
      }
      const take = Math.max(n, lease);
      await backend.take(t, take);
      leased = take - n;
      leasedFor = hourKey(t);
    },
    bump: (kind, cap) => backend.bump(now(), kind, cap),
    async state() {
      const t = now();
      if (cachedState && t - cachedState.at < STATE_TTL_MS) return cachedState.value;
      const value = await backend.state(t);
      cachedState = { at: t, value };
      return value;
    },
    caps,
  };
}

function over(rec, take, { monthCap, dayCap, hourCap }) {
  if (rec.month + take > monthCap || rec.day + take > dayCap || rec.hour + take > hourCap) throw new BudgetExhausted(PAUSED);
}

// Redis: three counters, added to in one request; a take that crosses a cap is refused (and stays counted).
function counterBackend(store, caps) {
  const keys = (t) => [`budget/month/${monthKey(t)}`, `budget/day/${dayKey(t)}`, `budget/hour/${hourKey(t)}`];
  return {
    async take(t, take) {
      const [m, d, h] = keys(t);
      const [month, day, hour] = await store.count([[m, take, MONTH_S], [d, take, DAY_S], [h, take, HOUR_S]]);
      over({ month: month - take, day: day - take, hour: hour - take }, take, caps);
    },
    async bump(t, kind, cap) {
      const [used] = await store.count([[`budget/counter/${kind.replace(/[^a-z0-9]+/gi, '-')}/${hourKey(t)}`, 1, HOUR_S]]);
      if (used > cap) throw new BudgetExhausted(`That’s the most ${kind} this hour. Try again later.`);
    },
    async state(t) {
      const [month, day, hour] = await store.counters(keys(t));
      return { month: month ?? 0, day: day ?? 0, hour: hour ?? 0, counters: {} };
    },
  };
}

// Blob or files: one record per month, overwritten. The lease write itself counts (+1).
function recordBackend(store, caps) {
  const read = async (t) => (await store.get(`budget/${monthKey(t)}`)) ?? { month: 0, days: {}, hours: {}, counters: {} };
  const write = (t, rec) => store.put(`budget/${monthKey(t)}`, rec, { once: false });
  const view = (rec, t) => ({ month: rec.month, day: rec.days?.[dayKey(t)] ?? 0, hour: rec.hours?.[hourKey(t)] ?? 0 });
  const next = (rec, t, n, counters = rec.counters ?? {}) => {
    const v = view(rec, t);
    return { month: v.month + n, days: { [dayKey(t)]: v.day + n }, hours: { [hourKey(t)]: v.hour + n }, counters };
  };
  return {
    async take(t, take) {
      const rec = await read(t);
      over(view(rec, t), take + 1, caps);
      await write(t, next(rec, t, take + 1));
    },
    async bump(t, kind, cap) {
      const rec = await read(t);
      const key = `${kind}:${hourKey(t)}`;
      const used = rec.counters?.[key] ?? 0;
      if (used >= cap) throw new BudgetExhausted(`That’s the most ${kind} this hour. Try again later.`);
      over(view(rec, t), 1, caps);
      const counters = Object.fromEntries(Object.entries(rec.counters ?? {}).filter(([k]) => k.endsWith(hourKey(t))));
      await write(t, next(rec, t, 1, { ...counters, [key]: used + 1 }));
    },
    async state(t) {
      const rec = await read(t);
      return { ...view(rec, t), counters: rec.counters ?? {} };
    },
  };
}

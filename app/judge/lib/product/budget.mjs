// A store-backed budget for Blob writes across every server, so no visitor can use up the store's monthly quota
// (Vercel Blob Hobby: 2,000 advanced operations a month, then the store stops for 30 days). One record per month holds
// the month's count and this hour's. An instance leases `lease` writes at a time (one read and one write of the record),
// so the budget itself costs about one write in `lease + 1`. Two instances leasing at the same moment can both succeed
// on the same reading, so the count can run a lease or two under the truth; the caps leave room for that.
export class BudgetExhausted extends Error {}

const monthKey = (t) => new Date(t).toISOString().slice(0, 7);
const hourKey = (t) => new Date(t).toISOString().slice(0, 13);

// 1,900 counted writes a month stays under Hobby's 2,000 however the work spreads over instances (the count includes
// leased writes an instance never used, so it runs ahead of the real number: 30 counted for one full walkthrough on the
// Vercel preview, about 18 real). 120 an hour lets about four full walkthroughs an hour through there.
export const DEFAULT_BUDGET = { monthCap: 1900, hourCap: 120, lease: 5 };

// -> { spend(n = 1): Promise<void> (throws BudgetExhausted), bump(kind, cap): Promise<void> (an hourly counter, e.g.
// treasury fundings; throws BudgetExhausted at the cap), state() }.
export function writeBudget(store, { monthCap = DEFAULT_BUDGET.monthCap, hourCap = DEFAULT_BUDGET.hourCap, lease = DEFAULT_BUDGET.lease, now = Date.now } = {}) {
  let leased = 0;
  let leasedFor = null;
  const read = async (t) => (await store.get(`budget/${monthKey(t)}`)) ?? { month: 0, hours: {}, counters: {} };
  const write = (t, rec) => store.put(`budget/${monthKey(t)}`, rec, { once: false });
  const hourOf = (rec, t) => rec.hours?.[hourKey(t)] ?? 0;
  return {
    async spend(n = 1) {
      const t = now();
      if (leasedFor !== hourKey(t)) leased = 0; // a lease is good for the hour it was taken in
      if (leased >= n) {
        leased -= n;
        return;
      }
      const rec = await read(t);
      const take = Math.max(n, lease);
      if (rec.month + take + 1 > monthCap) throw new BudgetExhausted('The demo has used its storage for this month. Chain actions still work; saving more doesn’t.');
      if (hourOf(rec, t) + take + 1 > hourCap) throw new BudgetExhausted('The demo has used its storage for this hour. Try again in a little while.');
      // The lease write itself counts against the budget (+1).
      await write(t, { ...rec, month: rec.month + take + 1, hours: { [hourKey(t)]: hourOf(rec, t) + take + 1 }, counters: rec.counters ?? {} });
      leased = take - n;
      leasedFor = hourKey(t);
    },
    async bump(kind, cap) {
      const t = now();
      const rec = await read(t);
      const key = `${kind}:${hourKey(t)}`;
      const used = rec.counters?.[key] ?? 0;
      if (used >= cap) throw new BudgetExhausted(`That’s the most ${kind} this hour. Try again later.`);
      if (rec.month + 1 > monthCap || hourOf(rec, t) + 1 > hourCap) throw new BudgetExhausted('The demo has used its storage for this hour. Try again in a little while.');
      const counters = Object.fromEntries(Object.entries(rec.counters ?? {}).filter(([k]) => k.endsWith(hourKey(t))));
      await write(t, { ...rec, month: rec.month + 1, hours: { [hourKey(t)]: hourOf(rec, t) + 1 }, counters: { ...counters, [key]: used + 1 } });
    },
    state: async () => read(now()),
    caps: { monthCap, hourCap, lease },
  };
}

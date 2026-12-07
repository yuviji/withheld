// Is there enough test CCD for a live run? Below a floor (config.mjs FUNDS_FLOOR_CCD) the page switches to recorded
// runs with a plain reason, instead of letting a judge's press end in a failed payment.
import { WALLET_PROXY } from '../../spike/lib.mjs';
import { AGENTS, FUNDS_FLOOR_CCD, SHOP } from './config.mjs';

export const FUNDS_TTL_MS = 30_000;

const WATCHED = [
  { id: 'shop', address: SHOP.sponsor, low: 'The demo shop’s test CCD is running low; showing recorded runs until it’s topped up.' },
  { id: 'agent', address: AGENTS.owner.wallet, low: `${AGENTS.owner.name}’s wallet is running low on test CCD; showing recorded runs until it’s topped up.` },
];

async function ccdOf(address) {
  const res = await fetch(`${WALLET_PROXY}/v2/accBalance/${address}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`wallet proxy ${res.status}`);
  const amount = (await res.json())?.finalizedBalance?.accountAmount;
  if (typeof amount !== 'string') throw new Error('no finalized balance');
  return Number(amount) / 1e6;
}

// -> { check(): Promise<{ ok, reason }> }. ok is false only when a balance was read and is under its floor; that answer
// is kept for ttlMs. An unreadable balance doesn't switch live runs off (a run would then report its own failure)
// and isn't kept.
export function fundsGuard({ balanceOf = ccdOf, ttlMs = FUNDS_TTL_MS, now = Date.now } = {}) {
  let kept = null;
  let keptAt = 0;
  return {
    async check() {
      if (kept && now() - keptAt < ttlMs) return kept;
      try {
        const balances = await Promise.all(WATCHED.map((w) => balanceOf(w.address)));
        const low = WATCHED.find((w, i) => balances[i] < FUNDS_FLOOR_CCD[w.id]);
        kept = { ok: !low, reason: low?.low ?? null };
        keptAt = now();
        return kept;
      } catch {
        return { ok: true, reason: null };
      }
    },
  };
}

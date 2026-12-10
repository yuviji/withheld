// Opt-in list of order nonces the shop has already accepted. The chain still spends an account nonce once, which
// stops the same signed payment settling twice. It does not stop a second, separately signed payment of the same
// order. A replay guard does, and it survives a restart when the store does.
const DEFAULT_TTL_MS = 10 * 60_000;
const keyOf = (shop, nonce) => `replay/${shop}/${nonce}`;

export function replayGuard({ store, now = Date.now, ttlMs = DEFAULT_TTL_MS } = {}) {
  if (!store?.get || !store?.put) throw new TypeError('replayGuard needs a store');
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new TypeError('replay ttl must be positive');
  const ttlSeconds = Math.ceil((ttlMs * 2) / 1000);

  return {
    ttlMs,
    async claim({ shop, nonce, agentId }) {
      const key = keyOf(shop, nonce);
      const row = { shop, nonce, agentId: String(agentId), claimedAt: new Date(now()).toISOString() };
      try {
        const existing = await store.get(key);
        if (existing && !existing.releasedAt) return { ok: false, reason: 'replay', row: existing };
        if (existing?.releasedAt && store.del) await store.del(key);
        const wrote = await store.put(key, row, { once: true, ttlSeconds });
        if (wrote) return { ok: true, row };
        const again = await store.get(key);
        if (again?.releasedAt) return { ok: false, reason: 'unavailable' };
        return { ok: false, reason: 'replay', row: again };
      } catch {
        return { ok: false, reason: 'unavailable' };
      }
    },
    // Drop a claim only when nothing was submitted. A submitted payment stays claimed.
    async release({ shop, nonce }) {
      const key = keyOf(shop, nonce);
      try {
        const existing = await store.get(key);
        if (!existing || existing.submittedAt || existing.releasedAt) return false;
        if (store.del) {
          await store.del(key);
          return true;
        }
        await store.put(key, { ...existing, releasedAt: new Date(now()).toISOString() }, { once: false });
        return true;
      } catch {
        return false;
      }
    },
    async markSubmitted({ shop, nonce, hash }) {
      const key = keyOf(shop, nonce);
      try {
        const existing = await store.get(key);
        if (!existing || existing.releasedAt) return false;
        await store.put(key, { ...existing, submittedAt: new Date(now()).toISOString(), hash: hash ?? null }, { once: false, ttlSeconds });
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function replayDecision(claim) {
  if (!claim || claim.ok) return null;
  if (claim.reason === 'replay') {
    return {
      status: 409,
      line: 'This order was already used. Check out again. The shop didn’t sign.',
      check: { id: 'replay', ok: false, reason: 'order nonce already used' },
    };
  }
  return {
    status: 503,
    line: 'The shop couldn’t check whether this order was already used. The shop didn’t sign.',
    check: { id: 'replay', ok: null, reason: 'replay store unavailable' },
  };
}

// Opt-in record of a shop's proof grants. The grant token the agent carries stays the proof. This book only
// remembers that it was issued, when it expires, and whether the holder took it back. Without a book the shop
// keeps nothing, and a grant expires only by the 30-day check in cosign.mjs.
import { createHash } from 'node:crypto';
import { GRANT_TTL_MS } from './cosign.mjs';

const keyOf = (shop, id) => `grants/${shop}/${id}`;

export function grantIdOf({ shop, agentId, nonce, issuedAt }) {
  if (!shop || agentId == null || !nonce || !issuedAt) throw new TypeError('grant id needs shop, agent, nonce and issuedAt');
  return createHash('sha256').update(`${shop}\0${String(agentId)}\0${nonce}\0${issuedAt}`).digest('hex');
}

function statusOf(row, at) {
  if (row?.revokedAt) return 'revoked';
  if (!row?.expiresAt || at > Date.parse(row.expiresAt)) return 'expired';
  return 'live';
}

export function grantBook({ store, now = Date.now, ttlMs = GRANT_TTL_MS } = {}) {
  if (!store?.get || !store?.put) throw new TypeError('grantBook needs a store');
  if (!Number.isInteger(ttlMs) || ttlMs <= 0 || ttlMs > GRANT_TTL_MS) throw new TypeError('grant ttl must be a positive integer up to 30 days');
  const at = () => now();

  async function read(shop, id) {
    try {
      return { row: await store.get(keyOf(shop, id)) };
    } catch {
      return { unavailable: true };
    }
  }

  return {
    ttlMs,
    async record({ shop, agentId, nonce, issuedAt, credId }) {
      const id = grantIdOf({ shop, agentId, nonce, issuedAt });
      const key = keyOf(shop, id);
      const current = await read(shop, id);
      if (current.unavailable) throw new Error('grant record unavailable');
      if (current.row) return { ...current.row, id, status: statusOf(current.row, at()) };
      const row = {
        shop, agentId: String(agentId), nonce, issuedAt,
        expiresAt: new Date(Date.parse(issuedAt) + ttlMs).toISOString(),
        credId: credId ?? null, revokedAt: null,
      };
      const wrote = await store.put(key, row, { once: true, ttlSeconds: Math.ceil(ttlMs / 1000) + 86_400 });
      if (!wrote) {
        const again = await read(shop, id);
        if (again.unavailable || !again.row) throw new Error('grant record unavailable');
        return { ...again.row, id, status: statusOf(again.row, at()) };
      }
      return { ...row, id, status: statusOf(row, at()) };
    },
    async revoke({ shop, agentId, nonce, issuedAt, credId }) {
      const id = grantIdOf({ shop, agentId, nonce, issuedAt });
      const key = keyOf(shop, id);
      const current = await read(shop, id);
      if (current.unavailable) throw new Error('grant record unavailable');
      const row = {
        shop, agentId: String(agentId), nonce, issuedAt,
        expiresAt: current.row?.expiresAt ?? new Date(Date.parse(issuedAt) + ttlMs).toISOString(),
        credId: current.row?.credId ?? credId ?? null,
        revokedAt: current.row?.revokedAt ?? new Date(at()).toISOString(),
      };
      await store.put(key, row, { once: false });
      return { ...row, id, status: 'revoked' };
    },
    async inspect({ shop, agentId, nonce, issuedAt }) {
      const id = grantIdOf({ shop, agentId, nonce, issuedAt });
      const current = await read(shop, id);
      if (current.unavailable) return { id, status: 'unavailable' };
      if (!current.row) {
        const expired = at() - Date.parse(issuedAt) > ttlMs;
        return { id, status: expired ? 'expired' : 'unknown' };
      }
      if (current.row.shop !== shop || current.row.agentId !== String(agentId)) return { id, status: 'mismatch', row: current.row };
      return { id, status: statusOf(current.row, at()), row: current.row };
    },
  };
}

// What pay() does with a presented grant token when a book (or a shorter ttl) is on.
// Missing tokens do not block: the shop still asks for a payment before saying the owner has not proved.
// `open(token)` is the shop's HMAC open for kind 'grant'.
export async function presentedGrant({ book, shop, agentId, token, open, now, noun, ttlMs }) {
  const row = typeof token === 'string' ? open(token) : null;
  if (!row || row.shop !== shop || String(row.agentId) !== String(agentId)) return { block: false, status: 'missing' };
  const age = now() - Date.parse(row.issuedAt);
  if (!Number.isFinite(age) || age < 0) {
    return { block: true, status: 403, ok: false, reason: 'grant record incomplete', line: `The ${noun} couldn’t read this proof.` };
  }
  if (age > ttlMs) {
    return {
      block: true, status: 403, ok: false, reason: `grant expired: proved ${row.issuedAt}`,
      line: `The owner’s proof for this ${noun} is too old. The ${noun} didn’t sign.`,
    };
  }
  if (!book) return { block: false, status: 'live', grant: row };
  const looked = await book.inspect({ shop, agentId, nonce: row.nonce, issuedAt: row.issuedAt });
  if (looked.status === 'unavailable') {
    return {
      block: true, status: 503, ok: null, reason: 'not checked: grant record unavailable',
      line: `The ${noun} couldn’t read its grant record. The ${noun} didn’t sign.`,
    };
  }
  if (looked.status === 'revoked') {
    return {
      block: true, status: 403, ok: false, reason: `revoked ${looked.row?.revokedAt ?? ''}`.trim(),
      line: `Owner took back the proof lent to this ${noun}. The ${noun} didn’t sign.`,
    };
  }
  if (looked.status === 'expired') {
    return {
      block: true, status: 403, ok: false, reason: `grant expired: proved ${row.issuedAt}`,
      line: `The owner’s proof for this ${noun} is too old. The ${noun} didn’t sign.`,
    };
  }
  if (looked.status === 'mismatch') {
    return { block: true, status: 403, ok: false, reason: 'grant is for another agent', line: `The proof isn’t for this agent. The ${noun} didn’t sign.` };
  }
  return { block: false, status: looked.status, grant: row };
}

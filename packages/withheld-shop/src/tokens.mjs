// Signed, self-contained records handed out and taken back: orders, proof requests and grants (the shop), sessions,
// requests, answers and reservations (the deploy). They are HMAC-SHA256 signed, not encrypted: anyone holding one can
// read it (a grant carries the owner's presentation in base64), but only the key's holder can make or change one.
// Nothing is kept inside the token. A shop that opts into a grant book or a replay guard stores ids and nonces
// in its own store. A payment still settles once on chain because the chain uses each account nonce once.
import { createHmac, timingSafeEqual } from 'node:crypto';

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function signer(secret) {
  if (!secret || String(secret).length < 32) throw new TypeError('a shop secret of at least 32 characters is needed');
  const mac = (kind, body) => createHmac('sha256', String(secret)).update(`${kind}.${body}`).digest();
  return {
    seal(kind, record) {
      const body = b64(JSON.stringify(record));
      return `${body}.${b64(mac(kind, body))}`;
    },
    // -> the record, or null when the token isn't one this shop sealed for `kind`.
    open(kind, token) {
      if (typeof token !== 'string' || token.length > 8192) return null;
      const [body, tag, extra] = token.split('.');
      if (!body || !tag || extra !== undefined) return null;
      const want = mac(kind, body);
      const got = Buffer.from(tag, 'base64url');
      if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
      try {
        return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      } catch {
        return null;
      }
    },
  };
}

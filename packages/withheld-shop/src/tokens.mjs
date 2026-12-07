// Signed, self-contained records the shop hands out and takes back: an order (what the 402 asked for) and a proof
// request (the challenge the owner proves once). The shop keeps no table of them: an HMAC with the shop's secret shows
// it issued one, and a write-once "used" marker in its store makes an order single-use.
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

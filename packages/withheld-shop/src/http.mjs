// HTTP routes for a shop, as a Node (req, res) handler: works with node:http, Express and Vercel functions.
//   GET  {base}                 shop info        GET  {base}/catalog         catalog
//   POST {base}/checkout        402 + order      POST {base}/grants          the owner's one-time proof
//   POST {base}/grants/revoke   take a grant back POST {base}/pay            co-sign or refuse
//   GET  {base}/receipts/:hash  a receipt, read from the chain
import { ShopError } from './shop.mjs';

const MAX_BODY = 64 * 1024;

export function sendJson(res, status, body, headers = {}) {
  const extra = Object.fromEntries(Object.entries(headers).filter(([k]) => !/^(content-type|cache-control|content-length)$/i.test(k)));
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
}

export async function readJson(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) return JSON.parse(String(req.body) || '{}');
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > MAX_BODY) throw new ShopError(413, 'Request too large.');
  }
  return JSON.parse(text || '{}');
}

const header = (req, name) => {
  const v = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
};

export const clientIp = (req) => String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';

// -> async (req, res, pathname = URL path) => true if it answered, false if the path isn't this shop's.
// allow(route, ip) -> false answers 429 before any work (rate caps are the host's: in memory, Redis, ...).
export function shopHandler(shop, { basePath = `/shops/${shop.key}`, allow = () => true } = {}) {
  return async (req, res, pathname = new URL(req.url, 'http://x').pathname) => {
    if (pathname !== basePath && !pathname.startsWith(`${basePath}/`)) return false;
    const rest = pathname.slice(basePath.length).replace(/\/$/, '');
    const route = `${req.method} ${rest.replace(/^\/receipts\/[^/]+$/, '/receipts/:id')}`;
    if (!allow(route, clientIp(req))) {
      sendJson(res, 429, { line: 'That’s a lot of requests to this shop. Try again in a few minutes.' });
      return true;
    }
    try {
      switch (route) {
        case 'GET ':
          sendJson(res, 200, shop.info());
          return true;
        case 'GET /catalog':
          sendJson(res, 200, { shop: shop.key, items: shop.catalog() });
          return true;
        case 'POST /checkout': {
          const out = await shop.checkout(await readJson(req));
          sendJson(res, out.status, out.body, out.headers);
          return true;
        }
        case 'POST /grants': {
          const body = await readJson(req);
          // A wallet posts a v0 presentation. The V1 audit is attached in-process, never from this body.
          delete body.audit;
          const out = await shop.grant(body);
          sendJson(res, out.ok ? 200 : 403, out);
          return true;
        }
        case 'POST /grants/revoke': {
          const out = await shop.revokeGrant(await readJson(req));
          sendJson(res, 200, out);
          return true;
        }
        case 'POST /pay': {
          const { order, grant } = await readJson(req);
          const out = await shop.pay({ order, grant, paymentHeader: header(req, 'payment-signature') });
          sendJson(res, out.status, out.body, out.headers);
          return true;
        }
        case 'GET /receipts/:id': {
          const receipt = await shop.receipt(rest.split('/').pop());
          sendJson(res, receipt ? 200 : 404, receipt ?? { line: 'No such receipt.' });
          return true;
        }
        default:
          sendJson(res, 404, { line: 'No such shop route.' });
          return true;
      }
    } catch (err) {
      if (err instanceof ShopError) sendJson(res, err.status, { line: err.line, ...err.extra });
      else if (err instanceof SyntaxError) sendJson(res, 400, { line: 'Send JSON.' });
      else sendJson(res, 500, { line: 'The shop broke on its side. Nothing was signed.' });
      return true;
    }
  };
}

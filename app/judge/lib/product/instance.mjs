// One product context and router per function instance (identities parsed and the store opened once).
import { productContext } from './context.mjs';
import { productRouter } from './router.mjs';

// A failed start (the wallet proxy down on a cold start, say) isn't kept: the next request tries again.
let instance;
export const productInstance = (options) => {
  instance ??= productContext().then((ctx) => ({ ctx, route: productRouter(ctx, options) }));
  instance.catch(() => { instance = undefined; });
  return instance;
};

// Vercel rewrites /api/v1/*, /shops/*, /cards/* and /mcp to /api/product?route=<path> (vercel.json); dev calls it directly.
export function productPath(req) {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/product' && url.searchParams.has('route')) return `/${url.searchParams.get('route').replace(/^\/+/, '')}`;
  return url.pathname;
}

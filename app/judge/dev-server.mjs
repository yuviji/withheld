// Local server for the whole deploy: serves public/ with vercel.json's page routes, and the same API handlers as the
// Vercel functions (the judge page's /api/state and /api/run, the product's /api/v1, /shops, /cards and /mcp).
//   node app/judge/dev-server.mjs            -> http://127.0.0.1:4430
// Keys come from env vars (DEPLOY.md) or, on our machine, the secrets folder. With neither, the page is recorded-only.
// JUDGE_LIVE=0 forces recorded-only, to see what a host without keys shows. RECORD=1 saves each finished run
// (public values only) to recorded-runs.json.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { defaultContext, runHandler, stateHandler } from './lib/handlers.mjs';
import { pageFor, pageRules } from './lib/pages.mjs';
import { productInstance } from './lib/product/instance.mjs';
import { saveRecorded } from './lib/recorded.mjs';

const PORT = Number(process.env.PORT ?? 4430);
const ROOT = path.resolve(new URL('./public', import.meta.url).pathname);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
};

const ctx = defaultContext();
const pages = pageRules();
if (process.env.JUDGE_LIVE === '0') ctx.keys = { ok: false, missing: ['JUDGE_LIVE=0'] };
if (process.env.RECORD === '1') {
  const { run } = ctx;
  ctx.run = async (...args) => {
    const result = await run(...args);
    if (result.outcome !== 'error') saveRecorded({ ...result, recorded: true, ranFrom: 'our development machine, through the dev server' });
    return result;
  };
}

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) return res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

const product = productInstance({ selfUrl: `http://127.0.0.1:${PORT}` });
// WITHHELD_LOG_STORE=1 logs every store operation (to count what a walkthrough would cost on Vercel Blob).
if (process.env.WITHHELD_LOG_STORE === '1') {
  product.then(({ ctx: p }) => {
    for (const op of ['put', 'get', 'list']) {
      const real = p.store[op].bind(p.store);
      p.store[op] = (key, ...rest) => { console.log(`store ${op} ${key}`); return real(key, ...rest); };
    }
  });
}
const isProduct = (route) => route === '/api/v1' || route === '/mcp' || /^\/(api\/v1|shops|cards)\//.test(route);

http.createServer((req, res) => {
  const route = new URL(req.url, 'http://localhost').pathname;
  const page = pageFor(pages, route);
  if (page) req.url = page;
  if (isProduct(route)) {
    product.then(({ route: handle }) => handle(req, res, route)).catch((err) => {
      console.error(err);
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'server error' }));
    });
    return;
  }
  const handle = route === '/api/state' ? stateHandler : route === '/api/run' ? runHandler : null;
  if (!handle) return serveStatic(req, res);
  handle(req, res, ctx).catch((err) => {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'server error' }));
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`pages on http://127.0.0.1:${PORT} (/, ${pages.map((p) => p.source).join(', ')}); judge page API: ${ctx.keys.ok ? 'live: test keys loaded' : 'recorded runs only'}, lock: ${ctx.lock.kind}`);
  product.then(({ ctx: p }) => console.log(`product API on /api/v1 (${p.ready ? 'ready' : `missing ${p.missing.join(', ')}`}, store: ${p.store.kind}, shops: ${Object.keys(p.shops).join(', ')})`));
});

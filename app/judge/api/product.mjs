// Vercel function: the whole product surface (ARCHITECTURE.md), /api/v1/*, /shops/* and /cards/*, through one function.
import { productInstance, productPath } from '../lib/product/instance.mjs';

const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

export default async (req, res) => {
  let route;
  try {
    ({ route } = await productInstance());
  } catch {
    return json(res, 503, { line: 'The demo server is starting and couldn’t reach Concordium testnet. Try again in a moment.', code: 'starting' });
  }
  if (!(await route(req, res, productPath(req)))) json(res, 404, { line: 'No such route.', code: 'not-found' });
};

// Vercel function: the whole product surface (ARCHITECTURE.md), /api/v1/*, /shops/* and /cards/*, through one function.
import { productInstance, productPath } from '../lib/product/instance.mjs';

export default async (req, res) => {
  const { route } = await productInstance();
  if (!(await route(req, res, productPath(req)))) {
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ message: 'No such route.' }));
  }
};

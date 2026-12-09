// Shop MCP: JSON-RPC on the product router. No network and no keys. The store is in memory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { FACTS, factAsk, memoryStore } from '../../packages/withheld-shop/index.mjs';
import { productPath } from './lib/product/instance.mjs';
import { mcpMessage, TOOLS } from './lib/product/mcp.mjs';
import { productRouter } from './lib/product/router.mjs';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';

const WINE = {
  key: 'wine',
  info: () => ({ key: 'wine', name: 'Wine shop', asks: '21 or older', group: 'Age', short: '21+', sponsor: '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1', network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27', currency: 'CCD' }),
  catalog: () => [{ sku: 'red-1', name: 'House Red', priceCcd: '12' }],
  policy: { factKey: 'age21', name: 'Wine shop', fact: '21 or older' },
};

function ctx(store = memoryStore()) {
  return { store, shops: { wine: WINE }, ready: false, missing: [], tokens: { seal() {}, open() {} }, caps: {}, read: async () => { throw new Error('no network'); } };
}

function call(route, method, path, { body, headers = {} } = {}) {
  const req = new PassThrough();
  Object.assign(req, { method, url: path, headers: { host: 'localhost', ...headers } });
  req.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body));
  const res = new PassThrough();
  let status;
  const head = {};
  res.writeHead = (s, h) => { status = s; Object.assign(head, h); return res; };
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  return new Promise((resolve) => {
    res.on('finish', () => resolve({ status, head, body: Buffer.concat(chunks).toString() }));
    route(req, res, path);
  });
}

const rpc = (route, method, params, id = 1) => call(route, 'POST', '/mcp', { body: { jsonrpc: '2.0', id, method, params } });
const tool = async (route, name, args, id = 1) => {
  const out = await rpc(route, 'tools/call', { name, arguments: args }, id);
  const parsed = JSON.parse(out.body);
  return { status: out.status, parsed, result: parsed.result?.structuredContent, text: parsed.result?.content?.[0]?.text };
};

test('mcp: initialize, tools/list and a notification', async () => {
  const route = productRouter(ctx());
  const init = await rpc(route, 'initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'probe', version: '0' } });
  const body = JSON.parse(init.body);
  assert.equal(init.status, 200);
  assert.equal(body.result.protocolVersion, '2024-11-05');
  assert.equal(body.result.serverInfo.name, 'withheld-shop');
  assert.match(body.result.instructions, /Holds no keys/);
  const list = await rpc(route, 'tools/list', {});
  const tools = JSON.parse(list.body).result.tools;
  assert.deepEqual(tools.map((t) => t.name), ['read_shop_guide', 'list_facts', 'list_shops', 'create_shop']);
  for (const t of tools) assert.equal(t.inputSchema.type, 'object');
  const note = await call(route, 'POST', '/mcp', { body: { jsonrpc: '2.0', method: 'notifications/initialized' } });
  assert.equal(note.status, 202);
  assert.equal(note.body, '');
  const missing = await rpc(route, 'nope', {});
  assert.equal(JSON.parse(missing.body).error.code, -32601);
  const bad = await call(route, 'POST', '/mcp', { body: '{', headers: { 'content-type': 'application/json' } });
  assert.equal(JSON.parse(bad.body).error.code, -32700);
});

test('mcp: read tools return the guide, every supported fact line, and mounted shops as live', async () => {
  const route = productRouter(ctx());
  const guide = await tool(route, 'read_shop_guide', {});
  assert.equal(guide.result.holdsKeys, false);
  assert.match(guide.result.summary, /one fact/);
  assert.equal(guide.result.createShop.sponsor.signingKey, 'SHOP_SPONSOR_KEY');
  assert.equal(guide.result.onThisDeploy.endpoint, 'POST /mcp');
  assert.equal(guide.text, JSON.stringify(guide.result));
  const facts = await tool(route, 'list_facts', {});
  assert.deepEqual(facts.result.facts.map((f) => f.key), Object.keys(FACTS));
  for (const fact of facts.result.facts) {
    assert.equal(fact.ask, factAsk(fact.key));
    assert.match(fact.ask, /\?$/);
  }
  const shops = await tool(route, 'list_shops', {});
  assert.equal(shops.result.shops.length, 1);
  assert.equal(shops.result.shops[0].key, 'wine');
  assert.equal(shops.result.shops[0].live, true);
  assert.equal(shops.result.shops[0].payments, true);
  assert.equal(JSON.stringify(shops.result).includes('signingKey'), false);
});

test('mcp: create_shop stores a shop, lists it, refuses payment, and keeps a second router honest', async () => {
  const store = memoryStore();
  const route = productRouter(ctx(store));
  const secret = 'ab'.repeat(32);
  const leaked = await tool(route, 'create_shop', {
    name: 'Cedar notebooks', fact: 'age18', signingKey: secret,
    catalog: [{ sku: 'notebook', name: 'Cloth notebook', priceCcd: '6' }],
  });
  assert.equal(leaked.parsed.result.isError, true);
  assert.equal(leaked.result.line.includes(secret), false);
  assert.equal(JSON.stringify(leaked.parsed).includes(secret), false);
  const made = await tool(route, 'create_shop', {
    name: 'Cedar notebooks',
    fact: 'age18',
    catalog: [{ sku: 'notebook', name: 'Cloth notebook', priceCcd: '6', kind: 'book' }],
  });
  assert.equal(made.parsed.result.isError, false);
  assert.equal(made.result.created, true);
  assert.equal(made.result.shop.key, 'cedar-notebooks');
  assert.equal(made.result.shop.ask, 'are you 18 or older?');
  assert.equal(made.result.live, false);
  assert.equal(made.result.payments, false);
  assert.equal(made.result.next.unsigned.call, 'createShop');
  assert.equal(made.result.next.unsigned.args.sponsor.signingKey, 'HELD_BY_YOU');
  assert.doesNotMatch(JSON.stringify(made.result), /[0-9a-f]{64}/);
  const kept = await store.get('mcp-shops/cedar-notebooks');
  assert.equal(kept.fact, 'age18');
  assert.equal(Object.hasOwn(kept, 'signingKey'), false);
  const again = await tool(route, 'create_shop', {
    name: 'Cedar notebooks', fact: 'age18', catalog: kept.catalog,
  });
  assert.equal(again.result.created, false);
  assert.equal((await store.list('mcp-shops/')).length, 1);
  const clash = await tool(route, 'create_shop', {
    name: 'Cedar notebooks', fact: 'age21', catalog: kept.catalog,
  });
  assert.equal(clash.parsed.result.isError, true);
  const taken = await tool(route, 'create_shop', {
    name: 'Wine', fact: 'age21', catalog: [{ sku: 'red-1', name: 'House Red', priceCcd: '12' }],
  });
  assert.match(taken.result.line, /already a shop/);
  const unknown = await tool(route, 'create_shop', {
    name: 'Odd counter', fact: 'not-a-fact', catalog: [{ sku: 'a', name: 'A', priceCcd: '1' }],
  });
  assert.equal(unknown.parsed.result.isError, true);
  const status = JSON.parse((await call(route, 'GET', '/api/v1')).body);
  assert.deepEqual(status.shops[0], WINE.info());
  const listed = status.shops.find((s) => s.key === 'cedar-notebooks');
  assert.equal(listed.name, 'Cedar notebooks');
  assert.equal(listed.asks, '18 or older');
  assert.equal(listed.group, 'Age');
  assert.equal(listed.short, '18+');
  assert.equal(listed.payments, false);
  assert.equal(listed.live, false);
  const info = JSON.parse((await call(route, 'GET', '/shops/cedar-notebooks')).body);
  assert.equal(info.payments, false);
  const catalog = JSON.parse((await call(route, 'GET', '/shops/cedar-notebooks/catalog')).body);
  assert.equal(catalog.items[0].sku, 'notebook');
  const pay = JSON.parse((await call(route, 'POST', '/shops/cedar-notebooks/checkout', { body: { agentId: 1, items: [{ sku: 'notebook', qty: 1 }] } })).body);
  assert.equal(pay.payments, false);
  assert.match(pay.line, /cannot take a payment/);
  assert.equal(pay.next.unsigned.args.key, 'cedar-notebooks');
  const later = productRouter(ctx(store));
  const status2 = JSON.parse((await call(later, 'GET', '/api/v1')).body);
  assert.ok(status2.shops.some((s) => s.key === 'cedar-notebooks'));
  const seen = await tool(later, 'list_shops', {});
  const row = seen.result.shops.find((s) => s.key === 'cedar-notebooks');
  assert.equal(row.live, false);
  assert.equal(row.payments, false);
  assert.equal(seen.result.shops.find((s) => s.key === 'wine').payments, true);
});

test('mcp: a built-in shop path does not read the store, and the source reads no env', async () => {
  const ops = [];
  const base = memoryStore();
  const store = Object.fromEntries(['put', 'get', 'list'].map((op) => [op, (...args) => { ops.push(op); return base[op](...args); }]));
  const route = productRouter({ ...ctx(store), shops: {} });
  const missing = await call(route, 'GET', '/shops/wine/catalog');
  assert.equal(missing.status, 404);
  assert.deepEqual(ops, []);
  const src = fs.readFileSync(new URL('./lib/product/mcp.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /process\.env|SH_ID_|loadKeys|fromHex|signingKey\s*\(/);
  assert.equal(productPath({ url: '/api/product?route=mcp' }), '/mcp');
  const vercel = JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
  assert.ok(vercel.rewrites.some((r) => r.source === '/mcp' && r.destination === '/api/product?route=mcp'));
  const dev = fs.readFileSync(new URL('./dev-server.mjs', import.meta.url), 'utf8');
  assert.match(dev, /route === '\/mcp'/);
  const docs = fs.readFileSync(new URL('./public/docs.html', import.meta.url), 'utf8');
  const section = docs.slice(docs.indexOf('id="mcp"'), docs.indexOf('id="live-h"'));
  for (const name of TOOLS.map((t) => t.name)) assert.match(section, new RegExp(name));
  assert.match(section, /POST \/mcp/);
  assert.match(section, /JSON-RPC 2\.0/);
  assert.match(section, /does not sign/);
  assert.doesNotMatch(section, /\bdemo\b/i);
  assert.equal(SHOP_CONFIGS.wine.key, 'wine');
});

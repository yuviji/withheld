// Shop MCP for this deploy: JSON-RPC 2.0 over POST /mcp, the same shape the registry client already sends.
// It holds no key. A shop it creates is stored and listed. Taking a payment still needs a sponsor the caller holds.
import { FACTS, SHOPS, SPONSOR_FLOOR_CCD, clientIp, factAsk, factPolicy, readJson, sendJson } from '../../../../packages/withheld-shop/index.mjs';
import { SHOP_CONFIGS } from './shops.mjs';

export const MCP_SHOP_PREFIX = 'mcp-shops/';
const PROTOCOL = '2025-06-18';
const PROTOCOLS = new Set(['2024-11-05', '2025-03-26', '2025-06-18']);
const KEY_FIELD = /^(signingKey|sponsorKey|privateKey|seed|seedHex|secret|password)$/i;
const HEX_KEY = /^[0-9a-f]{64}$/i;
const HEX_SEED = /^[0-9a-f]{128}$/i;

const CATALOG = {
  type: 'object',
  additionalProperties: false,
  required: ['sku', 'name', 'priceCcd'],
  properties: {
    sku: { type: 'string' },
    name: { type: 'string' },
    priceCcd: { type: 'string', description: 'Whole CCD, digits only.' },
    kind: { type: 'string' },
  },
};

export const TOOLS = [
  {
    name: 'read_shop_guide',
    description: 'How to add a shop on this deploy. The same guidance as /docs, for an agent. This server holds no key.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  },
  {
    name: 'list_facts',
    description: 'The facts a shop on this deploy can ask for, each with the plain line it asks.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  },
  {
    name: 'list_shops',
    description: 'The shops on this deploy. live and payments are false when this deploy cannot sign for that shop.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  },
  {
    name: 'create_shop',
    description: 'List a shop from a name, one fact key from list_facts, and a catalog. The shop is stored and shown on /shops. It cannot take a payment: the result includes the unsigned next step, and this server does not sign.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'fact', 'catalog'],
      properties: {
        name: { type: 'string', description: 'Shop name shown in the market.' },
        fact: { type: 'string', description: 'One fact key from list_facts.' },
        catalog: { type: 'array', minItems: 1, maxItems: 12, items: CATALOG },
      },
    },
  },
];

const hits = new Map();
function limited(ip, now = Date.now()) {
  const slot = `${ip}:${Math.floor(now / 600_000)}`;
  if (hits.size > 5_000) hits.clear();
  const n = (hits.get(slot) ?? 0) + 1;
  hits.set(slot, n);
  return n > 60;
}

function reservedKey(key) {
  return Object.hasOwn(SHOPS, key) || Object.hasOwn(SHOP_CONFIGS, key);
}

function shopKeyOf(name) {
  const key = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(key)) return null;
  return key;
}

function rejectSecrets(value) {
  if (!value || typeof value !== 'object') return;
  for (const [k, v] of Object.entries(value)) {
    if (KEY_FIELD.test(k)) throw new ToolError('This endpoint does not accept a key or a seed.');
    if (typeof v === 'string' && (HEX_KEY.test(v) || HEX_SEED.test(v))) throw new ToolError('This endpoint does not accept a key or a seed.');
    if (v && typeof v === 'object') rejectSecrets(v);
  }
}

class ToolError extends Error {}

function catalogOf(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 12) throw new ToolError('A catalog needs 1 to 12 items.');
  const seen = new Set();
  return items.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new ToolError('Each catalog item needs sku, name and priceCcd.');
    const sku = typeof item.sku === 'string' ? item.sku : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const priceCcd = typeof item.priceCcd === 'string' ? item.priceCcd : '';
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(sku)) throw new ToolError('A sku is lowercase letters, digits and hyphens.');
    if (seen.has(sku)) throw new ToolError('Catalog skus must be unique.');
    seen.add(sku);
    if (!name || name.length > 80 || /[\u0000-\u001f]/.test(name)) throw new ToolError('Each item needs a name.');
    if (!/^[1-9]\d{0,5}$/.test(priceCcd)) throw new ToolError('priceCcd is a whole number of CCD, from 1.');
    const row = { sku, name, priceCcd };
    if (item.kind !== undefined) {
      if (typeof item.kind !== 'string' || !/^[a-z][a-z-]{0,23}$/.test(item.kind)) throw new ToolError('kind is a short word, or leave it out.');
      row.kind = item.kind;
    }
    return row;
  });
}

function nameOf(value) {
  if (typeof value !== 'string') throw new ToolError('Send a shop name.');
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 60 || /[\u0000-\u001f]/.test(name)) throw new ToolError('Send a shop name.');
  return name;
}

export function unsignedNext(record) {
  return {
    live: false,
    payments: false,
    line: 'Fund a Concordium testnet account you control, then run this shop with that account as its sponsor. This endpoint does not accept a signing key and does not sign.',
    sponsorFloorCcd: SPONSOR_FLOOR_CCD,
    unsigned: {
      module: 'withheld-shop',
      call: 'createShop',
      args: {
        key: record.key,
        catalog: record.catalog,
        sponsor: { address: 'YOUR_TESTNET_ACCOUNT', signingKey: 'HELD_BY_YOU' },
      },
    },
  };
}

function viewOf(record) {
  const policy = factPolicy({ key: record.key, name: record.name, fact: record.fact });
  return {
    key: record.key,
    name: record.name,
    fact: record.fact,
    asks: policy.fact,
    ask: factAsk(record.fact),
    question: policy.question,
    group: policy.group,
    short: policy.short,
    catalog: record.catalog,
    sponsor: null,
    network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
    currency: 'CCD',
    live: false,
    payments: false,
    line: 'Listed. This deploy holds no sponsor key for it, so it cannot take a payment.',
  };
}

function isRecord(rec) {
  return Boolean(rec && typeof rec.key === 'string' && typeof rec.name === 'string' && FACTS[rec.fact] && Array.isArray(rec.catalog) && !reservedKey(rec.key));
}

export async function listedShopRecord(store, key) {
  if (!store?.get || typeof key !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(key) || reservedKey(key)) return null;
  try {
    const rec = await store.get(`${MCP_SHOP_PREFIX}${key}`);
    return isRecord(rec) && rec.key === key ? rec : null;
  } catch {
    return null;
  }
}

async function storedRecords(store) {
  if (typeof store?.list !== 'function') return [];
  let keys;
  try {
    keys = await store.list(MCP_SHOP_PREFIX);
  } catch {
    return [];
  }
  const out = [];
  for (const storeKey of keys) {
    let rec;
    try {
      rec = await store.get(storeKey);
    } catch {
      continue;
    }
    if (isRecord(rec)) out.push(rec);
  }
  return out;
}

export async function marketShops(ctx) {
  const built = Object.values(ctx.shops ?? {}).map((shop) => shop.info());
  const seen = new Set(built.map((shop) => shop.key));
  const extra = [];
  for (const rec of await storedRecords(ctx.store)) {
    if (seen.has(rec.key)) continue;
    const view = viewOf(rec);
    extra.push({
      key: view.key, name: view.name, asks: view.asks, group: view.group, short: view.short, catalog: view.catalog,
      sponsor: null, network: view.network, currency: view.currency, live: false, payments: false,
    });
    seen.add(rec.key);
  }
  return [...built, ...extra];
}

function shopGuide() {
  return {
    holdsKeys: false,
    summary: 'A shop asks for one fact at checkout. One shop is one fact, a catalog and a sponsor account on Concordium testnet. withheld-shop lives in packages/withheld-shop. It is not on npm. shopHandler mounts its routes on any Node server. The sponsor key co-signs an x402 payment once the owner has proved the fact and every check passes. This endpoint can list a shop on the deploy. It does not hold a sponsor key, an identity seed, or any other secret, and it does not sign.',
    install: 'npm install /path/to/this-repository/packages/withheld-shop',
    createShop: {
      key: '<shop key, one fact>',
      catalog: [
        { sku: 'red-1', name: 'House Red', priceCcd: '12' },
        { sku: 'white-1', name: 'House White', priceCcd: '9' },
      ],
      sponsor: { address: 'SHOP_SPONSOR_ADDRESS', signingKey: 'SHOP_SPONSOR_KEY' },
    },
    sponsorNote: 'You hold the sponsor account and its signing key. Do not send the signing key here. The account needs test CCD for fees. The payment amount comes back to the same account. Under the sponsor floor the shop refuses before anything signs.',
    sponsorFloorCcd: SPONSOR_FLOOR_CCD,
    routes: [
      { method: 'GET', path: '/', does: 'the shop policy, the fact it asks for, its sponsor account' },
      { method: 'GET', path: '/catalog', does: 'the catalog, prices in CCD' },
      { method: 'POST', path: '/checkout', does: '402 with PAYMENT-REQUIRED, a sealed order token (10 minutes) and, while the agent carries no grant, a proof request' },
      { method: 'POST', path: '/grants', does: 'the owner proof, checked at the verifier; a grant token the agent carries (30 days), or 403' },
      { method: 'POST', path: '/pay', does: 'the x402 payment with the order and grant: the checks, then co-sign or refuse' },
      { method: 'GET', path: '/receipts/:txHash', does: 'a receipt, read back from the chain' },
    ],
    flow: [
      'POST /checkout { agentId, items: [{ sku, qty 1-3 }], grant? } answers 402 with order, amountCcd and proof: { needed, request? }.',
      'If proof.needed, the owner answers proof.request once in the wallet (requestVerifiablePresentation(request.challenge, request.credentialStatements)), then POST /grants { agentId, request: request.token, presentation }.',
      'The agent signs the x402 payment with its registered wallet. The memo is agent <id> <shop> <order nonce>. Then POST /pay { order, grant } with the PAYMENT-SIGNATURE header.',
      'The shop answers 200 with the receipt and PAYMENT-RESPONSE, or 402, 403 or 503 with { line, checks }. Nothing was signed or sent on a refusal.',
    ],
    checks: [
      { id: 'payment', line: 'x402 payment signed for this order. Its memo names this agent and this order.' },
      { id: 'challenge', line: 'One-time challenge from this shop. The order was issued by this shop for this agent.' },
      { id: 'proof', line: 'Proof checked at Concordium\'s verifier.' },
      { id: 'binding', line: 'The proof answers this shop\'s proof request for this agent.' },
      { id: 'status', line: 'Agent Registry (CIS-8004) shows the agent Active.' },
      { id: 'payer', line: 'The payer is the wallet the registry holds for the agent.' },
      { id: 'owner', line: 'The proving credential belongs to the registry owner\'s account.' },
      { id: 'consent', line: 'The owner still lends this fact. Registry metadata withheld.consent.<shop>; absent or empty means lent.' },
      { id: 'limit', line: 'withheld.limit, written by the owner, CCD per payment and per day. No limit set means the shop refuses.' },
    ],
    state: 'Orders and grants are HMAC-sealed tokens. Receipts are read back from the chain by transaction hash. The chain nonce rule stops a signed payment from settling twice. The shop itself keeps no database.',
    onThisDeploy: {
      docs: '/docs',
      endpoint: 'POST /mcp',
      protocol: 'JSON-RPC 2.0',
      methods: ['initialize', 'tools/list', 'tools/call'],
      session: 'No session header. The server holds no credentials.',
      create: 'create_shop({ name, fact, catalog }) stores the shop and lists it on /shops and on GET /api/v1. live and payments are false. The result is the unsigned next step above. Run createShop yourself with a funded sponsor account.',
    },
  };
}

function listFacts() {
  return {
    facts: Object.entries(FACTS).map(([key, fact]) => ({
      key, fact: fact.fact, ask: factAsk(key), group: fact.group, short: fact.short,
    })),
  };
}

async function listShops(ctx) {
  const shops = [];
  for (const shop of Object.values(ctx.shops ?? {})) {
    const info = shop.info();
    shops.push({
      ...info,
      fact: shop.policy?.factKey ?? null,
      ask: shop.policy?.factKey ? factAsk(shop.policy.factKey) : null,
      catalog: typeof shop.catalog === 'function' ? shop.catalog() : undefined,
      live: true,
      payments: true,
    });
  }
  const seen = new Set(shops.map((shop) => shop.key));
  for (const rec of await storedRecords(ctx.store)) {
    if (seen.has(rec.key)) continue;
    shops.push({ ...viewOf(rec), next: unsignedNext(rec) });
  }
  return { shops };
}

async function createListedShop(ctx, args) {
  rejectSecrets(args);
  const extra = Object.keys(args ?? {}).filter((key) => !['name', 'fact', 'catalog'].includes(key));
  if (extra.length) throw new ToolError('Send name, fact and catalog only.');
  const name = nameOf(args?.name);
  const fact = args?.fact;
  if (typeof fact !== 'string' || !FACTS[fact]) throw new ToolError('fact must be one key from list_facts.');
  const catalog = catalogOf(args?.catalog);
  const key = shopKeyOf(name);
  if (!key) throw new ToolError('Use a name that can be a shop address.');
  if (reservedKey(key)) throw new ToolError('That name is already a shop on this deploy.');
  const storeKey = `${MCP_SHOP_PREFIX}${key}`;
  const existing = await ctx.store.get(storeKey).catch((err) => {
    throw new ToolError(storeLine(err));
  });
  if (existing) {
    if (!isRecord(existing)) throw new ToolError('That name is already stored and cannot be listed.');
    if (existing.name !== name || existing.fact !== fact || JSON.stringify(existing.catalog) !== JSON.stringify(catalog)) {
      throw new ToolError('A shop with that name is already listed with a different fact or catalog.');
    }
    return createdBody(existing, false);
  }
  if (limited(ctx.ip ?? 'unknown')) throw new ToolError('Too many shops from this address. Try again later.');
  const record = { v: 1, key, name, fact, catalog, createdAt: new Date().toISOString() };
  let wrote;
  try {
    wrote = await ctx.store.put(storeKey, record);
  } catch (err) {
    throw new ToolError(storeLine(err));
  }
  if (!wrote) {
    const again = await ctx.store.get(storeKey);
    if (again && again.name === name && again.fact === fact && JSON.stringify(again.catalog) === JSON.stringify(catalog)) return createdBody(again, false);
    throw new ToolError('A shop with that name is already listed.');
  }
  return createdBody(record, true);
}

function storeLine(err) {
  const message = String(err?.message ?? '');
  if (/no shared store|quota|suspended/i.test(message)) return 'This deploy has no store for a new shop right now.';
  return 'The shop could not be stored. Nothing was signed.';
}

function createdBody(record, created) {
  const shop = viewOf(record);
  return {
    created,
    shop,
    listed: true,
    live: false,
    payments: false,
    market: '/shops',
    status: '/api/v1',
    line: `${shop.name} is listed on /shops. It cannot take a payment: this endpoint holds no sponsor key.`,
    next: unsignedNext(record),
  };
}

const HANDLERS = {
  read_shop_guide: async () => shopGuide(),
  list_facts: async () => listFacts(),
  list_shops: (ctx) => listShops(ctx),
  create_shop: (ctx, args) => createListedShop(ctx, args),
};

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

function toolResult(id, structured, isError = false) {
  return {
    jsonrpc: '2.0',
    id,
    result: {
      content: [{ type: 'text', text: JSON.stringify(structured) }],
      structuredContent: structured,
      isError,
    },
  };
}

export function mcpMessage(ctx, message) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) return { http: 200, body: rpcError(null, -32600, 'Send one JSON-RPC object.') };
  const { jsonrpc, id, method, params } = message;
  const hasId = Object.hasOwn(message, 'id');
  if (jsonrpc !== '2.0' || typeof method !== 'string') return { http: 200, body: rpcError(hasId ? id : null, -32600, 'Invalid request.') };
  if (!hasId) return { http: 202, body: null };
  if (method === 'initialize') {
    const asked = params?.protocolVersion;
    return {
      http: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: PROTOCOLS.has(asked) ? asked : PROTOCOL,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'withheld-shop', version: '0.1.0' },
          instructions: 'Holds no keys. Call tools/list, then tools/call. create_shop lists a shop and returns the unsigned sponsor step. It does not sign.',
        },
      },
    };
  }
  if (method === 'ping') return { http: 200, body: { jsonrpc: '2.0', id, result: {} } };
  if (method === 'tools/list') return { http: 200, body: { jsonrpc: '2.0', id, result: { tools: TOOLS } } };
  if (method !== 'tools/call') return { http: 200, body: rpcError(id, -32601, 'Method not found.') };
  const name = params?.name;
  const args = params?.arguments ?? {};
  const handler = HANDLERS[name];
  if (typeof name !== 'string' || !handler) return { http: 200, body: toolResult(id, { line: 'No such tool.' }, true) };
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { http: 200, body: toolResult(id, { line: 'Send an arguments object.' }, true) };
  }
  return handler(ctx, args).then(
    (structured) => ({ http: 200, body: toolResult(id, structured) }),
    (err) => ({ http: 200, body: toolResult(id, { line: err instanceof ToolError ? err.message : 'The tool failed. Nothing was signed.' }, true) }),
  );
}

function storedPath(pathname) {
  const match = /^\/shops\/([a-z0-9][a-z0-9-]*)(\/[^?]*)?$/.exec(pathname);
  if (!match || reservedKey(match[1])) return null;
  return { key: match[1], rest: (match[2] ?? '').replace(/\/$/, '') };
}

export async function serveStoredShop(ctx, req, res, pathname, allow = () => true) {
  const parsed = storedPath(pathname);
  if (!parsed) return false;
  const rec = await listedShopRecord(ctx.store, parsed.key);
  if (!rec) return false;
  const route = `${req.method} ${parsed.rest.replace(/^\/receipts\/[^/]+$/, '/receipts/:id')}`;
  if (!allow(route, clientIp(req))) {
    sendJson(res, 429, { line: 'Too many requests to this shop. Try again in a few minutes.' });
    return true;
  }
  const view = viewOf(rec);
  if (route === 'GET ') {
    sendJson(res, 200, view);
    return true;
  }
  if (route === 'GET /catalog') {
    sendJson(res, 200, { shop: rec.key, items: rec.catalog });
    return true;
  }
  if (route === 'POST /checkout' || route === 'POST /grants' || route === 'POST /pay') {
    try {
      await readJson(req);
    } catch (err) {
      sendJson(res, err.status ?? 400, { line: err.line ?? 'Send JSON.' });
      return true;
    }
    sendJson(res, 403, {
      line: `${rec.name} is listed and cannot take a payment. This deploy holds no sponsor key for it.`,
      live: false,
      payments: false,
      next: unsignedNext(rec),
    });
    return true;
  }
  if (route === 'GET /receipts/:id') {
    sendJson(res, 404, { line: 'No such receipt. This shop has not taken a payment.' });
    return true;
  }
  sendJson(res, 404, { line: 'No such shop route.' });
  return true;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept',
};

function writeMcp(res, status, body) {
  if (body == null) {
    res.writeHead(status, CORS);
    res.end();
    return;
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS });
  res.end(JSON.stringify(body));
}

export async function mcpEndpoint(ctx, req, res) {
  if (req.method === 'OPTIONS') return writeMcp(res, 204, null);
  if (req.method === 'GET') {
    return writeMcp(res, 200, {
      endpoint: '/mcp', protocol: 'JSON-RPC 2.0', methods: ['initialize', 'tools/list', 'tools/call'], holdsKeys: false,
    });
  }
  if (req.method !== 'POST') return writeMcp(res, 405, rpcError(null, -32600, 'POST a JSON-RPC 2.0 body.'));
  let message;
  try {
    message = await readJson(req);
  } catch {
    return writeMcp(res, 200, rpcError(null, -32700, 'Parse error.'));
  }
  try {
    rejectSecrets(message);
  } catch (err) {
    const id = message && typeof message === 'object' && !Array.isArray(message) ? message.id ?? null : null;
    return writeMcp(res, 200, toolResult(id, { line: err.message }, true));
  }
  const ip = clientIp(req);
  const out = await mcpMessage({ ...ctx, ip }, message);
  return writeMcp(res, out.http, out.body);
}

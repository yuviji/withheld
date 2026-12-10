// JSON record stores for a host that keeps records (the shop itself keeps none). `put(key, value)` is write-once by
// default: it returns false when the key exists (the deploy claims account indexes this way); `{ once: false }`
// overwrites (the deploy's activity and budget records); `{ ttlSeconds }` lets a record expire where the store can
// (Redis; elsewhere it is kept). Reads skip caches, so a read after a write sees it.
// Adapters: files (development, one server), Upstash Redis over REST (production, when connected), Vercel Blob
// (production without Redis) and memory (tests). Redis also has atomic counters (`count`), which the host uses for its
// budgets and rate caps; the others don't, and the host falls back to records.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const safe = (key) => {
  if (!/^[a-z0-9][a-z0-9._/-]*$/i.test(key) || key.includes('..')) throw new TypeError(`bad store key ${key}`);
  return key;
};

export function fileStore(dir = path.join(os.tmpdir(), 'withheld-store')) {
  const file = (key) => path.join(dir, `${safe(key)}.json`);
  return {
    kind: 'files',
    async put(key, value, { once = true } = {}) {
      fs.mkdirSync(path.dirname(file(key)), { recursive: true });
      try {
        fs.writeFileSync(file(key), JSON.stringify(value), { flag: once ? 'wx' : 'w' });
        return true;
      } catch (err) {
        if (err.code === 'EEXIST') return false;
        throw err;
      }
    },
    async get(key) {
      try {
        return JSON.parse(fs.readFileSync(file(key), 'utf8'));
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
    // Keys under `prefix`, sorted.
    async del(key) {
      try {
        fs.unlinkSync(file(key));
        return true;
      } catch (err) {
        if (err.code === 'ENOENT') return false;
        throw err;
      }
    },
    async list(prefix) {
      const root = path.join(dir, safe(prefix));
      const base = fs.existsSync(root) && fs.statSync(root).isDirectory() ? root : path.dirname(root);
      if (!fs.existsSync(base)) return [];
      return fs.readdirSync(base, { recursive: true })
        .map((f) => path.relative(dir, path.join(base, f)))
        .filter((k) => k.endsWith('.json') && k.startsWith(prefix))
        .map((k) => k.slice(0, -5).split(path.sep).join('/'))
        .sort();
    },
  };
}

// Vercel Blob (`@vercel/blob`). Private access by default (BLOB_ACCESS=public for a public store), and reads skip the
// CDN cache, so a record is readable as soon as its put returned.
export async function vercelBlobStore({ token = process.env.BLOB_READ_WRITE_TOKEN, access = process.env.BLOB_ACCESS ?? 'private', prefix = 'withheld/', blob } = {}) {
  const sdk = blob ?? (await import('@vercel/blob'));
  const name = (key) => `${prefix}${safe(key)}.json`;
  return {
    kind: 'vercel-blob',
    async put(key, value, { once = true } = {}) {
      try {
        await sdk.put(name(key), JSON.stringify(value), { access, addRandomSuffix: false, allowOverwrite: !once, contentType: 'application/json', token });
        return true;
      } catch (err) {
        if (once && /already exists/i.test(String(err.message))) return false;
        throw err;
      }
    },
    async get(key) {
      const got = await sdk.get(name(key), { access, useCache: false, token });
      if (!got) return null;
      return JSON.parse(await new Response(got.stream).text());
    },
    async del(key) {
      if (typeof sdk.del !== 'function') throw new StoreUnavailable('blob delete is unavailable');
      const pathname = name(key);
      let url = pathname;
      if (typeof sdk.head === 'function') {
        const meta = await sdk.head(pathname, { token }).catch(() => null);
        if (!meta?.url) return false;
        url = meta.url;
      }
      await sdk.del(url, { token });
      return true;
    },
    async list(keyPrefix) {
      const keys = [];
      let cursor;
      do {
        const page = await sdk.list({ prefix: `${prefix}${safe(keyPrefix)}`, cursor, limit: 1000, token });
        keys.push(...page.blobs.map((b) => b.pathname.slice(prefix.length, -5)));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return keys.sort();
    },
  };
}

export class StoreUnavailable extends Error {}

// Upstash Redis over its REST API (KV_REST_API_URL / KV_REST_API_TOKEN, set by the Vercel Marketplace integration).
// Every request is one pipeline, and each pipeline also adds its own size to `<prefix>commands:<YYYY-MM>`, so the
// month's command count (the free plan includes 500,000) is known across every server at the cost of one command per
// request. Past `commandCap` the store refuses (an error whose message says "quota": the host answers 503).
export const REDIS_COMMAND_CAP = 450_000;
export function upstashStore({ url, token, prefix = 'withheld:', commandCap = REDIS_COMMAND_CAP, fetchImpl = fetch, timeoutMs = 5000, now = Date.now } = {}) {
  if (!url || !token) throw new TypeError('upstashStore needs the REST URL and token');
  const base = url.replace(/\/$/, '');
  let commands = 0; // the month's count as of this instance's last request
  let countedMonth = null;
  const k = (key) => `${prefix}${safe(key)}`;
  async function pipeline(cmds) {
    const month = new Date(now()).toISOString().slice(0, 7);
    if (countedMonth === month && commands >= commandCap) throw new StoreUnavailable('Redis command quota for this month used');
    const res = await fetchImpl(`${base}/pipeline`, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify([...cmds, ['INCRBY', `${prefix}commands:${month}`, cmds.length + 1]]), signal: AbortSignal.timeout(timeoutMs),
    });
    const out = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(out)) throw new StoreUnavailable(`redis answered ${res.status}${/limit|quota/i.test(JSON.stringify(out)) ? ' (quota)' : ''}`);
    const counted = out.at(-1)?.result;
    if (Number.isInteger(counted)) {
      commands = counted;
      countedMonth = month;
    }
    const failed = out.slice(0, -1).find((r) => r?.error);
    if (failed) throw new StoreUnavailable(`redis: ${String(failed.error).slice(0, 80)}`);
    return out.slice(0, -1).map((r) => r.result);
  }
  return {
    kind: 'upstash-redis',
    async put(key, value, { once = true, ttlSeconds } = {}) {
      const cmd = ['SET', k(key), JSON.stringify(value)];
      if (once) cmd.push('NX');
      if (ttlSeconds) cmd.push('EX', Math.ceil(ttlSeconds));
      const [result] = await pipeline([cmd]);
      return result === 'OK';
    },
    async get(key) {
      const [result] = await pipeline([['GET', k(key)]]);
      return result == null ? null : JSON.parse(result);
    },
    async list(keyPrefix) {
      const keys = [];
      let cursor = '0';
      do {
        const [[next, page]] = await pipeline([['SCAN', cursor, 'MATCH', `${k(keyPrefix)}*`, 'COUNT', 1000]]);
        keys.push(...page.map((key) => key.slice(prefix.length)));
        cursor = String(next);
      } while (cursor !== '0');
      return keys.sort();
    },
    // Atomic counters, one request: [[key, by, ttlSeconds]] -> the new values. The expiry is set on every add.
    async count(adds) {
      const results = await pipeline(adds.flatMap(([key, by, ttl]) => [['INCRBY', k(key), by], ['EXPIRE', k(key), Math.ceil(ttl)]]));
      return adds.map((_, i) => Number(results[i * 2]));
    },
    // Current values of counters (null when absent), one request.
    async counters(keys) {
      const [values] = await pipeline([['MGET', ...keys.map(k)]]);
      return values.map((v) => (v == null ? null : Number(v)));
    },
    async del(key) {
      const [n] = await pipeline([['DEL', k(key)]]);
      return Number(n) > 0;
    },
    // The month's command count: as of the last request, or read fresh (one request).
    commands: async ({ fresh = false } = {}) => {
      if (fresh) await pipeline([]);
      return { month: countedMonth, count: commands, cap: commandCap };
    },
  };
}

// A store that refuses every operation: on Vercel without a Blob store, so a per-instance temp directory never
// silently stands in for shared state.
export const unavailableStore = (missing) => {
  const refuse = async () => { throw new StoreUnavailable(`no shared store (${missing})`); };
  return { kind: 'unavailable', missing, put: refuse, get: refuse, list: refuse, del: refuse };
};

// The store for this environment: Upstash Redis when KV_REST_API_URL and KV_REST_API_TOKEN are set (or the
// UPSTASH_REDIS_REST_* pair); else Vercel Blob when BLOB_READ_WRITE_TOKEN is set; on Vercel without either, none;
// files elsewhere (local development).
export const redisEnv = (env = process.env) => {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
};
export const storeFromEnv = async (env = process.env) => {
  const redis = redisEnv(env);
  if (redis) return upstashStore({ ...redis, commandCap: Number(env.WITHHELD_REDIS_COMMANDS_PER_MONTH ?? REDIS_COMMAND_CAP) });
  if (env.BLOB_READ_WRITE_TOKEN) return vercelBlobStore({ token: env.BLOB_READ_WRITE_TOKEN, access: env.BLOB_ACCESS ?? 'private' });
  if (env.VERCEL) return unavailableStore('BLOB_READ_WRITE_TOKEN');
  return fileStore(env.WITHHELD_STORE_DIR || undefined);
};

export function memoryStore() {
  const map = new Map();
  return {
    kind: 'memory',
    async put(key, value, { once = true } = {}) {
      safe(key);
      if (once && map.has(key)) return false;
      map.set(key, JSON.parse(JSON.stringify(value)));
      return true;
    },
    async get(key) {
      return map.has(key) ? JSON.parse(JSON.stringify(map.get(key))) : null;
    },
    async list(prefix) {
      return [...map.keys()].filter((k) => k.startsWith(prefix)).sort();
    },
    async del(key) {
      safe(key);
      return map.delete(key);
    },
  };
}

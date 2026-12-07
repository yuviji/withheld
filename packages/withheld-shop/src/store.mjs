// JSON record stores for a host that keeps records (the shop itself keeps none). `put(key, value)` is write-once by
// default: it returns false when the key exists (the deploy claims account indexes this way); `{ once: false }`
// overwrites (the deploy's activity and budget records). Reads skip caches, so a read after a write sees it.
// Adapters: files (development, one server), Vercel Blob (production) and memory (tests).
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

// A store that refuses every operation: on Vercel without a Blob store, so a per-instance temp directory never
// silently stands in for shared state.
export const unavailableStore = (missing) => {
  const refuse = async () => { throw new StoreUnavailable(`no shared store (${missing})`); };
  return { kind: 'unavailable', missing, put: refuse, get: refuse, list: refuse };
};

// The store for this environment: Vercel Blob when BLOB_READ_WRITE_TOKEN is set; on Vercel without it, none; files
// elsewhere (local development).
export const storeFromEnv = async (env = process.env) => {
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
  };
}

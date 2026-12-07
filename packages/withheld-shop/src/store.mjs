// The shop's store: write-once JSON records. `put(key, value, { once })` with once:true fails (returns false) when the
// key exists, which is how an order is used exactly once. Records are never overwritten, so a cached read is never stale.
// Two adapters: files (development, one server) and Vercel Blob (production; pass `vercelBlobStore(await import('@vercel/blob'))`).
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

// Vercel Blob. Records are public-read by URL, so a key must never hold a secret (sessions are keyed by a hash).
export function vercelBlobStore(blob, { token = process.env.BLOB_READ_WRITE_TOKEN, prefix = 'withheld/' } = {}) {
  const name = (key) => `${prefix}${safe(key)}.json`;
  return {
    kind: 'vercel-blob',
    async put(key, value, { once = true } = {}) {
      try {
        await blob.put(name(key), JSON.stringify(value), {
          access: 'public', addRandomSuffix: false, allowOverwrite: !once, contentType: 'application/json', token,
        });
        return true;
      } catch (err) {
        if (once && /already exists/i.test(String(err.message))) return false;
        throw err;
      }
    },
    async get(key) {
      let meta;
      try {
        meta = await blob.head(name(key), { token });
      } catch (err) {
        if (/not found/i.test(String(err.message)) || err.name === 'BlobNotFoundError') return null;
        throw err;
      }
      const res = await fetch(meta.url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`blob ${key} -> ${res.status}`);
      return res.json();
    },
    async list(keyPrefix) {
      const keys = [];
      let cursor;
      do {
        const page = await blob.list({ prefix: `${prefix}${safe(keyPrefix)}`, cursor, limit: 1000, token });
        keys.push(...page.blobs.map((b) => b.pathname.slice(prefix.length, -5)));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return keys.sort();
    },
  };
}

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

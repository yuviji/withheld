// One run at a time, and a rate limit. With a Redis REST store (Vercel KV / Upstash: KV_REST_API_URL and
// KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN) the lock holds across every function
// instance. Without one it is per instance only; a second instance's run would then collide on the agent wallet's
// nonce, and the chain refuses the second payment (reported as busy).
import { randomBytes } from 'node:crypto';

export const LOCK_TTL_MS = 240_000; // longer than any run (finalization waits up to 180 s), so a crashed run frees it
export const LIMITS = {
  perIp: { max: 6, windowS: 600 }, // runs per IP per 10 minutes
  global: { max: 40, windowS: 3600 }, // runs per hour, all judges together (each accepted run spends test CCD)
};
const LOCK_KEY = 'same-hands:judge:lock';

export function redisFrom(env = process.env) {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

function redisLock({ url, token }, fetchImpl) {
  const cmd = async (...args) => {
    const res = await fetchImpl(url, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(args), signal: AbortSignal.timeout(5000),
    });
    const body = await res.json();
    if (!res.ok || body.error) throw new Error(`lock store: ${body.error ?? res.status}`);
    return body.result;
  };
  const count = async (key, windowS) => {
    const n = await cmd('INCR', key);
    if (n === 1) await cmd('EXPIRE', key, windowS);
    return n;
  };
  return {
    kind: 'redis',
    async acquire() {
      const id = randomBytes(8).toString('hex');
      return (await cmd('SET', LOCK_KEY, id, 'NX', 'PX', LOCK_TTL_MS)) === 'OK' ? id : null;
    },
    release: (id) => cmd('EVAL', "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", 1, LOCK_KEY, id),
    busy: async () => (await cmd('GET', LOCK_KEY)) !== null,
    async allow(ip, now = Date.now()) {
      const ipWindow = Math.floor(now / 1000 / LIMITS.perIp.windowS);
      const globalWindow = Math.floor(now / 1000 / LIMITS.global.windowS);
      const [mine, all] = await Promise.all([
        count(`same-hands:judge:ip:${ip}:${ipWindow}`, LIMITS.perIp.windowS),
        count(`same-hands:judge:all:${globalWindow}`, LIMITS.global.windowS),
      ]);
      return mine <= LIMITS.perIp.max && all <= LIMITS.global.max;
    },
  };
}

export function memoryLock() {
  let holder = null;
  let heldAt = 0;
  const counts = new Map();
  const count = (key) => {
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n;
  };
  return {
    kind: 'memory',
    async acquire(now = Date.now()) {
      if (holder && now - heldAt < LOCK_TTL_MS) return null;
      holder = randomBytes(8).toString('hex');
      heldAt = now;
      return holder;
    },
    async release(id) {
      if (holder === id) holder = null;
    },
    busy: async (now = Date.now()) => Boolean(holder && now - heldAt < LOCK_TTL_MS),
    async allow(ip, now = Date.now()) {
      const ipWindow = Math.floor(now / 1000 / LIMITS.perIp.windowS);
      const globalWindow = Math.floor(now / 1000 / LIMITS.global.windowS);
      if (counts.size > 10_000) counts.clear();
      return count(`ip:${ip}:${ipWindow}`) <= LIMITS.perIp.max && count(`all:${globalWindow}`) <= LIMITS.global.max;
    },
  };
}

export const lockFrom = (env = process.env, fetchImpl = fetch) => {
  const redis = redisFrom(env);
  return redis ? redisLock(redis, fetchImpl) : memoryLock();
};

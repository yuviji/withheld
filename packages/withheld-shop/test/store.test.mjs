// The Upstash Redis REST store, against an in-memory stand-in for its pipeline API (fake-upstash.mjs). No network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { storeFromEnv, upstashStore } from '../index.mjs';
import { fakeUpstash } from './fake-upstash.mjs';

test('upstash store: write-once claims (SET NX), overwrites, expiry, reads, lists', async () => {
  const fake = fakeUpstash();
  const store = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl });
  assert.equal(store.kind, 'upstash-redis');
  assert.equal(await store.put('accounts/demo/0005', { index: 5 }), true);
  assert.equal(await store.put('accounts/demo/0005', { index: 5, again: true }), false);
  assert.deepEqual(await store.get('accounts/demo/0005'), { index: 5 });
  assert.equal(await store.put('activity/7', { items: [1] }, { once: false }), true);
  assert.equal(await store.put('activity/7', { items: [2] }, { once: false }), true);
  assert.deepEqual(await store.get('activity/7'), { items: [2] });
  await store.put('logout/abc', { at: 'x' }, { ttlSeconds: 90000 });
  assert.equal(fake.stats.ttl.get('withheld:logout/abc'), 90000);
  assert.equal(await store.get('nothing'), null);
  assert.deepEqual(await store.list('accounts/'), ['accounts/demo/0005']);
  await assert.rejects(store.put('bad key!', {}), /bad store key/);
});

test('upstash store: atomic counters, and every request counts its own commands toward the month', async () => {
  const fake = fakeUpstash();
  const t = Date.parse('2026-12-07T10:00:00Z');
  const store = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl, now: () => t });
  assert.deepEqual(await store.count([['budget/day/2026-12-07', 5, 3600], ['rate/run/all/1', 1, 600]]), [5, 1]);
  assert.deepEqual(await store.count([['budget/day/2026-12-07', 5, 3600]]), [10]);
  assert.deepEqual(await store.counters(['budget/day/2026-12-07', 'absent']), [10, null]);
  // 4 + 2 + 1 commands, each request +1 for its own count.
  assert.equal(Number(fake.data.get('withheld:commands:2026-12')), fake.stats.commands);
  assert.equal(fake.stats.commands, 10);
  assert.deepEqual(await store.commands(), { month: '2026-12', count: 10, cap: 450000 });
});

test('upstash store: past the monthly command cap it refuses without calling Redis; errors are StoreUnavailable', async () => {
  const fake = fakeUpstash();
  const store = upstashStore({ url: fake.url, token: fake.token, fetchImpl: fake.fetchImpl, commandCap: 4 });
  await store.get('a'); // 2 commands
  await store.get('a'); // 4
  const calls = fake.stats.calls;
  await assert.rejects(store.get('a'), /command quota/);
  assert.equal(fake.stats.calls, calls);
  const wrong = upstashStore({ url: fake.url, token: 'wrong', fetchImpl: fake.fetchImpl });
  await assert.rejects(wrong.get('a'), /redis answered 401/);
});

test('storeFromEnv: Redis when KV_REST_API_* is set (before Blob), Blob otherwise', async () => {
  assert.equal((await storeFromEnv({ KV_REST_API_URL: 'https://x.upstash.io', KV_REST_API_TOKEN: 't', BLOB_READ_WRITE_TOKEN: 'b' })).kind, 'upstash-redis');
  assert.equal((await storeFromEnv({ UPSTASH_REDIS_REST_URL: 'https://x.upstash.io', UPSTASH_REDIS_REST_TOKEN: 't' })).kind, 'upstash-redis');
  assert.equal((await storeFromEnv({ KV_REST_API_URL: 'https://x.upstash.io', VERCEL: '1' })).kind, 'unavailable');
});

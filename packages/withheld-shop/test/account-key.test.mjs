// An account's public key from its on-chain credential: the one key every hand is drawn from.
import assert from 'node:assert/strict';
import test from 'node:test';
import { accountKeyReader, keyOfAccount } from '../src/account-key.mjs';

const KEY = '0f'.repeat(32);
const info = (keys, threshold = 1) => ({ accountCredentials: { 0: { value: { contents: { credentialPublicKeys: { threshold, keys } } } } } });

test('keyOfAccount: the single Ed25519 key of an account with one credential key, else null', () => {
  assert.equal(keyOfAccount(info({ 0: { schemeId: 'Ed25519', verifyKey: KEY } })), KEY);
  assert.equal(keyOfAccount(info({ 0: { verifyKey: KEY }, 1: { verifyKey: KEY } }, 2)), null, 'a multi-key account has no one hand');
  assert.equal(keyOfAccount(info({ 0: { verifyKey: 'not a key' } })), null);
  assert.equal(keyOfAccount({}), null);
  assert.equal(keyOfAccount(undefined), null);
});

test('accountKeyReader: reads once and keeps the key; a failed read isn’t kept; concurrent asks share one read', async () => {
  const reads = [];
  let fail = true;
  const read = accountKeyReader({
    info: async (address) => {
      reads.push(address);
      if (fail) throw new Error('node down');
      return info({ 0: { verifyKey: KEY } });
    },
  });
  const wallet = 'W'.repeat(50);
  await assert.rejects(read(wallet), /node down/);
  fail = false;
  const [a, b] = await Promise.all([read(wallet), read(wallet)]);
  assert.deepEqual([a, b], [KEY, KEY]);
  assert.equal(await read(wallet), KEY);
  assert.equal(reads.length, 2, 'one failed read, one good read');
  assert.equal(await read('short'), null, 'not an address: no read');
  assert.equal(reads.length, 2);
});

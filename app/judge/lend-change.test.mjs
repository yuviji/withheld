// The owner page animates a change only when this session saw the value before and reads a different one now.
import assert from 'node:assert/strict';
import test from 'node:test';
import { justRevoked, lendChange } from './public/withheld/lend-change.mjs';

test('a first load never animates, whatever the value', () => {
  assert.equal(lendChange(undefined, true), null);
  assert.equal(lendChange(undefined, false), null);
});

test('a flip seen in this session animates: lent to stopped, stopped to lent', () => {
  assert.equal(lendChange(true, false), 'stopped');
  assert.equal(lendChange(false, true), 'lent');
});

test('a repeat read of the same value, or an unreadable one, never animates', () => {
  assert.equal(lendChange(true, true), null);
  assert.equal(lendChange(false, false), null);
  assert.equal(lendChange(true, null), null);
  assert.equal(lendChange(null, false), null);
});

test('revoked animates only when the agent was seen not revoked in this session', () => {
  assert.equal(justRevoked(undefined, true), false);
  assert.equal(justRevoked(true, true), false);
  assert.equal(justRevoked(false, false), false);
  assert.equal(justRevoked(false, true), true);
});

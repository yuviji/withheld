// Moment 2: which attribute of the identity a shop's question opens, and that every other one stays withheld.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ATTRIBUTES, attributeFor, factRows } from './public/withheld/fact-card.mjs';

test('21 or older opens Birth date; EU/EEA resident opens Country of residence', () => {
  assert.equal(attributeFor('21 or older'), 'Birth date');
  assert.equal(attributeFor('EU/EEA resident'), 'Country of residence');
});

test('an unknown or missing fact opens nothing', () => {
  assert.equal(attributeFor('has a pulse'), null);
  assert.equal(attributeFor(undefined), null);
  assert.equal(attributeFor(''), null);
  assert.ok(factRows('has a pulse').every((r) => !r.fact));
});

test('the card always lists the five attributes; only the asked one shows the fact, the rest keep their bar widths', () => {
  const rows = factRows('21 or older');
  assert.deepEqual(rows.map((r) => r.name), ['Name', 'Birth date', 'Nationality', 'Country of residence', 'ID document number']);
  assert.deepEqual(rows.filter((r) => r.fact), [{ name: 'Birth date', fact: '21 or older' }]);
  assert.deepEqual(rows.filter((r) => r.width).map((r) => r.width), ATTRIBUTES.filter(([n]) => n !== 'Birth date').map(([, w]) => w));
});

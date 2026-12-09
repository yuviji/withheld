// The plain line each fact asks. No network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACTS, factAsk, factPolicy } from '../index.mjs';

const LINES = {
  age18: 'are you 18 or older?',
  age21: 'are you 21 or older?',
  age25: 'are you 25 or older?',
  age65: 'are you 65 or older?',
  under26: 'are you under 26?',
  eea: 'do you live in the EU/EEA?',
  uk: 'do you live in the UK?',
  us: 'do you live in the US?',
  euCitizen: 'are you an EU citizen?',
  licence: 'do you hold a driving licence?',
  passport180: 'do you hold a passport that is still valid for at least 180 days?',
  expiresSoon: 'does your document expire within the next six months?',
  issuedRecently: 'was your document issued within the last two years?',
  issuedBy: 'was your document issued by Finland or Berlin?',
  immigration: 'do you hold an immigration card?',
  mitid: 'were you identified with Danish MitID?',
  birthday: 'were you born on 14 March?',
  leap: 'were you born on 29 February?',
  era: 'were you born before 31 October 2008?',
  legalDk: 'is the company registered in Denmark?',
};

test('factAsk: every fact this package can ask has one plain line, and the shop question uses it', () => {
  assert.deepEqual(Object.keys(LINES).sort(), Object.keys(FACTS).sort());
  for (const [key, line] of Object.entries(LINES)) {
    assert.equal(factAsk(key), line);
    assert.equal(factPolicy({ key: 'sample', name: 'Sample', fact: key }).question, `Sample asks: ${line}`);
  }
  assert.throws(() => factAsk('broker'), /unknown fact/);
});

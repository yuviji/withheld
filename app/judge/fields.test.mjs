// New identity facts: the product statement builder accepts them, and a prover that was not given the attribute
// refuses before it talks to the network. No chain calls.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACTS } from '../../packages/withheld-shop/index.mjs';
import { signer } from '../../packages/withheld-shop/src/tokens.mjs';
import { statementOf, web3Statements } from '../../packages/withheld-shop/src/zk.mjs';
import { PROOF_ATTRIBUTES as judgeAttributes } from './lib/config.mjs';
import { proveFor } from './lib/proof.mjs';
import { createRequest } from './lib/product/requests.mjs';
import { demoProve, PROOF_ATTRIBUTES as ownerAttributes } from './lib/product/owners.mjs';

const at = '2026-12-09T12:00:00.000Z';
const CLOSED = ['sex', 'idDocNo', 'nationalIdNo', 'taxIdNo', 'firstName', 'lastName', 'legalName', 'businessNumber', 'lei', 'registrationAuth'];

test('field facts: both provers open the shop tags and leave document numbers, names and sex closed', () => {
  const opened = ['dob', 'countryOfResidence', 'idDocType', 'idDocIssuer', 'idDocIssuedAt', 'idDocExpiresAt', 'legalCountry'];
  assert.deepEqual(judgeAttributes, opened);
  for (const tag of opened) assert.ok(ownerAttributes.includes(tag), tag);
  assert.ok(ownerAttributes.includes('nationality'));
  for (const tag of CLOSED) {
    assert.equal(judgeAttributes.includes(tag), false, tag);
    assert.equal(ownerAttributes.includes(tag), false, tag);
  }
});

test('field facts: the product builder accepts every new statement, including MitID and a date set that fits a token', () => {
  for (const fact of ['licence', 'passport180', 'expiresSoon', 'issuedRecently', 'issuedBy', 'immigration', 'mitid', 'birthday', 'leap', 'era', 'legalDk']) {
    const built = web3Statements((b) => FACTS[fact].statement(b, at));
    assert.ok(built[0].statement.length >= 1, fact);
  }
  const mitid = web3Statements((b) => FACTS.mitid.statement(b, at))[0].statement[0];
  assert.deepEqual(mitid.set, ['DK:MITID']);
  const tokens = signer('k'.repeat(64));
  for (const fact of ['birthday', 'leap']) {
    const statement = statementOf((b) => FACTS[fact].statement(b, at));
    const shopToken = tokens.seal('proof', { shop: fact, agentId: '1', nonce: 'ab'.repeat(16), issuedAt: at, statement });
    const request = createRequest({
      tokens, shops: { [fact]: { policy: { name: 'Club', fact: FACTS[fact].fact, question: 'Club asks: is it so?' } } },
    }, {
      agentId: 1, owner: '3'.repeat(50), shopKey: fact,
      shopRequest: { challenge: 'c'.repeat(64), token: shopToken, credentialStatements: web3Statements((b) => FACTS[fact].statement(b, at)) },
      instruction: 'buy 1 of Club card',
    });
    assert.ok(request.token.length < 8192, `${fact} request ${request.token.length}`);
    assert.ok(tokens.open('request', request.token), fact);
    assert.ok(tokens.open('proof', shopToken), fact);
  }
});

test('field facts: a missing attribute is a refusal before any network call', async () => {
  await assert.rejects(
    () => proveFor(
      { credId: 'ab'.repeat(48), issuer: 0, values: { dob: '19900101' }, randomness: { dob: '11'.repeat(32) } },
      { hex: 'aa'.repeat(32) },
      (b) => b.addMembership('idDocType', ['3']),
    ),
    /missing attribute idDocType/,
  );
  const owner = {
    credId: 'ab'.repeat(48),
    credIndex: 1,
    identityRef: {
      idObject: { attributeList: { chosenAttributes: { dob: '19900101', countryOfResidence: 'DE' } } },
      wallet: { getAttributeCommitmentRandomness: () => Buffer.from('11'.repeat(32), 'hex') },
    },
  };
  const request = { challenge: 'cc'.repeat(32), credentialStatements: [{ statement: [{ attributeTag: 'legalCountry' }, { attributeTag: 'dob' }] }] };
  await assert.rejects(() => demoProve(owner, request), /missing attribute legalCountry/);
});

// Verify & Access anchors. No network: the service and the chain confirm are injected.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { test } from 'node:test';
import {
  auditLinks, checkPayment, createShop, createVerificationRequest, readAuditAnchor, shopHandler, verifyAudit,
} from '../index.mjs';
import { signer } from '../src/tokens.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('../../../app/cosigner/fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const AT = Date.parse(recorded.recordedAt);
const wine = recorded.cases['wine-owner'];
const statement = wine.challenge.statement;
const REQUEST_REF = 'a'.repeat(64);
const RECORD = 'b'.repeat(64);
// Public registered-data from the spike's testnet anchors. CCDVAA is a verification record; CCDVRA is only the request.
const CCDVAA = 'a3646861736858209883c0410b3811a14b3d48b4cbda1b37471979e6182ece02e041ed41f15aee636474797065664343445641416776657273696f6e01';
const CCDVRA = 'a364686173685820c5e5b612cdb72ef0fb1ce091ce090a9086e507d82cca93a1d42d7951627b8b5d6474797065664343445652416776657273696f6e01';

const requestFor = (statements, ref = REQUEST_REF) => ({
  type: 'ConcordiumVerificationRequestV1',
  context: {
    type: 'ConcordiumUnfilledContextInformationV1',
    given: [
      { label: 'Nonce', context: 'cd'.repeat(32) },
      { label: 'ConnectionID', context: 'conn-1' },
      { label: 'ResourceID', context: '/shops/wine' },
      { label: 'ContextString', context: '21 or older' },
    ],
    requested: ['BlockHash'],
  },
  subjectClaims: [{ type: 'identity', statements, issuers: ['did:ccd:testnet:idp:0'], source: ['accountCredential'] }],
  transactionRef: ref,
});
const presentation = { type: ['VerifiablePresentation', 'ConcordiumVerifiablePresentationV1'] };

function shopFor(auditVerify) {
  return createShop({
    key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
    sponsor: { address: 'S'.repeat(50), signingKey: '11'.repeat(32) },
    verify: async (p) => recorded.cases[p].answer,
    read: async (tool) => recorded.registry[tool],
    lookup: { holderOf: async (c) => recorded.holders[c] },
    now: () => AT + 60_000,
    auditVerify,
  });
}

const sealed = signer(createHash('sha256').update(`withheld-shop:wine:${'11'.repeat(32)}`).digest('hex'))
  .seal('proof', { shop: 'wine', agentId: String(AGENT), nonce: wine.challenge.nonce, issuedAt: recorded.recordedAt, statement });

test('create sends the shop statement and issuer 0, and keeps a request that echoes them', async () => {
  const seen = [];
  const created = requestFor(statement);
  const fetchImpl = async (url, init) => {
    seen.push({ url, body: JSON.parse(init.body) });
    return { status: 200, text: async () => JSON.stringify(created) };
  };
  const out = await createVerificationRequest({
    connectionId: 'req-1', resourceId: '/shops/wine', contextString: '21 or older', statement, publicInfo: { shop: 'wine', owner: 'hidden' },
  }, { fetchImpl });
  assert.equal(out.transactionRef, REQUEST_REF);
  assert.equal(seen[0].url, 'https://credential-verification-service.testnet.concordium.com/verifiable-presentations/create-verification-request');
  assert.deepEqual(seen[0].body.publicInfo, { shop: 'wine' });
  assert.deepEqual(seen[0].body.requestedClaims, [{
    type: 'identity', source: ['accountCredential'], issuers: ['did:ccd:testnet:idp:0'], statements: statement,
  }]);
  const refused = await createVerificationRequest({
    connectionId: 'req-1', resourceId: '/shops/wine', contextString: '21 or older', statement,
  }, { fetchImpl: async () => ({ status: 400, text: async () => '{"error":"no"}' }) }).catch((e) => e);
  assert.equal(refused.message, 'verification request 400');
  const other = requestFor([{ type: 'AttributeInRange', attributeTag: 'dob', lower: '18000101', upper: '19900101' }]);
  const mismatch = await createVerificationRequest({
    connectionId: 'req-1', resourceId: '/shops/wine', contextString: '21 or older', statement,
  }, { fetchImpl: async () => ({ status: 200, text: async () => JSON.stringify(other) }) }).catch((e) => e);
  assert.equal(mismatch.message, 'verification request statement');
});

test('a finalized CCDVAA is the anchor; a CCDVRA is not', async () => {
  const wait = (hex) => async () => ({ status: 'finalized', outcome: 'success', registeredData: hex });
  assert.equal(await readAuditAnchor(RECORD, { wait: wait(CCDVAA) }), RECORD);
  assert.equal(await readAuditAnchor(RECORD, { wait: wait(CCDVRA) }), null);
  assert.equal(await readAuditAnchor(RECORD, { wait: async () => ({ status: 'received', outcome: null, registeredData: CCDVAA }) }), null);
  assert.equal(await readAuditAnchor('not-a-hash', { wait: wait(CCDVAA) }), null);
});

test('verify keeps explorer hashes only from a verified anchor of this statement', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, body });
    return {
      status: 200,
      text: async () => JSON.stringify({
        result: 'verified',
        anchorTransactionHash: RECORD,
        verificationAuditRecord: {
          type: 'ConcordiumVerificationAuditRecord', version: 1, id: body.auditRecordId,
          request: body.verificationRequest, presentation: body.presentation,
        },
      }),
    };
  };
  const ok = await verifyAudit({
    verificationRequest: requestFor(statement), presentation, statement, auditRecordId: 'wine-1799-aaaaaaaaaaaa',
  }, { fetchImpl, confirm: async (hash) => hash });
  assert.deepEqual(ok, { id: 'wine-1799-aaaaaaaaaaaa', request: REQUEST_REF, record: RECORD });
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['auditRecordId', 'presentation', 'verificationRequest']);
  assert.equal(calls[0].url.endsWith('/verifiable-presentations/verify'), true);
  calls.length = 0;
  const other = requestFor([{ type: 'AttributeInRange', attributeTag: 'dob', lower: '18000101', upper: '19900101' }]);
  assert.equal(await verifyAudit({ verificationRequest: other, presentation, statement }, { fetchImpl, confirm: async (h) => h }), null);
  assert.equal(calls.length, 0, 'a different statement is not sent');
  const unverified = await verifyAudit({
    verificationRequest: requestFor(statement), presentation, statement,
  }, {
    fetchImpl: async () => ({ status: 200, text: async () => JSON.stringify({ result: 'not-verified', anchorTransactionHash: RECORD }) }),
    confirm: async (h) => h,
  });
  assert.equal(unverified, null);
  const unanchored = await verifyAudit({
    verificationRequest: requestFor(statement), presentation, statement,
  }, { fetchImpl, confirm: async () => null });
  assert.equal(unanchored, null);
});

test('the grant records an anchor only after the v0 checks pass, and a later payment still passes those checks', async () => {
  let calls = 0;
  const auditVerify = async () => {
    calls += 1;
    return { id: 'wine-1799-aaaaaaaaaaaa', request: REQUEST_REF, record: RECORD, presentation: { secret: true } };
  };
  const shop = shopFor(auditVerify);
  const young = await shop.grant({
    agentId: String(AGENT), request: sealed, presentation: 'wine-owner2',
    audit: { verificationRequest: requestFor(statement), presentation },
  });
  assert.equal(young.ok, false);
  assert.equal(young.grant, undefined);
  assert.equal(calls, 0, 'a refused proof does not ask for an anchor');
  const ok = await shop.grant({
    agentId: String(AGENT), request: sealed, presentation: 'wine-owner',
    audit: { verificationRequest: requestFor(statement), presentation, auditRecordId: 'wine-1799-aaaaaaaaaaaa' },
  });
  assert.equal(ok.ok, true);
  assert.equal(calls, 1);
  assert.deepEqual(ok.grant.audit, { id: 'wine-1799-aaaaaaaaaaaa', request: REQUEST_REF, record: RECORD });
  const opened = shop.grantOf(String(AGENT), ok.grant.token);
  assert.equal(opened.presentation, 'wine-owner');
  assert.equal(opened.audit.presentation, undefined);
  assert.equal(ok.grant.token.length < 8192, true);
  const paid = await checkPayment({
    shop: 'wine', agentId: AGENT, payer: recorded.registry.agent_of.agent_wallet, proof: opened.presentation,
    nonce: 'order-nonce-1', amountMicroCcd: String(18_000_000n), grant: opened,
  }, {
    challenges: {
      consume: (n, p) => (n === 'order-nonce-1' && p.shop === 'wine' && p.agentId === String(AGENT)
        ? { status: 'open', record: { shop: 'wine', agentId: String(AGENT), nonce: n, issuedAt: opened.issuedAt, statement: opened.statement } }
        : { status: 'unknown' }),
    },
    verify: async (p) => recorded.cases[p].answer,
    read: async (tool) => recorded.registry[tool],
    holderOf: async (c) => recorded.holders[c],
    consent: async () => true,
    limits: async () => ({ perPaymentMicroCcd: 25_000_000n, perDayMicroCcd: 60_000_000n }),
    spentToday: async () => 0n,
    now: () => AT + 60_000,
  });
  assert.equal(paid.sign, true);
  const down = await shopFor(async () => { throw new Error('service down'); }).grant({
    agentId: String(AGENT), request: sealed, presentation: 'wine-owner', audit: { verificationRequest: requestFor(statement), presentation },
  });
  assert.equal(down.ok, true);
  assert.equal(down.grant.audit, undefined);
});

test('the shop calls verify itself and drops the anchor when the statement or the chain does not match', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    const request = body.verificationRequest;
    const echo = calls.length === 2 ? { ...request, transactionRef: 'c'.repeat(64) } : request;
    return {
      status: calls.length === 3 ? 500 : 200,
      text: async () => JSON.stringify({
        result: 'verified', anchorTransactionHash: RECORD,
        verificationAuditRecord: { type: 'ConcordiumVerificationAuditRecord', version: 1, id: 'wine-1799-aaaaaaaaaaaa', request: echo, presentation },
      }),
    };
  };
  const confirm = async (hash) => (calls.length === 4 ? null : hash);
  const shop = shopFor((input) => verifyAudit(input, { fetchImpl, confirm }));
  const audit = { verificationRequest: requestFor(statement), presentation, auditRecordId: 'wine-1799-aaaaaaaaaaaa' };
  const ok = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner', audit });
  assert.equal(ok.grant.audit.record, RECORD);
  assert.equal(auditLinks(ok.grant.audit).record.ccdexplorer, `https://ccdexplorer.io/testnet/transaction/${RECORD}`);
  assert.equal(auditLinks(ok.grant.audit).record.ccdscan.includes('evil'), false);
  const mismatch = await shop.grant({
    agentId: String(AGENT), request: sealed, presentation: 'wine-owner',
    audit: { ...audit, verificationRequest: requestFor([{ type: 'AttributeInRange', attributeTag: 'dob', lower: '18000101', upper: '19900101' }]) },
  });
  assert.equal(mismatch.ok, true);
  assert.equal(mismatch.grant.audit, undefined);
  assert.equal(calls.length, 1, 'the mismatched statement was not verified');
  const swapped = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner', audit });
  assert.equal(swapped.grant.audit, undefined);
  const failed = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner', audit });
  assert.equal(failed.grant.audit, undefined);
  const unconfirmed = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner', audit });
  assert.equal(unconfirmed.grant.audit, undefined);
});

test('POST /grants ignores an audit field on the request', async () => {
  const seen = [];
  const handler = shopHandler({ key: 'wine', grant: async (body) => { seen.push(body); return { ok: false, line: 'no' }; } });
  const req = {
    method: 'POST', url: '/shops/wine/grants', headers: {},
    body: { agentId: '1', request: 't', presentation: 'p', audit: { record: RECORD } },
  };
  const res = { writeHead() {}, end() {} };
  assert.equal(await handler(req, res), true);
  assert.equal(seen[0].audit, undefined);
  assert.equal(seen[0].presentation, 'p');
});

test('a real presentation plus the two hashes still fits in a grant token', () => {
  const { presentation: proof, verifierStatus } = JSON.parse(fs.readFileSync(new URL('../fixtures/presentation-21plus.json', import.meta.url), 'utf8'));
  assert.equal(verifierStatus, 200);
  const tokens = signer('k'.repeat(64));
  const token = tokens.seal('grant', {
    agentId: '1882', shop: 'wine', nonce: 'ab'.repeat(16), issuedAt: new Date().toISOString(),
    statement: JSON.parse(proof).verifiableCredential[0].credentialSubject.statement,
    presentation: proof, credId: 'c'.repeat(96),
    audit: { id: 'wine-1882-aaaaaaaaaaaa', request: REQUEST_REF, record: RECORD },
  });
  assert.ok(token.length < 8192, `grant token ${token.length}`);
  assert.equal(tokens.open('grant', token).audit.record, RECORD);
});

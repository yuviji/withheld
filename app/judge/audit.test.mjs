// The approval path that attaches a V1 audit. No network and no keys: the prover and the service are injected.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokenSigner } from '../../packages/withheld-shop/index.mjs';
import { proveAudit } from './lib/proof.mjs';
import { approve } from './lib/product/requests.mjs';

test('proveAudit refuses a missing attribute before any network call', async () => {
  let fetched = false;
  const original = globalThis.fetch;
  globalThis.fetch = async () => { fetched = true; throw new Error('network'); };
  try {
    await assert.rejects(() => proveAudit(
      { credId: 'ab'.repeat(48), issuer: 0, values: { dob: '19900101' }, randomness: { dob: '11'.repeat(32) } },
      { subjectClaims: [{ statements: [{ attributeTag: 'legalCountry', type: 'AttributeInSet', set: ['DK'] }] }] },
    ), /missing attribute legalCountry/);
    assert.equal(fetched, false);
  } finally {
    globalThis.fetch = original;
  }
});

function world({ kind = 'demo', prove, present, presentation } = {}) {
  const tokens = tokenSigner('k'.repeat(64));
  const account = 'A'.repeat(50);
  const calls = { grant: [], present: 0 };
  const request = {
    id: 'req-1', agentId: '7', owner: account, shop: 'wine', shopName: 'Wine shop', asks: '21 or older',
    createdAt: new Date().toISOString(), challenge: 'ab'.repeat(32), shopToken: 'shop-token',
    credentialStatements: [{ statement: [{ type: 'AttributeInRange', attributeTag: 'dob', lower: '18000101', upper: '20051210' }] }],
  };
  const ctx = {
    tokens,
    prove,
    audit: { present: async (...args) => { calls.present += 1; return present(...args); } },
    shops: {
      wine: {
        grant: async (args) => {
          calls.grant.push(args);
          return { ok: true, line: '21 or older. Nothing else shared.', checks: [], grant: { token: 'g' } };
        },
      },
    },
  };
  return { ctx, calls, token: tokens.seal('request', request), owner: { kind, account }, presentation };
}

test('a server-side approval passes the audit through, and a failure of it still grants', async () => {
  const audit = { verificationRequest: { type: 'ConcordiumVerificationRequestV1' }, presentation: { type: ['VerifiablePresentation', 'ConcordiumVerifiablePresentationV1'] }, auditRecordId: 'wine-7' };
  const ok = world({ prove: async () => 'v0-proof', present: async () => audit });
  const approved = await approve(ok.ctx, ok.owner, { request: ok.token });
  assert.equal(approved.status, 'approved');
  assert.equal(ok.calls.grant[0].presentation, 'v0-proof');
  assert.equal(ok.calls.grant[0].audit, audit);
  const down = world({ prove: async () => 'v0-proof', present: async () => { throw new Error('service down'); } });
  const still = await approve(down.ctx, down.owner, { request: down.token });
  assert.equal(still.status, 'approved');
  assert.equal(down.calls.grant[0].audit, undefined);
  assert.equal(down.calls.present, 1);
});

test('a proof that cannot be built does not ask for an anchor', async () => {
  const refused = world({ prove: async () => { throw new Error('missing attribute dob'); }, present: async () => ({}) });
  const out = await approve(refused.ctx, refused.owner, { request: refused.token });
  assert.equal(out.status, 'refused');
  assert.equal(out.grant, null);
  assert.equal(refused.calls.present, 0);
  assert.equal(refused.calls.grant.length, 0);
});

test('a wallet approval sends the wallet presentation and no audit', async () => {
  const wallet = world({ kind: 'wallet', present: async () => { throw new Error('should not be asked'); }, presentation: '{"v0":true}' });
  const out = await approve(wallet.ctx, wallet.owner, { request: wallet.token, presentation: wallet.presentation });
  assert.equal(out.status, 'approved');
  assert.equal(out.provedBy, 'Your Concordium wallet');
  assert.equal(wallet.calls.present, 0);
  assert.equal(wallet.calls.grant[0].presentation, wallet.presentation);
  assert.equal(wallet.calls.grant[0].audit, undefined);
});

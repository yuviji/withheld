// Live, against Concordium testnet: the real hosted verifier, the real Agent Registry and the real gRPC owner lookup.
// Skipped unless LIVE=1. Needs the spike secrets. Reads only: no transaction, no CCD. Run: LIVE=1 node --test cosigner.live.test.mjs
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { mcp } from '../spike/mcp.mjs';
import { addressOf } from '../spike/registry.mjs';
import { checkPayment, closeOwnerLookup, issueChallenge, SHOPS } from './cosigner.mjs';
import { testOwner } from './live-owner.mjs';

const AGENT = 1799;
const WALLET_ROLE = 'hero-wallet-5'; // #1799's registered agent wallet
const skip = process.env.LIVE === '1' ? false : 'set LIVE=1 to run against testnet';

after(() => closeOwnerLookup());

async function payWine(role) {
  const who = await testOwner(role);
  const challenge = issueChallenge('wine', AGENT);
  const payment = { shop: 'wine', agentId: AGENT, payer: addressOf(WALLET_ROLE), proof: who.prove(challenge, SHOPS.wine.statement), challenge };
  const t = performance.now();
  const result = await checkPayment(payment);
  console.log(JSON.stringify({ role, ms: Math.round(performance.now() - t), ...result }, null, 1));
  return result;
}
const byId = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c]));

test('#1799\'s owner proves 21 or older at the wine shop', { skip }, async () => {
  const live = await mcp('is_active', { token_id: AGENT });
  const result = await payWine('owner');
  const c = byId(result);
  assert.equal(c.proof.ok, true);
  assert.equal(c.binding.ok, true);
  assert.equal(c.status.ok, live.active === true, 'status follows the live registry');
  assert.equal(c.payer.ok, live.exists === true);
  assert.notEqual(c.owner.ok, false); // true where gRPC reaches the node; null (not checked) from the dev box
  assert.equal(result.sign, Object.values(c).every((x) => x.ok === true));
  if (c.owner.ok === null) assert.equal(c.owner.reason, 'not checked: owner lookup unavailable');
});

test('owner2 (18, not 21) cannot prove 21 or older: refused at the verifier', { skip }, async () => {
  const result = await payWine('owner2');
  const c = byId(result);
  assert.equal(c.proof.ok, false);
  assert.equal(c.proof.reason, 'verifier 400: "Invalid cryptographic proofs: The credential was not valid.."');
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
});

// Unit tests on recorded testnet answers (fixtures/recorded.json, from record-fixtures.mjs). No network: the verifier,
// the registry, the owner lookup and the consent reader are all injected. Run: node --test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { checkPayment, issueChallenge, SHOPS } from './cosigner.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('./fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const WALLET = recorded.registry.agent_of.agent_wallet;
const OWNER = recorded.registry.agent_of.owner_account;

// Fakes that answer like the real services did when the fixtures were recorded; `change` alters one answer.
function deps({ registry = {}, holder, consent, verify } = {}) {
  return {
    verify: verify ?? (async (proof) => recorded.cases[proof].answer),
    read: async (tool) => {
      const answer = tool in registry ? registry[tool] : recorded.registry[tool];
      if (answer instanceof Error) throw answer;
      return answer;
    },
    holderOf: holder ?? (async (credId) => recorded.holders[credId]),
    consent: consent ?? (async () => true),
  };
}
// A payment carrying a recorded case's proof (the case name stands in for its presentation, which is not stored).
const pay = (name, overrides = {}) => {
  const c = recorded.cases[name];
  return { shop: c.challenge.shop, agentId: c.agentId, payer: WALLET, proof: name, challenge: c.challenge, ...overrides };
};
const byId = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c]));
const oks = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c.ok]));

test('the three policies carry their slip lines and statements', () => {
  assert.equal(SHOPS.wine.slipLine, '21 or older. Name withheld.');
  assert.equal(SHOPS.rail.slipLine, 'Lives in the EU/EEA. Country withheld.');
  assert.equal(SHOPS.broker.slipLine, 'Already a customer.');
  assert.doesNotMatch(SHOPS.broker.slipLine, /name withheld/i);
  const [wine] = issueChallenge('wine', AGENT).statement;
  assert.equal(wine.attributeTag, 'dob');
  assert.equal(wine.type, 'AttributeInRange');
  const [rail] = issueChallenge('rail', AGENT).statement;
  assert.equal(rail.attributeTag, 'countryOfResidence');
  assert.equal(rail.type, 'AttributeInSet');
  assert.equal(rail.set.length, 30); // EU 27 + IS, LI, NO
  for (const code of ['DE', 'IS', 'LI', 'NO']) assert.ok(rail.set.includes(code), code);
  assert.ok(!rail.set.includes('US') && !rail.set.includes('CH'));
});

test('wine shop, #1799\'s owner proves 21 or older: every check passes and the shop signs', async () => {
  const result = await checkPayment(pay('wine-owner'), deps());
  assert.deepEqual(oks(result), { proof: true, binding: true, status: true, payer: true, owner: true, consent: true });
  assert.equal(result.sign, true);
  assert.equal(result.slipLine, '21 or older. Name withheld.');
  assert.equal(result.reason, null);
});

test('rail pass and broker sign for #1799\'s owner, each with its own line', async () => {
  const rail = await checkPayment(pay('rail-owner'), deps());
  assert.equal(rail.sign, true);
  assert.equal(rail.slipLine, 'Lives in the EU/EEA. Country withheld.');
  const broker = await checkPayment(pay('broker-owner'), deps());
  assert.deepEqual(broker.checks.map((c) => c.id), ['proof', 'binding', 'customer', 'status', 'payer', 'owner', 'consent']);
  assert.equal(broker.sign, true);
  assert.equal(byId(broker).customer.reason, 'client DB-0001');
  assert.equal(broker.slipLine, 'Already a customer.');
});

test('owner2 cannot prove 21 or older: the verifier refuses and the reason states no age', async () => {
  const result = await checkPayment(pay('wine-owner2'), deps());
  assert.equal(byId(result).proof.ok, false);
  assert.match(byId(result).proof.reason, /^verifier 400: "Invalid cryptographic proofs: The credential was not valid\.\."$/);
  assert.equal(result.sign, false);
  assert.equal(result.slipLine, null);
  assert.equal(result.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
  assert.doesNotMatch(result.reason, /18|under|young|age/i);
  // Nothing downstream of an invalid proof is counted as a pass.
  assert.equal(byId(result).binding.ok, null);
  assert.equal(byId(result).owner.ok, null);
});

test('a valid 18+ proof on the 21+ wine shop\'s challenge: valid at the verifier, refused by the shop', async () => {
  const result = await checkPayment(pay('wine-owner2-18plus'), deps());
  assert.equal(byId(result).proof.ok, true);
  assert.equal(byId(result).binding.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
});

test('replays: the wine shop\'s proof is refused at another shop, for another agent and for a later payment', async () => {
  const wine = recorded.cases['wine-owner'];
  const replays = {
    'another shop': pay('wine-owner', { shop: 'rail', challenge: { ...issueChallenge('rail', AGENT), nonce: wine.challenge.nonce } }),
    'another agent': pay('wine-owner', { agentId: 1800 }),
    'a later payment': pay('wine-owner', { challenge: issueChallenge('wine', AGENT) }),
  };
  for (const [label, payment] of Object.entries(replays)) {
    const result = await checkPayment(payment, deps());
    assert.equal(byId(result).proof.ok, true, label); // the verifier says only "valid"
    assert.equal(byId(result).binding.ok, false, label);
    assert.equal(result.sign, false, label);
    assert.equal(result.reason, 'The proof wasn’t made for this payment.', label);
  }
});

test('a challenge record from another shop is a caller bug, not a refusal', async () => {
  await assert.rejects(checkPayment(pay('wine-owner', { shop: 'rail' }), deps()), /challenge record is for wine, not rail/);
});

test('revoked agent: "Owner revoked this agent." even when another check also fails', async () => {
  const revoked = { is_active: { exists: true, status: 'Revoked', active: false }, agent_of: { ...recorded.registry.agent_of, status: 'Revoked' } };
  const result = await checkPayment(pay('wine-owner'), deps({ registry: revoked }));
  assert.equal(byId(result).status.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Owner revoked this agent.');
  const withBadProof = await checkPayment(pay('wine-owner2'), deps({ registry: revoked }));
  assert.equal(withBadProof.reason, 'Owner revoked this agent.');
});

test('an agent the registry does not know', async () => {
  const result = await checkPayment(pay('wine-owner'), deps({ registry: { is_active: { exists: false }, agent_of: new Error('MCP agent_of -> 200 not found') } }));
  assert.deepEqual(oks(result), { proof: true, binding: true, status: false, payer: false, owner: false, consent: true });
  assert.equal(result.reason, 'The Agent Registry has no Agent 1799.');
});

test('paid from a wallet that is not the agent\'s registered wallet', async () => {
  const result = await checkPayment(pay('wine-owner', { payer: OWNER }), deps());
  assert.equal(byId(result).payer.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Paid from a wallet that isn’t Agent 1799’s.');
});

test('a valid, bound proof from someone other than the agent\'s registered owner', async () => {
  const result = await checkPayment(pay('rail-owner2'), deps());
  assert.deepEqual(oks(result), { proof: true, binding: true, status: true, payer: true, owner: false, consent: true });
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'The proof isn’t from Agent 1799’s owner.');
});

test('broker: a credential that is not in the client file', async () => {
  const result = await checkPayment(pay('broker-owner2'), deps());
  assert.equal(byId(result).customer.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Not a customer of this broker.');
});

test('owner lookup unavailable (gRPC from this box): not checked, and the shop does not sign', async () => {
  const unreachable = async () => { throw new Error('UNAVAILABLE No connection established'); };
  const result = await checkPayment(pay('wine-owner'), deps({ holder: unreachable }));
  assert.deepEqual(byId(result).owner, { id: 'owner', ok: null, reason: 'not checked: owner lookup unavailable' });
  assert.ok(result.checks.filter((c) => c.id !== 'owner').every((c) => c.ok === true));
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'The shop couldn’t look up Agent 1799’s owner.');
});

test('consent withdrawn for this fact at this shop', async () => {
  const consent = async ({ shop, fact }) => !(shop === 'wine' && fact === '21 or older');
  const wine = await checkPayment(pay('wine-owner'), deps({ consent }));
  assert.equal(byId(wine).consent.ok, false);
  assert.equal(wine.reason, 'Owner stopped lending ‘21 or older’ to this shop.');
  const rail = await checkPayment(pay('rail-owner'), deps({ consent }));
  assert.equal(rail.sign, true);
});

test('consent reader: anything but true or false is not checked, never lent', async () => {
  for (const consent of [async () => undefined, async () => 'yes', async () => { throw new Error('registry key unreadable'); }]) {
    const result = await checkPayment(pay('wine-owner'), deps({ consent }));
    assert.equal(byId(result).consent.ok, null);
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t read the owner’s consent.');
  }
});

test('the default consent reader is a stub, and says so', async () => {
  const { consent, ...rest } = deps();
  const result = await checkPayment(pay('wine-owner'), rest);
  assert.equal(byId(result).consent.ok, true);
  assert.match(byId(result).consent.reason, /^stub: always lent/);
});

test('registry down: the registry checks are not checked, with the app\'s wording', async () => {
  const down = new Error('MCP is_active -> 502');
  const result = await checkPayment(pay('wine-owner'), deps({ registry: { is_active: down, agent_of: down } }));
  for (const id of ['status', 'payer', 'owner']) assert.deepEqual(byId(result)[id], { id, ok: null, reason: 'not checked: registry unavailable' }, id);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'The shop couldn’t read the registry.');
  const broker = await checkPayment(pay('broker-owner'), deps({ registry: { is_active: down, agent_of: down } }));
  assert.equal(broker.reason, 'The broker couldn’t read the registry.'); // app/web slip.mjs, word for word
});

test('verifier unreachable or erroring: the proof is not checked, and nothing after it passes', async () => {
  for (const verify of [async () => { throw new Error('fetch failed'); }, async () => ({ status: 502, text: 'Bad Gateway' })]) {
    const result = await checkPayment(pay('wine-owner'), deps({ verify }));
    assert.equal(byId(result).proof.ok, null);
    assert.equal(byId(result).binding.ok, null);
    assert.equal(byId(result).owner.ok, null);
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t check the proof.');
  }
});

test('a definite failure outranks a check that could not run', async () => {
  const unreachable = async () => { throw new Error('UNAVAILABLE'); };
  const result = await checkPayment(pay('wine-owner', { payer: OWNER }), deps({ holder: unreachable }));
  assert.equal(result.reason, 'Paid from a wallet that isn’t Agent 1799’s.');
});

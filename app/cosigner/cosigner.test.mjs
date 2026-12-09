// Unit tests on recorded testnet answers (fixtures/recorded.json, from record-fixtures.mjs). No network: the verifier,
// the registry, the owner lookup and the consent reader are all injected. Run: node --test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { grpcHolderLookup } from '../spike/owner-lookup.mjs';
import { sameStatement } from '../spike/zk.mjs';
import { challengeStore, checkPayment, consentStub, issueChallenge, SHOPS, statementFor } from './cosigner.mjs';
import { ageCutoff } from './policies.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('./fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const WALLET = recorded.registry.agent_of.agent_wallet;
const OWNER = recorded.registry.agent_of.owner_account;
const RECORDED_AT = Date.parse(recorded.recordedAt);
const MINUTE = 60_000;

// A shop's challenge store on a test clock, with every recorded case's challenge issued at `start`.
function openDesk(start = RECORDED_AT) {
  const clock = { now: start };
  const challenges = challengeStore({ now: () => clock.now });
  for (const c of Object.values(recorded.cases)) challenges.issue(c.challenge.shop, c.agentId, c.challenge.nonce);
  return { clock, challenges };
}

// Fakes that answer like the real services did when the fixtures were recorded.
function deps({ desk = openDesk(), registry = {}, holder, consent, verify } = {}) {
  return {
    challenges: desk.challenges,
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
  return { shop: c.challenge.shop, agentId: c.agentId, payer: WALLET, proof: name, nonce: c.challenge.nonce, ...overrides };
};
const byId = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c]));
const oks = (result) => Object.fromEntries(result.checks.map((c) => [c.id, c.ok]));
const allPass = { challenge: true, proof: true, binding: true, status: true, payer: true, owner: true, consent: true };

test('the three policies carry their slip lines and statements', () => {
  assert.equal(SHOPS.wine.slipLine, '21 or older. Nothing else shared.');
  assert.equal(SHOPS.rail.slipLine, 'Lives in the EU/EEA. Nothing else shared.');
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

test('a challenge issued at the recording time is the one the recorded proofs answered', () => {
  const { challenges } = openDesk();
  for (const [name, c] of Object.entries(recorded.cases)) {
    const { record } = challenges.consume(c.challenge.nonce);
    assert.equal(record.hex, c.challenge.hex, name);
    assert.deepEqual(record.statement, c.challenge.statement, name);
  }
});

test('wine shop, #1799\'s owner proves 21 or older: every check passes and the shop signs', async () => {
  const result = await checkPayment(pay('wine-owner'), deps());
  assert.deepEqual(oks(result), allPass);
  assert.equal(result.sign, true);
  assert.equal(result.slipLine, '21 or older. Nothing else shared.');
  assert.equal(result.reason, null);
  assert.deepEqual(result.stubs, []);
});

test('rail pass and broker sign for #1799\'s owner, each with its own line', async () => {
  const rail = await checkPayment(pay('rail-owner'), deps());
  assert.equal(rail.sign, true);
  assert.equal(rail.slipLine, 'Lives in the EU/EEA. Nothing else shared.');
  const broker = await checkPayment(pay('broker-owner'), deps());
  assert.deepEqual(broker.checks.map((c) => c.id), ['challenge', 'proof', 'binding', 'customer', 'status', 'payer', 'owner', 'consent']);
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

test('a challenge record asking 18+ at the 21+ wine shop is refused, even with a proof that answers it', async () => {
  const c = recorded.cases['wine-owner2-18plus'];
  const adult = JSON.parse(c.answer.text).credentialStatements[0].statement;
  const record = { shop: 'wine', agentId: String(AGENT), nonce: c.challenge.nonce, issuedAt: recorded.recordedAt, hex: c.challenge.hex, statement: adult };
  const forged = { consume: () => ({ status: 'open', record }) };
  const result = await checkPayment(pay('wine-owner2-18plus'), { ...deps({ holder: async () => OWNER }), challenges: forged });
  assert.equal(byId(result).challenge.ok, false);
  assert.equal(byId(result).challenge.reason, 'asks another statement than this shop’s rule');
  assert.equal(byId(result).binding.ok, null);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
});

test('replays: the wine shop\'s proof is refused at another shop, for another agent and for a later payment', async () => {
  const d = openDesk();
  const replays = {
    'another shop': pay('wine-owner', { shop: 'rail', nonce: d.challenges.issue('rail', AGENT).nonce }),
    'another agent': pay('wine-owner', { agentId: 1800, nonce: d.challenges.issue('wine', 1800).nonce }),
    'a later payment': pay('wine-owner', { nonce: d.challenges.issue('wine', AGENT).nonce }),
  };
  for (const [label, payment] of Object.entries(replays)) {
    const result = await checkPayment(payment, deps({ desk: d }));
    assert.equal(byId(result).challenge.ok, true, label);
    assert.equal(byId(result).proof.ok, true, label); // the verifier says only "valid"
    assert.equal(byId(result).binding.ok, false, label);
    assert.equal(result.sign, false, label);
    assert.equal(result.reason, 'The proof wasn’t made for this payment.', label);
  }
});

test('a nonce sent to the wrong shop or with the wrong agent is refused and does not burn the real payment\'s challenge', async () => {
  for (const overrides of [{ shop: 'rail' }, { agentId: 1800 }]) {
    const label = JSON.stringify(overrides);
    const d = deps();
    const wrong = await checkPayment(pay('wine-owner', overrides), d);
    assert.equal(byId(wrong).challenge.ok, false, label);
    assert.equal(byId(wrong).challenge.reason, 'issued for wine, Agent 1799', label);
    assert.equal(wrong.sign, false, label);
    assert.equal(wrong.reason, 'The proof wasn’t made for this payment.', label);
    const real = await checkPayment(pay('wine-owner'), d);
    assert.equal(real.sign, true, label);
  }
});

test('an expired nonce sent to another shop is "not for this payment", not "too late"', async () => {
  const late = openDesk();
  late.clock.now += 11 * MINUTE;
  const result = await checkPayment(pay('wine-owner', { shop: 'rail' }), deps({ desk: late }));
  assert.equal(result.reason, 'The proof wasn’t made for this payment.');
});

test('the same challenge used twice: the first payment signs, the replay is refused', async () => {
  const d = deps();
  assert.equal((await checkPayment(pay('wine-owner'), d)).sign, true);
  const replay = await checkPayment(pay('wine-owner'), d);
  assert.deepEqual(byId(replay).challenge, { id: 'challenge', ok: false, reason: 'not issued by this shop, or already used' });
  assert.equal(replay.sign, false);
  assert.equal(replay.reason, 'The proof wasn’t made for this payment.');
});

test('two payments with the same challenge at the same moment: only one signs', async () => {
  const d = deps();
  const results = await Promise.all([checkPayment(pay('wine-owner'), d), checkPayment(pay('wine-owner'), d)]);
  assert.deepEqual(results.map((r) => r.sign).sort(), [false, true]);
});

test('a nonce is never issued twice: a used nonce issued again throws, and the old proof stays refused', async () => {
  const d = openDesk();
  const nonce = recorded.cases['wine-owner'].challenge.nonce;
  assert.throws(() => d.challenges.issue('wine', AGENT, nonce), /nonce already issued/); // still open
  assert.equal((await checkPayment(pay('wine-owner'), deps({ desk: d }))).sign, true);
  assert.throws(() => d.challenges.issue('wine', AGENT, nonce), /nonce already issued/); // used
  const replay = await checkPayment(pay('wine-owner'), deps({ desk: d }));
  assert.equal(replay.sign, false);
  assert.equal(replay.reason, 'The proof wasn’t made for this payment.');
});

test('issueChallenge draws its own nonce and takes none from the caller', () => {
  assert.equal(issueChallenge.length, 2);
  const { nonce } = issueChallenge('wine', AGENT, 'chosen-by-the-agent');
  assert.notEqual(nonce, 'chosen-by-the-agent');
  assert.match(nonce, /^[0-9a-f]{32}$/);
});

test('sameStatement: two missing or empty statements are never the same', () => {
  const wine = statementFor('wine', recorded.recordedAt);
  assert.equal(sameStatement(wine, structuredClone(wine)), true);
  for (const [a, b] of [[undefined, undefined], [null, null], [[], []], [{}, {}], ['', ''], [wine, undefined], [undefined, wine]]) {
    assert.equal(sameStatement(a, b), false, JSON.stringify([a, b]));
  }
});

test('an incomplete challenge record is refused, never "issued … used once"', async () => {
  const { nonce } = recorded.cases['wine-owner'].challenge;
  const records = {
    'no issuedAt or statement': { shop: 'wine', agentId: String(AGENT) },
    'no statement': { shop: 'wine', agentId: String(AGENT), nonce, issuedAt: recorded.recordedAt },
    'empty statement': { shop: 'wine', agentId: String(AGENT), nonce, issuedAt: recorded.recordedAt, statement: [] },
    'bad issuedAt': { shop: 'wine', agentId: String(AGENT), nonce, issuedAt: 'garbage', statement: statementFor('wine', recorded.recordedAt) },
    'another nonce': { shop: 'wine', agentId: String(AGENT), nonce: 'x', issuedAt: recorded.recordedAt, statement: statementFor('wine', recorded.recordedAt) },
  };
  for (const [label, record] of Object.entries(records)) {
    const result = await checkPayment(pay('wine-owner'), { ...deps(), challenges: { consume: () => ({ status: 'open', record }) } });
    assert.equal(byId(result).challenge.ok, false, label);
    assert.equal(result.sign, false, label);
    assert.equal(result.reason, 'The shop couldn’t check what it asked for.', label);
  }
  assert.equal(byId(await checkPayment(pay('wine-owner'), {
    ...deps(), challenges: { consume: () => ({ status: 'open', record: records['no statement'] }) },
  })).challenge.reason, 'the shop’s record is incomplete');
});

test('expired challenges nobody answered are pruned, and their nonces are still never issued again', async () => {
  const d = openDesk();
  for (let i = 0; i < 1000; i++) d.challenges.issue('wine', AGENT);
  assert.equal(d.challenges.openCount(), 1000 + Object.keys(recorded.cases).length);
  d.clock.now += 10 * MINUTE + 1;
  d.challenges.issue('rail', AGENT);
  assert.equal(d.challenges.openCount(), 1);
  const nonce = recorded.cases['wine-owner'].challenge.nonce;
  assert.throws(() => d.challenges.issue('wine', AGENT, nonce), /nonce already issued/);
  // A late answer to a pruned challenge still reads "too late", once.
  const late = await checkPayment(pay('wine-owner'), deps({ desk: d }));
  assert.deepEqual(byId(late).challenge, { id: 'challenge', ok: false, reason: 'expired' });
  assert.equal(late.reason, 'The proof came back too late. The shop didn’t sign.');
  const again = await checkPayment(pay('wine-owner'), deps({ desk: d }));
  assert.equal(byId(again).challenge.reason, 'not issued by this shop, or already used');
});

test('a challenge store that answers with a promise is not checked, and the shop does not sign', async () => {
  const d = openDesk();
  for (const consume of [async (n, p) => d.challenges.consume(n, p), async () => { throw new Error('shared store down'); }]) {
    const result = await checkPayment(pay('wine-owner'), { ...deps(), challenges: { consume } });
    assert.deepEqual(byId(result).challenge, { id: 'challenge', ok: null, reason: 'not checked: challenge store must answer synchronously' });
    assert.equal(byId(result).binding.ok, null);
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t check what it asked for.');
  }
});

test('the owner lookup closes without throwing, whatever the client looks like', async () => {
  for (const client of [{}, { client: {} }, { client: { _transport: {} } }]) {
    const lookup = grpcHolderLookup({ connect: () => ({ ...client, getAccountInfo: async () => { throw new Error('offline'); } }) });
    await assert.rejects(lookup.holderOf('a'.repeat(96)));
    assert.doesNotThrow(() => lookup.close(), JSON.stringify(client));
  }
  // The real SDK client still has the private close the lookup relies on (no network: the bad credId throws first).
  const real = grpcHolderLookup();
  await assert.rejects(real.holderOf('zz'), /invalid/);
  assert.doesNotThrow(() => real.close());
});

test('a nonce the shop never issued is refused', async () => {
  const result = await checkPayment(pay('wine-owner', { nonce: 'not-a-nonce' }), deps());
  assert.equal(byId(result).challenge.ok, false);
  assert.equal(result.sign, false);
});

test('a challenge expires ten minutes after it was issued', async () => {
  const justInTime = openDesk();
  justInTime.clock.now += 10 * MINUTE;
  assert.equal((await checkPayment(pay('wine-owner'), deps({ desk: justInTime }))).sign, true);
  const late = openDesk();
  late.clock.now += 10 * MINUTE + 1;
  const result = await checkPayment(pay('wine-owner'), deps({ desk: late }));
  assert.equal(byId(result).challenge.ok, false);
  assert.match(byId(result).challenge.reason, /^expired: issued /);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'The proof came back too late. The shop didn’t sign.');
  // An expired challenge is used up too.
  assert.equal(byId(await checkPayment(pay('wine-owner'), deps({ desk: late }))).challenge.reason, 'not issued by this shop, or already used');
});

test('challenge store unavailable or malformed: not checked, and the shop does not sign', async () => {
  for (const challenges of [{ consume: () => { throw new Error('store down'); } }, {}, { consume: () => undefined }]) {
    const result = await checkPayment(pay('wine-owner'), { ...deps(), challenges });
    assert.equal(byId(result).challenge.ok, null);
    assert.equal(byId(result).binding.ok, null);
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t check what it asked for.');
  }
});

test('21+ cutoff: the UTC day, at the boundary, whatever the server\'s timezone', () => {
  const saved = process.env.TZ;
  try {
    for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
      process.env.TZ = tz;
      assert.equal(ageCutoff(21, '2026-12-06T00:00:00.000Z'), '20051207', tz);
      assert.equal(ageCutoff(21, '2026-12-06T23:59:59.999Z'), '20051207', tz); // born 2005-12-06 passes all day
      assert.equal(ageCutoff(21, '2026-12-07T00:00:00.000Z'), '20051208', tz); // born 2005-12-07 passes from UTC midnight
      assert.equal(ageCutoff(21, '2026-12-31T23:59:59.999Z'), '20060101', tz); // across the year
    }
  } finally {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  }
  assert.equal(statementFor('wine', '2026-12-06T23:59:59.999Z')[0].upper, '20051207');
  assert.throws(() => ageCutoff(21, undefined), /needs a date/);
});

test('a payment that crosses midnight is checked against the statement the shop asked for when it issued the challenge', async () => {
  // Issued one minute before UTC midnight, answered with that day's 21+ statement, checked one minute after.
  const beforeMidnight = openDesk(Date.parse('2026-12-06T23:59:00Z'));
  beforeMidnight.clock.now = Date.parse('2026-12-07T00:01:00Z');
  const crossed = await checkPayment(pay('wine-owner'), deps({ desk: beforeMidnight }));
  assert.deepEqual(oks(crossed), allPass);
  assert.equal(crossed.sign, true);
  // Issued just after midnight, the shop asks for the new day's cutoff: yesterday's proof no longer answers it.
  const afterMidnight = openDesk(Date.parse('2026-12-07T00:00:30Z'));
  const stale = await checkPayment(pay('wine-owner'), deps({ desk: afterMidnight }));
  assert.equal(byId(stale).challenge.ok, true);
  assert.equal(byId(stale).binding.ok, false);
  assert.equal(stale.sign, false);
  assert.equal(stale.reason, 'Can’t prove 21 or older. The shop didn’t sign.');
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
  assert.deepEqual(oks(result), { ...allPass, status: false, payer: false, owner: false });
  assert.equal(result.reason, 'The Agent Registry has no Agent 1799.');
});

test('a malformed is_active answer is unreadable, never "the registry has no Agent N"', async () => {
  for (const isActive of [{}, null, 'Active', { exists: 'true' }, { exists: true }, { exists: true, status: '' }]) {
    const result = await checkPayment(pay('wine-owner'), deps({ registry: { is_active: isActive } }));
    const label = JSON.stringify(isActive);
    for (const id of ['status', 'payer', 'owner']) assert.equal(byId(result)[id].ok, null, `${label} ${id}`);
    assert.equal(result.sign, false, label);
    assert.equal(result.reason, 'The shop couldn’t read the registry.', label);
  }
});

test('agent_of null or not an object: payer and owner are not checked', async () => {
  for (const agentOf of [null, undefined, 'JyP9U', []]) {
    const result = await checkPayment(pay('wine-owner'), deps({ registry: { agent_of: agentOf } }));
    assert.equal(byId(result).payer.ok, null, String(agentOf));
    assert.equal(byId(result).owner.ok, null, String(agentOf));
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t read the registry.');
  }
});

test('paid from a wallet that is not the agent\'s registered wallet', async () => {
  const result = await checkPayment(pay('wine-owner', { payer: OWNER }), deps());
  assert.equal(byId(result).payer.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Paid from a wallet that isn’t Agent 1799’s.');
  const noWallet = { agent_of: { ...recorded.registry.agent_of, agent_wallet: '' } };
  const unset = await checkPayment(pay('wine-owner', { payer: '' }), deps({ registry: noWallet }));
  assert.equal(byId(unset).payer.ok, false);
});

test('a valid, bound proof from someone other than the agent\'s registered owner', async () => {
  const result = await checkPayment(pay('rail-owner2'), deps());
  assert.deepEqual(oks(result), { ...allPass, owner: false });
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'The proof isn’t from Agent 1799’s owner.');
});

test('owner check: a missing or empty owner or holder is never a match', async () => {
  const agentOf = (owner) => ({ agent_of: { ...recorded.registry.agent_of, owner_account: owner } });
  const cases = {
    'no owner, no holder': [agentOf(undefined), async () => undefined],
    'empty owner, empty holder': [agentOf(''), async () => ''],
    'null owner, null holder': [agentOf(null), async () => null],
    'no holder': [{}, async () => undefined],
    'empty holder': [{}, async () => ''],
    'holder not a string': [{}, async () => ({ address: OWNER })],
  };
  for (const [label, [registry, holder]] of Object.entries(cases)) {
    const result = await checkPayment(pay('wine-owner'), deps({ registry, holder }));
    assert.equal(byId(result).owner.ok, null, label);
    assert.equal(result.sign, false, label);
  }
  const nothing = await checkPayment(pay('wine-owner'), deps({ holder: async () => undefined }));
  assert.equal(byId(nothing).owner.reason, 'not checked: owner lookup returned nothing');
  assert.equal(nothing.reason, 'The shop couldn’t look up Agent 1799’s owner.');
});

test('broker: a credential that is not in the client file', async () => {
  const result = await checkPayment(pay('broker-owner2'), deps());
  assert.equal(byId(result).customer.ok, false);
  assert.equal(result.sign, false);
  assert.equal(result.reason, 'Not a customer of this broker.');
});

test('broker: a proof the verifier refuses gets the broker\'s own line, naming the agent', async () => {
  const verify = async () => ({ status: 400, text: '"Invalid cryptographic proofs"' });
  const result = await checkPayment(pay('broker-owner'), deps({ verify }));
  assert.equal(result.reason, 'Can’t prove Agent 1799’s owner is a customer. The broker didn’t sign.');
});

test('owner lookup unavailable: not checked, and the shop does not sign', async () => {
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

test('consent withdrawn at the broker: the owner stopped letting the agent pay it', async () => {
  const result = await checkPayment(pay('broker-owner'), deps({ consent: async () => false }));
  assert.equal(result.reason, 'Owner stopped letting Agent 1799 pay this broker.');
});

test('withdrawn consent explains a refusal before an earlier failed check', async () => {
  const result = await checkPayment(pay('wine-owner', { payer: OWNER }), deps({ consent: async () => false }));
  assert.equal(result.reason, 'Owner stopped lending ‘21 or older’ to this shop.');
});

test('consent reader: anything but true or false is not checked, never lent', async () => {
  for (const consent of [async () => undefined, async () => 'yes', async () => { throw new Error('registry key unreadable'); }]) {
    const result = await checkPayment(pay('wine-owner'), deps({ consent }));
    assert.equal(byId(result).consent.ok, null);
    assert.equal(result.sign, false);
    assert.equal(result.reason, 'The shop couldn’t read the owner’s consent.');
  }
});

test('the default consent reader is not wired yet: not checked, and the shop does not sign', async () => {
  const { consent, ...rest } = deps();
  const result = await checkPayment(pay('wine-owner'), rest);
  assert.deepEqual(byId(result).consent, { id: 'consent', ok: null, reason: 'not checked: consent not wired yet' });
  assert.equal(result.sign, false);
  assert.deepEqual(result.stubs, []);
  assert.equal(result.reason, 'The shop couldn’t read the owner’s consent.');
});

test('the consent stub is opt-in, and the result says it was used', async () => {
  const result = await checkPayment(pay('wine-owner'), deps({ consent: consentStub }));
  assert.equal(byId(result).consent.ok, true);
  assert.match(byId(result).consent.reason, /^stub: always lent/);
  assert.deepEqual(result.stubs, ['consent']);
  assert.equal(result.sign, true);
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

test('verifier unreachable, erroring or unreadable: the proof is not checked, and nothing after it passes', async () => {
  const answers = {
    unreachable: async () => { throw new Error('fetch failed'); },
    502: async () => ({ status: 502, text: 'Bad Gateway' }),
    'nothing': async () => undefined,
    'status as text': async () => ({ status: '200', text: recorded.cases['wine-owner'].answer.text }),
    'non-JSON 200': async () => ({ status: 200, text: '<html>' }),
    'JSON 200 that is not an object': async () => ({ status: 200, text: 'null' }),
  };
  for (const [label, verify] of Object.entries(answers)) {
    const result = await checkPayment(pay('wine-owner'), deps({ verify }));
    assert.equal(byId(result).proof.ok, null, label);
    assert.equal(byId(result).binding.ok, null, label);
    assert.equal(byId(result).owner.ok, null, label);
    assert.equal(result.sign, false, label);
    assert.equal(result.reason, 'The shop couldn’t check the proof.', label);
  }
});

test('a 200 answer without a credential ID: the owner and customer checks are not run', async () => {
  const answer = JSON.parse(recorded.cases['broker-owner'].answer.text);
  delete answer.credentialStatements[0].id;
  const result = await checkPayment(pay('broker-owner'), deps({ verify: async () => ({ status: 200, text: JSON.stringify(answer) }) }));
  assert.equal(byId(result).customer.ok, null);
  assert.equal(byId(result).owner.ok, null);
  assert.equal(result.sign, false);
});

test('a definite failure outranks a check that could not run', async () => {
  const unreachable = async () => { throw new Error('UNAVAILABLE'); };
  const result = await checkPayment(pay('wine-owner', { payer: OWNER }), deps({ holder: unreachable }));
  assert.equal(result.reason, 'Paid from a wallet that isn’t Agent 1799’s.');
});

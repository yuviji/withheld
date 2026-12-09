// The market: 30 built-in shops, each its own policy, catalog, engraving and sponsor account. No network, no keys.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { FACTS, SHOPS } from '../../packages/withheld-shop/index.mjs';
import { statementOf } from '../../packages/withheld-shop/src/zk.mjs';
import { AccountsExhausted, claimIndex } from './lib/product/accounts.mjs';
import { capsFrom } from './lib/product/context.mjs';
import { plan } from './lib/product/planner.mjs';
import { GROUPS } from './public/withheld/shop-cards.mjs';
import { shopperLine } from './public/withheld/shopper-line.mjs';
import { agentSponsorIndexes, FIELD_SPONSOR_INDEX, FIRST_SPONSOR_INDEX, SHOP_CONFIGS, SPONSORS } from './lib/product/shops.mjs';

const configs = Object.values(SHOP_CONFIGS);
const art = await import('./public/withheld/shop-art.mjs');

test('market: forty-one shops, unique keys, names, art and sponsor indexes', () => {
  assert.equal(configs.length, 41);
  for (const field of ['key', 'name', 'art', 'sponsorIndex']) assert.equal(new Set(configs.map((c) => c[field])).size, 41, field);
  assert.equal(SHOP_CONFIGS.wine.sponsorIndex, 3);
  const onAgent = configs.filter((c) => (c.sponsorIdentity ?? 'agent') === 'agent' && c.key !== 'wine').map((c) => c.sponsorIndex).sort((a, b) => a - b);
  assert.deepEqual(onAgent, Array.from({ length: 29 }, (_, i) => FIRST_SPONSOR_INDEX + i));
  assert.equal(Math.max(...onAgent), 199, 'inside the identity’s 200 accounts');
  const onSponsor = configs.filter((c) => c.sponsorIdentity === 'sponsor').map((c) => c.sponsorIndex).sort((a, b) => a - b);
  assert.deepEqual(onSponsor, Array.from({ length: 11 }, (_, i) => FIELD_SPONSOR_INDEX + i));
  assert.equal(new Set(Object.values(SPONSORS)).size, 41, 'one account per shop');
  for (const c of configs) assert.equal(c.sponsor, SPONSORS[c.key], `${c.key} has its pinned sponsor`);
});

test('market: each shop has a policy of one fact from the table, a catalog and an engraving', () => {
  const art_ = new Set([...art.ART_KEYS, 'wine', 'ticket']);
  for (const c of configs) {
    const policy = SHOPS[c.key];
    assert.ok(policy, `${c.key} has a policy`);
    assert.ok(FACTS[c.fact], `${c.key} asks a known fact`);
    assert.equal(policy.name, c.name);
    assert.ok(art_.has(c.art), `${c.key} art ${c.art}`);
    assert.ok(c.catalog.length >= 2, `${c.key} sells at least two things`);
    assert.equal(new Set(c.catalog.map((i) => i.sku)).size, c.catalog.length, `${c.key} skus are unique`);
    for (const i of c.catalog) assert.match(i.priceCcd, /^\d+$/, `${c.key} ${i.sku} price`);
    assert.doesNotMatch(JSON.stringify(c), /demo|fictional|\btest\b/i, `${c.key} reads as a real shop`);
  }
  assert.equal(new Set(configs.map((c) => c.art)).size, 41, 'its own engraving');
  for (const g of new Set(configs.map((c) => SHOPS[c.key].group))) assert.ok(GROUPS.includes(g), `${g} is on the directory`);
});

test('market: wine and the rail pass keep their policy ids; the others bind challenges to their own shop', () => {
  assert.equal(SHOPS.wine.id, 'demo-wine-shop');
  assert.equal(SHOPS.rail.id, 'demo-rail-pass');
  assert.equal(SHOPS.wine.slipLine, '21 or older. Nothing else shared.');
  assert.equal(SHOPS.rail.slipLine, 'Lives in the EU/EEA. Nothing else shared.');
  const ids = configs.map((c) => SHOPS[c.key].id);
  assert.equal(new Set(ids).size, 41);
  assert.equal(SHOPS['car-hire'].id, 'shop-car-hire');
  assert.equal(SHOPS.licence.id, 'shop-licence');
});

test('market: every fact builds a statement on its attribute, dated by the challenge', () => {
  const at = '2026-12-09T12:00:00.000Z';
  const attr = (fact) => statementOf((b) => FACTS[fact].statement(b, at))[0];
  assert.equal(attr('age18').attributeTag, 'dob');
  assert.equal(attr('age18').upper, '20081210');
  assert.equal(attr('age21').upper, '20051210');
  assert.equal(attr('age25').upper, '20011210');
  assert.equal(attr('age65').upper, '19611210');
  assert.equal(attr('under26').lower, '20001210');
  assert.equal(attr('eea').attributeTag, 'countryOfResidence');
  assert.deepEqual(attr('uk').set, ['GB']);
  assert.deepEqual(attr('us').set, ['US']);
  assert.equal(attr('euCitizen').attributeTag, 'nationality');
  assert.ok(attr('euCitizen').set.includes('DE') && !attr('euCitizen').set.includes('GB'));
  const stmts = (fact) => statementOf((b) => FACTS[fact].statement(b, at));
  assert.deepEqual(attr('licence').set, ['3']);
  assert.deepEqual(stmts('passport180').map((s) => s.attributeTag), ['idDocType', 'idDocExpiresAt']);
  assert.deepEqual(stmts('passport180')[0].set, ['1']);
  assert.equal(stmts('passport180')[1].lower, '20270607');
  assert.equal(stmts('passport180')[1].upper, '99990101');
  assert.equal(attr('expiresSoon').lower, '20261209');
  assert.equal(attr('expiresSoon').upper, '20270610');
  assert.equal(attr('issuedRecently').attributeTag, 'idDocIssuedAt');
  assert.equal(attr('issuedRecently').lower, '20241209');
  assert.equal(attr('issuedRecently').upper, '20261210');
  assert.deepEqual(attr('issuedBy').set, ['DE-BE', 'FI']);
  assert.deepEqual(attr('immigration').set, ['4']);
  assert.deepEqual(attr('mitid').set, ['DK:MITID']);
  assert.equal(attr('birthday').set.length, 96);
  assert.ok(attr('birthday').set.every((d) => d.endsWith('0314')));
  assert.equal(attr('birthday').set[0], '19000314');
  assert.equal(attr('birthday').set.at(-1), '19950314');
  assert.ok(attr('birthday').set.includes('19920314'));
  assert.equal(attr('leap').set.length, 96);
  assert.ok(attr('leap').set.every((d) => d.endsWith('0229')));
  assert.equal(attr('leap').set[0], '18040229');
  assert.equal(attr('leap').set.at(-1), '21920229');
  assert.ok(attr('leap').set.includes('20000229'));
  assert.equal(attr('leap').set.includes('19000229'), false);
  assert.equal(attr('leap').set.includes('19920314'), false);
  assert.equal(attr('era').lower, '18000101');
  assert.equal(attr('era').upper, '20081031');
  assert.deepEqual(attr('legalDk').set, ['DK']);
  assert.equal(attr('legalDk').attributeTag, 'legalCountry');
});

test('market: a fact the shop can’t get proven says so, and a slip says what it learned', () => {
  for (const c of configs) {
    const p = SHOPS[c.key];
    assert.match(p.slipLine, /\. Nothing else shared\.$/);
    assert.match(p.cantProve('Agent 7'), /^Can’t prove .+\. The shop didn’t sign\.$/);
    assert.match(p.stoppedLine(), /^Owner stopped lending ‘.+’ to this shop\.$/);
    assert.match(p.question, /\?$/);
  }
  assert.equal(SHOPS.distillery.slipLine, '21 or older. Nothing else shared.');
  assert.equal(SHOPS.railcard.slipLine, 'Lives in the UK. Nothing else shared.');
  assert.equal(SHOPS['passport-photos'].slipLine, 'EU citizen. Nothing else shared.');
});

test('market: agent wallets never land on a sponsor, even with the judges’ reserve released', async () => {
  const reserved = [0, ...agentSponsorIndexes()];
  assert.deepEqual(capsFrom({}, { agentSkip: reserved }).agents.skip, reserved);
  assert.ok(reserved.includes(3) && reserved.includes(171) && reserved.includes(199));
  assert.equal(reserved.includes(20), false);
  const claims = new Map();
  const store = { get: async (k) => claims.get(k) ?? null, put: async (k, v) => (claims.has(k) ? false : (claims.set(k, v), true)) };
  const identity = { name: 'agents', maxAccounts: 200, addressOf: (i) => `acct-${i}` };
  const taken = [];
  for (;;) {
    try {
      taken.push(await claimIndex(identity, store, 'agent', { skip: reserved, reserve: 0, exists: async () => false, globalContext: async () => ({}) }));
    } catch (err) {
      assert.ok(err instanceof AccountsExhausted);
      break;
    }
  }
  assert.equal(taken[0], 1);
  assert.equal(taken.length, 199 - reserved.length + 1, 'every free index, once');
  assert.equal(taken.filter((i) => reserved.includes(i)).length, 0);
  assert.ok(taken.includes(170) && !taken.includes(171));
  assert.ok(taken.includes(20) && taken.includes(30));
});

test('market: the planner buys the exact item a storefront names, in any shop', () => {
  const limits = { perPaymentMicroCcd: 50_000_000n, perDayMicroCcd: 300_000_000n, spentTodayMicroCcd: 0n };
  for (const c of configs) {
    for (const item of c.catalog) {
      const out = plan(`buy 2 of ${item.name}`, c.catalog, { ...limits, perPaymentMicroCcd: 500_000_000n });
      assert.equal(out.ok, true, `${c.key} ${item.sku}: ${out.line}`);
      assert.deepEqual(out.items, [{ sku: item.sku, qty: 2 }], `${c.key} ${item.sku}`);
    }
  }
  const camper = SHOP_CONFIGS.camper.catalog;
  assert.equal(plan('buy 4 of Camp kitchen set', camper, limits).ok, false);
});

test('market: the pages carry no developer detail, no status dot and no per-shop agent', () => {
  const read = (f) => fs.readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8');
  const shop = read('shop.html');
  for (const gone of [/Sponsor account/, /Network/, /Fact it asks for/, /needs one fact/, /Create an agent/, /x402/, /Proved once/]) assert.doesNotMatch(shop, gone);
  assert.doesNotMatch(read('withheld/pages/shop.mjs'), /\bsku \$\{|short\(info\.sponsor\)|info\.proof|info\.network/);
  assert.doesNotMatch(read('index.html'), /live-dot|Live on|footer/);
  assert.doesNotMatch(read('withheld/landing.css'), /live-dot|is-live/);
  assert.doesNotMatch(read('withheld/pages/landing.mjs'), /Live on|is-live/);
  assert.doesNotMatch(read('withheld/shop-cards.mjs'), /Send Agent/);
});

test('market: the shopper pages (account, buy) carry no agent wording, no limit-skip box and no testnet footer', () => {
  const read = (f) => fs.readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8');
  const owner = read('owner.html');
  for (const gone of [/Create another agent/, /Revoke this agent/, /through your agent/, /Create an agent/, /Agent Card/, /Agent Registry\.<\/span>/]) assert.doesNotMatch(owner, gone);
  const ownerJs = read('withheld/pages/owner.mjs');
  for (const gone of [/what to buy`/, /in the Agent Registry'\]/, /What you lend through/, /Create another agent/]) assert.doesNotMatch(ownerJs, gone);
  const buy = read('observe.html');
  for (const gone of [/ignoreLimit/, /misbehaving/, /Concordium testnet\./]) assert.doesNotMatch(buy, gone);
  assert.doesNotMatch(read('withheld/pages/purchase.mjs'), /misbehaving|ignore-limit|Try anyway/);
});

test('market: account activity lines drop agent wording, and a paid line stays', () => {
  const lines = [
    'Registered in the Agent Registry.',
    'Its own wallet was bound in the registry.',
    'Agent Card pinned (its SHA-256 on chain).',
    'Owner revoked this agent.',
    'Owner set the limit: 25 CCD a payment, 60 CCD a day.',
    'Owner lends ‘21 or older’ to the Demo wine shop again.',
    'Owner stopped lending ‘21 or older’ to the Demo wine shop.',
    'The Demo wine shop refused: owner stopped lending ‘21 or older’ to this shop.',
    'The Demo wine shop refused: owner revoked this agent.',
    'Over Agent 2031’s limit of 25 CCD a payment. The shop didn’t sign.',
    'Agent 2031 has no spending limit.',
    'This agent has no spending limit, so it won’t pay.',
    'That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay.',
    'That’s 18 CCD and I’ve paid 50 CCD today, over my limit of 60 CCD a day. I didn’t try to pay.',
    'I can buy 1 to 3 at a time, not 6.',
    'Waiting for the owner: Are you 21 or older?',
    'The owner said no. Nothing was proved to the Demo wine shop.',
    'Received 20 CCD from its owner.',
  ];
  for (const line of lines) assert.doesNotMatch(shopperLine(line), /\b[Aa]gent\b|Agent Registry|Agent Card|\blending\b|\bLending\b/, line);
  assert.equal(shopperLine('Paid 18 CCD to the Demo wine shop. 21 or older. Nothing else shared.'), 'Paid 18 CCD to the Demo wine shop. 21 or older. Nothing else shared.');
  assert.equal(shopperLine('Registered in the Agent Registry.'), 'Account opened.');
  assert.equal(shopperLine('That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay.'), 'That’s 32 CCD, over your limit of 25 CCD a payment. Nothing was paid.');
});

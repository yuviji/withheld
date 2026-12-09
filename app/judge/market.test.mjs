// The market: 30 built-in shops, each its own policy, catalog, engraving and sponsor account. No network, no keys.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { FACTS, SHOPS } from '../../packages/withheld-shop/index.mjs';
import { statementOf } from '../../packages/withheld-shop/src/zk.mjs';
import { AccountsExhausted, claimIndex } from './lib/product/accounts.mjs';
import { capsFrom } from './lib/product/context.mjs';
import { plan } from './lib/product/planner.mjs';
import { FIRST_SPONSOR_INDEX, SHOP_CONFIGS, SPONSORS } from './lib/product/shops.mjs';

const configs = Object.values(SHOP_CONFIGS);
const art = await import('./public/withheld/shop-art.mjs');

test('market: thirty shops, unique keys, names, art and sponsor indexes', () => {
  assert.equal(configs.length, 30);
  for (const field of ['key', 'name', 'art', 'sponsorIndex']) assert.equal(new Set(configs.map((c) => c[field])).size, 30, field);
  assert.equal(SHOP_CONFIGS.wine.sponsorIndex, 3);
  const sponsors = configs.filter((c) => c.key !== 'wine').map((c) => c.sponsorIndex).sort((a, b) => a - b);
  assert.deepEqual(sponsors, Array.from({ length: 29 }, (_, i) => FIRST_SPONSOR_INDEX + i));
  assert.equal(Math.max(...sponsors), 199, 'inside the identity’s 200 accounts');
  assert.equal(new Set(Object.values(SPONSORS)).size, 30, 'one account per shop');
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
  assert.equal(new Set(configs.map((c) => c.art)).size, 30, 'its own engraving');
});

test('market: wine and the rail pass keep their policy ids; the others bind challenges to their own shop', () => {
  assert.equal(SHOPS.wine.id, 'demo-wine-shop');
  assert.equal(SHOPS.rail.id, 'demo-rail-pass');
  assert.equal(SHOPS.wine.slipLine, '21 or older. Name withheld.');
  assert.equal(SHOPS.rail.slipLine, 'Lives in the EU/EEA. Country withheld.');
  const ids = configs.map((c) => SHOPS[c.key].id);
  assert.equal(new Set(ids).size, 30);
  assert.equal(SHOPS['car-hire'].id, 'shop-car-hire');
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
});

test('market: a fact the shop can’t get proven says so, and a slip says what it learned', () => {
  for (const c of configs) {
    const p = SHOPS[c.key];
    assert.match(p.slipLine, /\. (Name|Country) withheld\.$/);
    assert.match(p.cantProve('Agent 7'), /^Can’t prove .+\. The shop didn’t sign\.$/);
    assert.match(p.stoppedLine(), /^Owner stopped lending ‘.+’ to this shop\.$/);
    assert.match(p.question, /\?$/);
  }
  assert.equal(SHOPS.distillery.slipLine, '21 or older. Name withheld.');
  assert.equal(SHOPS.railcard.slipLine, 'Lives in the UK. Name withheld.');
  assert.equal(SHOPS['passport-photos'].slipLine, 'EU citizen. Country withheld.');
});

test('market: agent wallets never land on a sponsor, even with the judges’ reserve released', async () => {
  const reserved = [0, ...configs.map((c) => c.sponsorIndex)];
  assert.deepEqual(capsFrom({}, { agentSkip: reserved }).agents.skip, reserved);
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
  const buy = read('agent.html');
  for (const gone of [/ignoreLimit/, /misbehaving/, /Concordium testnet\./]) assert.doesNotMatch(buy, gone);
  assert.doesNotMatch(read('withheld/pages/agent.mjs'), /misbehaving|ignore-limit|Try anyway/);
});

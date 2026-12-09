// The agent's planner: from a typed instruction and the shop's catalog to an order, checked against the owner's
// limit. Rule-based; anything with the same plan(instruction, catalog, limits) signature can replace it (Grok does on
// Vercel, grok-planner.mjs, and falls back to this one).
// catalog: [{ sku, name, kind, colour, priceCcd }]; limits: { perPaymentMicroCcd, perDayMicroCcd, spentTodayMicroCcd } | null.
// -> { ok: true, items: [{ sku, qty }], picks, totalCcd, summary, criteria }
//  | { ok: false, reason: 'unparsed' | 'no-match' | 'too-many' | 'no-limit' | 'over-payment' | 'over-day', line, items?, criteria? }
import { ccdText, microCcdOf } from '../../../../packages/withheld-shop/index.mjs';

const NUMBERS = { a: 1, an: 1, one: 1, single: 1, two: 2, pair: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, dozen: 12 };
const COLOURS = [
  ['red', /\b(red|reds)\b/],
  ['white', /\b(white|whites)\b/],
  ['rosé', /\b(ros[eé]s?|rosato|pink|blush)(?![a-z])/],
  ['sparkling', /\b(sparkling|bubbly|bubbles|fizz|fizzy|brut|cr[eé]mant)(?![a-z])/],
];
const STOP = new Set(['buy', 'get', 'order', 'me', 'a', 'an', 'the', 'of', 'for', 'bottle', 'bottles', 'wine', 'wines', 'please', 'some',
  'under', 'below', 'max', 'maximum', 'most', 'up', 'to', 'than', 'less', 'more', 'over', 'above', 'at', 'no', 'ccd', 'and', 'with', 'cheapest',
  'cheap', 'best', 'nicest', 'priciest', 'expensive', 'one', 'two', 'three', 'pair', 'red', 'white', 'rose', 'rosé', 'sparkling', 'i', 'want',
  'would', 'like', 'can', 'you', 'that', 'is', 'it', 'something', 'anything', 'any', 'grab', 'pick', 'find', 'purchase', 'just', 'x']);

const amount = (text) => microCcdOf(text.replace(',', '.'));

export function parseInstruction(instruction) {
  const text = String(instruction ?? '').toLowerCase().replace(/[’']/g, "'").trim();
  const criteria = { maxMicroCcd: null, maxInclusive: true, minMicroCcd: null, colour: null, qty: null, sort: null, words: [] };
  if (!text || text.length > 300) return criteria;
  const num = '(\\d{1,6}(?:[.,]\\d{1,2})?)\\s*(?:ccd)?';
  let m;
  if ((m = new RegExp(`\\b(?:under|below|less than|cheaper than|<)\\s*${num}`).exec(text))) {
    criteria.maxMicroCcd = amount(m[1]);
    criteria.maxInclusive = false;
  } else if ((m = new RegExp(`\\b(?:max(?:imum)?|at most|up to|no more than|not more than|within|budget(?: of)?|<=)\\s*${num}`).exec(text))) {
    criteria.maxMicroCcd = amount(m[1]);
  }
  if ((m = new RegExp(`\\b(?:over|above|more than|at least|from|>=?)\\s*${num}`).exec(text))) criteria.minMicroCcd = amount(m[1]);
  const colours = COLOURS.filter(([, re]) => re.test(text)).map(([c]) => c);
  criteria.colour = colours.length === 1 ? colours[0] : colours.length > 1 ? colours : null;
  if ((m = /\b(\d{1,2})\s*(?:x\b|bottles?\b|of\b|reds?\b|whites?\b|ros[eé]s?\b|sparkling\b)/.exec(text))) criteria.qty = Number(m[1]);
  else if ((m = /\b(a|an|one|single|two|pair|couple|three|four|five|six|dozen)\b(?:\s+of)?\s+(?:bottles?|reds?|whites?|ros[eé]s?|sparkling|wines?|\w+)/.exec(text))) criteria.qty = NUMBERS[m[1]];
  if (/\b(cheapest|cheap|lowest)\b/.test(text)) criteria.sort = 'cheapest';
  else if (/\b(best|nicest|priciest|most expensive|finest|top)\b/.test(text)) criteria.sort = 'priciest';
  criteria.words = text.replace(/[^a-z0-9é\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d/.test(w));
  return criteria;
}

// The criteria as JSON (amounts in CCD).
const shown = (c) => ({
  ...c,
  maxCcd: c.maxMicroCcd === null ? null : ccdText(c.maxMicroCcd),
  minCcd: c.minMicroCcd === null ? null : ccdText(c.minMicroCcd),
  maxMicroCcd: undefined,
  minMicroCcd: undefined,
});

const describe = (c) => [
  c.qty && c.qty > 1 ? `${c.qty} bottles` : null,
  Array.isArray(c.colour) ? c.colour.join(' or ') : c.colour,
  c.maxMicroCcd !== null ? `${c.maxInclusive ? 'at most' : 'under'} ${ccdText(c.maxMicroCcd)} CCD` : null,
  c.minMicroCcd !== null ? `over ${ccdText(c.minMicroCcd)} CCD` : null,
  c.words.length ? `“${c.words.join(' ')}”` : null,
].filter(Boolean).join(', ');

export function plan(instruction, catalog, limits) {
  const c = parseInstruction(instruction);
  const criteria = shown(c);
  const buying = /\b(buy|get|order|purchase|grab|pick|want|need|find|book|rent|hire|bottle|bottles|wine)\b/.test(String(instruction ?? '').toLowerCase());
  // An item named in full ("buy 2 of Ridge Line Red 2019", from a storefront) is that item, whatever else matches.
  const lower = String(instruction ?? '').toLowerCase().replace(/[’']/g, "'");
  const named = catalog.filter((i) => lower.includes(i.name.toLowerCase().replace(/[’']/g, "'"))).sort((a, b) => b.name.length - a.name.length)[0];
  if (named) {
    const qty = Math.min(c.qty ?? 1, 99);
    if (qty < 1 || qty > 3) return { ok: false, reason: 'too-many', criteria, line: `I can buy 1 to 3 at a time, not ${qty}.` };
    return checkedOrder([{ sku: named.sku, qty }], catalog, limits, { criteria });
  }
  const nameHits = (item) => c.words.filter((w) => item.name.toLowerCase().includes(w) || item.sku.includes(w)).length;
  const anyNameHit = catalog.some((i) => nameHits(i) > 0);
  const hasCriteria = c.colour || c.maxMicroCcd !== null || c.minMicroCcd !== null || anyNameHit;
  if (!buying || !hasCriteria) {
    return {
      ok: false, reason: 'unparsed', criteria,
      line: 'I can’t tell what to buy from that. Try “buy the cheapest one” or “buy 2, under 20 CCD”.',
    };
  }
  const qty = c.qty ?? 1;
  if (qty < 1 || qty > 3) return { ok: false, reason: 'too-many', criteria, line: `I can buy 1 to 3 at a time, not ${qty}.` };

  const colours = c.colour ? [].concat(c.colour) : null;
  let candidates = catalog.map((item) => ({ ...item, micro: microCcdOf(item.priceCcd) }))
    .filter((i) => !colours || colours.includes(i.colour))
    .filter((i) => c.maxMicroCcd === null || (c.maxInclusive ? i.micro <= c.maxMicroCcd : i.micro < c.maxMicroCcd))
    .filter((i) => c.minMicroCcd === null || i.micro > c.minMicroCcd);
  if (anyNameHit) {
    const best = Math.max(...candidates.map(nameHits), 0);
    if (best > 0) candidates = candidates.filter((i) => nameHits(i) === best);
  }
  if (!candidates.length) return { ok: false, reason: 'no-match', criteria, line: `Nothing in this shop matches: ${describe(c)}.` };
  // Default: the best bottle the instruction allows (the priciest within it); "cheapest" picks the lowest price.
  candidates.sort((a, b) => (c.sort === 'cheapest' ? Number(a.micro - b.micro) : Number(b.micro - a.micro)));
  return checkedOrder([{ sku: candidates[0].sku, qty }], catalog, limits, { criteria });
}

// An order (lines of catalog skus) priced from the catalog and checked against the owner's limit: the same answer
// whichever planner chose the lines (the rule-based one above, or Grok through grok-planner.mjs).
export function checkedOrder(items, catalog, limits, extra = {}) {
  const bySku = new Map(catalog.map((i) => [i.sku, i]));
  const picks = items.map(({ sku, qty }) => ({ ...bySku.get(sku), qty }));
  const unit = typeof limits?.unit === 'string' && limits.unit !== 'CCD' ? limits.unit : 'CCD';
  const money = (micro) => `${ccdText(micro)} ${unit}`;
  const total = picks.reduce((sum, p) => sum + microCcdOf(p.priceCcd) * BigInt(p.qty), 0n);
  const one = (p) => `${p.qty > 1 ? `${p.qty} × ` : ''}${p.name} at ${money(microCcdOf(p.priceCcd))}${p.qty > 1 ? ` (${money(microCcdOf(p.priceCcd) * BigInt(p.qty))})` : ''}`;
  const summary = picks.length === 1 ? one(picks[0]) : `${picks.map(one).join(', ')}: ${money(total)}`;
  const base = { items, picks, totalCcd: ccdText(total), summary, ...extra };

  if (!limits) return { ok: false, reason: 'no-limit', ...base, line: 'This agent has no spending limit, so it won’t pay.' };
  if (total > limits.perPaymentMicroCcd) {
    return { ok: false, reason: 'over-payment', ...base, line: `That’s ${money(total)}, over my limit of ${money(limits.perPaymentMicroCcd)} a payment. I didn’t try to pay.` };
  }
  if (limits.spentTodayMicroCcd !== undefined && limits.spentTodayMicroCcd + total > limits.perDayMicroCcd) {
    return {
      ok: false, reason: 'over-day', ...base,
      line: `That’s ${money(total)} and I’ve paid ${money(limits.spentTodayMicroCcd)} today, over my limit of ${money(limits.perDayMicroCcd)} a day. I didn’t try to pay.`,
    };
  }
  return { ok: true, ...base };
}

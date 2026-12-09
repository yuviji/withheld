// The redacted card (design/taste-plan.md, Moment 2): a Concordium identity drawn in code, every attribute blacked out
// except the one fact the shop asks for. The page's own sheet, never the wallet's screen.
import { h } from './ui.mjs';

// The five attributes the identity credential holds, with the width of the bar that hides each.
export const ATTRIBUTES = [['Name', 112], ['Birth date', 72], ['Nationality', 60], ['Country of residence', 84], ['ID document number', 104]];

// The fact a shop may ask for, and the attribute it is read from.
export const attributeFor = (asks) => {
  const fact = String(asks ?? '').trim().toLowerCase();
  if (/^\d+ or older$|^under \d+$/.test(fact)) return 'Birth date';
  if (/^lives in |^eu\/eea resident$/.test(fact)) return 'Country of residence';
  if (/ citizen$/.test(fact)) return 'Nationality';
  return null;
};

// The five rows, each either a withheld bar or the one fact shown. An unknown fact has no row to open: all stay withheld.
export function factRows(asks) {
  const shown = attributeFor(asks);
  return ATTRIBUTES.map(([name, width]) => (name === shown ? { name, fact: String(asks).trim() } : { name, width }));
}

const HONEST = 'Private, not anonymous: the proof carries a credential ID.';
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// `honest` is the line under the card; the owner's longer shipped sentence ends in the same credential-ID line.
export function factCard({ asks, wallet, honest = HONEST }) {
  const rows = factRows(asks);
  if (!rows.some((r) => r.fact)) return legacy(asks, honest);
  const card = h('div', { class: 'fact-card', dataset: { wallet: wallet ? 'true' : 'false' } },
    h('p', { class: 'fact-head' }, wallet ? 'Your Concordium identity' : 'Concordium identity'),
    h('dl', {}, ...rows.map((r) => h('div', { class: 'fact-row' },
      h('dt', {}, r.name),
      r.fact
        ? h('dd', { class: 'fact-shown' }, r.fact)
        : h('dd', {}, h('span', { class: 'bar', style: `width:${r.width}px` }, h('span', { class: 'visually-hidden' }, 'withheld')))))));
  return h('div', { class: 'fact-block' }, card,
    h('p', { class: 'fact-line' }, 'The shop learns the line that isn’t covered.'),
    h('p', { class: 'fact-line honest' }, honest));
}

// A fact with no attribute to open on the card: the shipped list, unchanged.
function legacy(asks, honest) {
  return h('div', { class: 'fact-block' },
    h('dl', { class: 'disclosure' }, h('dt', {}, 'The shop learns'), h('dd', { class: 'fact t-lead' }, asks ? `${cap(asks)}.` : 'The one fact it asks for.'),
      h('dt', {}, 'It doesn’t learn'), h('dd', {}, h('ul', { class: 'withheld-list' }, ...ATTRIBUTES.map(([n, w]) =>
        h('li', {}, h('span', { class: 'attr' }, n), h('span', { class: 'bar', style: `width:${w}px` }, h('span', { class: 'visually-hidden' }, 'withheld'))))))),
    h('p', { class: 'fact-line honest' }, honest));
}

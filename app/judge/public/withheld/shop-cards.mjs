// The shop market: every shop this deploy runs (GET /api/v1 status.shops) as a tile with its engraving, its name and
// the one fact it asks, sorted by that fact. Used by the shop directory (/shops) and the owner app's last onboarding
// step. Only shops this deploy runs get a tile; "Your shop" leads to the docs.
import { shopArtSrc } from './art-manifest.mjs';
import { artSvg } from './shop-art.mjs';
import { bottleSrc } from './bottle.mjs';
import { ticketSvg } from './ticket-art.mjs';
import { h } from './ui.mjs';

export const GROUPS = ['Age', 'Where you live', 'Citizenship', 'Document', 'Company'];

// The engraving a shop shows on its tile: a webp in art/shop-<key>.webp when listed, else wine is its bottle, the rail pass its ticket, the rest drawn in shop-art.mjs.
function art(shop) {
  const src = shopArtSrc(shop.key) ?? (shop.key === 'wine' ? bottleSrc('red') : null);
  if (src) return h('img', { src, alt: '', class: 'sc-bottle' });
  const span = h('span', { class: 'sc-svg' });
  span.innerHTML = shop.art === 'ticket' ? ticketSvg('') : artSvg(shop.art ?? '') || artSvg('stamp');
  return span;
}

export function shopCard(shop, index) {
  const tile = index == null
    ? { class: 'sc-art', 'aria-hidden': 'true' }
    : { class: 'sc-art engrave', style: `--i:${index}`, 'aria-hidden': 'true' };
  return h('li', { class: 'shop-card', dataset: { shop: shop.key, fact: shop.short ?? shop.asks } },
    h('a', { href: `/shop/${encodeURIComponent(shop.key)}`, class: 'sc-link' },
      h('span', tile, art(shop)),
      h('span', { class: 'sc-name' }, shop.name),
      h('span', { class: 'sc-fact' }, shop.short ?? shop.asks)));
}

export function addShopCard() {
  return h('li', { class: 'shop-card add' },
    h('a', { href: '/docs', class: 'sc-link' },
      h('span', { class: 'sc-art', 'aria-hidden': 'true' }, h('span', { class: 'sc-plus' }, '+')),
      h('span', { class: 'sc-name' }, 'Your shop'),
      h('span', { class: 'sc-fact muted' }, 'Ask for one fact')));
}

// The market: fact filter chips over the shops, grouped by what they ask about. -> a node.
export function market(shops, { addCard = true } = {}) {
  const facts = [];
  for (const g of GROUPS) for (const s of shops.filter((x) => (x.group ?? 'Age') === g)) if (!facts.includes(s.short)) facts.push(s.short);
  let on = null;
  let first = true;
  const sections = h('div', { class: 'market-groups' });
  const chips = h('div', { class: 'market-chips', role: 'group', 'aria-label': 'Filter by fact' });
  const draw = () => {
    let i = 0;
    const card = (shop) => shopCard(shop, first ? i++ : undefined);
    for (const b of chips.children) b.setAttribute('aria-pressed', String((b.dataset.fact || null) === on));
    sections.replaceChildren(...GROUPS.map((g) => {
      const list = shops.filter((s) => (s.group ?? 'Age') === g && (!on || s.short === on));
      if (!list.length) return null;
      return h('section', { class: 'market-group', 'aria-label': g },
        on ? null : h('h2', { class: 'market-head t-small muted t-ui' }, g),
        h('ul', { class: 'shop-cards' }, ...list.map(card)));
    }).filter(Boolean));
    if (addCard && !on) sections.append(h('ul', { class: 'shop-cards own' }, addShopCard()));
    first = false;
  };
  const chip = (label, fact) => h('button', { type: 'button', class: 'chip', dataset: { fact: fact ?? '' }, 'aria-pressed': 'false', onclick: () => { on = fact; draw(); } }, label);
  chips.append(chip('All', null), ...facts.map((f) => chip(f, f)));
  draw();
  return h('div', { class: 'market' }, shops.length > 1 ? chips : null, sections);
}

// A shop as a card: its art, its name and the one fact it learns, the rest of a person's ID drawn redacted. Used by
// the shop directory (/shops) and the owner app's last onboarding step. Only shops this deploy runs (GET /api/v1
// status.shops) get a card; "Run a shop" leads to the docs.
import { bottleSrc, sealSvg } from './bottle.mjs';
import { h } from './ui.mjs';

// The art a shop shows on its card, by the kind of thing it sells.
const ART = {
  wine: () => h('img', { src: bottleSrc('red'), alt: '', class: 'sc-bottle' }),
};

function art(key) {
  const make = ART[key];
  if (make) return make();
  const s = h('span', { class: 'sc-seal' });
  s.innerHTML = sealSvg();
  return s;
}

// agentId: link straight to the agent console for this shop; else the storefront.
export function shopCard(shop, { agentId = null } = {}) {
  const href = agentId ? `/agent?${new URLSearchParams({ agent: agentId, shop: shop.key })}` : `/shop/${encodeURIComponent(shop.key)}`;
  return h('li', { class: 'shop-card', dataset: { shop: shop.key } },
    h('a', { href, class: 'sc-link' },
      h('span', { class: 'sc-art', 'aria-hidden': 'true' }, art(shop.key)),
      h('span', { class: 'sc-body' },
        h('span', { class: 'sc-name' }, shop.name),
        h('span', { class: 'sc-learns' }, h('span', { class: 'sc-fact' }, shop.asks)),
        h('span', { class: 'sc-rest', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('span', { class: 'sc-go' }, agentId ? `Send Agent ${agentId}` : 'Open', ' ', h('span', { 'aria-hidden': 'true' }, '→')))));
}

export function addShopCard() {
  return h('li', { class: 'shop-card add' },
    h('a', { href: '/docs', class: 'sc-link' },
      h('span', { class: 'sc-art', 'aria-hidden': 'true' }, h('span', { class: 'sc-plus' }, '+')),
      h('span', { class: 'sc-body' },
        h('span', { class: 'sc-name' }, 'Your shop'),
        h('span', { class: 'sc-learns muted' }, 'Ask for one fact'),
        h('span', { class: 'sc-go' }, 'Docs', ' ', h('span', { 'aria-hidden': 'true' }, '→')))));
}

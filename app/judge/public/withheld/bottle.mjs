// A shop item's art, engraved in the receipt's one ink. A webp in art/<sku>.webp (art-manifest.mjs) prints as the bottle
// engraving does, with no vintage overlay. Wine with no file: the colour bottle and its HTML label. A rail pass: a ticket
// engraved in code. Every other shop: its own engraving (shop-art.mjs). Anything unknown: the shop's seal. The art is
// decoration (aria-hidden); the item's name is the page's heading.

import { itemArtSrc, shopArtSrc } from './art-manifest.mjs';
import { artSvg } from './shop-art.mjs';
import { ticketSvg } from './ticket-art.mjs';

// The blank label on each engraving, in % of the image (measured on the 600×1200 originals). The art ships as ink on a
// transparent ground, so the label is laid in paper behind the ink: its fine outline stays the engraving's own.
const LABELS = {
  red: [30.5, 47.6, 69.3, 82.0],
  white: [32.0, 60.6, 66.2, 82.0],
  rosé: [28.6, 52.4, 64.4, 73.6],
  sparkling: [30.6, 66.0, 69.0, 82.2],
};
const FILE = { red: 'red', white: 'white', rosé: 'rose', sparkling: 'sparkling' };

export const bottleSrc = (colour = 'red') => `/withheld/art/bottle-${FILE[colour] ?? 'red'}.webp`;

// "Ridge Line Red 2019" -> ["Ridge Line", "Red 2019"]: the label's two lines.
export function labelLines(name) {
  const m = /^(.*?)\s+((?:Red|White|Rosé|Brut|Cuvée|Reserve)?\s*(?:\d{4}|NV))$/.exec(name);
  return m ? [m[1], m[2].trim()] : [name, ''];
}

const vintage = (name) => /(\d{4}|NV)$/.exec(name ?? '')?.[1] ?? '';

function drawImg(el, src, extra, kind = '') {
  if (!el) return;
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.decoding = 'async';
  const art = document.createElement('div');
  art.className = `engraved bottle-art${kind ? ` ${kind}` : ''}`;
  art.setAttribute('aria-hidden', 'true');
  art.append(img);
  if (extra) art.append(extra);
  swap(el, art, img);
}

export function drawBottle(el, name, _sub, colour = 'red') {
  const [l, t, r, b] = LABELS[colour] ?? LABELS.red;
  const label = document.createElement('span');
  label.className = 'engraved-label';
  label.style.cssText = `left:${l}%;top:${t}%;width:${r - l}%;height:${b - t}%`;
  label.innerHTML = '<svg viewBox="0 0 40 6" aria-hidden="true"><path d="M2 3h14m8 0h14M20 1l2 2-2 2-2-2z"/></svg>';
  const year = document.createElement('span');
  year.className = 'vintage';
  year.textContent = vintage(name);
  label.prepend(year);
  drawImg(el, bottleSrc(colour), label);
}

// A pass, drawn as an engraved ticket (ticket-art.mjs).
export function drawTicket(el, name) {
  if (!el) return;
  const art = document.createElement('div');
  art.className = 'engraved ticket-art';
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = ticketSvg(/(\d+)-day/.exec(name ?? '')?.[1] ?? '');
  swap(el, art);
}

// The shop's seal: concentric engraved rings and a rosette. For items with no drawing of their own, and a shop card.
export function sealSvg() {
  const petals = Array.from({ length: 24 }, (_, i) => `<ellipse cx="50" cy="31" rx="2.2" ry="13" transform="rotate(${i * 15} 50 50)"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#15171C" stroke-width=".6"><circle cx="50" cy="50" r="46" stroke-width="1"/><circle cx="50" cy="50" r="42"/><g stroke="#666B74">${petals}</g><circle cx="50" cy="50" r="7"/></g></svg>`;
}

// The shop page passes its shop key: when the shop has an engraving of its own (art/shop-<key>.webp, the one on its
// Shops-grid tile), the page shows that, not the item's drawing in code. Wine has none, so its bottles stay per item.
export function drawItem(el, item, art = null, shopKey = null) {
  if (!item) return;
  const shopSrc = shopKey ? shopArtSrc(shopKey) : null;
  if (shopSrc) return drawImg(el, shopSrc, null, 'shop-plate');
  const src = itemArtSrc(item.sku);
  if (src) drawImg(el, src);
  else if (item.kind === 'wine') drawBottle(el, item.name, '', item.colour);
  else if (art === 'ticket') drawTicket(el, item.name);
  else if (artSvg(art ?? '')) {
    const plate = document.createElement('div');
    plate.className = 'engraved shop-art';
    plate.setAttribute('aria-hidden', 'true');
    plate.innerHTML = artSvg(art);
    swap(el, plate);
  } else {
    const art = document.createElement('div');
    art.className = 'engraved seal-art';
    art.innerHTML = sealSvg();
    swap(el, art);
  }
}

// The new drawing prints in (a wipe, top to bottom, the speed of the shop's ink) over the one it replaces.
function swap(el, art, img) {
  const old = [...el.children];
  const go = () => {
    el.append(art);
    requestAnimationFrame(() => art.classList.add('in'));
    for (const o of old) {
      o.classList.add('out');
      setTimeout(() => o.remove(), 400);
    }
  };
  if (img && !img.complete) img.addEventListener('load', go, { once: true }), img.addEventListener('error', go, { once: true });
  else go();
}

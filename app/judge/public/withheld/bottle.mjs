// A shop item's art, engraved in the receipt's one ink. Wine: the Grok Imagine steel engravings (design/assets/prompts.md,
// A-1 to A-4), one per colour, with the vintage set on the blank label in HTML. A rail pass: a ticket engraved in code.
// Anything else: the shop's seal. The art is decoration (aria-hidden); the item's name is the page's heading.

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

export function drawBottle(el, name, _sub, colour = 'red') {
  if (!el) return;
  const [l, t, r, b] = LABELS[colour] ?? LABELS.red;
  const img = document.createElement('img');
  img.src = bottleSrc(colour);
  img.alt = '';
  img.decoding = 'async';
  const label = document.createElement('span');
  label.className = 'engraved-label';
  label.style.cssText = `left:${l}%;top:${t}%;width:${r - l}%;height:${b - t}%`;
  label.innerHTML = '<svg viewBox="0 0 40 6" aria-hidden="true"><path d="M2 3h14m8 0h14M20 1l2 2-2 2-2-2z"/></svg>';
  const year = document.createElement('span');
  year.className = 'vintage';
  year.textContent = vintage(name);
  label.prepend(year);
  const art = document.createElement('div');
  art.className = 'engraved bottle-art';
  art.setAttribute('aria-hidden', 'true');
  art.append(img, label);
  swap(el, art, img);
}

// A pass, drawn as an engraved ticket: guilloche bands, a perforated stub, the days as its one numeral.
export function drawTicket(el, name) {
  if (!el) return;
  const days = /(\d+)-day/.exec(name ?? '')?.[1] ?? '';
  const waves = Array.from({ length: 9 }, (_, n) => {
    const y = 34 + n * 3.2;
    const pts = Array.from({ length: 41 }, (_, i) => `${(20 + i * 4.5).toFixed(1)},${(y + Math.sin(i * 0.55 + n * 0.7) * 2.4).toFixed(2)}`);
    return `<polyline points="${pts.join(' ')}"/>`;
  }).join('');
  const holes = Array.from({ length: 13 }, (_, i) => `<circle cx="168" cy="${14 + i * 7.4}" r="1.3"/>`).join('');
  const art = document.createElement('div');
  art.className = 'engraved ticket-art';
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = `<svg viewBox="0 0 220 120"><g fill="none" stroke="#15171C" stroke-width=".5">
    <rect x="6" y="6" width="208" height="108" rx="8" stroke-width="1"/><rect x="11" y="11" width="198" height="98" rx="5"/>
    <g stroke="#666B74">${waves}</g></g><g fill="#15171C">${holes}</g>
    <text x="192" y="72" text-anchor="middle" font-size="30" font-family="Source Serif 4, Georgia, serif" fill="#15171C">${days}</text>
    <text x="192" y="88" text-anchor="middle" font-size="7" letter-spacing="1.5" fill="#666B74">DAYS</text></svg>`;
  swap(el, art);
}

// The shop's seal: concentric engraved rings and a rosette. For items with no drawing of their own, and a shop card.
export function sealSvg() {
  const petals = Array.from({ length: 24 }, (_, i) => `<ellipse cx="50" cy="31" rx="2.2" ry="13" transform="rotate(${i * 15} 50 50)"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#15171C" stroke-width=".6"><circle cx="50" cy="50" r="46" stroke-width="1"/><circle cx="50" cy="50" r="42"/><g stroke="#666B74">${petals}</g><circle cx="50" cy="50" r="7"/></g></svg>`;
}

export function drawItem(el, item) {
  if (!item) return;
  if (item.kind === 'wine') drawBottle(el, item.name, '', item.colour);
  else if (item.kind === 'pass') drawTicket(el, item.name);
  else {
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

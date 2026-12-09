// One engraving per shop, drawn in code in the receipt's one ink: an outline in ink, hatching in grey, a double ring.
// Wine is the Grok Imagine bottle engravings (bottle.mjs) and the rail pass is its ticket; every other shop is here.
// The art is decoration (aria-hidden): the shop's name is the heading.

let uid = 0;

const rays = (cx, cy, from, to, n, jitter = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  const r2 = to - (i % 2 ? jitter : 0);
  return `M${(cx + Math.cos(a) * from).toFixed(1)} ${(cy + Math.sin(a) * from).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
}).join('');

const dots = (cx, cy, r, n, size = 1.4) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  const x = cx + Math.cos(a) * r;
  const y = cy + Math.sin(a) * r;
  return `M${(x - size).toFixed(1)} ${y.toFixed(1)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0-${size * 2} 0Z`;
}).join('');

const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0-${r * 2} 0Z`;

const checks = () => {
  let d = '';
  for (let row = 0; row < 4; row += 1) for (let col = 0; col < 6; col += 1) if ((row + col) % 2 === 0) d += `M${28 + col * 8} ${16 + row * 8}h8v8h-8Z`;
  return d;
};

// Each motif draws in a 100 × 100 box with S (hatched solid), O (paper, outlined) and P (a fine line).
const MOTIFS = {
  decanter: ({ S, O, P }) => S('M44 12h12l2 11H42Z') + S('M42 23h16v11c9 3 16 11 16 22v22c0 3-2 5-5 5H31c-3 0-5-2-5-5V56c0-11 7-19 16-22Z') + O('M31 58h38v16H31Z') + P('M42 34h16M35 64h30M35 68h30'),
  pint: ({ S, O, P }) => S('M33 28h34l-4 52c0 3-2 5-5 5H42c-3 0-5-2-5-5Z') + O('M30 28c0-7 5-10 10-8 3-5 12-5 15 0 6-2 15 1 15 8Z') + P('M36 44h28M44 54v14M52 50v20M60 56v12'),
  cigars: ({ S, O, P }) => `<g transform="rotate(-26 50 50)">${S('M14 38h60a5 5 0 0 1 0 12H14a6 6 0 0 1 0-12Z')}${O('M56 38h7v12h-7Z')}${S('M20 56h56a5 5 0 0 1 0 12H20a6 6 0 0 1 0-12Z')}${O('M58 56h7v12h-7Z')}</g>` + P('M76 26c-5 4 5 7 0 11s5 7 0 11'),
  apple: ({ S, O, P }) => S('M50 36c-10-9-28-4-28 15 0 18 12 32 21 32 3 0 5-1 7-1s4 1 7 1c9 0 21-14 21-32 0-19-18-24-28-15Z') + P('M50 36c0-8 2-13 6-17M31 52c0-6 3-9 7-11') + O('M54 26c6-8 14-6 17-4-3 7-11 9-17 4Z'),
  knife: ({ S, O, P }) => `<g transform="rotate(-18 50 50)">${S('M8 47h30v12H10a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z')}${S('M38 45h38c9 0 14 6 15 13-8 7-19 9-29 9H38Z')}${P('M42 52h42M16 53h.1M24 53h.1M32 53h.1')}</g>`,
  burst: ({ S, P }) => P(rays(50, 42, 8, 32, 16, 8)) + P(rays(50, 42, 4, 6, 8)) + S('M46 68h8l2 18H44Z') + P(`${rays(24, 70, 3, 9, 8)}${rays(78, 66, 3, 9, 8)}`),
  dagger: ({ S, O, P }) => S('M50 10l8 11v35H42V21Z') + P('M50 14v42') + S('M30 56h40v7H30Z') + O('M46 63h8v17h-8Z') + S(circle(50, 86, 5)) + P('M46 69h8M46 74h8'),
  pad: ({ S, O, P }) => S('M28 36h44c10 0 17 10 19 24l3 15c1 6-6 9-10 5L72 66H28L16 80c-4 4-11 1-10-5l3-15c2-14 9-24 19-24Z') + P('M34 46v14M27 53h14') + O(circle(66, 47, 3.4)) + O(circle(74, 54, 3.4)) + O(circle(58, 54, 3.4)),
  sim: ({ S, O, P }) => S('M28 14h30l16 16v56H28Z') + O('M38 46h24v24H38Z') + P('M38 54h24M38 62h24M50 46v24'),
  car: ({ S, O, P }) => S('M8 66V56q0-4 4-5l14-3 12-12q2-2 5-2h24q3 0 5 2l10 12 8 3q4 1 4 5v10Z') + O('M40 46l8-9h18l9 9Z') + O(circle(28, 66, 9)) + O(circle(74, 66, 9)) + P('M8 58h8M90 58h-6M52 37v9'),
  van: ({ S, O, P }) => S('M8 26h60q10 0 15 10l7 14q2 3 2 6v12H8Z') + O('M14 32h14v14H14ZM32 32h14v14H32ZM50 32h10v14H50ZM68 32h8l6 12H68Z') + O(circle(28, 66, 9)) + O(circle(74, 66, 9)) + P('M14 22h48M8 54h74'),
  moto: ({ S, O, P }) => O(circle(24, 66, 13)) + O(circle(78, 66, 13)) + S('M38 40h22l10 12H34Z') + S('M22 42h14v6H22Z') + O('M42 54h20v12H42Z') + P('M78 66L66 36l-8-6M54 30h14M28 66h14') + P(circle(24, 66, 5) + circle(78, 66, 5)),
  sail: ({ S, P }) => S('M14 68h72l-11 14H27Z') + S('M47 12v52H22Z') + S('M54 24v40h24Z') + P('M50 10v58M8 90c5-3 10 3 15 0s10 3 15 0 10 3 15 0 10 3 15 0 10 3 15 0'),
  flag: ({ S, O, P }) => P('M24 12v76') + O('M26 16h48v32H26Z') + `<path d="${checks()}" fill="#15171C"/>` + S('M16 86h16v5H16Z'),
  engine: ({ S, O, P }) => S('M22 20h56q6 0 6 6v46H16V26q0-6 6-6Z') + O('M26 27h20v18H26ZM54 27h20v18H54Z') + O(circle(30, 60, 4.5)) + O(circle(70, 60, 4.5)) + S('M12 72h76v7H12Z') + P('M16 51h68'),
  bunk: ({ S, O, P }) => S('M14 20h5v66h-5ZM81 20h5v66h-5Z') + S('M19 34h62v9H19Z') + S('M19 62h62v9H19Z') + O('M22 28h14v6H22Z') + O('M22 56h14v6H22Z') + P('M70 43v19M63 43v19'),
  temple: ({ S, P }) => S('M10 40L50 14l40 26Z') + S('M18 44h9v30h-9ZM32 44h9v30h-9ZM46 44h9v30h-9ZM60 44h9v30h-9ZM74 44h9v30h-9Z') + S('M12 76h76v6H12ZM8 84h84v6H8Z') + P('M24 40h52'),
  bus: ({ S, O, P }) => S('M14 20h72q4 0 4 4v46H10V24q0-4 4-4Z') + O('M16 27h14v16H16ZM34 27h14v16H34ZM52 27h14v16H52ZM70 27h14v16H70Z') + P('M10 54h80') + O(circle(30, 72, 8)) + O(circle(70, 72, 8)),
  stones: ({ S, P }) => S('M26 78c0-6 10-10 24-10s24 4 24 10-10 10-24 10-24-4-24-10Z') + S('M33 64c0-5 8-9 17-9s17 4 17 9-8 9-17 9-17-4-17-9Z') + S('M40 51c0-4 5-7 10-7s10 3 10 7-5 7-10 7-10-3-10-7Z') + P('M43 34c-4-4 4-7 0-11M57 34c-4-4 4-7 0-11'),
  tower: ({ S, O, P }) => S('M43 88L50 42l7 46Z') + P('M45 74h10M47 62h10M48 52h8') + O(circle(50, 36, 4)) + P('M38 28c-6 5-6 14 0 19M62 28c6 5 6 14 0 19M30 20c-11 9-11 27 0 36M70 20c11 9 11 27 0 36'),
  ferry: ({ S, O, P }) => S('M8 62h84l-12 20H22Z') + S('M24 42h52v20H24Z') + O('M30 47h10v9H30ZM45 47h10v9H45ZM60 47h10v9H60Z') + S('M44 28h12v14H44Z') + P('M6 88c6-3 11 3 17 0s11 3 17 0 11 3 17 0 11 3 17 0 11 3 17 0'),
  clock: ({ S, O, P }) => S('M10 26h80q4 0 4 4v42q0 4-4 4H10q-4 0-4-4V30q0-4 4-4Z') + O(circle(35, 51, 17)) + P('M35 51v-10M35 51l8 5M62 42h22M62 51h22M62 60h14'),
  hills: ({ S, O, P }) => S('M4 80L34 34l20 28 12-16 30 34Z') + O(circle(78, 24, 8)) + P('M34 34l9 14M66 46l-5 8M4 86h92'),
  pine: ({ S, P }) => S('M50 12l22 32H60l16 22H24l16-22H28Z') + S('M46 66h8v14h-8Z') + S('M20 46l11 18H9Z') + S('M80 48l10 16H70Z') + P('M6 84h88'),
  fish: ({ S, O, P }) => S('M10 50c14-19 42-21 60-4l18-13v34L70 54C52 71 24 69 10 50Z') + O(circle(26, 47, 3.4)) + P('M36 38c5 8 5 17 0 25M46 35c4 10 4 20 0 30M56 36c3 8 3 17 0 25'),
  tent: ({ S, O, P }) => S('M6 80L50 18l44 62Z') + O('M50 42l16 38H34Z') + P('M50 18v-6M2 82h96M50 42v38'),
  passport: ({ S, O, P }) => S('M26 10h48q4 0 4 4v72q0 4-4 4H26q-4 0-4-4V14q0-4 4-4Z') + `<path d="${dots(50, 38, 15, 12, 1.5)}" fill="#15171C"/>` + O(circle(50, 38, 7)) + P('M34 70h32M38 76h24M50 31v14M43 38h14'),
  stamp: ({ S, O, P }) => S('M43 10h14v22H43Z') + S('M30 32h40q6 0 6 6v8H24v-8q0-6 6-6Z') + S('M20 46h60v9H20Z') + O(circle(46, 76, 14)) + P('M32 76h28M46 62v28'),
  'licence-card': ({ S, O, P }) => S('M16 30h68q4 0 4 4v32q0 4-4 4H16q-4 0-4-4V34q0-4 4-4Z') + O(circle(34, 46, 8)) + P('M48 40h26M48 48h20M24 60h52'),
  plane: ({ S, P }) => S('M8 48h34l16-20h8L58 48h24l8-8h8L90 56l8 8h-8l-8-8H58l8 20h-8L42 56H8Z') + P('M16 48h18'),
  renewal: ({ S, O, P }) => S('M30 16h40v68H30Z') + O('M38 28h24v10H38Z') + P('M38 48h24M38 56h18M38 64h14') + S('M58 58h8v14h-8Z'),
  papers: ({ S, O, P }) => S('M24 14h36l16 16v56H24Z') + O('M46 14v16h16') + P('M34 44h30M34 52h30M34 60h22M34 68h16'),
  seal: ({ S, O, P }) => S(circle(50, 50, 30)) + O(circle(50, 50, 18)) + P(circle(50, 50, 8) + 'M50 20v8M50 72v8M20 50h8M72 50h8'),
  gate: ({ S, O, P }) => S('M16 80V28h12v52ZM72 80V28h12v52ZM16 28h68v12H16Z') + O('M36 40h28v40H36Z') + P('M50 40v40M36 56h28'),
  mitid: ({ S, O, P }) => S('M32 18h36v64H32Z') + O('M40 32h20v18H40Z') + S(circle(50, 41, 4)) + P('M42 60h16M46 68h8'),
  cake: ({ S, O, P }) => S('M22 50h56v26H22Z') + O('M22 46h56v8H22Z') + P('M36 28v14M50 24v18M64 28v14') + S(circle(36, 26, 3)) + S(circle(50, 22, 3)) + S(circle(64, 26, 3)),
  leap: ({ S, O, P }) => O(circle(50, 54, 26)) + S('M36 16h8v12h-8ZM56 16h8v12h-8Z') + P('M50 38v16l12 8M30 54h40'),
  era: ({ S, P }) => S('M16 74h68v8H16Z') + S('M28 62h10v12H28ZM46 48h10v26H46ZM64 34h10v40H64Z') + P('M20 82V22h10'),
  ledger: ({ S, O, P }) => S('M22 14h56v72H22Z') + O('M22 14h12v72H22Z') + P('M42 30h26M42 42h26M42 54h26M42 66h16'),
};

export const ART_KEYS = Object.keys(MOTIFS);

// The shop's engraving as SVG text. `plate` adds the double ring.
export function artSvg(key, { plate = true } = {}) {
  const motif = MOTIFS[key];
  if (!motif) return '';
  uid += 1;
  const id = `hatch-${uid}`;
  const S = (d) => `<path d="${d}" fill="url(#${id})" stroke="#15171C" stroke-width="1" stroke-linejoin="round"/>`;
  const O = (d) => `<path d="${d}" fill="#FBFAF7" stroke="#15171C" stroke-width=".9" stroke-linejoin="round"/>`;
  const P = (d) => `<path d="${d}" fill="none" stroke="#15171C" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ring = plate ? '<circle cx="50" cy="50" r="48.5" fill="none" stroke="#15171C" stroke-width=".8"/><circle cx="50" cy="50" r="46" fill="none" stroke="#666B74" stroke-width=".4"/>' : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><pattern id="${id}" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 .5h2.2" stroke="#666B74" stroke-width=".45" fill="none"/></pattern></defs>${ring}${motif({ S, O, P })}</svg>`;
}

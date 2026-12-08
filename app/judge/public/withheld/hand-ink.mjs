// How the shop's hand writes on (design/system/DIRECTION.md §6). sigPath returns a filled outline, one closed piece per
// pen step, so it can't be dashed. Every piece is two circles joined by a quad, which holds the pen's centre and radius;
// we read those back, draw the centreline as a stroke, and use that stroke as a mask whose dash offset runs
// from the path's length to 0. The ink is revealed along the pen's own path, at the pen's own speed curve.

// [[x, y, radius]...] along the pen, from one sigPath outline.
export function centreline(d) {
  const pts = [];
  for (const piece of String(d).split('Z')) {
    const n = piece.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
    if (!n || n.length < 14) continue;
    // M p1 L p2 A br br 0 0 1 q2 L q1 A ar ar 0 0 1 p1: the centre of a step is the midpoint of its two edge points.
    if (!pts.length) pts.push([(n[0] + n[11]) / 2, (n[1] + n[12]) / 2, n[13]]);
    pts.push([(n[2] + n[9]) / 2, (n[3] + n[10]) / 2, n[4]]);
  }
  return pts;
}

// The svg contents for a hand that writes on: the outline revealed by a mask whose stroke is the centreline.
export function writingMarkup(d, id, { width, height }) {
  const pts = centreline(d);
  if (pts.length < 2) return `<path d="${d}"/>`;
  const pen = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const stroke = (2 * Math.max(...pts.map((p) => p[2])) + 1).toFixed(1);
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${width + 80}" height="${height + 80}">`
    + `<path class="ink-pen" pathLength="1" d="${pen}" style="fill:none;stroke:#fff;stroke-width:${stroke};stroke-linecap:round;stroke-linejoin:round"/></mask></defs>`
    + `<path d="${d}" mask="url(#${id})"/>`;
}

// The write-on plays only when the viewer watches the co-signature arrive. A receipt loaded later, a reduced-motion
// viewer and a refusal show the drawn state at once.
export const writesOn = ({ live = false, reduced = false, refused = false } = {}) => Boolean(live && !reduced && !refused);

// Draws one signer's mark for one payment. The signer's public key picks the letters and their shape,
// so a signer always writes in the same hand. The payment's signature bytes only change slant and pressure.
// Same inputs, same mark. The subpaths are in writing order.
function sigPath(keyHex, paymentSigHex, { x, ruleY, width, height, nib = 1 }) {
  const reader = hex => {
    const bytes = hex.match(/../g).map(h => parseInt(h, 16));
    let cursor = 0;
    const next = () => bytes[cursor++ % bytes.length];
    return { pick: n => next() % n, between: (lo, hi) => lo + (hi - lo) * next() / 255 };
  };
  const { pick, between } = reader(keyHex);
  const payment = reader(paymentSigHex);

  // Pen targets [x, y, turn]. Baseline 0, x-height 1. Positive turn curves left.
  const capitals = [
    [[0.1, 2.3, 0], [1.5, 3.3, -1.5], [0.75, 0.1, -0.5], [-0.5, -0.5, -1.2], [0.1, 0.5, -2.2], [1.7, 0.1, 0.9]],
    [[0, 0.2, 0], [0.8, 3.3, 0.35], [0.75, 0.1, 0.3], [1.75, 2.9, -0.4], [1.75, 0.1, 0.25], [2.4, 0.3, 1.1]],
    [[1.7, 2.7, 0], [0.9, 3.2, 1.6], [0.1, 1.2, 0.9], [1.1, 0, 1.5], [2.1, 0.7, 0.8]],
    [[0.7, 3, 0], [0.3, -0.3, 0.15], [0.1, 2.5, -0.7], [1.5, 3.1, -1.5], [0.6, 1.5, -1.9], [1.9, 0, 0.5], [2.4, 0.3, 1]],
  ];
  const letters = {
    e: [[0.95, 0.8, 0.9], [0.55, 1.1, 2.2], [0.75, 0, 1.6]],
    i: [[0.5, 1.1, 0.1], [0.7, 0, 0.9]],
    n: [[0.3, 1.05, -0.2], [0.4, 0, 0], [1.05, 1, -1.2], [1.25, 0, 0.5]],
    u: [[0.45, 1.05, 0.1], [0.75, 0, 1.1], [1.3, 1, 0.5], [1.45, 0, 0.8]],
    l: [[1.25, 2.7, 0.8], [0.75, 3.2, 2.4], [0.75, 0, 0.5]],
    g: [[0.6, 1, 0.8], [0.35, -1.6, -0.3], [-0.45, -1.9, -2.2], [1.3, 0.25, -0.5]],
  };
  const order = ['e', 'i', 'n', 'l', 'u', 'e', 'g', 'n'];

  const targets = capitals[pick(4)].map(([tx, ty, turn]) => [tx * 1.35, ty * 1.5, turn]);
  let pen = targets.at(-1)[0];
  const count = 3 + pick(3);
  let previous = '';
  for (let k = 0; k < count; k++) {
    let name = order[pick(8)];
    if (name === previous && 'lg'.includes(name)) name = 'e';
    previous = name;
    const tired = 1.1 - 0.75 * k / count;
    const spread = between(0.9, 1.25) * (1 + 0.9 * k / count);
    for (const [dx, dy, turn] of letters[name]) {
      targets.push([pen + dx * spread, dy * tired * between(0.85, 1.15), turn * between(0.8, 1.2)]);
    }
    pen = targets.at(-1)[0];
  }
  targets.push([pen + between(3, 4.5), between(0.4, 1.6), between(0.2, 0.9)]);
  const slant = between(0.2, 0.42);
  const climb = between(0.02, 0.07);

  const leans = [0, 1].map(() => slant + payment.between(-0.1, 0.1));
  const presses = [0, 1, 2, 3].map(() => payment.between(0.75, 1.15));
  const along = (values, t) => {
    const at = Math.min(t, 0.999) * (values.length - 1), k = Math.floor(at);
    const ease = (1 - Math.cos((at - k) * Math.PI)) / 2;
    return values[k] + (values[k + 1] - values[k]) * ease;
  };

  // Each stroke has a lognormal speed. Overlapping them rounds the joins the way a hand does.
  const skew = 0.22;
  const strokes = [];
  let start = 0;
  for (let k = 1; k < targets.length; k++) {
    const [ax, ay] = targets[k - 1], [bx, by, turn] = targets[k];
    const reach = Math.hypot(bx - ax, by - ay);
    const time = 0.8 + 0.12 * reach;
    strokes.push({
      reach: turn ? reach * turn / (2 * Math.sin(turn / 2)) : reach,
      heading: Math.atan2(by - ay, bx - ax), turn, start, time,
      mu: 3 * skew - Math.log((Math.exp(6 * skew) - 1) / time),
    });
    start += time * 0.43;
  }
  const end = start + 1.2;
  const step = 0.006;
  const points = [];
  let px = targets[0][0], py = targets[0][1];
  for (let t = 0; t < end; t += step) {
    let vx = 0, vy = 0;
    for (const s of strokes) {
      const local = t - s.start + Math.exp(s.mu - 3 * skew);
      if (local <= 0 || t < s.start || t > s.start + s.time * 1.6) continue;
      const z = (Math.log(local) - s.mu) / skew;
      const speed = s.reach * Math.exp(-z * z / 2) / (local * skew * Math.sqrt(2 * Math.PI));
      const progress = 1 / (1 + Math.exp(-1.702 * z));
      const angle = s.heading + s.turn * (progress - 0.5);
      vx += speed * Math.cos(angle);
      vy += speed * Math.sin(angle);
    }
    px += vx * step; py += vy * step;
    const v = Math.hypot(vx, vy);
    if (v < 0.02) continue;
    points.push([px, py, v, -vy / v]);
  }

  const reachRight = Math.max(...points.map(p => p[0]));
  for (const p of points) {
    const [ux, uy] = p;
    p[0] = ux + uy * along(leans, Math.max(0, ux) / reachRight);
    p[1] = uy + ux * climb;
  }

  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.max(...ys), bottom = Math.min(0, ...ys);
  const scale = Math.min(width / (Math.max(...xs) - left), height / (top - bottom));
  const baseline = Math.min(ruleY + 2 * nib, ruleY + 12 * nib + bottom * scale);
  let pressure = 0;
  const ink = points.map(([ux, uy, v, down], k) => {
    const wanted = (0.2 + 0.8 * Math.max(0, down)) / (1 + 0.05 * v);
    pressure += (wanted - pressure) * 0.06;
    const tail = Math.min(1, (points.length - k) / 90);
    const press = along(presses, k / points.length);
    return [x + (ux - left) * scale, baseline - uy * scale, nib * (1.3 + 5.6 * pressure * press) * (0.3 + 0.7 * tail)];
  });

  // One dot and one quad per step, all wound the same way, so overlaps fill solid.
  const f = n => n.toFixed(1);
  let d = '';
  for (let k = 1; k < ink.length; k++) {
    const [ax, ay, ar] = ink[k - 1], [bx, by, br] = ink[k];
    const a = Math.atan2(by - ay, bx - ax), nx = Math.sin(a), ny = -Math.cos(a);
    d += `M${f(ax + nx * ar)} ${f(ay + ny * ar)}L${f(bx + nx * br)} ${f(by + ny * br)}`
      + `A${f(br)} ${f(br)} 0 0 1 ${f(bx - nx * br)} ${f(by - ny * br)}`
      + `L${f(ax - nx * ar)} ${f(ay - ny * ar)}A${f(ar)} ${f(ar)} 0 0 1 ${f(ax + nx * ar)} ${f(ay + ny * ar)}Z`;
  }
  return d;
}

// Frame sequence of the shop's hand writing on, from the dev harness (two-hands.html). INTERNAL: a harness with a recorded
// payment's own keys. Frames at 0, 150, 300, 450, 600 ms (animations paused at that time) and 800 ms (played through),
// plus the static receipt; checks the 800 ms frame equals the static one.
//
//   PLAYWRIGHT_CORE=<playwright-core/index.mjs> node app/judge/public/dev/two-hands-frames.mjs <outDir>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? '/tmp/two-hands';
fs.mkdirSync(out, { recursive: true });
if (!process.env.PLAYWRIGHT_CORE) throw new Error('set PLAYWRIGHT_CORE to the path of playwright-core/index.mjs');
const { chromium } = await import(process.env.PLAYWRIGHT_CORE);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(PUBLIC, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/dev/two-hands.html`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const FRAMES = [0, 150, 300, 450, 600];
const report = {};
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const open = async (mode) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto(`${base}?mode=${mode}`);
    await page.waitForSelector('body[data-ready]');
    await page.waitForFunction(() => document.querySelectorAll('svg.hand path').length >= (new URLSearchParams(location.search).get('mode') === 'live' ? 1 : 2));
    return page;
  };
  const shot = (page, name) => page.locator('.receipt').screenshot({ path: path.join(out, `${name}-${w}.png`) });
  const buf = (page) => page.locator('.receipt').screenshot();
  for (const t of FRAMES) {
    const page = await open('live');
    if (t === 0 && !process.env.NO_PENDING) await shot(page, 'waiting');
    await page.evaluate((t) => {
      window.cosign();
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; }
    }, t);
    await page.waitForTimeout(50);
    await shot(page, `t${String(t).padStart(3, '0')}`);
    await page.close();
  }
  // The refusal in place: the same waiting receipt, refused at 0 and 180 ms (crossfade), settled.
  for (const t of [0, 180]) {
    const page = await open('live');
    await page.evaluate((t) => {
      window.refuse();
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; }
    }, t);
    await page.waitForTimeout(50);
    await shot(page, `refused-${String(t).padStart(3, '0')}`);
    await page.close();
  }
  const refused = await open('live');
  const height = () => refused.locator('.receipt').evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const heights = [await height()];
  // Real time: at no frame may the footer be visible while it still holds the paid placeholder, and the height must not move.
  await refused.evaluate(() => {
    window.__seen = [];
    const t0 = performance.now();
    const f = () => {
      const el = document.querySelector('.receipt');
      const foot = el.querySelector('.receipt-foot');
      const cs = getComputedStyle(foot);
      const visible = cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
      window.__seen.push({ paid: visible && /paid|0{6}/.test(foot.textContent), h: Math.round(el.getBoundingClientRect().height) });
      if (performance.now() - t0 < 1000) requestAnimationFrame(f);
    };
    f();
    window.refuse();
  });
  await refused.waitForTimeout(1100);
  const seen = await refused.evaluate(() => window.__seen);
  heights.push(await height());
  const flashes = seen.filter((x) => x.paid).length;
  // The refusal line may wrap to more lines than the waiting box held; nothing else changes the height, and no frame dips.
  const all = [...heights, ...seen.map((x) => x.h)];
  const stray = all.filter((x) => x !== heights[0] && x !== heights[1]);
  if (flashes || stray.length || heights[1] < heights[0]) throw new Error(`refusal at ${w}: ${flashes} frames showed the paid footer; heights ${[...new Set(all)]}`);
  report[`refusal-${w}`] = { paidFrames: flashes, waiting: heights[0], refused: heights[1], frames: seen.length };
  await shot(refused, 'refused');
  await refused.close();
  const live = await open('live');
  await live.evaluate(() => window.cosign());
  await live.waitForTimeout(1100);
  await shot(live, 't800');
  const liveBuf = await buf(live);
  const settled = await live.evaluate(() => ({ masks: document.querySelectorAll('mask').length, pending: document.querySelectorAll('.pending').length, writing: document.querySelectorAll('.writing').length }));
  const still = await open('static');
  await shot(still, 'static');
  const stillBuf = await buf(still);
  report[w] = { equalToStatic: liveBuf.equals(stillBuf), settled };
}
console.log(JSON.stringify(report));
await browser.close();
server.close();

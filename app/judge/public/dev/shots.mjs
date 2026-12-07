// FIXTURE SCREENSHOTS, INTERNAL ONLY (they show fixture data). Starts fixture-server.mjs in each mode, drives the page
// into every state at 1440x900, 768x1024 and 390x844, writes PNGs to $OUT (default /tmp/judge-shots) and prints the
// smallest rendered text per shot: page text (computed font size) and slip text (font size x the slip's scale).
//
//   node app/judge/public/dev/shots.mjs [state-filter]
//   BASE=http://127.0.0.1:4430 node app/judge/public/dev/shots.mjs initial   # against the builder's dev server
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.OUT ?? '/tmp/judge-shots';
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? '/Users/yuvraj/Projects/hackathon-hq/projects/trusted-agents-review/harness/node_modules/playwright-core/index.mjs');
const SIZES = [[1440, 900], [768, 1024], [390, 844]];
// [name, mode, holdAfter, button to press]
const STATES = [
  ['initial', 'live', '', null],
  ['mid-run', 'live', 'signed', 'owner'],
  ['accepted', 'live', '', 'owner'],
  ['refused', 'live', '', 'owner2'],
  ['consent-recorded', 'live', '', 'consent'],
  ['error', 'error', '', 'owner'],
  ['recorded-only', 'recorded', '', null],
  ['recorded-refused', 'recorded', '', 'owner2'],
  ['busy', 'busy', '', null],
];
const filter = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

const servers = new Map();
async function server(mode, hold) {
  if (process.env.BASE) return process.env.BASE;
  const key = `${mode}:${hold}`;
  if (!servers.has(key)) {
    const port = 4440 + servers.size;
    const child = spawn(process.execPath, [path.join(here, 'fixture-server.mjs'), String(port), mode, hold], { stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise((ok) => child.stdout.once('data', ok));
    servers.set(key, { child, url: `http://127.0.0.1:${port}` });
  }
  return servers.get(key).url;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const rows = [];
for (const [name, mode, hold, press] of STATES) {
  if (filter && !name.includes(filter)) continue;
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await page.goto(`${await server(mode, hold)}/judge`);
    await page.waitForFunction(() => document.getElementById('slip').dataset.drawn, null, { timeout: 15000 });
    if (press) {
      await page.click(press === 'consent' ? '[data-consent]' : `[data-run="${press}"]`);
      if (hold) await page.waitForFunction(() => document.getElementById('slip').dataset.drawn === 'held');
      else await page.waitForFunction(() => !document.getElementById('working').textContent && !document.querySelector('[data-run]:disabled[data-busy]'), null, { timeout: 20000 });
      await page.waitForTimeout(hold ? 400 : 1600);
    }
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, 0));
    const file = path.join(OUT, `${name}-${w}.png`);
    await page.screenshot({ path: file });
    await page.screenshot({ path: path.join(OUT, `${name}-${w}-full.png`), fullPage: true });
    const m = await page.evaluate(() => {
      const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('.visually-hidden'); };
      let page = { px: Infinity, text: '' };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !visible(el)) continue;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < page.px) page = { px, text: n.textContent.trim().slice(0, 40) };
      }
      const frame = document.getElementById('slip-frame');
      const doc = frame.contentDocument;
      const svg = doc.querySelector('svg');
      const outer = frame.getBoundingClientRect().width / frame.offsetWidth;
      const inner = svg.getBoundingClientRect().width / svg.width.baseVal.value;
      let slip = { px: Infinity, text: '' };
      for (const t of doc.querySelectorAll('text')) {
        if (!t.textContent.trim()) continue;
        const px = parseFloat(doc.defaultView.getComputedStyle(t).fontSize) * outer * inner;
        if (px < slip.px) slip = { px: Math.round(px * 10) / 10, text: t.textContent.trim().slice(0, 40) };
      }
      const headline = doc.querySelector('.headline');
      const hpx = headline ? parseFloat(doc.defaultView.getComputedStyle(headline).fontSize) * outer * inner : 0;
      const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
      const slipFonts = [...doc.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
      return { page, slip, headline: Math.round(hpx), scale: Math.round(outer * inner * 1000) / 1000, overflow: doc.documentElement.dataset.overflow || '',
        layout: document.documentElement.className, fonts: [...new Set(fonts)].join(','), slipFonts: [...new Set(slipFonts)].join(','),
        hScroll: document.documentElement.scrollWidth > innerWidth, firstButtonTop: Math.round(document.querySelector('[data-run]').getBoundingClientRect().top) };
    });
    rows.push({ name, w, ...m });
    console.log(`${name}-${w}: layout ${m.layout}, slip x${m.scale}, headline ${m.headline}px, smallest page ${m.page.px}px ("${m.page.text}"), smallest slip ${m.slip.px}px ("${m.slip.text}")${m.overflow ? `, OVERFLOW ${m.overflow}` : ''}${m.hScroll ? ', H-SCROLL' : ''}, button top ${m.firstButtonTop}, fonts [${m.fonts}] slip [${m.slipFonts}]`);
    await page.close();
  }
}
fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(rows, null, 2));
await browser.close();
for (const { child } of servers.values()) child.kill();

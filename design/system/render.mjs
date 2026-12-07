// Renders every mock in ./mocks to ./shots at 1440x900 and 390x844 with headless Chrome, and prints, per shot,
// the smallest rendered text (computed font size of any visible text node) and any horizontal overflow.
//   node design/system/render.mjs [name-filter]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? '/Users/yuvraj/Projects/hackathon-hq/projects/trusted-agents-review/harness/node_modules/playwright-core/index.mjs');
const SIZES = [[1440, 900], [390, 844]];
const filter = process.argv[2];
const mocks = fs.readdirSync(path.join(here, 'mocks')).filter((f) => f.endsWith('.html') && (!filter || f.includes(filter)));
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
for (const file of mocks) {
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(here, 'mocks', file));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const report = await page.evaluate(() => {
      const sizes = [];
      const distinct = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        if (!r.width || cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"]')) continue;
        sizes.push([parseFloat(cs.fontSize), n.textContent.trim().slice(0, 30)]);
        distinct.add(parseFloat(cs.fontSize));
      }
      sizes.sort((a, b) => a[0] - b[0]);
      const families = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
      return { sizes: [...distinct].sort((a, b) => b - a).join('/'), min: sizes[0], max: sizes.at(-1), overflowX: document.documentElement.scrollWidth - innerWidth, families: [...new Set(families)] };
    });
    const name = file.replace('.html', '');
    await page.screenshot({ path: path.join(here, 'shots', `${name}-${w}.png`) });
    if (process.env.FULL) await page.screenshot({ path: path.join(here, 'shots', `${name}-${w}-full.png`), fullPage: true });
    console.log(`${name}-${w}`.padEnd(32), 'min', report.min?.[0], JSON.stringify(report.min?.[1]), '| max', report.max?.[0], '| overflowX', report.overflowX, '| sizes', report.sizes, '|', report.families.join(','));
    await page.close();
  }
}
await browser.close();

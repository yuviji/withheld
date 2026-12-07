// STAND-IN SCREENSHOTS, INTERNAL ONLY: for the designer and the critic. Never put one in the README, the video or Devpost.
// Drives the stand-in (dev/standin.mjs) into every page state and writes /tmp/withheld-states/<state>-<width>.png,
// plus <state>-<width>.txt with the page text and where focus ended. Output stays outside the repo.
//
//   node dev/shots.mjs                 # every state at 1440, 768 and 390 wide
//   node dev/shots.mjs accepted hero   # only states whose name contains one of the words
//
// Needs playwright-core and Chrome. Set PLAYWRIGHT_CORE to its index.mjs and CHROME to the binary if the defaults don't resolve.
import fs from 'node:fs';
import { startStandin } from './standin.mjs';

const OUT = process.env.OUT ?? '/tmp/withheld-states';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const SIZES = [[1440, 900], [768, 1024], [390, 844]];

// [state, scenario, steps]: a step is a selector to click, or "wait:<ms>".
export const STATES = [
  ['first-load', 'active', []],
  ['signed-held', 'active', ['#sign']],
  ['discarded', 'active', ['#sign', '#discard']],
  ['accepted', 'active', ['#sign', '#send']],
  ['revoke-armed', 'active', ['#sign', '#revoke']],
  ['signed-then-revoked', 'hero', ['#sign', '#revoke', '#revoke-yes']],
  ['revoked-then-refused-hero', 'hero', ['#sign', '#revoke', '#revoke-yes', '#send']],
  ['accepted-then-revoked', 'active', ['#sign', '#send', '#revoke', '#revoke-yes']],
  ['revoked-first-load', 'revoked', []],
  ['terms-refusal', 'revoked', ['#sign']],
  ['wrong-wallet', 'wrong-wallet', ['#sign', '#send']],
  ['shared-wallet', 'shared-wallet', ['#sign', '#send']],
  ['bad-memo', 'bad-memo', ['#sign', '#send']],
  ['registry-down-on-send', 'registry-down', ['#sign', '#send']],
  ['registry-down-on-terms', 'registry-down-terms', ['#sign']],
  ['registry-read-error', 'status-error', []],
  ['broker-500-on-send', 'send-500', ['#sign', '#send']],
  ['revoke-failure', 'revoke-fails', ['#revoke', '#revoke-yes']],
  ['expired-held', 'expire-fast', ['#sign', 'wait:4500']],
  ['offline-refresh', 'offline-refresh', ['#refresh']],
];

async function loadChromium() {
  const specs = [process.env.PLAYWRIGHT_CORE, 'playwright-core', '/Users/yuvraj/Projects/hackathon-hq/projects/trusted-agents-review/harness/node_modules/playwright-core/index.mjs'];
  for (const spec of specs.filter(Boolean)) {
    try {
      const mod = await import(spec);
      return mod.chromium ?? mod.default.chromium;
    } catch {
      // try the next one
    }
  }
  throw new Error('playwright-core not found. Set PLAYWRIGHT_CORE to the path of its index.mjs.');
}

// Idle: no call in flight (Read again is enabled, every progress line is empty) and the slip has drawn.
async function idle(page) {
  await page.waitForTimeout(250);
  await page.waitForFunction(() => !document.getElementById('refresh').disabled
    && [...document.querySelectorAll('.busy')].every((b) => !b.textContent)
    && document.getElementById('slip').dataset.ready === '1'
    && [...document.querySelectorAll('.slip-box iframe.on')].every((f) => !['waiting', 'writing'].includes(f.contentDocument?.documentElement.dataset.ink)), null, { timeout: 30_000 });
}

const filters = process.argv.slice(2);
const chosen = STATES.filter(([state]) => !filters.length || filters.some((f) => state.includes(f)));
fs.mkdirSync(OUT, { recursive: true });
const chromium = await loadChromium();
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const standin = await startStandin();
try {
  for (const [state, scenario, steps] of chosen) {
    for (const [width, height] of SIZES) {
      await standin.scenario(scenario);
      // A Pacific browser clock on purpose: every time on the page must still read in CET.
      const context = await browser.newContext({ viewport: { width, height }, timezoneId: 'America/Los_Angeles', locale: 'en-US' });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
      page.on('dialog', (d) => { problems.push(`native dialog: ${d.message()}`); d.dismiss(); });
      const name = `${state}-${width}`;
      try {
        await page.goto(standin.url);
        await idle(page);
        for (const step of steps) {
          if (step.startsWith('wait:')) await page.waitForTimeout(Number(step.slice(5)));
          else await page.click(step);
          await idle(page);
        }
        await page.waitForTimeout(400); // the slip's cross-fade
        await page.screenshot({ path: `${OUT}/${name}.png` }); // the first screen, as a visitor sees it
        await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true });
        const focus = await page.evaluate(() => `${document.activeElement.tagName.toLowerCase()}${document.activeElement.id ? `#${document.activeElement.id}` : ''}`);
        const text = await page.evaluate(() => document.body.innerText);
        fs.writeFileSync(`${OUT}/${name}.txt`, `STAND-IN, internal only. scenario=${scenario} steps=${steps.join(' ') || '(none)'} focus=${focus}\n${problems.join('\n')}\n\n${text}\n`);
        console.log(`${name}.png  focus=${focus}${problems.length ? `  ${problems.join('; ')}` : ''}`);
        if (problems.length) process.exitCode = 1;
      } catch (err) {
        console.log(`${name}: FAILED ${err.message.split('\n')[0]}`);
        process.exitCode = 1;
      } finally {
        await context.close();
      }
    }
  }
} finally {
  standin.close();
  await browser.close();
}
console.log(`${chosen.length * SIZES.length} stand-in screenshots in ${OUT} (internal only)`);

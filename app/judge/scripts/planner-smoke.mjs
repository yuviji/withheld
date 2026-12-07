// One real plan from the deployed Grok planner (api/planner.py), signed the way the product function signs it.
//   node app/judge/scripts/planner-smoke.mjs --base https://<preview>.vercel.app ["instruction"]
// The signing key is derived from SH_ID_DEMO_AGENTS in the env file (WITHHELD_ENV_FILE, default the secrets folder's
// withheld-env.txt); a protected preview needs the bypass token (VERCEL_BYPASS, or ~/Projects/withheld/.secrets/
// vercel-bypass.txt). Neither value is printed. Prints the planner's answer, tokens and latency, then asks again to
// show the cache. Exit 1 unless Grok answered with a valid order.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { plannerKey, signRequest, validLines } from '../lib/product/grok-planner.mjs';
import { DEFAULT_SECRETS } from '../lib/product/identities.mjs';

const argv = process.argv.slice(2);
const at = argv.indexOf('--base');
const BASE = (at >= 0 ? argv[at + 1] : '').replace(/\/$/, '');
const instruction = argv.find((a, i) => a !== '--base' && argv[i - 1] !== '--base') ?? 'buy two whites for a dinner, nothing over 12 CCD each';
if (!/^https?:\/\//.test(BASE)) {
  console.error('usage: planner-smoke.mjs --base <deployment url> ["instruction"]');
  process.exit(2);
}
const envFile = process.env.WITHHELD_ENV_FILE ?? path.join(DEFAULT_SECRETS, 'withheld-env.txt');
const line = fs.readFileSync(envFile, 'utf8').split('\n').find((l) => l.startsWith('SH_ID_DEMO_AGENTS='));
if (!line) throw new Error(`no SH_ID_DEMO_AGENTS in ${envFile}`);
const key = plannerKey(line.slice('SH_ID_DEMO_AGENTS='.length).trim());
const bypassFile = path.join(os.homedir(), 'Projects/withheld/.secrets/vercel-bypass.txt');
const bypass = process.env.VERCEL_BYPASS ?? (fs.existsSync(bypassFile) ? fs.readFileSync(bypassFile, 'utf8').trim() : '');
const protection = bypass ? { 'x-vercel-protection-bypass': bypass } : {};

const catalog = (await (await fetch(`${BASE}/shops/wine/catalog`, { headers: protection })).json()).items;
const limits = { perPaymentCcd: '25', perDayCcd: '60', spentTodayCcd: '0' };

async function ask() {
  const body = JSON.stringify({ instruction, catalog: catalog.map(({ sku, name, kind, colour, priceCcd }) => ({ sku, name, kind, colour, priceCcd })), limits });
  const ts = String(Date.now());
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/planner`, {
    method: 'POST', body,
    headers: { 'content-type': 'application/json', 'x-withheld-ts': ts, 'x-withheld-sig': signRequest(key, ts, body), ...protection },
  });
  const out = await res.json().catch(() => ({}));
  return { status: res.status, roundTripMs: Date.now() - t0, ...out };
}

const unsigned = await fetch(`${BASE}/api/planner`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', ...protection } });
console.log(JSON.stringify({ unsignedStatus: unsigned.status }));
const first = await ask();
console.log(JSON.stringify({ instruction, ...first }));
const again = await ask();
console.log(JSON.stringify({ again: { status: again.status, cached: again.cached, roundTripMs: again.roundTripMs } }));
const ok = unsigned.status === 401 && first.status === 200 && validLines(first.plan, catalog)?.length > 0;
console.log(ok ? 'PASS Grok planned a valid order' : 'FAIL');
process.exitCode = ok ? 0 : 1;

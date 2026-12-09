// Live: one test owner (the demo-adult identity: 1990-01-01, Germany) and one agent buy the cheapest item at each shop
// named on the command line, through the product's HTTP API on testnet (start the dev server first). A shop whose fact
// the owner holds must take the payment; one it doesn't must refuse without sending anything. Test CCD only.
//   node app/judge/scripts/market-pay.mjs [--base <url>] [--persona <id>] <shop-key>…
import { SHOP_CONFIGS } from '../lib/product/shops.mjs';

const argv = process.argv.slice(2);
const baseAt = argv.indexOf('--base');
const personaAt = argv.indexOf('--persona');
const BASE = (baseAt >= 0 ? argv[baseAt + 1] : 'http://127.0.0.1:4430').replace(/\/$/, '');
const persona = personaAt >= 0 ? argv[personaAt + 1] : 'adult';
const flagValue = (i) => argv[i - 1] === '--base' || argv[i - 1] === '--persona';
const shops = argv.filter((a, i) => a !== '--base' && a !== '--persona' && !flagValue(i));
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(300_000) });
  if (!(res.headers.get('content-type') ?? '').includes('ndjson')) return { status: res.status, body: await res.json() };
  const events = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
  return { status: res.status, events, done: events.at(-1)?.result };
};
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) failed += 1; };

const owner = (await call('POST', '/api/v1/owners/new', { body: { persona } })).done;
if (!owner?.ok) throw new Error(`owner: ${JSON.stringify(owner)}`);
const agent = (await call('POST', '/api/v1/agents', { token: owner.token, body: { perPaymentCcd: '30', perDayCcd: '300', fundCcd: '200' } })).done;
if (!agent?.ok) throw new Error(`agent: ${JSON.stringify(agent)}`);
const id = agent.agent.agentId;
console.log(`agent ${id}`);
for (const key of shops) {
  const items = SHOP_CONFIGS[key].catalog;
  const cheapest = [...items].sort((a, b) => Number(a.priceCcd) - Number(b.priceCcd))[0];
  const instruction = `buy 1 of ${cheapest.name}`;
  const run = async (body) => (await call('POST', `/api/v1/agents/${id}/run`, { token: owner.token, body: { shop: key, ...body } })).done;
  if (key === shops[0]) await new Promise((r) => setTimeout(r, 20_000));
  const first = await run({ instruction });
  if (!first) { check(false, `${key}: the run gave no result`); continue; }
  if (first.outcome !== 'waiting') { check(false, `${key}: expected the shop to ask for its fact, got ${first.outcome} ${first.line}`); continue; }
  // A just-made agent can take a few seconds to show in the registry reads: an unread check (ok: null) is retried.
  let approved;
  for (let tries = 0; tries < 6; tries += 1) {
    approved = (await call('POST', '/api/v1/requests/approve', { token: owner.token, body: { request: first.request.token } })).body;
    if (approved.status === 'approved' || !(approved.checks ?? []).some((c) => c.ok === null)) break;
    await new Promise((r) => setTimeout(r, 15_000));
  }
  if (approved.status !== 'approved') {
    check(!approved.grant && approved.status === 'refused', `${key}: the owner can’t prove “${first.request.asks}”, so the shop doesn’t take it (${approved.line})`);
    continue;
  }
  const paid = await run({ resume: first.request.token, answer: approved.answer, grant: approved.grant.token });
  check(paid.outcome === 'accepted' && Boolean(paid.tx?.hash), `${key}: ${cheapest.name} ${cheapest.priceCcd} CCD, “${paid.receipt?.slipLine ?? paid.line}” ${paid.tx?.ccdexplorer ?? ''}`);
}
process.exit(failed ? 1 : 0);

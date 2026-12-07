// Submit <role>.idreq.json to the Concordium Test IDP without a browser, and save the resulting code_uri.
// Attributes are fictional. The Test IDP does no KYC; it exists for testnet only.
// A role's own attributes override COMMON.
import { proxyOk, readSecret, roleArg, writeSecret, IP_IDENTITY } from './lib.mjs';

const ATTRIBUTES = {
  agent: { firstName: 'Testy', lastName: 'Agent' },
  sponsor: { firstName: 'Testy', lastName: 'Sponsor' },
  owner: { firstName: 'Testy', lastName: 'Owner' },
  // 18 but not 21 during the event (Dec 2026): passes an 18+ rule, cannot prove 21+.
  owner2: { firstName: 'Testy', lastName: 'Younger', dob: '20080315' },
  // The product deploy's own identities, so the deploy holds no seed behind a judge agent (#1799, #1849) or its owner.
  'demo-adult': { firstName: 'Testy', lastName: 'Adult' },
  'demo-born2008': { firstName: 'Testy', lastName: 'Junior', dob: '20080315' },
  'demo-agents': { firstName: 'Testy', lastName: 'Agents' },
};
const COMMON = { dob: '19900101', countryOfResidence: 'DE', nationality: 'DE', expiry: '2036-12' };
const REDIRECT_URI = 'http://localhost/cb';

const role = roleArg();
const dryRun = process.argv.includes('--form');
if (!ATTRIBUTES[role]) throw new Error(`no fictional attributes defined for ${role}`);
const secret = readSecret(`${role}.json`);
if (secret.codeUri && !dryRun) {
  console.log(`${role}: already submitted; run 02-fetch-identity.mjs`);
  process.exit(0);
}

const provider = (await proxyOk('/v1/ip_info')).find((p) => p.ipInfo.ipIdentity === IP_IDENTITY);
const start = new URL(provider.metadata.issuanceStart);
start.search = new URLSearchParams({
  response_type: 'code',
  redirect_uri: REDIRECT_URI,
  scope: 'identity',
  state: JSON.stringify({ idObjectRequest: readSecret(`${role}.idreq.json`) }),
});

const get = (url) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
const locationOf = async (res, from) => {
  const location = res.headers.get('location');
  if (!location) throw new Error(`${from} -> ${res.status} without redirect: ${(await res.text()).slice(0, 500)}`);
  return location;
};

const formUrl = new URL(await locationOf(await get(start), 'issuanceStart'), start);
if (formUrl.hostname !== 'id-verifier.testnet.concordium.com') throw new Error(`unexpected form host ${formUrl.hostname}`);
const html = await (await get(formUrl)).text();
if (dryRun) {
  console.log(html.match(/<form[^>]*>|<(?:input|select)[^>]*>/g)?.map((t) => t.replace(/value="[^"]{40,}"/, 'value="<long>"')).join('\n') ?? html.slice(0, 2000));
  process.exit(0);
}

// Start from the form's own hidden fields, then fill in the fictional person.
const fields = {};
for (const tag of html.match(/<input[^>]*type="hidden"[^>]*>/g) ?? []) {
  const name = tag.match(/name="([^"]*)"/)?.[1];
  if (name) fields[name] = tag.match(/value="([^"]*)"/)?.[1] ?? '';
}
if (!fields.id_cred_pub) throw new Error(`form has no id_cred_pub field; hidden fields: ${Object.keys(fields)}`);
Object.assign(fields, COMMON, ATTRIBUTES[role]);

const submit = await fetch(new URL('/api/submit', formUrl), {
  method: 'POST',
  redirect: 'manual',
  body: new URLSearchParams(fields),
  signal: AbortSignal.timeout(30_000),
});
let next = new URL(await locationOf(submit, 'POST /api/submit'), formUrl);
for (let hop = 0; hop < 5 && next.hostname !== 'localhost'; hop++) {
  if (!next.hostname.endsWith('.testnet.concordium.com')) throw new Error(`unexpected redirect to ${next.hostname}`);
  next = new URL(await locationOf(await get(next), next.pathname), next);
}

const result = new URLSearchParams(next.hash.slice(1));
const codeUri = result.get('code_uri');
if (!codeUri) throw new Error(`no code_uri in final redirect: ${next.hash}`);
writeSecret(`${role}.json`, { ...secret, codeUri });
console.log(`${role}: identity request accepted, code_uri saved`);

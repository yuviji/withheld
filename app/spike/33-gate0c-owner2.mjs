// Gate 0c: a fictional owner who is 18 but not 21 really cannot prove "21 or older" to the wine shop.
// owner2 is a second Test IDP identity (01b-issue-identity.mjs). Every presentation goes to Concordium's hosted
// testnet verifier. Sends no transactions, spends no CCD. Prints PASS/FAIL and verbatim refusals, never an attribute value.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { EU_MEMBERS } from '@concordium/web-sdk'; // keep first: the subpath entrypoints crash on a circular import otherwise
import { canProveCredentialStatement } from '@concordium/web-sdk/web3-id';
import { CRED_NUMBER, proxyOk, readSecret } from './lib.mjs';
import {
  challengeFor, errorOf, hostedVerify, merchantDecision, prover, statementOf,
} from './zk.mjs';

const OUT_DIR = process.env.OUT_DIR ?? fs.mkdtempSync(`${tmpdir()}/gate0c-`);
const RUNS = Number(process.env.RUNS ?? 3);
const AGENT_TOKEN_ID = 1799; // only hashed into challenges; nothing is read from or written to the registry
const EEA = [...EU_MEMBERS, 'IS', 'LI', 'NO'];
const pt = () => new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', hour12: false });

const globalContext = (await proxyOk('/v0/global')).value;
function holder(role) {
  const { seedHex, credId, credNumber = CRED_NUMBER } = readSecret(`${role}.json`);
  const idObject = readSecret(`${role}.identity.json`).value;
  return { role, credId, attributes: idObject.attributeList.chosenAttributes, prove: prover({ seedHex, idObject, credId, credNumber, globalContext }) };
}
const owner = holder('owner');
const owner2 = holder('owner2');

const WINE = { merchant: 'demo-wine-shop', build: (b) => b.addMinimumAge(21) };
const ADULT = { merchant: 'demo-18-shop', build: (b) => b.addMinimumAge(18) };
const RAIL = { merchant: 'demo-rail-pass', build: (b) => b.addMembership('countryOfResidence', EEA) };
// The wine shop's challenge, answered with the 18+ statement owner2 can prove.
const ADULT_AT_WINE = { merchant: WINE.merchant, build: ADULT.build };

const rows = [];
function check(section, ok, label) {
  rows.push({ section, ok, label });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${section}  ${label}`);
  if (!ok) process.exitCode = 1;
}
let saved = 0;
const save = (name, json) => fs.writeFileSync(`${OUT_DIR}/${String(saved += 1).padStart(2, '0')}-${name}.json`, json);

// One payment attempt: the shop picks a fresh challenge, the holder proves `build`, the shop checks against what it asked (`asked`).
async function attempt(h, { merchant, build }, asked = build) {
  const challenge = challengeFor(merchant, AGENT_TOKEN_ID, randomBytes(16).toString('hex'));
  const statement = statementOf(asked);
  const t = performance.now();
  let presentation;
  const proverError = errorOf(() => { presentation = h.prove(challenge, build).toString(); });
  const proveMs = performance.now() - t;
  if (proverError) return { challenge, statement, proverError, proveMs, outcome: `prover threw: ${proverError}` };
  save(`${h.role}-${merchant}`, presentation);
  const verified = await hostedVerify(presentation);
  const decision = merchantDecision(verified, { challenge, statement });
  return { challenge, statement, presentation, verified, proveMs, decision, outcome: `verifier ${verified.status === 200 ? '200 (valid)' : `${verified.status} ${verified.text}`}; shop ${decision}` };
}
async function repeat(h, policy, asked) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await attempt(h, policy, asked));
  return runs;
}
const outcomes = (runs) => [...new Set(runs.map((r) => (r.decision === 'accepted' ? 'accepted' : r.outcome)))];

console.log(`start ${pt()} PT; RUNS=${RUNS}; out ${OUT_DIR}`);
console.log(`attributes (owner2): ${Object.keys(owner2.attributes).join(', ')}`);

// 1. The SDK's own local check, the one a wallet runs before it offers to prove.
const wineStatement = statementOf(WINE.build);
const canOwner2 = canProveCredentialStatement({ statement: wineStatement }, owner2.attributes);
const canOwner = canProveCredentialStatement({ statement: wineStatement }, owner.attributes);
check('a', canOwner2 === false && canOwner === true, `canProveCredentialStatement(21+): owner2 ${canOwner2}, owner ${canOwner}`);

// 2. owner2 asked for 21+ by the wine shop, proved anyway (getVerifiablePresentation has no local check).
{
  const runs = await repeat(owner2, WINE);
  const all = outcomes(runs);
  check('a', runs.every((r) => r.decision !== 'accepted'), `owner2, 21+ at the wine shop, forced past the local check: ${RUNS} runs: ${all.join(' / ')}`);
}

// 3. owner2's honest 18+ proof, offered to the wine shop that asked for 21+.
{
  const runs = await repeat(owner2, ADULT_AT_WINE, WINE.build);
  check('a', runs.every((r) => r.verified?.status === 200 && r.decision === 'refused: not the statement we asked for'),
    `owner2, a valid 18+ proof sent to the 21+ wine shop: ${RUNS} runs: ${outcomes(runs).join(' / ')}`);
}

// 4. owner2's valid 18+ proof with its statement rewritten to the 21+ bounds after proving.
{
  const outs = [];
  for (let i = 0; i < RUNS; i += 1) {
    const r = await attempt(owner2, ADULT_AT_WINE, WINE.build);
    const forged = JSON.parse(r.presentation);
    const [atomic] = forged.verifiableCredential[0].credentialSubject.statement;
    const [wineAtomic] = r.statement;
    atomic.lower = wineAtomic.lower;
    atomic.upper = wineAtomic.upper;
    const v = await hostedVerify(JSON.stringify(forged));
    outs.push({ status: v.status, text: v.text, decision: merchantDecision(v, { challenge: r.challenge, statement: r.statement }) });
  }
  const all = [...new Set(outs.map((o) => `verifier ${o.status} ${o.text}; shop ${o.decision}`))];
  check('a', outs.every((o) => o.status === 400), `owner2's 18+ proof, statement rewritten to 21+ after proving: ${RUNS} runs: ${all.join(' / ')}`);
}

// 5. The same identity passes rules it really meets, and the original owner still passes 21+.
for (const [section, h, policy, label] of [
  ['b', owner2, ADULT, 'owner2, 18+'],
  ['c', owner2, RAIL, 'owner2, resident in the EU/EEA'],
  ['d', owner, WINE, 'owner, 21+ at the wine shop'],
]) {
  const runs = await repeat(h, policy);
  check(section, runs.every((r) => r.decision === 'accepted'), `${label}: ${RUNS} runs: ${outcomes(runs).join(' / ')}`);
  // Country codes appear in the rail pass's own EEA list; that is the public policy, not a leak.
  const listed = policy === RAIL ? ['countryOfResidence', 'nationality'] : [];
  const leaks = runs.flatMap((r) => Object.entries(h.attributes)
    .filter(([k, v]) => !listed.includes(k) && r.presentation?.includes(`"${v}"`)).map(([k]) => k));
  check(section, leaks.length === 0, `${label}: attribute values in the presentation: ${[...new Set(leaks)].join(', ') || 'none'}`);
  if (section === 'd' || section === 'b') {
    const did = JSON.parse(runs[0].verified.text).credentialStatements[0].id;
    check(section, did.endsWith(h.credId), `${label}: verifier names the holder's own account credential (${did})`);
  }
}

fs.writeFileSync(`${OUT_DIR}/summary.json`, JSON.stringify({ rows }, null, 1));
console.log(`${rows.filter((r) => r.ok).length}/${rows.length} PASS; end ${pt()} PT; proofs and summary in ${OUT_DIR}`);

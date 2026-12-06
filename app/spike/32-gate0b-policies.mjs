// Gate 0b: which Concordium ID statements can an agent's owner prove to merchants with different policies?
// Every presentation goes to Concordium's hosted testnet verifier. Sends no transactions, spends no CCD.
// Prints PASS/FAIL per check and never an attribute value. Proofs go to $OUT_DIR (default: new dir under /tmp).
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { AttributesKeys, EU_MEMBERS } from '@concordium/web-sdk'; // keep first: the subpath entrypoints crash on a circular import otherwise
import { IdStatementBuilder } from '@concordium/web-sdk/id';
import { AccountStatementBuild, IDENTITY_SUBJECT_SCHEMA } from '@concordium/web-sdk/web3-id';
import { CRED_NUMBER, proxyOk, readSecret } from './lib.mjs';
import { errorOf, hostedVerify, prover } from './zk.mjs';

const OUT_DIR = process.env.OUT_DIR ?? fs.mkdtempSync(`${tmpdir()}/gate0b-`);
const RUNS = Number(process.env.RUNS ?? 5);
const AGENT_TOKEN_ID = 1799; // only hashed into challenges; nothing is read from or written to the registry
const EEA = [...EU_MEMBERS, 'IS', 'LI', 'NO'];
const DEMO_SANCTIONS = ['KP', 'IR', 'SY', 'CU', 'RU', 'BY']; // a demo list, not a legal sanctions screen

const globalContext = (await proxyOk('/v0/global')).value;
function holder(label, accountFile, identityFile) {
  const account = readSecret(`${accountFile}.json`);
  const { seedHex } = readSecret(`${identityFile}.json`);
  const idObject = readSecret(`${identityFile}.identity.json`).value;
  const credNumber = account.credNumber ?? CRED_NUMBER;
  return {
    label, idObject, credId: account.credId, prove: prover({ seedHex, idObject, credId: account.credId, credNumber, globalContext }),
  };
}
const owner = holder('owner identity, account credential 0', 'owner', 'owner');
const ownerAttributes = owner.idObject.attributeList.chosenAttributes;
const holders = [
  owner,
  holder('owner identity, account credential 7 (gate0-owner)', 'gate0-owner', 'owner'),
  holder('agent identity', 'agent', 'agent'),
  holder('sponsor identity', 'sponsor', 'sponsor'),
];

const rows = [];
function check(section, ok, label) {
  rows.push({ section, ok, label });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${section}  ${label}`);
  if (!ok) process.exitCode = 1;
}

const challengeFor = (merchantId, agentTokenId, nonce) => createHash('sha256')
  .update(JSON.stringify([merchantId, String(agentTokenId), nonce])).digest('hex');
// The prover sorts each statement's set, so a merchant compares sets as sets and objects by key.
const canonical = (v) => JSON.stringify(v, (key, x) => {
  if (key === 'set') return [...x].sort();
  return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x;
});
const statementOf = (build) => build(new AccountStatementBuild(IDENTITY_SUBJECT_SCHEMA)).getStatement();

// What a merchant must check: the verifier's 200 only says the presentation is valid, not that it answers this request.
function merchantDecision(verified, { challenge, statement }) {
  if (verified.status !== 200) return `refused: verifier ${verified.status}`;
  const answer = JSON.parse(verified.text);
  if (answer.challenge !== challenge) return 'refused: challenge is not ours';
  if (canonical(answer.credentialStatements?.[0]?.statement) !== canonical(statement)) return 'refused: not the statement we asked for';
  return 'accepted';
}

const values = (h) => Object.entries(h.idObject.attributeList.chosenAttributes);
const revealedIn = (presentation) => JSON.parse(presentation).verifiableCredential
  .flatMap((c) => c.credentialSubject.proof.proofValue).filter((p) => p.type === 'RevealAttribute').map((p) => p.attribute);
// Attribute names whose value appears anywhere in the presentation.
const leakedNames = (h, presentation) => values(h).filter(([, v]) => presentation.includes(`"${v}"`)).map(([k]) => k);

let saved = 0;
const save = (name, json) => fs.writeFileSync(`${OUT_DIR}/${String(saved += 1).padStart(2, '0')}-${name}.json`, json);

async function run(h, merchantId, build, name) {
  const challenge = challengeFor(merchantId, AGENT_TOKEN_ID, randomBytes(16).toString('hex'));
  let t = performance.now();
  let presentation;
  const proverError = errorOf(() => { presentation = h.prove(challenge, build).toString(); });
  const proveMs = performance.now() - t;
  if (proverError) return { challenge, proverError, proveMs };
  save(name, presentation);
  t = performance.now();
  const verified = await hostedVerify(presentation);
  const verifyMs = performance.now() - t;
  return { challenge, presentation, verified, proveMs, verifyMs, decision: merchantDecision(verified, { challenge, statement: statementOf(build) }) };
}

const POLICIES = [
  { key: 'a', name: '21+', merchant: 'demo-wine-shop', build: (b) => b.addMinimumAge(21) },
  { key: 'b', name: 'resident in the EU/EEA', merchant: 'demo-eu-data-api', build: (b) => b.addMembership('countryOfResidence', EEA) },
  {
    key: 'c', name: 'not resident in or national of a demo sanctions list', merchant: 'demo-exchange',
    build: (b) => b.addNonMembership('countryOfResidence', DEMO_SANCTIONS).addNonMembership('nationality', DEMO_SANCTIONS),
  },
  { key: 'd', name: 'reveal last name to the broker', merchant: 'demo-broker', build: (b) => b.revealAttribute('lastName') },
  {
    key: 'a+b+c', name: '21+, EU/EEA resident, nationality not on the demo list (one presentation)', merchant: 'demo-wine-shop',
    build: (b) => b.addMinimumAge(21).addMembership('countryOfResidence', EEA).addNonMembership('nationality', DEMO_SANCTIONS),
  },
];

// 0. Attribute names in each identity, never values.
for (const h of holders) console.log(`attributes (${h.label}): ${values(h).map(([k]) => k).join(', ')}`);

// a-d. Each policy for the owner, RUNS times, timed. The policy passes only if every run is accepted.
const timings = [];
const firstRun = {};
for (const p of POLICIES) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await run(owner, p.merchant, p.build, `owner-${p.key.replace(/\+/g, '')}`));
  firstRun[p.key] = runs[0];
  const decisions = [...new Set(runs.map((r) => r.proverError ?? r.decision))];
  check(p.key, decisions.length === 1 && decisions[0] === 'accepted', `${p.name}: ${RUNS} runs, ${decisions.join(' / ')}`);
  const leaks = [...new Set(runs.flatMap((r) => (r.presentation ? leakedNames(owner, r.presentation) : [])))];
  const allowed = p.key === 'd' ? ['lastName'] : [];
  const unexpected = leaks.filter((k) => !allowed.includes(k)
    // Country codes appear in the statement's own set; that is the public policy, not a leak.
    && !((k === 'countryOfResidence' || k === 'nationality') && /b|c/.test(p.key)));
  check(p.key, unexpected.length === 0, `${p.name}: attribute values in the presentation: ${leaks.join(', ') || 'none'}`);
  timings.push({ policy: `${p.key} ${p.name}`, prove: runs.map((r) => r.proveMs), verify: runs.map((r) => r.verifyMs), bytes: runs[0].presentation?.length });
}

// d. The broker reads the revealed value from the presentation (the verifier's answer does not echo it).
{
  const r = firstRun.d;
  const answer = JSON.parse(r.verified.text);
  const revealed = revealedIn(r.presentation);
  const ownerLast = ownerAttributes.lastName;
  check('d', revealed.length === 1 && revealed[0] === ownerLast, 'presentation carries exactly one revealed value, the owner\'s last name');
  check('d', !r.verified.text.includes(`"${ownerLast}"`), `verifier answer echoes the statement but not the revealed value (keys: ${Object.keys(answer)})`);
  const forged = JSON.parse(r.presentation);
  forged.verifiableCredential[0].credentialSubject.proof.proofValue[0].attribute = `${ownerLast}x`;
  const v = await hostedVerify(JSON.stringify(forged));
  check('d', v.status === 400, `revealed value edited after proving: verifier ${v.status} ${v.text}`);
}

// e. Challenge = sha256(JSON [merchant id, agent token id, payment nonce]).
{
  const r = firstRun.a;
  check('e', JSON.parse(r.verified.text).challenge === r.challenge, 'verifier echoes the wine shop\'s challenge');
  const broker = { challenge: challengeFor('demo-broker', AGENT_TOKEN_ID, randomBytes(16).toString('hex')), statement: statementOf(POLICIES[0].build) };
  const replay = await hostedVerify(r.presentation);
  check('e', replay.status === 200 && merchantDecision(replay, broker) === 'refused: challenge is not ours',
    `same presentation replayed to another merchant: verifier ${replay.status}, merchant ${merchantDecision(replay, broker)}`);
  const otherAgent = { challenge: challengeFor('demo-wine-shop', AGENT_TOKEN_ID + 1, randomBytes(16).toString('hex')), statement: statementOf(POLICIES[0].build) };
  check('e', merchantDecision(replay, otherAgent) === 'refused: challenge is not ours', `same presentation for another agent token id: merchant ${merchantDecision(replay, otherAgent)}`);
  const rebound = await hostedVerify(JSON.stringify({ ...JSON.parse(r.presentation), presentationContext: broker.challenge }));
  check('e', rebound.status === 400, `challenge rewritten to the other merchant's: verifier ${rebound.status} ${rebound.text}`);
}

// f. False or weaker claims: the prover refuses, the verifier rejects, or the merchant's own comparison refuses.
for (const [label, merchant, build, asked] of [
  ['age >= 60', 'demo-wine-shop', (b) => b.addMinimumAge(60)],
  ['resident in US', 'demo-us-shop', (b) => b.addMembership('countryOfResidence', ['US'])],
  ['nationality not in [DE] (false)', 'demo-exchange', (b) => b.addNonMembership('nationality', ['DE'])],
  ['date of birth in the empty range [x, x)', 'demo-matrix', (b) => b.addRange('dob', ownerAttributes.dob, ownerAttributes.dob)],
  ['18+ sent to the 21+ wine shop', 'demo-wine-shop', (b) => b.addMinimumAge(18), POLICIES[0].build],
]) {
  const r = await run(owner, merchant, build, 'false');
  let decision = r.proverError ? `prover refused: ${r.proverError}` : `prover made a proof; verifier ${r.verified.status} ${r.verified.text.slice(0, 80)}`;
  if (asked && r.verified) decision += `; merchant ${merchantDecision(r.verified, { challenge: r.challenge, statement: statementOf(asked) })}`;
  check('f', /refused|400/.test(decision), `${label}: ${decision}`);
}

// Other identities and credentials we hold: same policies, and the broker's client-file match.
// The demo client file holds one fictional customer: the owner's last name, read at runtime.
const clientFile = new Set([ownerAttributes.lastName]);
const dids = new Set();
for (const h of holders.slice(1)) {
  const results = [];
  for (const p of POLICIES.slice(0, 4)) {
    const r = await run(h, p.merchant, p.build, 'other');
    results.push(`${p.key} ${r.proverError ?? r.decision}`);
    if (p.key === 'd' && r.decision === 'accepted') results.push(`client file ${clientFile.has(revealedIn(r.presentation)[0]) ? 'match' : 'no match'}`);
    if (r.verified?.status === 200) dids.add(JSON.parse(r.verified.text).credentialStatements[0].id);
  }
  check('other', results.slice(0, 3).every((s) => s.endsWith('accepted')), `${h.label}: ${results.join('; ')}`);
}
dids.add(JSON.parse(firstRun.a.verified.text).credentialStatements[0].id);
check('other', dids.size === holders.length, `${dids.size} distinct credential DIDs across ${holders.length} holders`);

// Statement types per attribute: does each builder accept it, and does a true statement verify at the hosted verifier?
// Ranges are half-open [lower, upper), so the true range is [value, value with its last character bumped).
const bump = (v) => v.slice(0, -1) + String.fromCharCode(v.charCodeAt(v.length - 1) + 1);
const STATEMENT_TYPES = {
  range: (v) => ['addRange', v, bump(v)],
  membership: (v) => ['addMembership', [v, 'US']],
  nonMembership: () => ['addNonMembership', ['US']],
  reveal: () => ['revealAttribute'],
};
const matrix = [];
for (const [k, v] of values(owner)) {
  const row = { attribute: k };
  for (const [type, make] of Object.entries(STATEMENT_TYPES)) {
    const [method, ...args] = make(v);
    const idBuilder = errorOf(() => new IdStatementBuilder()[method](AttributesKeys[k], ...args));
    const r = await run(owner, 'demo-matrix', (b) => b[method](k, ...args), `matrix-${k}-${type}`);
    row[type] = `IdStatementBuilder ${idBuilder ? 'no' : 'yes'}; presentation ${r.proverError ? `prover refused (${r.proverError})` : r.decision}`;
  }
  matrix.push(row);
}
console.table(matrix);

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return `${Math.round(s[0])} / ${Math.round(s[Math.floor(s.length / 2)])} / ${Math.round(s.at(-1))}`;
};
console.table(timings.map((t) => ({ policy: t.policy, 'prove ms min/median/max': stats(t.prove), 'verify ms min/median/max': stats(t.verify), bytes: t.bytes })));
fs.writeFileSync(`${OUT_DIR}/summary.json`, JSON.stringify({ rows, matrix, timings }, null, 1));
console.log(`${rows.filter((r) => r.ok).length}/${rows.length} PASS; proofs and summary in ${OUT_DIR}`);

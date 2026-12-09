// Checks every fact a market shop asks for against Concordium's hosted testnet verifier, with a test owner's real
// proof (the demo-adult identity: born 1990-01-01, lives in and holds the nationality of Germany). A fact the owner
// holds must verify (200); one it doesn't must be refused or not provable. Reads only: no transaction, no CCD.
//   node app/judge/scripts/market-proofs.mjs
import { FACTS, factPolicy } from '../../../packages/withheld-shop/index.mjs';
import { challengeFor, hostedVerify, statementOf } from '../../../packages/withheld-shop/src/zk.mjs';
import { prover } from '../../spike/zk.mjs';
import { globalOf } from '../lib/product/chain.mjs';
import { DEFAULT_SECRETS, loadIdentities } from '../lib/product/identities.mjs';

const HOLDS = {
  age18: true, age21: true, age25: true, age65: false, under26: false, eea: true, uk: false, us: false, euCitizen: true,
  licence: false, passport180: false, expiresSoon: false, issuedRecently: false, issuedBy: false, immigration: false,
  mitid: false, birthday: false, leap: false, era: true, legalDk: false,
};
const ids = loadIdentities(process.env, { folder: process.env.SPIKE_SECRETS ?? DEFAULT_SECRETS });
if (ids.missing) throw new Error(`identities missing: ${ids.missing.join(', ')}`);
const owner = ids.owner;
const global = await globalOf();
const credNumber = 1;
const credId = owner.credIdOf(credNumber, global);
const prove = prover({ seedHex: owner.seedHex, idObject: owner.idObject, credId, credNumber, globalContext: global });
let bad = 0;
for (const fact of Object.keys(FACTS)) {
  const policy = factPolicy({ key: `probe-${fact}`, name: 'Probe', fact });
  const issuedAt = new Date().toISOString();
  const build = (b) => policy.statement(b, issuedAt);
  const nonce = Math.random().toString(16).slice(2);
  const challenge = challengeFor(policy.id, '1', nonce);
  let outcome;
  try {
    const presentation = prove(challenge, build).toString();
    const { status, text } = await hostedVerify(presentation);
    outcome = status === 200 && JSON.parse(text).challenge === challenge ? 'verified' : `refused (${status})`;
  } catch (err) {
    outcome = 'not provable';
  }
  const ok = HOLDS[fact] ? outcome === 'verified' : outcome !== 'verified';
  if (!ok) bad += 1;
  console.log(`${ok ? 'ok ' : 'BAD'} ${policy.fact.padEnd(22)} ${HOLDS[fact] ? 'holder' : 'not holder'} -> ${outcome}  ${JSON.stringify(statementOf(build)).length}b`);
}
// The UK and US facts are one-country sets; the owner above lives in Germany, so the same one-country shape is
// proved with Germany to show the verifier takes a set of one.
{
  const build = (b) => b.addMembership('countryOfResidence', ['DE']);
  const challenge = challengeFor('shop-probe-de', '1', 'one');
  const { status } = await hostedVerify(prove(challenge, build).toString());
  const ok = status === 200;
  if (!ok) bad += 1;
  console.log(`${ok ? 'ok ' : 'BAD'} one-country set (DE)        holder -> ${ok ? 'verified' : `refused (${status})`}`);
}
process.exit(bad ? 1 : 0);

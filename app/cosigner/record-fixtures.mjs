// Records the unit tests' fixtures from Concordium testnet: real hosted-verifier answers and real registry reads.
//   node record-fixtures.mjs   # about 10 s; needs the spike secrets; sends no transaction, spends no CCD
// Saves each verifier answer (public: challenge, statement, credential ID, block), never the presentation itself,
// and fails if any owner attribute value would be written.
import fs from 'node:fs';
import { mcp } from '../spike/mcp.mjs';
import { hostedVerify } from '../spike/zk.mjs';
import { issueChallenge, SHOPS } from './cosigner.mjs';
import { testOwner } from './live-owner.mjs';

const AGENT = 1799;
const owner = await testOwner('owner');
const owner2 = await testOwner('owner2');
const adult = (b) => b.addMinimumAge(18);

const CASES = {
  'wine-owner': [owner, 'wine'],
  'wine-owner2': [owner2, 'wine'], // forced past the SDK's own check: gate 0c a2
  'wine-owner2-18plus': [owner2, 'wine', adult], // a valid 18+ proof on the 21+ shop's challenge: gate 0c a3
  'rail-owner': [owner, 'rail'],
  'rail-owner2': [owner2, 'rail'],
  'broker-owner': [owner, 'broker'],
  'broker-owner2': [owner2, 'broker'],
};

const cases = {};
for (const [name, [who, shop, own]] of Object.entries(CASES)) {
  const challenge = issueChallenge(shop, AGENT);
  const build = own ?? ((b) => SHOPS[shop].statement(b, challenge.issuedAt));
  const verified = await hostedVerify(who.prove(challenge, build));
  cases[name] = { prover: who.role, agentId: AGENT, challenge, answer: verified };
  console.log(`${name}: verifier ${verified.status}`);
}

const token = { token_id: AGENT };
const out = {
  note: 'Recorded from Concordium testnet by record-fixtures.mjs: hosted web3id verifier answers (no presentation saved) and hosted Agent Registry MCP reads. holders: the account each test credential was deployed on (03-deploy-account.mjs), the same answer gRPC getAccountInfo(credId) gave in gate 0c (RESULTS-gate0c-grpc.md, Actions run 47631603321).',
  recordedAt: new Date().toISOString(),
  registry: { is_active: await mcp('is_active', token), agent_of: await mcp('agent_of', token) },
  holders: { [owner.credId]: owner.address, [owner2.credId]: owner2.address },
  cases,
};
const text = `${JSON.stringify(out, null, 1)}\n`;
const leaked = [owner, owner2].flatMap((o) => o.attributeValues).filter((v) => text.includes(`"${v}"`) && !/^[A-Z]{2}$/.test(v));
if (leaked.length) throw new Error(`refusing to write: ${leaked.length} attribute value(s) in the fixture`);
fs.writeFileSync(new URL('./fixtures/recorded.json', import.meta.url), text);
console.log(`wrote fixtures/recorded.json at ${out.recordedAt}`);

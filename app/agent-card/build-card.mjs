// Build the exact Agent Card file for one agent (#1735 by default) and print its SHA-256. Publishes nothing, needs no keys.
// Usage: node build-card.mjs <card-url> <out-file> [--sample]
// --sample allows a placeholder or local URL. Never publish a sample.
import fs from 'node:fs';
import { callRegistry } from '../spike/registry-call.mjs';
import {
  assertCardUrl, assertHostedUrl, BADGE, cardProblems, DESCRIPTION, NAME, OWNER, readAgent, REGISTRATION_TYPE, sha256, TOKEN_ID,
} from './card.mjs';

const args = process.argv.slice(2);
const sample = args.includes('--sample');
const [url, outFile] = args.filter((a) => a !== '--sample');
if (!url || !outFile) {
  console.error('usage: node build-card.mjs <card-url> <out-file> [--sample]');
  process.exit(2);
}
assertCardUrl(url);
if (!sample) assertHostedUrl(url);

const agent = await readAgent();
const ids = { owner_account: OWNER, agent_wallet: agent.wallet, token_id: TOKEN_ID };

const base = await callRegistry('build_agent_card', { ...ids, name: NAME, description: DESCRIPTION, agent_uri: url });
// build_agent_card leaves out the ERC-8004 fields the Agent Card page lists, and the on-chain CIS-8 reference.
const card = {
  type: REGISTRATION_TYPE,
  ...JSON.parse(base.agent_card_json),
  supportedInterfaces: [],
  services: [],
  x402Support: true,
  active: true,
};
card.capabilities.extensions = [agent.extension];
const merged = await callRegistry('build_agent_badge', { ...ids, card_json: JSON.stringify(card) });

const problems = cardProblems(JSON.parse(merged.agent_card_json), url, agent);
if (problems.length) throw new Error(`card not written, failed: ${problems.join('; ')}`);

fs.writeFileSync(outFile, merged.agent_card_json); // no trailing newline: these are the bytes the tool hashed
const bytes = fs.readFileSync(outFile);
const hash = sha256(bytes);
if (hash !== merged.metadata_hash_hex) throw new Error(`hash of ${outFile} is ${hash}, the tool said ${merged.metadata_hash_hex}`);

console.log(`badge    ${BADGE}${sample ? '   SAMPLE, do not publish' : ''}`);
console.log(`url      ${url}`);
console.log(`wallet   ${agent.wallet}`);
console.log(`file     ${outFile} (${bytes.length} bytes)`);
console.log(`sha256   ${hash}`);

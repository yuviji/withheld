// Pin the hosted Agent Card on chain for one agent (#1735 by default), then wait until the public badge check accepts it.
// Usage: node pin-card.mjs <agent-uri> <sha256> [--submit]
// Without --submit it checks the served card and the payload, then stops: no key is read and nothing is sent.
// --submit needs Yuvraj's approval: the URL goes on a public chain for good.
import {
  assertHostedUrl, BADGE, cardProblems, CIS8004, OWNER, readAgent, sha256, TOKEN_ID, unpinned,
} from './card.mjs';
import { nextNonce, signUpdate, submitRaw } from '../spike/contract-update.mjs';
import { explorerTx, waitFinalized } from '../spike/lib.mjs';
import { callRegistry } from '../spike/registry-call.mjs';
import { loadAccount } from '../spike/x402-https.mjs';

const POLL_MS = 1000;
const TIMEOUT_MS = 180_000;

const args = process.argv.slice(2);
const submit = args.includes('--submit');
const [agentUri, hash] = args.filter((a) => a !== '--submit');
if (!agentUri || !/^[0-9a-f]{64}$/.test(hash ?? '')) {
  console.error('usage: node pin-card.mjs <agent-uri> <sha256, 64 lower-case hex characters> [--submit]');
  process.exit(2);
}
if (submit) assertHostedUrl(agentUri);

async function checkBadge() {
  const res = await fetch(`https://agent-registry-mcp.concordium.com/v1/check-badge/${BADGE}`, { signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`check-badge -> ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

// 1. The served bytes must be the bytes we are about to pin.
const served = await fetch(agentUri, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
const bytes = Buffer.from(await served.arrayBuffer());
console.log(`served   HTTP ${served.status}, ${bytes.length} bytes, sha256 ${sha256(bytes)}`);
if (served.status !== 200) throw new Error('the card is not being served');
if (sha256(bytes) !== hash) throw new Error(`served bytes do not match ${hash}`);

// 2. The card must still describe the agent as it is on chain now.
const problems = cardProblems(JSON.parse(bytes.toString('utf8')), unpinned(agentUri), await readAgent());
if (problems.length) throw new Error(`card refused, failed: ${problems.join('; ')}`);
console.log('card     all checks passed against current chain state');

// 3. Build the payload, and check it byte for byte before any key touches it.
const built = await callRegistry('build_set_agent_uri', {
  token_id: TOKEN_ID, agent_uri: agentUri, metadata_hash_hex: hash, sender: OWNER,
});
const tokenId = Buffer.alloc(8);
tokenId.writeBigUInt64LE(BigInt(TOKEN_ID));
const uri = Buffer.from(agentUri, 'utf8');
const uriLength = Buffer.alloc(4);
uriLength.writeUInt32LE(uri.length);
const expected = Buffer.concat([
  Buffer.from([8]), tokenId, Buffer.from([1]), uriLength, uri, Buffer.from([1]), Buffer.from(hash, 'hex'),
]).toString('hex');
if (
  built.network !== 'testnet' || built.receive_name !== 'CIS-8004.setAgentURI' || built.parameter_hex !== expected
  || built.contract_address.index !== CIS8004.index || built.contract_address.subindex !== CIS8004.subindex
) {
  throw new Error(`refusing to sign an unexpected payload: ${JSON.stringify(built)}`);
}
console.log(`payload  ${built.receive_name} on <${CIS8004.index},${CIS8004.subindex}> matches the local encoding`);

const { on_chain: onChain } = await checkBadge();
const alreadyPinned = onChain.agent_uri === agentUri && onChain.metadata_hash_hex === hash;
console.log(`on chain agent_uri ${onChain.agent_uri}, metadata_hash ${onChain.metadata_hash_hex}`);

if (!submit) {
  console.log('dry run: nothing signed, nothing sent');
  process.exit(0);
}

// 4. Sign as the owner, submit, wait for finalization.
const started = performance.now();
const since = () => `${((performance.now() - started) / 1000).toFixed(1)} s`;
if (alreadyPinned) {
  console.log('already pinned with this URL and hash; not sending again');
} else {
  const owner = loadAccount('owner');
  if (owner.address !== OWNER) throw new Error(`the owner secret is for ${owner.address}`);
  const tx = await signUpdate(owner, built, await nextNonce(OWNER));
  console.log(`tx       ${tx.hash}`);
  console.log(`         ${explorerTx(tx.hash)}`);
  const submissionId = await submitRaw(tx.raw);
  console.log(`T+${since()} accepted by the wallet proxy`);
  if (submissionId !== tx.hash) throw new Error(`the proxy reports a different hash, ${submissionId}; check it before re-running`);
  const final = await waitFinalized(tx.hash);
  console.log(`T+${since()} finalized: ${final.outcome}, cost ${Number(final.cost) / 1e6} CCD`);
  if (final.outcome !== 'success') throw new Error(`rejected on chain: ${JSON.stringify(final)}`);
}

// 5. Poll the public check.
let last;
while (performance.now() - started < TIMEOUT_MS) {
  let state;
  try {
    const verdict = await checkBadge();
    state = JSON.stringify({ badge_valid: verdict.badge_valid, checks: verdict.checks, issues: verdict.issues });
    if (state !== last) console.log(`T+${since()} ${state}`);
    if (verdict.badge_valid === true) {
      console.log(`T+${since()} badge_valid: true`);
      process.exit(0);
    }
  } catch (e) {
    state = e.message;
    if (state !== last) console.log(`T+${since()} ${state}`);
  }
  last = state;
  await new Promise((r) => setTimeout(r, POLL_MS));
}
console.error(`badge_valid did not become true within ${TIMEOUT_MS / 1000} s`);
process.exit(1);

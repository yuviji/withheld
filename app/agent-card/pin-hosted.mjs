// Pin an older agent's Agent Card as the one the Vercel deploy serves at /cards/<id>.json (issue #52, option 2).
// Usage: node pin-hosted.mjs <role> <agentId>... [--submit]      role: the owner's secret file, e.g. owner
// The card bytes are rebuilt exactly as the deploy rebuilds them (app/judge/lib/product/card.mjs), from the registry's
// public facts. Without --submit it checks that the deploy would serve them once pinned, then stops: no key is read.
// Pin only after the deploy that serves /cards for these agents is live; before then the URL would 404.
import { cardFor } from '../judge/lib/product/agents.mjs';
import { cardBytes, DEFAULT_PUBLIC_URL } from '../judge/lib/product/card.mjs';
import { readRegistry } from '../../packages/withheld-shop/index.mjs';
import { nextNonce, signUpdate, submitRaw } from '../spike/contract-update.mjs';
import { explorerTx, waitFinalized } from '../spike/lib.mjs';
import { callRegistry } from '../spike/registry-call.mjs';
import { loadAccount } from '../spike/x402-https.mjs';

const CIS8004 = { index: 12802, subindex: 0 };
const args = process.argv.slice(2);
const submit = args.includes('--submit');
const [role, ...ids] = args.filter((a) => a !== '--submit');
if (!role || !ids.length) {
  console.error('usage: node pin-hosted.mjs <role> <agentId>... [--submit]');
  process.exit(2);
}
const base = DEFAULT_PUBLIC_URL;

async function plan(id) {
  const [record, badge] = await Promise.all([
    readRegistry('agent_of', { token_id: id }),
    readRegistry('token_address', { contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: id }),
  ]);
  if (record.status !== 'Active') throw new Error(`agent ${id} is ${record.status}`);
  const card = cardBytes({ agentId: id, badge: badge.token_address, owner: record.owner_account, wallet: record.agent_wallet, base });
  // What the deploy would answer once this hash is the pin: rebuilt from the same facts, served on a hash match.
  const read = async (name, a) => {
    const r = await readRegistry(name, a);
    return name === 'agent_of' ? { ...r, metadata_hash_hex: card.sha256 } : r;
  };
  const served = await cardFor({ read, publicUrl: base, ids: null }, id);
  if (served?.sha256 !== card.sha256 || !served.bytes.equals(card.bytes)) throw new Error(`the deploy would not serve this card for agent ${id}`);
  return { id, record, card };
}

for (const id of ids.map(Number)) {
  const { record, card } = await plan(id);
  console.log(`agent ${id}: owner ${record.owner_account}, wallet ${record.agent_wallet}`);
  console.log(`  was   ${record.agent_uri ?? 'none'} ${record.metadata_hash_hex ?? ''}`);
  console.log(`  pin   ${card.url} sha256 ${card.sha256} (${card.bytes.length} bytes); deploy would serve exactly these bytes`);
  if (record.agent_uri === card.url && record.metadata_hash_hex === card.sha256) { console.log('  already pinned: nothing to send'); continue; }
  if (!submit) continue;
  const owner = loadAccount(role);
  if (owner.address !== record.owner_account) throw new Error(`role ${role} is ${owner.address}, not the owner of ${id}`);
  const built = await callRegistry('build_set_agent_uri', { token_id: id, agent_uri: card.url, metadata_hash_hex: card.sha256, sender: owner.address });
  const tokenId = Buffer.alloc(8);
  tokenId.writeBigUInt64LE(BigInt(id));
  const uri = Buffer.from(card.url, 'utf8');
  const uriLength = Buffer.alloc(4);
  uriLength.writeUInt32LE(uri.length);
  const expected = Buffer.concat([Buffer.from([8]), tokenId, Buffer.from([1]), uriLength, uri, Buffer.from([1]), Buffer.from(card.sha256, 'hex')]).toString('hex');
  if (built.network !== 'testnet' || built.receive_name !== 'CIS-8004.setAgentURI' || built.parameter_hex !== expected
    || built.contract_address.index !== CIS8004.index || built.contract_address.subindex !== CIS8004.subindex) {
    throw new Error(`refusing to sign an unexpected payload: ${JSON.stringify(built)}`);
  }
  const tx = await signUpdate(owner, built, await nextNonce(owner.address));
  console.log(`  tx    ${tx.hash}\n        ${explorerTx(tx.hash)}`);
  const submissionId = await submitRaw(tx.raw);
  if (submissionId !== tx.hash) throw new Error(`the proxy reports a different hash, ${submissionId}`);
  const final = await waitFinalized(tx.hash);
  console.log(`  ${final.outcome}, cost ${Number(final.cost) / 1e6} CCD`);
  if (final.outcome !== 'success') throw new Error(`rejected on chain: ${JSON.stringify(final)}`);
}
if (!submit) console.log('dry run: nothing signed, nothing sent');

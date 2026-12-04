// One payment wallet per Active agent, read live from the hosted indexer. The contract allows sharing, so we have to check.
// CLI: node wallet-binding.mjs <wallet-address>
import { pathToFileURL } from 'node:url';
import { AccountAddress } from '@concordium/web-sdk';
import { sleep } from './lib.mjs';
import { mcp } from './mcp.mjs';

// INDEXER_URL is only for 20-broker.test.mjs, like REGISTRY_URL in mcp.mjs.
const INDEXER = process.env.INDEXER_URL ?? 'https://agent-registry-indexer.concordium.com';
const PAGE = 500; // the indexer's own maximum
const CATCH_UP_MS = 20_000;

async function indexer(path) {
  const res = await fetch(`${INDEXER}${path}`, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`indexer ${path} -> ${res.status}`);
  return res.json();
}

// The indexer runs a block or two behind. Waiting for the node's height means no binding finalized before this call is missed.
async function caughtUpHeight() {
  const { network, latest_block_height: target } = await mcp('network_status');
  if (network !== 'testnet' || !Number.isInteger(target)) throw new Error('testnet height unreadable');
  const deadline = Date.now() + CATCH_UP_MS;
  for (;;) {
    const height = (await indexer('/status')).networks.testnet.sync_height;
    if (height >= target) return height;
    if (Date.now() > deadline) throw new Error(`indexer is at block ${height}, the node is at ${target}`);
    await sleep(250);
  }
}

// Every agent, not only Active ones: agents are never removed from this list, so a revoke can't shift the pages mid-read.
// The indexer ignores a wallet filter without an error, and defaults to devnet.
async function allAgents() {
  const page = (offset) => indexer(`/agents?network=testnet&limit=${PAGE}&offset=${offset}`);
  const first = await page(0);
  const offsets = [];
  for (let offset = PAGE; offset < first.total; offset += PAGE) offsets.push(offset);
  const agents = [first, ...(await Promise.all(offsets.map(page)))].flatMap((p) => p.agents);
  const ids = new Set(agents.map((a) => a.token_id));
  if (agents.length < first.total || ids.size !== agents.length || agents.some((a) => a.network !== 'testnet')) {
    throw new Error(`incomplete agent list: ${ids.size} of ${first.total}`);
  }
  return agents;
}

// Revoked agents keep their wallet field, so they don't count. One account has many valid addresses, so compare accounts, not text.
export async function activeAgentsOf(wallet) {
  const account = AccountAddress.fromBase58(wallet);
  const indexedHeight = await caughtUpHeight();
  const agents = await allAgents();
  const bound = agents.filter((a) => a.status !== 'Revoked' && a.agent_wallet
    && AccountAddress.isAlias(AccountAddress.fromBase58(a.agent_wallet), account));
  return { agentIds: bound.map((a) => String(a.token_id)), agentsRead: agents.length, indexedHeight };
}

// For anything that registers an agent or sets its wallet. Pass the agent's own id when it already exists.
export async function assertWalletFree(wallet, tokenId) {
  const { agentIds } = await activeAgentsOf(wallet);
  const others = agentIds.filter((id) => id !== String(tokenId));
  if (others.length) throw new Error(`refused: ${wallet} is already the payment wallet of Active agent ${others.join(', ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(await activeAgentsOf(process.argv[2]));
}

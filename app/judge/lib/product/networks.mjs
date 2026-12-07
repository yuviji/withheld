// GET /api/v1/networks: the same registry reader, pointed at testnet and at mainnet. Read-only: three calls that
// hold no key and write nothing. An agent's own text (its card URL) is never passed on, only numbers and a status.
import { registryReader } from '../../../../packages/withheld-shop/index.mjs';

const NETWORKS = ['testnet', 'mainnet'];
const TTL_MS = { mainnet: 5 * 60_000, testnet: 60_000 };
const LINE = 'The registry didn’t answer just now. Try again in a minute.';

async function readNetwork(read, network) {
  const [info, status, listed] = await Promise.all([
    read('contract_info'), read('network_status'), read('list_agents', { limit: 1 }),
  ]);
  const first = listed.agents?.[0];
  const contract = info.cis8004_contract;
  if (!Number.isInteger(contract?.index) || !Number.isInteger(listed.total) || !Number.isInteger(status.latest_block_height)) {
    throw new Error(`unexpected ${network} answer`);
  }
  return {
    network, readOnly: true,
    registry: { name: info.network_name, index: contract.index, subindex: contract.subindex, standard: 'CIS-8004' },
    agents: listed.total,
    latestBlock: status.latest_block_height,
    ...(first ? { firstAgent: { tokenId: first.token_id, status: first.status, registeredAt: first.registered_at } } : {}),
  };
}

// -> async () => { readOnly, networks:{testnet, mainnet}, readAt }. A network that fails answers { line } in its slot
// and isn't cached; a good read is kept in memory for its TTL.
export function networksReader({ readerFor = (network) => registryReader({ network }), now = Date.now, ttlMs = TTL_MS } = {}) {
  const kept = new Map();
  const one = async (network) => {
    const hit = kept.get(network);
    if (hit && now() < hit.until) return hit.value;
    try {
      const value = { ...(await readNetwork(readerFor(network), network)), readAt: new Date(now()).toISOString() };
      kept.set(network, { value, until: now() + ttlMs[network] });
      return value;
    } catch {
      return { network, readOnly: true, line: LINE };
    }
  };
  return async () => {
    const entries = await Promise.all(NETWORKS.map(async (n) => [n, await one(n)]));
    return { readOnly: true, networks: Object.fromEntries(entries) };
  };
}

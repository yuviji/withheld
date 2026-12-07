// Reads Concordium's hosted Agent Registry (CIS-8004) over its MCP endpoint. Holds no keys and writes nothing.
export const REGISTRY_MCP = 'https://agent-registry-mcp.concordium.com/mcp';

// Off-chain encoders reject a `network` argument; every other tool defaults to mainnet without one.
const NO_NETWORK = new Set(['token_address', 'parse_token_address']);

// -> read(tool, args): the tool's structured answer. Throws on any transport or tool error.
export function registryReader({ url = REGISTRY_MCP, network = 'testnet', fetchImpl = fetch, timeoutMs = 15_000 } = {}) {
  return async function read(name, args = {}) {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: NO_NETWORK.has(name) ? args : { network, ...args } },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    const reply = res.status === 200 ? JSON.parse(text) : undefined;
    const content = reply?.result?.content?.[0]?.text;
    if (content === undefined || reply.result.isError) throw new Error(`registry ${name} -> ${res.status} ${text.slice(0, 300)}`);
    return reply.result.structuredContent ?? JSON.parse(content);
  };
}

export const readRegistry = registryReader();

// An owner-only metadata key's text, '' for an empty value, null when unset.
export async function metadataText(read, agentId, key) {
  const value = await read('get_metadata', { token_id: Number(agentId), key });
  if (value === null) return null;
  if (typeof value?.value_hex !== 'string') throw new Error(`metadata ${key} unreadable`);
  return Buffer.from(value.value_hex, 'hex').toString('utf8');
}

// Hosted Concordium Agent Registry (MCP over HTTPS). The service reads agent status from chain.
const MCP_URL = process.env.REGISTRY_MCP_URL ?? 'https://agent-registry-mcp.concordium.com/mcp';

export async function callRegistry(name, args) {
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { network: 'testnet', ...args } } }),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} -> HTTP ${res.status} ${text.slice(0, 500)}`);
  const { result, error } = JSON.parse(text);
  if (error || result?.isError) throw new Error(`${name} -> ${JSON.stringify(error ?? result).slice(0, 500)}`);
  return result.structuredContent ?? JSON.parse(result.content[0].text);
}

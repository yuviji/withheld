// Minimal client for the hosted Agent Registry MCP, always on testnet. Holds no keys.
// CLI for ad-hoc reads: node mcp.mjs <tool> ['{"json":"args"}']
import { pathToFileURL } from 'node:url';

// REGISTRY_URL is only for 20-broker.test.mjs, which relays to the real registry and alters single answers.
export const REGISTRY = process.env.REGISTRY_URL ?? 'https://agent-registry-mcp.concordium.com';

async function rpc(name, args) {
  const res = await fetch(`${REGISTRY}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    signal: AbortSignal.timeout(30_000),
  });
  return { status: res.status, text: await res.text() };
}

// Off-chain encoders reject a `network` argument; everything else defaults to mainnet without it.
const NO_NETWORK = new Set(['token_address', 'parse_token_address']);

export async function mcp(name, args = {}) {
  const { status, text } = await rpc(name, NO_NETWORK.has(name) ? args : { network: 'testnet', ...args });
  const reply = status === 200 ? JSON.parse(text) : undefined;
  const content = reply?.result?.content?.[0]?.text;
  if (content === undefined || reply.result.isError) throw new Error(`MCP ${name} -> ${status} ${text}`);
  return reply.result.structuredContent ?? JSON.parse(content);
}

export async function checkBadge(id) {
  const res = await fetch(`${REGISTRY}/v1/check-badge/${id}`, { signal: AbortSignal.timeout(30_000) });
  return { status: res.status, body: await res.json() };
}

// Guarded: a host may start Node without a script path (e.g. a serverless runtime), and this file is imported there.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await mcp(process.argv[2], JSON.parse(process.argv[3] ?? '{}')), null, 1));
}

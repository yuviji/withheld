// Gate 0 read cost: get_metadata latency on the hosted registry MCP, for agent #1807 (read-only).
import { mcp } from './mcp.mjs';

const read = (key = 'sameHands.paused') => mcp('get_metadata', { token_id: 1807, key });
async function timed(fn) {
  const t = performance.now();
  const value = await fn();
  return { value, ms: Math.round(performance.now() - t) };
}

const ms = [];
for (let i = 0; i < 20; i++) ms.push((await timed(read)).ms);
const sorted = [...ms].sort((a, b) => a - b);
console.log(ms.join(' '));
console.log('p50', sorted[10], 'p90', sorted[18], 'max', sorted[19]);
console.log('10 parallel', (await timed(() => Promise.all(Array.from({ length: 10 }, () => read())))).ms, 'ms');
const unset = await timed(() => read('never.set'));
console.log('unset key ->', JSON.stringify(unset.value), unset.ms, 'ms');

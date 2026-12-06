// Gate 0 read cost: get_metadata latency on the hosted registry MCP, for agent #1807 (read-only).
import { mcp } from './mcp.mjs';
const read = (key = 'sameHands.paused') => mcp('get_metadata', { token_id: 1807, key });
const ms = [];
for (let i = 0; i < 20; i++) { const t = performance.now(); await read(); ms.push(Math.round(performance.now() - t)); }
const s = [...ms].sort((a, b) => a - b);
console.log(ms.join(' ')); console.log('p50', s[10], 'p90', s[18], 'max', s[19]);
let t = performance.now(); await Promise.all(Array.from({ length: 10 }, () => read())); console.log('10 parallel', Math.round(performance.now() - t), 'ms');
t = performance.now(); console.log('unset key ->', JSON.stringify(await read('never.set')), Math.round(performance.now() - t), 'ms');

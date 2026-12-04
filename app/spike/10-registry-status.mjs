// Read-only re-check of every registry step from chain state. Needs no secrets.
import { proxyOk } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { readRecord } from './registry.mjs';

const record = readRecord();
let total = 0;
let sender;
for (const [step, { hash, blocks }] of Object.entries(record)) {
  const s = await proxyOk(`/v0/submissionStatus/${hash}`);
  total += Number(s.cost) / 1e6;
  sender = s.sender;
  const sameBlock = s.blockHashes?.[0] === blocks[0];
  console.log(`${step}: ${s.status}/${s.outcome} ${Number(s.cost) / 1e6} CCD, block ${s.blockHashes?.[0]}${sameBlock ? '' : ' (NOT THE RECORDED BLOCK)'}`);
}
const { finalizedBalance: b } = await proxyOk(`/v2/accBalance/${sender}`);
console.log(`total cost ${total.toFixed(6)} CCD; owner balance ${Number(b.accountAmount) / 1e6} CCD, next nonce ${b.accountNonce}`);

for (const step of ['registerA', 'registerC']) {
  const { tokenId, badge } = record[step];
  const badgeCheck = await checkBadge(badge);
  console.log(step, JSON.stringify({
    ...(await mcp('agent_of', { token_id: tokenId })),
    isActive: (await mcp('is_active', { token_id: tokenId })).active,
    checkBadgeHttp: badgeCheck.status,
    checks: badgeCheck.body.checks,
    badge_valid: badgeCheck.body.badge_valid,
  }, null, 1));
}
for (const step of ['cis8Evm', 'cis8Solana']) {
  console.log(step, JSON.stringify(await mcp('owner_of_key', { external_key: record[step].externalKey })));
}

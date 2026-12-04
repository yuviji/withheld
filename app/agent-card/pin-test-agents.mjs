// Run pin-card.mjs for the agents in published/test-agents.json, one after another: node pin-test-agents.mjs [tokenId ...] [--submit]
// Without token ids it takes the whole list, and stops at the first agent that is revoked.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const agents = JSON.parse(fs.readFileSync(path.join(here, 'published/test-agents.json'), 'utf8'));
const args = process.argv.slice(2);
const only = args.filter((a) => a !== '--submit').map(Number);
for (const { tokenId, badge, name, agentUri, sha256 } of agents.filter((a) => !only.length || only.includes(a.tokenId))) {
  console.log(`\n# agent ${tokenId} ${badge}`);
  const { status } = spawnSync(process.execPath, [path.join(here, 'pin-card.mjs'), agentUri, sha256, ...(args.includes('--submit') ? ['--submit'] : [])], {
    stdio: 'inherit', env: { ...process.env, AGENT_TOKEN_ID: String(tokenId), AGENT_BADGE: badge, ...(name && { AGENT_NAME: name }) },
  });
  if (status !== 0) process.exit(1);
}

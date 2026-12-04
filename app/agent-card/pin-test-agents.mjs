// Run pin-card.mjs for every agent in published/test-agents.json, one after another. Usage: node pin-test-agents.mjs [--submit]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const agents = JSON.parse(fs.readFileSync(path.join(here, 'published/test-agents.json'), 'utf8'));
for (const { tokenId, badge, agentUri, sha256 } of agents) {
  console.log(`\n# agent ${tokenId} ${badge}`);
  const { status } = spawnSync(process.execPath, [path.join(here, 'pin-card.mjs'), agentUri, sha256, ...process.argv.slice(2)], {
    stdio: 'inherit', env: { ...process.env, AGENT_TOKEN_ID: String(tokenId), AGENT_BADGE: badge },
  });
  if (status !== 0) process.exit(1);
}

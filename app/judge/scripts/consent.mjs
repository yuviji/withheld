// The owner's consent per shop, on chain: node app/judge/scripts/consent.mjs <owner|owner2> <shop> <read|withdraw|restore>
// withdraw writes `withdrawn` to the agent's owner-only registry key sameHands.consent.<shop>; restore writes an empty
// value (the contract can't delete a key; empty reads as lent). Signed with the owner's key from the secrets folder,
// so it runs on our machine only. Each write is one CIS-8004 setMetadata transaction (about 18 test CCD).
import { proxy, waitFinalized } from '../../spike/lib.mjs';
import { mcp } from '../../spike/mcp.mjs';
import { addressOf, CIS8004, signUpdate, submitRaw } from '../../spike/registry.mjs';
import { AGENTS, txLinks } from '../lib/config.mjs';
import { consentKey, registryConsent, WITHDRAWN } from '../lib/consent.mjs';

const [ownerKey, shop, action] = process.argv.slice(2);
const agent = AGENTS[ownerKey];
if (!agent || !/^[a-z]+$/.test(shop ?? '') || !['read', 'withdraw', 'restore'].includes(action)) {
  console.error('usage: node app/judge/scripts/consent.mjs <owner|owner2> <shop> <read|withdraw|restore>');
  process.exit(2);
}
const key = consentKey(shop);
const read = async () => ({
  raw: await mcp('get_metadata', { token_id: agent.agentId, key }),
  lent: await registryConsent()({ shop, agentId: agent.agentId }),
});

console.log(`${agent.name} ${key} before:`, JSON.stringify(await read()));
if (action !== 'read') {
  const sender = addressOf(ownerKey);
  if (sender !== agent.owner) throw new Error(`${ownerKey}'s account is not ${agent.name}'s registry owner`);
  const value = action === 'withdraw' ? WITHDRAWN : '';
  const built = await mcp('build_set_metadata', {
    token_id: agent.agentId, key, value_hex: Buffer.from(value, 'utf8').toString('hex'), sender,
  });
  const { hash, raw } = await signUpdate(ownerKey, built, CIS8004);
  await submitRaw(raw);
  console.log('submitted', txLinks(hash));
  const final = await waitFinalized(hash);
  console.log(JSON.stringify({ outcome: final.outcome, rejectReason: final.rejectReason, costCcd: Number(final.cost) / 1e6 }));
  if (final.outcome !== 'success') process.exit(1);
  // The registry MCP shows a write once it is finalized (gate 0); read until it does.
  for (let i = 0; i < 15; i += 1) {
    const now = await read();
    if (now.lent === (action === 'restore')) {
      console.log(`${agent.name} ${key} after:`, JSON.stringify(now));
      process.exit(0);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log('after: the registry does not show the new value yet', JSON.stringify((await proxy(`/v0/submissionStatus/${hash}`)).body.status));
  process.exit(1);
}

// Register an agent from the owner account and read it back. Usage: [OWNER_ROLE=owner] node 06-register-agent.mjs <A|C>
// No agent_uri: nothing may be published yet, so badge_valid cannot become true.
import { mcp } from './mcp.mjs';
import { addressOf, badgeOf, mintedTokenId, readBack, saveRecord, sendOnce } from './registry.mjs';
import { assertWalletFree } from './wallet-binding.mjs';

const label = process.argv[2];
if (!/^[A-Z]$/.test(label ?? '')) throw new Error('usage: node 06-register-agent.mjs <A|C>');
const ownerRole = process.env.OWNER_ROLE ?? 'owner';
const owner = addressOf(ownerRole);
const step = `register${label}`;

const { events } = await sendOnce(step, ownerRole, async () => {
  await assertWalletFree(owner); // a new agent's wallet is the account that registers it, until setAgentWallet
  return mcp('build_register', { sender: owner });
});
const tokenId = mintedTokenId(events);
const badge = await badgeOf(tokenId);
saveRecord(step, { tokenId, badge });
console.log({ tokenId, badge });
console.log(JSON.stringify(await readBack(tokenId, badge), null, 1));

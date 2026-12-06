// Point an agent's payment wallet at another account: [OWNER_ROLE=owner] node 07-agent-wallet.mjs [walletRole] [agentLabel], default `agent` and `A`.
// Refuses a wallet that another Active agent already uses. --shared-wallet-test skips that, only to set up 24-wallet-binding.mjs.
// Two authorisations: the new wallet's key signs the 162-byte proof, the owner signs the transaction.
import { AccountAddress, getSignature } from '@concordium/web-sdk';
import { mcp } from './mcp.mjs';
import { accountSigningKey, addressOf, CIS8004, readRecord, saveRecord, sendOnce } from './registry.mjs';
import { assertWalletFree } from './wallet-binding.mjs';

const TESTNET_GENESIS = '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';
const args = process.argv.slice(2).filter((a) => a !== '--shared-wallet-test');
const allowShared = args.length < process.argv.length - 2;
const [walletRole = 'agent', label = 'A'] = args;
const step = walletRole === 'agent' ? `setAgentWallet${label}` : `setAgentWallet${label}-${walletRole}`;
const { tokenId } = readRecord()[`register${label}`];
const ownerRole = process.env.OWNER_ROLE ?? 'owner';
const owner = addressOf(ownerRole);
const newWallet = addressOf(walletRole);
const u64 = (n) => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(n));
  return b;
};
const accountBytes = (address) => Buffer.from(AccountAddress.fromBase58(address).decodedAddress);
const readWallet = async () => ({
  ...(await mcp('get_agent_wallet', { token_id: tokenId })),
  ...(await mcp('get_agent_wallet_nonce', { token_id: tokenId })),
});

console.log('before', await readWallet());
await sendOnce(step, ownerRole, async () => {
  if (!allowShared) await assertWalletFree(newWallet, tokenId);
  const deadline = Date.now() + 10 * 60_000;
  const { wallet_set_nonce: nonce } = await mcp('get_agent_wallet_nonce', { token_id: tokenId });
  const canonical = await mcp('set_agent_wallet_canonical_bytes', {
    token_id: tokenId, new_wallet: newWallet, deadline_unix_ms: deadline,
  });
  // Rebuild the documented layout ourselves, so the account key never signs bytes it did not check.
  const expected = Buffer.concat([
    Buffer.from('CIS-8004/v1/setAgentWallet'), u64(tokenId), accountBytes(owner), accountBytes(newWallet),
    u64(nonce), u64(deadline), u64(CIS8004.index), u64(CIS8004.subindex), Buffer.from(TESTNET_GENESIS, 'hex'),
  ]);
  if (canonical.bytes_hex !== expected.toString('hex')) {
    throw new Error(`canonical bytes differ from the documented layout: ${canonical.bytes_hex}`);
  }
  console.log('canonical bytes match the local layout', expected.length);
  const signature = await getSignature(expected, accountSigningKey(walletRole));
  return mcp('build_set_agent_wallet', {
    token_id: tokenId, new_wallet: newWallet, deadline_unix_ms: deadline,
    signature_hex: signature.toString('hex'), sender: owner,
  });
});
const after = await readWallet();
console.log('after', after);
if (after.agent_wallet !== newWallet) throw new Error('agent wallet did not change');
saveRecord(step, { tokenId, agentWallet: after.agent_wallet, walletNonce: after.wallet_set_nonce });

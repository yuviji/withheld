// The broker's four checks, read live from the hosted Agent Registry on testnet. Every unclear answer is a refusal.
import { mcp } from './mcp.mjs';

export async function checkAgent({ agentId, payer, client }, read = mcp) {
  const id = { token_id: agentId };
  const [state, { agent_wallet: wallet }, record, card] = await Promise.all([
    read('is_active', id), read('get_agent_wallet', id), read('agent_of', id), read('verify_agent_card', id),
  ]);
  const checks = {
    // is_active, never check-badge's HTTP code: that is 200 for a revoked agent.
    status: { ok: state.active === true && state.status === 'Active', is: state.exists ? state.status : 'not registered', mustBe: 'Active' },
    // The first, unpaid request has no payer yet.
    payer: payer === undefined
      ? { ok: true, is: 'no payment attached yet', mustBe: wallet }
      : { ok: typeof wallet === 'string' && payer === wallet, is: payer, mustBe: wallet },
    owner: { ok: typeof client === 'string' && record?.owner_account === client, is: record?.owner_account ?? null, mustBe: client },
    card: { ok: card.match === true, is: card.fetched?.sha256_hex ?? null, mustBe: card.on_chain_hash_hex ?? null },
  };
  const failed = Object.keys(checks).filter((name) => !checks[name].ok);
  return { ok: failed.length === 0, failed, checks, checkedAt: new Date().toISOString() };
}

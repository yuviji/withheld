// The broker's six checks. Five are read live from the hosted Agent Registry on testnet; the sixth is in the signed payment.
// Every unclear answer is a refusal. A check that can't run yet (no payment on the first request) is `ok: null`, never a pass.
import { checkMemo } from './deposit-memo.mjs';
import { mcp } from './mcp.mjs';
import { activeAgentsOf } from './wallet-binding.mjs';

// `payment` is { payer, payload, issued }, or undefined for the first, unpaid request.
export async function checkAgent({ agentId, payment, client }, read = mcp) {
  const id = { token_id: agentId };
  const [state, { agent_wallet: wallet }, record, card, bound] = await Promise.all([
    read('is_active', id), read('get_agent_wallet', id), read('agent_of', id), read('verify_agent_card', id),
    payment && activeAgentsOf(payment.payer),
  ]);
  const unpaid = (mustBe) => ({ ok: null, is: 'no payment attached yet', mustBe });
  const checks = {
    // is_active, never check-badge's HTTP code: that is 200 for a revoked agent.
    status: { ok: state.active === true && state.status === 'Active', is: state.exists ? state.status : 'not registered', mustBe: 'Active' },
    payer: payment ? { ok: typeof wallet === 'string' && payment.payer === wallet, is: payment.payer, mustBe: wallet } : unpaid(wallet),
    owner: { ok: typeof client === 'string' && record?.owner_account === client, is: record?.owner_account ?? null, mustBe: client },
    card: { ok: card.match === true, is: card.fetched?.sha256_hex ?? null, mustBe: card.on_chain_hash_hex ?? null },
    // Every Active agent the paying wallet belongs to. It has to be the named agent and no other.
    walletAgents: payment
      ? { ok: bound.agentIds.length === 1 && bound.agentIds[0] === agentId, is: bound.agentIds, mustBe: [agentId], agentsRead: bound.agentsRead, indexedHeight: bound.indexedHeight }
      : unpaid([agentId]),
    memo: payment ? checkMemo(payment.payload, agentId, payment.issued) : unpaid(`agent ${agentId} deposit <reference from the terms>`),
  };
  const notRun = (c) => !payment && c.ok === null;
  const failed = Object.keys(checks).filter((name) => checks[name].ok !== true && !notRun(checks[name]));
  return { ok: failed.length === 0, failed, checks, checkedAt: new Date().toISOString() };
}

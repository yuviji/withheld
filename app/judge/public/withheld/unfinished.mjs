// A wallet owner's registered agent that the wallet hasn't finished (its bind, its pin): the record the owner page keeps
// in the session ({ reservation, txHash, agentId, done, sent, startedAt }) and the lines it shows. No DOM, no wallet.
export const BIND = 'CIS-8004.setAgentWallet';
export const PIN = 'CIS-8004.setAgentURI';
export const LABELS = { [BIND]: 'Bind the agent’s wallet', [PIN]: 'Pin the Agent Card' };
// The server keeps a started agent finishable for an hour (lib/product/agents.mjs RESERVATION_TTL_MS).
export const FINISH_TTL_MS = 3600_000;

export const isExpired = (u, now = Date.now()) => !(now - (u.startedAt ?? 0) < FINISH_TTL_MS);
const nameOf = (u) => (u.agentId ? `Agent ${u.agentId}` : 'Your agent');

// What is still missing, as a clause: "its wallet isn't bound yet" / "its Agent Card isn't pinned yet".
export const missing = (u) => (u.done?.includes(BIND) ? 'its Agent Card isn’t pinned yet' : 'its wallet isn’t bound yet');

// The line under Finish: after the wallet didn't sign (with what to close first), or after a reload.
export function unfinishedLine(u, { refused = true } = {}) {
  const button = u.agentId ? `Finish Agent ${u.agentId}` : 'Finish your agent';
  const state = u.done?.includes(BIND)
    ? `${nameOf(u)} is registered and its wallet is bound, but its Agent Card isn’t pinned yet.`
    : `${nameOf(u)} is registered, but its wallet isn’t bound yet.`;
  return refused ? `${state} Close any open Concordium Wallet window or tab, then press ${button}.` : `${state} Press ${button}.`;
}

// The server's codes for a register that can't be finished from here, and the line for each.
const CANT = {
  expired: 'can’t be finished any more: that has to happen within an hour of creating it.',
  rejected: 'can’t be finished: the chain refused its registration.',
  unfinalized: 'can’t be finished: its registration didn’t go through in time.',
  mismatch: 'can’t be finished from this page.',
};
export const cantFinish = (code) => Object.hasOwn(CANT, code ?? '');
export const cantFinishLine = (u, code) => `${nameOf(u)} ${CANT[code]} Press Create agent to start a new one.`;

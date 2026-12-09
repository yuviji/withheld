// A wallet owner's registered agent that the wallet hasn't finished (its bind, its pin): the record the owner page keeps
// in the session ({ reservation, txHash, agentId, done, sent, startedAt }) and the lines it shows. No DOM, no wallet.
export const BIND = 'CIS-8004.setAgentWallet';
const PIN = 'CIS-8004.setAgentURI';
export const LABELS = { [BIND]: 'Set up the spending wallet', [PIN]: 'Save on-chain' };
// The server keeps a started agent finishable for an hour (lib/product/agents.mjs RESERVATION_TTL_MS).
export const FINISH_TTL_MS = 3600_000;

export const isExpired = (u, now = Date.now()) => !(now - (u.startedAt ?? 0) < FINISH_TTL_MS);
// What is still missing, as a clause.
export const missing = (u) => (u.done?.includes(BIND) ? 'one step is still open' : 'the spending wallet isn’t ready yet');

// The line under Finish: after the wallet didn't sign (with what to close first), or after a reload.
export function unfinishedLine(u, { refused = true } = {}) {
  const state = u.done?.includes(BIND)
    ? 'Your account is almost ready: one step is still open.'
    : 'Your account is open, but the spending wallet isn’t ready yet.';
  return refused ? `${state} Close any open Concordium Wallet window or tab, then press Finish.` : `${state} Press Finish.`;
}

// The server's codes for a register that can't be finished from here, and the line for each.
const CANT = {
  expired: 'can’t be finished any more: that has to happen within an hour of creating it.',
  rejected: 'can’t be finished: the chain refused its registration.',
  unfinalized: 'can’t be finished: its registration didn’t go through in time.',
  mismatch: 'can’t be finished from this page.',
};
export const cantFinish = (code) => Object.hasOwn(CANT, code ?? '');
export const cantFinishLine = (_u, code) => `Your account ${CANT[code]} Press Set limit to start again.`;

// The owner page's agent creation (or a wallet owner's Finish), apart from the DOM so it can be tested (ui.test.mjs).
//   run(onStep) -> agentId               creates or finishes the agent
//   opening(agentId)                     the button says "Opening Agent N…"
//   loadMe(agentId)                      resolves once the owner and that agent's home are read
//   shownAgentId() -> id | null          the agent whose home is on screen
//   unfinished() -> record | null        a wallet owner's agent to finish (unfinished.mjs); clearUnfinished() drops it
// -> { agentId?, focus: 'console' | 'heading' | 'finish' | 'create', line?, error? }: line goes under the button, error
// to the page's alert.
import { cantFinish, cantFinishLine } from './unfinished.mjs';

export async function createFlow({ run, onStep, opening = () => {}, loadMe, shownAgentId, unfinished = () => null, clearUnfinished = () => {} }) {
  try {
    const agentId = await run(onStep);
    opening(agentId);
    await loadMe(agentId);
    // A failed read leaves the agent unread: focus its heading, never another agent's console link.
    return { agentId, focus: shownAgentId() === agentId ? 'console' : 'heading' };
  } catch (error) {
    const u = unfinished();
    if (u && cantFinish(error?.code)) {
      clearUnfinished();
      await loadMe(u.agentId ?? undefined).catch(() => {});
      return { focus: 'create', line: cantFinishLine(u, error.code) };
    }
    const line = error?.name === 'WalletError' ? error.line : null;
    const out = { line, error: line ? null : error };
    if (!u) return { ...out, focus: 'create' };
    // A registered agent the wallet didn't finish: show it, and Finish.
    await loadMe(u.agentId ?? undefined).catch(() => {});
    return { ...out, focus: 'finish' };
  }
}

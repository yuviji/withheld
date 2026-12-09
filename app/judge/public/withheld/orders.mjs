import { money } from './money.mjs';

// What the shop's checkout page hands the agent console: an instruction the agent's planner reads back as this item.
export const instructionFor = (item, qty = 1) => `buy ${qty} of ${item.name}`;

const priced = (e) => money({ amount: e.amountCcd, symbol: e.currency && e.currency !== 'CCD' ? e.currency : 'CCD', decimals: 6 });

// One line per agent run event (ARCHITECTURE.md, "Agent run stream"), in the console's voice (design/system/DIRECTION.md
// §7, Step): the runner's own lines verbatim where it writes one, a fixed template from the event's fields otherwise.
// -> { text, tx?, checks?, kind } | null
export function runLine(e) {
  switch (e.event) {
    case 'planned':
      return { kind: e.event, text: e.planner === 'grok'
        ? `${e.line} Grok planned it from your words, the shop’s list and my limit. It never saw who my owner is.`
        : e.line };
    case 'note':
    case 'resumed':
      return { kind: e.event, text: e.line };
    case 'checkout':
      return { kind: e.event, text: e.proofNeeded
        ? `The shop answered 402 for ${priced(e)}. Before its key co-signs, it asks my owner one fact: ${e.asks}.`
        : `The shop answered 402 for ${priced(e)}. It already holds my owner’s proof of ${e.asks ?? 'its fact'}.` };
    case 'needs-owner':
      return { kind: e.event, text: `Waiting for the owner: ${e.request?.question ?? 'a proof'}` };
    case 'signed':
      return { kind: e.event, text: `I signed ${priced(e)} from my registered wallet.` };
    case 'checked':
      return { kind: e.event, text: e.sign ? `The shop ran its ${e.checks?.length ?? ''} checks. All passed.`.replace('its  checks', 'its checks') : 'A shop check didn’t pass, so the shop didn’t sign.', checks: e.sign ? undefined : e.checks };
    case 'submitted':
      return { kind: e.event, text: 'The shop co-signed and sent the payment as sponsor.', tx: e.tx };
    case 'error':
      return { kind: e.event, text: e.line ?? e.message };
    default:
      return null;
  }
}

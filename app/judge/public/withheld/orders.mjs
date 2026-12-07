// What the shop's checkout page hands the agent console: an instruction the agent's planner reads back as this item.
export const instructionFor = (item, qty = 1) => `buy ${qty} ${qty === 1 ? 'bottle' : 'bottles'} of ${item.name}`;

// One line per agent run event (ARCHITECTURE.md, "Agent run stream"). -> { text, tx?, checks?, kind } | null
export function runLine(e) {
  switch (e.event) {
    case 'planned':
    case 'note':
    case 'resumed':
      return { kind: e.event, text: e.line };
    case 'checkout':
      return { kind: e.event, text: `The shop asks for ${e.amountCcd} CCD over x402${e.proofNeeded ? `, and for the owner’s proof: ${e.asks}` : ''}.` };
    case 'needs-owner':
      return { kind: e.event, text: `Asked the owner: ${e.request?.question ?? 'a proof'}` };
    case 'signed':
      return { kind: e.event, text: `Signed the ${e.amountCcd} CCD payment with its own wallet key. The shop decides whether to co-sign.` };
    case 'checked':
      return { kind: e.event, text: e.sign ? 'The shop’s checks passed; it co-signs.' : 'A shop check failed; the shop didn’t sign.', checks: e.checks };
    case 'submitted':
      return { kind: e.event, text: 'Payment sent, sponsored by the shop.', tx: e.tx };
    case 'error':
      return { kind: e.event, text: e.message };
    default:
      return null;
  }
}

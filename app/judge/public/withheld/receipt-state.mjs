// What a read-back receipt page may say. "Paid." needs only the shop's co-signature: only the shop's key sponsors, and
// it signs only after its checks, which include that the payer is the agent's registered wallet. The badge needs more,
// and is read live: the agent's wallet (or its on-chain key) matches the payer and the registry says Active.
export function receiptState(r, view) {
  const paid = r.sponsoredByShop === true;
  const fromAgent = Boolean(r.payer) && ((Boolean(view?.wallet) && view.wallet === r.payer)
    || (Boolean(view?.walletPublicKey) && view.walletPublicKey === r.agentPublicKey));
  const status = view?.status ?? null;
  return { paid, status, badge: paid && fromAgent && status === 'Active' ? view.badge ?? null : null };
}

// What the agent console does with a run's result, given the receipt it put on screen when the agent signed (`live`).
// 'cosign': that receipt is the paid one (no-op if its `submitted` event already co-signed it). 'refuse': the shop's
// check refused it, in place. 'build': nothing on screen to change, so build the final receipt. 'clear': no receipt.
export function finishStep({ outcome, stage } = {}, live = false) {
  if (outcome === 'accepted') return live ? 'cosign' : 'build';
  if (outcome === 'refused' && stage !== 'planner') return live ? 'refuse' : 'build';
  return 'clear';
}

// A stopped run's waiting receipt is dropped unless the shop already answered it.
export const dropOnStop = (live) => Boolean(live) && !live.dataset?.cosigned && !live.dataset?.refused;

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

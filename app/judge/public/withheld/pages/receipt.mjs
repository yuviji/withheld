// A receipt: /shop/<key>/receipt/<tx hash> -> GET /shops/<key>/receipts/<tx hash>, drawn as the design's receipt.
// It is read back from the chain, which gives the shop's public key but not the two signatures (signaturesRecovered:
// false; ARCHITECTURE.md). So each hand is drawn from the signer's own public key (the agent wallet's from its on-chain
// credential, the shop's sponsor key); slant and pressure come from the key itself, never from another payment's
// signature. The agent console's receipt, from the pay response, has both keys and both signatures.
import { api } from '../api.mjs';
import { checksTable, fee, paidStatusLine, receiptView, when } from '../receipt-view.mjs';
import { $, fail, h, show, txLinks } from '../ui.mjs';

const [, , key, , id] = location.pathname.split('/');

try {
  const r = await api.receipt(key, id);
  document.title = `Receipt ${r.id} · Withheld`;
  const view = await api.agent(r.agentId).then((a) => a, () => null); // live; unsaid when unread
  const status = view?.status ?? null;
  // A receipt is the shop's act: it co-signed (sponsored) a payment from the agent's own registered wallet. A revoked
  // agent's wallet is cleared in the registry, so there the wallet's key, read from its credential, stands in.
  const fromAgent = r.payer && ((view?.wallet && view.wallet === r.payer) || (view?.walletPublicKey && view.walletPublicKey === r.agentPublicKey));
  const paid = r.sponsoredByShop === true && Boolean(fromAgent);
  $('#receipt-h').textContent = paid ? 'Paid.' : 'A transfer to the shop.';
  $('#receipt-sub').textContent = paid ? 'Nothing ships: this is a demo shop.' : 'The shop didn’t co-sign it, or it wasn’t sent from this agent’s registered wallet.';
  $('#receipt-line').textContent = paid ? r.slipLine ?? '' : '';
  $('#receipt-slot').replaceChildren(...(paid ? [receiptView({
    shopName: r.shopName, agentName: r.agentName, agentId: r.agentId, amountCcd: r.amountCcd, lines: r.lines, at: r.finalizedAt ?? r.at,
    line: r.slipLine, tx: r.tx, fee: fee(r.tx?.sponsorFeeCcd), payer: r.payer, sponsor: r.tx?.sponsor,
    agentKey: r.agentPublicKey, agentSig: r.paymentSigHex, shopKey: r.sponsorPublicKey, shopSig: r.sponsorSigHex,
    status, statusLine: paidStatusLine(status), badge: status === 'Active' ? view.badge : null,
  })] : []));
  $('#r-shop').textContent = r.shopName;
  $('#r-agent').replaceChildren(paid ? r.agentName : `Named in the memo: ${r.agentName}`, ' · ', h('a', { href: api.cardUrl(r.agentId) }, 'Agent Card'));
  $('#r-payer').textContent = r.payer;
  $('#r-amount').textContent = `${r.amountCcd} ${r.currency}`;
  $('#r-tx').replaceChildren(txLinks(r.tx) ?? '');
  $('#r-fee').textContent = r.tx?.sponsorFeeCcd != null
    ? `${fee(r.tx.sponsorFeeCcd)} CCD, paid by the shop as sponsor; the agent paid ${r.tx.senderFeeCcd != null ? fee(r.tx.senderFeeCcd) : 'no'} CCD in fees`
    : 'unknown';
  $('#r-fee').title = r.tx?.sponsorFeeCcd != null ? `Exactly ${r.tx.sponsorFeeCcd} CCD on chain` : '';
  $('#r-final').textContent = r.finalizedAt ? when(r.finalizedAt) : 'not read yet';
  $('#r-lines').replaceChildren(...(r.lines ?? []).map((l) => h('li', {}, `${l.qty} × ${l.name}, ${l.subtotalCcd} CCD`)));
  $('#r-checks').replaceChildren(...checksTable(r.checks ?? []).children);
  show($('#r-checks'), Boolean(r.checks?.length));
  show($('#r-checks-head'), Boolean(r.checks?.length));
  $('#r-hands').textContent = r.signaturesRecovered
    ? 'Drawn from each signer’s key and this payment’s signatures.'
    : `Read back from the chain, which doesn’t return a transaction’s signatures. Each hand is drawn from the signer’s key.`;
  show($('#receipt'), true);
} catch (x) {
  $('#receipt-h').textContent = 'Receipt';
  show($('#receipt-sub'), false);
  fail($('#error'), x);
}

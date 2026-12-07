// A receipt: /shop/<key>/receipt/<id> -> GET /shops/<key>/receipts/<id>, drawn as the design's receipt.
// The record carries the shop's co-signature (sponsorSigHex) but not the signers' public keys or the agent's payment
// signature, so the hands are drawn from the payer's and sponsor's account addresses (receipt-view.mjs) until the
// record adds agentPublicKey, paymentSigHex and sponsorPublicKey.
import { api } from '../api.mjs';
import { checksTable, fee, receiptView, when } from '../receipt-view.mjs';
import { $, fail, h, show, txLinks } from '../ui.mjs';

const [, , key, , id] = location.pathname.split('/');

try {
  const r = await api.receipt(key, id);
  document.title = `Receipt ${r.id} · Withheld`;
  $('#receipt-h').textContent = 'Paid.';
  $('#receipt-line').textContent = r.slipLine ?? '';
  $('#receipt-slot').replaceChildren(receiptView({
    shopName: r.shopName, agentName: r.agentName, agentId: r.agentId, amountCcd: r.amountCcd, lines: r.lines, at: r.finalizedAt ?? r.at,
    line: r.slipLine, tx: r.tx, fee: fee(r.tx?.sponsorFeeCcd), payer: r.payer, sponsor: r.tx?.sponsor,
    agentKey: r.agentPublicKey, agentSig: r.paymentSigHex, shopKey: r.sponsorPublicKey, shopSig: r.sponsorSigHex,
  }));
  $('#r-shop').textContent = r.shopName;
  $('#r-agent').replaceChildren(r.agentName, ' · ', h('a', { href: api.cardUrl(r.agentId) }, 'Agent Card'));
  $('#r-payer').textContent = r.payer;
  $('#r-amount').textContent = `${r.amountCcd} ${r.currency}`;
  $('#r-tx').replaceChildren(txLinks(r.tx) ?? '');
  $('#r-fee').textContent = r.tx?.sponsorFeeCcd != null
    ? `${r.tx.sponsorFeeCcd} CCD, paid by the shop as sponsor; the agent paid ${r.tx.senderFeeCcd ?? 'no'} CCD in fees`
    : 'unknown';
  $('#r-final').textContent = r.finalizedAt ? when(r.finalizedAt) : 'not read yet';
  $('#r-lines').replaceChildren(...(r.lines ?? []).map((l) => h('li', {}, `${l.qty} × ${l.name}, ${l.subtotalCcd} CCD`)));
  $('#r-checks').replaceChildren(...checksTable(r.checks ?? []).children);
  show($('#receipt'), true);
} catch (x) {
  $('#receipt-h').textContent = 'Receipt';
  show($('#receipt-sub'), false);
  fail($('#error'), x);
}

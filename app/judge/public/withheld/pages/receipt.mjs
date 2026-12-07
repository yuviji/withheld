// A receipt: /shop/<key>/receipt/<tx hash> -> GET /shops/<key>/receipts/<tx hash>, drawn as the design's receipt.
// It is read back from the chain, which gives the shop's public key but not the two signatures (signaturesRecovered:
// false; ARCHITECTURE.md). So the hands here are the documented fallback: the shop's hand from its real key, the
// agent's from its key when this tab's owner owns it (GET /agents/:id/receipts), else from its wallet address; slant
// and pressure come from the key itself, never from another payment's signature. The agent console's receipt, from
// the pay response, has both keys and both signatures.
import { api, session } from '../api.mjs';
import { checksTable, fee, paidStatusLine, receiptView, when } from '../receipt-view.mjs';
import { $, fail, h, show, txLinks } from '../ui.mjs';

const [, , key, , id] = location.pathname.split('/');

try {
  const r = await api.receipt(key, id);
  if (!r.agentPublicKey && session.token()) {
    const mine = await api.receipts(r.agentId).catch(() => []);
    r.agentPublicKey = mine.find((x) => x.tx?.hash === r.id)?.agentPublicKey ?? null;
  }
  document.title = `Receipt ${r.id} · Withheld`;
  $('#receipt-h').textContent = 'Paid.';
  $('#receipt-line').textContent = r.slipLine ?? '';
  const status = await api.agent(r.agentId).then((a) => a.status ?? null, () => null); // live; unsaid when unread
  $('#receipt-slot').replaceChildren(receiptView({
    shopName: r.shopName, agentName: r.agentName, agentId: r.agentId, amountCcd: r.amountCcd, lines: r.lines, at: r.finalizedAt ?? r.at,
    line: r.slipLine, tx: r.tx, fee: fee(r.tx?.sponsorFeeCcd), payer: r.payer, sponsor: r.tx?.sponsor,
    agentKey: r.agentPublicKey, agentSig: r.paymentSigHex, shopKey: r.sponsorPublicKey, shopSig: r.sponsorSigHex,
    status, statusLine: paidStatusLine(status),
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
  show($('#r-checks'), Boolean(r.checks?.length));
  show($('#r-checks-head'), Boolean(r.checks?.length));
  $('#r-hands').textContent = r.signaturesRecovered
    ? 'Drawn from each signer’s key and this payment’s signatures.'
    : `Read back from the chain, which doesn’t return a transaction’s signatures. Each hand is drawn from the signer’s key${r.agentPublicKey ? '' : ' (the agent’s from its wallet address)'}.`;
  show($('#receipt'), true);
} catch (x) {
  $('#receipt-h').textContent = 'Receipt';
  show($('#receipt-sub'), false);
  fail($('#error'), x);
}

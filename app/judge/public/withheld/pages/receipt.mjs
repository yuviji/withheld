// A receipt: /shop/<key>/receipt/<tx hash> -> GET /shops/<key>/receipts/<tx hash>, drawn as the design's receipt.
// It is read back from the chain, which gives the shop's public key but not the two signatures (signaturesRecovered:
// false; ARCHITECTURE.md). So each hand is drawn from the signer's own public key (the agent wallet's from its on-chain
// credential, the shop's sponsor key); slant and pressure come from the key itself, never from another payment's
// signature. The agent console's receipt, from the pay response, has both keys and both signatures.
import { api } from '../api.mjs';
import { receiptState } from '../receipt-state.mjs';
import { money } from '../money.mjs';
import { checksTable, fee, inkedKey, paidStatusLine, receiptView, when } from '../receipt-view.mjs';
import { $, fail, h, show, txLinks } from '../ui.mjs';

const [, , key, , id] = location.pathname.split('/');
for (const a of [$('#r-shop-top'), $('#r-browse')]) if (a) a.href = `/shop/${encodeURIComponent(key)}`;

try {
  const r = await api.receipt(key, id);
  document.title = `Receipt ${r.id} · Withheld`;
  const view = await api.agent(r.agentId).then((a) => a, () => null); // live; unsaid when unread
  // Paid: the shop co-signed. Badge: also the agent's wallet paid it and the registry says Active, read now (receipt-state.mjs).
  const { paid, status, badge } = receiptState(r, view);
  $('#receipt-h').textContent = paid ? 'Paid.' : 'A transfer to the shop.';
  $('#receipt-sub').textContent = paid ? '' : 'The shop didn’t co-sign it.';
  show($('#receipt-sub'), !paid);
  $('#receipt-line').textContent = paid ? r.slipLine ?? '' : '';
  let animateHands = false;
  if (paid && id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seenKey = inkedKey(id);
    let seen = false;
    try { seen = sessionStorage.getItem(seenKey) === '1'; } catch { seen = false; }
    if (!seen) {
      animateHands = true;
      try { sessionStorage.setItem(seenKey, '1'); } catch { /* private mode plays again next load */ }
    }
  }
  $('#receipt-slot').replaceChildren(...(paid ? [receiptView({
    shopName: r.shopName, agentName: r.agentName, agentId: r.agentId, amountCcd: r.amountCcd, currency: r.currency, audit: r.audit, lines: r.lines, at: r.finalizedAt ?? r.at,
    line: r.slipLine, tx: r.tx, fee: fee(r.tx?.sponsorFeeCcd), payer: r.payer, sponsor: r.tx?.sponsor,
    agentKey: r.agentPublicKey, agentSig: r.paymentSigHex, shopKey: r.sponsorPublicKey, shopSig: r.sponsorSigHex,
    status, statusLine: paidStatusLine(status), badge, animateHands,
  })] : []));
  $('#r-shop').textContent = r.shopName;
  if ($('#r-shop-top')) $('#r-shop-top').textContent = r.shopName;
  $('#r-agent').replaceChildren(paid ? r.agentName : `Named in the memo: ${r.agentName}`, ' · ', h('a', { href: api.cardUrl(r.agentId) }, 'Agent Card'));
  $('#r-payer').textContent = r.payer;
  $('#r-amount').textContent = money({ amount: r.amountCcd, symbol: r.currency || 'CCD', decimals: 6 });
  $('#r-tx').replaceChildren(txLinks(r.tx) ?? '');
  const auditTx = txLinks(r.audit?.record);
  $('#r-audit').replaceChildren(auditTx ?? '');
  show($('#r-audit-dt'), Boolean(auditTx));
  show($('#r-audit'), Boolean(auditTx));
  $('#r-fee').textContent = r.tx?.sponsorFeeCcd != null
    ? `${fee(r.tx.sponsorFeeCcd)} CCD, paid by the shop as sponsor; the agent paid ${r.tx.senderFeeCcd != null ? fee(r.tx.senderFeeCcd) : 'no'} CCD in fees`
    : 'unknown';
  $('#r-fee').title = r.tx?.sponsorFeeCcd != null ? `Exactly ${r.tx.sponsorFeeCcd} CCD on chain` : '';
  $('#r-final').textContent = r.finalizedAt ? when(r.finalizedAt) : 'not read yet';
  const symbol = r.currency || 'CCD';
  $('#r-lines').replaceChildren(...(r.lines ?? []).map((l) => h('li', {}, `${l.qty} × ${l.name}, ${money({ amount: l.subtotalCcd, symbol, decimals: 6 })}`)));
  $('#r-checks').replaceChildren(...checksTable(r.checks ?? []).children);
  show($('#r-checks'), Boolean(r.checks?.length));
  show($('#r-checks-head'), Boolean(r.checks?.length));
  show($('#r-hands-dt'), paid);
  show($('#r-hands'), paid); // the hands are only drawn for a co-signed payment
  $('#r-hands').textContent = r.signaturesRecovered
    ? 'Drawn from each signer’s key and this payment’s signatures.'
    : `Read back from the chain, which doesn’t return a transaction’s signatures. Each hand is drawn from the signer’s key.`;
  show($('#receipt'), true);
} catch (x) {
  $('#receipt-h').textContent = 'Receipt';
  show($('#receipt-sub'), false);
  fail($('#error'), x);
}

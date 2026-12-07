// A receipt: /shop/<key>/receipt/<id> -> GET /shops/<key>/receipts/<id>.
import { api } from '../api.mjs';
import { $, fail, h, show, time, txLinks } from '../ui.mjs';

const [, , key, , id] = location.pathname.split('/');

try {
  const r = await api.receipt(key, id);
  document.title = `Receipt ${r.id} · Withheld`;
  $('#receipt-h').textContent = `Receipt from the ${r.shopName}`;
  $('#receipt-line').textContent = r.slipLine ?? '';
  $('#r-shop').textContent = r.shopName;
  $('#r-agent').replaceChildren(r.agentName, ' (', h('a', { href: api.cardUrl(r.agentId) }, 'Agent Card'), ')');
  $('#r-payer').textContent = r.payer;
  $('#r-amount').textContent = `${r.amountCcd} ${r.currency}`;
  $('#r-tx').replaceChildren(txLinks(r.tx) ?? '');
  $('#r-fee').textContent = r.tx?.sponsorFeeCcd != null
    ? `${r.tx.sponsorFeeCcd} CCD, paid by the shop (sponsor); the agent paid ${r.tx.senderFeeCcd ?? 'no'} CCD in fees`
    : 'unknown';
  $('#r-final').textContent = r.finalizedAt ? time(r.finalizedAt) : 'not read yet';
  $('#r-lines').replaceChildren(...(r.lines ?? []).map((l) => h('li', {}, `${l.qty} × ${l.name}, ${l.subtotalCcd} CCD`)));
  $('#r-checks').replaceChildren(...(r.checks ?? []).map((c) => h('li', { dataset: { ok: String(c.ok) } }, `${c.ok ? 'Yes' : 'No'}: ${c.reason ?? c.id}`)));
  show($('#receipt'), true);
} catch (x) {
  fail($('#error'), x);
}

// Landing: the recorded receipt and whether this deploy can create accounts (GET /api/v1). The receipt is Agent 1926's
// purchase at the product's Wine shop (sponsor 2yHPLU4B…), so the shop signs here in the same hand as on every
// other page. Facts from the shop's chain read-back (/shops/wine/receipts/<tx>); both signatures from the transaction
// itself (gRPC getBlockItems: sender and sponsor signature 0/0); the bottle from the pay response.
import { api } from '../api.mjs';
import { receiptView } from '../receipt-view.mjs';
import { $, fail, say } from '../ui.mjs';

const recorded = {
  shopName: 'Wine shop', agentName: 'Agent 1926', amountCcd: '18', at: '2026-12-07T08:46:59.033Z',
  lines: [{ name: 'Ridge Line Red 2019', qty: 1 }],
  line: '21 or older. Name withheld.', fee: '7.30', badge: 'JyP9WR6TY4CNQCwStYRCt',
  tx: '6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d',
  agentKey: 'bf72f24e1181e6e02b3db7c097b5e41b77c7550e748a9613e342335940cb72dd',
  agentSig: '6d84193df669fbe98267917f842381da617d2a9cc219e1342cf56b901c7fbd462233be3fd8b7ea9f229f7eba4788215b6368ff2546a153f59030a72e17727505',
  shopKey: 'f7e9c3166088becf79227bafa331f0b3b630616a08f13e3723e26e149815aa3c',
  shopSig: 'abc17c1e54946bdf75e5b4a71748b2362d3f6b8c60b01d97c52a7ca21212c9eaf4ccdc77e40f2f6a2e5e46d8fdb9537f5aa7178f501fd98d52775590e2ed7506',
};

// A first visit in this browser session watches the shop's key co-sign this recorded payment once: the hand writes on and
// its line replaces "Checking before it signs." Later visits and reduced
// motion show it drawn.
const seen = (() => { try { return sessionStorage.getItem('withheld.inked') === '1'; } catch { return true; } })();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const receipt = seen || reduced ? receiptView(recorded) : receiptView({ ...recorded, pending: true, tx: undefined, fee: undefined, badge: null });
$('#recorded-receipt').replaceChildren(receipt);
if (!seen && !reduced) {
  try { sessionStorage.setItem('withheld.inked', '1'); } catch { /* private mode: it plays again next visit */ }
  document.fonts.ready.then(() => setTimeout(() => receipt.cosign(recorded), 400));
}

const status = $('#status');
try {
  const s = await api.status();
  say(status, s.ready ? 'Live on Concordium testnet' : 'Concordium testnet · read-only right now');
  status.parentElement.classList.toggle('is-live', Boolean(s.ready));
  if (!s.ready) status.title = `Can’t create owners or agents (missing ${s.missing.join(', ')}).`;
} catch (err) {
  fail(status, err);
}

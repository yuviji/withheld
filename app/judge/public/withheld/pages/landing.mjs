// Landing: the recorded receipt (Agent 1799's real payment, run-20261206232027-4760e3 in recorded-runs.json, both
// hands from that payment's own keys and signatures) and whether this deploy can create accounts (GET /api/v1).
import { api } from '../api.mjs';
import { receiptView } from '../receipt-view.mjs';
import { $, fail, say } from '../ui.mjs';

$('#recorded-receipt').replaceChildren(receiptView({
  shopName: 'Demo wine shop', agentName: 'Agent 1799', amountCcd: '1.00', at: '2026-12-06T23:20:35.033Z',
  line: '21 or older. Name withheld.', fee: '7.41', badge: 'JyP9U26JEmrW2MmEkefbm',
  tx: '39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5',
  agentKey: '20e828d2577cd273fc7d5c4fbae689121722f1cd3c5e65ca1bade933e65b148c',
  agentSig: '6d482079490ea1d383e5858063abb6688cfc250b5cf1d9cf5c60cea53903ec4cd7ebeda660822dac1914a08b3c49dfbee80ba935f9f97dd3625f5b2f158d3904',
  shopKey: '19765d9f846944944123492a91b1625022a7682f082f59dc7bdba723a5ed4446',
  shopSig: 'b8966fe8b0d7188052fc62beca0b3cdd14dc23b3bcc3424678f50ae4d3d7f289dd9efc0a6869f60ba7d0e750eeff772dbd5ff617fac30c5207419ffb9d0a5606',
}));

const status = $('#status');
try {
  const s = await api.status();
  say(status, s.ready ? `Live on ${s.network}.` : `This deploy is read-only right now: it can’t create owners or agents (missing ${s.missing.join(', ')}).`);
} catch (err) {
  fail(status, err);
}

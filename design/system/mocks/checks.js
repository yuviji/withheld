// The checks table: id -> label (DIRECTION.md §7), verdict word from ok (true "passes", false "fails", null "not checked"),
// and the reason exactly as the API sends it, with a leading "not checked: " removed because the verdict says it.
// <table class="checks" data-checks="r1865 | limit1865 | err1865 | r1866"></table>
const CHECK_LABELS = {
  payment: 'x402 payment signed for this order',
  challenge: 'One-time challenge from this shop',
  proof: 'Proof checked at Concordium’s verifier',
  binding: 'Proof made for this shop',
  status: 'Agent Registry: Active',
  payer: 'Paid from the agent’s registered wallet',
  owner: 'Proof from the agent’s registered owner',
  consent: 'Owner still lends this fact to this shop',
  limit: 'Within the agent’s spending limit',
  customer: 'Already a customer of this broker',
};
const W1865 = '3vprYkcT6Fwht7JBBSmsvD8SQjm8h37sx3paEtXowLuMhr625V';
const O1865 = '3c3MhG5fPQMcvGV1R8Hj1waEqZf5kapLSTpXbWTXKGou4smTCZ';
const base1865 = (over = {}) => [
  ['payment', true, 'valid x402 payment; its memo names this agent and this order'],
  ['challenge', true, 'issued by demo-wine-shop for Agent 1865, used once'],
  ['proof', true, 'valid at Concordium’s hosted verifier'],
  ['binding', true, 'answers demo-wine-shop’s one-time proof request for Agent 1865, proved 2026-12-07T03:02:45.176Z'],
  ['status', true, 'Active'],
  ['payer', true, `the registered wallet ${W1865}`],
  ['owner', true, `credential held by the registry owner ${O1865}`],
  ['consent', true, 'the owner lends it'],
  ['limit', true, '18 CCD; 0 of 60 CCD paid today; 25 CCD a payment'],
].map(([id, ok, reason]) => (over[id] ? [id, ...over[id]] : [id, ok, reason]));
const CHECKS = {
  r1865: base1865(),                                                    // receipt rcpt-20261207030255734-84d358
  limit1865: base1865({ limit: [false, '32 CCD over 25 CCD a payment'] }), // refusal ref-20261207030321581-826227 (its own limit row)
  err1865: base1865({ proof: [null, 'not checked: verifier unavailable'], binding: [null, 'not checked: no valid proof'], owner: [null, 'not checked: no valid proof'] }), // drawn state
  r1866: [                                                              // grant refusal for Agent 1866, 03:04:00 UTC
    ['proof', false, 'verifier 400: "Invalid cryptographic proofs: The credential was not valid.."'],
    ['binding', null, 'not checked: no valid proof'],
    ['status', true, 'Active'],
    ['owner', null, 'not checked: no valid proof'],
  ],
};
for (const t of document.querySelectorAll('table[data-checks]')) {
  t.innerHTML = '<tbody>' + CHECKS[t.dataset.checks].map(([id, ok, reason]) => {
    const word = ok === true ? 'passes' : ok === false ? 'fails' : 'not checked';
    const cls = ok === false ? ' class="verdict-fails"' : ok === null ? ' class="verdict-none"' : '';
    const text = reason.replace(/^not checked: /, '').replace(/\b[1-9A-HJ-NP-Za-km-z]{50}\b/g, (a) => `<span class="mono" title="${a}">${a.slice(0, 8)}…${a.slice(-5)}</span>`);
    return `<tr><td>${CHECK_LABELS[id]}</td><td${cls}>${word}</td><td class="reason">${text}</td></tr>`;
  }).join('') + '</tbody>';
}

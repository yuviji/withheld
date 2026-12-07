// The receipt, one function and a few presets, so every mock draws the same object from real records.
//   <div data-receipt="r1865 | r1799 | r1866 | limit1865 | err1865" [data-floating]>
// Times are shown in the viewer's zone; the mocks are rendered as a viewer in PST (UTC-8).
const short = (s, a = 8, b = 6) => `${s.slice(0, a)}…${s.slice(-b)}`;
const explorer = (h) => `https://ccdexplorer.io/testnet/transaction/${h}`;
const scan = (h) => `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${h}`;

const RECEIPTS = {
  // Agent 1865, product e2e: rcpt-20261207030255734-84d358, finalized 03:02:51 UTC = Sun Dec 6, 7:02 PM PST.
  r1865: {
    meta: ['Paid by Agent 1865', 'Sun Dec 6, 7:02 PM PST'], amount: '18 CCD', item: ['Ridge Line Red 2019', '1 bottle'],
    agent: { name: 'Agent 1865', key: 'a1865', badge: 'JyP9VGL5iUmknbSqkcn7S' },
    shop: { key: 'shop', sig: 'shop5dc4', line: ['21 or older.', 'Name withheld.'] },
    tx: '5dc4c82516e4135840d110345607f287cefb79af6427f7be5cfd6ab41510fdc3', fee: 'Fee 7.34 CCD, paid by the shop.',
  },
  // Agent 1799, judge path: run-20261206232027-4760e3, finalized 23:20:35 UTC = Sun Dec 6, 3:20 PM PST.
  r1799: {
    meta: ['Paid by Agent 1799', 'Sun Dec 6, 3:20 PM PST'], amount: '1.00 CCD',
    agent: { name: 'Agent 1799', key: 'a1799', sig: 'pay39f0', badge: 'JyP9U26JEmrW2MmEkefbm' },
    shop: { key: 'shop', sig: 'shop39f0', line: ['21 or older.', 'Name withheld.'] },
    tx: '39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5', fee: 'Fee 7.41 CCD, paid by the shop.',
  },
  // Agent 1866 (born-2008 owner): refused when the owner's proof came back, 03:04:00 UTC = 7:04 PM PST. It never signed.
  r1866: {
    meta: ['Agent 1866 · nothing sent', 'Sun Dec 6, 7:04 PM PST'], refused: true,
    agent: { name: 'Agent 1866', unsigned: 'Never signed: the shop asks for the fact before any payment.' },
    shop: { line: ['Can’t prove 21 or older.', 'The shop didn’t sign.'] },
    foot: 'Nothing was sent to testnet.',
  },
  // Agent 1865 told to try past its own limit (ignoreLimit): ref-20261207030321581-826227, 03:03:21 UTC = 7:03 PM PST.
  limit1865: {
    meta: ['Agent 1865 · nothing sent', 'Sun Dec 6, 7:03 PM PST'], refused: true, item: ['Old Vine Reserve 2016', '32 CCD'],
    agent: { name: 'Agent 1865', key: 'a1865', sub: 'Active in the Agent Registry' },
    shop: { line: ['Over Agent 1865’s limit of 25 CCD a payment.', 'The shop didn’t sign.'] },
    foot: 'Nothing was sent to testnet.',
  },
  // A drawn state, not a recorded run: the verifier can't be reached while Agent 1865 pays.
  err1865: {
    meta: ['Agent 1865 · nothing sent', 'Mock state'], refused: true, item: ['Ridge Line Red 2019', '18 CCD'],
    agent: { name: 'Agent 1865', key: 'a1865', sub: 'Active in the Agent Registry' },
    shop: { line: ['The shop couldn’t', 'check the proof.'] },
    foot: 'Nothing was sent to testnet.',
  },
};

function receiptHTML(id, { floating } = {}) {
  const r = RECEIPTS[id];
  const hand = (who, label) => `<div class="sign-mark"><svg class="hand" data-key="${who.key}" ${who.sig ? `data-sig="${who.sig}"` : ''} aria-label="${label}"></svg></div>`;
  const a = r.agent;
  const agentSub = a.badge
    ? `<p class="sign-sub"><img src="../brand/Badge_Light_Square_Logomark.svg" alt="Verified by Concordium"><span class="mono muted">${short(a.badge)}</span></p>`
    : `<p class="sign-sub muted t-small">${a.sub ?? a.unsigned}</p>`;
  const agent = a.unsigned
    ? `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">${a.name}</p>${agentSub}</div>`
    : `<div class="sign">${hand(a, `${a.name}'s signature`)}<div class="sign-rule"></div><p class="sign-name">${a.name}</p>${agentSub}</div>`;
  const keep = (t) => (t.length <= 26 ? `<span class="nb">${t}</span>` : `<span class="sentence">${t}</span>`); // short sentences never break; long ones wrap but start on their own line
  const line = `<p class="sign-line${r.refused ? ' refusal' : ''}">${keep(r.shop.line[0])} ${keep(r.shop.line[1])}</p>`;
  const shop = r.shop.sig
    ? `<div class="sign">${hand(r.shop, "The shop's signature")}<div class="sign-rule"></div><p class="sign-name">Demo wine shop</p>${line}</div>`
    : `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p>${line}</div>`;
  const trail = r.refused ? '<p class="receipt-amount refused-word">Refused</p>' : `<p class="receipt-amount">${r.amount}</p>`;
  const item = r.item ? `<p class="receipt-item"><span>${r.item[0]}</span><span class="muted">${r.item[1]}</span></p>` : '';
  const foot = r.tx
    ? `<span>${r.fee} <span class="mono hash">${short(r.tx)}</span></span><span class="links"><a href="${explorer(r.tx)}">CCDExplorer</a><a href="${scan(r.tx)}">CCDScan</a></span>`
    : `<span>${r.foot}</span>`;
  return `<article class="receipt${floating ? ' floating' : ''}${r.refused ? ' receipt-refused' : ''}" aria-label="Receipt">
    <header class="receipt-head"><div><p class="receipt-shop">Demo wine shop</p><p class="receipt-meta">${r.meta[0]}<br>${r.meta[1]}</p></div>${trail}</header>
    ${item}
    <div class="receipt-signs">${agent}${shop}</div>
    <hr class="receipt-tear"><footer class="receipt-foot">${foot}</footer>
  </article>`;
}

for (const el of document.querySelectorAll('[data-receipt]')) {
  el.innerHTML = receiptHTML(el.dataset.receipt, { floating: 'floating' in el.dataset });
}

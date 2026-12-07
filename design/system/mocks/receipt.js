// The receipt, as one function, so every mock draws the same object. <div data-receipt="accepted|refused|waiting" data-item="…">
// Values are the real runs in data.js / app/judge/recorded-runs.json. data-item is a mock catalogue line (see DIRECTION.md §9).
const TX = '39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5';
const BADGE_1799 = 'JyP9U26JEmrW2MmEkefbm';

function receiptHTML(kind, { item, floating } = {}) {
  const itemRow = item ? `<p class="receipt-item"><span>${item}</span><span class="muted">1 bottle</span></p>` : '';
  const badge = `<p class="sign-sub"><img src="../brand/Badge_Light_Square_Logomark.svg" alt="Verified by Concordium"><span class="mono muted"><span class="badge-long">${BADGE_1799.slice(0, 8)}…${BADGE_1799.slice(-6)}</span></span></p>`;
  const agent = kind === 'refused'
    ? `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="a1849" data-sig="pay1849" aria-label="Agent 1849's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Agent 1849</p><p class="sign-sub muted t-small">Second fictional owner</p></div>`
    : `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="a1799" data-sig="pay39f0" aria-label="Agent 1799's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Agent 1799</p>${badge}</div>`;
  const shop = {
    accepted: `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="shop" data-sig="shop39f0" aria-label="The shop's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-line"><span class="nb">21 or older.</span> <span class="nb">Name withheld.</span></p></div>`,
    refused: `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-line refusal"><span class="nb">Can’t prove 21 or older.</span> <span class="nb">The shop didn’t sign.</span></p></div>`,
    waiting: `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-sub muted t-small">Checking. It signs once every check passes.</p></div>`,
  }[kind];
  const meta = {
    accepted: 'Paid by Agent 1799 · Mon Dec 7, 00:20 CET',
    refused: 'Not paid · Agent 1849 · Mon Dec 7, 00:20 CET',
    waiting: 'Signed by Agent 1799 · waiting for the shop',
  }[kind];
  const foot = kind === 'accepted'
    ? `<span>The shop paid the network fee. <span class="mono">${TX.slice(0, 8)}…${TX.slice(-6)}</span></span><span class="links"><a href="https://ccdexplorer.io/testnet/transaction/${TX}">CCDExplorer</a><a href="https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${TX}">CCDScan</a></span>`
    : kind === 'refused' ? '<span>Nothing was sent to testnet.</span>' : '<span>Nothing is sent until the shop signs.</span>';
  return `<article class="receipt${floating ? ' floating' : ''} receipt-${kind}" aria-label="Receipt">
    <header class="receipt-head"><div><p class="receipt-shop">Demo wine shop</p><p class="receipt-meta">${meta}</p></div><p class="receipt-amount">1.00 CCD</p></header>
    ${itemRow}
    <div class="receipt-signs">${agent}${shop}</div>
    <hr class="receipt-tear"><footer class="receipt-foot">${foot}</footer>
  </article>`;
}

for (const el of document.querySelectorAll('[data-receipt]')) {
  el.innerHTML = receiptHTML(el.dataset.receipt, { item: el.dataset.item, floating: 'floating' in el.dataset });
}

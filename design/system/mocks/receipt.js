// The receipt, as one function, so every mock draws the same object.
//   <div data-receipt="accepted|refused|waiting" [data-mock data-item="…"] [data-floating]>
// Without data-mock, every value is a real testnet run (data.js, app/judge/recorded-runs.json) and no item line is shown:
// those payments carried no item. With data-mock, the item is a mock catalogue line and the footer says it is a mock.
const TX = '39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5';
const BADGE_1799 = 'JyP9U26JEmrW2MmEkefbm';
const short = (s) => `${s.slice(0, 8)}…${s.slice(-6)}`;

function receiptHTML(kind, { item, mock, floating } = {}) {
  const itemRow = item ? `<p class="receipt-item"><span>${item}</span><span class="muted">1 bottle</span></p>` : '';
  const sig = (real) => (mock ? '' : `data-sig="${real}"`);
  const badge = `<p class="sign-sub"><img src="../brand/Badge_Light_Square_Logomark.svg" alt="Verified by Concordium"><span class="mono muted">${short(BADGE_1799)}</span></p>`;
  const noBadge = '<p class="sign-sub muted t-small">Active in the Agent Registry</p>';
  const agent = kind === 'refused'
    ? `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="a1849" data-sig="pay1849" aria-label="Agent 1849's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Agent 1849</p><p class="sign-sub muted t-small">Second fictional owner</p></div>`
    : `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="a1799" ${sig('pay39f0')} aria-label="Agent 1799's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Agent 1799</p>${kind === 'error' ? noBadge : badge}</div>`;
  const shop = {
    accepted: `<div class="sign"><div class="sign-mark"><svg class="hand" data-key="shop" ${sig('shop39f0')} aria-label="The shop's signature"></svg></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-line"><span class="nb">21 or older.</span> <span class="nb">Name withheld.</span></p></div>`,
    refused: `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-line refusal"><span class="nb">Can’t prove 21 or older.</span> <span class="nb">The shop didn’t sign.</span></p></div>`,
    error: `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-line refusal"><span class="nb">The shop couldn’t</span> <span class="nb">check the proof.</span></p></div>`,
    waiting: `<div class="sign empty"><div class="sign-mark"></div><div class="sign-rule"></div><p class="sign-name">Demo wine shop</p><p class="sign-sub muted t-small">Checking. It signs once every check passes.</p></div>`,
  }[kind];
  const meta = {
    accepted: ['Paid by Agent 1799', mock ? 'Mock receipt' : 'Mon Dec 7, 00:20 CET'],
    refused: ['Agent 1849 · not sent', 'Mon Dec 7, 00:20 CET'],
    error: ['Agent 1799 · not sent', 'Mock state'],
    waiting: ['Signed by Agent 1799', 'Waiting for the shop'],
  }[kind];
  const trail = kind === 'refused' || kind === 'error' ? '<p class="receipt-amount refused-word">Refused</p>' : '<p class="receipt-amount">1.00 CCD</p>';
  let foot;
  if (kind === 'accepted' && mock) foot = '<span>The shop paid the network fee.</span><span>Mock: the real receipt links the payment’s testnet transaction here.</span>';
  else if (kind === 'accepted') foot = `<span>The shop paid the network fee. <span class="mono hash">${short(TX)}</span></span><span class="links"><a href="https://ccdexplorer.io/testnet/transaction/${TX}">CCDExplorer</a><a href="https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${TX}">CCDScan</a></span>`;
  else if (kind === 'refused' || kind === 'error') foot = '<span>1.00 CCD. Nothing was sent to testnet.</span>';
  else foot = '<span>Nothing is sent until the shop signs.</span>';
  return `<article class="receipt${floating ? ' floating' : ''} receipt-${kind}" aria-label="Receipt">
    <header class="receipt-head"><div><p class="receipt-shop">Demo wine shop</p><p class="receipt-meta">${meta[0]}<br>${meta[1]}</p></div>${trail}</header>
    ${itemRow}
    <div class="receipt-signs">${agent}${shop}</div>
    <hr class="receipt-tear"><footer class="receipt-foot">${foot}</footer>
  </article>`;
}

for (const el of document.querySelectorAll('[data-receipt]')) {
  el.innerHTML = receiptHTML(el.dataset.receipt, { item: el.dataset.item, mock: 'mock' in el.dataset, floating: 'floating' in el.dataset });
}

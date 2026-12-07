// Agent 1865's activity, verbatim from GET /api/v1/agents/1865/activity (E2E-RESULTS.md), newest first.
// Times are the records' UTC times shown in the viewer's zone (the mocks render as PST, UTC-8).
// type -> treatment: payment (amount, slip line, link) · refused (the word "Refused") · agent-refused ("Didn't pay")
// · registry / funding / revoked (owner or chain event, with its link) · waiting (no link: nothing reached the chain).
const X = (h) => `https://ccdexplorer.io/testnet/transaction/${h}`;
const FEED = [
  ['7:03 PM', 'refused', 'Owner revoked this agent.', null, 'revoked'],
  ['7:03 PM', 'revoked', 'Owner revoked this agent.', '82c72eda0179ae78db2bb30261dd8534bc7d4609ca38b93e8ba9fe28fb22243c', 'revoked'],
  ['7:03 PM', 'refused', 'Over Agent 1865’s limit of 25 CCD a payment. The shop didn’t sign.'],
  ['7:03 PM', 'agent-refused', 'That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay.'],
  ['7:03 PM', 'payment', 'Paid 18 CCD to the Demo wine shop for Ridge Line Red 2019.', '6da695f7afb605b3cdb6b176584451aa3c909378058d9479b34274dc6ce9ec15'],
  ['7:03 PM', 'registry', 'Owner lends ‘21 or older’ to the Demo wine shop again.', 'f420837cc93e41c6231880bd768a0d6093c338004ec48fc154c3fc4bf7c27f7e'],
  ['7:03 PM', 'refused', 'Owner stopped lending ‘21 or older’ to this shop.'],
  ['7:02 PM', 'registry', 'Owner stopped lending ‘21 or older’ to the Demo wine shop.', 'f73524e47f6a14b94a384e883aaa9bb9a02fbd765915b19c35fcd74adcd745ce'],
  ['7:02 PM', 'payment', 'Paid 18 CCD to the Demo wine shop for Ridge Line Red 2019.', '5dc4c82516e4135840d110345607f287cefb79af6427f7be5cfd6ab41510fdc3'],
  ['7:02 PM', 'waiting', 'Waiting for the owner: Demo wine shop asks: are you 21 or older?'],
  ['7:02 PM', 'funding', 'Received 100 CCD from its owner.', '1abd0e51ad80c9110766675a5f0d8f3cea51b8991e09481ce2e942d6242c7447'],
  ['7:02 PM', 'registry', 'Its own wallet was bound in the registry.', '36d66567696717b579c2881d1537e7351a78e6a9a519430fd399e0431ac80f29'],
  ['7:02 PM', 'registry', 'Agent Card pinned (its SHA-256 on chain).', '547d8bc521696c1ab2468dd07f4a38c994e414b462a933e0348441895bfa3253'],
  ['7:02 PM', 'registry', 'Registered in the Agent Registry.', 'e9c599f0df8b029ee43ea4fdb451260e3984b049032bd0a015bd2a4bb192302b'],
];
function feedRow([time, type, line, tx]) {
  const link = tx ? `<a class="tx" href="${X(tx)}">CCDExplorer</a>` : '';
  if (type === 'payment') return `<div class="act-row"><span class="time">${time}</span><span class="what">${line}</span><span class="amount">18 CCD</span><span class="line">21 or older. Name withheld.</span>${link}</div>`;
  if (type === 'refused') return `<div class="act-row refused"><span class="time">${time}</span><span class="what">${line}</span><span class="amount refused-word">Refused</span><span class="line">No transaction.</span></div>`;
  if (type === 'agent-refused') return `<div class="act-row"><span class="time">${time}</span><span class="what">${line}</span><span class="amount muted">Didn’t pay</span><span class="line">The agent’s own limit check.</span></div>`;
  if (type === 'waiting') return `<div class="act-row by-owner"><span class="time">${time}</span><span class="what">${line}</span><span class="line">You proved it from the sheet.</span></div>`;
  return `<div class="act-row by-owner"><span class="time">${time}</span><span class="what">${line}</span><span class="line">${type === 'funding' ? 'Transfer' : 'Agent Registry'}</span>${link}</div>`;
}
for (const el of document.querySelectorAll('[data-feed]')) {
  const rows = FEED.filter((r) => el.dataset.feed === 'revoked' || r[4] !== 'revoked');
  el.innerHTML = rows.map(feedRow).join('');
}

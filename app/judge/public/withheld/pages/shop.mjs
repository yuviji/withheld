// A shop's storefront (/shop/<key>) and checkout (/shop/<key>/checkout?sku=): its policy, catalog and the real x402
// 402 an agent gets for an order. A person doesn't pay here; the page hands the order to the agent console.
import { api, session } from '../api.mjs';
import { instructionFor } from '../orders.mjs';
import { $, busy, fail, focusNext, h, query, show, time } from '../ui.mjs';

const [, , key = 'wine', sub] = location.pathname.split('/');
const err = $('#error');
let items = [];

function choose(sku) {
  $('#checkout-sku').value = sku;
  focusNext($('#checkout-sku'));
}

async function boot() {
  try {
    const [info, catalog] = await Promise.all([api.shop(key), api.catalog(key)]);
    items = catalog;
    document.title = `${info.name} · Withheld`;
    $('#shop-name').textContent = info.name;
    $('#shop-asks').textContent = info.asks;
    $('#shop-proof').textContent = info.proof;
    $('#shop-sponsor').textContent = info.sponsor;
    $('#shop-network').textContent = info.network;
    $('#catalog').replaceChildren(...catalog.map((i) => h('li', { dataset: { sku: i.sku } },
      h('span', {}, `${i.name}, ${i.colour} · ${i.priceCcd} CCD `),
      h('button', { class: 'btn', type: 'button', onclick: () => choose(i.sku) }, `Check out ${i.name}`))));
    $('#checkout-sku').replaceChildren(...catalog.map((i) => h('option', { value: i.sku }, `${i.name} · ${i.priceCcd} CCD`)));
  } catch (x) {
    fail(err, x);
    return;
  }
  const q = query();
  if (q.get('sku')) $('#checkout-sku').value = q.get('sku');
  const agent = q.get('agent') ?? session.agent();
  if (agent) $('#checkout-agent').value = agent;
  if (sub === 'checkout') focusNext($('#checkout-h'));
}

$('#checkout-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  err.textContent = '';
  const f = Object.fromEntries(new FormData(e.target));
  const qty = Number(f.qty);
  const item = items.find((i) => i.sku === f.sku);
  await busy($('#checkout-ask'), async () => {
    try {
      const bill = await api.checkout(key, { agentId: f.agentId, items: [{ sku: f.sku, qty }] });
      const accepted = bill.paymentRequired?.accepts?.[0];
      $('#bill-amount').textContent = `${bill.amountCcd} CCD`;
      $('#bill-payto').textContent = accepted?.payTo ?? '';
      $('#bill-network').textContent = accepted?.network ?? '';
      $('#bill-proof').textContent = bill.proof.needed
        ? `The shop needs the owner’s proof: ${bill.proof.asks}. The agent will ask its owner.`
        : `The owner proved ${bill.proof.asks} on ${time(bill.proof.provedAt)}; the shop re-checks it on payment.`;
      $('#bill-expires').textContent = time(bill.expiresAt);
      const send = new URLSearchParams({ agent: f.agentId, instruction: instructionFor(item, qty) });
      $('#bill-send').href = `/agent?${send}`;
      show($('#bill'), true);
      focusNext($('#bill-h'));
    } catch (x) {
      fail(err, x);
    }
  });
});

boot();

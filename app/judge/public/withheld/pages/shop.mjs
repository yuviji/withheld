// A shop's storefront (/shop/<key>) and checkout (/shop/<key>/checkout?sku=): its policy, catalog and the real x402
// 402 an agent gets for an order. A person doesn't pay here; the page hands the order to the agent console.
import { api, session } from '../api.mjs';
import { instructionFor } from '../orders.mjs';
import { drawItem, sealSvg } from '../bottle.mjs';
import { $, busy, fail, focusNext, h, query, short, show, time } from '../ui.mjs';

const [, , key = 'wine', sub] = location.pathname.split('/');
const err = $('#error');
let items = [];

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
function feature(sku) {
  const item = items.find((i) => i.sku === sku) ?? items[0];
  if (!item) return;
  $('#feature-name').textContent = item.name;
  $('#feature-price').textContent = `${item.priceCcd} CCD`;
  $('#feature-kind').textContent = `${cap(item.colour ?? item.kind ?? '')} · sku ${item.sku}`;
  drawItem($('#feature-art'), item);
  for (const li of document.querySelectorAll('#catalog [data-sku]')) li.setAttribute('aria-current', String(li.dataset.sku === item.sku));
}

function choose(sku) {
  $('#checkout-sku').value = sku;
  feature(sku);
  focusNext($('#checkout-sku'));
}

async function boot() {
  try {
    const [info, catalog] = await Promise.all([api.shop(key), api.catalog(key)]);
    show($('#storefront'), true);
    show($('#shop-policy'), true);
    items = catalog;
    document.title = `${info.name} · Withheld`;
    $('#shop-name').textContent = info.name;
    $('#shop-name-top').textContent = info.name;
    $('#shop-asks').textContent = info.asks;
    $('#shop-asks-2').textContent = info.asks;
    $('#shop-proof').textContent = info.proof;
    $('#shop-sponsor').textContent = short(info.sponsor);
    $('#shop-sponsor').title = info.sponsor;
    $('#shop-network').textContent = info.network;
    $('#catalog').replaceChildren(...catalog.map((i) => h('li', { class: 'row', dataset: { sku: i.sku } },
      h('div', { class: 'row-main' }, h('p', { class: 'row-title' }, i.name), h('p', { class: 'row-detail' }, cap(i.colour ?? i.kind ?? ''))),
      h('p', { class: 'row-trail num' }, `${i.priceCcd} CCD`),
      h('button', { class: 'text-btn t-small', type: 'button', onclick: () => choose(i.sku), 'aria-label': `Check out ${i.name}` }, 'Choose'))));
    $('#checkout-sku').replaceChildren(...catalog.map((i) => h('option', { value: i.sku }, `${i.name} · ${i.priceCcd} CCD`)));
  } catch (x) {
    // A shop this deploy doesn't run (no funded sponsor yet, or no such shop): say so, never another shop's page.
    if (x?.status === 404) {
      $('.closed-art').innerHTML = sealSvg();
      show($('#closed'), true);
      document.title = 'Not open yet · Withheld';
    } else fail(err, x);
    return;
  }
  const q = query();
  if (q.get('sku')) $('#checkout-sku').value = q.get('sku');
  else if (items.some((i) => i.sku === 'red-ridge')) $('#checkout-sku').value = 'red-ridge';
  feature($('#checkout-sku').value || items[0]?.sku);
  $('#checkout-sku').addEventListener('change', (e) => feature(e.target.value));
  const agent = q.get('agent') ?? session.agent();
  if (agent) $('#checkout-agent').value = agent;
  else {
    // No agent to check out as: no empty field to fail on, a line to the app that makes one.
    $('#checkout-agent').required = false;
    show($('#checkout-fields'), false);
    show($('#checkout-ask'), false);
    show($('#no-agent'), true);
  }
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
      const bill = await api.checkout(key, { agentId: f.agentId, items: [{ sku: f.sku, qty }], grant: session.grant(f.agentId, key) });
      const accepted = bill.paymentRequired?.accepts?.[0];
      $('#bill-amount').textContent = `${bill.amountCcd} CCD`;
      $('#bill-payto').textContent = accepted?.payTo ? short(accepted.payTo) : '';
      $('#bill-payto').title = accepted?.payTo ?? '';
      $('#bill-network').textContent = accepted?.network ?? '';
      $('#bill-proof').textContent = bill.proof.needed
        ? `The shop needs the owner’s proof: ${bill.proof.asks}. The agent will ask its owner.`
        : `The owner proved ${bill.proof.asks} on ${time(bill.proof.provedAt)}; the shop re-checks it on payment.`;
      $('#bill-expires').textContent = time(bill.expiresAt);
      const send = new URLSearchParams({ agent: f.agentId, shop: key, instruction: instructionFor(item, qty) });
      $('#bill-send').href = `/agent?${send}`;
      show($('#bill'), true);
      focusNext($('#bill-h'));
    } catch (x) {
      fail(err, x);
    }
  });
});

boot();

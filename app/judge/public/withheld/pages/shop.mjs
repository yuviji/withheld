// A shop's storefront (/shop/<key>): its catalog and the one fact it asks. Buy runs the purchase in place (purchase.mjs):
// working, the one-time fact request, the result and the receipt. A person doesn't pay here; the shop pays the network fee. A visitor with no setup yet is sent through
// the one setup (the owner app).
import { api, session } from '../api.mjs';
import { instructionFor } from '../orders.mjs';
import { drawItem, sealSvg } from '../bottle.mjs';
import { buy, resume } from './purchase.mjs';
import { $, fail, focusNext, h, query, show } from '../ui.mjs';

const [, , key = 'wine'] = location.pathname.split('/');
const err = $('#error');
let items = [];
let art = null;

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
function feature(sku) {
  const item = items.find((i) => i.sku === sku) ?? items[0];
  if (!item) return;
  $('#feature-name').textContent = item.name;
  $('#feature-price').textContent = `${item.priceCcd} CCD`;
  $('#feature-kind').textContent = cap(item.colour ?? item.kind ?? '');
  drawItem($('#feature-art'), item, art);
  for (const li of document.querySelectorAll('#catalog [data-sku]')) li.setAttribute('aria-current', String(li.dataset.sku === item.sku));
}

function choose(sku) {
  $('#checkout-sku').value = sku;
  feature(sku);
  focusNext($('#checkout-sku'));
}

// The agent this visitor buys with: the one this tab chose, else the owner's first. null: no setup yet.
async function agentFor() {
  const named = Number(query().get('agent') ?? session.agent());
  if (named && session.token()) return named;
  if (!session.token()) return null;
  try {
    const me = await api.me();
    const first = (me.agents ?? []).filter(Boolean)[0]?.agentId ?? null;
    if (first) session.setAgent(first);
    return first;
  } catch {
    return null;
  }
}

async function boot() {
  try {
    const [info, catalog] = await Promise.all([api.shop(key), api.catalog(key)]);
    show($('#storefront'), true);
    items = catalog;
    art = info.art ?? (key === 'wine' ? 'wine' : null);
    document.title = `${info.name} · Withheld`;
    $('#shop-name-top').textContent = info.name;
    $('#shop-asks').textContent = cap(info.asks);
    $('#catalog').replaceChildren(...catalog.map((i) => h('li', { class: 'row', dataset: { sku: i.sku } },
      h('div', { class: 'row-main' }, h('p', { class: 'row-title' }, i.name)),
      h('p', { class: 'row-trail num' }, `${i.priceCcd} CCD`),
      h('button', { class: 'text-btn t-small', type: 'button', onclick: () => choose(i.sku), 'aria-label': `Choose ${i.name}` }, 'Choose'))));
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
  const first = items.find((i) => i.sku === 'red-ridge') ?? items[0];
  $('#checkout-sku').value = q.get('sku') && items.some((i) => i.sku === q.get('sku')) ? q.get('sku') : first.sku;
  feature($('#checkout-sku').value);
  $('#checkout-sku').addEventListener('change', (e) => feature(e.target.value));
  agent = await agentFor();
  if (!agent) {
    // No setup yet: no field to fail on, one action to the setup.
    show($('#checkout-fields'), false);
    show($('#checkout-ask'), false);
    show($('#no-agent'), true);
  } else if (query().get('resume')) {
    purchase(() => resume(agent));
  }
}
let agent = null;

$('#checkout-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!agent) return;
  const f = Object.fromEntries(new FormData(e.target));
  const qty = Math.min(3, Math.max(1, Number(f.qty) || 1));
  const item = items.find((i) => i.sku === f.sku);
  purchase(() => buy(agent, instructionFor(item, qty)));
});

// The purchase takes the place of the buy form until the shopper starts another.
async function purchase(start) {
  show($('#checkout'), false);
  show($('#purchase'), true);
  show($('#buy-again'), false);
  focusNext($('#purchase'));
  try {
    await start();
  } finally {
    show($('#buy-again'), $('#ask').hidden);
  }
}
$('#buy-again').addEventListener('click', () => {
  show($('#purchase'), false);
  $('#ask').classList.remove('leaving');
  show($('#ask'), false);
  show($('#result'), false);
  $('#purchase').classList.remove('holding');
  $('#purchase').style.minHeight = '';
  $('#result-receipt-slot').replaceChildren();
  show($('#checkout'), true);
  focusNext($('#checkout-sku'));
});

boot();

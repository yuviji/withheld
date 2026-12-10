// A shop's storefront (/shop/<key>): its catalog and the one fact it asks. Buy runs the purchase in place (purchase.mjs):
// working, the one-time fact request, the result and the receipt. A person doesn't pay here; the shop pays the network fee. A visitor with no setup yet is sent through
// the one setup (the owner app).
import { api, session } from '../api.mjs';
import { instructionFor } from '../orders.mjs';
import { drawItem, sealSvg } from '../bottle.mjs';
import { money } from '../money.mjs';
import { buy, resume } from './purchase.mjs';
import { $, fail, focusNext, h, query, show } from '../ui.mjs';

const [, , key = 'wine'] = location.pathname.split('/');
const err = $('#error');
let items = [];
let art = null;
let pay = 'CCD';
let alt = null;
const payKey = `withheld.pay.${key}`;
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const label = (amount, symbol) => money({ amount, symbol, decimals: 6 });
function fade(node, text) {
  if (!node || node.textContent === text) return;
  if (reduced()) { node.textContent = text; return; }
  node.style.transition = 'opacity 180ms var(--ease-out)';
  node.style.opacity = '0';
  setTimeout(() => { node.textContent = text; node.style.opacity = '1'; }, 180);
}
function paintPrices(animate) {
  const symbol = pay;
  const item = items.find((i) => i.sku === $('#checkout-sku')?.value) ?? items[0];
  const write = animate ? fade : (node, text) => { if (node) node.textContent = text; };
  if (item) write($('#feature-price'), label(item.priceCcd, symbol));
  for (const li of document.querySelectorAll('#catalog [data-sku]')) {
    const row = items.find((i) => i.sku === li.dataset.sku);
    if (row) write(li.querySelector('.row-trail'), label(row.priceCcd, symbol));
  }
  const select = $('#checkout-sku');
  if (select) for (const option of select.options) {
    const row = items.find((i) => i.sku === option.value);
    if (row) option.textContent = `${row.name} · ${label(row.priceCcd, symbol)}`;
  }
  const button = $('#pay-switch');
  if (button && alt && item) {
    const next = pay === 'CCD' ? alt : 'CCD';
    const text = `or ${label(item.priceCcd, next)}`;
    const other = `or ${label(item.priceCcd, pay)}`;
    button.style.minWidth = `${Math.max(text.length, other.length)}ch`;
    write(button, text);
    button.setAttribute('aria-pressed', String(pay !== 'CCD'));
  }
}
function feature(sku) {
  const item = items.find((i) => i.sku === sku) ?? items[0];
  if (!item) return;
  $('#feature-name').textContent = item.name;
  $('#feature-kind').textContent = cap(item.colour ?? item.kind ?? '');
  drawItem($('#feature-art'), item, art, key);
  for (const li of document.querySelectorAll('#catalog [data-sku]')) li.setAttribute('aria-current', String(li.dataset.sku === item.sku));
  paintPrices(false);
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
    show($('#shop-wait'), false);
    show($('#storefront'), true);
    items = catalog;
    art = info.art ?? (key === 'wine' ? 'wine' : null);
    document.title = `${info.name} · Withheld`;
    $('#shop-name-top').textContent = info.name;
    $('#shop-asks').textContent = cap(info.asks);
    $('#catalog').replaceChildren(...catalog.map((i) => h('li', { class: 'row', dataset: { sku: i.sku } },
      h('div', { class: 'row-main' }, h('p', { class: 'row-title' }, i.name)),
      h('p', { class: 'row-trail num' }, label(i.priceCcd, 'CCD')),
      h('button', { class: 'text-btn t-small', type: 'button', onclick: () => choose(i.sku), 'aria-label': `Choose ${i.name}` }, 'Choose'))));
    $('#checkout-sku').replaceChildren(...catalog.map((i) => h('option', { value: i.sku }, `${i.name} · ${label(i.priceCcd, 'CCD')}`)));
    const offered = (info.accepts ?? ['CCD']).filter((asset) => asset === 'CCD' || asset === 'EUDemo');
    alt = offered.includes('CCD') ? offered.find((asset) => asset !== 'CCD') ?? null : null;
    if (alt) {
      const asked = query().get('pay');
      let saved = null;
      try { saved = sessionStorage.getItem(payKey); } catch { saved = null; }
      pay = offered.includes(asked) ? asked : offered.includes(saved) ? saved : 'CCD';
      const button = h('button', {
        id: 'pay-switch', class: 'text-btn t-small', type: 'button',
        onclick: () => {
          pay = pay === 'CCD' ? alt : 'CCD';
          try { sessionStorage.setItem(payKey, pay); } catch { /* the tab still switches */ }
          paintPrices(true);
        },
      }, '');
      $('#feature-price').after(button);
    }
  } catch (x) {
    show($('#shop-wait'), false);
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
  purchase(() => buy(agent, instructionFor(item, qty), pay === 'CCD' ? undefined : pay));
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

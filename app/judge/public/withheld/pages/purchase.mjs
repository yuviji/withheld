// The purchase flow, in two places. On a shop page (shopper mode) `buy` / `resume` run it in place: working, the one-time
// fact request, the result and the receipt, with no agent wording. On /observe (the internal activity log) it is the
// agent console with its step-by-step run log. Below: an instruction, the agent's streamed run, the owner's answer when a shop asks for a fact (one tap
// for a server-side owner, the wallet's proof for a wallet owner), the resumed run and its result as the design's receipt.
// Query: ?agent=<id>&instruction=<text> prefills; ?resume=1 carries on the run this tab's owner app answered.
// The request, the owner's answer and the shop's grant are tokens the API hands the page (api.mjs session.carry).
import { api, isAbort, MAX_INSTRUCTION, receiptPage, session } from '../api.mjs';
import { runLine } from '../orders.mjs';
import { finishStep, dropOnStop } from '../receipt-state.mjs';
import { checksRan, checksSummary, checksTable, fee, pinReceiptHeight, receiptView, registryStatus } from '../receipt-view.mjs';
import { factCard } from '../fact-card.mjs';
import { shopperLine } from '../shopper-line.mjs';
import { $, busy, fail, focusNext, h, query, say, show, txLinks } from '../ui.mjs';
import { ID_APP_LINES, platformNow, projectIdOf } from '../wallet-connect.mjs';
import { proofChrome } from '../connect-surface.mjs';

const SHOPPER = document.body.classList.contains('page-shop');
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const err = $('#error');
const log = $('#run-log');
let controller = null;
let pending = null; // the needs-owner request the run is waiting on: { id, token, question, asks, challenge, ... }
let me = null;
let signed = null; // this run's `signed` event: the agent's public key and payment signature draw its hand
let checkout = null; // this run's `checkout` event: what the agent is buying
let checked = null; // this run's `checked` event: the shop's checks
let live = null; // the receipt on screen while the shop co-signs: the agent's hand drawn, the shop's line empty
let lastBody = null;
let askPark = null;

// What receiptView draws for a paid receipt: the shop's pay answer, plus what this run's events and the owner's view add.
function paidProps(r, view, status) {
  return {
    shopName: r.shopName, agentName: r.agentName, agentId: r.agentId, amountCcd: r.amountCcd, currency: r.currency, audit: r.audit, lines: r.lines, at: r.finalizedAt ?? r.at,
    line: r.slipLine, tx: r.tx, fee: fee(r.tx?.sponsorFeeCcd), badge: status === 'Active' ? view?.badge : null, status, payer: r.payer, sponsor: r.tx?.sponsor,
    agentKey: r.agentPublicKey ?? signed?.agentPublicKey ?? view?.walletPublicKey, agentSig: r.paymentSigHex ?? signed?.paymentSigHex,
    shopKey: r.sponsorPublicKey, shopSig: r.sponsorSigHex,
    ...(SHOPPER && status ? { statusLine: status } : {}),
  };
}

// The approved card stays, with Buying…, until the receipt is in the same turn. No empty gap between them.
function dismissAsk() {
  $('#purchase')?.classList.remove('holding');
  const ask = $('#ask');
  if (!ask) return;
  ask.classList.remove('leaving');
  if (reducedMotion()) ask.style.animation = 'none';
  show(ask, false);
}

// What the paid receipt will say, from the checkout already on screen. The slip matches the shop's line so the wrap matches.
function askReceiptProps() {
  const view = agentView();
  const asks = pending?.asks ? String(pending.asks) : '';
  return {
    shopName: pending?.shopName ?? shopName ?? 'Shop',
    agentName: view?.name ?? `Agent ${agentId()}`,
    amountCcd: checkout?.amountCcd,
    currency: checkout?.currency,
    lines: checkout?.lines,
    line: asks ? `${asks}. Nothing else shared.` : (checkout?.slipLine ?? ''),
    agentKey: view?.walletPublicKey,
    agentSig: view?.walletPublicKey,
  };
}

// The purchase box is held at the paid receipt's height, heading and controls included, from the ask card on.
// The receipt element is pinned too, once it exists, so its own lines do not grow it.
function reserveFinalReceipt(live, props) {
  if (!SHOPPER) return;
  if (live) live.reserveFinal = true;
  const view = agentView();
  const status = view?.status ?? null;
  const paid = (anchor) => {
    const probe = receiptView({
      ...props,
      pending: false,
      agentWrites: false,
      animateHands: false,
      detached: true,
      at: '2026-12-31T23:59:00.000Z',
      fee: '00.00',
      tx: { hash: 'f'.repeat(64), ccdexplorer: '#', ccdscan: '#' },
      badge: status === 'Active' ? (view?.badge || 'JyP9U26JEmrW2MmEkefbm') : null,
      status,
      shopKey: props.shopKey || props.agentKey,
      shopSig: props.shopSig || props.agentSig,
    });
    // A paid receipt may gain an audit line when the shop co-signs. The box holds that line from the start.
    if (anchor) {
      const shopCol = probe.querySelector('.receipt-signs > .sign:last-child');
      if (shopCol && !shopCol.querySelector('.sign-anchor')) {
        shopCol.append(h('p', { class: 'sign-anchor t-small muted', 'aria-hidden': 'true' }, 'ID check on chain ', h('span', { class: 'mono nb' }, `${'0'.repeat(8)}…${'0'.repeat(6)}`)));
      }
    }
    return probe;
  };
  if (live?.offsetWidth) pinReceiptHeight(live, paid(false));
  const box = $('#purchase');
  const result = $('#result')?.cloneNode(true);
  const again = $('#buy-again')?.cloneNode(true);
  if (!box?.offsetWidth || !result || !again) return;
  result.hidden = false;
  // Out of flow, the probe would keep the top margin the real box collapses away.
  result.style.marginTop = '0';
  result.querySelector('#result-receipt-slot')?.replaceChildren(paid(true));
  pinReceiptHeight(box, h('div', { class: 'purchase' }, result, again));
}

function showWaiting(e) {
  const view = agentView();
  const slot = $('#result-receipt-slot');
  slot.replaceChildren();
  const props = {
    pending: true, agentWrites: true, shopName: e.shopName ?? shopName ?? 'Shop', agentName: view?.name ?? `Agent ${agentId()}`, amountCcd: e.amountCcd, currency: e.currency,
    lines: checkout?.lines, line: e.slipLine ?? '', agentKey: e.agentPublicKey, agentSig: e.paymentSigHex,
  };
  live = receiptView(props);
  let resolveLift = () => {};
  live.whenShopLifts = new Promise((resolve) => { resolveLift = resolve; });
  live._resolveShopLift = resolveLift;
  dismissAsk();
  slot.append(live);
  $('#result-h').textContent = SHOPPER ? 'Buying…' : 'The shop is running its checks.';
  show($('#result'), true);
  reserveFinalReceipt(live, props);
}

// The nine checks land under the receipt in the order the shop ran them, while it is still deciding.
function paintLiveChecks(checks) {
  const table = $('#result-checks');
  if (!SHOPPER || !table || !checks.length || table.classList.contains('shown')) return;
  table.classList.add('shown');
  table.replaceChildren(...checksTable(checks).children);
  show(table, true);
}

function logEvent(e) {
  if (e.event === 'checkout') checkout = e;
  if (e.event === 'checked') {
    checked = e;
    if ($('#result') && !$('#result').hidden) paintLiveChecks(e.checks ?? []);
  }
  if (e.event === 'signed') {
    signed = e;
    showWaiting(e);
    if (checked?.checks) paintLiveChecks(checked.checks);
  }
  if (e.event === 'submitted' && live && e.receipt) live.cosign(paidProps(e.receipt, agentView(), registryStatus(e.receipt.checks ?? checked?.checks ?? []) ?? agentView()?.status ?? null));
  const line = runLine(e);
  if (!line) return;
  // A resumed run plans and checks out again; say each of those once.
  if ([...log.children].some((li) => li.dataset.event === line.kind && li.textContent === line.text)) return;
  log.append(h('li', { dataset: { event: line.kind } }, line.text));
  if (e.event === 'needs-owner') pending = e.request;
}

const agentId = () => Number($('#agent-pick').value);
// The shop this console sends the agent to (?shop=<key>, from the owner app's or a storefront's link); wine when unsaid.
const shopKey = query().get('shop') || location.pathname.match(/^\/shop\/([^/]+)/)?.[1] || 'wine';
let shopName = null; // read from GET /shops/<key> once
api.shop(shopKey).then((s) => { shopName = s.name; }, () => {});
const agentView = () => (me?.agents ?? []).find((a) => a?.agentId === agentId());

async function run(body) {
  say(err, '');
  lastBody = body;
  body = { ...body, shop: shopKey, grant: session.grant(agentId(), shopKey) };
  if (!body.resume) signed = null;
  live = null;
  checkout = null;
  checked = null;
  $('#result-checks')?.classList.remove('shown');
  $('#result-summary')?.classList.remove('shown');
  $('#result-checks')?.replaceChildren();
  show($('#run-section'), true);
  if (!SHOPPER) show($('#ask'), false);
  else if (!$('#ask').hidden) $('#purchase')?.classList.add('holding');
  show($('#result'), false);
  $('#run-section').setAttribute('aria-busy', 'true');
  controller = new AbortController();
  show($('#stop'), true);
  try {
    await busy([$('#run'), $('#agent-pick')], async () => {
      const result = await api.run(agentId(), body, { onEvent: logEvent, signal: controller.signal });
      finish(result);
    });
  } catch (x) {
    releasePurchase?.();
    if (isAbort(x)) {
      say(err, SHOPPER ? 'Stopped. You can try again.' : 'Stopped watching. The agent may still finish on the server: check the owner app’s activity.');
      if (dropOnStop(live)) {
        live.remove();
        live = null;
        show($('#result'), false);
      }
      $('#purchase')?.classList.remove('holding');
    }
    else fail(err, x);
  } finally {
    show($('#stop'), false);
    $('#run-section').setAttribute('aria-busy', 'false');
  }
}

function finish(result) {
  if (result.outcome === 'waiting' && result.request?.token) {
    pending = { ...pending, ...result.request };
    session.setPending(agentId(), { request: pending });
    $('#purchase')?.classList.remove('holding');
    restoreAsk();
    const wallet = me.owner.kind === 'wallet';
    const phone = platformNow() === 'phone';
    $('#ask-question').textContent = pending.question ?? result.line;
    $('#ask-card').replaceChildren(factCard({ asks: pending.asks, wallet }));
    $('#ask-how').textContent = wallet && !phone ? proofChrome('desktop').note : '';
    $('#approve').textContent = SHOPPER ? 'Approve' : (wallet ? proofChrome(phone ? 'phone' : 'desktop').label : `Prove ${pending.asks ?? 'it'}`);
    $('#ask .id-app-choice')?.remove();
    if (wallet && !phone) {
      const choice = h('button', { class: 'text-btn id-app-choice', type: 'button' }, proofChrome('desktop').choice);
      choice.addEventListener('click', () => proveAskWithIdApp());
      $('#ask .actions').after(choice);
    }
    say($('#ask-status'), '');
    show($('#ask'), true);
    if (SHOPPER) {
      const held = askReceiptProps();
      reserveFinalReceipt(null, held);
      document.fonts?.ready?.then(() => reserveFinalReceipt(null, held));
    }
    focusNext($('#approve'));
    return;
  }
  session.setPending(agentId(), null);
  dismissAsk();
  const accepted = result.outcome === 'accepted';
  const planner = result.outcome === 'refused' && result.stage === 'planner';
  const res = $('#result');
  res.dataset.outcome = result.outcome;
  const checks = result.checks ?? result.receipt?.checks ?? [];
  const r = result.receipt;
  const view = agentView();
  // What this run's status check read; else the owner session's view, read when the page loaded.
  const status = registryStatus(checks) ?? view?.status ?? null;
  const voice = SHOPPER ? shopperLine(result.line ?? '') : result.line;
  const heading = accepted
    ? (SHOPPER ? 'Bought.' : `Bought. The shop ran its ${checksRan(checks)} checks, co-signed and paid the network fee.`)
    : planner ? (SHOPPER ? 'Not bought.' : result.line) : result.outcome === 'refused' ? 'Not bought.' : 'Something broke. Nothing was paid.';
  $('#result-line').textContent = planner ? (SHOPPER ? voice : 'You set that limit. The shop reads it too.')
    : result.outcome === 'error' ? (SHOPPER ? voice : result.line ?? '') : '';
  if (planner) for (const li of [...log.children]) if (li.textContent === result.line) li.remove(); // the heading says it
  const slot = $('#result-receipt-slot');
  const step = finishStep(result, Boolean(live));
  const refusal = {
    refused: true, shopName: result.shopName ?? shopName ?? 'Shop', agentName: result.agentName ?? `Agent ${agentId()}`, amountCcd: result.amountCcd, currency: checkout?.currency, lines: checkout?.lines,
    line: SHOPPER && planner ? voice : result.line, at: new Date().toISOString(), agentSigned: Boolean(signed), status,
    ...(SHOPPER && status ? { statusLine: status } : {}),
    agentKey: signed?.agentPublicKey ?? view?.walletPublicKey, agentSig: signed?.paymentSigHex,
  };
  if (step === 'cosign' && r) live.cosign(paidProps(r, view, status), { animate: false }); // co-signed on screen already, unless that event was missed
  else if (step === 'refuse') live.refuse(refusal);
  else {
    slot.replaceChildren();
    live = null;
    if (step === 'build' && accepted && r) slot.append(receiptView(paidProps(r, view, status)));
    else if (step === 'build') slot.append(receiptView(refusal));
  }
  $('#result-summary').textContent = checksSummary(checks, { accepted, stage: result.stage });
  const table = $('#result-checks');
  const already = SHOPPER && table.classList.contains('shown') && table.querySelector('tr');
  if (!already) table.replaceChildren(...(checks.length ? checksTable(checks).children : []));
  if (!SHOPPER) show(table, checks.length > 0);
  else if (!checks.length) {
    table.classList.remove('shown');
    show(table, false);
  }
  $('#result-tx').replaceChildren(accepted && result.tx && !r ? txLinks(result.tx, `${result.amountCcd} CCD paid:`) : '');
  const receipt = $('#result-receipt');
  if (accepted && r?.id) receipt.href = receiptPage(result.shop, r.id);
  show(receipt, Boolean(accepted && r?.id));
  show(res, true);
  const settle = () => {
    if (SHOPPER && checks.length) {
      table.classList.add('shown');
      show(table, true);
      if ($('#result-summary').textContent) $('#result-summary').classList.add('shown');
    }
    $('#result-h').textContent = heading;
    focusNext($('#result-h'));
    releasePurchase?.();
  };
  if (accepted && live?.whenShopLifts) {
    let wrote = false;
    const once = () => {
      if (wrote) return;
      wrote = true;
      settle();
    };
    const cap = setTimeout(once, 4000);
    live.whenShopLifts.then(() => { clearTimeout(cap); once(); });
  } else settle();
}

function restoreAsk() {
  const status = $('#ask-status');
  if (askPark && status) status.before(...askPark);
  askPark = null;
  $('#ask .id-app-qr')?.remove();
  $('#ask #id-app-back')?.remove();
}

async function proveAskWithIdApp() {
  const status = $('#ask-status');
  const info = await api.status().catch(() => null);
  const projectId = projectIdOf(info?.walletConnectProjectId);
  if (!projectId) {
    say(status, ID_APP_LINES.off);
    return;
  }
  if (!askPark) {
    const ask = $('#ask');
    askPark = [...ask.querySelectorAll('.actions, .id-app-choice, #ask-how')];
    for (const node of askPark) node.remove();
  }
  let stop = false;
  const back = h('button', { class: 'text-btn', type: 'button', id: 'id-app-back' }, proofChrome('desktop').back);
  back.addEventListener('click', () => {
    stop = true;
    restoreAsk();
    import('../wallet-owner.mjs').then((w) => w.disconnectIdApp()).catch(() => {});
  });
  status.before(back);
  await answer(true, {
    via: 'id-app',
    projectId,
    stopped: () => stop,
    onQr: async (uri) => {
      if (stop) return;
      const w = await import('../wallet-owner.mjs');
      let qr = $('#ask .id-app-qr');
      if (!qr) {
        qr = h('div', { class: 'id-app-qr' });
        back.before(qr);
      }
      qr.replaceChildren(svgNode(await w.pairingQr(uri)));
      say(status, ID_APP_LINES.scan);
    },
  });
}

function svgNode(markup) {
  return new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
}

async function answer(yes, opts = {}) {
  const request = pending;
  if (!request?.token) return;
  say(err, '');
  let out;
  const approve = $('#approve');
  const label = approve?.textContent;
  if (yes && approve) approve.textContent = 'Proving…';
  try {
    await busy([approve, $('#decline')].filter(Boolean), async () => {
      if (opts.stopped?.()) return;
      if (!yes) out = await api.decline({ request: request.token });
      else if (me.owner.kind === 'wallet') {
        const w = await import('../wallet-owner.mjs');
        const status = $('#ask-status');
        const phone = platformNow() === 'phone';
        if (opts.via === 'id-app' && !w.usingIdApp()) {
          await w.connectIdApp({
            projectId: opts.projectId,
            phone: false,
            handoff: async ({ uri }) => { if (!opts.stopped?.()) await opts.onQr?.(uri); },
          });
        }
        if (opts.stopped?.()) return;
        if (opts.via === 'id-app') say(status, ID_APP_LINES.approve);
        if (phone) {
          w.setIdAppHandoff(({ link, phone: onPhone }) => {
            if (!onPhone || !status) return;
            let a = status.parentElement?.querySelector('a.id-app-open-link');
            if (!a) {
              a = h('a', { class: 'btn btn-secondary btn-block id-app-open-link' }, ID_APP_LINES.open);
              status.before(a);
            }
            a.href = link;
            say(status, ID_APP_LINES.comeBack);
          });
        }
        out = await api.approve({ request: request.token, presentation: await w.prove(request) });
      } else out = await api.approve({ request: request.token });
    }, {
      status: $('#ask-status'),
      text: !yes ? 'Declining…' : (opts.via === 'id-app' ? '' : (me.owner.kind === 'wallet' && platformNow() !== 'phone' ? 'Your wallet is making a Concordium ID proof.' : 'Making a Concordium ID proof.')),
    });
  } catch (x) {
    if (approve) approve.textContent = label;
    if (opts.via === 'id-app' && x?.name === 'WalletError') say($('#ask-status'), x.line, 'error');
    else fail(err, x);
    return;
  }
  if (!out) return;
  if (approve) approve.textContent = label;
  if (out.grant?.token) session.setGrant(agentId(), request.shop ?? shopKey, out.grant.token);
  session.setPending(agentId(), { request, answer: out.answer });
  say($('#ask-status'), SHOPPER ? shopperLine(out.line ?? '') : (out.line ?? ''));
  // A refused proof's checks come back with the resumed run's result; the log says the answer once.
  if (out.status !== 'approved') log.append(h('li', { dataset: { event: 'answer', status: out.status } }, SHOPPER ? shopperLine(out.line ?? 'Not proved.') : (out.line ?? 'The owner didn’t prove it.')));
  pending = null;
  await run({ resume: request.token, answer: out.answer });
}

$('#approve').addEventListener('click', () => answer(true));
$('#decline').addEventListener('click', () => answer(false));
$('#stop').addEventListener('click', () => controller?.abort());

function heading() {
  const v = agentView();
  if (!v) return;
  $('#console-who').textContent = v.limit ? `Up to ${v.limit.perPaymentCcd} CCD a payment, ${v.limit.perDayCcd} CCD a day` : 'No limit set';
}

$('#agent-pick').addEventListener('change', heading);

$('#run-form').addEventListener('submit', (e) => {
  e.preventDefault();
  log.replaceChildren();
  session.setAgent(agentId());
  const instruction = $('#instruction').value.trim();
  $('#console-h').textContent = `“${instruction}”`;
  run({ instruction });
});

// ---------- shopper mode (a shop page) ----------
// The page's one setup: the owner's view, and the account the order is made with.
async function open(id) {
  me ??= await api.me();
  $('#agent-pick').replaceChildren(h('option', { value: id, selected: true }, SHOPPER ? 'Account' : `Agent ${id}`));
  $('#agent-pick').value = String(id);
  session.setAgent(id);
}

// A shopper's buy stays open through the fact request. It settles when the purchase is paid, refused or stopped.
let releasePurchase = null;
function holdPurchase() {
  let release;
  const gate = new Promise((r) => { release = r; });
  releasePurchase = () => { releasePurchase = null; release(); };
  return gate;
}
async function untilShown(work) {
  const gate = holdPurchase();
  try {
    await work();
    await gate;
  } catch (e) {
    releasePurchase?.();
    throw e;
  }
}

export async function buy(id, instruction, pay) {
  await open(id);
  log.replaceChildren();
  $('#instruction').value = instruction;
  return untilShown(() => run({ instruction, ...(pay ? { pay } : {}) }));
}

// Carries on a run the shopper answered elsewhere (the account page's request list).
export async function resume(id) {
  await open(id);
  const carried = session.pending(id);
  if (!carried?.request?.token) return false;
  log.replaceChildren();
  pending = carried.request;
  await untilShown(() => run({ resume: carried.request.token, answer: carried.answer }));
  return true;
}

// ---------- boot ----------
// The signed-out state says why, and leads to the Owner app.
function signedOut(why, go) {
  $('#no-session-why').textContent = why ?? '';
  show($('#no-session-why'), Boolean(why));
  if (go) $('#no-session-go').textContent = go;
  show($('#no-session'), true);
}

async function boot() {
  if (SHOPPER) return;
  if (!session.token()) {
    // Only a visitor sent here by the Owner app (its link carries ?agent=) has an owner open somewhere else.
    signedOut(query().has('agent') ? 'Your owner is open in the tab you started it in. Switch back to that tab, or start a new owner here.' : null);
    return;
  }
  try {
    me = await api.me();
  } catch (x) {
    if (x.status === 401) {
      signedOut('Your owner session ended. Start one again in the Owner app.', 'Open the Owner app');
      return;
    }
    fail(err, x);
    return;
  }
  const agents = (me.agents ?? []).filter(Boolean);
  if (!agents.length) {
    $('#no-session-next').textContent = 'Set a spending limit first.';
    $('#no-session-go').textContent = 'Continue';
    show($('#no-session'), true);
    return;
  }
  const q = query();
  const wanted = Number(q.get('agent') ?? session.agent());
  $('#agent-pick').replaceChildren(...agents.map((a) => h('option', { value: a.agentId, selected: a.agentId === wanted }, `${a.name} (${a.status ?? 'unknown'})`)));
  $('#agent-pick').closest('label').hidden = agents.length < 2;
  if (q.get('instruction')) $('#instruction').value = q.get('instruction').slice(0, MAX_INSTRUCTION);
  heading();
  show($('#console'), true);
  const carried = session.pending(Number($('#agent-pick').value));
  if (q.get('resume') && carried?.request?.token) {
    log.replaceChildren();
    pending = carried.request;
    await run({ resume: carried.request.token, answer: carried.answer });
  } else if (q.get('go') && q.get('instruction')) {
    // From a storefront's Buy: the order is already typed, so it runs.
    history.replaceState(null, '', `/agent?${new URLSearchParams({ agent: q.get('agent') ?? '', shop: shopKey })}`);
    $('#run-form').requestSubmit();
  } else {
    focusNext($('#instruction'));
  }
}
boot();

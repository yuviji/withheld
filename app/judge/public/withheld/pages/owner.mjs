// Owner app: onboarding (connect Concordium Wallet for Web, set a spending limit, which makes the agent, pick a shop), create agents, and for the chosen agent: the proof
// request its last run stopped at, lending per shop, limit, funding, revoke and the activity feed. A server-side owner's
// writes stream steps; a wallet owner's come back as walletTx payloads that the wallet signs here, then the server
// streams their finalization (POST /tx/confirm).
import { api, isAbort, isWalletTx, receiptPage, session } from '../api.mjs';
import { createStore } from '../store.mjs';
import { $, busy, explorerLink, fail, focusNext, h, monoAddresses, newestFirst, poll, query, say, show, stepButton, stepLog, time } from '../ui.mjs';
import { market } from '../shop-cards.mjs';
import { limitGauge, noteSpend, spendState } from '../gauge.mjs';
import { ccd, clock, drawWhenReady, hand, short, zone } from '../receipt-view.mjs';
import { ATTRIBUTES, factCard } from '../fact-card.mjs';
import { createFlow } from '../create-flow.mjs';
import { justRevoked, lendChange } from '../lend-change.mjs';
import { cantFinishLine, isExpired, missing, unfinishedLine } from '../unfinished.mjs';
import { ID_APP_LINES, platformNow, projectIdOf } from '../wallet-connect.mjs';
import { LAPTOP_WRITE, paintPhoneConnect, proofChrome, showBrowserWallet, showPhoneApp } from '../connect-surface.mjs';

const store = createStore({ me: null, shops: [], agentId: session.agent(), view: null });
const spend = spendState();
const err = $('#error');
const onPhone = () => platformNow() === 'phone';
let idAppProject = null;
let feed = null; // AbortController of the activity poll
let walletOwner = null;
const walletModule = async () => (walletOwner ??= await import('../wallet-owner.mjs'));
const isWallet = () => session.owner()?.kind === 'wallet';

// ---------- onboarding ----------
// A first visit walks three steps: connect, limit, shop (the agent is made under the limit step). No owner -> connect;
// an owner with no agent -> limit; the agent just made -> shop, until "Your account". Where it is is kept per tab (sessionStorage).
const OB_KEY = 'withheld.onboard';
const ob = {
  get: () => { try { return sessionStorage.getItem(OB_KEY); } catch { return null; } },
  set: (v) => { try { if (v == null) sessionStorage.removeItem(OB_KEY); else sessionStorage.setItem(OB_KEY, v); } catch { /* private mode */ } },
};
const STEPS = ['connect', 'limit', 'shop'];

function onboardStep(me) {
  if (!me) return 'connect';
  const s = ob.get();
  if (s === 'skip') return null;
  if (s?.startsWith('shop:')) return 'shop';
  if (me.agents.length || unfinished()) return null;
  return 'limit';
}

function showStep(step) {
  document.body.classList.toggle('onboarding', Boolean(step));
  show($('#onboard'), Boolean(step));
  if (!step) return;
  const at = STEPS.indexOf(step);
  $('#onboard').style.setProperty('--at', String(at));
  for (const li of document.querySelectorAll('#onboard .ob-rail li')) {
    const n = STEPS.indexOf(li.dataset.step);
    li.dataset.state = n < at ? 'done' : n === at ? 'now' : 'next';
    if (n === at) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  }
  for (const p of document.querySelectorAll('#onboard .ob-panel')) p.classList.toggle('on', p.dataset.panel === step);
  $('#onboard').setAttribute('aria-labelledby', `ob-${step}-h`);
  if (step === 'limit' && onPhone() && isWallet()) say($('#ob-status'), LAPTOP_WRITE, 'notice');
  if (step === 'shop') renderReady();
}

function goStep(step) {
  ob.set(step);
  render();
  focusNext($(`#ob-${step}-h`));
}

// The last step: the new agent's hand, and a card for each shop this deploy runs, each sending this agent there.
function renderReady() {
  const agentId = Number(ob.get()?.split(':')[1]) || store.get().agentId;
  const v = store.get().view;
    const key = v?.agentId === agentId ? keyOf(v) : null;
  if (key && !$('#ob-hand').dataset.key) {
    $('#ob-hand').dataset.key = key;
    $('#ob-hand').replaceChildren(hand(key, null, 'Your hand', 'id-hand') ?? '');
    drawWhenReady($('#ob-hand'));
  }
  const shops = store.get().shops ?? [];
  const cards = $('#ob-shops');
  if (!cards.children.length) cards.replaceChildren(market(shops));
}

for (const b of document.querySelectorAll('.ob-step')) {
  b.addEventListener('click', () => {
    const input = $(`#${b.dataset.for}`);
    input.value = String(Math.max(1, (Number(input.value) || 0) + Number(b.dataset.by)));
    input.closest('.ob-dial').animate([{ transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  });
}
$('#ob-finish').addEventListener('click', () => {
  ob.set(null);
  $('#ob-hand').replaceChildren();
  delete $('#ob-hand').dataset.key;
  render();
  scrollTo({ top: 0 });
  focusNext($('#agent-h'));
});

// No wallet in this browser: the install steps, under the Connect button.
function noWallet() {
  const block = $('#ob-install');
  if (!block || onPhone()) return;
  const status = $('#wallet-status');
  if (status && !status.textContent) say(status, 'Concordium Wallet isn\u2019t in this browser.', 'notice');
  show(block, true);
  block.classList.add('arrive');
}

// Internal: ?owner=test-adult or ?owner=test-born2008 opens a server-side owner on one of the deploy's test identities,
// for the recorded walkthrough and the browser smoke. Not linked or offered anywhere on the site. ?onboard=skip goes
// straight to the agent home once there is an owner (scripts/ui-smoke.mjs).
const TEST_OWNER = {
  'test-adult': 'adult', 'test-born2008': 'born2008', 'test-passport': 'passport', 'test-licence': 'licence',
  'test-immig': 'immig', 'test-eid': 'eid', 'test-issuer': 'issuer', 'test-company': 'company', 'test-mixed': 'mixed',
}[query().get('owner')] ?? null;
if (query().get('onboard') === 'skip') ob.set('skip');
async function startTestOwner(persona) {
  const button = $('#wallet-connect');
  if (!button) return;
  history.replaceState(null, '', location.pathname);
  $('#owner-steps').replaceChildren();
  const progress = stepButton(button, $('#owner-steps'), 'Opening a testnet account…');
  await busy(button, async () => {
    try {
      await api.demoOwner(persona, { onEvent: progress.onEvent });
      await loadMe();
      focusNext($('#ob-limit-h'));
    } catch (x) {
      fail(err, x);
    } finally {
      progress.restore();
    }
  });
}

$('#wallet-connect').addEventListener('click', async () => {
  say(err, '');
  const status = $('#wallet-status');
  await busy($('#wallet-connect'), async () => {
    try {
      const w = await walletModule();
      say(status, 'Choose an account in Concordium Wallet for Web…');
      const account = await w.connect();
      say(status, 'Approve the sign-in proof in your wallet. It reveals nothing about you.');
      await w.signIn(account);
      say(status, '');
      await loadMe();
      focusNext($('#ob-limit-h'));
    } catch (x) {
      // The wallet's refusal belongs next to the button that asked it; the server's lines go to the page's alert.
      if (x?.name === 'WalletError') {
        say(status, x.line, 'error');
        if (!window.concordium) noWallet();
      }
      else {
        say(status, '');
        fail(err, x);
      }
    }
  });
  // busy disabled the pressed button, so focus fell to the page; a refusal hands it back for the retry.
  if (status.dataset.kind === 'error') focusNext($('#wallet-connect'));
});

$('#sign-out').addEventListener('click', async () => {
  feed?.abort();
  await busy($('#sign-out'), async () => {
    const w = await walletModule().catch(() => null);
    await w?.disconnectIdApp?.().catch(() => {});
    await api.logout().catch(() => {}); // the tab forgets the session either way
  });
  store.set({ me: null, agentId: null, view: null });
  ob.set(null);
  render();
  focusNext($('#ob-connect-h'));
});

// ---------- owner and agents ----------
// want: the agent to show (a new one), else the one shown before, else the first.
async function loadMe(want = store.get().agentId) {
  const [me, status] = await Promise.all([api.me(), store.get().shops.length ? null : api.status().catch(() => null)]);
  me.agents = (me.agents ?? []).filter(Boolean);
  const agentId = me.agents.some((a) => a.agentId === want) ? want : me.agents[0]?.agentId ?? null;
  store.set({ me, ...(status ? { shops: status.shops } : {}) });
  render();
  if (agentId) await selectAgent(agentId);
}

const CREATE_NOTE = {
  demo: $('#create-note').textContent, // owner.html's own line: the server signs all five
  wallet: 'Your wallet approves three steps. The spending wallet is opened here and starts with 50 CCD. Each step links to CCDExplorer.',
};

function render() {
  const { me } = store.get();
  showStep(onboardStep(me));
  if (me) $('#owner-steps').replaceChildren(); // the owner exists: its creation steps are done
  show($('#owner'), Boolean(me));
  show($('#agents'), Boolean(me) && me.agents.length !== 1); // one agent: nothing to pick, so no empty gap above it
  show($('#create'), Boolean(me));
  if (!me) {
    show($('#agent'), false);
    show($('#agent-who'), false);
    return;
  }
  const o = me.owner;
  $('#owner-label').textContent = o.kind === 'wallet' ? 'Your Concordium Wallet' : 'Owner';
  $('#owner-persona').textContent = o.personaLabel ?? 'Your own Concordium identity';
  $('#owner-account').textContent = short(o.account);
  $('#owner-balance').textContent = ccd(me.balanceCcd) ?? 'unknown';
  $('#owner-account').title = o.account;
  const opened = [explorerLink(o.deployTx, 'Account'), explorerLink(o.fundTx, 'Funding')].filter(Boolean);
  $('#owner-txs').replaceChildren(...opened);
  show($('#owner-txs'), opened.length > 0);
  show($('#owner-txs-dt'), opened.length > 0);
  // A wallet owner signs the three registry writes; the server deploys the agent's wallet and the treasury
  // funds it (lib/product/agents.mjs attachWalletAgent), so there is no amount to choose.
  const viaWallet = o.kind === 'wallet';
  show($('#c-fund-head'), !viaWallet);
  show($('#c-fund-set'), !viaWallet);
  $('#create-note').textContent = viaWallet ? (onPhone() ? LAPTOP_WRITE : CREATE_NOTE.wallet) : CREATE_NOTE.demo;
  const pick = $('#agent-pick');
  pick.replaceChildren(...me.agents.map((a) => h('option', { value: a.agentId, selected: a.agentId === store.get().agentId }, a.status === 'Revoked' ? 'Stopped' : (a.wallet ? short(a.wallet) : 'Ready'))));
  show($('#agents-empty'), me.agents.length === 0);
  show($('#agent-pick-label'), me.agents.length > 1);
  document.body.classList.toggle('has-agent', me.agents.length > 0);
  $('#create-h').textContent = 'New spending limit';
  renderFinish();
}

// A wallet owner's registered agent whose bind or pin the wallet didn't sign (unfinished.mjs), kept across a reload: the
// create section becomes "Finish Agent N" (the one filled button, near the top on a phone), with a way out.
const unfinished = () => {
  const u = isWallet() ? session.unfinished() : null;
  if (u && isExpired(u)) {
    session.setUnfinished(null);
    say($('#create-status'), cantFinishLine(u, 'expired'), 'error');
    return null;
  }
  return u;
};

function renderFinish() {
  const u = unfinished();
  document.body.classList.toggle('create-unfinished', Boolean(u));
  show($('#create-finish'), Boolean(u));
  show($('#create-abandon'), Boolean(u));
  if (!u) return;
  $('#create-finish').textContent = 'Finish';
  $('#create-h').textContent = 'Finish setup';
  if (!$('#create-status').textContent) say($('#create-status'), unfinishedLine(u, { refused: false }), 'notice');
  document.body.classList.add('create-open');
}

$('#agent-pick').addEventListener('change', (e) => selectAgent(Number(e.target.value)));
$('#create-toggle').addEventListener('click', (e) => {
  const open = document.body.classList.toggle('create-open');
  e.currentTarget.setAttribute('aria-expanded', String(open));
  if (open) focusNext($('#create-form [name=perPaymentCcd]'));
});

const createRun = (form) => {
  const f = Object.fromEntries(new FormData(form));
  const limits = { perPaymentCcd: f.perPaymentCcd, perDayCcd: f.perDayCcd, fundCcd: f.fundCcd || undefined };
  return async (onStep) => (isWallet()
    ? (await (await walletModule()).createAgent(session.owner().account, limits, { onStep, keep: session.setUnfinished })).agentId
    : (await api.createAgent(limits, { onEvent: onStep })).agent.agentId);
};

$('#create-form').addEventListener('submit', (e) => {
  e.preventDefault();
  create($('#create-agent'), 'Setting your limit…', createRun(e.target));
});

// Onboarding's limit step creates the agent with that limit; then the last step sends it to a shop.
$('#ob-limit-form').addEventListener('submit', (e) => {
  e.preventDefault();
  create($('#ob-create'), 'Setting your limit…', createRun(e.target), { steps: $('#ob-steps'), status: $('#ob-status'), onboarding: true });
});

$('#create-finish').addEventListener('click', () => {
  const u = unfinished();
  if (!u) return render();
  create($('#create-finish'), u.agentId ? 'Finishing…' : 'Finishing…', async (onStep) => (
    await (await walletModule()).finishAgent(session.owner().account, u, { onStep, keep: session.setUnfinished })).agentId);
});

// The way out: the half-made agent stays in the registry as it is; the page offers Create agent again.
$('#create-abandon').addEventListener('click', () => {
  session.setUnfinished(null);
  say($('#create-status'), '');
  $('#create-steps').replaceChildren();
  render();
  const { view } = store.get();
  if (view) renderAgent(view);
  focusNext($('#create-form [name=perPaymentCcd]'));
});

// One agent creation (or a wallet owner's Finish), through createFlow. The pressed button carries the running step: the
// step list sits under it, often below the fold, and the last wait (the chain finalizing the card pin) is several
// seconds with nothing else moving on screen.
async function create(button, starting, run, { steps = $('#create-steps'), status = $('#create-status'), onboarding = false } = {}) {
  if (isWallet() && onPhone()) {
    say(status, LAPTOP_WRITE, 'notice');
    return;
  }
  say(err, '');
  say(status, '');
  steps.replaceChildren();
  const progress = stepButton(button, steps, starting);
  const others = [$('#create-agent'), $('#create-finish'), $('#create-abandon'), $('#ob-create')].filter((b) => b !== button);
  for (const b of others) b.disabled = true; // not busy: only the pressed button says what is happening
  let out;
  await busy(button, async () => {
    try {
      out = await createFlow({
        run,
        onStep: progress.onEvent,
        opening: (agentId) => progress.say('Opening your account…'),
        loadMe: async (id) => {
          if (onboarding && id) ob.set(`shop:${id}`); // the agent exists: onboarding's last step, whatever the read says
          return loadMe(id);
        },
        shownAgentId: () => store.get().view?.agentId ?? null,
        unfinished,
        clearUnfinished: () => session.setUnfinished(null),
      });
    } finally {
      progress.restore();
      for (const b of others) b.disabled = false;
      renderFinish(); // the restored label may predate the agent's number
    }
  });
  if (out.agentId && onboarding) {
    render();
    scrollTo({ top: 0 });
    focusNext($('#ob-shop-h'));
    return;
  }
  if (out.agentId) {
    document.body.classList.remove('create-open');
    scrollTo({ top: 0 }); // the agent home starts at the top in both layouts
  } else progress.onEvent({ event: 'error' });
  if (out.line) say(onboarding && !unfinished() ? status : $('#create-status'), out.line, 'error');
  if (out.error) fail(err, out.error);
  focusNext({ console: $('#agent-h'), heading: $('#agent-h'), finish: $('#create-finish'), create: $('#create-agent') }[out.focus]);
}

// ---------- one agent ----------
function selectAgent(agentId) {
  spend.known = false;
  spend.micro = 0n;
  spend.ids.clear();
  store.set({ agentId });
  session.setAgent(agentId);
  $('#agent-pick').value = String(agentId);
  feed?.abort();
  feed = new AbortController();
  $('#activity').replaceChildren();
  $('#activity').setAttribute('aria-live', 'off'); // the first page of history isn't read out; later items are
  activitySince = null;
  show($('#agent'), true);
  show($('#agent-who'), true);
  $('#activity-zone').textContent = `Your time (${zone()})`;
  loadRequests();
  poll(() => loadActivity(agentId, feed.signal), ACTIVITY_POLL_MS, { signal: feed.signal, onError: (x) => isAbort(x) || say($('#activity-read'), x.line ?? x.message, 'error') });
  return refreshAgent();
}

async function refreshAgent() {
  const { agentId } = store.get();
  try {
    const view = await api.agent(agentId);
    if (store.get().agentId === agentId) {
      store.set({ view });
      renderAgent(view);
    }
  } catch (x) {
    // The page must not go on showing another agent's home (its name, "Active", its console link) for this one.
    if (store.get().agentId === agentId && store.get().view?.agentId !== agentId) unreadAgent(agentId);
    fail(err, x);
  }
}

function unreadAgent(agentId) {
  store.set({ view: null });
  document.body.classList.remove('agent-revoked');
  $('#agent-h').textContent = 'Ready to buy';
  $('#agent-hand').replaceChildren();
  $('#agent-status-line').textContent = 'Couldn’t be read just now.';
  $('#agent-badge').textContent = '';
  show($('#agent-badge-img'), false);
  $('#agent-card').replaceChildren();
  for (const id of ['#agent-wallet', '#agent-balance', '#agent-limit', '#agent-lending']) $(id).textContent = '';
  $('#limit-gauge')?.replaceChildren();
  $('#lend-controls').replaceChildren();
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// The same five attributes as the ask card's identity, with shorter bars.
const WITHHELD = ATTRIBUTES.map(([name, width]) => [name, Math.round(width * 0.65)]);
// The agent's identity hand, from its wallet's public key (AgentView.walletPublicKey, read from the chain). A revoked agent
// has no registered wallet, so its key comes from its receipts (GET /agents/:id/receipts) and is kept per agent.
const agentKeys = new Map();
const keysAsked = new Set();
const keyOf = (v) => v.walletPublicKey ?? agentKeys.get(v.agentId) ?? null;
async function loadAgentKey(agentId) {
  if (keysAsked.has(agentId)) return;
  keysAsked.add(agentId);
  const key = (await api.receipts(agentId).catch(() => [])).find((r) => r.agentPublicKey)?.agentPublicKey;
  if (!key) return;
  agentKeys.set(agentId, key);
  const view = store.get().view;
  if (view?.agentId === agentId) renderAgent(view);
}

// What this page session last read, per `agentId:shop` (lent) and per agent (revoked): a change against it animates.
// A card that just animated is kept for a second, so the poll's re-read doesn't rebuild it mid-stroke.
const lastLent = new Map();
const lastRevoked = new Map();
const animating = new Map();

function paintHost(host, dial, words) {
  if (!host) return;
  const label = dial?.getAttribute('aria-label') ?? '';
  const same = (host.querySelector('[role="meter"]')?.getAttribute('aria-label') ?? '') === label
    && (host.querySelector('.limit-words')?.textContent ?? '') === words;
  if (same && (dial || !host.querySelector('[role="meter"]'))) return;
  host.replaceChildren(...(dial ? [dial] : []));
  if (words) host.append(h('span', { class: 'limit-words' }, words));
}

function paintLimitGauges(v) {
  const limit = v?.limit;
  if (!limit?.perDayCcd) {
    $('#agent-limit').textContent = 'none (shops refuse)';
    $('#limit-gauge')?.replaceChildren();
    return;
  }
  const used = spend.known ? spend.micro : null;
  const symbol = limit.currency || 'CCD';
  const words = `${limit.perPaymentCcd} ${symbol} a payment, ${limit.perDayCcd} ${symbol} a day`;
  const dial = (size) => limitGauge({ used, limit: limit.perDayCcd, symbol, size });
  paintHost($('#agent-limit'), dial('row'), words);
  paintHost($('#limit-gauge'), dial('section'), '');
}

function renderAgent(v) {
  const revoked = v.status === 'Revoked';
  const turnedRevoked = justRevoked(lastRevoked.get(v.agentId), revoked);
  lastRevoked.set(v.agentId, revoked);
  $('#agent-h').textContent = revoked ? 'Stopped' : 'Ready to buy';
  document.body.classList.toggle('agent-revoked', revoked);
  if (v.walletPublicKey) agentKeys.set(v.agentId, v.walletPublicKey);
  else if (!keyOf(v)) loadAgentKey(v.agentId);
  $('#agent-hand').replaceChildren(hand(keyOf(v), null, 'Your hand', `id-hand${revoked ? ' revoked' : ''}${turnedRevoked ? ' turning' : ''}`) ?? '');
  drawWhenReady($('#agent-hand'));
  // A half-made agent (its wallet not bound, or its card not pinned) can't buy yet: no badge, no console, the reason.
  // An agent left unfinished (no wallet in the registry) is said the same way, after the page dropped its record.
  const u = unfinished();
  let notFinished = null;
  if (u?.agentId === v.agentId) notFinished = missing(u);
  else if (!revoked && !v.wallet && v.owner != null) notFinished = 'the spending wallet isn’t ready yet';
  const half = notFinished !== null;
  $('#agent-status-line').replaceChildren(...(half ? [`Not finished: ${notFinished}.`]
    : [revoked ? h('span', { class: `refused-word${turnedRevoked ? ' turning' : ''}` }, 'Stopped') : (v.status === 'Active' ? 'Active' : (v.status ?? 'Unknown'))]));
  show($('#agent-badge-img'), v.status === 'Active' && !half);
  $('#lend-h').textContent = revoked ? 'Stopped' : 'What you share';
  $('#agent-badge').textContent = v.badge ?? '';
  $('#agent-wallet').textContent = v.wallet ? short(v.wallet) : 'none';
  $('#agent-wallet').title = v.wallet ?? '';
  $('#agent-balance').textContent = ccd(v.walletBalanceCcd) ?? 'unknown';
  paintLimitGauges(v);
  $('#agent-card').replaceChildren();
  $('#observe-link').href = `/observe?agent=${v.agentId}`;
  const shops = store.get().shops;
  const name = (key) => shops.find((s) => s.key === key) ?? { name: key, asks: 'its fact' };
  show($('#agent-lending-dt'), !revoked); // a revoked agent lends nothing: no shop co-signs for it
  show($('#agent-lending'), !revoked);
  $('#agent-lending').textContent = Object.entries(v.consent ?? {}).map(([k, lent]) => `${name(k).name}: ${lent === null ? 'unknown' : lent ? `‘${name(k).asks}’` : 'stopped'}`).join('; ') || 'none';
  const cards = (revoked
    ? [h('div', { class: 'lend' }, h('p', { class: 'fact t-display' }, 'No shop will sign.'),
      h('p', { class: 'how reading muted' }, 'Shops refuse your payments. Your wallet still holds its CCD.'))]
    : Object.entries(v.consent ?? {}).map(([k, lent]) => lendCard(v, k, lent, name(k))));
  // A card already in place stays put: re-inserting a node restarts its running strike.
  const slot = $('#lend-controls');
  if (cards.length !== slot.children.length || cards.some((c, n) => c !== slot.children[n])) slot.replaceChildren(...cards);
  if (revoked) lastLent.clear();
  const lf = $('#limit-form');
  if (v.limit && !lf.contains(document.activeElement)) {
    lf.perPaymentCcd.value = v.limit.perPaymentCcd;
    lf.perDayCcd.value = v.limit.perDayCcd;
  }
  for (const el of document.querySelectorAll('#limit-form button, #fund-form button, #revoke')) el.disabled = revoked;
  for (const el of document.querySelectorAll('#limit-form input')) el.disabled = revoked;
  $('#revoke-name').textContent = '';
  if (document.body.classList.contains('onboarding')) renderReady();
}

// One shop's lend card. `change` ('stopped' | 'lent') is set only when this session saw the value flip, after the
// registry write was read back: pages.css then runs the strike and the lift. Otherwise the card is its end state.
function lendCard(v, shop, lent, { name, asks }) {
  const key = `${v.agentId}:${shop}`;
  const change = lendChange(lastLent.get(key), lent);
  if (lent !== null) lastLent.set(key, lent);
  const kept = animating.get(key);
  if (kept && kept.lent === lent && Date.now() < kept.until) return kept.card;
  const text = `${cap(asks)}.`;
  const card = h('div', { class: 'lend', dataset: { shop, lent: String(lent), ...(change ? { change } : {}) } },
    h('p', { class: 'shop' }, name),
    // The strike is a line drawn over the text; the struck text stays an <s>. While a lent-again card retracts the line,
    // the text is no longer struck, so it is a plain span.
    h('p', { class: 'fact t-display' }, lent === false ? h('s', { class: 'strike' }, text) : change === 'lent' ? h('span', { class: 'strike' }, text) : text),
    h('p', { class: 'how reading muted' }, lent === null
      ? 'The registry couldn’t be read just now.'
      : lent ? 'You prove it once, when the shop asks. The shop keeps the proof and checks it again on every payment against your limits.'
        : 'You stopped sharing it. The shop refuses your payments until you share it again.'),
    h('p', { class: 'hidden', 'aria-label': 'What the shop doesn’t learn' }, ...WITHHELD.map(([n, w]) => h('span', {}, n, ' ', h('i', { class: 'bar', style: `width:${w}px` }, h('span', { class: 'visually-hidden' }, 'withheld'))))),
    h('button', {
      class: 'btn btn-secondary', type: 'button', dataset: { shop, lend: String(!lent) }, disabled: lent === null,
      onclick: () => write((opts) => api.setConsent(v.agentId, { shop, lend: !lent }, opts), $('section.lends')),
    }, lent ? `Stop sharing ‘${asks}’` : `Share ‘${asks}’ again`));
  if (change) animating.set(key, { lent, card, until: Date.now() + 1000 });
  return card;
}

// One owner write. Demo: the stream's steps, then a fresh read. Wallet: the wallet signs the walletTx, the server
// streams its finalization, then the page reads the registry again. The steps show at the end of `where`, the section
// holding the control that was pressed, so on the phone they land next to it.
async function write(action, where) {
  say(err, '');
  const steps = $('#write-steps');
  const status = $('#write-status');
  where.append(steps, status);
  if (isWallet() && onPhone()) {
    say(status, LAPTOP_WRITE, 'notice');
    return;
  }
  steps.replaceChildren();
  say(status, '');
  const controls = [...document.querySelectorAll('#agent button')];
  const log = stepLog(steps);
  await busy(controls, async () => {
    try {
      const out = await action({ onEvent: log });
      if (isWalletTx(out?.walletTx)) await (await walletModule()).sendAndConfirm(session.owner().account, out.walletTx, { onStep: log, id: 'write' });
      // A write that streamed no step (the demo revoke on lib/product round 3) still shows its transaction.
      else if (out?.tx && !steps.children.length) log({ event: 'step', id: 'write', status: 'done', label: out.revoked ? 'Stopped on-chain' : 'Saved on-chain', tx: out.tx });
      await Promise.all([loadMe(), loadActivity(store.get().agentId)]);
    } catch (x) {
      log({ event: 'error' });
      if (x?.name === 'WalletError') say(status, x.line, 'error');
      else fail(err, x);
    }
  });
  focusNext(steps.lastElementChild ?? $('#agent-h'));
}

$('#limit-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { perPaymentCcd, perDayCcd } = Object.fromEntries(new FormData(e.target));
  write((opts) => api.setLimit(store.get().agentId, { perPaymentCcd, perDayCcd }, opts), $('section.limits'));
});

$('#fund-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { amountCcd } = Object.fromEntries(new FormData(e.target));
  write((opts) => api.fund(store.get().agentId, { amountCcd }, opts), $('section.funds'));
});

$('#revoke').addEventListener('click', () => $('#revoke-dialog').showModal());
$('#revoke-dialog').addEventListener('close', () => {
  if ($('#revoke-dialog').returnValue === 'revoke') write((opts) => api.revoke(store.get().agentId, opts), $('section.revoke'));
  else focusNext($('#revoke'));
});

// ---------- proof requests ----------
// The request is the token the agent console got from the run (needs-owner); this tab carries it (api.mjs session).
// The owner answers here or in the console; the console's run resumes from the answer token.
function loadRequests() {
  const { agentId } = store.get();
  const open = session.pending(agentId);
  const r = open?.request && !open.answer ? open.request : null;
  show($('#requests'), Boolean(r));
  if (!r) return $('#request-list').replaceChildren();
  const fresh = $('#request-list').firstElementChild?.dataset.request !== r.id;
  $('#request-list').replaceChildren(h('li', { class: fresh ? 'ask-card arrive' : 'ask-card', dataset: { request: r.id } },
    h('p', { class: 't-small muted t-ui' }, `${r.shopName ?? 'A shop'} asks`),
    h('p', { class: 't-title' }, `Are you ${r.asks ?? 'able to prove it'}?`),
    h('p', { class: 'muted' }, `Asked ${time(r.createdAt)}.`),
    factCard({ asks: r.asks, wallet: isWallet(), honest: 'You prove it once. The shop checks it again on every payment. Your name stays hidden.' }),
    h('div', { class: 'actions' },
      h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: (e) => answer(r, true, e.target) }, isWallet() ? proofChrome(onPhone() ? 'phone' : 'desktop').label : `Prove ${r.asks ?? 'it'}`),
      h('button', { class: 'btn btn-secondary btn-block', type: 'button', onclick: (e) => answer(r, false, e.target) }, 'Not now')),
    isWallet() && !onPhone() ? h('button', { class: 'text-btn id-app-choice', type: 'button', onclick: (e) => proveWithIdApp(r, e.target.closest('li')) }, proofChrome('desktop').choice) : null,
    h('p', { role: 'status', class: 'ask-status t-small' }),
    isWallet() && !onPhone() ? h('p', { class: 'demo-note' }, proofChrome('desktop').note) : null));
}

async function answer(request, yes, button) {
  const li = button.closest('li');
  const label = button.textContent;
  say(li.querySelector('.ask-status'), '');
  if (yes) button.textContent = 'Proving…';
  await busy([...li.querySelectorAll('button')], async () => {
    try {
      let out;
      if (!yes) out = await api.decline({ request: request.token });
      else if (isWallet()) {
        const w = await walletModule();
        const status = li.querySelector('.ask-status');
        if (onPhone()) {
          w.setIdAppHandoff(({ link, phone }) => {
            if (!phone) return;
            let a = li.querySelector('a.id-app-open-link');
            if (!a) {
              a = h('a', { class: 'btn btn-secondary btn-block id-app-open-link' }, ID_APP_LINES.open);
              status.before(a);
            }
            a.href = link;
            say(status, ID_APP_LINES.comeBack);
          });
        }
        out = await api.approve({ request: request.token, presentation: await w.prove(request) });
      }
      else out = await api.approve({ request: request.token });
      settled(li, request, out, yes);
    } catch (x) {
      button.textContent = label;
      // The wallet's refusal shows in this card, next to the button that asked for the proof.
      if (x?.name === 'WalletError') say(li.querySelector('.ask-status'), x.line, 'error');
      else fail(err, x);
    }
  });
}

function settled(li, request, out, yes) {
  if (out.grant?.token) session.setGrant(request.agentId, request.shop ?? 'wine', out.grant.token);
  session.setPending(request.agentId, { request, answer: out.answer });
  const next = h('a', { href: `/shop/${encodeURIComponent(request.shop ?? 'wine')}?agent=${request.agentId}&resume=1` }, 'Continue');
  li.replaceChildren(h('p', { role: 'status', class: 't-lead' }, out.line ?? (yes ? 'Approved.' : 'Declined.')), next);
  next.className = 'btn btn-primary';
  focusNext(next);
}

async function proveWithIdApp(request, li) {
  const note = li.querySelector('.ask-status');
  if (!idAppProject) {
    say(note, ID_APP_LINES.off);
    return;
  }
  const parked = [...li.querySelectorAll('.actions, .id-app-choice, .demo-note')];
  for (const node of parked) node.remove();
  let stop = false;
  const back = h('button', { class: 'text-btn', type: 'button' }, proofChrome('desktop').back);
  back.addEventListener('click', () => {
    stop = true;
    li.querySelector('.id-app-qr')?.remove();
    back.remove();
    note.before(...parked);
    walletModule().then((w) => w.disconnectIdApp()).catch(() => {});
  });
  note.before(back);
  await busy(back, async () => {
    try {
      const w = await walletModule();
      if (!w.usingIdApp()) {
        await w.connectIdApp({
          projectId: idAppProject,
          phone: false,
          handoff: async ({ uri }) => {
            if (stop) return;
            let qr = li.querySelector('.id-app-qr');
            if (!qr) {
              qr = h('div', { class: 'id-app-qr' });
              back.before(qr);
            }
            qr.replaceChildren(svgNode(await w.pairingQr(uri)));
            say(note, ID_APP_LINES.scan);
          },
        });
      }
      if (stop) return;
      say(note, ID_APP_LINES.approve);
      const presentation = await w.prove(request);
      if (stop) return;
      settled(li, request, await api.approve({ request: request.token, presentation }), true);
    } catch (x) {
      if (stop) return;
      if (x?.name === 'WalletError') say(note, x.line, 'error');
      else fail(err, x);
    }
  });
}

// ---------- activity ----------
// Every 20 s with `since` (ARCHITECTURE.md: the activity record is cached 30 s per instance, so a faster poll only
// adds chain reads; `since` only trims the answer). A `since` read returns only newer items, so while a "waiting" row is unresolved the page reads
// the whole list again to see its answer.
const ACTIVITY_POLL_MS = 20_000;
let activitySince = null;
const RESOLVED = { approved: 'You proved it', refused: 'Your proof was refused', declined: 'You declined' };

// One activity item as a row: time · the API's line · a second line · trailing amount or word · CCDExplorer link.
function activityRow(i) {
  const SECOND = { refused: 'No transaction.', 'agent-refused': 'Over your limit. Nothing was tried.', declined: 'You declined the shop’s question.', waiting: 'Waiting for your answer.', funding: 'Transfer', registry: 'On-chain', revoked: 'On-chain' };
  let what = i.line ?? '';
  let second = SECOND[i.kind] ?? '';
  if (i.kind === 'waiting') {
    what = what.replace(/^Waiting for (the owner|you): /, '');
    if (i.resolved) second = `${RESOLVED[i.resolved.status] ?? 'Answered'} at ${clock(i.resolved.at)}.`;
  }
  if (i.kind === 'payment') {
    const m = /^(.*?\.)\s+(.+)$/.exec(what);
    if (m) [what, second] = [m[1], m[2]];
  }
  const trail = i.kind === 'payment' ? h('span', { class: 'amount' }, `${i.amountCcd} CCD`)
    : i.kind === 'refused' ? h('span', { class: 'amount refused-word' }, 'Refused')
      : i.kind === 'agent-refused' ? h('span', { class: 'amount muted' }, 'Didn’t pay') : '';
  const links = [
    i.kind === 'payment' && i.receiptId ? h('a', { href: receiptPage(i.shop, i.receiptId) }, 'Receipt') : null,
    i.tx ? explorerLink(i.tx) : null,
  ].filter(Boolean);
  return h('li', { class: `act-row${i.kind === 'refused' ? ' refused' : ''}${['registry', 'revoked', 'funding', 'waiting', 'declined'].includes(i.kind) ? ' by-owner' : ''}`, dataset: { key: i.id, at: i.at, order: i.order ?? 0, kind: i.kind, resolved: i.resolved ? i.resolved.status : null } },
    h('time', { class: 'time', datetime: i.at, title: time(i.at) }, clock(i.at)),
    h('span', { class: 'what' }, ...monoAddresses(what)), trail,
    h('span', { class: 'line' }, second),
    links.length ? h('span', { class: 'tx' }, ...links.flatMap((a, n) => (n ? [' ', a] : [a]))) : '');
}

async function loadActivity(agentId, signal) {
  const list = $('#activity');
  const waiting = [...list.children].some((li) => li.dataset.kind === 'waiting' && !li.dataset.resolved);
  // The cursor steps back 2 minutes: a chain item can be indexed after a later stored one; rows dedupe by id.
  const since = waiting || !activitySince ? null : new Date(Date.parse(activitySince) - 120_000).toISOString();
  const out = await api.activity(agentId, { signal, since });
  if (store.get().agentId !== agentId) return;
  const rows = new Map([...list.children].map((li) => [li.dataset.key, li]));
  let added = 0;
  // Newest first from the API; new rows go on top, changed rows (a waiting item answered) are replaced in place.
  for (const i of [...out.items].reverse()) {
    const row = activityRow(i);
    const old = rows.get(i.id);
    if (!old) {
      if (rows.size) { // not the first page of history: the new row fades in, then is a plain row again
        row.classList.add('enter');
        row.addEventListener('animationend', () => row.classList.remove('enter'), { once: true });
      }
      list.prepend(row);
      added += 1;
    } else if (old.dataset.resolved !== row.dataset.resolved) old.replaceWith(row);
  }
  // Rows from the API are newest first, but a chain item read later can be older than rows already shown: order by time.
  const ordered = [...list.children].sort((a, b) => newestFirst(a.dataset.at ?? '', b.dataset.at ?? '') || Number(b.dataset.order) - Number(a.dataset.order));
  if (ordered.some((li, n) => li !== list.children[n])) list.replaceChildren(...ordered);
  if (out.items[0] && (!activitySince || out.items[0].at > activitySince)) activitySince = out.items[0].at;
  noteSpend(spend, out.items, { full: !since });
  const shown = store.get().view;
  if (shown?.agentId === agentId) paintLimitGauges(shown);
  say($('#activity-read'), `Read from the chain${out.private ? ' and your own records' : ''} at ${time(out.readAt)}.`);
  const reg = [...list.children].find((li) => li.dataset.kind === 'registry' && /^Account opened/.test(li.querySelector('.what')?.textContent ?? ''));
  const regLink = reg?.querySelector('a[data-tx]');
  $('#agent-register').replaceChildren(regLink ? explorerLink(regLink.dataset.tx, 'Registration') : '');
  list.setAttribute('aria-live', 'polite');
  if (rows.size && added) {
    refreshAgent();
    loadRequests();
  }
}

// ---------- boot ----------
const connectPanel = document.querySelector('.ob-panel[data-panel=connect]');
if (onPhone()) paintPhoneConnect(connectPanel);

if (session.token()) {
  loadMe().catch((x) => {
    fail(err, x);
    if (x.status === 401) {
      store.set({ me: null });
      render();
    }
  });
} else {
  render();
  if (TEST_OWNER) startTestOwner(TEST_OWNER);
  else setTimeout(() => { if (!window.concordium && !store.get().me) noWallet(); }, 600); // the wallet injects itself on load
}

prepareIdApp();

function svgNode(markup) {
  return new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
}

function phoneLink(panel) {
  let link = panel.querySelector('#id-app-link');
  if (link) return link;
  link = h('a', { id: 'id-app-link', class: 'btn btn-secondary btn-block' }, ID_APP_LINES.open);
  const note = panel.querySelector('#id-app-status');
  if (note) note.before(link);
  else panel.append(link);
  return link;
}

function prepareIdApp() {
  const note = $('#id-app-status');
  api.status().then((status) => {
    idAppProject = projectIdOf(status?.walletConnectProjectId);
    if (!idAppProject) say(note, ID_APP_LINES.off);
    if (onPhone()) {
      const button = $('#id-app-open');
      if (!button || button.dataset.bound) return;
      button.dataset.bound = '1';
      if (!idAppProject) {
        button.disabled = true;
        return;
      }
      button.disabled = false;
      button.addEventListener('click', () => openIdApp(idAppProject));
      return;
    }
    const choice = $('#id-app-choice');
    if (!choice || choice.dataset.bound) return;
    choice.dataset.bound = '1';
    choice.addEventListener('click', () => {
      if (!idAppProject) {
        say(note, ID_APP_LINES.off);
        return;
      }
      openIdApp(idAppProject);
    });
  }, () => {
    idAppProject = null;
    const button = $('#id-app-open');
    if (button) button.disabled = true;
    say(note, ID_APP_LINES.off);
  });
}

async function openIdApp(projectId) {
  say(err, '');
  const panel = connectPanel;
  const note = $('#id-app-status');
  let stop = false;
  if (!onPhone()) {
    showPhoneApp(panel, {
      onBack() {
        stop = true;
        showBrowserWallet(panel);
        walletModule().then((w) => w.disconnectIdApp()).catch(() => {});
      },
    });
  }
  await busy($('#id-app-open'), async () => {
    try {
      const w = await walletModule();
      w.setIdAppHandoff(({ link: href, phone }) => {
        if (!phone || stop) return;
        phoneLink(panel).href = href;
        say(note, ID_APP_LINES.comeBack);
      });
      const account = await w.connectIdApp({
        projectId,
        handoff: async ({ uri, link: href, phone }) => {
          if (stop) return;
          if (phone) {
            phoneLink(panel).href = href;
            say(note, ID_APP_LINES.comeBack);
          } else {
            say(note, ID_APP_LINES.scan);
            const qr = $('#id-app-qr');
            if (qr) {
              qr.replaceChildren(svgNode(await w.pairingQr(uri)));
              show(qr, true);
            }
          }
        },
      });
      if (stop) return;
      say(note, ID_APP_LINES.approve);
      await w.signIn(account);
      if (stop) return;
      say(note, '');
      $('#id-app-link')?.remove();
      const qr = $('#id-app-qr');
      if (qr) {
        qr.replaceChildren();
        show(qr, false);
      }
      await loadMe();
      focusNext($('#ob-limit-h'));
    } catch (x) {
      if (stop) return;
      if (x?.name === 'WalletError') say(note, x.line, 'error');
      else {
        say(note, '');
        fail(err, x);
      }
    }
  });
  if (note?.dataset.kind === 'error') focusNext(onPhone() ? $('#id-app-open') : $('#id-app-back'));
}

// Owner app: start (demo owner or Concordium Wallet for Web), create agents, and for the chosen agent: proof
// requests, lending per shop, limit, funding, revoke and the activity feed. A demo owner's writes stream steps; a
// wallet owner's come back as WalletTx payloads that the wallet signs here.
import { api, isAbort, isWalletTx, session } from '../api.mjs';
import { createStore } from '../store.mjs';
import { $, busy, fail, focusNext, h, poll, say, show, stepLog, time, txLinks } from '../ui.mjs';

const store = createStore({ me: null, shops: [], agentId: session.agent(), view: null });
const err = $('#error');
let feed = null; // AbortController of the activity poll
let walletOwner = null;
const walletModule = async () => (walletOwner ??= await import('../wallet-owner.mjs'));
const isWallet = () => session.owner()?.kind === 'wallet';

// ---------- start ----------
$('#demo-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  say(err, '');
  const persona = new FormData(e.target).get('persona');
  $('#demo-steps').replaceChildren();
  await busy([$('#demo-create'), $('#wallet-connect')], async () => {
    try {
      await api.demoOwner(persona, { onEvent: stepLog($('#demo-steps')) });
      await loadMe();
      focusNext($('#create-form [name=perPaymentCcd]'));
    } catch (x) {
      fail(err, x);
    }
  });
});

$('#wallet-connect').addEventListener('click', async () => {
  say(err, '');
  const status = $('#wallet-status');
  await busy([$('#demo-create'), $('#wallet-connect')], async () => {
    try {
      const w = await walletModule();
      say(status, 'Choose an account in Concordium Wallet for Web…');
      const account = await w.connect();
      say(status, 'Approve the sign-in proof in your wallet. It reveals nothing about you.');
      await w.signIn(account);
      say(status, '');
      await loadMe();
      focusNext($('#create-form [name=perPaymentCcd]'));
    } catch (x) {
      say(status, '');
      fail(err, x);
    }
  });
});

$('#sign-out').addEventListener('click', () => {
  session.clear();
  feed?.abort();
  store.set({ me: null, agentId: null, view: null });
  render();
  focusNext($('#start-h'));
});

// ---------- owner and agents ----------
async function loadMe() {
  const [me, status] = await Promise.all([api.me(), store.get().shops.length ? null : api.status().catch(() => null)]);
  me.agents = (me.agents ?? []).filter(Boolean);
  const agentId = me.agents.some((a) => a.agentId === store.get().agentId) ? store.get().agentId : me.agents[0]?.agentId ?? null;
  store.set({ me, ...(status ? { shops: status.shops } : {}) });
  render();
  if (agentId) selectAgent(agentId);
}

function render() {
  const { me } = store.get();
  show($('#start'), !me);
  show($('#owner'), Boolean(me));
  show($('#agents'), Boolean(me));
  show($('#create'), Boolean(me));
  if (!me) {
    show($('#agent'), false);
    return;
  }
  const o = me.owner;
  $('#owner-label').textContent = o.label;
  $('#owner-persona').textContent = o.personaLabel ?? 'Your own Concordium identity';
  $('#owner-account').textContent = o.account;
  $('#owner-balance').textContent = me.balanceCcd != null ? `${me.balanceCcd} CCD` : 'unknown';
  $('#create-form [name=fundCcd]').closest('label').hidden = o.kind === 'wallet'; // the demo treasury funds a wallet owner's agent
  const pick = $('#agent-pick');
  pick.replaceChildren(...me.agents.map((a) => h('option', { value: a.agentId, selected: a.agentId === store.get().agentId }, `${a.name} (${a.status ?? 'unknown'})`)));
  show($('#agents-empty'), me.agents.length === 0);
  show($('#agent-pick-label'), me.agents.length > 0);
}

$('#agent-pick').addEventListener('change', (e) => selectAgent(Number(e.target.value)));

$('#create-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  say(err, '');
  const f = Object.fromEntries(new FormData(e.target));
  const limits = { perPaymentCcd: f.perPaymentCcd, perDayCcd: f.perDayCcd, fundCcd: f.fundCcd || undefined };
  const steps = $('#create-steps');
  steps.replaceChildren();
  await busy($('#create-agent'), async () => {
    try {
      let agentId;
      if (isWallet()) {
        const w = await walletModule();
        agentId = (await w.createAgent(session.owner().account, limits, { onStep: stepLog(steps) })).agentId;
      } else {
        agentId = (await api.createAgent(limits, { onEvent: stepLog(steps) })).agent.agentId;
      }
      store.set({ agentId });
      session.setAgent(agentId);
      await loadMe();
      focusNext($('#open-console'));
    } catch (x) {
      fail(err, x);
    }
  });
});

// ---------- one agent ----------
function selectAgent(agentId) {
  store.set({ agentId });
  session.setAgent(agentId);
  $('#agent-pick').value = String(agentId);
  feed?.abort();
  feed = new AbortController();
  $('#activity').replaceChildren();
  $('#activity').setAttribute('aria-live', 'off'); // the first page of history isn't read out; later items are
  show($('#agent'), true);
  refreshAgent();
  loadRequests();
  poll(() => loadActivity(agentId, feed.signal), 10_000, { signal: feed.signal, onError: (x) => isAbort(x) || say($('#activity-read'), x.line ?? x.message, 'error') });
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
    fail(err, x);
  }
}

function renderAgent(v) {
  const revoked = v.status === 'Revoked';
  $('#agent-h').textContent = v.name;
  $('#agent-status').textContent = v.status ?? 'unknown';
  $('#agent-badge').textContent = v.badge ?? '';
  $('#agent-wallet').textContent = v.wallet ?? 'none';
  $('#agent-balance').textContent = v.walletBalanceCcd != null ? `${v.walletBalanceCcd} CCD` : 'unknown';
  $('#agent-limit').textContent = v.limit ? `${v.limit.perPaymentCcd} CCD a payment, ${v.limit.perDayCcd} CCD a day` : 'none (shops refuse)';
  $('#agent-card').replaceChildren(...[
    v.card ? h('a', { href: v.card.url, target: '_blank', rel: 'noopener' }, 'Agent Card') : 'not pinned yet',
    v.card?.sha256 ? [' ', h('code', {}, `SHA-256 ${v.card.sha256.slice(0, 12)}…`)] : [],
  ].flat());
  $('#open-console').href = `/agent?agent=${v.agentId}`;
  const shops = store.get().shops;
  const name = (key) => shops.find((s) => s.key === key) ?? { name: key, asks: 'its fact' };
  $('#agent-lending').textContent = Object.entries(v.consent ?? {}).map(([k, lent]) => `${name(k).name}: ${lent === null ? 'unknown' : lent ? `lends ‘${name(k).asks}’` : 'stopped'}`).join('; ') || 'none';
  $('#lend-controls').replaceChildren(...Object.entries(v.consent ?? {}).map(([k, lent]) => h('button', {
    class: 'btn', type: 'button', dataset: { shop: k, lend: String(!lent) }, disabled: revoked || lent === null,
    onclick: () => write((opts) => api.setConsent(v.agentId, { shop: k, lend: !lent }, opts)),
  }, lent ? `Stop lending ‘${name(k).asks}’ to the ${name(k).name}` : `Lend ‘${name(k).asks}’ to the ${name(k).name} again`)));
  const lf = $('#limit-form');
  if (v.limit && !lf.contains(document.activeElement)) {
    lf.perPaymentCcd.value = v.limit.perPaymentCcd;
    lf.perDayCcd.value = v.limit.perDayCcd;
  }
  for (const el of document.querySelectorAll('#limit-form button, #fund-form button, #revoke')) el.disabled = revoked;
  $('#revoke-name').textContent = v.name;
}

// One owner write. Demo: the stream's steps, then a fresh read. Wallet: the wallet signs the WalletTx, then the page
// reads the registry again as the transaction finalizes.
async function write(action) {
  say(err, '');
  const steps = $('#write-steps');
  const status = $('#write-status');
  steps.replaceChildren();
  say(status, '');
  const controls = [...document.querySelectorAll('#agent button')];
  await busy(controls, async () => {
    try {
      const out = await action({ onEvent: stepLog(steps) });
      if (isWalletTx(out?.tx)) {
        const w = await walletModule();
        say(status, `${out.tx.label}: confirm in your wallet…`);
        const hash = await w.send(session.owner().account, out.tx);
        status.replaceChildren(`${out.tx.label}: sent. `, txLinks(hash), ' The registry shows it once it finalizes.');
        for (const ms of [6000, 12_000, 20_000]) setTimeout(refreshAgent, ms);
      } else {
        await Promise.all([refreshAgent(), loadMe()]);
      }
    } catch (x) {
      fail(err, x);
    }
  });
  focusNext($('#write-status').textContent ? $('#write-status') : steps.lastElementChild ?? $('#agent-h'));
}

$('#limit-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { perPaymentCcd, perDayCcd } = Object.fromEntries(new FormData(e.target));
  write((opts) => api.setLimit(store.get().agentId, { perPaymentCcd, perDayCcd }, opts));
});

$('#fund-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { amountCcd } = Object.fromEntries(new FormData(e.target));
  write((opts) => api.fund(store.get().agentId, { amountCcd }, opts));
});

$('#revoke').addEventListener('click', () => $('#revoke-dialog').showModal());
$('#revoke-dialog').addEventListener('close', () => {
  if ($('#revoke-dialog').returnValue === 'revoke') write((opts) => api.revoke(store.get().agentId, opts));
  else focusNext($('#revoke'));
});

// ---------- proof requests ----------
async function loadRequests() {
  const { agentId } = store.get();
  try {
    const { requests } = await api.requests(agentId);
    show($('#requests'), requests.length > 0);
    $('#request-list').replaceChildren(...requests.map((r) => h('li', { dataset: { request: r.id } },
      h('p', {}, r.question, ' ', h('span', { class: 'muted' }, `(for “${r.instruction}”, ${time(r.createdAt)})`)),
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn-primary', type: 'button', onclick: (e) => answer(r, true, e.target) }, isWallet() ? 'Prove it with your wallet' : 'Approve (demo: a test key proves)'),
        h('button', { class: 'btn', type: 'button', onclick: (e) => answer(r, false, e.target) }, 'Decline')))));
  } catch (x) {
    fail(err, x);
  }
}

async function answer(request, yes, button) {
  const li = button.closest('li');
  await busy([...li.querySelectorAll('button')], async () => {
    try {
      let out;
      if (!yes) out = await api.decline(request.id);
      else if (isWallet()) out = await api.approve(request.id, { presentation: await (await walletModule()).prove(request) });
      else out = await api.approve(request.id);
      const next = h('a', { href: `/agent?agent=${request.agentId}&resume=${request.id}` }, 'Let the agent carry on');
      li.replaceChildren(h('p', { role: 'status' }, out.line ?? (yes ? 'Approved.' : 'Declined.'), ' '), next);
      focusNext(next);
    } catch (x) {
      fail(err, x);
    }
  });
}

// ---------- activity ----------
// A shop's refusal line ("Owner revoked this agent.") reads like the registry event itself without this.
const KIND_PREFIX = { refused: 'The shop refused a payment: ', 'agent-refused': 'The agent didn’t try: ', declined: 'Declined: ' };

async function loadActivity(agentId, signal) {
  const out = await api.activity(agentId, { signal });
  if (store.get().agentId !== agentId) return;
  const list = $('#activity');
  const known = new Set([...list.children].map((li) => li.dataset.key));
  const items = out.items.map((i) => ({ ...i, key: `${i.at}|${i.kind}|${i.tx?.hash ?? i.line}` }));
  // Only new items are added (newest first), so a screen reader hears each once.
  const fresh = items.filter((i) => !known.has(i.key));
  for (const i of fresh.reverse()) {
    list.prepend(h('li', { dataset: { key: i.key, kind: i.kind } }, h('time', { datetime: i.at }, time(i.at)), ' ', KIND_PREFIX[i.kind] ?? '', i.line, i.tx ? [' ', txLinks(i.tx)] : ''));
  }
  say($('#activity-read'), `Read from the chain and the shop at ${time(out.readAt)}.`);
  list.setAttribute('aria-live', 'polite');
  if (known.size && fresh.length) refreshAgent();
}

// ---------- boot ----------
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
}

// Agent console: an instruction, the agent's streamed run, the owner's answer when a shop asks for a fact (one tap
// for a demo owner, the wallet's proof for a wallet owner), the resumed run and its result.
// Query: ?agent=<id>&instruction=<text> prefills; ?resume=<request id> carries on a run the owner answered elsewhere.
import { api, isAbort, session } from '../api.mjs';
import { runLine } from '../orders.mjs';
import { $, busy, fail, focusNext, h, query, say, show, txLinks } from '../ui.mjs';

const err = $('#error');
const log = $('#run-log');
let controller = null;
let pending = null; // the request the run is waiting on
let me = null;

const checkItems = (checks = []) => checks.map((c) => h('li', { dataset: { ok: String(c.ok) } }, `${c.ok ? 'Yes' : 'No'}: ${c.reason ?? c.id}`));
const checkList = (checks) => (checks?.length ? h('ul', { class: 'list' }, checkItems(checks)) : '');

function logEvent(e) {
  const line = runLine(e);
  if (!line) return;
  log.append(h('li', { dataset: { event: line.kind } }, line.text, line.tx ? [' ', txLinks(line.tx)] : '', checkList(line.checks)));
  if (e.event === 'needs-owner') pending = e.request;
}

const agentId = () => Number($('#agent-pick').value);

async function run(body) {
  say(err, '');
  show($('#run-section'), true);
  show($('#ask'), false);
  show($('#result'), false);
  controller = new AbortController();
  show($('#stop'), true);
  try {
    await busy([$('#run'), $('#agent-pick')], async () => {
      const result = await api.run(agentId(), body, { onEvent: logEvent, signal: controller.signal });
      finish(result);
    });
  } catch (x) {
    if (isAbort(x)) say(err, 'Stopped watching. The agent may still finish on the server: check the owner app’s activity.');
    else fail(err, x);
  } finally {
    show($('#stop'), false);
  }
}

function finish(result) {
  if (result.outcome === 'waiting' && result.request?.id) {
    pending = { ...pending, id: result.request.id };
    $('#ask-question').textContent = pending.question ?? result.line;
    $('#ask-how').textContent = me.owner.kind === 'wallet'
      ? 'Your Concordium wallet makes the proof. The shop learns only the answer.'
      : 'Demo owner: a test key proves for a fictional owner, in one tap.';
    $('#approve').textContent = me.owner.kind === 'wallet' ? 'Prove it with your wallet' : 'Approve';
    say($('#ask-status'), '');
    show($('#ask'), true);
    focusNext($('#approve'));
    return;
  }
  const accepted = result.outcome === 'accepted';
  const res = $('#result');
  res.dataset.outcome = result.outcome;
  $('#result-h').textContent = { accepted: 'The shop signed', refused: 'The shop didn’t sign', error: 'Something broke' }[result.outcome] ?? 'Result';
  if (result.outcome === 'refused' && result.stage === 'planner') $('#result-h').textContent = 'Your agent didn’t try';
  $('#result-line').textContent = result.line ?? '';
  const checks = result.checks ?? result.receipt?.checks ?? [];
  $('#result-checks').replaceChildren(...checkItems(checks));
  $('#result-tx').replaceChildren(accepted && result.tx ? txLinks(result.tx, `${result.amountCcd} CCD paid:`) : result.outcome === 'refused' ? 'Nothing was paid.' : '');
  const receipt = $('#result-receipt');
  if (accepted && result.receipt?.id) receipt.href = `/shop/${result.shop}/receipt/${result.receipt.id}`;
  show(receipt, Boolean(accepted && result.receipt?.id));
  show(res, true);
  focusNext($('#result-h'));
}

async function answer(yes) {
  const rid = pending?.id;
  if (!rid) return;
  say(err, '');
  let out;
  try {
    await busy([$('#approve'), $('#decline')], async () => {
      if (!yes) out = await api.decline(rid);
      else if (me.owner.kind === 'wallet') {
        const request = (await api.requests(agentId())).requests.find((r) => r.id === rid);
        if (!request) throw new Error('That request is no longer open.');
        const w = await import('../wallet-owner.mjs');
        out = await api.approve(rid, { presentation: await w.prove(request) });
      } else out = await api.approve(rid);
    }, { status: $('#ask-status'), text: yes ? 'Proving…' : 'Declining…' });
  } catch (x) {
    fail(err, x);
    return;
  }
  say($('#ask-status'), out.line ?? '');
  log.append(h('li', { dataset: { event: 'answer', status: out.status } }, `Owner: ${out.line ?? out.status}`, checkList(out.checks)));
  pending = null;
  await run({ resume: rid });
}

$('#approve').addEventListener('click', () => answer(true));
$('#decline').addEventListener('click', () => answer(false));
$('#stop').addEventListener('click', () => controller?.abort());

$('#run-form').addEventListener('submit', (e) => {
  e.preventDefault();
  log.replaceChildren();
  session.setAgent(agentId());
  run({ instruction: $('#instruction').value.trim(), ignoreLimit: $('#ignore-limit').checked });
});

// ---------- boot ----------
async function boot() {
  if (!session.token()) {
    show($('#no-session'), true);
    return;
  }
  try {
    me = await api.me();
  } catch (x) {
    fail(err, x);
    show($('#no-session'), x.status === 401);
    return;
  }
  const agents = (me.agents ?? []).filter(Boolean);
  if (!agents.length) {
    $('#no-session').replaceChildren('Create an agent first: ', h('a', { href: '/owner' }, 'Owner app'), '.');
    show($('#no-session'), true);
    return;
  }
  const q = query();
  const wanted = Number(q.get('agent') ?? session.agent());
  $('#agent-pick').replaceChildren(...agents.map((a) => h('option', { value: a.agentId, selected: a.agentId === wanted }, `${a.name} (${a.status ?? 'unknown'})`)));
  if (q.get('instruction')) $('#instruction').value = q.get('instruction');
  show($('#console'), true);
  if (q.get('resume')) {
    log.replaceChildren();
    await run({ resume: q.get('resume') });
  } else {
    focusNext($('#instruction'));
  }
}
boot();

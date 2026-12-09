// The agent at work: from a typed instruction to a paid order, or a plain refusal. It plans, checks out through the
// shop's x402 402, asks its owner when the shop wants a fact it hasn't been given, signs the payment with its own
// wallet and lets the shop decide. Every step is streamed (emit); real transaction hashes come back from the chain.
import { buildBasicAccountSigner, DataBlob, x402Client, x402HTTPClient } from '../../../spike/sdk.mjs';
import { HttpsConcordiumScheme, NETWORK } from '../../../spike/x402-https.mjs';
import { ccdText, isAllowlistedToken, limitKeyFor, LIMIT_KEY, memoHex, metadataText, microCcdOf, parseLimit, readTokenBalance, ShopError, WALLET_PROXY, walletSpentToday } from '../../../../packages/withheld-shop/index.mjs';
import { recordActivity } from './activity.mjs';
import { agentWalletAccount, WALLET_INDEX_KEY } from './agents.mjs';
import { AuthError } from './owners.mjs';
import { PLANNERS } from './grok-planner.mjs';
import { plan as rulePlan } from './planner.mjs';
import { createRequest, openAnswer, openRequest } from './requests.mjs';

export const MAX_INSTRUCTION = 280;
const labelledRules = async (...args) => ({ ...rulePlan(...args), planner: 'rules', plannerLabel: PLANNERS.rules });

// How the agent reaches a shop: over HTTP (the shop's public routes) or, where a deploy can't call itself, in process.
export function shopClient(ctx, key, { baseUrl } = {}) {
  if (!baseUrl) {
    const shop = ctx.shops[key];
    // The same answers the HTTP routes give: a ShopError is a 4xx with its line, not a crash.
    const answer = async (fn) => {
      try {
        return await fn();
      } catch (err) {
        if (err instanceof ShopError) return { status: err.status, body: { line: err.line } };
        throw err;
      }
    };
    return {
      transport: 'in-process',
      info: async () => shop.info(),
      catalog: async () => shop.catalog(),
      checkout: (body) => answer(() => shop.checkout(body)),
      pay: (order, paymentHeader, grant) => answer(() => shop.pay({ order, paymentHeader, grant })),
    };
  }
  const url = `${baseUrl.replace(/\/$/, '')}/shops/${key}`;
  const call = async (path, init = {}) => {
    const res = await fetch(`${url}${path}`, { ...init, signal: AbortSignal.timeout(240_000) });
    const headers = Object.fromEntries(res.headers.entries());
    return { status: res.status, headers, body: await res.json() };
  };
  const post = (path, body, headers = {}) => call(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  return {
    transport: 'http',
    info: async () => (await call('')).body,
    catalog: async () => (await call('/catalog')).body.items,
    checkout: (body) => post('/checkout', body),
    pay: (order, paymentHeader, grant) => post('/pay', { order, grant }, { 'payment-signature': paymentHeader }),
  };
}

// The agent's x402 client: reads the shop's 402 and signs one payment with its own wallet, no more than `maxMicroCcd`,
// to the shop's sponsor account only. The memo names this agent, the shop and the order. Sends nothing.
// What the owner app needs to answer a request: the question, the wallet's proof request, and the token to send back.
const publicRequest = (r) => ({
  id: r.id, token: r.token, agentId: r.agentId, shop: r.shop, shopName: r.shopName, asks: r.asks, question: r.question,
  challenge: r.challenge, credentialStatements: r.credentialStatements, createdAt: r.createdAt,
});

export async function signPayment({ wallet, agentId, shopKey, payTo, required, maxMicroCcd }) {
  const account = { address: wallet.address, publicKey: wallet.publicKey, signer: buildBasicAccountSigner(wallet.signingKey) };
  const scheme = new HttpsConcordiumScheme(account, ({ extra }) => new DataBlob(Buffer.from(memoHex(agentId, shopKey, extra.orderNonce), 'hex')));
  const core = new x402Client().register(NETWORK, scheme);
  const client = new x402HTTPClient(core);
  const { headers = {}, body } = required;
  const requirements = client.getPaymentRequiredResponse((name) => headers[name] ?? headers[name.toLowerCase()], body);
  const accepted = requirements.accepts?.[0];
  if (accepted?.payTo !== payTo || accepted?.network !== NETWORK) throw new Error('the 402 asks to pay someone other than the shop');
  const asset = accepted.asset || 'CCD';
  if (asset !== 'CCD' && !isAllowlistedToken(asset)) throw new Error(`the 402 asks for ${asset}, which this agent does not pay`);
  core.setSpendControls({ allowedAssets: [{ network: NETWORK, asset, maxAmountPerPayment: String(maxMicroCcd) }] });
  const payment = await client.createPaymentPayload(requirements);
  const encoded = client.encodePaymentSignatureHeader(payment);
  const { signatures } = payment.payload.signedTransaction;
  return { header: encoded['PAYMENT-SIGNATURE'] ?? Object.values(encoded)[0], paymentSigHex: signatures.sender[0][0] };
}

// The run only needs the owner, the wallet and the limit. One agent view also reads every shop's consent, and that
// burst is what drops these fields. Read the few keys, and try again when a read comes back empty.
async function viewForRun(ctx, agentId) {
  const id = Number(agentId);
  let record = null;
  let active = null;
  let missing = false;
  let limitText = null;
  let indexText = null;
  for (let i = 0; i < 8; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1000));
    const jobs = [];
    if (!record?.owner_account || !record?.agent_wallet) jobs.push(ctx.read('agent_of', { token_id: id }).then((v) => { if (v?.owner_account) record = v; }, () => {}));
    if (!active?.status) jobs.push(ctx.read('is_active', { token_id: id }).then((v) => {
      if (v?.status) active = v;
      if (v?.exists === false) missing = true;
    }, () => {}));
    if (!limitText) jobs.push(metadataText(ctx.read, id, LIMIT_KEY).then((v) => { if (v) limitText = v; }, () => {}));
    if (!indexText) jobs.push(metadataText(ctx.read, id, WALLET_INDEX_KEY).then((v) => { if (v) indexText = v; }, () => {}));
    if (!jobs.length) break;
    await Promise.all(jobs);
    if (record?.owner_account && record?.agent_wallet && limitText && indexText) break;
  }
  // exists:false from a lagging is_active read is not "no such agent" once agent_of has the owner.
  if (!record?.owner_account && missing) return null;
  if (!record?.owner_account) {
    return { agentId: id, name: `Agent ${id}`, status: active?.status ?? null, owner: null, wallet: null, walletIndex: null, limit: null };
  }
  let limit = null;
  try {
    if (limitText) {
      const l = parseLimit(limitText);
      limit = { perPaymentCcd: ccdText(l.perPaymentMicroCcd), perDayCcd: ccdText(l.perDayMicroCcd), currency: 'CCD' };
    }
  } catch { /* an unreadable limit shows as none; the shop refuses then */ }
  const index = Number(indexText);
  return {
    agentId: id, name: `Agent ${id}`, status: active?.status ?? null, owner: record?.owner_account ?? null,
    wallet: record?.agent_wallet ?? null, walletIndex: indexText && Number.isInteger(index) ? index : null, limit,
  };
}

// Throws AuthError before anything streams (wrong owner, no such agent). Then emits events and returns the result.
export async function prepareRun(ctx, owner, agentId, { shop: shopKey = 'wine', resume, answer } = {}) {
  if (!ctx.shops[shopKey]) throw new AuthError(400, `No shop ${shopKey}. Shops: ${Object.keys(ctx.shops).join(', ')}.`);
  const view = await viewForRun(ctx, agentId);
  if (!view) throw new AuthError(404, `The Agent Registry has no Agent ${agentId}.`);
  if (view.owner == null) throw new AuthError(503, 'This account couldn’t be read just now. Try again.');
  if (view.owner !== owner.account) throw new AuthError(403, `Agent ${agentId} belongs to another owner.`);
  const wallet = await agentWalletAccount(ctx, view);
  if (!wallet) throw new AuthError(409, `Agent ${agentId}’s wallet isn’t one this deploy can sign for.`);
  let resumed = null;
  if (resume) {
    const request = openRequest(ctx, resume, owner);
    if (request.agentId !== String(agentId)) throw new AuthError(400, 'That request is for another agent.');
    resumed = { request: { ...request, token: resume }, answer: openAnswer(ctx, answer, request) };
    shopKey = request.shop;
  }
  return { view, wallet, resumed, shopKey };
}

export async function runAgent(ctx, { owner, view, wallet, resumed, shopKey, instruction, pay = null, ignoreLimit = false, grant = null, baseUrl, plan = labelledRules }, emit) {
  const agentId = view.agentId;
  const agent = view.name;
  const result = { agentId, agentName: agent, shop: shopKey, instruction, outcome: 'error', line: null, tx: null, receipt: null };
  const finish = async (fields, activity) => {
    Object.assign(result, fields);
    if (activity) await recordActivity(ctx, agentId, { ...activity, instruction: result.instruction, line: result.line });
    emit({ event: 'done', result });
    return result;
  };
  try {
    if (resumed) {
      const { request, answer } = resumed;
      result.instruction = instruction = request.instruction;
      ignoreLimit = request.ignoreLimit;
      if (!answer) return finish({ outcome: 'waiting', line: `Waiting for the owner: ${request.question}`, request: publicRequest(request) });
      if (answer.status !== 'approved') return finish({ outcome: 'refused', line: answer.line, checks: answer.checks ?? [], stage: answer.status === 'declined' ? 'owner' : 'proof' });
      emit({ event: 'resumed', request: request.id, line: `The owner proved ‘${request.asks}’ to the ${request.shopName}.` });
    }
    if (typeof instruction !== 'string' || !instruction.trim()) return finish({ outcome: 'refused', line: 'Tell me what to buy.' });
    if (instruction.length > MAX_INSTRUCTION) return finish({ outcome: 'refused', line: `Keep the instruction under ${MAX_INSTRUCTION} characters.` });
    const shop = shopClient(ctx, shopKey, { baseUrl });
    const [info, catalog] = await Promise.all([shop.info(), shop.catalog()]);
    const accepts = info.accepts ?? [info.currency];
    let choice = null;
    if (pay == null || pay === '' || pay === 'CCD') {
      if (isAllowlistedToken(info.currency) && !accepts.includes('CCD')) choice = info.currency;
    } else if (!isAllowlistedToken(pay) || !accepts.includes(pay)) {
      return finish({ outcome: 'refused', line: `This shop doesn’t take ${pay}. The shop didn’t sign.`, stage: 'planner' }, { kind: 'agent-refused', shop: shopKey });
    } else choice = pay;
    const spend = ctx.spentToday ?? walletSpentToday();
    let limits;
    if (choice && isAllowlistedToken(choice)) {
      let limitText = null;
      try { limitText = await metadataText(ctx.read, agentId, limitKeyFor(choice)); } catch { limitText = null; }
      let parsed = null;
      try { if (limitText) parsed = parseLimit(limitText); } catch { parsed = null; }
      if (!parsed) {
        return finish({ outcome: 'refused', line: `I have no limit set for ${choice}. I didn’t try to pay.`, stage: 'planner' }, { kind: 'agent-refused', shop: shopKey });
      }
      const spentToday = await spend({ payer: wallet.address, asset: choice }).catch(() => undefined);
      limits = { ...parsed, spentTodayMicroCcd: spentToday, unit: choice };
    } else {
      const spentToday = await spend({ payer: wallet.address }).catch(() => undefined);
      limits = view.limit
        ? { perPaymentMicroCcd: microCcdOf(view.limit.perPaymentCcd), perDayMicroCcd: microCcdOf(view.limit.perDayCcd), spentTodayMicroCcd: spentToday }
        : null;
    }
    const planned = await plan(instruction, catalog, limits);
    result.planner = planned.planner;
    // The line is built from the plan's structured fields (lines and prices priced here), never from the model's prose;
    // `why` is Grok's one short reason, shown beside it.
    emit({
      event: 'planned', ok: planned.ok, plan: planned, planner: planned.planner, plannerLabel: planned.plannerLabel,
      why: planned.why ?? null, line: planned.ok ? `Buying ${planned.summary}.` : planned.line,
    });
    const overLimit = ['over-payment', 'over-day', 'no-limit'].includes(planned.reason);
    if (!planned.ok && !(ignoreLimit && overLimit)) return finish({ outcome: 'refused', line: planned.line, stage: 'planner' }, { kind: 'agent-refused', shop: shopKey });
    if (!planned.ok) emit({ event: 'note', line: 'Ignoring my own limit check, as a misbehaving agent would. The shop checks the limit too.' });

    const checkout = await shop.checkout({ agentId, items: planned.items, grant, ...(choice ? { pay: choice } : {}) });
    if (checkout.status !== 402) return finish({ outcome: 'error', line: checkout.body?.line ?? `The shop answered ${checkout.status} to the checkout.` });
    const order = checkout.body;
    const asset = isAllowlistedToken(order.currency) ? order.currency : 'CCD';
    emit({ event: 'checkout', amountCcd: order.amountCcd, currency: asset, lines: order.lines, proofNeeded: order.proof.needed, asks: order.proof.asks, transport: shop.transport });

    if (order.proof.needed) {
      if (resumed) return finish({ outcome: 'refused', line: `The ${info.name} still has no proof from the owner. Nothing was paid.` });
      const request = createRequest(ctx, { agentId, owner: owner.account, shopKey, shopRequest: order.proof.request, instruction, ignoreLimit });
      emit({ event: 'needs-owner', request: { ...publicRequest(request), ownerKind: owner.kind } });
      return finish({ outcome: 'waiting', line: `Waiting for the owner: ${request.question}`, request: publicRequest(request) }, { kind: 'waiting', shop: shopKey, requestId: request.id });
    }

    if (asset !== 'CCD') {
      try {
        const readBal = ctx.tokenBalance ?? ((address, tokenId) => readTokenBalance(address, tokenId, {
          proxyOk: async (path) => {
            const res = await fetch(`${WALLET_PROXY}${path}`, { signal: AbortSignal.timeout(10_000) });
            if (!res.ok) throw new Error(`token balance ${res.status}`);
            return res.json();
          },
        }));
        const bal = await readBal(wallet.address, asset);
        const held = bal ?? 0n;
        const cost = microCcdOf(order.amountCcd);
        if (held < cost) {
          return finish({
            outcome: 'refused', line: `I hold ${ccdText(held)} ${asset}. This costs ${ccdText(cost)}. I didn’t try to pay.`,
            stage: 'planner', amountCcd: order.amountCcd,
          }, { kind: 'agent-refused', shop: shopKey });
        }
      } catch { /* an unread balance is not a balance; the shop still refuses an empty wallet */ }
    }
    const payTo = asset === 'CCD' ? info.sponsor : info.tokenPayTo;
    if (!payTo) return finish({ outcome: 'refused', line: `This shop doesn’t take ${asset}. The shop didn’t sign.`, stage: 'shop' }, { kind: 'agent-refused', shop: shopKey });
    const signed = await signPayment({
      wallet, agentId, shopKey, payTo, required: { headers: checkout.headers, body: order }, maxMicroCcd: microCcdOf(order.amountCcd),
    });
    emit({ event: 'signed', agentPublicKey: wallet.publicKey, paymentSigHex: signed.paymentSigHex, amountCcd: order.amountCcd, currency: asset, shopName: info.name, slipLine: ctx.shops?.[shopKey]?.policy?.slipLine ?? null });
    const paid = await shop.pay(order.order, signed.header, grant);
    const body = paid.body ?? {};
    if (body.checks?.length) emit({ event: 'checked', checks: body.checks, sign: paid.status === 200 });
    if (paid.status === 200) {
      emit({ event: 'submitted', tx: body.tx, agentPublicKey: wallet.publicKey, paymentSigHex: signed.paymentSigHex, sponsorPublicKey: body.sponsorPublicKey ?? null, sponsorSigHex: body.sponsorSigHex ?? null, receipt: body });
      return finish({ outcome: 'accepted', line: body.slipLine, tx: body.tx, receipt: body, amountCcd: body.amountCcd });
    }
    const line = body.line ?? `The shop answered ${paid.status}. Nothing was paid.`;
    return finish({ outcome: 'refused', line, checks: body.checks ?? [], amountCcd: order.amountCcd, stage: 'shop' }, { kind: 'refused', shop: shopKey });
  } catch {
    const message = 'Something broke on our side. Nothing was paid.';
    emit({ event: 'error', message });
    return finish({ outcome: 'error', line: message });
  }
}


// One shop: a catalog, an x402 checkout on Concordium testnet and a sponsor key that co-signs an agent's payment only
// when every check passes (cosign.mjs). The owner proves the shop's fact once per agent (grant.mjs); the shop keeps
// that proof and re-checks it, the Agent Registry, the owner's consent and the spending limit on every payment.
import { createHash, randomBytes } from 'node:crypto';
import { checkPayment } from './cosign.mjs';
import { checkGrant } from './grant.mjs';
import { ownerLookup } from './owner-lookup.mjs';
import { SHOPS } from './policies.mjs';
import { ccdText, microCcdOf, registryConsent, registryLimits, walletSpentToday } from './readers.mjs';
import { readRegistry } from './registry.mjs';
import { fileStore } from './store.mjs';
import { signer } from './tokens.mjs';
import { accountOf, memoHex, memoJson, NETWORK, orderPaywall, proxy } from './x402.mjs';
import { challengeFor, hostedVerify, statementOf, web3Statements } from './zk.mjs';

export const ORDER_TTL_MS = 10 * 60_000;
export const PROOF_REQUEST_TTL_MS = 30 * 60_000;
export const MAX_QTY = 3;

export const ccdexplorerTx = (hash) => `https://ccdexplorer.io/testnet/transaction/${hash}`;
export const ccdscanTx = (hash) => `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`;
export const txLinks = (hash) => ({ hash, ccdexplorer: ccdexplorerTx(hash), ccdscan: ccdscanTx(hash) });

const stamp = (ms) => new Date(ms).toISOString().replace(/[^0-9]/g, '').slice(0, 17);
const isAgentId = (v) => Number.isSafeInteger(Number(v)) && Number(v) > 0 && String(Number(v)) === String(v);

// Plain error a route turns into a 4xx answer.
export class ShopError extends Error {
  constructor(status, line, extra = {}) {
    super(line);
    Object.assign(this, { status, line, extra });
  }
}

export function createShop({
  key,
  policy = SHOPS[key],
  catalog,
  sponsor,
  secret = sponsor?.signingKey && createHash('sha256').update(`withheld-shop:${key}:${sponsor.signingKey}`).digest('hex'),
  store = fileStore(),
  read = readRegistry,
  verify = hostedVerify,
  lookup = ownerLookup(),
  consent = registryConsent({ read }),
  limits = registryLimits({ read }),
  spentToday = walletSpentToday(),
  basePath = `/shops/${key}`,
  now = Date.now,
}) {
  if (!policy) throw new TypeError(`unknown shop policy ${key}`);
  if (!sponsor?.address || !/^[0-9a-f]{64}$/.test(sponsor.signingKey ?? '')) throw new TypeError('the shop needs its sponsor account address and signing key');
  const tokens = signer(secret);
  const items = new Map(catalog.map((item) => [item.sku, { ...item, priceMicroCcd: microCcdOf(item.priceCcd) }]));
  const account = accountOf(sponsor.signingKey, sponsor.address);
  const ns = `shops/${key}`;
  const agentName = (agentId) => `Agent ${agentId}`;

  function price(lines) {
    if (!Array.isArray(lines) || lines.length === 0 || lines.length > 10) throw new ShopError(400, 'An order needs 1 to 10 lines of { sku, qty }.');
    const priced = lines.map(({ sku, qty = 1 }) => {
      const item = items.get(sku);
      if (!item) throw new ShopError(400, `The shop has no item ${sku}.`);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new ShopError(400, `Quantity must be 1 to ${MAX_QTY}.`);
      return { sku, name: item.name, qty, priceCcd: ccdText(item.priceMicroCcd), subtotalCcd: ccdText(item.priceMicroCcd * BigInt(qty)) };
    });
    const total = lines.reduce((sum, { sku, qty = 1 }) => sum + items.get(sku).priceMicroCcd * BigInt(qty), 0n);
    return { lines: priced, totalMicroCcd: total };
  }

  function proofRequest(agentId) {
    const issuedAt = new Date(now()).toISOString();
    const nonce = randomBytes(16).toString('hex');
    const build = (b) => policy.statement(b, issuedAt);
    const record = { shop: key, agentId: String(agentId), nonce, issuedAt, statement: statementOf(build) };
    return {
      ...record,
      asks: policy.fact,
      challenge: challengeFor(policy.id, agentId, nonce),
      credentialStatements: web3Statements(build),
      token: tokens.seal('proof', record),
    };
  }

  // The newest grant for this agent that is still in date, or null.
  async function grantFor(agentId) {
    const keys = await store.list(`${ns}/grants/${agentId}/`);
    for (const k of keys.reverse()) {
      const g = await store.get(k);
      if (g && now() - Date.parse(g.issuedAt) <= 30 * 24 * 3600_000) return g;
    }
    return null;
  }

  async function paywallFor(order, hooks = {}) {
    return orderPaywall({
      sponsor: account,
      route: `${basePath}/pay`,
      amountMicroCcd: order.amountMicroCcd,
      extra: { orderNonce: order.nonce, agentId: order.agentId, memo: memoHex(order.agentId, key, order.nonce) },
      description: `${policy.name}: order ${order.nonce.slice(0, 8)}`,
      beforeSettle: hooks.beforeSettle ?? (async () => ({ abort: true, reason: 'checkout only' })),
      gate: hooks.gate ?? (async () => { throw new Error('checkout only'); }),
      onSubmitted: hooks.onSubmitted,
    });
  }

  async function refuse(order, line, checks, extra = {}) {
    const at = new Date(now()).toISOString();
    const record = {
      id: `ref-${stamp(now())}-${randomBytes(3).toString('hex')}`, type: 'refusal', at, shop: key, shopName: policy.name,
      agentId: String(order.agentId), amountCcd: ccdText(order.amountMicroCcd), lines: order.lines, line, checks, ...extra,
    };
    await store.put(`${ns}/refusals/${order.agentId}/${stamp(now())}-${record.id}`, record).catch(() => {});
    return record;
  }

  return {
    key,
    policy,
    sponsor: sponsor.address,
    store,
    info: () => ({
      key, name: policy.name, asks: policy.fact, sponsor: sponsor.address, network: NETWORK, currency: 'CCD',
      proof: 'once per agent, kept by the shop and re-checked on every payment',
    }),
    catalog: () => [...items.values()].map(({ priceMicroCcd, ...item }) => ({ ...item, priceCcd: ccdText(priceMicroCcd) })),
    grantFor,

    // -> { status: 402, headers, body: { order, amountCcd, lines, proof: { needed, request? } } }
    async checkout({ agentId, items: lines }) {
      if (!isAgentId(agentId)) throw new ShopError(400, 'Send the agent’s registry id as agentId.');
      const { lines: priced, totalMicroCcd } = price(lines);
      const issuedAt = now();
      const order = {
        v: 1, shop: key, agentId: String(agentId), nonce: randomBytes(16).toString('hex'), lines: priced,
        amountMicroCcd: String(totalMicroCcd), issuedAt: new Date(issuedAt).toISOString(), expiresAt: new Date(issuedAt + ORDER_TTL_MS).toISOString(),
      };
      const unpaid = await (await paywallFor(order)).request();
      if (unpaid.type !== 'payment-error' || unpaid.response?.status !== 402) throw new Error('x402 did not ask for a payment');
      const grant = await grantFor(agentId);
      return {
        status: 402,
        headers: unpaid.response.headers,
        body: {
          ...(typeof unpaid.response.body === 'object' ? unpaid.response.body : {}),
          order: tokens.seal('order', order),
          shop: key,
          agentId: String(agentId),
          amountCcd: ccdText(totalMicroCcd),
          lines: priced,
          expiresAt: order.expiresAt,
          proof: grant ? { needed: false, asks: policy.fact, provedAt: grant.issuedAt } : { needed: true, asks: policy.fact, request: proofRequest(agentId) },
        },
      };
    },

    // The owner answers the proof request once. -> { ok, line, checks, grant? }
    async grant({ agentId, request, presentation }) {
      const asked = tokens.open('proof', request);
      if (!asked || asked.shop !== key || asked.agentId !== String(agentId)) throw new ShopError(400, 'The shop didn’t issue this proof request for this agent.');
      if (now() - Date.parse(asked.issuedAt) > PROOF_REQUEST_TTL_MS) throw new ShopError(400, 'The proof request expired. Ask the agent to check out again.');
      if (typeof presentation !== 'string' && typeof presentation !== 'object') throw new ShopError(400, 'Send the presentation.');
      const result = await checkGrant({ request: asked, policy, presentation }, { verify, read, holderOf: (c) => lookup.holderOf(c) });
      if (!result.ok) {
        await refuse({ agentId, amountMicroCcd: 0n, lines: [] }, result.line, result.checks, { stage: 'proof' });
        return result;
      }
      const grant = {
        agentId: String(agentId), shop: key, nonce: asked.nonce, issuedAt: asked.issuedAt, statement: asked.statement,
        presentation: typeof presentation === 'string' ? presentation : JSON.stringify(presentation),
        credId: result.credId, owner: result.owner, grantedAt: new Date(now()).toISOString(),
      };
      if (!(await store.put(`${ns}/grants/${agentId}/${stamp(Date.parse(asked.issuedAt))}-${asked.nonce}`, grant))) {
        throw new ShopError(409, 'This proof request was already answered.');
      }
      return { ...result, grant: { agentId: grant.agentId, shop: key, provedAt: grant.issuedAt, credId: grant.credId } };
    },

    // -> { status: 200, headers, body: receipt } or { status: 402 | 403 | 409, body: { line, checks? } }
    async pay({ order: token, paymentHeader, onEvent = () => {} }) {
      const order = tokens.open('order', token);
      if (!order || order.shop !== key) throw new ShopError(400, 'The shop didn’t issue this order.');
      if (now() > Date.parse(order.expiresAt)) throw new ShopError(402, 'The order expired. Check out again.');
      if (typeof paymentHeader !== 'string' || !paymentHeader) throw new ShopError(402, 'Send the x402 payment in the PAYMENT-SIGNATURE header.');
      const agent = agentName(order.agentId);
      let verdict;
      let submitted = null;
      const paywall = await paywallFor(order, {
        // The stock facilitator hook: the co-signer's verdict decides whether the shop's key signs.
        beforeSettle: async () => (verdict?.sign === true ? undefined : { abort: true, reason: verdict?.reason ?? 'The shop didn’t sign.' }),
        gate: async (tx) => {
          if (verdict?.sign !== true || tx.header.sender !== verdict.payer) throw new Error('the shop’s checks did not pass');
        },
        onSubmitted: ({ hash, sponsorSigHex }) => {
          submitted = { hash, sponsorSigHex };
          onEvent({ event: 'submitted', tx: txLinks(hash), sponsorPublicKey: account.publicKey, sponsorSigHex });
        },
      });
      const paid = await paywall.request(paymentHeader);
      if (paid.type !== 'payment-verified') {
        const why = String(paid.response?.body?.error ?? paid.response?.body?.invalidReason ?? 'invalid');
        const line = /insufficient_funds/.test(why)
          ? `${agent}’s wallet doesn’t hold enough CCD for this order. The ${policy.noun} didn’t sign.`
          : `The payment wasn’t valid for this order. The ${policy.noun} didn’t sign.`;
        const record = await refuse(order, line, [{ id: 'payment', ok: false, reason: `x402 refused it: ${why}` }], { stage: 'x402' });
        return { status: 402, body: record };
      }
      const payload = paid.paymentPayload?.payload ?? {};
      const payer = payload.signedTransaction?.header?.sender;
      const memoOk = payload.signedTransaction?.payload?.type === 'transferWithMemo' && payload.signedTransaction.payload.memo === memoJson(order.agentId, key, order.nonce);
      const paymentCheck = {
        id: 'payment', ok: memoOk,
        reason: memoOk ? 'valid x402 payment; its memo names this agent and this order' : 'the memo doesn’t name this agent and order',
      };
      // Single use: a write-once marker. A refused order is used up too; the agent checks out again.
      if (!(await store.put(`${ns}/orders/${order.nonce}`, { at: new Date(now()).toISOString(), payer }))) {
        throw new ShopError(409, 'This order was already paid or tried. Check out again.');
      }
      const grant = await grantFor(order.agentId);
      if (!grant) {
        const line = `${agent}’s owner hasn’t proved ‘${policy.fact}’ to this ${policy.noun}. The ${policy.noun} didn’t sign.`;
        return { status: 403, body: await refuse(order, line, [paymentCheck], { stage: 'grant' }) };
      }
      const oneShot = {
        consume: (nonce, p) => (nonce === order.nonce && p?.shop === key && p?.agentId === order.agentId
          ? { status: 'open', record: { shop: key, agentId: order.agentId, nonce, issuedAt: grant.issuedAt, statement: grant.statement } }
          : { status: 'unknown' }),
      };
      verdict = await checkPayment(
        { shop: key, agentId: order.agentId, payer, proof: grant.presentation, nonce: order.nonce, amountMicroCcd: order.amountMicroCcd, grant },
        { challenges: oneShot, verify, read, holderOf: (c) => lookup.holderOf(c), consent, limits, spentToday, now },
      );
      verdict.payer = payer;
      if (!memoOk) verdict.sign = false;
      const checks = [paymentCheck, ...verdict.checks];
      onEvent({ event: 'checked', checks, sign: verdict.sign });
      if (!verdict.sign) {
        const line = verdict.reason ?? `The payment wasn’t made for this order. The ${policy.noun} didn’t sign.`;
        return { status: 403, body: await refuse(order, line, checks, { stage: 'checks', payer }) };
      }
      const settled = await paywall.settle(paid);
      if (!settled.success) {
        const why = String(settled.errorReason ?? 'unknown');
        const line = submitted ? `The payment was sent but didn’t finalize as expected (${why}).` : `The payment didn’t go through (${why}).`;
        return { status: submitted ? 502 : 409, body: await refuse(order, line, checks, { stage: 'settle', payer }) };
      }
      const hash = settled.transaction;
      const { body: tx } = await proxy(`/v0/submissionStatus/${hash}`);
      const fine = tx?.outcome === 'success' && tx.sender === payer && tx.sponsor?.sponsor === sponsor.address && tx.cost === '0';
      const finalizedAt = await blockTime(payer, hash, tx?.blockHashes?.[0]);
      const receipt = {
        id: `rcpt-${stamp(now())}-${randomBytes(3).toString('hex')}`, type: 'receipt', at: new Date(now()).toISOString(),
        shop: key, shopName: policy.name, agentId: order.agentId, agentName: agent, payer, lines: order.lines,
        amountCcd: ccdText(order.amountMicroCcd), currency: 'CCD', slipLine: policy.slipLine,
        tx: { ...txLinks(hash), sponsor: tx?.sponsor?.sponsor ?? null, sponsorFeeCcd: tx?.sponsor?.cost != null ? ccdText(tx.sponsor.cost) : null, senderFeeCcd: tx?.cost != null ? ccdText(tx.cost) : null },
        sponsoredByShop: fine, finalizedAt, checks, sponsorSigHex: submitted?.sponsorSigHex ?? null,
      };
      await store.put(`${ns}/receipts/${receipt.id}`, receipt);
      await store.put(`${ns}/receipts-by-agent/${order.agentId}/${stamp(now())}-${receipt.id}`, { id: receipt.id }).catch(() => {});
      return { status: 200, headers: settled.headers ?? {}, body: receipt };
    },

    receipt: (id) => (/^rcpt-[0-9a-z-]+$/.test(id) ? store.get(`${ns}/receipts/${id}`) : null),

    // A shop's own records for one agent: receipts and refusals, newest first.
    async recordsFor(agentId) {
      const [refusals, receipts] = await Promise.all([store.list(`${ns}/refusals/${agentId}/`), store.list(`${ns}/receipts-by-agent/${agentId}/`)]);
      const out = await Promise.all([
        ...refusals.map((k) => store.get(k)),
        ...receipts.map(async (k) => store.get(`${ns}/receipts/${(await store.get(k))?.id}`)),
      ]);
      return out.filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
    },
  };
}

// The slot time of the finalized block that holds a payment, from the wallet proxy's list of the payer's transactions.
async function blockTime(payer, hash, blockHash, { tries = 5 } = {}) {
  for (let i = 0; i < tries; i += 1) {
    if (i) await new Promise((r) => setTimeout(r, 1500));
    const { status, body } = await proxy(`/v1/accTransactions/${payer}?order=descending&limit=20`).catch(() => ({}));
    const entry = status === 200 ? body?.transactions?.find((t) => t.transactionHash === hash) : undefined;
    if (entry) return entry.blockHash === blockHash && typeof entry.blockTime === 'number' ? new Date(Math.round(entry.blockTime * 1000)).toISOString() : null;
  }
  return null;
}

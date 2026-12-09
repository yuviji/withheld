// One shop: a catalog, an x402 checkout on Concordium testnet and a sponsor key that co-signs an agent's payment when
// every check passes (cosign.mjs), and not otherwise. The owner proves the shop's fact once per agent (grant.mjs); the
// shop seals that proof into a grant token the agent carries, and on every payment it opens the token, checks the
// proof at Concordium's verifier again, and checks the Agent Registry, the owner's consent and the spending limit live.
// The shop keeps no state: orders and grants are HMAC-sealed tokens, receipts are read back from the chain, and the
// chain's nonce rule stops a signed payment from settling twice.
import { createHash, randomBytes } from 'node:crypto';
import { accountKey } from './account-key.mjs';
import { verifyAudit } from './audit.mjs';
import { checkPayment, GRANT_TTL_MS } from './cosign.mjs';
import { checkGrant } from './grant.mjs';
import { ownerLookup, WALLET_PROXY } from './owner-lookup.mjs';
import { SHOPS } from './policies.mjs';
import { assertTokenPayout, paymentFor, tokenRow, tokenTransferAllowed } from './plt.mjs';
import { ccdText, microCcdOf, registryConsent, registryLimits, walletSpentToday } from './readers.mjs';
import { readRegistry, registryReader } from './registry.mjs';
import { signer } from './tokens.mjs';
import { accountOf, memoHex, memoText, NETWORK, orderPaywall, paymentMemoOk, proxy } from './x402.mjs';
import { challengeFor, hostedVerify, statementOf, web3Statements } from './zk.mjs';

export const ORDER_TTL_MS = 10 * 60_000;
export const PROOF_REQUEST_TTL_MS = 30 * 60_000;
export const MAX_QTY = 3;
export const SPONSOR_FLOOR_CCD = '50';

export const ccdexplorerTx = (hash) => `https://ccdexplorer.io/testnet/transaction/${hash}`;
export const ccdscanTx = (hash) => `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`;
export const txLinks = (hash) => ({ hash, ccdexplorer: ccdexplorerTx(hash), ccdscan: ccdscanTx(hash) });

const HEX64 = /^[0-9a-f]{64}$/;
const AUDIT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/;
const hashOf = (value) => {
  const raw = typeof value === 'string' ? value : value?.hash;
  if (typeof raw !== 'string' || !HEX64.test(raw.toLowerCase())) return null;
  return raw.toLowerCase();
};
// The two anchor hashes, and nothing else: a receipt rebuilds explorer links from these, so a stored URL cannot ride along.
export function auditHashes(audit) {
  const request = hashOf(audit?.request);
  const record = hashOf(audit?.record);
  if (!request || !record) return null;
  const id = typeof audit.id === 'string' && AUDIT_ID.test(audit.id) ? audit.id : null;
  return { ...(id ? { id } : {}), request, record };
}
export function auditLinks(audit) {
  const hashes = auditHashes(audit);
  if (!hashes) return null;
  return { ...(hashes.id ? { id: hashes.id } : {}), request: txLinks(hashes.request), record: txLinks(hashes.record) };
}

const stamp = (ms) => new Date(ms).toISOString().replace(/[^0-9]/g, '').slice(0, 17);
const isAgentId = (v) => Number.isSafeInteger(Number(v)) && Number(v) > 0 && String(Number(v)) === String(v);

// Plain error a route turns into a 4xx answer.
export class ShopError extends Error {
  constructor(status, line, extra = {}) {
    super(line);
    Object.assign(this, { status, line, extra });
  }
}

// The sponsor's spendable balance in micro-CCD, from the wallet proxy. Throws when it can't be read.
export async function sponsorBalanceOf(address, { walletProxy = WALLET_PROXY } = {}) {
  const res = await fetch(`${walletProxy}/v2/accBalance/${address}`, { signal: AbortSignal.timeout(10_000) });
  if (res.status !== 200) throw new Error(`wallet proxy ${res.status}`);
  const amount = (await res.json())?.finalizedBalance?.accountAtDisposal;
  if (typeof amount !== 'string') throw new Error('no finalized balance');
  return BigInt(amount);
}

export function createShop({
  key,
  policy = SHOPS[key],
  catalog,
  token,
  tokenPayTo = null,
  sponsor,
  secret = sponsor?.signingKey && createHash('sha256').update(`withheld-shop:${key}:${sponsor.signingKey}`).digest('hex'),
  network = 'testnet', // which Agent Registry the checks read: 'testnet' or 'mainnet' (read-only either way)
  read = network === 'testnet' ? readRegistry : registryReader({ network }),
  verify = hostedVerify,
  lookup = ownerLookup(),
  accountKeyOf = accountKey, // an account's public key from its on-chain credential, for the receipt's hands
  consent = registryConsent({ read }),
  limits = registryLimits({ read }),
  spentToday = walletSpentToday(),
  sponsorFloorCcd = SPONSOR_FLOOR_CCD,
  sponsorBalance = sponsorBalanceOf,
  onRecord = () => {}, // ({ type: 'receipt' | 'refusal', ... }): the host's own log, if it keeps one
  auditVerify = network === 'testnet' ? verifyAudit : async () => null,
  basePath = `/shops/${key}`,
  meta = {}, // what the host adds to the shop's public info (the directory's art, for one)
  now = Date.now,
}) {
  const payment = paymentFor(token);
  const tokenPay = tokenPayTo == null || tokenPayTo === '' ? null : assertTokenPayout(tokenPayTo);
  if (payment.kind === 'token' && !tokenPay) throw new TypeError('a token shop needs its own token payout account');
  const offers = payment.kind === 'token' ? [payment] : tokenPay ? [payment, paymentFor('EUDemo')] : [payment];
  const payToFor = (asset) => (asset === 'CCD' ? sponsor.address : tokenPay);
  const paymentOf = (asset) => {
    const found = offers.find((p) => p.asset === asset);
    if (!found) throw new ShopError(400, `This shop doesn’t take ${asset}. The shop didn’t sign.`);
    return found;
  };
  if (!policy) throw new TypeError(`unknown shop policy ${key}`);
  if (!['testnet', 'mainnet'].includes(network)) throw new TypeError('network must be "testnet" or "mainnet"');
  if (!sponsor?.address || !/^[0-9a-f]{64}$/.test(sponsor.signingKey ?? '')) throw new TypeError('the shop needs its sponsor account address and signing key');
  const tokens = signer(secret);
  const items = new Map(catalog.map((item) => [item.sku, { ...item, priceMicroCcd: microCcdOf(item.priceCcd) }]));
  const account = accountOf(sponsor.signingKey, sponsor.address);
  const floor = microCcdOf(sponsorFloorCcd);
  const agentName = (agentId) => `Agent ${agentId}`;
  const noun = policy.noun;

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

  // The grant inside a token this shop sealed for this agent, still in date; else null.
  function grantOf(agentId, token) {
    const g = token ? tokens.open('grant', token) : null;
    if (!g || g.shop !== key || g.agentId !== String(agentId)) return null;
    return now() - Date.parse(g.issuedAt) <= GRANT_TTL_MS ? g : null;
  }

  async function paywallFor(order, hooks = {}) {
    const chosen = paymentOf(order.asset ?? payment.asset);
    return orderPaywall({
      sponsor: account,
      route: `${basePath}/pay`,
      amountMicroCcd: order.amountMicroCcd,
      asset: chosen.asset,
      payTo: payToFor(chosen.asset),
      extra: { orderNonce: order.nonce, agentId: order.agentId, memo: memoHex(order.agentId, key, order.nonce) },
      description: `${policy.name}: order ${order.nonce.slice(0, 8)}`,
      beforeSettle: hooks.beforeSettle ?? (async () => ({ abort: true, reason: 'checkout only' })),
      gate: hooks.gate ?? (async () => { throw new Error('checkout only'); }),
      onSubmitted: hooks.onSubmitted,
    });
  }

  // Which source answered the owner lookup (the gRPC node or the wallet proxy), on the owner check's reason.
  const withSource = (checks) => {
    const owner = checks.find((c) => c.id === 'owner');
    if (owner && owner.ok !== null && lookup.lastSource) owner.reason += `; read from ${lookup.lastSource}`;
  };

  function refusal(order, line, checks, extra = {}) {
    const record = {
      id: `ref-${stamp(now())}-${randomBytes(3).toString('hex')}`, type: 'refusal', at: new Date(now()).toISOString(), shop: key, shopName: policy.name,
      agentId: String(order.agentId), amountCcd: order.amountMicroCcd ? ccdText(order.amountMicroCcd) : null, lines: order.lines ?? [], line, checks, ...extra,
    };
    try {
      onRecord(record);
    } catch { /* the host's log never changes the answer */ }
    return record;
  }

  return {
    key,
    policy,
    sponsor: sponsor.address,
    sponsorPublicKey: account.publicKey,
    info: () => ({
      key, name: policy.name, asks: policy.fact, group: policy.group, short: policy.short, ...meta, sponsor: sponsor.address, sponsorPublicKey: account.publicKey, network: NETWORK, currency: payment.unit,
      accepts: offers.map((p) => p.unit), ...(tokenPay ? { tokenPayTo: tokenPay } : {}),
      proof: 'once per agent; the agent carries the grant and the shop checks the proof again on every payment',
    }),
    catalog: () => [...items.values()].map(({ priceMicroCcd, ...item }) => ({ ...item, priceCcd: ccdText(priceMicroCcd) })),
    grantOf,

    // -> { status: 402, headers, body: { order, amountCcd, lines, proof: { needed, request? } } }
    async checkout({ agentId, items: lines, grant, pay }) {
      if (!isAgentId(agentId)) throw new ShopError(400, 'Send the agent’s registry id as agentId.');
      const chosen = pay == null || pay === '' ? offers[0] : paymentOf(pay);
      const { lines: priced, totalMicroCcd } = price(lines);
      const issuedAt = now();
      const order = {
        v: 1, shop: key, agentId: String(agentId), nonce: randomBytes(16).toString('hex'), lines: priced, asset: chosen.asset,
        amountMicroCcd: String(totalMicroCcd), issuedAt: new Date(issuedAt).toISOString(), expiresAt: new Date(issuedAt + ORDER_TTL_MS).toISOString(),
      };
      const unpaid = await (await paywallFor(order)).request();
      if (unpaid.type !== 'payment-error' || unpaid.response?.status !== 402) throw new Error('x402 did not ask for a payment');
      const kept = grantOf(agentId, grant);
      return {
        status: 402,
        headers: unpaid.response.headers,
        body: {
          ...(typeof unpaid.response.body === 'object' ? unpaid.response.body : {}),
          order: tokens.seal('order', order),
          shop: key,
          agentId: String(agentId),
          amountCcd: ccdText(totalMicroCcd),
          ...(chosen.kind === 'token' ? { currency: chosen.unit } : {}),
          lines: priced,
          expiresAt: order.expiresAt,
          proof: kept ? { needed: false, asks: policy.fact, provedAt: kept.issuedAt } : { needed: true, asks: policy.fact, request: proofRequest(agentId) },
        },
      };
    },

    // The owner answers the proof request once. -> { ok, line, checks, grant?: { token, agentId, shop, provedAt, credId, audit? } }
    // A V1 audit is recorded only after the v0 checks pass. A missing or refused anchor leaves the grant as it is.
    async grant({ agentId, request, presentation, audit }) {
      const asked = tokens.open('proof', request);
      if (!asked || asked.shop !== key || asked.agentId !== String(agentId)) throw new ShopError(400, 'The shop didn’t issue this proof request for this agent.');
      if (now() - Date.parse(asked.issuedAt) > PROOF_REQUEST_TTL_MS) throw new ShopError(400, 'The proof request expired. Ask the agent to check out again.');
      if (typeof presentation !== 'string' && (typeof presentation !== 'object' || presentation === null)) throw new ShopError(400, 'Send the presentation.');
      const result = await checkGrant({ request: asked, policy, presentation }, { verify, read, holderOf: (c) => lookup.holderOf(c) });
      withSource(result.checks);
      if (!result.ok) {
        refusal({ agentId }, result.line, result.checks, { stage: 'proof' });
        return result;
      }
      const kept = audit
        ? auditHashes(await auditVerify({
          verificationRequest: audit.verificationRequest, presentation: audit.presentation, statement: asked.statement, auditRecordId: audit.auditRecordId,
        }).catch(() => null))
        : null;
      const sealed = {
        agentId: String(agentId), shop: key, nonce: asked.nonce, issuedAt: asked.issuedAt, statement: asked.statement,
        presentation: typeof presentation === 'string' ? presentation : JSON.stringify(presentation), credId: result.credId,
        ...(kept ? { audit: kept } : {}),
      };
      return {
        ...result,
        grant: {
          token: tokens.seal('grant', sealed), agentId: sealed.agentId, shop: key, provedAt: sealed.issuedAt, credId: sealed.credId,
          ...(kept ? { audit: kept } : {}),
        },
      };
    },

    // -> { status: 200, headers, body: receipt } or { status: 402 | 403 | 409 | 502 | 503, body: { line, checks } }
    async pay({ order: token, paymentHeader, grant: grantToken, onEvent = () => {} }) {
      const order = tokens.open('order', token);
      if (!order || order.shop !== key) throw new ShopError(400, 'The shop didn’t issue this order.');
      if (now() > Date.parse(order.expiresAt)) throw new ShopError(402, 'The order expired. Check out again.');
      const paying = paymentOf(order.asset ?? payment.asset);
      if (typeof paymentHeader !== 'string' || !paymentHeader) throw new ShopError(402, 'Send the x402 payment in the PAYMENT-SIGNATURE header.');
      const agent = agentName(order.agentId);
      // The sponsor floor first: under it nothing is checked or signed. A balance that can't be read refuses too.
      const balance = await sponsorBalance(sponsor.address).catch(() => null);
      if (balance === null || balance < floor) {
        const line = balance === null ? `The ${noun} couldn’t read its own balance. The ${noun} didn’t sign.` : `The ${noun}’s test CCD is running low. The ${noun} didn’t sign.`;
        return { status: 503, body: { line, checks: [{ id: 'sponsor', ok: balance === null ? null : false, reason: balance === null ? 'balance unreadable' : `sponsor holds ${ccdText(balance)} CCD, under the ${ccdText(floor)} CCD floor` }] } };
      }
      let verdict;
      let submitted = null;
      const paywall = await paywallFor(order, {
        // The stock facilitator hook: the co-signer's verdict decides whether the shop's key signs.
        beforeSettle: async () => (verdict?.sign === true ? undefined : { abort: true, reason: verdict?.reason ?? `The ${noun} didn’t sign.` }),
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
        // Nothing reaches the checks without a payment the agent's wallet really signed, so nothing is logged either.
        const why = String(paid.response?.body?.error ?? paid.response?.body?.invalidReason ?? 'invalid');
        const short = paying.kind === 'token'
          ? /insufficient_funds|insufficient_token_funds|missing_token_balance/.test(why)
          : /insufficient_funds/.test(why);
        const held = paying.kind === 'token' ? paying.unit : 'CCD';
        const line = short
          ? `${agent}’s wallet doesn’t hold enough ${held} for this order. The ${noun} didn’t sign.`
          : `The payment wasn’t valid for this order. The ${noun} didn’t sign.`;
        return { status: 402, body: { line, checks: [{ id: 'payment', ok: false, reason: `x402 refused it: ${why}` }] } };
      }
      const payload = paid.paymentPayload?.payload ?? {};
      const payer = payload.signedTransaction?.header?.sender;
      const memoOk = paymentMemoOk(payload.signedTransaction?.payload, { asset: paying.asset, agentId: order.agentId, shopKey: key, nonce: order.nonce });
      const paymentCheck = {
        id: 'payment', ok: memoOk,
        reason: memoOk ? 'valid x402 payment; its memo names this agent and this order' : 'the memo doesn’t name this agent and order',
      };
      const grant = grantOf(order.agentId, grantToken);
      if (!grant) {
        const line = `${agent}’s owner hasn’t proved ‘${policy.fact}’ to this ${noun}. The ${noun} didn’t sign.`;
        return { status: 403, body: refusal(order, line, [paymentCheck], { stage: 'grant' }) };
      }
      const oneShot = {
        consume: (nonce, p) => (nonce === order.nonce && p?.shop === key && p?.agentId === order.agentId
          ? { status: 'open', record: { shop: key, agentId: order.agentId, nonce, issuedAt: grant.issuedAt, statement: grant.statement } }
          : { status: 'unknown' }),
      };
      const spend = paying.kind === 'token' ? (args) => spentToday({ ...args, asset: paying.asset }) : spentToday;
      verdict = await checkPayment(
        { shop: key, agentId: order.agentId, payer, proof: grant.presentation, nonce: order.nonce, amountMicroCcd: order.amountMicroCcd, grant },
        { challenges: oneShot, verify, read, holderOf: (c) => lookup.holderOf(c), consent, limits, spentToday: spend, now, ...(paying.kind === 'token' ? { unit: paying.unit } : {}) },
      );
      verdict.payer = payer;
      withSource(verdict.checks);
      if (!memoOk) verdict.sign = false;
      const tokenCheck = paying.kind === 'token' ? await tokenRuleCheck(payer, payToFor(paying.asset), paying, agent, noun) : null;
      if (tokenCheck && tokenCheck.ok !== true) verdict.sign = false;
      const checks = tokenCheck ? [paymentCheck, tokenCheck, ...verdict.checks] : [paymentCheck, ...verdict.checks];
      const anchorHash = auditHashes(grant.audit)?.record;
      if (anchorHash) {
        const proofAt = checks.findIndex((c) => c.id === 'proof');
        const row = { id: 'anchor', ok: true, reason: anchorHash };
        if (proofAt >= 0) checks.splice(proofAt + 1, 0, row);
        else checks.push(row);
      }
      onEvent({ event: 'checked', checks, sign: verdict.sign });
      if (!verdict.sign) {
        const line = verdict.reason ?? (memoOk ? tokenCheck?.says : undefined) ?? `The payment wasn’t made for this order. The ${noun} didn’t sign.`;
        return { status: 403, body: refusal(order, line, checks, { stage: 'checks', payer }) };
      }
      const settled = await paywall.settle(paid);
      if (!settled.success) {
        const line = submitted
          ? `The payment was sent but didn’t finalize as expected. Check its transaction before trying again.`
          : `The payment didn’t go through. The ${noun} didn’t sign. Try again in a minute.`;
        return { status: submitted ? 502 : 409, body: refusal(order, line, checks, { stage: 'settle', payer, ...(submitted ? { tx: txLinks(submitted.hash) } : {}) }) };
      }
      // The wallet proxy lists a payment's memo a few seconds after it finalizes: read again before giving up.
      let receipt = null;
      for (let tries = 0; tries < 8 && !receipt; tries += 1) {
        if (tries) await new Promise((resolve) => { setTimeout(resolve, 2500); });
        receipt = await receiptOf(settled.transaction, { shopKey: key, policy, sponsor: sponsor.address, sponsorPublicKey: account.publicKey, lines: order.lines, accountKeyOf, payment: paying, payTo: payToFor(paying.asset) }).catch(() => null);
      }
      if (!receipt) {
        return { status: 502, body: refusal(order, 'The payment was sent but its receipt could not be read yet. Check its transaction before trying again.', checks, { stage: 'settle', payer, tx: txLinks(settled.transaction) }) };
      }
      // The signatures of this very payment: the agent's (its key confirmed on chain for the paying account) and the shop's.
      const audit = auditLinks(grant.audit);
      Object.assign(receipt, {
        checks, agentPublicKey: payload.senderPublicKey ?? null, paymentSigHex: payload.signedTransaction?.signatures?.sender?.[0]?.[0] ?? null,
        sponsorSigHex: submitted?.sponsorSigHex ?? null, signaturesRecovered: true,
        ...(audit ? { audit } : {}),
      });
      try {
        onRecord(receipt);
      } catch { /* the host's log never changes the answer */ }
      return { status: 200, headers: settled.headers ?? {}, body: receipt };
    },

    // A receipt read back from the chain: a finalized, sponsored transfer to this shop whose memo names an agent.
    receipt: async (hash) => {
      if (!/^[0-9a-f]{64}$/.test(hash ?? '')) return null;
      for (const offer of offers) {
        const found = await receiptOf(hash, { shopKey: key, policy, sponsor: sponsor.address, sponsorPublicKey: account.publicKey, accountKeyOf, payment: offer, payTo: payToFor(offer.asset) }).catch(() => null);
        if (found) return found;
      }
      return null;
    },
  };
}

const MEMO = /^agent (\d+) ([a-z][a-z-]*) ([0-9a-f]{32})$/;
function memoOf(hex) {
  try {
    let b = Buffer.from(hex, 'hex');
    if (b.length >= 2 && b[0] === 0xd8 && b[1] === 0x18) b = b.subarray(2);
    const text = b.subarray(b[0] === 0x78 ? 2 : 1).toString('utf8');
    return MEMO.exec(text);
  } catch {
    return null;
  }
}

const tokenRefused = (unit) => `${unit} refused the transfer. Nothing was paid.`;
const TOKEN_SAYS = {
  'token is paused': tokenRefused,
  'payer is not on the token allow list': tokenRefused,
  'shop is not on the token allow list': tokenRefused,
  'payer is on the token deny list': tokenRefused,
  'shop is on the token deny list': tokenRefused,
  'token decimals do not match the shop': (unit, noun) => `${unit} changed scale. The ${noun} didn\u2019t sign.`,
  'token state unreadable': (unit, noun) => `The ${noun} couldn\u2019t read ${unit}. The ${noun} didn\u2019t sign.`,
};

async function tokenRuleCheck(payer, payTo, payment, agent, noun) {
  const say = (reason) => ({ id: 'token', ok: false, reason, says: (TOKEN_SAYS[reason] ?? TOKEN_SAYS['token state unreadable'])(payment.unit, noun, agent) });
  if (typeof payer !== 'string' || typeof payTo !== 'string') return say('token state unreadable');
  try {
    const [info, payerBal, payToBal] = await Promise.all([
      proxy(`/v0/plt/tokenInfo/${encodeURIComponent(payment.asset)}`),
      proxy(`/v2/accBalance/${payer}`),
      proxy(`/v2/accBalance/${payTo}`),
    ]);
    if (info.status !== 200 || payerBal.status !== 200 || payToBal.status !== 200) return say('token state unreadable');
    const decision = tokenTransferAllowed({
      info: info.body, payerRow: tokenRow(payerBal.body, payment.asset), payToRow: tokenRow(payToBal.body, payment.asset),
      decimals: payment.decimals, tokenId: payment.asset,
    });
    if (decision.ok !== true) return say(decision.reason);
    return { id: 'token', ok: true, reason: decision.reason };
  } catch {
    return say('token state unreadable');
  }
}

// -> receipt or null when the transaction isn't a finalized payment to this shop. Read back over HTTPS, the receipt has
// both signers' public keys (the payer's from its on-chain credential) but not the two signatures: the wallet proxy and CCDScan don't expose them (the pay response
// carries them; `signaturesRecovered` says which kind this is).
async function receiptOf(hash, { shopKey, policy, sponsor, sponsorPublicKey = null, lines = null, accountKeyOf = async () => null, payment = paymentFor(), payTo = null }) {
  const { body: tx } = await proxy(`/v0/submissionStatus/${hash}`);
  if (tx?.status !== 'finalized' || tx.outcome !== 'success') return null;
  // A token transfer's recipient is the token payout. The CCD sponsor still pays the fee, and is not that recipient.
  if (payment.kind === 'token') {
    if (!payTo || tx.to !== payTo) return null;
    return tokenReceipt(hash, tx, { shopKey, policy, sponsor, sponsorPublicKey, lines, accountKeyOf, payment });
  }
  if (tx.to !== sponsor) return null;
  const payer = tx.sender;
  const listed = await proxy(`/v1/accTransactions/${payer}?order=descending&limit=50`).catch(() => ({}));
  const entry = listed.status === 200 ? listed.body?.transactions?.find((t) => t.transactionHash === hash) : undefined;
  const memo = memoOf(entry?.details?.memo ?? '');
  if (!memo || memo[2] !== shopKey) return null;
  const finalizedAt = entry && entry.blockHash === tx.blockHashes?.[0] && typeof entry.blockTime === 'number' ? new Date(Math.round(entry.blockTime * 1000)).toISOString() : null;
  return {
    id: hash, type: 'receipt', shop: shopKey, shopName: policy.name, agentId: memo[1], agentName: `Agent ${memo[1]}`, payer,
    lines, amountCcd: ccdText(tx.amount), currency: 'CCD', slipLine: policy.slipLine, memo: memoText(memo[1], shopKey, memo[3]),
    tx: { ...txLinks(hash), sponsor: tx.sponsor?.sponsor ?? null, sponsorFeeCcd: tx.sponsor?.cost != null ? ccdText(tx.sponsor.cost) : null, senderFeeCcd: ccdText(tx.cost ?? '0') },
    sponsoredByShop: tx.sponsor?.sponsor === sponsor && tx.cost === '0', finalizedAt,
    sponsorPublicKey, agentPublicKey: await accountKeyOf(payer).catch(() => null), paymentSigHex: null, sponsorSigHex: null, signaturesRecovered: false,
  };
}

async function tokenReceipt(hash, tx, { shopKey, policy, sponsor, sponsorPublicKey, lines, accountKeyOf, payment }) {
  if (tx.tokenId !== payment.asset) return null;
  const value = tx.tokenAmount?.value;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const payer = tx.sender;
  const listed = await proxy(`/v3/accTransactions/${payer}?order=descending&limit=50`).catch(() => ({}));
  const entry = listed.status === 200 ? listed.body?.transactions?.find((t) => t.transactionHash === hash) : undefined;
  if (entry && (entry.details?.type !== 'tokenUpdate' || entry.details?.tokenId !== payment.asset)) return null;
  const memo = memoOf(typeof tx.memo === 'string' ? tx.memo : '') ?? memoOf(typeof entry?.details?.memo === 'string' ? entry.details.memo : '');
  if (!memo || memo[2] !== shopKey) return null;
  const finalizedAt = entry && entry.blockHash === tx.blockHashes?.[0] && typeof entry.blockTime === 'number' ? new Date(Math.round(entry.blockTime * 1000)).toISOString() : null;
  return {
    id: hash, type: 'receipt', shop: shopKey, shopName: policy.name, agentId: memo[1], agentName: `Agent ${memo[1]}`, payer,
    lines, amountCcd: ccdText(value), currency: payment.unit, slipLine: policy.slipLine, memo: memoText(memo[1], shopKey, memo[3]),
    tx: { ...txLinks(hash), sponsor: tx.sponsor?.sponsor ?? null, sponsorFeeCcd: tx.sponsor?.cost != null ? ccdText(tx.sponsor.cost) : null, senderFeeCcd: ccdText(tx.cost ?? '0') },
    sponsoredByShop: tx.sponsor?.sponsor === sponsor && tx.cost === '0', finalizedAt,
    sponsorPublicKey, agentPublicKey: await accountKeyOf(payer).catch(() => null), paymentSigHex: null, sponsorSigHex: null, signaturesRecovered: false,
  };
}

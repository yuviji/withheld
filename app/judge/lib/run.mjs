// One judge run at the Demo wine shop, start to finish inside one function call, so the shop's single-use challenge
// store lives exactly as long as the payment it guards. Every step calls Concordium testnet for real.
// emit(event) receives the NDJSON events of CONTRACT.md; the returned RunResult is also emitted as `done`.
import { randomBytes } from 'node:crypto';
import { checkPayment, challengeStore, SHOPS } from '../../cosigner/cosigner.mjs';
import { proxy, proxyOk } from '../../spike/lib.mjs';
import { blockTimeOf } from './block-time.mjs';
import { AGENTS, SHOP, txLinks } from './config.mjs';
import { registryConsent } from './consent.mjs';
import { ownerLookup } from './holder.mjs';
import { accountOf, agentSigns, memoMatches, shopPaywall, x402Refusal } from './pay.mjs';
import { proveFor } from './proof.mjs';

const shop = SHOPS[SHOP.id];

export function checkLabels(agentName) {
  return {
    payment: 'x402 payment signed for this order',
    challenge: 'One-time challenge from this shop',
    proof: 'Proof checked at Concordium’s verifier',
    binding: 'Proof made for this payment',
    status: 'Agent Registry: Active',
    payer: `Paid from ${agentName}’s registered wallet`,
    owner: `Proof from ${agentName}’s registered owner`,
    consent: `Owner still lends ‘${shop.fact}’ to this shop`,
  };
}
// The verifier's refusal in plain words for the page; its own message stays in `detail`. A 400 means the proof
// doesn't establish the shop's statement, whatever the cause, so the plain line says only that.
export function plainReason({ id, reason }) {
  if (id === 'proof' && typeof reason === 'string' && reason.startsWith('verifier 400:')) {
    return { reason: `Concordium’s verifier rejected the proof: it doesn’t show ‘${shop.fact}’.`, detail: reason };
  }
  return { reason };
}
export const labelled = (checks, agentName) => {
  const labels = checkLabels(agentName);
  return checks.map(({ id, ok, ...rest }) => ({ id, label: labels[id] ?? id, ok, ...plainReason({ id, reason: rest.reason }) }));
};

export function baseResult(agent, at = new Date().toISOString()) {
  return {
    id: `run-${at.replace(/[^0-9]/g, '').slice(0, 14)}-${randomBytes(3).toString('hex')}`,
    recorded: false, at, shop: SHOP.id, owner: agent.key,
    agentId: agent.agentId, agentName: agent.name, badge: agent.badge,
    outcome: 'error', slipLine: null, reason: null, checks: [], stubs: [],
    amount: SHOP.amount, currency: SHOP.currency,
    agentPublicKey: null, paymentSigHex: null, shopPublicKey: null, shopSigHex: null,
    tx: null, finalizedAt: null,
  };
}

const microCcdOf = async (address) => BigInt((await proxyOk(`/v2/accBalance/${address}`)).finalizedBalance.accountAmount);
const busyText = 'Another run is using this agent’s wallet right now. Try again in a minute.';

// deps, to swap a reader: { verify (hosted verifier), read (registry MCP), lookup (owner lookup), consent }
export async function wineRun(ownerKey, { keys, emit = () => {}, deps = {} }) {
  const agent = AGENTS[ownerKey];
  if (!agent) throw new TypeError(`unknown owner ${ownerKey}`);
  const result = baseResult(agent);
  const finish = (fields) => {
    Object.assign(result, fields);
    emit({ event: 'done', result });
    return result;
  };
  const fail = (message) => {
    emit({ event: 'error', message });
    return finish({ outcome: 'error', reason: message });
  };
  const lookup = deps.lookup ?? ownerLookup();
  try {
    const store = challengeStore();
    const challenge = store.issue(SHOP.id, agent.agentId);
    emit({ event: 'asked', statement: SHOP.asks, challenge: challenge.hex });

    let proof = null;
    try {
      proof = await proveFor(keys.proofs[ownerKey], challenge, (b) => shop.statement(b, challenge.issuedAt));
      emit({ event: 'proved', ok: true, reason: 'Made on our server with a test key for a fictional owner.' });
    } catch {
      emit({ event: 'proved', ok: false, reason: 'The owner’s proof couldn’t be made.' });
    }

    const shopAccount = accountOf(keys.shopKeys[SHOP.id], SHOP.sponsor);
    const wallet = accountOf(keys.agentKeys[agent.agentId], agent.wallet);
    let verdict;
    let submitted = null;
    const paywall = await shopPaywall({
      shop: shopAccount,
      amountMicroCcd: SHOP.amountMicroCcd,
      nonce: challenge.nonce,
      // The shop's key signs only after every check passed, and only the payment those checks were about.
      gate: async (tx) => {
        if (verdict?.sign !== true || tx.header.sender !== agent.wallet) throw new Error('the shop’s checks did not pass');
      },
      onSubmitted: ({ hash, shopSigHex }) => {
        submitted = { hash, shopSigHex };
        emit({ event: 'submitted', tx: txLinks(hash), shopPublicKey: shopAccount.publicKey, shopSigHex });
      },
    });

    const unpaid = await paywall.request();
    if (unpaid.type !== 'payment-error' || unpaid.response?.status !== 402) return fail('The shop didn’t ask for a payment.');
    const signed = await agentSigns({ wallet, agentId: agent.agentId, unpaid, maxMicroCcd: SHOP.amountMicroCcd });
    Object.assign(result, { agentPublicKey: wallet.publicKey, paymentSigHex: signed.paymentSigHex });
    emit({ event: 'signed', agentPublicKey: wallet.publicKey, paymentSigHex: signed.paymentSigHex });

    const paid = await paywall.request(signed.header);
    const x402ok = paid.type === 'payment-verified';
    const memoOk = memoMatches(signed.payload, agent.agentId, challenge.nonce);
    const payment = {
      id: 'payment',
      ok: x402ok && memoOk,
      reason: !x402ok ? `x402 refused it: ${x402Refusal(paid)}` : memoOk ? 'valid x402 payment, memo names this agent and this challenge' : 'memo doesn’t name this agent and challenge',
    };

    verdict = await checkPayment(
      { shop: SHOP.id, agentId: agent.agentId, payer: signed.payer, proof: proof ?? '', nonce: challenge.nonce },
      {
        challenges: store,
        holderOf: (credId) => lookup.holderOf(credId),
        consent: deps.consent ?? registryConsent(deps.read),
        // Without a proof there is nothing to send to the verifier; the proof check is set to "no proof" below.
        ...(proof === null ? { verify: async () => { throw new Error('no proof'); } } : deps.verify && { verify: deps.verify }),
        ...(deps.read && { read: deps.read }),
      },
    );
    if (proof === null) {
      // Nothing reached the verifier worth reporting as its answer: say that no proof was made.
      const c = verdict.checks.find((x) => x.id === 'proof');
      Object.assign(c, { ok: false, reason: 'no proof: the owner’s side couldn’t make one' });
      verdict.sign = false;
      verdict.reason = shop.cantProve(agent.name);
    }
    const owner = verdict.checks.find((x) => x.id === 'owner');
    if (owner?.ok !== null && lookup.lastSource) owner.reason += `; read from ${lookup.lastSource}`;
    if (!payment.ok) verdict.sign = false;
    const checks = labelled([payment, ...verdict.checks], agent.name);
    emit({ event: 'checked', checks, sign: verdict.sign });
    result.checks = checks;
    result.stubs = verdict.stubs;

    if (!verdict.sign) {
      const reason = verdict.reason ?? (payment.ok ? 'The shop didn’t sign.' : 'The payment wasn’t made for this order. The shop didn’t sign.');
      return finish({ outcome: 'refused', slipLine: reason, reason });
    }

    const before = await microCcdOf(agent.wallet);
    const settled = await paywall.settle(paid);
    if (!settled.success) {
      const why = String(settled.errorReason ?? '');
      // Another instance's run may have used the wallet's nonce first (no shared lock store): the chain refuses ours.
      if (!submitted && /submission_failed/.test(why)) {
        const seen = await proxyOk(`/v0/accNonce/${agent.wallet}`).catch(() => null);
        if (seen && (!seen.allFinal || BigInt(seen.nonce) > BigInt(signed.nonce))) return fail(busyText);
      }
      return fail(submitted ? `The payment was sent but didn’t finalize as expected (${why}).` : `The payment didn’t go through (${why}).`);
    }
    const hash = settled.transaction;
    // Read back from the chain: who paid the fee, and what left the agent's wallet.
    const [{ body: tx }, after] = await Promise.all([proxy(`/v0/submissionStatus/${hash}`), microCcdOf(agent.wallet)]);
    const sponsor = tx?.sponsor?.sponsor ?? null;
    const senderFee = before - after - BigInt(SHOP.amountMicroCcd);
    const fine = tx?.outcome === 'success' && tx.sender === agent.wallet && sponsor === SHOP.sponsor && tx.cost === '0';
    if (!fine) return fail('The payment landed, but the chain doesn’t show the shop as its sponsor.');
    const finalizedAt = await blockTimeOf(hash, tx.blockHashes?.[0], agent.wallet);
    return finish({
      outcome: 'accepted',
      slipLine: shop.slipLine,
      reason: null,
      shopPublicKey: shopAccount.publicKey,
      shopSigHex: submitted?.shopSigHex ?? null,
      tx: {
        ...txLinks(hash),
        sponsor,
        sponsorFeeCcd: tx.sponsor?.cost != null ? String(Number(tx.sponsor.cost) / 1e6) : null,
        // The agent's balance fell by exactly the price only if it paid no fee; another payment in between would show here.
        senderFeeCcd: String(Number(senderFee) / 1e6),
      },
      finalizedAt,
    });
  } catch (err) {
    return fail(`Something broke on our side: ${String(err.message ?? err).slice(0, 200)}`);
  } finally {
    if (!deps.lookup) lookup.close();
  }
}

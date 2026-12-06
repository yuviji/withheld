// Localhost broker: POST /deposits {"agentId": 1735} costs DEPOSIT_MICRO_CCD over x402, paid to the sponsor account, which is also the fee payer.
// The broker's signature is the approval. It is added only if all six checks pass, and they are read again just before signing.
import { AsyncLocalStorage } from 'node:async_hooks';
import http from 'node:http';
import { x402Facilitator } from '@x402/core/facilitator';
import { decodePaymentSignatureHeader, x402HTTPResourceServer } from '@x402/core/http';
import { x402ResourceServer } from '@x402/core/server';
import { ExactConcordiumScheme as ExactFacilitator } from '@x402/concordium/exact/facilitator';
import { ExactConcordiumScheme as ExactServer } from '@x402/concordium/exact/server';
import { checkAgent } from './deposit-checks.mjs';
import { References } from './deposit-memo.mjs';
import { explorerTx, readSecret } from './lib.mjs';
import { httpsFacilitatorSigner, loadAccount, NETWORK } from './x402-https.mjs';

const MAX_BODY = 1024;
const port = Number(process.env.PORT ?? 4410);
const amount = process.env.DEPOSIT_MICRO_CCD ?? '1000000';
const client = readSecret('owner.json').address; // the client on file
const broker = loadAccount('sponsor');
const references = new References();
const log = (event, data) => console.log(JSON.stringify({ at: new Date().toISOString(), event, ...data }));

class Refusal extends Error {
  constructor(stage, result) {
    super(`refused ${stage}: ${result.failed.join(', ')}`);
    this.stage = stage;
    this.result = result;
  }
}

async function approve(stage, agentId, payment) {
  let result;
  try {
    result = await checkAgent({ agentId, payment, client });
  } catch (err) {
    result = { ok: false, failed: ['registry'], checks: {}, error: err.message, checkedAt: new Date().toISOString() };
  }
  log('checks', { stage, agentId, payer: payment?.payer, ...result });
  if (!result.ok) throw new Refusal(stage, result);
  return result;
}

// Wraps the one place the broker's key is used, so no path through the x402 code can reach it unchecked.
const deposit = new AsyncLocalStorage();
const base = httpsFacilitatorSigner(broker);
const signer = {
  ...base,
  async addSponsorSignature(tx) {
    const current = deposit.getStore();
    try {
      current.checks = await approve('before-signing', current.agentId, { payer: tx.header.sender, payload: tx.payload, issued: current.issued });
    } catch (err) {
      current.refusal = err;
      throw err;
    }
    const signed = await base.addSponsorSignature(tx);
    current.brokerSignature = signed.signatures.sponsor;
    log('BROKER_SIGNED', { agentId: current.agentId, sender: tx.header.sender, signature: current.brokerSignature });
    return signed;
  },
  async submitTransaction(tx) {
    log('SUBMITTING', { agentId: deposit.getStore().agentId });
    return base.submitTransaction(tx);
  },
};

const facilitator = new x402Facilitator().register(NETWORK, new ExactFacilitator({ signer }));
const withConfirmedKey = (step, refuse) => async (payment, requirements) => {
  try {
    const { signedTransaction, senderPublicKey } = payment.payload;
    await signer.confirmSenderKey(signedTransaction.header.sender, senderPublicKey);
  } catch (err) {
    return refuse(`sender_key_not_confirmed: ${err.message}`);
  }
  return facilitator[step](payment, requirements);
};
const resourceServer = new x402ResourceServer({
  getSupported: async () => facilitator.getSupported(),
  verify: withConfirmedKey('verify', (invalidReason) => ({ isValid: false, invalidReason })),
  settle: withConfirmedKey('settle', (errorReason) => ({ success: false, errorReason, transaction: '', network: NETWORK })),
}).register(NETWORK, new ExactServer());
const x402 = new x402HTTPResourceServer(resourceServer, {
  'POST /deposits': {
    accepts: {
      scheme: 'exact', network: NETWORK, payTo: broker.address,
      price: () => ({ amount, asset: 'CCD', extra: { depositReference: deposit.getStore().issued.reference } }),
    },
    description: `${Number(amount) / 1e6} CCD, paid to the broker's account`,
    mimeType: 'application/json',
  },
});
await x402.initialize();

async function readAgentId(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > MAX_BODY) return undefined;
  }
  try {
    const { agentId } = JSON.parse(text);
    return /^\d{1,19}$/.test(String(agentId)) ? String(agentId) : undefined;
  } catch {
    return undefined;
  }
}

async function takeDeposit(req, agentId) {
  const paymentHeader = req.headers['payment-signature'];
  const current = deposit.getStore();
  let payment;
  if (paymentHeader) {
    try {
      const { accepted, payload } = decodePaymentSignatureHeader(paymentHeader);
      const { header, payload: transfer } = payload.signedTransaction;
      current.issued = references.take(accepted.extra.depositReference);
      payment = { payer: header.sender, payload: transfer, issued: current.issued };
    } catch {
      // left undefined: refused just below
    }
    if (typeof payment?.payer !== 'string') return { status: 400, body: { error: 'malformed payment' } };
  }
  await approve('on-request', agentId, payment);
  if (!payment) current.issued = references.issue(agentId);

  const context = {
    method: 'POST',
    path: '/deposits',
    adapter: {
      getHeader: (name) => req.headers[name.toLowerCase()],
      getMethod: () => 'POST',
      getPath: () => '/deposits',
      getUrl: () => `http://127.0.0.1:${port}/deposits`,
      getAcceptHeader: () => 'application/json',
      getUserAgent: () => req.headers['user-agent'] ?? '',
    },
  };
  const result = await x402.processHTTPRequest(context);
  if (result.type === 'payment-error') return result.response;
  if (result.type !== 'payment-verified') throw new Error(`unexpected x402 result ${result.type}`);

  const settled = await x402.processSettlement(
    result.paymentPayload, result.paymentRequirements, result.declaredExtensions, { request: context },
  );
  const { refusal, checks, brokerSignature } = current;
  if (refusal) throw refusal;
  if (!settled.success) return settled.response;
  return {
    status: 200,
    headers: settled.headers,
    body: {
      deposit: 'accepted', agentId, amountMicroCcd: amount, payer: payment.payer, transaction: settled.transaction,
      explorer: explorerTx(settled.transaction), brokerSignature, checks,
    },
  };
}

http.createServer(async (req, res) => {
  let reply;
  let agentId;
  try {
    if (req.method !== 'POST' || req.url !== '/deposits') {
      reply = { status: 404, body: { error: 'not found' } };
    } else {
      agentId = await readAgentId(req);
      reply = agentId === undefined
        ? { status: 400, body: { error: 'send {"agentId": <token id>}' } }
        : await deposit.run({ agentId }, () => takeDeposit(req, agentId));
    }
  } catch (err) {
    reply = err instanceof Refusal
      ? { status: 403, body: { deposit: 'refused', agentId, stage: err.stage, failed: err.result.failed, brokerSignature: null, checks: err.result.checks } }
      : { status: 500, body: { error: err.message } };
  }
  log('reply', { agentId, status: reply.status, paid: Boolean(req.headers['payment-signature']) });
  res.writeHead(reply.status, { 'content-type': 'application/json', ...reply.headers }).end(JSON.stringify(reply.body));
}).listen(port, '127.0.0.1', () => log('ready', { port, broker: broker.address, client, amount }));

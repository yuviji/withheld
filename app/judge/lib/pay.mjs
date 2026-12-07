// The x402 payment between Agent N and the shop, inside one function call: the shop's x402 resource server and its
// facilitator (the shop's own sponsor key), and the agent's x402 client (its registered wallet). The messages are the
// same x402 headers the broker exchanges over HTTP (app/spike/20-broker.mjs); only the transport is in-process.
import { httpsFacilitatorSigner, HttpsConcordiumScheme, NETWORK } from '../../spike/x402-https.mjs';
import {
  buildBasicAccountSigner, DataBlob, ed25519, ExactConcordiumFacilitator, ExactConcordiumServer,
  x402Client, x402Facilitator, x402HTTPClient, x402HTTPResourceServer, x402ResourceServer,
} from '../../spike/sdk.mjs';

const ROUTE = '/shops/wine/pay';

export const accountOf = (signingKeyHex, address) => ({
  address,
  publicKey: Buffer.from(ed25519.getPublicKey(signingKeyHex)).toString('hex'),
  signer: buildBasicAccountSigner(signingKeyHex),
});

// The memo the agent signs into the payment: its agent ID and the shop's one-time challenge, so the payment can't be
// replayed for another agent or another challenge. A CBOR text string, as wallets and explorers show memos.
export const memoText = (agentId, nonce) => `agent ${agentId} wine ${nonce}`;
export function memoOf(agentId, nonce) {
  const text = Buffer.from(memoText(agentId, nonce), 'utf8');
  return new DataBlob(Buffer.concat([Buffer.from([0x78, text.length]), text]));
}

// What the shop checks in the x402 payload beyond x402 itself: the memo names this agent and this challenge.
export function memoMatches(payload, agentId, nonce) {
  return payload?.type === 'transferWithMemo' && payload.memo === memoOf(agentId, nonce).toJSON();
}

const context = (paymentHeader) => ({
  method: 'POST',
  path: ROUTE,
  adapter: {
    getHeader: (name) => (name.toLowerCase() === 'payment-signature' ? paymentHeader : undefined),
    getMethod: () => 'POST',
    getPath: () => ROUTE,
    getUrl: () => `https://judge.invalid${ROUTE}`,
    getAcceptHeader: () => 'application/json',
    getUserAgent: () => 'withheld-agent',
  },
});

// The shop's side. `gate(tx)` runs immediately before the shop's key signs and must throw to stop it.
// `onSubmitted({ hash, shopSigHex })` fires as soon as the wallet proxy has taken the payment.
export async function shopPaywall({ shop, amountMicroCcd, nonce, gate, onSubmitted }) {
  const base = httpsFacilitatorSigner(shop);
  let shopSigHex = null;
  const signer = {
    ...base,
    async addSponsorSignature(tx) {
      await gate(tx);
      const signed = await base.addSponsorSignature(tx);
      shopSigHex = signed.signatures.sponsor?.[0]?.[0] ?? null;
      return signed;
    },
    async submitTransaction(tx) {
      const hash = await base.submitTransaction(tx);
      onSubmitted?.({ hash, shopSigHex });
      return hash;
    },
  };
  const facilitator = new x402Facilitator().register(NETWORK, new ExactConcordiumFacilitator({ signer }));
  // The wallet proxy can't list an account's keys, so the payer states its key and the chain must confirm it.
  const withConfirmedKey = (step, refuse) => async (payment, requirements) => {
    try {
      const { signedTransaction, senderPublicKey } = payment.payload;
      await signer.confirmSenderKey(signedTransaction.header.sender, senderPublicKey);
    } catch (err) {
      return refuse(`sender_key_not_confirmed: ${err.message}`);
    }
    return facilitator[step](payment, requirements);
  };
  const server = new x402ResourceServer({
    getSupported: async () => facilitator.getSupported(),
    verify: withConfirmedKey('verify', (invalidReason) => ({ isValid: false, invalidReason })),
    settle: withConfirmedKey('settle', (errorReason) => ({ success: false, errorReason, transaction: '', network: NETWORK })),
  }).register(NETWORK, new ExactConcordiumServer());
  const http = new x402HTTPResourceServer(server, {
    [`POST ${ROUTE}`]: {
      accepts: { scheme: 'exact', network: NETWORK, payTo: shop.address, price: { amount: amountMicroCcd, asset: 'CCD', extra: { challengeNonce: nonce } } },
      description: 'Demo wine shop (judge page): one order',
      mimeType: 'application/json',
    },
  });
  await http.initialize();
  return {
    request: (paymentHeader) => http.processHTTPRequest(context(paymentHeader)),
    settle: (verified) => http.processSettlement(verified.paymentPayload, verified.paymentRequirements, verified.declaredExtensions, { request: context() }),
  };
}

// The agent's side: reads the shop's 402 and signs one payment with its wallet, capped at the shop's price.
// Returns { header, payer, nonce, payload, paymentSigHex }. Sends nothing.
export async function agentSigns({ wallet, agentId, unpaid, maxMicroCcd }) {
  const scheme = new HttpsConcordiumScheme(wallet, ({ extra }) => memoOf(agentId, extra.challengeNonce));
  const core = new x402Client().register(NETWORK, scheme);
  core.setSpendControls({ allowedAssets: [{ network: NETWORK, asset: 'CCD', maxAmountPerPayment: maxMicroCcd }] });
  const client = new x402HTTPClient(core);
  const { headers = {}, body } = unpaid.response;
  const required = client.getPaymentRequiredResponse((name) => headers[name] ?? headers[name.toLowerCase()], body);
  const payment = await client.createPaymentPayload(required);
  const { header, signatures, payload } = payment.payload.signedTransaction;
  const encoded = client.encodePaymentSignatureHeader(payment);
  return {
    header: encoded['PAYMENT-SIGNATURE'] ?? Object.values(encoded)[0],
    payer: header.sender,
    nonce: String(header.nonce),
    payload,
    paymentSigHex: signatures.sender[0][0],
  };
}

// The shop's reason when x402 refused the payment, from its 402 answer.
export function x402Refusal(result) {
  try {
    const { headers = {}, body } = result.response;
    const required = new x402HTTPClient(new x402Client()).getPaymentRequiredResponse((n) => headers[n] ?? headers[n.toLowerCase()], body);
    return required.error ?? `x402 answered ${result.response.status}`;
  } catch {
    return `x402 answered ${result.response?.status ?? 'nothing'}`;
  }
}

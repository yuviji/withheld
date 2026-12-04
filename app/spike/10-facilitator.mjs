// Local x402 facilitator. The sponsor account is the fee payer.
import http from 'node:http';
import { x402Facilitator } from '@x402/core/facilitator';
import { ExactConcordiumScheme } from '@x402/concordium/exact/facilitator';
import { FACILITATOR_PORT, httpsFacilitatorSigner, loadAccount, NETWORK } from './x402-https.mjs';

const signer = httpsFacilitatorSigner(loadAccount('sponsor'));
const facilitator = new x402Facilitator().register(NETWORK, new ExactConcordiumScheme({ signer }));

const readJson = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

async function handle(req) {
  if (req.method === 'GET' && req.url === '/supported') return facilitator.getSupported();
  if (req.method !== 'POST' || !['/verify', '/settle'].includes(req.url)) return undefined;
  const { paymentPayload, paymentRequirements } = await readJson(req);
  const { signedTransaction, senderPublicKey } = paymentPayload.payload;
  try {
    await signer.confirmSenderKey(signedTransaction.header.sender, senderPublicKey);
  } catch (err) {
    const reason = `sender_key_not_confirmed: ${err.message}`;
    return req.url === '/verify'
      ? { isValid: false, invalidReason: reason }
      : { success: false, errorReason: reason, transaction: '', network: NETWORK };
  }
  return req.url === '/verify'
    ? facilitator.verify(paymentPayload, paymentRequirements)
    : facilitator.settle(paymentPayload, paymentRequirements);
}

http.createServer(async (req, res) => {
  let status = 200;
  let body;
  try {
    body = await handle(req);
    if (body === undefined) [status, body] = [404, { error: 'not found' }];
  } catch (err) {
    [status, body] = [500, { error: err.message }];
  }
  console.log(`${req.method} ${req.url} -> ${status} ${JSON.stringify(body)}`);
  res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}).listen(FACILITATOR_PORT, '127.0.0.1', () => console.log(`facilitator ready, fee payer ${signer.getAddress()}`));

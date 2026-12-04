// Shared by the gate 4 and 5 runs: starts the broker as its own process, and plays the agent that pays it.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import readline from 'node:readline';
import { x402Client, x402HTTPClient } from '@x402/core/client';
import { x402Facilitator } from '@x402/core/facilitator';
import { decodePaymentSignatureHeader } from '@x402/core/http';
import { ExactConcordiumScheme as ExactFacilitator } from '@x402/concordium/exact/facilitator';
import { depositMemo } from './deposit-memo.mjs';
import { proxyOk } from './lib.mjs';
import { addressOf } from './registry.mjs';
import { httpsFacilitatorSigner, HttpsConcordiumScheme, loadAccount, NETWORK } from './x402-https.mjs';

export const PORT = 4410;
const URL_DEPOSITS = `http://127.0.0.1:${PORT}/deposits`;

export const pt = (when) => new Date(when).toLocaleString('en-US', {
  timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3,
});

export function check(ok, label) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) process.exitCode = 1;
  return ok;
}

// `events` is every structured line the broker printed. BROKER_SIGNED is printed each time its key signs.
// `onSubmitted` gets the transaction hash as soon as the wallet proxy has taken a payment, before the broker answers.
export async function startBroker(depositMicroCcd, onSubmitted) {
  const child = spawn(process.execPath, [new URL('./20-broker.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), DEPOSIT_MICRO_CCD: depositMicroCcd }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const events = [];
  const ready = new Promise((resolve) => {
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
      console.log(`  [broker] ${line}`);
      const submitted = /^submitRawTransaction -> 200 \{"submissionId":"([0-9a-f]{64})"/.exec(line);
      if (submitted) onSubmitted?.(submitted[1]);
      if (!line.startsWith('{"at"')) return;
      events.push(JSON.parse(line));
      if (events.at(-1).event === 'ready') resolve();
    });
  });
  await Promise.race([ready, once(child, 'exit').then(([code]) => { throw new Error(`broker exited early (${code})`); })]);
  const count = (name) => events.filter((e) => e.event === name).length;
  return { events, signatures: () => count('BROKER_SIGNED'), submissions: () => count('SUBMITTING'), stop: () => child.kill() };
}

export async function account(address) {
  const [{ finalizedBalance: b }, { nonce, allFinal }] = await Promise.all([
    proxyOk(`/v2/accBalance/${address}`), proxyOk(`/v0/accNonce/${address}`),
  ]);
  return { microCcd: b.accountAmount, accNonce: nonce, allFinal };
}

export async function post(agentId, headers = {}) {
  const sentAt = Date.now();
  const res = await fetch(URL_DEPOSITS, {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ agentId }),
  });
  const body = await res.json();
  return { status: res.status, body, headers: res.headers, sentAt, answeredAt: Date.now() };
}

// Asks the broker for its terms (402), then signs the payment, naming the agent and the reference in its memo. Sends no payment.
export async function signDeposit(agentId, walletRole, maxMicroCcd) {
  const memoFor = ({ extra }) => depositMemo(agentId, extra.depositReference);
  const core = new x402Client().register(NETWORK, new HttpsConcordiumScheme(loadAccount(walletRole), memoFor));
  core.setSpendControls({ allowedAssets: [{ network: NETWORK, asset: 'CCD', maxAmountPerPayment: maxMicroCcd }] });
  const client = new x402HTTPClient(core);
  const unpaid = await post(agentId);
  if (unpaid.status !== 402) throw new Error(`expected 402, got ${unpaid.status} ${JSON.stringify(unpaid.body)}`);
  const required = client.getPaymentRequiredResponse((name) => unpaid.headers.get(name), unpaid.body);
  const payment = await client.createPaymentPayload(required);
  const { header, signatures } = payment.payload.signedTransaction;
  return { accepts: required.accepts, header, signatures, headers: client.encodePaymentSignatureHeader(payment) };
}

// Read-only: would this payment pass every x402 check? This copy has no key to sign with.
export async function isPayable(paymentHeader, requirements) {
  const signer = httpsFacilitatorSigner({ address: addressOf('sponsor') });
  const facilitator = new x402Facilitator().register(NETWORK, new ExactFacilitator({ signer }));
  const payment = decodePaymentSignatureHeader(paymentHeader);
  await signer.confirmSenderKey(payment.payload.signedTransaction.header.sender, payment.payload.senderPublicKey);
  return facilitator.verify(payment, requirements);
}

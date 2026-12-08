// Browser side of a wallet owner (Concordium Wallet for Web, testnet). The server never holds this owner's keys: it
// returns WalletTx payloads and proof requests, and this module asks the wallet to sign or prove them.
// Run against Concordium Wallet for Web 2.12.2 on testnet (Dec 7, Agent 1967). The parameter bytes are checked in
// product.test.mjs: the ByteArray type schema serializes to exactly the registry's parameter.
//
//   import * as owner from '/withheld/wallet-owner.mjs';
//   const account = await owner.connect();
//   const session = await owner.signIn(account);                 // { token, owner }, kept by api.mjs's session
//   const { tx } = await owner.sendAndConfirm(account, walletTx); // a walletTx from the API, signed, then finalized
//   const presentation = await owner.prove(request);              // the request from a run's needs-owner event
import { api } from './api.mjs';
import {
  AccountAddress, AccountTransactionType, CcdAmount, ContractAddress, Energy, ReceiveName,
} from './vendor/concordium-web-sdk.mjs';

// What a person reads when the wallet refuses or fails a request. The extension's own messages ("Proof generation was
// rejected") don't say what to do; a stale window left open from an earlier request is the usual cause.
export const WALLET_LINES = {
  missing: 'Concordium Wallet for Web isn’t installed or turned on in this browser. Add it, then try again.',
  missingAtConnect: 'Concordium Wallet for Web isn’t installed or turned on in this browser. Add it, then press Connect Concordium Wallet again.',
  connect: 'The wallet didn’t connect. Close any open Concordium Wallet window or tab, then press Connect Concordium Wallet again.',
  signIn: 'The wallet didn’t approve the sign-in. Close any open Concordium Wallet window or tab, then press Connect Concordium Wallet again.',
  prove: 'The wallet didn’t make the proof. Close any open Concordium Wallet window or tab, then try again.',
  send: 'The wallet didn’t sign. Close any open Concordium Wallet window or tab, then try again.',
};

export class WalletError extends Error {
  constructor(line, cause) {
    super(line, { cause });
    this.name = 'WalletError';
    this.line = line;
  }
}

// The wallet injects window.concordium; wait for it briefly.
export async function wallet({ timeoutMs = 3000, line = WALLET_LINES.missing } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (!window.concordium) {
    if (Date.now() > deadline) throw new WalletError(line);
    await new Promise((r) => setTimeout(r, 100));
  }
  return window.concordium;
}

// Runs one request to the extension; a rejection or a missing answer becomes a WalletError with the person's line.
async function ask(line, fn) {
  let out;
  try {
    out = await fn();
  } catch (err) {
    throw new WalletError(line, err);
  }
  if (out === undefined || out === null) throw new WalletError(line);
  return out;
}

export async function connect() {
  const w = await wallet({ line: WALLET_LINES.missingAtConnect });
  return ask(WALLET_LINES.connect, async () => (await w.connect()) ?? (await w.getMostRecentlySelectedAccount()));
}

// Sign-in: a Concordium ID proof that reveals nothing (a birth date in a range every birth date is in), from the
// credential of this account. -> { token, owner }
export async function signIn(account) {
  const { challenge, token, credentialStatements } = await api.walletChallenge(account);
  const w = await wallet();
  const presentation = await ask(WALLET_LINES.signIn, () => w.requestVerifiablePresentation(challenge, credentialStatements));
  return api.walletSession({ account, token, presentation: presentation.toString() });
}

// A shop's proof request ("Demo wine shop asks: are you 21 or older?") answered by the wallet. -> presentation JSON
export async function prove(request) {
  const w = await wallet();
  const presentation = await ask(WALLET_LINES.prove, () => w.requestVerifiablePresentation(request.challenge, request.credentialStatements));
  return presentation.toString();
}

// Send one walletTx (from POST /api/v1/agents, /agents/attach, /agents/:id/limit|consent|revoke|fund). -> tx hash
export async function send(account, tx) {
  const w = await wallet();
  if (tx.type === 'transfer') {
    return ask(WALLET_LINES.send, () => w.sendTransaction(account, AccountTransactionType.Transfer, {
      amount: CcdAmount.fromMicroCcd(BigInt(tx.microCcd)), toAddress: AccountAddress.fromBase58(tx.to),
    }));
  }
  if (tx.type !== 'update') throw new Error(`unknown transaction type ${tx.type}`);
  return ask(WALLET_LINES.send, () => w.sendTransaction(
    account,
    AccountTransactionType.Update,
    {
      amount: CcdAmount.fromMicroCcd(BigInt(tx.amountMicroCcd)),
      address: ContractAddress.create(tx.contract.index, tx.contract.subindex),
      receiveName: ReceiveName.fromString(tx.receiveName),
      maxContractExecutionEnergy: Energy.create(tx.maxEnergy),
    },
    tx.parameter.json,
    { type: 'TypeSchema', value: tx.parameter.schema },
  ));
}

// Send one walletTx and stream the server's confirmation until Concordium finalizes it. onStep gets { event: 'step',
// id, status, label, tx } steps like a demo owner's stream, so stepLog and stepButton take them as they are.
// -> { tx, outcome, rejected }
export async function sendAndConfirm(account, walletTx, { onStep = () => {}, id = 'sign' } = {}) {
  onStep({ event: 'step', id, status: 'started', label: `${walletTx.label}: confirm in your wallet` });
  const hash = await send(account, walletTx);
  const out = await api.confirmTx(hash, { onEvent: (e) => e.event === 'step' && onStep({ ...e, id, label: `${walletTx.label}: ${e.label.charAt(0).toLowerCase()}${e.label.slice(1)}` }) });
  if (out.outcome !== 'success') throw new Error(`${walletTx.label}: ${out.rejected ?? 'the chain rejected it.'}`);
  return out;
}

// What the owner reads when the wallet didn't sign the bind or the pin of an agent that is already registered.
export function unfinishedLine(agentId, receiveName) {
  const what = receiveName === 'CIS-8004.setAgentURI'
    ? `Agent ${agentId} is registered and its wallet is bound, but its Agent Card isn’t pinned yet.`
    : `Agent ${agentId} is registered, but its wallet isn’t bound yet.`;
  return `${what} Close any open Concordium Wallet window or tab, then press Finish Agent ${agentId}.`;
}

// The whole wallet-owner agent creation: the server builds the register and the wallet signs it; finishAgent does the
// rest. keep(unfinished) is called whenever there is a registered agent to finish ({ reservation, txHash, agentId,
// done, startedAt }), and keep(null) once it is finished, so the page can offer "Finish Agent N" after a refusal or a reload.
// -> { agentId, wallet, card, deployTx, fundTx, txHashes }
export async function createAgent(account, { perPaymentCcd, perDayCcd }, { onStep = () => {}, keep = () => {} } = {}) {
  const prepared = await api.createAgent({ perPaymentCcd, perDayCcd });
  onStep({ event: 'step', id: 'register', status: 'started', label: `${prepared.walletTx.label}: confirm in your wallet` });
  const txHash = await send(account, prepared.walletTx);
  return finishAgent(account, { reservation: prepared.reservation, txHash, agentId: null, done: [], startedAt: Date.now() }, { onStep, keep });
}

// After the register: the server streams its finalization, deploys the agent's wallet and sends the treasury's funding
// (once each, so a repeat is harmless) and builds the wallet bind and card pin; the wallet signs the ones not yet done,
// each confirmed. A refusal there is a WalletError naming the agent.
export async function finishAgent(account, unfinished, { onStep = () => {}, keep = () => {} } = {}) {
  let u = { ...unfinished, done: [...(unfinished.done ?? [])] };
  keep(u);
  const attached = await api.attachAgent({ reservation: u.reservation, txHash: u.txHash }, { onEvent: (e) => e.event === 'step' && onStep(e) });
  u = { ...u, agentId: attached.agentId };
  keep(u);
  const txHashes = [];
  for (const [i, tx] of attached.walletTxs.entries()) {
    if (u.done.includes(tx.receiveName)) continue;
    try {
      txHashes.push((await sendAndConfirm(account, tx, { onStep, id: `sign-${i}` })).tx.hash);
    } catch (err) {
      throw err?.name === 'WalletError' ? new WalletError(unfinishedLine(u.agentId, tx.receiveName), err) : err;
    }
    u = { ...u, done: [...u.done, tx.receiveName] };
    keep(u);
  }
  keep(null);
  return { ...attached, txHashes };
}

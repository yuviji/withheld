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
// The Concordium ID app (phone deep link, or a QR code on a laptop) can sign in and prove. Sending a transaction
// stays on Concordium Wallet for Web.
import { api } from './api.mjs';
import { LAPTOP_WRITE } from './connect-surface.mjs';
import { createIdApp, IdAppError, ID_APP_LINES, phoneNow, projectIdOf } from './wallet-connect.mjs';
import { LABELS, unfinishedLine } from './unfinished.mjs';
import {
  AccountAddress, AccountTransactionType, CcdAmount, ContractAddress, Energy, ReceiveName,
} from './vendor/concordium-web-sdk.mjs';

// What a person reads when the wallet refuses or fails a request. The extension's own messages ("Proof generation was
// rejected") don't say what to do; a stale window left open from an earlier request is the usual cause.
export const WALLET_LINES = {
  missing: 'Concordium Wallet for Web isn’t installed or turned on in this browser. Add it, then try again.',
  missingAtConnect: 'Concordium Wallet isn’t in this browser.',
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

const idApp = createIdApp({
  storage() {
    try { return globalThis.sessionStorage ?? null; } catch { return null; }
  },
  phone: phoneNow,
  assign(link) {
    try {
      if (globalThis.location) globalThis.location.href = link;
    } catch { /* the visible link is the handoff */ }
  },
  async projectId() {
    const status = await api.status().catch(() => null);
    return projectIdOf(status?.walletConnectProjectId);
  },
  async loadClient(projectId) {
    const { SignClient } = await import('./vendor/walletconnect-sign-client.mjs');
    const origin = globalThis.location?.origin ?? '';
    return SignClient.init({
      projectId,
      metadata: {
        name: 'Withheld',
        description: 'Withheld',
        url: origin,
        icons: [`${origin}/withheld/brand/Badge_Light_Square_Logomark.svg`],
        redirect: { universal: globalThis.location?.href ?? origin },
      },
    });
  },
});

function fromIdApp(err, line) {
  if (err?.name === 'IdAppError') throw new WalletError(err.line, err.cause);
  throw new WalletError(line, err);
}

export function setIdAppHandoff(fn) {
  idApp.setHandoff(fn);
}

export function usingIdApp() {
  return idApp.using();
}

export async function connect() {
  await idApp.disconnect();
  const w = await wallet({ line: WALLET_LINES.missingAtConnect });
  return ask(WALLET_LINES.connect, async () => (await w.connect()) ?? (await w.getMostRecentlySelectedAccount()));
}

// Concordium ID app. projectId comes from GET /api/v1. A missing id never opens a session.
export async function connectIdApp(opts) {
  try {
    return await idApp.connect(opts);
  } catch (err) {
    fromIdApp(err, ID_APP_LINES.connect);
  }
}

export async function disconnectIdApp() {
  await idApp.disconnect();
}

export async function pairingQr(text) {
  const { qrSvg } = await import('./vendor/qrcode.mjs');
  return qrSvg(text);
}

// Sign-in: a Concordium ID proof that reveals nothing (a birth date in a range every birth date is in), from the
// credential of this account. -> { token, owner }
export async function signIn(account) {
  const { challenge, token, credentialStatements } = await api.walletChallenge(account);
  if (idApp.using()) {
    try {
      const presentation = await idApp.presentation(ID_APP_LINES.signIn, challenge, credentialStatements);
      return api.walletSession({ account, token, presentation });
    } catch (err) {
      fromIdApp(err, ID_APP_LINES.signIn);
    }
  }
  if (phoneNow()) throw new WalletError(ID_APP_LINES.again);
  const w = await wallet();
  const presentation = await ask(WALLET_LINES.signIn, () => w.requestVerifiablePresentation(challenge, credentialStatements));
  return api.walletSession({ account, token, presentation: presentation.toString() });
}

// A shop's proof request ("Wine shop asks: are you 21 or older?") answered by the wallet. -> presentation JSON
export async function prove(request) {
  if (idApp.using()) {
    try {
      return await idApp.presentation(ID_APP_LINES.prove, request.challenge, request.credentialStatements);
    } catch (err) {
      fromIdApp(err, ID_APP_LINES.prove);
    }
  }
  if (phoneNow()) throw new WalletError(ID_APP_LINES.again);
  const w = await wallet();
  const presentation = await ask(WALLET_LINES.prove, () => w.requestVerifiablePresentation(request.challenge, request.credentialStatements));
  return presentation.toString();
}

// Send one walletTx (from POST /api/v1/agents, /agents/attach, /agents/:id/limit|consent|revoke|fund). -> tx hash
export async function send(account, tx) {
  if (phoneNow()) throw new WalletError(LAPTOP_WRITE);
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
// id, status, label, tx } steps like a server-side owner's stream, so stepLog and stepButton take them as they are.
// onSent(hash) runs as soon as the wallet has sent it, before the wait. -> { tx, outcome, rejected }
export async function sendAndConfirm(account, walletTx, { onStep = () => {}, id = 'sign', onSent = () => {} } = {}) {
  onStep({ event: 'step', id, status: 'started', label: `${walletTx.label}: confirm in your wallet` });
  const hash = await send(account, walletTx);
  onSent(hash);
  return confirm(hash, walletTx.label, { onStep, id });
}

// The server's confirmation of a sent transaction, streamed as steps under `label`. -> { tx, outcome, rejected }
async function confirm(hash, label, { onStep, id }) {
  const out = await api.confirmTx(hash, { onEvent: (e) => e.event === 'step' && onStep({ ...e, id, label: `${label}: ${e.label.charAt(0).toLowerCase()}${e.label.slice(1)}` }) });
  if (out.outcome !== 'success') throw new Error(`${label}: ${out.rejected ?? 'the chain rejected it.'}`);
  return out;
}

// The whole wallet-owner agent creation: the server builds the register and the wallet signs it; finishAgent does the
// rest. keep(record) is called whenever there is a registered agent to finish (the record in unfinished.mjs), and
// keep(null) once it is finished, so the page can offer "Finish Agent N" after a refusal or a reload.
// -> { agentId, wallet, card, deployTx, fundTx, txHashes }
export async function createAgent(account, { perPaymentCcd, perDayCcd }, { onStep = () => {}, keep = () => {} } = {}) {
  const prepared = await api.createAgent({ perPaymentCcd, perDayCcd });
  onStep({ event: 'step', id: 'register', status: 'started', label: `${prepared.walletTx.label}: confirm in your wallet` });
  const txHash = await send(account, prepared.walletTx);
  return finishAgent(account, { reservation: prepared.reservation, txHash, agentId: null, done: [], startedAt: Date.now() }, { onStep, keep });
}

// After the register: the server streams its finalization, deploys the agent's wallet and sends the treasury's funding
// (once each, so a repeat is harmless) and builds the bind and the pin the registry doesn't show yet; the wallet signs
// the ones not yet done, each confirmed. A transaction the wallet already sent (u.sent, kept the moment it is sent) is
// confirmed first and never signed again. A refusal is a WalletError naming the agent.
export async function finishAgent(account, unfinished, { onStep = () => {}, keep = () => {} } = {}) {
  let u = { ...unfinished, done: [...(unfinished.done ?? [])], sent: { ...(unfinished.sent ?? {}) } };
  const save = (patch) => {
    u = { ...u, ...patch };
    keep(u);
  };
  const settle = (name, ok) => {
    const { [name]: _, ...sent } = u.sent;
    save({ sent, done: ok ? [...u.done, name] : u.done });
  };
  keep(u);
  for (const [name, hash] of Object.entries(u.sent)) {
    const ok = await confirm(hash, LABELS[name] ?? name, { onStep, id: name }).then(() => true, (err) => {
      if (err?.name === 'ApiError') throw err; // not answered: keep the hash and ask again next time
      return false; // the chain rejected it: sign it again
    });
    settle(name, ok);
  }
  const attached = await api.attachAgent({ reservation: u.reservation, txHash: u.txHash }, { onEvent: (e) => e.event === 'step' && onStep(e) });
  save({ agentId: attached.agentId });
  const txHashes = [];
  for (const tx of attached.walletTxs) {
    if (u.done.includes(tx.receiveName)) continue;
    try {
      txHashes.push((await sendAndConfirm(account, tx, { onStep, id: tx.receiveName, onSent: (hash) => save({ sent: { ...u.sent, [tx.receiveName]: hash } }) })).tx.hash);
    } catch (err) {
      if (err?.name === 'WalletError') throw new WalletError(unfinishedLine(u), err);
      throw err;
    }
    settle(tx.receiveName, true);
  }
  keep(null);
  return { ...attached, txHashes };
}

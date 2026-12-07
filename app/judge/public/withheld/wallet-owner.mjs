// Browser side of a wallet owner (Concordium Wallet for Web, testnet). The server never holds this owner's keys: it
// returns WalletTx payloads and proof requests, and this module asks the wallet to sign or prove them.
// Not yet run against the extension (no browser with it on our machine). The parameter bytes are checked in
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

// The wallet injects window.concordium; wait for it briefly.
export async function wallet({ timeoutMs = 3000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (!window.concordium) {
    if (Date.now() > deadline) throw new Error('Concordium Wallet for Web isn’t installed or enabled in this browser.');
    await new Promise((r) => setTimeout(r, 100));
  }
  return window.concordium;
}

export async function connect() {
  const w = await wallet();
  const account = (await w.connect()) ?? (await w.getMostRecentlySelectedAccount());
  if (!account) throw new Error('No account selected in the wallet.');
  return account;
}

// Sign-in: a Concordium ID proof that reveals nothing (a birth date in a range every birth date is in), from the
// credential of this account. -> { token, owner }
export async function signIn(account) {
  const { challenge, token, credentialStatements } = await api.walletChallenge(account);
  const presentation = await (await wallet()).requestVerifiablePresentation(challenge, credentialStatements);
  return api.walletSession({ account, token, presentation: presentation.toString() });
}

// A shop's proof request ("Demo wine shop asks: are you 21 or older?") answered by the wallet. -> presentation JSON
export async function prove(request) {
  const presentation = await (await wallet()).requestVerifiablePresentation(request.challenge, request.credentialStatements);
  return presentation.toString();
}

// Send one walletTx (from POST /api/v1/agents, /agents/attach, /agents/:id/limit|consent|revoke|fund). -> tx hash
export async function send(account, tx) {
  const w = await wallet();
  if (tx.type === 'transfer') {
    return w.sendTransaction(account, AccountTransactionType.Transfer, {
      amount: CcdAmount.fromMicroCcd(BigInt(tx.microCcd)), toAddress: AccountAddress.fromBase58(tx.to),
    });
  }
  if (tx.type !== 'update') throw new Error(`unknown transaction type ${tx.type}`);
  return w.sendTransaction(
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
  );
}

// Send one walletTx and stream the server's confirmation until Concordium finalizes it. onStep gets { id, status,
// label, tx } steps like a demo owner's stream. -> { tx, outcome, rejected }
export async function sendAndConfirm(account, walletTx, { onStep = () => {}, id = 'sign' } = {}) {
  onStep({ id, status: 'started', label: `${walletTx.label}: confirm in your wallet` });
  const hash = await send(account, walletTx);
  const out = await api.confirmTx(hash, { onEvent: (e) => e.event === 'step' && onStep({ ...e, id, label: `${walletTx.label}: ${e.label.charAt(0).toLowerCase()}${e.label.slice(1)}` }) });
  if (out.outcome !== 'success') throw new Error(`${walletTx.label}: ${out.rejected ?? 'the chain rejected it.'}`);
  return out;
}

// The whole wallet-owner agent creation: the server builds the register; the wallet signs it; the server streams the
// register's finalization, deploys the agent's wallet and sends the treasury's funding, and builds the wallet bind
// and card pin; the wallet signs both, each confirmed. -> { agentId, wallet, card, deployTx, fundTx, txHashes }
export async function createAgent(account, { perPaymentCcd, perDayCcd }, { onStep = () => {} } = {}) {
  const prepared = await api.createAgent({ perPaymentCcd, perDayCcd });
  onStep({ id: 'register', status: 'started', label: `${prepared.walletTx.label}: confirm in your wallet` });
  const registerHash = await send(account, prepared.walletTx);
  const forward = (e) => e.event === 'step' && onStep(e);
  const attached = await api.attachAgent({ reservation: prepared.reservation, txHash: registerHash }, { onEvent: forward });
  const hashes = [registerHash];
  for (const [i, tx] of attached.walletTxs.entries()) hashes.push((await sendAndConfirm(account, tx, { onStep, id: `sign-${i}` })).tx.hash);
  return { ...attached, txHashes: hashes };
}

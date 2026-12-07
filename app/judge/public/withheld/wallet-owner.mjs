// Browser side of a wallet owner (Concordium Wallet for Web, testnet). The server never holds this owner's keys: it
// returns WalletTx payloads and proof requests, and this module asks the wallet to sign or prove them.
// Not yet run against the extension (no browser with it on our machine). The parameter bytes are checked in
// product.test.mjs: the ByteArray type schema serializes to exactly the registry's parameter.
//
//   import * as owner from '/withheld/wallet-owner.mjs';
//   const account = await owner.connect();
//   const session = await owner.signIn(account);                 // { token, owner }, kept by api.mjs's session
//   const hash = await owner.send(account, walletTx);             // a WalletTx from the API
//   const presentation = await owner.prove(request);              // a proof request from /api/v1/agents/:id/requests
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
  const { challenge, credentialStatements } = await api.walletChallenge(account);
  const presentation = await (await wallet()).requestVerifiablePresentation(challenge, credentialStatements);
  return api.walletSession({ account, challenge, presentation: presentation.toString() });
}

// A shop's proof request ("Demo wine shop asks: are you 21 or older?") answered by the wallet. -> presentation JSON
export async function prove(request) {
  const presentation = await (await wallet()).requestVerifiablePresentation(request.challenge, request.credentialStatements);
  return presentation.toString();
}

// Send one WalletTx (from POST /api/v1/agents, /agents/attach, /agents/:id/limit|consent|revoke|fund). -> tx hash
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

// The whole wallet-owner agent creation: the server deploys the agent's wallet and builds the register; the wallet
// signs it; the server checks the mint and builds the wallet bind and card pin; the wallet signs both. onStep gets
// the same { id, status, label, tx } steps a demo owner's stream sends. -> { agentId, wallet, card, fundTx, txHashes }
export async function createAgent(account, { perPaymentCcd, perDayCcd }, { onStep = () => {} } = {}) {
  onStep({ id: 'wallet', status: 'started', label: 'The agent’s own new wallet' });
  const prepared = await api.createAgent({ perPaymentCcd, perDayCcd });
  onStep({ id: 'wallet', status: 'done', label: `The agent’s wallet ${prepared.wallet}`, tx: prepared.deployTx });
  onStep({ id: 'register', status: 'started', label: `${prepared.tx.label}: confirm in your wallet` });
  const registerHash = await send(account, prepared.tx);
  onStep({ id: 'register', status: 'started', label: 'Waiting for the registration to finalize', tx: registerHash });
  const attached = await api.attachAgent({ reservation: prepared.reservation, txHash: registerHash });
  onStep({ id: 'register', status: 'done', label: `Registered as Agent ${attached.agentId}`, tx: registerHash });
  if (attached.fundTx) onStep({ id: 'fund', status: 'done', label: `Funded by the ${attached.fundedBy}`, tx: attached.fundTx });
  const hashes = [];
  for (const [i, tx] of attached.txs.entries()) {
    const id = `sign-${i}`;
    onStep({ id, status: 'started', label: `${tx.label}: confirm in your wallet` });
    const hash = await send(account, tx);
    hashes.push(hash);
    onStep({ id, status: 'done', label: `${tx.label}: sent`, tx: hash });
  }
  return { ...attached, txHashes: [registerHash, ...hashes] };
}

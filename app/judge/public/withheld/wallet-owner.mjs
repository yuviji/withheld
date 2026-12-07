// Browser side of a wallet owner (Concordium Wallet for Web, testnet). The server never holds this owner's keys: it
// returns WalletTx payloads and proof requests, and this module asks the wallet to sign or prove them.
// Not yet run against the extension (no browser with it on our machine). The parameter bytes are checked in
// product.test.mjs: the ByteArray type schema serializes to exactly the registry's parameter.
//
//   import * as owner from '/withheld/wallet-owner.mjs';
//   const account = await owner.connect();
//   const session = await owner.signIn(account);                 // { token, owner }
//   const hash = await owner.send(account, walletTx);             // a WalletTx from the API
//   const presentation = await owner.prove(request);              // a proof request from /api/v1/agents/:id/requests
import {
  AccountAddress, AccountTransactionType, CcdAmount, ContractAddress, Energy, ReceiveName,
} from 'https://esm.sh/@concordium/web-sdk@12.1.0';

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

const api = async (path, { token, body } = {}) => {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const out = await res.json();
  if (!res.ok) throw new Error(out.message ?? out.line ?? `HTTP ${res.status}`);
  return out;
};

// Sign-in: a Concordium ID proof that reveals nothing (a birth date in a range every birth date is in), from the
// credential of this account. -> { token, owner }
export async function signIn(account) {
  const { challenge, credentialStatements } = await api('/api/v1/owners/wallet/challenge', { body: { account } });
  const presentation = await (await wallet()).requestVerifiablePresentation(challenge, credentialStatements);
  return api('/api/v1/owners/wallet/session', { body: { account, challenge, presentation: presentation.toString() } });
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

// The whole wallet-owner agent creation: register, then wallet + card. -> { agentId, ... }
export async function createAgent(account, token, { perPaymentCcd, perDayCcd }) {
  const prepared = await api('/api/v1/agents', { token, body: { perPaymentCcd, perDayCcd } });
  const registerHash = await send(account, prepared.tx);
  const attached = await api('/api/v1/agents/attach', { token, body: { reservation: prepared.reservation, txHash: registerHash } });
  const hashes = [];
  for (const tx of attached.txs) hashes.push(await send(account, tx));
  return { ...attached, txHashes: [registerHash, ...hashes] };
}

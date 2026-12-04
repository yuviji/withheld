// Sign a contract update built by the hosted registry and submit it through the wallet proxy.
// Same method as the registry spike, which used it for seven finalized testnet transactions.
import {
  AccountAddress, AccountTransactionType, CcdAmount, ContractAddress, Energy, getAccountTransactionHash,
  Parameter, ReceiveName, SequenceNumber, serializeAccountTransaction, signTransaction, TransactionExpiry,
} from '@concordium/web-sdk';
import { proxy, proxyOk } from './lib.mjs';

// `account` is { address, signer }. Returns { hash, raw } and sends nothing.
export async function signUpdate(account, built, nonce) {
  const transaction = {
    type: AccountTransactionType.Update,
    header: {
      sender: AccountAddress.fromBase58(account.address),
      nonce: SequenceNumber.create(nonce),
      expiry: TransactionExpiry.futureMinutes(10),
    },
    payload: {
      amount: CcdAmount.zero(),
      address: ContractAddress.create(built.contract_address.index, built.contract_address.subindex),
      receiveName: ReceiveName.fromString(built.receive_name),
      message: Parameter.fromHexString(built.parameter_hex),
      maxContractExecutionEnergy: Energy.create(built.suggested_energy),
    },
  };
  const signature = await signTransaction(transaction, account.signer);
  return {
    hash: getAccountTransactionHash(transaction, signature),
    // The proxy parses a BareBlockItem, so use the form without the version byte that "...ForSubmission" adds.
    raw: serializeAccountTransaction(transaction, signature),
  };
}

export async function nextNonce(address) {
  const { nonce, allFinal } = await proxyOk(`/v0/accNonce/${address}`);
  if (!allFinal) throw new Error(`${address} has a transaction in flight; wait for it to finalize`);
  return nonce;
}

export async function submitRaw(raw) {
  const { status, body } = await proxy('/v0/submitRawTransaction', {
    method: 'PUT',
    headers: { 'content-type': 'application/octet-stream' },
    body: raw,
  });
  if (status !== 200) throw new Error(`submitRawTransaction -> ${status} ${JSON.stringify(body)}`);
  return body.submissionId;
}

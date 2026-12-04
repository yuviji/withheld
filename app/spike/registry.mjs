// Sign a contract update built by the hosted MCP and submit it through the wallet proxy (HTTPS, no gRPC).
import fs from 'node:fs';
import {
  AccountAddress, AccountTransactionType, buildBasicAccountSigner, CcdAmount, ContractAddress, Energy,
  getAccountTransactionHash, Parameter, ReceiveName, SequenceNumber, serializeAccountTransaction,
  signTransaction, TransactionExpiry,
} from '@concordium/web-sdk';
import { ConcordiumHdWallet } from '@concordium/web-sdk/wasm';
import { CRED_NUMBER, explorerTx, IDENTITY_INDEX, IP_IDENTITY, proxy, proxyOk, readSecret, sleep, waitFinalized } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';

export const CIS8004 = { index: 12802, subindex: 0 };
export const CIS8 = { index: 12801, subindex: 0 };

// Public record of what each step did on chain. Hashes are written before submission, so a re-run never registers twice.
const RECORD = new URL('./registry-record.json', import.meta.url);
export const readRecord = () => (fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')) : {});
export function saveRecord(step, value) {
  const record = readRecord();
  record[step] = { ...record[step], ...value };
  fs.writeFileSync(RECORD, `${JSON.stringify(record, null, 2)}\n`);
  return record[step];
}

export const addressOf = (role) => readSecret(`${role}.json`).address;
export function accountSigningKey(role) {
  const { seedHex, signingKey } = readSecret(`${role}.json`);
  return signingKey ?? ConcordiumHdWallet.fromHex(seedHex, 'Testnet')
    .getAccountSigningKey(IP_IDENTITY, IDENTITY_INDEX, CRED_NUMBER)
    .toString('hex');
}

// Read immediately before signing. Waits while another job's transaction from the same account is still pending.
async function freshNonce(address) {
  for (let i = 0; i < 30; i++) {
    const { nonce, allFinal } = await proxyOk(`/v0/accNonce/${address}`);
    if (allFinal) return nonce;
    await sleep(2000);
  }
  throw new Error(`${address} still has a pending transaction`);
}

// `built` is an MCP build_* reply. Returns { hash, raw } without sending anything.
export async function signUpdate(role, built, contract) {
  const { index, subindex } = built.contract_address;
  if (built.network !== 'testnet' || index !== contract.index || subindex !== contract.subindex) {
    throw new Error(`refusing to sign for ${built.network} <${index},${subindex}>`);
  }
  return signAs(role, AccountTransactionType.Update, {
    amount: CcdAmount.zero(),
    address: ContractAddress.create(index, subindex),
    receiveName: ReceiveName.fromString(built.receive_name),
    message: Parameter.fromHexString(built.parameter_hex),
    maxContractExecutionEnergy: Energy.create(built.suggested_energy),
  });
}

export const signTransfer = (role, toAddress, microCcd) => signAs(role, AccountTransactionType.Transfer, {
  amount: CcdAmount.fromMicroCcd(microCcd),
  toAddress: AccountAddress.fromBase58(toAddress),
});

async function signAs(role, type, payload) {
  const transaction = {
    type,
    header: {
      sender: AccountAddress.fromBase58(addressOf(role)),
      nonce: SequenceNumber.create(await freshNonce(addressOf(role))),
      expiry: TransactionExpiry.futureMinutes(10),
    },
    payload,
  };
  const signature = await signTransaction(transaction, buildBasicAccountSigner(accountSigningKey(role)));
  return {
    hash: getAccountTransactionHash(transaction, signature),
    // The proxy parses a BareBlockItem, so use the form without the version byte that "...ForSubmission" adds.
    raw: serializeAccountTransaction(transaction, signature),
  };
}

export async function submitRaw(raw) {
  const sent = await proxy('/v0/submitRawTransaction', {
    method: 'PUT',
    headers: { 'content-type': 'application/octet-stream' },
    body: raw,
  });
  if (sent.status !== 200) throw new Error(`submitRawTransaction -> ${sent.status} ${JSON.stringify(sent.body)}`);
  return sent.body.submissionId;
}

// Sign, submit and wait for finalization, once. A step already recorded as successful is returned as is.
export async function sendOnce(step, role, buildParams, contract = CIS8004) {
  const done = readRecord()[step];
  if (done?.outcome === 'success') {
    console.log(`${step}: already on chain, ${done.hash}`);
    return done;
  }
  if (done?.hash && !done.outcome) {
    const seen = await proxy(`/v0/submissionStatus/${done.hash}`);
    if (seen.body?.status !== 'absent') return recordFinal(step, done.hash);
  }
  const built = await buildParams();
  const { hash, raw } = await signUpdate(role, built, contract);
  saveRecord(step, { hash, sender: role, receiveName: built.receive_name, parameterHex: built.parameter_hex, outcome: undefined });
  const submissionId = await submitRaw(raw);
  console.log(`${step}: submitted ${submissionId} (${submissionId === hash ? 'matches' : 'DIFFERS FROM'} local hash)`);
  return recordFinal(step, hash);
}

export async function recordFinal(step, hash) {
  const final = await waitFinalized(hash);
  console.log(JSON.stringify(final));
  const saved = saveRecord(step, {
    outcome: final.outcome,
    rejectReason: final.rejectReason,
    blocks: final.blockHashes,
    costCcd: Number(final.cost) / 1e6,
    events: (final.trace ?? []).flatMap((t) => t.events ?? []),
    explorer: explorerTx(hash),
  });
  if (final.outcome !== 'success') throw new Error(`${step} finalized but rejected: ${JSON.stringify(final)}`);
  return saved;
}

// CIS-2 Mint event: tag 0xfe, token id length 0x08, then the u64 little-endian token id.
export function mintedTokenId(events) {
  const mint = events.find((e) => e.startsWith('fe08'));
  if (!mint) throw new Error(`no Mint event in ${JSON.stringify(events)}`);
  return Number(Buffer.from(mint.slice(4, 20), 'hex').readBigUInt64LE());
}

export async function badgeOf(tokenId) {
  return (await mcp('token_address', {
    contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: tokenId,
  })).token_address;
}

export async function readBack(tokenId, badge) {
  return {
    agent: await mcp('agent_by_token_address', { token_address: badge }),
    isActive: await mcp('is_active', { token_id: tokenId }),
    checkBadge: await checkBadge(badge),
  };
}

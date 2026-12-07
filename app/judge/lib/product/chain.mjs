// Concordium testnet writes for the product's own accounts, over the wallet proxy (HTTPS): account deployment, CCD
// transfers and CIS-8004 contract updates built by the hosted registry MCP. One queue per account in this process, so
// two writes from the same account get consecutive nonces; another process using the same account at the same moment
// gets its transaction refused by the chain (a nonce is used once), never a double spend.
import {
  AccountAddress, AccountTransactionType, buildBasicAccountSigner, buildSignedCredentialForExistingAccount, CcdAmount, ContractAddress,
  createCredentialPayload, DataBlob, ed25519, Energy, getAccountTransactionHash, getCredentialDeploymentTransactionHash, Parameter,
  ReceiveName, SequenceNumber, serializeAccountTransaction, signCredentialTransaction, signTransaction, TransactionExpiry,
} from '../../../spike/sdk.mjs';
import { proxy, proxyOk, sleep } from '../../../spike/lib.mjs';

export const CIS8004 = { index: 12802, subindex: 0 };

let globalContext;
export const globalOf = async () => (globalContext ??= (await proxyOk('/v0/global')).value);
let provider;
const providerOf = async () => (provider ??= (await proxyOk('/v1/ip_info')).find((p) => p.ipInfo.ipIdentity === 0));

export const accountFromKey = (signingKey, address) => ({
  address,
  signingKey,
  publicKey: Buffer.from(ed25519.getPublicKey(signingKey)).toString('hex'),
});

export async function balanceOf(address) {
  const { status, body } = await proxy(`/v2/accBalance/${address}`);
  if (status !== 200) throw new Error(`wallet proxy ${status}`);
  return body?.finalizedBalance ? BigInt(body.finalizedBalance.accountAmount) : null; // null: no such account
}

// Finalized outcome, or throws. A rejected transaction throws with the chain's reason.
export async function waitFinal(hash, { timeoutMs = 180_000, absentMs = 20_000 } = {}) {
  const start = Date.now();
  const deadline = start + timeoutMs;
  while (Date.now() < deadline) {
    const { body } = await proxy(`/v0/submissionStatus/${hash}`);
    if (body?.status === 'finalized') {
      if (body.outcome !== 'success') {
        const err = new Error(`rejected on chain: ${JSON.stringify(body.rejectReason ?? body.outcome).slice(0, 300)}`);
        err.final = body;
        throw err;
      }
      return body;
    }
    if (body?.status === 'absent' && Date.now() - start > absentMs) throw new Error(`${hash} is not on chain`);
    await sleep(1500);
  }
  throw new Error(`${hash} not finalized after ${timeoutMs} ms`);
}

// One queue per account: calls run one after another, and nonces count up locally past pending transactions.
const queues = new Map();
const lastNonce = new Map();
function queued(address, fn) {
  const prev = queues.get(address) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  queues.set(address, next.catch(() => {}));
  return next;
}
async function nextNonce(address) {
  const { nonce } = await proxyOk(`/v0/accNonce/${address}`);
  const local = lastNonce.get(address);
  const n = local !== undefined && BigInt(local) + 1n > BigInt(nonce) ? BigInt(local) + 1n : BigInt(nonce);
  lastNonce.set(address, n);
  return n;
}

export async function submitRaw(raw) {
  const sent = await proxy('/v0/submitRawTransaction', { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: raw });
  if (sent.status !== 200) throw new Error(`submitRawTransaction -> ${sent.status} ${JSON.stringify(sent.body).slice(0, 200)}`);
  return sent.body.submissionId;
}

async function sign(account, type, payload) {
  return queued(account.address, async () => {
    const nonce = await nextNonce(account.address);
    const transaction = {
      type,
      header: { sender: AccountAddress.fromBase58(account.address), nonce: SequenceNumber.create(nonce), expiry: TransactionExpiry.futureMinutes(10) },
      payload,
    };
    const signature = await signTransaction(transaction, buildBasicAccountSigner(account.signingKey));
    const hash = getAccountTransactionHash(transaction, signature);
    try {
      const id = await submitRaw(serializeAccountTransaction(transaction, signature));
      return id ?? hash;
    } catch (err) {
      lastNonce.delete(account.address); // re-read the chain's nonce next time
      throw err;
    }
  });
}

// `built` is a registry MCP build_* reply. Refuses anything but the testnet CIS-8004 contract. -> tx hash (submitted).
export function sendUpdate(account, built) {
  const { index, subindex } = built.contract_address;
  if (built.network !== 'testnet' || index !== CIS8004.index || subindex !== CIS8004.subindex) {
    throw new Error(`refusing to sign for ${built.network} <${index},${subindex}>`);
  }
  return sign(account, AccountTransactionType.Update, {
    amount: CcdAmount.zero(),
    address: ContractAddress.create(index, subindex),
    receiveName: ReceiveName.fromString(built.receive_name),
    message: Parameter.fromHexString(built.parameter_hex),
    maxContractExecutionEnergy: Energy.create(built.suggested_energy),
  });
}

export function sendTransfer(account, to, microCcd, memoHex) {
  const payload = { amount: CcdAmount.fromMicroCcd(BigInt(microCcd)), toAddress: AccountAddress.fromBase58(to) };
  if (memoHex) return sign(account, AccountTransactionType.TransferWithMemo, { ...payload, memo: new DataBlob(Buffer.from(memoHex, 'hex')) });
  return sign(account, AccountTransactionType.Transfer, payload);
}

// A new account from `identity` at credential index `credIndex`. Reveals no attribute. -> { address, credId, hash }.
export async function deployAccount(identity, credIndex) {
  const [global, ip] = await Promise.all([globalOf(), providerOf()]);
  const expiry = TransactionExpiry.futureMinutes(30);
  const payload = createCredentialPayload({
    ipInfo: ip.ipInfo, arsInfos: ip.arsInfos, globalContext: global, idObject: identity.idObject, revealedAttributes: [],
    seedAsHex: identity.seedHex, net: 'Testnet', identityIndex: 0, credNumber: credIndex,
  }, expiry);
  const credId = payload.unsignedCdi.credId;
  const address = identity.addressOf(credIndex, global);
  const signature = await signCredentialTransaction(payload, identity.signingKey(credIndex));
  const hash = getCredentialDeploymentTransactionHash(payload, [signature]);
  const contents = buildSignedCredentialForExistingAccount(payload.unsignedCdi, [signature]);
  const sent = await proxy('/v0/submitCredential', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ v: 0, value: { credential: { type: 'normal', contents }, messageExpiry: Number(expiry.expiryEpochSeconds) } }),
  });
  if (sent.status !== 200) throw new Error(`submitCredential -> ${sent.status} ${JSON.stringify(sent.body).slice(0, 200)}`);
  return { address, credId, hash: sent.body.submissionId ?? hash };
}

// The testnet faucet's one drop for a new account. -> tx hash (submitted).
export async function faucetDrop(address) {
  const drop = await proxy(`/v0/testnetGTUDrop/${address}`, { method: 'PUT' });
  if (drop.status !== 200 || !drop.body?.submissionId) throw new Error(`faucet -> ${drop.status} ${JSON.stringify(drop.body).slice(0, 200)}`);
  return drop.body.submissionId;
}

// CIS-2 Mint event: tag 0xfe, token id length 0x08, then the u64 little-endian token id.
export function mintedTokenId(final) {
  const events = (final.trace ?? []).flatMap((t) => t.events ?? []);
  const mint = events.find((e) => e.startsWith('fe08'));
  if (!mint) throw new Error('no Mint event in the register transaction');
  return Number(Buffer.from(mint.slice(4, 20), 'hex').readBigUInt64LE());
}

// The shop's side of an x402 payment on Concordium: a stock @x402/core facilitator with @x402/concordium's exact
// scheme, whose signer is the shop's own sponsor account. Chain access goes through the wallet proxy over HTTPS
// instead of gRPC (port 20000 is closed on some hosts); everything else is the packages' own code.
import { createHash } from 'node:crypto';
import {
  AccountAddress, buildBasicAccountSigner, Cbor, CborMemo, CcdAmount, ed25519, ExactConcordiumFacilitator, ExactConcordiumServer, Transaction,
  x402Facilitator, x402HTTPResourceServer, x402ResourceServer,
} from './sdk.mjs';
import { WALLET_PROXY } from './owner-lookup.mjs';
import { isAllowlistedToken, readTokenBalance, readTokenDecimals } from './plt.mjs';

export const NETWORK = 'ccd:4221332d34e1694168c2a0c0b3fd0f27'; // Concordium testnet

export async function proxy(path, { walletProxy = WALLET_PROXY, ...init } = {}) {
  const res = await fetch(`${walletProxy}${path}`, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function proxyOk(path, init) {
  const { status, body } = await proxy(path, init);
  if (status !== 200) throw new Error(`wallet proxy ${path} -> ${status} ${JSON.stringify(body).slice(0, 200)}`);
  return body;
}

export async function waitFinalized(hash, { timeoutMs = 180_000, every = 2000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const { body } = await proxy(`/v0/submissionStatus/${hash}`);
    if (body?.status === 'finalized') return body;
    await new Promise((r) => setTimeout(r, every));
  }
  throw new Error(`${hash} not finalized after ${timeoutMs} ms`);
}

export const accountOf = (signingKeyHex, address) => ({
  address,
  publicKey: Buffer.from(ed25519.getPublicKey(signingKeyHex)).toString('hex'),
  signer: buildBasicAccountSigner(signingKeyHex),
});

// The facilitator signer @x402/concordium expects, backed by the wallet proxy.
export function sponsorSigner({ address: sponsorAddress, signer }) {
  const confirmedKeys = new Map();
  return {
    getAddress: () => sponsorAddress,
    getNetwork: () => NETWORK,
    // The wallet proxy can list a key's accounts but not an account's keys, so the payer states its key. That stated
    // key is untrusted: only a key the chain lists for exactly this single-key account is used.
    async confirmSenderKey(address, publicKey) {
      if (!/^[0-9a-f]{64}$/.test(publicKey ?? '')) throw new Error('missing or malformed senderPublicKey');
      const accounts = await proxyOk(`/v0/keyAccounts/${publicKey}?onlySimple=y`);
      const match = accounts.find((a) => a.address === address);
      if (!match) throw new Error('senderPublicKey does not control the sender account');
      confirmedKeys.set(address, match);
    },
    async getAccountInfo(address) {
      const key = confirmedKeys.get(address);
      if (!key) throw new Error(`no confirmed key for ${address}`);
      const { finalizedBalance } = await proxyOk(`/v2/accBalance/${address}`);
      return {
        accountAddress: AccountAddress.fromBase58(address),
        accountNonce: BigInt(finalizedBalance.accountNonce),
        accountAmount: CcdAmount.fromMicroCcd(finalizedBalance.accountAtDisposal),
        accountThreshold: 1,
        accountCredentials: {
          [key.credential_index]: { value: { contents: { credentialPublicKeys: { threshold: 1, keys: { [key.key_index]: key.public_key } } } } },
        },
      };
    },
    async addSponsorSignature(tx) {
      return Transaction.toJSON(await Transaction.sponsor(Transaction.signableFromJSON(tx), signer));
    },
    // The same bytes the SDK's gRPC client sends as `rawBlockItem` for a sponsored (V1) transaction.
    async submitTransaction(signedTx) {
      const blockItem = Transaction.serializeBlockItem(Transaction.finalize(Transaction.signableFromJSON(signedTx)));
      const { status, body } = await proxy('/v0/submitRawTransaction', {
        method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: blockItem,
      });
      if (status !== 200) throw new Error(`submitRawTransaction -> ${status} ${JSON.stringify(body).slice(0, 200)}`);
      return body.submissionId ?? createHash('sha256').update(blockItem).digest('hex');
    },
    async waitForFinalization(txHash, timeoutMs) {
      const result = await waitFinalized(txHash, { timeoutMs });
      if (result.outcome !== 'success') throw new Error(`${txHash} failed on chain: ${JSON.stringify(result.rejectReason ?? result.outcome)}`);
      if (typeof result.tokenId === 'string' && result.tokenId !== '') {
        const amount = result.tokenAmount?.value;
        if (typeof amount !== 'string') throw new Error(`${txHash} token amount missing`);
        return { txHash, status: 'finalized', sender: result.sender, recipient: result.to, amount, asset: result.tokenId };
      }
      return { txHash, status: 'finalized', sender: result.sender, recipient: result.to, amount: result.amount, asset: 'CCD' };
    },
    getTokenBalance: (address, tokenId) => readTokenBalance(address, tokenId, { proxyOk }),
    getTokenDecimals: (tokenId) => readTokenDecimals(tokenId, { proxyOk }),
  };
}

const httpContext = (route, paymentHeader) => ({
  method: 'POST',
  path: route,
  adapter: {
    getHeader: (name) => (name.toLowerCase() === 'payment-signature' ? paymentHeader : undefined),
    getMethod: () => 'POST',
    getPath: () => route,
    getUrl: () => `https://shop.invalid${route}`,
    getAcceptHeader: () => 'application/json',
    getUserAgent: () => 'withheld-shop',
  },
});

// One x402 paywall for one order. `beforeSettle(context)` is the stock facilitator hook: return
// { abort: true, reason } to stop the shop's key from co-signing. `gate(tx)` runs right before the sponsor signature
// as a second guard and must throw to stop it.
export async function orderPaywall({ sponsor, route, amountMicroCcd, asset = 'CCD', payTo = sponsor.address, extra, description, beforeSettle, gate, onSubmitted }) {
  const base = sponsorSigner(sponsor);
  let sponsorSigHex = null;
  const signer = {
    ...base,
    async addSponsorSignature(tx) {
      await gate(tx);
      const signed = await base.addSponsorSignature(tx);
      sponsorSigHex = signed.signatures.sponsor?.[0]?.[0] ?? null;
      return signed;
    },
    async submitTransaction(tx) {
      const hash = await base.submitTransaction(tx);
      onSubmitted?.({ hash, sponsorSigHex });
      return hash;
    },
  };
  const facilitator = new x402Facilitator().register(NETWORK, new ExactConcordiumFacilitator({ signer }));
  facilitator.onBeforeSettle(beforeSettle);
  const withConfirmedKey = (step, refuse) => async (payment, requirements) => {
    try {
      const { signedTransaction, senderPublicKey } = payment.payload;
      await signer.confirmSenderKey(signedTransaction.header.sender, senderPublicKey);
    } catch (err) {
      return refuse(`sender_key_not_confirmed: ${err.message}`);
    }
    return facilitator[step](payment, requirements);
  };
  const server = new x402ResourceServer({
    getSupported: async () => facilitator.getSupported(),
    verify: withConfirmedKey('verify', (invalidReason) => ({ isValid: false, invalidReason })),
    settle: withConfirmedKey('settle', (errorReason) => ({ success: false, errorReason, transaction: '', network: NETWORK })),
  }).register(NETWORK, new ExactConcordiumServer());
  const http = new x402HTTPResourceServer(server, {
    [`POST ${route}`]: {
      accepts: { scheme: 'exact', network: NETWORK, payTo, price: { amount: String(amountMicroCcd), asset, extra } },
      description,
      mimeType: 'application/json',
    },
  });
  await http.initialize();
  return {
    request: (paymentHeader) => http.processHTTPRequest(httpContext(route, paymentHeader)),
    settle: (verified) => http.processSettlement(verified.paymentPayload, verified.paymentRequirements, verified.declaredExtensions, { request: httpContext(route) }),
    sponsorSigHex: () => sponsorSigHex,
  };
}

// The memo an agent signs into its payment: its agent ID, the shop and the order nonce, as a CBOR text string (how
// wallets and explorers show memos). The shop refuses a payment whose memo names another agent or order.
export const memoText = (agentId, shopKey, nonce) => `agent ${agentId} ${shopKey} ${nonce}`;
export function memoHex(agentId, shopKey, nonce) {
  const text = Buffer.from(memoText(agentId, shopKey, nonce), 'utf8');
  if (text.length > 255) throw new Error('memo too long');
  const head = text.length < 24 ? Buffer.from([0x60 + text.length]) : Buffer.from([0x78, text.length]);
  return Buffer.concat([head, text]).toString('hex');
}
// How the memo appears in an x402 Concordium payload (the SDK's DataBlob JSON): a u16 big-endian length, then the bytes.
export const memoJson = (agentId, shopKey, nonce) => {
  const memo = memoHex(agentId, shopKey, nonce);
  return (memo.length / 2).toString(16).padStart(4, '0') + memo;
};

// CCD: the memo is the transfer's DataBlob. A token: the same text, as the single transfer operation's CBOR memo.
// The token id is matched case-sensitively, which is stricter than the facilitator's own comparison.
export function paymentMemoOk(payload, { asset, agentId, shopKey, nonce }) {
  if (asset === 'CCD') return payload?.type === 'transferWithMemo' && payload.memo === memoJson(agentId, shopKey, nonce);
  if (!isAllowlistedToken(asset)) return false;
  if (payload?.type !== 'tokenUpdate' || payload.tokenId !== asset || typeof payload.operations !== 'string') return false;
  try {
    const ops = Cbor.decode(Cbor.fromJSON(payload.operations), 'TokenOperation[]');
    const transfer = Array.isArray(ops) && ops.length === 1 ? ops[0]?.transfer : undefined;
    return CborMemo.instanceOf(transfer?.memo) && CborMemo.parse(transfer.memo) === memoText(agentId, shopKey, nonce);
  } catch {
    return false;
  }
}

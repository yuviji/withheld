// Replaces the gRPC calls inside @x402/concordium with wallet-proxy HTTPS calls. Everything else is the package's own code.
// On a host where gRPC port 20000 is open, use the package's ExactConcordiumScheme and toConcordiumFacilitatorSigner instead.
import { createHash } from 'node:crypto';
import { ExactConcordiumScheme } from '@x402/concordium/exact/client';
import { AccountAddress, buildBasicAccountSigner, CcdAmount, SequenceNumber } from '@concordium/web-sdk';
import { Transaction } from '@concordium/web-sdk/transactions';
import { Cbor, CborAccountAddress, CborMemo, TokenAmount, TokenId, TokenOperationType } from '@concordium/web-sdk/plt';
import { ed25519 } from '@noble/curves/ed25519';
import { isAllowlistedToken, readTokenBalance, readTokenDecimals } from '../../packages/withheld-shop/src/plt.mjs';
import { proxy, proxyOk, waitFinalized } from './lib.mjs';
import { accountSigningKey, addressOf } from './registry.mjs';

export const NETWORK = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';
export const FACILITATOR_PORT = 4402;

export function loadAccount(role) {
  const signingKey = accountSigningKey(role);
  return {
    address: addressOf(role),
    publicKey: Buffer.from(ed25519.getPublicKey(signingKey)).toString('hex'),
    signer: buildBasicAccountSigner(signingKey),
  };
}

export class HttpsConcordiumScheme extends ExactConcordiumScheme {
  // `memoFor(requirements)` returns the memo to sign into a CCD payment. Without it the payment has none.
  constructor({ address, publicKey, signer }, memoFor) {
    super({ accountAddress: AccountAddress.fromBase58(address), signer });
    this.publicKey = publicKey;
    this.memoFor = memoFor;
  }

  buildCcdTransfer(payTo, amount) {
    if (!this.memo) return super.buildCcdTransfer(payTo, amount);
    return Transaction.transfer({ toAddress: AccountAddress.fromBase58(payTo), amount: CcdAmount.fromMicroCcd(amount) }, this.memo);
  }

  // The parent leaves the token memo empty. A shop memo is the same CBOR text a CCD payment carries.
  buildPltTransfer(payTo, amount, tokenId, decimals) {
    if (!this.memo) return super.buildPltTransfer(payTo, amount, tokenId, decimals);
    const text = Cbor.decode(Cbor.fromBuffer(this.memo.data));
    if (typeof text !== 'string') throw new Error('token payment memo is not a CBOR text string');
    const ops = [{
      [TokenOperationType.Transfer]: {
        amount: TokenAmount.create(BigInt(amount), decimals),
        recipient: CborAccountAddress.fromAccountAddress(AccountAddress.fromBase58(payTo)),
        memo: CborMemo.fromString(text),
      },
    }];
    return Transaction.tokenUpdate({ tokenId: TokenId.fromString(String(tokenId)), operations: Cbor.encode(ops) });
  }

  createGrpcClient() {
    return {
      getNextAccountNonce: async (address) => {
        const { nonce, allFinal } = await proxyOk(`/v0/accNonce/${address}`);
        return { nonce: SequenceNumber.create(nonce), allFinal };
      },
      getTokenInfo: async (tokenId) => {
        const id = typeof tokenId === 'string' ? tokenId : tokenId?.toString?.();
        if (!isAllowlistedToken(id)) throw new Error(`token ${id} is not allowlisted`);
        const decimals = await readTokenDecimals(id, { proxyOk });
        return { state: { decimals } };
      },
    };
  }

  // The wallet proxy can look up accounts by key but not keys by account, so the payer has to state its key.
  async createPaymentPayload(x402Version, requirements) {
    this.memo = this.memoFor?.(requirements);
    const result = await super.createPaymentPayload(x402Version, requirements);
    return { ...result, payload: { ...result.payload, senderPublicKey: this.publicKey } };
  }
}

export function httpsFacilitatorSigner({ address: sponsorAddress, signer }) {
  const confirmedKeys = new Map();
  return {
    getAddress: () => sponsorAddress,
    getNetwork: () => NETWORK,

    // The stated key is untrusted input. Only a key the chain lists for exactly this single-key account is used.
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
          [key.credential_index]: {
            value: { contents: { credentialPublicKeys: { threshold: 1, keys: { [key.key_index]: key.public_key } } } },
          },
        },
      };
    },

    async addSponsorSignature(tx) {
      return Transaction.toJSON(await Transaction.sponsor(Transaction.signableFromJSON(tx), signer));
    },

    // Same bytes the SDK's gRPC client sends as `rawBlockItem` for a V1 transaction.
    async submitTransaction(signedTx) {
      const finalized = Transaction.finalize(Transaction.signableFromJSON(signedTx));
      const blockItem = Transaction.serializeBlockItem(finalized);
      // SDK 12.1.0's getAccountTransactionHash does not match the chain for V1 transactions; see 13-grpc-evidence.mjs.
      const localHash = createHash('sha256').update(blockItem).digest('hex');
      const { status, body } = await proxy('/v0/submitRawTransaction', {
        method: 'PUT',
        headers: { 'content-type': 'application/octet-stream' },
        body: blockItem,
      });
      console.log(`submitRawTransaction -> ${status} ${JSON.stringify(body)} (local hash ${localHash})`);
      if (status !== 200) throw new Error(`submitRawTransaction -> ${status} ${JSON.stringify(body)}`);
      return body.submissionId;
    },

    async waitForFinalization(txHash, timeoutMs) {
      const result = await waitFinalized(txHash, timeoutMs);
      console.log(`finalized: ${JSON.stringify(result)}`);
      if (result.outcome !== 'success') throw new Error(`${txHash} failed on chain: ${JSON.stringify(result)}`);
      if (typeof result.tokenId === 'string' && result.tokenId !== '') {
        const amount = result.tokenAmount?.value;
        if (typeof amount !== 'string') throw new Error(`${txHash} token amount missing`);
        return { txHash, status: 'finalized', sender: result.sender, recipient: result.to, amount, asset: result.tokenId };
      }
      return {
        txHash, status: 'finalized', sender: result.sender, recipient: result.to, amount: result.amount, asset: 'CCD',
      };
    },

    getTokenBalance: (address, tokenId) => readTokenBalance(address, tokenId, { proxyOk }),
    getTokenDecimals: (tokenId) => readTokenDecimals(tokenId, { proxyOk }),
  };
}

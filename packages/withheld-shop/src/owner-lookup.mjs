// Which account holds a proof's credential? The shop compares it with the agent's registry owner.
// First the gRPC node (getAccountInfo(credId)). Where gRPC can't connect, the wallet proxy: an account's address is the
// SHA-256 of the credential that created it, so a credential names one candidate account, and a credential ID is
// unique on chain, so if that account exists, this credential created it. Limit: it sees an account's first
// credential only; a credential added to an account later comes back as no answer. Either way a failed read is
// "not checked", never a pass.
import { createHash } from 'node:crypto';
import { AccountAddress, CredentialRegistrationId } from './sdk.mjs';

export const WALLET_PROXY = 'https://wallet-proxy.testnet.concordium.com';

export const accountCreatedBy = (credId) => AccountAddress.toBase58(
  AccountAddress.fromBuffer(createHash('sha256').update(Buffer.from(credId, 'hex')).digest()),
);

// -> address or undefined. Throws when the wallet proxy can't answer.
export async function proxyHolderOf(credId, { walletProxy = WALLET_PROXY, fetchImpl = fetch } = {}) {
  if (!/^[0-9a-f]{96}$/.test(credId)) return undefined;
  const address = accountCreatedBy(credId);
  const res = await fetchImpl(`${walletProxy}/v2/accBalance/${address}`, { signal: AbortSignal.timeout(10_000) });
  if (res.status !== 200) throw new Error(`wallet proxy ${res.status}`);
  const body = await res.json();
  return body?.finalizedBalance ? address : undefined;
}

// One gRPC channel kept open across lookups (gate 0c saw some reads take 1.8 to 4.2 s, so each is cut off).
async function grpcHolderLookup({ host, port, timeoutMs }) {
  const { ConcordiumGRPCNodeClient, credentials } = await import('@concordium/web-sdk/nodejs');
  let client;
  return {
    async holderOf(credId) {
      client ??= new ConcordiumGRPCNodeClient(host, port, credentials.createSsl(), { timeout: timeoutMs });
      const info = await client.getAccountInfo(CredentialRegistrationId.fromHexString(credId));
      return AccountAddress.toBase58(info.accountAddress);
    },
    close() {
      client?.client?._transport?.close?.(); // the SDK has no close(); guarded in case the field is renamed
      client = undefined;
    },
  };
}

// -> { holderOf(credId), close(), lastSource }.
export function ownerLookup({
  grpc = { host: process.env.GRPC_HOST ?? 'grpc.testnet.concordium.com', port: Number(process.env.GRPC_PORT ?? 20000), timeoutMs: 5000 },
  fallback = proxyHolderOf,
  retryGrpcAfterMs = 60_000,
  now = Date.now,
} = {}) {
  let node = null;
  let grpcFailedAt = -Infinity;
  const lookup = {
    lastSource: null,
    async holderOf(credId) {
      if (grpc && now() - grpcFailedAt > retryGrpcAfterMs) {
        try {
          node ??= await grpcHolderLookup(grpc);
          const holder = await node.holderOf(credId);
          lookup.lastSource = 'the gRPC node';
          return holder;
        } catch {
          node?.close();
          node = null;
          grpcFailedAt = now();
        }
      }
      const holder = await fallback(credId);
      lookup.lastSource = 'the wallet proxy (the account this credential created)';
      return holder;
    },
    close: () => node?.close(),
  };
  return lookup;
}

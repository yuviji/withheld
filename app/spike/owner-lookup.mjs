// Which account holds an account credential? One gRPC getAccountInfo(credId) on the public testnet node (gate 0c).
// gRPC fails from our development machine at the TLS handshake (RESULTS-gate0c-grpc.md), so callers must treat a throw as "not checked".
import { AccountAddress, CredentialRegistrationId } from '@concordium/web-sdk';
import { ConcordiumGRPCNodeClient, credentials } from '@concordium/web-sdk/nodejs';

// Returns { holderOf(credId) -> base58 address, close() }. One channel stays open across lookups;
// each lookup is cut off after `timeoutMs` (gate 0c saw 4 of 18 open-channel reads take 1.8 to 4.2 s).
export function grpcHolderLookup({
  host = process.env.GRPC_HOST ?? 'grpc.testnet.concordium.com',
  port = Number(process.env.GRPC_PORT ?? 20000),
  timeoutMs = 5000,
  connect = () => new ConcordiumGRPCNodeClient(host, port, credentials.createSsl(), { timeout: timeoutMs }),
} = {}) {
  let client;
  return {
    async holderOf(credId) {
      client ??= connect();
      const info = await client.getAccountInfo(CredentialRegistrationId.fromHexString(credId));
      return AccountAddress.toBase58(info.accountAddress);
    },
    close() {
      // Private on purpose: the SDK has no close(), and its transport's close() is the only way to end the open channel.
      // Guarded, so an SDK update that renames the field leaves the channel open instead of throwing.
      client?.client?._transport?.close?.();
      client = undefined;
    },
  };
}

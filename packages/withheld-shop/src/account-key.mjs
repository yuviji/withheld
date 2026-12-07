// An account's own public key, read from its on-chain credential (gRPC getAccountInfo): the key its transactions are
// signed with. The same key draws the account's hand everywhere, so one signer has one hand. A key never changes for a
// single-key account, so a read is kept for the life of the process; a failed read is not kept, and is never a guess.
import { AccountAddress } from './sdk.mjs';

const KEY = /^[0-9a-f]{64}$/;

// The Ed25519 key of an account with one credential and one key (hex), else null. `info` is getAccountInfo's answer.
export function keyOfAccount(info) {
  const credential = info?.accountCredentials?.[0]?.value?.contents;
  const keys = credential?.credentialPublicKeys;
  const verifyKey = keys?.keys?.[0]?.verifyKey;
  return keys?.threshold === 1 && Object.keys(keys.keys).length === 1 && KEY.test(verifyKey ?? '') ? verifyKey : null;
}

async function grpcAccountInfo({ host, port, timeoutMs }) {
  const { ConcordiumGRPCNodeClient, credentials } = await import('@concordium/web-sdk/nodejs');
  let client;
  return {
    async info(address) {
      client ??= new ConcordiumGRPCNodeClient(host, port, credentials.createSsl(), { timeout: timeoutMs });
      return client.getAccountInfo(AccountAddress.fromBase58(address));
    },
    close() {
      client?.client?._transport?.close?.();
      client = undefined;
    },
  };
}

// -> (address) => Promise<hex key | null>. Throws when the node can't answer. `info(address)` is injectable for tests.
export function accountKeyReader({
  node = { host: process.env.GRPC_HOST ?? 'grpc.testnet.concordium.com', port: Number(process.env.GRPC_PORT ?? 20000), timeoutMs: 5000 },
  info,
  cache = new Map(),
} = {}) {
  let channel;
  const read = info ?? (async (address) => (channel ??= await grpcAccountInfo(node)).info(address));
  return async function accountKey(address) {
    if (typeof address !== 'string' || address.length < 40) return null;
    if (cache.has(address)) return cache.get(address);
    const pending = Promise.resolve().then(() => read(address)).then(keyOfAccount);
    cache.set(address, pending); // one read for callers asking at the same time
    try {
      const key = await pending;
      cache.set(address, key);
      return key;
    } catch (err) {
      cache.delete(address);
      channel?.close();
      channel = undefined;
      throw err;
    }
  };
}

// One reader per process, shared by the shops and the owner API.
export const accountKey = accountKeyReader();

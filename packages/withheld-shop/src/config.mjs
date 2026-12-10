// Testnet and mainnet are separate configs. A mainnet shop reads the mainnet Agent Registry and does not
// inherit the testnet verifier, wallet proxy, x402 chain id or payment switch.
import { WALLET_PROXY } from './owner-lookup.mjs';
import { REGISTRY_MCP } from './registry.mjs';
import { NETWORK } from './x402.mjs';
import { IDENTITY_PROVIDER, VERIFIER } from './zk.mjs';

export const TESTNET_REGISTRY = { index: 12802, subindex: 0, standard: 'CIS-8004' };
export const MAINNET_REGISTRY = { index: 10082, subindex: 0, standard: 'CIS-8004' };

export const SHOP_NETWORKS = {
  testnet: {
    network: 'testnet',
    payments: true,
    chainId: NETWORK,
    registry: { url: REGISTRY_MCP, network: 'testnet', contract: TESTNET_REGISTRY },
    verifier: { url: VERIFIER, identityProvider: IDENTITY_PROVIDER },
    walletProxy: WALLET_PROXY,
  },
  mainnet: {
    network: 'mainnet',
    payments: false,
    chainId: null,
    registry: { url: REGISTRY_MCP, network: 'mainnet', contract: MAINNET_REGISTRY },
    verifier: { url: null, identityProvider: null },
    walletProxy: null,
  },
};

export function shopConfig({ network = 'testnet' } = {}) {
  const base = SHOP_NETWORKS[network];
  if (!base) throw new TypeError('network must be "testnet" or "mainnet"');
  return structuredClone(base);
}

export function configSeparated(config) {
  if (!config || (config.network !== 'testnet' && config.network !== 'mainnet')) return { ok: false, note: 'unknown network' };
  if (config.network === 'mainnet') {
    if (config.payments) return { ok: false, note: 'mainnet payments are not built' };
    if (config.chainId) {
      return { ok: false, note: config.chainId === NETWORK ? 'mainnet config carries the testnet x402 chain id' : 'mainnet config carries an x402 chain id' };
    }
    if (config.registry?.network !== 'mainnet') return { ok: false, note: 'registry network is not mainnet' };
    if (config.registry?.contract?.index !== MAINNET_REGISTRY.index) return { ok: false, note: 'registry contract is not the mainnet Agent Registry' };
    if (config.verifier?.url === VERIFIER) return { ok: false, note: 'verifier is the testnet verifier' };
    if (config.walletProxy === WALLET_PROXY) return { ok: false, note: 'wallet proxy is the testnet proxy' };
    return { ok: true, note: 'mainnet config does not reuse the testnet chain id, verifier, wallet proxy or registry contract' };
  }
  if (config.payments !== true) return { ok: false, note: 'testnet payments are off' };
  if (config.chainId !== NETWORK) return { ok: false, note: 'testnet config does not use the testnet x402 chain id' };
  if (config.registry?.network !== 'testnet') return { ok: false, note: 'testnet config reads another registry' };
  if (config.registry?.contract?.index === MAINNET_REGISTRY.index) return { ok: false, note: 'testnet config uses the mainnet registry contract' };
  if (config.verifier?.url && /mainnet/i.test(config.verifier.url)) return { ok: false, note: 'testnet config points at a mainnet verifier' };
  if (config.walletProxy === null) return { ok: false, note: 'testnet config has no wallet proxy' };
  return { ok: true, note: 'testnet endpoints are not the mainnet registry, and payments stay on the testnet chain id' };
}

// A reviewer checklist. `ready` stays false until mainnet payments, a production verifier and a KMS-held
// sponsor key exist. Those three are not implemented; the items say so.
export function mainnetReadiness({ config = shopConfig({ network: 'mainnet' }), features = {} } = {}) {
  const separated = configSeparated(config);
  const onMainnet = config?.network === 'mainnet' && config?.registry?.network === 'mainnet' && config?.registry?.contract?.index === MAINNET_REGISTRY.index;
  const items = [
    { id: 'config-separated', ready: separated.ok, blocking: true, note: separated.note },
    {
      id: 'registry', ready: onMainnet, blocking: true,
      note: 'Registry reads use CIS-8004 <10082,0> on mainnet. Testnet is <12802,0>. createShop({ network: "mainnet" }) already points reads there and does not build a transaction.',
    },
    {
      id: 'payments', ready: false, blocking: true,
      note: 'x402 payments and sponsor accounts on mainnet are not built. Checkout and pay refuse on mainnet. shopConfig leaves payments false and chainId null so the testnet chain id is not reused.',
    },
    {
      id: 'verifier', ready: false, blocking: true,
      note: 'The default verifier is Concordium’s hosted testnet verifier. Mainnet config leaves the verifier URL empty. A shop sets its own production verifier and identity providers when it has them.',
    },
    {
      id: 'sponsor-key', ready: false, blocking: true,
      note: 'The sponsor signing key is still a hex string in the shop process. Production wants one sponsor account per shop, the key in a cloud KMS or an HSM, and the existing 50 CCD floor.',
    },
    {
      id: 'grants', ready: features.grants === true, blocking: false,
      note: 'Pass a grant book to record issuance, expiry and revocation. Without one, a grant is an HMAC token that expires after 30 days. Taking it back early is the on-chain consent key only.',
    },
    {
      id: 'replay', ready: features.replay === true, blocking: false,
      note: 'Pass a replay guard to record used order nonces. Without one, the chain nonce stops the same signed payment, and a second signature of the same order can still settle.',
    },
    {
      id: 'windows', ready: features.windows === true, blocking: false,
      note: 'Pass a spending ledger and window caps for hour, day, week or month. The owner’s on-chain per-payment and per-day limit is a separate check and is unchanged.',
    },
  ];
  return { network: config?.network ?? null, ready: items.filter((item) => item.blocking).every((item) => item.ready), items };
}

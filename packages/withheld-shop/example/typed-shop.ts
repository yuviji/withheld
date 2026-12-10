import {
  configSeparated, createShop, grantBook, mainnetReadiness, memoryStore, registerShop, replayGuard, shopConfig, spendingLedger,
} from '../index.mjs';

registerShop({ key: 'eu-wine', name: 'EU wine', fact: 'age18' });

const store = memoryStore();
const config = shopConfig({ network: 'testnet' });
const separated = configSeparated(config);
const shop = createShop({
  key: 'eu-wine',
  catalog: [{ sku: 'red', name: 'House red', priceCcd: '12' }],
  sponsor: { address: 'sponsor-account', signingKey: 'ab'.repeat(32) },
  config,
  grants: grantBook({ store }),
  replay: replayGuard({ store }),
  spending: spendingLedger({ store, shop: 'eu-wine' }),
  windows: { hour: 20_000_000n, day: true },
});
const checklist = mainnetReadiness({ features: { grants: true, replay: true, windows: true } });

export const sample = { separated: separated.ok, ready: checklist.ready, key: shop.info().key, revoke: shop.revokeGrant };

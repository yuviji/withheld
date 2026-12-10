// A shop that is not one of the built-in three. One fact from the table, a catalog, and the opt-in records.
// Testnet only. The sponsor key is a test account you already hold. This file does not send a transaction.
//   SHOP_SPONSOR_ADDRESS=... SHOP_SPONSOR_KEY=... node example/any-shop.mjs
import http from 'node:http';
import {
  createShop, grantBook, mainnetReadiness, memoryStore, registerShop, replayGuard, shopConfig, shopHandler, spendingLedger,
} from '../index.mjs';

const address = process.env.SHOP_SPONSOR_ADDRESS;
const signingKey = process.env.SHOP_SPONSOR_KEY;
if (!address || !signingKey) {
  console.error('Set SHOP_SPONSOR_ADDRESS and SHOP_SPONSOR_KEY (a testnet account). Nothing was sent.');
  process.exit(1);
}

registerShop({ key: 'eu-wine', name: 'EU wine', fact: 'age18' });
const config = shopConfig({ network: 'testnet' });
const store = memoryStore();
const shop = createShop({
  key: 'eu-wine',
  catalog: [
    { sku: 'red-1', name: 'House red', priceCcd: '12' },
    { sku: 'white-1', name: 'House white', priceCcd: '9' },
  ],
  sponsor: { address, signingKey },
  config,
  grants: grantBook({ store }),
  replay: replayGuard({ store }),
  spending: spendingLedger({ store, shop: 'eu-wine' }),
  windows: { hour: 20_000_000n, day: true },
});

const checklist = mainnetReadiness({ features: { grants: true, replay: true, windows: true } });
console.log(JSON.stringify({ shop: shop.info().key, asks: shop.info().asks, mainnetReady: checklist.ready }, null, 2));

const routes = shopHandler(shop);
const port = Number(process.env.PORT ?? 4481);
http.createServer(async (req, res) => {
  if (!(await routes(req, res))) res.writeHead(404).end();
}).listen(port, () => console.log(`eu-wine on http://localhost:${port}/shops/eu-wine`));

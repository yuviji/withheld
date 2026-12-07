// A whole shop on Concordium testnet in one file: catalog, x402 checkout, the owner's one-time proof, and a sponsor
// key that co-signs an agent's payment only when every check passes.
//   SHOP_SPONSOR_ADDRESS=<testnet account> SHOP_SPONSOR_KEY=<its ed25519 signing key, hex> node example/server.mjs
// Then: curl localhost:4480/shops/wine/catalog
import http from 'node:http';
import { createShop, fileStore, shopHandler } from '../index.mjs';

const shop = createShop({
  key: 'wine', // the policy: "21 or older" (also 'rail' for EU/EEA residence, 'broker' for an existing customer)
  catalog: [
    { sku: 'red-1', name: 'House Red', priceCcd: '12' },
    { sku: 'white-1', name: 'House White', priceCcd: '9' },
  ],
  sponsor: { address: process.env.SHOP_SPONSOR_ADDRESS, signingKey: process.env.SHOP_SPONSOR_KEY },
  store: fileStore('./shop-data'), // grants, receipts, refusals, used orders
});

const routes = shopHandler(shop); // GET /shops/wine, /catalog, /receipts/:id; POST /checkout, /grants, /pay
http.createServer(async (req, res) => {
  if (!(await routes(req, res))) res.writeHead(404).end();
}).listen(Number(process.env.PORT ?? 4480), () => console.log(`shop on http://localhost:${process.env.PORT ?? 4480}/shops/wine`));

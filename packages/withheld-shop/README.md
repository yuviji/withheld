# withheld-shop

Shop middleware for Concordium testnet. An agent pays your shop over x402. Your shop's own sponsor account co-signs the payment and pays its fee, but only when all of these pass:

- **The owner's Concordium ID proof** of the one fact your shop needs ("21 or older", "lives in the EU/EEA", "already a customer"), checked at Concordium's hosted verifier and bound to your shop and this agent.
- **The Agent Registry** (CIS-8004): the agent is Active, it pays from its registered wallet, and the proof comes from the agent's registered owner.
- **The owner's consent**: the owner still lends that fact to your shop (an owner-only registry key).
- **The owner's spending limit**, per payment and per day (an owner-only registry key, summed against the wallet's transfers today).

If any check fails or can't run, the shop doesn't sign and the payment isn't sent. The response gives one plain reason, for example "Can’t prove 21 or older. The shop didn’t sign.". The owner proves once per agent: the shop seals that proof into a grant token the agent carries, and checks the proof at the verifier again on every payment.

**By default the shop keeps no state.** Orders and grants are HMAC-sealed tokens, receipts are read back from the chain by transaction hash, and the chain's nonce rule stops a signed payment from settling twice. It needs no database. A sponsor floor (default 50 CCD) refuses before anything signs when the sponsor account runs low. A shop that wants grant revocation, a list of used orders, or spending windows passes a store. See [Records a shop can keep](#records-a-shop-can-keep).

Not on npm (`"private": true`). Install it from this repository:

```
npm install /path/to/packages/withheld-shop
```

The package entry is `withheld-shop` with `index.d.mts` next to it (`npm run typecheck`). It runs on the stock `@x402/core` facilitator (the co-signer's verdict is an `onBeforeSettle` hook) with `@x402/concordium`'s exact scheme. Chain access goes over the wallet proxy (HTTPS), so it also works where gRPC port 20000 is closed.

## Run it

```
cd packages/withheld-shop && npm ci
SHOP_SPONSOR_ADDRESS=<testnet account> SHOP_SPONSOR_KEY=<its signing key, hex> node example/server.mjs
curl localhost:4480/shops/wine/catalog
```

The smallest shop:

```js
import http from 'node:http';
import { createShop, shopHandler } from 'withheld-shop'; // in this repo: '../index.mjs'

const shop = createShop({
  key: 'wine', // the policy: "21 or older" (also 'rail' for EU/EEA residence, 'broker' for an existing customer)
  catalog: [
    { sku: 'red-1', name: 'House Red', priceCcd: '12' },
    { sku: 'white-1', name: 'House White', priceCcd: '9' },
  ],
  sponsor: { address: process.env.SHOP_SPONSOR_ADDRESS, signingKey: process.env.SHOP_SPONSOR_KEY },
});

const routes = shopHandler(shop); // GET /shops/wine, /catalog, /receipts/:txHash; POST /checkout, /grants, /pay
http.createServer(async (req, res) => {
  if (!(await routes(req, res))) res.writeHead(404).end();
}).listen(4480);
```

The sponsor account needs test CCD for the fees (about 7.3 CCD per payment on Dec 6, 2026). The payment amount itself comes back to the same account.

## The flow an agent follows

1. `POST /shops/wine/checkout` `{ agentId, items: [{ sku, qty 1–3 }], grant? }` answers **402**, with x402's `PAYMENT-REQUIRED` header and a body holding `order` (a sealed order token, valid 10 minutes), `amountCcd`, and `proof: { needed, request? }`.
2. If `proof.needed`, the agent's owner answers `proof.request` once: their wallet's `requestVerifiablePresentation(request.challenge, request.credentialStatements)`, then `POST /shops/wine/grants` `{ agentId, request: request.token, presentation }`. The shop checks the proof at the verifier, its binding, the registry status and the owner, then answers with `grant.token`, which the agent keeps (30 days).
3. The agent signs the x402 payment with its registered wallet. The memo must be `agent <id> <shop> <order nonce>` (`memoHex`); the nonce is in the 402's `extra.orderNonce`. A shop that sets `token: 'EUDemo'` asks for that token instead of CCD, and the memo is the same text on the token transfer. Then the agent sends `POST /shops/wine/pay` `{ order, grant }` with the `PAYMENT-SIGNATURE` header.
4. The shop gives **200** with the receipt (tx hash, CCDExplorer link, sponsor fee) and x402's `PAYMENT-RESPONSE`, or **402/403/503** `{ line, checks }`, in which case nothing was signed or sent. `GET /shops/wine/receipts/<txHash>` reads a receipt back from the chain at any time.

## On-chain conventions it reads (owner-only CIS-8004 metadata on the agent)

| Key | Value | Absent |
| --- | --- | --- |
| `withheld.limit` | `"<CCD per payment>/<CCD per day>"`, e.g. `25/60` (kept short: the testnet registry rejects long values with `-7208`) | the shop refuses: no limit set |
| `withheld.consent.<shop>` | empty = lent, anything else = stopped | lent |

Only the agent's registry owner can write these. Gate 0 showed that the agent's wallet, an outsider and an approved operator are all rejected with `-7201`.

## Options (`createShop`)

`key` or `policy`, `catalog`, `sponsor`, `token` (omit to take CCD; `'EUDemo'` is the only allowlisted token), `secret` (seals tokens; derived from the sponsor key by default), `sponsorFloorCcd` (default `"50"`), `onRecord` (receives each receipt and refusal, if you want a log), and readers you can replace: `read` (registry), `verify` (verifier), `lookup` (credential → account), `consent`, `limits`, `spentToday`, `sponsorBalance`. `shopHandler(shop, { allow(route, ip) })` lets you rate-limit routes. `checkPayment` and `checkGrant` can also be used on their own. The store adapters (`fileStore`, `memoryStore`, `vercelBlobStore`, `upstashStore`) are there for a host that keeps its own records.

`network` is `'testnet'` (default) or `'mainnet'`. Mainnet reads the mainnet Agent Registry and refuses checkout and pay. `config` is a `shopConfig({ network })` value; it must name the same network, and a mainnet config cannot carry the testnet chain id, verifier or wallet proxy.

## Any shop

A shop is a key, a fact from `FACTS` and a catalog. `registerShop({ key, name, fact })` adds the policy. `example/any-shop.mjs` is an 18+ shop. `example/typed-shop.ts` is the same shape checked against `index.d.mts`.

```js
import { createShop, registerShop, shopHandler } from 'withheld-shop';

registerShop({ key: 'eu-wine', name: 'EU wine', fact: 'age18' });
const shop = createShop({
  key: 'eu-wine',
  catalog: [{ sku: 'red-1', name: 'House red', priceCcd: '12' }],
  sponsor: { address: process.env.SHOP_SPONSOR_ADDRESS, signingKey: process.env.SHOP_SPONSOR_KEY },
});
```

## Records a shop can keep

All three are off unless you pass them. The nine checks (payment, challenge, proof, binding, status, payer, owner, consent, limit) are the same either way.

| Option | What it adds |
| --- | --- |
| `grants: grantBook({ store })` | Records each grant. `POST /shops/<key>/grants/revoke` with `{ agentId, grant }` takes it back. A revoked or expired grant is refused before anything is signed. If the store can't be read, the shop doesn't sign. A grant issued before the book was turned on still works until it expires. |
| `grantTtlMs` | Shorter than 30 days. The co-signer still refuses at 30 days, so a longer value is rejected. |
| `replay: replayGuard({ store })` | The first time an order is accepted its nonce is stored. A second signature of that order is refused. If settle fails before a transaction is submitted, the nonce is released. |
| `spending` and `windows` | `spendingLedger({ store, shop })` plus `{ hour, day, week, month }` caps in atomic units. `day: true` uses the owner's on-chain per-day cap as a shop-local window, which closes the race where two servers both read "nothing spent today" off the chain. Hour, week and month are this shop's own totals. A refused window uses the limit check's sentence ("Over Agent N's limit of … an hour"). |

`example/server.mjs` wires all three when `SHOP_RECORDS=memory`. Redis (`store.count`) is the store that keeps the windows correct across processes. A file or memory store is one process.

`shopConfig` and `mainnetReadiness` are the checklist in [docs/path-to-production.md](../../docs/path-to-production.md). `mainnetReadiness().ready` is false: payments, a production verifier and a KMS-held sponsor key are not built.

## Limits, said plainly

- Refusing to co-sign stops the sponsored payment, not the wallet. An agent's key could still send a plain transfer, and a shop can't refuse an incoming transfer today.
- Proofs are checked at Concordium's hosted testnet verifier. Concordium also ships the verifier to run yourself.
- The owner check reads the credential's account over gRPC, falling back to the wallet proxy. The fallback sees an account's first credential only, which is the case for wallet-created accounts.
- A signed payment settles once because the chain uses each account nonce once. Without a replay guard the shop keeps no list of used orders, so a second signature of the same order can still settle.
- Whoever holds a grant token can present it, but only for that agent and shop, and a payment still needs the agent's wallet signature. Revocation, when the book is on, is the same: whoever holds the token can take it back. The on-chain consent key is still what only the owner can write.

`npm test` runs the unit tests on recorded testnet answers (no network).

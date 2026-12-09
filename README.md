# Withheld

An AI agent buys for you. The shop learns one fact about its owner (like "21 or older"), never the name. Concordium testnet.

<p align="center"><img src="design/readme/hero-animation.gif" width="100%" alt="The Withheld home page animation: the headline The shop needs one fact. Not your name. is written in, then a Wine shop receipt for 18 CCD appears beside it."></p>

<p align="center"><img src="design/readme/home-1440.png" width="100%" alt="The Withheld home page: the headline The shop needs one fact. Not your name., a Get started button, and a Wine shop receipt for 18 CCD."></p>

## Concordium vs. Withheld

| | |
| --- | --- |
| Concordium | Concordium ID and zero-knowledge proofs (Verify & Access, hosted verifier). Agent Registry (CIS-8004) and its hosted MCP. Agent Card and the Verified by Concordium badge. x402 on Concordium with sponsored transactions. |
| Withheld | The shop middleware ([packages/withheld-shop](packages/withheld-shop)) runs 9 checks before the shop's sponsor key co-signs. Owner consent per fact per shop, and spending limits, are registry metadata. The owner app. The agent, with a Grok planner ([app/judge/lib/product/grok-planner.mjs](app/judge/lib/product/grok-planner.mjs)). |

## How a purchase works

1. **Instruction.** The owner tells the agent what to buy, in plain words.
2. **Plan.** Grok plans the order from the instruction, the shop's catalog and the agent's limit. It is sent only those. The code checks every line against the catalog and the limit.
3. **402.** The shop answers `402 Payment Required` with the price and a one-time request for one fact, such as "21 or older".
4. **One proof.** The owner proves that fact once for that shop. Every other attribute stays hidden.
5. **Nine checks.** The agent signs the payment from its registered wallet. Before its key co-signs, the shop checks:
   - an x402 payment signed for this order
   - a one-time challenge from this shop
   - the proof is valid at Concordium's verifier
   - the proof was made for this shop and this agent
   - the Agent Registry shows the agent Active
   - the payer is the agent's registered wallet
   - the proof comes from the agent's registered owner
   - the owner still lends this fact to this shop (on-chain metadata)
   - the payment is within the owner's on-chain spending limit
6. **Co-sign or refuse.** If all nine pass, the shop's sponsor key co-signs, pays the network fee and submits. If any fails, the shop signs and submits nothing, and the agent gets one plain reason, for example "Can't prove 21 or older. The shop didn't sign."
7. **Receipt.** The shop reads the receipt back from the chain by transaction hash.

<p align="center"><img src="design/readme/receipt-1440.png" width="100%" alt="A Wine shop receipt for 18 CCD paid by Agent 1926 for Ridge Line Red 2019, signed by the agent and by the shop over 21 or older. Nothing else shared."></p>

<p align="center"><img src="design/readme/receipt-390.png" width="45%" alt="A Wine shop receipt page on a phone: Paid. 18 CCD, paid by Agent 1926 for Ridge Line Red 2019, signed by the agent and by the Wine shop over &quot;21 or older. Nothing else shared.&quot;"> <img src="design/readme/refusal-390.png" width="45%" alt="The Runs page on a phone, recorded run: Refused. Agent 1849, nothing sent. The shop&#39;s line reads &quot;Can&#39;t prove 21 or older. The shop didn&#39;t sign.&quot; Nothing was sent to testnet."></p>

## Live

https://withheld-omega.vercel.app

| Route | |
| --- | --- |
| `/` | Home |
| `/owner` | Account: connect a wallet, limits, what you share |
| `/shops` | Shops |
| `/shop/wine` | The wine shop |
| `/agent` | Agent console and activity |
| `/docs` | Docs for shops |
| `/judge` | One-button paid run and refused run |
| `POST /mcp` | MCP endpoint for agents |

Accepted purchase (Agent 1926, 18 CCD, shop paid the fee): https://ccdexplorer.io/testnet/transaction/6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d

<p align="center"><img src="design/readme/withheld-owner-1440.png" width="100%" alt="The Withheld owner page: Connect your wallet. Your Concordium ID stays in it. Shops get one fact."></p>

Wine bottle engravings were generated with Grok Imagine.

## Add a shop

The package `withheld-shop` is in [packages/withheld-shop](packages/withheld-shop). It is not on npm.

```js
import http from 'node:http';
import { createShop, shopHandler } from 'withheld-shop';

const shop = createShop({
  key: 'wine', // "21 or older"
  catalog: [{ sku: 'red-1', name: 'House Red', priceCcd: '12' }],
  sponsor: { address: process.env.SHOP_SPONSOR_ADDRESS, signingKey: process.env.SHOP_SPONSOR_KEY },
});

const routes = shopHandler(shop);
http.createServer(async (req, res) => {
  if (!(await routes(req, res))) res.writeHead(404).end();
}).listen(4480);
```

[Package README](packages/withheld-shop/README.md). [Docs](https://withheld-omega.vercel.app/docs).

## MCP tools

`POST /mcp` exposes these four tools:

- `read_shop_guide`: how to add a shop on this deploy. The same guidance as `/docs`, for an agent. This server holds no key.
- `list_facts`: the facts a shop on this deploy can ask for, each with the plain line it asks.
- `list_shops`: the shops on this deploy. `live` and `payments` are false when this deploy cannot sign for that shop.
- `create_shop`: list a shop from a name, one fact key from `list_facts`, and a catalog. The shop is stored and shown on `/shops`. It cannot take a payment: the result includes the unsigned next step, and this server does not sign.

## Run locally

You need Node 22 (and Python 3.12 for the planner tests). From a clean clone, no keys needed:

```
git clone https://github.com/yuviji/withheld.git && cd withheld
(cd app/spike && npm ci --ignore-scripts)
(cd packages/withheld-shop && npm ci --ignore-scripts && npm test)
(cd app/judge && npm test && node scripts/build-site.mjs)
(cd app/cosigner && npm test)
(cd app/judge && python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt pytest && python -m pytest -q tests)
node app/judge/dev-server.mjs   # http://127.0.0.1:4430
```

Without keys, the dev server serves every page and `/judge` shows recorded runs.

## Tests

`npm test` in `app/judge`, `packages/withheld-shop`, `app/cosigner`, and `app/web`. Planner: `(cd app/judge && python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt pytest && python -m pytest -q tests)`.

## Path to mainnet

- The shop's sponsor key sits in an environment variable. In production it belongs in a cloud KMS or an HSM. Each shop gets its own sponsor account with a small balance. The middleware already refuses to sign once that account falls under a 50 CCD floor.
- Real identity providers: the same proof request, answered from identities issued by Concordium's production identity providers. A shop can run Concordium's verifier itself instead of the hosted one.
- `network: 'mainnet'` is read-only today. It points registry checks at Concordium's mainnet Agent Registry (CIS-8004 contract `<10082,0>`). Payments and sponsor accounts on mainnet are not built.
- Token payments: a shop opts in with `token: 'EUDemo'` (the only allowlisted token) and then takes that token instead of CCD through the same x402 flow. A shop that does not set `token` takes CCD.
- More facts: the middleware already ships policies for EU/EEA residence and "already a customer" next to "21 or older".

Built for the Concordium Trusted Agents Hackathon (Encode Club). Not endorsed by Concordium or Encode Club.

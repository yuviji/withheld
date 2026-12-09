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

## Path to production

**Who buys first.** Age-gated and regulated sellers: wine and spirits, tobacco and vapes, cannabis where legal, betting, age-restricted tickets. Once AI agents shop for people, these sellers can't accept an agent's order without proof that a real, accountable adult is behind it, and today that means collecting ID scans, a liability they'd rather not hold. Withheld adds a privacy-preserving check at the agent's checkout: the one fact the shop needs, signed and checkable. Where law also requires an ID check at delivery (US vapes under the PACT Act, alcohol delivery), the shop keeps that step, and Withheld cuts the ID data it collects online. The fact is set per shop: 18 or older for EU and UK shops, 21 or older for US alcohol and tobacco.

**Why not a badge.** A registry badge says an agent exists. With Withheld the shop gets a zero-knowledge proof of a real fact about the agent's accountable owner, consented per shop and revocable on chain, and nine checks on every payment before the shop co-signs, covered by over 300 tests.

**What it refuses.** An owner who can't prove the fact, an agent that isn't active in the Agent Registry, consent the owner took back, an order over the owner's limit, and a sponsor account below its floor. The refusals are live on /judge.

**Getting traction.**
1. **A first pilot.** EU online wine sellers, using Concordium's mainnet Agent Registry (`<10082,0>`). Next after the hackathon: mainnet sponsor accounts and token payments, then Shopify and WooCommerce plugins so a shop adds the check in an afternoon.
2. **Meet agents where they are.** Shops are discoverable over MCP. List the server in MCP and agent directories and ship adapters for popular agent frameworks, so any agent can find a Withheld shop and hand its owner a one-tap approval.
3. **Owners set up once.** Verify once in the Concordium ID app, set a limit, then approve in one tap or let the agent buy within it. Consent can be taken back anytime.
4. **Two-sided network.** Every verified owner makes checkout instant at every shop, and every new shop gives owners another reason to verify. Concordium grants, co-marketing and identity-provider partnerships seed both sides.

**Expanding the product.** More facts (residence, not sanctioned, accredited investor, company registered), several facts in one checkout, subscriptions and recurring limits, refunds and disputes, business agents that buy for a company and prove the company instead of a person, and stablecoin payments next to CCD. Each new fact opens a new industry without changing how a shop integrates.

**As a company.** Shops pay per verified checkout through their cosigner, or a monthly plan for hosted verification, dashboards and compliance exports. Pricing gets set with the first pilot shops.

**Regulation is moving this way.** The European Commission's [age-verification blueprint](https://digital-strategy.ec.europa.eu/en/news/commission-makes-available-age-verification-blueprint) (July 2025, second version October 2025) lets a person prove they are over 18 without revealing anything else, is piloting in Denmark, France, Greece, Italy and Spain, and the Commission says it can extend to uses like buying alcohol. Withheld does the same for an AI agent's purchase.

**What we'd measure.** Live shops, verified owners, agent checkouts a month, and checkout completion against uploading an ID.

### On mainnet

- The shop's sponsor key sits in an environment variable. In production it belongs in a cloud KMS or an HSM. Each shop gets its own sponsor account with a small balance. The middleware already refuses to sign once that account falls under a 50 CCD floor.
- Real identity providers: the same proof request, answered from identities issued by Concordium's production identity providers. A shop can run Concordium's verifier itself instead of the hosted one.
- `network: 'mainnet'` is read-only today. It points registry checks at Concordium's mainnet Agent Registry (CIS-8004 contract `<10082,0>`). Payments and sponsor accounts on mainnet are not built.
- Token payments: a shop opts in with `token: 'EUDemo'` (the only allowlisted token) and then takes that token instead of CCD through the same x402 flow. A shop that does not set `token` takes CCD.
- More facts: the middleware already ships policies for EU/EEA residence and "already a customer" next to "21 or older".

Built for the Concordium Trusted Agents Hackathon (Encode Club). Not endorsed by Concordium or Encode Club.

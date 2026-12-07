# Withheld

**An AI agent buys for you. Its owner is identity-verified, and each shop learns the one fact it needs, like "21 or older". Never your name.**

The owner proves that fact with a Concordium zero-knowledge ID proof over attributes an identity provider signed. The shop's own key won't co-sign (sponsor) the agent's x402 payment until the proof checks out and comes from the account that registered the agent.

**Beyond a badge check.** A registry badge tells a shop that an agent exists and is Active. Withheld asks at checkout for one fact signed by an identity provider, and the proof must come from the agent's registered owner. The owner's consent to lend that fact to that shop lives on chain. The shop's sponsor key enforces all of it before any money moves.

![The Withheld landing page. Headline: "The shop needs one fact. Not your name." Beside it, a receipt from the Demo wine shop for 1.00 CCD paid by Agent 1799 on Sun, Dec 6. Two blue signatures sit on two lines: Agent 1799, with the Concordium badge and the badge string JyP9U26J…Ekefbm, and the Demo wine shop, whose line reads "21 or older. Name withheld." Below: "Fee 7.41 CCD, paid by the shop", a transaction hash, and links to CCDExplorer and CCDScan.](design/readme/01-landing.png)

## Try it

**https://withheld-omega.vercel.app**, on Concordium testnet. The shop is a Demo shop and every owner is a fictional test identity.

| Route | What you do there |
| --- | --- |
| `/owner` | Start as a demo owner (21 or older, or born 2008), create an agent, set its spending limit, answer a shop's question, stop lending a fact, revoke |
| `/agent` | The agent console: type an instruction ("buy a red under 20 CCD") and watch the agent plan and pay |
| `/shop/wine` | The Demo wine shop: its catalog, the one fact it asks for, and the x402 `402` an agent receives |
| `/docs` | Developer docs for shops: routes, the flow, the middleware |
| `/judge` | The earlier one-button page: a paid run and a refused proof, live on testnet |

![The agent console after "buy a red under 20 CCD". Agent 1897 narrates: it is buying Ridge Line Red 2019 at 18 CCD; the shop answered 402 and asked its owner one fact, 21 or older; the owner proved it; the agent signed 18 CCD from its registered wallet; the shop ran its 9 checks and co-signed as sponsor. Under "Bought.", a receipt with both blue signatures, "21 or older. Name withheld." and "Fee 7.34 CCD, paid by the shop." Below it, the table of 9 checks, every one "passes".](design/readme/02-agent-bought.png)

## How a purchase works

1. **Instruction.** The owner tells the agent what to buy, in plain words.
2. **Plan.** The agent plans the order with Grok (xAI). Grok sees the instruction, the shop's catalog and the agent's limit. It never sees who the owner is. Our code checks every line of the plan against the catalog and the limit.
3. **402.** The agent asks the shop to check out. The shop answers x402's `402 Payment Required` with the price and a one-time request for one fact, such as "21 or older".
4. **One proof.** The owner approves once for that shop. Their Concordium ID proof shows the fact and keeps every other attribute hidden.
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
7. **Receipt.** The shop reads the receipt back from the chain by transaction hash and links it to CCDExplorer.

**Owner controls.** A spending limit per payment and per day. A button to stop lending a fact to one shop: "Stop lending '21 or older' to this shop." And revoke. Each is an Agent Registry write that the owner alone can make, and the shop reads all three at every payment.

![The owner app for Agent 1898. Left: the demo owner (fictional test identity, 21 or older), the agent's blue signature, the official Verified by Concordium badge, "Active in the Agent Registry", its badge string, links to its Agent Card and its registration on CCDExplorer, and its wallet, limit of 20 CCD a payment and 40 CCD a day, and lending. Right: a card headed "Demo wine shop, 21 or older." with name, birth date, nationality and country of residence blacked out and the button "Stop lending '21 or older' to this shop."; an activity list of registry events with CCDExplorer links; spending-limit and fund controls; and "Revoke this agent".](design/readme/03-owner-app.png)

![The agent console for a demo owner born 2008. Grok planned Ridge Line Red 2019 at 18 CCD and never saw who the owner is. The shop asked for 21 or older and the result is "Not bought." The receipt is marked Refused: Agent 1909 never signed, the shop's line reads "Can't prove 21 or older. The shop didn't sign." and "Nothing was sent to testnet." The checks show the proof failing at Concordium's verifier and the shop stopping there.](design/readme/04-refused-born-2008.png)

## What ran on testnet

Real transactions from live runs of the product on Concordium testnet. The full runs, step by step, are in [`app/judge/E2E-RESULTS.md`](app/judge/E2E-RESULTS.md).

| What happened | Result | Transaction |
| --- | --- | --- |
| Agent 1899 registered by a demo owner (21 or older) | Registered in the Agent Registry, with a limit of 25 CCD a payment and 60 a day | [`a1104dd6…90ed`](https://ccdexplorer.io/testnet/transaction/a1104dd681a58b512f3430b49d20fafe886570a0f7cad575528e2782d5d390ed) |
| "buy a red under 20 CCD": Grok plans Ridge Line Red 2019, the owner proves 21 or older | **Accepted.** 18 CCD; the shop co-signed and paid the fee; the agent paid no fee | [`06d567f6…6e7a`](https://ccdexplorer.io/testnet/transaction/06d567f6273c31f771d1c80b1c90f76ec628316a86a98a615864da88998d6e7a) |
| The owner stops lending "21 or older" to the shop, then the agent tries again | **Refused.** Nothing sent | [`202e25de…9ea4`](https://ccdexplorer.io/testnet/transaction/202e25dee6049e43c8355722bccf9bb033452c0adfc25c095515b25aa16b9ea4) (the consent write) |
| The owner revokes Agent 1899, then the agent tries again | **Refused**: "Owner revoked this agent." Nothing sent | [`750c5532…43b9`](https://ccdexplorer.io/testnet/transaction/750c55324301b4c2cb1f0d362686f9b9c7e86a5697134d5bc6e574b352d143b9) (the revoke) |
| Agent 1901, owned by a fictional owner born 2008, tries the same purchase | **Refused at Concordium's verifier.** Nothing sent | [`9b13f60e…1160`](https://ccdexplorer.io/testnet/transaction/9b13f60e8892bf5b561cfeb4e4a4de49c63fa6b498e80abdcf209887dbeb1160) (its registration) |
| Agent 1915 buys a bottle at the Demo wine shop | **Accepted.** 18 CCD, sponsored by the shop | [`2d475706…2f38`](https://ccdexplorer.io/testnet/transaction/2d47570655988aa8bac53e726b5df3ac2fef060706853612deb1fdb89eb62f38) |
| Agent 1799 pays through the `/judge` page | **Accepted.** 1 CCD, sponsored by the shop | [`fbebbe42…0a23`](https://ccdexplorer.io/testnet/transaction/fbebbe42a54725a3bd84d80c8fb83a90f957938533a996d18487368cd4780a23) |

Each accepted payment's memo names the agent, the shop and a one-time order reference.

## Concordium components

| Component | How Withheld uses it |
| --- | --- |
| Concordium ID and identity providers | Demo owners and agents get accounts on identities issued by Concordium's Test Identity Provider (fictional attributes); a wallet owner brings their own. The owner proves one attribute fact, "21 or older", as a zero-knowledge verifiable presentation, checked at Concordium's hosted verifier. The shop also checks that the proof's credential belongs to the agent's registered owner. |
| Agent Registry (CIS-8004) | Owners register agents, bind each to its own wallet and revoke them on the testnet registry. The shop reads status, owner and wallet at every payment. The owner's consent per fact per shop (`withheld.consent.<shop>`) and spending limit (`withheld.limit`) are registry metadata that the owner alone can write. |
| ERC-8004 Agent Cards | Withheld serves each new agent's card at `/cards/<id>.json` and pins its SHA-256 on chain. The route refuses to serve bytes that don't hash to the pin. |
| Verified by Concordium badge | The owner app shows the official badge while the registry says Active and hides it once the agent is revoked. Receipts carry it for accepted payments, never for a refusal. |
| x402 with sponsored transactions | The agent signs an x402 payment from its registered wallet. The shop's sponsor key co-signs, pays the network fee and submits, so the agent pays no fee. The 9 checks run before that signature. |
| Concordium Wallet for Web | The owner app can sign in with a wallet's ID proof and hand every owner action to the wallet to sign. The server side and the exact transaction payloads are proven on testnet with a stand-in wallet that signs those payloads. The extension's own signing screens are not tested yet. |

## For developers

Any shop can run the check with [`packages/withheld-shop`](packages/withheld-shop/) (not published to npm). This is the whole example shop, [`example/server.mjs`](packages/withheld-shop/example/server.mjs):

```js
import http from 'node:http';
import { createShop, shopHandler } from 'withheld-shop'; // in this repo: '../index.mjs'

const shop = createShop({
  key: 'wine', // the policy: "21 or older" (also 'rail' for EU/EEA residence, 'broker' for an existing customer)
  catalog: [{ sku: 'red-1', name: 'House Red', priceCcd: '12' }],
  sponsor: { address: process.env.SHOP_SPONSOR_ADDRESS, signingKey: process.env.SHOP_SPONSOR_KEY },
});

const routes = shopHandler(shop); // GET /shops/wine, /catalog, /receipts/:txHash; POST /checkout, /grants, /pay
http.createServer(async (req, res) => {
  if (!(await routes(req, res))) res.writeHead(404).end();
}).listen(4480);
```

The shop keeps no database: orders and grants are sealed tokens, and it reads receipts back from the chain. Routes, the agent's flow and options: [`/docs`](https://withheld-omega.vercel.app/docs) and the [package README](packages/withheld-shop/README.md).

**Limits, said plainly.** Refusing to co-sign stops the sponsored payment, not the wallet: an agent's key could still send a plain transfer. Payments so far are in test CCD. Demo owners prove with a test key held on our server, and the app labels them "Demo: a test key proves for a fictional owner".

## Path to production

- **Hosted or self-hosted.** Shops that want a service get hosted middleware. Shops that hold their own sponsor key run the same package themselves, so no single service has to stay up for a shop to sell.
- **Token payments.** Accept a token instead of CCD through the same x402 flow. Not built yet.
- **Real identity providers on mainnet.** The same proof request, answered from identities issued by Concordium's production identity providers. A shop can run Concordium's verifier itself instead of the hosted one.
- **More facts.** The middleware already ships policies for EU/EEA residence and "already a customer" next to "21 or older".
- **Mainnet, read-only today.** The middleware takes `network: 'mainnet'`, which points its registry checks at Concordium's mainnet Agent Registry (CIS-8004 contract `<10082,0>`). [`/api/v1/networks`](https://withheld-omega.vercel.app/api/v1/networks) reads both registries live: the contract, the agent count and the latest block. It holds no key and sends no transaction. Payments and sponsor accounts on mainnet are the next step, not built.

## Run it locally

You need Node 22 (and Python 3.12 for the planner tests). From a clean clone, no keys needed:

```
git clone https://github.com/yuviji/withheld.git && cd withheld
(cd app/spike && npm ci --ignore-scripts)
(cd packages/withheld-shop && npm ci --ignore-scripts && npm test)
(cd app/judge && npm test && node scripts/build-site.mjs)
(cd app/cosigner && npm test)
(cd app/judge && pip install -r requirements.txt pytest && python -m pytest -q tests)
node app/judge/dev-server.mjs   # http://127.0.0.1:4430
```

Without keys, the dev server serves every page and `/judge` shows recorded runs. Live runs need fictional testnet identities kept outside the repo; see [`app/judge/DEPLOY.md`](app/judge/DEPLOY.md).

### What's in the repo

| Folder | What it holds |
| --- | --- |
| [`app/judge/`](app/judge/) | The deployed product: owner app, agent console, Demo wine shop, receipts and docs pages, the API, the Grok planner, Agent Cards, and the `/judge` page. Start with [`ARCHITECTURE.md`](app/judge/ARCHITECTURE.md) |
| [`packages/withheld-shop/`](packages/withheld-shop/) | The shop middleware: x402 checkout, the 9 checks, the sponsor co-signature |
| [`app/cosigner/`](app/cosigner/) | The co-signer check and its tests (re-exports the middleware) |
| [`app/spike/`](app/spike/) | Testnet scripts: identities, accounts, registry writes, and the records of each run |
| [`app/agent-card/`](app/agent-card/), [`app/web/`](app/web/) | The Agent Card builder, and the Dec 4 deposit app (runs locally, not deployed) |
| [`design/`](design/) | The design system, Concordium's brand kit, and the [README images](design/readme/MANIFEST.md) |

## Where it started (Dec 4)

The project began as a deposit check: a demo broker that co-signed an agent's deposit as long as the registry showed the agent Active. In that run the owner revoked Agent 1741, and the broker refused its next deposit. The registry shows Revoked for Agent 1741.

![A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: "Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction." Footer: "Concordium testnet. Demo broker."](design/readme/hero.png)

## The event

Built for the Concordium Trusted Agents Hackathon, run by Encode Club ([Concordium's announcement](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club), [Encode Club's programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon)).

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

# Withheld

**An AI agent buys for you. You, its owner, are identity-verified with Concordium, and each shop learns the one fact it needs, like "21 or older". Never your name.**

**What's Concordium's and what's ours.** Concordium provides the ID and its proof (Concordium ID, Verify & Access), the Agent Registry, the Agent Card and the Verified by Concordium badge, the hosted Agent Registry MCP, and x402 on Concordium. Withheld is the step between them: before a shop co-signs an agent's x402 payment, the owner's Concordium ID proof of one fact has to check out. The payment is in test CCD.

<p align="center"><img src="design/readme/01-receipt.png" width="461" alt="A receipt from the Demo wine shop for 18 CCD, paid by Agent 1926 on Mon, Dec 7, 12:46 AM PST, for Ridge Line Red 2019, 1 bottle. Two blue signatures sit side by side on two lines: Agent 1926, with the Concordium badge and the badge string JyP9WR6T…StYRCt, and the Demo wine shop, whose line reads &quot;21 or older. Name withheld.&quot; Below: &quot;Fee 7.30 CCD, paid by the shop.&quot;, the transaction hash 6725b25e…86d57d, and links to CCDExplorer and CCDScan."></p>

This is a recorded payment on Concordium testnet. Agent 1926 bought a bottle of Ridge Line Red 2019 from the Demo wine shop. The app draws each blue signature from the signer's own key.

The shop's own key co-signs (sponsors) the agent's x402 payment. Before it does, your Concordium zero-knowledge ID proof has to check out, and it has to come from the account that registered the agent.

**Beyond a badge check.** A registry badge tells a shop that an agent exists and is Active. Withheld asks at checkout for one fact signed by an identity provider, and the proof must come from the agent's registered owner. The owner's consent to lend that fact to that shop lives on chain. The shop's sponsor key won't sign until all of it checks out.

## Try it

**https://withheld-omega.vercel.app**, on Concordium testnet. The shop is a Demo shop and every owner is a fictional test identity.

| Route | What you do there |
| --- | --- |
| `/owner` | Account: balance, add funds, spending limits, what you share, activity |
| `/shops` | The shops |
| `/shop/wine` | The wine shop. Buying happens on this page |
| `/observe` | Activity log. `/agent` opens the same page |
| `/docs` | Developer docs for shops: routes, the flow, the middleware |
| `/judge` | The earlier one-button page: a paid run and a refused proof, live on testnet |

The same instruction, "buy a red under 20 CCD", from two demo owners. The agent explains its plan in the console: "Grok planned it from your words, the shop's list and my limit. It never saw who my owner is." Agent 1926's owner is 21 or older (its receipt is the one at the top); Agent 1965's was born 2008.

<p align="center"><img src="design/readme/02-bought.png" width="390" align="top" alt="The agent console on a phone, after the purchase: &quot;Bought. The shop ran its 9 checks, co-signed and paid the network fee.&quot; A receipt from the Demo wine shop for 18 CCD, paid by Agent 1926 on Mon, Dec 7, 12:46 AM PST, for Ridge Line Red 2019, 1 bottle. Agent 1926's blue signature with its Concordium badge, and the Demo wine shop's blue signature over &quot;21 or older. Name withheld.&quot; Then &quot;Fee 7.30 CCD, paid by the shop.&quot;, a transaction hash and explorer links. Below: &quot;All 9 checks passed.&quot;"> <img src="design/readme/04-refused.png" width="390" align="top" alt="The agent console for the owner born 2008, on a phone. &quot;Not bought.&quot; The receipt is marked Refused: Agent 1965, nothing sent, Mon, Dec 7, 5:39 AM PST. Agent 1965's line is empty: &quot;Never signed: the shop asks for the fact before any payment.&quot; The Demo wine shop's line reads &quot;Can't prove 21 or older. The shop didn't sign.&quot; and &quot;Nothing was sent to testnet.&quot; Below: &quot;The shop stopped at the proof (2 of its 9 checks ran).&quot; then the checks: &quot;Proof checked at Concordium's verifier: fails. Concordium's verifier rejected the proof: it doesn't show '21 or older'.&quot;, &quot;Proof made for this shop: not checked (no valid proof)&quot; and &quot;Agent Registry: Active: passes (Status read from the registry)&quot;."></p>

## How a purchase works

<p align="center"><img src="design/readme/05-bought.gif" width="360" alt="A 10-second silent recording of the agent console on Concordium testnet, Dec 6. Caption: &quot;Grok planned it. It never saw who the owner is.&quot; over the narration &quot;Buying Ridge Line Red 2019 at 18 CCD.&quot; Then &quot;Nine checks pass. Then the shop's key signs too.&quot; over &quot;Bought. The shop ran its 9 checks, co-signed and paid the network fee.&quot; and the checks, each &quot;passes&quot;. Then &quot;The shop sponsors the x402 payment.&quot; over the Demo wine shop's blue signature, &quot;21 or older. Name withheld.&quot; and &quot;Fee 7.32 CCD, paid by the shop. 2d475706…&quot;"></p>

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

<p align="center"><img src="design/readme/03-owner-agent.png" width="390" align="top" alt="The Withheld owner app on a phone, with a freshly created agent. &quot;Demo owner · Fictional test identity, 21 or older&quot;, its testnet account 3ySZbN2j…yRhwUz and balance 19,867.52 CCD. Below, Agent 1964: its blue signature, the official Verified by Concordium badge, &quot;Active in the Agent Registry&quot;, the badge string JyP9X8gkw39dvwy6piEBL, links to its Agent Card and its registration on CCDExplorer, and the button &quot;Tell Agent 1964 what to buy&quot;."> <img src="design/readme/03-owner-lending.png" width="390" align="top" alt="Below the button, the owner app's lending card, headed &quot;What you lend through Agent 1964&quot;: &quot;Demo wine shop. 21 or older.&quot; &quot;You prove it once for this agent, when the shop asks. The shop keeps the proof and checks it again on every payment, with the Agent Registry and your limits.&quot; Name, birth date, nationality and country of residence are blacked out. A button: &quot;Stop lending '21 or older' to this shop.&quot; Under the card, the agent's facts: wallet 3op6jDVy…sYiXNo, wallet balance 60.00 CCD, limit 25 CCD a payment and 60 CCD a day, &quot;Lending: Demo wine shop: lends '21 or older'&quot;."></p>

## What ran on testnet

Real transactions from live runs of the product on Concordium testnet. The top five rows come from one run on Dec 6, written up step by step in [`app/judge/E2E-RESULTS.md`](app/judge/E2E-RESULTS.md) with the other runs of that day. The rest are later runs, including the receipts in the screenshots above. Each link opens the transaction on CCDExplorer.

| What happened | Result | Transaction |
| --- | --- | --- |
| Agent 1899 registered by a demo owner (21 or older) | Registered in the Agent Registry, with a limit of 25 CCD a payment and 60 a day | [`a1104dd6…90ed`](https://ccdexplorer.io/testnet/transaction/a1104dd681a58b512f3430b49d20fafe886570a0f7cad575528e2782d5d390ed) |
| "buy a red under 20 CCD": Grok plans Ridge Line Red 2019, the owner proves 21 or older | **Accepted.** 18 CCD; the shop co-signed and paid the fee; the agent paid no fee | [`06d567f6…6e7a`](https://ccdexplorer.io/testnet/transaction/06d567f6273c31f771d1c80b1c90f76ec628316a86a98a615864da88998d6e7a) |
| The owner stops lending "21 or older" to the shop, then the agent tries again | **Refused.** Nothing sent | [`202e25de…9ea4`](https://ccdexplorer.io/testnet/transaction/202e25dee6049e43c8355722bccf9bb033452c0adfc25c095515b25aa16b9ea4) (the consent write) |
| The owner revokes Agent 1899, then the agent tries again | **Refused**: "Owner revoked this agent." Nothing sent | [`750c5532…43b9`](https://ccdexplorer.io/testnet/transaction/750c55324301b4c2cb1f0d362686f9b9c7e86a5697134d5bc6e574b352d143b9) (the revoke) |
| Agent 1901, owned by a fictional owner born 2008, tries the same purchase | **Refused at Concordium's verifier.** Nothing sent | [`9b13f60e…1160`](https://ccdexplorer.io/testnet/transaction/9b13f60e8892bf5b561cfeb4e4a4de49c63fa6b498e80abdcf209887dbeb1160) (its registration) |
| Agent 1915 buys a bottle at the Demo wine shop (the recording above) | **Accepted.** 18 CCD, sponsored by the shop | [`2d475706…2f38`](https://ccdexplorer.io/testnet/transaction/2d47570655988aa8bac53e726b5df3ac2fef060706853612deb1fdb89eb62f38) |
| Agent 1926 buys Ridge Line Red 2019 (the receipts above) | **Accepted.** 18 CCD; the shop co-signed and paid the 7.30 CCD fee | [`6725b25e…d57d`](https://ccdexplorer.io/testnet/transaction/6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d) |
| Agent 1965, owner born 2008, tries the same purchase (the refusal above) | **Refused at Concordium's verifier.** Nothing sent | [`bab700e4…c510`](https://ccdexplorer.io/testnet/transaction/bab700e449ca4c5e90a8f1905d3e27a2952f8dea95248809e0350d6059d8c510) (its registration) |
| Agent 1799 pays through the `/judge` page | **Accepted.** 1 CCD, sponsored by the shop | [`fbebbe42…0a23`](https://ccdexplorer.io/testnet/transaction/fbebbe42a54725a3bd84d80c8fb83a90f957938533a996d18487368cd4780a23) |

Each accepted payment's memo names the agent, the shop and a one-time order reference.

## Concordium components

| Component | How Withheld uses it |
| --- | --- |
| Concordium ID and identity providers | Demo owners and agents get accounts on identities issued by Concordium's Test Identity Provider (fictional attributes); a wallet owner brings their own. The owner proves one attribute fact, "21 or older", as a zero-knowledge verifiable presentation, checked at Concordium's hosted verifier. The shop also checks that the proof's credential belongs to the agent's registered owner. |
| Verify & Access | Concordium's name for a proof of one fact. The owner proves that fact as a zero-knowledge proof, checked at Concordium's hosted verifier, on testnet. |
| Verify & Pay | Concordium's name for checking identity and paying in one step. Its AI-agent version is on Concordium's roadmap for January 2027. Withheld does that check-then-pay shape today on testnet: the check, then an x402 payment co-signed by the shop, in test CCD. |
| Agent Registry (CIS-8004) | Owners register agents, bind each to its own wallet and revoke them on the testnet registry. The shop reads status, owner and wallet at every payment. The owner's consent per fact per shop (`withheld.consent.<shop>`) and spending limit (`withheld.limit`) are registry metadata that the owner alone can write. |
| Agent Registry MCP (hosted) | Concordium's server. The shop's registry reads (status, owner, wallet, consent, spending limit) go through it at `agent-registry-mcp.concordium.com/mcp` ([`registry.mjs`](packages/withheld-shop/src/registry.mjs)). `/api/v1/networks` reads the testnet and mainnet registries through it too. It holds no key and sends no transaction. |
| Agent Card and Verified by Concordium badge | Each agent's card is served at `/cards/<id>.json` with its SHA-256 pinned on chain. The route refuses to serve bytes that don't hash to the pin. The owner app shows the official badge with its badge string while the registry says Active, and hides it once the agent is revoked. Accepted receipts show the same pair. |
| x402 with sponsored transactions | The agent signs an x402 payment from its registered wallet. The shop's sponsor key co-signs, pays the network fee and submits, so the agent pays no fee. The 9 checks run before that signature. |
| Concordium Wallet for Web | The owner app can sign in with a wallet's ID proof and hand every owner action to the wallet to sign. The server side and the exact transaction payloads are proven on testnet with a stand-in wallet that signs those payloads. The extension's own signing screens are not tested yet. |

## For developers

Any shop can run the check with [`packages/withheld-shop`](packages/withheld-shop/) (not published to npm). Trimmed from the example shop, [`example/server.mjs`](packages/withheld-shop/example/server.mjs):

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

- **Who adopts it.** Online sellers of age-restricted goods, such as wine and spirits, once agents place orders with them. They need to know the buyer is of age, not the buyer's name. That is the Demo wine shop's policy. We have no customers or pilots yet.
- **Who pays the fee.** The shop pays the network fee on every payment it sponsors. Concordium prices a transaction's energy in euros and converts it to CCD at an oracle's CCD/EUR rate, so the fee stays stable in euros. Its Governance Committee can change the euro price with at least a month's notice ([Concordium docs, "Transaction fees"](https://docs.concordium.com/en/mainnet/learn/transactions/transaction-fees.html), read Dec 7, 2026). The receipts above show a testnet fee of about 7.3 CCD. We haven't priced a sponsored payment on mainnet yet.
- **The sponsor key.** In this demo the shop's key sits in an environment variable. In production it belongs in managed key storage (a cloud KMS or an HSM). Each shop gets its own sponsor account with a small balance, and the middleware already refuses to sign once that account falls under a 50 CCD floor.
- **Hosted or self-hosted.** Shops that want a service get hosted middleware. Shops that hold their own sponsor key run the same package themselves, so no single service has to stay up for a shop to sell.
- **Token payments.** A shop opts in with `token: 'EUDemo'` (the only allowlisted token) and then takes that token instead of CCD through the same x402 flow. The proof, the registry, consent and the limit run on that payment. A shop that does not set `token` takes CCD.
- **Real identity providers on mainnet.** The same proof request, answered from identities issued by Concordium's production identity providers. A shop can run Concordium's verifier itself instead of the hosted one.
- **More facts.** The middleware already ships policies for EU/EEA residence and "already a customer" next to "21 or older".
- **Mainnet, read-only today.** The middleware takes `network: 'mainnet'`, which points its registry checks at Concordium's mainnet Agent Registry (CIS-8004 contract `<10082,0>`). [`/api/v1/networks`](https://withheld-omega.vercel.app/api/v1/networks) reads both registries live through the hosted Agent Registry MCP: the contract, the agent count and the latest block (code: [`networks.mjs`](app/judge/lib/product/networks.mjs)). It holds no key and sends no transaction. Payments and sponsor accounts on mainnet are the next step, not built.

## Run it locally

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

![A pink deposit slip headed "The AI signed. The broker didn't." for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: "Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction." Footer: "Concordium testnet. Demo broker."](design/readme/hero.png)

## The event

Built for the Concordium Trusted Agents Hackathon, run by Encode Club ([Concordium's announcement](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club), [Encode Club's programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon)).

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

# Same Hands, scope v2: from a deposit check to the second signature on every AI agent payment

Jony, scope pass `scope-v2`, Sat Dec 5, 2026 (America/Los_Angeles). Asked for by Yuvraj at 5:08 and 5:09 PM PT (`/workspace/claude-leads/prompts/notes-trusted-agents.md`, "TOP PRIORITY — SCOPE EXPANSION" and "CLARIFICATION"). This is a proposal. The lead builds the recommended scope next session, and Farmer passes on any change Yuvraj asks for.

Labels: **[V]** I opened the source or queried the live chain myself. **[V-sweep]** a research agent opened it tonight (Dec 5, about 6–8 PM PT); raw files are in `/tmp/rivals/` and `/tmp/sh-research-dec5/`. **[2nd]** it comes from our older research files and wasn't checked again. **[J]** judgement.

## 0. On one screen

| | |
| --- | --- |
| **New pitch** | **Same Hands puts a second signature on every AI agent payment: a shared facilitator on Concordium, which any merchant plugs in with one URL, co-signs only while a verified human still stands behind the agent (for a bank or broker, a customer it already knows).** |
| **Why it's big** | Card payments are authorised every time: someone can still say no. An x402 payment from an AI agent has no one to say no once it's signed. On Concordium a sponsored payment can't settle without a second signature, so whoever signs second decides. Same Hands is that second signer, and it checks the human first. It isn't one broker's check any more. Every merchant on the network shares it. |
| **Recommended scope** | **B, "Know the hands".** One hosted Same Hands facilitator. Three merchants on it with two policies: "any verified human" for an API and a shop, "our own customers only" for a broker. A customer is onboarded once, by a proof from their Concordium ID. The owner can pause and resume (reversible, written to the registry) as well as revoke. The refusal-slip family, a slip roll, a phone page for the owner, and a public demo on Yuvraj's Vercel. |
| **What's cut** | Owner spending caps and merchant allow-lists (half the field already has them, see §3), judges creating their own agents, VCHF and token payments (unless VNX's tokens arrive), publishing to npm, A2A, escrow and locks, mainnet, and any metrics dashboard. |
| **Name** | **Same Hands stays and fits better.** The check is literally "is this agent still in the same hands?" Flag: a rival entry is called **QHands** ("Accountable hands for AI agents"). It's not the same name, but the metaphor overlaps. Yuvraj's call; we rename nothing. |
| **Hero** | **The slip stays the hero.** The approved refused slip ("The AI signed. The broker didn't.") becomes the first of a family: the same slip, printed by any merchant on the network, with one reason each. |

## 1. Why the current concept reads small

Yuvraj is right, and the reason is structural. [J]

1. **The user is one job title in one country.** "A deposit check for brokers whose clients pay through AI agents" makes a judge picture a compliance officer at a FINMA-supervised broker before they can care. Simon picked that wedge on Dec 4 to escape the crowded badge-check pattern. It worked as an escape. It doesn't work as the headline.
2. **It's a check inside one server.** Our broker is merchant, checker and sponsor in one process on localhost. No other merchant can use it, so "path to production" reads as "every broker builds its own".
3. **It shows one control, and that control can't be undone.** Revoke is permanent and burns the agent. A demo where every take costs an agent can't be handed to a judge.

What's proven stays as the foundation: real agents, real x402 payments with a sponsored fee, six live registry checks, owner = client on file, the wallet binding, a revoke followed by a refused payment (3 of 3 timed runs), and a slip that passed design review at 27/27.

## 2. What the judges reward

Checked again tonight: no change since Dec 4 [V-sweep]. Rendered from the [Encode page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon), which matches the Dec 4 snapshot line for line:

| Criterion | Exact wording | What it means for scope [J] |
| --- | --- | --- |
| Depth of integration | "how meaningfully the project uses Concordium identity, the Agent Registry and agent payments" | **Identity comes first in that sentence, and it's our thinnest piece today.** A customer onboarded by a Concordium ID proof makes identity carry weight. |
| A credible path to production | "a believable route from testnet build to mainnet and real users" | A facilitator merchants point at, which pays the fees and checks the human, is a business that can run on mainnet. A check built into one broker isn't. |
| It works | "a clear end-to-end demo of the core flow" | A URL a judge can open: pay, pause, refused, resume, paid. A live demo is now table stakes (§3). |
| Usefulness | "a real problem, solved for real people or agents" | Concordium's own Nov 25 article: "75% calling real-time revocation critical" (merchants), and "Cutting off the agent's wallet still happens in the application" [V-sweep]. Same Hands is that cut-off, shared across merchants. |

The page also says "Judged on depth of integration and a credible path to production". No weights, no tracks, no bonus prizes. Prizes are 1M CCD to each of the top three (about $2,057 each at CoinGecko's Dec 5 price, [2nd] `/workspace/hackathons/delta-2026-12-05.md`). The submission needs a description, a public repo, a video of up to 3 minutes, a CCDExplorer link and a path to production, by Wed Dec 9, 23:59 UTC.

**What the sponsor says it wants** [V-sweep]:
- "Four Questions a Shop Asks Before Selling to an AI Agent" ([Nov 25](https://www.concordium.com/article/four-questions-a-shop-asks-before-selling-to-an-ai-agent)): revocation "works at the registry today… any shop that checks sees it as revoked"; Protocol-Level Locks are "not yet live".
- Custody article ([Dec 1](https://www.concordium.com/article/ai-agent-custody-architecture)): verifiers should "Require the status to be Active" and "use finalised chain reads for anything that moves money". A revocation "does not reach the agent's servers or keys".
- Roadmap ([concordium.com/roadmap](https://www.concordium.com/roadmap)): "Account-Level Allow/Deny Lists" are 2027+. **Today a Concordium account can't turn away an incoming transfer.** A receiver can only refuse a sponsored payment by withholding its signature, which is what Same Hands does.
- Concordium's own framing ([Sep 23](https://www.concordium.com/article/concordium-x402-foundation)): "Visa's Trusted Agent Protocol, Mastercard's Agentic Tokens, and Google's AP2 each solve a piece of this at the application layer."

The 2025 Concordium winners (Proctora, VeriLoan, BlockBet) were each praised for pairing verified identity with privacy and compliance ([2nd] `research/event-brief.md` §5). Concordium's stated takeaway: "Privacy and compliance can thrive together without compromising usability."

## 3. The field (Dec 5)

A sweep of 155 Concordium repos pushed since Dec 1 [V-sweep] (140 created since Nov 1 match `concordium`; Simon counted 128 on Dec 4). **The field has moved since Dec 4.** Two patterns are now crowded:

**Owner-side controls are taken.** Pause or kill switch, spending caps counted on chain, allow-lists, budgets across shops:

| Entry | Leads with |
| --- | --- |
| [Cosignet](https://github.com/efeberk21/cosignet) | "Makes you the co-signer of every payment". Mandate in registry metadata, kill switch, cap from "real on-chain spending", checked before settlement. Says "no public Concordium x402 facilitator exists yet… A hosted facilitator running the same check is on the mainnet path." |
| [Signet](https://github.com/arome3/signet) | One budget enforced across many shops, with the chain as the counter. EUDemo token. |
| [Coin](https://github.com/Demiladepy/Coin) | "The tenth rule" at `/verify` and `/settle`: Stop button, cap, policy hash on chain. |
| [Fuse](https://github.com/danielamodu/fuse) | On-chain circuit-breaker contract (Active/Tripped/Killed), velocity caps, an MCP wrapper, its own embedded facilitator co-signing a token. Spec only, no README. |
| [Trustline](https://github.com/PrafullJ0shi/trustline) | Limits, allow-list and pause in a contract. 3 payments made, 7 refused. |
| [Countersign-CCD](https://github.com/Midwest-AI-Solutions/countersign-ccd) | The I-HITL study, VCHF, Face ID countersign over a cap, an agent with 0 CCD that "cannot unilaterally broadcast". VCHF is dry-run by default, with no tx link. |
| Xorv, MandateGate, Kuasa | Kill switch, daily cap, owner controls (from Dec 4). |

**The merchant's door is taken too, but only one merchant at a time.** Each of these runs its own facilitator, or hooks, inside its own app:

| Entry | Leads with |
| --- | --- |
| [Herald](https://github.com/levithefirst/herald) | A doorman: badge check, payer = agentWallet, checked three times, the last in `onBeforeSettle`. `herald-door` on npm, a one-click live run, refusal receipts. **Closest to us in mechanism.** |
| [Countersign (TheWeirdDee)](https://github.com/TheWeirdDee/countersign) | A site lets in, charges or blocks agents by their verified owner. Live. |
| [Decline Receipts](https://github.com/ardianreffa/decline-receipts-concordium) | Signed decline receipts, a live site and a video. Its facilitator is "hosted inside our app (not a service run by Concordium)". |
| [QHands](https://github.com/goat-dev8/qhands) | "Accountable hands for AI agents": live Vercel app, hosted MCP, an npm package, a 2:43 video. |
| [Kuasa](https://github.com/PugarHuda/kuasa), [Viale](https://github.com/neromtoobad/viale), [Cachet](https://github.com/Prashant-Mishra-12569/cachet), [PayOnce](https://github.com/mohamedwael201193/payonce) | Live demos, hosted MCP or A2A, EUDemo token payments, videos. |

Warrant's repo answers 404 today. [VerifiedCounterparty](https://github.com/onepolymath/verified-counterparty) still has settlement marked MOCKED (last push Nov 30).

**Table stakes now:** a live demo a judge can run without installing anything; refusal receipts (72 READMEs mention refusal and 63 mention receipts); pause, kill switch or caps; an npm package.

**Still open** (no public README has it) [V-sweep]:
1. **A shared, hosted facilitator that runs the agent checks, which a merchant adopts by changing its facilitator URL.** Cosignet and Tughra list it as roadmap. Every entry that co-signs does so inside its own app. (Coin says its hooks run around "Concordium's hosted facilitator". The x402 packages we use reference only `https://x402.org/facilitator` [V], and Decline Receipts and Cosignet both say no Concordium-run facilitator exists. Treat it as unconfirmed; the builder checks it in gate 0.)
2. **The receiver checks that the agent's owner is a customer it already knows.** Herald, Coin, Cosignet and Xorv check status and payer = wallet. None checks owner = customer on file. We already do.
3. **The sponsor's signature framed as the receiving business's approval.** Countersign-CCD frames its co-sign as the owner's Face ID.
4. **A measured revoke-to-refusal figure.** Herald says "up to 60 seconds". We have the approved sentence.
5. **A regulated receiver** (broker, exchange, bank) as a user. FINMA, 0 hits; Swiss, one (Countersign-CCD, as a merchant name).
6. **A document as the receipt.** No pay-in slip anywhere.

Scope B is built on 1, 2, 3, 5 and 6. Scope C, owner card controls, lands in the crowded half.

## 4. The bigger idea

### The insight

**Card payments have someone who can say no. Agent payments on open rails don't.**

- A card payment is authorised every time. The bank can refuse it in real time: card frozen, card cancelled, merchant blocked.
- An x402 payment from an AI agent settles once it's signed. If the owner revoked the agent, if a prompt injection is steering it, or if its key was copied, the money still moves.
- Card networks are bringing agents onto their side: Visa's Trusted Agent Protocol, Mastercard Agent Pay, Google's AP2 mandates, Stripe and OpenAI's ACP. They prove consent at issue time and keep revocation inside the issuer. Skyfire's KYAPay draft says outright: "This specification does not define a revocation mechanism"; "It does not prove the human remains in control" ([IETF draft -03](https://datatracker.ietf.org/doc/html/draft-skyfire-oauth-using-kyapay-tokens), [V-sweep]). On open rails, x402 carries payment and ERC-8004 carries discovery. Neither carries an accountable human or a way to revoke ([V-sweep], §2 of the sweep notes).

**On Concordium, the "no" can be built into the chain.** A sponsored transaction needs the payer's signature and the sponsor's, and the chain rejects it if either is missing ([docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html), [V] by Simon, `critique/simon-critique-r2.md` §3). In Concordium's x402 design, the facilitator is the sponsor. **Whoever signs second decides.** Same Hands is a facilitator that signs second only after it has checked the human. No second signature, no payment.

### What the second signer checks

| Question (Concordium's own, Nov 25) | Same Hands check | Concordium piece | Status |
| --- | --- | --- | --- |
| Who stands behind it? | The agent is Active right now. Its Agent Card matches its on-chain pin. The owner is a verified identity, never named to the merchant | Agent Registry (hosted MCP), ERC-8004 card, Verified by Concordium badge, Concordium ID | Built and proven |
| (for a regulated receiver) Is it our customer? | The agent's owner is a customer this business onboarded, by **one Concordium ID proof**, once. Nobody else learns who they are | Concordium ID, a zero-knowledge proof checked by Concordium's verifier | Owner = client on file is built. **The onboarding proof is new** (fallback: the owner account signs the business's challenge, Simon's gate 7) |
| Can it pay? | The payer is the agent's own registered wallet, no other Active agent shares that wallet, and the memo names the agent | x402, sponsored transactions, registry wallet | Built and proven |
| Is its owner still behind it right now? | The owner hasn't paused it (reversible, written to the registry) and hasn't revoked it (permanent) | Registry `setMetadata`, `revoke` | Revoke proven. **Pause is new** (gate 0) |

How much it can spend (caps, allow-lists) is deliberately left to the rivals who lead with it. It's the first thing to add after the hackathon, as a policy on the same facilitator.

### Two policies, one network

| Policy | For | What gets checked |
| --- | --- | --- |
| **Any verified human** | APIs, shops, data sellers | Active, not paused, card matches, payer = the agent's wallet, wallet not shared, memo |
| **Our customers only** | Brokers, exchanges, banks, anyone who has to know their customer | All of the above, plus: the owner is a customer this business onboarded by proof |

That's how the concept goes from niche to wide without throwing anything away: the broker isn't the product any more. It's the strictest policy on a shared network.

### Facts checked tonight that make this buildable

1. **x402 already has a slot for it.** A merchant's server calls a facilitator over HTTP (`HTTPFacilitatorClient({ url })` in `app/spike/11-resource-server.mjs`), and the facilitator holds the sponsor key (`app/spike/10-facilitator.mjs`). [V] A Same Hands facilitator runs the checks inside `/verify` and `/settle` before it signs. A merchant switches by changing that URL. Our six checks are already one function (`checkAgent` in `app/spike/deposit-checks.mjs`, 29 lines), and owner = client is one of them. [V]
2. **The registry stores data the owner writes, on chain.** The hosted Agent Registry MCP lists `build_set_metadata` ("Writes one on-chain metadata key/value for the agent", keys up to 64 characters), `get_metadata`, and `agent_history` (which covers `MetadataSet`, `Revoked` and `AgentWalletSet` events). [V] `tools/list` on `https://agent-registry-mcp.concordium.com/mcp`, Dec 5. So Pause needs no database of ours. **Not yet verified: that only the owner can write it.** That's gate 0. If anyone else can write it, Pause moves into the owner-pinned Agent Card, which only the owner can re-pin (`build_set_agent_uri` is sent by `OWNER` in `app/agent-card/pin-card.mjs`, [V]). Cosignet already keeps a mandate in registry metadata, so the mechanism is known to work.
3. **Pause makes a public demo affordable.** Revoke burns an agent (about 72 CCD of setup each). Pause and Resume are one owner transaction each, so a judge can stop the agent from their phone, watch the slip print refused, and resume it, without using anything up.

### Who it's for

- **Merchants who take x402 payments from agents** (APIs, shops, data sellers). They get paid only by agents a verified human still stands behind, by changing one URL, and they don't run a sponsor key themselves.
- **Businesses that have to know their customer** (brokers, exchanges, banks). Today they check a wallet once and then white-list it (FINMA's 2020 annual report describes exactly this, [2nd] `critique/simon-critique-r2.md` §4). An agent can be withdrawn on a Tuesday while its wallet stays white-listed. Same Hands asks on every payment. The broker from our current build becomes this policy's demo merchant.
- **People and companies who give an agent money.** The owner of an agent can pause it, resume it or revoke it from their phone, and every merchant on the network refuses its next payment.
- **Why a merchant would turn money away** (the first question a judge will ask): regulated receivers have to know whose wallet the money comes from. Merchants who accept money from an agent its owner had already withdrawn take the dispute and the compliance risk. And owners only fund agents they can stop, which is how card networks got merchants to honour declines. [J]

### Path to production

1. **Already on mainnet:** the Agent Registry and CIS-8, protocol 10 sponsored transactions ([2nd] Simon r2 §7).
2. **Run the facilitator as a service.** It already pays the network fee for every payment it co-signs, so a fee per co-signed payment is its business model, like the hosted x402 facilitators on other chains. Sponsor key in managed key storage. Our own node instead of the hosted MCP for finalised reads, as Concordium's custody article asks.
3. **Merchants don't change code.** Stock `@x402/core` middleware, with a different facilitator URL.
4. **Outside our code:** a real Identity Provider, a legal reading of "suitable technical means" before any regulated pilot, and VNX issuing VCHF on mainnet for franc deposits.
5. **First pilot:** one API merchant on the open policy and one regulated receiver on the customers-only policy, running beside its existing white list and reporting where they disagree.

### Honest limits (these stay in every version of the copy)

- **It protects every door that uses it, not the wallet.** Refusing to co-sign blocks the *sponsored* payment. An agent wallet that holds CCD can still send a plain transfer to a merchant that doesn't check. In production, a wallet holding only a token and no CCD can't pay a fee, so it can't move without some sponsor's signature. That narrows the gap without closing it, because another sponsor could co-sign.
- No protocol lock, no escrow, no spending limit claim. Protocol-Level Locks aren't on testnet.
- Testnet identities are fictional; say so on screen. "Private", never "unlinkable". Never "instant". Timing only in the approved sentence. "The registry shows Revoked", never "the card shows Revoked". No FINMA-approved, compliant or Swiss-regulated claim, and no implied customer or partner.
- Never write that Concordium runs or endorses the facilitator. It's ours, on Yuvraj's Vercel.

### Lines

- **Pitch:** the sentence in §0.
- **Concept line (reel end card, README subhead):** "No second signature, no payment."
- **Video hook:** "Cards can say no. AI agent payments can't. Until someone signs second."
- **Hero headline stays:** "The AI signed. The broker didn't." The family keeps the grammar, with the merchant's name and one reason each: "The AI signed. The shop didn't." / "Owner paused this agent at HH:MM CET." / "Not a customer of this broker."
- **Avoid:** "trust layer" (every rival says trust, and Visa's protocol is the "Trusted Agent" one), "decline" as a headline word (a rival is called Decline Receipts), "kill switch" (Xorv, Fuse), "co-signer of every payment" (Cosignet's line), "KYA" or "Know Your Agent" (Skyfire), "mandate" (AP2), "Trusted Agent Protocol", "Agent Pay".

## 5. Three scopes

All three keep the slip as the hero, keep everything already proven on testnet, and fit around work already in flight: the lead's app-e2e fixes (`app/web`, in progress), the refusal slips Yuvraj approved at 4:16 PM PT, the explainer reel (45–75 s), the #1799 take, the email rewrite, the Agent Card re-host and the pre-public cleanup. New code goes in new folders (`app/facilitator/`, `app/merchants/`), so `app/web` isn't disturbed.

Time available: about 88 hours from Sat 8 PM PT to the internal target, Wed Dec 9, noon PT. Builder, designer and critic run in parallel. Hours are work hours, not elapsed time. [J]

### Scope A: "One URL" (the shared facilitator, nothing else)

**Pitch:** Any x402 merchant on Concordium can stop taking money from AI agents whose human has withdrawn them, by changing one URL.

| Build | Who | Hours |
| --- | --- | --- |
| Same Hands facilitator: `/verify`, `/settle`, `/supported`, running `checkAgent` before the sponsor signature, with the agent id taken from the signed memo | builder | 6 |
| Two merchants on stock `@x402/core` middleware: a paid data API, plus the broker deposit moved onto the facilitator | builder | 4 |
| Refusal slips for the existing checks: revoked, wrong wallet, shared wallet, bad memo (already approved) | designer, builder | 8 |
| "Point your x402 server here" page | builder | 2 |
| Public demo on Vercel (read and pay; revoke only in the filmed take) | builder | 6 |

- **Builder ≈ 18 h, designer ≈ 6 h.** Low risk.
- **Weakness:** it's the merchant's-door pattern Herald, Decline Receipts and Countersign already show, with one structural difference (shared, by URL). Identity stays thin. Revoke is the only owner control, so the public demo can't show a refusal without burning an agent.

### Scope B: "Know the hands" (recommended)

**Pitch:** the sentence in §0.

Everything in A, plus:

| Build | Who | Hours |
| --- | --- | --- |
| **Gate 0 (first hour):** (1) `setMetadata` from the owner is accepted and from the agent's wallet rejected, one testnet transaction each; (2) whether Concordium runs a public x402 facilitator (if it does, the pitch says "a facilitator that checks the human" and drops "shared, first"). Record both in `app/spike/RESULTS-gate0.md` | builder | 1 |
| Policies on the facilitator: "any verified human" and "our customers only", set per merchant by the merchant's account | builder | 2 |
| Merchant 3: a shop, so the demo shows three merchants and both policies on one facilitator | builder | 2 |
| **Customer onboarding by proof:** the owner proves an attribute from their Concordium ID to the broker once (Bob's age and EU proof passed on Dec 4, `app/spike/14-zk-proof.mjs`), bound to the broker's challenge and the owner account. The broker records owner account → customer. Fallback if binding the proof fails by Sunday night: the owner account signs the broker's challenge, and we say so | builder | 8 |
| **Pause / Resume:** one registry metadata key (for example `samehands.paused`), written by the owner and read by the facilitator on every payment | builder | 4 |
| Owner page, phone first (390 px): Pause / Resume as the single primary action, Revoke behind a hold, the agent's slip roll underneath. Names the Concordium parts | designer, builder | 8 |
| Slip roll: every attempt as a slip (accepted with its transaction link, refused with its reason), with pause, resume and revoke from `agent_history` between them. A paper receipt roll, not a dashboard | designer, builder | 5 |
| Refusal slips for the new reasons: paused, not a customer of this broker. The same family as the approved slip, one reason line each | designer | 4 |
| Public demo on Yuvraj's Vercel: a judge picks one of the three merchants, the agent pays, the judge pauses it from their phone, the next slip prints refused, they resume, it pays. **Revoke stays off the public page.** Owner and sponsor keys are testnet only, in Vercel environment variables, never in git, behind a rate limit | builder | 8 |
| Two or three new filming agents (Active, own wallets, cards pinned), like #1799 | builder | 3 |
| Film, the 3-minute captioned silent cut, the explainer reel on the new pitch, a voiceover script for Yuvraj | designer | 10 |
| README and submission copy on the new pitch, with real screenshots from the deployed demo | designer | 3 |

- **Builder ≈ 46 h, designer ≈ 30 h.** Fits in parallel by Tue night, with Wed morning as buffer. [J]
- **Video (3 min):** 0:00 the refused slip. 0:05 "Cards can say no. AI agent payments can't." 0:15 one agent pays the data API and the shop: two slips signed, "any verified human". 0:40 it tries the broker: refused, "Not a customer of this broker." The owner onboards once with a Concordium ID proof (nothing shown to the shop). It pays: signed. 1:15 the owner pauses from their phone: refused at all three. Resume: paid. 1:45 the owner revokes, which is permanent: refused everywhere, with the approved timing sentence. 2:10 why Concordium (two signatures, the registry, identity) and the honest limits. 2:40 path to mainnet, then "No second signature, no payment."
- **Risks:** gate 0 (who can write metadata, and whether a public facilitator exists); binding the proof (with a fallback); the Vercel CLI isn't installed or signed in on this box (checked Dec 5), so it needs Yuvraj's one-time login or the public demo drops to a filmed localhost run; a facilitator on serverless functions waiting for finalisation; testnet hiccups during filming.
- **Why it beats A:** identity becomes load-bearing (the first word of the first criterion), the broker survives as a policy instead of being the whole concept, and the judge gets a demo they can stop and restart themselves.

### Scope C: "Card controls for AI agents" (owner side)

**Pitch:** Freeze your AI agent's spending from your phone, cap it, choose where it can pay, and every merchant on the network enforces it.

Everything in A, plus pause, a cap per payment, a daily cap counted from the wallet's public history (the wallet proxy returns every outgoing transfer with amount, destination and time: `GET /v1/accTransactions/<address>` showed #1799's 1 CCD `transferWithMemo` [V]), an allowed-merchant list, an owner page with rule presets, and refusal slips for over the cap, over the daily cap and merchant not allowed. Stretch: VCHF from a wallet with no CCD, and a pool of pre-made agents so judges can revoke their own.

- **Builder ≈ 55 h, designer ≈ 30 h.** Medium to high risk (rules, an agent pool, tokens).
- **Weakness:** this is exactly the crowded half of the field: Cosignet, Signet, Coin, Fuse, Trustline, Countersign-CCD, Xorv. Simon rejected a server-enforced cap on Dec 4 as "a skit" next to Warrant. It's also what Yuvraj listed first, so it's scored here honestly.

## 6. Critic scores

<!-- CRITIC -->

## 7. Recommendation and build plan

<!-- RECOMMENDATION -->

### Build order for the lead (scope B)

Everything reuses `app/spike/` (`checkAgent`, `mcp.mjs`, `registry.mjs`, `x402-https.mjs`, `deposit-memo.mjs`, `wallet-binding.mjs`, `14-zk-proof.mjs`). The owner page grows out of `app/web` once the e2e fixes have merged.

| When (PT) | Builder | Designer | Critic gate |
| --- | --- | --- | --- |
| **Sat night** | Finish the in-flight app-e2e fixes first (lead plan). Then gate 0. | The approved refusal-slip family (revoked, wrong wallet, shared wallet, bad memo), plus "paused" and "not a customer of this broker". | none |
| **Sun Dec 6** | `app/facilitator/`: `/verify`, `/settle`, `/supported`, the two policies, Pause read from the registry, one reason per refusal. Tests with stand-ins, plus one live run per refusal reason. `app/merchants/`: data API, shop, broker, each on stock `@x402/core` pointed at the facilitator. Start the onboarding proof; decide on the fallback by Sunday 10 PM. **Escalate the Vercel login to Yuvraj Sunday morning.** | Owner page, phone first, and merchant pages where the slip is the page (no shell around it). | Sun night: the slip family (anti-slop 27, one PNG per reason) |
| **Mon Dec 7** | Owner actions on chain (Pause/Resume via `setMetadata`, Revoke). Slip roll from our log plus `agent_history`. Vercel: one project, API routes for the facilitator, merchants and owner, keys in environment variables only, a rate limit, Revoke off the public page. Provision the filming agents. | Explainer reel storyboard on the new pitch. | Mon night: the end-to-end flow on the deployed URL, at 1440x900 and 390 px |
| **Tue Dec 8** | Live film runs. Fix what filming finds. Rival re-check. | Cut the 3-minute captioned silent video and the 45–75 s explainer reel. README rewrite with real screenshots. Voiceover script. | Tue night: video, reel and README (Simon's final gate via Farmer) |
| **Wed Dec 9, to noon** | Buffer, pre-public cleanup, `DISCLOSURE.md`. | Yuvraj records the voice. | Submission readiness |

**Stretch, in this order, only if B is merged and the deployed flow passes the critic by Mon 8 PM PT:** (1) a per-payment cap as a third policy, (2) token payments if VNX's VCHF arrives, (3) the CIS-8-linked agent paying. The agent pool for judges stays cut.

**What doesn't change:** the approved hero and twin and their conditions of use, the copy rules in `STATE.md` and `critique/CRITIC.md`, the timing sentence, the #1741 card rules, and no public action without Yuvraj.

## 8. Open questions for Yuvraj

1. **Approve scope B and the new pitch** (§0), or pick A or C.
2. **Vercel:** this box has no Vercel CLI and no login. A one-time `vercel login` on Yuvraj's account is needed for the public demo. Is it OK to store testnet-only owner and sponsor keys as Vercel environment variables? Without both, the demo stays local and filmed.
3. **README headline:** the current one ("A deposit check for brokers whose clients pay through AI agents") gets replaced by the new pitch. The broker stays, as the customers-only merchant.
4. **Name:** Same Hands stays. A rival entry is called QHands ("Accountable hands for AI agents"). Tell us if that worries you. We rename nothing without you.

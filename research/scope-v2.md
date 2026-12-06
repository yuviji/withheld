# Same Hands, scope v2: from a deposit check to the decline for AI agent payments

Jony, scope pass `scope-v2`, Sat Dec 5, 2026 (America/Los_Angeles). Asked for by Yuvraj at 5:08 and 5:09 PM PT (`/workspace/claude-leads/prompts/notes-trusted-agents.md`, "TOP PRIORITY — SCOPE EXPANSION" and "CLARIFICATION"). This is a proposal. The lead builds the recommended scope next session, and Farmer passes on any change Yuvraj asks for.

Labels: **[V]** I opened the source or queried the live chain myself. **[2nd]** it comes from our research files or a research agent's sweep, not checked again here. **[J]** judgement.

## 0. On one screen

| | |
| --- | --- |
| **New pitch** | **Same Hands brings the card decline to AI agent payments: a merchant co-signs an agent's payment only while a verified human still stands behind the agent and the payment fits that human's rules.** |
| **Why it's big** | Every card payment passes an authorisation step: the bank can decline it, a frozen card stops working, limits hold. A signed payment on open rails has nothing like that. Same Hands puts that step back for AI agents, and on Concordium the chain enforces it: a sponsored payment can't settle without the second signature. |
| **Recommended scope** | **B, "Card controls for AI agents".** A Same Hands x402 facilitator that any merchant switches to by changing one URL; the owner's rules stored on chain in the agent's registry record (pause, a cap per payment, a daily cap counted from the wallet's public history, allowed merchants); three demo merchants; the refusal-slip family; a phone page for the owner; a public demo on Yuvraj's Vercel. |
| **What's cut** | Judges creating their own agents, VCHF/token payments (unless VNX tokens arrive), the zero-knowledge eligibility proof (first stretch item), npm publishing, A2A, escrow and locks, mainnet, and any metrics dashboard. |
| **Name** | **Same Hands stays.** The question it asks still fits: is this payment still in the hands of the human who verified it? No rename needed. |
| **Hero** | **The slip stays the hero.** The approved refused slip (Agent 1741, "The AI signed. The broker didn't.") becomes the first of a family: one slip per decline reason, printed by any merchant on the network. |

## 1. Why the current concept reads small

Yuvraj is right, and the reason is structural, not cosmetic. [J]

1. **The user is one job title in one country.** "A deposit check for brokers whose clients pay through AI agents" asks a judge to picture a compliance officer at a FINMA-supervised broker before they can care. Simon picked that wedge on Dec 4 to escape the crowded badge-check pattern, and it worked as an escape. It doesn't work as the headline.
2. **The product is a single check inside one server.** Our broker is merchant, checker and sponsor in one process on localhost. No one else can use it, so "path to production" reads as "a broker would have to build this".
3. **It answers one of Concordium's four questions.** On Nov 29 Concordium asked what a merchant needs to know about an agent: "Who stands behind it? Is its owner eligible to buy? Can it pay? How much can it spend?" ([post](https://x.com/Concordium/status/2127010941875397058), [2nd] via `research/x-pulse.md`). We answer the first one well. We don't touch the fourth, which is the one people worry about.
4. **The owner has only one control, and it can't be undone.** A revoke is permanent and burns the agent. There is no pause, no limit and no list of allowed merchants, which is exactly what the sponsor's "$1,000" post asks for: "What's the one rule you'd never let it break?" ([post](https://x.com/Concordium/status/2127383638417482058), [2nd]).

What's proven stays as the foundation: real agents, real x402 payments with a sponsored fee, six live registry checks, a revoke followed by a refused payment (3 of 3 timed runs), the wallet binding, and a slip that passed design review at 27/27.

## 2. What the judges reward

Unchanged since Dec 4 unless section 3 says otherwise. Four criteria, no published weights ([Encode programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon), quoted in `research/event-brief.md` §2, [2nd]):

| Criterion | Exact wording | What it means for scope [J] |
| --- | --- | --- |
| Depth of integration | "how meaningfully the project uses Concordium identity, the Agent Registry and agent payments" | Each Concordium piece must do a job no other piece could do. Owner rules stored in the registry make the registry carry policy as well as status. |
| A credible path to production | "a believable route from testnet build to mainnet and real users" | A facilitator any x402 merchant can point at is a product with a route to mainnet. A check built into one broker is not. |
| It works | "a clear end-to-end demo of the core flow" | One flow, run live: pay, pause, declined, resume, paid. Better still, a URL a judge can open. |
| Usefulness | "a real problem, solved for real people or agents" | Everyone already understands a frozen card. Nobody has to learn what a Swiss broker does. |

The page stresses depth and path to production twice. Prizes are 1M CCD to each of the top three (about $2,057 each at CoinGecko's Dec 5 price, [2nd] `/workspace/hackathons/delta-2026-12-05.md`), and winners can pitch Concordium's grants programme, where "grants follow usage, not pitches" ([2nd]).

The 2025 Concordium winners (Proctora, VeriLoan) each named a specific problem and paired verification with privacy ([2nd] `event-brief.md` §5). The lesson isn't "stay niche". It's "make the problem concrete". A frozen card is concrete.

## 3. The field (Dec 5)

<!-- RIVALS: filled from the Dec 5 sweep -->

## 4. The bigger idea

### The insight

**Card payments have a decline. Agent payments on open rails don't.**

- With a card, every payment asks for authorisation. The bank can say no in real time: card frozen, limit reached, merchant blocked, card cancelled. People freeze cards from their banking app without thinking about it.
- With an x402 payment, the agent signs and the money moves. If the owner has revoked the agent, if a prompt injection is steering it, or if its key was copied, the payment still settles. Nobody can say no once the signature exists.
- Card networks are adding agents to their side of that line: Visa's Trusted Agent Protocol and Intelligent Commerce, Mastercard Agent Pay, and Stripe's signal that a verified agent acts for a real human ([2nd] `research/x-pulse.md`, "Adjacent competitors"). They start from a card account. Open rails have nothing like it yet.

**On Concordium, the decline can be built into the chain.** A sponsored transaction needs two signatures, the payer's and the sponsor's, and the chain rejects it if either is missing ([docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html), [V] by Simon, `critique/simon-critique-r2.md` §3). In x402 the sponsor is the facilitator or the merchant. Same Hands makes that second signature an authorisation: it is added only after a live check of the human behind the agent and the rules that human set. **No second signature, no payment.**

### Card controls, mapped to Concordium

| A bank card has | Same Hands has | Concordium piece |
| --- | --- | --- |
| A verified cardholder | A verified human behind each agent, never named to the merchant | Concordium ID, the Verified by Concordium badge |
| Authorisation on every payment | The facilitator checks before it co-signs | Sponsored transactions, x402 |
| Freeze and unfreeze in the app | **Pause / Resume**, one owner transaction each | Agent Registry metadata (`setMetadata`) |
| Cancel the card | **Revoke** (permanent) | Agent Registry `revoke` |
| A limit per payment, a daily limit | Rules the owner writes on chain. The daily cap is counted from the wallet's public payment history at **every** merchant, not only ours | Registry metadata, plus the wallet proxy's account history |
| Blocked merchant categories | A list of allowed merchants | Registry metadata |
| A receipt or decline slip | **The slip**: signed, or refused with one reason | Our approved design |
| A statement | The slip roll: every attempt, including refusals, next to the agent's on-chain history | Registry `agent_history`, transactions on CCDScan |

This answers three of Concordium's four questions in one co-signature: who stands behind it (registry and badge), can it pay (x402 and the wallet), and how much can it spend (the owner's rules). The fourth, whether the owner is eligible to buy, is the first stretch item (scope C).

### Two facts checked tonight that make this buildable

1. **The registry already stores owner-written data on chain.** The hosted Agent Registry MCP lists `build_set_metadata` ("Writes one on-chain metadata key/value for the agent", keys up to 64 characters), `get_metadata` and `agent_history` (which covers `MetadataSet`, `Revoked` and `AgentWalletSet` events). [V] `tools/list` on `https://agent-registry-mcp.concordium.com/mcp`, Dec 5 evening. So Pause and the rules need no server or database of ours: they are registry entries next to the agent's status. **Not yet verified: that only the owner (not the agent's wallet) can write them.** That is gate 0 below. If the contract lets anyone else write them, the rules move into the owner-pinned Agent Card, which only the owner can re-pin (`build_set_agent_uri` is sent by `OWNER` in `app/agent-card/pin-card.mjs`, [V]).
2. **Any merchant can count an agent's spending everywhere.** The public wallet proxy returns an account's transfers with amount, destination and time: `GET /v1/accTransactions/<address>` showed #1799's 1 CCD `transferWithMemo` to our broker. [V] Dec 5. So the daily cap counts every payment the wallet made, at any merchant, from the chain, not from our records.
3. **x402 already has a slot for this.** Merchants call a facilitator over HTTP (`HTTPFacilitatorClient({ url })` in `app/spike/11-resource-server.mjs`), and the facilitator holds the sponsor key (`app/spike/10-facilitator.mjs`). [V] A Same Hands facilitator runs our checks inside `/verify` and `/settle` before it signs. A merchant switches by changing that URL. Our six checks are already one function (`checkAgent` in `app/spike/deposit-checks.mjs`, 29 lines). [V]

### Who it's for

- **People and companies who give an AI agent money.** They get the card controls they already expect: freeze it from the phone, cap it, choose where it can pay.
- **Anyone who takes x402 payments from agents:** APIs, shops, brokers. They get paid only by agents whose human still stands behind them. Regulated ones (a Swiss broker, under FINMA's rule that a client's ownership of an outside wallet "must be proven using suitable technical means") get a check they already owe. The broker is still in the demo, now as one of three merchants and not the whole story.
- **Why a merchant would turn money away** (the first question a judge will ask): for the same reason card merchants honour declines. Owners only fund agents they can stop, so the network brings merchants customers. Regulated merchants have to know whose wallet the money comes from. And a payment from an agent its owner had already revoked is the one most likely to come back as a dispute or a compliance problem. [J]

### Honest limits (these stay in every version of the copy)

- **The rules hold wherever the check runs.** They bind payments that go through a Same Hands facilitator or a merchant that runs the check. They don't freeze the wallet: a wallet that holds CCD for fees can still pay a merchant that doesn't check. In production, a wallet holding only a token and no CCD can't pay any fee, so it can't move without some sponsor's signature (Simon's original gate 1 idea). That narrows the gap without closing it, because another sponsor could co-sign.
- No protocol lock, no escrow, no "limit" claim that isn't scoped to the network. Protocol-Level Locks aren't on testnet ([V] by Simon).
- Testnet identities are fictional. "Private", never "unlinkable". Never "instant". Timing only in the approved sentence. "The registry shows Revoked", never "the card shows Revoked". No FINMA-approved, compliant or Swiss-regulated claim, and no implied customer.

### Name and lines

- **Same Hands** still works, and the new concept gives it more to do: the money should only move while it's in the same hands the human verified.
- **Pitch:** the sentence in section 0.
- **Concept line (reel end card, README subhead):** "No second signature, no payment."
- **Hero headline stays:** "The AI signed. The broker didn't." The family repeats it with the merchant's name and one reason each: "The AI signed. The shop didn't." / "Owner paused this agent at HH:MM CET."
- Rejected framings: "trust layer for agent payments" (every rival says trust, and Visa's protocol is called "Trusted Agent"), "agent firewall", "kill switch" (Xorv leads with it, per Simon's r2 §2).

## 5. Three scopes

All three keep the slip as the hero, keep everything already proven on testnet, and fit around work already in flight: the lead's app-e2e fixes (in progress, `app/web`), the refusal slips Yuvraj approved at 4:16 PM PT, the explainer reel (45–75 s), the #1799 take, the email rewrite, the Agent Card re-host and the pre-public cleanup.

Time available: about 90 hours from Sat 6 PM PT to the internal target, Wed Dec 9, noon PT. Builder, designer and critic run in parallel. Hours below are builder or designer hours, not elapsed time. [J]

### Scope A: "The merchant's door" (a facilitator, nothing else)

**Pitch:** Any x402 merchant on Concordium can refuse AI agents whose human has withdrawn them, by changing one URL.

| Build | Who | Hours |
| --- | --- | --- |
| Same Hands facilitator: `/verify`, `/settle`, `/supported`, running `checkAgent` before the sponsor signature, with the agent id taken from the signed memo | builder | 6 |
| The broker as merchant 1 on stock `@x402/core` middleware, plus one paid data API as merchant 2 | builder | 4 |
| Refusal slips for the existing checks: revoked, wrong wallet, shared wallet, bad memo (already approved) | designer, builder | 8 |
| Docs page: "Add Same Hands to your x402 server" | builder | 2 |
| Read-only public demo on Vercel | builder | 4 |

- **Demo story:** two merchants, one agent: paid twice, revoked, refused twice.
- **Risk:** low. All parts exist except the facilitator wrapper.
- **Weakness:** it's still a check. Simon's r2 warned: "If we describe ourselves as a gateway, Warrant wins." The owner gets nothing new.

### Scope B: "Card controls for AI agents" (recommended)

**Pitch:** the sentence in section 0.

Everything in A, plus:

| Build | Who | Hours |
| --- | --- | --- |
| **Gate 0 (first hour):** prove on testnet that `setMetadata` on an agent is accepted from the owner and rejected from the agent's wallet. One transaction each. If it fails, fall back to rules in the owner-pinned Agent Card | builder | 1 |
| Owner rules on chain, under one metadata key (for example `samehands.rules`, a small JSON value): `paused`, `maxPerPayment`, `dailyCap`, `merchants` (allowed merchant accounts). The facilitator reads them on every payment, next to the six checks | builder | 6 |
| Daily cap: sum the wallet's outgoing transfers in the last 24 h from the wallet proxy, then refuse if this payment would cross the cap | builder | 3 |
| Merchant 3: a small shop or service, so the demo shows three kinds of merchant on one facilitator | builder | 2 |
| Owner page, phone first: Pause / Resume (one transaction each), rule presets, Revoke behind a hold, plus the agent's slip roll | designer, builder | 10 |
| Slip roll: every attempt as a slip (accepted with its transaction link, refused with its reason), with rule changes and the revoke from `agent_history` between them. A paper receipt roll, not a dashboard | designer, builder | 6 |
| Refusal slips for the new reasons: paused, over the cap per payment, over the daily cap, merchant not allowed. The same family as the approved slip, one reason line each | designer | 6 |
| Public demo on Yuvraj's Vercel: a judge pays from the demo agent at any of the three merchants, pauses it from their phone, watches the next slip print refused, then resumes. **Revoke stays off the public page** because it is permanent; it belongs to the filmed take. Owner and sponsor keys are testnet only, stored in Vercel environment variables and never in git, behind a rate limit | builder | 8 |
| New filming agents (two or three, Active, own wallets, cards pinned), like #1799 | builder | 3 |
| Film: pay → pause → refused → resume → paid at a second merchant, then the revoke take. Explainer reel cut to the new pitch | designer | 8 |
| README and submission copy rewritten to the new pitch | designer | 3 |

- **Builder ≈ 46 h, designer ≈ 33 h.** Fits in parallel by Tue night, with Wed morning as buffer. [J]
- **Demo story (the 3-minute video):** 0:00 the refused slip. 0:05 "Cards have a decline. Agent payments don't." 0:15 the owner sets a daily cap from their phone; the agent pays the data API and the shop: two slips signed. 0:45 the agent tries a payment that would cross the cap: the slip prints refused, "Over the daily cap the owner set." 1:05 the owner pauses: refused at the broker. Resume: paid. 1:40 the owner revokes, which is permanent: refused everywhere. 2:10 why Concordium (two signatures, the registry, identity) and the honest limits. 2:40 path to mainnet.
- **Risks:** gate 0 (who can write metadata); the Vercel CLI isn't installed or signed in on this box (checked Dec 5, so it needs Yuvraj's one-time login, or the public demo drops to a filmed localhost run); a facilitator on serverless functions waiting for finalization; testnet hiccups during filming.
- **Why it wins over A:** it gives the owner something to hold, it answers the sponsor's own "how much can it spend?" and "$1,000 rule" questions, and it is a network and not one merchant's check. The slip gets a reason to exist many times over.

### Scope C: "Concordium's four questions, answered at the till"

**Pitch:** Same Hands answers all four of Concordium's merchant questions in one co-signature: who stands behind the agent, whether its owner is eligible, whether it can pay, and how much it may spend.

Everything in B, plus:

| Build | Who | Hours |
| --- | --- | --- |
| Owner eligibility: a zero-knowledge proof from the owner's Concordium ID (for example 18+), bound to the agent id, checked by the merchant through Concordium's verifier. Bob's age and EU proof already passed on Dec 4 (`app/spike/14-zk-proof.mjs`); binding it to an agent hasn't been tried | builder | 8 |
| Token payments: VCHF if VNX grants it, otherwise our own test token, from a wallet with no CCD, so the agent can't move money without a sponsor. The adapter handles CCD only today | builder | 10 |
| Agent pool: 10–20 agents provisioned ahead, so a judge gets a real agent and can revoke it themselves | builder | 6 |
| CIS-8: an agent with an Ethereum key pays (the "agent you already run") | builder | 3 |

- **Builder ≈ 73 h.** Too much for the time left alongside everything else in flight. [J]
- **Risks:** high. VCHF isn't in hand, and the PLT request route has unknown lead time. The proof binding is untested. Each judge revoke spends about 72 CCD of setup.

## 6. Critic scores

<!-- CRITIC: filled from critique/verdicts/2026-12-05-scope-v2.md -->

## 7. Recommendation and build plan

<!-- RECOMMENDATION -->

### Build order for the lead (scope B)

New code goes in new folders, so the in-flight `app/web` fixes aren't disturbed: `app/facilitator/` (the Same Hands facilitator and the rules check), `app/merchants/` (three small stock x402 servers), and an owner page that grows out of `app/web` once the e2e fixes have merged. Everything reuses `app/spike/` (`checkAgent`, `mcp.mjs`, `registry.mjs`, `x402-https.mjs`, `deposit-memo.mjs`, `wallet-binding.mjs`).

| When (PT) | Builder | Designer | Critic gate |
| --- | --- | --- | --- |
| **Sat night** | Finish the in-flight app-e2e fixes first (lead plan). Then gate 0: `setMetadata` from the owner is accepted, from the agent's wallet rejected. Record it in `app/spike/RESULTS-rules.md`. | Refusal-slip family, already approved: revoked, wrong wallet, shared wallet, bad memo. Add paused, over the cap per payment, over the daily cap, merchant not allowed to the same family. | none |
| **Sun Dec 6** | `app/facilitator/`: `/verify`, `/settle` and `/supported`, running `checkAgent` plus the rules (paused, `maxPerPayment`, `dailyCap` from the wallet proxy, `merchants`) before the sponsor signature. Every refusal returns its one reason. Tests with stand-ins, plus one live run per refusal reason. Then `app/merchants/`: the broker deposit, a paid data API and a shop, each on stock `@x402/core` middleware pointed at the facilitator. | Owner page, phone first (390 px): Pause / Resume as the single primary action, rule presets, Revoke behind a hold, and the slip roll under it. Name the Concordium parts on screen. | Sun night: the slip family (anti-slop 27, one PNG per reason) |
| **Mon Dec 7** | Owner actions on chain (`setMetadata` for pause and rules, `revoke`). Slip roll API: attempts from our log, plus `agent_history` events. Vercel: one project with API routes for the facilitator, merchants and owner actions, testnet keys in environment variables only, a rate limit, Revoke off the public page. **Escalate the Vercel login to Yuvraj Sunday morning** so it doesn't block Monday. Provision two or three filming agents. | Merchant pages: one page per merchant, with the slip as the page and no shell around it. Explainer reel storyboard on the new pitch. | Mon night: the end-to-end flow on the deployed URL, at 1440x900 and 390 px |
| **Tue Dec 8** | Live film runs: cap → refused, pause → refused, resume → paid, revoke → refused everywhere. Fix whatever filming finds. Rival re-check. | Cut the 3-minute captioned silent video and the 45–75 s explainer reel. Rewrite the README to the new pitch, with real screenshots from the deployed demo. Voiceover script for Yuvraj. | Tue night: video, reel and README (Simon's final gate via Farmer) |
| **Wed Dec 9, to noon** | Buffer. Pre-public cleanup, `DISCLOSURE.md`. | Yuvraj records the voice. | Submission readiness |

**Stretch, in this order, only if B is merged and the deployed flow passes the critic by Mon 8 PM PT:** (1) scope C's eligibility proof (Concordium's fourth question), (2) token payments if VNX's VCHF arrives, (3) the CIS-8-linked agent paying. The agent pool for judges stays cut.

**What doesn't change:** the approved hero and twin and their conditions of use, the copy rules in `STATE.md` and `critique/CRITIC.md`, the timing sentence, the #1741 card rules, no public action without Yuvraj.

## 8. Open questions for Yuvraj

1. **Approve scope B and the new pitch** (section 0), or pick A or C.
2. **Vercel:** this box has no Vercel CLI and no login. A one-time `vercel login` on Yuvraj's account is needed for the public demo. Is it OK to store testnet-only owner and sponsor keys as Vercel environment variables? Without both, the demo stays local and filmed.
3. **README headline:** the current one ("A deposit check for brokers whose clients pay through AI agents") gets replaced by the new pitch. The broker stays as one of three merchants.
4. **Name:** Same Hands stays. Say so if the new concept makes you want a different one. We won't rename anything without you.

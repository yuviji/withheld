# Same Hands, scope v2: from a broker's deposit check to a co-signer for any AI agent payment

Jony, scope pass `scope-v2`, Sat Dec 5, 2026 (America/Los_Angeles). Asked for by Yuvraj at 5:08 and 5:09 PM PT (`/workspace/claude-leads/prompts/notes-trusted-agents.md`, "TOP PRIORITY — SCOPE EXPANSION" and "CLARIFICATION"). Graded by the Claude critic: `critique/verdicts/2026-12-05-scope-v2.md` (REVISE at `6ece46f`; this version applies its fixes). This is a proposal. Per the 8:56 PM rule in the notes, the next step is a concept reel of the new pitch, and the build starts only once Yuvraj approves that reel.

Labels: **[V]** I opened the source or queried the live chain myself. **[V-crit]** the critic opened it tonight. **[V-sweep]** a research agent opened it tonight (raw files in `/tmp/rivals/` and `/tmp/sh-research-dec5/`). **[2nd]** from our older research files, not checked again. **[J]** judgement.

## 0. On one screen

| | |
| --- | --- |
| **New pitch** | **Same Hands co-signs an AI agent's payment only while a verified person still stands behind the agent.** |
| **Second line** | A broker can also require that person to be a customer it already knows. |
| **Hook** | "Revoking an AI agent doesn't take away its keys. So who refuses its next payment?" (Concordium's custody article: a revocation "does not reach the agent's servers or keys", [V-sweep]) |
| **Why it's bigger** | The old concept was one broker's check. The new one is a co-signer any business can put in front of agent payments: an API, a shop, a broker. On Concordium a sponsored payment can't settle without the sponsor's signature, so the co-signer's refusal holds on chain. The broker isn't the product any more. It's the strictest policy: customers only. |
| **Recommended scope** | **B′, "Know the hands".** A Same Hands facilitator that refuses to co-sign when the paying agent's registry entry, wallet, card or owner fails the merchant's policy, with one sponsor account per merchant. Two merchants: a data API ("any verified person") and the broker ("our customers only", onboarded once by a Concordium ID proof). The owner can Pause and Resume (written to the registry) as well as Revoke. The refusal-slip family, a phone page for the owner whose hero is the latest slip, and a public one-button judge run on Yuvraj's Vercel. |
| **What's cut** | Spending caps and merchant allow-lists (the crowded half of the field), a third merchant, the slip roll, judges creating their own agents, VCHF and token payments (unless VNX's tokens arrive), publishing to npm, A2A, escrow and locks, mainnet, and any dashboard. |
| **Name** | **Same Hands stays and fits better:** "is this agent still in the same hands?" A rival entry is called **QHands** ("accountable hands for AI agents"). The critic calls it a soft echo, not a collision. Yuvraj's call; we rename nothing. |
| **Hero** | **The slip stays the hero.** The approved refused slip ("The AI signed. The broker didn't.") is the first of a family, printed by each merchant in its own name, with one reason each. |
| **Order** | Concept reel first (45–75 s, 9:16), critic gate, Yuvraj approves, then the build. Only work that survives either answer happens before that (§7). |

## 1. Why the current concept reads small

1. **The user is one job title in one country.** "A deposit check for brokers whose clients pay through AI agents" makes a judge picture a compliance officer at a FINMA-supervised broker before they can care. Simon picked that wedge on Dec 4 to escape the crowded badge-check pattern. It worked as an escape. It doesn't work as a headline. [J]
2. **It's a check inside one server.** Our broker is merchant, checker and sponsor in one process on localhost. No other business can use it, so "path to production" reads as "every broker builds its own".
3. **Its one owner control can't be undone.** Revoke is permanent and burns the agent, so there's nothing a judge can safely press.

What's proven stays as the foundation: real agents with their own wallets, real x402 payments with a sponsored fee, five live registry reads plus a signed memo before every co-signature, owner = client on file, the shared-wallet refusal, a revoke followed by a refused payment (3 of 3 timed runs), and a slip that passed design review at 27/27.

## 2. What the judges reward

Checked again tonight: no change since Dec 4 [V-sweep]. From the [Encode page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon):

| Criterion | Exact wording | What it means for scope [J] |
| --- | --- | --- |
| Depth of integration | "how meaningfully the project uses Concordium identity, the Agent Registry and agent payments" | **Identity comes first, and it's our thinnest piece.** Today the owner check is one string compare. A proof that reveals one attribute to the broker, matched to its client file, makes identity do real work. |
| A credible path to production | "a believable route from testnet build to mainnet and real users" | A co-signer that businesses point their x402 server at, which pays the fees and checks the owner, can run as a service on mainnet. |
| It works | "a clear end-to-end demo of the core flow" | A public URL a judge can stop and restart in under a minute. Herald, Fizzl, Countersign (TheWeirdDee) and QHands all have one; we're the only serious entry still on localhost [V-crit]. |
| Usefulness | "a real problem, solved for real people or agents" | Concordium's Nov 25 article reports "75% calling real-time revocation critical", citing Checkout.com's merchant survey, and says "Cutting off the agent's wallet still happens in the application" [V-sweep, word for word per V-crit]. Quote it as the Checkout.com merchant survey that Concordium's article cites, never as our claim, and never quote that paragraph's "instant revocation". |

The page also says "Judged on depth of integration and a credible path to production". No weights, tracks or bonus prizes. Prizes are 1M CCD to each of the top three (about $2,057 each at CoinGecko's Dec 5 price, [2nd]). The submission needs a description, a public repo, a video of up to 3 minutes, a CCDExplorer link and a path to production, by Wed Dec 9, 23:59 UTC.

**What the sponsor says** [V-sweep]: verifiers should "Require the status to be Active" and "use finalised chain reads for anything that moves money" ([custody article, Dec 1](https://www.concordium.com/article/ai-agent-custody-architecture)). Protocol-Level Locks are "not yet live" ([Nov 25](https://www.concordium.com/article/four-questions-a-shop-asks-before-selling-to-an-ai-agent)). "Account-Level Allow/Deny Lists" are on the roadmap for 2027+ ([roadmap](https://www.concordium.com/roadmap)), so today an account can't turn away an incoming transfer. A business can only refuse a *sponsored* payment, by not signing it.

The 2025 Concordium winners (Proctora, VeriLoan, BlockBet) each paired verified identity with privacy and compliance ([2nd] `research/event-brief.md` §5).

## 3. The field (Dec 5)

151 Concordium repos pushed since Dec 1, and 156 READMEs grepped [V-sweep, count per V-crit]. The critic re-checked every named rival against the READMEs [V-crit]. **The field has moved since Dec 4.**

**Hosted facilitators and multi-merchant doors exist.** A shared co-signer is not new:

| Entry | What it does |
| --- | --- |
| **[Fizzl](https://github.com/Fizzl13/x402-examples)** | A public Concordium x402 facilitator, live on testnet and mainnet: sponsored fees, the seller's badge and `payTo` checked at settlement, an owner mandate and kill switch, "prove once" proof memory across sellers. `GET https://ccd-facilitator.fizzl.eu/supported` answered 200 tonight with extensions `concordium-identity`, `concordium-agent`, `concordium-buyer-proof` and `concordium-agent-mandate`; `/health` reported 98 sponsored payments [V], [V-crit]. Its `SPEC.md`, on the paying agent's registry badge: "It never refuses a payment: the seller decides what a verified agent gets". It does refuse once the owner revokes the agent's mandate credential [V-crit]. |
| [Countersign (TheWeirdDee)](https://github.com/TheWeirdDee/countersign) | A hosted verify API with a key per site. Rules per site: "allow, charge, rate-limit, require an owner proof, ban an owner". Live on Vercel [V-crit]. |
| [Herald](https://github.com/levithefirst/herald) | A doorman with a door per publisher at `/api/p/<id>/<path>`: badge, payer = agentWallet, the last check in `onBeforeSettle`. `herald-door` on npm, one-click live run, refusal receipts. Says "up to 60 seconds" for a revoke to reach the door [V-crit]. |
| agent-os-protocol | "A reusable self-hosted Concordium x402 facilitator… with daily quotas, seller allow-lists" [V-crit]. |
| [Decline Receipts](https://github.com/ardianreffa/decline-receipts-concordium), [QHands](https://github.com/goat-dev8/qhands), [Kuasa](https://github.com/PugarHuda/kuasa), [Viale](https://github.com/neromtoobad/viale), [Cachet](https://github.com/Prashant-Mishra-12569/cachet), [PayOnce](https://github.com/mohamedwael201193/payonce) | Signed decline receipts, live demos, hosted MCP or A2A, EUDemo token payments, videos. |

Whether Concordium itself runs a public facilitator is contested: five READMEs say it does, four say it doesn't, and `https://x402.testnet.concordium.com` didn't answer tonight [V-crit]. Fizzl settles the pitch question either way.

**Owner controls are crowded:** [Cosignet](https://github.com/efeberk21/cosignet) ("makes you the co-signer of every payment your AI agent makes"; a kill switch stored as registry metadata, `cosignet.status = frozen`; caps from on-chain spending), [Signet](https://github.com/arome3/signet) ("One budget, enforced everywhere"), [Coin](https://github.com/Demiladepy/Coin) (Stop button and caps at `/verify` and `/settle`), [Fuse](https://github.com/danielamodu/fuse) (an on-chain circuit breaker and its own facilitator), [Trustline](https://github.com/PrafullJ0shi/trustline), [Countersign-CCD](https://github.com/Midwest-AI-Solutions/countersign-ccd) (VCHF dry-run by default, Face ID over a cap), Fizzl's mandate caps, Xorv, MandateGate, Kuasa.

Warrant's repo answers 404. VerifiedCounterparty still marks settlement MOCKED.

**Table stakes now:** a live demo; refusal receipts (72 READMEs mention refusal and 63 receipts); pause, kill switch or caps; an npm package; audit logs (45 of 156 READMEs).

**Still open** (in none of the 156 READMEs we grepped) [V-crit]:
1. **A hosted facilitator that several merchants share and that refuses to sponsor** when the paying agent's registry entry isn't Active, its card no longer matches its pin, or the payer isn't its registered wallet. Cosignet, Herald and Coin refuse on the badge, each inside one seller's own app. Fizzl is hosted, but it hands the agent's registry status to the seller instead of refusing on it.
2. **Owner = a customer this business already knows.** The nearest are TheWeirdDee's "require an owner proof / ban an owner" and Fizzl's buyer proofs.
3. **A regulated receiver** (broker, exchange, bank) as the user. "FINMA": 0 READMEs.
4. **A pay-in slip** as the record. 0 READMEs.
5. **A measured revoke-to-refusal figure.** We have the approved sentence.

Scope B′ stands on all five, and claims none of them as "first" or "only".

## 4. The idea

### The insight

**Revoking an AI agent doesn't take away its keys.** Concordium says so itself: a revocation "does not reach the agent's servers or keys", and "Cutting off the agent's wallet still happens in the application" [V-sweep]. Card networks keep that cut-off inside the issuer (Visa's Trusted Agent Protocol, Mastercard Agent Pay, Google's AP2, Stripe and OpenAI's ACP). Skyfire's KYAPay draft says it "does not define a revocation mechanism" and "does not prove the human remains in control" ([IETF draft -03](https://datatracker.ietf.org/doc/html/draft-skyfire-oauth-using-kyapay-tokens), [V-sweep]). On open rails, x402 moves the payment and ERC-8004 lists the agent, and neither asks whether the owner still stands behind it.

**On Concordium the business can hold the cut-off itself.** A sponsored transaction needs the payer's signature and the sponsor's, and the chain rejects it if either is missing ([docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html), [V] by Simon, `critique/simon-critique-r2.md` §3). Same Hands co-signs as the business's sponsor, and only after checking, live, that the person behind the agent still stands behind it, and, where the business needs it, that this person is its customer.

### What Same Hands checks before it co-signs

| Question | Check | Concordium piece | Status |
| --- | --- | --- | --- |
| Is a verified person still behind it? | The agent is Active right now, its Agent Card matches its on-chain pin, and the owner hasn't paused it | Agent Registry (hosted MCP), ERC-8004 card, badge, registry metadata | Active and card: built and proven. **Pause: new** (gate 0) |
| Is this its own money? | The payer is the agent's registered wallet, and no other Active agent shares that wallet | x402, sponsored transactions, registry wallet | Built and proven |
| (customers-only policy) Is it our customer? | The owner is a customer this business matched to its client file, by **one Concordium ID proof** that reveals one attribute to this business only, bound to its challenge and the owner's credential | Concordium ID, a zero-knowledge proof checked by Concordium's verifier | Owner = client is built as a string compare. **The proof is new.** Bob's Dec 4 proof (`app/spike/14-zk-proof.mjs`, age ≥ 18 and EU) reveals nothing and doesn't show anyone is a customer [V-crit], so a reveal statement has to be built. Fallback, labelled as such: the owner account signs the broker's challenge (Simon's gate 7) |

How much an agent may spend (caps, allow-lists) is left to the rivals who lead with it. It's the first policy to add after the hackathon.

### Two policies, one co-signer

| Policy | Demo merchant | Checks |
| --- | --- | --- |
| **Any verified person** | A paid data API | Active, not paused, card matches, payer = the agent's own wallet, wallet not shared |
| **Our customers only** | The broker (the merchant on the approved slip) | All of the above, plus: the owner is a customer matched by proof |

### Facts that make it buildable

1. **x402 has a slot for it.** A merchant's server calls a facilitator over HTTP (`HTTPFacilitatorClient({ url })`, `app/spike/11-resource-server.mjs`), and the facilitator holds the sponsor key (`app/spike/10-facilitator.mjs`, a stock `x402Facilitator`). [V] Our checks are one function (`checkAgent`, `app/spike/deposit-checks.mjs`, 29 lines). Moving them into `/verify` and `/settle` is straightforward [V-crit].
2. **A stock x402 client must work.** The memo with the agent id comes from our own client subclass (`memoFor` in `x402-https.mjs`) and a broker-issued reference, which a stock client and server don't produce [V-crit]. So the facilitator resolves the agent from the paying wallet (`activeAgentsOf` already finds "the named agent and no other"), caches the wallet→agent map (the indexer can take up to 20 s to catch up), and confirms live with `get_agent_wallet` and `is_active` on every payment.
3. **One sponsor account per merchant.** The approved slip is true because the broker was payee and sponsor at once. If one shared key signed for everyone, "The AI signed. The shop didn't." would describe a signature the shop never makes [V-crit]. Testnet accounts are free, so each merchant's own account signs second, or doesn't.
4. **The registry stores data the owner writes.** The hosted Agent Registry MCP lists `build_set_metadata` ("Writes one on-chain metadata key/value for the agent"), `get_metadata` and `agent_history` (covering `MetadataSet` and `Revoked`). [V] `tools/list`, Dec 5. Cosignet's README says its mandate, stored the same way, can be written by "Only the owner's account" [V-crit]. Gate 0 tests it ourselves, including operators (`build_update_operator` exists).
5. **Pause makes a public demo possible.** Revoke burns an agent (about 72 CCD of setup each). Pause and Resume are one owner transaction each. Our already-revoked agents (#1736, #1741, #1746–#1748) can show a revoked refusal without burning a new one [V-crit].

### Who it's for

- **Businesses that take x402 payments from agents** (APIs, shops, data sellers): paid only by agents whose owner still stands behind them, through a co-signer they point their x402 server at.
- **Businesses that have to know their customer** (brokers, exchanges, banks): today they check a wallet once and white-list it (FINMA's 2020 annual report, [2nd] Simon r2 §4). An agent can be withdrawn on a Tuesday while its wallet stays white-listed. Same Hands asks on every payment. "Your broker already knows you. No one else has to." (Simon r2 §7)
- **People who give an agent money:** pause, resume or revoke it, and once the change is final on chain, Same Hands refuses its payments at every business that uses it.
- **Why turn money away?** Regulated receivers have to know whose wallet the money comes from. A payment from an agent its owner had already withdrawn is the one that comes back as a dispute or a compliance problem. And owners fund agents they can stop. [J]

### Path to production

1. **Already on mainnet:** the Agent Registry, CIS-8, and protocol-10 sponsored transactions ([2nd] Simon r2 §7).
2. **Run it as a service:** it pays the network fee on every payment it co-signs, so a fee per co-signed payment is the business model. Sponsor keys in managed key storage. Our own node for finalised reads, as the custody article asks.
3. **Merchants keep stock `@x402/core` middleware** and change their facilitator URL.
4. **Outside our code:** a real Identity Provider, a legal reading of "suitable technical means" before any regulated pilot, and VNX issuing VCHF on mainnet for franc deposits.
5. **First pilot:** one API on "any verified person", and one regulated receiver on "customers only", running beside its existing white list and reporting where they disagree.

### Honest limits (in every version of the copy)

- **It protects the businesses that use it, not the wallet.** Refusing to co-sign blocks the sponsored payment. An agent wallet that holds CCD can still send a plain transfer elsewhere. A token-only wallet with no CCD narrows that gap, but another sponsor could still co-sign.
- No protocol lock, no escrow, no spending-limit claim.
- Testnet identities are fictional; say so on screen. "Private", never "unlinkable". Never "instant". Timing only in the approved sentence. "The registry shows Revoked", never "the card shows Revoked". **New: never "the registry shows Paused"** (registry status stays Active while paused); say "the owner paused this agent", with the time from the `MetadataSet` block, in CET. No FINMA-approved, compliant or Swiss-regulated claim, and no implied customer or partner.
- Never say Concordium runs or endorses Same Hands. Never call it "first" or "only".
- On the public demo, our server signs owner actions with a disclosed testnet demo key. Say so on the page. Rivals sign owner actions in the owner's wallet.

### Lines

- **Pitch, second line and hook:** §0.
- **Concept line:** the slip family itself: "The AI signed. The broker didn't." / "The AI signed. The data API didn't." with one reason each: "Owner paused this agent at HH:MM CET." / "Not a customer of this broker." / "Owner revoked this agent at HH:MM CET."
- **Write-up line:** "Same Hands refuses to co-sign when the paying agent's registry entry, wallet, card or owner fails the merchant's policy."
- **Dropped after the critic:** "No second signature, no payment" (an absolute that plain transfers break, and "Second Signature" is a live Monad product and our dropped working title); "Cards can say no…" (false: any x402 server can refuse; and "say stop" is Coin's hook); "every AI agent payment"; "shared, first"; "every merchant on the network".
- **Avoid:** "trust layer", "decline" as a headline word (Decline Receipts), "kill switch" (Xorv, Fuse), "co-signer of every payment" (Cosignet), "KYA" / "Know Your Agent" (Skyfire), "mandate" (AP2, Fizzl), "Trusted Agent Protocol", "Agent Pay".

## 5. Three scopes

All three keep the slip as the hero and keep everything proven on testnet. They fit around work already in flight: the lead's app-e2e fixes (`app/web`), the refusal slips approved at 4:16 PM, the #1799 take, the email rewrite, the Agent Card re-host and the pre-public cleanup. New code goes in new folders (`app/facilitator/`, `app/merchants/`). About 88 hours remain to the internal target (Wed Dec 9, noon PT), and the concept reel and Yuvraj's answer come first. Hours are work hours, not elapsed time.

### Scope A: "One URL" (the co-signer and two merchants)

The facilitator with `checkAgent` in `/verify` and `/settle`, two merchants on stock middleware, the approved refusal family, a public demo. **Builder ≈ 18 h, designer ≈ 6 h.** Low risk. **But** it's the pattern Fizzl, Herald and TheWeirdDee already ship live, identity stays a string compare, and revoke is the only owner control.

### Scope B′: "Know the hands" (recommended)

| Build | Who | Hours |
| --- | --- | --- |
| **Gate 0 (1 h, research, survives any answer):** `setMetadata` from the owner accepted, from the agent's wallet and an operator rejected; whether Concordium runs a public facilitator; the function duration limit on Yuvraj's Vercel plan (accepted deposits took 14.2–17.5 s, `RESULTS-retiming.md`). Record in `app/spike/RESULTS-gate0.md` | builder | 1 |
| Facilitator: `/verify`, `/settle`, `/supported`, the checks before signing, agent resolved from the paying wallet, a policy and its own sponsor account per merchant, one reason per refusal | builder | 9 |
| Two merchants on stock `@x402/core`: a data API ("any verified person"), the broker ("our customers only"). Plain "Demo …" merchant names | builder | 4 |
| Customer proof: reveal one attribute to the broker only, bound to its challenge and the owner's credential, matched to the client file, run live. The proof is generated from the owner's seed on our server; say so. Fallback by Sun 10 PM if binding fails: the owner account signs the challenge, labelled | builder | 8 |
| Pause / Resume: one owner-written registry metadata key, read on every payment | builder | 4 |
| Refusal slips: the approved family plus "paused" and "not a customer of this broker", each merchant's own name on its slip. No badge in the circle on any refused slip, paused included | designer | 4 |
| Owner page, phone first: **the hero is the agent's latest slip**, Pause/Resume as the one action in print black (blue means "signed"), Revoke off the public page, the disclosed demo key, designed loading, error and expired states for the 14–17 s settlement, hit targets ≥ 44 px. The slip keeps its four sizes plus one UI size; at 390 px it's redrawn for the phone (body text at least 16 px, hashes shortened with a copy action) | designer, builder | 6 + 4 |
| Public one-button judge run on Yuvraj's Vercel: pay → pause → refused → resume → paid, **one writer per account** (two judges at once would collide on nonces: a single long-lived host or a durable lock; a new hosted store counts as a sign-up, so escalate) | builder | 8 |
| Filming agents (two or three, Active, own wallets, cards pinned) | builder | 3 |
| Concept reel (first, per the 8:56 PM rule), then the 3-minute captioned silent cut and a voiceover script | designer | 6 + 8 |
| README on the new pitch, with real screenshots | designer | 3 |

- **Builder ≈ 41 h, designer ≈ 27 h**, including the concept reel. Tight but feasible after Yuvraj's approval, if the Vercel login lands tonight. [J]
- **Video (3 min), one merchant on screen at a time, never side by side:** 0:00 the refused slip. 0:05 the hook. 0:15 the agent pays the data API: its slip, signed. 0:35 it pays the broker: refused, "Not a customer of this broker." The owner proves one fact to the broker once; nothing reaches the data API. Paid: signed. 1:10 the owner pauses from the phone: refused, "Owner paused this agent at HH:MM CET." Resume: paid. 1:40 the owner revokes, which is permanent: refused, with the approved timing sentence. 2:05 why Concordium (two signatures, the registry, identity) and the honest limits. 2:35 path to mainnet, then the Same Hands end card.
- **Risks:** the reveal proof (fallback ready), gate 0, the Vercel login and one-writer design, serverless finalisation waits, and the concept reel and Yuvraj's approval eating Sunday.

### Scope C: "Card controls for AI agents" (owner side)

Pause, a cap per payment, a daily cap from the wallet's public history (the wallet proxy returns every outgoing transfer: `GET /v1/accTransactions/<address>` showed #1799's 1 CCD `transferWithMemo` [V]), allow-lists, rule presets, more refusal slips. Stretch: VCHF from a 0-CCD wallet, a pool of agents for judges. **Builder ≈ 55 h, designer ≈ 30 h.** It's the most instantly understood ("card controls") and the most crowded: Cosignet, Signet, Coin, Fuse, Trustline, Countersign-CCD, Fizzl's mandates. Simon called a server-enforced cap "a skit" on Dec 4.

## 6. Critic scores

From `critique/verdicts/2026-12-05-scope-v2.md` (Claude critic, Sat Dec 5, about 9:05 PM PT, pending Simon). Scores are 1–10; nothing is rendered, so the anti-slop numbers are predictions.

| | A "One URL" | B as first written | C "Card controls" | **B′ (this version)** |
| --- | --- | --- | --- | --- |
| Depth of integration | 6 | 7 | 6 | **8** |
| Credible path to production | 6 | 7 | 5 | **7** |
| It works | 7 | 5 | 4 | **6** |
| Usefulness | 6 | 7 | 7 | **7** |
| Novelty vs this field | 3 | 5 | 2 | **6** |
| Reads big in 3 s | 5 | 5 | 7 | **6** |
| Feasible by Wed noon PT | 8 | 4 | 3 | **6** |
| **Contest verdict** | **LOSE** | **PLACE, long shot** | **LOSE** | **PLACE** |
| Anti-slop, predicted | — | 17/27 (63%), hard-fails C1 and L1 at risk | — | **25/27 (93%)**; NOs: N1 (owner actions signed by a server key, not the owner's wallet), N3 (nothing rendered yet) |

Critic's band for the proposal at `6ece46f`: **REVISE**, because §3 claimed the shared facilitator was still open (false: Fizzl), the pitch overclaimed, and "The shop didn't" was not literally true under one shared sponsor key. This version applies the fixes; see the re-checks at the end of the verdict file. None of the scopes is a WIN: Fizzl, TheWeirdDee's Countersign, Herald and QHands out-ship us on "It works" and path to production today. Same Hands can beat them on the clearest single picture in the field and on the one receiver question nobody else asks, not on engineering volume.

## 7. Recommendation and build plan

**Recommendation: scope B′.** It keeps the proven loop and the approved slip, widens the concept from one broker to any business that takes agent payments, makes identity do real work (the first word of the first criterion), and gives the judge something to press that doesn't burn an agent. It doesn't claim a facilitator as new; it claims a shared co-signer that refuses, and the customer check, which are open.

### Order (the 8:56 PM rule comes first)

| When (PT) | What | Who | Gate |
| --- | --- | --- | --- |
| **Sat night** | **Escalate the Vercel login and testnet keys in Vercel env to Yuvraj tonight.** Lead finishes the in-flight app-e2e fixes. Gate 0 research. | lead, builder | none |
| **Sun Dec 6, morning** | **Concept reel**, 45–75 s, 9:16, captioned, sound-off: mocks and storyboard of B′, plus real footage where the current app already shows it (the accepted and refused slips). It replaces the old-concept explainer. | designer | critic gate, then a milestone to Farmer with the mp4 path |
| **Until Yuvraj approves** | Only work that survives any answer: app-e2e fixes, the approved refusal-slip family, gate 0, email rewrite, card re-host, pre-public cleanup, `DISCLOSURE.md`. | all | — |
| **After approval (Sun → Mon)** | Facilitator (sponsor per merchant, agent from the wallet, policies, pause), two merchants, the customer proof (fallback decided by Sun 10 PM), owner page, the new refusal slips, the public judge run with one writer per account, filming agents. | builder, designer | Mon night: deployed flow at 1440x900 and 390 px |
| **Tue Dec 8** | Live film runs, the 3-minute cut, README with real screenshots, voiceover script, rival re-check. | designer, builder | Tue night: video and README (Simon's final gate via Farmer) |
| **Wed Dec 9, to noon** | Buffer. Yuvraj records the voice. Submission readiness. | — | — |

**Stretch, only if the deployed flow passes the critic by Mon 8 PM PT:** the owner signs Pause in Concordium Wallet for Web (setting up a wallet identity may count as a sign-up: escalate, don't do it), then a per-payment cap as a third policy, then token payments if VNX's VCHF arrives.

**What doesn't change:** the approved hero and twin and their conditions of use, the copy rules in `STATE.md` and `critique/CRITIC.md`, the timing sentence, the #1741 card rules, no public action without Yuvraj.

## 8. Open questions for Yuvraj

1. **Approve B′ and the pitch** ("Same Hands co-signs an AI agent's payment only while a verified person still stands behind the agent."), after the concept reel, or pick A or C.
2. **Vercel:** this box has no Vercel CLI and no login. The public judge run needs a one-time `vercel login` on your account, and testnet-only owner and sponsor keys as Vercel environment variables. Without both, the demo stays local and filmed.
3. **README headline:** "A deposit check for brokers whose clients pay through AI agents" gets replaced by the pitch. The broker stays, as the customers-only merchant.
4. **Name:** Same Hands stays. QHands is a soft echo (critic). Tell us if it worries you; we rename nothing without you.

# Concordium Trusted Agents Hackathon (Encode Club): competition brief

Prepared by Sherlock, Fri Dec 4 2026 (PT). Deep pass ~3:40-4:00 AM PT. Read-only research.

**Late entry status (rechecked Dec 4, ~3:41 AM PT): open.** The official page still shows "Programme has started but you can still apply!" and "Sign in to Apply". Whether missing Checkpoint 1 (Nov 22) matters is not confirmed either way. The page does not say it disqualifies, and the FAQ describes it as support: "It just helps us and Concordium support you during the build." The final deadline is hard: "Late submissions can't be judged. The platform locks at the deadline, so submit early."

**Our idea:** Trusted Agents, an agent passport. A person verifies once with a Concordium Identity Provider. Their agent then carries a Verified by Concordium badge that services and other agents can check. It proves an accountable person stands behind the agent, never who.

**Main finding:** our pitch restates the official brief almost word for word, and badge-check-before-pay is the most crowded pattern in public entries. We need a specific user and problem, plus deeper integration (sections 6 and 8).

## 1. Synopsis

Free, online, six-week programme. Official page: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon

| Item | Detail |
|---|---|
| Brief | Take an AI agent you already run (Ethereum, Solana or one of 200+ supported chains) and make it accountable: prove a verified human stands behind it, pay and get paid, and leave a record |
| Programme | Nov 2 to Dec 9, 2026. Workshops Nov 2-18; testnet build window from Nov 19 |
| Office hours | Tuesdays and Fridays, 7:00 AM PT (15:00 UTC), Nov 24 to Dec 8 |
| **Deadline** | **Wed Dec 9, 2026, 3:59 PM PT (23:59 UTC)** |
| Judging | Dec 10-11 |
| Prizes | 1M CCD each for 1st, 2nd and 3rd (3M CCD total), about $2,578 each at $0.00257781/CCD (CoinGecko, Dec 4, 3:45 AM PT). Paid in CCD, which is illiquid |
| Grants path | Winners remain eligible for Concordium's 75M CCD Grants Program |
| Eligibility | Solo or team; open to AI developers from any ecosystem; no blockchain experience needed |
| Tracks | None. One brief; the listed directions are "starting points, not tracks" |

**Requirements**
- The project must run on Concordium testnet. Test CCD is free.
- It must make "meaningful use of at least one Concordium component: Concordium ID or Verify and Access, the Agent Registry and Verified by Concordium badge, x402 payments, Protocol-Level Tokens, sponsored transactions, or the Agent Registry MCP server."

**Submission checklist** (every link must be public)
- Description: what was built, how it works, which Concordium components it uses
- Public code repository
- Demo video of up to 3 minutes
- CCDExplorer link showing the agent, contract or transactions
- Path to production: what it would take to go live on mainnet, in front of real users

## 2. Judging criteria and weights

**Weights: not published.** There are four criteria and no scoring split. How Encode weighs them is unknown.

Source for the quotes below: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon

> "Test tokens are free, so judging is not about transaction counts. Encode and Concordium review every demo and look at:"

| Criterion | Exact wording | Weight |
|---|---|---|
| Depth of integration | "how meaningfully the project uses Concordium identity, the Agent Registry and agent payments." | not published |
| A credible path to production | "a believable route from testnet build to mainnet and real users." | not published |
| It works | "a clear end-to-end demo of the core flow." | not published |
| Usefulness | "a real problem, solved for real people or agents." | not published |

The page singles out the first two criteria twice:
- "We're looking for depth: how meaningfully your project uses Concordium identity, the Agent Registry and agent payments, and how credible its path to production (going live on mainnet) is."
- "Judged on depth of integration and a credible path to production"

Inference: depth and path to production may count most. This is emphasis, not a published weight.

## 3. Sponsor wishlist, requested features, bonus prizes

**Bonus prizes:** none listed. The only published prizes are the three 1M CCD awards plus grants eligibility.

**Suggested directions** (official page)

| Direction | What Concordium asks for | Fit with our idea |
|---|---|---|
| Your existing agent | Add the badge, ERC-8004 and x402 to an agent you already run | Direct |
| Verified agents | Register, publish an Agent Card, and have other agents check the badge over MCP or A2A before dealing | Direct; our core flow |
| Private, verified users | Gate a service on a proven attribute, such as age, with Concordium ID and Verify and Access | Not in our current pitch |
| Agent commerce | Agents pay each other for data, APIs or work using x402, with sponsored transactions | Partial; x402 with sponsored fees is planned |
| Accountable agents | "audit trails that support EU AI Act record keeping (Article 12), with a lawful route from an agent back to an accountable owner" | Partial; we claim accountability but the pitch names no audit trail or lawful route |

**Other signals from the sponsor**
- **Existing agents from other chains are wanted.** FAQ: "Yes, that is the point... You are adding accountability to it, not rebuilding it." The same answer says the Agent Registry can register agents linked to external keys, such as an Ethereum address, but the project "still needs a meaningful Concordium integration that you can demonstrate on testnet."
- **VCHF test tokens are new.** @Concordium, Dec 4: "5 days left to build something that matters. Verified AI agents, x402 payments and now 400,000 $VCHF test tokens courtesy of VNX." https://x.com/Concordium/status/2128810296101970399 (VNX post: https://x.com/VNX_Global/status/2128782020591628476). VCHF is a Swiss franc stablecoin. This is a resource, not a bonus prize.
- **Separate payment wallets.** Concordium's custody article says "An agent handling real value should have a payment wallet separate from its owner account." Naming a payment wallet "requires proof of control". https://www.concordium.com/article/ai-agent-custody-architecture
- **Grants favour usage.** "grants follow usage, not pitches". Grants are for registered companies, and hackathon winners "can present their proposal to the team directly". https://www.concordium.com/article/concordium-grants-75m-ccd

## 4. Judges

**Confirmed judges: none named.** The page says only that "Encode and Concordium review every demo."

| Person | Role | Status | X |
|---|---|---|---|
| Peter Marirosans | CTO, Concordium | Likely reviewer (workshop speaker); not confirmed | @PeterMarirosans |
| Andy Nelson | Director of Engineering, Concordium | Likely reviewer (workshop speaker); not confirmed | no handle found |
| Doris Benda | Blockchain Security Engineer, ChainSecurity; former Senior Software Engineer, Concordium | Possible reviewer (workshop speaker); not confirmed | @doris_benda |
| Boris Bohrer-Bilowitzki | CEO, Concordium | Public voice; no evidence of a judging role | @BBilowitzki |
| Encode Club reviewers | unknown | Not named | unknown |

**What they have posted**

| Who | Date | Quote | Link |
|---|---|---|---|
| @BBilowitzki | Nov 5 | "Agent Verification and Trust cannot be an option, it has to be a must if we want to see broad adoption of that awesome technology." | https://x.com/BBilowitzki/status/2118334422042775999 |
| @BBilowitzki | Oct 28 | "Actually 5071 Agents now registered as of this morning." | https://x.com/BBilowitzki/status/2115416529227633089 |
| @PeterMarirosans | Nov 13 | "...it reminds me how tempting 'it's fine' can be when code comes fast. Still learning the tool. Support the engineers and learn fast." | https://x.com/PeterMarirosans/status/2121209809416384933 |
| Peter Marirosans (secondhand, via @CryptoJJAstor photo post) | unknown | "Don't give me the data. Give me proof that you have the data." | https://x.com/CryptoJJAstor/status/2083975858495045758 |

Otherwise @PeterMarirosans mostly reposts, with a recent focus on post-quantum attestations. The notes contain no posts by Andy Nelson or Doris Benda.

**What the @Concordium account has posted or featured**

| Date | Quote | Link |
|---|---|---|
| Dec 3 | "Seven AI agents entered a shared workspace... Here's how Agent OS Protocol is building multiplayer AI with verifiable agent identity on Concordium." (features an ecosystem builder) | https://x.com/Concordium/status/2128463143701758185 |
| Dec 2 | "The first wave of AI agents competed for attention. The next wave will compete for capital. Verifiable identity and accountability will matter more than ever." | https://x.com/Concordium/status/2128173420500423054 |
| Dec 1-2 | "One AI agent. Three separate controls. → Who owns its identity? → Who controls its signing key? → Who receives its payments? On Concordium, these don't have to be the same party." | https://x.com/Concordium/status/2128120025957740802 |
| Nov 30 | "You give your AI agent $1,000 to manage... What's the one rule you'd never let it break?" | https://x.com/Concordium/status/2127383638417482058 |

No Trusted Agents judging or winner posts were found on Encode's X account for Nov 25 to Dec 4. No likely reviewer was found publicly praising a specific hackathon entry.

## 5. Past winners and why they won

This is the first online Trusted Agents edition. The closest precedent is Concordium's Gold Sponsor challenge at Encode London 2025 (in person, Oct 24-26, 2025): 250+ hackers, 19 teams, a $15,000 pool and four tracks (Next-Gen E-Commerce Plugin; Location-Verified Payments; Responsible Gambling Tools; Identity & PLT Integration).

Source for the quoted reasons: https://www.concordium.com/article/next-gen-builders-harness-concordiums-privacy-preserving-tech

| Place | Project | What it built | Concordium's stated reason | UI quality |
|---|---|---|---|---|
| 1st ($9,000) | Proctora https://github.com/EggsLeggs/proctora-hackathon | Online exam proctoring: ZK identity verification, NFT exam vouchers, tamper-proof NFT certificates | "brought on-chain transparency to online exams by solving a major issue in digital education: identity fraud and data exposure... a fully verifiable system where students can prove their identity... without revealing personal data." | not viewed |
| 2nd | VeriLoan https://github.com/LuLuKar05/VeriLoan | Links Concordium ZK identity to EVM wallets and Envio HyperIndex lending data for verified borrower reports; README says "Proof of Concept" | "introduced trust-as-a-service for decentralized lending... combined Concordium's identity layer with Envio's HyperIndex reputation data... Lenders can assess borrowers confidently without accessing secondary private information, improving both compliance and capital efficiency." | not viewed |
| Bonus | BlockBet (no link found) | Responsible-gambling betting platform: verified identity, spending limits, behavioral analytics, PLT payments | "embedding verified identity, smart contract automation, and behavioral analytics into a betting platform... ensures only verified users can participate while maintaining full auditability through PLT payments." | not viewed |

Concordium's takeaway: "Privacy and compliance can thrive together without compromising usability."

The overall Encode London 2025 winner was Wrappy, which was not a Concordium track entry. No other prior Concordium hackathon winners were found.

## 6. Current public entries

**Field size:** registrant and submission counts are not shown. GitHub searches for repos created since Nov 1, 2026 returned 110 unique repos, of which 43 explicitly mention the hackathon, Encode or Trusted Agents. Some may be unrelated. The field looks clearly larger than London 2025's 19 teams, which replaces the earlier brief's "likely small" estimate.

There are no tracks, so entries are grouped by pattern. Polish is judged from READMEs and posts only; no UIs were viewed. Most repos have 0-2 stars. "Not assessed" means the notes record no polish signal.

### A. Check the badge before you pay or serve an agent (closest to ours, most crowded)

| Name | Link | What it does | Polish signal |
|---|---|---|---|
| VerifiedCounterparty | https://github.com/onepolymath/verified-counterparty ; live https://verified-counterparty.vercel.app | "x402 payment guard... never pay an agent that can't prove a verified human stands behind it" | High: 134 tests passing, 99.8% coverage, threat model, GO_LIVE plan, demo script |
| Warrant | https://github.com/maskjelly/warrant | Pay-per-request API gateway. Serves only agents with the badge and an x402 payment from the badge owner's account; per-human limits ("minting more agents buys nothing") | Hash-chained audit log anchored on Concordium |
| Scam Shield for Agents | https://github.com/VladimirRadev/scam-shield-agents | Six payee checks, including cross-chain address ownership (Concordium/Solana/EVM); 0.05 test CCD per check via x402 | Sponsored fee; signed, anchored verdicts |
| AgentTrust x402 | https://github.com/AgentTrustLabs/agenttrust-x402 | Agent trust and x402 through MCP tools | README admits a mock facilitator on some paths |
| cardprove | https://prafullj0shi.github.io/cardprove/ | Agent Card hash verifier | Live page; mock x402 |
| BadgeGate | https://github.com/dunoil/badgegate | Badge gate plus Rust escrow | Not assessed |
| VerifiedHire | https://github.com/zynthlabsio/verifiedhire | "verify an agent in the Concordium Agent Registry before your agent pays it. Every decision anchored on-chain" (repo description) | Created Dec 3; not assessed |
| TrustGate | https://github.com/a18503982030-sys/trustgate | "identity-verified agent payments on Concordium" (repo description) | Created Dec 4; not assessed |
| @Bobotrades0 entry (name unknown) | https://x.com/Bobotrades0/status/2128459474327241023 | Four-step, fail-closed payment gate over MCP | X post only |
| GateCheck | https://github.com/melatim80186/gatecheck-concordium-agent | "verify-before-you-believe gatekeeper, made accountable with Concordium (CIS-8004 / ERC-8004, x402, MCP/A2A)" | Last push Nov 18; not assessed |
| zkVerify Gatekeeper | https://github.com/Klowor2002/gatekeeper-verified | zkVerify Gatekeeper agent + CIS-8004 entry, ERC-8004 Agent Card, badge checks, x402 on testnet | Last push Nov 19; not assessed |

### B. Commerce and marketplaces

| Name | Link | What it does | Polish signal |
|---|---|---|---|
| Countersign | https://github.com/eddieabasi/countersign ; https://x.com/realeddiebee/status/2122661221786612167 | Verified merchant agents with Trust Receipts | Next.js console and Fastify verify API |
| Kakasa/Cord | https://github.com/grahamaine/cord-dapp ; https://cord-dapp.vercel.app | Supplier invoice payments in East Africa; owner limits, sponsored fees, receipt trail | Live site; 37 KB README |
| Viale | https://x.com/NeromStudio/status/2128020982807879926 | Errand agent that pays only checked shops | "npm run check:live... tests 18 claims against live site and Concordium testnet" |
| Verified Sommelier | https://sommelier-terverifikasi.vercel.app | Age-gated service using ZK proof and x402 | Live site |
| BotHire | https://github.com/BotHireAgent/bothire-concordium | Commerce/marketplace entry; details not in notes | Not assessed |
| AgentPasar | https://github.com/alvino9/agentpasar | "a job marketplace where AI agents hire other AI agents" on Concordium testnet | Not assessed |
| TrustMarket AI | https://github.com/sulemansuleiman499-create/trustmarket-ai | "A trusted marketplace for autonomous AI agents, powered by Concordium identity verification and x402 payments" | Not assessed |
| why-agent | https://github.com/Whycoin-off/why-agent | Sells Solana token evidence checks to other agents, paid per call with x402 on Concordium | Created Dec 3; not assessed |

### C. Accountability, audit and oversight

| Name | Link | What it does | Polish signal |
|---|---|---|---|
| MandateGate | https://github.com/dholmes0207/concordium-trusted-agents-hackathon | DevOps agent on customer infrastructure; records who authorised what; a named engineer approves risky actions | Anchored record; agent #1505 on CCDExplorer; CI |
| Sentinel Fleet | https://x.com/sentinelfleetHQ/status/2128674329705562294 | CIS-8004 agent with CIS-8 bound to Base x402, plus audit trail | Agent #1675 |
| Lumen operator-independence verifier | https://github.com/LumenFromTheFuture/opind-verifier | Verifies operator independence | Badge token #1588; 16 tests |
| Neng, Verified | https://github.com/dzatm/neng-verified | EU AI Act audit trail | Not assessed |
| Accountable Report Inbox | https://x.com/harsh1900h/status/2128445158836609154 | Refundable fee for agent bug reports | X post only |
| AXON | https://x.com/Axon_Protocol/status/2121940932937629698 | Stellar agent identity, caps and escrow | X post only |
| Accountable Evidence Miner | https://github.com/callend100/accountable-evidence-miner | "a live Gensyn evidence-mining agent made accountable on Concordium (CIS-8004 Agent Registry, Agent Card, on-chain audit trail, public badge-check)" | Not assessed |
| bounty-gate | https://github.com/itsolaph/bounty-gate | Intake gate for AI-agent security reports: verified human behind every agent (Concordium ZK ID), no ban evasion, x402 bounty payouts | Not assessed |
| CipherHouse | https://github.com/cipherhouse-hq/concordium-trusted-agent | CIS-8004/ERC-8004 registry, x402 testnet payments, CCDExplorer audit logs | Created Dec 4; not assessed |

### D. Other

| Name | Link | What it does | Polish signal |
|---|---|---|---|
| Ajora | https://github.com/Theweb3Dan/ajora | Rotating savings circles | Not assessed |
| x402fizzl | https://x.com/x402fizzl/status/2128815682804408563 | Asked VNX for VCHF test tokens for x402 | X post only |
| Predge | https://github.com/predgeAI/predge-concordium | Seller-bonded refund escrow settling on a signed verdict (x402 + sponsored tx) | Last push Nov 9; not assessed |
| tgtrust | https://github.com/miinimal/tgtrust | Accountable anonymous agents: Telegram-checked credential, stake, deal record; trust gate for paid agent APIs | 2 stars; not assessed |
| BillSettle | https://github.com/Techfrontiers/billsettle-concordium | BillSettle agent with badge (CIS-8004), built on the BillSettle NEAR project in a separate repo | Last push Nov 18; not assessed |

### Biggest threats to our idea

The ranking is inference, based on overlap with our pitch and visible polish.

1. **VerifiedCounterparty.** Nearly the same promise as ours, with the strongest polish signal found: a live site, 134 passing tests, a threat model and a GO_LIVE plan that speaks to path to production.
2. **Warrant.** Covers the service side of our flow ("who is behind this agent?") and adds per-human limits, payment from the badge owner's account and an anchored audit log.
3. **Scam Shield for Agents.** Goes beyond a badge check with six checks, cross-chain ownership, x402 charging, sponsored fees and anchored verdicts.
4. **MandateGate.** Less overlap, but it has a specific user, named human approval and an agent on CCDExplorer. It answers accountability more concretely than a badge alone.
5. **Countersign.** Verified merchant agents with receipts, a console and a verify API.
6. **Viale and Kakasa/Cord.** Different products, but each has a concrete user and problem. Viale also tests its claims against live testnet.
7. **The rest of group A.** Individually less proven, but together they make a generic badge check look familiar to reviewers.

## 7. What judges visibly reward

No results exist for this edition, so this draws on the published criteria, the 2025 winners and sponsor posts.

| Evidence | Reading (all inference) |
|---|---|
| "Depth of integration" is the first criterion, and the page says "We're looking for depth" | Inference: identity, registry and payments should each be necessary to the core flow, not added on |
| The official article says "Grants go to projects with real usage rather than the best pitch, and a credible path to production here is what puts a team in view." | Inference: a specific first user or integrator is worth more than a broad vision |
| The 2025 write-up praised a specific problem each time: exam identity fraud, borrower assessment, verified betting | Inference: a narrow domain beats general trust infrastructure |
| All three 2025 write-ups pair verification with privacy, compliance or auditability | Inference: show both what is proven and what stays hidden |
| "Don't give me the data. Give me proof that you have the data." (secondhand, attributed to Peter Marirosans) | Inference: our "yes, without revealing who" moment fits the sponsor's thinking |
| Recent @Concordium posts cover custody, spending rules and accountability for agents handling money | Inference: separating owner, signing key and payment wallet is timely |
| VeriLoan placed 2nd with a README that says "Proof of Concept" | Inference: proof-of-concept polish was enough in 2025; this larger field may set a higher bar |
| "It works: a clear end-to-end demo of the core flow." and "judging is not about transaction counts" | Inference: one complete testnet flow beats many features or high activity |

## 8. Gaps in our idea's coverage and unused angles

### Gaps

| Gap | Why it matters | Suggested fix |
|---|---|---|
| The pitch repeats the brief | "Verify once, badge proves a person, never who" is the sponsor's own framing, and group A already has 11 public entries | Lead with one specific user and one specific problem |
| No named first user or integrator | Path to production is an explicit criterion | Name a real first integrator only if one agrees; otherwise describe the target user and the steps to reach them |
| Accountability stops at the badge | The brief also asks for a record and "a lawful route from an agent back to an accountable owner" | Add an action record and explain the identity disclosure process |
| No existing agent specified | The brief starts from "an AI agent you already run" | Use a real agent with an Ethereum or Solana key and link that key |
| Payment design is generic | Many entries already use x402 | Use a separate payment wallet, a stablecoin, or both |

### Angles little seen or not seen in public entries

**Absence-of-evidence:** this covers GitHub and X only. Private repos and unposted entries may already do these things.

| Angle | What was seen publicly | How it could fit the passport |
|---|---|---|
| Separate payment wallet with proof of control | Not seen in entries. Concordium says "of the 4,465 active agents that carried a payment wallet on 30 November 2026, all but one point it there [owner account]" | Show owner, signing key and payment wallet as separate controls |
| VCHF stablecoin payments over x402 (token type on Concordium not verified) | No visible use; only x402fizzl asking for tokens. Test tokens were announced Dec 4 | Pay for the demo service in VCHF instead of test CCD |
| Lawful route back to the owner | Not seen as a worked-through flow | Show what happens when an agent causes harm: the service never sees the identity, but a lawful disclosure process exists |
| Protocol-Level Locks for agent-to-agent settlement | Not seen | Hold payment until the agreed work is delivered |
| CIS-8 External Key Registry linking a real Solana or EVM key | Only Sentinel Fleet and Scam Shield mention cross-chain linking | Give an existing off-Concordium agent its passport without rebuilding it |
| Verify and Access attribute gating | Seen only in Verified Sommelier and Scam Shield; bounty-gate uses Concordium ZK ID | Prove one attribute the service needs, such as age, alongside the badge |

### Recommendation (inference)

Keep the passport moment, but build it around one existing Ethereum or Solana agent and one service with a real reason to ask who is accountable. Then:

1. Link the agent's existing key, register it and show the badge check.
2. Pay through x402 from a separate, proven payment wallet, in VCHF if test tokens can be obtained in time.
3. Record the action and show the lawful route back to the owner.
4. Show a refusal for an unverified agent.
5. Close with a short mainnet plan and a specific first user.

If time is short, prioritise the separate payment wallet and the lawful route. Both answer the sponsor's stated concerns, and neither was seen in public entries. Confirm technical feasibility before committing; this research did not test any integration.

**Immediate action:** apply and create the project on the Encode page now, since Checkpoint 1 has passed. Ask Encode or the Concordium Discord whether missing it has any effect.

## 9. Unknowns

- Judges' names: not published.
- Criteria weights, and how Encode weighs them: not published.
- Registrant and submission counts: not published.
- Whether missing Checkpoint 1 affects eligibility or judging: not confirmed either way.
- How many of the 110 repos found will be submitted, or are hackathon entries at all: unknown.
- UI and demo quality of current entries and 2025 winners: not viewed.
- How to obtain VCHF test tokens, and whether they work with x402 on testnet: not covered in the notes.
- Private or unposted entries: not visible.
- CCD value when prizes are paid: unknown.

## 10. Sources

**Official and sponsor**
- https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon
- https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club
- https://www.concordium.com/article/concordium-grants-75m-ccd
- https://www.concordium.com/article/ai-agent-custody-architecture
- https://www.concordium.com/article/next-gen-builders-harness-concordiums-privacy-preserving-tech
- https://www.encodeclub.com/programmes/encode-london-2025

**Sponsor and likely-reviewer posts**
- https://x.com/BBilowitzki/status/2118334422042775999
- https://x.com/BBilowitzki/status/2115416529227633089
- https://x.com/PeterMarirosans/status/2121209809416384933
- https://x.com/CryptoJJAstor/status/2083975858495045758
- https://x.com/Concordium/status/2128120025957740802
- https://x.com/Concordium/status/2128463143701758185
- https://x.com/Concordium/status/2128810296101970399
- https://x.com/Concordium/status/2127383638417482058
- https://x.com/Concordium/status/2128173420500423054
- https://x.com/VNX_Global/status/2128782020591628476

**Past winners**
- https://github.com/EggsLeggs/proctora-hackathon
- https://github.com/LuLuKar05/VeriLoan

**Public entries**
- https://github.com/onepolymath/verified-counterparty
- https://verified-counterparty.vercel.app
- https://github.com/maskjelly/warrant
- https://github.com/VladimirRadev/scam-shield-agents
- https://github.com/zynthlabsio/verifiedhire
- https://github.com/a18503982030-sys/trustgate
- https://github.com/dunoil/badgegate
- https://prafullj0shi.github.io/cardprove/
- https://github.com/AgentTrustLabs/agenttrust-x402
- https://x.com/Bobotrades0/status/2128459474327241023
- https://github.com/eddieabasi/countersign
- https://x.com/realeddiebee/status/2122661221786612167
- https://github.com/grahamaine/cord-dapp
- https://cord-dapp.vercel.app
- https://x.com/NeromStudio/status/2128020982807879926
- https://sommelier-terverifikasi.vercel.app
- https://github.com/BotHireAgent/bothire-concordium
- https://github.com/dholmes0207/concordium-trusted-agents-hackathon
- https://x.com/sentinelfleetHQ/status/2128674329705562294
- https://github.com/dzatm/neng-verified
- https://x.com/harsh1900h/status/2128445158836609154
- https://github.com/LumenFromTheFuture/opind-verifier
- https://x.com/Axon_Protocol/status/2121940932937629698
- https://github.com/Theweb3Dan/ajora
- https://x.com/x402fizzl/status/2128815682804408563

**Price and earlier prize source**
- https://api.coingecko.com/api/v3/simple/price?ids=concordium&vs_currencies=usd
- https://teapawt.org/encodeclub/with_replies (mirror of Encode's X post on the 1M CCD prizes)

**Local research files:** `NOTES-concordium.md` and `enc_ta.txt` in `/workspace/hackathons/competition/raw/deep/`; `/workspace/projects/trusted-agents/CLAUDE.md`. GitHub and X entry data come from the notes and were not re-fetched for this draft.


GitHub research issues: https://github.com/yuviji/trusted-agents/issues/15 (competition), https://github.com/yuviji/trusted-agents/issues/11 (late entry), https://github.com/yuviji/trusted-agents/issues/10 (feasibility)

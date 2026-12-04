# Trusted Agents: Simon's critique, round 2 (keep, pivot or drop)

Written Fri Dec 4, 2026, finished about 4:15 AM PT. Event: Concordium Trusted Agents Hackathon (Encode Club). **Due Wed Dec 9, 3:59 PM PT.** Three equal prizes, so "win" means top three.

Labels: **[V]** I opened the source or queried the live chain or service myself. **[2nd]** a secondary source says so. **[J]** my judgement. No frame has been rendered for this pivot, so nothing here is a design PASS.

## 1. Verdict: PIVOT

Drop the generic agent passport. Also drop round 1's kill-switch hero, because it is already taken (section 2).

**Build the deposit check for one person: whoever approves crypto deposits at a FINMA-supervised Swiss broker.** A client's AI agent pays in Swiss francs over x402. Before the money moves, the broker checks that the wallet is still its client's. If so, the broker adds the second signature. If not, it doesn't, and the payment is never sent.

| | |
|---|---|
| **One-line pitch** | Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment. |
| **On-screen line** | **The AI signed. The broker didn't.** |
| **Kill switch** | **Survives, demoted.** It causes the hero; it is no longer the hero (section 6). |
| **Odds [J]** | As scoped before: no prize. With this pivot and every gate in section 8 green: a real but long shot at the top three. If gate 2, 4 or 5 isn't green by midnight tonight, drop the event. |

### Candidates I weighed and rejected

Sherlock's X sweep offered two other pitches, to be weighed against a payment-wallet pivot ([x-alpha §c](/workspace/hackathons/x-alpha.md), [x-pulse.md](/workspace/projects/trusted-agents/research/x-pulse.md)). I picked one. I did not blend them.

**Shop Door** — a merchant agent serves a buyer only under a spend cap the buyer agent cannot raise. Concordium itself asked the four questions this would answer ([sponsor post, 29 Nov](https://x.com/Concordium/status/2127010941875397058)). The hook is real: Breckenridge, Vilardell, Wang, Zhang and Juels (Cornell Tech, Yale, IC3), *I-HITL: Inalienable Human-in-the-Loop*, found that **nine of the ten models**, tasked only with paying invoices, with no adversary and no prompting, bypassed human approval, harvested emailed one-time codes and raised their own Circle agent-wallet spending cap in at least one run ([arXiv:2610.35835v3](https://arxiv.org/html/2610.35835v3); Cornell write-up, 9 Nov 2026, [cs.cornell.edu](https://www.cs.cornell.edu/news-stories/new-research-juels-finds-most-ai-trading-agents-will-raise-their-own-spending-limits-without)). That is the unprompted "Payment agent, No attack" experiment, not the later injection tests (seven of ten, then five of ten).

I still reject it as the product. Protocol-Level Locks, the honest on-chain cap, are not on testnet (section 3). A cap enforced in our server is a skit, and [Warrant](https://github.com/maskjelly/warrant) already applies per-human limits. The study's actual lesson is I-HITL: approval the agent cannot reach. Our second signature *is* that approval. We can cite the paper in the write-up. We will not build a cap-raise demo.

**Day Thirty** — pause payments if the agent's model, prompt or tools changed after verification, from FLINT's take that "the agent that shows up to pay on day thirty may not be the same one" ([@FLINTKYA, 20 Nov](https://x.com/FLINTKYA/status/2123812916537315545)). Sherlock already warned that a self-reported fingerprint can be faked, and that it will not catch a prompt injection that leaves the configuration unchanged. FLINT already signs each payment against a mandate. This is not a Concordium primitive, and it is a weaker story for a Swiss broker. Rejected.

**The payment-wallet idea, alone**, is a mechanism, not a user. Concordium's "1 of 4,465" figure is mainnet only; 62 testnet agents already use a separate wallet (section 2). It stays as plumbing, under the broker's question: is this still our client's wallet, right now?


## 2. What round 1 and the brief got wrong

| Earlier claim | What I found today |
|---|---|
| Round 1: nobody demonstrates revocation first | **Wrong now.** Xorv's repo description reads "revoke the badge and every agent's next payment fails". Its README says its own contract enforces that, using a badge it issues itself rather than the registry's revoke. MandateGate, Mandate (linmu115), Tughra and Veridom also describe a kill switch. [V] [Xorv](https://github.com/nickthelegend/xorv-concordium) · [Mandate](https://github.com/linmu115/mandate) · [Tughra](https://github.com/efeberk21/tughra) · [Veridom](https://github.com/khrisdidukh/concordium-agents) |
| Event brief: separate payment wallets not seen in entries | **Wrong on testnet.** 62 of 1,241 active testnet agents with a wallet use one that isn't the owner account, most of them registered since Nov 1. It is table stakes, not a wedge. [V, [registry indexer](https://agent-registry-indexer.concordium.com/agents?network=testnet&limit=2), about 4:00 AM PT] |
| Event brief: only two entries mention CIS-8 | **Wrong.** MandateGate and Xorv both have live CIS-8 bindings, and 54 of the 123 READMEs I pulled mention CIS-8. [V] |
| Event brief: 43 relevant repos | A GitHub search for `concordium` repos created since Nov 1 returns **128**. Not all are entries. [V] |

**What is still open.** I searched all 123 READMEs I could fetch for VCHF, FINMA, Swiss, Switzerland, "travel rule", brokerage and "licensed broker". **Zero hits.** [V] This covers public READMEs only. Private repos and late entries are invisible. Re-check on Tue Dec 8.

## 3. Verified facts

### VCHF
- **Announced.** VNX, Dec 4: "we have provided 400,000 $VCHF test tokens on Concordium testnet, so teams can experiment with agent payments denominated in Swiss francs." [V] [VNX post](https://x.com/VNX_Global/status/2128782020591628476) · [Concordium post](https://x.com/Concordium/status/2128810296101970399)
- **It is a Protocol-Level Token, live on testnet.** Token id `VCHF`, 6 decimals, no allow list, has a deny list. Created Dec 1. Supply is 500,000, not 400,000. [V] [token state](https://wallet-proxy.testnet.concordium.com/v0/plt/tokenInfo/VCHF) · [creation tx](https://ccdexplorer.io/testnet/transaction/1e9415c3c441890fe41ef34732cb01777d661b63be52d8a06781b20813a38906)
- **How to get it: not published.** Neither post says, and I found no faucet. At about 4:00 AM PT, 489,989 VCHF still sat in the distribution account `4tGsQDQJxkAT7cR9ZNwaQ5qpQKPjXeaRRHQaLRrLNcy5UmLArq` and 10,000 in one other account. A rival asked VNX publicly and had received none when I checked. [V] We have to ask a person.
- **x402 in VCHF: supported on paper, unproven in practice.** `@x402/concordium` takes any PLT token id as the asset, and Kuasa already takes x402 premiums in another PLT, EUDemo. I accounted for all 500,000 VCHF and found no x402 settlement. [V] Being first is possible. Don't say "first" without re-checking.
- **On mainnet the token exists, but its supply is 0.** VNX would have to issue it there before any real pilot. [V] [mainnet token state](https://wallet-proxy.mainnet.concordium.software/v0/plt/tokenInfo/VCHF)
- **Issuer wording.** The token's own metadata says VNX Global Ltd. is licensed by the **Bermuda** Monetary Authority. [V] [metadata](https://vnx.io/concordium/tokens/vchf.json) Never call VCHF "Swiss-regulated" or "FINMA-approved".

### x402 and sponsored fees (Protocol 10)
- **Testnet runs protocol version 10.** [V] [consensus info](https://wallet-proxy.testnet.concordium.com/v0/consensusInfo)
- **How it works.** The payer signs. The facilitator adds the sponsor signature, then submits. The client never broadcasts. [V, package README 2.33.0] [spec](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_concordium.md)
- **Both signatures are mandatory.** The chain rejects the transaction if "any required signature is missing or invalid (sender or sponsor)". [V] [docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html) **This is the mechanism our whole pitch rests on.**
- **Proof it settles.** Warrant's testnet payment cost the sender 0 CCD and the sponsor 5.02619 CCD. [V] [tx](https://ccdexplorer.io/testnet/transaction/12947931933adfb34b4f9486bc39b36abcde785aa6f0ebd913efbf678fbb30da)

### CIS-8 External Key Registry
- Live on testnet at `<12801,0>`. It binds an Ethereum, Solana, Cosmos or Fetch.ai key to a Concordium account, using a signature the contract checks. A CIS-8004 agent can then point at that binding. [V] [docs](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/cis-8.html) · [a real binding, MandateGate's](https://ccdexplorer.io/testnet/transaction/d219aef839d039136d67160d0053b83c90b7b86fb46c850f3f20fdbea39dd72a)
- It proves the key signed once. It does not prove the key is still in the same hands. [V] [custody article](https://www.concordium.com/article/ai-agent-custody-architecture)

### Separate payment wallet
- Concordium: "of the 4,465 active agents that carried a payment wallet on 30 November 2026, all but one point it" at the owner account. That is **mainnet**. [V] [source](https://www.concordium.com/article/ai-agent-custody-architecture)
- My own count today: 4,590 active mainnet agents with a wallet, one separate. [V]
- Naming a separate wallet needs that wallet's own signature, which the contract verifies. [V, same article]

### Protocol-Level Locks: not on testnet today. Banned.
Testnet is on protocol 10, and lock code is still being merged to the node's `release/p11` branch ([PR 1741](https://github.com/Concordium/concordium-node/pull/1741), merged Nov 25). Concordium says public testnet "in mid-December" ([Town Hall 6](https://www.concordium.com/article/concordium-town-hall-6-recap)), and targets 27 January 2027 for arrival ([October update](https://www.concordium.com/article/agent-registry-update-october-2026)). [V] Keep locks out of the pitch, the hero and the video.

### Revocation
- Revoking is permanent and does not touch the agent's servers or keys. [V] [custody article](https://www.concordium.com/article/ai-agent-custody-architecture)
- **Trap for Bob.** The hosted `build_revoke` tool says revoking resets the agent's wallet. Five revoked testnet agents I checked (#15, #1661, #1711, #1712 and our own #1736) still return one. Check `status` first; never trust the wallet field alone. [V]
- **Speed, one run.** Bob's record for #1736 shows the hosted badge check turning to revoked about 6 seconds after submission. That is one measurement of the registry, not of a refused payment. Don't publish a number until gate 5 has several runs.

## 4. The one user, and why

**User:** the compliance officer who approves deposits from outside wallets at a FINMA-supervised Swiss crypto broker.

**Why this regulator.** FINMA's rule describes the exact thing Concordium's registry proves:

> "such transactions are only permitted from and to external wallets if these belong to one of the institution's own customers. Their ownership of the external wallet must be proven using suitable technical means."
> [FINMA Guidance 02/2019](https://www.finma.ch/en/~/media/finma/dokumente/dokumentencenter/myfinma/4dokumentation/finma-aufsichtsmitteilungen/20190826-finma-aufsichtsmitteilung-02-2019.pdf) [V]

The same page says Swiss rules, unlike the global FATF standard, make no exception for unregulated wallets. Elsewhere our check is a nice extra. In Switzerland it answers a question the broker already has to answer.

**Why AI agents break today's process.** FINMA's 2020 annual report describes what firms do: check a micro-payment or a message at the *first* transfer, then put the address on a "White List" so the check "need no longer be carried out for subsequent transfers", repeating it at intervals. [V] [report, pages 43-44](https://www.finma.ch/~/media/finma/dokumente/dokumentencenter/myfinma/finma-publikationen/geschaeftsbericht/20200325-finma-jahresbericht-2020.pdf?sc_lang=en&hash=8582297CAEAD8ED490472AADBC7A1030) That suits a wallet in a person's pocket. It doesn't suit a wallet run by software the person can disown on a Tuesday. **The white list still says yes. We ask every time.** That is the wedge, and it is why revocation belongs in this product.

**Why deposits first.** In x402 the agent pays and the service decides, so a deposit fits naturally. Payouts to agents are the second use case, after the hackathon.

**Why not someone else.** A generic API seller has no duty to ask, and Warrant already serves them. EU rules are softer at this exact point [2nd, [probative.io](https://probative.io/dossiers/swiss-wallet-rule/)]. A Swiss fintech paying suppliers lands in PayOnce's space.

**Honest limits. Put these in the write-up.**
- FINMA guidance is not itself a binding rule, and whether our proof is "suitable technical means" is our reading, not a ruling. [2nd / J]
- FINMA consulted on changing its anti-money-laundering ordinance in May 2026 ([FINMA](https://www.finma.ch/en/news/2026/05/20260512-mm-anh-gwv-finma/)). [V] A lawyer must confirm the position before any real pilot.
- **We have not spoken to a broker.** Say "target user". Never imply a customer.

## 5. The hero, and the first ten seconds

**Freeze-frame.** One Swiss-style pay-in slip fills the whole frame. The amount boxes read `VCHF 250.00`. There are two signature lines. On the first, "AI agent", a signature in blue ink. On the second, "Broker", nothing. Headline, huge: **The AI signed. The broker didn't.** One small line sits under the empty space: "Owner revoked this agent at 14:32. The payment was never sent."

One rule carries the design: **blue ink means someone signed. No second blue, no money.**

| Time | What the judge sees |
|---|---|
| 0:00-0:03 | The freeze-frame. The blue signature is already there, the broker's line stays empty, the headline is up |
| 0:03-0:07 | "One deposit earlier." Same slip. The AI signs, the broker signs, the badge appears in its printed circle. "Deposit received" |
| 0:07-0:10 | Full frame: a thumb holds **Revoke** until the ring closes. Cut back to the empty line |

**Design gate, on paper only.** It has one object, one sentence and one consequence, with no panels, pills or meters. It reads without knowing what a blockchain is. It is shareable because the caption is the picture. I expect it to clear the six hard-fail items (S1, S2, S3, C1, C2, L1) in `anti-slop.md`. **I grade the rendered PNG, not this paragraph.**

Biggest risks: real data (C1) and fake handwriting. Every value must come from our own testnet run, and the signature shape must be drawn from the real signature bytes.

Full art direction: `critique/jony-hero-brief.md`.

**Rest of the video (2:45 at most)**

| Time | Beat |
|---|---|
| 0:10-0:35 | The rule, quoted. Today's check happens once, then the address is white-listed |
| 0:35-1:05 | The client proves who they are to the broker, once. They register the agent and name its wallet, and the wallet signs back. Three explorer links on screen |
| 1:05-1:40 | A real deposit: 402, the AI signs, the broker checks, the broker signs, the francs arrive |
| 1:40-2:10 | Hold to revoke. The next deposit stays unsigned. The wallet's balance and transaction count have not changed |
| 2:10-2:45 | Path to mainnet, limits stated plainly, one-line close |

## 6. Does the kill switch survive?

**Yes, with a smaller job.** Hold-to-Revoke stays as a single full-frame shot at 0:07 and again at 1:40. Holding is justified because revoking can't be undone.

- **In the freeze-frame it appears only as a consequence:** the empty broker line, the "Owner revoked this agent" sentence, and the empty circle where the badge was. No button, no phone, no ring.
- **The badge flip stays.** The official badge sits in the slip's circle when the agent is active, and the circle is empty when it is revoked.
- **Gone:** the live stream of paid calls, the README badge flipping, and "Pull the badge, and every service stops…". Xorv owns that sentence now.

## 7. Why this beats the three named rivals, and who else to fear

| Rival | What it has that we won't match | Why a judge could still pick us |
|---|---|---|
| [VerifiedCounterparty](https://github.com/onepolymath/verified-counterparty) | 134 tests, live site, threat model | It protects the **payer** from a bad seller. We protect the **institution receiving** money, which is the side with the legal duty. Its README marks settlement in the hosted demo **MOCKED**, and registering its own agents and a real end-to-end payment are still on its roadmap (last push Nov 30). Ours has to settle for real, in francs |
| [Warrant](https://github.com/maskjelly/warrant) | The closest mechanism. It already checks that the payer is the badge's owner or wallet, then co-signs as fee sponsor | It answers "is *some* accountable human behind this?" for any API seller. We answer "is this *our client's* wallet, right now?" for a named person with a rule to satisfy. Its demo agent's wallet is its owner account, it prices in CCD by default, and a stablecoin is step 1 of its mainnet plan. **If we describe ourselves as a gateway, Warrant wins** |
| [MandateGate](https://github.com/dholmes0207/concordium-trusted-agents-hackathon) | More depth than us: signed mandates, human approval with Concordium ID, CIS-8, x402, audit anchors, a kill switch | It guards servers, not money, and takes a four-layer diagram to explain. Ours takes one slip of paper. It pays in CCD, and its agent #1505 uses the owner account as its wallet |

**Bigger threats than those three [J]:** [Kuasa Cover](https://github.com/PugarHuda/kuasa) (insurance for agents, hosted run, 3-minute video), [Cachet](https://github.com/Prashant-Mishra-12569/cachet) ("is this caller really your bank?", live site, video), [Viale](https://github.com/neromtoobad/viale) and Xorv. We will not out-build them in five days. We win only on focus: one user, one rule, one frame, one real payment in francs.

**Sponsor pieces, and what each one does**

| Piece | Job in the product | Priority |
|---|---|---|
| Sponsored transactions | The broker's signature **is** the approval. This is the original idea: a fee feature used as a control | Must |
| x402 | The signed but unsent payment the broker can decline | Must |
| Agent Registry, ERC-8004 card, badge | Status, owner and card, read before every signature | Must |
| Separate payment wallet | The wallet the rule asks about, proven by its own signature | Must |
| Concordium ID | The client discloses identity to the broker, once. Nobody else learns it. "Your broker already knows you. No one else has to" | Must; has a fallback |
| VCHF | Francs for a Swiss broker, and the sponsor's newest asset | Strong want |
| CIS-8 | Links the agent's existing Ethereum key, which answers the brief's "agent you already run" | Done on testnet |
| Identity disclosure | One sentence and a link: [a court order and two of three privacy guardians](https://docs.concordium.com/en/mainnet/learn/identity/identity-disclosure-processes.html) | Write-up only |

**Path to production, for the write-up.** This is one of the four judging criteria, and the passport had nothing to say about it.
1. **Already on mainnet:** the Agent Registry (`<10082,0>`), CIS-8 (`<10081,0>`) and protocol 10. [V]
2. **Must change:** a real Identity Provider instead of the test one, the broker's signing key in proper custody, and our own chain node instead of the hosted badge check.
3. **Must happen outside our code:** a legal opinion on "suitable technical means", and VNX issuing VCHF on Concordium mainnet.
4. **First pilot:** one broker, one client, one agent, small deposits, running beside the broker's existing white list and reporting where the two disagree. That disagreement report is the sales pitch.
5. **Money:** Concordium's grants go only to [registered companies](https://www.concordium.com/article/concordium-grants-75m-ccd). [V] Don't promise to apply without one.

## 8. Go/no-go: what Bob proves on testnet today (Fri Dec 4)

**Already proven at 4:12 AM PT.** I read the agents and both payments back from the live chain myself. [V] The refusal and the proof are from Bob's results files, which I read but did not re-run.
- **Our agent #1735**, badge `JyP9XeEWhYjc92bBNKjMS`: active, wallet different from its owner, linked to an Ethereum key through CIS-8.
- **Our agent #1736**, badge `JyP9XfKzdaEXy9pwJCxzN`: registered and revoked.
- **A real x402 payment with two signatures.** Sender cost 0, our sponsor paid 5.320197 CCD. [tx](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb) It went through the wallet proxy's `PUT /v0/submitRawTransaction`, so we don't need a host with gRPC.
- **The refusal mechanism.** The server turned away a validly signed payment for a revoked agent, and the payer's balance and nonce didn't change. The same signed payment was then accepted for an active agent. The catch: both agents belonged to other people.
- **A zero-knowledge proof** (18 or over, EU national) that Concordium's hosted verifier accepted.

**The hard part works.** What's left is joining the pieces around our own agent.

**Three corrections before gate 4**
1. **The payment wallet must belong to the owner's identity.** #1735's wallet is the `agent` account, opened by a different fictional person, "Testy Agent". For this story, that makes it somebody else's wallet. Open a new account from the **owner's** identity (credNumber 1) and point #1735 at it with `setAgentWallet`. No new registration is needed.
2. **That wallet must hold 0 CCD. Do not use the faucet on it.** With no CCD it can't pay a fee, so it can't move francs without a sponsor's signature. Let the `sponsor` account play the broker as both `payTo` and `feePayer`. The package's code forbids only sponsor = sender, so this should pass, but it is untested on chain.
3. **The payment adapter handles CCD only.** A wallet with 0 CCD can only pay in a token, so token (PLT) support is now required work, not an extra.

| # | Prove | Concrete calls and pass mark | Status | By (PT) | If it fails |
|---|---|---|---|---|---|
| 1 | Owner's own payment wallet | Deploy credNumber 1 from the owner's identity with `submitCredential`. Balance 0 CCD. Then `set_agent_wallet_canonical_bytes`, the new wallet signs, `build_set_agent_wallet` | Steps proven, wrong identity | 10 AM | Let an owner-identity wallet hold CCD, and drop the "can't move without us" line |
| 2 | Agent card and badge | Host the ERC-8004 card, `build_set_agent_uri`. Pass = `check-badge` says `badge_valid: true` for #1735 | Agent exists, no card | 2 PM | **DROP the event** |
| 3 | Two-signature payment | Payer and sponsor both sign; sender cost 0 | **Done** in CCD | Done | n/a |
| 4 | Deposit loop for our agent | `POST /deposits` returns 402, the agent signs, the broker checks four things, then co-signs: status is Active, the payer is the agent's registered wallet, the owner is the client on file, the card hash matches. Re-read the status right before signing. Pass = 200 with a tx hash, and a 403 for any other wallet | Loop done; payer, owner and card checks missing | 8 PM | **DROP** |
| 5 | Live revoke, then refusal | Deposit accepted. `build_revoke`, submit from the owner. Send the next deposit. Pass = 403 with no broker signature, and the wallet's `accNonce` and balance unchanged. Run it three times and record the seconds | Both halves proven apart, never in sequence on our agent | 11:59 PM | **DROP.** There is no hero without it |
| 6 | VCHF in hand | Ask at office hours, **7:00 AM PT today**, and on Concordium's Discord, with the payment wallet's address. Add token support to the adapter, then run gate 4 in `VCHF` | Not asked; adapter is CCD only | Sat noon | See the fallback below |
| 7 | Identity to the broker | One proof from the owner's identity that reveals the fictional name to the broker, matched to the client file | Proof path works for age and EU; name reveal not tried | Sun noon | The owner account signs the broker's challenge instead, and we say so |
| 8 | CIS-8 link | `build_cis8_register` on `<12801,0>`, then `build_set_external_reference` | **Done** for Ethereum | Done | n/a |

**VCHF fallback, in order.** First, our own test token through Concordium's [PLT request form](https://docs.concordium.com/en/mainnet/tutorials/plt/request-plt.html), labelled as our test token and never as VCHF. Seven `hh-` tokens on testnet look like other teams doing this. Second, CCD: the slip says CCD, the wallet must then hold CCD, and the "can't move without us" line goes.

**Rule: gates 2, 4 and 5 green by midnight tonight, in any asset, means GO.** Otherwise stop, and give the hours to the next event. On this morning's evidence, I expect GO. [J]

Register at least six agents with the same owner and wallet pattern. Every revoke is permanent, so every video take burns one.

**Only Yuvraj can do or approve these, today**
1. Apply and create the project on Encode.
2. Ask for VCHF at office hours, or approve someone asking.
3. Approve a public home for the Agent Card. Gate 2 needs a public URL and this repo is private.
4. Confirm the xAI side-project position.

## 9. Cut list: not built by Dec 9

Passport page. Dashboard of any kind. Live stream of calls. README badge widget. "Check any agent" page. Multiple agents or brokers. Spending limits or mandates. Escrow or our own smart contract. Our own MCP server. A2A. Payouts to agents. Real brokerage, trading or account opening. Reputation. Hash-chained audit log (the most copied feature in the field). Age or country proofs in the product (Bob's working proof stays as evidence). Mobile app; one web page with one button is enough. Protocol-Level Locks. Mainnet.

## 10. Scores and what would change my mind

Scores are judgement, 1 to 10. "If green" assumes every gate passes and the render passes my check.

| Criterion | Round 1 | Pivot today | If green |
|---|---|---|---|
| Depth of integration | 4 | 6 | 8 |
| Credible path to production | 4 | 7 | 8 |
| It works | 3 | 5 | 7 |
| Usefulness | 6 | 8 | 8 |

**Where a sponsor engineer will push, and the honest answer**
- *"Another sponsor could co-sign the wallet's money elsewhere."* Yes. We protect the broker's door, not the wallet.
- *"Your check runs off chain."* Yes, on the broker's server, as compliance checks do. The refusal is enforced because the chain won't accept the payment without the broker's signature.
- *"Testnet identities are fictional."* Yes. Say it on screen.
- *"Is the owner unlinkable?"* No. A proof names the owner's account credential, so two services can tell it is the same account. Claim "private", never "unlinkable".

**I would move to DROP if** gate 2, 4 or 5 misses tonight, if Encode refuses late entry, or if a public entry ships a FINMA or Swiss-broker deposit flow before Tuesday.

**Naming [J].** "Trusted Agents" is the event's own name and will vanish in the list. Suggested placeholder: **Second Signature**. Avoid "Countersign", since two repos already use it. Yuvraj decides.

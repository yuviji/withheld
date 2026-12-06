# Scope v3: show what the identity proof unlocks (Option A, re-cut)

Claude Code lead, Sun Dec 6, 2026. Asked for by Yuvraj's verdict on the B′ concept reel (Dec 5, 11:51 PM PT: CHANGES). First version written from 12:00 AM PT and passed by the Claude critic at plan stage (`critique/verdicts/2026-12-06-scope-v3.md`). **This version applies Simon's verdict (Dec 6, 12:54 AM PT: REVISE, pick A re-cut, kill B; `critique/scope-v3-verdict.md`, PR #51).** It is a proposal: per the approval-reel rule, nothing past a skeleton gets built until Yuvraj approves the ~2-minute concept reel of A re-cut. Simon gates that reel first, through Farmer.

Labels: **[V]** checked live on testnet or opened at the source (raw notes in `research/scope-v3-sources/`). **[G]** proven by our own gate run (`app/spike/RESULTS-gate0.md`, `RESULTS-gate0b.md`, gate 0c). **[J]** judgement.

Pre-public: this file and `critique/scope-v3-verdict.md` name rivals, and `research/scope-v3-sources/raw/` holds rival READMEs and pages. All three come out (or get the rival names removed) before the repo goes public. Listed in STATE.md "Before making this repo public".

## 0. On one screen

| | |
| --- | --- |
| **What Yuvraj said** | "It just seems like you hit pause and the agent can't transact because some flag is off. To an external person that looks dumb." The name Same Hands is "boring". |
| **The turn** | Lead with what the proof **unlocks**, from the shop's side: a shop that must know one fact about a buyer can sell to that buyer's AI agent, and learns only that fact. The "no" comes from a proof that can't be made, not from a flag. |
| **Hook** | **"The shop needs one fact. Not your name."** Opens on the slip (the shop's side), not on an errand. |
| **Pitch** | **Lend your AI agent one fact about you. Each shop learns that fact. Not your name.** (Not "nothing else": every proof names the owner's account credential, so shops could link the same owner, and the broker gets a last name at onboarding; reel critic r1, Dec 6.) Each shop gets a Concordium zero-knowledge proof of the one thing it must know (21 or older, lives in the EU/EEA, already a customer). The owner can stop lending a fact to one shop, or end the agent at every shop with one revoke. |
| **The pick: A re-cut** | One agent, three demo shops with three different rules (wine shop: 21 or older; rail pass: lives in the EU/EEA; broker: already a customer), one co-signer. Each shop's own sponsor key co-signs only after the proof checks out for that shop and comes from the agent's registered owner, checked live together with registry status and the agent's wallet. The owner sees one ledger of what each shop learned and didn't, and gives consent per fact per shop. |
| **The "no"** | A real proof failure: a second fictional owner, born in 2008, can't prove "21 or older" to the same wine shop, so the shop's line stays empty: "Can't prove 21 or older. The shop didn't sign." Consent withdrawal lives on the owner page. Revoke stays last. |
| **Killed** | Option B (the agent holding the fact as its own credential): no gate 0c, one README "Next" line only (§4). The "take back" beat ("wine refused, rail pass still pays"), which repeated the flag Yuvraj called dumb. The wine-errand hero and the ChatGPT/UCP hook (false, §1). |
| **Kept** | Everything proven on testnet: real agents with their own wallets, x402 with sponsored fees, live registry checks, the owner-only registry key (gate 0), the revoke → refused run, the gate 0b proofs. The slip grammar stays. **The hero is the accepted slip, "21 or older. Name withheld."**, with its denied twin and the owner's ledger. |
| **Cut** | Pause as a headline, a fourth shop, caps and allow-lists, the data API, A2A, an npm package (the self-host hook stays a README snippet), VCHF, any multi-shop screen except the ledger, dashboards, the Verify & Access V1 detour (unless it fits a hard hour). |
| **Name** | Only **Name Withheld** passes the name gate, narrowly and conditionally (§8); Simon: retire Same Hands. Yuvraj picks; we rename nothing until he does. |
| **Mainnet** | The Agent Registry is live on mainnet (5,763 agents) [V]. Plan: a free read-only mainnet status check, labelled "reads mainnet; pays on testnet". A real mainnet run only if Yuvraj already holds a mainnet account; the spend is his call (§7). |

## 1. The real problem

1. **A shop that must know one fact about the buyer has no clean way to learn it from an agent.** The agent-commerce protocols we read carry either nothing verifiable about the owner or a whole identity [V, `scope-v3-sources/market.md` §1]:
   - ACP (OpenAI and Stripe) has `age_verification_required` and `region_restricted` errors and no field to answer them; its buyer object has no age or country.
   - Visa TAP passes masked email and phone and an unverified country code. Skyfire KYAPay's `hid` carries a whole verified identity (names, email). Coinbase's x402 facilitator screens wallet addresses; the merchant learns nothing about the owner.
   - Corrected (Simon, checked): OpenAI's alcohol ban is a listings policy for every shopper, and OpenAI says it is "moving away from a standalone Instant Checkout experience in ChatGPT", so "ChatGPT's checkout won't sell your agent wine" is false. Google UCP's "Orders containing alcohol require ID verification before checkout" is a sample definition in the spec, not a rule, and "claims, not verified facts" is about loyalty benefits. Neither appears in the reel or the README.
2. **Shops that must know one fact exist today.** Wine and spirits sellers (age), services sold only to residents of a region, and brokers, which must know their client and take funds only from them. Law and regulation stay out of the reel and the README; we claim no compliance. Background only in `market.md` §2.
3. **Concordium names the gap itself.** Its Nov 25 article says the one-tap flow "works today" ("you confirm you are over eighteen… That works today"), and then: "the agent presents the proof for you and the errand never stops. That is on the roadmap as the Concordium Agent ID Service… Until it ships, an age-restricted purchase takes one tap from you." Its roadmap lists "Concordium Agent ID Service" (Dec 2026, In Motion) and "Human Consent Request" [V]. Quoted as theirs, with dates.
4. **Agents are already shopping.** Salesforce: AI and agents influenced $77.5 billion of a record $352 billion in global Cyber Week sales (Dec 3, 2026; "influenced", not "drove"; people using AI, not only agents). Akamai: agent payment requests up 145.5% on Black Friday. Checkout.com: 75% of merchants call real-time revocation critical (the survey Concordium's article cites, never our figure). x402 itself is early: about $52.7M across 198.9M transactions (TRM Labs) [V]. We frame x402 as early infrastructure, not traction.

**Who has the problem:** the shop. Merchants who must know one thing about a buyer and nothing more (wine and spirits, region-only services, a broker that takes money only from its own clients), now that buyers send agents. Second: people who want their agent to buy without handing it their passport.

## 2. The field: what's taken, what's open

About 15 public entries already prove a fact about the owner [V, `market.md` §5]. Honest summary (rival names stay in this file and in voiceover notes only, never in public copy):

| Entry | What it already does |
| --- | --- |
| **Fizzl** (live facilitator, testnet + mainnet) | Sellers list the facts they need in `extra.buyerProof`; its facilitator enforces them per seller and remembers the buyer's proof across its sellers. It mainly protects the **buyer** from a fake seller (seller badge, payout wallet). It reports the buyer agent's registry relation after settlement and, per its spec, never refuses on it. Mainnet, a real wallet, a `/judge` button, a 3-minute video, a mandate credential held by the agent's own key. The likeliest first place. |
| **Kuasa** (live, sells wine) | A guard before verify refuses unless the agent is Active in the registry, owned by the principal, and pays from its registered wallet (`guard.ts`, lines 160–176). **That is our core check, already built.** |
| **Viale** (live) | "An AI errand agent that checks every shop on Concordium before it pays"; its Bottle Shop asks for a zero-knowledge 18+ proof from the authorising account and records a wrong-account refusal. The wine-and-errand scene is taken. |
| **Ikäraja** (live) | Ties the proof to the registry owner; 18+ or 20+ per product, consent per order. |
| **Cosignet** | An owner-only per-payee registry switch. |
| Veriflow, QHands, Decline Receipts, HumanLink, Countersign, Verified Sommelier | 18+ and EU residence, mostly one rule per app; Verified Sommelier is an 18+ wine seller on x402 (partial overlap). |
| **Concordium itself** | Its Dec 2, 2025 article uses the same scene: a limited-edition bottle of wine, the 402 asks for proof of age. Good for sponsor fit, nothing for novelty. |

**So per-seller facts, registry-status checks and owner binding are all taken.** What survives, and what the demo leads with:
1. **The shop refuses with its own key.** Fizzl reports the buyer agent's registry relation and never refuses on it; we protect the shop, and the empty line on the slip shows it. (Kuasa also refuses in its own guard; we never say no one else does.)
2. **The owner's disclosure ledger:** one line per shop, "Learned / Didn't learn".
3. **Consent per fact per shop**, anchored on chain and withdrawable: "Stop lending '21 or older' to this shop."
4. **The broker's own-customer rule** as the third shop, beside the identity-provider facts.
5. **The slip:** the accepted slip "21 or older. Name withheld." and its denied twin.

## 3. What is already proven

| Piece | Evidence |
| --- | --- |
| Agents with their own wallets, x402 with a sponsored fee, the merchant's sponsor refusing to sign | `RESULTS-x402.md`, `RESULTS-gates45.md`, `gate5-hero-run.md` (#1741) [G] |
| Revoke → refused payment, 3 of 3 timed runs | `RESULTS-retiming.md` [G] |
| An owner-only registry key (the agent, an outsider and an approved operator were all rejected with `-7201`) | `RESULTS-gate0.md` [G] |
| 21+, EU/EEA residence, "not on a demo country list", a one-attribute reveal, and all three in one presentation, each accepted by Concordium's hosted verifier, 5/5 runs | `RESULTS-gate0b.md` (`8a124a1`) [G] |
| Proofs bound to merchant + agent + nonce: a replay to another merchant is refused by our merchant check; an 18+ proof is refused at the 21+ shop | `RESULTS-gate0b.md` §e, §f [G] |
| The slip grammar: hero 27/27 SHIP, the refusal family approved | `critique/simon-critique-r2.md` |

**What gate 0b does not prove (Simon, checked in the script):** it is proofs against Concordium's hosted verifier only. No registry read, no payment, no wallet tap (every proof is made server-side from a seed), and every identity we held passed every rule. The credential → registry owner link was untested, and gRPC fails from this box.

**Gate 0c (Sun Dec 6, 1:00–1:13 AM PT) closes both cheapest gaps:**

| Piece | Evidence |
| --- | --- |
| A second fictional owner (18, not 21, EU resident) really fails "21 or older": the SDK's own pre-check says no proof can be made; a forced 21+ proof gets 400 `"Invalid cryptographic proofs: The credential was not valid.."` from Concordium's hosted verifier, 5/5; the same owner proves 18+ and EU/EEA residence; the main owner still proves 21+. The refusal never states the age. Account creation cost 0 CCD. | `RESULTS-gate0c-owner2.md` (`720f4d1`, `afe98d6`) [G] |
| The owner lookup works over gRPC from a normal cloud runner (GitHub Actions, read-only, no secrets): #1799's registry owner holds the credential used in our owner proofs; owner2's, the agent's and the owner identity's **second account's** credentials do not (the check is per account, so the owner proves from the registry owner account's own credential). Most reads 150–200 ms, 4 of 18 took 1.8–4.2 s: keep the channel open and fail closed. Still fails from this box; untested from Vercel. | `RESULTS-gate0c-grpc.md` (`be78025`), Actions run 47631603321 [G] |

## 4. Option A, re-cut

**Demo shape:** three demo shops, shown one at a time, each printing its own slip. They appear together only as lines in the owner's ledger.

| Merchant (all "Demo …", fictional) | Rule | What it learns | Proof |
| --- | --- | --- | --- |
| Demo wine shop | 21 or older | "21 or older". Not the birth date, name or address | `addMinimumAge(21)` [G] |
| Demo rail pass (EU-only fare) | Lives in the EU/EEA | "lives in the EU/EEA". Not which country | membership on `countryOfResidence` [G] |
| Demo broker | Already a customer | "the same person who opened account X", by matching the owner's credential to its client file; no new attribute after onboarding | credential match after a one-time onboarding reveal [G for the reveal] |

**Every payment, before the shop's own key co-signs:** the proof is valid at Concordium's verifier for this shop's challenge and statement; it comes from the agent's registered owner, checked live together with registry status (Active) and the agent's wallet; and the owner still lends this fact to this shop. Any "no" leaves the shop's line empty with one reason. Copy rule: "The shop's key co-signs only if the proof comes from the agent's registered owner, checked live with status and wallet." Never "no one else ties proofs to the registry owner".

**Slips:** the shop's line carries what it learned. Accepted (the hero): **"21 or older. Name withheld."** Refused, one reason each, same family as the approved hero:
- **"Can't prove 21 or older. The shop didn't sign."** The second fictional owner (born 2008). A real proof failure (gate 0c).
- "Not a customer of this broker."
- "Owner stopped lending '21 or older' to this shop at HH:MM CET." (owner page action; not a reel beat).
- "Owner revoked this agent at HH:MM CET." (last).

B′'s slip conditions carry over: four slip sizes plus one UI size, a 390 px redraw, shortened hashes, no badge on any refused slip, "Demo …" names.

**The owner's phone page:** the hero is the latest slip. Under it, one ledger object, one line per shop: "Learned: 21 or older. Didn't learn: name, birth date, address." Each line has **"Stop lending '21 or older' to this shop."** That is consent per fact per shop: an owner-only registry key per shop (gate 0's mechanism), so it holds on chain, and the shop's next payment is refused. It never says the shop "un-learns" anything. Concordium's roadmap item "Human Consent Request" is quoted as theirs. Revoke is the last, permanent action.

**How the fact gets there:** the first time a shop asks, the owner's phone shows "Demo wine shop asks: are you 21 or older?" One tap proves it, bound to that shop and that agent. The co-signer keeps that proof as the owner's grant and re-checks it on every payment.
- **The tap on film** is a real Concordium wallet only with Yuvraj's OK (restoring the testnet owner's mnemonic into Concordium Wallet for Web; the extension's terms are his call; the restore itself is unverified). Without it, the beat carries on screen: **"Demo: a test key proves for a fictional owner"**, and the README says the public demo signs owner proofs with a server-held testnet seed.
- **Honest limit:** this is Concordium's own one-tap flow ("works today"). The owner proves once per shop.

**Option B is killed.** No gate 0c for credentials, no issuer. One README "Next" line: "Letting the agent carry the fact itself is on Concordium's roadmap ('Concordium Agent ID Service', Dec 2026, In Motion); not built here."

**Build, re-costed (Simon: about 60 h builder and 35 h designer against about 83 h to Wed noon PT).** One shop template with three configs.

| Work | Builder h | Designer h |
| --- | --- | --- |
| Gate 0c: second test owner (failing 21+), owner lookup over gRPC on a cloud runner (done Dec 6, 1:13 AM) | 3 | — |
| Co-signer with shop policies, one sponsor account per shop, proof check + credential → owner link (fallback: the owner signs the shop's challenge with the registry owner account, labelled) | 12 | — |
| One shop template, three configs, on stock `@x402/core` | 5 | — |
| Consent per shop as owner-only registry keys | 4 | — |
| Agent runner (Agent 1799 paying three shops; the failing owner's attempt) | 4 | — |
| Owner phone page (latest slip, ledger, consent per shop, revoke) | 5 | 8 |
| Slip family: accepted with "what it learned", can't-prove, not-a-customer, consent withdrawn, revoked | 2 | 7 |
| Public judge run on Vercel (shape below), one writer per account, revoke per run handled | 10 | 3 |
| Card re-host (#1799 without the old work email), pre-public cleanup | 3 | — |
| Self-host hook as a README snippet | 1 | — |
| Concept reel and its critic rounds | — | 5 |
| Filming, 3-minute cut, voiceover script, README with real screenshots | 5 | 12 |
| Buffer for critic rounds | 6 | — |
| **Total** | **≈ 60** | **≈ 35** |

**The public run's shape (Simon change 8; decided today):** a **reversible run** a judge can press: Agent 1799 pays the wine shop (accepted slip) → the judge taps "Stop lending '21 or older' to this shop" → the next payment is refused → the judge restores consent → paid. The second owner's can't-prove attempt is one button. Revoke is permanent, so it is not on the public button: it is filmed on #1799 and linked on CCDExplorer. One writer at a time (a lock), rate-limited. It needs `vercel login` plus a lock store (Vercel KV/Upstash on Yuvraj's account). **If neither lands by Sun Dec 6, 6 PM PT,** re-plan to a filmed run plus a static deployed page, and the README says so.

**Risks:** gRPC from Vercel (works from a GitHub runner, gate 0c; fallback named above); the Vercel login and lock store; serverless finalisation waits (14–17 s per payment, gate 0).

### Scope check (Yuvraj's rule: could a solo dev with Claude one-shot this in a day?)

Simon: A re-cut passes the one-shot test narrowly on the concept, not on the deployed, designed thing. The per-shop proof logic is a one-day job (gate 0b did it in an evening). Not a one-day job, and so the headline: a real proof failure from a second test identity; the owner lookup over gRPC; consent per fact per shop held on chain; the broker's own-customer match; the owner's learned/didn't-learn ledger; a deployed, reversible multi-shop judge run with one writer at a time; the designed slip family; and a real wallet tap if Yuvraj OKs it.

## 5. Gaps

- **A failing owner: done (gate 0c, §3).** Slip line, true for both failure modes: "Can't prove 21 or older. The shop didn't sign." Never "Under 21", "Too young" or any age.
- **The owner lookup: done from a cloud runner (gate 0c, §3).** Re-check it on the first Vercel preview; if gRPC fails there, the fallback (the owner signs the shop's challenge with the registry owner account) is used and labelled.
- **The broker's match:** onboarding is one reveal (the name, the only key the Test IDP gives) to the broker alone; after that, payments match the owner's credential to the client file with no new reveal. With a real identity provider the broker would ask for `idDocNo`; untested, so we don't claim it.

## 6. Architecture questions Yuvraj asked (Dec 5, 10:38 PM)

- **Hosted co-signer or a library?** Both, from one module. The check is a `FacilitatorBeforeSettleHook` (`@x402/core` 2.33.0: `onBeforeVerify`, `onBeforeSettle`, which can `abort` with a reason) [V]. A shop can run it in its own facilitator with its own sponsor key, trusting no one; our hosted co-signer is the same hook holding demo shops' keys. No npm publish without Yuvraj (publishing is public).
- **Single point of failure:** a shop that self-hosts has none beyond Concordium's node and verifier (and it can run its own verifier: Concordium ships it as a Docker image). If our hosted co-signer is down, its shops fail closed: no co-signature, no sponsored payment.
- **Latency:** proof checks add about 0.25–1 s [G]; settlement waits for finality (14–17 s on testnet runs). Revoke-to-refusal stays the approved sentence only.
- **The unsponsored gap:** refusing to co-sign stops the sponsored payment, not the wallet. An agent wallet holding CCD can still send a plain transfer to the shop; the shop can't refuse an incoming transfer until account allow/deny lists ship (roadmap 2027+). Said once in the reel and the README.
- **Honesty for engineer judges:** the README says the demo's owner proofs come from a server-held testnet seed (unless the wallet tap is OK'd) and that proofs use Concordium's hosted web3id verifier.

## 7. Mainnet (Yuvraj's call)

- **What exists:** CIS-8004 Agent Registry on mainnet `<10082,0>` with 5,763 agents; Protocol 10 sponsored transactions since Mar 10, 2026; `@x402/concordium` mainnet network id; a hosted mainnet verifier [V, `platform.md` §1].
- **Cost:** under $1 for one register → sponsored payment → revoke → refused run (CCD ≈ $0.002).
- **Blocker:** a mainnet account needs a real identity from Notabene or DTS (ID documents and a selfie; "up to seven days"), plus buying CCD. Only Yuvraj can do either.
- **Plan (Simon change 11):** ship testnet, and the co-signer also reads a real mainnet agent's registry status live (free, read-only), labelled "reads mainnet; pays on testnet". A real mainnet run only if Yuvraj already holds a mainnet account; the spend is his decision.

## 8. Names (Yuvraj picks)

Simon's naming gate (domains don't count):

| Name | Gate | Notes |
| --- | --- | --- |
| **Name Withheld** | **Narrow PASS, conditional, soft collisions** | A form-and-newspaper phrase, printed on the hero line. No live product in our space. Soft on search: a TV production company's site, a punk band, a podcast episode; X handles `@namewithheldlol`, `@nwr`, `@namewithheld`, `@Name_Withheld` (unverified on x.com). npm `name-withheld` / `namewithheld` free. Risk: the judging word is accountability and the name says "hidden". **Hard rule: the proven fact always comes first ("21 or older. Name withheld."), including on the end card.** |
| Need to Know | fail | Unownable phrase. |
| On Good Authority | fail | Three words, not repeated. |
| Good For It | fail | Reads as a credit check. |
| Spoken For | fail | Says the old concept. |
| Same Hands | retire | Yuvraj: "boring". |
| Carded, Permission Slip, Sight Unseen | dropped, hard collisions | A live Shopify age-verification app; a privacy app and a live "approval layer for your AI agent"; a design magazine since 2009. |

No better name passed. If Yuvraj doesn't love Name Withheld, ask for a new round; don't offer the failed names as options.

## 9. Verdicts

| | A as written | B | Lead's first pick (A, B gated) | **A re-cut (Simon's pick)** |
| --- | --- | --- | --- | --- |
| Concordium rubric (depth / path / works / useful) | 7 / 5 / 4 / 6 | 8 / 4 / 2 / 6 | 7 / 5 / 4 / 6 | **8 / 6 / 5–6 / 6** |
| Feasible by Wed noon PT | about 35% deployed and polished | under 10% | about 30% | **about 50% deployed, about 75% filmed** |
| Contest | LOSE expected | LOSE | LOSE expected | **PLACE, long shot** |

Claude critic at plan stage: PASS (`critique/verdicts/2026-12-06-scope-v3.md`), superseded by Simon's REVISE (`critique/scope-v3-verdict.md`). Simon's likeliest judge sentence about A as written: "Nice slip. This is our Verify and Pay demo with three shops." The re-cut answers with a real proof failure, a real wallet tap (if OK'd), the ledger and the broker rule. Fizzl's edge over us: mainnet, a real wallet, deployment, a `/judge` button. Ours: the accepted slip, the owner ledger, consent per fact per shop, the broker's own-customer rule.

**Reel framing (A re-cut):** cold open on the slip, "The shop needs one fact. Not your name." → hackathon → prizes → brief → the shop's problem → pitch → how, one shop at a time: wine shop asks, the owner proves once (labelled demo test key), the shop's key co-signs after its checks, accepted slip "21 or older. Name withheld." → the second owner, born 2008, can't prove it: empty line → rail pass learns "lives in the EU/EEA", not which country → broker: already a customer → the owner's ledger and consent per shop → revoke last (real #1741) → why it wins (rival comparison in voiceover only, factual) → end card with the decision asked.

## 10. Order

| When (PT) | What | Gate |
| --- | --- | --- |
| Sun Dec 6, morning | This revision; gate 0c (done: failing owner, gRPC owner lookup); the ~2-min concept reel of A re-cut | Claude critic, then **Simon's gate via Farmer**, then Yuvraj |
| Sun Dec 6, by 6 PM | Yuvraj: approve A re-cut, wallet restore OK, `vercel login` + lock store, name, mainnet | If no Vercel by 6 PM: filmed run + static page |
| Until Yuvraj approves | Only work that survives any answer: gate 0c, `lead/app-e2e`, email rewrite, card re-host, pre-public cleanup | — |
| After approval (Sun → Mon) | Co-signer and shops, consent per shop, agent runner, owner page, slip family, Vercel judge run | Mon night: deployed flow at 1440×900 and 390 px |
| Tue Dec 8 | Filmed runs (revoke last), 3-min cut, README with real screenshots, voiceover script for Yuvraj, rival re-check, pre-public cleanup (rival names, `scope-v3-sources/raw/`) | Simon's final gate via Farmer |
| Wed Dec 9, to noon | Buffer, Yuvraj's voice, submission readiness | — |

## 11. Copy rules (added to STATE.md's)

- Never "compliant", "age-verified under law", "sanctions screening" or "KYC'd". The country list is "a demo list".
- "Name withheld" only where the shop really received no name (never on the broker's slip), and never without the proven fact before it ("21 or older. Name withheld.").
- No jurisdiction or statute on screen; the wine shop's rule is its own. No ChatGPT/OpenAI/UCP claims.
- Never "take back what it learned"; say "Stop lending '21 or older' to this shop." A shop can't unlearn a fact.
- Never "at once"; say "with one revoke". Never say our flow removes the owner's tap.
- Never "nothing else" about what a shop learns (proofs carry a linkable credential ID); say "that fact. Not your name."
- Never "no one else", "first", "only", "instant", "unlinkable" (say "private"). Never name a rival in public copy; rival comparisons stay in research, notes and internal voiceover, factual.
- Never say Concordium runs, endorses, or built this, or that anything here is the Agent ID Service.
- Quote Concordium's roadmap and articles as theirs, with dates. The 75% figure is Checkout.com's survey. Salesforce: AI "influenced", not "drove".
- Fictional identities and "Demo" shops, said on screen. The owner's test-key tap is labelled unless Yuvraj OKs the wallet.

## 12. Questions for Yuvraj (one message, via Farmer)

1. Approve A re-cut, with B killed.
2. OK restoring the testnet owner's mnemonic into Concordium Wallet for Web for the filmed tap (the extension's terms are yours to accept). Otherwise the tap stays a labelled test key.
3. `vercel login` plus a lock store (Vercel KV/Upstash) by Sun 6 PM PT, or accept a filmed run plus a static page.
4. The name: Name Withheld, or a new round.
5. Mainnet: only if you already have a mainnet Concordium account (a run costs under $1).

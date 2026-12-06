# Scope v3: show what the identity proof unlocks

Claude Code lead, Sun Dec 6, 2026, from 12:00 AM PT. Revised after the critic's REVISE (all 15 must-fixes applied). Asked for by Yuvraj's verdict on the B′ concept reel (Dec 5, 11:51 PM PT: CHANGES). This is a proposal: per the approval-reel rule, nothing past a skeleton gets built until Yuvraj approves the ~2-minute concept reel of the option picked here. Critic verdict: `critique/verdicts/2026-12-06-scope-v3.md`.

Labels: **[V]** checked live on testnet or opened at the source tonight (raw notes in `research/scope-v3-sources/`). **[G]** proven by our own gate run (`app/spike/RESULTS-gate0.md`, `RESULTS-gate0b.md`). **[J]** judgement.

## 0. On one screen

| | |
| --- | --- |
| **What Yuvraj said** | "It just seems like you hit pause and the agent can't transact because some flag is off. To an external person that looks dumb." The name Same Hands is "boring". |
| **The turn** | Stop leading with what the check blocks. Lead with what the proof **unlocks**: an AI agent buying what only a verified person may buy. |
| **Hook** | **"ChatGPT's checkout won't sell your agent wine."** OpenAI's commerce policy (updated Sep 29, 2026) prohibits "Alcoholic beverages (over 0.5% ABV)"; Google's UCP hands alcohol back to a person: "Orders containing alcohol require ID verification before checkout" [V]. On Concordium today the owner confirms with one tap ("That works today", Concordium, Nov 25). Option A takes that tap across shops with different rules. |
| **Pitch** | **Lend your AI agent one fact about you. Each shop learns that, and nothing else.** Each shop gets a Concordium zero-knowledge proof of the one thing it must know (21 or older, lives in the EU/EEA, already a customer). The owner can take one fact back from one shop, or end the agent at every shop with one revoke. |
| **Option A, three shops** | One agent, one errand, three demo shops with three different identity rules, one co-signer. The owner proves each shop's fact once; on every payment the shop's own sponsor key co-signs only after the proof, the agent's registry entry and the owner's grant all check out live. The owner sees one ledger: what each shop learned and what it didn't. |
| **Option B, "Lend the fact"** | Everything in A, but the fact moves into the agent's own Web3 ID credential (CIS-4), tied to its registry owner, so the agent proves "my owner is 21 or older" itself per payment. Our testnet take on the idea Concordium's roadmap calls "AI Agent IDP"; unlike that item, shops trust our issuer, not the chain's ID layer. Nearest prior work: Fizzl's agent-held mandate credential (§2). |
| **Critic's pick** | **A, trimmed to three shops, with B's agent-held credential only as a gated upgrade** (§9). Contest verdict PLACE. The concept reel shows A and doesn't promise B. |
| **Kept** | Everything proven on testnet: real agents with their own wallets, x402 with sponsored fees, live registry checks, the owner-only registry key (gate 0), the revoke → refused run. The slip grammar stays. **The new hero is the accepted slip whose shop line reads "21 or older. Name withheld."** The refused slip becomes the revoke beat, last. |
| **Cut** | Pause as a headline (it becomes "take one fact back from one shop"), a fourth shop (a "listed country" rule brushes our no-sanctions-claim rule), spending caps and allow-lists, the data API, A2A, an npm package (the self-host hook stays a README snippet), VCHF, any multi-shop screen except the owner's ledger, dashboards. |
| **Name** | Same Hands no longer tells this story; the critic says retire it. Only **Name Withheld** passes the name gate (narrowly, §8). Yuvraj picks; we rename nothing until he does. |
| **Mainnet** | The Agent Registry is live on mainnet (5,763 agents) [V]. A full mainnet payment run costs under $1 but needs a real, KYC'd Concordium identity and bought CCD: Yuvraj's call (§7). Free option: the co-signer also reads real mainnet agents' status live. |

## 1. The real problem

1. **Agent checkouts can't sell regulated goods.** None of the eight agent-commerce protocols we read carries one verifiable fact about the owner without the rest of the identity (Skyfire KYAPay sends a verified identity, with names and email) [V, `scope-v3-sources/market.md` §1]:
   - OpenAI's commerce policy (updated Sep 29, 2026) prohibits alcohol, tobacco, nicotine, gambling and self-defence weapons outright. Its feed spec: "Warning and age-restriction fields do not establish purchase restrictions."
   - ACP (OpenAI and Stripe) has `age_verification_required` and `region_restricted` errors, and no way to answer them. Its buyer object has no age or country field.
   - Google's UCP hands alcohol back to a person; its buyer eligibility claims "are claims, not verified facts". AP2's selective disclosure covers card data only.
   - Visa TAP passes masked email and phone and an unverified country code. Skyfire KYAPay's `hid` carries a whole verified identity (`verified` "MUST be `true`", names, email) and lists which screens were run, not their result; no age claim. Coinbase's x402 facilitator screens wallet addresses; the merchant learns nothing about the owner.
2. **The law asks for exactly one fact, at the moment of sale.** California wine delivery: "SIGNATURE OF PERSON AGE 21 YEARS OR OLDER REQUIRED FOR DELIVERY" (B&P 23661.3). The EU's DSA guidelines name alcohol, tobacco and gambling and call zero-knowledge proofs "a suitable basis" for age assurance; the EU age app proves "over 18 without sharing any other personal information". The EU transfer-of-funds rule asks for an ownership check above EUR 1,000 to a self-hosted address [V, `market.md` §2]. Background for research only; the California citation stays out of the reel and the README. We claim no compliance.
3. **Concordium names the gap itself.** Its Nov 25 article says the one-tap flow "works today" ("you confirm you are over eighteen… That works today"), and then: "the agent presents the proof for you and the errand never stops. That is on the roadmap as the Concordium Agent ID Service… Until it ships, an age-restricted purchase takes one tap from you." Its roadmap lists "AI Agent IDP": "Give your agent a selected attribute of your ID so it can verify your details without requesting or interrupting you." [V]
4. **Agents are already shopping.** Salesforce: "AI-powered shoppers and retailers drove $77.5 billion of a record $352 billion in global Cyber Week sales" (Dec 3, 2026; people using AI, not only agents). Akamai: agent payment requests up 145.5% on Black Friday. Checkout.com: 75% of merchants call real-time revocation critical (the survey Concordium's article cites, never our figure). x402 itself is early: about $52.7M across 198.9M transactions (TRM Labs) [V]. We frame x402 as early infrastructure, not traction.

**Who has the problem:** merchants who must know one thing about a buyer (wine and spirits, vapes, betting, EU-only services, brokers that must know their client), and people who want their agent to finish an errand without handing it their passport.

## 2. The field: what's taken, what's open

About 15 public entries already prove a fact about the owner [V, `market.md` §5]. Honest summary:

| Entry | What it already does |
| --- | --- |
| **Fizzl** (live facilitator, testnet + mainnet) | Sellers list the facts they need (`adult`, `eu-residence`, `outside-embargo`…) in `extra.buyerProof`; its facilitator enforces them and remembers the buyer's proof for 30 days (up to 90) across its sellers. v1 binds the proof to the paying account; v2 to one seller origin and the payer address. It reports the buyer agent's registry relation (`owner` / `agent-wallet` / `mismatch`) but never refuses on it. The closest rival. |
| **Fizzl mandate** | A CIS-4 Web3 ID credential the owner gives the agent's own key; "The agent proves, itself, for each payment", with the owner's one-time adult proof; it "also covers a seller's `extra.buyerProof`"; kill switch `revokeCredentialIssuer`. Issuance needed Rust compiled to WASM (the JS SDK can't issue). This is the nearest prior work to Option B. |
| **Veriflow** (live) | 18+ and residence outside a country list, re-checked at every payment, inside one seller package. |
| **Ikaraja** (live) | 18+ or 20+ per product under Finnish law, consent signed per order. |
| Kuasa, QHands, Decline Receipts, HumanLink, Countersign | 18+ and EU residence, mostly one rule per app; HumanLink uses signed statements, not real proofs. |

**So "prove an attribute per seller" is not new.** What no entry we read does [V, `market.md` §5]:
1. One agent, one errand, several shops with **different** rules, shown one at a time, and one owner ledger of what each shop learned **and what it did not**.
2. **Refusing unless the proof's credential belongs to the agent's registry owner** (the CIS-8004 owner of agent #N), checked together with registry status and the agent's wallet at the moment the shop's own key co-signs. Fizzl reports the buyer agent's registry relation but never refuses on it.
3. An owner who can take **one fact back from one merchant** on chain, without stopping the agent elsewhere, and one revoke that ends it at every merchant.
4. A broker's "existing customer" rule beside the identity-provider facts.
5. (Internal only, never in copy: no rival we read uses a 21+ threshold. Not a differentiator.)
6. Option B's increment over Fizzl's mandate is narrow: the age fact itself moves into the agent's own credential, tied to its registry owner. Not a first.

## 3. What is already proven

| Piece | Evidence |
| --- | --- |
| Agents with their own wallets, x402 with a sponsored fee, the merchant's sponsor refusing to sign | `RESULTS-x402.md`, `RESULTS-gates45.md`, `gate5-hero-run.md` (#1741) [G] |
| Revoke → refused payment, 3 of 3 timed runs | `RESULTS-retiming.md` [G] |
| An owner-only registry key (the agent, an outsider and an approved operator were all rejected with `-7201`) | `RESULTS-gate0.md` [G] |
| 21+, EU/EEA residence, "not on a demo country list", a one-attribute reveal, and all three in one presentation, each accepted by Concordium's hosted verifier, 5/5 runs; proof 0.2–0.9 s, verify about 0.25 s | `RESULTS-gate0b.md` (`8a124a1`) [G] |
| Proofs bound to merchant + agent + nonce: a replay to another merchant is refused; an 18+ proof is refused at the 21+ shop | `RESULTS-gate0b.md` §e, §f [G] |
| The slip grammar: hero 27/27 SHIP, the refusal family approved | `critique/simon-critique-r2.md` |

Two gaps from gate 0b: our Test IDP identities differ only in `lastName` (none can fail an age or residence rule without a new test identity), and there is no document number, so a broker match by reveal would use a name. §5 handles both.

## 4. The two options

Both share one demo shape and one hero. **The errand:** the owner tells Agent 1799 "restock the weekend: a case of wine, the EU rail pass, top up my broker account." Three shops, **shown one at a time**, each printing its own slip. They appear together only as prose lines in the owner's ledger ("Learned / Didn't learn").

| Merchant (all "Demo …", fictional) | Rule | What it learns | Proof |
| --- | --- | --- | --- |
| Demo wine shop, sells to 21 or older | 21 or older | "21 or older". Not the birth date, name or address | `addMinimumAge(21)` [G] |
| Demo rail pass (EU-only fare) | Lives in the EU/EEA | "lives in the EU/EEA". Not which country | membership on `countryOfResidence` [G] |
| Demo broker | An existing customer | "the same person who opened account X", by matching the owner's credential to its client file; no new attribute | credential match after a one-time onboarding reveal [G for the reveal] |

**Every payment, before the merchant's own key co-signs:** the agent is Active in the registry, the payer is its registered wallet, the proof is valid at Concordium's verifier for this merchant's challenge and statement, the proof's credential belongs to the agent's registry owner, and the owner hasn't taken this fact back. Any "no" leaves the merchant's line empty with one reason.

**Slips:** the shop's line carries what it learned. **Accepted (the new hero): "21 or older. Name withheld."** Refused: "Owner took back '21 or older' at HH:MM CET." / "Not a customer of this broker." / "Owner revoked this agent at HH:MM CET." One reason per slip, same family as the approved hero. B′'s slip conditions carry over: four slip sizes plus one UI size, a 390 px redraw, shortened hashes, no badge on any refused slip, "Demo …" names.

**The owner's phone page:** the hero is the latest slip. Under it, one ledger object, one line per shop: "Learned: 21 or older. Didn't learn: name, birth date, address." with a "Take back" action. No timeline chrome, no counts. Revoke is the last, permanent action.

### Option A, three shops (the co-signer) — the critic's pick

- **How the fact gets there:** the first time a merchant asks, the owner's phone shows "Demo wine shop asks: are you 21 or older?" One tap proves it, bound to that merchant and agent #1799. The co-signer keeps that proof as the owner's grant and re-checks it on every payment (signature at the verifier, credential → registry owner, grant still on). "Take back" writes an owner-only registry key per merchant (gate 0's mechanism), so it holds on chain, not in our database.
- **Honest limit:** this is Concordium's own one-tap flow, which its article says "works today". Our additions are the different rules per shop, the registry-owner binding, take-back per shop and the ledger. The owner proves once per shop; the co-signer re-checks that stored proof on every payment. On the public demo the owner's proof is made from a disclosed testnet seed on our server; the real path is Concordium Wallet for Web's `requestVerifiablePresentation` or the ID app over WalletConnect (the biggest gap against Fizzl, Veriflow and QHands, who use the real wallet; a wallet set-up may count as a sign-up, so it is escalated to Yuvraj with this doc).
- **Build (work hours):** co-signer with merchant policies, one sponsor account per merchant, proof check + credential→owner link (needs gRPC; blocked on this box; that it works from Node on Vercel is untested [J], so it is gated first) 12 h; a 1 h check of Verify & Access V1 with on-chain request/audit anchors (each proof gets its own CCDExplorer link, as rivals have; if it doesn't fit, the proofs use the hosted web3id verifier and we say so); three shops on stock `@x402/core` 5 h; grants and take-back as registry keys 4 h; the errand runner (Agent 1799 paying three shops) 4 h; owner phone page (latest slip as hero, the ledger, take-back) 10 h (designer 6, builder 4); refusal and accepted slips with "what it learned" 5 h (designer); public judge run on Vercel with one writer per account 8 h; the self-host hook as a README snippet 1 h; filming + 3-min cut + README 14 h. **Builder ≈ 40 h, designer ≈ 25 h.**
- **Risks:** the credential→owner link over gRPC (fallback if gRPC fails: the owner signs the shop's challenge with the registry owner account, labelled as such); the Vercel login; serverless finalisation waits (14–17 s per payment, gate 0).

### Option B, "Lend the fact" (the agent carries it) — gated upgrade only

- **Everything in A, plus:** a Same Hands issuer contract (CIS-4, Concordium's Web3 ID credential registry). When the owner proves "21 or older" once, the issuer checks the proof and the registry ownership, then issues agent #1799 its own Web3 ID credential: "this agent's owner is 21 or older", with the agent's key as the holder. At each merchant the **agent** makes a fresh presentation from that credential, bound to this payment, and the merchant checks it at the verifier. No owner tap per merchant, no seed on our server after onboarding. "Take back" = the owner revokes that one credential on chain (CIS-4 revocation), visible to every merchant at its next check.
- **Why it would be bigger:** it removes the tap Concordium says is still there ("Until it ships, an age-restricted purchase takes one tap from you") with Concordium's own primitives: Concordium ID → CIS-4 Web3 ID → Agent Registry → x402 co-signature. **But it is not new:** Fizzl's mandate already lets an agent prove per payment from its own CIS-4 credential, covering a seller's buyer-proof. B's increment is that the age fact itself sits in the agent's credential, tied to its registry owner.
- **Honest limits:** merchants trust our issuer's check of the owner's proof (an issuer, like any IdP-backed credential; the issuer's checks are open source and each issuance is on chain). Not unlinkable. Our take on the roadmap idea, not Concordium's Agent ID Service, and never said to be.
- **Extra build:** gate 0c, a **3 h hard timebox**: deploy a CIS-4 registry on testnet, issue one Web3 ID credential to an agent key, prove one attribute from it, verify at the hosted verifier, revoke, verify again → refused. The JS SDK cannot issue Web3 ID credentials (Fizzl's `mandate/README.md`), so issuance uses Concordium's own code (`concordium_base`, Concordium's issuer tooling), **never a rival's WASM**. Then the issuer service 8 h and agent-side presentations 6 h. **Builder ≈ 56 h, designer ≈ 27 h.**
- **Two gates, both required:** (1) gate 0c passes by **Sun 2 PM PT**; (2) A's deployed judge run passes the critic at 1440×900 and 390 px by **Mon 8 PM PT**. If either fails, B becomes one README line under "Next", quoting Concordium's roadmap as theirs. No lost design work: same slips, same ledger.
- **Risks:** everything in A, plus CIS-4 tooling in the web SDK, whether the hosted verifier accepts Web3 ID credentials from our issuer, and two more on-chain writes per onboarding.

### Scope check (Yuvraj's rule: could a solo dev with Claude one-shot this in a day?)

Critic's answer, adopted: **A passes narrowly, and only on its owner-side parts.** The per-shop proof logic is a one-day job (our gate 0b did it in one evening; Fizzl's `extra.buyerProof` does it per seller). What is not a one-day job, and so is the headline: refusing unless the proof comes from the agent's registry owner (gRPC, gated); taking one fact back from one shop on chain (owner-only registry keys, gate 0); the broker's own-customer match; the owner's learned/didn't-learn ledger; a deployed multi-shop judge run with one writer per account; the designed slip family. **B passes** (issuance needs Rust compiled to WASM).

## 5. Handling the gaps from gate 0b

- **A failing owner:** we need one owner who fails a rule, or the demo only ever says yes. Ask the Test IDP for a second fictional identity (born 2007, or resident outside the EU). If the Test IDP form won't take chosen values, the "no" beats come from take-back, the broker's customer file and revoke. Creating a test identity on testnet is free and documented, but treat it as a gate, not a promise.
- **The broker's match:** onboarding is one reveal (the name, the only key the Test IDP gives) to the broker alone; after that, payments match the owner's credential to the client file with no new reveal. With a real identity provider the broker would ask for `idDocNo`; untested, so we don't claim it.

## 6. Architecture questions Yuvraj asked (Dec 5, 10:38 PM)

- **Hosted co-signer or a library?** Both, from one module. The check is a `FacilitatorBeforeSettleHook` (`@x402/core` 2.33.0: `onBeforeVerify`, `onBeforeSettle`, which can `abort` with a reason) [V]. A merchant can run it in its own facilitator with its own sponsor key, trusting no one; our hosted co-signer is the same hook holding demo merchants' keys. No npm publish without Yuvraj (publishing is public).
- **Single point of failure:** a merchant that self-hosts has none beyond Concordium's node and verifier (and it can run its own verifier: Concordium ships it as a Docker image). If our hosted co-signer is down, its merchants fail closed: no co-signature, no sponsored payment.
- **Latency:** proof checks add about 0.25–1 s [G]; settlement waits for finality (14–17 s on testnet runs). Revoke-to-refusal stays the approved sentence only.
- **The unsponsored gap:** refusing to co-sign stops the sponsored payment, not the wallet. An agent wallet holding CCD can still send a plain transfer to the merchant; the merchant can't refuse an incoming transfer until account allow/deny lists ship (roadmap 2027+). Said once in the reel and the README.

## 7. Mainnet (Yuvraj's call)

- **What exists:** CIS-8004 Agent Registry on mainnet `<10082,0>` with 5,763 agents; Protocol 10 sponsored transactions since Mar 10, 2026; `@x402/concordium` mainnet network id; a hosted mainnet verifier [V, `platform.md` §1].
- **Cost:** under $1 for one register → sponsored payment → revoke → refused run (CCD ≈ $0.002).
- **Blocker:** a mainnet account needs a real identity from Notabene or DTS (ID documents and a selfie; "up to seven days"), plus buying CCD. Only Yuvraj can do either.
- **Recommendation:** ship testnet, and have the co-signer also check a real mainnet agent's registry status live (free, read-only). If Yuvraj already has a mainnet Concordium account, one real mainnet run under $1 is worth doing on Tuesday.

## 8. Names (Yuvraj picks)

Checked against GitHub (with and without "concordium"), npm and the web; X handles not checked (no access) [V, `scope-v3-sources/names.md`]. The critic applied the 11-question name gate (`critique/anti-slop.md`, Naming): "fewer great candidates beat five okay ones".

| Name | Gate | Story / reason |
| --- | --- | --- |
| **Name Withheld** | **Passes, narrowly. The only pass.** | Printed on the hero: the wine shop's line reads "21 or older. Name withheld." Clear of collisions. Risks: (1) a common phrase, so it's soft to search and own; (2) "withheld" can read as concealment to a judge grading accountability. Rule: never show "Name withheld." without the proven fact before it. |
| Need to Know | fails | Unownable stock phrase; security jargon. |
| On Good Authority | fails | Three words; not repeated the next day. |
| Good For It | fails | Reads as a credit check, not one fact. |
| Spoken For | fails | Romantic; silent on disclosure. |
| Same Hands | retire | Says revoke, which is now one beat; Yuvraj called it boring. |

Dropped earlier for collisions: Undersigned (an AI-agent approvals repo), Says Who (a rival's tagline), Say No More, Vouch, Witness, Notary, Good Hands, Dotted Line. If Name Withheld doesn't land, ask for another round rather than settle.

## 9. Critic's scores and pick

From `critique/verdicts/2026-12-06-scope-v3.md` (Claude critic, Sun Dec 6, ~12:15 AM PT; REVISE on copy, all 15 must-fixes applied in this version; pending Simon). 1–10, judgement.

| | A | B | **Pick: A trimmed, B gated** |
| --- | --- | --- | --- |
| Depth of integration | 8 | 9 | 8 (9 if B lands) |
| Credible path to production | 6 | 5 | 6 |
| It works (polished, deployed, by Wed noon) | 5 | 3 | 5 |
| Usefulness | 6 | 7 | 6 |
| Novelty vs this field | 4 | 5 | 4–5 |
| Reads big in 3 s | 6 | 6 | 6 |
| Feasible by Wed noon PT | 5 | 2 | 6 with the cuts |
| **Contest** | PLACE, long shot | LOSE expected | **PLACE** |

Predicted anti-slop for A's screens: 25/27 with these fixes (NOs: N1, the owner's tap is a disclosed test key; N3, nothing rendered). Neither option is a WIN: Fizzl out-ships us on infrastructure (live mainnet facilitator, real wallet taps, a `/judge` page). We can beat it on the clearest single picture (the accepted slip, "21 or older. Name withheld."), on the owner's ledger of what each shop learned and didn't, on per-shop take-back, and on the broker's own-customer rule.

**What would raise the odds (critic):** the owner's tap in a real Concordium wallet (escalated); the ledger as the second hero image; per-shop take-back timed over three testnet runs before any figure goes in copy; a failing owner from a second Test IDP identity; the deployed judge run by Mon 8 PM.

**Reel framing (critic):** hook "ChatGPT's checkout won't sell your agent wine." plus a source card (OpenAI, UCP); premise "The shop needs one fact. Not your name."; pitch "Lend your AI agent one fact about you. Each shop learns that, and nothing else."; how, one shop at a time: one errand, three rules → the shop asks, the owner taps once, the shop's own key co-signs after four checks, accepted slip "21 or older. Name withheld." → same agent, next door, the ledger → take one fact back (wine refused, rail pass still pays), then revoke last. Honest limit: "Today the owner taps once per shop. Letting the agent carry the fact itself is on Concordium's roadmap, not built here." Why it wins, on screen with no rival named: "One agent. A different rule at every shop. You see what each one learned, and take it back one shop at a time." Rival comparison in the voiceover only, factual.

## 10. Order

| When (PT) | What | Gate |
| --- | --- | --- |
| Sun Dec 6, early morning | This doc, critic pick, then the ~2-min concept reel of the picked option (hackathon → prizes → brief → problem → premise → what → how → why it wins → end card) with voiceover and short captions | critic (structure, text density, scope), then a milestone to Farmer |
| Until Yuvraj approves | Only work that survives any answer, in this order: the credential→owner link over gRPC (first; fallback named in §4), the second test identity, the Verify & Access V1 check, app-e2e fixes, email rewrite, card re-host. Gate 0c only if Yuvraj wants B | — |
| After approval (Sun → Mon) | Co-signer and merchants, grants and take-back, errand runner, owner phone page, slip family, Vercel judge run | Mon night: deployed flow at 1440×900 and 390 px |
| Tue Dec 8 | Filmed runs (revoke last), 3-min cut, README with real screenshots, voiceover script for Yuvraj, rival re-check | Simon's final gate via Farmer |
| Wed Dec 9, to noon | Buffer, Yuvraj's voice, submission readiness | — |

## 11. Copy rules (added to STATE.md's)

- Never "compliant", "age-verified under law", "sanctions screening" or "KYC'd". The country list is "a demo list".
- "Name withheld" only where the shop really received no name (never on the broker onboarding slip), and never without the proven fact before it ("21 or older. Name withheld.").
- No jurisdiction or statute on screen; the wine shop's rule is its own.
- Never "at once"; say "with one revoke". Never say our flow removes the owner's tap unless B ships.
- Never name a rival in public copy (rival comparisons live in research and notes only).
- Never say Concordium runs, endorses, or built Same Hands, or that Option B is the Agent ID Service or a version of "AI Agent IDP".
- Never "first", "only", "instant". Never "unlinkable"; say "private".
- Quote Concordium's roadmap and articles as theirs, with dates. The 75% figure is Checkout.com's survey.
- Fictional identities and "Demo" merchants, said on screen.

## 12. Questions for Yuvraj

1. Approve A (three shops; B only as a gated upgrade) and the pitch ("Lend your AI agent one fact about you. Each shop learns that, and nothing else."), after the reel.
2. The name: Name Withheld (the only one that passes the gate), or another round.
3. **The owner's tap in a real Concordium wallet** (Concordium Wallet for Web, or the ID app over WalletConnect). Rivals do it for real; setting up a wallet identity may count as a sign-up, so it's yours to OK or do.
4. Mainnet: do you already have a mainnet Concordium account? If yes, OK to spend under $1 of CCD on one real run?
5. Still open from #49: `vercel login` and testnet-only keys in Vercel env.

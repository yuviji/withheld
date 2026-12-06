# Scope v3: show what the identity proof unlocks

Claude Code lead, Sun Dec 6, 2026, 12:00 to 1:00 AM PT. Asked for by Yuvraj's verdict on the B′ concept reel (Dec 5, 11:51 PM PT: CHANGES). This is a proposal: per the approval-reel rule, nothing past a skeleton gets built until Yuvraj approves the ~2-minute concept reel of the option picked here. Critic verdict: `critique/verdicts/2026-12-06-scope-v3.md`.

Labels: **[V]** checked live on testnet or opened at the source tonight (raw notes in `research/scope-v3-sources/`). **[G]** proven by our own gate run (`app/spike/RESULTS-gate0.md`, `RESULTS-gate0b.md`). **[J]** judgement.

## 0. On one screen

| | |
| --- | --- |
| **What Yuvraj said** | "It just seems like you hit pause and the agent can't transact because some flag is off. To an external person that looks dumb." The name Same Hands is "boring". |
| **The turn** | Stop leading with what the check blocks. Lead with what the proof **unlocks**: an AI agent buying what only a verified person may buy. |
| **Hook** | "Your AI agent can't buy a bottle of wine." Today's agent checkouts ban it (OpenAI's commerce policy lists "Alcoholic beverages (over 0.5% ABV)") or hand it back to a person (Google's UCP: "Orders containing alcohol require ID verification before checkout") [V]. |
| **Pitch (both options)** | **Lend your AI agent one fact about you, never your identity.** Each shop gets a Concordium zero-knowledge proof of the one thing it must know (21 or older, lives in the EU, already a customer) and learns nothing else. You can take any fact back, or end the agent everywhere at once. |
| **Option A, "Four doors"** | One agent, one errand, four demo merchants with four different identity rules, one co-signer. The owner proves each shop's fact once, from the phone; on every payment the shop's own sponsor key co-signs only after the proof, the agent's registry entry and the owner's grant all check out live. A feed shows the owner what each shop learned and what it didn't. |
| **Option B, "Lend the fact"** | Everything in A, but the fact moves into the agent: the owner's proof is turned into an on-chain Web3 ID credential (CIS-4) held by the agent, so the agent proves "my owner is 21 or older" itself, per payment, with no tap from the owner. The owner revokes one fact on chain. A working testnet version of the "AI Agent IDP" on Concordium's roadmap. |
| **Critic's pick** | See §9 (filled from the verdict). |
| **Kept** | Everything proven on testnet: real agents with their own wallets, x402 with sponsored fees, live registry checks, owner-only pause key (gate 0), the revoke → refused run, and the slip (27/27). The slip stays the hero. |
| **Cut** | Pause as a headline (it becomes "take one fact back"), spending caps and allow-lists, the "data API" merchant, A2A, npm publishing, VCHF, dashboards of metrics. |
| **Name** | Same Hands no longer tells this story. Shortlist in §8 (lead pick: **Name Withheld**). Yuvraj picks; we rename nothing until he does. |
| **Mainnet** | The Agent Registry is live on mainnet (5,763 agents) [V]. A full mainnet payment run costs under $1 but needs a real, KYC'd Concordium identity and bought CCD: Yuvraj's call (§7). Free option: the co-signer also reads real mainnet agents' status live. |

## 1. The real problem

1. **Agent checkouts can't sell regulated goods.** None of the eight agent-commerce protocols we read carries a verifiable fact about the owner to the merchant [V, `scope-v3-sources/market.md` §1]:
   - OpenAI's commerce policy (updated Sep 29, 2026) prohibits alcohol, tobacco, nicotine, gambling and self-defence weapons outright. Its feed spec: "Warning and age-restriction fields do not establish purchase restrictions."
   - ACP (OpenAI and Stripe) has `age_verification_required` and `region_restricted` errors, and no way to answer them. Its buyer object has no age or country field.
   - Google's UCP hands alcohol back to a person; its buyer eligibility claims "are claims, not verified facts". AP2's selective disclosure covers card data only.
   - Visa TAP passes masked email and phone and an unverified country code. Skyfire KYAPay lists which screens were run, not their result, and has no age claim. Coinbase's x402 facilitator screens wallet addresses; the merchant learns nothing about the owner.
2. **The law asks for exactly one fact, at the moment of sale.** California wine delivery: "SIGNATURE OF PERSON AGE 21 YEARS OR OLDER REQUIRED FOR DELIVERY" (B&P 23661.3). The EU's DSA guidelines name alcohol, tobacco and gambling and call zero-knowledge proofs "a suitable basis" for age assurance; the EU age app proves "over 18 without sharing any other personal information". The EU transfer-of-funds rule asks for an ownership check above EUR 1,000 to a self-hosted address [V, `market.md` §2]. Background for copy only; we claim no compliance.
3. **Concordium names the gap itself.** Its Nov 25 article: "the agent presents the proof for you and the errand never stops. That is on the roadmap as the Concordium Agent ID Service… Until it ships, an age-restricted purchase takes one tap from you." Its roadmap lists "AI Agent IDP": "Give your agent a selected attribute of your ID so it can verify your details without requesting or interrupting you." [V]
4. **Agents are already shopping.** Salesforce: "$77.5 billion of a record $352 billion in global Cyber Week sales" driven by AI shoppers and retailers (Dec 3, 2026). Akamai: agent payment requests up 145.5% on Black Friday. Checkout.com: 75% of merchants call real-time revocation critical (the survey Concordium's article cites, never our figure). x402 itself is early: about $52.7M across 198.9M transactions (TRM Labs) [V]. We frame x402 as early infrastructure, not traction.

**Who has the problem:** merchants who must know one thing about a buyer (wine and spirits, vapes, betting, EU-only services, brokers that must know their client), and people who want their agent to finish an errand without handing it their passport.

## 2. The field: what's taken, what's open

About 15 public entries already prove a fact about the owner [V, `market.md` §5]. Honest summary:

| Entry | What it already does |
| --- | --- |
| **Fizzl** (live facilitator, testnet + mainnet) | Sellers list the facts they need (`adult`, `eu-residence`, `outside-embargo`…); its facilitator enforces them and remembers the buyer's proof for 30 days, bound to the **paying wallet** and seller. Mandate credential with limits. The closest rival. |
| **Veriflow** (live) | 18+ and residence outside a country list, re-checked at every payment, inside one seller package. |
| **Ikaraja** (live) | 18+ or 20+ per product under Finnish law, consent signed per order. |
| Kuasa, QHands, Decline Receipts, HumanLink, Countersign | 18+ and EU residence, mostly one rule per app; HumanLink uses signed statements, not real proofs. |

**So "prove an attribute per seller" is not new.** What no entry we read does [V, `market.md` §5]:
1. One agent, one errand, several merchants with **different** rules, on one screen, with an owner feed of what each merchant learned **and what it did not**.
2. Binding the proof to the agent's **registry owner** (the CIS-8004 owner of agent #N), checked together with registry status and the agent's wallet at the moment the merchant's own key co-signs. Fizzl binds to the payer wallet.
3. An owner who can take **one fact back from one merchant** on chain, without stopping the agent elsewhere, and one revoke that ends it at every merchant.
4. A broker's "existing customer" rule beside the identity-provider facts.
5. A 21+ threshold (everyone else uses 18+ or 20+). Small, but it is the US wine rule.
6. The agent holding the fact itself (Option B): no entry does this; Concordium lists it as a roadmap item.

## 3. What is already proven

| Piece | Evidence |
| --- | --- |
| Agents with their own wallets, x402 with a sponsored fee, the merchant's sponsor refusing to sign | `RESULTS-x402.md`, `RESULTS-gates45.md`, `gate5-hero-run.md` (#1741) [G] |
| Revoke → refused payment, 3 of 3 timed runs | `RESULTS-retiming.md` [G] |
| An owner-only registry key (the agent, an outsider and an approved operator were all rejected with `-7201`) | `RESULTS-gate0.md` [G] |
| 21+, EU/EEA residence, "not on a demo country list", a one-attribute reveal, and all three in one presentation, each accepted by Concordium's hosted verifier, 5/5 runs; proof 0.2–0.9 s, verify about 0.25 s | `RESULTS-gate0b.md` (`8a124a1`) [G] |
| Proofs bound to merchant + agent + nonce: a replay to another merchant is refused; an 18+ proof is refused at the 21+ shop | `RESULTS-gate0b.md` §e, §f [G] |
| The slip: hero 27/27 SHIP, the refusal family approved | `critique/simon-critique-r2.md` |

Two gaps from gate 0b: our Test IDP identities differ only in `lastName` (none can fail an age or residence rule without a new test identity), and there is no document number, so a broker match by reveal would use a name. §5 handles both.

## 4. The two options

Both share one demo shape and one hero. **The errand:** the owner tells agent 1799 "restock the weekend: a case of wine, the EU rail pass, top up my broker account." Three or four merchants, each printing its own slip.

| Merchant (all "Demo …", fictional) | Rule | What it learns | Proof |
| --- | --- | --- | --- |
| Demo wine shop (US rule) | 21 or older | "21 or older". Not the birth date, name or address | `addMinimumAge(21)` [G] |
| Demo rail pass (EU-only fare) | Lives in the EU/EEA | "lives in the EU/EEA". Not which country | membership on `countryOfResidence` [G] |
| Demo broker | An existing customer | "the same person who opened account X", by matching the owner's credential to its client file; no new attribute | credential match after a one-time onboarding reveal [G for the reveal] |
| (optional fourth) Demo exchange | Not resident in a listed country (a demo list, not a sanctions screen) | "not in the list" | non-membership [G] |

**Every payment, before the merchant's own key co-signs:** the agent is Active in the registry, the payer is its registered wallet, the proof is valid at Concordium's verifier for this merchant's challenge and statement, the proof's credential belongs to the agent's registry owner, and the owner hasn't taken this fact back. Any "no" leaves the merchant's line empty with one reason.

**Slips:** the merchant's line carries what it learned. Accepted: "21 or older. Name withheld." Refused: "Owner took back '21 or older' at HH:MM CET." / "Not a customer of this broker." / "Owner revoked this agent at HH:MM CET." One reason per slip, same family as the approved hero.

**The owner's phone page:** the feed of slips (newest first) and, per merchant, the one fact it holds with a "Take back" action. Revoke is the last, permanent action.

### Option A, "Four doors" (the co-signer)

- **How the fact gets there:** the first time a merchant asks, the owner's phone shows "Demo wine shop asks: are you 21 or older?" One tap proves it, bound to that merchant and agent #1799. The co-signer keeps that proof as the owner's grant and re-checks it on every payment (signature at the verifier, credential → registry owner, grant still on). "Take back" writes an owner-only registry key per merchant (gate 0's mechanism), so it holds on chain, not in our database.
- **Honest limit:** the proof is made once per merchant, not per payment, as Fizzl does. On the public demo the owner's proof is made from a disclosed testnet seed on our server; the real path is Concordium Wallet for Web's `requestVerifiablePresentation` or the ID app over WalletConnect (stretch, and a wallet set-up may count as a sign-up: escalate).
- **Build (work hours):** co-signer with merchant policies, one sponsor account per merchant, proof check + credential→owner link (needs gRPC; blocked on this box, works from Node on Vercel, gate first) 12 h; three merchants on stock `@x402/core` 5 h; grants and take-back as registry keys 4 h; the errand runner (agent 1799 paying three merchants) 4 h; owner phone page with feed and take-back 10 h (designer 6, builder 4); refusal and accepted slips with "what it learned" 5 h (designer); public judge run on Vercel with one writer per account 8 h; the self-host package (same check as an `onBeforeSettle` hook) 3 h; filming + 3-min cut + README 14 h. **Builder ≈ 40 h, designer ≈ 25 h.**
- **Risks:** the credential→owner link over gRPC (fallback: the owner signs the merchant's challenge with the registry owner account, labelled); the Vercel login; serverless finalisation waits (14–17 s per payment, gate 0).

### Option B, "Lend the fact" (the agent carries it)

- **Everything in A, plus:** a Same Hands issuer contract (CIS-4, Concordium's Web3 ID credential registry). When the owner proves "21 or older" once, the issuer checks the proof and the registry ownership, then issues agent #1799 its own Web3 ID credential: "this agent's owner is 21 or older", with the agent's key as the holder. At each merchant the **agent** makes a fresh presentation from that credential, bound to this payment, and the merchant checks it at the verifier. No owner tap per merchant, no seed on our server after onboarding. "Take back" = the owner revokes that one credential on chain (CIS-4 revocation), visible to every merchant at its next check.
- **Why it's bigger:** it is the thing Concordium says is missing ("Until it ships, an age-restricted purchase takes one tap from you") built on testnet with Concordium's own primitives: Concordium ID → CIS-4 Web3 ID → Agent Registry → x402 co-signature. It answers "what does identity unlock" literally: the errand never stops.
- **Honest limits:** merchants trust our issuer's check of the owner's proof (an issuer, like any IdP-backed credential; the issuer's checks are open source and each issuance is on chain). Not unlinkable. Not Concordium's Agent ID Service, and never said to be.
- **Extra build:** gate 0c first (2 h, Sunday morning, before any B work): deploy a CIS-4 registry on testnet, issue one Web3 ID credential to an agent key, prove one attribute from it, verify at the hosted verifier, revoke, verify again → refused. Then the issuer service 8 h and agent-side presentations 6 h. **Builder ≈ 56 h, designer ≈ 27 h.** If gate 0c fails by Sun 2 PM PT, B falls back to A with no lost design work (same slips, same feed).
- **Risks:** everything in A, plus CIS-4 tooling in the web SDK, whether the hosted verifier accepts Web3 ID credentials from our issuer, and two more on-chain writes per onboarding.

### Scope check (Yuvraj's rule: could a solo dev with Claude one-shot this in a day?)

No for both. Each needs several live, gated chain integrations working together (Concordium ID proofs bound to the registry owner, owner-only registry keys, per-merchant sponsor accounts, x402 settlement with refusal, and in B a CIS-4 issuer), a deployed multi-merchant demo a judge can press, and a designed slip family and phone feed. A one-day build would be one seller gating 18+, which is what the field already has. [J]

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

## 8. Name shortlist (Yuvraj picks)

Checked against GitHub (with and without "concordium"), npm and the web; X handles not checked (no access) [V, `scope-v3-sources/names.md`].

| Name | Mood | Story | Collisions |
| --- | --- | --- | --- |
| **Name Withheld** (lead pick) | classic | The wine shop's line reads "21 or older. Name withheld." Every merchant gets its one fact, never who. | Clear |
| Need to Know | tough | Each merchant learns exactly what it needs to know. | Soft (unrelated repos) |
| On Good Authority | classic | The shop never sees your ID; it has it on good authority. | Soft |
| Good For It | tough | A verified person is good for every payment the agent makes. | Clear/soft |
| Spoken For | aesthetic | Every agent is spoken for, and says only what's asked. | Clear |
| Same Hands (fallback) | tough | Fits revoke, not the one-fact idea. | Clear |

Dropped for collisions: Undersigned (an AI-agent approvals repo), Says Who (a rival's tagline), Say No More, Vouch, Witness, Notary, Good Hands, Dotted Line.

## 9. Critic's scores and pick

(Filled from `critique/verdicts/2026-12-06-scope-v3.md`.)

## 10. Order

| When (PT) | What | Gate |
| --- | --- | --- |
| Sun Dec 6, early morning | This doc, critic pick, then the ~2-min concept reel of the picked option (hackathon → prizes → brief → problem → premise → what → how → why it wins → end card) with voiceover and short captions | critic (structure, text density, scope), then a milestone to Farmer |
| Until Yuvraj approves | Only work that survives any answer: gate 0c (if B), the second test identity, the credential→owner link over gRPC, app-e2e fixes, email rewrite, card re-host | — |
| After approval (Sun → Mon) | Co-signer and merchants, grants and take-back, errand runner, owner phone page, slip family, Vercel judge run | Mon night: deployed flow at 1440×900 and 390 px |
| Tue Dec 8 | Filmed runs (revoke last), 3-min cut, README with real screenshots, voiceover script for Yuvraj, rival re-check | Simon's final gate via Farmer |
| Wed Dec 9, to noon | Buffer, Yuvraj's voice, submission readiness | — |

## 11. Copy rules (added to STATE.md's)

- Never "compliant", "age-verified under law", "sanctions screening" or "KYC'd". The country list is "a demo list".
- "Name withheld" only where the merchant really received no name (never on the broker onboarding slip).
- Never say Concordium runs, endorses, or built Same Hands, or that Option B is the Agent ID Service.
- Never "first", "only", "instant". Never "unlinkable"; say "private".
- Quote Concordium's roadmap and articles as theirs, with dates. The 75% figure is Checkout.com's survey.
- Fictional identities and "Demo" merchants, said on screen.

## 12. Questions for Yuvraj

1. Approve the picked option and the pitch ("Lend your AI agent one fact about you, never your identity."), after the reel.
2. Pick a name from §8, or ask for another round.
3. Mainnet: do you already have a mainnet Concordium account? If yes, OK to spend under $1 of CCD on one real run?
4. Still open from #49: `vercel login` and testnet-only keys in Vercel env.

# Simon's verdict: scope-v3 options (PR #51), will it actually win?

- Date: Sun Dec 6, 2026, about 1:00 AM PT. Signed by Simon.
- Artifact: `research/scope-v3.md` and sources at `e89e01e` (`lead/scope-v3`). Nothing is built for v3 yet.
- How I graded: a Claude critic job (`simon.sh trusted-agents scope-v3`) did the evidence pass. Its full verdict and raw evidence are box-only at `/workspace/projects/trusted-agents-review/scope-v3-job/` (`VERDICT.md`, `evidence/`, `probe/`). I re-checked the claims that decide the call myself (marked **checked**). Everything else is judgement.
- **Internal file: it names rivals. It goes on the pre-public removal list with the rival READMEs.**

## VERDICT: REVISE. Recommended pick: A, re-cut. Kill B now.

Neither option is a WIN as written. The lead's own pick (A trimmed, B gated) is LOSE-expected, and I do not sign it off. A re-cut of A is a PLACE: top three, which pays the same 1M CCD as first, about a one in four chance. Fizzl is the likeliest first place, and its entry is better than anything we can build in three days on infrastructure.

| | A (three shops) | B (A + agent-held credential) | Lead's pick (A, B gated) | **A re-cut (my pick)** |
| --- | --- | --- | --- | --- |
| One-shot test (solo dev + Claude, one day) | Passes narrowly: concept yes, deployed and designed no | Passes (credential issuance is not a day), but the gain is invisible on screen | Same as A | Same as A, plus a real proof failure |
| Concordium rubric (depth / path / works / useful) | 7 / 5 / 4 / 6 | 8 / 4 / 2 / 6 | 7 / 5 / 4 / 6 | **8 / 6 / 5–6 / 6** |
| Wow and wedge | Best single image in the field (the accepted slip), but the story is Concordium's own year-old wine example | Same picture | Same | Accepted slip + its denied twin + the ledger |
| Demo | Needs a deployed multi-shop run; unproven | Worse | Same as A | Reversible public run + filmed real-wallet tap |
| Feasible by Wed noon PT | about 35% deployed and polished | under 10% | about 30% | about 50% deployed, about 75% filmed |
| Contest | **LOSE expected** | **LOSE** | **LOSE expected** | **PLACE, long shot** |

Rank: 1. A re-cut. 2. A as written. 3. B (last, and don't build it).

## Why not SIGN OFF (what I checked)

1. **The hook is false. Checked.** "ChatGPT's checkout won't sell your agent wine" fails. OpenAI's alcohol ban is a listings policy for every shopper. OpenAI's merchants page says it is "moving away from a standalone Instant Checkout experience in ChatGPT", so there is no checkout to refuse. The Google line ("Orders containing alcohol require ID verification before checkout") is a sample definition in the spec, not a rule, and "claims, not verified facts" is about loyalty benefits, not age. Drop the source card. Open on "The shop needs one fact. Not your name."
2. **The wine-and-errand hero is already taken, twice. Checked live.**
   - Viale (`viale.nerom.site`) is "an AI errand agent that checks every shop on Concordium before it pays". Its Bottle Shop asks for a zero-knowledge 18+ proof from the account that authorised the errand, and a wrong-account refusal is recorded.
   - Concordium's own Dec 2, 2025 article uses the same scene (a limited-edition bottle of wine, the 402 asks for proof of age). Great for fit with the sponsor, nothing for novelty.
   - Verified Sommelier is an 18+ wine seller with x402. It is a partial overlap only.
3. **The "no rival does this" list mostly fails. Checked in source.**
   - Kuasa (live, sells wine) runs a guard before verify that refuses unless the agent is Active in the registry, is owned by the principal, and pays from its registered wallet (`packages_merchant_src_guard.ts`, lines 160–176). That is our core mechanism, already built by a rival.
   - Ikäraja ties the proof to the registry owner. Cosignet has an owner-only per-payee registry switch. Fizzl's wallet refuses a badge that is not yours (`badge_not_yours`).
   - What survives: the **disclosure ledger** ("Learned / Didn't learn"), **consent per fact per shop**, **the broker's own-customer rule**, and **the slip**.
4. **Gate 0b proves less than the doc leans on. Checked in the script.** 26/26 is real, but it is only proofs against Concordium's hosted verifier. No registry read, no payment, no wallet tap (every proof is made server-side from a seed), and every identity we hold passes every rule. The headline differentiator ("proof's credential belongs to the registry owner, at co-sign") is untested, and gRPC fails from this box (probed).
5. **Beat 4 repeats what Yuvraj rejected.** "Take one fact back: wine refused, rail pass still pays" is the same owner-written registry flag he called "dumb", just per shop. The "no" must come from a proof failing. Also, a shop cannot unlearn a fact, so "take back" is a C1 risk.
6. **Hours are undercounted by about half.** Counting the reel and its critic rounds, the judge-run lock, revoke-per-run, card re-host, cleanup and a failing second owner, the load is about 60 h builder and 35 h designer against about 83 h to Wed noon. The build has not started, and `vercel login` has been pending since Dec 5 evening.

## Fizzl: exactly how each option collides or beats it

What Fizzl is, checked live Dec 6: a solo builder with a live **mainnet** facilitator (42 sponsored payments, 4 from outside Fizzl, real 18+ proof from the Concordium app, an agent under an owner's mandate revoked from a phone), a testnet `/judge` page with one button, a proof page that re-reads 14 claims from the chain, a 3-minute video, and a Trust Index anchored daily.

- **Direction.** Fizzl mainly protects the **buyer** from a fake seller (it checks the seller's badge and payout wallet). We protect the **shop** from an unauthorised agent. Its facilitator reports the buyer agent's registry relation after settlement and, per its spec, never refuses on it. That is our one clean difference, and the slip is how we show it.
- **Option A.** Collides on per-seller facts and prove-once proofs (Fizzl enforces different facts per seller today). Beats it on the picture (the accepted slip), the owner ledger, consent per fact per shop, and the broker rule. **Loses on mainnet, real wallet, deployment and judge button.** A judge who clicks both will find Fizzl more real.
- **Option B.** Collides head-on with Fizzl's mandate, a credential held by the agent's own key, which the owner can revoke and which covers a seller's required fact. B's increment (the age fact inside that credential) is invisible on screen.
- **Rule for copy:** never name Fizzl or any rival publicly. Never say "no one else". Rival comparisons stay in voiceover and notes, and are factual.

## Names (naming gate; domains do not count)

- **Name Withheld: narrow PASS, conditional, soft collision.** It is a form-and-newspaper phrase and it is printed on the hero line. No live product in our space. Soft on search and ownability:
  - `namewithheld.com` is a live TV production company's site ("Name Withheld Productions", 1999–2016); a Quebec punk band of the same name (2001, album "Speechless", 2009); a podcast episode titled "Name Withheld!".
  - X: `@namewithheldlol` (joke account, about 2,500 followers), `@nwr` ("Name Withheld by Request", 2008), `@namewithheld` (personal, 11 followers), `@Name_Withheld` (6 posts). **X handles are unverified on x.com**; I used the X user search and a mirror.
  - GitHub, npm and app stores: nothing in the space. npm `name-withheld` and `namewithheld` are free.
  - Risk unique to this event: the judging word is accountability, and the name says "hidden". It works only if the slip always prints the proven fact first ("21 or older. Name withheld."). Keep that pairing as a hard rule, including on the end card.
- **Fail:** Need to Know (unownable phrase), On Good Authority (three words, not repeated), Good For It (reads as a credit check), Spoken For (says the old concept), Same Hands (retire).
- **Dropped on collision by the critic:** Carded (a live Shopify age-verification app, "Carded: Age Verification & ID"), Permission Slip (a privacy app, and a live "approval layer for your AI agent"), Sight Unseen (a design magazine since 2009).
- No better name passed. If Yuvraj does not love Name Withheld, ask for a new round. Do not offer the failed names as options.

## Required changes (REVISE). 1–6 must land before the concept reel is cut

1. **Kill B now.** No gate 0c. One README "Next" line, quoting Concordium's roadmap ("Concordium Agent ID Service", Dec 2026, In Motion) as theirs.
2. **The reel's "no" is a real proof failure, not a flag.** Mint a second fictional Test IDP owner (born 2008; `app/spike/01b-issue-identity.mjs` lets us pick the values). Same wine shop asks; no proof can be made; the shop's line stays empty ("Can't prove 21 or older. The shop didn't sign."). Per-shop withdrawal moves to the owner page. Revoke stays last.
3. **Rename "take back" to consent per shop**, anchored on chain, withdrawable: "Stop lending '21 or older' to this shop." Never "take back what it learned". Cite Concordium's own "Human Consent Request" roadmap item as theirs.
4. **Replace the hook.** Drop the ChatGPT/UCP source card. Open with "The shop needs one fact. Not your name." and the shop's side (the slip), not "send your agent on an errand".
5. **Real wallet tap on film.** Ask Yuvraj to OK restoring the owner's testnet mnemonic into Concordium Wallet for Web for the filmed tap (the extension's terms are his call). The restore is **unverified**. If he says no, the tap beat carries "Demo: a test key proves for a fictional owner" on screen.
6. **Narrow the differentiator to what holds.** "The shop's key co-signs only if the proof comes from the agent's registered owner, checked live with status and wallet." Never "no one else ties proofs to the registry owner". The strong lines are the ledger, consent per fact per shop, and the broker's own-customer rule. Make the broker the third shop, not an afterthought.
7. **Unblock the gRPC gate without Vercel.** Run the owner lookup once as a read-only GitHub Actions job (no secrets) or on the first Vercel preview. Until it passes, the fallback (the owner signs the shop's challenge) is the plan, and labelled as such.
8. **Decide the public run's shape today.** A reversible run (errand, withdraw consent, refused, restore, paid) with the revoke filmed and linked on CCDExplorer, or a fresh agent per run behind a rate limit. Escalate `vercel login` and the lock store as one blocking ask. If neither lands by Sun 6 PM PT, re-plan to a filmed run plus a static deployed page, and say so in the README.
9. **Re-cost the plan** at about 60 h builder and 35 h designer. One shop template with three configs. Drop the Verify & Access V1 detour unless it fits a hard hour.
10. **Pre-public hygiene on the schedule:** remove `research/scope-v3-sources/raw/` (rival READMEs and pages) and this file's rival names before the repo goes public; re-host #1799's card without the old work email.
11. **Mainnet:** keep the free read-only mainnet status check, labelled "reads mainnet; pays on testnet". A real mainnet run only if Yuvraj already holds a mainnet account; the spend is his decision.
12. **Fix the doc's wrong lines:** the §1 ChatGPT/UCP claims, the §2 "what no entry does" list (items 1–3), the "failing owner is uncertain" hedge in §5, and the Salesforce wording (AI "influencing" the $77.5B, not "driven").

## Judge fit

No judges are named. "Encode and Concordium review every demo", so the likely reviewers are Concordium engineers (the CTO, the director of engineering, a former Concordium security engineer). The theme is their own marketing, so it fits. The novelty does not: they have seen this scene from their own team and from several entries. The likeliest judge sentence about A as written is "Nice slip. This is our Verify and Pay demo with three shops." The re-cut answers it with a real proof failure, a real wallet tap, the ledger and the broker rule. Engineers will mark down a server-held identity seed and the legacy hosted verifier, so say so honestly in the README.

## What I could not verify

X handles (not on x.com), Fizzl's logged-in wallet UI, whether a Test IDP identity restores into the wallet extension, gRPC from Vercel, and the code of several rivals (README only). All hours, odds and scores are judgement.

## Decisions this needs from Yuvraj (one message, via Farmer)

(a) Approve A re-cut with B killed. (b) OK the wallet restore for the filmed tap. (c) `vercel login` plus a lock store by Sun 6 PM PT, or accept a filmed run with a static page. (d) The name: Name Withheld, or a new round. (e) Mainnet only if he already has an account.

Final gate: the concept reel of the re-cut comes back to me through Farmer before it goes to Yuvraj.

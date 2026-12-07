# STATE — trusted-agents

**Official design gate, Dec 4 round 2 (Swiss slip v3): FAIL on C1, 26/27 (96%).** Keep the composition. Comment recorded on yuviji/trusted-agents#8. Canonical: `critique/simon-critique-r2.md`, “Design gate, Dec 4 (round 2).”

**Jony, later on Dec 4:** the hero, the twin and both crops have been filled from Bob's one gate 5 run (`app/gate5-hero-run.json`, commit `9cdac00`, agent #1741) via `design/build-from-run.sh` in `REAL-RUN` mode. Simon passed the frames 27/27 (round 3). The name on the slip is `Agent 1741`, which now matches the Agent Card (gist revision `22b4d3c0`). The footer disclosure has been dropped. After that, Jony fixed hero spacing and the signature clearance (`9c89b39`, `d2f1b99`). Simon passed those changed visuals at `d2f1b99`: still 27/27 SHIP, no re-gate needed. The on-chain pin still points at gist revision `f92f5375` (old name, `active: true`): never write that the card shows Revoked; only that the registry shows Revoked.

**Simon, Dec 4 round 3:** official grade is SHIP, 27/27. The README export at `3bc017e` landed in PR #29. Conditions of use are in `design/readme/MANIFEST.md`. The Agent Card rename (`Agent 1741`; footer disclosure dropped) was a data-label change only. The later spacing and signature fixes at `d2f1b99` also pass: still 27/27 SHIP, no re-gate needed.

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: Sun Dec 6, 2026, ~6:15 PM PT (America/Los_Angeles) by the Claude Code lead (session 5 of Dec 6: the deployable judge path, critic PASS r2 27/27; PR `lead/judge`)
Last updated previously: Sun Dec 6, 2026, ~3:15 PM PT (America/Los_Angeles) by the Claude Code lead (session 4 of Dec 6: concept reel v5, critic PASS r4 26/27; co-signer skeleton, critic PASS r3; PR `lead/reel-v5`)
Last updated previously by the Claude Code lead: Sun Dec 6, 2026, ~10:35 AM PT (session 3 of Dec 6: Simon's app-e2e fixes plus the refusal slips, critic PASS r2 27/27; DISCLOSURE.md dropped; PR `lead/app-e2e`)
Last updated previously by the Claude Code lead: Sun Dec 6, 2026, ~4:50 AM PT (session 2 of Dec 6: email rewrite done, card re-host blocked on #52, pre-public cleanup and DISCLOSURE draft; PR `lead/rehost`)
Last updated previously by the Claude Code lead: Sun Dec 6, 2026, ~4:45 AM PT (concept reel v4: Simon's concept-v3 FAIL fixed, critic PASS r2; PR #51 `lead/scope-v3`)
Last updated previously by the Claude Code lead: Sun Dec 6, 2026, ~2:30 AM PT (Simon's scope-v3 REVISE applied, gate 0c, A re-cut concept reel)
Last updated previously by the Claude Code lead: Sun Dec 6, 2026, ~12:50 AM PT (scope v3 first version)
Last updated previously by the Claude Code lead: Sat Dec 5, 2026, ~11:45 PM PT (concept reel of scope B′ + gate 0, PR `lead/concept`)
Last updated previously by Jony: Sat Dec 5, 2026, ~9:35 PM PT (`scope-v2`, PR #48, now on main at `344e507`)
Last updated previously by the Claude Code lead: Sat Dec 5, 2026, ~5:30 PM PT (session 1: README teaser r3, PR `lead/teaser`)
Last updated previously by Jony: Sat Dec 5, 2026, 4:10 PM PT (Dec 5 handoff; merged `origin/main` into `worktree-jony`)
Last updated previously by Bob: 2026-12-05 4:15 PM PT (`filming-agent-and-prep` closing handoff; PR #39 on `main` at `48babf7`)
Last updated previously: 2026-12-05 3:50 PM PT by Bob (`same-hands-name` closing handoff; PR #36 on `main` at `1de3462`); 2026-12-05 3:20 PM PT by Bob (`one-page-app`, PR #35, now on `main` at `85bcea7`); 2026-12-04 6:09 AM PT by Bob (`timing-copy`, PR #34, now on `main`); 2026-12-04 6:06 AM PT by Bob (Jony's hero fixes, PR #33, now on `main`; Simon passed `d2f1b99` at 27/27 SHIP, no re-gate); 6:03 AM PT by Bob (`retiming` on `worktree-retiming`, PR #32, now on `main`); 5:45 AM PT by Bob (merging PR #30 `worktree-wallet-binding` into `main`); 5:43 AM PT by Bob (readme-visuals, PR #31, now on `main`); 5:38 AM PT by Bob (merge `worktree-jony` / PR #29 into `main` after #28, resolving STATE.md); 5:37 AM PT by Bob (wallet-binding follow-up on `worktree-wallet-binding`).
Last sessions kept from all sides:
- Jony, 5:15 AM PT, `slip-c1-pass` on `worktree-jony` (later: hero-run fill, round 3 should-fixes, README export at `3bc017e`; then footer/label drop `ac8a186`, spacing `9c89b39`, signature clearance `d2f1b99`).
- Bob, 5:20 AM PT, `deposit-gates` gate 5 hero run on `worktree-deposit-gates`, now on `main` via PR #28. One fresh agent (#1741) with its own wallet made a deposit, was revoked, and had its next signed deposit refused. Values: `app/gate5-hero-run.md`. Gates 1 to 5 were already green, so it is still **GO** by Simon's rule ("gates 2, 4 and 5 green, in any asset").
- Bob, 5:30–5:37 AM PT, `wallet-binding` on `worktree-wallet-binding`, PR #30. The shared-wallet hole is closed: **our broker** now refuses a wallet that two Active agents share, and a payment whose signed memo names another agent. Proven live on testnet, see `app/spike/RESULTS-wallet-binding.md`. The registry and the contract still allow a shared wallet.
- Bob, 5:49–6:03 AM PT, `retiming` on `worktree-retiming`. Revoke-to-refusal timed again on the current broker, three fresh agents, 3 of 3. Timing table: `app/spike/RESULTS-retiming.md`.
- Bob, 6:09 AM PT, `timing-copy` on `worktree-timing-copy`. Copy only: one approved timing sentence in the README, the old figure out of the current docs, and notes for the demo video.
- Bob, Dec 5, 3:20 PM PT, `one-page-app` on `worktree-one-page-app`. Milestone 1 of the local one-page app in `app/web/`. One real deposit was accepted on testnet, and a revoked agent was refused live. See the one-page-app handoff. Merged to `main` via PR #35 (`85bcea7`).
- Bob, Dec 5, 3:45 PM PT, `same-hands-name` on `worktree-same-hands-name`. Merged PR #35, then named the product **Same Hands** (PR #36, on `main` at `1de3462`). See the same-hands-name handoff.
- Bob, Dec 5, 3:40 to 4:10 PM PT, `filming-agent-and-prep` on `worktree-filming-agent-and-prep`. Filming agent **#1799** (Active, own wallet, card pinned), one co-signed smoke deposit, a slip fix, a full-history secret scan, a submission-ready README and the deadline lines. See the filming-agent-and-prep handoff.
- Jony, Dec 5, 4:10 PM PT, handoff on `worktree-jony`. Merged `origin/main`. README `teaser.gif` from the Same Hands reel (`6aa002a`, `9d3a2c7`, Refs #14). See Jony handoff (Dec 5, 2026).
- Lead session 1, Dec 5, 4:11 PM PT on. Teaser r3 (crop fix plus Simon's reel notes) merged with Jony's branch by PR. See "Lead session 1 (Dec 5)" below.
- Jony, Dec 5, 5:30 to 9:35 PM PT, `scope-v2` on `worktree-scope-v2` (PR #48, merged at `344e507`, docs only). See "Scope v2 (Jony, Dec 5)" below.
- Lead, Dec 5, 9:25 to 11:45 PM PT, `lead/concept`: B′ concept reel (critic PASS r3), gate 0 on testnet. See "Lead: B′ concept reel and gate 0 (Dec 5 night)" below. **Superseded by scope v3** (Yuvraj: CHANGES, 11:51 PM).
- Lead, Dec 6 from 12:00 AM PT, `lead/scope-v3`: scope v3, gate 0b; then Simon's REVISE applied, gate 0c, the A re-cut concept reel. See "Lead: scope v3, Option A re-cut (Dec 6)" below.
- Lead, Dec 6, 2:51 to ~4:45 AM PT: concept reel v4 (Simon's concept-v3 FAIL fixed), critic PASS r2, milestone to Farmer for Simon's changed-beat re-check.
- Lead, Dec 6, 4:22 AM PT on, `lead/rehost`: email rewrite done, card re-host blocked (#52), pre-public cleanup, DISCLOSURE draft (dropped in session 3). See "Lead: history rewrite, card re-host, pre-public cleanup" below.
- Lead session 3, Dec 6, 4:47 to ~10:40 AM PT, `lead/app-e2e`: Simon's app-e2e fixes 1–5 plus the refusal slips, critic PASS r2 27/27. See "Lead: app-e2e fixes and refusal slips" below.
- Lead session 5, Dec 6, 3:07 to ~6:15 PM PT, `lead/judge`: the deployable judge path (real wine-shop payment with a Concordium ID proof, live registry checks and the shop's sponsored x402 co-sign; Agent 1849 refused at the verifier), critic PASS r2 27/27. Deploy request #58. See "Lead: the judge path, deployable" below.
- Lead session 4, Dec 6, 10:20 AM to ~3:15 PM PT, `lead/reel-v5`: concept reel v5 (Yuvraj's v4 CHANGES), critic PASS r4 26/27; co-signer policy-check skeleton, critic PASS r3. See "Lead: concept reel v5 and the co-signer skeleton" below.


## Lead: the judge path, deployable (Dec 6, session 5, 3:07 PM to ~7 PM PT)

**Done: a judge page with two real functions, ready for Yuvraj's Vercel. Lead critic: PASS r2, 27/27, SHIP band, no hard fails (contest: PLACE once deployed). Merged by PR `lead/judge`.** This is Simon's scope-audit item 1 (due Mon Dec 7, 6 PM PT) and item 4 (no text under 14 px). Deploy request to Farmer: issue #58 (project from `main`, root `app/judge`, 5 env vars, public production URL). **Not deployed yet**: only Farmer's Vercel connector can do it.
- **What a judge presses** (`app/judge/`, contract `CONTRACT.md`, deploy `DEPLOY.md`, design `DESIGN-NOTES.md`):
  - **Agent 1799 pays 1.00 CCD to the Demo wine shop.** The shop issues a one-time challenge, and the owner proves "21 or older" (a Concordium ID proof made on our server from proof material only, labelled "Demo: a test key proves for a fictional owner"). Then `checkPayment` (app/cosigner) checks the verifier, binding, registry Active, payer = registered wallet, proof from the registry owner and on-chain consent. Only then does the shop's own sponsor key co-sign the x402 payment. The slip reads "The AI signed. / So did the shop." and "21 or older. Name withheld.", with links to CCDScan and CCDExplorer.
  - **Agent 1849 (new: second fictional owner, born 2008, own wallet).** The verifier answers 400, so the slip reads "Can't prove 21 or older. The shop didn't sign." Nothing is sent.
  - **Consent row (recorded):** the owner withdrew "21 or older" from the shop on chain (`b5aa7236…`), the next payment was refused, then consent was restored (`98c2e692…`).
  - Runs stream as NDJSON and the slip fills in place. Without keys or funds, the page shows the recorded real runs ("Recorded run · Concordium testnet").
- **First real accepted payment that carries all three together** (proof + live registry checks + sponsored x402), Dec 6, 3:20 PM PT: tx `39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5` (sponsor = the shop, agent fee 0). Later accepted runs: `b2a7af2b…`, `8d44730a…`, `b4e7bb96…` (through the page's buttons), plus the critic's own runs. All of them are in `app/judge/README.md` and `recorded-runs.json`.
- **New on testnet:** wine shop sponsor `2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw` (topped up to ~3000 CCD); Agent 1849 (badge `JyP9UxpNp4nuWbeM6VbBa`, owner `3wL5zaFz…`, wallet `3NQq1rF1…eckyM`); Agent 1799's wallet topped up to ~600 CCD. Consent key `sameHands.consent.wine` (owner-only registry metadata; absent = lent). #1799 is still Active and lends again.
- **Owner lookup:** gRPC first. From this box it falls back to HTTPS (the account address is the SHA-256 of its first credential, and the wallet proxy + CCDScan confirm the deployment). It fails closed. Limit: it sees the first credential only.
- **Lock:** per-instance without Redis (a nonce clash returns "busy"; no double spend). An Upstash store needs Yuvraj's OK on their terms. **Funds floor:** live runs switch off when the shop has under 60 CCD or the agent under 10 CCD. Top up on the mornings of Dec 10 and 11 (`app/judge/scripts/top-up.mjs`, DEPLOY.md).
- **Tests:** judge 28/28, cosigner 44 (+2 live skipped), web 39/39. The four approved slip frames re-render with 0 px difference. Smallest text: 18 px on the page, 15 px on the slip, at 1440/768/390.
- **Critic rounds:** r1 REVISE 25/27 (the refusal repeated 3–4×, funds could run dry, consent not visible, server-clock time, CONTRACT wording) → **r2 PASS 27/27**. Open follow-ups (not blocking): put CCDExplorer first in the links row and add "CCDScan can take a minute to list a new transaction." for a fresh run (CCDScan lagged ~30–50 s); peek the rate-limit counters before taking the lock; consent row wording ("Recorded:" first); a plainer no-keys reason. Verdicts are in `critique/verdicts/2026-12-06-judge-path-r{1,2}.md`.
- **GitHub email:** at about 4:20 PM PT, pushes of gmail-authored commits were refused (GH007). By about 5:50 PM PT they worked again. Noted on #52. "Keep my email private" may now be on, which would unblock the gist re-host: test it with a throwaway gist first.

**Next (in order):**
1. Farmer deploys (#58). Then: check `/api/state` `live:true`, press 1849 then 1799 on the `*.vercel.app` URL, confirm gRPC or the fallback works from Vercel, and check that `/dev/fixture-server.mjs` returns 404. Put the URL in the README.
2. Simon audit item 3 (Tue noon): the positioning line in the README and the video. Item 5: the filmed wallet tap only with Yuvraj's OK. Item 6 (only if 1–5 are done by Tue 6 PM): a read-only mainnet registry check on the page.
3. #55 leftovers on the old broker app (`app/web`): T3 slip scale ~0.8, re-shoot the registry-error frame, raise the mobile headline scale, and scrub the "critic"/"Simon" wording from `app/web/README.md` and `dev/standin.mjs`. Film #1799 sign → revoke → send (now unblocked; revoke ends #1799's judge runs, so do it **after** judging or on another agent — decide first).
4. The ≤3:00 submission video plan, the README with real screenshots of the deployed page, pre-public cleanup (rival names, `research/scope-v3-sources/raw/`), and the card re-host once the gist test passes.


## Lead: concept reel v5 and the co-signer skeleton (Dec 6, session 4, 10:20 AM to ~3:15 PM PT)

**Reel v5: done, lead critic PASS r4, 26/27 (96%), no hard fails (only NO: the disclosed TTS voice). Simon's gate is next, via Farmer; then Yuvraj.** It answers Yuvraj's v4 CHANGES ("still feels like a kill switch").
- File: `/workspace/pitch-videos/concordium/same-hands-concept-v5.mp4`, sha1 `e1c95bd8b1c3a9b5c883dbe676a2f655340dc3e9`, 2:14.70, 1080x1920, 60 fps, −14.0 LUFS, −1.5 dBTP. Notes (storyboard, VO, r1–r4 fix maps, transcript, density, sound, real vs concept): `/workspace/pitch-videos/concordium/critique/concept-v5-notes.md`. Verdicts `concept-v5-verdict-r{1,2,3,4}.md` in that folder. Stills `frames/concept-v5/`. Earlier renders in `drafts/concept-v5-r{1,2,3}.mp4`.
- What changed from v4: it opens on the wine shop's signed line ("The shop needs one fact. Not your name." / "21 or older. Name withheld."). A new beat covers where facts come from ("A real identity provider checks an ID and a selfie, then signs the facts." / "A proof can't change a signed birth date."; Concordium docs support "identity documents and a selfie", no provider named). The second owner is labelled "Test identity: we chose its birth date." and is followed by the verifier's real rejection. Three unlocks follow (wine, rail, broker), then the owner's ledger. Revoke and stop-lending are one VO clause in the ledger beat. Why it can win: "by design, one payment carries a Concordium ID proof, a live Agent Registry check and x402. The shop's key won't sign until every check passes." (tagged Concept), plus "Concordium's Agent Registry is already on mainnet." It ends on the real #1741 accepted slip, tagged "Real · testnet · Dec 4", with a dated past-tense VO, then the end card "Approve this direction?" / "Rename it: Name Withheld?". The fine print dates each real item (payment Dec 4, proofs Dec 6) and says "Concordium testnet test identities: we set their attributes; no document check." It names no rivals and shows no scores.
- Critic rounds: r1 FAIL C1 ("Nobody can just type in a birth date" sat beside a test identity whose birth date we typed in; the why line restated rather than argued) → r2 FAIL C1 ("On testnet today, Agent 1741 pays…" was false, #1741 is revoked) → r3 FAIL C1 (the fine print dated the proofs Dec 4) → r4 PASS.
- Source: pitch-videos branch `lead/concordium-v5` (worktree `.worktrees/concordium-v5`, off `lead/concordium-v3`), commits `8b613ea` … `bec93bf`. **Not merged into pitch-videos `master`**, the same as v4: merge after Simon passes it.
- Honest weak point: no single real payment yet carries a proof, a registry check and x402 together. A deployed run that does is what moves the contest call (lead critic: PLACE, long shot) toward WIN.

**Co-signer skeleton: `app/cosigner/`, critic PASS r3.** Verdicts `critique/verdicts/2026-12-06-cosigner-skeleton-r{1,2,3}.md`. It is a library plus tests only (allowed before approval): three demo shop policies (wine 21+, rail EU/EEA, broker existing customer) and `checkPayment`, which signs only when every check is `ok: true`. The checks are challenge (single-use, expiring, never re-issued nonces; statement must match the shop's rule), proof at Concordium's hosted verifier, binding to shop and agent, customer (broker), registry Active, payer = registered wallet, proof credential = registry owner (gRPC; `ok: null` from this box, so it never signs here), and consent (default `ok: null`; a stub is opt-in and reported). Age cutoff in UTC. Commits `cc28b9c`, `4bdb7dd`, `08581f9`, `8e68b2d`, `96bce65`, `ea2ec63`, `3f803fd`, `0de0cca`. Tests: cosigner 44 + 2 live (`LIVE=1`, read-only, Dec 6 1:21 PM PT: #1799 owner all checks pass but owner lookup `null`; owner2 refused at the verifier), app/web 39/39, agent-card 7/7, 20-broker 16/16 (one earlier 15/16 was a live-network flake, not this branch). No CCD spent, nothing written to chain.
- Builder findings for the build: the broker can match on the credential ID with a "reveals nothing" date range (verifier accepted); 21+ cutoffs move daily, so the shop records the exact statement at challenge time; the broker's client-file match and the owner check overlap unless the client file holds a different credential. Open nits for the shop-server job: R3-1 … R3-5 in the r3 verdict (e.g. a junk proof burns the challenge, so the shop server should re-issue and retry once).
- New refusal lines (critic-passed, not yet designer-confirmed): "Can't prove EU/EEA residence. The shop didn't sign.", "Can't prove Agent N's owner is a customer. The broker didn't sign.", "Owner stopped letting Agent N pay this broker.", "The proof came back too late. The shop didn't sign.", "The shop couldn't check what it asked for.", "The proof wasn't made for this payment.", "The proof isn't from Agent N's owner.", "The shop couldn't look up Agent N's owner."

**Next (in order):**
1. Simon gates reel v5 via Farmer (milestone sent with this session). If he passes it, Farmer sends it to Yuvraj; merge pitch-videos `lead/concordium-v5` into `master` then. If Simon finds more, the designer fixes those beats only.
2. Yuvraj on #49: approve the v5 direction, the wallet restore, **`vercel login` + lock store (the Sun 6 PM PT cutoff is close; after it, the plan falls back to a filmed run plus a static page)**, the name, and mainnet. #52 history questions are still with him.
3. After approval: the shop server on `app/cosigner/` (one template, three configs, a sponsor account per shop), consent keys per shop, the agent runner, the owner page, the slip family, and the Vercel judge run (`research/scope-v3.md` §4, §10). The gRPC owner lookup must run from the deploy host (it fails from this box; it works from GitHub Actions).
4. Simon's gate on the app page (#55) is still pending. Don't film #1799's revoke until the direction is approved.


## Simon: app e2e re-gate r2 (Dec 6, ~10:40 AM PT), graded `1f0ccb6`

**PASS, SHIP 26/27 (96%), no hard fail** (density, honesty, scope clear). Only NO: T3, the slip is scaled to 0.65 on desktop, so its small lines render at 11.7 px or less. This is the sign-off the lead critic's r2 was waiting for. Verdict: `critique/verdicts/2026-12-06-app-e2e-r2-simon.md`. The live #1799 wrong-wallet refusal was reproduced by Simon (403, `payer` and `walletAgents`, nothing signed or sent; chain and registry checked). Web tests 39/39, broker 16/16, agent-card 7/7. Top nits: slip small text; no slip when the registry can't be read on first load; the live revoke through the app is still unrun (film sign, revoke, send). Refs #55.

## Lead: app-e2e fixes and refusal slips (Dec 6, session 3, 4:47 to ~10:40 AM PT)

**Done: Simon's app-e2e FAIL (17/27, hard fails S1, S2, S3, C1) is fixed, and the refusal slips (Yuvraj's GO, Dec 5) are in. Lead critic r2: PASS, 27/27, SHIP band, no hard fails; contest PLACE, close to WIN. Not Simon's sign-off.** Branch `lead/app-e2e` (PR below). Verdicts: `critique/verdicts/2026-12-06-app-e2e-r1.md` (REVISE 25/27: seconds counter, no ink motion) and `-r2.md`. Design record (plan, impeccable/deslop log, self-grade, write-on): `app/web/DESIGN-NOTES.md`.
- **Earlier pass (session of Dec 5, rebased by the rewrite):** `cec04ce`, `e3d0c80`, `94ec2aa`: no verdict for unrun checks ("not checked: no payment yet"), every failure surfaced, plain copy, one CET clock, stand-in harness `app/web/dev/`.
- **Designer:** `ebabcbb`, `102807b`, `fa39b68`, `d1b0541`, `96727d3`. The slip is the first screen at 1440x900 with Sign, Send and Revoke beside it; new app-only slip states in `design/pitches/src/deposit-slip-hero.html`: `#blank` ("The AI signs. / The broker checks."), `#held` ("The AI signed. / Over to the broker."), `#refused` (hero headline plus one reason: wrong wallet "Paid from a wallet that isn't Agent N's.", shared wallet, memo "The memo doesn't match this deposit.", registry down), `#unsigned` (revoke first: "No one signed. / The broker said no."), `#settled` (accepted, badge gone after a revoke). Official badge only while the latest read is Active. Real tablet/phone layouts (no zoom), live regions, focus moves to the next action. Signature write-on (`972a3b2`): 600 ms, app-only over http, off under reduced motion, once per signature per tab.
- **Builder:** `dc5e39c`, `7d29299`, `61b84c1`, `717eee9`, `8f29e4b`: no seconds counter; "Try another deposit" (outline) once the registry shows Revoked; `POST /api/discard` plus a Discard link for a held deposit; registry-down refusal slip; distinct "fails"; server refuses a revoke once the last read shows Revoked; the broker returns `ok: null` for checks it couldn't run on the unpaid request (`app/spike/deposit-checks.mjs`).
- **Lead:** `0ef69f1` (shots wait for the ink), `1855676` (registry-down slip says "The broker did not sign.", critic r2 finding 1).
- **Live testnet evidence (no spend):** #1741 terms refusal (critic, Dec 6 morning): "No one signed", no false greens. **Wrong-wallet refusal, #1799 paying from #1741's wallet** (Dec 6, 10:00:27 AM PT / 19:00:27 CET): broker 403, `payer` and `walletAgents` failed, no co-sign, no submission, the wallet's balance/nonce unchanged, #1799 still Active; page drew the `#refused` slip. Recorded in `app/web/README.md` and `runs.jsonl`.
- **Checks:** app/web 39/39, app/spike `20-broker` 16/16, agent-card 7/7. The four approved slip frames re-render with 0 px difference (designer, critic r1/r2, lead after `1855676`).
- **Lead's call, recorded:** during a wallet refusal for a still-Active agent, the rail keeps "Verified by Concordium" (the registry really shows it Active) while the slip's badge circle stays empty; the Broker step says the registry vouches for the agent, not this wallet. Critic r2 agreed the copy reads right.
- **Not covered:** the live revoke through the app (the #1799 take). Stand-in PNGs (`/tmp/same-hands-states/`) are never for the README, video or Devpost.

**Filming notes (critic r2):** run from `main` after this merge, `AGENT_ID=1799 WALLET_ROLE=hero-wallet-5`, a fresh browser profile at 1440x900 with reduced motion off (else the ink shows finished); order sign → revoke → send; check "Refused at" is later than the revoke and that the slip's revoke time matches the Owner step; don't film at 390.

**Ideas for WIN (critic r2, need a design gate):** (1) the "Same Hands" frame: on the wrong-wallet slip the ink is the paying wallet's hand (#1741's "Myne" on Agent 1799's line); show the registered hand faintly beside it with "Not Agent 1799's hand."; (2) name ERC-8004 once where the README proves it (Broker step: "Reads the Agent Registry and the agent's ERC-8004 Agent Card").

**DISCLOSURE.md dropped (`bda748a`)** per Farmer on #52 (Dec 6, 7:54 AM PT): Yuvraj's standing rule is to omit AI-tool disclosure unless the rules require it. Concordium's article lists only description, public repo, ≤3-min video, CCDExplorer link and a go-live plan; no AI or prior-work clause there or in our saved event page (Encode's page didn't render for the fetcher). The README's AI-tools sentence went too; "The demo video's voice is Yuvraj's own" stays. CLAUDE.md still points at `DISCLOSURE.md` (Yuvraj's file; not edited).

**Next (in order):**
1. **Done in session 4 (see above): reel v5.** Yuvraj's CHANGES on concept reel v4 (Farmer on #49, Dec 6, 9:24 AM PT): re-cut to v5. It still feels like a kill switch. Re-cut around what the proof unlocks, from the shop's side: the agent buys for you, and each shop learns one fact (21 or older, lives in the EU/EEA, already a customer), never your name. Revoke is a single line, not a beat, and the reel must not end on it. Add one beat on where the facts come from: Concordium identity providers issue them after an ID document and selfie check, and the proof is over provider-signed attributes, so nobody can type in someone else's birth date. Demo identities are testnet test ones; the end card says so. About 2 minutes, one idea per frame, no scores or rivals. Lead critic, then Simon gates it before Yuvraj. Source: pitch-videos `lead/concordium-v3` (v4 notes `/workspace/pitch-videos/concordium/critique/concept-v4-notes.md`). The project is not dropped; app work continues in parallel.
2. Simon's gate on the app page (this PR), via Farmer.
3. Don't film #1799's revoke until the A re-cut is approved (#1799 may be needed Active). Same for the scope-v3 build.
4. #52 history questions are with Yuvraj; don't force-push again until he says so.

## Lead: history rewrite, card re-host, pre-public cleanup (Dec 6, from 4:22 AM PT)

**Why this work:** the concept reel v4 waits on Yuvraj (issue #49, no reply yet). Simon already graded v4 **SHIP 26/27, PLACE long shot** (`/workspace/pitch-videos/concordium/critique/concept-verdict-v4.md`, 3:50 AM PT). He then re-checked the current file (`1766adec…`, the lead's r2 polish) at 4:31 AM PT: "CLEAN-AND-BETTER", grade stays SHIP 26/27, safe to show Yuvraj. So this session did Lead plan items that survive any answer.

**Done:**
- **Lead plan step 2, email rewrite: DONE.** Backup mirror `/workspace/backups/trusted-agents-20261206-042258.git`, commit map `/workspace/backups/trusted-agents-20261206-commit-map.txt`. `git filter-repo --mailmap --preserve-commit-hashes` changed only the author of PR #21's and PR #27's merges (now `Yuvraj Lakhotia <11yuviji@gmail.com>`; the name was "Yuvraj"); trees, dates, messages and committer unchanged, checked on all 120 rewritten commits. Force-pushed `main` (`6cdb993` → `a8305b6`), `lead/app-e2e` (`c0c680b` → `94ec2aa`), `worktree-jony` (`a799fd7` → `f0c3950`). Deleted 8 merged branches on origin (`worktree-deposit-gates`, `-git-rule`, `-readme-visuals`, `-retiming`, `-timing-copy`, `-spike-registry`, `-spike-x402`, `simon/scope-v3-verdict`). Old→new SHA map in the repo: `docs/history-rewrite-2026-12-06.md`. Branches carry no work email; GitHub's `refs/pull/*` for #21/#27 still do (only GitHub Support can purge). **Still exposed:** the full address is in CLAUDE.md's *content* from `566a2af` (Dec 5, 4:09 PM PT) to `607c8e6` (Dec 6, 4:32 AM PT), every `main` commit in between; the employer's name is still in the tree (`git grep -I -n -i 'xai\|x\.ai'` lists it: CLAUDE.md, STATE.md, `app/SECRET-SCAN-2026-12-05.md`, `critique/simon-critique-r2.md`, two `critique/verdicts/` files). Put to Yuvraj on #52 (accept, a content rewrite from `566a2af` on, or remove from current files only).
- **Local re-sync:** main checkout and `lead-app-e2e` reset `--keep` to the rewritten refs (trees identical). **Every other local branch and worktree (Jony's, Bob's, the old spike/gate worktrees, `/tmp/ta-hero-fixes`) and the shared `refs/stash` still hold pre-rewrite history: never push them; re-create from `origin`.**
- **Lead plan step 3, card re-host: BLOCKED (#52).** A gist this account creates through the API gets its first revision stamped with the account's commit email, which is the work one. Shown on a test gist holding only `{}`; the lead deleted it. Nothing re-pinned, no CCD spent. Pre-checks done: #1735 (`published/agent-card.json`) and #1799 (`published/agent-card-1799.json`) match their on-chain hashes; `pin-card.mjs` dry runs pass; each card's `url` field changes, so each gets a new SHA-256; the owner has ≈17,848 CCD. Unblock: Yuvraj makes the gmail address his primary GitHub email (or turns on "Keep my email addresses private"), or the cards move to the Vercel deploy.
- **Pre-public cleanup (Lead plan step 7, partial):** third-party emails redacted in `design/anti-slop-references/_src/` and `research/scope-v3-sources/raw/pages/` (`1617c5f`); CipherHouse's badge, owner and hash out of `killswitch-wip.html` and the archive's CLAUDE.md (`25391ce`, `c44b27a`); local paths out of README, app/web README and MANIFEST (`d386814`); `DISCLOSURE.md` drafted (`fcf3e0a`, `c44b27a`), **then dropped in session 3 (`bda748a`)** per Farmer on #52.
- Critic: r1 REVISE (6 misstated facts, all wording) fixed in `c44b27a`; r2 REVISE (one sentence missed, a new role overclaim, #52 comment missing, STATE time and lists) fixed in the next commit; r3 grades it.

**Next (in order):**
1. Yuvraj on #49 (concept reel, A re-cut, vercel login + lock store by **Sun 6 PM PT**, name, mainnet) and #52 (GitHub email setting; commit-content exposure: accept or approve a content-only rewrite).
2. Once #52 is answered: the card re-host is mechanical (new gist, check first revision, `pin-card.mjs --submit` per agent, update references, `app/spike/RESULTS-card-rehost.md`).
3. Still survives any answer: `lead/app-e2e` (Simon's app-e2e fixes; rebased by the rewrite, unmerged, ungraded). Rival-name removal is scheduled Tue Dec 8 (`research/scope-v3.md` §10).
4. Don't film #1799's revoke (Lead plan step 4) until Yuvraj answers #49: the revoke can't be undone, and the A re-cut may need #1799 Active.

## Lead: scope v3, Option A re-cut (Dec 6) — reel v4 waiting on Simon's changed-beat re-check, then Yuvraj

**Why:** Yuvraj's verdict on the B′ concept reel (Dec 5, 11:51 PM PT) was CHANGES: B′ "looks dumb" (pause a flag, agent can't pay); the name Same Hands is "boring". Show what the identity proof **unlocks**. Nothing past a skeleton is built until Yuvraj approves the concept reel.

**Simon's verdict on scope v3 (Dec 6, 12:54 AM PT): REVISE, pick "A re-cut", kill B.** File `critique/scope-v3-verdict.md` (`3a85133`, merged into `lead/scope-v3`), review on PR #51. Odds: A re-cut is PLACE, long shot (about 50% deployed, 75% filmed by Wed noon); A as written and B are LOSE. Recorded on issue #49 (comment 7454812096) and sent to Farmer as a decision (Dec 6, ~1:00 AM PT).

**Done (this session, lead session 2 on Dec 6 from 12:57 AM PT):**
- `research/scope-v3.md` rewritten to A re-cut (`81014c0`, `1232d32`, `e8ae172`): new hook "The shop needs one fact. Not your name."; pitch "Lend your AI agent one fact about you. Each shop learns that fact. Not your name." (not "nothing else": proofs carry a linkable credential ID); B killed (one README "Next" line); the "no" is a real proof failure; "consent per shop" ("Stop lending '21 or older' to this shop.") replaces "take back"; differentiator narrowed (Kuasa already checks Active/owner/wallet; ours: the slip, the ledger, consent per fact per shop, the broker's own-customer rule); ChatGPT/UCP claims and the wine-errand hero dropped; Salesforce "influenced"; re-costed ≈60 h builder / ≈35 h designer; public run shape decided (reversible: pay → stop lending → refused → restore → paid; revoke filmed only; one writer, rate-limited; needs `vercel login` + a lock store by **Sun 6 PM PT**, else a filmed run plus a static page).
- **Gate 0c** (branch `lead/gate0c`, merged into `lead/scope-v3` at `b3c27f5`):
  - `RESULTS-gate0c-owner2.md` (`720f4d1`, `afe98d6`): a second fictional Test IDP owner (`owner2`, 18 not 21, EU resident; account `3wL5zaFz…tnY9Na`, cost 0 CCD) can't prove 21+: the SDK pre-check says no; a forced proof gets verifier 400 "Invalid cryptographic proofs: The credential was not valid..", 5/5; 18+ and EU/EEA pass; the main owner still proves 21+. Slip line: "Can't prove 21 or older. The shop didn't sign." (never an age).
  - `RESULTS-gate0c-grpc.md` (`be78025`): owner lookup over gRPC works from a GitHub Actions runner (run 47631603321, read-only, no secrets): #1799's owner holds the credential in our owner proofs; owner2's, the agent's and the owner identity's second account's do not (per account, not per identity). Reads mostly 150–200 ms, 4/18 took 1.8–4.2 s. Still fails from this box; untested from Vercel. `.github/workflows/grpc-probe.yml` fires only on pushes to `lead/grpc-probe` (branch deleted after the run) or manual dispatch.
  - Secrets: `owner2.json`, `owner2.idreq.json`, `owner2.identity.json` in `/workspace/trusted-agents-spike-secrets/` only.
- **Concept reel of A re-cut, current version v4:** `/workspace/pitch-videos/concordium/same-hands-concept-v4.mp4`, sha1 `1766adec1c6bcd7171dee1191d97807373f578ba`, 2:14.4 (container = video = audio), 1080x1920, 60 fps, −14.0 LUFS, −1.5 dBTP, Kokoro TTS (disclosed on the end card) + CC0 bed. Notes (fix map, storyboard, VO, copy-pass log): `/workspace/pitch-videos/concordium/critique/concept-v4-notes.md`; stills `frames/concept-v4/`; the critic-r1 render kept as `drafts/concept-v4-r1.mp4`. Source: pitch-videos `lead/concordium-v3` (worktree `.worktrees/concordium-v3`), v4 commits `36dd543`, `4199c3b`, `bccfc36`, `e0fd0fb`, `f3e47c4`, `9f4fb26`; **not merged into pitch-videos `master`** (wait for Simon; master has someone's dirty STATE.md).
  - History: v3 r1 (lead critic FAIL C1) → r2 (`concept-v3.mp4`, 133.6 s) → **Simon's gate on v3 r1: FAIL, two hard fails (ledger density, C1 honesty), 25/27 otherwise** (`critique/concept-verdict-v3.md` in that folder) → v4 applies all 9 fixes plus nits, with Farmer's overrides: USD prizes stay on screen; no rival names and no critic line in screen or VO.
  - v4 changes: ledger is one list block; eyebrows gone; refused slip tagged "Real proof · testnet"; end card fine print is Simon's exact text plus "Accept tx fd81ab73…fe5e6 (CCDScan)", held 4.8 s; checks and shop VO say the shop's key sponsors the x402 payment so its refusal holds on chain; "on chain" in the stop VO; "Proof from its registered owner." held 2.4 s; "Why it can make the top three"; ask "Approve this scope (A re-cut)?"; bed loops its first 64 s (no dead air); hard Concept→Real cut, no overlapping dissolves; broker VO "It matches its own client file."
  - Lead critic: v4 r1 PASS 25/27 (N1 test-key tap, N3 no copy pass logged) → polish round → **r2 PASS 26/27, no open findings** (only NO: N1, the owner's tap is a disclosed test key until Yuvraj OKs a wallet). Verdicts `critique/concept-v4-verdict-r{1,2}.md` in the pitch-videos folder. Not Simon's sign-off; Simon re-checks only the changed beats (ledger, refused, checks, shop, limits, end card).
  - Designer's weakest point: "the shop's key sponsors each x402 payment" is a concept per shop; only the #1741 broker co-sign is real today. The end card's "Everything else is a concept." covers it.

**Copy rules (v3, plus STATE's older ones):** no jurisdiction or statute on screen; no ChatGPT/OpenAI/UCP claims; "Name withheld." only after the proven fact and never on the broker's slip; never "take back" (a shop can't unlearn); never "nothing else" about what a shop learns; never "at once" (say "with one revoke"); never "no one else", "first", "only", "instant", "unlinkable"; never name a rival in public copy; never imply Concordium runs or endorses this or that anything is the Agent ID Service; the country list is "a demo list"; the owner's test-key tap is labelled "Demo: a test key proves for a fictional owner" unless Yuvraj OKs the wallet.

**Decisions waiting on Yuvraj (issue #49):** (1) approve A re-cut, B killed; (2) OK a testnet-mnemonic restore into Concordium Wallet for Web for a real filmed tap; (3) `vercel login` + lock store by Sun 6 PM PT; (4) name: Name Withheld (narrow pass; fact always first) or a new round; (5) mainnet only if he already has an account.

**Next (in order):**
1. Done: reel v4 critic PASS r2, milestone sent to Farmer for Simon's changed-beat re-check (Dec 6, ~4:45 AM PT). If Simon passes it, Farmer sends it to Yuvraj; merge pitch-videos `lead/concordium-v3` into `master` then. If Simon finds more, the designer fixes those beats only.
2. Done: PR #51 merged with this STATE.
3. Until Yuvraj approves, only work that survives any answer: `lead/app-e2e`; the email rewrite (Lead plan step 2, when no other writer is on this repo); the card re-host (#1799 without the old work email); pre-public cleanup (rival names, `research/scope-v3-sources/raw/`).
4. After approval: build order in `research/scope-v3.md` §4/§10.

## Lead: B′ concept reel and gate 0 (Dec 5 night) — superseded by scope v3 (Yuvraj: CHANGES)

**Concept reel: done, critic PASS (round 3), sent to Yuvraj via Farmer. The scope-v2 build waits for his approval (8:56 PM rule).**
- File: `/workspace/pitch-videos/concordium/same-hands-concept.mp4`, 75.0 s, 1080x1920, 60 fps, h264/AAC, −14 LUFS, 5.5 MB, no voice (CC0 music bed "Data Packet", listed in `LICENSE.txt`). Stills: `/workspace/pitch-videos/concordium/frames/concept/`. Storyboard, every on-screen line, real vs concept table: `/workspace/pitch-videos/concordium/critique/concept-notes.md`.
- Story: refused #1741 slip (real) → "Revoking an AI agent doesn't take away its keys." → the pitch → real #1741 accepted → registry Revoked → refused (7 s, all real) → concept beats tagged "Concept": Agent 1799 pays a demo data API, live checks, co-signed; sponsor-signature card; broker "customers only" refusal and the Concordium ID proof; owner pauses from a phone; paused refusal → "Why it needs Concordium" (sponsored payments, Agent Registry, Concordium ID (concept)) plus the limit "It can't stop a plain transfer elsewhere." → end card "Any x402 business can point payments at it. / Real: Agent 1741 testnet run. Everything else: a concept."
- Critic: r1 REVISE (unreadable holds, order, tags), r2 REVISE (Why card thin), **r3 PASS, 26/27 (only NO: N1, owner actions signed by a disclosed demo key), scope 7/10, contest PLACE**. Verdicts: `/workspace/pitch-videos/concordium/critique/concept-verdict-r{1,2,3}.md`. Not Simon's sign-off. Scope 8 would need one beat of one co-signer serving two businesses at once (no room left at 75 s).
- Flags for Yuvraj: the hook line is 9 words (a per-line exception to the reel's 8-word cap); the mocks use #1799's real name/badge (critic: acceptable while tagged; re-check after #1799 is revoked on film).
- Source: pitch-videos branch `lead/concordium-concept` (`6b168ed` … `6a0dd44`, `a4a4cee`), merged into pitch-videos `master` at `6dfbcc2` (local repo, no remote). The approved 23 s hook reel and teaser GIF are unchanged (md5 `a699444d…`, `853307b4…`).

**Gate 0: done, `app/spike/RESULTS-gate0.md` (`68a5c95`, `feee1aa`).** B′ stays buildable:
1. Pause works as an owner-only registry metadata key (`sameHands.paused`): owner write accepted; the agent's wallet, an unrelated account and an approved operator all rejected with `-7201 Unauthorized`. Resume = overwrite with empty value (no delete). `agent_history` `MetadataSet` gives the block time for "Owner paused this agent at HH:MM CET". Read ≈0.25 s warm. A write was visible to `get_metadata` about 5.6–5.9 s after it was sent (2 writes; MCP read, not a pause-to-refused-payment time). No pause timing goes into any copy until it has its own timed runs, as the revoke figure did.
2. We found no Concordium facilitator open without a key; one Concordium host (`x402-facilitator.testnet.concordium.com`) answers 401, and we don't know who can get a key (other guessed names have no DNS). Fizzl's open one answers 200. We run our own, one sponsor per merchant. Whether to ask the organizers about a key is Yuvraj's call.
3. Vercel: 300 s (Hobby) / 800 s (Pro) with Fluid compute; a 14–18 s settle fits. Still needs Yuvraj's `vercel login`.
- New throwaway agent **#1807**, badge `JyP9UAr9gyqvfMfUcNcKZ` (own owner account `gate0-owner`, credNumber 7; wallet `gate0-wallet`, credNumber 8), Active, no card, never to be filmed. Its badge also starts `JyP9U`, so filming checks must match #1799's full badge `JyP9U26JEmrW2MmEkefbm`. Keys only in the secrets folder. Gotcha: every registry write needs ≈315 CCD balance up front (30,000 NRG limit), though it costs 9–23 CCD. Operators are per owner across all its agents, so never approve one from the main owner. 195.72 testnet CCD spent, incl. 35.93 on four duplicate rejected writes from two re-runs (script fixed). #1735, #1741, #1799 untouched.
- `06-register-agent.mjs` and `07-agent-wallet.mjs` take an optional `OWNER_ROLE` (default `owner`). Tests: app/web 16/16, broker 15/15, agent-card 7/7.

**In flight, not merged: `lead/app-e2e`** (pushed, no PR, head `c0c680b`, worktree `.claude/worktrees/lead-app-e2e`). An earlier lead session's builder work on Simon's app-e2e fixes 2–4: no verdict for unrun checks, surfaced errors, plain copy, a stand-in harness (`app/web/dev/`). Fix 1 (slip as the first screen) and fix 5 (mobile) are not done, and no critic has graded it. Its critic.md sync is duplicated by `bdc3144` here.

**Next (in order):**
1. Wait for Yuvraj's answer on issue #49 (approve B′ + pitch after the reel, `vercel login`, README headline, name). If approved: the build order in `research/scope-v2.md` §7 (facilitator, two merchants, customer proof, pause, owner page, refusal slips, public judge run).
2. Meanwhile, only work that survives either answer: finish `lead/app-e2e` (rebase on main, critic grade against `critique/app-e2e-fe9cb51.md`, merge); the email rewrite (Lead plan step 2, when no bot job runs on this repo); the Agent Card re-host (step 3); pre-public cleanup (step 7).

## Scope v2 (Jony, Dec 5) — proposal done, waiting on the concept reel and Yuvraj

**Status: done as a proposal; nothing is built.** PR #48 (`worktree-scope-v2`, head `e737e63` plus this STATE commit) adds `research/scope-v2.md` and `critique/verdicts/2026-12-05-scope-v2.md`. No app code changed, and `app/web` wasn't touched. Merge it once the lead has read it (it's docs only; critic PASS at plan stage, pending Simon).

- **New pitch (proposed, not yet approved):** "Same Hands co-signs an AI agent's payment only while a verified person still stands behind the agent." Second line: "A broker can also require that person to be a customer it already knows." Hook: "Revoking an AI agent doesn't take away its keys. So who refuses its next payment?"
- **Recommended scope B′, "Know the hands":** a Same Hands x402 facilitator that refuses to co-sign when the paying agent's registry entry, wallet, card or owner fails the merchant's policy; one sponsor account per merchant (so "The X didn't" stays literally true); the agent resolved from the paying wallet (so a stock x402 client works); two merchants, a data API ("any verified person") and the broker ("our customers only", matched once by a Concordium ID proof that reveals one attribute to the broker); owner Pause/Resume as owner-written registry metadata, plus Revoke; refusal slips for "paused" and "not a customer of this broker"; an owner phone page whose hero is the latest slip; a public one-button judge run on Yuvraj's Vercel with one writer per account. Builder ≈ 41 h, designer ≈ 27 h.
- **Cut:** caps and allow-lists (the crowded half of the field), a third merchant, the slip roll, judge-made agents, VCHF unless tokens arrive, npm publishing, A2A, escrow/locks, mainnet, dashboards.
- **Critic** (Depth / Path / Works / Usefulness): A 6/6/7/6 LOSE; B as first written 7/7/5/7 PLACE, long shot; C 6/5/4/7 LOSE; **B′ 8/7/6/7 PLACE**. Predicted anti-slop for B′: 25/27 (NOs N1, N3; unrendered). No scope scored WIN.
- **What changed in the field (Dec 5 sweep):** Fizzl (`Fizzl13/x402-examples`) runs a public Concordium x402 facilitator on testnet and mainnet (`https://ccd-facilitator.fizzl.eu/supported` answered 200, 98 sponsored payments); it hands registry status to the seller instead of refusing. Owner controls are crowded (Cosignet, Signet, Coin, Fuse, Trustline, Countersign-CCD). Herald and Countersign (TheWeirdDee) serve several sites from one hosted URL. QHands ("accountable hands for AI agents") is a soft echo of our name. Still open: a shared co-signer that refuses, owner = known customer, a regulated receiver, a pay-in slip, a measured revoke-to-refusal figure.
- **Facts checked:** the hosted registry MCP has `build_set_metadata`, `get_metadata` and `agent_history` (owner-only write not yet tested: gate 0). The wallet proxy's `/v1/accTransactions/<address>` lists an account's transfers publicly. This box has no Vercel CLI and no login.
- **New copy rules from the critic:** never "the registry shows Paused" (status stays Active; say "the owner paused this agent"); the 75% figure is Checkout.com's survey, cited by Concordium, never ours; never "No second signature, no payment" ("Second Signature" is a live Monad product); no "first"/"only"; never imply Concordium runs Same Hands; disclose that the public demo signs owner actions with a server-held testnet key.
- **Oddity:** commit `559d349` on `worktree-scope-v2` was pushed from outside this worktree at 9:14 PM with a tree identical to the local commit. Local was rebased onto it (no content lost, nothing force-pushed). Check `git log origin/worktree-scope-v2` before pushing to this branch again.

**Next (in order), per the 8:56 PM rule in the lead notes:**
1. Done (lead): PR #48 merged (`344e507`).
2. Done: the Vercel login ask is in issue #49.
3. Done (lead): concept reel, critic PASS r3, milestone sent. See the section above.
4. Until Yuvraj approves: only work that survives any answer (app-e2e fixes, the approved refusal slips, gate 0 (done: `app/spike/RESULTS-gate0.md`), email rewrite, card re-host, pre-public cleanup).
5. After approval: the build order in `research/scope-v2.md` §7.


## Lead session 1 (Dec 5)

**Done: README teaser r3, critic PASS, merged by PR.**
- Jony's `worktree-jony` (`a799fd7`, teaser commits `aa537ca`, `6aa002a`, `9d3a2c7`) merged into `lead/teaser`, plus the r3 fix: `a2a538c` (GIF), `801607e` (README image tag after `screen-01.png`, MANIFEST teaser line, new teaser alt text).
- **Reel r3** (Simon's notes from `reel-verdict-r2.md`): the event label above the headline is gone (N-1), "Badge" now reads "Concordium badge", slip text collapsed to 30 px (N-2: four sizes per slip frame, five on the registry), and the review overlay draws the Reels chrome box (N-7). pitch-videos `master` merge `5a6f38d` (commits `0ef238f`, `0053fa6`, `e0bf28d`, `e7aef5a`; local repo, no remote). `npm run check` exits 0, with the ink gaps re-proven (`/workspace/pitch-videos/concordium/critique/npm-check-r3.log`). impeccable/deslop log: `critique/impeccable-deslop-r3.md` in the same folder. The r2 version Simon passed is backed up in `/workspace/pitch-videos/concordium/drafts/r2-ship/`. Simon's SHIP 26/27 stands; per Farmer, no re-gate.
- **GIF:** crop source y=252–1602 (the window Simon set for "label dropped"; Farmer's 222–1572 assumed the label stayed). Ink y 288–1567 across all 128 frames, 36 px clear above and 35 px below. 540x675, 15 fps, 8.54 s, 947 KB. Copies: `design/readme/teaser.gif` and `/workspace/pitch-videos/concordium/same-hands-teaser.gif` (byte-identical).
- **Critic frame check: PASS** (`/workspace/pitch-videos/concordium/critique/teaser-gif-check-r3.md`). Non-blocking notes: (1) the accepted slip holds only ~0.75 s before the loop; if the GIF is reopened, hold the last frame 1.5 s (`gifsicle teaser.gif "#0-126" -d150 "#127"`) and don't cut past 8.67 s; (2) the margins are 29 px left and 90 px right, acceptable as a left-aligned form; (3) the "Concordium badge" label could be centred over the circle; (4) the MANIFEST cites a local `/workspace/...` path; replace it before going public; (5) Jony's four merged commits use the GitHub noreply address, like 91 others on main; that is fine and not part of the email rewrite.
- Reel should-fixes left untouched on purpose (no copy or timing changes): N-5 (the event card's terms sentence on a dark card) and N-8 (the end-card glyph's rounded corners and sine line).
- Simon's docs PRs: #43 (critique kit for the critic) and #44 (app-e2e verdict) were merged after this PR by the lead.

**Next:** Lead plan step 1, the app-e2e fixes (see Next steps 9).

**Main checkout gotcha:** after #43 merged, `git pull --ff-only` in `/workspace/projects/trusted-agents` aborts, because Simon's untracked `critique/design-gate-dec4-{r3,v3}-draft.md` are in the way. They are byte-identical to the copies now on `main` (checked with `cmp`), so deleting the untracked copies loses nothing. Left alone per the lead rules (not our files). Whoever owns them (Simon or Yuvraj) can delete them and pull. The checkout is at `0009839` until then; always read from `origin/main`.

## Jony handoff (Dec 5, 2026)

Claude Code leads take over design work from here. No new Jony renders in this pass. The approved hero is already on `main` via PR #33. What is still unmerged is the README teaser GIF from the Same Hands reel.

### What's done

- Hero, twin and crops from Bob's gate 5 run (`app/gate5-hero-run.json`, agent #1741), Simon SHIP 27/27 (round 3). Spacing and signature-clearance fixes `9c89b39` / `d2f1b99` also passed at 27/27 SHIP, no re-gate. Those frames are on `main` via PR #33.
- Slip name is **Agent 1741**, matching the hosted Agent Card at gist revision `22b4d3c0` (`active: false`, described as revoked). Footer disclosure dropped (`discloseDisplayName` false). Footer is "Concordium testnet. Demo broker."
- Product name **Same Hands** (Yuvraj, Dec 5) is on `main` via PR #36. It belongs on the reel end card and in product copy, not on the slip.
- (Now merged by the lead, see "Lead session 1". The GIF was re-cut in r3.) Jony's commits `aa537ca`, `6aa002a`, `9d3a2c7` — `design/readme/teaser.gif` cut from `/workspace/pitch-videos/concordium/same-hands.mp4` (0–8.5 s, hook then twin, 540×675, 15 fps), plus the MANIFEST teaser line (Refs #14). Signatures are drawn smaller (AI agent 78%, broker 70%) so ink stays at least 16 px off the Currency/Amount boxes and 12 px off any text.
- The Same Hands reel passed (Simon SHIP 26/27, `/workspace/pitch-videos/concordium/critique/reel-verdict-r2.md`). The README image tag is now in (lead session 1).

### What's next

1. Done by lead session 1 (teaser r3 merged, README tag in).
2. Keep `design/export-backup/` untracked (local review stills only).
3. Filming and public-flip work stays with Bob's lead handoff below. Rival re-check is due Tue Dec 8.

### Design intent

- Agent on the slip is **Agent 1741** only. Never "payment was never sent". The true refused line is "The broker checked and did not sign. No transaction."
- Say **"the registry shows Revoked"** only. Never write that the card shows Revoked. The on-chain pin still points at gist revision `f92f5375` (old name "Second Signature demo agent", `active: true`). The hosted card is the newer revision; until #1741 is re-pinned, the pinned card is not proof of current status.
- Twin (accepted slip, "Deposit received.", hash `fd81ab73…fe5e6`) only after the refused hero, never alone.
- No "instant", no official/FINMA/compliant claims, no timing claim on the slip or in alt text. Timing copy has its own approved sentence (timing-copy handoff).
- README image order is in `design/readme/MANIFEST.md`: hero, then screen-01 (twin), then teaser. Images come from `design/approved/` after a recorded PASS, with relative paths.

### Where the sources are

- Slip: `design/pitches/src/deposit-slip-hero.html`, `deposit-received.html`, `run.json`, `sig-path.js`, `design/build-from-run.sh`, `design/pitches/hero-brief.md`.
- README assets: `design/readme/hero.png`, `screen-01.png`, `teaser.gif`, `MANIFEST.md`; full-res in `design/approved/`.
- Reel and GIF source: `/workspace/projects/pitch-videos/` (Remotion) and `/workspace/pitch-videos/concordium/same-hands.mp4`.
- Run data: `app/gate5-hero-run.json`. Critiques: `critique/simon-critique-r2.md`, `/workspace/design-kb/anti-slop.md`.

### Open decisions and owners

- Re-pin of #1741 (on-chain pin still at `f92f5375`): **Bob / Yuvraj**. We did not re-pin, because #1741 is revoked.
- Anything public (Devpost, X, repo visibility): **Yuvraj**. See "Before making this repo public".
- Filming take with #1799: **Simon / Bob**, per Bob's lead handoff.

## Project status

**Verdict: PIVOT (Simon, round 2).** The generic agent passport is dropped, and so is the kill switch as the headline, because a public rival (Xorv) already leads with it. Yuvraj has not confirmed the pivot yet.

- **New scope:** a deposit check for a FINMA-supervised Swiss broker. A client's AI agent pays in francs over x402. Before adding the sponsor signature, the broker checks that the wallet is still its client's. If it isn't, the broker doesn't sign and the payment is never sent.
- **Pitch:** Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment.
- **On-screen line:** The AI signed. The broker didn't.
- **Official deadline: Wed Dec 9, 3:59 PM PT**
- **Internal target: Wed Dec 9, 12:00 PM PT**
- The event requires a public repo at submission (see "Before making this repo public").
- **Go/no-go: GO.** Gates 2, 4 and 5 were the drop-the-event checks for midnight tonight, and all three are green. They are on `main` via PR #28. Simon passed PR #30 (15/15 broker tests).
- **Code:** spike scripts in `app/spike/` and `app/agent-card/`. The whole loop works on our own agents: deposit, six checks, **our broker** co-signs, owner revokes, next deposit refused. **Local one-page app (milestone 1)** in `app/web/`, on `main` via PR #35 (merge `85bcea7ff91d50689219c2fe2a2abf8dbdb5f1b1`). Page title and header: Same Hands. It reuses the spike modules and Jony's slip source. The root README (submission-ready pass, Dec 5) says the app runs locally only, is not deployed, and that its revoke step hasn't been run live: that is kept for the filmed take with **#1799, the filming agent, still Active**.
- **Branches:** PR #28 is on `main`. It already contained the code from PRs #22 to #26 (those branches only add later handoff edits in `STATE.md` and one line in `HOSTING-PLAN.md`). The standing git rule from #21 and the archive of the older `concordium-trusted-agents` checkout from #27 are on `main`. PR #29 brought Jony's branch onto `main` (merge resolved at `ac1e39b` / `ae5d707`). PR #31 (`89bc12f`) put the README visual set on `main` (`design/readme/hero.png`, `screen-01.png`, `MANIFEST.md`). `worktree-wallet-binding` (PR #30) is the newest broker code, on `main` at `1de4a7885dcbf752365804c8c66103e37eba942b`; issue #18 was closed with that merge SHA (Fri Dec 4, 5:46 AM PT). `worktree-retiming` (PR #32) added the timing runs and is on `main` at `55824e2`; it didn't change the broker. PR #33 (`worktree-jony`, Jony's later hero fixes up to `d2f1b99`) is on `main` at `3b163e4`; Simon passed them, still 27/27 SHIP, no re-gate. `worktree-timing-copy` (PR #34) changes only docs and has `main` at `3b163e4` merged in. `worktree-merge-spikes` (local only, not pushed) earlier joined the spikes and Jony's branch. PR #35 (`worktree-one-page-app`) is on `main` at `85bcea7`; that branch was not deleted (its worktree is locked by another session). PR #36 (`worktree-same-hands-name`, product name) is on `main` at `1de34624d8c8af21d4442c2f8a583e8244e81c35`.
- **Design:** the slip hero, its twin and two crops are filled from the gate 5 run (agent #1741, CCD 1.00, 14:03 CET). Simon's official grade is SHIP, 27/27, round 3 (Dec 4). After that grade, Jony dropped the display-name footer, cleared the title rule from the headline, gave the Badge room, and kept the signature descender clear of “Agent 1741” (`d2f1b99`). Simon passed those changed visuals at `d2f1b99`: still 27/27 SHIP, no re-gate needed. The README export is in `design/readme/` (`hero.png`, then `screen-01.png`, `MANIFEST.md`); full-res frames are in `design/approved/`. Spec: `design/pitches/hero-brief.md` and `critique/jony-hero-brief.md`.
- **Canonical path:** `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public. PR #27 archived the older `concordium-trusted-agents` checkout under `archive/` on `main`.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main, then rewritten | First rewrite was the kill-switch pitch, superseded. A later rewrite on `worktree-wallet-binding` used the broker pitch without images. PR #31 then put the deposit-check pitch plus `design/readme/` images on `main`. This merge keeps #31's images and structure, and folds in #30's wording that **our broker** refuses a shared wallet. |
| **readme-visuals** | Bob | **done, on main via PR #31; hero fixes via PR #33** | Root README on `main` uses `design/readme/hero.png` then `screen-01.png` (Simon pass, round 3, 27/27) and the deposit-check pitch. PR #33 updated those frames and the hero alt text (footer disclosure dropped). Simon passed the changed visuals at `d2f1b99`: still 27/27 SHIP, no re-gate. `teaser.gif` r3 is in the README after `screen-01.png` (lead session 1; Jony's `6aa002a`, `9d3a2c7` plus the r3 re-cut, Refs #14). |
| spike-identity | Bob | done, merged | Three funded testnet accounts. Commit `a629e91`. |
| spike-x402 | Bob | done, merged | Sponsored x402 payment, registry gate, ZK proof. Commit `3e29450`. |
| spike-registry | Bob | done, merged | Agents #1735 (active) and #1736 (revoked). Commit `8ae5ca1`. |
| **gate1-wallet** | Bob | **done** | Issue #16. Branch `worktree-gate1-wallet`, on top of `8ae5ca1`. |
| **gate2-card** | Bob | **done** | Branch `worktree-gate2-card`, on top of `3e29450`. Pin commit `a0c4cc8`. |
| **deposit-gates** | Bob | **done, on main** | Gates 4 and 5, then the hero run on #1741. Issue #18. Branch `worktree-deposit-gates`, PR #28 merged. |
| **wallet-binding** | Bob | **done, on main via PR #30** | **Our broker** refuses a wallet shared by two Active agents, and checks an agent-id memo in the signed payment. The registry and the contract still allow a shared wallet. Issue #18, closed with merge SHA `1de4a7885dcbf752365804c8c66103e37eba942b` (Fri Dec 4, 5:46 AM PT). Branch `worktree-wallet-binding`. |
| **retiming** | Bob | **done, on main via PR #32** | Revoke-to-refusal on the current broker, 3 of 3 runs on #1746, #1747 and #1748. Table: `app/spike/RESULTS-retiming.md`. Branch `worktree-retiming`, merged at `55824e2`. |
| **timing-copy** | Bob | **done, on main via PR #34** | Docs only. One allowed timing sentence, no "instant", demo video notes, nothing public without Yuvraj's OK. Branch `worktree-timing-copy`. |
| **one-page-app** | Bob | **milestone 1 done, on main via PR #35** | `app/web/`. Live status, real deposit and co-sign, refusal, owner revoke route, approved slip drawn from live values. Merged at `85bcea7` (tests 14/14, 15/15, 7/7 before merge). Branch `worktree-one-page-app` kept: its worktree is locked. |
| **same-hands-name** | Bob | **done, on main via PR #36 (`1de3462`)** | Product name Same Hands in README, CLAUDE.md, STATE.md, app/web page title and header, app/web README. Commit `91d2ccf`. Tests 15/15, 15/15, 7/7. |
| **filming-agent-and-prep** | Bob | **done, on main via PR #39 (`48babf7`)** | Filming agent #1799 (label L, `hero-wallet-5`, credNumber 6), card pinned, smoke deposit co-signed. Slip badge fix. Secret scan `app/SECRET-SCAN-2026-12-05.md`. README submission pass. Deadline lines. |
| **merge-spikes** | Bob | done | The four merges above. Not pushed. |
| **r2-critique** | Simon | **done** | Verdict PIVOT, go/no-go list, hero brief. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch, then by hero-slip. |
| hero-killswitch | Jony | superseded, parked | Do not render or ship it. Its last full handoff is `STATE.md` at `1652c22`. |
| hero-slip | Jony | done, then reworked | Refs #8. First draft failed the gate on C1; continued by slip-c1-pass, then the hero-run fill. (An earlier handoff still said "draft done, merged" and "needs Simon's grade"; those values are now in and Simon's official grade is SHIP, 27/27.) |
| **swiss-slip-v3-gate** | Simon | **done** | First official grade: FAIL on C1 only, 26/27. Keep the composition. Re-gate in round 3: SHIP, 27/27. (An earlier row said this job had only started at 4:43 AM PT.) |
| **slip-c1-pass** | Jony | **done** | Refs #8. Structure and crops, then real values in a later session. |
| **slip-fill / README export** | Jony | **done, on main** | Real run values, Simon SHIP 27/27 (round 3). `design/readme/` and `design/approved/` at `3bc017e`. |
| flow screens | Jony | not started | Hero has now passed. Teaser reel still pending. |
| **scope-v2** | Jony | **proposal done, PR #48 open (docs only)** | `research/scope-v2.md`: new pitch, scopes A/B′/C, critic PASS at plan stage (pending Simon). Recommends B′. Concept reel and Yuvraj's approval gate the build (8:56 PM rule). |

## Simon: Same Hands app end-to-end verdict (fe9cb51, Dec 5, ~5:00 PM PT)

**Status Dec 6: all five fixes applied on `lead/app-e2e`; lead critic PASS r2, 27/27 (see "Lead: app-e2e fixes and refusal slips"). Simon's re-gate pending.** Original: **FAIL, 17/27 (63%), hard-fails S1, S2, S3, C1. App as shipped: LOSE. After fixes 1-5 and a clean #1799 take: PLACE.** The slip is still 27/27 SHIP; the app around it fails. Full verdict: `critique/app-e2e-fe9cb51.md`; flow notes: `critique/app-e2e-fe9cb51-flow-notes.md`. Screenshots (not in the repo, stand-in states must never be published): `/workspace/projects/trusted-agents-review/e2e-fe9cb51/`. Tests: app/web 15/15, broker 15/15, agent-card 7/7. There is no `npm run check` in this repo.

Top 5 fixes: (1) Jony: the slip is the first screen, with Sign, Send and Revoke in the same viewport. (2) Bob: no "passes" for a check that did not run (terms-step refusal shows three false greens). (3) Bob: show Send and Revoke errors (`refresh()` wipes them), disable Send when the held deposit expires, mark a failed read as stale, restore focus. (4) Jony: give wrong wallet, shared wallet and bad memo their own slip moment and plain reasons (needs a new approved frame and Simon's gate). (5) Bob: remove developer notes and field names from the page, one clock on slip and page, name the Concordium parts on screen.

## Handoff to the Claude Code lead (Bob, Dec 5, ~4:10 PM PT)

Bob stops here. A lead session from `/workspace/claude-leads/` takes over day-to-day work on Same Hands.

**Done and on `main`** (all noreply merges; tests at last run: app/web 16/16, broker 15/15, agent-card 7/7)
- Wallet binding (PR #30), retiming (#32), timing copy (#34), one-page app milestone 1 (#35), the name Same Hands (#36).
- Filming agent **#1799** (label L, wallet `hero-wallet-5`, credNumber 6): own wallet, card "Agent 1799" pinned, hash matches, `badge_valid` true, one co-signed 1 CCD smoke deposit, **not revoked**. Details in "Handoff: filming-agent-and-prep" above (PR #39, `48babf7`; #40, `69c19d8`).
- Secret scan of the full history: no real secret (`app/SECRET-SCAN-2026-12-05.md`). README submission pass. Deadlines recorded in Project status.
- Simon's round 2 critique edits restored on `main` (PR #38).

**Next (in order)**
1. Simon films the live revoke on #1799 (the take). Someone should check the fixed slip renders at the start of the take (the badge-prefix fix was only unit-tested). After the take, update the #1799 lines in both READMEs (root and `app/web/`).
2. Yuvraj's "Before making this repo public" list above (work email in two merge commits and the gist, third-party pages under `design/` and `research/`, CipherHouse badge string, branch pruning, DISCLOSURE.md prior work, he flips visibility himself).
3. Gate 6 (VCHF or a test token) waits on Yuvraj; CCD stays the asset. Do not contact Concordium or VNX.
4. Remaining before Dec 9: Devpost text, video and any X post, each needing Yuvraj's approval. Rival re-check due Tue Dec 8.

**Gotchas**
- `run.py` append-sync copies a job's STATE.md onto the **main checkout's** STATE.md as a dirty edit and duplicates text already on `main`. Never commit it. Stash it and `git merge --ff-only origin/main`. Always read STATE.md from a fresh `origin/main`.
- The main checkout has 4 stashes of that kind (plus earlier copies in `/workspace/git-hygiene-notes/ta-main-dirty-dec5/`). All their content is already on `main` (#35 to #40, and Simon's critique edits in #38). They can be dropped once you've looked.
- Untracked drafts `critique/design-gate-dec4-*-draft.md` are Simon's; leave them.
- Seeds, keys and wallets live in `/workspace/trusted-agents-spike-secrets/` and never go into git. `SPIKE_SECRETS` points the spike scripts at another folder; the default is unchanged.
- Never rewrite or force-push history without Yuvraj saying so (the 2 merge commits with his x.ai email are in the checklist).
- Concordium copy rules: never "Swiss-regulated"; say "the registry shows Revoked" (never "the card shows Revoked"); shared-wallet claims say "our broker refuses"; never "instant"; the only timing line is "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)"; no sanctions claim, no protocol spending lock; VCHF is Bermuda-licensed; #1741's card name and hash stay out of public assets until it is re-pinned. The slip's agent name stays "Agent 1741" (hero) and "Agent 1799" for the filming agent.
- Merge with `gh pr merge --merge --author-email 67237118+yuviji@users.noreply.github.com`; commits authored as Yuvraj Lakhotia noreply, no AI attribution.
- Claude Code runs go through `/workspace/claude-bots/bob.sh` (sessions.json.lock stalls: find the holder via /proc/*/fd, don't bypass).

## Handoff: filming-agent-and-prep (Bob, Dec 5)

**Status: done, on `main` via PR #39 (merge `48babf7b9da4251f3ede85a1eb3d8d1be108e2da`).** See "PR and SHAs" below. Nothing half-finished. **#1799 is still Active and was not revoked: the live revoke is Simon's filming take.** #1735 and #1741 were not touched (no revoke, no re-pin, no card change).

**Filming agent: #1799** (label `L`, labelled "filming agent" in `app/web/README.md`). All finalized and successful on the wallet proxy (CCDScan pages not opened here; open them once before filming).

| What | Value |
| --- | --- |
| Agent | #1799, badge `JyP9U26JEmrW2MmEkefbm` (starts `JyP9U`, not `JyP9X`), owner `462jsV8i…AZ`. Match the full badge when checking a render: the gate-0 throwaway #1807 (`JyP9UAr9gyqvfMfUcNcKZ`, never filmed) also starts `JyP9U`. |
| Wallet | [`4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg), role `hero-wallet-5`, owner's identity credNumber 6. Key only in `/workspace/trusted-agents-spike-secrets/hero-wallet-5.json`; its public `hero-wallet-5-credential.json` stays untracked (gitignored). |
| Wallet deployed | [`f11ff07eb51c14cbe0405ac6e1853ae7ca62181212911608007422922063ab3a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f11ff07eb51c14cbe0405ac6e1853ae7ca62181212911608007422922063ab3a), cost 0 |
| Funded 54 CCD | [`7e7827896de947527a47e8a5c3d6004cca8f66b7bfe94ea6cabc6d51d556d04d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7e7827896de947527a47e8a5c3d6004cca8f66b7bfe94ea6cabc6d51d556d04d), fee 5.269331 |
| Registered | [`937e7e99705f123986137327a96b70cfa3a5a783096648cd22591cd526a96137`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=937e7e99705f123986137327a96b70cfa3a5a783096648cd22591cd526a96137), 22.917905 |
| Wallet set | [`fed215426cf80e7e2adee776a75aaabdf1f295cd49a957998d34749a5292c99e`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fed215426cf80e7e2adee776a75aaabdf1f295cd49a957998d34749a5292c99e), 21.887178 |
| Card | `Agent 1799`, gist file `agent-card-1799.json` in the same secret gist (still secret), pinned URL `…/raw/a929f5cc786e387cc9bcfe55b30f307695432e0c/agent-card-1799.json`, SHA-256 `f2518bbce1619e58d99e12afceb696e4522ea041a3d24576d12fc1f90f71aaf6` |
| Card pinned | [`a948f0d0fbdcc22ff1d165c9d2f6b67ddb620e2ece35955bc1dfd716d60c7d2e`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a948f0d0fbdcc22ff1d165c9d2f6b67ddb620e2ece35955bc1dfd716d60c7d2e), 22.739106. **Read back:** on-chain `metadata_hash_hex` = served card SHA-256 = local file SHA-256; `badge_valid: true`, `issues: []`. Recorded as `pinCardL` in `registry-record.json` (same fields as `pinCardG`). |
| Smoke deposit, 1 CCD, via the app | [`38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f): all six checks passed, our broker co-signed, finalized, sender cost 0, sponsor fee 7.257162. Wallet now 53 CCD. Server stopped. |

- **Owner cost:** about 72.8 CCD for setup (fees) plus the 54 CCD sent to the wallet; owner held 19,155.76 CCD before. The plan's "about 54 CCD" was the owner's setup cost; the brief asked for about 54 CCD in the wallet, so the wallet got 54 (it needs only 1 CCD per deposit; the broker pays fees).
- **Bug found and fixed:** `app/web/slip.mjs` accepted only badges starting `JyP9X`, so #1799's smoke deposit drew no slip, and the filmed refusal would have drawn no hero slip either. Now any 21-character Base58 badge; new test; checked against the logged #1799 values. Not re-rendered in a browser (that needs another deposit). Simon should look at the slip in the first seconds of the take. `design/build-from-run.sh` has the same `JyP9X` check, but it is only for design renders and was not touched.
- `gate5-hero-run.json` was copied to `/tmp/gate5-hero-run.backup-filming-agent.json` first and is unchanged.

**Public-flip prep**
- **Secret scan** (`app/SECRET-SCAN-2026-12-05.md`): gitleaks 8.30.1 and trufflehog 3.100.1 (checksum-checked binaries under `/workspace/tools/`), plus a cross-check of every secrets-folder value against all 93 commit trees and manual greps. **No real secret in any commit or branch.** 18 gitleaks hits are public keys, placeholders or key-type labels. The two tracked credential files hold only on-chain public data; kept. Non-secret items for Yuvraj are in the checklist below.
- **README** (`README.md`): honest status, Concordium pieces used, keyless `check-badge` commands, run steps (install plus app/web and agent-card tests verified from a fresh clone with no secrets), path to production, AI disclosure from `DISCLOSURE.md`. Approved images, alt text, the pitch claim and the timing sentence unchanged; no card name or hash of #1741.
- **`SPIKE_SECRETS`** env var now overrides the secrets folder (`app/spike/lib.mjs`, `01-identity-request.mjs`); default unchanged.

**Tests (Dec 5, about 4:00 PM PT):** app/web 16/16, `20-broker.test.mjs` 15/15, `serve.test.mjs` 7/7. Fresh clone, no secrets: app/web 16/16, agent-card 7/7; the broker tests need the owner and sponsor keys.

**Decisions:** the card went into the same gist as a new file (as for #1746 to #1748). #1799 was added to `published/test-agents.json`. No CCDScan page opened (headless timeouts before).

**Open:** the checklist below; whether to fix `design/build-from-run.sh`'s `JyP9X` check if a #1799 frame is ever rendered through it (Jony).

**Next steps:** (1) Simon: filmed take with `AGENT_ID=1799 WALLET_ROLE=hero-wallet-5 node server.mjs` (sign, revoke, send), then record it in `app/web/README.md` and flip the #1799 status lines in `README.md`. (2) Yuvraj: the checklist below.

### PR and SHAs

Commits on `worktree-filming-agent-and-prep`: `779ddbb` (agent and pin records), `f5d109b` (slip fix and run log), `a103ac3` (app/web README), `1a7d9c6` (`SPIKE_SECRETS`), `71051fc` (secret scan), `473475c` (README), `dc72655` (STATE). PR #39: https://github.com/yuviji/trusted-agents/pull/39 (tests passed on its head before merge: 16/16, 15/15, 7/7). Merged over PR #38 (Simon's critique restore, `critique/` only) at `48babf7b9da4251f3ede85a1eb3d8d1be108e2da`; this closing note follows in a small PR. The branch `worktree-filming-agent-and-prep` was **not deleted**: this session's worktree is locked. Delete it (local and remote) and remove `.claude/worktrees/filming-agent-and-prep` once the session ends.

## Before making this repo public (Yuvraj)

Bob never changes the visibility. Work through these, then flip it yourself.

1. **Read `app/SECRET-SCAN-2026-12-05.md`.** No secret was found, so nothing needs rotating.
2. **Work email in commits: metadata fixed Dec 6** (Lead plan step 2 done; `docs/history-rewrite-2026-12-06.md`). Left: GitHub's old `refs/pull/*` for PRs #21/#27 (GitHub Support only); the address in CLAUDE.md's content from `566a2af` to `607c8e6`; the employer's name in the tree (run `git grep -I -n -i 'xai\|x\.ai'`). Decide on #52. The employer-agreement question (open question 5) is still open.
3. **Work email in the Agent Card gist.** All gist revisions show the same address, and the gist URL is on chain, so it is readable now. Re-host approved (Lead plan step 3) but **blocked on #52**: new gists get the account's commit email on their first revision. Deleting the old gist is Yuvraj's call (it breaks the old pins).
4. **Third-party content under `design/` and `research/`.** `design/anti-slop-references/_src/*.html` are saved copies of other sites (third-party email addresses redacted Dec 6, `1617c5f`; history keeps them); `design/anti-slop-references/shots/` and `research/references/img/` are screenshots of other products. Decide with Jony whether to remove them from the tree (history keeps them). Also `research/scope-v3-sources/raw/` (nine rival READMEs copied verbatim, saved Concordium docs pages): remove from the tree before the flip, or keep only our notes with links (critic R2, Dec 6). **Rival names (Simon, Dec 6):** `critique/scope-v3-verdict.md`, `research/scope-v3.md` §2/§8/§9, `research/scope-v3-sources/*.md` and `critique/verdicts/2026-12-06-scope-v3.md` name rivals: remove the files or the rival names before the flip (scheduled Tue Dec 8 in `research/scope-v3.md` §10).
5. **Local paths in public docs.** Done for README, `app/web/README.md` and MANIFEST (`d386814`). About 29 other tracked files still have them (internal logs, agent files, critique, research, `app/spike/lib.mjs`'s default secrets path): run `git grep -l -e '/workspace/' -e '/home/'` at the flip and decide.
6. **Rival badge.** Done Dec 6 (`25391ce`, `c44b27a`). It stays only where a rule forbids it (CLAUDE.md, STATE.md, `critique/jony-hero-brief.md`) and in `critique/simon-critique.md:246` (a cited check URL; goes with the Tue Dec 8 rival-name pass).
7. **Branches and issues go public too.** 9 branches are left on `origin` after the Dec 6 prune (scanned earlier, no secrets). Delete merged ones you don't want shown (never unmerged work). Check GitHub Issues hold nothing private.
8. **`DISCLOSURE.md`**: dropped Dec 6 (`bda748a`, Farmer on #52: no AI-tool disclosure unless the rules require it). The employer side-project question (open question 5) still stands.
9. **After the #1799 take:** update the #1799 lines in `README.md` (status block, `check-badge` comment) and `app/web/README.md`.
10. Then: `gh repo edit yuviji/trusted-agents --visibility public --accept-visibility-change-consequences`, yourself.

## Handoff: r2-critique (Simon)

**Status: done.** Committed on `main` in `eb25cd1`, with `critique/naming.md`.

**Files**
- `critique/simon-critique-r2.md`: verdict, verified facts with links, rivals, gates, cut list. `/workspace/design-kb/projects/concordium/` is a symlink to `critique/`, so the copy there is the same file.
- `critique/jony-hero-brief.md`: the hero brief.

**Findings that change the plan**
- **The kill switch is not unique.** At least five public entries describe one. It stays as a supporting shot: hold-to-Revoke, then the next deposit goes unsigned.
- **Separate wallets and CIS-8 are common** among testnet entries. Both are table stakes now.
- **The open angle:** none of the 123 public entry READMEs I searched mentions VCHF, FINMA or Switzerland. Re-check Tue Dec 8.
- **The rule we build on:** FINMA Guidance 02/2019 says a client's ownership of an outside wallet "must be proven using suitable technical means". FINMA describes firms checking once, then white-listing. We check before every payment.
- **VCHF** is a live protocol-level token on testnet (supply 500,000). No published way to get it, and no x402 payment in it found. On mainnet it exists with supply 0.
- **Protocol-Level Locks are not on testnet.** Banned from the pitch, the hero and the video.

**Bob: fix these before joining the pieces**
1. **Done in gate 1.** #1735's wallet is now an account from the **owner's** identity (credNumber 1).
2. **No longer true.** The wallet held 0 CCD after gate 1. The gate 4 CCD fallback funded it to 16 CCD; after the wallet-binding happy path it holds **15 CCD**. Never use the faucet on it.
3. The x402 adapter is CCD only. Add token (PLT) support, because a wallet with 0 CCD can only pay in a token.
4. After a revoke, the registry still returns the agent's wallet. Always check `status` first.

**Gates** (full table in section 8 of the critique)

| # | Gate | Status | Target (PT) |
| --- | --- | --- | --- |
| 1 | Owner-identity payment wallet, 0 CCD, set on #1735 | **done** | done |
| 2 | Agent Card hosted and pinned, `badge_valid: true` | **done** | done |
| 3 | Two-signature sponsored payment | **done** (CCD) | done |
| 4 | Deposit loop on our agent: status, payer, owner and card all checked before co-signing | **done** (CCD), `app/spike/RESULTS-gates45.md` | done |
| 5 | Live revoke, then refusal, three runs, timed | **done**, 3 of 3 (CCD), plus the hero run on #1741 | done |
| 6 | VCHF received and used over x402 | open | Sat noon |
| 7 | Owner's name disclosed to the broker by proof | open | Sun noon |
| 8 | CIS-8 link to an Ethereum key | **done** | done |

## Handoff: gate1-wallet (Bob)

**Status: done, nothing blocked.** Commit `49117a9` on `worktree-gate1-wallet`, not merged or pushed. Full detail, raw read-backs and limits: `app/spike/RESULTS-gate1.md` (written before gate 2, so it still says `badge_valid` is false).

**Done this session:** opened the wallet, pointed #1735 at it, read it back from the registry, tested the identity link, checked the three new explorer pages by eye, and scanned the committed files for secrets (none found).

- **Superseded in gate 4:** the wallet now holds 15 CCD. The 0 CCD statements below describe it when gate 1 finished.
- **Payment wallet:** [`4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH), 0 CCD, never used the faucet.
- **Deployed from the owner's identity, credNumber 1:** [`8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1), cost 0.
- **Set as #1735's wallet:** [`8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7), cost 18.773874 CCD, paid by the owner. Both registry reads return the new wallet and status Active.
- **Same identity: proven with the owner's seed, not visible on chain.** Publicly, both accounts only show the same identity provider, and so does the unrelated Testy Agent account. Do not say a broker can see the link. Showing it needs a proof from the holder (gate 7).
- **Wording on 0 CCD:** "can't move without a sponsor's signature" is true while the balance is 0. "Can't move without the broker" is not, because any sponsor could co-sign, and anyone could send the wallet CCD.
- **Not tested:** no payment has been made from this wallet. It holds nothing to send.
- **Key files** (in `app/spike/`): `03-deploy-account.mjs` and `07-agent-wallet.mjs` (now take a wallet role), `registry.mjs` (fresh nonce just before signing), `16-gate1-check.mjs` (read-only check), `owner-wallet-credential.json` (the public credential), `registry-record.json`.
- **New secret:** `owner-wallet.json` in the secrets directory. It holds only the wallet's own `signingKey`, not the owner's seed, so the agent can pay without being able to act as the owner.
- **One writer per account:** the nonce is read just before signing, but two jobs signing from the owner at the same instant could still collide.
- **For gate 4:** `loadAccount` in `x402-https.mjs` (x402 branch) derives keys from `seedHex`, so it can't load `owner-wallet` yet. Make it use `signingKey` when present, as `accountSigningKey` in `registry.mjs` does.
- **Two registry files:** `app/spike/registry.mjs` is the registry spike's (sign, submit, record), which gate 1 edits. The x402 helper of the same name is now `registry-call.mjs`.
- **To re-check:** `npm ci` in `app/spike/`, then `node 16-gate1-check.mjs` (read-only). Its "0 CCD and never sent a transaction" check will fail once the wallet is funded or its nonce moves.
- **Next for this job:** nothing. Continue with steps 2 and 3 under "Next steps".

## Handoff: gate2-card (Bob)
**Status: done. Gate 2 is green.** Committed on `worktree-gate2-card`, not merged or pushed.

**On chain now** (read back live after the pin: `badge_valid: true`, no issues)
- **Card URL (`agent_uri`):** `https://gist.githubusercontent.com/yuviji/2654ca3ef764a2734fd05014b120ed51/raw/9aba5588e9415d436b527075842f2c2c74031ec6/agent-card.json`
- **Card SHA-256:** `1e078f148970588f4ecb87925d7990bcd8261978ddd79f7d02cdd8b4faae2f0c`. It names the gate 1 wallet.
- **Pin transaction:** [`2ee0c9f3d23ea43b67eee80e34e1e5140107927cd1ee9ef7e9499b42d5579340`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=2ee0c9f3d23ea43b67eee80e34e1e5140107927cd1ee9ef7e9499b42d5579340), cost 19.209696 CCD, paid by the owner. One run: finalized after 6.0 s, `badge_valid: true` after 6.7 s.

**Who did what:** the Bob session wrote and tested the scripts and the plan (`1902f5c`) and published nothing. The gist and the pin (`a0c4cc8`) were done outside that session. Yuvraj's approval isn't written down in the repo.

**Files** (in `app/agent-card/` unless noted)
- `build-card.mjs <card-url> <out-file>`: writes the exact card and prints its SHA-256.
- `pin-card.mjs <agent-uri> <sha256> [--submit]`: without `--submit` it is a read-only check.
- `card.mjs`: the card's wording, ids and checks. `serve.test.mjs`: 7 tests, passing before the pin.
- `published/`: the live card, its URL, the gist id and `pin-run.log`. `sample/` is only a sample; never host it.
- `HOSTING-PLAN.md`: what is public, and the command sequence for the next card.
- `app/spike/contract-update.mjs`: signs and sends contract updates.

**Decisions**
- The card holds the plain raw URL and the chain holds the pinned one, because a card can't contain a URL that depends on its own bytes.
- The card has no person field, no image, and no endpoints or skills, because the agent has none.
- `build_agent_card` leaves out ERC-8004 fields the docs list (`type`, `services`, `x402Support`, `active`), so the script adds them.

**Watch out**
- **Don't delete the gist.** The badge would fail.
- **Any change to the name or wallet** means building, uploading and pinning again. The hosted check doesn't compare the wallet, but `pin-card.mjs` does.
- **The scripts default to #1735.** For another agent, set `AGENT_TOKEN_ID` and `AGENT_BADGE`, and give it its own card.
- **For the merge:** on `worktree-gate2-card` the card scripts import `callRegistry` from `../spike/registry.mjs`. After the merge it lives in `../spike/registry-call.mjs`. `worktree-deposit-gates` (`9f1818a`) already has that import fixed.
- **To re-check,** after `npm ci` in `app/spike/`, from `app/agent-card/`: `node pin-card.mjs "$(cat published/agent-uri.txt)" "$(sha256sum published/agent-card.json | cut -d' ' -f1)"`

## Handoff: one-page-app (Bob)

**Status: milestone 1 done. PR #35 (https://github.com/yuviji/trusted-agents/pull/35) open into `main`, not merged; Bob merges after checking the tests.** Nothing is half-finished. Full detail: `app/web/README.md`.

**Project status, in short:** GO (deadlines: see Project status). The spike loop and the approved slip (Simon 27/27) are on `main`. The one-page app now runs the real testnet flow locally. Gate 6 (VCHF) and the pivot, the name and the submission all wait on Yuvraj. CCD stays the asset.

**This session (Dec 5, about 2:55 to 3:20 PM PT):** built `app/web/` and its tests, checked the slip pixel for pixel, ran the live smoke run below, wrote the README, pushed `worktree-one-page-app` (commits `0137fdb`, `906baa6`, plus STATE commits) and opened PR #35. At closing, an automated copy of the old Dec 4 STATE.md (under a heading "Handoff from worktree `one-page-app`") had been inserted into the working copy. It was a stale duplicate of what is in git history, so it was removed.

**Key files** (all new, in `app/web/`): `server.mjs` (entry point, starts our broker), `live.mjs` (testnet calls through `app/spike`), `app.mjs` (routes, one action at a time), `slip.mjs` (live outcome → slip `run.json`, public check list), `public/index.html`, `public/app.js`, `public/app.css`, `app.test.mjs`, `package.json` (no dependencies), `README.md`, `runs.jsonl`. Also `STATE.md`. No spike or design file was changed.

**What it is:** a local page at `http://127.0.0.1:4420`. Run it with `cd app/spike && npm ci`, then `cd ../web && node server.mjs`. It uses CCD only, because gate 6 is blocked. `AGENT_ID` (default 1735) and `WALLET_ROLE` (default `owner-wallet`) pick the agent. The server starts `20-broker.mjs` on 4410 itself, through `startBroker`.
- **Registry part:** the status comes from `is_active` (check-badge is shown, but its HTTP code is never used). It also shows the badge, the registered wallet against the paying wallet, and the balance. A read that fails shows as "unavailable".
- **AI agent part:** asks our broker for terms, then signs the deposit with the memo. The server holds the signed payment for up to about 5 minutes.
- **Broker part:** sends the payment and shows the six checks. Then either "Our broker co-signed. Deposit received." with the hash and a CCDScan link, or "Our broker did not sign. No transaction." plus "The registry shows Revoked." when it was a revoke.
- **Owner part:** a real revoke, the same steps as `09-revoke.mjs`. It is hard-blocked for #1735 and needs the agent id as confirmation. The button is off unless the registry shows Active.
- **Slip:** `deposit-slip-hero.html` and `sig-path.js` are served byte for byte. Their `run.json` is built from the live outcome (`app/web/slip.mjs`): the accepted twin for a co-signed deposit, and the hero only for a deposit refused after a revoke. Any other refusal, or a missing value, gets no slip. Rendered with the #1741 values, it matches both `design/approved/` frames with **zero differing pixels** (a one-off check).

**Tests (Dec 5, about 3:15 PM PT):** `app/web` `node --test` 14/14 (stand-ins, spends nothing), `20-broker.test.mjs` 15/15, `serve.test.mjs` 7/7.

**Live smoke run (Dec 5, one each, first attempt):**
- Status read of #1735: Active, `badge_valid` true, its wallet is the registered one, 15 CCD.
- Deposit: 1 CCD from #1735's wallet, all six checks passed, our broker co-signed. [`12b52b8c…2781`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=12b52b8c1bc2b20aaf428a4ecd38e80d15da072ebf535c398c0ad6b022192781): finalized and successful on the wallet proxy, sender cost 0. The wallet now holds **14 CCD**. The CCDScan page was not opened.
- Revoked #1741, run with `WALLET_ROLE=hero-wallet`: 403 at the terms step, only `status` failed. Nothing signed, nothing sent.
- **Revoke through the app: not run.** #1735 is never revoked. (Later: filming agent #1799 now exists for it; see the filming-agent-and-prep handoff.)

**Decisions**
- No new dependencies. `app/web` imports `../spike/*.mjs`, which resolve their packages from `app/spike/node_modules`.
- The slip's name is `Agent <token id>`, never the card name. The page never shows a card name or hash; the card check shows only "matches" or "does not match".
- One testnet action at a time (otherwise there is a nonce race). Only 200 and 403 count as outcomes; any other reply is an error.
- A refused slip needs a real agent signature. So the revoke story is: sign while Active, then the owner revokes, then send. That is the same order as the hero run.
- `app/web/runs.jsonl` holds public values only and is committed with the smoke run.

**Open questions and blockers**
- **Answered:** the live-revoke blocker. Filming agent #1799 was set up on Dec 5 with Yuvraj's OK for the gist.
- For #1735, the slip says "Agent 1735" but its card says "Second Signature test agent". Either re-pin #1735's card, or use a new agent for the film.
- Should the root README's "the app isn't built" line change now or after the merge? The approved timing line must stay untouched.

**Next steps for this job**
1. Bob: review and merge the PR, after running `cd app/web && node --test`.
2. Done up to the take: #1799 is registered and pinned. Simon's take: `AGENT_ID=1799 WALLET_ROLE=hero-wallet-5 node server.mjs`, then sign, revoke, send. Record the run in `app/web/README.md`.
3. Then: a flow screen for "registry status" and "signed, not yet sent" if Jony designs them (there are no approved frames for those states; the page shows only the slip and the form panel), and a hosted (non-public) deploy only with Yuvraj's OK.

## Handoff: timing-copy (Bob)

**Status: done, on `main` via PR #34.** Nothing is blocking. No code, image or alt text changed.

**The only revoke-to-refusal figure we quote, word for word:**

> about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)

- **Where it goes:** the README and other current copy. It is in `README.md`, under "What ran on testnet".
- **Where it doesn't:** the slip frames and their alt text. No latency number goes there. (The revoke time, 14:03 CET, stays.)
- **Source:** `app/spike/RESULTS-retiming.md`. The numbers in the handoffs below are measurements, not copy.
- **Never say "instant"** about the revoke, the refusal or the broker, in any product, README, pitch, film or hero copy.

**Changed:** `README.md`, `CLAUDE.md` ("Refusal timing"), `design/pitches/hero-brief.md` ("Do not claim"), `critique/jony-hero-brief.md` (the claims list and the video section) and this file.

**Left alone on purpose:** the run records (`RESULTS*.md`, `app/gate5-hero-run.md`, the JSON files), Simon's critiques and `archive/`. They keep what was measured or said at the time.

**Open questions:** none for this job.

**Next for this job:** nothing.

## Demo video notes

There is no separate film plan yet. The first ten seconds are in `critique/jony-hero-brief.md`.

- **Accepted deposit:** it takes 14–17 s. Jump-cut it, with a clock on screen so the cut is honest.
- **Refusal:** show it at full speed, with no cut and no speed-up.
- **On-chain memo:** capture it once, from an accepted deposit that has one. Use [`d26e1930…8591`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d26e1930562badb2773b4ac72d3bab4ec42255a8b6e93735e79ee7f455998591) (retiming run 1, #1746) or the earlier [`6203aa1e…d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc) (#1735). Open the page once before filming.
- **The slip frames have no memo.** They are from the earlier #1741 run. Don't imply that the memo belongs to that deposit.
- **Timing, spoken or on screen:** only the exact sentence in the timing-copy handoff. Never "instant".
- **Yuvraj records the voice.** The video isn't posted or submitted without Yuvraj's OK.

## Handoff: retiming (Bob)

**Status: done, on `main` via PR #32 (`55824e2`). Nothing is blocking, and nothing is half-finished.** Full table, method and limits: `app/spike/RESULTS-retiming.md`. Raw record: `app/spike/retiming-runs.json`.

**What was measured** (5:55 to 5:58 AM PT, testnet, 1 CCD deposits, all three passed on the first attempt). Broker code as on `main` at `1de4a78`. Seconds:

| | #1746 | #1747 | #1748 |
| --- | --- | --- | --- |
| Accept: signed deposit sent → 200 | 16.908 | 17.493 | 14.199 |
| Accept: signed deposit sent → seen finalized | 15.780 | 15.555 | 13.735 |
| **Revoke submitted → first 403** | **10.741** | **10.158** | **9.370** |
| Revoke seen finalized → first 403 (also the 403 response time) | 4.195 | 4.390 | 4.178 |

- **In the refusals:** no broker signature, nothing submitted. Each wallet stayed at nonce 2 and 19 CCD, right after and at least 20 s later.
- **Slower than expected** (about 13 s and 3.5 s). The broker code didn't cause the extra second or so, and we didn't look for what did.
- **The older broker's figure is retired.** The only one we quote now is the sentence in the timing-copy handoff.
- **#1746, #1747 and #1748 are revoked for good.** #1735 is still Active with `badge_valid: true`, wallet unchanged at 15 CCD.
- **Owner:** paid 280.835181 CCD for all three, now holds 19,155.762851 CCD.

**Key files**
- `app/spike/25-retiming.mjs <label> <walletRole>`: the run. It adds to `retiming-runs.json` and refuses a used agent.
- `app/spike/deposit-harness.mjs`: `startBroker` can now report a deposit's transaction hash early. Broker tests: 15 of 15.
- `app/agent-card/pin-test-agents.mjs`: takes token ids and uses each agent's own name. `published/` has the three cards, `test-agents.json` and `pin-retiming-agents.log`.

**Decisions**
- Same order and same revoke clock as the older runs, so the numbers can be compared.
- The "skip the indexer read when another check has already failed" speed-up was left out on purpose. Time it again if it lands.
- The three cards went into the same secret gist, named "Agent 1746" to "Agent 1748". `agent-card.json` is unchanged.
- **New secrets:** `hero-wallet-2.json`, `-3` and `-4` in the secrets directory, each with only that wallet's own key. Their public `*-credential.json` files stay uncommitted, because `.gitignore` blocks the name.

**Open questions**
- Should the speed-up land before the demo? It can only save part of the 4.2 to 4.4 s. If it lands, time it again and get the sentence updated.
- **Answered:** which of these seconds may appear in copy. Only the exact sentence in the timing-copy handoff, and never on the slip.

**Next:** nothing for this job.

## Handoff: wallet-binding (Bob)

**Status: done and on `main`. Nothing is blocking, and nothing is half-finished.** Full record: `app/spike/RESULTS-wallet-binding.md` and `wallet-binding-run.json`. Commits: `7af4129` (checks), `88a0bf7` (live run).

**The hole:** a payment named only the wallet, so a payment meant for one agent could be sent in the name of another agent with the same wallet.

**The fix:** the broker runs two more checks, on request and again just before signing.
- **`walletAgents`:** the paying wallet must belong to exactly one Active agent, the named one. Read live from the hosted indexer. Revoked agents are ignored.
- **`memo`:** the wallet signs `agent <id> deposit <one-time reference>` into the payment, and the broker checks both. This catches a payment signed for agent B and sent as #1735 after B is revoked, which the wallet check can't.
- **Helpers:** `06-register-agent.mjs` and `07-agent-wallet.mjs` refuse a wallet that another Active agent has.

**Live run** (5:25 to 5:27 AM PT, one run, first attempt). Agent B is #1743, given #1735's wallet on purpose, with `badge_valid: true`.

| Signed 1 CCD deposit | Answer | Failed check |
| --- | --- | --- |
| Both Active, names #1743 | 403 | `walletAgents` |
| Both Active, names #1735 | 403 | `walletAgents` |
| #1743 revoked, its payment sent as #1735 | 403 | `memo` |
| #1743 revoked, #1735's own | **200**, [`6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc) | none |

- **Refusals:** no broker signature and nothing submitted. The wallet stayed at nonce 5 and 16 CCD, read before, right after and 20 s later.
- **Accepted:** the wallet paid 1 CCD and no fee (now nonce 6, 15 CCD). The broker paid the 5.789903 CCD fee.
- **#1743:** registered `5ee87d41656dca76e9e6a9400daaf98c650e89bb51a4d40134408229e5e02bc0`, wallet set `9cc56d2b429c8d9a9cad5a6ff59e92b8cf9236aa72238562b0c335a8a2f23b90`, card pinned `38db7d97de924ec14f3459767cbf1e5eec0b3c64acf8a385194b1172a806f9cd`, revoked `7b14b3dd1761e000513c0f8d5d9c8e2a3f14b1b2c00a822f4ed000e56b5b32c5`. These cost the owner 69.58 CCD.
- **#1735 is still Active** with `badge_valid: true`, and is the only Active agent of its wallet.
- **Tests:** `node --test 20-broker.test.mjs`, 15 of 15. They alter registry answers, so they are not gate evidence.

**Key files** (in `app/spike/`)
- New: `wallet-binding.mjs` (live wallet lookup, also a read-only command), `deposit-memo.mjs`, `24-wallet-binding.mjs <label>` (the run).
- Changed: `deposit-checks.mjs`, `20-broker.mjs`, `20-broker.test.mjs`, `deposit-harness.mjs`, `x402-https.mjs` (optional memo), `06` and `07` (refuse a shared wallet), `21` and `23` (expected failures).
- Card: `app/agent-card/published/agent-card-1743.json` and `pin-agent-1743.log`.

**Decisions**
- The check reads every agent from the indexer, after waiting for it to reach the node's latest block. An incomplete list is a refusal.
- It compares accounts, not address text, because one Concordium account has many valid addresses.
- A reference works for one paid attempt, whatever the answer. References live in the broker's memory, so a restart voids them.
- `07-agent-wallet.mjs --shared-wallet-test` skips the guard. It exists only to set up the bad case for the test.

**Follow-up, same day**
- **x402 description:** `20-broker.mjs` now says "1 CCD, paid to the broker's account" (the amount comes from the setting). It wrongly said "Deposit to the client account". The run records keep the old text, because that is what was sent.
- **Tests:** 15 of 15 on the second run. The first run had 14, because the hosted registry timed out (about 30 s) and the broker refused with `registry` instead of the expected check. Re-run before suspecting the code.
- **`README.md`:** new pitch, how the loop works, what is proven, and the limits. The product name is unchanged.
- **`app/spike/NOTES-1741-card.md`:** #1741's card edit, with both hashes and URLs. Don't edit the gist again.

**Open questions and blockers:** none for this job.

**Watch out**
- **The broker is slower now.** Refusals took 3.4 to 3.7 s and the deposit 12.9 s (before: about 0.65 s, and 7 to 9 s). The hero run's timings are from the older broker. Don't quote them. The current timings are in `app/spike/RESULTS-retiming.md`.
- **Cheap speed-up, not done:** skip the indexer read when another check has already failed. That should bring a revoked agent's refusal back near its old time.
- **The indexer ignores a wallet filter** and defaults to devnet. Always pass `network=testnet` and filter the rows yourself.
- **A standard x402 client is refused,** because it signs no memo. `deposit-harness.mjs` shows how to sign it.
- **The memo is public,** so anyone can see which agent made a deposit.
- `21`, `22` and `23` have not been re-run with the new broker.

## Handoff: deposit-gates (Bob)

**Status: done. Gates 4 and 5 are green, and so is the hero run. Nothing is blocking, and nothing is half-finished.** Gates: `app/spike/RESULTS-gates45.md`. Hero run: `app/gate5-hero-run.md` and `.json`.

**Hero run** (5:03 AM PT, one run, first attempt). Use these values for the slip and the video, not the ones from the three gate 5 runs.

| | |
| --- | --- |
| Agent | "Second Signature demo agent" on the pinned card, since renamed "Agent 1741" in the gist, #1741, badge `JyP9XkoQHhjB7n1rU8zeW`, now revoked |
| Payer wallet | `3tRyo1ksZ9cxqJX4g5iGTen3DHRQW4eu5eiMpb88cJ7Z2MEr8y`, opened from the owner's identity (credNumber 2). None of our other agents uses it |
| Amount | 1 CCD |
| Accepted | 200, `fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6` |
| Revoked | `22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8`, block time 13:03:42 UTC (14:03 in Zurich) |
| Refused | 403. This run was on the older broker, so don't quote its timing. Use the sentence in the timing-copy handoff |
| Refused payment, agent signature | `8b5ef519979598e1ecfd109bbc15cdbeddf6a213b6352eb2f00ef6cfef2df9d286dc29819d0339b16111e65e62b50341b4f3202902ade2479ca48c4f5ce26805` |
| Refused payment, broker signature | None. The broker never signed it, and nothing was submitted |
| Accepted payment, agent signature | `38bccf786ec849b41b0c512ec7f602e7d1ceb1e38980b11bc0ae9093046a940d4b5bf19928e3139774a373967c29a0dac04fe5d3ea5a2cbd73aa1e839f294907` |
| Accepted payment, broker signature | `f12e983d26c926fa036570154d0b97e3646a824774a21e60cd4cc1ebd2278964e52fb9b80ea9a7eaf9131ad0738b794d68ee516af7dc1d0e4d7f650c556ffe0a` |

- **Wallet nonce and balance:** 1 and 20 CCD before the deposit, 2 and 19 CCD after it, and still 2 and 19 CCD right after the refusal, 20 s later, and after the refused payment had expired.
- **The refused payment was signed about a second before the revoke, and sent after it.** The broker gives a revoked agent no payment terms. Don't say the agent signed after being revoked.
- **ccdscan:** the funding, setAgentURI and revoke pages were opened and show "Success". The wallet deployment, register, setAgentWallet and accepted-deposit pages timed out in the headless browser here. The wallet proxy reports all seven as finalized and successful. Open those four once before filming them.

**Gate 4** (4:48 AM PT, one run)
- **Accepted:** #1735's registered wallet paid 1 CCD and got 200: [`641a4bdd24b65f7bf29a1572ffdf4f151d10574ceb3565dce9e80efaebbefce9`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=641a4bdd24b65f7bf29a1572ffdf4f151d10574ceb3565dce9e80efaebbefce9). The broker paid the 5.322058 CCD fee.
- **Refused:** the Testy Agent account sent a signed 1 CCD payment for the same agent and got 403. Only the payer check failed. No broker signature, nothing submitted, balance and nonce unchanged.
- **Funding:** the owner sent the wallet 20 CCD: `4bb66ac396348546d430246d6850551df80ba9fff764a8cce27c9206be350f28`.

**Gate 5** (4:51 to 4:54 AM PT, three runs, three fresh agents)

| Agent | Deposit accepted | Revoke | Revoke seen finalized to 403 (older broker, don't quote) |
| --- | --- | --- | --- |
| #1737 | `ce1f2e25e7b1606e94ef8f649df7e09458d677f20b3b7dc28b0445eb5deabd26` | `365fa993d16540e9aa29a2fd396f8daba827f0f27839359a3dc9da0d189ebd88` | 0.630 s |
| #1738 | `755c3e1c7905a3db22c48c799e7461141622420b1c4bcd17a84c2a812e5f3566` | `9433c171e07b764a3d4f8c836ac0959e033018591f52713c43ac02c4eeb5de90` | 0.665 s |
| #1739 | `1e8ad7bcd4cd287703724c6df6604d575c70dd18aec8a301b8c77643a87fe67b` | `e0efd759bdfc471bbacdc5297486ccdd35a7cf4e42a0c55f483683540ba9918d` | 0.609 s |

Each time: no broker signature, nothing submitted, and the wallet's `accNonce` and balance unchanged 20 s later. #1735 is still Active with `badge_valid: true`.

**Key files** (in `app/spike/`)
- `20-broker.mjs`: the broker. All checks (four then, six now) run on request, and again inside the function that holds its key. `deposit-checks.mjs` has the checks.
- `21-gate4.mjs`, `22-gate5.mjs <label>`, `23-hero-run.mjs <label> <walletRole>`: the runs. `gate4-run.json`, `gate5-runs.json`, `../gate5-hero-run.json`: raw records. `deposit-harness.mjs`: shared helpers. `isPayable` moved there from `22-gate5.mjs`, which has not been re-run since.
- `20-broker.test.mjs`: refusal tests that alter one registry answer (6 then, 15 now). Not gate evidence.
- `17-fund-wallet.mjs`; `07-agent-wallet.mjs` now takes an agent label; `registry-call.mjs` is the x402 branch's old `registry.mjs`.
- `app/agent-card/card.mjs` takes `AGENT_TOKEN_ID`, `AGENT_BADGE` and `AGENT_NAME`. #1741's card and pin log are in `published/`. It is not in `test-agents.json`. `pin-test-agents.mjs` pins the cards listed in `published/test-agents.json`.

**Decisions**
- The broker is one process with the x402 facilitator inside it, so the last check sits next to the key.
- #1737 to #1739 use #1735's wallet, which the contract allows. #1741 has its own.
- Four more cards are in the same secret gist: #1737 to #1739 with Yuvraj's OK, and #1741 because the hero run brief asked for it. `agent-card.json` is unchanged.
- **New secret:** `hero-wallet.json` in the secrets directory. It holds only that wallet's own key.

**Watch out**
- **Fixed for our broker in wallet-binding:** our broker now refuses a wallet that two Active agents share, and a payment whose signed memo names another agent. The registry and the contract still allow a shared wallet. Still give every new demo agent its own wallet. Record: `app/spike/RESULTS-wallet-binding.md`. (Main still had the older note that a shared-wallet payment "should still pass if sent as another Active agent" and "not tried"; that hole is what PR #30 closed, for our broker only.)
- **Don't say "the wallet can't move without a sponsor".** #1735's wallet holds 15 CCD (it was 16 CCD before the wallet-binding deposit) and #1741's holds 19 CCD. Before using that line, pay in a token from a wallet with 0 CCD.
- **One spare agent: #1799, the filming agent** (Dec 5), Active, kept for Simon's revoke take. #1741, #1743, #1746, #1747 and #1748 are revoked for good. Every further video take of a revoke needs a newly registered agent with its own card. Each cost the owner about 54 CCD to set up and 16 CCD to revoke, plus whatever it puts in the wallet.
- **For another take with its own wallet:** after the filming agent, the next label is **M**, the next credNumber is **7** and the next wallet role is `hero-wallet-6` (A, C to L and credNumbers 1 to 6 are used). Confirm all three before registering. From `app/spike/`: `node 03-deploy-account.mjs hero-wallet-6 owner 7`, `node 17-fund-wallet.mjs hero-wallet-6 20`, `node 06-register-agent.mjs M`, `node 07-agent-wallet.mjs hero-wallet-6 M`. Then build, upload and pin its card, and save the pin step in `registry-record.json` with the same fields as `pinCardG`. Copy `gate5-hero-run.json` first, because `node 23-hero-run.mjs` overwrites it.
## Handoff: spike-registry (Bob)

**Status: done, merged.** Commit `8ae5ca1`. Costs, raw errors and read-backs: `app/spike/RESULTS.md`, section "Agent Registry and revoke". That section is older than gates 1 and 2, so its record of #1735's wallet and its `badge_valid: false` are out of date.

| Agent | Token ID | Badge | Status |
| --- | --- | --- | --- |
| A | 1735 | `JyP9XeEWhYjc92bBNKjMS` | Active. **Do not revoke it.** |
| C | 1736 | `JyP9XfKzdaEXy9pwJCxzN` | Revoked (throwaway). |

| What | Transaction (all finalized, success) | Cost (CCD) |
| --- | --- | --- |
| Register agent A | [`8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11) | 18.105425 |
| Set A's payment wallet to the agent account | [`15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc) | 17.35976 |
| CIS-8: bind a throwaway Ethereum key to the owner | [`b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813) | 18.767308 |
| CIS-8: bind a throwaway Solana key to the owner | [`fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0) | 17.435164 |
| Attach the Ethereum binding to A as `external_reference` | [`6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4) | 26.383149 |
| Register throwaway agent C | [`7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769) | 18.105425 |
| Revoke agent C | [`0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727) | 13.966564 |

The second row was replaced by gate 1. These seven cost the owner 130.12 CCD in total.

- **A revoked agent gets HTTP 200 from `check-badge`, not 409.** Gate on `is_active`, or on `checks.status_active` in the body. Only `/v1/get-badge-JSON/{badge}` returns 409.
- **Revoke latency:** `is_active` turned false between 5.4 and 6.2 s after submitting. One run. This is not the time to a refused x402 payment, so don't quote it as one.
- **The MCP defaults to mainnet.** Always pass `network: "testnet"`.
- **Submitting:** `PUT /v0/submitRawTransaction` takes the bytes of `serializeAccountTransaction`, without the version byte that `...ForSubmission` adds.
- **Key files** (in `app/spike/`): `registry.mjs` (sign, submit, record), `mcp.mjs` (hosted MCP client), `06` to `09` scripts, `10-registry-status.mjs`, `registry-record.json` (public hashes; also stops re-runs from sending twice).
- **Secret:** `external-keys.json` in the secrets directory, with the two throwaway Ethereum and Solana keys.
- **Decisions:** no metadata on chain, the Ethereum key attached to agent A, and no agent B because A accepted the reference.
- **One writer per account:** two jobs sending from the owner at once would collide on the nonce.
- **To re-check:** `npm ci` in `app/spike/`, then `node 10-registry-status.mjs` (read-only).

## Handoff: spike-identity (Bob)

**Status: done, merged.** Spike code is commit `a629e91`. Full detail and lessons: `app/spike/RESULTS.md`.

**Done this session:** fetched the owner's issued identity; wrote a browserless Test IDP flow and used it for agent and sponsor; deployed and funded all three accounts; checked balances, keys and explorer links; scanned the committed files for secrets (none found).

| Role | Address | Deployment tx | Faucet tx |
| --- | --- | --- | --- |
| owner | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) | [`765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f) | [`4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa) |
| agent | [`3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4) | [`3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973) | [`d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a) |
| sponsor | [`3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ) | [`46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d) | [`ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8) |

All six transactions are finalized and successful. Each account was funded with 20,000 test CCD. The owner has since paid registry fees (listed under spike-registry, gate 1 and gate 2).

- **Key files:** `app/spike/lib.mjs` (wallet proxy helpers), `01` to `05` scripts, `RESULTS.md`. Earlier research: `/workspace/trusted-agents-spike-handoff/FINDINGS.md`.
- **Secrets:** `/workspace/trusted-agents-spike-secrets/<role>.json`, `.idreq.json` and `.identity.json`, all mode 600. They are the only copy of these seeds. Never commit or print them.
- **Decisions:** one identity per role, fictional attributes, nothing revealed on chain, HTTPS wallet proxy only.
- **To re-check the accounts:** run `npm install` in `app/spike/`, then `node 05-status.mjs` (read-only).
- **Explorer links:** use the query-string format in the table. `testnet.ccdscan.io/transactions/<hash>` returns 404.
- **Session permissions:** they come from the worktree's untracked `.claude/settings.json`, and only applied once the workspace was trusted. A new worktree needs both.
- **Constraint:** gRPC port 20000 is blocked on this box (TLS cut), and `@x402/concordium` uses gRPC by default. The x402 spike below works around it over HTTPS with `submitRawTransaction`. The proxy's other route for sponsored transactions, `submitExtended`, exists on testnet but we have never sent anything through it.

## Handoff: spike-x402 (Bob)

**Status: done, merged.** Commit `3e29450`. Full results, raw errors and limits: `app/spike/RESULTS-x402.md`.

- **x402 payment: works.** The agent paid the owner 0.01 CCD and the sponsor paid the fee (5.320197 CCD). Three runs returned 200 in 6 to 9 seconds, all finalized: [`457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb), [`d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d), [`c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5).
- **No host with port 20000 is needed.** The wallet proxy's `submitRawTransaction` accepts V1 sponsored transactions.
- **Registry gate: works.** Revoked agent 15 gets 403, even with a valid signed payment attached, and nothing is taken. The same payment sent to the server for Active agent 1726 gets 200. Unknown agents and an unreachable registry also get 403.
- **ZK proof: works.** "18 or older, EU nationality" from the owner's identity was accepted by Concordium's hosted testnet verifier. A swapped challenge and a false age claim were refused.
- **PLT:** VCHF exists on testnet. None of our accounts holds any PLT, and none was requested.
- **Key files:** `x402-https.mjs` (HTTPS adapter), `registry-call.mjs` (`callRegistry`; it was `registry.mjs` on the spike branch, renamed in the merge), `10-facilitator.mjs`, `11-resource-server.mjs` (gate), `12-pay.mjs` (runs the whole payment and gate test), `13-grpc-evidence.mjs`, `14-zk-proof.mjs`, `15-plt.mjs`.
- **To re-run:** `npm ci` in `app/spike/`, then `node 12-pay.mjs` (spends 0.01 test CCD plus the sponsor's fee) or `node 14-zk-proof.mjs`.
- **Fixed in `20-broker.mjs`, not in this spike's server:** the payer is not tied to the agent id, which comes from `AGENT_TOKEN_ID`. Agents 15 and 1726 belong to other people. The server must compare the payer with the registry's `agent_wallet`.
- **Adapter limits:** CCD only, single-key accounts only, and the client must send an extra `senderPublicKey` field that standard x402 clients do not send.
- **Wording:** the proof hides name and birth date, but it names the owner's on-chain credential, so the same account can be recognised across services. Do not claim it is unlinkable.
- **Still to decide for the app:** whether the ZK check uses the hosted verifier (works now) or Verify & Access (reachable, untested).

## Handoff: hero-slip (Jony)

**Status: draft done, merged, not shippable yet.** Last commit `305edaf`. Simon hasn't graded it.

**What's there:** the v3 hero (a Swiss pay-in slip, signed by the AI agent, with an empty broker line) and its accepted twin.

**Files**
- `design/pitches/trusted-agents.png`: the hero, 3200 x 2000. Source: `design/pitches/src/trusted-agents.html`.
- `design/pitches/screens/01-deposit-received.png`: the twin. Source: `design/pitches/src/deposit-received.html`, which loads the hero file with `#accepted`.
- `design/pitches/hero-brief.md`: plan, references, what is real and what isn't, findings, and the 27-item grade.
- `design/pitches/trusted-agents-before.png`: the rejected v1 dashboard, for before and after.

**Grade (mine, on the PNG): 26 of 27, 96%. One hard fail is open.** C1 (everything real) is NO until the placeholders are replaced, so the rubric says it can't ship.

**Bob's values are ready, all from one run with one agent (#1741).** They go in `slip` at the top of the script in `trusted-agents.html`.

| Field | Now | Needed |
| --- | --- | --- |
| `agent` | "Murmeli", a placeholder | "Agent 1741", the name on #1741's updated card (open question 7) |
| `badge`, `revokedAt` | Real values for #1736 (12:08:48 UTC, shown as 13:08 in Zurich) | `JyP9XkoQHhjB7n1rU8zeW`, 13:03:42 UTC (14:03 in Zurich) |
| `currency`, `amount` | VCHF 250.00, a placeholder | CCD 1.00 |
| `agentSignature` | A payment hash | `8b5ef519…6805`, in full in the deposit-gates handoff |
| `brokerSignature`, `txHash` (twin only) | Hashes of two 0.01 CCD payments | `f12e983d…fe0a` and `fd81ab73…e5e6`, in full in the deposit-gates handoff |

Then run `design/render.sh` on both HTML files, look at both PNGs, and remove the DRAFT comments.

**Decisions**
- The signature is drawn by `sigPath`, from the bytes alone. I checked it on 24 made-up 64-byte signatures.
- The amount has one box per digit, like the old slips. The stub fits up to three digits before the decimal point.
- The twin's headline is "So did the broker." The spec gave none. Simon to confirm.
- The name "Second Signature" isn't on either frame.

**Watch out**
- Don't show the twin outside the team yet. It puts the official badge beside #1736, which is revoked, and its hash paid 0.01 CCD.
- The kill-switch version is parked in `hero-brief-killswitch-parked.md` and `src/trusted-agents-killswitch-wip.html`. The second one contains CipherHouse's badge string, so don't export it, and remove the string before the repo goes public.
- `critique/jony-hero-brief.md` and `simon-critique-r2.md` were only in the main checkout when I worked from them. They are now committed (`eb25cd1`).

## Handoff: swiss-slip-v3-gate (Simon)

**Current official grade: SHIP, 27/27, round 3 (Dec 4).** The notes below are the earlier official grade and Jony's C1-pass session, kept so nothing is dropped.

**Earlier status (kept):** FAIL on C1 only, 26/27 (96%). The official grade at that time is in `critique/simon-critique-r2.md`. An earlier draft (`critique/design-gate-dec4-v3-draft.md`, main checkout, uncommitted) said 24/27; Simon dropped its extra NOs on T2 and N3.

| Required before a re-gate | Status now |
| --- | --- |
| 1. Real values, one run, one agent, both frames | **Done** in later sessions (filled from the #1741 hero run). |
| 2. The name on the slip matches the card | The slip uses "Agent 1741". The hosted card was later renamed to "Agent 1741" and the footer disclosure was dropped; the on-chain pin was not updated. The product name (Same Hands) is separate and does not go on the slip. |
| 3. Loosen "didn't", then re-run `impeccable` and `deslop` | Done. Run both skills again after the real values go in (done in later sessions). |
| 4. One hand per signer | Done |

**Approved:** the composition, and the twin's headline "So did the broker." Rival re-check is still due Tue Dec 8.

## Handoff: slip-c1-pass (Jony)

**Status: done.** Later sessions filled the real run and Simon re-graded SHIP, 27/27. The session notes below are kept.

**Done this session**
- **Names:** the failed name is off every slip frame, the before image, and their file names and page titles. Old to new names are in `MATERIAL.md`.
- **False line:** "The payment was never sent." became "Owner revoked this agent at HH:MM CET. The broker checked and did not sign." The old line would be false even in a real run, because the agent does send its signed payment to the broker.
- **One swap:** all run values are in `design/pitches/src/run.json`, marked `DRAFT-PLACEHOLDER`.
- **One hand per signer:** the key sets the letters, and the payment's signature bytes set only slant and pressure.
- **Crops:** a 16:9 and a 1200 x 630 version, redrawn with the headline, the gap and the footer inside.
- **Headline:** the gaps around the apostrophe in "didn't" are now about 6 px.
- `impeccable` and `deslop` re-run on these PNGs. My own grade is 26/27, with C1 the only NO.

**Files** (in `design/pitches/` unless noted)
- `deposit-slip-hero.png`, `deposit-slip-hero-16x9.png`, `deposit-slip-hero-1200x630.png`: the hero at three sizes. Drafts, internal only.
- `screens/01-deposit-received.png`: the twin. Internal only, never exported.
- `screens/signature-test-sheet.png`: one key, three payments, for each signer.
- `hero-v1-rejected.png`: the before image, rendered from `design/hero-v0-reference.html`.
- `src/run.json`, `src/deposit-slip-hero.html`, `src/deposit-received.html`, `src/sig-path.js`.
- `design/build-from-run.sh`: checks `run.json`, then renders all four frames.
- `hero-brief.md`: the copy candidates and their evidence, the field-by-field source table, measurements, grade and the "Do not claim" list.

**To finish C1** (later done: values filled, README export on `main` via PR #31)
1. **Get the name right first.** Bob's hero run (`app/gate5-hero-run.json` on `worktree-deposit-gates`, agent #1741) has every other value, but its card at the time said "Second Signature demo agent". Simon has rejected that name, and it doesn't fit the receipt. The slip later used the display name "Agent 1741" and disclosed that it is not the Agent Card name. The hosted card was later renamed to "Agent 1741"; the on-chain pin was not updated. Until it is re-pinned, no public asset should show the card name or hash.
2. Fill `run.json` using the table in `hero-brief.md`, "How to fill from Bob's run". Set `status` to `REAL-RUN`. `brokerKeyHex` isn't in Bob's record: it is the public key of the `sponsor` account.
3. Run `design/build-from-run.sh design/pitches/src/run.json`, look at all four PNGs, run `impeccable` and `deslop`, then send them to Simon.

**Decisions**
- I added one field to the list I was given: `acceptedPaymentSigHex`. The agent signs a different payment on the twin.
- Placeholder keys, signatures and the hash are repeating patterns or zeros, so nobody can mistake them for real ones. The badge string and 13:08 CET are still #1736's.
- `render.sh` now lets Chrome read local files, because the page loads `run.json`. Opening the HTML by double-click shows an error instead of the slip.

**Watch out**
- **The amount.** Bob's run sent 1.00 CCD. The layout handles it (tested with made-up values), but the slip then says `CCD 1.00`, not `VCHF 250.00`.
- **The letters will change** with the real keys. The draft's M and G come from keys I chose.
- **README** later used `design/readme/hero.png` and `screen-01.png` (PR #31).
- **Outside this repo,** these still use the old file names. I didn't edit them: `/workspace/design-assets/pitches/README.md:20`, `/workspace/design-kb/anti-slop.md:131` and its copies in `/workspace/projects/{codegeist,twilio,pico}/inputs/anti-slop.md:131`, `/workspace/projects/concordium-trusted-agents/CLAUDE.md:44` and `:47`, and `/workspace/projects/pitch-videos/CLAUDE.md:61`.
- **`/workspace/design-assets/pitches/concordium`** links to the main checkout's `design/pitches/`. It shows the old files until this branch is merged there, and then the old paths stop working.
- `src/killswitch-wip.html`: CipherHouse's badge string was removed Dec 6 (now #1736's). Still don't export it.
## Handoff: same-hands-name (Bob, Dec 5)

**Status: done. Nothing left in this job.** Project status: the testnet loop and the local one-page app (`app/web/`, localhost only, not deployed) are on `main`, and the product is named Same Hands. The app's live revoke step and gates 6 and 7 are still to do.

PR #35 merged first: https://github.com/yuviji/trusted-agents/pull/35, merge `85bcea7ff91d50689219c2fe2a2abf8dbdb5f1b1`. Before that merge, all tests passed on its head `a038b9f`: app/web 14/14, app/spike `20-broker.test.mjs` 15/15, app/agent-card `serve.test.mjs` 7/7. This branch was fast-forwarded to `main` and got one name commit, `91d2ccf`: https://github.com/yuviji/trusted-agents/pull/36, merged at `1de34624d8c8af21d4442c2f8a583e8244e81c35` (handoff commit `25cc2ca`). No CI on the repo; the local tests are the only test evidence. After the commit: app/web 15/15 (new test `the page is titled Same Hands`), 15/15 and 7/7.

- **Changed:** `README.md` (title, intro, status line, repo table), `CLAUDE.md` (title, new "Product name" line), `STATE.md` (open question 6 answered, product-name standing decision, obsolete "leave the name until after the pitch" text removed), `app/web/public/index.html` (`<title>` and a visible `<h1>` header), `app/web/public/app.css` (header style: Plus Jakarta Sans 800, 44 px, red rule under it), `app/web/README.md` (title, test counts), `app/web/app.test.mjs` (title test).
- **Not changed, on purpose:** "Agent 1741" on the slip, everything under `design/`, #1741's card name and hash, `app/agent-card/published/*`, the approved timing sentence.
- **Not done:** the `worktree-one-page-app` branch (local and remote) wasn't deleted, because its worktree at `.claude/worktrees/one-page-app` is locked. Delete both once that session is finished.
- This worktree's uncommitted STATE.md had the one-page-app handoff appended twice; that text was the same as the STATE.md that PR #35 brought to `main`, so it was dropped. A backup is at `/tmp/same-hands-STATE-wip.md`.
- **Decisions:** "Trusted Agents" stays as the event and repo name only. The product name never renames agents or slip assets. The app header is small (44 px, Plus Jakarta Sans 800) and sits above the slip, aligned with the main column at 348 px.
- **Open:** none for this job. Product-wide open questions are below (1, 2, 3, 5, 7).
- **Next steps:** (1) Once the `one-page-app` session ends, delete the `worktree-one-page-app` branch (local and remote) and remove its worktree. Do the same for `worktree-same-hands-name`, which is fully merged. (2) Run the live revoke take in the app with the filming agent #1799 (Simon), then update the README status line. (3) Use "Same Hands" in the Devpost text and the video script when they are drafted (nothing goes public without Yuvraj's OK).

## Standing decisions

- The check works only where a broker or service runs it. It does not freeze the wallet or cap spending.
- README images come only from `design/approved/`, after a recorded PASS from Simon, with relative paths.
- Never show another team's badge. `JyP9XUPBKKFFfuT9d642p` is CipherHouse's. Ours are `JyP9XeEWhYjc92bBNKjMS` (#1735, active), `JyP9U26JEmrW2MmEkefbm` (#1799, the filming agent, active until Simon's take), `JyP9UAr9gyqvfMfUcNcKZ` (#1807, gate-0 throwaway, active, never filmed; same `JyP9U` start as #1799, so compare full badges), and the revoked `JyP9XfKzdaEXy9pwJCxzN` (#1736), `JyP9XgRUZbjToH4jT4L6h` (#1737), `JyP9XhWxVdEPdQJT8Y7C5` (#1738), `JyP9XicSRejKTXYJTJY8D` (#1739), `JyP9XkoQHhjB7n1rU8zeW` (#1741), `JyP9XnzN9kj2n2VRFEmPK` (#1743), `JyP9XrGowqDpGQCjxDtr9` (#1746), `JyP9XsNHsrik6XSVVLhuY` (#1747) and `JyP9XtTmotDfvegFx7Xu3` (#1748).
- Never say "FINMA-approved", "compliant" or "Swiss-regulated franc", and never imply a broker is a customer.
- **Product name: Same Hands** (Yuvraj, Dec 5, 2026; closes open question 6). Use it in the README, the app and submission copy. "Trusted Agents" is the event's name and the repo's name, not the product's. The product name doesn't rename agents or slip assets: the slip keeps "Agent 1741", and #1741's card name, hash and `app/agent-card/published/*` stay as they are.
- From the readme job, before the pivot: the one-liner was "Pull the badge, and every service stops taking your agent's money". That one-liner is dropped. The README leads with the deposit-check pitch and, in "What it does", the line: "The broker co-signs only if this agent is still Active and the payer is that agent's own registered wallet. Proven on testnet for one agent with one wallet."
- **Refusal timing:** the only figure allowed is the exact sentence in the timing-copy handoff, in the README and current copy, never on the slip frames or in their alt text. Never "instant".
- **Nothing goes public without Yuvraj's OK.** That covers the Devpost submission, any post on X, the demo video and making this repo public. Don't post, publish, upload or submit anything before then.

## Open questions

1. **Yuvraj: confirm the pivot.**
2. **Yuvraj: apply on Encode and create the project today.** It is still unclear whether missing Checkpoint 1 (Nov 22) blocks entry.
3. **Yuvraj: ask for VCHF** at Concordium office hours, 7:00 AM PT today, or approve someone asking. The wallet address to give is `4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`. Ask for VCHF only, not CCD.
4. **Answered (Dec 5): the gist's Git history does show a private email.** All 8 revisions of gist `2654ca3e…` are authored with Yuvraj's work address at the `x.ai` domain, and the gist link is on chain. Not deleted: that would break #1735's and #1799's badges. Yuvraj decides; see "Before making this repo public" and #52 (the re-host is blocked on his GitHub email setting).
5. Yuvraj: does the xAI agreement allow him to own this side project?
6. **Answered: the product name is Same Hands** (Yuvraj, Dec 5, 2026). It was Simon's top pick in `critique/naming.md`; he had rejected "Second Signature" (a live Monad product has that name), "Countersign" and "Trusted Agents".
7. Agent name and card pin. The slip uses "Agent 1741", which now matches the Agent Card at gist revision `22b4d3c0`; the footer disclosure has been dropped. #1741's **hosted** card now says **"Agent 1741"** and `active: false` (gist revision `22b4d3c0c6286c909b290e425726460ee3ccc533`; SHA-256 `016e90fb8ec768cc768955fa07cad850473a729acc94702eeb2531ef5585861e`). The **on-chain pin** still matches the old card, which says "Second Signature demo agent" and `active: true` (hash `a1fa8a40aa623a606f10c952be56a47cdeb46d9e96fc25c2a58b2846e17e39b0`). #1735's card says "Second Signature test agent". Jony's earlier hero used "Murmeli". #1741 is revoked, so its run can't be renamed after the fact. Until #1741 is re-pinned, no public asset should show the card name or hash (the slip's name is fine). Do not use the pinned card as proof of current status. Never write that the card shows Revoked; only that the registry shows Revoked.
8. **Answered: how long a refusal takes.** Say only the exact sentence in the timing-copy handoff. Every run is in `app/spike/RESULTS-retiming.md`, with the older broker's numbers for comparison. Don't quote the older ones.
9. **Answered: one wallet per agent, for our broker.** Our broker now refuses a wallet shared by two Active agents, and checks an agent-id memo in the signed payment (see the wallet-binding handoff and `app/spike/RESULTS-wallet-binding.md`). The registry and the contract still allow a shared wallet.
10. **Yuvraj (#49):** B′ and concept reel v4 both got CHANGES; v5 re-cut of the A scope is next (see the session-3 section). Still open: `vercel login` plus a lock store, the name, mainnet, the wallet restore for a filmed tap.

## Next steps

1. Yuvraj: answer open questions 1, 2, 3, 5 and 7. Gate 6 (VCHF / a test PLT) waits on Yuvraj; CCD stays the fallback. Do not contact Concordium or VNX.
2. Done: PR #30 is on `main`, and issue #18 was closed with merge SHA `1de4a7885dcbf752365804c8c66103e37eba942b` (Fri Dec 4, 5:46 AM PT). PR #32 (`worktree-retiming`) is on `main` at `55824e2`. PR #34 (`worktree-timing-copy`) is on `main` too.
3. Done: revoke-to-refusal is re-measured, see `app/spike/RESULTS-retiming.md`. Before any new video take, decide whether to do the speed-up in the wallet-binding handoff. If it lands, time it again and update the approved sentence everywhere it appears. Film with "Demo video notes" above.
4. PR #31 put the README visual set on `main` (Simon's round 3 grade, SHIP, 27/27). Jony's later hero fixes (`d2f1b99`: footer disclosure dropped, title rule and Badge spacing, signature clear of “Agent 1741”) are on `main` via PR #33. Simon passed them at `d2f1b99`: still 27/27 SHIP, no re-gate needed. Rival re-check is still due Tue Dec 8.
5. Gate 6 stays blocked on tokens. When it starts: token (PLT) support in `x402-https.mjs`, with the same memo inside the token transfer or our broker will refuse it, and a new agent with its own wallet that holds 0 CCD.
6. One-page app milestone 1 is on `main` (PR #35, `85bcea7`); the product name Same Hands is in via PR #36. Filming agent #1799 is ready (see the filming-agent-and-prep handoff). Next: Simon's live revoke take with #1799, then update the README's status line and the #1799 rows in `README.md` and `app/web/README.md`. Gates 6 and 7 still wait on Yuvraj and tokens.
7. Submit by the internal target in Project status, once Yuvraj has approved the Devpost text, the video and any X post, and has worked through "Before making this repo public".
8. Done (lead session 1): README teaser r3 is on `main` with its image tag and alt text.
9. **Done (lead session 3, Dec 6):** Simon's app-e2e fixes 1–5 and the refusal slips, lead critic PASS r2 27/27, on `main` via PR `lead/app-e2e`. Simon's re-gate pending.
10. **Scope v2:** proposal merged (`344e507`), concept reel passed the critic and went to Yuvraj, gate 0 done. The B′ build waits for Yuvraj's approval on #49. See "Lead: B′ concept reel and gate 0 (Dec 5 night)" near the top.

## Hero run fill (Jony, Dec 4, after gate 5 landed)

**Status: done on `worktree-jony` at `3bc017e`, landing in this merge. Simon re-gated: SHIP, 27/27, round 3.** The run was read with `git show 9cdac00:app/gate5-hero-run.json`.

Filled `design/pitches/src/run.json` (`REAL-RUN`) and ran `design/build-from-run.sh`. Values: badge `JyP9XkoQHhjB7n1rU8zeW` (#1741, never #1736), CCD 1.00, revoked `14:03 CET` from `finalizedSeen` 5:03:45.237 AM PT (PT+9h = CET; block times not used), accepted hash `fd81ab73…fe5e6`, refused hash null ("No transaction." on the hero), signatures and keys from the file (broker public key derived from the sponsor account and checked on chain; signing key not recorded). The name on the slip is `Agent 1741`. That now matches the Agent Card at gist revision `22b4d3c0`; the footer disclosure has been dropped. The on-chain pin still points at `f92f5375` (old name, `active: true`).

Claim check: "The broker checked and did not sign." is true of this run (status `Revoked`, `brokerSignatureHex` null, `brokerSignaturesMade` 0). No claim that the wallet can't move without the broker (it still holds CCD). One agent, one wallet.

The twin is the accepted half of the same run and is shown only after the hero, never alone. Crops keep the footer and "No transaction." inside the frame.

Official grade: SHIP, 27/27, round 3. The name on the slip now matches the Agent Card. See `design/pitches/hero-brief.md` and `design/readme/MANIFEST.md`.

## Round 3 should-fixes and README export (Jony, Dec 4)

**Status: done on `worktree-jony` at `3bc017e`, landing in this merge.** Simon's official grade is SHIP, 27/27 (comment on #8; write-up in `critique/simon-critique-r2.md` on the checkout where he wrote it). Jony did not comment on or close the issue.

Should-fixes landed: 16:9 footer last ink is 96.5 CSS px from the bottom edge; `1.00` keeps three leading amount boxes (two blank). `discloseDisplayName` is now `false` (the Agent Card was renamed to Agent 1741). The footer is “Concordium testnet. Demo broker.”

README export: `design/approved/` (full-res hero, twin, both crops), `design/readme/hero.png` (16:9), `screen-01.png` (twin, after the hero), `MANIFEST.md` (order, alt text, Simon pass Dec 4, 2026, round 3, 27/27, and the three conditions). `teaser.gif` (`6aa002a`, `9d3a2c7`, Refs #14, re-cut in r3 by lead session 1) is cut from the Same Hands reel and sits in the root README after `screen-01.png`. No rejected mocks. The hero frames themselves are already on `main` via PR #33.

## Card rename (Jony, Dec 4)

Bob renamed Agent Card #1741 to exactly `Agent 1741` at gist revision `22b4d3c0c6286c909b290e425726460ee3ccc533` (`active: false`, described as revoked). Verified. `discloseDisplayName` is false; the footer no longer says “Display name, not the Agent Card name.”

Caveat: the on-chain pin still points at gist revision `f92f5375` (old name, `active: true`). Never write that the card shows Revoked. Only “the registry shows Revoked” is allowed. The rename itself was a data-label change only.

## Hero spacing and signature fixes (Jony, Dec 4)

**Status: done on `worktree-jony` at `d2f1b99`.** After the card rename (`ac8a186`), Jony cleared the red title rule from the headline and gave the Badge the same label-to-field gap as “Currency and amount” (`9c89b39`), then kept the signature descender at least 12 CSS px above “Agent 1741” (`d2f1b99`). Copy, run data, and `discloseDisplayName=false` are unchanged. Simon passed these changed visuals at `d2f1b99`: still 27/27 SHIP, no re-gate needed. README copy must say “the registry shows Revoked,” never “the card shows Revoked.”

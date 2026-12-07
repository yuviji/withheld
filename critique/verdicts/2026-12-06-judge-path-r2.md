# Verdict: Same Hands / judge path (app/judge), round 2

- Date (America/Los_Angeles): Sun Dec 6, 2026, about 6:00 PM PT
- Grader: Claude critic (rubric in critique/). I loaded `critique/CRITIC.md` and `critique/anti-slop.md` in full in round 1; both are unchanged on this branch since then. Also used: `/workspace/design-kb/anti-slop.md` §6–7, `research/scope-v3.md` §4 and §11, Simon's scope audit, and the copy rules in `CLAUDE.md`.
- Sign-off: pending Simon
- Artifact and commit: `lead/judge` at `175d14b`. Round 2 is designer `fc57f9b` (page) plus builder `175d14b` (API), on top of r1 `7f55d06`.
- Checklist: 27/27 = 100%. No hard fail.
- Band: SHIP
- Verdict: **PASS**. The four follow-ups below are not blocking.
- Contest verdict: **PLACE** once a `*.vercel.app` URL is live (LOSE without one). WIN is still unlikely, for the reasons in Simon's audit: the strongest rival's hosted app and receipt count, and we have no cross-chain or external hook.

## How I observed it

- **Tests:**
  - `app/judge`: 28/28 pass (was 23; adds tests for the funds floor, block time, the lock-then-rate order and the consent data).
  - `app/cosigner`: 44 pass, 2 skipped, 0 fail.
  - `app/web`: 39/39 pass.
- **Secrets:** all 21 secret values from the secrets folder searched in HEAD and in `git log -S origin/main..HEAD`. 0 hits.
- **Live, real testnet** (`node ../judge/dev-server.mjs`, headless Chrome, pressing the page's own buttons):
  - At 1440: Agent 1849 refused (5.6 s), then Agent 1799 accepted (14.3 s), tx `02d43a86…65bd6d`.
  - At 390: Agent 1849 refused (5.2 s), then Agent 1799 accepted (13.0 s), tx `8415b675…6cdec4`.
  - By accident (an old server was still up) one more accepted run at 1440, tx `47a407c1…70d740`. Then two 390 presses got **429** and the page said "Too many runs from here. Wait a few minutes, then try again." That is the rate limit working, and its error state is designed.
  - No console errors on any live run.
- **On chain:**
  - `02d43a86…`: CCDScan shows Success, sender = Agent 1799's wallet, sponsor = shop `2zJA3Lpa…`, block slot **01:54:07.033 UTC**. The page printed "In a testnet block at 02:54:07 CET": an exact match, now the block's own time.
  - `8415b675…`: the wallet proxy shows finalized, sender cost `0`, sponsor fee 7.34484 CCD paid by the shop. CCDExplorer answered 200 with the transaction. **CCDScan's API answered "Could not find resource" about 12 s after the block and had it about 50 s later** (finding 1).
  - The recorded accepted run's new block time (`b4e7bb96…`, 23:42:07.033 UTC) matches CCDScan.
  - The consent txs `b5aa7236…` (23:22:47 UTC) and `98c2e692…` (23:23:03 UTC) exist: sent by the owner `462js…`, `UPDATE_SMART_CONTRACT_INSTANCE`, Success.
- **Consent row**, clicked at 1440 and 390 in live mode and again with `JUDGE_LIVE=0`:
  - It shows the recorded refused slip "Owner stopped lending '21 or older' to this shop.", with no badge.
  - Heading: "In the Agent Registry, the owner had withdrawn consent for this shop."
  - Withdrawn and Restored rows, each linked on CCDScan and CCDExplorer.
  - Check row: "Owner still lends '21 or older' to this shop: fails, The owner stopped lending it".
- **Recorded-only** (`JUDGE_LIVE=0`):
  - The notice reads "Live runs are paused: this copy of the page has no test keys. These are real testnet runs we recorded."
  - It opens on Agent 1799's accepted recorded run, with the fill on "Show Agent 1849's run".
  - Both "Show …" buttons and the consent row work at 1440 and 390.
- **Smallest rendered text:**

  | Width | Slip | Page |
  | --- | --- | --- |
  | 1440 | 15.3 px | 18 px |
  | 390 | 15 px | 18 px |

  No horizontal scroll and no slip overflow, in every state.
- **Approved frames:** the hero, 16×9, 1200×630 and `01-deposit-received`, re-rendered with `design/render.sh` into `/tmp/critic-judge/r2/px/`. The difference bounding box is `None` for each: 0 differing pixels.
- **Screenshots I looked at:** `/tmp/critic-judge/r2/live-1440-{owner2,owner,consent}.png`, plus crops of the 390 refused, accepted and consent full pages (`c-live-390-*.png`).

## Round 1 findings, re-checked

| r1 | Status | Evidence |
| --- | --- | --- |
| 1. Refusal said three times | **Fixed** | The slip keeps "Can't prove 21 or older. The shop didn't sign." The heading under it is now the cause: "Concordium's verifier rejected the proof: it doesn't show '21 or older'.", then "Without the shop's signature nothing was sent to testnet." The cause also appears once more as the reason on the failing check row; that row is the evidence list, so this is acceptable. |
| 2. Lines too long | **Fixed** | `max-width: 66ch` on the result, "how" and footer paragraphs. At 1440, "As sponsor it paid the network fee; Agent 1799 paid only the 1.00 CCD. In a testnet block" is about 85 characters, the widest line. The 28 px heading is capped at 24em and balanced. |
| 3. Shop account running dry | **Fixed** | `lib/funds.mjs`: floors of 60 CCD for the shop and 10 CCD for Agent 1799, read for `/api/state` and `/api/run` and kept for 30 s. Below a floor, `live:false` with a plain reason and a 503. Top-ups are on chain: shop +2045 (`0fb08798…`) to 2987.4 CCD, agent +304 (`4c7a32c7…`) to 598 CCD, about 460 accepted runs of headroom. DEPLOY.md now has a top-up step for the mornings of Dec 10 and 11. |
| 4. Consent mechanism invisible | **Fixed** | A quiet third row with the two consent txs (above). |
| 5. Server clock shown as finality time | **Fixed** | `finalizedAt` is the block's slot time, read from the wallet proxy's list of the agent's transactions (it must name the same block hash as `submissionStatus`); `null` hides the time. The label is "In a testnet block at …". Verified exact against CCDScan, above. |
| 6. CONTRACT says "from a testnet seed" | **Fixed** | Now "from proof material only … (no seed, no account key)". |
| 7. Fill stays on the finished action | **Fixed** | After an accepted Agent 1799 run, the fill moves to "Agent 1849 pays 1.00 CCD" (`r2/live-1440-owner.png`). |
| 8. Recorded notice reads like a log | **Fixed** (mostly) | The `ranFrom` jargon is gone from the label. The notice is one sentence plus the reason. The no-keys reason still says "this copy of the page has no test keys", which a judge only sees if the env vars are missing. |
| 9a. A busy press counts against the rate limit | **Fixed**, with a trade-off (follow-up 2) | The lock is taken first, then the rate limit, and the lock is released on 429 or a store error. Unit tested. |
| 9b. `watchBusy` only at load | **Fixed** | `schedulePoll`: every 8 s while busy, 30 s otherwise, never during the visitor's own run or while the tab is hidden. |
| 9c. Undocumented CCDScan order | **Fixed** | Comment at `holder.mjs:16-19`, which also states that a flip fails closed. |
| 10. Footer said twice on the phone | **Fixed** | The page footer is now "We set the fictional owners' attributes ourselves. No document was checked." |

## The builder's flagged risks

- **Lock first, then rate limit (`handlers.mjs:93-111`).** It's correct: no path leaks the lock, and busy presses no longer cost a try. The trade-off is that a rate-limited client still takes the global lock for one store round trip per press. A script hammering `/api/run` after hitting 429 could keep the lock held often enough that real judges see 409 "busy" off and on. Before this change, a 429 never touched the lock. The likelihood is low and nothing is spent, so this is not blocking. See follow-up 2 for the cheap fix.
- **Live stays on when a balance can't be read (`funds.mjs:30-38`).** Acceptable. This only affects whether the page offers live runs, never whether the shop signs. A run then depends on the same wallet proxy and reports its own failure in a designed state ("Nothing was paid. / No transaction from this run reached testnet."), and the unreadable answer isn't cached. Switching off on an unreadable balance would instead let a wallet-proxy blip hide the live demo.
- **The 8 s wait for the block time (`block-time.mjs`).** Measured, it cost nothing noticeable: accepted runs took 13.0–14.3 s from the click, against 14.0–14.1 s in r1, and every run got its block time. In the worst case it adds up to 8 s while the page says "Sent. Waiting for testnet to finalize it." and the lock is held. That is honest (the time isn't known yet) and bounded. Not blocking.

## Checklist (anti-slop §6), on the round 2 renders

| Item | Y/N | Reason |
| --- | --- | --- |
| S1 ◆ | YES | The slip headline plus two named buttons read in 3 s at both widths |
| S2 ◆ | YES | The slip headline is 84 px against a 28 px page h1 at 1440 |
| S3 ◆ | YES | The slip and the shop's line are the moment |
| C1 ◆ | YES | Hashes, sponsor, fees and block time are all read from chain. The block time now matches CCDScan exactly |
| C2 ◆ | YES | No meter or KPI strip |
| C3 ◆ | YES | Agent 1799, Agent 1849, Demo wine shop, fictional owners, all labelled |
| C4 | YES | Every hash on screen is evidence, including the two consent txs |
| T1 | YES | About 5 sizes |
| T2 | YES | Jakarta display, Inter UI, Geist Mono data |
| T3 | YES | Smallest is 15 px. No tracked caps |
| T4 | YES | 66ch measure. Longest line at 1440 is about 85 characters, and that's the widest case |
| K1 | YES | The slip's own palette |
| K2 | YES | Blue only for ink, black for the one next action, red for rules and "fails" |
| K3 | YES | No glow or gradient |
| L1 ◆ | YES | No card grid |
| L2 | YES | The fill always sits on the next thing to press |
| L3 | YES | No pills or chips. The consent row is text weight |
| L4 | YES | Square corners, hairlines |
| M1 | YES | 0.98 press scale. 600 ms ink write-on, skipped under reduced motion |
| M2 | YES (N/A) | No teaser |
| M3 | YES | One signature motion |
| W1 | YES | "The shop needs one fact. Not your name." |
| W2 | YES | Plain active verbs, no emoji |
| W3 | YES | Each beat now says its sentence once. The cause headings read like a person explaining ("Every check passed, so the shop's key co-signed.") |
| N1 | YES | A web page is the native surface for a judge's link |
| N2 | YES | Buttons are 52 px; the links and the consent row have 44 px hit areas. Busy, 429, error, stopped and recorded states are designed |
| N3 | YES | impeccable and deslop passes are logged for round 2 in `DESIGN-NOTES.md`, and the r1 copy defects are gone |

Score 27/27 · hard-fails: none · NOs: none.

## Follow-ups (not blocking; ordered by value)

1. **CCDScan lags fresh transactions** (`judge.js` `links()`; CONTRACT/README already note it for the block time). A judge who clicks "CCDScan" right after an accepted run can land on "not found" for about 30–50 s. I saw this: CCDScan had no record of `8415b675…` 12 s after its block, while CCDExplorer already showed it. **Fix:** put CCDExplorer first in the links row, and for a live run less than a minute old, add one short line: "CCDScan can take a minute to list a new transaction."
2. **A rate-limited client can still take the lock** (`handlers.mjs:93-111`). **Fix:** before `acquire()`, a read-only check of the counters (`GET` both keys, no `INCR`). Answer 429 right away if the visitor is already over the limit, and keep the counting `INCR` after acquiring, as now.
3. **The consent row reads like a command** (`index.html` `.also`). "Owner stopped lending '21 or older' to this shop", underlined, could read as an action a judge is about to take. The "Recorded run" line under it helps. **Fix:** "See the run after the owner stopped lending '21 or older'", or put "Recorded:" first.
4. **The no-keys reason** (`handlers.mjs:12`). "this copy of the page has no test keys" only shows if the deploy is misconfigured. Optional: "live runs aren't set up on this server".

## What would raise the odds

1. Deploy (DEPLOY.md is ready; it needs Yuvraj's Vercel env vars). Press both buttons on the deployed URL and check that `/dev/fixture-server.mjs` answers 404.
2. Simon's audit change 3: the positioning line in the lede and the README.
3. Simon's change 6, only if time allows: a read-only mainnet registry check as the external hook.
4. Have the README answer "where is the AI?" in one line: the agent on this path is a scripted x402 client.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

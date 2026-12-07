# Verdict: Withheld / owner home, flat (PR #68, r2)

- Date (America/Los_Angeles): 2026-12-07
- Grader: Claude critic (rubric in critique/; `CRITIC.md` and `anti-slop.md` re-read, unchanged since r1)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/owner-flat`, `9d7d0c3` on `867a28a`. Shots `design/system/shots-live/owner-flat/` (9 files, Agent 1941 run). Local `node --test` in `app/judge`: 97/97 pass.
- Checklist: 27/27 = 100% (no hard fail)
- Band: SHIP
- **VERDICT: PASS.** Merge condition: `9d7d0c3` is not on origin yet (the PR head on GitHub is still `867a28a`, so CI has only run on r1). Push it and get a green `ci-ok` on `9d7d0c3` before merging.
- Contest verdict: PLACE (unchanged; this PR removes a slop tell and adds no new depth)

## How I observed

- Read the `9d7d0c3` diff (`base.css`, `pages.css`, `owner.html`, `owner.mjs`, `DESIGN-NOTES.md`).
- Opened all nine new PNGs. MD5s are all different, and none matches r1. I cropped and zoomed the arrow link at 1440, the lend card, limits and activity at 390, and the three 375×667 frames.
- Started `dev-server.mjs` with `JUDGE_LIVE=0` on port 4477 (reads only; no run, no write pressed). I measured in headless Chrome at 1440, 390 and 375. The owner forms were unhidden in the DOM because there is no session. The server is stopped.

## r1 findings, one by one

| # | r1 finding | r2 code | Observed | Status |
|---|---|---|---|---|
| 1 | Arrow had its own split underline | `.next-link { text-decoration: none }`, `.next-link .label` underlined (`pages.css:220-222`); words wrapped in `<span class="label">` in `owner.html:86` and `owner.mjs:215`; the arrow span has no class | Zoomed at 1440 (home): one underline under "Create another agent", the arrow sits clear with no line. Same in the revoked lend card at 390 and 375 | **Fixed** |
| 2 | Send 41×44 at 390 | `.text-btn` gets `display: inline-flex; min-width: var(--hit-min); justify-content: flex-end` (`base.css:79`) | Measured at 1440, 390 and 375: Send **44×44**, Save limit 77×44, Revoke 142×44, Create link 194×44. The label stays flush right, so the underline sits where it did. Other text buttons are unaffected: shop "Choose" 62×44 and still aligned in the catalog at 390; agent console has no sideways scroll | **Fixed** |
| 3 | 375 shots showed nothing; two identical | Re-shot, scrolled to the change | home-375: lend card; paid-375: activity with "Paid 18 CCD" and spaced Receipt / CCDExplorer; revoked-375: revoked lend card with the text link. All nine MD5s distinct | **Fixed** |
| 4 | Unit touched the focus ring | `.amount-input { padding: 0 4px; margin-right: -4px }` (`base.css:258`) | Keyboard focus at 1440, 390 and 375: input starts 4 px inside the wrapper, "CCD" ends 4 px inside the ring, and the unit's right edge equals the row's right edge (1320/1320, 370/370, 355/355). The ring is a 2 px white plus 2 px ink outline. Crops show clear air around "25" and "CCD" | **Fixed** |
| 5 | No impeccable or deslop record; "5:1" | DESIGN-NOTES "Owner home, flat" now has an impeccable table (detector output with calls) and a deslop line; the contrast reads 4.8:1 | Read | **Fixed** |
| 6 | Stop-lending label wrapped on phones | `.lend .btn` at ≤ 700 px: 16 px, 8 px padding, `text-wrap: balance`; 15 px under 381 px. Copy unchanged | One line at 390 (`home-390` crop) and 375 (`home-375`) | **Fixed** (see finding 2 below) |
| 7 | Receipt and CCDExplorer 4 px apart at 1440 | `.act-row .tx` inline-flex with a 12 px column gap at every width (`base.css:191`) | `paid-1440` and `revoked-1440`: clearly spaced | **Fixed** |

## Checklist (anti-slop section 6, on the nine r2 PNGs and my renders)

| Item | Grade | Reason |
|---|---|---|
| S1 ◆ | YES | Agent 1941, its hand, status, one filled "Tell Agent 1941 what to buy". |
| S2 ◆ | YES | "21 or older." / "Nothing it signs will be co-signed." at 44 px (30 on phones) in the one raised card. |
| S3 ◆ | YES | Owner page of real state, not a dashboard. |
| C1 ◆ | YES | Real testnet run (Agent 1941, txs `379a0060…`, `0d6c5286…`). Wallet 60.00 → 42.00 after the 18 CCD payment; consistent across shots. |
| C2 ◆ | YES | No meters, KPI strips or triads. |
| C3 | YES | Agent 1941, key-drawn hand, "Demo wine shop", fictional owner said on screen. |
| C4 | YES | Hashes and times sit on their rows. |
| T1 | YES | Owner home: 44 / 30 / 22 / 17 / 14 (phones swap 44 for 30); the lend button's 16 px is noted in finding 2. |
| T2 | YES | Inter UI, Source Serif 4 reading, Geist Mono data and written-in amounts. |
| T3 | YES | No tracked caps except the official badge art; 14 px floor. |
| T4 | YES | Lend-card reading text at about 60–70 characters per line. |
| K1 | YES | Counter, Paper, Ink, Withheld, Signed blue, Refused red. |
| K2 | YES | One ink fill for the primary; red only for Revoke and Revoked. |
| K3 | YES | One soft float shadow, no glow. |
| L1 ◆ | YES | One raised card, then hairline rows. |
| L2 | YES | One filled primary; everything else is a text button or text link. |
| L3 | YES | No pills, chips or live dots. |
| L4 | YES | The one-radius-one-fill boxes are gone. |
| M1 | YES | Hover only darkens an underline; no entrance motion. |
| M2 | YES (N/A) | Not a teaser. |
| M3 | YES (N/A) | No new motion. |
| W1 | YES | Product nouns; mandated copy kept exactly. |
| W2 | YES | Plain verbs, no emoji. |
| W3 | YES | One voice. |
| N1 | YES | Plain web forms and links. |
| N2 | YES | Every owner control is ≥ 44×44 at 390 and 375; focus visible on inputs (ring plus 2 px underline) and text buttons; states specified. |
| N3 | YES | impeccable and deslop recorded for this round, each finding fixed or justified. |

**Score 27/27 · hard-fails: none · NOs: none.**

## Findings (none block the PASS)

1. **Merge gate: push `9d7d0c3`.** `gh pr view 68` shows head `867a28a`; the green `ci-ok` is for r1. Fix: `git push` the branch, wait for `ci-ok` on `9d7d0c3`, then merge (`gh pr merge --merge`, as CLAUDE.md says).
2. (Low) **The lend button's 16 px and 15 px are off the type scale** (tokens are 17 and 14; `pages.css:190`, `:239`). It is a sensible trade that keeps the mandated copy on one line, and the type stays well above the 14 px floor. If you want the tokens to stay closed, add a `--text-control-phone: 16px` token, or accept a balanced two-line wrap at 17 px under 381 px. No action needed for this PR.
3. (Note, carried as "weakest" in DESIGN-NOTES) Hairlines (`--rule` on Counter, about 1.15:1) are now the only group structure and look faint on low-contrast screens. No change asked.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

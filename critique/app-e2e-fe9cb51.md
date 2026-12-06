# Same Hands app @ fe9cb51: Simon's final verdict (signed off)

**FINAL: FAIL, 17/27 (63%). Hard-fails S1, S2, S3, C1. Judging call for the app as shipped: LOSE. With fixes 1-5 and a clean #1799 take: PLACE.** The best single state (`s07` hero refusal) is 22/27 (81%, REVISE), and the slip itself is already gated 27/27 SHIP. The app around it is what fails.

Simon's review of the Claude Code job below (Dec 5, ~4:50 PM PT). I viewed s10, s13, s21, s23-768, s04, s07 (desktop and mobile), live1735-02 (desktop and mobile), live1735-05 and live1741-revoked-02 myself, and re-derived the numbers (mobile body text 4.4 px, offline stale "Active", swallowed send/revoke errors, false "passes") from my own runs. I agree with the score and the band. Two corrections to the Claude Code text below, both fixture mistakes of mine, not app bugs:

1. **Retracted: "the table row names a different wallet than the rail" (C1 evidence from s10; also defect 10, second half).** In my stand-in the wrong-wallet fixture put the registered wallet in the broker's `payer.is` field; the real broker puts the actual payer there (`deposit-checks.mjs`: `is: payment.payer, mustBe: wallet`). C1 still fails, on the live false "passes" at the terms step (`live1741-revoked-02`). The overflow of the registered-wallet address across the tear line (defect 10, first half) is real.
2. **Retracted: "in s07 the refusal is stamped before the revoke finalized" (defect 6, last sentence).** The stand-in's `finalizedSeenAt` is a made-up +10 s. The two-clocks defect (slip CET vs page local, no zone) is real. Check refusal-after-revoke ordering in the live #1799 take.

Everything else stands as written. Do not use any `s*` screenshot in the README, video or Devpost (stand-in fixtures). Live files (`live1735-*`, `live1741-revoked-*`) are real testnet reads.

Note on `main`: it has moved since fe9cb51 (now past #39/#42). Only `slip.mjs`, its test, README and runs.jsonl changed in `app/web`, so this grade holds for current main. Re-gate after fixes.

---

# Verdict: Same Hands one-page app @ fe9cb51 (Simon, app-e2e)

Graded Dec 5 2026, about 4:30 PM PT. I graded the rendered app (PNG plus page text), not the code, with the 27-item checklist in `/workspace/design-kb/anti-slop.md` section 6 and the rubric in section 7.

**Score 17/27 (63%) · hard-fails: S1, S2, S3, C1 · band: FAIL · NOs: S1, S2, S3, C1, T3, K2, L2, W3, N2, N3**
**Biggest fix:** make the slip the first screen, and stop the check table from saying "passes" for checks that never ran.

For reference, the best state on its own (`s07-revoked-agent-refused-hero-slip-desktop.png`, desktop) scores **22/27 (81%), REVISE**. The slip moment is strong. The app around it is what fails: the first screen, the refusals other than a revoke, the error handling and the copy.

## Scope and honesty

- **Live** (real testnet, nothing spent): files starting `live1735-` and `live1741-revoked-`. **Stand-in** (the real `createApp` and slip files with fake testnet calls, filled with the public #1741 hero-run values): `s01`–`s25`. Stand-ins prove the UI, not the chain. Source: `FLOW-NOTES.md`.
- Two stand-in details are fixtures, not app output. I don't count them against the app, and they must never reach a public asset: the memo `agent 1741 deposit 3fa9c2…e1` (#1741's hero run came before memos existed), and the 04:00 PM Dec 5 times next to #1741's Dec 4 hashes. **Do not use any `s*` screenshot in the README, video or Devpost.**
- **What changed on `main` since fe9cb51:** in `app/web`, only `slip.mjs` (the slip is now drawn for any 21-character badge), its test, `README.md` and `runs.jsonl`. No UI change, so this grade holds for current `main`. One fact has changed: filming agent **#1799** now exists (PR #39), so the revoke is demonstrable with `AGENT_ID=1799 WALLET_ROLE=hero-wallet-5`. The default boot (#1735) is still what I graded.
- **Motion:** `s03-accepted-slip-early-desktop.png` and `s04-accepted-slip-settled-desktop.png` are byte-identical (md5 `674dd32d…`), so there is no slip animation to grade. M1–M3 are N/A and count as YES. A1–A3 are N/A per the brief; they are not in the 27.

## Score table

| # | Item | Result | Evidence (file) |
|---|---|---|---|
| S1 ◆ | Stranger gets what and what next in 3 s | **NO** | `live1735-02-first-load-loaded-desktop-1440.png`: "Same Hands / A deposit check on Concordium testnet" plus "The slip appears after the first deposit…" refers to an object not on screen. Nothing says an AI agent pays a broker and the broker checks the registry before signing. |
| S2 ◆ | One hero, about 3× anything else | **NO** | Same file: the largest text is "Same Hands" (~40 px rendered), only ~1.6× "Active" and the slip line (~25 px). The 119 px headline exists only in `s04`/`s07`, two clicks in. |
| S3 ◆ | Shows the consequential moment, not a panel | **NO** | First load, signed-not-sent (`live1735-05-signed-not-sent.png`), the refusal at terms (`live1741-revoked-02-…-1440.png`) and every refusal other than a revoke (`s10`–`s13`) show a control panel and a check table. Only `s04`/`s07` show the moment. |
| C1 ◆ | Every value real and consistent | **NO** | `live1741-revoked-02-refused-at-terms-desktop-1440.png` (live data): "Paid from the agent's registered wallet · no payment attached yet · **passes**", and the same for "Wallet belongs to this agent only" and "Signed memo…". These are three false greens on the pitch's own rules. Also `s10-wallet-not-the-agents-refused-desktop.png`: the rail says the paying wallet is `3tRyo…` while the table row "Paid from the agent's registered wallet" shows `4hijZ…`, so one row names two wallets. |
| C2 ◆ | No fake proof, KPI strip, meters | YES | `s04`: a pass/fail table with values. No meters, no number triads. |
| C3 | Specific agents and companies | YES | `s04`: "Agent 1741", its badge string, a signature drawn from its key. "Demo broker" is the approved honest label. No robot icon and no avatars. |
| C4 | Precision only as evidence | YES | `s04`/`live1735-05`: tx hash, signature hex, "Read from is_active at 03:56:36 PM" are all evidence of live reads. |
| T1 | ≤5 sizes, hierarchy by size and weight | YES | The metrics in `standin-flow-notes.txt` (h1 44, label/value 28, body/mono/button 18) plus the slip's 132: four sizes, hairlines, no boxes. |
| T2 | Chosen faces with roles | YES | `s07`: Plus Jakarta Sans display, Inter UI, Geist Mono data. |
| T3 | No caps eyebrows, nothing below platform minimum | **NO** | `live1735-02-first-load-loaded-mobile-390.png`, `s07-…-mobile.png`: the page is zoomed to 0.244, so body text is 4.4 px, buttons 42×13 px and h1 11.8 px. At 768 px (`s23-accepted-slip-768.png`) body text is 8.6 px. |
| T4 | Reading measure and leading | YES (N/A) | No reading text, only UI notes (the rail runs ~25 characters per line at ~1.36 line height; acceptable for notes). |
| K1 | 4–6 named colours from the idea | YES | `s07`: slip pink, form red, print black, signature blue, box white. These come from the pay-in slip, not the sponsor kit. |
| K2 | One accent for the primary action; status colours only for status | **NO** | `live1735-02`: Sign, Send, Read again and Revoke share one style (white, red border). The irreversible Revoke looks like Read again. Form red means both "rule" and "button". |
| K3 | No glow, orbs, blobs | YES | All screens are flat. |
| L1 ◆ | No 3-column dashboard or card grid | YES | `live1735-02`: the stub, agent and broker columns mirror the slip's own grammar. No cards or containers. A borderline pass: it reads as a panel only because the slip is missing (see S3). |
| L2 | One primary action, strongest on screen | **NO** | `live1735-02`: "Sign a deposit" (149×44) has the same weight as "Read again". In `s04` the next action sits ~1,250 px down, below the 900 px fold. |
| L3 | No pills, chips, live dots, nav | YES | None anywhere. |
| L4 | No frosted rectangles, one-radius-one-shadow | YES | Square corners, no shadows. The only rounded tile is the official badge (`s04`). |
| M1 | Motion answers action | YES (N/A) | No motion (`s03` = `s04`, byte-identical). |
| M2 | Teaser 0–3 s shows the hero | YES (N/A) | Not a teaser. |
| M3 | One signature motion | YES (N/A) | No motion to grade. |
| W1 | Headline in the product's own nouns | YES | `s07`: "The AI signed. / The broker didn't." First load: "A deposit check…", with no hype words. |
| W2 | No emoji or sparkle; labels are active verbs | YES | Buttons read "Sign a deposit", "Send it to our broker", "Revoke this agent". |
| W3 | Copy sounds like the product | **NO** | `live1735-02`: "Agent 1735 is the project's standing Active agent, so this app never revokes it…" and "check-badge: badge_valid true. Status comes from is_active, because check-badge answers 200 for a revoked agent too." `s11`: "Failed: walletAgents." `s10`: "No slip for this answer: … the revoke slip does not apply." These are developer notes on the main surface. |
| N1 | Native surface, not a web dashboard | YES | `s07`: the page borrows the slip itself (stub, tear line, signature lines). No SaaS chrome. |
| N2 | Hit targets, focus, all states designed | **NO** | Errors vanish: `s24-send-error-swallowed-desktop.png` (broker 500, nothing shown, the signed deposit is gone), `s21-revoke-error-desktop.png` (revoke rejected, nothing shown, still Active), `s20-expired-while-tab-open-desktop.png` (Send live, click does nothing). `live1735-08-offline-refresh.png` keeps a stale "Active". Focus drops to BODY after Sign. Mobile targets are 13 px. |
| N3 | impeccable plus deslop run on the render | **NO** | No record for the app page. Only the slip was gated (round 3). |

**17 YES / 10 NO = 63%. FAIL** (below 79%, and four ◆ items).

## Defects beyond the checklist, ranked by cost to winning odds

Judges can't open the app: it runs on localhost, the repo is private, and the broker needs keys. **Every defect costs what it costs on camera and in the README, nothing more.** I ranked on that basis.

1. **The differentiator is a table row; the commodity gets the hero.** Per `simon-critique-r2.md` the kill switch is not unique (5+ public entries). Our open angle is that the wallet is still the client's before every payment. In the app, wrong wallet (`s10`), shared wallet (`s11`) and bad memo (`s12`) render as one "fails" cell under "No slip for this answer". Only the revoke gets the slip (`s07`). This hits usefulness and depth.
2. **False green on live data (C1).** The terms-step refusal lists three wallet and memo checks as "passes" when none ran (`live1741-revoked-02`). A Concordium engineer pausing the video would catch it. This hits "It works".
3. **The hero is hidden (S1–S3).** First load is a form (`live1735-02`). The slip appears only after Sign then Send. The hero slip appears only after **sign → revoke → send** in that order, and nothing on the page says so (`s08`/`s09` versus `s07`). A revoked agent can still press Sign and just gets "no payment terms" with no slip (`live1741-revoked-02`).
4. **Depth of integration is invisible on screen.** No page or slip text says x402, sponsored fee, Agent Registry (beyond "Registry"), ERC-8004 or Verified by Concordium. I grepped all 62 `.txt` files and found 0 hits. The official badge appears only inside the accepted slip's stub (`s04`), never in the rail for an Active agent (`live1735-02` shows a Base58 string). The app does the deep work (is_active, get_agent_wallet, token_address, agent_by_token_address, card pin, owner, memo, sponsored co-sign) and labels none of it in the sponsor's terms.
5. **Silent failures in a live take (N2).** If the broker 500s or the revoke fails while filming, the screen shows nothing (`s24`, `s21`). The expired held deposit leaves Send live (`s20`). A failed refresh leaves "Active" on screen (`live1735-08`). These are risks to the take itself.
6. **Two clocks on one screen.** The slip says "Owner revoked this agent at 14:03 CET". The page says "Seen finalized at 04:00:12 PM" with no zone (`s07`). The README and video use PT. In `s07` the refusal ("Answered at 04:00:04 PM") is also stamped *before* the revoke finalized (04:00:12 PM). That may be a stand-in artifact; check it in the take (below).
7. **Developer notes and field names on the main surface (W3).** The #1735 policy note, the check-badge bug explanation, `is_active`, `Failed: walletAgents`, "Unavailable: is_active, get_agent_wallet, token_address, agent_by_token_address, check-badge." (`s13`).
8. **Click and result are far apart on film.** With a slip showing, the controls start ~1,000 px down. The Send result lands in the table while the slip updates above the fold (`s04` at 1440×900). The camera has to scroll between cause and effect.
9. **The destructive action is undifferentiated.** Revoke is styled like Read again (K2), and the money shot runs through a native `confirm()` dialog ("Revoke agent 1741 on testnet? This cannot be undone.", `standin-flow-notes.txt`).
10. **The wrong-wallet layout breaks.** The rail sentence "Not this agent's registered wallet (4hijZ…)" overflows across the dotted tear line into the main column (`s10`, y≈1017), and the table row names a different wallet than the rail (see C1).
11. **Accessibility.** Focus drops to BODY after Sign and is not restored. The outcome, held-deposit and revoke results aren't live regions, so only `#busy` is announced. The slip iframe has tabindex 0 (`standin-flow-notes.txt`).
12. **Mobile and tablet are a zoomed 1600 px sheet** (4.4 px body at 390, 8.6 px at 768, 11.5 px at 1024). This costs little for winning, because nobody can open the app on a phone, but it is a checklist NO.
13. **Favicon 404** in the first-load console (`live1735-flow-notes.txt`). Trivial.

### Copy-rule audit

| Rule | On screen | Verdict |
|---|---|---|
| Co-signs only if Active **and** payer is the registered wallet | "co-signs only if every check passes", plus rows "Registry status" and "Paid from the agent's registered wallet" (`s04`) | Correct, but broken by the false "passes" (`live1741-revoked-02`) and the two-wallet row (`s10`) |
| Wallet belongs to exactly one **Active** agent | Row "Wallet belongs to this agent only"; the shared case shows "1741, 1742 fails" (`s11`) | Overstated. The rule ignores revoked agents. Say "No other Active agent uses this wallet". |
| Memo `agent <id> deposit <32hex>` | "The memo names the agent and a one-time reference", value `agent 1741 deposit 3fa9c2…e1` (`s04`, stand-in fixture) | Format correct. `s12` fails with "Failed: memo." and gives no reason. |
| ~10 s, approved wording only, never "instant" | No timing anywhere; "instant", "seconds", "10 s" and "median" are absent (`standin-flow-notes.txt` line 31) | Compliant. Do **not** add a live elapsed-time counter; it would be a new figure that the rule forbids without Yuvraj's OK. The timing stays in the video, in the approved sentence. |
| Badge never on a refused or revoked agent | Empty dotted circle in `s07`; badge only in `s04` | Compliant |

## Judging call: **LOSE as shipped at fe9cb51 · PLACE after fixes 1–5 and a clean #1799 take**

| Criterion (event-brief §2) | What the app shows today |
|---|---|
| Depth of integration | Real and deep (six live checks, registry revoke, sponsored co-sign, x402 payment), but unnamed on screen (defect 4). VerifiedCounterparty and Scam Shield (six checks, x402, sponsored fees) *say* theirs. |
| Credible path to production | Nothing on screen. "Runs on this machine only" and the #1735 note read as a prototype. The path lives in the README. |
| It works | The app's strongest contribution: a live testnet loop with real hashes and CCDScan links. It is undercut by the false green, silent errors, and a live revoke that has never been run through the app (the #1799 take is still pending). |
| Usefulness | The broker story is implicit ("the broker's client"). The wallet rule, which is our angle, is hidden (defect 1). |

The 2025 precedents (§5: Proctora, VeriLoan, BlockBet) won on a narrow, regulated problem told plainly, and VeriLoan placed as a "Proof of Concept". Polish was not the bar; a clear problem and a flow that works was. Our narrow problem (a Swiss broker taking an AI agent's deposit) and our wallet-binding check fit that pattern. The app currently shows the generic half (revoke, then refuse), which is the most crowded pattern in issue #15's list of 5+ badge-gating rivals. This call is inference: no rival UI has been viewed, only their READMEs.

**What the app contributes versus the video.** The app is the only honest source of on-camera proof: a real signature, a real co-sign or refusal at full speed, real hashes and the slip drawn from live values. That covers "It works" and part of "Depth". The video has to carry everything else: the first 3 seconds (open on the slip, not the form), the approved timing sentence in Yuvraj's voice, x402 and sponsored fees named, the Swiss broker problem, the CCDScan memo capture and the path to production. The app cannot win on its own, because judges will never run it. It can lose the entry if a false green or a silent failure is on camera.

## Top 5 fixes

1. **Jony (design): the slip is the first screen.** Design a pre-deposit slip state (agent name and badge string, both signature lines empty, one plain line saying what happens next), then fill it in place as the run proceeds. Keep Sign, Send and Revoke in the same viewport as the slip at 1440×900 so cause and result share one frame. Simon gates the new state before it is filmed.
2. **Bob (build): no verdict for a check that didn't run.** At the terms step, and for any check after an earlier failure, show "not checked: no payment yet" with no "passes". Add a test with the live #1741 terms refusal as the fixture.
3. **Bob (build): surface every failure.** Show Send and Revoke errors instead of clearing them in `refresh()`. Disable Send when the held deposit expires. Mark status as stale on a failed read ("Last read 03:56:37 PM. The latest read failed."). Restore focus to the next action and make the outcome a live region.
4. **Jony (design): give the wallet refusals a moment.** Wrong wallet, shared wallet and bad memo get the slip with the broker line empty and a plain reason line ("Paid from a wallet that isn't Agent 1799's." / "Another Active agent uses this wallet."). Replace "Failed: payer/walletAgents/memo" and "No slip for this answer…" with the same reasons. This needs a new approved frame and Simon's gate. It is the pitch's angle; revoke alone is the crowded one.
5. **Bob (build): strip the developer voice and name the Concordium parts.** Move the #1735 note and the check-badge explanation to the README. Replace field names (`is_active`, check-badge) with plain words. Put one clock on slip and page (CET, labelled, to match the slip). In the rail, show the official Verified by Concordium badge for an Active agent only. On an accepted deposit, say "x402 payment. Fee paid by our broker; the agent paid 0 CCD." (taken from the tx, as the README already records). Boot the filming config (#1799) for the take. Use only facts already proven in the README.

## Check during the #1799 take (not graded)

- Run from current `main` (≥ `48babf7`), not fe9cb51. At fe9cb51 the slip rejects #1799's `JyP9U…` badge and would draw nothing.
- Order: **sign → revoke → send.** Revoking first gives a terms-step refusal and no hero slip.
- Confirm that the refusal's "Answered at" is later than the revoke's "Seen finalized at" (in `s07` the stand-in shows the reverse).
- Confirm the slip's CET time and the page's time are the same instant.
- Don't film the check table until fix 2 lands, or crop it out.

## Evidence list

All in `/workspace/projects/trusted-agents-review/e2e-fe9cb51/` unless a path is given.

- Viewed as images: `live1735-02-first-load-loaded-desktop-1440.png`, `live1735-02-first-load-loaded-mobile-390.png`, `live1735-05-signed-not-sent.png`, `live1741-revoked-02-refused-at-terms-desktop-1440.png`, `s04-accepted-slip-settled-desktop.png`, `s07-revoked-agent-refused-hero-slip-desktop.png`, `s07-revoked-agent-refused-hero-slip-mobile.png`, `s10-wallet-not-the-agents-refused-desktop.png`, `s13-indexer-down-refused-desktop.png`, `s14-registry-read-error-desktop.png`, `s16-loading-first-read-desktop.png`, `s21-revoke-error-desktop.png`, `s23-accepted-slip-768.png`.
- Read as text: the `.txt` for each of the above, plus `s11-shared-wallet-refused-desktop.txt` and `s12-bad-memo-refused-desktop.txt`; `FLOW-NOTES.md`, `standin-flow-notes.txt`, `live1735-flow-notes.txt`, `live1741-revoked-flow-notes.txt`, `extra-flow-notes.txt`. I did not view `s11`, `s12`, `s24` or `s20` as images; I used their text and notes instead.
- md5: `s03` = `s04` = `674dd32da526b8070c4af56d28573612` (no slip motion).
- Grep: "x402|sponsor|identity|fee|ERC-8004|Verified by Concordium" across all `.txt` files → 0 files.
- The slip values match `wt-fe9cb51/design/pitches/src/run.json` (badge `JyP9XkoQHhjB7n1rU8zeW`, accept hash `fd81ab73…e5e6`, 14:03 CET). The revoke hash `22526a69…65f8` and wallet `3tRyo1ks…r8y` are in `app/gate5-hero-run.json`. The memo `3fa9c2…e1` is in no file under `app/` (stand-in fixture).
- `git log fe9cb51..origin/main -- app/web` → `f5d109b` (slip badge fix), `a103ac3` (README) only.
- Standard: `/workspace/design-kb/anti-slop.md` §§1, 2, 5, 6, 7. Criteria and precedents: `wt-fe9cb51/research/event-brief.md` §§2, 5, 6, 7. Rivals: issue #15.

## Handoff (STATE.md not edited: this job said no repo changes)

- **Job app-e2e (Simon): done.** App grade **17/27, FAIL** (hard-fails S1, S2, S3, C1). Best state 22/27 REVISE. Call: LOSE as is, PLACE after fixes.
- **Next:** Bob does fixes 2, 3 and 5. Jony does fixes 1 and 4, then Simon re-gates the app before the #1799 take. Film from `main` ≥ `48babf7`, in the order sign → revoke → send.
- **Open:** Yuvraj decides whether a wallet-refusal slip frame (fix 4) is in scope before Dec 9, and whether any on-page timing is allowed (default: none).

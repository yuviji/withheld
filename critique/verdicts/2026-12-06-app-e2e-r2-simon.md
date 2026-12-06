# Same Hands app, re-gate r2 (Simon)

- Date: Sun Dec 6 2026, about 10:40 AM PT. Deadline: Wed Dec 9, 3:59 PM PST (23:59 UTC).
- Graded: `origin/main` @ **1f0ccb6** (fresh detached worktree, `app/spike npm ci`). Both claimed commits are on main: `1f0ccb6` is the tip, and `1855676` (registry-down slip) is an ancestor of it (`git branch -r --contains` lists `origin/main`).
- Previous verdict: FAIL 17/27 at fe9cb51 (`e2e-fe9cb51/VERDICT.md`).
- **VERDICT: PASS. Score 26/27 (96%). Hard fails: none. Band: SHIP. NO: T3.**
- Call for the app as a filming surface: **PLACE, close to WIN** (the app can no longer lose the entry on camera; it still cannot win alone, since judges can't open a localhost app, and the video carries the 10-second claim).

`Score 26/27 · hard-fails: none (density, honesty, scope all clear) · NOs: T3 · biggest fix: the slip is scaled to 0.65 on desktop (and 0.24 on a phone), so its small lines, including "No transaction.", render at 11.7 px or less`

## Farmer's claims, checked one by one

| Claim | Result | Evidence |
|---|---|---|
| PR #54 `1f0ccb6` and `1855676` are on main | **True** | `git rev-parse origin/main` = `1f0ccb6…`; `git branch -r --contains 1855676` lists `origin/main` |
| The lead's critic r2 scored it 27/27 | **True, with two caveats** | `critique/verdicts/2026-12-06-app-e2e-r2.md` says 27/27 PASS, but it graded `0ef69f1`, before `1855676` (its own "biggest remaining fix" was the registry-down wording), and the critic ran no live server and pressed no Send. Its sign-off line says "pending Simon". This verdict is that sign-off. I re-graded independently and differ by one item (T3). |
| A live #1799 wrong-wallet refusal exists on testnet, with a 1440 screenshot | **True, and reproduced** | See the next section. The lead's `/tmp/live-wrong-wallet/03-refused-1440.png` exists and matches what I captured. |
| The page shows it honestly | **True** | See "Honesty" below. |

## The #1799 refusal: real, and the page tells it straight

Independent checks on testnet (Dec 6, about 10:20 AM PT):
- Registry (`is_active`, `get_agent_wallet`): **#1799 Active, registered wallet `4RdnPhrZ…doBg`**. **#1741 Revoked, registered wallet `3tRyo1ks…MEr8y`**. So the paying wallet used in the refusal belongs to no Active agent, and is not #1799's.
- Wallet proxy, `3tRyo1ks…` (the paying wallet): 19 CCD, latest transaction is still `fd81ab73…fe5e6` (Dec 4, the #1741 hero deposit). Nothing was sent at the refusal time (Dec 6, 18:00:27Z, 10:00 AM PT in `runs.jsonl`). A refused deposit leaves no on-chain trace, which is exactly what the page says.
- Wallet proxy, `4RdnPhrZ…` (#1799's own wallet): 53 CCD, latest transaction is the Dec 5 accepted deposit `38050793…4279f`. I checked that transaction too: finalized, success, **sender cost 0, sponsor `3W9zHpD6…` (the broker) paid 7.257162 CCD**, memo `agent 1799 deposit 031c3bad…`. This backs the page's accepted-state line "Fee paid by our broker; the agent paid 0 CCD in fees."
- **I ran the live wrong-wallet refusal myself, twice** (`AGENT_ID=1799 WALLET_ROLE=hero-wallet`, my own worktree and server, 1440 and 390 px). Sign: 402 terms. Send: **403, `failed: ["payer","walletAgents"]`**, payer `3tRyo1ks…`, must be `4RdnPhrZ…`. The broker log has no `BROKER_SIGNED` or `SUBMITTING`. Page text: "Refused at 19:24:26 CET. No transaction. Paid from a wallet that isn't Agent 1799's. The registry still shows Agent 1799 Active and verified." The slip draws "The AI signed. The broker didn't." with the reason in the broker's field, an empty badge circle, and "No transaction." Files: `live1799-wrongwallet-*`. I never pressed Revoke.
- One detail a judge may notice: the signature on this slip is the same hand as the #1741 hero's, because it is drawn from the paying wallet's key, which is #1741's. That is correct (and is the point: "Same Hands"), but the video should say it.

## Method

- Live, real testnet (reads and refusals only; no Revoke pressed, no deposit accepted): #1799 wrong wallet (above); #1741 Revoked first load, Sign, terms-step refusal (`live1741-revoked-*`); default #1735 first load (`live1735-default-*`); **the real broker with an unreachable registry** (`REGISTRY_URL=http://127.0.0.1:1`, agent #1799's own wallet, nothing can be sent): "Our broker couldn't read the Agent Registry, so it gave no payment terms. Nothing was signed. Try again." (`realbroker-registry-unreachable-*`).
- Stand-in (the repo's own `dev/standin.mjs`, real `createApp`, fixture values from the #1741 hero run, which I read before using; screenshots `a*`, `b*`, `c-*`, `d*`, `e*`, `f-*`): empty, signing, held, discard, accepted, revoke armed, cancel, confirm, revoked, hero refusal after sign, revoke, send, shared wallet, bad memo, registry down on send, registry down on terms, status read error, Send 500, revoke fails, signed deposit expired, refresh fails after a good read, browser offline, keyboard, reduced motion, 768, 1024, 1440, 1920, and 390 px. **Stand-in screenshots are not evidence of the chain and must not go in the README, video or Devpost.** Fixture times (14:03 CET) and balances in those shots are not the live ones.
- Tests I ran: `app/web` **39/39**, `app/spike 20-broker.test.mjs` **16/16** (relays to the real registry; nothing co-signed), `app/agent-card` **7/7**. No `npm run check` exists in this repo.
- Approved frames: rendered `deposit-slip-hero.html` and `#accepted` with `design/render.sh` at 1600×1000 (3200×2000 output) and compared with `design/approved/deposit-slip-hero.png` and `01-deposit-received.png`: **0 px difference** on `1f0ccb6`, even though `deposit-slip-hero.html` changed in `1855676` (`reasonTail`).
- Write-on: sampled slip frames every ~110 ms after Send. The slip changes for about 700 ms and then holds still. With reduced motion it jumps straight to the final frame (`anim-notes.txt`).
- Targets and focus: buttons 350×50 at 390 px, links 44 px high; Tab shows a 3 px print-black outline; Tab order Sign → Revoke → Read again; iframes `tabindex=-1`, `aria-hidden`; the slip figure has an aria-label that follows the state ("Deposit slip. The AI signed. So did the broker. Deposit received."); results and errors are live regions; after Sign focus moves to Send, after Send to Sign, after Discard to Sign, after a failed revoke back to Revoke.

## What was wrong before, and where it stands

| r1 fix (VERDICT.md) | Now |
|---|---|
| 1. Slip is the first screen; Sign, Send, Revoke in the same 1440×900 view | **Fixed.** `live1799-wrongwallet-02-loaded-1440.png`: the slip ("The AI signs. The broker checks.", empty signature lines, badge circle) is the first and largest thing; Sign, Send and Revoke are all above the fold; the registry row is under the slip. |
| 2. "Not checked", never "passes" | **Fixed on live data.** `live1741-revoked-04-signed-1440-full.png`: Registry status **fails**; wallet, only-Active-agent and memo rows read "not checked: no payment yet"; owner and card pass (those did run). The slip says "No one signed. The broker said no." |
| 3. Errors, stale data, focus | **Fixed.** Send 500: the error stays, the signed deposit is kept, and the text says our broker takes each reference once and will most likely refuse a retry. Revoke fails: error beside the button, Revoke stays available. Expired deposit: "expired before it was sent. Sign a new one.", Send disabled. Failed refresh: Status goes to "Unavailable", "Last read 14:03:25 CET. The latest read failed." (no stale Active). Focus restored. |
| 4. Developer voice, one clock, Concordium parts named, no timing, no "instant" | **Fixed.** No `is_active`, check-badge or "Failed: …" on the page. One clock (CET, labelled, same `clock.js` for slip and page). "x402", "Agent Registry" and "Verified by Concordium" (official badge, Active agent only) are on screen. No timing figure on the page and no "instant" (see below). |
| 5. Real mobile and tablet layout; overflow; revoke-first explanation | **Fixed.** No CSS zoom. Page text is 18 px at 390, 768, 1024, 1440 and 1920; no horizontal overflow; the long wallet addresses wrap (`live1799-wrongwallet-06-result-mobile390-full.png`). Revoke first gives "No one signed. The broker said no. … gave no payment terms, so the agent had nothing to sign." |
| 6. Wallet-refusal slips (Yuvraj: GO) | **Done.** Wrong wallet (live), shared wallet, bad memo and registry-down each get their own slip line in the same family. Shared wallet and bad memo are stand-in only on the page; the broker side is covered by the 16 broker tests and `RESULTS-wallet-binding.md`. |

## Copy and data audit

- **Timing:** the page carries **no timing figure**, by rule. The only timing sentence in the repo (README line 38, and CLAUDE.md) is exactly "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)". "Instant" appears in the repo only inside prohibitions, code comments and test denylists, never as a claim. The video has to carry the 10-second sentence.
- **Fabricated data:** none found. `app.js`, `index.html`, `slip.mjs`, `app.mjs`, `live.mjs` contain no hard-coded hash, badge, wallet or amount, and no random values. Every value on a live page matched the registry or the wallet proxy.
- **Rival names / critic scores on the page:** none (searched the page files, slip source and slip frame text for rival product names, "critic", "Simon", "27/27", "SHIP", "score"). The root README has none. `app/web/README.md` has the word "critic" in one run-log row (see nit 7).
- **Scope:** no regulator, "Swiss-regulated", "compliant" or mainnet claim on the page; "Demo broker" and "Runs on this machine only." are stated. The page says nothing the testnet runs don't support.

## 27-item score

| # | Item | Result | Evidence |
|---|---|---|---|
| S1 ◆ | Stranger gets what and what next in 3 s | YES | `live1799-wrongwallet-02-loaded-1440.png`: slip headline, one-sentence lede, one filled button "Sign a deposit". |
| S2 ◆ | One hero about 3× anything else | YES | Slip headline 132 px × 0.65 = 86 px vs the page's largest text 28 px (3.1×). Borderline on a phone, where the headline is about 32 px against 28 px; there the slip wins on area and position, not size (nit 3). |
| S3 ◆ | Shows the consequential moment | YES | Every refusal draws its own slip: `b02-hero-refusal-1440`, `live1799-wrongwallet-06-result-1440`, `c-shared-wallet-1440`, `c-bad-memo-1440`, `live1741-revoked-04-signed-1440-full`. |
| C1 ◆ | Real, consistent, nothing invented | YES | Live registry and wallet-proxy checks above; "not checked" rows; accepted-state fee line verified on chain. |
| C2 ◆ | No fake proof, KPI strip, meters | YES | A pass/fail/not-checked table, collapsed by default. |
| C3 | Specific agents, no placeholders | YES | "Agent 1799", its real badge string, the broker's real address in the CCDScan link. |
| C4 | Precision only as evidence | YES | No running counter any more; times and hashes are evidence. |
| T1 | ≤5 text sizes | YES | Source sizes 132, 44, 28, 20, 18. |
| T2 | Chosen faces with roles | YES | Plus Jakarta Sans display, Inter UI, Geist Mono data. |
| **T3** | **Nothing below platform minimum, no caps eyebrows** | **NO** | The slip is scaled (0.65 at 1440, 0.48 at 768, 0.24 at 390), so its 18 px lines render at 11.7 px on desktop and about 4 px on a phone, including "No transaction." and the reason line. The page repeats the facts at 18 px, but the artwork itself fails. |
| T4 | Reading measure | YES (N/A) | UI notes only. |
| K1 | 4–6 named colours | YES | Pink, form red, print black, box white, ink blue (signatures only). |
| K2 | One accent for the primary action; status colour only for status | YES | Black fill = next step; form red = Revoke only. |
| K3 | No glow, orbs | YES | Flat. |
| L1 ◆ | No dashboard or card grid | YES | Slip plus a narrow counterfoil column; registry row mirrors the slip's columns. Borderline, as before. |
| L2 | One primary action, strongest | YES | One filled button at a time; after a refusal, "Try another deposit" is outlined so the slip stays the result. |
| L3 | No pills, chips, live dots, nav | YES | None. |
| L4 | No frosted rectangles | YES | Square corners, no shadows. |
| M1 | Motion answers an action, short, reduced-motion path | YES | 180 ms fade; ~700 ms write-on after Sign or Send; both off under reduced motion. |
| M2 | Teaser 0–3 s | YES (N/A) | Not a teaser. |
| M3 | One signature motion | YES | The signature writes itself on, once per signature; nothing else moves. |
| W1 | Headline in the product's nouns | YES | "The AI signed. The broker didn't." / "No one signed. The broker said no." |
| W2 | No emoji, active verbs | YES | "Sign a deposit", "Send it to our broker", "Discard". |
| W3 | Sounds like one product | YES | "Over to the broker.", "Nothing to sign. No transaction." |
| N1 | Native surface, not a dashboard | YES | The page is the slip. |
| N2 | 44 px targets, focus visible, all states designed | YES | Measured above; loading, empty, error, offline, expired all designed. |
| N3 | impeccable and deslop run | YES | `app/web/DESIGN-NOTES.md` has both records; my own pass found nothing the records missed. |

**26 YES / 1 NO = 96%. No ◆ NO. SHIP.**

## Remaining nits, ranked by cost to winning odds

1. **T3, slip small text** (Jony, Bob). Give the slip more width on desktop (a narrower action column or a 0.8 scale) so the bottom lines are at least 14 px, and on a phone either crop to the headline and broker line or leave the repeated 18 px text as the carrier. Not a filming blocker.
2. **No slip at all when the registry can't be read on first load** (`d02-status-read-error-1440.png`, `realbroker-registry-unreachable-04-signed-1440-full.png`). It is honest, but the frame loses the hero: a white error box replaces the slip. If the registry blips during the take, hit "Read again" and re-shoot. Better: keep the blank slip with the agent name and "Couldn't read the badge" in the badge circle (Jony, Bob).
3. **Phone hero size** (S2 on mobile): the slip headline is only about 1.15× the page's 28 px text there (Jony).
4. **The live revoke through the app is still unrun** (process, not page). #1799 is the filming agent and its Revoke button is live behind a two-step confirm, so it is one take: sign, revoke, send. Do it on camera; check the refusal's "Refused at" is later than "Owner revoked …".
5. **Shared-wallet and bad-memo page states are stand-in only.** The live wrong-wallet refusal is the one to film; the other two cost nothing to show but can't be called live.
6. **Same signature on two agents** (the wrong-wallet slip repeats #1741's hand under "Agent 1799"). Correct, but say it in the voiceover, or a judge will think it is a bug.
7. **Internal words in public files** for the pre-public sweep: `app/web/README.md` run-log rows say "by the critic", and `app/web/dev/standin.mjs` mentions "Simon's review harness". Not on the page.
8. **All times are CET** (labelled). It matches the slip and the hero's 14:03 CET, and the deadline is PT; a judge in another zone won't mind. Leave it.
9. Default boot copy "Revoking Agent 1735 is switched off in this app." is a little developer-ish but harmless.

## Handoff

- App page: **PASS, SHIP 26/27**, graded `1f0ccb6`. Film from this commit or later, in the order sign → revoke → send for the hero; use the live wrong-wallet run for a second beat.
- Check during the take: the refusal's time is later than the revoke's; the slip's CET time and the page's time are the same instant; the accepted deposit shows the fee line only when the live transaction really has sender cost 0 and a sponsor.
- Screenshots (outside the repo): `/workspace/projects/trusted-agents-review/e2e-1f0ccb6/`; flow notes: `*-flow-notes.txt` in the same folder.

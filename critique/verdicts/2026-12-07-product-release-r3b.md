# Verdict: Withheld / release gate r3b (narrow recheck of PR #67)

- Date (America/Los_Angeles): Mon Dec 7, 2026, about 00:15–00:35 PT (the headless browser's clock showed CST, 2:15–2:35 AM)
- Grader: Claude critic (rubric: critique/CRITIC.md, critique/anti-slop.md sections 6–7, STATE.md copy rules)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/release-r3` @ `df218cb` (5 commits over origin/main: 9dd3d8e, e723fd3, 33f4af0, e56fd6b, df218cb). Worktree `.claude/worktrees/lead-r3`, served by `node app/judge/dev-server.mjs` on 127.0.0.1:4430 against live Concordium testnet. Production was not redeployed (Vercel deploy quota), so production was not checked.
- Checklist: 27/27 = 100% (hard fails: none; N2 moves to YES)
- Band: SHIP on the checklist. **Release verdict: REVISE (narrow).** Finding 1 (item 12, internal names) is only partly done, and finding 2 is a small regression inside the r3 progress fix. Both are minutes of work. Re-check them with a grep and one unit test, not another live run.
- Contest verdict: PLACE (WIN is in reach: one signer now has one hand on every surface, which a judge can see)

## How I observed it
- Dev server from the worktree, with SPIKE_SECRETS and the three SH_ID_DEMO_* values exported in a subshell (never printed). `/api/v1` answered `ready: true, store: files, planner: rules`.
- Headless Chrome 158 over CDP with playwright-core, at 1440x900, 390x844 and 375x844.
- Every testnet transaction below came from the app's own buttons.
- `nice -n 10 npm test`: app/judge **90/90 pass**; packages/withheld-shop **27/27 pass**.
- Shots are in /tmp/withheld-release-r3b/shots/.

## Recheck of r3 findings 1–10 plus 11–12

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Demo-owner progress | **Fixed, with a small regression (finding 2)** | Took 19.4 s end to end (server log: deploy 3.1→11.1 s, faucet 11.2→18.3 s). The two later runs took 15.1 s each. The button label follows the step ("New testnet account (credential 18)…", then "Test CCD from the testnet faucet…"). A seconds counter starts after 5 s ("… 7 s"). The step list sits directly under the button, inside the fold at y 548–698 (`04-owner-creating-15s.png`, `25-owner-creating-9s-390.png`). But for seconds 1–3 of the first run the button read "Start as demo owner" again (`02-owner-creating-3s.png`). Retry line: only checked in the code (finding 3). |
| 2 | One hand per agent | **Fixed** | Agent 1924's hand reads "Rhnne" with the same letterforms on all five surfaces: owner page before its first payment (`07`), console receipt (`10-console-receipt-hands.png`), shop read-back receipt (`12-receipt-readback-hands.png`), owner page after payment (`15`), and revoked (grey, `18`). It also matches the console's refused slip (`20`). Slant differs a little where the payment's signature is known, which is what the spec says. The address stand-in (`addressHex`) is deleted, and a unit test asserts that. |
| 3 | Activity order after revoke, no reload | **Fixed** | I polled every second through the revoke (11.1 s). The rows are strictly newest first at every sample. "Owner revoked this agent." (08:24:11Z) lands on top above "Paid 18 CCD" (08:22:43Z), and stays ordered 6 s later (`17-owner-revoked-noreload-desktop.png`). My run had no stop-lending or lend-again rows, so the exact r3 mix wasn't reproduced. The fix re-sorts every row on each poll, so it covers that case. |
| 4 | Two-decimal balances | **Fixed** | "20,000.00 CCD", "19,866.53 CCD", "19,846.36 CCD", wallet "60.00 CCD", "42.00 CCD". |
| 5 | Signed-out /shop/wine | **Fixed** | With a fresh tab (empty sessionStorage), the Agent field and the "Show the 402" button are hidden. The page shows "Create an agent in the Owner app to try checkout." with a link, and no native validation error (`22-shop-signedout-checkout-1440.png`, `-390.png`). Polish: see finding 7. |
| 6 | One focus ring on number inputs | **Fixed** | Input `box-shadow: none`, outline none. The group shows one ring, `0 0 0 2px #fff, 0 0 0 4px rgb(21 23 28)` (`06-focus-ring-owner-number.png`). |
| 7 | Phone nav ≥ 44 px | **Fixed** | Every nav link measures ≥ 44x44 at 390 and 375 on /, /owner, /agent, /docs, /shop/wine and the receipt. No page scrolls sideways. |
| 8 | Docs install line | **Fixed, and it works as written** | In a fresh `/tmp` project, `npm install <repo>/packages/withheld-shop` symlinked the package. The docs snippet, copied verbatim, served `GET /shops/wine/catalog` → `{"shop":"wine","items":[House Red, House White]}` and `GET /shops/wine` → policy JSON. |
| 9 | /judge "Signs when…" | **Fixed** | The slip reads "Signs when the agent's owner proves 21 or older." (`23-judge-desktop.png`). The broker slip now says "Co-signs while…". |
| 10 | Details alignment, one shortener | **Fixed** | Every `dd` value starts at x = 454 with 0 padding (`11-receipt-readback-desktop.png`). Addresses, hashes and badges use one 8…6 form in the owner app, checks table, receipt footer and shop (`4bsdQxWu…ARzzjZ`, `4pBngMzL…csvEEj`, `9118b4ef…f1104a`, `JyP9WNuV…uyvpKc`). |
| 11 | Refused checks-ran count | **Fixed** | Born-2008 owner, Agent 1925: "The shop stopped at the proof (2 of its 9 checks ran)." The table has 1 fails, 1 passes and 2 "not checked" (`21-console-born2008-refused-desktop.png`). Revoked Agent 1924: "The shop ran its 9 checks:", with only "Agent Registry: Active" failing ("Revoked") (`19`). |
| 12 | Internal names out of app/judge and packages | **Partly fixed (finding 1)** | See below. |

The banned-word sweep of the rendered text, including titles, alt text and the slip iframe, covered /, /owner, /agent, /shop/wine, /docs, /judge and the receipt. It came back clean. The only hits were the technical "read-only" twice on /docs, which is not a claim.

## Findings (by severity, each with a fix)

1. **Item 12 isn't finished: "Simon" is still in a public doc, and branch names carry team names.**
   - `app/judge/DESIGN-NOTES.md:136`: "A self-grade is not Simon's gate."
   - `app/judge/vercel.json:11-12` (`"simon/**"`, `"jony/**"`) and `app/judge/judge.test.mjs:514-519` (`simon/**`, `jony/**`, `worktree-bob`, `simon/app-e2e`, `jony/hero`). DEPLOY.md was reworded to hide exactly these patterns, but the file it points to still shows them.
   - Agent-team role words remain: `README.md:3` "(…; designer)", `CONTRACT.md:78` "(builder, Dec 6)", `DESIGN-NOTES.md:83` "builder/lead" and `:138` "## For the builder", `public/withheld/base.css:3` "The builder may lift these as is.", `scripts/build-site.mjs:1` "the designer's fixture", and `public/dev/fixture-server.mjs:3,64,66` and `public/dev/shots.mjs:6` ("the builder's").

   **Fix:**
   - `DESIGN-NOTES.md:136`: change to "A self-grade is not the final review."
   - In `vercel.json` and its test: either replace the personal patterns with neutral ones (for example `bots/**`, after moving the bot branches), or accept them and list them under STATE.md "Before making this repo public" item 2 for Yuvraj. Don't leave them half-hidden.
   - Replace "builder"/"designer" with "the API" / "the page" or drop the word (STATE: no agent-team mentions in anything public).
   - Re-run `git grep -n -I -i -E 'simon|jony|farmer|sherlock|\bbob\b|critic|claude|\bbots?\b|builder|designer' -- app/judge packages`. Expect only the SDK's `Web3StatementBuilder`, the "element builder" helper comment and the font licence.
2. **The progress label falls back to "Start as demo owner" for the first seconds.** `ui.mjs` `stepButton` starts with `let label = idle`. owner.mjs then sets "Opening a testnet account…", but the 1 s tick writes `label` (the idle text) back. Seen live: the samples at 1.0, 2.0 and 3.0 s read "Start as demo owner", until the server's first step arrived at 3.1 s (`02-owner-creating-3s.png`). The button is also not visibly busy: it keeps full opacity and pointer cursor, and only the colour changes from rgb(21,23,28) to rgb(42,45,52). On production, where r3 measured 64 s and the first step comes later, this is the "frozen page" r3 flagged.
   **Fix:** give `stepButton` the starting label (`stepButton(button, steps, 'Opening a testnet account…')`, `let label = initial ?? idle`), and drop the separate `textContent` write in owner.mjs. Add a unit test: after 1.5 s with no event, the button reads the starting label.
3. **The retry line is overwritten almost at once (code read; not triggered live).** On a rejected credential, `newAccount` emits `retry` ("Credential 13 wasn't accepted by the node; trying the next one"), then straight away `started` for the next index, with the same step id. Both the button and the list item switch to "New testnet account (credential 14)" after one store claim, which takes milliseconds. So the reason for a long wait is never readable, and that was the point of r3 fix 1.
   **Fix:** carry the retry into the next attempt's label, for example "New testnet account (credential 14; 13 was refused)". Or give the retry its own step id, so it stays in the list as a finished row.
4. **Hands now depend on gRPC port 20000, and the docs say the package works without it.** `account-key.mjs` reads keys only through `ConcordiumGRPCNodeClient`. When gRPC fails, `walletPublicKey` and the read-back `agentPublicKey` are null, and the page draws no hand (this is the "never a guess" rule, and it's correct). But `/docs` says "Chain access goes over the wallet proxy (HTTPS), so it also works where gRPC port 20000 is closed", and ARCHITECTURE.md says gRPC fails from our machine. Today it worked locally (the checks table says "read from the gRPC node"). Production with this commit is untested.
   **Fix:**
   - Before the release, after the next deploy: open one owner page and one `/shop/wine/receipt/<tx>` on production, and confirm both hands are drawn.
   - Either add an HTTPS fallback for the account's credential key, if a documented endpoint gives one (I didn't verify that one exists), or amend the docs sentence: "…except the receipt's hands, which read each signer's key over gRPC."
5. **The checks-ran denominator is inconsistent in the non-proof branch (code read).** `agent.mjs:516`: "The shop ran N of its ${checks.length} checks", while the proof branch says "of its ${SHOP_CHECKS}". A partial table outside the proof stage would read "2 of its 4 checks" on one refusal and "2 of its 9" on another.
   **Fix:** use `SHOP_CHECKS` in both branches.
6. **The fee shows two precisions on one page.** The receipt footer says "Fee 7.31 CCD"; Details on the same page says "7.305819 CCD, paid by the shop as sponsor" (`11-receipt-readback-desktop.png`).
   **Fix:** use the same value both times, or label the long one as the exact amount ("7.305819 CCD exactly").
7. **Polish (optional).**
   - Signed out, the shop still shows working Bottle and How many controls above a line saying you can't check out. Put the line first, or hide the fieldset with the Agent row.
   - On the 390 receipt, the rows with links ("Agent", "Transaction") have about 12 px more gap than the others, from the 44 px link hit area (`13-receipt-readback-390.png`). Even out the label-to-value gap.

## 27-item tally (local dev server, live testnet; changes from r3 only)

All items scored YES in r3 stay YES. I re-observed S1–S3, C1–C2, L1 and W1–W2 on the pages above.

| Item | Score | Reason |
| --- | --- | --- |
| C1 ◆ | YES | The agent's hand now comes from its own on-chain credential key, the same on every surface. Tx, fee, badge and checks are real (tx 9118b4ef…f1104a). |
| N2 | **YES** (was NO) | Progress shows under and on the button within the fold, nav targets are ≥ 44 px, no native validation error, one focus ring. Findings 2–3 are flaws, not missing states. |
| N3 | YES | The design notes record the impeccable and deslop passes. The new copy ("Signs when", "Co-signs while") passed my sweep. |

Score 27/27 · hard fails: none · NO: none · biggest fix: finish item 12 (DESIGN-NOTES "Simon's gate", the branch names in vercel.json), then the starting label in `stepButton`.

## Transactions produced (Concordium testnet, through the app's own buttons)

| Step | Value |
| --- | --- |
| Demo owner (adult) | 4bsdQxWu…ARzzjZ, credential 18, plus faucet funding |
| Agent 1924 | Created (five transactions); wallet 4pBngMzL…csvEEj; badge JyP9WNuVg1CWjxTuyvpKc |
| **Sponsored payment, 18 CCD** | **9118b4ef9a5eec04df1f3e326c7da666f9959328c158d011c92f30d8eff1104a** (fee 7.305819 CCD, paid by the shop) |
| Revoke Agent 1924 | 08:24:11Z |
| Refused purchase, revoked | Nothing sent |
| Demo owner (born 2008) and Agent 1925 | Created |
| Refused purchase at the proof | Nothing sent |
| Third demo owner (390 progress check) | 3fP5bxWm…McsrX7, credential 19 |

I didn't touch #1799, #1735 or #1849.

## What would raise the odds
1. Fix findings 1 and 2, then this gate can pass on a grep and a unit test.
2. After the next production deploy, run one 2-minute production check: demo-owner time, both hands drawn on production (finding 4), and one paid receipt. The r3 run took 64 s on production against 15–19 s here.
3. Use the "one signer, one hand" through-line in the submission video. Owner page, console receipt and shop receipt now show the same hand for Agent 1924.

## Not checked
- Production (no deploy this round).
- A live credential retry (finding 3 is from reading the code).
- The Concordium Wallet for Web path.
- The spending-limit refusal and the stop-lending refusal paths in this round.

## Escalation
Final gates go to Simon via Farmer. This file is not Simon's sign-off.

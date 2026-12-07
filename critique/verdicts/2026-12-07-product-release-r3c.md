# Verdict: Withheld / release gate r3c (narrow recheck of PR #67, round 2)

- Date (America/Los_Angeles): Mon Dec 7, 2026, about 00:20–00:40 PT
- Grader: Claude critic (rubric: critique/CRITIC.md, critique/anti-slop.md sections 6–7, the r3b verdict's findings 1–7)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/release-r3` @ `3c32f63` (diff `3313d04..3c32f63`, 23 files). Worktree `.claude/worktrees/lead-r3`, read only.
- Checklist: 26/27 = 96% (hard fails: none; N2 goes back to NO, see finding 1)
- Band: SHIP on the checklist. **Release verdict: REVISE (narrow).** Six of the seven r3b findings are fixed. The new busy spinner breaks on a phone, and on a phone the carried retry line from finding 3 overflows the button and can't be read. This is one CSS rule, plus a choice about how long the button label should be.
- Contest verdict: PLACE (unchanged; WIN is in reach)

## How I observed it
- `nice -n 10 npm test`: app/judge **94/94 pass** (r3b had 90, plus 4 new tests); packages/withheld-shop **27/27 pass**.
- I read the whole round-2 diff.
- I looked at all eight PNGs in /tmp/withheld-r3-fixes2/, and zoomed the 390 button crops (`/tmp/withheld-release-r3c/z390-1s.png`, `z390-3s.png`).
- I served `app/judge/public` statically and opened /owner in headless Chrome at 390, 375 and 1440 (DPR 2). I set `#demo-create` to each label the code can produce, with `aria-busy` and `disabled` as `busy()` sets them, then measured the button and its `::before` and took crops: `/tmp/withheld-release-r3c/busy-<width>-<n>.png`. The harness is in `/tmp/withheld-release-r3c/harness/busy.mjs`.
- The Vercel rule text comes from https://vercel.com/docs/project-configuration/git-configuration (read today): "If a branch matches multiple rules and at least one rule is `true`, a deployment will occur." and "Use minimatch syntax". I ran the keys through the real `minimatch`.
- No live testnet runs this round. Production was not checked.

## Recheck of r3b findings 1–7

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Internal names | **Fixed** | `git grep -n -I -i -E 'simon\|jony\|farmer\|sherlock\|\bbob\b\|critic\|claude\|\bbots?\b\|builder\|designer' -- app/judge packages` returns only `Web3StatementBuilder` (SDK), "statement builder" (proof.mjs:11, policies.mjs:25), "no transaction builder was called" (shop.test.mjs:289) and the two OFL licence lines. All are technical or third-party. DESIGN-NOTES now says "A self-grade is not the final review." and "## For the build". |
| 1b | vercel.json | **Fixed and correct** | `{"main": true, "release/**": true, "**": false}`. Checked with minimatch: `main`, `release/x` and `release/a/b` deploy; `lead/release-r3`, `worktree-lead-r3`, `feature` and the bare `release` do not. `**` matches every branch, but a `true` key wins, as the docs say. The test asserts the exact object and both lists through `path.matchesGlob`. DEPLOY.md says the same. The personal branch patterns are gone. |
| 2 | stepButton starting label and busy look | **Fixed on desktop; regression on phone (finding 1)** | `stepButton(button, steps, starting)` writes the starting label at once, and the tick reuses it. The test with mock timers covers 0 s, 3 s, "… 6 s" and restore. At 1440, the 1 s and 3 s shots read "Opening a testnet account…" with a ring spinner, and the button is visibly busy (cursor: progress). The separate `textContent` write in owner.mjs is gone. |
| 3 | Retry label carry-over | **Fixed in logic, unreadable on a phone (finding 1)** | `newAccount` now carries the refusal into the next line: "New testnet account (credential 22; 21 was refused)". A unit test injects `deploy` and `wait` and asserts started, retry, started, done, plus the exact text. In the step list the line wraps and reads fine. On the button at 390 and 375 it doesn't fit (below). |
| 4 | gRPC-less hand | **Fixed (docs now true)**, one wording nit (finding 2) | docs.html: "Chain access goes over the wallet proxy (HTTPS), so the checks also run where gRPC port 20000 is closed. The one read that needs gRPC is each signer's public key… the receipt's agent hand is left out rather than drawn from a wrong key." ARCHITECTURE adds that the wallet proxy has no endpoint for an account's credential keys. The code agrees: `account-key.mjs` is gRPC only; the payer check (`/v0/keyAccounts`) and the owner lookup's fallback use the wallet proxy. I did not re-probe the wallet proxy's endpoints myself. The production hand check from r3b is still not done (no deploy). |
| 5 | checksSummary against 9 | **Fixed** | `SHOP_CHECKS = 9` moved to receipt-view.mjs. Both branches count against it ("The shop ran 3 of its 9 checks:", "The shop stopped at the proof (2 of its 9 checks ran)."). A unit test covers 5 cases. agent.mjs has no `checks.length` denominator left. |
| 6 | Fee in one format | **Fixed** | receipt-1440: the footer reads "Fee 7.31 CCD, paid by the shop."; Details reads "7.31 CCD, paid by the shop as sponsor; the agent paid 0 CCD in fees". The exact figure is in a `title`. |
| 7 | Signed-out shop, and link rows on the 390 receipt | **Fixed** | shop-signedout-1440: the whole `#checkout-fields` is hidden. "Create an agent in the Owner app to try checkout." sits directly under the policy card, and there are no Bottle or How many controls. (The 390 shot stops above the checkout. The same DOM code applies, so I'm taking 1440 as evidence.) In receipt-390 the label-to-value gap is 20 px on every row, including Agent and Transaction (negative `margin-block` on the 44 px link). |

## Findings (by severity, each with a fix)

1. **On a phone the busy button breaks. The spinner collapses to a sliver, and long labels spill outside the button.** `.btn` is `inline-flex; white-space: nowrap`. The new `::before` ring is a flex item with the default `flex-shrink: 1`, so any label longer than about "Opening a testnet account…" squeezes it to **4 px wide** (measured). It then reads as a pen stroke or a glitch, not a spinner. You can see this in the lead's own shots `owner-creating-390-1s.png` and `-3s.png` (zoom: `z390-1s.png`). Measured on /owner:
   - 390, "New testnet account (credential 22; 21 was refused)… 7 s": the text spans x −25 to 435 on a button from 20 to 370. White text runs off both ends onto the grey page, and the start is off screen (`busy-390-2.png`). **This is the round's own finding-3 fix, unreadable on a phone.**
   - 375, "New testnet account (credential 21)… 9 s", the normal path once the seconds counter starts: the text overruns the right edge, and the "s" sits on the button's edge (`busy-375-1.png`). Production took 64 s in r3, so every phone user sees the counter.
   - 390, "Test CCD from the testnet faucet… 12 s": it fits, but the spinner is a 4 px dash (`busy-390-3.png`).
   - Also on phone, the button and the step row under it show the same long line with two spinners (`owner-creating-390-1s.png`).

   **Fix:**
   - `.btn-primary[aria-busy='true']::before { flex: none; margin-right: 0; }`. The button's `gap` already spaces it; today you get gap plus margin, 16 px.
   - Under 700 px, either let a busy button wrap (`.btn[aria-busy='true'] { white-space: normal; height: auto; min-height: var(--button-phone); text-align: center; }`) or keep the button label short ("New testnet account… 9 s", "Test CCD… 12 s") and leave the full line, with the retry reason, to the step list, which already wraps.
   - Add a check that the label never overflows: in a 390 render, `scrollWidth <= clientWidth` for the four labels above, or the equivalent in shots.mjs.
2. **Docs nit: "each signer's public key" is wider than the truth.** Only the agent's key is read over gRPC. The shop's sponsor key comes from its own signing key (`shop.mjs:145`), and the sentence's own ending says only the agent hand is left out. **Fix:** "The one read that needs gRPC is the agent's public key, which draws its hand on a receipt: …".
3. **Polish (optional): fee rounding isn't fixed to two decimals.** `fee()` is `String(Math.round(x*100)/100)`, so a 7.30 fee shows "7.3 CCD", and zero shows "0 CCD". Balances always use two decimals (r3b item 4). **Fix:** `toFixed(2)` in `fee()`, or accept it and say so.

## 27-item tally (changes from r3b only)

| Item | Score | Reason |
| --- | --- | --- |
| N2 | **NO** (was YES) | The phone loading state of the first action in the product overflows its button and shows a squashed spinner (finding 1). Fix: `flex: none` on the ring, and wrap or shorten the busy label under 700 px. |
| C1 ◆ | YES | The fee is now one figure on the receipt. The checks count is consistent. The docs claim about gRPC is now true. |
| N3 | YES | The new copy ("Signs when", "Co-signs while", "Left for later if a gloss is wanted") passes the sweep, and the banned-words test passes. |

Score 26/27 · hard fails: none · NO: N2 · biggest fix: `flex: none` on the busy ring plus a wrapping or short busy label on a phone.

## What would raise the odds
1. Fix finding 1, re-shoot /owner at 390 and 375 with the four labels above, and this gate passes on the shots alone. No testnet run is needed.
2. After the next production deploy, do the 2-minute check carried over from r3b: demo-owner time, both hands drawn on an owner page and on `/shop/wine/receipt/<tx>`, and one paid receipt.
3. Film the phone flow for the submission only after finding 1. The demo-owner button is the first thing a judge on a phone presses.

## Not checked
- Production (no deploy).
- A live credential retry. Its label was injected into the real page and the real CSS, not produced by the node.
- The signed-out shop at 390 below the fold. The 1440 shot and the DOM code are the evidence.
- The Concordium Wallet for Web path, and the spending-limit and stop-lending refusals.

## Escalation
Final gates go to Simon via Farmer. This file is not Simon's sign-off.

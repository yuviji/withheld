# Verdict: Withheld / production follow-up r3d (open items from r3b and r3c)

- Date (America/Los_Angeles): Mon Dec 7, 2026, 1:03–1:12 AM PST (the browser clock was America/Los_Angeles; the app's own labels read "PST")
- Grader: Claude critic (rubric: critique/CRITIC.md, critique/anti-slop.md sections 6–7, the open items in critique/verdicts/2026-12-07-product-release-r3b.md and -r3c.md)
- Sign-off: pending Simon
- Artifact and commit: production https://withheld-omega.vercel.app serving `main` @ `c36654b` (PR #67). I confirmed this in two ways. GitHub's Vercel status for c36654b is `success` (08:44:22Z). The live `/withheld/pages.css` contains the 4a76f61 rule ("wraps inside the button"), and the live `receipt-view.mjs` has `fee()` with `toFixed(2)`.
- Checklist: 27/27 = 100% (hard fails: none; N2 goes back to YES)
- Band: SHIP. **Release verdict: PASS.** All three items left open in r3b are closed on production. The r3c phone regression is fixed on production. The four findings below are polish and don't block.
- Contest verdict: PLACE (WIN is in reach, unchanged)

## How I observed it
- Headless Chrome 158 over CDP with playwright-core 1.53. I launched it with `TZ=America/Los_Angeles` and checked: `Intl…timeZone` = America/Los_Angeles, "GMT-0800 (Pacific Standard Time)". Viewports were 1440x900 and 390x844 at DPR 2.
- Every testnet transaction came from the app's own buttons on production.
- I checked independently over gRPC (`grpc.testnet.concordium.com:20000`, the repo's own `@concordium/web-sdk`, from my machine). `getAccountInfo` gave the agent's and the shop's keys, and `getBlockItemStatus` gave the payment.
- I also opened the tx on CCDExplorer and used curl for the API checks.
- Shots are in /tmp/withheld-prod-r3d/shots/. The harness is in /tmp/withheld-prod-r3d/tool/.

## Open items

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Demo-owner creation time on production (r3: 64 s) | **Closed: 14.9 s, 16.7 s, 14.9 s** | Three runs: 1440, 1440, then 390. Labels in order from run 1: 0.6 s "Opening a testnet account…" → 2.2 s "New testnet account (credential 23)…" → 7.3 s "…(credential 23)… 5 s" → 8.3 s "Test CCD from the testnet faucet…" (step row: "New testnet account 3AG3JnMW…EdHHri · CCDExplorer") → 13.4 s "…faucet… 5 s" → 14.9 s owner home, "Balance 20,000.00 CCD". The button never fell back to "Start as demo owner" mid-run. It had `aria-busy=true` and was disabled throughout. No run hit a credential retry. Shots `02-owner-creating-1s-1440.png`, `03-owner-creating-10s-1440.png`, `05-owner-home-1440.png`. |
| 1b | r3c finding 1 (phone busy button) on production | **Closed** | At 390 I sampled every 400 ms. The button is 350 px wide and `scrollWidth <= clientWidth` at every sample. The `::before` spinner stays **14 px** for every label. The button grows from 52 px to 62 px when the label wraps ("New testnet account (credential 25)… 6 s", "Test CCD from the testnet faucet… 6 s"). Shots `24-owner-creating-1s-390.png`, `25-owner-creating-7s-390.png`, `26-owner-creating-14s-390.png`. |
| 2 | Agent's hand drawn on production (key over gRPC from Vercel) | **Closed** | Agent 1933's hand is drawn on all four surfaces with the same key, `f66f25ed153f62f736e974adc02c33638fc16919a9ac44a986cbe96f30eae943` (`data-key` on each SVG). My own gRPC `getAccountInfo(47NZuceZ…CgiXtY)` returns that exact key, with threshold 1 and one Ed25519 key. The letterforms ("Can") match on all four surfaces: owner page before payment (`10-owner-agent-before-pay-1440.png`), console receipt (`14-console-receipt-hands-1440.png`), the shop's read-back receipt in a fresh, signed-out tab (`16-shop-receipt-hands-1440.png`, `17-shop-receipt-390-full.png`), and owner page after payment (`19-owner-hand-after-pay.png`, `20-owner-after-pay-390.png`). The console checks table says "read from the gRPC node". So production's gRPC read works. |
| 2b | Shop's hand | **Correct** | The key is `f7e9c316…15aa3c` on both receipts. It matches `/api/v1` `sponsorPublicKey`, and my gRPC read of the sponsor account `2yHPLU4B…UD6eTwNzW1`. Its letters ("Rlab") are the same on the console receipt and on the read-back receipt. |
| 3 | One paid receipt on production | **Closed** | Tx `bbf25cb75138ccb6a827c95a686aaab2d3205540e5402746abcbed7dba1cfe0d`. gRPC says it's `finalized` in block `b2ec79c0…`, type `transferWithMemo`. The sender is the agent wallet `47NZuceZogT9Q4Xfa4pikn1GuSvD9dbkUsJPfu4XKUNCCgiXtY` with `cost 0`. The sponsor is the shop `2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1`, which paid 7.301872 CCD. 18.000000 CCD went to the shop. CCDExplorer shows "Sponsored Account Transaction · Success", block 51,787,634, 2026-12-07 09:07:21 UTC, "Memo: agent 1933 wine 017d2658b7a1b1366dbc86b81a1306ec" (`21-ccdexplorer-tx.png`). The app shows "Fee 7.30 CCD, paid by the shop", "the agent paid 0.00 CCD in fees", and the wallet balance went from 60.00 to 42.00 CCD. All of that agrees with the chain. |

## The run, step by step (production)

| Step | Time | What I saw |
| --- | --- | --- |
| Demo owner (21+) | 14.9 s / 16.7 s / 14.9 s | Labels above. Owners: `3AG3JnMW…EdHHri` (cred 23), `3qpsGPa1…noey46` (cred 24), `49uetTVu…xA6r9k` (cred 25) |
| Create agent | 19.1 s (Agent 1932), 15.2 s (Agent 1933) | Step list: "The agent's own new wallet (agent identity, credential 37)…", then "Registered as Agent 1933", then "Wallet bound, card pinned (c5d150cccb04…), 60 CCD sent", each with a CCDExplorer link. Badge `JyP9WYkq4EgsD5bw9Vmpv`, "Active in the Agent Registry". |
| "buy a red under 20 CCD" | 2.1 s to the 402 | **Grok**: "Buying Ridge Line Red 2019 at 18 CCD. Grok planned it from your words, the shop's list and my limit. It never saw who my owner is." `/api/v1` reports `"planner":"grok"`. |
| Approve ("Prove 21 or older") | 11.7 s to "Bought." | "The shop ran its 9 checks. All passed." All 9 rows read "passes" (`13-console-paid-1440-full.png`). |
| Shop read-back receipt | 4.75 s load, fresh tab | "Paid. Nothing ships: this is a demo shop." Both hands, Details, "Hands: Read back from the chain, which doesn't return a transaction's signatures. Each hand is drawn from the signer's key." No horizontal scroll at 390. |
| Owner page after | — | "Paid 18 CCD to the Demo wine shop. 21 or older. Name withheld. Receipt · CCDExplorer". "Demo wine shop asks: are you 21 or older? You proved it at 1:07 AM." Rows are newest first. |

## Other checks
- `/api/v1/networks`: **200** (0.65 s). It returns testnet registry 12802 (CIS-8004, 1,934 agents) and mainnet 10082 (5,832 agents), both `readOnly: true`.
- `/judge`: **200** (0.18 s). It renders in the browser at 1440 and 390, with no console errors and no horizontal scroll (`22-judge-1440.png`, `22-judge-390.png`). The slip reads "The AI signs. The shop checks." and "Signs when the agent's owner proves 21 or older." I did not press its run buttons, because they use #1799 and #1849.
- `/api/planner`: an unsigned POST returns **401** `{"code":"unauthorized"}`. GET returns 405 `{"code":"post-only"}`.
- Banned-word and internal-name sweep of the rendered text, titles, aria-labels, alt text and iframes on /, /owner, /agent, /shop/wine, /docs, /judge and the receipt. The words included instant, FINMA, partner, endorse, seamless, "card shows revoked", simon/jony/farmer/sherlock/claude/critic/bot/builder/designer, and undefined/NaN/null. **0 hits** on every page.

## Findings (by severity; none blocks)

1. **Polish: on a phone the busy line appears twice, with two spinners, and wraps inside the parenthesis.** At 390 the button reads "New testnet account (credential / 25)… 6 s", and the step row right under it repeats "New testnet account (credential / 25)…" with its own spinner (`25-owner-creating-7s-390.png`). It no longer overflows, but it's the same sentence twice, and the break splits "(credential 25)". r3c offered this as the alternative fix.
   **Fix:** under 700 px, give the button the short form ("New testnet account… 6 s", "Test CCD… 6 s") and leave the full line to the step list. Or add `white-space: nowrap` to the parenthetical so it moves to the next line whole.
2. **Polish: the shop's read-back receipt leaves out what was bought, and the agent's badge.** For the same tx, the console receipt shows "Ridge Line Red 2019 · 1 bottle" and the badge chip "JyP9WYkq…w9Vmpv". `/shop/wine/receipt/bbf25cb7…` shows neither. It shows only "Agent 1933 · Active in the Agent Registry" (`15-shop-receipt-readback-1440-full.png`). A shop receipt that doesn't say what was sold is the weaker of the two. The memo already carries the order id (`017d2658…`).
   **Fix:** look the order up by the memo's order id and render the item row. Show the same badge chip as the console. If the order isn't in the shop's store, say "Item not on record" rather than leave the row out.
3. **Polish: rows from the same block come out in an arbitrary order.** Bind, pin and fund share one timestamp (`2026-12-07T09:06:45.033Z`). Agent 1933 lists bound, pinned, received; Agent 1932 listed pinned, received, bound. Newest first, a reader expects received, pinned, bound (the reverse of the send order).
   **Fix:** when times are equal, break the tie by send order, or by transaction index within the block.
4. **Note: the demo-owner session lives in one tab.** A new tab on `/agent?agent=1932` shows "Start as a demo owner" with no hint that the owner is open in another tab (`07-console-empty-1440.png`). My harness closed the owner's tab, so Agent 1932 (owner `3AG3JnMW…EdHHri`) stays Active on testnet with 60 CCD, and no page can revoke it any more. A judge who opens "Agent console" in a new tab hits the same wall.
   **Fix (optional):** add one line on the signed-out console: "Your demo owner stays in the tab you started it in." Or keep the demo token in localStorage until "Sign out".

## 27-item tally (changes from r3c only)

| Item | Score | Reason |
| --- | --- | --- |
| N2 | **YES** (was NO) | Production phone busy button: no overflow, 14 px spinner, wraps inside the button, 52–62 px tall. Finding 1 is duplication, not a broken state. |
| C1 ◆ | YES | Each hand's key equals the signer's on-chain key (gRPC). Amount, fee, sponsor, sender and memo all match the chain and CCDExplorer. |
| S1–S3, C2, L1 ◆ | YES | I re-observed them on the owner page, the console receipt and the read-back receipt. Unchanged from r3b. |

Score 27/27 · hard fails: none · NO: none · biggest fix (optional): the item row on the shop's read-back receipt.

## Transactions produced (Concordium testnet, production app buttons)

| Step | Value |
| --- | --- |
| Demo owner 1 | `3AG3JnMW…EdHHri`, credential 23. Account tx `abb946245d285838b97aa99a9d7b3e70fa51242ec002f650169a7c8b8926db74`, funding tx `32e85cc74941d3dd0a6dec08e746019118b3185105a25266cc3aa1caa7a3e0df` |
| Agent 1932 (orphaned, see finding 4) | Registration `b5a82f574d6db948d4033f95e5c2054e84ca0188ed13e4e9a3ead0fff1b8ac7a`, bind `8d788a2e1a6de9a1007ba1dcf1989761941831bb673385be7ac0cb33d3bc61a2`, pin `1611fc959a89efc430081143a104ca79a34529f3ac5b977fbc84bb7ccf2579c6`, fund `3614e38d87be1e7c7bf2d6f5f49ee7864269c22719b3f65685975e4d529e740c`, wallet deploy `d8df7b1795301cad1899e89d02368de652edc5f4634be7242e8549947c336deb`; badge `JyP9WXfM8DBwNxN5QtwNm` |
| Demo owner 2 | `3qpsGPa1p1yrK6yVtgUnEYF6rXZWJiKcQ1284KbfbWAGnoey46`, credential 24 |
| Agent 1933 | Wallet `47NZuceZogT9Q4Xfa4pikn1GuSvD9dbkUsJPfu4XKUNCCgiXtY`; badge `JyP9WYkq4EgsD5bw9Vmpv`; card SHA-256 `c5d150cccb04e2fe9281d860c2a32bbe1fb8832fa3f34a257999742f661dd0a8` |
| **Sponsored payment, 18 CCD** | **`bbf25cb75138ccb6a827c95a686aaab2d3205540e5402746abcbed7dba1cfe0d`** (fee 7.301872 CCD paid by the shop; agent cost 0) |
| Demo owner 3 (390 check) | `49uetTVu…xA6r9k`, credential 25 |

I did not touch #1799, #1735 or #1849.

## What would raise the odds
1. Put the item row on the shop's read-back receipt (finding 2). It's the page a judge opens from CCDExplorer's memo, and right now it says less than the console.
2. Film the submission flow on production now. Owner in about 15 s, the 402 in about 2 s with Grok named, payment about 12 s after the proof, and one hand per signer on every surface. Those are the real numbers to show.
3. Shorten the phone busy label (finding 1) before you film the phone cut.

## Not checked
- A live credential retry on production (none occurred in three runs).
- Revoke and refusal on production, and the born-2008, spending-limit and stop-lending paths (out of scope for this follow-up).
- The Concordium Wallet for Web sign-in.
- /judge's run buttons (they use #1799 and #1849).

## Escalation
Final gates go to Simon via Farmer. This file is not Simon's sign-off.

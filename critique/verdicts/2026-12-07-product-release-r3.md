# Verdict: Withheld / release gate r3 (live production)

- Date (America/Los_Angeles): Mon Dec 7, 2026, about 00:00–00:15 PT (browser clock showed CST, 2:00–2:05 AM)
- Grader: Claude critic (rubric: critique/CRITIC.md, critique/anti-slop.md sections 6–7, STATE.md copy rules)
- Sign-off: pending Simon
- Artifact and commit: https://withheld-omega.vercel.app serving `main` @ 863c03d (product from PR #62 + CI-only #64)
- Checklist: 26/27 = 96% (hard fails: none; NO: N2)
- Band: SHIP on the checklist. **Release verdict: REVISE (narrow)**, because of three live defects below that a judge hits on the main path. Fix 1–3, then a 10-minute recheck of those states only.
- Contest verdict: PLACE (WIN is in reach: the core flow is real, deep on Concordium, and verified end to end)

## How I observed it
Headless Google Chrome 158, driven over CDP with playwright-core from /tmp (the agent-browser CLI isn't installed on this box). Desktop 1440x900, phone 390x844 and 375x667. curl for routes. Concordium's registry MCP (`agent_of`, network testnet) for the on-chain pin. CCDExplorer and CCDScan opened in the browser. Screenshots are under /tmp/withheld-release-r3/shots/.

## Evidence, step by step

1. **Landing `/`.** 200 in 1.2 s. Title "Withheld: the shop needs one fact, not your name". The hero "The shop needs one fact. Not your name." sits beside the real Agent 1799 receipt (tx 39f0a0a4…de1ff5). Footer: "Concordium testnet" once, and "The earlier judge page". The copy reads right. No overflow at 390. Shots: `01-landing-desktop.png`, `01-landing-390-full.png`.
2. **Demo-owner run (adult).**
   - Owner 3tqLRmpr…cMbujP took **64 s** (`03`, `04`).
   - Agent 1922 took 18 s, with five txs listed (`06`).
   - Instruction "buy a red under 20 CCD": Ridge Line Red 2019, 18 CCD. The console says **"Grok planned it from your words, the shop's list and my limit. It never saw who my owner is."** So the plan came from Grok, not the rule-based planner. The 402 and the proof question came back in 3 s (`09`).
   - "Prove 21 or older", then 12 s to "Bought", with all 9 checks passing (`11`).
   - Tx `25ba27bc…5dd068` is real. CCDExplorer shows "Sponsored Account Transaction Success", 18 CCD, sponsor paid 7.305819, memo "agent 1922 wine 6dc21b6a…" (`12-ccdexplorer-tx-25ba27bc.png`). CCDScan already had it at 7 minutes: sender 3YTnPs, sponsor 2yHPLU (`12b-ccdscan-tx-25ba27bc.png`).
   - The receipt page shows the right states (`13-receipt-active-desktop.png`).
3. **Owner controls.**
   - Stop lending took 8.7 s (`15`). The next purchase was refused: "Owner stopped lending '21 or older' to this shop." "18 CCD. Nothing was sent to testnet." Only the consent check fails (`16`).
   - I lent it again (9 s), then revoked (9.3 s; the dialog is at `17`) (`19`). The next purchase was refused: "Owner revoked this agent." Only the "Agent Registry: Active" check fails, reading "Revoked" (`21`).
   - The paid receipt now reads **"Revoked since this payment"** (`22-receipt-since-revoked-desktop.png`, `-390.png`).
   - The revoked owner home hides the limit, fund and lend controls (the r2 item is fixed).
4. **`/judge`, Agent 1849.** Took 5.6 s. Slip reads "The AI signed. The shop didn't." and "Can't prove 21 or older. The shop didn't sign." "No transaction." "Concordium's verifier rejected the proof: it doesn't show '21 or older'." On the phone the page scrolls to the slip after the tap (`25-judge-1849-refused-desktop.png`, `30-judge-1849-after-tap-390.png`). I didn't touch #1799 or #1735.
5. **API.**
   - `GET /api/state` 200.
   - `POST /api/planner` unsigned: 401 `{"code":"unauthorized"}`.
   - `/dev/fixture-server.mjs` 404 (`/dev/shots.mjs` and `/dev/sync-slip.sh` are also 404).
   - `GET /api/v1`: ready, store upstash-redis, planner grok.
   - `GET /cards/1922.json` 200. Its SHA-256 is `d0784f9b17ec53a16445946f3c0f969580f9c934a50370a57a7e5d1da00e0d9b`, which **equals** the registry MCP `metadata_hash_hex`. The MCP also shows agent_uri = the same URL, status Revoked, revoked_at 08:02:29Z, badge `JyP9WLiXoxCf5hzKuoDvY`.
6. **`/docs`.** The snippet's `createShop` and `shopHandler` are real exports of `packages/withheld-shop/index.mjs`, as are the `SHOPS` keys wine, rail and broker. The claims match the code: sponsor floor 50, grant 30 days, order 10 minutes. Shots: `26-docs-desktop.png`, `26-docs-390.png`.
7. **Mobile 390 and 375.**
   - No horizontal overflow on 7 pages × 2 sizes.
   - Reading text is 16 px or larger. 14 px is used for meta, labels, code and the docs route descriptions.
   - Phone nav links are 34–40 × 44 px.
   - The console checkbox sits in a 350 × 52 label, so it's fine.
   - Shots: `m-*-390*.png`, `m-*-375*.png`.
8. **Copy sweep** of the rendered text on all 8 pages (banned list from STATE.md plus hype words): clean, except "Signs only if" on `/judge`.

## Findings (by severity, each with a fix)

1. **No visible progress during demo-owner creation, which took 64 s.** URL `/owner`, state: after clicking "Start as demo owner" at 1440x900. The button only dims and keeps its label. The step line ("New testnet account (credential 13)…") renders under the wallet section, below the fold (y > 813). A judge sees a frozen page for a minute. 64 s is also 4× the documented 13–16 s. Shot `03-owner-creating-desktop.png`.
   **Fix:** change the button label to the live step ("Opening a testnet account…", "Funding it…"), or move `#demo-steps` directly under the button and scroll it into view. Log why this run took 64 s (credential retry or faucet fallback?) and say so in the step line when it retries.
2. **The same agent has two different hands.**
   - Agent 1922's hand starts with "C" on the owner page before its first payment (`06-owner-agent-desktop.png`) and on the shop receipt page (`13`, `22`).
   - It starts with "M" in the console's receipt for the same payment (`11-console-paid-desktop.png`), and on the owner page after the payment (`15`, `19`).
   - The landing promises "each hand is drawn from the signer's own key". The cause is `owner.mjs:170-177` and `receipt-view.mjs`: the wallet-address stand-in is used until a receipt carries `agentPublicKey`, and the read-back receipt always uses the stand-in.
   **Fix:** draw every agent hand from the wallet's real public key. Read it from the account's on-chain credential keys (gRPC `getAccountInfo`, or the wallet proxy's account info), and return it in AgentView and in `GET /shops/:shop/receipts/:txHash`. Then delete the address stand-in, so one signer has one hand on every surface and from creation on.
3. **Activity misordered right after revoke.** URL `/owner`, state: just after the revoke stream finishes. The list shows 2:00, 2:00, 2:00 and 1:59 entries above the 2:02 revoke (`19-owner-revoked-desktop.png`). A reload sorts it correctly (`20-owner-revoked-reload-desktop.png`). This is the climactic moment of the owner demo.
   **Fix:** sort the merged list by `at` (newest first) after appending the live items, the same way the server-ordered render does.
4. **Balance precision is inconsistent.** URL `/owner`: "19,866.53 CCD", then "19,846.4 CCD", then "19,805.9 CCD" (`15`, `19`).
   **Fix:** always use 2 decimals with grouping ("19,846.40 CCD"), as asked in r1 #8.
5. **Signed-out shop checkout shows a native browser error.** URL `/shop/wine`, fresh visitor: the Agent field is empty, and "Show the 402 an agent gets" triggers the browser's "Please fill out this field" (`29-shop-402-390.png`).
   **Fix:** when there's no session, replace the field with one line, "Create an agent in the Owner app to try checkout", plus the link. Or show the 402 with a placeholder agent explained in plain words. Never prefill #1799 or #1735.
6. **Double focus ring on number inputs** (the outer group ring plus the inner input ring). URL `/owner` "Each payment" (`04-owner-home-desktop.png`) and the shop "Agent" field (`29`).
   **Fix:** keep one ring, either `:focus-within` on the group or `:focus-visible` on the input, not both.
7. **Phone nav targets are 34–40 px wide** ("Shop", "Docs", "Agent" at 390 and 375).
   **Fix:** add horizontal padding so each link is at least 44 px wide (N2).
8. **Docs snippet imports `from 'withheld-shop'`** while the same page says "It isn't on npm". URL `/docs` "Add the shop".
   **Fix:** add one line, `npm i ./packages/withheld-shop` (or a `file:` dependency), or import from `./packages/withheld-shop/index.mjs` as `example/server.mjs` does. Once the repo is public, link "this repository".
9. **Copy:** `/judge` slip says "Signs only if the agent's owner proves 21 or older." This is the same item r2 raised ("co-signs only").
   **Fix:** "Signs when the agent's owner proves 21 or older."
10. **Polish (optional).**
    - Mono values in the receipt "Details" have a leading indent ("Paid by", "Transaction"; `13`, `22-…-390.png`). Remove the leading space or inline padding.
    - Truncation differs between surfaces: `3YTnPsqu…bUWTbr` in the owner app, `…UWTbr` in the checks table. Use one `short()` everywhere.

## 27-item tally (live pages)

| Item | Score | Reason |
| --- | --- | --- |
| S1 ◆ | YES | The landing reads in 3 s: one sentence, one receipt, one button. |
| S2 ◆ | YES | The headline and the slip's "21 or older. Name withheld." dominate. |
| S3 ◆ | YES | The hero is the co-signed receipt; the console ends on the receipt or refusal slip, not a dashboard. |
| C1 ◆ | YES | Tx, sponsor, fee, memo, badge, card hash and statuses were checked on two explorers and the registry MCP. The hand mismatch (finding 2) is a rendering defect to fix, not invented data. |
| C2 ◆ | YES | No KPI strips or meters. The 9-check table is the evidence. |
| C3 | YES | Agent 1922, "Ridge Line Red 2019", "Demo wine shop", labelled fictional owners. |
| C4 | YES | Fees, limits and timestamps sit only where they prove a claim. |
| T1 | YES | Hierarchy comes from size and weight (display, H2, body, small, mono). |
| T2 | YES | Sans display and UI, serif reading voice, mono for data; no gradient text. |
| T3 | YES | No tracked caps eyebrows (the badge is the official asset). Nothing under 11 pt. |
| T4 | YES | Serif reading measure is about 65–75 characters at line-height about 1.75. |
| K1 | YES | Warm paper, ink black, blue signature ink, refusal red. |
| K2 | YES | Black for the primary action; red only for Refused/Revoked/Revoke; blue only for ink. |
| K3 | YES | No glow or blobs. |
| L1 ◆ | YES | No three-card grid. Size follows importance. |
| L2 | YES | One black primary per screen. Revoke is a red text link with a confirm. |
| L3 | YES | No status pills or live dots. Top nav lists 4 surfaces of a multi-surface product. |
| L4 | YES | One raised object per screen (the lend card or the slip); the rest are hairline rows. |
| M1 | YES | Motion is minimal and answers actions. |
| M2 | YES | N/A: no teaser here. |
| M3 | YES | The signature draw is the one motion. |
| W1 | YES | "The shop needs one fact. Not your name." is in the product's own nouns. |
| W2 | YES | No emoji, sparkle or AI orb; plain verbs ("Prove 21 or older", "Revoke"). |
| W3 | YES | The agent's first-person log ("I signed 18 CCD from my registered wallet.") is specific. |
| N1 | YES | Web is the native surface here; the wallet path exists. |
| N2 | **NO** | 64 s owner creation with no visible progress on desktop (finding 1); phone nav targets under 44 px wide (7); native validation error on the shop (5). |
| N3 | YES | impeccable and deslop passes are logged in `app/judge/DESIGN-NOTES.md` "Product pages (Dec 7)". |

Score 26/27 · hard fails: none · NO: N2 · biggest fix: visible progress on demo-owner creation, then one hand per agent.

## Transactions produced (Concordium testnet, all through the app's own buttons)

| Step | Tx |
| --- | --- |
| Demo owner account | 7de342d53534f04910c1f584355f39c1c59f068ecda3b017c9cc1669ce33f7dc |
| Owner funding | 28638193b7af866280bfc122c2cf3c916d8ab802f137aa81f9f47a44327ef03c |
| Agent 1922 wallet deploy | 32c0b8515999183bb65c153cc85325f8037f46199b4e576a7700bc47ff9b769c |
| Register | 69475739c3773233b184e6bf5abcbdb5f88567b717531e2514b484efcfced0df |
| Bind wallet | 08b110c88b51f4c9f0d2aa8d313b8719db53b60d1f79fcfb5f9082e8da61686b |
| Pin card | 44cd1303ce4c06a97ec06f660b7d4d8519f758ad723783f81d3c01cbb6f24a95 |
| Fund agent (60 CCD) | 32acdd6037ef3911b384438301230a081c171cf96bac0473f363ad65b32baf25 |
| **Sponsored payment, 18 CCD** | **25ba27bc6e2a0ea07a064c969e670c2f614192474a85709ff855f5efce5dd068** |
| Stop lending | 2a1f23c0764784c43ff791d19432b73fbf4af0dca908c261cf11fe75a6f7a48a |
| Lend again | fce9dcd119083c43203ac454fd56768c55e2a21f2183250c6a2706728f1fef40 |
| Revoke | b92a6b634b69ec7b6c3be1f95b21078041ebd1df4761ea25497d653d1a539f99 |

The two refusals after stop-lending and revoke, and the 1849 refusal, sent nothing.

## What would raise the odds
1. Fix findings 1–3 (all small and front-end except the public-key read in 2), then recheck those three states live.
2. Make the hand the through-line: once finding 2 is fixed, "one signer, one hand" becomes a claim a judge can see across the owner page, console and receipt.
3. Put the CCDExplorer link for 25ba27bc… (or a fresh run) in the README and the submission as the sponsored-transaction evidence.

## Not checked
- The Concordium Wallet for Web path (no extension in this run).
- The born-2008 demo persona in the product (I covered 1849 on `/judge` only).
- The spending-limit refusal and the "skip its own limit check" path.
- Latency under concurrent load.

## Escalation
Final gates go to Simon via Farmer. This file is not Simon's sign-off.

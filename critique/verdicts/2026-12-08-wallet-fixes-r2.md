# Verdict: Withheld / owner app with a real wallet (PR #75, r2)

- Date (America/Los_Angeles): Mon Dec 7, 2026, ~11:30 PM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: PR #75, branch `lead/wallet-fixes`, head `6db6737` (fixes `5c9fba9`, shots `6483d18`, unfinished-state UI `6db6737`), graded against r1 (`0d414a1`)
- Checklist: 24/27 = 88.9%
- Band: REVISE
- Contest verdict: PLACE (unchanged; r1 findings 2 to 8 are fixed; the new Finish path needs two guards and a home-screen fix)

## How I observed

- Re-loaded `critique/CRITIC.md` and `critique/anti-slop.md`; neither changed since r1.
- Read `git diff 0d414a1..HEAD`. Server: `lib/product/{agents,owners,router}.mjs`. Client: `wallet-owner.mjs`, `pages/owner.mjs`, `ui.mjs`, `api.mjs`, `owner.html`, `pages.css`. Tests: `ui.test.mjs`, `product.test.mjs`. Also re-read `treasuryFund`, `attachWalletAgent`, `afterMint` and `store.put` (`once` defaults to true: a set-if-absent).
- Judge tests: `cd app/judge && nice -n 10 node --test --test-concurrency=2` gives 108/108 pass. I did not run the demo-mode create end to end against testnet; the demo path is graded from code.
- Opened all 9 PNGs in `design/system/shots-live/wallet-fixes/`. The unfinished and expired shots are crops of the create section, and they use Agent 1967 as a stand-in.

## r1 findings: status

| r1 | Status | Evidence |
| --- | --- | --- |
| 1 stranded agent | Partly fixed | `unfinishedLine` names the agent and the step it missed. Finish re-attaches and skips receive names already in `done` (test "a refused pin names the agent…": the bind is signed once). New problems: findings 1 to 4 below |
| 2 note and silent skip | Fixed | Note: "…The demo service deploys the agent’s wallet and, while the demo treasury has test CCD, sends it 50 CCD." A skip other than "funded" streams "The demo treasury couldn’t fund it just now. Send it test CCD under Fund." (`agents.mjs:257`). Tested |
| 3 lines away from control | Fixed | `#create-status`, `#write-status` and a `.ask-status` inside the card take `WalletError` lines. Server lines still go to `#error` |
| 4 stale view after failed read | Fixed | `unreadAgent` clears name, status ("Not read yet"), badge, console link, lending. Focus goes to `#agent-h` unless the view is the new agent's |
| 5 wordless final read | Fixed | `progress.say('Opening Agent N…')` before `loadMe(agentId)` |
| 6 focus and missing extension | Fixed | Refocus on Connect after an error. Missing extension is a `WalletError`, worded for Connect or for other actions. Tested |
| 7 staged shot | Fixed | `owner-wallet-created-1440x900.png` now shows the five real items (paid 18 CCD, card pinned, wallet bound, 50 CCD received, registered), which match production's `/agents/1967/activity`. The 390 shots of the refused line and the create note were added |
| 8 counter on wallet waits | Fixed | No seconds while the label ends with "confirm in your wallet…". Tested with mock timers |
| 9 source-regex test | Half fixed | The regex test was removed, but nothing replaces it for the owner page's order (read the agent, then move focus). See finding 6 |

## Checklist (anti-slop section 6), new and changed states

| Item | Answer | One line |
| --- | --- | --- |
| S1 ◆ | YES | "Finish Agent 1967", a red line saying what is missing, one button. Each state reads in 3 s |
| S2 ◆ | YES | The heading and the filled button dominate the unfinished crop |
| S3 ◆ | YES | These are the moments themselves (a refused pin, an expired finish) |
| C1 ◆ | YES, with a condition | Copy matches the code paths. Condition: the unfinished and expired crops show real Agent 1967 links under a state #1967 never had (its card is pinned). Label them as stand-ins and never publish them |
| C2 ◆ | YES | |
| C3 | YES | |
| C4 | YES | |
| T1 | YES | |
| T2 | YES | |
| T3 | YES | |
| T4 | YES | |
| K1 | YES | |
| K2 | YES | Red only for refusals and the stopped step's ring |
| K3 | YES | |
| L1 ◆ | YES | |
| L2 | **NO** | Not "the only primary". When the half-made agent is selected (the catch calls `loadMe(u.agentId)`), the home still renders `#open-console`, a `btn-primary` reading "Tell Agent N what to buy" (`owner.mjs:289`, `owner.html:77`). `renderFinish` and `pages.css:103` hide only the create form. The crops leave this out. I worked it out from code and CSS, not from a full-page render |
| L3 | YES | |
| L4 | YES | |
| M1 to M3 | YES (N/A) | |
| W1 | YES | |
| W2 | YES | |
| W3 | YES | "Agent 1967 is registered and its wallet is bound, but its Agent Card isn’t pinned yet. Close any open Concordium Wallet window or tab, then press Finish Agent 1967." Plain and specific |
| N1 | YES | |
| N2 | **NO** | Not every Finish state is designed: there is no way out when Finish can't succeed (finding 2), and after a reload the Finish button is unexplained and, on a phone, last on the page (finding 1) |
| N3 | **NO** | Still no `impeccable` or `deslop` pass recorded |

`Score 24/27 · hard-fails: none · NOs: L2, N2, N3 · biggest fix: make Finish the single action on the whole page, with a way out`

## Findings (by severity), each with the fix

1. **A half-made agent's home still offers "Tell Agent N what to buy", and Finish can end up out of sight.** `pages/owner.mjs:131-143` (renderFinish), `owner.mjs:289`, `pages.css:103`, `pages.css:186,192` (`#create` is order 8 or 9 on narrow screens).
   - Bind refused: the agent has no registered wallet, so any purchase is refused.
   - After a reload, `#create-status` is empty: the owner sees "Finish Agent N" at the bottom of the page with no reason, under a filled console button for that agent.

   Fix: when `session.unfinished()?.agentId` is the selected agent, hide `#open-console`. Set `#agent-status` to "Not finished: its wallet isn’t bound yet" (or "…its Agent Card isn’t pinned yet"; keep the pending receive name in `u`). Add `body.create-unfinished #create { order: 2 }` (or put the Finish button in the agent home) so Finish is the one filled button and sits near the top on a phone. In `renderFinish`, when `#create-status` is empty, write `unfinishedLine(u.agentId, pendingReceiveName)` there.
2. **No way out when Finish can't succeed; Create agent stays hidden for up to an hour.** `owner.mjs:205-212` with `agents.mjs:229-238`. Only `code: 'expired'` clears the unfinished record. Other attach errors leave Finish as the only control, and every press fails again until the hour passes or the owner signs out:
   - "The chain rejected the register transaction." (400)
   - "That isn’t your register transaction." (403)
   - "The registered agent doesn’t carry this reservation’s wallet." (403)
   - a register that never finalizes (60 s timeout each press)

   Fix: give the permanent ones a code (`rejected`, `mismatch`) and clear the unfinished record on them, bringing Create back with a line that says why. Also add a text button under Finish, "Start a new agent instead", that calls `session.setUnfinished(null)` and re-renders.
3. **Finish can fund the same agent twice.** `agents.mjs:198-217`. The first attach submits the 50 CCD transfer and returns without waiting for it to finalize. Finish calls attach again, and the only guard is `receivedFrom`, which reads the wallet proxy's finalized history. If the owner refuses the bind and presses Finish before that transfer is finalized and indexed, a second 50 CCD goes out. A stale-window rejection is near-instant, as on the Dec 7 recording's first try. The hourly `bump` counts but doesn't dedupe.

   Fix: claim once per wallet before sending: `if (!(await store.put(`treasury/funded/${wallet}`, { at }, { ttlSeconds: 7 * 86400 }))) return skip('funded');` (`store.put` is set-if-absent by default). Pass `store` into `treasuryFund` and add a test that two calls back to back send once.
4. **Finish can ask the wallet to sign the bind or pin twice.** `wallet-owner.mjs:141-149`. A receive name goes into `done` only after `sendAndConfirm` succeeds. If the wallet signed and submitted, but the confirm stream fails (a dropped connection or a 504 from `api.mjs:44/168/170`; that error is not a `WalletError`), the hash is lost and Finish shows. Re-attach then rebuilds `setAgentWallet` with a fresh nonce, and the wallet prompts again: a second bind (or pin) and a second ~318 CCD testnet fee.

   Fix, both sides:
   - Client: store `u.pending = { [receiveName]: hash }` as soon as `send` returns, and on Finish confirm pending hashes before signing anything.
   - Server: in `attachWalletAgent`, omit `setWallet` when `record.agent_wallet === wallet.address`, and omit `setUri` when `record.agent_uri === card.url` and the metadata hash matches, so the chain decides what's left.

   Add a test: send succeeds, confirm throws, then Finish signs nothing new.
5. **`unreadAgent` keeps the previous agent's revoked look.** `owner.mjs:247-259`. It doesn't clear `body.agent-revoked`. If the previously shown agent was revoked, the unread new agent's limits, fund and revoke controls stay hidden. Fix: `document.body.classList.remove('agent-revoked')` in `unreadAgent`.
6. **The owner page's create order is untested.** `ui.test.mjs` (r1 finding 9). The regex test was dropped and nothing covers `create()`: read the agent, then focus `#open-console` or `#agent-h`, and Finish keeps Create hidden. Fix: a stub-DOM test of `create()` with a deferred `api.agent`, covering success, a failed read, and a refusal after register (Finish focused, Create hidden).
7. **Shot hygiene.** `design/system/shots-live/wallet-fixes/owner-wallet-{unfinished,finish-expired}-*.png` show "Agent 1967 … Agent Card isn’t pinned yet" with #1967's real CCDExplorer rows, while #1967's card is pinned on chain. Fix: say "stand-in agent number, state staged" in the folder (a `NOTES.md` or the file names) and keep them out of the README and video. Add full-page 1440 and 390 shots of the unfinished state after finding 1, so the whole page is graded, not a crop.
8. **No design pass recorded.** Run `impeccable` and `deslop` on the unfinished, expired and refused states and note the result in the PR (N3).

## What else I checked (no finding)

- **Demo mode:** `create()` calls `api.createAgent` and catches with `isWallet()` false, so no unfinished record, focus to Create agent; `renderFinish` hides Finish for demo owners. "Opening Agent N…" and `loadMe(agentId)` apply to both modes.
- **Deploy idempotency:** attach deploys only while `balanceOf(wallet)` is null, and the first deploy is awaited to finality. A repeat attach never redeploys.
- **Expiry:** the client counts the hour from after the register is signed. The server counts from the reservation, slightly earlier, so the server says `expired` first and the page clears. The expired line sits under Create agent, in place, in red.
- **Register refused** (first prompt): `send` throws before `finishAgent`, so there is no unfinished record and the line is the plain retry.
- **Copy rules:** none of the new strings uses a banned word; no developer voice.

## What would raise the odds

1. Findings 1 to 4. Then one real-extension run (Farmer drives): refuse the pin, reload, Finish, buy. Film it for the submission video's wallet beat.
2. Keep the finished-agent home (`owner-wallet-created`) as the README's wallet-owner shot. It is real and internally consistent now.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

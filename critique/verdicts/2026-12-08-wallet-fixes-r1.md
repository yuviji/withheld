# Verdict: Withheld / owner app with a real wallet (PR #75, r1)

- Date (America/Los_Angeles): Mon Dec 7, 2026, ~10:50 PM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: PR #75, branch `lead/wallet-fixes`, head `233a630` (code `32dd7d6`, shots `233a630`)
- Checklist: 25/27 = 92.6% for the flow (frames 1 to 3 plus observed code paths). Frame 4 (`owner-wallet-created`) graded alone: C1 NO (hard fail), so do not use it.
- Band: REVISE. The score is in the SHIP band, but the PR's own claim 3 (a refused wallet request leaves no dead state) is false for the create flow, and one evidence frame shows a staged state.
- Contest verdict: PLACE. A real Concordium Wallet for Web owner flow is the biggest credibility lift Simon named. These fixes move it toward WIN once the refusal paths are honest.

## How I observed

- Read `git diff origin/main...HEAD` (owner.html, pages/owner.mjs, wallet-owner.mjs, ui.test.mjs), plus `ui.mjs` (stepLog, stepButton, busy, fail) and `lib/product/agents.mjs` (createAgentDemo, attachWalletAgent, treasuryFund).
- Judge tests: `cd app/judge && nice -n 10 node --test --test-concurrency=2`: 105/105 pass, including the 3 new tests. PR CI: changes, test and ci-ok all pass.
- Opened all four PNGs in `design/system/shots-live/wallet-fixes/` at full size.
- Recording `pitch-videos/concordium/wallet-tap/owner-flow-agent1967-raw.mp4`: one frame every 4 s from 0:55 to 2:11, as a contact sheet.
- Production reads (no writes): `GET /api/v1/agents/1967/activity` (5 items) and `GET /api/v1/agents/1967`, timed 3 times (0.43 to 0.87 s).
- I did not run the extension and did not exercise a refusal live. Refusal paths are graded from code and the stand-in tests.

## The three claims

1. **Create note: true in the normal case, not in every case.** The wallet signs exactly three update txs: register, plus `walletTxs` = bind and pin (`wallet-owner.mjs:113-121`, `agents.mjs:252`). The server deploys the wallet only if it is not on chain yet (`agents.mjs:237`). It funds through `treasuryFund`, which returns null and streams **no step** when any of these hold: no treasury, a failed balance read, treasury under the 2,000 CCD floor, an earlier treasury transfer to that wallet, the hourly cap hit (10 by default, `context.mjs:27`), or a failed send (`agents.mjs:199-210, 248`). In that case "The demo service sends two more: … fund it" is false, and the agent starts with 0 CCD with nothing on screen saying why. The demo-mode line (five transactions) matches `createAgentDemo`. **Wording change needed** (finding 2).
2. **Spinner: the root cause is plausible and the fix is correct.** The recording shows it: from 1:23 to 2:07 the button is a wordless spinner while the page still shows "Agent 1966" and "Tell Agent 1966 what to buy". The wallet popup took over the screen for each of the three signatures (1:07, 1:31, 1:47). The "confirm in your wallet" steps had no `event: 'step'`, so `stepLog` dropped them (`ui.mjs:71`). The new `event: 'step'` on both `onStep` calls, the `stepButton` label, and `await selectAgent → refreshAgent` fix this, as the "creating" shot shows. Residuals: findings 4 and 5.
3. **Refusal line: right at Connect; not in place elsewhere, and the create flow strands an agent.** See findings 1 and 3.

## Regression check: `loadMe` now waits for the agent read

- **Latency.** Demo and wallet sign-in add one agent read (0.4 to 0.9 s measured on production), and only when the owner already has an agent; a new owner has none, so no wait. In `write()` the extra `refreshAgent` runs in parallel inside `Promise.all`, so nothing measurable is added. Acceptable.
- **Errors.** `refreshAgent` swallows its own errors (`owner.mjs:191`), so `loadMe` never rejects because of the read; nothing is left in a dead busy state.
- **Stale "Active".** Not new, but the PR now depends on it: if the new agent's read fails after a create, the page keeps the previous agent's render (name, "Active", badge, "Tell Agent 1966 what to buy" linking to `/agent?agent=1966`), while the picker already says the new agent. Focus then moves onto that stale link (finding 4).

## Checklist (anti-slop section 6)

Frames: 1 `owner-wallet-refused`, 2 `owner-wallet-create`, 3 `owner-wallet-creating`, 4 `owner-wallet-created`.

| Item | Answer | One line |
| --- | --- | --- |
| S1 ◆ | YES | Each frame reads in 3 s: refused sign-in, set limits then create, a named step waiting, the new agent home |
| S2 ◆ | YES | "Be the owner." / "Create an agent" plus the black button / "Agent 1967" with its hand and the lend card |
| S3 ◆ | YES | The moments themselves (refusal next to Connect, the button naming the signature it waits for), not a shell tour |
| C1 ◆ | YES for 1 to 3; **NO for 4** | Frame 4 shows "Wallet balance 32.00 CCD" (50 funded minus the real 18 CCD payment) above "Activity: Nothing yet. Payments, refusals and your registry writes show here." Production lists 5 items for #1967 (register, 50 CCD treasury, bind, pin, the 18 CCD payment). That is a staged state |
| C2 ◆ | YES | No KPI strips or meters |
| C3 | YES | Agent 1967, its hand, a real badge `JyP9XByCj7eRRKgUXhu5w`, the real owner account |
| C4 | YES | The only figure added is the seconds counter on the button, and it is the evidence of the wait |
| T1 | YES | Four sizes per frame at most; the error line uses the small size, set apart by colour |
| T2 | YES | Inter UI, Source Serif reading, Geist Mono addresses, each in its role |
| T3 | YES | No eyebrows; the smallest text is the t-small note (well above 11 pt) |
| T4 | YES | Serif reading lines about 60 characters on the 560 px column |
| K1 | YES | Six named tokens; nothing added |
| K2 | YES | Red `#C4302B` only for the refusal line: 4.97:1 on Counter `#F3F3F1` (AA for small text), 5.52:1 on white |
| K3 | YES | No glow |
| L1 ◆ | YES | No grids |
| L2 | YES | One filled button per frame |
| L3 | YES | Step dots and spinners mark real state changes |
| L4 | YES | Only the lend card is raised, as passed in r2 of owner-flat |
| M1 | YES | No new motion. The counter ticks once a second. The spinner already had a reduced-motion path, not re-checked |
| M2 | YES (N/A) | |
| M3 | YES (N/A) | |
| W1 | YES | Product nouns throughout |
| W2 | YES | No emoji; labels are verbs |
| W3 | YES | "The wallet didn't approve the sign-in. Close any open Concordium Wallet window or tab, then press Connect Concordium Wallet again." sounds like a person, with no developer words. A test bans error/reject/undefined/extension from the lines |
| N1 | YES | The real wallet extension is the native surface |
| N2 | **NO** | Error states not designed in place for prove, write and create (the words go to `#error` at the top of `main`, away from the control), and focus is not returned to Connect after a refused sign-in (finding 6) |
| N3 | **NO** | No `impeccable` or `deslop` pass on these states is recorded in the PR or commits |

`Score 25/27 · hard-fails: C1 on frame 4 only · NOs: N2, N3 (C1 on frame 4) · biggest fix: an honest create-refusal path (finding 1)`

## Findings (by severity), each with the fix

1. **A refused bind or pin strands a half-made agent, and the line tells the owner to make another.** `app/judge/public/withheld/wallet-owner.mjs:118-120` and `app/judge/public/withheld/pages/owner.mjs:156-158`. By the time the wallet asks for the bind, the agent is already registered, its wallet deployed and usually funded. Refusing the bind throws `WALLET_LINES.send` ("…then try again"). Pressing Create agent again registers a **new** agent (a new reservation and wallet index), and the first one stays with wallet "none" and "Agent Card not pinned yet", with no way in the UI to finish it. The catch also skips `loadMe()`, so the stranded agent doesn't appear until a reload. Fix: in `createAgent`, on a failed `sendAndConfirm`, throw a `WalletError` whose line names the agent: "Agent 1968 is registered, but its wallet isn't bound yet. Close any open Concordium Wallet window or tab, then press Finish Agent 1968." Keep `{ reservation, txHash }` in the session and offer that Finish button, which re-calls `api.attachAgent` (the server says a repeat is harmless, `agents.mjs:221`) and signs only the remaining `walletTxs`. Call `loadMe()` in the catch so the agent shows. At minimum, make the line say the agent exists and is unfinished, never just "try again".
2. **The create note promises a funding the server may skip, and the skip is silent.** `owner.mjs:84`, with `agents.mjs:199-210, 248`. Change the copy to: "Your wallet asks you to approve three testnet transactions: register the agent with your limit, bind its wallet, pin its Agent Card. The demo service deploys the agent's wallet and, while the demo treasury has test CCD, sends it 50 CCD. Each shows here with its CCDExplorer link." This also fixes the "register it" / "bind its wallet" pronouns, which read as if they mean the owner's wallet. In `attachWalletAgent`, when `fundTx` is null, stream a step: `{ event: 'step', id: 'fund', status: 'done', label: 'Not funded: the demo treasury is paused. Send it test CCD under Fund.' }` so the owner knows why the balance is 0.
3. **Refusal words for prove, write and create land at the top of the page, not next to the control.** `owner.mjs:285` (write), `owner.mjs:350` (answer), and `owner.mjs:158` (create) all `fail(err, x)` into `#error` (`owner.html:26`). On a write, `focusNext(steps.lastElementChild)` scrolls to the stopped step, so the reason is off screen. On a phone the ask sheet is `order: 4`, below the fold. The PR body's "in place, for proofs and signing" is not what the code does. Fix: on `x?.name === 'WalletError'`, `say(#write-status, x.line, 'error')` for writes (the element is already in `where`). For the ask card, add a `p role="status"` inside the `li` and say the line there. For create, add a status line under `#create-agent`. Keep `#error` for server lines, as the Connect path already does.
4. **A failed read after a create leaves the previous agent's "Active" home and focuses its link.** `owner.mjs:152-155` and `owner.mjs:183-193`. Fix: in `refreshAgent`, when the read fails and `store.get().view?.agentId !== agentId`, clear the stale render: set `#agent-h` to `Agent N`, put the status to "couldn't be read just now", hide `#open-console` and the badge. In the create handler, focus `#open-console` only if `store.get().view?.agentId === agentId`; otherwise focus `#agent-h`.
5. **The button says "Create agent" and spins during the final read.** `owner.mjs:149`. `progress.restore()` runs before `await loadMe()`, while `busy` keeps the spinner on, so for 0.4 to 1 s after the third signature the button reads like the idle state, which is the original complaint in small form. Fix: before `loadMe()`, call `progress.onEvent({ event: 'step', id: 'open', status: 'started', label: `Opening Agent ${agentId}` })`, and restore only in `finally`. That step would also appear in the list, so either give it `done` status after the read, or set the button text directly.
6. **Focus is lost after a refused sign-in.** `owner.mjs:41-61`. `busy` disables the focused Connect button (in Chrome, focus falls to `body`) and doesn't restore it. Fix: after `await busy(...)`, if the status shows an error, call `focusNext($('#wallet-connect'))`. Also make the no-extension case a `WalletError` ("Concordium Wallet for Web isn't installed or enabled in this browser. Add it, then press Connect Concordium Wallet again.") so it shows under Connect rather than at the top (`wallet-owner.mjs:20`).
7. **Frame 4 is staged and must not be used.** `design/system/shots-live/wallet-fixes/owner-wallet-created-1440x900.png`. The balance comes after the real 18 CCD purchase, but the activity is empty (C1 hard fail for this frame). Fix: re-shoot after `loadActivity` resolves (wait for `#activity-read` to read "Read from the chain…"), so the five real items show. Or shoot a newly created agent before it buys. Also add 390 px shots of the refused line and the wallet create note; this PR changes both copy blocks and none are shot on a phone.
8. **The counter ticks while the owner reads the wallet popup.** `ui.mjs:106-110` on "Pin the Agent Card: confirm in your wallet… 6 s". The comment justifies the counter for chain finalization; on a wait for the person it reads as a nag. Optional fix: skip the counter when the label ends in "confirm in your wallet".
9. **One new test checks source text, not behaviour.** `ui.test.mjs`, the 'owner page create' test with regexes over `owner.mjs`. Refactors will break it, and it can pass while behaviour regresses. Optional fix: drive `selectAgent` and `loadMe` with a stub DOM and a deferred `api.agent`, and assert that focus moves only after the read resolves.

## What would raise the odds

1. Findings 1 to 3. A judge or Yuvraj who refuses one prompt while filming should land somewhere honest and recoverable, not with a stranded agent.
2. Re-shoot frame 4 with the real activity, then cut the recording's create section (1:00 to 2:10) against the fixed button for the submission video.
3. Re-run this flow once with the real extension after the fixes (Farmer drives the browser): refuse the bind once, finish it, buy. That is the strongest proof of the wallet path.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

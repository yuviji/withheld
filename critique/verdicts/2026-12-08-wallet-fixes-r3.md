# Verdict: Withheld / owner app with a real wallet (PR #75, r3, final)

- Date (America/Los_Angeles): Tue Dec 8, 2026, ~12:15 AM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: PR #75, branch `lead/wallet-fixes`, head `2f8b6fa` (fixes `b375489`, design pass `0eec7c7`, shots `2f8b6fa`), graded against r2 (`176cfd0`)
- Checklist: 26/27 = 96.3%
- Band: SHIP. **PASS on one merge condition** (finding 1: one attribute and a re-shot, no re-grade needed)
- Contest verdict: PLACE, moving toward WIN. The real-wallet owner flow now survives a refusal, a reload and a dropped connection without a double charge or a dead end. That is the credibility Simon asked for.

## How I observed

- Re-loaded `critique/CRITIC.md` and `critique/anti-slop.md`; neither changed since r1.
- Read `git diff 176cfd0..HEAD`. Server: `lib/product/{agents,owners}.mjs`. Client: new `create-flow.mjs` and `unfinished.mjs`, plus `wallet-owner.mjs`, `pages/owner.mjs`, `ui.mjs`, `owner.html`, `pages.css`. Tests, and `design/system/shots-live/wallet-fixes/impeccable-deslop.md`. Checked that `cardBytes` is deterministic (no time or randomness), so "already pinned" compares like with like. Checked that the store's `put` is write-once (`ARCHITECTURE.md:70`, Redis `SET NX`).
- Judge tests: `cd app/judge && nice -n 10 node --test --test-concurrency=2` gives 112/112 pass.
- Opened the full-page stand-in shots (1440 and 390) and the 390 reload shot; the r2 crops I had already seen.
- I did not run a live wallet or demo create against testnet in this round; behaviour is graded from code and the new tests.

## r2 findings: status

| r2 | Status | Evidence |
| --- | --- | --- |
| 1 console and buried Finish | Fixed (steady state) | When the unfinished record matches the agent, or an Active agent has no wallet, `renderAgent` says "Not finished: …" and hides the console and badge (`owner.mjs:298-309`). On a phone, `#create` is moved to order 2. After a reload, `renderFinish` writes the line ("…Press Finish Agent N.") as a notice. The full-page shots at 1440 and 390 show one filled button. The loading moment is not covered (finding 1) |
| 2 no way out | Fixed | Permanent attach errors carry a code (`mismatch`, `rejected`, `unfinalized`, `expired`). `createFlow` drops the record on any of them and focuses Create agent with "Agent N can't be finished: … Press Create agent to start a new one." "Start a new agent instead" is always offered under Finish. Tested |
| 3 double fund | Fixed | `treasuryFund` claims `treasury/funded/<wallet>` write-once before sending (`agents.mjs:213`). Test: two back-to-back calls send once, and the second reports `funded` |
| 4 double sign | Fixed, on both sides | Client: the hash is kept in `u.sent` the moment the wallet returns it. Finish confirms it first; a lost answer keeps the hash, a chain rejection re-signs. Server: `walletTxsLeft` leaves out the bind when the registry shows that wallet, and the pin when the URL and hash match. Tests: "a bind the wallet sent but whose confirmation was lost is confirmed, never signed again" (one bind, one pin), and the four `walletTxsLeft` cases |
| 5 revoked look | Fixed | `unreadAgent` removes `agent-revoked` |
| 6 create order untested | Fixed | `create-flow.mjs` is DOM-free and tested: read before focus, a failed read focuses the heading, a refusal offers Finish, a rejected register gives Create back, demo mode focuses Create |
| 7 shot hygiene | Fixed | Stand-ins are named `owner-wallet-standin-*`, and `impeccable-deslop.md` item 10 says to keep them out of the README and video |
| 8 design pass | Fixed | `impeccable-deslop.md`: `aria-describedby` on Connect and Finish, a refused prompt's step reads "…: not signed", the way-out link centred, deslop cleanups, tests green before and after |

## Regressions checked

- **Demo-mode create:** `unfinished()` returns null for a demo owner, so there is no Finish, no record and no "Not finished" from the record. Success goes run, then "Opening Agent N…", then the agent read, then console focus. Failure goes to the page alert and focuses Create agent, as the test "demo.focus === 'create'" shows. Demo agents are always bound, so the no-wallet fallback never fires for them.
- **Attach idempotency:** a repeat attach never redeploys (the deploy is awaited, then the balance is non-null). It never re-funds (the write-once claim, and the chain history when finalized). It never asks for a bind or pin the registry already shows. Within one tab the client also never re-signs a hash it already sent.
- **Copy:** the new lines use no banned words and no developer voice. "can't be finished: the chain refused its registration." and "…didn't go through in time." are plain.

## Checklist (anti-slop section 6)

All YES except **L2** for one frame: `owner-wallet-standin-unfinished-reload-390x844.png` shows, under "Finish Agent 1967", the placeholders "Agent" and a filled "Tell your agent what to buy" (finding 1). The steady-state frames at 1440 and 390 have one filled button. C1 is YES on the condition already recorded: the stand-ins are internal only, since they pair #1967's real activity (card pinned, paid 18 CCD) with a staged "not pinned yet". N3 is now YES.

`Score 26/27 · hard-fails: none · NOs: L2 (reload loading frame) · biggest fix: hide the console link until the agent is read`

## Findings (by severity)

1. **BLOCKING for merge (no re-grade needed): the console link shows while the agent loads.** `app/judge/public/owner.html:77` renders `#open-console` ("Tell your agent what to buy", `btn-primary`) visible by default. `selectAgent` shows `#agent` before `refreshAgent` returns (0.4 to 0.9 s on production in r1's timing, longer on a slow link). After a reload with an unfinished agent, the phone shows Finish and then a second filled button for an agent that can't buy, as the builder's own reload shot shows. This flash predates the PR for every owner, but this PR's claim ("hides its console") and its new top-of-page Finish make it visible.
   - Fix: add `hidden` to `#open-console` in `owner.html:77`; `renderAgent` already shows it when allowed. Optionally set `aria-busy="true"` on `#agent` until the first view renders.
   - Re-shoot the 390 reload frame after `#agent-status-line` has text. The lead can verify both; no critic round needed.
2. Non-blocking: **a failed registry read can say "Not finished" about a healthy agent.** `owner.mjs:302` infers "its wallet isn't bound" from `!v.wallet`. `agentView` returns `wallet: null` also when the `agent_of` read itself failed (`agents.mjs:72-88`, settled to undefined). A transient read failure would then hide a finished agent's console and badge with a false reason. Fix: infer only when the record was read (`v.owner != null`); otherwise show the existing "couldn't be read" wording.
3. Non-blocking: **the treasury claim comes before the hourly cap check.** `agents.mjs:213-214`. If `bump` throws (cap hit) or the send fails after the claim, that wallet is never treasury-funded for 7 days, though nothing was sent. The first attach shows "couldn't fund it just now… Send it test CCD under Fund", so the owner has a path. On a later Finish the skip reads `funded` and shows no step. Fix when convenient: `bump` first, then claim, and release the claim on a failed send if the store offers a delete.
4. Non-blocking, **accepted (builder's note):** `unfinalized` drops the Finish record. A register that hasn't finalized in 60 s was almost always never accepted. If it lands later, the fallback in `renderAgent` labels it "Not finished: its wallet isn't bound." with no console, and Revoke is available. Honest; no money stranded (attach throws before deploy and fund).
5. Non-blocking, **accepted (builder's note):** a half-made agent still shows its lend card with "Stop lending…". That is a valid owner-signed registry write and does no harm; hiding it would add an empty state for little gain.
6. Non-blocking, **accepted (builder's note):** see finding 3 for the failed send after the claim.
7. Non-blocking: **the stand-in shots contradict themselves by construction** ("Not finished: its Agent Card isn't pinned yet" beside an activity row "Agent Card pinned"). They are labelled; keep them out of every public asset. If a public unfinished shot is ever wanted, take it from a real throwaway agent whose pin was refused.

## What would raise the odds

1. Land finding 1, merge, and run the production e2e. Then one real-extension take (Farmer drives): refuse the pin, reload, Finish, buy. That is the wallet beat for the submission video.
2. Finding 2 before judging days: a flaky read during judging would otherwise print a false "Not finished".

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

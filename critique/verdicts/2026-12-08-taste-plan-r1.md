# Verdict: Withheld / taste plan (A) and the built "Two hands" moment (B), round 1

- Date (America/Los_Angeles): Tue Dec 8, 2026, about 12:30 AM PT
- Grader: Claude critic (rubric in critique/: CRITIC.md, anti-slop.md; STATE.md copy rules; design/system/DIRECTION.md, tokens.css)
- Sign-off: pending Simon
- Artifacts and commits: A = `design/taste-plan.md`, `design/assets/prompts.md` (`5cae446`). B = `492220a`, `03c1b3d`, `f7e7dbf` on `lead/taste` (diff `5cae446..f7e7dbf -- app/`), frames `design/system/shots-live/two-hands/`
- Checklist: A is a plan, not a render: not scored. B: 25/27 = 93% (NOs: N2, N3)
- Band: A **REVISE** (two doc fixes). B **REVISE**: the frames score in the SHIP band, but two blocking behaviour findings stand (the shop's line shows before the shop has checked, and the refused branch was not built)
- Contest verdict: **PLACE**. With Two hands finished (waiting, writing and refused all on one receipt) and the redacted card shipped, it's a credible WIN: no other entry will have a shop sign in its own hand.

## How I checked

- Read the plan, the prompts file, Jony's `design-kb/withheld.md`, DIRECTION §3, §6 and §7, tokens.css and STATE copy rules.
- Spot-checked the plan's code claims with `git grep` at `5cae446`. `.hand.writing` existed only in base.css:168 and nothing applied it (true). The pages.css:20 `::before` spinner and the base.css:295 rotating `.mark` exist (true). `#agents-empty`, `stepButton`, `.id-hand.revoked`, `drawBottle`/`#feature-bottle`, `loadRequests`/`.ask-card`, `renderAgent`/`#lend-controls`/`api.setConsent`, `--shadow-float` on `.lend`, `--radius-paper` 4 px, `href="data:,"` on every page, bar widths 112/72/60/84/104 and "Private, not anonymous: the proof carries a credential ID." all exist (true). At `5cae446` the `signed` event carried only `agentPublicKey`, `paymentSigHex` and `amountCcd`, and `submitted` had no `receipt`. The plan lists `shopName`, `slipLine` and `receipt` as already there; `492220a` added them.
- Checked the Grok Imagine spec against `hackathon-hq/tools/imagine/gen.py`: aspect `1:2` is allowed, and `--only`, `--force`, `--max-images`, `--contact-sheet` and `--dry-run` all exist. It's compatible.
- Read the whole app diff and `packages/withheld-shop/src/shop.mjs` (`pay` and `receiptOf`) to trace where the keys and signatures come from.
- Tests: `cd app/judge && nice -n 10 node --test --test-concurrency=2` gave **114/114 pass, 0 fail** (3.99 s), including the new `hand-ink` and order-lines tests.
- Re-rendered the frames myself: `PLAYWRIGHT_CORE=<npx playwright-core> node app/judge/public/dev/two-hands-frames.mjs /tmp/critic-th/frames`. Result: `{"390":{"equalToStatic":true,…},"1440":{"equalToStatic":true,"settled":{"masks":0,"pending":0,"writing":0}}}`. The script's default playwright path doesn't exist on this Mac.
- Ran my own Chrome checks (`/tmp/critic-th/check.mjs`, not committed):
  - Reduced motion (`reducedMotion: 'reduce'`) then `cosign()` gives `{"pens":0,"masks":0,"anims":[],"writing":0,"paths":2,"pendingLines":0}`: drawn at once, nothing running.
  - Calling `cosign()` twice (animated, then `animate:false`) leaves 2 hands, so it's idempotent.
  - A waiting receipt is 461 px tall, and the refused receipt `finish()` builds for the same order is 404 px (`/tmp/critic-th/refused-*-1440.png`).
- Looked at every committed frame: waiting, t000, t150, t300, t450, t600, t800 and static at 1440, and waiting, t300 and t800 at 390.

## A. The plan: REVISE

It's specific (triggers named by event and function, a choreography table, files, verify steps), honest about the code with one exception (below), and shippable. The cut line is at 8.25 h, assets are cut at 2 PM PT, and there's one batched merge with the production e2e afterwards, so the live product isn't risked. The anti-slop list is explicit. The judge retell in §8 is real. Most push-backs on Jony are right: the trigger on `submitted`, not `signed`; no Address row (not a Concordium attribute); no "This is all … learns" (it breaks the "nothing else" rule); no confirm sheet on a reversible act; no Refused colour on a non-refusal; no generated guilloche, storefront, basket, docs header or refusal art; four bottles, not eight. Two things must change before it's the spec the next builder and critic grade against.

### Blocking

1. **Moment 1's motion is specified as a wipe, and the build already proved that wrong.** At `design/taste-plan.md:21` the plan rejects Jony's pen path and keeps "the shipped `clip-path` wipe". At `:64` it says "the `write-on` clip wipe left→right … `--ease-out`". A left-to-right clip is exactly the wipe a pen must not be. The builder kept Jony's intent with a centreline mask, which is right.
   - Fix: rewrite row :21 as "Adapt: sigPath is a filled outline, so the reveal is a mask whose stroke is the outline's own centreline (`hand-ink.mjs`), dashed from length to 0".
   - Rewrite :64 as "the shop's hand writes on along its pen path, `--dur-ink` 600 ms, `--ease-pen`".
   - Amend `:186` ("no new … easing curves") to name `--ease-pen` as the one exception, added as a token (see B, finding 4).
2. **The plan contradicts itself on records.** §6 at `:176` says "nothing replays on a record". §3 at `:68` replays the landing's *recorded* Agent 1926 receipt once per session, and §7 item 5 schedules it. Pick one.
   - My call: keep it. It's the only way a cold judge sees the hero in seconds 0–3 (M2).
   - Write the exception into §6: "except the landing hero, once per browser session, under its caption that names it a recorded payment".
   - Also say there that a receipt page, the owner activity and the shop never replay.

### Optional

3. `:20` and `:55`: say that `shopName`/`slipLine` on `signed` and `receipt` on `submitted` were added in `492220a`. The plan read as if they already existed at `5cae446`.
4. Add to §6:
   - "No layout shift on a state change: reserve the final box." The build shows +72 px at 390; see B, finding 7.
   - "No count-up or ticking numbers."
   - "No line on a receipt that states the shop's fact before the shop has signed." That's the B, finding 1 failure mode, so make it a rule.
   - For A-1 to A-5, the AI-art tells: lopsided glass (mirror-check the silhouette), garbled micro-marks on the label or capsule, a melted wire cage, over-rendered specular highlights.
5. Moment 2: `.bar` with `aria-label="withheld"` on a plain `span` isn't reliably announced. Specify a visually hidden "withheld" text node inside the bar, so the VoiceOver check at `:97` can pass.
6. Moment 2 copy: "The shop learns the line that isn't covered." leans on the same exclusivity the plan used to reject Jony's line. It's acceptable only because the credential-ID line sits right under it. Spec that the two lines stay together at 390 and never get split by the actions.
7. A-7: say the OG card is a PNG rendered ahead of time, committed under `public/`, with an absolute `og:image` URL. Crawlers don't run JS, so "composed in code" has to mean composed at build time.
8. §1's "The one feeling" line ("signed for something it never got to see") is muddled, because the shop did see the fact. Lead with the §8 retell instead: "The shop signed in its own handwriting and still didn't know who I was."
9. Public-tree hygiene: `design/taste-plan.md`, `design/assets/prompts.md` and the future `design/assets/generated/manifest.json` name Farmer, Jony, the critic, Grok Imagine and the model and endpoint. Add them to STATE's pre-public checklist items 2 and 6.

### Assets: worth the risk

They're cut by 2 PM PT, the set ships whole or not at all, every one has a shipped fallback, the spec runs on the real tool, it costs about $0.80 on Farmer's key, and the pixel checks are concrete (chroma ≤ 12, corners ≥ 245, hairlines ≥ 2.5 px in the file). Keep them behind the cut line as written.

## B. "Two hands" as built: REVISE, 25/27

What works, observed:

- **The ink reveals like a pen.** t150 shows only the first downstroke, t300 "Na", t450 everything but the tail, and t600 is complete. It's a reveal along the stroke, not a fade or a wipe.
- **t800 = static,** byte-equal at both widths (my rerun).
- **Reduced motion** is drawn at once: no mask, no animation.
- **Records never animate.** Only `cosign()` passes `'writing'`, `receiptView` never does, and `finish()` passes `animate:false`, which is a no-op once co-signed. The landing, receipt page and activity are untouched.
- **The agent's hand comes from the `signed` event's real `agentPublicKey`/`paymentSigHex`** (agent.mjs:39). It's identical before and after co-signing (waiting vs t000).
- **No shift at 1440:** the badge row and meta date are held.
- **Stored signatures** are keyed by tx hash, written only from this deploy's own 200 pay answer, and returned only when the shop key (and the agent key, when it was read) match the chain read-back. A different shop key gets nothing (tested).
- **Old receipts** without kept hands fall back to key-only hands with `signaturesRecovered:false`, and `KNOWN` still applies.
- **The `--ease-pen` deviation is right.** `--ease-out` (0.22,1,0.36,1) puts about 80% of a dash reveal in the first quarter, which reads as a stamp. The frames show (0.4,0.2,0.4,1) gives a pen's pace with a quick tail.

### Blocking

1. **The waiting receipt states the shop's line before the shop has checked.** At agent.mjs:39 `showWaiting` passes `line: e.slipLine`, so for the whole pay call (verifier, registry, submit, finalize: seconds) the shop column already reads "21 or older. Name withheld." in Withheld grey (`waiting-1440.png`, `waiting-390.png`). On every shop-stage refusal (stop lending, revoke, over limit after "Try anyway") the judge first sees the shop's statement, then "Refused". That breaks the plan's own rule ("motion lands after the truth, never before") and the Moment 3 payoff ("the shop's line stays empty"). It also isn't the spec: `taste-plan.md:63` says "Checking before it signs."
   - Fix: in the pending branch of `receiptView` (receipt-view.mjs:136), render the shop line as `h('p', { class: 'sign-line pending t-small muted' }, 'Checking before it signs.')`. Give it a `min-height` equal to the title-size fact line's box at each breakpoint, so nothing shifts.
   - In `cosign()`, swap in the `slipLine` only on settle (after the ink), with the 180 ms state transition (opacity).
2. **The refused branch of Moment 1 isn't built, and the new waiting receipt makes refusals worse than before.** At agent.mjs:124–131, `finish()` still `replaceChildren()`s and appends a different refused receipt. It has no item row (no `lines` passed) and is 57 px shorter (461 → 404 px measured), so a shop-stage refusal now pops from one receipt to another. `taste-plan.md:66` and §7 item 1 ("waiting → writing → refused") require it in place.
   - Fix: add `el.refuse(next)` next to `el.cosign` in receipt-view.mjs. It replaces the head with the refused head ("Refused" in Refused, cross-faded over `--dur-state`; meta "Agent N · nothing sent"), sets the pending line to the refusal line verbatim in Ink at title size, keeps the shop rule empty, keeps the item row and sets the footer to "18 CCD. Nothing was sent to testnet."
   - In `finish()`, call `live.refuse(…)` when `result.outcome === 'refused' && live`, and keep `replaceChildren()` only when no live receipt exists.
   - Pass `checkout?.lines` to the refused receipt in both paths.
   - Shots: `two-hands-refused-{000,180}-{1440,390}.png` from the harness (add `?mode=refused`).

### Optional (fix before the batched merge if time allows)

3. **Stop during the wait.** agent.mjs:83: after Stop, the waiting receipt and "The shop is running its checks." stay on screen forever. On abort, if `live && !live.dataset.cosigned`, remove it and hide `#result`, or set the heading to "Stopped watching."
4. **Promote `--ease-pen` to a token.** Add `--ease-pen: cubic-bezier(0.4, 0.2, 0.4, 1)` to both `design/system/tokens.css` and `app/judge/public/withheld/tokens.css`, list it in DIRECTION §6 ("the pen's curve, used only by the shop's ink"), and remove the inline custom property at base.css:170.
5. **Fail closed on the agent key** (order-lines.mjs:51): `!receipt.agentPublicKey ||` accepts the kept agent key unchecked when the chain key read failed. Require `receipt.agentPublicKey && receipt.sponsorPublicKey` and equality for both, and add that case to the product.test.mjs order-lines test.
6. **Stale docs:** `app/judge/ARCHITECTURE.md:47,53` still says read-back signatures are always `null`. Update it to say they're `null` unless this deploy kept them from the pay answer (`signaturesRecovered: true`).
7. **Phone layout jump at the co-signature:** at 390 the footer grows from one placeholder line to three (waiting-390 is 1084 px tall at 2x, t000-390 is 1228 px: +72 CSS px). Reserve the paid footer's height in the pending state (a hidden copy of the paid footer, or a `min-height` at the narrow breakpoint), then fade it in.
8. **Reset per-run state:** `run()` (agent.mjs:69–70) resets `live` but not `checkout`/`checked`. Reset all three.
9. **No test covers the console path** (`showWaiting` → `submitted` → `finish` keeps the same node and doesn't re-animate; refused mutates in place). Add one to ui.test.mjs with a stub DOM, or a `ui-smoke` step. I didn't see `ui-smoke` evidence for these commits.
10. **Local path:** `app/judge/public/dev/two-hands-frames.mjs:14` (like `shots.mjs:14`) hardcodes a `/Users/…` playwright path that no longer exists here. Drop the default (require `PLAYWRIGHT_CORE`). STATE's pre-public grep (item 5) only looks for `/workspace/` and `/home/`, so add `/Users/` to it.
11. **Everything else lands at t0.** The badge, "Paid by", the date and the footer all appear while the hand is still writing (t150). The plan had the footer at +600. Optional: fade the footer and badge in on settle (`--dur-state`), so the ink is the only thing changing during its 600 ms.
12. Plan polish not built: the waiting receipt's entry (opacity plus 8 px, `--dur-state`) and the amount in Withheld until co-signed. Both are cheap.

### Checklist (B, anti-slop §6, graded on the committed frames plus my reruns)

| Item | | Why |
| --- | --- | --- |
| S1 ◆ | YES | A receipt with two signatures and "21 or older. Name withheld." reads in seconds |
| S2 ◆ | YES | The fact line (title size) and the two hands dominate |
| S3 ◆ | YES | The co-signature itself, no shell |
| C1 ◆ | YES | Harness uses Agent 1799's recorded payment keys and signatures (`recorded-runs.json` holds the hash and all three hex values); live path uses event values |
| C2 ◆ | YES | No metrics, meters or social proof |
| C3 | YES | Agent 1799, Demo wine shop |
| C4 | YES | No plots |
| T1 | YES | 4–5 sizes, hierarchy by size and weight |
| T2 | YES | Inter, the hand, Geist Mono for the badge and hash |
| T3 | YES | No caps eyebrows; nothing under 14 px |
| T4 | YES | N/A |
| K1 | YES | DIRECTION's six named colours |
| K2 | YES | Blue only on hands (and the official badge); Refused only for refusal |
| K3 | YES | No glow or gradient |
| L1 ◆ | YES | No grids |
| L2 | YES | N/A on the receipt |
| L3 | YES | No pills, chips or live dots |
| L4 | YES | Paper, hairline, 4 px |
| M1 | YES | Answers a chain event; reduced motion verified; results (hash, links) readable at t0 |
| M2 | YES | N/A (not a teaser) |
| M3 | YES | Exactly one signature motion; nothing replays on records |
| W1 | YES | Product's own nouns |
| W2 | YES | No emoji or sparkle |
| W3 | YES | "21 or older. Name withheld." |
| N1 | YES | Web, native to its page |
| N2 | **NO** | Waiting → refused and stop-during-wait aren't designed (findings 1–3); fix as given |
| N3 | **NO** | No impeccable or deslop record for these commits; run both on the console with a live receipt and log the findings in DIRECTION §11 |

Hard-fails: none. Score 25/27 · NOs: N2, N3 · biggest fix: the waiting shop line says "Checking before it signs.", and refusals change the same receipt in place.

## What would raise the odds

1. Fix B1 and B2, then re-shoot the waiting, t000–t600, refused and reduced frames at 1440 and 390 for round 2.
2. After the batched merge: one real run on production for accepted, and one for stop-lending → refused, recorded at 60 fps. The CCDExplorer hash must match the receipt (plan §3 Verify 3). Nothing in B has run against testnet yet: everything above is the harness plus unit tests.
3. Ship Moment 2 (the redacted card) next. It's the second image people retell, and it costs 2 h.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

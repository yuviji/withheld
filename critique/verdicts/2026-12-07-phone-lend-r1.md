# Verdict: Withheld / owner home on phones, lend card before the facts + CI pins (PR #72, r1)

- Date (America/Los_Angeles): 2026-12-07
- Grader: Claude critic (rubric in critique/; `CRITIC.md` and `anti-slop.md` re-read in full for this pass)
- Sign-off: pending Simon (and Jony for the design request he raised)
- Artifact and commit: PR #72, branch `lead/followups`, head `52dc8e0` (`469bf17` CI, `9c0b9d4` layout, `52dc8e0` shots) on `2cded80`. Shots `design/system/shots-live/owner-flat/` (Agent 1961, testnet).
- Checklist: 27/27 = 100% (no hard fail)
- Band: SHIP
- **VERDICT: PASS.** No blocking findings. Merge condition: none beyond the green `ci-ok` already on `52dc8e0`. After merging, watch the first `ci` push run on `main`, because the paths-filter push path (finding 3) only runs there.
- Contest verdict: PLACE (unchanged; this is a phone ordering fix and CI hardening, with no new depth)

## How I observed

- Read `git diff origin/main` (`owner.html`, `pages.css`, `ci.yml`, `grpc-probe.yml`, 7 PNGs) and all of `pages/owner.mjs` that toggles nodes (`render`, `selectAgent`, `renderAgent`, `write`, `loadRequests`) plus `ui.mjs` `show()`.
- Opened every changed PNG. I cut the tall full-page shots into 1400 px slices (ffmpeg) and read each slice: home, paid and revoked at 390x844; home, paid and revoked at 375x667; and home at 1440x900. I compared them with `git show origin/main:<path>` copies of the same files.
- Served `app/judge/public` statically and drove headless Chrome 158 over CDP from a throwaway script in `/tmp`. Signed out there is no agent, so I unhid the agent sections and filled them with placeholder text. That run was a layout check only: nothing was committed and nothing touched a demo path. I measured box positions at 390, 900 and 1440, with the requests sheet shown and with `#agent-who` hidden, and I read the accessibility tree at 390 and 900.
- `gh api` for every pinned SHA and its tag; `gh pr checks 72`; `gh run view 47829911643 --log` for the `changes` job; Ruby `YAML.load_file` on both workflow files; the paths-filter source at the pinned SHA (`src/main.ts`, `src/git.ts`).

## Evidence

### 1. Shots (phone order, desktop unchanged)

- **1440x900 home, new vs main:** same layout to the pixel. Every block sits at the same y: the "What you lend" label at 142, the card bottom at 696, the button at 861–925, "Create another agent" at 1153, and the right-hand column the same. Only the run data differs: Agent 1961 vs 1941, a different hand, timestamps, and the activity row order. The `.who-head` wrapper does not move anything on desktop.
- **390x844 home:** the order is button "Tell Agent 1961 what to buy", then the "What you lend through Agent 1961" label and the card, then Wallet / Wallet balance / Limit / Lending, then Activity. Nothing overlaps. Main had the facts between the button and the card, so Jony's request is met.
- **"Stop lending ‘21 or older’ to this shop."** is on one line at 390 and at 375, inside the card with clear side padding.
- **Spacing rhythm (measured at 390 in my harness):** `.who-head` bottom to the lends is 32 px, the lends to the facts 32 px, and the facts to Activity 32 px. That is the flex `gap`, even all the way down. `.who .facts { margin-top: 0 }` removes the old 24 px margin so it does not stack on the gap. The shots match: about 36 CSS px of visible gap each side of the card, counting the label's line box.
- **Paid (390, 375):** the card, then the facts with Wallet balance 42.00 CCD, then Activity led by "Paid 18 CCD to the Demo wine shop." with Receipt and CCDExplorer. That reads correctly.
- **Revoked (390, 375):** grey hand, no badge, "Revoked in the Agent Registry". The console button is hidden, so the links lead straight into "Agent 1961 is revoked" / "Nothing it signs will be co-signed." with "Create another agent →", and the facts follow without the Lending row (`show(#agent-lending*, !revoked)`). The new order makes the revoked state read better: the consequence comes before the bookkeeping. See finding 2 for a gap between the two revoked shots.
- **Requests sheet:** with `#requests` unhidden at 390, `.who-head` ends at 626, `#requests` runs from 658, the lends from 806 and the facts from 1098. The sheet sits before the lends (order 4 < 5), as intended.

### 2. CSS correctness and accessibility

- `[hidden] { display: none !important; }` (pages.css:7) already beats any `display: contents`. The new `.who:not([hidden])` guard is redundant but explicit, and correct. With `#agent-who.hidden = true` at 390, the computed display is `none` and the lends move up to `.who-head`'s old slot.
- Nodes `owner.mjs` toggles inside or next to the reordered blocks: `#agent-who`, `#agent`, `#open-console`, `#agent-badge-img`, `#agent-lending-dt` and `#agent-lending`, `#requests`, `#agents-empty`, `#agent-pick-label` and `#create`. `show()` sets `.hidden` on each, so each resolves through the `!important` rule. Only `.who` gets `display: contents` (plus the existing `.owner-left` and `.owner-right` at ≤1100). `write()` appends `#write-steps` and `#write-status` into `section.lends` (a flex item), so on a phone the steps still land inside the card section.
- **`display: contents` on `section[aria-labelledby]`:** in Chrome 158 the accessibility tree at 390 still holds `region "Agent 0000"` with its heading and link, the same as at 900. Older Safari (before 17.4) dropped roles from `display: contents` elements, and there the region would flatten to its children. The heading and controls stay reachable, and the page already does the same to `#agent` (`section aria-label="Your agent"`) at ≤1100. Low impact, accepted.
- **Reading order versus visual order:** the DOM order is `.who-head`, the facts, `#create`, `#requests`, the lends. On a phone a screen reader now reads the facts before the lend card, while the eye sees them after it. The facts are plain text, with no focusable element in the current markup, so tab order through the new reorder is unchanged. See finding 5 for the existing `#create` toggle.

### 3. Tablet 700–1100

- From the CSS: the new rules sit only in `@media (max-width: 700px)`. At 701–1100, `.who` stays a block (order 3) and `.who-head` is an unstyled block, so its children's margins behave as before. The last child is the inline button, the same line box as before, so `.facts { margin-top: 24px }` lands on the same edge.
- Rendered at 900 (`/tmp/pr72-tools/owner-900.png`, placeholder data): name, badge, button, facts (24 px below `.who-head`), then the lend card, Activity, limits, fund, revoke and "Create another agent". That is the same order as main.

### 4. CI

- **SHAs are real tag heads (gh api, today):**
  - `actions/checkout` `11d5960…` is what `v4` points at (lightweight tag, commit 2026-07-16).
  - `dorny/paths-filter` `0e4a8c6…`: `v3` is an annotated tag (`15192bc`) that dereferences to `0e4a8c6` (2026-08-05).
  - `actions/setup-node` `49933ea…` is `v4`.
  - `actions/setup-python` `a26af69…` is `v5`.
- **YAML:** both files parse (Ruby Psych). The jobs are `changes, test, ci-ok` and `owner-credential-link`. GitHub also accepted `ci.yml` and ran it.
- **PR run 47829911643:** `changes` passed in 9 s, `test` in 1 m 6 s and `ci-ok` in 3 s. The `changes` log shows `persist-credentials: false` and `fetch-depth: 2`, then "Fetching list of changed files for PR#72 from Github API", 11 files and `code = true`. On PRs the filter uses the API, not git.
- **Push path, from the source at the pinned SHA:** on a `main` push, base and head are both `main`, so it diffs `github.event.before..main`. It calls `ensureRefAvailable(before)`, which runs `git fetch --depth=1 origin <sha>` only if the commit is missing locally. A `gh pr merge --merge` push makes `before` the merge commit's first parent. That parent is present at depth 2, so no fetch is needed, and the private repo with no credentials is fine. Finding 3 covers the edge case.
- `origin/main` has moved to `e43515a` (PR #73, agent-card files, STATE.md and a verdict). There are no overlapping files, and `git merge-tree` is clean.

### 5. Checklist: anti-slop section 6, 27 items (phone owner home; the visual part of this PR)

| Item | Y/N | Reason |
|---|---|---|
| S1 ◆ | YES | The first phone screen shows the agent's hand, its name, the badge and one black button: who it is and what to do |
| S2 ◆ | YES | The lend card's "21 or older." (title size, the only raised object) now follows the button, so the hero moment is one scroll closer on a phone |
| S3 ◆ | YES | The consequential object (what you lend, and the stop button) leads; no dashboard grid |
| C1 ◆ | YES | Real testnet run (Agent 1961, badge `JyP9X5QK8xerSaFkS8Ri6`, 25/60 CCD limit, 60 → 42 CCD after an 18 CCD payment); the math checks |
| C2 ◆ | YES | No KPI strip, meter or social proof; the facts are a plain `dl` |
| C3 | YES | A named agent with its own key-derived hand and a named shop; no placeholders |
| C4 | YES | Only CCD amounts and times, each the evidence for its row |
| T1 | YES | Same 4–5 sizes as r2; hierarchy by size and weight |
| T2 | YES | Assigned roles kept: sans UI, serif reading line, mono for addresses and the badge string |
| T3 | YES | No tracked-caps eyebrows (the official badge art keeps its own); small text at least 14 px CSS |
| T4 | YES | The card's reading text is about 40 characters a line on a phone, line-height about 1.65 |
| K1 | YES | The palette is unchanged from r2: paper, ink, withheld grey, refused red, signature blue |
| K2 | YES | Black is the one primary action; red only for Revoke and Revoked |
| K3 | YES | No glow or orbs; one soft float shadow, on the lend card only |
| L1 ◆ | YES | A single column; size follows importance |
| L2 | YES | One primary button; "Stop lending" is secondary, and the rest are text actions |
| L3 | YES | No pill stacks or Live dots; the nav is four plain links |
| L4 | YES | No frosted panels; one raised object |
| M1 | YES (N/A) | Stills; no motion added |
| M2 | YES (N/A) | Not a teaser |
| M3 | YES (N/A) | No motion added |
| W1 | YES | "Tell Agent 1961 what to buy", "Stop lending ‘21 or older’ to this shop.": the product's own nouns |
| W2 | YES | No emoji or sparkles; labels are plain verbs |
| W3 | YES | Second-person, concrete ("You prove it once for this agent…") |
| N1 | YES | A native-feeling phone web page with a full-width 56 px primary button |
| N2 | YES | Buttons are at least 44 px and the links have 44 px targets. Revoked, paid and the requests sheet are all handled |
| N3 | YES | Carried from r2. This diff adds no copy or styling beyond order and one margin. I saw no fresh `impeccable` or `deslop` log for it, and I don't think the change needs one |

Score 27/27. No hard fails and no NOs.

## Findings (none blocking; ordered by severity)

1. **The Lending fact now repeats the card directly above it (phone only).** At 390 the card says "21 or older." with "Stop lending ‘21 or older’…", and about 100 px below it "Lending: Demo wine shop: lends ‘21 or older’" says it again. On desktop the two sit in separate columns, so the repeat doesn't show. Fix, if Jony agrees (he listed Lending in the facts himself, so ask him rather than just doing it): in the phone block, add `.who .facts #agent-lending-dt:not([hidden]), .who .facts #agent-lending:not([hidden]) { display: none; }`, or simply `#agent-lending-dt, #agent-lending { display: none; }`, which is safe because hiding never fights `[hidden]`.
2. **The two revoked phone shots show different moments.** `owner-adult-revoked-390x844@2x.png` was taken right after the revoke. Its Activity has no "Owner revoked this agent." row, and the write-step "Revoke Agent 1961 (permanent)" with its CCDExplorer link sits at the bottom of the page. `owner-adult-revoked-375x667@2x.png` shows the row ("Owner revoked this agent. Agent Registry 7:22 AM"). Before either shot goes into the README or a reel, retake the 390 revoked shot after one activity poll (or a reload), so both show the revoke row.
3. **The paths-filter push path only runs after merge, and fails closed on a multi-commit push.** If a `main` push carries more than one new first-parent commit (a fast-forward of several commits, or any force push), `before` is deeper than depth 2. paths-filter then runs `git fetch` with no credentials on a private repo, `changes` fails and `ci-ok` goes red. Today every `main` change is a `--merge` PR merge, so this won't trigger. Watch the first push run after merging. If it ever trips, set `fetch-depth: 0` on the `changes` checkout only.
4. **Nothing updates the pinned SHAs.** There is no `.github/dependabot.yml`, so the pins stay frozen at today's tag heads and security fixes won't arrive. Add a `github-actions` ecosystem entry (weekly). Optionally write the exact version in each comment (for example `# v4.x.y`) so a reviewer can tell which release is pinned.
5. **Existing a11y order issue, not introduced here.** On ≤1100, `#create` ("Create another agent →") sits in the DOM between `#agent-who` and `#agent`. Keyboard users reach it right after "Tell Agent NNNN what to buy" and before the lend card's button, although it is drawn last. On phones the facts are also read before the card now (plain text, no focusable element). There is no free fix. Moving `#create` after `#agent` in the DOM would pull it out of the desktop left column (`.owner-left`), so it is accepted for this hackathon. If anyone touches it, the cheapest honest option is to leave the DOM alone and accept the mismatch. The other option is a second, phone-only toggle at the end of `.settings`, with the original hidden at ≤1100.
6. **Existing extra gap above the hand.** With a single agent, `#agents` stays visible but draws nothing: `#agents-empty` and `#agent-pick-label` are both hidden. It still takes a 32 px flex gap on each side, so "Sign out" to the hand is about 85 CSS px on phones (the same on main, in both shots). Fix: in `render()`, `show($('#agents'), me.agents.length !== 1)`.
7. **Nit:** the five children of the new `<div class="who-head">` in `owner.html` aren't re-indented.

## Escalation

The final gates on anything going to Yuvraj go to Simon via Farmer. Finding 1 is a design question for Jony, since he set the facts list. This file is not Simon's sign-off.

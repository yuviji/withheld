# Verdict: Withheld / owner home, flat (PR #68, r1)

- Date (America/Los_Angeles): 2026-12-07
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: PR #68, branch `lead/owner-flat`, one commit `867a28a` on `deb5621`. Shots `design/system/shots-live/owner-flat/` (9 files). CI on the PR: `changes`, `test`, `ci-ok` all pass. Local `node --test` in `app/judge`: 97/97 pass.
- Checklist: 25/27 = 92.6% (no hard fail; NOs: N2, N3)
- Band: SHIP by score, but **VERDICT: REVISE**. Spec fix 4 renders with a visible defect, one phone target is under 44 px, and two of the nine evidence shots show none of the change. All three are small CSS or shot fixes. One quick re-grade should pass.
- Contest verdict: PLACE (unchanged by this PR; it removes a slop tell, it does not add new depth)

## How I observed

- Opened all nine PNGs. The 390×844 full-page shots were also cropped with ffmpeg and read in sections.
- Compared them with the pre-change shots `design/system/shots-live/owner-adult-home-1440.png`, `owner-adult-home-paid-1440.png` and `owner-start-1440.png`.
- Read the full diff of `base.css`, `pages.css`, `owner.html` and `owner.mjs`.
- Started `dev-server.mjs` with `JUDGE_LIVE=0` on port 4477 (reads only, no writes, no runs pressed) and took headless Chrome shots at 1440 and 390 of /, /judge, /owner (start), /agent, /docs, /shop/wine and /shop/wine/checkout. The server is stopped.
- Without an owner session I could not reach the signed-in owner home or the shop checkout. So I unhid `#limit-form`, `#fund-form` and `#checkout-fields` in the DOM and checked rest, hover, keyboard focus and button-focus states, with computed sizes.
- Not observed: the shop's `#bill` (402) state live (it needs an agent session; graded from code), the ask-card state on the owner home, and the revoke sheet.

## The six spec fixes

| # | Spec | In code | Visible | Notes |
|---|---|---|---|---|
| 1 | `.group`, `.stream`, `.fieldset` flat hairline rows | Yes. `base.css:83`, `:253`, `:291`: `background: none; border-radius: 0`, 1 px `--rule` top and bottom. Row padding goes to 0 inline, separators full width (`:86-87`, `:185-186`, `:254-255`, `:281-282`, `:292-293`). Owner-scoped overrides deleted from `pages.css`. | Yes. Before: white rounded boxes on limits and fund (`owner-adult-home-paid-1440.png`). After: hairline rows (`owner-adult-home-1440x900@2x.png`). Owner start: the persona group lost its white box (my `owner-start-1440` vs the old one). | Clean. |
| 2 | `.lend` the one raised object | Yes. `pages.css:80`: `--paper`, 1 px `--rule`, `--shadow-float`. | Yes, in all three states at every width. It is the only lifted surface on the home. | The ask card (`pages.css:108`) also floats. Allowed by spec, but during an ask there are two raised objects. Fine. |
| 3 | `.amount-input` underline, right-aligned mono; Save limit and Send as text buttons | Yes. `base.css:259-264`: Geist Mono 17 px, right-aligned, 1 px `--withheld` underline, ink on hover, 2 px ink plus focus ring on focus, 44 px tall. `owner.html:132,140`: `text-btn`. | Yes. | Reads as editable: labelled row (`label for`), underline, hover darkening, a clear ring that wraps number and unit (measured: wrapper 117×44 with a `0 0 0 4px` ink ring). The unit "CCD" sits flush against the ring's right edge (finding 4). |
| 4 | "Create another agent" as a text link with an arrow, both places | Yes. `owner.html:86`, `owner.mjs:215`. | Yes, but **the arrow has its own separate underline segment** (finding 1). | |
| 5 | Flatten `#bill` | Yes. `pages.css:164`: hairlines, padding `24px 0`. Also `.fact-box` (`base.css:227`) and `.error-line` (`pages.css:10`). | `.fact-box` seen on /shop/wine (clean). `#bill` not seen live. | |
| 6 | Only `.lend`, `.ask-card` and the sheet keep `--paper` among containers | Holds. `git grep 'background: var(--paper)'` also finds `body` (page), `.btn-secondary`, `.field`, `select`, `.shopbar`, `.bottle-label`, `.skip:focus`, `.sheet-phone .actions` and `.receipt` (paper by design). None is a content container in the sense of the spec. A runtime scan of white computed backgrounds on every page I loaded agrees (landing: `article.receipt`; judge: its own `.off` notice and `.go` button; owner start: the wallet button; shop: shopbar and bottle label). | | |

## Did the shared change break other pages?

- **Landing, docs, judge, agent console:** none of them uses `.group`, `.stream`, `.fieldset`, `.amount-input`, `.fact-box`, `.catalog-list` or `.row`; I counted 0 visible matches in the live DOM. The agent console only has an empty `.error-line`. No horizontal scroll at 1440 or 390.
- **Owner start:** the persona `.group` and `.choice-row`s are flat and look right. The radios sit in 60 px label rows.
- **Shop:** the catalog is now flat hairline rows on the white page. The fact box has hairlines. The checkout fieldset (forced visible) has underline inputs on white (`--withheld` on `#FFF` is about 5.3:1). Coherent.
- **Receipt:** only uses `.group-head` (padding change, no visual risk). Not rendered.
- No regressions found.

## Measured

- At 390: body 17 px, labels 17 px, small text 14 px (the floor). Amount input 72×44. Save limit 77×44. **Send 41×44** (finding 2). Create link 44 px tall.
- At 1440: Send 41×44 (fine on desktop, where the minimum is 24 px).
- Contrast: `--withheld #666B74` on Counter `#F3F3F1` computes to **4.82:1**. That passes AA for text and 3:1 for the underline. DESIGN-NOTES line 212 says "5:1"; it is 4.8:1. Text buttons are ink, about 16:1. `--rule` hairlines on Counter are about 1.15:1. They are decorative and visible in the shots, but they are now the only group structure, so they are faint on poor screens (no change asked).

## Checklist (anti-slop section 6, graded on the nine PNGs plus my own renders)

| Item | Grade | Reason |
|---|---|---|
| S1 ◆ | YES | Agent 1935, its hand, "Active in the Agent Registry", one filled "Tell Agent 1935 what to buy"; what you lend sits on the right. |
| S2 ◆ | YES | "21 or older." / "Nothing it signs will be co-signed." at 44 px in the one raised card; nothing else is lifted. |
| S3 ◆ | YES | Product owner page, two columns of real state, not a dashboard grid. |
| C1 ◆ | YES | Real testnet run (Agent 1935, tx `a6334293…`, `5c290493…`). Wallet 60.00 → paid 18 → 42.00 CCD is consistent across the shots. |
| C2 ◆ | YES | No meters, no KPI strip, no triads. |
| C3 | YES | Agent 1935, key-drawn hand, "Demo wine shop", fictional owner said on screen. |
| C4 | YES | Hashes and times are on the rows they describe. |
| T1 | YES | 44 / 30 / 17 / 14 (plus mono at 17 and 14). Hierarchy comes from size and weight, not boxes. |
| T2 | YES | Inter UI, Source Serif 4 reading, Geist Mono data and written-in amounts. |
| T3 | YES | No tracked caps except the official badge art; 14 px floor. |
| T4 | YES | Lend-card reading text runs about 60–70 characters per line at 1.65. |
| K1 | YES | Counter, Paper, Ink, Withheld, Signed blue, Refused red. |
| K2 | YES | One ink fill for the primary; red only on Revoke and Revoked. |
| K3 | YES | One soft float shadow, no glow. |
| L1 ◆ | YES | The five equal white boxes are gone; one raised card, then rows. |
| L2 | YES | One filled primary; Save limit, Send and Create are text; Revoke is a red text button. |
| L3 | YES | No pills, chips or live dots. |
| L4 | YES | This PR removes one-radius-one-fill on every block. |
| M1 | YES | Only the hover underline darkens; no entrance motion. |
| M2 | YES (N/A) | Not a teaser. |
| M3 | YES (N/A) | No new motion. |
| W1 | YES | "Stop lending ‘21 or older’ to this shop.", "Written to the Agent Registry." |
| W2 | YES | Plain verbs, no emoji or sparkle. |
| W3 | YES | One voice, the product's nouns. |
| N1 | YES | Plain web forms and links, no fake native chrome. |
| N2 | **NO** | Send is 41×44 at 390 (under 44 px wide). Focus and states are otherwise good. |
| N3 | **NO** | DESIGN-NOTES "Owner home, flat" records no impeccable or deslop pass for this round. A look at the render would have caught the split arrow underline. |

**Score 25/27 · hard-fails: none · NOs: N2, N3 · biggest fix: the arrow's separate underline on "Create another agent →".**

## Findings (ordered by severity, each with the fix)

1. **The arrow in "Create another agent →" carries its own underline, split from the text.** Seen at 1440 (`owner-adult-home-1440x900@2x.png`, zoomed: "Create another agent" underlined, a gap, then "→" underlined on its own) and in the revoked lend card at 390. This is spec fix 4, the one new element on every owner home. Cause: `.text-btn` sets `text-decoration: underline` on the `inline-flex` button, so each flex item (the anonymous text and the `.arrow` span) gets its own decoration. `pages.css:223` `.next-link .arrow { text-decoration: none }` cannot remove a decoration it inherits. **Fix:** in `owner.html:86` and `owner.mjs:215`, wrap the words in `<span class="label">`. Then in `pages.css` add `.next-link { text-decoration: none; } .next-link .label { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: rgb(21 23 28 / 0.35); }` so only the words are underlined and the arrow sits clear. (Making the button `display: inline` with the arrow inline also works, but you lose the 44 px min-height on desktop.)
2. **Send is 41 px wide at 390** (measured 41×44). It misses the 44×44 minimum. **Fix:** `base.css:79` add `min-width: var(--hit-min); justify-content: flex-end;` to `.text-btn` (it is already `inline-flex` under 700 px). Or scope it to `.f-row .text-btn` if a wider hit area elsewhere shifts layout. Re-measure Save limit, Send and Revoke.
3. **Two of the nine evidence shots show nothing of this PR, and two are byte-identical.** `owner-adult-home-375x667@2x.png` and `owner-adult-paid-375x667@2x.png` have the same MD5 (`e218deb5…`). All three 375×667 frames stop at the header and badge, above the lend card, the limits and the create link. **Fix:** in the 375×667 viewport shots, scroll to `.lends` (or to `#limit-form`) before capturing, so the small-phone frames show the raised card and the written-in amounts. Re-shoot paid at its activity row so it differs from home.
4. **The focused amount's unit touches the ring.** "CCD" ends flush with the wrapper edge, so the 4 px ring sits on the glyphs (my render `ring-1440`). The shop's unitless "How many" puts the digit against the ring. **Fix:** `base.css:259` give `.amount-input` `padding: 0 var(--space-1); margin-right: calc(-1 * var(--space-1));`. The ring gets 4 px of air and the right edge stays aligned with the row.
5. **No impeccable or deslop record for this round (N3).** **Fix:** run both on the re-shot renders and add a short table to DESIGN-NOTES "Owner home, flat". Correct "5:1 on Counter" to "4.8:1" at line 212.
6. (Low, carried over) On phones "Stop lending ‘21 or older’ to this shop." still wraps to two lines inside the only raised object (`owner-adult-home-390x844@2x.png`). **Fix:** at ≤ 700 px make it a full-width text button or shorten the label to "Stop lending it to this shop." (check the copy rule: "Stop lending '21 or older' to this shop." is the mandated phrasing, so prefer `font-size: var(--text-small)` or `text-wrap: balance` over a copy change).
7. (Low, pre-existing) At 1440, "Receipt" and "CCDExplorer" on a paid activity row sit about 4 px apart (`owner-adult-paid-1440x900@2x.png`). `pages.css:94` `column-gap` only applies once `.tx` is flex (under 700 px). **Fix:** `.act-row .tx { display: inline-flex; column-gap: var(--space-3); justify-content: flex-end; }` at all widths.

Not findings, by judgement:

- The borderless amount reads as editable well enough: label, underline, mono value, hover darkening and a strong focus ring. The DESIGN-NOTES caveat is fair but does not need a change.
- Mono appears only on written-in amounts, while read-only balances are Inter. That is a defensible role ("you write here").

## What would raise the odds

1. Fix findings 1–4 (about ten lines of CSS plus one span), re-shoot the 375 frames scrolled to the change, and send it back for r2. I expect a PASS.
2. Nothing in this PR touches the contest story. The win still rides on the live flow and the video.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

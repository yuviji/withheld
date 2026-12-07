# Judge page: design notes

Design plan and record for the deployed judge page (`app/judge/public/`) and the wine-shop slip states. It is built against `app/judge/CONTRACT.md`. The four approved slip frames are untouched: the shop states are new URL hashes on the same source file, and they have their own geometry.

## Plan (written before drawing)

**Subject.** One payment slip from Agent 1799 to a demo wine shop. The shop's line stays empty until the shop's own key co-signs, and it co-signs only when the owner has proved the one fact it asks for.

**Audience.** A Concordium judge who opens a `*.vercel.app` link cold on a laptop (1440×900) and presses the buttons. Second: the same judge on a phone, opening the link from the submission page.

**Hero sentence (3 s).** "The shop needs one fact. Not your name." On the slip: the AI's line is signed in blue, the shop's line is signed under it, and under the shop's line is printed what it learned: **"21 or older. Name withheld."** The twin: the second owner's agent signed, the shop's line is empty: **"Can't prove 21 or older. The shop didn't sign."**

**The hero.** The slip is the largest thing on screen at every width. It fills in place as the run goes; nothing else moves. Its headline is about 3× the page's largest text on desktop.

**Named colours (the slip's, nothing added).**

| Name | Hex | Used for |
| --- | --- | --- |
| Slip pink | `#F4D6D4` | The page and the slip: one sheet of paper |
| Form red | `#C9565B` | Printed rules, the tear line, field-box borders, "fails" |
| Print black | `#1B2735` | All text, and the one primary action, filled |
| Box white | `#FFFFFF` | Amount boxes, secondary buttons, error and "fails" boxes |
| Ink blue | `#2667FF` | Signatures only. Never on the page |

**Type roles.** Plus Jakarta Sans 800 for the slip headline and the page's one line of display type. Inter for everything a person reads or presses (18 px body, 28 px for the hook and the result). Geist Mono for the badge string, hashes and the challenge. Self-hosted woff2, OFL.

**Slip sizes.** Wide shop frame (1600×1000, shown at about 0.64 on a 1440 screen): 132 / 44 / 30 / 24. The two small sizes go up from the hero's 28 / 18 so that, at the scale the page shows it, nothing renders under 14 px. Phone and tablet get a redrawn portrait slip at its own size (no zoom): 40 / 28 / 20 / 15.

**Default check (would any similar brief give this?).** The default judge page is a hero banner, a "Try the demo" card, a stepper with four check icons, a log console and a feature grid. Here: one slip that is written on by the run, two plain buttons beside it, and the shop's checks as plain rows on the slip's own columns. No cards, no stepper, no console, no green ticks.

**Layout.**

- 1440×900: slip on the left, flush with the page (same paper); a 420 px column on the right with the name, the hook, two sentences, and the two runs (Agent 1799, filled; the second owner's agent, outlined). Under the slip, on the slip's columns: the transaction links, then the shop's checks.
- Narrower than the slip needs (its small text would drop under 14 px): portrait slip. 768: portrait slip left, column right. 390: one column: hook, slip, the runs, links, checks.

**States.** initial (blank slip), mid-run (asked, proved, held, checked), accepted, refused, error, recorded-only (`live: false`), busy.

## What was built (Dec 6, 2026)

**Slip states** (`design/pitches/src/deposit-slip-hero.html`, new hashes only; the approved frames take the same code path as before):

| Hash | Headline | Shop's line and under it | Badge circle |
| --- | --- | --- | --- |
| `#shop-blank` | "The AI signs. / The shop checks." | empty; "Signs only if the agent’s owner / proves 21 or older."; during the run the small line says "Asked at HH:MM CET: 21 or older?" then "Proof made with a demo test key." | official badge if the latest registry read is Active |
| `#shop-held` | "The AI signed. / Over to the shop." | empty; the rule; "Signed at HH:MM CET. Waiting for the shop." The agent's ink writes on | badge if Active |
| `#shop-accepted` | "The AI signed. / So did the shop." | the shop's ink (`sigPath` from the shop's public key and its co-sign bytes); **"21 or older. / Name withheld."**; "Tx 39f0a0a4…de1ff5". Stub filled | badge if Active |
| `#shop-refused` | "The AI signed. / The shop didn’t." (or "No one signed. / The shop said no." if the agent never signed) | empty; `slipLine` one sentence per line, e.g. **"Can’t prove 21 or older. / The shop didn’t sign."**; "No transaction." Long one-sentence lines ("Owner stopped lending ‘21 or older’ to this shop.") wrap by measurement | never a badge |
| `#shop-stopped` | "The AI signed. / The run stopped." | empty; the error reason; "No transaction." (or the tx "sent, not confirmed") | never a badge |

- Two geometries, picked by the frame's own width. **Wide** (frame ≥ 1000 px): 1600×1000, sizes 132 / 44 / 30 / 24 (the hero's 28 / 18 go up so that at the page's scale nothing is under 14 px). **Portrait** (narrower): redrawn at its own size, 320–560 px wide × 1000, sizes 40 / 28 / 20 / 15, both sign lines full width and stacked, the receipt torn off along the bottom with the badge circle. No zoom on any phone or tablet.
- Data: in the page's frame the slip waits for `postMessage({ slip: { state, run } })` (same origin only) and redraws in place on every message, so the run fills one slip; it answers `slipReady` and `slipDrawn { state, kind, height }`. Opened alone (render.sh) it reads `shop-run.json`; `?run=refused-consent` picks another run. `shop-run.json` is **REAL-RUN**, filled from `app/judge/recorded-runs.json` (real testnet runs, Dec 6).
- The newest ink writes on (600 ms, the hero's method), once per signature per tab, never from a file or under reduced motion. Checked in Chrome without reduced motion: `held:writing → held:done`, `accepted:writing → accepted:done` at 1440 and 390.
- Fonts: in shop states only, the slip links `../fonts/fonts.css` (served beside it on the deploy; a harmless 404 from `design/`) and waits for the fonts before measuring.
- **0-px check:** after every slip change, the four approved frames rendered with `design/render.sh` into `/tmp/judge-check/approved/` differ from `design/approved/` by 0 pixels (hero 3200×2000, twin 3200×2000, 16x9 3200×1800, 1200x630 2400×1260). Last run after `f1758b8`.

**Page** (`app/judge/public/`): `index.html`, `judge.css`, `judge.js`; `clock.js`, `slip/` and `brand/badge/svg/` are copies kept in step by `dev/sync-slip.sh` (`-c` checks for drift). Fonts: `fonts/` holds Latin woff2 subsets of the three OFL variable fonts (Inter 55 KB, Plus Jakarta Sans 22 KB, Geist Mono 20 KB) with `OFL.txt`; `document.fonts` shows all three loaded from there in every shot.

- 1440×900: slip flush left at scale 0.638 (1021×638), a 420 px column right: name, hook, one sentence, the two runs, the demo disclosure, one sentence while testnet works. Under the slip on its own columns: the result (what the shop learned, the fee sentence, the hash, CCDScan and CCDExplorer), the shop's checks, "What runs on Concordium" (Concordium ID proof, Agent Registry, x402 with the fee sponsored by the shop, Concordium testnet), the footer.
- The wide slip is used only while its 24 px small type stays ≥ 14 px (window ≥ 1354 px); below that the portrait slip with the column beside it (768), and one column under 700 px (390): hook, runs, slip, result, checks.
- Agent 1799 keeps the filled button; after its accepted run the second owner's block says "Now try the owner who can’t prove it." After an error the same agent's button reads "Try Agent 1799 again". `live: false`: the buttons become "Show Agent 1799’s recorded run" (its accepted run first), the slip is labelled "Recorded run · testnet · Dec 7, 00:20 CET · ran from our development machine", and a box says why live runs are off. `busy`: buttons off and "Someone else is running the demo. Try again in a minute."; the page re-reads state every 8 s.
- Checks: label, verdict, reason. `ok: true` → "passes"; `false` → "fails" in the slip's white field box; anything else → "not checked" plus the reason. Never shown as passing. On the phone each row is the label, then the verdict and reason.

## Measured (headless Chrome via `dev/shots.mjs`; fixture server, 8 states × 3 widths)

Rendered size = computed font size × the slip's scale (frame transform × SVG scale).

| Width | Smallest page text | Smallest slip text | Slip headline | Page's largest text | Horizontal scroll / overflow |
| --- | --- | --- | --- | --- | --- |
| 1440×900 | 18 px | **15.3 px** (24 × 0.638, footer) | 84 px | 28 px (3.0×) | none / none |
| 768×1024 | 18 px | **15 px** (portrait, 1×) | 40 px | 28 px (1.4×) | none / none |
| 390×844 | 18 px | **15 px** (portrait, 1×) | 40 px | 28 px (1.4×) | none / none |

Buttons are 52 px tall; the tx links have a 44 px hit area; focus is a 3 px print-black outline. First Run button top: 383 px (1440), 403 px (768), 221 px (390).

## impeccable pass

`context.mjs` reported no PRODUCT.md; `init` needs Yuvraj's interview, and the product context already lives in the project brief and the hero brief (the same call app/web made). Detector (`detect.mjs` on the page): one finding, "overused font" (Inter, Plus Jakarta Sans, Geist Mono). Kept: the project brief fixes the three faces. A fresh reviewer who saw only the renders and the source graded 21/27 (REVISE); several findings came from shots that predated my own fixes (768 column, the duplicated error, the placeholder agent).

| Finding | Severity | What changed |
| --- | --- | --- |
| Error state: slip still said "Over to the shop." under "The run stopped."; message twice; primary jumped to the other agent | P0 | New `#shop-stopped` ("The AI signed. / The run stopped." with the reason); the reason shows once on the page; the retry stays on the same agent ("Try Agent 1799 again") |
| "Not checked: the proof failed first" repeated the verdict; order looks odd | P0 | The leading "Not checked:" is stripped from the reason. Order kept: the contract says show the API's order and labels as given |
| "The credential was not valid." reads like a bug | P0 | Kept: it is Concordium's verifier's own words, the same line the approved reel quotes. Left for later if a gloss is wanted |
| Phone checks table collapsed to ~70 px reasons | P0 | Rows become label, then verdict and reason, under 700 px |
| 768 column squeezed (hook 4 lines, button 3) | P1 | Slip column min 320 / max 600, side column ≥ 320 |
| Phone hero below the fold | P1 | Runs before the slip on the phone, lede hidden there (the rows under the slip carry it); pressing scrolls the slip into view |
| Primary fill flips after a run, reads as deselect | P1 | Fill stays on Agent 1799; a next-step line on the second owner |
| Nothing streams in the main column | P1 | Partly: the slip itself changes at asked, proved, signed, checked, submitted. Placeholder check rows not added: the contract sends labels only with `checked`, and invented labels could disagree with the API |
| Dotted disabled buttons look like drop zones | P1 | Solid border at 30% |
| "born 2008" undercuts "not a birth date" | P1 | "The shop never sees the birth date." after the owner label |
| Recorded notice reads like a broken demo | P1 | Leads with what they are; the reason follows (the brief asks to say why) |
| "paid none", "x402, the shop’s fee", "Not sent yet." | P2 | "paid the network fee. Agent 1799 paid only the 1.00 CCD." (true while `senderFeeCcd` is "0"); "x402, fee sponsored by the shop"; "Waiting for the shop." |
| Two hash lengths; verdict column moved | P2 | One 8…6 form; fixed table layout |
| Badge last on the portrait slip | P2 | Kept: the receipt stub carries the badge in the hero's grammar |

## deslop pass (every page and slip string, every state)

- "Each linked to CCDScan" was false for refused runs: now "the paid ones link to CCDScan and CCDExplorer".
- The API's `liveReason` is shown as given (lowercasing it could break a proper noun).
- "the agent checks out in the Agent Registry" (vague) → "the Agent Registry shows the agent Active".
- "Without that second signature, nothing moves." overclaimed (a funded wallet can still send a plain transfer, scope-v3 §6) → "Testnet rejects this payment without that second signature."
- Scan of the page source for "instant", "nothing else", "first", "no one else", "unlinkable", "compliant", "under 21", "too young", em dashes: none. No timing figure or counter anywhere; no age shown.

## Self-grade (anti-slop section 6, on the 1440 renders; 768 and 390 noted)

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | `initial-1440`: "The AI signs. / The shop checks.", the rule under the empty shop line, one filled "Agent 1799 pays 1.00 CCD" |
| S2 ◆ | YES, with a risk | 84 px vs 28 px (3.0×). At 390 and 768 the slip is the largest object but only 1.4× by type |
| S3 ◆ | YES | Every state is the slip moment; no shell, no dashboard |
| C1 ◆ | YES | Values come from the API; recorded runs are real (`recorded-runs.json`); "not checked" never shows as passing; fee sentence only when `senderFeeCcd` is "0". Fixture shots are internal only |
| C2 ◆ | YES | No meters, KPIs or triads |
| C3 | YES | Agent 1799 / 1849, their badge strings, key-drawn hands, "Demo wine shop" |
| C4 | YES | Hash, times and badge string are evidence on the object |
| T1 | YES | Page 28 / 18; slip at 0.638: 84 / 28 / 19 / 15. Five rendered sizes at 1440 |
| T2 | YES | Jakarta 800 display, Inter UI, Geist Mono data |
| T3 | YES | Nothing under 15 px at any width (audit fix 4) |
| T4 | YES | Reading rows run about 70–90 characters at 1440; line height 1.45 (just under the 1.5 guide) |
| K1 | YES | The slip's five named colours |
| K2 | YES | Black fill = the one hero run; red = rules and "fails"; blue = ink only |
| K3 | YES | Flat |
| L1 ◆ | YES | One object, a narrow column, rows on the slip's columns |
| L2 | YES | One filled button; the second is outlined |
| L3 | YES | No pills, chips, live dots or tabs |
| L4 | YES | Square, no shadows |
| M1 | YES | Press scale 0.98, off under reduced motion |
| M2 | YES (N/A) | Not a teaser |
| M3 | YES | One signature motion: the newest ink writes on |
| W1 | YES | "The shop needs one fact. Not your name." in the product's nouns |
| W2 | YES | "Agent 1799 pays 1.00 CCD", "Try Agent 1799 again" |
| W3 | YES, with a risk | Plain first-party voice; "Concordium ID proof", "x402" are the sponsor's terms |
| N1 | YES | The page uses the slip's grammar (rules, columns, field boxes) |
| N2 | YES | 52 px buttons, 44 px links, visible focus, live regions, every state designed |
| N3 | YES | This file |

**27/27 = 100% by my own count, no hard fail.** An outside review's 21/27 was on the earlier renders; its P0/P1 items are fixed or answered above. Weakest, honestly: S2 on tablet and phone (1.4×), the run's evidence arriving in one batch at `checked`, and "The credential was not valid." as a refusal reason. A self-grade is not the final review.

## For the build

- Deploy root `app/judge/` with `outputDirectory: public` (already in `vercel.json`) serves everything the page needs: `/slip/deposit-slip-hero.html`, `/slip/sig-path.js`, `/brand/badge/svg/Badge_Light_Square_Logomark.svg`, `/fonts/*`, `/clock.js`. Run `public/dev/sync-slip.sh -c` in tests or before deploy; it fails if a copy drifted from `design/` or `app/web/`.
- **Exclude `public/dev/`** from the deploy (fixture server and shot script; fixture data must not be public). A `.vercelignore` with `public/dev` would do it.
- The page uses only `/api/state` and `/api/run` per CONTRACT.md. Shots against your dev server: `BASE=http://127.0.0.1:4430 node app/judge/public/dev/shots.mjs initial` (a run there spends real testnet transactions; `initial`, `recorded-only` and `busy` don't press anything).

## Round 2 (Dec 6, 2026, after the first review's REVISE)

Rule for every result: **the slip prints its line once; the page says what the slip can't** (why the shop signed or didn't, and what followed).

| Finding | What changed |
| --- | --- |
| 1 Refusal said 3–4× | Result heading = the cause: the first `ok:false` check's plain `reason` ("Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’."), never `r.reason` when it equals `slipLine`. Paragraph: "Without the shop’s signature nothing was sent to testnet." Consent refusal: "In the Agent Registry, the owner had withdrawn consent for this shop." Accepted: "Every check passed, so the shop’s key co-signed." + "As sponsor it paid the network fee; Agent 1799 paid only the 1.00 CCD." Error: "Nothing was paid." (the stopped slip carries the reason; the error box is used only when the slip can't). The figure's `aria-label` is gone; the figcaption is its one label |
| 2 Measure | `max-width: 66ch` on the result paragraph, `.how dd` and the footer; result heading 24em, balanced |
| 5 Finalized time | "In a testnet block at 00:42:07 CET." from `finalizedAt` (now the block's time); omitted when null |
| 7 Fill | After Agent 1799 is accepted (live or recorded), the black fill moves to Agent 1849, the button the "Now try…" line points at. The recorded-only page opens on 1799's accepted run, so it opens with the fill on 1849 |
| 8 Recorded copy | Label: "Recorded run · Concordium testnet · Dec 7, 00:42 CET" (no `ranFrom`). Notice: "Live runs are paused: <first clause of `liveReason`>. These are real testnet runs we recorded." Buttons: "Show Agent 1799’s run" |
| 9b Polling | `schedulePoll()` re-reads `/api/state` every 8 s while busy and every 30 s otherwise (never during our own run or in a hidden tab). Tested with a routed state and a fake clock: busy → free re-enables the buttons; free → busy disables them |
| 10 Footer | Page footer carries only what the slip doesn't: "We set the fictional owners’ attributes ourselves. No document was checked." |
| 4 Consent | A quiet row under the two agents: "Owner stopped lending ‘21 or older’ to this shop" (underlined text button, "Recorded run" under it). It opens `run-20261206232255-1f0cad` with the withdraw and restore transactions (`consent.withdrawnTx`, `consent.restoredTx`) on CCDScan and CCDExplorer. It works in live, busy and recorded-only modes |

Fixture: checks now carry the API's labels and plain reasons (the verifier's raw words only in `detail`); a refusal's `reason` equals its `slipLine` (as the API sends it), so the de-duplication is exercised; the recorded-only `liveReason` is `lib/funds.mjs`'s low-balance sentence; the error run has no checks.

**Measured** (`dev/shots.mjs`, 9 states × 1440/768/390): smallest page text 18 px, smallest slip text 15.3 px (1440) / 15 px (768, 390); no horizontal scroll, no slip overflow. Approved frames re-rendered: 0 differing pixels on all four. `sync-slip.sh -c` passes (the slip source is unchanged this round).

**Release gate r2 (Dec 7).** "The first judge page" is now "The earlier judge page"; /judge says the shop "co-signs when/after", without "only". A paid receipt whose agent now reads Revoked says "Revoked since this payment" under the agent (the shop co-signs an Active agent alone, so the payment came first). The revoked owner home drops the Lending fact, the limit form and the fund form; its card says "Nothing it signs will be co-signed." Funding rows name the sender: its owner, the demo treasury, or the sender's address (shortened in mono). Re-shot against `dev-server.mjs` with reads only: landing, judge, owner-adult-home (Agent 1898, "Received 50 CCD from the demo treasury."), owner-adult-revoked (all five sizes, Agent 1897), receipt-revoked-agent; none scrolls sideways.

**Weakest, honestly.** A paid receipt of a since-revoked agent keeps the agent's hand in blue (it was signed while Active). The revoked owner home's right column ends at the activity list: nothing in the settings block remains.

## Product pages (Dec 7)

The landing, owner app, agent console, Demo wine shop, receipt and docs pages, after the product release gate r1 (findings 2 to 8). Spec: `design/system/DIRECTION.md` and its mocks.

**impeccable.** No PRODUCT.md, so `init` was skipped: it needs Yuvraj, and the context is in the project brief and DIRECTION.md. Static detector over the seven HTML files: `[]` (the pages build most of their markup in script). Detector injected into the live pages in headless Chrome (landing at 1440 and 390, console, owner home at 1440 and 390, shop at 390, docs, receipt):

| Detector finding | Call |
| --- | --- |
| `text-overflow`: a docs `li` overflowed by 117 px at 1440; the page scrolled sideways by 324 px at 390 | Fixed. Inline code in the docs article wraps (`requestVerifiablePresentation(…)` and the routes ran out of the line) |
| `cramped-padding` on `.btn` (0 px vertical padding) | False positive: buttons have a fixed 48 / 52 px height with centred text |
| `overused-font`: Inter on 80 to 98% of text | Intentional: Inter is the system voice (DIRECTION §4), Source Serif 4 the reading face |

Manual review against the spec and the absolute bans, on the shots below:

| Seen | Changed |
| --- | --- |
| Owner home: every block a white rounded box (lend, activity, limits, fund, create) | The lend card is the one raised object. Activity, limits, fund, the owner's write steps and "Create another agent" are hairline rows on Counter. (This first fix was scoped to the owner page and left the base components boxed; superseded by "Owner home, flat" below.) |
| Owner header: one run-on block ("Demo owner · … · 19866.220347 CCD Account on CCDExplorer…") | Three lines: who; account and balance as a two-row list; the CCDExplorer links and Sign out as 44 px links. Balances grouped to 2 dp ("19,648.27 CCD", also the agent's wallet) |
| Status line wrapped with a dangling "·" before the badge string | Status and badge string on their own lines |
| Owner writes (stop lending, limit, fund, revoke) reported their steps ~1,600 px below the button on the phone | The steps move to the end of the section holding the pressed control |
| Activity rows on the phone wrapped at 60% width (the link column was reserved on the first line) | A row with no amount runs its line full width |
| Revoked agent's receipt and console said "Active in the Agent Registry" | The status comes from the run's `status` check, else the live view; the receipt page reads `GET /agents/:id` live; unknown means the line is left out |
| Checks table: raw ISO time, raw verifier 400, "The shop’s 4 checks:" | Times in the viewer's zone ("Dec 6, 9:58 PM PST"); "Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’."; "The shop stopped at the proof (4 of its 9 checks ran)." |
| Phone check rows: the verdict word touched the label | Column gap |
| Signed-out console: one line, "Start as an owner first: Owner app." | "Send your agent shopping.", one sentence on what the console does, one primary button |
| Ask card in the console said "On your owner screen" | "Asked of you, once for this shop" |
| Phone targets under 44 px: shop and owner amount inputs (28), instruction field and Send (40), Save limit / Send (40), activity and receipt-page links (17 to 20), landing footer judge link (17) | All 44 px. The persona radios and the limit checkbox sit in 60 / 44 px label rows, which are the targets |
| Shop bottle select clipped "Ridge Line Red 201…" at 390 | On the phone the bottle row stacks: label, then a full-width select |
| Landing: "The recorded judge page" (it runs live); "Concordium testnet" twice in the footer | "The earlier judge page"; the deploy status says "This deploy is live." |
| /judge had no way back to the product | "Withheld" links to `/`, and the footer says what the product is with an "Open Withheld" link |

**deslop.** A scan of the HTML text and the strings the controllers write, for the DIRECTION §8 list plus filler words (seamless, robust, simply, just, leverage, unlock, empower) and em dashes. Five "only"/"first" hits fixed: docs "metadata only the owner can write" → "the owner alone can write", "first credential only" → "the credential that created an account", "for that agent and shop only" → "scoped to that agent and shop", "newest first" → "newest at the top"; owner lend card "when the shop first asks" → "when the shop asks"; console "an owner first" / "in the owner app first" dropped "first". Left on purpose: the server's 401 line "Start an owner session first." (the API's words, shared with tests), "right now" / "just now" in two status lines. No em dashes, no filler words.

**Measured** (headless Chrome against `dev-server.mjs` on the Mac, no new testnet transactions; owner pages through a session sealed for the recorded owner `31E3Tz4j…AnJs`, Agents 1898 Active and 1897 Revoked): no horizontal scroll on any shot; at most five text sizes per page (14/17/22/30/44 or 64 on the landing); visually hidden headings excluded. Console end states replay recorded runs (Agent 1908 revoked, Agent 1909 born 2008) through the page's own `agent.mjs` and `receipt-view.mjs`, with `/owners/me` and the run stream answered from the record. Shots: `design/system/shots-live/`.

**Weakest, honestly.** The revoked owner home still lists "Lending: Demo wine shop: lends ‘21 or older’", which is the registry's value but reads oddly next to "Agent 1897 is revoked". A paid receipt of a since-revoked agent keeps the agent's hand in blue (it was signed while Active); the line under it says Revoked. The lend card's stop-lending button wraps to two lines at 390.

## Owner home, flat (Dec 7, Jony's owner-app redesign)

The base components were still white rounded boxes (`.group`, `.stream`, `.fieldset` on `--paper` with `--radius-group`), so the owner home read as five equal cards. Now, in base.css, for every page:

| Change | Where |
| --- | --- |
| `.group`, `.stream`, `.fieldset`: no fill, radius 0, a 1 px `--rule` top and bottom. Their rows (`.row`, `.f-row`, `.choice-row`, `.act-row`, stream steps) run flush to the column with full-width separators; group headings sit flush too | base.css; the owner page's scoped overrides are gone |
| `.lend` is the one raised object: `--paper`, `--shadow-float`, a 1 px `--rule` edge | pages.css |
| Amounts are written in, not boxed: Geist Mono 17 px, right-aligned on a short `--withheld` underline (4.8:1 on Counter), 2 px ink under focus plus the focus ring, 44 px tall. The wrapper has 4 px of inline padding and a −4 px right margin, so the ring clears "CCD" and the digits while the unit still ends on the row's edge | `.amount-input` (owner limits, fund, create form; shop quantity and agent) |
| "Save limit", "Send" and every `.text-btn` are at least 44 × 44 (min-width, right-aligned label) | owner.html, base.css |
| "Create another agent →" is a text link in both places (the home's toggle and the revoked lend card). Only the words are underlined (`.next-link .label`); the arrow sits clear. On phones it closes the page, after Revoke | owner.html, owner.mjs, pages.css |
| The lend card's "Stop lending ‘21 or older’ to this shop." stays on one line on phones: 16 px with 8 px padding, 15 px under 381 px, balanced if it still wraps (320 px). Copy unchanged | pages.css |
| Activity links ("Receipt", "CCDExplorer") are a flex row with a 12 px gap at every width | base.css `.act-row .tx` |
| `#bill`, `.fact-box`, `.error-line` are hairline-ruled, not boxed; the shop's catalog and checkout lost their full borders | pages.css, base.css |

Check: among containers only the lend card, the ask card and the sheet (`.sheet`, `dialog.sheet-dialog`) keep a `--paper` fill. The other `--paper` backgrounds are the page (`body`, the shop bar on the white shop), controls (`.btn-secondary`, `select`, the console's instruction `.field`, the skip link), the receipt (paper by design) and the bottle label.

**Measured** (headless Chrome against `dev-server.mjs`): at 390 and 375, Save limit 77 × 44, Send 44 × 44, Revoke 142 × 44, "Create another agent →" 194 × 44; no horizontal scroll at 1440, 390, 375 or 320. Focused amount: input starts 4 px inside the wrapper, "CCD" ends 4 px inside it, and the unit's right edge equals the row's. Body 17 px, labels 14 px (the system floor). Other pages re-checked at 1440 and 390: owner start (persona rows), shop (catalog, checkout rows, 402 bill), agent console, docs and landing (neither of the last two uses these components).

**impeccable** (critique; no PRODUCT.md, so `init` is skipped as before: it needs Yuvraj). Static detector on owner.html: `[]`. Detector injected into the live owner home (1440, 390), owner start and shop (390):

| Finding | Call |
| --- | --- |
| `overused-font` (Inter, 92–95% of text) | Intentional: Inter is the system voice (DIRECTION §4) |
| `cramped-padding` on owner start's `.btn` | False positive: fixed 48/52 px buttons with centred text |
| `gradient-text`, `theater-slop-phrase` listed under a "1 anti-pattern found" header | Not in the page: no `background-clip` and no "theater" anywhere in the source |
| Review of the renders: split underline under the arrow; Send under 44 px wide; the unit touching the focus ring; the stop-lending label wrapping inside the one raised object; Receipt and CCDExplorer 4 px apart at 1440 | All fixed (rows above) |
| Ask card and lend card both float while an ask is open | Kept: the spec allows both; the ask is the moment |

**deslop** (diff and on-screen strings): two comments that restated the selector and an unused `.arrow` class removed; no copy changed. On-screen strings checked against the copy rules: no "instant", "only", "first", "unlinkable", "compliant", "take back", no em dashes.

**Shots** (`design/system/shots-live/owner-flat/`, all 2x; 1440×900 and 390×844 full page; 375×667 viewport scrolled to the change: the lend card on home and revoked, the activity list with the payment on paid; no two files identical). A real testnet run against `dev-server.mjs` with a new demo owner (`4fbM8Bsj…hDfXs5`) and Agent 1941: home; paid (18 CCD, [`379a0060…4653`](https://ccdexplorer.io/testnet/transaction/379a00607b78837c99ef6eb74f3113895f0c9494cbe7e5597535d116647d4653), rule-based planner, no Grok locally); revoked ([`0d6c5286…f3a9`](https://ccdexplorer.io/testnet/transaction/0d6c52864dd18b3f84d7e64aa02a3975146056193a41d1a9c1919eeba4d8f3a9)). Agents 1934, 1935, 1940 and 1941 from these runs are Revoked.

**Weakest, honestly.** A borderless amount reads as editable only by its underline; a first-time owner may not see the limits as a form until they hover. On phones the owner's header block still takes about a third of the first screen before the agent. Hairlines (`--rule` on Counter, about 1.15:1) are now the only group structure and are faint on poor screens.

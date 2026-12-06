# Same Hands app: design notes

Designer's plan and record for the one-page app (Simon's app-e2e fixes 1 and 4, the layout half of 5, K2 and L2). Approved slip frames are untouched; the new slip states are new URL hashes on the same source file.

## Plan (written before drawing)

**Subject.** One pay-in slip for one deposit by one AI agent, filling in as the run goes.

**Audience.** A Concordium judge watching the demo video, paused on any frame. Second: someone who opens the page cold at 1440×900.

**Hero sentence (what a stranger gets in 3 s).** An AI agent pays our broker over x402; our broker reads the Concordium Agent Registry and co-signs only while the agent is Active and paying from its own registered wallet. On the slip that is: *"The AI signs. / The broker checks."* and, under the empty broker line, *"Co-signs only while Agent 1799 is Active / and pays from its own registered wallet."*

**The hero.** The slip is the first and largest thing on screen at every width. Its headline (132 px on the slip, about 86 px on a 1440 screen) is about 3× the page's largest text (28 px). Nothing else competes: no cards, no panels, no second picture.

**Named colours (the slip's, nothing added).**

| Name | Hex | Used for |
| --- | --- | --- |
| Slip pink | `#F4D6D4` | The page and the slip: one sheet of paper |
| Form red | `#C9565B` | Printed rules, the tear line, and the one destructive action (Revoke) |
| Print black | `#1B2735` | All text, and the one primary action (the next step), filled |
| Box white | `#FFFFFF` | Amount boxes and secondary buttons |
| Ink blue | `#2667FF` | Signatures only. Never on the page itself |

**Type roles.** Plus Jakarta Sans 800 for the slip headline and the product name. Inter for everything a person reads or presses (28 px for results, 18 px for everything else, never below 16 px). Geist Mono for addresses, hashes and the badge string. The slip keeps its four sizes (132/44/28/18).

**Default check (would any similar brief give this?).** The default is a dashboard: status card, three step cards, a log. Here there is one object, a slip, and three plain controls beside it that write on it. The controls are a narrow column that reads like the slip's own counterfoil, not a panel.

**Layout.**

- 1440×900: slip on the left, about 1040×650, flush with the page (same paper). A 400 px column on the right: product name, two-sentence explanation, then the three actions in run order: AI agent (Sign), Broker (Send), Owner (Revoke). Under the slip, the Agent Registry read (status, official badge while Active, paying wallet, balance, "Read again" as a text link). The broker's checks sit below the fold in a disclosure ("Our broker's checks for the last deposit"; a seventh row appears only when the registry couldn't be read).
- 768: name and explanation, the slip full width, then the AI agent and Broker actions side by side, Owner under them, then the registry and the checks.
- 390: name and explanation, the slip full width as a figure, then each action stacked. Every result the slip shows is also written at full size in the step's own text, since the slip's small lines are too small to read at this width.

**States (slip hash in brackets).**

| State | Slip | Next action (primary) |
| --- | --- | --- |
| Pre-deposit, Active | `#blank`: "The AI signs. / The broker checks." Both lines empty, name and badge string under the AI line, the broker's rule under the broker line, official badge in the stub circle | Sign |
| Pre-deposit, Revoked | `#blank`, empty circle | Sign (to show the refusal at the terms step) |
| Signed and held | `#held`: "The AI signed. / Over to the broker." Blue signature on the AI line, broker line empty with the rule under it, "Signed at 14:03 CET. Not sent yet." Badge in the circle while Active | Send ("Discard" text link beside Sign drops it) |
| Signed, then owner revoked | `#held`, empty circle (the badge leaves the slip the moment the registry shows Revoked) | Send |
| Accepted | `#accepted` (approved twin) | Sign another |
| Refused after a revoke | no hash (approved hero) | none filled: "Try another deposit", outlined |
| Refused: wrong wallet, shared wallet, bad memo (and owner, card), registry unreadable on send | `#refused`: hero headline, AI signature drawn, broker line empty, empty circle, one reason line + "The broker checked and did not sign." ("The broker couldn't read the registry.", 492 px, for the registry) | Sign another (filled while the registry shows Active; "Try another deposit", outlined, once it shows Revoked) |
| Refused at the terms step (revoked first) | `#unsigned`: "No one signed. / The broker said no." Both lines empty, empty circle, "The registry shows Revoked. / The broker gave no payment terms.", "Nothing to sign. No transaction." | none filled: "Try another deposit", outlined |
| Registry unreadable at the terms step | the slip stays as it was (nothing was signed); an error box beside Sign | Sign |
| Registry read failed on load | no slip (no badge to print): the slip's space closes up, one sentence in the slip's white field box | Read again |

**Rules kept.** Official badge only for an Active agent and on the accepted twin; never on a refused or revoked slip. No timing figure on the slip or in any result. One clock, CET. No field names on the page.

## What was built (Dec 6, 2026)

- **Slip states** (`design/pitches/src/deposit-slip-hero.html`, new hashes only): `#blank`, `#held`, `#refused`, `#unsigned`, `#settled` (the accepted twin without the badge, once the registry shows the agent Revoked). The four approved frames render with 0 differing pixels against `design/approved/` after every change (checked with `design/render.sh` flags into `/tmp`).
- **Reason lines** (`slip.mjs`): one sentence per failed check, used on both the slip and the page, each measured to fit the slip's 570 px column at Inter 600 28 px: "Paid from a wallet that isn't Agent 1799's." (542 px), "Another Active agent uses this wallet." (499), "The memo doesn't match this deposit." (505), "Agent 1799 isn't our client's agent.", "Its Agent Card doesn't match its pin.", "The registry shows Revoked." I shortened the suggested memo line ("…doesn't name this agent with a fresh reference.", 581 px) because it ran past the column.
- **Server** (`app.mjs`): `/api/state` returns the one slip to show now (held deposit, else last answer, else blank). The badge circle follows the latest registry read, so the badge leaves the slip the moment the registry shows Revoked, even mid-run.
- **Page**: the slip first and largest (about 1040×650 at 1440×900); the name, a two-sentence explanation and the three actions in a 400 px column beside it; the registry read under it on the slip's own columns; the broker's checks in a disclosure that opens itself after a refusal; "fails" is bold in the slip's white field box. One filled print-black button for the next step. Revoke has a form-red outline, then an inline confirmation with a form-red fill. "Read again" and "Cancel" are text links. Tablet and phone are stacked layouts, with no zoom.

## impeccable pass (critique on the rendered states, then fixes)

Two independent reads: a design review by a fresh reviewer who saw only the renders and the source, and the bundled detector (`detect.mjs` on `public/index.html`: 0 findings). No PRODUCT.md was written: the skill's init interview needs the user, and the product context already lives in `CLAUDE.md`, `critique/jony-hero-brief.md` and `critique/CRITIC.md`.

| Finding | Severity | What changed |
| --- | --- | --- |
| After a revoke, an accepted deposit's slip reset to the blank slip, erasing proof that the deposit happened | P1 | New `#settled` frame: both signatures and the hash stay, the badge circle empties |
| Wrong wallet, shared wallet and bad memo: "Verified by Concordium" in the registry block next to a refused deposit reads as a contradiction | P1 | It is true and it is the pitch. The Broker result now says so: "The registry still shows Agent 1741 Active and verified. Our broker refused on the check above." |
| No way to drop a held deposit before it expires (demo retakes) | P1 | Fixed after critic r1: `POST /api/discard` and a "Discard" text link beside Sign |
| Disabled buttons in dotted form red read as "danger" | P2 | Disabled is now a dotted print-black outline at reduced opacity; red means only rules and Revoke |
| White on form red is 4.25:1, below AA for an 18 px semibold label | P2 | The confirm label is 20 px bold (large text, where 3:1 is the bar) |
| Revoke question repeated "can't be undone" and didn't say what happens to a signed deposit | P2 | "Revoke Agent 1741 on testnet? Our broker then refuses its deposits, the signed one too. It can't be undone." The explanation hides while the question shows, so the armed state fits the 900 px frame |
| HTTP 500 error was seven bold lines with a left stripe (a banned side-stripe callout) | P2 | Errors are regular weight in a white box with a form-red border (the slip's field grammar); the message is three short sentences |
| "about 14:08:11" is false precision; "CET." orphaned onto its own line | minor | Expiry shows HH:MM; a no-break space keeps the zone with the time |
| Unregistered wallet sat inline in Inter | minor | The registry's address is its own Geist Mono span |
| "unavailable" lowercase next to "Active"; mixed punctuation | minor | "Unavailable"; field values have no full stop |
| Phone: focus moving to the next action scrolled the changed slip off screen | found in my own renders | Focus moves without scrolling; on narrow screens the page brings the slip into view after an action |
| Expired deposit left its signature on the slip | found in my own renders | The page reloads the slip when the hold expires (and a same-URL frame swaps instantly instead of waiting for a load event that never fires) |

## deslop pass (all page strings, every state)

- Colon used as a connector: "…in the Agent Registry: a real testnet transaction." became "…with a real testnet transaction."; the HTTP 500 message lost its second colon and was split into three sentences.
- Synonym cycling: "There is no undo" / "It can't be undone" → "It can't be undone." everywhere.
- Mannered line: "Our broker checks more than the badge." → "Our broker refused on the check above."
- Kept on purpose: typographic apostrophes (they match the approved slip's "didn't"), and verbatim error details after a colon ("The revoke didn't go through: …").
- Copy rules re-checked on the page source and every state's text: no "instant", no timing figure anywhere (after critic r1 the running "N s" count is gone; a call in flight shows one sentence, no number), no "The payment was never sent", "the registry shows Revoked" only, no FINMA, partner or regulated claims, no field names.

## Measured (stand-in, `/tmp` only)

| Width | Page text | Buttons | Slip headline vs largest page text | Sign, Send, Revoke in the first screen |
| --- | --- | --- | --- | --- |
| 1440×900 | 18–28 px | ≥44 px tall | 86 px vs 28 px, 3.1× | Yes, in all 7 measured states, including the armed revoke |
| 768×1024 | 18–28 px | ≥44 px | 63 px, 2.3× | Not always (Revoke below the fold after a result) |
| 390×844 | 18–28 px | ≥44 px, full width | 32 px, 1.1× | No (stacked layout) |

## Self-grade (anti-slop section 6, graded on the 1440 renders; 768 and 390 noted)

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | `first-load-1440`: "The AI signs. / The broker checks." over the slip, "Co-signs only while Agent 1741 is Active and pays from its own registered wallet." under the empty broker line, one black "Sign a deposit" |
| S2 ◆ | YES | Slip headline 86 px vs 28 px page max (3.1×). At 390 it is 1.1×: the slip is still the largest object, but not by type size |
| S3 ◆ | YES | Every state shows the slip moment; the check table is behind a disclosure |
| C1 ◆ | YES | Values come from live reads; no "passes" for an unrun check; the slip's reason is the page's first reason; one CET clock |
| C2 ◆ | YES | No meters, KPI strips or triads |
| C3 | YES | Agent 1741/1799, its badge string, its key-drawn signature, "Demo broker" |
| C4 | YES | Hashes, times and the badge string are evidence on the object |
| T1 | YES | Page: 28 and 18. Slip at 0.65: 86, 29, 18, 12. Five rendered sizes |
| T2 | YES | Plus Jakarta Sans 800 display, Inter UI, Geist Mono data |
| T3 | YES, with a risk | The page never goes below 18 px. The slip's own 18 px lines render at about 12 px at 1440 and are unreadable at 390; every one of them is repeated at 18 px on the page |
| T4 | YES (N/A) | No reading text; the lede is two sentences |
| K1 | YES | Slip pink, form red, print black, box white, ink blue |
| K2 | YES | Black fill = the one next step; form red = Revoke only (besides printed rules); disabled = dotted black; blue = signatures only |
| K3 | YES | Flat |
| L1 ◆ | YES, with a risk | One object plus a narrow column. The reviewer read the column as a "stepper template" beside the slip |
| L2 | YES | One filled primary at a time; Read again and Cancel are text links |
| L3 | YES | No pills, chips, dots or nav |
| L4 | YES | Square, no shadows; the only rounded tile is the official badge |
| M1 | YES | 180 ms ease-out cross-fade on a slip state change and a 0.98 press scale; both off with reduced motion |
| M2 | YES (N/A) | Not a teaser |
| M3 | YES (Dec 6, after the write-on below; NO before) | The newest signature writes itself on in 600 ms, in pen order, once per signature |
| W1 | YES | Headlines in the product's nouns |
| W2 | YES | Active verbs: "Sign a deposit", "Send it to our broker", "Revoke Agent 1741" |
| W3 | YES | Plain first-party voice ("our broker"); no field names. "x402" and "HTTP 500" stay as the sponsor's term and a verbatim error |
| N1 | YES | The page uses the slip's own grammar (rules, columns, field boxes) |
| N2 | YES | Buttons ≥44 px, visible focus, focus moves to the next action, live regions; every state designed, errors in place |
| N3 | YES | This section |

**26/27 = 96%, SHIP band by my own count, no hard-fail** (27/27 by my count once the write-on below is in; the critic's r1 also marked C4 NO). Weakest: the T3 and L1 risks above, then the phone hero ratio. A self-grade is not Simon's gate.

## Signature write-on (critic r1, finding 2 / M3)

- **What moves.** Only the newest ink: the AI agent's line when the slip turns `#held`, the broker's line when it turns `#accepted` (the agent's is already there). 600 ms, quadratic ease-out. Nothing else on the slip animates.
- **Why not stroke-dashoffset.** The ink isn't a stroke. `sigPath` draws one filled outline per pen sample, and the samples are evenly spaced in pen time. A dash on a centre-line mask would need to be as wide as the thickest ink, so where a loop crosses itself the later stroke would show early, which looks like a wipe. Showing the first n samples (`d.slice`) is the hand at that moment: the lognormal speed, the loops and the pressure all stay, and the nib leads with a round dot. The last frame sets the original `d` again, so it matches the static slip pixel for pixel (checked: diff bbox `None` for both states).
- **When it runs.** Only when the slip is served over http (the app), never from a file. `render.sh` and `build-from-run.sh` use `file://`, so the four approved frames still differ by 0 px. It doesn't run under `prefers-reduced-motion: reduce`. It runs once per signature per tab: `sessionStorage` holds `ink:<payment signature hex>`, so a page reload, "Read again" or the `#held` slip redrawn after a revoke (new URL, same signature) shows the ink already finished. In the app's frame it waits until the page adds `on` to the iframe, then starts 100 ms into the 180 ms fade. A frame that is never shown finishes its ink after 6 s without writing it.
- **Hook for tools.** `<html data-ink>` on the slip reads `waiting`, `writing` or `done`. Screenshot scripts should wait for `done` in the shown frame (see `dev/shots.mjs` below).
- **Not changed:** `app.js` needs no edit. `dev/shots.mjs` waits a fixed 400 ms after an action, which now catches a `#held` or `#accepted` slip mid-write. Either add a wait for `done` or run with `reducedMotion: 'reduce'`.

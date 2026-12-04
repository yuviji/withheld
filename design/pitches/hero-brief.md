# Hero brief: the deposit slip

Spec: `critique/jony-hero-brief.md` (Simon). This file records the plan, the references, what was built and how it grades. The earlier kill-switch version is parked in `hero-brief-killswitch-parked.md`.

## Plan (written before the frame)

**Subject.** One Swiss pay-in slip for one deposit. It needs two signatures and has one.

**Audience.** Concordium and Encode judges, then the person at a Swiss broker who approves crypto deposits.

**Primary job.** Show in three seconds that an AI agent tried to pay, and the broker stopped it by not signing.

**Hero sentence.** The AI signed. The broker didn't.

**Hero moment.** The empty broker line, beside a line signed in blue ink.

**Colours, named from the slip.**

| Name | Value | Used for |
| --- | --- | --- |
| Slip pink | `#F4D6D4` | The paper, edge to edge |
| Form red | `#C9565B` | Printed rules, box borders, tear line, dotted circle. Never text |
| Box white | `#FFFFFF` | Only the boxes that hold the currency and amount |
| Print black | `#1B2735` | All type, and the two signature lines |
| Ink blue | `#2667FF` | Signatures only. Blue means someone signed |

**Type: four sizes, three families.**

| Size | Family | Role |
| --- | --- | --- |
| 132 | Plus Jakarta Sans 800 | Headline |
| 44 | Geist Mono | Currency and amount on the slip |
| 28 | Inter, Geist Mono for the badge string | Titles, who each line belongs to, agent name, reason |
| 18 | Inter | Field captions, footer |

**Default check.** What would a similar brief give anyone?

| Default | Here |
| --- | --- |
| A payment dashboard with a red "Blocked" pill | One paper form. The refusal is a line nobody signed |
| A card floating on a desk, with a shadow | The slip is the whole frame |
| Web inputs for currency and amount | One white box per digit, as on the old slips |
| A script font for the signature | A pen stroke calculated from the payment's own bytes |
| Cream paper and a serif | Bank-form pink and a sans |
| A lock, shield or cross to say "refused" | Nothing. The gap says it |

## References

Both were fetched and looked at on Dec 4, 2026.

**1. The red Swiss pay-in slip** ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Einzahlungsschein.jpg), 623 x 282 scan)

| Convention on the real slip | Taken? |
| --- | --- |
| Pink field. The scan samples from `#FBDCD9` to `#ECC2C3` | Yes, as flat `#F4D6D4` |
| White boxes, one per digit, with the decimal point printed between francs and centimes | Yes |
| Fine dotted red lines to write on | Yes, on the stub |
| Small captions at the top left of each field, above the space to fill | Yes |
| Title strip across the top, ruled off from the form | Yes: "Receipt" and "Deposit slip" |
| Receipt stub on the left, behind a perforation | Yes, 300 px |
| Dotted circle for the counter's stamp | Yes. It is where the badge goes |
| White machine-reading zone at the bottom, with corner marks | No. We have no code line to print, and a second white area would compete with the gap |
| Crosses beside each title | No. No Swiss cross, PostFinance, Swiss Post or bank mark |
| Three languages, form numbers, print codes, account number | No. It would become a facsimile, and the numbers would be invented |
| Printed screen pattern in the pink | No. Flat colour only |

**2. SIX style guide for today's QR-bill** ([PDF](https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/style-guide-qr-bill-en.pdf), v1.1, pages 5 and 15)

| Convention | Taken? |
| --- | --- |
| Receipt on the left, payment part on the right | Yes |
| Both titles the same size, on the same line | Yes |
| Currency beside amount, each with its caption above | Yes |
| The amount sits on the same row in both parts | Yes |
| Bold caption, regular value, value slightly larger | Yes |
| Black type, no italics, no underlining | Yes |
| QR code, Swiss cross, IBAN, reference number | No |

## Status: DRAFT, rendered and looked at

| File | What it is |
| --- | --- |
| `trusted-agents.png` (3200 x 2000) | The hero |
| `src/trusted-agents.html` | Its source. All changeable values are in `slip` at the top of the script |
| `screens/01-deposit-received.png` (3200 x 2000) | The accepted twin |
| `src/deposit-received.html` | Loads the hero file with `#accepted`, so the two frames share one source |

To render: `design/render.sh design/pitches/src/trusted-agents.html design/pitches/trusted-agents.png 1600 1000`, and the same for the twin.

**Alt text.** A pink deposit slip for VCHF 250.00. The AI agent's line is signed in blue ink. The broker's line is empty, and under it: "Owner revoked this agent at 13:08. The payment was never sent."

### What is real and what isn't

| On the slip | Now | Replace with |
| --- | --- | --- |
| Badge string `JyP9XfKzdaEXy9pwJCxzN` | Real. Our agent #1736, revoked on testnet | The agent used in the video run |
| 13:08 | Real. #1736's `revokedAt` is 2026-12-04 12:08:48 UTC, shown in Zurich time | `revoked_at` from the run, in Zurich time |
| Murmeli | Placeholder. Swiss German for marmot. #1736 has no Agent Card, so it has no name | The name on the Agent Card |
| VCHF 250.00 | Placeholder. We hold no VCHF and no such payment was attempted | The currency and amount in the run |
| AI agent's signature | Drawn from a real hash, not from a signature: our first x402 payment, `457fc961…` | The agent's signature bytes from the refused payment |
| Twin: broker's signature | Drawn from our second payment's hash, `d6c666a1…` | The sponsor's signature bytes |
| Twin: transaction hash | Real, but it paid **0.01 CCD**, not VCHF 250.00 | The hash of the accepted deposit |

**Don't show the twin outside the team yet.** It puts the official badge beside #1736, which is revoked. That is only true to life once Bob runs one agent through both states: accepted, then revoked.

### The signature

`sigPath(hexBytes, …)` picks a capital and three to five letter shapes from the bytes, then varies their height, width, slant and spacing from the bytes that follow. The pen path adds overlapping strokes whose speed rises and falls, the way a hand moves, and the line is thicker on slow downstrokes. The same bytes always give the same mark.

I rendered it with 24 made-up 64-byte signatures. All 24 read as handwriting and none left its field. It spells nothing. The draft happening to start like an M is luck, so expect a different letter with the final bytes.

### Measured on the PNG

| Check | Result |
| --- | --- |
| Clear space between "Broker" and its line | 252 px. The brief asks for 200 |
| Headline | Two lines. The second ends at x = 1446, inside the 1552 margin |
| Headline against the next size | 132 to 44, exactly 3 times |
| Ink blue | 0.51% of the frame, all of it the signature |
| Contrast on pink | Print black 11.1, ink blue 3.45, form red 3.1. Red and blue carry no text |
| Hero against twin | They differ only in the stub values, the badge, headline line 2, and the broker's field and reason |

## Design decisions beyond the spec

- **One box per digit.** Two plain rectangles looked like a web form.
- **The reason is semibold; the agent's name and badge are regular.** It pulls the eye to the broker's side.
- **Plain zeros in the amount.** Geist Mono slashes its zeros by default, which reads as code on a bank form.
- **The circle is as wide as the stub and sits on the signature line.** Badge, agent and broker line up in one row: empty, signed, empty.
- **"Deposit slip", "Paid by" and "Paid to" are my wording.** "Deposit slip" is what English speakers call a pay-in slip.
- **The twin's headline is "So did the broker."** The spec gives no headline for it, and "The broker didn't" would be false. Simon to confirm.

## `impeccable` findings

I used the skill's critique guidance and its bundled detector. I didn't run its setup interview (it wants a `PRODUCT.md`; `CLAUDE.md` is the brief here), its two separate reviewers, its browser overlay or its scoring table.

| Finding | Result |
| --- | --- |
| Three text weights at 28 px | Fixed. Inter is now 400 and 600 only |
| The stub circle aligned with nothing | Fixed. It matches the stub's edges and the signature line |
| Signature floated above its line | Fixed. I saw this on the first render, before running the skill |
| Headline word spaces too tight, left edge 5 px outside the margin | Fixed. Also from the first render |
| Detector: overused fonts (Geist Mono flagged; Inter and Plus Jakarta Sans are on the same list) | Kept. `CLAUDE.md` sets the typefaces |
| Detector: only one font family | False. The page uses three. The detector misses the `font` shorthand |
| Headline over the skill's 96 px ceiling | Kept. That limit is for web pages. This is a fixed frame and the brief sets 132 px |

## `deslop` findings

- **Code:** merged two identical styles, moved a repeated constant out of a loop, and cut a speculative comment. The PNG did not change by a pixel.
- **Copy on the slip:** nothing changed. No puffery, no em dashes, no labels in capitals.

## Self-grade: 26 of 27 (96%), but one hard fail is open

**It can't ship yet.** C1 is a hard-fail item and stays NO until Bob's values are in. This is my own grade on the rendered PNG. Simon hasn't seen it.

| Item | Grade | Note |
| --- | --- | --- |
| S1 ◆ Reads in 3 seconds | YES | The headline says it and the slip shows it. No cold reader has tested this. A stranger may not know VCHF is a franc token |
| S2 ◆ One hero moment | YES | Exactly 3 times the next size. The headline is read first, then the blue, then the gap |
| S3 ◆ The consequential moment | YES | The payment that was not co-signed |
| **C1 ◆ Everything real** | **NO** | Name, amount, currency and signature bytes are placeholders. Fix: values from one real run |
| C2 ◆ No fake proof or meters | YES | |
| C3 Specific people and agents | YES | A named agent, shown by its handwriting. The broker is labelled as a demo |
| C4 Precision only as evidence | YES | One time and one badge string, both checkable |
| T1 Five or fewer sizes | YES | Four |
| T2 Typeface with roles | YES | The weakest YES. The roles are clear, but the faces come from `CLAUDE.md`, not from the slip |
| T3 No capitals eyebrows, no tiny text | YES | 18 px minimum. The footer and captions won't be readable in a small thumbnail |
| T4 Reading text | YES | N/A. No paragraph |
| K1 Palette from the idea | YES | Pink, form red and white come from the slip. Black and blue are also Concordium colours |
| K2 One accent, one meaning | YES | Blue only ever means signed |
| K3 No glow or gradient | YES | Flat fills |
| L1 ◆ No dashboard or card grid | YES | Stub, agent and broker are fields of one form |
| L2 One primary action | YES | N/A. A still with no controls |
| L3 No pills, dots or tabs | YES | |
| L4 No frosted or rounded panels | YES | Square corners, no shadows |
| M1 Motion answers an action | YES | N/A for a still |
| M2 Teaser opens on the hero | YES | N/A. No teaser yet |
| M3 One signature motion | YES | N/A. Spec below |
| W1 Headline is ours alone | YES | |
| W2 No emoji or sparkles | YES | |
| W3 Sounds like one voice | YES | Short facts, the way a clerk would write them |
| N1 Native form | YES | It is a bank form and behaves like one |
| N2 States and targets | YES | No targets. Refused and accepted are both drawn |
| N3 `impeccable` and `deslop` run | YES | With the gaps listed above |
| A1 to A3 | N/A | No ask surface |

## Droov lessons applied

| Lesson | Here |
| --- | --- |
| D2 The answer lands in the artifact | The reason is written under the line it explains, not in a banner |
| D3 Body language, not an AI badge | The agent is shown by its handwriting. No robot, no sparkle |
| D4 One colour for state | Blue means signed |
| D6 Structure from space | The gap is the picture. There are no cards |
| D7 Plain statuses | "The payment was never sent." |
| D8 One signature motion | For the video: each signature draws once, ease-out, about half a second. Nothing else moves. With reduced motion, show the finished frame |

D1 (empty until asked) is about ask surfaces and D5 is about long reading text. Neither applies.

## Before and after

Before: `trusted-agents-before.png`, the rejected v1 dashboard. After: `trusted-agents.png`.

| Before | After |
| --- | --- |
| Nine panels, with nav tabs and a wallet chip | One form |
| The refusal is one small red word in a feed | The refusal is the empty half of the frame |
| Blue gradient passport with a robot icon | The agent's signature in blue ink |
| Ledgerline, Acme Robotics, `ccd:agent:…` | Our real badge string, and a placeholder name marked as one |
| A spending lock with a progress bar, which isn't on testnet | Nothing we can't do |
| Share, Pause and Revoke buttons | No controls. The revoke appears as the reason |

## Post-review fix (Jony, executor pass)
- Headline punctuation: the periods and the apostrophe in "didn't" sat too far from their letters (Plus Jakarta Sans side bearings plus the -0.022em tracking). Pulled them in with `dx` on the punctuation tspans in `trusted-agents.html`; both frames re-rendered. Line 2 now ends at x = 1395 (was 1446), still inside the margin.

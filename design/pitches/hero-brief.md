# Hero brief: the deposit slip

Spec: `critique/jony-hero-brief.md` (Simon). This file records the plan, the references, what was built and how it grades. The earlier kill-switch version is parked in `hero-brief-killswitch-parked.md`.

**Simon's gate, Dec 4, round 3: SHIP, 27/27 (100%).** C1 is YES. Official write-up: `critique/simon-critique-r2.md`, “Design gate, Dec 4 (round 3)”, and the comment on issue #8. Conditions on the twin and the Agent Card are recorded below and in `design/readme/MANIFEST.md`.

Round 2 had failed C1 only, 26/27, on placeholder / #1736 values. The composition was already approved. This pass fills Bob's gate 5 run and lands the two should-fixes (16:9 footer clearance, leading amount boxes).

## Plan (written before the frame)

**Subject.** One Swiss pay-in slip for one deposit. It needs two signatures and has one.

**Audience.** Concordium and Encode judges, then the person at a Swiss broker who approves crypto deposits.

**Primary job.** Show in three seconds that an AI agent tried to pay, and the broker refused by not signing.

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

| Size | Link card | Family | Role |
| --- | --- | --- | --- |
| 132 | 96 | Plus Jakarta Sans 800 | Headline |
| 44 | 32 | Geist Mono | Currency and amount on the slip |
| 28 | 22 | Inter, Geist Mono for the badge string | Titles, who each line belongs to, agent name, reason |
| 18 | 16 | Inter | Field captions, footer |

**Default check.** What would a similar brief give anyone?

| Default | Here |
| --- | --- |
| A payment dashboard with a red "Blocked" pill | One paper form. The refusal is a line nobody signed |
| A card floating on a desk, with a shadow | The slip is the whole frame |
| Web inputs for currency and amount | One white box per digit, as on the old slips |
| A script font for the signature | A pen stroke calculated from the signer's key and the payment's own bytes |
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

## Status: SHIP, 27/27 (Simon, round 3)

All four frames come from one accept → revoke → refuse run of agent #1741. Simon passed them on Dec 4, 2026 (round 3, 27/27). The README export is in `design/readme/` and `design/approved/`. Bob handles issue #14 on `main`; this branch does not touch `main`.

**The twin is now public-eligible** if Simon agrees: it is the accepted half of the same run, the official badge sits next to #1741 as it was when the deposit was accepted (Active), and the hash is that deposit. It was held internal only while the values were placeholders or belonged to a different agent.

| File in `design/pitches/` | What it is |
| --- | --- |
| `deposit-slip-hero.png` (3200 x 2000) | The hero: the refused deposit |
| `deposit-slip-hero-16x9.png` (3200 x 1800) | The hero redrawn for video and slides. Footer and "No transaction." stay inside the frame |
| `deposit-slip-hero-1200x630.png` (2400 x 1260) | The hero redrawn for link cards. Footer stays inside the frame |
| `screens/01-deposit-received.png` (3200 x 2000) | The accepted twin, same run. Public-eligible pending Simon |
| `screens/signature-test-sheet.png` | Draft keys, three payments each. Not from this run; do not export |
| `hero-v1-rejected.png` (3200 x 2000) | The rejected v1 dashboard, for before and after |
| `src/run.json` | **Every value that comes from the run.** `status` is `REAL-RUN` |
| `src/deposit-slip-hero.html` | The slip, at all three sizes |
| `src/deposit-received.html` | Loads the slip with `#accepted`, so the two frames share one source |
| `src/sig-path.js` | The pen |

**Alt text.** A pink deposit slip for CCD 1.00. The AI agent's line is signed in blue ink. The broker's line is empty, and under it: "Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction."

### How this run was filled

Command, from the repo root of `worktree-jony`:

```
design/build-from-run.sh design/pitches/src/run.json
```

Source: `app/gate5-hero-run.json` on `worktree-deposit-gates`, commit `9cdac00`, read with `git show` (the primary checkout was left on `main`). The command renders the hero, the twin and both crops. In `REAL-RUN` mode it refuses to render a placeholder hash, key or signature, badge #1736 or #1735, or a non-null `refusedTransactionHash`.

Times on the slip use sent, answered and `finalizedSeen` times from the file, not block times (those are rounded to 10 seconds). Zurich is on CET (UTC+1) in December, which is PT+9 hours. 5:03 AM PT is 14:03 CET. The displayed time is `14:03 CET`.

| `run.json` | Value used | From the record |
| --- | --- | --- |
| `agentName` | `Agent 1741` | **Display stand-in.** See "The name" below. Not `agent.name` |
| `badgeShort` | `JyP9XkoQHhjB7n1rU8zeW` | `agent.badge` for #1741. Never #1736 |
| `currency` | `CCD` | `amount.asset` is "CCD (test)". The box shows `CCD`; the footer says testnet |
| `amount` | `1.00` | `amount.ccd` is 1; `microCcd` is 1000000 |
| `revokedAtLocal` | `14:03 CET` | `revoke.finalizedSeen` is 5:03:45.237 AM PT (2026-12-04T13:03:45.237Z). Submitted at 5:03:40.844 AM PT. The 10 s block time is 5:03:42.605 AM PT, also 14:03 CET, but was not used |
| `acceptHash` | `fd81ab73…fe5e6` (full 64 hex in the file) | `accepted.http.body.transaction` / `accepted.chain.transactionHash`. Accepted payment sent 5:03:27.955 AM PT, answered 200 at 5:03:37.212 AM PT |
| `refusedTransactionHash` | `null` | `refused.transactionHash` is null, `transactionsSubmitted` is 0. The refused slip says "No transaction." and does not show a hash |
| `acceptedPaymentSigHex` | from the file, 128 hex | `accepted.agentSignatureHex` |
| `refusedPaymentSigHex` | from the file, 128 hex | `refused.agentSignatureHex` |
| `brokerSigHex` | from the file, 128 hex | `accepted.brokerSignatureHex`. On the refused payment this field is null, so the hero's broker line stays empty |
| `agentKeyHex` | `b9066e0b…034e3` | `accepted.x402Payment.payload.senderPublicKey` (same key on the refused payload). Checked against the chain: it controls the payer wallet `3tRyo1ks…MEr8y` |
| `brokerKeyHex` | `da36f2be…590f` | Not in the run file. Public key of the `sponsor` account `3W9zHpD6…BJxzJ`, derived the same way as `loadAccount('sponsor').publicKey`. Checked against the chain: it controls that account. The signing key was not written down |

**The name.** The Agent Card for #1741 is named in a way that collides with a live product, and it is longer than the 16 characters the receipt can hold. Simon's instruction for this pass: do not print that card name anywhere on the slip; use a neutral display name and note it in this brief. The slip shows **Agent 1741**, which is this agent's real id. The footer says "Display name, not the Agent Card name." I did not put "Murmeli" above #1741's badge, and I did not print the product name in the typography, the file names, `run.json`, or the alt text. The withheld card name is recorded only here, once, so Simon can see why the stand-in exists: the card says "Second Signature demo agent".

### What is real and what isn't

| On the slip | Now |
| --- | --- |
| Badge `JyP9XkoQHhjB7n1rU8zeW` | Real. Agent #1741, the one in this run |
| 14:03 CET | Real. `revoke.finalizedSeen`, converted PT+9h = CET |
| Agent 1741 | A display stand-in, disclosed in the footer. The badge and the id are real; the card's full name is withheld |
| CCD 1.00 | Real. This run sent 1 CCD. We still hold no VCHF, and none is shown |
| "The broker checked and did not sign." | **True of this run.** The broker's status check failed (`is: Revoked`, `mustBe: Active`). `brokerSignatureHex` is null and `brokerSignaturesMade` is 0 |
| "No transaction." | **True.** `refused.transactionHash` is null, `transactionsSubmitted` is 0, and the payer and broker balances were unchanged after the refusal and 20 seconds later |
| Both signers' keys and signatures | Real, from this run (broker key from the sponsor account, verified on chain) |
| Twin: transaction hash `fd81ab73…fe5e6` | Real. The accepted 1 CCD deposit of this same run, finalized |

### What is real and what isn't

| On the slip | Now |
| --- | --- |
| Badge string, 13:08 CET | Real, but they belong to #1736, which was revoked at 12:08:48 UTC and **never attempted a payment**. Here they are placeholders |
| Murmeli | Invented. Nothing on the PNG marks it as a placeholder |
| VCHF 250.00 | Invented. We hold no VCHF |
| "The broker checked and did not sign." | **Not true of #1736.** It becomes true when the values come from a real run |
| Both signers' keys and signatures | Invented, and obviously so in `run.json`: repeating patterns such as `1122334455…` |
| Twin: transaction hash | All zeros. It used to be a real hash for a different payment (0.01 CCD), which was worse |

### The refused line

"The payment was never sent." is gone. It wasn't true of #1736, and **it wouldn't be true of a real run either.** The agent does send its signed payment, to the broker. What never happens is the next step: the broker's signature, then submission to the chain.

All three candidates start with "Owner revoked this agent at {revokedAtLocal}."

| | Second sentence | Verdict |
| --- | --- | --- |
| **A** | **The broker checked and did not sign.** | **Picked.** It explains the empty line above it, and the check is the product. 491 px in a 570 px column |
| B | The broker did not sign, so nothing was submitted. | True, and the most complete. But "submitted" is chain jargon, it leaves out the check, and at 670 px it doesn't fit on one line |
| C | The broker saw that and refused the deposit. | True. It swaps the signature, which is the picture, for "refused". At 594 px it doesn't fit either |

**Why each claim in A will hold**

| Claim | What backs it |
| --- | --- |
| Owner revoked this agent | The revoke is a finalized transaction sent from the owner's account |
| at HH:MM CET | `revoke.finalizedSeen` (5:03:45.237 AM PT), written as 14:03 CET. Zurich is on CET (UTC+1) in December, which is PT+9h. Block times were not used |
| The broker checked | The broker reads status, wallet, owner and card from the registry when a payment arrives. In Bob's run only the status check failed: `Revoked`, must be `Active` |
| and did not sign | Bob's record: `brokerSignatureHex` is null and `brokerSignaturesMade` is 0 |
| No signature means no deposit (the picture; not written on the slip) | Concordium: "Both parties must sign the transaction before it can be submitted" ([docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html)). x402: the client signs first and "The sponsor signature slot remains empty", then the facilitator "adds its sponsor signature and submits the now fully-signed transaction" ([spec](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_concordium.md)). Our broker is both sponsor and facilitator |

**The twin** keeps "Deposit received." In Bob's run the broker's own account receives the deposit, and the transaction is finalized.

**What the line doesn't say:** that the wallet is frozen, or that nobody else would take its money, or that the wallet can't move without the broker. All of those would be false. This is one agent and one wallet. The payer wallet still holds CCD after the accepted deposit (19 CCD remained), so it can still move funds; only this agent's deposits through this broker were refused after the revoke. "Can't move without a sponsor" is not a claim we can make while the wallet holds CCD.

### The signature

`sigPath(keyHex, paymentSigHex, …)` draws one signer's mark for one payment.

- **The signer's public key** picks the capital, the three to five letters, and their height, width, spacing and usual slant. One key always writes in one hand.
- **The payment's signature bytes** change only the slant (at the start and the end) and the pressure (at four points along the mark).

So the agent signs the hero and the twin in the same hand, never quite identically. `screens/signature-test-sheet.png` shows three made-up payments for each of the two draft keys.

I also drew 24 other keys, 2 patterned and 22 pseudo-random. All read as handwriting and none left its field. The mark spells nothing. I chose draft keys that give an M and a G, like the pair Simon approved, so **expect different letters with the real keys.**

### Measured on the PNGs

| Check | Hero | 16:9 | 1200 x 630 |
| --- | --- | --- | --- |
| Clear space above the broker's line | 257 px, 26% of the height | 241 px, 27% | 153 px, 24% |
| Headline line 2 ends at (right margin) | 1407 (1552) | 1407 (1552) | 1030 (1172) |
| Footer sits above the bottom edge by | 40 px | 100 px (clear of player chrome; last ink is 96.5 CSS px from the edge) | 23 px |
| Headline against the next size | 132 to 44, 3 times | 132 to 44, 3 times | 96 to 32, 3 times |
| Ink blue | 0.58% | 0.65% | 0.63% |

- **"didn't":** the gaps are now 6.1 px (n to apostrophe), 6.0 px (apostrophe to t) and 5.5 px (t to full stop). The gap before the full stop in "signed." is 6.0 px. The apostrophe used to touch the t.
- **The link card's gap is under 200 px** because the frame is only 630 px tall. It keeps about the same share of the height.
- **At 506 px wide,** roughly a feed image, I can read the headline, the reason and the footer on both crops.
- **Contrast on pink:** print black 11.1, ink blue 3.45, form red 3.1. Red and blue carry no text.
- **Hero against twin:** headline line 1, the amount, the agent's name and badge string, and the footer are pixel-identical. The agent's ink differs slightly, because it signs a different payment.

## Design decisions beyond the spec

- **One box per digit.** Two plain rectangles looked like a web form.
- **The reason is semibold; the agent's name and badge are regular.** It pulls the eye to the broker's side.
- **Plain zeros in the amount.** Geist Mono slashes its zeros by default, which reads as code on a bank form.
- **The circle is as wide as the stub and sits on the signature line.** Badge, agent and broker line up in one row: empty, signed, empty. On the link card the circle is smaller than the stub, because there isn't room.
- **"Deposit slip", "Paid by" and "Paid to" are my wording.** "Deposit slip" is what English speakers call a pay-in slip.
- **The crops are redrawn, not cut.** Same elements, tighter spacing. 16:9 keeps all four type sizes.

## `impeccable` findings, on these PNGs

I used the skill's critique guidance and its bundled detector. I didn't run its setup interview (it wants a `PRODUCT.md`; `CLAUDE.md` is the brief here), its two separate reviewers, its browser overlay or its scoring table.

| Finding | Result |
| --- | --- |
| Link card: cramped under the top rule and under the signature line | Fixed. Headline 100 to 96 px, and the rows re-spaced |
| Link card: the receipt's last box stuck out past the rule above it | Fixed |
| Heavy pressure filled the small loops in the signature | Fixed. The pressure range is narrower |
| Full stop after "didn't" tighter than the one after "signed" | Fixed, with the apostrophe |
| Detector: overused fonts (Geist Mono flagged; Inter and Plus Jakarta Sans are on the same list) | Kept. `CLAUDE.md` sets the typefaces |
| Detector: only one font family | False. The page uses three. The detector misses the `font` shorthand |
| Headline over the skill's 96 px ceiling | Kept on the two large frames. That limit is for web pages, and the spec sets 132 px |

## `deslop` findings

- **Code:** removed a second pass over the pen points and a repeated pattern in the checker, then rendered and looked at every frame again.
- **Copy on the slip:** "The payment was never sent." is replaced (above). Nothing else changed.

## Self-grade: 27 of 27 (100%), C1 flipped to YES on this pass

Simon re-gated these frames at commit `b63adef`, then this pass landed the two should-fixes and the README export. Official grade: **SHIP, 27/27**, Dec 4, 2026, round 3. C1 is YES.

**C1 is YES**, with one disclosed exception: the agent name on the slip is the stand-in `Agent 1741`, not the Agent Card's full name, on Simon's instruction, and the footer says so. Every other value (badge #1741, CCD 1.00, 14:03 CET, both signers' keys and signatures, the accepted hash, and the absence of a refused hash) is from this one run and was checked against the file.

If Simon treats any name mismatch as a C1 NO, that is the remaining item. I would not fail C1 for a disclosed, instructed stand-in when the payment facts are real.

| Item | Grade | Note |
| --- | --- | --- |
| S1 ◆ Reads in 3 seconds | YES | The headline says it and the slip shows it. No cold reader has tested this. CCD is the chain's own unit, so the earlier VCHF-stranger risk is gone |
| S2 ◆ One hero moment | YES | Exactly 3 times the next size, on all three frames. The headline is read first, then the blue, then the gap |
| S3 ◆ The consequential moment | YES | The payment that was not co-signed |
| **C1 ◆ Everything real** | **YES** | One run, agent #1741. Amount, currency, badge, time, signatures, keys and the accepted hash are from the file. The refused slip shows "No transaction." because there is no hash. The display name is a stand-in, disclosed in the footer |
| C2 ◆ No fake proof or meters | YES | |
| C3 Specific people and agents | YES | A real agent, shown by its handwriting and badge. The broker is labelled as a demo |
| C4 Precision only as evidence | YES | One time, with its zone, and one badge string. No revoke-to-refusal seconds on the frame |
| T1 Five or fewer sizes | YES | Four |
| T2 Typeface with roles | YES | The weakest YES. The roles are clear, but the faces come from `CLAUDE.md`, not from the slip. Simon's draft said NO; the final gate let it pass |
| T3 No capitals eyebrows, no tiny text | YES | 18 px minimum, 16 px on the link card |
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
| N2 States and targets | YES | No targets. Refused and accepted are both drawn, from the same run |
| N3 `impeccable` and `deslop` run | YES | Composition already passed. This pass I checked all four new PNGs and desloped the new lines ("No transaction.", the footer, the display name). I did not launch a separate skill session |
| A1 to A3 | N/A | No ask surface |

## Droov lessons applied

| Lesson | Here |
| --- | --- |
| D2 The answer lands in the artifact | The reason is written under the line it explains, not in a banner |
| D3 Body language, not an AI badge | The agent is shown by its handwriting, the same hand every time. No robot, no sparkle |
| D4 One colour for state | Blue means signed |
| D6 Structure from space | The gap is the picture. There are no cards |
| D7 Plain statuses | "The broker checked and did not sign." |
| D8 One signature motion | For the video: each signature draws once, ease-out, about half a second. Nothing else moves. With reduced motion, show the finished frame |

D1 (empty until asked) is about ask surfaces and D5 is about long reading text. Neither applies.

## Before and after

Before: `hero-v1-rejected.png`, the rejected v1 dashboard. After: `deposit-slip-hero.png`.

The before image was rendered again from `design/hero-v0-reference.html`, with its product name replaced by "Rejected v1". Only the header row changed. The header now reads "Concordium / Rejected v1", which could look as if Concordium rejected it. If the image is ever shown, caption it "our own first draft".

| Before | After |
| --- | --- |
| Nine panels, with nav tabs and a wallet chip | One form |
| The refusal is one small red word in a feed | The refusal is the empty half of the frame |
| Blue gradient passport with a robot icon | The agent's signature in blue ink |
| Ledgerline, Acme Robotics, `ccd:agent:…` | Our own badge string, the real amount, and the signatures from this run |
| A spending lock with a progress bar, which isn't on testnet | No feature we don't have. The amount is the 1 CCD this run actually sent |
| Share, Pause and Revoke buttons | No controls. The revoke appears as the reason |


## Simon's conditions (round 3) and should-fixes

Recorded here and in `design/readme/MANIFEST.md`.

- **Never print the Agent Card name.** The typography, `run.json` display field, file names and alt text stay free of it. The slip shows `Agent 1741`.
- **Nothing may imply that the Agent Card shows Revoked.** After this run the registry status is Revoked, but the public card still says `active: true`. No frame, caption, alt text or voiceover may say or imply otherwise. Do not point a judge at the card for current status, and do not use the card as proof that the agent is still Active.
- **The twin goes public only in sequence with the hero, never alone.** It is the accepted half of the same run, not a badge proof of current status.

**Footer flag.** Leave “Display name, not the Agent Card name.” on the slip for now. It is controlled by `discloseDisplayName` in `design/pitches/src/run.json` (currently `true`). When Bob renames the Agent Card to `Agent 1741`, set that flag to `false` and run `design/build-from-run.sh`. That is the only change needed to drop the clause.

**Should-fixes, landed in this pass (not a re-gate).**

- The 16:9 footer's last ink sits 96.5 CSS px (193 device px) above the bottom edge, up from about 24 CSS px, so a video control bar will not cover “Demo broker.”
- `1.00` is drawn with the form's three leading amount boxes: two blank, then `1`, then the two decimal boxes. The same on the stub and on both crops.

## README export

- `design/approved/` — full-resolution hero, twin, 16:9 and 1200×630.
- `design/readme/hero.png` — the 16:9 refused slip.
- `design/readme/screen-01.png` — the twin, sequenced after the hero.
- `design/readme/MANIFEST.md` — order, alt text, Simon pass date, and the conditions above.
- `teaser.gif` is pending the reel; that is written in the MANIFEST.
- Rejected mocks are not in either export folder.

## Do not claim

- Locks, escrow or spending limits.
- FINMA-approved, compliant or regulated, or "Swiss-regulated franc".
- Any customer, partner or endorsement.
- Any latency number on the slip frames or in their alt text. In the README and other current copy, the only revoke-to-refusal figure allowed is exactly this: "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)". Source: `app/spike/RESULTS-retiming.md`. It comes from later runs on the current broker, not from the #1741 run on the slip. Don't quote that run's own timing.
- That the revoke, the refusal or the broker is "instant".
- "First VCHF payment over x402", or any VCHF payment. This run sent CCD.
- "The payment was never sent." The agent sends it to the broker. The refused slip says "No transaction." because nothing was submitted to the chain.
- That a revoke freezes the wallet, or that this wallet can't move without the broker. The wallet still holds CCD.
- A claim about any agent or wallet other than #1741 and its payer wallet `3tRyo1ks…MEr8y`.
- The Agent Card's full name, or the product name it contains, as a wordmark or as type on the slip.

## Names

- **"Trusted Agents" is gone from** the hero, the twin, the before image, their file names and page titles, and the parked kill-switch source.
- **It stays in** the repo and folder names, on purpose.
- **It is still in three older files I left alone:** `design/pitch-mock-script.js`, `design/pitch-mock-screenshot.png` and `design/anti-slop-references/ours/concordium-before-slop.png`. Don't show them publicly.
- **`critique/simon-critique.md`** still names the old files, because it records what Simon looked at. `MATERIAL.md` maps old names to new.
- **The live product name is not in the typography,** the file names, `run.json`, or the alt text. The slip shows `Agent 1741` instead of the Agent Card name. The card name is mentioned once, in "The name" above, so the stand-in can be reviewed.

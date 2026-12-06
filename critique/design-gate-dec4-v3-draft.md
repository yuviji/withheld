# Design gate: Swiss deposit slip hero (v3), draft

Simon, Fri Dec 4, 2026. Graded on the rendered PNGs at commit `305edaf`, against the whole of `/workspace/design-kb/anti-slop.md`.

| File | SHA-256 starts |
|---|---|
| `design/pitches/trusted-agents.png` (hero) | `75ec8e15` |
| `design/pitches/screens/01-deposit-received.png` (twin) | `bf14587c` |

Labels: **[V]** I measured the PNG, read the source or queried testnet myself. **[J]** my judgement. No outside person has looked at either frame cold.

## 1. Verdict

**FAIL, on C1. Score 24/27 (89%).** Hard fails: C1. Other NOs: T2, N3. A1 to A3 are N/A.

By score alone this is REVISE. The rubric says any NO on a ◆ item is FAIL, so it is FAIL.

**Keep the composition.** This is the right frame: one form, one sentence, one missing signature. It fails because it shows an event that hasn't happened. The other five hard-fail items pass, and only S2 was close.

**Jony's 26/27 is two points generous.** He called C1 correctly. T2 and N3 are the difference.

**Way to SHIP:** do the four required fixes in section 5. That turns C1 and N3 to YES and gives 26/27 (96%), even if the typefaces stay. I then need to see both new PNGs.

**Will it win? [J]** Not on its own. The picture earns the first three seconds, and Bob's gates 4 and 5 have to earn the rest. My odds haven't moved: a real but long shot at the top three if the gates go green. If gate 5 fails tonight, this frame is fiction and goes in the bin with the event.

## 2. Item by item (hero)

| Item | Grade | Why | Fix if NO |
|---|---|---|---|
| **S1 ◆** 3-second read | YES | "An AI tried to pay. The broker wouldn't sign." It still reads at 358 px wide. There is no next step to show, and a refusal doesn't need one | |
| **S2 ◆** One hero moment | YES, narrowly | Headline is 132 px against 44 px, exactly 3 times. The headline, the blue signature and the gap all tell the same moment. See section 3 | |
| **S3 ◆** Consequential moment | YES | The payment that wasn't co-signed. No shell, no tour, no console | |
| **C1 ◆** Everything real | **NO** | Name, currency, amount and ink are not from a refused payment, because there hasn't been one. See section 4 | Fill every value on both frames from one agent's run: one accepted deposit, one revoke, one refusal |
| **C2 ◆** No fake proof or meters | YES | None | |
| **C3** Specific people and agents | YES | "Murmeli" is specific, not an Acme. That it isn't the agent's real name is counted once, under C1 | |
| **C4** Precision only as evidence | YES | One time and one badge string, both checkable | |
| **T1** Five or fewer sizes | YES | Four: 132, 44, 28, 18 [V] | |
| **T2** Typeface chosen for this subject | **NO** | Roles are clear, but nothing was chosen for a bank form. Plus Jakarta Sans, Inter and Geist Mono would suit any startup. Jony's own note says the faces come from `CLAUDE.md`, "not from the slip". The SIX guide he cites lists the permitted faces for today's slips: Arial, Frutiger, Helvetica, Liberation Sans [V]. He took its layout and skipped its typefaces. **My brief asked for these fonts, so this one is on me** | Set everything printed on the form in Liberation Sans (free, on the SIX list) and keep Plus Jakarta Sans for the headline. `CLAUDE.md` fixes the typefaces, so Yuvraj must agree |
| **T3** No caps eyebrows, no tiny text | YES | Smallest text is 18 px at 1600. In a 358 px feed image the footer shrinks to about 4 px, so the disclosure can't be read there | |
| **T4** Reading text | YES (N/A) | No paragraph | |
| **K1** Palette from the idea | YES | Pink, form red and white come from the slip and fill over 90% of the frame [V]. Black and blue are Concordium's exact hex values, used sparingly | |
| **K2** One accent, one meaning | YES | Blue is 0.51% of the frame and all of it is the signature [V] | |
| **K3** No glow or gradient | YES | Flat fills | |
| **L1 ◆** No dashboard or card grid | YES | Stub, agent and broker are fields on one form | |
| **L2** One primary action | YES (N/A) | No controls | |
| **L3** No pills, dots, tabs | YES | None | |
| **L4** No frosted or rounded panels | YES | Square corners, no shadows | |
| **M1** Motion answers an action | YES (N/A) | Still | |
| **M2** Teaser opens on the hero | YES (N/A) | No teaser yet | |
| **M3** One signature motion | YES (N/A) | Still. The brief specifies one: each signature draws once | |
| **W1** Headline is ours alone | YES | A rival gateway has no broker. This line needs ours | |
| **W2** No emoji, sparkles, vague labels | YES | None | |
| **W3** One voice | YES | A clerk stating facts. "The payment was never sent." is the best line on the slip | |
| **N1** Native form | YES | It behaves like a pay-in slip: stub, tear line, one box per digit | |
| **N2** States and targets | YES | No targets on a still. Accepted and refused are both drawn. The app will still need wording for "wrong wallet" and "couldn't check" | |
| **N3** `impeccable` and `deslop` on the final render | **NO** | Both were run before `305edaf`, which then re-spaced the headline [V]. That edit fused the apostrophe to the "t" in "didn't", and no later check caught it | Fix the spacing (section 5, fix 3), then run both skills on the new PNGs |
| A1 to A3 | N/A | Not an ask surface | |

**Droov lessons (5b)**

| | Grade | Note |
|---|---|---|
| D1 Empty until asked | N/A | No ask surface |
| D2 Answer lands in the artifact | YES | The reason sits under the line it explains |
| D3 Body language, not an AI badge | YES | Handwriting, no robot. It breaks when real bytes arrive: section 6 |
| D4 One colour for state | YES | Blue means signed |
| D5 Reading type with a measure | N/A | No reading text |
| D6 Structure from space | YES | No cards |
| D7 Plain, scoped statuses | YES | |
| D8 One signature motion | N/A | Specified for the video, not rendered |

## 3. The other questions

**Is the empty broker line the picture?** Yes, but as half of a pair, and it's read third. [J] The eye goes headline, blue signature, then the bare line. The gap works because the line beside it is signed. It is clean: not one non-pink pixel between the "Broker" label and its line [V].

What weakens it is the stub. The hero has ten empty fields (two lines, six boxes, one circle, and the broker's line) and only one matters. The "Badge" label is also as large as "AI agent" and "Broker", so that row reads as three things instead of two.

**Real personality?** Yes. The machine's handwriting on a bank form belongs to this product and no other. The typefaces are the least personal part.

**Free of dashboard, panel and glass clichés?** Yes, completely. The "before" frame had nav tabs, a wallet chip, toggles, a quota bar, letter avatars, a robot in a square and invented IDs. None survived.

**Would a judge scrolling X share it?** They'd stop. Sharing is a maybe for this still and more likely for the pair, because the pair explains itself. [J] Nothing on the frame says what the product is called, so the caption has to do that.

**Swiss overclaims?** None. Neither frame says Swiss, FINMA, franc, regulated, approved or compliant. There is no cross and no bank or post mark. `VCHF` appears only as a currency code. The pink form will look Swiss to people who know an Einzahlungsschein, and that is fair borrowing.

**Implied customer?** No, as long as the footer is visible. "Demo broker" appears on the hero only in the 18 px footer, and that footer is sliced through by a centred 16:9 crop and lost completely in a 1200 x 630 link card [V]. Don't let a platform crop this frame.

**Before and after.** A real improvement, not a restyle. If the pair is ever shown publicly, note that the "before" header reads "Concordium / Trusted Agents": a failed name beside the sponsor's.

## 4. Honesty check

I read both agents and both payments from testnet. [V]

| UTC, Dec 4 | What happened |
|---|---|
| 12:08:34 | Payment `457fc961…`: 0.01 CCD from the `agent` account to the `owner` account |
| 12:08:38 | Agent #1736 registered. Its wallet is the `owner` account |
| 12:08:48 | Agent #1736 revoked (13:08 in Zurich), ten seconds later |
| 12:10:26 | Payment `d6c666a1…`: another 0.01 CCD between the same two accounts |

**Hero**

| On the slip | Real? | Detail |
|---|---|---|
| `JyP9XfKzdaEXy9pwJCxzN` | **Real** | Our agent #1736, revoked |
| "Owner revoked this agent at 13:08." | **True** | It has no time zone, so a judge who finds 12:08 UTC will think it's wrong |
| "The payment was never sent." | **Not true yet** | #1736 never attempted a payment. There was nothing to refuse |
| Murmeli | **Invented** | #1736 has no Agent Card, so it has no name. The only card we have pinned (#1735) says "Second Signature test agent" |
| VCHF 250.00 | **Invented** | We hold no VCHF |
| The AI's signature | **Wrong bytes** | Drawn from the hash of a payment that *was* sent and finalized, above the words "never sent" |
| "Concordium testnet. Demo broker. Fictional identity." | **True** | |

**Twin: worse, and it must not leave the team**

| On the slip | Real? | Detail |
|---|---|---|
| Transaction hash | **Real hash, wrong payment** | 0.01 CCD, not VCHF 250.00. It didn't come from #1736's wallet. It went **to** #1736's own owner and wallet. It also happened four seconds **before** #1736 was registered |
| Official badge | **Breaks our own rule** | #1736 is revoked, has no card, and checks as `badge_valid: false`. `CLAUDE.md` says never show the badge on an unverified or refused agent |
| The broker's signature | **Wrong bytes** | Drawn from `d6c666a1…`, a later payment by the same agent account |
| Murmeli, VCHF 250.00 | **Invented** | As above |

**Jony's table.** He is right that the badge string and 13:08 are real, and he is open about the rest. Five slips:

1. The comment at the top of `trusted-agents.html` still calls `revoked_at` a placeholder. His brief says it is real. The brief is correct.
2. His brief says the placeholder name is "marked as one". Nothing on the PNG marks it, and the PNG carries no DRAFT mark.
3. His C1 note leaves out "The payment was never sent", which is the boldest untrue line on the slip.
4. The before and after table says the new frame shows "Nothing we can't do". Today we can't pay in VCHF.
5. The measurements table still says line 2 ends at x = 1446. It ends at 1395 now [V].

A real badge string doesn't rescue the frame. Real parts around an event that didn't happen are more misleading than obvious placeholders, because a judge who checks the string will trust the rest.

## 5. Required fixes

1. **Real values, one run, one agent, both frames (C1).** Bob runs one fresh agent with its own valid card through an accepted deposit, a revoke and a refused deposit. Jony takes the name, badge string, time, currency, amount, both sides' signature bytes and the deposit hash from that run. Send the amount we want to show: if VCHF doesn't arrive, send 250.00 of whatever we do use and change the currency box. Write the time as "13:08 CET".
2. **The name on the slip must be the name on the card (C1).** Don't solve this by printing "Second Signature test agent" on the hero, just because that is what our live card says. That puts another failed name on the frame. Pin the run agent's card with "Murmeli" instead. Each revoke take needs its own card anyway. Yuvraj decides.
3. **Unstick the headline (N3).** In "didn't" the apostrophe and the "t" are one connected shape, and the apostrophe sits 1 px from the "n" [V]. Loosen both to about 6 px, matching the gap before the full stop in "signed." There is room: line 2 ends at 1395 and the margin is 1552. Then run `impeccable` and `deslop` on the final PNGs.
4. **Give each signer one hand.** See section 6. Without this, real data breaks the pair.

Until all four are done, neither PNG goes in the README, the submission, the video or a post.

**Worth doing, not blocking**

- T2: form type in Liberation Sans, if Yuvraj agrees to the exception.
- Drop the "Badge" label to 18 px, so only "AI agent" and "Broker" share that row.
- Draw a proper 16:9 version for the video and a 1200 x 630 one for link cards, with the footer inside the frame.
- Put a time on the twin ("Deposit received at 13:05 CET."), from the run, so the two read as before and after.

## 6. Do the two frames read as a pair?

**Yes, as drawn.** The frames differ only in the stub's contents, the badge, headline line 2 and the broker's field. The agent's ink, name, badge string and amount are identical [V]. Side by side at feed size, the missing signature is the first difference you see.

**"So did the broker." is approved** as the twin's headline.

**It will break when the real bytes go in, and my brief caused it.** I asked for the mark to be drawn from each payment's signature bytes. Two payments have different bytes, so the same agent gets two different signatures. The twin already shows how different: its "broker" ink comes from a second payment by the *same agent account*, and it looks like another person wrote it. With real data, a viewer would think the broker refused a forged signature. That is the wrong story.

**Fix:** in `sigPath`, choose the capital and letters from the signer's public key, and the spacing, slant and height from the payment's signature bytes. The agent then always signs in the same hand, never quite identically. Describe it that way too: the letters come from the key and the variation from the signature.

**Smaller point:** the official badge is a grey rounded square inside a dotted circle. The kit has no round version [V], and we can't redraw it, so leave it.

## 7. Naming flag

- **"Trusted Agents" does not appear in the typography of the hero or the twin.** Neither does "Second Signature". [V]
- It does appear in the file name `trusted-agents.png`, which travels with downloads and README links, and in the header of `trusted-agents-before.png`.
- "Trusted Agents" is on the banned list in the Naming section of `anti-slop.md`. I haven't renamed anything.
- No approved name exists, so leaving it off is right for now. When Yuvraj picks one, it belongs at the right end of the "Deposit slip" title strip, at 28 px. My shortlist is in `critique/naming.md`.

## 8. What I didn't check

- No cold human read. Before submission, show the hero to one person for three seconds and ask what happened.
- I didn't re-check rivals today. That is due Tue Dec 8.
- I didn't run `impeccable` or `deslop` myself, and didn't edit any image.

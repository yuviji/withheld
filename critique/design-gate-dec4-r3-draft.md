# Design gate, Dec 4 (round 3): Swiss slip v3 re-gate — DRAFT

Author: Simon. Fri Dec 4, 2026, 5:30 AM PT. This is a draft for the parent to adopt. It is not in `simon-critique-r2.md` or on GitHub.

Gate: `/workspace/design-kb/anti-slop.md`, 27 items, A1 to A3 N/A. Real run: `app/gate5-hero-run.json` at `9cdac00`. I also read the chain and the badge service myself at about 5:21 AM PT.

## Verdict

**The files changed while I was grading.** I was sent the placeholder PNGs. At 5:23 AM PT Jony's real-value PNGs replaced them in the same folder, and were then committed as `b63adef`. I graded both.

| Set | Score | Hard-fails | NOs | Verdict |
| --- | --- | --- | --- | --- |
| **A. Placeholder PNGs**, commit `560d974` | 26/27 (96%) | **C1** | C1 | **FAIL** |
| **B. Real-value PNGs**, commit `b63adef` | 25/27 (93%) | none | W3, N3 | **C1 is YES. HOLD for one footer fix** |

- **C1 flips to YES on set B.** Every value on the frame matches Bob's record. I checked them field by field and did not take Jony's word for it.
- **Set B scores in the SHIP band, and I am still holding it.** The swap deleted "Fictional identity." from the footer and put a note to ourselves in its place. Our spec requires that label. The fix changes the pixels on all four frames, so I need to see them again.
- **Jony's 27/27 is two too high:** W3 for that footer, N3 because the skills weren't run on the final render.
- **The composition stays approved.** Nobody should redraw anything.
- **Both crops keep the empty broker line and the footer,** in both sets.

Set B, so there is no doubt which bytes I mean (SHA-256, first 12; the files in `b63adef` match):

| File | SHA-256 |
| --- | --- |
| `deposit-slip-hero.png` | `45a7cb180a4f` |
| `deposit-slip-hero-16x9.png` | `adb29d40e8db` |
| `deposit-slip-hero-1200x630.png` | `5bd1d0db8689` |
| `screens/01-deposit-received.png` (twin) | `e841b509c432` |

## 1. Copy truth

### "Owner revoked this agent at … CET. The broker checked and did not sign."

| Claim | Set A, printed for #1736 | Set B, printed for #1741 | Evidence for #1741 |
| --- | --- | --- | --- |
| Owner revoked this agent | True | **True** | Revoke `22526a69…` is finalized. Its sender, `462jsV8i…`, is the owner the registry lists |
| at 13:08 CET / 14:03 CET | True of #1736 | **True** | Time table below |
| The broker checked | **False.** #1736 never tried to pay | **True** | The broker read status, payer, owner and card when the signed payment arrived (`20-broker.mjs:114`). Only `status` failed: `Revoked`, must be `Active` |
| and did not sign | Empty. There was nothing to sign | **True** | HTTP 403, `brokerSignatureHex: null`, `brokerSignaturesMade: 0`, `transactionsSubmitted: 0`, `transactionHash: null`. The payer wallet is still at nonce 2 and 19 CCD, so no second payment landed |
| "No transaction." (new in B) | n/a | **True** | Same fields. Not needed, see section 4 |

**The wording is true of the real run, every word.** "The payment was never sent." is gone and stays gone: the agent did send it, to the broker.

**The headline is true.** The AI signed the refused payment (`8b5ef519…`), and x402's own check called it valid before the revoke and after the refusal.

**Don't add an order the run doesn't support.** The agent signed at 13:03:39.686 UTC, 1.2 seconds *before* the revoke was submitted. The payment was sent after it. The slip doesn't say which came first, and that is correct. No caption, alt text or voiceover may say the agent "signed after being revoked".

### Time zone

Zurich is on CET (UTC+1) in December. Both conversions are right. Block times come from the owner's transaction list.

| Revoke | Block time (UTC) | Zurich | Slip |
| --- | --- | --- | --- |
| #1736, old | 12:08:48.605 | 13:08:48 CET | "13:08 CET" was correct for that agent |
| #1741, real run | 13:03:42.605 | 14:03:42 CET (5:03:42 AM PT) | **"14:03 CET" is correct** |

13:03:45.237 UTC is when Bob's script *saw* the revoke finalized. It is the same minute, so the slip is fine. Jony's brief and `run.json` say block times are "rounded to 10 seconds". They aren't: this run has blocks at :08, :20, :32 and :42. Use the block time if anyone ever prints seconds.

### Overclaims and names, on all the PNGs

| Check | Result |
| --- | --- |
| FINMA, Swiss, regulated, approved, compliant, customer, partner | **None.** No cross, no bank mark |
| "Trusted Agents" in the typography | **None,** and it is gone from the file names |
| "Second Signature" in the typography | **None.** Keep it that way |
| VCHF | Set A only, and untrue there. Set B shows CCD, which is what was paid |
| Locks, limits, wallet frozen, seconds to refuse | None |
| "Demo broker" | Both sets |
| **"Fictional identity"** | Set A yes. **Set B no. It must come back** |

## 2. C1, value by value

| On the frame | Set A | Set B | Bob's record | B matches? |
| --- | --- | --- | --- | --- |
| Badge string | `JyP9XfKzdaEXy9pwJCxzN` (#1736) | `JyP9XkoQHhjB7n1rU8zeW` | #1741's badge | Yes |
| Time | 13:08 CET | 14:03 CET | 13:03:42.605 UTC | Yes |
| Currency and amount | VCHF 250.00, invented | CCD 1.00 | 1 CCD | Yes |
| Agent | Murmeli, invented | Agent 1741 | Registry id 1741 | Yes |
| Agent's ink | Made-up bytes | Key `b9066e0b…`, signature `8b5ef519…` | Same | Yes |
| Twin: transaction | All zeros | `fd81ab73…fe5e6` | The accepted 1 CCD deposit | Yes |
| Twin: broker's ink | Made-up bytes | Key `da36f2be…`, signature `f12e983d…` | Signature matches. The key isn't in the record, so I asked the chain: it controls the broker's account | Yes |

**"Agent 1741" is the right answer to the name problem.** The card's name failed naming and must not go on the slip. "Murmeli" above this badge would be a lie. The registry number is true, anyone can look it up, and it needs no new run. My round 2 rule that the name must match the card is met, because this isn't a name. If Yuvraj picks a real name later, that means a new agent and a new run. Don't hold this frame for it.

## 3. Crop check

Measured on the PNGs, in CSS px (half the file's pixels). The numbers are the same in both sets.

| | Hero 1600 x 1000 | 16:9, 1600 x 900 | Link card 1200 x 630 |
| --- | --- | --- | --- |
| **Empty broker line in frame** | Yes | **Yes** | **Yes** |
| Stray ink between "Broker" and the line | 0 px | 0 px | 0 px |
| Clear space above the line | 257 (26% of height) | 241 (27%) | 153 (24%) |
| Both reason sentences in frame | Yes | Yes | Yes |
| **Footer in frame, complete** | Yes | **Yes** | **Yes** |
| Space below the footer | 40 | 24 | 22.5 |
| Set B only: gap from "No transaction." down to the footer | 20.5 | 10.5 | **6** |

- Both are redrawn at their own size, not cut from the hero. That is the right way to do it.
- The 200 px rule was written for a 1,000 px tall frame. The link card's 153 px passes on proportion.
- **Set B adds a collision.** The longer footer now runs under the broker column. On the link card it passes directly beneath "No transaction." with 6 px between them, and the two read as one muddled block. Set A's footer stopped well short of that column.
- **On the 16:9,** the footer sits 2.7% from the bottom edge. A video player's control bar can cover it.

## 4. What the swap changed besides the values

1. **Footer: required fix.** "Fictional identity." became "Display name, not the Agent Card name."
   - The slip says "Owner revoked this agent". That owner is a made-up person from a test identity provider, and now nothing says so. The footer is fixed by my brief and by `CLAUDE.md` on Jony's own branch, and the new brief doesn't mention removing it.
   - The replacement is a note to ourselves. No judge knows what it means. It apologises for a true value, and it sends the curious straight to the card name we are trying not to show.
2. **"No transaction.": cut it.** It is true, and I see the idea: the twin has a hash there. But the empty line already says it, louder. It adds a third statement under the picture and squeezed the two good sentences to make room.
3. **The handwriting: accept it.** The real agent key draws a different mark, with a long g that drops through the line. It covers less of the frame (0.43% blue, was 0.58%) and still reads as a signature. Don't tune the pen to get the old one back, or it stops being real data.
4. **One hand per signer: closed.** The agent's two real signatures look like one signer on two payments.
5. **The amount lost two boxes.** `1.00` draws three digit boxes where `250.00` drew five, so the receipt's row stops short. A printed form doesn't lose boxes when the amount is small.

## 5. Item by item

| Item | A | B | Reason |
| --- | --- | --- | --- |
| S1 ◆ Reads in 3 seconds | YES | YES | The headline says it, and the form shows it |
| S2 ◆ One hero moment | YES | YES | Exactly 3x the next text size on all three frames. There is no margin, so never grow the amount |
| S3 ◆ The consequential moment | YES | YES | A payment nobody co-signed. No shell, no console |
| **C1 ◆ Everything real** | **NO** | **YES** | A: invented name, amount, currency and ink, on an agent that never paid. B: every value checked in section 2 |
| C2 ◆ No fake proof, KPIs or meters | YES | YES | |
| C3 Specific agents, no placeholder clichés | YES | YES | One agent, shown by its own badge string and its own hand. A's invented name is charged to C1, once |
| C4 Precision only as evidence | YES | YES | One time, with its zone, and one checkable string |
| T1 Five or fewer sizes | YES | YES | Four |
| T2 Typeface chosen, with roles | YES | YES | Headline, form text and filled-in values each have a face. Settled last round |
| T3 No shouted eyebrows, no tiny text | YES | YES | 18 px minimum, 16 px on the link card |
| T4 Reading text | YES | YES | N/A, no paragraph |
| K1 Palette from the idea | YES | YES | Pink, form red and white come from the form. The black and blue are Concordium's, as a nod |
| K2 One accent, one meaning | YES | YES | Blue is only ever ink |
| K3 No glow or gradient | YES | YES | Flat fills |
| L1 ◆ No dashboard or card grid | YES | YES | One form |
| L2 One primary action | YES | YES | N/A, a still with no controls |
| L3 No pills, dots or tabs | YES | YES | |
| L4 No frosted or rounded panels | YES | YES | Square corners, no shadow |
| M1 Motion answers an action | YES | YES | N/A, a still |
| M2 Teaser opens on the hero | YES | YES | N/A, a still |
| M3 One signature motion | YES | YES | N/A, a still |
| W1 Headline is ours alone | YES | YES | No rival can put this over their screen |
| W2 No emoji, sparkles, orbs | YES | YES | |
| **W3 One voice** | YES | **NO** | "The broker checked and did not sign." sounds like a clerk. "Display name, not the Agent Card name." sounds like a ticket. **Fix: restore the old footer** |
| N1 Native form | YES | YES | It behaves like a bank form |
| N2 Targets and states | YES | YES | No targets. Refused and accepted are both drawn |
| **N3 `impeccable` and `deslop` on the final render** | YES | **NO** | A: the brief records both on those PNGs. B: the brief says "I did not launch a separate skill session". The footer is what that pass exists to catch. **Fix: run both on the final PNGs** |
| **Total** | **26** | **25** | |

**Round 2's list:** real values, **done in B**. Name on the slip, **done**. "didn't" loosened, **done**. One hand per signer, **done**. `impeccable` and `deslop` after the values went in, **not done**.

## 6. What must change

**Required before it leaves the team**

1. **Restore the footer on all four frames:** "Concordium testnet. Demo broker. Fictional identity."
2. **Run `impeccable` and `deslop`** on the new PNGs and record the findings in the brief.
3. **Commit the new render and send me the PNGs.** I re-check those two items and the four frames, nothing else.

**Should fix in the same render (won't fail the gate)**

4. Cut "No transaction." and put the reason lines back to their old spacing. Take it out of the alt text too.
5. Keep the form's five digit boxes, with the first two blank for `1.00`, on the slip and the receipt.
6. On the 16:9, raise the footer to at least 45 px above the bottom edge (5%). The broker gap has 41 px to spare over the 200 px rule. Use that, not the headline.
7. Correct the "rounded to 10 seconds" note in `run.json` and the brief.

**Do not**

- Print "Second Signature demo agent" or "Murmeli" on this run.
- Touch the headline, the two reason sentences, the palette, the pen or the composition.

**The twin.** It is honest now: #1741 was Active with a valid badge when that deposit was accepted. But #1741 has since been revoked, so anyone who checks the string today finds "Revoked" beside the official badge. **I don't agree that it is public-eligible on its own.** Use it only in sequence with the hero, as in the video's "One deposit earlier." beat or side by side. It needs the same footer fix.

## 7. What happens next

Fix items 1 to 3 and I expect 27/27 and a SHIP for the hero and both crops. This is one line of copy and one re-render, not another round of design. **Until I have seen those PNGs, neither set goes in the README, the submission, the video or a post.**

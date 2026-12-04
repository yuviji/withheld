# Hero brief: the kill switch

## Plan (written before the frame)

**Subject.** The moment after an owner revokes their AI agent. The agent asks for the same tide data it bought two minutes earlier, and this time it is turned away.

**Audience.** Concordium and Encode judges first, then anyone who runs an agent or sells data to one. They should get it in ten seconds with no narration.

**Hero sentence.** "Pull the badge, and every service stops paying your agent."

**What happens, in reading order.**
1. "Refused." is the first thing seen.
2. The Revoke control at the exact centre of the screen is the cause.
3. The ledger above it is how things were: every call paid.
4. The credential, top right, is stamped REVOKED, and its badge slot is empty.

**Reference.** Papers, Please, and nothing else: documents on a desk, ruled ledger paper, ink, one rubber stamp.

**Colors, named from the booth.**

| Name | Value | Used for |
| --- | --- | --- |
| Booth desk | `#343A33` | The flat background |
| Ledger paper | `#DCE0CF` | The ledger and the refusal sheet |
| Card stock | `#EFEDE2` | The credential, and text on the desk |
| Ink | `#1D211C` | Text and redaction bars |
| Faded ink | `#565D50` | Follow-up refusals, labels, the dead README badge |
| Stamp red | `#B3261E` | The only accent: Refused, the stamp, Revoke, the strike lines |

**Type roles: five sizes, three families.**

| Size | Family | Role |
| --- | --- | --- |
| 220 | Plus Jakarta Sans 800 | "Refused." only |
| 56 | Plus Jakarta Sans 800 | The rubber stamp only |
| 28 | Plus Jakarta Sans 700, Geist Mono for the badge string | Hero sentence, agent name, badge string, 403 line |
| 18 | Inter | Short explanations |
| 15 | Geist Mono for data, Inter for labels | Ledger rows, record fields, footer |

## Status: source written, never rendered

`src/trusted-agents.html` is the new frame. **`trusted-agents.png` is still the old dashboard**, because the session could not run `design/render.sh`. Nobody has looked at the new frame. Positions were checked by arithmetic only, using estimated font widths.

## Why Papers, Please

Its whole game is one decision on one piece of paper, and the stamp is the climax. Our story has the same shape: papers are inspected and the agent is turned away. We borrow the desk, the documents and the stamp. We do not borrow the pixel art.

## What changed from the old hero

Before: `trusted-agents-before.png`. The old source is in git at `cdd1b17`.

| Before | Now |
| --- | --- |
| Five similar cards, with the refusal a small feed row | "Refused." at 220px, 3.9 times the next type size (56) |
| Pink Revoke button at the bottom, beside Pause | Hold-to-revoke at (800, 500). No Pause |
| Blue gradient passport with a robot | A paper credential, stamped REVOKED, with an empty badge slot |
| Green-tick proof cards and toggles | Ink bars for what was withheld |
| Spending lock, "sanctions list", `ccd:agent:` ID | Removed |
| No x402 on screen | Every row shows 402, the badge check, the payment and the result |

"3x larger" is met by type size. By area, the refusal sheet is about 1.4 times the ledger.

## Self-grade

**The 24-item checklist has not been graded.** It is in `/workspace/design-kb/anti-slop.md`, which the session could not read, and there is no copy in this repo.

Instead, this is the source checked against the 13 tells in `critique/simon-critique.md`, section 8. It is not a substitute for looking at the render.

| # | Free of this tell? | Note |
| --- | --- | --- |
| 1 App-shell dashboard | Yes | No nav, tabs or wallet chip |
| 2 Equal rounded cards | Yes | Square paper in different sizes, no shadows |
| 3 Gradient and glass | Yes | Flat fills only |
| 4 Robot icon | Yes | |
| 5 Green-tick cards | Yes | |
| 6 Toggles | Yes | |
| 7 Quota progress bar | Yes | |
| 8 Letter avatars | Yes | |
| 9 Stock company names | Yes | Eel Counter, Fog Office, Tide Clerk |
| 10 Pills and decorative timestamps | Yes | Times are a ledger column. The only badges are the README ones |
| 11 Footer button row | Yes | One control, at the centre |
| 12 Doubtful identifiers | **No** | The badge string appears to be CipherHouse's agent. Fix: use our own testnet agent's values |
| 13 Sponsor colors as the palette | Yes | Concordium appears only as the white footer logo |

## Check first when it renders

1. "Refused." must end before x = 1040, where the registry lines start.
2. The hero sentence must stay on one line inside the ledger.
3. The stamp texture must leave REVOKED and "Refused." easy to read.
4. Fonts are used by name and not embedded. Confirm that Plus Jakarta Sans, Inter and Geist Mono are installed, or embed them.
5. The badge text must fit inside both README badges.

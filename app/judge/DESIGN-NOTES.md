# Judge page: design notes

Designer's plan and record for the deployed judge page (`app/judge/public/`) and the wine-shop slip states. It is built against `app/judge/CONTRACT.md`. The four approved slip frames are untouched: the shop states are new URL hashes on the same source file, and they have their own geometry.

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

## Slip states added (`design/pitches/src/deposit-slip-hero.html`)

See "What was built" below.

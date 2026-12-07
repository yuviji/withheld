# README visual set

Product name: **Withheld**. The README shows four real screens of the product, then one Dec 4 slip in "Where it started". Nothing else in this folder goes in the README.

## Order (Withheld, Dec 7, 2026)

| # | File | Source | Size | Where |
| --- | --- | --- | --- | --- |
| 1 | `01-landing.png` | `design/system/shots-live/landing-1440.png` (2x), downscaled | 1600×1000 | README hero, under the pitch |
| 2 | `02-agent-bought.png` | `design/system/shots-live/agent-adult-result-1440.png` | 1440×1972 | "Try it", after the routes |
| 3 | `03-owner-app.png` | `design/system/shots-live/owner-adult-home-1440.png` (2x), downscaled | 1600×1629 | After "How a purchase works" |
| 4 | `04-refused-born-2008.png` | `design/system/shots-live/agent-born2008-result-1440.png` (2x), downscaled | 1600×1562 | Right after 3, the refusal |
| 5 | `hero.png` | Dec 4 slip (see below) | 3200×1800 | "Where it started (Dec 4)", last |

## Alt text

**01-landing.png.** The Withheld landing page. Headline: "The shop needs one fact. Not your name." Beside it, a receipt from the Demo wine shop for 1.00 CCD paid by Agent 1799 on Sun, Dec 6. Two blue signatures sit on two lines: Agent 1799, with the Concordium badge and the badge string JyP9U26J…Ekefbm, and the Demo wine shop, whose line reads "21 or older. Name withheld." Below: "Fee 7.41 CCD, paid by the shop", a transaction hash, and links to CCDExplorer and CCDScan.

**02-agent-bought.png.** The agent console after "buy a red under 20 CCD". Agent 1897 narrates: it is buying Ridge Line Red 2019 at 18 CCD; the shop answered 402 and asked its owner one fact, 21 or older; the owner proved it; the agent signed 18 CCD from its registered wallet; the shop ran its 9 checks and co-signed as sponsor. Under "Bought.", a receipt with both blue signatures, "21 or older. Name withheld." and "Fee 7.34 CCD, paid by the shop." Below it, the table of 9 checks, every one "passes".

**03-owner-app.png.** The owner app for Agent 1898. Left: the demo owner (fictional test identity, 21 or older), the agent's blue signature, the official Verified by Concordium badge, "Active in the Agent Registry", its badge string, links to its Agent Card and its registration on CCDExplorer, and its wallet, limit of 20 CCD a payment and 40 CCD a day, and lending. Right: a card headed "Demo wine shop, 21 or older." with name, birth date, nationality and country of residence blacked out and the button "Stop lending '21 or older' to this shop."; an activity list of registry events with CCDExplorer links; spending-limit and fund controls; and "Revoke this agent".

**04-refused-born-2008.png.** The agent console for a demo owner born 2008. Grok planned Ridge Line Red 2019 at 18 CCD and never saw who the owner is. The shop asked for 21 or older and the result is "Not bought." The receipt is marked Refused: Agent 1909 never signed, the shop's line reads "Can't prove 21 or older. The shop didn't sign." and "Nothing was sent to testnet." The checks show the proof failing at Concordium's verifier and the shop stopping there.

## Conditions (product screens)

- Real renders of the product pages in headless Chrome, on testnet data from Dec 6, 2026 (DESIGN-NOTES.md "Product pages (Dec 7)"). Agents 1897, 1898 and 1909 are demo agents of fictional test identities; Agent 1799's payment on the landing is a recorded testnet payment (`39f0a0a4…1ff5`).
- `02-agent-bought.png` was taken at `2e9fde2`, before the Dec 7 copy fixes; the others at `088e5f8` or `86194e1`. Re-shoot 02 if the console's narration or checks table changes again.
- 02 has no planner line; 04 shows "Grok planned it". Don't caption 02 as a Grok plan.
- 01, 02 and 04 carry the footer "Concordium testnet. Demo shop…" and 03 says "Demo owner · Fictional test identity". Don't crop those lines off.
- Swap in shots of the production deploy once it serves `main`; keep this order and update the alt text to match.
- Never show `JyP9XUPBKKFFfuT9d642p` (another team's badge) in any shot.

## Dec 4 images (history)

`hero.png` appears in "Where it started (Dec 4)". `screen-01.png` and `teaser.gif` are no longer in the README; their conditions below still hold if they're used anywhere.

Simon pass: Dec 4, 2026 (round 3, 27/27). The Agent Card rename (`Agent 1741`, footer disclosure dropped) is a data-label change only. After that, a spacing fix: the title rule clears the headline by at least 0.35em of the headline size, and the Badge label uses the same label-to-field gap as “Currency and amount.” A later pass keeps the signature’s descender from reaching the name: the mark may cross its line slightly but stays at least 12 CSS px above “Agent 1741,” and the headline baseline-to-Currency/Amount gap is at least twice the label-to-box gap. Copy, run data, and `discloseDisplayName=false` are unchanged.

These are the only images for the README. Rejected mocks (the v1 dashboard, the parked kill-switch, placeholder slips, the signature test sheet) are not in this folder and must not be added.

### Order

1. `hero.png` — 16:9 of the refused deposit slip. Headline: “The AI signed. The broker didn't.” This is the README hero.
2. `screen-01.png` — the accepted twin of the same run (“So did the broker.”), sequenced after the hero. Never used alone.

3. `teaser.gif` — 0–8.5 s of the 9:16 reel (kept outside the repo; re-rendered Dec 5, 2026, r3), 4:5, 540×675, 15 fps, 128 frames, 0.9 MB, cut from the source window x 0–1080, y 252–1602 so the whole slip fits, from “Deposit slip” through the receipt row. The refused slip first, then the twin one payment earlier. Same run #1741 data and the same pen as the approved frames; the slip is re-set for 9:16, so both signatures are drawn smaller (AI agent 78%, broker 70%) to keep the ink at least 16 px off the Currency/Amount boxes and 12 px off any text. The badge field reads “Concordium badge”. There is no event label above the headline. Product name is **Withheld** (Yuvraj, Dec 6; it replaced Same Hands). It is not in this GIF; the reel's end card still reads Same Hands until the reel is re-rendered. Hero before twin, as above. Slip agent remains Agent 1741.

### Alt text

**hero.png.** A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” Footer: “Concordium testnet. Demo broker.”

**screen-01.png.** The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: “Deposit received.” and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.

**teaser.gif.** An animated pink deposit slip for CCD 1.00, headed “The AI signed. The broker didn't.” Blue ink writes the AI agent's signature above Agent 1741, beside an empty dotted circle labelled “Concordium badge”. The broker's line stays empty, and three lines appear under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” The view slides to the same slip one payment earlier, headed “One payment earlier, both signed.” The AI agent signs, then the broker signs, the official badge fills the circle, “Deposit received.” and the transaction hash appear, and the receipt fills in with Agent 1741 and Demo broker.

### Conditions

- The name on the slip, `Agent 1741`, is the Agent Card name at gist revision `22b4d3c0c6286c909b290e425726460ee3ccc533`. `discloseDisplayName` is false; the footer is “Concordium testnet. Demo broker.”
- Never write that “the card shows Revoked.” Only “the registry shows Revoked” is allowed. The registry status after this run is Revoked. The on-chain pin still points at gist revision `f92f5375` (old name, `active: true`). Do not point a judge at the card for current status.
- The twin (`screen-01.png`) goes public only in sequence with the hero, never alone. It is the accepted half of the same run, not a badge proof of current status.

Full-resolution frames, including both crops, are in `design/approved/`.

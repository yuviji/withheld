# README visual set

Simon pass: Dec 4, 2026 (round 3, 27/27). The Agent Card rename (`Agent 1741`, footer disclosure dropped) is a data-label change only. After that, a spacing fix: the title rule clears the headline by at least 0.35em of the headline size, and the Badge label uses the same label-to-field gap as “Currency and amount.” A later pass keeps the signature’s descender from reaching the name: the mark may cross its line slightly but stays at least 12 CSS px above “Agent 1741,” and the headline baseline-to-Currency/Amount gap is at least twice the label-to-box gap. Copy, run data, and `discloseDisplayName=false` are unchanged.

These are the only images for the README. Rejected mocks (the v1 dashboard, the parked kill-switch, placeholder slips, the signature test sheet) are not in this folder and must not be added.

## Order

1. `hero.png` — 16:9 of the refused deposit slip. Headline: “The AI signed. The broker didn't.” This is the README hero.
2. `screen-01.png` — the accepted twin of the same run (“So did the broker.”), sequenced after the hero. Never used alone.

3. `teaser.gif` — 0–8.5 s of the 9:16 reel (kept outside the repo; re-rendered Dec 5, 2026, r3), 4:5, 540×675, 15 fps, 128 frames, 0.9 MB, cut from the source window x 0–1080, y 252–1602 so the whole slip fits, from “Deposit slip” through the receipt row. The refused slip first, then the twin one payment earlier. Same run #1741 data and the same pen as the approved frames; the slip is re-set for 9:16, so both signatures are drawn smaller (AI agent 78%, broker 70%) to keep the ink at least 16 px off the Currency/Amount boxes and 12 px off any text. The badge field reads “Concordium badge”. There is no event label above the headline. Product name is **Withheld** (Yuvraj, Dec 6; it replaced Same Hands). It is not in this GIF; the reel's end card still reads Same Hands until the reel is re-rendered. Hero before twin, as above. Slip agent remains Agent 1741.

## Alt text

**hero.png.** A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” Footer: “Concordium testnet. Demo broker.”

**screen-01.png.** The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: “Deposit received.” and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.

**teaser.gif.** An animated pink deposit slip for CCD 1.00, headed “The AI signed. The broker didn't.” Blue ink writes the AI agent's signature above Agent 1741, beside an empty dotted circle labelled “Concordium badge”. The broker's line stays empty, and three lines appear under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” The view slides to the same slip one payment earlier, headed “One payment earlier, both signed.” The AI agent signs, then the broker signs, the official badge fills the circle, “Deposit received.” and the transaction hash appear, and the receipt fills in with Agent 1741 and Demo broker.

## Conditions

- The name on the slip, `Agent 1741`, is the Agent Card name at gist revision `22b4d3c0c6286c909b290e425726460ee3ccc533`. `discloseDisplayName` is false; the footer is “Concordium testnet. Demo broker.”
- Never write that “the card shows Revoked.” Only “the registry shows Revoked” is allowed. The registry status after this run is Revoked. The on-chain pin still points at gist revision `f92f5375` (old name, `active: true`). Do not point a judge at the card for current status.
- The twin (`screen-01.png`) goes public only in sequence with the hero, never alone. It is the accepted half of the same run, not a badge proof of current status.

Full-resolution frames, including both crops, are in `design/approved/`.

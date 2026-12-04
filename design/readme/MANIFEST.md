# README visual set

Simon pass: Dec 4, 2026 (round 3, 27/27).

These are the only images for the README. Rejected mocks (the v1 dashboard, the parked kill-switch, placeholder slips, the signature test sheet) are not in this folder and must not be added.

## Order

1. `hero.png` — 16:9 of the refused deposit slip. Headline: “The AI signed. The broker didn't.” This is the README hero.
2. `screen-01.png` — the accepted twin of the same run (“So did the broker.”), sequenced after the hero. Never used alone.

`teaser.gif` is pending the reel and is not in this set yet.

## Alt text

**hero.png.** A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” Footer: “Concordium testnet. Demo broker. Display name, not the Agent Card name.”

**screen-01.png.** The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: “Deposit received.” and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.

## Conditions

- Never print the Agent Card name. The slip shows the display name Agent 1741. The footer line “Display name, not the Agent Card name.” stays until Bob renames the Agent Card to “Agent 1741”; then set `discloseDisplayName` to false in `design/pitches/src/run.json` and rebuild.
- Nothing in a frame, caption, alt text or voiceover may imply that the Agent Card shows Revoked. After this run the registry status is Revoked, but the public card still says `active: true`. Do not point a judge at the card for current status, and do not use the card as proof that the agent is still Active.
- The twin (`screen-01.png`) goes public only in sequence with the hero, never alone. It is the accepted half of the same run, not a badge proof of current status. A check today finds a revoked registry agent and a card that still says active.

Full-resolution frames, including both crops, are in `design/approved/`.

# README visual set

Product name: **Withheld**. The README shows five crops of real product screens and one silent recording, then one Dec 4 slip in "Where it started". Nothing else in this folder goes in the README.

## Order (Dec 7, 2026)

Each crop shows one region of a full-page capture, sized so the key text stays readable on a phone. All five come from captures at device scale 2 with the browser's time zone set to America/Los_Angeles, so every time reads PST. The full pages are the `@2x` files in `design/system/shots-live/`.

| # | File | Crop of | Size (px) | Shown at | Where |
| --- | --- | --- | --- | --- | --- |
| 1 | `01-receipt.png` | `landing-1070@2x.png`: the receipt card (its page caption is README text under it) | 922×990 | `width="461"` | Under the pitch, the README hero |
| 2 | `02-bought.png` | `agent-adult-result-390@2x.png`: "Bought.", the receipt and "All 9 checks passed." (the Grok line is quoted in the README text) | 780×1500 | `width="390"` | After the routes, left of 4 |
| 3 | `04-refused.png` | `agent-born2008-result-390@2x.png`: "Not bought.", the refused receipt and the checks through "Agent Registry: Active, passes" (the two that ran) | 780×1619 | `width="390"` | Right of 2 |
| 4 | `03-owner-agent.png` | `owner-adult-home-390@2x.png`: top of the page through the "Tell Agent NNNN what to buy" button (the demo owner line, the agent's signature, badge, status, badge string and links) | 780×1364 | `width="390"` | After "Owner controls", left of 5 |
| 5 | `03-owner-lending.png` | `owner-adult-home-390@2x.png`: what follows the button on a phone: the lending card, then the agent's facts (wallet, balance, limit, lending) | 780×1433 | `width="390"` | Right of 4 |
| 6 | `05-bought.gif` | `withheld-product-v2.mp4` (the product reel, kept outside the repo), 62.6 to 72.2 s, top 1080×1350 | 432×540, 12 fps, 9.6 s, 0.56 MB, loops | `width="360"` | Top of "How a purchase works" |
| 7 | `hero.png` | Dec 4 slip (see below) | 3200×1800 | full width | "Where it started (Dec 4)", last |

The GIF is a silent cut of real testnet screen recordings of Agent 1915 (transaction `2d475706…2f38`, the README's Agent 1915 row). Its burned-in captions are the reel's: "Grok planned it. It never saw who the owner is.", "Nine checks pass. Then the shop's key signs too." (with the edit marker "Cut: 4 s, waiting for finality") and "The shop sponsors the x402 payment." Re-cut it from a newer reel only if that reel's captions say nothing about how the video was made.

Pairs (2 and 3, 4 and 5) are inline images in one centered paragraph: side by side on a desktop column, stacked on a phone.

The owner pair follows the phone page's order since PR #72 (lend card right after the button, facts after it). 4 cuts just under the button, so it is the agent itself; 5 starts at "What you lend through Agent NNNN" and ends after the facts. The facts sit in 5, not 4, because that is where the page puts them and because the limit is what the lend card's last line ("…with the Agent Registry and your limits") points to; it also keeps the two crops within 5% of each other's height, so the desktop pair lines up.

Legibility: the phone crops are 390 CSS px wide, shown at 0.92 to 1.0 in a 358 to 390 px phone column, so their smallest text is about 13 px and the key lines (the receipt fact, "All 9 checks passed.", the refusal, the lending card) are 15 to 30 px. `01-receipt.png` is the landing's receipt at a 1070 px window, where the card is 455 CSS px: the narrowest it gets with both signatures side by side and every line inside its padding (narrower, "Name withheld." runs into the card's edge). In a 358 px phone column it scales to 0.78, so its 14 px lines (payer, date, fee and hash) show at about 10.9 px, 11 px from a 363 px column up, and "21 or older. Name withheld." at about 23 px.

## Alt text

The README carries the full alt text on each `<img>`. Keep it in step with the image: quote what the image says, don't describe what it doesn't show.

- **01-receipt.png.** A receipt from the Demo wine shop for 18 CCD, paid by Agent 1926 (Mon, Dec 7, 12:46 AM PST), Ridge Line Red 2019, 1 bottle. Two blue signatures side by side, Agent 1926 with the Concordium badge and badge string JyP9WR6T…StYRCt, and the Demo wine shop over "21 or older. Name withheld." "Fee 7.30 CCD, paid by the shop.", hash 6725b25e…86d57d, explorer links.
- **02-bought.png.** "Bought. The shop ran its 9 checks, co-signed and paid the network fee." and the receipt for 18 CCD by Agent 1926 (Mon, Dec 7, 12:46 AM PST), both signatures, "Fee 7.30 CCD, paid by the shop." and "All 9 checks passed."
- **04-refused.png.** "Not bought." Refused receipt for Agent 1965, nothing sent (Mon, Dec 7, 5:39 AM PST); "Can't prove 21 or older. The shop didn't sign."; "The shop stopped at the proof (2 of its 9 checks ran)."; the verifier check failing, "Proof made for this shop" not checked ("no valid proof"), "Agent Registry: Active" passing ("Status read from the registry").
- **03-owner-agent.png.** "Demo owner · Fictional test identity, 21 or older", account 3ySZbN2j…yRhwUz, balance 19,867.52 CCD; then Agent 1964: signature, official badge, "Active in the Agent Registry", badge string JyP9X8gkw39dvwy6piEBL, Agent Card and CCDExplorer links, "Tell Agent 1964 what to buy".
- **05-bought.gif.** The three captions above over the console's "Buying Ridge Line Red 2019 at 18 CCD.", "Bought." and the checks, then the shop's signature, "21 or older. Name withheld." and "Fee 7.32 CCD, paid by the shop."
- **03-owner-lending.png.** "What you lend through Agent 1964": "Demo wine shop. 21 or older.", the blacked-out attributes, "Stop lending '21 or older' to this shop."; then wallet 3op6jDVy…sYiXNo, wallet balance 60.00 CCD, limit 25 CCD a payment and 60 CCD a day, "Lending: Demo wine shop: lends '21 or older'".

## Conditions (product screens)

- Real renders of the product pages in headless Chrome (device scale 2, time zone America/Los_Angeles). 01 and 02 were re-shot on Dec 7, 2026 from a local dev server against live Concordium testnet; they match `main` at `c36654b`, which production serves since Dec 7, plus the landing's receipt change in this PR. The agent's planner was the Grok function of a deployed preview, so the Grok line quoted in the README is Grok's real answer.
- Agent 1926 belongs to a fresh 21+ demo owner (`4MpHQr8T…SfS7aC`); its purchase is transaction `6725b25e…86d57d`. Agent 1964 (03, both crops) belongs to another fresh 21+ demo owner (`3ySZbN2j…yRhwUz`; registration `fedea837…c1c941`). Agent 1965 (04) belongs to a fresh born-2008 demo owner (`3orB5NCD…6ywpPJ`; registration `bab700e4…d8c510`); nothing was sent for it. All three owners are fictional test identities. The landing's receipt (01) is the same Agent 1926 purchase, recorded in `app/judge/public/withheld/pages/landing.mjs`: amount, time, fee and keys from the shop's chain read-back of `6725b25e…86d57d`, both signatures from the transaction itself (gRPC `getBlockItems`), so its two hands are the ones in 02.
- 03 shows Agent 1964 straight after it was created (wallet balance 60.00 CCD, no purchase). 03 and 04 were re-shot on Dec 7, 2026, about 5:40 AM PST, from a local dev server on `main` at `61b80ee` (PR #68's flat owner home, PR #72's phone order, PR #69's registry row) against live testnet, because production could not yet deploy #72; 01, 02 and the GIF are unchanged. Re-shoot 03 and 04 from production once it serves `61b80ee` or later, if anything visible differs.
- The crops leave off the pages' footers ("Concordium testnet. Demo shop…", "Demo owner · Fictional test identity"). 03-owner-agent keeps the owner page's top line, "Demo owner · Fictional test identity, 21 or older". The README says testnet, Demo shop and fictional test identities in "Try it", above the first pair. Keep that line if the crops stay.
- Re-shoot from production after any UI change; keep this order and update the alt text to match.
- Never show another team's badge string in any shot.

## Dec 4 images (history)

`hero.png` appears in "Where it started (Dec 4)". `screen-01.png` and `teaser.gif` are no longer in the README; their conditions below still hold if they're used anywhere.

Spacing rules for the slip: the title rule clears the headline by at least 0.35em of the headline size, and the Badge label uses the same label-to-field gap as "Currency and amount." The signature may cross its line slightly but stays at least 12 CSS px above "Agent 1741," and the headline baseline-to-Currency/Amount gap is at least twice the label-to-box gap. The Agent Card rename (`Agent 1741`, footer disclosure dropped) is a data-label change only. Copy, run data and `discloseDisplayName=false` are unchanged.

Rejected mocks (the v1 dashboard, the parked kill-switch, placeholder slips, the signature test sheet) are not in this folder and must not be added.

### Order

1. `hero.png`: 16:9 of the refused deposit slip. Headline: "The AI signed. The broker didn't."
2. `screen-01.png`: the accepted twin of the same run ("So did the broker."), sequenced after the hero. Never used alone.
3. `teaser.gif`: 0–8.5 s of the 9:16 reel (kept outside the repo; re-rendered Dec 5, 2026), 4:5, 540×675, 15 fps, 128 frames, 0.9 MB, cut from the source window x 0–1080, y 252–1602 so the whole slip fits, from "Deposit slip" through the receipt row. The refused slip first, then the twin one payment earlier. Same run #1741 data and the same pen as the approved frames; the slip is re-set for 9:16, so both signatures are drawn smaller (AI agent 78%, broker 70%) to keep the ink at least 16 px off the Currency/Amount boxes and 12 px off any text. The badge field reads "Concordium badge". There is no event label above the headline. The product name is not in this GIF; the reel's end card still reads the old name until the reel is re-rendered. Slip agent remains Agent 1741.

### Alt text

**hero.png.** A pink deposit slip headed "The AI signed. The broker didn't." for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: "Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction." Footer: "Concordium testnet. Demo broker."

**screen-01.png.** The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: "Deposit received." and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.

**teaser.gif.** An animated pink deposit slip for CCD 1.00, headed "The AI signed. The broker didn't." Blue ink writes the AI agent's signature above Agent 1741, beside an empty dotted circle labelled "Concordium badge". The broker's line stays empty, and three lines appear under it: "Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction." The view slides to the same slip one payment earlier, headed "One payment earlier, both signed." The AI agent signs, then the broker signs, the official badge fills the circle, "Deposit received." and the transaction hash appear, and the receipt fills in with Agent 1741 and Demo broker.

### Conditions

- The name on the slip is `Agent 1741`. `discloseDisplayName` is false; the footer is "Concordium testnet. Demo broker."
- Never write that "the card shows Revoked." Only "the registry shows Revoked" is allowed. The registry status after this run is Revoked. Its on-chain card pin is an older revision, so do not point a judge at the card for current status.
- The twin (`screen-01.png`) goes public only in sequence with the hero, never alone. It is the accepted half of the same run, not a badge proof of current status.

Full-resolution frames, including both crops, are in `design/approved/`.

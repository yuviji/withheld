# README visual set

Product name: **Withheld**. The README shows five crops of real product screens and one silent recording, then one Dec 4 slip in "Where it started". Nothing else in this folder goes in the README.

## Order (Dec 7, 2026)

Each crop shows one region of a full-page capture, sized so the key text stays readable on a phone. All five come from captures at device scale 2 with the browser's time zone set to America/Los_Angeles, so every time reads PST. The full pages are the `@2x` files in `design/system/shots-live/`.

| # | File | Crop of | Size (px) | Shown at | Where |
| --- | --- | --- | --- | --- | --- |
| 1 | `01-receipt.png` | `landing-1440@2x.png`: the receipt card and its caption | 1048×1040 | `width="524"` | Under the pitch, the README hero |
| 2 | `02-bought.png` | `agent-adult-result-390@2x.png`: the agent's narration from the Grok line, "Bought.", the receipt and "All 9 checks passed." | 780×2620 | `width="390"` | After the routes, left of 4 |
| 3 | `04-refused.png` | `agent-born2008-result-390@2x.png`: "Not bought.", the refused receipt and the failing check | 780×1350 | `width="390"` | Right of 2 |
| 4 | `03-owner-agent.png` | `owner-adult-home-390@2x.png`: the agent card, badge, wallet, limit and lending | 780×1190 | `width="390"` | After "Owner controls", left of 5 |
| 5 | `03-owner-lending.png` | `owner-adult-home-390@2x.png`: the lending card | 780×1030 | `width="390"` | Right of 4 |
| 6 | `05-bought.gif` | `withheld-product-v2.mp4` (the product reel, kept outside the repo), 62.6 to 72.2 s, top 1080×1350 | 432×540, 12 fps, 9.6 s, 0.56 MB, loops | `width="360"` | Top of "How a purchase works" |
| 7 | `hero.png` | Dec 4 slip (see below) | 3200×1800 | full width | "Where it started (Dec 4)", last |

The GIF is a silent cut of real testnet screen recordings of Agent 1915 (transaction `2d475706…2f38`, the README's Agent 1915 row). Its burned-in captions are the reel's: "Grok planned it. It never saw who the owner is.", "Nine checks pass. Then the shop's key signs too." (with the edit marker "Cut: 4 s, waiting for finality") and "The shop sponsors the x402 payment." Re-cut it from a newer reel only if that reel's captions say nothing about how the video was made.

Pairs (2 and 3, 4 and 5) are inline images in one centered paragraph: side by side on a desktop column, stacked on a phone.

Legibility: the phone crops are 390 CSS px wide, shown at 0.92 to 1.0 in a 358 to 390 px phone column, so their smallest text is about 12 px and the key lines (the receipt fact, "All 9 checks passed.", the refusal, the lending card) are 15 to 30 px. `01-receipt.png` scales to about 0.68 on a 358 px phone column (GitHub mobile): "21 or older. Name withheld." stays about 22 px, the amount about 12 px and the payer and date lines about 10 px. It is the one crop that trades phone size for the side-by-side signatures.

## Alt text

The README carries the full alt text on each `<img>`. Keep it in step with the image: quote what the image says, don't describe what it doesn't show.

- **01-receipt.png.** A receipt from the Demo wine shop for 1.00 CCD, paid by Agent 1799 on Sun, Dec 6. Two blue signatures, Agent 1799 with the Concordium badge and badge string JyP9U26J…Ekefbm, and the Demo wine shop over "21 or older. Name withheld." Fee line, hash, explorer links, and the caption "A recorded payment…".
- **02-bought.png.** The agent's narration, starting "Buying Ridge Line Red 2019 at 18 CCD. Grok planned it from your words, the shop’s list and my limit. It never saw who my owner is.", then "Bought." and the receipt for 18 CCD by Agent 1926 (Mon, Dec 7, 12:46 AM PST), both signatures, "Fee 7.30 CCD, paid by the shop." and "All 9 checks passed."
- **04-refused.png.** "Not bought." Refused receipt for Agent 1930, nothing sent (Mon, Dec 7, 12:53 AM PST); "Can't prove 21 or older. The shop didn't sign."; "The shop stopped at the proof (2 of its 9 checks ran)."; the verifier check failing.
- **03-owner-agent.png.** Agent 1926's card: signature, official badge, "Active in the Agent Registry", badge string, Agent Card and CCDExplorer links, wallet, balance 60.00 CCD, limit 25/60 CCD, lending.
- **05-bought.gif.** The three captions above over the console's "Buying Ridge Line Red 2019 at 18 CCD.", "Bought." and the checks, then the shop's signature, "21 or older. Name withheld." and "Fee 7.32 CCD, paid by the shop."
- **03-owner-lending.png.** "What you lend through Agent 1926": "Demo wine shop. 21 or older.", the blacked-out attributes, "Stop lending '21 or older' to this shop."

## Conditions (product screens)

- Real renders of the product pages in headless Chrome (device scale 2, time zone America/Los_Angeles), re-shot on Dec 7, 2026 from the local dev server on `lead/readme` (which includes `main` at `c36654b`) against live Concordium testnet. The agent's planner was the Grok function of a deployed preview, so 02's Grok line is Grok's real answer. Production still serves older code (the Vercel deploy quota), so these match `main`, not yet the live URL.
- Agent 1926 belongs to a fresh 21+ demo owner (`4MpHQr8T…SfS7aC`); its purchase is transaction `6725b25e…86d57d`. Agent 1930 belongs to a fresh born-2008 demo owner (`4PaKNDR3…THEj9P`; registration `bf745374…06df7b`); nothing was sent for it. Both owners are fictional test identities. Agent 1799's payment on the landing is a recorded testnet payment (`39f0a0a4…1ff5`).
- 03 shows Agent 1926 before its purchase (balance 60.00 CCD).
- The crops leave off the pages' footers ("Concordium testnet. Demo shop…", "Demo owner · Fictional test identity"). The README says testnet, Demo shop and fictional test identities in "Try it", above the first pair. Keep that line if the crops stay.
- Swap in shots of the production deploy once it serves `main`; keep this order and update the alt text to match.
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

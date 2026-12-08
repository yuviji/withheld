# Withheld: taste plan

Dec 8, 2026, for the Wednesday build. This plan sits on top of `design/system/DIRECTION.md` and `tokens.css` and changes none of their fonts, colours, radii or tokens. It answers Farmer's Dec 8 bar (taste over features), and the critic gates it. Jony's `design-kb/withheld.md` is an input: §2 says what I took from it. Every line of copy below follows STATE.md's copy rules.

## 1. The one feeling

**"The shop signed for something it never got to see."** A quiet, slightly funny relief: the shop got its answer, signed it in its own hand, and the owner's name stayed covered.

- **The judge**, cold, on a laptop at 1440: in the first 3 seconds they watch a shop's signature write itself onto a receipt above "21 or older. Name withheld.", and in their own run they see it happen for real.
- **The owner**, on a phone at 390: an identity card with every line covered except the one fact the shop asked for, and one tap to prove it.

The joke is never written. It comes from the situation: a blacked-out identity card, and a shop signing under a line that says what it didn't learn.

## 2. Jony's input: adopt, adapt, reject

| Jony's idea | Call | Why |
| --- | --- | --- |
| Mood "a notary's desk", paper, ink, bar, signature | Adopt | It's the system we already have; it names it well |
| Ship order: Two hands, redacted card, Stop lending | Adopt | Same order below. One correction: Two hands isn't "mostly built". `.hand.writing` exists in `base.css` but nothing applies it, and the console draws the receipt only after the run ends |
| M2 trigger on `signed`, shop writes on 600 ms | Adapt | The shop's hand writes on at **`submitted`** (it carries `sponsorPublicKey`, `sponsorSigHex`, `receipt`). `signed` is the agent's signature, so that's when the waiting receipt appears |
| M2 `stroke-dashoffset` | Reject | `sigPath` returns a filled outline (`.hand path { fill }`), so a dash offset would trace the outline. Keep the shipped `clip-path` wipe (`@keyframes write-on`) |
| M2 fact line Withheld → Ink 180 ms after the ink | Adopt | It's the beat that makes the line read as the shop's statement |
| M2 "fix the agent's stand-in hand" | Already done | `agent.mjs` draws it from `signed.agentPublicKey` and `paymentSigHex` |
| M1 the redacted card | Adopt | The funniest true image the product has |
| M1 "Address" row | Reject | Not a Concordium identity attribute; DIRECTION round 1 dropped it |
| M1 "This is all Demo wine shop learns." | Reject | That's a "nothing else" claim, and the proof carries a linkable credential ID |
| M1 title "asks one thing", button "Lend this fact" | Reject | The shipped "Demo wine shop asks" / "Are you 21 or older?" / "Prove 21 or older" are tested in the wallet take and the e2e. At that tap the owner proves something; "lend" is the standing consent on the home |
| M1 no motion on the bars | Adopt | Redaction is the default state, not a show |
| M3 confirm sheet before Stop lending | Reject | It's reversible ("Lend again"). Confirms are for permanent acts (Revoke keeps its sheet). It would also add a tap to the live demo |
| M3 primary in Refused colour | Reject | Refused means a refusal or a permanent act. Stopping a lend is neither |
| M3 card flattens and moves into the activity list | Adapt | It flattens **in place**. Moving it between lists would take the "Lend again" button with it, and that's risky a day out |
| M3 1 px Ink strike | Reject | Keep the shipped 3 px strike in Withheld (critic-passed). Animate the drawing of it, not a new look |
| M3 new lead line and activity row copy | Reject | Activity lines are the API's, verbatim. The card's shipped sentence already says it |
| No sound in the web app; pen scratch in video only | Adapt | No sound in the app. Video: only if Yuvraj mixes it with his voiceover, recorded from a real pen, under 600 ms. The passed submission cut isn't reopened for it |
| Humour: one aside per receipt, from the shop | Adopt | The aside is "21 or older. Name withheld." No new jokes get written |
| Engraving style block, no blue in art | Adopt | With one change: art keeps a white ground and sits on the page with `mix-blend-mode: multiply`, not a cut-out (hairlines don't survive background removal) |
| W-01/W-02 one bottle per catalog item (8) | Adapt | **4 bottles, one per `colour`** (red, white, rosé, sparkling). Eight engravings drift; four can be checked by eye. The label stays HTML |
| W-03 generated guilloche card | Reject | A 343 px JPEG blurs hairlines and reads as a forged ID. The card is drawn in code |
| W-04 storefront header | Reject | Pushes the catalog and the 402 down. The shop's job is checkout, not atmosphere |
| W-05 pen on a blank signature line | Adopt | Owner home, desktop, the empty right column before the first agent |
| W-06 empty basket | Reject | Round 2's critic removed the console's basket. The empty console is one input |
| W-07 favicon drawn in code | Adopt | Every page ships `href="data:,"` today |
| W-08 OG card | Adapt | Composed in code from the real landing receipt and headline. No generated art |
| W-09 docs header | Reject | Decoration on a page whose job is the snippet |
| W-10 refused-state art | Reject | The empty shop line is the refusal. Art would fill the absence that tells the story |

## 3. Three signature moments

### Moment 1. Two hands (the receipt writes itself, live)

The one signature motion, now actually wired. Surfaces: the agent console (live) and the landing (once per session).

**Console trigger.** `logEvent(e)` in `pages/agent.mjs`:
- `checkout` keeps `e.lines` (the item) for the waiting receipt.
- `signed` (`agentPublicKey`, `paymentSigHex`, `amountCcd`, `shopName`, `slipLine`) renders the **waiting receipt** into `#result-receipt-slot` and shows `#result`.
- `submitted` (`sponsorPublicKey`, `sponsorSigHex`, `receipt`, `tx`) turns it into the **writing** receipt.
- `finish()` must not replace a receipt that is already writing or written. It fills in the heading, checks and links around it.

**Choreography** (tokens only):

| t | What changes |
| --- | --- |
| `signed` + 0 | Waiting receipt enters: opacity 0→1 and translateY 8→0 px, `--dur-state` `--ease-out`. Agent's hand **drawn, not written** (static, Signed blue). Header: "Demo wine shop" and the amount in Withheld. Meta: "Signed by Agent 1967". Item row from `checkout.lines`, so nothing shifts later. Shop column: empty rule in Withheld, shop name, and under it in 14 px Withheld: "Checking before it signs." |
| `submitted` + 0 | Shop's hand from `sponsorPublicKey`/`sponsorSigHex` gets `.writing`: the `write-on` clip wipe left→right, `--dur-ink` 600 ms `--ease-out`. Its rule goes Withheld → Ink, 180 ms |
| + 600 | Shop's line crossfades to `slipLine` ("21 or older. Name withheld.") in Ink at title size, 180 ms opacity. Amount Withheld → Ink. Meta becomes "Paid by Agent 1967". Footer (fee, hash, CCDExplorer, CCDScan) fades in, 180 ms |
| refused (`checked.sign === false` or a refused `finish`) | No ink. The amount crossfades to "Refused" in Refused (180 ms); the shop's rule stays empty. "Checking before it signs." becomes the refusal line, verbatim, in Ink, e.g. "Owner stopped lending ‘21 or older’ to this shop." Footer: "Nothing was sent to testnet." |

**Landing trigger.** `pages/landing.mjs`, once per browser session (`sessionStorage['withheld.inked']`). After `document.fonts.ready` plus 400 ms, the recorded receipt's shop hand plays `.writing` and its line does the 180 ms Withheld → Ink. On later visits it's drawn. That's the hero in seconds 0–3. Records anywhere else (receipt page, owner activity, shop) are always drawn: **records are drawn, live events are written.**

**Reduced motion.** The tokens go to 0 ms, so `write-on` ends drawn and the crossfades snap. The waiting state still shows, so the sequence still reads as before and after.

**Files.** `receipt-view.mjs` (`receiptView` gains `stage: 'waiting' | 'writing' | undefined`; it marks the shop hand `.writing` and the line `.arriving`), `pages/agent.mjs`, `pages/landing.mjs`, `base.css` (`.receipt[data-stage]` rules, `.arriving`).

**Verify.**
1. Staged in the fixture server (`app/judge/public/dev/fixture-server.mjs`, internal shots only): pause all animations with `document.getAnimations()` and set `currentTime` to 0, 150, 300, 450, 600 and 780 ms, giving `design/system/shots-live/taste/two-hands-{000..780}-1440.png` plus `-390`. 000 shows an empty shop rule; 300 shows a half-written hand; 780 shows the Ink line.
2. A refused frame: `two-hands-refused-1440.png`.
3. Live, after the merge: one real run on production, screen-recorded at 60 fps (`demo-video`), with the tx on CCDExplorer matching the receipt.
4. Reduced motion (`--force-prefers-reduced-motion`): one frame shows the hand drawn and no `.writing` animation running.

### Moment 2. The redacted card (what the shop asks, before you prove it)

**Trigger.** Owner app: `loadRequests()` in `pages/owner.mjs` builds the `.ask-card`. Console: `finish()` with `outcome === 'waiting'` shows `#ask` in `agent.html`. Both use one new helper, `factCard({ asks, wallet })`, in `receipt-view.mjs`. It replaces the "The shop learns / It doesn't learn" `dl` in both places.

**The object.** An identity card drawn in code, not a picture of one, and **not a wallet screen**. It's the page's own sheet, before anything is proved. In wallet mode the Concordium Wallet for Web then opens its own proof screen over it, unchanged. In demo mode the test key proves.
- `width: min(100%, 400px)`, `aspect-ratio: 1.586` (ID-1). Paper, 1 px Rule, `--radius-paper` 4 px, padding 16 px. Flat: the ask card around it is the raised thing.
- Head, 14 px Withheld: "Fictional test identity" (demo) or "Your Concordium identity" (wallet).
- Five rows (`dl`), label 14 px Withheld at 44% width: Name, Birth date, Nationality, Country of residence, ID document number. Each value is a `.bar` (Ink, 13 px tall, the shipped widths 112/72/60/84/104 px) with `aria-label="withheld"`.
- The asked row loses its bar and shows the fact: Inter 600 22/30 Ink, "21 or older". Map: `21 or older` → Birth date; `EU/EEA resident` → Country of residence. An unknown fact falls back to today's list.
- Under the card, 14 px Withheld: "The shop learns the line that isn't covered." The shipped honest line stays: "Private, not anonymous: the proof carries a credential ID."

**Motion.** None on the bars. The ask card enters with the state token (opacity plus translateY 8 px, 180 ms). Buttons keep press. "Proving…" keeps the label and has no spinner (§4).

**Copy (verbatim, all shipped except the two new lines).** "Demo wine shop asks" / "Are you 21 or older?" / card / "The shop learns the line that isn't covered." / honest line / "Prove 21 or older" or "Prove it with your wallet" / "Not now" / "Demo: a test key proves for a fictional owner." (demo mode).

**Files.** `receipt-view.mjs`, `pages/owner.mjs`, `pages/agent.mjs`, `agent.html` (`#ask`), `pages.css` / `base.css` (`.fact-card`).

**Verify.** `owner-ask-card-{390,1440}.png` and `agent-ask-card-1440.png`, demo and wallet head variants. `render.mjs` must report ≤5 sizes, nothing under 14 px and 0 px overflow at 375 and 390. A VoiceOver read of the card says "Name, withheld … Birth date, 21 or older".

### Moment 3. Stop lending (struck when the chain says so)

**Trigger.** The lend button's `onclick` → `write(api.setConsent(…, { lend: false }))` → `refreshAgent()` → `renderAgent(v)`, which rebuilds `#lend-controls`. `renderAgent` keeps `lastLent: Map<agentId:shop, boolean>`. When a value flips during this page session, the card renders with `data-change="stopped"` or `"lent"`. A first load never animates.

**Choreography.** Nothing moves on tap. The write's step stream runs as today, and the strike lands only when the registry write has finalized and been read back. Then, on the card:
- 0 ms: the fact goes Ink → Withheld, 180 ms. A 3 px Withheld line draws across it left to right (`::after`, `transform: scaleX(0→1)`, origin left, `--dur-sheet` 320 ms `--ease-out`). The end state matches today's `<s>` exactly.
- 0 ms: the card's `--shadow-float` goes to none, 180 ms. It stays in place with its border. It's no longer raised because it's no longer lent.
- "Lend ‘21 or older’ to this shop again." runs it backwards: the strike retracts right to left, the shadow returns, the fact goes back to Ink.

**The payoff (no new motion).** The owner sends the agent again. Moment 1's refused branch runs: the shop's rule stays empty, "Refused" in Refused, and the line "Owner stopped lending ‘21 or older’ to this shop."

**Copy.** All shipped: "Stop lending ‘21 or older’ to this shop." / "You stopped lending it. The shop refuses this agent’s payments until you lend it again." / "Lend ‘21 or older’ to this shop again."

**Reduced motion.** Tokens at 0: the struck end state appears.

**Files.** `pages/owner.mjs` (`renderAgent`), `pages.css` (`.lend[data-change]`, `.lend .fact .strike`).

**Verify.** `stop-lending-{000,160,320}-390.png` (paused animations as in Moment 1), then the refused console receipt `stop-lending-refused-1440.png`. Live: one real stop-lending → refused run on production, recorded.

## 4. Motion language

Rule: motion answers an action or a chain event, and it lands after the truth, never before. One signature motion (the shop's ink). Everything else is press, state or sheet. Nothing fades in on scroll, nothing types itself out, there's one curve per job, and every animation ends in its drawn state under reduced motion.

| Surface | State change | Transition |
| --- | --- | --- |
| All | Button press | Shipped: scale 0.98, 100 ms |
| All | Link hover | Shipped: underline colour, 180 ms |
| All | Busy primary button | **Remove the `::before` spinner** (`pages.css` l.20; DIRECTION §7 already says "no spinner wheel"). The label says the step; after 5 s, `stepButton`'s live "… 7 s" counter. Wallet waits aren't counted (shipped rule) |
| Owner | Persona or wallet → owner ready | Section swap, state 180 (opacity) |
| Owner | Creation step starts | New `li` enters, state 180 (opacity, translateY 4 px). **Current mark: a static Ink ring, no rotation**; the row's label carries the live seconds in 14 px Withheld tabular ("· 7 s") while it runs |
| Owner | Creation step done | Ring → filled Ink dot, 180 ms (scale 0.5→1 on the dot, never from 0); the explorer links fade in, 180 |
| Owner | Agent created → home | Shipped scroll to top; the identity hand appears drawn (opacity 180). It isn't written: written ink means a payment was co-signed |
| Owner | Shop asks (ask card appears) | Moment 2: state 180 |
| Owner | Proof approved | Card content crossfades to the status line and "Let the agent carry on", 180 |
| Owner | Stop lending / Lend again | Moment 3 |
| Owner | Limit saved, funded | Write steps as creation; values update in place, no flash |
| Owner | Revoke confirm | Sheet: phone rises from the bottom (translateY 100%→0), desktop opacity plus translateY 16 px, `--dur-sheet` `--ease-sheet`; scrim opacity 320. Never from scale(0) |
| Owner | Revoked | The identity hand's colour Signed → Withheld, 180 (`.id-hand.revoked`); "Revoked" word fades in, 180 |
| Owner | New activity row (poll) | Prepends with opacity 180. No highlight flash, no count badge |
| Console | Instruction sent | Shipped: heading echoes it in quotes; the field disables |
| Console | Next step event | New `li` enters, state 180. The previous step's colour goes Ink → Withheld, 180 (its size change lands under the new row's entry) |
| Console | Waiting for the owner | `#ask` with Moment 2, state 180 |
| Console | `signed` → `submitted` → done / refused | Moment 1 |
| Console | Error | The alert line appears, state 180. No shake |
| Shop | Choose a bottle | Bottle and name crossfade, 180 |
| Shop | Checkout → 402 bill | Bill enters, state 180 |
| Landing | First visit this session | Moment 1's once-per-session write-on |
| Receipt page | Load | None: a record is drawn |

**Loading and empty states that feel alive, without spinners or shimmer.** What moves while you wait is real: the seconds counter is true elapsed time, the step names come from the chain, and the waiting receipt shows the shop's actual empty line with "Checking before it signs." under it. There are no fake progress bars and no per-check ticking: the 9 checks come back in one `checked` event, so they appear together, as the record has them. Empty states say the next real thing:
- Owner, no agent: the shipped `#agents-empty` sentence. On desktop, the empty right column gets asset A-5 with "Create an agent and its hand appears here: a signature drawn from its own key."
- Activity before any payment: "Its payments and refusals show here, newest first."
- Console signed out: shipped.

## 5. Assets

Five generated images (prompts in `design/assets/prompts.md`, outputs in `design/assets/generated/`) and two drawn in code. The app has to look finished without any of them, and every one has a fallback that has already shipped.

| ID | What | Where, size on screen | Fallback |
| --- | --- | --- | --- |
| A-1 | Red bottle, engraved (Bordeaux shape) | Shop feature `#feature-bottle`, 480 px tall desktop, 300 px phone, `mix-blend-mode: multiply` on Counter. HTML label overlaid at the measured label box | Shipped Ink silhouette (`drawBottle`) |
| A-2 | White bottle (tall flute) | Same, for `colour: 'white'` | Same |
| A-3 | Rosé bottle | Same, for `colour: 'rosé'` | Same |
| A-4 | Sparkling bottle (cage and foil) | Same, for `colour: 'sparkling'` | Same |
| A-5 | Pen resting by a blank signature line | Owner home, desktop ≥1000 px, empty right column before the first agent, 360 px wide, multiply on Counter. Hidden on phone | No image; the sentence alone |
| A-6 | Favicon, drawn in code | Every page: SVG data URI, an Ink bar over one hairline on Paper | n/a |
| A-7 | OG card 1200×630, composed in code | `index.html` `og:image`/`twitter:image`: the landing headline at left, the real Agent 1926 receipt rendered at right on Counter; badge kit file unedited | No OG tag (today) |

Rules: A-1 to A-4 are used only where all four exist, so the catalog never mixes engravings and silhouettes. They go in `bottle.mjs` as `ART = { red: { src, label: { top, left, right, height } }, … }`, with the label box measured per image after generation. Catalog rows stay text (hairlines alias at thumbnail size). No art on receipts, sheets, the console or the docs. If the images aren't in `design/assets/generated/` by **Tue Dec 8, 2 PM PT**, they're cut and nothing changes.

## 6. What we will not do

- Generic gradients, gradient text, glow, glass, neon, dark mode panels.
- Coin, token, rocket, moon, chart-up, vault, shield, padlock, key or fingerprint art. No 3D blobs, no isometric anything.
- Emoji anywhere. Confetti, sparkles, celebratory bursts, "Success!" screens.
- Green ticks or any green. A pass is a signature and a sentence.
- Blue outside a key's ink. Not on buttons, links, focus, art or charts. If you see blue, a key signed it.
- A second signature motion: the agent's hand never writes on, the identity hand never writes on, and nothing replays on a record.
- Toasts, snackbars, banners that slide in, badge counts.
- Spinners, skeleton shimmer, pulsing dots, typing indicators, fake progress, per-check ticking the API doesn't send.
- Scroll-triggered fades, parallax, hover lifts on cards, idle loops (the landing write-on plays once per session).
- Animating the redaction bars, "revealing" anything, or any decrypt or scramble text effect.
- A mascot, robot, avatar orb or letter avatar. The agent's face is its hand.
- Redrawing, recolouring, outlining or generating the Concordium badge, or showing it on a refused, revoked or unfinished agent.
- A wallet screen we drew. The real wallet shows its own proof screen.
- Sound in the app. Haptics.
- Anything that adds a tap, a wait or a modal to the core path (create → ask → prove → co-signed receipt), or delays a result so an animation can finish. Results are readable before any move longer than 300 ms ends.
- New fonts, colours, radii, shadows or easing curves before Wednesday.

## 7. Ship order and cut line

One builder, Tue Dec 8. The critic re-grades after items 3 and 6. Each item is one commit, behind the existing tests (`npm test`, `ui-smoke`), and lands in one batched merge to `main` with the production e2e afterwards (STATE.md).

| # | Item | Hours | Running |
| --- | --- | --- | --- |
| 1 | Moment 1 in the console: waiting → writing → refused, `finish()` keeps the receipt | 2.5 | 2.5 |
| 2 | Spinners out: busy button, creation ring, seconds counter in the step row | 0.75 | 3.25 |
| 3 | Moment 2: `factCard` in owner and console | 2 | 5.25 |
| 4 | Moment 3: strike and flatten on a real flip | 1 | 6.25 |
| 5 | Moment 1 on the landing, once per session | 0.5 | 6.75 |
| 6 | Motion sweep from §4 (row entries, sheet, revoked hand, shop crossfade) and A-6 favicon | 1.5 | 8.25 |
| — | **Cut line.** Everything below is dropped, in reverse order, if item 6 isn't merged by Tue 8 PM PT | | |
| 7 | A-1 to A-4 bottles (only if all four arrive by 2 PM PT and pass the eye check) | 1 | 9.25 |
| 8 | A-7 OG card | 0.75 | 10 |
| 9 | A-5 owner empty-state art | 0.5 | 10.5 |

If the day runs short, items 4 and 5 swap behind the cut before item 3 does. The redacted card is the image people retell second.

## 8. Would a judge remember this

The moment a judge retells is the shop's signature writing itself. They type "buy a red under 20 CCD", prove "21 or older" from a card where their name and everything else is blacked out, and watch the receipt: the agent's blue signature is already there, the shop's line is empty with "Checking before it signs." under it, then a second, different hand writes across it, and under it appears "21 or older. Name withheld." The hash links to CCDExplorer. Then they stop lending, send the agent back, and the shop's line stays empty. "The shop signed in its own handwriting and still didn't know who I was" is a sentence a judge says in a room the next day. Every other choice in this plan exists to keep that one moment clean.

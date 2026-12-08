# Withheld: design direction

One system for the whole product: landing, owner app, Demo wine shop, agent console, docs. Written before any mock was drawn; the grade and the passes are at the end. The builder imports `tokens.css` as is; `mocks/system.css` is the reference implementation of the components below.

## 1. Plan

**Subject.** A countersigned receipt. An agent pays a shop; the shop's own key signs the payment too, and under the shop's signature is printed the one fact it learned. Everything it didn't learn stays withheld.

**Audience.** (1) A Concordium judge who opens the link cold on a laptop and wants to watch the thing work, not read about it. (2) The person who owns an agent, on a phone, deciding what each shop may learn. (3) A shop developer deciding whether to put the check in front of their checkout.

**Hero sentence.** "The shop needs one fact. Not your name." On the object: **"21 or older. Name withheld."** printed under the shop's signature.

**Primary job per surface.**

| Surface | Job | Hero moment (one per screen) |
| --- | --- | --- |
| Landing | Say what it is in one sentence and send the visitor to start as a demo owner | A recorded countersigned receipt (Agent 1926 at the product's Demo wine shop, tx `6725b25e…86d57d`, labelled as recorded) beside the headline |
| Agent console | The visitor's own new agent takes an instruction, plans from the real catalog, meets the 402, waits for the owner's one-time proof, pays, and comes back with a receipt | Empty: one input. Mid-run: the step it's on, large. Finished: the receipt and its 9 checks |
| Owner app | Pick a demo persona (or connect a wallet), create an agent with limits, watch it register, decide what each shop may learn, see every payment and refusal, stop lending, revoke | Home: the fact you lend per shop. Creation: the streamed testnet transactions. Proof sheet: "Demo wine shop asks: are you 21 or older?" |
| Demo wine shop | A believable storefront an agent buys from; its checkout and receipt | Checkout: "This shop needs one fact: 21 or older." Receipt: the shop's line, signed or empty |
| Docs | One page: install, add the shop, the 9 checks, the limits | The `createShop` snippet |

**What the slip becomes.** The pink Swiss form is retired. What survives is its grammar, redrawn: two signature lines side by side, the agent's and the shop's; signatures drawn from each signer's public key by `sigPath` (one hand per key); the shop's line empty when it refuses; one plain line under it. It now lives inside a white paper receipt with Inter type and hairlines.

## 2. Default check

What a generic build of this brief looks like, and what we do instead:

| The default | Here |
| --- | --- |
| Indigo-to-blue gradient hero, "Trusted AI agents with zero-knowledge identity", three feature cards (Private / Verified / Instant) | A white page, one sentence in the product's nouns, and a real receipt with a real transaction hash. No feature grid, no icons |
| Agent console as a chat: avatar orb, sparkle, streaming log lines with green ticks | Plain sentences built from the runner's events (`planned`, `checkout`, `needs-owner`, `resumed`, `signed`), each carrying the real object it touched (the owner's question, the receipt, the checks). Finished steps shrink to one quiet line; the current step is large. No ticks, no avatar |
| Robot-in-a-rounded-square agent avatar | The agent's identity is its hand: a signature drawn from its own public key |
| Owner dashboard: KPI tiles ("4 payments, 4.00 CCD spent, 100% success"), toggles per permission | A grouped list, iOS-style: the agent, what it lends to whom, its limits, then activity in plain sentences with explorer links. Stopping a lend is a sentence-verb button that sends an on-chain write, not a toggle |
| "Verified" green tick stacks | The official Concordium badge, once, next to an Active agent. Never on a refused or revoked one |
| Dark glass panels, neon, Concordium blue as the whole palette | Paper and ink. Concordium Trust Blue is the ink a key signs with, and appears nowhere else. Buttons are black |

## 3. Colour

Six named colours. Derived tints (rule, bar, hover) are listed with their parent.

| Name | Hex | Role | Contrast |
| --- | --- | --- | --- |
| Paper | `#FFFFFF` | Receipts, sheets, grouped rows, the docs page | — |
| Counter | `#F3F3F1` | The surface things sit on: app and shop backgrounds behind grouped rows | — |
| Ink | `#15171C` | All primary text; the one filled button per screen; focus ring | 17.9:1 on Paper, 16.1:1 on Counter |
| Withheld | `#666B74` | Secondary text, labels, empty signature lines, what a shop didn't learn | 5.4:1 on Paper, 4.8:1 on Counter |
| Signed | `#2667FF` (Concordium Trust Blue) | The ink of a signature drawn by a key. Nothing else: not buttons, not links, not text | Hands are thick strokes (≥3:1 needed); 4.7:1 on Paper, 4.2:1 on Counter |
| Refused | `#C4302B` | A refusal's marker; destructive actions (Revoke). Never decoration | 5.5:1 on Paper, 5.0:1 on Counter |

Tints: Rule `#E2E3E6` (hairlines), Bar = Ink (the withheld redaction bars), Ink hover `#2A2D34`, Counter pressed `#E9E9E6`.

Rules: one meaning per colour (Apple HIG Color). No coloured side stripes on rows or callouts: a refusal is marked by its word and by the shop's empty line, not by a bar. Blue appears only where a key signed: if you see blue, a key signed it. The fact line stays one colour (Ink); emphasis is size, never paint. Links are Ink, underlined 1 px at 2 px offset. Green is not in the system: a pass is a signature and a sentence, not a tick. The official badge keeps its own colours.

## 4. Type

Three families plus a hand, each with one job. All self-hosted OFL (`fonts/`, Latin files).

| Role | Face | Why |
| --- | --- | --- |
| Display and UI | **Inter 4.1, variable** with the optical-size axis: `opsz 32` (Inter Display) at 30 px and up, `opsz` auto below | The closest OFL cousin of Apple's SF: a system voice that disappears into the product. The display cut keeps big headlines tight without a second sans |
| Reading | **Source Serif 4, variable** (optical sizes) | What you read rather than press: the agent's narration, sheet explanations, docs prose, receipts' surrounding sentences. A text serif with a real small-size cut, set at 17/28. It splits reading from interface on the contrast axis (serif vs sans), the way a printed receipt's terms differ from its totals |
| Data | **Geist Mono** | Hashes, badge strings, addresses, code. Never for prose or amounts |
| The hand | **`sigPath`** strokes (`design/pitches/src/sig-path.js`) | The expressive face is not a font. Each agent and shop writes in a hand derived from its public key |

Plus Jakarta Sans is dropped: its 800 weight was the slip poster's voice, and the product now speaks in a quieter system voice.

**Scale** (px / line height / weight / tracking). Any one screen uses five sizes or fewer.

| Token | Size | Use |
| --- | --- | --- |
| `--text-hero` | 64 / 66 / 600 / -0.035em | Landing headline, desktop only |
| `--text-display` | 44 / 48 / 600 / -0.03em | One per screen: the proven fact on a receipt, the console's instruction, a page title on desktop |
| `--text-title` | 30 / 36 / 600 / -0.02em | Screen titles on the phone; the receipt's fact line inside small receipts |
| `--text-lead` | 22 / 30 / 500 / -0.01em | The agent's current sentence; sheet titles; section heads |
| `--text-body` | 17 / 26 / 400 | Everything a person reads or presses. Docs prose is 17 / 28 at a 66-character measure |
| `--text-small` | 14 / 20 / 400–500 | Labels, captions, mono data. **The floor: nothing renders below 14 px** |

Every screen measures five sizes or fewer (`render.mjs` prints them). Weights: 400 and 600 for text, 500 for buttons and row titles. Numbers use `font-variant-numeric: tabular-nums`. Sentence case everywhere; no tracked capitals.

## 5. Space and grid

- 4 px base. Steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 (`--space-1` … `--space-9`).
- Phone (390): 20 px side margins, one column, grouped rows full width with 16 px inner padding, 44 px minimum hit targets (52 px for the primary button).
- Desktop (1440): 1200 px max frame with 48 px gutters. Reading column 680 px. Two columns at most (owner app: 400 + 640; landing: text 560 + receipt 520). No three-column layouts.
- Grouping is by Counter-and-Paper, not borders: a group is a Paper block on Counter with 16 px radius. Inside it rows are split by Rule hairlines inset 16 px.

## 6. Radius, elevation, motion

- **Radius follows the object.** Receipts are paper: 4 px. Buttons and inputs: 12 px. Groups: 16 px. Sheets: 24 px top corners. Nothing is a pill.
- **Elevation.** Flat by default. One shadow, `--shadow-float`, for things that float above the page: sheets, and the receipt on the landing (a sheet of paper resting on Counter).
- **Motion.** Motion answers an action, and lands after the truth, never before. Press: scale 0.98 over 100 ms. State change: 180 ms ease-out (opacity and transform only). Sheet: 320 ms on the iOS sheet curve `cubic-bezier(.32,.72,0,1)`. Nothing fades in on scroll; nothing types itself out; no count-ups on amounts, fees or counts (a running step's true elapsed seconds is the one number that ticks); no layout shift on a state change (the earlier state reserves the final box). `prefers-reduced-motion`: the signature appears drawn, sheets fade.
- **One signature motion: the shop's signature writes on (`--dur-ink` 600 ms) the moment its key co-signs** (the `submitted` event). The pen, not a wipe: `hand-ink.mjs` rebuilds the pen's centreline from sigPath's pen-step pieces and reveals the filled hand through an SVG mask whose stroke (`pathLength 1`) dash-animates along it. Until the ink finishes, the shop column reads "Checking before it signs."; the fact line ("21 or older. Name withheld.") arrives after, 180 ms. A refusal changes the same receipt in place (`refuse()`): no ink, the shop's rule stays empty, the refusal line takes the line's place.
- **The pen's curve, `--ease-pen` `cubic-bezier(0.4, 0.2, 0.4, 1)`,** is the one easing added after round 4, used only by the shop's ink. `--ease-out` front-loads a dash reveal (about 80% in the first quarter) and reads as a stamp; this gives a hand's pace with a quick tail.
- **Records are drawn, live events are written.** A receipt page, the owner activity and the shop always show a drawn hand. The single exception is the landing hero: its recorded Agent 1926 receipt writes on once per browser session (`sessionStorage`), under a caption that names it a recorded payment, so a cold visitor sees the moment in the first 3 seconds.

## 7. Components

Each ships with default, hover, focus-visible (2 px Ink ring, 2 px offset), pressed, disabled and loading where it applies.

| Component | Anatomy | States |
| --- | --- | --- |
| **Receipt** | Paper, 4 px radius, Rule border. Header: shop name left; amount right (tabular), or the word "Refused" in Refused when the shop didn't sign. Meta: two designed lines, "Paid by Agent 1865" / "Sun Dec 6, 7:02 PM PST" (viewer's zone). Item row when the record has lines (sku name, qty). Two signature columns: hand above a 1 px Ink rule, signer name below; the agent shows its badge logomark (44 px) and short badge string when Active and paid. The shop's column carries its line under the rule, in Ink, at title size (lead on the phone): "21 or older. Name withheld." Footer: "Fee 7.34 CCD, paid by the shop.", short tx hash (never breaks), CCDExplorer then CCDScan | accepted (both hands); refused (shop rule empty and plain, the refusal line in Ink at title size, sentences of 26 characters or fewer never break, longer ones start on their own line; footer "Nothing was sent to testnet."; no badge); proof-stage refusal (the agent's rule empty too: "Never signed: the shop asks for the fact before any payment."); waiting; writing (the shop's ink writes on) |
| **Disclosure** | "The shop learns" + the fact in Ink at title size. "It doesn't learn" + Concordium identity attribute names (Name, Birth date, Nationality, Country of residence, ID document number), each followed by a Bar: a 13 px Ink redaction sized like the value it hides. Never a grey bar (that reads as a loading skeleton). One honest line: the credential ID is linkable | asking (sheet), lent (owner app row), stopped |
| **Hand** | `sigPath(publicKey, signatureHex)` filled in Signed: the payment's own signer key and signature (runner `signed` event: `agentPublicKey`, `paymentSigHex`; `submitted`: `sponsorPublicKey`, `sponsorSigHex`). Identity use (agent header, chips): `sigPath(key, key)`. Revoked agent: the same hand in Withheld | drawn, writing, absent (an empty rule), revoked |
| **Button** | 52 px (phone) / 48 px (desktop), 12 px radius. Primary: Ink fill, Paper text, one per screen. Secondary: Paper fill, Rule border, Ink text. Text button: Ink, underlined on hover. Destructive: text in Refused | default, hover (Ink hover), pressed (0.98), focus, disabled (40%), loading ("Proving…" with the label kept, no spinner wheel) |
| **Grouped list** | Paper block on Counter; rows 52 px min; title 17/500, detail 14 Withheld; trailing value or a text action | default, pressed (Counter pressed), empty (one sentence) |
| **Activity row** | Time in the viewer's zone (tabular, Withheld, 72 px column; the group head names the zone) · the API's activity `line` verbatim in Ink · a second line · trailing amount or word · CCDExplorer link when the record has a tx. Phone: line, then time and link on the last row | `payment` (18 CCD; second line "21 or older. Name withheld."), `refused` ("Refused" in Refused; "No transaction."), `agent-refused` ("Didn't pay" in Withheld; "The agent's own limit check."), `waiting`, `registry` / `funding` / `revoked` (owner or chain event, with link) |
| **Sheet** | Bottom sheet on phone (24 px top radius, grabber), centred 480 px on desktop over a 40% Ink scrim. Both cap at `max-height: calc(100dvh - 32px)` and scroll inside; on the phone the actions stay pinned at the bottom (sticky), so the title and the buttons are always on screen (checked at 1366×768 and 375×667) | asking (Prove / Not now), proving ("Proving…" in the primary's place, what's happening in one line), refused (the shop's line), revoke confirm (destructive Refused fill + "Keep Agent N") |
| **Step** (console) | One sentence in the reading face, from an event: `planned.line` verbatim ("Buying Ridge Line Red 2019 at 18 CCD." or the planner's refusal), the criteria as "Looking for: red, under 20 CCD." (`describe()` of `plan.criteria`), `checkout` as "The Demo wine shop answered 402 for 18 CCD. Before its key co-signs, it asks my owner one fact: 21 or older.", `needs-owner`/`waiting` line verbatim, `resumed.line` verbatim, `signed` as "I signed 18 CCD from my registered wallet.", `note` verbatim. The accepted summary is designed, not an event line: "Bought. The shop ran its {checked.checks.length} checks, co-signed and paid the network fee." shown when `submitted` arrives (the runner's `done.result.line` is the slip line, which the receipt prints). Current: 22 px Ink with its object. Done: 17 px Withheld | upcoming (hidden), current, done, failed |
| **Instruction field** | One label ("Tell Agent N what to buy at the Demo wine shop."), one input (placeholder "buy a red under 20 CCD", the planner's own example), one send. Full column width. No chips, no greeting | empty, typing, sent (echoed in quotes as the heading), disabled while running ("Agent N is working…") |
| **Check row** | Label from the table below (the API sends `{ id, ok, reason }` only) · verdict word from `ok` · `reason` verbatim, with a leading "not checked: " removed because the verdict says it, and every 50-character account address in it set in Geist Mono, shortened 8…5, with the full value in `title` (never broken mid-string). Collapsed under "All 9 checks passed." with "Show the checks" | passes (`ok: true`), fails (`ok: false`, word in Refused), not checked (`ok: null`, Withheld; never shown as passing) |
| **Code block** | Counter fill, 12 px radius, Geist Mono 14/22, a "Copy" text button | default, copied ("Copied") |
| **Demo label** | One plain sentence in 14 px Withheld wherever a fictional owner, a demo shop or a test key is involved. Not a pill | — |

**Check ids and labels** (wine shop: 9, in this order; the broker adds `customer`). The proof-stage refusal (the owner's one-time proof, `POST /grants`) shows `proof`, `binding`, `status`, `owner`.

| id | Label on screen | Source |
| --- | --- | --- |
| `payment` | x402 payment signed for this order | `shop.mjs` (`pay`) |
| `challenge` | One-time challenge from this shop | `cosign.mjs` |
| `proof` | Proof checked at Concordium’s verifier | `cosign.mjs` |
| `binding` | Proof made for this shop | `cosign.mjs` |
| `status` | Agent Registry: Active | `cosign.mjs` |
| `payer` | Paid from the agent’s registered wallet | `cosign.mjs` |
| `owner` | Proof from the agent’s registered owner | `cosign.mjs` |
| `consent` | Owner still lends this fact to this shop | `cosign.mjs` |
| `limit` | Within the agent’s spending limit | `cosign.mjs` (`limitCheck`) |
| `customer` | Already a customer of this broker | `cosign.mjs` (broker only) |

**Time.** Records are UTC. Show the viewer's local time with its zone label ("7:02 PM PST"; group heads say "your time (PST)"). The day limit is the UTC day, and the limits group says "Each day (UTC)". The mocks are rendered as a viewer in PST.

## 8. Copy rules (on every screen)

Product name **Withheld**. Fact first, always: "21 or older. Name withheld." Never "instant", "first", "only", "no one else", "unlinkable" (say "private"), "compliant", "KYC'd", "nothing else", "at once", "take back", "Under 21", "Too young"; no timing figures; no invented metrics or customers; no rival projects; no AI, bot or model words anywhere on screen (the agent is "Agent 1799", it says "I"). Demo shops and fictional owners are said on screen. Concordium is credited for its parts (ID proof, Agent Registry, badge), never as a partner or author.

## 9. Data in the mocks

The flow follows the product API on `origin/lead/product` (`app/judge/ARCHITECTURE.md`, `E2E-RESULTS.md`, `lib/product/{shops,planner,runner,agents,owners}.mjs`, `packages/withheld-shop`). The visitor runs **their own new agent**; **Agent 1865** (the e2e run, Sun Dec 6, 7:02–7:03 PM PST) is the example everywhere.

- **Demo owner** `3c3MhG5f…4smTCZ`, persona "Fictional test identity, 21 or older" (`owners.mjs`); deploy `58f5f691…ed2e`, faucet `68e17c1d…c9ce`. The other persona is "Fictional test identity, born 2008".
- **Creation stream** (`createAgentDemo`'s `onStep` labels): "The agent’s wallet 3vprYkcT…" `737abaa3…af34`; "Registered as Agent 1865" `e9c599f0…302b` (limit 25/60 written in the register); "Bind the wallet, pin the Agent Card, fund the wallet" → `36d66567…0f29`, `547d8bc5…3253`, `1abd0e51…7447` (100 CCD from the owner's account).
- **Agent 1865**: badge `JyP9VGL5iUmknbSqkcn7S`, wallet `3vprYkcT6Fwht7JBBSmsvD8SQjm8h37sx3paEtXowLuMhr625V`, card `https://withheld-omega.vercel.app/cards/1865.json` (served once that branch deploys), limit 25 CCD a payment / 60 CCD a day.
- **Catalog** (`SHOP_CONFIGS.wine`, 8 bottles, 3 reds, 9–45 CCD). Shown: Ridge Line Red 2019 (18), Hillside Red 2021 (12), Old Vine Reserve 2016 (32). **Planner rule:** the priciest item the instruction allows, the cheapest when it says "cheapest". "buy a red under 20 CCD" → Ridge Line Red 2019 at 18 CCD; "buy the Old Vine Reserve" → 32 CCD, over the limit.
- **The receipt**: `rcpt-20261207030255734-84d358` (the dev store), tx `5dc4c82516e4135840d110345607f287cefb79af6427f7be5cfd6ab41510fdc3`, 18 CCD, sender fee 0, shop fee 7.336368 CCD, block 03:02:51 UTC; its 9 check reasons verbatim.
- **Refusals, verbatim:** consent ("Owner stopped lending ‘21 or older’ to this shop."), the agent's own limit ("That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay."), the shop's limit (`ref-20261207030321581-826227`: "Over Agent 1865’s limit of 25 CCD a payment. The shop didn’t sign.", limit reason "32 CCD over 25 CCD a payment"), revoke (`82c72eda…243c`, then "Owner revoked this agent."), and Agent 1866 (born-2008 owner) refused at the proof stage, 03:04:00 UTC: "Can’t prove 21 or older. The shop didn’t sign." with checks `proof` false, `binding`/`owner` not checked, `status` true.
- **Activity feed**: `GET /api/v1/agents/1865/activity` as listed in E2E-RESULTS.md, verbatim lines, times converted to PST.
- **The landing's receipt** is Agent 1926's purchase at the product's Demo wine shop (sponsor `2yHPLU4B…`), captioned "A recorded payment" (tx `6725b25e…86d57d`, 18 CCD, Mon Dec 7, 12:46 AM PST), with both hands from that payment's own keys and signatures (read from the transaction over gRPC). It replaced Agent 1799's payment through the /judge page's shop (`39f0a0a4…1ff5`), whose different sponsor key drew a second hand for the same "Demo wine shop".

**Hands.** The landing's receipt: both hands from that payment's keys and signatures. Agent 1865's receipt: the shop's hand is real (the wine shop's key `19765d9f…4446` and that payment's co-signature `sponsorSigHex`, from the store). The store doesn't keep the agent's public key or payment signature, and the node's gRPC is unreachable from this machine, so **Agent 1865's and 1866's hands are drawn from their wallet addresses' 32 bytes as a stand-in**, never from another payment's signature. The product draws them from the runner's `signed` event.

**Drawn states, not recorded runs** (said on screen): the verifier-down error (`agent-error`, "Mock state"), the creation stream frozen mid-way, the proving sheet.

## 10. Mocks and shots

Mocks (`mocks/`; shared pieces `system.css`, `receipt.js` (presets from real records), `checks.js` (id → label, verbatim reasons), `feed.js` (1865's activity), `hands.js` + `data.js`, `bottle.js`):

| Surface | Mock | State |
| --- | --- | --- |
| Landing | `landing` | one screen; CTA "Start as a demo owner"; the recorded 1799 receipt |
| Owner app | `owner-connect` | persona choice (21 or older / born 2008) or wallet |
| | `owner-empty` | demo owner ready, no agents |
| | `owner-create` | limits, starting CCD from your account |
| | `owner-creating` | the streamed transactions, two done, one in progress |
| | `owner-home` | Agent 1865: the lend (hero), judge links (badge, Agent Card, registration), activity, limits |
| | `owner-proof`, `owner-proving` | the shop's question; Proving… |
| | `owner-revoke`, `owner-revoked` | permanent confirm; the home after revoke |
| Agent console | `agent-empty` | one label, one input, one send |
| | `agent-running` | waiting for the owner |
| | `agent-done` | the real receipt and its 9 checks |
| | `agent-limit` | the agent's own limit refusal, then the shop's |
| | `agent-error` | a check can't run (drawn state) |
| Demo wine shop | `shop-product`, `shop-checkout`, `shop-receipt-accepted`, `shop-receipt-refused` | real catalog; 1865's receipt; 1866's proof-stage refusal with its checks |
| Docs | `docs` | install, add the shop, routes incl. `GET /` and `/catalog`, the 9 checks, limits |

Shots: `node design/system/render.mjs` (`FULL=1` adds `-full`) prints the smallest text, horizontal overflow and the distinct sizes per shot. Copy scan: `python3 design/system/scan-copy.py` (HTML text and script strings). Last run (round 3): 21 mocks × 2 widths; smallest text 14 px; 0 px overflow; ≤5 sizes per shot; 0 banned-word hits.

## 11. Passes

### Round 1

impeccable: no PRODUCT.md (`init` needs Yuvraj; context is in CLAUDE.md, scope-v3 and this file). Detector: no findings. Manual fixes: side stripes removed, Ink redaction bars instead of grey, sentence-safe wraps, phone reading order, non-breaking "co-sign". deslop: cut a cute tasting note and every "only"; dropped "Address" (not a Concordium attribute).

### Round 2 (after the independent review: FAIL 20/27, NOs C1, T1, T2, T4, L2, N2, N3)

| Finding | Fix |
| --- | --- |
| C1: invented package, API, check count; an item on a real tx | Docs rewritten to `withheld-shop`'s real exports, routes, policies, check ids and metadata keys; install says "isn't on npm; in this repository, `packages/withheld-shop`". 9 checks everywhere. Real receipts show no item; the console's receipt with an item is labelled a mock and links nothing. "Ten lines" dropped |
| Copy: the agent "lends"; "only", "first", "under 10 minutes", "Testnet only", "Try it" | "What you lend through Agent 1799"; "short-lived"; "Concordium testnet."; "Send Agent 1799 shopping"; every "only" and "first" gone (incl. "owner-only" → "the owner alone can write"). Approved "Stop lending ‘21 or older’ to this shop." kept as a real secondary button |
| L2/S2: owner home led with a wallet button | Demo mode shows "Use Concordium Wallet" as a text link. The hero is what you lend, per shop: shop, the fact at 44 px, how the proof is kept, the redaction bars, the stop-lending button |
| Missing states | Drawn: revoke confirm (permanent), create agent (limits), no agents yet, wallet connect, check can't run |
| T1/T2/T4: sizes and one face | Reading face added: Source Serif 4 for narration, explanations and docs prose. Inline code fixed at 14 px (it rendered 12.25 and 14.875). Wordmark moved onto the 22 px step. ≤5 sizes measured on every shot |
| Landing footer collision at 390; meta and hash wrapping on phone receipts; dock covering text; docs code clipping at 390 | Footer padding fixed; receipt meta is two designed lines and the hash never breaks; the dock sits in the flow; code wraps (`pre-wrap`) and the snippet's lines fit 390 |
| Refusal shown two ways | One treatment: the word "Refused" in Refused at the object's trailing edge (receipt header, activity row); the shop's line stays empty |
| Basket placeholder label | The basket bottle is gone from the console |
| Badge under size | Square logomark at 44 px (half its 88), rectangle at 66 px tall (¾ of 88); the kit documents no minimum, so these floors are ours. No badge on any refused receipt |
| Tap targets | Activity links, receipt links, Edit, topbar links and Copy are ≥44 px on the phone |
| Duplicate link row; checkout voice | The landing's second link row is cut (the topbar nav carries it; on the phone it wraps to a second line). The shop speaks as "This shop" everywhere |

impeccable (round 2): detector `[]`. Manual pass against the absolute bans: no side stripes, no gradient text, no glass, no card grid, no eyebrows; one numbered list (the empty state's three real steps). deslop (round 2): scripted scan of all on-screen copy for only, first, instant, no one else, unlinkable, compliant, KYC, nothing else, under 21, too young, AI, bot, model, "Try it", "10 minutes", "Ten lines": none left. Agent narration reads as one capable voice, first person, no filler.

### Round 3 (critic r1 on `c41f12e`: FAIL on C1, 24/27 otherwise; `critique/verdicts/2026-12-06-design-system-r1.md`)

| # | Finding | Fix |
| --- | --- | --- |
| 1 | The flow ran Agent 1799, which the API refuses | Everything runs the visitor's own new agent, Agent 1865 as the example. The landing CTA is "Start as a demo owner" → persona → create → creating → home → console. 1799 stays only on the landing's recorded receipt |
| 2 | Invented catalog and planner | Real `SHOP_CONFIGS.wine` items and prices; narration from the runner's events and the planner's own lines; "buy a red under 20 CCD" → Ridge Line Red 2019 |
| 3 | Mock receipt with borrowed signatures | The real 1865 receipt (`5dc4c825…fdc3`); the shop's hand from that payment's co-signature; the agent's hand a documented stand-in (§9) |
| 4 | "From the demo treasury"; wrong step list | "From your testnet account"; "This sends five testnet transactions: deploy its wallet, register it with your limit, bind the wallet, pin its Agent Card, fund it." |
| 5 | Unlabelled limits on 1799 | 1865's 25/60 is on chain |
| 6 | "at once" | "Most it may pay in one payment"; "at once" and "take back" added to `scan-copy.py` |
| 7 | Missing states | Drawn: creation stream, empty console, persona choice, both limit refusals, revoked home, Proving… |
| 8 | "Docsfor shops" | `&nbsp;` inside the span |
| 9 | Stale DIRECTION lines | §1, §2, §7 rewritten to the mocks; id → label table; ten-lines claim gone |
| 10 | Phone defects | Console field full column width, short placeholders; landing footer spacing (selector specificity was dropping its margin); shop's fictional note on its own line |
| 11 | Docs gaps | `GET /`, `GET /catalog`; status "The registry shows the agent Active. Any other status is refused."; "No limit set means the shop refuses." |
| 12 | Paraphrased reasons | Reasons verbatim from the records; "not checked: " mapped to the verdict word (§7) |
| 13 | CET | Viewer's local time with zone; limits say UTC day |
| 14 | No judge depth on owner home | Badge string in mono, Agent Card, registration on CCDExplorer, its wallet |
| 15 | Fee said twice | Once, inside the receipt footer, with the amount |
| 16 | Stock tagline | Owner-connect leads with "Be the owner." and what an owner does |

impeccable (round 3): detector `[]`; manual pass against the bans: the creation stream uses plain ink dots and a ring for the running step (spinning then; static since `1df54e3`, see Round 5), no tick marks; no side stripes; one numbered list (the empty state's three real steps). deslop (round 3): `scan-copy.py` over all HTML text and script strings: 0 hits; narration lines that the code writes are left exactly as written.

### Round 4 (critic r2 on `07fbc0f`: PASS 26/27, N2 NO)

Sheets cap at the viewport and scroll, actions sticky on the phone, the sheet paragraph cut to two sentences and the Proving note to one (measured: sheet top ≥ 16 px and the primary button on screen at 1366×768, 375×667, 390×844, 1440×900; shots `shots/owner-proof-*x*.png`, `owner-proving-*x*.png`, `owner-revoke-*x*.png`). Refused receipt page: "…so the agent never paid." "Try anyway" with the explanation in the helper line. Mono strings in the creation stream never break. Check reasons set account addresses in mono, shortened, full value in `title`. The accepted summary is documented in §7. The revoked home has no Edit and one create action. The check table's columns are fixed width. Still open for product r2 (critic finding 9): re-sync the example data to the new-identity run when it merges.

### Round 5: taste work (Tue Dec 8, 2026; critic r2 `critique/verdicts/2026-12-08-taste-r2.md`, N3 NO on B and C)

Scope: every frame in `shots-live/two-hands/` and `shots-live/taste/` (waiting, t000–t800, refused-000/180/settled, landing, owner-ask-card-* incl. wallet and 375×667, agent-ask-card-*, stop-lending-*, lend-again-*, busy-*), and `git diff origin/main -- app/judge/public` as of `8e166b5`. Spinners are gone since `1df54e3`: the running step is a static ring with true elapsed seconds. No app code was edited in this pass.

impeccable (audit + critique): detector over `index.html`, `owner.html`, `agent.html`, `dev/two-hands.html`: `[]`. CSS diff against the bans: no side stripes, gradient text, glass, glow, bounce or eyebrows; the new keyframes animate opacity, transform, colour, box-shadow and stroke-dashoffset only; `--ease-pen` is a token; forced-colours fallback for the strike is in. Contrast: Withheld `#666B74` is 5.3:1 on Paper and 4.8:1 on Counter, so the 14 px "Checking before it signs." and the card labels pass AA. Visual read: one moment per frame; the receipt waits without claiming anything; the ID-1 card makes "21 or older" the only thing on it that isn't black. No PRODUCT.md (the skill's init wasn't run; this doc and `design/taste-plan.md` are the context).

deslop (copy, then code): `scan-copy.py` 0 hits. Every new string read by hand: no puffery, no "instant", no AI nouns, curly quotes and U+2026 throughout. Code: the only `console.log` lines are the dev harnesses' JSON output.

| # | Pass | Finding | Outcome |
| --- | --- | --- | --- |
| 1 | impeccable | Refusal shows the paid placeholder footer ("The shop paid the network fee. 00000000…") fading out, and the receipt loses 24 + 42 px at 390 (`refused-000-*.png`) | For the builder: critic r2 B1, exactly as written there (fill the footer while hidden, reveal with `arrive`, hold the footer and sub-line boxes, re-shoot, assert equal heights and no "paid") (Fixed in `dd1675f`; the 390 wrap growth absorbed in `a0270bc`) |
| 2 | impeccable | Two counters for one wait: busy button "Registering the agent… 7 s" and the row under it "· 7 s" (`busy-after-*.png`) | For the builder: critic r2 B-2. On ≥ 1000 px drop the seconds from the button (`ui.mjs` `stepButton`, l.126: append ` ${s} s` only when `phone()`); keep them on the phone, where the button is what the thumb sees (Fixed in `dd5c3c3`) |
| 3 | impeccable | The owner ask card's time has no zone: "Asked Dec 8, 2026, 2:40 AM." (`owner-ask-card-*.png`), against §7 "Time" (viewer's local time with its zone label). Older than the taste work, but it's now on the Moment 2 frame | For the builder: `ui.mjs:232` `time()` options → `{ month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }` (`dateStyle` can't be combined with `timeZoneName`; it throws) (Fixed in `dd5c3c3`) |
| 4 | impeccable | The lend card and the ask card list the withheld attributes differently: the lend card has four (no "ID document number"), its own bar widths, and its own copy of the list (`owner.mjs:276` `WITHHELD` vs `fact-card.mjs` `ATTRIBUTES`) | For the builder: build `WITHHELD` from `ATTRIBUTES`' names (import from `fact-card.mjs`), so both list the same five; keep the lend card's shorter bars (scale each width by 0.65) (Fixed in `dd5c3c3`) |
| 5 | impeccable | Lend card strike plays twice after a write (second `refreshAgent`) | For the builder: critic r2 C1 (a) and (b). (a) appears in progress in the working tree (`owner.mjs:340` compares before `replaceChildren`) (Fixed in `dd1675f`) |
| 6 | impeccable | The waiting receipt shows the dashed rule over an empty reserved footer (`waiting-1440.png`) | Rejected: the dashed line is the receipt's perforation, there in every state; hiding it would change the paper between states, which is a shift of its own |
| 7 | impeccable | Landing frames show "Not found." in the page footer | Rejected: the stub server's 404 to `api.status()`; production reads "This deploy is live." These frames stay internal (critic r2) |
| 8 | deslop | While waiting, the console heading says "The shop is running its checks." and the receipt says "Checking before it signs." | Rejected: the heading is the run's status (and the live region); the receipt line holds the place of the shop's statement. Different jobs, both short |
| 9 | deslop | Three-way ternaries in `receipt-view.mjs` (meta line) and `owner.mjs` (`.fact` strike) | Rejected: three named states, and the files already write state branches this way; an if/else ladder inside `h()` calls reads worse |
| 10 | doc | Plan ban on "ticking numbers" vs the shipped seconds counter; plan put head and footer at +600, the build at `submitted` + 0; Moment 3 Verify named an unshot frame; round 3 log said "spinner ring" | Fixed in this commit (taste-plan §3 row and Verify, §6; DIRECTION §6, round 3 log, §12 M1 row) |

## 12. Self-grade (round 3, anti-slop §6, on the 1440 and 390 shots)

27/27 by my count, no hard fail. C1: every value on screen is from a record named in §9, or a drawn state said on screen; the one stand-in is the agent hands for 1865/1866 (documented above, no borrowed signature). N2: creation, empty, persona, limit, revoked and proving states drawn; phone targets ≥44 px. N3: impeccable and deslop rerun and logged. I graded myself 27/27 last round and the critic found a hard fail, so read this as a claim for the gate to test.

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | Landing: headline, a recorded receipt, "Start as a demo owner" |
| S2 ◆ | YES | 64 px landing; 44 px lend fact, console instruction, "Paid." |
| S3 ◆ | YES | Each screen is one moment: a lend, a creation stream, an ask, a receipt |
| C1 ◆ | YES | §9: real records throughout; drawn states labelled; hand stand-in documented |
| C2 ◆ | YES | No KPIs or meters; limits are two rows |
| C3 | YES | Agent 1865 / 1866, real catalog names, fictional personas said on screen |
| C4 | YES | Precision is evidence: hashes, the 7.34 CCD fee, verbatim check reasons |
| T1 | YES | Measured ≤5 sizes per shot |
| T2 | YES | Inter (display, UI), Source Serif 4 (reading), Geist Mono (data), hands |
| T3 | YES | 14 px floor measured; no tracked capitals |
| T4 | YES | Reading face at 17/28, ~66ch in docs |
| K1 | YES | Six named colours; blue only as signature ink |
| K2 | YES | One Ink primary per screen; Refused for refusals, Revoked, Revoke |
| K3 | YES | Flat; one float shadow |
| L1 ◆ | YES | Two columns at most |
| L2 | YES | One filled action per screen (owner home: "Tell Agent 1865 what to buy"; the lend's stop button is secondary) |
| L3 | YES | No pills, chips, live dots, toggles, tick stacks |
| L4 | YES | Radius by object |
| M1 / M2 / M3 | YES / N/A / YES | Specified in tokens; the shop's hand writes on; spinner off under reduced motion (spinners removed entirely in `1df54e3`) |
| W1 | YES | Product nouns: lend, fact, co-sign, receipt, limit |
| W2 | YES | Plain verbs; no emoji |
| W3 | YES | First-person agent from the runner's own lines; one aside on the shop's receipt |
| A1–A3 | YES | Empty console is one label, input, send; answers land as the receipt; refusals in the product's voice |
| N1 | YES | iOS grouped lists and sheets; shop looks like a shop |
| N2 | YES | All listed states drawn; ≥44 px phone targets |
| N3 | YES | Round 3 passes logged above |

**Weakest, honestly.**
1. The agent's hand on a live receipt now comes from the `signed` event's own key and payment signature. Stored receipts keep both signatures (agent and shop) under their tx hash, and return them only when the keys match the signers the chain reads back. Older records, paid before this deploy kept signatures, fall back to key-derived hands: the right hand for the key, but the slant and pressure aren't that payment's.
2. The serif at 17 px reads slightly small beside Inter at 17 px.
3. The surfaces between receipts (connect, create, empty) still lean on the neutral app look; the owned pieces (hands, receipts, redaction bars) carry the identity.
4. The bottle is a plain silhouette.

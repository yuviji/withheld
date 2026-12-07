# Withheld: design direction

One system for the whole product: landing, owner app, Demo wine shop, agent console, docs. Written before any mock was drawn; the grade and the passes are at the end. The builder imports `tokens.css` as is; `mocks/system.css` is the reference implementation of the components below.

## 1. Plan

**Subject.** A countersigned receipt. An agent pays a shop; the shop's own key signs the payment too, and under the shop's signature is printed the one fact it learned. Everything it didn't learn stays withheld.

**Audience.** (1) A Concordium judge who opens the link cold on a laptop and wants to watch the thing work, not read about it. (2) The person who owns an agent, on a phone, deciding what each shop may learn. (3) A shop developer deciding whether to put the check in front of their checkout.

**Hero sentence.** "The shop learns one fact. Not your name." On the object: **"21 or older. Name withheld."** printed under the shop's signature.

**Primary job per surface.**

| Surface | Job | Hero moment (one per screen) |
| --- | --- | --- |
| Landing | Say what it is in one sentence and send the judge to the agent console | The real countersigned receipt (tx `39f0a0a4…1ff5`) beside the headline |
| Agent console | Watch Agent 1799 shop, ask, wait for the owner's proof, pay, and come back with a receipt | Mid-run: the step it's on, large. Finished: the receipt |
| Owner app | Decide what each shop may learn; see every payment and refusal; stop lending; revoke | Home: Agent 1799's hand (its key-drawn signature) and status. Proof sheet: "Demo wine shop asks: are you 21 or older?" |
| Demo wine shop | A believable storefront an agent buys from; its checkout and receipt | Checkout: "This shop needs one fact: 21 or older." Receipt: the shop's line, signed or empty |
| Docs | One page: install, ten lines of middleware, the checks, the limits | The middleware snippet |

**What the slip becomes.** The pink Swiss form is retired. What survives is its grammar, redrawn: two signature lines side by side, the agent's and the shop's; signatures drawn from each signer's public key by `sigPath` (one hand per key); the shop's line empty when it refuses; one plain line under it. It now lives inside a white paper receipt with Inter type and hairlines.

## 2. Default check

What a generic build of this brief looks like, and what we do instead:

| The default | Here |
| --- | --- |
| Indigo-to-blue gradient hero, "Trusted AI agents with zero-knowledge identity", three feature cards (Private / Verified / Instant) | A white page, one sentence in the product's nouns, and a real receipt with a real transaction hash. No feature grid, no icons |
| Agent console as a chat: avatar orb, sparkle, streaming log lines with green ticks | First-person sentences from Agent 1799, each carrying the real object it touched (the bottles, the shop's 402, the owner's proof, the receipt). Finished steps shrink to one quiet line; the current step is large. No ticks, no dots, no timeline rail |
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
- **Motion.** Motion answers an action. Press: scale 0.98 over 100 ms. State change: 180 ms ease-out (opacity and transform only). Sheet: 320 ms on the iOS sheet curve `cubic-bezier(.32,.72,0,1)`. **One signature motion: the shop's signature writes on (600 ms) the moment its key co-signs.** Nothing fades in on scroll; nothing types itself out. `prefers-reduced-motion`: the signature appears drawn, sheets fade.

## 7. Components

Each ships with default, hover, focus-visible (2 px Ink ring, 2 px offset), pressed, disabled and loading where it applies.

| Component | Anatomy | States |
| --- | --- | --- |
| **Receipt** | Paper, 4 px radius, Rule border. Header: shop name left, amount right (tabular). Meta line: "Paid by Agent 1799 · Mon Dec 7, 00:20 CET". Two signature columns: hand above a 1 px Ink rule, signer name below; the shop's column carries its line ("21 or older. Name withheld.") under the rule, in Ink, at title or display size. Footer: fee sentence, shortened tx hash in mono, CCDExplorer then CCDScan | accepted (both hands, badge by the agent), refused (no shop hand; the shop's empty rule is drawn 2 px dashed in Refused; the refusal in Ink at lead size, two sentences that never break mid-sentence; "Nothing was sent to testnet."), waiting (agent hand, shop rule empty, "Waiting for the shop."), writing (shop ink writes on) |
| **Disclosure** | "The shop learns" + the fact in Ink at title size. "It doesn't learn" + Concordium identity attribute names (Name, Birth date, Nationality, Country of residence, ID document number), each followed by a Bar: a 13 px Ink redaction sized like the value it hides. Never a grey bar (that reads as a loading skeleton). One honest line: the credential ID is linkable | asking (sheet), lent (owner app row), stopped |
| **Hand** | `sigPath(publicKey, signatureHex)` filled in Signed. Identity use (agent header): `sigPath(key, key)` so the mark never changes | drawn, writing, absent (an empty rule) |
| **Button** | 52 px (phone) / 48 px (desktop), 12 px radius. Primary: Ink fill, Paper text, one per screen. Secondary: Paper fill, Rule border, Ink text. Text button: Ink, underlined on hover. Destructive: text in Refused | default, hover (Ink hover), pressed (0.98), focus, disabled (40%), loading ("Proving…" with the label kept, no spinner wheel) |
| **Grouped list** | Paper block on Counter; rows 52 px min; title 17/500, detail 14 Withheld; trailing value or a text action | default, pressed (Counter pressed), empty (one sentence) |
| **Activity row** | Time (tabular, Withheld) · sentence in Ink ("Paid Demo wine shop 1.00 CCD") · the receipt line under it in 14 px · trailing "CCDExplorer" link | paid, refused (the trailing amount reads "Refused" in Refused; the reason is the second line, in Ink), owner action (consent writes, revoke; each with its CCDExplorer link) |
| **Sheet** | Bottom sheet on phone (24 px top radius, grabber), centred 480 px on desktop over a 40% Ink scrim | asking, proving, done, can't prove |
| **Step** (console) | First-person sentence + attached object. Current: `--text-lead` Ink, object open. Done: one line, 17 px Withheld, object closed (expandable) | upcoming (hidden), current, done, failed |
| **Instruction field** | One label, one input, one send button. No suggestion chips, no greeting | empty, typing, sent (echoed as the console's heading), disabled while running |
| **Check row** | Label (as the API sends it) · "passes" / "fails" / "not checked" in words · reason. Collapsed under "The shop ran 8 checks. All passed." | passes, fails (Refused word), not checked (Withheld word, never shown as passing) |
| **Code block** | Counter fill, 12 px radius, Geist Mono 14/22, a "Copy" text button | default, copied ("Copied") |
| **Demo label** | One plain sentence in 14 px Withheld wherever a fictional owner, a demo shop or a test key is involved. Not a pill | — |

## 8. Copy rules (on every screen)

Product name **Withheld**. Fact first, always: "21 or older. Name withheld." Never "instant", "first", "only", "no one else", "unlinkable" (say "private"), "compliant", "KYC'd", "nothing else", "Under 21", "Too young"; no timing figures; no invented metrics or customers; no rival projects; no AI, bot or model words anywhere on screen (the agent is "Agent 1799", it says "I"). Demo shops and fictional owners are said on screen. Concordium is credited for its parts (ID proof, Agent Registry, badge), never as a partner or author.

## 9. Data in the mocks

Real, from `app/judge/recorded-runs.json` and `app/spike/registry-record.json`:
- Agent 1799, badge `JyP9U26JEmrW2MmEkefbm`, Active; its key `20e828d2…148c` and the payment signature draw its hand. Wallet `4RdnPhrZ…jwdoBg`.
- The accepted payment on the landing and the shop's receipt page: 1.00 CCD to the Demo wine shop, tx `39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5`, block at 00:20:35 CET on Mon Dec 7 (23:20:35 UTC Dec 6); sponsor = the shop `2zJA3Lpa…GWJyw`, which paid the 7.41 CCD fee; Agent 1799 paid no fee. Shown with **no item**: that payment carried none.
- Agent 1849 (second fictional owner), badge `JyP9UxpNp4nuWbeM6VbBa`, refused at Concordium's verifier: "Can't prove 21 or older. The shop didn't sign." Nothing sent. Shown with no item.
- The owner's activity on Dec 7 (CET): paid 00:20, stopped lending 00:22 (`b5aa7236…f082`), refused 00:22, lent again 00:23 (`98c2e692…0228`), paid 00:29 (`b2a7af2b…286b`), 00:30 (`8d44730a…11fd`), 00:42 (`b4e7bb96…bccd`).
- The owner's other agents: Agent 1735 (Active) and nine revoked test agents (#1736–#1739, #1741, #1743, #1746–#1748).

From the builder's code on `origin/lead/product` (`cb5a73a`, `674cdf5`; `packages/withheld-shop`, `app/judge/ARCHITECTURE.md`), matched name for name:
- Package `withheld-shop`, private, not on npm, Node ≥ 22; `createShop({ key, catalog, sponsor })` and `shopHandler(shop)`; routes `/shops/<key>/checkout | grants | pay | receipts/:id`; policies `wine`, `rail`, `broker`.
- The owner proves once per agent per shop (a grant), kept up to 30 days (`GRANT_TTL_MS`) and re-checked on every payment.
- **Nine checks at the wine shop**, in this order: `payment`, `challenge`, `proof`, `binding`, `status`, `payer`, `owner`, `consent`, `limit` (the broker adds `customer`). Every mock says 9.
- Registry metadata the owner alone can write: `withheld.limit` (per payment, per UTC day) and `withheld.consent.<shop>`.
- Refusal and can't-run lines are the code's own `says` strings ("The shop couldn't check the proof.").

**Mock values, said so on screen where they touch a payment:** the wine list and prices; the agent-console receipt (item "Garnacha 2023", meta "Mock receipt", footer "Mock: the real receipt links the payment's testnet transaction here."); the verifier-down state ("Mock state"); the limit values 25.00 / 60.00 CCD (ARCHITECTURE's example); the create form's 100.00 test CCD.

## 10. Mocks and shots

Mocks (`mocks/`, open from this folder; they load `../tokens.css`, `../fonts/`, `../brand/` and `design/pitches/src/sig-path.js`):

| Surface | Mock | State |
| --- | --- | --- |
| Landing | `landing` | one screen; the real receipt |
| Owner app | `owner-connect` | wallet or Demo owner |
| | `owner-empty` | no agents yet |
| | `owner-create` | create an agent, limit fields |
| | `owner-home` | lends per shop (hero), activity, limits, other agents |
| | `owner-proof` | a shop asks: are you 21 or older? |
| | `owner-revoke` | permanent revoke, confirm |
| Agent console | `agent-running` | waiting for the owner's proof |
| | `agent-done` | bought, mock receipt |
| | `agent-error` | a check can't run (verifier down), the 9 checks drawn |
| Demo wine shop | `shop-product`, `shop-checkout`, `shop-receipt-accepted`, `shop-receipt-refused` | the shop's own voice ("This shop…") throughout |
| Docs | `docs` | install, add the shop, the 9 checks, limits |

Shots: `node design/system/render.mjs` writes `shots/<mock>-1440.png` and `-390.png` (`FULL=1` adds `-full`), and prints the smallest text, horizontal overflow and the distinct font sizes per shot. Last run (round 2): 15 mocks × 2 widths; smallest text 14 px everywhere; 0 px overflow; at most 5 sizes on any shot; fonts loaded from `fonts/`.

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

## 12. Self-grade (round 2, anti-slop §6, on the 1440 and 390 shots)

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | Landing: headline, the real receipt, "Send Agent 1799 shopping" |
| S2 ◆ | YES | Landing 64 vs 17; owner home's lend fact 44 vs 17; console instruction 44; sheets dominate by scrim (title 30) |
| S3 ◆ | YES | Each screen is one moment: a lend, an ask, a step, a receipt |
| C1 ◆ | YES | Real data from the recorded runs; package, routes, checks and keys from `withheld-shop`; mock values labelled on screen where they touch a payment (§9) |
| C2 ◆ | YES | No KPIs, meters or quota bars |
| C3 | YES | Agent 1799 / 1849 / 1735, key-drawn hands, Demo wine shop, fictional owners said on screen |
| C4 | YES | Precision is evidence: tx hashes, the 7.41 CCD fee, CET times, check reasons |
| T1 | YES | Measured: ≤5 sizes per shot |
| T2 | YES | Inter (display cut + UI), Source Serif 4 (reading), Geist Mono (data), hands (expressive) |
| T3 | YES | No tracked capitals; 14 px floor measured |
| T4 | YES | Docs prose in the reading face at 17/28 (1.65), 66ch |
| K1 | YES | Six named colours; Concordium blue appears only as signature ink |
| K2 | YES | One black primary per screen; Refused for refusals and Revoke |
| K3 | YES | Flat; one float shadow for paper and sheets |
| L1 ◆ | YES | Two columns at most |
| L2 | YES | Owner home: the lend is the hero, wallet is a text link; one filled button per screen |
| L3 | YES | No pills, chips, live dots or toggles |
| L4 | YES | Radius by object |
| M1 | YES | Specified, with a reduced-motion path in tokens |
| M2 | YES (N/A) | Not a teaser |
| M3 | YES | One signature motion: the shop's hand writes on |
| W1 | YES | Product nouns: lend, fact, co-sign, receipt |
| W2 | YES | Plain verbs on buttons; no emoji |
| W3 | YES | First-person agent; one aside ("Nothing ships: this is a demo shop.") |
| N1 | YES | iOS grouped lists and sheets in the owner app; the shop looks like a shop |
| N2 | YES | ≥44 px targets on phone; empty, error, confirm and connect states drawn |
| N3 | YES | impeccable and deslop run twice, logged above |

**27/27 by my own count, no hard fail.** The round-1 self-grade (26/27) missed what the independent review found, so weigh this one the same way; the critic gates next.

**Weakest, honestly.**
1. The console's browsing step is still a sentence. The builder's planner is rule-based, so there is no rich browsing to show, and the console relies on the ask card and the receipt to feel like a product.
2. The serif runs at 17 px, the same step as the UI; Source Serif's smaller x-height makes it read a little small next to Inter.
3. Agent 1799 predates `withheld.limit`; the 25 / 60 limits on its page are mock values until it gets one written.
4. The bottle is still a plain silhouette.

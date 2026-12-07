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

Two families plus a hand. All self-hosted OFL (`fonts/`, Latin subsets).

| Role | Face | Why |
| --- | --- | --- |
| Display and UI | **Inter 4.1, variable** with the optical-size axis: `opsz 32` (Inter Display) at 30 px and up, `opsz` auto below | The closest OFL cousin of Apple's SF: a system voice that disappears into the product. The display cut keeps big headlines tight without a second sans |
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

Weights: 400 and 600 for text, 500 for buttons and row titles. Numbers use `font-variant-numeric: tabular-nums`. Sentence case everywhere; no tracked capitals.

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
- Agent 1799, badge `JyP9U26JEmrW2MmEkefbm`, Active; its key `20e828d2…148c` and the payment signature draw its hand. Owner account `462jsV8i…Q4AZ`, wallet `4RdnPhrZ…jwdoBg`.
- The accepted payment: 1.00 CCD to the Demo wine shop, tx `39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5`, in a block at 00:20:35 CET on Mon Dec 7 (23:20:35 UTC Dec 6); sponsor = the shop `2zJA3Lpa…GWJyw`, which paid the 7.41 CCD network fee; Agent 1799 paid no fee. The shop's hand is drawn from its key `19765d9f…4446` and its co-signature.
- Agent 1849 (second fictional owner), badge `JyP9UxpNp4nuWbeM6VbBa`, refused at Concordium's verifier: "Can't prove 21 or older. The shop didn't sign." Nothing sent.
- The owner's activity on Dec 7 (CET): paid 00:20, stopped lending 00:22 (`b5aa7236…f082`), refused 00:22, lent again 00:23 (`98c2e692…0228`), paid 00:29 (`b2a7af2b…286b`), 00:30 (`8d44730a…11fd`), 00:42 (`b4e7bb96…bccd`).
- The owner's other agents: Agent 1735 (Active, badge `JyP9XeEWhYjc92bBNKjMS`) and nine revoked test agents (#1736–#1739, #1741, #1743, #1746–#1748).

**Not real yet, and labelled so in this file (the builder replaces them):** the wine list (fictional bottles and prices; the bought bottle is priced 1.00 CCD to match the real transaction, which itself carried no item), the spending limits (2.00 CCD a payment, 20.00 CCD a day: the owner's own setting, a check the co-signer doesn't run yet), the agent's browsing steps, and the docs' package path and option names. The checks list shows the eight checks the real run passed.

## 10. Mocks and shots

Mocks (`mocks/`, open in a browser from this folder; they load `../tokens.css`, `../fonts/`, `../brand/` and `design/pitches/src/sig-path.js`): `landing`, `owner-home`, `owner-proof`, `agent-running`, `agent-done`, `shop-product`, `shop-checkout`, `shop-receipt-accepted`, `shop-receipt-refused`, `docs`. Shared pieces: `system.css` (components), `receipt.js` (the one receipt), `hands.js` + `data.js` (hands from the real keys and signatures), `bottle.js`.

Shots: `node design/system/render.mjs` (headless Chrome, reduced motion) writes `shots/<mock>-1440.png` (1440×900) and `shots/<mock>-390.png` (390×844); `FULL=1` adds `-full` page captures. It prints, per shot, the smallest rendered text and any horizontal overflow. Last run: smallest text 14 px on every shot, 0 px horizontal overflow at both widths, fonts loaded from `fonts/` (Inter, Geist Mono).

## 11. Passes

**impeccable (critique).** `context.mjs` reported no PRODUCT.md; `init` needs an interview with Yuvraj, and the product context lives in `CLAUDE.md`, `research/scope-v3.md` and this file, so it was skipped (the same call `app/judge/DESIGN-NOTES.md` made). The detector (`detect.mjs --json design/system/mocks`) returned no findings. A manual read against its absolute bans found two it didn't flag, both fixed:

| Finding | Fix |
| --- | --- |
| Side stripes: a 2 px Refused bar left of the refusal on the receipt, a 3 px bar on refused activity rows | Removed. The receipt's empty shop rule is drawn dashed in Refused; the activity row's trailing amount reads "Refused" in Refused |
| Grey withheld bars read as a loading skeleton | Bars are Ink redactions, 13 px |
| Refusal wrapped mid-sentence ("didn't / sign."), fact wrapped ("Name / withheld.") | Each sentence is a no-wrap span; the line breaks between sentences only |
| Headline overflow at 1440 ("one / fact.") | Set as three deliberate lines |
| Phone: hero receipt under the fold behind route links; checkout hero under the order summary; activity crushed by a time column | Routes move under the receipt; checkout leads with the fact; phone activity rows put time under the line |
| "co-" hyphen breaks on phones | Non-breaking hyphen in "co‑sign" |
| Refused row said "Refused" twice | Row title "Payment to Demo wine shop", trailing "Refused" |

**deslop (copy).** Cut: "good with whatever you're cooking"; every "only" ("signs only if" → "signs once every check passes"; "Take orders only through" → "Route every order through"; "owner-only key" → "a key the owner alone can write"). Fixed a false claim: "Address" isn't a Concordium identity attribute, so the withheld list is Name, Birth date, Nationality, Country of residence, ID document number. "Ten lines at checkout" now matches the snippet (10 lines). Scan of all mock copy for instant, first, only, no one else, unlinkable, compliant, KYC'd, nothing else, Under 21, Too young, AI, bot: none. No timing figure, no metric, no em dash on screen.

## 12. Self-grade (anti-slop §6, on the 1440 and 390 shots)

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | Landing: "The shop needs one fact. Not your name." beside a real receipt, one black "Try it" |
| S2 ◆ | YES, with a risk | Landing 64 vs 17 px; console 44 vs 17; owner home's hand + 44 px name. The proof sheet is the dominant object by scrim, but its title is 30 vs 17 (1.8×) |
| S3 ◆ | YES | Each screen is one moment: the receipt, the ask, the step in progress. No shell tour |
| C1 ◆ | YES, with a condition | Hashes, times, badges, keys, fees, agent numbers are from `recorded-runs.json` and `registry-record.json`. The wine list, the limits, the browsing steps and the package path are mock values listed in §9; the builder must not pair a real tx with an invented item in shipped UI |
| C2 ◆ | YES | No KPI tiles, meters or quota bars; limits are two plain rows |
| C3 | YES | Agent 1799 / 1849 / 1735, key-drawn hands, "Demo wine shop", fictional owners said on screen |
| C4 | YES | Precision appears only as evidence: tx hashes, the 7.41 CCD fee, CET times |
| T1 | YES | ≤5 sizes per screen (scale 64/44/30/22/17/14) |
| T2 | YES, with a risk | Roles assigned (Inter Display cut for display, Inter for UI, Geist Mono for data, sigPath hands as the expressive face); a strict reader may still call Inter a default |
| T3 | YES | No tracked capitals; floor 14 px measured on every shot |
| T4 | **NO** | Docs measure is 66ch at 1.65, but the reading face is the UI face. Fix if wanted: a reading serif for docs prose only |
| K1 | YES | Six named colours from the receipt idea; Concordium blue appears only as signature ink |
| K2 | YES | One black primary per screen; Refused only for refusals and Revoke |
| K3 | YES | Flat; one float shadow for paper and sheets; one functional fade under the console dock |
| L1 ◆ | YES | Two columns at most; no card grids |
| L2 | YES | One filled button per screen; everything else secondary or text |
| L3 | YES | No pills, chips, live dots or toggles; stop lending is a sentence-verb action that writes on chain |
| L4 | YES | Radius follows the object (4 paper, 12 controls, 16 groups, 24 sheets) |
| M1 | YES | Specified: press 0.98/100 ms, 180 ms state, 320 ms sheet, reduced-motion path in tokens |
| M2 | YES (N/A) | Not a teaser |
| M3 | YES | One signature motion: the shop's hand writes on when its key co-signs |
| W1 | YES | Product nouns: fact, lend, co-sign, receipt, Agent 1799 |
| W2 | YES | No emoji, sparkles or orbs; verbs on buttons ("Prove 21 or older", "Stop lending") |
| W3 | YES | First-person agent ("I chose the Garnacha…"), one aside ("Nothing ships: this is a demo shop.") |
| N1 | YES | Owner app uses iOS grouped lists and a bottom sheet; shop looks like a shop; docs like docs |
| N2 | YES | 44–52 px targets on phone, 2 px Ink focus ring; states specified in §7 (empty, loading, refused, error) though not all are drawn |
| N3 | YES | impeccable and deslop run, findings fixed above |

**26/27 = 96%, SHIP band by my own count, no hard fail.** A self-grade is not the critic's gate.

**Weakest, honestly.**
1. The agent console is still a column of sentences. It's better than a log, but the browsing steps are invented for the mock and the console has no designed error state drawn (only specified).
2. Mock receipts in the shop and console put "Garnacha 2023, red" on the real transaction `39f0a0a4…`, which carried no item. Fine as a design mock; wrong if shipped.
3. The bottle illustration is a plain silhouette; it holds up at 1440 and gets small on the phone.
4. Not drawn yet: create-agent flow, revoke confirm, stop-lending confirm, wallet connect, the console's empty state, error and busy states.

# Verdict: Withheld / product UI system (design/system), critic round 1 (designer round 2)

- Date (America/Los_Angeles): Sun Dec 6, 2026, late evening
- Grader: Claude critic (rubric in critique/). Loaded `critique/CRITIC.md` and `critique/anti-slop.md` first (the repo copy matches `/workspace/design-kb/anti-slop.md` except one path line), then `/workspace/design-kb/anti-slop.md` §6–7, `CLAUDE.md` "Critic rubrics" and the "Copy rules" in `origin/main:STATE.md`.
- Sign-off: pending Simon
- Artifact and commit: `lead/design` at `c41f12e`: `design/system/DIRECTION.md`, `tokens.css`, `mocks/*.html`, `shots/*.png`. Checked against `origin/lead/product` at `894ba2c`.
- Checklist: 24/27 core = 89% (27/30 with the ask items = 90%). NOs: **C1 ◆**, N2, N3.
- Band: REVISE by score. **Hard fail on C1, so the verdict is FAIL.**
- Verdict: **FAIL**, because a ◆ item failed. The composition is sound and doesn't need redoing. What fails is the data and the flow: the mocks show a flow the real API refuses, plus a catalog and planner behaviour the code doesn't have. One honest pass fixes it.
- Contest verdict: **PLACE** if it's fixed and built well. **LOSE risk** as specced: a builder who follows these mocks either builds a flow that 403s or forks the spec from the API.

## How I observed it

- I opened all 30 `-full` shots (15 mocks at 1440 and at 390). A pixel diff confirmed that each of the 30 viewport shots is exactly the top crop of its `-full` shot.
- I re-rendered every mock with `render.mjs` into a copy under `/tmp` (the work tree is untouched). All 30 shots are pixel-identical to the committed ones. Text sizes measured: at most 5 per shot. Smallest text is 14 px everywhere, and nothing overflows horizontally.
- I checked contrast myself. Withheld `#666B74` is 5.36:1 on Paper and 4.82:1 on Counter. Signed `#2667FF` is 4.70 and 4.23. Refused `#C4302B` is 5.52 and 4.97. Ink is 17.93 and 16.14. All match DIRECTION §3.
- I read the code on `origin/lead/product`:
  - `packages/withheld-shop/{index,package.json,src/cosign,shop,http,readers,policies}.mjs`
  - `app/judge/lib/product/{router,runner,planner,agents,owners,shops,context}.mjs`
  - `app/judge/ARCHITECTURE.md`, `E2E-RESULTS.md`, `recorded-runs.json`

  (`packages/withheld-shop/README.md` doesn't exist.)
- I ran a copy scan of `mocks/*.html` for the STATE banned words.

**Verified real:**
- **Tx `39f0a0a4…1ff5`:** 1.00 CCD, finalized 23:20:35 UTC (00:20 CET, Mon Dec 7), sponsor fee 7.410884, which the mock shows as "7.41".
- **The hands:** both keys and both signatures in `data.js` match `recorded-runs.json` exactly.
- **Activity rows:** the times 00:20, 00:22, 00:23, 00:29, 00:30 and 00:42, and the hashes `b5aa7236…f082`, `98c2e692…0228`, `b2a7af2b…286b`, `8d44730a…11fd` and `b4e7bb96…bccd`.
- **Agent 1849:** refused at 00:20 with the reason the code records.
- **Badges:** `JyP9U26J…Ekefbm` and the 9 revoked agents.
- **The checks:** 9 at the wine shop. `payment` comes from `shop.mjs` and the other 8 from `cosign.mjs`. The broker adds `customer`.
- **The API:** `createShop({ key, catalog, sponsor })`, `shopHandler(shop)`, routes under `/shops/<key>`, the keys `withheld.limit` and `withheld.consent.<shop>` (absent or empty means lent), `GRANT_TTL_MS` = 30 days, and private, Node ≥ 22.
- **Copy:** the refusal strings are the code's own `says` lines. The wallet sign-in is a real ID proof (`owners.mjs`).

## Checklist (anti-slop §6, on the shots)

| Item | Grade | Evidence |
| --- | --- | --- |
| S1 ◆ | YES | Landing 1440 reads in 3 s: "The shop needs one fact. Not your name.", a real receipt and one black button |
| S2 ◆ | YES | Hero at 64 px on the landing; 44 px for the lend fact (owner home), the console instruction, "Paid." / "Not paid."; sheet titles over a scrim |
| S3 ◆ | YES | Each screen is one moment: a lend, an ask, a step, a receipt. No three-column shell |
| **C1 ◆** | **NO** | Findings 1–5: Agent 1799's run is impossible on the API; invented catalog and planner behaviour; wrong funding source; unlabelled limits on 1799 |
| C2 ◆ | YES | No KPI strips, meters or quota bars |
| C3 | YES | Agent 1799, 1849 and 1735, key-drawn hands, "Demo wine shop", fictional owners named as fictional |
| C4 | YES | Precision appears only as evidence: hashes, the 7.41 CCD fee, the check reasons |
| T1 | YES | Measured by my re-render: at most 5 sizes per shot (for example `44/30/22/17/14`) |
| T2 | YES | Inter Display and UI, Source Serif 4 for reading, Geist Mono for data, the key-drawn hand as the expressive face |
| T3 | YES | 14 px floor measured. The only tracked capitals are inside the official badge art |
| T4 | YES | Docs prose is serif 17/28 at about 66–75 characters; narration is serif, the UI is sans |
| K1 | YES | Six named colours; Trust Blue is used only as signature ink (owned, not the sponsor palette) |
| K2 | YES | One Ink primary per screen; Refused red only for refusals and Revoke |
| K3 | YES | Flat; one float shadow on paper and sheets |
| L1 ◆ | YES | Two columns at most. The check table is rows of text, not cards |
| L2 | YES | One filled action per screen. On owner home "Stop lending…" is the strongest control (outline) |
| L3 | YES | No pills, chips, live dots or toggles |
| L4 | YES | Radius follows the object (paper 4, controls 12, groups 16, sheet 24) |
| M1 / M2 / M3 | YES / N/A / YES | Specified in tokens with a reduced-motion path; one signature motion (the shop's hand writes on). I couldn't observe motion in stills |
| W1 | YES | The headline uses the product's own nouns. "Your agents. Your facts." (owner-connect) is a stock pattern, though (finding 16) |
| W2 | YES | Plain verbs, no emoji |
| W3 | YES | A first-person agent, one aside ("Nothing ships: this is a demo shop.") |
| A1 | YES (partly unverified) | No chips and no greeting on the instruction field. The empty console isn't drawn (finding 7) |
| A2 | YES | The result lands as the receipt, in place |
| A3 | YES | "Agent 1799 is working on this…", "Not bought. The shop couldn't reach Concordium's verifier…" |
| N1 | YES | iOS grouped lists and sheets; the shop looks like a shop |
| **N2** | **NO** | Hit targets pass, but the longest wait (agent creation, 5 streamed transactions), the console's first state, persona choice, the limit refusal and the revoked home aren't drawn (finding 7). Phone defects in finding 10 |
| **N3** | **NO** | impeccable and deslop were logged, but "Docsfor shops" (landing 1440 nav) and "at once" (owner-create) survived. The deslop scan list omits STATE's "at once" and "take back" |

## Findings, ranked

1. **C1 ◆: the core flow runs on an agent the product API won't run.** The landing CTA "Send Agent 1799 shopping", `agent-running`, `agent-done`, `agent-error`, `shop-checkout` and `owner-proof` all show a visitor instructing **Agent 1799**. On `origin/lead/product` that can't happen:
   - `prepareRun` (`runner.mjs`) returns 403 "Agent 1799 belongs to another owner" for any session that isn't owner `462jsV8i…`.
   - It returns 409 "wallet isn't one this deploy can sign for" for a wallet that isn't derived from the agent identity. 1799's wallet is `hero-wallet-5`.
   - `createShop`'s default `limits = registryLimits()` refuses an agent with no `withheld.limit`. Agent 1799 has none (DIRECTION §12 says so), so the shop would answer "Agent 1799 has no spending limit. The shop didn't sign."

   The real product flow is: owner app, then demo owner, then **create your own agent** (a new number, about 28 s), then instruct it.

   **Fix:** draw the console, checkout, proof sheet and owner home around the visitor's own new agent. Use the real e2e agent as the example: **Agent 1865**, badge `JyP9VGL5iUmknbSqkcn7S`, limit `25/60` on chain, from `E2E-RESULTS.md`. Point the landing CTA at the owner app's demo start; Yuvraj or the lead picks the words. Keep the real 1799 receipt (`39f0a0a4…`) on the landing as the proof object, captioned as a recorded testnet payment. If the lead would rather special-case 1799 in the API (a limit write plus a shared-agent path), that is a builder decision to make first. The spec must match whichever is chosen.

2. **C1 ◆: invented catalog and planner behaviour.**
   - The mocks show Garnacha, Nebbiolo, Syrah and Pinot noir at 1.00–3.00 CCD, and the narration says "six bottles, four red… Two reds are under 2 CCD, so I took the cheaper".
   - The real catalog (`lib/product/shops.mjs`) has **8 bottles, 3 reds, 9–45 CCD**: Hillside Red 2021 at 12, Ridge Line Red 2019 at 18, Old Vine Reserve 2016 at 32, and so on.
   - `planner.mjs` picks the **priciest** item the instruction allows, and the cheapest only when the instruction says "cheapest". It narrates "Buying {summary}." from structured `planned` fields.

   **Fix:** use `SHOP_CONFIGS.wine.catalog` verbatim, with the instruction "Buy a red under 20 CCD" leading to Ridge Line Red 2019 at 18 CCD (the e2e run). Write narration only from the `planned` / `checkout` / `resumed` event fields, in the code's rule. With real prices, the limit story (Old Vine Reserve at 32 is over 25) is free to draw.

3. **C1 ◆: the agent-done receipt is a mock when a real one exists.** The e2e has an accepted 9-check payment: Agent 1865, Ridge Line Red 2019, 18 CCD, sender fee 0, shop sponsor fee 7.336368 CCD, tx `5dc4c82516e4135840d110345607f287cefb79af6427f7be5cfd6ab41510fdc3` (and `6da695f7…ec15`). The mock also draws the real `39f0` payment's signatures (`pay39f0`, `shop39f0`, `receipt.js`) on a fictional Garnacha order, so the hand no longer belongs to the payment it sits on. **Fix:** draw the real 1865 receipt with its item, hash and links. Draw its hands from that run's keys and signatures; if the builder didn't record the signatures, ask for them. Drop "Mock receipt".

4. **C1 ◆: owner-create says "From the demo treasury".** In the code the **owner's account** funds the agent's wallet: `sendTransfer(owner.signer, wallet.address, fund)` in `createAgentDemo`. The default is the per-day limit, and the e2e used 100. The transaction line also misdescribes the steps: the limit is written inside the register transaction, and the wallet deploy and the funding transfer are missing. **Fix:** "From your testnet account". For the line: "This sends five testnet transactions: deploy its wallet, register it with your limit, bind the wallet, pin its Agent Card, fund it. Each shows here with its CCDExplorer link."

5. **C1 ◆: owner home shows limits of 25.00 / 60.00 CCD on Agent 1799 with no label.** These are mock values: DIRECTION §9 and §12 admit it. They fit the real code only for agents created with them. This resolves with finding 1, because 1865's 25/60 is real. Otherwise label it on screen, or draw the true state ("No limit set. Shops that use Withheld refuse its payments.").

6. **Copy rule: "Most it may pay at once"** (`owner-create.html:37`). STATE bans "at once". **Fix:** "Most it may pay in one payment". Add "at once" and "take back" to the scripted deslop scan.

7. **N2: core states aren't drawn.**
   - **(a) Agent creation in progress.** The streamed `onStep` events: wallet deployed, registered as Agent N, wallet bound, card pinned, funded, each with a CCDExplorer link. This is the longest wait and the strongest visible Agent Registry moment for a Concordium judge.
   - **(b) The console's empty first state,** where the landing CTA lands: one label, one input, one send.
   - **(c) Persona choice on owner-connect.** `POST /api/v1/owners/demo` requires `persona: "adult" | "born2008"`. Without the choice a judge can't reach the refusal path that the 1849 receipt advertises.
   - **(d) The limit refusals from the e2e.** The agent's own "That's 32 CCD, over my limit of 25 CCD a payment. I didn't try to pay." and the shop's "Over Agent 1865's limit of 25 CCD a payment. The shop didn't sign."
   - **(e) Owner home after revoke.** Badge removed; the registry shows Revoked; "Owner revoked this agent." refusals in the activity.
   - **(f) The proof sheet's "Proving…" state.**

8. **Bug: the landing nav at 1440 reads "Docsfor shops".** `landing.html:38` has `Docs<span class="long"> for shops</span>`, and the leading space inside the span collapses. **Fix:** move the space outside the span, or use `&nbsp;`.

9. **DIRECTION.md has stale lines the builder will follow.**
   - §7 Check row says "The shop ran **8** checks". Make it 9.
   - §7 Check row says "Label (as the API sends it)", but the product API sends only `{ id, ok, reason }`. Add an id-to-label table to DIRECTION, using the labels from the docs page.
   - §7 Receipt "refused" specifies a 2 px dashed Refused rule and the refusal at lead size. The mocks draw a plain rule, title size, and the word "Refused" at the trailing edge (round 2's single treatment). Make §7 match.
   - §1 Docs still says "ten lines of middleware". Cut it.

10. **Phone (390) defects.**
    - The console input placeholder is truncated ("Agent 1799 is working on", "Give Agent 1799 another"), and the field is inset about 20 px from the column the cards use. Make the field full column width with a shorter placeholder.
    - The landing caption under the receipt runs into the footer hairline. Add space-5 above the footer.
    - The shop header's "A fictional shop on Concordium testnet" wraps to 2 lines beside "Order (1)" / "Keep browsing". Move it to its own line under the header; keep the words.

11. **Docs accuracy.**
    - The routes table omits `GET /` and `GET /catalog` (`http.mjs`).
    - The `status` row says "The agent isn't revoked". The code needs `Active` (and refuses any other status), so write "The registry shows it Active".
    - Add the no-limit rule to the `limit` row: no `withheld.limit` means the shop refuses (`'no limit set'`).

12. **The check reasons in `agent-error` paraphrase the code.** For example "memo names Agent 1799 and this order" vs "valid x402 payment; its memo names this agent and this order", and "1.00 CCD; 25.00 CCD a payment" vs `1 CCD; 0 of 60 CCD paid today; 25 CCD a payment`. Render the reasons verbatim, with the "not checked: " prefix mapped to the status word, or document the mapping.

13. **Time zone.** CET is left over from the Swiss slip, and the product stores UTC. Show the viewer's local time with its zone, or UTC, and say which.

14. **Judge depth on owner home.** There's no way from the agent header to its Agent Card (`/cards/<id>.json`), its badge string or its register transaction. Add the badge string in mono plus "Agent Card" and "CCDExplorer" links under "Active in the Agent Registry". That puts the registry and ERC-8004 card one tap away.

15. **Receipt page duplication.** "The shop paid the network fee." appears inside the receipt and again in the caption below it. Keep the caption (it has the 7.41) and cut the in-receipt sentence, or the reverse.

16. **Defaults still showing.** "Your agents. Your facts." is a stock two-beat tagline; say what the owner does there in the product's own nouns. The bottle is a generic silhouette (DIRECTION admits it). Low priority.

## Product or slideshow? Owned or default?

**It reads as a product.** Four surfaces each have a job: the owner decides, the shop sells, the agent works and the docs teach. The states connect: ask, prove, pay, receipt, stop lending, revoke. Nothing is a slide.

**Owned:**
- The key-drawn hands as agent identity (the signature is data).
- The two-line countersigned receipt with the fact printed under the shop's signature.
- Ink redaction bars beside real Concordium attribute names.
- Trust Blue reserved for signature ink.
- The serif narration voice.
- The honest "Private, not anonymous" line.

**Default:**
- A Counter-grey page with white 16 px rounded groups and black buttons in Inter. This is the 2026 neutral app look (iOS Settings meets Vercel); it is restrained, not owned.
- The storefront layout (image left, details right) and the bottle silhouette.
- The tagline in finding 16.

The owned pieces carry it, but only where a receipt or a hand is on screen. Owner-connect, owner-create and owner-empty could belong to any app.

## Would it help win, built well?

Yes. Identity (the proof sheet: what the shop learns and what it doesn't, with the credential-ID caveat), the Agent Registry (status, owner-only consent and limit metadata, revoke) and x402 (402, the sponsored fee, the shop's co-signature) all sit on the objects a judge touches, with CCDExplorer links. To score on "works end to end", the spec has to follow the flow the API really runs: a judge's own agent, the real catalog and planner, the creation stream, and the persona choice for the refusal. Today it follows the recorded judge-path story instead.

## What would raise the odds

1. Re-base the console, checkout, proof and home on the visitor's own new agent, with Agent 1865's real data as the example (findings 1, 3, 5).
2. Use the real catalog and planner rule throughout (finding 2).
3. Draw the agent-creation stream and the persona choice (finding 7a, 7c). These are the most Concordium-visible minutes of the demo.
4. Fix the copy, the nav bug and the stale DIRECTION lines (findings 4, 6, 8, 9). Then re-grade.

## Escalation
Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

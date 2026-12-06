# Verdict: Same Hands / judge path (app/judge), round 1

- Date (America/Los_Angeles): Sun Dec 6, 2026, about 3:55 PM PT
- Grader: Claude critic (rubric in critique/). Loaded `critique/CRITIC.md` and `critique/anti-slop.md` in full, plus `/workspace/design-kb/anti-slop.md` §6–7, `research/scope-v3.md` §4 and §11, Simon's scope audit (`/workspace/scope-audit-simon-2026-12-06/same-hands.md`) and `CLAUDE.md` copy rules.
- Sign-off: pending Simon
- Artifact and commit: branch `lead/judge` at `97564c5` vs `origin/main` (50 files, +4467/−5): `app/judge/` (page, two Vercel functions, libs, tests, docs) and the `#shop-*` slip states in `design/pitches/src/deposit-slip-hero.html`
- Checklist: 25/27 = 92.6% (NOs: T4, W3). No hard fail.
- Band: score lands in SHIP, **verdict REVISE**. One short round: the refused beat, one of the two beats Simon's audit item 1 requires, prints the same sentence three times in a row. Also the shop's sponsor account has no guard against running dry during judging.
- Contest verdict: **PLACE** once deployed (LOSE if judges get no live link). WIN is still unlikely, for the reasons in Simon's audit: a rival has a live hosted app with thousands of receipted calls, and we show no cross-chain or external hook.

## How I observed it

1. **Diff read**: `lib/run.mjs`, `handlers.mjs`, `holder.mjs`, `lock.mjs`, `pay.mjs`, `keys.mjs`, `proof.mjs`, `consent.mjs`, `config.mjs`, `public/index.html`, `judge.js`, `judge.css`, `.vercelignore`, `vercel.json`, `scripts/build-site.mjs`, the slip diff, and `cosigner.mjs` `checkPayment`.
2. **Tests**: `app/judge` 23/23 pass; `app/cosigner` 44 pass, 2 skipped, 0 fail; `app/web` 39/39 pass.
3. **Secrets**: I derived every env value from the secrets folder (5 keys, the commitment randomness and every seed or signing key there, 21 values in all). I `git grep`'d each one in HEAD and ran `git log -S` over `origin/main..HEAD`: **0 hits**. `recorded-runs.json` holds only public keys, signatures, hashes and check results.
4. **Live, real testnet** (`node ../judge/dev-server.mjs`, headless Chrome through playwright-core, at 1440×900, 768×1024 and 390×844, pressing the page's own buttons): Agent 1849 then Agent 1799 at each width. **3 refused, 3 accepted. NDJSON streamed `asked, proved, signed, checked, (submitted), done`. No console errors.** A refused run took about 5.2–5.6 s and an accepted one about 14 s from the click.
   - Accepted txs: `aaa7ed7a…ffdbd2` (1440), `8288a96c…47dfba` (768), `1e6c1d27…418575` (390).
   - On-chain check of `aaa7ed7a` and `1e6c1d27`:
     - CCDScan API: `Success`, finalized, sender `4RdnPhrZ…` (Agent 1799's wallet), `sponsorAccountAddress` `2zJA3Lpa…GWJyw` (the shop).
     - Wallet proxy `submissionStatus`: `cost "0"` for the sender, `sponsor.cost "7402260"`.
     - CCDExplorer `/testnet/transaction/<hash>`: HTTP 200, "Sponsored Account Transaction", Sponsor = the shop, memo `agent 1799 wine f35dc466…`.
     - The CCDScan link answers HTTP 200 (it's a single-page app; I checked the content through its API).
   - Busy: a second POST sent 0.3 s after the first got **409** `{"busy":true}`, and the first finished normally. A bad body got 400; a GET got 405.
   - `JUDGE_LIVE=0`: POST got 503 `live:false`. The page shows the recorded notice and "Show Agent 1799's recorded run" / "Show Agent 1849's recorded run". The recorded accepted run links `b4e7bb96…63bccd` on both explorers.
5. **Smallest rendered text** (computed px × the slip's scale, every visible text node, page and slip SVG), in every state:

   | Width | Layout | Slip scale | Smallest slip text | Smallest page text |
   | --- | --- | --- | --- | --- |
   | 1440 | wide | 0.6375 | 15.3 px | 18 px |
   | 768 | portrait (stacked) | 1.0 | 15 px | 18 px |
   | 390 | portrait (stacked) | 1.0 | 15 px | 18 px |

   No horizontal scroll and no slip text overflow at any width. Simon's audit item 4 (no text under 14 px, a real stacked phone layout) is **met**.
6. **Approved frames**: rendered with `design/render.sh` into `/tmp/critic-judge/px/` and compared to `design/approved/`. Hero, 16×9, 1200×630 and `01-deposit-received`: **0 differing pixels each**.
7. Screenshots: `/tmp/critic-judge/live-{1440,768,390}-{initial,owner2,owner,…-mid}.png` (plus `-full.png`) and `rec-*.png`. I looked at the 1440 initial, mid-run, refused and accepted shots, the 768 accepted shot, the 390 initial, refused and accepted shots (full-page crops), and the 1440 recorded-only shot.

## Correctness and honesty

- **The shop signs only when every check is `ok: true`.**
  - `checkPayment` sets `sign = checks.every(c => c.ok === true)` (cosigner.mjs:231).
  - `run.mjs:136` also forces `sign=false` when the x402 or memo check fails.
  - The shop's key sits behind a gate inside `addSponsorSignature` (`run.mjs:92-94`: `verdict?.sign !== true || sender !== agent.wallet` throws).
  - `settle` is reached only after `if (!verdict.sign) return …`.
  - Three independent stops. Sound.
- **`ok:null` is never shown as passing.** `paintChecks` maps anything that isn't `true` or `false` to "not checked" (judge.js:248). The live refused run showed "Proof made for this payment: not checked. No valid proof".
- **The owner-lookup fallback (`lib/holder.mjs`) is sound and fails closed.** An account address is SHA-256 of its initial credential, so the credential names exactly one candidate account. The wallet proxy confirms the account exists, and CCDScan confirms it deployed exactly that credential.
  - A throw becomes `holder.error`, which means "not checked"; `undefined` also means "not checked". Both refuse.
  - Every accepted run I saw, and every recorded one, came through this fallback ("read from the chain record of the credential"). gRPC from Vercel is still untested, and DEPLOY.md says so honestly.
  - One fragility: the query uses `transactions(last: 1)` to mean "first transaction". I confirmed that CCDScan orders newest first: for account `462js…` (65 txs), `last:1` is the Dec 4 `CredentialDeploymentTransaction`. If CCDScan ever flips the order, the check fails closed, so that's safe, but the code relies on undocumented behaviour (finding 9).
- **Busy and lock logic: no double spend.**
  - The in-memory lock is per instance, and `SET NX PX` with compare-and-delete is used when Redis exists.
  - Across instances, two Agent 1799 payments share the wallet nonce and the chain rejects the second, which is reported as busy.
  - The challenge is consumed synchronously before any await.
- **`.vercelignore`** lists `public/dev/`, the tests, the fixtures and the local scripts. `build-site.mjs` copies `public/` to `site/` without `dev/`, and a unit test asserts it. DEPLOY.md correctly says to curl `/dev/fixture-server.mjs` for a 404 after the first deploy.
- **Copy rules** (grep over the page, JS and the slip, plus my reading of the screenshots):
  - No "instant", "compliant", "KYC", "regulated", "endorsed/partner", "unlinkable", "at once", "nothing else" or "first".
  - No timing figure on the slip.
  - The badge is absent on refused and stopped slips (`badge` only for blank, held and accepted with `verified`). I confirmed this in the 1440 and 390 refused shots.
  - "Demo wine shop", "fictional test identity" and "Demo: a test key proves for a fictional owner" are on screen.

## Checklist (anti-slop §6), graded on the live renders

| Item | Y/N | Reason |
| --- | --- | --- |
| S1 ◆ | YES | The slip headline ("The AI signs. / The shop checks.") plus two labelled buttons read in 3 s at every width |
| S2 ◆ | YES | The slip headline is 84 px against a 28 px page h1 at 1440; on a phone, 40 px against 28 px (weaker, but the slip is still the largest object) |
| S3 ◆ | YES | The frame is the slip itself, with the shop's empty or signed line as the moment. No app shell |
| C1 ◆ | YES | Hashes, keys, sponsor and fees are read from chain. The 0-fee claim is backed by `cost "0"`. "Finalized on testnet at 00:48:59 CET" is the server's clock when it saw finality (block slot 00:48:55): an upper bound, not invented, but labelled more precisely than it is (finding 5) |
| C2 ◆ | YES | No KPI strip or meter. The checks table is evidence, one row per check |
| C3 ◆ | YES | Agent 1799, Agent 1849, Demo wine shop, owner born 2008, all labelled fictional |
| C4 | YES | Every hash and fee on screen is the evidence for the claim beside it |
| T1 | YES | About 5 rendered sizes at 1440 (84, 28, 19, 18, 15.3). 19 against 18 is a near-duplicate, though |
| T2 | YES | Plus Jakarta 800 display, Inter UI, Geist Mono data, self-hosted |
| T3 | YES | Smallest is 15 px. No tracked caps, no thin weights |
| T4 | **NO** | At 1440 the result paragraph and the "What runs on Concordium" lines run about 90–110 characters per line ("The shop's key co-signed as sponsor and paid the network fee. Agent 1799 paid only the 1.00 CCD. Finalized on" is one line). Fix in finding 2 |
| K1 | YES | Slip pink, form red, print black, signature blue: from the object, not the sponsor palette |
| K2 | YES | Blue only for ink, black for the one filled action, red only for rules and "fails" |
| K3 | YES | No glow, orbs or gradients |
| L1 ◆ | YES | No card grid. The slip is about 3× everything else |
| L2 | YES | One filled button. After an accepted run, though, the fill stays on the finished action while the next-step line points at the outlined one (finding 7) |
| L3 | YES | No pills, chips, "Live" dots or nav |
| L4 | YES | Square corners, hairlines, no frosted panels |
| M1 | YES | 0.98 press scale. The ink write-on is 600 ms and is skipped under reduced motion |
| M2 | YES (N/A) | No teaser in this artifact |
| M3 | YES | One signature motion: the shop's ink writing itself on |
| W1 | YES | "The shop needs one fact. Not your name." No competitor could print that line |
| W2 | YES | No emoji, sparkles or orbs. Plain active verbs ("Agent 1799 pays 1.00 CCD") |
| W3 | **NO** | On a refused run the same sentence appears three times on screen (slip line, result heading, result paragraph; a fourth time in the slip's aria-label), and the recorded-only notice talks like a server log ("This copy of the page has no test keys, so it shows recorded runs only", "ran from our development machine, through the dev server"). Fix in findings 1 and 8 |
| N1 | YES | A plain web page is the native surface for a judge's link |
| N2 | YES | Buttons are 52 px and links have a 44 px hit area. Focus outline 3 px. Busy, error, stopped and recorded states are designed |
| N3 | YES | impeccable and deslop passes are logged in `app/judge/DESIGN-NOTES.md`. The repetition in finding 1 survived them |

Score 25/27 · hard-fails: none · NOs: T4, W3 · biggest fix: say the refusal once.

## Findings (most severe first)

1. **The refused beat says the same sentence three times** (`app/judge/public/judge.js:236-238`; screenshots `live-1440-owner2.png`, `c390-owner2-a.png`). The slip line "Can't prove 21 or older. The shop didn't sign." is followed by a 28 px heading with the same text, then a paragraph that repeats it again (`r.reason` equals `r.slipLine` for every co-signer refusal). This is the second of the two beats Simon asked for, and it reads as a machine.
   - **Fix:** make the heading the cause, not the slip line. For example, take the failed check's plain `reason` ("Concordium's verifier rejected the proof: it doesn't show '21 or older'.") and follow it with "Without the shop's signature nothing was sent to testnet."
   - In code: render `r.reason` only when it differs from `r.slipLine`, and otherwise use the first `ok:false` check's `reason`.
   - The slip keeps its own line.
2. **Reading measure is too long on desktop** (`judge.css`, `.result p`, `.how dd`, `.footer p`): up to about 110 characters per line at 1440. **Fix:** `max-width: 66ch` on those paragraphs (the slip column can stay full width).
3. **The shop's sponsor account can run dry during judging** (`lib/run.mjs`, `lib/handlers.mjs`). Each accepted run costs the shop about 6.4 CCD net (a 7.40 fee, with the 1 CCD price coming back). Its balance is 993.6 CCD (DEPLOY.md). Without Redis, the 40-per-hour global cap is per instance. Once the account is empty, every press ends with "The payment didn't go through (…raw reason…)", on Dec 10–11 with nobody watching.
   - **Fix:** in `/api/state`, read the shop's and Agent 1799's balances. Below a floor (for example, shop < 60 CCD or agent < 5 CCD), return `live:false` with a plain `liveReason` so the page falls back to recorded runs.
   - Also add a line to DEPLOY.md to top up on the morning of Dec 10.
4. **The most distinctive mechanism is invisible to judges** (`judge.js` `recordedFor`, `index.html`). Consent per fact per shop, held on chain (`sameHands.consent.wine`), was proven: withdraw `b5aa7236…`, refused run `run-20261206232255-1f0cad`, restore `98c2e692…`. But the page can never show that run: each button shows only that owner's accepted run or newest run. Simon's change 2 (the reversible run) is rightly deferred without a lock store, but its recorded evidence should still be one click away.
   - **Fix:** a quiet third row under the two runs: "Owner stopped lending '21 or older' (recorded run)". It shows that refused slip ("Owner stopped lending '21 or older' to this shop.") with the withdraw and restore tx linked on CCDScan and CCDExplorer. Text weight, not a third button.
5. **"Finalized on testnet at HH:MM:SS"** (`run.mjs:178`, `judge.js:232`) uses the server's clock when it saw finality, which is 4 s after the block's slot time in my run (`aaa7ed7a`: block 00:48:55, page 00:48:59). It isn't false, but the seconds suggest a chain timestamp.
   - **Fix:** read the block time (wallet proxy `blockHashes[0]`, then the block info, or CCDScan `block.blockSlotTime`) and print "In block at 00:48:55 CET". Alternatively, keep the server time without seconds: "Finalized by 00:49 CET".
6. **Docs contradict each other about the seed** (`app/judge/CONTRACT.md:9`: "a zero-knowledge proof made on our server from a testnet seed"). README and DEPLOY say, correctly, that no seed reaches the server (only the credential ID, two attribute values and their randomness). **Fix:** CONTRACT.md: "from proof material for a fictional test identity (no seed, no account key)".
7. **The next-step line points at the weaker button** (`judge.js:178-180`; `live-1440-owner.png`, `live-768-owner.png`). After Agent 1799 is accepted, the page says "Now try the owner who can't prove it." in bold, but the filled black button is still "Agent 1799 pays 1.00 CCD". **Fix:** once `lastRun==='owner' && lastOutcome==='accepted'`, move `.primary` to the Agent 1849 button. A "steady primary" can stay steady before the first run.
8. **The recorded-only copy reads like a server log** (`judge.js:183`, `handlers.mjs:196`, `recorded-runs.json` `ranFrom`). "These are recorded runs on Concordium testnet; the paid ones link to CCDScan and CCDExplorer. Live runs are off. This copy of the page has no test keys, so it shows recorded runs only." says "recorded runs" three times. "· ran from our development machine, through the dev server" is jargon in the label above the slip.
   - **Fix:** "Live runs are paused. These are real testnet runs we recorded; the paid ones link to both explorers."
   - Set `ranFrom` to "our machine" or drop it.
9. **Minor robustness**
   - (a) `lock.allow()` counts a rate-limit hit before `acquire()`, so a 409 busy still uses up a judge's 6 tries (`handlers.mjs:270-276`). Count after acquiring, or refund on 409.
   - (b) `watchBusy()` runs only at load (`judge.js:369-378`), so a page that goes busy later never polls its buttons back on. Call it after every `loadState()`.
   - (c) `holder.mjs:16` relies on CCDScan's newest-first order for `transactions(last: 1)`. It's safe (it fails closed), but add a comment, or ask for `first: 1` with an explicit order if the API offers one.
10. **Duplicate footer on the phone** (`c390-owner2-b.png`): the slip's "Concordium testnet. Demo wine shop. Fictional test identities." is followed by the page footer saying nearly the same thing. Nit: let the page footer carry only what the slip doesn't ("we set their attributes; no document check").

## What would raise the odds

1. Deploy it (DEPLOY.md is ready; the only gaps are Yuvraj's Vercel env vars and the 404 check on `/dev/`). Until there's a `*.vercel.app` URL, the contest verdict is LOSE.
2. Findings 1, 3 and 4, in that order. Finding 4 turns "consent per fact per shop on chain" from a README claim into something a judge can click.
3. Simon's audit change 3: the positioning line ("Each shop learns one fact, proven from identity-provider-signed attributes, never your name. The shop's own key won't co-sign without it.") belongs in the lede, which currently explains the mechanism but not why it matters.
4. Simon's change 6 if time allows (a read-only mainnet registry check) as the external hook staff asked for.
5. Contest risk to watch, not a finding on this artifact: no model decides anything on this path (the "AI agent" is a scripted x402 client). If a judge asks where the AI is, the README should answer in one line.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

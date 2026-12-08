# STATE — trusted-agents (product: **Withheld**)

Living handoff. Every session reads this first and rewrites stale sections before exiting. Current truth only; older text is in git history (the long pre-rewrite file: `git show d6ce720:STATE.md`).

Last updated: Tue Dec 8, 2026, ~3 AM PT by the lead (Dec 8 session 2: the taste pass, PR #77).

## What we are building

**Withheld.** An AI agent buys things for a person. Each shop learns the one fact it needs (21 or older today; EU/EEA residence and "already a customer" are configured policies), proven with a Concordium zero-knowledge ID proof over identity-provider-signed attributes. It never learns the person's name. The shop's own key co-signs (sponsors) the agent's x402 payment only after 9 checks pass: x402 payment for this order, one-time challenge, proof valid at Concordium's verifier, proof made for this shop and agent, Agent Registry status Active, payer = the agent's registered wallet, proof from the agent's registered owner, owner still lends this fact to this shop (on-chain metadata), and within the owner's on-chain spending limit. The agent plans with Grok (xAI), which sees only the instruction, the catalog and the limit, never the owner. Concordium testnet, fictional test identities.

- **Name:** Withheld (Yuvraj, Dec 6). Agents keep `Agent NNNN` names. On-chain keys `sameHands.*` keep their old name.
- **Approved direction:** concept reel v5 (Yuvraj "lgtm", Dec 6). Yuvraj, Dec 6, 4:55 PM PT: build the actual product (owner app, shop checkout, agent console, developer docs), deployed by **Wed Dec 9 noon PT**, on a new UI system. Plan: #49.
- **Deadline:** Wed Dec 9, 3:59 PM PT. Judging Dec 10–11. Repo goes public Wed morning: Yuvraj flips it (Farmer only on his explicit OK), after the pre-public checklist; never the lead.

## Live now

- **Repo:** github.com/yuviji/withheld (private until Yuvraj flips it Wed).
- **Production = `main` `e1cf52a`** (PR #75 merge; auto-deployed, Vercel quota cleared) at https://withheld-omega.vercel.app (owner app `/owner`, agent console `/agent`, Demo wine shop `/shop/wine`, `/docs`, `/judge`, `/cards/<id>.json`, `/api/v1/networks`). Full API e2e passed on production Dec 7 ~11:10 PM PT: Agent 2010 bought with Grok (18 CCD, `03e95414…`), refused after stop lending, bought after lending again, refused over its limit and after revoke; born-2008 Agent 2011 refused at the verifier.
- **Vercel deploys:** only `main` (production) and `release/**` (preview) are enabled in `app/judge/vercel.json`. On Dec 7 ~2 AM PT a push to `release/polish` produced **no** preview (`DEPLOYMENT_NOT_FOUND` on the branch URL; Vercel posts no deployments or checks to GitHub for this repo), so preview proof is unreliable: verify right after the merge on production instead (the e2e script above, ~2 min, test CCD only). Batch merges to `main`.
- **CI:** `.github/workflows/ci.yml` ends with `ci-ok` (needs every job; skipped = success; a `changes` job skips tests for docs-only changes). `ci-ok` is the required check on `main` (Farmer, Dec 7).
- **Env on Vercel (Production + Preview, Farmer):** 5 `SH_*` judge-page keys; `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (three fictional test identities, no seed behind #1799/#1849); `WITHHELD_PUBLIC_URL`; Blob `withheld-blob` (fallback only); Upstash `withheld-redis` (`KV_REST_API_*`, the live store); `XAI_API_KEY` (only on Vercel). Values: `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt` (chmod 600). Preview bypass: `~/Projects/withheld/.secrets/vercel-bypass.txt` (gitignored).
- **Local run with Grok:** `SPIKE_SECRETS=~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets`, the three `SH_ID_DEMO_*` values from `withheld-env.txt` in the environment, `WITHHELD_PLANNER_URL=<a deployed preview>/api/planner` (the `lead-product` preview answered on Dec 7), `VERCEL_AUTOMATION_BYPASS_SECRET` from the bypass file; `node app/judge/dev-server.mjs`.
- **History rewrite (Bob, Dec 6 night, Yuvraj approved):** all authors/committers are `Yuvraj Lakhotia <11yuviji@gmail.com>`. Pre-rewrite local worktrees (`lead-approval`, old gate/spike ones) must never be pushed. `origin/wip/pause-dec7-0810` (the Dec 7 pause snapshot) only adds an untracked `brotli-…whl`: never merge it.

## Done since the Dec 7 pause (Dec 7 night lead, from ~10:30 PM PT)

- **Real Concordium Wallet for Web take (Farmer, Dec 7 ~5:50 AM PT):** `~/Projects/hackathon-hq/pitch-videos/concordium/wallet-tap/` (`owner-flow-agent1967-raw.mp4` 3:42, `README.txt` timeline, `receipt-agent1967.webp`). Extension 2.12.2, testnet, owner `34MzP2uR…1TKSKn`; Agent 1967 created with 3 wallet signatures, "buy a red under 20 CCD" → Ridge Line Red 2019, 18 CCD, 21+ proof approved in the wallet, 9/9 checks, tx `d2d975ae6ef92c4addb839f9644feaf5ffc13f51c83ab333b527191129e09a8c`. The "Demo: a test key…" label is no longer the only proof we can show.
- **PR #75** (`lead/wallet-fixes`): the three problems seen in that take. Wallet-mode create note is true (wallet approves three; the demo service deploys the agent's wallet and, while the treasury has test CCD, sends 50 CCD; a skipped funding shows as a step). The create button names each step and the page reads the new agent before focusing it (wallet steps were missing `event: 'step'`). A refused or stale wallet request shows a plain retry line next to its control. Refusing bind or pin leaves a named "Finish Agent N" (only primary button; "Start a new agent instead"; permanent errors and the 1-hour reservation expiry bring Create agent back). Server: treasury funds once per wallet (`SET NX` marker), attach leaves out a bind/pin the registry already shows, client keeps tx hashes as soon as the wallet sends them. Critic r1 REVISE 25/27 → r2 REVISE 24/27 → **r3 PASS 26/27** with one blocking condition (console button flashed before the agent read), fixed in `8c26806` with finding 2. Verdicts `critique/verdicts/2026-12-08-wallet-fixes-r{1,2,3}.md`; shots `design/system/shots-live/wallet-fixes/` (`*standin*` files are staged states: internal only). Known, non-blocking: if the treasury send fails after its marker, that wallet isn't treasury-funded for 7 days (the step tells the owner to send test CCD under Fund; the store has no delete).
- **Product reel v3** passed Simon (no must-fixes) and went to Yuvraj (Dec 7 ~7:15 AM CT). No reply yet. v4 polish list (Farmer, Dec 7 7:17 AM CT) not started.
- **Submission video (≤3:00, 16:9), silent captioned cut:** `~/Projects/hackathon-hq/pitch-videos/concordium/submission/withheld-submission-silent.mp4` (2:55.1, sha1 `38a4c1c7482f6550cd39538dfc8f1fa6bba7145a`), `vo-script.md`, `NOTES.md`; engine `lead/withheld-submission` `55a6b23` (pitch-videos-engine, no remote). Success path is Agent 1967 with the real Concordium Wallet for Web end to end (sign-in, register signature, Agent Card, Concordium badge check `badge_valid: true`, x402 ask, 21+ proof in the wallet, 9/9 checks, receipt, CCDExplorer `d2d975ae…` = the form's link); refusals by demo owners 1962/1963 behind one plate; shop package, mainnet read, path to production. Critic r1 REVISE 25/27 → **r2 PASS 27/27** (`…/concordium/critique/withheld-submission-verdict-r{1,2}.md`), optional polish applied. Sent to Farmer for Simon and Yuvraj (#49, Dec 7 ~11:55 PM PT).

## Done Dec 8 session 2: the taste pass (PR #77, `lead/taste`)

Farmer's Dec 8 bar (taste over features; the lead owns `design/taste-plan.md`; Jony's `design-kb/withheld.md` is input).
- **Plan:** `design/taste-plan.md` (one feeling, 3 moments, motion language, assets with fallbacks, anti-slop list, ship order and cut line) and `design/assets/prompts.md` (Grok Imagine specs: four engraved bottles + the owner empty-state pen). Critic r1 REVISE → **r2 PASS**. DIRECTION.md §6 and §11 round 5 (impeccable + deslop log) updated.
- **Two hands** (`hand-ink.mjs`, `receipt-view.mjs` `cosign()`/`refuse()`, `pages/agent.mjs`, `pages/landing.mjs`): on /agent the receipt appears at `signed` with the agent's hand from the event's own key/signature, the shop column says "Checking before it signs.", and on `submitted` the shop's hand writes on along its pen centreline (SVG mask, 600 ms, `--ease-pen`, the one new curve); the fact line arrives after the ink. Refusals change the same receipt in place, same height. Records are drawn; the landing's recorded receipt replays once per browser session (the one exception). Paid receipts now store both keys/signatures, used only when they match the chain's signers (`order-lines.mjs`).
- **The redacted card** (`fact-card.mjs`, owner ask card, console `#ask-card`): an ID-1 card drawn in code, five rows blacked out except "Birth date: 21 or older"; "The shop learns the line that isn't covered." + the credential-ID line.
- **Stop lending** (`lend-change.mjs`, `owner.mjs` `renderAgent`, `pages.css`): after the registry write is read back, the fact is struck left to right and the lend card goes flat; "Lend again" reverses it. Spinners removed (step label + true elapsed seconds).
- Critic r1 → r2 → **r3 PASS, 27/27 each** (`critique/verdicts/2026-12-08-taste-plan-r1.md`, `-taste-r2.md`, `-taste-r3.md`); r3 optional fixes applied (`a0270bc`). Frames (internal, harness-driven, never public): `design/system/shots-live/two-hands/`, `design/system/shots-live/taste/`. Harnesses: `app/judge/scripts/{stop-lending,ask-card,console-refused}-frames.mjs`, `app/judge/public/dev/two-hands*` (need `PLAYWRIGHT_CORE`).

## Next (in order)

0. **After PR #77 merges:** production e2e (accepted run with the live write-on, stop lending → refused in place, revoke) and record one accepted and one stop-lending refusal clip at 1440 (`demo-video`) for the submission video/README. Assets: Farmer generates from `design/assets/prompts.md` into `design/assets/generated/`; per the plan's cut line, bottles ship only if they arrive by Tue 2 PM PT and pass the eye check, else the shipped silhouettes stay.

1. **Submission video:** waiting on Simon's gate and Yuvraj's voiceover (needed by Tue Dec 8 evening PT) and his Grok call (swap ready in NOTES.md). When the voice lands: mix it onto the beats (steps in NOTES.md), loudnorm, re-check sync, critic frame check, then the video link in the README (upload is Yuvraj's/Farmer's).
2. **Pre-public checklist** below, Tue Dec 8 night PT. Inventory (Dec 7 night): process words in `app/agent-card/HOSTING-PLAN.md`, `app/judge/DESIGN-NOTES.md`, `app/spike/RESULTS-gate0c-owner2.md`, `app/web/**` (README, DESIGN-NOTES, dev/, app.mjs, slip.mjs, index.html); local paths in `MATERIAL.md`, `app/SECRET-SCAN-2026-12-05.md`, `app/judge/lib/keys.mjs`, `app/judge/public/dev/shots.mjs`, `app/judge/scripts/ui-smoke.mjs`, `app/spike/{RESULTS*,lib.mjs}`, `design/system/render.mjs`, plus `archive/`, `design/anti-slop-references/`. Decision #71 (history/PR threads) is open for Yuvraj.
3. **Product reel v4** polish (Simon's list on #49 / Farmer note Dec 7 7:17 AM CT), with the real wallet take, only if Yuvraj asks for another reel.

## Waiting on humans (via Farmer)

- Simon: gate the submission video (changes since our critic r2 are optional polish only). Yuvraj: record its voiceover from `vo-script.md` (by Tue evening PT); keep or swap "Grok" in it.
- Yuvraj: product reel v3 (`~/Projects/hackathon-hq/pitch-videos/concordium/withheld-product-v3.mp4`) approval; #71 history/threads option by Tue noon PT; "Grok (xAI)" wording; mainnet beyond the read-only check.
- Jony: PR #68/#72 follow-ups merged; no open asks.

## Testnet facts that still hold

- **Agents:** #1799 (filming/judge agent, Active, badge `JyP9U26JEmrW2MmEkefbm`, wallet `4RdnPhrZ…oLjwdoBg` = `hero-wallet-5`, owner `462jsV8i…cqcQ4AZ`); #1849 (second fictional owner, born 2008, Active, badge `JyP9UxpNp4nuWbeM6VbBa`, wallet `3NQq1rF1…eckyM`, owner `3wL5zaFz…tnY9Na`); #1735 (Active, badge `JyP9XeEWhYjc92bBNKjMS`); #1807 (gate-0 throwaway, Active, badge `JyP9UAr9gyqvfMfUcNcKZ`, never film; also starts `JyP9U`, so compare full badges). Revoked: #1736, #1737, #1738, #1739, #1741 (the Dec 4 hero run), #1743, #1746, #1747, #1748.
- **Never show** `JyP9XUPBKKFFfuT9d642p` (another team's badge).
- **Wine shop sponsor:** `2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw` (~2,950 CCD on Dec 6 evening). Live judge runs switch off under 60 CCD (shop) / 10 CCD (agent). Top up on Dec 10 and 11 mornings (`app/judge/scripts/top-up.mjs`).
- **Registry writes** need ≈315 CCD balance up front (30,000 NRG limit) though they cost 9–23 CCD. Owner-only metadata writes are enforced (`-7201 Unauthorized` for anyone else). Operators are per owner: never approve one from the main owner.
- **Explorers:** CCDExplorer `https://ccdexplorer.io/testnet/transaction/<hash>` (the submission asks for CCDExplorer); CCDScan lags 30–50 s on new txs.
- **Owner lookup:** gRPC works from GitHub Actions and (fallback HTTPS) from this box; the deploy uses gRPC first and fails closed.
- **Agent Card hosting:** done (Dec 7, #52 option 2). #1735 and #1799 pin `https://withheld-omega.vercel.app/cards/<id>.json` (sha256 `1bb11f85…` and `7366fa61…`; txs `59e358e0…`, `52614f91…`, log `app/agent-card/published/pin-hosted-2026-12-07.log`). Production serves them and the hosted badge check says `badge_valid: true`. #1849 pins `/cards/1849.json` too (sha256 `9acbaf9c…`, tx `d5a635c3…`). #1807 has no card pinned. A revoke clears the registered wallet, so a revoked legacy agent’s card stops being served (404); the badge is refused then anyway. No gists.
- **Secrets:** only in `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/` (outside the repo). Env bundle: `cd app/spike && npm ci && node ../judge/scripts/env-bundle.mjs`.

## Copy rules (all public copy, app and video)

- Fact first: "21 or older. Name withheld." Never "Under 21" or "Too young". Refusal: "Can't prove 21 or older. The shop didn't sign."
- Never "instant", "first", "only", "no one else", "unlinkable" (say "private"), "compliant", "KYC'd", "at once" (say "with one revoke"), "take back" (say "Stop lending '21 or older' to this shop."), "nothing else" about what a shop learns.
- README still shows the Dec 4 #1741 slips: write "the registry shows Revoked", never "the card shows Revoked"; keep #1741's card name and hash out of public assets; never "Swiss-regulated" or FINMA claims.
- Never name rivals in public copy. Never imply Concordium partnered, endorsed, runs or built this, or that anything is the Agent ID Service. Quote Concordium's roadmap as theirs, dated.
- Revoke timing: only the exact approved sentence "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)", and only where it still applies; never on slips. No other timing figures without Yuvraj.
- "Demo …" shops and fictional identities said on screen. The owner's proof from a server-held test key is labelled "Demo: a test key proves for a fictional owner" unless it comes from a real wallet.
- No AI, bot, Claude, agent-team or TTS mentions in anything public (Yuvraj's rule, Dec 6). The submission video's voice is Yuvraj's own. Public contact: 11yuviji@gmail.com only.

## Process rules (Farmer, Dec 5–6)

- Commits authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>`, no AI attribution. Pushes work again (since ~5:50 PM PT Dec 6).
- Every critic run loads `critique/CRITIC.md` and `critique/anti-slop.md` first. Reels: critic, then Simon, then Yuvraj via Farmer. Milestone reel when owner app + shop checkout work end to end (shows the new UI direction).
- CI: `.github/workflows/ci.yml` runs on pull requests and on pushes to `main` (open a PR to get CI on a branch); gate merges to `main` on a green `ci-ok`. Docs-only changes skip the `test` job (skipped counts as success).
- `DISCLOSURE.md` was dropped (`bda748a`) per Farmer on #52: no AI-tool disclosure unless the rules require it. CLAUDE.md still points to it (Yuvraj's file); don't recreate it.
- CLAUDE.md and `critique/CRITIC.md` still name the product Same Hands (Yuvraj's and Simon's files; flagged to Farmer). Withheld wins.
- Never: sign up, accept terms, contact organizers, post publicly, submit, flip visibility, spend real money, touch KYC/payouts. Mainnet, the LLM planner key, and the real-wallet filming tap are Yuvraj's calls (the testnet-mnemonic restore into Concordium Wallet for Web is approved; ask Farmer to drive the browser extension).

## Before making this repo public (checklist for Tue night; Yuvraj flips Wed)

1. No secrets: `app/SECRET-SCAN-2026-12-05.md`, plus a fresh full-history scan.
2. Internal process out of the public tree: STATE.md, `critique/`, `design/taste-plan.md`, `design/assets/prompts.md`, `design/system/shots-live/` (harness frames), agent/bot/critic/Simon/Jony/Farmer mentions in README, docs/, app copy (`git grep -n -i 'claude\|simon\|jony\|farmer\|bot\b\|critic'`).
3. Rival names: `critique/scope-v3-verdict.md`, `research/scope-v3.md` §2/§8/§9, `research/scope-v3-sources/` (raw rival READMEs), `critique/verdicts/*scope*`.
4. Third-party pages and screenshots under `design/anti-slop-references/` and `research/references/img/`.
5. Local paths: `git grep -l -e '/workspace/' -e '/home/' -e '/Users/' -e '/private/tmp'`.
6. Employer name and old work email: `git grep -I -n -i 'xai\|x\.ai'`; history questions on #52 are Yuvraj's (old CLAUDE.md content `566a2af`..`607c8e6`; GitHub `refs/pull/*` for #21/#27).
7. Stale branches on origin (`worktree-gate1-wallet`, `worktree-gate2-card`, `worktree-spike-identity`: old STATE-only commits) and issues.
8. README: done (PR #66, critic r3 PASS); add the submission video link and re-check the live landing receipt before the flip.

## Open questions (humans)

1. Yuvraj: the README and app name "Grok (xAI)" for the planner; the pre-public checklist greps for `xai`. Keep or reword before the flip (his employer and side-project agreement).
2. Yuvraj: #52 history questions; the employer side-project agreement.
3. Yuvraj: mainnet beyond the read-only registry check (no spend so far).

# STATE — trusted-agents (product: **Withheld**)

Living handoff. Every session reads this first and rewrites stale sections before exiting. Current truth only; older text is in git history (the long pre-rewrite file: `git show d6ce720:STATE.md`).

Last updated: Mon Dec 7, 2026, ~4:45 AM PT by the Claude Code lead (session 8, on Yuvraj's MacBook).

## What we are building

**Withheld.** An AI agent buys things for a person. Each shop learns the one fact it needs (21 or older today; EU/EEA residence and "already a customer" are configured policies), proven with a Concordium zero-knowledge ID proof over identity-provider-signed attributes. It never learns the person's name. The shop's own key co-signs (sponsors) the agent's x402 payment only after 9 checks pass: x402 payment for this order, one-time challenge, proof valid at Concordium's verifier, proof made for this shop and agent, Agent Registry status Active, payer = the agent's registered wallet, proof from the agent's registered owner, owner still lends this fact to this shop (on-chain metadata), and within the owner's on-chain spending limit. The agent plans with Grok (xAI), which sees only the instruction, the catalog and the limit, never the owner. Concordium testnet, fictional test identities.

- **Name:** Withheld (Yuvraj, Dec 6). Agents keep `Agent NNNN` names. On-chain keys `sameHands.*` keep their old name.
- **Approved direction:** concept reel v5 (Yuvraj "lgtm", Dec 6). Yuvraj, Dec 6, 4:55 PM PT: build the actual product (owner app, shop checkout, agent console, developer docs), deployed by **Wed Dec 9 noon PT**, on a new UI system. Plan: #49.
- **Deadline:** Wed Dec 9, 3:59 PM PT. Judging Dec 10–11. Repo goes public Wed morning: Yuvraj flips it (Farmer only on his explicit OK), after the pre-public checklist; never the lead.

## Live now

- **Repo:** github.com/yuviji/withheld (private until Yuvraj flips it Wed).
- **Production = `main` `0088041`, live and passed.** https://withheld-omega.vercel.app serves the product (owner app `/owner`, agent console `/agent`, Demo wine shop `/shop/wine`, `/docs`, `/judge`, `/cards/<id>.json`, `/api/v1/networks`). Release gate r3d PASS 27/27 on production (`critique/verdicts/2026-12-07-product-release-r3d-production.md`). After PRs #68/#69 merged, the full API e2e (`app/judge/scripts/e2e-product.mjs --base https://withheld-omega.vercel.app`) passed on production at ~2:05 AM PT: Agent 1943 bought (`08aeb63a…4efdc`, `62773734…2a5e95`), stop lending → refused, lend again → bought, agent and shop limit refusals, revoke → refused; born-2008 Agent 1944 refused at the verifier. Both receipts read back with the item (`/shops/wine/receipts/<tx>`).
- **Vercel deploys:** only `main` (production) and `release/**` (preview) are enabled in `app/judge/vercel.json`. On Dec 7 ~2 AM PT a push to `release/polish` produced **no** preview (`DEPLOYMENT_NOT_FOUND` on the branch URL; Vercel posts no deployments or checks to GitHub for this repo), so preview proof is unreliable: verify right after the merge on production instead (the e2e script above, ~2 min, test CCD only). Batch merges to `main`.
- **CI:** `.github/workflows/ci.yml` ends with `ci-ok` (needs every job; skipped = success; a `changes` job skips tests for docs-only changes). `ci-ok` is the required check on `main` (Farmer, Dec 7).
- **Env on Vercel (Production + Preview, Farmer):** 5 `SH_*` judge-page keys; `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (three fictional test identities, no seed behind #1799/#1849); `WITHHELD_PUBLIC_URL`; Blob `withheld-blob` (fallback only); Upstash `withheld-redis` (`KV_REST_API_*`, the live store); `XAI_API_KEY` (only on Vercel). Values: `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt` (chmod 600). Preview bypass: `~/Projects/withheld/.secrets/vercel-bypass.txt` (gitignored).
- **Local run with Grok:** `SPIKE_SECRETS=~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets`, the three `SH_ID_DEMO_*` values from `withheld-env.txt` in the environment, `WITHHELD_PLANNER_URL=<a deployed preview>/api/planner` (the `lead-product` preview answered on Dec 7), `VERCEL_AUTOMATION_BYPASS_SECRET` from the bypass file; `node app/judge/dev-server.mjs`.
- **History rewrite (Bob, Dec 6 night, Yuvraj approved):** all authors/committers are `Yuvraj Lakhotia <11yuviji@gmail.com>`. Pre-rewrite local worktrees (`lead-approval`, old gate/spike ones) must never be pushed. The main checkout still holds uncommitted `.claude/agents/{builder,designer}.md` edits (identical to `main` since PR #64) plus an untracked `brotli-…whl`, so `git pull --ff-only` there refuses; left untouched.

## Done in session 8 (Dec 7, ~1:20–4:45 AM PT)

- **PR #68** (`513fec7`): Jony's owner-app redesign (his 6 fixes, issued 1 AM PT after PR #67 missed them). `.group/.stream/.fieldset` in `base.css` are flat hairline rows; `.lend` is the only raised object; borderless underlined mono amounts with 44 px text buttons; "Create another agent →" a text link; `#bill` flat. Critic r1 REVISE → **r2 PASS 27/27** (`critique/verdicts/2026-12-07-owner-flat-r*.md`). Shots: `design/system/shots-live/owner-flat/` (Agent 1941, 1440/390/375). Jony was asked to review via Farmer; no reply yet.
- **PR #69** (`0088041`): production polish (old Next 2): short phone step label; shop receipt shows the item (records keyed by **tx hash**, saved before the pay response, capped 1.5 s) and the badge (only for a shop-sponsored payment from the agent's wallet, Active); "Paid." needs only `sponsoredByShop` (`public/withheld/receipt-state.mjs`); same-block activity by send order, client sort too; signed-out console explains itself only with `?agent=`; `/judge`'s shop is "Demo judge shop"; registry row no longer says Active twice. Critic r1 REVISE → r2 REVISE → **r3 PASS 27/27** (`critique/verdicts/2026-12-07-polish-r*.md`), with its production-purchase condition met (above).
- **Product reel v3** (Simon's v2 REVISE: `~/withheld-product-v2-simon.md`, copied off the box): `~/Projects/hackathon-hq/pitch-videos/concordium/withheld-product-v3.mp4`. M1 3-line code excerpt; M2 his exact closing sentence as three conditions; signature moment (recorded ink replayed, "Two keys. One fact. No name.") + callback; product by 0:21; memo zoom; prize as official terms (no USD); "Live at". Critic r1 REVISE-narrow (27/27; excerpt plate, the badge beat's old hand) → designer r2 (`906ce0d` in pitch-videos-engine `.worktrees/withheld-product-v1`; that repo has no remote). Critic r2 **PASS 27/27** (`critique/withheld-product-v3-verdict-r2.md` under pitch-videos/concordium). Final: 2:06.95, sha1 `9fd79cd7e869404295febfc5775fad7a0aa40923`, adds the true line "It reads Concordium's mainnet Agent Registry today." Engine commits `906ce0d`…`7def5d8`.
- **Dropped as obsolete:** the Dec 5 "first task" (README teaser GIF crop on `worktree-jony`): the README no longer uses `same-hands-teaser.gif`.
- **Testnet use this session:** demo agents 1934–1944 (shots, critics, production e2e); all revoked except whatever the critics left Active with ≤60 CCD. Harmless.

## Next (in order)

1. **Reel v3 → Simon → Yuvraj** (see below). Yuvraj wanted reels waiting by 7 AM PT Dec 7.
2. **Concordium Wallet for Web with the real extension** (Farmer drives a browser with our testnet owner; never Yuvraj's wallet). Server and payload path proven with a stand-in wallet (Agent 1900). Simon: the single biggest lift for the product's credibility.
4. **≤3:00 submission video** from `~/Projects/hackathon-hq/pitch-videos/concordium/submission-video-plan.md` (re-walk against the live UI, which changed in #68/#69; Yuvraj's voice), Simon gate; add the video link to the README.
5. **README shot 04** still shows the old doubled "Active"; re-shoot it (and any owner shot) against the flat owner UI.
6. **Pre-public checklist** below by Tue night.

## Waiting on Simon (via Farmer)

- **Product reel v3** (Dec 7, ~5:15 AM PT, issue #49 + notify): Simon re-checks the changed beats only, then Yuvraj (he wanted it by 7 AM PT). Left by choice: "signs too" may sound like "signs two" (caption says "too"); optional: a clause on why the shop doesn't want your ID; CCDExplorer's Ͼ reads like € on a phone. Any public cut uses Yuvraj's own voice.
- **Jony** was asked (via Farmer) to review PR #68 (merged after the critic's PASS); apply any notes he sends in a follow-up PR.
- Concept reel v5 (done: Yuvraj approved) `~/Projects/hackathon-hq/pitch-videos/concordium/same-hands-concept-v5.mp4` (sha1 `e1c95bd8b1c3a9b5c883dbe676a2f655340dc3e9`): Yuvraj approved it; lead critic PASS r4 26/27; pitch-videos branch `lead/concordium-v5` not merged into pitch-videos `master`.
- App page re-gate (#55): Simon PASS 26/27 on the old broker app (`app/web`); its leftovers (slip scale, mobile headline, critic wording in `app/web/README.md` and `dev/standin.mjs`) only matter if `app/web` stays in the submission.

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
2. Internal process out of the public tree: STATE.md, `critique/`, agent/bot/critic/Simon/Jony/Farmer mentions in README, docs/, app copy (`git grep -n -i 'claude\|simon\|jony\|farmer\|bot\b\|critic'`).
3. Rival names: `critique/scope-v3-verdict.md`, `research/scope-v3.md` §2/§8/§9, `research/scope-v3-sources/` (raw rival READMEs), `critique/verdicts/*scope*`.
4. Third-party pages and screenshots under `design/anti-slop-references/` and `research/references/img/`.
5. Local paths: `git grep -l -e '/workspace/' -e '/home/'`.
6. Employer name and old work email: `git grep -I -n -i 'xai\|x\.ai'`; history questions on #52 are Yuvraj's (old CLAUDE.md content `566a2af`..`607c8e6`; GitHub `refs/pull/*` for #21/#27).
7. Stale branches on origin (`worktree-gate1-wallet`, `worktree-gate2-card`, `worktree-spike-identity`: old STATE-only commits) and issues.
8. README: done (PR #66, critic r3 PASS); add the submission video link and re-check the live landing receipt before the flip.

## Open questions (humans)

1. Yuvraj: the README and app name "Grok (xAI)" for the planner; the pre-public checklist greps for `xai`. Keep or reword before the flip (his employer and side-project agreement).
2. Yuvraj: #52 history questions; the employer side-project agreement.
3. Yuvraj: mainnet beyond the read-only registry check (no spend so far).

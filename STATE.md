# STATE — trusted-agents (product: **Withheld**)

Living handoff. Every session reads this first and rewrites stale sections before exiting. Current truth only; older text is in git history (the long pre-rewrite file: `git show d6ce720:STATE.md`).

Last updated: Mon Dec 7, 2026, ~1:20 AM PT by the Claude Code lead (session 7, on Yuvraj's MacBook).

## What we are building

**Withheld.** An AI agent buys things for a person. Each shop learns the one fact it needs (21 or older today; EU/EEA residence and "already a customer" are configured policies), proven with a Concordium zero-knowledge ID proof over identity-provider-signed attributes. It never learns the person's name. The shop's own key co-signs (sponsors) the agent's x402 payment only after 9 checks pass: x402 payment for this order, one-time challenge, proof valid at Concordium's verifier, proof made for this shop and agent, Agent Registry status Active, payer = the agent's registered wallet, proof from the agent's registered owner, owner still lends this fact to this shop (on-chain metadata), and within the owner's on-chain spending limit. The agent plans with Grok (xAI), which sees only the instruction, the catalog and the limit, never the owner. Concordium testnet, fictional test identities.

- **Name:** Withheld (Yuvraj, Dec 6). Agents keep `Agent NNNN` names. On-chain keys `sameHands.*` keep their old name.
- **Approved direction:** concept reel v5 (Yuvraj "lgtm", Dec 6). Yuvraj, Dec 6, 4:55 PM PT: build the actual product (owner app, shop checkout, agent console, developer docs), deployed by **Wed Dec 9 noon PT**, on a new UI system. Plan: #49.
- **Deadline:** Wed Dec 9, 3:59 PM PT. Judging Dec 10–11. Repo goes public Wed morning: Yuvraj flips it (Farmer only on his explicit OK), after the pre-public checklist; never the lead.

## Live now

- **Repo:** github.com/yuviji/withheld (private until Yuvraj flips it Wed).
- **Production = `main`, live and passed.** https://withheld-omega.vercel.app serves the product (owner app `/owner`, agent console `/agent`, Demo wine shop `/shop/wine`, `/docs`, `/judge`, `/cards/<id>.json`, `/api/v1/networks`). Release gate r3 on production: r3 REVISE-narrow → r3b/r3c fixes (PR #67, `c36654b`) → **r3d PASS 27/27 on production** (`critique/verdicts/2026-12-07-product-release-r3d-production.md`): demo owner ~15 s (was 64 s), Grok planning, same agent hand on every surface (key read over gRPC from Vercel), sponsored payment `bbf25cb7…cfe0d`.
- **Vercel deploys:** only `main` (production) and `release/**` (preview) build (`app/judge/vercel.json` `git.deploymentEnabled` with a `"**": false` catch-all; Vercel: a branch matching any `true` key deploys). The Hobby daily deploy cap refused `863c03d` and `d02056d` early Dec 7; it cleared by ~12:45 AM PT. Batch merges to `main`.
- **CI:** `.github/workflows/ci.yml` ends with `ci-ok` (needs every job; skipped = success; a `changes` job skips tests for docs-only changes). First green on main: https://github.com/yuviji/withheld/actions/runs/47775835827. Farmer asked to make it a required check (#49).
- **Env on Vercel (Production + Preview, Farmer):** 5 `SH_*` judge-page keys; `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (three fictional test identities, no seed behind #1799/#1849); `WITHHELD_PUBLIC_URL`; Blob `withheld-blob` (fallback only); Upstash `withheld-redis` (`KV_REST_API_*`, the live store); `XAI_API_KEY` (only on Vercel). Values: `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt` (chmod 600). Preview bypass: `~/Projects/withheld/.secrets/vercel-bypass.txt` (gitignored).
- **Local run with Grok:** `SPIKE_SECRETS=~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets`, the three `SH_ID_DEMO_*` values from `withheld-env.txt` in the environment, `WITHHELD_PLANNER_URL=<a deployed preview>/api/planner` (the `lead-product` preview answered on Dec 7), `VERCEL_AUTOMATION_BYPASS_SECRET` from the bypass file; `node app/judge/dev-server.mjs`.
- **History rewrite (Bob, Dec 6 night, Yuvraj approved):** all authors/committers are `Yuvraj Lakhotia <11yuviji@gmail.com>`. Pre-rewrite local worktrees (`lead-approval`, old gate/spike ones) must never be pushed. The main checkout holds someone else's uncommitted `.claude/agents/{builder,designer}.md` edits (same content now on `main` via PR #64), so `git pull --ff-only` there refuses; left untouched.

## Done in session 7 (Dec 7, ~12 AM–1:20 AM PT)

- **PR #64** (`863c03d`): `ci-ok` required-check job; builder.md sonnet/high, designer.md effort medium; critic.md already in sync with claude-leads.
- **PR #65** (`d02056d`): read-only mainnet registry check. `createShop({ network: 'mainnet' })`; `GET /api/v1/networks` reads both registries live through the hosted Agent Registry MCP (mainnet CIS-8004 `<10082,0>`, 5,820 agents on Dec 7; testnet `<12802,0>`). No key, no transaction. Mainnet agent #0's URI is an XSS payload, so no agent text is passed on.
- **PR #67** (`c36654b`): release r3 fixes: owner-creation progress on the button (wraps on phones, retry carried into the label), one hand per agent from its on-chain key (`packages/withheld-shop/src/account-key.mjs`, gRPC only; no hand rather than a wrong one), activity newest first, 2-decimal balances and fees, signed-out shop links to the Owner app, one focus ring, 44 px phone nav, docs install line, checks-ran count against 9, internal names out of public docs. Verdicts r3, r3b, r3c in `critique/verdicts/`.
- **PR #66** (this PR): README rewritten for the product (critic r1 REVISE → r2 REVISE → **r3 PASS 27/27**, `critique/verdicts/2026-12-07-readme-r*.md`). Curated 2x shots in `design/readme/` (01-receipt = Agent 1926's purchase `6725b25e…`, also now the landing's recorded receipt so the shop signs in one hand everywhere; 02/04 pair; 03 pair; 05-bought.gif from the product reel), testnet table on CCDExplorer, components incl. the registry MCP, path to production (fee economics sourced, sponsor-key safety, mainnet read-only).
- **Testnet use this session:** demo agents 1918–1933 (critic, builder and shot runs). Agent 1932 stays Active with 60 CCD (its demo session was closed); harmless.

## Next (in order)

1. **After this merge deploys:** confirm production `/` shows Agent 1926's receipt (README r3 condition before the flip).
2. **Polish from r3d (production) and README r3:** phone busy label shown twice (short label under 700 px); shop receipt page lacks the item row and badge (look the order up from the memo); same-block activity order random (tie-break by send order); signed-out console says why after a new tab; `/judge`'s shop is also named "Demo wine shop" with a different key (rename e.g. "Demo wine shop (judge page)"); "Agent Registry: Active" repeats "Active".
3. **Concordium Wallet for Web with the real extension** (Farmer drives a browser with our testnet owner; never Yuvraj's wallet). Server and payload path proven with a stand-in wallet (Agent 1900).
4. **Agent Card re-pin** of #1735/#1799 to `/cards/…` (#52; option 2, Vercel hosting). `/cards/<id>.json` works on production for product agents.
5. **≤3:00 submission video** from `~/Projects/hackathon-hq/pitch-videos/concordium/submission-video-plan.md` (re-walk against the live UI; Yuvraj's voice), Simon gate; add the video link to the README.
6. **Pre-public checklist** below by Tue night.

## Waiting on Simon (via Farmer)

- Concept reel v5 (done: Yuvraj approved) `~/Projects/hackathon-hq/pitch-videos/concordium/same-hands-concept-v5.mp4` (sha1 `e1c95bd8b1c3a9b5c883dbe676a2f655340dc3e9`): Yuvraj approved it; lead critic PASS r4 26/27; pitch-videos branch `lead/concordium-v5` not merged into pitch-videos `master`.
- App page re-gate (#55): Simon PASS 26/27 on the old broker app (`app/web`); its leftovers (slip scale, mobile headline, critic wording in `app/web/README.md` and `dev/standin.mjs`) only matter if `app/web` stays in the submission.

## Testnet facts that still hold

- **Agents:** #1799 (filming/judge agent, Active, badge `JyP9U26JEmrW2MmEkefbm`, wallet `4RdnPhrZ…oLjwdoBg` = `hero-wallet-5`, owner `462jsV8i…cqcQ4AZ`); #1849 (second fictional owner, born 2008, Active, badge `JyP9UxpNp4nuWbeM6VbBa`, wallet `3NQq1rF1…eckyM`, owner `3wL5zaFz…tnY9Na`); #1735 (Active, badge `JyP9XeEWhYjc92bBNKjMS`); #1807 (gate-0 throwaway, Active, badge `JyP9UAr9gyqvfMfUcNcKZ`, never film; also starts `JyP9U`, so compare full badges). Revoked: #1736, #1737, #1738, #1739, #1741 (the Dec 4 hero run), #1743, #1746, #1747, #1748.
- **Never show** `JyP9XUPBKKFFfuT9d642p` (another team's badge).
- **Wine shop sponsor:** `2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw` (~2,950 CCD on Dec 6 evening). Live judge runs switch off under 60 CCD (shop) / 10 CCD (agent). Top up on Dec 10 and 11 mornings (`app/judge/scripts/top-up.mjs`).
- **Registry writes** need ≈315 CCD balance up front (30,000 NRG limit) though they cost 9–23 CCD. Owner-only metadata writes are enforced (`-7201 Unauthorized` for anyone else). Operators are per owner: never approve one from the main owner.
- **Explorers:** CCDExplorer `https://ccdexplorer.io/testnet/transaction/<hash>` (the submission asks for CCDExplorer); CCDScan lags 30–50 s on new txs.
- **Owner lookup:** gRPC works from GitHub Actions and (fallback HTTPS) from this box; the deploy uses gRPC first and fails closed.
- **Agent Card hosting:** decided (Farmer, Dec 6): cards move to the Vercel deploy at `/cards/...`, then #1735/#1799 get re-pinned after dry runs, then #52 closes. No gists.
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

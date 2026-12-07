# STATE — trusted-agents (product: **Withheld**)

Living handoff. Every session reads this first and rewrites stale sections before exiting. Current truth only; older text is in git history (the long pre-rewrite file: `git show d6ce720:STATE.md`).

Last updated: Mon Dec 7, 2026, ~2:00 AM PT by the Claude Code lead (session 6, finished on Yuvraj's MacBook).

## What we are building

**Withheld.** An AI agent buys things for a person. Each shop learns the one fact it needs (21 or older today; EU/EEA residence and "already a customer" are configured policies), proven with a Concordium zero-knowledge ID proof over identity-provider-signed attributes. It never learns the person's name. The shop's own key co-signs (sponsors) the agent's x402 payment only after 9 checks pass: x402 payment for this order, one-time challenge, proof valid at Concordium's verifier, proof made for this shop and agent, Agent Registry status Active, payer = the agent's registered wallet, proof from the agent's registered owner, owner still lends this fact to this shop (on-chain metadata), and within the owner's on-chain spending limit. The agent plans with Grok (xAI), which sees only the instruction, the catalog and the limit, never the owner. Concordium testnet, fictional test identities.

- **Name:** Withheld (Yuvraj, Dec 6). Agents keep `Agent NNNN` names. On-chain keys `sameHands.*` keep their old name.
- **Approved direction:** concept reel v5 (Yuvraj "lgtm", Dec 6). Yuvraj, Dec 6, 4:55 PM PT: build the actual product (owner app, shop checkout, agent console, developer docs), deployed by **Wed Dec 9 noon PT**, on a new UI system. Plan: #49.
- **Deadline:** Wed Dec 9, 3:59 PM PT. Judging Dec 10–11. Repo goes public Wed morning: Yuvraj flips it (Farmer only on his explicit OK), after the pre-public checklist; never the lead.

## Live now

- **Repo:** github.com/yuviji/withheld (renamed from trusted-agents; private until Yuvraj flips it Wed).
- **`main` = the product** (`65cd52d`, PR #62 merged Dec 7, ~12:55 AM PT): owner app, agent console (Grok planner), Demo wine shop checkout, receipts, docs, old judge page at `/judge`. CI green.
- **Production is NOT on `main` yet:** https://withheld-omega.vercel.app still serves the old judge page (healthy). Vercel refused the build of `65cd52d`: "Deployment rate limited — retry in 24 hours" (Hobby team daily cap, shared with every linked repo). Farmer was asked on #49 to redeploy `main` when the quota clears. Since `86194e1`, `vercel.json` `git.deploymentEnabled` stops `lead/**`, `worktree-*`, `simon/**`, `jony/**` pushes from building; preview a change by pushing to `release/<name>`.
- **First thing next session:** once production serves `/owner` (200), run the release gate r3 check (critic, 10 min): landing, one full demo-owner run, a revoked receipt, `/judge` plus one Agent 1849 refusal, `/api/state`, `/api/planner` unsigned → 401. Rollback target if broken: the previous production deployment (ask Farmer).
- **Env on Vercel (Production + Preview, Farmer):** 5 `SH_*` judge-page keys; `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (three fresh fictional test identities, no seed behind #1799/#1849); `WITHHELD_PUBLIC_URL`; Blob `withheld-blob` (fallback only); Upstash `withheld-redis` (`KV_REST_API_*`, the live store); `XAI_API_KEY` (only on Vercel). Values: `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt` (chmod 600). Preview bypass: `~/Projects/withheld/.secrets/vercel-bypass.txt` (gitignored).
- **Local run with Grok:** `SPIKE_SECRETS=~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets`, the three `SH_ID_DEMO_*` values from `withheld-env.txt` in the environment, `WITHHELD_PLANNER_URL=<a deployed preview>/api/planner`, `VERCEL_AUTOMATION_BYPASS_SECRET` from the bypass file; `node app/judge/dev-server.mjs`.
- **History rewrite (Bob, Dec 6 night, Yuvraj approved):** all authors/committers are `Yuvraj Lakhotia <11yuviji@gmail.com>`; every hash changed (old main tip `68b40c3`). Pre-rewrite local worktrees (`lead-approval`, old gate/spike ones, `/tmp/ta-hero-fixes`) must never be pushed. Worktrees `lead-product`, `lead-ui`, `lead-ui-style` hold someone else's uncommitted `.claude/agents/{builder,designer}.md` edits (model sonnet, effort high); left untouched.

## Done in session 6 (Dec 6–7)

- **PR #60:** rename to Withheld, CI, STATE rewrite, production 500 fix (`.vercelignore` anchoring).
- **PR #61:** design system `design/system/` (critic r2 PASS 26/27).
- **PR #62:** the product. Backend `app/judge/lib/product/*`, `api/product.mjs`, `api/planner.py` (xai-sdk, HMAC-guarded, daily caps, 24 h cache in Redis, rule-based fallback; sees only instruction, catalog, limit), `packages/withheld-shop/` (middleware, 9 checks, sealed HMAC tokens, Redis/Blob/file stores, write budget, caps, paused-demo 503 → `/judge`). Contract `app/judge/ARCHITECTURE.md`, deploy `DEPLOY.md`, evidence `E2E-RESULTS.md` (Vercel preview 14/14 with Grok and Redis), `UI-SMOKE.md`, `design/system/shots-live/`, `DESIGN-NOTES.md` "Product pages (Dec 7)". Core critic r1→r3; release gate r1 FAIL (C1) → r2 27/27 on renders (`critique/verdicts/2026-12-07-product-release-r1.md`; r3 = live check after deploy).
- **Product reel** `~/Projects/hackathon-hq/pitch-videos/concordium/withheld-product-v2.mp4` (2:02.6; real testnet recordings, Grok planning; critic r1 FAIL → r2 PASS 26/27, `critique/withheld-product-v2-verdict-r2.md` there). Sent to Farmer for Simon, then Yuvraj (#49). Source: pitch-videos-engine branch `lead/withheld-product-v1` (unmerged). Queued polish for the next cut: Grok beat before the tap, why-line wording, a signature draw-on; public cuts need Yuvraj's voice and the live URL.
- **Testnet (product):** treasury `35pmwttfT6Sf8k75g3rSCbetCzZRmpyHJj4XQwRXJjFFxkTqec`, product sponsor `2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1` (~20,000 CCD, 50 CCD floor). Demo identities ~190 accounts each left; 40-account reserve (`WITHHELD_ACCOUNT_RESERVE`). Agents 1859–1917 are demo/test agents from e2e, UI smoke, critic and reel runs.
- **Submission video plan:** `~/Projects/hackathon-hq/pitch-videos/concordium/submission-video-plan.md` (re-walk against the real UI before filming).

## Next (in order)

1. Production deploy of `main` (Farmer, after the quota) → release gate r3 on the live URL → fix anything → milestone to Farmer.
2. Concordium Wallet for Web with the real extension (Farmer drives a browser with our testnet owner; never Yuvraj's wallet). The server and payload path is proven with a stand-in wallet (Agent 1900).
3. README rewrite: Withheld pitch with a "vs. badge gates" line (no rival names), real screenshots from `design/system/shots-live/`, CCDExplorer links (sponsored transaction), Concordium components list, path to production; read-only mainnet registry check (approved, no spend); Agent Card re-pin of #1735/#1799 to `/cards/…` (#52).
4. ≤3:00 submission cut from the plan (Yuvraj's voice), Simon gate; pre-public checklist below by Tue night.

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
- CI: `.github/workflows/ci.yml` runs on pull requests and on pushes to `main` (open a PR to get CI on a branch); gate merges to `main` on green. Docs-only PRs get no `test` check by design. `main` has no branch protection.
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
8. README: Withheld pitch, live URL, real screenshots, CCDExplorer links, path to production, Concordium components list.

## Open questions (humans)

2. Farmer: a Vercel Blob store for refusals and pending proof requests (request comes with the product core).
3. Yuvraj: agent planner rule-based (recommended) or an LLM key with a cost cap.
4. Yuvraj: mainnet (recommend a read-only mainnet registry check, no spend).
5. Yuvraj: #52 history questions; the employer side-project agreement.

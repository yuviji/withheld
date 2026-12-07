# STATE — trusted-agents (product: **Withheld**)

Living handoff. Every session reads this first and rewrites stale sections before exiting. Current truth only; older text is in git history (the long pre-rewrite file: `git show d6ce720:STATE.md`).

Last updated: Sun Dec 6, 2026, ~6:45 PM PT by the Claude Code lead (session 6).

## What we are building

**Withheld.** An AI agent buys things for a person. Each shop learns the one fact it needs (21 or older; lives in the EU/EEA; already a customer of this broker), proven with a Concordium zero-knowledge ID proof over identity-provider-signed attributes. It never learns the person's name. The shop's own key co-signs (sponsors) the agent's x402 payment only after every check passes: the proof is valid for this shop's one-time challenge, it comes from the agent's registered owner, the agent is Active in the Agent Registry (ERC-8004 Agent Card), the payer is the agent's registered wallet, the owner still lends this fact to this shop (on chain), and the payment fits the owner's limit (the limit check is being built on `lead/product`; nothing on `main` checks a limit yet). Revoke is one action, not the headline. Concordium testnet, testnet test identities.

- **Name:** Withheld (Yuvraj, Dec 6, 3:29 PM PT). It replaces "Same Hands" and "Name Withheld". Agents keep their `Agent NNNN` names. The on-chain metadata key `sameHands.consent.wine` keeps its old name (it's on chain).
- **Approved direction:** concept reel v5 (Yuvraj "lgtm", Dec 6, 1:33 PM PT), scope `research/scope-v3.md` (A re-cut). The old Swiss-broker deposit pivot, the kill-switch hero and scope B′ are all dropped.
- **Yuvraj, Dec 6, 4:55 PM PT:** the live judge page is "a slideshow". Build the actual product, deployed by **Wed Dec 9 noon PT**: (1) owner app, (2) real shop checkout, (3) the agent a judge instructs, (4) developer surface (middleware + docs). A **UI revamp** to one new system; the pink slip survives only as the receipt. Plan and sizing: issue #49 (retitled), comment of Dec 6, ~6:20 PM PT.
- **Deadline:** Wed Dec 9, 3:59 PM PT (23:59 UTC). Internal target: noon PT. Judging Dec 10–11. Repo goes public Wed morning: Yuvraj flips it (Farmer only on his explicit OK), after the pre-public checklist; never the lead.

## Live now

- **Deploy:** https://withheld-omega.vercel.app (Vercel project `withheld`, team `yuvijis-projects`, root `app/judge`, Node 22, 5 Sensitive env vars `SH_OWNER_PROOF`, `SH_OWNER2_PROOF`, `SH_AGENT_1799_KEY`, `SH_AGENT_1849_KEY`, `SH_SHOP_WINE_KEY`). **Git-linked since ~6 PM PT Dec 6:** production follows `main`; PR previews sit behind Vercel Authentication. **Production broke on the first Git deploy** (`main` `d6ce720`, 02:00 UTC Dec 7): `/api/state` → `500 FUNCTION_INVOCATION_FAILED`. Escalated as blocked on #49. Production answered 200 `live:true` again by 02:24 UTC (rollback asked for; Farmer hasn't confirmed what restored it). Cause fixed in `9dc180b` (an unanchored `fixtures/` in `app/judge/.vercelignore` dropped `app/cosigner/fixtures/`, which the functions read at import). Merging PR #60 redeploys `main`: check `/api/state` 200 `live:true`, a 1849 refusal and a 1799 acceptance, `/dev/fixture-server.mjs` 404; on any failure ask Farmer to roll back to `dpl_4yfTb31E1NHZBuFkMTCPXBPPfPHL`.
- **Judge page** (`app/judge/`, critic PASS r2 27/27): Agent 1799 pays 1.00 CCD to the Demo wine shop with a 21+ proof and live registry checks, and the shop sponsors the x402 payment; Agent 1849 (owner born 2008) is refused at the verifier. A consent row is recorded. First accepted payment carrying proof + registry checks + sponsored x402: `39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5` (Dec 6, 3:20 PM PT).

## In progress (session 6)

- **`lead/rename` (this PR):** Withheld in every user-facing string (judge page title and name, `app/judge/package.json` → `withheld-judge`, app/web, README, MANIFEST), README pitch rewritten to the current concept with the live URL, CI `.github/workflows/ci.yml` (first green run https://github.com/yuviji/trusted-agents/actions/runs/47733165957: judge 28, cosigner 44+2 skipped, web 39, agent-card 7, judge site build), and this STATE rewrite. Commits `db8b170`, `73982c0` and the STATE/README commit.
- **`lead/design` (designer, worktree `.claude/worktrees/lead-design`):** the new product UI system: `design/system/DIRECTION.md`, `tokens.css`, mocks and 1440/390 shots for landing, owner app, proof sheet, agent console, shop + receipt, docs. Critic gate next.
- **`lead/product` (builder, worktree `.claude/worktrees/lead-product`):** the product core on the `app/judge` deploy root: `ARCHITECTURE.md`; demo owners (a new testnet owner account per visitor) and wallet owners (Concordium Wallet for Web); a new wallet per agent derived from the agent test identity; Agent Registry register + cards at `/cards/<id>.json`; limit and consent as owner-only metadata; the shop on a reusable middleware (`packages/withheld-shop/`); co-signer limit check; a rule-based agent runner streaming NDJSON; activity feed (chain + stored refusals, Vercel Blob when set); live e2e script `app/judge/scripts/e2e-product.mjs` with `E2E-RESULTS.md`. Vercel Hobby: at most 12 functions, so catch-all routes.

## Next (in order)

1. Critic gates the design system (`lead/design`); the designer loops until PASS; merge by PR.
2. Product core (`lead/product`): critic on the code and the live e2e; merge by PR. Then file the env/Blob request on #49 (new env var names, Blob store); merging to `main` deploys production.
3. UI on the core, in the new system: owner app, shop storefront + checkout + receipt, agent console, docs, landing; the current judge page moves to `/judge`. Designer + builder in parallel worktrees; critic at 1440×900 and 390.
4. Real wallet-connect path tested in a driven browser (Farmer drives the Concordium Wallet for Web extension with our testnet owner mnemonic; never Yuvraj's wallet).
5. **Milestone reel** once owner app + shop checkout work end to end on the deploy (~2 min, 9:16, the new UI): critic, then Simon, then Farmer/Yuvraj. Then the ≤3:00 submission cut (captioned silent cut + voiceover script for Yuvraj's own voice), README with real screenshots, Agent Card re-pin to the deploy (#52), pre-public checklist below by Tue night.

## Waiting on Simon (via Farmer)

- Concept reel v5 `/workspace/pitch-videos/concordium/same-hands-concept-v5.mp4` (sha1 `e1c95bd8b1c3a9b5c883dbe676a2f655340dc3e9`): Yuvraj approved it; lead critic PASS r4 26/27; pitch-videos branch `lead/concordium-v5` not merged into pitch-videos `master`.
- App page re-gate (#55): Simon PASS 26/27 on the old broker app (`app/web`); its leftovers (slip scale, mobile headline, critic wording in `app/web/README.md` and `dev/standin.mjs`) only matter if `app/web` stays in the submission.

## Testnet facts that still hold

- **Agents:** #1799 (filming/judge agent, Active, badge `JyP9U26JEmrW2MmEkefbm`, wallet `4RdnPhrZ…oLjwdoBg` = `hero-wallet-5`, owner `462jsV8i…cqcQ4AZ`); #1849 (second fictional owner, born 2008, Active, badge `JyP9UxpNp4nuWbeM6VbBa`, wallet `3NQq1rF1…eckyM`, owner `3wL5zaFz…tnY9Na`); #1735 (Active, badge `JyP9XeEWhYjc92bBNKjMS`); #1807 (gate-0 throwaway, Active, badge `JyP9UAr9gyqvfMfUcNcKZ`, never film; also starts `JyP9U`, so compare full badges). Revoked: #1736, #1737, #1738, #1739, #1741 (the Dec 4 hero run), #1743, #1746, #1747, #1748.
- **Never show** `JyP9XUPBKKFFfuT9d642p` (another team's badge).
- **Wine shop sponsor:** `2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw` (~2,950 CCD on Dec 6 evening). Live judge runs switch off under 60 CCD (shop) / 10 CCD (agent). Top up on Dec 10 and 11 mornings (`app/judge/scripts/top-up.mjs`).
- **Registry writes** need ≈315 CCD balance up front (30,000 NRG limit) though they cost 9–23 CCD. Owner-only metadata writes are enforced (`-7201 Unauthorized` for anyone else). Operators are per owner: never approve one from the main owner.
- **Explorers:** CCDExplorer `https://ccdexplorer.io/testnet/transaction/<hash>` (the submission asks for CCDExplorer); CCDScan lags 30–50 s on new txs.
- **Owner lookup:** gRPC works from GitHub Actions and (fallback HTTPS) from this box; the deploy uses gRPC first and fails closed.
- **Agent Card hosting:** decided (Farmer, Dec 6): cards move to the Vercel deploy at `/cards/...`, then #1735/#1799 get re-pinned after dry runs, then #52 closes. No gists.
- **Secrets:** only in `/workspace/trusted-agents-spike-secrets/` (outside the repo). Env bundle: `cd app/spike && npm ci && node ../judge/scripts/env-bundle.mjs`.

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

# Trusted Agents — Concordium Trusted Agents Hackathon (Encode Club)

Persistent project brief. Every session must read this at start, then `STATE.md`. Do not dump session diary here.

## Brief

- **What we're building:** Trusted Agents — an agent passport. A person verifies once with a Concordium Identity Provider; their AI agent then carries a "Verified by Concordium" badge that services and other agents can check. It proves an accountable person stands behind the agent, never *who*. The agent record lives in the Agent Registry (ERC-8004 Agent Card), pays via x402 with sponsored fees, and runs on Concordium testnet.
- **Who it's for:** People who run AI agents, and the services that need to know a verified human is accountable for one. Judges: Encode + Concordium.
- **Why it wins:** Depth of use of Concordium identity, the Agent Registry, and agent payments; a believable path to mainnet and real users; a core flow that works end to end; a real problem (accountability for agents, without revealing identity).
- **Prizes:** 1M CCD to each of the top 3 (about $2,575 each at CoinGecko's CCD price on Dec 4, 2026 — CCD is illiquid). Winners can pitch Concordium's 75M CCD grants programme.

## Event rules

- **Hackathon / track:** Concordium Trusted Agents Hackathon, Encode Club. Official article: https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club — programme: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon
- **Window:** Programme Nov 2–Dec 9, 2026 (learn Nov 2–18, testnet build from Nov 19). **Deadline: Wed Dec 9, 2026, 3:59 PM PT** (23:59 UTC). Judging Dec 10–11. As of Dec 4, Encode still said late applications were open; Checkpoint 1 (Nov 22) was not confirmed as a hard block.
- **Eligibility and IP:** Free, online, solo or team; no blockchain experience required. Confirm Yuvraj's xAI side-project agreement before submission. Work must follow the event's originality rules and belong to him.
- **Originality / prior work:** All new implementation happens inside the event window. Never fake, backdate, squash-to-hide, or rewrite commit history. Declare any pre-window material as prior work if required.
- **Must-haves:** Build on an agent (Ethereum, Solana, or 200+ chains) and make meaningful use of Concordium components: **Verified by Concordium badge**, **Agent Registry** + **ERC-8004** Agent Card, **x402** payments with sponsored fees, hosted MCP / A2A as fits the flow. Submission: description, public repo *at submission time*, demo video ≤ 3 minutes, CCDExplorer link, path-to-production write-up. Project must run on Concordium **testnet**.
- **Sponsor integrations:** Real Concordium testnet, official identity / registry / x402 / MCP integrations. **Never mock sponsor calls on the demo path.** Test tokens are free; transaction counts do not matter.
- **AI disclosure:** Disclose AI use wherever the rules ask. See `DISCLOSURE.md`. No AI or TTS voiceover in the demo video; Yuvraj records the voice. No submission, payout/KYC sign-up, or public post without Yuvraj's explicit OK. Do not write "Concordium partnered/endorsed" claims. Never use real people or companies as sample identities.
- **Repo visibility:** Keep this GitHub repo **private** until Yuvraj explicitly approves making it public (the event requires public at submission).

## Design specs

Source of truth is symlinked under `design/` and `research/` (originals stay put):

- `research/event-brief.md` — Sherlock's competition brief (Dec 4)
- `research/references/` — NOTES.md, SOURCES.md, fetched reference images
- `design/pitches/` — current and before heroes (`trusted-agents.png`, `trusted-agents-before.png`, source HTML)
- `design/brand/` — official Concordium brand kit (use as-is; Trust Blue `#2667FF`, Foundation Gray `#1B2735`)
- `design/hero-v0-reference.html` — slop hero kept only as a before/after reference (lives in the older checkout)
- `critique/simon-critique.md` — Simon's review
- Type: Plus Jakarta Sans + Inter; mono Geist Mono or JetBrains Mono. Badge: official assets only, never on an unverified / refused agent.

**Quality reset (Yuvraj, Dec 4):** the dashboard hero was called AI slop — do not repeat it. One hero moment in 3 seconds: a service asks "Who's behind this agent?" and gets a yes without revealing who. Light, calm, one loud colour (Trust Blue), huge plain-English type, real content, one primary action. Banned: 4-panel dashboards, card grids with toggles, settings panels, purple-gradient AI orbs, glowing nodes, fake metrics, generic dark glass. Design is code-rendered HTML, not Figma.

## Engineering rules

- Real sponsor integrations only. Never mocked calls on the demo path.
- All new implementation happens inside the event window.
- Follow the event's originality rules. Never fake commit history.
- Never commit secrets (mnemonics, identity request files, `.env`, keys). Keep any spike secrets *outside* this repo.
- Do not keep unique source of truth in folders named `dist`, `build`, `out`, `coverage`, `target`, or dot caches.
- App code lives in `app/`. This scaffold does not include an application.

## Session discipline and worktrees

This project is never worked in a single long-lived Claude Code session. Each session is one scoped job.

- Read `CLAUDE.md` and `STATE.md` at the start; rewrite stale sections of `STATE.md` at the end.
- Launch through `/workspace/claude-bots/bob.sh`, `simon.sh`, or `jony.sh`. See `/workspace/claude-bots/PLAYBOOK.md`.
- **Per-bot worktrees** (playbook path `.claude/worktrees/<name>`, branch `worktree-<name>`):

  | Bot | Worktree | Branch |
  | --- | --- | --- |
  | Bob | `.claude/worktrees/bob` | `worktree-bob` |
  | Jony | `.claude/worktrees/jony` | `worktree-jony` |
  | Simon | `.claude/worktrees/simon` | `worktree-simon` |
  | Sherlock | `.claude/worktrees/sherlock` | `worktree-sherlock` |

- Bob's *feature* jobs still get their own worktree at `.claude/worktrees/<job>` on `worktree-<job>` when launched via `bob.sh`.
- Do not use `claude --continue`. Do not run two writers in the same checkout at once.
- Commit as **Yuvraj Lakhotia** `<67237118+yuviji@users.noreply.github.com>`. No Claude co-author or attribution trailers.

## Team board

GitHub Issues are the team's message board for bugs, design feedback, Simon's critique items, research, and decisions.

Labels (keep the default GitHub labels too):

- `bug` — something isn't working
- `design` — mocks, visuals, UX, and README art
- `critique` — an open item from Simon's review in `critique/simon-critique.md`
- `decision` — an open decision or blocker the team needs to resolve
- `research` — a research question or feasibility check

Reference issue numbers in commits and PRs (for example `Fixes #12` or `Refs #4`).

## Git rule: commit early and often

- Make small, real commits at every milestone. Do not sit on a pile of uncommitted work.
- Push the worktree branch (`worktree-<job>`) to origin after each milestone.
- Open a PR into `main` with `gh pr create` (the repo is private; never change its visibility).
- Merge the PR once Simon passes it or the tests pass. Delete merged branches (remote and local) and remove their worktrees once no one is using them.
- Never fake history or dates. Never `reset --hard` or force-push, and never delete unmerged work.
- No Claude or AI attribution anywhere: no Co-authored-by trailer, no "Generated with" line.
- Author every commit as Yuvraj Lakhotia `<67237118+yuviji@users.noreply.github.com>`.
- Never commit secrets (`secrets/` folders, `.env`, keys, wallet files, credentials). Scan the staged diff before every commit.

## Canonical path vs older checkout

This repo is the canonical project home: `/workspace/projects/trusted-agents/`.

An earlier design checkout still exists at `/workspace/projects/concordium-trusted-agents/` (Jony had an active `hero-rerender` session there when this scaffold was created). Do not move or delete it. New work should land here.

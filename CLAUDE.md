# Same Hands — Concordium Trusted Agents Hackathon (Encode Club)

Persistent project brief. Every session must read this at start, then `STATE.md`. Do not dump session diary here.

## Brief

- **Product name:** **Same Hands**, picked by Yuvraj on Dec 5, 2026. "Trusted Agents" is the event's name and the repo's name, not the product's. The product name doesn't rename agents: the slip keeps "Agent 1741".
- **What we're building (original brief; scope since pivoted to a broker deposit check, see `STATE.md`):** an agent passport. A person verifies once with a Concordium Identity Provider; their AI agent then carries a "Verified by Concordium" badge that services and other agents can check. It proves an accountable person stands behind the agent, never *who*. The agent record lives in the Agent Registry (ERC-8004 Agent Card), pays via x402 with sponsored fees, and runs on Concordium testnet.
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
- `design/pitches/` — current and before heroes (`deposit-slip-hero.png`, `hero-v1-rejected.png`, sources in `src/`)
- `design/brand/` — official Concordium brand kit (use as-is; Trust Blue `#2667FF`, Foundation Gray `#1B2735`)
- `design/hero-v0-reference.html` — slop hero kept only as a before/after reference (lives in the older checkout)
- `critique/simon-critique.md` — Simon's review
- Type: Plus Jakarta Sans + Inter; mono Geist Mono or JetBrains Mono. Badge: official assets only, never on an unverified / refused agent.

**Direction v3 (2026-12-04, from Simon via Farmer; REPLACES Direction v2 / the kill-switch hero).** Full brief: `critique/jony-hero-brief.md` (read it in full, it is the spec). Reasoning: `critique/simon-critique-r2.md`. Standards: `/workspace/design-kb/anti-slop.md` (27-item checklist, percentage rubric, 92%+ ships) and `/workspace/design-kb/references/anti-slop/droov/APPLY.md`.

- **Hero = ONE frame, 1600x1000:** a Swiss pay-in slip, edge to edge (no desk, card or shadow), with two signature lines. The AI agent's line is signed in blue ink (`#2667FF`, the ONLY blue we draw; the official badge keeps its own colours). The broker's line is empty and is the focal point. Headline "The AI signed. / The broker didn't." (Plus Jakarta Sans 800, 132 px, print black). Under the empty line: "Owner revoked this agent at HH:MM CET. The broker checked and did not sign." (Never "The payment was never sent": the agent does send it to the broker.)
- **Not in the frame:** the kill switch/Revoke button, the working title "Second Signature", any study citation, any real broker/bank/Swiss-cross/PostFinance/Swiss Post marks, FINMA claims, spend caps, model fingerprints, a live stream, rubber stamps, Papers Please.
- **Slip grammar** (reference: commons.wikimedia.org/wiki/File:Einzahlungsschein.jpg and SIX QR-bill style guide): pink field `#F4D6D4`, hairline rules `#C9565B`, square corners, dotted tear line 300 px from the left, receipt stub on the left (label "Receipt", empty amount boxes, empty dotted circle where the badge sits when active), currency and amount in white boxes with form-red borders (`VCHF`, `250.00`, Geist Mono 44 px; make the currency ONE text variable), signature lines side by side under the amount (AI agent: name + badge string in mono + large blue signature; Broker: same length, empty, >=200 px clear above), reason line Inter 28 px, footer Inter 18 px "Concordium testnet. Demo broker. Fictional identity." Four text sizes only: 132/44/28/18. Blue on pink is 3.45:1: use it for thick strokes, never small text.
- **The signature is data:** `sigPath(keyHex, paymentSigHex)` in `design/pitches/src/sig-path.js` draws the stroke. The signer's public key sets the letters and their shape, so each signer has one hand; the payment's signature bytes change only slant and pressure. It must read as handwriting (variable pressure, loops), not a waveform. Every run value lives in `design/pitches/src/run.json`. It is now `REAL-RUN`, filled from the gate 5 hero run (commit `9cdac00`, agent #1741). Rebuild with `design/build-from-run.sh`. The name on the slip is Agent 1741, which matches the current Agent Card. The on-chain pin still points at an older card revision; never write that the card shows Revoked, only that the registry shows Revoked. Keep the frame clean.
- **Badge string on the slip:** short Base58Check form of OUR agent: `JyP9XeEWhYjc92bBNKjMS` (#1735 active) / `JyP9XfKzdaEXy9pwJCxzN` (#1736 revoked). NEVER `JyP9XUPBKKFFfuT9d642p` (CipherHouse, a rival). Same agent in both frames.
- **Second frame (twin):** same slip accepted (both lines blue, official badge in the circle from `design/brand/badge/svg/`, stub filled, "Deposit received." + tx hash). Render ONLY after the hero is done and only if time remains; output `design/pitches/screens/01-deposit-received.png`. No other screens until Bob's gate 2 lands (2 PM PT).
- **Do not claim:** Locks/escrow/limits, FINMA-approved/compliant/regulated, any customer or partner, "first VCHF payment over x402".
- **Refusal timing:** the only revoke-to-refusal figure allowed in the README and current copy is exactly this: "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)". Don't paraphrase it. Source: `app/spike/RESULTS-retiming.md`. No latency number goes on the slip frames or in their alt text. Never use "instant" about the revoke, the refusal or the broker.
- **Process:** plan first (subject, audience, hero sentence, 4-6 named colours, type roles, default-check) in `design/pitches/hero-brief.md`; render all four frames with `design/build-from-run.sh design/pitches/src/run.json`; LOOK at the PNGs; `impeccable` then `deslop`; self-grade the 27 items + percentage; Droov lessons applied; before/after (before = `design/pitches/hero-v1-rejected.png`, the rejected v1 dashboard). Outputs: `design/pitches/deposit-slip-hero.png` (3200x2000), plus `deposit-slip-hero-16x9.png` and `deposit-slip-hero-1200x630.png`; source `design/pitches/src/deposit-slip-hero.html`. Parked v2 artifacts: `design/pitches/hero-brief-killswitch-parked.md`, `src/killswitch-wip.html` (do not export).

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
- Commit as **Yuvraj Lakhotia** `<11yuviji@gmail.com>`. No Claude co-author or attribution trailers.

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
- Author every commit as Yuvraj Lakhotia `<11yuviji@gmail.com>`.
- Never commit secrets (`secrets/` folders, `.env`, keys, wallet files, credentials). Scan the staged diff before every commit.

## Canonical path vs older checkout

This repo is the canonical project home: `/workspace/projects/trusted-agents/`.

An earlier design checkout still exists at `/workspace/projects/concordium-trusted-agents/` (Jony had an active `hero-rerender` session there when this scaffold was created). Do not move or delete it. New work should land here.

## Lead workflow (team workflow from Dec 5, 2026)

A Claude Code lead now drives this project: `/workspace/claude-leads/lead.sh start <project>`. Each lead session takes the next item in "Lead plan" below, delegates to the subagents in `.claude/agents/` (`builder`, `designer`, `critic`), loops until the critic passes, merges, and rewrites `STATE.md`. The teammate bots (Bob, Jony, Simon, Sherlock) are on call for browser and account work and final reviews. If one of their jobs is running on this repo, leave its worktree and files alone.

### Rules (non-negotiable)

- **Privacy:** this repo stays private. Never change its visibility. Yuvraj flips it himself.
- **Identity:** every commit is authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>` (already in the repo's git config). Merge PRs with `gh pr merge --merge --author-email 11yuviji@gmail.com`. No `Co-authored-by` trailer, no "Generated with" line, no AI attribution anywhere.
- **History:** never fake, backdate, squash-to-hide or rewrite history, and never force-push, except for a rewrite Yuvraj approved by name and listed in "Lead plan".
- **Git rhythm:** work in a worktree off `origin/main`, commit and push often, open a PR, merge to main once the critic has passed it. Never commit secrets (keys, wallet files, `.env`, tokens); scan the staged diff first.
- **Design bar:** no AI slop. Apple-grade, one opinionated hero moment, real data and copy. Follow `/workspace/design-kb/anti-slop.md` and the rest of `/workspace/design-kb/`.
- **Reels:** vertical 9:16, 15 to 30 s, hook in the first 2 s, big captions, works with the sound off. No AI or TTS voice. Demo videos and screenshots are professional-grade.
- **READMEs:** a curated set of visuals (hero, key screens, teaser), moving from mocks to real screenshots and recordings as the build matures.
- **Names:** tough or aesthetic, never AI-sounding. Yuvraj picks names; leads never do.
- **Deploys:** only to Yuvraj's Vercel (`*.vercel.app`). No custom domains. If the Vercel CLI is not signed in, escalate.
- **Never do (escalate instead):** sign up for anything, accept terms or licences, contact organizers, post publicly, submit an entry, make a repo public, spend real money, or touch KYC or payouts. Testnet tokens are fine.

### Escalation

For a milestone (reel rendered and passed, feature merged, critic verdict, deploy), a human decision, or a blocker, and never for routine progress:

1. Open one short, plain-English GitHub issue labelled `farmer` (or comment on the open `farmer` issue for the same topic), linking the artifacts: file paths, commit SHA, PR.
2. Run `/workspace/claude-leads/notify-farmer.sh <project> <milestone|decision|blocked> "<summary>" "<artifact paths, commit, issue url>"`.

Replies from Yuvraj or Farmer arrive as comments on those issues. Read them at the start of every session.

### Lead plan (Same Hands)

Official deadline **Wed Dec 9, 2026, 3:59 PM PT**; our internal target is **noon PT** that day. Prize: 1M CCD to each of the top 3 (CCD price moves; about $2,000 to $2,600 each). Judging: depth of Concordium use (identity, Agent Registry, x402), path to mainnet, a working end-to-end core flow, a real problem. Product name **Same Hands** (end card and README; slip agents keep their `Agent NNNN` names). The app is merged (`fe9cb51` and later). Work these in order:

1. **Read Simon's latest verdicts first.** His `reel-gate` (reel REVISE pass round 2) and `app-e2e` jobs were running on Dec 5 around 4 PM PT. Apply every REVISE finding through the designer or builder, then have the critic re-grade.
2. **Email rewrite (approved by Yuvraj, Dec 5, 4:05 PM PT; the one allowed history rewrite).** Two merge commits carry `yuvraj@x.ai` (`a82e2b2`, PR #21; `6415653`, PR #27). Only run this when no teammate-bot job is running on this repo.
   - Back up first: `git clone --mirror https://github.com/yuviji/trusted-agents.git /workspace/backups/trusted-agents-<timestamp>.git`.
   - In a fresh clone, use `git filter-repo --mailmap` (install with `pip install --user git-filter-repo` if missing) mapping `yuvraj@x.ai` to `Yuvraj Lakhotia <11yuviji@gmail.com>`, for author and committer. Change only the email: names, dates, messages and content stay the same.
   - Force-push `main`, then re-point the other branches that are still needed (force-push them from the rewritten clone) and prune merged, stale ones. Re-sync the main checkout and any lead worktrees afterwards.
   - Verify: `git log --all --format='%ae %ce' | sort -u` shows no `x.ai`. GitHub keeps old PR refs (`refs/pull/*`) that a push cannot remove; note that in the `farmer` issue.
3. **Re-host the Agent Cards (approved).** Create a new **secret** gist whose revisions never contained `yuvraj@x.ai`, committed as `11yuviji@gmail.com`. Put the cards still in use there, re-pin them on testnet (Active agents: #1735, #1799), and update every reference and SHA-256 in the repo, the README and the slip data, then re-render anything that shows a pinned URL or hash. Leave the old gist alone; deleting it is Yuvraj's call.
4. **Live revoke filming.** Filming agent **#1799** is ready and still Active (badge starts `JyP9U`). First open the slip render in a real browser (headless Chrome screenshot is fine) and confirm it shows the `JyP9U` badge. Then record the real flow: deposit, owner revoke, refused payment, at professional-grade quality (`demo-video` skill). The 3-minute submission video needs Yuvraj's own voice: produce a captioned silent cut plus a voiceover script, and escalate the recording as a decision.
5. **Reel.** The 9:16 reel is `/workspace/pitch-videos/concordium/same-hands.mp4` (Same Hands on the end card). Finish the REVISE pass from step 1 and get a critic PASS. Then report it as a milestone.
6. **README:** curated real screenshots (hero slip, key app screens, the teaser GIF), with conditions from `design/readme/MANIFEST.md`.
7. **Pre-public cleanup (the repo stays private):** remove other people's email addresses from saved third-party pages under `design/` and `research/`; remove CipherHouse's badge string from `design/pitches/src/killswitch-wip.html`; prune the stale branches after merging anything still needed; draft `DISCLOSURE.md` with prior work and AI use per the event rules. Work through STATE.md "Before making this repo public (Yuvraj)".
8. **Milestone:** call `notify-farmer.sh trusted-agents milestone` with a summary of what is ready, what Yuvraj must do (voiceover, flip to public, submit), and links. Never submit or flip visibility yourself.

### Critic rubrics (Same Hands)

- `/workspace/design-kb/anti-slop.md` sections 6 and 7: 27 items; 25 of 27 is the least that ships unless a verdict says otherwise.
- `critique/simon-critique-r2.md` (the canonical verdict log and design gates), `critique/simon-critique.md`, `critique/jony-hero-brief.md`, `critique/naming.md`.
- `design/readme/MANIFEST.md`: conditions of use for README visuals.
- Reel: `/workspace/pitch-videos/concordium/critique/reel-measurements-r2.md` and `/workspace/projects/pitch-videos/STATE.md` (Concordium section).

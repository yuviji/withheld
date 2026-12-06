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

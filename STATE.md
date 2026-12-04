# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 by Jony (hero-killswitch), in worktree `worktree-jony`
Last session: hero-killswitch, **incomplete**. The new hero source is written but not rendered, graded or committed.

## Project status

- Canonical path: `/workspace/projects/trusted-agents/` (git branch `main`). This repo holds real copies of the design and research material, not symlinks. See `MATERIAL.md`.
- No application code is committed. An untracked Concordium testnet identity spike was seen at `app/spike/` in the main checkout. Another worker owns it. Do not commit its secrets or `node_modules`.
- No GitHub remote as of the scaffold session, because `gh` was not logged in.
- The older checkout `/workspace/projects/concordium-trusted-agents/` stays where it is. Do not move or delete it.
- Deadline: **Wed Dec 9, 2026, 3:59 PM PT**.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch (Direction v2). |
| hero-killswitch | Jony | **blocked, incomplete** | Source and brief written. Render, 24-item grade and commit still to do. |
| flow screens | Jony | not started | Wait until the hero passes Simon's gate. |

## Current job handoff: hero-killswitch

### Done

- Plan, before/after and a partial self-grade in `design/pitches/hero-brief.md`.
- New 1600x1000 frame in `design/pitches/src/trusted-agents.html`. It replaces the old dashboard source, which is still in git at `cdd1b17`.

### Not done

- **Render.** `design/pitches/trusted-agents.png` is still the old dashboard and does not match the new source. Nobody has seen the new frame.
- **24-item self-grade.** Only Simon's 13 tells were graded, from source.
- **`impeccable` and `deslop` passes.** `impeccable` was refused. `deslop` loaded, but its first step is to commit untracked files, which was refused, so the pass was not run.
- **Commit.** Nothing from this job is committed.

### Permissions the session lacked

- Reading `/workspace/design-kb/anti-slop.md`
- Running `design/render.sh`
- `git add` and `git commit`
- The `impeccable` skill

### Uncommitted files in this worktree

- From this job: `STATE.md`, `design/pitches/hero-brief.md`, `design/pitches/src/trusted-agents.html`
- Already there when the job started: `CLAUDE.md` (Direction v2) and `design/render.sh`

### Decisions

- The callers are invented offices (Eel Counter, Fog Office, Tide Clerk) and the agent is called Tuppence.
- Tide Clerk sells the agent a fact at 02:12 and refuses the same request at 02:14.
- Times are `HH:MM` and the revoke has no time, so the frame does not imply a latency we have not measured.
- "At least 3x larger" is read as type size: 220 against 56.

### Open questions

1. **Whose agent is `JyP9XUPBKKFFfuT9d642p`?** Simon's sources list it as CipherHouse's live agent, and CipherHouse is a competitor. Showing it as revoked conflicts with the rule against real companies as samples. Check the owner account and card hash too. Swap all three for our own testnet agent before anything is public.
2. **The hero sentence runs backwards.** It says services stop paying the agent, but in the stream the agent pays the services. Suggested: "Pull the badge, and every service turns your agent away." The frame uses the original wording until Yuvraj decides.
3. Does Yuvraj's xAI agreement allow him to own this side project?
4. Is late Encode registration still open, and does missing Checkpoint 1 (Nov 22) block entry?

## Next steps

1. Grant the permissions listed above.
2. Run `design/render.sh design/pitches/src/trusted-agents.html design/pitches/trusted-agents.png 1600 1000`.
3. Look at the PNG, work through "Check first when it renders" in `hero-brief.md`, and fix until clean.
4. Read `anti-slop.md` sections 2, 3, 6 and 8. Grade the 24 items in `hero-brief.md`, with a one-line fix for each NO.
5. Commit in this worktree as Yuvraj Lakhotia `<67237118+yuviji@users.noreply.github.com>`, no co-author trailers. `deslop` needs untracked files committed before it starts.
6. Run `impeccable`, then `deslop`, and render again.
7. Send the hero to Simon for the gate. Only then start the flow screens.
8. Bob: build the real testnet flow in `app/` (badge, registry, x402, revoke), with no mocked sponsor calls.
9. Farmer or Yuvraj: create the private GitHub remote.

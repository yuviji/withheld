# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 3:37 AM PT (America/Los_Angeles) by Bob (materialize symlinks)
Last session: scaffold only — no app code committed, no Claude Code job

## Project status

Scaffolded. Canonical path: `/workspace/projects/trusted-agents/` (git branch `main`). Private GitHub remote is **not** created — `gh` is not authenticated on this box.

Design and research material is **symlinked** in place from design-kb, design-assets, hackathons/competition, and the older checkout. See `MATERIAL.md`.

Predecessor checkout (leave it alone): `/workspace/projects/concordium-trusted-agents/` — Jony session `hero-rerender` was active there at scaffold time. Its CLAUDE.md already carries the quality reset, brand rules, and screen list. Its `app`-adjacent `src/hero-v0-reference.html` is linked from `design/hero-v0-reference.html`.

**Collision note:** While this scaffold was being created, something else started writing a Concordium testnet identity spike at `app/spike/` (including `node_modules/` and a secrets path outside the repo). That work was **left untracked** and is not part of this scaffold commit. Do not commit secrets or `node_modules`.

## Materialization (2026-12-04 3:37 AM PT)

Symlinks in this repo were replaced with real file copies and committed. The project folder is now the source of truth. See `MATERIAL.md` for counts, skipped files, and which old paths were retargeted. `app/spike/` remains untracked. `/workspace/projects/concordium-trusted-agents/` was left in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material links. No app committed. |
| hero-rerender | Jony | in progress (legacy path) | Active under `/workspace/projects/concordium-trusted-agents/`. |

## Current job handoff

### Job

scaffold (complete)

### Done in the last session

- Created this repo with `init-project.sh`, then filled brief, folders, symlinks, per-bot worktrees, and `DISCLOSURE.md`.
- Did not add application code to the commit (and did not touch the in-flight `app/spike/`).
- Did not create a GitHub repo (`gh auth status` is logged out).

### Key files

- `CLAUDE.md`, `STATE.md`, `DISCLOSURE.md`, `MATERIAL.md`
- `research/`, `design/`, `critique/`, `app/`
- Worktrees under `.claude/worktrees/{bob,jony,simon,sherlock}`

### Decisions

- Canonical idea slug is `trusted-agents`, not `concordium-trusted-agents`.
- Material is symlinked, not moved.
- Default branch is `main`. Author is Yuvraj Lakhotia with his GitHub noreply email.

### Open questions / blockers

1. **GitHub remote blocked:** `gh` is not logged in. Need `gh auth login` (or Farmer to create a *private* repo via the GitHub connector and `git remote add origin …`). Do not make it public. Event requires public at submission — wait for Yuvraj.
2. Confirm Yuvraj's xAI agreement allows him to own this side project.
3. Confirm late Encode registration / whether missing Checkpoint 1 (Nov 22) blocks entry — Encode page still said applications were open as of Dec 4 ~2:55 AM PT, but that should be rechecked in a browser before relying on it.
4. Deadline is **Dec 9, 3:59 PM PT** — tighter than Long Tail (Dec 15).
5. Jony's in-flight hero work is still on `/workspace/projects/concordium-trusted-agents/`. Point new work here when safe.
6. A concurrent `app/spike/` appeared during scaffold; coordinate before committing or overwriting it.

### Next steps (for the next fresh session)

1. Farmer / Yuvraj: authenticate `gh` and create the private repo, or create it via the GitHub connector.
2. Confirm Encode late-entry status in a browser.
3. Jony: finish the anti-slop hero and flow screens; sync deliverables into `design/` / this repo's STATE.
4. Bob: implement the real testnet flow (badge, registry / ERC-8004, x402) in `app/` — real Concordium calls, no mocks — after the hero is picked, and without committing secrets.

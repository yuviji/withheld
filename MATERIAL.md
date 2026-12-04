# Material — trusted-agents

The project folder `/workspace/projects/trusted-agents/` is the source of truth. Committed paths are real files (not git symlinks). git LFS is not installed on this box; no individual file was over 5 MB, so everything eligible was copied into regular git.

## What was copied in (Dec 4, 2026)

| Folder | Files | Size | Copied from |
| --- | ---: | ---: | --- |
| `research/event-brief.md`, `conc.txt`, `conc.html`, `page-encode-programme.txt` | 4 | 0.08 MB | `/workspace/hackathons/competition/concordium-trusted-agents.md`, `conc.txt`, `conc.html`, `pages/www.encodeclub.com_programmes_concordium-trusted-agents-hackathon.txt` |
| `research/references/` | 25 | 3.61 MB | `/workspace/design-kb/references/concordium/` |
| `critique/simon-critique.md` | 1 | 0.03 MB | `/workspace/design-kb/projects/concordium/simon-critique.md` |
| `design/pitches/` | 3 | 1.21 MB | `/workspace/design-assets/pitches/concordium/` |
| `design/brand/` | 22 | 0.15 MB | `/workspace/design-assets/brand/concordium/` (`.DS_Store` skipped) |
| `design/hero-v0-reference.html` | 1 | 0.04 MB | `/workspace/projects/concordium-trusted-agents/src/hero-v0-reference.html` |
| `design/pitch-mock-script.js` | 1 | 0.01 MB | `/workspace/design-kb/projects/pitch-mocks/scripts/trustedagents.js` |
| `design/pitch-mock-screenshot.png` | 1 | 0.35 MB | `/workspace/design-kb/projects/pitch-mocks/screenshots/trusted-agents-code.png` |
| `design/anti-slop-references/` | 74 | 13.17 MB | `/workspace/design-kb/references/anti-slop/` (shared library; also copied into exit-door) |
| **Total copied** | **132** | **~18.7 MB** | |

`app/spike/` is **not** in this repo and was left untracked. Another worker owns that spike.

## Renamed since (Dec 4, 2026)

"Trusted Agents" failed the naming check, so design files no longer carry it. All are in `design/pitches/`.

| Old name | New name |
| --- | --- |
| `trusted-agents.png` | `deposit-slip-hero.png` |
| `trusted-agents-before.png` | `hero-v1-rejected.png` |
| `src/trusted-agents.html` | `src/deposit-slip-hero.html` |
| `src/trusted-agents-killswitch-wip.html` | `src/killswitch-wip.html` |

- `design/hero-v0-reference.html` is no longer an exact copy of its source: its product name now reads "Rejected v1". `hero-v1-rejected.png` is rendered from it.
- `critique/simon-critique.md` keeps the old names, because it records what was reviewed. The `trusted-agents.png` it describes is the v1 dashboard, now `hero-v1-rejected.png`.

## Skipped

- **git LFS:** not installed; not used.
- **Files over ~5 MB:** none. Largest committed assets are the ~0.6 MB pitch PNGs and ~0.5 MB reference images.
- **Junk:** `/workspace/design-assets/brand/concordium/badge/svg/.DS_Store` (6,148 bytes) — not copied.

## Old paths now pointing at this project

These originals were replaced with symlinks into this repo after the copy:

| Old path | Now a symlink to |
| --- | --- |
| `/workspace/design-kb/projects/concordium` | `/workspace/projects/trusted-agents/critique` |
| `/workspace/design-assets/pitches/concordium` | `/workspace/projects/trusted-agents/design/pitches` |
| `/workspace/hackathons/competition/concordium-trusted-agents.md` | `/workspace/projects/trusted-agents/research/event-brief.md` |

## Old paths left alone, and why

- `/workspace/projects/concordium-trusted-agents/` — no Jony process was running in that checkout at the time of the retarget, but it is still the older design checkout (hero-v0 source). It was not moved or replaced; `design/hero-v0-reference.html` is a real copy. New work should use this repo (`/workspace/projects/trusted-agents/`).
- `/workspace/design-kb/references/concordium/`, `/workspace/design-kb/references/anti-slop/`, `/workspace/design-assets/brand/concordium/`, `/workspace/design-kb/projects/pitch-mocks/` — shared sources, not in the retarget set. The project has its own copies.
- `/workspace/hackathons/conc.txt`, `conc.html`, and the Encode page dump — harvest originals left in place; copies live under `research/`.

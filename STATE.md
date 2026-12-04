# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 4:06 AM PT (America/Los_Angeles) by Bob (spike-identity, closed, on `worktree-spike-identity`)
Last session: `spike-identity`, **done**. Three real testnet accounts exist and are funded.

## Project status

The identity layer works on real testnet: owner, agent and sponsor each have an identity, an account and 20,000 test CCD. The rest of the demo (agent registry, revoke, x402 payment, ZK proof) is not built, and no design has passed Simon's gate.

- Canonical path: `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public.
- Deadline: **Wed Dec 9, 2026, 3:59 PM PT**. The event requires a public repo at submission.
- **Scope:** an agent passport with a kill switch. Demo: a ZK age/country proof, an x402 paid call that succeeds, then the owner holds Revoke, the next x402 call is refused, and the badge flips to revoked on testnet. Do not pitch a protocol-level spending lock, a sanctions claim, or a generic passport dashboard.
- **Code:** only the identity spike exists, in `app/spike/` on `worktree-spike-identity`, not merged or pushed. Registry, x402, revoke and the ZK proof are not started.
- **Design:** Simon's last recorded gate is FAIL, on the old dashboard render. No render has passed.
- Research, design and critique files are real copies. See `MATERIAL.md`. Leave `/workspace/projects/concordium-trusted-agents/` in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main | Images are TODO until Simon's PASS. |
| spike-identity | Bob | **done** | Identity, account and faucet for owner, agent and sponsor. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch (Direction v2). |
| hero-killswitch | Jony | **blocked, incomplete** (as of 3:52 AM PT) | Source and brief written. Render, 24-item grade and commit still to do. |
| flow screens | Jony | not started | Wait until the hero passes Simon's gate. |

## Handoff: spike-identity (Bob)

**Status: done.** Spike code is commit `a629e91` on `worktree-spike-identity`. Full detail and lessons: `app/spike/RESULTS.md`.

**Done this session:** fetched the owner's issued identity; wrote a browserless Test IDP flow and used it for agent and sponsor; deployed and funded all three accounts; checked balances, keys and explorer links; scanned the committed files for secrets (none found).

| Role | Address | Deployment tx | Faucet tx |
| --- | --- | --- | --- |
| owner | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) | [`765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f) | [`4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa) |
| agent | [`3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4) | [`3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973) | [`d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a) |
| sponsor | [`3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ) | [`46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d) | [`ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8) |

All six transactions are finalized and successful. Each account holds 20,000 test CCD.

- **Key files:** `app/spike/lib.mjs` (wallet proxy helpers), `01` to `05` scripts, `RESULTS.md`. Earlier research: `/workspace/trusted-agents-spike-handoff/FINDINGS.md`.
- **Secrets:** `/workspace/trusted-agents-spike-secrets/<role>.json`, `.idreq.json` and `.identity.json`, all mode 600. They are the only copy of these seeds. Never commit or print them.
- **Decisions:** one identity per role, fictional attributes, nothing revealed on chain, HTTPS wallet proxy only.
- **To re-check the accounts:** run `npm install` in `app/spike/`, then `node 05-status.mjs` (read-only).
- **Explorer links:** use the query-string format in the table. `testnet.ccdscan.io/transactions/<hash>` returns 404.
- **Session permissions:** they come from the worktree's untracked `.claude/settings.json`, and only applied once the workspace was trusted. A new worktree needs both.
- **Constraint:** gRPC port 20000 is blocked on this box (TLS cut). `@x402/concordium` uses gRPC by default.
- **Untested way round:** the wallet proxy's `submitExtended` (sponsored transactions) and `submitRawTransaction` routes exist on testnet. No real transaction has been sent through them.

## Handoff: hero-killswitch (Jony)

Carried over from Jony's 3:52 AM PT handoff. The full version is `STATE.md` at commit `1652c22`.

- **Done:** `design/pitches/hero-brief.md` and a new 1600x1000 frame in `design/pitches/src/trusted-agents.html`, both uncommitted in `.claude/worktrees/jony`. That worktree also has uncommitted `CLAUDE.md` (Direction v2) and `design/render.sh`.
- **Not done:** render (`design/pitches/trusted-agents.png` is still the old dashboard), the 24-item self-grade, the `impeccable` and `deslop` passes, and the commit.
- **Permissions it lacked:** reading `/workspace/design-kb/anti-slop.md`, running `design/render.sh`, `git add`, `git commit`, the `impeccable` skill.
- **Decisions:** callers are invented offices (Eel Counter, Fog Office, Tide Clerk) and the agent is Tuppence. Tide Clerk sells the agent a fact at 02:12 and refuses the same request at 02:14. Times are `HH:MM` and the revoke has no time, so no latency is implied. "At least 3x larger" is read as type size: 220 against 56.

## Decisions from the readme job

- One-liner: "Pull the badge, and every service stops taking your agent's money." In the demo the agent is the one paying.
- The switch only works where a service checks the badge. It does not freeze the wallet or cap spending.
- The project name stays Trusted Agents. README images come only from `design/approved/`, after a recorded PASS from Simon, with relative paths.

## Open questions

1. Can the registry and x402 sponsored payments run through the wallet proxy, or do we need a host with port 20000 open?
2. Whose agent is `JyP9XUPBKKFFfuT9d642p` in Jony's frame? Simon's sources list it as CipherHouse's, a competitor. Swap it, the owner account and the card hash for our own testnet agent before anything is public. Our owner address is above; the agent id will exist after registration.
3. The hero sentence says services stop paying the agent, but in the stream the agent pays them. Jony suggests "Pull the badge, and every service turns your agent away." Yuvraj to decide.
4. Does Yuvraj's xAI agreement allow him to own this side project?
5. Is late Encode registration still open, and does missing Checkpoint 1 (Nov 22) block entry?
6. Revoke-to-refusal time has not been measured. Do not state a number until it has.

## Next steps

1. Review and merge `worktree-spike-identity` into `main`. The branch starts at `1ad5957`, three commits behind `main`, so expect a conflict in `STATE.md`. Keep this version, which already includes Jony's handoff, unless Jony has updated theirs since 3:52 AM PT. `main` also has a newer `CLAUDE.md` with a Team board section (GitHub Issues); read that one.
2. Bob, new job: register an agent from the owner account in the CIS-8004 registry (testnet contract `<12802,0>` per `FINDINGS.md`). Build the parameters with the hosted MCP, sign with the web SDK, submit through `submitRawTransaction`. Then revoke it and check the badge. This also answers half of open question 1.
3. Bob, new job: send one sponsored transfer from agent, with fees paid by sponsor, through `submitExtended`. If it works, build the x402 facilitator on it. If not, record the raw error and find a host with open egress.
4. Bob: ZK age/country proof from the owner's identity.
5. Jony: grant the permissions above, render with `design/render.sh design/pitches/src/trusted-agents.html design/pitches/trusted-agents.png 1600 1000`, follow "Check first when it renders" in `hero-brief.md`, grade the 24 items against `anti-slop.md` sections 2, 3, 6 and 8, commit, run `impeccable` then `deslop`, and render again.
6. Simon: re-run the gate on the new render. Flow screens start only after a PASS. Then commit renders to `design/approved/` and fill the README's `TODO(hero)` and `TODO(screens)`.

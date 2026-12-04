# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 4:24 AM PT (America/Los_Angeles) by Bob (spike-registry, closed, on `worktree-spike-registry`)
Last session: `spike-registry`, **done**. Registering, setting a payment wallet, linking external keys and revoking all work on real testnet.

## Project status

The identity layer and the agent registry both work on real testnet. Agent A is registered to the owner account with a separate payment wallet, and revoking a throwaway agent flipped its public badge check in about 6 seconds (one run). The x402 payment, the refusal after a revoke and the ZK proof are not done in this branch, and no design has passed Simon's gate.

- Canonical path: `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public.
- Deadline: **Wed Dec 9, 2026, 3:59 PM PT**. The event requires a public repo at submission.
- **Scope:** an agent passport with a kill switch. Demo: a ZK age/country proof, an x402 paid call that succeeds, then the owner holds Revoke, the next x402 call is refused, and the badge flips to revoked on testnet. Do not pitch a protocol-level spending lock, a sanctions claim, or a generic passport dashboard.
- **Code:** two spikes in `app/spike/`, not merged or pushed: identity on `worktree-spike-identity`, and registry on `worktree-spike-registry`, which includes the identity code. There is no app yet. Another job may be working on x402; check its branch.
- **Design:** Simon's last recorded gate is FAIL, on the old dashboard render. No render has passed.
- Research, design and critique files are real copies. See `MATERIAL.md`. Leave `/workspace/projects/concordium-trusted-agents/` in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main | Images are TODO until Simon's PASS. |
| spike-identity | Bob | **done** | Identity, account and faucet for owner, agent and sponsor. |
| spike-registry | Bob | **done** | Register, payment wallet, CIS-8 keys, revoke. `badge_valid` waits on a public Agent Card. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch (Direction v2). |
| hero-killswitch | Jony | **blocked, incomplete** (as of 3:52 AM PT) | Source and brief written. Render, 24-item grade and commit still to do. |
| flow screens | Jony | not started | Wait until the hero passes Simon's gate. |

## Handoff: spike-registry (Bob)

**Status: done.** Full detail, costs, raw errors and read-backs: `app/spike/RESULTS.md`, section "Agent Registry and revoke".

| Agent | Token ID | Badge | Status |
| --- | --- | --- | --- |
| A | 1735 | `JyP9XeEWhYjc92bBNKjMS` | Active. The x402 job uses it. **Do not revoke it.** |
| C | 1736 | `JyP9XfKzdaEXy9pwJCxzN` | Revoked (throwaway). |

| What | Transaction (all finalized, success) | Cost (CCD) |
| --- | --- | --- |
| Register agent A | [`8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11) | 18.105425 |
| Set A's payment wallet to the agent account | [`15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc) | 17.35976 |
| CIS-8: bind a throwaway Ethereum key to the owner | [`b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813) | 18.767308 |
| CIS-8: bind a throwaway Solana key to the owner | [`fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0) | 17.435164 |
| Attach the Ethereum binding to A as `external_reference` | [`6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4) | 26.383149 |
| Register throwaway agent C | [`7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769) | 18.105425 |
| Revoke agent C | [`0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727) | 13.966564 |

- **`badge_valid` is false for agent A, and will stay false** until an Agent Card is hosted at a public https URL and its hash is pinned with `build_set_agent_uri`. We may not publish yet. `status_active` is already true, so the kill switch can be built without it.
- **A revoked agent gets HTTP 200 from `check-badge`, not 409.** Gate on `is_active`, or on `checks.status_active` in the body. Only `/v1/get-badge-JSON/{badge}` returns 409.
- **Revoke latency:** `is_active` turned false between 5.4 and 6.2 s after submitting. One run. This is not the time to a refused x402 payment.
- **Submitting:** `PUT /v0/submitRawTransaction` takes the raw bytes of `serializeAccountTransaction`, without the version byte that `...ForSubmission` adds.
- **Key files:** `app/spike/registry.mjs` (sign, submit, record), `mcp.mjs` (hosted MCP client), `06` to `10` scripts, `registry-record.json` (public hashes; also stops re-runs from sending twice).
- **New secret:** `external-keys.json` in the secrets directory, with the two throwaway Ethereum and Solana keys.
- **Decisions:** no metadata on chain, the Ethereum key attached to agent A, and no agent B because A accepted the reference.
- **One writer per account:** two jobs sending from the owner at once would collide on the nonce.
- **To re-check:** run `npm ci` in `app/spike/`, then `node 10-registry-status.mjs` (read-only).

## Handoff: spike-identity (Bob)

**Status: done.** Commit `a629e91`. Transactions and lessons: `app/spike/RESULTS.md`.

| Role | Address |
| --- | --- |
| owner | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) |
| agent | [`3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4) |
| sponsor | [`3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ) |

Each account was funded with 20,000 test CCD. The owner has since paid 130.12 CCD in registry fees.

- **Secrets:** `/workspace/trusted-agents-spike-secrets/<role>.json`, `.idreq.json` and `.identity.json`, all mode 600. They are the only copy of these seeds. Never commit or print them.
- **Decisions:** one identity per role, fictional attributes, nothing revealed on chain, HTTPS wallet proxy only.
- **Explorer links:** use the query-string format above. `testnet.ccdscan.io/transactions/<hash>` returns 404.
- **Session permissions:** they come from the worktree's untracked `.claude/settings.json`, and only applied once the workspace was trusted. A new worktree needs both.
- **Constraint:** gRPC port 20000 is blocked on this box (TLS cut). `@x402/concordium` uses gRPC by default. Neither spike sent a sponsored transaction through the proxy's `submitExtended` route.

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

1. Can x402 sponsored payments run through the wallet proxy (`submitExtended`), or do we need a host with port 20000 open? The registry half is answered: it runs through the proxy.
2. Whose agent is `JyP9XUPBKKFFfuT9d642p` in Jony's frame? Simon's sources list it as CipherHouse's, a competitor. Swap it, the owner account and the card hash for our own testnet agent before anything is public. Ours is agent A, badge `JyP9XeEWhYjc92bBNKjMS`, token 1735, owner address above. It has no card hash yet.
3. The hero sentence says services stop paying the agent, but in the stream the agent pays them. Jony suggests "Pull the badge, and every service turns your agent away." Yuvraj to decide.
4. Does Yuvraj's xAI agreement allow him to own this side project?
5. Is late Encode registration still open, and does missing Checkpoint 1 (Nov 22) block entry?
6. Revoke to badge flip took about 6 s in one testnet run. Revoke to a refused x402 payment has not been measured. Do not state a number for the demo until it has.
7. May we host an Agent Card at a public URL? Without one, `badge_valid` cannot be true and the "Verified by Concordium" badge has no card to sit on. Yuvraj to decide.

## Next steps

1. Review and merge `worktree-spike-registry` into `main`. It contains the identity spike code, so `worktree-spike-identity` adds only an older `STATE.md`. The branch starts at `1ad5957`, behind `main`, so expect a conflict in `STATE.md`: keep this version unless Jony or the x402 job has updated theirs since. `main` also has a newer `CLAUDE.md` with a Team board section (GitHub Issues); read that one.
2. Bob, x402: send one sponsored transfer from agent, with fees paid by sponsor, through `submitExtended`. If it works, build the facilitator on it. If not, record the raw error and find a host with open egress. The seller must check `is_active` for the agent before accepting a payment.
3. Bob, kill switch end to end: register a fresh throwaway agent, pay once, revoke it, and time the refusal of the next payment. Run it several times. Do not use agent A.
4. Yuvraj: decide on hosting the Agent Card. Then Bob builds it with `build_agent_card`, hosts it, pins the hash with `build_set_agent_uri`, and checks for `badge_valid: true`.
5. Bob: ZK age/country proof from the owner's identity.
6. Jony: grant the permissions above, render with `design/render.sh design/pitches/src/trusted-agents.html design/pitches/trusted-agents.png 1600 1000`, follow "Check first when it renders" in `hero-brief.md`, grade the 24 items against `anti-slop.md` sections 2, 3, 6 and 8, commit, run `impeccable` then `deslop`, and render again.
7. Simon: re-run the gate on the new render. Flow screens start only after a PASS. Then commit renders to `design/approved/` and fill the README's `TODO(hero)` and `TODO(screens)`.

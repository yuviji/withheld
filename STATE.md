# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 4:15 AM PT (America/Los_Angeles) by Bob (spike-x402, closed, on `worktree-spike-x402`)
Last session: `spike-x402`, **done**. A real sponsored x402 payment, the registry gate and a ZK age/country proof all work on testnet from this box.

## Project status

Every risky technical part except our own register and revoke has now worked once on real testnet: identities and accounts, an x402 payment with sponsored fees, refusal of a revoked agent, and a ZK proof. These are spike scripts, not an app. We have not registered or revoked our own agent yet, and no design has passed Simon's gate.

- Canonical path: `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public.
- Deadline: **Wed Dec 9, 2026, 3:59 PM PT**. The event requires a public repo at submission.
- **Scope:** an agent passport with a kill switch. Demo: a ZK age/country proof, an x402 paid call that succeeds, then the owner holds Revoke, the next x402 call is refused, and the badge flips to revoked on testnet. Do not pitch a protocol-level spending lock, a sanctions claim, or a generic passport dashboard.
- **Code:** spike scripts only, in `app/spike/`. `worktree-spike-x402` contains the identity spike plus this one. Neither is merged or pushed. Our own agent registration and revoke are not started.
- **Design:** Simon's last recorded gate is FAIL, on the old dashboard render. No render has passed.
- Research, design and critique files are real copies. See `MATERIAL.md`. Leave `/workspace/projects/concordium-trusted-agents/` in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main | Images are TODO until Simon's PASS. |
| spike-identity | Bob | **done** | Identity, account and faucet for owner, agent and sponsor. |
| spike-x402 | Bob | **done** | x402 payment, registry gate, ZK proof, PLT check. |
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
- **Constraint:** gRPC port 20000 is blocked on this box (TLS cut). The x402 spike below works around it over HTTPS.

## Handoff: spike-x402 (Bob)

**Status: done.** Full results, raw errors and limits: `app/spike/RESULTS-x402.md`.

- **x402 payment: works.** The agent paid the owner 0.01 CCD and the sponsor paid the fee (5.320197 CCD). Three runs returned 200 in 6 to 9 seconds, all finalized: [`457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb), [`d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d), [`c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5).
- **No host with port 20000 is needed.** The wallet proxy's `submitRawTransaction` accepts V1 sponsored transactions.
- **Registry gate: works.** Revoked agent 15 gets 403, even with a valid signed payment attached, and nothing is taken. The same payment sent to the server for Active agent 1726 gets 200. Unknown agents and an unreachable registry also get 403.
- **ZK proof: works.** "18 or older, EU nationality" from the owner's identity was accepted by Concordium's hosted testnet verifier. A swapped challenge and a false age claim were refused.
- **PLT:** VCHF exists on testnet. None of our accounts holds any PLT, and none was requested.
- **Key files:** `x402-https.mjs` (HTTPS adapter), `registry.mjs`, `10-facilitator.mjs`, `11-resource-server.mjs` (gate), `12-pay.mjs` (runs the whole payment and gate test), `13-grpc-evidence.mjs`, `14-zk-proof.mjs`, `15-plt.mjs`.
- **To re-run:** `npm ci` in `app/spike/`, then `node 12-pay.mjs` (spends 0.01 test CCD plus the sponsor's fee) or `node 14-zk-proof.mjs`.
- **Not done yet:** the payer is not tied to the agent id, which comes from `AGENT_TOKEN_ID`. Agents 15 and 1726 belong to other people. The server must compare the payer with the registry's `agent_wallet`.
- **Adapter limits:** CCD only, single-key accounts only, and the client must send an extra `senderPublicKey` field that standard x402 clients do not send.
- **Wording:** the proof hides name and birth date, but it names the owner's on-chain credential, so the same account can be recognised across services. Do not claim it is unlinkable.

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

1. Does a registry contract update (register, revoke) go through `submitRawTransaction`? Sponsored transfers do; contract updates are untested.
2. Whose agent is `JyP9XUPBKKFFfuT9d642p` in Jony's frame? Simon's sources list it as CipherHouse's, a competitor. Swap it, the owner account and the card hash for our own testnet agent before anything is public. Our owner address is above; the agent id will exist after registration.
3. The hero sentence says services stop paying the agent, but in the stream the agent pays them. Jony suggests "Pull the badge, and every service turns your agent away." Yuvraj to decide.
4. Does Yuvraj's xAI agreement allow him to own this side project?
5. Is late Encode registration still open, and does missing Checkpoint 1 (Nov 22) block entry?
6. Revoke-to-refusal time has not been measured. Do not state a number until it has.

## Next steps

1. Review and merge `worktree-spike-x402` into `main`. It already contains `worktree-spike-identity`. The branch starts at `1ad5957`, three commits behind `main`, so expect a conflict in `STATE.md`. Keep this version, which includes Jony's handoff, unless Jony has updated theirs since 3:52 AM PT. `main` also has a newer `CLAUDE.md` with a Team board section (GitHub Issues); read that one.
2. Bob, new job: register our own agent from the owner account in the CIS-8004 registry (testnet contract `<12802,0>` per `FINDINGS.md`), with the agent account as `agent_wallet`. Build the parameters with the hosted MCP, sign with the web SDK, submit through `submitRawTransaction`.
3. Same job: make the gate compare the payer with `agent_wallet`, then run the real demo on our agent: paid call, revoke, refused call, badge check. Measure the time from revoke to refusal.
4. Bob, later: turn the spike into the app. Decide whether the ZK check uses the hosted verifier (works now) or Verify & Access (reachable, untested).
5. Jony: grant the permissions above, render with `design/render.sh design/pitches/src/trusted-agents.html design/pitches/trusted-agents.png 1600 1000`, follow "Check first when it renders" in `hero-brief.md`, grade the 24 items against `anti-slop.md` sections 2, 3, 6 and 8, commit, run `impeccable` then `deslop`, and render again.
6. Simon: re-run the gate on the new render. Flow screens start only after a PASS. Then commit renders to `design/approved/` and fill the README's `TODO(hero)` and `TODO(screens)`.

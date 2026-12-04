# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 4:30 AM PT (America/Los_Angeles) by Bob (gate2-card, in the gate2-card worktree)
Last session: `gate2-card`, **prep done**. The Agent Card for #1735 is ready to host and pin. Nothing is published; it waits for Yuvraj's approval. `hero-slip` (Jony) finished just before it.

## Project status

**Verdict: PIVOT (Simon, round 2).** The generic agent passport is dropped, and so is the kill switch as the headline, because a public rival (Xorv) already leads with it. Yuvraj has not confirmed the pivot yet.

- **New scope:** a deposit check for a FINMA-supervised Swiss broker. A client's AI agent pays in francs over x402. Before adding the sponsor signature, the broker checks that the wallet is still its client's. If it isn't, the broker doesn't sign and the payment is never sent.
- **Pitch:** Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment.
- **On-screen line:** The AI signed. The broker didn't.
- **Deadline:** **Wed Dec 9, 2026, 3:59 PM PT.** The event requires a public repo at submission.
- **Go/no-go: midnight PT tonight (Fri Dec 4).** Gates 2, 4 and 5 below must be green, or we drop the event. Simon expects GO.
- **Code:** spike scripts only, in `app/spike/`. The technical pieces have each worked on real testnet, but not yet joined up around our own agent. Nothing is merged or pushed.
- **Design:** the slip hero and its twin are rendered as drafts on `worktree-jony`. Neither has been through Simon's gate. Spec: `critique/jony-hero-brief.md`, summarised as "Direction v3" in that branch's `CLAUDE.md`.
- **Canonical path:** `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public. Leave `/workspace/projects/concordium-trusted-agents/` in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main | Its kill-switch pitch is now stale. Rewrite after Yuvraj confirms the pivot. |
| spike-identity | Bob | done | Three funded testnet accounts. |
| spike-x402 | Bob | done | Sponsored x402 payment, registry gate, ZK proof. Commit `3e29450`. |
| spike-registry | Bob | **running at 4:12 AM PT** | Our agents #1735 (active) and #1736 (revoked) are on chain. Uncommitted. Read its own handoff when it lands. |
| **gate2-card** | Bob | **prep done** | Card builder, pin script and hosting plan. Nothing published or pinned. |
| **r2-critique** | Simon | **done** | Verdict PIVOT, go/no-go list, hero brief. |
| hero-killswitch | Jony | superseded, parked | Do not render or ship it. |
| **hero-slip** | Jony | **draft done** | Refs #8. Needs Simon's grade and Bob's values. |
| flow screens | Jony | not started | Wait until the hero passes Simon's gate. |

## Handoff: r2-critique (Simon)

**Status: done.** Not committed.

**Files**
- `critique/simon-critique-r2.md`: verdict, verified facts with links, rivals, gates, cut list. `/workspace/design-kb/projects/concordium/` is a symlink to `critique/`, so the copy there is the same file.
- `critique/jony-hero-brief.md`: the hero brief.

**Findings that change the plan**
- **The kill switch is not unique.** At least five public entries describe one. It stays as a supporting shot: hold-to-Revoke, then the next deposit goes unsigned.
- **Separate wallets and CIS-8 are common** among testnet entries. Both are table stakes now.
- **The open angle:** none of the 123 public entry READMEs I searched mentions VCHF, FINMA or Switzerland. Re-check Tue Dec 8.
- **The rule we build on:** FINMA Guidance 02/2019 says a client's ownership of an outside wallet "must be proven using suitable technical means". FINMA describes firms checking once, then white-listing. We check before every payment.
- **VCHF** is a live protocol-level token on testnet (supply 500,000). No published way to get it, and no x402 payment in it found. On mainnet it exists with supply 0.
- **Protocol-Level Locks are not on testnet.** Banned from the pitch, the hero and the video.

**Bob: fix these before joining the pieces**
1. Agent #1735's wallet is the `agent` account, which belongs to a different fictional person. Open a payment wallet from the **owner's** identity (credNumber 1) and set it with `setAgentWallet`.
2. Give that wallet **0 CCD** and never use the faucet on it, so it can't move money without a sponsor's signature.
3. The x402 adapter is CCD only. Add token (PLT) support, because a wallet with 0 CCD can only pay in a token.
4. After a revoke, the registry still returns the agent's wallet. Always check `status` first.

**Gates** (full table in section 8 of the critique)

| # | Gate | Status | Target (PT) |
| --- | --- | --- | --- |
| 1 | Owner-identity payment wallet, 0 CCD, set on #1735 | open | Fri 10 AM |
| 2 | Agent Card hosted and pinned, `badge_valid: true` | open: scripts ready, needs gate 1 and Yuvraj's approval | Fri 2 PM |
| 3 | Two-signature sponsored payment | **done** (CCD) | done |
| 4 | Deposit loop on our agent: status, payer, owner and card all checked before co-signing | partly done | Fri 8 PM |
| 5 | Live revoke, then refusal, three runs, timed | open | Fri 11:59 PM |
| 6 | VCHF received and used over x402 | open | Sat noon |
| 7 | Owner's name disclosed to the broker by proof | open | Sun noon |
| 8 | CIS-8 link to an Ethereum key | **done** | done |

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

## Handoff: gate2-card (Bob)

**Status: prep done. Gate 2 itself is still open.** Committed on `worktree-gate2-card` (based on `3e29450`), not merged or pushed. #1735 still has no `agent_uri` and no card hash on chain.

**Files** (in `app/agent-card/` unless noted)
- `HOSTING-PLAN.md`: the two hosting options, every field that becomes public, and the command sequence to run after approval. **Start here.**
- `build-card.mjs`: takes the final URL, writes the exact card file and prints its SHA-256.
- `pin-card.mjs`: checks the served card and the payload. With `--submit` it also signs as the owner, sends, and waits for `badge_valid: true`.
- `card.mjs`: the card's wording and every check on it. `serve.test.mjs`: 7 tests.
- `sample/agent-card.json`: sample for the `<GIST_ID>` placeholder URL, 2,546 bytes, SHA-256 `7e538f9ead336da1edc858bb601998624e9d16508c8dbee0651c518e461ee1b2`. Never host or pin it.
- `app/spike/contract-update.mjs`: signing and sending contract updates, adapted from `spike-registry`.

**Tested**
- All 7 tests pass, serving only from `127.0.0.1`.
- The sample passes our checks against the docs. The registry's `build_agent_badge`, the only tool that accepts `card_json`, returns it byte for byte unchanged.
- Signing works with a throwaway key. That transaction was not sent.
- Other teams' live gist cards show that a secret gist with a pinned URL gets `badge_valid: true` (for example #1566).

**Not tested:** the `gh` commands, the real pin transaction, and how long `badge_valid` takes.

**Decisions**
- The card holds the plain raw URL and the chain gets the pinned one, because a card can't contain a URL that depends on its own bytes.
- The card claims no endpoints or skills, because the agent has none. It has no `image` and no person field.
- `build_agent_card` leaves out the ERC-8004 fields the docs list (`type`, `services`, `x402Support`, `active`), so the script adds them.

**Watch out**
- **Do gate 1 first.** The card contains the payment wallet, and a wallet change means building, hosting and pinning again.
- The scripts are fixed to #1735. Any replacement agent for gate 5 needs its own token id and badge in `card.mjs`, and its own card.
- `registry.mjs` exists in two different versions: this branch and `spike-x402` export `callRegistry`, and `spike-registry` has signing helpers under the same filename. Keep `callRegistry` when merging, or the card scripts break.
- `app/spike/node_modules` in this worktree was a link to an older install without `@x402/concordium`. I replaced it with `npm ci`. New worktrees need the same.

## Handoff: hero-slip (Jony)

**Status: draft done, not shippable yet.** Committed on `worktree-jony`, not merged or pushed. Simon hasn't graded it.

**What's there:** the v3 hero (a Swiss pay-in slip, signed by the AI agent, with an empty broker line) and its accepted twin.

**Files**
- `design/pitches/trusted-agents.png`: the hero, 3200 x 2000. Source: `design/pitches/src/trusted-agents.html`.
- `design/pitches/screens/01-deposit-received.png`: the twin. Source: `design/pitches/src/deposit-received.html`, which loads the hero file with `#accepted`.
- `design/pitches/hero-brief.md`: plan, references, what is real and what isn't, findings, and the 27-item grade.
- `design/pitches/trusted-agents-before.png`: the rejected v1 dashboard, for before and after.

**Grade (mine, on the PNG): 26 of 27, 96%. One hard fail is open.** C1 (everything real) is NO until the placeholders are replaced, so the rubric says it can't ship.

**Values Bob needs to supply, all from one run with one agent.** They go in `slip` at the top of the script in `trusted-agents.html`.

| Field | Now | Needed |
| --- | --- | --- |
| `agent` | "Murmeli", a placeholder | The name on the Agent Card |
| `badge`, `revokedAt` | Real values for #1736 (12:08:48 UTC, shown as 13:08 in Zurich) | The same two for the agent in the run |
| `currency`, `amount` | VCHF 250.00, a placeholder | What we really send |
| `agentSignature` | A payment hash | The agent's signature bytes, in hex, from the refused payment |
| `brokerSignature`, `txHash` (twin only) | Hashes of two 0.01 CCD payments | The sponsor's signature bytes and the accepted deposit's hash |

Then run `design/render.sh` on both HTML files, look at both PNGs, and remove the DRAFT comments.

**Decisions**
- The signature is drawn by `sigPath`, from the bytes alone. I checked it on 24 made-up 64-byte signatures.
- The amount has one box per digit, like the old slips. The stub fits up to three digits before the decimal point.
- The twin's headline is "So did the broker." The spec gave none. Simon to confirm.
- The name "Second Signature" isn't on either frame.

**Watch out**
- Don't show the twin outside the team yet. It puts the official badge beside #1736, which is revoked, and its hash paid 0.01 CCD.
- The kill-switch version is parked in `hero-brief-killswitch-parked.md` and `src/trusted-agents-killswitch-wip.html`. The second one contains CipherHouse's badge string, so don't export it, and remove the string before the repo goes public.
- `critique/jony-hero-brief.md` and `simon-critique-r2.md` aren't committed. They exist only in the main checkout, and I read them through `/workspace/design-kb/projects/concordium/`.

## Standing decisions

- The check works only where a broker or service runs it. It does not freeze the wallet or cap spending.
- README images come only from `design/approved/`, after a recorded PASS from Simon, with relative paths.
- Never show another team's badge. `JyP9XUPBKKFFfuT9d642p` is CipherHouse's. Ours are `JyP9XeEWhYjc92bBNKjMS` (#1735) and `JyP9XfKzdaEXy9pwJCxzN` (#1736).
- Never say "FINMA-approved", "compliant" or "Swiss-regulated franc", and never imply a broker is a customer.

## Open questions

1. **Yuvraj: confirm the pivot.**
2. **Yuvraj: apply on Encode and create the project today.** It is still unclear whether missing Checkpoint 1 (Nov 22) blocks entry.
3. **Yuvraj: ask for VCHF** at Concordium office hours, 7:00 AM PT today, or approve someone asking. Have the new payment wallet's address ready.
4. **Yuvraj: approve a public home for the Agent Card, and pick one.** A secret gist is fastest, but permanently links the GitHub name `yuviji` to our testnet accounts. A neutral static host avoids that and needs a hosting account. See `app/agent-card/HOSTING-PLAN.md`.
5. Yuvraj: does the xAI agreement allow him to own this side project?
6. Project name. Simon suggests "Second Signature" as a placeholder.
7. **Agent name, before gate 2:** the card now says "Second Signature test agent", and Jony's hero says "Murmeli" (Swiss German for marmot; one quick web search found no company by that name). They should match. Change `NAME` in `app/agent-card/card.mjs` before hosting, because a later change means pinning again.
8. How long from revoke to a refused payment? The registry side took about 6 seconds in one run. Don't publish a number until gate 5 has several runs.

## Next steps

1. Yuvraj: answer open questions 1 to 5, and 7.
2. When `spike-registry` finishes: merge its handoff into this file without losing the pivot sections, then merge `worktree-spike-x402`, `worktree-spike-registry` and `worktree-gate2-card` into `main`. Expect conflicts in `STATE.md` and `app/spike/registry.mjs`.
3. Bob, new job `deposit-gate`: the four fixes above, then gates 1, 2, 4 and 5, in that order. For gate 2, once Yuvraj has approved, run the sequence in `app/agent-card/HOSTING-PLAN.md`. Stop at midnight and report GO or DROP.
4. Simon: grade `design/pitches/trusted-agents.png` and the twin on `worktree-jony`, and confirm the twin's headline. Re-check rivals on Tue Dec 8.
5. Jony, after gate 5: put Bob's values in `slip`, re-render both frames, re-grade C1, and send the PNGs back to Simon. No other screens before that.
6. After a GO: Bob does gates 6 and 7, then the one-page app. The README is rewritten to the new pitch.
7. Submit by Wed Dec 9, 12:00 PM PT.

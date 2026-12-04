# STATE — trusted-agents

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 5:00 AM PT (America/Los_Angeles) by Jony (closing `hero-slip`, on `worktree-jony`). Built on the main checkout's 4:52 AM copy, plus gate results read from `worktree-deposit-gates`.
Last session: `hero-slip`. The slip hero and its twin are drafted and graded. **Simon's gate: FAIL on C1, 26/27 (96%), keep the composition.**

## Project status

**Verdict: PIVOT (Simon, round 2).** The generic agent passport is dropped, and so is the kill switch as the headline, because a public rival (Xorv) already leads with it. Yuvraj has not confirmed the pivot yet.

- **New scope:** a deposit check for a FINMA-supervised Swiss broker. A client's AI agent pays in francs over x402. Before adding the sponsor signature, the broker checks that the wallet is still its client's. If it isn't, the broker doesn't sign and the payment is never sent.
- **Pitch:** Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment.
- **On-screen line:** The AI signed. The broker didn't.
- **Deadline:** **Wed Dec 9, 2026, 3:59 PM PT.** The event requires a public repo at submission.
- **Go/no-go: midnight PT tonight (Fri Dec 4).** Gates 2, 4 and 5 below must be green, or we drop the event. Simon expects GO.
- **Code:** spike scripts only, in `app/spike/`. Gates 1, 2 and 4 are green. In gate 4, #1735's wallet paid the broker 1 test CCD with both signatures, and a payment from the wrong wallet was refused. The wallet was given 20 CCD for that, so don't say it can't move money without a sponsor. Gate 5 (live revoke, then refusal) had not run when I checked at about 5:00 AM.
- **Merged on `worktree-merge-spikes`:** `worktree-spike-identity`, `worktree-spike-registry`, `worktree-spike-x402` and `worktree-jony`. The merge branch is not in `main` yet and not pushed. The gate 1, gate 2 and `deposit-gates` branches are not merged into it.
- **Design:** the slip hero and its twin are drafts. Simon's final gate is **FAIL on C1, 26/27 (96%)**, in `critique/simon-critique-r2.md` under "Design gate, Dec 4 (round 2)". His earlier draft said 24/27; he dropped its two extra NOs (T2, N3). Neither frame may be shown outside the team.
- **Canonical path:** `/workspace/projects/trusted-agents/` (branch `main`). `origin` is `https://github.com/yuviji/trusted-agents.git`. Keep it private until Yuvraj approves making it public. Leave `/workspace/projects/concordium-trusted-agents/` in place.

## Jobs

| Job | Bot | Status | Notes |
| --- | --- | --- | --- |
| scaffold | Bob | done | Folders, brief, worktrees, material. |
| readme | Bob | done, on main | Its kill-switch pitch is now stale. Rewrite after Yuvraj confirms the pivot. |
| spike-identity | Bob | done, merged | Three funded testnet accounts. Commit `a629e91`. |
| spike-x402 | Bob | done, merged | Sponsored x402 payment, registry gate, ZK proof. Commit `3e29450`. |
| spike-registry | Bob | done, merged | Agents #1735 (active) and #1736 (revoked). Commit `8ae5ca1`. |
| **gate1-wallet** | Bob | **done** | Issue #16. Branch `worktree-gate1-wallet`, on top of `8ae5ca1`. |
| **gate2-card** | Bob | **done** | Branch `worktree-gate2-card`, on top of `3e29450`. Pin commit `a0c4cc8`. |
| deposit-gates | Bob | running | Issue #18, branch `worktree-deposit-gates`. Gate 4 passed at 4:48 AM. Test agents #1737 to #1739 are registered for gate 5 (commit `4091488`). Read its own handoff. |
| **merge-spikes** | Bob | done | The four merges above. Not pushed. |
| **r2-critique** | Simon | **done** | Verdict PIVOT, go/no-go list, hero brief. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch, then by hero-slip. |
| hero-killswitch | Jony | superseded, parked | Do not render or ship it. Its last full handoff is `STATE.md` at `1652c22`. |
| **hero-slip** | Jony | **in progress: draft done, failed the gate on C1** | Job name `jony`. Refs #8. Fixes 3 and 4 can start now; 1 and 2 are blocked on Bob's run. |
| **swiss-slip-v3-gate** | Simon | **done** | FAIL on C1, 26/27. Keep the composition. |
| flow screens | Jony | not started | Wait until the hero passes Simon's gate. |

## Handoff: r2-critique (Simon)

**Status: done.** Committed on `main` in `eb25cd1`, with `critique/naming.md`.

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
1. **Done in gate 1.** #1735's wallet is now an account from the **owner's** identity (credNumber 1).
2. **Done in gate 1.** That wallet holds 0 CCD. Never use the faucet on it.
3. The x402 adapter is CCD only. Add token (PLT) support, because a wallet with 0 CCD can only pay in a token.
4. After a revoke, the registry still returns the agent's wallet. Always check `status` first.

**Gates** (full table in section 8 of the critique)

| # | Gate | Status | Target (PT) |
| --- | --- | --- | --- |
| 1 | Owner-identity payment wallet, 0 CCD, set on #1735 | **done** | done |
| 2 | Agent Card hosted and pinned, `badge_valid: true` | **done** | done |
| 3 | Two-signature sponsored payment | **done** (CCD) | done |
| 4 | Deposit loop on our agent: status, payer, owner and card all checked before co-signing | **done** (CCD), see `app/spike/RESULTS-gates45.md` on `worktree-deposit-gates` | done |
| 5 | Live revoke, then refusal, three runs, timed | open | Fri 11:59 PM |
| 6 | VCHF received and used over x402 | open | Sat noon |
| 7 | Owner's name disclosed to the broker by proof | open | Sun noon |
| 8 | CIS-8 link to an Ethereum key | **done** | done |

## Handoff: gate1-wallet (Bob)

**Status: done, nothing blocked.** Commit `49117a9` on `worktree-gate1-wallet`, not merged or pushed. Full detail, raw read-backs and limits: `app/spike/RESULTS-gate1.md` (written before gate 2, so it still says `badge_valid` is false).

**Done this session:** opened the wallet, pointed #1735 at it, read it back from the registry, tested the identity link, checked the three new explorer pages by eye, and scanned the committed files for secrets (none found).

- **Payment wallet:** [`4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH), 0 CCD, never used the faucet.
- **Deployed from the owner's identity, credNumber 1:** [`8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1), cost 0.
- **Set as #1735's wallet:** [`8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7), cost 18.773874 CCD, paid by the owner. Both registry reads return the new wallet and status Active.
- **Same identity: proven with the owner's seed, not visible on chain.** Publicly, both accounts only show the same identity provider, and so does the unrelated Testy Agent account. Do not say a broker can see the link. Showing it needs a proof from the holder (gate 7).
- **Wording on 0 CCD:** "can't move without a sponsor's signature" is true while the balance is 0. "Can't move without the broker" is not, because any sponsor could co-sign, and anyone could send the wallet CCD.
- **Not tested:** no payment has been made from this wallet. It holds nothing to send.
- **Key files** (in `app/spike/`): `03-deploy-account.mjs` and `07-agent-wallet.mjs` (now take a wallet role), `registry.mjs` (fresh nonce just before signing), `16-gate1-check.mjs` (read-only check), `owner-wallet-credential.json` (the public credential), `registry-record.json`.
- **New secret:** `owner-wallet.json` in the secrets directory. It holds only the wallet's own `signingKey`, not the owner's seed, so the agent can pay without being able to act as the owner.
- **One writer per account:** the nonce is read just before signing, but two jobs signing from the owner at the same instant could still collide.
- **For gate 4:** `loadAccount` in `x402-https.mjs` (x402 branch) derives keys from `seedHex`, so it can't load `owner-wallet` yet. Make it use `signingKey` when present, as `accountSigningKey` in `registry.mjs` does.
- **Two registry files:** `app/spike/registry.mjs` is the registry spike's (sign, submit, record), which gate 1 edits. The x402 helper of the same name is now `registry-call.mjs`.
- **To re-check:** `npm ci` in `app/spike/`, then `node 16-gate1-check.mjs` (read-only). Its "0 CCD and never sent a transaction" check will fail once the wallet is funded or its nonce moves.
- **Next for this job:** nothing. Continue with steps 2 and 3 under "Next steps".

## Handoff: gate2-card (Bob)

**Status: done. Gate 2 is green.** Committed on `worktree-gate2-card`, not merged or pushed.

**On chain now** (read back live after the pin: `badge_valid: true`, no issues)
- **Card URL (`agent_uri`):** `https://gist.githubusercontent.com/yuviji/2654ca3ef764a2734fd05014b120ed51/raw/9aba5588e9415d436b527075842f2c2c74031ec6/agent-card.json`
- **Card SHA-256:** `1e078f148970588f4ecb87925d7990bcd8261978ddd79f7d02cdd8b4faae2f0c`. It names the gate 1 wallet.
- **Pin transaction:** [`2ee0c9f3d23ea43b67eee80e34e1e5140107927cd1ee9ef7e9499b42d5579340`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=2ee0c9f3d23ea43b67eee80e34e1e5140107927cd1ee9ef7e9499b42d5579340), cost 19.209696 CCD, paid by the owner. One run: finalized after 6.0 s, `badge_valid: true` after 6.7 s.

**Who did what:** the Bob session wrote and tested the scripts and the plan (`1902f5c`) and published nothing. The gist and the pin (`a0c4cc8`) were done outside that session. Yuvraj's approval isn't written down in the repo.

**Files** (in `app/agent-card/` unless noted)
- `build-card.mjs <card-url> <out-file>`: writes the exact card and prints its SHA-256.
- `pin-card.mjs <agent-uri> <sha256> [--submit]`: without `--submit` it is a read-only check.
- `card.mjs`: the card's wording, ids and checks. `serve.test.mjs`: 7 tests, passing before the pin.
- `published/`: the live card, its URL, the gist id and `pin-run.log`. `sample/` is only a sample; never host it.
- `HOSTING-PLAN.md`: what is public, and the command sequence for the next card.
- `app/spike/contract-update.mjs`: signs and sends contract updates.

**Decisions**
- The card holds the plain raw URL and the chain holds the pinned one, because a card can't contain a URL that depends on its own bytes.
- The card has no person field, no image, and no endpoints or skills, because the agent has none.
- `build_agent_card` leaves out ERC-8004 fields the docs list (`type`, `services`, `x402Support`, `active`), so the script adds them.

**Watch out**
- **Don't delete the gist.** The badge would fail.
- **Any change to the name or wallet** means building, uploading and pinning again. The hosted check doesn't compare the wallet, but `pin-card.mjs` does.
- **The scripts are fixed to #1735.** Agents used for revoke takes need their own ids in `card.mjs` and their own cards.
- **For the merge:** on `worktree-gate2-card` the card scripts import `callRegistry` from `../spike/registry.mjs`. After the merge it lives in `../spike/registry-call.mjs`. `worktree-deposit-gates` (`9f1818a`) already has that import fixed.
- **To re-check,** after `npm ci` in `app/spike/`, from `app/agent-card/`: `node pin-card.mjs "$(cat published/agent-uri.txt)" "$(sha256sum published/agent-card.json | cut -d' ' -f1)"`

## Handoff: spike-registry (Bob)

**Status: done, merged.** Commit `8ae5ca1`. Costs, raw errors and read-backs: `app/spike/RESULTS.md`, section "Agent Registry and revoke". That section is older than gates 1 and 2, so its record of #1735's wallet and its `badge_valid: false` are out of date.

| Agent | Token ID | Badge | Status |
| --- | --- | --- | --- |
| A | 1735 | `JyP9XeEWhYjc92bBNKjMS` | Active. **Do not revoke it.** |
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

The second row was replaced by gate 1. These seven cost the owner 130.12 CCD in total.

- **A revoked agent gets HTTP 200 from `check-badge`, not 409.** Gate on `is_active`, or on `checks.status_active` in the body. Only `/v1/get-badge-JSON/{badge}` returns 409.
- **Revoke latency:** `is_active` turned false between 5.4 and 6.2 s after submitting. One run. This is not the time to a refused x402 payment.
- **The MCP defaults to mainnet.** Always pass `network: "testnet"`.
- **Submitting:** `PUT /v0/submitRawTransaction` takes the bytes of `serializeAccountTransaction`, without the version byte that `...ForSubmission` adds.
- **Key files** (in `app/spike/`): `registry.mjs` (sign, submit, record), `mcp.mjs` (hosted MCP client), `06` to `09` scripts, `10-registry-status.mjs`, `registry-record.json` (public hashes; also stops re-runs from sending twice).
- **Secret:** `external-keys.json` in the secrets directory, with the two throwaway Ethereum and Solana keys.
- **Decisions:** no metadata on chain, the Ethereum key attached to agent A, and no agent B because A accepted the reference.
- **One writer per account:** two jobs sending from the owner at once would collide on the nonce.
- **To re-check:** `npm ci` in `app/spike/`, then `node 10-registry-status.mjs` (read-only).

## Handoff: spike-identity (Bob)

**Status: done, merged.** Spike code is commit `a629e91`. Full detail and lessons: `app/spike/RESULTS.md`.

**Done this session:** fetched the owner's issued identity; wrote a browserless Test IDP flow and used it for agent and sponsor; deployed and funded all three accounts; checked balances, keys and explorer links; scanned the committed files for secrets (none found).

| Role | Address | Deployment tx | Faucet tx |
| --- | --- | --- | --- |
| owner | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) | [`765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f) | [`4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa) |
| agent | [`3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4) | [`3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973) | [`d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a) |
| sponsor | [`3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ) | [`46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d) | [`ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8) |

All six transactions are finalized and successful. Each account was funded with 20,000 test CCD. The owner has since paid registry fees (listed under spike-registry, gate 1 and gate 2).

- **Key files:** `app/spike/lib.mjs` (wallet proxy helpers), `01` to `05` scripts, `RESULTS.md`. Earlier research: `/workspace/trusted-agents-spike-handoff/FINDINGS.md`.
- **Secrets:** `/workspace/trusted-agents-spike-secrets/<role>.json`, `.idreq.json` and `.identity.json`, all mode 600. They are the only copy of these seeds. Never commit or print them.
- **Decisions:** one identity per role, fictional attributes, nothing revealed on chain, HTTPS wallet proxy only.
- **To re-check the accounts:** run `npm install` in `app/spike/`, then `node 05-status.mjs` (read-only).
- **Explorer links:** use the query-string format in the table. `testnet.ccdscan.io/transactions/<hash>` returns 404.
- **Session permissions:** they come from the worktree's untracked `.claude/settings.json`, and only applied once the workspace was trusted. A new worktree needs both.
- **Constraint:** gRPC port 20000 is blocked on this box (TLS cut), and `@x402/concordium` uses gRPC by default. The x402 spike below works around it over HTTPS with `submitRawTransaction`. The proxy's other route for sponsored transactions, `submitExtended`, exists on testnet but we have never sent anything through it.

## Handoff: spike-x402 (Bob)

**Status: done, merged.** Commit `3e29450`. Full results, raw errors and limits: `app/spike/RESULTS-x402.md`.

- **x402 payment: works.** The agent paid the owner 0.01 CCD and the sponsor paid the fee (5.320197 CCD). Three runs returned 200 in 6 to 9 seconds, all finalized: [`457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb), [`d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d), [`c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5).
- **No host with port 20000 is needed.** The wallet proxy's `submitRawTransaction` accepts V1 sponsored transactions.
- **Registry gate: works.** Revoked agent 15 gets 403, even with a valid signed payment attached, and nothing is taken. The same payment sent to the server for Active agent 1726 gets 200. Unknown agents and an unreachable registry also get 403.
- **ZK proof: works.** "18 or older, EU nationality" from the owner's identity was accepted by Concordium's hosted testnet verifier. A swapped challenge and a false age claim were refused.
- **PLT:** VCHF exists on testnet. None of our accounts holds any PLT, and none was requested.
- **Key files:** `x402-https.mjs` (HTTPS adapter), `registry-call.mjs` (`callRegistry`; it was `registry.mjs` on the spike branch, renamed in the merge), `10-facilitator.mjs`, `11-resource-server.mjs` (gate), `12-pay.mjs` (runs the whole payment and gate test), `13-grpc-evidence.mjs`, `14-zk-proof.mjs`, `15-plt.mjs`.
- **To re-run:** `npm ci` in `app/spike/`, then `node 12-pay.mjs` (spends 0.01 test CCD plus the sponsor's fee) or `node 14-zk-proof.mjs`.
- **Not done yet:** the payer is not tied to the agent id, which comes from `AGENT_TOKEN_ID`. Agents 15 and 1726 belong to other people. The server must compare the payer with the registry's `agent_wallet`.
- **Adapter limits:** CCD only, single-key accounts only, and the client must send an extra `senderPublicKey` field that standard x402 clients do not send.
- **Wording:** the proof hides name and birth date, but it names the owner's on-chain credential, so the same account can be recognised across services. Do not claim it is unlinkable.
- **Still to decide for the app:** whether the ZK check uses the hosted verifier (works now) or Verify & Access (reachable, untested).

## Handoff: hero-slip (Jony, job `jony`)

**Status: in progress.** The draft is done and Simon approved the composition. It can't ship until the four fixes below are in and he has seen the new PNGs. No work is half-finished in the worktree.

**Done in this session**
- Looked at the old red Swiss pay-in slip and the SIX QR-bill guide, and recorded what we take and what we leave out.
- Wrote the plan, then built the hero and its accepted twin from one source file, with a signature generator.
- Ran `impeccable` (critique guidance and detector only) and `deslop`, then self-graded 26/27 with C1 open.
- A separate later pass (`305edaf`, not this session) moved the headline punctuation. Simon graded that commit.

**Key files**
- `design/pitches/trusted-agents.png`: the hero, 3200 x 2000. Source: `design/pitches/src/trusted-agents.html`.
- `design/pitches/screens/01-deposit-received.png`: the twin. Source: `design/pitches/src/deposit-received.html`, which loads the hero file with `#accepted`, so the two can't drift apart.
- `design/pitches/hero-brief.md`: plan, references, what is real, findings and my grade.
- `design/pitches/trusted-agents-before.png`: the rejected v1 dashboard.
- Grade and evidence: `critique/simon-critique-r2.md` ("Design gate, Dec 4 (round 2)") and `critique/design-gate-dec4-v3-draft.md`. Neither is on this branch. Read them in `/workspace/design-kb/projects/concordium/`.

**Simon's required fixes**

| # | Fix | Blocked? |
| --- | --- | --- |
| 1 | Real values on both frames, from one agent's run: accepted deposit, revoke, refused deposit. Send the amount we want to show. Write the time as "13:08 CET" | Yes, on Bob |
| 2 | The name on the slip must be the name on that agent's card. Don't print "Second Signature test agent" on the hero | Yes, on Yuvraj and Bob |
| 3 | In "didn't", the apostrophe is fused to the "t". Open both sides to about 6 px (the `dx` values on line 183 of the hero source), then re-run `impeccable` and `deslop` on the final PNGs | **No** |
| 4 | One hand per signer. `sigPath` should pick the capital and letters from the signer's public key, and only spacing, slant and height from the payment's signature bytes. Otherwise the same agent signs differently on the two frames, like a forgery | **No.** Use a stand-in key until Bob sends the real ones |

**Values Bob needs to supply, all from one run with one agent.** They go in `slip` at the top of the script in `trusted-agents.html`.

| Field | Now | Needed |
| --- | --- | --- |
| `agent` | "Murmeli", invented | The name on the run agent's card |
| `badge`, `revokedAt` | Real values for #1736 (12:08:48 UTC, 13:08 in Zurich) | The same two for the run agent |
| `currency`, `amount` | VCHF 250.00, invented | What we really send |
| `agentSignature` | A payment hash | The agent's signature bytes, in hex. Two sets: the accepted deposit (twin) and the refused one (hero) |
| `brokerSignature`, `txHash` (twin only) | Hashes of two 0.01 CCD payments | The sponsor's signature bytes and the accepted deposit's hash |
| Public keys (new, for fix 4) | Not in the file | The agent wallet's and the broker's public keys, in hex |

**Decisions and design notes**
- Blue means someone signed. Nothing else we draw is blue.
- One white box per digit, as on the old slips. The stub fits up to three digits before the decimal point.
- The badge circle is as wide as the stub and sits on the signature line, so the row reads empty, signed, empty.
- The twin's headline, "So did the broker.", is approved.
- The typefaces stay. Simon's final gate accepts them.
- No product name on the slip until Yuvraj picks one. It would go at the right end of the "Deposit slip" strip.

**Watch out**
- **Show neither frame outside the team.** "The payment was never sent." isn't true yet, because #1736 never attempted one.
- The twin is worse. It shows the official badge for a revoked agent with no card. Its hash paid 0.01 CCD **to** #1736's owner, four seconds before #1736 was registered.
- Don't let a platform crop the hero. "Demo broker" is only in the footer, which a 16:9 or link-card crop cuts. Draw 16:9 and 1200 x 630 versions with the footer inside, after the gate passes.
- The kill-switch version is parked in `hero-brief-killswitch-parked.md` and `src/trusted-agents-killswitch-wip.html`. The second contains CipherHouse's badge string. Don't export it, and remove the string before the repo goes public.
- `hero-brief.md` has five errors Simon found. Fix them in the next pass: line 2 ends at x = 1395, not 1446; the PNG does not mark the placeholder name; the C1 note leaves out "The payment was never sent."; "Nothing we can't do" is wrong while we hold no VCHF; and the HTML comment calls `revoked_at` a placeholder, but it is real.
- `CLAUDE.md` differs between branches. This one has Direction v3 and `main` doesn't. `main` has the newer git rule (push the branch, open a PR) and this one doesn't. Keep both when merging.

## Standing decisions

- The check works only where a broker or service runs it. It does not freeze the wallet or cap spending.
- README images come only from `design/approved/`, after a recorded PASS from Simon, with relative paths.
- Never show another team's badge. `JyP9XUPBKKFFfuT9d642p` is CipherHouse's. Ours are `JyP9XeEWhYjc92bBNKjMS` (#1735) and `JyP9XfKzdaEXy9pwJCxzN` (#1736).
- Never say "FINMA-approved", "compliant" or "Swiss-regulated franc", and never imply a broker is a customer.
- From the readme job, before the pivot: the one-liner was "Pull the badge, and every service stops taking your agent's money", and the project name stayed Trusted Agents. The one-liner is stale. The name is open question 6.

## Open questions

1. **Yuvraj: confirm the pivot.**
2. **Yuvraj: apply on Encode and create the project today.** It is still unclear whether missing Checkpoint 1 (Nov 22) blocks entry.
3. **Yuvraj: ask for VCHF** at Concordium office hours, 7:00 AM PT today, or approve someone asking. The wallet address to give is `4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`. Ask for VCHF only, not CCD.
4. **Yuvraj: confirm you approved the public gist,** which permanently links the GitHub name `yuviji` to our testnet accounts. Also check whether its Git history shows a private email: clone it and run `git log --format='%an %ae'`. No such check is recorded.
5. Yuvraj: does the xAI agreement allow him to own this side project?
6. Project name. Simon now rejects "Second Signature" (a live Monad product has that name), "Countersign" and "Trusted Agents". Top pick: "Same Hands", then "The Slip". See `critique/naming.md`. Yuvraj to decide.
7. **Agent name. This blocks the hero (fix 2).** The hero says "Murmeli" (Swiss German for marmot; one quick web search found no company by that name). Every card pinned so far, including the three for gate 5 (#1737 to #1739), says "Second Signature test agent", which Simon rejects. He recommends a card that says "Murmeli" on the agent used for the final run. Yuvraj to decide. The last recorded pin cost about 19 test CCD.
   - The gate 4 deposit was 1 CCD. The hero needs one run that really sends the amount it shows, such as 250.00.
8. How long from revoke to a refused payment? The registry side took about 6 seconds in one run. Don't publish a number until gate 5 has several runs.

## Next steps

1. Yuvraj: answer open questions 1 to 5, and 7.
2. Review `worktree-merge-spikes` and merge it into `main`. After that, merge gates 1 and 2. `worktree-deposit-gates` already joins their code (`9f1818a`) with the same `registry-call.mjs` rename, so merging it brings both. Expect a conflict in `STATE.md`.
3. Bob: finish `deposit-gates` with gate 5, using #1737 to #1739 and never #1735: pay once, revoke, and time the refusal of the next payment. Stop at midnight and report GO or DROP. After a GO, and once Yuvraj settles question 7, do one final run for the hero with a fresh agent, a card with the chosen name and the amount the slip shows. Send Jony every value in the hero-slip table.
4. Jony, next session, now:
   1. Read `CLAUDE.md`, this file, and Simon's gate in `/workspace/design-kb/projects/concordium/simon-critique-r2.md`.
   2. Do fixes 3 and 4 in `design/pitches/src/trusted-agents.html`, and correct the five errors in `hero-brief.md`.
   3. Render both frames with `design/render.sh <html> <png> 1600 1000` and look at them. Check that the agent's two signatures look like the same hand but not identical. Try about 24 made-up keys and signatures, so the real ones hold no surprise.
   4. Commit (refs #8), push `worktree-jony` and open a PR, as `main`'s git rule says. This session did not push.
5. Jony, after Bob's final run: put the values in `slip` (fixes 1 and 2), remove the DRAFT comments, re-render, run `impeccable` and `deslop` on the final PNGs, and send them to Simon. It ships at 25 or more with no hard fails. No other screens before that. Simon: re-grade, and re-check rivals on Tue Dec 8.
6. After a GO: Bob does gates 6 and 7, then the one-page app. The README is rewritten to the new pitch.
7. Submit by Wed Dec 9, 12:00 PM PT.

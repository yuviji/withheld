# STATE — trusted-agents

**Official design gate, Dec 4 round 2 (Swiss slip v3): FAIL on C1, 26/27 (96%).** Keep the composition. Comment recorded on yuviji/trusted-agents#8. Canonical: `critique/simon-critique-r2.md`, “Design gate, Dec 4 (round 2).”

**Jony, later on Dec 4:** the hero, the twin and both crops have been filled from Bob's one gate 5 run (`app/gate5-hero-run.json`, commit `9cdac00`, agent #1741) via `design/build-from-run.sh` in `REAL-RUN` mode. Simon passed the frames 27/27 (round 3). The name on the slip is `Agent 1741`, which now matches the Agent Card (gist revision `22b4d3c0`). The footer disclosure has been dropped. The on-chain pin still points at gist revision `f92f5375` (old name, `active: true`): never write that the card shows Revoked; only that the registry shows Revoked.

Living handoff notes. Every session reads this first and rewrites stale sections before exiting. A new session should be able to continue from this file alone. Do not append endlessly.

Last updated: 2026-12-04 5:15 AM PT (America/Los_Angeles) by Jony (slip-c1-pass, on `worktree-jony`)
Last session: `slip-c1-pass`, **done**. The slip frames are renamed, read every run value from one file, give each signer one hand, and have 16:9 and link-card versions. They still hold placeholder values.

**Merging this file:** Bob's copy on `worktree-deposit-gates` is newer for gates 4 and 5. Keep Bob's gate sections and this copy's design sections.

## Project status

**Verdict: PIVOT (Simon, round 2).** The generic agent passport is dropped, and so is the kill switch as the headline, because a public rival (Xorv) already leads with it. Yuvraj has not confirmed the pivot yet.

- **New scope:** a deposit check for a FINMA-supervised Swiss broker. A client's AI agent pays in francs over x402. Before adding the sponsor signature, the broker checks that the wallet is still its client's. If it isn't, the broker doesn't sign and the payment is never sent.
- **Pitch:** Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment.
- **On-screen line:** The AI signed. The broker didn't.
- **Deadline:** **Wed Dec 9, 2026, 3:59 PM PT.** The event requires a public repo at submission.
- **Go/no-go: GO, on Bob's branch.** `worktree-deposit-gates` records gates 2, 4 and 5 as green. Simon hasn't reviewed the results as far as this session knows.
- **Code:** spike scripts only, on Bob's branches. The loop works there with plain test CCD: deposit, four checks, the broker co-signs, the owner revokes, the next deposit is refused.
- **Merged on `worktree-merge-spikes`:** `worktree-spike-identity`, `worktree-spike-registry`, `worktree-spike-x402` and `worktree-jony`. The merge branch is not in `main` yet and not pushed. The gate 1, gate 2 and `deposit-gates` branches are not merged into it.
- **Design:** the slip hero, its twin and two crops in `design/pitches/` are now filled from the gate 5 run (agent #1741, CCD 1.00, 14:03 CET). Official gate is still FAIL on C1 until Simon re-grades. The twin is public-eligible pending that pass, because it is the same run. Spec: `design/pitches/hero-brief.md` and `critique/jony-hero-brief.md`.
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
| deposit-gates | Bob | gates 4 and 5 green on its branch | Issue #18. Branch `worktree-deposit-gates`, up to `9cdac00` (the hero run, 5:04 AM PT). Read its own handoff. |
| **merge-spikes** | Bob | done | The four merges above. Not pushed. |
| **r2-critique** | Simon | **done** | Verdict PIVOT, go/no-go list, hero brief. |
| hero-rerender | Jony | superseded | Replaced by hero-killswitch, then by hero-slip. |
| hero-killswitch | Jony | superseded, parked | Do not render or ship it. Its last full handoff is `STATE.md` at `1652c22`. |
| hero-slip | Jony | done, failed the gate on C1 | Refs #8. Continued by slip-c1-pass. |
| **swiss-slip-v3-gate** | Simon | **done** | FAIL on C1 only, 26/27. Keep the composition. |
| **slip-c1-pass** | Jony | **done** | Refs #8. Everything except the real values. On `worktree-jony`, not pushed. |
| slip-fill | Jony | **blocked on the agent's name** | One data file and one command. See the slip-c1-pass handoff. |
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
| 4 | Deposit loop on our agent: status, payer, owner and card all checked before co-signing | **done** (CCD), on `worktree-deposit-gates` | done |
| 5 | Live revoke, then refusal, three runs, timed | **done** (CCD), on `worktree-deposit-gates` | done |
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

## Handoff: swiss-slip-v3-gate (Simon)

**Status: done. FAIL on C1 only, 26/27 (96%).** The official grade is in `critique/simon-critique-r2.md`. An earlier draft (`critique/design-gate-dec4-v3-draft.md`, main checkout, uncommitted) said 24/27; Simon dropped its extra NOs on T2 and N3.

| Required before a re-gate | Status |
| --- | --- |
| 1. Real values, one run, one agent, both frames | **Open.** Bob's run exists. Its agent has the wrong name |
| 2. The name on the slip matches the card | **Open.** Yuvraj decides (open question 7) |
| 3. Loosen "didn't", then re-run `impeccable` and `deslop` | Done. Run both skills again after the real values go in |
| 4. One hand per signer | Done |

**Approved:** the composition, and the twin's headline "So did the broker." **Not done:** a cold human read, and the rival re-check due Tue Dec 8.

## Handoff: slip-c1-pass (Jony)

**Status: done. C1 is still NO, on purpose.** No real run value was rendered. Committed on `worktree-jony`, not pushed. No issue was closed or commented on.

**Done this session**
- **Names:** the failed name is off every slip frame, the before image, and their file names and page titles. Old to new names are in `MATERIAL.md`.
- **False line:** "The payment was never sent." became "Owner revoked this agent at HH:MM CET. The broker checked and did not sign." The old line would be false even in a real run, because the agent does send its signed payment to the broker.
- **One swap:** all run values are in `design/pitches/src/run.json`, marked `DRAFT-PLACEHOLDER`.
- **One hand per signer:** the key sets the letters, and the payment's signature bytes set only slant and pressure.
- **Crops:** a 16:9 and a 1200 x 630 version, redrawn with the headline, the gap and the footer inside.
- **Headline:** the gaps around the apostrophe in "didn't" are now about 6 px.
- `impeccable` and `deslop` re-run on these PNGs. My own grade is 26/27, with C1 the only NO.

**Files** (in `design/pitches/` unless noted)
- `deposit-slip-hero.png`, `deposit-slip-hero-16x9.png`, `deposit-slip-hero-1200x630.png`: the hero at three sizes. Drafts, internal only.
- `screens/01-deposit-received.png`: the twin. Internal only, never exported.
- `screens/signature-test-sheet.png`: one key, three payments, for each signer.
- `hero-v1-rejected.png`: the before image, rendered from `design/hero-v0-reference.html`.
- `src/run.json`, `src/deposit-slip-hero.html`, `src/deposit-received.html`, `src/sig-path.js`.
- `design/build-from-run.sh`: checks `run.json`, then renders all four frames.
- `hero-brief.md`: the copy candidates and their evidence, the field-by-field source table, measurements, grade and the "Do not claim" list.

**To finish C1**
1. **Get the name right first.** Bob's hero run (`app/gate5-hero-run.json` on `worktree-deposit-gates`, agent #1741) has every other value, but its card says "Second Signature demo agent". Simon has rejected that name, and it doesn't fit the receipt. A new agent whose card says "Murmeli" needs the same run.
2. Fill `run.json` using the table in `hero-brief.md`, "How to fill from Bob's run". Set `status` to `REAL-RUN`. `brokerKeyHex` isn't in Bob's record: it is the public key of the `sponsor` account.
3. Run `design/build-from-run.sh design/pitches/src/run.json`, look at all four PNGs, run `impeccable` and `deslop`, then send them to Simon.

**Decisions**
- I added one field to the list I was given: `acceptedPaymentSigHex`. The agent signs a different payment on the twin.
- Placeholder keys, signatures and the hash are repeating patterns or zeros, so nobody can mistake them for real ones. The badge string and 13:08 CET are still #1736's.
- `render.sh` now lets Chrome read local files, because the page loads `run.json`. Opening the HTML by double-click shows an error instead of the slip.

**Watch out**
- **The amount.** Bob's run sent 1.00 CCD. The layout handles it (tested with made-up values), but the slip then says `CCD 1.00`, not `VCHF 250.00`.
- **The letters will change** with the real keys. The draft's M and G come from keys I chose.
- **README on `main`,** line 6, still names `design/pitches/trusted-agents.png` in a comment. There is no README on this branch, so fix it after the merge (issue #14).
- **Outside this repo,** these still use the old file names. I didn't edit them: `/workspace/design-assets/pitches/README.md:20`, `/workspace/design-kb/anti-slop.md:131` and its copies in `/workspace/projects/{codegeist,twilio,pico}/inputs/anti-slop.md:131`, `/workspace/projects/concordium-trusted-agents/CLAUDE.md:44` and `:47`, and `/workspace/projects/pitch-videos/CLAUDE.md:61`.
- **`/workspace/design-assets/pitches/concordium`** links to the main checkout's `design/pitches/`. It shows the old files until this branch is merged there, and then the old paths stop working.
- `src/killswitch-wip.html` contains CipherHouse's badge string. Don't export it, and remove the string before the repo goes public.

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
7. **Agent name. This is what blocks C1.** The slip says "Murmeli" (Swiss German for marmot; one quick web search found no company by that name). Bob's hero run used agent #1741, whose card says "Second Signature demo agent", a name Simon rejects in question 6. They must match. Simon recommends a card that says "Murmeli" on the agent used in the final run, which means a new agent and one more run. Yuvraj to decide.
   - Also for Yuvraj: may the form's printed text use Liberation Sans instead of Inter and Geist Mono? `CLAUDE.md` fixes the typefaces. This is Simon's T2 fix and doesn't block shipping.
8. How long from revoke to a refused payment? Bob now has several timed runs, recorded on `worktree-deposit-gates`. The slip and its copy still claim no number.

## Next steps

1. Yuvraj: answer open questions 1 to 5, and 7.
2. Review `worktree-merge-spikes` and merge it into `main`. After that, merge gates 1 and 2. `worktree-deposit-gates` already joins their code (`9f1818a`) with the same `registry-call.mjs` rename, so merging it brings both. Expect a conflict in `STATE.md`.
3. Bob: if Yuvraj agrees on "Murmeli", register a new agent with that name on its card and its own wallet, and repeat the hero run (`23-hero-run.mjs`). Also record the `sponsor` account's public key in the output. Never use #1735 for a revoke.
4. Jony (`slip-fill`): fill `run.json` from that run, build, look, run `impeccable` and `deslop`, and send the four PNGs to Simon. No other screens before that.
5. Simon: re-grade C1 on those PNGs, and re-check rivals on Tue Dec 8.
6. After a GO: Bob does gates 6 and 7, then the one-page app. The README is rewritten to the new pitch.
7. Submit by Wed Dec 9, 12:00 PM PT.

## Hero run fill (Jony, Dec 4, after gate 5 landed)

**Status: done on `worktree-jony`, not pushed. Simon re-gated: SHIP, 27/27, round 3.** The primary checkout was left on `main`. The run was read with `git show 9cdac00:app/gate5-hero-run.json`.

Filled `design/pitches/src/run.json` (`REAL-RUN`) and ran `design/build-from-run.sh`. Values: badge `JyP9XkoQHhjB7n1rU8zeW` (#1741, never #1736), CCD 1.00, revoked `14:03 CET` from `finalizedSeen` 5:03:45.237 AM PT (PT+9h = CET; block times not used), accepted hash `fd81ab73…fe5e6`, refused hash null ("No transaction." on the hero), signatures and keys from the file (broker public key derived from the sponsor account and checked on chain; signing key not recorded). The name on the slip is `Agent 1741`. That now matches the Agent Card at gist revision `22b4d3c0`; the footer disclosure has been dropped. The on-chain pin still points at `f92f5375` (old name, `active: true`).

Claim check: "The broker checked and did not sign." is true of this run (status `Revoked`, `brokerSignatureHex` null, `brokerSignaturesMade` 0). No claim that the wallet can't move without the broker (it still holds CCD). One agent, one wallet.

The twin is the accepted half of the same run and is public-eligible if Simon agrees. Crops keep the footer and "No transaction." inside the frame.

Official grade: SHIP, 27/27, round 3. The name on the slip now matches the Agent Card. See `design/pitches/hero-brief.md`.

## Round 3 should-fixes and README export (Jony, Dec 4)

**Status: done on `worktree-jony`, not pushed.** Simon's official grade is SHIP, 27/27 (comment on #8; write-up in `critique/simon-critique-r2.md` on the checkout where he wrote it). I did not comment on or close the issue.

Should-fixes landed: 16:9 footer last ink is 96.5 CSS px from the bottom edge; `1.00` keeps three leading amount boxes (two blank). `discloseDisplayName` is now `false` (the Agent Card was renamed to Agent 1741). The footer is “Concordium testnet. Demo broker.”

README export: `design/approved/` (full-res hero, twin, both crops), `design/readme/hero.png` (16:9), `screen-01.png` (twin, after the hero), `MANIFEST.md` (order, alt text, Simon pass Dec 4, 2026, round 3, 27/27, and the three conditions). `teaser.gif` is pending the reel. No rejected mocks. `main` was not touched; Bob handles #14.

## Card rename (Jony, Dec 4)

Bob renamed Agent Card #1741 to exactly `Agent 1741` at gist revision `22b4d3c0c6286c909b290e425726460ee3ccc533` (`active: false`, described as revoked). Verified. `discloseDisplayName` is false; the footer no longer says “Display name, not the Agent Card name.”

Caveat: the on-chain pin still points at gist revision `f92f5375` (old name, `active: true`). Never write that the card shows Revoked. Only “the registry shows Revoked” is allowed. This is a data-label change only; Simon's pass remains Dec 4, 2026, round 3, 27/27.

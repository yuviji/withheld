# Results: gates 4 and 5 (issue #18)

**Superseded in part:** the broker now runs six checks, and the shared-wallet limit below is closed. See `RESULTS-wallet-binding.md`. The timings here are from before that change.

**Later run:** `../gate5-hero-run.md` repeats gate 5 on agent #1741, which has its own wallet. Use that one for the hero and the video.

Concordium **testnet**, real transactions only. The broker and the agent run on localhost. The registry, the wallet proxy and the chain are the real hosted ones. Times are PT on Fri Dec 4, 2026.

| Gate | Result |
| --- | --- |
| 4. Deposit loop on our own agent, four checks before co-signing | **PASS**, 4:48 AM |
| 5. Deposit, revoke, next deposit refused, three runs | **PASS, 3 of 3**, 4:51 to 4:54 AM. First refusal 0.61 to 0.67 s after the revoke was seen finalized, 5.4 to 6.5 s after it was sent |

**Asset: plain test CCD.** We hold no test token, so the payment wallet was given 20 CCD. While it holds CCD, "this wallet can't move without a sponsor" is not true. That line only works once deposits are in a token and the wallet holds 0 CCD.

## Who is who

| Part | Account |
| --- | --- |
| Client on file (agent #1735's owner) | `462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ` |
| Agent #1735's registered wallet (pays) | `4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH` |
| Broker (receives the deposit **and** pays the fee) | `3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ` |
| Wrong wallet (the unrelated "Testy Agent" account) | `3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4` |

**Funding:** the owner sent the wallet 20 CCD (no faucet), finalized 4:48:10 AM, fee 4.198978 CCD: [`4bb66ac396348546d430246d6850551df80ba9fff764a8cce27c9206be350f28`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=4bb66ac396348546d430246d6850551df80ba9fff764a8cce27c9206be350f28)

## How the broker decides

`POST /deposits` with `{"agentId": 1735}` returns 402 with x402 `exact` terms. The agent signs and sends the same request again with the payment. The broker (`20-broker.mjs`) runs four checks (`deposit-checks.mjs`), all read live from the registry:

| Check | Read with | Must be |
| --- | --- | --- |
| status | `is_active` | `Active` (the HTTP code of `check-badge` is never used) |
| payer | `get_agent_wallet` | the account that signed the payment |
| owner | `agent_of` | the client on file |
| card | `verify_agent_card` | SHA-256 of the served card equals the on-chain hash |

All four run when the request arrives, and **again inside the function that holds the broker's key, just before it signs**. If any check fails, or the registry can't be read, the answer is 403. The broker doesn't sign and nothing is sent to the chain.

## Gate 4: PASS

One run of `21-gate4.mjs`. Raw record: `gate4-run.json`.

| | Wrong wallet | Registered wallet |
| --- | --- | --- |
| Payment sent | 4:48:14 AM | 4:48:15 AM |
| Amount | 1 CCD, validly signed | 1 CCD |
| Status, owner, card checks | all OK | all OK |
| Payer check | **failed** | OK |
| HTTP answer | **403** | **200** |
| Broker signatures | 0 | 1 |
| Transactions submitted | 0 | 1 |
| Payer's balance and `accNonce` | unchanged (19,999.97 CCD, nonce 4) | 20 to 19 CCD |

**The accepted deposit:** [`641a4bdd24b65f7bf29a1572ffdf4f151d10574ceb3565dce9e80efaebbefce9`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=641a4bdd24b65f7bf29a1572ffdf4f151d10574ceb3565dce9e80efaebbefce9), finalized by 4:48:25 AM. The wallet paid exactly 1 CCD and no fee. The broker paid the 5.322058 CCD fee.

```json
{"amount":"1000000","blockHashes":["98e1a5657f9eb6c296880b87c3a1f704463c1de783d52480315bd052e7dcbdb9"],"cost":"0","outcome":"success","sender":"4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH","sponsor":{"cost":"5322058","sponsor":"3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ"},"status":"finalized","to":"3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ","transactionHash":"641a4bdd24b65f7bf29a1572ffdf4f151d10574ceb3565dce9e80efaebbefce9"}
```

## Gate 5: PASS, three runs out of three

Runner: `22-gate5.mjs`, one fresh agent per run. Raw record: `gate5-runs.json`.

**What each run does:** (1) the broker accepts a deposit, (2) the agent signs the **next** deposit while it is still Active, and a separate check with no signing key confirms that payment is valid, (3) the owner sends the revoke, (4) the signed payment goes to the broker as soon as the wallet proxy reports the revoke finalized. So the revoke is the only thing that changed. All four checks ran on every agent, including the card hash. Every refusal failed on `status` alone.

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Agent | #1737 `JyP9XgRUZbjToH4jT4L6h` | #1738 `JyP9XhWxVdEPdQJT8Y7C5` | #1739 `JyP9XicSRejKTXYJTJY8D` |
| Deposit of 1 CCD sent | 4:51:54.072 AM | 4:52:41.034 AM | 4:53:28.769 AM |
| Answer | 200 at 4:52:01.302 | 200 at 4:52:50.298 | 200 at 4:53:37.960 |
| Revoke sent | 4:52:06.760 AM | 4:52:55.373 AM | 4:53:41.668 AM |
| Revoke seen finalized | 4:52:11.492 AM | 4:53:01.149 AM | 4:53:47.511 AM |
| Next deposit answered | **403** at 4:52:12.122 | **403** at 4:53:01.814 | **403** at 4:53:48.120 |
| **Revoke seen finalized to first refusal** | **0.630 s** | **0.665 s** | **0.609 s** |
| **Revoke sent to first refusal** | **5.362 s** | **6.441 s** | **6.452 s** |
| Broker signatures / submissions after the revoke | 0 / 0 | 0 / 0 | 0 / 0 |
| Wallet `accNonce`, before and after the refusal | 3, 3 | 4, 4 | 5, 5 |
| Wallet balance (CCD), before and after | 18, 18 | 17, 17 | 16, 16 |
| Broker balance (CCD), before and after | 19,975.395293, same | 19,971.073235, same | 19,966.751177, same |

"After" was read 20 seconds after the refusal, longer than any deposit took to finalize.

**Transactions** (all finalized, outcome success)

| | Accepted deposit | Revoke |
| --- | --- | --- |
| #1737 | [`ce1f2e25e7b1606e94ef8f649df7e09458d677f20b3b7dc28b0445eb5deabd26`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ce1f2e25e7b1606e94ef8f649df7e09458d677f20b3b7dc28b0445eb5deabd26) | [`365fa993d16540e9aa29a2fd396f8daba827f0f27839359a3dc9da0d189ebd88`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=365fa993d16540e9aa29a2fd396f8daba827f0f27839359a3dc9da0d189ebd88) |
| #1738 | [`755c3e1c7905a3db22c48c799e7461141622420b1c4bcd17a84c2a812e5f3566`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=755c3e1c7905a3db22c48c799e7461141622420b1c4bcd17a84c2a812e5f3566) | [`9433c171e07b764a3d4f8c836ac0959e033018591f52713c43ac02c4eeb5de90`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=9433c171e07b764a3d4f8c836ac0959e033018591f52713c43ac02c4eeb5de90) |
| #1739 | [`1e8ad7bcd4cd287703724c6df6604d575c70dd18aec8a301b8c77643a87fe67b`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=1e8ad7bcd4cd287703724c6df6604d575c70dd18aec8a301b8c77643a87fe67b) | [`e0efd759bdfc471bbacdc5297486ccdd35a7cf4e42a0c55f483683540ba9918d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=e0efd759bdfc471bbacdc5297486ccdd35a7cf4e42a0c55f483683540ba9918d) |

**Setup of the three agents**, all sent by the owner, all finalized:

| | Register | Set wallet to `4hij…xoQH` | Pin card |
| --- | --- | --- | --- |
| #1737 | `4de80d7a5d36ca4fefe1520dacb4985ce12896d9c482eca4646d4680645ab458` | `bebb269ac48318657c50ebcc5662a064736cdad6f8ffe6c5f7caebe1a2360d6e` | `fb67150e88a078ecb55c367835505d633213e01a9c309b13b8ca541d8abd11c7` |
| #1738 | `05f68ed2825d427d91b0e6e090c1bbc1b593d6536993d9855a64d7b0c11eeccb` | `3b1a7b3b1cdd50ee9107d7ba6c6fe756fcb97b6bf536a783b640db8b0207b0e6` | `849533247b01257ffea4ad042ff95ae4e2a85cb97a5e9a9c5732c9480475ec75` |
| #1739 | `0896367c3ac9f45960cd63e12cfe84fb9962f99161f568ac78f533848274840c` | `86f0ce8664cea8b9f740645b8637010da01e8c17292b1e2a9926ec3bd587d894` | `54c340089c8efffcb77e6cf1b78ba3f7d7a25208cc96122a79fbc6d478f93b56` |

- **One wallet can serve several agents.** The contract accepted the same wallet on all three and #1735, so no extra wallets were deployed.
- **Cards:** three files added to the existing secret gist. `agent-card.json` and its pinned URL are unchanged, and the gist is still secret. Each badge was `badge_valid: true` before its run.
- **After a revoke, the registry still returns the agent's wallet, and `check-badge` still answers HTTP 200** (with `badge_valid: false`). Seen on all three. Only the status check catches a revoke.
- **#1735 was not touched:** still Active with `badge_valid: true` when read after run 3.

## Refusal paths tested with altered answers

`20-broker.test.mjs`, 6 of 6 passing. This is **fault injection, not gate evidence**: a local relay passes calls to the real registry and changes one answer. It spends nothing.

- A revoke, or a wallet change, that lands between the first check and the signature: 403 at the `before-signing` stage.
- Wrong owner, card hash mismatch, no card, unreadable registry answer: 403 on request.
- Across all six, the broker signed nothing and the wallet didn't change.

## Limits

- **A payment doesn't name the agent.** The agent id is in the request, not in the signed transaction. If two Active agents share a wallet, revoking one doesn't stop that wallet from paying as the other. Our test agents share #1735's wallet, so the payment refused for #1737 would have passed every check if sent as #1735 before it expired. We didn't try it. In the product, give each agent its own wallet, or have the broker accept one agent per wallet.
- **A revoke can still land after the signature.** The last check happens just before signing, then each deposit took about 5 to 7 seconds to finalize. A revoke in that window doesn't stop that deposit.
- **The timings are three runs on one machine.** "Seen finalized" comes from polling the wallet proxy every 0.2 s plus network time. It isn't the block time.
- **The revoke doesn't freeze the wallet.** The wallet holds CCD and can pay its own fees, so it can still pay anyone who doesn't run this check.
- **The broker trusts Concordium's hosted registry service** for all four reads, and our own facilitator needs the extra `senderPublicKey` field described in `RESULTS-x402.md`.
- **CCD only.** Paying in a token (gate 6) is not built.

## Running it

Needs Node 24, `npm ci` in `app/spike/`, and the secrets directory described in `RESULTS.md`.

```
node 17-fund-wallet.mjs            # already done; does nothing if the transfer is recorded as successful
node 21-gate4.mjs                  # spends 1 test CCD plus the broker's fee; rewrites gate4-run.json
node --test 20-broker.test.mjs     # spends nothing

# A new gate 5 run needs a new agent. Labels D, E and F are used up. For label G:
node 06-register-agent.mjs G
node 07-agent-wallet.mjs owner-wallet G
#   build its card (AGENT_TOKEN_ID, AGENT_BADGE), add it to the gist, list it in ../agent-card/published/test-agents.json, pin it
node 22-gate5.mjs G                # permanent revoke
```

# Results: revoke-to-refusal on the current broker

Concordium **testnet**, real transactions, plain test CCD, Fri Dec 4, 2026, 5:55 to 5:58 AM PT (13:55 to 13:58 UTC). The broker and the agent ran on localhost. The registry, its indexer, the wallet proxy and the chain are the hosted ones.

**Result: the owner's revoke led to a refused deposit 9.4 to 10.7 s later.** Of that, 5.2 to 6.5 s was the revoke finalizing and us seeing it, and 4.2 to 4.4 s was our broker's answer. Three runs, three fresh agents, every check passed on the first attempt. Raw record: `retiming-runs.json`.

**This replaces "5 to 6.5 seconds from revoke to refusal"**, which was measured on the older broker, before the unique-wallet and memo checks. The broker code here is `main` at `1de4a78`, unchanged.

## Timings (seconds)

| | Run 1, #1746 | Run 2, #1747 | Run 3, #1748 | Median |
| --- | --- | --- | --- | --- |
| **Accept: signed deposit sent → broker's 200** | 16.908 | 17.493 | 14.199 | 16.908 |
| **Accept: signed deposit sent → deposit seen finalized** | 15.780 | 15.555 | 13.735 | 15.555 |
| **Revoke submitted → first 403** | **10.741** | **10.158** | **9.370** | **10.158** |
| **Revoke seen finalized → first 403** | **4.195** | **4.390** | **4.178** | **4.195** |
| 403 response time (POST → 403) | 4.195 | 4.390 | 4.178 | 4.195 |
| Revoke submitted → revoke seen finalized | 6.546 | 5.768 | 5.192 | 5.768 |

- **The fourth and fifth rows are equal** because the deposit is sent in the same millisecond we see the revoke finalized.
- **"Seen finalized" is up to 0.7 s late.** It is when our wallet-proxy poll first said so. The poll before it, asked 0.64 to 0.69 s earlier, still said no.
- **The 200 comes 0.5 to 1.9 s after finalization,** because the broker itself only looks every 2 s.

### Compared with before

| | Older broker (4 runs) | Wallet-binding run | **Now (3 runs)** |
| --- | --- | --- | --- |
| Accept: sent → 200 | about 7 to 9 | 12.9 | **14.2 to 17.5** |
| 403 response time | about 0.65 | 3.4 to 3.7 | **4.2 to 4.4** |
| Revoke submitted → 403 | 5.0 to 6.5 | not timed | **9.4 to 10.7** |

This is slower than the rough numbers we had (accepts about 13 s, refusals about 3.5 s). Since the wallet-binding run only one line of the broker changed, a description text, so the extra second or so is not from a code change. We did not look for the cause.

### Where an accepted deposit spends its time

From the broker's own log, in seconds:

| Step | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| First pass of the six checks | 4.1 | 4.6 | 3.6 |
| x402's own verification, then the second pass just before signing | 6.0 | 5.9 | 5.6 |
| Broker signs, submits, waits for finalization, answers | 6.8 | 7.1 | 5.0 |

## Times of each run

Dec 4, 2026, **PT (AM) / UTC**.

| | Run 1, #1746 | Run 2, #1747 | Run 3, #1748 |
| --- | --- | --- | --- |
| First deposit sent | 5:55:29.582 / 13:55:29.582 | 5:56:35.442 / 13:56:35.442 | 5:57:39.442 / 13:57:39.442 |
| Deposit seen finalized | 5:55:45.362 / 13:55:45.362 | 5:56:50.997 / 13:56:50.997 | 5:57:53.177 / 13:57:53.177 |
| Broker's 200 | 5:55:46.490 / 13:55:46.490 | 5:56:52.935 / 13:56:52.935 | 5:57:53.641 / 13:57:53.641 |
| Next deposit signed, agent still Active | 5:55:47.729 / 13:55:47.729 | 5:56:54.244 / 13:56:54.244 | 5:57:54.911 / 13:57:54.911 |
| **Owner submits the revoke** | 5:55:50.682 / 13:55:50.682 | 5:56:57.526 / 13:56:57.526 | 5:57:57.913 / 13:57:57.913 |
| Revoke seen finalized, next deposit sent | 5:55:57.228 / 13:55:57.228 | 5:57:03.294 / 13:57:03.294 | 5:58:03.105 / 13:58:03.105 |
| **Broker's 403** | 5:56:01.423 / 13:56:01.423 | 5:57:07.684 / 13:57:07.684 | 5:58:07.283 / 13:58:07.283 |

## Agents and transactions

Each agent had its own new wallet, `badge_valid: true` before the run, and was the only Active agent of that wallet. All three are now revoked for good.

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Agent | #1746, "Agent 1746" | #1747, "Agent 1747" | #1748, "Agent 1748" |
| Badge | `JyP9XrGowqDpGQCjxDtr9` | `JyP9XsNHsrik6XSVVLhuY` | `JyP9XtTmotDfvegFx7Xu3` |
| Wallet | `4fQPt6q8ZMwXuwQoKQzsWLcfz16CKwGELP6LVXov98aDvJTM9j` | `4FEXZit8ytx2xAecevhBv4YHqQ3aFi3t2X56eRP2ZNywhSTboR` | `3NG1DdSzJDTRvrAiN1i6LxPRzR4Co7HaGEV7NsmqdNBpR6H4U1` |

| Run | What | Hash | Block time (PT / UTC) | Fee (CCD) |
| --- | --- | --- | --- | --- |
| 1 | Accepted deposit, 1 CCD | [`d26e1930562badb2773b4ac72d3bab4ec42255a8b6e93735e79ee7f455998591`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d26e1930562badb2773b4ac72d3bab4ec42255a8b6e93735e79ee7f455998591) | 5:55:42 AM / 13:55:42 | 5.791531, broker |
| 1 | Revoke | [`f6b4086f9a78aa399ea472c15ff0f90ebfde8a6033dc82ce9f55125124a56640`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f6b4086f9a78aa399ea472c15ff0f90ebfde8a6033dc82ce9f55125124a56640) | 5:55:54 AM / 13:55:54 | 15.821789, owner |
| 2 | Accepted deposit, 1 CCD | [`2b873293cfc35aeedbc6e1d612d6cc16c6f7c582f2c8e0e4255ec340a75840d5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=2b873293cfc35aeedbc6e1d612d6cc16c6f7c582f2c8e0e4255ec340a75840d5) | 5:56:48 AM / 13:56:48 | 5.791531, broker |
| 2 | Revoke | [`842919b44f8d725c88bd97271b6b86c42f74e32076243aea7cbb58aaf8b50c40`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=842919b44f8d725c88bd97271b6b86c42f74e32076243aea7cbb58aaf8b50c40) | 5:57:00 AM / 13:57:00 | 15.821789, owner |
| 3 | Accepted deposit, 1 CCD | [`7794483d5f1c6bc716e3297e7e8a05f1a7b5e2d0db5f96ff55b31a03b0a80eac`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7794483d5f1c6bc716e3297e7e8a05f1a7b5e2d0db5f96ff55b31a03b0a80eac) | 5:57:50 AM / 13:57:50 | 5.791531, broker |
| 3 | Revoke | [`732f4f8fc59370c213e6eef603aa8959421ecc64b48efbe8f169f8607d1b71c2`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=732f4f8fc59370c213e6eef603aa8959421ecc64b48efbe8f169f8607d1b71c2) | 5:58:00 AM / 13:58:00 | 15.821789, owner |

All are finalized with outcome success, read again from the wallet proxy after the runs. The ccdscan pages were not opened in a browser. The setup transactions (funding, register, set wallet, pin card) are in `registry-record.json` under `I`, `J`, `K` and `hero-wallet-2` to `-4`.

## Nothing moved in the refusals

All three answers were **403** on the first pass of the checks, with `failed: ["status","walletAgents"]` and `brokerSignature: null`. The second one follows from the first: a revoked agent is no longer an Active agent of its own wallet. Payer, owner, card and memo all passed.

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Broker signatures on the refused payment | 0 | 0 | 0 |
| Transactions submitted | 0 | 0 | 0 |
| Wallet before the revoke: `accNonce`, CCD | 2, 19 | 2, 19 | 2, 19 |
| Right after the 403 (PT / UTC) | 2, 19 (5:56:02.455 AM / 13:56:02.455) | 2, 19 (5:57:08.679 AM / 13:57:08.679) | 2, 19 (5:58:08.302 AM / 13:58:08.302) |
| At least 20 s after the 403 (PT / UTC) | 2, 19 (5:56:22.394 AM / 13:56:22.394) | 2, 19 (5:57:28.646 AM / 13:57:28.646) | 2, 19 (5:58:28.296 AM / 13:58:28.296) |

The broker's own balance didn't change either. x402's own verification called each refused payment valid both before the revoke and after the 403, so it had not expired.

## Method

`25-retiming.mjs <label> <walletRole>`, once per agent, each with a newly started broker process. All times come from this machine's clock.

1. The agent asks for terms and signs a 1 CCD deposit. **The clock starts when that signed deposit is sent**, so the unpaid first request and the signing are not counted.
2. The broker answers 200. Meanwhile the script takes the transaction hash from the broker's log, as soon as the proxy has accepted it, and polls the wallet proxy for finalization.
3. The agent signs its next deposit **while it is still Active**.
4. The owner sends the revoke. **The revoke clock starts just before that request.** The script polls the wallet proxy, pausing 200 ms between polls.
5. As soon as the proxy says finalized, the signed deposit is sent. The broker answers 403.
6. Balances, nonces, broker signatures and submissions are read right after, and again at least 20 s later.

The order and the revoke measurements are the same as in `22-gate5.mjs` and `23-hero-run.mjs`, so the numbers can be compared. The only change to shared code is in `deposit-harness.mjs`, which can now report the transaction hash early. `20-broker.test.mjs` still passes, 15 of 15.

## Limits

- **Three runs in three minutes,** from one machine, on testnet. This is a range we saw, not a guarantee.
- **The deposit was only sent after the revoke was seen finalized.** We did not try one between the revoke being sent and finalizing. Such a deposit can still be accepted.
- **The time depends on Concordium's hosted services.** The broker waits for the registry's indexer to reach the node's latest block and then reads every agent (1,749 here).
- **Not done on purpose:** skipping the indexer read when another check has already failed. It would shorten the refusal, but it would also change what this measures. Time it again if that lands.
- **These are our broker's checks.** The registry and the contract still allow two Active agents to share a wallet.

## Setup and cost

| Per agent | CCD, paid by the owner |
| --- | --- |
| Register | 18.133303 |
| Set its own wallet | 17.386489 |
| Pin its card | 18.066173 |
| Revoke | 15.821789 |
| Send 20 CCD to the wallet | 20 + 4.203973 fee |

The owner paid 280.835181 CCD for all three and now holds 19,155.762851 CCD. Nothing came from the faucet. #1735 was not touched: it is still Active with `badge_valid: true`, and its wallet still holds 15 CCD.

- **Wallets:** `hero-wallet-2`, `-3` and `-4`, opened from the owner's identity (credNumbers 3, 4 and 5). Each still holds 19 CCD. Their keys are only in the secrets folder.
- **Cards:** added to the existing secret gist, each named "Agent" plus its id, with no personal data, and pinned by a URL that names the exact version. `agent-card.json` is unchanged. Copies and the pin log are in `../agent-card/published/`.
- **Not committed:** the three `hero-wallet-*-credential.json` files. Their content is public on chain, but `.gitignore` blocks the name.

**For another run:** the next free label is **L** and the next credNumber is **6**. Follow the same setup, then `node 25-retiming.mjs L hero-wallet-5`. It adds to `retiming-runs.json` and refuses an agent that was already used.

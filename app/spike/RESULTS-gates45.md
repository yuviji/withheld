# Results: gates 4 and 5 (issue #18)

Concordium **testnet**, real transactions only. The broker and the agent run on localhost. The registry, the wallet proxy and the chain are the real hosted ones. Times are PT on Fri Dec 4, 2026.

| Gate | Result |
| --- | --- |
| 4. Deposit loop on our own agent, four checks before co-signing | **PASS**, 4:48 AM |
| 5. Deposit, revoke, next deposit refused, three runs | not run yet |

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

## Gate 5: not run yet

## Running it

Needs Node 24, `npm ci` in `app/spike/`, and the secrets directory described in `RESULTS.md`.

```
node 17-fund-wallet.mjs   # already done; does nothing if the transfer is recorded as successful
node 21-gate4.mjs         # spends 1 test CCD plus the broker's fee; rewrites gate4-run.json
```

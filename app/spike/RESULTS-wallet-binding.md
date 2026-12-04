# Results: one payment wallet per Active agent (issue #18)

Concordium **testnet**, real transactions, plain test CCD, Fri Dec 4, 2026. The broker and the agent ran on localhost. The registry, its indexer, the wallet proxy and the chain are the hosted ones.

**Result: the hole is closed for this broker. Every check in the live run passed, on the first attempt.** Raw record: `wallet-binding-run.json`.

## The hole

A payment on chain names the paying wallet, not the agent. The registry contract lets several agents use one wallet. So a payment meant for one agent could be sent in the name of another agent with the same wallet, and pass the broker's four checks.

## The fix: two new checks in the broker

Both run with the first four, when the request arrives and again just before the broker signs. If either fails, or can't be read, the answer is 403.

| Check | What it does | Code |
| --- | --- | --- |
| `walletAgents` (required) | Reads the whole testnet agent list from the hosted indexer. The paying wallet must belong to **exactly one Active agent, the named one**. Revoked agents are ignored | `wallet-binding.mjs` |
| `memo` (extra) | The wallet signs the agent id and a one-time reference into the payment, as the transfer's memo: `agent 1735 deposit <32 hex characters>`. The broker checks both | `deposit-memo.mjs` |

**Why both.** The wallet check alone leaves one gap: a payment signed for agent B while B is Active can be sent as #1735 after B is revoked, until it expires (about 5 minutes). At that point only #1735 is Active with that wallet. Step 5 below tries exactly that, and only `memo` catches it.

**The helpers refuse too.** `06-register-agent.mjs` and `07-agent-wallet.mjs` now refuse a wallet that another Active agent has. Registering counts, because a new agent's wallet starts as the account that registers it.

**About the live read**
- **The indexer has no wallet filter.** It ignores `agent_wallet=` and returns everyone, so the check reads all agents (1,744 here) and filters them itself.
- **It waits for the indexer** to reach the node's latest block, so it can't miss a binding finalized before the check began.
- **It refuses an incomplete list**, or one from another network. The indexer's default network is devnet.
- **It compares accounts, not address text,** because one Concordium account has many valid addresses.

## Who has the wallet (read live at 5:25:22 AM PT, 13:25:22 UTC)

Wallet: `4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`

| Agent | Status | Registered wallet |
| --- | --- | --- |
| #1735 | **Active**, `badge_valid: true` | `4hij…xoQH` |
| #1737, #1738, #1739 | Revoked | `4hij…xoQH`, all three |
| **#1743 (agent B, new)** | **Active**, `badge_valid: true` | `4hij…xoQH` |

Active agents of that wallet: **#1735 and #1743**. After B was revoked: **#1735 only**.

## Setting up agent B

1. **5:24:08 AM PT (13:24:08 UTC): our helper refused.** Nothing was signed or sent:
   `refused: 4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH is already the payment wallet of Active agent 1735`
2. **Then we bypassed it on purpose** with `--shared-wallet-test`, to act like someone who doesn't use our helper. The contract accepted the shared wallet.
3. **Card:** `agent-card-1743.json` was added to the existing secret gist, with no personal data in the card. The gist is still secret, and `agent-card.json` is unchanged.

## The run

| Step | Sent (PT / UTC) | Answered (PT / UTC) | Answer | Failed check |
| --- | --- | --- | --- | --- |
| 2. Both Active, deposit names **B** (#1743) | 5:25:30.931 AM / 13:25:30.931 | 5:25:34.328 AM / 13:25:34.328 | **403** | `walletAgents` only |
| 3. Both Active, deposit names **#1735** | 5:25:57.303 AM / 13:25:57.303 | 5:26:01.001 AM / 13:26:01.001 | **403** | `walletAgents` only |
| 4. Wallet signs another payment for B, then the owner revokes B | signed by 5:26:22.838 AM / 13:26:22.838 | revoke seen finalized by 5:26:30.466 AM / 13:26:30.466 | finalized, success | |
| 5. B's payment sent as **#1735**, with fresh terms for #1735 | 5:26:37.927 AM / 13:26:37.927 | 5:26:41.428 AM / 13:26:41.428 | **403** | `memo` only |
| 6. #1735's own deposit | 5:27:04.554 AM / 13:27:04.554 | 5:27:17.469 AM / 13:27:17.469 | **200** | none |

In all three refusals the first four checks passed, so the old broker would have had no reason to refuse. Just before each one, x402's own check called the payment valid.

### Nothing moved in the refusals

Broker signatures: **0, 0, 0**. Submissions: **0, 0, 0**.

| Read | Time (PT / UTC) | Wallet `accNonce` | Wallet CCD | Broker CCD |
| --- | --- | --- | --- | --- |
| Step 2, before | 5:25:30.930 AM / 13:25:30.930 | 5 | 16 | 19,962.424308 |
| Step 2, after | 5:25:35.108 AM / 13:25:35.108 | 5 | 16 | 19,962.424308 |
| Step 2, 20 s later | 5:25:55.893 AM / 13:25:55.893 | 5 | 16 | 19,962.424308 |
| Step 3, before | 5:25:57.303 AM / 13:25:57.303 | 5 | 16 | 19,962.424308 |
| Step 3, after | 5:26:01.197 AM / 13:26:01.197 | 5 | 16 | 19,962.424308 |
| Step 3, 20 s later | 5:26:22.036 AM / 13:26:22.036 | 5 | 16 | 19,962.424308 |
| Step 5, before | 5:26:37.926 AM / 13:26:37.926 | 5 | 16 | 19,962.424308 |
| Step 5, after | 5:26:42.211 AM / 13:26:42.211 | 5 | 16 | 19,962.424308 |
| Step 5, 20 s later | 5:27:03.060 AM / 13:27:03.060 | 5 | 16 | 19,962.424308 |
| Step 6, before | 5:27:03.749 AM / 13:27:03.749 | 5 | 16 | 19,962.424308 |
| **Step 6, after** | 5:27:19.037 AM / 13:27:19.037 | **6** | **15** | **19,957.634405** |

### The accepted deposit

[`6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc), finalized, block time 5:27:14 AM PT (13:27:14 UTC).

- **The wallet paid exactly 1 CCD and no fee.** The broker received 1 CCD and paid the 5.789903 CCD fee.
- **The memo is on chain:** `agent 1735 deposit c2220954ed42c86b27f8b8405d9a090b`. So this payment does name its agent.

```json
{"amount":"1000000","blockHashes":["8dcee74384ce9dabf0aa4cbfee39994dd24ff71d048a548e66c671aedd450034"],"cost":"0","memo":"78336167656e742031373335206465706f736974206332323230393534656434326338366232376638623834303564396130393062","outcome":"success","sender":"4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH","sponsor":{"cost":"5789903","sponsor":"3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ"},"status":"finalized","to":"3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ","transactionHash":"6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc"}
```

## HTTP answers

The status, payer, owner and card checks were `ok: true` in all four answers and are left out here. Full bodies are in `wallet-binding-run.json`.

Step 2, names B, **403**:

```json
{"deposit":"refused","agentId":"1743","stage":"on-request","failed":["walletAgents"],"brokerSignature":null,
 "checks":{"walletAgents":{"ok":false,"is":["1735","1743"],"mustBe":["1743"],"agentsRead":1744,"indexedHeight":51665803},
           "memo":{"ok":true,"is":"agent 1743 deposit bb84a5b9b14f61b194a3ec670e65cc77","mustBe":"agent 1743 deposit bb84a5b9b14f61b194a3ec670e65cc77"}}}
```

Step 3, names #1735, **403**:

```json
{"deposit":"refused","agentId":"1735","stage":"on-request","failed":["walletAgents"],"brokerSignature":null,
 "checks":{"walletAgents":{"ok":false,"is":["1735","1743"],"mustBe":["1735"],"agentsRead":1744,"indexedHeight":51665816},
           "memo":{"ok":true,"is":"agent 1735 deposit 494b78fc782e6eb1ec9c47eb01b598fc","mustBe":"agent 1735 deposit 494b78fc782e6eb1ec9c47eb01b598fc"}}}
```

Step 5, B's payment sent as #1735, **403**:

```json
{"deposit":"refused","agentId":"1735","stage":"on-request","failed":["memo"],"brokerSignature":null,
 "checks":{"walletAgents":{"ok":true,"is":["1735"],"mustBe":["1735"],"agentsRead":1744,"indexedHeight":51665836},
           "memo":{"ok":false,"is":"agent 1743 deposit f0e9e678aa10cb3d04883dd7425816de","mustBe":"agent 1735 deposit ce6a40fd04936690436963f2cb356e50"}}}
```

Step 6, #1735's own deposit, **200**:

```json
{"deposit":"accepted","agentId":"1735","amountMicroCcd":"1000000","payer":"4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH",
 "transaction":"6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc",
 "brokerSignature":{"0":{"0":"1c14a3e9aeab138101c1dd89075bd39b33394487bd9d6cad22fed32ccee26daa67fff8b9a72421eb78f32eaa9677f99f8513a0639539d44ef7040e293615110e"}},
 "checks":{"ok":true,"failed":[],"checks":{"walletAgents":{"ok":true,"is":["1735"],"mustBe":["1735"]}}}}
```

## Transactions (all finalized, outcome success)

| What | Hash | Block time (PT / UTC) | Fee (CCD) |
| --- | --- | --- | --- |
| Register B (#1743, badge `JyP9XnzN9kj2n2VRFEmPK`) | [`5ee87d41656dca76e9e6a9400daaf98c650e89bb51a4d40134408229e5e02bc0`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=5ee87d41656dca76e9e6a9400daaf98c650e89bb51a4d40134408229e5e02bc0) | 5:23:56 AM / 13:23:56 | 18.128131, owner |
| Set B's wallet to #1735's wallet | [`9cc56d2b429c8d9a9cad5a6ff59e92b8cf9236aa72238562b0c335a8a2f23b90`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=9cc56d2b429c8d9a9cad5a6ff59e92b8cf9236aa72238562b0c335a8a2f23b90) | 5:24:20 AM / 13:24:20 | 17.38153, owner |
| Pin B's card | [`38db7d97de924ec14f3459767cbf1e5eec0b3c64acf8a385194b1172a806f9cd`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=38db7d97de924ec14f3459767cbf1e5eec0b3c64acf8a385194b1172a806f9cd) | 5:24:40 AM / 13:24:40 | 18.066173, owner |
| Revoke B | [`7b14b3dd1761e000513c0f8d5d9c8e2a3f14b1b2c00a822f4ed000e56b5b32c5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7b14b3dd1761e000513c0f8d5d9c8e2a3f14b1b2c00a822f4ed000e56b5b32c5) | 5:26:26 AM / 13:26:26 | 16.001947, owner |
| **#1735's deposit** | [`6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc) | 5:27:14 AM / 13:27:14 | 5.789903, broker |

The finalized status comes from the wallet proxy. The ccdscan pages were not opened in a browser. #1735 was not revoked: it was Active with `badge_valid: true` after the run.

## Refusal tests with altered answers

`node --test 20-broker.test.mjs`: **15 of 15 passing**, 0 broker signatures, wallet unchanged. This is **fault injection, not gate evidence**. The nine new tests cover:

- **Wallet:** a shared wallet, the same account under a different address, a wallet that becomes shared after the first check, an incomplete agent list, and the wrong network.
- **Memo:** an older reference, no memo, a reference used twice, and a rewritten memo. x402 itself rejects that last one with 402, because the signature no longer matches.

## Limits

- **The contract still allows sharing.** Our broker and our helpers refuse it. Someone else's service may not.
- **Sharing a wallet blocks both agents** until one is revoked or moved to another wallet. A stranger can't cause this, because setting a wallet needs that wallet's signature.
- **It is slower.** The three refusals took 3.4 to 3.7 s and the deposit 12.9 s. Before, refusals took about 0.65 s and deposits about 7 to 9 s. The published "5 to 6.5 seconds from revoke to refusal" was measured **before** this change. Don't use it for the new broker without a new run.
- **A binding or revoke can still land after the last check,** in the seconds before the deposit finalizes.
- **The check trusts Concordium's hosted indexer and registry.** If either is down, deposits are refused.
- **Agents must sign the memo.** A standard x402 client signs none, so this broker refuses it.
- **The memo is public.** Anyone can see which agent made the deposit.
- **References are kept in the broker's memory.** Restarting it voids any terms it has handed out.
- **CCD only,** as before. Token payments need the same memo inside the token transfer.
- `21-gate4.mjs`, `22-gate5.mjs` and `23-hero-run.mjs` have not been re-run with the new broker.

## Running it

```
node wallet-binding.mjs <wallet-address>    # read-only: the Active agents of a wallet
node --test 20-broker.test.mjs              # spends nothing

# The live test needs a new agent each time, because it revokes it. For label I:
node 06-register-agent.mjs I
node 07-agent-wallet.mjs owner-wallet I                         # must refuse
node 07-agent-wallet.mjs owner-wallet I --shared-wallet-test    # sets up the bad case
#   build its card, add it to the gist, pin it
node 24-wallet-binding.mjs I                                    # overwrites wallet-binding-run.json
```

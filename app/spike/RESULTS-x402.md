# Spike results: x402 payment, registry gate, ZK proof, PLT

**Status (2026-12-04, about 4:11 AM PT): all four parts work on Concordium testnet from this box, over HTTPS only.** No chain, registry or verifier call is mocked. The resource server, facilitator and client run on localhost.

**We do not need a host with port 20000 open.** The wallet proxy accepts V1 sponsored transactions through `PUT /v0/submitRawTransaction`.

## 1. x402 payment: works

The agent paid the owner 0.01 CCD for one HTTP call, and the sponsor paid the network fee. `@x402/concordium` and `@x402/core` 2.33.0, `exact` scheme, network `ccd:4221332d34e1694168c2a0c0b3fd0f27`.

| Run | Transaction | HTTP | Block |
| --- | --- | --- | --- |
| 1 | [`457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb) | 200 in 9,149 ms | `753a4ed08ad0e6bbac6407b05c490e15b140832a213d80788a3465a483bc4854` |
| 2 | [`d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6c666a17997c5e2c812dfee20905488b9c0811c77bde5198dddaa604a58604d) | 200 in 8,327 ms | `a15248d74c5160e9490933c749787bf6c54d3a7be21cdc64368bbd2623859be0` |
| 3 | [`c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=c28fec7de2221728098dd52b047f61ac7d8e8493317330637c580f502e7583a5) | 200 in 5,985 ms | `95b2b1076471535152abfa2ed32eb0c11135e49b9df1756bae462dcf0a8bc374` |

All three are finalized with outcome `success`. Run 3 used the committed version of the code. CCDScan's API was also checked for runs 1 and 2 and reports `Success`. Balance changes were the same in runs 1 and 2, and run 3 passed the same check (agent paid only the price, sponsor paid the fee): agent -0.01 CCD, owner +0.01 CCD, sponsor -5.320197 CCD. Raw status of run 1 from the wallet proxy:

```json
{"amount":"10000","blockHashes":["753a4ed08ad0e6bbac6407b05c490e15b140832a213d80788a3465a483bc4854"],"cost":"0","outcome":"success","sender":"3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4","sponsor":{"cost":"5320197","sponsor":"3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ"},"status":"finalized","to":"462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ","transactionHash":"457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb"}
```

Also checked: sending the same payment again gives 402 `preflight_nonce_mismatch`. A payment that states someone else's public key gives 402 `sender_key_not_confirmed`.

### The adapter (`x402-https.mjs`)

The package's own code still builds, signs, checks and settles the payment. Only its gRPC calls are replaced:

| gRPC call | HTTPS replacement |
| --- | --- |
| next account nonce (client) | `GET /v0/accNonce/{address}` |
| account info (facilitator) | `GET /v2/accBalance/{address}` and `GET /v0/keyAccounts/{key}?onlySimple=y` |
| send transaction | `PUT /v0/submitRawTransaction`, body is the raw bytes from `Transaction.serializeBlockItem` |
| wait for finalization | poll `GET /v0/submissionStatus/{hash}` |

- **One addition to the payment payload:** `senderPublicKey`. The wallet proxy can find accounts by key but not keys by account. The facilitator only uses the stated key if the chain lists it for that sender. With gRPC this field is not needed, and a standard x402 client that does not send it will be refused by this facilitator.
- **Limits:** only single-key accounts, and only native CCD. PLT payments are not implemented.
- `submitExtended` was not needed and not tried.

Raw error from the unmodified package on this box (`13-grpc-evidence.mjs`), the same for client and facilitator:

```
RpcError: No connection established. Last error: Error: Client network socket disconnected before secure TLS connection was established. Resolution note: 
```

### SDK problems found (`@concordium/web-sdk` 12.1.0)

- `Transaction.getAccountTransactionHash` returns the wrong hash for V1 transactions. For run 1 it gave `02f73987…`, and the chain uses `457fc961…`. `sha256(Transaction.serializeBlockItem(tx))` matches the chain.
- Importing `/id`, `/web3-id` or `/wasm` before the package root can crash with `ReferenceError: Cannot access 'ContractDryRun' before initialization`. Import the root first.

## 2. Registry gate: works

`11-resource-server.mjs` asks the hosted registry MCP (`is_active`, network testnet) before any payment handling, on every request.

| Agent (`AGENT_TOKEN_ID`) | Registry says | No payment | Valid signed payment |
| --- | --- | --- | --- |
| 15 | `{"exists":true,"status":"Revoked","active":false}` | 403 `agent 15 is Revoked` | 403 `agent 15 is Revoked` |
| 1726 | `{"exists":true,"status":"Active","active":true}` | 402 with requirements | 200, paid |
| 99999999 | `{"exists":false,"status":null,"active":false}` | 403 `agent 99999999 is not registered` | not tested |
| 1726, registry unreachable | `fetch failed` | 403 `agent 1726 could not be checked` | not tested |

The "valid signed payment" in rows 1 and 2 is the **same** signed payment. The server for agent 15 refused it, and the agent's balance and nonce did not change. The server for agent 1726 then accepted it.

**What this does not show yet:**

- **The payer is not tied to the agent id.** The id comes from an environment variable. Agents 15 and 1726 belong to other people (1726 is CipherHouse's, a competitor), and our agent account pays. Once our own agent is registered, the server must also check that the payer is the registry record's `agent_wallet` (returned by `agent_of`).
- **No live revoke.** We used an agent that was already revoked. Time from revoke to refusal is still unmeasured.
- **The check runs once per request.** An agent revoked in the seconds between the check and settlement would still be served.

## 3. ZK proof: works

`14-zk-proof.mjs` proves "born before 2008-12-05 (18 or older) and nationality in the 27 EU countries" for the owner's account credential. The birth date and name are not in the proof.

| Check | Result |
| --- | --- |
| `getIdProof` with `IdStatementBuilder` | 2 proofs, for the owner's on-chain credential. **Not verified**: the web SDK exports no verifier for this older format. |
| The same claim as a verifiable presentation (`getVerifiablePresentation`), sent to Concordium's hosted testnet verifier | **200**, with our challenge and statement echoed back |
| Same presentation, challenge swapped | 400 `"Invalid cryptographic proofs: The credential was not valid.."` |
| False claim "age >= 60" | The SDK **produced a proof anyway**. The hosted verifier refused it with 400, same message. |
| False claim "nationality US or JP" | The SDK refused: `RuntimeError: unreachable` |
| Local `verifyPresentation` with the credential's commitments | valid |
| Local `verifyPresentation` without them | `The credential was not valid.` |

The hosted verifier is `POST https://web3id-verifier.testnet.concordium.com/v0/verify`, from Concordium's [create proofs](https://docs.concordium.com/en/mainnet/how-to/web3-id/create-proofs.html) page. Start of its answer in the last run:

```
{"block":"756b20841105bc684e29216db0d3243e3f08f6cf5bde62f61675d36886e6a654","blockTime":"2026-12-04T12:10:00.605Z","challenge":"1d075637833cc65d88c5c5a60f8b887a6019fb80a56cb71ea660ac8fc5e8cdf4", ...
```

**Does verification need an on-chain lookup over gRPC? Yes, but not by us.** A verifier needs the credential's attribute commitments from the chain. The SDK's helper for that (`getPublicData`) uses gRPC `GetAccountInfo`, and the wallet proxy has no equivalent route. The hosted verifier does the lookup itself, so a plain HTTPS POST is enough. In our local check the commitments were re-derived from the owner's own seed, which tests the maths but is not a real independent verification.

**For the product:**

- A service must compare the returned challenge and statement with what it asked for. A 200 only means "this presentation is valid".
- **The proof names the owner's account credential** (`did:ccd:testnet:cred:a3227b83…`), which links to the owner's public account. It hides name and birth date, but two services can tell it is the same account. Do not claim it is unlinkable.
- **Verify & Access** is also reachable: `https://credential-verification-service.testnet.concordium.com/verifiable-presentations/verify` and `/create-verification-request` answered an empty body with 400 `INVALID_JSON`. No real request was sent.

## 4. PLT check: no tokens held

- VCHF exists on testnet: "VNX Swiss Franc", 6 decimals, supply 500,000, not paused, no allow list, has a deny list, governance account `3JLFF6RGoKNL8V8ycvuwXU3ZCNRKh78ytdr92pTb5GADnjeDnx`.
- Owner, agent and sponsor all have `accountTokens: []`. None holds VCHF or any other PLT.
- The x402 package's default asset, USDR, is also on testnet, as is EURR. Both are 6 decimals, not paused and have no allow list. 33 PLTs are listed in total.
- No tokens were requested from anyone.

## Running it

Needs Node 24, `npm ci`, and the secrets directory described in `RESULTS.md`.

```
node 12-pay.mjs            # starts 10 and 11 itself, runs every payment and gate check, spends 0.01 test CCD + fee
node 13-grpc-evidence.mjs  # raw gRPC errors and the hash comparison; sends nothing
node 14-zk-proof.mjs       # proof, hosted verification, negative checks; writes proofs to /tmp
node 15-plt.mjs            # read-only
```

`12-pay.mjs` reads `REVOKED_TOKEN_ID` and `ACTIVE_TOKEN_ID` (defaults 15 and 1726). The "not registered" and "registry unreachable" rows came from running `11-resource-server.mjs` by hand with `AGENT_TOKEN_ID=99999999` and with `REGISTRY_MCP_URL` set to a closed port.

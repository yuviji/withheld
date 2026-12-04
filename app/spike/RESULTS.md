# Spike results

1. [Identity, account, faucet](#identity-account-faucet): scripts 01 to 05.
2. [Agent Registry and revoke](#agent-registry-and-revoke): scripts 06 to 10.

Agent #1735's payment wallet has changed since this was written. See [RESULTS-gate1.md](RESULTS-gate1.md).

# Identity, account, faucet

**Status (2026-12-04, 4:02 AM PT): done. All three steps work on Concordium testnet for owner, agent and sponsor, from this box, over HTTPS only.** Nothing is mocked.

## Accounts

| Role | Address | Account index | Balance |
| --- | --- | --- | --- |
| owner | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) | 20288 | 20,000 CCD |
| agent | [`3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4) | 20289 | 20,000 CCD |
| sponsor | [`3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ) | 20290 | 20,000 CCD |

Each account has its own seed and its own Test IDP identity (provider 0, identity index 0, credNumber 0). The people are fictional: "Testy Owner", "Testy Agent", "Testy Sponsor", born 1990-01-01, Germany. No identity attributes were revealed on chain.

## Transactions

All six are finalized with outcome `success`.

| Role | Step | Transaction |
| --- | --- | --- |
| owner | account deployment | [`765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=765bcac25780f13dafaa07d5bf084ae731488d1052cf6c3d11488d724198581f) |
| owner | faucet, 20,000 CCD | [`4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=4575cf6ab15701fc44635e481b61b5f50ef787e93df7f8c7a3f3c580de9f8daa) |
| agent | account deployment | [`3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3e4c46ee623afab241d6d4249feecf38951ee9ae1d1061c28f8673028e76e973) |
| agent | faucet, 20,000 CCD | [`d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d6a0eaad8107f4d91460c621f78b40df00aadbb484312bbc6f8f4fc61e614f5a) |
| sponsor | account deployment | [`46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=46080541669f9a69832ac55c64339c34e855260657b17d5262f04f4f0d53556d) |
| sponsor | faucet, 20,000 CCD | [`ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ca9120ab459d48444878e02f4c089f37684819c3ecf8fe41a9ca5c2c28088af8) |

## How it was checked

- `05-status.mjs` reads each account back from the wallet proxy: balance, both transaction outcomes, and that the public key derived from our seed is registered to the address.
- The locally computed deployment hash matched the proxy's `submissionId` all three times.
- The explorer links were rendered in headless Chrome. The owner deployment and owner account pages were checked by eye. For the other seven, only the short id was confirmed in the page text.

## What we learned

- **Finality:** 4 to 7 seconds from the first status poll to `finalized`, over six transactions, polling every 2 seconds. This is not a measurement of revoke-to-refusal time.
- **Account creation is free** (cost 0). The new account does not need CCD first.
- **The faucet gives 20,000 CCD, once per account.** A second call returns the same transaction.
- **Explorer links:** `https://testnet.ccdscan.io/transactions/<hash>` returns 404. Use `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=<hash>` and `...dentity=account&daddress=<address>`.
- **gRPC is blocked from this box**, confirmed: TCP to `grpc.testnet.concordium.com:20000` opens, then TLS fails with `curl: (35) TLS connect error: error:0A000126:SSL routines::unexpected eof while reading`.
- **Possible way round that for x402 and the registry:** the testnet wallet proxy has `PUT /v0/submitExtended`, documented for sponsored transactions, and `PUT /v0/submitRawTransaction`. Both answered an empty body with a parsing error (400), where an unknown route gives 404. `submitRawTransaction` has since carried seven real contract updates (see below). This spike did not send anything through `submitExtended`.

## Running it

Needs Node 24. Secrets are read from and written to `/workspace/trusted-agents-spike-secrets/` (mode 600), never this repo.

```
npm install
node 01-identity-request.mjs <role>   # seed and identity request
node 01b-issue-identity.mjs <role>    # submit to the Test IDP, no browser
node 02-fetch-identity.mjs <role>     # poll and save the identity object
node 03-deploy-account.mjs <role>     # create the account, wait for finalization
node 04-faucet.mjs <role>             # 20,000 CCD, confirm the balance
node 05-status.mjs                    # read-only check of all three
```

The owner's identity request was submitted by hand before these scripts existed, so `01b` has only been run for agent and sponsor. `03` and `04` are safe to re-run on an existing account.

# Agent Registry and revoke

**Status (2026-12-04, 4:24 AM PT): all four steps work on Concordium testnet, from this box, over HTTPS only.** The one thing missing is `badge_valid: true`, which needs a public Agent Card we are not allowed to publish yet. Nothing is mocked.

Contracts, from the hosted MCP's `contract_info` on testnet: CIS-8004 `<12802,0>`, CIS-8 `<12801,0>`.

| Agent | Token ID | Badge (Base58) | Status | Use |
| --- | --- | --- | --- | --- |
| A | 1735 | `JyP9XeEWhYjc92bBNKjMS` | Active | The x402 job uses this one. **Do not revoke it.** |
| C | 1736 | `JyP9XfKzdaEXy9pwJCxzN` | Revoked | Throwaway. |

There is no agent B. It was only needed if an external reference could not be added to an existing agent, and it can.

## Transactions

All seven were signed by the owner account, submitted through the wallet proxy, and are finalized with outcome `success`. Nothing was rejected on chain.

| Step | What | Entrypoint | Transaction | Finalized in block | Cost (CCD) |
| --- | --- | --- | --- | --- | --- |
| 1 | Register agent A | `CIS-8004.register` | [`8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8d2772140c49cc929b3005b6e0f7b7943a0f5ab2d8d611fa1e89ed87ce6c9c11) | `d6014e9ceda70c296b58b8f1c8a1e4ed3c5f69df3a79d16998f6af18473d025b` | 18.105425 |
| 2 | Set A's payment wallet to the agent account | `CIS-8004.setAgentWallet` | [`15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=15794c88e08a2961782dc8218b523704afde6370e8264a91a1fe582ae88590cc) | `a1f3180fba8973eaf0a4006b903a63881c234a86b5caf83282d475de339b34d7` | 17.35976 |
| 3 | CIS-8: bind a throwaway Ethereum key to the owner | `CIS-8.registerExternalKey` | [`b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b2f9a845ab9001687684b93616fb301b551de80b048d46fee862c042a6f33813) | `1bdb897810a78a5fba33be81c8d04964beb5de18a02de81db35bdc295b5feff6` | 18.767308 |
| 3 | CIS-8: bind a throwaway Solana key to the owner | `CIS-8.registerExternalKey` | [`fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd65202dede46c257f482ba41f68b933639fc9842bdd837e4c65f1801c7a91b0) | `90028ae4417cc79607032f40b990d173262f1fc808fa870e327168e85e6c2180` | 17.435164 |
| 3 | Attach the Ethereum binding to A as `external_reference` | `CIS-8004.setExternalReference` | [`6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6bb44afb8af215b1055b9e4f524e70bd61c6d3e008c10ea9b639496691ca69e4) | `687d6ca6f5de7bbdb039b0adf8f73e9ef9f206b0e1fdf849aa98bec298e95f75` | 26.383149 |
| 4 | Register throwaway agent C | `CIS-8004.register` | [`7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7e32b8ac19d49008508167319de907e25c6d445e9885daa9e6616ccc5c5c5769) | `3fc6eec739810da404319ec909110103e144cf4f2f940cf54791b0ed2e0929fe` | 18.105425 |
| 4 | Revoke agent C | `CIS-8004.revoke` | [`0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=0042fa75f78a863541fa336c1d51e8981e0cf6af4aa3986d6a63b935fef2a727) | `139aac3486e2721b84815b046f90b425f2657719b65c9c3b1835e4038891316e` | 13.966564 |

Total 130.122795 CCD. The owner's balance was 19,869.887205 CCD when first checked. That is 0.01 CCD more than the fees explain, because the agent account sent the owner 0.01 CCD at 12:08:34 UTC (`457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb`). This job did not send that transfer. The balance had risen by another 0.02 CCD by 4:25 AM PT while our nonce stayed at 8, so another job is probably paying into this account. Do not expect the balance to match the fees.

## What was read back

**1. Agent A.** `agent_by_token_address` returns token 1735, our owner account and status Active. `is_active` returns `{"exists":true,"status":"Active","active":true}`. `GET /v1/check-badge/JyP9XeEWhYjc92bBNKjMS` returns HTTP 200 with `on_chain_agent_found: true`, `status_active: true` and **`badge_valid: false`**. The only issue it lists:

```
{"severity":"error","field":"agent_uri","message":"no agent_uri set on chain — the agent has no card to check","expected":"an https URL to the agent card"}
```

To clear it, host an Agent Card at a public https URL and pin its SHA-256 with `build_set_agent_uri`. That is publishing, so it needs Yuvraj's OK. Agent A does not have to be registered again.

**2. Separate payment wallet.** `get_agent_wallet` went from the owner account to the agent account, `3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`, and the wallet nonce went from 0 to 1. The agent account's key signed the 162-byte proof (plain ed25519, no prefix) and the owner signed the transaction. The script rebuilds those 162 bytes itself and refuses to sign if the MCP's version differs.

**3. CIS-8 keys.** `owner_of_key` returned null for both keys before, and our owner account with status Active after. `agent_by_external_reference` with the Ethereum key returns agent A. An agent holds one external reference, so the Solana key is bound to the owner but not attached to an agent.

| Key | Namespace | Public key | Proof scheme |
| --- | --- | --- | --- |
| Ethereum | `eip155:1` | `043b3f0439e3ff3bba36d6760e0ecf46a64219904b6b720883c91b4e9a1a5ecd8abb43d09d3ceb2ada56b4efd82bc6371da39836a28eaa1f8a8dcf2824ed9d0451` | `ethereum-personal-sign` |
| Solana | `solana:mainnet` | `1319853d34dadd2adeaf8a842796ae70802195a3c4ac7b5b161481b6bdc538f2` | `solana-ed25519` |

Both private keys are throwaway, hold nothing, and exist only in `external-keys.json` in the secrets directory. The namespaces name Ethereum and Solana mainnet, but nothing was sent to either chain.

**4. Revoke.** `is_active` for C returns `{"exists":true,"status":"Revoked","active":false}`, and the record shows `revoked_at` 2026-12-04T12:08:48.605+00:00 and the reason "spike test". Agent A was still active afterwards.

**`check-badge` does not return 409 for a revoked agent.** It returns HTTP 200 with `checks.status_active: false` and this issue:

```
{"severity":"error","field":"status","message":"agent is not Active on chain","expected":"Active","actual":"Revoked"}
```

The 409 comes from `GET /v1/get-badge-JSON/{badge}`, which returned 200 before the revoke and this after:

```
409 {"error":"agent_revoked","message":"agent JyP9XfKzdaEXy9pwJCxzN (token_id 1736) is revoked; no badge is issued for a revoked agent"}
```

A service that only looks at the HTTP status of `check-badge` would let a revoked agent through. Gate on `is_active`, or on `checks.status_active` in the body.

## Revoke latency

**About 6 seconds from submitting the revoke to `is_active` returning false. This is one run, on testnet.** The clock starts just before the submit request, at 2026-12-04T12:08:45.059Z. Each check was polled separately, with a 400 ms pause between polls.

| Check | Last request that still saw the old state | First new answer received |
| --- | --- | --- |
| is_active=false | 5.4 s | 6.2 s |
| check-badge status_active=false | 5.4 s | 6.2 s |
| get-badge-JSON 409 | 5.8 s | 6.6 s |
| proxy finalized | 5.7 s | 6.5 s |

- The change happened between the two times in each row.
- Building and signing took another 1.0 s before the clock started. The proxy accepted the transaction after 0.2 s.
- The public checks flipped at about the same time as the proxy reported finalization. There was no sign of a long cache.
- This is revoke to badge flip. It is not revoke to a refused x402 payment, which depends on the seller's check and has not been measured here.

## What we learned

- **`PUT /v0/submitRawTransaction` works for contract updates.** Send the raw bytes of `serializeAccountTransaction`. The SDK's `serializeAccountTransactionForSubmission` adds a version byte, and the proxy rejects it before it reaches the chain. This was our first attempt, and it cost nothing:

  ```
  submitRawTransaction -> 400 {"error":1,"errorMessage":"Parsing input failed: Failed reading: Need at least one signature.\nFrom:\tBareBlockItem\n\taccount transaction\n\tsignature\n\n"}
  ```
- **The new token ID is in the transaction.** `submissionStatus` returns the contract events, and the Mint event holds the ID. The indexer is not needed.
- **The MCP defaults to mainnet.** Always pass `network: "testnet"`. The scripts refuse to sign for any other network or contract.
- **The MCP's `suggested_energy` was enough every time.** No dry run over gRPC was needed.
- **A new agent's payment wallet defaults to its owner account.**
- **`owner_of_key` returns the Ethereum key in compressed form** (`secp256k1-compressed`, 33 bytes) even when it was registered uncompressed. Do not compare the strings directly.
- **The Ethereum proof accepts a standard 65-byte wallet signature** (`r || s || v`, v = 27 or 28) over the `personal_sign` hash.
- **One writer per account.** The nonce comes from the account's finalized state, so two jobs sending from the owner at the same time would collide.

## How it was checked

- `10-registry-status.mjs` re-reads all seven transactions from the wallet proxy. Outcome, block and cost match the table.
- The registry's own event log (`agent_history`) lists the same transaction hashes for agents A and C.
- All seven explorer links were rendered in headless Chrome. Each page shows SUCCESS, and the block and cost match.
- The local transaction hash matched the proxy's `submissionId` for every transaction where the script compared them (six of seven; the revoke script did not compare, but the proxy and explorer both find the revoke by the local hash).

## Running it

`05` was already taken by the account check, so these start at `06`.

```
node 06-register-agent.mjs A    # register an agent, read it back
node 07-agent-wallet.mjs        # point A's payment wallet at the agent account
node 08-cis8-keys.mjs           # bind two throwaway keys, attach one to A
node 06-register-agent.mjs C && node 09-revoke.mjs   # revoke C and time it
node 10-registry-status.mjs     # read-only re-check, needs no secrets
node mcp.mjs is_active '{"token_id":"1735"}'         # any read from the hosted MCP
```

`registry-record.json` holds the public record of each step. A step recorded there as successful is not sent again, so every script is safe to re-run. To repeat the latency test, register a new letter and point `09` at it.

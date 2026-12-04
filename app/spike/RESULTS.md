# Spike results: testnet identity, account, faucet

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
- **Possible way round that for x402 and the registry:** the testnet wallet proxy has `PUT /v0/submitExtended`, documented for sponsored transactions, and `PUT /v0/submitRawTransaction`. Both answered an empty body with a parsing error (400), where an unknown route gives 404. **No real transaction has been sent through either yet.**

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

# Withheld product: live end-to-end run (Concordium testnet)

`app/judge/scripts/e2e-product.mjs`, run against the local dev server (`node app/judge/dev-server.mjs`, port 4431, file store) on **Sun Dec 6, 2026, 7:02 to 7:04 PM PT** (03:02 to 03:04 UTC, Dec 7). Everything goes through the HTTP API (`/api/v1/*`), and the agent reaches the shop over HTTP (`/shops/wine/*`, `transport: "http"`). Nothing is mocked. **11 of 11 checks pass.** Elapsed: 104 s. Owner proofs come from a fictional test identity's seed on our server ("Demo owner: a test key proves for a fictional owner"). The owner check ran over the wallet-proxy fallback, because gRPC fails from this machine.

`tx(h)` = `https://ccdexplorer.io/testnet/transaction/<h>`.

## Demo owner (fictional test identity, 21 or older), Agent 1865

| Step | Result | Transaction |
| --- | --- | --- |
| New demo owner: an account on the 21+ test identity, credential 12, `3c3MhG5f…4smTCZ` | deployed in 8 s | [tx(58f5f691…ed2e)](https://ccdexplorer.io/testnet/transaction/58f5f6910292fa8b63d622158f6468b4157e0d63a95897960304a7bec3faed2e) |
| Funded by the testnet faucet (20,000 CCD, one drop per account) | 13 s from start | [tx(68e17c1d…c9ce)](https://ccdexplorer.io/testnet/transaction/68e17c1d3aefa2b4c7988dfac1bbb2489b9609ea0c87dcc4e60d0e23711bc9ce) |
| Agent's own new wallet `3vprYkcT…r625V` (agent test identity, credential 7) | deployed in parallel with the register | [tx(737abaa3…af34)](https://ccdexplorer.io/testnet/transaction/737abaa3eea2255fb5d0522c35ddabff0a575531649e1502ccc809be309eaf34) |
| Registered as **Agent 1865** (badge `JyP9VGL5iUmknbSqkcn7S`) with `withheld.limit` = `25/60` and `withheld.walletIndex` | 15 s | [tx(e9c599f0…302b)](https://ccdexplorer.io/testnet/transaction/e9c599f0df8b029ee43ea4fdb451260e3984b049032bd0a015bd2a4bb192302b) |
| Wallet bound (setAgentWallet, signed by the wallet's key) | same block round | [tx(36d66567…0f29)](https://ccdexplorer.io/testnet/transaction/36d66567696717b579c2881d1537e7351a78e6a9a519430fd399e0431ac80f29) |
| Agent Card pinned: `https://withheld-omega.vercel.app/cards/1865.json`, SHA-256 `a2fc6bc3…31dd` | same round | [tx(547d8bc5…3253)](https://ccdexplorer.io/testnet/transaction/547d8bc521696c1ab2468dd07f4a38c994e414b462a933e0348441895bfa3253) |
| Owner funds the agent's wallet, 100 CCD | same round; agent ready 28 s after start | [tx(1abd0e51…7447)](https://ccdexplorer.io/testnet/transaction/1abd0e51ad80c9110766675a5f0d8f3cea51b8991e09481ce2e942d6242c7447) |
| "buy a red under 20 CCD": the planner picks Ridge Line Red 2019 (18 CCD); checkout gets a **402** with a one-time proof request | **waiting**: "Demo wine shop asks: are you 21 or older?" | — |
| Owner approves (one tap): the shop checks the proof once (verifier, binding, registry Active, credential = registry owner) and keeps it | approved, "21 or older. Name withheld." | — |
| The agent resumes, signs the x402 payment; the shop runs all 9 checks (payment, challenge, proof, binding, status, payer, owner, consent, limit), then co-signs as sponsor | **accepted**, 18 CCD; sender fee 0, shop sponsor fee 7.336368 CCD | [tx(5dc4c825…fdc3)](https://ccdexplorer.io/testnet/transaction/5dc4c82516e4135840d110345607f287cefb79af6427f7be5cfd6ab41510fdc3) |
| Owner stops lending "21 or older" to the wine shop (`withheld.consent.wine` = `withdrawn`) | on chain | [tx(f73524e4…45ce)](https://ccdexplorer.io/testnet/transaction/f73524e47f6a14b94a384e883aaa9bb9a02fbd765915b19c35fcd74adcd745ce) |
| Same instruction | **refused**, no transaction: "Owner stopped lending ‘21 or older’ to this shop." (consent `false`, every other check `true`) | — |
| Owner restores it (empty value) | on chain | [tx(f420837c…7f7e)](https://ccdexplorer.io/testnet/transaction/f420837cc93e41c6231880bd768a0d6093c338004ec48fc154c3fc4bf7c27f7e) |
| Same instruction, no new proof: the shop re-checks the kept proof | **accepted**, 18 CCD, sender fee 0 | [tx(6da695f7…ec15)](https://ccdexplorer.io/testnet/transaction/6da695f7afb605b3cdb6b176584451aa3c909378058d9479b34274dc6ce9ec15) |
| "buy the Old Vine Reserve" (32 CCD) | **refused by the agent**: "That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay." | — |
| Same, with `ignoreLimit` (a misbehaving agent tries anyway) | **refused by the shop**, no transaction: "Over Agent 1865’s limit of 25 CCD a payment. The shop didn’t sign." | — |
| Owner revokes Agent 1865 | on chain | [tx(82c72eda…243c)](https://ccdexplorer.io/testnet/transaction/82c72eda0179ae78db2bb30261dd8534bc7d4609ca38b93e8ba9fe28fb22243c) |
| "buy a red under 20 CCD" | **refused**, no transaction: "Owner revoked this agent." | — |

Both accepted payments, read back from the wallet proxy: `finalized`, `success`, sender `3vprYkcT…` (Agent 1865's wallet), `cost` 0, `sponsor` `2zJA3Lpa…GWJyw` (the wine shop) paying 7.336368 CCD, 18 CCD to the shop.

## Demo owner born 2008 (second fictional test identity), Agent 1866

| Step | Result | Transaction |
| --- | --- | --- |
| New demo owner `4koc5Gr4…dVQpYz` (owner2's identity, credential 4), faucet-funded | ready in 13 s | [deploy](https://ccdexplorer.io/testnet/transaction/49f6a8f36af514ce7d36cf4b618ecdeb35b316286705be1beb8c683b2fab0b2d), [faucet](https://ccdexplorer.io/testnet/transaction/febdf321aa6981214582630f453729fe9547a5924c0a5ce44f33465eb0dabe35) |
| Agent 1866 (badge `JyP9VHRZeWGgcigYp8B2c`), wallet `3tSXdFXe…wZ9Z`, limit 25/60 | registered, bound, pinned, funded | [register](https://ccdexplorer.io/testnet/transaction/e05a4ad7be378d674994926d11c5901e1a4fd7c711ac4715240f3e172a7b996b), [wallet](https://ccdexplorer.io/testnet/transaction/32657855db4e1d99a9d20aa8ffdb35835f97563b36177e5b5c8416f4dc1027d6), [card](https://ccdexplorer.io/testnet/transaction/c1e0ca6ac54a0242ef11c94f4efaff32ad8b47fc4ef8528e69dc3548c075c3f0), [fund](https://ccdexplorer.io/testnet/transaction/d4b512173e1428815d3a443cd73ab1893315cec5cb6427513f08de613a9bbd49) |
| "buy a red under 20 CCD" → 402 → the owner approves | **refused at Concordium's verifier** (proof `false`; binding and owner not checked): "Can’t prove 21 or older. The shop didn’t sign." | — |
| The agent resumes | **refused**, never pays | — |

## The owner's activity feed for Agent 1865 (`GET /api/v1/agents/1865/activity`), newest first

```
03:03:31Z refused        Owner revoked this agent.
03:03:25Z revoked        Owner revoked this agent.                                   82c72eda0179
03:03:21Z refused        Over Agent 1865’s limit of 25 CCD a payment. The shop didn’t sign.
03:03:19Z agent-refused  That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay.
03:03:15Z payment        Paid 18 CCD to the Demo wine shop for Ridge Line Red 2019. 21 or older. Name withheld.   6da695f7afb6
03:03:07Z registry       Owner lends ‘21 or older’ to the Demo wine shop again.       f420837cc93e
03:03:04Z refused        Owner stopped lending ‘21 or older’ to this shop.
03:02:59Z registry       Owner stopped lending ‘21 or older’ to the Demo wine shop.   f73524e47f6a
03:02:51Z payment        Paid 18 CCD to the Demo wine shop for Ridge Line Red 2019. 21 or older. Name withheld.   5dc4c82516e4
03:02:45Z waiting        Waiting for the owner: Demo wine shop asks: are you 21 or older?
03:02:41Z funding        Received 100 CCD from its owner.                             1abd0e51ad80
03:02:41Z registry       Its own wallet was bound in the registry.                    36d665676967
03:02:41Z registry       Agent Card pinned (its SHA-256 on chain).                    547d8bc52169
03:02:33Z registry       Registered in the Agent Registry.                            e9c599f0df8b
```

Times with a transaction are block times from the chain; the others are the store's records of what never reached the chain.

## Wallet owner, server side (no extension), Agent 1871

`scripts/wallet-owner-check.mjs 12`, Sun Dec 6, 2026, ~7:14 PM PT. The script plays the browser for the account `3c3MhG5f…4smTCZ` (our demo-owner test account, standing in for a judge's wallet account). It answers the sign-in challenge with a Concordium ID proof and signs exactly the `WalletTx` payloads the API returned, rebuilding each parameter from its `json` and ByteArray type `schema` with `serializeTypeValue`, as Concordium Wallet for Web does. **PASS.**

| Step | Result | Transaction |
| --- | --- | --- |
| `POST /owners/wallet/challenge` → proof → `POST /owners/wallet/session` | session for that account (verifier 200, our challenge, the credential that created the account) | — |
| `POST /agents` (wallet owner): the server deploys the agent's wallet `3RGs53BJ…Cm6` and returns the register payload | ok | [deploy](https://ccdexplorer.io/testnet/transaction/f60f1c04a9b5d00f1aea27bd7b527a00edd2dc00a7e76ec5bed92ed8ab8ebe61) |
| The "browser" signs the register | Agent 1871, limit `20/40` | [register](https://ccdexplorer.io/testnet/transaction/2f6fce47a733c945df49c1d43f7f3cbf275845bc11caf21504daec3ce0328ba9) |
| `POST /agents/attach`: the server checks the mint and the wallet index, returns wallet + card payloads, and funds the wallet from the demo treasury (40 CCD) | ok | [treasury fund](https://ccdexplorer.io/testnet/transaction/7d91486504b48b64017f7daacf3ff753e6b7c35f08e2a81a9f241bb687d45be8) |
| The "browser" signs setAgentWallet and setAgentURI | wallet bound, card `6fb9198d…baa` pinned | [wallet](https://ccdexplorer.io/testnet/transaction/d9e31a00c79e871218a9be1824bd340281fceb2310d385b9fe187a1432185ea3), [card](https://ccdexplorer.io/testnet/transaction/3b92b72c18930f51dd0e814ecdade6a78b3e14bcb5ea59f9e94f0b571d9ff535) |
| `POST /agents/1871/consent` `{lend:false}` returns a payload; the "browser" signs it | registry reads consent `false` | [consent](https://ccdexplorer.io/testnet/transaction/4de82bede5b79def36b50be6162e8c9e7bfb22f6002cc696d730196cf6f582d0) |

What this does **not** prove: that Concordium Wallet for Web accepts these payloads through its own `sendTransaction` and `requestVerifiablePresentation` UI. That needs the extension (`public/withheld/wallet-owner.mjs` is the browser code for it).

## Earlier runs the same evening (kept for the record)

- **Agent 1860** (demo owner `49vLkton…UzbMr8`, credential 9): the first agent creation through `createAgentDemo`, 17.8 s. Two probes before it found the registry's metadata limit. A 49-byte JSON limit value was rejected with `-7208 InvalidMetadata` (register [tx(03a75639…dceb)](https://ccdexplorer.io/testnet/transaction/03a756390ac12f0e84983b25ec21606d08c9a39ac2e74a6e80f4a09ec9b8dceb), setMetadata [tx(a266e28b…c56c)](https://ccdexplorer.io/testnet/transaction/a266e28b8b20a8db242f89c191a00e53f43fc89821b53fe6fee654e6d1a9c56c)). A one-byte initial value passed (register [tx(eff582dd…0976)](https://ccdexplorer.io/testnet/transaction/eff582dd6d50bbe73ff5da2c6436fe1e97af27d9ab54ce605b5554b7f9020976)), so the limit is now `25/60`. Agent 1859 is that probe's plain registration, with no wallet or card.
- **Agents 1861, 1862, 1863**: e2e attempts while fixing bugs. The shop's memo comparison missed the SDK's 2-byte length prefix, and the forced over-limit attempt hit x402's `preflight_insufficient_funds` because the wallet held only 24 CCD. 1861 and 1863 are revoked; 1863 has two accepted 18 CCD payments ([tx(f915f162…ea90)](https://ccdexplorer.io/testnet/transaction/f915f162891ff093aaf9454ccc2439f65bc686c4dbbfdf93cab51e34962dea90), [tx(602b5af3…43df)](https://ccdexplorer.io/testnet/transaction/602b5af38f1bc0a01f912af585b80cd093409c84a61f76139d71fb1950da43df)). 1862 and 1866 belong to born-2008 owners and never paid.

**Not yet true:** the Agent Cards of 1860–1866 are pinned at `https://withheld-omega.vercel.app/cards/<id>.json`, which serves them only once this branch is deployed. Until then the hosted badge check reports `card_fetched: false` for them. The bytes the deploy will serve were checked locally: `GET /cards/1860.json` on the dev server hashes to the pinned SHA-256.

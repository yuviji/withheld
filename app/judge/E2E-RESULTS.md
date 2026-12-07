# Withheld product: live end-to-end runs (Concordium testnet)

## Vercel preview with Upstash Redis and the Grok planner (latest): Dec 6, 2026, ~9:33 to 9:37 PM PT

Against the branch preview `https://withheld-git-lead-product-yuvijis-projects.vercel.app`, deployment of `7d9d8da`. `GET /api/v1`: `ready: true`, `store: "upstash-redis"`, `planner: "grok"`.

**Planner smoke** (`scripts/planner-smoke.mjs --base <preview>`, a signed direct call to `api/planner.py`): unsigned request → **401**; "buy two whites for a dinner, nothing over 12 CCD each" → **200 from Grok** (`grok-4-1-fast-non-reasoning`), `items: [{white-lake, 2}]`, why "Two white wines under 12 CCD each for dinner.", **951 tokens** (918 prompt, 33 completion), 1,524 ms in the function, 1,834 ms round trip; the same request again → `cached: true`, 131 ms. **PASS.**

**`e2e-product.mjs --base <preview>`: 14 of 14 checks pass** in 126 s (the Blob run took 284 s). Every run's `planned` event says **"planned by Grok"**; no fallback. Fresh plans 941 or 938 tokens and 1.0 to 2.2 s; cached plans 0 tokens and 0.08 to 0.7 s (the cache key includes the limit and today's spend, so a payment makes the next identical instruction a fresh plan). Grok picked the same bottles as the rule-based planner: "buy a red under 20 CCD" → Ridge Line Red 2019 at 18 CCD; "buy the Old Vine Reserve" → 32 CCD, refused by the agent's own limit check (and by the shop with `ignoreLimit`). Four fresh plans, about 3,760 tokens for the walkthrough.

| Step | Result | Transactions |
| --- | --- | --- |
| Demo owner (21+) `4pk7ZrZU…YhDH`, demo-adult credential 8 | ready in 17 s | [4f5ae9d1…](https://ccdexplorer.io/testnet/transaction/4f5ae9d1b94a0200b054e39a90961c41719ac091a567f29767fb14c085002a31) deploy, [e403a51c…](https://ccdexplorer.io/testnet/transaction/e403a51c2c88bf81189a45dfd9651cd75a30e0c67b27c0f9b91d86903b78d198) faucet |
| **Agent 1899** (`JyP9VuYTPMjJzqXKHbRXm`), wallet `4JC1MNzW…YcqWNVH`, limit 25/60 | ready | [9e8c29cb…](https://ccdexplorer.io/testnet/transaction/9e8c29cbd3cd1fb044934e0a63c426349598685545048ddca76ff0c5c50b6408) wallet, [a1104dd6…](https://ccdexplorer.io/testnet/transaction/a1104dd681a58b512f3430b49d20fafe886570a0f7cad575528e2782d5d390ed) register |
| "buy a red under 20 CCD" → waiting → approve (gRPC owner check) → resumed | **accepted**, 18 CCD; receipt with both keys and signatures | [06d567f6…](https://ccdexplorer.io/testnet/transaction/06d567f6273c31f771d1c80b1c90f76ec628316a86a98a615864da88998d6e7a) |
| Stop lending → same instruction | **refused**, nothing sent | [202e25de…](https://ccdexplorer.io/testnet/transaction/202e25dee6049e43c8355722bccf9bb033452c0adfc25c095515b25aa16b9ea4) consent |
| Restore → same instruction | **accepted**, 18 CCD | [27a33bbf…](https://ccdexplorer.io/testnet/transaction/27a33bbf9de3d3fb783e4e8d103b335e99de533f33c0592517eab09b02eb41b3) restore, [e3d18f3e…](https://ccdexplorer.io/testnet/transaction/e3d18f3e3b74aff34807f2736e8f789effeb79e9d0ed379e5f5a166ea8044867) payment |
| Over the limit (32 CCD) | refused by the agent; with `ignoreLimit` by the shop | — |
| Revoke → same instruction | **refused**: "Owner revoked this agent." | [750c5532…](https://ccdexplorer.io/testnet/transaction/750c55324301b4c2cb1f0d362686f9b9c7e86a5697134d5bc6e574b352d143b9) revoke |
| Born-2008 owner `3ibSZj3z…eCh`, **Agent 1901** (`JyP9VwjRFQjAf5zu5NKWX`) | approve answers 200 `refused` at the verifier; the resumed run is refused with its checks | [577ca325…](https://ccdexplorer.io/testnet/transaction/577ca325ee14ced83c892e6bf7343dbf817592c2d904f12f59b21a692e36fd21) deploy, [9b13f60e…](https://ccdexplorer.io/testnet/transaction/9b13f60e8892bf5b561cfeb4e4a4de49c63fa6b498e80abdcf209887dbeb1160) register |
| Activity (public vs owner), 281-character instruction, logout → 401 | as designed | — |

**Store on the preview:** every claim, activity line, logout, budget lease and shared rate cap went to Redis; **Blob: 0 operations** (the product no longer touches it when `KV_REST_API_*` is set). `GET /api/v1/budget` after the run: **15 counted writes** (month, day and hour), Redis **313 commands this month** in all, of which about 12 were the planner smoke before it: **about 300 Redis commands per full walkthrough**, the Grok planner's caps and cache included. Against the free plan's 500,000 a month (capped by us at 450,000) that is about 1,500 walkthroughs a month; an owner page polling activity adds no Redis commands beyond its cached reads (30 s per instance) and the logout check (once a minute). The shop was reached in process (`transport: in-process`): the protected preview doesn't let the function call its own `/shops` without the bypass header, which only the planner call sends.

## Vercel preview run with Vercel Blob: Dec 6, 2026, ~9:00 to 9:12 PM PT

Against the branch preview `https://withheld-git-lead-product-yuvijis-projects.vercel.app` (Vercel, protected; the scripts send `x-vercel-protection-bypass` from `VERCEL_BYPASS`), deployments of `58427c1` (e2e) and `10695ee` (wallet-owner check), with a real Vercel Blob store and the nine env vars. `GET /api/v1`: `ready: true`, `store: "vercel-blob"`, wine shop sponsor `2yHPLU4B…`.

- **Rewrites work:** `/api/v1/*`, `/shops/*` and `/cards/*` reach `api/product.mjs`. `/cards/1882.json` hashes to Agent 1882's pin (`f96fa373…`), `/shops/wine/checkout` answers 402, `/api/v1/owners/me` without a session answers 401 `{"line"}`.
- **The owner lookup uses gRPC on Vercel:** the owner check reads "credential held by the registry owner 3So875c1…; read from the gRPC node", at the grant and at the payment (from our machine it falls back to the wallet proxy).
- **Write-once claims on the real Blob store:** the preview's fresh store claimed demo-adult credential 5 and demo-born2008 credential 5, skipping 2 to 4 already used on chain by the local runs; the agent wallets came next on demo-agents.
- **`e2e-product.mjs --base <preview>`: 14 of 14 checks pass** in 284 s. Slower than locally: one accepted payment took about 70 s end to end and one plan about 40 s (cold instances; each call still under 300 s).

| Step | Result | Transactions |
| --- | --- | --- |
| Demo owner (21+) `3So875c1…3TGW`, credential 5 | ready | [b6504cba…](https://ccdexplorer.io/testnet/transaction/b6504cba2c3e2a5263ffe8a3c0cf2afb537465186b2d43d464a0caee568c761c) deploy, [282744dd…](https://ccdexplorer.io/testnet/transaction/282744dd9db949fd24fe5ea5ce22481553784a904f2b36327d0a0eb806a8b408) faucet |
| **Agent 1893** (`JyP9VnyZoCjk266ceBuzv`), limit 25/60, 100 CCD from its owner | ready | [56c5eec7…](https://ccdexplorer.io/testnet/transaction/56c5eec79f8e9d3a72dcca31c06caa31b1e947b86baf3b3e24e3644f5168f175) register, [5beb5624…](https://ccdexplorer.io/testnet/transaction/5beb5624ce214294098b634fa9172d42a958a6db5aed3b54e93625113acec4af) fund |
| "buy a red under 20 CCD" → waiting → owner approves (gRPC owner check) → resumed | **accepted**, 18 CCD, agent fee 0, sponsor `2yHPLU4B…` 7.319952 CCD; the receipt carries both public keys and both signatures | [d232ff8d…](https://ccdexplorer.io/testnet/transaction/d232ff8d018f906e7d1103a51e70a7e8ff33f4c6736994d6719ae81c52db77de) |
| Stop lending → same instruction | **refused**, nothing sent | [31ee9138…](https://ccdexplorer.io/testnet/transaction/31ee9138ad843a03d9e3304eef25c2c42064d6dd0ca651e1167efc4c0bc74099) consent |
| Restore → same instruction, no new proof | **accepted**, 18 CCD, agent fee 0 | [eedc4f54…](https://ccdexplorer.io/testnet/transaction/eedc4f54d611c8935d2898ab0f649da356be10b51fa2dd414296e4482af74976) restore, [b7dbfb16…](https://ccdexplorer.io/testnet/transaction/b7dbfb166e3a11cee42d86974a2a2ccc6bc34c8a6247d7a979bffebe90a6c3f4) payment |
| Over the limit (32 CCD) | refused by the agent; with `ignoreLimit` refused by the shop ("Over Agent 1893’s limit of 25 CCD a payment.") | — |
| Revoke → same instruction | **refused**: "Owner revoked this agent." | [94ad6f88…](https://ccdexplorer.io/testnet/transaction/94ad6f88f87a7d818d0d2fa7c1989659e670ec3984f7abb1b8b5875bab528837) revoke |
| Born-2008 owner `4dXVQGEK…3JT` (credential 5), **Agent 1894** (`JyP9Vp53jEEfrDLQ5uoXa`) | approve answers 200 `refused` at the verifier; the resumed run is refused with its checks | [ce92c1a9…](https://ccdexplorer.io/testnet/transaction/ce92c1a901ba966a94b1d2445ccbdb9529e415636332a2ab95c6b98f40ff71ff) deploy, [417397d4…](https://ccdexplorer.io/testnet/transaction/417397d4984290923a5dccbdcca5e228640d8b2834395273491bd5b3647c32c9) register |
| Activity (public: chain only; owner: plus "The Demo wine shop refused: …"), 281-character instruction refused, logout → 401 | as designed | — |

**`wallet-owner-check.mjs 5 --base <preview>`: PASS** (standing in for `3So875c1…`): Agent 1895, wallet `33zT3dNo…AHN` deployed at attach [414aa384…](https://ccdexplorer.io/testnet/transaction/414aa384a697d078d45b96ee587dfd944d5b0dc1253593a1e8fe6a0d99d03ed5), 50 CCD from the treasury once [73b64cb3…](https://ccdexplorer.io/testnet/transaction/73b64cb3bf0f399e17fb6b0c70b4d46f18f326f67ce570019a9e57d01e2ee9ac), register [125f1b0e…](https://ccdexplorer.io/testnet/transaction/125f1b0eaf29f1d364547bab7347625e376177d9162f966463647d07651dd100), bind [c96cbcdd…](https://ccdexplorer.io/testnet/transaction/c96cbcdd02802894e2a9fe34ce9b013839af8bbfb48559265e1479b793bc724a), card [7bef990f…](https://ccdexplorer.io/testnet/transaction/7bef990f1f28aaa5259787cb8a2bb6c3a6ce31c1790793e72a46299dd135d232), consent confirmed by `POST /tx/confirm` [53dabcb8…](https://ccdexplorer.io/testnet/transaction/53dabcb8a1c2815acbd8ad26fa828f46c9d8dea27528932eafeed0c27f67cbea).

**Blob budget on the preview (`GET /api/v1/budget`):** 30 counted writes after the e2e (13 store writes plus lease writes plus leased writes the instances never used: each Vercel instance leases its own five), 37 after the wallet check (its claim, a lease, one treasury funding counted). The dashboard's real operation counts weren't readable from here; the counter runs ahead of them by design.

## Round 3, local (Dec 6, 2026, ~8:45 PM PT)

Dev server, file store: **14 of 14** (13 plus the receipt's keys and signatures). Agents 1891 and 1892; accepted payments [ec6047e6…](https://ccdexplorer.io/testnet/transaction/ec6047e67916189f0a855702a66c0f81f71586617fc20a096bd57a8aba68de56) and [3c2bea49…](https://ccdexplorer.io/testnet/transaction/3c2bea495b24c475630241e4df76b8cef060a9ad8973a3b214eb17ca30c26df7), stop/restore [c49deb76…](https://ccdexplorer.io/testnet/transaction/c49deb7688f7affb653990f0b5bf4ef157804684a371a9c514c07530a8f065d9), [3a39ad2a…](https://ccdexplorer.io/testnet/transaction/3a39ad2a51cd53e8f26fc760b1b000223ed519d280cf5d3375001a842c9cb4b0), revoke [f3376f91…](https://ccdexplorer.io/testnet/transaction/f3376f91b85273248d837460c1fc74ce3d3144d295545b07c0f2224becc2fbff). Store: 13 writes and 18 counted by the budget (one instance), 44 reads.

## Round 2 (latest): stateless tokens, own sponsor, Dec 6, 2026, 8:18 to 8:22 PM PT

`node app/judge/scripts/e2e-product.mjs http://127.0.0.1:4431` against the dev server on branch `lead/product` (fresh file store, `WITHHELD_LOG_STORE=1`). Everything goes through the HTTP API, and the agent reaches the shop over HTTP. Sessions, the proof request, the owner's answer and the shop's grant are sealed tokens; the agent carries its grant on every later run. The wine shop pays fees from its own sponsor `2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1` (demo-agents credential 3). **12 of 12 checks pass**, 126 s. Owner proofs come from a deploy-only fictional test identity on our server ("Demo: a test key proves for a fictional owner").

| Step | Result | Transactions |
| --- | --- | --- |
| Demo owner (21+) `3dWPNBWk…83Qk`, demo-adult credential 2, faucet-funded | ready in 16 s | [64af6827…](https://ccdexplorer.io/testnet/transaction/64af682730ea3b5ff0c878b42e70d67fc320572fa7615a15f2206fec47c616c9) deploy, [f9df2c32…](https://ccdexplorer.io/testnet/transaction/f9df2c32acf594dac0da5863036a6ce7c726b51e914821cc440826d984c1db5a) faucet |
| **Agent 1882** (badge `JyP9VawGYvFXtiV74KicC`), wallet `3jMkWdx3…K1V`, limit `25/60`, funded 100 CCD by its owner | ready 17 s later | [6c35b929…](https://ccdexplorer.io/testnet/transaction/6c35b929340d70fb80697b0c23c370fdae517de7e20994778d936e5a371c5f32) wallet, [233d658b…](https://ccdexplorer.io/testnet/transaction/233d658ba9d76fb97267d3dc59d22eb29613fafa47cdfe57f36dbfea89aadaf7) register, [ea1a4088…](https://ccdexplorer.io/testnet/transaction/ea1a4088d28979710bb8fca8a83cc03e8a7e9855698e8697f7c48f914a37589d) bind, [ac76dc31…](https://ccdexplorer.io/testnet/transaction/ac76dc31a5eb24d1259897ff3cc066abf09568b13648669068afae101b9fa800) card, [f76e2ab3…](https://ccdexplorer.io/testnet/transaction/f76e2ab384839235c6f0a0e1904d547bc92e4d35d2ed8f01984ac036f8864e35) fund |
| "buy a red under 20 CCD" | **waiting**: "Demo wine shop asks: are you 21 or older?" (request token) | — |
| Owner approves | 200 `approved`, grant token returned (proof, binding, status, owner all `true`) | — |
| Resume with the request, the answer and the grant | **accepted**, 18 CCD, agent fee 0, sponsor `2yHPLU4B…` paid 7.313648 CCD | [0b6530ca…](https://ccdexplorer.io/testnet/transaction/0b6530ca1ec14a455b2f0ce85cef7fe030088e92b6092b8922eb414232845249) |
| Owner stops lending 21+ to the shop | on chain | [c16005f6…](https://ccdexplorer.io/testnet/transaction/c16005f6b00ccc9e0cfe6287532177c829b40578dc6eb4657ae3edc2273d577e) |
| Same instruction, with the grant | **refused**, nothing sent: "Owner stopped lending ‘21 or older’ to this shop." | — |
| Owner restores it | on chain | [2d8805fe…](https://ccdexplorer.io/testnet/transaction/2d8805fe39de7ab2182d6ffe653791d87b956d7fb99d9636491c0c3108f443a1) |
| Same instruction, no new proof | **accepted**, 18 CCD, agent fee 0 | [6e31b9d7…](https://ccdexplorer.io/testnet/transaction/6e31b9d73a15b870d263dbe68e899a4bc50127cd5e13323bcf28499f1fa1f010) |
| "buy the Old Vine Reserve" (32 CCD) | **refused by the agent**: "That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay." | — |
| Same with `ignoreLimit` | **refused by the shop**: "Over Agent 1882’s limit of 25 CCD a payment. The shop didn’t sign." | — |
| Owner revokes Agent 1882 | on chain | [6d819a16…](https://ccdexplorer.io/testnet/transaction/6d819a1611b54871f46cd939bd21fd83be5ff34c701a7f40e37fbafce6da205a) |
| Same instruction | **refused**: "Owner revoked this agent." | — |
| Demo owner born 2008 `38PjNiEu…yL2`, **Agent 1883** (`JyP9Vc2kUwkTiqiubvRNb`) | ready | [251a6f4b…](https://ccdexplorer.io/testnet/transaction/251a6f4b87fdd8af210762d96a772d963f89b4b20c1aff15e7aa6cebf275a0e6) deploy, [aba3e3cd…](https://ccdexplorer.io/testnet/transaction/aba3e3cd0ef11a69454ac8ba411e19fefc4cd04ec507cde92b53d0c4c165b16e) register |
| Run → owner approves | 200 `refused` at Concordium's verifier (proof `false`): "Can’t prove 21 or older. The shop didn’t sign." | — |
| Resume with that answer | **refused**, never pays; the result carries the checks | — |
| Activity without a session | chain events only (`private: false`) | — |
| Activity with the owner's session | adds the stored lines, e.g. "The Demo wine shop refused: owner revoked this agent." next to the registry's "Owner revoked this agent."; the waiting line shows `resolved: approved` | — |
| `GET /agents/1882/receipts`, then a receipt URL | two receipts; `/shops/wine/receipts/6e31b9d7…` read back from chain: Agent 1882, 18 CCD, `sponsoredByShop: true`, memo `agent 1882 wine dfba845d…` | — |
| Logout | `/owners/me` answers 401 afterwards | — |

Both payments, read back from the wallet proxy: `finalized`, `success`, `cost` 0, sponsor `2yHPLU4B…` paying 7.313648 CCD, 18 CCD to the shop.

**Store operations of this whole walkthrough:** 17 writes, 16 reads, 0 lists (two account claims plus two hint writes for the owners, the same for the agents, eight activity writes, one logout).

**Agent Cards** on the same server, against each agent's on-chain pin: 1882, 1873, 1871, 1865 and 1860 serve bytes whose SHA-256 is the pin (the older ones through the registry's wallet and card version 1); #1799 answers 404 (its card is pinned elsewhere).

### Wallet owner, server side (no extension), Agent 1884

`node app/judge/scripts/wallet-owner-check.mjs 2 http://127.0.0.1:4431`, ~8:22 PM PT, standing in for the demo-adult account `3dWPNBWk…` and signing exactly the `walletTx` payloads. **PASS**: sign-in by proof → `walletTx` register [8aac1501…](https://ccdexplorer.io/testnet/transaction/8aac15017235c4c4f88bb54e2bacf34425a6c37daa7bb445943989f10b5868b5) → attach streamed: Agent 1884 registered, its wallet `3jRMzWXD…D6z` deployed at attach [7d2cd46b…](https://ccdexplorer.io/testnet/transaction/7d2cd46b8373251f32006f2ac631f5f7d84c3ddce0db29b5ebb427ea2949696c), 50 CCD from the treasury [d025dabc…](https://ccdexplorer.io/testnet/transaction/d025dabc32bf826d181827da36d547c91308b9f734387fd3dd819478467e38f1) → bind [06ce0514…](https://ccdexplorer.io/testnet/transaction/06ce05146872b86a6dfd4e7dd444b28b75c42556e0b335e318b2c29ce8c7b385), card [94aa014f…](https://ccdexplorer.io/testnet/transaction/94aa014f07bc30b148d986f34a19eb10a9870d48fd527b19fd0e8a6b48371533) → consent payload sent and confirmed by `POST /tx/confirm` [8cb3ae26…](https://ccdexplorer.io/testnet/transaction/8cb3ae2648f8769fc313e064e362106830adf34c7cba7e84454f674763d2b5c0) → the registry shows limit 20/40, consent `false`, wallet balance 50.

## First run (Dec 6, 7:02 to 7:04 PM PT, earlier identities)

`app/judge/scripts/e2e-product.mjs`, run against the local dev server (`node app/judge/dev-server.mjs`, port 4431, file store) on **Sun Dec 6, 2026, 7:02 to 7:04 PM PT** (03:02 to 03:04 UTC, Dec 7). Everything goes through the HTTP API (`/api/v1/*`), and the agent reaches the shop over HTTP (`/shops/wine/*`, `transport: "http"`). Nothing is mocked. **10 of 10 checks pass** (an earlier version of this file said 11; the script had 10). Elapsed: 104 s. Owner proofs come from a fictional test identity's seed on our server ("Demo owner: a test key proves for a fictional owner"). The owner check ran over the wallet-proxy fallback, because gRPC fails from this machine.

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

## Re-run on the deploy-only identities (Dec 6, 2026, 7:25 to 7:28 PM PT)

The same script (`e2e-product.mjs`) against the dev server on port 4432 with a fresh file store, after the product moved to three new fictional Test IDP identities (`demo-adult`, `demo-born2008`, `demo-agents`; ARCHITECTURE.md "Seed isolation"). Issued 7:24 PM PT with `app/spike/01-identity-request.mjs`, `01b-issue-identity.mjs` and `02-fetch-identity.mjs`; the treasury, `demo-agents` credential 0 `35pmwttfT6Sf8k75g3rSCbetCzZRmpyHJj4XQwRXJjFFxkTqec`, was deployed in [tx(1fb07ab9…ff73)](https://ccdexplorer.io/testnet/transaction/1fb07ab9ab8b0d1cb052bd60aab39f02f9e348b2f0e9cb516e9bbe1b0ddbff73) and funded by the faucet (20,000 CCD) in [tx(f683e905…da67)](https://ccdexplorer.io/testnet/transaction/f683e905b22331e637a6bc02b9f61fb35e501fc39f9942a9c4fc0fcab992da67). **All 10 checks pass** (the script has 10 `expect` calls). Elapsed: 150 s.

| Step | Result | Transaction |
| --- | --- | --- |
| Demo owner (21+), `demo-adult` credential 1, `34MzP2uR…TKSKn` | deployed and faucet-funded in 13 s | [deploy](https://ccdexplorer.io/testnet/transaction/b2e1796df98382cecba7f8f16c173e45ba27b9b1bc206294dbea5cd586490ec8), [faucet](https://ccdexplorer.io/testnet/transaction/62726bbf6429e5b89957b35e5339ad0a93f8c15b23081f671d673801aaf14ace) |
| **Agent 1872** (badge `JyP9VPzTEfGFbU7FXTzyR`), wallet `4mXKf33a…CthA` (`demo-agents` credential 1), limit 25/60, card SHA-256 `2ac91501…729a` | ready 29 s after start | [wallet](https://ccdexplorer.io/testnet/transaction/2fdaa740fd628f7bd8ab051c5d15ac60fc92acca5d2b89fdba9ff32bb5a37e53), [register](https://ccdexplorer.io/testnet/transaction/1633f1bb9ed4cfc30f431acbae1e188c5a247cb98f5ef215c1cc0d0b21b5fe7b), [bind](https://ccdexplorer.io/testnet/transaction/a2a2da4c608ddca63a103582150c73c0f87a26f5f0e40c8b6d6302123e754c9a), [card](https://ccdexplorer.io/testnet/transaction/b4242ecc762d9be451ca4305219b4203854c0c97bd2b2474c70ae443ab434920), [fund 100 CCD](https://ccdexplorer.io/testnet/transaction/25383f2464b83eb92291566e266a06a9ca9efcc7c8a989c3435ec39231e76cce) |
| "buy a red under 20 CCD" → 402 → owner approves | waiting, then approved: "21 or older. Name withheld." | — |
| Resumed: 9 of 9 checks, shop co-signs | **accepted**, 18 CCD, sender fee 0, shop sponsor fee 7.311755 CCD | [tx(4a15ea58…3b26)](https://ccdexplorer.io/testnet/transaction/4a15ea5841c0541601790f6175873bf6987f453753ea06a35ab732f7ce8d3b26) |
| Owner stops lending "21 or older" | on chain | [tx(6a3b22e5…08a7)](https://ccdexplorer.io/testnet/transaction/6a3b22e596d294ae512aea38703bf02ae54b83e2e7f2ee07fd60991fdcb608a7) |
| Same instruction | **refused**, no transaction: "Owner stopped lending ‘21 or older’ to this shop." | — |
| Owner lends it again | on chain | [tx(1afec70b…028b)](https://ccdexplorer.io/testnet/transaction/1afec70b08c7c890e34ef4548c761966c121dd595d48042cd3009a821908028b) |
| Same instruction, kept proof re-checked | **accepted**, 18 CCD, sender fee 0 | [tx(d821b482…8eaa)](https://ccdexplorer.io/testnet/transaction/d821b482888f951bc6395dc45acb5e37c1ad7fb8c5ae5c4138e80d70ef5e8eaa) |
| "buy the Old Vine Reserve" (32 CCD) | **refused by the agent**: "That’s 32 CCD, over my limit of 25 CCD a payment. I didn’t try to pay." | — |
| Same, `ignoreLimit` | **refused by the shop**, no transaction: "Over Agent 1872’s limit of 25 CCD a payment. The shop didn’t sign." | — |
| Owner revokes Agent 1872 | on chain | [tx(c5a4fd2f…5960)](https://ccdexplorer.io/testnet/transaction/c5a4fd2f302bad561d232399c0fb3d29ca86a9ab9d1b822207a11641b3245960) |
| "buy a red under 20 CCD" | **refused**, no transaction: "Owner revoked this agent." | — |
| Demo owner born 2008, `demo-born2008` credential 1, `3R8jZug2…xqQ` | deployed and faucet-funded in 55 s (13 s in the earlier run) | [deploy](https://ccdexplorer.io/testnet/transaction/d0cb7d3a3c97a958d657dc6154b62d10cc5bd1aa3349811dccb9c5e009450657), [faucet](https://ccdexplorer.io/testnet/transaction/7503dbd54e8aeed58fe9a7189c40e27343deac28486e6394c23b38d517b43556) |
| **Agent 1873** (badge `JyP9VR5wAgmBRbM6DuQFK`), wallet `3nirrcEf…RuXpH` (`demo-agents` credential 2) | registered, bound, pinned, funded 60 CCD | [wallet](https://ccdexplorer.io/testnet/transaction/32b7ea049a483952081b6e78cd514eb957dcb2eebcfc9f6d7fac90997daf50d3), [register](https://ccdexplorer.io/testnet/transaction/88acb2fd277ef2b04f5a1ac0f6d1c178d473dbff4c44e2c91e4355c015373b22), [bind](https://ccdexplorer.io/testnet/transaction/d18248b5271ec3375f362a30781d0100899122aa4e5c02fdc6acef9c81ebf389), [card](https://ccdexplorer.io/testnet/transaction/5f41ef368fc602fa88c1e1da4c11d0581bb9369bb9fea6cb31103454d6902b0d), [fund](https://ccdexplorer.io/testnet/transaction/5a5a12f472027896e4a6663f8175aa74023c6d5b8641aa2773b31026b3555aaf) |
| "buy a red under 20 CCD" → 402 → owner approves | **refused at Concordium's verifier** (proof `false`): "Can’t prove 21 or older. The shop didn’t sign." The agent resumes and never pays. | — |

Both accepted payments, read back from the wallet proxy: `finalized`, `success`, sender `4mXKf33a…` (Agent 1872's wallet), `cost` 0, sponsor `2zJA3Lpa…GWJyw` paying 7.311755 CCD, 18 CCD to the shop. The owner's balance afterwards: 19,765.897953 CCD. Every account in the run derives from the new identities (checked against `loadIdentities()`: demo-adult 1, demo-born2008 1, demo-agents 1 and 2); the treasury wasn't needed, because the faucet answered both demo owners.

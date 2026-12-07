# Withheld pages: browser smoke on Concordium testnet

## Round 3 (restyled pages on the round-3 API), Sun Dec 6, 2026, about 9:23 to 9:40 PM PT

`scripts/ui-smoke.mjs` drove the pages with headless Chrome (playwright-core, system Chrome, macOS) against `node app/judge/dev-server.mjs` on Yuvraj's MacBook. Every click was a real page button, and every account, proof and payment is real on testnet. The same run re-shot `design/system/shots-live/` (1440 and 390, plus the extra sizes already there). The run log and transcript stayed in `/tmp/withheld-ui*`, outside the repo.

**Part 1: 21 or older, all PASS (Agent 1897, owner `31E3Tz4j…AnJs`).**

| Step | Transaction |
| --- | --- |
| Owner account deploy / faucet | [`b3a0dcc7…fad7`](https://ccdexplorer.io/testnet/transaction/b3a0dcc7b0419399e10f04922f6f498a884d070494489aa93f4560402cfffad7) / [`de39f062…d00f`](https://ccdexplorer.io/testnet/transaction/de39f06259d585bc7097cb408645ec409ee917b272ce40a5a5b72e3b2f3cd00f) |
| Agent: wallet, register, bind, pin, fund | [`d59aaa56…ae10`](https://ccdexplorer.io/testnet/transaction/d59aaa5600ef0818020e69525e119f796f48cce5f18a26a769c1daa725e2ae10), [`d34d2a6f…914f`](https://ccdexplorer.io/testnet/transaction/d34d2a6fef95ff804ab3c34be7601a05e7fe8c142b352f0038d4e93a101d914f), [`0a424ae1…68b3`](https://ccdexplorer.io/testnet/transaction/0a424ae1249876d8cdb0a54cce9ede91f0d36555d5d649e5188e9ce7426368b3), [`162eb1e8…9484`](https://ccdexplorer.io/testnet/transaction/162eb1e8dc6ba50dbceb2a2140ce667bb793c944c40c1813c172c50060029484), [`650339de…36bc`](https://ccdexplorer.io/testnet/transaction/650339de2b6139c73a59673897432f56bba80bccc53584e46d53076c7a4c36bc) |
| "buy a red under 20 CCD": proof in the console, **accepted**, 18 CCD, 9 checks pass, shop fee 7.34 CCD | `08d0d343772f108690b70bd0a44435c94b9c9f31a35b00891e2894c4b0e45570` ([`08d0d343…5570`](https://ccdexplorer.io/testnet/transaction/08d0d343772f108690b70bd0a44435c94b9c9f31a35b00891e2894c4b0e45570)) |
| Receipt page (read back from the chain): same transaction; hands from the signers' keys (no signatures on a read-back) | `/shop/wine/receipt/08d0d343…5570` |
| Shop checkout with the carried grant: 402 for 18 CCD to `2yHPLU4B…NzW1`, no proof needed | — |
| Owner activity: the answered "waiting" row shows "You proved it"; the payment row links its receipt | — |
| Stop lending → next run **refused** at `consent`, nothing paid | [`09654c35…5590`](https://ccdexplorer.io/testnet/transaction/09654c35b1ce8ea0e978e597fbe3f6bb54f4a9e130acd3a899b7f0b4d5a15590) |
| Lend again | [`3c8ae2f3…90d0`](https://ccdexplorer.io/testnet/transaction/3c8ae2f3957549d6dbe0c6f63458b1ab64253695840500a0e1115495481490d0) |
| "buy the Old Vine Reserve" (32 CCD): the agent's own limit refusal; "Try anyway" → the shop **refused** at `limit`, nothing paid | — |
| Revoke (confirm sheet) → next run **refused** at `status`, nothing paid | [`eb544ca1…65ee`](https://ccdexplorer.io/testnet/transaction/eb544ca1b1b368922e5979d860eaae544614e46651dfb2233404bb53624465ee) |

**Part 3: wallet owner, all PASS, with a stand-in for the extension (Agent 1900).** In the page, `window.concordium` was a stand-in. It signed in Node with the key of the demo owner account `31E3Tz4j…AnJs`, and it rebuilt each parameter from the walletTx's `json` and `schema` the way the wallet does. Every other step ran the page's own code: `wallet-owner.mjs`, the sign-in proof, register → streamed attach → bind and pin, each confirmed through `POST /tx/confirm`, the wallet's proof in the console, and the stop-lending walletTx.

| Step | Transaction |
| --- | --- |
| Register (wallet-signed) | [`9c4849cc…1ea8`](https://ccdexplorer.io/testnet/transaction/9c4849ccefdf4862892c5e4f72500ab9b5d5e8def4157d66faf83e5b47171ea8) |
| Agent wallet deploy / treasury funding (server, during attach) | [`36c3028f…4ee0`](https://ccdexplorer.io/testnet/transaction/36c3028fd0b0bb726d691e6e588a9adcc57e4c78d184c2afd905e9990bd44ee0) / [`a1b3a6b1…b98f`](https://ccdexplorer.io/testnet/transaction/a1b3a6b148963e11957f196df958f1240c337bff35bc8f005cff2a16d778b98f) |
| Bind wallet / pin card (wallet-signed, confirmed) | [`7ae5231e…42a8`](https://ccdexplorer.io/testnet/transaction/7ae5231e8949c70ffcb9456e5b3ed0768342f38acb08a52fd9d0b28b91a142a8) / [`bcd20a0f…1c1c`](https://ccdexplorer.io/testnet/transaction/bcd20a0f304b1e21031aacf872263c4882173b175bcdbef6dc9677015ccd1c1c) |
| Run with the wallet's proof: **accepted** | [`e1a61b72…f9b1`](https://ccdexplorer.io/testnet/transaction/e1a61b720e69938ef48bca8c8aa2b040be6c4af711623f43be7b06f658b0f9b1) |
| Stop lending (wallet-signed, confirmed) | [`059a31f6…fc56`](https://ccdexplorer.io/testnet/transaction/059a31f64c221c299cb5d6b347b8eef6b7acdb30365e33fca17fb36a9f0ffc56) |

This doesn't show that the real Concordium Wallet for Web accepts these calls. No browser here has the extension.

**Part 2: born 2008, all PASS (Agent 1902, owner `4pAXQjx1…hApm`).** The run stopped and waited. The owner answered from the owner app's card. The console carried on (`?resume=1`, request and answer tokens carried in the tab) and was **refused**: `proof` fails ("verifier 400: Invalid cryptographic proofs"), binding and owner aren't checked, and nothing was paid. The checks came with the resumed run. Account deploy / faucet [`950093ae…38b2`](https://ccdexplorer.io/testnet/transaction/950093ae66922aff0e0f51ff3169916441ddf5181799f3a1d25b4a23a0a538b2) / [`8995c509…fb9e`](https://ccdexplorer.io/testnet/transaction/8995c509d94d025d3fcbf0f835ec6673cfba9316aec1489c1a438e6681dcfb9e); agent register [`df454b4e…dc48`](https://ccdexplorer.io/testnet/transaction/df454b4e7585a6bf28c62cd14b6b34155cbe72f9814e14383ff8b4545e6cdc48). Sign out then called `POST /owners/logout`, and the tab forgot the session.

**How it went.** The runs ran in this order:
- **Run A (Agent 1896, owner `3pjbHdAf…FmPB`):** accepted [`2fb2d774…0e8f`](https://ccdexplorer.io/testnet/transaction/2fb2d7745751feb4508a5bf32b57f37dffbc4181b1f05793c61027a0a1850e8f), then stop/lend/limit refusals. It found two problems:
  - The receipt's hash had no `data-tx`, so the harness misread it (fixed).
  - Revoke worked on chain, but the page showed no step. Round-3 `router.mjs` passes the body as `revokeAgent`'s options, so a demo revoke streams no step event. That is a backend bug, not fixed here (`lib/**` was out of scope). The page now shows the returned `tx` as a done step.
- **Run B:** Part 1 above, then the dev server was stopped by the tool's 10-minute limit during the wallet agent's creation. That may have left one more registered agent (1898 or 1899) without its wallet bind.
- **Run C:** Parts 3 and 2 only (`SMOKE_FROM=wallet WALLET_CRED=7`).

The 390 `owner-adult-home-paid` shot shows "ReceiptCCDExplorer" with no space between the two links. The CSS gap that fixes it landed after the shots and isn't in a re-shot image yet.

## Earlier runs (lead/ui, unstyled pages, round-2 API)

`scripts/ui-smoke.mjs` drives the pages in headless Chrome (playwright-core, `/usr/bin/google-chrome`) against `node app/judge/dev-server.mjs` on our machine, Sun Dec 6, 2026, about 7:55 to 8:12 PM PT (Dec 7, 03:55 to 04:12 UTC). Every click is a real page button; every account, registration, proof, payment and refusal is real on testnet. Screenshots went to `/tmp/withheld-ui/` (not in the repo). Explorer: `https://ccdexplorer.io/testnet/transaction/<hash>`.

## Run 2: 21 or older, accepted (`node scripts/ui-smoke.mjs http://127.0.0.1:4437`)

Owner app → "Create a demo owner" (21 or older) → "Create agent" (25 CCD a payment, 60 a day, fund 60) → "Open the agent console" → "buy a red under 20 CCD" → Run → "Your agent needs you" → Approve → resumed run → "The shop signed" → "Open the receipt". Then the shop's checkout page asked for a bill for the same agent and showed the real 402 (18 CCD to the sponsor `2zJA3Lpa…GWJyw`, decoded from `PAYMENT-REQUIRED`; proof already granted).

| Step | Value |
| --- | --- |
| Demo owner account | `3J5JBrDomKqYfWCHryFMJCL1m5cKxM4vF2skgJa2mXdzb9K9x9` |
| Account deploy | [`0139e77a09cc8add6a3e774815e74ed49f177405215c4731a9d1af7eb6078adb`](https://ccdexplorer.io/testnet/transaction/0139e77a09cc8add6a3e774815e74ed49f177405215c4731a9d1af7eb6078adb) |
| Faucet drop | [`aca7db5915563366a8044f341e366da136e7a69aa73728ad4d5c58284084fa3b`](https://ccdexplorer.io/testnet/transaction/aca7db5915563366a8044f341e366da136e7a69aa73728ad4d5c58284084fa3b) |
| Agent 1880, badge `JyP9VYkJgsFgEU1Wfrxex`, wallet `4QaigZeF…aiKiKh` | |
| Agent wallet deploy | [`3c760c4eb6a1dd8678e241d3150cbbcc8ef158efc019da02286fd2980eded4a6`](https://ccdexplorer.io/testnet/transaction/3c760c4eb6a1dd8678e241d3150cbbcc8ef158efc019da02286fd2980eded4a6) |
| Register (with the limit) | [`d88da27eddeac76705fca422a2e0e6ab442782babe75f671afb4ee6a62af5368`](https://ccdexplorer.io/testnet/transaction/d88da27eddeac76705fca422a2e0e6ab442782babe75f671afb4ee6a62af5368) |
| Bind wallet | [`a0c21fa1a70919b0c74a0e6ff3fbe8d88f4ddc20c50a2dd872aabd2d81ab4686`](https://ccdexplorer.io/testnet/transaction/a0c21fa1a70919b0c74a0e6ff3fbe8d88f4ddc20c50a2dd872aabd2d81ab4686) |
| Pin Agent Card | [`d73f138ad3e365b5675f6e4bc16828a4deb7ee59fd30e74620fdcb854dcdb657`](https://ccdexplorer.io/testnet/transaction/d73f138ad3e365b5675f6e4bc16828a4deb7ee59fd30e74620fdcb854dcdb657) |
| Fund agent wallet (60 CCD) | [`a6317166636b3abe0f8968073eaf074236a0926031f2aca300e3e857d8504376`](https://ccdexplorer.io/testnet/transaction/a6317166636b3abe0f8968073eaf074236a0926031f2aca300e3e857d8504376) |
| **Payment, accepted** (18 CCD, Ridge Line Red 2019; shop sponsor fee 7.313648 CCD, agent fee 0) | [`eee4cc9ce4a932030d8fb8634cabfd7143f6c879206123dc993d3bc3e85cc253`](https://ccdexplorer.io/testnet/transaction/eee4cc9ce4a932030d8fb8634cabfd7143f6c879206123dc993d3bc3e85cc253) |
| Receipt page | `/shop/wine/receipt/rcpt-20261207040620256-b37703` (same transaction) |

Timings in the browser: demo owner 14 s, agent 59 s (this one waited on testnet; run 1's took 20 s), run to "needs you" 1 s, approve to accepted 11 s.

## Born 2008, refused (`SMOKE_ONLY=born2008`)

Same buttons with the born-2008 persona. Approve made the demo proof; Concordium's verifier refused it; the resumed run ended "The shop didn't sign. Can't prove 21 or older." Nothing paid, no payment transaction.

| Step | Value |
| --- | --- |
| Demo owner account | `4UK1Vp1weDC42xViBC9ayJ4dPytRjsUf6apbr6z3NcHwHhUNuV` |
| Account deploy | [`5556b9bc96f8ac81122fb0cb3713ad8015c1d6c9a8e90ee987684e77142cbfb7`](https://ccdexplorer.io/testnet/transaction/5556b9bc96f8ac81122fb0cb3713ad8015c1d6c9a8e90ee987684e77142cbfb7) |
| Faucet drop | [`d6d45d0f108894b5bc07020572c4053061ed5c22653869b3bebfd96b7a6df87b`](https://ccdexplorer.io/testnet/transaction/d6d45d0f108894b5bc07020572c4053061ed5c22653869b3bebfd96b7a6df87b) |
| Agent 1881, badge `JyP9VZqnctkc4bFJ7Y8JV` | wallet deploy [`da99153b…6ac8`](https://ccdexplorer.io/testnet/transaction/da99153b66f597070e03691bdddfa0887f490a2db7ea3d54617a9d7ea53d6ac8), register [`eb78b4c5…baead`](https://ccdexplorer.io/testnet/transaction/eb78b4c5f13b0051aef6a0b4fc1b570650bd0a10f794223ea4934465206baead), bind [`69063a6c…3f79`](https://ccdexplorer.io/testnet/transaction/69063a6c98af6470f116cca2f33b1458473363f13efb891d9caaf217ac433f79), pin [`b3e5d14f…2163`](https://ccdexplorer.io/testnet/transaction/b3e5d14f9e869236de64985f875a942b162c551a30773909373ef1d547b42163), fund [`37812f19…234e`](https://ccdexplorer.io/testnet/transaction/37812f1921879a6f50192a855ad720324851ec3f45acac09946cab8c4ad4234e) |
| **Outcome** | refused at the proof; no payment |

The first born-2008 attempt (end of run 2) failed before any page logic: the node rejected the owner2 account deploy at credential index 5 (`submitCredential -> 400 "Credential rejected by the node"`). The owner app showed that server line in its alert. The retry claimed index 6 and worked. Index 5 is claimed in the local store and stays unused; the cause wasn't investigated (backend, `lib/product/accounts.mjs`).

## Run 1: owner actions (`SMOKE_FULL=1`)

Agent 1877 (owner `33Qrag39ebZfgMP1bTKKqP92J8dw89Td1wR9aXweMqQrHyhtCZ`, badge `JyP9VVTrtnktk6J9bC4mE`): accepted, then the owner app's buttons for stop lending, restore lending and revoke (through the confirm dialog), each followed by a run in the agent console. Hashes from the owner app's activity feed:

| Step | Transaction |
| --- | --- |
| Register / bind / pin / fund 60 | [`0d12fb00…096a`](https://ccdexplorer.io/testnet/transaction/0d12fb0052d993016ece802429b9d905a6a0d377c0f3d5dea6fd161bc90e096a), [`71cb7028…ddc5`](https://ccdexplorer.io/testnet/transaction/71cb7028e56b1b7985bdac84008720b39eb175b999097663f04188180972ddc5), [`eae4a1c2…9aa9`](https://ccdexplorer.io/testnet/transaction/eae4a1c250cd49bf078660f715c024d8dedd2d074b9e92ed4bcb3f0ce35b9aa9), [`912a35bf…25eb`](https://ccdexplorer.io/testnet/transaction/912a35bf1c014ac8576a601cee5947bce251830c22739b55144912654b3425eb) |
| Payment, accepted (18 CCD) | [`ed02ab71f959f1d36751abce933d9e19617127a7518c378853901e10151c1cf0`](https://ccdexplorer.io/testnet/transaction/ed02ab71f959f1d36751abce933d9e19617127a7518c378853901e10151c1cf0) |
| Stop lending → next run refused ("Owner stopped lending ‘21 or older’ to this shop."), nothing paid | [`da26a5b5776ab3673e7b298cebd10d7fe8daa681ea187458089c01813beae28d`](https://ccdexplorer.io/testnet/transaction/da26a5b5776ab3673e7b298cebd10d7fe8daa681ea187458089c01813beae28d) |
| Lend again | [`ab90f9231cd2f2919aa227a1b47409026a7ab714f5ea1df66ef71bad8a9e3449`](https://ccdexplorer.io/testnet/transaction/ab90f9231cd2f2919aa227a1b47409026a7ab714f5ea1df66ef71bad8a9e3449) |
| Revoke → next run refused ("Owner revoked this agent."), nothing paid; wallet still 42 CCD | [`9cfdbbc14859cf19f3d99c9bf73437462df88688b9ef30ac79ac935cfb3b3e87`](https://ccdexplorer.io/testnet/transaction/9cfdbbc14859cf19f3d99c9bf73437462df88688b9ef30ac79ac935cfb3b3e87) |

Run 1 found two page bugs, fixed before run 2: the step log printed its transaction links as text (`replaceChildren` doesn't flatten arrays), and the demo owner's steps were hidden with the start form. It also hit two harness races (fixed in the script), so its born-2008 part didn't start.

## Not covered

- Concordium Wallet for Web: no browser here has the extension. The wallet-owner code path (`wallet-owner.mjs`: connect, sign-in proof, WalletTx signing for create/limit/consent/revoke/fund, proof approval) loads and parses, and the server side of it passed `scripts/wallet-owner-check.mjs` (E2E-RESULTS.md); the extension's own `sendTransaction` and `requestVerifiablePresentation` are untested.
- Limit edit and fund through the page (same write path as lending and revoke, not pressed).
- Phone widths and a screen reader. The pages are unstyled placeholders until the design system lands.
- A deploy: all of this ran against the local dev server.

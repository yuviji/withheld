# Judge path

A page (`public/judge.html`, at `/judge`; designer) and two functions (`api/`) that let a judge press real buttons on Concordium testnet. The same deploy serves the Withheld pages (below). The page and the API meet only through [`CONTRACT.md`](CONTRACT.md). Deploying: [`DEPLOY.md`](DEPLOY.md).

## What one run does

One `POST /api/run` call does the whole payment, start to finish, so the shop's single-use challenge lives exactly as long as the payment it guards. That one function plays three parts, in order:

1. **The Demo wine shop** issues a one-time challenge for "21 or older" (`app/cosigner` `challengeStore`).
2. **The owner** (a fictional test identity) proves it with a Concordium ID proof, made on our server from proof material only: the credential ID, two attribute values and their commitment randomness. No seed and no account key reach the server ("Demo: a test key proves for a fictional owner").
3. **The agent** reads the shop's x402 `402` answer and signs one sponsored CCD payment with its registered wallet. The memo names the agent and the challenge.
4. **The shop** verifies the x402 payment, then runs `checkPayment` from `app/cosigner`: the challenge, the proof at Concordium's hosted verifier, the binding to this payment, the Agent Registry (Active, the paying wallet is the agent's registered wallet), the owner check and the owner's consent. Only if every check is `ok: true` does the shop's own sponsor key co-sign and submit. Then it reads the finalized transaction back: the shop is the sponsor, the transaction cost the agent nothing, its wallet fell by exactly the price, and the block's own time (`finalizedAt`, from the wallet proxy's record of the block).

The x402 messages are the same headers the broker exchanges over HTTP (`app/spike/20-broker.mjs`); here they pass in-process.

## The owner check

The proof's credential must belong to the agent's registry owner account. `lib/holder.mjs` asks the gRPC node first (`getAccountInfo(credId)`, gate 0c). Where gRPC can't connect, as from our development machine (TLS fails there), it reads the chain's record of the credential over HTTPS: an account's address is the SHA-256 of the credential that created it; the wallet proxy must know that account, and CCDScan must show that the account's first transaction deployed exactly this credential. The check reason says which source answered. Limit of the HTTPS path: it sees an account's first credential only; a credential added to an account later comes back as no answer, so the shop doesn't sign. Both paths failing is "not checked", never a pass.

## Consent, on chain

One owner-only Agent Registry metadata key per shop: `sameHands.consent.wine` on the agent. Absent or empty means the owner lends "21 or older" to the wine shop; any other value means the owner stopped. The API only reads it. `scripts/consent.mjs <owner|owner2> wine <read|withdraw|restore>` writes it with the owner's key, on our machine only.

## Real runs (Concordium testnet, Sun Dec 6, 2026, from our development machine)

All in `recorded-runs.json` (public values only), which the page shows as "Recorded run · testnet" when a host can't run live.

| Run | Outcome | Evidence |
| --- | --- | --- |
| Agent 1849 (second owner, born 2008) at the wine shop, 3:20 PM PT | **Refused**: verifier 400 `"Invalid cryptographic proofs: The credential was not valid.."`; every other check passed (binding and owner not checked without a valid proof). Nothing signed by the shop, nothing sent. | `run-20261206232017-f528b0` |
| Agent 1799 at the wine shop, 3:20 PM PT | **Accepted**: all 8 checks `ok: true`, owner read from the chain record. Sponsor = the shop, agent fee 0, shop fee 7.410884 CCD. | [`39f0a0a4…1ff5` on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5), [on CCDExplorer](https://ccdexplorer.io/testnet/transaction/39f0a0a471b05e8c180564b3ebb9c121734665bd95331659ef2a487905de1ff5) |
| Owner withdraws "21 or older" from the wine shop for #1799, 3:22 PM PT | setMetadata `withdrawn`, 20.87 CCD | [`b5aa7236…f082`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b5aa72365b2726fbb60d52282120d0d7871db24e0c82cbc7038210b0df11f082) |
| Agent 1799 at the wine shop, consent withdrawn | **Refused**: "Owner stopped lending ‘21 or older’ to this shop." Every other check passed. | `run-20261206232255-1f0cad` |
| Owner restores it | setMetadata empty, 20.70 CCD; #1799 lends again | [`98c2e692…0228`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=98c2e69257446b14989d6314ebc5036447ee9cfa0f567fefa0fdbdb91e670228) |
| Agent 1799 again, streamed through the dev server's `POST /api/run`; a second run sent meanwhile got `409 busy` | **Accepted**, agent fee 0 | [`b2a7af2b…286b`](https://ccdexplorer.io/testnet/transaction/b2a7af2b28a4cc0f08d7b97b5d92ecd6bae4717bb6e5b0320a6ae3a4d4fb286b) |
| Both owners again after a refactor, from the command line | Agent 1849 refused at the verifier; Agent 1799 **accepted**, agent fee 0 | [`8d44730a…11fd`](https://ccdexplorer.io/testnet/transaction/8d44730a627d6cfd55183dbc68a1d302921dfe95819f38fef22021abbb5e11fd) |
| Both owners through the page's own buttons (dev server, Chrome), 3:41 to 3:42 PM PT | Agent 1849 refused at the verifier (`run-20261206234156-5c2e44`); Agent 1799 **accepted**, agent fee 0 (`run-20261206234201-68495f`). The page filled the slip from the stream with no console errors. | [`b4e7bb96…bccd`](https://ccdexplorer.io/testnet/transaction/b4e7bb96f57bc98650f1d3f8cd76a27f33121affc4d164d07d7870b41d63bccd) |
| Agent 1799 twice more through the dev server's `POST /api/run`, 4:11 and 5:26 PM PT (round 2: block time, funds floor); 8 presses sent during the first got `409 busy` | Both **accepted**, agent fee 0. The first is why `finalizedAt` now comes from the wallet proxy: CCDScan's newest indexed block was about 35 s behind, so it had no time to give (`null`). The second read 01:26:45.033 UTC, the same slot time CCDScan showed once it caught up. Not added to `recorded-runs.json`. | [`c5623880…edf7`](https://ccdexplorer.io/testnet/transaction/c56238801fc94ce299b4537ab511849cb900bba487bd5be63db654c080ebedf7), [`f813d6ae…7e6f`](https://ccdexplorer.io/testnet/transaction/f813d6ae0065ac11f7f69ebb025a455f4e6fcb2175038ed21a6f69c71c207e6f) |

Setup, the same day: wine shop sponsor account `2zJA3Lpa…GWJyw` (a further account on the sponsor test identity, [`5ee50622…3bd6`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=5ee5062228f6b42c64722058d019fa8564ce1576c2f75321d6d0231313dd3bd6)); Agent 1849 registered by the second owner ([`68f3feb3…3400`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=68f3feb3b60951c0b2231999582ad840fa39c584c3da0b6c37c5af8774963400)) with its own wallet `3NQq1rF1…eckyM` ([`35589da1…b02b`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=35589da13b683d9a7971bb2e60a6e6f2f3594197b510883c198e7a45b742b02b)); funding transfers in `app/spike/registry-record.json` (`fund-shop-wine`, `fund-owner2`, `fund-owner2-wallet`).

## Run it

```
cd app/spike && npm ci                       # once; app/judge has no dependencies of its own
node ../judge/dev-server.mjs                 # http://127.0.0.1:4430, live with the secrets folder; JUDGE_LIVE=0 for recorded-only
cd ../judge && node --test                   # 28 unit tests on recorded answers, no network
node scripts/run.mjs owner2                  # one real run from the command line, saved to recorded-runs.json
node scripts/run.mjs owner                   # spends 1 test CCD from Agent 1799's wallet and a fee from the shop
```

## Withheld pages (same deploy)

Static pages in `public/`, reached through the page rewrites in `vercel.json` (the dev server applies the same table, `lib/pages.mjs`). They call the product API in [`ARCHITECTURE.md`](ARCHITECTURE.md) through one client, `public/withheld/api.mjs`. Styles are a placeholder (`public/withheld/base.css` on the design system's `tokens.css` and fonts) until the design system lands.

| Path | File | What it does |
| --- | --- | --- |
| `/` | `index.html` | Landing; says whether this deploy can create accounts (`GET /api/v1`) |
| `/owner` | `owner.html` | Demo owner (21+ or born 2008) or Concordium Wallet for Web sign-in; create agents; per agent: proof requests, lending, limit, fund, revoke, activity (polled every 10 s) |
| `/agent` | `agent.html` | Instruction → streamed run → the owner's answer → resumed run → result and receipt link. `?agent=&instruction=` prefill, `?resume=<request>` carries on |
| `/shop/<shop>`, `/shop/<shop>/checkout` | `shop.html` | Policy, catalog and the real x402 402 for an order; hands the order to the agent console |
| `/shop/<shop>/receipt/<id>` | `receipt.html` | A receipt with CCDExplorer and CCDScan links |
| `/docs` | `docs.html` | Routes and this deploy's `GET /api/v1` |
| `/judge` | `judge.html` | The judge page above, unchanged (`/api/state`, `/api/run`) |

`public/withheld/vendor/concordium-web-sdk.mjs` is the few web-sdk types the wallet helper needs, built by `browser-deps/` (`npm ci --ignore-scripts && node bundle.mjs`), so no page loads code from a CDN. Client tests: `ui.test.mjs`. A live browser run of the pages on testnet: `node scripts/ui-smoke.mjs [baseUrl] [outDir]` (results in [`UI-SMOKE.md`](UI-SMOKE.md)).

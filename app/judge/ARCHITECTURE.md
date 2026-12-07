# Withheld: product architecture (backend)

The product a judge drives on Concordium testnet: an **owner app** (own wallet or a labelled demo owner), a **Demo wine shop** with a real x402 checkout, an **agent** that takes a typed instruction, and a **shop middleware** other shops can adopt. This file is the contract between the backend and the page (`lead/ui`). Everything on chain is real; nothing on a demo path is mocked.

## Surfaces

| Surface | Code | What it is |
| --- | --- | --- |
| Owner app API | `app/judge/lib/product/` → `/api/v1/*` | Sessions, agents, limit, consent per shop, revoke, proof requests, activity, receipts |
| Shop | `packages/withheld-shop/` (middleware), mounted at `/shops/<shop>/*` | Catalog, x402 checkout (402 + proof request), grants, pay (co-sign or refuse), receipts |
| Agent | `lib/product/planner.mjs`, `runner.mjs` | `plan(instruction, catalog, limits)` (rule-based, swappable), then a real checkout over HTTP |
| Agent Cards | `/cards/<agentId>.json` | Rebuilt from public facts, served only when the bytes hash to the agent's on-chain pin |
| Old judge page | `/` and `/judge` (`api/state.mjs`, `api/run.mjs`) | Unchanged, its own shop sponsor `2zJA3Lpa…` |

Vercel Hobby allows 12 functions: the whole product is **one** function, `api/product.mjs`, reached through rewrites in `vercel.json` (`/api/v1/*`, `/shops/*`, `/cards/*` → `/api/product?route=…`). Total: 3 functions.

## Conventions

- **Errors:** always `{ "line": "plain sentence", "code"?: "short-id" }`, never internal detail. A stream's failure is `{"event":"error","line"}` then `{"event":"done","result":{"ok":false,"line"}}`.
- **Transactions:** always `{ "hash", "ccdexplorer", "ccdscan" }` (steps' `tx`, the `txs` map, runs, receipts, activity, owner).
- **Streams:** chain-writing calls answer NDJSON (`application/x-ndjson`): `{"event":"step","id","label","status":"started"|"done"|"retry","tx"?}` lines, then `{"event":"done","result":{"ok":true,…}}`.
- **Auth:** `authorization: Bearer <session token>`. A session is an HMAC-SHA256-signed token (key derived from the demo-agents seed; signed, not encrypted: it holds public facts only), valid 24 h, ended early by `POST /owners/logout`. A write checks the shared logout list every time; a read within a minute per instance; a store that can't answer fails closed (503).
- **Owner label:** a demo owner's is exactly "Demo: a test key proves for a fictional owner"; a wallet owner's "Your Concordium wallet (testnet)".
- **Wallet-owner payloads:** `walletTx` = `{type:"update", label, sender, contract:{index,subindex}, receiveName, maxEnergy, amountMicroCcd, parameter:{hex, json, schema, schemaType:"TypeSchema"}}` or `{type:"transfer", label, sender, to, microCcd}`. The schema is a ByteArray(n) type schema (tag `0x1e`); `serializeTypeValue(json, schema)` gives exactly the registry's parameter bytes (tested). After the browser sends one, `POST /tx/confirm` streams until it is final. Browser helper: `public/withheld/wallet-owner.mjs` (on `lead/ui`: `createAgent(account, limits, { onStep })`).

## Endpoints

| Method, path | Request | Response |
| --- | --- | --- |
| `GET /api/v1` | — | `{ready, missing, shops, store}` |
| `GET /api/v1/budget` | — | `{month, hour, counters, caps}`: the store-backed write budget |
| `POST /api/v1/owners/demo` | `{persona:"adult"\|"born2008"}` | stream; `result: {token, owner, txs:{deploy, fund}, fundedFrom}` |
| `POST /api/v1/owners/wallet/challenge` | `{account}` | `{challenge, token, credentialStatements, expiresAt}` (for `requestVerifiablePresentation`) |
| `POST /api/v1/owners/wallet/session` | `{account, token, presentation}` | `{token, owner}`: valid at Concordium's verifier, our challenge, from the credential that created `account` |
| `POST /api/v1/owners/logout` | auth | `{loggedOut:true}` |
| `GET /api/v1/owners/me` | auth | `{owner (with deployTx, fundTx for a demo owner), balanceCcd, agents:[AgentView]}` (registry `agents_by_owner`, newest 10) |
| `POST /api/v1/agents` | auth, `{perPaymentCcd ≤100, perDayCcd ≤1000, fundCcd?}` | demo: stream; `result: {agent, txs}`. wallet: `{reservation, wallet, walletTx}` (register) |
| `POST /api/v1/agents/attach` | auth (wallet), `{reservation, txHash}` | stream (register final → wallet deployed → treasury funding sent); `result: {agentId, wallet, card, deployTx, fundTx, walletTxs:[bind, pin]}`. Repeating it deploys and funds nothing twice |
| `POST /api/v1/tx/confirm` | auth, `{txHash}` | stream until final; `result: {tx, outcome, rejected}` |
| `GET /api/v1/agents/:id` | — | `AgentView` (chain state) |
| `POST /api/v1/agents/:id/limit` · `/consent` `{shop, lend}` · `/revoke` · `/fund` `{amountCcd}` | auth | demo: stream, `result.tx`; wallet: `{walletTx}` |
| `POST /api/v1/agents/:id/run` | auth, `{instruction (≤ 280 characters), shop?, ignoreLimit?, grant?, resume?, answer?}` | stream of agent events (below) |
| `POST /api/v1/requests/approve` | auth, `{request, presentation? (wallet)}` | **200** `{status:"approved"\|"refused", line, checks, grant:{token,…}\|null, answer}`; 403 only if the request is another owner's. Answering an answered request again writes nothing |
| `POST /api/v1/requests/decline` | auth, `{request}` | `{status:"declined", line, answer}` |
| `GET /api/v1/agents/:id/activity[?since=ISO]` | auth optional | `{agent, items, private}`; stored items only for the agent's owner |
| `GET /api/v1/agents/:id/receipts` | auth (owner) | `{receipts:[{id, at, shop, amountCcd, tx, receiptId, receiptUrl, agentPublicKey, sponsorPublicKey, paymentSigHex:null, sponsorSigHex:null, signaturesRecovered:false}]}` |
| `GET /cards/:id.json` | — | card bytes whose SHA-256 is the pin; 404 `no-card` when this deploy can't produce them; 503 when the registry can't be read |
| `GET /shops/:shop` · `/catalog` | — | shop info (sponsor account), fictional bottles priced in CCD |
| `POST /shops/:shop/checkout` | `{agentId, items:[{sku, qty 1–3}], grant?}` | **402**, header `PAYMENT-REQUIRED`, body `{order, amountCcd, lines, proof:{needed, request?}}` |
| `POST /shops/:shop/grants` | `{agentId, request, presentation}` | `{ok, line, checks, grant:{token,…}}` (403 when refused) |
| `POST /shops/:shop/pay` | header `PAYMENT-SIGNATURE`, `{order, grant}` | 200 receipt (with `agentPublicKey`, `paymentSigHex`, `sponsorPublicKey`, `sponsorSigHex`: this payment's keys and signatures) + `PAYMENT-RESPONSE`; 402/403/503 `{line, checks}`: nothing signed or sent |
| `GET /shops/:shop/receipts/:txHash` | — | the receipt, read back from the chain (sponsored transfer to the shop, memo `agent N shop nonce`), with `sponsorPublicKey`; the two signatures are `null` (`signaturesRecovered:false`): the wallet proxy and CCDScan don't expose a transaction's signatures, only gRPC `getBlockItems` would, and that isn't wired |

**Agent run events:** `planned`, `note`, `resumed`, `checkout` (`amountCcd`, `proofNeeded`, `transport`), `needs-owner` (`request: {id, token, question, challenge, credentialStatements, …}`), `signed`, `checked` (`checks`, `sign`), `submitted` (`tx`, `agentPublicKey`, `paymentSigHex`, `sponsorPublicKey`, `sponsorSigHex`), `done` (`result: {outcome: accepted|refused|waiting|error, line, tx?, receipt?, checks?, request?}`). The flow: run → `waiting` with a request → owner approves (or declines) → run again with `resume` (request token), `answer` and, from then on, `grant` (the shop's grant token, which the page keeps per agent and shop). A run resumed after a refused proof carries that proof's `checks`.

**Activity items:** `{id, at (ISO, Z), kind, line, source: chain|agent, tx?}`. Kinds: `registry`, `revoked`, `payment` (with `receiptId`, `receiptUrl`), `funding` from chain; `waiting` (gets `resolved: {status, at}` after the owner answers), `agent-refused`, `refused`, `declined` from the store. A shop's refusal reads "The Demo wine shop refused: owner revoked this agent." (`shopLine` keeps the shop's own line); the registry event reads "Owner revoked this agent.". Sorted newest first by time.

## Data model: where each fact lives

| Fact | Lives |
| --- | --- |
| Agent, owner, status, wallet, card URI + hash | **Chain** (CIS-8004 `<12802,0>`) |
| Spending limit | **Chain**, owner-only metadata `withheld.limit` = `25/60` (CCD per payment / per day; a 49-byte value was rejected with `-7208 InvalidMetadata`) |
| Agent wallet's derivation index | **Chain**, `withheld.walletIndex` (demo-agents identity, credential N) |
| Consent per fact per shop | **Chain**, `withheld.consent.<shop>`; absent/empty = lent (#1799 also reads `sameHands.consent.wine`) |
| Payments, funding, receipts | **Chain** (the wallet's transactions; receipts are read back by tx hash) |
| Sessions, sign-in challenges, proof requests, answers, wallet reservations (1 h), orders (10 min) | **HMAC-signed tokens** the page carries (readable, not encrypted); nothing stored |
| The owner's proof for a shop (grant) | **Signed by the shop** into a grant token (4,308 characters with a real 21+ presentation, of an 8,192 limit) the agent carries; the shop checks the proof at the verifier again on every payment |
| Account-index claims | Store: `accounts/<identity>/<index>`, write-once, one per new account; the next free index is found by reading (claims and chain) |
| Write budget, treasury fundings per hour | Store: `budget/<YYYY-MM>` (overwritten) |
| Off-chain activity (instructions, refusals, waits) | Store: `activity/<agentId>`, one record, newest 30 |
| Logged-out sessions | Store: `logout/<token id>` |

Store: Vercel Blob (private, reads skip the CDN cache) when `BLOB_READ_WRITE_TOKEN` is set; on Vercel without it the deploy reports `ready:false`, lists the token as missing and refuses writes with 503; local development uses files (`WITHHELD_STORE_DIR`). No unauthenticated or failed request touches the store (tested). A full Blob store (suspended over quota, rate-limited, unavailable) answers a plain 503, never "Something broke".

**Write budget (store-backed, every server).** Every write spends from `budget/<month>`: at most **1,900 counted writes a month** (Hobby includes 2,000 advanced operations, then Blob stops for 30 days) and **120 an hour**; an instance leases 5 writes at a time (one read and one write of the record). At the cap, creating owners, agents and logging out answer 503 with a plain line; activity lines are dropped, runs and chain actions go on. Two instances leasing at the same moment can undercount by a lease; the count also includes leased writes not yet used, so it runs ahead of the truth most of the time.

**Measured, Dec 6, 2026 (`WITHHELD_LOG_STORE=1` and the budget record):** one full judge walkthrough (two demo owners, two agents, 10 agent runs, two proof answers, three owner writes, logout) = **16 advanced** (4 account claims, 8 activity lines, 1 logout, 3 budget leases; the budget counted 18) and **44 simple** (index search, logout checks on each write, activity and budget reads). An owner page open and polling activity every 10 s (lead/ui `owner.mjs`) = **14 simple per 5 minutes, 0 advanced** (the activity record is cached 30 s per instance, the logout check once a minute), about 170 simple an hour whatever the poll rate. On the Vercel preview the same walkthrough counted **30** (each instance leases its own five, and unused leases count), so the budget allows about **60 full walkthroughs a month on Vercel** (about 105 on one instance) while real writes stay under Hobby's 2,000 however the traffic spreads, and the 10,000 simple a month cover them plus about 25 owner-page hours. The page's 10 s poll can stay; 20 s with `since=` would only cut chain reads.

**Not locked across servers (said plainly).** One order can be paid by two separately signed payments, and today's spend counts finalized payments only, so two runs of the same agent on two server instances at the same moment could each pass the limit check and overshoot the day's limit by one payment. Only the server holds agent keys and it runs one run per agent per instance; a store lock per run would cost two writes per run, so there is none.

## Accounts, money and caps

| Role | Account | Key |
| --- | --- | --- |
| Demo owner, 21+ / born 2008 | New account per session on `demo-adult` / `demo-born2008`, faucet-funded (20,000 test CCD, one drop per account), treasury fallback | from `SH_ID_DEMO_ADULT` / `SH_ID_DEMO_BORN2008` |
| Agent wallet | New account per agent on `demo-agents` | from `SH_ID_DEMO_AGENTS`; index on chain |
| Treasury | `demo-agents` credential 0, `35pmwttf…xkTqec` (19,945 CCD on Dec 6) | from `SH_ID_DEMO_AGENTS` |
| **Product wine-shop sponsor** | `demo-agents` credential 3, **`2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1`** (faucet-funded, 20,021 CCD on Dec 6) | from `SH_ID_DEMO_AGENTS` |
| Wallet owner | The judge's own account | none: the browser signs |

- **Agent funding:** a demo owner funds its agent from its own faucet CCD (the day's limit, at most 200 CCD). A wallet owner's agent gets a fixed **50 CCD** from the treasury **once per wallet** (its chain history must show no earlier treasury transfer), only while the treasury holds over 2,000 CCD, at most 10 fundings an hour across the deploy (store counter); sent without waiting. A wallet reservation lasts 1 hour. If the faucet refuses a new demo owner, the treasury sends 100 CCD, only above the same floor.
- **Limits accepted:** at most 100 CCD a payment and 1,000 a day.
- **Sponsor floor:** under 50 CCD the shop refuses before checking anything: "The shop’s test CCD is running low. The shop didn’t sign." At 7.31 CCD a payment the sponsor covers about 2,700 accepted payments.
- **Caps across every server (store-backed):** 30 demo owners an hour per persona, 40 agents an hour (from the claim records' times), the write budget above; creation stops when fewer than 40 of an identity's 200 accounts remain (`WITHHELD_ACCOUNT_RESERVE`; DEPLOY.md says how to release it for judging). Agent wallets never use index 0 (treasury) or 3 (the sponsor); a revoked agent's wallet is only derived when its `AgentWalletSet` history names it. **Per instance (memory):** 3 demo owners per IP an hour; 10 sign-ins per IP per 10 min (300 in all); 6 agents per owner an hour; runs 30 per IP per 10 min, 20 per agent an hour, 150 an hour in all; shop routes 60 per IP per 10 min (600 in all), grants 10 per IP; reads 120 per IP per 10 min.
- **Budget** after the Dec 6 runs: demo-adult 0–2, demo-born2008 0–2, demo-agents 0–6 in use: about 157 demo sessions per persona and 153 agents before the reserve. A credential the node rejects stays claimed and skipped; the next index is tried once and the step says so.

**Seed isolation.** The three identities were issued on Concordium's Test Identity Provider on Dec 6, 2026 for this deploy alone (`app/spike/01*.mjs`, fictional attributes, no sign-up). None of their seeds controls Agent 1799, Agent 1849, their owners or wallets, or the judge page's shop. The env holds nothing of those owners beyond proof material (`SH_OWNER_PROOF`, `SH_OWNER2_PROOF`: no seed, can't sign). Agents made on the earlier identities (1860 to 1871) still get their pinned card: the card route tries the registry's wallet and each card version and serves only bytes that hash to the pin.

## Env vars (values only in `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt`, chmod 600; `scripts/env-bundle.mjs --out`)

Nine, **30,699 bytes** of Vercel's 64 KB (Dec 6): `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (about 9.9 KB each), the old page's `SH_OWNER_PROOF`, `SH_OWNER2_PROOF` (350 B), `SH_AGENT_1799_KEY`, `SH_AGENT_1849_KEY`, `SH_SHOP_WINE_KEY` (64 B), `WITHHELD_PUBLIC_URL` (33 B). Plus **`BLOB_READ_WRITE_TOKEN`** (set by Vercel when a Blob store is connected; required). Optional: `BLOB_ACCESS=public`, `WITHHELD_ACCOUNT_RESERVE`, `WITHHELD_DEMO_OWNERS_PER_HOUR`, `WITHHELD_AGENTS_PER_HOUR`, `WITHHELD_SHOP_TRANSPORT=inprocess`.

## Measured (Dec 6, 2026, from our machine; E2E-RESULTS.md)

New demo owner 13–16 s. New agent 15–17 s (two finalization rounds). Agent run: plan + 402 under 0.5 s; an accepted payment about 9–13 s; a refusal 1–3 s. One owner write 5–9 s. Every chain wait is capped at 75 s, so the longest call (agent creation) stays under the 300 s function limit.

## Real vs labelled demo

Real: every account, registration, metadata write, revoke, payment, sponsor co-signature, Concordium ID proof and verifier answer; registry reads through Concordium's hosted MCP. Labelled demo: demo owners (a server-held testnet seed proves and signs for a fictional owner), the fictional shop and catalog, the treasury funding wallet owners' agents, the rule-based planner.

## Code layout

The co-signer check and the shop policies live in `packages/withheld-shop/src/`; `app/cosigner/*.mjs` re-export them. The package has its own lockfile, installed by Vercel's install command (`vercel.json`) and by CI.

## Open risks

- Production's `/api/state` 500 seen on Dec 6 before the anchored `.vercelignore`; the product function was traced with `@vercel/nft` and ran alone from `/tmp` with the env file, but not on Vercel yet.
- Ran on a Vercel preview with a real Blob store on Dec 6 (E2E-RESULTS.md): rewrites, Blob write-once claims, the budget record and gRPC owner lookups all worked. Production itself hasn't run this branch yet.
- gRPC to the node fails from our machine (the owner check falls back to the wallet proxy there); on Vercel it answers.
- Per-instance memory caps reset on a cold start; the store-backed caps and the money floors are the backstop.
- A grant token lives in the page; losing it means the owner taps once more.
- Read-back receipts have no signatures (see the receipts route); the pay response and the run stream do.
- Refusing to co-sign stops the sponsored payment, not the wallet: the agent's key could still send a plain transfer.

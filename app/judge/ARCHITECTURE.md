# Withheld: product architecture (backend)

The product a judge drives on Concordium testnet: an **owner app** (own wallet or a labelled demo owner), a **Demo wine shop** with a real x402 checkout, an **agent** that takes a typed instruction, and a **shop middleware** other shops can adopt. This file is the contract between the backend and the pages. Everything on chain is real; nothing on a demo path is mocked.

## Surfaces

| Surface | Code | What it is |
| --- | --- | --- |
| Owner app API | `app/judge/lib/product/` → `/api/v1/*` | Sessions, agents, limit, consent per shop, revoke, proof requests, activity, receipts |
| Shop | `packages/withheld-shop/` (middleware), mounted at `/shops/<shop>/*` | Catalog, x402 checkout (402 + proof request), grants, pay (co-sign or refuse), receipts |
| Shop MCP | `lib/product/mcp.mjs`, `POST /mcp` | JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`). Holds no key. `create_shop` stores a shop and lists it. It does not sign. |
| Agent | `lib/product/grok-planner.mjs` → `api/planner.py`, `planner.mjs`, `runner.mjs` | `plan(instruction, catalog, limits)`: Grok (xAI) through a Python function, the rule-based planner as fallback; then a real checkout over HTTP |
| Agent Cards | `/cards/<agentId>.json` | Rebuilt from public facts, served only when the bytes hash to the agent's on-chain pin |
| Old judge page | `/judge` (`api/state.mjs`, `api/run.mjs`) | Unchanged, its own shop sponsor `2zJA3Lpa…` |

Vercel Hobby allows 12 functions: the whole product is **one** function, `api/product.mjs`, reached through rewrites in `vercel.json` (`/api/v1/*`, `/shops/*`, `/cards/*`, `/mcp` → `/api/product?route=…`), plus the planner `api/planner.py` (Python), which only the product function calls. Total: 4 functions.

## Conventions

- **Errors:** always `{ "line": "plain sentence", "code"?: "short-id" }`, never internal detail. A stream's failure is `{"event":"error","line"}` then `{"event":"done","result":{"ok":false,"line"}}`.
- **Transactions:** always `{ "hash", "ccdexplorer", "ccdscan" }` (steps' `tx`, the `txs` map, runs, receipts, activity, owner).
- **Streams:** chain-writing calls answer NDJSON (`application/x-ndjson`): `{"event":"step","id","label","status":"started"|"done"|"retry","tx"?}` lines, then `{"event":"done","result":{"ok":true,…}}`.
- **Auth:** `authorization: Bearer <session token>`. A session is an HMAC-SHA256-signed token (key derived from the demo-agents seed; signed, not encrypted: it holds public facts only), valid 24 h, ended early by `POST /owners/logout`. A write checks the shared logout list every time; a read within a minute per instance; a store that can't answer fails closed (503).
- **Owner label:** a demo owner's is exactly "Demo: a test key proves for a fictional owner"; a wallet owner's "Your Concordium wallet (testnet)".
- **Wallet-owner payloads:** `walletTx` = `{type:"update", label, sender, contract:{index,subindex}, receiveName, maxEnergy, amountMicroCcd, parameter:{hex, json, schema, schemaType:"TypeSchema"}}` or `{type:"transfer", label, sender, to, microCcd}`. The schema is a ByteArray(n) type schema (tag `0x1e`); `serializeTypeValue(json, schema)` gives exactly the registry's parameter bytes (tested). After the browser sends one, `POST /tx/confirm` streams until it is final. Browser helper: `public/withheld/wallet-owner.mjs` (`createAgent(account, limits, { onStep })`).

## Endpoints

| Method, path | Request | Response |
| --- | --- | --- |
| `GET /api/v1` | — | `{ready, missing, shops, store, planner, walletConnectProjectId}` (`store`: `upstash-redis`, `vercel-blob`, `files`; `planner`: `grok` or `rules`; `walletConnectProjectId`: `WALLETCONNECT_PROJECT_ID` trimmed, or null) |
| `GET /api/v1/budget` | — | `{month, day, hour, counters, caps, store, redisCommands?}`: the store-backed write budget; with Redis also `{month, count, cap}` of the month's Redis commands. Read from the store at most once a minute per instance |
| `GET /api/v1/networks` | — | `{readOnly:true, networks:{testnet, mainnet}}`, each `{network, readOnly:true, registry:{name, index, subindex, standard:"CIS-8004"}, agents (total), latestBlock, firstAgent?:{tokenId, status, registeredAt}, readAt}` from the hosted registry MCP (`contract_info`, `network_status`, `list_agents` limit 1), through the same `registryReader({network})` the shop uses; no keys, no writes, an agent's own text is never passed on. Kept in memory 5 min (mainnet) and 1 min (testnet). A network that fails answers `{network, readOnly, line}` in its slot (not cached); both failing: 503 `{line, code:"registry"}`. The shop takes `createShop({network:'mainnet'})` (default `'testnet'`) |
| `POST /api/v1/owners/new` | `{persona:"adult"\|"born2008"}` | stream; `result: {token, owner, txs:{deploy, fund}, fundedFrom}` |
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
| `POST /mcp` | JSON-RPC 2.0 | `initialize`, `tools/list`, `tools/call`. Tools: `read_shop_guide`, `list_facts`, `list_shops`, `create_shop` (`{name, fact, catalog}`). No session, no key. A created shop is stored at `mcp-shops/<key>` and added to `GET /api/v1` `shops` (what `/shops` renders). `live` and `payments` are false. Checkout, grants and pay answer 403 with the unsigned next step. A built-in shop is unchanged. |
| `GET /shops/:shop` · `/catalog` | — | shop info (sponsor account), fictional bottles priced in CCD |
| `POST /shops/:shop/checkout` | `{agentId, items:[{sku, qty 1–3}], grant?}` | **402**, header `PAYMENT-REQUIRED`, body `{order, amountCcd, lines, proof:{needed, request?}}` |
| `POST /shops/:shop/grants` | `{agentId, request, presentation}` | `{ok, line, checks, grant:{token,…}}` (403 when refused) |
| `POST /shops/:shop/pay` | header `PAYMENT-SIGNATURE`, `{order, grant}` | 200 receipt (with `agentPublicKey`, `paymentSigHex`, `sponsorPublicKey`, `sponsorSigHex`: this payment's keys and signatures) + `PAYMENT-RESPONSE`; 402/403/503 `{line, checks}`: nothing signed or sent |
| `GET /shops/:shop/receipts/:txHash` | — | the receipt, read back from the chain (sponsored transfer to the shop, memo `agent N shop nonce`), with `sponsorPublicKey`; the two signatures are `null` (`signaturesRecovered:false`) unless this deploy kept them from the pay answer under this hash and both chain keys match them (`signaturesRecovered:true`). The wallet proxy and CCDScan don't expose a transaction's signatures, only gRPC `getBlockItems` would, and that isn't wired |

**Agent run events:** `planned` (`planner`: `grok`|`rules`, `plannerLabel`: "planned by Grok"|"rule-based", `why`: Grok's one short reason or null, `plan.fallback` when Grok was skipped: `off`, `timeout`, `cap`, `no-key`, `invalid`, …; the `line` is built from the plan's lines and catalog prices, never from the model's prose), `note`, `resumed`, `checkout` (`amountCcd`, `proofNeeded`, `transport`), `needs-owner` (`request: {id, token, question, challenge, credentialStatements, …}`), `signed`, `checked` (`checks`, `sign`), `submitted` (`tx`, `agentPublicKey`, `paymentSigHex`, `sponsorPublicKey`, `sponsorSigHex`), `done` (`result: {outcome: accepted|refused|waiting|error, line, tx?, receipt?, checks?, request?}`). The flow: run → `waiting` with a request → owner approves (or declines) → run again with `resume` (request token), `answer` and, from then on, `grant` (the shop's grant token, which the page keeps per agent and shop). A run resumed after a refused proof carries that proof's `checks`.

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
| Account-index claims | Store: `accounts/<identity>/<index>`, write-once (Redis `SET NX`), one per new account; the next free index is found by reading (claims and chain) |
| Write budget, treasury fundings per hour | Redis: counters `budget/{month,day,hour}/<period>`, `budget/counter/<kind>/<hour>` (`INCRBY` with expiry). Blob/files: `budget/<YYYY-MM>` (overwritten) |
| Rate caps on writes, runs, sign-ins, new owners and agents | Redis counters `rate/<kind>/<who>/<window>` across every server (with Redis), plus per instance in memory. Reads and shop routes: per instance only |
| Off-chain activity (instructions, refusals, waits) | Store: `activity/<agentId>`, one record, newest 30 |
| Logged-out sessions | Store: `logout/<token id>` (Redis: expires after 25 h) |
| Shops an agent listed through `POST /mcp` | Store: `mcp-shops/<key>` (name, fact, catalog). No sponsor key. `GET /api/v1` reads the prefix. |
| Grok planner: requests and tokens per UTC day, plan cache | Redis: `planner:requests:<day>`, `planner:tokens:<day>`, `planner:plan:<model>:<hash>` (24 h) |

Store: **Upstash Redis** over its REST API when `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set (the Vercel Marketplace integration, Production and Preview); else Vercel Blob (private, reads skip the CDN cache) when `BLOB_READ_WRITE_TOKEN` is set; on Vercel with neither the deploy reports `ready:false`, lists the token as missing and refuses writes with 503; local development uses files (`WITHHELD_STORE_DIR`). Redis stays optional: Blob is the fallback, files the local store. Moving to Redis starts from an empty store: claims already on chain are skipped by the chain check, but Blob's activity lines and logouts aren't carried over (a session logged out before the move works again until it expires, within 24 h). No unauthenticated or failed request writes to the store, and the only unauthenticated read is `GET /api/v1/budget`, at most once a minute per instance (tested).

**When it runs out, the page points at the recording.** A spent write budget, a store over its quota (Redis past its command cap, Blob suspended) or unavailable answers **503** `{"line":"The live demo is paused for now. Watch the recorded run:","code":"budget"|"store","recordedUrl":"/judge"}`; daily account caps answer 503 `code:"accounts"` with the same `recordedUrl`.

**Redis commands (free plan: 500,000 a month).** Every Redis request is one pipeline that also adds its own size to `commands:<YYYY-MM>`, so the month's count is known across every server and the Python planner, at one extra command per request; past `WITHHELD_REDIS_COMMANDS_PER_MONTH` (450,000) the store refuses and the page shows the paused line. A write is one `SET` (claims with `NX`); a read one `GET`; a budget lease (5 writes) six commands; a shared rate check two per cap; a Grok plan three Redis requests (cache read, caps, count and cache write), a cached plan one. Measured on the preview (E2E-RESULTS.md): **about 300 commands per full walkthrough** (15 counted writes, the Grok planner's four fresh and five cached plans included), so the free plan covers about 1,500 walkthroughs a month; Blob saw no operations.

**Write budget (store-backed, every server).** With Redis: atomic counters, **60,000 counted writes a month, 3,000 a day, 600 an hour**. With Blob: one record per month, **1,900 a month** (Hobby includes 2,000 advanced operations, then Blob stops for 30 days), **300 a day** and **120 an hour**. Either way an instance leases 5 writes at a time, and the count includes leased writes not yet used, so it runs ahead of the truth. The day cap keeps one day's abuse from spending Dec 10 and 11. At a cap, creating owners and agents and logging out answer the paused 503; activity lines are dropped; runs and chain actions go on. New accounts are also capped at **30 per identity a day** (from the claim records' times). Blob, measured on Dec 6: one full walkthrough = 16 advanced and 44 simple operations from one instance, 30 counted on the Vercel preview; about 60 walkthroughs a month there.

**Not locked across servers (said plainly).** One order can be paid by two separately signed payments, and today's spend counts finalized payments only, so two runs of the same agent on two server instances at the same moment could each pass the limit check and overshoot the day's limit by one payment. Only the server holds agent keys and it runs one run per agent per instance; a store lock per run would cost two writes per run, so there is none.

## The planner (Grok, data-minimised)

`lib/product/grok-planner.mjs` sends `api/planner.py` exactly three things: the typed instruction (at most 280 characters), the shop's catalog as `{sku, name, kind, colour, priceCcd}`, and the agent's limit (`perPaymentCcd`, `perDayCcd`, `spentTodayCcd`). Never the owner, their account, the agent's wallet, a proof, a credential or an attribute: **the planner is data-minimised too**, so neither our function nor xAI learns who stands behind the agent; the Python side copies only those fields from the request before anything reaches xAI (tested on both sides).

- **Model:** `grok-4-1-fast-non-reasoning` through xAI's official Python SDK (`xai-sdk` 1.21.0, gRPC), `XAI_PLANNER_MODEL` overrides; temperature 0, `max_tokens` 300, `store_messages` false, a 6 s deadline. **Structured output** only (`chat.parse` with a JSON schema): `{items:[{sku, qty}], refused, why}`.
- **Trust:** none in the answer. The JS side checks every sku against the catalog, each quantity (1 to 3), at most 3 lines and 3 bottles, prices the order from the catalog and checks the owner's limit itself (`checkedOrder`, shared with the rule-based planner). Grok choosing a bottle over the limit gives the agent's own refusal, labelled "planned by Grok". An invalid answer, an 8 s timeout, an unreachable function, a missing `XAI_API_KEY`, no Redis, a daily cap or a 401 falls back to the rule-based planner (`plannerLabel: "rule-based"`, `fallback` says why). The narration line is built from the plan's fields; Grok's prose is only `why` (cleaned, at most 120 characters) and a refusal sentence (at most 200).
- **Caller only:** each request carries `x-withheld-ts` and `x-withheld-sig` = HMAC-SHA256 over `ts.body`, keyed by HKDF-SHA256(`SH_ID_DEMO_AGENTS`, label `withheld-planner-hmac-v1`); the function answers 401 to anything else and to a timestamp more than 2 minutes off. On a preview the product calls its own deployment (`VERCEL_URL`) with `VERCEL_AUTOMATION_BYPASS_SECRET` as `x-vercel-protection-bypass`; production calls `WITHHELD_PUBLIC_URL`.
- **Caps (Redis):** `XAI_PLANNER_REQUESTS_PER_DAY` (400) and `XAI_PLANNER_TOKENS_PER_DAY` (300,000) per UTC day; plans cached 24 h by (normalised instruction, catalog hash, limit). Measured on the preview: about 950 tokens a plan (918 prompt, 33 completion), 1.5 s at the function, a cached plan 0.1 s.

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

Nine, **30,699 bytes** of Vercel's 64 KB (Dec 6): `SH_ID_DEMO_ADULT`, `SH_ID_DEMO_BORN2008`, `SH_ID_DEMO_AGENTS` (about 9.9 KB each), the old page's `SH_OWNER_PROOF`, `SH_OWNER2_PROOF` (350 B), `SH_AGENT_1799_KEY`, `SH_AGENT_1849_KEY`, `SH_SHOP_WINE_KEY` (64 B), `WITHHELD_PUBLIC_URL` (33 B). Set by Vercel integrations, never in the env file: **`KV_REST_API_URL`, `KV_REST_API_TOKEN`** (Upstash Redis "withheld-redis", Production and Preview; also `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL`, unused), `BLOB_READ_WRITE_TOKEN` (Blob; the store when Redis isn't connected), `VERCEL_AUTOMATION_BYPASS_SECRET` (system, previews). **`XAI_API_KEY`** lives only in Vercel (Production and Preview) and only `api/planner.py` reads it; without it every plan is rule-based. Optional: `BLOB_ACCESS=public`, `WITHHELD_ACCOUNT_RESERVE`, `WITHHELD_ACCOUNTS_PER_DAY` (30), `WITHHELD_DEMO_OWNERS_PER_HOUR`, `WITHHELD_AGENTS_PER_HOUR`, `WITHHELD_WRITES_PER_MONTH`, `WITHHELD_WRITES_PER_DAY`, `WITHHELD_WRITES_PER_HOUR`, `WITHHELD_REDIS_COMMANDS_PER_MONTH` (450,000), `WITHHELD_SHOP_TRANSPORT=inprocess`, `WITHHELD_PLANNER_URL`, `XAI_PLANNER_MODEL`, `XAI_PLANNER_REQUESTS_PER_DAY` (400), `XAI_PLANNER_TOKENS_PER_DAY` (300,000), `XAI_PLANNER_MAX_TOKENS` (300), `XAI_PLANNER_TIMEOUT_S` (6). `WALLETCONNECT_PROJECT_ID` is optional and public (not in the env file): the Concordium ID app on the owner page. `GET /api/v1` returns it as `walletConnectProjectId`, or null. Concordium Wallet for Web does not need it.

## Measured (Dec 6, 2026, from our machine; E2E-RESULTS.md)

New demo owner 13–16 s. New agent 15–17 s (two finalization rounds). Agent run: plan + 402 under 0.5 s with the rule-based planner; a fresh Grok plan adds 1–2 s on Vercel (a cached one under 0.2 s); an accepted payment about 9–13 s; a refusal 1–3 s. One owner write 5–9 s. Every chain wait is capped at 75 s, so the longest call (agent creation) stays under the 300 s function limit.

## Real vs labelled demo

Real: every account, registration, metadata write, revoke, payment, sponsor co-signature, Concordium ID proof and verifier answer; registry reads through Concordium's hosted MCP. Real: the agent's plan comes from Grok (xAI) when it answers, checked on our side. Labelled demo: demo owners (a server-held testnet seed proves and signs for a fictional owner), the fictional shop and catalog, the treasury funding wallet owners' agents, the rule-based planner when Grok is skipped (each plan says which).

## Code layout

The co-signer check and the shop policies live in `packages/withheld-shop/src/`; `app/cosigner/*.mjs` re-export them. The package has its own lockfile, installed by Vercel's install command (`vercel.json`) and by CI.

## Open risks

- Production's `/api/state` 500 seen on Dec 6 before the anchored `.vercelignore`; the product function was traced with `@vercel/nft` and ran alone from `/tmp` with the env file, but not on Vercel yet.
- Ran on a Vercel preview with a real Blob store on Dec 6 (E2E-RESULTS.md): rewrites, Blob write-once claims, the budget record and gRPC owner lookups all worked. Production itself hasn't run this branch yet.
- The Grok planner and the Redis store have run on the preview only (E2E-RESULTS.md); production needs the same `XAI_API_KEY` and Redis connection, which are set for Production too.
- gRPC to the node fails from our machine (the owner check falls back to the wallet proxy there); on Vercel it answers. An account's public key (the agent's hand) is read only over gRPC: the wallet proxy has no endpoint for an account's credential keys (checked Dec 7: `accEncryptionKey` is the encryption key, the other account paths are 404). With gRPC closed the key is null and no hand is drawn, never a guess.
- Per-instance memory caps reset on a cold start; the store-backed caps and the money floors are the backstop.
- A grant token lives in the page; losing it means the owner taps once more.
- Read-back receipts have no signatures (see the receipts route); the pay response and the run stream do.
- Refusing to co-sign stops the sponsored payment, not the wallet: the agent's key could still send a plain transfer.

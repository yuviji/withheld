# Withheld: product architecture (backend)

The product a judge drives on Concordium testnet: an **owner app** (own wallet or a labelled demo owner), a **Demo wine shop** with a real x402 checkout, an **agent** that takes a typed instruction, and a **shop middleware** other shops can adopt. This file is the backend's contract. The page UI is built on top of it (design system on `lead/design`). Everything on chain is real; nothing on a demo path is mocked.

## Surfaces

| Surface | Code | What it is |
| --- | --- | --- |
| Owner app API | `app/judge/lib/product/` → `/api/v1/*` | Sessions, agents, limits, consent per shop, revoke, proof requests, activity |
| Shop | `packages/withheld-shop/` (middleware), mounted at `/shops/<shop>/*` by `lib/product/shops.mjs` | Catalog, x402 checkout (402 + proof request), grants, pay (co-sign or refuse), receipts |
| Agent | `lib/product/planner.mjs`, `lib/product/runner.mjs` | `plan(instruction, catalog, limits)` (rule-based, swappable), then a real checkout over HTTP |
| Agent Cards | `/cards/<agentId>.json` | Deterministic card per agent, its SHA-256 pinned on chain |
| Old judge page | `/` and `/judge` (`api/state.mjs`, `api/run.mjs`) | Unchanged |

Vercel Hobby allows 12 functions: the whole product is **one** function, `api/product.mjs`, reached through rewrites in `vercel.json` (`/api/v1/*`, `/shops/*`, `/cards/*`). Total: 3 functions.

## Endpoints

All JSON. Chain-writing calls **stream NDJSON** (`application/x-ndjson`): `{"event":"step","id","label","status":"started"|"done","tx"?}` lines, then `{"event":"done","result"}`. A failure ends with `{"event":"error","message"}` then `done` with `result.ok:false`. Auth: `authorization: Bearer <session token>` (from creating a session). Every owner object carries `kind` and `label`; a demo owner's label is "Demo owner: a test key proves for a fictional owner".

| Method, path | Request | Response | Errors |
| --- | --- | --- | --- |
| `POST /api/v1/owners/demo` | `{persona: "adult"\|"born2008"}` | stream; `result: {token, owner}` (new account deployed from the test identity, funded from the testnet faucet) | 400 persona, 503 accounts exhausted / no keys, 429 |
| `POST /api/v1/owners/wallet/challenge` | `{account}` | `{challenge, credentialStatements, expiresAt}` for the browser wallet's `requestVerifiablePresentation` | 400 |
| `POST /api/v1/owners/wallet/session` | `{account, challenge, presentation}` | `{token, owner}`: proof valid at Concordium's verifier, for our challenge, from a credential of `account` | 400, 403 |
| `GET /api/v1/owners/me` | auth | `{owner, balanceCcd, agents:[AgentView]}` | 401 |
| `POST /api/v1/agents` | auth, `{perPaymentCcd, perDayCcd, fundCcd?}` | demo: stream; `result: AgentView`. wallet: `{reservation, tx: WalletTx}` (register) | 400, 401, 503 |
| `POST /api/v1/agents/attach` | auth (wallet), `{reservation, txHash}` | `{agent, txs: [WalletTx setAgentWallet, WalletTx setAgentURI]}`; the server then funds the wallet | 400, 403 |
| `GET /api/v1/agents/:id` | — | `AgentView` (chain state) | 404 |
| `POST /api/v1/agents/:id/limit` | auth, `{perPaymentCcd, perDayCcd}` | demo: stream; wallet: `{tx: WalletTx}` | 400, 401, 403 |
| `POST /api/v1/agents/:id/consent` | auth, `{shop, lend: bool}` | same | same |
| `POST /api/v1/agents/:id/revoke` | auth | same (permanent) | same |
| `POST /api/v1/agents/:id/fund` | auth, `{amountCcd}` | demo: stream (owner → agent wallet); wallet: `{tx: WalletTx transfer}` | same |
| `GET /api/v1` | — | `{ready, missing, shops, store}` | — |
| `POST /api/v1/agents/:id/run` | auth, `{instruction, shop?: "wine", ignoreLimit?: bool, resume?: requestId}` | stream of agent steps (below) | 400, 401, 403, 404, 409 busy, 429 |
| `GET /api/v1/agents/:id/requests` | auth | open proof requests | 401 |
| `POST /api/v1/requests/:rid/approve` | auth; wallet: `{presentation}` | `{grant}`: the shop checked the proof once and keeps it | 400, 401, 403 (proof refused, with the line) |
| `POST /api/v1/requests/:rid/decline` | auth | `{ok:true}` | 401 |
| `GET /api/v1/agents/:id/activity` | — | `{items: [ActivityItem]}` newest first | 404 |
| `GET /cards/:id.json` | — | the Agent Card bytes whose SHA-256 is pinned | 404 |
| `GET /shops/:shop` · `/catalog` | — | shop policy, sponsor account, catalog (fictional bottles priced in CCD) | 404 |
| `POST /shops/:shop/checkout` | `{agentId, items:[{sku, qty 1–3}]}` | **402**, header `PAYMENT-REQUIRED` (x402), body `{order, amountCcd, proof: {needed, request?}}` | 400, 404 |
| `POST /shops/:shop/grants` | `{agentId, request, presentation}` | `{grant}` or 403 `{line}` | 400 |
| `POST /shops/:shop/pay` | header `PAYMENT-SIGNATURE`, `{order}` | 200 receipt + `PAYMENT-RESPONSE`, or 403 `{line, checks}` (the shop didn't sign; nothing sent) | 400, 402, 409 |
| `GET /shops/:shop/receipts/:id` | — | receipt | 404 |

`WalletTx` = what Concordium Wallet for Web needs for `sendTransaction`: `{type: "update", label, sender, contract: {index, subindex}, receiveName, maxEnergy, amountMicroCcd, parameter: {hex, json, schema, schemaType: "TypeSchema"}}` or `{type: "transfer", label, to, microCcd}`. The schema is a ByteArray(n) type schema (tag `0x1e`), so the wallet's `serializeTypeValue(json, schema)` gives exactly the registry's parameter bytes (tested). The browser helper `public/withheld/wallet-owner.mjs` (`connect`, `signIn`, `prove`, `send`, `createAgent`) makes the calls; it hasn't run against the extension yet.

**Agent run stream:** `planned` (`{plan}` or `{refused: line}`), `checkout` (402 seen, `amountCcd`, proof needed?), `needs-owner` (`{request}`: stream ends `outcome:"waiting"`; resume with `resume: requestId` after approve), `signed` (agent's x402 signature), `checked` (`{checks, sign}`), `submitted` (`{tx}`), `done` (`{result: {outcome: accepted|refused|waiting|error, line, receipt?, tx?}}`).

## Data model: where each fact lives

| Fact | Lives | Key |
| --- | --- | --- |
| Agent exists, owner, status (Active/Revoked), wallet, card URI + hash | **Chain** (CIS-8004 `<12802,0>`) | registry |
| Spending limit | **Chain**, owner-only metadata | `withheld.limit` = `25/60` (CCD per payment / per day; a 49-byte JSON value was rejected with `-7208 InvalidMetadata`) |
| Agent wallet's derivation index | **Chain**, owner-only metadata | `withheld.walletIndex` = `"N"` (agent test identity, credential N) |
| Consent per fact per shop | **Chain**, owner-only metadata | `withheld.consent.<shop>`; absent/empty = lent. #1799 also reads `sameHands.consent.wine` |
| Payments, funding transfers | **Chain** (wallet's transactions) | — |
| Proof grant (the owner's proof, kept by the shop) | Store | `shops/<shop>/grants/<agentId>/<ts>.json` |
| Refusals, planner refusals, waits | Store | `activity/<agentId>/<ts>-<id>.json` |
| Open proof requests | Store | `requests/<rid>.json`, answered by `answers/<rid>.json` |
| Sessions | Store (no secrets; key = hash of the token) | `sessions/<sha256>.json` |
| Receipts | Store (tx on chain) | `shops/<shop>/receipts/<id>.json` |

Store adapter (`lib/product/store.mjs`): Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, else files under `WITHHELD_STORE_DIR` (default the OS temp dir). Records are **write-once** (a new key per change) so a CDN-cached read is never stale. Orders are not stored: the 402 carries an HMAC-signed order token (shop key-derived), and the agent wallet's on-chain nonce stops a double spend.

## Accounts

| Role | Account | Key on the server |
| --- | --- | --- |
| Demo owner, 21+ (`adult`) | New account per session on the owner test identity, next free credential index | derived from `SH_ID_OWNER` (seed + identity object) |
| Demo owner, born 2008 | Same, on owner2's identity | `SH_ID_OWNER2` |
| Agent wallet | New account per agent on the agent test identity | `SH_ID_AGENT`; index in `withheld.walletIndex` |
| Treasury | Agent identity, credential 0, `3MLMk6xC…CHEAG4` (20,000 test CCD from the faucet): falls back for demo owners, funds wallet owners' agents | from `SH_ID_AGENT` |
| Wine shop sponsor | `2zJA3Lpa…GWJyw` (unchanged) | `SH_SHOP_WINE_KEY` |
| Wallet owner | The judge's own account | none: the browser signs |

**Budget:** each identity allows `maxAccounts` = 200 credentials (read from each identity object). In use after the Dec 6 build and e2e runs: owner 0–12, owner2 0–4, agent 0–8. That leaves **187 demo sessions (21+), 195 (born 2008) and 191 agent wallets** across all judges; the rate limits (3 demo owners per IP per hour, 40 per hour per instance, 6 agents per owner per hour) keep one visitor from using them up. Indexes are claimed with write-once store records, so two instances never deploy the same one. New demo owners are funded by the testnet faucet's one drop per account (20,000 CCD), falling back to the treasury. Fallbacks if it runs low: issue a further Test IDP identity (`app/spike/01*.mjs`, no sign-up) and add it to the env, or reuse a demo owner account idle over 30 min. Funding is guarded by a floor like `lib/funds.mjs`.

## Env vars (values only in `/workspace/trusted-agents-spike-secrets/withheld-env.txt`, chmod 600)

`SH_ID_OWNER`, `SH_ID_OWNER2`, `SH_ID_AGENT` (each base64 of gzipped `{seedHex, idObject}`), `SH_SHOP_WINE_KEY`, `WITHHELD_PUBLIC_URL` (the production URL, used in Agent Cards), `BLOB_READ_WRITE_TOKEN` (a Vercel Blob store: needed in production), plus the five existing `SH_*` vars of the old judge page. `scripts/env-bundle.mjs` writes the file.

## Measured (Dec 6, 2026, from our machine; E2E-RESULTS.md)

New demo owner 13 s (deploy 8 s + faucet 5 s). New agent 15 s: wallet deploy and register in one finalization round; then wallet bind, card pin and funding in a second round, sent with consecutive nonces. Agent run: plan + 402 under 0.5 s; an accepted payment about 9 s (mostly finalization); a refusal 1 to 3 s. One owner write (consent, limit, revoke) 5 to 7 s. Sponsor fee 7.34 CCD per payment, paid by the shop; the agent pays the price only.

## Real vs labelled demo

Real: every account, registration, metadata write, revoke, payment, sponsor co-signature, Concordium ID proof and verifier answer; registry reads through Concordium's hosted MCP. Labelled demo: demo owners (a server-held testnet seed proves and signs for a fictional owner), the fictional shop and catalog, the treasury funding wallet owners' agents, the rule-based planner (no LLM).

## Code moved

The co-signer check and the three shop policies moved into `packages/withheld-shop/src/` (`cosign.mjs`, `policies.mjs`, plus `grant.mjs`, `readers.mjs`, `shop.mjs`, `x402.mjs`). `app/cosigner/*.mjs` re-export them, so the judge page and its tests are unchanged. The package has its own `package.json` and lockfile: Vercel's install command now runs `npm ci` there too (`vercel.json`), and CI needs the same step before `app/cosigner` and `app/judge` tests (`npm ci --ignore-scripts` in `packages/withheld-shop`).

## Open risks

- Production's `/api/state` answered 500 on Dec 6 after the Git-linked deploy (critic verdict on PR #60); the cause isn't known here. The product function has the same file-tracing needs.
- gRPC to the node fails from our machine; the owner check falls back to the wallet proxy (an account's address is the SHA-256 of the credential that created it). Untested from Vercel.
- Vercel Blob: needs a store connected to the project (`BLOB_READ_WRITE_TOKEN`; private access, `BLOB_ACCESS=public` for a public store). Reads skip the CDN cache. Hobby operation quotas are not measured; every run does a few `list` calls. Records made by the local dev server (e2e grants, refusals) are not on Vercel.
- `vercel.json` rewrites pass the path as `?route=`; how Vercel presents `req.url` to a rewritten function is untested until the first deploy (`productPath` handles both).
- The agent calls its shop over HTTP on its own origin; if a deploy can't reach itself (preview protection), it falls back to calling the shop in process (`transport` in the run stream).
- Concurrency: one in-process queue per account; across instances the chain's nonce rule refuses the second transaction (reported as busy, never double-spent).
- Refusing to co-sign stops the sponsored payment, not the wallet: the agent's key could still send a plain transfer.

# Deploying the judge path to Vercel

For the person deploying from the GitHub repo `yuviji/withheld` (branch `main`) to Yuvraj's Vercel account. Free Hobby plan, `*.vercel.app` only, no custom domain.

## Project settings

| Setting | Value |
| --- | --- |
| Root Directory | `app/judge` |
| Include files outside the Root Directory in the Build Step | **Enabled** (Vercel's default). Required: the functions import `app/cosigner` and `app/spike`, and the packages live in `app/spike/node_modules`. |
| Framework Preset | Other |
| Install Command | `npm ci --prefix ../spike --ignore-scripts && npm ci --prefix ../../packages/withheld-shop --ignore-scripts` (set in `app/judge/vercel.json`): two lockfiles, the spike's and the shop middleware's |
| Build Command | `node scripts/build-site.mjs` (set in `vercel.json`): copies `public/` to `site/` without `public/dev/`, the fixture server and screenshot script |
| Output Directory | `site` (the page, served as static files; built, never committed) |
| Node.js Version | 22.x (`engines` in `app/judge/package.json`) |
| Functions | `api/product.mjs` (the product: `/api/v1/*`, `/shops/*`, `/cards/*` through the rewrites in `vercel.json`), `api/state.mjs` (GET `/api/state`) and `api/run.mjs` (POST `/api/run`, streamed), `maxDuration: 300`; `api/planner.py` (Python, the Grok planner, called only by the product function; `requirements.txt` pins `xai-sdk` 1.21.0 and its dependencies, Vercel installs them), `maxDuration: 15` (`vercel.json`). Four functions of Hobby's 12. Fluid compute on (the default for new projects). A run takes about 3 s refused and about 11 s accepted from our machine, most of it waiting for finalization. |
| Git deployments | Only `main` and `release/**` deploy: every other branch is switched off with the `"**"` key (`git.deploymentEnabled` in `vercel.json`: Vercel matches the keys with minimatch and a branch that matches any `true` key deploys; the team's deploy quota ran out on Dec 7). `main` deploys to production and `release/<name>` to a preview, so push a change there to preview it. |
| Deployment Protection | Leave the **production** `*.vercel.app` URL public, so judges can open it without a Vercel login. Preview URLs can stay protected. |

`app/judge/vercel.json` holds the install, build, output and function settings, so the dashboard only needs the Root Directory. `app/judge/.vercelignore` keeps `public/dev/`, the tests, fixtures and local scripts out of a CLI upload run from `app/judge`. A Git build matches it against the whole checkout, where the anchored patterns match nothing, so every pattern starts with `/`: on Dec 6 a bare `fixtures/` also dropped `app/cosigner/fixtures/`, which the functions read at import, and every function answered `500 FUNCTION_INVOCATION_FAILED`. A test checks the anchoring. The build step is what guarantees `public/dev/` is never served; check `https://<project>.vercel.app/dev/fixture-server.mjs` answers 404 after the first deploy.

## The product (`api/product.mjs`)

Contract: [`ARCHITECTURE.md`](ARCHITECTURE.md). On top of the judge page's five variables below it needs:

| Name | Holds | Value size |
| --- | --- | --- |
| `SH_ID_DEMO_ADULT` | base64 of gzipped `{seedHex, idObject}` of the deploy-only fictional test identity "21 or older": new demo owners | 9,872 bytes |
| `SH_ID_DEMO_BORN2008` | the same for the identity born 2008 | 9,868 bytes |
| `SH_ID_DEMO_AGENTS` | the same for the agents' identity: new agent wallets, the treasury (credential 0, `35pmwttf…`) and the product wine shop's sponsor (credential 3, `2yHPLU4B…`), plus the key that seals sessions and requests | 9,884 bytes |
| `WITHHELD_PUBLIC_URL` | the production URL, written into Agent Cards (`https://withheld-omega.vercel.app`) | 33 bytes |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | set by Vercel when the Upstash Redis store ("withheld-redis", free plan) is connected (Production and Preview). The store for claims, activity, logouts, the write budget, shared rate caps and the planner's caps and cache. `/api/v1` shows `store:"upstash-redis"` | set by Vercel |
| `BLOB_READ_WRITE_TOKEN` | set by Vercel when a Blob store is connected (Storage → Blob, private). The store only when Redis isn't connected; with neither, `/api/v1` answers `ready:false` and every write answers 503 | set by Vercel |
| `XAI_API_KEY` | xAI API key, Production and Preview only, read only by `api/planner.py`. Without it every plan is rule-based (`/api/v1` still says `planner:"grok"`: the function is wired, the fallback answers) | set in Vercel, never in a file |

All nine variables together are **30,699 bytes** of the 64 KB limit (`node app/judge/scripts/env-bundle.mjs --sizes`). `node app/judge/scripts/env-bundle.mjs --out ~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt` writes them (chmod 600, refuses a path in the repo). Optional: `BLOB_ACCESS=public` for a public store, `WITHHELD_ACCOUNT_RESERVE` (default 40), `WITHHELD_DEMO_OWNERS_PER_HOUR` (30), `WITHHELD_AGENTS_PER_HOUR` (40), `WITHHELD_TREASURY_FUNDINGS_PER_HOUR` (10), `WITHHELD_WRITES_PER_MONTH` (1,900) and `WITHHELD_WRITES_PER_HOUR` (120), `WITHHELD_SHOP_TRANSPORT=inprocess`.

`WALLETCONNECT_PROJECT_ID` is optional and public (a WalletConnect Cloud project id). It is not part of the env bundle. `GET /api/v1` returns it as `walletConnectProjectId`, or `null` when it is unset. The owner page uses it to open the Concordium ID app. Concordium Wallet for Web does not need it. When it is unset, that option says it is not available and Concordium Wallet for Web still connects.

**The reserve, and releasing it for judging.** New demo owners and agents stop when fewer than `WITHHELD_ACCOUNT_RESERVE` (40) of an identity's 200 test accounts remain; everyone gets the same plain line ("New test accounts are paused to keep the rest for judges."). To let judges use the rest on Dec 10 and 11: set `WITHHELD_ACCOUNT_RESERVE=0` in Production and redeploy (`/api/v1` shows nothing different; new accounts just start again). To go further, issue another deploy-only Test IDP identity with `app/spike/01*.mjs` (no sign-up) and swap it into the env.

**The write budget.** With Redis: 60,000 counted writes a month, 3,000 a day, 600 an hour (`WITHHELD_WRITES_PER_*`), and the month's Redis commands capped at 450,000 of the free 500,000 (`WITHHELD_REDIS_COMMANDS_PER_MONTH`); `GET /api/v1/budget` shows both (`redisCommands`). With Blob: 1,900 a month, 300 a day, 120 an hour (don't raise the month above 1,900 on Hobby). New accounts: 30 per identity a day (`WITHHELD_ACCOUNTS_PER_DAY`). At a cap, creating owners and agents and logging out answer 503 "The live demo is paused for now. Watch the recorded run:" with `recordedUrl:"/judge"`; payments and owner writes on chain go on. Raise the day and hour caps for Dec 10 and 11 if judging needs it (a redeploy).

**The Grok planner.** `XAI_PLANNER_REQUESTS_PER_DAY` (400) and `XAI_PLANNER_TOKENS_PER_DAY` (300,000) per UTC day, counted in Redis; about 950 tokens a plan, so the token cap is about 315 fresh plans a day; repeated instructions come from the 24 h cache. `XAI_PLANNER_MODEL` (default `grok-4-1-fast-non-reasoning`). Check after a deploy: `node app/judge/scripts/planner-smoke.mjs --base <url>` (signed direct call; reads `SH_ID_DEMO_AGENTS` from the env file and the bypass token, prints neither).

After deploying: `GET /api/v1` shows `ready:true`, `store:"upstash-redis"` (or `"vercel-blob"`), `planner:"grok"` and the wine shop with sponsor `2yHPLU4B…`; `GET /cards/1882.json` hashes to Agent 1882's pin (`f96fa373…`). Blob use is about 18 real writes (30 counted) per full walkthrough on Vercel (Hobby: 2,000 a month, then Blob stops for 30 days; ARCHITECTURE.md has the numbers); watch it in the Vercel dashboard during judging. Money to watch: the treasury (`35pmwttf…`, funds wallet owners' agents 50 CCD each above a 2,000 CCD floor) and the product sponsor (`2yHPLU4B…`, refuses under 50 CCD).

## Environment variables (Production)

Five secrets, all testnet. Their values come from `scripts/env-bundle.mjs` (below); none is in the repo. Total **971 bytes** of Vercel's 64 KB limit (measured Dec 6, 2026 with `--sizes`).

| Name | Holds | Value size |
| --- | --- | --- |
| `SH_OWNER_PROOF` | Agent 1799's owner (fictional test identity): JSON with the public credential ID, the attribute values the demo shops ask about (`dob`, `countryOfResidence`) and the commitment randomness for those two. Enough to make a Concordium ID proof about those attributes; **it can't sign a transaction** (no seed, no account key). | 350 bytes |
| `SH_OWNER2_PROOF` | The same for the second owner (fictional, born 2008), owner of Agent 1849. | 350 bytes |
| `SH_AGENT_1799_KEY` | Signing key (hex) of Agent 1799's registered wallet `4RdnPhrZ…wdoBg`. It signs the x402 payment; it can spend that wallet's test CCD. | 64 bytes |
| `SH_AGENT_1849_KEY` | Signing key of Agent 1849's registered wallet `3NQq1rF1…eckyM`. | 64 bytes |
| `SH_SHOP_WINE_KEY` | Signing key of the Demo wine shop's own sponsor account `2zJA3Lpa…GWJyw`. It co-signs and pays the fee, and only after every check passed. | 64 bytes |

Optional, for one run at a time across every function instance (see "Lock"):

| Name | Holds |
| --- | --- |
| `KV_REST_API_URL` and `KV_REST_API_TOKEN` | Set automatically when an Upstash Redis store is connected through the Vercel Marketplace. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too. |

Neither the owners' seeds nor the owner accounts' keys go to Vercel: the deployed page can't revoke an agent, change consent or move the owners' CCD.

### Printing the values

On the machine that holds `~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/` (outside the repo):

```
cd app/spike && npm ci                               # once
node ../judge/scripts/env-bundle.mjs --sizes         # names and sizes only, no values
node ../judge/scripts/env-bundle.mjs                 # NAME=value lines to paste into Vercel; stdout only, writes no file
```

Paste each value into Vercel's Environment Variables (Production, marked Sensitive), then clear the terminal. Never paste them into an issue, a PR, a chat or a file in the repo.

## Lock and rate limit

- **With a Redis REST store** (env above): one run at a time for the whole deployment (`SET NX` with a 240 s expiry, released when the run ends), 6 runs per IP per 10 minutes and 40 per hour in all.
- **Without one:** the same limits per function instance, in memory. Two runs that land on different instances at the same moment both reach the chain; the agent wallet's second payment then reuses a nonce, the chain refuses it, and that run ends with "Another run is using this agent’s wallet right now. Try again in a minute." Nothing is double-spent.
- Connecting Upstash through the Marketplace means accepting Upstash's terms on Yuvraj's account: **Yuvraj's call.** The page works without it.

## Funds (test CCD, free)

| Account | Balance (Dec 6, 2026, ~5:30 PM PT, after the top-ups below) | Spent per accepted run | Live runs switch off under |
| --- | --- | --- | --- |
| Agent 1799's wallet `4RdnPhrZ…` | 598 CCD | 1 CCD (the price; it pays no fee) | 10 CCD |
| Wine shop sponsor `2zJA3Lpa…` | 2987.4 CCD | about 6.4 CCD net (a 7.4 CCD fee; the 1 CCD price comes back to it) | 60 CCD |
| Agent 1849's wallet `3NQq1rF1…` | 10 CCD | nothing: its runs are refused before anything is sent | no floor |

That is room for about 460 accepted runs before the shop reaches its floor (the global cap is 40 runs an hour). Topped up on Dec 6 from the main owner: the shop by 2045 CCD ([`0fb08798…60e3`](https://ccdexplorer.io/testnet/transaction/0fb087982c2f4bc087223a61dd744b5652727413e6cf825af2869175db1a60e3)), Agent 1799's wallet by 304 CCD ([`4c7a32c7…2b08`](https://ccdexplorer.io/testnet/transaction/4c7a32c79a1984af368c609842672b1fc09dc0f406200c75eb3b43e222492b08)).

**Floor.** `/api/state` reads both balances (kept 30 s per function instance; `FUNDS_FLOOR_CCD` in `lib/config.mjs`). Under a floor it answers `"live": false` with "The demo shop’s test CCD is running low; showing recorded runs until it’s topped up." (or the same for Agent 1799's wallet), the page shows recorded runs, and `/api/run` answers `503`. Topping up switches live runs back on within 30 s, no redeploy. A balance the wallet proxy can't return switches nothing off.

**Morning of Thu Dec 10 (judging starts), on our machine:** check both balances and top up below a comfortable level, then press both buttons on the deployed page once:

```
node app/judge/scripts/top-up.mjs shopWine 1500 2000     # sends 2000 CCD if the shop holds under 1500
node app/judge/scripts/top-up.mjs agent1799 300 300      # sends 300 CCD if Agent 1799's wallet holds under 300
```

Each prints the transaction hash and the balance before and after. Repeat on the morning of Dec 11. The main owner held about 13,465 CCD after the Dec 6 top-ups.

## After deploying

1. `GET https://<project>.vercel.app/api/state` should show `"live": true`, both agents `"Active"`, and the recorded runs. `"live": false` with `liveReason` means an env var is missing or malformed, or a balance is under its floor (see "Funds"); the page then shows recorded runs only.
2. Press the second owner's button first: it spends nothing and should end "Can’t prove 21 or older. The shop didn’t sign."
3. Then Agent 1799's: it should end accepted, with a CCDScan and a CCDExplorer link. If the owner check says "The shop couldn’t look up Agent 1799’s owner.", both the gRPC node and the HTTPS fallback (wallet proxy and CCDScan) failed from Vercel; nothing is signed in that case.

## Checked before handing over

- `vercel build` needs a Vercel login here, so it was **not** run. Instead the function bundle was traced with `@vercel/nft` (the tracer Vercel uses): 720 files, including both Concordium WASM binaries, `recorded-runs.json` and the co-signer's fixture. That traced bundle ran on its own from `/tmp`, with the five env vars and no secrets folder: `/api/state` answered `live: true`, and `/api/run` for the second owner streamed `asked proved signed checked done` and was refused at the verifier.
- Unit tests: `cd app/judge && node --test` (28, no network). They include the slip drift check (`public/dev/sync-slip.sh -c`) and a build of `site/` that must not contain `public/dev/`.

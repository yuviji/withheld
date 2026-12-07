# Deploying the judge path to Vercel

For the person deploying from the private GitHub repo `yuviji/trusted-agents` (branch `main` once `lead/judge` is merged) to Yuvraj's Vercel account. Free Hobby plan, `*.vercel.app` only, no custom domain. The repo stays private.

## Project settings

| Setting | Value |
| --- | --- |
| Root Directory | `app/judge` |
| Include files outside the Root Directory in the Build Step | **Enabled** (Vercel's default). Required: the functions import `app/cosigner` and `app/spike`, and the packages live in `app/spike/node_modules`. |
| Framework Preset | Other |
| Install Command | `npm ci --prefix ../spike --ignore-scripts` (set in `app/judge/vercel.json`) |
| Build Command | `node scripts/build-site.mjs` (set in `vercel.json`): copies `public/` to `site/` without `public/dev/`, the designer's fixture server and screenshot script |
| Output Directory | `site` (the page, served as static files; built, never committed) |
| Node.js Version | 22.x (`engines` in `app/judge/package.json`) |
| Functions | `api/state.mjs` (GET `/api/state`) and `api/run.mjs` (POST `/api/run`, streamed). `maxDuration: 300` for both (`vercel.json`). Fluid compute on (the default for new projects). A run takes about 3 s refused and about 11 s accepted from our machine, most of it waiting for finalization. |
| Deployment Protection | Leave the **production** `*.vercel.app` URL public, so judges can open it without a Vercel login. Preview URLs can stay protected. |

`app/judge/vercel.json` holds the install, build, output and function settings, so the dashboard only needs the Root Directory. `app/judge/.vercelignore` also keeps `public/dev/`, the tests, fixtures and local scripts out of the upload. Git deployments apply it too, to the whole checkout (Vercel uses the Root Directory's `.vercelignore` in a monorepo), so every pattern starts with `/`: on Dec 6 a bare `fixtures/` also dropped `app/cosigner/fixtures/`, which the functions read at import, and every function answered `500 FUNCTION_INVOCATION_FAILED`. A test checks the anchoring. The build step is what guarantees `public/dev/` is never served; check `https://<project>.vercel.app/dev/fixture-server.mjs` answers 404 after the first deploy.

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

On the machine that holds `/workspace/trusted-agents-spike-secrets/` (outside the repo):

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
- Unit tests: `cd app/judge && node --test` (28, no network). They include the designer's drift check (`public/dev/sync-slip.sh -c`) and a build of `site/` that must not contain `public/dev/`.

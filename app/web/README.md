# Same Hands: one-page app (local, Concordium testnet)

One page with three parts: the agent's live registry status, a real CCD deposit through x402 and our broker, and the owner's revoke. After a deposit, the page shows Jony's approved slip, drawn from that deposit's real values.

It runs on localhost only. Nothing is deployed.

## What it does

| Part | What happens | Spike code reused |
| --- | --- | --- |
| Registry | Reads `is_active`, `get_agent_wallet`, the badge and `revoked_at` from the hosted Agent Registry (CIS-8004 `<12802,0>`), `badge_valid` from check-badge, and the wallet balance from the wallet proxy. **The status comes from `is_active`**, because check-badge answers HTTP 200 for a revoked agent too. If a read fails, the page says it is unavailable. | `mcp.mjs`, `registry.mjs` (`badgeOf`), `deposit-harness.mjs` (`account`) |
| AI agent | Asks our broker for terms (x402 402), then signs the deposit from the agent's registered wallet. The memo holds the agent id and a one-time reference. The signed payment stays on the server until it is sent, for up to about 5 minutes. | `deposit-harness.mjs` (`post`, `signDeposit`), `x402-https.mjs`, `deposit-memo.mjs` |
| Broker | Sends the signed payment to our broker (`20-broker.mjs`, started by the server on port 4410). It shows all six checks, whether our broker co-signed, and the transaction hash with a CCDScan link. On a refusal it shows "Our broker did not sign. No transaction." and, for a revoke, "The registry shows Revoked." | `20-broker.mjs`, `deposit-checks.mjs`, `wallet-binding.mjs` |
| Owner | Revokes the agent with a real transaction: built by the hosted registry, signed by the owner account, sent through the wallet proxy, then waits for finalization. Same steps as `09-revoke.mjs`. **It never revokes #1735.** It needs the agent id as confirmation. | `registry.mjs` (`signUpdate`, `submitRaw`), `lib.mjs` (`waitFinalized`) |
| Slip | `design/pitches/src/deposit-slip-hero.html` and `sig-path.js` are served byte for byte. Their `run.json` comes from the live outcome: `#accepted` for a co-signed deposit, and the hero frame for a deposit refused after a revoke. No other refusal gets a slip, and neither does a refusal where a needed value could not be read. | design files, unchanged |

**Keys stay server-side.** The spike modules read them from `/workspace/trusted-agents-spike-secrets/`. The browser only ever gets public values: addresses, public keys, signatures and hashes. `runs.jsonl` logs the public values of every action.

**What the page leaves out on purpose:** Agent Card names and hashes (the card check shows only "matches" or "does not match"), the word "instant", and any timing figure.

## Run it

```
cd app/spike && npm ci          # once; app/web has no dependencies of its own
cd ../web && node server.mjs    # http://127.0.0.1:4420
```

| Variable | Default | |
| --- | --- | --- |
| `AGENT_ID` | `1735` | The agent to show and pay for |
| `WALLET_ROLE` | `owner-wallet` | Secrets file of that agent's registered wallet (`hero-wallet` for #1741) |
| `DEPOSIT_MICRO_CCD` | `1000000` | 1 CCD |
| `WEB_PORT` | `4420` | Our broker always uses 4410 |

The type is Plus Jakarta Sans, Inter and Geist Mono, installed on the machine, the same as `design/render.sh`. A machine without those fonts falls back to other fonts, and the slip will not match.

**To try the revoke**, start the server with a newly registered agent that has its own wallet. The steps are in the deposit-gates handoff in `STATE.md`: about 54 CCD to set up, plus a card pin. Then: sign a deposit → owner revokes → send the signed deposit. Our broker refuses it, and the page shows the hero slip.

## Tests

```
cd app/web && node --test                       # 15 route, page and slip tests, stand-ins for the testnet, spend nothing
cd app/spike && node --test 20-broker.test.mjs  # 15, relays to the real registry, nothing co-signed or sent
cd app/agent-card && node --test serve.test.mjs # 7
```

All three passed on Dec 5, 2026, at about 3:40 PM PT: 15/15, 15/15 and 7/7. The web tests don't prove anything about the chain.

**Slip match.** The app's slip routes were fed the #1741 hero run values and rendered at 3200×2000 with the same Chrome flags as `design/render.sh`. Both frames match `design/approved/deposit-slip-hero.png` and `01-deposit-received.png` exactly: zero pixels differ. This was a one-off check, not an automated test.

## Testnet smoke run (Dec 5, 2026, one run each, first attempt)

| What | Result |
| --- | --- |
| Status read, #1735 (3:09 PM PT) | Active, `badge_valid: true`, badge `JyP9XeEWhYjc92bBNKjMS`, registered wallet `4hijZx9h…oQH` = paying wallet, 15 CCD. All six reads answered, in about 1.9 s. |
| Deposit, #1735, 1 CCD (signed 3:10:26 PM PT) | **Accepted.** All six checks passed and our broker co-signed: [`12b52b8c1bc2b20aaf428a4ecd38e80d15da072ebf535c398c0ad6b022192781`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=12b52b8c1bc2b20aaf428a4ecd38e80d15da072ebf535c398c0ad6b022192781). The wallet proxy reports it finalized, outcome success, sender `4hijZx9h…oQH`, recipient the broker `3W9zHpD6…zJ`, amount 1,000,000 µCCD, sender cost 0. The wallet then held 14 CCD. The memo was `agent 1735 deposit d1bc28a7…b408`. The page showed the accepted slip, drawn from this deposit. The CCDScan page was not opened here. |
| Status read and deposit attempt, #1741 (revoked), its own wallet (3:11 PM PT) | The registry shows Revoked (`revoked_at` 13:03:42 UTC Dec 4), `badge_valid: false`. **Refused at the terms step:** 403 on the unpaid request, only `status` failed. Our broker gave no terms, so the agent signed nothing, no broker signature was made and nothing was sent. The page showed no slip, by design. |
| Revoke through the app | **Not run.** #1735 must never be revoked, and no unrevoked spare agent exists. The route is covered only by the stand-in tests. |

## Files

- `server.mjs`: the entry point. Starts our broker and wires in the live testnet code.
- `live.mjs`: the testnet calls, all through `app/spike`.
- `app.mjs`: the routes (`/api/status`, `/api/state`, `/api/sign`, `/api/send`, `/api/revoke`, the slip files and badge SVGs), and one action at a time.
- `slip.mjs`: turns a live outcome into the slip's `run.json`, and the check list into what the page shows.
- `public/`: the page. It uses the slip's paper, rules and type. Blue is never used outside a signature.
- `app.test.mjs`: the tests.
- `runs.jsonl`: public record of every action this app has taken on testnet.

## Open points

- The slip's name field is `Agent <token id>`. #1735's Agent Card still says "Second Signature test agent", so for #1735 the slip name and the card name differ. The slip shows no card name.
- CCD only. Gate 6 (VCHF or a test token) is still blocked, and `x402-https.mjs` has no token payments yet.

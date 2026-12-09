# Withheld: one-page app (local, Concordium testnet)

One page. The first thing on it is the deposit slip for the current agent, filling in as the run goes; beside it are the three actions (the AI agent signs, our broker checks, the owner revokes), and under it the agent's live Agent Registry read. Design notes and the state list: `DESIGN-NOTES.md`.

It runs on localhost only. Nothing is deployed.

## What it does

| Part | What happens | Spike code reused |
| --- | --- | --- |
| Registry | Reads `is_active`, `get_agent_wallet`, the badge and `revoked_at` from the hosted Agent Registry (CIS-8004 `<12802,0>`), `badge_valid` from check-badge, and the wallet balance from the wallet proxy. **The status comes from `is_active`**, because check-badge answers HTTP 200 for a revoked agent too (the page doesn't explain this; it just says "Agent Registry"). The official Verified by Concordium badge shows only while the status is Active. If a read fails, the page says it is unavailable, and a failed re-read clears the last status ("Last read 14:03:26 CET. The latest read failed.") instead of leaving an old "Active" on screen. | `mcp.mjs`, `registry.mjs` (`badgeOf`), `deposit-harness.mjs` (`account`) |
| AI agent | Asks our broker for terms (x402 402), then signs the deposit from the agent's registered wallet. The memo holds the agent id and a one-time reference. The signed payment stays on the server until it is sent, for up to about 5 minutes. **Discard** (a text link beside Sign while a deposit is held; `POST /api/discard`) drops it on the server: nothing is sent, our broker never sees it, and Sign works again at once. If our broker can't read the Agent Registry when the agent asks for terms, nothing is signed: the page shows that as an error beside Sign and the slip stays as it was. After a refusal, once the registry shows the agent Revoked, Sign turns quiet ("Try another deposit", outlined, not filled), so the refused slip stays the result. | `deposit-harness.mjs` (`post`, `signDeposit`), `x402-https.mjs`, `deposit-memo.mjs` |
| Broker | Sends the signed payment to our broker (`20-broker.mjs`, started by the server on port 4410). It shows the six checks ("Our broker's checks for the last deposit"), each as passes, **fails** (bold, in the slip's white field box with a form-red rule) or **not checked** with a reason (at the request for terms the wallet, wallet-agents and memo checks never ran: "not checked: no payment yet", and our broker itself now marks them `ok: null`, never `ok: true`; if the registry can't be read, every check says so and a seventh row, "Agent Registry could be read", fails). It shows whether our broker co-signed and the transaction hash with a CCDScan link. On a refusal it shows "Refused at 14:03:45 CET. No transaction." and one plain sentence per failed check, for example "The registry shows Revoked.", "Paid from a wallet that isn't Agent 1799's.", "Another Active agent uses this wallet.", "The memo doesn't match this deposit.", "The broker couldn't read the registry." (each one is also the slip's reason line). On an accepted deposit it reads the finalized transaction from the wallet proxy and says "Fee paid by our broker; the agent paid 0 CCD in fees" only if the sender cost is 0 and the sponsor is our broker. | `20-broker.mjs`, `deposit-checks.mjs`, `wallet-binding.mjs` |
| Owner | Revokes the agent with a real transaction: built by the hosted registry, signed by the owner account, sent through the wallet proxy, then waits for finalization. Same steps as `09-revoke.mjs`. **It never revokes #1735**, the project's standing Active agent: the server refuses, and the page hides the revoke for it ("Revoking Agent 1735 is switched off in this app."). The page asks inline before it revokes (first click arms it, a second confirms), and the API needs the agent id as confirmation. **The server also refuses a revoke (409, no transaction) once the latest registry read shows Revoked, or after this app's own revoke went through**, and `/api/state` then reports `canRevoke: false`. A failed revoke stays on screen. | `registry.mjs` (`signUpdate`, `submitRaw`), `lib.mjs` (`waitFinalized`) |
| Slip | `design/pitches/src/deposit-slip-hero.html` and `sig-path.js` are served byte for byte; the approved frames render exactly as before (0 differing pixels). `run.json` comes from live values. Before our broker answers: `#blank` (nothing signed) or `#held` (the agent's real signature, not sent), with the official badge in the stub only while the latest registry read is Active. After: `#accepted` (approved twin), the approved hero for a refusal after a revoke, `#refused` with one plain reason for any other refusal (wrong wallet, shared wallet, memo, owner, card, and a registry our broker couldn't read after the agent signed: "The broker couldn't read the registry."), `#unsigned` for a refusal at the terms step (both lines empty, "The broker gave no payment terms."), and `#settled` (the accepted twin without the badge) once the registry shows the agent Revoked. A page that couldn't read the badge gets no slip: the slip's space closes up and one plain sentence sits in the slip's white field box. | design files |

**Keys stay server-side.** The spike modules read them from the folder named by `SPIKE_SECRETS`, outside the repo (see `app/spike/lib.mjs`). The browser only ever gets public values: addresses, public keys, signatures and hashes. `runs.jsonl` logs the public values of every action.

**One clock.** Every time on the page is Zurich time labelled CET, from the same `public/clock.js` the slip's time comes from, so the slip's "14:03 CET" and the page's "14:03:42 CET" are the same instant. The revoke line on the page uses the registry's `revoked_at`, the value the slip prints.

**A broker error on Send keeps the signed deposit.** It is dropped only when our broker actually answered (200 accepted or 403 refused). After any other answer the page shows the error and the deposit stays held, and either Send or Sign works. Our broker takes each deposit reference once, whatever happens next, so a resend after a 5xx that reached it will most likely be refused at the memo check; the page says so and suggests signing a new one. If the broker couldn't be reached at all, a resend can work. A held deposit turns Send off by itself when it expires.

**What the page leaves out on purpose:** Agent Card names and hashes (the card check shows only "matches" or "does not match"), registry field names, the word "instant", and any timing figure. While a testnet call runs, the page shows one sentence beside the action ("The owner is revoking the agent. Waiting for finalization."), announced once, with no running count.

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

**To try the revoke**, use the filming agent below, which is still Active: `AGENT_ID=1799 WALLET_ROLE=hero-wallet-5 node server.mjs`. Then: sign a deposit → owner revokes → send the signed deposit. Our broker refuses it, and the page shows the hero slip. The revoke is permanent, so it is one take. After that, a new agent is needed (see the deposit-gates handoff in `STATE.md`).

## Filming agent (#1799)

Set up on Dec 5, 2026, 3:42 to 3:44 PM PT, for the live revoke take. **Still Active. Not revoked.** It is the only Active agent besides #1735.

| What | Value |
| --- | --- |
| Label | **filming agent** (registry label `L`) |
| Agent | #1799, badge `JyP9U26JEmrW2MmEkefbm`, owner `462jsV8i…AZ` |
| Card name | `Agent 1799`, matching the slip's name field |
| Wallet | [`4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg), opened from the owner's identity (credNumber 6), secrets role `hero-wallet-5`. No other agent uses it. |
| Wallet deployed | [`f11ff07e…ab3a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f11ff07eb51c14cbe0405ac6e1853ae7ca62181212911608007422922063ab3a), cost 0 |
| Funded, 54 CCD from the owner | [`7e782789…d04d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7e7827896de947527a47e8a5c3d6004cca8f66b7bfe94ea6cabc6d51d556d04d), fee 5.269331 CCD |
| Registered | [`937e7e99…6137`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=937e7e99705f123986137327a96b70cfa3a5a783096648cd22591cd526a96137), 22.917905 CCD |
| Wallet set on the agent | [`fed21542…c99e`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fed215426cf80e7e2adee776a75aaabdf1f295cd49a957998d34749a5292c99e), 21.887178 CCD |
| Card pinned | [`a948f0d0…7d2e`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a948f0d0fbdcc22ff1d165c9d2f6b67ddb620e2ece35955bc1dfd716d60c7d2e), 22.739106 CCD. Read back: the on-chain hash equals the card's SHA-256, `badge_valid: true`, no issues. |
| Smoke deposit, 1 CCD | [`38050793…279f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f), see below |

All of these are finalized and successful on the wallet proxy. The CCDScan pages were not opened here; open them once before filming.

## Tests

```
cd app/web && node --test                       # 39 route, page and slip tests, stand-ins for the testnet, spend nothing
cd app/spike && node --test 20-broker.test.mjs  # 16, relays to the real registry, nothing co-signed or sent
cd app/agent-card && node --test serve.test.mjs # 7
```

Last run Dec 6, 2026, about 10:05 AM PT: 39/39, 16/16 and 7/7. The web tests don't prove anything about the chain.

**Slip match.** The app's slip routes were fed the #1741 hero run values and rendered at 3200×2000 with the same Chrome flags as `design/render.sh`. Both frames match `design/approved/deposit-slip-hero.png` and `01-deposit-received.png` exactly: zero pixels differ. This was a one-off check, not an automated test.

## Stand-in states (internal only)

`dev/standin.mjs` runs the real `createApp` with fake testnet calls; `dev/shots.mjs` drives it through every page state and writes screenshots and page text to `/tmp/withheld-states/<state>-<width>.png` at 1440×900, 768 and 390 wide:

```
cd app/web && node dev/shots.mjs              # all 20 states × 3 widths, a few minutes
node dev/shots.mjs accepted hero              # only states whose name contains a word
node dev/standin.mjs                          # browse it yourself: http://127.0.0.1:4431, POST /__scenario/<name> to switch
```

Each state is saved twice: `<state>-<width>.png` is the first screen as a visitor sees it, `-full.png` the whole page. States: first-load, signed-held, discarded, accepted, revoke-armed, signed-then-revoked, revoked-then-refused-hero, accepted-then-revoked, revoked-first-load, terms-refusal, wrong-wallet, shared-wallet, bad-memo, registry-down-on-send, registry-down-on-terms, registry-read-error, broker-500-on-send, revoke-failure, expired-held, offline-refresh. It needs `playwright-core` (set `PLAYWRIGHT_CORE` to its `index.mjs`) and Chrome (`CHROME`, default `/usr/bin/google-chrome`).

**Stand-in output is never evidence.** It proves the page, not the chain. Values come from the #1741 hero run (`dev/fixtures.mjs`); the memo, the other wallet and the other agent are spelled PLACEHOLDER because no run has them. No stand-in screenshot goes in the README, the video or Devpost.

## Testnet smoke run (Dec 5, 2026, one run each, first attempt)

| What | Result |
| --- | --- |
| Status read, #1735 (3:09 PM PT) | Active, `badge_valid: true`, badge `JyP9XeEWhYjc92bBNKjMS`, registered wallet `4hijZx9h…oQH` = paying wallet, 15 CCD. All six reads answered, in about 1.9 s. |
| Deposit, #1735, 1 CCD (signed 3:10:26 PM PT) | **Accepted.** All six checks passed and our broker co-signed: [`12b52b8c1bc2b20aaf428a4ecd38e80d15da072ebf535c398c0ad6b022192781`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=12b52b8c1bc2b20aaf428a4ecd38e80d15da072ebf535c398c0ad6b022192781). The wallet proxy reports it finalized, outcome success, sender `4hijZx9h…oQH`, recipient the broker `3W9zHpD6…zJ`, amount 1,000,000 µCCD, sender cost 0. The wallet then held 14 CCD. The memo was `agent 1735 deposit d1bc28a7…b408`. The page showed the accepted slip, drawn from this deposit. The CCDScan page was not opened here. |
| Status read and deposit attempt, #1741 (revoked), its own wallet (3:11 PM PT) | The registry shows Revoked (`revoked_at` 13:03:42 UTC Dec 4), `badge_valid: false`. **Refused at the terms step:** 403 on the unpaid request, only `status` failed. Our broker gave no terms, so the agent signed nothing, no broker signature was made and nothing was sent. The page showed no slip, by design. |
| Status read, #1799, filming agent (3:44 PM PT) | Active, `badge_valid: true`, registered wallet `4RdnPhrZ…doBg` = paying wallet, 54 CCD. |
| Deposit, #1799, 1 CCD (signed 3:44:29 PM PT) | **Accepted.** All six checks passed and our broker co-signed: [`38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f). Finalized, outcome success, sender cost 0, sponsor fee 7.257162 CCD paid by the broker. Memo `agent 1799 deposit 031c3bad…af2a`. The wallet then held 53 CCD. **The page drew no slip:** `slip.mjs` accepted only badges starting `JyP9X`, and #1799's starts `JyP9U`. Fixed after the run (any 21-character Base58 badge), with a test, and checked against this run's logged values; the slip was not re-rendered in the browser, because that needs a new deposit. |
| Status read and deposit attempt, #1741 (revoked), its own wallet (Dec 6, 8:25 AM PT, 17:25:32 CET; by the critic) | Same answer as Dec 5: **refused at the terms step**, 403, only `status` failed, nothing signed, no broker signature, no transaction. The page drew `#unsigned`. Logged in `runs.jsonl`. |
| **Wrong wallet, #1799 (filming agent, Active), paid from #1741's wallet** (Dec 6, signed 10:00:27 AM PT / 19:00:27 CET, refused 10:00:32 AM PT / 19:00:32 CET) | `AGENT_ID=1799 WALLET_ROLE=hero-wallet`. Paying wallet `3tRyo1ks…MEr8y` (#1741's wallet; #1741 is Revoked, so no Active agent uses it); #1799's registered wallet is `4RdnPhrZ…doBg`. Sign: our broker checked the unpaid request (status, owner and card passed; wallet, wallet-agents and memo `ok: null`, not run) and gave terms; the agent signed with memo `agent 1799 deposit fe1677c4…3ad2`. Send: **our broker refused, 403**, `failed: payer, walletAgents` (paid from `3tRyo1ks…`, must be `4RdnPhrZ…`; Active agents on the paying wallet: none); status Active, owner, card and memo passed. **No broker signature, nothing submitted** (the broker log has no `BROKER_SIGNED` or `SUBMITTING`), no transaction. The paying wallet before and after: 19 CCD, nonce 2, latest transaction `fd81ab73…fe5e6` (the #1741 hero twin), unchanged on the wallet proxy. The page drew `#refused` with "Paid from a wallet that isn't Agent 1799's." and "The broker checked and did not sign.", an empty badge circle, and the signature drawn from the paying wallet's own key. The registry row still shows #1799 Active and verified, with "Not Agent 1799's registered wallet." Revoke was not pressed. |
| Revoke through the app | **Not run.** #1735 must never be revoked. #1799 is kept Active for the filmed take. The route is covered only by the stand-in tests. |

## Files

- `server.mjs`: the entry point. Starts our broker and wires in the live testnet code.
- `live.mjs`: the testnet calls, all through `app/spike`.
- `app.mjs`: the routes (`/api/status`, `/api/state`, `/api/sign`, `/api/send`, `/api/revoke`, the slip files and badge SVGs), and one action at a time.
- `slip.mjs`: turns a live outcome into the slip's `run.json`, the check list into pass / fail / not-checked rows, and failed checks into plain reasons.
- `public/`: the page. It uses the slip's paper, rules and type. Blue is never used outside a signature.
- `public/clock.js`: the one clock (Zurich, CET), imported by both `slip.mjs` and the page.
- `dev/`: the stand-in harness and screenshot driver (internal only, see above).
- `app.test.mjs`: the tests.
- `runs.jsonl`: public record of every action this app has taken on testnet.

## Open points

- The slip's name field is `Agent <token id>`. #1735's Agent Card still says "Second Signature test agent", so for #1735 the slip name and the card name differ. The slip shows no card name.
- This broker charges CCD. `x402-https.mjs` can sign an allowlisted token (EUDemo) when a shop's 402 asks for one. This broker does not.

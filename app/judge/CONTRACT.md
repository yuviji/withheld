# Judge path: page ↔ API contract (lead, Dec 6, 2026)

The deployed judge page (`app/judge/public/`, designer) talks to the API (`app/judge/api/`, builder) only through this contract. Change it only by editing this file in the same commit as the code, and tell the other side in your report.

## What a judge can do

1. **Wine shop, Agent 1799.** Press one button. Demo wine shop (fictional) asks "21 or older?". Agent 1799's owner (a fictional Concordium testnet test identity) proves it with a zero-knowledge proof made on our server from proof material only: the credential ID, the attribute values and their commitment randomness, for a fictional test identity (no seed, no account key; "Demo: a test key proves for a fictional owner"). The shop checks the proof at Concordium's hosted verifier, the agent in the Agent Registry (Active, paying from its registered wallet, proof from its registered owner) and the owner's consent. Only then does the shop's own sponsor key co-sign the agent's x402 payment, which lands on Concordium testnet. Slip: "21 or older. Name withheld."
2. **Wine shop, the second owner's agent.** Same button for the second fictional owner (test identity born 2008). The proof fails at Concordium's verifier. The shop's line stays empty: "Can't prove 21 or older. The shop didn't sign." Nothing is submitted.
3. **Every real transaction** links to both CCDScan (testnet.ccdscan.io) and CCDExplorer (ccdexplorer.io, testnet).

## Endpoints

### `GET /api/state`

```json
{
  "live": true,                       // false = the page serves recorded runs only (no test keys, or test CCD below a floor)
  "liveReason": null,                 // plain sentence when live is false, e.g. "The demo shop’s test CCD is running low; showing recorded runs until it’s topped up."
  "busy": false,                      // another run holds the lock
  "agents": [
    { "key": "owner",  "agentId": 1799, "name": "Agent 1799", "badge": "JyP9U26JEmrW2MmEkefbm",
      "wallet": "4Rdn…", "ownerLabel": "Fictional test identity", "status": "Active" | "Revoked" | null,
      "statusReadAt": "ISO" },
    { "key": "owner2", "agentId": 1849, "name": "Agent 1849", "badge": "JyP9UxpNp4nuWbeM6VbBa", "wallet": "3NQq…",
      "ownerLabel": "Fictional test identity, born 2008", "status": "Active", "statusReadAt": "ISO" }
  ],
  "shop": { "id": "wine", "name": "Demo wine shop", "asks": "21 or older", "amount": "1.00", "currency": "CCD",
            "sponsor": "2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw" },   // the shop's own sponsor account
  "recorded": [ RunResult, … ]        // newest first; real past runs, each labelled recorded
}
```

### `POST /api/run`  body `{ "shop": "wine", "owner": "owner" | "owner2" }`

Response is **NDJSON, streamed** (`Content-Type: application/x-ndjson`), one event per line, so the page can fill the slip as the run goes:

| `event` | Extra fields | Meaning |
| --- | --- | --- |
| `asked` | `statement` ("21 or older"), `challenge` (hex, shortened ok) | The shop issued a one-time challenge for this payment |
| `proved` | `ok` (bool), `reason` | The owner's proof was made (demo test key). `ok:false` only if the SDK refused to build it |
| `signed` | `agentPublicKey`, `paymentSigHex` | The agent signed the x402 payment (not yet sent) |
| `checked` | `checks: [{id, label, ok: true\|false\|null, reason}]`, `sign` (bool) | The shop's checks. `ok:null` = not checked, never shown as passing |
| `submitted` | `tx: {hash, ccdscan, ccdexplorer}` , `shopPublicKey`, `shopSigHex` | The shop co-signed as sponsor and sent it |
| `done` | `result: RunResult` | Final. Always the last line, also on refusal or error |
| `error` | `message` (plain sentence) | Something broke. Followed by `done` with `result.outcome: "error"` |

`409` with `{ "busy": true, "message": "…" }` when another run holds the lock. `429` with `{ "message" }` when rate-limited (6 runs per IP per 10 minutes, 40 per hour in all). `400` with `{ "error" }` for a bad body, `405` for the wrong method, `503` with `{ "live": false, "message" }` when live runs are off (no test keys, or test CCD below a floor; `message` is the same sentence as `/api/state`'s `liveReason`), or `503` with `{ "message" }` when the lock store can't be reached. Only a `200` streams NDJSON. Only a press that gets the lock counts against the rate limit: a `409`, a `503` or a `400` uses up none of a visitor's runs.

**Funds floor.** Both endpoints read the shop's sponsor balance and Agent 1799's wallet balance (kept 30 s per function instance). Under 60 CCD in the shop's account or 10 CCD in Agent 1799's wallet, `live` is `false` with that reason, and `/api/run` answers `503` the same way. A balance that can't be read switches nothing off.

### `RunResult`

```json
{
  "id": "run id", "recorded": false, "at": "ISO", "shop": "wine", "owner": "owner",
  "agentId": 1799, "agentName": "Agent 1799", "badge": "…",
  "outcome": "accepted" | "refused" | "error",
  "slipLine": "21 or older. Name withheld." | "Can’t prove 21 or older. The shop didn’t sign." | another refusal line (= reason) | null (error),
  "reason": null | "plain sentence",
  "checks": [ { "id": "payment|challenge|proof|binding|status|payer|owner|consent", "label": "plain words", "ok": true, "reason": "…", "detail": "…" (optional) } ],
  "stubs": [],
  "amount": "1.00", "currency": "CCD",
  "agentPublicKey": "hex", "paymentSigHex": "hex",
  "shopPublicKey": "hex" | null, "shopSigHex": "hex" | null,
  "tx": { "hash": "…", "ccdscan": "https://testnet.ccdscan.io/…", "ccdexplorer": "https://ccdexplorer.io/testnet/transaction/…",
          "sponsor": "address", "sponsorFeeCcd": "7.410884", "senderFeeCcd": "0" } | null,
  "finalizedAt": "ISO" | null,
  "consent": { "withdrawnTx": TxLinks, "restoredTx": TxLinks }   // optional, recorded runs only (below)
}
```

`finalizedAt` is the slot time of the finalized block that holds the payment, read from the chain: the wallet proxy's `submissionStatus` names the block, and its record of the agent wallet's transactions gives that block's time (it must name the same block). CCDScan isn't used for this: on Dec 6 it indexed about 35 s behind the chain, too late for a fresh payment. It is `null` when there is no payment or the chain couldn't show the time; then the page shows no time. It is not the server's clock.

`consent` (optional) is on a recorded run refused because the owner had withdrawn consent: the owner's two on-chain metadata writes around that run, `sameHands.consent.wine` set to `withdrawn` before it and cleared after it. `TxLinks` is `{ "hash", "ccdscan", "ccdexplorer" }`, the same link shape as `tx`. One recorded run carries it: `run-20261206232255-1f0cad` (slip line "Owner stopped lending ‘21 or older’ to this shop."; withdraw `b5aa7236…f082`, restore `98c2e692…0228`). Live runs never carry it: the deployed page can't change consent.

Times on the page are Zurich time labelled CET, like the slip (`app/web/public/clock.js`).

## Notes from the API build (builder, Dec 6)

- **Agent 1849** is the second owner's own Active agent (owner `3wL5zaFz…tnY9Na`, wallet `3NQq1rF1…eckyM`), registered Dec 6. Its only failing check is the proof.
- **Check ids, in order:** `payment` ("x402 payment signed for this order": x402 verified it, and the memo the agent signed names this agent and this challenge), then the co-signer's `challenge`, `proof`, `binding`, `status`, `payer`, `owner`, `consent`. Labels come from the API (`lib/run.mjs` `checkLabels`); show them as given. `sign` is true only when every check is `ok: true`.
- **Refusal lines** are the co-signer's (`app/cosigner/README.md`), one per run. Besides the two above, a run can end with e.g. "Owner stopped lending ‘21 or older’ to this shop." (consent withdrawn on chain; one such real run is in `recorded`), "The shop couldn’t look up Agent 1799’s owner.", or "Owner revoked this agent." The slip shows `slipLine`; the API adds no time to it.
- **Apostrophes** in lines and labels are typographic (’ ‘).
- **CCDExplorer link format** is checked: `https://ccdexplorer.io/testnet/transaction/<hash>` shows the transaction ("Sponsored Account Transaction" for an accepted run). `…/testnet/tx/<hash>` is a 404.
- `sponsorFeeCcd` is the fee the shop's sponsor account paid, read from the finalized transaction; `senderFeeCcd` is what left the agent's wallet beyond the price (balance before and after), `"0"` on every accepted run so far.
- A recorded run may carry `ranFrom` (where it ran, e.g. "our development machine").
- `error` is followed by `done` with `outcome: "error"`, `reason` = the message. A run that has started streaming always ends with `done`.
- `reason` on a check is what the page shows. When a source's own words are technical, `reason` is plain and the raw answer is in `detail` (not for display): a verifier 400 reads "Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’." with `detail` "verifier 400: \"Invalid cryptographic proofs: The credential was not valid..\"".

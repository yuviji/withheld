# Path to production

This is the shop middleware in `packages/withheld-shop`. It is testnet software. Nothing here submits a transaction, and a mainnet shop refuses to take a payment.

The nine checks on a payment are unchanged: payment, challenge, proof, binding, registry status, payer, owner, consent, limit. Leaving the new options off keeps the previous behavior, including the refusal sentences.

## Install

The package is not on npm (`"private": true`). From a checkout:

```
npm install /path/to/packages/withheld-shop
```

`index.mjs` is the entry. `index.d.mts` is the typed API. `npm run typecheck` checks `example/typed-shop.ts` against it. `example/server.mjs` is the wine shop. `example/any-shop.mjs` is any other fact: `registerShop({ key, name, fact })` plus a catalog.

`npm test`, `npm run lint` and `npm run typecheck` in `packages/withheld-shop` are local. They do not use the network.

## Done on this branch

### Grant revocation and expiry

`grantBook({ store })` records a grant when the shop issues it: shop, agent, nonce, when it was proved, when it expires, and whether it was taken back. The proof itself stays in the HMAC token the agent carries.

- Expiry is the existing 30 days (`GRANT_TTL_MS`). `grantTtlMs` can make it shorter. A longer value is rejected, because the co-signer still refuses at 30 days.
- The grant response includes `expiresAt`.
- `POST /shops/<key>/grants/revoke` with `{ agentId, grant }` writes a revocation. The next checkout asks for a proof again. Pay refuses with "Owner took back the proof lent to this shop" and does not reach the sponsor key.
- A store that cannot be read refuses the grant. A grant that was issued before the book was turned on still works until it expires.
- The record survives a restart when the store does (files or Redis).

Whoever holds the grant token can revoke it. That can only make the token useless. The owner-only on-chain key `withheld.consent.<shop>` is still the consent check inside the nine.

### Replay protection

`replayGuard({ store })` stores an order nonce the first time the shop is about to settle it. A second signature of that order is refused with 409, including after a process restart.

If settle fails before a transaction was submitted, the nonce is released and the agent can retry that order. If a transaction was submitted, the nonce stays used.

Without the guard, the chain nonce still stops the same signed payment from settling twice. It does not stop a different signature of the same order. That limit remains for a shop that does not pass a guard.

### Spending windows

The on-chain limit is still `per payment / per day` (`withheld.limit`, for example `25/60`). The per-payment and per-day checks are the same function as before.

`spendingLedger({ store, shop })` plus `windows` adds shop-local caps:

| Window | Meaning |
| --- | --- |
| `hour`, `week`, `month` | A cap in atomic units (micro-CCD, or the token's units), aligned to UTC. |
| `day: true` | The owner's on-chain per-day cap, counted by this shop as soon as it accepts a payment. |
| `day: <bigint>` | A shop-local day cap, separate from the chain sum. |

Two payments that both read "nothing spent today" off the chain can both pass the chain check. A day window counted in the store does not: the second charge sees the first. Redis does this with `INCRBY`. A memory or file store locks inside one process.

A window that does not fit rewrites the limit check and uses the same kind of sentence ("Over Agent N's limit of 20 CCD an hour"). It does not add a tenth check.

The chain's per-day sum is still applied. It still counts every outgoing transfer, not only this shop. For a few minutes after a payment it may not yet include that payment; the shop-local day window covers that gap when it is turned on.

### Config separation and the mainnet checklist

`shopConfig({ network })` returns one network's endpoints. Testnet carries the testnet x402 chain id, the hosted testnet verifier, the testnet wallet proxy, and CIS-8004 `<12802,0>`. Mainnet carries CIS-8004 `<10082,0>`, `payments: false`, `chainId: null`, and no verifier or wallet proxy. It does not copy the testnet values.

`configSeparated` rejects a mix: a mainnet config with the testnet chain id or verifier, or a testnet config pointed at the mainnet contract.

`createShop({ network: 'mainnet' })` still only reads the registry. Checkout and pay answer 403 "Payments on mainnet are not built" and do not build a 402. `createShop({ config })` throws if the config fails the separation check or disagrees with `network`.

`mainnetReadiness()` is the checklist. `ready` is false. These items are blocking and not done:

| Id | State |
| --- | --- |
| `payments` | x402 settle and sponsor accounts on mainnet are not built. |
| `verifier` | The default verifier is the hosted testnet verifier. Mainnet does not select a production identity provider. |
| `sponsor-key` | The sponsor key is still a hex string in the process. A cloud KMS or an HSM is not wired. The 50 CCD floor already exists. |

Grant revocation, replay and spending windows are non-blocking. They show `ready: true` only when the caller says the shop passed those options (`features`).

`info().network` is still the testnet x402 chain id. That field is the payment network. Mainnet never gets as far as a payment.

## Left

- Mainnet payments: an x402 chain id, sponsor accounts, and settle. The checklist item stays false on purpose.
- Production identity providers, and a verifier the shop runs itself or Concordium's production verifier. The shop passes `verify`; the package does not pick a mainnet URL.
- The sponsor key in a KMS or HSM, one sponsor account per shop.
- Revocation bound to an owner signature. Today the holder of the grant token can revoke it. Consent on chain is the owner-only switch.
- The chain per-day check's race, for a shop that does not turn on a day window.
- A plain transfer from the agent's key. Refusing to co-sign does not stop one.
- The wallet-proxy owner lookup seeing only an account's first credential.
- Publishing to npm, Shopify or WooCommerce plugins, subscriptions, refunds, and tokens other than the allowlist.

## Tests

`packages/withheld-shop/test/production.test.mjs` covers the book, the guard, the windows (memory and a fake Redis), config separation and the mainnet refusal. No request leaves the process. The older shop, cosigner, judge and web suites are unchanged in what they assert.

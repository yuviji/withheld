# Co-signer policy check

> **Moved, Dec 6, 2026 (evening):** `checkPayment` and the policies now live in [`packages/withheld-shop`](../../packages/withheld-shop/), and the files here re-export them. Since then: consent is read on chain (`registryConsent`), a proof can be a kept grant (the owner proves once per agent), a spending-limit check runs when a `limits` reader is given, and the default owner lookup falls back to the wallet proxy when gRPC can't connect, so from our machine the owner check now passes (`LIVE=1` run, Dec 6, ~9:15 PM PT: 2 of 2). The notes below describe the skeleton as it was graded.

Before a shop's own sponsor key co-signs an agent's payment, `checkPayment` decides whether it should: it checks the owner's Concordium ID proof against the shop's rule, the agent's entry in the Agent Registry, the paying wallet and the owner's consent. It is a library with tests. **It signs nothing, sends nothing and writes nothing to chain.** There is no UI, no shop server and no sponsor account yet.

## The three demo shops (`policies.mjs`, all fictional)

| Shop | Rule (statement) | Slip line when it signs | Line when the fact can't be proven |
| --- | --- | --- | --- |
| `wine`, Demo wine shop | 21 or older (birth date before a cutoff) | 21 or older. Nothing else shared. | Can’t prove 21 or older. The shop didn’t sign. |
| `rail`, Demo rail pass | Lives in the EU/EEA (`countryOfResidence` in a demo list: the EU 27 plus IS, LI, NO) | Lives in the EU/EEA. Nothing else shared. | Can’t prove EU/EEA residence. The shop didn’t sign. |
| `broker`, Demo broker | Already a customer: the proving credential is in its client file | Already a customer. | Can’t prove Agent N’s owner is a customer. The broker didn’t sign. |

The broker's statement for each payment is `dob` in [1800-01-01, 9999-12-31), true of every birth date, so it reveals no attribute value after onboarding. The broker still sees the credential ID; that is how it matches its client file. A presentation needs one statement, and Concordium's hosted verifier accepted this one on Dec 6, 2026.

**The shop's day is the UTC day.** The 21+ cutoff is computed from the UTC date when the shop issues its challenge, whatever the server's own timezone. For a shop in CET, the new day starts an hour after local midnight.

## `checkPayment({ shop, agentId, payer, proof, nonce }, deps)`

The shop issues one challenge per payment with `issueChallenge(shop, agentId)` and keeps the record: a random nonce (the caller can't choose it), `sha256([shop id, agent id, nonce])` for the owner to prove against, the time and the statement asked. The payment carries back only the nonce. `checkPayment` returns `{ sign, slipLine, reason, checks: [{ id, ok, reason }], stubs }`. **`ok: null` means not checked. `sign` is true when every check is `ok: true`, and false otherwise.**

| Check | Passes when | Fails as | Not checked when |
| --- | --- | --- | --- |
| `challenge` | The nonce is one this shop issued for this agent, unused and under 10 minutes old, and its statement is this shop's rule for the day it was issued | "The proof wasn’t made for this payment." / "The proof came back too late. The shop didn’t sign." / the can't-prove line / "The shop couldn’t check what it asked for." (the shop's record is incomplete) | the challenge store can't be read or doesn't answer synchronously |
| `proof` | The presentation is valid at Concordium's hosted verifier | the shop's can't-prove line | the verifier is unreachable, answers other than 200/400, or its answer can't be read |
| `binding` | The challenge and statement the verifier echoes are this payment's (a proof made for another shop, agent or payment, or an 18+ proof at the 21+ shop, is refused) | "The proof wasn’t made for this payment." / the can't-prove line | no valid proof, or no open challenge |
| `customer` | The broker's rule: the proving credential is in `fixtures/broker-client-file.json` | "Not a customer of this broker." | no valid proof |
| `status` | The registry's `is_active` says Active | "Owner revoked this agent." / "The Agent Registry has no Agent N." (when the registry says it doesn't exist) | the registry can't be read or its answer is malformed: "The shop couldn’t read the registry." |
| `payer` | The payer is the agent's registered wallet | "Paid from a wallet that isn’t Agent N’s." | the registry can't be read |
| `owner` | The account holding the proving credential is the agent's registered owner (two equal, non-empty addresses) | "The proof isn’t from Agent N’s owner." | the registry has no owner address, or the lookup fails or returns nothing |
| `consent` | The owner still lends this fact to this shop | "Owner stopped lending ‘21 or older’ to this shop." / at the broker: "Owner stopped letting Agent N pay this broker." | consent isn't wired yet (the default), or the reader fails or answers anything but true or false |

Each refusal gets one plain reason. The owner's own decisions (a revoke, then withdrawn consent) take precedence, then the first check that failed, then the first that couldn't run. The registry, wallet and revoke wording matches the app's deposit slips (`app/web/slip.mjs`); the slip adds the time to the revoke line ("at HH:MM CET").

Where the checks come from: the verifier and binding checks follow the hosted-verifier tests in [`app/spike/RESULTS-gate0b.md`](../spike/RESULTS-gate0b.md); the owner lookup is the gRPC credential lookup in [`app/spike/RESULTS-gate0c-grpc.md`](../spike/RESULTS-gate0c-grpc.md).

## Not built yet

- **Consent.** The default reader reports `not checked: consent not wired yet`, so nothing signs. A demo can opt in to `consentStub`, which counts every fact as lent; the result then lists `stubs: ['consent']` and the check's reason says `stub: always lent; not read from chain yet`. The plan is one owner-only registry key per shop, built on the owner-only key that gate 0 tested as a pause switch ([`app/spike/RESULTS-gate0.md`](../spike/RESULTS-gate0.md)); per-shop keys aren't tested yet. Nothing is written to chain.
- **Challenges are kept in memory.** Each nonce is used once and expires after 10 minutes. A payment sent to the wrong shop or with the wrong agent ID is refused without using up the real payment's challenge. Challenges nobody answers are dropped once they expire, but the store remembers every nonce it has issued until the process stops, one short entry per challenge, so it never issues the same nonce twice. A restart forgets them all; that is safe only because nonces are 16 random bytes. A shop running on more than one server would need a shared store, and `checkPayment` needs that store to answer synchronously: it refuses a store that returns a promise.
- **The broker's client file** is a JSON fixture with one fictional client, `DB-0001`, keyed by Agent 1799's owner's public credential ID. The one-time onboarding reveal is not run here, and no revealed value is stored.
- **Owner proofs are made on a server from testnet seeds** (`live-owner.mjs`), not in a wallet. The owners are fictional test identities.
- **The owner lookup** is real gRPC to the public testnet node, but from our development machine it fails at the TLS handshake, so there `owner` is always `null` and nothing signs. The same lookup worked from a GitHub Actions runner on Dec 6, 2026. The unit tests inject it.

## Run

```
cd app/spike && npm ci                                # once; this package has no dependencies of its own
cd ../cosigner && node --test                         # 44 unit tests on recorded answers, no network; the 2 live tests skip
LIVE=1 node --test cosigner.live.test.mjs             # live: hosted verifier, Agent Registry, gRPC; reads only, about 5 s
node record-fixtures.mjs                              # re-record fixtures/recorded.json from testnet (about 10 s)
```

The unit fixtures (`fixtures/recorded.json`, recorded Sun Dec 6, 2026, 10:29 AM PT) are real hosted-verifier answers for seven proofs (no presentation is stored) and real registry reads for Agent 1799. The credential holders come from each test account's deployment, the same answer the gRPC lookup gave.

## Live result

Sun Dec 6, 2026, 1:21 PM PT (21:21 UTC), from our development machine, `LIVE=1 node --test cosigner.live.test.mjs`: **2 of 2 pass**, 4.7 s. Consent used the opt-in stub, so the run tests the other checks.

| Payment to the wine shop for Agent 1799 | challenge | proof | binding | status | payer | owner | consent | sign | reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Agent 1799's owner proves 21 or older | true | true | true | true (Active) | true | **null** (owner lookup unavailable) | true (stub) | **false** | The shop couldn’t look up Agent 1799’s owner. |
| owner2, a fictional test owner aged 18, proves 21 or older anyway | true | **false**: verifier 400 `"Invalid cryptographic proofs: The credential was not valid.."` | null | true | true | null | true (stub) | **false** | Can’t prove 21 or older. The shop didn’t sign. |

`checkPayment` took 245 ms for owner2; the owner's whole test took 3.5 s, including making the proof. From this machine the owner's payment is refused because the owner check couldn't run. It has not yet run end to end on a host where gRPC reaches the node; there the owner check should pass, and consent is still not wired.

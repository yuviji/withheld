# Co-signer policy check (skeleton)

The core of scope "A re-cut" (`research/scope-v3.md` §4): before a shop's own sponsor key co-signs an agent's payment, `checkPayment` checks the owner's Concordium ID proof against that shop's rule, the Agent Registry, the paying wallet and the owner's consent. A library and tests only. **It signs nothing, sends nothing and writes nothing to chain.** No UI, no shop servers, no sponsor accounts.

## The three demo shops (`policies.mjs`, all fictional)

| Shop | Rule (statement) | Slip line when it signs | Line when the fact can't be proven |
| --- | --- | --- | --- |
| `wine`, Demo wine shop | 21 or older (`addMinimumAge(21)`) | 21 or older. Name withheld. | Can’t prove 21 or older. The shop didn’t sign. |
| `rail`, Demo rail pass | Lives in the EU/EEA (membership of `countryOfResidence` in the EU 27 + IS, LI, NO) | Lives in the EU/EEA. Country withheld. | Can’t prove EU/EEA residence. The shop didn’t sign. |
| `broker`, Demo broker | Already a customer: the proving credential is in its client file | Already a customer. | Can’t prove this is our customer. The broker didn’t sign. |

The broker's per-payment statement is `dob` in [1800-01-01, 9999-12-31), true of everyone, so it reveals nothing new after onboarding. A presentation needs one statement. The hosted verifier accepted it on Dec 6, 2026.

## `checkPayment({ shop, agentId, payer, proof, challenge }, deps)`

`challenge` is the shop's own record from `issueChallenge(shop, agentId)` (nonce, `sha256([shop id, agent id, nonce])` and the statement asked), never taken from the agent. It returns `{ sign, slipLine, reason, checks: [{ id, ok, reason }] }`. **`ok: null` means not checked, and `sign` is true only when every check is `ok: true`.**

| # | Check | Fails as | Not checked when |
| --- | --- | --- | --- |
| `proof` | Valid at Concordium's hosted verifier (gate 0b's `hostedVerify`) | the shop's can't-prove line | the verifier is unreachable or answers other than 200/400 |
| `binding` | The verifier's echoed challenge and statement are this shop's, for this agent and payment (gate 0b `merchantDecision`; a replay to another shop or an 18+ proof at the 21+ shop is refused) | "The proof wasn’t made for this payment." / the can't-prove line | no valid proof |
| `customer` | Broker only: the credential is in `fixtures/broker-client-file.json` | "Not a customer of this broker." | no valid proof |
| `status` | `is_active` is Active | "Owner revoked this agent." / "The Agent Registry has no Agent N." | registry unreadable: "The shop couldn’t read the registry." |
| `payer` | The payer is the agent's registered wallet | "Paid from a wallet that isn’t Agent N’s." | registry unreadable |
| `owner` | The proving credential is held by the agent's registry `owner_account` (gate 0c: one gRPC `getAccountInfo(credId)`) | "The proof isn’t from Agent N’s owner." | lookup fails: `not checked: owner lookup unavailable` |
| `consent` | The owner still lends this fact to this shop | "Owner stopped lending ‘21 or older’ to this shop." | the reader fails or answers anything but true/false |

One human reason per refusal: a revoke or withdrawn consent first, then the first failed check, then the first one that couldn't run. The registry, wallet and revoke wording comes from `app/web/slip.mjs` (the revoke line without its time; the slip adds "at HH:MM CET").

## Stubbed (say so wherever this is shown)

- **Consent:** the default reader (`consentStub`) always answers "lent", and the check's reason says `stub: always lent; not read from chain yet`. TODO: one owner-only registry key per shop (gate 0's mechanism, `app/spike/RESULTS-gate0.md`). Nothing is written to chain.
- **The broker's client file** is a JSON fixture: one fictional client, `DB-0001`, keyed by #1799's owner's public credential ID. The one-time onboarding reveal is not run here and no revealed value is stored.
- **Owner proofs are made server-side from testnet seeds** (`live-owner.mjs`, as in gates 0b and 0c), not in a wallet.
- **The owner lookup** is real gRPC but fails from the dev box at the TLS handshake, so here `owner` is always `null` and `sign` is false. It worked from a GitHub runner in gate 0c. Inject `holderOf` to test.

## Run

```
cd app/spike && npm ci                                # once; this package has no dependencies of its own
cd ../cosigner && node --test                         # 19 unit tests on fixtures, no network; the 2 live tests skip
LIVE=1 node --test cosigner.live.test.mjs             # live: hosted verifier, Agent Registry, gRPC; reads only, about 5 s
node record-fixtures.mjs                              # re-record fixtures/recorded.json from testnet (about 10 s)
```

Unit fixtures (`fixtures/recorded.json`, recorded Sun Dec 6, 2026, 10:29 AM PT) are real hosted-verifier answers for seven proofs (no presentation is stored) and real registry reads for #1799. The credential holders come from each test account's deployment, the same answer gRPC gave in gate 0c.

## Live result

Sun Dec 6, 2026, 10:31 AM PT (18:31 UTC), from the dev box, `LIVE=1 node --test cosigner.live.test.mjs`: **2 of 2 pass**, 4.9 s.

| Payment to the wine shop for Agent 1799 | proof | binding | status | payer | owner | consent | sign | reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| #1799's owner proves 21 or older | true | true | true (Active) | true | **null** (owner lookup unavailable) | true (stub) | **false** | The shop couldn’t look up Agent 1799’s owner. |
| owner2 (18, not 21) proves 21 or older anyway | **false**: verifier 400 `"Invalid cryptographic proofs: The credential was not valid.."` | null | true | true | null | true (stub) | **false** | Can’t prove 21 or older. The shop didn’t sign. |

`checkPayment` took 1,175 ms and 265 ms (the first includes connection setup). The owner's payment would sign on a host where gRPC reaches the node; from this box it fails closed, as it should.

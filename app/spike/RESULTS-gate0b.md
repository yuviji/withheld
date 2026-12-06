# Gate 0b: Concordium ID policies for several merchants

**Status (Sun Dec 6, 2026, about 12:05 AM PT): 26 of 26 checks pass on Concordium testnet.** The owner can prove "21+", "resident in the EU/EEA" and "not on a demo sanctions list", and can reveal one attribute to a broker. Every presentation went to Concordium's hosted verifier (`POST https://web3id-verifier.testnet.concordium.com/v0/verify`). Nothing is mocked, no transaction was sent and no CCD was spent.

```
node 32-gate0b-policies.mjs   # about 50 s; RUNS=5 by default; proofs and summary.json go to a new /tmp/gate0b-* directory
```

The identities are fictional Test IDP people (see [RESULTS.md](RESULTS.md)). This file names attributes, never their values. The only values given are the age thresholds and the country codes in our own statements.

## What the identities hold

All three identities we have (owner, agent, sponsor) carry the same five attributes:

`countryOfResidence`, `dob`, `firstName`, `lastName`, `nationality`

There is no `idDocNo`, `nationalIdNo`, `idDocType`, `taxIdNo` or `sex`. `01b-issue-identity.mjs` sent only these fields to the Test IDP. We did not create a new identity to see whether the Test IDP form accepts more fields.

Across the three identities only `lastName` differs. Age, residency and nationality are the same.

## Policies, owner identity (5 runs each)

| | Policy (merchant) | Statement | Result | Values in the presentation |
| --- | --- | --- | --- | --- |
| a | 21+ (wine shop) | `addMinimumAge(21)` | **PASS**, 5/5 accepted | none |
| b | Resident in the EU/EEA (data API) | membership, `countryOfResidence` in the 27 EU states + IS, LI, NO | **PASS**, 5/5 | only the policy's own country list |
| c | Not on a demo sanctions list (exchange) | non-membership, `countryOfResidence` and `nationality` not in KP, IR, SY, CU, RU, BY | **PASS**, 5/5 | none |
| d | Existing customer (broker) | `revealAttribute('lastName')` | **PASS**, 5/5 | `lastName` only |
| a+b+c | All three in one presentation | 21+, EU/EEA residence, `nationality` not on the list | **PASS**, 5/5 | only the policy's own country list |

**The sanctions list in (c) is a demo list. It is not a legal sanctions screen.**

"Accepted" means the hosted verifier answered 200, and our merchant check matched both the returned challenge and the returned statement against what that merchant asked for. `countryOfResidence` was used for (b), so it did not need a fallback to nationality.

### d. Broker reveal

| Check | Result |
| --- | --- |
| The presentation carries exactly one revealed value, the owner's `lastName` | PASS |
| No other attribute value appears anywhere in the presentation | PASS |
| The hosted verifier's answer echoes the statement but **not the revealed value** (keys: `block`, `blockTime`, `challenge`, `credentialStatements`) | PASS |
| Revealed value edited after proving, then sent to the verifier | 400 `Invalid cryptographic proofs` |

The broker reads the value from the presentation it sent for verification. Editing that value breaks the proof, so the value is bound to the credential.

### e. Challenge binding

Challenge = `sha256(JSON.stringify([merchantId, agentTokenId, paymentNonce]))`, with agent token id 1799. The id is only hashed: nothing was read from or written to the registry.

| Check | Verifier | Merchant |
| --- | --- | --- |
| Wine shop's presentation, sent as is | 200, echoes the wine shop's challenge | accepted |
| Same presentation replayed to the broker | **200** | refused: challenge is not ours |
| Same presentation for another agent token id | 200 | refused: challenge is not ours |
| Challenge rewritten to the broker's | 400 `Invalid cryptographic proofs` | refused |

### f. False and weaker claims

| Claim | Prover | Verifier | Merchant |
| --- | --- | --- | --- |
| Age 60 or older | **made a proof** | 400 | refused |
| Resident in US | refused (`RuntimeError: unreachable`) | — | refused |
| Nationality not in [DE] (false) | refused (`RuntimeError: unreachable`) | — | refused |
| `dob` in the empty range [x, x) | made a proof | 400 | refused |
| An 18+ proof sent to the 21+ wine shop | made a proof | **200** | refused: not the statement we asked for |

A refused proof does not break the WASM module. Later proofs in the same process still work.

## Other identities and credentials we hold

| Holder | a | b | c | d | Broker client file |
| --- | --- | --- | --- | --- | --- |
| Owner identity, account credential 0 (above) | PASS | PASS | PASS | PASS | match |
| Owner identity, credential 7 (`gate0-owner`) | PASS | PASS | PASS | PASS | match |
| Agent identity | PASS | PASS | PASS | PASS | **no match** |
| Sponsor identity | PASS | PASS | PASS | PASS | **no match** |

The demo client file holds one fictional customer, the owner's last name, read from the secrets at run time. It is not stored in the repo. All four holders produced four different credential DIDs.

## Statement types per attribute

For each attribute we built a true statement of each type. One column shows whether the older `IdStatementBuilder` (the wallet's `getIdProof` format) accepts it. The other shows whether the presentation builder used above (`Web3StatementBuilder` / `AccountStatementBuild`) proves it and the hosted verifier accepts it.

| Attribute | range | membership | non-membership | reveal |
| --- | --- | --- | --- | --- |
| `countryOfResidence` | old: no; presentation: accepted | old: yes; accepted | old: yes; accepted | old: yes; accepted |
| `dob` | old: yes; accepted | old: no; accepted | old: no; accepted | old: yes; accepted |
| `firstName` | old: no; accepted | old: no; accepted | old: no; accepted | old: yes; accepted |
| `lastName` | old: no; accepted | old: no; accepted | old: no; accepted | old: yes; accepted |
| `nationality` | old: no; accepted | old: yes; accepted | old: yes; accepted | old: yes; accepted |

## Timings (this box, 5 runs, ms, min / median / max)

| Policy | Prove | Hosted verify | Presentation size |
| --- | --- | --- | --- |
| a 21+ | 698 / 707 / 790 | 249 / 268 / 1131 | 2,782 B |
| b EU/EEA residence | 366 / 385 / 409 | 235 / 238 / 247 | 2,529 B |
| c demo sanctions list | 305 / 317 / 346 | 237 / 244 / 251 | 3,455 B |
| d reveal | 232 / 239 / 257 | 233 / 234 / 242 | 839 B |
| a+b+c in one | 852 / 875 / 932 | 265 / 293 / 425 | 6,135 B |

The single slow verify (about 1.1 s) is the first call of the run, which includes connection setup. Earlier runs matched within about 15%. A range statement (age) costs about 0.4 s more to prove than a set statement.

## Surprises and what they mean for the build

1. **No document or national ID number in the Test IDP identity.** The broker's "existing customer" match can only use a name (`lastName`) here. That is a weak match key, and revealing a name has a privacy cost. With a real identity provider the broker would reveal `idDocNo` or `nationalIdNo`; we have not tested either.
2. **A 200 from the hosted verifier only means "valid".** It also answered 200 to a replayed presentation carrying another merchant's challenge, and to an 18+ proof sent to a 21+ shop. Each merchant must compare the returned `challenge` and `credentialStatements[0].statement` with its own request. The prover sorts each statement's country set, so compare sets as sets.
3. **The verifier's answer has no revealed values.** The broker must take the value from the presentation it verified.
4. **The prover sometimes makes proofs of false claims.** It does so for range claims (age 60+, an empty range) and the verifier rejects them. For false set claims the prover refuses outright. Never treat "the agent produced a proof" as a pass.
5. **Only one statement per attribute.** "Resident in the EU/EEA" and "not resident in a sanctioned country" cannot both sit on `countryOfResidence` in one presentation. The combined policy puts the sanctions list on `nationality`.
6. **Ranges are half-open, [lower, upper).** `addMinimumAge` already handles this. The new builder also allows ranges and sets on names and `dob`, and the verifier accepts them. What a range means for a text attribute is not documented, so don't use one.
7. **None of our identities fails an age or country policy.** They differ only in `lastName`. The demo can show one owner passing and another failing only at the broker's client-file match. To fail on age or residence we would need a new Test IDP identity (for example, born 2007 or resident in the US), and that was out of scope here. Gate 0c has since added one: see [RESULTS-gate0c-owner2.md](RESULTS-gate0c-owner2.md).
8. **Different account credentials of one identity give different DIDs.** One credential used at two merchants can still be linked, as noted in [RESULTS-x402.md](RESULTS-x402.md). A separate account per merchant would avoid that, at the cost of one credential deployment each.

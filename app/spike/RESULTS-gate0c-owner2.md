# Gate 0c: an owner who really cannot prove "21 or older"

**Status (Sun Dec 6, 2026, 1:13 AM PT): 12 of 12 checks pass on Concordium testnet, 5 runs each.** A second fictional Test IDP owner, 18 but not 21 during the event, cannot get a "21 or older" proof past Concordium's hosted verifier. The same identity proves 18+ and EU/EEA residence, and the original owner still proves 21+. Nothing is mocked. Creating the account cost 0 CCD; the proofs send no transaction.

This file names attributes, never their values. The only values given are our own thresholds and the EEA list.

## The new identity

| | |
| --- | --- |
| Role | `owner2` (`01b-issue-identity.mjs`) |
| Who | A fictional person on Concordium's Test Identity Provider (provider 0): 18 but not 21 from Dec 6 to Dec 9, 2026, resident in an EU state. |
| Attributes | `countryOfResidence`, `dob`, `firstName`, `lastName`, `nationality` |
| Account | [`3wL5zaFzHW3yMaWe33qqggktnJuaKuPYWPnfhynzUNU1tnY9Na`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=3wL5zaFzHW3yMaWe33qqggktnJuaKuPYWPnfhynzUNU1tnY9Na), credential `b5d488a7…867d17` |
| Deployment | [`92941b75da54f2ad0566fce8159d96f5db0e49a934df66b3539e501f3fa57600`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=92941b75da54f2ad0566fce8159d96f5db0e49a934df66b3539e501f3fa57600), finalized `success`, cost 0, 2026-12-06 09:00:53 UTC |
| No account was funded | The faucet was not called; proofs need no CCD. |

The Test IDP form asked only for fictional attributes. Its one checkbox is the form's own "fail" (simulate a failed issuance), left unticked. No terms, no login, no documents. Seed, identity request and identity object are in the secrets directory only (`owner2.json`, `owner2.idreq.json`, `owner2.identity.json`).

```
node 01-identity-request.mjs owner2    # 1:00 AM PT
node 01b-issue-identity.mjs owner2     # 1:00:34 AM PT: identity request accepted
node 02-fetch-identity.mjs owner2      # status done on the first poll
node 03-deploy-account.mjs owner2      # finalized 1:00:53 AM PT
RUNS=5 node 33-gate0c-owner2.mjs       # 1:11:55 to 1:13:01 AM PT, 12/12 PASS
```

`01b` change: a role's attributes already overrode `COMMON` (`Object.assign(fields, COMMON, ATTRIBUTES[role])`); `owner2` adds `dob` to its own entry. The other three roles are unchanged.

## Results (5 runs each, 1:11:55 to 1:13:01 AM PT)

Every attempt uses a fresh wine-shop challenge, `sha256([merchant, agent 1799, nonce])`, as in gate 0b.

| | Attempt | What happened (verbatim) |
| --- | --- | --- |
| a1 | The SDK's own check, `canProveCredentialStatement`, for `addMinimumAge(21)` | owner2 `false`; owner `true`. This is the check a wallet runs before offering to prove. |
| a2 | owner2 proves `addMinimumAge(21)` anyway (`getVerifiablePresentation` has no local check) | The prover **made a presentation**, 5/5. Hosted verifier: **400 `"Invalid cryptographic proofs: The credential was not valid.."`**, 5/5. Shop: refused. |
| a3 | owner2's valid `addMinimumAge(18)` proof on the wine shop's challenge, offered to the 21+ wine shop | Verifier 200 (valid), 5/5. Shop: **refused: not the statement we asked for**. |
| a4 | owner2's 18+ proof with its range edited to the 21+ bounds after proving | Verifier **400 `"Invalid cryptographic proofs: The credential was not valid.."`**, 5/5. Shop: refused. |
| b | owner2, `addMinimumAge(18)` | **Accepted** 5/5; no attribute value in the presentation; the verifier names owner2's own account credential. |
| c | owner2, `countryOfResidence` in the EU 27 + IS, LI, NO | **Accepted** 5/5; no attribute value outside the policy's own list. |
| d | Original owner, `addMinimumAge(21)` at the wine shop | **Accepted** 5/5; no attribute value; credential `a3227b83…afa478`. |

Earlier passes at 1:02:58 (3 runs) and 1:03:30 AM PT (5 runs) gave the same 12/12 and the same verbatim text. In those, a3 and a4 bound the 18+ proof to an 18+ shop's challenge rather than the wine shop's; the final run fixes that.

## What this means for the build

1. **The "no" is a real proof failure.** There are two honest ways it happens, and both end with no shop signature: the wallet's own check says no proof can be made (a1), or a forced proof is rejected by Concordium's verifier (a2, a4).
2. **The verifier's refusal text is generic.** It says "Invalid cryptographic proofs: The credential was not valid..", not "under 21". The shop learns only that no valid proof of 21+ arrived, never the age.
3. **A valid proof of a weaker rule passes the verifier.** a3 is the case gate 0b warned about: the shop must compare the statement it gets back with the one it asked for. Our `merchantDecision` does.
4. **Like gate 0b, every proof is made server-side from a seed**, not in a wallet.

## Slip line

Simon's line holds: **"Can't prove 21 or older. The shop didn't sign."** It matches both failure modes (no proof can be made, or the one made does not verify) and claims nothing the shop does not know.

Do not use "Under 21", "Too young" or "Age check failed: 18": the shop never learns the age. It only learns that a valid 21+ proof did not arrive. Don't mention 18+ on the slip either, even though owner2 can prove it: the wine shop never asked for it.

## Re-run

```
cd app/spike && npm ci
RUNS=5 node 33-gate0c-owner2.mjs   # about 30 s; presentations and summary.json go to a new /tmp/gate0c-* directory
RUNS=3 node 32-gate0b-policies.mjs # gate 0b still 26/26 after its merchant helpers moved into zk.mjs (1:01 AM PT)
```

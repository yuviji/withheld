# Verdict: Same Hands / co-signer skeleton (r2)

- Date (America/Los_Angeles): Sun Dec 6, 2026, about 2:10 PM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/reel-v5` at `ea2ec63` (r2 fixes `8e68b2d`, `96bce65`, `ea2ec63` on top of r1 `05596c3`); `app/cosigner/`, `app/spike/zk.mjs`, `app/spike/owner-lookup.mjs`
- Bar loaded: `critique/CRITIC.md` and `critique/anti-slop.md` (both read in full before grading), my r1 verdict `critique/verdicts/2026-12-06-cosigner-skeleton-r1.md`, `research/scope-v3.md` §4 (slip lines), `app/web/slip.mjs` (wording family), `app/spike/RESULTS-gate0.md` and `RESULTS-gate0c-grpc.md` (to check README claims).
- Checklist: anti-slop §6 is a visual checklist, and this artifact has no visual surface (a library with tests), so it is not scored. Copy is graded against scope-v3 §4 and the slip family.
- Band: **REVISE** (one short pass: N1 and N2 below are required, everything else is optional)
- Contest verdict: not graded on its own (it's a library). It's the depth judges reward: proof, binding, registry status, wallet and owner link in one fail-closed check.

**VERDICT: REVISE.** All ten r1 findings landed: nine in full, and the nit list in part (one guard is still missing). Every r1 probe now refuses without throwing. The tests are honest: 36 unit tests, including a real concurrency test and a midnight pair. Two new holes in the challenge store stop a PASS. (N1) A nonce that was already used can be issued again, and the old proof then signs a second time, so the README's "each nonce is used once" fails through the exported API. (N2) `sameStatement(undefined, undefined)` is `true`, so the challenge check passes a record that has no statement. Both fixes are a few lines each. Once they land with a test each, I expect to PASS this without a full re-review.

## Evidence (how I observed it)

**Tests (run in the foreground in this worktree on Dec 6, about 1:55 to 2:05 PM PT):**

| Suite | Result |
| --- | --- |
| `app/cosigner` `node --test` | 38 tests: 36 pass, 2 skipped (live), 0 fail, 0.25 s |
| `app/cosigner` under `TZ=America/Los_Angeles`, `Pacific/Kiritimati`, `Pacific/Pago_Pago` | 36 / 36 pass in each (UTC−8, UTC+14, UTC−11) |
| `app/cosigner` `LIVE=1 node --test cosigner.live.test.mjs` (read-only, run once) | 2 / 2 pass, 3.4 s. Owner: challenge, proof, binding, status (Active), payer true; owner `null` ("not checked: owner lookup unavailable"); consent true (opt-in stub); sign false; reason "The shop couldn’t look up Agent 1799’s owner."; 590 ms. Owner2: proof false, verifier 400 `"Invalid cryptographic proofs: The credential was not valid.."`; sign false; 153 ms. Matches the README's live table. |
| `app/web` `node --test` | 39 / 39 pass |
| `app/agent-card` `node --test` | 7 / 7 pass |
| `app/spike` `node --test 20-broker.test.mjs`, run twice in a row | Run 1: 16 / 16, 34.8 s. Run 2: 16 / 16, 36.2 s. Logs: `/tmp/cosign-probe/broker-run{1,2}.log` |

**The 20-broker flake doesn't come from this branch.** The branch changes only two files under `app/spike`: `zk.mjs` and `owner-lookup.mjs` (`git diff origin/main...HEAD --stat -- app/spike`). `20-broker.test.mjs` and everything it imports (`deposit-harness.mjs`, `20-broker.mjs`, `deposit-checks.mjs`, `deposit-memo.mjs`, `x402-https.mjs`, `lib.mjs`, `mcp.mjs`, `registry.mjs`) import neither file. The suite makes live testnet x402 payments and registry reads, so a one-off 15/16 is a live-network flake from before. I didn't see it in two runs. I couldn't see which test failed in the builder's run, so I can't name the step.

**Probes** (`/tmp/cosign-probe/probe2.mjs`, rewritten for the nonce and store API; it injects deps over `fixtures/recorded.json` and a test-clock `challengeStore`):

| Probe | r1 result | r2 result |
| --- | --- | --- |
| A. `agent_of` without `owner_account`, holder `undefined` | sign **true** | sign false, owner `null` |
| B. default consent | sign **true** | sign false, consent `null`, "The shop couldn’t read the owner’s consent." |
| C. the same nonce, two payments | true, true | true, then false: "The proof wasn’t made for this payment." |
| D. a store record carrying 18+ at the 21+ shop | sign **true** | challenge false, sign false, "Can’t prove 21 or older." |
| E. verifier 200 with a non-JSON body | throws | proof `null`, "The shop couldn’t check the proof." |
| F. `verify` resolves `undefined` | throws | proof `null` |
| G. `agent_of` is `null` | throws | payer and owner `null`, "The shop couldn’t read the registry." |
| H. `is_active` is `{}` | "The Agent Registry has no Agent 1799." (false) | status `null`, "The shop couldn’t read the registry." |
| K. payer `undefined` | refused | refused |
| **L. a used nonce issued again with the same value** | n/a | first payment signs; `issue()` accepts the nonce again; **the same proof signs again** (N1) |
| M. the wine nonce sent to rail, then the real wine payment | n/a | both refused: the wrong-shop payment burned the real challenge (N3) |
| N. the same nonce with the wrong agent id, then the right one | n/a | both refused, the same burn (N3) |
| O. an async `consume` (returns a Promise) | n/a | refused, but as "The proof wasn’t made for this payment." (N5) |
| P. an expired nonce sent to another shop | n/a | "The proof came back too late." rather than "not for this payment" (nit, N6) |
| **Q. the store returns `{ status: 'open', record: { shop, agentId } }` with no `issuedAt` or `statement`** | n/a | **challenge `ok: true`** ("issued … used once"); binding false catches it, so sign is false (N2) |
| Q2. records `undefined`, `{}`, or a bad `issuedAt` | n/a | challenge false, no throw |
| R. nonce `undefined`, `null`, `{}`, `42`, `''` | n/a | all refused, no throw |
| S. 1,000 challenges issued and never answered | n/a | the store keeps all of them; nothing prunes them (N4) |
| U. clock 1 h behind `issuedAt` | n/a | signs (negative age); harmless |

**Challenge store review.** Single use: `consume` deletes the record, and `checkPayment` calls it synchronously before its first `await`, so two concurrent payments can't both pass in one process. The test "two payments with the same challenge at the same moment: only one signs" proves that. Expiry is `now − issuedAt > 10 min`, it is checked when the nonce is consumed, and an expired nonce is used up too (tested). A nonce from another shop or agent is refused, not thrown (tested). The statement check against the shop's rule for `issuedAt` works, but it only adds a second layer, because the record is now the shop's own and no longer travels through the agent. That was r1 finding 3's real fix. The holes are N1 to N5.

**UTC day boundary.** `ageCutoff(21, at)` takes the next UTC day and subtracts the years from its string. The SDK's `getPastDate` does the same in local time (`idProofs.js:10-17`: add a day, then subtract years from the string), so the rule matches the SDK exactly, including the leap-day string `20070229` on 2028-02-28. That string is equivalent to `20070301` for every real birth date, and the SDK's `addRange` accepts it. My probe: `2026-12-06T23:30+01:00` → `20051207` (still Dec 6 in UTC) and `2026-12-06T23:30-08:00` → `20051208` (already Dec 7 in UTC). The tests cover 00:00:00.000Z, 23:59:59.999Z, the next midnight and the turn of the year in three timezones, plus the across-midnight pair (issued at 23:59 and checked at 00:01 signs; issued at 00:00:30 the old proof fails binding). Correct and tested. The builder picked UTC instead of the Zurich time I suggested. That's defensible and documented: for CET it is stricter by an hour. For a shop west of UTC it would be more lenient, which doesn't apply to these fictional shops.

**Secrets and identity.** I read `git diff origin/main...HEAD` (1,364 lines, `/tmp/cosign-probe/diff-r2.txt`) and cross-checked every string value in `/workspace/trusted-agents-spike-secrets/*` against it, printing key paths only (`xref.mjs`, `hx2.mjs`, `ln2.mjs`, `cc2.mjs`). The hits are the same set as r1. Public on-chain identifiers: `owner.json` and `owner2.json` `credId` and `address`, `hero-wallet-5.json.address`. `identityRole` labels: each one is a plain role word (I checked with a regex, without printing the values). Country codes: only inside the EEA `set` arrays. The fictional `lastName` values "Agent" and "Owner": ordinary words. Of 14 long hex strings, the only ones equal to a secret are the two public credIds. No seed, `idObject`, `.idreq`, key or revealed attribute value. A grep for mnemonic, seed, private, secret, password, api key, PEM and token prefixes finds only code that reads secrets from outside the repo. **Clean.** All seven branch commits are authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>`, with no Co-authored-by, Generated-with or AI trailer.

**README claims checked against sources.** "worked from a GitHub Actions runner on Dec 6, 2026": true (`RESULTS-gate0c-grpc.md:3`, run 47631603321). "36 unit tests … the 2 live tests skip": true. "recorded Sun Dec 6, 2026, 10:29 AM PT": true (`recordedAt` 18:29:55Z). "seven proofs": true. The live table matches my own live run. "sha256([shop id, agent id, nonce])": matches `challengeFor`. The one overclaim is N7.

## Status of each r1 finding

| r1 | Finding | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Owner check passes when both sides are missing | **Landed** | `cosigner.mjs:180-188`: `isText` on both sides. Test "owner check: a missing or empty owner or holder is never a match" (6 cases). Probe A refuses. |
| 2 | The default consent reader passes unread | **Landed** | `consentNotWired` → `ok: null`; `consentStub` is opt-in and sets `stubs: ['consent']`. Two tests. Probe B refuses. The live test opts in and asserts `stubs`. |
| 3 | Challenge record trusted unchecked; no single use or expiry | **Landed** | `challengeStore` keeps records on the shop's side; the payment carries only the nonce; it is consumed synchronously; 10-minute TTL; statement checked against the rule for `issuedAt`. Tests for replay, double use, concurrency, expiry, a never-issued nonce and an 18+ record. New holes N1 and N2 are in the new store, not regressions. |
| 4 | Malformed answers throw | **Landed** | `settle`, `settleNow`, `parseRecord`, `isRecord`. Tests cover nothing, status as text, non-JSON 200, JSON `null`, `agent_of` null, string or array, and a store that throws or is malformed. Probes E, F, G and Q2 don't throw. |
| 5 | Malformed `is_active` prints a false sentence | **Landed** | `cosigner.mjs:155-157`: only `exists === false` means missing. Test with 6 malformed shapes. Probe H. |
| 6 | Day boundary untested; threshold depends on the server's timezone | **Landed** (UTC instead of Zurich, documented) | `ageCutoff` uses UTC methods only; boundary tests in 3 timezones; across-midnight pair. Full suite passes under 3 more `TZ` values. |
| 7 | Mixed voice on the broker's can't-prove line | **Landed** | "Can’t prove Agent 1799’s owner is a customer. The broker didn’t sign." Tested. |
| 8 | Broker consent line unclear | **Landed** | Per-shop `stoppedLine`; broker: "Owner stopped letting Agent 1799 pay this broker." Tested. |
| 9a | "would sign on a host where gRPC reaches the node" | **Landed** | README:64 "has not yet run end to end … there the owner check should pass, and consent is still not wired." |
| 9b | Developer and diary voice | **Landed** | The "(skeleton)", "scope A re-cut" and "dev box" wording is gone from the README; it opens with one plain sentence; the gates are linked to their RESULTS files. (`cosigner.mjs:2` still says "Skeleton" in a code comment; fine.) |
| 9c | Mark owner2 as fictional | **Landed** | README:62 and the live test name. |
| 9d | Nonce and timezone lines | **Landed** | README:15 (UTC day), README:39 (in-memory challenges). |
| 9e | Credential ID is still seen | **Landed** | README:13. |
| 10 | Nits: revoke matched by string; private `_transport` close; tautological live assert | **Partly** | `revoked` and `withdrawn` flags: done. Tautology replaced by per-environment asserts: done. The `owner-lookup.mjs:22` guard: **not added**, only a comment (N9). |

## New findings (most severe first)

1. **N1. Important, latent fail-open: a used nonce can be issued again, and the old proof then signs again.** `cosigner.mjs:30-31`: `issue()` refuses only a nonce that is *currently* open, and `consume()` forgets the nonce. Probe L: pay (sign true), `issue('wine', 1799, sameNonce)` succeeds, and the same captured proof signs again. The default nonce is 16 random bytes, so today this needs a caller-chosen nonce, but the exported `issueChallenge(shop, agentId, nonce)` invites one. A shop server that derives the nonce from a payment or request id the agent supplies would accept replays. That breaks the README's "Each nonce is used once". **Fix:** keep every nonce ever issued (a `Set`, or a `Map` with expiry kept at least for the TTL) and make `issue()` throw on any of them. Drop the `nonce` parameter from the exported `issueChallenge`: `record-fixtures.mjs` and the live test don't pass one, and the unit tests use `challengeStore` directly. Add a test: issue, pay, issue the same nonce again → throws, or the replay is refused.

2. **N2. Medium: the challenge check passes a record that has no statement.** `zk.mjs:54` `sameStatement(a, b)` is `canonical(a) === canonical(b)`, and `JSON.stringify(undefined) === undefined`, so `sameStatement(undefined, undefined)` is `true`. `cosigner.mjs:103` compares against `settleNow(() => statementFor(...))`, which is `undefined` when `issuedAt` is missing. Probe Q: a store record `{ shop: 'wine', agentId: '1799' }` gets `challenge: true` with the reason "issued by demo-wine-shop for Agent 1799, used once". Binding catches it today (it compares with `undefined` and refuses), so nothing signs. But one check vouches for something it never verified, and `sameStatement` is exported and also used by `merchantDecision`. **Fix:** `sameStatement` returns `false` unless both arguments are non-empty arrays. In `checkPayment`, a record without a text `nonce`, a parseable `issuedAt` and a `statement` gets challenge `ok: false` (reason "the shop’s record is incomplete"). Add probe Q as a test.

3. **N3. Low: a mismatched payment burns the right challenge.** `consume()` deletes before `checkPayment` compares shop and agent (probes M, N). Anyone who sees the nonce (it travels through the agent and, in x402, in headers) can send it to another shop or with another agent id and cancel the real payment's challenge. Fail-closed, so only a nuisance. **Fix:** let `consume(nonce, { shop, agentId })` look the record up, delete it only when shop and agent match, and otherwise return `{ status: 'mismatch' }`. It is still synchronous, so the race stays closed.

4. **N4. Low: the store never prunes challenges nobody answered** (probe S). Every `issue()` stays in memory until it is consumed. Once the shop server issues a challenge on every 402 response, anyone can grow it without limit. **Fix:** sweep expired entries in `issue()`, which is cheap at this size, or cap the store. Add a clause to the README's in-memory bullet.

5. **N5. Low: an async store fails with the wrong reason and breaks the race guarantee** (probe O). A future shared store that returns a Promise gets "The proof wasn’t made for this payment.", and the comment "Consumed before any await" stops holding. **Fix:** document `consume` as synchronous in the deps comment. Treat a thenable as challenge `ok: null` ("not checked: challenge store must answer synchronously") until an atomic async store is designed.

6. **N6. Copy nits on the new lines.**
   - "The proof came back too late. The shop didn’t sign." **Pass.** It's plain, in the two-sentence family, and uses `shop.noun`, so the broker reads "The broker didn’t sign." The one quirk: an expired nonce that belonged to another shop also gets this line (probe P). N3's fix (check shop and agent first) solves that.
   - "The shop couldn’t check its own request." **Weak.** "Request" reads as a web request or a payment request; a non-developer won't know it means the shop's proof request. Suggest "The shop couldn’t check what it asked for." (designer to confirm). It only shows when the store fails, so it's low priority.
   - "Can’t prove Agent N’s owner is a customer. The broker didn’t sign." **Pass.** The voice is fixed, it's specific, and it states no attribute.
   - "Owner stopped letting Agent N pay this broker." **Pass.** It's plain and true to the effect (consent per shop, unlike revoke). When the owner page is built, its broker button must read "Stop letting Agent 1799 pay this broker." to match.
   - Not new, but it affects the family: "Not a customer of this broker." is the only refusal with no subject and no "The broker didn’t sign." It matches scope-v3 §4 word for word, so it stays unless the designer changes the spec. Scope-v3 §4 appends "at HH:MM CET" to the stopped-lending slip line too; README:32 mentions the time only for the revoke line. Add "and to the stopped-lending line".

7. **N7. README honesty: consent "as tested in RESULTS-gate0.md" overclaims.** README:38. Gate 0 tested one owner-only metadata key used as a pause switch (`RESULTS-gate0.md:57`), not one consent key per shop. **Fix:** "The plan is one owner-only registry key per shop, built on the owner-only key that gate 0 tested as a pause switch ([RESULTS-gate0.md](…)); per-shop keys aren't tested yet."

8. **N8. Nit: a registry entry with no owner prints "couldn’t read the registry".** `cosigner.mjs:180` reuses `unreadable` when `agent_of` was read but has no `owner_account` (probe A). The registry *was* read. **Fix:** a separate `says`, "The registry has no owner for Agent 1799." (reason "registry has no owner address"). The README table's not-checked column already describes the case correctly.

9. **N9. Nit carried from r1:** `app/spike/owner-lookup.mjs:22` `client?.client._transport.close()` still throws a TypeError in `after()` if an SDK update renames the private field. **Fix:** `client?.client?._transport?.close?.()`. The new comment explains why it uses a private field but doesn't guard it.

## What would raise the odds

1. Fix N1 and N2 with one test each, then send them back for a narrow re-check. I will re-run probes L and Q and the four suites, not re-grade everything.
2. Take N3 to N5 into the shop-server job: they're what a real multi-request server will run into first.
3. Have the designer settle N6's "own request" line and add the owner page's broker button wording before any slip or owner screen uses these strings.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

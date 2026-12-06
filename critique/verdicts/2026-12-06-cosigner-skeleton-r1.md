# Verdict: Same Hands / co-signer skeleton (r1)

- Date (America/Los_Angeles): Sun Dec 6, 2026, about 12:50 PM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/reel-v5`, `cc28b9c`, `4bdb7dd`, `08581f9` on top of `origin/main` `1f0ccb6` (`app/cosigner/`, `app/spike/zk.mjs`, `app/spike/owner-lookup.mjs`)
- Bar loaded: `critique/CRITIC.md` and `critique/anti-slop.md` (read in full before grading), `research/scope-v3.md` §3, §4, §11, `app/cosigner/README.md`, `app/web/slip.mjs` wording.
- Checklist: anti-slop §6 is a visual checklist and this artifact has no visual surface (library + tests). Not scored; copy graded against scope-v3 §11 and the slip family instead.
- Band: **REVISE**
- Contest verdict: not graded on its own (a library). It is the depth judges reward (proof + registry + owner link in one check), once findings 1 to 3 are fixed.

**VERDICT: REVISE.** The core is sound and honest: `sign` is `every(ok === true)`, the binding check recomputes the challenge from shop id + agent id + nonce instead of trusting the record's `hex`, and the verifier, registry, owner lookup and consent reader each fail to `ok: null`. But three paths let a payment sign without the check really passing, and the README overstates two things. Fix 1 to 3 before anything builds on this.

## Evidence (how I observed it)

**Tests run (foreground, this worktree):**

| Suite | Result |
| --- | --- |
| `app/cosigner` `node --test` | 21 tests: 19 pass, 2 skipped ("set LIVE=1 to run against testnet"), 0.8 s |
| `app/cosigner` `LIVE=1 node --test cosigner.live.test.mjs` (read-only, run once) | 2 of 2 pass, 4.95 s. Owner: proof, binding, status, payer true; owner `null` ("not checked: owner lookup unavailable"); consent true (stub); sign false; 1,167 ms. Owner2: proof false, verifier 400 `"Invalid cryptographic proofs: The credential was not valid.."`; sign false; 260 ms. Matches the README's live table. |
| `app/web` `node --test` | 39 / 39 pass |
| `app/agent-card` `node --test` | 7 / 7 pass |
| `app/spike` `node --test 20-broker.test.mjs` | 16 / 16 pass (71 s) |

**Probes** (a throwaway script in `/tmp/cosign-probe/probe.mjs` calling `checkPayment` with injected deps over `fixtures/recorded.json`):

| Probe | Result |
| --- | --- |
| A. `agent_of` without `owner_account`, `holderOf` resolves `undefined` | **sign: true**, owner `ok: true` |
| B. default deps (no `consent` injected), owner lookup working | **sign: true**, consent `ok: true` ("stub: always lent") |
| C. the same challenge record used for two payments | **sign: true** both times |
| D. challenge record carrying an 18+ statement at the 21+ wine shop, 18+ proof | **sign: true** |
| E. verifier 200 with non-JSON body | throws `SyntaxError` |
| F. `verify` resolves `undefined` | throws `TypeError` |
| G. `agent_of` resolves `null` | throws `TypeError` (reading `owner_account`) |
| H. `is_active` resolves `{}` | sign false, but reason "The Agent Registry has no Agent 1799." (a false statement) |
| I. challenge record without a statement | sign false (binding false), correct |
| K. payer `undefined` | sign false, correct |

**21+ day boundary.** `addMinimumAge(21)` is `addRange(dob, 18000101, getPastDate(21, 1))`; the fixture's upper bound on Dec 6 is `20051207`, exclusive, so someone born 2005-12-06 (21 today) passes and someone born 2005-12-07 does not. Correct. Fixing the statement in the challenge record means a payment crossing midnight is checked against what the shop asked for, which is right. Two gaps: `getPastDate` uses `new Date()` in the process's **local** timezone (this box is PT; Vercel runs UTC), and nothing tests the midnight claim (finding 6).

**Broker's empty-range statement.** `dob` in [`18000101`, `99991231`) is exactly the SDK's `MIN_DATE`..`MAX_DATE`, the attribute's whole domain. A range proof reveals no birth-date value. What the presentation does reveal: the credential ID, the issuer, and that the credential is currently valid. That is what the client-file match needs, and the owner account it maps to is already public in the registry's `agent_of`. Both broker fixtures got verifier 200 (`fixtures/recorded.json`). Verdict: it reveals no attribute value. The README should say the credential ID is still seen (finding 9e), per §11's "proofs carry a linkable credential ID".

**Replay and binding.** Cross-shop (wine proof at rail), cross-agent (1799 proof for 1800), 18+ at 21+, and a fresh challenge for a later payment are all refused in tests and in my reading of `merchantDecision`. A challenge record from another shop throws (caller bug), as tested. Not covered: reuse of the same record, and a record whose statement is not the shop's (probes C, D; finding 3).

**Refusal order.** Revoke, then withdrawn consent, then the first `false` in check order, then the first `null`. The tests cover revoke over a bad proof, and a definite failure over a not-run check. Sensible.

**Secrets and privacy.** `git diff origin/main...HEAD` (941 lines). I grepped it for key, seed, mnemonic, token, password and PII patterns, then cross-checked every string value in `/workspace/trusted-agents-spike-secrets/*` against the diff, printing key paths only (`/tmp/cosign-probe/xref.mjs`, `hx.mjs`, `ln.mjs`). Hits: `owner.json.credId`, `owner2.json.credId`, `owner.json.address`, `owner2.json.address`, `hero-wallet-5.json.address` (all public on-chain identifiers, already in the gate 0c results); country codes (only inside the EEA `set` arrays); and the fictional `lastName` values "Agent"/"Owner" colliding with ordinary words. No seed, no `idObject`, no `.idreq`, no revealed attribute value. None of the 14 long hex strings in the diff is a secret other than those two credIds. `record-fixtures.mjs` refuses to write if any attribute value would land in the fixture. **Clean.** All three commits are authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>`, with no attribution trailers.

**Copy.** No banned word from §11 or STATE.md in the new lines (I grepped for instant, compliant, KYC, sanctions, unlinkable, "nothing else", "no one else", "at once", endorse, Swiss, FINMA, AI, bot, Claude). No refusal line states an age; the test asserts `doesNotMatch(/18|under|young|age/)`. The registry, wallet and revoke lines match `app/web/slip.mjs` word for word. Two lines fail clarity (findings 7, 8).

## Findings (most severe first)

1. **Important, fail-open: the owner check passes when both sides are missing.** `app/cosigner/cosigner.mjs:116-119`: `holder.value === owner` is `undefined === undefined` when `agent_of` has no `owner_account` and the lookup returns nothing (probe A → sign: true). The real gRPC lookup returns a string or throws, but this is the check the whole product claim rests on. Fix: if `typeof owner !== 'string'` add `unreadable`; if `typeof holder.value !== 'string'` add `{ ok: null, reason: 'not checked: owner lookup returned nothing' }`; pass only on two equal non-empty strings. Add a unit test for each.

2. **Important: the default consent reader turns a check that never ran into a pass.** `cosigner.mjs:31, 41, 125`. With default deps, consent is `ok: true` ("stub: always lent"), so on any host where gRPC works (a GitHub runner today, possibly Vercel) `checkPayment` signs having read no consent at all (probe B). The README states the stub, but the brief's invariant is that a check that didn't run never counts as a pass. Fix: the default consent reader yields `{ ok: null, reason: 'not checked: consent not built yet' }`. The demo opts in explicitly (`deps.consent = consentStub`), and the result carries `stubs: ['consent']` so any UI can label it. Change the test "the default consent reader is a stub, and says so" to assert `ok: null` and `sign: false`.

3. **Important: the challenge record is trusted unchecked; no single use, no expiry.** `cosigner.mjs:75` takes `challenge.statement` and `challenge.nonce` as given. A record carrying an 18+ statement at the 21+ shop signs (probe D), and the same record signs twice (probe C). `README.md:17` ("never taken from the agent") and the replay claim "for a later payment" depend on a nonce store that doesn't exist. In the x402 build, payment requirements round-trip through the agent, so this becomes a bypass. Fix: (a) add `agentId` and `issuedAt` to `issueChallenge`'s record. In `checkPayment`, refuse a record whose statement isn't the shop's policy: same `attributeTag`, `type` and set; for the wine shop the upper bound must equal `statementOf(shop.statement)` on the `issuedAt` date. (b) Add a `consume(nonce)` dependency that fails closed (`ok: null`) when absent, and refuses a used or expired nonce (say 10 minutes). Or, at minimum, list in the README's stub section: "One challenge per payment, used once, expiring: not built; the shop must issue and drop it." Add tests for both probes.

4. **Medium: malformed answers throw instead of returning a fail-closed verdict.** `cosigner.mjs:57` (`answer` undefined → `answer.status`), `:34` and `:75` (`JSON.parse` on a 200 non-JSON body, inside `credIdOf` and `merchantDecision`), `:116` (`record.value.owner_account` when `agent_of` is `null`) (probes E, F, G). Nothing signs, but the promised `{ sign: false, reason }` becomes a 500 with no slip. Fix: treat `!answer || typeof answer.status !== 'number'` as proof `ok: null`; wrap the parse in `merchantDecision`/`credIdOf` and map a failure to `ok: null` ("verifier answer unreadable"); use `record.value?.owner_account` and treat a non-object `agent_of` as `unreadable`. Add one test per path.

5. **Medium: a malformed registry answer prints a false sentence.** `cosigner.mjs:51`: `registered = exists === true`, so `{}` or `null` from `is_active` becomes "The Agent Registry has no Agent 1799." (probe H), a definite claim the shop can't support. Fix: `exists === false` → not registered; any other non-`true` → `unreadable` (`ok: null`, "The shop couldn’t read the registry.").

6. **Medium: the day-boundary claim is untested, and the threshold depends on the server's timezone.** `cosigner.mjs:19-20` asserts the midnight behaviour with no test. The SDK computes the threshold from local `new Date()`: on a UTC host, an owner whose 21st birthday is tomorrow in PT passes from 4 PM PT. Fix: add a test where the recorded proof answers yesterday's statement and the challenge record holds yesterday's statement (binding true), and one where it holds today's (binding false). Pin `TZ=Europe/Zurich` (matching the slips' CET) in the shop process and the `test` script, and say so in the README.

7. **Copy: mixed voice on the broker's can't-prove line.** `policies.mjs:38` "Can’t prove this is our customer. The broker didn’t sign." puts "our" (the broker speaking) next to "The broker" (narrator). Fix: "Can’t prove this is a customer. The broker didn’t sign." (designer to confirm against the slip family).

8. **Copy: the broker's consent line is unclear to a non-developer.** `cosigner.mjs:127` with `policies.mjs:33` renders "Owner stopped lending ‘already a customer’ to this broker." "Already a customer" isn't a fact the owner holds and lends. Fix: give each shop its own `stoppedLine` in `policies.mjs`. Keep the wine shop's spec line. For the broker, have the designer pick a §11-compliant line such as "Owner stopped lending ‘same customer’ to this broker." and use the same wording for the owner page's button.

9. **README honesty and voice (`app/cosigner/README.md`).**
   a. Line 58: "The owner's payment would sign on a host where gRPC reaches the node" is untested end to end, and true only because consent is stubbed. Write: "On a host where gRPC reaches the node, the owner check should pass (not yet run end to end); consent is still the stub."
   b. Developer voice that reads as a diary in a public repo: "scope 'A re-cut'" (line 3), "(skeleton)" in the title, "from the dev box" / "from this box" (lines 36, 51, 58), "Stubbed (say so wherever this is shown)" (line 31, an instruction to the team), "Inject `holderOf` to test" (line 36), and gates 0b/0c used without saying what they are. Fix: open with one plain sentence of what it does. Retitle line 31 "Not built yet". Say "from our development machine (gRPC to the testnet node fails there at the TLS handshake)". Link each gate to its `RESULTS-*.md` once.
   c. Line 56: "owner2 (18, not 21)": add "fictional" ("owner2, a fictional test owner aged 18").
   d. Add the nonce and expiry line from finding 3 and the timezone line from finding 6 to the not-built list.
   e. Line 13 "reveals nothing new after onboarding": add "(the broker still sees the credential ID; that is how it matches the client file)" to keep §11's linkability rule.
   No AI or bot mentions found. The four required stubs (consent, client file, server-made proofs, owner lookup from this box) are each stated plainly. Good.

10. **Nits.** `cosigner.mjs:146` detects a revoke by matching the string `'Owner revoked this agent.'`: set `revoked: true` on the status check and match on that, so a copy edit can't silently reorder reasons. `app/spike/owner-lookup.mjs:22` closes through the SDK's private `client.client._transport`: fine for a spike, but add a guard (`?.close?.()`) so an SDK bump doesn't throw in `after()`. The live test's `assert.equal(result.sign, Object.values(c).every(...))` restates the implementation and proves nothing: drop it or assert a fixed expected value per environment.

## What would raise the odds

1. Fix 1 to 3 first: they are the difference between "the shop's key co-signs only if the proof comes from the agent's registered owner, checked live" being true and being true in the happy path only.
2. Fix 4 to 6 and add the seven missing tests (probes A to H plus the midnight pair), so every fail-closed claim in the README has a test behind it.
3. Copy fixes 7 to 9 before the README is screenshot or the lines reach a slip.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

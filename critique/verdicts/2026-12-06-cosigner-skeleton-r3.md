# Verdict: Same Hands / co-signer skeleton (r3)

- Date (America/Los_Angeles): Sun Dec 6, 2026, about 2:40 PM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/reel-v5` at `0de0cca` (r3 fixes `3f803fd` and `0de0cca` on top of my r2 verdict `ed52038`); `app/cosigner/`, `app/spike/zk.mjs`, `app/spike/owner-lookup.mjs`
- Bar loaded: `critique/CRITIC.md` and `critique/anti-slop.md` (I read both in full before grading, including the naming section), plus my r2 verdict `critique/verdicts/2026-12-06-cosigner-skeleton-r2.md`. This was a narrow re-check, as r2 planned: probes, the four suites, the status of each finding, the builder's flagged changes and a secret scan.
- Checklist: anti-slop §6 is a visual checklist. This artifact is a library with tests and no visual surface, so I didn't score it. The one changed string was graded against the r2 copy notes.
- Band: **SHIP** (in the sense of "merge": the required findings are fixed and tested)
- Contest verdict: not graded on its own, because it's a library. It's the depth judges reward: proof, binding, registry status, wallet and owner link in one check that fails closed.

**VERDICT: PASS.** N1 and N2, the two required findings, are fixed, each with its own test, and my probes L and Q now refuse. N3, N5, N7 and N9 landed in full. N4 landed for open challenges: they're pruned. Every nonce ever issued is still kept in memory, but the README says so in plain words. Every r1 and r2 probe still refuses without throwing. All four suites pass, and the diff is clean of secrets. The new findings below are all Low or nits. They belong to the shop-server job and don't block the merge.

## Evidence (how I observed it)

**Tests (run in the foreground in this worktree on Dec 6, about 2:25 to 2:40 PM PT):**

| Suite | Result |
| --- | --- |
| `app/cosigner` `node --test` | 46 tests: 44 pass, 2 skipped (live), 0 fail, 0.31 s. That matches the README's "44 unit tests … the 2 live tests skip". |
| `app/cosigner` `cosigner.test.mjs` under `TZ=America/Los_Angeles`, `Pacific/Kiritimati`, `Pacific/Pago_Pago` | 44 / 44 pass in each |
| `app/web` `node --test` | 39 / 39 pass |
| `app/agent-card` `node --test` | 7 / 7 pass |
| `app/spike` `node --test 20-broker.test.mjs` (live testnet) | 16 / 16 pass, 35.3 s. Log: `/tmp/cosign-probe/broker-r3-critic.log` |

I didn't re-run the live co-signer test (`LIVE=1`): r3 doesn't touch the verifier, registry or proof paths, and r2 ran it.

**r2 probes re-run unchanged** (`/tmp/cosign-probe/probe2.mjs`):

| Probe | r2 result | r3 result |
| --- | --- | --- |
| A–H, J, K (r1 probes) | refused, no throw (J signs, which is correct) | unchanged |
| **L. a used nonce issued again** | `issue()` accepted it, and **the replay signed** | `issue()` throws "nonce already issued"; the replay sign is **false** |
| M. the wine nonce sent to rail, then the real wine payment | both refused (the real challenge was burned) | rail refused ("The proof wasn’t made for this payment."); **the real wine payment signs** |
| N. the wrong agent id, then the right one | both refused | wrong one refused; **the real one signs** |
| O. async `consume` | refused as "not made for this payment" | challenge `ok: null`, "The shop couldn’t check what it asked for." |
| P. an expired nonce sent to another shop | "too late" | "The proof wasn’t made for this payment." (while the challenge is still open; see R3-1 once it has been pruned) |
| **Q. `{ status: 'open', record: { shop, agentId } }`** | **challenge `ok: true`** | challenge **false**, reason "the shop’s record is incomplete", says "The shop couldn’t check what it asked for." Records `{}`, `undefined` and `{ issuedAt: 'garbage', nonce: 'x', statement: [] }` are refused too. |
| R. nonce `undefined`, `null`, `{}`, `42`, `''` | refused | refused |
| U. clock 1 h behind `issuedAt` | signs (harmless) | unchanged |
| Day boundary and leap day | match the SDK | unchanged (`20051207` / `20051208` at 23:30 in +01:00 and −08:00) |

**New r3 probes** (`/tmp/cosign-probe/probe3.mjs`), aimed at the four changes the builder flagged:

| Probe | Result |
| --- | --- |
| **Mismatch is checked before expiry.** An expired nonce that hasn't been pruned is sent to the wrong shop, then to the real shop, then again (V1) | Wrong shop: "not made for this payment", and the challenge stays open. Real shop: "The proof came back too late." (`expired: issued 2026-12-06T18:29:55.590Z`). Third try: "not issued by this shop, or already used". **Correct**: the payment from the wrong shop can't take the real shop's "too late". |
| **A pruned nonce sent to another shop** (P2), or with another agent (P3) | **"The proof came back too late."**, and the nonce is marked used, so the real shop's own late answer then reads "The proof wasn’t made for this payment." Both are refused, so it still fails closed. Only the two lines swap. See R3-1. |
| A pruned nonce issued again (L2) | throws "nonce already issued". Correct. |
| **`openCount()`** after 1,000 unanswered challenges plus TTL plus one `issue` | The test asserts 1,000 + 7, then 1. I confirmed 1 after a prune. It only reads a count, and only tests use it. **Fine.** |
| Clock steps backwards (U2): a future-dated record sits ahead of older ones | `prune()` stops at the first live record, so older expired ones wait for the next prune. They're still refused as expired when consumed. Harmless, and not a finding. |
| Memory of used nonces (X): 200,000 issued and consumed | `openCount` 0, heap +17.1 MB (about 85 bytes per nonce). Unbounded, but documented. See R3-3. |
| A third-party store that ignores the payment argument and returns a record for another shop (Y) | refused, "issued for rail, Agent 1799". The second guard in `checkPayment` works. |
| A store that returns `{ status: 'mismatch' }` with no record (Y2) | refused, but the internal reason reads "issued for undefined, Agent undefined" (nit, R3-5) |
| The record is a string (Y3), an unknown status (Y4), or `then` isn't a function (Y5) | all refused, no throw |
| A store that returns a rejected promise (Y6) | `ok: null`, refused, **0 unhandled rejections** |
| Same shop, same agent, junk proof, then the real proof (W) | junk is refused and **uses up the challenge**, so the real proof is refused. This comes from "consume before the first await". See R3-2. |
| `issueChallenge('wine', 1799, 'chosen')` (Z) | ignores the third argument and returns 32 hex characters; `issueChallenge.length === 2` |
| `sameStatement` on `undefined`/`undefined`, `[]`/`[]`, `null`/`null`, `'a'`/`'a'`, `[1]`/`[1]` | false, false, false, false, true. Correct. |
| **The `connect` option** in `grpcHolderLookup` | It defaults to the real `ConcordiumGRPCNodeClient` with TLS, exactly as before. Only `cosigner.test.mjs:257` passes a `connect`. No demo-path code does (`grep -rn connect app`). **No mock on the demo path.** |
| A real SDK client built the way the default `connect` builds it (G1) | `typeof client.client._transport.close === 'function'` today, so the guarded close still really closes the channel |

**Secrets and identity.** `git diff origin/main...HEAD` is 1,619 lines (`/tmp/cosign-probe/diff-r3.txt`). I cross-checked it against every string value in `/workspace/trusted-agents-spike-secrets/*`, printing key paths only (`xref.mjs`, `cc3.mjs`, `hx3.mjs`, `ln3.mjs`). The hits are **the same set as r2**:
- the public on-chain identifiers: `owner.json` and `owner2.json` `credId` and `address`, and `hero-wallet-5.json.address`
- `identityRole` labels: each one is plain role words, checked by regex without printing them
- country codes, only inside the EEA `set` arrays
- the fictional `lastName` values, which are the ordinary words "Agent" and "Owner"

Of 14 long hex strings in the diff, only the two public credIds match a value in the secrets. The r2-to-r3 diff adds no new long hex or base58 string. A keyword scan of its added lines (mnemonic, seed, private key, secret, password, API key, PEM, token prefixes, `.env`) finds nothing. No seed, `idObject`, `.idreq`, key or revealed attribute value. **Clean.** All ten branch commits are authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>`, with no Co-authored-by, Generated-with or AI trailer. The worktree was clean before I wrote this file.

## Status of each r2 finding

| r2 | Finding | Status | Evidence |
| --- | --- | --- | --- |
| **N1** | A used nonce can be issued again, and the replay signs | **Fixed** (required) | `cosigner.mjs:30,45`: the `closed` map remembers every nonce, and `issue()` throws on an open or closed nonce. The exported `issueChallenge` takes no nonce. Tests: "a nonce is never issued twice…" (open, used and replayed) and "issueChallenge draws its own nonce…". Probes L and L2. |
| **N2** | `sameStatement(undefined, undefined)` is true, so challenge passes a record with no statement | **Fixed** (required) | `zk.mjs:55-56`: both sides must be non-empty arrays. `cosigner.mjs:133-134`: a record without a matching text `nonce`, a parseable `issuedAt` and a statement is refused with "the shop’s record is incomplete". Tests: the `sameStatement` table (7 pairs) and five incomplete records. Probe Q. |
| N3 | A mismatched payment burns the right challenge | **Fixed** | `consume(nonce, payment)` returns `mismatch` and doesn't delete. A second guard in `checkPayment` covers stores that ignore the argument. The test proves the real payment still signs after both kinds of mismatch. One edge remains for already-pruned nonces (R3-1). |
| N4 | The store never prunes unanswered challenges | **Fixed for open challenges** | `prune()` runs on each `issue()`. The test drops 1,007 open challenges to 1. Every nonce ever issued stays in `closed` until restart, and README:39 says so. See R3-3. |
| N5 | An async store gets the wrong reason and breaks the race guarantee | **Fixed** | A thenable gives `ok: null`, "not checked: challenge store must answer synchronously", and its rejection is swallowed. The deps comment says "(synchronous)". Test with a resolving and a rejecting async store. Probe Y6: no unhandled rejection. |
| N6 | Copy nits | **Main item fixed** | "The shop couldn’t check its own request." → "The shop couldn’t check what it asked for." Tested. The optional README:32 clause ("and to the stopped-lending line" for the time) wasn't added; still optional. |
| N7 | README consent "as tested in RESULTS-gate0.md" overclaims | **Fixed** | README:38 now uses my suggested wording ("built on the owner-only key that gate 0 tested as a pause switch … per-shop keys aren't tested yet"). The `cosigner.mjs` TODO matches. |
| N8 | A registry entry with no owner prints "couldn’t read the registry" | **Not taken** (optional nit) | `cosigner.mjs:212` still uses `unreadable`. Carry it to the shop-server job. |
| N9 | Unguarded private `_transport.close()` | **Fixed** | `owner-lookup.mjs:24`: `client?.client?._transport?.close?.()`. Tested with three client shapes. See R3-4 about the "real client" half of that test. |

## New findings (all Low or nit; none blocks the merge)

1. **R3-1. Nit: a pruned nonce sent to another shop or agent answers "too late" and uses up the record.** `cosigner.mjs:58-62`: a `closed` entry keeps only `'expired'`, not the shop and agent, so `consume` can't tell a mismatch apart. P2 and P3 show the swap: the stray shop gets "The proof came back too late.", and the real shop's own late answer then gets "The proof wasn’t made for this payment.". Nothing can sign either way, because the challenge had already expired, so this only affects the copy. **Fix:** store `{ state: 'expired', shop, agentId }` in `closed` when pruning, and return `mismatch` for a wrong shop or agent before marking it used. Extend the existing "expired nonce sent to another shop" test so it calls `issue()` first, which triggers the prune.

2. **R3-2. Low, for the shop-server job: a junk proof with the right shop, agent and nonce uses up the real challenge** (probe W). This is the price of consuming before the first `await`, which is what closes the race, so it isn't a regression. Anyone who sees the nonce in transit can cancel that one payment, and it fails closed. **Fix when the shop server is built:** make the agent's client fetch a fresh challenge and retry once after "The proof wasn’t made for this payment." Or reserve the nonce synchronously and release it only when the verifier answers 400.

3. **R3-3. Low, documented: used nonces are remembered until the process stops.** About 85 bytes each (200,000 → 17 MB), and the growth is unbounded across a long-running process. README:39 says it plainly, so it isn't an honesty problem. The commit subject "how the challenge store is bounded" claims a little more than the code does, but it's history, so leave it. **Fix (shop-server job):** only random 16-byte nonces reach the store outside tests. So move the caller-chosen `nonce` parameter of `challengeStore().issue` behind a test-only option, and forget `closed` entries after the TTL.

4. **R3-4. Nit: the "real SDK client" assertion can't fail.** `cosigner.test.mjs:261-264` asserts `doesNotThrow(() => real.close())`, but the new guard means `close()` never throws, so the test doesn't check what its comment claims ("still has the private close the lookup relies on"). I checked it separately (probe G1: `function` today). **Fix:** pass a `connect` that wraps the default client and keeps a reference, then assert `typeof captured.client._transport.close === 'function'`. Without that, an SDK rename would silently leave the channel open.

5. **R3-5. Nit: a store answering `{ status: 'mismatch' }` with no record gives the reason "issued for undefined, Agent undefined"** (probe Y2). It's internal, because users only see the slip line, which is correct. **Fix:** fall back to `reason: 'issued for another shop or agent'` when `opened.record` isn't a record.

## What would raise the odds

1. Merge this. Hand R3-1 to R3-5 and N8 to the shop-server job as one checklist. R3-2 is the first one a real multi-request server will hit.
2. Before any slip or owner screen uses these strings, have the designer confirm "The shop couldn’t check what it asked for." and the owner page's broker button ("Stop letting Agent 1799 pay this broker."), as r2 asked.
3. Keep "consent not wired" visible in the demo script. The README is honest that nothing signs without `consentStub`. The video has to say the same, or show the per-shop key working, before any claim of "the owner withdrew consent".

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

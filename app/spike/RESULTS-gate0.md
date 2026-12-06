# Gate 0 for scope B′ (Dec 5, 2026, 9:29 to 10:05 PM PT)

All on Concordium testnet with the hosted Agent Registry MCP (`https://agent-registry-mcp.concordium.com`), CIS-8004 contract `<12802,0>`. Nothing is mocked. Scripts: `30-gate0-metadata.mjs` (writes) and `31-gate0-reads.mjs` (read timing). Every step and its outcome are recorded in `registry-record.json` (keys `registerM`, `setAgentWalletM-gate0-wallet`, `gate0-*`).

`tx(hash)` below means `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=<hash>`.

## The gate-0 agent

To keep #1735, #1741 and #1799 untouched, one throwaway agent got **its own owner account**. CIS-2 operators are set per owner, across all of that owner's tokens (`build_update_operator` takes no token id), so approving an operator from our main owner would also have given it power over #1799.

| What | Value |
| --- | --- |
| Agent | **#1807**, label M, badge `JyP9UAr9gyqvfMfUcNcKZ`, no Agent Card, still Active, never to be filmed |
| Owner `gate0-owner` | `3DhHCd92qBbt6LjAe63ApLiKsxLcZsjeHbJLk5kDSRkK82CAmB`, a new account on the owner's identity (credNumber 7), deployed by [`a81838f7…5d9b47`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a81838f7d3e021d6978cd9ef8b8e168ac462be259b0ea40a225a86da8a5d9b47) |
| Agent wallet `gate0-wallet` | `3EYg8rsKrgUvJRj7MgwYUgsrnnN2h5wDNXFVAJZRRS1vj7F4iP` (credNumber 8), deployed by [`ab2dc9a9…85844f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ab2dc9a9c535c7b00c5e615302b3627e477fae77afbd449616b819bb8e90e712) |
| Register | [`375e6b62…7fdd1b`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=375e6b621fea905c6f10283ed5458c45eb9e8143e354936ff4559c6eeb7fdd1b), sent by `gate0-owner` |
| Set wallet | [`a73aae1c…2ab67d`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a73aae1cb9a3d61ab77742a96e8b415db858f8dd3e07d08dc40e046b192ab67d), signed by the wallet's key, sent by `gate0-owner` |
| "Unrelated" account | `sponsor` (our broker), `3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ`. It has nothing to do with #1807 |

Keys are only in `/workspace/trusted-agents-spike-secrets/gate0-{owner,wallet}.json`. #1807 is not in `app/agent-card/published/test-agents.json`, because that list drives card pinning and #1807 has no card.

Setup snag: testnet energy costs about 10.5 mCCD per NRG (a plain transfer cost 5.29 CCD), and the MCP suggested 30,000 NRG for each CIS-8004 call we built. The node refuses a transaction (`Transaction rejected by the node`) unless the sender holds the whole limit up front, about 315 CCD, even though a call actually costs 9 to 23 CCD. Both gate-0 accounts got a second transfer for this (`topup-gate0-*` in the record).

## 1. Can the owner write a pause flag? **Yes.**

| Step | Sender | Result | Tx |
| --- | --- | --- | --- |
| Pause: key `sameHands.paused` = `paused` | owner | success, 17.85 CCD | [`64cd3336…789a6a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=64cd3336398ff7a8402af4939287e4c7443a816ce257dc31c0c5fe6fdb789a6a) |
| Resume: same key = empty value | owner | success, 17.74 CCD | [`b896a2cb…8da4b399`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b896a2cbbe361bca846f66d597cedc4fdf698377e392e1646869374f8da4b399) |

- `get_metadata` read it back: `{ value_hex: "706175736564", value_text: "paused" }`, and after the resume `{ value_hex: "", value_text: "" }`. A key that was never set reads `null`.
- `agent_history` lists both as `MetadataSet` events (tag 243), with block time, height and tx hash:
  - pause: block 51737978, `2026-12-06T05:32:00.604Z` (**06:32 CET**, Dec 6; 9:32 PM PT, Dec 5)
  - resume: block 51737999, `2026-12-06T05:32:42.604Z` (06:32 CET)
- The event itself carries that timestamp: the last 8 bytes of the `MetadataSet` payload are the block time in ms (`dc72d649a2010000` → 05:32:00.604Z). So "Owner paused this agent at HH:MM CET" can come straight from the event, with or without the indexer.
- The registry status stayed Active the whole time (as expected: never write "the registry shows Paused").

**For B′:** pause and resume work as one owner transaction each, on a key we choose, with a block time to print on the slip.

## 2. Who else can write it? **No one but the owner.**

The agent's own wallet and the unrelated account each tried to un-pause the agent by writing `resumed` to the same key.

| Who | Result | Chain says | Tx |
| --- | --- | --- | --- |
| (a) the agent's own wallet | **rejected**, 8.96 CCD paid by the wallet | `Failed contract receive invocation due to contract logic with reason -7201` | [`cea7e914…7c56c04`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=cea7e914e6a7922cae405dfb69893d84fa3964f1b85ce4265d8de3d9b7c56c04) |
| (b) unrelated account (`sponsor`) | **rejected**, 8.96 CCD | same, `-7201` | [`d46ea12b…a398058`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d46ea12ba41cc716b485298093759f838a4f6984d1348becc59ead260a398058) |
| (c) owner approves `sponsor` as CIS-2 operator | success, 16.89 CCD (event `UpdateOperator`, tag 252) | | [`3f4c3593…7a2bed`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3f4c3593ed97f181ddbc78f15d90079beec5de1c61afd0143eab0cbe2b7a2bed) |
| (c) the operator writes | **rejected**, 9.05 CCD | same, `-7201` | [`eafb2180…f50b7e11`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=eafb2180b185b21a8bc91b6508fb1ff56126d48d6e04ff1e73318106f50b7e11) |
| operator approval removed again | success, 14.21 CCD | | [`acceb98f…e3241299`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=acceb98ffd12f75efcc34ab9669ef7b8bdc975ef2bf57d025df6df52e3241299) |

- `-7201` is `Unauthorized` in the CIS-8004 standard: "The sender is not authorized for the operation" ([`cis-8004.rst`](https://github.com/Concordium/concordium-update-proposals/blob/main/source/CIS/cis-8004.rst), error table). The standard says `setMetadata` "MUST reject with `Unauthorized` if the caller is not the CIS-2 owner", so an operator doesn't count, as the run shows.
- After all three attempts the key still read `paused`.
- Not tested, from the standard only: `setMetadata` on a **revoked** agent is rejected with `AgentRevoked` (`-7202`); and a CIS-2 transfer **keeps** on-chain metadata but **clears the agent wallet**. In CIS-2 an operator may transfer the token, so an operator could take the NFT and then write the key. That move also empties the agent's wallet, and our wallet check refuses a payer that isn't the registered wallet.
- A rejected write costs the sender about 9 CCD, so nobody can spend the owner's CCD by spamming writes.

**For B′:** pause works as an owner-only metadata key. The agent itself can't un-pause, and neither can an operator. For the facilitator, the rule is simple: read the key, and treat any non-empty value as paused.

## 3. Read cost, and can it be cleared? **Cheap, and yes, by overwriting.**

- `get_metadata` through the hosted MCP, sequential, from this box (`30-` and `31-gate0-reads.mjs`, three batches, 50 reads):
  - batch 1 (10): 693, 266, 246, 270, 239, 265, 239, 263, 245, 263 ms
  - batch 2 (20): p50 247 ms, the first two reads 788 and 778 ms
  - batch 3 (20): p50 270 ms, p90 683 ms, max 908 ms
  - 10 parallel reads: 861 ms and 787 ms all told. An unset key: about 240 to 270 ms.
  - So about **0.25 s warm, under 1 s cold**. The facilitator already makes several registry reads per payment, and an accepted deposit took 14.2 to 17.5 s end to end (`RESULTS-retiming.md`). One more read fits.
- **When a pause takes effect:** timed from the PUT, `get_metadata` showed the new value after **5.85 s** (pause) and **5.57 s** (resume). The proxy reported the transaction finalized after 5.84 s and 5.60 s. The MCP shows the change when it finalizes, not before.
- **Clearing:** `setMetadata` can't delete a key. Writing an empty value is the closest thing: it reads back as `value_hex: ""`, not `null`. Pause → resume → pause works as plain overwrites (pause and resume both above).

**For B′:** read the key on every payment. "Not paused" means `null` or empty. The owner's pause takes effect at finalization, about 6 s after it is sent, in this run.

## 4. A public Concordium facilitator? **No: Concordium's is closed, Fizzl's is public.**

Read-only GETs, 9:45 PM PT. No payment was sent anywhere.

| URL | Status | Body |
| --- | --- | --- |
| `https://x402.testnet.concordium.com/supported` | no response (TLS EOF) | The name has **no DNS record**: Google DNS-over-HTTPS returns NOERROR with no answer, only the `concordium.com` SOA. Nothing runs there. |
| `https://x402.concordium.com/supported`, `https://facilitator.testnet.concordium.com/supported`, `https://x402-facilitator.concordium.com/supported` | no response | No DNS record, same as above. |
| `https://x402-facilitator.testnet.concordium.com/supported` (also `/` and `/health`) | **401** | `{"success":false,"error":"Unauthorized"}`. The name exists, a CNAME to `testnet-eks-ingress-public-…eu-central-1.elb.amazonaws.com`. We guessed this name; no doc or package we found mentions it. It looks Concordium-run and needs a key. |
| `https://x402.org/facilitator/supported` (the default in the `@x402/*` packages) | 200 | Lists Base Sepolia, Solana devnet, Algorand, Aptos, Hedera, Stellar, XRPL. **No `ccd:` network.** |
| `https://ccd-facilitator.fizzl.eu/supported` (Fizzl) | **200**, 0.83 s | `exact` on `ccd:4221332d34e1694168c2a0c0b3fd0f27` (testnet), `feePayer` `4nkWEqH5534jL4LkSQAuL6zZdZugaU171DXqVvWB7uHbecuYS6`, a `prepare` URL, extensions `concordium-identity`, `concordium-agent`, `concordium-buyer-proof`, `concordium-agent-mandate`. |

- `@x402/concordium` 2.33.0 (our `node_modules`) names no hosted facilitator. Its README shows how to run your own with your own sponsor key. The only URL in the `@x402` packages is `https://x402.org/facilitator`.
- Side check for scope-v2 fact 3 (one sponsor per merchant, where the broker is payee and sponsor at once): the stock facilitator refuses only `sponsor_as_sender` (rule 9). It has no rule against the sponsor also being the payee. That matches the gate 5 run.

**For B′:** no public Concordium-run facilitator exists that we could use or compete with. Fizzl's is the only public one on Concordium testnet. Running our own facilitator, with one sponsor account per merchant, stays the plan.

## 5. Vercel function duration? **Fits on both plans.**

From Vercel's docs ([duration](https://vercel.com/docs/functions/configuring-functions/duration), [limits](https://vercel.com/docs/functions/limitations), both "last_updated 2026-08-24"). Fluid compute is "enabled by default" for new projects.

| Plan | Default | Maximum | Extended |
| --- | --- | --- | --- |
| Hobby | 300 s | 300 s | none |
| Pro | 300 s | 800 s | 1800 s (beta) |

- A function that runs past its limit gets a 504 `FUNCTION_INVOCATION_TIMEOUT`. On the Edge runtime the response must start within 25 s, so use the Node.js runtime.
- A 14 to 18 s settle-and-wait-for-finalisation request uses about 6% of Hobby's default 300 s. No `maxDuration` setting is needed.
- Neither page gives a figure for projects with Fluid compute turned off. Those older limits were much shorter, so keep Fluid on (the default).
- Duration isn't what limits us. Two judges at once still collide on one account's nonce, as scope-v2 says: we still need one writer per account.

**For B′:** the Vercel plan doesn't block us. Yuvraj's `vercel login` is still needed, and no plan question has to come first.

## Cost

Network fees on gate 0: **186.76 CCD** in total. That is four transfers at 5.29 each, register 23.00, set wallet 21.97, the seven metadata and operator calls (93.66), and 26.97 for three duplicate rejected writes (below). The main owner sent 1,100 CCD to the two gate-0 accounts, and 1,030 CCD of it is still there (`gate0-owner` 688.34, `gate0-wallet` 342.08). The owner now holds 17,847.79 CCD and `sponsor` 19,885.77. #1799 is still Active, with no `sameHands.paused` key (`get_metadata` → `null`).

**Duplicate writes.** The first version of `30-gate0-metadata.mjs` skipped only the steps that had succeeded (as `sendOnce` does). Re-running it to check a tidy-up resent the rejected writes. Three extra transactions went out, all rejected with `-7201` and no state change: [`012b3161…dcc7df`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=012b31618c57c3b0e8e04469e3c06a5a116525cb34888ac832ee836d6bdcc7df) from the agent wallet, and [`00a4e627…485aa7`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=00a4e627abb7846f17fe0c04097bb0aa2c8853c38563ebcbd18d4c4186485aa7) and [`a2795e79…6f98247`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a2795e796560ad21660e9ec961083efd37bb92b32edc1f54e53fd97bc6f98247) from `sponsor`. The last one went out **after** the operator approval had been removed, so it is not operator evidence. Only `eafb2180…` is. They are logged under `gate0-rerun-duplicates` in `registry-record.json`. The script now skips any step that has a recorded outcome: a further re-run sent nothing, and the account nonces stayed the same.

## Summary

1. Pause works: the owner writes `sameHands.paused` and the MCP reads it back, about 0.25 s per read, taking effect at finalization (about 6 s). The agent's wallet, an unrelated account and an approved operator are all rejected with `-7201 Unauthorized`.
2. Resume is an overwrite with an empty value (no delete), and `agent_history`'s `MetadataSet` gives the block time for "Owner paused this agent at HH:MM CET".
3. Concordium runs no public facilitator: its testnet host answers 401, and Fizzl's public one answers 200. Vercel allows 300 s (Hobby) or 800 s (Pro), so a 14 to 18 s settlement fits on either.

# Gate 0c: does a proof's credential belong to the agent's registry owner? (gRPC owner lookup)

**Status (Sun Dec 6, 2026, 1:10 AM PT): works from a normal cloud runner.** A GitHub Actions job (ubuntu-latest, Node 20, no secrets) read agent #1799's registry owner from the hosted MCP, then over gRPC (TLS, `grpc.testnet.concordium.com:20000`) listed that account's credentials and found which account holds each credential we gave it. The credential in our gate 0b and gate 0c owner presentations **belongs to #1799's owner**. owner2, the agent identity and the owner identity's second account do not. From this box gRPC still fails at the TLS handshake. Read-only: no transaction, no CCD.

## What ran

`34-owner-credential-link.mjs <agentTokenId> [credId | did | presentation.json] ...`

1. `agent_of` on the hosted registry MCP gives the agent's CIS-8004 `owner_account`.
2. gRPC `getAccountInfo(owner address)` lists the owner account's credential IDs.
3. For each credential given, gRPC `getAccountInfo(credId)` names the account that holds it. "Belongs" means that account is the owner, and the credential is in the owner's list.

A presentation names its credential as `did:ccd:testnet:cred:<credId>`, so the script takes a saved presentation file or the bare ID. Credential IDs are public (they are on chain). The workflow passes four IDs as arguments and commits no presentation.

Workflow: [`.github/workflows/grpc-probe.yml`](../../.github/workflows/grpc-probe.yml), runs on `push` to `lead/grpc-probe` only (and `workflow_dispatch`), `permissions: contents: read`, `timeout-minutes: 10`. Run [47631603321](https://github.com/yuviji/trusted-agents/actions/runs/47631603321), commit `7631d86`, two attempts, both `success`.

## Results

TLS from the runner (`openssl s_client -alpn h2`): `CONNECTED`, `Protocol: TLSv1.3`, `ALPN protocol: h2`, `Verify return code: 0 (ok)`.

Registry (both attempts): `agent #1799 owner 462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ, status Active`. Owner account index 20288, one credential: `a3227b83…afa478`.

| Credential (public ID) | Where we used it | Held by | Verdict |
| --- | --- | --- | --- |
| `a3227b83153a…7afa478` | Main owner identity, credential 0: the owner presentations in gate 0b and gate 0c | `462jsV8i…cQ4AZ` (owner) | **BELONGS to #1799's owner** |
| `b5d488a772e9…a8867d17` | owner2 (18, not 21), gate 0c | `3wL5zaFz…tnY9Na` | does NOT belong |
| `8b0254d99bec…eaaf8421a5a` | Main owner identity, credential 7 (`gate0-owner`, its own account) | `3DhHCd92…K82CAmB` | does NOT belong |
| `95dfeb6876bf…3a7daa9275` | Agent identity | `3MLMk6xC…CHEAG4` | does NOT belong |

Verbatim, attempt 1 (1:09:49 AM PT; the four given credential IDs shortened):

```
registry: agent #1799 owner 462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ, status Active (MCP 507 ms)
gRPC getAccountInfo(462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ): ok in 2300 ms
owner account index 20288, 1 credential(s): a3227b83153a864b15068f309fd3205c2350347e6524b387d3ec3b3abc33e6eb5b40fdc70c7f657cf934293dd7afa478
gRPC getAccountInfo(owner) x5 on an open channel: 153 1828 151 460 601 ms
credential a3227b83…afa478: held by 462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ; BELONGS to agent #1799's owner
credential b5d488a7…867d17: held by 3wL5zaFzHW3yMaWe33qqggktnJuaKuPYWPnfhynzUNU1tnY9Na; does NOT belong to agent #1799's owner
credential 8b0254d9…421a5a: held by 3DhHCd92qBbt6LjAe63ApLiKsxLcZsjeHbJLk5kDSRkK82CAmB; does NOT belong to agent #1799's owner
credential 95dfeb68…aa9275: held by 3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4; does NOT belong to agent #1799's owner
```

Attempt 2 (1:10:26 AM PT) gave the same verdicts.

## Latency (GitHub runner to the public testnet node, 2 attempts)

| Call | Times (ms) |
| --- | --- |
| First `getAccountInfo`, including the TLS handshake | 2300, 1690 |
| `getAccountInfo(owner)` on an open channel, 5 per attempt | 153, 1828, 151, 460, 601 / 166, 187, 3958, 4193, 168 |
| `getAccountInfo(credId)`, 4 per attempt | 184, 159, 165, 175 / 171, 3075, 582, 183 |
| Hosted MCP `agent_of` | 507, 569 |

Most reads take 150 to 200 ms, but 4 of 18 reads on an open channel took 1.8 to 4.2 s. The co-signer needs one owner read per payment. Keep the channel open, and use a timeout that fails closed. Two attempts are not enough to quote a figure in copy.

## From this box

Same script, 1:08:47 AM PT:

```
gRPC getAccountInfo(462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ): FAILED RpcError: UNAVAILABLE No connection established. Last error: Error: Client network socket disconnected before secure TLS connection was established.
credential b5d488a7…867d17: held by unknown; UNKNOWN (gRPC read failed) for agent #1799's owner
```

This is the same failure `RESULTS.md` recorded with curl. It comes from this box's network, not the node.

## What this means for the build

1. **The owner check runs on a normal cloud host.** Whether it runs on Vercel's Node runtime is still untested. Vercel functions are ordinary Node on AWS, so it is likely, but check it on the first preview.
2. **The check is per account, not per identity.** Credential 7 comes from the same fictional owner identity as credential 0, but it sits in its own account, so it does NOT belong to #1799's owner. The owner must prove from the registry owner account's own credential, which is what the gate 0b and 0c owner presentations do.
3. **One `getAccountInfo(credId)` per payment is enough.** It returns the holding account directly, so compare that account with the registry `owner_account`. Listing the owner's credentials only adds a cross-check.
4. **Fallback, if gRPC fails where the co-signer runs:** the owner signs the shop's challenge with the registry owner account's key, and the shop checks the signature against that account's public keys. Label it as such. Reading those keys is also a node read, and we have not tested it over HTTPS. The fallback is not needed on a host that can reach gRPC.

## Re-run

```
git push origin <commit>:lead/grpc-probe   # triggers grpc-probe.yml; or: gh run rerun 47631603321
gh run view <run id> --log
# locally, on a host with gRPC egress:
cd app/spike && npm ci && node 34-owner-credential-link.mjs 1799 <credId or presentation.json> ...
```

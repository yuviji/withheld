# Gate 1: the owner's own payment wallet (issue #16)

**Status (2026-12-04, 4:29 AM PT): done on Concordium testnet.** Agent #1735 now pays from a second account opened from its owner's identity. That account holds 0 CCD and has never used the faucet. Nothing is mocked.

**The limit:** the chain does not show publicly that the two accounts share an identity. We proved it with the owner's seed. A broker can't check it from public data. See [Same identity](#same-identity-what-is-proven-and-by-whom).

## Accounts

| Role | Address | Index | Balance |
| --- | --- | --- | --- |
| Owner (credNumber 0) | [`462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ) | 20288 | 19,851.133331 CCD after this job |
| **Payment wallet (credNumber 1)** | [`4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH`](https://testnet.ccdscan.io/?dcount=1&dentity=account&daddress=4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH) | 20292 | **0 CCD**, no tokens, next nonce 1 |

## Transactions

Both are finalized with outcome `success`. Each locally computed hash matched the proxy's `submissionId`.

| What | Transaction | Block | Cost (CCD) |
| --- | --- | --- | --- |
| Deploy the wallet from the owner's identity, credNumber 1 | [`8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8ba1eb75dba4a25b50d836699a0d9847aaecda5ffa4a2b99bfa332863ce009f1) | 51664121, `edfe40c9e44588b927aaf7ac9593f57f8a98f6cdc29bac22f66a7c5840b979a8` | 0 |
| `CIS-8004.setAgentWallet` for #1735, sent by the owner with nonce 8 | [`8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8835fa2351fbc7fc088b08b832111898be19cb3986b0d094424a687ad8a88eb7) | 51664127, `835892fdf675b230da30311a50c61be0a3d491f16b48a5c74aee2bf4dab30efc` | 18.773874 |

The wallet's own key signed the 162-byte proof of control. The script rebuilt those bytes itself and they matched the MCP's. The owner paid the fee, so the wallet never needed CCD.

## Registry read-back

| | `get_agent_wallet` | `wallet_set_nonce` |
| --- | --- | --- |
| Before | `3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4` (Testy Agent, a different person) | 1 |
| After | `4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH` | 2 |

`agent_by_token_address` for `JyP9XeEWhYjc92bBNKjMS`, after:

```json
{
 "network": "testnet",
 "token_address": "JyP9XeEWhYjc92bBNKjMS",
 "token_id": "1735",
 "token_id_u64": 1735,
 "owner_account": "462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ",
 "external_reference": {
  "contract_address": { "index": 12801, "subindex": 0 },
  "kind": "Cis8",
  "key": {
   "namespace": "eip155:1",
   "key_type": "secp256k1-uncompressed",
   "public_key_hex": "043b3f0439e3ff3bba36d6760e0ecf46a64219904b6b720883c91b4e9a1a5ecd8abb43d09d3ceb2ada56b4efd82bc6371da39836a28eaa1f8a8dcf2824ed9d0451"
  }
 },
 "agent_wallet": "4hijZx9hwAQncmL8LRda2VR7y8ZkhUn6twwEJkZiRNWXB7xoQH",
 "status": "Active",
 "registered_at": "2026-12-04T12:06:36.605+00:00"
}
```

`badge_valid` is still false, because the agent has no card yet. That is gate 2.

## Same identity: what is proven, and by whom

**What anyone can see**

| | Owner | Payment wallet | Testy Agent (unrelated identity) |
| --- | --- | --- | --- |
| Identity provider, as CCDExplorer shows it | Concordium testnet IP | Concordium testnet IP | Concordium testnet IP |
| Created / valid to | 2026-12 / 2036-12 | 2026-12 / 2036-12 | 2026-12 / 2036-12 |
| Committed attributes | the same five names | the same five names | the same five names |
| Credential ID | `a3227b83153a864b15068f309fd3205c2350347e6524b387d3ec3b3abc33e6eb5b40fdc70c7f657cf934293dd7afa478` | `af3f7b7fb256ccb7e2c4deca33f7b660bada6c3b696681a5de0227f266b881f7862046ac05ccc0546e766de6c3da502a` | `95dfeb6876bf0e84c7332d049286dad0f26cfd0cfe3df5cd5b3bb131475a457fe1b5d76fd62cbc33f21b073a7daa9275` |

- The wallet's credential has `ipIdentity: 0` and no revealed attributes. `owner-wallet-credential.json` is the exact credential we submitted, and its hash equals the finalized deployment transaction.
- **A matching identity provider does not mean a matching identity.** Testy Agent's account looks the same apart from its credential ID.
- The credential's commitments hide their contents by design, so comparing them shows nothing. We also did not read the owner account's commitments: that needs `GetAccountInfo` over gRPC, which is blocked here.
- The registry does publicly link the two accounts as owner and wallet, with both keys having signed. That shows shared consent, not a shared identity.

**What the owner's seed proves**

A credential ID is `g^(1 / (prfKey + credNumber))`, and the PRF key belongs to one identity. `16-gate1-check.mjs` tests this with plain curve arithmetic on the credential IDs read from chain:

- The seed is the one behind the issued owner identity (`idCredPub` matches).
- The owner account is credential 0 of that identity.
- The payment wallet is credential 1 of that identity.
- Control: Testy Agent's account is neither.

**Safe to say:** "The agent's wallet was opened from the same verified identity as its owner. We checked this with the owner's keys."

**Not safe to say:** "The broker can see on chain that both accounts belong to the same person." Showing a broker would need a proof from the holder (gate 7), which has not been built or tested for this.

## What 0 CCD does and does not give us

- With no CCD, the wallet can't pay a fee, so it can't send an ordinary transaction itself.
- **Nothing enforces the zero.** Anyone can send it CCD, and it could then pay its own fees.
- **Any sponsor can co-sign for it, not only our broker.** "Can't move without a sponsor's signature" is true while it holds 0 CCD. "Can't move without the broker" is not.
- No payment from this wallet has been tried yet. It holds nothing to send.

## Errors along the way

Neither of these touched the chain, and no transaction was rejected.

- `16-gate1-check.mjs` first tried to re-hash the credential with the SDK, which wants the proofs unserialised: `Error: Unable to get credential deployment details due to: invalid type: string "8c5e05…", expected struct IdOwnershipProofs`. The script now serialises the block item itself.
- `google-chrome --screenshot` never finished on CCDScan. Driving Chrome over its debug port worked. All three new links were then checked by eye: both transactions show SUCCESS with the costs above, and the wallet shows 0 CCD.

## Running it

```
npm ci
node 03-deploy-account.mjs owner-wallet owner 1   # stops if the account already exists
node 07-agent-wallet.mjs owner-wallet             # does not send again once recorded as successful
node 16-gate1-check.mjs                           # read-only; needs the secrets directory for section 2
```

- **Do not run `04-faucet.mjs owner-wallet`.** It would end the 0 CCD state.
- The wallet's secret file, `owner-wallet.json`, holds only its own signing key and not the owner's seed, so the agent can pay without being able to act as the owner. The key can be derived again from the owner's seed.
- `registry.mjs` now reads a fresh nonce just before signing and waits if another transaction from that account is pending. Two jobs that sign in the same instant could still collide.

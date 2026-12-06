# Agent #1741's card was edited after the revoke

Fri Dec 4, 2026. Agent #1741 is revoked for good, so its hosted card now says so. **The card pinned on chain is still the old one.** We did not re-pin or re-register.

| | New card (hosted only) | Old card (pinned on chain) |
| --- | --- | --- |
| `name` | `Agent 1741` | `Second Signature demo agent` |
| `active` | `false` | `true` |
| `description` | Revoked Concordium testnet agent, kept as a demo record. Not live. | Test agent on Concordium testnet that pays for services over x402. |
| SHA-256 | `016e90fb8ec768cc768955fa07cad850473a729acc94702eeb2531ef5585861e` | `a1fa8a40aa623a606f10c952be56a47cdeb46d9e96fc25c2a58b2846e17e39b0` |
| URL | [`.../raw/22b4d3c0c6286c909b290e425726460ee3ccc533/agent-card-1741.json`](https://gist.githubusercontent.com/yuviji/2654ca3ef764a2734fd05014b120ed51/raw/22b4d3c0c6286c909b290e425726460ee3ccc533/agent-card-1741.json) | [`.../raw/f92f5375e716c64a0b19d2c2227dc285568c70b1/agent-card-1741.json`](https://gist.githubusercontent.com/yuviji/2654ca3ef764a2734fd05014b120ed51/raw/f92f5375e716c64a0b19d2c2227dc285568c70b1/agent-card-1741.json) |

- **Gist history version of the edit:** `9a22755a94a22000ce5c973cd3547c75b24c5252`. This is not the id in the raw URL.
- **Use the new card's full URL above.** The plain `/raw/agent-card-1741.json` was still serving the old card when checked at 5:30 AM PT. It served the new one at 5:33 AM PT, but it is cached, so don't rely on it.
- **The pin still matches the old card.** At 5:33 AM PT the registry's `verify_agent_card` returned `match: true` for #1741, against the old URL and hash. That only means the old file is unchanged: `is_active` says `Revoked`.
- **#1735's card was not changed.** Its pin also still matches.
- **Records keep the old name.** `../gate5-hero-run.json`, `../gate5-hero-run.md` and `../agent-card/published/agent-card-1741.json` show what was live during the run.

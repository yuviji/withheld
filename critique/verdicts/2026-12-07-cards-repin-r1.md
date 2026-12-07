# Verdict: Withheld / Agent Card re-pin to the Vercel deploy (#52 option 2), round 1

- Date (America/Los_Angeles): Mon Dec 7, 2026, ~5:25 AM PT
- Grader: Claude critic (rubric in critique/)
- Sign-off: pending Simon
- Artifact and commit: branch `lead/cards` at `512681c` (`794a2cc`, `715ccab`, `512681c` on top of `origin/main` `2cded80`); `git diff origin/main`: STATE.md, app/agent-card/HOSTING-PLAN.md, app/agent-card/pin-hosted.mjs (new), published/agent-uri.txt, published/pin-hosted-2026-12-07.log (new), published/test-agents.json
- VERDICT: **PASS** (findings 1 to 6 below are non-blocking. Fix 1 and 2 before the repo goes public.)
- Checklist: 5/5 applicable = 100% (not a visual change; see "Anti-slop items")
- Band: SHIP
- Contest verdict: PLACE (unchanged. This removes a risk: every Active agent a judge can reach now gets `badge_valid: true` from Concordium's own checker. It adds no new depth.)

## Evidence (all observed by me on Dec 7, ~5:10 to 5:25 AM PT)

### 1. Live cards, pinned hashes, hosted badge check
`curl -s https://withheld-omega.vercel.app/cards/<id>.json | shasum -a 256`, each saved to a file first. Every request returned HTTP/2 200, `content-type: application/json; charset=utf-8`, `access-control-allow-origin: *` and `cache-control: public, max-age=300`. Every card is 2172 bytes.

| Agent | Badge | sha256 of served bytes | Logged pin | Hosted badge-check |
| --- | --- | --- | --- | --- |
| 1735 | `JyP9XeEWhYjc92bBNKjMS` | `1bb11f85…279e7d` | same | `agent_uri` = `/cards/1735.json`, `http_status` 200, `card_fetched` true, `hash_matches_on_chain` true, `badge_valid` true, `issues: []`, on-chain Active |
| 1799 | `JyP9U26JEmrW2MmEkefbm` | `7366fa61…4fe8f7` | same | the same for `/cards/1799.json`, `badge_valid` true, `issues: []`, Active |
| 1849 | `JyP9UxpNp4nuWbeM6VbBa` | `9acbaf9c…15de0a` | same | the same for `/cards/1849.json`, `badge_valid` true, `issues: []`, Active, owner `3wL5zaFz…tnY9Na` |

All 15 `checks` were true for each agent: `extension_conformant`, `verify_url_matches`, `owner_matches`, `contracts_match` and the rest.

### 1b. Transactions
Wallet proxy `GET /v0/submissionStatus/<hash>` on testnet:
- `59e358e0…2b4386`: `finalized`, `success`, cost 22344126 µCCD (22.344126 CCD, as logged), sender `462jsV8i…cqcQ4AZ`, `CIS-8004.setAgentURI` on `<12802,0>`. The parameter decodes to token `0x06c7` = 1735, URL `…/cards/1735.json`, hash `1bb11f85…`.
- `52614f91…0ce6c2`: `finalized`, `success`, 21.35851 CCD, token `0x0707` = 1799, `/cards/1799.json`, `7366fa61…`.
- `d5a635c3…c431a9`: `finalized`, `success`, 19.628439 CCD, sender `3wL5zaFz…tnY9Na` (owner2), token `0x0739` = 1849, `/cards/1849.json`, `9acbaf9c…`.
- All three `https://ccdexplorer.io/testnet/transaction/<hash>` pages return HTTP 200. I did not read the rendered explorer pages; the finality evidence is the proxy status above.

### 2. `/api/state`
`GET https://withheld-omega.vercel.app/api/state` → 200, `"live":true`, `"liveReason":null`, agents `1799` (`JyP9U26JEmrW2MmEkefbm`, status `Active`) and `1849` (`JyP9UxpNp4nuWbeM6VbBa`, status `Active`), `statusReadAt` `2026-12-07T13:20:47.757Z`.

### 3. Card content
I read `/cards/1735.json` in full and diffed it against 1799 and 1849. Only `name`, `url`, `tokenAddress`, `owner.account` (1849 only), `agentWallet`, `verifyUrl` and `agentId` differ. No personal names, no emails, no internal process words (no bot, critic, Simon, Farmer, gist or "spike"). The description uses the product name: "Withheld test agent on Concordium testnet. It pays shops over x402, and a shop co-signs once the agent’s owner has proved the one fact the shop needs." Owner and wallet are public testnet account addresses, which the badge extension requires.

Shape: `type` is `https://eips.ethereum.org/EIPS/eip-8004#registration-v1`, with `name`, `description`, `registrations: [{agentId, agentRegistry: "ccd:4221…:12802.0"}]`, `x402Support: true` and `active: true`. It also carries the A2A AgentCard fields (`url`, `version`, `capabilities.extensions[]`) with the Concordium badge extension. Concordium's checker reports `extension_conformant: true`. There is no `image`, and `services` is empty (see finding 6).

### 4. Script and secrets
- `pin-hosted.mjs` reads no key without `--submit`: `loadAccount(role)` is called only after `if (!submit) continue;`. I ran it in dry-run mode, under `nice -n 10`, for `owner 1735 1799` and `owner2 1849`. Each agent's `was` line now equals its `pin` line, each ended with "deploy would serve exactly these bytes" and then "dry run: nothing signed, nothing sent", exit 0.
- Before it signs, the script checks: the agent must be Active; the role's address must be the registry owner; the deploy's own `cardFor` must return byte-identical bytes; and the MCP-built payload must be on testnet, call `CIS-8004.setAgentURI` on `<12802,0>`, and have a `parameter_hex` equal to one it rebuilds itself. After submitting, it compares the submission id with the tx hash and waits for finality. This is good defensive code.
- Diff scan: nothing matched `seed|mnemonic|private|signkey|secret|BEGIN|xai-|token=|password` except the STATE secrets-path line, which was already there, and the usage comment "the owner's secret file". Every 64-hex string in the diff is one of the three tx hashes, a card sha256, or an old pin hash already in `test-agents.json`. No key material.
- All three commits are authored and committed as `Yuvraj Lakhotia <11yuviji@gmail.com>`, with no trailers.
- `nice -n 10 node --test app/judge/product.test.mjs`: 28 tests, 28 pass, 0 fail.

### 5. STATE / HOSTING-PLAN accuracy
- STATE line 56: hashes, tx prefixes and the log path match what I observed. "#1807 has no card pinned" is true: the badge-check gives `agent_uri: null` and `badge_valid: false`. "A revoked legacy agent's card stops being served (404)" is true: `/cards/1736.json` and `/cards/1741.json` both return 404. `cardFor` explains why: legacy agents have no wallet index, and a revoke clears `agent_wallet`, so no wallet is left to hash.
- The HOSTING-PLAN "Superseded" banner is accurate but incomplete (finding 3).

### Anti-slop items
Not applicable: S1 to S3, C2 (there is no frame), C4, T1 to T4, K1 to K3, L1 to L4, M1 to M3, A1 to A3, N1 to N3. There is no rendered surface. The cards are machine-read JSON.

Applicable, all YES:
- **C1 ◆**: every hash, tx, badge, URL and cost is real and consistent across the chain, the deploy, the log and STATE.
- **C3**: the agents are "Agent NNNN" from the registry, with no placeholders.
- **W1**: the card description uses the product's own nouns (x402, co-sign, "the one fact the shop needs").
- **W2**: no emoji, no sparkle.
- **W3**: plain and specific.

## Findings (by severity, each with the fix)

1. **The old gist's fate is not recorded where Yuvraj will see it before the flip (pre-public).** After this change, no Active agent pins the gist `2654ca3e…`. It is still named in about 20 repo files (`published/agent-card*.json`, `gist-id.txt`, `test-agents.json` rows 1737 to 1748, `pin-*.log`, `app/spike/registry-record.json`, `app/cosigner/fixtures/recorded.json` and others), and its URL sits on chain in the revoked agents' pins and in 1735's and 1799's earlier pins. CLAUDE.md says deleting it is Yuvraj's call, and its earlier revisions are the reason #52 exists. **Fix:** add one line to STATE "Before making this repo public": "Old card gist `2654ca3e…` is now used by no Active agent; its URL stays in the repo and on chain (revoked pins). Delete or keep: Yuvraj (#52)." Also comment on #52 (still OPEN) with the three txs and that question, then close #52 or leave it open only for that decision.
2. **STATE "Next" list numbering skips 3** (1, 2, 4, 5, 6) now that item 3 is removed. **Fix:** renumber. While editing, refresh the "Last updated" header (it still says ~4:45 AM PT, session 8).
3. **The HOSTING-PLAN banner omits #1849.** It says "#1735 and #1799 are pinned there". **Fix:** "#1735, #1799 and #1849 are pinned there".
4. **The pin log is part raw output, part hand summary, and does not say which.** The 1735/1799 block reads as script output. The #1849 block (`pin … sha256 …`, `tx … success`) and the "Production check" lines are condensed by hand. **Fix:** add a one-line note "# lines without leading spaces below are a summary, not script output", or paste the raw #1849 run.
5. **`--submit` spends about 20 CCD to re-pin an identical pin.** When `record.agent_uri === card.url && record.metadata_hash_hex === card.sha256`, the script still signs. **Fix:** in that case, print "already pinned, skipping" and `continue`. It is testnet CCD, but a careless re-run costs registry headroom (≈315 CCD is needed up front for each write).
6. **(Cosmetic, outside this diff) The card has no ERC-8004 `image`, and `services` is empty.** Concordium's checker accepts it, so this is not a defect. But a judge who opens a card sees an agent with no endpoint. **Fix (optional, later):** add a `services` entry pointing at the agent console or `/cards/<id>.json`. This changes every product card's hash, so only do it as a new `CARD_VERSIONS` entry for new agents. Never re-pin the three agents for this.

Also seen, no action: README line 79 says "Withheld serves each new agent's card at `/cards/<id>.json`". It is still true, and now older Active agents are served too. You could drop "new".

## What would raise the odds
1. Do findings 1 and 2 now. Both are one-line edits.
2. The contest bottleneck is still the voiced ≤3:00 submission video and the real Wallet-for-Web extension flow (STATE Next 2 and 4), not this.

## Escalation
Final gates on anything going to Yuvraj go to Simon via Farmer. Do not treat this file as Simon's sign-off.

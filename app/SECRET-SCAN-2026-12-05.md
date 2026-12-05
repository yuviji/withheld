# Secret scan, full git history (Dec 5, 2026)

Done by Bob on Dec 5, 2026, about 3:45 to 4:00 PM PT, before a possible public flip. The repo is still private. **Result: no real secret was found in any commit on any branch.** No seed, mnemonic, private key, API token, `.env` file, wallet key file or identity file has ever been committed. Two things that are not secrets still need a decision from Yuvraj: a work email in the metadata of two merge commits and of the Agent Card gist, and third-party pages saved under `design/`. Nothing was rewritten, deleted or force-pushed. Nothing was removed from the tree, because nothing secret is tracked at `HEAD`.

## What was scanned

- **Every ref**: all 16 branches on `origin` (fetched first), all local branches, and the local `refs/stash` (which is not on GitHub). 93 commits in all, 25 of them merges.
- **gitleaks 8.30.1** (release binary, checksum checked, in `/workspace/tools/dl-gitleaks/`): `gitleaks git --log-opts="--all" --redact`. It reported 67 commits scanned (it reads each commit's diff, so merges add nothing new) and 18 findings, all listed below.
- **trufflehog 3.100.1** (release binary, checksum checked, in `/workspace/tools/dl-trufflehog/`): `trufflehog git file://. --results=verified,unverified,unknown`. 750 chunks, **0 verified, 0 unverified**.
- **Cross-check against the real secrets.** Every string of 24 or more characters in the 16 files of the secrets folder (seeds, mnemonics, signing keys, identity requests, identity objects, the throwaway Ethereum and Solana keys) was searched for in the full tree of all 93 commits with `git grep -F`. Only public fields matched: account addresses, deployment and faucet transaction hashes, and credential ids (`credId`). These are all on chain already. **No `seedHex`, `mnemonic`, `signingKey`, `prfKey`, `idCredSecret` or external private key appears in any commit.**
- **Manual greps** over the trees of all 93 commits: `BEGIN … PRIVATE KEY` blocks (none), seed or key fields followed by a long literal (none), 12 to 24 lowercase words on one line in JSON, JS, text or env files (only English prose from saved design reference pages), `0x` plus 64 hex characters (none), GitHub, OpenAI, xAI, AWS and Google token shapes (none), and every e-mail address and commit author (see below).
- **Every path ever committed** (271) checked for `.env`, `*.pem`, `*.key`, `*-wallet.json`, `*.idreq.json`, `*.identity.json`, `secrets/`, `settings.local.json`, keystores. None. The only matches are code and docs with "wallet" in the name, and the two credential files below.

## gitleaks findings (all 18 are false positives)

All are the `generic-api-key` rule. Values are redacted here; the 64-hex values were matched to their owners by deriving each wallet's public key from its secret signing key.

| # | Commit | File (line) | What the value is | Real secret? |
| --- | --- | --- | --- | --- |
| 1 | `f5d109b` | `app/web/runs.jsonl` (5) | `agentKeyHex`: public key of the filming agent's wallet (`hero-wallet-5`, `20e828d2…`) | No, public key |
| 2 | `f5d109b` | `app/web/runs.jsonl` (5) | `brokerKeyHex`: public key of the sponsor/broker account (`da36f2be…`) | No, public key |
| 3 | `906baa6` | `app/web/runs.jsonl` (2) | `agentKeyHex`: public key of `owner-wallet` (`80ac04e5…`) | No, public key |
| 4 | `906baa6` | `app/web/runs.jsonl` (2) | `brokerKeyHex`: sponsor public key | No, public key |
| 5 | `b63adef` | `design/pitches/src/run.json` (14) | `agentKeyHex`: public key of `hero-wallet` (#1741's wallet, `b9066e0b…`) | No, public key |
| 6 | `b63adef` | `design/pitches/src/run.json` (15) | `brokerKeyHex`: sponsor public key | No, public key |
| 7 | `990db60` | `design/pitches/src/run.json` (13) | Placeholder `1122334455…` (draft slip) | No, made-up pattern |
| 8 | `990db60` | `design/pitches/src/run.json` (14) | Placeholder `1234567890…` (draft slip) | No, made-up pattern |
| 9 | `92e14bc` | `app/spike/hero-wallet-credential.json` (21) | `verifyKey`: public key of `hero-wallet` | No, public key |
| 10 | `a0c4cc8` | `app/agent-card/published/agent-card.json` (40) | `keyType`: the label `secp256k1-…` | No, a key-type name |
| 11 | `1902f5c` | `app/agent-card/sample/agent-card.json` (40) | `keyType`: the same label | No |
| 12 | `49117a9` | `app/spike/owner-wallet-credential.json` (21) | `verifyKey`: public key of `owner-wallet` | No, public key |
| 13 | `49117a9` | `app/spike/RESULTS-gate1.md` (37) | `token_address`: #1735's badge string `JyP9XeEW…` | No, public on chain |
| 14 | `49117a9` | `app/spike/RESULTS-gate1.md` (46) | `key_type`: key-type label | No |
| 15 | `8ae5ca1` | `app/spike/registry-record.json` (55) | `key_type`: key-type label | No |
| 16 | `8ae5ca1` | `app/spike/registry-record.json` (63) | `key_type`: key-type label | No |
| 17 | `8ae5ca1` | `app/spike/registry-record.json` (128) | `key_type`: key-type label | No |
| 18 | `8ae5ca1` | `app/spike/08-cis8-keys.mjs` (27) | `key_type: '…'` literal in code | No |

## The two tracked credential files

`app/spike/hero-wallet-credential.json` and `app/spike/owner-wallet-credential.json` are tracked (added in `92e14bc` and `49117a9`, before `.gitignore` got the `*credential*.json` pattern, which does not untrack them). **They hold no private key material.** Each is exactly the credential deployment that went on chain:

- `credId` (96 hex, the public credential registration id),
- `credentialPublicKeys`: one Ed25519 `verifyKey`, checked to be the public key of that wallet's secret signing key,
- `arData`: the identity's credential key encrypted to three anonymity revokers (`encIdCredPubShare`), which only they can open,
- `proofs`: the zero-knowledge proofs for the deployment,
- `policy` with `revealedAttributes: {}` (nothing about the person is revealed), `ipIdentity`, `revocationThreshold`, `deployTx`, `messageExpiry`.

All of it is public in the deployment transaction. Nothing depends on removing them, and nothing requires it, so they stay. The later wallets' `*-credential.json` files (`hero-wallet-2` to `-5`) are untracked, because `.gitignore` blocks the name.

## Not secrets, but Yuvraj must decide before the flip

1. **Work e-mail in two merge commits.** `a82e2b2` (merge of PR #21, Dec 4, 4:43 AM PT) and `6415653` (merge of PR #27, Dec 4, 4:49 AM PT) have a work address at the `x.ai` domain as author (committer `noreply@github.com`). Every other commit uses the GitHub noreply address. Both commits are on `main` and on most branches. Hiding them would need a history rewrite, which our rules forbid. If the repo goes public, the address is visible in `git log`. This also bears on the open question about the xAI agreement.
2. **The same work e-mail in the Agent Card gist.** The secret gist `2654ca3e…` holds the cards of #1735, #1737 to #1739, #1741, #1743, #1746 to #1748 and #1799. All 8 of its revisions (including the one added today for #1799) are authored with that work address. The gist's link is on a public chain, and anyone can `git clone` a gist, so the address is already readable. This answers open question 4. `HOSTING-PLAN.md` said to delete the gist if this happened, but deleting it now would break the badge of the two Active agents (#1735 and #1799). It was not touched.
3. **Saved third-party pages and screenshots.** `design/anti-slop-references/_src/*.html` are saved copies of other people's web pages. Two contain third-party e-mail addresses (`ideo.html`: a personal Gmail address; `laws.html`: the site author's address). `design/anti-slop-references/shots/` and `research/references/img/` hold screenshots of other products. Not secrets, but they are other people's content and personal data in a public repo.
4. **A rival's badge string.** `design/pitches/src/killswitch-wip.html` (parked, never exported) contains CipherHouse's badge string. Earlier handoffs say to remove it before the repo goes public.

Items 3 and 4 are under `design/`, which this job did not change.

## Commit authors

| Author e-mail | Commits |
| --- | --- |
| `67237118+yuviji@users.noreply.github.com` | 91 |
| work address at `x.ai` | 2 (the merges above) |

## To re-run

```
/workspace/tools/dl-gitleaks/gitleaks git --log-opts="--all" --redact .
/workspace/tools/dl-trufflehog/trufflehog git file://. --no-update
```

Run `git fetch origin` first so every remote branch is included. The secrets cross-check script was a one-off in `/tmp` and is not in the repo. It printed field names only, never values.

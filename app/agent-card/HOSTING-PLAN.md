# Hosting plan: Agent Card for agent #1735 (gate 2)

**Superseded (Dec 7, 2026):** the gist plan below is not used. Agent Cards are served by the Vercel deploy at `/cards/<id>.json` (issue #52, option 2), and #1735, #1799 and #1849 are pinned there (`published/pin-hosted-2026-12-07.log`, `pin-hosted.mjs`).

**Status (Fri Dec 4, 2026): ready, waiting for Yuvraj's approval. Nothing has been published, and nothing has been pinned on chain.** `badge_valid` is still `false`, because the agent has no card.

**The decision for Yuvraj:** option A is faster, but it ties the GitHub name `yuviji` to our testnet accounts for good. Option B avoids that and needs a hosting account.

**Recommendation:** option A, if being publicly linked to this entry is fine. The event needs a public repo at submission, so if that repo lives under `yuviji`, the link will exist anyway. If you want to stay unlinked until Dec 9, choose option B.

## Do gate 1 first

The card contains the agent's payment wallet. Today that is still `3MLMk6xCExUNV3NpXVNxiBQXKftTMEzPUnGbctbU3FtoCHEAG4`, the wallet gate 1 replaces. `build-card.mjs` reads the wallet live, so run the sequence below **after** gate 1.

Also settle the agent's name first. The card says "Second Signature test agent" and Jony's draft hero says "Murmeli". To change it, edit `NAME` in `card.mjs`.

If the wallet or name changes later, rebuild, upload and pin again. The public badge check lists no wallet check, so it would probably stay green with an old wallet in the card.

## Option A: secret gist

| URL | Shape | Used for |
| --- | --- | --- |
| Plain raw URL | `https://gist.githubusercontent.com/yuviji/<GIST_ID>/raw/agent-card.json` | The `url` field inside the card |
| Pinned raw URL | `https://gist.githubusercontent.com/yuviji/<GIST_ID>/raw/<40-HEX-SHA>/agent-card.json` | `agent_uri` on chain |

- **"Secret" only means unlisted.** Anyone with the link can read it without logging in. Our link goes on a public chain and into the public registry index, so treat the gist as public.
- **Use the pinned URL on chain.** The plain URL always serves the newest version, so one careless edit would break the badge. The pinned URL keeps serving the same bytes until the gist is deleted.
- **The 40 characters** are the file's Git blob hash when you take the URL from GitHub's `raw_url` field. A gist revision (commit) hash works in the same place. We saw both in live cards.
- **Why the card holds the plain URL:** the pinned URL depends on the card's bytes, so the card can't contain it. `build-card.mjs` refuses a pinned URL.

**Evidence that this works.** Read-only checks of other teams' testnet agents today:

| Agent | `agent_uri` on chain | `url` in card | Badge check |
| --- | --- | --- | --- |
| #1566 | pinned, secret gist | plain | `badge_valid: true`, no issues |
| #1706 | plain | plain | `badge_valid: true`, no issues |
| #1484 | plain | plain | `false`: the served card no longer matches the hash on chain |

Gists are served as `text/plain` with a 5-minute cache. The checker accepts that.

## Option B: minimal static host

One file on a static host with a neutral project name, for example `https://<neutral-name>.pages.dev/1735/v1/agent-card.json`.

- **Good:** no GitHub name in the URL.
- **Costs:** someone has to create or choose a hosting account. We have not tested any host.
- **Rules:** HTTPS, HTTP 200, no redirect, no login, and the file served byte for byte. Never overwrite a version. Put changes at `/v2/` and pin again.
- GitHub Pages under `yuviji` would show the same name as option A, so it gains nothing.

After uploading, the card URL and `agent_uri` are the same address, and steps 2, 4 and 5 below are unchanged.

## Everything that becomes public

**1. In the card.** Full sample: `sample/agent-card.json`.

| Field | Value | Already public on chain? |
| --- | --- | --- |
| `type` | ERC-8004 registration URI | generic |
| `name` | `Second Signature test agent` | **new** |
| `description` | `Test agent on Concordium testnet that pays for services over x402.` | **new** |
| `url` | the plain card URL, which contains `yuviji` in option A | **new** |
| `version` | `1.0.0` | generic |
| `defaultInputModes`, `defaultOutputModes` | `text/markdown`, `application/json` (set by the tool) | generic |
| `authentication.schemes`, `skills`, `services`, `supportedInterfaces` | empty lists | generic |
| `capabilities.streaming`, `.pushNotifications` | `false` | generic |
| `x402Support`, `active` | `true` | **new** |
| `registrations[0].agentId`, `.agentRegistry` | `1735`, testnet contract `12802.0` | yes |
| Badge extension `uri`, `description`, `required` | standard text, `false` | generic |
| Badge `params.tokenAddress` | `JyP9XeEWhYjc92bBNKjMS` with the testnet id | yes |
| Badge `params.owner.account` | owner account `462jsV8i…` | yes |
| Badge `params.agentWallet` | the agent's current wallet | yes |
| Badge `params.contracts.cis8004`, `.cis8` | testnet registries `12802.0` and `12801.0` | yes |
| Badge `params.externalReference` (`kind`, `namespace`, `keyType`, `publicKey`, `contractAddress`) | the test Ethereum public key linked through CIS-8 | yes |
| Badge `params.verify`, `params.verification` (`service`, `verifyUrl`, `mcp`, `docs`) | standard text and links, with our badge in `verifyUrl` | yes |

The card has no person's name, email, code or repo link. No person field is required, so the alias "Yuv L" is not used.

**2. On chain, permanently:** the `agent_uri`, the card's SHA-256, the owner account as sender, the time and the fee. The URI can be replaced later, but the old one stays in the chain's history.

**3. On GitHub (option A only):**
- the `yuviji` profile as the gist's owner, the gist id and its timestamps
- every revision, which here means an empty `{}` and then the card
- **not checked:** whether a gist's Git history shows the account's email address. Before step 3, clone the gist and run `git log --format='%an %ae'`. At that point it holds only `{}` and nobody has the link. If a private email shows, delete the gist and stop.

**4. What people can work out.** Option A links `yuviji` to the owner account. That leads to everything the account has done: agents #1735 and #1736, the CIS-8 links, and the x402 test payments with the agent and sponsor accounts.

## The command sequence, after approval

**Not run yet.** The builder and the checks before signing were tested against a server on `127.0.0.1`. The `gh` commands, the real transaction and the wait for `badge_valid` have never been run.

Run it from `app/agent-card/`. It needs Node 24, `npm ci` done in `app/spike/`, `gh` logged in as `yuviji`, and the secrets folder.

```bash
set -euo pipefail
mkdir -p published

# 1. Create a secret gist holding only {}, to learn its id. THIS IS THE FIRST PUBLIC STEP.
GIST_ID=$(gh api gists -F public=false -f 'files[agent-card.json][content]={}' --jq .id)
CARD_URL="https://gist.githubusercontent.com/yuviji/$GIST_ID/raw/agent-card.json"

# 2. Build the final card for that URL.
node build-card.mjs "$CARD_URL" published/agent-card.json
HASH=$(sha256sum published/agent-card.json | cut -d' ' -f1)

# Stop here for the email check in section 3 above.

# 3. Upload the card and take the pinned URL from GitHub's reply.
AGENT_URI=$(gh api -X PATCH "gists/$GIST_ID" -F 'files[agent-card.json][content]=@published/agent-card.json' \
  --jq '.files["agent-card.json"].raw_url')
echo "$AGENT_URI"   # must contain /raw/<40 hex characters>/

# 4. Dry run: fetches the served card, checks hash, contents and payload. Signs and sends nothing.
node pin-card.mjs "$AGENT_URI" "$HASH"

# 5. Pin it on chain and wait for badge_valid. PERMANENT.
node pin-card.mjs "$AGENT_URI" "$HASH" --submit
```

**Pass mark for gate 2:** step 5 ends with `badge_valid: true`, and the line above it shows `issues` as an empty list. Then commit `published/agent-card.json` and write the printed timings into `STATE.md`.

**If something fails**
- **Step 4 says the bytes don't match:** GitHub changed the file. Don't pin. Compare with `curl -s "$AGENT_URI" | cmp - published/agent-card.json`.
- **Step 5 stops after the transaction hash is printed:** run step 5 again. If the pin landed, it skips sending and only polls. If the transaction is still in flight, it refuses to send a second one.
- **Undo before step 5:** `gh gist delete "$GIST_ID"`. After step 5, deleting the gist breaks the badge.

## Known gaps in the card

- **No `image`.** The docs list it. It would need a second public file. Cards without one may look plain in NFT viewers.
- **Empty `supportedInterfaces` and `services`.** The agent has no public A2A or MCP endpoint, and the card doesn't pretend otherwise. A strict A2A v1.0 validator may reject the empty list. Add entries when an endpoint exists, then pin again.
- **`x402Support: true`** means this agent pays over x402, which it has done on testnet. It does not sell anything.
- **`verifyUrl`** uses `/v1/badge-check/`, an alias of `/v1/check-badge/`. The official tool writes it that way.

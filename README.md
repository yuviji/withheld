# Withheld

**An AI agent buys for you. Each shop learns the one fact it needs, never your name.**

A shop that sells wine needs to know the buyer is 21 or older. Withheld lets an AI agent pay such a shop over x402 on Concordium: the agent's owner proves that one fact with a Concordium ID proof (zero-knowledge, over attributes an identity provider signed), and the shop's own key co-signs the payment only when the proof comes from the agent's registered owner, the Agent Registry shows the agent Active, and the money comes from the agent's registered wallet. The shop's line then reads "21 or older. Name withheld."

**Try it:** https://withheld-omega.vercel.app (Concordium testnet, demo shop, fictional test identities). The full product (owner app, shop checkout, agent console, shop middleware) is being built on this deploy. Until it lands, the page runs the wine-shop payment and a refused proof on Concordium testnet, and shows recorded runs whenever live runs are paused.

The slips below are the earlier proof that started the project: a deposit check run on December 4, 2026.

![A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” Footer: “Concordium testnet. Demo broker.”](design/readme/hero.png)

![The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: “Deposit received.” and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.](design/readme/screen-01.png)

Both slips come from one completed testnet run on December 4, 2026. The refused deposit is shown first. The accepted one came one payment earlier, before the owner revoked the agent. The registry shows Revoked for Agent 1741, so the second slip records a past payment, not the agent's current status.

![An animated pink deposit slip for CCD 1.00, headed “The AI signed. The broker didn't.” Blue ink writes the AI agent's signature above Agent 1741, beside an empty dotted circle labelled “Concordium badge”. The broker's line stays empty, and three lines appear under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” The view slides to the same slip one payment earlier, headed “One payment earlier, both signed.” The AI agent signs, then the broker signs, the official badge fills the circle, “Deposit received.” and the transaction hash appear, and the receipt fills in with Agent 1741 and Demo broker.](design/readme/teaser.gif)

## The earlier proof: a deposit check (Dec 4–5)

When an AI agent pays a deposit, the broker needs to know that the agent is still authorised and that the money comes from the right wallet. Our demo broker checks both in Concordium's Agent Registry before the broker adds its signature. **The broker co-signs only if this agent is still Active and the payer is that agent's own registered wallet. Proven on testnet for one agent with one wallet.** If the owner revokes the agent, the broker refuses its next deposit.

> **Status of `app/web` (Dec 5, 2026):** the whole loop works on Concordium testnet with real transactions. A local one-page app in [`app/web/`](app/web/) shows an agent's registry status, sends a real deposit to our broker, and has the owner's revoke step. It runs on localhost only and is **not deployed**. Through the app, deposits from two agents were accepted and co-signed on testnet, and an agent that was already revoked was refused. **The owner's revoke step has not yet been run live in the app.** It is kept for the filmed take with agent #1799, which the registry shows as Active today. The revoke-then-refuse sequence itself has run on testnet many times through the scripts in `app/spike/`, as listed below.

### How a deposit works

1. **Ask.** The agent asks to make a deposit. The broker answers `402 Payment Required` with its x402 payment terms.
2. **Sign.** The agent signs a payment to the broker's account and sends it to the broker.
3. **Check.** The broker reads the registry live. The agent must be Active, and the payer must be its registered wallet. The agent's owner must be the client on file, and its Agent Card file must match the hash on chain.
4. **Co-sign or refuse.** The broker repeats the checks just before signing. If they all pass, it signs, pays the network fee and submits the payment. If any check fails, it answers `403`, doesn't sign and submits nothing.

### What ran on testnet

The slips show these three steps, with real transactions and Concordium's hosted registry. The broker is our own demo broker, running on localhost.

| Step | Result | On chain |
| --- | --- | --- |
| Agent 1741 deposits 1 CCD from its own registered wallet | Accepted. The broker co-signed and paid the fee | [`fd81ab73…fe5e6`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6) |
| The agent signs its next deposit, then its owner revokes it | Registry status is Revoked | [`22526a69…a65f8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8) |
| The signed deposit reaches the broker | Refused. The broker didn't sign | No transaction |

In an [earlier test](app/spike/RESULTS-gates45.md), a different wallet tried to pay for another of our agents. The broker refused that too.

We timed the refusal in three later runs, on the current broker and with three new agents. It took about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs). Every time is in [`RESULTS-retiming.md`](app/spike/RESULTS-retiming.md).

Since the shared-wallet fix, every accepted deposit carries the agent id and a one-time reference in its on-chain memo, for example [`6203aa1e…d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc) (agent 1735) and [`38050793…279f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=38050793df7542797894f8251ffe55eaf38fd97e6a6f007bc6b788ba7074279f) (agent 1799, sent through the one-page app). The slips above come from an earlier run, before the memo existed.

**Limits**

- The check protects only a broker that runs it. It doesn't freeze the agent's wallet, which can still send its CCD elsewhere.
- The deposit lands in the broker's account. Crediting a client isn't built.
- Our broker refuses a payment wallet that more than one Active agent shares. The registry and the contract still allow it. Record: [`RESULTS-wallet-binding.md`](app/spike/RESULTS-wallet-binding.md).
- All payments so far are in test CCD. Token payments are not built yet.
- Our broker is a local demo process. It is not a hosted service, and no real broker runs it.

## Concordium pieces it uses

| Piece | How it is used |
| --- | --- |
| Concordium identity | The owner, agent and broker accounts come from identities issued by Concordium's Test Identity Provider (fictional attributes, nothing revealed on chain). The agents' payment wallets are further accounts opened from the owner's own identity. |
| Agent Registry (CIS-8004) | Agents are registered, given a payment wallet and revoked on the testnet registry. Our broker reads status, owner and wallet live through Concordium's hosted registry MCP server before every co-signature. |
| ERC-8004 Agent Card and the Verified by Concordium badge | Our agents have hosted Agent Cards whose SHA-256 is pinned on chain. Our broker checks that the card still matches its pin, and the public badge check reports `badge_valid: true` for the Active agents. |
| x402 with a sponsored fee | The agent signs an x402 payment. Our broker adds the sponsor signature and pays the network fee, so the agent's wallet pays only the deposit. |
| CIS-8 | A throwaway Ethereum key is linked to the owner account and attached to agent 1735. |

## Check it yourself, without keys

Agent status comes from the hosted registry, so anyone can read it:

```
curl https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9XeEWhYjc92bBNKjMS   # agent 1735: Active, badge_valid true
curl https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9U26JEmrW2MmEkefbm   # agent 1799: Active and badge_valid true on Dec 5, before the filmed revoke
curl https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9XkoQHhjB7n1rU8zeW   # agent 1741: the registry shows Revoked
```

Gate on `on_chain.status` (or `checks.status_active`): the check answers HTTP 200 for a revoked agent too. Every transaction above links to CCDScan on testnet.

## Run it

You need Node 22 and npm. From a clean clone, without any keys:

```
git clone https://github.com/yuviji/trusted-agents.git
cd trusted-agents/app/spike && npm ci
cd ../web && node --test                         # 16 route, page and slip tests; stand-ins for the testnet, spends nothing
cd ../agent-card && node --test serve.test.mjs   # 7 Agent Card tests
```

Both suites passed from a fresh clone on Dec 5, 2026.

**Live on testnet** you need testnet accounts whose keys stay outside the repo, in a folder named by `SPIKE_SECRETS` (without it, the scripts use our build machine's folder; see `app/spike/lib.mjs`). With our accounts in that folder:

```
cd app/spike && node --test 20-broker.test.mjs              # 15 broker refusal tests; reads the real registry, signs and sends nothing
cd ../web && AGENT_ID=1799 WALLET_ROLE=hero-wallet-5 node server.mjs   # http://127.0.0.1:4420
```

The page starts our broker on port 4410 itself. Its controls and records are described in [`app/web/README.md`](app/web/README.md).

To use your own accounts instead, the spike scripts create them, one step each: `01-identity-request.mjs`, `01b-issue-identity.mjs`, `02-fetch-identity.mjs`, `03-deploy-account.mjs` and `04-faucet.mjs` for the `owner` and `sponsor` roles; then a wallet from the owner's identity (`03-deploy-account.mjs <wallet> owner <n>`, `17-fund-wallet.mjs`), an agent (`06-register-agent.mjs`, `07-agent-wallet.mjs`), and a hosted, pinned card (`app/agent-card/HOSTING-PLAN.md`). `app/agent-card/card.mjs` names our owner account, so change `OWNER` there first. We have not run this from-scratch path on another machine.

## Path to production

- **Pay in a token, not CCD.** Add token payments to the x402 adapter (`app/spike/x402-https.mjs`), with the same memo inside the transfer, and use a wallet that holds no CCD.
- **Prove the broker's own-customer fact the way the wine shop proves 21 or older.** Today the demo broker compares the owner account with its client on file.
- **Run the broker as a service.** Hosted, with the sponsor key in managed key storage, the checks next to the key as they are now, and crediting a client account after each deposit.
- **Mainnet.** The same calls against the mainnet registry and an identity provider with real checks.

## How it was built

The demo video's voice is Yuvraj's own. Sponsor calls on the demo path are real testnet calls, not mocks.

## What's in the repo

| Folder | What it holds |
| --- | --- |
| [`app/`](app/) | The testnet scripts, including the demo broker, the records of each run, the local one-page app in [`app/web/`](app/web/) (not deployed), and a [secret scan](app/SECRET-SCAN-2026-12-05.md) of the full history |
| [`design/readme/`](design/readme/) | The two images above, with their [order, alt text and conditions of use](design/readme/MANIFEST.md) |
| [`design/approved/`](design/approved/) | The same slips at full resolution, plus two crops of the refused one. All passed design review on December 4, 2026. |
| [`design/`](design/) | Design sources, Concordium's brand kit, references and rejected mocks. Only the two folders above hold approved images. |
| [`critique/`](critique/) | The design and strategy reviews that set the current direction |
| [`research/`](research/) | The event brief, source pages and reference notes |
| [`archive/`](archive/) | An older checkout, kept for the record |

## The event

We're building this for the Concordium Trusted Agents Hackathon, run by Encode Club. Submissions are due Wednesday, December 9, 2026, 3:59 PM PT.

- [Concordium's announcement](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club)
- [Encode Club's programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon)

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

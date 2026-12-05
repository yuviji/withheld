# Same Hands

**A deposit check for brokers whose clients pay through AI agents.**

![A pink Swiss deposit slip for CCD 1.00. The AI agent's line is signed in blue ink, labelled Agent 1741, badge JyP9XkoQHhjB7n1rU8zeW. The broker's line is empty. Under it: “Owner revoked this agent at 14:03 CET. The broker checked and did not sign. No transaction.” Footer: “Concordium testnet. Demo broker.”](design/readme/hero.png)

![The same slip after the deposit was accepted, one payment earlier in the same run. Both lines are signed in blue ink. Under the broker: “Deposit received.” and the transaction hash fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6. The official badge is in the stub. This image is shown only after the refused hero, never on its own.](design/readme/screen-01.png)

Both slips come from one completed testnet run on December 4, 2026. The refused deposit is shown first. The accepted one came one payment earlier, before the owner revoked the agent. The registry shows Revoked for Agent 1741, so the second slip records a past payment, not the agent's current status.

<!-- TODO(teaser): design/readme/teaser.gif is pending the reel and is not in the repo yet.
     Add it here, after screen-01.png, once it has passed design review and is listed with alt text in design/readme/MANIFEST.md.
     Use a relative path. Do not add an image tag before the file is committed. -->

## What it does

When an AI agent pays a deposit, the broker needs to know that the agent is still authorised and that the money comes from the right wallet. Same Hands checks both in Concordium's Agent Registry before the broker adds its signature. **The broker co-signs only if this agent is still Active and the payer is that agent's own registered wallet. Proven on testnet for one agent with one wallet.** If the owner revokes the agent, the broker refuses its next deposit.

> **Status: the loop works on Concordium testnet. A local one-page app in [`app/web/`](app/web/) shows the agent's registry status, sends a real deposit to our broker, and has the owner's revoke step. It runs on localhost only and is not deployed. Through the app, one deposit was accepted on testnet and an agent that was already revoked was refused. The revoke step has not been run live in the app yet.** This repo is private and stays private until Yuvraj approves making it public. The Devpost submission, any post on X and the demo video need Yuvraj's OK too, before anything goes out.

## How a deposit works

1. **Ask.** The agent asks to make a deposit. The broker answers `402 Payment Required` with its x402 payment terms.
2. **Sign.** The agent signs a payment to the broker's account and sends it to the broker.
3. **Check.** The broker reads the registry live. The agent must be Active, and the payer must be its registered wallet. The agent's owner must be the client on file, and its Agent Card file must match the hash on chain.
4. **Co-sign or refuse.** The broker repeats the checks just before signing. If they all pass, it signs, pays the network fee and submits the payment. If any check fails, it answers `403`, doesn't sign and submits nothing.

## What ran on testnet

The slips show these three steps, with real transactions and Concordium's hosted registry. The broker is our own demo broker, running on localhost.

| Step | Result | On chain |
| --- | --- | --- |
| Agent 1741 deposits 1 CCD from its own registered wallet | Accepted. The broker co-signed and paid the fee | [`fd81ab73…fe5e6`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6) |
| The agent signs its next deposit, then its owner revokes it | Registry status is Revoked | [`22526a69…a65f8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8) |
| The signed deposit reaches the broker | Refused. The broker didn't sign | No transaction |

In an [earlier test](app/spike/RESULTS-gates45.md), a different wallet tried to pay for another of our agents. The broker refused that too.

We timed the refusal in three later runs, on the current broker and with three new agents. It took about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs). Every time is in [`RESULTS-retiming.md`](app/spike/RESULTS-retiming.md).

The accepted deposit in the later shared-wallet test writes the agent id in the on-chain memo (transaction [`6203aa1e…d0dc`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=6203aa1e7f7c67e48a7b1076c84d36292c72bf68c011cd24e11da7c042e6d0dc)). Capture that memo once in the video from the CCDScan transaction page, or from the wallet-proxy status. The slip frames above are from an earlier run that did not include this memo.

**Limits**

- The check protects only a broker that runs it. It doesn't freeze the agent's wallet, which can still send its CCD elsewhere.
- The deposit lands in the broker's account. Crediting a client isn't built.
- Our broker refuses a payment wallet that more than one Active agent shares. The registry and the contract still allow it. Record: [`RESULTS-wallet-binding.md`](app/spike/RESULTS-wallet-binding.md).
- All payments so far are in test CCD.

## What's in the repo

| Folder | What it holds |
| --- | --- |
| [`app/`](app/) | The testnet scripts, including the demo broker, the records of each run, and the local one-page app in [`app/web/`](app/web/) (not deployed) |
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
- [Our disclosure notes](DISCLOSURE.md)

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

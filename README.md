# Trusted Agents

**The broker co-signs only if this agent is still Active and the payer is that agent's own registered wallet. Proven on testnet for one agent with one wallet.**

<!-- TODO(hero): add the Simon-approved anti-slop hero once Jony lands it in design/approved/ and confirms it.
     Do not use design/pitches/trusted-agents.png (DESIGN GATE: FAIL) or other old mocks.
     Commit the file to design/approved/ and reference it with a relative path. Never hotlink. -->

> **Status: the broker loop is proven on Concordium testnet. The app and its UI are not built yet.** What runs today is a set of scripts in [`app/spike/`](app/spike/), with the broker on localhost, paying in test CCD. This repo is private and stays private until Yuvraj approves making it public.

Trusted Agents is a check a broker runs before it takes a payment from an AI agent. The agent is listed in Concordium's Agent Registry (CIS-8004) with its owner and its payment wallet. The agent signs the payment, and the broker adds the second signature only after reading the registry. Without that signature, the payment is never sent. We're building it for the Concordium Trusted Agents Hackathon (Encode Club), due Wednesday, December 9, 2026, 3:59 PM PT.

## How it works

1. **Ask.** The agent asks the broker to take a deposit. The broker answers `402 Payment Required` with its terms: 1 CCD, paid to the broker's account.
2. **Sign.** The agent signs the payment from its registered wallet.
3. **Check.** The broker checks that the agent is Active and that the payer is that agent's own registered wallet. It also checks the owner, the agent's card, that no other Active agent uses the wallet, and that the signed payment names this agent.
4. **Co-sign.** If every check passes, the broker signs, pays the network fee and submits the payment. If any check fails, it answers `403` and doesn't sign.

Once the owner revokes the agent, the broker refuses its next deposit.

## What we've proven

These are real testnet transactions and calls to Concordium's hosted registry.

| Test | Result | Record |
| --- | --- | --- |
| Agent #1741 deposits from its own wallet, its owner revokes it, and it tries again | First accepted, second refused | [`gate5-hero-run.md`](app/gate5-hero-run.md) |
| A different wallet pays in agent #1735's name | Refused | [`RESULTS-gates45.md`](app/spike/RESULTS-gates45.md) |
| Two Active agents share one wallet | Both refused. After one was revoked, the other's deposit was accepted | [`RESULTS-wallet-binding.md`](app/spike/RESULTS-wallet-binding.md) |

**Limits**

- The first two tests ran before we added the last two checks, on the shared wallet and the named agent. We haven't repeated them live since.
- The check works only where a broker runs it. It doesn't freeze the agent's wallet or cap its spending.
- Payments are in test CCD only.

## Key screens

No screens yet. They go here once they pass design review.

<!-- TODO(screens): add approved screens from design/approved/, using relative paths.
     Do not add image tags until the files are committed. Do not use old mocks, brand assets or reference photos. -->

<!-- TODO(teaser): add a short GIF or video of one deposit accepted, then the next one refused after the revoke.
     Nothing has been recorded. Record it from the working testnet flow, commit it, and use a relative path. -->

## What's in the repo

| Folder | What it holds |
| --- | --- |
| [`research/`](research/) | The event brief, source pages and reference notes |
| [`design/`](design/) | Concordium's brand kit, references and early mocks. The early mocks were rejected and don't show the product. |
| [`design/approved/`](design/approved/) | Renders that passed design review. Empty for now. |
| [`critique/`](critique/) | The design and strategy review that set the current direction |
| [`app/`](app/) | The testnet scripts, the agents' cards and the test records. The app will go here too. |

## The event

- [Concordium's announcement](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club)
- [Encode Club's programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon)
- [Our disclosure notes](DISCLOSURE.md)

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

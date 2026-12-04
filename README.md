# Trusted Agents

**Pull the badge, and every service stops taking your agent's money.**

<!-- TODO(hero): add the Simon-approved anti-slop hero once Jony lands it in design/approved/ and confirms it.
     Do not use design/pitches/trusted-agents.png (DESIGN GATE: FAIL) or other old mocks.
     Commit the file to design/approved/ and reference it with a relative path. Never hotlink. -->

> **Status: design stage. The app is not built yet.** Everything below describes what we intend to build, and nothing here runs today. This repo is private and stays private until Yuvraj approves making it public.

Trusted Agents is an agent passport with a kill switch. A person verifies once with a Concordium identity provider, and their AI agent carries a Verified by Concordium badge, backed by an entry in Concordium's Agent Registry (CIS-8004). Services can see that an accountable person stands behind the agent, but not who that person is. If the agent goes wrong, its owner holds Revoke: the badge flips to revoked, and the next service that checks it refuses the agent's payment. We're designing it for the Concordium Trusted Agents Hackathon (Encode Club), due Wednesday, December 9, 2026, 3:59 PM PT.

## The demo we're building toward

All of it is meant to run on Concordium testnet, with real calls to Concordium's services.

1. **Prove.** A service asks for an age or country check. The owner answers with a zero-knowledge proof, and their name stays private.
2. **Pay.** The agent calls a paid API. The service answers `402 Payment Required`, checks the badge, takes an x402 payment, and returns the data.
3. **Revoke.** The owner holds Revoke. That writes the agent's revoked status to the registry, and it can't be undone.
4. **Refuse.** The agent makes the same call again. The service checks the badge, sees it's revoked, and turns the payment away.

The switch works wherever a service checks the badge. It doesn't freeze the agent's wallet or cap its spending.

## Key screens

No screens yet. They go here once they pass design review.

<!-- TODO(screens): add 3 to 5 approved screens from design/approved/, using relative paths.
     Intended screens, placeholders only. None of these is approved:
       1. Live x402 stream, with the badge check visible on each paid call
       2. Hold to revoke, on the owner's phone
       3. The next call refused
       4. The badge flipped to revoked
       5. Optional: the age/country proof, showing what was asked, shown and withheld
     Do not add image tags until the files are committed. Do not use old mocks, brand assets or reference photos. -->

<!-- TODO(teaser): add a short GIF or video of the revoke moment: paid call, hold Revoke, refused call.
     Nothing has been recorded. Record it from the working testnet flow, commit it, and use a relative path. -->

## What's in the repo

| Folder | What it holds |
| --- | --- |
| [`research/`](research/) | The event brief, source pages and reference notes |
| [`design/`](design/) | Concordium's brand kit, references and early mocks. The early mocks were rejected and don't show the product. |
| [`design/approved/`](design/approved/) | Renders that passed design review. Empty for now. |
| [`critique/`](critique/) | The design and strategy review that set the current direction |
| [`app/`](app/) | Where the app will go |

## The event

- [Concordium's announcement](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club)
- [Encode Club's programme page](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon)
- [Our disclosure notes](DISCLOSURE.md)

This is a hackathon entry. Concordium and Encode Club haven't endorsed it.

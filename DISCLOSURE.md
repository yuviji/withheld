# Disclosure: AI use, prior work and third-party material (Same Hands)

Draft for Yuvraj to review before submission. Lines marked `TODO (Yuvraj):` need his confirmation.

Neither the Concordium announcement nor the Encode programme page's FAQ (quoted in our Dec 4 brief; our saved copy of the page holds only its title) sets rules on AI use or prior work. The announcement asks for a testnet build in the Nov 19 to Dec 9, 2026 window. We have not read the programme's terms and conditions.

- TODO (Yuvraj): read the programme's terms and conditions when you sign in, and check this file against them.

## AI use

- Most of the implementation, design, critique and research in this repo was done by Claude Code (Anthropic), run as several agents with separate roles: builder, designer, critic and research. Yuvraj Lakhotia directed the work: he chose the name, gives a verdict on each concept reel before a new scope is built (some still await his answer), and reviews milestones. Individual merges were gated by an AI critic and the tests. He did not write most of the code or copy by hand.
- Approval reels made for internal review used a text-to-speech voice (Kokoro, run locally). The submission video's voiceover will be Yuvraj's own voice, with no AI or TTS voice.
- Whisper (speech-to-text) was used to check the reels' voiceover against the script.
- TODO (Yuvraj): confirm this list is complete (any other AI tool used for code, images, copy or audio). An earlier draft also named Grok-based team bots; say whether any of them did work in this repo.

## Prior work

- This repo's first commit is `4727468`, Dec 4, 2026, 03:29 PT. Every commit from there to the submission head was made inside the build window. No application code predates the repo.
- `archive/concordium-trusted-agents-checkout/` holds the earlier design checkout for this project. Its history (`HISTORY.txt`) runs from `401e7f3` to `61ad155`, Dec 4, 2026, 03:20 PT, also inside the window. Its one design file, `hero-v0-reference.html`, is a rejected first hero kept as a before/after reference.
- On Dec 4 the project copied in material from shared folders outside the repo (listed in `MATERIAL.md`): the event brief and research notes, reference images, a first critique, and a library of design reference pages (`design/anti-slop-references/`). The library is a shared design reference used across projects, not project work. The commits that copied it in (`1ad5957`, `cdd1b17`, Dec 4, 03:30 to 03:39 PT) show it existed by then; those folders have no version history, so when each piece was first made is not recorded. The pre-repo pitch mocks `design/pitch-mock-script.js` and `design/pitch-mock-screenshot.png` came in the same way, as did the rejected first hero, added in `cdd1b17` as `design/pitches/trusted-agents-before.png` and re-saved as `design/pitches/hero-v1-rejected.png` in `990db60`.
- `design/brand/` is Concordium's official brand kit (logo and badge), used as-is. It is Concordium's asset, not ours.
- TODO (Yuvraj): confirm nothing in the repo was made before Nov 19, 2026.
- TODO (Yuvraj): confirm the employer side-project agreement.

## Third-party material

- Saved reference pages and screenshots of other products under `design/anti-slop-references/` and `research/references/`, plus saved Concordium docs pages and other teams' public READMEs under `research/scope-v3-sources/raw/`. These are reference only, not our work. Other people's email addresses have been removed from the current files.
- Open-source dependencies in `app/spike/package.json`: `@concordium/web-sdk`, `@x402/concordium`, `@x402/core`, `@noble/curves`, `@noble/hashes`, `@scure/bip39`, each under its own licence.
- Fonts: Plus Jakarta Sans, Inter and Geist Mono (SIL Open Font License).
- Reels: music bed "Data Packet" by Tsorthan Grove, CC0 1.0 (opengameart.org).

## Commit history

No commit is backdated or faked. On Dec 6, 2026, with Yuvraj's approval, the author name and email on two merge commits (PRs #21 and #27) were corrected to `Yuvraj Lakhotia <11yuviji@gmail.com>`. Content, dates, messages and the committer did not change. The rewrite gave later commits new SHAs; `docs/history-rewrite-2026-12-06.md` maps old to new.

## Concordium integrations

Every Concordium call on the demo path goes to the real testnet; none is mocked. Evidence is in `app/spike/RESULTS*.md`.

- **Identity:** owner, agent and broker accounts come from identities issued by Concordium's Test Identity Provider (fictional people).
- **Agent Registry (CIS-8004):** agents are registered, given a payment wallet and revoked on testnet; the broker reads them through Concordium's hosted registry MCP server.
- **Agent Card and badge:** hosted cards are pinned on chain; the public badge check returns `badge_valid: true` for Active agents.
- **x402 with a sponsored fee:** the agent signs an x402 payment and the broker pays the network fee (`@x402/concordium`). Payments are in CCD; none is in VCHF.

Tested on testnet in spike scripts, not in the app yet: zero-knowledge proofs of 21 or older, EU/EEA residence, and nationality and residence outside a six-country demo list (not a legal screen), each checked by Concordium's hosted verifier (`RESULTS-gate0b.md`, `RESULTS-gate0c-owner2.md`).

We make no claim that Concordium partners with or endorses this project.

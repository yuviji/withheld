# concordium-trusted-agents

Persistent project brief. Read this and STATE.md at the start of every session.

## Brief
- **What:** Design screen set for the pitch idea "Trusted Agents" (Concordium + Encode hackathon). Code-rendered HTML only (no Figma MCP, by Yuvraj's decision). A teaser video is built from these screens, so they need clean frames and stable filenames.
- **Idea:** An agent passport. A person verifies once with a Concordium Identity Provider; their AI agent then carries a "Verified by Concordium" badge that services and other agents can check. It proves an accountable person stands behind the agent, never who. Agent record lives in the Agent Registry (ERC-8004 Agent Card), pays via x402 with sponsored fees, runs on Concordium testnet.
- **Who for:** AI/agent developers and the people who run agents. Judges: Encode + Concordium.
- **Prize:** 1M CCD each to top 3 (about $2.6k each); winners can present to Concordium's 75M CCD grants programme.

## Verified event facts (Concordium article, Nov 2 2026; official)
- Free, online, solo or team. Apply via Encode Club account. Learn Nov 2-18, build Nov 19-Dec 9 on **testnet**, submissions close **Dec 9, 23:59 UTC (3:59 PM PT)**, judging Dec 10-11.
- Build on an agent you already run (Ethereum/Solana/200+ chains). Must make meaningful use of at least one Concordium component.
- Components: **Verified by Concordium badge**, **Agent Registry** (linked to the agent's existing address, **ERC-8004** Agent Card), **x402** agent payments with sponsored fees (users never hold tokens), hosted **MCP Server**, **A2A**, protocol-level identity + ZK proofs, Protocol-Level Locks for settlement.
- Judging: depth of use of Concordium identity, Agent Registry and agent payments; believable route to mainnet and real users; core flow works end to end; solves a real problem. Test tokens are free so tx counts do not matter. Submission: description, public repo, demo video <=3 min, CCDExplorer link, short go-live plan.
- Suggested starting points: add badge+ERC-8004+x402 to an existing agent; agents check each other's badge over MCP/A2A; gate a service on a proven attribute (e.g. age) without storing personal data; agents paying each other with sponsored fees; audit trails for EU AI Act record keeping.
- Do NOT write "Concordium partnered/endorsed" claims. Sample data is fake; say so nowhere on screen but never use real people/companies.

## Brand rules (official Brand Kit, https://www.concordium.com/brand-kit)
- Official assets are downloaded at `/workspace/design-assets/brand/concordium/` (logo/ SVG+PNG in Blue/Black/White/Nova; badge/svg/ = Verified by Concordium badge, dark/light, rectangle wordmark + square logomark). Use them as-is.
- Logo: Trust Blue #2667FF and Foundation Gray #1B2735 on light backgrounds; the white version on dark. NEVER recolor, stretch, rotate, add shadows/outlines/gradients, or place on cluttered backgrounds. Clearspace = height of the "C". Do not lock up with another brand's mark (separate with divider/space).
- Badge: dark badge on light, light badge on dark. No effects. Show only on agents with a verified Agent Registry entry; never imply verification for an unregistered agent (the refused-verification screen must NOT show the badge on the failing agent).
- Type: **Plus Jakarta Sans** (personality, headings) + **Inter** (readability/UI). Both installed locally. Mono for hashes: Geist Mono or JetBrains Mono.
- Palette: Trust Blue #2667FF, Foundation Gray #1B2735, line #E4E9F2, site darks #0D121C, accents #63A1FF #1143A7 #0090FF. Design language: dots, patterns, data motifs. Modular, calm, precise.

## Direction v2 (Simon FAILED the v1 dashboard; redesign on his section 5 + 8, 2026-12-04)
Read first: `/workspace/design-kb/anti-slop.md` (gate), `/workspace/design-kb/projects/concordium/simon-critique.md` (sections 3, 5, 8), `/workspace/design-kb/references/concordium/NOTES.md`.

**Hero = the kill switch.** Over x402 the agent buys data in a live stream. The owner holds Revoke, the next call is refused, the README badge flips to "revoked". One-liner on screen: "Pull the badge, and every service stops paying your agent."

**Reference (ONE, do not blend): Papers, Please** (papersplea.se): inspect-and-stamp grammar. A physical-document register: paper on a desk, ink, rubber stamps, a ledger tape. We borrow the grammar (documents + a decision stamp), not pixel art. The live badge SVG is a functional spec item, not a second style reference.

**Composition, 1600x1000, one focal point (the refusal), no nav, no tabs, no breadcrumb:**
- Desk background (flat warm dark, e.g. #25241F), paper #F0EADB, ink #16130E, ONE accent: stamp red #D8372A. No blue palette, no gradient, no glass, no shadow stacks, no rounded-card grid.
- Top: the one-liner at ~44px Plus Jakarta Sans, plus a tiny "testnet" marker. Nothing else.
- Whole screen is the stream (ledger tape, mono, full width rows): `time  caller  request  402 -> badge ok -> paid 0.004 CCD (fee sponsored) -> 200`. Real, characterful callers (not Acme/Shippo/Ledgerline).
- Right-top: the agent credential as a paper document: real badge string `[rival badge string removed]` large in mono, agent name, owner account `478a1Q...CRJf4` (shortened), card hash `1b6569ca...cee0bf`, registry CIS-8004 `12802,0`, line "Identity checked by a Concordium identity provider. Their name stays private." State: ACTIVE struck through, REVOKED stamped red, slot where the badge was is an empty dashed outline ("badge pulled"). NO official badge on the revoked credential (brand rule). No robot, no glass tile.
- Centre band (tear line): Revoke as a hold-to-confirm control at screen centre (circle with a hold ring, label "Hold to revoke"). No Pause. Left of it the owner account; right of it the live README badge SVG, before (verified human | active, struck) and after (verified human | revoked, grey).
- Below the band: ONE loud full-width refusal block in stamp red: "403 Revoked. No accountable person." with the real badge-check lines (`status: Revoked`, `status_active: false`, `badge_valid: false`) and the failed 402 handshake. Two dimmer follow-up refused attempts beneath.
- Redaction is visual: any identity attribute a verifier asked for shows as ink-black bars (asked -> shown / withheld). Not four green-tick cards. Copy: "Not from a sanctioned country" (never "sanctions list"). No fake `ccd:agent:` ID. No spending lock card, no toggles, no Pause.
- Footer 1 line: "Sample data. Concordium testnet. Mock identity provider." plus the official Concordium logo (with clearspace, separated from our own mark).
- Do NOT state a revoke-to-refusal latency number (unmeasured).
- Self-grade against anti-slop.md and Simon's section 8 in hero-brief.md. Polish with `impeccable`, copy with `deslop`.
- Before image: `concordium/trusted-agents-before.png`.

## Deliverables (stable filenames, 1600x1000 CSS px, 2x PNG = 3200x2000)
- Hero: `/workspace/design-assets/pitches/concordium/trusted-agents.png`, source `concordium/src/trusted-agents.html`.
- Screens in `concordium/screens/`, source in `concordium/src/`: `01-onboarding-credentials.png`, `02-service-verifies-zk.png`, `03-verification-refused.png`, `04-spend-cap-payment.png` (reinterpret each as a single moment, not a panel layout).
- Each HTML self-contained, fixed 1600x1000, no scrollbars/browser chrome, nothing cropped. Render with `./render.sh <html> <png> 1600 1000`. Teaser video is cut from these, so clean frames and stable names.

## Session discipline
One scoped job per session; update STATE.md at the end. See /workspace/claude-bots/PLAYBOOK.md.

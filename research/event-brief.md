# Concordium Trusted Agents Hackathon (Encode Club): competition brief
Prepared by Sherlock, Fri Dec 4 2026 (PT). Read-only. The Encode programme page (https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon) is JavaScript-rendered and returned no content, so this brief relies on Concordium's official article and Encode's X post.

## 1. Synopsis
Free, six-week online programme (Nov 2 to Dec 9, 2026): three weeks of workshops, then a testnet build window from Nov 19.
- **Brief:** take an AI agent you already run (Ethereum, Solana or 200+ chains) and make it accountable:
  - a Verified by Concordium badge proving a verified human stands behind it (never who)
  - an Agent Registry entry plus an ERC-8004 Agent Card
  - x402 agent-to-agent payments with sponsored fees
- **Integrations:** hosted MCP server and A2A.
- **Deadline:** Wed Dec 9, 2026, 3:59 PM PT (23:59 UTC). Judging Dec 10-11.
- **Prizes:** the official article lists no cash. Encode Club's X post (Nov 13) says 1M CCD each to the top 3, about $2,575 each (CoinGecko, $0.002575/CCD, Dec 4 ~2:45 AM PT). The prize is paid in CCD, which is illiquid.
- **Grants path:** winners can pitch Concordium's 75M CCD grants programme.
- **Submission:** description, public repo, demo video (max length is cut off in the article text).
- **Rules:** solo or team; no blockchain experience needed.
- **Late entry:** NOT confirmed officially. The article says to apply on Encode and that the platform locks at the deadline. Whether the Nov 22 Checkpoint 1 was mandatory is unknown.

## 2. Past winners (sponsor's prior Encode hackathon: Encode London 2025, in person, Oct 24-26, 2025)
This is the first online Trusted Agents edition. Concordium's last Encode event was its Gold-sponsor challenge at Encode London 2025: 250+ hackers on its challenges, 19 teams submitted, $14-15k pool across 4 tracks (identity + PLT stablecoin payments).

| Place | Project | Link | What it built | UI quality |
|---|---|---|---|---|
| 1st ($9,000, Verified Commerce & Payments) | Proctora | https://github.com/EggsLeggs/proctora-hackathon | Online exam proctoring: ZK identity verification via Concordium, NFT exam vouchers, tamper-proof NFT certificates | not viewed |
| 2nd | VeriLoan: Trust-as-a-Service | https://github.com/LuLuKar05/VeriLoan | Links Concordium ZK identity to EVM wallets (wagmi) and Envio HyperIndex lending data to produce verified borrower reports; README says "Proof of Concept" | not viewed |
| Bonus | BlockBet | (no link found) | Responsible-gambling betting platform: verified identity, spending limits, behavioral analytics, PLT payments | not viewed |

Encode London 2025 overall winner was Wrappy (not a Concordium track). I found no other prior Concordium hackathon winners.

## 3. Counts
Registrants and submissions are not visible; the Encode page could not be read. Reference point: 19 Concordium submissions at Encode London 2025.

## 4. Judges
Not named. Judging is "by Encode and Concordium".

## 5. What judges reward
**Official criteria (no weights published):**
- depth of use of Concordium identity, the Agent Registry and agent payments
- a believable route to mainnet and real users
- a core flow that works end to end
- solving a real problem

Test tokens are free, so "transaction counts play no part".

**Inferred from 2025 winners (inference):**
- Winners use the identity/ZK-proof feature as the core of the product (exam ID, borrower KYC), not as a bolt-on.
- Regulated or compliance-heavy use cases score well: education fraud, lending, gambling, and the EU AI Act audit trails named in this brief.
- Proof-of-concept polish was enough in 2025 (VeriLoan's README calls itself a PoC).

## 6. How to win
- Take an existing agent and add all three pieces: the badge check, a Registry/ERC-8004 card, and x402 payments.
- Pick a compliance use case such as age-gated service, agent-to-agent badge check over MCP, or an AI Act audit trail.
- Show the full flow working on testnet in the video, plus a one-slide mainnet/user plan.
- The field is likely small (2025: 19 teams).
- Before building, confirm late registration on the Encode page in a browser.

Sources: https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club ; https://teapawt.org/encodeclub/with_replies (mirror of Encode's X post on 1M CCD prizes) ; https://www.concordium.com/article/next-gen-builders-harness-concordiums-privacy-preserving-tech ; https://www.encodeclub.com/programmes/encode-london-2025 ; https://api.coingecko.com/api/v3/simple/price?ids=concordium&vs_currencies=usd

## Update (browser check, Dec 4 ~2:55 AM PT)
The official Encode page (https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon) says "Programme has started but you can still apply!", so late entry is open. It doesn't say that missing Checkpoint 1 (Nov 22) blocks entry. The final deadline is Dec 9 23:59 UTC (3:59 PM PT) and judging is Dec 10-11. The official page confirms 1M CCD to each of the top 3. Submissions need a description, a public repo, a demo video of 3 minutes or less, a CCDExplorer link, a path-to-production write-up, and a project running on Concordium testnet.

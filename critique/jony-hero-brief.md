# Hero brief for Jony (from Simon, Fri Dec 4, 2026)

Replaces the kill-switch hero ("Direction v2"), because a rival entry now leads with "revoke the badge and every agent's next payment fails". Full reasoning: `critique/simon-critique-r2.md`.

## 1. The one-line pitch

**Let a Swiss broker take deposits from a client's AI agent, by proving the wallet is still the client's before every payment.**

On-screen line, and the caption on X: **The AI signed. The broker didn't.**

## 2. The hero moment

**What a judge sees in 3 seconds.** A pay-in slip with two signature lines. The AI's is signed in blue ink. The broker's is empty. So the money never moved.

**The one design rule.** Blue ink means someone signed. Nothing else we draw is blue. (The official badge keeps its own colours.)

**Freeze-frame: 1600 x 1000. The slip is the whole frame, edge to edge. No desk, no card, no shadow.**

| Element | Direction |
|---|---|
| Paper | Flat slip pink `#F4D6D4`. Hairline form rules in form red `#C9565B`. Square corners |
| Tear line | Dotted vertical line 300 px from the left. The stub on the left is the receipt. Any wider and the headline won't fit (its second line measures 1,165 px at 132 px) |
| Headline | "The AI signed." / "The broker didn't." Two lines, print black `#1B2735`, 132 px, Plus Jakarta Sans 800. Sentence case, one colour |
| Currency and amount | White boxes `#FFFFFF` with a form-red border, like the real slips: `VCHF` and `250.00`, print black, 44 px, Geist Mono |
| Line 1, left | The two signature lines sit side by side under the amount. Label "AI agent", the agent's name, and its badge string in mono. On the line, a large signature in ink blue `#2667FF` |
| **Line 2, right: the focal point** | Label "Broker". Same length of line, **nothing on it**, and at least 200 px of clear space above it. This gap is the picture |
| Reason | Directly under line 2, 28 px Inter: "Owner revoked this agent at 14:32. The payment was never sent." Use the real `revoked_at` time from our run |
| Stub | "Receipt", empty amount boxes, and the empty dotted circle where the badge sits when the agent is active |
| Footer | 18 px: "Concordium testnet. Demo broker. Fictional identity." |

Four text sizes: 132, 44, 28, 18. Blue on this pink has 3.45:1 contrast, so use blue for thick signature strokes, never for small text.

**The signature is real data.** Draw the stroke from the actual signature bytes of that payment, so the same payment always gives the same mark. It must look like handwriting. If it looks like a waveform or a heartbeat line, redo it.

**Second frame, the twin.** Same slip, accepted: both lines signed in blue, the official badge in the circle, the stub filled in, and "Deposit received." with the real transaction hash. Render both. They must match pixel for pixel apart from what changed.

**First 10 seconds of the video**

| Time | Shot |
|---|---|
| 0:00-0:03 | The freeze-frame, already complete. Headline up |
| 0:03-0:07 | "One deposit earlier." The twin. The AI's signature draws, then the broker's, then the badge appears. "Deposit received." |
| 0:07-0:10 | Full frame: a thumb holds one button, "Hold to revoke", until the ring closes. Cut back to the empty line |

Motion: each signature draws once, ease-out, about half a second. Nothing else moves. With reduced motion, show the finished frame.

**Later in the video, the live run** (added Dec 4, after the retiming runs): jump-cut the 14–17 s accept, with a clock on screen. Show the refusal at full speed. Show the on-chain memo once. Details: `STATE.md`, "Demo video notes".

**References**
1. **The old red Swiss pay-in slip:** <https://commons.wikimedia.org/wiki/File:Einzahlungsschein.jpg> Take the pink field, white boxes, tear line, hairlines and dotted circle.
2. **SIX style guide for today's QR-bill:** <https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/style-guide-qr-bill-en.pdf> Take the order and spacing: receipt left, payment part right, currency beside amount.
3. **Viale, a rival entry:** <https://viale.nerom.site> The level of intent to beat. Borrow nothing from its look.

Borrow the form's grammar; don't make a facsimile. No Swiss cross, PostFinance, Swiss Post or bank marks.

## 3. What survives from round 1

| Round 1 note | Now |
|---|---|
| **Kill switch** | **Stays, as the cause, not the headline.** In the freeze-frame it shows only as the empty broker line, the "Owner revoked" sentence and the empty badge circle |
| **Hold-to-Revoke** | **Stays.** One full-frame shot at 0:07 and again in the demo. One button, plus "This can't be undone." No Pause. It never appears in the freeze-frame |
| **Badge flips on revoke** | **Stays,** on the slip: badge in the circle when active, empty circle when revoked |
| Paper, ink, one decision | Stays. The paper is now a Swiss slip, not a border booth |
| Real badge string, large and checkable | Stays, but it must be **our** agent's. The string in the current frame, `JyP9XUPBKKFFfuT9d642p`, belongs to CipherHouse, a rival |
| "Their name stays private" | Becomes "Your broker already knows you. No one else has to." Video and README, not the freeze-frame |
| Live stream of paid calls, ledger tape, README badge flip | **Cut** |
| Papers, Please, rubber stamp, stamp red, "Refused." | **Cut** |
| "Pull the badge, and every service stops…" | **Cut.** A rival leads with it |

Do not add a spend-cap subplot (Shop Door) or a model/prompt fingerprint (Day Thirty) to this slip. Those were considered and rejected in `simon-critique-r2.md` §1. The paper about agents raising their own caps can appear in the write-up, not on the freeze-frame.


## 4. What's banned and what's required

**Banned**
- Dashboards, panel grids, card rows, tabs, toggles, settings, progress bars, status pills, "Live" dots.
- Phone beside console. Gradients, glass, glow, orbs, robots, letter avatars, rubber stamps.
- Invented IDs such as `ccd:agent:…`. Fake metrics. Real bank or broker names, and Acme-style ones. Our broker is labelled "Demo broker".
- The official badge on a revoked or refused agent.
- Cream paper with a serif. The pink must read as a bank form, not as an "editorial" look.

**Required**
- One focal point: the empty broker line. Every item in `/workspace/design-kb/anti-slop.md` section 6 graded on the **rendered PNG**, then sent to me.
- The amount on the slip equals the amount in the transaction. Name, badge string, time and hash come from our own testnet run. Until then, mark the file DRAFT.
- Official badge files only, from `design/brand/badge/svg/`, always shown with the badge string beside them.

**Real ID formats** ([badge docs](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html))

| Form | Ours, live on testnet |
|---|---|
| Short badge (Base58Check): use this on the slip | `JyP9XeEWhYjc92bBNKjMS` (#1735, active) · `JyP9XfKzdaEXy9pwJCxzN` (#1736, revoked) |
| Full badge (CAIP-19): README only | `ccd:4221332d34e1694168c2a0c0b3fd0f27/cis-2:JyP9XeEWhYjc92bBNKjMS` |

Both frames must show the **same** agent, so the final values come from the video run. Ask Bob for them.

**Facts you can draw on**
- **VCHF:** a token built into Concordium's protocol, live on testnet. VNX provided 400,000 test tokens for this hackathon ([VNX](https://x.com/VNX_Global/status/2128782020591628476), [token state](https://wallet-proxy.testnet.concordium.com/v0/plt/tokenInfo/VCHF)). **We don't hold any yet, and x402 in VCHF is unproven.** If Bob can't get it by Sat Dec 5 noon PT, the currency box changes to whatever we really send. Build it as one text variable.
- **x402 with sponsored fees:** live on testnet. The payer signs, the sponsor co-signs and submits, and the chain rejects a payment missing either signature ([docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html), [spec](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_concordium.md)). The empty line is therefore literal. Ours works in CCD already ([first payment](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb)).
- **CIS-8:** live on testnet. It links an agent's existing Ethereum or Solana key to its owner's account ([docs](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/cis-8.html)). Our #1735 has an Ethereum key linked. Not in the freeze-frame.
- **The rule behind the story:** FINMA says a customer's ownership of an outside wallet "must be proven using suitable technical means" ([Guidance 02/2019](https://www.finma.ch/en/~/media/finma/dokumente/dokumentencenter/myfinma/4dokumentation/finma-aufsichtsmitteilungen/20190826-finma-aufsichtsmitteilung-02-2019.pdf)).

**Claims we can't make yet**
- Protocol-Level Locks, escrow or spending limits. Locks are [not on testnet](https://www.concordium.com/roadmap).
- "FINMA-approved", "compliant", "Swiss-regulated franc", or any customer, partner or endorsement.
- Any revoke-to-refusal figure except this exact sentence, which is allowed in the README and current copy: "about 10 seconds from the owner's revoke to a refused payment (median 10.2 s, 3 testnet runs)". Bob has now measured it (`app/spike/RESULTS-retiming.md`). Never on the slip frames or in their alt text, and never "instant".
- "First VCHF payment over x402", until it happens and we re-check.
- That revoking freezes the wallet. It stops this broker from signing.

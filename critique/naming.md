# Naming

Copy of this project's section from `/workspace/design-kb/naming.md` (Simon, 4 December 2026, America/Los_Angeles). Canonical file is that path. Nothing was registered.

The name is the whole hook. Gate, collision marks, and method are in the canonical file and in the Naming section of `/workspace/design-kb/anti-slop.md`.

Method update, 5 December 2026: Yuvraj's standing rule is no custom domains; everything deploys on his free Vercel account. Domain availability is not a gate. Collisions with live products and handles still count. Historical shortlists below may still mention `.app` RDAP from earlier passes; that is historical, not a current requirement.

## 2. Trusted Agents — Concordium (due Wed 9 December 2026, 3:59 PM PT)

Round 2 pivot (see `simon-critique-r2.md`): a FINMA-supervised Swiss broker takes a deposit from a client's AI agent only if the wallet still belongs to the client. Hero: a pay-in slip. On-screen line: **"The AI signed. The broker didn't."** Xorv and others already own the kill-switch hero, so that angle is demoted. Working title from the team: **Second Signature**. Vibe: tough or classic. The slip and the empty signature line are the metaphor.

### Existing and proposed titles that fail

**Trusted Agents — drop.** Generic AI-product phrase. Fails the hook bar, the category test, and the "sounds like a generator" test.

**Scissors — drop.** A leftover from the kill-switch framing ("your agent has a card; you have the scissors"). The kill-switch is no longer the hero. It also sits badly next to Haircut if both were on the board.

**Countersign — drop, hard collision.** The exact verb for a broker's second signature, and already used in this space: [countersign.network](https://countersign.network/) bills itself as "the kill switch for AI agents that spend money." [usecountersign.xyz](https://www.usecountersign.xyz/) is a payment-verification product. `countersign.app` is registered.

**Second Signature — drop, hard collision.** It is classic, it names the empty line, and it almost fits the slip. It still fails.

- **Collision, hard.** A live Monad product is already called Second Signature, "the wallet that argues back": an AI guardian co-signs or objects before money moves. Site: https://secondsignature.web3wikis.com/ — repo: https://github.com/toteonsol/secondsignature (created 19 July 2026). A related "SecondSign" co-signer shows up in other AI-wallet-firewall work. Concordium judges who search the name will find an AI second-signer, not a Swiss broker slip.
- `@secondsignature` exists as "The Second Signature," a football-business account with 0 posts — soft by itself, irrelevant next to the product.
- `secondsignature.app` is **clear** (RDAP 404). That does not save it.
- Gate notes, even without the collision: it leans toward describing the mechanism (Placek: the mistake is "seeking safety" by saying what the thing does). It is close to merely OK as a name, and the collision makes the call easy.

### Candidates that can pass

| Rank | Name | Mood | One-line story | Gate | Collision |
|---|---|---|---|---|---|
| 1 | **Same Hands** | tough | The broker signs only if the wallet is still in the same hands. If not, the second line stays blank. | **Pass.** Names the actual wedge (ownership now, not a badge check), not the category. Easy on the radio. A generator would not emit it. Repeatable: "same hands." | **Clear**, with a trivial handle note. `samehands.app` is not registered. `@samehands` is a dormant 2018 account (1 follower, 0 posts). GitHub has a poker "same-hands" script and an empty repo, not a product. No wallet or broker product found under this name. |
| 2 | **The Slip** | classic | The whole hero is a pay-in slip. The AI's line is signed. The broker's is not. | **Pass**, slightly softer on "ownable / searchable" because *slip* is a common word. It is the most faithful name to the freeze-frame. | **Soft.** `theslip.app` is registered. `@theslip` is a person (anesthesiologist, 461 followers), not a product. |
| 3 | Still Yours | classic / aesthetic | The deposit goes through only if the wallet is still yours. | **Pass**, a little softer than Same Hands (more familiar as a love-song phrase). | **Soft.** `stillyours.app` is registered. `@stillyours` is a dormant 2009 account. No software product found; a short-film fundraiser used the phrase. |
| 4 | The Stub | classic | The left-hand stub of the slip is the receipt; the empty badge circle sits there when the agent is dead. | Narrow pass. More of a detail than the hook. | **Soft.** `thestub.app` is not registered. `@TheStub` is a person. |

### Top pick

**Same Hands.** It is the ownership test the Swiss rule actually asks, and the empty broker line still reads in one look. Use **The Slip** if Farmer wants the name to be the paper itself. Do not ship Second Signature, Countersign, or Trusted Agents.

---


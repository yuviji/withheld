# Naming round 3: selective-disclosure co-signer (Concordium Trusted Agents)

6 December 2026. Nothing was registered or claimed. No personal details went into any external query.

Concept: before the merchant's key co-signs an x402 payment, the owner's Concordium identity answers only the one fact that merchant needs ("over 21", "existing customer", "lives in the EU", "not from a sanctioned country") with a ZK proof. The owner gets a live feed and can revoke. Hero: the pay-in slip with two signature lines.

Method: `/workspace/design-kb/naming.md` and the 11-question gate in `/workspace/design-kb/anti-slop.md`. I harvested 30 names and cut them on the hook bar, then checked 12 for collisions. Checks: GitHub (`gh search repos <name> concordium` and plain), npm (`npm view`), and web search for live products. X handles were checked only through web-index search, which gave no useful results. No X API was available, so the handles are **unverified**.

## Finalists

| Rank | Name | Mood | Story | Gate | Collision |
|---|---|---|---|---|---|
| 1 | **Name Withheld** | classic | The wine shop's line reads "Over 21. Name withheld." Each merchant gets its one fact and a real person behind the agent, never who. | **Pass.** It is a real form and letters-page phrase that fits the slip, and the name is the moment. Easy on the radio; no generator would emit it. Risk: a compliance judge could hear "hiding". The slip must always show the fact that was proven next to it. | **Clear.** No product, brand or band found. No exact GitHub repo; Concordium search returns 0. `name-withheld` and `namewithheld` are free on npm. Handle unverified. |
| 2 | **Need to Know** | tough | The merchant learns exactly what it needs to know. Nothing else leaves the identity. | **Pass, narrowly.** It is the clearest statement of the positioning. Weak spot is Q3 (ownable): the phrase is everywhere ("everything you need to know"). | **Soft.** No identity, ZK or agent product under the name. GitHub hits are unrelated: a WoW timer addon (NephMakes/NeedToKnow) and an RSS bridge (Smattr/needtoknow). Free on npm. Search results are cluttered. |
| 3 | **On Good Authority** | classic | The shop never sees your ID. It has it on good authority, from a Concordium identity provider, that you're over 21. | **Pass, narrowly.** Three words, and it names the attested fact. Slightly less likely to be repeated the next day. | **Soft.** [Good Authority](https://goodauthority.org/about-ga/) is a political-science site (successor to The Monkey Cage), not a product in our space. No product uses the exact phrase. GitHub 0 hits, free on npm. |
| 4 | **Good For It** | tough | A verified person is good for every payment the agent makes. Revoke, and they aren't. | **Pass on the hook.** It says accountability but not the one-fact proof. Risk: listeners may hear a credit check. | **Clear/soft.** A dead 2014 credit-risk repo (tongxiang/goodforit) and a Pinkoi shop brand. No live fintech found. Free on npm. |
| 5 | **Spoken For** | aesthetic | Every agent is spoken for: a real person speaks for it, and only says what's asked. | **Pass, narrowly.** Double meaning (claimed / vouched). It leans romantic and is weaker on disclosure. | **Clear.** Only an empty 2014 repo. Free on npm. Products named "Spoken" (AAC, audio apps) don't use "Spoken For". |

## Dropped (highlights)

- **Undersigned: hard.** [JeremyHancock/undersigned](https://github.com/JeremyHancock/undersigned) (Nov 2026) does "passkey-signed approvals and request-bound proof for AI agent actions". Also [vargevorgyan/undersigned](https://github.com/vargevorgyan/undersigned), an AI terms reader.
- **Says Who: hard in this event.** A rival's Concordium repo tagline reads "Badge says who" ([vet402/vet402-concordium](https://github.com/vet402/vet402-concordium)).
- **Say No More: soft-to-hard.** [Leproide/SayNoMore](https://github.com/Leproide/SayNoMore) is a privacy tool for one-time secret sharing, and `say-no-more` is taken on npm.
- **Wet Ink** (several repos, including a loan-compliance tool), **Vouch** (live insurance/auth products), **Notary**, **Witness** (ZK jargon), **Good Hands** (Allstate), **Dotted Line** (DottedSign): collisions.
- **Bona Fides** fails the radio test. **Nothing Personal**, **Fair Question**, **Blue Ink**, **Tear Line**, **Guarantor** and **Good Word** are merely OK or describe the category. **Endorsed** sits next to a banned endorsement claim. **Cosigner** echoes the rival Cosignet.

## Top pick

**Name Withheld.** It is a phrase people already know from forms and newspaper letters pages. It puts the whole Concordium promise (an accountable person, never who) on the merchant's signature line, and nobody else in the field is using it.

## Same Hands under the new concept

It still works as a **fallback**. Collisions are unchanged (clear; free on npm; only an empty GitHub repo). Revoke still fits: the agent stays in its owner's hands. It is now weaker on Q2 and Q8, though, because it says nothing about proving one fact, which is the new wedge. Keep it as a fallback, not the lead.

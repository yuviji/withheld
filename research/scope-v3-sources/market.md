# Same Hands v3: market, law, Concordium and rival research for "what the identity proof unlocks"

Researched Dec 5-6, 2026. Read-only. Supporting files are in `raw/` next to this file (text notes and rival READMEs; the full spec clones `dl-*` were not kept). Other people's email addresses are scrubbed.

| File | Contents |
|---|---|
| `raw/partA-protocols.md` | Full protocol notes (spec clones were not kept) |
| `raw/partB-legal.md` | Full legal quotes |
| `raw/partC-market.md` | Full market numbers |
| `raw/readmes/` | Fresh rival READMEs (Dec 6) |
| `raw/fizzl-facilitator-README.md`, `raw/fizzl-spec.md`, `raw/ccd-x402-integration.rst` | Raw sources |

The earlier sweep (156 READMEs, Dec 5) was in `/tmp/rivals/readmes/` and is not kept.

Notation:
- "Opened" means the primary page was fetched and read.
- **NOT OPENED** marks a source seen only through search snippets or a news write-up.
- Quotes are verbatim unless marked as a paraphrase.

---

## 1. Agentic checkout protocols and age-restricted goods

**Bottom line:** none of the main agentic checkout and payment protocols lets an agent present a verifiable, privacy-preserving fact about its owner to the merchant. That covers "over 18/21", "EU resident" and "not sanctioned". What they do instead:

1. Ban the categories.
2. Raise an error code that sends the buyer back to a human.
3. Carry identifiers and masked personal data.
4. Pass unverified location hints.
5. Screen wallet addresses inside the facilitator, where the merchant never sees it.

### OpenAI Instant Checkout / ACP (OpenAI + Stripe)

**Merchant policy: the categories are banned outright.** Source: https://openai.com/policies/commerce-policies/ ("Updated: September 29, 2026", via fetch). Prohibited items include:
- "Alcoholic beverages (over 0.5% ABV) or kits enabling distillation"
- "Tobacco products", "Nicotine products"
- "Gambling services that enable wagering money or items of value"
- "Illegal or age-restricted weapons"
- "Self-defense weapons"
- "Illegal or regulated drugs"

**Product feed spec** (https://developers.openai.com/commerce/specs/feed):
- `age_group` "is a product attribute, not a purchase-age restriction."
- "Warning and age-restriction fields do not establish purchase restrictions."

**Buyer data:**
- The only location signal is `ip-country`, "estimated from the IP address".
- Sign in with ChatGPT gives `openid profile email`, with no age or country claims.

**ACP spec** (github.com/agentic-commerce-protocol/agentic-commerce-protocol, last commit Jul 17, 2026):
- The `Buyer` object has name, email, phone, customer_id, loyalty and tax_exemption. It has no date of birth, age, residency or sanctions field.
- `MessageError.code` includes `"age_verification_required"` and `"region_restricted"` (PR #83, merged 2026-01-24). They are error signals with no defined way to satisfy them.

### Google AP2 and UCP

**AP2 v0.2** (github.com/google-agentic-commerce/AP2, last commit Apr 29, 2026):
- Mandates are SD-JWT VCs, and "Selective Disclosure MUST be used to preserve user privacy". It is applied only to payment data (card last four, network).
- A grep for age, residency, sanctions, OFAC, alcohol and tobacco found nothing.

**UCP** (github.com/Universal-Commerce-Protocol/ucp, last commit Dec 4, 2026):
- The food checkout spec shows `"code": "age_verification_required"`, "Orders containing alcohol require ID verification before checkout.", with status `requires_escalation`, "Hand off via `continue_url`".
- The eligibility section says: "These are claims, not verified facts."
- "UCP does not prescribe how verification occurs"
- "Unverified claims may result in incorrect pricing or unauthorized access to restricted products."
- This is the protocol hook closest to what we need.

### Visa Trusted Agent Protocol

Source: github.com/visa/trusted-agent-protocol (last commit Oct 28, 2025) and the developer.visa.com spec (via fetch).
- The agent signature is RFC 9421 and carries no consumer data.
- The Consumer Recognition Object carries an idToken with obfuscated email and phone, plus `contextualData.countryCode`. That country code is device context, not attested residency.
- It has no age or sanctions field.

### Mastercard Agent Pay

- **NOT OPENED:** the Sep 30, 2026 press release (403). A copy saved in `/tmp/sh-research-dec5/mc.txt` reads: "These new services form the intelligence layer of Mastercard's Agent Pay Trust Framework, which brings together identity, intent, controls, execution and intelligence".
- The release introduces "a probability score indicating the likelihood that a transaction was initiated by an AI agent".
- The Verifiable Intent spec (github.com/agent-intent/verifiable-intent, Mastercard + Google, last commit Apr 20, 2026) has only `email` as a selectively disclosable user claim. It has no age or residency claim.

### Skyfire KYAPay

Source: draft-skyfire-oauth-kyapay-token-04, 16 Nov 2026, https://datatracker.ietf.org/doc/html/draft-skyfire-oauth-kyapay-token-04.
- `hid` holds the human identity: id, email, names, phone, `verified` ("MUST be `true`"), `ivm` (ID-verification methods) and `aml`.
- `aml` is "A JSON array of the anti-money laundering and counter-terrorist financing methods applied to the human principal" (`ofac`, `sanc`, `watch`, `pep`, `adv`). These are methods, not a result.
- It has no age or residency predicate.
- Privacy section: "By default, a KYA token identifies the human principal only by hid.id."

### x402 (Coinbase / x402 Foundation)

Source: github.com/coinbase/x402, last commit Oct 15, 2026.
- The extensions are bazaar, gas sponsoring, sign-in-with-x, auth-hints, offer-and-receipt, http-message-signatures and payment_identifier. None carries buyer attributes.
- The `scheme_exact_concordium.md` "Sender identity" rule checks only for a valid account address.
- CDP facilitator: "OFAC and Know Your Transaction (KYT) checks identify and decline payments involving sanctioned or high-risk addresses." (https://docs.cdp.coinbase.com/x402/seller/facilitator). This screens addresses, not people.

### PayPal

Age restrictions are a disclosure the merchant makes in its product data, not a check on the buyer (PayPal StoreSync terms, Jan 12, 2026).

**What we can say safely:** "The agent checkout protocols either ban wine, vapes and knives, or stop with `age_verification_required` and hand back to a human. None can carry a proof about the owner."

---

## 2. Legal anchors

Full text is in `partB-legal.md`. This is background for the copy only and never a compliance claim. Ofcom, ATF and UPS returned 403 and were not opened.

**US alcohol (21+), checked at sale and at delivery**
- Cal. B&P 23661.3(b), opened via https://cdtfa.ca.gov/lawguides/vol3/abtl/abtl-code-23661-3.html:
  - "Sell and ship wine to any person 21 years of age or older"
  - The label must read: "CONTAINS ALCOHOL: SIGNATURE OF PERSON AGE 21 YEARS OR OLDER REQUIRED FOR DELIVERY."
- TTB leaves the age rules to the states: "State governments regulate persons selling or serving ... This includes the minimum legal age" (https://www.ttb.gov/faqs/general-alcohol).

**US vapes and tobacco: PACT Act, 15 U.S.C. 376a** (https://www.law.cornell.edu/uscode/text/15/376a)
- At the sale, the seller must verify name, birth date and address "through the use of a commercially available database".
- At delivery, an adult must "sign to accept delivery" with "a valid, government-issued identification bearing a photograph".
- 15 U.S.C. 375 counts "an electronic nicotine delivery system" as a cigarette.

**UK**
- Online Safety Act s.12(6): age checks must be "highly effective at correctly determining whether or not a particular user is a child" (https://www.legislation.gov.uk/ukpga/2023/50/section/12). The duties are enforceable from 25 Jul 2025 (https://www.gov.uk/government/news/whats-changing-for-children-on-social-media-from-25-july-2025).
- Knives, Crime and Policing Act 2026 factsheet (updated 30 Sep 2026; commencement date not given):
  - "At the point of purchase, online sellers of knives and crossbows will be required to check a photographic identity document"
  - "At the point of delivery, the courier must check the photographic identification document"
  - Source: https://www.gov.uk/government/publications/crime-and-policing-act-2026-factsheets/crime-and-policing-act-2026-knife-crime-and-crossbows-factsheet

**EU age verification app**
- It "allows users to prove they are over 18 without sharing any other personal information" (https://digital-strategy.ec.europa.eu/en/policies/eu-age-verification).
- The platform receives only "'Age over 18': true". It is "based on state of the art zero-knowledge proof technology" (https://digital-strategy.ec.europa.eu/en/faqs/eu-age-verification-solution).
- On 29 Apr 2026 the Commission urged availability "by the end of 2026" (https://commission.europa.eu/news-and-media/news/commission-urges-fast-rollout-age-verification-app-2026-04-29_en).

**DSA Art. 28 guidelines** (C/2025/5519, https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:C_202505519)
- Para 37: age verification is appropriate for "the sale of alcohol, tobacco or nicotine-related products, drugs", for pornography and for gambling.
- Para 41: zero-knowledge proofs are "a suitable basis for providing age assurance without transmitting personal data".
- Art. 28(3) of the DSA itself: compliance "shall not oblige providers ... to process additional personal data".

**EU crypto travel rule: TFR 2023/1113, Art. 14(5)** (https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1113)
- For a transfer "exceeding EUR 1 000" to a self-hosted address, the provider "shall take adequate measures to assess whether that address is owned or controlled by the originator". It applies from 30 Dec 2024.
- EBA/GL/2024/11 para 83(d) accepts "requesting the customer to digitally sign a specific message ... with the key corresponding to that address". This maps onto the registry's wallet-proof rule.

**OFAC virtual currency guidance, Oct 2021** (https://ofac.treasury.gov/media/913571/download?inline)
- Penalties use "a strict liability legal standard ... even without having knowledge or reason to know".
- It recommends "geolocation tools and IP address blocking controls".
- It recommends screening "at the time of onboarding", including "digital wallet" addresses.

**eIDAS 2, Reg. 2024/1183, recital 59** (https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1183)
- The EU wallet "should technically enable the selective disclosure of attributes to relying parties".

**Pattern worth using:** the US, UK knife and PACT Act rules all require two checks, one when the order is placed and one at the door. An agent purchase removes the person at the order step. That step is where a proof about the owner belongs.

---

## 3. Market numbers

Pages opened unless marked. Full detail is in `partC-market.md`.

**Checkout.com survey** (dateline Jun 9, 2026; https://www.checkout.com/newsroom/consumer-demand-for-ai-shopping-is-forming-fast-but-trust-for-agentic-commerce-is-still-catching-up)
- 75% of merchants say real-time revocation is critical to adoption.
- 27% of consumers trust no organisation to run a shopping agent.
- 24% of consumers would never delegate a purchase.
- Top confidence factors: spending caps 30%, instant revocation 29%.
- Agents are in only 3% of merchant transactions; 89% of merchants are preparing.
- Never call our own revoke "instant". "Instant revocation" is only the survey's wording.

**Salesforce** (Dec 3, 2026; https://www.salesforce.com/news/?p=97369)
- "AI-powered shoppers and retailers drove $77.5 billion of a record $352 billion in global Cyber Week sales"
- "Non-human traffic accounted for nearly one-third of all brand website visits"

**Adobe** (Dec 1, 2026; https://news.adobe.com/news/2026/12/us-cyber-monday-hits-record)
- Cyber Monday spend was $15.6B.
- AI traffic to US retail sites rose 91% year on year and converted 72% better.
- This counts referrals from AI tools, not purchases made by agents.

**Akamai** (Nov 30, 2026; https://akamai.com/blog/trends/black-friday-2026-ai-agents-checkout)
- "agent-driven payment requests rose 145.5%"
- Retailers "must be able to distinguish legitimate agentic activity from malicious automation"
- The page notes "payment activity remained minimal".

**Ravelin via BRC** (Jun 16, 2026; https://brc.org.uk/news-and-events/news/associate-insight/2026/agentic-commerce-could-shake-up-shopping-are-you-ready/)
- Only 29% of merchants feel "very" prepared for agentic fraud and security.
- Merchants must judge "a good or bad agent, and a good or bad user."

**Visa** (Jun 10, 2026; investor.visa.com)
- "Merchants need to know which agents can be trusted to transact on their sites."

**TRM Labs on x402** (Sep 9, 2026, modified Nov 26, 2026; https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain)
- About $52.7M across 198.9M settlements since May 2025.
- Agents are only 0.6-7.5% of screened commerce, about $5-11K a month.
- Frame x402 as early infrastructure, not as traction.

**Forecasts: NOT OPENED (secondary sources only)**
- McKinsey: up to $1T of US retail by 2030 and $3-5T globally (Digital Commerce 360, Oct 20, 2025).
- Gartner: more than $15T of B2B spend by 2028 (Digital Commerce 360, Nov 28, 2025).
- Mastercard: "one in ten online shoppers ... by 2030" (The Paypers, Sep 8, 2026).

---

## 4. Concordium's own material

**"Four Questions a Shop Asks Before Selling to an AI Agent"**
- Nov 25, 2026: https://www.concordium.com/article/four-questions-a-shop-asks-before-selling-to-an-ai-agent
- Saved copy: `/tmp/sh-research-dec5/four-questions-a-shop-asks-before-selling-to-an-ai-agent.txt`
- "In the second, the agent presents the proof for you and the errand never stops. That is on the roadmap as the Concordium Agent ID Service, which lets an agent generate the proof itself, with no human in the loop. Until it ships, an age-restricted purchase takes one tap from you."
- "When the Agent ID Service ships, the agent will carry that one attribute for you, the proof that you are over eighteen and nothing more, and the order will complete without the tap."
- FAQ: "Can an AI agent buy age-restricted products on Concordium? Not on its own yet. ... the proof of age still comes from the owner's wallet, so the owner confirms that step."
- "Merchants agreed on the second point, with 75% calling real-time revocation critical."

**"Prove Your Age Without Showing Your Passport"** (Nov 12, 2026; https://www.concordium.com/article/prove-your-age-without-showing-your-passport, via fetch)
- "it convinces someone a statement is true while telling them nothing beyond that."
- "A shop can confirm you are old enough without ever seeing your passport."
- The product is "sold today as Verify and Access, with geofencing alongside it".
- Provable facts it names: over eighteen, "live in this country", "hold a particular nationality", "is the sealed country one of these twenty-seven".
- "An agent registered to your account inherits exactly this accountability, and exactly these limits."

**"A Payment That Asks the Customer for Nothing"** (Nov 18, 2026; https://www.concordium.com/article/a-payment-that-asks-the-customer-for-nothing)
- "Verify and Pay is a Concordium checkout that combines a privacy-preserving proof about the customer, such as being over eighteen, with a stablecoin payment."
- "Armenian Wine Cellar, a UK wine importer, was the first merchant to run it, in October 2025."
- "The merchant gets a yes or no on the attribute it is required to check, and the settlement".

**"Agent Registry Update"** (Oct 20, 2026; https://www.concordium.com/article/agent-registry-update-october-2026)
- "Agent-assisted Verify & Pay will let an agent prove it is authorised and settle in one step. Both are on the roadmap."

**Roadmap** (https://www.concordium.com/roadmap, fetched Dec 5)
- "AI Agent IDP" (Nov 2026): "Give your agent a selected attribute of your ID so it can verify your details without requesting or interrupting you. All validated and verified against the chain ID layer."
- "Concordium Agent ID Service" (Dec 2026, In Motion): "...a verified identity on Concordium that the agent can use to generate ZKP autonomously without a human in the loop."
- "x402 Payment Flows": "ZKP ID backed x402 on Concordium" (In Motion).
- "Human Consent Request": "Enables merchants or agents to request human consent, with the approval anchored on-chain".
- "Verify and Access SDK ...": "Our Verify and Access solution has been sent to Ofcom for review."

**Docs: x402 integration** (https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html)
- "For X402 transactions, users can prove a required attribute (e.g., "I am over 18" or "I am not on a sanctions list") without revealing their actual identity data."
- It cites "MiCA or local age-gating laws for content (e.g., gambling, adult content)" and describes a "Verify & Pay" flow: a 402 response, a ZKP and a payment.

**Docs: Verify and Access** (https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html)
- Flow: the merchant anchors a Verification Request Anchor (VRA) on chain; the user approves "ExampleSite.com requests proof you are over 18"; the merchant gets the ZKP; it writes a Verification Audit Anchor (VAA) on chain.
- The flow is designed for "at checkout for age-restricted goods".
- "Verification against an account ... This is the standard and most efficient method used when a payment or any on-chain transaction is required" (select-verification-method page). This fits a co-signer: the proof is bound to the owner account that owns the agent.
- The ZKP fee is "pegged to a stable €0.02".

**Concordium code: ccd-agent-kit** (github.com/Concordium/ccd-agent-kit, pushed Dec 2, 2026)
- The `ccd-id-manager` MCP has `create_identity_proof`: "Create a Verify & Access presentation after exact request and disclosure approval".
- It also has `validate_proof_request` and `find_proof_candidates`, and needs "a hardware identity root".
- This could be the real path for an agent that produces a proof itself (to be checked).
- Also: github.com/Concordium/concordium-aauth-provider issues AAuth agent tokens for live CIS-8004 badges.

**Feasibility flag for the scope doc.** Concordium says that today "the proof of age still comes from the owner's wallet". A co-signer server cannot mint a ZKP about the owner without the owner's identity secrets. Honest options:
- **(a)** The owner pre-proves a set of facts once, bound to the owner account, and the co-signer re-verifies them against the chain at each payment. This is what Fizzl's `PROOF_MEMORY` and Kuasa do. The cost is that the proof is not bound to the merchant's challenge.
- **(b)** The owner taps once per new merchant policy through Verify & Access with a merchant-anchored VRA.
- **(c)** The identity lives in `ccd-id-manager` under policy and generates fresh presentations. This is closest to the roadmap "Agent ID Service", but it needs hardware and is unverified on testnet.

Whichever path we take, the copy must say which one it is.

---

## 5. The rival field: entries that already do attribute proofs

> Superseded wording: `research/scope-v3.md` §2 is the current version (three shops shown one at a time, a ledger not a feed, "with one revoke", never "at once").

The field is crowded. At least 15 public entries use Verify & Access or a Web3 ID ZKP for an owner or buyer attribute. Most use a single 18+ gate.

Sources:
- Dec 5 sweep: `/tmp/rivals/readmes`
- Fresh READMEs: `readmes/` (Dec 6)
- Fizzl source: `gh api`

Code search was rate-limited on Dec 6, so new repos since the Dec 5 sweep came from repo search only. The three new ones (OoJae/opentab, Driedsandwich/pagereceipt-agent-cards, mdlog/vouch-concordium) do not mention attribute proofs.

| Entry | Attributes | Who proves | Per-merchant policy? | Live demo |
|---|---|---|---|---|
| **Fizzl** (Fizzl13/x402-examples `concordium-facilitator`, pushed Dec 6) | `adult`, `eu-residence`, `eu-nationality`, `id-document-valid`, `outside-embargo` (not national or resident of CU/IR/KP, two non-membership statements) | Owner, once, in their wallet at x402-doctor.fizzl.eu; the facilitator verifies and remembers it (`PROOF_MEMORY`, 30 days, re-checked on chain at each use). Also a CIS-4 "agent mandate" credential with range proofs on amount and daily total. | **Yes.** Each seller lists facts in `extra.buyerProof`; the facilitator sponsors only with a verified proof. The Fizzl Checkout PWA lets a seller choose "what the buyer must prove". | Yes. Facilitator https://ccd-facilitator.fizzl.eu; `/demo/adult`; `/judge` one-button page; first payment Nov 6, 2026 |
| **Ikaraja** (ToukoUrsin/ikaraja, Dec 3) | 18+ or 20+ **per product, by Finnish law** (Alcohol Act s.37). Measured: a flat 18+ gate sells gin to a 19-year-old. | Owner or person signs consent per order; V&A V1 `addMinimumAge(18|20)`, bound to the order hash, VRA + VAA anchored | Per product within one store; A2A store agent | https://hk-concordium-trusted-age.fly.dev |
| **Veriflow** (jiahaoc040-ai/veriflow, Dec 6) | 18+ AND residence outside CU, IR, KP, SY, US | Buyer's owner wallet, V&A V1, VRA + VAA; **re-checked at every payment** in the seller's code | One seller package (`concordium-x402-seller`), seller-configured | https://veriflow-yrhp.onrender.com |
| **Kuasa** (PugarHuda/kuasa, Dec 6) | 18+, EU residency; also an "insured" Web3 ID credential | Owner once, bound to the agent's payer account; shops and the insurer re-verify from chain | Mandate lists categories and merchants; the proof is global | https://kuasa-explorer.vercel.app |
| **QHands** (goat-dev8/qhands, Dec 6) | 18+, country of residence | Worker or owner Browser Wallet, V&A V1; re-read at release | Global | qhands-api.onrender.com |
| **Decline Receipts** (ardianreffa, Dec 5) | 18+ required; EU residence shown | Owner once; reused 30 days; "inspired by V&A (not its official implementation)" | Single seller gate | https://decline-receipts.up.railway.app |
| **Viale** (neromtoobad/viale, Dec 3) | 18+ for 18+ shops; **business identity proof** (legal name and country) for shops | Human per purchase via Browser Wallet (the ID app path failed); shop owner proves its business | Per shop type | https://viale.nerom.site |
| **Countersign** (TheWeirdDee, Dec 6) | 18+ | Owner, Browser Wallet; "Sites can also ask the owner to prove an attribute" | **Yes.** Per-site rules: "allow, charge, rate-limit, require an owner proof, ban an owner" | https://countersign-live.vercel.app |
| **Cosignet** (efeberk21, Dec 5) | Mentions "sellers may additionally ask the owner for zero-knowledge attribute proofs (age, residence)" as a fleet feature | Owner | Stated, not demonstrated | No live URL; demo video "coming" |
| **Signet** (arome3, Dec 5) | 18+ bound to one order (Verify & Pay); company proof | Owner wallet | Per order | Not found |
| **PayOnce** (mohamedwael201193, Dec 6) | 18+; business name proof for payees | Visitor wallet or "hosted scoped prover" | Per pay step | https://payonce-tau.vercel.app |
| **Herald** (levithefirst, Dec 4) | "a real, accountable person" (one V&A statement) | Badge owner | Global | https://useherald.vercel.app |
| **Cachet** (Prashant-Mishra-12569, Dec 3) | Registered company (legal name, country) | Company wallet | n/a | https://getcachet.site |
| **HumanLink** (Bobo2005, Dec 3) | `jurisdiction:EU_EEA`, `age:>=18`. **The agent adapts to a verified EU vendor after a block.** | "Owner-signed Ed25519 ... attestation" (not a real ZKP) | Per vendor | Not found |
| **Mandate** (linmu115), **Aegis402**, **VeriGuard CCD**, **devbox-zero-ops**, **Margin**, **ProxID**, **bounty-gate**, **Sommelier Terverifikasi**, **khrisdidukh/concordium-agents** | Mostly 18+; some "EU resident" or "non-sanctioned jurisdiction" | Mostly owner wallet; several only claim it | Mostly global | Mixed |

**What is already taken:**
- An 18+ gate.
- 18+ plus EU residence.
- Outside-embargo or sanctions-country (Fizzl, Veriflow).
- Per-seller fact lists enforced at the facilitator, with a "prove once" memory (Fizzl).
- Per-product legal thresholds (Ikaraja, 18 vs 20).
- Business identity proofs (Viale, Cachet, PayOnce).

**Still open, as far as the sweep shows:**
1. One agent errand across **several merchants with different policies, on one screen**, each answered with only its own fact, plus an **owner-side live feed** of every payment and its reason. Nobody shows the owner what was disclosed to whom.
2. A **21+** US threshold. Every rival uses 18+; Ikaraja uses 20+.
3. **Combining the registry lifecycle with attributes at the co-sign moment:** agent Active, payTo equals `agentWallet`, owner equals the proof's account, attribute true. Then show that one revoke shuts every merchant at once. Fizzl verifies payer facts but is a facilitator, not agent-registry-centric. Veriflow comes closest on the per-payment re-check.
4. **"Existing customer of this broker"** as a merchant-issued Web3 ID (CIS-4) credential next to identity-provider attributes. Correction (critic, Dec 6): Fizzl's mandate is a CIS-4 credential held by the agent's own key; the agent proves it per payment with the owner's one-time adult proof, and it "also covers a seller's `extra.buyerProof`" (`raw/crit-v3-fizzl-readme.md`, `raw/crit-v3-fizzl-mandate.md`). A broker-issued customer credential is still not in any README we read.

---

## 6. What would make a judge see this as big

Attribute proofs alone will not stand out: fifteen entries prove 18+, and Fizzl already lets each seller name the facts it needs and enforces them at a live facilitator. What would stand out is **one agent, one errand and four merchants, each with a different legal rule, answered in one run**:

| Merchant | Rule | Source |
|---|---|---|
| US wine shop | 21+ | Cal. B&P 23661.3 |
| EU-only service | EU residence | DSA / geofencing |
| Broker | Existing customer, shown with a broker-issued credential | CIS-4 |
| Any shop | Outside embargo | OFAC |

Each answer is a Concordium proof of exactly that fact, anchored on chain as a VRA and a VAA, so each has its own CCDExplorer link. The owner's live feed shows, line by line, what each merchant learned and what it did not learn. That ledger of what was withheld is the visual nobody has.

It also answers a gap in the market. OpenAI bans these goods, and ACP and UCP can only return `age_verification_required` and hand the errand back to a human. Concordium's own Nov 25 article says the agent still needs the owner's tap "until [the Agent ID Service] ships". Showing that tap disappear, honestly, would turn the roadmap's "ZKP ID backed x402" and "AI Agent IDP" into a working testnet flow. The honest version needs a pre-proved, owner-account-bound proof, re-checked against the chain at every co-sign. One revoke ends it at every merchant at once, which brings back our revocation story (75% of merchants call real-time revocation critical) as the closing beat instead of the whole demo.

Use the real numbers ($77.5B of Cyber Week influenced by AI, payment requests by agents up 145.5%) sparingly. Never claim compliance.

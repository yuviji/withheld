# Part A: Agentic checkout and payment protocols vs age-restricted and regulated goods

Researched Dec 5–6, 2026 (read-only). Spec repos were shallow-cloned into `/tmp/sh-v3-research/dl-*` and grepped. The date of the last commit is given for each. Quotes are verbatim from the source named. Where a quote comes from a fetch summariser (WebFetch) rather than raw text, it says "(via fetch)". Anything I could not open is marked **NOT OPENED**.

## TL;DR

- **Most protocols do one of two things with restricted goods:** the platform bans them outright (OpenAI), or the protocol defines an error code ("age verification required") that hands the buyer back to a human or the merchant's own checkout (ACP, UCP).
- **No protocol carries a verifiable "buyer is over 18/21" attribute.** None carries a verifiable "resident of X" attribute either.
- **Location signals are unverified hints.** These are an IP-derived country (OpenAI), a country code and ZIP code in contextualData (Visa TAP), and UCP's `context` (explicitly "not authoritative").
- **Identity of the agent and of the principal is well covered.** Visa TAP, KYAPay, Mastercard Agent Pay/Verifiable Intent and AP2 all cover it, mostly as an identifier plus optional PII (email, phone, name), sometimes hashed or masked.
- **Sanctions are only addressed as a process.** KYAPay's `aml` claim lists the screening *methods* applied (`ofac`, `sanc`, `watch`, `pep`, `adv`), not a result. The CDP x402 facilitator screens wallet *addresses* (OFAC/KYT) on its side; the merchant receives no attribute.
- **Two structures could carry such a claim, but neither defines one.** UCP's generic `context.eligibility` claim plus verification-Action pattern, and the SD-JWT selective disclosure in AP2/Verifiable Intent, are the right shape. Neither defines an age, residency or sanctions attribute or a privacy-preserving proof format for one.

---

## 1. OpenAI + Stripe: Agentic Commerce Protocol (ACP), ChatGPT Instant Checkout

**Platform policy: outright prohibition.** https://openai.com/policies/commerce-policies/, page shows "Updated: September 29, 2026" (via fetch). Prohibited items include:
- "Alcoholic beverages (over 0.5% ABV) or kits enabling distillation"
- "Tobacco products" and "Nicotine products" (vaping products, nicotine pouches, e-liquids)
- "Gambling services that enable wagering money or items of value"
- "Firearms, ammunition, and firearm accessories"; "Illegal or age-restricted weapons" where restricted by law; "Self-defense weapons"
- "Illegal or regulated drugs" (including cannabis/THC)
- "Adult sexual products"

The page does not mention age verification or buyer verification.

**Product feed spec:** https://developers.openai.com/commerce/specs/feed and `/commerce/specs/file-upload/products`, no date shown (via fetch).
- `age_group` (kids/adult): "This is a product attribute, not a purchase-age restriction."
- Compatibility notes: "Warning and age-restriction fields do not establish purchase restrictions."
- Checkout opt-in is `is_eligible_checkout`.

**Buyer data received by the merchant**
- In the Accept payments "Handling risk" table, `ip-country` is "Two-letter country code estimated from the IP address observed for the user." (llms-full.txt, via fetch)
- Sign in with ChatGPT identity scopes are "`openid profile email`": a stable account identifier, name, email and picture. There are no age or country claims (https://developers.openai.com/siwc/quickstart, no date).

**ACP spec** (github.com/agentic-commerce-protocol/agentic-commerce-protocol, main last commit Jul 17, 2026; versions 2025-09-29 to 2026-04-17, plus `unreleased`).
- The `Buyer` object (2026-04-17 and unreleased) has exactly these fields: `first_name, last_name, full_name, email, phone_number, customer_id, account_type, authentication_status, company, loyalty, tax_exemption`. There is no DOB, age, country/residency, sanctions or credential field.
- `MessageError.code` enum includes `"region_restricted"` and `"age_verification_required"`. These were added in PR #83 "[SEP] Add Enhanced Checkout Capabilities", merged 2026-01-24. They are error signals only; the protocol defines no way to satisfy them.
- `InterventionCapabilities.supported` enum is `["3ds", "biometric", "address_verification"]`. There is no age or ID intervention.
- I found no ACP GitHub issue or PR proposing an age credential (searched "age", "age verification").

**Verdict:** OpenAI bans the categories outright. ACP can say "age verification required" but cannot carry proof.

## 2. Google AP2 and Universal Commerce Protocol (UCP)

**AP2** (github.com/google-agentic-commerce/AP2, last commit Apr 29, 2026; spec header "Agentic Payment Protocol (v0.2)"; ap2-protocol.org front page links an "AP2 v0.2 Release and FIDO Alliance Donation" article).
- Mandates are SD-JWT VCs. The schema properties are:
  - `checkout_mandate`: `vct, checkout_jwt, checkout_hash, iat, exp`
  - `payment_mandate`: `vct, transaction_id, payee, pisp, payment_amount, payment_instrument, execution_date, risk_data, iat, exp`
  - `open_checkout_mandate`: `vct, constraints, cnf, iat, exp`. Its constraints are only `allowed_merchants` and `line_items`.
- `risk_data`: "An map of relevant risk signals collected by the trusted surface at time of mandate creation." This is untyped.
- Selective disclosure is used for payment data. The example in `docs/ap2/agent_authorization.md` reveals `card_last_four`, `card_network_code`, `credential_id`. `security_and_privacy_considerations.md`: "Selective Disclosure MUST be used to preserve user privacy."
- A repo grep for age, over-18/21, birth, residency, sanctions, OFAC, KYC, alcohol, tobacco and restricted found nothing about user attributes or restricted goods.

**UCP** (github.com/Universal-Commerce-Protocol/ucp, last commit Dec 4, 2026; most current of all).
- Food checkout status table: "`requires_escalation` | Alcohol in the basket requires ID verification … | Hand off via `continue_url`."
- Example message: `"code": "age_verification_required"`, `"content": "Orders containing alcohol require ID verification before checkout."`, `"severity": "requires_buyer_input"` (`docs/specification/food/checkout/index.md`).
- `requires_escalation`: "Checkout session requires information that cannot be provided via API, or buyer input is required … hand off to buyer via `continue_url`."
- Generic eligibility (`docs/specification/shopping/checkout/index.md`, "Eligibility Verification at Completion"):
  - "Platforms provide `context.eligibility` — buyer claims about eligible benefits such as loyalty membership, payment instrument perks, and similar. These are claims, not verified facts."
  - "UCP does not prescribe how verification occurs — proof may come from the payment credential, an Action surfaced by a negotiated extension, or any other mechanism."
  - "Unverified claims may result in incorrect pricing or unauthorized access to restricted products."
  - The worked example is a *student* verification vendor extension (`com.example.identity.student_verification`).
- `context.json`: "Provisional buyer signals for relevance and localization—not authoritative data … Eligibility and policy enforcement MUST occur at checkout time using binding transaction data. Context SHOULD be non-identifying."

**Verdict:** UCP explicitly routes alcohol to a human ID check through a hand-off. It has a generic claim-plus-verification slot that could host an age or residency proof, but no defined attribute or proof format.

## 3. Visa Trusted Agent Protocol (TAP) and Intelligent Commerce

Sources: github.com/visa/trusted-agent-protocol (last commit Oct 28, 2025) and https://developer.visa.com/docs/trusted-agent-protocol/trusted-agent-protocol-specifications (no date, "Copyright © 2026 Visa"; via fetch).
- **Agent signature** (RFC 9421 `Signature-Input`): `@authority, @path, created, expires, keyid, alg, nonce, tag` (`agent-browser-auth` / `agent-payer-auth`). It carries no consumer data.
- **Agentic Consumer Recognition Object:**
  - `nonce, idToken (JWT), contextualData, kid, alg, signature`
  - `contextualData` = `countryCode` ("2-digit country code as per ISO 3166-1 alpha-2"), `zip`, `ipAddress`, `deviceData`
  - ID token claims are `iss, sub, aud, exp, iat, …, phone_number (obfuscated), phone_number_verified, email (obfuscated), email_verified, phone_number_mask, email_mask`
- The fetch reported no age, DOB, residency, sanctions or verified-attribute field. `countryCode` is device/contextual data, not attested residency.
- The repo README says merchants receive "verifiable consumer identifiers, Payment Account References (PARs) … loyalty numbers, emails and phone numbers".

**Verdict:** agent and consumer *recognition*, not eligibility attributes.

## 4. Mastercard Agent Pay, Know Your Agent, Agent Pay Trust Framework

**NOT OPENED:** the Sep 30, 2026 press release (`/us/en/…/new-trust-and-intelligence-services.html`, and the `/europe/` copy), the "Trust for agentic commerce" white paper PDF, and the Agent Pay product page. mastercard.com returns HTTP 403 to WebFetch and to curl. From search-engine snippets only (unverified):
- The new services form "the intelligence layer of Mastercard's Agent Pay Trust Framework, which brings together identity, intent, controls, execution and intelligence"
- A probability score that a transaction was agent-initiated
- Mastercard is working with Skyfire as a KYA provider
- The product page says "Only registered agents can transact — governed and traceable with Mastercard network tokens."

**Opened:**
- https://developer.mastercard.com/merchant-cloud/documentation/tutorials-and-guides/agentic-commerce-guide/23/ (no date; via fetch). Agent Pay is a "Tokenized payload containing DSRP cryptogram and card metadata". Verifiable Intent "Links the consumer's verified identity, the agent's original instructions, and the transaction outcome". The page does not mention age verification or restricted goods.
- **Verifiable Intent spec** (github.com/agent-intent/verifiable-intent, last commit Apr 20, 2026; the Mastercard + Google open spec):
  - L1 credential claims: `iss, sub, iat, exp, vct, cnf, pan_last_four, scheme, card_id, _sd_alg, _sd`
  - The only selectively-disclosable user claim is `email` ("Disclosed only when needed for user identity verification")
  - The Issuer (bank/network) is "Responsible for user identity verification and L1 signing"
  - No age, residency or sanctions claim

**Verdict:** the issuer KYCs the cardholder, but only card and identity binding is exported. No eligibility attributes.

## 5. Skyfire KYAPay (IETF individual drafts)

Source: draft-skyfire-oauth-kyapay-token-04, 16 Nov 2026, expires 20 May 2027, authors Agarwal and Jones; https://datatracker.ietf.org/doc/html/draft-skyfire-oauth-kyapay-token-04.

**Claims**
- Top level: `iss, sub, aud, iat, jti, exp, tdm, ori, env, tsi, itg, cnf, hid, apd, aid, scope, tpr, tps, amt, cur, val, mnr, stp, sti`
- `hid` ("human identity claims"): `id, email, given_name, middle_name, family_name, phone_number, organization_name, verifier, verified, verification_id, ivm, amr, auth_time, aml`
- `aid`: `id, name, creation_ip, source_ips`

**Attributes:** no age, DOB, country/residency or sanctions-*result* claim.
- `verified`: "When present, the value MUST be `true`."
- `ivm` = identity verification methods (draft-skyfire-oauth-id-verification-01). Values: `dbv`, `dbvm`, `dig`, `phy`, `sec`, `inp`, `vid`.
- `aml`: "A JSON array of the anti-money laundering and counter-terrorist financing methods applied to the human principal." Values from draft-skyfire-oauth-aml-methods-01 (2 Oct 2026): `ofac`, `sanc`, `watch`, `pep`, `adv`. That draft: "values might indicate that both sanctions screening and watchlist screening methods were used". These are methods, not an outcome.
- Also: "The absence of any of them does not indicate that a method was not used."

**Privacy (§7):**
- "By default, a KYA token identifies the human principal only by hid.id."
- PII sub-claims: "issuer MUST NOT include any of them unless a Target requires it for the action at hand and the principal has authorized its disclosure"
- "The principle of minimal disclosure should be employed."

**Verdict:** the closest to "verified human plus screened" of any protocol, but binary or method-level, issuer-trusted, with no age or residency predicate.

## 6. x402 (Coinbase / x402 Foundation)

Source: github.com/coinbase/x402, last commit Oct 15, 2026.

**Spec:**
- Extensions: `bazaar, builder_code, eip2612_gas_sponsoring, erc20_gas_sponsoring, extension-auth-hints, extension-offer-and-receipt, http-message-signatures, payment_identifier, sign-in-with-x`. None carries buyer attributes.
- `sign-in-with-x`: "CAIP-122 compliant wallet-based authentication … Clients prove control of a wallet address". This proves control of a wallet address, not attributes.
- `auth-hints`: discovery metadata for OAuth credentials, which "do not travel inside the x402 `PaymentPayload`".
- There is a `scheme_exact_concordium.md` scheme. Its "Sender identity" rule only requires a valid Concordium account address; no identity attributes are checked.

**Compliance:**
- Repo `docs/dev-tools/facilitators.md`: "CDP Facilitator | Coinbase-hosted facilitator with KYT/OFAC checks on every transaction".
- `docs/faq.md`: "Private facilitators for enterprises that need custom KYT / KYC flows."
- https://docs.cdp.coinbase.com/x402/seller/facilitator (no date): "OFAC and Know Your Transaction (KYT) checks identify and decline payments involving sanctioned or high-risk addresses."
- Privy recipe (https://docs.privy.io/recipes/agent-integrations/x402-sanctions-screening, no date) screens the *payee* (`to` in `TransferWithAuthorization`) against a denylist. It says "Privy is infrastructure, not a compliance program."

**Verdict:** sanctions are handled as address screening inside the facilitator. Nothing about the payer's owner reaches the merchant.

## 7. Others (optional)

- **PayPal agentic commerce terms** ("Product Catalog and OMS Access License Agreement", https://www.paypal.com/storesync/legal/terms; PDF metadata dated Jan 12, 2026).
  - The Product Package includes "legally required consumer disclosures … (e.g., … age restrictions …)".
  - "Products and items prohibited by PayPal's Acceptable Use Policy shall not be included in the Product Package."
  - Age restrictions are a merchant disclosure, not a buyer check.
- **Shopify Agentic Storefronts:** search snippet only, not opened. ChatGPT users "complete their purchase on your online store checkout in a ChatGPT in-app browser", so any age gate stays on the merchant's own checkout. I found no Shopify restricted-goods statement specific to agents.
- **Klarna:** not researched (time).

## Bottom line: the gap

No protocol checked here (ACP, OpenAI Instant Checkout, AP2, UCP, Visa TAP, Mastercard Agent Pay/Verifiable Intent, KYAPay, x402) lets the agent present a privacy-preserving, verifiable *predicate about its owner* to the merchant at checkout, such as "over 18/21", "resident of the EU or of country X" or "not on a sanctions list".

What exists instead:

1. **Category bans.** OpenAI prohibits alcohol, nicotine, gambling, firearms, self-defence weapons and cannabis outright.
2. **Hand-offs to a human.** ACP and UCP have `age_verification_required`, and ACP has `region_restricted`; UCP pairs them with `requires_escalation` → `continue_url`.
3. **Identity, not attributes.** Visa TAP, KYAPay, Verifiable Intent and AP2 carry identifiers, masked PII, and a `verified: true` flag. KYAPay additionally lists which ID and AML *methods* were used.
4. **Unverified location hints.** IP country, `countryCode`, UCP `context`.
5. **Address-level sanctions screening.** This happens inside the x402 facilitator and is invisible to the merchant.

**Closest hooks for such an attribute:**
- UCP `context.eligibility` plus a negotiated verification Action. The spec explicitly leaves proof format open and mentions "restricted products".
- SD-JWT selective disclosure in AP2 and Verifiable Intent (the plumbing exists; no age or residency claim is defined).
- KYAPay `hid` (it could add predicate claims; it currently has none).

Caveats:
- Mastercard's own pages were not opened (403).
- Klarna was not checked.
- Absence findings rely on grepping the current spec repos and on the fetched doc pages. Private partner docs, such as OpenAI merchant onboarding or Visa Intelligent Commerce APIs behind login, may differ.

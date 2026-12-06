# Part B: legal and regulatory quotes (researched Dec 5, 2026)

Read-only web research. Quotes are exact unless marked as a paraphrase. "Opened" means I fetched the primary text myself. Where an official page blocked automated fetches (HTTP 403), I say so.

---

## 1. US: online alcohol and vape/tobacco sales (age check at the sale and at the door)

**Federal (TTB):** TTB leaves age rules to the states.
- TTB General Alcohol FAQ G3 (opened): TTB "does not enforce laws about selling or serving spirits, wine or beer to consumers." / "Usually, State governments regulate persons selling or serving spirits, wine or beer to consumers." / "This includes the minimum legal age..."
  https://www.ttb.gov/faqs/general-alcohol

**California, Business and Professions Code s. 23661.3 (wine direct shipper permit)** (opened, via CDTFA's mirror of the statute):
- (b)(1): "Sell and ship wine to any person 21 years of age or older for their personal use and not for resale."
- (b)(2), the required package label: "CONTAINS ALCOHOL: SIGNATURE OF PERSON AGE 21 YEARS OR OLDER REQUIRED FOR DELIVERY."
- (b)(3): the permit holder "requires the carrier to obtain the signature of any individual 21 years of age or older before delivering"
  https://cdtfa.ca.gov/lawguides/vol3/abtl/abtl-code-23661-3.html

**Carrier (UPS), NOT OPENED.** ups.com returned "Access Denied" to automated fetches. The search snippet (paraphrase, verify by hand before quoting) says that UPS spirits shippers must sign the "UPS Agreement for Approved Spirits Shippers" and "verify that the purchaser is of legal age", and that every shipment must use "UPS Delivery Confirmation Adult Signature Required", meaning the signature of an adult 21 or older, with government photo ID.
  https://www.ups.com/us/en/support/shipping-support/shipping-special-care-regulated-items/prohibited-items/spirits

**PACT Act, 15 U.S.C. s. 376a(b)(4) (opened, Cornell LII).** These rules cover both the sale and the delivery:
- At the door, sellers must ship by a method that requires "the purchaser placing the delivery sale order, or an adult who is at least the minimum age ... to sign to accept delivery of the shipping container at the delivery address", and the signer must show "a valid, government-issued identification bearing a photograph of the individual".
- At the sale, the seller "shall not accept a delivery sale order from a person without— (I) obtaining the full name, birth date, and residential address of that person; and (II) verifying the information ... through the use of a commercially available database or aggregate of databases, consisting primarily of data from government sources".
  https://www.law.cornell.edu/uscode/text/15/376a
- Vapes are covered. 15 U.S.C. s. 375 (opened) counts "an electronic nicotine delivery system" as a "cigarette" (s. 375(2)(A)(ii)(II)), and s. 375(7) lists "an e-cigarette; ... a vape pen".
  https://www.law.cornell.edu/uscode/text/15/375
- ATF's own pages (atf.gov/alcohol-tobacco/vapes-and-e-cigarettes) returned 403 and were not opened.

**Line you can use:** US law already requires two checks, one at the sale and one at the door: verify age when the order is placed, then collect an adult signature with photo ID at delivery (15 U.S.C. 376a; Cal. B&P 23661.3).

---

## 2. UK

**Online Safety Act 2023, s. 12(6) (opened, legislation.gov.uk):**
- "the age verification or age estimation must be of such a kind, and used in such a way, that it is highly effective at correctly determining whether or not a particular user is a child."
  https://www.legislation.gov.uk/ukpga/2023/50/section/12

**Government press release, 24 July 2025 (opened):**
- Platforms "must implement highly effective age assurance to prevent children from accessing said content." Methods named: "facial age estimation, photo-ID matching, or credit card checks." The content covered is pornography and material promoting self-harm, suicide or eating disorders. These duties are enforceable from 25 July 2025.
  https://www.gov.uk/government/news/whats-changing-for-children-on-social-media-from-25-july-2025
- **Ofcom NOT OPENED.** ofcom.org.uk returned 403 for every page, including "Online age checks must be in force from tomorrow" and "Age assurance duties under the Online Safety Act". Search snippets say Ofcom set "no numerical thresholds" for highly effective age assurance and give facial age estimation and open banking as examples.

**Online knife and crossbow sales, Crime and Policing Act 2026 factsheet (opened; GOV.UK, updated 30 Sep 2026):**
- "At the point of purchase, online sellers of knives and crossbows will be required to check a photographic identity document" (plus a current photo of the buyer).
- "At the point of delivery, the courier must check the photographic identification document" (to confirm the recipient is 18+ and is the buyer).
- Commencement date: the factsheet does not give one.
  https://www.gov.uk/government/publications/crime-and-policing-act-2026-factsheets/crime-and-policing-act-2026-knife-crime-and-crossbows-factsheet
- Background (search result, not opened): the Home Office news story from Jan 2025, "Ronan's Law", describes the same two-step check: https://www.gov.uk/government/news/ronans-law-to-see-toughest-crackdown-yet-on-knife-sales-online
- I did not research Challenge 25 or the Licensing Act. Challenge 25 is retail practice, not statute.

---

## 3. EU age verification blueprint / app

- **Policy page (opened):** "The age verification solution allows users to prove they are over 18 without sharing any other personal information." It is "built on the same technical specifications as the European Digital Identity Wallets". Member States may customise it "without the possibility, however, to change the privacy-preserving features." The page also lists "15 April 2026: feature-ready".
  https://digital-strategy.ec.europa.eu/en/policies/eu-age-verification
- **FAQ (opened; showed "last update" 18 May 2026, though a link on another page listed 10 Nov 2026):** the platform receives only "'Age over 18': true". "No name, no birthday, or any other data is saved." It is "based on state of the art zero-knowledge proof technology", and "the different transactions by the same user are not linked." The Commission names "7 frontrunners (Cyprus, Denmark, France, Greece, Ireland, Italy, Spain)". "the solution will be available across the EU by the end of 2026."
  https://digital-strategy.ec.europa.eu/en/faqs/eu-age-verification-solution
- **Timeline:** v1 prototype 14 July 2025; enhanced v2 10 Oct 2025.
  https://digital-strategy.ec.europa.eu/en/news/commission-presents-guidelines-and-age-verification-app-prototype-safer-online-space-children (pub. 14 Jul 2025, upd. 10 Oct 2025): "No one would be able to track, see or reconstruct what content individual users are consulting."
- **29 April 2026 recommendation (opened):** the Commission is "urging EU countries to accelerate the rollout", to "make it available to citizens by the end of 2026", and to "roll it out as a standalone app or integrate it into European Digital Identity Wallets". The app lets users "prove their age without sharing unnecessary personal data".
  https://commission.europa.eu/news-and-media/news/commission-urges-fast-rollout-age-verification-app-2026-04-29_en
- The policy page also mentions an EU KIDS Act proposal from Sept 2026 that sets 15 as the minimum age to open an account. This is a side note and was not checked further.

---

## 4. DSA Article 28 and the Commission's guidelines

**Regulation (EU) 2022/2065, Art. 28 (opened, EUR-Lex):**
- 28(1): "Providers of online platforms accessible to minors shall put in place appropriate and proportionate measures to ensure a high level of privacy, safety, and security of minors, on their service."
- 28(3): compliance "shall not oblige providers of online platforms to process additional personal data in order to assess whether the recipient of the service is a minor."
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2065

**Guidelines C/2025/5519 (OJ C, 10.10.2025; adopted 14 Jul 2025) (opened, EUR-Lex):**
- Para 37: the Commission considers "access restrictions supported by age verification methods an appropriate and proportionate measure" ... "(a) Where certain products or services pose a high risk to minors ... (i) the sale of alcohol, tobacco or nicotine-related products, drugs, (ii) access to any type of pornographic content, (iii) access to gambling content."
- Para 41: "cryptographic protocols such as key rotation or zero-knowledge proofs ... constitute a suitable basis for providing age assurance without transmitting personal data."
- Para 46: providers are "encouraged to adopt double-blind age verification methods", where the platform "only receives information allowing it to confirm whether they meet the required age threshold" and the verifier "does not obtain knowledge of the services for which the proof of age is used."
- Para 43: the EU solution will be "a compliance example and a reference standard for a device-based method of age verification."
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:C_202505519

---

## 5. EU Transfer of Funds Regulation (EU) 2023/1113 (crypto travel rule) and EBA guidelines

**Regulation 2023/1113 (opened, EUR-Lex):**
- Art. 14(5), on transfers to a self-hosted address: for a transfer "exceeding EUR 1 000", the originator's CASP "shall take adequate measures to assess whether that address is owned or controlled by the originator."
- Art. 16(2) is the mirror rule for the beneficiary's CASP, for "a transfer of an amount exceeding EUR 1 000 from a self-hosted address."
- Art. 3(20): "'self-hosted address' means a distributed ledger address not linked to either" a CASP or a similar non-EU entity.
- Recital 39: the CASP "should in principle not be required to verify the information on the user of the self-hosted address."
- Art. 40: "It shall apply from 30 December 2024."
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1113

**EBA Travel Rule Guidelines EBA/GL/2024/11 (final report 4 Jul 2024, apply from 30 Dec 2024) (opened PDF):**
- Para 83: to assess whether a self-hosted address is owned or controlled by the customer, CASPs should use at least one method, including "(d) requesting the customer to digitally sign a specific message into the account and wallet software with the key corresponding to that address".
- Para 85: "Where one method on its own is not sufficiently reliable ... the CASP should use a combination of methods."
  https://www.eba.europa.eu/sites/default/files/2024-07/6de6e9b9-0ed9-49cd-985d-c0834b5b4356/Travel%20Rule%20Guidelines.pdf
- Paragraph numbers come from the July 2024 final report; check them against the translated OJ versions.

---

## 6. OFAC: Sanctions Compliance Guidance for the Virtual Currency Industry (Oct 2021; PDF metadata 13 Oct 2021) (opened PDF)

- p. 6, Strict Liability: "OFAC may impose civil penalties for sanctions violations generally based on a strict liability legal standard. This means that, in many cases, a U.S. person may be held civilly liable for sanctions violations even without having knowledge or reason to know it was engaging in such a violation."
- Geolocation: "Incorporate geolocation tools and IP address blocking controls." ... companies "should be able to use geolocation tools to identify and prevent IP addresses that originate in sanctioned jurisdictions from accessing a company's website and services".
- Screening: "Screening customer information against OFAC-administered sanctions lists, including the SDN List, at the time of onboarding" and "Screening transactions to identify addresses, including physical, digital wallet, and IP addresses".
  https://ofac.treasury.gov/media/913571/download?inline
- I did not research EU restrictive measures.

---

## 7. eIDAS 2: Regulation (EU) 2024/1183 (opened, EUR-Lex)

- Recital 59: "The European Digital Identity Wallet should technically enable the selective disclosure of attributes to relying parties. It should be technically possible for the user to selectively disclose attributes, including from multiple, distinct electronic attestations". "This feature should become a basic design feature of European Digital Identity Wallets".
- Art. 5a(4)(a) (of Reg. 910/2014 as amended): Wallets shall enable the user to "present, under the sole control of the user, person identification data ... while ensuring that selective disclosure of data is possible".
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1183

---

## Not opened / caveats
- ofcom.org.uk (all pages), atf.gov, ups.com: HTTP 403 or Access Denied. Nothing from these sites is quoted directly.
- web.archive.org is blocked for this fetcher.
- No legal advice is implied. These are statements of what the rules require, useful for copy context. Do not use them to claim that our product is compliant with anything.

# Part C: market numbers on AI-agent commerce (researched Dec 5-6, 2026)

Rules applied: quotes appear only where the page was opened (via WebFetch). "OPENED" means the primary page was read, and "SECONDARY" means only a news write-up was read. "NOT OPENED" means the site blocked the fetch (403 or timeout). Quotes are verbatim as the fetch tool returned them; the tool splits sentences longer than about 125 characters into fragments.

---

## 1. Checkout.com consumer and merchant survey: OPENED

URL: https://www.checkout.com/newsroom/consumer-demand-for-ai-shopping-is-forming-fast-but-trust-for-agentic-commerce-is-still-catching-up
Date: dateline "LONDON, UK – 9 June, 2026". The page metadata says 2026-11-19, which conflicts; cite June 9, 2026.

All four target figures are confirmed:
- Merchants: 75% say giving customers the real-time ability to revoke permissions will be critical to adoption. CONFIRMED.
- Consumers: 27% trust no organisation to operate an AI shopping agent. CONFIRMED.
- Consumers: 24% say they will never delegate purchases to AI. CONFIRMED.
- Consumers' top requirements for confidence: "spending caps (30%), instant revocation (29%), and easy cancellation (28%)". CONFIRMED.

Other figures on the page:
- "A third of consumers (33%) expect at least 10% of purchases to be AI-driven within a year"
- Merchants: 72% agree "consumers will adopt agent-led shopping faster than most merchants are prepared for."
- Merchants (UK and US): only 3% of transactions involve AI agents; 89% are actively preparing for agentic commerce.
- Consumers would let an agent spend an average of £177 per purchase without extra approval (six markets), against a £200 merchant assumption (UK and US).
- Willingness to delegate, by category: groceries 41%, household supplies 31%, financial services 15%. 57% would let an agent switch brands.
- Methodology: "six markets", but the page gives no sample size or field dates. Merchant data covers the UK and US.
- Identity and verification: the page has no figure. It mentions "authentication" only in passing.

Pitch note: our wording must say "real-time revocation", which is the Checkout.com phrase. The "instant revocation" line is the consumers' wording in the survey. Per CLAUDE.md we never call our own revoke "instant".

## 2. Adobe Digital Insights: OPENED

a) Cyber Monday 2026. URL: https://news.adobe.com/news/2026/12/us-cyber-monday-hits-record (published Tue, Dec 1, 2026)
- "Consumers spent a total of $15.6 billion online on Cyber Monday, up 9.5% YoY"
- "AI traffic to U.S. retail sites (measured by consumers clicking on a link) increased by 91% YoY" ... "and 1,373% on a two-year basis."
- "On Cyber Monday, AI traffic converted 72% better (visits that result in purchases) than non-AI traffic." ... "This is up considerably from Cyber Monday of last year, where AI traffic converted 17% better."
- "AI traffic generating 103% more revenue per visit" ... "than non-AI traffic, up from 35% last year."
- Cyber Week total: "$48.6 billion online (up 9.9% YoY)".
- Method: "over 1 trillion visits to U.S. retail sites, 100 million SKUs and 18 product categories."

b) Holiday season 2025. URL: https://news.adobe.com/news/2026/01/adobe-holiday-shopping-season (published Jan 7, 2026)
- "traffic to retail sites from generative AI tools (shoppers clicking on a link to a retail site) increased by 693.4%"
- "On Cyber Monday, AI traffic to U.S. retail sites increased by 670%."
- "Consumers spent $257.8 billion online from Nov. 1 to Dec. 31, up 6.8% year-over-year (YoY)"

Caveat: Adobe measures clicks from AI tools, not purchases made by agents. eMarketer (not opened) notes that Adobe gives no dollar figure for AI-driven sales.

## 3. Salesforce Cyber Week 2026: OPENED

URL: https://www.salesforce.com/news/?p=97369 (WordPress short link; the title is "The First Agentic Holiday Season: How Shoppers and Brands Teamed Up with AI Agents to Drive Record Cyber Week"), published Dec 3, 2026.
- "AI-powered shoppers and retailers drove $77.5 billion of a record $352 billion in global Cyber Week sales."
- "influencing nearly $1 in every $4 spent online during Cyber Week"
- "$83.5 billion in the U.S. (up 4.8% year over year)"
- "One in three retailers now have AI shopper agents live on their websites"
- "non-human traffic accounted for nearly one-third of all brand website visits"
- "brands with AI shopper agents grew sales 69% faster than traditional retailers"
- "shoppers who interacted with a brand's agent spent 54% more during Cyber Week"
- "One in five shoppers started their Cyber Week shopping with AI"
- Method: "more than 1.5 billion global shoppers across more than 89 countries", Nov 24 to Nov 30.

Caveat: "Influenced" includes recommendations and service chat, not only purchases made by agents. The Salesforce 2025 comparison ($67B, 20% of orders) comes from search snippets only; I did not open it.

## 4. Forecasts

McKinsey, "The agentic commerce opportunity" (Oct 2025). Primary: NOT OPENED (the HTML and the PDF both timed out).
- SECONDARY, Digital Commerce 360, Oct 20, 2025: https://www.digitalcommerce360.com/2025/10/20/mckinsey-forecast-5-trillion-agentic-commerce-sales-2030/
  "could generate as much as $1 trillion in orchestrated U.S. retail revenue by 2030" / "as much as $3 trillion to $5 trillion globally."
- Search snippets of the McKinsey page add that the figures "only reflect goods and do not yet include services" and exclude B2B. Not verified by opening the page.

Gartner. Primary press release (2025-10-21): NOT OPENED (HTTP 403).
- SECONDARY, Digital Commerce 360, Nov 28, 2025: https://www.digitalcommerce360.com/2025/11/28/gartner-ai-agents-15-trillion-in-b2b-purchases-by-2028/
  "AI agents will intermediate more than $15 trillion in B2B spending by 2028." / "90% of all B2B purchases will be handled by AI agents within three years." / by 2030 "20% of monetary transactions will be programmable."
- The "machine customers will outnumber humans 1.8x by 2028" line appears only in a search snippet of a 2024 Gartner abstract. Not verified.

Bain and Stripe (SECONDARY, quoted in the Akamai blog in section 5): Bain found "AI agents globally completed just 0.4% of ecommerce transactions." Stripe's chief economist said "agentic transaction volume on Black Friday was up 95%". I did not open the Bain or Stripe primaries. Morgan Stanley: not researched.

## 5. Card networks, fraud and identity

Mastercard. Primary pages: NOT OPENED (403 on every mastercard.com URL tried).
- SECONDARY, The Paypers, Sep 8, 2026: https://thepaypers.com/payments/news/mastercard-one-in-ten-shoppers-to-use-ai-by-2030
  "Mastercard has forecast that one in ten online shoppers will routinely use AI agents to buy and pay for products by 2030."
  "The report anticipates that at least three G20 regulators will introduce formal guidance on registering and monitoring AI agents by 2030" (quoted in part)
- The wording "one in 10 consumers projected to routinely use agents to make purchases by 2030" (Agent Pay and trust-services release, about Sep 30, 2026) and "300 million" appear only in search snippets. Not verified. Note that this is a forecast from futurists, not measured data.

Visa. OPENED: https://investor.visa.com/news/news-details/2026/Visa-Announces-New-AI-Stablecoin-and-Token-Innovations-to-Power-Intelligent-Programmable-Commerce-at-Visa-Payments-Forum/default.aspx (Jun 10, 2026)
- "Merchants need to know which agents can be trusted to transact on their sites."
- "The directory includes agents and merchants that Visa has verified as legitimate participants in agentic commerce." (The subtitle calls it the "Agentic Registry".)
- The release gives no figures on agentic transaction volume.

Ravelin merchant poll on the BRC site. OPENED: https://brc.org.uk/news-and-events/news/associate-insight/2026/agentic-commerce-could-shake-up-shopping-are-you-ready/ (Jun 16, 2026, by Ravelin's CEO)
- "fewer than a third (29%) of merchants agree they feel “very” prepared" ... "to handle the security and fraud implications of agentic commerce."
- "merchants need to consider whether a transaction is from a good or bad agent, and a good or bad user."
- "The only transactions they want to allow are those carried out by a trusted agent, on behalf of a legitimate customer."
- "54% of consumers say that if merchants have strong fraud protection, it builds trust and reassures them to shop with AI"
- The article gives no sample size. A search snippet says 1,504 professionals; not verified.

PayPal Agentic Commerce Pulse. OPENED: https://www.paypal.com/us/brc/article/agentic-commerce-pulse-report-findings (Apr 27, 2026)
- On liability, 46% of large enterprises and 41% of small businesses put culpability on the AI platform that executed the purchase. There is "no clear consensus".
- Nearly two-thirds say "a standardized liability framework, similar to existing chargeback rules," is urgently needed.
- Data security is the top barrier to investment at every business size.
- Sample: "498 U.S. merchants", Feb 23 to Mar 3, 2026. The segment counts (166 + 243 + 189) add up to 598, so the page contradicts itself. Do not cite the n.

Riskified. OPENED: https://www.riskified.com/?p=87009 (Oct 20, 2025, consumer survey of more than 5,000 people)
- The CMO says agents "blur the lines of accountability for fraud and policy abuse."
- "fraud rings will look to exploit gaps in identity verification, account security"
- 73% of shoppers use AI in their shopping journey; 70% are at least somewhat comfortable with an agent buying for them.
- Also OPENED: https://www.riskified.com/?p=99879 (Mar 3, 2026), which aims to ensure "every transaction and claim enacted through a merchant's AI agent is a verified identity."
- The Oct 2026 launch of "Agent Identity Risk Intelligence" appears only in search snippets. Not verified.

Akamai Black Friday 2026. OPENED: https://akamai.com/blog/trends/black-friday-2026-ai-agents-checkout (Nov 30, 2026)
- "Black Friday AI agent traffic across retailers grew 54%, while human traffic grew 31%."
- "agent-driven add-to-cart activity rose 92.1% and agent-driven payment requests rose 145.5%."
- "69% of the total AI agent traffic that Akamai observes targets retailers."
- Retailers "must be able to distinguish legitimate agentic activity from malicious automation."
- Caveat from the page: "payment activity remained minimal".

HUMAN Security 2026 State of AI Traffic report: NOT OPENED (403). Search snippets give agentic traffic +7,851% YoY in 2025, 46.6% of agentic traffic in retail, and 2.3% of agentic activity at checkout. Not verified. Deloitte (87% and 69% merchant figures): snippet only, not verified.

## 6. x402 usage

- x402.org. OPENED (page says "Last updated: 2026-10-27"). The only figure is "has processed millions of transactions." It has no live dashboard figures, so the snippet claiming 75.41M transactions and $24.24M in 30 days is NOT verified.
- TRM Labs. OPENED: https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain (published Sep 9, 2026, modified Nov 26, 2026). This is the best citation.
  - Since May 2025 on Base, Solana and Polygon: "roughly USD 52.7 million across 198.9 million settlement transactions"
  - 99.6% of it settled in USDC.
  - Agentic share is "between 0.6% and 7.5%" of USD 25.62M of screened commerce.
  - Agent volume has "stayed small, roughly USD 5,000–11,000 a month".
- The Defiant (page undated): headline "Visa's Sheffield Pegs Adjusted x402 Volume at $19M", from a joint Visa and Artemis analysis in which about 4,000 wallets drive about 90% of adjusted spend.
- Pitch implication: x402 rails exist and carry about 199M transactions, but real agent-driven payment is tiny. Frame it as early infrastructure, not traction.

## Pitch-safe lines (from opened pages only)
1. "75% of merchants say customers' real-time ability to revoke an agent's permissions will be critical to adoption." (Checkout.com, Jun 2026)
2. "27% of consumers trust no organisation to run an AI shopping agent; 24% say they'll never delegate." (Checkout.com, Jun 2026)
3. "AI and agents influenced $77.5B of $352B global Cyber Week 2026 online sales; non-human traffic was nearly a third of brand-site visits." (Salesforce, Dec 3, 2026)
4. "AI traffic to US retail sites rose 91% YoY on Cyber Monday 2026 and converted 72% better." (Adobe, Dec 1, 2026)
5. "Only 29% of merchants feel very prepared for the fraud and security side of agentic commerce." (Ravelin via BRC, Jun 2026)
6. "Merchants need to know which agents can be trusted to transact on their sites." (Visa, Jun 10, 2026)
7. "Agent payment requests at retailers rose 145.5% on Black Friday 2026." (Akamai, Nov 30, 2026)

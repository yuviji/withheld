# Platform research for scope v3 (Dec 5–6, 2026, ~midnight PT)

Read-only. Live calls were GETs or read-only MCP `tools/call`. Nothing was signed or sent. Raw captures are in this folder: `tools.json`, `cp-main.json`, `cp-test.json`, `spec-v2.md`, `scheme-concordium.md`, `fizzl-spec.md`, `pages/*.txt`.

## 1. Mainnet

**Agent Registry on mainnet: yes, live and in use.**
- Hosted MCP `contract_info {network: mainnet}`: CIS-8004 `<10082,0>`, CIS-8 `<10081,0>`, module ref `0e574737…d3eb` (the same module as testnet `<12802,0>`), admin `3z9dkoTn…`, explorer `ccdscan.io`. `agent_registry_capabilities` on mainnet lists all 41 tools, with `unavailable_tools: []` and the indexer configured. `network_status` returned finalized height 55,221,402.
- `list_agents` mainnet: **`total: 5763`**. Token 0 was registered `2026-05-27T13:50:50Z` and is Active. The newest, #5762, was registered `2026-12-05T09:21Z`. `is_active` 0 and 1 return `{exists:true, status:"Active"}`.
- Docs ([Agent Registry ref](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/index.html)) give the same mainnet indexes, but list module ref `ba03e953…`, so the contract has probably been upgraded since that page was written. [MCP service](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/mcp-service.html): "A hosted instance … runs at https://agent-registry-mcp.concordium.com with mainnet, testnet, and devnet configured." It also ships as a Docker image (`concordium/agent-registry-mcp:latest`, `MCP_NETWORK=mainnet`).
- Every tool's `network` parameter has `"default": "mainnet"`.

**Sponsored transactions (P10) on mainnet: yes.** "As of block #43582381 at 10:04:23AM GMT on the 10th of March 2026, Concordium Mainnet runs on Protocol 10" ([Concordium article](https://www.concordium.com/article/protocol-10-completes-concordiums-payment-stack)). The [docs](https://docs.concordium.com/en/mainnet/learn/transactions/sponsored-transactions.html) say: "Both parties must sign the transaction before it can be submitted", and "The transaction fee is deducted from the sponsor's account."

**x402 on mainnet: yes.**
- `@x402/concordium` 2.33.0 (the latest on npm; maintainers `carsonroscoe_cb`, `erik_cb`; repo x402-foundation/x402) exports `CONCORDIUM_MAINNET_CAIP2` = `ccd:9dd9ca4d19e9393877d2c44b70f89acb`, and its README facilitator example uses `const network = CONCORDIUM_MAINNET_CAIP2; // mainnet`.
- Fizzl runs a mainnet facilitator, but not at the testnet URL: `https://ccd-facilitator.fizzl.eu/supported` lists **only testnet** (`ccd:4221…`). The mainnet one is **`https://checkout.fizzl.eu/supported`** (200): network `ccd:9dd9…`, feePayer `4HxSuKYF…9poqQJ`, the same four extensions. Its page `checkout.fizzl.eu/facilitator` reports "Payments sponsored 42 · Today 2 / 25 a day", with mainnet sponsor fees of **6.0–8.1 CCD** per transfer. Correction for STATE.md: Fizzl's testnet host is not the mainnet one.
- Concordium-run host: `x402-facilitator.mainnet.concordium.software/supported` returns **401** `{"success":false,"error":"Unauthorized"}`. It resolves to `mainnet-eks-ingress-public…eu-central-1.elb.amazonaws.com`, the twin of the testnet 401 host, so it needs a key and its owner is unknown.

**Hosted web3id verifier for mainnet: yes.** The [create-proofs page](https://docs.concordium.com/en/mainnet/how-to/web3-id/create-proofs.html) gives mainnet `https://web3id-verifier.mainnet.concordium.software/v0/verify` and testnet `https://web3id-verifier.testnet.concordium.com/v0/verify`. A live POST `{}` to the mainnet URL got 400 "Invalid presentation format…", so it is alive. The page also warns that if you use the hosted verifier, you trust Concordium when it verifies proofs. No mainnet Verify & Access host resolves: they are self-hosted Docker (see §2).

**Costs.**
- Mainnet and testnet use the same NRG price (wallet-proxy `chainParameters`): `euroPerEnergy = 1/50000`, which comes to about **0.01055 CCD/NRG**. The protocol's EUR/CCD rate is 0.001895.
- CoinGecko now: **CCD = $0.00205 / €0.00189 / CHF 0.00174** (24h volume about $239k).
- So our testnet figures carry straight over to mainnet:

| Item | CCD | USD |
| --- | --- | --- |
| Registry write | 9–23 | $0.02–0.05 |
| Up-front balance at a 30,000 NRG limit (a lower energy limit cuts it) | ≈315 | ≈$0.65 |
| Sponsored transfer (ours on testnet: 5.32; Fizzl on mainnet: 6–8) | 5–8 | ≈$0.01–0.02 |
| Verify & Access anchor: "Every on-chain anchor (VRA / VAA) costs approximately €0.02" | | |

- Account creation: the gRPC reference says credential deployments "are free". Each identity allows `accountCreationLimit: 10` accounts.
- **Minimal credible mainnet piece:** register one agent with an owner account plus a wallet account, our facilitator sponsors one 0.01 CCD x402 payment, then a revoke followed by a refused payment. That spends about 60–100 CCD and needs about 400 CCD on hand, **under $1 in total**.

**What blocks it (human-only):**
- A mainnet account needs a real identity: "the user submits their identity documents and a selfie to a trusted third-party Identity Provider" ([V&A how it works](https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html)). The [create-identity page](https://docs.concordium.com/en/mainnet/technical-reference/wallets/guides/create-identity.html) says providers "will ask you to provide photos of identification documents and a selfie" and that a result can take "up to seven days". The providers are Notabene and DTS (DTS accepts MitID or Suomi.fi). This is KYC on Yuvraj's identity, which CLAUDE.md forbids the lead to touch.
- Real CCD means an exchange purchase: real money, and usually exchange KYC too.
- Only a human can do either. Testnet IdPs issue test identities without documents, which is what we used.
- **Cheapest piece with no KYC by us: read-only mainnet.** The co-signer runs its registry checks (`is_active`, `agent_of`, `get_metadata`) against mainnet agents through the same MCP and shows a real mainnet agent's status. It cannot sign or pay on mainnet.

## 2. How owners produce a Concordium ID proof today

- **Browser extension (Concordium Wallet for Web).** `@concordium/browser-wallet-api-helpers` 3.3.0 has:
  - `requestVerifiablePresentation(challenge, statements)`
  - the new `requestVerifiablePresentationV1(request: VerificationRequestV1.Type)`, "with Verification Request Anchor"
  - `requestIdProof`, which is `@deprecated`

  The create-proofs page names only Concordium Wallet for Web as letting verifiers request presentations.
- **Mobile: the Concordium ID app or the Concordium Wallet, over WalletConnect (Reown).** "Scanning the code instantly establishes a secure WalletConnect connection between your system and the user's ID app" ([how it works](https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html)). `@concordium/wallet-connectors` (0.10.0, Nov 25, 2026) is "the preferred all-in-one library", covering the extension and mobile via WalletConnect.
- **Verify and Access (V&A)** is Concordium's merchant product. "The Concordium Verifier Service is … an open-source, self-hosted software package … distributed as a Docker container. You host it within your own Virtual Private Cloud" ([integrate](https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/integrate-verification-flow.html)). The flow writes an on-chain VRA (request anchor) and then a VAA (audit anchor), with "Every internal user ID … explicitly linked to a VAA transaction hash."
- **Concordium ID app** (iOS and Android, launched Aug 2025) is aimed at age checks. "Businesses Can Now Add Age Verification in Days, Not Months" ([article](https://www.concordium.com/article/businesses-can-now-add-age-verification-in-days-not-months)) offers "A dockerized Verifier service" and says "The user approves the request through the Concordium ID App, or any of our supported wallets." There is also 1-Click Verify & Pay (Bitcoin.com, RocketFuel). I found no product launched in 2026; the items are from 2025.
- **ID vs account proofs** ([select method](https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/select-verification-method.html)):
  - Verification against an ID: either app can make it. "If the user verifies with the standalone ID App, their account information is not stored."
  - Verification against an account: "verifies that the user has access to a given account … This check must be done through a wallet app, as the ID App does not have access to accounts."

## 3. Binding a proof to agent + merchant

- **The challenge carries the binding.** VPv1 context labels (web-sdk 12.1.0 `types.d.ts`) are `'ContextString' | 'ResourceID' | 'BlockHash' | 'PaymentHash' | 'ConnectionID' | 'Nonce'`. `createSimpleContext(nonce, connectionId, resourceId, contextString?)` says "a rescource ID for specifying the connected website". So:
  - merchant = `ResourceID` (origin)
  - agent = `ContextString` (for example `cis8004:10082,0:#N`)
  - per payment = `PaymentHash` (exists, but needs a wallet prompt per payment)
  - legacy v0 = `challenge = sha256(merchant|agentId|nonce)`
- **Linking the credential to the registered owner works**, for *account* credentials (`did:ccd:<net>:cred:<credRegId>`):
  - web-sdk `getAccountInfo` accepts a credential registration ID: "the node will return the account info of the account, which the corresponding credential is (or was) deployed to."
  - So the verifier resolves credId → account and compares it with the `agent_of(N).owner_account` the MCP returns. Equivalently, it checks that the credId is in the owner account's `accountCredentials`.
  - This needs gRPC. gRPC is blocked from this box (TLS dropped). The wallet proxy has no route for it (`/v0/accInfo/<credId>` and `<address>` both return 404), so do it from Vercel or Node, which must allow gRPC.
  - Use `createAccountClaims(network, credRegId, issuer, statement)`. Do **not** use `identityCredential`/ID-app proofs: they have no account, so they cannot be tied to the registry owner.
- **Not unlinkable:** the credId is public, so merchants comparing notes can link proofs.
- **Prior art (important):** Fizzl already ships exactly this as an x402 extension. `paymentPayload.extensions["concordium-buyer-proof"]` uses the challenge `sha256("concordium-x402-buyer-proof:v2|<network>|<seller origin>|<payer network>|<payer address>")`. The facilitator checks "that the credential is one of the paying account's own" and refuses with `buyer_proof_required` or `buyer_proof_invalid`. It binds to the **payer** (the agent wallet), not to the registry **owner**, and it says "it is not bound to one request … Per seller and address is what a person can make."
- **What would distinguish us:** binding to the CIS-8004 owner of agent #N plus the merchant, plus a live owner kill or pause.

## 4. x402 on Concordium: official pieces and extensions

- **Spec:** `specs/schemes/exact/scheme_exact_concordium.md` sits in coinbase/x402 (now x402-foundation). The "feePayer … is the account address of the identity that will sponsor … This is typically the facilitator." Facilitators "MUST enforce" 9 rules.
- **Package:** `@x402/concordium` and `@x402/core` 2.33.0, the latest on npm (16 versions since Jul 10, 2026).
- **Hosted facilitator:** none open from Concordium. The keyed hosts answer 401 on both testnet and mainnet. The only URL in the package is `x402.org/facilitator`, which lists no `ccd:` network.
- **Extensions (x402 v2 spec §5.1, v2.0, 2025-12-09):**
  - "Extensions enable modular optional functionality beyond core payment mechanics. Servers advertise supported extensions in `PaymentRequired`, and clients echo them in `PaymentPayload`. The client must include at least the info received; it may append additional info but cannot delete or overwrite existing info."
  - Each entry is `{info, schema}` (JSON Schema).
  - The facilitator lists them in `/supported`: `"extensions": array … identifiers the facilitator has implemented`.
  - §7.2.1: "Facilitators MAY communicate extension-specific processing outcomes … through … the `EXTENSION-RESPONSES` header … not forwarded to buyers."
  - Core types: `PaymentPayload.extensions?: Record<string, unknown>`, and `VerifyResponse`/`SettleResponse` carry `extensions?` and `extensionResponses?`.
  - So a buyer or owner proof travels in `paymentPayload.extensions["<our-key>"]`, as Fizzl does.

## 5. A merchant running the check themselves

From `app/spike/node_modules/@x402/core` 2.33.0 `dist/cjs/facilitator/index.d.ts`:

- On `x402Facilitator`: `register(networks, facilitator)`, `registerExtension(extension: FacilitatorExtension)`, `onBeforeVerify`, `onAfterVerify`, `onVerifyFailure`, `onBeforeSettle`, `onAfterSettle`, `onSettleFailure`.
- `type FacilitatorBeforeSettleHook = (context: FacilitatorSettleContext) => Promise<void | { abort: true; reason: string; message?: string; }>`, where the context is `{ paymentPayload: PaymentPayload; requirements: PaymentRequirements }`. `onBeforeVerify` has the same shape.
- The resource server side (`x402ResourceServer`) has the same hook names, plus per-extension `ResourceServerExtensionHooks { onBeforeVerify?(declaration, ctx) → abort | {skip:true,result} ; onBeforeSettle? … }`. The comment says: "Contexts are read-only … use abort / recover return values instead of mutating."
- `@x402/concordium` README: the facilitator is `new ExactConcordiumScheme({ signer: toConcordiumFacilitatorSigner(CCD_FACILITATOR_ADDRESS, CCD_FACILITATOR_PRIVATE_KEY, …) })`, and the merchant brings its own sponsor key.
- So the same check can ship two ways:
  - (a) as a library: `x402Facilitator().register(ccdNet, scheme).onBeforeSettle(ownerCheck)`, with the merchant's own key, in the merchant's own process;
  - (b) as a hosted co-signer that holds merchant sponsor keys.

  Herald already uses the `onBeforeSettle` pattern (scope-v2 §3).

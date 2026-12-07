Release gate r1 (critic, PR #62 @ 8ebbfff): FAIL on C1, 23/27; contest PLACE. Live: Agent 1908 accepted (tx 08b4e08b…0226, sponsor paid 7.339059), consent/limit/revoke refused; Agent 1909 born 2008 refused; /judge live; /api/planner unsigned 401.
1. CI red on Node 22 (planner.test.mjs timeout) — fixed in 432e991.
2. C1: revoked agent's receipt/slip says "Active in the Agent Registry" (public/withheld/receipt-view.mjs:103 hardcoded). Use the status check / live status ("Revoked in the Agent Registry"), drop when unknown.
3. C1: landing calls /judge "The recorded judge page" (public/index.html:41) but it runs live → "The first judge page"; footer says "Concordium testnet" twice → once.
4. Checks table raw text: "proved 2026-12-07T05:58:51.528Z" → local time; born-2008 `verifier 400: "Invalid cryptographic proofs….."` → "Concordium's verifier rejected the proof: it doesn't show '21 or older'."; "The shop's 4 checks" → "The shop stopped at the proof (4 of its 9 checks ran)."
5. L4: owner app all white rounded boxes; keep the lend card as the only raised object; Limits and Fund as hairline rows.
6. N2 phone: shop "How many"/"Agent" inputs 28 px tall (need 44); bottle select clips "Ridge Line Red 201…"; footer judge link 17 px tall; owner write steps report ~1,600 px below the button on phone → show the step next to the control.
7. N3: run impeccable + deslop on the live pages and log in app/judge/DESIGN-NOTES.md (new section for the product pages).
8. Polish: owner header cramped, unformatted balance "19866.192788 CCD" (format to 2 dp with grouping); signed-out /agent needs one sentence on what the console does; ask card eyebrow "On your owner screen" inside the console; /judge has no link back to the product.
9. Grok naming: Yuvraj approved the Grok planner (Farmer, Dec 6, 8:06 PM CST) — keep.

## r2 (critic, PR #62 @ 088e5f8)
REVISE (narrow): 27/27 on renders, no hard fails, CI green; contest PLACE (WIN in reach once live). Blocker: Vercel "Deployment rate limited — retry in 24 hours", so no preview of the fixes could be graded; r3 = 10-minute check on the deployed build (landing, a revoked receipt, /judge + one 1849 refusal, /api/state, /api/planner 401). Minor: "The first judge page" (banned word) → "The earlier judge page"; /judge "co-signs only"; a since-revoked agent's paid receipt reads as if a revoked agent paid → "Revoked since this payment"; revoked owner home still shows lending/limit/fund controls; activity "from the demo treasury or another account" hedges.

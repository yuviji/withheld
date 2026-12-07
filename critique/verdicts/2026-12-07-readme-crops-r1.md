# Verdict: Withheld / README crops 03 and 04 re-shot (PR #74, r1)

- Date (America/Los_Angeles): Mon Dec 7, 2026, about 5:46 AM PST
- Grader: Claude critic (rubric: critique/CRITIC.md and critique/anti-slop.md, both re-read in full for this pass; anti-slop sections 6 and 7; STATE.md "Copy rules"; design/readme/MANIFEST.md)
- Sign-off: pending Simon
- Artifact and commit: PR #74, branch `lead/readme-shots`, head `341f043` on `61b80ee`. The PR is OPEN and MERGEABLE, and `changes`, `test` and `ci-ok` all pass. Files: README.md, design/readme/MANIFEST.md, design/readme/03-owner-agent.png (780×1364), 03-owner-lending.png (780×1433), 04-refused.png (780×1619), plus the two source shots in design/system/shots-live/.
- Checklist: 27/27 = 100%. No NOs and no hard fail.
- Band: SHIP
- **VERDICT: PASS**, with one condition: production must serve `main` at `61b80ee` or later before the repo goes public (finding 1). None of the other findings blocks.
- Contest verdict: PLACE. The crops are no longer the limit. The voiced ≤3:00 demo video still is.

## How I observed

- Read `git diff origin/main`. The commit is authored and committed as Yuvraj Lakhotia <11yuviji@gmail.com> and has no trailers.
- Opened all three new PNGs at full size. Opened the old ones from `git show origin/main:<path>` and 02-bought.png, the partner of 04.
- Cut the two full-page sources (`owner-adult-home-390@2x.png`, 780×5148, and `agent-born2008-result-390@2x.png`, 780×3590) into slices and read them, to check what sits just past each crop edge.
- Rendered README.md with `gh api /markdown` (gfm, context yuviji/withheld). Laid the result out in headless Chrome at an 838 px desktop column and a 358 px phone column (2x), measured every image box after load, and read the screenshots.
- Testnet and registry checks:
  - Registry badge-check for `JyP9X8gkw39dvwy6piEBL` returns token 1964, status Active, owner `3ySZbN2jcHcy…yRhwUz`, card fetched from `withheld-omega.vercel.app/cards/1964.json`, `hash_matches_on_chain: true`, `badge_valid: true`, and no issues.
  - Badge-check for Agent 1965 (`JyP9X9nEs4eZm5CwuBYq1`, from its live card) returns token 1965, Active, owner `3orB5NCD…6ywpPJ`, valid.
  - CCDExplorer, transaction `bab700e4…6059d8c510`: Success, CIS-8004 `register`, minted token `ad07000000000000` (= 1965), timestamp 2026-12-07 13:39:03 UTC (5:39 AM PST, the same minute as the refusal on 04), initial metadata `withheld.limit` = "25/60".
  - CCDExplorer, owner account `3ySZbN2j…yRhwUz`: balance 19,867.521659 CCD, which matches 03's "19,867.52 CCD". Agent 1964's wallet from its card is `3op6jDVy…sYiXNo`, balance 60.000000 CCD, which matches "60.00 CCD".
  - The "Lending: … lends '21 or older'" row on a fresh agent is the true chain state. `agentView` reads consent as lent while the `withheld.consent.wine` key is empty or absent (agents.mjs:105).
  - The 1965 run really used Grok. orders.mjs:10 prints "Grok planned it…" only when `planner === 'grok'`, and the source shot shows that line.
- Production check: I fetched production's `/owner`, `/withheld/pages.css` and `/withheld/pages/owner.mjs` and diffed them against the branch (finding 1).
- Copy greps on the added lines: none of the banned words in public copy. The one hit was "first pair" in MANIFEST, used as an ordinal, not a claim. No rival badge string (`JyP9XUPBKKFFfuT9d642p`) in README.md or design/readme/. No stale 1930 or `bf745374` references outside critique/.
- Not checked:
  - Agent 1964's registration hash `fedea837…c1c941`. It appears only in MANIFEST, and I had no full hash to look up.
  - The born-2008 attribute itself. It is zero-knowledge, so the chain can't show it. I checked only that the verifier refused and that the owner account matches.
  - A live run on production.

## Evidence, by check

### 1. The images: legibility, crop edges, the desktop pair, badges

- **03-owner-agent.png** runs from the top of the owner page to 20 CSS px under "Tell Agent 1964 what to buy":
  - "Withheld Owner app", the nav (Owner, Agent, Shop, Docs), "Demo owner · Fictional test identity, 21 or older", account, balance, two CCDExplorer links and "Sign out".
  - Then the hand, "Agent 1964", the official badge, "Active in the Agent Registry", `JyP9X8gkw39dvwy6piEBL`, the Agent Card and Registration links, and the button.
  - No line is cut. The right-most text, the underline of "Funding on CCDExplorer", ends at x=728 of 780.
  - With the single-agent gap fix from `62937fb`, the space between "Sign out" and the hand is now about 57 CSS px.
- **03-owner-lending.png** starts 30 CSS px above "What you lend through Agent 1964":
  - The card, with "Stop lending '21 or older' to this shop." on one line. The old crop wrapped it onto two lines.
  - Then Wallet, Wallet balance, Limit and Lending.
  - It ends 33 CSS px under the last line. In the source, "Activity" starts lower down, so nothing is cut at either edge.
- **04-refused.png** is the same layout as before:
  - Agent 1965 and 5:39 AM PST replace 1930 and 12:53 AM.
  - The registry row's detail now reads "Status read from the registry", which fixes readme-r3 finding F (the doubled "Active").
  - The crop ends on a row boundary, above the fourth row on the page ("Proof from the agent's registered owner: not checked"), as MANIFEST row 3 says.
- **Phone (358 px column, scale 0.92):** the smallest text is the lend label and the fact labels at about 13 px. The key lines ("21 or older." on the card, "Can't prove 21 or older. The shop didn't sign.", "Tell Agent 1964 what to buy") are 18 to 30 px. When stacked, 03-agent then 03-lending reads like one continuous phone page, which is the point of the new cut.
- **Desktop pair (838 px column):**
  - The owner pair is 682 and 717 CSS px tall with the tops aligned, so the bottoms are 35 px apart. The old pair was 595 and 515, 80 px apart. The new pair is clearly better.
  - Both crops have the same grey page and the same 40 px side padding.
  - The 02/04 pair is 750 and 810, unchanged from what r3 passed.
- **Badges:** the only badge strings in the new crops are Agent 1964's (`JyP9X8gkw39dvwy6piEBL`). The official Verified by Concordium badge shows only on the Active agent, and none appears on the refusal.

### 2. Alt text against the pixels

Every quoted string matches the image character for character. That covers the agent numbers (1964, 1965), "Mon, Dec 7, 5:39 AM PST", `3ySZbN2j…yRhwUz`, "19,867.52 CCD", `JyP9X8gkw39dvwy6piEBL`, `3op6jDVy…sYiXNo`, "60.00 CCD", "25 CCD a payment, 60 CCD a day", the card copy, and the four check strings. MANIFEST's alt list and its sizes (1619, 1364, 1433) match too. Two small issues are in finding 4.

### 3. README claims near the images

- "Agent 1965's was born 2008" is consistent with everything observable: the verifier refused, the owner is a separate fresh account, and the card and registry agree.
- The table row "Agent 1965 … tries the same purchase … Refused at Concordium's verifier. Nothing sent | `bab700e4…c510` (its registration)" is true, and the link opens a Success register transaction for token 1965.
- "Owner controls… a button to stop lending a fact to one shop" is shown in 03-owner-lending, word for word.

### 4. The README as GitHub renders it

The section reads in order:
1. Pitch, then 01.
2. Routes.
3. "same instruction, two owners", then the Bought/Not bought pair.
4. The GIF and the nine checks.
5. "Owner controls", then agent | lend card and facts.

The new owner pair now tells the phone story left to right: who the owner is (fictional, said on screen), their agent, the one action, then what they lend and the stop button. It is better than the old pair, which split the agent's facts away from the card it described.

## Checklist (anti-slop section 6), graded on the three new crops in the rendered README

| Item | | Reason |
| --- | --- | --- |
| S1 ◆ | YES | Owner pair: an agent with its own hand, the badge and one black button, then "21 or older." with "Stop lending". Readable in 3 s at 358 and 838 px |
| S2 ◆ | YES | The README's hero is still 01. In the pair, "21 or older." and "Agent 1964" are the largest objects, and everything else is smaller |
| S3 ◆ | YES | The lend card and the refusal are the consequential moments. The nav at the top of 03-agent is a real multi-route product's header, not a shell tour (finding 5) |
| C1 ◆ | YES | Owner balance, wallet balance, badge, owner, status, the 1965 registration and its time all checked on testnet and in the registry |
| C2 ◆ | YES | No KPI strips, meters or social proof. The facts are a plain list |
| C3 | YES | Named agents with key-derived hands, a named Demo wine shop, and "Fictional test identity" on screen |
| C4 | YES | The CCD amounts and the check count are the evidence |
| T1 | YES | 4 to 5 sizes per crop. Hierarchy by size and weight |
| T2 | YES | Sans for UI, serif for the reading line, mono for addresses and the badge string |
| T3 | YES | No caps eyebrows (the badge art keeps its own). About 13 px is the smallest at a 358 px column |
| T4 | YES | The card's reading text is about 40 characters a line on a phone, at about 1.65 line height |
| K1 | YES | Paper, ink, withheld grey, signature blue, refusal red |
| K2 | YES | Blue is used only for signatures and the badge tick. Red only for Refused and fails. Black for the one primary action |
| K3 | YES | No glow or blobs. One soft shadow, on the lend card only |
| L1 ◆ | YES | Single column. The two pairs show different states, not a card grid |
| L2 | YES | "Tell Agent 1964 what to buy" is the strongest element. "Stop lending" is secondary |
| L3 | YES | Four plain nav links on a multi-route app. No pills or live dots |
| L4 | YES | Plain surfaces and hairlines. One raised object |
| M1 | YES (N/A) | Stills |
| M2 | YES (N/A) | Not a teaser. The GIF is unchanged |
| M3 | YES (N/A) | Stills |
| W1 | YES | The product's own nouns: lend, Stop lending, Can't prove 21 or older |
| W2 | YES | No emoji or sparkles. Plain verbs |
| W3 | YES | Second person and concrete ("You prove it once for this agent…") |
| N1 | YES | Real screenshots of the real product pages |
| N2 | YES | Buttons are at least 44 px. Success, refusal and lending states are shown |
| N3 | YES | Re-shots of UI that passed in owner-flat r2 and phone-lend r1, with no new copy or styling. I saw no fresh impeccable or deslop record in the PR body, and this change doesn't need one |

Score 27/27 · hard-fails: none · NOs: none · biggest remaining risk: finding 1.

## Findings (by severity, each with the fix)

1. **Condition before the public flip: production does not yet serve the layout these crops show.**
   - Production's `/withheld/pages.css` lacks the phone-order block (`.who:not([hidden]) { display: contents; }`, `.who-head { order: 3; }` …).
   - Production's `/owner` lacks the `<div class="who-head">` wrapper.
   - Production's `owner.mjs` still shows `#agents` with one agent.
   - So a judge who opens /owner on a phone today sees the facts between the button and the lend card, and the empty gap above the hand. That does not match 03.
   - The PR body says the Vercel deploy quota refused #72's build. MANIFEST already records the condition honestly.
   - Fix: once the quota allows, deploy `main` (≥ `61b80ee`), then confirm `curl -s https://withheld-omega.vercel.app/withheld/pages.css | grep -c who-head` returns 1 or more. Re-shoot from production only if something visible differs, as MANIFEST says. Don't flip the repo public until this holds.
2. **Low: the README now shows three agent numbers.** It runs 1926 (bought), 1965 (refused) and 1964 (owner controls). On `main`, the owner pair was 1926 itself, "before its purchase", so the reader followed one agent from receipt to owner app. Nothing in the copy is false, but a skimming judge may wonder why the owner app shows a different agent.
   - Fix, either:
     - (a) If Agent 1926's demo owner session still exists, re-shoot the owner pair for 1926. It would show 42.00 CCD and the "Paid 18 CCD" activity, which is stronger proof.
     - (b) Add a short clause before the pair, for example "On a phone, a freshly created agent (Agent 1964):".
3. **Low (carried from phone-lend r1 finding 1, now visible in the README).** In 03-owner-lending, the "Lending: Demo wine shop: lends '21 or older'" row repeats the card directly above it.
   - Fix: this is Jony's call. Either hide `#agent-lending-dt` and `#agent-lending` on phones, merge, deploy and re-shoot, or accept the repeat. Don't crop the row out: the crop would then end mid-list.
4. **Nit: two alt-text strings read wrongly aloud.**
   - 04's alt has "Proof made for this shop: not checked. no valid proof" and "Agent Registry: Active: passes. Status read from the registry". The lowercase sentence after a full stop reads like a typo to a screen reader.
   - Fix: write "Proof made for this shop: not checked (no valid proof)" and "Agent Registry: Active: passes (Status read from the registry)", which also matches MANIFEST's wording.
5. **Nit, optional: the top 260 CSS px of 03-owner-agent is page chrome.** That is "Withheld Owner app", the nav, "Account on CCDExplorer", "Funding on CCDExplorer" and "Sign out". I accept it: the wordmark names the product inside the README, the "Fictional test identity" line satisfies the copy rule on screen, and cropping it would make the desktop pair 19% uneven.
   - The alt text skips the header, so if you touch the alt anyway, start it "The Withheld owner app on a phone…".
6. **Note: things I could not verify.** Agent 1964's registration hash (`fedea837…c1c941`, MANIFEST only), and the born-2008 attribute, which is zero-knowledge by design. Everything else on these images I checked against testnet or the registry.

## What would raise the odds

1. Finding 1: deploy production so the live /owner matches 03 on a judge's phone.
2. Finding 2(a): one agent from receipt to owner app makes the README's story provable in one thread.
3. The voiced ≤3:00 demo video (unchanged from r3): still the biggest lever left.

## Escalation

Final gates on anything going to Yuvraj go to Simon via Farmer. This file is not Simon's sign-off.

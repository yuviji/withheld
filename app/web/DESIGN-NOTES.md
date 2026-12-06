# Same Hands app: design notes

Designer's plan and record for the one-page app (Simon's app-e2e fixes 1 and 4, the layout half of 5, K2 and L2). Approved slip frames are untouched; the new slip states are new URL hashes on the same source file.

## Plan (written before drawing)

**Subject.** One pay-in slip for one deposit by one AI agent, filling in as the run goes.

**Audience.** A Concordium judge watching the demo video, paused on any frame. Second: someone who opens the page cold at 1440×900.

**Hero sentence (what a stranger gets in 3 s).** An AI agent pays our broker over x402; our broker reads the Concordium Agent Registry and co-signs only while the agent is Active and paying from its own registered wallet. On the slip that is: *"The AI signs. / The broker checks."* and, under the empty broker line, *"Co-signs only while Agent 1799 is Active / and pays from its own registered wallet."*

**The hero.** The slip is the first and largest thing on screen at every width. Its headline (132 px on the slip, about 86 px on a 1440 screen) is about 3× the page's largest text (28 px). Nothing else competes: no cards, no panels, no second picture.

**Named colours (the slip's, nothing added).**

| Name | Hex | Used for |
| --- | --- | --- |
| Slip pink | `#F4D6D4` | The page and the slip: one sheet of paper |
| Form red | `#C9565B` | Printed rules, the tear line, and the one destructive action (Revoke) |
| Print black | `#1B2735` | All text, and the one primary action (the next step), filled |
| Box white | `#FFFFFF` | Amount boxes and secondary buttons |
| Ink blue | `#2667FF` | Signatures only. Never on the page itself |

**Type roles.** Plus Jakarta Sans 800 for the slip headline and the product name. Inter for everything a person reads or presses (28 px for results, 18 px for everything else, never below 16 px). Geist Mono for addresses, hashes and the badge string. The slip keeps its four sizes (132/44/28/18).

**Default check (would any similar brief give this?).** The default is a dashboard: status card, three step cards, a log. Here there is one object, a slip, and three plain controls beside it that write on it. The controls are a narrow column that reads like the slip's own counterfoil, not a panel.

**Layout.**

- 1440×900: slip on the left, about 1040×650, flush with the page (same paper). A 400 px column on the right: product name, two-sentence explanation, then the three actions in run order: AI agent (Sign), Broker (Send), Owner (Revoke). Under the slip, the Agent Registry read (status, official badge while Active, paying wallet, balance, "Read again" as a text link). The six checks sit below the fold in a disclosure.
- 768: name and explanation, the slip full width, then the AI agent and Broker actions side by side, Owner under them, then the registry and the checks.
- 390: name and explanation, the slip full width as a figure, then each action stacked. Every result the slip shows is also written at full size in the step's own text, since the slip's small lines are too small to read at this width.

**States (slip hash in brackets).**

| State | Slip | Next action (primary) |
| --- | --- | --- |
| Pre-deposit, Active | `#blank`: "The AI signs. / The broker checks." Both lines empty, name and badge string under the AI line, the broker's rule under the broker line, official badge in the stub circle | Sign |
| Pre-deposit, Revoked | `#blank`, empty circle | Sign (to show the refusal at the terms step) |
| Signed and held | `#held`: "The AI signed. / Over to the broker." Blue signature on the AI line, broker line empty with the rule under it, "Signed at 14:03 CET. Not sent yet." Badge in the circle while Active | Send |
| Signed, then owner revoked | `#held`, empty circle (the badge leaves the slip the moment the registry shows Revoked) | Send |
| Accepted | `#accepted` (approved twin) | Sign another |
| Refused after a revoke | no hash (approved hero) | Sign another |
| Refused: wrong wallet, shared wallet, bad memo (and owner, card) | `#refused`: hero headline, AI signature drawn, broker line empty, empty circle, one reason line + "The broker checked and did not sign." | Sign another |
| Refused at the terms step (revoked first) | `#unsigned`: "No one signed. / The broker said no." Both lines empty, empty circle, "The registry shows Revoked. / The broker gave no payment terms.", "Nothing to sign. No transaction." | Sign |
| Registry unreadable on send | no slip; a plain error in the Broker step | Sign |
| Registry read failed on load | no slip (no badge to print); a plain error | Read again |

**Rules kept.** Official badge only for an Active agent and on the accepted twin; never on a refused or revoked slip. No timing figure on the slip or in any result. One clock, CET. No field names on the page.

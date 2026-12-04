# Hero brief: the deposit slip

Spec: `critique/jony-hero-brief.md` (Simon). This file records the plan, the references, what was built and how it grades. The earlier kill-switch version is parked in `hero-brief-killswitch-parked.md`.

## Plan (written before the frame)

**Subject.** One Swiss pay-in slip for one deposit. It needs two signatures and has one.

**Audience.** Concordium and Encode judges, then the person at a Swiss broker who approves crypto deposits.

**Primary job.** Show in three seconds that an AI agent tried to pay, and the broker stopped it by not signing.

**Hero sentence.** The AI signed. The broker didn't.

**Hero moment.** The empty broker line, beside a line signed in blue ink.

**Colours, named from the slip.**

| Name | Value | Used for |
| --- | --- | --- |
| Slip pink | `#F4D6D4` | The paper, edge to edge |
| Form red | `#C9565B` | Printed rules, box borders, tear line, dotted circle. Never text |
| Box white | `#FFFFFF` | Only the boxes that hold the currency and amount |
| Print black | `#1B2735` | All type, and the two signature lines |
| Ink blue | `#2667FF` | Signatures only. Blue means someone signed |

**Type: four sizes, three families.**

| Size | Family | Role |
| --- | --- | --- |
| 132 | Plus Jakarta Sans 800 | Headline |
| 44 | Geist Mono | Currency and amount on the slip |
| 28 | Inter, Geist Mono for the badge string | Titles, who each line belongs to, agent name, reason |
| 18 | Inter | Field captions, footer |

**Default check.** What would a similar brief give anyone?

| Default | Here |
| --- | --- |
| A payment dashboard with a red "Blocked" pill | One paper form. The refusal is a line nobody signed |
| A card floating on a desk, with a shadow | The slip is the whole frame |
| Web inputs for currency and amount | One white box per digit, as on the old slips |
| A script font for the signature | A pen stroke calculated from the payment's own bytes |
| Cream paper and a serif | Bank-form pink and a sans |
| A lock, shield or cross to say "refused" | Nothing. The gap says it |

## References

Both were fetched and looked at on Dec 4, 2026.

**1. The red Swiss pay-in slip** ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Einzahlungsschein.jpg), 623 x 282 scan)

| Convention on the real slip | Taken? |
| --- | --- |
| Pink field. The scan samples from `#FBDCD9` to `#ECC2C3` | Yes, as flat `#F4D6D4` |
| White boxes, one per digit, with the decimal point printed between francs and centimes | Yes |
| Fine dotted red lines to write on | Yes, on the stub |
| Small captions at the top left of each field, above the space to fill | Yes |
| Title strip across the top, ruled off from the form | Yes: "Receipt" and "Deposit slip" |
| Receipt stub on the left, behind a perforation | Yes, 300 px |
| Dotted circle for the counter's stamp | Yes. It is where the badge goes |
| White machine-reading zone at the bottom, with corner marks | No. We have no code line to print, and a second white area would compete with the gap |
| Crosses beside each title | No. No Swiss cross, PostFinance, Swiss Post or bank mark |
| Three languages, form numbers, print codes, account number | No. It would become a facsimile, and the numbers would be invented |
| Printed screen pattern in the pink | No. Flat colour only |

**2. SIX style guide for today's QR-bill** ([PDF](https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/style-guide-qr-bill-en.pdf), v1.1, pages 5 and 15)

| Convention | Taken? |
| --- | --- |
| Receipt on the left, payment part on the right | Yes |
| Both titles the same size, on the same line | Yes |
| Currency beside amount, each with its caption above | Yes |
| The amount sits on the same row in both parts | Yes |
| Bold caption, regular value, value slightly larger | Yes |
| Black type, no italics, no underlining | Yes |
| QR code, Swiss cross, IBAN, reference number | No |

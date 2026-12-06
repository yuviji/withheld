# Anti-slop design standard

Owner: Jony. Grader: Simon. Latest addition: section 5b, the Droov guide teardown (positive reference). Written 2026-12-04 (v1, then refined the same day). Read this before you render anything.

**Convention (same as the rest of the KB).** **[V]** = I read the linked source and the words are in it. **[I]** = my interpretation. Quotes are exact; where a post was long, I quote only the part I read in full. Evidence IDs (E1, W3, S-QNX…) point to the ledger at the bottom. Screenshots and press images are **reference only** (credited, captured 2026-12-04); do not ship them in our own deliverables.

---

## 1. Thesis

AI slop is not "AI was used" and not any one element. It is **the stack of defaults nobody chose**: the median of every landing page and dashboard the model has seen. A single purple gradient proves nothing; a page where *nothing could only belong to this product* is slop. [V: W5, W6, E3, E4, E18]

Two facts shape how we work:

1. **The floor has risen, so "looks decent" earns nothing.** Emil Kowalski: "AI has raised the floor. A decent looking design means nothing anymore, it’s the baseline." (E4). Slop Patterns' study of 260 top 2026 Product Hunt launches found 54% carry an AI-era tell, and launches with a tell got a median 456 upvotes vs 465 without: "The look earns nothing." (W3)
2. **Judges and Yuvraj spot it in about three seconds** and dunk on it (E9, E17). Our own reviews agree: Simon failed Concordium, QNX, Codegeist and PICO heroes for exactly these tells (S-CON, S-QNX, S-CG, S-PICO, S-TW).

**The fix is never "delete the gradient". It is "make a decision."** One subject, one hero moment, one primary action, real content, a palette and type chosen for this product, native to the platform it runs on. The only hero Simon let out the door in the last batch, Dead Drop, did exactly that (section 5).

Nuance we keep honest: tells measured on 44 AI-built vs 60 hand-made sites show **single tells are unreliable** (em dashes, gradients, buzzwords were *more* common on the hand-made sites) while defaults left in place (shadcn untouched, Lucide icons, no product in the hero) were the real signal (W6). So we grade *unchosen defaults and missing specificity*, not a keyword list.

---

## 2. Slop tells to ban

Each ban: **what**, **evidence**, **do instead**. IDs B1–B30. Hard-fails are defined by the checklist items marked ◆ (section 6), which cite these IDs.

### 2a. Visual defaults (public evidence)

| ID | Ban | Evidence | Do instead |
|---|---|---|---|
| B1 | Unchosen indigo/purple→blue gradient on hero, buttons or text | E1 Wathan: "I'd like to formally apologize for making every button in Tailwind UI `bg-indigo-500` five years ago, leading to every AI generated UI on earth also being indigo." E7: "Inter as the font. Purple gradient. Generic startup layout." E10, E11, E22; W1 ("the single loudest AI tell in 2026"), W4 | Derive 4–6 named colors from the product's subject (a receipt, a case file, a toll booth). If you use a gradient, one hue family, with a visible light source (W5, Refactoring UI "Emulate a light source"). Purple is fine when it *is* the brand (Phantom) |
| B2 | Gradient-text headline; one headline word in a different color | E9: "one headline word in another colour"; E15; W2 pattern A10; W7 lists "Accenting just a single word or phrase in a headline" as a tell | One color per headline. Put the emphasis in size, not paint |
| B3 | Inter (or any one neutral sans) at every level, default tracking | E7, E8: "inter on every heading", E10: "Inter font everywhere"; W1 "Inter unchosen signals nobody made a typography decision"; W2 A2 | Assign roles: display, UI, data. Keep Inter only if chosen on purpose (Linear uses Inter Display for headings and Inter for text, W11) |
| B4 | The "escape" defaults: cream page + high-contrast serif + terracotta accent; compressed-Garamond display; near-black + one acid accent | E2 Rasmus Andersson (Inter's author): "The “Garamond compressed” look-alike font of Apple Think Different fame has—unfortunately—become “the slop font”"; W7 lists cream/serif/terracotta and near-black + acid accent as clusters; W2 A21 "Reflex cream"; Simon's "navy with one accent plus Inter" (S-QNX/S-PICO, verbal note via Farmer) | Run the "would any similar brief give me this?" test (W7). Escaping one default by landing on the next is still a default |
| B5 | Glassmorphism and glow on everything; frosted rounded rectangles as the container for every thing | E15/E17 "3 floating glass cards"; W5 "Glassmorphism and glows on everything, so nothing stands out"; Apple HIG Materials: "Don’t use Liquid Glass in the content layer." (H-MAT); S-PICO "Logs list in a frosted pane" | Glass only for the floating controls/navigation layer. Content sits on plain surfaces separated by space and hairlines |
| B6 | Glowing orbs, blurred "blob" behind the hero, gradient-orb AI avatar or copilot | E5 iRetinaPro: "Rejected: a wave timeline, a glowing orb, a status module, a glow-ring dashboard. All looked like AI slop."; E16 "indigo glow, sparkle icons"; W5 "a soft blurred blob… with nothing on the page that explains the light"; S-PICO "gradient-orb copilot" | Give light a source or drop it. The assistant is a voice, a pointer, or the object it flags, not a ball |
| B7 | One radius, one shadow, one soft-grey border on every element; nested cards; rounded icon tile above every heading | E8 ("nested cards and the rounded icon tile above every heading"); W5 "One border radius and one shadow, applied to every element"; W4 "stock shadcn components at their default radius, shadow and spacing"; S-CON #2 "uniform radius, shadow and type scale" | Radius and elevation follow hierarchy (Refactoring UI "Use shadows to convey elevation", "Use fewer borders"). Delete the container before styling it |
| B8 | Grey on grey; no hierarchy between heading, label, body | W5 "Grey text on a grey background"; E17 "default spacing, and zero visual hierarchy"; W4 | Hierarchy by size and weight first, then color (Refactoring UI "Hierarchy is everything", "Don't use grey text on colored backgrounds") |
| B9 | Permanent midnight / neon halos on a dark page | W2 patterns "Permanent midnight", "Neon glow on everything" | Pick light or dark for the story. Dark is a choice when it is the room the product lives in (a lock screen, a phone call) |
| B10 | Tracked-out ALL-CAPS eyebrow over every heading; crushed headline tracking | W2 A23 "Shouting section labels"; W3: 17% of 2026 top launches; W7 "Using all caps for labels. Adding unnecessary typographic labels above content." | The heading carries the point (W3 shows the fix) |

### 2b. Content and copy defaults (public evidence)

| ID | Ban | Evidence | Do instead |
|---|---|---|---|
| B11 | Three identical feature cards; equal-weight card grids; rows of equal big numbers | E10 "3 feature cards", E9 "3 icon cards: Fast, Secure, Simple", E8; W3: 27% of 2026 top launches; W1 "Breaking this single reflex… does more to de-slop a page than almost anything else" | Lead with the one thing that sells; give the rest less room. Make the most important item visibly 3x |
| **B12** | Fake social proof: invented testimonials, "Trusted by 10,000+ teams" with no logos, gradient-circle avatars | E12 ansubkhan: "Every AI-generated landing page has the same fake testimonials." with the names "Sarah Chen", "Marcus Rodriguez", "Elena Park"; E13 '"Trusted by 10,000+ teams" (no logos)'; E14 "a trusted by row with no logos in it" | Real logos, a real quote with a real name, or nothing. For a hackathon: show a real tx hash, a real quote, a real sponsor doc field |
| B13 | Generic hype copy: "Unlock the power of…", "Build faster with AI", "Supercharge", "Seamless", "Revolutionize" | E8 'copy that says "unlock the power of"'; E19 'A landing page that says "Build faster with AI"'; E6 (350 AI words incl. "delve, vibe, seamless"); W4 'Hero copy that could sit on any product'; W5 | Say the specific claim in the product's own nouns: "$71.20 back if you sold $100" |
| B14 | Emoji as icons, bullets or in headings; sparkle icons; "✨ New" pill | E9, E6 ("no emojis"), E16, E15; W5 "A centred hero with a pill badge saying '✨ Introducing…'" | A real glyph from one icon set, or no icon. Words can be the icon |
| B15 | Hero with no product in it | W6 "the hero shows no product"; W7 "Open with the most characteristic thing in the subject's world" | Show the actual moment (the call, the receipt, the blocked tx) in the first frame |
| B16 | Scroll-fade-in on every section, hover transition on every card | E9 "everything fades up as you scroll"; W7 "fade-and-slide-up entrances on each section and hover transitions on every card are the generic default" | One orchestrated reveal. Motion only when it answers a user action (see principle P9) |
| B17 | Shadcn/Lucide left as shipped | W6: shadcn defaults on 45% of AI-built vs 5% hand-made sites, default Lucide on 66% vs 8%; W4 | Restyle tokens and swap or customize the icon set; every component earns its radius and weight |

### 2c. Tells Simon found in our own heroes (internal evidence)

These come from Simon's reviews of the first heroes. They are *our* slop, not just the internet's. Sources: S-CON = `/workspace/design-kb/projects/concordium/simon-critique.md` section 8; S-QNX, S-CG, S-TW, S-PICO = `/workspace/design-kb/projects/<event>/simon-critique.md` (qnx, codegeist, twilio, pico).

| ID | Ban | Where it came from | Do instead |
|---|---|---|---|
| B18 | App-shell dashboard (breadcrumb, tab pills, wallet chip, left rail, nav tabs) for a product whose value is a moment; a one-screen product wearing nav tabs | S-CON #1; S-PICO "Top pill… and the left icon rail: 2D app chrome" | Crop to the decision. The frame is the moment; chrome goes in an appendix |
| B19 | Three-column operator dashboard; "tour of the full product shell" (whole Jira/Confluence page as the hero) | S-QNX "Three-column panel grid… delete it as the hero. One moment, one frame."; S-CG "Full Jira shell as the hero… a panel-grid tour of Jira, not a product moment. Crop to the decision."; S-CG (Confluence) "full-page tour" | One frame, one decision. Make the held/blocked act the whole composition |
| B20 | A device and an admin console side by side | S-TW "Split layout (device + admin): makes the product look like a monitoring tool"; "Right-hand console… That is dashboard slop." | Fill the frame with the device (a hand, a lock screen). The admin view is a second, quieter screen |
| B21 | Rows of three big numbers / KPI footer strip / metric triad | S-QNX "Bottom KPI strip… metric-triad slop. If a number matters, it belongs on the moment the clamp happens, not in a footer."; S-PICO "Metric triad… If a number matters, it lives on the object that is failing."; S-TW "three status cards along the bottom: metric/status-grid clichés" | Attach the number to the object it describes. One number, huge |
| B22 | Risk, trust and confidence meters; progress-bar quotas standing in for a mechanism | S-TW "risk bar 82 / 100" ("Stripe Radar paste") and "Kill the 'TRUST 41%' bar"; S-PICO "'92% confidence' chip"; S-CON #7 "Progress-bar quota card ('420 of 2,000 today')" | Show the outcome in prose, voice, or on the object. If the mechanism is a limit, show the moment it bites |
| B23 | Floating glass panels on a perspective grid as fake spatial design | S-PICO "Three floating glass windows… a flat dashboard arranged in space", "Perspective grid floor and dark void: generic 'XR room' wallpaper" | Objects in the room or in passthrough; grabbable, volumetric. No windows at arm's length |
| B24 | AI-answer layout: sparkle "Ask" box, answer card with numbered citations, right "Sources" rail | S-CG (Decision Memory) "Big ask box with a sparkle 'Ask' button: default AI-search chrome"; "a Perplexity clone sitting in Confluence" | Show the *consequence* (a ticket blocked because it contradicts a decision), not a chatbot |
| B25 | Stacks of status pills, timelines, chips, "Live" dots, monospace timestamps as decoration | S-CON #10; S-TW "call timeline, SMS receipt… chips"; S-CG "Why / Rejected / Revisited stacks and the timeline"; W2 A36 "pulsing dot"; W3 | A pill appears only for a real state change the user must act on |
| B26 | Decorative plots and fake precision as ornament (radar with stick-figure, p99 histogram, "38 µs", "92%") | S-QNX "Polar 'KEEP-OUT / SLOW' radar… decorative robotics clip-art", "Control-loop histogram… a Grafana tile"; S-PICO "Blast-radius node graph in a rounded rectangle" | Show the real scene or no plot. Precision belongs where it is the evidence |
| B27 | Robot / sparkle icon in a rounded square as an agent's identity; letter-in-a-box avatars; green-tick credential stacks; settings toggles as a feature | S-CON #4, #8, #5, #6; E11 "robot mascot, sparkle icon" | Give the agent a specific identity (a name, a voice, a face, a case-file entry). Toggles that duplicate wallet approval are not a feature: the wallet prompt *is* the approval |
| B28 | Made-up IDs, features and placeholder names (`ccd:agent:…`, "Ledgerline", "Acme Robotics", "sanctions list", "Pause") not in the sponsor's docs | S-CON #9, #12 (and its section 3 fact-check) | Use sponsor-documented formats and endpoints; if it is not in the docs, say it is a proposal or cut it |
| B29 | Sponsor brand colors reused as the whole palette ("brand-blue white cards"), or navy + one accent + Inter as the identity | S-CON #13, #2, #3 ("blue-to-navy gradient and a translucent glass tile"); navy/Inter note relayed by Farmer from Simon | Borrow one sponsor color as a nod. Build the palette from the idea |
| B30 | Footer button row or toolbar of fat pill buttons where the real hero action is the weakest button | S-CON #11; S-PICO "three lozenge buttons (Roll back / Show diff / Page payments)… no button bar hanging in space"; S-CON "Pause" as a pink ghost | One primary action, strongest on the screen. Secondary actions are text |

---

## 3. Principles to copy

Each: the rule, the example image, the source. Image paths are under `/workspace/design-kb/references/anti-slop/`. What the image shows is in the annotation table (section 4).

| ID | Principle | Example image | Source |
|---|---|---|---|
| **P1** | **Decide before you draw.** Name one subject, one audience, one primary job and one hero moment; check the plan against "would any similar brief produce this?" Start with a feature, not a layout. | `ours/twilio-dead-drop.png` (positive); `ours/concordium-before-slop.png` (negative) | W7 Anthropic frontend-design skill ("Ground your designs in the subject matter", "Spend your boldness in one place"); Refactoring UI chapters "Start with a feature, not a layout", "Don't design too much", "Choose a personality" (https://www.refactoringui.com/) |
| **P2** | **One huge real number or sentence; size is the hierarchy.** | `press/apple-music-replay26-top-songs.jpg` ("You’ve listened for over 771,456 minutes since 2022."), `shots/cashapp-home.png` ($789.13) | Refactoring UI "Hierarchy is Everything"; Laws of UX Von Restorff and Prägnanz (https://lawsofux.com/); E5 ("big thin numbers, plain tiles") |
| **P3** | **Real content on the real device.** Real names, balances, hashes; the device is the hero. | `shots/rainbow-home.png`, `shots/apple-wallet.png` (Driver’s License, Discover cards), `shots/cashapp-home.png` | Apple HIG "Designing for iOS" (limit controls, show content); W3's fixes ("Close the books in 2 days") |
| **P4** | **Personality from the subject, not a style pack.** Illustration, object, voice or typography that only this product would have. | `shots/family-home.png`, `shots/teenage-eng.png`, `shots/rabbit-r1.png`, `ours/twilio-dead-drop.png` | Josh Puckett, Interface Craft: "Products that are loved. Interfaces that feel timeless." (https://interfacecraft.dev); Simon on Dead Drop (S-TW) |
| **P5** | **Earn your color.** A palette tied to the brand or subject; one accent for the action; any gradient owned, in one hue family, with a light source. | `shots/stripe-home.png` (ribbon), `shots/raycast-home.png` (own red stripes mark), `shots/phantom-home.png` (brand purple, owned) | Refactoring UI "You need more colors than you think", "Greys don't have to be grey", "Emulate a light source"; Linear: "a more neutral and timeless appearance" by limiting chroma (W11); Apple HIG Color: "Avoid using the same color to mean different things." |
| **P6** | **Glass only on the controls layer.** Content is plain; chrome floats above it. | `press/apple-ios26-liquid-glass-hero.jpg`, `press/apple-ios26-home-clear.jpg`, `press/apple-ios26-home-dark.jpg`, `droov/annotated/ask-empty-annotated.png` (glass on one small control only) | Apple HIG Materials (H-MAT): "Liquid Glass forms a distinct functional layer for controls and navigation elements… Don’t use Liquid Glass in the content layer." |
| **P7** | **Fewer controls, secondary on demand.** One primary action. | `shots/things-home.png`, `press/apple-asa26-Things-3.jpg`, `shots/apple-pay.png` | Apple HIG "Designing for iOS": "limiting the number of onscreen controls while making secondary details and actions discoverable with minimal interaction"; Laws of UX Hick's Law |
| **P8** | **Platform-native first.** Use the native surface and its conventions. | `press/apple-asa26-Hearing-Buddy.jpg`, `press/apple-asa26-Not-Boring-Camera.jpg`, `shots/linear-home.png` | Apple HIG; Laws of UX Jakob's Law; S-CG ("Keep Atlaskit — native is correct for this contest") |
| **P9** | **Motion answers action.** Instant feedback (press scale 0.97), ease-out, never from `scale(0)`, origin-aware, interruptible; skip it on high-frequency actions; respect reduced motion. | (a still cannot show this; see the sources' live demos) | Emil Kowalski "7 Practical Animation Tips" (E-ANIM) and his Sonner write-up (EK-2: one signature motion, interruptible transitions, velocity-based swipe); Rauno Freiberg: on command menus "it does start to feel more like cognitive burden" and "I removed motion from core interactions and suddenly felt like I was moving much faster" (W12); Vercel Web Interface Guidelines "Animations" (W13); Apple HIG Motion: "Add motion purposefully, supporting the experience without overshadowing it." |
| **P10** | **Plain, specific copy; voice with situational tone.** | `shots/apple-pay.png` ("Your cards. Secured on iPhone."), `shots/apple-wallet.png` ("Carry one thing. Everything.") | Apple HIG Writing: "Prioritize clarity and avoid the temptation to be too cute or clever with your labels."; W3 fixes |
| **P11** | **Craft lives in the invisible details, and fresh eyes find them.** Review the rendered result; the model did what it was asked and nobody looked (E18). | `shots/sloppatterns.png` (a field guide that names tells with a pen) | Rauno, "Invisible Details of Interaction Design"; Linear "Quality Wednesdays": "no one could see it" (W14); Emil: "unseen details become visible, they compound" (E-ANIM) |
| **P12** | **Tokens make bad decisions hard.** Primitives plus semantic tokens; a theme generated in a perceptual space. | `shots/vercel-home.png` (restraint from a strict system) | E20 Emil: "A good design system makes it harder for both humans and AI agents to make bad decisions."; Linear: LCH theme generation with a contrast variable (W11); Vercel Geist colors (W15) |
| **P13** | **Numbers and status live on the object they describe.** | `ours/twilio-dead-drop.png` (the sticky note is the payoff) | S-QNX, S-PICO ("If a number matters, it lives on the object that is failing") |
| **P14** | **Prose and objects, not meters.** A case file, a receipt, a sticky note carry the story and the temperature. | `ours/twilio-dead-drop.png` | S-TW ("Her Story and Disco Elysium case files — prose and objects, not meters") |
| **P15** | **Design all the states.** Empty, sparse, dense, error, loading (with a minimum visible time), destructive confirm. | (checklist item P2) | Vercel Web Interface Guidelines: "All states designed. Empty, sparse, dense, & error states."; Refactoring UI "Don't overlook empty states" |

---

## 4. Reference screenshots and what makes each feel crafted

Folder: `/workspace/design-kb/references/anti-slop/`. `shots/` are headless-Chrome captures (1440×900) of public product pages on 2026-12-04, each credited to the site. `press/` are Apple Newsroom press images. `ours/` are our own mocks for contrast. A few captures show a cookie banner (Phantom, Rabbit); I left them in rather than hide the page's real state. Annotations are [I] (my reading of what I saw), not claims by the companies.

| File | Source | What makes it feel crafted [I] |
|---|---|---|
| `press/apple-music-replay26-top-songs.jpg`, `press/apple-music-replay26-redesign.jpg` | Apple Newsroom, "Apple Music Replay launches redesigned highlight reel and all-time view" (https://www.apple.com/newsroom/2026/11/apple-music-replay-launches-redesigned-highlight-reel-and-all-time-view/) | One sentence, one bold number ("771,456 minutes"), regular-weight text around it; real artist and per-artist minutes; a color wash tied to the emotion of the moment; glass only on the mini player. This is the "3-second story" for a personal-data screen |
| `press/apple-ios26-liquid-glass-hero.jpg`, `press/apple-ios26-home-clear.jpg`, `press/apple-ios26-home-dark.jpg` | Apple Newsroom, "Apple introduces a delightful and elegant new software design" (https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) | Glass is for the controls and dock; the content beneath keeps its own clarity. Compare with our "glass card" mocks |
| `press/apple-asa26-Things-3.jpg` | Apple Newsroom, "Apple reveals the winners of the 2026 App Store Awards" (https://www.apple.com/newsroom/2026/12/apple-reveals-the-winners-of-the-2026-app-store-awards/) | A native Mac task UI with almost no custom chrome; hierarchy by type and space |
| `press/apple-asa26-Not-Boring-Camera.jpg` | same | Three screens, one object each (sticker, subject, gallery); personality from physical-feeling objects, not a glow |
| `press/apple-asa26-Hearing-Buddy.jpg` | same | Live captions as large plain chat text with small speaker labels; the transcript is the interface |
| `shots/apple-pay.png` | https://www.apple.com/apple-pay/ | A single sentence ("Your cards. Secured on iPhone."), one blue button, huge white space; no card grid |
| `shots/apple-wallet.png` | https://www.apple.com/wallet/ | "Carry one thing. Everything." Giant two-line headline; the phone is cropped at the edge showing real objects (Driver’s License, Discover) |
| `shots/cashapp-home.png` | https://cash.app | "$789.13" is the largest object in the frame, in a real phone; one green accent for one action |
| `shots/rainbow-home.png` | https://rainbow.me | The wallet itself is the hero, with believable data (an ENS-style name, a balance, a real asset list); "trade Tesla from your phone" is a concrete claim |
| `shots/family-home.png` | https://family.co | Custom illustration system with characters; personality you cannot get from a prompt for "modern crypto wallet" |
| `shots/phantom-home.png` | https://phantom.com | Big plain headline, one soft-purple CTA. Purple here is the owned brand, not a default; shows that the color is not the tell, the lack of a choice is |
| `shots/rabbit-r1.png` | https://www.rabbit.tech | A product video as the hero and a loud orange that is the brand; opinionated, memorable |
| `shots/linear-home.png` | https://linear.app | Real product UI shown instead of mock cards; near-neutral palette, dense but ordered; consistent with Linear's own redesign write-up (W11) |
| `shots/stripe-home.png` | https://stripe.com | The gradient is a physical-looking ribbon (a lit object), tied to the brand; a real customer-logo row (Amazon, NVIDIA, Ford, Coinbase, Google, Shopify); one primary action |
| `shots/raycast-home.png` | https://www.raycast.com | Dark and centered, yet owned: a signature red-stripe mark with grain, one download button, a monospace install line. The pattern is not banned; the unowned version is |
| `shots/vercel-home.png` | https://vercel.com | One black triangle as the hero; black and white only; real customer logos |
| `shots/things-home.png` | https://culturedcode.com/things/ | One app icon, one line, one link, an award badge; restraint as the personality |
| `shots/teenage-eng.png` | https://teenage.engineering | The products are the interface; each object has a distinct silhouette in a monochrome grid |
| `shots/arc-home.png` | https://arc.net | The captured page is a farewell announcement built from handwritten signatures; voice and humanity over chrome (page content as captured on Dec 4) |
| `shots/robinhood-home.png` | https://robinhood.com/us/en/ | Huge display type "Trade all in one place", one neon CTA; the category reference for our trading-angle heroes |
| `shots/jupiter.png` | https://jup.ag | **Category reference, not praise.** A utilitarian swap UI with one lime action; this is the baseline Exit Door must be *clearer* than. Dense sidebar shows how not to make a first-time user's first screen |
| `shots/uniswap.png` | https://uniswap.org | "Swap anytime, anywhere." with the swap box as the hero. The floating blurred token dots are the one decorative device; treat as a caution, not a model |
| `shots/sloppatterns.png` | https://sloppatterns.com | Editorial serif, a pen-circled example: the clearest public catalog of tells, including agent-oversight patterns relevant to Tollgate |
| `ours/twilio-dead-drop.png` | our mock, `/workspace/design-assets/pitches/twilio/dead-drop.png` | **Positive example.** See section 5 |
| `ours/concordium-before-slop.png` | our first mock, `/workspace/design-assets/pitches/concordium/trusted-agents-before.png` | **Negative example** for B18, B7, B27, B28, B29, B30 |

---

## 5. Worked examples from our own board

**Positive: Dead Drop (Twilio Track 2).** Simon's verdict: DESIGN GATE **PASS**, "the only hero in this batch I would let out the door" (S-TW). Why it works [V from S-TW, I for mapping]:

- A **case file** (typewriter prose, stamp "CALL 3") carries the whole story: P14.
- A **redacted name** (black bar over "Real name") is a character beat, not data: P4.
- A **Hotel Ruby sticky note** on a red string is the payoff; the audience waits for it: P13.
- No glass panels, no gradient orb, no operator grid: avoids B5, B6, B19.
- One composition: the call on the phone and the file beside it, both about the same moment (S-TW).
- Simon's one required fix even on a pass: **remove the "TRUST 41%" bar** (B22), and optionally make the file a little messier. We keep the lesson: a pass can still have one leftover widget.

**Positive references from Simon's reviews:** Praxis (Hack the 6ix 2026, "a physical rehab task you can see, not a cockpit", S-QNX) and DeadlineWatch (proof as a before/after miss-rate, S-QNX); Compliant Workflows and File Approvals for Jira (S-CG); iOS Live Voicemail / Call Screening ("the transcript is the interface", S-TW).

**Negative: first Concordium Trusted Agents mock.** Simon logged 13 tells (S-CON section 8): app shell, five equal cards, blue→navy glass hero, robot-in-a-square, green-tick stack, toggles, quota bar, letter avatars, placeholder names, pastel pills, weak hero button, invented identifiers, sponsor colors as palette. All are now bans B18, B7, B5, B27, B22, B25, B28, B29, B30.

**Negative: Spatial War Room (PICO), QNX Leash, Change Gate, Decision Memory, Tollgate Line console.** Mapped to B19–B26 above, with Simon's element-by-element notes in each file.

---

## 5b. Droov guide: a positive reference Yuvraj called "not horrible"

**Site:** https://guide.droov.info/ ("Guide to Getting Technical", a 2026 essay for non-technical first-time builders). **Captured** 2026-12-04 by my own headless Chrome run (desktop 1440×900, mobile 390×844 @2x; landing, empty ask, typed, asked; videos and frame sequences). **Full teardown with every measurement:** `references/anti-slop/droov/TEARDOWN.md`. **Applied to each redesign:** `references/anti-slop/droov/APPLY.md`. All files are under `/workspace/design-kb/references/anti-slop/droov/`.

What it is: one white page, a 680 px column of serif prose with a sans title, and a 72 px illustrated portrait docked top-right. "Ask the guide" is **not a chatbot page**: you click the portrait, type into one input, and the answer is *inserted into the essay under the paragraph it explains*, after the page scrolls there and a pale blue sweep highlights it.

**Measured specs (desktop):** body Newsreader 20 px / 400 / line-height 33 px (1.65) / measure 680 px = **66 characters per line**; H1 Geist 56 / 650 / 1.04 / -0.035em; H2 Geist 32 / 650 / 1.15 / -0.03em; labels Geist 12–14.4 px; one pixel face (Silkscreen 13 px) for section numerals only. **Palette (all of it):** #ffffff, #171717, #2b2b2b, #737373, #e5e5e5, and **#2563eb** as the only chromatic color (progress bar, link underline at 45% alpha, active TOC, section numerals, "You asked", hint dot, focus ring). Pure white is **81.9%** of the landing frame and **95.0%** of a mid-article frame. Zero cards around text; 0 emoji and 0 em dashes in a 2,257-word article. The glass appears once, on the small floating ask control (blur 18 px, saturate 1.8), never on content. Timing: bubble opens in .5 s with a spring `cubic-bezier(.34,1.56,.64,1)`; the model call took **4.49 s (desktop) and 4.32 s (mobile)** in my single runs; highlight sweep 2.6 s; intro dissolve ~1.35 s, once per session, skippable, never with reduced motion.

| Annotated image | What to look at |
|---|---|
| `droov/annotated/desktop-landing-annotated.png` | Hero image, title, 66-character body, TOC, docked guide: hierarchy by size and space; no card, no gradient |
| `droov/annotated/ask-empty-annotated.png` | The empty ask state: label + input + send arrow, 0 chips, 0 greeting, 0 history |
| `droov/annotated/asked-state-annotated.png` | The answer lands in the essay with a 2 px accent rule, muted "You asked" echo, and a remove ×; no transcript, no "AI" label, no sources rail |
| `droov/annotated/mobile-3up.png` | Landing, empty ask, and asked on a 390 px phone: the same decisions at 18 px / 40 characters per line |

### Transferable lessons (D1–D8)

| ID | Lesson | Measured evidence | Anti-slop link |
|---|---|---|---|
| **D1** | **Empty until asked.** The ask surface is one label, one input, one send arrow. No greeting, no suggested prompts, no history. | Bubble has 0 extra buttons (`desktop-bubble-computed.json`); label text is only "Ask the guide" | kills prompt-chip grids (B11, B25) and the generic chat shell (B24); P7; checklist A1 |
| **D2** | **The answer lands in the artifact**, at the thing it explains: travel there, sweep a highlight, insert. No separate transcript. | Server returns the target paragraph id (`p13`); aside with 2 px #2563eb left rule, 20 px indent | kills B24 (AI-answer layout, sources rail); P13 (result lives on the object); checklist A2 |
| **D3** | **An agent with body language, not an AI badge.** Six sprite poses (idle, wave, thinking, point, shrug, typing) driven by state; no sparkle, orb, or "AI" word in the UI. | `POSES` in `app.js`; wave on hover/open, thinking on submit, point 4 s on success, shrug 3.5 s on refusal | replaces B6 and B27 (robot-in-a-square, gradient orb) |
| **D4** | **One chromatic color for state, on a plain surface.** Blue means live, linked, active or yours; four neutrals do everything else; zero decorative gradients. | Whole palette is 6 hexes; 4 gradient declarations, all functional | P5, B1, B8; checklist K1/K2 |
| **D5** | **Reading-first type with a measure.** Serif body 20/33 at 680 px (66 characters per line); sans reserved for titles and labels; a pixel face for numerals only; tracked-uppercase used twice in the whole essay. | Computed styles in `desktop-computed-styles.json` | B3, B10, P4; checklist T2, T4 |
| **D6** | **Structure from space, not containers.** Divider is a 56×8 px trio of blocks; figures break out to 880 px; the only borders are 1 px #e5e5e5. | 47.2% of width is the text column; 0 cards | B7, B11, P7 |
| **D7** | **Scoped, in-voice boundaries and statuses.** "I only answer questions about this guide." / "Reading the guide…" with a 6 px stepped pulse / a visible count and a one-click "Clear my questions from this page". | Strings in `app.js` and `index.html` | B13, P10, P15; checklist W3, A3 |
| **D8** | **One signature motion moment plus restraint.** A once-per-session intro, a spring on the control, a sweep on the answer; ambient motion at 10–13% opacity on wide screens only; reduced motion respected. | Declared durations in `styles.css`, `intro.js`; spring `cubic-bezier(.34,1.56,.64,1)` | P9, B16, B6; checklist M3 |

**Not to copy:** the placeholder color (#9a9a9a on white is 2.81:1, which fails AA); the author's pixel-art costume (copy the pose-driven *method*, not the look); the long-essay format (our heroes are one frame).

---

## 6. Simon checklist (27 core items + 3 for ask surfaces)

Grade the **rendered PNG or video frame**, not the code. Answer **YES** only if you would bet on it. Mark hard-fails with ◆.

### Story: does it read in 3 seconds?
- **S1 ◆** From the still alone, can a stranger say what this is and what to do next within 3 seconds?
- **S2 ◆** Is there exactly one hero moment: one object, number or sentence at least about 3× larger or heavier than anything else?
- **S3 ◆** Does the frame show the consequential moment (the block, the quote, the call, the held delete) rather than an app shell, a tour of a product shell, a three-column dashboard, or a device beside an admin console? (B18, B19, B20)

### Content: real data and copy
- **C1 ◆** Is every number, name, hash, ID, endpoint and feature real, internally consistent (the math checks), or taken from the sponsor's docs, with nothing invented? (B28)
- **C2 ◆** Is the frame free of fake social proof, KPI strips, rows of three numbers, and risk/trust/confidence meters or quota bars? (B12, B21, B22)
- **C3** Are people, agents and companies specific (a name, a voice, a detail), with no Acme/Ledgerline placeholders, letter-in-a-box avatars, robot-in-a-square or Sarah-Chen testimonials? (B12, B27, B28)
- **C4** Does every chart, plot or precise unit (µs, %, p99) exist only because it is the evidence for the claim on screen? (B26)

### Type
- **T1** Are there five or fewer text sizes, with hierarchy carried by size and weight rather than by boxes or grey? (B8)
- **T2** Is the typeface chosen for this subject with assigned roles, not Inter-only, not the reflex cream-plus-serif, no gradient text, no single accented word? (B2, B3, B4)
- **T3** Is the frame free of tracked-out ALL-CAPS eyebrows and of text below the platform minimum (11 pt iOS) or thin weights at small sizes? (B10; Apple HIG Typography)
- **T4** *(new from Droov)* For any reading text: is the measure 55–75 characters per line on desktop with line-height at least 1.5 (Droov: 66 characters at 1.65), and is the reading face distinct from the UI face? (D5)

### Color
- **K1** Is the palette 4–6 named values derived from the idea, and not the sponsor's brand colors wholesale, purple/indigo→blue, or navy plus one accent? (B1, B29)
- **K2** Is one accent reserved for the primary action and is each status color used only for status? (Apple HIG Color)
- **K3** Is the frame free of glow, orbs, blurred blobs and neon halos, with any gradient in one hue family and a visible light source? (B5, B6, B9)

### Layout
- **L1 ◆** Is it free of three-column dashboards, rows of three cards, and equal-weight card grids (size follows importance)? (B11, B19)
- **L2** Is there one primary action that is the strongest element, with no toolbar of fat pill buttons and the real hero action not the weakest button? (B30)
- **L3** Is it free of stacks of pills, chips and timelines, "Live" dots, nav tabs or breadcrumbs on a one-screen product, and permission toggles that duplicate the wallet's own approval? (B18, B25, B27)
- **L4** Is it free of frosted rounded rectangles and one-radius-one-shadow on everything (glass only on the controls layer; XR panels are objects in space, not windows on a grid)? (B5, B7, B23)

### Motion (video or prototype; mark N/A for a still and score 1)
- **M1** Does motion answer a user action, stay short (under about 300 ms for UI), use ease-out, avoid scale(0) entrances and scroll fade-ins, and have a reduced-motion path? (B16, P9)
- **M2** In the teaser, does second 0–3 already show the hero moment, with one orchestrated reveal instead of scattered effects?
- **M3** *(new from Droov)* Is there exactly one signature motion moment, with ambient motion (if any) barely visible, any intro played once and skippable, and reduced motion respected? (D8)

### Copy (deslop)
- **W1** Could the headline not sit on a competitor's page, written in the product's own nouns, with no "Unlock / Supercharge / Seamless / Build faster with AI"? (B13)
- **W2** Is the frame free of emoji or sparkle icons, "✨ New" pills, AI orbs, and labels that are not plain active verbs? (B14, B6)
- **W3** *(new from Droov)* Does the copy sound like one specific person or product that made it (first person, concrete nouns, a real anchor like "a goodreads for Substack", one aside or joke at most), not a brand committee? (D7)

### Ask surfaces (conversational UI; mark N/A as YES when the design has none)
- **A1** *(new from Droov)* **Empty until asked:** is the ask surface empty except for one label, one input and one send control (no prefilled suggestion grid or chips, no greeting bubble, no history panel)? (D1)
- **A2** *(new from Droov)* Does the answer land in the artifact it is about (in place, at the relevant object or paragraph, with a cue showing where), with no separate chat transcript, no sparkle/orb/"AI" badge, and no sources rail? (D2, D3, B24)
- **A3** *(new from Droov)* Are the working and refusal states plain, scoped and in the product's voice (for example "Reading the guide…", "I only answer questions about this guide."), with a visible way to clear what the user asked? (D7)

### Platform-native
- **N1** Does it use the native surface (Telegram message or Blink, Atlaskit, iOS call screen, PICO passthrough) instead of imitating a web dashboard? (P8)
- **N2** Are hit targets at least 44 px on mobile (24 px desktop), focus visible, and are the empty, error and loading states designed or at least specified? (Vercel guidelines; P15)
- **N3** Has `impeccable` and `deslop` been run on the final render with every finding fixed or explicitly justified in the brief?

---

## 7. Scoring rubric

- **Score** = number of YES answers out of **27** (core), or out of **30** when the design has an ask/chat surface (items A1–A3). N/A items count as YES. Write a one-line fix for every NO.
- **Hard-fail items** (◆): S1, S2, S3, C1, C2, L1. **Any NO on a ◆ item = FAIL**, whatever the score. (S3 and L1 are what failed QNX, PICO, Codegeist and Twilio's Tollgate Line.)
- **Bands** (no hard-fail), as a share of the max: **≥92% SHIP** (25–27 of 27, or 28–30 of 30). **79–91% REVISE** (22–24 of 27, or 24–27 of 30; list the NOs, one more pass). **<79% FAIL** (≤21 of 27, or ≤23 of 30; redo the composition, do not tweak).
- **Order of grading:** Story first. If any Story item is NO, stop and send it back; polishing a frame with no hero moment wastes everyone's time.
- **Report format:** `Score 24/27 · hard-fails: none · NOs: K1, L2, W1, ... · biggest fix: ...`. Cite the ban IDs.
- Calibration anchors [V from Simon's gates]: Dead Drop = PASS, with one required fix (remove the trust bar, which would be a NO on C2 as drawn, so it must be fixed before it ships); the first Concordium mock, QNX Leash, Change Gate, Decision Memory, Spatial War Room and Tollgate Line = FAIL.

---

## 8. Process rules for whoever renders

1. Before drawing, write the plan: subject, audience, primary job, hero moment (one sentence), 4–6 named colors, type roles. Compare to "what a default prompt would give" and change anything that matches (W7).
2. Pull two real references per hero from `references/` (or find new ones) and name what you are borrowing.
3. Render, **look at the PNG**, run the checklist yourself, then `impeccable` and `deslop`, then give it to Simon (E18: nobody looked at the result).
4. Teasers: first 3 seconds = hero moment; text and music only; one orchestrated reveal.

---

## 9. Guidance sources (links, takeaways)

| ID | Source | Takeaway used here |
|---|---|---|
| H-iOS | Apple HIG, Designing for iOS https://developer.apple.com/design/human-interface-guidelines/designing-for-ios | Limit onscreen controls; secondary actions discoverable; adapt to Dark Mode and Dynamic Type |
| H-MAT | Apple HIG, Materials https://developer.apple.com/design/human-interface-guidelines/materials | Glass is a functional layer for controls and navigation; "Don’t use Liquid Glass in the content layer." |
| H-TYP | Apple HIG, Typography https://developer.apple.com/design/human-interface-guidelines/typography | iOS default 17 pt, minimum 11 pt; avoid Ultralight/Thin/Light at small sizes |
| H-COL | Apple HIG, Color https://developer.apple.com/design/human-interface-guidelines/color | Use color consistently for status/interactivity; do not use one color for different meanings |
| H-MOT | Apple HIG, Motion https://developer.apple.com/design/human-interface-guidelines/motion | Add motion purposefully; brevity and precision in feedback animations |
| H-WRI | Apple HIG, Writing https://developer.apple.com/design/human-interface-guidelines/writing | Plain language, active voice, vary tone by situation, avoid too cute |
| H-LAY | Apple HIG, Layout https://developer.apple.com/design/human-interface-guidelines/layout | Group related items; respect safe areas and margins |
| RUI | Refactoring UI, Wathan & Schoger https://www.refactoringui.com/ | Tactics: start with a feature not a layout; hierarchy is everything; de-emphasize to emphasize; labels are a last resort; fewer borders; emulate a light source; shadows convey elevation; don't overlook empty states |
| W11 | Linear, "How we redesigned the Linear UI (part II)" https://linear.app/now/how-we-redesigned-the-linear-ui | LCH theme generation with a contrast variable; return to a "neutral and timeless appearance" by limiting chroma; Inter Display for headings, Inter for text |
| LM | Linear Method https://linear.app/method | "There is a lost art of building true quality software." |
| W14 | Linear, "Quality Wednesdays" https://linear.app/now/quality-wednesdays | Quality is a group habit; each person noticed different flaws invisible to others |
| W13 | Vercel Web Interface Guidelines https://vercel.com/design/guidelines | Animate only when it clarifies cause and effect; interruptible; no `transition: all`; compositor-friendly; ≥24px hit target (44px mobile); all states designed; loading shows min visible time |
| W15 | Vercel Geist https://vercel.com/geist/introduction | A high-contrast accessible color system; Geist Sans/Mono typefaces |
| W12 | Rauno Freiberg, "Invisible Details of Interaction Design" https://rauno.me/craft/interaction-design | Interruptible, momentum-preserving gestures; thresholds; skip motion on high-frequency actions |
| E-ANIM | Emil Kowalski, "7 Practical Animation Tips" https://emilkowal.ski/ui/7-practical-animation-tips | Scale buttons 0.97; never animate from scale(0); tooltip delay only first; ease-out for enter/exit; origin-aware popovers; "unseen details become visible, they compound" |
| EK-2 | Emil Kowalski, "Building a toast component" (Sonner) https://emilkowal.ski/ui/building-a-toast-component | Sonner stood out through one signature motion (the stacking animation) and a distinctive name instead of "react-toast"; CSS transitions are interruptible and retargetable, keyframes are not; swipe-to-dismiss is momentum-based (velocity, not only distance) |
| JP | Josh Puckett, Interface Craft https://interfacecraft.dev and https://joshpuckett.me/ | "Functional, but forgettable… This is for people who want to make something else." |
| LUX | Laws of UX https://lawsofux.com/ | Hick's Law, Von Restorff, Peak-End, Aesthetic-Usability, Doherty (<400 ms), Jakob's, Miller's, Cognitive Load, Prägnanz |
| W7 | Anthropic `frontend-design` skill https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md | Pick an aesthetic direction first; list of default clusters and typographic tells; one memorable element; self-critique pass |

Not read: Emil's Vaul article; Josh Puckett's paywalled lessons (only the public landing page), Refactoring UI chapters beyond the table of contents and landing page (the book is paid; I used the public TOC and the tactic quoted on the site).

---

## 10. Evidence ledger (slop quotes and pages)

X posts, each read through the X API (`search_posts_all` / `get_posts_by_ids`) on 2026-12-04. Likes are as of reading. Low-engagement posts are colloquial evidence of vocabulary, not authority.

| ID | Author, date, link | Exact words used |
|---|---|---|
| E1 | @adamwathan, 2025-08-07, https://x.com/adamwathan/status/1953510802159219096 (22,206 likes) | "I'd like to formally apologize for making every button in Tailwind UI `bg-indigo-500` five years ago, leading to every AI generated UI on earth also being indigo." (quoting a post "So, GPT-5 hasn’t solved the "purple problem"") |
| E2 | @rsms (Rasmus Andersson), 2026-11-11, https://x.com/rsms/status/2120560990983209165 | "The “Garamond compressed” look-alike font of Apple Think Different fame has—unfortunately—become “the slop font”" |
| E3 | @karrisaarinen (Linear), 2026-11-25, https://x.com/karrisaarinen/status/2125720286461084033 | "I think the ai gravitates to kind of meh/average design." |
| E4 | @emilkowalski, 2026-11-07, https://x.com/emilkowalski/status/2119031260404183158 (1,947 likes) | "AI has raised the floor. A decent looking design means nothing anymore, it’s the baseline." |
| E5 | @iRetinaPro, 2026-11-15, https://x.com/iRetinaPro/status/2122087377237635316 | "Rejected: a wave timeline, a glowing orb, a status module, a glow-ring dashboard. All looked like AI slop. The one that shipped copies Apple's Clock and Fitness apps: big thin numbers, plain tiles." |
| E6 | @shipper_now, 2026-10-15, https://x.com/shipper_now/status/2110637576935891122 (2,108 likes) | "no box shadows / no emojis / no '🟢 LIVE ' badges / 0 blue/purple gradients" and "religiously ignores 350 most common AI words (delve, vibe, seamless ...)" |
| E7 | @adiix_official, 2026-07-16, https://x.com/adiix_official/status/2077760072109666579 (1,212 likes) | "Inter as the font. Purple gradient. Generic startup layout. Eternal AI slop." |
| E8 | @rohanbhanot, 2026-11-22, https://x.com/rohanbhanot/status/2124513578359140417 | "the same purple gradient, inter on every heading, a 3 card feature grid with a little emoji on top, and copy that says "unlock the power of"" and "flags inter-everywhere, purple-to-blue gradients, nested cards and the rounded icon tile above every heading" |
| E9 | @reshax0, 2026-11-09, https://x.com/reshax0/status/2119783865296544068 | "purple gradient / one headline word in another colour / a "✨ New" pill on top / 3 icon cards: Fast, Secure, Simple / sparkles icons / everything fades up as you scroll" |
| E10 | @buildwithsid, 2026-01-23, https://x.com/buildwithsid/status/2014712639029670369 | "purple gradient / Inter font everywhere / 3 feature cards / rounded corners + soft shadows" |
| E11 | @hiroshi_mendo, 2026-03-26, https://x.com/hiroshi_mendo/status/2037181069028725202 | "I searched "AI chatbot app" on Dribbble. I got purple gradient, dark mode, chat bubble, robot mascot, sparkle icon. Every time." |
| E12 | @ansubkhan, 2026-02-21, https://x.com/ansubkhan/status/2025216461678280912 | "Every AI-generated landing page has the same fake testimonials." / ""Sarah Chen" - Product Manager / "Marcus Rodriguez" - CTO / "Elena Park" - Founder" / "Gradient circle avatars. Generic praise. Zero credibility." |
| E13 | @Sambhav06__, 2026-11-12, https://x.com/Sambhav06__/status/2120889359855690022 | "2. "Revolutionize your workflow ✨" / 3. 3 feature cards with emojis / 4. "Trusted by 10,000+ teams" (no logos)" |
| E14 | @ssanri, 2026-11-20, https://x.com/ssanri/status/2123782840580006259 | "Purple gradient, a glowing card, three features with emoji icons, and a trusted by row with no logos in it." |
| E15 | @vinicsr, 2026-06-26, https://x.com/vinicsr/status/2070501176710209853 | "Dark theme / Random "eye brows" above the title / Gradient on the main heading / Emojis / Generic Icons / Bullet points under subheading / Background glow effect / Excessive AI slop copy" |
| E16 | @next_gendev, 2026-11-28, https://x.com/next_gendev/status/2126655388376580327 | "My first pass had an indigo glow, sparkle icons and 12.5px text. All of it came out." |
| E17 | @shaka_cx, 2026-12-02, https://x.com/shaka_cx/status/2127930047784792473 | "You can tell an AI-built app in 3 seconds: purple gradient, 3 floating glass cards, default spacing, and zero visual hierarchy." |
| E18 | @yyjhao, 2026-11-16, https://x.com/yyjhao/status/2122405576974176370 | "In almost all of them, the AI did what it was asked. Nobody looked at the result before it went live." (I quote only this sentence; the post's claims about specific companies I did not verify and do not use) |
| E19 | @_vmlops, 2026-11-11, https://x.com/_vmlops/status/2120453570122371303 | "A purple gradient / A landing page that says "Build faster with AI" / And a login page that doesn't work" |
| E20 | @emilkowalski, 2026-11-23, https://x.com/emilkowalski/status/2124828365823615017 | "A good design system makes it harder for both humans and AI agents to make bad decisions." |
| E21 | @suraj_sharma14, 2026-09-25, https://x.com/suraj_sharma14/status/2103341222530273774 | "Generic “revolutionize” messaging / 3 feature cards in a row / Fake testimonials / No real product demo" (selected lines from "30 reasons your AI startup looks vibe-coded"; not contiguous in the original) |
| E22 | @samongaro_, 2026-11-22, https://x.com/samongaro_/status/2124552488745345140 | "Same gradient. Same layout. Same fake testimonials." |

Web pages (read in full or the cited sections, 2026-12-04):

| ID | Page | What it gave |
|---|---|---|
| W1 | https://www.925studios.co/blog/ai-slop-design-tells | Tells: Inter everywhere, indigo→purple gradient ("the single loudest AI tell in 2026"), three rounded cards |
| W2 | https://sloppatterns.com/ (Pavithra Lamahewa, Precious Studio) | 562 patterns; A1 unchosen gradient, A2 Inter for everything, A3 three identical cards, A10 gradient text, A21 reflex cream, A23 shouting labels, A36 pulsing dot, plus agent-oversight patterns |
| W3 | https://sloppatterns.com/research/half-the-hunt | 54% of 2026 top Product Hunt launches carry a tell; 465 vs 456 median upvotes; three cards 27%, shouting labels 17% |
| W4 | https://uilift.ai/guides/why-vibe-coded-apps-look-the-same/ (Dean Martin, Nov 2026) | Tells list: purple-blue gradient, stock shadcn, equal-weight cards, Inter at default sizes, emoji, generic hero copy |
| W5 | https://design.yaps.ai/docs/principles | Ten tells incl. blob behind hero, "✨ Introducing…" pill, one radius/one shadow; "Earn your gradients and depth" |
| W6 | https://www.designlounge.live/ai-slop | Measured on 44 AI-built vs 60 hand-made sites: shadcn defaults 45% vs 5%, Lucide default 66% vs 8%; em dashes and gradients were *more* common on hand-made sites |
| W7 | Anthropic frontend-design SKILL.md (link in section 9) | Default clusters and typographic tells; process |
| W8 | https://tannerhodges.com/blog/purple-buttons/ | Second source embedding Wathan's post (read via the web-fetch tool; a curl recheck from the box timed out, so treat the link as flaky; E1 is the primary source) |
| W9 | https://blogs.abseth.com/ui-got-better-ux-got-worse | Second source describing the indigo origin |
| W10 | https://blog.zaakir.io/posts/ai/ai-ruined-my-favourite-colour | Third write-up of the Tailwind indigo chain (context only) |

Internal (Simon): S-CON `/workspace/design-kb/projects/concordium/simon-critique.md` (section 8, 13 tells); S-QNX `/workspace/design-kb/projects/qnx/simon-critique.md`; S-CG `/workspace/design-kb/projects/codegeist/simon-critique.md`; S-TW `/workspace/design-kb/projects/twilio/simon-critique.md`; S-PICO `/workspace/design-kb/projects/pico/simon-critique.md`.

**Not verified / left out:** the "navy with one accent plus Inter", "fake precision as ornament" and "frosted rounded rectangles" labels were relayed to me by the parent agent as Simon's tells; the files contain the closest wording (cited above) but not those exact phrases. Posts about "Figma pulled its AI design tool" and "Epic's vibe-coded launcher" (inside E18's thread) were not verified and are excluded. No quote in this file is invented; where I could not read the original text, I left it out.

**Counts:** 22 verified X posts (E1–E22), 10 web pages (W1–W10), 19 guidance sources, 5 internal Simon files. Screenshots: 18 site captures + 8 Apple press images + 2 of our own mocks.

## Naming

The name is the whole hook. Treat it as being as important as the hero design. A name has to be genuinely great: memorable, repeatable, and the thing that makes judges and users care. Banned suffixes are only the floor. Fail any name that is merely OK, including an existing working title. Fewer great candidates beat five okay ones. If a project has none that pass, say so — do not force a top pick.

Evidence for this section is Sherlock's naming pulse (`/workspace/hackathons/naming-pulse.md`, 4 December 2026, America/Los_Angeles): 33 sourced items, 10 rules, a banned-pattern table, and 3 documented gaps. Quotes below are from that pack, with the original URLs. Nothing here was invented.

### Gaps, kept honest

- Founder origin stories in the pulse are verified only for **Stripe** and **Figma**. Linear, Arc, Raycast, and Phantom are covered with what official pages actually say. Do not invent etymologies for them.
- Direct, high-quality mockery of **-Guard, -Pulse, -Gate, -Lens, -Shield, -Flow, and -Sync** is thin. Call those **risky filler words**, not proven jokes. Still reject them when they are empty security or SaaS wallpaper, or when they make a name sound like a generator's second pass (`PulseGuard`, `ChangeGate`, `TrustShield`).

### Mood: tough or aesthetic

A name can be either **tough** or **aesthetic**, whichever fits the project's mood. A security, kill-switch, or power-cut tool can be tough. A calm consumer or spatial app can be aesthetic. Tag every candidate. The mix has to suit the vibe. Still no AI-sounding names.

### Bans

**Suffixes and endings (ban for new project names):** `-ify`, `-ly`, `-AI` / `AI` as a word in the name, `-ai`, and `.ai` as the spoken name. `-ora` / `-ara`, and invented stems `Lum-`, `Nex-`, `Syn-`, are the current generator endings. Avoid bolting on `-labs`, `-hub`, `-hq`, `-io`, `-flow`, `-sync`, `-base`, `-mind`, `-verse`, `-sense`. Famous exceptions (Spotify, Shopify) already own the `-ify` joke; they do not license it to us.

**Risky filler, not proven jokes:** `-Guard`, `-Pulse`, `-Gate`, `-Lens`, `-Shield`, and the same words used as empty wallpaper. Yuvraj also asked us to stay off names ending in those suffixes. A real-word phrase may be revisited only if it still passes the radio test and is not security/SaaS décor. **Change Gate** and **Tollgate** fail this. **Exit Door** is a near-fail on the related `-Door` pattern and must be judged hard, with real alternatives, even if it is kept.

**Word patterns and generator tells:**
- Compound portmanteaus (LookSpeak, DataVault, PayWise).
- Greek or Roman gods and obscure classical coinages (Athena, Hermes, Apollo, Antinuous).
- Dropped vowels and creative misspellings to win a domain (`kwkly`, `qwerly`, Flickr-style).
- "Vowel slop" coinages (Coidex, Straion, Lumenforge, Sonneteerify).
- CamelCase sandwiches and alliterative bot output (SynthoMind, VirtuVerse AI, CogniCreate Labs).
- Two abstract nouns glued together; "for X" subtitles as the name; Nova, Nexus, Aura, Echo, Sentinel, Copilot.
- Category or vendor labels used as the name: AI, Labs, Guard, Agent, Trusted Agents.

### Principles

1. The name is the hook, not a label. If someone would not repeat it to a friend the next day, it fails.
2. Do not pick a fashion suffix. A dated suffix is a timestamp, not a personality (pulse rule 1).
3. Do not drop vowels or respell a word to win a domain (rule 2).
4. Do not ask an LLM for the name. Use it to harvest nouns, verbs, and metaphors, then name the thing yourself (rule 3).
5. Pass the radio test: a stranger hears it once and can spell it (rule 4).
6. Name the positioning, not the category or the stack (rule 5). Keep AI in the tagline, not in the name.
7. A short real word, or a tight coinage with a story, beats a keyword sandwich (rule 6). Models humans love — Linear, Arc, Raycast, Phantom, Stripe, Figma — are short, concrete, ownable, and tell a story. Only Stripe and Figma have verified founder origin stories in the pulse.
8. Get the name right. Do not wreck a name to force a domain (rule 7). Standing rule from Yuvraj: no custom domains; everything deploys on his free Vercel account. Domain availability is not a gate.
9. Check the competitive name field before anyone falls in love with a shortlist (rule 8).
10. A name can be a little strange; it cannot be hard to say or spell (rule 9).
11. Do not stack fashions (rule 10).
12. Match tough or aesthetic to the project's mood.

### The name gate

Every candidate, including existing working titles, must get a yes on all of these. A single no is a fail. Merely OK is a fail.

1. Concrete noun or verb?
2. Says the story or the moment?
3. Ownable or searchable?
4. Sayable out loud?
5. Would a judge remember it tomorrow?
6. Would someone repeat it to a friend the next day?
7. Radio test: a stranger hears it once and can spell it?
8. Does it name the positioning, not the category?
9. No dropped vowels or respellings?
10. Would a YC name generator, a defense-tech "Callsign" generator, or Igor's wallflower list (Hub, Pulse, Arc, Nexus, Labs, AI, and the rest) produce it? If yes, fail.
11. No collision with a live product or a handle? Mark **clear**, **soft**, or **hard**. Drop hard collisions. A dormant X handle without a live overlapping product is usually soft. A live product in the same event, category, or radio-neighbourhood is hard. Do not treat domain availability as a collision or a gate.

### Evidence (from the pulse; URLs cited)

Fashion suffixes have been mocked for years. Christopher Johnson, "A disturbifying trend in namifying," The Name Inspector: "One trend that naggifies at him every day, though, is the gratuitous use of the suffix –ify." After Playlistify, Backupify, Chargify: "The Name Inspector fears that this approach to namifying has gotten out of hand. When will the madness stopify?" https://www.thenameinspector.com/a-disturbifying-trend-in-namifying/ (on or before 10 February 2011). GeekWire reprint, 29 July 2013: 187 CrunchBase names used `-ify` in new ways, "more than 90 percent of them were introduced after Spotify was founded in 2006." https://www.geekwire.com/2013/ify-naming-fad-spotify-start/

The Next Web, 19 October 2013, on `-ly` and dropped vowels. Utsav Agarwal (nwplyng): "Users misspell it way too often, even the ones using it regularly – and that means you lose out on network effect and app downloads." Eric Bieller (letsfea.st): "clever, but extremely difficult to explain to someone audibly." https://thenextweb.com/news/whats-startups-name-trend-misspelled-words-ly-wont-go-away

@DumbLuckCapital, 19 July 2015: "Why does every startup name either end in \"ly\" or just exclude random letters from the name of what it does?  #Bitly #Drizly #Flickr #Grindr" https://x.com/DumbLuckCapital/status/622841202472296449

Kyle Daly, 14 January 2017: "the name alone pisses me off. not sure if the \"-ly\" trend or the dropped vowel trend in startup names was more annoying" https://x.com/dalykyle/status/820368109852905472

Helen Min (True Ventures), 29 October 2025, on Grammarly taking the Superhuman name: "The -ly startup name is dated and Superhuman is a fantastic name." https://x.com/helen_min/status/1983615847362130164

Emma Bryant / The Nameist: "The worst ones feel like they were poured out of a generator." On "vowel slop": "invented words that look like they were poured directly out of a startup name generator." https://www.thenameist.com/insights/product-hunt-naming-trends

Arielle Jackson, First Round Review, 18 November 2025: "the overt name suggestions haven't been good (they're either obvious and pattern-based or unusable) but the brainstorming has been amazing." Radio test: "Is it easy to spell? Is it easy to understand over the phone? This is more important than people think. Say the name out loud." Process: positioning first, then the name; "Get the name right, then solve for the domain." https://review.firstround.com/how-to-pick-company-name/

Daniel Smidstrup, 6 November 2026: "I've asked AI for startup names 10+ times. I've never used a single one. Why are AI-generated names so bad?" https://x.com/DanielSmidstrup/status/2118887273961849182

Naman Raj, 22 November 2026: "Asked Claude for a startup name that doesn't sound like AI. All 5 ended in .ai" https://x.com/thenamanraj/status/2124577402730815805

Javi, 1 December 2026: "speaking as a brand designer please keep codex. it's one of the few ai product names that sounds like an actual thing and not a name generator output" https://x.com/hixavi/status/2127687989166026866

Steve Manning (Igor): "When startups choose names like kwkly or qwerly, all they are thinking about is whether the name is unique, without regard for how it looks to the world. Your name has to be different for a good reason. And we need to be able to spell it." Evocative names "are designed to evoke the positioning of a company or product rather than the goods and services." Wallflower words include Active, Arc, Hub, Pulse, Nexus-class generics: "They’re Wallflowers, forgotten in a heartbeat." https://www.igorinternational.com/

David Placek (Lexicon), Scaling DevTools, 27 February 2025: "The biggest mistake is really seeking safety, a safe port, if you will, which is to describe what this thing does. It just doesn't have the interest and the originality." "The name you choose will be used more often and longer than any other marketing device." https://scalingdevtools.com/podcast/episodes/david-placek/transcript

Bruno Benedini, quoted in Crunchbase, 24 November 2026: "We still use AI to see what it comes up with, and it's like 99% garbage." https://news.crunchbase.com/startups/startup-name-trends-2026-ai/

Measured YC-directory context, not jokes: CheckMyBrandName, 26 October 2026 — AI in 7.4% of 2023–2026 YC names; `-ly` fading from 2.1% to 0.8%; `-ora`/`-ra` rising; "Don't drop vowels to get a domain. People who hear a Flickr-style name tend to write the full word." "Keep AI in the tagline." https://www.checkmybrandname.com/resources/startup-naming-trends — Namoly, October 2026, similar AI share (7.5%), dictionary words rising, `.ai` sites at 26.9%. https://namoly.io/resources/startup-name-trends-data — Domain Yoga, 8 August 2026: "Tack 'AI' onto your name today and you blend into roughly one in ten companies of your own batch — the naming equivalent of a beige rectangle." https://domain.yoga/articles/most-common-words-in-yc-startup-names

YC-shaped generators exist and will emit YC-shaped names: yname, trained on 6,194 YC names, https://github.com/moses-y/yname — Callsign, a satire generator for defense-tech names, https://callsign.laserwars.net/ and https://x.com/laserwarsHQ/status/2125386016056029398

Verified loved-name origins only: Greg Brockman on Stripe (Forbes / Quora, 2 April 2014) — a common noun with unused brand space, not `/dev/payments`, not PayDemon; https://www.forbes.com/sites/quora/2014/04/02/how-did-stripe-come-up-with-its-name/ — Dylan Field on Figma at launch (TechCrunch, 3 December 2015): "figment of your imagination made real." https://techcrunch.com/2015/12/03/figma-vs-goliath/

### Process

Gate names as hard as designs. Collision-check on the web, the hackathon field, GitHub, X handles, and crypto products for crypto work. Do not check domain availability (no custom domains; everything deploys on Yuvraj's free Vercel account). Do not register or claim anything. Write the shortlist in `critique/naming.md`.

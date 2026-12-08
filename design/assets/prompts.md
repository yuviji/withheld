# Withheld: generated asset specs (Grok Imagine)

For Farmer to run with `tools/imagine/gen.py` (this Mac has no key). Only the assets `design/taste-plan.md` §5 adopts: A-1 to A-4 (bottles, one per `colour` in `SHOP_CONFIGS.wine`) and A-5 (owner empty state). A-6 (favicon) and A-7 (OG card) are drawn in code and aren't generated; the OG card is a PNG rendered ahead of time and committed, because crawlers don't run JS.

Drop outputs in `design/assets/generated/` (PNG plus `manifest.json`). They're needed by **Tue Dec 8, 2 PM PT**. After that the plan cuts them and the app keeps its shipped silhouettes.

## Catalog (read from `app/judge/lib/product/shops.mjs`, `SHOP_CONFIGS.wine`)

| colour | Items | Asset |
| --- | --- | --- |
| red | Hillside Red 2021, Ridge Line Red 2019, Old Vine Reserve 2016 | A-1 `bottle-red` |
| white | Lakeshore White 2022, Stone Terrace White 2020 | A-2 `bottle-white` |
| rosé | Garden Rosé 2023 | A-3 `bottle-rose` |
| sparkling | Cellar Brut NV, Prestige Cuvée NV | A-4 `bottle-sparkling` |

The name and year are set in HTML on a Paper label that the code overlays. The art only needs a plain blank label in the lower half of the body.

## 1. Style file: save as `tools/imagine/styles/withheld-engraving.yaml`

```yaml
id: withheld-engraving
name: Withheld steel engraving
description: >
  One-ink steel engraving on white, like a banknote vignette or an old wine-label
  plate. For Withheld's shop bottles and one empty state. Placed in the app with
  mix-blend-mode multiply, so the ground must stay pure white.
prefix: >
  Fine steel-engraving line illustration printed in a single near-black ink
  #15171C on pure flat white paper #FFFFFF, with an optional lighter second line
  in grey #666B74. Hairline cross-hatching and stipple, consistent thin line
  weight, light from the upper left shown only by hatching density. One object,
  centred and upright, about 70 percent of the frame height, lots of empty white
  around it, perfectly flat even white background to every edge.
suffix: >
  Clean printed engraving, no border, no frame, no vignette, no paper texture,
  no grain, no aging, no stains, no cast shadow beyond light hatching under the
  object.
negative: >
  no blue, no red, no gold, no colour of any kind, no gradients, no glow, no 3D
  render, no photorealism, no glossy highlights, no coins, no cryptocurrency
  symbols, no rockets, no robots, no shields, no padlocks, no keys, no check marks,
  no fingerprints, no faces, no hands, no people, no legible text, no letters,
  no numbers, no logos, no watermark, no grapes or vine leaves, no table or
  background scenery
palette:
  ink: "#15171C"
  grey: "#666B74"
  paper: "#FFFFFF"
```

## 2. Spec: save as `tools/imagine/specs/withheld.yaml`

```yaml
# Withheld: 5 assets x n=2 = 10 images. Pick one of each pair by eye.
defaults:
  style: withheld-engraving
  model: grok-imagine-image-2.0
  aspect_ratio: "1:2"
  resolution: 2k
  quality: medium
  n: 2
  postprocess:
    trim: {padding_pct: 0.04}
    size: [600, 1200]

assets:
  - name: bottle-red
    prompt: >
      A Bordeaux-shaped red wine bottle standing upright, seen straight on:
      straight sides, high rounded shoulders, a short neck with a smooth
      capsule over the cork. Dark glass rendered with dense hatching, one
      narrow vertical highlight left of centre left as bare paper. A plain
      blank rectangular paper label across the lower half of the body, its
      surface left completely empty and white, outlined by a single fine line.

  - name: bottle-white
    prompt: >
      A tall slender flute-shaped white wine bottle standing upright, seen
      straight on: long gently tapering shoulders, a long neck, a smooth
      capsule over the cork. Pale glass rendered with light open hatching,
      one narrow vertical highlight left of centre left as bare paper. A plain
      blank rectangular paper label across the lower half of the body, its
      surface left completely empty and white, outlined by a single fine line.

  - name: bottle-rose
    prompt: >
      A clear-glass rosé wine bottle standing upright, seen straight on:
      a gently waisted body with soft sloping shoulders, a short neck, a
      smooth capsule over the cork. Clear glass rendered with sparse fine
      hatching only at the edges and the base so it reads as transparent, one
      narrow vertical highlight left of centre. A plain blank rectangular
      paper label across the lower half of the body, its surface left
      completely empty and white, outlined by a single fine line.

  - name: bottle-sparkling
    prompt: >
      A sparkling wine bottle standing upright, seen straight on: heavy
      sloping shoulders, a thick punted base, a foil wrap over the neck and a
      twisted wire cage over the cork. Dark glass rendered with dense
      hatching, one narrow vertical highlight left of centre left as bare
      paper. A plain blank rectangular paper label across the lower half of
      the body, its surface left completely empty and white, outlined by a
      single fine line.

  - name: empty-pen
    aspect_ratio: "4:3"
    postprocess:
      trim: {padding_pct: 0.06}
      size: [1200, 900]
    prompt: >
      Top-down view of a closed fountain pen with its cap on, lying at a
      shallow diagonal beside a single empty horizontal signature line drawn
      as one fine rule on the white page. The line is empty: no writing, no
      marks, no cross. The pen and the rule together sit in the centre with
      wide empty white margins. Nothing else on the page.
    negative: no paper sheet edges, no desk, no ink blots, no signature, no scribble
```

## 3. Run

```bash
cd tools/imagine
python3 gen.py specs/withheld.yaml --out ../../../withheld/design/assets/generated --dry-run   # check composed prompts and count: 10
python3 gen.py specs/withheld.yaml --out ../../../withheld/design/assets/generated --max-images 10 \
    --contact-sheet contact-sheet.png --contact-title "Withheld · engraving set"
```

Adjust `--out` to the checkout you drop files into. Budget: 10 images at 2K medium, about $0.80. Don't use `--force` re-runs without a reason in the manifest.

## 4. Eye check before anything goes in the app

Reject an image and re-run that asset (`--only <name> --force`, at most one retry each) if any of these fail:
- Any hue that isn't neutral. Sample the pixels: every one should have max(R,G,B) − min(R,G,B) ≤ 12. No blue, gold or sepia cast.
- The ground isn't flat white: corner pixels should be ≥ 245 on all channels, or multiply will show a box on Counter.
- Letters, numbers, a logo or marks on the label. The label has to be empty, because the code writes on it.
- The four bottles don't look like one engraver's set (line weight, light direction, viewpoint). Check them side by side on the contact sheet.
- Lines thinner than 1 px at display size (600×1200 shown at 480 px tall is a 0.4 scale, so hairlines must be ≥ 2.5 px in the file).
- Anything from the style file's negative list.
- The usual AI-art tells. Lopsided glass: flip the bottle horizontally and lay it over the original; the shoulders and body must match. Garbled micro-marks on the label, capsule or foil (pseudo-letters count as letters). A melted or tangled wire cage on the sparkling bottle (four clean legs and a cap). Over-rendered specular highlights: an engraving shows light only by hatching density, never as a white glare streak.

If any of the four bottles fails twice, none of them ship (the plan uses the set or nothing) and the shop keeps its silhouette. A-5 stands alone.

After picking, record per bottle the label box as percentages of the 600×1200 canvas (`top`, `left`, `right`, `height`) for `bottle.mjs`. Never edit the art beyond the pipeline's trim and resize.

## 5. Before the repo goes public

This file and `design/assets/generated/manifest.json` name the image tool, its vendor and the process. They're internal: see `design/taste-plan.md` §9 and STATE.md's pre-public items 2 and 6.

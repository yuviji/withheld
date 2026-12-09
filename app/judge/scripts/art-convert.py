"""Convert designer shop-*.png (ink on white) to 480x480 RGBA webp in public/withheld/art/.

White and near-white become alpha; every remaining pixel is engraving ink #15171C. The ink is
trimmed, padded to a square, and scaled so every shop tile shows the engraving at a consistent size.
Does not write to the source folder.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

INK = (21, 23, 28)
LUM_CLEAR = 246
LUM_SOLID = 200
TRIM_ALPHA = 8
PAD_FRAC = 0.06
OUT_SIZE = 480
HERE = Path(__file__).resolve().parent
DEST = HERE.parent / "public" / "withheld" / "art"
SOURCE = Path.home() / "Projects/hackathon-hq/projects/withheld/art-2026-12-09"


def alpha_from_luminance(rgb: Image.Image) -> Image.Image:
    # Rec. 601 luminance (Pillow L). lum >= 246 -> 0; lum <= 200 -> 255; linear between.
    lut = []
    span = LUM_CLEAR - LUM_SOLID
    for lum in range(256):
        if lum >= LUM_CLEAR:
            lut.append(0)
        elif lum <= LUM_SOLID:
            lut.append(255)
        else:
            lut.append(round((LUM_CLEAR - lum) / span * 255))
    return rgb.convert("L").point(lut)


def convert(src: Path, dest: Path) -> None:
    rgb = Image.open(src).convert("RGB")
    alpha = alpha_from_luminance(rgb)
    inked = Image.new("RGBA", rgb.size, (*INK, 0))
    inked.putalpha(alpha)

    mask = alpha.point([0] * (TRIM_ALPHA + 1) + [255] * (255 - TRIM_ALPHA))
    box = mask.getbbox()
    if box is None:
        raise SystemExit(f"no ink in {src.name}")
    cropped = inked.crop(box)
    w, h = cropped.size
    d = max(w, h)
    pad = round(PAD_FRAC * d)
    side = d + 2 * pad
    canvas = Image.new("RGBA", (side, side), (*INK, 0))
    canvas.paste(cropped, ((side - w) // 2, (side - h) // 2))
    out = canvas.resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
    r, g, b, a = out.split()
    Image.merge("RGBA", (
        Image.new("L", out.size, INK[0]),
        Image.new("L", out.size, INK[1]),
        Image.new("L", out.size, INK[2]),
        a,
    )).save(dest, "WEBP", lossless=True, exact=True)


def main() -> None:
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else SOURCE
    dest_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else DEST
    dest_dir.mkdir(parents=True, exist_ok=True)
    files = sorted(source.glob("shop-*.png"))
    if not files:
        raise SystemExit(f"no shop-*.png in {source}")
    for src in files:
        dest = dest_dir / f"{src.stem}.webp"
        convert(src, dest)
        print(f"{dest.name} {dest.stat().st_size}")
    print(f"wrote {len(files)} files to {dest_dir}")


if __name__ == "__main__":
    main()

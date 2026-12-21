#!/usr/bin/env python3
"""Generate Works card thumbnails from the real upstream OpenPixel poster.webp frames."""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/showcases/openpixel"
WORKS = ROOT / "public/thumbs/works/openpixel"
WORKS.mkdir(parents=True, exist_ok=True)

count = 0
for poster in sorted(SRC.glob("*/poster.webp")):
    slug = poster.parent.name
    im = Image.open(poster).convert("RGB")
    # Works cards / detail posters are 16:9, 960×540
    works = ImageOps.fit(im, (960, 540), Image.LANCZOS)
    works.save(WORKS / f"{slug}.webp", "WEBP", quality=86, method=6)
    works.save(WORKS / f"{slug}.jpg", "JPEG", quality=86, optimize=True)
    count += 1
print(f"✓ thumbnails written for {count} OpenPixel works")
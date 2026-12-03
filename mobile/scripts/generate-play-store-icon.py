#!/usr/bin/env python3
"""Play Store + app icons from icon01.png (same as web/admin login). White background, no black edges."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / "admin" / "public" / "icon01.png"
WHITE = (255, 255, 255, 255)


def flatten_on_white(size: int) -> Image.Image:
    src = Image.open(SOURCE).convert("RGBA")
    if src.size != (size, size):
        src = src.resize((size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), WHITE)
    return Image.alpha_composite(canvas, src).convert("RGB")


def main() -> None:
    flatten_on_white(512).save(ROOT / "assets/play-store-icon-512.png", format="PNG", optimize=True)
    icon = flatten_on_white(1024)
    icon.save(ROOT / "assets/icon.png", format="PNG", optimize=True)
    icon.save(ROOT / "assets/adaptive-icon.png", format="PNG", optimize=True)
    print("Wrote play-store-icon-512.png, icon.png, adaptive-icon.png")


if __name__ == "__main__":
    main()

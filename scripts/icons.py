"""App icons (public/icon-192.png, icon-512.png, apple-touch-icon.png) from the logo (same drawing as public/icon.svg).

  python scripts/icons.py

Full-bleed square (the system rounds or masks it), the mark inside the safe zone so "maskable" never cuts it.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
GREEN, YELLOW = (31, 58, 52), (242, 193, 78)


def quad(p0, p1, p2, n=40):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def draw(size, scale=0.86):
    k = 4  # supersampling
    S = size * k
    im = Image.new("RGB", (S, S), GREEN)
    d = ImageDraw.Draw(im)
    u = S / 64 * scale
    o = (S - 64 * u) / 2
    P = lambda x, y: (o + x * u, o + y * u)
    # speech bubble: rounded box (x 9..55, y 15..46, r 8) + tail
    d.rounded_rectangle([P(9, 15), P(55, 46)], radius=8 * u, fill=YELLOW)
    d.polygon([P(21, 44), P(31, 46), P(21, 54)], fill=YELLOW)
    # eye
    eye = [P(*q) for q in quad((18, 30.5), (32, 19), (46, 30.5)) + quad((46, 30.5), (32, 42), (18, 30.5))]
    d.polygon(eye, fill=GREEN)
    for r, c in ((5.2, YELLOW), (2.3, GREEN)):
        d.ellipse([P(32 - r, 30.5 - r), P(32 + r, 30.5 + r)], fill=c)
    return im.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)):
        draw(size).save(ROOT / "public" / name, optimize=True)
    print("icons ->", ROOT / "public")

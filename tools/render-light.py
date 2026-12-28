"""Draws the site's light artwork: InfiniTask's infinity shape as a rim of light.

    python3 tools/render-light.py

One curve (a lemniscate, the infinity symbol) seen up close. The rim burns white,
warms to coral, then falls through violet to blue inside the loop, over a fine
dot grid. Colours come from Theme.swift. `centre`, `scale` and `turn` frame it.
"""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'img/art')
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
INK, WHITE = hexc('#0B0C14'), hexc('#FFFFFF')
CORAL, VIOLET, INDIGO = hexc('#F78A94'), hexc('#9A61ED'), hexc('#534AB7')
BLUE, CYAN = hexc('#008DF1'), hexc('#10D3FE')


def curve(x, y):
    """Distance to the infinity shape, positive inside its loops."""
    r2 = x * x + y * y
    f = r2 * r2 - (x * x - y * y)
    gx, gy = 4 * x * r2 - 2 * x, 4 * y * r2 + 2 * y
    return -f / np.sqrt(gx * gx + gy * gy + 0.02)


def render(name, w, h, centre, scale, turn, dots=True, lines=(), rim=1.0, inner=1.0, seed=3):
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    px, py = (xs - centre[0] * w) / (scale * w), (ys - centre[1] * h) / (scale * w)
    c, s = np.cos(turn), np.sin(turn)
    x, y = px * c + py * s, -px * s + py * c
    d = curve(x, y)
    inside, out = np.clip(d, 0, None), np.clip(-d, 0, None)
    # The light is strongest on one stretch of the rim and fades round the loop.
    along = np.exp(-((x - 0.52) ** 2 / 0.16 + (y - 0.30) ** 2 / 0.12))
    along += 0.42 * np.exp(-((x + 0.66) ** 2 / 0.12 + (y + 0.28) ** 2 / 0.08))
    along = along * rim
    img = np.ones((h, w, 3)) * INK
    side = (d > 0).astype(np.float32)
    soft = 1 / (1 + np.exp(-d / 0.006))
    def add(col, a): img[...] = img + col * a[..., None]
    # Outside: a cool haze hugging the edge.
    add(hexc('#6B6E8A'), (1 - soft) * np.exp(-out / 0.085) * along * 0.55)
    add(VIOLET, (1 - soft) * np.exp(-out / 0.034) * along * 0.40)
    # Inside: white, coral, violet, then a deep blue well.
    band = lambda at, wide: np.exp(-((inside - at) / wide) ** 2) * soft
    add(CORAL, band(0.038, 0.034) * along ** 1.3 * 0.95 * inner)
    add(VIOLET, band(0.082, 0.044) * along * 0.80 * inner)
    add(BLUE, band(0.150, 0.075) * (along ** .8) * 0.80 * inner)
    add(INDIGO, band(0.21, 0.10) * (along ** .7) * 0.40 * inner)
    # White only where the light is strong, so the far side dims to violet, not grey.
    core = np.exp(-(np.abs(d - 0.004) / 0.013) ** 1.35)
    add(WHITE, core * along ** 1.9 * 1.7)
    add(VIOLET, core * along * 0.45)
    add(CYAN, np.exp(-(np.abs(d) / 0.05) ** 1.2) * along * 0.10)
    # Dot grid, only where the blue is.
    if dots:
        g = w / 210
        u, v = (xs % g) - g / 2, (ys % g) - g / 2
        dot = np.clip(1.25 * w / 2400 * 1.1 - np.sqrt(u * u + v * v), 0, 1)
        add(CYAN, dot * soft * np.clip((inside - 0.07) / 0.05, 0, 1) * (along ** .6) * 0.34)
    # Fainter loops, like orbits.
    for k, a in lines:
        dl = curve(x / k, y / k) * k * scale * w
        add(WHITE, np.exp(-(dl / (0.75 * w / 2400)) ** 2) * a)
    rng = np.random.default_rng(seed)
    out8 = np.clip(1 - np.exp(-img * 1.25), 0, 1) ** (1 / 2.2) * 255 * 1.0
    out8 += rng.normal(0, 1.5, (h, w, 1))
    Image.fromarray(np.clip(out8, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name), quality=88, method=6)
    print(name)


if __name__ == '__main__':
    render('light-hero.webp', 2600, 1700, (0.50, 0.10), 0.70, 0.40, lines=((1.16, .04), (0.82, .05), (0.62, .035)))
    render('light-pro.webp', 2400, 1300, (0.60, 0.44), 0.44, -0.30, lines=((1.25, .035), (0.80, .05)))

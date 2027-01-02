"""Packs the loading games' pictures (scripts/blender/loading-games.py's SHOTS) into a sheet for each kind of
game (drive/public/warmup/*.webp), and writes where each picture is into drive/public/city-warmup.js.

    python scripts/pack-loading-art.py SHOTS      (needs Pillow and numpy)
"""
import hashlib
import json
import os
import re
import sys

import numpy as np
from PIL import Image, ImageChops, ImageFilter

SHOTS = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "drive", "public")
OUT = os.path.join(ROOT, "warmup")
os.makedirs(OUT, exist_ok=True)


def shot(name, scale=1.0):
    im = Image.open(os.path.join(SHOTS, name + ".png")).convert("RGBA")
    return im if scale == 1 else im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)


def paint(name):
    """How much of a colour shows in a thing: its picture in white less its picture in black."""
    a, b = shot(name), shot(name + "~")
    d = ImageChops.subtract(a.convert("RGB"), b.convert("RGB"))
    d.putalpha(a.getchannel("A"))
    return d


def lights(name):
    """A tower's windows at night, see-through where it's dark."""
    im = shot(name + "~", 0.5)
    c = np.asarray(im).astype(float)
    bright = c[..., :3].max(-1) / 255 * (c[..., 3] / 255)
    # Somebody's home in about a third of them.
    h, w = bright.shape
    home = np.random.default_rng(len(name) + w * h).random((h // 5 + 1, w // 4 + 1)) < 0.36
    bright = bright * np.repeat(np.repeat(home, 5, 0), 4, 1)[:h, :w]
    out = np.zeros(c.shape, np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = 255, 196, 116
    out[..., 3] = (np.clip(bright, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(out)


def noise(rnd, w, h, sizes, stretch=1):
    total = np.zeros((h, w))
    for s, k in sizes:
        small = rnd.random((h // s + 3, w // (s * stretch) + 3)).astype(np.float32)
        total += np.asarray(Image.fromarray(small).resize((w + 2 * s * stretch, h + 2 * s), Image.BICUBIC))[s:s + h, s * stretch:s * stretch + w] * k
    return total / sum(k for _, k in sizes)


def cloud(seed, w=380, h=120):
    """A bank of fair-weather cloud: thick and lit along its top, thinning out below and at its ends."""
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1)
    f = noise(rnd, w, h, ((34, 8), (17, 5), (9, 3), (5, 1.6), (3, 0.8)), 2)
    shape = np.clip(1 - ((x - 0.5) / 0.48) ** 2, 0, 1) ** 0.7 * np.clip((y - 0.06) / 0.3, 0, 1) * np.clip((0.94 - y) / 0.34, 0, 1)
    a = np.clip((f * shape - 0.27) * 4.2, 0, 1)
    a = a * a * (3 - 2 * a)
    lit = 1 - np.clip(y - 0.25, 0, 1) * 0.34 - a * 0.05
    im = np.dstack([255 * lit, 251 * lit, 250 * np.clip(lit + 0.05, 0, 1), a * 235]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(im)
    im.putalpha(im.getchannel("A").filter(ImageFilter.GaussianBlur(1.8)))
    return im


def asphalt(s=128):
    """Road, its edges meeting."""
    rnd = np.random.default_rng(2)
    f = rnd.normal(0, 1, (s, s))
    soft = sum(np.roll(f, (i, j), (0, 1)) for i in range(-1, 2) for j in range(-1, 2)) / 9
    wide = np.real(np.fft.ifft2(np.fft.fft2(rnd.normal(0, 1, (s, s))) * np.exp(-(np.add.outer(np.fft.fftfreq(s) ** 2, np.fft.fftfreq(s) ** 2)) * 900)))
    v = 62 + soft * 15 + wide / wide.std() * 2.5
    return Image.fromarray(np.dstack([v, v + 3, v + 8, np.full((s, s), 255)]).clip(0, 255).astype(np.uint8))


PAINTED = ["sedan", "hatchback", "coupe", "compact", "wagon", "minivan", "sport", "pickup"]
PLAIN = ["taxi", "police", "postvan", "ambulance", "garbage", "citybus"]


def both(name):
    return {name: shot(name + "~"), name + "+": paint(name)}


SHEETS = {
    "scene": lambda: {
        **{f"tower-{i}": shot(f"tower-{i}", 0.8) for i in range(8)},
        **{f"night-{i}": lights(f"tower-{i}") for i in range(8)},
        **{f"tree-{i}": shot(f"tree-{i}", 0.75) for i in range(3)},
        **{f"cloud-{i}": cloud(i + 3) for i in range(3)},
        "asphalt": asphalt(),
    },
    "air": lambda: {**{n: shot(n) for n in ("ball", "tyre", "cone", "donut", "hubcap")}, **both("balloon")},
    "stack": lambda: {**{f"floor-{i}": shot(f"floor-{i}") for i in range(8)}, "podium": shot("podium")},
    "lights": lambda: {
        "signal": shot("signal"),
        # (Each lamp lit: a square 2.5 times its radius across, round its middle.)
        **{f"lit-{i}": shot(f"signal-{i}").crop(tuple(round(320 + 640 / 5.3 * v) for v in ((1.2 if i % 2 else -1.2) - 1.15, (1.2 if i > 1 else -1.2) * 0.974 - 1.15, (1.2 if i % 2 else -1.2) + 1.15, (1.2 if i > 1 else -1.2) * 0.974 + 1.15))) for i in range(4)},
    },
    "cars": lambda: {**{k: v for n in PAINTED for k, v in both("top-" + n).items()}, **{"top-" + n: shot("top-" + n) for n in PLAIN}, **{f"treetop-{i}": shot(f"treetop-{i}") for i in range(3)}},
    "jump": lambda: {**both("side-sport"), **{f"block-{n}": shot(f"block-{n}") for n in ("cone", "drum", "barrier", "barricade", "dumpster", "bricks")}},
    "gears": lambda: {"dial": shot("dial"), "hub": shot("hub")},
}


def pack(pictures, wide=1024, gap=2):
    """Shelves, tallest first."""
    at, x, y, row = {}, 0, 0, 0
    for name, im in sorted(pictures.items(), key=lambda kv: -kv[1].height):
        if x + im.width > wide:
            x, y, row = 0, y + row + gap, 0
        at[name] = (x, y, im.width, im.height)
        x, row = x + im.width + gap, max(row, im.height)
    sheet = Image.new("RGBA", (max(a[0] + a[2] for a in at.values()), y + row), (0, 0, 0, 0))
    for name, im in pictures.items():
        sheet.paste(im, at[name][:2])
    return sheet, at


table = {}
for name, make in SHEETS.items():
    sheet, at = pack(make())
    path = os.path.join(OUT, name + ".webp")
    sheet.save(path, quality=80, alpha_quality=85, method=6)
    table[name] = at
    print(f"{name}.webp {sheet.size} {os.path.getsize(path) / 1024:.0f} KB")

game = os.path.join(ROOT, "city-warmup.js")
text = open(game).read()
rows = "\n".join("\t\t" + name + ": { " + ", ".join(f"'{k}': {json.dumps(list(v))}" for k, v in at.items()) + " }," for name, at in table.items())
text, n = re.subn(r"(// \(pack-loading-art\.py writes these\.\)\n\tconst SHEETS = \{\n)(?:\t\t[^\n]*\n)*\t\};", lambda m: m[1] + rows + "\n\t};", text)
seen = hashlib.sha256(b"".join(open(os.path.join(OUT, name + ".webp"), "rb").read() for name in table)).hexdigest()[:8]
text = re.sub(r"const DRAWN = '\w*'", f"const DRAWN = '{seen}'", text)
print("written into city-warmup.js" if n else "no SHEETS in city-warmup.js")
open(game, "w").write(text)

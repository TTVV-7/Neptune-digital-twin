"""An oil tanker for City Drive's docks, big and small: one model each, set down at every berth ( icon-places.js, `parts` ).
  python tankship.py OUT port-tanker|port-tanker-small [preview]
+x the bow, y 0 the water. Metres. No names, no line's marks."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look  # noqa: E402
from portkit import bar, guard, plates, shell  # noqa: E402

# How long, how broad, how high her deck is, how fine her bow; her side's paint, her foot's, her deck's, her funnel's; the house's decks.
SHIPS = {"port-tanker": (228.0, 40.0, 11.4, 46.0, 0x1E2124, 0x8A2C24, 0x86382B, 0x27537E, 6),
         "port-tanker-small": (174.0, 28.6, 10.6, 44.0, 0x8C2B26, 0x5B2A26, 0x3F7A5C, 0xD9A02F, 5)}


def tanker(name):
    L, B, D, fine, paint, foot, floor, band, decks = SHIPS[name]
    k = Kit()
    m = lambda n, *a: mat("pt_" + n, *a)  # noqa: E731
    hull = Skin(plates(name.replace("-", "_") + "_side", paint, foot, 2.6), 1.0)
    white, dark, deck, grey, pane = m("white", 0xE9E9E4, 0.5), m("dark", 0x23262A, 0.7), m("deck_" + name[-5:], floor, 0.88), m("grey", 0x9AA0A3, 0.6, 0.3), m("pane", 0x24333D, 0.2, 0.3)
    buff, orange, side, funnel, pipe = m("crane", 0xD9B45A, 0.55), m("boat", 0xE0581F, 0.5), m("plain_" + name[-5:], paint, 0.55), m("funnel_" + name[-5:], band, 0.5), m("pipe", 0xB9BDBC, 0.4, 0.4)
    A, F, H = -L / 2, L / 2, B / 2
    wide, deck_at, rim = shell(k, hull, deck, side, L, B, D, fine)
    for z in (-H * 0.6, -H * 0.2, H * 0.2, H * 0.6):                                            # the stern's openings for her lines
        k.box(dark, (0.12, 1.5, 2.6), (A - 0.02, D - 3.0, z))
    for s in (-1, 1):
        guard(k, white, [(x, y, s * (w - 0.2)) for x, y, w in rim if x < F - 34], 7.0)
        for a, b in zip(rim, rim[1:]):                                                          # the bulwark round the bow
            if a[0] >= F - 34 and a[2] > 0.3:
                k.poly(side, (a[0], a[1] - 0.1, s * a[2]), (b[0], b[1] - 0.1, s * b[2]), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.15)), (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.15)))
                k.poly(side, (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.13)), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.13)), (b[0], b[1] - 0.1, s * (b[2] - 0.05)), (a[0], a[1] - 0.1, s * (a[2] - 0.05)))
        k.pipe(dark, [(F - 9.0, D - 2.6, s * 4.2), (F - 8.6, D - 4.6, s * 4.0)], 0.35, 6)       # an anchor in its pocket
        k.box(dark, (2.2, 0.5, 0.5), (F - 8.8, D - 5.0, s * 4.0))
    fy = D + 3.4
    k.pipe(white, [(F - 13, fy, 0), (F - 13, fy + 12, 0)], [0.45, 0.2], 6)                      # the foremast; her winches
    k.box(white, (0.4, 0.3, 3.4), (F - 13, fy + 9, 0))
    for z in (-H * 0.28, H * 0.28):
        k.pipe(grey, [(F - 21, fy + 0.4, z - 1.6), (F - 21, fy + 0.4, z + 1.6)], 1.0, 10)
        k.pipe(grey, [(F - 25, fy - 0.2, z - 1.4), (F - 25, fy - 0.2, z + 1.4)], 0.7, 8)
    # The cargo deck: the pipes down its middle on their frames, a walkway over them, the tanks' lids either side, the crossing pipes amidships where the shore's arms join.
    house = A + 27.0
    x0, x1, mid = house + 13.0, F - 38.0, 4.0
    for z in (-3.4, -2.2, -1.0, 1.0, 2.2):
        k.pipe(pipe, [(x0, D + 1.7, z), (x1 - abs(z) * 3.0, D + 1.7, z)], 0.38 if z != 2.2 else 0.24, 8)
    n = int((x1 - x0) / 9.5)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        bar(k, deck, (x, D, -4.4), (x, D + 1.2, -4.4), 0.4)
        bar(k, deck, (x, D, 5.4), (x, D + 2.9, 5.4), 0.4)
        bar(k, deck, (x, D + 1.2, -4.6), (x, D + 1.2, 5.6), 0.35)
        bar(k, deck, (x, D, 3.6), (x, D + 2.9, 3.6), 0.25)
    k.box(grey, (x1 - x0, 0.14, 1.9), ((x0 + x1) / 2, D + 2.9, 4.5))
    for z in (3.6, 5.4):
        guard(k, white, [(x0, D + 3.04, z), (x1, D + 3.04, z)], 6.0)
    tanks = 6 if L > 200 else 5
    for i in range(tanks):
        x = x0 + (x1 - x0) * (i + 0.5) / tanks
        for s in (-1, 1):
            w = min(wide(x, D), H)
            z = s * w * 0.52
            k.turned(deck, [(1.2, D), (1.2, D + 1.1), (1.4, D + 1.15), (1.4, D + 1.35), (0.0, D + 1.4)], 12, (x - 3.5, 0, z))
            k.turned(white, [(0.35, D), (0.35, D + 2.6), (0.6, D + 2.8), (0.25, D + 3.4), (0.0, D + 3.4)], 8, (x + 4.0, 0, z * 0.8))
            k.pipe(pipe, [(x, D + 1.7, s * 2.2), (x, D + 1.7, z), (x, D + 0.1, z)], 0.24, 6)
            for q in (-0.38, 0.0, 0.38):                                                        # the ribs across her deck, their ends standing up at the side
                bar(k, deck, (x + q * (x1 - x0) / tanks, D + 0.18, s * 5.8), (x + q * (x1 - x0) / tanks, D + 0.18, s * (wide(x + q * (x1 - x0) / tanks, D) - 1.0)), 0.3, 0.45)
    for i in range(5):
        x = mid + (i - 2) * 2.9
        k.pipe(pipe, [(x, D + 2.5, -H + 4.2), (x, D + 2.5, H - 4.2)], 0.46 if i % 4 else 0.3, 8)
        for s in (-1, 1):
            k.pipe(funnel if i % 2 else grey, [(x, D + 2.5, s * (H - 4.2)), (x, D + 2.5, s * (H - 3.7))], 0.72, 10)
            k.pipe(dark, [(x, D + 3.0, s * (H - 6.4)), (x, D + 3.7, s * (H - 6.4))], 0.5, 8)
    for s in (-1, 1):
        k.box(grey, (17.0, 0.5, 2.6), (mid, D + 0.6, s * (H - 4.0)))                            # the drip tray under them
        for q in (-7, 0, 7):
            bar(k, deck, (mid + q, D, s * (H - 5.6)), (mid + q, D + 2.3, s * (H - 5.6)), 0.4)
        x = mid + 11.0                                                                          # a hose crane each side, its arm laid along the deck
        k.turned(buff, [(1.05, D), (0.85, D + 7.5), (1.3, D + 7.8), (1.3, D + 8.6), (0.0, D + 8.7)], 12, (x, 0, s * H * 0.46))
        k.box(buff, (2.4, 2.2, 1.8), (x + 0.2, D + 8.6, s * H * 0.46))
        k.box(pane, (1.0, 1.0, 1.84), (x - 0.4, D + 9.2, s * H * 0.46))
        k.pipe(buff, [(x - 1.0, D + 10.0, s * H * 0.46), (x - 16.0, D + 11.2, s * H * 0.46)], [0.62, 0.32], 6)
        bar(k, dark, (x + 0.6, D + 10.6, s * H * 0.46), (x - 8.0, D + 10.5, s * H * 0.46), 0.22)
        k.pipe(dark, [(x - 16.0, D + 11.0, s * H * 0.46), (x - 16.0, D + 6.0, s * H * 0.46)], 0.08, 4)
    # The house right aft, a deck at a time; the bridge across the whole of her; the funnel's casing behind it; the boat on its slide over the stern.
    y = D
    for i in range(decks):
        d = 13.5 - i * 0.45
        w = B * (0.84 if i == 0 else 0.6)
        k.box(white, (d, 2.75, w), (house, y, 0))
        k.box(white, (d + 1.8, 0.14, w + 2.0), (house, y + 2.7, 0))
        for s in (-1, 1):
            c = int(w / 2.5)
            for j in range(c):
                k.box(pane, (0.1, 0.8, 0.9), (house + s * (d / 2 + 0.02), y + 1.25, (j - (c - 1) / 2) * 2.5))
            for j in range(4):
                k.box(pane, (0.9, 0.8, 0.1), (house + (j - 1.5) * 2.8, y + 1.25, s * (w / 2 + 0.02)))
            guard(k, white, [(house - d / 2 - 0.8, y + 2.84, s * (w / 2 + 0.95)), (house + d / 2 + 0.8, y + 2.84, s * (w / 2 + 0.95))], 2.8)
            if i:                                                                               # the stairs up her side, zigzag
                q = 1 if i % 2 else -1
                bar(k, grey, (house - q * 3.4, y + 0.1, s * (w / 2 + 0.55)), (house + q * 3.4, y + 2.75, s * (w / 2 + 0.55)), 0.7, 0.2)
        y += 2.8
    w = B * 0.5
    k.box(white, (8.4, 3.0, w), (house + 1.6, y, 0))
    k.box(pane, (8.5, 1.15, w + 0.1), (house + 1.6, y + 1.25, 0))
    k.box(white, (9.4, 0.2, w + 1.2), (house + 1.6, y + 3.0, 0))
    for s in (-1, 1):
        k.box(white, (3.2, 1.25, H - w / 2 + 0.6), (house + 3.8, y - 0.1, s * (w / 2 + H) / 2))
        bar(k, white, (house + 3.8, y, s * (H - 0.6)), (house + 3.8, y - 6.4, s * (B * 0.3 + 0.8)), 0.8, 1.4)
        k.ball(white, 0.9, (house - 1.0, y + 4.0, s * w * 0.3), segs=10, rings=7)
        z = s * (B * 0.3 + 2.4)
        k.pipe(orange, [(house - 4.2, D + 6.6, z), (house - 3.2, D + 6.4, z), (house + 2.0, D + 6.4, z), (house + 3.0, D + 6.8, z)], [0.6, 1.25, 1.25, 0.5], 10)
        for q in (-3.0, 2.0):
            bar(k, white, (house + q, D + 3.2, s * (B * 0.3 + 0.8)), (house + q, D + 8.6, s * (B * 0.3 + 2.6)), 0.3)
    guard(k, white, [(house - 2.8, y + 3.2, -w / 2), (house + 6.0, y + 3.2, -w / 2), (house + 6.0, y + 3.2, w / 2), (house - 2.8, y + 3.2, w / 2)], 2.8)
    k.pipe(white, [(house + 0.6, y + 3.2, 0), (house + 0.6, y + 12.5, 0)], [0.5, 0.2], 6)
    for q, a in ((5.8, 5.0), (8.6, 3.4)):
        k.box(white, (0.3, 0.25, a), (house + 0.6, y + q, 0))
        k.box(grey, (0.4, 0.35, a * 0.7), (house + 1.2, y + q + 0.5, 0))
    fx, top = house - 12.2, y - D - 1.0
    k.box(white, (8.4, top - 5.0, B * 0.36), (fx, D, 0))
    k.box(funnel, (6.8, 6.6, B * 0.22), (fx - 0.2, D + top - 5.0, 0), None, 0.92)
    k.box(dark, (6.3, 1.0, B * 0.205), (fx - 0.2, D + top + 1.6, 0))
    for q, z in ((-1.6, -1.6), (-1.6, 0), (-1.6, 1.6), (1.2, -1.0), (1.2, 1.0)):
        k.pipe(dark, [(fx + q, D + top + 2.4, z), (fx + q, D + top + 4.6, z), (fx + q - 0.7, D + top + 5.2, z)], 0.42, 8)
    k.pipe(orange, [(A + 1.6, D + 4.6, 0), (A + 2.6, D + 5.2, 0), (A + 7.6, D + 8.0, 0), (A + 8.8, D + 8.4, 0)], [0.6, 1.5, 1.5, 0.7], 10)
    for s in (-1, 1):
        bar(k, white, (A + 1.2, D + 2.9, s * 1.7), (A + 9.8, D + 7.6, s * 1.7), 0.35, 0.5)
        for q, h in ((2.0, 3.3), (8.8, 7.0)):
            bar(k, white, (A + q, D, s * 1.7), (A + q, D + h, s * 1.7), 0.35)
        k.pipe(grey, [(A + 4.5, D + 0.8, s * (H * 0.55) - 1.4), (A + 4.5, D + 0.8, s * (H * 0.55) + 1.4)], 0.8, 8)
    o = join([hull.solid("hull"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [tanker(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 11, 0), SHIPS[name][0] * 0.6, ((40, 10), (125, 22), (300, 14)), 900)

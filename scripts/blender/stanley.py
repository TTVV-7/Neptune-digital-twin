"""Stanley Park's shore for City Drive: Siwash Rock with its little tree, and the lighthouses at Brockton and Prospect Points.
  python stanley.py OUT id...    ( one id a run; metres, up from the water; icon-places.js ) Photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def square(r, y):
    return [(a * r, y, b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def round_(r, y, n=8):
    return [(math.cos(TAU * (i + 0.5) / n) * r, y, math.sin(TAU * (i + 0.5) / n) * r) for i in range(n)]


def skin(k, m, a, b, lid=False):
    for i in range(len(a)):
        j = (i + 1) % len(a)
        k.poly(m, a[i], b[i], b[j], a[j])
    if lid:
        k.poly(m, *b[::-1])


def paints():
    return {"white": mat("sp_white", 0xF1F0EA, 0.85), "red": mat("sp_red", 0xB02A20, 0.65), "stone": mat("sp_stone", 0x9A968C, 0.95), "glass": mat("sp_glass", 0x33454E, 0.2, 0.5),
            "iron": mat("sp_iron", 0x22252A, 0.5, 0.5), "rock": mat("sp_rock", 0x6F675C, 0.98), "rock2": mat("sp_rock2", 0x85796A, 0.98), "moss": mat("sp_moss", 0x55603A, 0.98),
            "bark": mat("sp_bark", 0x4B3B2C, 0.95), "needle": mat("sp_needle", 0x2F4F2C, 0.95)}


def brockton():
    """The tower of 1914: square and tapering on arches the seawall path goes through, white with a red band, its lantern red."""
    k, p = Kit(), paints()
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(p["stone"], (1.1, 5.6, 1.1), (a * 2.1, -1.5, b * 2.1))
    for side in range(4):                                                                    # the arches between its legs
        c, s = math.cos(side * TAU / 4), math.sin(side * TAU / 4)
        pts = [(-1.6, 2.6), (-1.2, 3.4), (-0.45, 3.9), (0.45, 3.9), (1.2, 3.4), (1.6, 2.6), (1.6, 4.3), (-1.6, 4.3)]
        k.poly(p["stone"], *[(u * c - 2.65 * s, y, u * s + 2.65 * c) for u, y in pts])
    for y0, y1, r0, r1, m in ((4.1, 6.4, 2.7, 2.5, "white"), (6.4, 7.6, 2.5, 2.38, "red"), (7.6, 10.6, 2.38, 2.1, "white")):
        skin(k, p[m], square(r0, y0), square(r1, y1))
    k.box(p["red"], (0.9, 1.9, 0.1), (0.0, 4.15, 2.69))
    for y in (7.9, 9.2):
        k.box(p["glass"], (0.35, 0.8, 0.1), (0.0, y, 2.38 - (y - 7.6) * 0.09))
    skin(k, p["white"], square(2.75, 10.6), square(2.75, 11.0), True)
    for x, y, z in [(a * 2.6, 11.0, b) for a in (-1, 1) for b in (-2.6, -1.3, 0, 1.3, 2.6)] + [(b, 11.0, a * 2.6) for a in (-1, 1) for b in (-1.3, 0, 1.3)]:
        k.pipe(p["white"], [(x, y, z), (x, y + 0.9, z)], 0.09, 4)
    top = [(a, 11.95, b) for a, _, b in square(2.6, 0)]
    k.pipe(p["white"], top + [top[0]], 0.1, 4)
    skin(k, p["red"], round_(1.45, 11.0), round_(1.45, 11.9))
    skin(k, p["glass"], round_(1.35, 11.9), round_(1.35, 13.3))
    for x, y, z in round_(1.37, 11.9):
        k.pipe(p["red"], [(x, y, z), (x, y + 1.4, z)], 0.07, 4)
    skin(k, p["red"], round_(1.8, 13.3), round_(0.2, 14.7), True)
    k.pipe(p["iron"], [(0, 14.7, 0), (0, 15.6, 0)], 0.05, 4)
    return k.node("brockton-lighthouse", 2.0, ground=False)


def prospect():
    """The squat white light under Prospect Point's cliff, on a stone footing."""
    k, p = Kit(), paints()
    skin(k, p["stone"], square(3.2, -1.5), square(2.8, 1.6), True)
    skin(k, p["white"], square(1.7, 1.6), square(1.35, 8.0), True)
    k.box(p["red"], (0.8, 1.7, 0.1), (0.0, 1.6, 1.68))
    skin(k, p["white"], square(1.8, 8.0), square(1.8, 8.3), True)
    skin(k, p["glass"], round_(1.0, 8.3), round_(1.0, 9.5))
    for x, y, z in round_(1.02, 8.3):
        k.pipe(p["red"], [(x, y, z), (x, y + 1.2, z)], 0.06, 4)
    skin(k, p["red"], round_(1.3, 9.5), round_(0.12, 10.7), True)
    return k.node("prospect-lighthouse", 2.0, ground=False)


def siwash():
    """The sea stack: some eighteen metres of dark rock standing by itself off the seawall, a small fir on its head."""
    k, p, roll = Kit(), paints(), random.Random(8)
    n = 13
    rows = []
    for y, rx, rz, dx in ((-2.0, 9.5, 8.0, 0.0), (0.6, 8.0, 6.6, 0.2), (2.0, 5.0, 4.4, 0.0), (6.0, 4.6, 4.0, -0.2), (9.5, 4.3, 3.6, 0.1), (13.0, 3.6, 3.2, 0.5), (16.0, 3.0, 2.6, 0.3), (17.8, 1.7, 1.6, 0.0)):
        rows.append([(dx + math.cos(TAU * i / n) * rx * roll.uniform(0.84, 1.14), y + roll.uniform(-0.45, 0.45), math.sin(TAU * i / n) * rz * roll.uniform(0.84, 1.14)) for i in range(n)])
    for level, (a, b) in enumerate(zip(rows, rows[1:])):
        for i in range(n):
            j = (i + 1) % n
            for tri in ((a[i], b[i], b[j]), (a[i], b[j], a[j])):
                m = p["moss"] if level in (1, 6) and roll.random() < 0.5 else p["rock2"] if roll.random() < 0.3 else p["rock"]
                k.poly(m, *tri)
    k.poly(p["moss"], *rows[-1][::-1])
    k.pipe(p["bark"], [(0.2, 17.4, 0.0), (0.6, 20.0, 0.2), (0.4, 22.6, 0.1)], 0.3, 6, 0.1)
    for y, r, dx in ((19.6, 2.8, 0.9), (20.8, 2.4, -0.3), (21.9, 1.7, 0.8), (22.9, 1.0, 0.4)):
        k.ball(p["needle"], r, (dx, y, 0.1), (1.0, 0.32, 0.8), 9, 5)
    for x, y, z in ((-1.6, 17.4, 0.8), (2.0, 16.4, -0.6), (-3.2, 12.6, 1.6)):
        k.ball(p["needle"], 0.9, (x, y, z), (1.0, 0.8, 1.0), 7, 4)
    return k.node("siwash-rock", 3.0, ground=False)


BUILD = {"brockton-lighthouse": brockton, "prospect-lighthouse": prospect, "siwash-rock": siwash}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

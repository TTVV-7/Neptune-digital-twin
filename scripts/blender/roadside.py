"""BC's roadside giants and waterfront art for City Drive: Kelowna's Sails, Houston's fly rod.
  python roadside.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def sails(k):
    white, steel = mat("rs_sail", 0xf4f2ec, 0.55), mat("rs_steel", 0x8f9aa3, 0.35, 0.8)
    stone = mat("rs_plinth", 0x8f8a80, 0.95)
    k.turned(stone, [(5.0, -0.2), (4.8, 0.5), (0.1, 0.5)], 32)
    for x, z, high, wide, lean in ((-1.8, 0.4, 9.0, 2.6, 0.5), (0.4, -0.6, 13.0, 3.6, 0.8), (2.2, 0.8, 7.5, 2.2, 0.4)):
        mast = [(x, 0.5, z), (x + lean, high, z)]
        k.pipe(steel, mast, 0.12, 8, r1=0.05)
        n = 14
        luff = [(x + lean * t, 0.5 + (high - 0.5) * t, z) for t in (i / n for i in range(n + 1))]
        leech = [(p[0] + wide * (1 - i / n) * 0.95 + math.sin(math.pi * i / n) * wide * 0.3, p[1] * 0.97 + 0.3,
                  p[2] + math.sin(math.pi * i / n) * 0.7) for i, p in enumerate(luff)]
        for i in range(n):
            k.poly(white, luff[i], leech[i], leech[i + 1], luff[i + 1])


def fly_rod(k):
    cork, rod = mat("rs_cork", 0xc7a06a, 0.9), mat("rs_rod", 0x6d3b1f, 0.35, 0.3)
    steel, line = mat("rs_steel", 0x8f9aa3, 0.35, 0.8), mat("rs_line", 0xe8e3c8, 0.6)
    red, feather = mat("rs_red", 0xc0392b, 0.6), mat("rs_feather", 0x3a6b3f, 0.8)
    stone = mat("rs_plinth", 0x8f8a80, 0.95)
    k.turned(stone, [(2.2, -0.2), (2.0, 1.0), (0.1, 1.0)], 20, at=(-7, 0, 0))
    pts = [(-7.0 + t * 14.0, 1.0 + 15.0 * t - 4.0 * t * t, 0) for t in (i / 16 for i in range(17))]
    k.pipe(cork, pts[:3], 0.34, 10)
    k.pipe(rod, pts[2:], 0.24, 10, r1=0.05)
    reel = (pts[1][0] + 0.55, pts[1][1] - 0.45, 0)
    for s in (-0.3, 0.3):
        k.pipe(steel, [(reel[0], reel[1], s - 0.04), (reel[0], reel[1], s + 0.04)], 0.95, 20)
    k.pipe(line, [(reel[0], reel[1], -0.26), (reel[0], reel[1], 0.26)], 0.55, 16)
    for i in range(3, 17, 2):
        x, y, _ = pts[i]
        k.pipe(steel, [(x + 0.22 * math.cos(TAU * j / 10), y - 0.3 + 0.22 * math.sin(TAU * j / 10), 0) for j in range(11)], 0.03, 4)
    tip = pts[-1]
    drop = [(tip[0] + 2.0 * t, tip[1] - 8.5 * t * t, 0) for t in (i / 10 for i in range(11))]
    k.pipe(line, [reel] + [(p[0], p[1] - 0.3, 0) for p in pts[3::3]] + drop, 0.035, 4)
    x, y, _ = drop[-1]
    k.pipe(red, [(x, y, 0), (x + 0.3, y - 1.0, 0)], 0.3, 10, r1=0.1)
    k.pipe(steel, [(x + 0.3, y - 1.0, 0), (x + 0.6, y - 1.7, 0), (x + 1.1, y - 1.5, 0), (x + 1.05, y - 1.0, 0)], 0.07, 6)
    for s in (-1, 1):
        k.poly(feather, (x, y, 0), (x + 1.4, y + 0.3, s * 0.7), (x + 0.5, y - 0.8, s * 0.15))
        k.poly(line, (x, y - 0.2, 0), (x - 0.7, y - 1.1, s * 0.5), (x + 0.2, y - 0.7, s * 0.1))


BUILD = {"kelowna-sails": sails, "houston-fly-rod": fly_rod}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])

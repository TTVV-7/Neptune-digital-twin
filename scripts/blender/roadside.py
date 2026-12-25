"""BC's roadside giants and waterfront art for City Drive: Mr. PG, Kelowna's Ogopogo and Sails, Houston's fly rod.
  python roadside.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap (Mr. PG's from travel listings); photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def mr_pg(k):
    wood, end = mat("rs_log", 0xb98a4e, 0.85), mat("rs_logend", 0xdcb97c, 0.9)
    red, white = mat("rs_red", 0xc0392b, 0.6), mat("rs_white", 0xf0ece2, 0.7)
    black, stone = mat("rs_black", 0x1f1c19, 0.7), mat("rs_plinth", 0x8f8a80, 0.95)

    def log(a, b, r, r1=None):
        k.pipe(wood, [a, b], r, 14, r1=r1)
        for p, q, rad in ((a, b, r), (b, a, r1 or r)):
            d = [p[i] - q[i] for i in range(3)]
            n = math.sqrt(sum(v * v for v in d))
            k.pipe(end, [p, tuple(p[i] + d[i] / n * 0.06 for i in range(3))], rad * 0.86, 14)

    k.turned(stone, [(2.6, -0.2), (2.4, 0.6), (0.1, 0.6)], 24)
    for s in (-1, 1):
        k.box(wood, (1.0, 0.5, 1.5), (s * 0.75, 0.6, 0.25))
        log((s * 0.75, 1.1, 0), (s * 0.55, 3.4, 0), 0.42)
        log((s * 1.15, 5.7, 0), (s * 2.45, 4.0, 0.2), 0.34)
        k.ball(wood, 0.42, (s * 2.5, 3.85, 0.25))
    log((0, 3.3, 0), (0, 6.1, 0), 1.15)
    log((0, 6.1, 0), (0, 6.45, 0), 0.45)
    log((0, 6.45, 0), (0, 8.2, 0), 0.98)
    for s in (-1, 1):
        k.ball(white, 0.24, (s * 0.38, 7.6, 0.92), (1, 1, 0.5))
        k.ball(black, 0.1, (s * 0.38, 7.6, 1.06))
    k.pipe(end, [(0, 7.4, 0.95), (0, 7.2, 1.45)], 0.17, 8, r1=0.06)
    k.pipe(red, [(-0.45, 6.95, 0.9), (0, 6.8, 1.0), (0.45, 6.95, 0.9)], 0.08, 6)
    k.turned(red, [(1.3, 8.15), (1.28, 8.3), (0.9, 8.4), (0.8, 8.95), (0.4, 9.2), (0.05, 9.25)], 20)
    k.box(white, (1.5, 0.75, 0.1), (0, 4.6, 1.14))
    k.pipe(black, [(-0.45, 4.8, 1.22), (-0.45, 5.2, 1.22), (-0.1, 5.2, 1.22), (-0.1, 5.0, 1.22), (-0.45, 5.0, 1.22)], 0.05, 4)
    k.pipe(black, [(0.5, 5.2, 1.22), (0.15, 5.2, 1.22), (0.15, 4.8, 1.22), (0.5, 4.8, 1.22), (0.5, 5.0, 1.22), (0.33, 5.0, 1.22)], 0.05, 4)


def ogopogo(k):
    skin, belly = mat("rs_serpent", 0x4f8f4a, 0.45), mat("rs_serpent2", 0xc9c06a, 0.55)
    black, red = mat("rs_black", 0x1f1c19, 0.7), mat("rs_red", 0xc0392b, 0.6)
    water, stone = mat("rs_pool", 0x3f7f9a, 0.15, 0.2), mat("rs_plinth", 0x8f8a80, 0.95)
    k.turned(stone, [(4.6, -0.2), (4.5, 0.35), (0.1, 0.35)], 32, scale=(1.0, 0.45))
    k.turned(water, [(4.2, 0.36), (0.1, 0.37)], 32, scale=(1.0, 0.45))

    def arc(x0, x1, high, r0, r1):
        pts = [(x0 + (x1 - x0) * i / 12, 0.2 + math.sin(math.pi * i / 12) * high, 0) for i in range(13)]
        k.pipe(skin, pts, r0, 10, r1=r1)
        for i in range(2, 11, 2):
            x, y, z = pts[i]
            k.pipe(belly, [(x, y + r0 * 0.75, z), (x, y + r0 + 0.3, z)], 0.14, 5, r1=0.01)

    arc(-2.0, 0.0, 1.35, 0.34, 0.32)
    arc(0.3, 2.0, 1.0, 0.3, 0.26)
    neck = [(-2.4, 0.3, 0), (-2.9, 1.2, 0), (-2.8, 2.0, 0), (-3.2, 2.55, 0)]
    k.pipe(skin, neck, 0.42, 10, r1=0.3)
    k.ball(skin, 0.42, (-3.45, 2.65, 0), (1.45, 0.85, 0.9))
    k.ball(belly, 0.3, (-3.6, 2.48, 0), (1.5, 0.6, 0.85))
    k.pipe(red, [(-4.0, 2.52, 0), (-4.35, 2.42, 0)], 0.07, 5, r1=0.01)
    for s in (-1, 1):
        k.ball(black, 0.09, (-3.5, 2.82, s * 0.3))
        k.pipe(belly, [(-3.2, 2.95, s * 0.2), (-2.95, 3.35, s * 0.32)], 0.08, 5, r1=0.01)
    tail = [(2.3, 0.2, 0), (3.0, 0.8, 0), (3.4, 1.6, 0), (3.1, 2.0, 0)]
    k.pipe(skin, tail, 0.26, 8, r1=0.08)
    for s in (-1, 1):
        k.poly(belly, (3.1, 2.0, 0), (2.6, 2.3 + s * 0.3, s * 0.4), (2.9, 1.8, s * 0.15))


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


BUILD = {"mr-pg": mr_pg, "ogopogo": ogopogo, "kelowna-sails": sails, "houston-fly-rod": fly_rod}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])

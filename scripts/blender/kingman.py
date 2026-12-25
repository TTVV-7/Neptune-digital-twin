"""Kingman for City Drive, on Route 66: the steam locomotive 3759 in its park (tender and caboose behind it, on their own track),
the old powerhouse that is now the visitor center, and the drive-through Route 66 shield.
  python kingman.py OUT id...    ( one id a run; x along the heading, z to its right; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from paris import disc, facing  # noqa: E402
from rome import letters  # noqa: E402


def paints():
    return {
        "black": mat("km_black", 0x17181A, 0.55, 0.4), "grey": mat("km_steel", 0x55585C, 0.5, 0.6), "white": mat("km_white", 0xEDEBE2, 0.8),
        "red": mat("km_red", 0x8E3527, 0.75), "rust": mat("km_rust", 0x6B4A36, 0.9), "tie": mat("km_tie", 0x4A3A2B, 0.95), "gravel": mat("km_gravel", 0xA39684, 0.98),
        "walk": mat("km_walk", 0xC9C2B4, 0.95), "orange": mat("km_orange", 0xC4521C, 0.7), "brass": mat("km_brass", 0xB89142, 0.35, 0.7), "glass": mat("km_glass", 0x2A3A44, 0.25, 0.4),
        "wall": mat("km_wall", 0xC2AC86, 0.95), "trim": mat("km_trim", 0xD6C6A4, 0.93), "green": mat("km_green", 0x3F7468, 0.8), "roof": mat("km_roof", 0xD9D8D2, 0.6, 0.3), "base": mat("km_base", 0x8C7C62, 0.96),
    }


def along(k, m, x0, x1, y, z, r, sides=14):
    """A drum lying along x, closed at both ends."""
    k.pipe(m, [(x0, y, z), ((x0 + x1) / 2, y, z), (x1, y, z)], r, sides, caps=True, angle=40)


def wheel(k, p, x, z, r, spokes=True):
    """A wheel on the rail, its face outward."""
    side = 1 if z > 0 else -1
    F = facing(x, z, 0, side)
    for q, d, m in ((r, 0.0, "black"), (r * 0.86, 0.1, "grey")):
        k.grid(p[m], [disc(F, q, d - 0.08, 0, r + 0.2, 18), disc(F, q, d + 0.08, 0, r + 0.2, 18)], True, 35)
        k.poly(p[m], *disc(F, q, d + 0.08, 0, r + 0.2, 18))
    k.poly(p["black"], *disc(F, r * 0.68, 0.19, 0, r + 0.2, 18))
    if spokes:
        for i in range(8):
            a = TAU * i / 8
            k.pipe(p["grey"], [F(math.cos(a) * r * 0.16, r + 0.2 + math.sin(a) * r * 0.16, 0.22), F(math.cos(a) * r * 0.72, r + 0.2 + math.sin(a) * r * 0.72, 0.22)], r * 0.07, 4)
    k.poly(p["grey"], *disc(F, r * 0.18, 0.26, 0, r + 0.2, 10))


def track(k, p, x0, x1):
    cube(k, p["gravel"], x0 - 1, x1 + 1, -2.0, 2.0, -0.6, 0.06, 6.0)
    cube(k, p["walk"], x0 - 1, x1 + 1, 2.4, 4.6, -0.6, 0.1, 6.0)                              # the walk beside it
    x = x0
    while x < x1:
        k.box(p["tie"], (0.28, 0.12, 2.6), (x, 0.04, 0))
        x += 0.7
    for z in (-0.75, 0.75):
        k.box(p["rust"], (x1 - x0, 0.14, 0.1), ((x0 + x1) / 2, 0.14, z))


def steam():
    k, p = Kit(), paints()
    track(k, p, -24.0, 22.0)
    # the engine: its front at +x
    y = 3.0
    along(k, p["black"], 0.0, 11.0, y, 0, 1.25)                                              # boiler
    along(k, p["black"], -2.0, 0.0, y, 0, 1.4)                                               # firebox
    along(k, p["black"], 11.0, 13.6, y, 0, 1.33)                                             # smokebox
    along(k, p["grey"], 13.6, 13.85, y, 0, 1.15)                                             # its door
    k.ball(p["grey"], 0.18, (13.95, y, 0))
    for x in (1.5, 4.5, 7.5, 10.9):
        along(k, p["grey"], x, x + 0.1, y, 0, 1.29)                                          # boiler bands
    k.pipe(p["black"], [(12.3, y + 1.1, 0), (12.3, y + 2.0, 0), (12.3, y + 2.3, 0)], [0.5, 0.45, 0.55], 14)       # stack
    k.ball(p["orange"], 0.62, (12.3, y + 2.6, 0), (1.0, 0.85, 1.0))                          # the cap it wears
    k.ball(p["black"], 0.75, (7.4, y + 1.15, 0), (1.35, 0.8, 0.95))                          # sand dome
    k.ball(p["black"], 0.65, (3.6, y + 1.2, 0), (1.25, 0.8, 0.95))                           # steam dome
    k.ball(p["brass"], 0.28, (9.8, y + 1.55, 0), (1.0, 1.15, 1.0))                           # bell
    k.pipe(p["brass"], [(2.0, y + 1.25, 0.3), (2.0, y + 2.0, 0.3)], 0.07, 6)                 # whistle
    k.box(p["black"], (0.5, 0.5, 0.5), (13.7, y + 1.25, 0))                                  # headlight
    k.box(p["glass"], (0.06, 0.34, 0.34), (13.98, y + 1.33, 0))
    # running boards and pipes
    for z in (-1.45, 1.45):
        k.box(p["black"], (15.0, 0.12, 0.5), (6.2, 2.45, z))
        k.pipe(p["grey"], [(-1.5, 3.55, z * 0.92), (12.8, 3.55, z * 0.92)], 0.06, 6)
        k.pipe(p["grey"], [(1.0, 2.9, z * 0.95), (10.5, 2.75, z * 0.95)], 0.09, 6)
    # the frame, cylinders, pilot
    k.box(p["black"], (17.0, 0.5, 1.5), (5.4, 1.5, 0))
    for z in (-1.35, 1.35):
        along(k, p["black"], 11.0, 13.0, 1.45, z, 0.55)
        along(k, p["grey"], 13.0, 13.1, 1.45, z, 0.4)
    k.box(p["black"], (0.35, 0.45, 3.0), (14.2, 1.15, 0))                                    # front beam
    for i in range(9):
        z = -1.5 + i * 0.375
        k.pipe(p["black"], [(14.35, 1.2, z * 0.8), (15.5 - abs(z) * 0.55, 0.3, z)], 0.07, 4)
    k.pipe(p["black"], [(14.45, 0.3, -1.5), (15.55, 0.3, 0), (14.45, 0.3, 1.5)], 0.09, 4)
    # wheels: four leading, four drivers, four trailing, and the rods
    for z in (-0.95, 0.95):
        for x in (11.2, 12.9):
            wheel(k, p, x, z, 0.5, False)
        for x in (1.8, 4.1, 6.4, 8.7):
            wheel(k, p, x, z, 1.02)
        for x in (-1.9, -0.4):
            wheel(k, p, x, z, 0.6, False)
    for z in (-1.3, 1.3):
        k.box(p["grey"], (7.2, 0.22, 0.12), (5.25, 1.05, z))
        k.pipe(p["grey"], [(4.1, 1.15, z * 1.06), (11.2, 1.45, z * 1.06)], 0.1, 6)
    # the cab
    cube(k, p["black"], -4.6, -2.0, -1.55, 1.55, 2.1, 4.9, 3.0)
    along_roof = [(-5.0, 4.85, -1.65), (-1.8, 4.85, -1.65), (-1.8, 5.35, 0), (-5.0, 5.35, 0), (-5.0, 4.85, 1.65), (-1.8, 4.85, 1.65)]
    k.poly(p["black"], along_roof[0], along_roof[1], along_roof[2], along_roof[3])
    k.poly(p["black"], along_roof[3], along_roof[2], along_roof[5], along_roof[4])
    for z in (-1.56, 1.56):
        for x in (-3.9, -2.75):
            F = facing(x, z, 0, 1 if z > 0 else -1)
            wall(k, p["glass"], F, -0.4, 0.4, 3.65, 4.55, 0.02)
        F = facing(-3.3, z, 0, 1 if z > 0 else -1)
        letters(k, p["white"], F, "3759", 0, 2.75, 0.55, 0.03)
    # the tender
    cube(k, p["black"], -15.2, -5.2, -1.55, 1.55, 1.5, 4.1, 2.5)
    cube(k, p["black"], -14.6, -7.0, -1.2, 1.2, 4.1, 4.55, 2.5)
    for z in (-1.57, 1.57):
        F = facing(-10.2, z, 0, 1 if z > 0 else -1)
        letters(k, p["white"], F, "3759", 0, 2.1, 1.0, 0.03)
        letters(k, p["white"], F, "KINGMAN, ARIZONA", 0, 3.45, 0.34, 0.03)
    for z in (-0.95, 0.95):
        for x in (-14.1, -12.7, -7.7, -6.3):
            wheel(k, p, x, z, 0.5, False)
    # the red caboose behind
    cube(k, p["red"], -23.2, -16.2, -1.45, 1.45, 1.5, 4.0, 2.5)
    cube(k, p["black"], -23.4, -16.0, -1.55, 1.55, 4.0, 4.14, 4.0)
    cube(k, p["red"], -20.8, -18.6, -1.3, 1.3, 4.14, 5.1, 2.5)
    cube(k, p["black"], -21.0, -18.4, -1.45, 1.45, 5.1, 5.22, 4.0)
    for z in (-1.47, 1.47):
        for x in (-22.2, -20.6, -18.8, -17.2):
            F = facing(x, z, 0, 1 if z > 0 else -1)
            wall(k, p["glass"], F, -0.32, 0.32, 2.7, 3.5, 0.02)
    for z in (-0.95, 0.95):
        for x in (-22.4, -21.0, -18.4, -17.0):
            wheel(k, p, x, z, 0.45, False)
    for x in (-23.6, -15.8):
        k.box(p["black"], (0.5, 0.15, 2.6), (x, 1.35, 0))
        for z in (-1.2, 0, 1.2):
            k.pipe(p["black"], [(x, 1.45, z), (x, 2.5, z)], 0.05, 4)
        k.pipe(p["black"], [(x, 2.5, -1.2), (x, 2.5, 1.2)], 0.05, 4)
    for _, verts, _ in k.parts.values():                                                     # up on its bed, clear of the grass
        verts[:] = [(x, y + 0.3, z) for x, y, z in verts]
    return k.node("kingman-steam", 5.0)


def tall(k, p, F, s, y0, w, h):
    """A tall window with a round head, its green frame and bars."""
    r = w / 2
    spring = y0 + h - r
    outline = [(s - r, y0), (s + r, y0)] + [(s + r * math.cos(math.pi * i / 8), spring + r * math.sin(math.pi * i / 8)) for i in range(9)]
    k.poly(p["glass"], *[F(a, b, 0.05) for a, b in outline])
    ring = [F(a, b, 0.1) for a, b in outline + [outline[0]]]
    k.pipe(p["green"], ring, 0.11, 4)
    for a in (-r / 3, r / 3):
        k.pipe(p["green"], [F(s + a, y0, 0.09), F(s + a, spring + r * 0.9, 0.09)], 0.045, 4)
    for t in (0.3, 0.55, 0.78):
        k.pipe(p["green"], [F(s - r, y0 + (spring - y0) * t * 1.25, 0.09), F(s + r, y0 + (spring - y0) * t * 1.25, 0.09)], 0.045, 4)
    k.pipe(p["trim"], [F(s + (r + 0.28) * math.cos(math.pi * i / 8), spring + (r + 0.28) * math.sin(math.pi * i / 8), 0.08) for i in range(9)], 0.14, 4)
    k.box(p["trim"], (w + 0.5, 0.22, 0.35), (s, y0 - 0.22, 0.1), F)


def powerhouse():
    k, p = Kit(), paints()
    W, D, H, R = 25.0, 17.0, 9.6, 13.2                                                       # half length, half width, eaves, ridge
    cube(k, p["base"], -W - 0.15, W + 0.15, -D - 0.15, D + 0.15, -2.0, 0.9, 4.0, False)
    cube(k, p["wall"], -W, W, -D, D, 0.9, H, 4.0, False)
    for side in (-1, 1):
        F = facing(0, side * D, 0, side)
        n = 9
        for i in range(n):
            s = -W + (i + 0.5) * 2 * W / n
            if i == 4:
                tall(k, p, F, s, 0.2, 3.6, 5.2)                                              # the door
                tall(k, p, F, s, 6.2, 3.0, 2.8)
            else:
                tall(k, p, F, s, 2.0, 3.0, 6.4)
        for i in range(n + 1):
            s = -W + i * 2 * W / n
            k.box(p["trim"], (0.7, H, 0.4), (max(-W + 0.35, min(W - 0.35, s)), 0, 0.12), F)
        k.cornice(p["trim"], F, -W - 0.2, W + 0.2, [(0.0, H - 0.5), (0.45, H - 0.3), (0.45, H)])
    for end in (-1, 1):
        F = facing(end * W, 0, end, 0)
        for s in (-11.0, -5.5, 0.0, 5.5, 11.0):
            tall(k, p, F, s, 2.0, 3.0, 6.4)
        for s in (-D + 0.35, -13.6, -8.2, -2.75, 2.75, 8.2, 13.6, D - 0.35):
            k.box(p["trim"], (0.6, H, 0.4), (s, 0, 0.12), F)
        k.poly(p["wall"], F(-D, H), F(D, H), F(0, R))
        tall(k, p, F, 0.0, H + 0.2, 2.2, 2.2)
        k.pipe(p["trim"], [F(-D - 0.3, H, 0.15), F(0, R + 0.1, 0.15), F(D + 0.3, H, 0.15)], 0.2, 4)
    # the roof and the lantern along its ridge
    for side in (-1, 1):
        k.poly(p["roof"], (-W - 0.6, H - 0.1, side * (D + 0.6)), (W + 0.6, H - 0.1, side * (D + 0.6)), (W + 0.6, R + 0.15, 0), (-W - 0.6, R + 0.15, 0))
        x = -W
        while x <= W:
            k.pipe(p["trim"], [(x, H + 0.02, side * (D + 0.55)), (x, R + 0.25, 0.1 * side)], 0.06, 4)
            x += 3.2
    lx, lz, ly = 17.0, 3.6, R - 0.9
    cube(k, p["roof"], -lx, lx, -lz, lz, ly, ly + 2.2, 4.0, False)
    for side in (-1, 1):
        F = facing(0, side * lz, 0, side)
        s = -lx + 1.2
        while s < lx - 0.8:
            wall(k, p["glass"], F, s - 0.55, s + 0.55, ly + 0.95, ly + 1.95, 0.04)
            s += 2.0
        k.poly(p["roof"], (-lx - 0.3, ly + 2.15, side * (lz + 0.4)), (lx + 0.3, ly + 2.15, side * (lz + 0.4)), (lx + 0.3, ly + 3.3, 0), (-lx - 0.3, ly + 3.3, 0))
    for end in (-1, 1):
        k.poly(p["roof"], (end * lx, ly + 2.2, -lz), (end * lx, ly + 2.2, lz), (end * lx, ly + 3.3, 0))
    return k.node("kingman-powerhouse", 9.0)


def shield():
    k, p = Kit(), paints()
    w, hole, top = 8.2, 2.35, 3.9                                                            # width, half the way through, its height
    for d, grow, m in ((0.45, 0.28, "black"), (0.52, 0.0, "white")):
        edge = [(w * 0.44 + grow, 0.0), (w * 0.5 + grow, 1.6), (w * 0.47 + grow, 3.6), (w * 0.4 + grow, 5.0), (w * 0.5 + grow, 7.6 + grow), (w * 0.3, 8.3 + grow), (w * 0.14, 7.9 + grow), (0.0, 8.5 + grow)]
        inner = hole + (0.0 if grow else 0.3)
        lid = top + (0.0 if grow else 0.3)
        for sz in (-1, 1):
            leg = [(sz * inner, 0.0), (sz * edge[0][0], 0.0), (sz * edge[1][0], 1.6), (sz * edge[2][0], 3.6), (sz * edge[2][0] - sz * 0.02, lid), (sz * inner, lid)]
            for x in (-d, d):
                k.poly(p[m], *[(x, y, z) for z, y in leg])
            for (z0, y0), (z1, y1) in zip(leg, leg[1:] + leg[:1]):
                k.poly(p[m], (-d, y0, z0), (d, y0, z0), (d, y1, z1), (-d, y1, z1))
        head = [(-edge[2][0], lid)] + [(-z, y) for z, y in edge[3:-1]] + [(0.0, edge[-1][1])] + [(z, y) for z, y in edge[3:-1][::-1]] + [(edge[2][0], lid)]
        for x in (-d, d):
            k.poly(p[m], *[(x, y, z) for z, y in head])
        for (z0, y0), (z1, y1) in zip(head, head[1:] + head[:1]):
            k.poly(p[m], (-d, y0, z0), (d, y0, z0), (d, y1, z1), (-d, y1, z1))
    for side in (-1, 1):
        F = facing(side * 0.54, 0, side, 0)
        letters(k, p["black"], F, "ROUTE 66", 0, 6.35, 1.05, 0.02, 7.0)
        letters(k, p["orange"], F, "Kingman", 0, 5.0, 0.95, 0.02, 5.4)
        letters(k, p["black"], F, "ARIZONA", 0, 4.35, 0.4, 0.02)
    cube(k, p["walk"], -5.0, 5.0, -3.2, 3.2, -0.6, 0.07, 6.0)
    return k.node("kingman-shield", 4.0)


BUILD = {"kingman-steam": steam, "kingman-powerhouse": powerhouse, "kingman-shield": shield}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

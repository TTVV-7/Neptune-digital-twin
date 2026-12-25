"""Rotterdam for City Drive, as europe.py: the Erasmus Bridge's mast and stays, the cube houses and the pencil tower beside them, the arched market hall, the White House,
St Lawrence's church, the Euromast, the shipping line's old head office with its two green clock towers, the railway lift bridge, the three glass towers by the river.
  python europe_rotterdam.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_antwerp import Hall  # noqa: E402
from europe_flanders import crocket, ogive, wall  # noqa: E402
from europe_york import buttress, great  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing  # noqa: E402


def paints():
    return {
        "swan": mat("rt_swan", 0xC6DAE3, 0.55), "cable": mat("rt_cable", 0xE4ECEF, 0.5, 0.2), "pier": mat("rt_pale", 0x8D8A84, 0.95), "timber": mat("rt_timber", 0x24211E, 0.95), "yellow": mat("rt_yellow", 0xE0A81E, 0.7), "joint": mat("rt_joint", 0x6D5210, 0.9),
        "panel": mat("rt_panel", 0xE7E3D8, 0.8), "taupe": mat("rt_taupe", 0x8A7F78, 0.85), "zinc": mat("rt_lead", 0xA9B2B8, 0.5, 0.35), "seam": mat("rt_seam", 0x7F8990, 0.6, 0.3), "pane": mat("rt_pane", 0x27323A, 0.25, 0.3), "dark": mat("rt_dark", 0x141518, 0.95),
        "brick": mat("rt_brick", 0x9A9187, 0.95), "red": mat("rt_red", 0xB23A2C, 0.6), "deck": mat("rt_wall", 0xB9B3A6, 0.95), "cream": mat("rt_cream", 0xD9C77A, 0.7), "roofblue": mat("rt_slate", 0x4F6270, 0.6, 0.2), "conc": mat("rt_conc", 0xC2BDB2, 0.92),
        "grey": mat("rt_base", 0x8F9190, 0.9), "greyd": mat("rt_grey", 0x5E6163, 0.85), "steel": mat("rt_steel", 0xB8BEC2, 0.4, 0.6), "net": mat("rt_net", 0x9BA4A9, 0.5, 0.5),
        "tilew": mat("rt_front", 0xEDEAE0, 0.6), "tileo": mat("rt_tile", 0xC9814F, 0.75), "roofred": mat("rt2_slate", 0x74463A, 0.85), "stone": mat("rt_stone", 0xC9BB9C, 0.94), "stoned": mat("rt2_stone", 0xA59478, 0.95), "brickb": mat("rt2_brick", 0x7C5A45, 0.95), "slate": mat("rt3_slate", 0x454C54, 0.75),
        "euro": mat("rt_euro", 0xB9B3A5, 0.95), "white": mat("rt_white", 0xE3E6E6, 0.6), "gold": mat("rt_gilt", 0xE0B040, 0.3, 0.85), "copper": mat("rt_copper", 0x6FC0A6, 0.65, 0.1), "hal": mat("rt3_brick", 0x6A4A3C, 0.95), "halstone": mat("rt_quoin", 0xB79C7C, 0.92),
        "hef": mat("rt_hef", 0x4C6B5C, 0.7, 0.2), "hefl": mat("rt2_hef", 0x5D7F6E, 0.7, 0.2), "glass": mat("rt2_pane", 0x6E8795, 0.18, 0.45), "fin": mat("rt_fin", 0xC3CACF, 0.45, 0.4), "flag": mat("rt_flag", 0x2F8A55, 0.8), "sash": mat("rt_sash", 0xE6E2D8, 0.7),
    }


class Rotterdam(Hall):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}

    def beam(self, m, a, b, w, h=None):
        """A square bar from a to b."""
        self.k.pipe(self.m[m], [a, b], w * 0.62, 4, caps=False)

    def loft(self, m, rings, angle=20, caps=True):
        self.k.grid(self.m[m], rings, True, angle, caps)

    def rect(self, m, F, s0, s1, y0, y1, d=0.05):
        self.k.poly(self.m[m], F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d))


# ------------------------------------------------------------------------ the Erasmus Bridge
DECK = 13.0


def erasmus():
    # The game draws the roadway; this is all that stands over it. x runs to the south bank; the main span lies behind, at -x.
    b = Rotterdam()
    k, m = b.k, b.m
    for e in (-1, 1):                                                                # two legs astride the road, leaning back to a knee where they meet
        def ring(x, y, z, l, w):
            return [(x - l, y, e * (z - w)), (x + l, y, e * (z - w)), (x + l * 0.8, y, e * (z + w)), (x - l, y, e * (z + w))]
        b.loft("swan", [ring(-1.5, 1.0, 19.6, 9.0, 3.0), ring(0.5, DECK - 3, 18.6, 7.6, 2.7), ring(6.0, 32, 13.4, 6.2, 2.4), ring(13.4, 56, 7.2, 5.4, 2.1), ring(20.6, 79, 1.9, 5.0, 1.9)])
        # the great flat beams from its feet back to where the thick stays are held
        b.loft("swan", [[(x, y1, e * (18.6 - w)), (x, y1, e * (18.6 + w)), (x, y0, e * (18.6 + w)), (x, y0, e * (18.6 - w))] for x, y0, y1, w in ((-6, 3.0, 10.4, 2.6), (30, 5.6, 10.8, 2.3), (70, 7.6, 11.4, 2.0), (96, 8.6, 12.4, 1.8))])
        b.loft("swan", [[(x - 1.6, y, e * 18.6 - 1.4), (x + 1.6, y, e * 18.6 - 1.4), (x + 1.6, y, e * 18.6 + 1.4), (x - 1.6, y, e * 18.6 + 1.4)] for x, y in ((93, 10.4), (91.4, 15.4))])
        for i in range(16):                                                          # sixteen stays a side, a harp
            t = i / 15
            y, x = mix(85, 129.5, t), mix(-30, -268, t)
            d = DECK - 0.0068 * -x - 0.000057 * x * x                                # the roadway falls away to the north bank
            k.pipe(m["cable"], [(mix(15.6, 14.4, t), y, e * 1.4), (x, d + 0.4, e * 16.0)], 0.13, 4, caps=False)
            k.box(m["swan"], (1.4, 1.0, 1.6), (x, d - 0.5, e * 15.4))
        for q in (0, 1):
            k.pipe(m["swan"], [(22.6 - q * 0.6, 118 + q * 7, e * 1.4), (91.4 + q * 1.6, 15.4, e * (18.0 + q * 1.2))], 0.42, 8, caps=False)
    # the mast above the knee, sharp at its tip
    b.loft("swan", [[(x0, y, -w), (x1, y, -w * 0.7), (x1, y, w * 0.7), (x0, y, w)] for x0, x1, y, w in ((15.0, 25.8, 74, 3.9), (15.4, 25.8, 80, 3.6), (14.6, 24.2, 104, 2.7), (13.8, 22.6, 126, 2.0), (13.4, 20.6, 132.5, 1.7))])
    k.poly(m["swan"], (13.4, 132.5, -1.7), (20.6, 132.5, -1.2), (13.7, 139.2, -0.5))
    k.poly(m["swan"], (13.4, 132.5, 1.7), (20.6, 132.5, 1.2), (13.7, 139.2, 0.5))
    k.poly(m["swan"], (20.6, 132.5, -1.2), (20.6, 132.5, 1.2), (13.7, 139.2, 0.5), (13.7, 139.2, -0.5))
    k.poly(m["swan"], (13.4, 132.5, -1.7), (13.4, 132.5, 1.7), (13.7, 139.2, 0.5), (13.7, 139.2, -0.5))
    k.box(m["taupe"], (1.4, 9.0, 2.6), (24.2, 112, 0))
    # the trams' own way between the two roads, and the steel under it all: a belly, an edge, ribs out to the footways
    way = [(-292, 6.1), (-250, 7.7), (-200, 9.35), (-150, 10.7), (-100, 11.75), (-60, 12.4), (-30, 12.75), (0, 13.0), (76, 13.0), (90, 12.0), (120, 10.2), (150, 8.6), (180, 6.9), (213, 4.9)]
    at = lambda x: next(mix(ya, yb, (x - xa) / (xb - xa)) for (xa, ya), (xb, yb) in zip(way, way[1:]) if xa <= x <= xb)  # noqa: E731
    k.grid(m["pier"], [[(x, y - 0.22, z) for z in (-2.9, 2.9)] for x, y in way], angle=20)
    for z in (-2.05, -0.62, 0.62, 2.05):
        k.grid(m["steel"], [[(x, y - q, z + w) for w, q in ((-0.06, 0.22), (-0.05, 0.1), (0.05, 0.1), (0.06, 0.22))] for x, y in way], angle=30)
    main = [q for q in way if q[0] <= 76]
    k.grid(m["swan"], [[(x, y - q, z) for z, q in ((-11.0, 1.1), (-8.0, 2.5), (8.0, 2.5), (11.0, 1.1))] for x, y in main], angle=20)
    for e in (-1, 1):
        k.grid(m["swan"], [[(x, y - q, e * z) for z, q in ((14.8, 0.1), (15.3, 0.1), (15.3, 1.0), (14.8, 1.0))] for x, y in main], True, 20)
        for i in range(47):
            x = -288 + i * 7.7
            y = at(x)
            if x < 76:
                k.poly(m["swan"], (x, y - 0.7, e * 15.0), (x, y - 1.0, e * 15.0), (x, y - 2.45, e * 8.2), (x, y - 1.0, e * 8.2))
    # the piers: a blunt ship under the mast, another where the stays come down, a third past the part that opens, one by the north bank
    for x, l, w, top in ((0, 10.5, 27, 3.6), (98, 8.5, 32, 6.4), (168, 4.0, 27, 5.0), (-281, 3.6, 17, 5.0)):
        r = [(x - l, -w), (x, -w - l * 0.9), (x + l, -w), (x + l, w), (x, w + l * 0.9), (x - l, w)]
        b.loft("pier", [[(px, y, pz) for px, pz in r] for y in (-3.4, top)])
    for e in (-1, 1):                                                                # black timber fenders in the water beside the opening
        for x in (110, 158):
            for i in range(9):
                k.box(m["timber"], (0.5, 7.4, 0.5), (x, -3.2, e * (22 + i * 3.4)))
            for y in (1.0, 3.0):
                k.box(m["timber"], (0.7, 0.6, 28.4), (x, y, e * 35.6))
    return b.node("erasmus-bridge", 30.0)


# ------------------------------------------------------------------------ the cube houses
EDGE = 7.45
R = EDGE * math.sqrt(2 / 3)
UP = EDGE / math.sqrt(3)
STEP = 10.6
FLOOR = 7.6


def cube(b, x, z, y, turn, plain=False):
    """A house: a cube on its corner on a brick stem, yellow boards below, zinc above."""
    k, m = b.k, b.m
    P = lambda a, r, h: (x + math.cos(a) * r, y + h, z + math.sin(a) * r)  # noqa: E731
    low = [turn + TAU * i / 3 for i in range(3)]
    B, T = (x, y, z), (x, y + 3 * UP, z)
    L = [P(a, R, UP) for a in low]
    U = [P(a + TAU / 6, R, 2 * UP) for a in low]

    def face(o, a, c):
        """( u across, v up the slope from o, d out ) on the square whose lowest corner is o and whose sides run to a and c."""
        va, vc = [q - w for q, w in zip(a, o)], [q - w for q, w in zip(c, o)]
        nx, ny, nz = va[1] * vc[2] - va[2] * vc[1], va[2] * vc[0] - va[0] * vc[2], va[0] * vc[1] - va[1] * vc[0]
        l = math.sqrt(nx * nx + ny * ny + nz * nz)
        mid = [o[i] + va[i] + vc[i] - 0 for i in range(3)]
        s = 1 if nx * ((o[0] + mid[0]) / 2 - x) + ny * ((o[1] + mid[1]) / 2 - (y + 1.5 * UP)) + nz * ((o[2] + mid[2]) / 2 - z) > 0 else -1
        n = (s * nx / l, s * ny / l, s * nz / l)
        h = EDGE * math.sqrt(2)
        return lambda u, v, d=0.0: tuple(o[i] + va[i] * (v / h - u / h) + vc[i] * (v / h + u / h) + n[i] * d for i in range(3))

    H = EDGE * math.sqrt(2)
    for i in range(3):
        G = face(B, L[i], L[(i + 1) % 3])
        k.poly(m["yellow"], G(0, 0), G(-H / 2, H / 2), G(0, H), G(H / 2, H / 2))
        q = lambda mm, pts, d: k.poly(m[mm], *[G(u, v, d) for u, v in pts])  # noqa: E731
        q("panel", ((0, H - 0.05), (-1.75, H - 1.8), (-0.62, H - 1.8), (-0.62, 1.4), (0, 0.8), (0.62, 1.4), (0.62, H - 1.8), (1.75, H - 1.8)), 0.03)
        if not plain:
            for e in (-1, 1):
                q("taupe", ((e * 0.62, 1.4), (e * 1.5, 2.3), (e * 1.5, 4.6), (e * 0.62, 4.6)), 0.03)
                q("panel", ((e * 1.5, 4.9), (e * 4.7, 4.9), (e * 4.7, 5.75), (e * 1.5, 5.75)), 0.03)
                q("pane", ((e * 0.12, H - 2.3), (e * 0.95, H - 2.3), (e * 0.95, H - 1.5), (e * 0.12, H - 0.9)), 0.07)
                for u in (1.75, 2.6, 3.45):
                    q("pane", ((e * u, 5.02), (e * (u + 0.7), 5.02), (e * (u + 0.7), 5.65), (e * u, 5.65)), 0.07)
                for v0, v1 in ((5.0, 6.7), (6.85, 7.4)):
                    q("pane", ((e * 0.05, v0), (e * 0.5, v0), (e * 0.5, v1), (e * 0.05, v1)), 0.07)
                for j in range(5):                                                   # the boards run with the edges
                    u0, v0 = 1.55 + j * 0.0, 0
                    a = 1.0 + j * 0.9
                    p0, p1 = (e * max(0.65, a * 0.5), max(0.65, a * 0.5) + a), None
                    u1 = (H - a) / 2
                    q("joint", ((p0[0], p0[1]), (e * u1, u1 + a), (e * u1, u1 + a + 0.07), (p0[0], p0[1] + 0.07)), 0.015)
    for i in range(3):                                                               # ( the roof's squares: from a corner of the middle ring up to the tip )
        G = face(L[i], U[i - 1], U[i])
        k.poly(m["zinc"], G(0, 0), G(-H / 2, H / 2), G(0, H), G(H / 2, H / 2))
        q = lambda mm, pts, d: k.poly(m[mm], *[G(u, v, d) for u, v in pts])  # noqa: E731
        q("panel", ((0, H - 0.02), (-2.9, H - 2.9), (2.9, H - 2.9)), 0.03)
        for j in range(-6, 7):
            u = j * 0.72
            if abs(u) < H / 2 - 0.4:
                q("seam", ((u - 0.03, abs(u) + 0.05), (u + 0.03, abs(u) + 0.05), (u + 0.03, min(H - 2.9, H - abs(u) - 0.05)), (u - 0.03, min(H - 2.9, H - abs(u) - 0.05))), 0.05)
        if not plain:
            for e in (-1, 1):
                for u in (0.15, 1.05):
                    q("pane", ((e * u, H - 3.5), (e * (u + 0.75), H - 3.5), (e * (u + 0.75), H - 2.75), (e * u, H - 2.75)), 0.09)
            q("panel", ((0, 0.45), (-1.7, 2.1), (-1.2, 2.7), (1.2, 2.7), (1.7, 2.1)), 0.07)
            for e in (-1, 1):
                q("pane", ((e * 0.12, 0.95), (e * 1.3, 2.05), (e * 1.0, 2.45), (e * 0.12, 2.45)), 0.1)
    for p, c in [(L[i], U[i]) for i in range(3)] + [(L[i], U[i - 1]) for i in range(3)] + [(u, T) for u in U] + [(B, l) for l in L]:
        k.pipe(m["panel"] if p is not B else m["taupe"], [p, c], 0.13, 4, caps=False)
    # the stem: six sides, its walls running up to the slanting floor of the house
    r = 3.5
    ring = [low[0] + TAU * i / 6 for i in range(6)]
    tops = [(UP / R if i % 2 == 0 else 2 * UP / R) * r for i in range(6)]
    for i in range(6):
        a, c = ring[i], ring[(i + 1) % 6]
        k.poly(m["brick"], P(a, r, FLOOR - y), P(c, r, FLOOR - y), P(c, r, tops[(i + 1) % 6]), P(a, r, tops[i]))
        am = (a + c) / 2
        F = facing(x + math.cos(am) * r * 0.866, z + math.sin(am) * r * 0.866, math.cos(am), math.sin(am))
        if i % 2 == 0 and not plain:
            k.poly(m["cream"], F(-0.42, FLOOR + 1.0, 0.03), F(0.42, FLOOR + 1.0, 0.03), F(0.42, FLOOR + 2.7, 0.03), F(0, FLOOR + 3.2, 0.03), F(-0.42, FLOOR + 2.7, 0.03))
            k.poly(m["pane"], F(-0.26, FLOOR + 1.15, 0.06), F(0.26, FLOOR + 1.15, 0.06), F(0.26, FLOOR + 2.6, 0.06), F(0, FLOOR + 2.95, 0.06), F(-0.26, FLOOR + 2.6, 0.06))
        k.pipe(m["greyd"], [P(a, r + 0.06, FLOOR - y), P(a, r + 0.06, tops[i])], 0.09, 4, caps=False)


def cubes():
    # Two staggered rows on a street in the air over the Blaak, a ring round a court at either end. x runs along the row to the harbour.
    b = Rotterdam()
    k, m = b.k, b.m
    row = lambda r, xs: [(q, r) for q in xs]  # noqa: E731
    at = row(0, [STEP * i for i in range(-6, 5)]) + row(1, [STEP * (i + 0.5) for i in range(-7, 4)]) + row(-1, (-58.3, -37.1, 37.1)) + row(-2, (-63.6 + 5.3, -31.8 - 5.3)) + row(-3, (-53.0 - 0.0, -42.4)) + row(2, (0.0, 42.4)) + row(3, (5.3, 37.1)) + row(4, (10.6, 21.2, 31.8))
    y = FLOOR + 2.4
    for q, r in at:
        cube(b, q, -4.6 + 9.18 * r, y, TAU / 12)
    # the street in the air, its edge beam, railings
    out = [(-57, -47), (-39.2, -45.4), (-31, -43), (-28.4, -37.5), (-32.9, -29.9), (-22.9, -12.6), (31.2, -12.6), (35.7, -19.8), (41.8, -20), (57.7, 7.8), (54.6, 13.1), (45.8, 13), (32.9, 35.4), (9.8, 35.5), (-3.3, 12.8), (-63.8, 12.7), (-75, -9.3), (-65.2, -29.9), (-66, -38)]
    b.loft("deck", [[(q, yy, z) for q, z in out] for yy in (FLOOR - 1.7, FLOOR)])
    b.loft("panel", [[(q * 1.004, yy, z * 1.01) for q, z in out] for yy in (FLOOR - 0.9, FLOOR - 0.3)], caps=False)
    for i, (p, c) in enumerate(zip(out, out[1:] + out[:1])):
        l = math.hypot(c[0] - p[0], c[1] - p[1])
        n = max(1, round(l / 2.2))
        for j in range(n):
            q = (mix(p[0], c[0], j / n), mix(p[1], c[1], j / n))
            k.box(m["red"], (0.09, 1.1, 0.09), (q[0], FLOOR, q[1]))
        for yy in (FLOOR + 0.55, FLOOR + 1.08):
            k.pipe(m["red"], [(p[0], yy, p[1]), (c[0], yy, c[1])], 0.05, 4, caps=False)
    # glass between the stems on the street's sides, red frames, yellow lean-tos under
    for z, r, rng in ((-10.6, 0, range(-6, 4)), (10.6, 1, range(-7, 3))):
        s = -1 if z < 0 else 1
        F = facing(0, z, 0, s)
        for i in rng:
            c = STEP * (i + 0.5 * r) + STEP / 2
            c = -c if s > 0 else c
            if z > 0 and -c > 0:
                continue
            k.poly(m["pane"], F(c - 2.9, FLOOR + 2.2, -1.6), F(c + 2.9, FLOOR + 2.2, -1.6), F(c + 1.4, FLOOR + 5.4, -1.6), F(c - 1.4, FLOOR + 5.4, -1.6))
            for u in (-2.9, -1.45, 0, 1.45, 2.9):
                b.beam("red", F(c + u, FLOOR + 2.2, -1.55), F(c + u * 0.5, FLOOR + 5.3, -1.55), 0.12)
            k.poly(m["pane"], F(c - 2.7, FLOOR + 0.5, 0.3), F(c + 2.7, FLOOR + 0.5, 0.3), F(c + 2.7, FLOOR + 2.2, -1.5), F(c - 2.7, FLOOR + 2.2, -1.5))
            for u in (-2.7, -1.35, 0, 1.35, 2.7):
                b.beam("cream", F(c + u, FLOOR + 0.5, 0.36), F(c + u, FLOOR + 2.2, -1.44), 0.12)
            for yy, d in ((0.5, 0.36), (2.2, -1.44)):
                b.beam("cream", F(c - 2.7, FLOOR + yy, d), F(c + 2.7, FLOOR + yy, d), 0.14)
    # what stands on the ground: shops at both ends, the road left open between
    for part in ([(-75, -9.3), (-65.2, -29.9), (-66, -38), (-57, -47), (-39.2, -45.4), (-31, -43), (-32.9, -29.9), (-36.5, -13.5), (-58.5, 9.5), (-64.8, 10.5)], [(39.5, -16), (55.5, 7.8), (53.5, 11), (45, 11), (32, 33.2), (11, 33.3), (6, 24), (37.5, -4)]):
        for (xa, za), (xb, zb) in zip(part, part[1:] + part[:1]):
            l = math.hypot(xb - xa, zb - za)
            nx, nz = (zb - za) / l, -(xb - xa) / l
            cx, cz = sum(p[0] for p in part) / len(part), sum(p[1] for p in part) / len(part)
            if nx * ((xa + xb) / 2 - cx) + nz * ((za + zb) / 2 - cz) < 0:
                nx, nz = -nx, -nz
            F = facing((xa + xb) / 2, (za + zb) / 2, nx, nz)
            wall(k, m["brick"], F, -l / 2, l / 2, -0.6, FLOOR - 1.7, 0, 3)
            n = max(1, round(l / 4.4))
            for i in range(n):
                s = mix(-l / 2, l / 2, (i + 0.5) / n)
                w = min(1.75, l / n * 0.4)
                b.rect("pane", F, s - w, s + w, 0.4, 3.6, 0.05)
                k.box(m["cream"], (2 * w + 0.3, 0.18, 0.2), (s, 3.6, 0.08), F)
                for u in (-w, 0, w):
                    k.box(m["cream"], (0.12, 3.2, 0.14), (s + u, 0.4, 0.08), F)
                b.rect("pane", F, s - w, s + w, 4.4, 5.3, 0.05)
    return b.node("cube-houses", 14.0)


def pencil():
    # The tower the cubes belong to: six sides of concrete and glass under a steep pointed roof, everyone's pencil.
    b = Rotterdam()
    k, m = b.k, b.m
    out = [(17.2, 0), (12.6, 10.6), (-12.6, 10.6), (-17.2, 0), (-12.6, -10.6), (12.6, -10.6)]
    b.loft("conc", [[(x * q, y, z * q) for x, z in out] for y, q in ((0, 0.98), (47, 0.98))])
    for fl in range(15):
        y = 3.4 + fl * 2.95
        for i in range(6):
            (xa, za), (xb, zb) = out[i], out[(i + 1) % 6]
            l = math.hypot(xb - xa, zb - za)
            nx, nz = (za - zb) / l, (xb - xa) / l
            if nx * (xa + xb) + nz * (za + zb) < 0:
                nx, nz = -nx, -nz
            F = facing((xa + xb) / 2, (za + zb) / 2, nx, nz)
            b.rect("pane", F, -l / 2 + 0.5, l / 2 - 0.5, y + 1.0, y + 2.5, 0.0)
            n = max(2, round(l / 2.1))
            for j in range(n + 1):
                k.box(m["panel"], (0.16, 1.5, 0.16), (mix(-l / 2 + 0.5, l / 2 - 0.5, j / n), y + 1.0, 0.03), F)
            k.box(m["conc"], (l + 0.5, 1.15, 0.7), (0, y - 0.1, 0.2), F)
            if fl % 2 == 0 and l > 14:
                for e in (-1, 1):
                    k.box(m["yellow"], (3.6, 0.9, 1.1), (e * l * 0.27, y, 0.7), F)
    b.loft("panel", [[(x * q, y, z * q) for x, z in out] for y, q in ((47, 1.06), (48.2, 1.06), (48.2, 0.94))], caps=False)
    b.loft("roofblue", [[(x * qx, y, z * qz) for x, z in out] for y, qx, qz in ((48.0, 1.02, 1.02), (54.0, 0.66, 0.72), (63.0, 0.02, 0.02))])
    for i in range(6):
        x, z = out[i]
        k.pipe(m["zinc"], [(x * 1.02, 48.1, z * 1.02), (x * 0.66, 54.1, z * 0.72), (0, 63.1, 0)], 0.16, 4, caps=False)
        xa, za = out[(i + 1) % 6]
        for t in (0.3, 0.5, 0.7):
            px, pz = mix(x, xa, t), mix(z, za, t)
            k.box(m["pane"], (1.3, 1.5, 1.3), (px * 0.86, 50.0, pz * 0.88))
    k.pipe(m["steel"], [(0, 62.6, 0), (0, 66.5, 0)], 0.09, 5)
    return b.node("blaaktoren", 12.0)


# ------------------------------------------------------------------------ the market hall
def market():
    # A horseshoe of grey stone eleven storeys high with flats in it, a market under it; its ends are nets of steel holding glass. x across, z along.
    b = Rotterdam()
    k, m = b.k, b.m
    L = 59.0
    rnd = random.Random(21)

    def arch(w, top, foot, n=28):
        """Half a storey's ellipse on legs that lean out a little."""
        pts = [(-w * foot, 0.0), (-w * mix(foot, 1, 0.6), 6.0), (-w, 13.0)]
        pts += [(-w * abs(math.cos(math.pi * i / n)) ** 0.72 * (1 if i <= n / 2 else -1), 13.0 + (top - 13.0) * math.sin(math.pi * i / n) ** 0.72) for i in range(1, n)]
        return pts + [(w, 13.0), (w * mix(foot, 1, 0.6), 6.0), (w * foot, 0.0)]
    outer, inner = arch(35.0, 40.0, 0.94), arch(20.5, 33.5, 0.9)
    zs = [mix(-L, L, i / 16) for i in range(17)]
    k.grid(m["grey"], [[(x, y, z) for x, y in outer] for z in zs], angle=25)
    for e in (-1, 1):
        k.grid(m["grey"], [[(x, y, e * L) for x, y in outer], [(x, y, e * L) for x, y in inner]], angle=20)
        k.grid(m["greyd"], [[(x, y, e * L) for x, y in inner], [(x, y, e * (L - 6.5)) for x, y in inner]], angle=25)
        # the net: fine steel both ways, clear glass over it
        z = e * (L - 6.2)
        top = lambda x: 13.0 + 20.5 * max(0.0, 1 - (abs(x) / 20.5) ** 2.78) ** 0.36  # noqa: E731
        for i in range(17):
            x = mix(-19.4, 19.4, i / 16)
            k.pipe(m["net"], [(x, 0.2, z), (x, top(x) - 0.3, z)], 0.05, 4, caps=False)
        for i in range(1, 15):
            y = i * 2.3
            w = 20.2 if y < 13 else 20.5 * max(0.0, 1 - ((y - 13) / 20.5) ** 2.78) ** 0.36
            if w > 1:
                k.pipe(m["net"], [(-w, y, z), (w, y, z)], 0.05, 4, caps=False)
        for x in (-9, 0, 9):
            k.box(m["steel"], (6.4, 3.2, 0.5), (x, 0, e * (L - 5.9)))
            for u in (-2.1, 0, 2.1):
                k.box(m["pane"], (1.9, 2.8, 0.2), (x + u, 0.1, e * (L - 5.55)))
        F = facing(0, e * L, 0, e)                                                    # small square windows in the stone ring, few
        for x in (-27.8, 27.8):
            for y in range(3):
                b.rect("pane", F, x - 3.4, x + 3.4, 1.0 + y * 4.0, 3.6 + y * 4.0, 0.05)
    # the vault inside: a great soft wash of colour, no picture
    tones = [mat(f"rt_vault{i}", c, 0.8, 0, c, 0.28) for i, c in enumerate((0x5F8F3A, 0x9FBE4A, 0xD9A22F, 0xC9523A, 0x8E3F5E, 0x3F6E86, 0xE0C65A, 0x6B9E5C))]
    zi = [mix(-L + 6.6, L - 6.6, i / 14) for i in range(15)]
    for i in range(14):
        for j in range(len(inner) - 1):
            (xa, ya), (xb, yb) = inner[j], inner[j + 1]
            t = tones[int(3.6 + 2.4 * math.sin(i * 0.7 + j * 0.33) + 1.8 * math.cos(j * 0.55 - i * 0.4) + rnd.uniform(-0.5, 0.5)) % 8]
            k.poly(t, (xa, ya, zi[i]), (xb, yb, zi[i]), (xb, yb, zi[i + 1]), (xa, ya, zi[i + 1]))
    # stalls down the middle
    for z in range(-44, 45, 11):
        for x in (-9.5, 0, 9.5):
            k.box(m["taupe"], (5.4, 2.6, 7.4), (x, 0, z))
            k.box(m[("red", "yellow", "flag", "panel")[(z // 11 + int(x)) % 4]], (6.4, 0.5, 8.4), (x, 2.6, z))
    # windows round the outside, floor by floor over the curve
    seg = []
    for (xa, ya), (xb, yb) in zip(outer, outer[1:]):
        seg.append((math.hypot(xb - xa, yb - ya), xa, ya, xb, yb))
    total = sum(s[0] for s in seg)

    def on(t):
        d = t * total
        for l, xa, ya, xb, yb in seg:
            if d <= l:
                q = d / l
                return mix(xa, xb, q), mix(ya, yb, q), -(yb - ya) / l, (xb - xa) / l
            d -= l
        return seg[-1][3], seg[-1][4], 1, 0
    floors = 38
    for f in range(floors):
        t0, t1 = (f + 0.22) / floors, (f + 0.8) / floors
        x0, y0, nx, ny = on(t0)
        x1, y1, _, _ = on(t1)
        if y0 < 0.8 or y1 < 0.8:
            pass
        flat = min(y0, y1) > 38.6
        for i in range(12 if not flat else 8):
            c = mix(-L, L, (i + 0.5) / (12 if not flat else 8))
            w = 3.6 if not flat else 2.4
            o = 0.06
            k.poly(m["pane"], (x0 + nx * o, y0 + ny * o, c - w), (x1 + nx * o, y1 + ny * o, c - w), (x1 + nx * o, y1 + ny * o, c + w), (x0 + nx * o, y0 + ny * o, c + w))
            if not flat and abs(nx) > 0.75 and min(y0, y1) > 4:
                o = 0.7
                yb = min(y0, y1) - 0.2
                k.box(m["steel"], (0.9, 0.12, 2 * w), ((x0 + x1) / 2 + nx * 0.45, yb, c))
                k.box(m["greyd"], (0.08, 1.0, 2 * w), ((x0 + x1) / 2 + nx * 0.9, yb, c))
            for u in (-w / 3, w / 3):
                k.pipe(m["greyd"], [(x0 + nx * 0.1, y0 + ny * 0.1, c + u), (x1 + nx * 0.1, y1 + ny * 0.1, c + u)], 0.06, 4, caps=False)
    return b.node("markthal", 16.0)


# ------------------------------------------------------------------------ the White House
def white_house():
    # Eleven storeys of white glazed brick of 1898, the first tall building in Europe. x to the old harbour.
    b = Rotterdam()
    k, m = b.k, b.m
    W, O, R2 = m["tilew"], m["tileo"], m["roofred"]
    H = 9.7
    fl = 3.05
    G, TOP = 4.4, 4.4 + 9 * 3.05
    for q, (ax, az) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        F = facing(ax * H, az * H, ax, az)
        b.flat(F, -H, H, 0, G, [[s - 1.35, s + 1.35, 0.5, 3.4] for s in (-6.6, -2.2, 2.2, 6.6)], "tilew", 0, 2.5)
        bays = [(-6.9, 2), (-2.3, 2), (2.3, 2), (6.9, 2)] if q % 2 else [(-7.0, 2), (0, 5), (7.0, 2)]
        holes = []
        for i in range(9):
            y = G + i * fl
            for c, n in bays:
                for j in range(n):
                    s = c + (j - (n - 1) / 2) * 1.42
                    holes.append([s - 0.5, s + 0.5, y + 0.8, y + 2.62])
        b.flat(F, -H, H, G, TOP, holes, "tilew", 0, 2.5)
        k.box(m["pane"], (2 * H - 1.2, TOP - 0.4, 0.1), (0, 0.4, -0.3), F)
        for h in holes:
            k.box(m["sash"], (1.0, 0.09, 0.08), ((h[0] + h[1]) / 2, h[2] + 1.15, -0.2), F)
            k.box(m["tilew"], (1.14, 0.16, 0.2), ((h[0] + h[1]) / 2, h[2] - 0.16, 0.06), F)
        for i in range(10):
            ledge(k, W, F, -H, H, G + i * fl - 0.12, 0.26, 0, 0.22)
            if i % 2 == 0 and i < 9:
                for c, n in bays:
                    k.box(O, (n * 1.4, 0.12, 0.05), (c, G + i * fl + 0.45, 0.02), F)
        ledge(k, W, F, -H - 0.3, H + 0.3, G - 0.35, 0.5, 0, 0.6)
        for s in (-6.6, -2.2, 2.2, 6.6):                                             # striped blinds over the shops
            for j in range(6):
                u = s - 1.4 + j * 0.47
                k.poly(m["flag"] if j % 2 else W, F(u, 3.5, 0.1), F(u + 0.47, 3.5, 0.1), F(u + 0.47, 2.8, 1.3), F(u, 2.8, 1.3))
        for s in (-H + 0.35, H - 0.35) + (() if q % 2 else (-4.4, 4.4)):
            k.box(W, (0.7, TOP - G, 0.36), (s, G, 0.08), F)
        # the big gable in the middle: a wide arch of glass under orange tiles, or a clock
        w = 4.9
        n = 14
        k.poly(W, F(-w, TOP, 0.15), F(w, TOP, 0.15), F(w, TOP + 1.6, 0.15), F(3.4, TOP + 3.2, 0.15), F(0, TOP + 6.6, 0.15), F(-3.4, TOP + 3.2, 0.15), F(-w, TOP + 1.6, 0.15))
        k.grid(W, [[F(s, y, d) for s, y in ((-w, TOP), (-w, TOP + 1.6), (-3.4, TOP + 3.2), (0, TOP + 6.6), (3.4, TOP + 3.2), (w, TOP + 1.6), (w, TOP))] for d in (0.15, 0.4, -4.0)], angle=20)
        for i in range(8):
            t = i / 8
            for e in (-1, 1):
                k.box(W, (0.55, 0.5, 0.7), (e * mix(w, 0.3, t), mix(TOP + 1.7, TOP + 6.3, t ** 0.9), 0.1), F)
        if q % 2 == 0:
            for r, mm, d in ((3.6, O, 0.2), (3.0, W, 0.24), (2.5, m["pane"], 0.28)):
                k.poly(mm, *[F(r * math.cos(math.pi * i / n), TOP + 0.2 + r * math.sin(math.pi * i / n), d) for i in range(n + 1)])
            for u in (-1.2, 0, 1.2):
                k.box(m["sash"], (0.18, 2.3 if u == 0 else 1.9, 0.1), (u, TOP + 0.2, 0.32), F)
        else:
            b.clock(F, 0, TOP + 3.0, 1.35, 0.3) if hasattr(b, "clock") else None
            for e in (-1, 1):
                for r, mm, d in ((2.1, O, 0.2), (1.5, m["pane"], 0.26)):
                    k.poly(mm, *[F(e * 2.3 + r * math.cos(math.pi * i / 10), TOP + 0.1 + r * 0.8 * math.sin(math.pi * i / 10), d) for i in range(11)])
        for s in (-7.4, 7.4):
            for r, mm, d in ((1.7, O, 0.12), (1.25, m["pane"], 0.16)):
                k.poly(mm, *[F(s + r * math.cos(math.pi * i / 8), TOP - 0.6 + r * 0.7 * math.sin(math.pi * i / 8), d) for i in range(9)])
        ledge(k, W, F, -H - 0.2, -w, TOP + 0.6, 0.5, 0, 0.5)
        ledge(k, W, F, w, H + 0.2, TOP + 0.6, 0.5, 0, 0.5)
        # the steep roof with its little windows
        k.grid(R2, [[F(-H * u, y, d) for u in (1,)] + [F(H * u, y, d) for u in (1,)] for y, u, d in ((TOP + 0.9, 1, -0.1),)] + [[F(-6.0, TOP + 11.4, -3.8), F(6.0, TOP + 11.4, -3.8)]], angle=20)
        for y, ss in ((3.6, (-6.0, 6.0)), (5.6, (-5.0, -2.2, 2.2, 5.0)), (8.0, (-4.2, 0, 4.2))):
            d = -0.1 - 3.7 * (y - 0.9) / 10.5
            for s in ss:
                k.box(W, (1.3, 1.5, 0.9), (s, TOP + y, d - 0.2), F)
                k.poly(m["pane"], F(s - 0.45, TOP + y + 0.2, d + 0.27), F(s + 0.45, TOP + y + 0.2, d + 0.27), F(s + 0.45, TOP + y + 1.25, d + 0.27), F(s - 0.45, TOP + y + 1.25, d + 0.27))
        k.pipe(m["steel"], [F(-6.0, TOP + 12.5, -3.8), F(6.0, TOP + 12.5, -3.8)], 0.06, 4)
        for i in range(7):
            k.box(m["steel"], (0.07, 1.1, 0.07), (mix(-6, 6, i / 6), TOP + 11.4, -3.8), F)
    k.poly(m["zinc"], *[(x * 5.95, TOP + 11.4, z * 5.95) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.box(W, (4.6, 2.2, 5.6), (-1.5, TOP + 11.4, 0))
    for x, z in ((5.6, 5.6), (5.6, -5.6), (-5.6, 5.6)):                               # its three flags, green and white
        k.pipe(m["steel"], [(x, TOP + 11.4, z), (x, TOP + 19.4, z)], 0.06, 5)
        for i, mm in enumerate(("flag", "tilew", "flag")):
            k.grid(m[mm], [[(x - t * 2.4, TOP + 17.9 + i * 0.45 + 0.2 * math.sin(t * 5), z + 0.3 * math.sin(t * 6)) for t in (0, 0.33, 0.66, 1)], [(x - t * 2.4, TOP + 18.35 + i * 0.45 + 0.2 * math.sin(t * 5), z + 0.3 * math.sin(t * 6)) for t in (0, 0.33, 0.66, 1)]], angle=60)
    for z in (-H, H):                                                                # round turrets on the two harbour corners
        x = H
        k.turned(W, [(0.3, G - 0.6), (1.5, G + 1.2), (1.55, TOP + 0.6), (1.9, TOP + 1.0), (1.9, TOP + 1.5), (1.5, TOP + 1.6), (1.5, TOP + 5.0), (1.95, TOP + 5.4), (1.95, TOP + 5.8)], 12, (x, 0, z), angle=30)
        k.turned(R2, [(1.95, TOP + 5.8), (1.2, TOP + 9.0), (0.1, TOP + 13.4)], 12, (x, 0, z), angle=30)
        k.turned(m["zinc"], [(0.1, TOP + 13.2), (0.24, TOP + 13.7), (0.05, TOP + 14.2), (0.03, TOP + 15.6)], 6, (x, 0, z), angle=40)
        for i in range(10):
            a = TAU * i / 10
            if math.cos(a) * 1 < -0.4 and math.sin(a) * (1 if z > 0 else -1) < -0.4:
                continue
            F = facing(x + math.cos(a) * 1.53, z + math.sin(a) * 1.53, math.cos(a), math.sin(a))
            for f in range(9):
                b.rect("pane", F, -0.33, 0.33, G + f * fl + 0.8, G + f * fl + 2.6, 0.04)
            b.rect("pane", F, -0.32, 0.32, TOP + 2.2, TOP + 4.6, 0.02)
            k.box(O, (0.7, 0.14, 0.1), (0, TOP + 4.75, 0.03), F)
        for f in range(10):
            k.turned(W, [(1.55, G + f * fl - 0.1), (1.72, G + f * fl), (1.55, G + f * fl + 0.16)], 12, (x, 0, z), angle=30)
    return b.node("witte-huis", 10.0)


# ------------------------------------------------------------------------ Saint Lawrence's
def laurens():
    # heading 254.3: x to the tower in the west. The one great medieval thing the bombing of 1940 left standing.
    b = Rotterdam()
    k, m = b.k, b.m
    S, D, B, Q = m["stone"], m["stoned"], m["brickb"], m["slate"]
    # aisles and chapels, a gable over each bay
    for e in (-1, 1):
        z = 21.0 * e - 1.2
        for x0, x1, n in ((-36, -22, 2), (-0.5, 28.5, 4)):
            F = facing((x0 + x1) / 2, z, 0, e)
            w = (x1 - x0) / 2
            wall(k, S, F, -w, w, 0, 11.4, 0, 3)
            k.box(D, (2 * w, 1.4, 0.4), (0, 0, 0.15), F)
            for i in range(n):
                c = mix(-w, w, (i + 0.5) / n)
                great(k, S, m["pane"], F, c, 3.4, 10.6, 1.9, 4, 0.06, (6.4,))
                k.poly(B, F(c - w / n + 0.4, 11.4, 0.0), F(c + w / n - 0.4, 11.4, 0.0), F(c, 15.6, 0.0))
                for q in (-1, 1):
                    k.pipe(S, [F(c + q * (w / n - 0.3), 11.4, 0.1), F(c, 15.8, 0.1)], 0.22, 4)
                    r = facing((x0 + x1) / 2, z, 0, e)
                    k.poly(Q, r(c + q * (w / n - 0.2), 11.3, 0.0), r(c, 15.6, 0.0), r(c, 15.6, -10.0), r(c + q * (w / n - 0.2), 11.3, -10.0))
            for i in range(n + 1):
                buttress(k, S, F, mix(-w + 0.4, w - 0.4, i / n), 1.1, ((0, 7.0, 1.9), (7.0, 11.6, 1.2)))
        U = facing(0.0, -1.2 + e * 7.4, 0, e)                                         # the clerestory
        wall(k, B, U, -30, 30, 14, 20.4, 0, 3)
        for i in range(10):
            c = mix(-30, 30, (i + 0.5) / 10)
            great(k, S, m["pane"], U, c, 15.4, 19.6, 1.25, 3, 0.05, ())
            k.box(S, (0.6, 6.0, 0.6), (mix(-30, 30, i / 10), 14, 0.15), U)
        ledge(k, S, U, -30, 30, 20.2, 0.5, 0, 0.6)
    b.tent(Q, -36, 30, -1.2 - 7.4, -1.2 + 7.4, 20.6, 30.0, "x", 0.6)
    for e in (-1, 1):                                                                # the transept's great fronts
        F = facing(-11.6, -1.2 + e * 25.6, 0, e)
        wall(k, S, F, -9.2, 9.2, 0, 20.6, 0, 3)
        great(k, S, m["pane"], F, 0, 6.0, 20.0, 4.6, 6, 0.08, (10.0, 14.0))
        k.poly(B, F(-9.2, 20.6, 0), F(9.2, 20.6, 0), F(0, 30.6, 0))
        for q in (-1, 1):
            k.pipe(S, [F(q * 9.4, 20.6, 0.15), F(0, 30.9, 0.15)], 0.34, 4)
            buttress(k, S, F, q * 8.4, 1.6, ((0, 11, 2.2), (11, 20.0, 1.4)))
            p = F(q * 8.9, 0, 0.1)
            crocket(k, S, p[0], 20.0, p[2], 0.6, 7.0, 4)
        for r in range(3):
            for i in range(5 - r * 2):
                c = (i - (4 - r * 2) / 2) * 2.6
                k.poly(m["dark"], *ogive(F, c, 21.6 + r * 2.7, 23.4 + r * 2.7, 0.55, 0.05))
        k.poly(m["dark"], *ogive(F, 0, 0.3, 4.6, 1.5, 0.1))
        for x, ax in ((-20.8, -1), (-2.4, 1)):
            wall(k, S, facing(x, -1.2 + e * 16.6, ax, 0), -9.0, 9.0, 0, 20.6, 0, 3)
    b.tent(Q, -20.8, -2.4, -1.2 - 25.6, -1.2 + 25.6, 20.6, 30.4, "z", 0.4)
    k.turned(Q, [(2.6, 28.0), (2.5, 33.0), (2.9, 33.4), (2.0, 35.0), (2.2, 36.4), (1.2, 38.4), (0.2, 44.0), (0.05, 47.0)], 8, (-11.6, 0, -1.2), turn=TAU / 16, angle=25)
    # the choir, its ring of chapels
    n = 7
    for R0, y0, y1, mm, top in ((15.6, 0, 11.0, S, 15.6), (8.2, 13.0, 20.4, B, 29.6)):
        ring = [(-35.0 - math.sin(math.pi * i / n) * R0, -1.2 + math.cos(math.pi * i / n) * R0 * (1.18 if R0 > 10 else 0.92)) for i in range(n + 1)]
        for (xa, za), (xb, zb) in zip(ring, ring[1:]):
            l = math.hypot(xb - xa, zb - za)
            nx, nz = (zb - za) / l, -(xb - xa) / l
            if nx * ((xa + xb) / 2 + 30) + nz * ((za + zb) / 2 + 1.2) < 0:
                nx, nz = -nx, -nz
            F = facing((xa + xb) / 2, (za + zb) / 2, nx, nz)
            wall(k, mm, F, -l / 2, l / 2, y0, y1, 0, 3)
            great(k, S, m["pane"], F, 0, y0 + (3.2 if R0 > 10 else 1.6), y1 - 0.7, min(1.9, l * 0.3), 4 if R0 > 10 else 3, 0.06, ())
            if R0 > 10:
                buttress(k, S, F, l / 2, 1.0, ((0, 6.6, 1.7), (6.6, 11.0, 1.0)))
            ledge(k, S, F, -l / 2, l / 2, y1 - 0.2, 0.4, 0, 0.5)
            k.poly(Q, (xa + nx * 0.4, y1, za + nz * 0.4), (xb + nx * 0.4, y1, zb + nz * 0.4), (-35.0, top, -1.2 + (zb + 1.2) * 0.3 * (R0 > 10)), (-35.0, top, -1.2 + (za + 1.2) * 0.3 * (R0 > 10)))
    for e in (-1, 1):
        k.grid(Q, [[(x, 11.6, -1.2 + e * 19.6) for x in (-35, -21)], [(x, 15.4, -1.2 + e * 7.4) for x in (-35, -21)]], angle=20)
        k.grid(Q, [[(x, 12.6, -1.2 + e * 13) for x in (-2, 30)], [(x, 15.6, -1.2 + e * 7.4) for x in (-2, 30)]], angle=20)
    # ---- the tower: square, heavy, three storeys of blind niches in worn stone and brick, a paler top storey, a flat roof
    h, X, Z = 8.6, 36.0, -1.2
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + ax * h, Z + az * h, ax, az)
        wall(k, D, F, -h, h, 0, 22.0, 0, 3)
        wall(k, B, F, -h, h, 22.0, 50.0, 0, 3)
        wall(k, S, F, -h + 0.7, h - 0.7, 50.0, 62.0, -0.6, 3)
        for s in (-h + 1.0, h - 1.0):
            buttress(k, S, F, s, 2.3, ((0, 14, 2.6), (14, 32, 1.9), (32, 49.4, 1.2)))
        for y in (13.6, 22.0, 35.6, 49.6):
            ledge(k, S, F, -h - 0.2, h + 0.2, y, 0.7, 0, 0.7)
        if ax >= 0:
            k.poly(m["dark"], *ogive(F, 0, 0.0, 7.6, 2.4, 0.06))
            for o in (0.25, 0.6):
                k.pipe(S, ogive(F, 0, 0.0, 7.8 + o, 2.5 + o, 0.3), 0.24, 5, caps=False)
            great(k, S, m["pane"], F, 0, 14.8, 21.4, 2.4, 4, 0.1, ())
        for y0, y1, xs, w in ((23.4, 34.6, (-3.6, 0, 3.6), 1.25), (37.0, 48.6, (-3.3, 3.3), 2.0)):
            for s in xs:
                k.poly(m["dark"] if w > 1.5 or s == 0 else D, *ogive(F, s, y0, y1, w, 0.05))
                k.pipe(S, ogive(F, s, y0, y1 + 0.2, w + 0.2, 0.2), 0.24, 5, caps=False)
                k.box(S, (0.22, (y1 - y0) * 0.86, 0.2), (s, y0, 0.12), F)
                if w > 1.5:
                    for j in range(9):
                        k.box(m["timber"], (2 * w - 0.2, 0.16, 0.24), (s, y0 + 0.8 + j * 1.0, 0.12), F)
        for s in (-h + 1.2, 0, h - 1.2):
            k.box(S, (1.1, 11.4, 0.5), (s, 50.3, -0.4), F)
        for s in (-3.6, 3.6):
            b.rect("dark", F, s - 1.3, s + 1.3, 51.6, 55.6, -0.54)
        k.poly(m["dark"], *disc(F, 2.1, -0.3, 0, 58.4, 24))
        k.grid(m["gold"], [disc(F, q, -0.24, 0, 58.4, 24) for q in (1.75, 2.1)], True, 20)
        for a, l in ((0.6, 1.5), (2.4, 1.1)):
            k.pipe(m["gold"], [F(0, 58.4, -0.2), F(math.sin(a) * l, 58.4 + math.cos(a) * l, -0.2)], 0.09, 4)
        ledge(k, S, F, -h - 0.1, h + 0.1, 61.6, 0.8, -0.6, 0.5)
        b.balusters(F, -h + 0.6, h - 0.6, 62.4, 1.3, -0.2, 0.5, "stone")
    k.poly(m["zinc"], *[(X + a * h, 62.4, Z + c * h) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.box(S, (3, 2.6, 3), (X - 4, 62.4, Z - 4))
    k.pipe(m["steel"], [(X, 62.4, Z), (X, 72.0, Z)], 0.1, 5)
    return b.node("laurenskerk", 14.0)


# ------------------------------------------------------------------------ the Euromast
def euromast():
    # A concrete chimney with a ship's bridge near its foot, a crow's nest at 100 metres, a white mast with a ring that climbs it. x to the river.
    b = Rotterdam()
    k, m = b.k, b.m
    C, W = m["euro"], m["white"]
    k.turned(C, [(4.6, 0), (4.5, 30), (4.4, 92.0)], 24, (0, 0, 0), angle=50)
    for y in range(6, 92, 6):
        k.turned(m["conc"], [(4.62 - y * 0.002, y), (4.66 - y * 0.002, y + 0.06), (4.62 - y * 0.002, y + 0.12)], 24, (0, 0, 0))
    k.turned(m["conc"], [(13.5, -0.2), (13.4, 3.6), (13.9, 3.7), (13.9, 4.2), (4.0, 4.6)], 24, (0, 0, 0), angle=30)
    for i in range(24):
        a = TAU * (i + 0.5) / 24
        F = facing(math.cos(a) * 13.3, math.sin(a) * 13.3, math.cos(a), math.sin(a))
        b.rect("pane", F, -1.4, 1.4, 0.5, 3.1, 0.08)
    # the bridge of a ship, thirty metres up, looking over the water
    k.grid(W, [[(x, 32.6 + t * 2.8, s) for x, s in ((-2.4, -9.6), (3.6 + 0.4 * t, -9.9), (8.0, -5.6), (9.0, 0), (8.0, 5.6), (3.6 + 0.4 * t, 9.9), (-2.4, 9.6))] for t in (0, 1)], angle=20)
    k.poly(W, *[(x, 35.4, s) for x, s in ((-2.4, -9.6), (4.0, -9.9), (8.0, -5.6), (9.0, 0), (8.0, 5.6), (4.0, 9.9), (-2.4, 9.6))])
    k.grid(W, [[(x, 32.6, s) for x, s in ((-2.4, -9.6), (3.6, -9.9), (8.0, -5.6), (9.0, 0), (8.0, 5.6), (3.6, 9.9), (-2.4, 9.6))], [(x, 28.4, s) for x, s in ((0, -4.2), (2.6, -4.2), (4.6, -2.6), (5.2, 0), (4.6, 2.6), (2.6, 4.2), (0, 4.2))]], angle=20)
    b.loft("white", [[(x, y, s) for x, s in ((-2.0, -6.2), (4.6, -6.2), (7.2, -3.4), (7.8, 0), (7.2, 3.4), (4.6, 6.2), (-2.0, 6.2))] for y in (35.4, 38.4)])
    for i in range(9):
        a = mix(-1.0, 1.0, i / 8)
        F = facing(7.85 - abs(a) * 2.2, a * 5.6, math.cos(a * 0.75), math.sin(a * 0.75))
        k.box(m["pane"], (0.95, 0.9, 0.12), (0, 36.6, 0.12), F)
    for z in (-6.6, 6.6):
        k.pipe(m["steel"], [(0, 35.4, z), (0, 41.0, z)], 0.05, 4)
        k.poly(m["red"], (0, 39.6, z), (-1.8, 39.7, z), (-1.8, 40.9, z), (0, 41.0, z))
    # the crow's nest
    n = 28
    k.turned(m["greyd"], [(4.4, 90.0), (8.2, 92.4), (10.6, 93.0)], n, (0, 0, 0), angle=30)
    k.turned(W, [(10.4, 92.8), (11.8, 94.0), (12.6, 96.6), (12.7, 97.0)], n, (0, 0, 0), angle=30)
    k.turned(m["pane"], [(12.5, 97.0), (13.3, 99.8)], n, (0, 0, 0), angle=30)
    k.turned(W, [(13.3, 99.8), (13.6, 100.0), (13.6, 100.6), (13.3, 100.7)], n, (0, 0, 0), angle=30)
    k.turned(m["pane"], [(13.2, 100.7), (12.7, 103.4)], n, (0, 0, 0), angle=30)
    k.turned(W, [(12.7, 103.4), (13.0, 103.6), (13.0, 104.2), (7.4, 104.8)], n, (0, 0, 0), angle=30)
    for i in range(n):
        a = TAU * i / n
        c, s = math.cos(a), math.sin(a)
        k.pipe(W, [(c * 12.6, 97.0, s * 12.6), (c * 13.4, 99.8, s * 13.4)], 0.1, 4)
        k.pipe(W, [(c * 13.3, 100.7, s * 13.3), (c * 12.8, 103.4, s * 12.8)], 0.1, 4)
        k.box(m["steel"], (0.05, 1.3, 0.05), (c * 12.7, 104.2, s * 12.7))
    for y in (104.9, 105.5):
        k.pipe(m["steel"], [(math.cos(TAU * i / n) * 12.7, y, math.sin(TAU * i / n) * 12.7) for i in range(n + 1)], 0.05, 4, caps=False)
    k.turned(W, [(6.4, 104.6), (6.2, 107.4), (4.6, 107.8), (4.4, 110.0)], 20, (0, 0, 0), angle=30)
    k.turned(m["greyd"], [(4.4, 109.6), (7.6, 110.4), (8.0, 111.0), (7.8, 111.8), (3.4, 113.6)], 24, (0, 0, 0), angle=30)
    for i in range(24):
        a = TAU * i / 24
        k.box(m["steel"], (0.05, 1.2, 0.05), (math.cos(a) * 7.7, 111.6, math.sin(a) * 7.7))
    # the space tower: a white tube ribbed all the way, its glass ring, its cap
    k.turned(W, [(1.5, 112), (1.45, 181.6)], 14, (0, 0, 0), angle=40)
    for y in range(116, 181, 2):
        k.turned(m["zinc"], [(1.5, y), (1.62, y + 0.12), (1.5, y + 0.24)], 14, (0, 0, 0))
    for e in (-1, 1):
        k.box(m["greyd"], (0.3, 68, 0.5), (0, 113, e * 1.6))
    k.turned(m["greyd"], [(1.6, 126.0), (3.2, 126.4), (3.7, 127.4)], 18, (0, 0, 0), angle=30)
    k.turned(m["pane"], [(3.7, 127.4), (3.8, 130.2)], 18, (0, 0, 0), angle=30)
    k.turned(m["greyd"], [(3.8, 130.2), (3.6, 131.4), (1.6, 131.8)], 18, (0, 0, 0), angle=30)
    k.turned(W, [(1.5, 180.6), (2.1, 181.0), (2.2, 184.0), (1.9, 184.6), (0.4, 184.8)], 14, (0, 0, 0), angle=30)
    k.pipe(m["steel"], [(0, 184.6, 0), (0, 190.0, 0)], 0.1, 5)
    return b.node("euromast", 14.0)


# ------------------------------------------------------------------------ the shipping line's head office, a hotel now
def new_york():
    # Dark brick and stone of 1901 to 1917, a green copper dome with four clocks at either end of its front. x to the Rijnhaven.
    b = Rotterdam()
    k, m = b.k, b.m
    B, S, P = m["hal"], m["halstone"], m["pane"]
    TOP = 19.6

    def face(F, s0, s1, bays, fancy=True):
        wall(k, B, F, s0, s1, 0, TOP, 0, 3)
        k.box(S, (s1 - s0 + 0.2, 1.5, 0.35), ((s0 + s1) / 2, 0, 0.1), F)
        for y in (6.0, 11.4, 16.6):
            ledge(k, S, F, s0, s1, y, 0.4, 0, 0.3)
        w = (s1 - s0) / bays
        for i in range(bays):
            c = s0 + w * (i + 0.5)
            half = min(1.75, w * 0.36)
            for y0, y1 in ((1.9, 5.4), (7.0, 10.8), (12.4, 15.9)):
                b.rect("pane", F, c - half, c + half, y0, y1, 0.05)
                for u in (-half, -half / 3, half / 3, half):
                    k.box(S if abs(u) == half else m["sash"], (0.3 if abs(u) == half else 0.14, y1 - y0, 0.24), (c + u, y0, 0.08), F)
                k.box(m["sash"], (2 * half, 0.12, 0.2), (c, mix(y0, y1, 0.7), 0.08), F)
                k.box(S, (2 * half + 0.6, 0.4, 0.4), (c, y1, 0.1), F)
                k.box(S, (2 * half + 0.6, 0.25, 0.45), (c, y0 - 0.25, 0.1), F)
            for e in (-1, 1):
                k.box(B, (0.7, TOP - 1.5, 0.45), (c + e * w / 2 * 0.97, 1.5, 0.1), F)
                if fancy:
                    k.box(S, (0.8, 0.9, 0.6), (c + e * w / 2 * 0.97, 15.8, 0.15), F)
        k.box(S, (s1 - s0 + 0.3, 0.5, 0.7), ((s0 + s1) / 2, TOP, 0.0), F)

    # the block: the front between the towers, its flanks, the back
    F = facing(34.0, 0, 1, 0)
    face(F, -12.6, 5.0 + 3.0, 5)
    for s in (-9.2, -5.1, -1.0, 3.1):                                                 # low gables along the top, a dark blind panel
        k.poly(B, F(s - 2.05, TOP, 0.05), F(s + 2.05, TOP, 0.05), F(s, TOP + 2.0, 0.05))
        for e in (-1, 1):
            k.pipe(S, [F(s + e * 2.1, TOP, 0.12), F(s, TOP + 2.15, 0.12)], 0.17, 4)
    k.box(m["dark"], (13.0, 1.7, 0.2), (-3.0, 17.3, 0.15), F)
    k.grid(m["halstone"], [[F(s, y, 0.3) for s, y in ((-9.6, 17.2), (3.6, 17.2), (3.6, 19.1), (-9.6, 19.1))], [F(s, y, 0.3) for s, y in ((-9.4, 17.4), (3.4, 17.4), (3.4, 18.9), (-9.4, 18.9))]], True, 20)
    face(facing(6.0, 12.6, 0, 1), -23.0, 23.0, 9)
    face(facing(6.0, -20.6, 0, -1), -23.0, 23.0, 9)
    face(facing(-20.6, -4.0, -1, 0), -16.4, 16.4, 6)
    k.poly(m["zinc"], (34, TOP + 0.2, 12.6), (34, TOP + 0.2, -20.6), (-20.6, TOP + 0.2, -20.6), (-20.6, TOP + 0.2, 12.6))
    k.box(m["slate"], (30, 2.6, 18), (4, TOP + 0.2, -4), taper=0.8)
    # a stepped gable over the river side of the oldest part
    for e, z in ((1, 12.6), (-1, -20.6)):
        G = facing(-10.0, z, 0, e)
        for i in range(5):
            k.box(B, (11.0 - i * 2.2, 1.7, 0.8), (0, TOP + i * 1.6, -0.3), G)
            k.box(S, (11.4 - i * 2.2, 0.3, 1.0), (0, TOP + 1.6 + i * 1.6, -0.3), G)
        for s in (-2.2, 0, 2.2):
            b.rect("pane", G, s - 0.6, s + 0.6, TOP + 0.6, TOP + 3.4, 0.15)
    # the two towers
    for z, flag in ((10.0, False), (-16.6, True)):
        x, h = 31.4, 3.5
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(x + ax * h, z + az * h, ax, az)
            wall(k, B, F, -h, h, 0, 24.4, 0, 3)
            for y0, y1 in ((2.0, 5.2), (7.2, 10.6), (12.6, 15.6), (20.2, 23.2)):
                for s in (-1.15, 1.15):
                    b.rect("pane", F, s - 0.62, s + 0.62, y0, y1, 0.05)
                    k.box(S, (1.7, 0.34, 0.3), (s, y1, 0.08), F)
            for s in (-h + 0.35, h - 0.35):
                k.box(S if s < 0 else S, (0.7, 24.0, 0.4), (s, 0, 0.05), F)
            for y in (6.0, 11.4, 16.6, 24.0):
                k.box(S, (2 * h + 0.7, 0.5, 0.8), (0, y, 0.1), F)
            b.balusters(F, -h, h, 24.4, 1.0, 0.1, 0.35, "halstone")
        for i in range(8):                                                           # an open stone lantern
            a = TAU * (i + 0.5) / 8
            k.box(S, (0.8, 4.0, 0.8), (x + math.cos(a) * 2.55, 24.4, z + math.sin(a) * 2.55))
        k.turned(m["dark"], [(2.0, 24.4), (2.0, 28.2)], 8, (x, 0, z), turn=TAU / 16)
        k.turned(S, [(3.2, 28.2), (3.4, 28.6), (3.2, 29.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(m["copper"], [(3.1, 29.0), (3.35, 30.6), (3.3, 32.4), (2.9, 34.6), (2.1, 36.6), (1.0, 38.0), (0.8, 38.4), (0.9, 39.4), (0.3, 40.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.pipe(m["copper"], [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((3.2, 29.0), (3.45, 30.6), (3.4, 32.4), (3.0, 34.6), (2.2, 36.6), (1.1, 38.0))], 0.14, 4)
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(x + ax * 3.2, z + az * 3.2, ax, az)
            k.poly(m["dark"], *disc(F, 1.7, 0.12, 0, 31.4, 24))
            k.grid(m["gold"], [disc(F, q, 0.16, 0, 31.4, 24) for q in (1.5, 1.72)], True, 20)
            for i in range(12):
                a = TAU * i / 12
                k.pipe(m["gold"], [F(math.sin(a) * 1.15, 31.4 + math.cos(a) * 1.15, 0.17), F(math.sin(a) * 1.4, 31.4 + math.cos(a) * 1.4, 0.17)], 0.05, 4)
            for a, l in ((1.0, 1.2), (3.9, 0.85)):
                k.pipe(m["gold"], [F(0, 31.4, 0.18), F(math.sin(a) * l, 31.4 + math.cos(a) * l, 0.18)], 0.07, 4)
        if flag:
            k.pipe(m["white"], [(x, 40, z), (x, 49, z)], 0.09, 5)
            k.grid(m["red"], [[(x - t * 3.2, yy + 0.3 * math.sin(t * 5), z + 0.4 * math.sin(t * 6)) for t in (0, 0.33, 0.66, 1)] for yy in (46.8, 48.8)], angle=60)
        else:
            k.turned(m["gold"], [(0.3, 40.0), (0.6, 40.8), (0.25, 41.6), (0.7, 42.6), (0.15, 43.6), (0.05, 45.4)], 8, (x, 0, z), angle=40)
    return b.node("hotel-new-york", 10.0)


# ------------------------------------------------------------------------ the lift bridge
def hef():
    # The railway bridge of 1927 over the Koningshaven, its middle span hauled up between two towers for good. x along the line.
    b = Rotterdam()
    k, m = b.k, b.m
    H = 66.0

    def truss(x0, x1, y0, tall, n, w, bow=0.0, m1="hef"):
        """Two lattice sides and a floor."""
        X = [mix(x0, x1, i / n) for i in range(n + 1)]
        Y = [y0 + tall + bow * math.sin(math.pi * i / n) for i in range(n + 1)]
        for e in (-1, 1):
            z = e * w
            for i in range(n):
                b.beam(m1, (X[i], Y[i], z), (X[i + 1], Y[i + 1], z), 0.62)
                b.beam(m1, (X[i], y0, z), (X[i + 1], y0, z), 0.72)
                b.beam("hefl", (X[i], y0 if i % 2 else Y[i], z), (X[i + 1], Y[i + 1] if i % 2 else y0, z), 0.44)
            for i in range(n + 1):
                b.beam("hefl", (X[i], y0, z), (X[i], Y[i], z), 0.4)
        for i in range(n + 1):
            b.beam(m1, (X[i], y0, -w), (X[i], y0, w), 0.5)
            b.beam("hefl", (X[i], Y[i], -w), (X[i], Y[i], w), 0.32)
            if i < n:
                b.beam("hefl", (X[i], Y[i], -w), (X[i + 1], Y[i + 1], w), 0.24)
        k.box(m["timber"], (abs(x1 - x0), 0.35, 2 * w - 0.6), ((x0 + x1) / 2, y0 + 0.2, 0))

    truss(-28.5, 28.5, 46.0, 5.0, 10, 4.4, 4.4)
    for e in (-1, 1):
        truss(e * 40, e * 92, 8.0, 5.4, 8, 4.4, 3.4)
        # a tower: upright on the water's side, raked on the land's
        lev = [8.0, 18.0, 28.0, 38.0, 48.0, 57.0, H]
        out = lambda y, e=e: e * (31.0 + 12.0 * max(0.0, 1 - (y - 8) / 56) + 2.6)  # noqa: E731
        for z in (-4.8, 4.8):
            b.beam("hef", (e * 30.0, 6, z), (e * 30.0, H, z), 0.95)
            for a, c in zip(lev, lev[1:]):
                b.beam("hef", (out(a), a, z), (out(c), c, z), 0.8)
                b.beam("hefl", (e * 30, a, z), (out(c), c, z), 0.4)
                b.beam("hefl", (e * 30, c, z), (out(a), a, z), 0.4)
                b.beam("hef", (e * 30, c, z), (out(c), c, z), 0.5)
        for a, c in zip(lev, lev[1:]):
            for q in (0, 1):
                x0, x1 = (e * 30.0, e * 30.0) if q == 0 else (out(a), out(c))
                b.beam("hef", (x1, c, -4.8), (x1, c, 4.8), 0.5)
                if a > 14:
                    b.beam("hefl", (x0, a, -4.8), (x1, c, 4.8), 0.34)
                    b.beam("hefl", (x0, a, 4.8), (x1, c, -4.8), 0.34)
        # the wheels on its head, the counterweight, a cabin
        for z in (-3.4, 3.4):
            F = facing(e * 31.6, z, 0, 1)
            k.grid(m["hef"], [disc(F, 2.4, d, 0, H + 2.6, 20) for d in (-0.4, 0.4)], True, 30)
            for d in (-0.4, 0.4):
                k.poly(m["hefl"], *disc(F, 2.4, d, 0, H + 2.6, 20))
            k.pipe(m["cable"], [(e * 29.3, 52, z), (e * 29.3, H + 2.4, z)], 0.12, 4)
        k.box(m["hef"], (7.4, 0.5, 11.4), (e * 31.8, H, 0))
        for s in (-1, 1):
            for x in (28.4, 35.2):
                b.beam("hef", (e * x, H, s * 5.4), (e * 31.8, H + 6.4, s * 3.4), 0.4)
        b.beam("hef", (e * 31.8, H + 6.4, -3.4), (e * 31.8, H + 6.4, 3.4), 0.5)
        k.box(m["pier"], (4.4, 7.4, 7.6), (e * 35.6, 13.4, 0))
        k.box(m["white"], (6.0, 2.7, 9.8), (e * 33.4, 21.0, 0)) if e > 0 else None
        if e > 0:
            for z in (-5.0, 5.0):
                F = facing(e * 33.4, z, 0, 1 if z > 0 else -1)
                for s in (-1.9, 0, 1.9):
                    b.rect("pane", F, s - 0.7, s + 0.7, 22.0, 23.2, 0.02)
        for x, w, l in ((32.0, 7.6, 5.2), (43.5, 6.8, 3.6)):                          # stone piers
            r = [(e * (x - l), -w), (e * x, -w - 2.4), (e * (x + l), -w), (e * (x + l), w), (e * x, w + 2.4), (e * (x - l), w)]
            b.loft("brickb", [[(px, y, pz) for px, pz in r] for y in (-3.4, 6.0)])
            b.loft("stone", [[(px, y, pz * 1.03) for px, pz in r] for y in (6.0, 7.0)])
        b.loft("brickb", [[(e * x, y, z) for x, z in ((90, -6.4), (97, -6.4), (97, 6.4), (90, 6.4))] for y in (-1.0, 8.2)])
    return b.node("de-hef", 16.0)


# ------------------------------------------------------------------------ the three glass towers
def three_towers():
    # A city stood on end: three slabs on one plinth, each stepping sideways half way up. x along the quay.
    b = Rotterdam()
    k, m = b.k, b.m

    def slab(x0, x1, z0, z1, y0, y1, step=1.8):
        b.loft("glass", [[(x, y, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))] for y in (y0, y1)])
        floors = max(1, round((y1 - y0) / 3.6))
        for (cx, cz, nx, nz, w) in (((x0 + x1) / 2, z1, 0, 1, x1 - x0), ((x0 + x1) / 2, z0, 0, -1, x1 - x0), (x1, (z0 + z1) / 2, 1, 0, z1 - z0), (x0, (z0 + z1) / 2, -1, 0, z1 - z0)):
            F = facing(cx, cz, nx, nz)
            n = max(2, round(w / step))
            for i in range(n + 1):
                s = mix(-w / 2, w / 2, i / n)
                k.poly(m["fin"], F(s, y0, 0), F(s, y0, 0.5), F(s, y1, 0.5), F(s, y1, 0))
                k.poly(m["fin"], F(s - 0.06, y0, 0.5), F(s + 0.06, y0, 0.5), F(s + 0.06, y1, 0.5), F(s - 0.06, y1, 0.5))
            for i in range(floors + 1):
                y = mix(y0, y1, i / floors)
                k.poly(m["fin"], F(-w / 2, y - 0.28, 0.06), F(w / 2, y - 0.28, 0.06), F(w / 2, y + 0.28, 0.06), F(-w / 2, y + 0.28, 0.06))
        k.poly(m["zinc"], *[(x, y1 + 0.05, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])

    b.loft("dark", [[(x, y, z) for x, z in ((-52, -23.4), (52, -23.4), (52, 23.4), (-52, 23.4))] for y in (0, 6.4)])
    for x in range(-52, 53, 8):
        for z in (-24.0, 24.0):
            k.box(m["conc"], (1.0, 6.4, 1.0), (x, 0, z))
    slab(-53, 53, -25, 25, 6.4, 27.0)
    for (a, c), lo, hi in ((((-53, -21.5), (-18, 18)), (0, 0), (-0.0, 5.0)), (((-15.5, 15.5), (-18, 18)), (0, 0), (0.0, -6.0)), (((21.5, 53), (-18, 18)), (0, 0), (0.0, 6.0))):
        slab(a, c, lo[0] - 18 + 0, 18, 27.0, 88.0) if False else None
    for x0, x1, shift, z in ((-53, -22, -1.6, 5.5), (-15.5, 15.5, 5.0, -5.5), (22, 53, -5.0, 5.5)):
        slab(x0, x1, -17.5, 17.5, 27.0, 88.0)
        slab(x0 + shift, x1 + shift, -17.5 + z, 17.5 + z, 88.0, 149.0)
        k.box(m["greyd"], (14, 2.4, 14), ((x0 + x1) / 2 + shift, 149.0, z))
    return b.node("de-rotterdam", 20.0)


BUILD = {"erasmus-bridge": erasmus, "cube-houses": cubes, "blaaktoren": pencil, "markthal": market, "witte-huis": white_house, "laurenskerk": laurens, "euromast": euromast, "hotel-new-york": new_york, "de-hef": hef, "de-rotterdam": three_towers}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

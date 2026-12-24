"""More of St Petersburg for City Drive, as europe.py: the Admiralty, Kazan Cathedral, and the Peter and Paul Cathedral in its fortress.
  python europe_neva.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import clockface, pane, pediment  # noqa: E402
from europe_north import fence  # noqa: E402
from europe_west import block, bowed, off, top  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, statue  # noqa: E402
from rome import flat, giant, person, window  # noqa: E402

FACES = (("E", 1, 0), ("W", -1, 0), ("S", 0, 1), ("N", 0, -1))


def onto(x0, x1, z0, z1):
    """A block's four walls: ( name, its frame from the wall's middle, half its width )."""
    x, z = (x0 + x1) / 2, (z0 + z1) / 2
    return [(n, facing(x + ax * (x1 - x0) / 2, z + az * (z1 - z0) / 2, ax, az), ((z1 - z0) if ax else (x1 - x0)) / 2) for n, ax, az in FACES]


def spread(a, b, step):
    n = max(1, round((b - a) / step))
    return [mix(a, b, (i + 0.5) / n) for i in range(n)]


# ------------------------------------------------------------------------ the Admiralty
def admiralty():
    # The long front ( +z ) looks over its garden, the gate tower in its middle; +x is Palace Square's end; two arms reach back ( -z ) to the Neva.
    k = Kit()
    wall, trim, dark = mat("ad_wall", 0xDDAE4E, 0.9), mat("ad_trim", 0xEDE7D8, 0.85), mat("ad_dark", 0x2B3238, 0.35, 0.2)
    roof, base = mat("ad_roof", 0x7C5248, 0.8, 0.1), mat("ad_base", 0x9C958A, 0.95)
    gold, stone = mat("ad_gold", 0xEBBE4A, 0.2, 0.75), mat("ad_stone", 0xD8D0BE, 0.9)
    H = 16.0

    def range_(x0, x1, z0, z1, fronts, plain="", high=H, along=None):
        """One long range: windows in three rows, a white band and cornice, a low roof. `fronts` the sides that show, `plain` those that look on a court."""
        block(k, wall, x0, x1, z0, z1, high, 1.6)
        block(k, base, x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, 1.6)
        slated(k, roof, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, high + 0.7, high + 3.4, 5.0, along or ("x" if x1 - x0 > z1 - z0 else "z"))
        for name, F, half in onto(x0, x1, z0, z1):
            if name in fronts:
                k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, high - 0.8), (0.6, high), (0.6, high + 0.5), (0, high + 0.9)])
                k.cornice(trim, F, -half - 0.2, half + 0.2, [(0, 6.2), (0.22, 6.4), (0.22, 6.9), (0, 7.0)], False)
                for s in spread(-half + 0.8, half - 0.8, 5.4):
                    if not shut(F(s, 5, 0)):
                        for y, w, h in ((2.6, 0.85, 2.7), (8.0, 0.85, 3.3), (12.7, 0.8, 1.6)):
                            pane(k, trim, dark, F, s, y, w, h, 0.22, 0, h > 3, False)
            elif name in plain:
                for s in spread(-half + 0.8, half - 0.8, 6.4):
                    for y, h in ((2.6, 2.7), (8.0, 3.3), (12.7, 1.6)):
                        k.poly(dark, F(s - 0.85, y, 0.05), F(s + 0.85, y, 0.05), F(s + 0.85, y + h, 0.05), F(s - 0.85, y + h, 0.05))

    proud = []   # ( x0, x1, z0, z1 ): where a portico or the tower stands before the wall

    def shut(p):
        return any(a <= p[0] <= b and c <= p[2] <= d for a, b, c, d in proud)

    def columns(F, w, deep, n, gabled):
        """A portico: a tall foot with small windows, white columns to the roof, a gable or a plain attic."""
        k.box(base, (2 * w, 1.7, deep), (0, 0, deep / 2 - 0.05), F)
        k.box(wall, (2 * w, 4.7, deep), (0, 1.6, deep / 2 - 0.05), F)
        k.box(trim, (2 * w + 0.4, 0.5, deep + 0.2), (0, 6.2, deep / 2 - 0.05), F)
        for i in range(n):
            s = -w + 1.0 + i * (2 * w - 2.0) / (n - 1)
            giant(k, trim, F, s, deep - 1.0, 6.7, 15.1, 0.62, 8)
            if i < n - 1:
                q = s + (w - 1.0) / (n - 1)
                pane(k, trim, dark, F, q, 2.6, 0.8, 2.6, 0.2, deep, False, False)
                pane(k, trim, dark, F, q, 8.0, 0.8, 3.3, 0.2, 0.02, True, False)
                pane(k, trim, dark, F, q, 12.6, 0.8, 1.6, 0.2, 0.02, False, False)
        k.box(trim, (2 * w + 0.2, 1.5, deep), (0, 15.1, deep / 2), F)
        k.cornice(trim, off(F, deep), -w - 0.6, w + 0.6, [(0, 16.4), (0.7, 16.7), (0.7, 17.1), (0, 17.3)])
        if gabled:
            pediment(k, trim, wall, off(F, deep), w, 17.2, 5.0, 0.4)
            for e in (-1, 1):
                k.poly(roof, F(e * (w + 0.5), 17.3, deep + 0.4), F(0, 22.5, deep + 0.4), F(0, 22.5, -7), F(e * (w + 0.5), 17.3, -7))
            for j in range(7):
                q = -w * 0.55 + j * w * 0.55 / 3
                person(k, trim, F(q, 17.5, deep + 0.1), 3.0 * (1 - abs(q) / w) + 0.5, 5)
        else:
            k.box(wall, (2 * w - 0.4, 3.0, deep + 3), (0, 17.0, (deep + 3) / 2 - 3.2), F)
            k.box(trim, (2 * w + 0.2, 0.4, deep + 3.6), (0, 20.0, (deep + 3) / 2 - 3.2), F)
            for e in (-0.8, -0.27, 0.27, 0.8):
                statue(k, stone, F(e * w, 20.4, deep - 0.8), 2.6, triangles=60)

    fronts = []
    for x, w, n, gabled in ((101.6, 9.2, 6, False), (-101.8, 9.2, 6, False), (148.3, 18.7, 12, True), (-148.7, 18.7, 12, True), (193.6, 8.6, 6, False), (-194.4, 8.6, 6, False)):
        fronts.append((facing(x, 79.8, 0, 1), w, 6.3 if gabled else 3.4, n, gabled))
        proud.append((x - w - 0.6, x + w + 0.6, 78, 82))
    for e, x in ((1, 201.2), (-1, -201.6)):
        for z, w, n, gabled in ((-1, 18.7, 12, True), (70.6, 8.4, 6, False), (-71.6, 8.4, 6, False)):
            fronts.append((facing(x, z, e, 0), w, 6.0 if gabled else 3.4, n, gabled))
            proud.append((min(x, x + e) - 1, max(x, x + e) + 1, z - w - 0.6, z + w + 0.6))
    proud.append((-15.6, 15.6, 78, 82))
    for f in fronts:
        columns(*f)
    range_(-201.6, 201.2, 61.6, 79.8, "S", "N")
    range_(183.2, 201.2, -61.4, 61.4, "E", "W", along="z")
    range_(-201.6, -185.8, -61.4, 61.4, "W", "E", along="z")
    range_(4.0, 167.6, 23.2, 46.6, "", "NS")
    range_(-170.8, -5.0, 23.6, 47.4, "", "NS")
    range_(148.0, 167.6, -61.6, 23.0, "", "EW", along="z")
    range_(-171.2, -151.8, -61.6, 23.0, "", "EW", along="z")
    # The two pavilions on the Neva: a square block each with a great arch through it and columns either side, a stepped drum and a flagstaff.
    for e, x0, x1 in ((1, 145.4, 204.4), (-1, -205.0, -148.7)):
        range_(x0, x1, -83.4, -61.6, "NEW", "S", 17.0)
        c = (163.8 + 186.9) / 2 if e > 0 else -(168.6 + 189.9) / 2
        F = facing(c, -83.4, 0, -1)
        k.box(wall, (17.6, 20.4, 6), (0, 0, 0.6), F)
        k.arch(trim, off(F, 4.6), -8.8, 8.8, 0, 17.0, 0, 4.6, 7.0, 0, 1.0, 14, (0.9, 0.3), dark)
        k.box(trim, (18.4, 1.2, 7), (0, 17.0, 0.6), F)
        k.box(trim, (18.8, 0.6, 7.4), (0, 20.2, 0.6), F)
        for s in (-13.2, 13.2):
            for i in range(5):
                giant(k, trim, F, s + (i - 2) * 1.75, 0.9, 3.0, 15.2, 0.6, 9)
            k.box(base, (9.4, 3.0, 2.0), (s, 0, 0.9), F)
            k.box(trim, (9.4, 1.4, 2.0), (s, 15.2, 0.9), F)
        z = -73.4
        k.box(wall, (17, 3.0, 15), (c, 17.6, z))
        k.box(trim, (17.8, 0.5, 15.8), (c, 20.6, z))
        k.turned(stone, [(7.2, 21), (7.2, 22), (6.4, 22), (6.4, 23), (5.6, 23), (5.6, 24)], 28, (c, 0, z), angle=25)
        k.turned(roof, [(5.4, 24), (4.6, 25.8), (2.6, 27.2), (1.0, 27.6), (1.0, 28.8), (0.3, 29)], 24, (c, 0, z), angle=35)
        k.pipe(trim, [(c, 28.6, z), (c, 41, z)], 0.16, 5)
        for a in (-1, 1):
            for b in (-1, 1):
                statue(k, stone, (c + a * 7.4, 21, z + b * 6.6), 3.0, triangles=70)
    # The gate: a yellow cube with a deep arch, nymphs carrying the globe on either side, the fleet's founding carved above it.
    x, z = 0.0, 71.6
    a, b = 14.9, 12.0
    block(k, wall, x - a, x + a, z - b, z + b, 24.0, 0)
    block(k, base, x - a - 0.2, x + a + 0.2, z - b - 0.2, z + b + 0.2, 2.4)
    for name, F, half in onto(x - a, x + a, z - b, z + b):
        k.cornice(trim, F, -half - 1.0, half + 1.0, [(0, 19.4), (1.0, 20.2), (1.0, 20.9), (0, 21.3)])
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 23.6), (0.6, 24.0), (0.6, 24.6), (0, 24.8)])
        if name in "SN":
            k.arch(trim, off(F, 1.1), -7.6, 7.6, 0, 14.6, 0, 3.6, 7.6, 0, 1.0, 16, (1.0, 0.35), dark)
            k.box(trim, (15.8, 0.5, 1.5), (0, 14.6, 0.6), F)
            k.grid(trim, [[off(F, 1.05)(math.cos(t) * r, 7.6 + math.sin(t) * r, d) for t in [math.pi * i / 20 for i in range(21)]] for r, d in ((5.4, 0.1), (5.6, 0.7), (6.6, 0.7), (6.8, 0.1))], angle=30)
            for i in range(9):
                t = math.pi * (i + 0.5) / 9
                k.ball(trim, 0.42, F(math.cos(t) * 6.1, 7.6 + math.sin(t) * 6.1, 1.8), (1.2, 1.2, 0.5), 6, 4)
            # The frieze across it, a crowd of little figures; winged glories over the arch.
            k.box(trim, (2 * half - 2.4, 0.3, 0.3), (0, 15.5, 0.15), F)
            k.box(trim, (2 * half - 2.4, 0.3, 0.3), (0, 18.9, 0.15), F)
            for i in range(19):
                person(k, trim, F(-half + 2.0 + i * (2 * half - 4.0) / 18, 15.8, 0.12), 2.5 + 0.4 * math.sin(i * 2.1), 5)
            for e in (-1, 1):
                statue(k, trim, F(e * 5.9, 11.6, 1.5), 2.6, wings=True, triangles=80)
                pane(k, trim, dark, F, e * 12.0, 4.4, 0.9, 3.4, 0.24)
                pane(k, trim, dark, F, e * 12.0, 10.6, 0.8, 2.4, 0.24)
                # The three nymphs with a globe over their heads, on a granite block.
                G = off(F, 2.6)
                k.box(base, (3.4, 2.6, 3.0), (e * 10.6, 0, 0), G)
                for j in (-1, 0, 1):
                    statue(k, stone, G(e * 10.6 + j * 0.85, 2.6, 0.3 - abs(j) * 0.6), 3.4, triangles=90)
                k.ball(stone, 1.35, G(e * 10.6, 7.2, 0), segs=12, rings=8)
        else:
            for s in (-7.6, -2.6, 2.6, 7.6):
                pane(k, trim, dark, F, s, 17.4, 0.7, 1.4, 0.2, 0, False, False)
        for s in (-half + 0.9, half - 0.9):
            statue(k, stone, F(s, 24.7, -0.9), 3.4, triangles=90)
    # Steps up to the lantern: twenty-eight white columns round a square, a figure standing over each.
    for q, y0, y1 in ((10.6, 24.0, 25.8), (9.6, 25.8, 27.2), (8.9, 27.2, 28.4)):
        block(k, wall if q > 10 else trim, x - q, x + q, z - q, z + q, y1, y0)
    block(k, wall, x - 5.6, x + 5.6, z - 5.6, z + 5.6, 40, 28.4)
    for ax, az in SIDES:
        F = facing(x + ax * 7.7, z + az * 7.7, ax, az)
        for i in range(8):
            s = -7.7 + 2.2 * i
            if i < 7:
                giant(k, trim, F, s, 0, 28.4, 37.8, 0.56, 10)
                statue(k, stone, F(s, 40.9, 0.1), 2.5, triangles=70)
        G = facing(x + ax * 5.6, z + az * 5.6, ax, az)
        bowed(k, dark, trim, off(G, 0.04), 0, 29.4, 35.4, 1.1, 0.24)
        for e in (-3.6, 3.6):
            bowed(k, dark, trim, off(G, 0.04), e, 29.4, 34.6, 0.8, 0.22)
        k.cornice(trim, F, -9.2, 9.2, [(0.6, 37.8), (0.7, 39.4), (1.4, 40.1), (1.4, 40.8), (0.2, 41.0)])
        # A clock in a round gable on each side of the gilded roof.
        C = facing(x + ax * 6.0, z + az * 6.0, ax, az)
        k.box(gold, (3.4, 2.6, 2.4), (0, 41.8, -1.2), C)
        clockface(k, trim, gold, dark, C, 44.6, 1.25, 0.1)
        k.grid(gold, [[C(math.cos(t) * 1.75, 44.4 + math.sin(t) * 1.75, d) for t in [math.pi * i / 10 for i in range(11)]] for d in (0.05, -2.6)], angle=50)
        k.poly(gold, *[C(math.cos(math.pi * i / 10) * 1.75, 44.4 + math.sin(math.pi * i / 10) * 1.75, 0.05) for i in range(11)])
    block(k, trim, x - 8.4, x + 8.4, z - 8.4, z + 8.4, 41.0, 37.6)
    block(k, wall, x - 6.8, x + 6.8, z - 6.8, z + 6.8, 42.0, 41.0)
    bell = [(6.6, 42.0), (6.5, 43.4), (6.0, 45.2), (5.1, 46.9), (3.9, 48.2), (2.7, 49.0)]
    k.grid(gold, [[(x + r, y, z + r), (x - r, y, z + r), (x - r, y, z - r), (x + r, y, z - r)] for r, y in bell], True, 20)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(gold, [(x + sx * r, y, z + sz * r) for r, y in bell], 0.22, 4, caps=False)
    k.turned(trim, [(3.2, 48.6), (3.2, 49.5), (2.0, 49.5), (2.0, 53.6), (2.9, 53.8), (2.9, 54.5), (2.2, 54.6)], 16, (x, 0, z), angle=25)
    fence(k, trim, facing(x, z + 3.0, 0, 1), -2.2, 2.2, 49.5, 0.9, 0, 0.7)
    for i in range(8):
        F = around(TAU * i / 8, 2.55, 0, x, z)
        k.box(trim, (0.42, 4.2, 0.42), (0, 49.5, 0), F)
        G = around(TAU * (i + 0.5) / 8, 2.02, 0, x, z)
        k.poly(dark, G(-0.45, 50.0, 0), G(0.45, 50.0, 0), G(0.45, 53.0, 0), G(-0.45, 53.0, 0))
    k.turned(gold, [(2.5, 54.4), (2.2, 55.4), (1.5, 56.2), (1.35, 57.0), (0.12, 69.6)], 8, (x, 0, z), angle=30)
    k.ball(gold, 0.5, (x, 69.4, z), segs=10, rings=6)
    # The ship that is the city's sign.
    k.pipe(gold, [(x, 69.4, z), (x, 72.4, z)], 0.07, 4)
    k.add(gold, [(x - 1.0, 70.6, z), (x + 1.1, 70.7, z), (x + 0.7, 70.2, z + 0.16), (x - 0.7, 70.2, z + 0.16), (x + 0.7, 70.2, z - 0.16), (x - 0.7, 70.2, z - 0.16)], [(0, 3, 2, 1), (1, 4, 5, 0), (3, 5, 4, 2)], 20)
    for q, y0, y1, w in ((-0.55, 70.8, 71.8, 0.32), (0, 70.8, 72.2, 0.4), (0.55, 70.8, 71.8, 0.3)):
        for s in (1, -1):
            k.poly(gold, *((x + q - w, y0, z + 0.03 * s), (x + q + w, y0, z + 0.03 * s), (x + q + w * 0.7, y1, z + 0.03 * s), (x + q - w * 0.7, y1, z + 0.03 * s))[::s])
    return k.node("admiralty", 6.0, 0.55, 10, broad=True)


# ------------------------------------------------------------------------ Kazan Cathedral
def kazan_cathedral():
    # +x is Nevsky Prospect's side, the arms of the colonnade round its garden; the way in from the west is at -z, the altar at +z.
    k = Kit()
    stone, trim, dark = mat("kz_stone", 0xA59A86, 0.93), mat("kz_trim", 0xB4AA96, 0.9), mat("kz_dark", 0x2A2E30, 0.4, 0.2)
    lead, gold, bronze = mat("kz_lead", 0x66756F, 0.6, 0.25), mat("kz_gold", 0xE6BA4A, 0.2, 0.75), mat("kz_bronze", 0x46463C, 0.55, 0.4)
    foot = mat("kz_foot", 0x867C6E, 0.95)
    H, C = 20.6, 14.6   # its cornice; its columns' tops
    F0 = 1.0

    def entab(F, a, b, d=0.0, ends=True):
        k.cornice(trim, off(F, d), a, b, [(0, C + 0.1), (0.15, C + 0.2), (0.15, C + 1.3), (0.3, C + 1.4), (0.3, C + 2.2), (1.1, C + 2.7), (1.1, C + 3.2), (0, C + 3.4)], ends)

    def body(x0, x1, z0, z1, shows):
        block(k, stone, x0, x1, z0, z1, H, 0)
        block(k, foot, x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, 1.6)
        slated(k, lead, x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, H + 0.3, H + 3.0, 5, "x" if x1 - x0 > z1 - z0 else "z")
        for name, F, half in onto(x0, x1, z0, z1):
            if name not in shows:
                continue
            entab(F, -half - 0.3, half + 0.3)
            k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, H - 0.5), (0.4, H - 0.2), (0.4, H + 0.3), (0, H + 0.4)])
            pts = spread(-half + 0.6, half - 0.6, 4.7)
            for s in pts:
                window(k, trim, dark, F, s, 3.6, 0.95, 5.0, 1, 0.03, 0.3)
                k.box(trim, (2.6, 1.5, 0.25), (s, 11.4, 0.12), F)
            step = pts[1] - pts[0] if len(pts) > 1 else 5
            for s in [p - step / 2 for p in pts] + [pts[-1] + step / 2]:
                flat(k, trim, F, max(-half + 0.7, min(half - 0.7, s)), F0 + 0.6, C, 1.15, 0.35)

    def front(F, w, deep, n, rows=2):
        """A temple front: columns two deep, a gable with an eye in it."""
        for i in range(7):
            k.box(foot, (2 * w + 1.4 - 0.0 * i, 0.16, deep + 0.6 + (6 - i) * 0.34), (0, i * 0.155 - 0.02, (deep + 0.6 + (6 - i) * 0.34) / 2), F)
        for j in range(rows):
            for i in range(n):
                giant(k, stone, F, -w + 1.1 + i * (2 * w - 2.2) / (n - 1), deep - 1.1 - j * 3.4, F0, C, 0.72, 10)
        k.box(trim, (2 * w, 3.2, deep), (0, C, deep / 2), F)
        entab(off(F, deep - 0.0), -w, w)
        pediment(k, trim, stone, off(F, deep), w + 0.6, C + 3.4, 5.6, 0.5)
        G = off(F, deep + 0.02)
        k.ball(gold, 1.0, G(0, C + 5.4, 0), (1, 1, 0.2), 12, 6)
        for i in range(16):
            t = TAU * i / 16
            k.pipe(gold, [G(0, C + 5.4, 0), G(math.cos(t) * 2.0, C + 5.4 + math.sin(t) * 1.7, 0.05)], 0.09, 3, r1=0.02)
        for e in (-1, 1):
            k.poly(lead, F(e * (w + 0.9), C + 3.5, deep + 0.7), F(0, C + 9.4, deep + 0.7), F(0, C + 9.4, -4), F(e * (w + 0.9), C + 3.5, -4))
        # Behind the columns: bronze doors, statues in niches.
        k.poly(bronze, F(-1.9, F0, 0.12), F(1.9, F0, 0.12), F(1.9, 8.6, 0.12), F(-1.9, 8.6, 0.12))
        for a, b, c, d in ((-2.5, -1.9, F0, 8.6), (1.9, 2.5, F0, 8.6), (-2.7, 2.7, 8.6, 9.4)):
            k.box(trim, (b - a, d - c, 0.4), ((a + b) / 2, c, 0.2), F)
        for e in (-1, 1):
            q = e * w * 0.58
            k.poly(dark, *[F(q + s, y, 0.06) for s, y in ((-1.1, 3.2), (1.1, 3.2), (1.1, 6.4), (0.78, 7.2), (0, 7.5), (-0.78, 7.2), (-1.1, 6.4))])
            statue(k, bronze, F(q, 3.2, 0.5), 3.6, triangles=140)
            k.box(trim, (4.2, 1.8, 0.25), (q, 10.0, 0.12), F)

    body(-38, -7.2, -46, 25.2, "EWNS")
    body(-48.4, 10.2, -14.5, 14.5, "NSEW")
    front(facing(10.2, 0, 1, 0), 14.2, 8.2, 6)
    front(facing(-48.4, -1, -1, 0), 12.0, 8.0, 6, 1)
    front(facing(-22.8, -46, 0, -1), 15.2, 7.6, 6)
    # The altar's round end.
    k.turned(stone, [(8.2, 0), (8.2, H - 2), (8.6, H - 1.6), (8.6, H - 1.0), (0.1, H + 1.6)], 28, (-22.8, 0, 24.6), a0=-0.05, a1=math.pi + 0.05, angle=30)
    # The colonnade: two quarter circles of columns, four deep, about the garden's middle.
    ox, oz = 51.6, -0.5
    radii = (45.4, 48.6, 51.8, 55.0)
    for e in (-1, 1):
        a0, a1 = math.pi - math.radians(20), math.pi - math.radians(74)
        spots = [mix(a0, a1, i / 11) for i in range(12)]

        def at(t, r, y):
            return (ox + math.cos(t) * r, y, oz + e * math.sin(t) * r)
        for t in spots:
            for r in radii:
                giant(k, stone, Turn(at(t, r, 0), t, e), 0, 0, F0, C, 0.72, 8)
        lo, hi = a0 + 0.05, a1 - 0.10
        arc = [mix(lo, hi, i / 30) for i in range(31)]
        # Its floor, its beam ( the soffit, both faces ), the ledge, the balustrade on top.
        section = [(44.0, C), (44.0, C + 1.3), (43.8, C + 1.4), (43.8, C + 2.2), (43.0, C + 2.7), (43.0, C + 3.2), (44.2, C + 3.4), (44.2, C + 5.2), (44.0, C + 5.3), (44.0, C + 5.6), (44.8, C + 5.6), (44.8, C + 3.7),
                   (55.6, C + 3.7), (55.6, C + 5.6), (56.4, C + 5.6), (56.4, C + 5.2), (56.2, C + 5.1), (56.2, C + 3.4), (57.4, C + 3.2), (57.4, C + 2.7), (56.6, C + 2.2), (56.6, C + 1.4), (56.4, C + 1.3), (56.4, C)]
        k.grid(trim, [[at(t, r, y) for r, y in section] for t in (arc if e < 0 else arc[::-1])], True, 25)
        ground = [(43.6, 0), (43.6, 0.35), (44.0, 0.35), (44.0, 0.7), (44.4, 0.7), (44.4, F0), (56.4, F0), (56.4, 0)]
        k.grid(foot, [[at(t, r, y) for r, y in ground] for t in (arc if e < 0 else arc[::-1])], angle=25)
        # The end block on the avenue: a great passage through it, corner piers with columns, a carved attic.
        x0, x1, z0, z1 = 30.6, 57.4, 44.4, 59.4
        z0, z1 = (z0, z1) if e > 0 else (oz * 2 - z1, oz * 2 - z0)
        for a, b in ((x0, x0 + 7.4), (x1 - 7.4, x1)):
            block(k, stone, a, b, z0, z1, C + 0.2)
            block(k, foot, a - 0.2, b + 0.2, z0 - 0.2, z1 + 0.2, 1.7)
        block(k, stone, x0, x1, z0, z1, C + 7.4, C)
        block(k, trim, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, C + 8.0, C + 7.4)
        block(k, lead, x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, C + 8.5, C + 7.8)
        for name, F, half in onto(x0, x1, z0, z1):
            entab(F, -half - 0.2, half + 0.2)
            if half > 10:
                k.box(trim, (15, 2.3, 0.3), (0, C + 4.4, 0.1), F)
                for i in range(11):
                    person(k, trim, F(-6.6 + i * 1.32, C + 4.5, 0.25), 1.9, 4)
                for s in (-3.4, 3.4):
                    giant(k, stone, F, s, -1.2, 0.4, C, 0.72, 12)
                for s in (-half + 1.0, -half + 6.4, half - 6.4, half - 1.0):
                    flat(k, trim, F, s, 1.7, C, 1.2, 0.35)
            else:
                for s in (-half + 1.0, half - 1.0, -2.6, 2.6):
                    flat(k, trim, F, s, 1.7, C, 1.2, 0.35)
                for s in (-4.6, 4.6):
                    window(k, trim, dark, F, s, 3.6, 0.9, 4.6, 1, 0.03, 0.3)
                k.box(trim, (3.8, 2.6, 0.3), (0, 9.4, 0.12), F)
    # The crossing: a square attic, the drum with its sixteen windows, the ribbed dome.
    x, z = -21.6, 0.0
    block(k, stone, x - 14.2, x + 14.2, z - 14.2, z + 14.2, 27.4, H - 1)
    for name, F, half in onto(x - 14.2, x + 14.2, z - 14.2, z + 14.2):
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 26.4), (0.6, 27.0), (0.6, 27.5), (0, 27.8)])
    k.turned(stone, [(12.4, 27.0), (12.4, 30.4), (11.6, 30.8), (11.6, 32.4), (9.9, 32.6), (9.9, 43.2)], 48, (x, 0, z), angle=25)
    k.turned(trim, [(9.9, 42.6), (11.0, 43.0), (11.0, 44.2), (11.9, 44.8), (11.9, 45.4), (10.4, 45.7), (10.4, 47.6), (10.8, 47.8), (10.8, 48.3), (10.0, 48.5)], 48, (x, 0, z), angle=25)
    for i in range(16):
        F = around(TAU * i / 16, 9.9, 0, x, z)
        window(k, trim, dark, F, 0, 34.4, 0.95, 6.0, 1, 0.05, 0.3)
        G = around(TAU * (i + 0.5) / 16, 9.9, 0, x, z)
        flat(k, trim, G, 0, 32.6, 42.8, 1.3, 0.95)
    dome = [(10.0 * math.cos(t), 48.4 + 10.6 * math.sin(t)) for t in [math.pi / 2 * i / 12 * 0.88 for i in range(13)]]
    k.turned(lead, dome, 48, (x, 0, z), angle=40)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(lead, [(x + math.cos(a) * (r + 0.04), y, z + math.sin(a) * (r + 0.04)) for r, y in dome], 0.26, 4, caps=False)
    y = dome[-1][1]
    k.turned(trim, [(2.3, y - 0.4), (2.3, y + 0.5), (1.4, y + 0.6), (1.4, y + 4.0), (2.0, y + 4.2), (2.0, y + 4.6)], 16, (x, 0, z), angle=25)
    for i in range(8):
        F = around(TAU * i / 8, 1.43, 0, x, z)
        k.poly(dark, F(-0.32, y + 1.0, 0), F(0.32, y + 1.0, 0), F(0.32, y + 3.6, 0), F(-0.32, y + 3.6, 0))
    k.turned(lead, [(2.0, y + 4.6), (1.7, y + 5.6), (0.9, y + 6.3), (0.3, y + 6.7)], 16, (x, 0, z), angle=40)
    k.ball(gold, 0.75, (x, y + 7.2, z), segs=12, rings=8)
    k.box(gold, (0.22, 4.4, 0.22), (x, y + 7.6, z))
    k.box(gold, (0.22, 0.22, 2.4), (x, y + 10.4, z))
    # Kutuzov and Barclay de Tolly before the arms' ends, bronze on granite.
    for e in (-1, 1):
        k.box(foot, (2.2, 4.6, 2.2), (47.0, 0, oz + e * 33.0), taper=0.85)
        statue(k, bronze, (47.0, 4.6, oz + e * 33.0), 4.2, turn=0, triangles=260)
    return k.node("kazan-cathedral", 7.0, 0.5, 12, broad=True)


class Turn:
    """A frame at a spot, looking from the colonnade's middle: what giant() stands a column on."""

    def __init__(self, at, t, e):
        self.o, self.c, self.s = at, math.cos(t), math.sin(t) * e

    def __call__(self, s, y, d=0.0):
        return (self.o[0] + self.c * d - self.s * s, self.o[1] + y, self.o[2] + self.s * d + self.c * s)


# ------------------------------------------------------------------------ the Peter and Paul Cathedral
# The fortress round it: its walls' corners as the map has them, and where a street goes through ( the edge it's in, how far along ).
FORT = [(-163, -118), (-187.4, -102.5), (-177.1, -83), (-110.8, -104), (-101.0, -104), (-32.2, -128.8), (-32.1, -146.9), (-47.3, -147.8), (-47.3, -154.8), (43.7, -207.3), (100.5, -156), (98.7, -147.8),
        (79.7, -152.2), (75.2, -133.1), (192.3, -74.7), (205.6, -90.8), (193.5, -102.9), (195.1, -108.3), (297.2, -94.1), (267.6, -34.1), (234.5, -32.7), (225.7, 21.4), (218.3, 65.8), (245.2, 79.6), (251, 145),
        (163.1, 146.4), (146.7, 114.8), (22.7, 149.2), (27.9, 189.5), (-27, 226.1), (-83.9, 185.2), (-82.2, 154.5), (-199.7, 106.4), (-217.1, 136.8), (-292.7, 126.5), (-257.5, 43.5), (-249.9, 45), (-249.9, 56.3),
        (-232.4, 51.4), (-226.5, -37.1), (-252.2, -51.3), (-266.7, -121.5), (-169.3, -126.6)]
GATES = [(-105, -104, 2.9, False), (98, -121.7, 3.4, True), (-229.7, 10, 3.4, True), (224.6, 27, 3.2, True), (236, 74.9, 2.4, False)]


def fortress(k):
    granite, brick, red, trim = mat("pp_granite", 0x8F8A84, 0.95), mat("pp_brick", 0xA2614C, 0.93), mat("pp_red", 0x86463A, 0.8, 0.1), mat("pp_pale", 0xC9BFA9, 0.92)
    lead, white = mat("pp_roof", 0x66726C, 0.7, 0.2), mat("pp_white", 0xE4DFD2, 0.88)
    around_ = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(FORT, FORT[1:] + FORT[:1]))
    for a, b in zip(FORT, FORT[1:] + FORT[:1]):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        nx, nz = (dz, -dx) if around_ > 0 else (-dz, dx)
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        F = facing(mx, mz, nx, nz)
        way = 1 if (F(1, 0, 0)[0] - F(0, 0, 0)[0]) * dx + (F(1, 0, 0)[2] - F(0, 0, 0)[2]) * dz > 0 else -1
        face = granite if nz > 0.25 else brick
        cuts = sorted((way * ((x - mx) * dx + (z - mz) * dz), w, grand) for x, z, w, grand in GATES if abs((x - mx) * nx + (z - mz) * nz) < 3 and abs((x - mx) * dx + (z - mz) * dz) < long / 2)
        at, runs = -long / 2 - 0.5, []
        for s, w, _ in cuts:
            runs.append((at, s - w))
            at = s + w
        runs.append((at, long / 2 + 0.5))

        def run(m, s0, s1, section, closed=False):
            k.grid(m, [[F(s, y, d) for d, y in section] for s in (s1, s0)], closed, 20, caps=closed)
        for s0, s1 in runs:
            run(granite, s0, s1, [(1.5, -8), (1.05, 1.9), (0.8, 2.0)])
            run(face, s0, s1, [(0.85, 1.9), (0.45, 8.4)])
            run(brick, s1, s0, [(-9, -3), (-9, 9.8)])
            for s, q in ((s0, 1), (s1, -1)):
                k.poly(face, F(s, -3, 1.2), F(s, 8.4, 0.45), F(s, 10.4, 0.4), F(s, 9.8, -9), F(s, -3, -9))
        run(trim, -long / 2 - 0.5, long / 2 + 0.5, [(0.45, 8.3), (0.85, 8.5), (0.85, 8.9), (0.45, 9.1)])
        run(face, -long / 2 - 0.5, long / 2 + 0.5, [(0.45, 9.0), (0.4, 10.4), (-0.4, 10.45)])
        run(red, -long / 2 - 0.5, long / 2 + 0.5, [(-0.2, 10.3), (-4.6, 12.0), (-9.4, 9.7)])
        for s, w, grand in cuts:
            for d in (0.45, -9.0):
                G = off(F, d)
                k.arch(trim if grand else face, G, s - w, s + w, 0, 8.4, s, w - 0.6, 3.2 if w > 3 else 3.4, 0, 0.9, 10, None, None)
            k.grid(face, [[F(s + math.cos(t) * (w - 0.6), (3.2 if w > 3 else 3.4) + math.sin(t) * (w - 0.6), d) for t in [math.pi * i / 10 for i in range(11)]] for d in (-9.0, 0.45)], angle=50)
            for e in (-1, 1):
                k.poly(face, F(s + e * (w - 0.6), 0, 0.45), F(s + e * (w - 0.6), 3.4, 0.45), F(s + e * (w - 0.6), 3.4, -9), F(s + e * (w - 0.6), 0, -9))
            if grand:
                G = facing(*F(s, 0, 0.8)[::2], nx, nz)
                for e in (-1, 1):
                    for q in (w + 0.6, w + 2.2):
                        flat(k, white, G, e * q, 0, 8.6, 1.0, 0.7)
                k.box(white, (2 * w + 6.6, 1.0, 1.6), (0, 8.6, 0.1), G)
                k.box(brick, (2 * w + 5.4, 3.0, 1.4), (0, 9.6, 0), G)
                pediment(k, white, brick, off(G, 0.7), w + 3.0, 12.7, 2.6, 0.2)
    # The Neva Gate on the river, four granite columns under a gable, and its landing.
    F = facing(84.7, 132.0, 0.267, 0.9636)
    k.box(granite, (13.4, 1.0, 2.4), (0, 0, 1.8), F)
    for s in (-5.4, -3.6, 3.6, 5.4):
        giant(k, granite, F, s, 2.1, 1.0, 8.8, 0.55, 9)
    k.box(granite, (13.4, 1.6, 2.6), (0, 8.8, 1.7), F)
    pediment(k, granite, granite, off(F, 3.0), 6.7, 10.5, 2.9, 0.2)
    k.poly(mat("pp_dark", 0x2B3036, 0.35, 0.2), *[F(s, y, 1.25) for s, y in ((-2, 0.6), (2, 0.6), (2, 4.4), (1.4, 5.8), (0, 6.4), (-1.4, 5.8), (-2, 4.4))])
    # Sentry turrets on the bastions' points; the flag tower on the middle one over the river.
    for x, z in ((-290.5, 125), (-217.5, 134.5), (-27, 223.8), (26.4, 188), (-82, 184), (249.2, 143.4), (293.5, -93), (43.7, -204.8), (-264.8, -119.6), (-185, -101)):
        k.turned(granite, [(0.4, 7.0), (1.5, 8.6), (1.5, 12.2), (1.8, 12.4), (1.8, 12.7)], 10, (x, 0, z), angle=30)
        k.turned(lead, [(1.8, 12.6), (1.4, 13.7), (0.6, 14.5), (0.12, 15.8)], 10, (x, 0, z), angle=40)
    x, z = -26, 201
    k.turned(white, [(3.4, 9), (3.4, 14.6), (3.8, 14.8), (3.8, 15.4), (2.5, 15.6), (2.5, 19.6), (2.9, 19.8), (2.9, 20.4), (1.3, 21.4), (1.3, 23.4), (1.7, 23.6), (0.2, 24.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        for r, y, h, w in ((3.4, 11.0, 2.2, 0.6), (2.5, 16.4, 2.2, 0.5)):
            G = around(TAU * i / 8, r * math.cos(TAU / 16) + 0.03, 0, x, z)
            k.poly(mat("pp_dark", 0x2B3036, 0.35, 0.2), G(-w, y, 0), G(w, y, 0), G(w, y + h, 0), G(-w, y + h, 0))
    k.pipe(white, [(x, 24, z), (x, 38, z)], 0.14, 5)
    k.grid(mat("pp_flag", 0xB6322C, 0.8), [[(x + 0.2 + i * 0.9, y + 0.12 * math.sin(i * 1.3), z + 0.35 * math.sin(i * 1.6)) for i in range(7)] for y in (34.2, 37.6)], angle=60)


def peter_and_paul():
    # -x is its west front under the great spire; +x the altar.
    k = Kit()
    wall, trim, dark = mat("pp_wall", 0xDDB765, 0.9), mat("pp_trim", 0xEBDDB4, 0.86), mat("pp_dark", 0x2B3036, 0.35, 0.2)
    roof, gold, base = mat("pp_roof", 0x66726C, 0.7, 0.2), mat("pp_gold", 0xEDC04C, 0.18, 0.8), mat("pp_base", 0x9A9084, 0.95)
    zc, hw = -2.2, 14.6
    z0, z1 = zc - hw, zc + hw
    block(k, wall, -26, 25.5, z0, z1, 16.0)
    block(k, wall, 25.5, 33.2, zc - 11, zc + 11, 15.0)
    block(k, base, -26.2, 25.7, z0 - 0.2, z1 + 0.2, 1.4)
    slated(k, roof, -22, 26, z0 - 0.5, z1 + 0.5, 16.8, 21.4, 6, "x")
    slated(k, roof, 24, 33.7, zc - 11.4, zc + 11.4, 15.6, 18.6, 5, "z")
    for F, half in ((facing(-0.25, z1, 0, 1), 25.7), (facing(-0.25, z0, 0, -1), 25.7), (facing(33.2, zc, 1, 0), 11)):
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 13.6), (0.3, 13.9), (0.3, 14.6), (0.9, 15.4), (0.9, 16.2), (0, 16.8)])
        pts = spread(-half + 1, half - 1, 7.2)
        for s in pts:
            window(k, trim, dark, F, s, 3.4, 1.35, 7.4, 1, 0.04, 0.4)
        for s in [p - 3.55 for p in pts] + [pts[-1] + 3.55]:
            for q in (-0.6, 0.6):
                flat(k, trim, F, max(-half + 0.6, min(half - 0.6, s + q)), 1.4, 13.6, 0.85, 0.4)
    # The east wall's painted gable.
    F = facing(33.2, zc, 1, 0)
    k.poly(wall, *[F(s, y, 0.2) for s, y in ((-8, 16), (8, 16), (7.0, 18.4), (4.4, 19.4), (3.4, 22.0), (0, 23.4), (-3.4, 22.0), (-4.4, 19.4), (-7.0, 18.4))])
    k.pipe(trim, [F(s, y, 0.3) for s, y in ((-8, 16), (-7.0, 18.4), (-4.4, 19.4), (-3.4, 22.0), (0, 23.4), (3.4, 22.0), (4.4, 19.4), (7.0, 18.4), (8, 16))], 0.34, 5)
    # The dome toward the altar, small and tall, a gilded onion on it.
    x, z = 14.8, zc
    k.turned(wall, [(4.3, 17), (4.3, 21.4), (3.6, 21.8), (3.6, 29.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(trim, [(3.6, 28.6), (4.4, 29.2), (4.4, 29.9), (3.6, 30.1)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 3.6 * math.cos(TAU / 16), 0, x, z)
        window(k, trim, dark, F, 0, 23.0, 0.62, 3.9, 1, 0.04, 0.24)
    k.turned(roof, [(3.7, 30.0), (3.8, 31.2), (3.2, 32.8), (2.0, 34.0), (1.2, 34.5), (1.2, 37.6)], 24, (x, 0, z), angle=35)
    k.turned(gold, [(1.5, 37.5), (1.5, 37.9), (0.9, 38.4), (1.25, 39.3), (1.1, 40.2), (0.4, 41.3), (0.1, 42.2)], 16, (x, 0, z), angle=40)
    k.box(gold, (0.14, 2.6, 0.14), (x, 42, z))
    k.box(gold, (0.14, 0.14, 1.3), (x, 43.6, z))
    # The west front: three storeys, each narrower, volutes easing one into the next.
    W = facing(-29.4, zc, -1, 0)

    def storey(x0, x1, half, y0, y1, piers, opening, shows="WENS"):
        block(k, wall, x0, x1, zc - half, zc + half, y1, y0)
        for name, F, w in onto(x0, x1, zc - half, zc + half):
            if name not in shows:
                continue
            k.cornice(trim, F, -w - 0.7, w + 0.7, [(0, y1 - 2.2), (0.25, y1 - 2.0), (0.25, y1 - 1.2), (1.0, y1 - 0.5), (1.0, y1 + 0.2), (0, y1 + 0.6)])
            k.cornice(trim, F, -w - 0.25, w + 0.25, [(0, y0), (0.3, y0 + 0.1), (0.3, y0 + 1.1), (0, y0 + 1.3)])
            for p in piers:
                if p < 1 or w > 3:
                    for e in (-1, 1):
                        flat(k, trim, F, e * (p * w - 0.75), y0 + 1.2, y1 - 2.2, 0.95, 0.45)
            opening(F, w, y0, y1)

    def scroll(F, a, b, y0, y1, d0, d1):
        """A volute: a hollow curve from ( a, y0 ) up to ( b, y1 ), curled at its foot."""
        pts = [(mix(a, b, 1 - (1 - t) ** 2.2), mix(y0, y1, t ** 1.5)) for t in [i / 10 for i in range(11)]]
        side = [F(s, y, d1) for s, y in pts] + [F(b, y0, d1)]
        k.poly(wall, *side)
        k.poly(wall, *[F(s, y, d0) for s, y in pts] + [F(b, y0, d0)])
        k.grid(trim, [[F(s, y + 0.1, d) for s, y in pts] for d in (d0 - 0.1, d1 + 0.12)], angle=60)
        k.pipe(trim, [F(s, y, d1 + 0.05) for s, y in pts], 0.32, 5)
        k.ball(trim, 0.95, F(mix(a, b, 0.06), y0 + 0.9, d1 - 0.1), (1, 1, 0.6) if abs(F(1, 0, 0)[0] - F(0, 0, 0)[0]) > 0.5 else (0.6, 1, 1), 10, 6)

    def low(F, w, y0, y1):
        for s in ((-8.6, 8.6) if w > 10 else ()):
            window(k, trim, dark, F, s, 4.0, 1.2, 5.6, 1, 0.04, 0.4)
            k.poly(dark, *disc(F, 0.9, 0.06, s, 12.6, 12))

    storey(-29.4, -21, hw, 0, 17.4, (1, 0.72, 0.42), low, "WNS")
    # The door's porch, on eight columns.
    k.box(base, (13.6, 1.0, 4.4), (0, 0, 2.2), W)
    for s in (-6.0, -4.0, 4.0, 6.0):
        for d in (3.6, 0.9):
            giant(k, trim, W, s, d, 1.0, 7.0, 0.42, 9)
    k.box(trim, (13.4, 1.2, 4.4), (0, 7.0, 2.2), W)
    k.box(trim, (14.2, 0.4, 4.9), (0, 8.2, 2.3), W)
    fence(k, trim, off(W, 4.2), -6.4, 6.4, 8.6, 1.0, 0, 0.7)
    window(k, trim, dark, W, 0, 1.0, 1.7, 5.4, 1, 0.05, 0.4)
    window(k, trim, dark, W, 0, 9.4, 1.4, 4.0, 1, 0.05, 0.4)

    def mid(F, w, y0, y1):
        window(k, trim, dark, F, 0, y0 + 2.6, 1.5, (y1 - y0) - 8.6, 1, 0.05, 0.45)

    storey(-29.2, -17.2, 8.4, 17.4, 32.0, (1, 0.72), mid)
    storey(-28.4, -18.0, 6.2, 32.0, 45.4, (1, 0.66), mid)
    for e in (-1, 1):
        scroll(W, e * 14.2, e * 8.4, 18.0, 28.0, -3.4, -0.2)
        scroll(W, e * 8.2, e * 6.0, 32.4, 41.0, -3.0, -1.0)
        scroll(facing(-23.2, zc + e * 8.3, 0, e), -5.8, -5.0, 32.4, 40.0, -3.0, -0.2)
        for s in (12.6, 9.2):
            k.turned(trim, [(0.5, 0), (0.7, 0.5), (0.3, 1.2), (0.65, 2.0), (0.5, 2.8), (0.1, 3.4)], 8, W(e * s, 17.8, -0.8), angle=50) if s > 12 else None
    # The clock's stage, then eight sides rising to the gilded spire.
    x, z = -23.2, zc
    block(k, wall, x - 5.0, x + 5.0, z - 5.0, z + 5.0, 51.6, 45.4)
    for ax, az in SIDES:
        F = facing(x + ax * 5.0, z + az * 5.0, ax, az)
        clockface(k, dark, gold, gold, F, 49.2, 1.55, 0.14)
        k.grid(trim, [[F(math.cos(t) * r, 51.0 + math.sin(t) * r * 0.62, d) for t in [math.pi * i / 10 for i in range(11)]] for r, d in ((3.4, 0.0), (3.6, 0.6), (4.4, 0.6), (4.6, -0.6))], angle=40)
        k.poly(wall, *[F(math.cos(math.pi * i / 10) * 3.5, 51.0 + math.sin(math.pi * i / 10) * 2.2, 0.05) for i in range(11)])
        for e in (-1, 1):
            flat(k, trim, F, e * 4.4, 45.6, 50.8, 0.8, 0.35)
        k.cornice(trim, F, -5.5, 5.5, [(0, 50.6), (0.6, 51.1), (0.6, 51.6), (0, 51.9)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.turned(trim, [(0.5, 0), (0.75, 0.6), (0.3, 1.4), (0.7, 2.2), (0.5, 3.0), (0.1, 3.8)], 8, (x + sx * 5.2, 45.8, z + sz * 5.2), angle=50)
    k.turned(gold, [(5.2, 51.8), (5.3, 53.4), (4.7, 55.6), (3.6, 57.4), (3.2, 58.0)], 8, (x, 0, z), turn=TAU / 16, angle=25)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.pipe(trim, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((5.3, 51.8), (5.4, 53.4), (4.8, 55.6), (3.7, 57.4))], 0.26, 4, caps=False)
        if i % 2 == 0:
            F = around(TAU * i / 8, 4.9, 0, x, z)
            k.poly(dark, *disc(F, 0.7, 0.12, 0, 54.0, 12))
            k.grid(trim, [disc(F, r, d, 0, 54.0, 12) for r, d in ((0.7, 0.1), (0.75, 0.35), (1.05, 0.35), (1.1, -0.3))], True, 30)
    k.turned(wall, [(3.4, 57.8), (3.4, 58.8), (2.6, 58.9), (2.6, 65.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(trim, [(2.6, 64.6), (3.5, 65.2), (3.5, 65.9), (2.7, 66.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 2.6 * math.cos(TAU / 16), 0, x, z)
        window(k, trim, dark, F, 0, 59.8, 0.5, 3.4, 1, 0.04, 0.2)
    k.turned(gold, [(2.9, 66.0), (2.9, 67.2), (2.2, 69.0), (1.5, 70.0), (1.5, 72.6), (1.95, 72.9), (1.95, 73.5), (1.5, 73.9), (1.35, 75.0), (0.14, 114.6)], 8, (x, 0, z), turn=TAU / 16, angle=25)
    fortress(k)
    # The angel that flies with a cross at the top.
    k.ball(gold, 0.8, (x, 115.0, z), segs=12, rings=8)
    k.box(gold, (0.16, 6.6, 0.16), (x, 115.6, z))
    k.box(gold, (0.16, 0.16, 2.6), (x, 120.2, z))
    statue(k, gold, (x + 0.5, 116.0, z), 3.2, wings=True, triangles=160)
    return k.node("peter-and-paul", 6.0, 0.55, 12, broad=True)


BUILD = {"admiralty": admiralty, "kazan-cathedral": kazan_cathedral, "peter-and-paul": peter_and_paul}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

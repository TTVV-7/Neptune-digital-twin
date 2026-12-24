"""Europe's far-famed places outside its big cities for City Drive, as europe.py: Neuschwanstein on its crag, Mont Saint-Michel in its bay, Versailles.
  python europe_wonders.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_castles import battled, placed  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated  # noqa: E402
from mason import TAU, Kit, around, clamp, ease, mix  # noqa: E402
from paris import facing  # noqa: E402


def round_tower(k, wall, x, z, r, y0, y1, sides=20):
    k.turned(wall, [(r * 1.02, y0), (r, y0 + 1.5), (r, y1)], sides, (x, 0, z), angle=50)


def crown(k, wall, dark, x, z, r, y, out=0.7, high=2.6, teeth=10, arches=True):
    """A round tower's head: a gallery on corbels, its parapet with teeth. Returns the height of its floor."""
    k.turned(wall, [(r, y - 1.6), (r + out * 0.4, y - 0.9), (r + out, y), (r + out, y + high), (r + out - 0.45, y + high), (r + out - 0.45, y + high - 1.0), (0.02, y + high - 1.0)], 20, (x, 0, z), angle=30)
    if arches:
        for i in range(teeth * 2):
            F = around(TAU * i / (teeth * 2), r + out * 0.72, 0, x, z)
            k.poly(dark, F(-0.28, y - 1.1, 0.0), F(0.28, y - 1.1, 0.0), F(0.28, y - 0.25, 0.28), F(0, y + 0.1, 0.36), F(-0.28, y - 0.25, 0.28))
    for i in range(teeth):
        F = around(TAU * i / teeth, r + out - 0.22, 0, x, z)
        k.box(wall, (TAU * (r + out) / teeth * 0.56, 0.9, 0.45), (0, y + high, 0), F)
    return y + high - 1.0


def spire(k, m, metal, x, z, r, y0, y1, sides=8, flare=0.35):
    k.turned(m, [(r + flare, y0), (r * 0.82, y0 + (y1 - y0) * 0.16), (0.06, y1)], sides, (x, 0, z), angle=25)
    k.pipe(metal, [(x, y1 - 0.4, z), (x, y1 + (y1 - y0) * 0.16 + 0.8, z)], 0.07, 5)
    k.ball(metal, 0.2 + r * 0.05, (x, y1 + 0.3, z), segs=8, rings=5)


# ------------------------------------------------------------------------ Neuschwanstein
def neuschwanstein():
    # x runs from the great hall in the west to the red gatehouse, z south to the gorge; 0 is the lower court.
    k = Kit()
    white, base, trim = mat("ns_white", 0xD9D4C6, 0.9), mat("ns_base", 0xA9A190, 0.96), mat("ns_trim", 0xE6E1D4, 0.88)
    slate, red, sand = mat("ns_slate", 0x3E4A5A, 0.7, 0.1), mat("ns_red", 0xA8452E, 0.93), mat("ns_sand", 0xCDB083, 0.93)
    glass, gold, copper = mat("ns_glass", 0x26303B, 0.32, 0.25), mat("ns_gold", 0xC99A46, 0.45, 0.5), mat("ns_copper", 0x6C8474, 0.7, 0.2)
    rock, court, dark = mat("ns_rock", 0x8B867A, 0.98), mat("ns_court", 0xB3AA98, 0.97), mat("ns_dark", 0x5F5A50, 0.95)
    rnd = random.Random(11)
    UP = 7.0      # the upper court over the lower one

    def twin(F, s, y, h=2.3, w=0.52, d=0.0, n=2):
        """Round-headed lights side by side under one sill."""
        G = off(F, d)
        for i in range(n):
            bowed(k, glass, None, G, s + (i - (n - 1) / 2) * (2 * w + 0.32), y, y + h, w, 0.2, False, 6)
        half = n * (w + 0.16) + 0.25
        k.box(trim, (2 * half, 0.28, 0.42), (s, y - 0.28, d + 0.1), F)
        k.box(trim, (2 * half, 0.24, 0.3), (s, y + h + 0.16, d + 0.08), F)
        for i in range(n + 1):
            k.box(trim, (0.24, h - 0.3, 0.24), (s - half + 0.25 + i * (2 * w + 0.32) - 0.09, y, d + 0.1), F)

    def frieze(F, half, y, d=0.35, step=1.1, m=None):
        """The eaves' row of little round arches on corbels."""
        k.cornice(m or trim, F, -half, half, [(0, y - 0.2), (d, y), (d, y + 0.7), (0, y + 0.8)], False)
        for s in spread(-half, half, step):
            k.box(m or trim, (0.34, 0.6, d), (s, y - 0.75, d / 2), F)

    # --- the crag's own walls under it, battered and rough; the courts
    def plinth(ring, foot, high, out=2.6, m=base):
        n = len(ring)
        cx, cz = sum(p[0] for p in ring) / n, sum(p[1] for p in ring) / n
        rows = []
        for y, o in ((foot, out), (mix(foot, high, 0.5), out * 0.4), (high, 0.0)):
            rows.append([(x + (x - cx) / math.hypot(x - cx, z - cz) * o, y, z + (z - cz) / math.hypot(x - cx, z - cz) * o) for x, z in ring])
        k.grid(m, rows, True, 25)
    whole = [(-96, -9), (-78, -15), (-66, -15), (-38, -24), (-6, -24), (6, -19), (19, -19), (33, -17), (43, -18), (44, 0), (43, 22), (33, 21), (18, 18), (-4, 22), (-24, 24), (-38, 21), (-52, 14), (-91, 15)]
    plinth(whole, -30, -0.4, 5.0)
    k.poly(court, *[(x, 0.0, z) for x, z in [(6, -18), (43, -18), (43, 22), (6, 19)]])
    k.poly(court, *[(x, UP, z) for x, z in [(-54, -13), (12, -9), (15, -2), (15, 5), (8, 12), (6, 19), (-14, 19), (-54, 13)]])
    edge = [(-54, 13), (-14, 19), (6, 19), (8, 12), (15, 5), (15, -2), (12, -9), (6, -9)]
    for a, b in zip(edge, edge[1:]):
        k.poly(base, (a[0], -12 if a[1] > 12.5 else 0, a[1]), (b[0], -12 if b[1] > 12.5 else 0, b[1]), (b[0], UP + 1.0, b[1]), (a[0], UP + 1.0, a[1]))
        k.pipe(trim, [(a[0], UP + 1.05, a[1]), (b[0], UP + 1.05, b[1])], 0.3, 4)

    # --- the Palas: five floors, a steep slate roof between two gables, balconies at its west end
    X0, X1, Z0, Z1, EAVE, RIDGE = -92.0, -38.0, -8.6, 9.6, 30.0, 42.0
    block(k, white, X0, X1, Z0, Z1, EAVE, -9)
    for e in (-1, 1):
        k.box(base, (X1 - X0 + 0.8, 9.5, 0.8), ((X0 + X1) / 2, -11, (Z1 if e > 0 else Z0) + e * 0.1))
    slated(k, slate, X0 + 0.9, X1 - 0.9, Z0 - 0.6, Z1 + 0.6, EAVE + 0.4, RIDGE)
    ROWS = ((1.6, 2.2, 0.5, 2), (6.6, 2.3, 0.5, 2), (11.8, 2.5, 0.55, 2), (17.2, 2.9, 0.55, 3), (24.0, 3.5, 0.6, 2))
    for name, F, half in onto(X0, X1, Z0, Z1):
        long = half > 15
        if long:
            frieze(F, half, EAVE - 0.4)
            for y in (5.0, 15.6, 22.4):
                k.box(trim, (2 * half, 0.32, 0.3), (0, y, 0.05), F)
            for i, (y, h, w, n) in enumerate(ROWS):
                for s in spread(-half + 2.4, half - 2.4, 5.6):
                    twin(F, s, y, h, w, 0, n)
            for s in spread(-half + 3, half - 3, 9.4):      # dormers, and the tall chimneys between them
                k.box(white, (1.7, 2.3, 2.6), (s, EAVE + 1.2, -1.6), F)
                k.poly(glass, F(s - 0.45, EAVE + 1.7, -0.26), F(s + 0.45, EAVE + 1.7, -0.26), F(s + 0.45, EAVE + 3.0, -0.26), F(s - 0.45, EAVE + 3.0, -0.26))
                k.add(copper, [F(s - 1.1, EAVE + 3.4, -0.1), F(s + 1.1, EAVE + 3.4, -0.1), F(s, EAVE + 5.4, -1.6), F(s - 1.1, EAVE + 3.4, -3.4), F(s + 1.1, EAVE + 3.4, -3.4)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], 20)
                k.box(trim, (1.1, 5.6, 1.0), (s + 4.2, EAVE + 2.6, -4.6), F)
                k.box(sand, (1.4, 0.5, 1.3), (s + 4.2, EAVE + 8.0, -4.6), F)
        else:
            west = name == onto(X0, X1, Z0, Z1)[1][0]
            # The gable: a parapet up its slopes, a figure on its top, blind arcades and paired windows in it.
            k.poly(white, F(-half - 0.4, EAVE, 0), F(half + 0.4, EAVE, 0), F(half + 0.4, EAVE + 1.6, 0), F(0, RIDGE + 1.6, 0), F(-half - 0.4, EAVE + 1.6, 0))
            k.poly(white, F(-half - 0.4, EAVE, -0.9), F(half + 0.4, EAVE, -0.9), F(half + 0.4, EAVE + 1.6, -0.9), F(0, RIDGE + 1.6, -0.9), F(-half - 0.4, EAVE + 1.6, -0.9))
            for e in (-1, 1):
                k.pipe(trim, [F(e * (half + 0.5), EAVE + 1.5, -0.45), F(0, RIDGE + 1.7, -0.45)], 0.62, 4)
                for i in range(1, 9):
                    t = i / 9
                    k.box(trim, (0.3, 0.7, 0.3), (e * (half + 0.2) * (1 - t), mix(EAVE + 1.0, RIDGE + 0.9, t) - 1.2, 0.12), F)
            k.box(trim, (1.6, 1.2, 1.4), (0, RIDGE + 1.6, -0.45), F)
            k.turned(gold if not west else copper, [(0.5, 0), (0.62, 0.8), (0.42, 1.7), (0.5, 2.4), (0.3, 2.8), (0.34, 3.2), (0.02, 3.6)], 8, F(0, RIDGE + 2.8, -0.45))
            twin(F, 0, EAVE + 5.2, 2.6, 0.5, 0, 2)
            twin(F, -4.0, EAVE + 1.6, 2.2, 0.45, 0, 2)
            twin(F, 4.0, EAVE + 1.6, 2.2, 0.45, 0, 2)
            for y in (5.0, 15.6, 22.4, EAVE - 0.2):
                k.box(trim, (2 * half, 0.36, 0.34), (0, y, 0.05), F)
            for y, h, w, n in ROWS:
                for s in ((-half + 2.2, half - 2.2) if west and y > 9 else (-half + 2.4, -2.4, 2.4, half - 2.4)):
                    twin(F, s, y, h, w, 0, 2)
            if west:
                # The two-storeyed loggia of the throne room.
                for y0, h, n in ((10.4, 4.2, 5), (17.6, 5.0, 5)):
                    k.box(white, (11.4, 0.7, 3.0), (0, y0 - 0.7, 1.4), F)
                    for i in range(6):
                        k.box(sand, (0.5, 1.1, 1.6), (mix(-5, 5, i / 5), y0 - 1.8, 0.8), F)
                    k.box(trim, (11.6, 0.3, 3.2), (0, y0, 1.45), F)
                    for i in range(n):
                        k.arch(white, off(F, 2.8), mix(-5.7, 5.7, i / n), mix(-5.7, 5.7, (i + 1) / n), y0 + 0.3, y0 + h, mix(-5.7, 5.7, (i + 0.5) / n), 0.82, y0 + 2.9, y0 + 1.1, 0.5, 7, None, None, True)
                    for e in (-1, 1):
                        G = facing(*[q for j, q in enumerate(F(e * 5.7, 0, 1.4)) if j != 1], F.t[0] * e, F.t[1] * e)
                        k.arch(white, G, -1.4, 1.4, y0 + 0.3, y0 + h, 0, 0.82, y0 + 2.9, y0 + 1.1, 0.5, 7, None, None, True)
                    k.poly(dark, F(-5.6, y0, 0.2), F(5.6, y0, 0.2), F(5.6, y0 + h, 0.2), F(-5.6, y0 + h, 0.2))
                    k.add(copper, [F(-6.1, y0 + h, 3.2), F(6.1, y0 + h, 3.2), F(5.2, y0 + h + 1.3, 0), F(-5.2, y0 + h + 1.3, 0), F(-6.1, y0 + h, 0), F(6.1, y0 + h, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
            else:
                # The court's front: paintings either side of the door's arches.
                for e in (-1, 1):
                    k.poly(red, F(e * 4.2, 9.4, 0.06), F(e * 7.0, 9.4, 0.06), F(e * 7.2, 14.4, 0.06), F(e * 5.6, 15.4, 0.06), F(e * 4.1, 14.0, 0.06))
                    k.poly(gold, F(e * 4.9, 10.4, 0.09), F(e * 6.3, 10.2, 0.09), F(e * 6.4, 13.8, 0.09), F(e * 5.6, 14.6, 0.09), F(e * 4.9, 13.4, 0.09))
    for x in (X0 + 0.4, X1 - 0.4):      # turrets hung on the four corners
        for z in (Z0, Z1):
            k.turned(white, [(0.1, EAVE - 6.4), (1.0, EAVE - 4.6), (1.5, EAVE - 3.4), (1.5, EAVE + 3.4), (1.8, EAVE + 3.8), (1.8, EAVE + 4.2)], 10, (x, 0, z), angle=30)
            for a in range(5):
                F = around(TAU * a / 5 + 0.3, 1.5, 0, x, z)
                bowed(k, glass, None, F, 0, EAVE - 0.2, EAVE + 2.2, 0.3, 0.1, False, 5)
            spire(k, slate, gold, x, z, 1.7, EAVE + 4.2, EAVE + 9.6, 10)

    # The great stair tower on the north side, 65 m of it, and the slim one on the south.
    x, z = -74.6, -12.2
    k.turned(white, [(4.5, -12), (3.9, -4), (3.7, 6), (3.7, 40)], 24, (x, 0, z), angle=40)
    for y in (6, 15.6, 22.4, 30.4, 38.0):
        k.turned(trim, [(3.7, y - 0.2), (4.0, y), (4.0, y + 0.4), (3.7, y + 0.6)], 24, (x, 0, z), angle=30)
    for i, y in enumerate((2.0, 8.6, 13.0, 18.6, 25.0, 32.6)):
        for a in (-0.5, -0.32, -0.16):
            bowed(k, glass, None, around(TAU * a + i * 0.22, 3.72, 0, x, z), 0, y, y + 2.2, 0.42, 0.1, False, 5)
    fl = crown(k, white, dark, x, z, 3.7, 40.4, 0.9, 1.6, 14)
    k.turned(white, [(3.0, fl), (3.0, 49.4)], 20, (x, 0, z), angle=40)
    for i in range(10):
        bowed(k, glass, None, around(TAU * i / 10, 3.02, 0, x, z), 0, 43.4, 47.2, 0.5, 0.1, False, 6)
    fl = crown(k, white, dark, x, z, 3.0, 50.2, 0.8, 1.4, 12)
    k.turned(white, [(2.4, fl), (2.4, 53.8), (2.8, 54.2)], 16, (x, 0, z), angle=40)
    spire(k, slate, gold, x, z, 2.5, 54.2, 66.0, 12)
    k.turned(white, [(1.1, 49), (1.1, 56.6), (1.35, 57.0)], 10, (x + 3.0, 0, z + 0.6), angle=40)
    spire(k, slate, gold, x + 3.0, z + 0.6, 1.2, 57.0, 61.4, 10)
    x, z = -62.0, 9.9
    k.turned(white, [(2.6, -10), (2.3, -4), (2.3, 38.6), (2.7, 39.2), (2.7, 40.0)], 16, (x, 0, z), angle=40)
    for y in (5.0, 15.6, 22.4, 31.0):
        k.turned(trim, [(2.3, y - 0.1), (2.55, y), (2.55, y + 0.36), (2.3, y + 0.5)], 16, (x, 0, z), angle=30)
    for i, y in enumerate((2.4, 8.0, 12.6, 18.4, 25.2, 34.6)):
        for a in (0.14, 0.25, 0.36):
            bowed(k, glass, None, around(TAU * a, 2.32, 0, x, z), 0, y, y + 2.0, 0.4, 0.1, False, 5)
    spire(k, slate, gold, x, z, 2.5, 40.0, 50.6, 12)
    # The bay on the south side, by the court's end, on its corbels.
    F = facing(-45.6, Z1, 0, 1)
    k.box(white, (6.0, 13.4, 1.8), (0, 15.4, 0.8), F)
    for i in range(4):
        k.box(sand, (0.5, 1.6, 1.5), (mix(-2.5, 2.5, i / 3), 13.8, 0.7), F)
    for y, h in ((16.6, 3.0), (23.6, 3.4)):
        for s in (-1.5, 1.5):
            twin(off(F, 1.7), s, y, h, 0.5)
    k.add(slate, [F(-3.4, 28.8, 2.1), F(3.4, 28.8, 2.1), F(3.0, 30.6, 0), F(-3.0, 30.6, 0), F(-3.4, 28.8, 0), F(3.4, 28.8, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
    # Its lower half east of the tower steps out toward the gorge; a buttressed foot.
    for s in (-88, -80, -71, -53):
        k.add(base, [(s - 0.9, -12, Z1 + 2.6), (s + 0.9, -12, Z1 + 2.6), (s + 0.9, 3.4, Z1), (s - 0.9, 3.4, Z1), (s - 0.9, -12, Z1), (s + 0.9, -12, Z1)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)

    def house(x0, x1, z0, z1, y0, eave, ridge, rows, along="x", step=4.2, m=white, gables=True, foot=None, hip=0.0):
        block(k, m, x0, x1, z0, z1, eave, y0 if foot is None else foot)
        lap = 0.0 if gables else 0.5
        if along == "x":
            slated(k, slate, x0 + 0.5 - lap, x1 - 0.5 + lap, z0 - 0.4, z1 + 0.4, eave + 0.2, ridge, hip)
        else:
            slated(k, slate, x0 - 0.4, x1 + 0.4, z0 + 0.5 - lap, z1 - 0.5 + lap, eave + 0.2, ridge, hip, "z")
        for name, F, half in onto(x0, x1, z0, z1):
            frieze(F, half, eave - 0.3, 0.3)
            end = (abs(F(0, 0, 1)[0] - F(0, 0, 0)[0]) > 0.5) == (along == "x")
            for y, h, n in rows:
                for s in spread(-half + 1.4, half - 1.4, step):
                    twin(F, s, y, h, 0.46, 0, n)
            if gables and end:
                k.poly(m, F(-half - 0.2, eave, 0), F(half + 0.2, eave, 0), F(half + 0.2, eave + 1.2, 0), F(0, ridge + 1.3, 0), F(-half - 0.2, eave + 1.2, 0))
                k.poly(m, F(-half - 0.2, eave, -0.7), F(half + 0.2, eave, -0.7), F(half + 0.2, eave + 1.2, -0.7), F(0, ridge + 1.3, -0.7), F(-half - 0.2, eave + 1.2, -0.7))
                for e in (-1, 1):
                    k.pipe(trim, [F(e * (half + 0.3), eave + 1.1, -0.35), F(0, ridge + 1.4, -0.35)], 0.45, 4)
                twin(F, 0, eave + 0.9, 2.0, 0.42, 0, 2)

    # --- the Knights' House and its gallery along the north, the Bower on the south
    house(-35, -8, -21.4, -13, 0, 17.4, 23.2, ((2.0, 2.0, 2), (7.6, 2.2, 2), (12.6, 2.4, 3)), foot=-8)
    house(-28.6, -20.6, -22.4, -12.4, 0, 19.6, 25.6, ((2.0, 2.0, 2), (7.6, 2.2, 2), (13.4, 2.8, 3)), "z", foot=-8)
    house(-39, 8, -13, -9.2, 0, 13.0, 15.6, ((8.4, 2.6, 3),), gables=False, foot=-6, step=4.8)
    house(-27, -13, 8.6, 20.4, 0, 17.0, 23.0, ((2.0, 2.0, 2), (8.0, 2.2, 2), (12.6, 2.4, 2)), foot=-10, step=3.6)
    house(-36, -26, 9.0, 17.0, 0, 15.0, 19.6, ((2.4, 2.2, 2), (9.0, 2.6, 2)), foot=-10, step=3.4)
    x, z = -26.0, 20.6
    round_tower(k, white, x, z, 1.9, -10, 21.4, 14)
    for i, y in enumerate((3, 9.4, 16.8)):
        for a in (0.12, 0.25, 0.4):
            bowed(k, glass, None, around(TAU * a, 1.92, 0, x, z), 0, y, y + 1.9, 0.36, 0.1, False, 5)
    k.turned(trim, [(1.9, 21.0), (2.3, 21.4), (2.3, 21.9)], 14, (x, 0, z), angle=30)
    spire(k, slate, gold, x, z, 2.1, 21.9, 28.6, 12)
    # (The south side's tall foot: rough courses, an arch cut into it.)
    F = facing(-22, 21.0, 0, 1)
    k.arch(base, F, -15, 10, -20, 1.0, -6, 2.4, -7, -18, 3.0, 8, (0.5, 0.15), dark)

    # --- the Square Tower, 45 m, its gallery on tall corbelled arches and a round top
    x0, x1, z0, z1 = 7.0, 15.4, -17.4, -9.0
    block(k, white, x0, x1, z0, z1, 32.0, -6)
    xm, zm = (x0 + x1) / 2, (z0 + z1) / 2
    for name, F, half in onto(x0, x1, z0, z1):
        for y in (12.6, 21.4):
            k.box(trim, (2 * half + 0.4, 0.35, 0.4), (0, y, 0.1), F)
        for y in (4.6, 9.0, 14.6, 18.2, 23.4):
            for s in (-1.7, 1.7):
                bowed(k, glass, trim, F, s, y, y + 1.7, 0.34, 0.2, False, 5)
        G = off(F, 1.3)
        w = half + 1.3
        for i in range(4):
            a, b = mix(-w, w, i / 4), mix(-w, w, (i + 1) / 4)
            k.arch(white, G, a, b, 26.6, 32.8, (a + b) / 2, 0.95, 29.4, 26.6, 1.3, 7)
            k.add(white, [G(a, 26.6, 0), G(a + 0.32, 26.6, 0), G(a + 0.32, 24.2, -1.3), G(a, 24.2, -1.3), G(a, 26.6, -1.3), G(a + 0.32, 26.6, -1.3)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
            k.add(white, [G(b, 26.6, 0), G(b - 0.32, 26.6, 0), G(b - 0.32, 24.2, -1.3), G(b, 24.2, -1.3), G(b, 26.6, -1.3), G(b - 0.32, 26.6, -1.3)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
        k.cornice(trim, G, -w - 0.2, w + 0.2, [(0, 32.8), (0.3, 33.1), (0.3, 33.6), (0, 33.7)], False)
        k.box(white, (2 * w, 1.1, 0.5), (0, 33.6, -0.25), G)
    k.poly(court, *[(xm + p * 5.4, 33.7, zm + q * 5.4) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    round_tower(k, white, xm, zm, 3.4, 33.6, 39.6)
    for i in range(8):
        bowed(k, glass, None, around(TAU * i / 8 + 0.2, 3.42, 0, xm, zm), 0, 35.4, 37.6, 0.42, 0.1, False, 5)
    fl = crown(k, white, dark, xm, zm, 3.4, 40.4, 1.0, 2.0, 12)
    k.turned(slate, [(3.7, fl + 0.4), (0.05, fl + 3.4)], 16, (xm, 0, zm), angle=40)

    # --- the lower court's walls, and the red gatehouse between its round towers
    for (a, b) in (((15, -15), (34, -15)), ((8, 19), (33, 20))):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        e = -1 if a[1] < 0 else 1
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, e)
        k.box(white, (long, 17.0, 1.6), (0, -8, -0.8), F)
        for s in spread(-long / 2, long / 2, 4.4):
            k.box(trim, (0.7, 16.0, 0.3), (s, -8, 0.1), F)
            k.poly(dark, F(s + 2.0, 3.0, 0.06), F(s + 2.4, 3.0, 0.06), F(s + 2.4, 5.0, 0.06), F(s + 2.0, 5.0, 0.06))
        battled(k, trim, F, long / 2, 9.0)
    X0, X1 = 33.6, 41.6
    for z0, z1, eave in ((-15, -5.6, 11.6), (-5.6, 8.4, 14.2), (8.4, 19, 11.6)):
        block(k, red, X0, X1, z0, z1, eave, -10)
        mid = eave > 12
        k.poly(slate, (X0 + 0.6, eave - 0.1, z0), (X1 - 0.6, eave - 0.1, z0), (X1 - 0.6, eave - 0.1, z1), (X0 + 0.6, eave - 0.1, z1))
        for e in (1, -1):
            F, half = facing(X1 if e > 0 else X0, (z0 + z1) / 2, e, 0), (z1 - z0) / 2
            k.box(sand, (2 * half + 0.2, 1.4, 0.5), (0, -0.6, 0.1), F)
            for y in (6.2, eave - 1.2):
                k.box(sand, (2 * half, 0.4, 0.4), (0, y, 0.1), F)
            for s in ((-half + 0.4, half - 0.4)):
                for y in range(0, int(eave) - 1):
                    k.box(sand, (1.1 if y % 2 else 0.7, 0.62, 0.3), (s, y + 0.1, 0.06), F)
            if not mid:
                for s in spread(-half + 1.2, half - 1.2, 3.6):
                    twin(F, s, 7.2, 2.3, 0.5)
                    twin(F, s, 2.0, 1.7, 0.4)
                battled(k, sand, F, half, eave, 0.8, 1.2, 0.8, 0.6)
    for e in (1, -1):
        F = facing(X1 if e > 0 else X0, 1.4, e, 0)
        # The way in, a balcony over it, the stepped gable and its clock.
        k.box(sand, (6.4, 6.6, 1.0), (0, -0.4, 0.2), F)
        bowed(k, dark, sand, off(F, 0.72), 0, -0.4, 5.0, 1.8, 0.4, False, 12)
        k.box(sand, (5.6, 0.5, 1.6), (0, 6.6, 0.8), F)
        k.box(sand, (5.6, 1.1, 0.3), (0, 7.1, 1.5), F)
        for s in (-1.9, 1.9):
            twin(F, s, 8.0, 2.8, 0.55)
        for s in (-5.4, 5.4):
            twin(F, s, 8.0, 2.4, 0.5)
            twin(F, s, 2.0, 1.8, 0.4)
        for i in range(7):
            w = 6.9 * (1 - i / 7) + 0.6
            k.box(red, (2 * w - 0.3, 1.35, 0.9), (0, 14.2 + i * 1.3, -0.45), F)
            for q in (-1, 1):
                k.box(sand, (1.5, 0.45, 1.2), (q * (w - 0.6), 14.2 + (i + 1) * 1.3 - 0.1, -0.45), F)
                k.box(sand, (0.5, 1.3, 1.0), (q * (w - 0.2), 14.2 + i * 1.3, -0.42), F)
        clockface(k, trim, gold, dark, F, 18.0, 1.0, 0.06)
        twin(F, 0, 14.8, 1.7, 0.42, 0, 3)
        for s in (-7.0, 7.0):      # little stone turrets on brackets
            q = F(s, 0, 0.1)
            k.turned(sand, [(0.1, 8.6), (0.9, 10.2), (0.9, 15.4), (1.15, 15.8), (1.15, 16.5)], 8, (q[0], 0, q[2]), angle=30)
            k.turned(slate, [(1.0, 16.4), (0.04, 18.6)], 8, (q[0], 0, q[2]), angle=20)
    slated(k, slate, X0 + 0.5, X1 - 0.5, -5.8, 8.6, 14.1, 22.6)
    for z in (-15.6, 20.0):
        x = 40.6
        k.turned(sand, [(3.1, -12), (2.8, -3), (2.7, 2.4)], 18, (x, 0, z), angle=40)
        k.turned(white, [(2.7, 2.4), (2.6, 15.4)], 18, (x, 0, z), angle=40)
        for y in (2.4, 8.2, 13.0):
            k.turned(trim, [(2.62, y - 0.1), (2.9, y), (2.9, y + 0.36), (2.62, y + 0.5)], 18, (x, 0, z), angle=30)
        for i, y in enumerate((4.4, 9.8)):
            for a in range(5):
                bowed(k, glass, None, around(TAU * a / 5 + i, 2.68, 0, x, z), 0, y, y + 1.8, 0.34, 0.1, False, 5)
        fl = crown(k, white, dark, x, z, 2.6, 16.2, 0.8, 1.6, 10)
        k.turned(slate, [(2.6, fl + 0.5), (0.05, fl + 3.6)], 12, (x, 0, z), angle=30)
    return k.node("neuschwanstein", 6.0, 0.55, 14, broad=True)


# ------------------------------------------------------------------------ Mont Saint-Michel
MOUNT_HOUSES = [(-106.7, 63, 5.9, 5.9, 90), (-78.2, 70.7, 5.8, 4.9, 29), (-68.9, 91.2, 38.272, 20, 47), (-65.3, 82.9, 7.6, 6.4, 135), (5, 119.4, 7, 6.3, 94), (27.6, 57.4, 17, 8.6, 152), (34, 120.2, 15.548, 6.72, 170), (38.9, 108.5, 20.7, 12, 0), (53.8, 89.3, 20.8, 8.8, 161), (54.4, 116.8, 9.1, 7.9, 71), (58.4, 105.1, 18.6, 12.5, 163), (63.2, -26.2, 19.32, 5.92, 73), (67.4, -10.1, 12.5, 6.1, 74), (71.4, 102.1, 10.764, 8.32, 66), (73.1, 66, 15.8, 7.3, 134), (74.4, 5.3, 17.112, 12.48, 99), (75, 40.1, 6.6, 4.7, 125), (77.7, 53.7, 14.6, 12.2, 113), (78.4, -2, 8.7, 5.3, 93), (78.9, 35.4, 7.268, 5.04, 18), (79.3, 17.3, 12.788, 6.48, 177), (81.6, -60.2, 21.5, 10.3, 53), (82.3, 90.7, 23.368, 9.68, 52), (83.2, 99.8, 8.5, 8.2, 156), (84.3, 42.4, 9.108, 7.28, 117), (88.7, 35.3, 6.7, 5.9, 27), (89, 86.9, 16.376, 5.6, 45), (91.1, -50.9, 9.66, 8.08, 129), (93.1, 81.4, 17.4, 7.3, 43), (94.8, 52.1, 14.2, 4.7, 123), (98.4, 77.3, 11.7, 7.2, 37), (99.1, -46.1, 8.832, 7.04, 147), (101.6, 73, 9.9, 3.5, 37), (101.8, 68.9, 11.96, 2.88, 36), (102, 97.6, 7.912, 4.08, 47), (102.7, 64.3, 13.5, 7.6, 25), (104.6, -40.2, 13.8, 7.6, 158), (105.4, 54.4, 13.248, 9.36, 25), (106, 57.8, 10.5, 6.2, 24), (106.1, -33.6, 11.1, 6.5, 159), (106.3, 89.3, 12.3, 7.3, 122), (108.6, 46.5, 13, 5.7, 23), (108.8, -27.1, 10.6, 7.7, 159), (109.4, 10.8, 14.9, 8.3, 84), (109.8, 36.3, 12.144, 5.04, 8), (110.4, 20.5, 9.4, 5.5, 1), (110.4, 41.2, 12.6, 5.8, 22), (110.5, 30.4, 12.3, 5.8, 7), (110.5, 25.5, 10.2, 4.8, 2), (111.6, -19.8, 8.8, 8.2, 73), (112.9, 81.7, 12.2, 8.1, 26), (116.1, 76.1, 14.8, 4.9, 25), (117.8, 71.5, 16, 5.2, 24), (118.5, 59.7, 8.832, 4.48, 22), (120.6, 64.9, 15.364, 7.6, 25), (121.5, -18, 8, 5.1, 172), (121.6, 22.5, 9.8, 6.3, 0), (122.3, 12.8, 13.8, 11.7, 89), (123.3, 45.2, 13.4, 11.3, 108), (124.4, -11.4, 22.9, 10.4, 174), (125, 0.7, 22.9, 16.2, 0), (125.5, 52.1, 16.192, 10.8, 21), (127.4, 35.2, 17.1, 7.7, 7), (127.6, 25.2, 17.756, 9.76, 7), (129.2, -20.8, 8.3, 8.1, 170), (131.5, 44.2, 7.7, 7.2, 13), (132.9, 11.8, 6.532, 4.72, 0)]


def mont_saint_michel():
    # x east, z south, 0 the sands at its foot: the rock with its woods, the ramparts and their towers, the village street winding up, the abbey on top, 151 m to the archangel.
    k = Kit()
    stone, old, pale = mat("ms_stone", 0xB7A582, 0.95), mat("ms_old", 0x9A8A6C, 0.97), mat("ms_pale", 0xC9BA9A, 0.94)
    slate, lichen, copper = mat("ms_slate", 0x59636E, 0.75, 0.05), mat("ms_lichen", 0x8A8260, 0.95), mat("ms_copper", 0x5B7469, 0.7, 0.2)
    rock, crag, turf, soil = mat("ms_rock", 0x8D8370, 0.98), mat("ms_crag", 0x6F6858, 0.98), mat("ms_turf", 0x66713F, 1.0), mat("ms_soil", 0xA3967A, 0.98)
    glass, sash, gold = mat("ms_glass", 0x2B2F33, 0.35, 0.2), mat("ms_sash", 0xD8D0BC, 0.85), mat("ms_gold", 0xE0B24A, 0.3, 0.6)
    red, plaster, wood = mat("ms_red", 0x7E3A30, 0.9), mat("ms_plaster", 0xD5C8AC, 0.93), mat("ms_wood", 0x5A4636, 0.9)
    leaf = [mat("ms_leaf%d" % i, c, 1.0) for i, c in enumerate((0x4C5F2E, 0x5E6E35, 0x3E5330, 0x7C7436))]
    rnd = random.Random(29)

    # The rock by bearing ( degrees from east round by the south ): where the abbey's walls stand on it and how high, where the shore is and the ground just inside it.
    RING = [(0, 62, 44, 143, 7), (17, 62, 46, 145, 7), (38, 60, 46, 148, 7), (50, 56, 48, 138, 7), (60, 50, 50, 132, 7), (75, 46, 52, 124, 6), (90, 45, 52, 117, 5), (105, 46, 52, 108, 3), (120, 50, 52, 106, 3), (133, 56, 51, 118, 3), (150, 64, 50, 126, 3),
            (165, 68, 50, 112, 2), (180, 70, 48, 108, 1), (199, 66, 46, 134, 1), (212, 60, 44, 108, 0), (240, 52, 38, 98, 0), (270, 47, 34, 96, 0), (292, 50, 34, 104, 0), (313, 56, 36, 106, 17), (330, 60, 38, 121, 10), (344, 62, 42, 137, 8), (360, 62, 44, 143, 7)]

    def at(a):
        a %= 360
        for p, q in zip(RING, RING[1:]):
            if p[0] <= a <= q[0]:
                return [mix(p[i], q[i], ease((a - p[0]) / (q[0] - p[0]))) for i in range(1, 5)]

    def ground(x, z):
        a, r = math.degrees(math.atan2(z, x)) % 360, math.hypot(x, z)
        r0, y0, r1, y1 = at(a)
        t = clamp((r - r0) / (r1 - r0))
        village = clamp(1 - abs(((a + 30) % 360) - 75) / 75) ** 0.5      # (the south and east sides, terraced; the others fall away steeply)
        return mix(y0, y1, mix(t ** 1.25, t ** 0.72, village)) if r > r0 else mix(y0 + 12, y0, r / r0)

    n, rows = 96, []
    for i in range(15):
        row = []
        for j in range(n):
            a = 360 * j / n
            r0, y0, r1, y1 = at(a)
            r = mix(r0 * 0.6, r1, i / 14)
            wild = 0 if i in (0, 14) else (2.4 if 100 < a < 330 else 0.8)
            x, z = math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r
            row.append((x + rnd.uniform(-wild, wild) * 0.7, ground(x, z) + rnd.uniform(-wild, wild), z + rnd.uniform(-wild, wild) * 0.7))
        rows.append(row)
    rows.append([(x * 1.02, -5, z * 1.02) for x, y, z in rows[-1]])
    for i in range(len(rows) - 1):
        for j in range(n):
            q, a = (j + 1) % n, 360 * j / n
            steep = abs(rows[i][j][1] - rows[i + 1][j][1]) / max(0.5, math.dist(rows[i][j][::2], rows[i + 1][j][::2]))
            village = a < 98 or a > 325
            bare = 104 < a < 170 and i > 5 or i > 11
            patch = math.sin(a * 0.11 + i * 0.9) + math.sin(a * 0.23 - i * 0.6 + 2) * 0.8      # (gardens on the upper slope, the village's yards below)
            m = (turf if patch > (-0.5 if i < 8 and a < 100 else 0.75) else soil) if village else (rock if bare or steep > 1.5 else turf) if rnd.random() < 0.84 else crag
            k.add(m, [rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]], [(0, 1, 2), (0, 2, 3)], 25)
    # Loose rocks at the west and north shore.
    for i in range(70):
        a = math.radians(rnd.uniform(98, 330))
        r = at(math.degrees(a))[2] * rnd.uniform(0.86, 1.05)
        s = rnd.uniform(1.4, 4.6)
        k.ball((rock, crag)[i % 2], s, (math.cos(a) * r, max(-0.5, ground(math.cos(a) * r, math.sin(a) * r)) + s * 0.1, math.sin(a) * r), (1, rnd.uniform(0.5, 1.0), rnd.uniform(0.7, 1.2)), 6, 4, 20)

    def tree(x, z, s, m=None):
        y = ground(x, z)
        m = m or leaf[rnd.choice((0, 0, 1, 1, 2, 3))]
        k.pipe(wood, [(x, y - 1, z), (x, y + s * 0.9, z)], s * 0.09, 4, caps=False)
        for i in range(2 if s > 6.4 else 1):      # (a lumpy ball or two of leaves)
            q = s * rnd.uniform(0.5, 0.72)
            cx, cy, cz = x + rnd.uniform(-0.35, 0.35) * s, y + s * (0.85 + 0.42 * i), z + rnd.uniform(-0.35, 0.35) * s
            lump = [[q * rnd.uniform(0.78, 1.16) for _ in range(6)] for _ in range(5)]
            k.grid(m, [[(cx + math.sin(math.pi * a / 4) * math.cos(TAU * (b + a / 2) / 6) * lump[a][b], cy + math.cos(math.pi * a / 4) * lump[a][0 if a in (0, 4) else b] * 0.86, cz + math.sin(math.pi * a / 4) * math.sin(TAU * (b + a / 2) / 6) * lump[a][b]) for b in range(6)] for a in range(5)], True, 40)

    # --- the ramparts: from the gate east and round to the north tower, then up to the abbey
    WALL = [(-16, 117, 9.6), (5, 121, 10.4), (34, 125, 10.6), (62, 122, 10.8), (94, 113, 11), (120, 96, 11.4), (137, 66, 11.4), (145, 34, 11.6), (146, 8, 11.4), (143, -14, 11.6), (134, -40, 14), (112, -60, 20), (80, -77, 29), (66, -52, 37), (56, -26, 46)]
    for (x0, z0, y0), (x1, z1, y1) in zip(WALL, WALL[1:]):
        long = math.hypot(x1 - x0, z1 - z0)
        ax, az = (z0 - z1) / long * -1, (x0 - x1) / long
        if ax * (x0 + x1) + az * (z0 + z1) < 0:
            ax, az = -ax, -az
        F = facing((x0 + x1) / 2, (z0 + z1) / 2, ax, az)
        flip = 1 if math.dist(F(long / 2, 0)[::2], (x1, z1)) < 1 else -1
        P = lambda s, y, d=0.0, F=F, flip=flip: F(s * flip, y, d)  # noqa: E731
        h = long / 2
        low0, low1 = (min(-4, y0 - 14) if y0 < 13 else y0 - 14), (min(-4, y1 - 14) if y1 < 13 else y1 - 14)
        cut = max(1, round(long / 6))
        k.grid(pale, [[P(mix(-h, h, i / cut), mix(low0, low1, i / cut), 1.4) for i in range(cut + 1)], [P(mix(-h, h, i / cut), mix(y0, y1, i / cut) - 2.4, 0.0) for i in range(cut + 1)]])
        k.grid(pale, [[P(mix(-h, h, i / cut), mix(y0, y1, i / cut) + dy, d) for i in range(cut + 1)] for dy, d in ((-1.5, 0.7), (1.0, 0.7), (1.0, 0.2), (-0.4, 0.2), (-0.4, -3.2), (-6, -3.2))])
        for s in spread(-h, h, 2.4):      # its row of corbels
            t = (s + h) / long
            k.box(old, (0.5, 1.0, 0.75), (s * flip, mix(y0, y1, t) - 2.4, 0.33), F)

    def drum(x, z, r, high, roof=0.0, foot=-4, m=pale, mach=True):
        k.turned(m, [(r + 0.9, foot), (r, min(high - 4, foot + 8)), (r, high - 2.4)], 18, (x, 0, z), angle=40)
        if mach:
            k.turned(m, [(r, high - 2.4), (r + 0.8, high - 1.4), (r + 0.8, high + 1.0), (r + 0.3, high + 1.0), (r + 0.3, high - 0.3), (0.02, high - 0.3)], 18, (x, 0, z), angle=25)
            for i in range(12):
                k.box(old, (0.6, 1.0, 0.8), (0, high - 2.4, 0.3), around(TAU * i / 12, r, 0, x, z))
        if roof:
            k.turned(slate, [(r + 0.9, high + 0.8), (0.05, high + 0.8 + roof)], 14, (x, 0, z), angle=30)
        for i in range(5):
            G = around(TAU * i / 5 + 0.4, r + 0.12, 0, x, z)
            k.poly(glass, G(-0.25, high - 6, 0), G(0.25, high - 6, 0), G(0.25, high - 4.8, 0), G(-0.25, high - 4.8, 0))
    drum(120.4, 93.1, 6.6, 12.4)
    drum(142.2, 33.4, 6.6, 13)
    drum(140, -12.8, 5.2, 12.8)
    drum(134.8, -38.9, 9.4, 15)
    drum(77.7, -77.9, 6.2, 32, 0, 10)
    drum(68.5, 121, 4.4, 12.6, 4.4)
    drum(-107.6, 63.2, 8.4, 10.6)
    drum(-106.7, 63, 2.7, 15, 3.6, 8)
    drum(5, 121.5, 4.0, 12.0, 0)
    # (The gate: a square tower with an arch, and the outer yard before it.)
    block(k, pale, 20, 30, 106, 116, 14, -2)
    slated(k, slate, 19.6, 30.4, 105.6, 116.4, 14, 19, 2.4)
    F = facing(-8, 119.6, -0.25, 0.97)
    bowed(k, glass, old, off(F, 0.3), 0, 0, 5.4, 1.7, 0.4, False, 10)

    # --- the village: a house on each of the map's, steep slates, dormers, chimneys; a few half-timbered
    def house(x, z, along, across, turn, i):
        mark = k.mark()
        y = min(ground(x + p * across * 0.4, z + q * across * 0.4) for p in (-1, 1) for q in (-1, 1))
        a, b = along / 2, across / 2
        high = y + (6.2 if across < 7 else 8.4) + (i * 7 % 5) * 0.5
        rise = min(6.4, b * 1.3)
        m = (stone, pale, stone, plaster, old)[i * 3 % 5]
        block(k, m, -a, a, -b, b, high, y - 7)
        r = (slate, slate, slate, lichen)[i % 4]
        slated(k, r, -a - 0.2, a + 0.2, -b - 0.4, b + 0.4, high, high + rise)
        for e in (-1, 1):
            k.poly(m, (e * a, high, -b), (e * a, high, b), (e * a, high + rise, 0))
        k.box(old, (1.0, 2.6, 0.8), ((a - 0.9) * (1 if i % 2 else -1), high + rise - 1.4, 0))
        for ax, az, half, far in ((0, 1, a, b), (0, -1, a, b), (1, 0, b, a), (-1, 0, b, a)):
            F = facing(ax * far, az * far, ax, az)
            for yy in ((y + 1.2, y + 4.4) if high - y < 8 else (y + 1.2, y + 4.2, y + 7.0)):
                if yy + 1.6 < high:
                    for s in spread(-half + 0.9, half - 0.9, 2.9):
                        for q, w0, h0, d in ((sash, 0.62, 0.86, 0.05), (glass, 0.44, 0.67, 0.1)):
                            k.poly(q, F(s - w0, yy + 0.85 - h0, d), F(s + w0, yy + 0.85 - h0, d), F(s + w0, yy + 0.85 + h0, d), F(s - w0, yy + 0.85 + h0, d))
            if az and along > 8:
                for s in spread(-half + 1.2, half - 1.2, 4.4):
                    t = 0.3
                    k.box(m, (1.3, 1.7, 1.8), (s, high + rise * t - 0.7, -b * t - 0.5), F)
                    k.poly(glass, F(s - 0.4, high + rise * t - 0.3, -b * t + 0.42), F(s + 0.4, high + rise * t - 0.3, -b * t + 0.42), F(s + 0.4, high + rise * t + 0.7, -b * t + 0.42), F(s - 0.4, high + rise * t + 0.7, -b * t + 0.42))
                    k.add(r, [F(s - 0.85, high + rise * t + 0.95, -b * t + 0.6), F(s + 0.85, high + rise * t + 0.95, -b * t + 0.6), F(s, high + rise * t + 2.0, -b * t + 0.5), F(s, high + rise * t + 2.0, -b * t - 2.2)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 20)
        if i % 9 == 4:      # timbers on its street front
            F = facing(0, b, 0, 1)
            k.box(plaster, (along - 0.2, high - y - 3.4, 0.12), (0, y + 3.2, 0.02), F)
            for s in spread(-a, a, 1.3):
                k.box(red, (0.2, high - y - 3.4, 0.12), (s, y + 3.2, 0.12), F)
            for yy in (y + 3.2, high - 0.4):
                k.box(red, (along, 0.26, 0.2), (0, yy, 0.12), F)
        placed(k, mark, x, z, turn)
    for i, (x, z, along, across, turn) in enumerate(MOUNT_HOUSES):
        house(x, z, along, across, turn, i)
    # The parish church, and St Aubert's chapel alone on its rock.
    mark = k.mark()
    y = ground(99, -2) - 1
    block(k, stone, -12, 9, -5, 5, y + 9, y - 8)
    slated(k, slate, -12.3, 9.3, -5.4, 5.4, y + 9, y + 15.4)
    for e in (-12, 9):
        k.poly(stone, (e, y + 9, -5), (e, y + 9, 5), (e, y + 15.4, 0))
    block(k, stone, -11.6, -6.4, -8.4, -3.6, y + 14, y - 8)
    slated(k, slate, -11.9, -6.1, -8.7, -3.3, y + 14, y + 20.4)
    for s in (-4, 0, 4, 7):
        for e in (-1, 1):
            bowed(k, glass, None, facing(s, e * 5, 0, e), 0, y + 3, y + 6.8, 0.7, 0.1, False, 5)
    placed(k, mark, 99.3, -1.6, 27)
    mark = k.mark()
    k.ball(rock, 9.5, (0, 0, 0), (1.15, 0.72, 1.0), 9, 6, 20)
    block(k, stone, -3.8, 3.8, -2.7, 2.7, 10.2, 3)
    slated(k, slate, -4, 4, -3, 3, 10.2, 13.6)
    for e in (-3.8, 3.8):
        k.poly(stone, (e, 10.2, -2.7), (e, 10.2, 2.7), (e, 13.6, 0))
    bowed(k, glass, None, facing(0, 2.7, 0, 1), 0, 7, 9.2, 0.45, 0.1, False, 5)
    placed(k, mark, -127, -44.7, 47)

    # --- the abbey. FLOOR: the church's own. Everything under it is walls and buttresses down to the rock.
    FLOOR = 74.0

    def hall(x, z, along, across, turn, top, ridge, foot, rows=(), step=4.6, butt=0.0, m=stone, roof=slate, hip=2.5, w=0.55, parapet=False, along_only=False):
        """One of its great blocks: buttresses between tall lights, a slate roof or a parapet."""
        mark = k.mark()
        a, b = along / 2, across / 2
        for name, F, half in onto(-a, a, -b, b):
            cut = max(2, round(half / 5))
            k.grid(m, [[F(mix(-half, half, i / cut), yy, 0) for i in range(cut + 1)] for yy in (foot, mix(foot, top, 0.35), mix(foot, top, 0.7), top)])
            spots = spread(-half, half, step)
            gap = 2 * half / len(spots)
            for yy, h in rows:
                for s in spots:
                    if along_only and half < 9:
                        continue
                    bowed(k, glass, m if h > 3 else None, F, s, yy, yy + h, w, 0.22, h > 3, 6)
            if butt:
                for i in range(len(spots) + 1):
                    s = -half + i * gap
                    k.add(m, [F(s - 0.7, foot, butt * 1.5), F(s + 0.7, foot, butt * 1.5), F(s + 0.7, mix(foot, top, 0.6), butt), F(s - 0.7, mix(foot, top, 0.6), butt), F(s + 0.6, top - 1.6, 0.1), F(s - 0.6, top - 1.6, 0.1),
                              F(s - 0.7, foot, -0.2), F(s + 0.7, foot, -0.2), F(s + 0.7, mix(foot, top, 0.6), -0.2), F(s - 0.7, mix(foot, top, 0.6), -0.2)], [(0, 1, 2, 3), (3, 2, 4, 5), (1, 7, 8, 2), (6, 0, 3, 9), (2, 8, 4), (9, 3, 5)], 20)
            k.cornice(m, F, -half - 0.3, half + 0.3, [(0, top - 0.9), (0.4, top - 0.5), (0.4, top), (0, top + 0.1)], False)
            if parapet:
                k.box(m, (2 * half + 0.6, 1.2, 0.5), (0, top, -0.1), F)
        if parapet:
            k.poly(soil, *[(p * a, top + 0.1, q * b) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        else:
            slated(k, roof, -a - 0.4, a + 0.4, -b - 0.4, b + 0.4, top + 0.1, ridge, hip)
            if hip < 0.5:
                for e in (-1, 1):
                    k.poly(m, (e * a, top, -b), (e * a, top, b), (e * a, ridge - 0.2, 0))
        placed(k, mark, x, z, turn)

    # The south: the abbots' lodgings, a cliff of wall with rows of windows; the west, the old infirmary's arches and the terrace.
    hall(17, 31.4, 45.5, 13.5, 153, 84.4, 88.4, 44, ((58, 2.0), (64.5, 2.2), (71.5, 2.4), (78.6, 2.4)), 4.4, 1.2)
    hall(33, 20, 13, 17, 153, 86, 90.4, 44, ((60, 2.0), (68, 3.4), (76.6, 4.2)), 4.2, 1.0)
    hall(-7, 41, 11, 9, 153, 76, 79.6, 46, ((60, 2.0), (68, 2.2)), 3.8, 0.8)
    hall(-31, 27, 15, 24, 98, 84.6, 89.4, 44, ((58, 2.0), (66, 2.4), (76.5, 2.0)), 5, 1.0, hip=0.2)
    hall(-20, 25, 14, 12, 98, 78.6, 0, 44, ((62, 5.0),), 6, 1.2, parapet=True, w=1.5)
    hall(-49, 27, 22, 26, 98, 76.4, 0, 40, ((52, 3.0), (66, 4.0)), 5.4, 1.4, parapet=True, w=0.95, m=old)
    hall(-44, 6, 34, 30, 98, FLOOR, 0, 38, ((54, 2.4),), 6.4, 1.8, parapet=True, m=old)
    hall(-60, 14, 12, 26, 98, 66, 0, 38, ((50, 3.0),), 6.4, 2.2, parapet=True, m=old, w=0.9)
    # (The slide where a great wheel hauled the stores up.)
    F = facing(-18, 38, 0.2, 0.98)
    k.add(pale, [F(-1.6, 74, -3), F(1.6, 74, -3), F(1.6, 38, 17), F(-1.6, 38, 17), F(-1.6, 38, -3), F(1.6, 38, -3)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
    # The north: the Marvel, two halls three storeys high side by side, buttresses all the way up; the cloister on top of the one, the refectory's long roof on the other.
    hall(23, -28.6, 42, 16.5, 162, 82.4, 91.6, 26, ((44, 3.2), (55, 5.0), (69, 9.0)), 4.4, 2.2, hip=0.2)
    hall(-16, -16.4, 38, 22, 165, FLOOR - 1.5, 0, 26, ((44, 3.2), (57, 5.6)), 5.4, 2.2, parapet=True)
    hall(39, -8, 20, 16, 162, 70, 77, 30, ((46, 2.4), (58, 4.4)), 4.4, 1.4)
    hall(5, -11, 24, 18, 165, FLOOR + 0.5, 0, 40, (), 6, 0, parapet=True)
    # The cloister: four lean-to roofs round its garden, twin arches.
    mark = k.mark()
    a, b, y = 14.2, 10.6, FLOOR - 1.4
    k.poly(turf, *[(p * (a - 4), y + 0.1, q * (b - 4)) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    out_, in_ = [(p * a, y + 5.4, q * b) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(p * (a - 4.2), y + 3.3, q * (b - 4.2)) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    k.grid(slate, [out_, in_], True, 20)
    k.grid(stone, [[(x, y - 2, z) for x, _, z in out_], out_], True, 20)
    for name, F, half in onto(-a + 4.4, a - 4.4, -b + 4.4, b - 4.4):
        G = lambda s, yy, d=0.0, F=F: F(s, yy, -d)  # noqa: E731
        for s in spread(-half, half, 1.6):
            k.column(pale, G, s, 0.2, y, y + 2.2, 0.11, 5)
        k.box(pale, (2 * half, 1.0, 0.5), (0, y + 2.2, 0.1), G)
    placed(k, mark, -14.8, -18.6, 169)
    # The east: the guardroom, the gatehouse's two round towers like mortars stood on end, Perrine's tower.
    hall(43, 0, 20, 12, 3, 66, 73.6, 34, ((50, 2.6), (58.6, 2.6)), 4.0, 1.2)
    hall(37, 11.6, 14, 10, 118, 72, 78, 40, ((56, 2.2), (65, 2.4)), 3.8, 0.8)
    hall(48.9, 7.4, 7, 6.6, 24, 76, 84, 38, ((52, 1.8), (60, 1.8), (69, 2.2)), 3.0, 0, hip=3.3)
    for x, z in ((52.6, -15.6), (50.2, -8.0)):
        k.turned(old, [(2.8, 34), (2.5, 40), (2.5, 62), (2.9, 62.6), (2.9, 64.6), (2.4, 64.6), (2.4, 63.6), (0.02, 63.6)], 14, (x, 0, z), angle=35)
        for i in range(8):
            k.box(old, (1.2, 0.9, 0.45), (0, 64.6, -0.25), around(TAU * i / 8, 2.9, 0, x, z))
    block(k, old, 44, 51.6, -15, -8.6, 61, 34)

    # The church: a plain Norman nave, a transept, the square tower and its spire, a flamboyant choir bristling with pinnacles.
    Z = 9.0
    X0, X1 = -24.0, 0.0
    block(k, stone, X0, X1, Z - 9.6, Z + 9.6, FLOOR + 9.4, FLOOR - 12)
    for e in (-1, 1):
        k.poly(slate, (X0, FLOOR + 9.4, Z + e * 10), (X1, FLOOR + 9.4, Z + e * 10), (X1, FLOOR + 13.2, Z + e * 5.2), (X0, FLOOR + 13.2, Z + e * 5.2))
        F = facing((X0 + X1) / 2, Z + e * 5.2, 0, e)
        G = facing((X0 + X1) / 2, Z + e * 9.6, 0, e)
        for s in spread(-11.6, 11.6, 5.8):
            bowed(k, glass, pale, F, s, FLOOR + 14.2, FLOOR + 17.4, 0.8, 0.2, False, 6)
            bowed(k, glass, pale, G, s, FLOOR + 2.4, FLOOR + 6.4, 0.75, 0.2, False, 6)
        for s in (-11.6, -5.8, 0, 5.8, 11.6):
            k.box(stone, (1.0, 5.6, 0.4), (s, FLOOR + 13, 0.1), F)
            k.box(stone, (1.1, 20, 1.0), (s, FLOOR - 11.4, 0.3), G)
    block(k, stone, X0, X1, Z - 5.2, Z + 5.2, FLOOR + 18.8, FLOOR + 5)
    slated(k, slate, X0 - 0.1, X1, Z - 5.6, Z + 5.6, FLOOR + 18.8, FLOOR + 24.0)
    F = facing(X0 - 0.4, Z, -1, 0)      # (the west front, remade plain in 1780)
    k.box(pale, (20, 11.4, 0.8), (0, FLOOR - 0.6, 0), F)
    k.box(pale, (11.4, 9.4, 0.8), (0, FLOOR + 10.6, 0), F)
    k.poly(pale, F(-6.2, FLOOR + 20, 0.5), F(6.2, FLOOR + 20, 0.5), F(0, FLOOR + 24.6, 0.5))
    k.poly(pale, F(-6.2, FLOOR + 20, -0.4), F(6.2, FLOOR + 20, -0.4), F(0, FLOOR + 24.6, -0.4))
    for y in (FLOOR + 10.4, FLOOR + 19.6):
        k.box(pale, (21 if y < FLOOR + 12 else 12.6, 0.7, 1.7), (0, y, 0), F)
    for s in (-9.4, -5.4, -3.2, 3.2, 5.4, 9.4):
        k.column(pale, F, s, 0.7, FLOOR, FLOOR + 10.4, 0.45, 8)
        if abs(s) < 6:
            k.column(pale, F, s, 0.6, FLOOR + 11.1, FLOOR + 19.6, 0.4, 8)
    bowed(k, glass, pale, off(F, 0.42), 0, FLOOR, FLOOR + 6.2, 1.3, 0.3, False, 8)
    bowed(k, glass, pale, off(F, 0.42), 0, FLOOR + 12, FLOOR + 17.6, 1.2, 0.3, False, 8)
    for s in (-7.4, 7.4):
        k.poly(glass, F(s - 0.7, FLOOR, 0.44), F(s + 0.7, FLOOR, 0.44), F(s + 0.7, FLOOR + 3, 0.44), F(s - 0.7, FLOOR + 3, 0.44))
    # The transept's two arms.
    for e in (-1, 1):
        z0, z1 = sorted((Z + e * 5.2, Z + e * 19.4))
        block(k, stone, 1.0, 12.0, z0, z1, FLOOR + 16.6, FLOOR - 26)
        slated(k, slate, 0.6, 12.4, z0, z1, FLOOR + 16.6, FLOOR + 23.0, 0.0, "z")
        F = facing(6.5, Z + e * 19.45, 0, e)
        k.poly(stone, F(-5.6, FLOOR + 16.6, 0.1), F(5.6, FLOOR + 16.6, 0.1), F(0, FLOOR + 23.6, 0.1))
        ring = [F(math.cos(TAU * i / 14) * 1.7, FLOOR + 14.6 + math.sin(TAU * i / 14) * 1.7, 0.14) for i in range(14)]
        k.poly(glass, *ring)
        k.pipe(pale, ring + ring[:1], 0.2, 4, caps=False)
        for s in (-2.6, 2.6):
            bowed(k, glass, pale, F, s, FLOOR + 3.4, FLOOR + 9.8, 0.85, 0.22, False, 6)
        for s in (-5.2, 5.2):
            k.box(stone, (1.3, 42, 1.3), (s, FLOOR - 26, 0.5), F)
        k.turned(stone, [(1.3, FLOOR), (1.3, FLOOR + 19.4)], 10, F(-6.4, 0, 1.2), angle=30)
        k.turned(slate, [(1.6, FLOOR + 19.4), (0.05, FLOOR + 22.4)], 10, F(-6.4, 0, 1.2), angle=30)
    # The crossing tower: blind arches, then two tall openings a side; its slate pyramid, the copper lantern, the needle, the archangel.
    x, z, T = 6.5, Z, FLOOR + 36.0
    block(k, stone, x - 6.4, x + 6.4, z - 6.4, z + 6.4, T - 13, FLOOR + 10)
    block(k, glass, x - 5.0, x + 5.0, z - 5.0, z + 5.0, T - 1, T - 13)
    for name, F, half in onto(x - 6.4, x + 6.4, z - 6.4, z + 6.4):
        for i in range(2):
            a, b = mix(-half, half, i / 2), mix(-half, half, (i + 1) / 2)
            k.arch(stone, F, a, b, T - 11, T, (a + b) / 2, 1.9, T - 5.2, T - 11, 1.3, 9, (0.5, 0.25))
            k.box(stone, (0.5, 5.4, 0.5), ((a + b) / 2, T - 11, -0.7), F)
            for q in (-1, 1):
                k.arch(stone, off(F, -0.7), (a + b) / 2 + min(q, 0) * 1.9, (a + b) / 2 + max(q, 0) * 1.9, T - 7, T - 3.2, (a + b) / 2 + q * 0.95, 0.7, T - 5.8, T - 7, 0.4, 6)
        for i in range(5):
            bowed(k, old, pale, F, mix(-half, half, (i + 0.5) / 5), T - 19.4, T - 14.2, 0.8, 0.2, False, 6)
        for y in (T - 20.2, T - 12.6, T - 11.4):
            k.box(pale, (2 * half + 0.5, 0.45, 0.5), (0, y, 0.1), F)
        k.cornice(pale, F, -half - 0.6, half + 0.6, [(0, T - 0.6), (0.7, T), (0.7, T + 0.7), (0, T + 0.9)], False)
        for s in (-half + 0.5, half - 0.5):
            k.box(stone, (1.1, 25, 0.5), (s, T - 25, 0.12), F)
        k.box(slate, (1.4, 1.8, 1.4), (0, T + 2.6, -2.2), F)
    sq = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    k.grid(slate, [[(x + p * r, y, z + q * r) for p, q in sq] for r, y in ((7.2, T + 0.7), (5.4, T + 3.4), (3.4, T + 9.0), (2.3, T + 13.0))], True, 20)
    k.turned(copper, [(3.1, T + 12.8), (3.3, T + 13.4), (3.3, T + 14.3), (2.0, T + 14.3), (1.7, T + 19.6), (2.0, T + 20.0), (1.5, T + 20.4), (1.1, T + 24.0), (0.16, T + 36.4)], 8, (x, 0, z), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        for r, y0, y1 in ((3.0, T + 13.4, T + 18.0), (1.9, T + 19.8, T + 23.8)):
            k.turned(copper, [(0.24, y0), (0.2, mix(y0, y1, 0.5)), (0.02, y1)], 4, (x + math.cos(a) * r, 0, z + math.sin(a) * r))
        G = around(TAU * i / 8, 1.84, 0, x, z)
        k.poly(glass, G(-0.4, T + 15, 0.02), G(0.4, T + 15, 0.02), G(0.36, T + 18.4, -0.1), G(-0.36, T + 18.4, -0.1))
    k.turned(gold, [(0.3, T + 36.2), (0.55, T + 36.9), (0.35, T + 38.2), (0.42, T + 39.0), (0.16, T + 39.4), (0.22, T + 39.9), (0.02, T + 40.3)], 6, (x, 0, z), angle=40)
    k.pipe(gold, [(x, T + 38.8, z), (x + 1.0, T + 41.0, z)], 0.07, 4)
    for e in (-1, 1):
        k.add(gold, [(x, T + 39.0, z), (x - 0.5, T + 40.4, z + e * 1.3), (x - 0.3, T + 37.8, z + e * 1.0)], [(0, 1, 2)])
    # The choir: tall lights all round, a steep roof, two rings of flying buttresses, each pier with its spire.
    X2 = 13.0
    plan = [(X2, Z - 6), (23, Z - 6), (28.4, Z - 4.4), (31.4, Z), (28.4, Z + 4.4), (23, Z + 6), (X2, Z + 6)]
    C = FLOOR + 26.0
    k.grid(stone, [[(p, y, q) for p, q in plan] for y in (FLOOR - 6, FLOOR + 8, FLOOR + 17, C)], angle=20)
    k.grid(slate, [[(p, C, mix(Z, q, 1.08)) for p, q in plan], [(min(p, 24.6), C + 6.6, Z) for p, q in plan]], angle=20)
    low = [(X2, Z - 13), (24, Z - 13), (33.6, Z - 9), (37.6, Z), (33.6, Z + 9), (24, Z + 13), (X2, Z + 13)]
    k.grid(stone, [[(p, y, q) for p, q in low] for y in (FLOOR - 30, FLOOR - 10, FLOOR + 11)], angle=20)
    k.grid(slate, [[(p, FLOOR + 11, q) for p, q in low], [(mix(p, a, 0.98), FLOOR + 13.4, mix(q, b, 0.98)) for (p, q), (a, b) in zip(low, plan)]], angle=20)
    for ring, y0, y1, w in ((plan, FLOOR + 15.4, FLOOR + 24.4, 1.15), (low, FLOOR + 2.4, FLOOR + 9.2, 1.1)):
        for a, b in zip(ring, ring[1:]):
            long = math.hypot(b[0] - a[0], b[1] - a[1])
            m2 = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
            F = facing(*m2, nx, nz)
            c = 2 if long > 8 else 1
            for i in range(c):
                s = mix(-long / 2, long / 2, (i + 0.5) / c)
                bowed(k, glass, pale, F, s, y0, y1, w, 0.26, True, 8)
            k.box(pale, (long + 0.6, 1.3, 0.4), (0, y1 + 1.4, 0.1), F)
    piers = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(low, low[1:])] + low[1:-1] + [(X2 + 2, Z - 13), (X2 + 2, Z + 13)]
    for px, pz in piers:
        dx, dz = (px - max(X2, min(px, 23.5))) or 0.0, pz - Z
        l = math.hypot(dx, dz) or 1
        dx, dz = dx / l, dz / l
        F = facing(px, pz, dx, dz)
        for out2, high, r in ((0.6, FLOOR + 22.6, 1.0), (-3.6, FLOOR + 27.4, 0.8)):
            k.box(stone, (1.1 * r + 0.3, high - FLOOR + (30 if out2 > 0 else -9), 1.9 * r), (0, FLOOR - 30 if out2 > 0 else FLOOR + 9, out2), F)
            q = F(0, 0, out2)
            k.turned(pale, [(0.95 * r, high), (0.8 * r, high + 0.5), (0.05, high + 7.4 * r)], 4, (q[0], 0, q[2]), turn=math.pi / 4 + math.atan2(dz, dx), angle=20)
            for g in (-1, 1):
                k.turned(pale, [(0.26, high - 1.4), (0.02, high + 2.0)], 4, F(g * 0.75 * r, 0, out2 + 0.7 * r))
        for y0, y1, d0, d1 in ((FLOOR + 17.0, FLOOR + 21.6, -3.6, -7.6), (FLOOR + 13.6, FLOOR + 17.0, 0.4, -3.6)):
            k.grid(stone, [[F(-0.28, mix(y0, y1, math.sin(t * math.pi / 2)) + e, mix(d0, d1, t)) for t in (0, 0.33, 0.66, 1)] for e in (0, 1.0)], angle=20)
            k.grid(stone, [[F(0.28, mix(y0, y1, math.sin(t * math.pi / 2)) + e, mix(d0, d1, t)) for t in (0, 0.33, 0.66, 1)] for e in (0, 1.0)], angle=20)
            k.grid(pale, [[F(s, mix(y0, y1, math.sin(t * math.pi / 2)) + 1.0, mix(d0, d1, t)) for t in (0, 0.33, 0.66, 1)] for s in (-0.34, 0.34)], angle=20)

    # Terrace walls and woods on its slopes: gardens to the south, a wood on the north and west.
    for r_, a0, a1, high in ((0.24, 62, 128, 3.2), (0.46, 34, 118, 3.0), (0.64, 60, 122, 2.6), (0.4, -36, 26, 2.6)):
        pts = []
        for i in range(17):
            a = mix(a0, a1, i / 16)
            r0, y0, r1, y1 = at(a)
            r = mix(r0, r1, r_)
            pts.append((math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r))
        k.grid(old, [[(x * 1.02, ground(x, z) - 4, z * 1.02) for x, z in pts], [(x * 1.012, ground(x, z) + high * 0.5, z * 1.012) for x, z in pts], [(x, ground(x, z) + high * 0.5, z) for x, z in pts], [(x * 0.99, ground(x, z) - 1, z * 0.99) for x, z in pts]], angle=20)
    for i in range(230):
        a = rnd.uniform(-60, 300) if i < 150 else rnd.uniform(28, 128)
        r0, y0, r1, y1 = at(a)
        wood_ = 178 < a < 300
        t = rnd.uniform(0.06, 0.72) if wood_ else rnd.uniform(0.05, 0.55 if 0 < a < 100 else 0.36)
        r = mix(r0, r1, t)
        x, z = math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r
        if any(abs(x - h[0]) < h[2] * 0.6 + 2 and abs(z - h[1]) < h[2] * 0.6 + 2 for h in MOUNT_HOUSES) or (not wood_ and i < 150 and rnd.random() < 0.35):
            continue
        tree(x, z, rnd.uniform(4.2, 7.4))
    return k.node("mont-saint-michel", 9.0, 0.5, 10, broad=True)


# ------------------------------------------------------------------------ Versailles
def rider(k, m, x, y):
    """A king on a walking horse, facing +x."""
    k.ball(m, 0.62, (x, y + 2.15, 0), (1.9, 1.0, 0.86), 9, 6)
    k.pipe(m, [(x + 0.8, y + 2.4, 0), (x + 1.4, y + 3.1, 0), (x + 1.75, y + 3.7, 0)], [0.5, 0.36, 0.26], 7)
    k.pipe(m, [(x + 1.6, y + 3.75, 0), (x + 2.1, y + 3.35, 0), (x + 2.35, y + 3.1, 0)], [0.26, 0.2, 0.14], 6)
    for dx, dz, up in ((0.9, 0.32, 0.5), (0.8, -0.32, 0), (-0.85, 0.32, 0), (-0.95, -0.32, 0.12)):
        k.pipe(m, [(x + dx, y + 2.0, dz), (x + dx + (0.55 if up > 0.3 else -0.08), y + 1.15 + up * 0.8, dz), (x + dx + 0.06 + up * 0.5, y + up, dz)], [0.28, 0.15, 0.11], 5)
    k.pipe(m, [(x - 1.1, y + 2.5, 0), (x - 1.6, y + 2.2, 0), (x - 1.7, y + 1.2, 0)], [0.12, 0.2, 0.08], 5)
    k.pipe(m, [(x - 0.05, y + 2.7, 0), (x, y + 3.5, 0), (x + 0.02, y + 4.0, 0)], [0.42, 0.44, 0.2], 7)
    k.ball(m, 0.27, (x + 0.05, y + 4.35, 0), segs=7, rings=5)
    k.turned(m, [(0.46, y + 4.5), (0.4, y + 4.58), (0.22, y + 4.62), (0.02, y + 4.85)], 7, (x + 0.05, 0, 0), angle=40)
    for e in (-1, 1):
        k.pipe(m, [(x, y + 2.7, e * 0.4), (x + 0.45, y + 2.0, e * 0.62), (x + 0.4, y + 1.3, e * 0.6)], [0.24, 0.17, 0.12], 5)
    k.pipe(m, [(x, y + 3.8, 0.36), (x + 0.6, y + 3.7, 0.7), (x + 1.15, y + 4.0, 0.8)], [0.17, 0.13, 0.09], 5)
    k.pipe(m, [(x, y + 3.8, -0.36), (x + 0.3, y + 3.2, -0.5), (x + 0.8, y + 3.1, -0.2)], [0.17, 0.13, 0.09], 5)


def versailles():
    # +x looks over the courts to the town; -x is the garden front, 670 m of it with the two wings. 0 is the marble court.
    k = Kit()
    stone, base, trim = mat("vs_stone", 0xDCCDAA, 0.93), mat("vs_base", 0xC9B88F, 0.95), mat("vs_trim", 0xE8DCC0, 0.9)
    brick, slate, lead = mat("vs_brick", 0xA8604A, 0.94), mat("vs_slate", 0x3F4958, 0.7, 0.1), mat("vs_lead", 0x7F8890, 0.75, 0.2)
    glass, bars, gold = mat("vs_glass", 0x39424B, 0.3, 0.25), mat("vs_bars", 0xECE6D6, 0.8), mat("vs_gold", 0xE3B341, 0.28, 0.65)
    iron, marble, bronze = mat("vs_iron", 0x23282B, 0.6, 0.4), mat("vs_marble", 0xB2705E, 0.6), mat("vs_bronze", 0x4F6B5A, 0.6, 0.35)
    rnd = random.Random(5)
    H = 20.0

    def light(F, s, y0, y1, w, d=0.05, t=0.22, frame=None, cross=True, n=4):
        """A tall window under a round head: a flat frame, the glass, its bars. Cheap: there are a thousand."""
        for m, q, e in ((frame or trim, t, d), (glass, 0.0, d + 0.05)):
            r, sp = w + q, y1 - w
            k.poly(m, F(s - r, y0 - (0.1 if q else 0), e), F(s + r, y0 - (0.1 if q else 0), e), *[F(s + r * math.cos(math.pi * i / n), sp + r * math.sin(math.pi * i / n), e) for i in range(n + 1)])
        if cross:
            k.poly(bars, F(s - 0.07, y0, d + 0.08), F(s + 0.07, y0, d + 0.08), F(s + 0.07, y1, d + 0.08), F(s - 0.07, y1, d + 0.08))
            for i in range(1, 3):
                y = mix(y0, y1 - w * 0.4, i / 3)
                k.poly(bars, F(s - w, y, d + 0.08), F(s + w, y, d + 0.08), F(s + w, y + 0.1, d + 0.08), F(s - w, y + 0.1, d + 0.08))

    def oblong(F, s, y, w, h, d=0.05, t=0.2, frame=None):
        for m, q, e in ((frame or trim, t, d), (glass, 0.0, d + 0.05), (bars, None, d + 0.08)):
            a = 0.06 if q is None else w + q
            b = 0 if q is None else q
            k.poly(m, F(s - a, y - b, e), F(s + a, y - b, e), F(s + a, y + h + b, e), F(s - a, y + h + b, e))

    def rail(F, half, y, m=None, urns=6.4, d=0.0, ends=True):
        """A balustrade, a vase or a trophy on every other pier."""
        m = m or trim
        k.box(m, (2 * half, 0.3, 0.5), (0, y, d - 0.25), F)
        k.box(m, (2 * half, 0.26, 0.5), (0, y + 1.25, d - 0.25), F)
        for s in spread(-half, half, 0.62):
            k.poly(m, F(s - 0.16, y + 0.3, d - 0.2), F(s + 0.16, y + 0.3, d - 0.2), F(s + 0.16, y + 1.25, d - 0.2), F(s - 0.16, y + 1.25, d - 0.2))
        for i, s in enumerate(spread(-half, half, urns)):
            k.box(m, (0.9, 1.6, 0.6), (s, y, d - 0.25), F)
            q = F(s, 0, d - 0.25)
            if i % 2:
                k.turned(m, [(0.2, y + 1.6), (0.24, y + 1.9), (0.5, y + 2.6), (0.42, y + 3.0), (0.12, y + 3.2), (0.02, y + 3.7)], 6, (q[0], 0, q[2]), angle=40)
            else:      # (armour, banners)
                k.turned(m, [(0.5, y + 1.6), (0.62, y + 2.4), (0.3, y + 3.1), (0.24, y + 3.5), (0.02, y + 3.9)], 6, (q[0], 0, q[2]), angle=40)
                for e in (-1, 1):
                    k.poly(m, F(s, y + 1.7, d - 0.25), F(s + e * 1.1, y + 2.9, d - 0.25), F(s + e * 0.8, y + 3.3, d - 0.25), F(s, y + 2.4, d - 0.25))

    def strip(F, s, w, y0, y1, d):
        """A flat pier on a wall: its front and its two sides, which are all that show."""
        k.grid(trim, [[F(s - w, y, 0), F(s - w, y, d), F(s + w, y, d), F(s + w, y, 0)] for y in (y0, y1)], angle=20)

    def garden(F, half, step=4.1, order=True):
        """The garden front's bays: an arcade, tall round-headed windows between pilasters, an attic, a balustrade."""
        k.poly(stone, F(-half, -2, 0), F(half, -2, 0), F(half, H, 0), F(-half, H, 0))
        for y in (1.1, 2.4, 3.7, 5.0):      # (the ground floor's joints)
            k.poly(base, F(-half, y, 0.03), F(half, y, 0.03), F(half, y + 0.16, 0.03), F(-half, y + 0.16, 0.03))
        for y, d, h in ((6.2, 0.45, 0.5), (14.2, 0.7, 0.8), (H - 0.7, 0.6, 0.7)):
            k.cornice(trim, F, -half, half, [(0, y - 0.3), (d, y), (d, y + h), (0, y + h + 0.1)], False)
        spots = spread(-half, half, step)
        gap = 2 * half / len(spots)
        for s in spots:
            light(F, s, 0.4, 5.4, 0.95)
            light(F, s, 7.6, 13.4, 1.0)
            oblong(F, s, 16.0, 0.8, 1.9)
        for i in range(len(spots) + 1):
            s = -half + i * gap
            if order:
                strip(F, s, 0.4, 6.9, 13.5, 0.2)
                k.box(trim, (1.1, 0.5, 0.4), (s, 13.5, 0.12), F)
            strip(F, s, 0.35, 15.2, 19.0, 0.16)
        rail(F, half, H)

    def portico(F, half, n):
        """Where the garden front steps out: columns, a statue over each."""
        k.box(stone, (2 * half, 6.6, 2.2), (0, -0.2, 0.9), F)
        for s in spread(-half, half, 2 * half / (n - 1)):
            light(off(F, 2.0), s, 0.4, 5.4, 0.95)
        k.box(trim, (2 * half + 0.6, 0.6, 2.7), (0, 6.2, 1.0), F)
        for i in range(n):
            s = mix(-half + 0.7, half - 0.7, i / (n - 1))
            k.column(trim, F, s, 1.5, 6.8, 14.2, 0.45, 8)
            q = F(s, 0, 1.5)
            k.turned(trim, [(0.4, 15.4), (0.46, 16.4), (0.3, 17.3), (0.34, 17.8), (0.14, 18.0), (0.2, 18.3), (0.02, 18.6)], 6, (q[0], 0, q[2]), angle=50)
        k.box(trim, (2 * half + 0.6, 1.2, 2.7), (0, 14.2, 1.0), F)

    def town(F, half, eave=14.6, step=3.7, floors=2, busts=True, quoins=True):
        """The old château's walls: brick between dressed stone, tall windows, busts on brackets."""
        k.poly(stone, F(-half, -2, 0), F(half, -2, 0), F(half, eave, 0), F(-half, eave, 0))
        spots = spread(-half, half, step)
        gap = 2 * half / len(spots)
        rows = ((0.5, 5.0), (7.4, 5.0), (13.2, 3.0))[:floors]
        for s in spots:
            for i, (y, h) in enumerate(rows):
                light(F, s, y, y + h, 0.85, 0.06, 0.3)
        for i in range(len(spots) + 1):
            s = -half + i * gap
            w = min(gap / 2 - 1.3, 0.62)
            for y, h in rows:
                a, b = max(-half, s - w), min(half, s + w)
                k.poly(brick, F(a, y - 0.2, 0.05), F(b, y - 0.2, 0.05), F(b, y + h + 0.5, 0.05), F(a, y + h + 0.5, 0.05))
                if busts and abs(s) < half - 0.5:
                    k.box(trim, (0.5, 0.3, 0.5), (s, y + 1.9, 0.25), F)
                    k.box(marble if i % 2 else trim, (0.46, 0.9, 0.36), (s, y + 2.2, 0.28), F, 0.6)
        for y in (6.1, eave - 0.6):
            k.cornice(trim, F, -half, half, [(0, y - 0.2), (0.45, y), (0.45, y + 0.5), (0, y + 0.6)], False)

    def mansard(x0, x1, z0, z1, y, steep=4.6, low=2.4, crest=True, dorm=4.6, faces=(0, 1, 2, 3)):
        """A slate roof in two slopes, gilded along its edge, round windows in it."""
        a = min(2.0, (x1 - x0) / 4, (z1 - z0) / 4)
        b = min((x1 - x0) / 2, (z1 - z0) / 2) - 0.1
        rows = [[(x, yy, z) for x, z in ((x0 + d, z0 + d), (x1 - d, z0 + d), (x1 - d, z1 - d), (x0 + d, z1 - d))] for d, yy in ((-0.3, y), (a, y + steep), (b, y + steep + low))]
        k.grid(slate, rows, True, 20)
        for (p, q) in zip(rows[1], rows[1][1:] + rows[1][:1]):
            k.pipe(gold if crest else lead, [p, q], 0.24, 4)
        for f, (name, F, half) in enumerate(onto(x0, x1, z0, z1)):
            if f not in faces:
                continue
            for s in spread(-half + 1.4, half - 1.4, dorm):
                k.box(trim, (1.9, 2.7, 1.9), (s, y + 0.3, -0.7), F)
                q = 0.3
                ring = [F(s + math.cos(TAU * i / 8) * 0.62, y + 1.7 + math.sin(TAU * i / 8) * 0.8, q) for i in range(8)]
                k.poly(gold if crest else trim, *[F(s + math.cos(TAU * i / 8) * 0.86, y + 1.7 + math.sin(TAU * i / 8) * 1.05, q - 0.03) for i in range(8)])
                k.poly(glass, *ring)
                k.add(slate, [F(s - 1.1, y + 3.0, 0.4), F(s + 1.1, y + 3.0, 0.4), F(s, y + 3.8, 0.4), F(s, y + 3.8, -2.0), F(s - 1.1, y + 3.0, -1.7), F(s + 1.1, y + 3.0, -1.7)], [(0, 1, 2), (0, 2, 3, 4), (1, 5, 3, 2)], 20)
            if crest:
                rail(F, half, y - 0.2, trim, 5.2, 0.35)

    def stacks(x0, x1, z0, z1, y, n, along="x", m=brick):
        for i in range(n):
            t = (i + 0.5) / n
            x, z = (mix(x0, x1, t), (z0 + z1) / 2) if along == "x" else ((x0 + x1) / 2, mix(z0, z1, t))
            k.box(m, (2.6 if along == "x" else 1.1, 4.4, 1.1 if along == "x" else 2.6), (x, y, z))
            k.box(trim, (2.9 if along == "x" else 1.4, 0.4, 1.4 if along == "x" else 2.9), (x, y + 4.4, z))

    def deck(x0, x1, z0, z1, y=H - 0.3):
        k.poly(lead, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))

    # The garden's body, and its two wings set back.
    for x0, x1, z0, z1, faces in ((-75, -56, -51, 50.5, "W"), (-75, 10, -51, -34, "N"), (-75, 10, 34, 50.5, "S"), (9.6, 31, 50.5, 211, "WS"), (9.6, 31, -207, -51, "WN")):
        block(k, stone, x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, H - 0.4, -2)
        deck(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1)
        sides = {"W": facing(x0, (z0 + z1) / 2, -1, 0), "E": facing(x1, (z0 + z1) / 2, 1, 0), "N": facing((x0 + x1) / 2, z0, 0, -1), "S": facing((x0 + x1) / 2, z1, 0, 1)}
        for f in faces:
            garden(sides[f], (z1 - z0) / 2 if f in "WE" else (x1 - x0) / 2)
        stacks(x0 + 6, x1 - 6, z0 + 6, z1 - 6, H - 0.4, max(2, round((z1 - z0) / 26)) if z1 - z0 > x1 - x0 else 3, "z" if z1 - z0 > x1 - x0 else "x", trim)
    for z, half, n in ((-1, 9.2, 6), (34, 5.2, 4), (-35, 5.2, 4)):
        portico(facing(-75, z, -1, 0), half, n)
    for z in (75, 137, 189, -75, -134, -187):
        portico(facing(9.6, z, -1, 0), 5.6 if abs(z) != 137 and abs(z) != 134 else 8, 4 if abs(z) != 137 and abs(z) != 134 else 6)
    for x in (-34, -8):
        portico(facing(x, -51, 0, -1), 5.0, 4)
        portico(facing(x, 50.5, 0, 1), 5.0, 4)

    # The old château round the marble court, brick and stone under gilded roofs; the courts step outward to the town.
    E1 = 14.6
    for x0, x1, z0, z1, faces in ((-58, -49, -20, 20.6, "E"), (-49, -19.4, -20, -11.4, "SE"), (-49, -19.4, 12, 20.6, "NE"), (-20, 6, -35, -19.4, "SE"), (-20, 6, 20, 35, "NE"), (5, 18, -35, -29.6, "SE"), (5, 18, 30.4, 35, "NE")):
        block(k, stone, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, E1 - 0.1, -2)
        sides = {"E": facing(x1, (z0 + z1) / 2, 1, 0), "N": facing((x0 + x1) / 2, z0, 0, -1), "S": facing((x0 + x1) / 2, z1, 0, 1)}
        for f in faces:
            town(sides[f], (z1 - z0) / 2 if f == "E" else (x1 - x0) / 2)
        mansard(x0, x1, z0, z1, E1, faces=[i for i, (nm, F, h) in enumerate(onto(x0, x1, z0, z1)) if {(1, 0): "E", (-1, 0): "W", (0, 1): "S", (0, -1): "N"}[(round(F.n[0]), round(F.n[1]))] in faces])
        stacks(x0 + 1, x1 - 1, z0 + 1, z1 - 1, E1 + 4.6, 2, "z" if z1 - z0 > x1 - x0 else "x")
    # The king's bedroom: the balcony on its marble columns, three round-headed windows, the clock between Hercules and Mars.
    F = facing(-48.9, 0.3, 1, 0)
    k.box(trim, (12.4, 0.6, 3.0), (0, 6.2, 1.3), F)
    for s in (-5.4, -4.2, -1.8, -0.6, 0.6, 1.8, 4.2, 5.4):
        k.column(marble, F, s, 2.2, 0, 6.2, 0.28, 8)
    for s in spread(-6, 6, 0.4):
        k.poly(gold, F(s - 0.07, 6.8, 2.7), F(s + 0.07, 6.8, 2.7), F(s + 0.07, 7.9, 2.7), F(s - 0.07, 7.9, 2.7))
    k.pipe(gold, [F(-6.1, 7.95, 2.7), F(6.1, 7.95, 2.7)], 0.09, 4)
    k.box(stone, (12.4, 6.4, 0.7), (0, E1, 0.0), F)
    for s in (-3.8, 0, 3.8):
        light(off(F, 0.36), s, E1 + 1.0, E1 + 5.2, 1.0)
    k.cornice(trim, off(F, 0.35), -6.5, 6.5, [(0, E1 + 6.0), (0.6, E1 + 6.3), (0.6, E1 + 6.9), (0, E1 + 7.0)])
    clockface(k, slate, gold, gold, off(F, 0.4), E1 + 8.8, 1.1, 0.1)
    k.box(trim, (3.2, 3.6, 0.7), (0, E1 + 6.9, 0.0), F)
    for e in (-1, 1):
        k.pipe(trim, [F(e * 1.6, E1 + 8.8, 0.2), F(e * 2.4, E1 + 8.2, 0.5), F(e * 3.6, E1 + 7.4, 0.6), F(e * 4.8, E1 + 7.3, 0.5)], [0.4, 0.62, 0.44, 0.2], 6)
        k.ball(trim, 0.34, F(e * 2.0, E1 + 9.5, 0.4), segs=6, rings=4)

    # The two pavilions like temples that look on the town, the stone wing behind the one, the old brick wing behind the other.
    for e, z0, z1 in ((-1, -51.6, -30), (1, 30, 50.6)):
        x0, x1, T = 53.6, 71.0, 21.4
        block(k, stone, x0, x1, z0, z1, T, -2)
        for name, F, half in onto(x0, x1, z0, z1):
            for y in (1.2, 2.6, 4.0, 5.4):
                k.poly(base, F(-half, y, 0.03), F(half, y, 0.03), F(half, y + 0.16, 0.03), F(-half, y + 0.16, 0.03))
            for s in spread(-half + 1.4, half - 1.4, 4.0):
                light(F, s, 0.6, 5.4, 0.95)
                light(F, s, 8.2, 13.0, 0.95)
                oblong(F, s, 15.2, 0.8, 2.2)
            for y, d in ((6.6, 0.5), (19.0, 0.9)):
                k.cornice(trim, F, -half - d, half + d, [(0, y), (d, y + 0.4), (d, y + 1.1), (0, y + 1.3)], False)
        F = facing(x1, (z0 + z1) / 2, 1, 0)
        half = (z1 - z0) / 2 - 1.6
        k.box(stone, (2 * half, 7.4, 3.4), (0, -0.4, 1.6), F)
        for s in spread(-half, half, 4.4):
            light(off(F, 3.3), s, 0.4, 5.6, 1.1)
        for i in range(4):
            k.column(trim, F, mix(-half + 1.0, half - 1.0, i / 3), 2.5, 7.6, 18.8, 0.72, 10)
        k.box(trim, (2 * half + 0.6, 1.8, 3.8), (0, 18.8, 1.5), F)
        k.add(trim, [F(-half - 0.6, 20.6, 3.5), F(half + 0.6, 20.6, 3.5), F(0, 25.2, 3.5), F(-half - 0.6, 20.6, -6), F(half + 0.6, 20.6, -6), F(0, 25.2, -6)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
        k.poly(base, F(-half + 1.6, 21.1, 3.55), F(half - 1.6, 21.1, 3.55), F(0, 24.3, 3.55))
        slated(k, slate, x0, x1 - 0.4, z0 - 0.3, z1 + 0.3, T, T + 4.6, 4)
    block(k, stone, 11, 53.6, -50, -31, 19, -2)
    F = facing(32.3, -31, 0, 1)
    garden(F, 21.3)
    deck(11, 53.6, -50, -31)
    slated(k, slate, 12, 53.6, -49, -32, H - 0.3, H + 3.4, 3)
    block(k, stone, 16, 53.6, 33, 45.4, E1 + 1, -2)
    town(facing(34.8, 33, 0, -1), 18.8, E1 + 1)
    town(facing(34.8, 45.4, 0, 1), 18.8, E1 + 1)
    mansard(16, 53.6, 33, 45.4, E1 + 1, crest=False)
    stacks(18, 52, 34, 45, E1 + 6, 4)

    # The wings' town sides, their inner courts between.
    for x0, x1, z0, z1, faces in ((52.4, 70, 62, 210.4, "EWNS"), (31, 52.4, 62.6, 76, "NS"), (31, 52.4, 120, 131, "NS"), (31, 52.4, 194, 210.4, "NS"), (54, 69, -206, -86, "EWN"), (31, 54, -207, -186, "NS"), (31, 54, -134, -122, "NS")):
        block(k, stone, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, E1 + 0.9, -2)
        sides = {"E": facing(x1, (z0 + z1) / 2, 1, 0), "W": facing(x0, (z0 + z1) / 2, -1, 0), "N": facing((x0 + x1) / 2, z0, 0, -1), "S": facing((x0 + x1) / 2, z1, 0, 1)}
        for f in faces:
            town(sides[f], (z1 - z0) / 2 if f in "EW" else (x1 - x0) / 2, E1 + 1, busts=False)
        mansard(x0, x1, z0, z1, E1 + 1, crest=False, dorm=7.4)
        if z1 - z0 > 60:
            stacks(x0 + 5, x1 - 5, z0 + 4, z1 - 4, E1 + 6, 7, "z")
    town(facing(31, 130, 1, 0), 78, H - 0.5, busts=False)
    town(facing(31, -128, 1, 0), 78, H - 0.5, busts=False)
    # The opera at the north end: a great plain box, its scene loft over it.
    block(k, stone, 28, 67.4, -312, -206.6, 19, -2)
    slated(k, slate, 27.6, 67.8, -312.4, -206.6, 19, 26, 10, "z")
    for name, F, half in onto(28, 67.4, -312, -206.6):
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, 17.6), (0.7, 18.2), (0.7, 19), (0, 19.2)], False)
        for s in spread(-half + 2, half - 2, 5.0):
            light(F, s, 0.6, 5.2, 1.0)
            light(F, s, 7.6, 13.0, 1.0)

    # The chapel: taller than all of it, two storeys of windows, buttresses, statues along its gutter, a gilded ridge.
    x0, x1, z0, z1, C = 30.0, 62.0, -80.0, -59.4, 27.0
    zm = (z0 + z1) / 2
    ring = [(x0, z0), (x1, z0)] + [(x1 + 10.0 * math.sin(math.pi * i / 8), zm - (z1 - z0) / 2 * math.cos(math.pi * i / 8)) for i in range(1, 8)] + [(x1, z1), (x0, z1)]
    k.grid(stone, [[(x, y, z) for x, z in ring] for y in (-2, 9, 18, C)], True, 20)
    k.grid(slate, [[(x, C + 0.2, z) for x, z in inward(ring, 1.4)], [(min(max(x, x0 + 1.4), x1 + 0.5), C + 13.4, mix(zm, z, 0.04)) for x, z in ring]], True, 25)
    k.pipe(gold, [(x0 + 1.4, C + 13.6, zm), (x1 + 0.5, C + 13.6, zm)], 0.42, 5)
    for x in (x0 + 1.6, x1 + 0.4):
        k.turned(gold, [(0.5, C + 13.6), (0.7, C + 14.6), (0.2, C + 15.6), (0.03, C + 18.4)], 6, (x, 0, zm), angle=40)
    for F, half in edges(ring):
        if F(0, 0, 0)[0] < x0 + 1:
            continue
        spots = spread(-half, half, 5.4) if half > 6 else [0]
        for s in spots:
            w = min(1.25, half * 0.5)
            light(F, s, 1.2, 6.6, w * 0.8)
            light(F, s, 11.4, 22.4, w)
        for y, d in ((8.4, 0.6), (24.0, 0.5), (C - 0.6, 0.9)):
            k.cornice(trim, F, -half, half, [(0, y), (d, y + 0.3), (d, y + 1.0), (0, y + 1.1)], False)
        rail(F, half, C + 0.4, trim, 60)
        edge = [-half + i * 2 * half / len(spots) for i in range(len(spots) + (1 if half > 6 else 0))]
        for s in edge:
            k.box(stone, (1.1, C + 2, 1.6), (s, -2, 0.6), F)
            q = F(s, 0, 0.5)
            k.turned(trim, [(0.42, C + 1.6), (0.5, C + 2.7), (0.3, C + 3.7), (0.36, C + 4.2), (0.14, C + 4.4), (0.2, C + 4.7), (0.02, C + 5.0)], 6, (q[0], 0, q[2]), angle=50)

    # The ministers' wings either side of the great court.
    for e, z0, z1 in ((-1, -80, -60.4), (1, 66.6, 85)):
        for x0, x1, out in ((88, 106, 0.8), (106, 160, 0), (160, 182.4, 0.8)):
            a, b = z0 - out, z1 + out
            block(k, stone, x0 + 0.05, x1 - 0.05, a + 0.05, b - 0.05, 12.8, -3)
            for name, F, half in onto(x0, x1, a, b):
                if abs(F.n[0]) > 0.5 and 106 < F(0, 0, 0)[0] < 160.5 and out == 0:
                    continue
                town(F, half, 12.9, 3.9, 2, False)
            mansard(x0, x1, a, b, 12.9, 4.2, 2.0, crest=False, dorm=4.4)
            stacks(x0 + 1, x1 - 1, a, b, 17.4, 2 if out else 4)

    # The royal gate, all gilt, right across between the wings; the outer railings, black with gilt points, their own gate and the two stone groups.
    def railing(x0, z0, x1, z1, high, m, tip=True, step=0.42):
        long = math.hypot(x1 - x0, z1 - z0)
        F = facing((x0 + x1) / 2, (z0 + z1) / 2, (z1 - z0) / long, -(x1 - x0) / long)
        k.box(base, (long, 0.9, 0.9), (0, -0.3, 0), F)
        for s in spread(-long / 2, long / 2, step):
            k.poly(m, F(s - 0.05, 0.6, 0), F(s + 0.05, 0.6, 0), F(s + 0.05, high, 0), F(s - 0.05, high, 0))
            if tip:
                k.poly(gold, F(s - 0.13, high, 0), F(s, high - 0.2, 0), F(s + 0.13, high, 0), F(s, high + 0.6, 0))
        for y in (1.0, high - 0.9, high - 0.2):
            k.box(m, (long, 0.12, 0.1), (0, y, 0), F)
        for s in spread(-long / 2, long / 2, 5.6):      # panels of scrollwork between piers
            k.box(m, (0.16, high - 0.6, 0.5), (s - 0.5, 0.6, 0), F)
            k.box(m, (0.16, high - 0.6, 0.5), (s + 0.5, 0.6, 0), F)
            for y in (1.7, 2.9, 4.1):
                if y < high - 0.9:
                    ring = [F(s + math.cos(TAU * i / 8) * 0.36, y + math.sin(TAU * i / 8) * 0.5, 0) for i in range(8)]
                    k.pipe(gold, ring + ring[:1], 0.06, 3, caps=False)
            q = F(s, 0, 0)
            k.turned(gold, [(0.12, high), (0.34, high + 0.5), (0.2, high + 0.9), (0.02, high + 1.4)], 6, (q[0], 0, q[2]), angle=50)

    def gate(x, z, w, high, m):
        F = facing(x, z, 1, 0)
        for e in (-1, 1):
            k.box(base, (1.9, high * 0.62, 1.9), (e * (w + 2.0), -0.3, 0), F)
            k.box(trim, (2.3, 0.5, 2.3), (e * (w + 2.0), high * 0.62 - 0.3, 0), F)
            k.box(m, (0.9, high, 0.5), (e * (w + 0.4), 0, 0), F)
            for i in range(5):
                q = F(e * (w + 0.4), high * (0.14 + i * 0.18), 0.3)
                k.ball(gold, 0.3, q, (0.5, 1, 1), 6, 4)
            k.pipe(gold, [F(e * (w + 0.9), high * 0.72, 0), F(e * (w + 2.4), high * 0.7, 0), F(e * (w + 2.7), high * 0.82, 0), F(e * (w + 1.5), high * 0.86, 0), F(e * (w + 1.0), high * 0.98, 0)], 0.16, 5)
        for e in (-1, 1):      # its two leaves stand open: the way in
            q = F(e * w, 0, 0)
            G = facing(q[0] - w / 2, q[2], 0, e)
            for s in spread(-w / 2, w / 2, 0.34):
                k.poly(m, G(s - 0.06, 0.1, 0), G(s + 0.06, 0.1, 0), G(s + 0.06, high - 1.3, 0), G(s - 0.06, high - 1.3, 0))
            for y in (0.2, high * 0.34, high - 2.2, high - 1.4):
                k.box(m, (w, 0.16, 0.16), (0, y, 0), G)
        k.box(m, (2 * w, 0.2, 0.2), (0, high - 0.7, 0), F)
        k.box(gold, (2 * w + 2.4, 0.9, 0.6), (0, high - 0.4, 0), F)
        T = high + 0.5
        ring = [F(math.cos(TAU * i / 12) * 1.1, T + 1.5 + math.sin(TAU * i / 12) * 1.3, 0.12) for i in range(12)]
        k.poly(gold, *ring)
        k.poly(gold, *[F(math.cos(TAU * i / 12) * 1.1, T + 1.5 + math.sin(TAU * i / 12) * 1.3, -0.12) for i in range(12)])
        for i in range(3):
            k.ball(iron if m is not gold else lead, 0.2, F((i - 1) * 0.42, T + 1.9 - (i % 2) * 0.7, 0.15), (0.4, 1, 1), 6, 4)
        for e in (-1, 1):
            k.pipe(gold, [F(e * 1.0, T + 0.5, 0), F(e * 2.2, T + 0.3, 0), F(e * 3.0, T + 1.0, 0), F(e * 2.4, T + 1.9, 0), F(e * 1.7, T + 1.4, 0), F(e * 2.1, T + 0.9, 0)], [0.24, 0.24, 0.2, 0.17, 0.13, 0.08], 5)
            k.pipe(gold, [F(e * 0.4, T + 2.6, 0), F(e * 1.3, T + 3.0, 0), F(e * 1.7, T + 2.4, 0)], [0.18, 0.16, 0.06], 5)
        k.turned(gold, [(0.62, T + 2.9), (0.7, T + 3.3), (0.62, T + 3.5)], 8, F(0, 0, 0), angle=30)
        for i in range(4):
            a = TAU * i / 8
            k.pipe(gold, [F(math.cos(a) * 0.62 * e, T + yy, math.sin(a) * 0.62 * e) for e, yy in ((1, 3.4), (1.1, 4.0), (0.6, 4.5), (0, 4.7), (-0.6, 4.5), (-1.1, 4.0), (-1, 3.4))], 0.09, 4)
        k.ball(gold, 0.26, F(0, T + 4.9, 0), segs=6, rings=4)

    railing(85.0, -61, 85.0, -7.6, 5.4, gold)
    railing(85.0, 7.6, 85.0, 67, 5.4, gold)
    gate(85.0, 0, 3.4, 8.6, gold)
    for e, z in ((-1, -62), (1, 68)):
        railing(182.4, z, 190, z * 0.62, 5.0, iron)
        railing(190, z * 0.62, 193, e * 8.0, 5.0, iron)
        x, zz = 190.4, z * 0.62
        k.box(base, (5, 4.2, 5), (x, -0.4, zz))
        k.box(trim, (5.6, 0.5, 5.6), (x, 3.8, zz))
        k.turned(trim, [(1.7, 4.3), (1.5, 5.6), (1.0, 7.2), (0.8, 8.4), (0.3, 8.8), (0.42, 9.3), (0.36, 9.7), (0.02, 9.9)], 8, (x, 0, zz), (1, 0.8), angle=50)
        k.pipe(trim, [(x, 7.8, zz + 0.6), (x + 0.6, 8.6, zz + 1.4), (x + 0.8, 9.8, zz + 1.5)], [0.3, 0.22, 0.12], 5)
        k.ball(trim, 0.9, (x + 1.4, 4.9, zz - 0.8), (1.2, 0.7, 0.8), 7, 5)
    gate(193, 0, 3.2, 8.2, iron)
    k.box(base, (7.4, 0.5, 4.4), (226, -0.3, 0))
    k.box(trim, (6.2, 3.9, 3.2), (226, 0.2, 0))
    k.box(trim, (6.9, 0.5, 3.9), (226, 4.1, 0))
    rider(k, bronze, 226, 4.6)
    return k.node("versailles", 8.0, 0.55, 10, broad=True)


BUILD = {"neuschwanstein": neuschwanstein, "mont-saint-michel": mont_saint_michel, "versailles": versailles}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

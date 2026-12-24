"""Barcelona's cathedral and Montjuïc for City Drive, as europe.py: the Palau Nacional over its cascades, the four columns, the fountain, the two brick towers.
  python europe_barcelona.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


# ------------------------------------------------------------------------ the cathedral
def cathedral():
    # x north-west over the Pla de la Seu, z to the north-east. Front at 25.5, apse to -67, cloister on the south-west (z < -21).
    k = Kit()
    stone, trim, old = mat("bc_stone", 0xB5A48B, 0.94), mat("bc_trim", 0xC4B59C, 0.92), mat("bc_old", 0x978873, 0.95)
    glass, dark, door = mat("bc_glass", 0x3F5D78, 0.35, 0.2), mat("bc_dark", 0x33302D, 0.6), mat("bc_door", 0x4A2E22, 0.8)
    roof, iron, leaf = mat("bc_roof", 0x9C7A62, 0.95), mat("bc_iron", 0x3B4A4E, 0.6, 0.4), mat("bc_leaf", 0x5E7A45, 0.98)
    B, X = 1.8, 25.5     # the podium's top, the front's wall
    F0 = facing(X, 0, 1, 0)
    F = lambda s, y, d=0.0: F0(s, y + B, d)  # noqa: E731

    # ---- the podium and its stairs.
    k.poly(trim, (X, B, -20.6), (33.5, B, -20.6), (33.5, B, 20.6), (X, B, 20.6))
    for i in range(12):
        x0 = 33.5 + 0.42 * i
        k.box(trim, (0.44, B * (12 - i) / 12, 36), (x0 + 0.2, 0, 0))
    for z in (-19.6, 19.6):
        k.box(stone, (13.5, B + 0.9, 2.2), (32.0, 0, z))
        for x in (28, 32, 36):
            k.ball(leaf, 1.5, (x, B + 2.2, z), (1, 0.9, 0.9), 8, 5)

    # ---- the front: five bays between shafts, windows over windows, blind tracery at the foot, a pierced parapet.
    H = 22.6
    wall(k, stone, F, -20, 20, 0, H, 0, 3.4)
    k.box(trim, (40.4, 1.1, 0.7), (0, 0, 0.2), F)
    for y, d in ((5.4, 0.34), (12.2, 0.4), (21.6, 0.5)):
        ledge(k, trim, F, -20, 20, y, 0.4, 0, d)
    for s in spread(-20, -6.8, 0.88) + spread(6.8, 20, 0.88):
        upright(k, trim, F, s - 0.42, 1.1, 5.4, 0.14, 0, 0.22)
        k.poly(old, *ogive(F, s, 1.3, 5.1, 0.32, 0.05, 2))
    for s in (-20, -13, -6.7, 6.7, 13, 20):
        k.box(trim, (1.5, 12.2, 1.4), (s, 0, 0.5), F)
        k.box(trim, (1.15, 10.4, 1.1), (s, 12.2, 0.4), F)
        for e in (-0.62, 0.62):
            k.box(stone, (0.26, H, 0.3), (s + e, 0, 1.15), F)
        for y in (5.2, 12.0, 17.2):
            k.box(trim, (1.9, 0.4, 1.9), (s, y, 0.5), F)
        x, y, z = F(s, H - 0.2, 0.5)
        crocket(k, trim, x, y, z, 0.7, 6.4 if abs(s) > 7 else 7.6, 5)
        for y in (6.6, 13.4):
            x, _, z = F(s, 0, 1.45)
            statue(k, trim, (x, y + B, z), 2.0, triangles=80)
            k.turned(trim, [(0.5, y + 2.3 + B), (0.55, y + 2.7 + B), (0.03, y + 4.4 + B)], 5, (x, 0, z), angle=20)
    for e in (-1, 1):
        for s, w in ((9.85, 1.5), (16.4, 1.1)):
            s *= e
            lancet(k, trim, glass, F, s, 13.4, 20.6, w, 0.1, 0.4, 3 if w > 1.2 else 2, (15.2, 17.0))
            lancet(k, trim, glass, F, s, 6.9, 11.2, w * 0.62, 0.1, 0.34, 1)
            # (The gable over each great window, its leaves.)
            k.grid(trim, [[F(s - w - 0.9, 19.2, 0.3), F(s, 24.6, 0.3), F(s + w + 0.9, 19.2, 0.3)], [F(s - w - 0.45, 19.2, 0.3), F(s, 23.6, 0.3), F(s + w + 0.45, 19.2, 0.3)]], angle=20)
            x, y, z = F(s, 24.2, 0.2)
            crocket(k, trim, x, y, z, 0.34, 2.8, 3)
    for a, b in ((-20, -6.7), (6.7, 20)):
        rail(k, trim, F, a, b, H, 1.7, 0.1, 0.62)
        for s in spread(a, b, 1.7):
            k.add(trim, [F(s - 0.6, H + 1.6, 0.15), F(s + 0.6, H + 1.6, 0.15), F(s, H + 2.7, 0.1), F(s - 0.6, H + 1.6, -0.1), F(s + 0.6, H + 1.6, -0.1)], [(0, 1, 2), (3, 4, 2)], 20)

    # ---- the portal: ring in ring of pointed arches, a pierced gable with a rose of tracery over them.
    G = lambda s, y, d=0.0: F(s, y, d + 1.7)  # noqa: E731
    n = 6
    outer = ogive(G, 0, 0, 13.4, 5.9, 0, 6)
    edge = [G(-6.6, 0, 0), G(-6.6, 8, 0), G(-5.6, 11, 0), G(-4.4, 13.4, 0), G(-3.0, 16, 0), G(-1.6, 18.6, 0), G(0, 21.6, 0), G(0, 21.6, 0), G(0, 21.6, 0), G(1.6, 18.6, 0), G(3.0, 16, 0), G(4.4, 13.4, 0), G(5.6, 11, 0), G(6.6, 8, 0), G(6.6, 0, 0)]
    m = len(outer)
    k.grid(stone, [outer, [edge[round(i * (len(edge) - 1) / (m - 1))] for i in range(m)]], angle=20)
    rows = []
    for i in range(n + 1):
        t = i / n
        rows.append(ogive(G, 0, 0, 13.4 - 3.7 * t, 5.9 - 3.5 * t, -2.9 * t, 6))
        if i < n:
            rows.append(ogive(G, 0, 0, 13.4 - 3.7 * t - 0.25, 5.9 - 3.5 * t - 0.25, -2.9 * t - 0.02, 6))
    k.grid(trim, rows, angle=25)
    for i in range(1, n):
        t = i / n
        k.pipe(trim, ogive(G, 0, 0.2, 13.4 - 3.7 * t, 5.9 - 3.5 * t, -2.9 * t + 0.1, 6), 0.13, 5, caps=False)
    k.poly(old, *ogive(G, 0, 0, 9.7, 2.4, -2.9, 6))
    for e in (-1, 1):
        k.poly(door, G(e * 0.12, 0.1, -2.8), G(e * 2.0, 0.1, -2.8), G(e * 2.0, 5.0, -2.8), G(e * 0.12, 5.0, -2.8))
        k.grid(trim, [[G(e * 6.6, y, 0), G(e * 6.6, y, -1.7)] for y in (0, 8)], angle=20)
        k.grid(trim, [[G(e * a, y, 0.3), G(e * (a - 0.5), y - 0.3, 0.3)] for a, y in ((6.9, 7.6), (4.6, 13.4), (1.75, 18.8), (0.0, 22.3))], angle=20)
        k.grid(trim, [[G(e * a, y, 0.3), G(e * a, y, -1.5)] for a, y in ((6.9, 7.6), (4.6, 13.4), (1.75, 18.8), (0.0, 22.3))], angle=20)
        for t in (0.12, 0.3, 0.48, 0.66, 0.84):
            k.ball(trim, 0.36, G(e * mix(6.9, 0.1, t), mix(7.6, 22.3, t) + 0.2, 0.2), (1, 1.2, 1), 5, 3)
    k.box(trim, (0.5, 5.4, 0.6), (0, 0, -2.7), G)
    k.box(trim, (4.6, 0.5, 0.5), (0, 5.0, -2.7), G)
    x, y, z = G(0, 5.6, -2.5)
    statue(k, trim, (x, y, z), 2.2, triangles=120)
    k.poly(dark, *disc(G, 1.15, 0.05, 0, 15.6, 12))
    for i in range(8):
        a = TAU * i / 8
        k.poly(dark, *[G(1.75 * math.cos(a) * 1.0 + 0.42 * math.cos(b), 15.6 + 1.75 * math.sin(a) + 0.42 * math.sin(b), 0.05) for b in (j * TAU / 6 for j in range(6))])
        k.pipe(trim, [G(0.25 * math.cos(a), 15.6 + 0.25 * math.sin(a), 0.12), G(1.2 * math.cos(a), 15.6 + 1.2 * math.sin(a), 0.12)], 0.08, 4)
    k.poly(dark, G(-0.7, 18.0, 0.05), G(0.7, 18.0, 0.05), G(0, 20.4, 0.05))
    for a, b in ((-3.3, 14.0), (3.3, 14.0)):
        k.poly(dark, *[G(a + 0.45 * math.cos(t), b + 0.45 * math.sin(t), 0.05) for t in (j * TAU / 6 for j in range(6))])
    # (Behind the gable: a tall panel of tracery to the foot of the lantern.)
    P = lambda s, y, d=0.0: F(s, y, d - 0.4)  # noqa: E731
    wall(k, stone, P, -6.4, 6.4, H - 1, 26.6, 0, 3)
    for s in spread(-6.2, 6.2, 1.0):
        upright(k, trim, P, s - 0.5, 14, 26.4, 0.16, 0, 0.62)
    ledge(k, trim, P, -6.6, 6.6, 26.2, 0.5, 0, 0.7)
    rail(k, trim, P, -6.4, 6.4, 26.7, 1.3, 0.2, 0.7)

    # ---- the two turrets over the front's corners.
    def spired(cx, cz, r, y0, y1, y2, sides=8, windows=True, layers=3, knobs=7):
        """An eight-sided stage with tall windows, pinnacles at its corners, a leafy pierced spire."""
        k.turned(stone, [(r, y0), (r, (y0 + y1) / 2), (r, y1)], sides, (cx, 0, cz), turn=TAU / 16, angle=20)
        apo = r * math.cos(TAU / 16)
        for i in range(sides):
            a = TAU * i / sides
            W = facing(cx + math.cos(a) * apo, cz + math.sin(a) * apo, math.cos(a), math.sin(a))
            w = apo * math.tan(TAU / 16)
            if windows:
                lancet(k, trim, dark if r < 4 else glass, W, 0, mix(y0, y1, 0.16), mix(y0, y1, 0.86), w * 0.5, 0.06, 0.18 + r * 0.02, 1 if r < 4 else 2, (mix(y0, y1, 0.45),))
            k.grid(trim, [[W(-w, y1 - 0.4, 0.15), W(0, y1 + w * 1.5, 0.15), W(w, y1 - 0.4, 0.15)], [W(-w * 0.8, y1 - 0.4, 0.15), W(0, y1 + w * 1.05, 0.15), W(w * 0.8, y1 - 0.4, 0.15)]], angle=20)
            ledge(k, trim, W, -w, w, y0, 0.5, 0, 0.35)
            a += TAU / 16
            x, z = cx + math.cos(a) * (r + 0.1), cz + math.sin(a) * (r + 0.1)
            k.box(trim, (r * 0.2, y1 - y0, r * 0.2), (x, y0, z))
            crocket(k, trim, x, y1 - 0.3, z, r * 0.11, (y2 - y1) * (0.42 if r < 4 else 0.36), 3)
        base = r * 0.78
        # The spire: its eight ribs and the bands between them, open to the sky.
        for i in range(sides):
            a = TAU * (i + 0.5) / sides
            k.pipe(trim, [(cx + math.cos(a) * base, y1, cz + math.sin(a) * base), (cx + math.cos(a) * 0.12, y2, cz + math.sin(a) * 0.12)], [r * 0.075, r * 0.035], 4)
            for j in range(knobs):
                t = (j + 0.5) / knobs
                q = mix(base, 0.12, t) + r * 0.05
                k.ball(trim, r * mix(0.085, 0.05, t), (cx + math.cos(a) * q, mix(y1, y2, t), cz + math.sin(a) * q), (1.2, 1, 1.2), 4, 2)
        for j in range(1, knobs):
            t = j / knobs
            q = mix(base, 0.12, t)
            k.turned(trim, [(q * 0.98, mix(y1, y2, t) - 0.14), (q * 1.03, mix(y1, y2, t)), (q * 0.98, mix(y1, y2, t) + 0.14)], sides, (cx, 0, cz), turn=TAU / 16, angle=20)
        k.turned(old, [(base * 0.86, y1), (0.05, y2 - 0.4)], sides, (cx, 0, cz), turn=TAU / 16, angle=20)

    for e in (-1, 1):
        x, _, z = F0(e * 15.8, 0, -3.6)
        k.box(stone, (6.4, 1.6, 6.4), (x, B + H - 0.4, z))
        spired(x, z, 2.7, B + H + 1, B + H + 9.0, B + 41.5, knobs=6)
        k.box(trim, (0.12, 1.4, 0.12), (x, B + 41.2, z))
        k.box(trim, (0.12, 0.12, 0.7), (x, B + 41.9, z))
        for a, b in ((-3, -3), (3, -3), (-3, 3), (3, 3)):
            crocket(k, trim, x + a, B + H + 1, z + b, 0.42, 5.2, 4)

    # ---- the lantern over the first bays, seventy metres with St Helena on top.
    cx = 13.5
    cube(k, stone, cx - 8, cx + 8, -8, 8, B + H - 2, 28.6, 4)
    for a, b in ((-7.6, -7.6), (7.6, -7.6), (-7.6, 7.6), (7.6, 7.6)):
        k.box(trim, (1.3, 6, 1.3), (cx + a, 26, b))
        crocket(k, trim, cx + a, 32, b, 0.6, 7.5, 5)
    spired(cx, 0, 7.1, 28.4, 45.0, 67.4, knobs=10)
    k.turned(trim, [(0.2, 66.8), (0.75, 67.2), (0.55, 67.8), (0.5, 68.4)], 8, (cx, 0, 0), angle=25)
    statue(k, iron, (cx, 68.4, 0), 2.6, turn=0.0, triangles=130)
    k.box(iron, (0.1, 2.4, 0.1), (cx + 0.5, 69.4, 0.2))
    k.box(iron, (0.1, 0.1, 0.8), (cx + 0.5, 71.0, 0.2))

    # ---- the body: chapels to a flat roof, the higher nave, the ring of the apse with its buttresses.
    N = 19.4
    for z, e in ((-20, -1), (20, 1)):
        W = facing(-10, z, 0, e)
        wall(k, stone, W, -35.5, 35.5, 0, N, 0, 5)
        ledge(k, trim, W, -35.5, 35.5, N - 0.8, 0.5, 0, 0.5)
        ledge(k, trim, W, -35.5, 35.5, 9.6, 0.35, 0, 0.3)
        for s in spread(-35.5, 35.5, 7.1):
            lancet(k, trim, glass, W, s, 11.2, 17.2, 0.95, 0.08, 0.3, 1)
        for i in range(11):
            s = -35.5 + 7.1 * i
            k.box(stone, (1.3, N + 1.2, 1.2), (s, 0, 0.3), W)
            k.box(trim, (1.6, 0.9, 1.6), (s, N + 1.0, 0.2), W, 0.2)
    k.poly(roof, (-46, N, -20), (X - 0.5, N, -20), (X - 0.5, N, 20), (-46, N, 20))
    seg = 14
    ring = [(-46 - math.sin(math.pi * i / seg) * 20.6, 20 * math.cos(math.pi * i / seg)) for i in range(seg + 1)]
    k.grid(stone, [[(x, y, z) for x, z in ring] for y in (0, 5, 10, 15, N)], angle=20)
    k.poly(roof, *[(x, N, z) for x, z in ring])
    k.grid(trim, [[(-46 + (x + 46) * q, y, z * q) for x, z in ring] for q, y in ((1, N - 0.7), (1.025, N - 0.4), (1.025, N), (1, N + 0.1))], angle=20)
    for i in range(1, seg):
        x, z = ring[i]
        a = math.atan2(z, x + 46)
        W = facing(x, z, math.cos(a), math.sin(a))
        if i % 2:
            lancet(k, trim, glass, W, 0, 9.4, 16.4, 1.0, 0.12, 0.3, 1)
        else:
            k.box(stone, (1.4, N + 1.4, 1.6), (0, 0, 0.3), W)
            x1, _, z1 = W(0, 0, 0.3)
            crocket(k, trim, x1, N + 1.3, z1, 0.6, 4.4, 3)
    cube(k, stone, -46, 6, -8.4, 8.4, N - 0.2, 25.2, 5, False)
    inner = [(-46 - math.sin(math.pi * i / 8) * 9.0, 8.4 * math.cos(math.pi * i / 8)) for i in range(9)]
    k.grid(stone, [[(x, y, z) for x, z in inner] for y in (N - 0.2, 25.2)], angle=20)
    k.poly(roof, *[(x, 25.2, z) for x, z in inner], (6, 25.2, -8.4), (6, 25.2, 8.4))
    for z, e in ((-8.4, -1), (8.4, 1)):
        W = facing(-20, z, 0, e)
        ledge(k, trim, W, -26, 26, 24.6, 0.5, 0, 0.4)
        for s in spread(-26, 26, 7.4):
            k.poly(dark, *disc(W, 1.1, 0.06, s, 22.0, 12))
            k.grid(trim, [disc(W, q, d, s, 22.0, 12) for q, d in ((1.1, 0.05), (1.15, 0.2), (1.45, 0.2), (1.5, 0))], True, 30)
            k.box(stone, (0.9, 4.6, 7.0), (s + 3.7, N - 0.4, 3.2), W, 0.5)
    # ---- the two old bell towers by the crossing: eight sides, flat tops, one with its iron bell-cage.
    for e in (-1, 1):
        x, z, r = -29.5, e * 17.4, 4.6
        k.turned(stone, [(r, 0), (r, 8), (r, 16), (r, 24), (r, 33), (r, 43.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        apo = r * math.cos(TAU / 16)
        for i in range(8):
            a = TAU * i / 8
            W = facing(x + math.cos(a) * apo, z + math.sin(a) * apo, math.cos(a), math.sin(a))
            lancet(k, trim, dark, W, 0, 34.2, 41.4, 0.85, 0.06, 0.3, 1)
            for y in (24.4, 32.8, 43.0):
                ledge(k, trim, W, -1.95, 1.95, y, 0.5, 0, 0.36)
            rail(k, trim, W, -1.8, 1.8, 43.6, 1.3, -0.1, 0.75)
            b = a + TAU / 16
            k.box(trim, (0.5, 45.5, 0.5), (x + math.cos(b) * r, 0, z + math.sin(b) * r))
        k.poly(roof, *[(x + math.cos(TAU * (i + 0.5) / 8) * r, 43.6, z + math.sin(TAU * (i + 0.5) / 8) * r) for i in range(8)])
        if e > 0:
            for i in range(8):
                a = TAU * i / 8
                k.pipe(iron, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in ((1.7, 43.6), (1.7, 47.6), (1.35, 49.6), (0.25, 51.4), (0.08, 54.2))], 0.09, 4)
            k.turned(iron, [(0.8, 46.2), (0.7, 47.2), (0.3, 48.0)], 10, (x, 0, z))
            for y in (45.6, 47.6):
                k.turned(iron, [(1.75, y), (1.75, y + 0.16)], 8, (x, 0, z), angle=20)

    # ---- the cloister on its south-west side: a plain wall outside, pointed arches round its palms within.
    C, c = 9.4, (-35.8, 26.4, -63.4, -20.0)
    cube(k, stone, *c, 0, C, 5, False)
    ix0, ix1, iz0, iz1 = -26, 17, -55, -29
    k.grid(roof, [[(x, C, z) for x, z in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))] for a0, a1, b0, b1 in (c, (ix0, ix1, iz0, iz1))], True, 20)
    for name, W, half in onto(*c):
        if name == "S":
            continue
        ledge(k, trim, W, -half, half, C - 0.5, 0.6, 0, 0.35)
        for s in spread(-half, half, 7.0):
            k.box(stone, (1.1, C + 0.6, 0.7), (s - 3.5, 0, 0.2), W)
            lancet(k, trim, dark, W, s, 3.6, 7.6, 0.6, 0.06, 0.26, 1)
    for x, z, ax, az, h in (((ix0 + ix1) / 2, iz0, 0, 1, 21.5), ((ix0 + ix1) / 2, iz1, 0, -1, 21.5), (ix0, (iz0 + iz1) / 2, 1, 0, 13), (ix1, (iz0 + iz1) / 2, -1, 0, 13)):
        W = facing(x, z, ax, az)
        wall(k, stone, W, -h, h, 0, C, 0, 5)
        for s in spread(-h, h, 5.4):
            lancet(k, trim, dark, W, s, 0.6, 7.6, 1.9, 0.06, 0.32, 3)
            k.box(stone, (0.8, C, 0.8), (s - 2.7, 0, 0.2), W)
    k.poly(leaf, (ix0, 0.15, iz0), (ix1, 0.15, iz0), (ix1, 0.15, iz1), (ix0, 0.15, iz1))
    for x, z in ((-18, -48), (-14, -36), (-4, -42), (6, -49), (10, -35)):
        k.pipe(old, [(x, 0, z), (x + 0.3, 11, z + 0.2)], [0.3, 0.2], 6)
        for i in range(9):
            a = TAU * i / 9
            k.grid(leaf, [[(x + 0.3 + math.cos(a + w) * q, y, z + 0.2 + math.sin(a + w) * q) for w in (-0.12, 0.12)] for q, y in ((0.2, 11), (1.8, 11.9), (3.3, 10.2))], angle=30)
    return k.node("barcelona-cathedral", 7, 0.44)


# ------------------------------------------------------------------------ the Palau Nacional and its cascades
def palau():
    # x north-north-west down the hill to the Plaça d'Espanya, z to the right (east-north-east). Front at 65, middle block at 73.
    k = Kit()
    rnd = random.Random(1929)
    stone, trim, old = mat("pn_stone", 0xD3B68C, 0.93), mat("pn_trim", 0xE2CDA8, 0.9), mat("pn_old", 0xB4976E, 0.95)
    glass, dark = mat("pn_glass", 0x46525A, 0.35, 0.2), mat("pn_dark", 0x3A3833, 0.6)
    tile, lead = mat("pn_tile", 0x9B7D5E, 0.85), mat("pn_lead", 0x8F8C84, 0.8)
    water, foam, hedge = mat("pn_water", 0x86AEBB, 0.12, 0.1), mat("pn_foam", 0xE3EEF0, 0.5), mat("pn_hedge", 0x4C6B38, 0.98)

    def cornice(F, a, b, y, d=0.8, h=1.0):
        k.cornice(trim, F, a, b, [(0, y - h), (0.2, y - h), (0.2, y - h * 0.55), (d * 0.5, y - h * 0.35), (d, y - h * 0.12), (d, y + 0.15), (0, y + 0.3)])

    def storeys(F, half, n, H, arches=True):
        """Two storeys: rusticated below with square windows, tall arched windows over them between pilasters."""
        wall(k, stone, F, -half, half, 0, H, 0, 4.4)
        k.box(trim, (2 * half, 1.0, 0.4), (0, 0, 0.05), F)
        for y in (1.9, 2.9, 3.9, 4.9):
            k.poly(old, *[F(s, y + a, 0.03) for s, a in ((-half, 0), (half, 0), (half, 0.09), (-half, 0.09))])
        ledge(k, trim, F, -half, half, 6.2, 0.6, 0, 0.35)
        bay = 2 * half / n
        for i in range(n):
            s = -half + bay * (i + 0.5)
            pane(k, trim, glass, F, s, 2.0, min(0.9, bay * 0.2), 2.8, 0.26, 0.02)
            if arches:
                w = min(1.15, bay * 0.24)
                arched(k, trim, F, s, 7.6, 13.4, w + 0.32, 0.1, 9)
                arched(k, glass, F, s, 7.9, 13.0, w, 0.17, 9)
                k.poly(trim, F(s - 0.06, 7.9, 0.22), F(s + 0.06, 7.9, 0.22), F(s + 0.06, 12.8, 0.22), F(s - 0.06, 12.8, 0.22))
                k.poly(trim, F(s - w, 11.6, 0.22), F(s + w, 11.6, 0.22), F(s + w, 11.8, 0.22), F(s - w, 11.8, 0.22))
                k.box(trim, (0.5, 0.9, 0.4), (s, 13.2, 0.1), F)
        for i in range(n + 1):
            s = max(-half + 0.5, min(half - 0.5, -half + bay * i))
            upright(k, trim, F, s, 6.8, H - 1.6, 0.95, 0, 0.32)
            k.box(trim, (1.25, 0.8, 0.6), (s, H - 2.3, 0.15), F)
        cornice(F, -half, half, H, 0.9, 1.5)

    # ---- the wings, their balustrades and urns.
    W_ = 17.4
    for e in (-1, 1):
        F = facing(64.6, e * 42.6, 1, 0)
        storeys(F, 21.6, 7, W_)
        rail(k, trim, F, -21.6, 21.6, W_ + 0.3, 1.3, -0.3, 0.85)
        for s in spread(-21.6, 21.6, 6.17):
            x, _, z = F(s, 0, -0.3)
            urn(k, trim, x, W_ + 1.5, z, 1.7)
        k.poly(lead, (-52, W_ + 0.2, e * 20), (64.6, W_ + 0.2, e * 20), (64.6, W_ + 0.2, e * 66), (-52, W_ + 0.2, e * 66))
        G = facing(6, e * 49.5, 0, e)
        storeys(G, 57.5, 17, W_)
        # The pavilion at the wing's end: a gable to the front, a small dome.
        z0, z1 = sorted((e * 63.6, e * 84.4))
        x0, x1 = 33.0, 71.6
        for name, P, half in onto(x0, x1, z0, z1):
            storeys(P, half, 3 if half < 12 else 6, 19.4)
        k.poly(lead, (x0, 19.6, z0), (x1, 19.6, z0), (x1, 19.6, z1), (x0, 19.6, z1))
        P = facing(x1, (z0 + z1) / 2, 1, 0)
        k.add(stone, [P(-9.6, 19.6, 0), P(9.6, 19.6, 0), P(0, 23.6, 0)], [(0, 1, 2)])
        for q in (-1, 1):
            k.grid(trim, [[P(q * 10.6, 19.5, d), P(0, 24.2, d)] for d in (0.8, -4)] + [[P(q * 9.2, 19.3, 0.8), P(0, 23.3, 0.8)]], angle=20)
        slated(k, tile, x0 + 24, x1 + 0.6, z0 - 0.4, z1 + 0.4, 19.6, 24.0, 0, "x")
        cx, cz = 49.0, (z0 + z1) / 2
        cube(k, stone, cx - 6.4, cx + 6.4, cz - 6.4, cz + 6.4, 19.4, 22.4, 4)
        k.turned(stone, [(5.4, 22.4), (5.4, 26.4), (5.9, 26.7), (5.9, 27.2), (5.2, 27.4)], 16, (cx, 0, cz), angle=30)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            Q = facing(cx + math.cos(a) * 5.35, cz + math.sin(a) * 5.35, math.cos(a), math.sin(a))
            arched(k, dark, Q, 0, 23.1, 25.9, 0.75, 0.14, 7)
            k.column(trim, Q, 2.05, 0.1, 22.4, 26.5, 0.3, 6)
        k.turned(tile, [(5.2, 27.3), (5.0, 29.2), (4.2, 31.2), (2.8, 32.8), (1.3, 33.6)], 16, (cx, 0, cz))
        k.turned(trim, [(1.3, 33.5), (1.5, 33.8), (1.0, 34.1), (1.0, 36.0), (1.35, 36.3), (0.7, 37.2), (0.1, 39.4)], 8, (cx, 0, cz), angle=25)

    # ---- the middle: a gabled tower each side, three great arches behind paired columns between them, an attic with its own gable.
    for e in (-1, 1):
        z0, z1 = sorted((e * 13.8, e * 21.8))
        for name, P, half in onto(44, 73.4, z0, z1):
            if name == "W":
                continue
            wall(k, stone, P, -half, half, 0, 25.4, 0, 4)
            k.box(trim, (2 * half, 1.2, 0.4), (0, 0, 0.05), P)
            ledge(k, trim, P, -half, half, 6.2, 0.6, 0, 0.4)
            ledge(k, trim, P, -half, half, 17.0, 0.9, 0, 0.6)
            for s in ((-half + 0.6, half - 0.6) if half < 6 else spread(-half - 3, half + 3, 5.8)):
                if abs(s) < half:
                    upright(k, trim, P, s, 6.8, 24.0, 1.1, 0, 0.35)
            for s in ((0,) if half < 6 else spread(-half, half, 7.2)):
                pane(k, trim, glass, P, s, 2.0, 1.1, 3.0, 0.3, 0.02)
                arched(k, trim, P, s, 8.0, 14.6, 1.6, 0.1, 10)
                arched(k, glass, P, s, 8.4, 14.2, 1.2, 0.17, 10)
                k.box(trim, (3.4, 0.35, 0.8), (s, 7.6, 0.25), P)
                k.poly(trim, P(s - 0.06, 8.4, 0.22), P(s + 0.06, 8.4, 0.22), P(s + 0.06, 14, 0.22), P(s - 0.06, 14, 0.22))
                pane(k, trim, glass, P, s, 19.4, 0.85, 2.6, 0.3, 0.02)
            cornice(P, -half, half, 25.4, 1.0, 1.4)
        P = facing(73.4, (z0 + z1) / 2, 1, 0)
        k.add(stone, [P(-4.4, 25.5, 0.1), P(4.4, 25.5, 0.1), P(0, 27.9, 0.1)], [(0, 1, 2)])
        k.poly(old, P(-2.6, 25.9, 0.16), P(2.6, 25.9, 0.16), P(0, 27.2, 0.16))
        slated(k, tile, 46, 74.4, z0 - 1.0, z1 + 1.0, 25.6, 28.6, 0, "x")
        for q in (-1, 1):
            k.grid(trim, [[P(q * 5.2, 25.4, d), P(0, 28.4, d)] for d in (1.05, 0.0)] + [[P(q * 4.4, 25.4, 1.05), P(0, 27.8, 1.05)]], angle=20)
    F = facing(69.0, 0, 1, 0)
    wall(k, stone, F, -13.8, 13.8, 0, 6.4, 0, 4)
    for s in (-8.6, 0, 8.6):
        half = 3.3 if s == 0 else 2.6
        a, b = (s - 4.3, s + 4.3) if s == 0 else (sorted((s, s / 2))[0] if s > 0 else -13.8, sorted((s, s / 2))[1] if s < 0 else 13.8)
        k.arch(stone, F, a, b, 6.4, 17.4, s, half, 11.6 - (0 if s else 0.2), None, 1.6, 12, (0.4, 0.25), glass, False, trim)
        for q in (-0.33, 0.33):
            k.box(trim, (0.14, 8.0, 0.16), (s + q * 2 * half * 0.5, 6.6, -1.45), F)
        k.box(trim, (2 * half, 0.2, 0.18), (s, 11.4, -1.45), F)
        for y, w in ((0.6, 1.0),):
            arched(k, dark, F, s, y, 4.8, 1.3, 0.08, 8)
            hoop(k, trim, F, s, 3.5, 1.3, 0.35, 0, 0.25, 8)
    for s in (-13.0, -4.75, 4.75, 13.0):
        for q in (-0.75, 0.75) if abs(s) < 10 else (0,):
            k.column(trim, F, s + q, 1.7, 6.6, 16.2, 0.55, 12)
        k.box(trim, (3.2 if abs(s) < 10 else 1.8, 6.6, 2.2), (s, 0, 1.6), F)
        k.box(stone, (3.0 if abs(s) < 10 else 1.6, 0.9, 2.0), (s, 16.2, 1.2), F)
    k.cornice(trim, F, -13.8, 13.8, [(0, 16.9), (2.3, 16.9), (2.3, 17.7), (2.9, 18.1), (2.9, 18.6), (0, 18.8)])
    rail(k, trim, F, -13.8, 13.8, 6.6, 1.1, 2.6, 0.8)
    k.box(trim, (27.6, 0.4, 2.8), (0, 6.3, 1.4), F)
    A = facing(66.5, 0, 1, 0)
    wall(k, stone, A, -13.8, 13.8, 17.4, 23.2, 0, 4)
    cornice(A, -13.8, 13.8, 23.2, 0.8, 1.1)
    for s in spread(-13.8, 13.8, 3.95):
        pane(k, trim, glass, A, s, 19.2, 0.75, 2.0, 0.25)
    k.add(stone, [A(-8.4, 23.4, 0.2), A(8.4, 23.4, 0.2), A(0, 27.2, 0.2)], [(0, 1, 2)])
    for q in (-1, 1):
        k.grid(trim, [[A(q * 9.2, 23.3, d), A(0, 27.7, d)] for d in (0.9, -5)] + [[A(q * 8.2, 23.3, 0.9), A(0, 27.0, 0.9)]], angle=20)
    slated(k, tile, 52, 67.2, -9.2, 9.2, 23.3, 27.7, 0, "x")
    for s in (-1.5, 1.5):
        x, _, z = A(s, 0, 0.5)
        statue(k, trim, (x, 23.8, z), 1.9, triangles=90)
    k.poly(lead, (30, 23.2, -13.8), (66.5, 23.2, -13.8), (66.5, 23.2, 13.8), (30, 23.2, 13.8))
    # The dome: a square foot, a drum ringed with columns, ribs over brown tiles, the lantern.
    cx = 45.5
    cube(k, stone, cx - 12, cx + 12, -12, 12, 22, 28.6, 4)
    for name, P, half in onto(cx - 12, cx + 12, -12, 12):
        cornice(P, -half, half, 28.6, 0.8, 1.1)
        rail(k, trim, P, -half, half, 28.9, 1.2, -0.2, 0.9)
    for a in (-1, 1):
        for b in (-1, 1):
            urn(k, trim, cx + a * 11.6, 30, b * 11.6, 2.6)
    r = 9.4
    k.turned(stone, [(r + 0.9, 28.6), (r + 0.9, 30.4), (r, 30.6), (r, 38.4)], 32, (cx, 0, 0), angle=30)
    for i in range(16):
        a = TAU * i / 16
        Q = facing(cx + math.cos(a) * r, math.sin(a) * r, math.cos(a), math.sin(a))
        arched(k, trim, Q, 0, 31.4, 36.6, 0.95, 0.1, 8)
        arched(k, glass, Q, 0, 31.7, 36.3, 0.68, 0.16, 8)
        a += TAU / 32
        Q = facing(cx + math.cos(a) * r, math.sin(a) * r, math.cos(a), math.sin(a))
        for s in (-0.42, 0.42):
            k.column(trim, Q, s, 0.55, 30.6, 38.2, 0.3, 7)
        x, _, z = Q(0, 0, 0.6)
        urn(k, trim, x, 39.6, z, 1.5)
    k.turned(trim, [(r, 37.9), (r + 1.0, 38.2), (r + 1.0, 38.7), (r + 1.35, 39.1), (r + 1.35, 39.5), (r - 0.2, 39.7)], 32, (cx, 0, 0), angle=30)
    dome = [(9.2, 39.5), (9.15, 41.6), (8.75, 43.8), (8.0, 45.9), (6.9, 47.8), (5.4, 49.4), (3.7, 50.6), (2.3, 51.2)]
    k.turned(tile, dome, 32, (cx, 0, 0))
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(trim, [(cx + math.cos(a) * (q + 0.04), y, math.sin(a) * (q + 0.04)) for q, y in dome], [0.3] * 5 + [0.25, 0.2, 0.16], 4)
        if i % 2:
            a += TAU / 32
            q = 8.3
            Q = facing(cx + math.cos(a) * q, math.sin(a) * q, math.cos(a), math.sin(a))
            k.box(trim, (1.1, 1.5, 1.2), (0, 44.6, -0.1), Q)
            k.poly(dark, Q(-0.3, 44.8, 0.55), Q(0.3, 44.8, 0.55), Q(0.3, 45.8, 0.55), Q(-0.3, 45.8, 0.55))
    k.turned(trim, [(2.4, 51.0), (2.9, 51.3), (2.9, 51.8), (1.9, 52.0)], 16, (cx, 0, 0), angle=30)
    k.turned(dark, [(1.35, 51.9), (1.35, 55.6)], 8, (cx, 0, 0))
    for i in range(8):
        a = TAU * i / 8
        k.column(trim, facing(cx, 0, 1, 0), math.sin(a) * 1.75, math.cos(a) * 1.75, 51.9, 55.7, 0.22, 6)
    k.turned(trim, [(1.6, 55.5), (2.25, 55.7), (2.25, 56.2), (1.7, 56.4), (1.5, 57.6), (0.9, 58.6), (0.5, 59.0), (0.6, 59.6), (0.2, 60.4), (0.04, 63.0)], 12, (cx, 0, 0), angle=30)

    # ---- the four towers round the great hall, stage on stage like Santiago's.
    for x, z in ((12, 43), (12, -43), (-44, 40), (-44, -40)):
        cube(k, stone, x - 6, x + 6, z - 6, z + 6, 0, 30.5, 5)
        for name, P, half in onto(x - 6, x + 6, z - 6, z + 6):
            ledge(k, trim, P, -half, half, 18.0, 0.7, 0, 0.5)
            cornice(P, -half, half, 30.5, 1.1, 1.8)
            for s in (-half + 0.8, half - 0.8):
                upright(k, trim, P, s, 18, 29, 1.4, 0, 0.3)
            for s in (-2.4, 0, 2.4):
                pane(k, trim, dark, P, s, 26.2, 0.45, 1.2, 0.2, 0, False)
            pane(k, trim, dark, P, 0, 20.6, 0.7, 2.4, 0.3, 0, False)
        for a in (-1, 1):
            for b in (-1, 1):
                urn(k, trim, x + a * 5.7, 31, z + b * 5.7, 2.8)
                k.box(trim, (1.5, 5.4, 1.5), (x + a * 3.4, 30.7, z + b * 3.4))
                urn(k, trim, x + a * 3.4, 36.6, z + b * 3.4, 2.0)
        k.turned(stone, [(4.4, 30.6), (4.4, 36.4), (5.0, 36.8), (5.0, 37.3), (3.6, 37.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * i / 8
            Q = facing(x + math.cos(a) * 4.07, z + math.sin(a) * 4.07, math.cos(a), math.sin(a))
            arched(k, dark, Q, 0, 31.4, 35.6, 0.85, 0.1, 7)
            hoop(k, trim, Q, 0, 34.75, 0.85, 0.3, 0, 0.25, 7)
        k.turned(stone, [(3.0, 37.4), (3.0, 41.2), (3.5, 41.6), (3.5, 42.1), (2.6, 42.6), (1.9, 43.8)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * i / 8
            Q = facing(x + math.cos(a) * 2.77, z + math.sin(a) * 2.77, math.cos(a), math.sin(a))
            arched(k, dark, Q, 0, 38.2, 40.8, 0.55, 0.08, 6)
        k.turned(trim, [(1.7, 43.6), (1.7, 46.4), (2.1, 46.7), (2.1, 47.1), (1.5, 47.5), (1.2, 48.6), (0.6, 49.4), (0.45, 50.4), (0.08, 53.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)

    # ---- the great oval hall behind, and the block at the back.
    B = facing(-52, 0, -1, 0)
    storeys(B, 49.5, 13, W_)
    k.turned(stone, [(36.5, 17), (36.5, 21.5), (37.2, 21.8), (37.2, 22.3), (36, 22.4)], 40, (-16, 0, 0), (0.92, 1.0), angle=25)
    k.turned(lead, [(36.0, 22.3), (31, 25.6), (22, 28.4), (10, 29.9), (0.2, 30.2)], 40, (-16, 0, 0), (0.92, 1.0))
    for name, P, half in onto(-73.5, -52, -17.5, 17.5):
        if name != "E":
            storeys(P, half, 4 if half < 12 else 6, 14.6)
    k.poly(lead, (-73.5, 14.8, -17.5), (-52, 14.8, -17.5), (-52, 14.8, 17.5), (-73.5, 14.8, 17.5))

    # ---- the terrace before it, its balustrade and lamps; the cascades down the hill, clipped hedges on both sides.
    T = facing(88, 0, 1, 0)
    cube(k, trim, 72, 88, -30, 30, -6, 0.25, 6)
    for a, b in ((-30, -5.5), (5.5, 30)):
        rail(k, trim, T, a, b, 0.25, 1.1, -0.4, 0.9)
    for s in (-30, -17, -5.5, 5.5, 17, 30):
        k.box(trim, (1.3, 1.6, 1.3), (s, 0.2, -0.4), T)
        x, _, z = T(s, 0, -0.4)
        urn(k, trim, x, 1.8, z, 1.4)
    slope = ((60, 0), (90, -1.0), (120, -7.6), (150, -13.6), (180, -18.6), (210, -25.2), (240, -29.6))

    def ground(x):
        for (a, p), (b, q) in zip(slope, slope[1:]):
            if x <= b:
                return mix(p, q, (x - a) / (b - a))
        return slope[-1][1]

    for x0, x1, w, top, foot in ((101, 121, 14, -2.0, -9.8), (131, 146, 13.5, -9.6, -15.2), (166, 176, 12.5, -15.0, -19.6), (182, 192, 12.5, -18.6, -23.2), (198, 210, 12.5, -22.0, -27.4)):
        cube(k, old, x0, x1, -w - 1.6, w + 1.6, foot - 3, top - 0.3, 5)
        k.poly(water, (x0 + 0.8, top - 0.12, -w), (x1, top - 0.12, -w), (x1, top - 0.12, w), (x0 + 0.8, top - 0.12, w))
        for z in (-w - 0.8, w + 0.8):
            k.box(trim, (x1 - x0 + 0.8, 0.9, 1.7), ((x0 + x1) / 2, top - 0.4, z))
            k.box(trim, (1.9, 2.2, 2.1), (x1 - 0.4, top - 0.4, z))
            urn(k, trim, x1 - 0.4, top + 1.8, z, 1.5)
        # The falling sheet: strands of white over the wall, bellied out a little.
        P = facing(x1, 0, 1, 0)
        n = round(2 * w / 0.7)
        for i in range(n):
            a, b = -w + 2 * w * i / n, -w + 2 * w * (i + 1) / n
            q = rnd.uniform(0.3, 0.55)
            k.grid(foam if (i * 7) % 5 < 3 else water, [[P(a, y, d * q), P(b, y, d * q)] for y, d in ((top - 0.1, 0.0), (top - 0.35, 0.8), (mix(top, foot, 0.5), 1.4), (foot, 1.8))], angle=40)
        cube(k, trim, x1, x1 + 6.5, -w - 1, w + 1, foot - 3, foot + 0.1, 6)
        k.poly(water, (x1 + 0.1, foot + 0.22, -w), (x1 + 5.8, foot + 0.22, -w), (x1 + 5.8, foot + 0.22, w), (x1 + 0.1, foot + 0.22, w))
        for i in range(12):
            k.ball(foam, rnd.uniform(0.4, 0.8), (x1 + 0.9 + rnd.random(), foot + 0.2, rnd.uniform(-w + 0.6, w - 0.6)), (1.1, 0.5, 1.4), 6, 3)
    for e in (-1, 1):
        for i, x in enumerate(spread(104, 226, 6.3)):
            if 146 < x < 168:
                continue
            for j, z in enumerate((20.5, 26.5)):
                tall = 4.2 if (i + j) % 2 else 2.8
                k.box(hedge, (2.8, tall + 2.4, 2.8), (x + j * 2.0, ground(x + j * 2.0) - 2.4, e * z), None, 0.94)
    return k.node("palau-nacional", 7, 0.46)


# ------------------------------------------------------------------------ Puig i Cadafalch's four columns
def columns():
    k = Kit()
    stone, trim = mat("qc_stone", 0xDED3BC, 0.92), mat("qc_trim", 0xE8DFCB, 0.9)
    for i in range(4):
        w = 0.5 * i
        k.box(trim, (7.4 - 2 * w, 0.42, 34 - 2 * w), (0, 0.42 * i, 0))
    k.box(stone, (4.2, 1.3, 30.4), (0, 1.68, 0))
    k.box(trim, (4.7, 0.35, 30.9), (0, 2.9, 0))
    for z in (-12.6, -4.2, 4.2, 12.6):
        k.box(trim, (3.3, 0.7, 3.3), (0, 3.2, z))
        k.turned(trim, [(1.55, 3.9), (1.6, 4.15), (1.45, 4.4), (1.3, 4.55), (1.42, 4.8), (1.2, 5.0)], 20, (0, 0, z))
        n = 20
        rows = []
        for y, r in ((5.0, 1.17), (11, 1.14), (17, 1.05), (22.4, 0.97)):
            rows.append([(math.cos(TAU * j / (2 * n)) * r * (1 if j % 2 else 0.94), y, z + math.sin(TAU * j / (2 * n)) * r * (1 if j % 2 else 0.94)) for j in range(2 * n)])
        k.grid(stone, rows, True, 30)
        k.turned(trim, [(1.0, 22.3), (1.2, 22.6), (1.3, 22.9), (1.3, 23.1)], 20, (0, 0, z))
        for e in (-1, 1):
            for d in (-1.1, 1.1):
                P = facing(d, z, 1 if d > 0 else -1, 0)
                q = [disc(P, r, t, e * 1.22, 22.75, 12) for r, t in ((0.66, -0.5), (0.66, 0.18), (0.42, 0.18), (0.42, 0.1), (0.2, 0.1), (0.2, 0.2), (0.02, 0.2))]
                k.grid(trim, q, True, 30)
        k.box(trim, (2.7, 0.55, 3.2), (0, 23.05, z))
        k.box(trim, (3.0, 0.3, 3.5), (0, 23.6, z))
    for z in (-15.6, 15.6):
        k.box(stone, (4.6, 1.8, 2.4), (0, 1.6, z))
        urn(k, trim, 0, 3.4, z, 2.0)
    return k.node("quatre-columnes", 6, 0.5)


# ------------------------------------------------------------------------ the Magic Fountain
def fountain():
    k = Kit()
    stone, rim = mat("fm_stone", 0xB9B2A4, 0.93), mat("fm_rim", 0xD2CCBE, 0.9)
    water, foam = mat("fm_water", 0x5A97AC, 0.1, 0.1), mat("fm_foam", 0xEDF4F6, 0.45)
    S = (0.82, 1.0)
    for r, y, m in ((30, 0.75, None), (19, 1.5, None), (10, 2.4, None)):
        k.turned(stone, [(r, 0), (r, y), (r - 0.9, y + 0.12), (r - 1.0, y - 0.5)], 48, (0, 0, 0), S, angle=30)
        k.turned(rim, [(r + 0.15, y - 0.12), (r + 0.15, y + 0.16), (r - 0.95, y + 0.16)], 48, (0, 0, 0), S, angle=30)
        k.turned(water, [(r - 0.9, y - 0.18), (0.1, y - 0.18)], 48, (0, 0, 0), S)

    def jet(x, z, y, h, r, lean=(0, 0)):
        """A plume: thin at the nozzle, fat and white where it turns over."""
        lx, lz = lean
        rows = []
        for t, q in ((0, 0.35), (0.45, 0.6), (0.8, 1.15), (0.95, 1.0), (1.0, 0.1)):
            cx, cz = x + lx * t * t, z + lz * t * t
            rows.append([(cx + math.cos(TAU * j / 6) * r * q, y + h * t, cz + math.sin(TAU * j / 6) * r * q) for j in range(6)])
        k.grid(foam, rows, True, 60)

    def fall(x, z, y, h, out, turn, r):
        """An arch of water leaning outward."""
        c, s = math.cos(turn), math.sin(turn)
        k.pipe(foam, [(x + c * out * t, y + h * 4 * t * (1 - t) * 1.0, z + s * out * t) for t in (0, 0.15, 0.35, 0.55, 0.75, 0.9, 1.0)], [r * 0.6, r * 0.8, r, r * 1.2, r * 1.4, r * 1.6, r * 1.8], 5)

    for i in range(28):
        a = TAU * i / 28
        jet(math.cos(a) * 25.5 * S[0], math.sin(a) * 25.5, 0.6, 3.6, 0.32, (-math.cos(a) * 1.4, -math.sin(a) * 1.4))
    for i in range(24):
        a = TAU * i / 24
        fall(math.cos(a) * 9.6 * S[0], math.sin(a) * 9.6, 2.3, 5.4, 7.2, a, 0.2)
    for i in range(18):
        a = TAU * i / 18
        jet(math.cos(a) * 7.0 * S[0], math.sin(a) * 7.0, 2.3, 9.5, 0.5, (math.cos(a) * 2.6, math.sin(a) * 2.6))
    for i in range(9):
        a = TAU * i / 9
        jet(math.cos(a) * 3.2, math.sin(a) * 3.2, 2.3, 14.5, 0.6, (math.cos(a) * 1.4, math.sin(a) * 1.4))
    jet(0, 0, 2.3, 19, 0.85)
    return k.node("font-magica", 6, 0.6)


# ------------------------------------------------------------------------ the two brick towers at the Plaça d'Espanya
def tower():
    k = Kit()
    brick, stone, trim = mat("tv_brick", 0xA85C42, 0.94), mat("tv_stone", 0xD9CDB6, 0.92), mat("tv_trim", 0xE4DAC6, 0.9)
    dark, copper, seam = mat("tv_dark", 0x33302D, 0.6), mat("tv_roof", 0x6D8F84, 0.8), mat("tv_seam", 0x8C4A36, 0.95)
    h = 3.6
    for name, F, half in onto(-4.7, 4.7, -4.7, 4.7):
        k.arch(stone, F, -4.7, 4.7, 0, 7.4, 0, 1.9, 3.9, None, 1.6, 10, (0.4, 0.25), dark, False, trim)
        for s in (-3.9, -2.75, 2.75, 3.9):
            k.column(trim, F, s, 0.55, 0.6, 6.2, 0.36, 9)
        k.box(trim, (9.6, 0.6, 1.4), (0, 0, 0.5), F)
        k.cornice(trim, F, -4.7, 4.7, [(0, 6.2), (0.95, 6.2), (0.95, 6.9), (1.3, 7.2), (1.3, 7.6), (0, 7.7)])
        rail(k, trim, F, -4.7, 4.7, 7.6, 1.1, 0.4, 0.75)
    k.poly(stone, (-4.7, 7.5, -4.7), (4.7, 7.5, -4.7), (4.7, 7.5, 4.7), (-4.7, 7.5, 4.7))
    for name, F, half in onto(-h, h, -h, h):
        wall(k, brick, F, -h, h, 7.4, 34.6, 0, 3.4)
        for s in (-h + 0.45, h - 0.45):
            upright(k, brick, F, s, 7.6, 33.6, 0.9, 0, 0.28)
        for s in (-1.2, 1.2):
            upright(k, brick, F, s, 8.6, 32.4, 0.55, 0, 0.2)
        for s in (-2.05, 0, 2.05):
            k.poly(seam, F(s - 0.5, 9.4, 0.04), F(s + 0.5, 9.4, 0.04), F(s + 0.5, 32.2, 0.04), F(s - 0.5, 32.2, 0.04))
            hoop(k, brick, F, s, 32.2, 0.55, 0.3, 0, 0.2, 6)
        for y in (13, 19, 25):
            k.poly(dark, F(-0.2, y, 0.08), F(0.2, y, 0.08), F(0.2, y + 1.3, 0.08), F(-0.2, y + 1.3, 0.08))
        k.cornice(trim, F, -h, h, [(0, 33.6), (0.5, 34.0), (0.5, 34.4), (1.1, 34.9), (1.1, 35.4), (0, 35.5)])
        rail(k, trim, F, -h - 0.9, h + 0.9, 35.4, 1.1, 0.8, 0.8)
        # The open bell stage: three arches a side.
        for s in (-2.2, 0, 2.2):
            k.arch(stone, F, s - 1.1, s + 1.1, 35.4, 41.0, s, 0.72, 39.2, 36.4, 0.7, 8, (0.16, 0.1), dark, False, trim)
        for s in (-3.2, -1.1, 1.1, 3.2):
            k.column(trim, F, s, 0.18, 36.4, 39.3, 0.2, 7)
        k.cornice(trim, F, -h, h, [(0, 40.4), (0.3, 40.7), (0.3, 41.0), (0.8, 41.4), (0.8, 41.8), (0, 41.9)])
        k.box(brick, (2 * h - 1.4, 1.6, 0.4), (0, 41.8, -0.8), F)
    k.poly(stone, (-h, 41.7, -h), (h, 41.7, -h), (h, 41.7, h), (-h, 41.7, h))
    k.turned(copper, [(3.7, 43.2), (3.9, 43.4), (0.25, 48.2)], 4, (0, 0, 0), turn=math.pi / 4, angle=20)
    k.turned(trim, [(0.3, 48.0), (0.45, 48.5), (0.1, 49.0), (0.05, 50.6)], 8, (0, 0, 0))
    return k.node("torre-veneciana", 7, 0.46)


BUILD = {"barcelona-cathedral": cathedral, "palau-nacional": palau, "quatre-columnes": columns, "font-magica": fountain, "torre-veneciana": tower}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

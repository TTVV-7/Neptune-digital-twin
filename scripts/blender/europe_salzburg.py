"""Salzburg's cathedral and the fortress over it for City Drive, as europe.py.
  python europe_salzburg.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402
from rome import horse  # noqa: E402


# ------------------------------------------------------------------------ the cathedral
def salzburg_cathedral():
    # x out of its front (west), z to the north. Its three round ends make a clover round the dome.
    k = Kit()
    pale, trim, rough = mat("sc_pale", 0xD9D0C3, 0.9), mat("sc_trim", 0xE4DCCF, 0.9), mat("sc_rough", 0xAFA594, 0.95)
    dark, lead, copper = mat("sc_dark", 0x2A2E33, 0.4, 0.2), mat("sc_lead", 0x4A4D52, 0.7, 0.15), mat("sc_copper", 0x7A9A8B, 0.75, 0.08)
    old, gold, bronze = mat("sc_old", 0x3E5A50, 0.65, 0.2), mat("sc_gold", 0xDDB24A, 0.35, 0.5), mat("sc_bronze", 0x3B3A34, 0.6, 0.3)
    door = mat("sc_door", 0x33302C, 0.7, 0.2)
    X = 47.0        # the front's middle
    TW, TZ = 7.0, 20.0
    # --- the front: three tall storeys of pale marble, three arches, statues, a curling gable, two towers
    wall(k, pale, facing(X, 0, 1, 0), -13, 13, 0, 36.5, 0, 3.4)
    F = facing(X, 0, 1, 0)
    for s, w, y in ((-7.0, 1.9, 7.6), (0, 2.1, 8.4), (7.0, 1.9, 7.6)):
        bowed(k, dark, trim, F, s, 0, y, w, 0.5, False, 8)
        k.box(trim, (2 * w + 2.4, 0.5, 0.9), (s, y + 0.8, 0.3), F)
    for s in (-7.0, 7.0, 0):
        pane(k, trim, dark, F, s, 13.0, 1.3, 3.6, 0.4)
        pane(k, trim, dark, F, s, 24.6 if s else 24.2, 1.3, 4.6, 0.4)
        k.poly(trim, F(s - 2.1, 30.0, 0.5), F(s + 2.1, 30.0, 0.5), F(s, 31.4, 0.5))
        k.box(trim, (4.2, 0.4, 0.6), (s, 29.7, 0.3), F)
    k.turned(gold, [(0.9, 32.2), (1.3, 33.0), (1.0, 33.9), (0.1, 34.6)], 8, (F(0, 0, 0.2)[0], 0, 0), scale=(0.3, 1))
    for s in (-11.6, -3.6, 3.6, 11.6):
        for y0, y1 in ((0.0, 21.6), (24.2, 35.0)):
            k.box(trim, (1.8, 1.2, 0.8), (s, y0, 0.3), F)
            k.box(trim, (1.3, y1 - y0 - 2.0, 0.5), (s, y0 + 1.2, 0.2), F)
            k.box(trim, (1.8, 1.0, 0.8), (s, y1 - 1.0, 0.3), F)
    for s in (-9.6, -4.6, 4.6, 9.6):        # (Peter, Paul, Rupert and Virgil before the doors; the four evangelists over them)
        k.box(trim, (1.5, 2.4, 1.5), (s, 0, 2.0), F)
        statue(k, trim, F(s, 2.4, 2.0), 4.6, math.pi / 2, triangles=260)
        if abs(s) < 5:
            statue(k, trim, F(s * 0.75, 24.0, 0.9), 3.4, math.pi / 2, triangles=220)
    for y, h, d in ((21.6, 0.9, 0.7), (22.9, 0.7, 1.1), (35.2, 0.9, 0.7), (36.4, 0.7, 1.2)):
        ledge(k, trim, F, -13, 13, y, h, 0, d)
    rail(k, trim, F, -13, 13, 23.6, 1.0, 0.7, 0.7)
    # (the gable)
    g = [(9.4, 37.0), (9.2, 38.6)] + [(9.2 - 4.2 * math.sin(math.pi / 2 * i / 6), 38.6 + 6.0 * (1 - math.cos(math.pi / 2 * i / 6))) for i in range(1, 7)] + [(5.0, 47.2), (5.6, 47.4), (5.6, 48.0), (0.0, 51.4)]
    full = [(-s, y) for s, y in g] + [(s, y) for s, y in g[-2::-1]]
    for d in (0.0, -1.6):
        k.poly(pale, *[F(s, y, d) for s, y in full])
    k.grid(trim, [[F(s, y, 0.3) for s, y in full], [F(s, y, -1.6) for s, y in full]], angle=30)
    ledge(k, trim, F, -5.4, 5.4, 46.8, 0.7, 0, 0.7)
    for s in (-1.5, 1.5):       # (two coats of arms)
        k.poly(rough, *disc(F, 1.3, 0.2, s, 42.6, 10))
        k.grid(trim, [disc(F, r, d, s, 42.6, 10) for r, d in ((1.25, 0.2), (1.4, 0.45), (1.7, 0.45), (1.8, 0.05))], True, 40)
    for s, y, t in ((0, 51.2, 4.6), (-8.6, 38.6, 4.2), (8.6, 38.6, 4.2)):
        k.box(trim, (1.2, 0.8, 1.2), (s, y - 0.4, -0.7), F)
        statue(k, trim, F(s, y + 0.4, -0.7), t, math.pi / 2, triangles=260)
    # the towers
    for e in (-1, 1):
        z = e * TZ
        cube(k, pale, X - 13.4, X + 0.8, z - TW, z + TW, 0, 55, 3.6)
        for nm, G, h in onto(X - 13.4, X + 0.8, z - TW, z + TW):
            for s in (-h + 1.0, h - 1.0, -h + 3.2, h - 3.2):
                for y0, y1 in ((0, 21.6), (24.2, 35), (38, 53)):
                    k.box(trim, (1.3, y1 - y0, 0.4), (s, y0, 0.14), G)
                    k.box(trim, (1.7, 0.9, 0.7), (s, y1 - 0.9, 0.24), G)
            for y, hh, d in ((21.6, 0.9, 0.7), (22.9, 0.8, 1.2), (35.2, 0.9, 0.7), (36.4, 0.8, 1.3), (53.2, 0.9, 0.7), (54.4, 0.8, 1.3)):
                ledge(k, trim, G, -h - d, h + d, y, hh, 0, d)
            pane(k, trim, dark, G, 0, 6.6, 1.0, 2.6, 0.3)
            pane(k, trim, dark, G, 0, 13.0, 1.1, 3.4, 0.35)
            pane(k, trim, dark, G, 0, 24.8, 1.2, 4.2, 0.35)
            clockface(k, rough, trim, gold, G, 32.4, 1.7, 0.2)
            bowed(k, dark, trim, G, 0, 40.4, 46.6, 1.5, 0.4, False, 8)
            k.poly(trim, G(-2.4, 48.2, 0.4), G(2.4, 48.2, 0.4), G(0, 49.8, 0.4))
            rail(k, trim, G, -h, h, 55.2, 1.1, 0.8, 0.8)
        c = (X - 6.3, 0, z)
        k.turned(pale, [(5.2, 55), (5.0, 62.4), (5.5, 62.8), (5.5, 63.6), (4.8, 63.8)], 8, c, turn=math.pi / 8, angle=25)
        for i in range(8):
            a = TAU * i / 8
            G = facing(c[0] + math.cos(a) * 4.72, z + math.sin(a) * 4.72, math.cos(a), math.sin(a))
            k.poly(dark, *[G(math.cos(TAU * j / 10) * 1.0, 60.2 + math.sin(TAU * j / 10) * 0.62, 0.12) for j in range(10)])
            pane(k, trim, dark, G, 0, 56.4, 0.7, 2.0, 0.2) if i % 2 == 0 else None
        k.turned(old, [(5.3, 63.6), (5.5, 64.8), (5.2, 66.6), (4.2, 68.4), (2.4, 69.6), (1.9, 70.2), (2.2, 70.4)], 16, c, angle=50)
        k.turned(old, [(1.5, 70.2), (1.5, 73.0), (2.2, 73.3), (1.9, 74.2), (0.8, 75.2), (0.35, 76.4), (0.12, 77.2)], 8, c, angle=40)
        for i in range(4):
            a = math.pi / 4 + TAU * i / 4
            G = facing(c[0] + math.cos(a) * 1.42, z + math.sin(a) * 1.42, math.cos(a), math.sin(a))
            bowed(k, dark, None, G, 0, 70.6, 72.8, 0.4, 0.1, False, 5)
        k.pipe(gold, [(c[0], 77, z), (c[0], 80.4, z)], 0.09, 5)
        k.box(gold, (0.12, 0.14, 1.5), (c[0], 79.2, z))
    # --- the nave: aisles of rough brown stone, a lead roof, oval windows over it
    N0, N1 = -6.0, 35.0
    for e in (-1, 1):
        G = facing((N0 + N1) / 2, e * 23, 0, e)
        h = (N1 - N0) / 2
        wall(k, rough, G, -h, h, 0, 18.5, 0, 3.4)
        for s in spread(-h, h, 7.4):
            pane(k, trim, dark, G, s, 11.2, 1.3, 3.6, 0.4)
            k.poly(dark, *[G(s + 2.0 * math.cos(math.pi * j / 8), 4.0 + 2.0 * math.sin(math.pi * j / 8), 0.06) for j in range(9)])
            k.grid(trim, [[G(s + r * math.cos(math.pi * j / 8), 4.0 + r * math.sin(math.pi * j / 8), 0.14) for j in range(9)] for r in (2.0, 2.4)], angle=30)
        ledge(k, trim, G, -h, h, 18.2, 0.6, 0, 0.6)
        k.grid(lead, [[(mix(N0, N1, j / 8), 18.7, e * 23.5) for j in range(9)], [(mix(N0, N1, j / 8), 24.2, e * 12) for j in range(9)]], angle=15)
        G = facing((N0 + N1) / 2, e * 12, 0, e)
        wall(k, rough, G, -h, h, 23, 30.0, 0, 3.4)
        for s in spread(-h, h, 7.4):
            k.poly(dark, *[G(s + 1.5 * math.cos(TAU * j / 12), 27.4 + 0.9 * math.sin(TAU * j / 12), 0.06) for j in range(12)])
            k.grid(trim, [[G(s + a * math.cos(TAU * j / 12), 27.4 + b * math.sin(TAU * j / 12), 0.14) for j in range(12)] for a, b in ((1.5, 0.9), (1.9, 1.3))], True, 30)
        ledge(k, trim, G, -h, h, 29.8, 0.5, 0, 0.5)
        k.grid(lead, [[(mix(N0 - 8, N1 + 3, j / 8), 30.2, e * 12.6) for j in range(9)], [(mix(N0 - 8, N1 + 3, j / 8), 34.6, 0) for j in range(9)]], angle=15)
    # --- the clover: three round ends with low copper cones, and the squares between them
    cx = -17.0
    cube(k, rough, cx - 13, cx + 13, -14, 14, 0, 30, 4)
    for ax, az, r, reach in ((0, 1, 13.0, 22.0), (0, -1, 13.0, 22.0), (-1, 0, 13.0, 21.0)):
        ox, oz = cx + ax * reach, az * reach
        a0 = math.atan2(az, ax)
        ring = [a0 + math.radians(d) for d in range(-90, 91, 18)]
        rows = [[(ox + math.cos(a) * r, y, oz + math.sin(a) * r) for a in ring] for y in (0, 4, 9, 14, 19, 24.5)]
        k.grid(rough, rows, angle=35)
        for y, d in ((9.4, 0.4), (24.0, 0.8)):
            k.grid(trim, [[(ox + math.cos(a) * (r + q), yy, oz + math.sin(a) * (r + q)) for a in ring] for q, yy in ((0, y), (d, y + 0.3), (d, y + 0.9), (0, y + 1.1))], angle=35)
        k.grid(copper, [[(ox + math.cos(a) * (r + 0.7), 25.0, oz + math.sin(a) * (r + 0.7)) for a in ring], [(ox + math.cos(a) * 0.4 - ax * 2, 30.4, oz + math.sin(a) * 0.4 - az * 2) for a in ring]], angle=14)
        for i in range(5):
            a = a0 + math.radians(-72 + 36 * i)
            G = facing(ox + math.cos(a) * r * 0.99, oz + math.sin(a) * r * 0.99, math.cos(a), math.sin(a))
            pane(k, trim, dark, G, 0, 11.6, 1.2, 3.6, 0.4)
            pane(k, trim, dark, G, 0, 18.0, 1.2, 3.4, 0.4)
            bowed(k, dark, trim, G, 0, 4.0, 6.4, 1.3, 0.3, False, 6)
        # the straight walls that join it to the middle
        for e in (-1, 1):
            if az:
                wall(k, rough, facing(cx + e * r, az * (14 + reach) / 2, e, 0), -(reach - 14) / 2, (reach - 14) / 2, 0, 24.5, 0, 4)
            else:
                wall(k, rough, facing(cx - (13 + reach) / 2, e * r, 0, e), -(reach - 13) / 2, (reach - 13) / 2, 0, 24.5, 0, 4)
        if az:
            k.grid(copper, [[(cx + e * (r + 0.7), 25.0, az * q) for q in (12, reach)] for e in (1,)] + [[(cx, 30.6, az * q) for q in (12, reach - 2)]] + [[(cx - r - 0.7, 25.0, az * q) for q in (12, reach)]], angle=14)
        else:
            k.grid(copper, [[(q, 25.0, r + 0.7) for q in (cx - 12, cx - reach)], [(q, 30.6, 0) for q in (cx - 12, cx - reach + 2)], [(q, 25.0, -r - 0.7) for q in (cx - 12, cx - reach)]], angle=14)
    k.poly(lead, *[(cx + a * 13.4, 30.05, b * 14.4) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    # the dome: an eight-sided drum with tall windows, a copper bowl with ribs, a lantern
    c = (cx, 0, 0)
    k.turned(rough, [(12.2, 29), (12.2, 34), (12.2, 39), (12.2, 43.6), (13.0, 44.0), (13.0, 45.0), (12.0, 45.2)], 8, c, turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * i / 8
        G = facing(cx + math.cos(a) * 11.28, math.sin(a) * 11.28, math.cos(a), math.sin(a))
        pane(k, trim, dark, G, 0, 35.2, 1.3, 5.2, 0.5)
        k.poly(trim, G(-2.4, 41.4, 0.4), G(2.4, 41.4, 0.4), G(0, 42.6, 0.4))
        for s in (-4.3, 4.3):
            k.box(trim, (0.8, 13.0, 0.3), (s, 30.4, 0.1), G)
    k.turned(copper, [(12.2 * math.cos(t) + (0.2 if t < 0.1 else 0), 45.0 + 12.8 * math.sin(t)) for t in [math.pi / 2 * i / 9 for i in range(9)]] + [(2.2, 57.6)], 24, c, angle=40)
    for i in range(8):
        a = TAU * i / 8 + math.pi / 8
        k.pipe(copper, [(cx + math.cos(a) * (12.35 * math.cos(t)), 45.0 + 12.95 * math.sin(t), math.sin(a) * (12.35 * math.cos(t))) for t in [math.pi / 2 * j / 8 for j in range(8)]], 0.28, 4)
    k.turned(trim, [(3.3, 56.8), (3.3, 58.0), (2.5, 58.2), (2.5, 63.6), (3.2, 64.0), (3.2, 64.7)], 8, c, turn=math.pi / 8, angle=25)
    for i in range(8):
        a = TAU * i / 8
        bowed(k, dark, trim, facing(cx + math.cos(a) * 2.33, math.sin(a) * 2.33, math.cos(a), math.sin(a)), 0, 58.8, 62.8, 0.55, 0.14, False, 6)
    k.turned(copper, [(3.3, 64.6), (2.7, 66.0), (1.2, 67.6), (0.5, 70.0), (0.14, 72.4)], 12, c, angle=45)
    k.turned(gold, [(0.1, 72.2), (0.5, 72.8), (0.1, 73.4), (0.05, 75.6)], 6, c)
    # --- the column of the Virgin on the square before it
    x = 88.0
    for i, (r, y) in enumerate(((6.4, 0.0), (5.6, 0.3), (4.8, 0.6))):
        k.turned(rough, [(r, y), (r, y + 0.3), (0.1, y + 0.3)], 8, (x, 0, 0), turn=math.pi / 8, angle=20)
    k.box(trim, (4.4, 1.2, 4.4), (x, 0.9, 0))
    k.box(pale, (3.0, 4.6, 3.0), (x, 2.1, 0))
    k.box(trim, (3.8, 0.6, 3.8), (x, 6.7, 0))
    for a in range(4):
        t = math.pi / 4 + a * TAU / 4
        statue(k, bronze, (x + math.cos(t) * 2.9, 1.6, math.sin(t) * 2.9), 3.2, t, triangles=260)
    k.turned(bronze, [(1.5, 7.3), (1.7, 8.4), (1.1, 9.4), (0.8, 10.2)], 9, (x, 0, 0), angle=50)
    statue(k, bronze, (x, 10.0, 0), 4.6, 0, triangles=420)
    # --- the Residenz fountain on the square to its north: a basin, horses breathing water, giants, bowl over bowl, a Triton
    fx, fz = 3.5, 67.0
    k.turned(trim, [(7.6, 0), (7.6, 0.4), (7.0, 0.5), (7.0, 1.4), (7.4, 1.5), (7.4, 1.8), (6.6, 1.8), (6.6, 1.1)], 16, (fx, 0, fz), angle=25)
    k.turned(mat("sc_water", 0x6F98A8, 0.12, 0.1), [(6.6, 1.35), (0.1, 1.35)], 16, (fx, 0, fz))
    k.turned(rough, [(3.2, 0.8), (2.8, 2.2), (2.0, 3.4), (1.3, 4.4), (0.8, 5.0)], 9, (fx, 0, fz), angle=50)
    for a in range(4):
        t = math.pi / 4 + a * TAU / 4
        horse(k, trim, (fx + math.cos(t) * 3.2, 1.6, fz + math.sin(t) * 3.2), 3.2, t, rear=0.4, triangles=300)
        t += math.pi / 4
        statue(k, trim, (fx + math.cos(t) * 1.2, 4.2, fz + math.sin(t) * 1.2), 3.0, t, triangles=260)
    for r, y in ((3.0, 7.2), (1.7, 10.0)):
        k.turned(trim, [(0.5, y - 0.9), (r * 0.7, y - 0.5), (r, y), (r * 1.04, y + 0.2), (r * 0.9, y + 0.1), (0.3, y - 0.1)], 14, (fx, 0, fz), angle=40)
    k.turned(trim, [(0.5, 7.0), (0.7, 8.0), (0.4, 9.2)], 8, (fx, 0, fz), angle=50)
    statue(k, trim, (fx, 10.0, fz), 3.0, 0, triangles=300)
    return k.node("salzburg-cathedral", 9.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ Hohensalzburg
# The hill's height over its top court, every 20 m: rows from 160 m north to 160 m south, columns from 240 m west to 240 m east.
HILL = """
55 52 34 16 16 16 15 17 14 15 15 14 17 17 17 17 16 17 19 18 18 16 19 23 28
57 61 63 44 26 26 26 25 21 22 22 24 25 27 29 30 36 37 34 34 33 31 31 32 34
59 63 66 70 49 40 38 36 35 32 33 37 43 41 40 38 50 67 59 48 44 42 40 37 36
58 63 65 75 72 58 52 50 48 47 47 51 48 54 56 56 69 78 72 60 52 46 42 39 38
56 62 65 75 74 68 66 64 61 58 57 62 65 69 71 74 85 90 83 70 58 50 44 40 38
54 59 64 70 72 73 70 69 73 78 76 74 78 83 86 91 94 96 87 77 63 53 46 38 35
55 60 63 65 67 70 73 82 94 104 105 102 104 107 106 110 108 101 91 80 66 52 39 27 24
48 50 59 62 66 70 81 98 112 121 122 121 121 121 120 119 112 102 86 69 52 32 27 19 11
40 43 48 55 58 72 86 103 119 124 122 121 120 120 119 113 99 83 65 52 38 25 17 12 6
31 33 39 50 58 67 83 101 115 121 120 119 118 116 109 96 78 66 53 41 28 23 15 6 3
24 26 33 46 59 64 75 92 108 114 116 115 113 109 94 75 63 53 43 33 25 15 11 4 3
20 21 30 45 58 63 70 81 93 98 105 103 92 85 71 58 50 42 34 25 18 11 7 4 3
18 20 27 41 54 56 60 68 76 78 80 80 67 58 50 44 38 31 24 19 16 11 7 3 3
17 18 23 35 48 49 49 54 59 60 58 54 50 46 39 33 28 23 20 16 11 9 5 4 3
16 16 19 28 43 43 38 40 42 44 43 38 35 31 27 24 21 18 15 12 8 5 5 4 3
16 15 16 18 33 31 25 25 28 29 29 24 22 23 22 21 19 15 12 10 6 5 4 3 3
16 15 15 15 17 17 16 16 17 17 20 20 18 16 15 14 13 10 8 6 6 4 3 3 3
"""
HILL = [[float(v) for v in row.split()] for row in HILL.strip().splitlines()]
TOP = 119.7


def slope(x, z):
    """The mapped ground at a spot, over the fortress's top court."""
    c, r = clamp((x + 240) / 20, 0, 23.99), clamp((z + 160) / 20, 0, 15.99)
    i, j = int(c), int(r)
    return mix(mix(HILL[j][i], HILL[j][i + 1], c - i), mix(HILL[j + 1][i], HILL[j + 1][i + 1], c - i), r - j) - TOP


def salzburg_fortress():
    # x east, z south, from the top court. White walls on a rock 100 m over the town.
    k = Kit()
    rnd = random.Random(3)
    white, wash = mat("sf_white", 0xE4E0D6, 0.93), mat("sf_wash", 0xD6D0C2, 0.94)
    grey, rock = mat("sf_grey", 0x938E83, 0.95), mat("sf_rock", 0x7D786E, 0.96)
    shingle, dark = mat("sf_shingle", 0x635D57, 0.88), mat("sf_dark", 0x2B2D30, 0.6, 0.1)
    red, copper = mat("sf_red", 0x8F2F2A, 0.8), mat("sf_copper", 0x5B8577, 0.75)
    wood = mat("sf_wood", 0x54473B, 0.9)

    def body(ring, eave, rise, m=white, inset=5.0, rows=(3.4, 7.0), step=5.2, deep=4.0, roof=shingle, gap=0.8, teeth=False):
        """A house on an outline: walls down into the rock, small windows in rows under the eaves, a low hipped roof."""
        for G, h in edges(ring):
            a, b, c = G(-h, 0, 0), G(h, 0, 0), G(0, 0, 0)
            foot = min(slope(p[0], p[2]) for p in (a, b, c)) - deep
            foot = min(foot, eave - 6)
            wall(k, m, G, -h, h, foot, eave, 0, 4.2)
            if h > 2.4:
                for n, down in enumerate(rows):
                    for s in spread(-h + 1.4, h - 1.4, step * (1 + 0.25 * n)):
                        y = eave - down + rnd.uniform(-0.3, 0.3)
                        if y > slope(*G(s, 0, 1)[::2]) + 1.4 and rnd.random() < 0.9:
                            w, t = (0.42, 0.95) if n else (0.36, 0.7)
                            k.poly(dark, G(s - w, y, 0.06), G(s + w, y, 0.06), G(s + w, y + t * 1.5, 0.06), G(s - w, y + t * 1.5, 0.06))
                            k.box(wash, (w * 2 + 0.5, 0.2, 0.3), (s, y - 0.2, 0.08), G)
            if teeth:
                for s in spread(-h, h, 2.6):
                    k.box(m, (1.4, 1.2, 0.8), (s, eave, -0.4), G)
        if rise:
            out, top = inward(ring, -gap), inward(ring, inset)
            k.grid(roof, [[(x, eave - 0.25, z) for x, z in out], [(x, eave + rise, z) for x, z in top]], True, 12)
            k.poly(roof, *[(x, eave + rise, z) for x, z in top])
            k.grid(wood, [[(x, eave - 0.3, z) for x, z in ring], [(x, eave - 0.28, z) for x, z in out]], True, 12)
        else:
            k.poly(grey, *[(x, eave, z) for x, z in ring])

    def tower(x, z, r, eave, rise, m=white, deep=4, sides=14, teeth=0, flare=0.6):
        foot = min(slope(x + r * a, z + r * b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) - deep
        n = max(2, round((eave - foot) / 4.5))
        k.turned(m, [(r * (1.06 - 0.06 * i / n), mix(foot, eave, i / n)) for i in range(n + 1)], sides, (x, 0, z), angle=30)
        for i in range(sides // 2):
            a = TAU * i / (sides // 2) + 0.2
            G = facing(x + math.cos(a) * r * 1.0, z + math.sin(a) * r * 1.0, math.cos(a), math.sin(a))
            k.poly(dark, G(-0.35, eave - 2.6, 0.1), G(0.35, eave - 2.6, 0.1), G(0.35, eave - 1.4, 0.1), G(-0.35, eave - 1.4, 0.1))
        if rise:
            k.turned(shingle, [(r + flare, eave - 0.2), (r * 0.5, eave + rise * 0.62), (0.05, eave + rise)], sides, (x, 0, z), angle=30)
            k.turned(copper, [(0.1, eave + rise - 0.2), (0.3, eave + rise + 0.4), (0.03, eave + rise + 1.4)], 5, (x, 0, z))
        for i in range(teeth):
            a = TAU * i / teeth
            k.box(m, (0.9, 1.1, 0.9), (x + math.cos(a) * (r - 0.4), eave, z + math.sin(a) * (r - 0.4)))

    # the great white keep of the archbishops, four storeys over everything
    KEEP = [(-47.5, -28), (-32, -28), (-18.3, -30.5), (-13.2, -19), (-13.2, 4), (-31, 5), (-45.5, 6), (-47, -9), (-51, -10), (-51, -24)]
    body(KEEP, 24.5, 7.6, rows=(2.2, 6.0, 10.4, 15.0), inset=8.5, step=3.7)
    for x, z in ((-24, -30), (-36, -28.6), (-45, -28.6)):       # (its closets, hung out over the drop)
        k.box(white, (2.4, 9.0, 2.2), (x, 12, z))
        k.box(shingle, (2.8, 0.5, 2.6), (x, 21, z))
    for x, z in ((-40, -14), (-30, -6), (-22, -18), (-26, -23)):
        k.box(wash, (1.5, 5.4, 1.1), (x, 29, z))
        k.box(shingle, (1.8, 0.3, 1.4), (x, 34.4, z))
    tower(-56, -25.6, 5.2, 21, 5.6, deep=6)                     # the bell tower
    k.turned(copper, [(2.0, 25), (2.0, 27.6), (2.6, 27.8), (1.8, 29.6), (0.5, 30.8), (0.06, 33.4)], 8, (-56, 0, -25.6), angle=35)
    body([(-1.4, -34.3), (-1.4, -20.3), (-13.5, -19.1), (-18.3, -30.3), (-18.3, -33.9)], 15.0, 4.6, inset=4)
    body([(0.2, -14), (5, -12.7), (7.8, 7.4), (0.6, 7.4), (-1, -15)], 11.0, 3.4, inset=2.6, rows=(2.6, 5.6))
    body([(-14.2, 4), (0.2, 1.4), (0.6, 7.4), (-1.8, 12.6), (-14.3, 13.8)], 11.4, 3.2, inset=3)
    tower(2.6, 11.6, 4.6, 16.5, 4.8)                            # the kitchen tower
    # the ranges round the south and the east
    body([(-65.6, 41), (-66.4, 34.6), (-50.7, 38.6), (-26.3, 37.0), (-26.3, 43.4), (-51.1, 45.8)], 9.0, 3.6, inset=2.6, rows=(2.4, 5.4, 9.0))
    body([(-26.3, 43.4), (-26.3, 37.0), (-19, 36.4), (7.4, 29.4), (9.4, 33.4), (-18.3, 41.6)], 11.0, 3.4, inset=2.2)
    tower(-21.4, 47.4, 4.8, 13.5, 4.4, deep=6)
    body([(23.8, 39), (5.4, 45), (6.2, 48.4), (2.2, 49.4), (-16.7, 51.5), (-18.3, 41.4), (9.4, 33.4), (17.4, 24.2)], 9.5, 4.4, inset=4.4, rows=(2.4, 5.6, 9.6, 14))
    body([(44.6, 10.6), (51.8, 18.6), (24.2, 39.4), (17.4, 24.2)], 11.5, 5.4, inset=6, rows=(2.4, 5.6, 9.6, 14))
    tower(54.4, 13.0, 4.8, 10.5, 4.6, deep=6)
    body([(97.9, -13.9), (92.3, -7.1), (69.9, 1.4), (59.5, 11.4), (52.3, -2.2), (79.1, -18.3), (89.1, -21.9)], 7.0, 5.0, inset=5.4, rows=(2.4, 5.6, 9.6, 14))
    body([(24.2, -1.4), (28.6, 8.2), (14.6, 16.2), (12.2, 4.6)], 9.0, 4.4, inset=4)
    # St George's chapel, a red marble picture on its wall, and the houses by the north wall
    body([(40.2, -30), (38.2, -27.1), (24.6, -23.5), (22.6, -31.5), (36.2, -35.5)], 9.5, 4.0, inset=3.4, rows=(4.4,))
    k.turned(copper, [(1.1, 12.8), (1.1, 15.4), (1.5, 15.6), (1.0, 16.8), (0.3, 17.8), (0.04, 20.6)], 8, (31, 0, -29.6), angle=35)
    body([(38.6, -35.9), (63.1, -43.1), (64.7, -34.3), (53.1, -33.5), (53.5, -27.5), (38.2, -27.1)], 8.0, 3.6, inset=3)
    # down the east slope: the armoury's long wing and the fire bastion with its round tower
    body([(77.5, -66.4), (81.5, -66), (92.3, -35.5), (90.7, -24.7), (86.3, -25.5), (87.9, -36.7), (84.3, -36.3), (75.5, -60.3)], 0.5, 3.0, inset=1.8, rows=(2.4, 5.4))
    body([(93.9, -78.8), (95.9, -68.8), (105.1, -43.1), (102.3, -42.3), (91.1, -76)], -5.0, 2.4, inset=1.6, rows=(2.4, 5.4))
    tower(85.6, -83, 9.6, -7.0, 6.6, deep=8, sides=18)
    body([(80.7, -33.1), (89.1, -21.9), (79.1, -18.3), (69.5, -29.1)], 9.0, 4.4, inset=4.4)
    tower(73.6, -37, 4.4, 4.5, 4.0)
    body([(110.4, -44.7), (117.6, -20.7), (99.1, -15.5), (96.3, -15.1), (113.2, -23.5), (107.9, -40.3)], -4.0, 0, grey, rows=(), teeth=False)
    # the west: the salt store, the Hasengraben's sheds, the square grey prison tower
    body([(-80.4, -5.5), (-65.2, 32.2), (-74.4, 34.6), (-85.2, 7.4)], 5.5, 4.2, inset=3.6, rows=(2.4, 5.4, 9))
    body([(-93, -4.2), (-84.8, -3.4), (-85.2, 7.0), (-94, 6.4)], 17.0, 0, grey, rows=(3.0, 7.5), step=4.0, teeth=True)
    body([(-102.8, -0.2), (-99.2, -0.6), (-97.6, 12.2), (-87.2, 24.2), (-79.2, 44.2), (-82.4, 49.4), (-112, 22.6), (-107.6, 10.2)], -2.5, 3.4, wash, inset=4, rows=(2.4,))
    # --- the curtain walls between them, and the great grey bastions to the north
    for ring, y, thick, m in (([(-60, -20), (-63.6, -5), (-60.3, 8), (-53.5, 24), (-51, 29.5), (-45, 27), (-44.5, 20.6), (-19, 19)], 6.5, 0.9, white),
                              ([(-1.4, -34), (12, -33), (22.6, -31.5)], 6.0, 1.0, white),
                              ([(64, -41), (71, -41)], 5.0, 1.0, white),
                              ([(77, -76), (76, -61)], -6.0, 1.0, wash)):
        for a, b in zip(ring, ring[1:]):
            long = math.hypot(b[0] - a[0], b[1] - a[1])
            nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
            foot = min(slope(*a), slope(*b)) - 5
            for e in (-1, 1):
                G = facing((a[0] + b[0]) / 2 + e * nx * thick / 2, (a[1] + b[1]) / 2 + e * nz * thick / 2, e * nx, e * nz)
                wall(k, m, G, -long / 2, long / 2, foot, y, 0, 4)
            G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
            k.box(m, (long + thick, 0.2, thick), (0, y, 0), G)
            for s in spread(-long / 2, long / 2, 2.4):
                k.box(m, (1.4, 1.2, thick * 0.6), (s, y + 0.2, 0), G)
    # (Kuenburg's bastion: a wall like a cliff, its corners sharp, a parapet along it)
    for ring, y in (([(76, -62), (70, -58), (24, -62), (12, -54), (-46, -52), (-66, -44), (-72, -30), (-60, -20)], -7.0),
                    ([(-60, -20), (-72, -30), (-104, -26), (-118, 8), (-112, 23)], -13.0)):
        for a, b in zip(ring, ring[1:]):
            long = math.hypot(b[0] - a[0], b[1] - a[1])
            nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
            if nz > 0.4 or (abs(nz) < 0.4 and nx > 0 and a[0] < 0):
                nx, nz = -nx, -nz
            foot = min(slope(*a), slope(*b), slope(a[0] + nx * 5, a[1] + nz * 5), slope(b[0] + nx * 5, b[1] + nz * 5)) - 4
            foot = max(foot, y - 26)
            G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
            n = max(1, round(long / 5))
            k.grid(grey, [[G(mix(-long / 2, long / 2, i / n), yy, d) for i in range(n + 1)] for yy, d in ((foot, 2.2), (mix(foot, y, 0.5), 1.1), (y, 0), (y + 0.3, 0.3), (y + 0.9, 0.3), (y + 1.0, 0), (y + 2.4, 0), (y + 2.4, -1.4), (y - 3, -1.4))], angle=20)
    # rock breaking out of the wood below the walls
    for i in range(70):
        a = rnd.uniform(0, TAU)
        r = rnd.uniform(70, 118)
        x, z = -8 + math.cos(a) * r, 2 + math.sin(a) * r * 0.62
        s = rnd.uniform(3, 6.5)
        k.ball((rock, grey)[i % 2], s, (x, slope(x, z) - s * 0.35, z), (1.2, rnd.uniform(0.6, 1.0), rnd.uniform(0.7, 1.2)), 6, 4, 25)
    # flags
    for x, z, y in ((-89, 1.4, 17), (85.6, -83, -1)):
        k.pipe(wood, [(x, y, z), (x, y + 9, z)], 0.1, 5)
        for j, m in enumerate((red, white, red)):
            for e in (0, 0.02):
                k.poly(m, *[(x + u, y + 8.8 - (j + v) * 0.9, z + e) for u, v in (((0, 0), (3.6, 0), (3.6, 1), (0, 1)) if e else ((0, 1), (3.6, 1), (3.6, 0), (0, 0)))])
    return k.node("salzburg-fortress", 9.0, 0.45, 10, broad=True)


BUILD = {"salzburg-cathedral": salzburg_cathedral, "salzburg-fortress": salzburg_fortress}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

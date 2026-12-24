"""Jakarta's best-known buildings for City Drive, one file each, which stand wherever a place is built round them from
the open map (src/drive-app/city/icon-places-southeast.js says where, and which mapped buildings each takes the place of).

    ~/bl/bin/python scripts/blender/jakarta.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places-southeast.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402
from india import battlements, dome, solid  # noqa: E402
from shanghai import metal, stone  # noqa: E402
from towers import banded, ccw, fins, out_of, prism, rounded  # noqa: E402
from southeast import arches, belfry, build, moved, octagon, pediment, person, pilasters, ringed, sides_of  # noqa: E402


def monas():
    # 1975: the National Monument, 132 m: a shaft of white marble that flares out of its foot, a cup 45 m square on four legs, a flame in gold leaf at the top.
    k = Kit()
    white, shade, gold, dark, court = stone("mon_white", 0xE6E4DE, 0.55), stone("mon_shade", 0xBFBCB4, 0.7), mat("mon_gold", 0xE0A92E, 0.25, 0.85), stone("mon_dark", 0x3B3F42), stone("mon_court", 0xB5AFA4)

    def sq(h, y, soft=0.0):
        """A square with its corners pressed in."""
        q = h * (1 - soft)
        return [(h, y, -q), (h, y, q), (q, y, h), (-q, y, h), (-h, y, q), (-h, y, -q), (-q, y, -h), (q, y, -h)]
    k.box(court, (93, 0.5, 93), (0, 0, 0))
    k.grid(stone("mon_wall", 0xCFCABE), [[(s * 47, y, t * 47) for s, t in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for y in (0.4, 1.7)], True, 10)
    k.grid(stone("mon_wall", 0xCFCABE), [[(s * 46.4, y, t * 46.4) for s, t in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for y in (0.4, 1.7)], True, 10)
    # The cup: up from its legs, out in a curve to a sharp square lip 17 m up.
    k.box(shade, (34, 3, 34), (0, 0.4, 0))
    solid(k, dark, -14, 14, -14, 14, 3, 9)
    k.grid(white, [sq(h, y, 0.02) for h, y in ((9.5, 3.2), (10.2, 5), (11.6, 7), (14, 9.2), (17.4, 11.6), (21.2, 14), (22.5, 16.4), (22.5, 17.6))], True, 30)
    k.poly(white, *sq(22.5, 17.6, 0.02))
    for ax, az in SIDES:
        F = facing(ax * 22.4, az * 22.4, ax, az)
        k.box(shade, (44, 0.5, 0.2), (0, 15.6, 0.1), F)
        G = facing(ax * 15, az * 15, ax, az)
        for s in (-9, -3, 3, 9):
            k.box(white, (1.0, 10.5, 5), (s, 0.6, 0), G)
    # The shaft.
    rows = []
    for y, h in ((17.6, 7.6), (20, 6.3), (26, 5.0), (36, 4.1), (50, 3.5), (70, 3.05), (90, 2.8), (108, 2.7)):
        rows.append(sq(h, y, 0.16))
    k.grid(white, rows, True, 25)
    for ax, az in SIDES:
        k.poly(shade, *[(ax * (h + 0.04) + az * s * h * 0.12, y, az * (h + 0.04) + ax * s * h * 0.12) for s, seq in ((-1, ((20, 6.3), (36, 4.1), (70, 3.05), (108, 2.7))), (1, ((108, 2.7), (70, 3.05), (36, 4.1), (20, 6.3)))) for y, h in seq])
    # The platform, and the flame in its cup.
    k.grid(white, [sq(h, y, 0.1) for h, y in ((2.7, 107), (4.4, 109.4), (6.6, 112), (6.9, 114.4), (6.9, 115.2))], True, 25)
    k.poly(white, *sq(6.9, 115.2, 0.1))
    k.box(dark, (10.4, 2.4, 10.4), (0, 114.6, 0))
    for x in (-5.2, 5.2):
        for z in (-5.2, 5.2):
            k.box(white, (0.7, 3.2, 0.7), (x, 114.6, z))
    k.box(white, (12, 0.6, 12), (0, 117.4, 0))
    n = 20
    flame = []
    for j, (r, y, tw, sway) in enumerate(((3.6, 118), (3.9, 119.4), (3.7, 121.4), (3.0, 124), (2.2, 126.8), (1.3, 129.4), (0.5, 131.4), (0.05, 132.4)) and ((3.4, 118, 0, 0), (4.0, 119.6, 0.15, 0), (3.9, 121.6, 0.35, 0.15), (3.2, 124.2, 0.6, 0.4), (2.4, 126.8, 0.9, 0.5), (1.5, 129.2, 1.25, 0.35), (0.6, 131.2, 1.6, 0.1), (0.05, 132.4, 1.8, 0))):
        flame.append([(math.cos(TAU * i / n + tw) * r * (1 if i % 4 < 2 else 0.8) + sway, y, math.sin(TAU * i / n + tw) * r * (1 if i % 4 < 2 else 0.8)) for i in range(n)])
    k.grid(gold, flame, True, 40)
    return k.node("monas", 6.0, 0.5, 8)


def istiqlal():
    # 1978: the largest mosque of South East Asia: a white dome 45 m across on a hall of tall steel-faced piers, long galleries round a court, one minaret
    # 97 m high in rings of steel. The hall stands askew to the galleries, toward Mecca.
    k = Kit()
    white, steel, dark, floor_, lace = stone("isq_white", 0xE4E4E0, 0.7), metal("isq_steel", 0xB6BCBE, 0.35, 0.55), stone("isq_dark", 0x42494C), stone("isq_floor", 0xC9BBAA), stone("isq_lace", 0xCFD2D0, 0.6)
    hall = ccw([(43, -102), (68, -28), (-7, -3), (-32, -77)])
    c = (18, -52.5)
    grown = lambda d: out_of(hall, d)  # noqa: E731
    prism(k, dark, grown(-5), 0, 25, white)
    for y0, y1, d in ((5.2, 6.0, 5), (11.6, 12.3, 3), (18, 18.7, 3), (25, 27.4, 6.5)):
        prism(k, white, grown(d), y0, y1, white)
        prism(k, white, grown(d), y0 - 0.01, y0, white)
    for F, h in sides_of(hall):
        n = 11
        for i in range(n + 1):
            k.box(steel, (1.4, 25.2, 2.0), (mix(-h + 0.6, h - 0.6, i / n), 0, 0.6), F)
        for f in range(3):
            y = 6.6 + f * 6.3
            for i in range(n):
                s0, s1 = mix(-h, h, i / n) + 0.9, mix(-h, h, (i + 1) / n) - 0.9
                # Screens of steel lace behind the piers.
                k.box(lace, (s1 - s0, 0.3, 0.2), ((s0 + s1) / 2, y + 2.4, 0), F)
                for q in range(1, 5):
                    k.box(lace, (0.16, 5, 0.2), (mix(s0, s1, q / 5), y, 0), F)
    k.turned(white, [(25.5, 27.4), (25.5, 29.4), (24.2, 29.8), (24.2, 31.6), (23.2, 32)], 48, (c[0], 0, c[1]), angle=20)
    k.turned(white, [(22.8 * math.cos(i / 12 * math.pi / 2) + 0.03, 31.8 + 21.5 * math.sin(i / 12 * math.pi / 2)) for i in range(13)], 48, (c[0], 0, c[1]), angle=60)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(lace, [(c[0] + math.cos(a) * 22.95 * math.cos(q), 31.9 + 21.6 * math.sin(q), c[1] + math.sin(a) * 22.95 * math.cos(q)) for q in (0, 0.3, 0.6, 0.9, 1.2, 1.45)], 0.12, 4, caps=False)
    k.pipe(steel, [(c[0], 53, c[1]), (c[0], 66, c[1])], 0.5, 8, 0.1)
    k.pipe(steel, [(c[0] + math.cos(t) * 1.8, 67.6 + math.sin(t) * 1.8, c[1]) for t in [0.9 + (TAU - 1.8) * i / 12 + math.pi / 2 for i in range(13)]], 0.2, 5)

    # The galleries round the court, two floors of piers open to the air.
    def gallery(x0, x1, z0, z1, H=15.5):
        solid(k, dark, x0 + 4, x1 - 4, z0 + 4, z1 - 4, 0, H - 1)
        for y, d in ((0.0, 1.0), (7.0, 0.6), (H - 1.4, 1.6)):
            t = 1.4 if y > 10 else 0.7
            k.box(white, (x1 - x0 + 2 * d, t, z1 - z0 + 2 * d), ((x0 + x1) / 2, y, (z0 + z1) / 2))
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / 6.4))
            for i in range(n + 1):
                k.box(steel, (1.0, H - 1.2, 1.0), (mix(-h + 0.6, h - 0.6, i / n), 0, -0.4), F)
            k.box(lace, (2 * h, 1.0, 0.15), (0, 7.7, 0.1), F)
    gallery(-82, -66, -4, 98)
    gallery(30, 47, 40, 104)
    gallery(-66, 30, 86, 104)
    gallery(-66, -18, 4, 20)
    gallery(26, 58, 12, 40)
    k.box(floor_, (96, 0.6, 66), (-18, 0, 53))
    k.turned(white, [(5.6, 15.5), (5.6, 17.2)], 24, (37.5, 0, 25))
    k.turned(white, [(5.4 * math.cos(i / 7 * math.pi / 2) + 0.02, 17.2 + 5.2 * math.sin(i / 7 * math.pi / 2)) for i in range(8)], 24, (37.5, 0, 25), angle=60)
    k.pipe(steel, [(37.5, 22, 25), (37.5, 27, 25)], 0.16, 5)
    # The minaret: rings of steel fretwork round a white core, then an open spire of steel.
    x, z = -71, 105
    k.turned(white, [(2.0, 0), (2.0, 66)], 20, (x, 0, z))
    for i in range(16):
        y = 2 + i * 4
        k.turned(steel, [(2.0, y), (3.1, y + 0.2), (3.1, y + 2.4), (2.0, y + 2.6)], 20, (x, 0, z), angle=20)
    k.turned(white, [(2.4, 66), (3.8, 66.6), (3.8, 67.6), (1.0, 67.8)], 20, (x, 0, z), angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(steel, [(x + math.cos(a) * 1.7, 67.5, z + math.sin(a) * 1.7), (x + math.cos(a) * 1.0, 82, z + math.sin(a) * 1.0), (x, 96.6, z)], 0.16, 4)
    for i in range(6):
        k.turned(steel, [(1.75 - i * 0.26, 70 + i * 4), (1.95 - i * 0.26, 70.2 + i * 4), (1.75 - i * 0.26, 70.5 + i * 4)], 12, (x, 0, z))
    return k.node("istiqlal-mosque", 6.0, 0.48, 8)


def katedral():
    # 1901: grey brick made to look like stone, a rose over the door between two towers whose spires are open iron, 60 m high, a smaller one over the crossing.
    # -z is the front.
    k = Kit()
    m, trim, dark, iron, roof, glass_ = stone("kat_stone", 0xB9B4A8), stone("kat_trim", 0xD6D1C4), stone("kat_dark", 0x33363A), metal("kat_iron", 0xC9CFCF, 0.5, 0.35), stone("kat_roof", 0x74706C), mat("kat_glass", 0x3E5068, 0.3, 0.1)

    def lancets(F, h, y0, y1, n, fill=0.4):
        arches(k, m, F, -h, h, y0, y1, n, fill, 0.55, 0.7, (0.25, 0.12), glass_, trim, 1.7, (y1 - y0) * 0.18)

    # Nave, aisles, transept, choir.
    y1, ridge = 16, 25
    for s in (-1, 1):
        F = facing(s * 6.2, -8, s, 0)
        lancets(F, 17, 8.6, y1, 6)
        A = facing(s * 11.2, -10, s, 0)
        lancets(A, 15.5, 0, 8.0, 6, 0.42)
        for i in range(7):
            q = mix(-15.4, 15.4, i / 6)
            k.box(trim, (0.9, 7.4, 1.4), (q, 0, 0.5), A)
            k.pipe(trim, [A(q, 7.6, 0.4), F(q + 2 * s * 0, 12.6, 0.1)], 0.28, 4)
            k.turned(trim, [(0.42, 0), (0.42, 1.2), (0.03, 3.2)], 4, A(q, 7.4, 0.5))
        k.poly(roof, (s * 11.4, 8.0, -25.5), (s * 11.4, 8.0, 5.5), (s * 6.2, 10.6, 5.5), (s * 6.2, 10.6, -25.5))
        k.poly(roof, (s * 6.8, y1, -25), (s * 6.8, y1, 26), (0, ridge, 26), (0, ridge, -25))
        # The transept's end.
        T = facing(s * 19.6, 12.6, s, 0)
        lancets(T, 6.6, 0, y1, 3, 0.36)
        k.poly(m, T(-6.6, y1), T(6.6, y1), T(0, ridge))
        for q in (-6.6, 6.6):
            k.turned(m, [(0.9, 0), (0.9, 18), (1.1, 18.2), (0.04, 23)], 8, T(q, 0, 0), angle=20)
        for z, zz in ((6, -1), (19.2, 1)):
            G = facing(s * 12.9, z, 0, zz)
            lancets(G, 6.7, 0, y1, 2, 0.34)
        for zz in (-1, 1):
            k.poly(roof, (s * 20, y1, 12.6 + zz * 7), (0, y1, 12.6 + zz * 7), (0, ridge, 12.6), (s * 20, ridge, 12.6))
        C = facing(s * 6.2, 23, s, 0)
        lancets(C, 4, 0, y1, 2, 0.4)
    apse = [(math.cos(math.pi * i / 5) * 6.2, 26 + math.sin(math.pi * i / 5) * 6.6) for i in range(6)]
    for a, b in zip(apse, apse[1:]):
        nx, nz = b[1] - a[1], a[0] - b[0]
        l = math.hypot(nx, nz)
        lancets(facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx / l, nz / l), l / 2, 0, y1, 1, 0.44)
        k.poly(roof, (a[0] * 1.05, y1, a[1]), (b[0] * 1.05, y1, b[1]), (0, ridge, 26))
    # The front: door, rose, gable.
    F = facing(0, -29, 0, -1)
    arches(k, m, F, -4.6, 4.6, 0, 9.4, 1, 0.62, 0.42, 1.8, (0.7, 0.35), dark, trim, 1.5)
    k.box(m, (9.2, 11.2, 1.2), (0, 9.4, -0.6), F)
    R = lambda r, a, d=0.1: F(math.cos(a) * r, 14.6 + math.sin(a) * r, d)  # noqa: E731
    k.poly(glass_, *[R(3.2, TAU * i / 28, 0.06) for i in range(28)])
    k.grid(trim, [[R(r, TAU * i / 28, d) for i in range(28)] for r, d in ((3.0, 0.1), (3.1, 0.45), (3.7, 0.45), (3.8, 0.05))], True, 25)
    for i in range(12):
        k.pipe(trim, [R(0.7, TAU * i / 12, 0.2), R(3.1, TAU * i / 12, 0.2)], 0.1, 4)
    k.turned(trim, [(0.75, 0), (0.75, 0.2)], 12, F(0, 14.6, 0.1))
    k.poly(m, F(-4.6, 20.6), F(4.6, 20.6), F(0, 26))
    k.box(trim, (9.2, 0.5, 0.7), (0, 20.4, 0.1), F)
    k.poly(roof, (-4.7, 20.6, -28.6), (-4.7, 20.6, -20), (0, 26, -20), (0, 26, -28.6))
    k.poly(roof, (4.7, 20.6, -28.6), (4.7, 20.6, -20), (0, 26, -20), (0, 26, -28.6))
    # The two towers.
    for s in (-1, 1):
        c = (s * 7.9, -29)
        a = 3.3
        solid(k, dark, c[0] - a + 0.7, c[0] + a - 0.7, c[1] - a + 0.7, c[1] + a - 0.7, 0, 32)
        for ax, az in SIDES:
            G = facing(c[0] + ax * a, c[1] + az * a, ax, az)
            for y0, h, n in ((0, 9.4, 1), (9.4, 10.6, 2), (20, 12, 2)):
                arches(k, m, G, -a, a, y0, y0 + h, n, 0.42, 0.62, 0.7, (0.2, 0.12), glass_ if y0 < 20 else dark, trim, 1.8, 1.6)
                k.box(trim, (2 * a + 0.7, 0.45, 0.7), (0, y0 + h - 0.3, 0.2), G)
            for q in (-a, a):
                k.box(trim, (0.9, 32, 0.6), (q * 0.9, 0, 0.2), G)
            k.poly(m, G(-2.4, 32), G(2.4, 32), G(0, 36.4))
            k.poly(m, G(-2.4, 32, -0.3), G(2.4, 32, -0.3), G(0, 36.4, -0.3))
        for ax in (-1, 1):
            for az in (-1, 1):
                k.turned(iron, [(0.6, 32), (0.6, 35), (0.8, 35.2), (0.03, 41)], 8, (c[0] + ax * a * 0.92, 0, c[1] + az * a * 0.92), angle=20)
        # The iron spire: eight ribs, hoops, crockets, open to the sky.
        for i in range(8):
            t = TAU * i / 8 + TAU / 16
            line = [(c[0] + math.cos(t) * r, y, c[1] + math.sin(t) * r) for r, y in ((2.9, 32), (2.5, 36.6), (1.2, 48), (0.1, 60))]
            k.pipe(iron, line, 0.2, 5)
            for q in range(1, 8):
                y = 34 + q * 3
                r = 2.8 * (60 - y) / 27
                k.box(iron, (0.36, 0.5, 0.36), (c[0] + math.cos(t) * (r + 0.24), y, c[1] + math.sin(t) * (r + 0.24)))
        for y in (32.4, 35.6, 39.4, 43.4, 47.4, 51.4, 55):
            r = 2.95 * (60.5 - y) / 28
            k.turned(iron, [(r, y), (r + 0.22, y + 0.15), (r, y + 0.4)], 8, (c[0], 0, c[1]), turn=TAU / 16)
        k.pipe(iron, [(c[0], 59, c[1]), (c[0], 62, c[1])], 0.12, 4)
        k.pipe(iron, [(c[0] - 0.6, 61.2, c[1]), (c[0] + 0.6, 61.2, c[1])], 0.1, 4)
    # The one over the crossing.
    for i in range(8):
        t = TAU * i / 8
        k.pipe(iron, [(math.cos(t) * r, y, 12.6 + math.sin(t) * r) for r, y in ((1.7, 23.4), (1.6, 29), (0.8, 37), (0.05, 45))], 0.15, 4)
    for y, r in ((25, 1.75), (29, 1.7), (33, 1.25), (37, 0.85), (41, 0.45)):
        k.turned(iron, [(r, y), (r + 0.2, y + 0.15), (r, y + 0.4)], 8, (0, 0, 12.6))
    return k.node("jakarta-cathedral", 3.5, 0.42, 8)


def selamat_datang():
    # 1962: the Welcome statue: a boy and a girl in bronze, flowers in a raised hand, on a table of black stone over a round pool of fountains, 30 m in all.
    k = Kit()
    bronze, black, pool, rim, spray, lawn = metal("sd_bronze", 0x5A4A33, 0.45, 0.6), stone("sd_black", 0x3A3D40, 0.35), mat("sd_pool", 0x3E7C8C, 0.08, 0.2), stone("sd_rim", 0xB7B2A6), mat("sd_spray", 0xE8F2F6, 0.4, 0, None, 0, 0.42), mat("sd_lawn", 0x5E7F3A, 0.95)
    k.turned(lawn, [(49, 0), (49, 0.35), (41, 0.6)], 48, angle=30)
    k.turned(rim, [(41, 0.3), (41, 1.0), (39.6, 1.0), (39.6, 0.5)], 48, angle=20)
    k.turned(pool, [(39.7, 0.7), (0.05, 0.7)], 48)
    for r in (13, 26):
        k.turned(rim, [(r + 0.6, 0.6), (r + 0.6, 1.1), (r, 1.1), (r, 0.6)], 40, angle=20)
    for r, n, h, lean in ((38, 40, 4.6, -6), (26, 28, 6.4, -4), (13, 16, 8, 2)):
        for i in range(n):
            a = TAU * i / n
            k.pipe(spray, [(math.cos(a) * (r + lean * t), 0.7 + h * 4 * t * (1 - t) * (1 if lean < 0 else 1) + 0.0, math.sin(a) * (r + lean * t)) for t in (0, 0.2, 0.5, 0.8, 1.0)], [0.1, 0.16, 0.26, 0.2, 0.3], 5, caps=False)
    k.box(black, (12, 1.2, 12), (0, 0.6, 0))
    for x in (-2.4, 2.4):
        for z in (-3.0, 3.0):
            k.box(black, (1.5, 14.6, 1.2), (x, 1.6, z), taper=0.86)
    k.box(black, (3.0, 14.6, 3.0), (0, 1.6, 0), taper=0.8)
    k.box(black, (8.6, 1.5, 10.6), (0, 16, 0))
    k.box(black, (7.4, 0.6, 9.4), (0, 17.5, 0))
    person(k, bronze, (0.2, 18.1, -1.7), 7.6, 0, (0.1, 0.4, 0.06), (0.03, -0.3, 0.1), 0.2)
    person(k, bronze, (0.2, 18.1, 1.9), 7.1, 0, (0.03, -0.3, 0.12), (0.1, 0.42, 0.08), 0.12, True)
    for z, h in ((-2.75, 18.1 + 7.6 * 1.24), (3.0, 18.1 + 7.1 * 1.26)):
        for i in range(7):
            a = TAU * i / 7
            k.ball(bronze, 0.3, (1.0 + math.cos(a) * 0.36, h, z + math.sin(a) * 0.36), (1, 1, 1), 6, 4)
    return k.node("selamat-datang-monument", 4.0, 0.5, 8)


def istana():
    # 1879: the palace on the north of the square: white, one tall floor under a flat parapet, six fluted columns across its porch, wings with arched ends. +x is the front.
    k = Kit()
    w, trim, dark, roof, green = stone("ist_white", 0xEDEDE8, 0.75), stone("ist_trim", 0xF7F6F1, 0.7), stone("ist_dark", 0x4A5352), stone("ist_roof", 0xA8604A), stone("ist_door", 0x9BAFA4)

    def wing(x0, x1, z0, z1, H, bay=5, y0=1.6):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.box(trim, (2 * h + 0.4, y0, 0.8), (0, 0, -0.2), F)
            k.poly(w, F(-h, y0), F(h, y0), F(h, H), F(-h, H))
            n = max(1, round(2 * h / bay))
            for i in range(n):
                s = mix(-h, h, (i + 0.5) / n)
                k.box(green, (1.7, H * 0.5, 0.14), (s, y0 + 0.6, 0.04), F)
                k.box(trim, (2.5, 0.35, 0.5), (s, y0 + H * 0.5 + 1.2, 0.2), F)
                pediment(k, trim, moved(F, 0.05), 1.3, y0 + H * 0.5 + 1.6, 0.7, 0.35)
            pilasters(k, trim, F, [mix(-h + 0.4, h - 0.4, i / n) for i in range(n + 1)], y0, H, 0.6, 0.25)
            for y, t, d in ((H - 1.0, 0.6, 0.8), (H, 1.3, 0.4), (H + 1.3, 0.3, 0.7)):
                k.box(trim, (2 * h + 0.6, t, d), (0, y, d / 2 - 0.1), F)
        k.poly(trim, (x0, H + 0.1, z0), (x1, H + 0.1, z0), (x1, H + 0.1, z1), (x0, H + 0.1, z1))
        r = min(x1 - x0, z1 - z0) / 2 - 2.4
        cx, cz, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - 2.4, (z1 - z0) / 2 - 2.4
        P = [(cx + sx * a, H + 0.2, cz + sz * b) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        T = [(cx + sx * max(0, a - r), H + 0.2 + r * 0.42, cz + sz * max(0, b - r)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            k.poly(roof, P[i], P[(i + 1) % 4], T[(i + 1) % 4], T[i])

    wing(-31, 26, -18, 18, 11)
    wing(19, 26.5, -31.5, -18, 7.5, 4)
    wing(19, 26.5, 18, 31.5, 7.5, 4)
    F = facing(26.6, 0, 1, 0)
    for s in (-1, 1):
        k.box(w, (4.4, 11, 7), (s * 16, 0, 3.5), F)
        k.box(green, (1.6, 5.4, 0.12), (s * 16, 2.4, 7.04), F)
        k.box(trim, (4.9, 0.8, 7.6), (s * 16, 10.4, 3.6), F)
    k.box(trim, (37, 2.6, 7.4), (0, 10.4, 3.7), F)
    k.box(trim, (38, 0.5, 8.0), (0, 11.4, 3.8), F)
    k.box(trim, (28, 1.6, 7), (0, 0, 3.5), F)
    k.box(dark, (27, 8.8, 0.2), (0, 1.6, 0.1), F)
    for i in range(5):
        k.box(green, (2.6, 6.6, 0.3), (mix(-10.4, 10.4, i / 4), 1.6, 0.2), F)
    for i in range(6):
        k.column(trim, F, mix(-11.6, 11.6, i / 5), 6.4, 1.6, 10.4, 0.62, 12)
    for i in range(8):
        k.box(trim, (27, 1.6 - i * 0.2, 0.5), (0, 0, 7.2 + i * 0.5), F)
    k.turned(mat("mon_gold", 0xE0A92E, 0.25, 0.85), [(0.05, 0), (1.0, 0.8), (0.7, 1.7), (0.3, 2.2), (0.05, 2.3)], 10, F(0, 11.9, 7.3), scale=(0.5, 1))
    k.box(stone("ist_base", 0xB9B6AE), (74, 0.4, 62), (0, 0, 0))
    k.pipe(trim, [(46, 0, 0), (46, 21, 0)], 0.16, 6)
    k.grid(mat("fp_red", 0xC21F2B, 0.75), [[(46, 20.8 - v, 0.1 + u * 5) for u in (0, 0.5, 1)] for v in (0, 1.6)])
    k.grid(mat("fp_white", 0xF2F2EE, 0.75), [[(46, 20.8 - v, 0.1 + u * 5) for u in (0, 0.5, 1)] for v in (1.6, 3.2)])
    return k.node("istana-merdeka", 4.0, 0.45, 8)


def tiled(k, tile, x0, x1, z0, z1, y, rise, over=0.7, dormers=0, wall=None, along=None):
    """A hipped roof of red tile, small dormers along its long sides."""
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
    long_z = (z1 - z0) > (x1 - x0) if along is None else along
    r = min(x1 - x0, z1 - z0) / 2
    P = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if long_z:
        a, b = (cx, y + rise, z0 + r), (cx, y + rise, z1 - r)
        for f in ((P[0], P[1], a), (P[1], P[2], b, a), (P[2], P[3], b), (P[3], P[0], a, b)):
            k.poly(tile, *f)
    else:
        a, b = (x0 + r, y + rise, cz), (x1 - r, y + rise, cz)
        for f in ((P[0], P[1], b, a), (P[1], P[2], b), (P[2], P[3], a, b), (P[3], P[0], a)):
            k.poly(tile, *f)
    for i in range(dormers):
        for s in (-1, 1):
            t = (i + 0.5) / dormers
            if long_z:
                F = facing(cx + s * r * 0.62, mix(z0 + r, z1 - r, t), s, 0)
            else:
                F = facing(mix(x0 + r, x1 - r, t), cz + s * r * 0.62, 0, s)
            y0 = y + rise * 0.36
            k.box(wall, (1.3, 1.6, 1.6), (0, y0, -0.8), F)
            k.box(stone("col_dark", 0x33413A), (0.8, 1.0, 0.1), (0, y0 + 0.3, 0.02), F)
            pediment(k, wall, F, 0.8, y0 + 1.6, 0.7, 0.2)


def colonial(k, wall, trim, shut, dark, F, h, floors, n, y0=0.8, door=(), tall=0.6, wide=0.42):
    """Rows of tall sash windows with green shutters open beside them."""
    for y, H in floors:
        for i in range(n):
            if (y, i) in door:
                continue
            s = mix(-h, h, (i + 0.5) / n)
            w = 2 * h / n * wide
            t = H * tall
            k.box(trim, (w + 0.36, t + 0.36, 0.16), (s, y + H * 0.2 - 0.18, 0.04), F)
            k.box(dark, (w, t, 0.12), (s, y + H * 0.2, 0.09), F)
            k.box(trim, (0.1, t, 0.14), (s, y + H * 0.2, 0.12), F)
            k.box(trim, (w, 0.1, 0.14), (s, y + H * 0.2 + t * 0.55, 0.12), F)
            if shut:
                for q in (-1, 1):
                    k.box(shut, (w * 0.5, t, 0.1), (s + q * w * 0.8, y + H * 0.2, 0.14), F)


def fatahillah():
    # 1710: Batavia's town hall: two white floors with green shutters, red tile, a pedimented porch in the middle, an eight-sided cupola. -x is the front.
    k = Kit()
    w, trim, tile, shut, dark, slate = stone("bat_white", 0xEDEBE3, 0.8), stone("bat_trim", 0xDDDACF, 0.85), stone("bat_tile", 0xB0623F, 0.9), stone("bat_green", 0x2F4A3C, 0.6), stone("bat_dark", 0x343A3A), stone("bat_slate", 0x4A4F52, 0.6)

    def range_(x0, x1, z0, z1, H=11, bay=4.6):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.poly(w, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
            colonial(k, w, trim, shut, dark, F, h, ((0.9, 4.8), (5.8, 5.0)), max(1, round(2 * h / bay)))
            for y, t in ((0, 0.9), (5.5, 0.3), (H - 0.5, 0.6)):
                k.box(trim, (2 * h + 0.5, t, 0.5), (0, y, 0.1), F)
    range_(-17, 0, -51, 51)
    range_(0, 19, -51, -41)
    range_(0, 19, 41, 51, 9)
    tiled(k, tile, -17, 0, -51, 51, 11, 8.4, 0.8, 7, w)
    tiled(k, tile, 0, 19, -51, -41, 11, 5, 0.6, 0, w)
    tiled(k, tile, 0, 19, 41, 51, 9, 5, 0.6, 0, w)
    # The middle: a bay set forward, a pediment, the porch on its columns, steps.
    F = facing(-18.6, 3, -1, 0)
    k.box(w, (15, 12, 3), (0, 0, -1.4), F)
    colonial(k, w, trim, shut, dark, moved(F, 0.12), 7, ((5.8, 5.0),), 5)
    pilasters(k, trim, moved(F, 0.1), (-7, -4.2, -1.4, 1.4, 4.2, 7), 5.8, 11.8, 0.5, 0.25)
    k.box(trim, (15.8, 0.8, 1.2), (0, 11.6, 0.2), F)
    pediment(k, w, moved(F, 0.2), 7.8, 12.4, 3.2, 0.7)
    k.poly(tile, F(-7.8, 12.5, 0.4), F(-7.8, 12.5, -9), F(0, 15.8, -9), F(0, 15.8, 0.4))
    k.poly(tile, F(7.8, 12.5, 0.4), F(7.8, 12.5, -9), F(0, 15.8, -9), F(0, 15.8, 0.4))
    k.box(trim, (9.6, 0.9, 4.2), (0, 5.0, 2), F)
    for s in (-4.3, -2.6, 2.6, 4.3):
        k.column(trim, F, s, 3.6, 0.8, 5.0, 0.32, 10)
    k.box(dark, (2.6, 3.8, 0.2), (0, 0.8, 0.14), F)
    for i in range(4):
        k.box(trim, (9.4, 0.8 - i * 0.2, 0.5), (0, 0, 4.4 + i * 0.5), F)
    # The cupola.
    c = (-8.5, 3)
    k.turned(slate, [(3.6, 17), (3.1, 19.6), (2.6, 21)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=15)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.box(slate, (0.5, 4.2, 0.5), (c[0] + math.cos(a) * 2.1, 21, c[1] + math.sin(a) * 2.1))
    k.turned(dark, [(1.7, 21), (1.7, 25)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=10)
    k.turned(slate, [(2.7, 25), (2.8, 25.4), (2.4, 26.4), (1.6, 27.6), (0.5, 28.4), (0.3, 29.6), (0.05, 30)], 16, (c[0], 0, c[1]), angle=40)
    k.pipe(dark, [(c[0], 29.6, c[1]), (c[0], 33, c[1])], 0.08, 4)
    k.pipe(dark, [(c[0], 32, c[1] - 0.9), (c[0], 32, c[1] + 0.9)], 0.07, 4)
    # The old fountain house on the square.
    k.turned(w, [(2.4, 0), (2.4, 2.6), (2.7, 2.8), (2.7, 3.1)], 8, (-46, 0, 22), angle=15)
    k.turned(w, [(2.4 * math.cos(i / 5 * math.pi / 2) + 0.03, 3.1 + 1.6 * math.sin(i / 5 * math.pi / 2)) for i in range(6)], 16, (-46, 0, 22), angle=50)
    return k.node("fatahillah-museum", 3.0, 0.42, 8)


def senirupa():
    # 1870: the old court of justice, a long white hall with a Greek front of eight Doric columns. +z is the front.
    k = Kit()
    w, trim, tile, shut, dark = stone("bat_white", 0xEDEBE3, 0.8), stone("bat_trim", 0xDDDACF, 0.85), stone("bat_tile", 0xB0623F, 0.9), stone("bat_green", 0x2F4A3C, 0.6), stone("bat_dark", 0x343A3A)
    for x0, x1, z0, z1, H in ((-35, 35, 12, 26, 8), (-35, -22, -34, 12, 8), (22, 35, -34, 12, 8), (-22, 22, -34, -22, 8)):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.poly(w, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
            n = max(1, round(2 * h / 4.2))
            colonial(k, w, trim, None, dark, F, h, ((1.0, 6),), n, tall=0.62, wide=0.3)
            pilasters(k, trim, F, [mix(-h + 0.4, h - 0.4, i / n) for i in range(n + 1)], 0.8, H - 0.6, 0.6, 0.25)
            k.box(trim, (2 * h + 0.8, 0.8, 0.8), (0, H - 0.6, 0.2), F)
            k.box(trim, (2 * h + 0.4, 0.9, 0.5), (0, 0, 0.1), F)
        tiled(k, tile, x0, x1, z0, z1, H + 0.2, 4.4, 0.8)
    F = facing(0, 26, 0, 1)
    k.box(trim, (25, 1.0, 9), (0, 0, 4.5), F)
    for i in range(5):
        k.box(trim, (25, 1.0 - i * 0.2, 0.5), (0, 0, 9.2 + i * 0.5), F)
    for i in range(8):
        k.column(trim, F, mix(-11, 11, i / 7), 7.8, 1.0, 8.0, 0.62, 14)
    k.box(trim, (24.4, 1.6, 9), (0, 8.0, 4.4), F)
    pediment(k, w, moved(F, 8.3), 12.4, 9.8, 4.0, 0.7)
    for s in (-1, 1):
        k.poly(tile, F(s * 12.6, 9.8, 8.8), F(s * 12.6, 9.8, -8), F(0, 13.9, -8), F(0, 13.9, 8.8))
    k.box(dark, (3, 5, 0.2), (0, 1.0, 0.1), F)
    return k.node("museum-seni-rupa", 3.0, 0.42, 8)


def museum_bi():
    # 1935: the bank of the Indies: white, long, two floors of deep windows, a tall middle with stained glass under a steep red roof. +z is the front.
    k = Kit()
    w, trim, tile, dark, pane, cupola = stone("mbi_white", 0xEFEDE6, 0.8), stone("mbi_trim", 0xDFDCD2, 0.85), stone("bat_tile", 0xB0623F, 0.9), stone("bat_dark", 0x343A3A), glass(0x52646A), stone("bat_slate", 0x4A4F52, 0.6)
    for x0, x1, z0, z1, H in ((-51, 51, 18, 36, 12), (-51, -34, -42, 4, 12), (36, 51, -42, 18, 12), (-34, 36, -42, -24, 12), (-12, 14, -24, 20, 13)):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.poly(w, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
            n = max(1, round(2 * h / 3.7))
            colonial(k, w, trim, None, pane, F, h, ((0.8, 5), (6.2, 5.2)), n, tall=0.62, wide=0.46)
            for i in range(n + 1):
                k.box(trim, (0.7, H, 0.5), (mix(-h + 0.3, h - 0.3, i / n), 0, 0.15), F)
            for y, t, d in ((5.8, 0.5, 0.7), (H - 0.5, 0.7, 1.0)):
                k.box(trim, (2 * h + 0.6, t, d), (0, y, d / 2 - 0.1), F)
        tiled(k, tile, x0, x1, z0, z1, H + 0.2, 6.4, 1.0, 0, w)
    F = facing(1, 41, 0, 1)
    k.box(w, (20, 17, 9), (0, 0, -4.5), F)
    arches(k, w, moved(F, 0.4), -9, 9, 0, 13, 5, 0.6, 0.62, 0.4, (0.25, 0.12), pane, trim)
    k.box(trim, (21, 0.8, 10), (0, 16.6, -4.4), F)
    tiled(k, tile, -9, 11, 32, 41, 17.4, 5.4, 1.0, 0, w)
    for s in (-1, 1):
        c = F(s * 10.4, 0, -4)
        k.turned(w, [(2.7, 0), (2.7, 17)], 8, c, angle=10)
        for i in range(8):
            a = TAU * i / 8
            k.box(pane, (0.9, 3, 0.1), (0, 13, 0.02), facing(c[0] + math.cos(a) * 2.5, c[2] + math.sin(a) * 2.5, math.cos(a), math.sin(a)))
        k.turned(cupola, [(3.2, 17), (3.1, 17.4), (2.7, 19), (1.6, 20.6), (0.5, 21.6), (0.3, 23), (0.03, 25)], 16, c, angle=40)
    k.box(trim, (12, 0.6, 5), (0, 5.4, 2.4), F)
    for s in (-5.4, 5.4):
        k.box(trim, (0.8, 5.4, 0.8), (s, 0, 4.2), F)
    return k.node("museum-bank-indonesia", 3.5, 0.42, 8)


def kota():
    # 1929: Kota station: a great half-round window over a flat canopy, long white wings with bands of small panes, the train sheds behind. +z is the front.
    k = Kit()
    w, trim, pane, roof, iron, brown = stone("kta_white", 0xECE9E0, 0.8), stone("kta_trim", 0xF6F4EC, 0.75), glass(0x5D6F74), stone("kta_roof", 0x8D9494), metal("kta_iron", 0x5B6F72, 0.6, 0.2), stone("kta_tile", 0x6E5A48, 0.6)
    # The hall, a barrel vault from the front to the platforms.
    F = facing(0, 104, 0, 1)
    for s in (-1, 1):
        k.box(w, (4.2, 16, 46), (s * 11.6, 0, -23), F)
    n = 20
    V = lambda r, y0, d: [F(math.cos(math.pi * i / n) * r, y0 + math.sin(math.pi * i / n) * r, d) for i in range(n + 1)]  # noqa: E731
    k.grid(roof, [V(12.4, 9.6, -0.6), V(12.4, 9.6, -46)], angle=30)
    k.grid(w, [V(13.4, 9.6, -0.8), V(13.4, 9.6, 0.4), V(9.6, 9.6, 0.4), V(9.6, 9.6, -1.4)], angle=30)
    k.grid(trim, [V(11.6, 9.6, 0.42), V(11.6, 9.6, 0.8), V(11.0, 9.6, 0.8), V(11.0, 9.6, 0.42)], angle=30)
    for d in (-1.2, -45.6):
        k.poly(pane, *V(9.7, 9.6, d))
    for i in range(1, 9):
        x = mix(-9.6, 9.6, i / 9)
        k.box(trim, (0.28, math.sqrt(9.6 ** 2 - x * x), 0.3), (x, 9.6, -1.0), F)
    for y in (12.4, 15.2):
        r = math.sqrt(9.6 ** 2 - (y - 9.6) ** 2)
        k.box(trim, (2 * r, 0.26, 0.3), (0, y, -1.0), F)
    k.box(w, (27.4, 9.6, 1.6), (0, 0, -0.6), F)
    k.box(stone("bat_dark", 0x343A3A), (17, 3.8, 0.2), (0, 0.2, 0.26), F)
    k.box(trim, (24, 0.8, 7), (0, 5.4, 3.6), F)
    k.box(brown, (21, 1.5, 0.3), (0, 6.3, 6.8), F)
    for i in range(16):
        k.box(trim, (0.75, 0.9, 0.12), (mix(-9.2, 9.2, i / 15), 6.6, 7.0), F)
    # The wings.
    for s in (-1, 1):
        x0, x1 = (14, 53) if s > 0 else (-53, -14)
        for ax, az in SIDES:
            G = facing((x0 + x1) / 2 + ax * 19.5, 76.5 + az * 19.5, ax, az)
            k.poly(w, G(-19.5, 0), G(19.5, 0), G(19.5, 10.4), G(-19.5, 10.4))
            k.box(brown, (39.2, 1.4, 0.3), (0, 0, 0.1), G)
            for y, t in ((2.4, 2.4), (6.6, 1.9)):
                k.box(pane, (36, t, 0.12), (0, y, 0.05), G)
                for i in range(19):
                    k.box(trim, (0.5 if i % 3 == 0 else 0.16, t + 0.2, 0.24), (mix(-18, 18, i / 18), y - 0.1, 0.1), G)
                k.box(trim, (37, 0.3, 0.7), (0, y + t, 0.3), G)
            k.box(trim, (40, 0.7, 1.2), (0, 10, 0.4), G)
        k.poly(roof, (x0, 10.4, 57), (x1, 10.4, 57), (x1, 10.4, 96), (x0, 10.4, 96))
        k.box(w, (39, 2.2, 14), ((x0 + x1) / 2, 10.4, 72))
    # The sheds over the platforms.
    for x0 in (-45, -14.4, 16.2):
        x1 = x0 + 30.4
        m = (x0 + x1) / 2
        k.grid(roof, [[(x0, 7, z), (m, 10.4, z), (x1, 7, z)] for z in (56, -60)], angle=10)
        k.grid(roof, [[(x0, 6.8, z), (m, 10.2, z), (x1, 6.8, z)] for z in (56, -60)], angle=10)
        for i in range(12):
            z = 52 - i * 10
            for x in (x0 + 8, x1 - 8):
                k.pipe(iron, [(x, 0, z), (x, 7.6, z)], 0.18, 6)
            k.pipe(iron, [(x0, 6.8, z), (x1, 6.8, z)], 0.14, 4)
        k.box(stone("kta_plat", 0xB5AFA2), (9, 1.0, 114), (m, 0, -2))
    for s in (-1, 1):
        k.box(w, (6.4, 8, 160), (s * 49.6, 0, -23))
        k.box(pane, (6.6, 1.4, 150), (s * 49.6, 5, -23))
        k.box(trim, (7.4, 0.5, 161), (s * 49.6, 8, -23))
    return k.node("jakarta-kota-station", 4.0, 0.45, 8)




def gbk():
    # 1962: the main stadium: a ring of roof right round the stands, on a steel frame that leans out over the outer columns.
    k = Kit()
    conc, steel, roof, dark, seats, seats2, grass, track = stone("gbk_conc", 0xBDB8AC), metal("gbk_steel", 0xC9CDCC, 0.45, 0.4), metal("gbk_roof", 0xD5D8D6, 0.5, 0.25), stone("gbk_dark", 0x44494A), mat("gbk_red", 0xB03A34, 0.8), mat("gbk_white", 0xDADAD6, 0.8), mat("gbk_grass", 0x4F8A38, 0.95), mat("gbk_track", 0xA5533C, 0.95)
    n = 72
    P = lambda a, b, i, y: (math.cos(TAU * i / n) * a, y, math.sin(TAU * i / n) * b)  # noqa: E731
    ring = lambda a, b, y: [P(a, b, i, y) for i in range(n)]  # noqa: E731
    k.poly(track, *ring(92, 60, 0.3))
    k.poly(grass, (-54, 0.4, -34), (54, 0.4, -34), (54, 0.4, 34), (-54, 0.4, 34))
    k.grid(conc, [ring(93, 61, 0.2), ring(93, 61, 2.2)], True, 40)
    for (a, b, y), (c, d, y1), m in (((93, 61, 2.2), (112, 78, 10), seats), ((112, 78, 11.4), (138, 106, 25), seats2)):
        steps = 6
        rows = []
        for q in range(steps + 1):
            t = q / steps
            rows.append(ring(mix(a, c, t), mix(b, d, t), mix(y, y1, t)))
        k.grid(m, rows, True, 10)
    k.grid(conc, [ring(112, 78, 10), ring(112, 78, 11.4)], True, 40)
    k.grid(conc, [ring(138, 106, 0), ring(138, 106, 26)], True, 40)
    for y in (0.2, 8, 16, 24):
        k.grid(conc, [ring(a, b, q) for a, b, q in ((138, 106, y), (146, 115, y), (146, 115, y + 1.3), (138, 106, y + 1.3))], True, 15)
    k.grid(dark, [ring(139, 107, 1.4), ring(139, 107, 25)], True, 40)
    # The roof: in from the rim, hung from a frame of steel above it.
    k.grid(roof, [ring(158, 131, 33), ring(130, 100, 38), ring(98, 68, 37)], True, 15)
    k.grid(steel, [ring(158, 131, 32.6), ring(130, 100, 37.4), ring(98, 68, 36.6)], True, 15)
    k.grid(steel, [ring(158, 131, 32.2), ring(158.6, 131.6, 34.4)], True, 15)
    k.grid(steel, [ring(98, 68, 36.2), ring(97.6, 67.6, 39)], True, 15)
    for i in range(0, n, 3):
        k.pipe(conc, [P(150, 121, i, 0), P(146, 115, i, 26), P(152, 124, i, 33)], 0.75, 5)
        k.pipe(steel, [P(156, 129, i, 34.4), P(128, 98, i, 43), P(98, 68, i, 39)], 0.32, 4)
        k.pipe(steel, [P(128, 98, i, 38), P(128, 98, i, 43)], 0.26, 4)
        k.pipe(steel, [P(128, 98, i, 43), P(128, 98, i + 3, 43)], 0.26, 4)
    return k.node("gelora-bung-karno", 8.0, 0.5, 5)


def jis():
    # 2022: a stadium 70 m high under a roof that slides: a drum of pale metal scales parted by dark seams, set back at its foot on a ramp.
    k = Kit()
    skin, seam, roof, pane, deck = metal("jis_skin", 0xD9DCDC, 0.4, 0.4), stone("jis_seam", 0x3C4246), metal("jis_roof", 0xC2C8CA, 0.45, 0.35), glass(0x5F7C8A), stone("jis_deck", 0xB5B2A8)
    n = 64
    A, B = 124, 136

    def P(i, y, d=0.0):
        a = TAU * i / n
        t = (y - 8) / 56
        bulge = 1 - 0.09 * (2 * t - 0.95) ** 2 - (0.05 if t < 0.1 else 0)
        p = 0.86
        c, s = math.cos(a), math.sin(a)
        return (math.copysign(abs(c) ** p, c) * (A * bulge + d), y, math.copysign(abs(s) ** p, s) * (B * bulge + d))
    rows = (8, 14, 24, 34, 44, 54, 62)
    k.grid(seam, [[P(i, y, -0.8) for i in range(n)] for y in rows], True, 60)
    for i in range(0, n, 2):
        lean = 0.1 if (i // 2) % 2 else -0.1
        k.grid(skin, [[P(i + 0.16 + lean * (y - 8) / 54, y, 0.2), P(i + 1.0 + lean * (y - 8) / 54, y, 0.7), P(i + 1.84 + lean * (y - 8) / 54, y, 0.2)] for y in rows], angle=60)
    k.grid(roof, [[P(i, 62, 0.8) for i in range(n)], [P(i, 64.4, -6) for i in range(n)], [(P(i, 64, 0)[0] * 0.6, 68, P(i, 64, 0)[2] * 0.62) for i in range(n)]], True, 20)
    k.box(pane, (120, 1.0, 134), (0, 67.4, 0))
    for i in range(9):
        k.box(roof, (124, 1.4, 1.2), (0, 67.6, mix(-66, 66, i / 8)))
    for s in (-1, 1):
        k.box(roof, (126, 2.4, 30), (0, 67.8, s * 52))
    k.grid(deck, [[(P(i, 20)[0] * 1.08, 0, P(i, 20)[2] * 1.08) for i in range(n)], [(P(i, 20)[0] * 1.06, 7, P(i, 20)[2] * 1.06) for i in range(n)], [(P(i, 20)[0] * 0.95, 8, P(i, 20)[2] * 0.95) for i in range(n)]], True, 20)
    return k.node("jakarta-international-stadium", 9.0, 0.5, 5)


def wisma():
    # 1996: 262 m with its mast: a pale grid of stone wrapped round a tower of blue glass, which comes out of it at the top in a curve to a point like a pen's.
    k = Kit()
    skin, pane, blue, steel = stone("w46_stone", 0xD3D0C8, 0.7), glass(0x3A4A56), mat("w46_blue", 0x2F86B8, 0.14, 0.35), metal("w46_steel", 0xC3CBCF, 0.4, 0.5)
    a, b = 23, 15.5
    core = ccw([(-a + 4, -b - 1.5), (a - 4, -b - 1.5), (a - 4, b + 1.5), (-a + 4, b + 1.5)])
    # The stone.
    for s in (-1, 1):
        half = ccw([(s * 5, -b), (s * a, -b), (s * a, b), (s * 5, b)])
        banded(k, skin, pane, half, 0, 186, 4.2, 0.5, 0.3, skin, 20)
        for F, h in sides_of(half):
            n = max(1, round(2 * h / 2.6))
            for i in range(n + 1):
                k.box(skin, (1.0, 186, 0.45), (mix(-h, h, i / n), 0, 0.1), F)
    # The glass: up its middle, then over the top, curving in from both ends to the mast's side.
    def top(x):
        t = (x + 19) / 38
        return 186 + 34 * math.sin(math.pi / 2 * min(1, t * 1.02)) ** 0.8
    n = 14
    xs = [mix(-19, 19, i / n) for i in range(n + 1)]
    for s in (-1, 1):
        k.grid(blue, [[(x, 0 if abs(x) <= 5.6 else 184, s * (b + 1.2)) for x in xs], [(x, top(x), s * (b + 1.2)) for x in xs]], angle=20)
        for q in range(48):
            y = 6 + q * 4.4
            lo = [x for x in xs if top(x) >= y and (abs(x) <= 5.6 or y > 186)]
            if len(lo) > 1:
                k.box(steel, (lo[-1] - lo[0], 0.3, 0.2), ((lo[-1] + lo[0]) / 2, y, s * (b + 1.3)))
    k.grid(blue, [[(x, top(x), s * (b + 1.2)) for x in xs] for s in (-1, 1)], angle=40)
    k.poly(blue, (19, 184, -b - 1.2), (19, 184, b + 1.2), (19, top(19), b + 1.2), (19, top(19), -b - 1.2))
    k.poly(blue, (-19, 184, -b - 1.2), (-19, 184, b + 1.2), (-19, top(-19), b + 1.2), (-19, top(-19), -b - 1.2))
    # The nib: two curved horns of steel that close on the mast.
    m = (13, 0)
    for s in (-1, 1):
        k.pipe(steel, [(17, 219, s * 15), (16, 228, s * 11), (14.5, 238, s * 5), (13, 248, s * 0.6)], [1.0, 0.9, 0.7, 0.4], 6)
        k.pipe(steel, [(-4, 217, s * 14), (4, 227, s * 9), (10, 238, s * 3.6), (13, 248, s * 0.4)], [0.9, 0.8, 0.6, 0.4], 6)
        for y, x0, z0, x1, z1 in ((226, 16.2, 11.8, 3.4, 9.4), (236, 14.8, 6.2, 9, 4.4)):
            k.pipe(steel, [(x0, y, s * z0), (x1, y, s * z1)], 0.4, 5)
            k.pipe(steel, [(x0, y, -z0), (x0, y, z0)], 0.4, 5)
    k.pipe(steel, [(13, 236, 0), (13, 262, 0)], 0.7, 6, 0.1)
    block(k, skin, pane, oblong(-30, 30, -24, 24), 0, 14, 5, 4.6, (0.2, 0.24), 0.5)
    return k.node("wisma-46", 10.0, 0.5, 6)


def autograph():
    # 2022: Thamrin Nine's tall tower, 383 m: glass with rounded corners, dark lines up it, a crown cut on the slant.
    k = Kit()
    skin, pane, steel = metal("ag_line", 0x8E9DA6, 0.35, 0.5), glass(0x4E6C80), metal("ag_steel", 0xC6CED2, 0.35, 0.5)
    plan = lambda y: [(x, z) for x, z in rounded(26 * (1 - 0.16 * max(0, y - 120) / 230), 26 * (1 - 0.16 * max(0, y - 120) / 230), 7, 4)]  # noqa: E731
    banded(k, skin, pane, plan, 0, 350, 8.4, 0.16, 0.18, skin, 30)
    fins(k, steel, plan, 0, 350, 6.6, 0.4, 0.7, 2)
    top = plan(350)
    up = [(x, 350 + 14 + (x + z) * 0.42, z) for x, z in top]
    k.grid(pane, [[(x, 350, z) for x, z in top], up], True, 40)
    k.grid(steel, [[(x * 1.02, y - 0.8, z * 1.02) for x, y, z in up], [(x * 1.02, y + 0.6, z * 1.02) for x, y, z in up]], True, 40)
    k.poly(skin, *[(x, 351, z) for x, z in top])
    k.pipe(steel, [(12, 350, 12), (12, 383, 12)], 0.6, 6, 0.15)
    return k.node("autograph-tower", 14.0, 0.5, 6)


def museum_nasional():
    # 1868: the national museum: a white Doric front to the square, an elephant in bronze before it, cloisters round a green court; its newer wing in glass and stone to the north.
    # +x is the front.
    k = Kit()
    w, trim, tile, dark, pane, bronze, grass = stone("mn_wht", 0xEFEEE9, 0.78), stone("mn_trm", 0xF6F5F0, 0.72), stone("bat_tile", 0xB0623F, 0.9), stone("mn_drk", 0x3E4646), glass(0x4E626C), metal("mn_bronze", 0x4B4A3C, 0.5, 0.5), mat("sd_lawn", 0x5E7F3A, 0.95)

    def hall(x0, x1, z0, z1, H=9, colonnade=()):
        for i, (ax, az) in enumerate(SIDES):
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.poly(w, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
            n = max(1, round(2 * h / 5))
            colonial(k, w, trim, None, dark, F, h, ((1.0, 6.6),), n, tall=0.55, wide=0.3)
            k.box(trim, (2 * h + 0.9, 1.0, 1.0), (0, H - 0.8, 0.2), F)
            k.box(trim, (2 * h + 0.4, 0.8, 0.5), (0, 0, 0.1), F)
            pilasters(k, trim, F, [mix(-h + 0.4, h - 0.4, q / n) for q in range(n + 1)], 0.8, H - 0.8, 0.7, 0.25)
        tiled(k, tile, x0, x1, z0, z1, H + 0.2, 4.0, 0.4)
    hall(64, 76, 0, 61)
    hall(-28, 64, 0, 12)
    hall(-28, 64, 49, 61)
    hall(-30, -18, 12, 49)
    k.box(grass, (80, 0.3, 35), (23, 0, 30.5))
    for z, s in ((14.6, 1), (46.4, -1)):
        k.box(trim, (78, 0.9, 3.4), (23, 7.6, z - s * 1.0))
        for i in range(17):
            k.turned(trim, [(0.42, 0), (0.36, 7), (0.55, 7.3), (0.55, 7.6)], 8, (-16 + i * 4.9, 0, z))
    F = facing(76, 30.5, 1, 0)
    k.box(trim, (24, 1.0, 7), (0, 0, 3.5), F)
    for i in range(6):
        k.column(trim, F, mix(-10.4, 10.4, i / 5), 5.8, 1.0, 8.2, 0.62, 14)
    k.box(trim, (23, 1.5, 7), (0, 8.2, 3.4), F)
    pediment(k, w, moved(F, 6.4), 11.8, 9.9, 3.6, 0.7)
    for s in (-1, 1):
        k.poly(tile, F(s * 11.8, 9.9, 7), F(s * 11.8, 9.9, -6), F(0, 13.6, -6), F(0, 13.6, 7))
    k.box(dark, (3, 5.4, 0.2), (0, 1.0, 0.1), F)
    # The elephant.
    e = F(0, 0, 21)
    k.box(trim, (3.2, 3.6, 2.2), (e[0], 0, e[2]))
    k.ball(bronze, 0.85, (e[0] - 0.1, 5.1, e[2]), (1.35, 0.95, 0.9), 14, 10)
    k.ball(bronze, 0.5, (e[0] + 1.2, 5.5, e[2]), (1, 1.1, 0.9), 12, 8)
    k.pipe(bronze, [(e[0] + 1.6, 5.4, e[2]), (e[0] + 1.95, 4.8, e[2]), (e[0] + 1.85, 4.1, e[2])], [0.22, 0.16, 0.1], 7)
    for x in (-0.75, 0.6):
        for z in (-0.42, 0.42):
            k.pipe(bronze, [(e[0] + x, 4.9, e[2] + z), (e[0] + x, 3.6, e[2] + z)], [0.3, 0.24], 8)
    for z in (-1, 1):
        k.ball(bronze, 0.42, (e[0] + 0.95, 5.5, e[2] + z * 0.55), (0.6, 1, 0.25), 8, 6)
    # The new wing.
    block(k, w, pane, oblong(-40, 76, -60, -19), 0, 30, 5.6, 5, (0.16, 0.2), 0.6)
    k.box(pane, (1.0, 24, 14), (76.4, 2, -39.5))
    k.box(trim, (2.0, 27, 1.2), (76.4, 0, -47))
    k.box(trim, (2.0, 27, 1.2), (76.4, 0, -32))
    k.poly(tile, (-42, 30, -62), (78, 30, -62), (74, 36, -39.5), (-38, 36, -39.5))
    k.poly(tile, (-42, 30, -17), (78, 30, -17), (74, 36, -39.5), (-38, 36, -39.5))
    k.poly(w, (78, 30, -62), (78, 30, -17), (74, 36, -39.5))
    k.poly(w, (-42, 30, -62), (-42, 30, -17), (-38, 36, -39.5))
    return k.node("museum-nasional", 4.0, 0.42, 8)


def dpr():
    # 1968: the parliament's great hall: a dome cut in two and pulled apart like a pair of green wings about to lift, over a white ring of offices. +x is the front.
    k = Kit()
    green, white, pane, rib, floor_ = mat("dpr_green", 0x5E8F78, 0.5, 0.15), stone("dpr_white", 0xE6E5DF, 0.75), glass(0x46575E), stone("dpr_rib", 0xF0EFEA, 0.7), stone("dpr_floor", 0xBDB8AC)
    k.box(floor_, (104, 3.0, 104), (0, 0, 0))
    solid(k, pane, -44, 44, -44, 44, 3, 9.6)
    for ax, az in SIDES:
        F = facing(ax * 46, az * 46, ax, az)
        for i in range(23):
            k.box(white, (0.8, 7, 2.4), (mix(-45, 45, i / 22), 3, 0), F)
        k.box(white, (96, 1.3, 5), (0, 9.4, 0), F)
    # The wings: each half springs from low on its outer side up to an arch over the middle, and past it.
    n, m = 20, 8
    for s in (-1, 1):
        rows = []
        for j in range(m + 1):
            t = j / m
            row = []
            for i in range(n + 1):
                u = 2 * i / n - 1
                arch = math.sqrt(max(0, 1 - u * u))
                y = 11 + (26 * arch) * (math.sin(t * math.pi / 2) ** 0.85) + 3 * t * arch
                z = s * (mix(47 * (0.25 + 0.75 * arch), -2.5, t))
                row.append((u * 47, y, z))
            rows.append(row)
        k.grid(green, rows, angle=60)
        k.grid(white, [[(x, y - 0.9, z) for x, y, z in r] for r in rows], angle=60)
        k.pipe(rib, rows[-1], 0.9, 6)
        k.pipe(rib, rows[0], 0.8, 6)
    for x in (-47, 47):
        k.box(rib, (5, 9, 9), (x, 3, 0))
    k.box(pane, (70, 12, 0.6), (0, 10, 0))
    F = facing(52, 0, 1, 0)
    for i in range(8):
        k.box(floor_, (40, 3.0 - i * 0.37, 0.9), (0, 0, 0.4 + i * 0.8), F)
    k.box(white, (30, 1.2, 14), (0, 9.4, -1), F)
    for s in (-13, -4.5, 4.5, 13):
        k.box(white, (1.2, 6.6, 1.2), (s, 3, 4.4), F)
    # The five columns of the monument on the terrace.
    return k.node("dpr-building", 6.0, 0.48, 8)


def pancoran():
    # 1966: a man of bronze, 11 m tall, flying off the end of a bent pier 27 m high.
    k = Kit()
    bronze, conc = metal("sd_bronze", 0x5A4A33, 0.45, 0.6), stone("pan_conc", 0x8E8B84)
    k.turned(stone("sd_rim", 0xB7B2A6), [(8, 0), (8, 0.8), (6.8, 1.0), (6.6, 1.0), (0.1, 1.2)], 32, angle=20)
    line = [(-3.6, 0.6), (-3.0, 7), (-1.6, 14), (0.4, 20.4), (3.2, 25.6), (4.4, 27)]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(line, line[1:])):
        w0, w1 = mix(2.6, 1.5, i / 5), mix(2.6, 1.5, (i + 1) / 5)
        d0, d1 = mix(2.0, 1.1, i / 5), mix(2.0, 1.1, (i + 1) / 5)
        k.grid(conc, [[(x0 - d0, y0, -w0), (x0 + d0, y0, -w0), (x0 + d0, y0, w0), (x0 - d0, y0, w0)], [(x1 - d1, y1, -w1), (x1 + d1, y1, -w1), (x1 + d1, y1, w1), (x1 - d1, y1, w1)]], True, 15)
    k.poly(conc, (3.3, 27, -1.5), (5.5, 27, -1.5), (5.5, 27, 1.5), (3.3, 27, 1.5))
    # The flyer: one foot down, body thrown forward, an arm pointing on, a cloth streaming off him.
    P = lambda *p: p  # noqa: E731
    k.pipe(bronze, [P(3.6, 27, 0.5), P(4.6, 29.6, 0.5), P(5.4, 32, 0.4)], [0.34, 0.48, 0.66], 9)
    k.pipe(bronze, [P(0.6, 30.4, -0.9), P(3.2, 30.9, -0.7), P(5.3, 32, -0.4)], [0.28, 0.46, 0.66], 9)
    k.pipe(bronze, [P(5.2, 31.8, 0), P(6.2, 33.2, 0), P(7.5, 34.8, 0), P(8.0, 35.4, 0)], [0.75, 0.72, 0.95, 0.5], 10)
    k.pipe(bronze, [P(8.0, 35.4, 0), P(8.4, 36.0, 0)], 0.32, 8)
    k.ball(bronze, 0.56, P(8.7, 36.5, 0), (1, 1.2, 0.9), 12, 8)
    k.pipe(bronze, [P(7.6, 35.0, 0.9), P(9.6, 35.8, 1.2), P(11.6, 36.8, 1.1)], [0.4, 0.32, 0.22], 8)
    k.pipe(bronze, [P(7.4, 34.9, -0.9), P(5.6, 35.6, -2.2), P(3.8, 36.6, -2.6)], [0.4, 0.32, 0.22], 8)
    k.grid(bronze, [[P(7.0, 34.6, z * 0.9), P(5.0, 34.9 + z * 0.2, z * 1.4), P(2.8, 34.4 + z * 0.5, z * 1.7), P(0.8, 35.2 + z * 0.4, z * 1.3)] for z in (-1, -0.33, 0.33, 1)], angle=60)
    return k.node("pancoran-statue", 3.0, 0.5, 8)


def pemuda():
    # 1972: the Youth monument at Senayan: a lad of bronze holding up a dish of fire with both hands.
    k = Kit()
    bronze, conc, gold = metal("sd_bronze", 0x5A4A33, 0.45, 0.6), stone("pan_conc", 0x8E8B84), mat("mon_gold", 0xE0A92E, 0.25, 0.85)
    k.turned(stone("sd_rim", 0xB7B2A6), [(12, 0), (12, 0.7), (10.6, 0.9), (10.6, 0.6), (0.1, 0.6)], 36, angle=20)
    k.box(conc, (6, 1.2, 6), (0, 0.6, 0))
    k.box(conc, (3.2, 15, 3.2), (0, 1.6, 0), taper=0.78)
    k.box(conc, (4, 0.7, 4), (0, 16.5, 0))
    person(k, bronze, (0, 17.2, 0), 7.6, 0, (0.06, 0.36, 0.0), (0.06, 0.36, 0.0), 0.34)
    k.turned(bronze, [(0.3, 26.0), (1.5, 26.6), (1.7, 27.1), (1.4, 27.0), (0.05, 26.8)], 20, (0.4, 0, 0))
    k.turned(gold, [(0.9, 27), (1.1, 27.6), (0.7, 28.6), (0.35, 29.4), (0.03, 30.4)], 10, (0.4, 0, 0), angle=60)
    return k.node("pemuda-statue", 3.0, 0.5, 8)


def arjuna():
    # 1987: Arjuna's chariot at the corner of the square: eight horses in copper pulling two archers over a pool. +x is the way they go.
    k = Kit()
    m, pool, rim = metal("arj_copper", 0x6E5A3E, 0.45, 0.6), mat("sd_pool", 0x3E7C8C, 0.08, 0.2), stone("sd_rim", 0xB7B2A6)
    k.box(rim, (38, 0.9, 13), (0, 0, 0))
    k.box(pool, (36.6, 0.1, 11.6), (0, 0.86, 0))
    for i in range(4):
        for s in (-1, 1):
            x, z, y = 12 - i * 4.6, s * 2.0, 1.4 + (0.9 if (i + s) % 2 else 0.2)
            k.ball(m, 0.95, (x, y + 2.3, z), (1.5, 0.85, 0.7), 12, 8)
            k.pipe(m, [(x + 1.1, y + 2.6, z), (x + 1.9, y + 3.9, z), (x + 2.2, y + 4.4, z)], [0.55, 0.4, 0.3], 8)
            k.pipe(m, [(x + 2.0, y + 4.5, z), (x + 3.0, y + 3.9, z)], [0.36, 0.2], 7)
            for q, f in ((1.1, 1.0), (0.8, 1.9), (-1.1, -0.9), (-0.9, -0.2)):
                k.pipe(m, [(x + q, y + 2.0, z + (0.35 if f % 1 else -0.35)), (x + q + f * 0.6, y + 1.0, z + (0.35 if f % 1 else -0.35)), (x + q + f * 0.5, y - 0.5, z + (0.35 if f % 1 else -0.35))], [0.26, 0.18, 0.12], 6)
            k.pipe(m, [(x - 1.4, y + 2.6, z), (x - 2.3, y + 2.4, z), (x - 2.8, y + 1.6, z)], [0.2, 0.16, 0.05], 5)
            k.pipe(m, [(x + 0.6, y + 2.6, z), (x - 4, 3.6, s * 1.2)], 0.07, 4)
    k.box(m, (4.4, 1.6, 3.2), (-9.6, 2.4, 0))
    k.grid(m, [[(-7.4, 4.0, z), (-7.0, 5.6, z * 1.1)] for z in (-1.6, 0, 1.6)], angle=60)
    for s in (-1, 1):
        k.turned(m, [(1.5, -0.2), (1.7, 0), (1.5, 0.2)], 18, (0, 0, 0)) if False else None
        k.pipe(m, [(-10 + math.cos(TAU * i / 16) * 1.5, 2.4 + math.sin(TAU * i / 16) * 1.5, s * 1.9) for i in range(17)], 0.16, 5)
        for i in range(8):
            k.pipe(m, [(-10, 2.4, s * 1.9), (-10 + math.cos(TAU * i / 8) * 1.5, 2.4 + math.sin(TAU * i / 8) * 1.5, s * 1.9)], 0.07, 4)
    person(k, m, (-8.6, 4.0, -0.5), 3.6, 0, (0.36, 0.06, -0.05), (0.02, 0.06, 0.1), 0.24)
    person(k, m, (-10.6, 4.0, 0.7), 3.4, 0, None, (0.26, -0.1, 0))
    k.pipe(m, [(-7.1, 5.2, -0.9), (-6.6, 6.8, -0.9), (-7.1, 8.4, -0.9)], 0.07, 5)
    k.turned(m, [(0.1, 4), (0.12, 9), (1.3, 9.2), (0.8, 9.9), (0.05, 10.2)], 14, (-11.4, 0, 0))
    return k.node("arjuna-wijaya-chariot", 2.5, 0.5, 8)


def immanuel():
    # 1839: a round church, white, under a shallow dome with a lantern, a columned porch on three sides. +x is the front.
    k = Kit()
    w, trim, pane, lead = stone("imm_white", 0xEEEDE7, 0.78), stone("imm_trim", 0xF6F5F0, 0.72), glass(0x5B6A70), stone("imm_lead", 0xB8BDBE, 0.6)
    k.turned(trim, [(18, 0), (18, 1.6), (17, 1.6)], 40, angle=20)
    for i in range(20):
        a = TAU * i / 20
        F = facing(math.cos(a) * 14.6, math.sin(a) * 14.6, math.cos(a), math.sin(a))
        arches(k, w, F, -2.32, 2.32, 1.6, 9.4, 1, 0.42, 0.62, 0.4, (0.2, 0.1), pane, trim, 1.0, 1.4)
        k.box(trim, (0.6, 7.8, 0.4), (-2.3, 1.6, 0.1), F)
    k.turned(trim, [(14.8, 9.2), (15.8, 9.6), (15.8, 10.2), (15, 10.3), (15, 11.4), (13.4, 11.5), (13.4, 12.6)], 40, angle=20)
    k.turned(lead, [(13.4 * math.cos(q) + 0.02, 12.6 + 7.0 * math.sin(q)) for q in [i / 9 * 1.36 for i in range(10)]], 40, angle=60)
    for i in range(16):
        a = TAU * i / 16
        k.box(trim, (0.24, 2.6, 0.24), (math.cos(a) * 2.5, 19.3, math.sin(a) * 2.5))
    k.turned(pane, [(2.2, 19), (2.2, 21.8)], 16)
    k.turned(lead, [(3.0, 21.8), (2.9, 22.2), (2.0, 23.3), (0.8, 24), (0.2, 24.3)], 20, angle=40)
    k.pipe(trim, [(0, 24, 0), (0, 27, 0)], 0.1, 4)
    k.pipe(trim, [(0, 26.2, -0.6), (0, 26.2, 0.6)], 0.09, 4)
    for ax, az in ((1, 0), (0, 1), (0, -1), (-1, 0)):
        F = facing(ax * 14, az * 14, ax, az)
        n, q = (6, 8.6) if ax else (4, 5.2)
        d = 7.4 if ax else 3.2
        k.box(trim, (2 * q + 1.6, 1.6, d + 1), (0, 0, d / 2), F)
        for i in range(n):
            k.column(trim, F, mix(-q, q, i / (n - 1)), d - 0.4, 1.6, 8.4, 0.5, 12)
        k.box(trim, (2 * q + 1.8, 1.3, d + 0.8), (0, 8.4, d / 2), F)
        if ax:
            pediment(k, w, moved(F, d - 0.2), q + 1, 9.9, 3.0, 0.6)
            for s in (-1, 1):
                k.poly(lead, F(s * (q + 1), 9.9, d + 0.3), F(s * (q + 1), 9.9, 0), F(0, 12.9, 0), F(0, 12.9, d + 0.3))
        for i in range(5):
            k.box(trim, (2 * q + 1, 1.6 - i * 0.32, 0.5), (0, 0, d + 0.7 + i * 0.5), F)
    return k.node("immanuel-church", 3.0, 0.42, 8)


NAMES = {"istiqlal": "istiqlal-mosque", "katedral": "jakarta-cathedral", "selamat_datang": "selamat-datang-monument", "istana": "istana-merdeka", "fatahillah": "fatahillah-museum", "senirupa": "museum-seni-rupa", "museum_bi": "museum-bank-indonesia",
         "kota": "jakarta-kota-station", "gbk": "gelora-bung-karno", "jis": "jakarta-international-stadium", "wisma": "wisma-46", "autograph": "autograph-tower", "dpr": "dpr-building", "pancoran": "pancoran-statue", "pemuda": "pemuda-statue",
         "arjuna": "arjuna-wijaya-chariot", "immanuel": "immanuel-church"}

if __name__ == "__main__":
    build(NAMES, (monas, istiqlal, katedral, selamat_datang, istana, fatahillah, senirupa, museum_bi, kota, gbk, jis, wisma, autograph, museum_nasional, dpr, pancoran, pemuda, arjuna, immanuel), sys.argv[1:])

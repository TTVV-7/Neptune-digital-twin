"""Washington's best-known buildings for City Drive, one file each, which stand wherever a place is built round them from the open
map (src/drive-app/city/icon-places.js says where, and which mapped buildings each takes the place of).

    ~/bl/bin/python scripts/blender/washington.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading icon-places.js gives it, +z to the right
of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import lib  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import Kit  # noqa: E402
from america import *  # noqa: E402,F403
from london import gable, perp, spike, turret  # noqa: E402
from paris import pinnacle, rose, statue  # noqa: E402

W = (0.42, 0.34)        # how much of a bay is wall round a plain window
TALL = (0.44, 0.2)


def us_capitol():
    # 229 m from the House's end to the Senate's, white marble over its terrace; the cast-iron dome over the middle, 88 m to the feathers of the figure on it.
    k = Kit()
    M = stone, trim, pane, roof = paint("cap", 0xE9E6DD, 0xF3F0E8, 0x38424A, 0xB9B6AC)
    grey = mat("cap_terrace", 0xCFCBC0, 0.92)
    bronze = mat("cap_bronze", 0x4B5A50, 0.6, 0.3)
    wing = [(5.2, (0.5, 0.42), 0.7), (8.4, (0.46, 0.24), 0), (4.6, (0.5, 0.36), 0)]
    link = [(5.0, (0.5, 0.42), 0.7), (7.6, (0.46, 0.24), 0), (4.0, (0.5, 0.36), 0)]
    # The terrace that carries it on the side of the Mall, and the two great flights down from it.
    block(k, grey, 20, 66, -84, 84, -14, 1.2)
    block(k, grey, -44, 52, -114, 114, -14, 0.6)
    F = facing(66, 0, 1, 0)
    openings(k, grey, pane, F, -84, 84, -8, -1.5, 28, 1, (0.5, 0.36), 0.5)
    k.cornice(trim, F, -84, 84, [(0, 0.4), (0.5, 0.8), (0.5, 2.2), (-0.6, 2.2)])
    for e in (-1, 1):
        steps(k, grey, F, 9, -12, 1.2, 0, 22, 14, e * 34, 1.6)
    # The two wings' halls, the corridors to them, the older wings, and the middle.
    for e in (-1, 1):
        z = lambda a, b: (min(e * a, e * b), max(e * a, e * b))  # noqa: E731
        y = hall(k, M, oblong(-30, 48, *z(68, 106)), 0.6, wing, 4.6, 1.1, 1.6, order=(1, 2, 0.7, 0.3))
        for n in (16,):
            G = facing(48, e * 87, 1, 0)
            for i in range(12):
                k.column(trim, G, -15 + i * 30 / 11, 3.2, 5.8, y - 2.4, 0.62, 8)
            k.box(stone, (33, 5.2, 4.6), (0, 0.6, 2.3), G)
            k.box(stone, (33, 2.4, 4.6), (0, y - 2.4, 2.3), G)
            k.cornice(trim, lambda s, h, d=0.0: G(s, h, d + 4.6), -17, 17, [(0, y - 0.8), (0.7, y - 0.3), (0.7, y + 0.2), (0, y + 0.2)])
            k.box(trim, (33, 1.4, 0.5), (0, y, 4.4), G)
        E = facing(-30, e * 88.5, -1, 0)
        k.box(stone, (31, 5.2, 12), (0, 0.6, 6), E)
        portico(k, M, E, 15.5, 5.8, y, 8, 12, 5.2, 0.7, 2.4)
        steps(k, grey, E, 13, 0, 5.8, 12, 24, 12)
        S = facing(9, e * 106, 0, e)
        k.box(stone, (60, 5.2, 5), (0, 0.6, 2.5), S)
        k.box(stone, (60, 2.4, 5), (0, y - 2.4, 2.5), S)
        for i in range(14):
            k.column(trim, S, -28.5 + i * 57 / 13, 3.6, 5.8, y - 2.4, 0.62, 6)
        k.poly(roof, *[S(a, y + 0.05, d) for a, d in ((-30, 0), (30, 0), (30, 5), (-30, 5))])
        hall(k, M, oblong(-10, 18, *z(53, 68)), 0.6, link, 3.8, 0.9, 1.3, skip=(1, 3) if e else ())
        for x, a in ((18, 1), (-10, -1)):
            G = facing(x, e * 60.5, a, 0)
            for i in range(5):
                k.column(trim, G, -6 + i * 3, 1.0, 5.6, 14.8, 0.45, 6)
            k.box(trim, (14, 1.4, 1.8), (0, 14.8, 0.9), G)
        y1 = hall(k, M, oblong(-19, 28, *z(24, 54)), 0.6, [(5.2, (0.5, 0.42), 0.7), (8.4, (0.46, 0.24), 0), (5.0, (0.5, 0.36), 0)], 4.3, 1.0, 1.5, order=(1, 2, 0.7, 0.35))
        drum(k, trim, 4, e * 39, [(8, y1), (8, y1 + 2.2), (7.4, y1 + 2.4)], 24)
        dome(k, stone, 4, e * 39, 7.4, y1 + 2.4, 4.2, 24)
        ringed(k, trim, 4, e * 39, 1.5, 6, y1 + 6.4, y1 + 8.4, 0.2, 4, cap=False)
        dome(k, trim, 4, e * 39, 1.9, y1 + 8.4, 1.2, 10, rows=3)
    y = hall(k, M, oblong(-22, 50, -25, 25), 0.6, [(5.2, (0.5, 0.42), 0.7), (9.0, (0.46, 0.24), 0), (5.6, (0.5, 0.36), 0)], 4.2, 1.1, 1.6)
    G = facing(50, 0, 1, 0)
    k.box(stone, (32, 5.2, 5), (0, 0.6, 2.5), G)
    for i in range(10):
        k.column(trim, G, -14 + i * 28 / 9, 3.4, 5.8, y - 2.4, 0.66, 8)
    k.box(stone, (32, 2.4, 5), (0, y - 2.4, 2.5), G)
    k.box(trim, (33, 1.6, 0.5), (0, y, 4.8), G)
    k.poly(roof, *[G(a, y + 0.05, d) for a, d in ((-16, 0), (16, 0), (16, 5), (-16, 5))])
    # The east front: a long colonnade, its middle stepping out under the pediment.
    E = facing(-22, 0, -1, 0)
    k.box(stone, (50, 5.2, 9), (0, 0.6, 4.5), E)
    k.box(stone, (50, 2.4, 9), (0, y - 2.4, 4.5), E)
    for i in range(14):
        k.column(trim, E, -23.5 + i * 47 / 13, 7.6, 5.8, y - 2.4, 0.66, 8)
    k.box(stone, (24, 5.2, 9), (0, 0.6, 13), E)
    portico(k, M, E, 12, 5.8, y, 8, 17, 5.4, 0.7, 2.4, back=False)
    steps(k, grey, E, 11, 0, 5.8, 17, 31, 12, cheeks=1.4)
    # The dome: its skirt, the peristyle of 36 columns, the upper drum, the ribbed shell, the lantern and the figure.
    x, z = 10, 0
    block(k, stone, x - 19, x + 19, -19, 19, y, y + 4)
    drum(k, trim, x, z, [(21.5, y + 3), (21.5, y + 6), (20.6, y + 6.6), (20.6, y + 9.6), (19.6, y + 10)], 36)
    b = y + 10
    drum(k, stone, x, z, [(15.6, b), (15.6, b + 10)], 36)
    slits(k, pane, x, z, 15.62, 36, b + 1, b + 7.6, 1.25)
    ringed(k, trim, x, z, 18.6, 36, b, b + 8.6, 0.52, 6)
    drum(k, trim, x, z, [(15.6, b + 8.6), (19.4, b + 8.6), (19.4, b + 9.8), (20.1, b + 10.2), (20.1, b + 10.8), (19.2, b + 10.8), (19.2, b + 12), (15.4, b + 12.1)], 36, 25)
    c = b + 12
    drum(k, stone, x, z, [(15.4, c), (15.4, c + 7.4)], 36)
    slits(k, pane, x, z, 15.44, 36, c + 1.4, c + 5.4, 1.2)
    for i in range(36):
        k.box(trim, (0.7, 7, 0.6), (0, c, 0.1), around(TAU * (i + 0.5) / 36, 15.4, 0, x, z))
    drum(k, trim, x, z, [(15.4, c + 7), (16.4, c + 7.4), (16.4, c + 8), (15.2, c + 8.2), (15.0, c + 9.4)], 36, 25)
    d = c + 9.2
    prof = [(15.0, d), (14.6, d + 3.4), (13.5, d + 6.8), (11.7, d + 9.9), (9.3, d + 12.6), (6.6, d + 14.6), (4.8, d + 15.4)]
    drum(k, stone, x, z, prof, 36, 60)
    for i in range(36):
        a = TAU * (i + 0.5) / 36
        k.pipe(trim, [(x + math.cos(a) * r, h, z + math.sin(a) * r) for r, h in prof], [0.42, 0.42, 0.38, 0.34, 0.28, 0.2, 0.16], 4)
    for i in range(12):
        for q, r, s in ((d + 6.0, 13.95, 0.62), (d + 10.6, 11.25, 0.5)):
            a = TAU * i / 12
            k.ball(pane, s, (x + math.cos(a) * r, q, z + math.sin(a) * r), segs=6, rings=4)
    t = d + 15.3
    drum(k, trim, x, z, [(5.0, t - 0.4), (5.6, t), (5.6, t + 0.9), (4.4, t + 1)], 24)
    drum(k, pane, x, z, [(2.7, t + 1), (2.7, t + 6)], 12)
    ringed(k, trim, x, z, 3.7, 12, t + 1, t + 6, 0.24, 5)
    drum(k, trim, x, z, [(3.0, t + 6), (4.3, t + 6), (4.3, t + 6.8), (3.0, t + 7.4), (2.0, t + 8.4), (1.5, t + 9.2), (1.5, t + 10)], 18)
    statue(k, bronze, (x, t + 10, z), 5.9)
    return k.node("us-capitol", 7.0, 0.55, 12)


def white_house():
    # 52 m by 26: painted sandstone, the south front's three storeys with its round bow of six columns and the balcony behind them; the north front's portico over the drive.
    k = Kit()
    M = stone, trim, pane, roof = paint("wh", 0xF1EFE8, 0xFAF8F2, 0x2F3942, 0x9A9890, 0.7)
    dark = mat("wh_shut", 0xE4E2DA, 0.8)
    rows = [(4.6, (0.68, 0.44), 0.5), (6.0, (0.68, 0.38), 0), (4.6, (0.68, 0.44), 0)]
    hall(k, M, oblong(-16, 10, -26, 26), 0, rows, 4.7, 0.9, 0, order=(1, 2, 0.6, 0.22), foot=3)
    for pts in (oblong(-16, 10, -26, 26),):
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], (0, 0))
            k.cornice(trim, F, -h, h, [(0.4, 15.4), (0.4, 16.9), (-0.2, 16.9), (-0.2, 15.4)], False)
            for j in range(round(2 * h / 1.2)):
                k.box(pane, (0.5, 0.8, 0.1), (-h + 0.6 + j * 1.2, 15.8, 0.4), F)
            # (Every other window's gable or arched hood, on the main floor.)
            n = round(2 * h / 4.7)
            for j in range(n):
                s = -h + (j + 0.5) * 2 * h / n
                k.box(trim, (2.9, 0.28, 0.8), (s, 9.8, 0.2), F)
                for a, b in ((0.6, 3.6), (5.4, 9.4), (11.4, 14.4)):
                    k.box(trim, (0.12, b - a, 0.1), (s, a, -0.34), F)
                    k.box(trim, (1.6, 0.12, 0.1), (s, (a + b) / 2, -0.34), F)
                if j % 2:
                    k.add(trim, [F(s - 1.5, 10.05, 0.5), F(s + 1.5, 10.05, 0.5), F(s, 10.95, 0.5), F(s - 1.5, 10.05, 0), F(s + 1.5, 10.05, 0), F(s, 10.95, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4)], 20)
    # (The storey behind the balustrade, its chimneys and the flagpole.)
    hall(k, (dark, trim, pane, roof), oblong(-13, 7, -23, 23), 15.4, [(3.3, (0.6, 0.4), 0)], 3.8, 0.4, 0.4)
    for x, z in ((-10, -10), (-10, 10), (4, -13), (4, 13)):
        block(k, trim, x - 0.8, x + 0.8, z - 1.7, z + 1.7, 18.6, 22.0)
    k.pipe(trim, [(-3, 18.6, 0), (-3, 27, 0)], 0.09, 5)
    k.poly(mat("flag_r", 0xB3383A, 0.8), (-3, 26.8, 0), (-3, 24.9, 0), (-3, 24.9, 3.4), (-3, 26.8, 3.4))
    k.poly(mat("flag_b", 0x2F3F74, 0.8), (-3.02, 26.8, 0), (-3.02, 25.8, 0), (-3.02, 25.8, 1.4), (-3.02, 26.8, 1.4))
    # The bow, its porch and the two stairs that curve up to it.
    a0, a1 = -math.pi / 2, math.pi / 2
    for y0, y1, w0, w1 in ((0, 4.6, 1.2, 3.4), (4.6, 10.6, 5.4, 9.6), (10.6, 15.2, 11.4, 14.2)):
        drum(k, stone, 9.6, 0, [(5.4, y0), (5.4, y1)], 20, a0=a0, a1=a1)
        for i in (-1, 0, 1):
            k.box(pane, (1.7, w1 - w0, 0.24), (0, w0, 0.02), around(i * 0.72, 5.4, 0, 9.6, 0))
    drum(k, stone, 10, 0, [(8.4, -3), (8.4, 4.3), (8.8, 4.4), (8.8, 4.8), (5, 4.8)], 24, a0=a0, a1=a1)
    for i in range(5):
        k.box(pane, (2.0, 2.9, 0.2), (0, 0.4, 0), around(-1.2 + 0.6 * i, 8.4, 0, 10, 0))
    ringed(k, trim, 10, 0, 7.9, 6, 4.8, 14.2, 0.52, 10, -math.pi / 2 - 0.12, math.pi / 2 + 0.12)
    drum(k, trim, 10, 0, [(5, 10.0), (7.9, 10.0), (7.9, 10.5), (7.7, 10.5), (7.7, 11.3), (7.5, 11.3), (7.5, 10.5), (5, 10.5)], 24, a0=a0, a1=a1)
    drum(k, trim, 10, 0, [(5, 14.0), (8.5, 14.0), (8.5, 15.0), (9.2, 15.3), (9.2, 15.6), (8.6, 15.6), (8.6, 16.9), (8.1, 16.9), (8.1, 15.6), (0.1, 15.7)], 24, a0=a0, a1=a1)
    for e in (-1, 1):
        for i in range(12):
            a = e * (1.45 - 0.085 * i)
            F = around(a, 10.2, 0, 10, 0)
            k.box(stone, (1.05, 0.4 + i * 0.4, 2.6), (0, 0, 0), F)
        k.pipe(trim, [(10 + math.cos(e * (1.45 - 0.085 * i)) * 11.5, 1.4 + i * 0.4, math.sin(e * (1.45 - 0.085 * i)) * 11.5) for i in range(12)], 0.12, 4)
    # The north portico.
    N = facing(-16, 0, -1, 0)
    k.box(stone, (17.5, 4.6, 10.5), (0, 0, 5.2), N)
    portico(k, M, N, 8.4, 4.6, 15.3, 4, 10.2, 3.6, 0.66, 1.9, 2, carving=False)
    steps(k, stone, N, 8.4, 1.6, 4.6, 10.4, 14, 8)
    k.pipe(mat("wh_iron", 0x26282A, 0.5, 0.4), [N(0, 13.4, 5), N(0, 9.6, 5)], 0.06, 4)
    k.ball(mat("wh_lamp", 0xF3DDA0, 0.4, 0, 0xFFE0A0, 0.8), 0.7, N(0, 9.0, 5), (1, 1.3, 1), 6, 5)
    return k.node("white-house", 5.0, 0.5, 14)


def lincoln_memorial():
    # A Doric temple 57 m by 36, 36 columns round it, one for each state there was; the seated figure in the light between them.
    k = Kit()
    M = stone, trim, pane, roof = paint("lin", 0xEFEBE1, 0xF6F3EA, 0x2C3034, 0xD9D5C9)
    dusk = mat("lin_in", 0xA8A08F, 0.95)
    base = mat("lin_base", 0xCDC6B7, 0.92)
    x, z = 18, 28.5
    block(k, base, -30, 30, -40, 40, -6, 3.2, base)
    k.band(trim, oblong(-30, 30, -40, 40)[::-1], [(0, 2.6), (0.4, 2.8), (0.4, 3.4), (-0.6, 3.4)])
    for i in range(3):
        block(k, stone, -x - 2.4 + i * 0.7, x + 2.4 - i * 0.7, -z - 2.4 + i * 0.7, z + 2.4 - i * 0.7, 3.2 + i * 1.3, 4.5 + i * 1.3)
    y = 7.1
    # (Its columns lean in a little, and stand two metres and more across.)
    for i in range(12):
        for e in (-1, 1):
            k.column(trim, facing(0, 0, 1, 0), -z + 1.3 + i * (2 * z - 2.6) / 11, e * (x - 1.3), y, y + 13.4, 1.12, 12)
    for i in range(1, 7):
        for e in (-1, 1):
            k.column(trim, facing(0, 0, 0, e), -x + 1.3 + i * (2 * x - 2.6) / 7, z - 1.3, y, y + 13.4, 1.12, 12)
    t = y + 13.4
    for f in (oblong(-x, x, -z, z),):
        block(k, stone, -x, x, -z, z, t, t + 3.6)
        k.band(trim, f[::-1], [(0, t + 1.5), (0.15, t + 1.6), (0.15, t + 1.9), (0, t + 2)])
        k.band(trim, f[::-1], [(0, t + 3.2), (0.9, t + 3.7), (0.9, t + 4.1), (0.2, t + 4.6), (-0.6, t + 4.6)])
        for i in range(24):
            for e in (-1, 1):
                k.box(trim, (0.9, 1.1, 0.24), (-z + 1.2 + i * (2 * z - 2.4) / 23, t + 2.05, 0), facing(e * x, 0, e, 0))
        for i in range(16):
            for e in (-1, 1):
                k.box(trim, (0.9, 1.1, 0.24), (-x + 1.2 + i * (2 * x - 2.4) / 15, t + 2.05, 0), facing(0, e * z, 0, e))
    # The hall inside, open to the east, and the attic over it with the states' swags.
    a, b = 12.4, 21.5
    for p, q in (((-a, -b), (-a, b)), ((-a, -b), (a, -b)), ((-a, b), (a, b)), ((a, -b), (a, -7)), ((a, 7), (a, b))):
        F, h = wall(p, q, (0, 0))
        k.poly(stone, F(-h, y), F(h, y), F(h, t), F(-h, t))
    for e in (-1, 1):
        k.poly(dusk, (a, y, e * 7), (-a + 0.5, y, e * 9), (-a + 0.5, t, e * 9), (a, t, e * 7))
        k.column(trim, facing(a, 0, 1, 0), e * 3.6, -0.6, y, t, 0.95, 10)
    k.poly(dusk, (-a + 0.5, y, -9), (-a + 0.5, y, 9), (-a + 0.5, t, 9), (-a + 0.5, t, -9))
    k.poly(dusk, (a, y + 0.05, -7), (a, y + 0.05, 7), (-a, y + 0.05, 9), (-a, y + 0.05, -9))
    block(k, stone, -a, a, -b, b, t + 3.6, 30.2, roof)
    k.band(trim, oblong(-a, a, -b, b)[::-1], [(0, 29.0), (0.5, 29.5), (0.5, 30.3), (-0.6, 30.3)])
    for e in (-1, 1):
        for i in range(16):
            k.box(trim, (1.5, 0.7, 0.3), (-b + 1.6 + i * (2 * b - 3.2) / 15, 27.3, 0), facing(e * a, 0, e, 0))
    # Lincoln in his chair.
    white = mat("lin_statue", 0xF7F4EC, 0.7)
    X = -6.5
    block(k, white, X - 3, X + 3, -2.7, 2.7, y, y + 2.6)
    block(k, white, X - 2.4, X - 1.2, -2.2, 2.2, y + 2.6, y + 6.2)
    for e in (-1, 1):
        block(k, white, X - 2.2, X + 1.6, e * 1.9 - 0.4, e * 1.9 + 0.4, y + 2.6, y + 4.6)
        k.pipe(white, [(X - 0.9, y + 4.5, e * 0.7), (X + 1.4, y + 4.5, e * 0.8), (X + 1.7, y + 2.7, e * 0.8)], [0.72, 0.62, 0.42], 8)
        k.pipe(white, [(X - 1.0, y + 6.6, e * 1.15), (X - 0.4, y + 5.2, e * 1.7), (X + 1.4, y + 4.9, e * 1.8)], [0.5, 0.42, 0.28], 7)
    k.turned(white, [(1.3, 4.1), (1.35, 5.2), (1.5, 6.3), (1.0, 7.0), (0.42, 7.2)], 10, (X - 1.0, y, 0), (0.8, 1), angle=70)
    k.ball(white, 0.68, (X - 0.8, y + 7.8, 0), (0.95, 1.2, 0.85), 10, 8)
    # The flights down to the pool.
    F = facing(20, 0, 1, 0)
    steps(k, stone, F, 20, 3.2, y, 0, 10.5, 12)
    steps(k, base, facing(30, 0, 1, 0), 20, -3.5, 3.2, 0, 22, 18, cheeks=3)
    return k.node("lincoln-memorial", 7.0, 0.5, 14, broad=True)


def washington_monument():
    # 169 m of marble, 16.8 m square at its foot and 10.5 at its shoulders, paler below the line at 46 m where the building stopped for the war; the ring of fifty flags.
    k = Kit()
    low, high = mat("wm_low", 0xF0ECE2, 0.86), mat("wm_high", 0xE2DACA, 0.86)
    pane, dark = glass(0x22282C), mat("wm_red", 0xB03A30, 0.5, 0, 0xE04030, 0.6)
    square = lambda h: [(-h, -h), (h, -h), (h, h), (-h, h)]  # noqa: E731
    at = lambda y: mix(8.4, 5.25, y / 152.4)  # noqa: E731
    for m, a, b in ((low, -3, 46), (high, 46, 152.4)):
        n = 8
        k.grid(m, [[(x, y, z) for x, z in square(at(max(y, 0)))] for y in (mix(a, b, i / n) for i in range(n + 1))], True, 20)
    k.grid(high, [[(x, 152.4, z) for x, z in square(5.25)], [(x, 168.4, z) for x, z in square(0.35)]], True, 20)
    k.box(mat("wm_tip", 0xB9BCC0, 0.3, 0.8), (0.7, 0.9, 0.7), (0, 168.4, 0), None, 0.05)
    for ax, az in SIDES:
        F = facing(ax * 4.72, az * 4.72, ax, az)
        for e in (-1, 1):
            k.box(pane, (0.9, 0.6, 0.5), (e * 1.5, 153.6, 0.35), F)
            k.box(dark, (0.4, 0.4, 0.5), (e * 1.5, 155.6, -0.3), F)
    k.box(pane, (2.2, 4.6, 0.4), (0, 0, 0.1), facing(8.35, 0, 1, 0))
    pale = mat("wm_plaza", 0xD9D4C8, 0.95)
    k.turned(pale, [(0.1, 0.12), (39, 0.1), (39, -1.5)], 48)
    pole, red, blue = mat("wm_pole", 0xE6E7E8, 0.4, 0.5), mat("flag_r", 0xB3383A, 0.8), mat("flag_b", 0x2F3F74, 0.8)
    white = mat("flag_w", 0xEDEAE4, 0.8)
    for i in range(50):
        a = TAU * i / 50
        x, z = math.cos(a) * 37, math.sin(a) * 37
        k.pipe(pole, [(x, 0, z), (x, 7.6, z)], 0.06, 4)
        p = lambda s, y: (x + s, y, z + math.sin(s * 2.6 + i) * 0.18)  # noqa: E731,B023
        for m, y0, y1 in ((red, 7.4, 7.0), (white, 7.0, 6.6), (red, 6.6, 6.2)):
            k.poly(m, p(0, y0), p(2.2, y0), p(2.2, y1), p(0, y1))
        k.poly(blue, (x, 7.42, z + 0.04), (x + 0.9, 7.42, z + 0.14), (x + 0.9, 6.75, z + 0.14), (x, 6.75, z + 0.04))
        k.poly(blue, (x, 7.42, z - 0.1), (x + 0.9, 7.42, z - 0.06), (x + 0.9, 6.75, z - 0.06), (x, 6.75, z - 0.1))
    return k.node("washington-monument", 6.0, 0.7, 10, broad=True)


def jefferson_memorial():
    # A round temple on the Tidal Basin: 26 columns about a domed room open on four sides, a porch of twelve to the north, the bronze figure within.
    k = Kit()
    M = stone, trim, pane, roof = paint("jef", 0xEDEAE1, 0xF5F2EA, 0x2C3034, 0xDAD6CB)
    base, dusk, bronze = mat("jef_base", 0xD5D0C4, 0.92), mat("jef_in", 0xBDB5A4, 0.95), mat("jef_bronze", 0x4A4038, 0.5, 0.5)
    c = -2
    for r, y0, y1 in ((44, -4, 1.2), (38, 1.2, 2.6), (33, 2.6, 4.2), (28.6, 4.2, 5.6)):
        drum(k, base, c, 0, [(r, y0), (r, y1), (0.1, y1)], 48, 20)
    y, t = 5.6, 18.4
    ringed(k, trim, c, 0, 25.4, 26, y, t, 0.76, 10)
    for i in range(4):
        a = TAU * i / 4
        for q, m, s in ((17.6, stone, 0.32), (16.6, dusk, 0.32)):
            drum(k, m, c, 0, [(q, y), (q, t)], 12, a0=a + s, a1=a + TAU / 4 - s)
        for e in (-1, 1):
            k.column(trim, around(a, 17, 0, c, 0), e * 2.4, 0, y, t, 0.6, 8)
    drum(k, dusk, c, 0, [(17.6, t), (0.1, t + 0.1)], 32)
    drum(k, trim, c, 0, [(17.6, t), (26.8, t), (26.8, t + 1.4), (26.6, t + 1.5), (26.6, t + 2.4), (27.6, t + 2.9), (27.6, t + 3.3), (26.9, t + 3.4), (26.9, t + 4.6), (26.3, t + 4.6), (26.3, t + 3.6), (19.2, t + 3.9)], 52, 25)
    drum(k, stone, c, 0, [(19.2, t + 3.8), (19.2, t + 9.6), (19.8, t + 9.9), (19.8, t + 10.6), (18.6, t + 10.6)], 48, 25)
    d = t + 10.6
    drum(k, trim, c, 0, [(18.6, d), (18.6, d + 0.8), (17.7, d + 0.8), (17.7, d + 1.6), (16.8, d + 1.6), (16.8, d + 2.3), (16.0, d + 2.4)], 48, 20)
    dome(k, stone, c, 0, 16.0, d + 2.4, 7.6, 48)
    F = facing(12, 0, 1, 0)
    k.box(base, (32, 9.6, 21), (0, -4, 10.5), F)
    for d0, n in ((16.4, 8), (12.2, 0)):
        for i in range(8 if n else 0):
            k.column(trim, F, -13.6 + i * 27.2 / 7, d0, y, t, 0.76, 10)
    for e in (-1, 1):
        for d0 in (11.6, 7.2):
            k.column(trim, F, e * 13.6, d0, y, t, 0.76, 10)
    k.box(stone, (30, 3.2, 17.6), (0, t, 8.9), F)
    k.cornice(trim, lambda s, h, q=0.0: F(s, h, q + 17.7), -15.6, 15.6, [(0, t + 2.2), (0.8, t + 2.8), (0.8, t + 3.3), (0, t + 3.3)])
    from paris import temple_front
    temple_front(k, stone, trim, lambda s, h, q=0.0: F(s, h, q + 17.7), 15, t + 3.2, 5.0, 1.0, 0.8)
    for e in (-1, 1):
        k.poly(roof, F(e * 15.4, t + 3.3, 17.6), F(e * 15.4, t + 3.3, 2), F(0, t + 8.4, 2), F(0, t + 8.4, 17.6))
    steps(k, base, F, 15, -2, y, 20, 41, 18, cheeks=2.5)
    block(k, mat("jef_plinth", 0x2A2A2C, 0.5), c - 1.6, c + 1.6, -1.6, 1.6, y, y + 1.9)
    statue(k, bronze, (c, y + 1.9, 0), 5.8)
    return k.node("jefferson-memorial", 7.0, 0.5, 14, broad=True)


def smithsonian_castle():
    # James Renwick's: Norman, in the dark red sandstone of Seneca, 135 m long and no two of its towers alike.
    k = Kit()
    M = stone, trim, pane, roof = paint("smc", 0x8C5646, 0x9A6552, 0x2A2C30, 0x5E6064)
    tile = mat("smc_slate", 0x55585C, 0.8)

    def crown(x0, x1, z0, z1, y, teeth=1.5):
        # (A corbelled table and battlements round a tower's head.)
        pts = oblong(x0, x1, z0, z1)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], ((x0 + x1) / 2, (z0 + z1) / 2))
            k.cornice(trim, F, -h - 0.4, h + 0.4, [(0, y - 1.3), (0.4, y - 0.7), (0.4, y + 0.4), (-0.4, y + 0.4)], False)
            n = max(2, round(2 * h / teeth))
            for j in range(n):
                k.box(trim, (h / n * 1.1, 0.9, 0.5), (-h + (j + 0.5) * 2 * h / n, y + 0.4, 0.1), F)

    def shaft(x0, x1, z0, z1, y0, floors, n=2, spire=0.0, head=True, half=0.55):
        pts = oblong(x0, x1, z0, z1)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], ((x0 + x1) / 2, (z0 + z1) / 2))
            y = y0
            for f, kind in floors:
                arched(k, M, F, -h, h, y, y + f, n if kind != 1 else 1, y + f * 0.66, min(half, h / n * 0.5) if kind != 1 else min(1.3, h * 0.4), y + f * 0.2, 0.4, (0.16, 0.12), steps_=6)
                k.box(trim, (2 * h, 0.28, 0.4), (0, y + f - 0.14, 0), F)
                y += f
            for e in (-1, 1):
                k.box(trim, (0.7, y - y0, 0.4), (e * (h - 0.3), y0, 0.05), F)
        if head:
            crown(x0, x1, z0, z1, y)
        k.poly(roof, *[(x, y + 0.1, z) for x, z in pts])
        if spire:
            c = middle(pts)
            k.grid(tile, [[(x, y + 0.4, z) for x, z in oblong(x0 + 0.5, x1 - 0.5, z0 + 0.5, z1 - 0.5)], [(c[0], y + spire, c[1])] * 4], True, 20)
        return y

    def range_(x0, x1, z0, z1, floors, bay, crest=True, skip=()):
        pts = oblong(x0, x1, z0, z1)
        for i, p in enumerate(pts):
            if i in skip:
                continue
            F, h = wall(p, pts[(i + 1) % 4], ((x0 + x1) / 2, (z0 + z1) / 2))
            n = max(1, round(2 * h / bay))
            y = 0
            for f, half in floors:
                arched(k, M, F, -h, h, y, y + f, n, y + f * 0.62, half, y + f * 0.18, 0.5, (0.22, 0.16), steps_=8)
                y += f
                k.box(trim, (2 * h, 0.3, 0.4), (0, y - 0.15, 0), F)
            for j in range(n + 1):
                k.box(trim, (0.7, y, 0.7), (-h + j * 2 * h / n, 0, 0.1), F)
        if crest:
            crown(x0, x1, z0, z1, y, 1.9)
        k.poly(roof, *[(x, y + 0.1, z) for x, z in pts])
        return y

    y = range_(-10, 7, -31, 28, [(6.6, 1.15), (10.2, 1.25)], 5.4)
    pitched(k, tile, -7, 4, -29, 26, y + 0.6, y + 4.2, "z", 3)
    # The connecting ranges, the west wing with its apse, the east wing.
    range_(-8, 5, -52, -31, [(9.4, 1.3)], 4.6, True, (1, 3))
    range_(-9, 6, 28, 47, [(5.0, 0.9), (6.4, 1.0)], 4.4, True, (1, 3))
    y = range_(-14, 8, -66, -52, [(13.4, 1.6)], 6.4, False)
    pitched(k, tile, -14, 8, -66, -52, y, y + 6, "x", 0, stone, 0.3)
    range_(-12, 12, 47, 64, [(5.4, 0.95), (5.4, 0.95), (4.6, 0.8)], 4.6)
    # The north front's pair over the carriage porch, the taller to the left; the bell tower; the south tower; the slim ones.
    shaft(7, 16, -7.5, 1.5, 0, [(7, 1), (7, 0), (7, 0), (7.6, 0), (7.6, 0), (6.4, 0)], 2, 0)
    turret(k, stone, trim, 16, 1.6, 1.5, 0, 45, 3, 8, (15, 30))
    shaft(7, 15.5, 2.6, 11, 0, [(7, 1), (7, 0), (7, 0), (6.6, 0), (4.6, 0)], 2, 6.5)
    pts = oblong(16, 24, -7, 7)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (20, 0))
        k.arch(stone, F, -h, h, 0, 8, 0, 2.6, 3.6, 0, 1.0, 10, (0.5, 0.3), rear=True)
    crown(16, 24, -7, 7, 8)
    k.poly(roof, *[(x, 8.1, z) for x, z in pts])
    shaft(-22, -10, -8, 3, 0, [(8.4, 1), (7, 0), (6.4, 0), (5.6, 0)], 3, 0)
    shaft(1, 7, -37.5, -31.5, 0, [(7, 0), (6, 0), (6, 0), (5.4, 0)], 1, 7, half=0.7)
    shaft(5, 10.5, 27.5, 33.5, 0, [(7, 0), (6.6, 0), (6.4, 0), (6, 0), (5.6, 0), (4.2, 0)], 1, 4, half=0.7)
    turret(k, stone, trim, -11, -31, 1.9, 0, 21, 5, 8, (10,))
    turret(k, stone, trim, -11, 28, 1.7, 0, 24, 6, 8, (12,))
    turret(k, stone, trim, 8, -66, 1.4, 0, 17, 5, 8, (8,))
    turret(k, stone, trim, 8, -52, 1.4, 0, 17, 5, 8, (8,))
    return k.node("smithsonian-castle", 5.0, 0.45, 12)


def national_cathedral():
    # English Gothic of the fourteenth century, finished in 1990: 160 m of Indiana limestone, two towers to the west and the central one, higher above the sea than anything in the city.
    k = Kit()
    stone, trim, pane = mat("wnc_stone", 0xD8CDB6, 0.9), mat("wnc_trim", 0xE3DAC6, 0.88), glass(0x2C3646)
    lead = mat("wnc_lead", 0x7E8A88, 0.7, 0.2)
    m, c = (stone, trim, pane), -13.5

    def range_(F, half, n, y0, y1, st, pins=5.0, butt=1.1, s0=0.0):
        perp(k, m, F, half, y0, y1, n, st, 0.34, 2, 0.5, butt, pins, 1.2, s0=s0)

    # Nave and choir: the aisles, the clerestory over them, a flyer from each buttress, the leaded roof.
    for e in (-1, 1):
        for x0, x1, n in ((-2, 62, 9), (-60, -22, 6)):
            F = facing((x0 + x1) / 2, c + e * 15.5, 0, e)
            half = (x1 - x0) / 2
            range_(F, half, n, 0, 15.5, [(4, 12.6)], 7.5, 1.3)
            G = facing((x0 + x1) / 2, c + e * 7.6, 0, e)
            range_(G, half, n, 17.5, 31.5, [(19.5, 29.2)], 3.4, 0.8)
            k.poly(lead, F(-half, 15.4, 0), F(half, 15.4, 0), G(half, 18, 0), G(-half, 18, 0))
            for i in range(n + 1):
                s = -half + 2 * half * i / n
                k.pipe(trim, [F(s, 19.4, 0.6), F(s, 23.2, -3.8), G(s, 26.4, 0.2)], 0.55, 4)
                k.box(stone, (0.9, 7.5, 1.6), (s, 15.4, 0.4), F)
    pitched(k, lead, -60, 64, c - 7.8, c + 7.8, 31.5, 38.5, "x", 0, stone)
    # The apse, five-sided, and its chapels.
    for i in range(5):
        a = math.pi / 2 + math.pi * (i + 0.5) / 5
        for r, y0, y1, st, pins in ((15.5, 0, 13, [(3.5, 10.8)], 6), (7.7, 13, 31.5, [(17, 29.2)], 4)):
            range_(around(a, r * math.cos(math.pi / 10), 0, -60, c), r * math.sin(math.pi / 10), 1 if r < 9 else 2, y0, y1, st, pins, 1.0)
    drum(k, lead, -60, c, [(15.5, 13), (7.7, 17)], 10, 20, math.pi / 2, math.pi * 1.5)
    drum(k, lead, -60, c, [(7.8, 31.5), (0.1, 38.5)], 10, 20, math.pi / 2, math.pi * 1.5)
    # The transepts, a rose in the end of each.
    lit = glass(0x34406A)
    for e in (-1, 1):
        end = c + e * 32
        for x, a in ((-20.5, -1), (-3.5, 1)):
            range_(facing(x, (c + e * 9 + end) / 2, a, 0), 11.5, 3, 0, 31.5, [(4, 14), (18, 28.6)], 5, 1.2)
        F = facing(-12, end, 0, e)
        range_(F, 8.5, 3, 0, 13, [(3.5, 11)], 0, 1.2)
        k.poly(stone, F(-8.5, 13), F(8.5, 13), F(8.5, 31.5), F(0, 40), F(-8.5, 31.5))
        rose(k, F, trim, lit, 5.0, 22, 0.1, 10, 24)
        for s in (-8.5, 8.5):
            turret(k, stone, trim, *(F(s, 0, 0)[0::2]), 1.5, 0, 35, 9, 8, (13, 31))
        pitched(k, lead, -20.5, -3.5, *sorted((c + e * 6, end - e * 0.3)), 31.5, 39.5, "z")
    # The towers: the crossing's, and the pair to the west with the great door and rose between.
    def tower_(x, z, h, y0, y1, st, pins, n=2):
        for ax, az in SIDES:
            F = facing(x + ax * h, z + az * h, ax, az)
            perp(k, m, F, h, y0, y1, n, st, 0.4, 2, 0.7, 1.0, 0, 2.0)
        for ex in (-1, 1):
            for ez in (-1, 1):
                k.box(stone, (2.3, y1 - y0 + 1, 2.3), (x + ex * h, y0, z + ez * h))
                pinnacle(k, trim, facing(x + ex * h, z + ez * h, 1, 0), 0, y1 + 1, 0, 2.2, pins)
        k.poly(lead, *[(x + a * h, y1 - 0.2, z + b * h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    tower_(-12, c, 8.6, 30, 81, [(42, 56), (60, 78)], 11.5)
    for e in (-1, 1):
        tower_(69, c + e * 15.3, 6.2, 0, 61, [(4, 13), (18, 28), (33, 41), (45, 58.5)], 10)
    F = facing(74, c, 1, 0)
    k.poly(stone, F(-9, 14), F(9, 14), F(9, 40), F(-9, 40))
    k.arch(stone, F, -9.2, 9.2, 0, 15, 0, 3.6, 7.6, 0, 3.0, 12, (0.9, 0.5), mat("wnc_door", 0x3A2A20, 0.8), rise=1.5)
    k.arch(trim, facing(74.6, c, 1, 0), -7.4, 7.4, 14.8, 33.8, 0, 5.8, 25.4, 15.4, 1.0, 14, (0.6, 0.4))
    rose(k, F, trim, lit, 4.9, 24.6, 0.1, 10, 24)
    range_(facing(74, c, 1, 0), 9, 4, 33.8, 41, [(35, 39.4)], 3, 0.6)
    k.poly(lead, (64, 40.8, c - 9), (74, 40.8, c - 9), (74, 40.8, c + 9), (64, 40.8, c + 9))
    steps(k, trim, F, 14, -2, 0.3, 1.5, 8, 6)
    return k.node("washington-national-cathedral", 7.0, 0.45, 10)


def library_of_congress():
    # The Jefferson Building: grey granite in the manner of the Paris Opera, corner pavilions, the copper dome over the reading room with its torch.
    k = Kit()
    M = stone, trim, pane, roof = paint("loc", 0xCFCBC2, 0xDCD8CF, 0x323A40, 0x9A978E)
    copper, gold = mat("loc_copper", 0x7FA598, 0.6, 0.15), mat("loc_gold", 0xD9A93A, 0.3, 0.8)
    rows = [(5.2, (0.42, 0.4), 0.7), (7.6, (0.44, 0.24), 0.5), (4.6, (0.5, 0.36), 0)]
    y = 0
    for e in (-1, 1):
        s = lambda a, b: (min(e * a, e * b), max(e * a, e * b))  # noqa: E731
        hall(k, M, oblong(-26, 40, *s(55, 69)), 0, rows, 4.4, 1.0, 1.2, foot=3)
        for x0, x1 in ((40, 57), (-43, -26)):
            y = hall(k, M, oblong(x0, x1, *s(53.5, 71)), 0, rows, 4.2, 1.1, 1.6, order=(1, 2, 0.8, 0.4), foot=3)
            cx, cz = (x0 + x1) / 2, e * 62.2
            k.box(stone, (12, 2.6, 12.6), (cx, y, cz))
            k.grid(copper, [[(cx + a * q, y + h, cz + b * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, h in ((6.2, 2.6), (5.6, 4.6), (4.2, 6.2), (1.8, 7.2))], True, 30)
            k.poly(copper, *[(cx + a * 1.8, y + 7.2, cz + b * 1.8) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for x0, x1 in ((40, 54), (-41, -27)):
            hall(k, M, oblong(x0, x1, *s(23, 54)), 0, rows, 4.4, 1.0, 1.2, foot=3, skip=(1, 3))
        for a in (-1, 1):
            F = facing(2 + a * 9, e * 37, a, 0)
            openings(k, stone, pane, F, -18, 18, 0, 12, 8, 2, (0.5, 0.4), 0.4)
        k.poly(roof, (-7, 12, e * 19), (11, 12, e * 19), (11, 12, e * 55), (-7, 12, e * 55))
    block(k, stone, -27, 38, -19.5, 19.5, 0, 12, roof)
    hall(k, M, oblong(-55, -27, -23, 23), 0, rows, 4.4, 1.0, 1.4, foot=3)
    y = hall(k, M, oblong(38, 59, -23, 23), 0, rows, 5.1, 1.1, 1.6, order=(1, 2, 0.9, 0.5), foot=3)
    # The front's middle: paired columns above three arched doors, busts in the round windows, the double stair.
    F = facing(59, 0, 1, 0)
    k.box(stone, (30, 5.2, 7), (0, 0, 3.5), F)
    for i in range(3):
        k.arch(trim, lambda a, h, d=0.0: F(a, h, d + 7.02), -15 + i * 10, -5 + i * 10, 0, 5.2, -10 + i * 10, 1.9, 2.6, 0, 0.1, 10, (0.5, 0.3), pane)
    for i in range(6):
        for e in (-0.8, 0.8):
            k.column(trim, F, -13.6 + i * 27.2 / 5 + e, 5.6, 5.2, y - 1.6, 0.52, 8)
    k.box(stone, (30.6, 1.9, 7), (0, y - 1.6, 3.5), F)
    k.box(stone, (30, 3.4, 5), (0, y + 0.3, 3.0), F)
    k.cornice(trim, lambda a, h, d=0.0: F(a, h, d + 5.6), -15.4, 15.4, [(0, y + 3.2), (0.7, y + 3.6), (0.7, y + 4.2), (-0.8, y + 4.2)])
    for e in (-1, 1):
        k.box(copper, (7, 2.8, 6), (e * 11, y + 3.7, 1.5), F, 0.5)
        steps(k, trim, facing(74, e * 14, 0, e), 4, 0, 5.2, 0, 16, 14)
    k.box(stone, (28, 5.2, 12), (0, 0, 13), F)
    steps(k, trim, facing(78, 0, 1, 0), 13, -3, 0.6, 0, 12, 9)
    # The reading room: an octagon, a ring of arched windows, the dome.
    x = 2
    drum(k, stone, x, 0, [(21, 10), (21, 23), (21.8, 23.4), (21.8, 24.2), (19, 24.4)], 8, 20, TAU / 16, TAU + TAU / 16)
    for i in range(8):
        G = around(TAU * i / 8, 19.75, 0, x, 0)
        k.arch(trim, G, -6, 6, 12, 23, 0, 4.4, 17.2, 13, 0.3, 12, (0.6, 0.4), pane)
    drum(k, trim, x, 0, [(18.6, 24.2), (18.6, 27.4), (19.2, 27.8), (19.2, 28.4), (17.8, 28.6)], 32, 25)
    dome(k, copper, x, 0, 17.8, 28.5, 12.2, 32, 16, None, 0.3, 4.2)
    drum(k, trim, x, 0, [(4.2, 40.4), (5.0, 40.8), (5.0, 41.6), (3.4, 41.7), (3.4, 47.0), (4.3, 47.5), (4.3, 48.1), (2.8, 48.2)], 16, 25)
    slits(k, pane, x, 0, 3.42, 8, 42.2, 46.4, 1.3)
    dome(k, copper, x, 0, 3.0, 48.2, 3.4, 16, 0, top=0.7, rows=5)
    k.turned(gold, [(0.5, 51.6), (1.0, 52.6), (0.6, 53.4), (1.3, 54.6), (1.1, 56), (0.2, 58.6)], 8, (x, 0, 0), angle=60)
    return k.node("library-of-congress", 6.0, 0.5, 12)


def supreme_court():
    # Cass Gilbert's temple of 1935 in Vermont marble: sixteen Corinthian columns in two rows under the pediment, low wings, a broad white plaza.
    k = Kit()
    M = stone, trim, pane, roof = paint("sup", 0xF2EFE7, 0xFAF8F1, 0x3A444A, 0xD5D1C5)
    plaza = mat("sup_plaza", 0xDEDACE, 0.94)
    wings = [(4.6, (0.6, 0.5), 0.5), (6.2, (0.56, 0.3), 0), (3.6, (0.6, 0.44), 0)]
    for e in (-1, 1):
        a, b = min(e * 17, e * 47), max(e * 17, e * 47)
        y = hall(k, M, oblong(-45, 45, a, b), 0, wings, 5.6, 0.9, 1.4, foot=2)
    k.poly(roof, (-45, y, -17), (45, y, -17), (45, y, 17), (-45, y, 17))
    T = 22.6
    for e in (-1, 1):
        F = facing(0, e * 17, 0, e)
        storeys(k, M, F, -44, 44, y, [(T - y - 1.2, (0.72, 0.4), 0), (1.2, None, 0)], 5.6)
        k.cornice(trim, F, -60, 60, [(0, T - 0.9), (0.9, T - 0.2), (0.9, T + 0.3), (0, T + 0.3)], False)
    pitched(k, roof, -60, 60, -17.4, 17.4, T + 0.2, 28.4, "x", 0, stone, 0.6)
    for e in (1, -1):
        F = facing(e * 45, 0, e, 0)
        k.box(stone, (36, 5.4, 15.6), (0, -0.6, 7.8), F)
        k.poly(stone, F(-17, 4.8), F(17, 4.8), F(17, T), F(-17, T))
        portico(k, M, F, 16.8, 4.8, T, 8, 15.4, 5.6, 0.98, 3.2, 1, sided=12)
        if e > 0:
            for i in range(8):
                k.column(trim, F, -15.4 + i * 30.8 / 7, 9.8, 4.8, T - 3.2, 0.98, 8)
    F = facing(60, 0, 1, 0)
    steps(k, stone, F, 17, 0.2, 4.8, 0.6, 15, 16, cheeks=3.4)
    for e in (-1, 1):
        k.box(stone, (3.4, 2.6, 4), (e * 18.7, 4.6, 7), F)
        k.turned(trim, [(1.2, 7.2), (1.4, 8.4), (0.9, 9.8), (0.5, 10.6), (0.1, 10.9)], 8, F(e * 18.7, 0, 7), (0.8, 1), angle=60)
    k.box(plaza, (76, 0.5, 32), (0, -0.3, 30), F)
    for e in (-1, 1):
        k.turned(trim, [(4.2, 0.2), (4.2, 0.9), (3.7, 0.9), (3.7, 0.5), (0.1, 0.5)], 20, F(e * 27, 0, 30))
    return k.node("supreme-court", 7.0, 0.55, 14, broad=True)


def union_station():
    # Daniel Burnham's of 1907, white granite: three triumphal arches with six figures standing before them, arcades either side to a pavilion at each end, the barrel of the great hall behind.
    k = Kit()
    M = stone, trim, pane, roof = paint("uns", 0xE6E1D5, 0xF0ECE1, 0x39424A, 0xA9A599)
    F = facing(56, 0, 1, 0)
    k.box(stone, (3, 22, 0.1), (0, 0, 0), facing(30, 0, 1, 0))
    # The middle.
    for i in range(3):
        s = -17.5 + i * 17.5
        k.arch(stone, lambda a, h, d=0.0: F(a, h, d + 4), s - 8.75, s + 8.75, 0, 21, s, 5.0, 11.4, 0, 3.4, 16, (0.9, 0.35))
    for i in range(6):
        s = (-26.25, -8.75 - 0.0, 8.75, 26.25)[min(3, i)] if i < 4 else None
        if s is None:
            continue
        for e in ((-1.1, 1.1) if abs(s) < 20 else (0.6 if s < 0 else -0.6,)):
            k.column(trim, F, s + e * 1.35, 5.4, 1.8, 14.6, 0.72, 10)
            k.box(trim, (2.0, 1.8, 2.0), (s + e * 1.35, 0, 5.4), F)
            statue(k, trim, F(s + e * 1.35, 17.4, 5.4), 5.2, 0)
        k.box(trim, (5.6 if abs(s) < 20 else 2.6, 1.6, 2.8), (s + (0 if abs(s) < 20 else (0.8 if s < 0 else -0.8)), 14.6, 5.2), F)
    for e in (-1, 1):
        k.poly(stone, F(e * 26.3, 0, 4), F(e * 26.3, 26, 4), F(e * 26.3, 26, -8), F(e * 26.3, 0, -8))
    k.box(stone, (52.6, 5.4, 6), (0, 20.8, 1.4), F)
    k.cornice(trim, lambda a, h, d=0.0: F(a, h, d + 4.4), -27, 27, [(0, 20.4), (0.9, 21.0), (0.9, 21.6), (0, 21.6)])
    k.cornice(trim, lambda a, h, d=0.0: F(a, h, d + 4.4), -26.6, 26.6, [(0, 25.6), (0.5, 26.0), (0.5, 26.6), (-0.8, 26.6)])
    for i in range(3):
        k.box(pane, (9, 2.6, 0.12), (-17.5 + i * 17.5, 22.2, 4.42), F)
    # The hall's barrel, its lunettes and the back; the long concourse behind it.
    back = mat("uns_glass", 0x5A6A72, 0.3, 0.3)
    k.grid(roof, [[(18 - 16 * math.cos(math.pi * j / 14), 18 + 12 * math.sin(math.pi * j / 14), e * 34) for j in range(15)] for e in (-1, 1)], angle=40)
    for e in (-1, 1):
        k.poly(back, *[(18 - 15.4 * math.cos(math.pi * j / 14), 18 + 11.4 * math.sin(math.pi * j / 14), e * 33.9) for j in range(15)])
    hall(k, M, oblong(2, 50, -34, 34), 0, [(6, (0.5, 0.4), 0.5), (12, (0.5, 0.3), 0)], 6, 0.8, 0.8)
    hall(k, M, oblong(-40, 2, -96, 96), 0, [(9.6, (0.36, 0.3), 0)], 6, 0.7, 0.8)
    k.grid(roof, [[(-19 - 17 * math.cos(math.pi * j / 10), 9.6 + 7 * math.sin(math.pi * j / 10), e * 92) for j in range(11)] for e in (-1, 1)], angle=40)
    for e in (-1, 1):
        k.poly(back, *[(-19 - 17 * math.cos(math.pi * j / 10), 9.6 + 7 * math.sin(math.pi * j / 10), e * 92) for j in range(11)])
    # The arcades and the end pavilions.
    for e in (-1, 1):
        G = facing(56, e * 51, 1, 0)
        arched(k, M, G, -24.7, 24.7, 0, 12.6, 7, 6.4, 2.3, 0, 2.4, (0.4, 0.2), True)
        k.cornice(trim, G, -24.7, 24.7, [(0, 12), (0.7, 12.6), (0.7, 13.1), (0, 13.1)], False)
        k.box(trim, (49.4, 1.5, 0.6), (0, 13, -0.1), G)
        k.poly(roof, *[(x, 13, z) for x, z in oblong(2, 56, *sorted((e * 26, e * 76)))])
        pts = oblong(38, 59, *sorted((e * 75, e * 100)))
        for i, p in enumerate(pts):
            H, h = wall(p, pts[(i + 1) % 4], middle(pts))
            k.arch(stone, H, -h, h, 0, 14.6, 0, 4.6, 6.2, 0, 1.4, 14, (0.8, 0.3), pane)
            for s in (-h + 1.6, h - 1.6):
                k.box(trim, (1.6, 12.4, 0.6), (s, 0, 0.1), H)
            k.cornice(trim, H, -h - 0.6, h + 0.6, [(0, 13.6), (0.8, 14.4), (0.8, 15), (-0.6, 15), (-0.6, 16.4), (-1.2, 16.4)], False)
        k.poly(roof, *[(x, 15, z) for x, z in pts])
    # Columbus's fountain and the three flagpoles before it.
    P = facing(104, 0, 1, 0)
    k.turned(trim, [(11, 0), (11, 0.9), (10.2, 0.9), (10.2, 0.4), (0.1, 0.4)], 28, P(0, 0, 0))
    k.box(trim, (3.4, 12, 3.4), (0, 0.4, 0), P, 0.8)
    k.ball(trim, 1.6, P(0, 13.6, 0), segs=12, rings=8)
    statue(k, trim, P(0, 1.6, 3), 4.6)
    for s in (-17, 0, 17):
        k.pipe(mat("uns_pole", 0xE4E4E2, 0.4, 0.5), [P(s, 0, -16), P(s, 30, -16)], 0.2, 6)
        k.poly(mat("flag_r", 0xB3383A, 0.8), P(s, 29.6, -16), P(s + 5, 29.6, -16), P(s + 5, 28.2, -16), P(s, 28.2, -16))
        k.poly(mat("flag_w", 0xEDEAE4, 0.8), P(s, 28.2, -16), P(s + 5, 28.2, -16), P(s + 5, 26.8, -16), P(s, 26.8, -16))
    return k.node("washington-union-station", 7.0, 0.5, 12)


def old_post_office():
    # 1899, grey granite, Romanesque: nine storeys round a glass court, a turret at each corner, the clock tower on Pennsylvania Avenue 96 m high.
    k = Kit()
    M = stone, trim, pane, roof = paint("opo", 0xB7B0A3, 0xC4BDB0, 0x2B3238, 0x6E7274)
    slate = mat("opo_slate", 0x5C6266, 0.75)
    pts = oblong(-45, 45, -30, 30)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (0, 0))
        n = round(2 * h / 6)
        arched(k, M, F, -h, h, 0, 8.6, n, 4.8, 2.0, 0.6, 1.0, (0.5, 0.25))
        openings(k, stone, pane, F, -h, h, 8.6, 25, n * 2, 4, (0.36, 0.26), 0.5)
        arched(k, M, F, -h, h, 25, 30.4, n * 2, 28, 0.95, 25.6, 0.5, (0.24, 0.16), steps_=6)
        openings(k, stone, pane, F, -h, h, 30.4, 33.4, n * 2, 1, (0.4, 0.3), 0.4)
        for y in (8.6, 25, 30.4):
            k.box(trim, (2 * h, 0.5, 0.7), (0, y - 0.2, 0), F)
        k.cornice(trim, F, -h, h, [(0, 32.8), (0.8, 33.6), (0.8, 34.2), (0, 34.2)], False)
        k.poly(slate, F(-h, 34, 0), F(h, 34, 0), F(h - 4, 39.4, -4.5), F(-h + 4, 39.4, -4.5))
        for j in range(n // 2):
            s = -h + 6 + j * (2 * h - 12) / max(1, n // 2 - 1)
            k.box(stone, (3, 4, 2.4), (s, 33.8, -1.2), F)
            k.box(pane, (1.5, 2, 0.1), (s, 34.8, 0.02), F)
            gable(k, trim, F, s, 37.6, 1.7, 1.9, 0.1)
            k.poly(slate, F(s - 1.6, 37.7, 0), F(s, 39.6, 0), F(s, 39.6, -4), F(s - 1.6, 37.7, -4))
            k.poly(slate, F(s + 1.6, 37.7, 0), F(s, 39.6, 0), F(s, 39.6, -4), F(s + 1.6, 37.7, -4))
    k.poly(roof, *[(x, 39.4, z) for x, z in oblong(-40.5, 40.5, -25.5, 25.5)])
    k.poly(glass(0x6F8790), (-24, 39.8, -14), (30, 39.8, -14), (30, 46, 0), (-24, 46, 0))
    k.poly(glass(0x6F8790), (-24, 39.8, 14), (30, 39.8, 14), (30, 46, 0), (-24, 46, 0))
    for x, z in pts:
        k.turned(stone, [(3.0, 0), (3.0, 36)], 12, (x, 0, z), angle=30)
        for y in range(6):
            slits(k, pane, x, z, 3.0, 6, 9 + y * 4.1, 11.4 + y * 4.1, 0.9, 0.3)
        k.turned(trim, [(3.0, 35.4), (3.5, 36), (3.5, 36.8), (3.1, 37)], 12, (x, 0, z), angle=20)
        k.turned(slate, [(3.4, 36.9), (0.08, 46)], 12, (x, 0, z), angle=50)
    # The tower.
    x, h = 38.5, 6.4
    for ax, az in SIDES:
        F = facing(x + ax * h, az * h, ax, az)
        k.poly(stone, F(-h, 0), F(h, 0), F(h, 56), F(-h, 56))
        if ax > 0:
            k.arch(trim, facing(x + h + 6.6, 0, 1, 0), -7, 7, 0, 10, 0, 3.6, 4.6, 0, 2.6, 14, (0.8, 0.4), pane)
            k.box(stone, (14, 10, 4), (0, 0, 2), F)
        for j in range(7):
            for s in (-2.6, 0, 2.6):
                k.box(pane, (1.0, 3.2, 0.14), (s, 13 + j * 5.8, 0), F)
            k.box(trim, (2 * h, 0.35, 0.4), (0, 17.6 + j * 5.8, 0), F)
        arched(k, M, F, -h, h, 56, 68, 3, 63.6, 1.35, 57.4, 0.9, (0.3, 0.2))
        k.poly(stone, F(-h, 68), F(h, 68), F(h, 78), F(-h, 78))
        k.poly(mat("opo_dial", 0xF2EEDF, 0.5, 0, 0xF2EAD0, 0.4), *[F(math.cos(TAU * q / 24) * 3.3, 73.2 + math.sin(TAU * q / 24) * 3.3, 0.14) for q in range(24)])
        for a, l in ((0.6, 2.7), (2.4, 1.9)):
            k.pipe(mat("opo_hand", 0x1C1C1E, 0.5), [F(0, 73.2, 0.26), F(math.cos(a) * l, 73.2 + math.sin(a) * l, 0.26)], 0.14, 4)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, 77.4), (0.7, 78.2), (0.7, 79), (0, 79)], False)
        k.box(stone, (3.8, 5, 0.8), (0, 78.4, -0.3), F)
        arched(k, M, lambda s, y, d=0.0: F(s, y, d + 0.15), -1.9, 1.9, 78.6, 83, 1, 81, 0.9, 79.2, 0.3)
        gable(k, trim, F, 0, 83, 2.2, 2.8, 0.2)
    for ex in (-1, 1):
        for ez in (-1, 1):
            turret(k, stone, trim, x + ex * h, ez * h, 1.4, 0, 79, 6.5, 8, (18, 36, 56, 68), slate)
    k.grid(slate, [[(x + a * h, 79, b * h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(x, 96, 0)] * 4], True, 20)
    k.pipe(trim, [(x, 95, 0), (x, 101, 0)], 0.12, 5)
    return k.node("old-post-office", 5.0, 0.5, 10, broad=True)


def natural_history():
    # Beaux-arts in grey granite, green dome over the elephant's rotunda, a porch of six Corinthian columns to the Mall.
    k = Kit()
    M = stone, trim, pane, roof = paint("nmn", 0xD3CEC2, 0xDFDACE, 0x333C42, 0x98958C)
    green = mat("nmn_dome", 0x7E9C8E, 0.7, 0.1)
    rows = [(4.8, (0.4, 0.4), 0.7), (6.4, (0.42, 0.24), 0), (4.8, (0.46, 0.34), 0.6), (3.6, (0.5, 0.4), 0)]
    for e in (-1, 1):
        s = lambda a, b: (min(e * a, e * b), max(e * a, e * b))  # noqa: E731
        hall(k, M, oblong(-34, 48, *s(18, 85)), 0, rows, 5.4, 1.0, 1.4, order=(1, 2, 1.0, 0.4), foot=2)
        hall(k, M, oblong(-36, 19, *s(85, 137)), 0, [(5, (0.4, 0.4), 0.6), (6, (0.4, 0.3), 0), (5, (0.5, 0.4), 0)], 6, 0.8, 1.2, foot=2)
    y = hall(k, M, oblong(-46, 43, -19, 19), 0, rows + [(2.4, None, 0)], 5.4, 1.0, 1.2, foot=2)
    F = facing(43, 0, 1, 0)
    k.box(stone, (30, 4.8, 13), (0, 0, 6.5), F)
    k.poly(stone, F(-14, 4.8, 1), F(14, 4.8, 1), F(14, 21, 1), F(-14, 21, 1))
    portico(k, M, F, 13.4, 4.8, 21, 6, 12, 5.2, 0.92, 2.8, 1, carving=False, sided=10)
    steps(k, trim, F, 13, -1, 4.8, 13, 27, 14, cheeks=2.4)
    x = 30
    drum(k, stone, x, 0, [(17.5, y), (17.5, y + 9), (18.3, y + 9.5), (18.3, y + 10.3), (16, y + 10.4)], 8, 20, TAU / 16, TAU + TAU / 16)
    for i in range(4):
        G = around(TAU * i / 4, 16.2, 0, x, 0)
        k.arch(trim, G, -6.7, 6.7, y, y + 9, 0, 4.6, y + 3.2, y + 0.4, 0.2, 14, (0.7, 0.4), pane)
    drum(k, trim, x, 0, [(15, y + 10.2), (15, y + 12.4), (14.2, y + 12.6)], 32, 25)
    dome(k, green, x, 0, 14.2, y + 12.5, 7.6, 32, 16, None, 0.22, 2.4)
    drum(k, green, x, 0, [(2.4, y + 19.8), (2.4, y + 21.2), (0.1, y + 22)], 16, 25)
    return k.node("natural-history-dc", 6.0, 0.5, 12)


def national_archives():
    # John Russell Pope's of 1935: a windowless stone box behind 72 Corinthian columns, a pediment over each of its long sides' middle.
    k = Kit()
    M = stone, trim, pane, roof = paint("nar", 0xDDD5C4, 0xE8E1D2, 0x343C42, 0xB9B3A5)
    base = [(6.4, (0.62, 0.5), 0.7)]
    hall(k, M, oblong(-34, 34, -51, 51), 0, base, 5.4, 0.6, 0.4, foot=3)
    block(k, stone, -27, 27, -43, 43, 6.4, 41, roof)
    k.band(trim, oblong(-27, 27, -43, 43)[::-1], [(0, 38.8), (0.7, 39.8), (0.7, 41.4), (-0.8, 41.4)])
    block(k, stone, -21, 21, -38, 38, 41, 46, roof)
    y0, y1 = 6.6, 22.6
    for e in (-1, 1):
        F = facing(0, e * 43, 0, e)
        for i in range(10):
            k.column(trim, F, -25 + i * 50 / 9, 5.6, y0, y1, 0.9, 10)
        k.box(stone, (56, 4.4, 7), (0, y1, 3.5), F)
        k.cornice(trim, lambda s, y, d=0.0: F(s, y, d + 7), -28.5, 28.5, [(0, y1 + 3.6), (0.8, y1 + 4.3), (0.8, y1 + 4.8), (-0.7, y1 + 4.8)])
        G = facing(e * 27, 0, e, 0)
        for f in (-1, 1):
            for i in range(6):
                k.column(trim, G, f * (19.5 + i * 4.8), 5.6, y0, y1, 0.9, 10)
            k.box(stone, (28, 4.4, 7), (f * 30, y1, 3.5), G)
            k.cornice(trim, lambda s, y, d=0.0: G(s, y, d + 7), f * 30 - 14, f * 30 + 14, [(0, y1 + 3.6), (0.8, y1 + 4.3), (0.8, y1 + 4.8), (-0.7, y1 + 4.8)])
        k.box(stone, (35, 7, 16), (0, -0.6, 8), G)
        for i in range(8):
            k.column(trim, G, -15.4 + i * 30.8 / 7, 9.4, y0, y1, 0.9, 8)
        portico(k, M, G, 17, y0, y1 + 4.6, 8, 15.6, 6.4, 0.95, 4.6, 1, sided=12)
        k.box(mat("nar_door", 0x6A5434, 0.45, 0.5), (4.4, 11.6, 0.4), (0, y0, 0.1), G)
        steps(k, trim, G, 15, -1.5, y0, 16, 31, 18, cheeks=3)
        for f in (-1, 1):
            k.box(trim, (3.4, 3.4, 3.4), (f * 21, 0, 20), G)
            statue(k, trim, G(f * 21, 3.4, 20), 5.4)
    return k.node("national-archives", 7.0, 0.5, 12)


def african_american_museum():
    # Three crowns of bronze lattice, each wider at its lip than its foot, over a glass ground floor and a long porch.
    k = Kit()
    stone, pane = mat("naa_stone", 0xB9B2A5, 0.9), glass(0x2D383E)
    bronze, lip = mat("naa_bronze", 0x8A5E3A, 0.45, 0.45), mat("naa_lip", 0x6A472C, 0.5, 0.4)
    deep = mat("naa_deep", 0x3A281B, 0.7, 0.2)
    square = lambda h: oblong(-h, h, -h, h)  # noqa: E731
    k.grid(pane, [[(x, y, z) for x, z in square(24)] for y in (0, 5.6)], True, 20)
    for ax, az in SIDES:
        F = facing(ax * 24, az * 24, ax, az)
        for i in range(13):
            k.box(lip, (0.2, 5.6, 0.3), (-24 + i * 4, 0, 0), F)
    y = 5.4
    for t in range(3):
        a, b, h = 24.6, 28.4, 11.4
        for ax, az in SIDES:
            at = lambda u, v, d: (lambda r, s: (ax * (r + d) - az * s, y + v * h, az * (r + d) + ax * s))(mix(a, b, v), mix(-1, 1, u) * mix(a, b, v))  # noqa: E731,B023
            # (Its pierced panels: each a frame round a dark hollow, a rosette of bars across it.)
            nu, nv = 18, 4
            k.panels(bronze, at, nu, nv, 0.16, 0.34, deep)
            for i in range(nu):
                for j in range(nv):
                    c = lambda p, q: at((i + p) / nu, (j + q) / nv, -0.08)  # noqa: E731,B023
                    k.poly(bronze, c(0.1, 0.44), c(0.44, 0.1), c(0.56, 0.1), c(0.9, 0.44), c(0.9, 0.56), c(0.56, 0.9), c(0.44, 0.9), c(0.1, 0.56))
        k.band(lip, square(b)[::-1], [(-0.4, y + h - 0.2), (0.15, y + h), (0.15, y + h + 0.4), (-0.6, y + h + 0.4)])
        k.poly(lip, *[(x, y + 0.02, z) for x, z in square(a)])
        k.poly(deep, *[(x, y + h - 0.4, z) for x, z in square(b - 0.4)])
        y += h
    k.box(pane, (34, 1.4, 34), (0, y - 0.4, 0))
    # The porch to the south and the water before it.
    F = facing(24, 0, 1, 0)
    k.box(lip, (58, 0.7, 14), (0, 5.0, 15), F)
    for s in (-26, 26):
        k.box(stone, (2.6, 5, 2.6), (s, 0, 18), F)
    k.box(stone, (64, 0.4, 34), (0, -0.2, 17), F)
    k.poly(glass(0x50707A), F(-28, 0.3, 24), F(28, 0.3, 24), F(28, 0.3, 32), F(-28, 0.3, 32))
    return k.node("african-american-museum", 5.0, 0.5, 8)


def eisenhower_building():
    # The old State, War and Navy Building: Second Empire in grey granite, storey on storey of paired columns, slate mansards and tall chimneys.
    k = Kit()
    M = stone, trim, pane, roof = paint("eeo", 0xA9ABAC, 0xBBBDBD, 0x2C343A, 0x55595D)
    slate = mat("eeo_slate", 0x4C5156, 0.75)
    rows = [(4.4, (0.42, 0.34), 0.5), (5.0, (0.44, 0.26), 0.7), (5.0, (0.44, 0.26), 0.7), (4.6, (0.46, 0.28), 0.7), (3.8, (0.5, 0.36), 0)]

    def pavilion(x0, x1, z0, z1, rise=7.0, bay=3.6, extra=0.0):
        pts = oblong(x0, x1, z0, z1)
        y = hall(k, M, pts, 0, rows, bay, 1.2, 0.8, foot=2, order=None)
        c = middle(pts)
        cut = [(c[0] + (x - c[0]) * (1 - 2.8 / abs(x - c[0])), c[1] + (z - c[1]) * (1 - 2.8 / abs(z - c[1]))) for x, z in pts]
        k.grid(slate, [[(x, y + 0.8, z) for x, z in pts], [(x + (u - x) * 0.7, y + rise * 0.6, z + (v - z) * 0.7) for (x, z), (u, v) in zip(pts, cut)], [(x, y + rise, z) for x, z in cut]], True, 30)
        k.poly(roof, *[(x, y + rise, z) for x, z in cut])
        k.band(trim, cut[::-1], [(0, y + rise - 0.3), (0.4, y + rise), (0.4, y + rise + 0.4), (-0.3, y + rise + 0.4)])
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], c)
            n = max(1, round(2 * h / bay / 1.6))
            for j in range(n):
                s = -h + (j + 0.5) * 2 * h / n
                k.box(trim, (1.9, 3.4, 1.6), (s, y + 0.8, -0.9), F)
                k.box(pane, (1.0, 2.0, 0.1), (s, y + 1.5, -0.06), F)
                gable(k, trim, F, s, y + 4.2, 1.15, 0.9, 0)
        return y

    for x0, x1 in ((-37, -20), (20, 37)):
        pavilion(x0, x1, -52, 52, 5.4, 4.6)
    for z0, z1 in ((-70, -52), (52, 70)):
        pavilion(-32, 32, z0, z1, 5.4, 4.6)
    pavilion(-20, 20, -9, 9, 5.4)
    for ex in (-1, 1):
        for ez in (-1, 1):
            pavilion(*sorted((ex * 27, ex * 43)), *sorted((ez * 54, ez * 73)), 8.6)
            for q in (30, 40):
                block(k, trim, ex * q - 0.7, ex * q + 0.7, ez * 63.5 - 1.6, ez * 63.5 + 1.6, 26, 36)
        pavilion(*sorted((ex * 30, ex * 40)), -19, 19, 7.4)
        # The middle of each front: porches one on another under a pediment.
        F = facing(ex * 40, 0, ex, 0)
        for y0, y1 in ((4.4, 9.4), (9.4, 14.4), (14.4, 19.0)):
            for s in (-5.2, -4.0, 4.0, 5.2, -1.4, 1.4):
                k.column(trim, F, s, 3.0, y0, y1 - 0.7, 0.3, 6)
            k.box(trim, (12.4, 0.7, 4), (0, y1 - 0.7, 2), F)
        k.box(stone, (12.4, 4.4, 4), (0, 0, 2), F)
        gable(k, trim, F, 0, 22.8, 7, 3.6, 0.8)
        steps(k, trim, F, 5, -1, 4.4, 4, 11, 9)
    for ez in (-1, 1):
        pavilion(-12, 12, *sorted((ez * 66, ez * 78)), 9.6)
        F = facing(0, ez * 78, 0, ez)
        for y0, y1 in ((4.4, 9.4), (9.4, 14.4), (14.4, 19.0)):
            for s in (-7.2, -5.8, -2, 2, 5.8, 7.2):
                k.column(trim, F, s, 2.4, y0, y1 - 0.7, 0.32, 6)
            k.box(trim, (16.6, 0.7, 3.4), (0, y1 - 0.7, 1.7), F)
        k.box(stone, (16.6, 4.4, 3.4), (0, 0, 1.7), F)
        gable(k, trim, F, 0, 23, 6, 3.6, 0.5)
    return k.node("eisenhower-building", 4.0, 0.45, 8)


def national_gallery_dc():
    # Pope's again: 240 m of pink Tennessee marble without a window, a temple's porch and a low dome in the middle.
    k = Kit()
    M = stone, trim, pane, roof = paint("nga", 0xE6CFC0, 0xEFDDD0, 0x39434A, 0xB9B3AA)
    sky = glass(0x8FA2A8)
    for e in (-1, 1):
        s = lambda a, b: (min(e * a, e * b), max(e * a, e * b))  # noqa: E731
        for x0, x1, z0, z1, y in ((-26, 26, 18, 56, 15), (-47, 48, 55, 99, 17), (-26, 27, 99, 120, 15)):
            pts = oblong(x0, x1, *s(z0, z1))
            block(k, stone, x0, x1, *s(z0, z1), -2, y)
            k.band(trim, pts[::-1], [(0, y - 2.2), (0.25, y - 2.0), (0.25, y - 1.7), (0, y - 1.6)])
            k.band(trim, pts[::-1], [(0, y - 0.7), (0.7, y - 0.2), (0.7, y + 0.3), (-0.5, y + 0.3)])
            k.band(trim, pts[::-1], [(0.3, -2), (0.3, 1.4), (0, 1.7)])
            k.poly(roof, *[(x, y + 0.1, z) for x, z in pts])
            a, b = s(z0 + 4, z1 - 4)
            pitched(k, sky, x0 + 8, x1 - 8, a, b, y + 0.3, y + 5, "x" if x1 - x0 > z1 - z0 else "z", 6)
            for i, p in enumerate(pts):
                F, h = wall(p, pts[(i + 1) % 4], middle(pts))
                n = max(1, round(2 * h / 9))
                for j in range(n):
                    q = -h + (j + 0.5) * 2 * h / n
                    k.box(trim, (3.4, 6.6, 0.3), (q, 3.4, 0), F)
                    k.box(stone, (2.4, 5.4, 0.4), (q, 3.9, 0), F)
    block(k, stone, -24, 24, -19, 19, -2, 17, roof)
    k.band(trim, oblong(-24, 24, -19, 19)[::-1], [(0, 16.2), (0.8, 16.8), (0.8, 17.4), (-0.6, 17.4)])
    for e in (-1, 1):
        F = facing(e * 24, 0, e, 0)
        k.box(stone, (36, 6.4, 16), (0, -2, 8), F)
        portico(k, M, F, 17, 4.4, 18, 8, 15.6, 5.6, 0.86, 2.6, 2, carving=False, sided=10, frame=(3,))
        steps(k, trim, F, 15, -2, 4.4, 16, 33, 18, cheeks=2.4)
    drum(k, trim, 0, 0, [(19, 17), (19, 21), (18.2, 21.2), (18.2, 24), (17.4, 24.4), (17.4, 25.6), (16.6, 25.8), (16.6, 27)], 48, 20)
    dome(k, stone, 0, 0, 16.4, 27, 9.4, 48, top=3.4)
    drum(k, sky, 0, 0, [(3.4, 36), (3.2, 36.8), (0.1, 37.6)], 20)
    return k.node("national-gallery-dc", 7.0, 0.55, 12, broad=True)


def kennedy_center():
    # Edward Durell Stone's white marble box by the Potomac, thin gilt columns all round it holding up a wide flat roof.
    k = Kit()
    white, gold = mat("ken_marble", 0xF1EFE8, 0.6), mat("ken_gold", 0xB99A5C, 0.35, 0.6)
    pane, roof = glass(0x4A4238), mat("ken_roof", 0xCFCCC3, 0.92)
    x0, x1, z0, z1 = -34, 48, -91, 91
    block(k, white, -62, 62, -105, 105, -4, 2.2)
    pts = oblong(x0 + 7, x1 - 7, z0 + 7, z1 - 7)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        k.poly(white, F(-h, 2.2), F(h, 2.2), F(h, 24), F(-h, 24))
        n = 3 if h > 50 else 2
        for j in range(n):
            s = (j - (n - 1) / 2) * 2 * h / n
            openings(k, gold, pane, lambda a, y, d=0.0: F(a, y, d + 0.5), s - h / n * 0.45, s + h / n * 0.45, 2.2, 20, 9, 2, (0.08, 0.03), 0.3)
    for a0, a1, b0, b1, y0, y1 in ((x0, x1, z0, z1, 22.4, 26.6), (x0 + 16, x1 - 16, z0 + 26, z1 - 26, 26.6, 31.5)):
        block(k, white, a0, a1, b0, b1, y0, y1, roof)
        k.band(gold, oblong(a0, a1, b0, b1)[::-1], [(0.02, y0), (0.2, y0 + 0.1), (0.2, y0 + 0.5), (0.02, y0 + 0.6)])
    pts = oblong(x0 + 2.4, x1 - 2.4, z0 + 2.4, z1 - 2.4)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = round(2 * h / 7.6)
        for j in range(n + (1 if i % 2 else 0)):
            s = -h + j * 2 * h / n
            k.box(gold, (0.62, 20.2, 0.62), (s, 2.2, 0), F)
            k.box(gold, (2.2, 1.0, 2.2), (s, 21.5, 0), F)
    k.box(white, (212, 0.9, 1), (0, 2.2, -0.5), facing(-62, 0, -1, 0))
    return k.node("kennedy-center", 6.0, 0.5, 12, broad=True)


def hirshhorn():
    # A drum of concrete 70 m across, hollow in the middle, lifted off the ground on four great legs.
    k = Kit()
    con, dark, pane = mat("hir_conc", 0xC6BCA9, 0.92), mat("hir_soffit", 0xA39A89, 0.95), glass(0x2A3136)
    R, r = 35, 17.5
    drum(k, con, 0, 0, [(R, 5.4), (R, 25.2), (R - 0.8, 25.6), (r + 2, 25.6)], 72, 25)
    k.turned(con, [(r, 25.6), (r, 5.4)], 48, (1.4, 0, 0), angle=25)
    k.grid(dark, [[(math.cos(TAU * i / 48) * q + o, 5.4, math.sin(TAU * i / 48) * q) for i in range(48)] for q, o in ((R, 0), (r, 1.4))], True)
    k.grid(dark, [[(math.cos(TAU * i / 48) * q + o, 25.4, math.sin(TAU * i / 48) * q) for i in range(48)] for q, o in ((R - 0.6, 0), (r, 1.4))], True)
    for i in range(20):
        F = around(TAU * i / 20, r, 0, 1.4, 0)
        for y in (7, 13.4, 19.8):
            k.box(pane, (4.4, 4.2, 0.2), (0, y, -0.05), F)
    # (The long window and its balcony over the Mall.)
    F = around(0, R, 0)
    k.box(pane, (21, 3.6, 3.4), (0, 14.4, -1.55), F)
    k.box(con, (21.6, 0.9, 3.6), (0, 13.4, -1.4), F)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        for q0, q1, w0, w1 in ((20, 32, 9.0, 11),):
            G = around(a, 26, 0)
            k.grid(con, [[G(s * w, y, d) for s, d in ((-1, -d0), (1, -d0), (1, d0), (-1, d0))] for y, w, d0 in ((-1, 3.4, 4.4), (3.0, 4.2, 5.4), (5.4, 6.6, 7.4))], True, 20)
    k.box(pane, (26, 5.2, 9), (0, 0.1, 0), facing(-26, 0, 1, 0))
    k.turned(con, [(35, 0.1), (0.1, 0.12)], 36)
    return k.node("hirshhorn", 7.0, 0.45, 14, broad=True)


BUILD = {
    "us-capitol": us_capitol, "white-house": white_house, "lincoln-memorial": lincoln_memorial, "washington-monument": washington_monument, "jefferson-memorial": jefferson_memorial,
    "smithsonian-castle": smithsonian_castle, "washington-national-cathedral": national_cathedral, "library-of-congress": library_of_congress, "supreme-court": supreme_court,
    "washington-union-station": union_station, "old-post-office": old_post_office, "natural-history-dc": natural_history, "national-archives": national_archives,
    "african-american-museum": african_american_museum, "eisenhower-building": eisenhower_building, "national-gallery-dc": national_gallery_dc, "kennedy-center": kennedy_center, "hirshhorn": hirshhorn,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for key in ids or BUILD:
        reset()
        lib._mats.clear()
        export(os.path.join(out, key + ".glb"), [BUILD[key]()])

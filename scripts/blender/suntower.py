"""The Sun Tower for City Drive: Vancouver's newspaper tower of 1912, a six-sided brick shaft on an eight-floor block of offices, under a
turquoise dome with round windows and a lantern, and nine stone maidens holding up the cornice of the block.
  python suntower.py OUT sun-tower [preview]    ( x 36 degrees from north, along Pender Street; its front is z minus; y 0 the lane behind )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import arched, bar, edge, mass, panes, sheet  # noqa: E402
from grand import ashlar, bricks, slates  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import TAU, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, TOP, EAVE = -2.5, 35.2, 65.3
P = [(-15.0, -11.6), (1.7, -9.35), (11.1, -8.2), (14.3, 0.6), (18.2, 11.6), (-18.2, 11.6)]     # the block
MID, R = (5.1, -0.9), 9.5
HEX = [(MID[0] + R * math.cos(math.radians(a)), MID[1] + R * math.sin(math.radians(a))) for a in range(-110, 250, 60)]
FLAT = R * math.cos(math.pi / 6)                               # the middle of a side from the tower's own middle
DOME = [(0, 1.02), (0.5, 1.0), (2.4, 0.985), (4.0, 0.95), (5.4, 0.90), (6.8, 0.83), (8.0, 0.75), (9.0, 0.655), (9.9, 0.54), (10.7, 0.42), (11.2, 0.34)]
wide = lambda y: float(np.interp(y - EAVE, [p[0] for p in DOME], [p[1] for p in DOME]))  # noqa: E731


def build(name):
    k = Painted()
    rnd = np.random.default_rng(12)
    brick = Skin(picture("sun_brick", np.clip(bricks(512, 512, 8, rnd, 0x937c67, 0x6f5d4e), 0, 1), 0.92), 5.0)
    grey = Skin(picture("sun_dressed", np.clip(ashlar(512, 512, 40, rnd, 0xb0a490), 0, 1), 0.85), 5.2)
    pane = Skin(panes(), 1.0)
    teal = Skin(slates("sun_copper", 0x95d6c4, 5, 16, 9), 5.6)
    top = Skin(picture("sun_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x77736c) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    verd, dark = mat("sun_verd", 0x9adac8, 0.6), mat("sun_dark", 0x2a2f31, 0.35)
    carve, iron, white = mat("sun_carved", 0xb9ad98, 0.85), mat("sun_iron", 0x6b5a4c, 0.7), mat("sun_white", 0xe4dfd6, 0.6)

    def block(m, F, s0, s1, y0, y1, d0, d1):
        """A plain block of the kit's on a wall."""
        c = [F(s, y, d) for y in (y0, y1) for s, d in ((s0, d0), (s1, d0), (s1, d1), (s0, d1))]
        k.add(m, c, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], 20)

    def window(F, s, y, d, w=1.2, h=2.1):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2 - 0.12, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.002, 0.999)

    def pair(F, s, y, d, w=1.2, h=2.1, gap=0.32, sill=True):
        for q in (-1, 1):
            window(F, s + q * (w + gap) / 2, y, d, w, h)
        if sill:
            bar(grey, F, s - w - gap, s + w + gap, y - h / 2 - 0.34, y - h / 2 - 0.1, d, d + 0.16)

    def tall(F, s, y0, y1, d, w=1.7):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.03, i / 4, (i + 1) / 4, 0.001, 2 / 3 - 0.002)

    def maiden(F, s, y, d):
        """A stone woman to the waist in drapery, her arms up behind her head to the cornice."""
        x, _, z = F(s, 0, d)
        k.turned(carve, [(0.0, y), (0.34, y), (0.30, y + 0.35), (0.42, y + 0.6), (0.44, y + 1.0), (0.37, y + 1.5), (0.30, y + 1.75), (0.37, y + 2.15), (0.33, y + 2.4), (0.13, y + 2.55), (0.12, y + 2.65)], 12, (x, 0, z), angle=60)
        k.ball(carve, 0.23, (x, y + 2.84, z), (1, 1.15, 1), 10, 8)
        for q in (-1, 1):
            k.ball(carve, 0.13, F(s + q * 0.15, y + 2.1, d + 0.3), segs=8, rings=6)
            k.pipe(carve, [F(s + q * 0.3, y + 2.35, d), F(s + q * 0.68, y + 2.75, d + 0.1), F(s + q * 0.25, y + 3.12, d - 0.05)], 0.11, 6)
            k.pipe(carve, [F(s + q * 0.3, y + 0.9, d + 0.3), F(s - q * 0.1, y + 0.45, d + 0.36), F(s + q * 0.34, y + 0.1, d + 0.2)], 0.09, 5)
        block(carve, F, s - 0.5, s + 0.5, y - 0.3, y + 0.05, d - 0.5, d + 0.5)

    mass(brick, P, FOOT, TOP, [[0, 1, 4, 5], [1, 2, 3, 4]], 0.0, top)

    def street(F, n, foot, tower, ends=(True, True)):
        """A front of n bays: shops, four floors between piers, a floor of arches, then the maidens' floor and its cornice."""
        h = F.long / 2
        o = 0.12
        bar(grey, F, -h, h, FOOT, 31.3, -0.3, o)
        if not tower:
            bar(grey, F, -h, h, 31.3, TOP, -0.3, o)
        at = [-h + F.long * i / n for i in range(n + 1)]
        for i, s in enumerate(at):
            a, b = s - 0.5 * (i > 0), s + 0.5 * (i < n)
            bar(grey, F, a, b, FOOT, 31.0, o, o + 0.36, False)
            bar(grey, F, a - 0.08 * (i > 0), b + 0.08 * (i < n), 30.2, 31.0, o, o + 0.46)
            if not tower and ends[0 if i == 0 else 1] | (0 < i < n):
                maiden(F, min(max(s, -h + 0.45), h - 0.45), 31.75, o + 0.3)
        for a, b in zip(at, at[1:]):
            s, w = (a + b) / 2, (b - a) / 2 - 0.62
            for q in (-0.5, 0.5):
                tall(F, s + q * w, foot + 0.5, foot + 5.0, o, w - 0.15)
            for y in (12.3, 16.0, 19.7, 23.4):
                pair(F, s, y, o, w - 0.25, 2.4, 0.4)
                bar(grey, F, a + 0.5, b - 0.5, y + 1.3, y + 1.55, o, o + 0.14)
            arched(grey, pane, int(rnd.integers(4)) / 4, F, s, 26.1, 28.7, min(w, 1.55), o)
            if not tower:
                pair(F, s, 33.2, o, min(w - 0.35, 1.25), 2.1)
        bar(grey, F, -h, h, foot + 5.5, foot + 6.2, o, o + 0.45)
        bar(grey, F, -h - 0.1, h + 0.1, 31.0, 31.5, o - 0.2, o + 0.62)
        if not tower:
            a, b = -h - 0.7 * ends[0], h + 0.7 * ends[1]
            bar(grey, F, a, b, 34.9, 35.4, -0.5, 0.75)
            bar(grey, F, a - 0.1, b + 0.1, 35.4, 36.3, -0.5, 1.05)
            for i in range(int((b - a) / 0.7)):
                block(carve, F, a + 0.7 * i + 0.1, a + 0.7 * i + 0.45, 34.55, 34.9, 0, 0.55)

    street(edge(P[0], P[1]), 4, 4.0, False, (True, True))
    street(edge(P[1], P[2]), 2, 3.6, True)
    street(edge(P[2], P[3]), 2, 3.0, True)
    street(edge(P[3], P[4]), 3, 1.8, False, (True, True))

    # The plain back over the lane: odd windows, an iron stair of balconies.
    F = edge(P[4], P[5])
    for i in range(9):
        y = 33.2 - 3.75 * i
        if y < 2:
            break
        for x in (16.0, 12.8, 10.8, 7.8, 4.4, 1.4, -1.2, -2.9, -5.6, -7.3, -10.4, -12.6, -15.6):
            window(F, -x, y, 0, 1.0 if x == 4.4 else 1.35, 2.7 if x == 4.4 else 2.2)
            if x != 4.4:
                bar(grey, F, -x - 0.8, -x + 0.8, y - 1.42, y - 1.2, 0, 0.14)
        if y > 6:
            block(iron, F, -6.2, -2.6, y - 1.6, y - 1.45, 0, 1.2)
            for h in (0.45, 1.0):
                k.pipe(iron, [F(-6.2, y - 1.5 + h, 0), F(-6.2, y - 1.5 + h, 1.2), F(-2.6, y - 1.5 + h, 1.2), F(-2.6, y - 1.5 + h, 0)], 0.035, 4)
            for s in (-6.2, -4.4, -2.6):
                k.pipe(iron, [F(s, y - 1.5, 1.2), F(s, y - 0.5, 1.2)], 0.035, 4)
    bar(brick, F, -18.2, 18.2, TOP, TOP + 0.9, -0.35, 0.0)
    bar(grey, F, -18.2, 18.2, TOP + 0.9, TOP + 1.05, -0.4, 0.05)
    F = edge(P[5], P[0])
    bar(brick, F, -F.long / 2, F.long / 2, TOP, TOP + 0.9, -0.35, 0.0)
    mass(brick, [(-14.5, 1.0), (-10.5, 1.0), (-10.5, 5.5), (-14.5, 5.5)], TOP, TOP + 3.4, True, 0.0, top)
    k.box(white, (2.6, 2.0, 2.4), (-7.6, TOP, 4.6))
    k.box(iron, (2.0, 1.2, 1.4), (-9.5, TOP, -5.5))

    # The shaft, five floors of paired windows on each of its six sides, an order of pilasters over them, a cornice, an attic.
    mass(brick, HEX, 31.3, 63.6, False)
    ring = lambda q: [(MID[0] + (x - MID[0]) * q, MID[1] + (z - MID[1]) * q) for x, z in HEX]  # noqa: E731

    def belt(skin, y0, y1, q):
        """A band all round the shaft, q times as wide."""
        r, inn = ring(q), ring(0.97)
        mass(skin, r, y0, y1, False)
        for i in range(6):
            a, b, c, d = r[i], r[(i + 1) % 6], inn[(i + 1) % 6], inn[i]
            skin.poly((d[0], y1, d[1]), (c[0], y1, c[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))
            skin.poly((a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y0, c[1]), (d[0], y0, d[1]))

    for i in range(6):
        F = edge(HEX[i], HEX[(i + 1) % 6])
        h = F.long / 2
        for q in (-2.15, 2.15):
            for y in (53.0, 49.4, 45.7, 42.0, 38.3):
                pair(F, q, y, 0)
            bar(grey, F, q - 1.7, q + 1.7, 54.2, 54.6, 0, 0.14)
            if i < 2:
                pair(F, q, 33.2, 0, 1.25)
            for y in (57.4, 60.5):
                pair(F, q, y, 0, 1.05, 2.0, 0.2, False)
            bar(grey, F, q - 1.35, q + 1.35, 58.55, 59.35, 0, 0.16)                       # the carved panel between them
            k.ball(carve, 0.3, F(q, 58.95, 0.14), (1.6, 0.8, 1), 8, 6)
            pair(F, q, 64.4, -0.35, 1.05, 1.4, 0.3, False)
        for a, b in ((-h, -h + 1.05), (h - 1.05, h), (-0.72, -0.12), (0.12, 0.72)):
            bar(grey, F, a, b, 56.2, 61.4, 0, 0.26)
            bar(grey, F, a - 0.06, b + 0.06, 61.4, 62.2, 0, 0.42)
            bar(grey, F, a - 0.06, b + 0.06, 56.2, 56.7, 0, 0.34)
        for q in (-h + 0.35, h - 0.35):
            k.ball(carve, 0.42, F(q, 55.3, 0.25), (1, 1.1, 0.7), 8, 6)
        for q in (-2.15, 2.15):
            k.ball(carve, 0.25, F(q, 55.0, 0.3), (1, 1.4, 0.7), 8, 6)
    belt(grey, 55.7, 56.2, 1.055)
    belt(grey, 54.75, 55.7, 1.02)
    belt(grey, 62.2, 63.0, 1.035)
    belt(grey, 63.0, 63.6, 1.09)
    mass(brick, ring(0.957), 63.5, EAVE, False)

    # The dome: turquoise sheets on six curved sides, square windows low on it and round ones above, a lantern to finish.
    teal.walls([p for p in ring(1.02)][::-1], EAVE - 0.35, EAVE)
    under = ring(0.95)
    for i in range(6):
        a, b, c, d = ring(1.02)[i], ring(1.02)[(i + 1) % 6], under[(i + 1) % 6], under[i]
        teal.poly((a[0], EAVE - 0.35, a[1]), (b[0], EAVE - 0.35, b[1]), (c[0], EAVE - 0.35, c[1]), (d[0], EAVE - 0.35, d[1]))
        for (y0, q0), (y1, q1) in zip(DOME, DOME[1:]):
            r0, r1 = ring(q0), ring(q1)
            j = (i + 1) % 6
            teal.poly((r0[j][0], EAVE + y0, r0[j][1]), (r0[i][0], EAVE + y0, r0[i][1]), (r1[i][0], EAVE + y1, r1[i][1]), (r1[j][0], EAVE + y1, r1[j][1]))
        k.pipe(verd, [(ring(q)[i][0], EAVE + y, ring(q)[i][1]) for y, q in DOME], 0.17, 6)
        x, z = ring(0.86)[i]
        k.turned(verd, [(0.0, 71.2), (0.45, 71.2), (0.3, 71.9), (0.5, 72.3), (0.16, 72.9), (0.0, 73.2)], 8, (x, 0, z))
        F = edge(HEX[i], HEX[(i + 1) % 6])
        for s in (-2.15, 2.15):
            d = FLAT * (wide(67.4) - 1)
            block(verd, F, s - 0.95, s + 0.95, 66.2, 69.0, d - 1.4, d + 0.3)
            block(verd, F, s - 1.2, s + 1.2, 65.9, 66.25, d - 1.0, d + 0.5)
            block(verd, F, s - 1.25, s + 1.25, 69.0, 69.3, d - 1.6, d + 0.55)
            k.add(verd, [F(s - 1.1, 69.3, d + 0.45), F(s + 1.1, 69.3, d + 0.45), F(s, 69.8, d + 0.45), F(s - 1.1, 69.3, d - 1.6), F(s + 1.1, 69.3, d - 1.6), F(s, 69.8, d - 1.6)], [(2, 1, 0), (3, 4, 5), (0, 3, 5, 2), (4, 1, 2, 5)], 20)
            block(dark, F, s - 0.52, s + 0.52, 66.7, 68.5, d + 0.2, d + 0.32)
        y = 72.6
        for r0, r1, d0, d1, m in ((0.0, 0.66, -1.8, -0.6, dark), (0.62, 1.05, -2.4, -0.42, verd)):       # a round window
            n = 14
            P0 = [(math.cos(TAU * j / n), math.sin(TAU * j / n)) for j in range(n)]
            if r0 == 0:
                k.poly(m, *[F(r1 * a, y + r1 * b, d1) for a, b in P0[::-1]])
                continue
            for (a, b), (e, f) in zip(P0, P0[1:] + P0[:1]):
                k.poly(m, F(r1 * a, y + r1 * b, d1), F(r0 * a, y + r0 * b, d1), F(r0 * e, y + r0 * f, d1), F(r1 * e, y + r1 * f, d1))
                k.poly(m, F(r1 * a, y + r1 * b, d0), F(r1 * a, y + r1 * b, d1), F(r1 * e, y + r1 * f, d1), F(r1 * e, y + r1 * f, d0))
        k.ball(verd, 0.42, F(0, y + 1.3, -0.75), (1.3, 0.8, 0.8), 8, 6)
        for q in (-1, 1):
            k.pipe(verd, [F(q * 0.5, y + 1.2, -0.75), F(q * 1.25, y + 0.7, -0.75), F(q * 1.25, y - 0.4, -0.7), F(q * 0.95, y - 1.0, -0.6)], 0.2, 6, 0.12)
        block(verd, F, -0.9, 0.9, y - 1.35, y - 1.0, -1.6, -0.35)
    top_y = EAVE + DOME[-1][0]

    def six(r, y0, y1, r1=None, m=verd):
        p = [(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in range(-110, 250, 60)]
        r1 = r if r1 is None else r1
        lo, hi = [(MID[0] + r * x, y0, MID[1] + r * z) for x, z in p], [(MID[0] + r1 * x, y1, MID[1] + r1 * z) for x, z in p]
        k.add(m, lo + hi, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i)[::-1] for i in range(6)] + [tuple(range(6)), tuple(range(11, 5, -1))], 20)
        return p

    p = six(3.5, top_y - 0.3, top_y + 0.25)
    six(2.6, top_y + 0.2, top_y + 1.0)
    for x, z in p:
        k.box(verd, (0.62, 3.1, 0.62), (MID[0] + 2.1 * x, top_y + 0.9, MID[1] + 2.1 * z))
    for i in range(6):                                          # its six arches
        a, b = p[i], p[(i + 1) % 6]
        F = edge((MID[0] + 2.35 * a[0], MID[1] + 2.35 * a[1]), (MID[0] + 2.35 * b[0], MID[1] + 2.35 * b[1]))
        n, r, y, h = 8, 0.78, top_y + 3.0, F.long / 2
        arc = [(r * math.cos(math.pi * j / n), y + r * math.sin(math.pi * j / n)) for j in range(n + 1)]
        for (s0, y0), (s1, y1) in zip(arc, arc[1:]):
            k.poly(verd, F(s0, y + 1.1, 0), F(s1, y + 1.1, 0), F(s1, y1, 0), F(s0, y0, 0))
            k.poly(verd, F(s1, y1, 0), F(s1, y1, -0.4), F(s0, y0, -0.4), F(s0, y0, 0))
        for q in (-1, 1):
            s0, s1 = sorted((q * r, q * h))
            k.poly(verd, F(s1, top_y + 0.9, 0), F(s0, top_y + 0.9, 0), F(s0, y + 1.1, 0), F(s1, y + 1.1, 0))
    six(2.75, top_y + 4.1, top_y + 4.6)
    x, z = MID
    c = top_y + 4.6
    k.turned(verd, [(2.3, c), (2.3, c + 0.5), (2.12, c + 1.2), (1.7, c + 1.9), (1.1, c + 2.4), (0.45, c + 2.65), (0.0, c + 2.7)], 12, (x, 0, z), angle=50)
    for q in range(6):
        a = TAU * q / 6
        k.pipe(verd, [(x + 0.75 * math.cos(a), c + 2.4, z + 0.75 * math.sin(a)), (x + 0.75 * math.cos(a), c + 3.4, z + 0.75 * math.sin(a))], 0.05, 4)
    k.pipe(verd, [(x + 0.75 * math.cos(TAU * q / 6), c + 3.4, z + 0.75 * math.sin(TAU * q / 6)) for q in range(7)], 0.05, 4)

    # The white fire stair zigzagging down the side toward the lane.
    F = edge(HEX[4], HEX[5])
    levels = [36.5, 40.2, 43.9, 47.6, 51.3, 55.0, 58.7, 62.4, 65.6]
    for i, y in enumerate(levels):
        d0, d1 = (0.15, 1.35) if y < 64 else (-0.4, 1.35)
        block(white, F, -1.9, 1.9, y - 0.06, y + 0.06, d0, d1)
        k.pipe(white, [F(-1.9, y + 1.0, d0), F(-1.9, y + 1.0, d1), F(1.9, y + 1.0, d1), F(1.9, y + 1.0, d0)], 0.04, 4)
        k.pipe(white, [F(-1.9, y + 0.5, d1), F(1.9, y + 0.5, d1)], 0.03, 4)
        for s in (-1.9, 0, 1.9):
            k.pipe(white, [F(s, y, d1), F(s, y + 1.0, d1)], 0.04, 4)
        if i:
            q = 1 if i % 2 else -1
            low = levels[i - 1]
            for d in (0.75, 1.3):
                k.pipe(white, [F(-1.5 * q, low, d), F(1.5 * q, y, d)], 0.07, 4)
            k.pipe(white, [F(-1.5 * q, low + 0.95, 1.3), F(1.5 * q, y + 0.95, 1.3)], 0.04, 4)

    skins = [skin.solid("sun" + str(i)) for i, skin in enumerate((brick, grey, pane, teal, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (4, 44, 0), 78, ((330, 10), (40, 8), (180, 12), (0, 40)), 700)

"""Riverside Church for City Drive (new-york.py makes it): the bell tower over the Hudson, as high as a skyscraper, its great door, and
the nave beside it.

On its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x uptown along the heading it's given in
src/drive-app/city/icon-places.js, +z to the right of that: its front, to the river, looks along -z). The chapel and the rooms behind it
are its light shape's (scripts/new-york/shapes/riverside-church.mjs).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_cathedral import crocket, flat, gablet, pointed, spire  # noqa: E402
from new_york_round import heads, pierce  # noqa: E402
from paris import disc, facing, rose, statue  # noqa: E402

g = GROUND


def y(v):
    return g + v


X, Z = -6.4, 0.0            # The tower's middle.


def riverside_church():
    k = Kit()
    stone, trim, deep = mat("rv_stone", 0xBDB09A, 0.92), mat("rv_trim", 0xCDC1AC, 0.88), mat("rv_shade", 0x8F8573, 0.94)
    glass, lead, door = mat("rv_glass", 0x232B38, 0.24, 0.2), mat("rv_lead", 0x9DB0AE, 0.6, 0.1), mat("rv_door", 0x6A5238, 0.55, 0.3)
    step = mat("rv_step", 0xB7B0A2, 0.95)
    slab, bars, window, buttress, parapet, crowned, portal = pointed(k, stone, trim, deep, glass, door, 1.6)
    sides = ((0, -1), (1, 0), (0, 1), (-1, 0))        # (To the river, uptown, behind, downtown.)
    quoin = ((-1, -1), (1, -1), (1, 1), (-1, 1))

    def band(F, a, b, v, out=0.3, tall=0.5):
        k.cornice(trim, F, a, b, [(0, y(v)), (out, y(v + 0.12)), (out, y(v + tall)), (0, y(v + tall + out * 0.8))])

    def shaft(x, z, r, v0, v1, m=stone, n=8, top=False):
        k.turned(m, [(r, y(v0)), (r, y(v1))] + ([(0.01, y(v1))] if top else []), n, (x, 0, z), turn=math.pi / n, angle=30)

    def arcade(x, z, r, v0, v1, n=8, size=0.1):
        """Blind pointed arches round an eight-sided pier."""
        f = r * math.cos(math.pi / n)
        w = f * math.tan(math.pi / n)
        for i in range(n):
            t = TAU * i / n
            G = Frame((x + math.cos(t) * f, 0, z + math.sin(t) * f), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            k.poly(deep, *[G(s, y(v), 0.02) for s, v in ((-w * 0.6, v0), (w * 0.6, v0), (w * 0.6, v1 - w), (0, v1), (-w * 0.6, v1 - w))])
            k.pipe(trim, [G(s, y(v), 0.05) for s, v in ((-w * 0.66, v0), (-w * 0.66, v1 - w), (0, v1 + 0.1), (w * 0.66, v1 - w), (w * 0.66, v0))], size, 3, None, False, 1.0, 179)

    # ---- The tower's foot: wide, an eight-sided turret on each corner.
    H = 12.6
    for i, (a, b) in enumerate(sides):
        F = facing(X + a * H, Z + b * H, a, b)
        low = (-1, 47) if i != 1 else (30, 47)        # (The nave's against it, uptown.)
        front = i == 0
        if front:
            great_door(k, F, stone, trim, deep, glass, door, step)
            flat(k, stone, F, -9.6, -7.0, -1, 40.4)
            flat(k, stone, F, 7.0, 9.6, -1, 40.4)
            flat(k, stone, F, -7.0, 7.0, 19.0, 21.4)
            pierce(k, stone, F, -7.0, 0, y(21.4), y(25.8), -1.7, 0.62, y(22.2), y(23.9), "point", 0.6, glass, 8, (trim, 0.18, 0.1))
            pierce(k, stone, F, 0, 7.0, y(21.4), y(25.8), 1.7, 0.62, y(22.2), y(23.9), "point", 0.6, glass, 8, (trim, 0.18, 0.1))
        elif i != 1:
            for s in (-4.0, 4.0):
                window(F, min(0, s * 2.4), max(0, s * 2.4), -1, 25.8, s, 1.7, 9.0, 18.0, 2, 0.7)
        if i == 2:
            window(F, -9.6, 9.6, 25.8, 40.4, 0, 2.6, 27.2, 33.6, 3, 0.8)
        elif i != 1:
            # A great round arch, a rose in it over a row of kings.
            pierce(k, stone, F, -7.0 if front else -9.6, 7.0 if front else 9.6, y(25.8), y(40.4), 0, 5.0, y(26.4), y(34.9), "round", 1.5, stone, 24, (trim, 0.55, 0.3))
            k.grid(trim, [[F(s, y(26.4) if j in (0, 26) else v, d) for j, (s, v) in enumerate([(-q, 0)] + heads("round", 0, q, y(34.9), 0, 24) + [(q, 0)])] for q, d in ((4.62, -0.5), (4.62, -0.8), (4.3, -0.8), (4.3, -1.4))], False, 40)
            rose(k, F, trim, glass, 3.35, y(35.0), -1.44, 12, 36)
            for j in range(12):
                t = TAU * (j + 0.5) / 12
                k.grid(trim, [disc(F, r, -1.4 + q, math.cos(t) * 2.5, y(35.0) + math.sin(t) * 2.5, 8) for r, q in ((0.42, 0.1), (0.42, 0.36), (0.56, 0.36), (0.56, 0.1))], True, 30)
            for j in range(7):
                s = -3.6 + 1.2 * j
                k.poly(deep, *[F(p, y(v), -1.45) for p, v in ((s - 0.46, 26.6), (s + 0.46, 26.6), (s + 0.46, 29.4), (s, 30.2), (s - 0.46, 29.4))])
                k.pipe(trim, [F(s - 0.6, y(26.5), -1.2), F(s - 0.6, y(29.3), -1.2), F(s, y(30.3), -1.2), F(s + 0.6, y(29.3), -1.2), F(s + 0.6, y(26.5), -1.2)], 0.1, 3, None, False, 1.0, 179)
                if front:
                    statue(k, trim, F(s, y(26.7), -1.12), 2.45, None, False, ("robe", "bless", "cloak")[j % 3], 170)
            slab(trim, F, 0, 10.0, 25.9, 26.5, -1.4, 0.25, True)
        # Four windows in a row under its rail.
        v0 = 40.4
        for j in range(4):
            s = -4.5 + 3.0 * j
            pierce(k, stone, F, s - 1.5, s + 1.5, y(v0), y(47), s, 0.92, y(41.2), y(44.0), "point", 0.8, glass, 10, (trim, 0.24, 0.16))
            for e in (-1, 1):
                k.pipe(trim, [F(s + e * 1.22, y(41.0), 0.1), F(s + e * 1.22, y(43.9), 0.1)], 0.14, 5, None, False)
        for e in (-1, 1):
            flat(k, stone, F, *sorted((e * 6.0, e * 9.6)), v0, 47)
            slab(stone, F, e * 8.0, 2.4, low[0], 38.0, 0, 1.5) if i != 1 else None
            if i != 1:
                gablet(k, trim, F, e * 8.0, 1.35, y(38.0), y(41.4), 0.0, 1.5, 0)
                k.poly(trim, F(e * 8.0 - 1.35, y(18.0), 1.9), F(e * 8.0 + 1.35, y(18.0), 1.9), F(e * 8.0 + 1.35, y(19.4), 1.5), F(e * 8.0 - 1.35, y(19.4), 1.5))
                slab(stone, F, e * 8.0, 2.7, -1, 18.0, 1.4, 1.9)
        if i != 1:
            band(F, -9.6, 9.6, 25.3)
        band(F, -9.6, 9.6, 40.0)
        band(F, -9.6, 9.6, 46.2, 0.4, 0.6)
        parapet(F, -9.8, 9.8, 47.0, 0.25, 1.5, i in (0, 3))
    for a, b in quoin:
        x, z = X + a * 11.7, Z + b * 11.7
        shaft(x, z, 3.5, -1, 9)
        k.turned(stone, [(3.5, y(9)), (3.2, y(9.8)), (3.2, y(24.8)), (3.5, y(25.2)), (3.5, y(25.7)), (3.0, y(26.6)), (3.0, y(36.6))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        k.turned(trim, [(3.0, y(36.6)), (3.3, y(36.9)), (3.3, y(37.3)), (3.0, y(37.5))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        shaft(x, z, 3.0, 37.5, 43.6)
        arcade(x, z, 3.0, 38.0, 42.6, 8, 0.12)
        k.turned(trim, [(3.0, y(43.6)), (3.45, y(44.0)), (3.45, y(44.7)), (2.9, y(45.0)), (0.3, y(48.2)), (0.01, y(48.2))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    k.poly(deep, *[(X + a * H, y(47), Z + b * H) for a, b in quoin])

    # ---- The shaft: two bays to a side, piers that step in between them, a saint under a spire at each corner's foot.
    H = 10.6
    for i, (a, b) in enumerate(sides):
        F = facing(X + a * H, Z + b * H, a, b)
        for e in (-1, 1):
            c = e * 4.6
            s0, s1 = sorted((0, e * 9.2))
            window(F, s0, s1, 47, 60, c, 1.95, 50.4, 55.2, 2, 0.9, None or stone, 0.34)
            # (A tall pair, in one deep pointed frame.)
            flat(k, stone, F, *sorted((e * 7.4, e * 9.2)), 60, 81)
            flat(k, stone, F, *sorted((0, e * 1.8)), 60, 81)
            for q in (-1, 1):
                a0, a1 = sorted((c, c + q * 2.8))
                pierce(k, stone, F, a0, a1, y(60), y(81), c + q * 1.35, 0.86, y(61.8), y(77.2), "point", 1.0, glass, 10, (trim, 0.2, 0.14))
                for v in (66.0, 70.2, 74.4):
                    k.box(trim, (1.72, 0.28, 0.2), (c + q * 1.35, y(v), -0.86), F)
            k.pipe(trim, [F(c, y(61.4), 0.12), F(c, y(78.6), 0.12)], 0.2, 5, None, False)
            for q in (-1, 1):
                pierce(k, stone, F, *(sorted((c, e * 9.2 if q == e else 0))), y(81), y(87), c + q * 1.35, 0.84, y(82.4), y(84.6), "round", 0.8, glass, 10, (trim, 0.2, 0.14))
        # The pier between the two, and one at each end.
        for s, w in ((0, 2.1), (-8.4, 1.5), (8.4, 1.5)):
            for v0, v1, d in ((47, 60.4, 1.7), (60.4, 74, 1.25), (74, 86, 0.85)):
                slab(stone, F, s, w, v0, v1, 0, d)
                k.poly(trim, F(s - w / 2 - 0.08, y(v1), d + 0.12), F(s + w / 2 + 0.08, y(v1), d + 0.12), F(s + w / 2 + 0.08, y(v1 + 1.1), d - 0.42), F(s - w / 2 - 0.08, y(v1 + 1.1), d - 0.42))
            gablet(k, trim, F, s, w * 0.56, y(83.0), y(87.6), 0.6, 0.35, 3, 0.2)
        for v in (59.6, 80.6, 86.6):
            band(F, -9.2, 9.2, v, 0.28, 0.4)
        parapet(F, -8.4, 8.4, 87.4, 0.1, 1.3, False)
    for n, (a, b) in enumerate(quoin):
        x, z = X + a * 10.0, Z + b * 10.0
        k.turned(stone, [(2.75, y(47)), (2.75, y(60)), (2.45, y(61.2)), (2.45, y(74)), (2.15, y(75.2)), (2.15, y(87.4))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        k.turned(trim, [(2.15, y(87.4)), (2.45, y(87.8)), (2.45, y(88.3)), (1.5, y(88.8))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        spire(k, trim, x, z, 1.5, y(88.4), y(96.2), 8, 6, 0.26)
        # (The saint: on a bracket, a canopy over them.)
        G = Frame((x + a * 1.9, 0, z + b * 1.9), (b * -math.sqrt(0.5), a * math.sqrt(0.5)), (a * math.sqrt(0.5), b * math.sqrt(0.5)))
        k.box(trim, (1.7, 1.0, 1.5), (0, y(48.6), 0.4), G)
        statue(k, trim, G(0, y(49.6), 0.7), 3.6, None, False, ("robe", "bless", "veil", "cloak")[n], 260)
        for q in (-0.85, 0.85):
            k.pipe(trim, [G(q, y(49.6), 1.0), G(q, y(53.6), 1.0)], 0.13, 5, None, False)
        spire(k, trim, *(lambda c: (c[0], c[2]))(G(0, 0, 0.5)), 1.15, y(53.6), y(60.4), 4, 5, 0.22)
    k.poly(deep, *[(X + a * H, y(87.4), Z + b * H) for a, b in quoin])

    # ---- Where its bells hang: three tall openings to a side under gables, a slim pinnacle between each two.
    H = 8.9
    for i, (a, b) in enumerate(sides):
        F = facing(X + a * H, Z + b * H, a, b)
        for s in (-4.6, 0, 4.6):
            pierce(k, stone, F, s - 2.3, s + 2.3, y(87.4), y(104), s, 1.28, y(89.4), y(97.6), "point", 1.2, deep, 12, (trim, 0.3, 0.22))
            for v in range(5):                         # (Boards that let the sound out.)
                k.poly(glass, F(s - 1.26, y(90.0 + v * 1.7), -0.5), F(s + 1.26, y(90.0 + v * 1.7), -0.5), F(s + 1.26, y(91.0 + v * 1.7), -1.1), F(s - 1.26, y(91.0 + v * 1.7), -1.1))
            gablet(k, trim, F, s, 1.75, y(99.0), y(105.4), 0.0, 0.4, 5, 0.24)
        for s in (-2.3, 2.3):
            slab(stone, F, s, 1.0, 87.4, 100, 0, 0.9)
            c = F(s, 0, 0.5)
            spire(k, trim, c[0], c[2], 0.62, y(100), y(106.6), 4, 4, 0.2)
        band(F, -7.4, 7.4, 103.4, 0.3, 0.5)
    for a, b in quoin:
        x, z = X + a * 8.3, Z + b * 8.3
        k.turned(stone, [(1.95, y(87.4)), (1.95, y(97)), (1.7, y(97.8)), (1.7, y(104))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        arcade(x, z, 1.7, 98.6, 103.4, 8, 0.09)
        spire(k, trim, x, z, 1.7, y(104), y(113.4), 8, 6, 0.26)
    k.poly(deep, *[(X + a * H, y(104), Z + b * H) for a, b in quoin])

    # ---- Its crown: eight sides of little windows, a gable on each, a spike at each corner; the stair's own turret, highest of all.
    R = 7.7
    w = R * math.tan(math.pi / 8)
    for i in range(8):
        t = TAU * i / 8
        F = Frame((X + math.cos(t) * R, 0, Z + math.sin(t) * R), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
        for j in range(3):
            s = (j - 1) * w * 2 / 3
            pierce(k, stone, F, s - w / 3, s + w / 3, y(104), y(110.4), s, 0.62, y(105.2), y(107.8), "point", 0.6, glass, 8, (trim, 0.16, 0.12))
        band(F, -w, w, 109.8, 0.25, 0.4)
        gablet(k, trim, F, 0, 1.5, y(110.2), y(114.4), -0.2, 0.4, 4, 0.22)
        for s in (-w * 0.66, w * 0.66):
            gablet(k, trim, F, s, 0.72, y(110.2), y(112.4), -0.2, 0.35, 2, 0.17)
        t += math.pi / 8
        far = R / math.cos(math.pi / 8)
        c = (X + math.cos(t) * far, Z + math.sin(t) * far)
        shaft(*c, 0.85, 104, 110.6)
        spire(k, trim, c[0], c[1], 0.95, y(110.6), y(117.4), 4, 5, 0.22)
    k.turned(lead, [(R + 0.1, y(110.3)), (0, y(112.6))], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    x, z = X + 4.6, Z + 4.6
    shaft(x, z, 1.7, 104, 114.6)
    arcade(x, z, 1.7, 111.4, 114.2, 8, 0.09)
    k.turned(trim, [(1.7, y(114.6)), (2.0, y(114.9)), (2.0, y(115.3)), (1.7, y(115.5))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    spire(k, lead, x, z, 1.7, y(115.5), y(122.6), 8, 5, 0.22)

    nave(k, stone, trim, deep, glass, lead, slab, buttress, parapet, band, shaft, arcade)

    return k.node("riverside-church", 6.0, 0.4, 12)


def great_door(k, F, stone, trim, deep, glass, door, step):
    """The great door, after Chartres: five deep orders of carved figures under a gable, a saint between its two leaves, Christ in glory
    over them."""
    floor, spring, half, inner, n = 1.6, 9.0, 6.0, 2.9, 5
    tip = lambda q: spring + q * 1.581  # noqa: E731
    pierce(k, stone, F, -7.0, 7.0, y(-1), y(19.0), 0, half, y(-1), y(spring), "point", 0.5, None, 20, (trim, 0.5, 0.45))
    each = (half - inner) / n
    for i in range(n):
        q, d = half - each * i, -0.5 - 0.62 * i
        pierce(k, trim if i % 2 else stone, F, -q - 0.02, q + 0.02, y(-1), y(tip(q) + 0.5), 0, q - each, y(floor), y(spring), "point", 0.62, None, 16, None, d)
        line = heads("point", 0, q - each * 0.5, spring, 0, 14)
        for j, (s, v) in enumerate(line):                # (Little figures all the way up each.)
            if 0 < j < len(line) - 1:
                k.ball(trim, 0.27, F(s, y(v), d + 0.12), (1, 1.5, 1), 4, 3)
        for e in (-1, 1):
            s = e * (q - each * 0.45)
            k.pipe(trim, [F(s, y(floor), d + 0.16), F(s, y(3.4), d + 0.16)], 0.24, 6, None, False)
            statue(k, trim, F(s, y(3.5), d + 0.22), 3.7, None, False, ("robe", "bless", "cloak", "veil", "robe")[i], 170)
            gablet(k, trim, F, s, 0.32, y(7.4), y(8.8), d + 0.1, 0.35, 0)
    d = -0.5 - 0.62 * n
    # What's over the leaves: two rows of people, then Christ in an almond of light, the four beasts round him.
    k.poly(stone, *[F(s, v, d + 0.02) for s, v in [(inner, y(6.4)), (-inner, y(6.4))][::-1] + heads("point", 0, inner, y(spring), 0, 14)[::-1]])
    for v in (6.4, 7.9, 9.3):
        k.box(trim, (inner * 2, 0.24, 0.4), (0, y(v), d + 0.2), F)
    for row, v in enumerate((6.65, 8.15)):
        for j in range(10):
            s = -2.52 + 0.56 * j
            k.turned(trim, [(0.2, y(v)), (0.17, y(v + 0.7)), (0.08, y(v + 0.85)), (0.13, y(v + 0.98)), (0, y(v + 1.12))], 4, F(s, 0, d + 0.2), angle=60)
    k.grid(trim, [[F(math.sin(t) * (0.95 + r), y(11.3) + math.cos(t) * (1.55 + r), d + o) for t in [TAU * i / 16 for i in range(16)]] for r, o in ((0, 0.05), (0, 0.3), (0.16, 0.3), (0.16, 0.05))], True, 30)
    statue(k, trim, F(0, y(10.0), d + 0.24), 2.5, None, False, "bless", 260)
    for e in (-1, 1):
        for v, r in ((10.0, 0.42), (11.6, 0.36)):
            k.ball(trim, r, F(e * (1.75 if v < 11 else 1.4), y(v), d + 0.16), (1.3, 0.9, 0.6), 7, 5)
    # The leaves, and the saint between them.
    for e in (-1, 1):
        s = e * 1.6
        k.poly(door, F(s - 1.28, y(floor), d + 0.06), F(s + 1.28, y(floor), d + 0.06), F(s + 1.28, y(6.4), d + 0.06), F(s - 1.28, y(6.4), d + 0.06))
        for v in range(5):
            for q in (-0.62, 0.62):
                k.grid(door, [disc(F, r, d + o, s + q, y(floor + 0.65 + v * 0.92), 8) for r, o in ((0.4, 0.07), (0.4, 0.14), (0.3, 0.14), (0.3, 0.07))], True, 30)
        slab_ = [F(e * p, y(v), d + 0.3) for p, v in ((2.88, floor), (2.88, 6.4))]
        k.pipe(trim, slab_, 0.18, 5, None, False)
    k.box(trim, (0.62, 4.8, 0.5), (0, y(floor), d + 0.3), F)
    statue(k, trim, F(0, y(3.2), d + 0.75), 3.0, None, False, "robe", 260)
    # The gable over it, someone on a throne at its top; the steps.
    for e in (-1, 1):
        a, b = (e * 7.1, 9.4), (0, 21.4)
        w = 0.55
        k.grid(trim, [[F(p[0] + e * o, y(p[1] + abs(o) * 0.4), q) for p in (a, b)] for o, q in ((0, 0), (0, 1.0), (w, 1.0), (w, 0))][:: 1 if e < 0 else -1], False, 20)
        for i in range(1, 10):
            q = i / 9.6
            crocket(k, trim, F(mix(a[0], b[0], q) + e * w, y(mix(a[1], b[1], q) + 0.4), 0.6), 0.27)
    k.poly(stone, *[F(s, y(v), 0.55) for s, v in ((-1.9, 18.6), (1.9, 18.6), (0, 21.6))])
    statue(k, trim, F(0, y(18.7), 0.9), 1.9, None, False, "god", 220)
    for i in range(8):
        k.box(step, (15.0 + i * 0.5, 0.3, 0.0 + 1.2 + i * 0.42), (0, y(floor - 0.3 * (i + 1)), 0.1 + (1.2 + i * 0.42) / 2 - 0.1), F)
    k.poly(step, F(-6, y(floor), -3.7), F(6, y(floor), -3.7), F(6, y(floor), 0.1), F(-6, y(floor), 0.1))


def nave(k, stone, trim, deep, glass, lead, slab, buttress, parapet, band, shaft, arcade):
    """The nave: an aisle with a lean-to roof, over it a pair of windows and a rose in one deep arch to each bay, a round end uptown."""
    x0, x1, n = 7.2, 60.0, 6
    bay = (x1 - x0) / n
    ZW, ZE, AW, AE = -12.4, 4.0, -15.6, 6.8
    for out, wall, aisle in ((-1, ZW, AW), (1, ZE, AE)):
        front = out < 0
        for i in range(n):
            F = facing(x0 + bay * (i + 0.5), aisle, 0, out)
            if front:
                pierce(k, stone, F, -bay / 2, bay / 2, y(-1), y(9.2), 0, 2.5, y(2.2), y(4.9), "round", 0.8, glass, 16, (trim, 0.4, 0.22))
                for s in (-1.25, 0, 1.25):
                    slab(trim, F, s, 0.16, 2.2, 7.0 if s == 0 else 6.7, -0.76, -0.6)
                for j in range(4):
                    s = (j - 1.5) * bay / 4.6
                    a = -bay / 2 if j == 0 else (j - 2) * bay / 4.6
                    b = bay / 2 if j == 3 else (j - 1) * bay / 4.6
                    pierce(k, stone, F, a, b, y(9.2), y(15.4), s, 0.52, y(10.4), y(12.4), "point", 0.6, glass, 8, (trim, 0.16, 0.12))
                band(F, -bay / 2, bay / 2, 8.8)
                parapet(F, -bay / 2, bay / 2, 15.5, 0.1, 1.1, True)
            else:
                pierce(k, stone, F, -bay / 2, bay / 2, y(-1), y(15.4), 0, 1.7, y(5), y(9.6), "point", 0.6, glass, 10, (trim, 0.25, 0.15))
            band(F, -bay / 2, bay / 2, 15.0)
            k.poly(lead, F(-bay / 2, y(15.6), 0), F(bay / 2, y(15.6), 0), F(bay / 2, y(17.4), -abs(aisle - wall)), F(-bay / 2, y(17.4), -abs(aisle - wall)))
            G = facing(x0 + bay * (i + 0.5), wall, 0, out)
            pierce(k, stone, G, -bay / 2, bay / 2, y(15.4), y(32), 0, 3.35, y(17.8), y(25.0), "point", 1.1, stone, 18, (trim, 0.42, 0.26))
            for e in (-1, 1):
                ring = [(e * 1.6 - 1.22, 18.2)] + heads("point", e * 1.6, 1.22, 22.6, 0, 10) + [(e * 1.6 + 1.22, 18.2)]
                k.poly(glass, *[G(s, y(v), -1.04) for s, v in ring])
                k.pipe(trim, [G(s, y(v), -0.98) for s, v in ring], 0.16, 4, None, False, 1.0, 60)
                slab(trim, G, e * 1.6, 0.13, 18.2, 24.0, -1.04, -0.92)
            if front:
                rose(k, G, trim, glass, 1.62, y(26.9), -1.1, 8, 22)
            else:
                k.poly(glass, *disc(G, 1.6, -1.04, 0, y(26.9), 16))
            for j in range(8 if front else 0):
                t = TAU * (j + 0.5) / 8
                k.grid(trim, [disc(G, r, -1.0 + q, math.cos(t) * 1.16, y(26.9) + math.sin(t) * 1.16, 7) for r, q in ((0.26, 0.04), (0.26, 0.2), (0.36, 0.2), (0.36, 0.04))], True, 30)
            band(G, -bay / 2, bay / 2, 31.4, 0.36, 0.5)
            parapet(G, -bay / 2, bay / 2, 32.1, 0.2, 1.3, front)
        for i in range(n + 1):
            x = x0 + bay * i
            if front:
                buttress(facing(x, aisle, 0, out), 0, 1.7, [(8.6, 2.0), (14.4, 1.4)], 7.0)
            G = facing(x, wall, 0, out)
            slab(stone, G, 0, 1.5, 15.4, 31.4, 0, 1.2)
            gablet(k, trim, G, 0, 0.9, y(29.4), y(32.6), 0.9, 0.4, 0)
            c = G(0, 0, 0.5)
            spire(k, trim, c[0], c[2], 0.6, y(31.8), y(37.0), 4, 3, 0.2)
    # Its roof: pale lead in long strips.
    mid, top = (ZW + ZE) / 2, 41.0
    end = 62.0
    for z, e in ((ZW, -1), (ZE, 1)):
        k.poly(lead, (0, y(32.2), z), (end, y(32.2), z), (end, y(top), mid), (0, y(top), mid))
        for i in range(19):
            x = 6.2 + i * 3.0
            k.pipe(lead, [(x, y(32.3), z), (x, y(top), mid)], 0.09, 3, None, False, 1.0, 179)
    k.box(lead, (end - 4, 0.4, 0.4), (end / 2 + 2, y(top - 0.1), mid))
    for i in range(12):
        crocket(k, lead, (6.5 + i * 4.7, y(top + 0.4), mid), 0.22)
    # The end uptown: five sides, a tall pair of windows in each.
    ring = [(60.0, ZW), (65.6, ZW), (70.2, ZW + 4.8), (70.2, ZE - 4.8), (65.6, ZE), (60.0, ZE)]
    for (ax, az), (bx, bz) in zip(ring, ring[1:]):
        long = math.hypot(bx - ax, bz - az)
        u = ((bx - ax) / long, (bz - az) / long)
        nx, nz = u[1], -u[0]
        F = Frame(((ax + bx) / 2, 0, (az + bz) / 2), (nz, -nx), (nx, nz))
        flat(k, stone, F, -long / 2, long / 2, -1, 9.2)
        pierce(k, stone, F, -long / 2, long / 2, y(9.2), y(16), 0, 1.0, y(10.4), y(12.6), "point", 0.6, glass, 10, (trim, 0.2, 0.14))
        for e in (-1, 1):
            pierce(k, stone, F, *sorted((0, e * long / 2)), y(16), y(32), e * long / 4.2, 0.92, y(17.8), y(27.0), "point", 0.9, glass, 10, (trim, 0.22, 0.16))
        for v in (8.8, 15.4, 31.4):
            band(F, -long / 2, long / 2, v)
        parapet(F, -long / 2, long / 2, 32.1, 0.2, 1.3, True)
        k.poly(lead, (ax, y(32.2), az), (bx, y(32.2), bz), (end, y(top), mid))
    for x, z in ring[1:5]:
        cx, cz = x - 63.0, z - mid
        r = math.hypot(cx, cz)
        G = Frame((x, 0, z), (-cz / r, cx / r), (cx / r, cz / r))
        buttress(G, 0, 1.6, [(9.0, 2.2), (18.0, 1.7), (28.0, 1.2)], 9.0)
    # The turret beside it, to the river.
    x, z = 61.4, -15.2
    k.turned(stone, [(2.9, y(-1)), (2.9, y(9)), (2.6, y(9.8)), (2.6, y(28)), (2.9, y(28.4)), (2.9, y(29)), (2.45, y(29.6)), (2.45, y(35.6))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    arcade(x, z, 2.45, 30.2, 35.0, 8, 0.11)
    k.turned(trim, [(2.45, y(35.6)), (2.85, y(36.0)), (2.85, y(36.6)), (2.4, y(37.0))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    k.turned(lead, [(2.4, y(37.0)), (1.9, y(39.0)), (0.9, y(40.6)), (0.14, y(41.6)), (0.3, y(42.2)), (0, y(43.4))], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        spire(k, trim, x + math.cos(t) * 2.6, z + math.sin(t) * 2.6, 0.3, y(36.6), y(39.4), 4, 2, 0.14)

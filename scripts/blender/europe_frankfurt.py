"""Frankfurt for City Drive, as europe.py: the Roemer and its square, the cathedral, the old towers and the new.
  python europe_frankfurt.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, crocket, cube, gallery, lancet, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_verona import level  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, glass, ledge, light, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402


def paints():
    return {"plaster": mat("fr_plaster", 0xD8B7A6, 0.94), "red": mat("fr_red", 0x7C4238, 0.93), "deep": mat("fr_deep", 0x5E2F28, 0.92), "dark": mat("fr_dark", 0x23282D, 0.4), "slate": mat("fr_slate", 0x4A5057, 0.75),
            "gold": mat("fr_gold", 0xC79A3C, 0.4, 0.8), "bronze": mat("fr_bronze", 0x46604F, 0.6, 0.4), "door": mat("fr_door", 0x2B2422, 0.7)}


def front(a, b):
    """The frame of a wall between two points ( x, z ) of a plan, b the further along z; and half its length."""
    l = math.dist(a, b)
    t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
    return facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, t[1], -t[0]), l / 2


def quoins(k, m, F, s, y0, y1, e, w=0.8, h=0.55, d=0.1):
    """Long and short stones up a corner; e: which way they reach in."""
    n = int((y1 - y0) / h)
    for i in range(n):
        q = w if i % 2 else w * 0.55
        a, b = sorted((s, s + e * q))
        y = y0 + i * h
        k.poly(m, F(a, y, d), F(b, y, d), F(b, y + h, d), F(a, y + h, d))


def strip(k, m, F, a, b, w, d):
    """A flat board across a wall from ( s, y ) to ( s, y )."""
    l = math.dist(a, b)
    q = (-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2)
    k.poly(m, F(a[0] - q[0], a[1] - q[1], d), F(b[0] - q[0], b[1] - q[1], d), F(b[0] + q[0], b[1] + q[1], d), F(a[0] + q[0], a[1] + q[1], d))


# ------------------------------------------------------------------------ the Roemer
def stepped(k, m, cap, F, half, y0, top, n, w=0.9, thick=0.7, foot=0.0):
    """A gable in steps, a stone hood on each with its small pointed arch below."""
    rise = (top - y0) / n
    for i in range(n):
        h = half - (half - w) * i / (n - 1)
        y = y0 + i * rise
        k.box(m, (2 * h, rise, thick), (0, y, -thick / 2), F)
        for e in (-1, 1) if i < n - 1 else (0,):
            run = (half - w) / (n - 1) if e else 2 * w
            c = e * (h - run / 2) if e else 0
            k.box(cap, (run + 0.35, 0.28, thick + 0.5), (c + e * 0.1, y + rise, -thick / 2), F)
            k.box(cap, (run * 0.9 if e else run, rise * 0.34, 0.14), (c, y + rise * 0.66, 0.06), F)
            if e:
                upright(k, cap, F, e * (h - 0.16), y, y + rise, 0.32, 0, 0.1)
    return rise


def house(k, m, roof, a, b, c, d, eave, ridge, deep=0.0):
    """A house between its front a-b and its back d-c, its ridge running back from the front's middle."""
    for p, q in ((c, b), (d, c), (a, d)):
        F, h = front(p, q)
        wall(k, m, F, -h, h, 0, eave, 0, 4)
    f, g = ((a[0] + b[0]) / 2, ridge, (a[1] + b[1]) / 2), ((c[0] + d[0]) / 2, ridge, (c[1] + d[1]) / 2)
    n = 5
    for p, q in ((a, d), (b, c)):
        k.grid(roof, [[(mix(p[0], q[0], i / n), eave, mix(p[1], q[1], i / n)) for i in range(n + 1)], [(mix(f[0], g[0], i / n), ridge, mix(f[2], g[2], i / n)) for i in range(n + 1)]], angle=20)
    k.poly(m, (c[0], eave, c[1]), (d[0], eave, d[1]), g)


def flags(k, F, spots, y, cloths):
    for s, m in zip(spots, cloths):
        k.pipe(cloths[0], [F(s, y, 0.2), F(s, y + 1.4, 2.6)], 0.05, 4)
        for j, q in enumerate(m if isinstance(m, tuple) else (m,)):
            w = 1.3 / (len(m) if isinstance(m, tuple) else 1)
            u = -0.65 + w * j
            k.grid(q, [[F(s + u + (w if e else 0), y + 1.35 - 4.4 * t, 2.55 - 0.25 * math.sin(t * 5)) for t in (i / 5 for i in range(6))] for e in (0, 1)], angle=60)


def romer():
    # x east-south-east over the square; from the left as one faces it: Alt-Limpurg, the Roemer, Loewenstein, Frauenstein, Salzhaus.
    k = Kit()
    p = paints()
    pl, red, deep, dark, slate = p["plaster"], p["red"], p["deep"], p["dark"], p["slate"]
    pale, lattice, tiles = mat("fr_pale", 0xC9C6BC, 0.92), mat("fr_lattice", 0xE2DFD6, 0.9), mat("fr_tiles", 0xC4A79A, 0.92)
    white = mat("fr_white", 0xE4E1DA, 0.8)

    def pairs(F, y, h, ss, w=0.55, m=red):
        """Windows in twos and threes in one stone frame."""
        for s, n in ss:
            pane(k, m, dark, F, s, y, w * n, h, 0.24, 0, False)
            for i in range(1, n):
                upright(k, m, F, s - w * n + 2 * w * i, y, y + h, 0.2, 0, 0.16)
            ledge(k, m, F, s - w * n, s + w * n, y + h * 0.62, 0.14, 0.04, 0.12)

    # The middle house: three pointed doors, a long balcony, the emperors between five tall windows, the clock.
    a, b, c, d = (11.5, -15.3), (11.5, 2.3), (-9.5, 13.0), (-10.5, -3.5)
    house(k, pl, slate, a, b, c, d, 14.8, 25.8)
    F, h = front(a, b)
    wall(k, red, F, -h, h, 0, 5.4, 0.05, 3)
    wall(k, pl, F, -h, h, 5.4, 9.2, 0, 3)
    wall(k, red, F, -h + 1.0, h - 1.0, 9.2, 15.6, 0.06, 3)
    wall(k, pl, F, -h, h, 9.2, 14.8, 0, 3)
    stepped(k, pl, deep, F, h, 14.8, 26.9, 8, 1.15)
    for s, w, t in ((5.2, 1.6, 5.4), (-0.2, 1.65, 5.6), (-5.9, 1.25, 5.0)):
        lancet(k, red, p["door"], F, s, 0.1, t, w, 0.14, 0.45, 1, (2.6,), m=deep)
    ledge(k, red, F, -h, h, 0, 0.6, 0, 0.25)
    quoins(k, red, F, -h, 5.6, 14.8, 1, 1.1, 0.7)
    quoins(k, red, F, h, 5.6, 14.8, -1, 1.1, 0.7)
    k.box(deep, (15.4, 0.35, 1.9), (0, 7.7, 0.95), F)
    corbels(k, deep, F, 7.4, 7.7, 1.7, 1.48, 1.3, 0.5)
    for s in spread(-7.7, 7.7, 0.8):
        k.box(deep, (0.16, 1.0, 0.16), (s, 8.05, 1.8), F)
        k.box(red, (0.42, 0.42, 0.1), (s + 0.4 if s < 7 else s, 8.35, 1.8), F)
    ledge(k, deep, F, -7.75, 7.75, 9.05, 0.24, 1.6, 2.02)
    k.grid(deep, [[F(e * 7.65, y, 0), F(e * 7.65, y, 1.9)] for y in (8.0, 9.1) for e in (1,)], angle=20)
    k.grid(deep, [[F(-7.65, y, 0), F(-7.65, y, 1.9)] for y in (8.0, 9.1)], angle=20)
    for s, w, y1 in ((0, 1.05, 15.9), (-3.3, 0.8, 15.1), (3.3, 0.8, 15.1), (-6.6, 0.8, 13.6), (6.6, 0.8, 13.6)):
        pane(k, deep, dark, F, s, 9.4, w, y1 - 9.4, 0.26, 0.06, False)
        for q in (-w / 3, w / 3):
            upright(k, deep, F, s + q, 9.4, y1, 0.08, 0.1, 0.16)
        for y in spread(9.6, y1, 1.3):
            ledge(k, deep, F, s - w, s + w, y, 0.07, 0.1, 0.16)
    for s in (-5.0, -1.75, 1.75, 5.0):
        k.box(deep, (0.7, 0.5, 0.7), (s, 9.9, 0.4), F)
        k.turned(deep, [(0.3, 10.4), (0.34, 11.0), (0.24, 11.7), (0.3, 12.1), (0.12, 12.3)], 7, tuple(F(s, 0, 0.45)))
        k.ball(deep, 0.2, F(s, 12.5, 0.45), segs=7, rings=5)
        k.turned(p["gold"], [(0.42, 13.1), (0.46, 13.5), (0.2, 14.1), (0.12, 14.8), (0.2, 15.0), (0.02, 16.2)], 6, tuple(F(s, 0, 0.35)))
    k.box(deep, (2.8, 2.8, 0.2), (0, 17.6, 0.08), F)
    clockface(k, mat("fr_dial", 0x3C5870, 0.6), p["gold"], p["gold"], F, 19.0, 0.95, 0.2)
    pairs(F, 18.6, 1.1, ((-3.3, 2), (3.3, 2)), 0.3)
    for e in (-1, 1):
        k.poly(p["gold"], *[F(e * 3.3 + q * 0.55, y, 0.12) for q, y in ((-1, 17.9), (1, 17.9), (0.8, 17.0), (0, 16.5), (-0.8, 17.0))])
    pairs(F, 22.0, 1.1, ((0, 2),), 0.35)
    # Its belfry.
    x, z = F(0, 0, -0.9)[0], F(0, 0, -0.9)[2]
    k.box(slate, (2.6, 1.0, 2.6), (x, 26.4, z))
    k.turned(slate, [(1.35, 27.3), (1.5, 27.6), (1.0, 27.9)], 8, (x, 0, z), angle=20)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.box(slate, (0.24, 2.4, 0.24), (x + math.cos(t) * 1.0, 27.8, z + math.sin(t) * 1.0))
    k.turned(dark, [(0.55, 27.8), (0.55, 30.2)], 8, (x, 0, z))
    k.turned(slate, [(1.3, 30.1), (1.45, 30.4), (1.25, 31.0), (0.7, 31.6), (0.3, 31.9), (0.12, 32.6), (0.05, 34.0)], 8, (x, 0, z), angle=30)
    k.ball(p["gold"], 0.2, (x, 34.0, z), segs=6, rings=4)
    # Loewenstein: two broad arched windows, then rows of windows in red stone, a gable in six steps.
    a, b, c, d = (11.4, -25.3), (11.4, -15.4), (-10.5, -3.5), (-13.0, -11.0)
    house(k, pl, slate, a, b, c, d, 14.6, 23.2)
    F, h = front(a, b)
    wall(k, pl, F, -h, h, 0, 14.6, 0, 3)
    wall(k, red, F, -h, h, 0, 1.4, 0.1, 3)
    for s in (-2.45, 2.45):
        k.poly(dark, *[F(s + 1.95 * math.cos(math.pi * i / 10), 2.6 + 1.95 * math.sin(math.pi * i / 10), 0.12) for i in range(11)], F(s - 1.95, 1.3, 0.12), F(s + 1.95, 1.3, 0.12))
        k.grid(red, [[F(s + r * math.cos(math.pi * i / 10), 2.6 + r * math.sin(math.pi * i / 10), 0.2) for i in range(11)] for r in (1.95, 2.4)], angle=20)
        for q in (-1.0, 0, 1.0):
            upright(k, white, F, s + q, 1.3, 4.2 if q else 4.5, 0.09, 0.1, 0.2)
        for y in (2.0, 2.8, 3.6):
            ledge(k, white, F, s - 1.7, s + 1.7, y, 0.08, 0.1, 0.2)
    for y0, y1, n in ((5.4, 9.3, 4), (9.3, 13.2, 5)):
        wall(k, red, F, -h + 0.5, h - 0.5, y0, y1, 0.07, 3)
        ledge(k, deep, F, -h + 0.3, h - 0.3, y0, 0.25, 0, 0.25)
        for s in spread(-h + 0.9, h - 0.9, (2 * h - 1.8) / n):
            pairs(lambda s_, y, q=0.0, F=F: F(s_, y, q + 0.07), y0 + 1.3, 2.1, ((s, 2),), 0.42 if n > 4 else 0.5, deep)
            k.poly(deep, *[F(s + 0.45 * math.cos(t), y0 + 0.72 + 0.32 * math.sin(t), 0.14) for t in (TAU * i / 8 for i in range(8))])
    stepped(k, pl, deep, F, h, 14.6, 24.4, 7, 0.8)
    pairs(F, 14.9, 1.5, ((-2.2, 2), (0, 2), (2.2, 2)), 0.5)
    pairs(F, 18.0, 1.2, ((-1.3, 2), (1.3, 2)), 0.32)
    pairs(F, 20.8, 1.1, ((0, 2),), 0.3)
    # Alt-Limpurg, its front turned a little and its long side to the river: six steps, dark red window stone.
    a, b, c, d = (11.4, 2.4), (15.3, 11.8), (-2.3, 22.3), (-6.7, 15.4)
    house(k, pl, slate, a, b, c, d, 14.6, 24.0)
    F, h = front(a, b)
    wall(k, pl, F, -h, h, 0, 14.6, 0, 3)
    wall(k, red, F, -h, h, 0, 1.0, 0.1, 3)
    wall(k, red, F, -h + 0.6, h - 0.6, 6.0, 9.9, 0.07, 3)
    for s, w in ((-3.0, 1.0), (0.0, 0.85), (2.9, 1.0)):
        lancet(k, red, dark if s < 2 else p["door"], F, s, 0.4 if s > 2 else 1.3, 4.6, w, 0.12, 0.35, 1, (2.6,), m=deep)
    pairs(lambda s, y, q=0.0, F=F: F(s, y, q + 0.08), 7.2, 2.0, ((-2.8, 3), (0.2, 2), (3.0, 3)), 0.42, deep)
    pairs(F, 11.2, 1.7, ((-2.9, 2), (0, 2), (2.9, 2)), 0.45)
    stepped(k, pl, deep, F, h, 14.6, 25.8, 7, 0.8)
    pairs(F, 15.2, 1.6, ((-1.6, 3), (1.6, 3)), 0.36)
    pairs(F, 19.2, 1.2, ((0, 2),), 0.35)
    k.pipe(p["gold"], [F(0, 25.8, -0.3), F(0, 28.0, -0.3)], 0.06, 4)
    G, g = front((-2.3, 22.3), (15.3, 11.8))
    wall(k, red, G, -g, g, 0, 1.0, 0.1, 4)
    for s in spread(-g + 0.8, g - 0.8, 3.1):
        lancet(k, red, dark, G, s, 0.6, 4.4, 1.05, 0.06, 0.35, 1, (), m=deep)
        pairs(G, 7.0, 1.9, ((s, 2),), 0.5)
        pairs(G, 11.0, 1.6, ((s, 2),), 0.45)
    ledge(k, red, G, -g, g, 5.6, 0.3, 0, 0.25)
    ledge(k, deep, G, -g, g, 14.2, 0.45, 0, 0.5)
    quoins(k, red, G, g, 1.0, 14.2, -1, 1.0, 0.7)
    # The two after the war: pale lattices of concrete under sharp plain gables, the old carved ground floor of the corner house.
    for a, b, c, d, m, fill in (((10.5, -32.8), (11.4, -25.3), (-1.5, -17.6), (-4.8, -23.7), pale, pale), ((8.7, -40.3), (10.5, -32.8), (-4.8, -23.7), (-8.9, -30.7), pale, tiles)):
        house(k, m, slate, a, b, c, d, 14.0, 23.0)
        F, h = front(a, b)
        wall(k, red, F, -h, h, 0, 4.4, 0.05, 3)
        wall(k, m, F, -h, h, 4.4, 14.0, 0, 3)
        k.poly(fill, F(-h - 0.1, 14.0, 0.1), F(h + 0.1, 14.0, 0.1), F(0, 23.6, 0.1))
        for s in spread(-h + 0.5, h - 0.5, 2.1):
            pane(k, deep, dark, F, s, 1.2, 0.75, 2.6, 0.2, 0.06)
        sides = [(F, h)]
        if fill is tiles:
            sides.append(front(d, a))
            wall(k, red, sides[1][0], -sides[1][1], sides[1][1], 0, 4.4, 0.05, 4)
            for s in spread(-sides[1][1] + 0.5, sides[1][1] - 0.5, 2.4):
                bowed(k, dark, deep, sides[1][0], s, 0.9, 3.8, 0.8, 0.2, False, 6)
        for G, g in sides:
            ledge(k, deep, G, -g, g, 4.3, 0.35, 0, 0.35)
            for j in range(3):
                y = 5.0 + j * 3.0
                n = round((2 * g - 0.6) / 1.75)
                for s in spread(-g + 0.3, g - 0.3, (2 * g - 0.6) / n):
                    pane(k, lattice, dark, G, s, y + 0.8, 0.62, 1.7, 0.13, 0.03, True, False)
                ledge(k, lattice, G, -g, g, y - 0.15, 0.2, 0, 0.16)
        for s, y in ((-0.7, 15.2), (0.7, 15.2), (-0.7, 17.6), (0.7, 17.6)) if fill is pale else ((-1.6, 15.0), (0, 15.0), (1.6, 15.0), (0, 18.0)):
            pane(k, lattice, dark, F, s, y, 0.3, 1.3, 0.1, 0.1, False, False)
    # The flags over the balcony.
    F, h = front((11.5, -15.3), (11.5, 2.3))
    flags(k, lambda s, y, q=0.0: F(s, y, q + 1.9), (6.6, 3.4, -0.6, -5.0, -7.2), 9.0, (mat("fr_blue", 0x24408E, 0.8), (mat("fr_black", 0x1D1D1F, 0.8), mat("fr_flagred", 0xB3262B, 0.8), mat("fr_flaggold", 0xD9A828, 0.8)), (mat("fr_flagred", 0xB3262B, 0.8), white), (white, mat("fr_blue", 0x24408E, 0.8)), (mat("fr_flagred", 0xB3262B, 0.8), white)))
    # Justice in the middle of the square: her basin, her pillar, no blindfold.
    x, z = 41.7, -11.5
    k.turned(red, [(4.4, 0), (4.4, 0.35), (3.9, 0.35), (3.7, 1.25), (3.9, 1.35), (3.9, 1.55), (3.4, 1.55), (3.3, 1.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(mat("fr_water", 0x4E6E74, 0.12), [(3.4, 1.1), (0.4, 1.12)], 8, (x, 0, z), turn=TAU / 16)
    k.turned(red, [(1.1, 0.8), (1.0, 1.6), (0.75, 1.7), (0.7, 3.6), (1.0, 3.8), (0.95, 4.1), (0.4, 4.15)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    statue(k, p["bronze"], (x, 4.1, z), 2.3, math.pi, triangles=420)
    k.pipe(p["bronze"], [(x - 0.2, 5.7, z + 0.6), (x - 0.4, 7.3, z + 0.9)], 0.05, 4)
    k.pipe(p["bronze"], [(x - 0.3, 5.9, z - 0.5), (x - 0.3, 6.3, z - 1.2)], 0.05, 4)
    k.box(p["bronze"], (1.0, 0.05, 0.05), (x - 0.3, 6.3, z - 1.2))
    for e in (-1, 1):
        k.turned(p["bronze"], [(0.02, 5.6), (0.22, 5.65)], 6, (x - 0.3 + e * 0.48, 0, z - 1.2))
        k.pipe(p["bronze"], [(x - 0.3 + e * 0.48, 5.65, z - 1.2), (x - 0.3 + e * 0.48, 6.3, z - 1.2)], 0.02, 3)
    for i in range(24):
        t = TAU * i / 24
        k.box(p["door"], (0.07, 1.1, 0.07), (x + math.cos(t) * 5.0, 0, z + math.sin(t) * 5.0))
    for y in (0.5, 1.05):
        k.pipe(p["door"], [(x + math.cos(TAU * i / 24) * 5.0, y, z + math.sin(TAU * i / 24) * 5.0) for i in range(25)], 0.04, 3, caps=False)
    return k.node("romer", 6.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ the half-timbered row across the square
def boards(k, t, pl, dark, white, F, s0, s1, y0, y1, n, d=0.0, w=0.34, style=0, foot=0.95, head=0.5):
    """A storey of timber and plaster: beams, posts, a window in every bay, braces under and between them."""
    wall(k, pl, F, s0, s1, y0, y1, d, 3)
    for y, h, e in ((y0, 0.36, 0.2), (y1 - 0.3, 0.3, 0.12)):
        ledge(k, t, F, s0 - 0.05, s1 + 0.05, y, h, d, d + e)
    sill, top = y0 + foot, y1 - head
    for y in (sill - 0.16, top):
        ledge(k, t, F, s0, s1, y, 0.16, d, d + 0.09)
    bay = (s1 - s0) / n
    for i in range(n + 1):
        upright(k, t, F, mix(s0 + w / 2, s1 - w / 2, i / n), y0, y1, w, d, d + 0.1)
    for i in range(n):
        c = s0 + bay * (i + 0.5)
        q = bay * 0.33
        k.poly(dark, *[F(c + a * q, y, d + 0.05) for a, y in ((-1, sill), (1, sill), (1, top), (-1, top))])
        for a in (-1, 0, 1):
            upright(k, white, F, c + a * (q - (0.05 if a else 0)), sill, top, 0.12, d + 0.04, d + 0.1)
        for y in (sill, mix(sill, top, 0.62), top - 0.1):
            ledge(k, white, F, c - q, c + q, y, 0.09, d + 0.04, d + 0.1)
        for a in (-1, 1):
            upright(k, t, F, c + a * (q + 0.1), y0, y1, 0.2, d, d + 0.08)
        a, b = c - bay / 2 + w / 2, c + bay / 2 - w / 2
        if style == 0 or (style == 2 and i % 2):
            strip(k, t, F, (a, y0 + 0.36), (b, sill - 0.16), 0.17, d + 0.07)
            strip(k, t, F, (b, y0 + 0.36), (a, sill - 0.16), 0.17, d + 0.08)
        else:
            for e in (-1, 1):
                k.pipe(t, [F(c + e * bay * 0.42 * math.cos(math.pi / 2 * j / 4), y0 + 0.34 + (sill - y0 - 0.5) * math.sin(math.pi / 2 * j / 4), d + 0.03) for j in range(5)], 0.1, 4, caps=False)


def timber_gable(k, t, pl, dark, white, F, h, y0, top, rows, d, n0):
    """A pointed gable of the same: rows of windows, fewer each floor, under its two rafters."""
    k.poly(pl, F(-h, y0, d), F(h, y0, d), F(0, top, d))
    rise = (top - y0) / (rows + 0.6)
    for j in range(rows):
        y = y0 + j * rise
        w = h * (1 - (y + rise * 0.86 - y0) / (top - y0)) - 0.1
        ledge(k, t, F, -h * (1 - (y - y0) / (top - y0)), h * (1 - (y - y0) / (top - y0)), y, 0.3, d, d + 0.14)
        n = max(1, n0 - j) if w > 0.5 else 0
        for i in range(n):
            c = mix(-w, w, (i + 0.5) / n)
            q = min(0.48, w / n * 0.62)
            k.poly(dark, *[F(c + a * q, b, d + 0.05) for a, b in ((-1, y + rise * 0.36), (1, y + rise * 0.36), (1, y + rise * 0.84), (-1, y + rise * 0.84))])
            for a in (-1, 0, 1):
                upright(k, white, F, c + a * q, y + rise * 0.36, y + rise * 0.84, 0.09, d + 0.04, d + 0.1)
            for a in (-1, 1):
                upright(k, t, F, c + a * (q + 0.13), y, y + rise * 0.9, 0.18, d, d + 0.08)
                strip(k, t, F, (c + a * (q + 0.1), y + 0.3), (c - a * q * 0.2, y + rise * 0.33), 0.13, d + 0.06)
        for e in (-1, 1):
            strip(k, t, F, (e * (w + 0.1), y + 0.3), (e * (w + 0.1) * 0.82, y + rise), 0.18, d + 0.06)
    for e in (-1, 1):
        k.grid(t, [[F(e * (h + 0.35), y0 - 0.2, d + q), F(0, top + 0.25, d + q)] for q in (0, 0.45)] + [[F(e * (h - 0.05), y0 - 0.2, d + 0.45), F(0, top - 0.25, d + 0.45)], [F(e * (h - 0.05), y0 - 0.2, d), F(0, top - 0.25, d)]], angle=20)


def pitched(k, m, x0, x1, z0, z1, y0, y1, along="x"):
    """A roof's two slopes and nothing at their ends: they reach out over a gable that has its own wall."""
    P = (lambda u, y, v: (u, y, v)) if along == "x" else (lambda u, y, v: (v, y, u))
    a0, a1, b0, b1 = (x0, x1, z0, z1) if along == "x" else (z0, z1, x0, x1)
    c = (b0 + b1) / 2
    n = max(1, round((a1 - a0) / 3))
    k.grid(m, [[P(mix(a0, a1, i / n), y, b) for i in range(n + 1)] for y, b in ((y0, b0), (y1, c), (y0, b1))], angle=20)


def ostzeile():
    # x west over the square, z north; from the left as one faces them: the Great Angel with its turret, the Golden Griffin,
    # the Wild Man, the small Dachsberg, the great and the small Laubenberg.
    k = Kit()
    p = paints()
    dark, slate, red = p["dark"], p["slate"], p["red"]
    white, stone = mat("os_white", 0xE6E1D6, 0.85), mat("os_stone", 0xA8705F, 0.94)
    rust, oak, umber, grey = mat("os_rust", 0x8E4A33, 0.9), mat("os_oak", 0x8A5A36, 0.9), mat("os_umber", 0x6B4A38, 0.9), mat("os_grey", 0x77716A, 0.9)
    cream, chalk, straw = mat("os_cream", 0xE7DCC6, 0.94), mat("os_chalk", 0xD9DCDA, 0.93), mat("os_straw", 0xD9C48E, 0.94)
    X, B = -12.7, -21.2

    def shell(z0, z1, eave, m):
        for a, b in (((B, z0), (X, z0)), ((X, z1), (B, z1)), ((B, z1), (B, z0))):
            l = math.dist(a, b)
            F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)
            wall(k, m, F, -l / 2, l / 2, 0, eave, 0, 4)
        return facing(X, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2

    def ground(F, h, y1, m, n, w=0.8, round_=True):
        wall(k, m, F, -h, h, 0, y1, 0, 3)
        for s in spread(-h + 0.3, h - 0.3, (2 * h - 0.6) / n):
            (bowed if round_ else light)(*((k, dark, red, F, s, 0.4, y1 - 0.5, w, 0.24, True, 7) if round_ else (k, red, F, s, 0.4, y1 - 0.7, w, 0.14, dark, red, 0.2)))

    # The small Dachsberg: three storeys of red timber, each out over the one below, and a gable four floors high.
    F, h = shell(-12.0, -2.8, 12.6, cream)
    ground(F, h, 3.6, stone, 4, 0.85)
    for j in range(3):
        boards(k, rust, cream, dark, white, F, -h, h, 3.6 + j * 3.0, 6.6 + j * 3.0, 5, 0.25 * (j + 1), 0.34, j % 2)
    timber_gable(k, rust, cream, dark, white, F, h, 12.6, 22.6, 4, 0.95, 4)
    pitched(k, slate, B - 0.2, X + 1.5, -12.4, -2.4, 12.5, 22.8)
    k.poly(cream, (B, 12.5, -12.0), (B, 12.5, -2.8), (B, 22.4, -7.4))
    k.pipe(p["gold"], [F(0, 22.7, 1.0), F(0, 24.4, 1.0)], 0.06, 4)
    k.ball(p["gold"], 0.2, F(0, 23.4, 1.0), segs=6, rings=4)
    # The Great Angel on the corner: brown timber on two sides, a round bay with a pointed cap out of its roof.
    F, h = shell(8.8, 15.8, 14.0, cream)
    N = facing((X + B) / 2, 15.8, 0, 1)
    ground(F, h, 3.8, stone, 3)
    wall(k, stone, N, -4.2, 4.2, 0, 3.8, 0.02, 3)
    for j in range(3):
        d = 0.22 * (j + 1)
        boards(k, oak, cream, dark, white, F, -h, h + d, 3.8 + j * 3.4, 7.2 + j * 3.4, 4, d, 0.3, 1 - j % 2)
        boards(k, oak, cream, dark, white, N, -4.2 - d, 4.2, 3.8 + j * 3.4, 7.2 + j * 3.4, 5, d, 0.3, 1 - j % 2)
    slated(k, slate, B - 0.3, X + 1.2, 8.5, 16.9, 13.9, 21.4, 1.6, "z")
    c = F(0.2, 0, 0.6)
    k.turned(oak, [(0.3, 9.0), (1.5, 10.4), (1.55, 10.7)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
    for y in (10.7, 13.6):
        k.turned(cream, [(1.45, y), (1.45, y + 2.9)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
        k.turned(oak, [(1.45, y), (1.62, y + 0.05), (1.62, y + 0.35), (1.45, y + 0.4)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
        for i in range(8):
            t = TAU * i / 8
            if math.cos(t) > -0.5:
                G = facing(c[0] + 1.34 * math.cos(t), c[2] + 1.34 * math.sin(t), math.cos(t), math.sin(t))
                k.poly(dark, *[G(a * 0.36, b, 0.04) for a, b in ((-1, y + 1.0), (1, y + 1.0), (1, y + 2.4), (-1, y + 2.4))])
                for a in (-1, 0, 1):
                    upright(k, oak if a else white, G, a * 0.44, y + 0.4, y + 2.8, 0.14 if a else 0.08, 0, 0.09)
    k.turned(slate, [(1.8, 16.4), (1.35, 17.2), (1.0, 19.0), (0.45, 22.0), (0.05, 24.6)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
    k.ball(p["gold"], 0.16, (c[0], 24.7, c[2]), segs=6, rings=4)
    for s in (-2.3, 2.7):
        for y in (15.6, 18.0):
            G = facing(X + 1.0 - (y - 13.9) * 0.62, 12.3 + s, 1, 0)
            k.box(slate, (0.9, 0.9, 1.6), (0, y - 0.2, -0.5), G)
            k.poly(dark, *[G(a * 0.3, y + b, 0.33) for a, b in ((-1, 0), (1, 0), (1, 0.55), (-1, 0.55))])
            k.poly(slate, G(-0.6, y + 0.7, 0.4), G(0.6, y + 0.7, 0.4), G(0, y + 1.5, -0.3))
    # The Golden Griffin: narrow, pale, slate-hung, a small pediment for a gable.
    F, h = shell(4.6, 8.8, 14.0, chalk)
    ground(F, h, 3.6, stone, 2, 0.8, False)
    wall(k, chalk, F, -h, h, 3.6, 14.0, 0.15, 3)
    for j in range(4):
        ledge(k, white, F, -h, h, 3.5 + j * 2.7, 0.3, 0, 0.4)
        for s in (-1.2, 0, 1.2):
            pane(k, white, dark, F, s, 4.6 + j * 2.7, 0.42, 1.5, 0.12, 0.15)
    slated(k, slate, B, X + 0.1, 4.5, 8.9, 14.0, 19.4)
    k.grid(slate, [[F(s, y, d) for s, y, d in ((-h, 14.0, 0.15), (-1.6, 15.2, 0.15), (-1.5, 18.0, 0.15))], [F(s, y, d) for s, y, d in ((h, 14.0, 0.15), (1.6, 15.2, 0.15), (1.5, 18.0, 0.15))]], angle=20)
    for s in (-0.6, 0.6):
        pane(k, white, dark, F, s, 15.0, 0.36, 1.5, 0.12, 0.2)
    k.poly(white, F(-1.9, 17.8, 0.4), F(1.9, 17.8, 0.4), F(0, 19.6, 0.4))
    ledge(k, white, F, -1.9, 1.9, 17.6, 0.3, 0, 0.5)
    # The Wild Man: yellow plaster, plain rows, a slate mansard with four round-headed dormers.
    F, h = shell(-2.8, 4.6, 13.6, straw)
    ground(F, h, 3.8, stone, 4, 0.72, False)
    wall(k, straw, F, -h, h, 3.8, 13.6, 0.12, 3)
    for j in range(3):
        ledge(k, stone, F, -h, h, 3.7 + j * 3.2, 0.24, 0, 0.35)
        for s in spread(-h + 0.4, h - 0.4, 1.65):
            pane(k, stone, dark, F, s, 4.9 + j * 3.2, 0.5, 1.75, 0.14, 0.12)
    ledge(k, stone, F, -h, h, 13.2, 0.5, 0, 0.7)
    k.grid(slate, [[(x, y, z) for z in (-2.9, 4.7)] for x, y in ((X + 0.7, 13.7), (X - 0.9, 17.4), (-17, 20.0), (B - 0.2, 13.7))], angle=20)
    for z in (-2.85, 4.65):
        k.poly(straw, (X + 0.6, 13.6, z), (X - 0.9, 17.4, z), (-17, 19.9, z), (B, 13.6, z))
    for s in spread(-h + 0.5, h - 0.5, 1.62):
        k.box(slate, (1.15, 1.7, 1.6), (s, 14.3, -0.25), F)
        bowed(k, dark, white, F, s, 14.6, 16.2, 0.38, 0.13, True, 6) if False else pane(k, white, dark, lambda a, b, c=0.0, F=F: F(a, b, c + 0.55), s, 14.6, 0.36, 1.2, 0.12)
        k.pipe(white, [F(s + 0.62 * math.cos(math.pi * i / 6), 15.95 + 0.5 * math.sin(math.pi * i / 6), 0.55) for i in range(7)], 0.09, 4, caps=False)
    # The great Laubenberg, a narrow one, and the small one with a red gable; both set back a little.
    F, h = shell(-17.0, -12.0, 12.2, cream)
    ground(F, h, 3.4, stone, 2, 0.95)
    for j in range(3):
        boards(k, grey, white, dark, white, F, -h, h, 3.4 + j * 2.9, 6.3 + j * 2.9, 3, 0.16 * (j + 1), 0.28, 2)
    timber_gable(k, grey, white, dark, white, F, h, 12.1, 18.4, 2, 0.6, 2)
    pitched(k, slate, B, X + 1.0, -17.2, -11.8, 12.0, 18.6)
    F, h = shell(-24.6, -17.0, 13.2, cream)
    S = facing((X + B) / 2, -24.6, 0, -1)
    ground(F, h, 3.6, stone, 3, 0.95)
    wall(k, stone, S, -4.2, 4.2, 0, 3.6, 0.02, 3)
    for j in range(3):
        d = 0.2 * (j + 1)
        boards(k, rust if j else umber, cream, dark, white, F, -h - d, h, 3.6 + j * 3.2, 6.8 + j * 3.2, 4, d, 0.32, 2 - j)
        boards(k, rust if j else umber, cream, dark, white, S, -4.2, 4.2 + d, 3.6 + j * 3.2, 6.8 + j * 3.2, 4, d, 0.32, 2 - j)
    timber_gable(k, rust, cream, dark, white, F, h, 13.1, 21.6, 3, 0.8, 3)
    timber_gable(k, rust, cream, dark, white, S, 4.2, 13.1, 21.0, 3, 0.7, 3)
    pitched(k, slate, B, X + 1.3, -25.2, -16.8, 13.0, 21.8)
    pitched(k, slate, B - 0.2, X + 0.3, -25.9, -20.8, 13.0, 21.4, "z")
    k.poly(cream, (B, 13.0, -24.6), (B, 13.0, -17.0), (B, 21.6, -20.8))
    k.pipe(p["gold"], [(-17, 21.6, -21), (-17, 24.0, -21)], 0.06, 4)
    k.bent({}, lambda x, y, z: (x + 17, y, z))  # (Its own middle for an anchor.)
    return k.node("ostzeile", 6.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ St Nicholas on the square
def nikolai():
    # x east. A small hall with a gallery round its roof, turrets at its corners; the slim tower by the choir.
    k = Kit()
    p = paints()
    pl, red, dark, slate = p["plaster"], p["red"], p["dark"], p["slate"]
    green = mat("nk_green", 0x6FA48C, 0.6, 0.2)
    cube(k, pl, -11, 7.5, -8.4, 8.2, 0, 14.4, 3.5, False)
    k.poly(slate, (-11, 14.3, -8.4), (7.5, 14.3, -8.4), (7.5, 14.3, 8.2), (-11, 14.3, 8.2))
    for name, F, h in onto(-11, 7.5, -8.4, 8.2):
        wall(k, red, F, -h - 0.15, h + 0.15, 0, 1.5, 0.15, 4)
        ledge(k, red, F, -h - 0.15, h + 0.15, 1.4, 0.3, 0, 0.35)
        ledge(k, red, F, -h - 0.2, h + 0.2, 13.7, 0.45, 0, 0.4)
        for e in (-1, 1):
            quoins(k, red, F, e * h, 1.6, 13.7, -e, 1.0, 0.62)
        if name == "E":
            continue
        wall(k, red, F, -h - 0.3, h + 0.3, 14.1, 14.7, 0.5, 4)
        gallery(k, red, slate, F, h + 0.3, 14.7, 1.7, 1.25, 0.5, 0.24)
        ledge(k, red, F, -h - 0.3, h + 0.3, 16.35, 0.25, 0, 0.7)
        corbels(k, red, F, h + 0.2, 14.15, 0.5, 1.2, 0.6, 0.35)
        for s in ((-5.6, 0, 5.6) if name != "W" else (-5.0, 5.0)):
            lancet(k, red, dark, F, s, 4.6, 11.8, 0.95, 0.06, 0.4, 1, (), m=red)
        for s in ((-2.8, 2.8) if name != "W" else ()):
            k.box(red, (0.9, 9.4, 1.1), (s, 0, 0.5), F)
            k.box(slate, (0.95, 1.4, 1.1), (s, 9.4, 0.5), F, 0.2)
        if name != "N":
            s = 0
            lancet(k, red, p["door"], F, s, 0.2, 4.9, 1.15, 0.2, 0.5, 1, (2.9,), m=red)
            lancet(k, red, dark, F, s, 6.0, 11.8, 0.95, 0.06, 0.4, 1, (), m=red)
    slated(k, slate, -10.4, 7.6, -7.8, 7.6, 14.5, 25.6, 5.2)
    for x, z in ((-11, -8.4), (-11, 8.2), (7.5, 8.2)):
        k.turned(red, [(0.5, 11.6), (1.15, 13.6), (1.15, 17.6), (1.35, 17.8), (1.35, 18.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(slate, [(1.4, 18.1), (0.9, 19.6), (0.06, 23.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            t = TAU * i / 8
            G = facing(x + 1.07 * math.cos(t), z + 1.07 * math.sin(t), math.cos(t), math.sin(t))
            k.poly(dark, *[G(a * 0.2, b, 0.02) for a, b in ((-1, 15.6), (1, 15.6), (1, 17.0), (-1, 17.0))])
    # The choir.
    ring = [(7.5, -1.6), (12.4, -1.6), (14.8, 0.2), (14.8, 2.9), (12.4, 4.9), (7.5, 4.9)]
    for a, b in zip(ring, ring[1:]):
        l = math.dist(a, b)
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)
        wall(k, pl, F, -l / 2, l / 2, 0, 11.4, 0, 3)
        ledge(k, red, F, -l / 2, l / 2, 11.0, 0.5, 0, 0.35)
        wall(k, red, F, -l / 2, l / 2, 0, 1.4, 0.12, 3)
        lancet(k, red, dark, F, 0, 3.6, 9.6, min(0.75, l * 0.24), 0.06, 0.32, 1, (), m=red)
        k.poly(slate, F(-l / 2, 11.4, 0.3), F(l / 2, 11.4, 0.3), (8.2, 17.0, 1.65))
        k.box(red, (0.7, 10.6, 0.8), (l / 2, 0, 0.2), F)
    # The tower: square to the roof, then eight-sided and red, a gallery, and its green needle.
    cube(k, pl, 8.1, 13.1, -7.5, -1.8, 0, 17.0, 3)
    for _, F, h in onto(8.1, 13.1, -7.5, -1.8):
        for e in (-1, 1):
            quoins(k, red, F, e * h, 0, 16.6, -e, 0.9, 0.62)
        ledge(k, red, F, -h - 0.15, h + 0.15, 16.6, 0.5, 0, 0.3)
        lancet(k, red, dark, F, 0, 10.4, 13.6, 0.45, 0.06, 0.28, 0)
        lancet(k, red, dark, F, 0, 4.4, 7.0, 0.4, 0.06, 0.28, 0)
    c, r = (10.6, -4.65), 2.75
    k.turned(red, [(r, 17.0), (r, 22.0), (r, 27.0)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
    for y in (17.0, 21.8, 26.6):
        k.turned(red, [(r, y), (r + 0.3, y + 0.1), (r + 0.3, y + 0.5), (r, y + 0.6)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * i / 8
        q = r * math.cos(TAU / 16)
        G = facing(c[0] + q * math.cos(t), c[1] + q * math.sin(t), math.cos(t), math.sin(t))
        for y0, y1 in ((17.9, 21.3), (22.8, 26.2)):
            lancet(k, pl, dark, G, 0, y0, y1, 0.5, 0.05, 0.16, 1)
        gable(k, red, G, 0, 27.2, 1.05, 1.9, 0.3)
    rows = [[(c[0] + math.cos(TAU * (i + 0.5) / 8) * (r + 0.55), y, c[1] + math.sin(TAU * (i + 0.5) / 8) * (r + 0.55)) for i in range(8)] for y in (26.9, 28.1)]
    k.grid(red, rows, True, 20)
    k.turned(green, [(2.5, 27.6), (1.9, 31.5), (1.0, 39.0), (0.08, 47.2)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
    k.ball(p["gold"], 0.32, (c[0], 47.4, c[1]), segs=8, rings=5)
    k.pipe(p["gold"], [(c[0], 47.2, c[1]), (c[0], 49.4, c[1])], 0.06, 4)
    return k.node("nikolai-frankfurt", 5.0, 0.42, 16)


# ------------------------------------------------------------------------ St Bartholomew's, the emperors' church
def dom():
    # x east; the great tower at its west end, a short wide hall, long arms, a lower choir.
    k = Kit()
    stone, trim, dark, slate, gold = mat("fd_stone", 0x8A5042, 0.94), mat("fd_trim", 0x9C6452, 0.93), mat("fd_dark", 0x262427, 0.5), mat("fd_slate", 0x3F454D, 0.75), mat("fd_gold", 0xC79A3C, 0.4, 0.8)
    pale = mat("fd_pale", 0xA97866, 0.94)

    def block(x0, x1, z0, z1, eave, names, bays, y0=5.4, y1=None, half=1.15, ends=()):
        for name, F, h in onto(x0, x1, z0, z1):
            if name not in names:
                continue
            wall(k, pale, F, -h, h, 0, eave, 0, 4)
            ledge(k, trim, F, -h, h, 0, 1.4, 0, 0.3)
            ledge(k, trim, F, -h, h, eave - 0.6, 0.7, 0, 0.5)
            n = max(1, round(2 * h / bays))
            for s in spread(-h, h, 2 * h / n):
                lancet(k, trim, dark, F, s, y0, y1 or eave - 2.6, half, 0.06, 0.4, 2, (), m=trim)
            for i in range(n + 1):
                s = mix(-h + 0.5, h - 0.5, i / n)
                k.box(stone, (1.0, eave * 0.55, 1.9), (s, 0, 0.9), F)
                k.box(stone, (0.95, eave * 0.32, 1.2), (s, eave * 0.55, 0.55), F)
                k.box(slate, (1.0, 1.0, 1.2), (s, eave * 0.87, 0.55), F, 0.25)

    # The hall and its arms, each arm's end a tall gable with one great window.
    block(-22.5, -7.5, -14.2, 16.5, 23.2, "NSW", 5.0)
    block(-8.6, 12.4, -31.8, 30.6, 23.2, "NSEW", 6.6, half=1.35)
    slated(k, slate, -24, 13, -11, 11, 23.0, 37.5)
    slated(k, slate, -9.0, 12.8, -31.8, 30.6, 23.0, 37.5, 0, "z")
    k.poly(slate, (-22.5, 23.1, -14.2), (-8, 23.1, -14.2), (-8, 27, -9), (-22.5, 27, -9))
    k.poly(slate, (-22.5, 23.1, 16.5), (-8, 23.1, 16.5), (-8, 27, 9), (-22.5, 27, 9))
    for name, F, h in onto(-8.6, 12.4, -31.8, 30.6):
        if name in "NS":
            k.poly(pale, F(-h, 23.0, 0.02), F(h, 23.0, 0.02), F(0, 38.0, 0.02))
            for e in (-1, 1):
                k.grid(trim, [[F(e * (h + 0.3), 22.9, d), F(0, 38.4, d)] for d in (0, 0.5)] + [[F(e * (h - 0.5), 22.9, 0.5), F(0, 37.6, 0.5)]], angle=20)
                crocket(k, trim, *F(e * h, 22.0, 0.4), 0.7, 9.0, 3)
            lancet(k, trim, dark, F, 0, 6.0, 26.5, 3.0, 0.1, 0.6, 4, (14.0,), m=trim)
            lancet(k, trim, stone, F, 0, 0.3, 5.2, 1.7, 0.2, 0.8, 1, (), m=trim)
            for s in (-3.0, 0, 3.0):
                lancet(k, trim, dark, F, s, 28.2, 31.0 + (1.6 if s == 0 else 0), 0.7, 0.08, 0.25, 1)
            crocket(k, trim, *F(0, 37.6, 0.2), 0.45, 4.5, 3)
    # The choir and its five-sided end.
    ring = [(12.4, -12.2), (27, -12.2), (33.6, -8.6), (37.4, -3.0), (37.4, 3.0), (33.6, 8.2), (27, 11.6), (12.4, 11.6)]
    for a, b in zip(ring, ring[1:]):
        l = math.dist(a, b)
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)
        wall(k, pale, F, -l / 2, l / 2, 0, 19.6, 0, 4)
        ledge(k, trim, F, -l / 2, l / 2, 19.0, 0.7, 0, 0.45)
        for s in spread(-l / 2, l / 2, 5.0 if l > 10 else l):
            lancet(k, trim, dark, F, s, 5.0, 17.2, 1.15, 0.06, 0.4, 2, (), m=trim)
        for s in ((-l / 6, l / 6, l / 2) if l > 10 else (l / 2,)):
            k.box(stone, (1.0, 11, 1.9), (s, 0, 0.6), F)
            k.box(stone, (0.95, 6.4, 1.1), (s, 11, 0.4), F)
            crocket(k, trim, *F(s, 17.4, 0.5), 0.42, 4.6, 2)
    r = [(x, 19.6, z) for x, z in ring]
    k.poly(slate, r[0], r[1], (26, 32.5, -0.3), (12.4, 32.5, -0.3))
    k.poly(slate, r[6], r[7], (12.4, 32.5, -0.3), (26, 32.5, -0.3))
    for a, b in zip(r[1:6], r[2:7]):
        k.poly(slate, a, b, (26, 32.5, -0.3))
    # The lead fleche over the crossing, a stair turret by the choir.
    k.turned(slate, [(1.3, 35.6), (1.2, 40.0), (1.6, 40.3), (0.9, 41.6), (0.06, 53.5)], 8, (2, 0, 0), angle=20)
    k.turned(stone, [(1.5, 0), (1.5, 24.5), (1.8, 24.8)], 8, (13.4, 0, -14.0), angle=20)
    k.turned(slate, [(1.8, 24.8), (0.05, 33.5)], 8, (13.4, 0, -14.0), angle=20)
    for x, z in ((-20, 0), (20, -0.3)):
        k.pipe(gold, [(x, 32.3 if x > 0 else 37.4, z), (x, 35.2 if x > 0 else 40, z)], 0.08, 4)
    # The west tower. Two square storeys, their corners all buttress and pinnacle.
    cx, cz, h = -30.6, -1.2, 7.6
    lit = stone
    cube(k, lit, cx - h, cx + h, cz - h, cz + h, 0, 41.0, 4)
    for name, F, q in onto(cx - h, cx + h, cz - h, cz + h):
        for y, t, d in ((0, 1.6, 0.5), (20.6, 0.9, 0.7), (40.2, 0.9, 0.9)):
            ledge(k, trim, F, -h - 0.4, h + 0.4, y, t, 0, d)
        if name != "E":
            lancet(k, trim, dark, F, 0, 1.0 if name == "N" else 8.0, 18.6, 2.5, 0.1, 0.7, 3, (9.0,) if name == "N" else (), m=trim)
        for s in (-2.9, 2.9):
            lancet(k, trim, dark, F, s, 24.0, 37.2, 1.35, 0.1, 0.5, 1, (30.0,), m=trim)
        gable(k, trim, F, -2.9, 37.0, 2.2, 3.4, 0.5)
        gable(k, trim, F, 2.9, 37.0, 2.2, 3.4, 0.5)
        for e in (-1, 1):
            for s, d, w, top in ((e * (h - 0.8), 1.0, 1.7, 38.0), (e * (h - 0.8), 1.8, 1.4, 20.0)):
                k.box(lit, (w, top, 2 * d), (s, 0, d * 0.5), F)
            for y in spread(4, 38, 4.2):
                k.poly(trim, *[F(e * (h - 0.8) + a * 0.45, y + b, 2.02 if y < 38 else 1.6) for a, b in ((-1, -1.4), (1, -1.4), (1, 0.8), (0, 1.6), (-1, 0.8))])
            crocket(k, trim, *F(e * (h - 0.8), 20.0, 2.0), 0.75, 11.0, 4)
        n = 9
        gallery(k, trim, dark, F, h + 0.5, 41.0, 1.6, 1.3, 0.9, 0.24)
    for a in (-1, 1):
        for b in (-1, 1):
            crocket(k, trim, cx + a * (h + 0.1), 38.0, cz + b * (h + 0.1), 1.25, 28.0, 7, 8, TAU / 16)
    # The eight-sided storey, a tall window and a gable on every face, a pinnacle at every corner.
    R = 6.9
    k.turned(lit, [(R, 41.0), (R, 50.0), (R, 59.0), (R, 68.0)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * i / 8
        q = R * math.cos(TAU / 16)
        F = facing(cx + q * math.cos(t), cz + q * math.sin(t), math.cos(t), math.sin(t))
        lancet(k, trim, dark, F, 0, 43.4, 62.0, 1.35, 0.08, 0.5, 1, (49.0, 55.0), m=trim)
        gable(k, trim, F, 0, 61.6, 2.5, 6.0, 0.7)
        crocket(k, trim, *F(0, 66.6, 0.4), 0.36, 4.4, 2)
        ledge(k, trim, F, -2.7, 2.7, 67.2, 0.9, 0, 0.6)
        if i % 2 == 0:
            clockface(k, mat("fd_dial", 0xB9A98C, 0.7), gold, gold, F, 59.0, 1.25, 0.45)
        t += TAU / 16
        x, z = cx + (R + 0.1) * math.cos(t), cz + (R + 0.1) * math.sin(t)
        k.turned(trim, [(0.85, 41.0), (0.8, 62.0)], 4, (x, 0, z), turn=t + TAU / 8, angle=20)
        crocket(k, trim, x, 62.0, z, 0.72, 13.0, 5, 4, t + TAU / 8)
    # The ribbed dome, and the open lantern with its spire on top of that.
    dome = [(6.3, 67.6), (5.9, 70.0), (4.9, 72.4), (3.4, 74.4), (2.3, 75.4)]
    k.turned(lit, dome, 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.pipe(trim, [(cx + (r + 0.1) * math.cos(t), y + 0.1, cz + (r + 0.1) * math.sin(t)) for r, y in dome], 0.24, 4, caps=False)
        for r, y in dome[:4]:
            k.ball(trim, 0.34, (cx + (r + 0.35) * math.cos(t), y + 0.5, cz + (r + 0.35) * math.sin(t)), segs=5, rings=4)
        x, z = cx + 2.0 * math.cos(t), cz + 2.0 * math.sin(t)
        k.box(trim, (0.42, 7.4, 0.42), (x, 75.2, z))
        crocket(k, trim, x * 1.0, 82.0, z, 0.26, 3.8, 1)
    k.turned(dark, [(1.2, 75.2), (1.2, 82.2)], 8, (cx, 0, cz))
    k.turned(trim, [(2.5, 75.0), (2.5, 75.7), (1.9, 75.8)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    k.turned(trim, [(2.2, 82.0), (2.2, 82.5), (1.5, 82.9), (0.85, 87.0), (0.3, 92.4), (0.45, 92.8), (0.05, 93.4)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    k.pipe(gold, [(cx, 93.2, cz), (cx, 95.4, cz)], 0.08, 4)
    k.box(gold, (0.09, 0.09, 1.0), (cx, 94.5, cz))
    return k.node("dom-frankfurt", 7.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ St Paul's
def paulskirche():
    # x south, to the square, its tower that way; behind that the oval hall, a stair at each far shoulder.
    k = Kit()
    red, trim, dark, bar, roof, green = mat("pk_red", 0x9A5B4B, 0.94), mat("pk_trim", 0xA96B59, 0.93), mat("pk_dark", 0x39434B, 0.35), mat("pk_bar", 0xD9D6CF, 0.8), mat("pk_roof", 0x565C62, 0.7), mat("pk_green", 0x7FA896, 0.6, 0.2)
    gold = mat("fr_gold", 0xC79A3C, 0.4, 0.8)
    A, B, n = 16.4, 20.0, 48

    def win(F, s, y0, y1, w):
        bowed(k, dark, trim, F, s, y0, y1, w, 0.3, False, 8)
        for q in (-w / 3, w / 3):
            upright(k, bar, F, s + q, y0, y1 - w * 0.35, 0.09, 0.05, 0.12)
        for y in spread(y0, y1 - w, 1.0):
            ledge(k, bar, F, s - w, s + w, y, 0.08, 0.05, 0.12)

    k.turned(red, [(1, 0), (1, 5), (1, 10), (1, 15), (1, 20), (1, 25.6)], n, (0, 0, 0), (A, B), angle=30)
    for y, t, d in ((0, 1.8, 0.4), (14.6, 0.7, 0.35), (24.2, 0.5, 0.3), (25.2, 1.0, 1.0)):
        k.grid(trim, [[((A + e) * math.cos(TAU * i / n), q, (B + e) * math.sin(TAU * i / n)) for i in range(n)] for e, q in ((0, y), (d, y + 0.1), (d, y + t), (-0.2, y + t + 0.05))], True, 20)
    k.turned(roof, [(1.0, 26.2), (0.62, 28.4), (0.26, 29.8)], n, (0, 0, 0), (A, B), angle=30)
    k.turned(bar, [(0.26, 29.7), (0.26, 30.6), (0.02, 31.4)], 24, (0, 0, 0), (A, B), angle=20)
    for i in range(18):
        t = TAU * (i + 0.5) / 18
        x, z = A * math.cos(t), B * math.sin(t)
        if x > 13.5 and abs(z) < 6.4:
            continue
        l = math.hypot(math.cos(t) / A, math.sin(t) / B)
        F = facing(x * 0.996, z * 0.996, math.cos(t) / A / l, math.sin(t) / B / l)
        win(F, 0, 4.0, 12.8, 1.15)
        win(F, 0, 17.0, 22.4, 1.15)
    # The two stairs.
    for e in (-1, 1):
        c, a = (-14.6, e * 15.2), math.atan2(e * 15.2, -14.6)
        for q in range(4):
            t = a + q * math.pi / 2
            if q == 2:
                continue
            h, o = (4.9, 4.8) if q == 0 else (5.0, 4.9)
            F = facing(c[0] + o * math.cos(t), c[1] + o * math.sin(t), math.cos(t), math.sin(t))
            wall(k, red, F, -h, h, 0, 25.6, 0, 4)
            for y, w, d in ((0, 1.8, 0.35), (14.6, 0.7, 0.3), (25.0, 0.9, 0.7)):
                ledge(k, trim, F, -h - d, h + d, y, w, 0, d)
            for s in ((-2.2, 2.2) if q == 0 else (1.6 if q == 1 else -1.6,)):
                win(F, s, 4.0, 11.0, 0.85)
                win(F, s, 17.0, 21.8, 0.85)
        o = 5.0
        P = lambda u, v: (c[0] + u * math.cos(a) - v * math.sin(a), 25.8, c[1] + u * math.sin(a) + v * math.cos(a))  # noqa: E731
        k.poly(roof, P(-o, -o), P(o, -o), P(o, o), P(-o, o))
    # The tower.
    for h, y0, y1 in ((5.5, 0, 26.0), (4.95, 26.0, 38.6), (4.3, 38.6, 46.4)):
        cube(k, red, 21.1 - h, 21.1 + h, 0.05 - h, 0.05 + h, y0, y1, 3.5)
    for name, F, q in onto(15.6, 26.6, -5.45, 5.55):
        G = lambda d, F=F: (lambda s, y, e=0.0: F(s, y, e - d))  # noqa: E731
        for y, t, d, i in ((0, 2.0, 0.4, 0), (14.6, 0.6, 0.3, 0), (24.8, 0.5, 0.3, 0), (25.6, 1.0, 0.8, 0), (37.4, 0.4, 0.25, 0.55), (38.2, 1.1, 1.2, 0.55), (45.8, 0.9, 0.9, 1.2)):
            h = 5.5 - i
            ledge(k, trim, G(i), -h - d, h + d, y, t, 0, d)
        for j in range(1, 24):
            ledge(k, trim, F, -5.5, 5.5, 2.0 + j * 1.0, 0.07, 0, 0.05)
        for i, h, y0, y1 in ((0.55, 4.95, 26.8, 37.4), (1.2, 4.3, 39.4, 45.8)):
            for e in (-1, 1):
                upright(k, trim, G(i), e * (h - 0.6), y0, y1, 1.1, 0, 0.2)
        if name != "W":
            win(F, 0, 16.4 if name == "E" else 5.0, 22.6 if name == "E" else 13.0, 1.4)
            if name != "E":
                win(F, 0, 17.0, 22.4, 1.2)
        win(G(0.55), 0, 28.6, 35.4, 1.3)
        bowed(k, mat("pk_louvre", 0x33302E, 0.8), trim, G(1.2), 0, 39.9, 44.9, 1.35, 0.3, False, 8)
        rail(k, trim, G(1.2), -4.8, 4.8, 46.7, 1.2, 0.5, 0.8)
        if name == "E":
            bowed(k, dark, trim, F, 0, 0.3, 6.6, 1.35, 0.35, True, 8)
            for e in (-1, 1):
                k.box(trim, (0.9, 8.0, 0.7), (e * 2.3, 0, 0.35), F)
                k.box(mat("fr_bronze", 0x46604F, 0.6, 0.4), (1.7, 3.0, 0.16), (e * 4.1, 2.6, 0.06), F)
            k.box(trim, (6.2, 1.0, 1.0), (0, 8.0, 0.5), F)
            gable(k, trim, F, 0, 9.0, 3.4, 1.8, 1.1)
            for s in (-3, -1, 1, 3):
                k.box(trim, (3.0, 0.18, 3.0 + abs(s) * 0), (0, 0.0, 1.6), F) if s == 1 else None
    # The round lantern.
    x, z = 21.1, 0.05
    k.turned(trim, [(3.5, 46.4), (3.5, 48.0), (3.2, 48.1)], 20, (x, 0, z), angle=20)
    k.turned(mat("pk_shade", 0x5D3A32, 0.95), [(1.7, 48.0), (1.7, 52.6)], 12, (x, 0, z))
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        F = facing(x + 2.75 * math.cos(t), z + 2.75 * math.sin(t), math.cos(t), math.sin(t))
        k.box(red, (0.95, 4.6, 0.8), (0, 48.0, 0), F)
        F = facing(x + 2.95 * math.cos(t + TAU / 16) * 0.97, z + 2.95 * math.sin(t + TAU / 16) * 0.97, math.cos(t + TAU / 16), math.sin(t + TAU / 16))
        k.grid(red, [[F(0.75 * math.cos(math.pi * j / 6), 51.2 + 0.75 * math.sin(math.pi * j / 6), 0) for j in range(7)], [F(0.75 * math.cos(math.pi * j / 6), 52.6, 0) for j in range(7)]], angle=20)
    k.turned(trim, [(3.1, 52.4), (3.6, 52.7), (3.6, 53.2), (3.1, 53.4)], 20, (x, 0, z), angle=20)
    k.turned(green, [(3.2, 53.3), (2.9, 54.6), (1.9, 55.8), (0.7, 56.3), (0.4, 56.6), (0.3, 57.2)], 20, (x, 0, z), angle=35)
    k.ball(gold, 0.42, (x, 57.4, z), segs=8, rings=6)
    k.pipe(gold, [(x, 57.4, z), (x, 60.0, z)], 0.1, 4)
    k.box(gold, (0.12, 0.12, 1.4), (x, 59.0, z))
    # The Unity monument on its steps before it.
    grey = mat("pk_grey", 0xBDB7A8, 0.92)
    mx, mz = 33.5, -9.5
    k.turned(grey, [(5.2, 0), (5.2, 0.25), (4.6, 0.25), (4.6, 0.5), (4.0, 0.5), (4.0, 0.75), (3.4, 0.75)], 24, (mx, 0, mz), angle=20)
    k.turned(grey, [(2.6, 0.75), (2.4, 2.2), (1.9, 2.5), (1.6, 4.6), (1.75, 4.9), (1.0, 5.3), (0.55, 13.2), (0.7, 13.4), (0.4, 14.0)], 4, (mx, 0, mz), turn=TAU / 8, angle=20)
    statue(k, mat("fr_bronze", 0x46604F, 0.6, 0.4), (mx, 13.9, mz), 2.4, 0, triangles=320)
    return k.node("paulskirche", 6.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ the old opera
def alte_oper():
    # x south-west over its square. A portico between rounded shoulders, a wing at either side, the great gabled hall over all.
    k = Kit()
    st, trim, dark, roof, green, gold = mat("ao_stone", 0xCDB890, 0.93), mat("ao_trim", 0xDACBA8, 0.92), mat("ao_dark", 0x2C2E33, 0.35), mat("ao_roof", 0x5D6469, 0.7), mat("fr_bronze", 0x46604F, 0.6, 0.4), mat("fr_gold", 0xC79A3C, 0.4, 0.8)
    H = 17.6

    def walls(F, h, bays, grand=True):
        """Banded stone below, tall round-headed windows between pilasters above, a balustrade on top."""
        wall(k, st, F, -h, h, 0, H, 0, 4)
        ledge(k, trim, F, -h, h, 0, 1.0, 0, 0.3)
        for y in spread(1.0, 7.0, 0.75):
            ledge(k, trim, F, -h, h, y, 0.1, 0, 0.08)
        for y, t, d in ((7.0, 0.7, 0.5), (14.8, 0.3, 0.25), (16.6, 1.0, 1.0)):
            ledge(k, trim, F, -h, h, y, t, 0, d)
        n = max(1, round(2 * h / bays))
        gap = 2 * h / n
        for s in spread(-h, h, gap):
            bowed(k, dark, trim, F, s, 1.6, 5.8, min(0.95, gap * 0.28), 0.24, True, 7)
            bowed(k, dark, trim, F, s, 8.6, 13.8, min(1.15, gap * 0.3), 0.3, True, 8)
        for i in range(n + 1):
            s = mix(-h, h, i / n)
            if 0 < i < n or not grand:
                upright(k, trim, F, max(-h + 0.35, min(h - 0.35, s)), 7.7, 15.0, 0.7, 0, 0.3)
        rail(k, trim, F, -h, h, H, 1.3, 0.5, 1.1)

    plan = [(43.4, -10.8), (42.6, -14.4), (40.6, -17.2), (38.2, -18.8), (34.9, -19.4)]
    for e in (-1, 1):
        ring = [(x, z * -e if e < 0 else z) for x, z in plan]
        pts = [(x, -abs(z) if e < 0 else abs(z)) for x, z in plan]
        # The shoulder, as one curve with three windows.
        cx, cz, r = 34.8, e * 10.6, 8.75
        N = 14
        arc = [(cx + r * math.cos(math.pi / 2 * i / N), cz + e * r * math.sin(math.pi / 2 * i / N)) for i in range(N + 1)]
        k.grid(st, [[(x, y, z) for x, z in arc] for y in (0, 3.5, 7, 10.5, 14, H)], angle=30)
        for y, t, d in ((0, 1.0, 0.3), (7.0, 0.7, 0.5), (14.8, 0.3, 0.25), (16.6, 1.0, 1.0)) + tuple((q, 0.1, 0.08) for q in spread(1.0, 7.0, 0.75)):
            k.grid(trim, [[(cx + (r + o) * math.cos(math.pi / 2 * i / N), q, cz + e * (r + o) * math.sin(math.pi / 2 * i / N)) for i in range(N + 1)] for o, q in ((0, y), (d, y), (d, y + t), (0, y + t))], angle=30)
        for i in range(3):
            t = math.pi / 2 * (i + 0.5) / 3
            F = facing(cx + r * math.cos(t) * 0.995, cz + e * r * math.sin(t) * 0.995, math.cos(t), e * math.sin(t))
            bowed(k, dark, trim, F, 0, 1.6, 5.8, 0.95, 0.24, True, 7)
            bowed(k, dark, trim, F, 0, 8.6, 13.8, 1.15, 0.3, True, 8)
        for i in range(4):
            t = math.pi / 2 * i / 3
            F = facing(cx + r * math.cos(t), cz + e * r * math.sin(t), math.cos(t), e * math.sin(t))
            upright(k, trim, F, 0, 7.7, 15.0, 0.8, 0, 0.3)
        for i in range(12):
            t = math.pi / 2 * (i + 0.5) / 12
            k.box(trim, (0.2, 1.1, 0.2), (cx + (r + 0.5) * math.cos(t), H, cz + e * (r + 0.5) * math.sin(t)))
        k.pipe(trim, [(cx + (r + 0.5) * math.cos(math.pi / 2 * i / 10), H + 1.2, cz + e * (r + 0.5) * math.sin(math.pi / 2 * i / 10)) for i in range(11)], 0.17, 4)
        # Wings and long sides, front to back.
        for x0, x1, z in ((14.4, 34.9, 24.2), (-17.2, 14.4, 19.5), (-37.8, -17.2, 24.4), (-44.6, -37.8, 19.4)):
            walls(facing((x0 + x1) / 2, e * z, 0, e), (x1 - x0) / 2, 4.1)
        for x, z0, z1, ax in ((34.9, 19.4, 24.2, 1), (14.4, 19.5, 24.2, -1), (-17.2, 19.5, 24.4, 1), (-37.8, 19.4, 24.4, -1)):
            walls(facing(x, e * (z0 + z1) / 2, ax, 0), (z1 - z0) / 2, 4.8, False)
    walls(facing(-44.6, 0, -1, 0), 19.4, 4.3)
    k.poly(roof, (43, H - 0.1, -11), (43, H - 0.1, 11), (35, H - 0.1, 19.3), (-44.5, H - 0.1, 19.3), (-44.5, H - 0.1, -19.3), (35, H - 0.1, -19.3))
    for x0, x1, z in ((14.4, 34.9, 24.2), (-37.8, -17.2, 24.4)):
        for e in (-1, 1):
            k.poly(roof, (x0, H - 0.08, e * 19), (x1, H - 0.08, e * 19), (x1, H - 0.08, e * z), (x0, H - 0.08, e * z))
    # The portico: five open arches over the doors, a carved pediment, the green panthers and their chariot.
    F = facing(48.4, 0, 1, 0)
    for z in (-1, 1):
        G = facing(45.8, z * 10.8, 0, z)
        wall(k, st, G, -2.6, 2.6, 0, 20.4, 0, 3)
        bowed(k, dark, trim, G, 0, 8.6, 13.8, 1.1, 0.3, True, 8)
        for y, t, d in ((7.0, 0.7, 0.5), (16.4, 0.4, 0.3), (19.6, 0.9, 0.9)):
            ledge(k, trim, G, -2.6, 2.6, y, t, 0, d)
    shade, warm = mat("ao_shade", 0x6E5C48, 0.95), mat("ao_warm", 0xB98A50, 0.8)
    gap = 21.6 / 5
    for i in range(5):
        s = -10.8 + gap * (i + 0.5)
        k.arch(st, F, s - gap / 2, s + gap / 2, 0, 7.0, s, 1.2, 4.4, 0, 1.4, 8, (0.3, 0.16), dark)
        k.arch(st, F, s - gap / 2, s + gap / 2, 7.0, 16.4, s, 1.45, 12.3, 8.0, 3.4, 10, (0.35, 0.18), warm, inside=shade)
        k.poly(dark, *[F(s + a, y, -3.3) for a, y in ((-0.9, 8.0), (0.9, 8.0), (0.9, 12.2), (-0.9, 12.2))])
        for j in range(3):
            k.box(trim, (0.16, 1.0, 0.16), (s - 0.9 + j * 0.9, 8.0, 0.0), F)
        k.box(trim, (2.9, 0.18, 0.3), (s, 9.0, 0.0), F)
    for i in range(6):
        s = -10.8 + gap * i
        s = max(-10.3, min(10.3, s))
        upright(k, trim, F, s, 0.4, 7.0, 1.1, 0, 0.25)
        upright(k, trim, F, s, 7.7, 16.2, 0.95, 0, 0.35)
    for y, t, d in ((0, 0.5, 0.4), (7.0, 0.8, 1.2), (16.2, 0.5, 0.4), (19.4, 1.0, 1.0)):
        ledge(k, trim, F, -10.8 - d * 0.5, 10.8 + d * 0.5, y, t, 0, d)
    wall(k, st, F, -10.8, 10.8, 16.4, 19.8, 0, 3)
    for s in spread(-9.0, 9.0, 0.62):
        if abs(s) > 0.2:
            k.box(gold, (0.34, 0.62, 0.05), (s, 17.7, 0.03), F)

    def pediment(G, half, y, rise, d, carve):
        k.poly(st, G(-half, y, 0), G(half, y, 0), G(0, y + rise, 0))
        ledge(k, trim, G, -half - d, half + d, y - 0.5, 0.55, 0, d)
        for e in (-1, 1):
            k.grid(trim, [[G(e * (half + d), y, q), G(0, y + rise + 0.6, q)] for q in (-0.4, d)] + [[G(e * (half + d - 2.0), y, d), G(0, y + rise - 0.1, d)], [G(e * (half + d - 2.0), y, 0), G(0, y + rise - 0.1, 0)]], angle=20)
        for i in range(carve):
            u = (i + 0.5) / carve * 2 - 1
            q = rise * (1 - abs(u)) * 0.62
            if q > 0.5:
                k.ball(trim, 1.0, G(u * half * 0.86, y + 0.1 + q / 2, 0.05), (0.3, q / 2, 0.55) if abs(G.n[0]) > 0.5 else (0.55, q / 2, 0.3), 6, 5)

    pediment(F, 11.0, 20.5, 3.6, 0.9, 13)
    k.poly(roof, (48.4, 20.6, 11.6), (48.4, 24.6, 0), (38, 24.6, 0), (38, 20.6, 11.6))
    k.poly(roof, (48.4, 20.6, -11.6), (48.4, 24.6, 0), (38, 24.6, 0), (38, 20.6, -11.6))
    x = 47.4
    for z in (-1.2, -0.4, 0.4, 1.2):
        k.ball(green, 0.45, (x + 0.6, 25.7, z), (2.2, 1.0, 0.62), 7, 5)
        k.ball(green, 0.3, (x + 1.5, 26.4, z), segs=6, rings=5)
        for q in (0, 1.2):
            k.pipe(green, [(x + q, 24.5, z), (x + q, 25.6, z)], 0.1, 4)
    k.box(green, (1.4, 1.2, 1.8), (x - 1.0, 24.8, 0))
    statue(k, green, (x - 1.0, 25.4, 0), 2.6, 0, triangles=300)
    for s in (-10.4, 10.4):
        statue(k, trim, F(s, 21.0, -0.3), 2.4, 0, triangles=240)
    # The hall above: its front with windows and a second pediment, its long sides, and Pegasus on the point.
    x0, x1, z1, top = -36.0, 38.5, 14.9, 28.6
    for name, G, h in onto(x0, x1, -z1, z1):
        wall(k, st, G, -h, h, H, top, 0, 4)
        ledge(k, trim, G, -h - 0.6, h + 0.6, top - 1.0, 1.0, 0, 0.9)
        ledge(k, trim, G, -h, h, 20.4, 0.5, 0, 0.3)
        for s in spread(-h + 1.2, h - 1.2, 3.4 if name in "EW" else 4.4):
            light(k, trim, G, s, 22.6, 25.6, 0.85, 0.16, dark, trim, 0.25)
        for s in spread(-h + 1.2 - 1.7, h - 1.2 + 1.7, 3.4) if name in "EW" else spread(-h - 1, h + 1, 4.4):
            if abs(s) < h - 0.3:
                upright(k, trim, G, s, 21.0, top - 1.0, 0.6, 0, 0.25)
        if name in "EW":
            pediment(G, h, top, 5.2, 0.9, 15)
    pitched(k, roof, x0 - 0.4, x1 + 0.4, -z1 - 0.8, z1 + 0.8, top, 34.0)
    F = facing(x1, 0, 1, 0)
    k.box(trim, (2.6, 1.4, 2.6), (0, 34.0, -1.0), F)
    c = F(0, 35.4, -1.0)
    k.ball(gold, 0.62, (c[0], c[1] + 1.7, 0), (2.0, 0.95, 0.75), 8, 6)
    k.pipe(gold, [(c[0] + 0.9, c[1] + 2.0, 0), (c[0] + 1.5, c[1] + 3.0, 0), (c[0] + 2.1, c[1] + 2.7, 0)], [0.32, 0.24, 0.15], 6)
    for z in (-0.3, 0.3):
        for q in (-0.9, 0.9):
            k.pipe(gold, [(c[0] + q, c[1] + 1.5, z), (c[0] + q + 0.2, c[1] + (0 if q < 0 else 0.5), z)], 0.11, 4)
        e = 1 if z > 0 else -1
        k.poly(gold, (c[0] + 0.5, c[1] + 2.0, z), (c[0] - 0.4, c[1] + 2.0, z), (c[0] - 1.0, c[1] + 3.6, e * 1.7), (c[0] + 0.1, c[1] + 4.2, e * 2.0), (c[0] + 0.7, c[1] + 3.3, e * 1.2))
    for s in (-14.4, 14.4):
        k.box(trim, (1.6, 1.4, 1.6), (s, top, -0.8), F)
        statue(k, gold, F(s, top + 1.4, -0.8), 2.6, 0, triangles=240)
    return k.node("alte-oper", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Eschenheim gate tower
def eschenheimer():
    # x north, z east: a square foot with the way through, a round shaft, five points on top. 47 m.
    k = Kit()
    st, red, dark, slate, door = mat("eh_stone", 0xBE9F6C, 0.95), mat("eh_red", 0x8A5744, 0.93), mat("eh_dark", 0x241F1C, 0.7), mat("eh_slate", 0x5B6169, 0.75), mat("eh_door", 0x3A2A22, 0.8)
    x, z, h = -0.1, -0.8, 5.35
    a = math.radians(-11)
    for q in range(4):
        t = a + q * math.pi / 2
        F = facing(x + h * math.cos(t), z + h * math.sin(t), math.cos(t), math.sin(t))
        if q % 2 == 0:
            k.arch(st, F, -h, h, 0, 10.6, 0, 2.0, 3.4, 0, 1.6, 8, (0.45, 0.14), door, rise=1.35)
            k.pipe(red, [F(3.0 * math.cos(math.pi * i / 10), 5.6 + 3.2 * math.sin(math.pi * i / 10), 0.05) for i in range(11)], 0.22, 4, caps=False)
        else:
            wall(k, st, F, -h, h, 0, 10.6, 0, 2.7)
        ledge(k, red, F, -h - 0.2, h + 0.2, 10.2, 0.5, 0, 0.3)
        for e in (-1, 1):
            quoins(k, red, F, e * h, 0, 10.2, -e, 0.9, 0.6)
        t += math.pi / 4
        # A turret on every corner of the foot.
        c = (x + h * 1.3 * math.cos(t), z + h * 1.3 * math.sin(t))
        k.turned(st, [(0.5, 9.6), (1.45, 11.0), (1.45, 15.0)], 10, (c[0], 0, c[1]), angle=25)
        k.turned(red, [(1.45, 14.6), (1.7, 14.9), (1.7, 15.3), (1.4, 15.4)], 10, (c[0], 0, c[1]), angle=20)
        k.turned(slate, [(1.8, 15.2), (1.0, 17.2), (0.06, 21.6)], 10, (c[0], 0, c[1]), angle=20)
        for u in (-0.6, 0.6):
            G = facing(c[0] + 1.42 * math.cos(t + u), c[1] + 1.42 * math.sin(t + u), math.cos(t + u), math.sin(t + u))
            light(k, red, G, 0, 12.4, 13.6, 0.28, 0.12, dark, red, 0.14)
    k.poly(st, *[(x + h * 1.414 * math.cos(a + math.pi / 4 + q * math.pi / 2), 10.65, z + h * 1.414 * math.sin(a + math.pi / 4 + q * math.pi / 2)) for q in range(4)])
    R, n = 4.75, 32
    k.turned(st, [(R + 0.15, 10.4), (R, 14), (R - 0.08, 18), (R - 0.15, 22), (R - 0.2, 26), (R - 0.25, 30.5)], n, (x, 0, z), angle=35)
    k.turned(st, [(R - 0.25, 32.2), (R + 0.75, 32.4), (R + 0.8, 34.0), (R + 0.8, 36.0)], n, (x, 0, z), angle=30)
    for i in range(28):
        t = TAU * i / 28
        G = facing(x + (R - 0.25) * math.cos(t), z + (R - 0.25) * math.sin(t), math.cos(t), math.sin(t))
        k.add(red, [G(-0.2, 30.4, 0), G(0.2, 30.4, 0), G(0.2, 32.4, 1.0), G(-0.2, 32.4, 1.0), G(-0.2, 32.4, 0), G(0.2, 32.4, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
        k.pipe(red, [G(-0.5, 31.9, 0.9), G(0, 32.6, 0.95), G(0.5, 31.9, 0.9)], 0.12, 4, caps=False)
        if i % 2:
            G = facing(x + (R + 0.62) * math.cos(t), z + (R + 0.62) * math.sin(t), math.cos(t), math.sin(t))
            k.box(st, (0.75, 1.0, 0.5), (0, 36.0, 0), G)
    k.turned(red, [(R + 0.8, 33.9), (R + 0.95, 34.0), (R + 0.95, 34.3), (R + 0.8, 34.4)], n, (x, 0, z), angle=20)
    for i, (y, w, hh) in enumerate(((13.0, 0.5, 1.3), (18.4, 0.45, 1.2), (23.0, 0.45, 1.2), (27.6, 0.45, 1.2))):
        for j in range(4):
            t = a + j * math.pi / 2 + (0.35 if i % 2 else 0)
            q = R + 0.02 if y < 15 else R - 0.12
            G = facing(x + q * math.cos(t), z + q * math.sin(t), math.cos(t), math.sin(t))
            light(k, red, G, 0, y, y + hh, w, 0.2, dark, red, 0.2)
    # The spire with its dormers, and four small ones standing round it.
    k.turned(slate, [(R - 0.2, 35.8), (3.4, 37.4), (1.9, 42.0), (0.55, 47.2), (0.1, 48.8)], 8, (x, 0, z), turn=a + TAU / 16, angle=20)
    k.ball(slate, 0.26, (x, 49.0, z), segs=6, rings=5)
    k.pipe(mat("fr_gold", 0xC79A3C, 0.4, 0.8), [(x, 49, z), (x, 51.0, z)], 0.05, 4)
    k.box(mat("fr_gold", 0xC79A3C, 0.4, 0.8), (0.06, 0.6, 1.0), (x, 50.0, z + 0.5))
    for j in range(4):
        t = a + j * math.pi / 2
        G = facing(x + 2.5 * math.cos(t), z + 2.5 * math.sin(t), math.cos(t), math.sin(t))
        for y, d, w in ((38.0, 0.7, 0.7), (42.4, -0.55, 0.45)):
            k.box(slate, (2 * w, 1.5 * w / 0.7, 1.6), (0, y, d - 0.8), G)
            k.poly(red, *[G(p * w * 0.6, y + q * w / 0.7, d + 0.02) for p, q in ((-1, 0.2), (1, 0.2), (1, 1.2), (-1, 1.2))])
            for e in (-1, 1):
                k.poly(slate, G(e * w * 1.2, y + 1.5 * w / 0.7, d + 0.15), G(0, y + 3.2 * w / 0.7, d + 0.15), G(0, y + 3.2 * w / 0.7, d - 1.6), G(e * w * 1.2, y + 1.5 * w / 0.7, d - 1.6))
            k.poly(slate, G(-w * 1.1, y + 1.5 * w / 0.7, d + 0.05), G(w * 1.1, y + 1.5 * w / 0.7, d + 0.05), G(0, y + 3.1 * w / 0.7, d + 0.05))
        t += math.pi / 4
        c = (x + (R + 0.1) * math.cos(t), z + (R + 0.1) * math.sin(t))
        k.turned(st, [(0.6, 32.6), (1.25, 34.4), (1.25, 37.8)], 10, (c[0], 0, c[1]), angle=25)
        k.turned(slate, [(1.5, 37.7), (0.85, 39.4), (0.05, 43.4)], 10, (c[0], 0, c[1]), angle=20)
        k.ball(slate, 0.14, (c[0], 43.5, c[1]), segs=5, rings=4)
        G = facing(c[0] + 1.22 * math.cos(t), c[1] + 1.22 * math.sin(t), math.cos(t), math.sin(t))
        light(k, red, G, 0, 35.6, 36.8, 0.25, 0.12, dark, red, 0.12)
    return k.node("eschenheimer-turm", 5.0, 0.42, 16)


# ------------------------------------------------------------------------ the toll tower and the river front
def rententurm():
    # x south, to the river; z west. The tower at the west end, the Bernus building, the yellow one with round-headed windows.
    k = Kit()
    p = paints()
    st, red, dark, slate = mat("rt_ochre", 0xD2B076, 0.94), p["red"], p["dark"], p["slate"]
    grey, white, yellow, trim = mat("rt_basalt", 0x55504B, 0.95), mat("rt_white", 0xDCD2C3, 0.93), mat("rt_yellow", 0xCDBB8C, 0.94), mat("rt_trim", 0xB7A67E, 0.93)
    gold = p["gold"]
    # The tower: 10 m square, black corner stones, clocks, a tall hat between four small ones.
    x0, x1, z0, z1, T = 6.6, 16.8, 20.6, 30.8, 20.4
    cube(k, st, x0, x1, z0, z1, 0, T, 3)
    for name, F, h in onto(x0, x1, z0, z1):
        for e in (-1, 1):
            quoins(k, grey, F, e * h, 0, T - 0.4, -e, 1.25, 0.6, 0.12)
        ledge(k, grey, F, -h, h, 0, 0.9, 0, 0.2)
        for y, hh in ((3.6, 1.2), (7.6, 1.5), (11.6, 1.5), (16.6, 1.6)):
            for s in (-2.4, 2.4):
                light(k, grey, F, s, y, y + hh, 0.5, 0.16, dark, grey, 0.26)
        clockface(k, dark, gold, gold, F, 14.7, 1.05, 0.1)
        if name in "EW":
            bowed(k, p["door"], grey, F, 1.6 if name == "E" else 0, 0.1, 2.9, 0.75, 0.35, False, 7)
        ledge(k, slate, F, -h - 0.4, h + 0.4, T - 0.3, 0.5, 0, 0.5)
        # A slate dormer storey under the big hat.
        k.box(slate, (5.6, 3.2, 1.2), (0, T, -0.2), F)
        for s in (-1.3, 1.3):
            light(k, slate, F, s, T + 0.9, T + 2.3, 0.4, 0.45, None or dark, None)
            k.poly(dark, *[F(s + a * 0.42, T + b, 0.44) for a, b in ((-1, 0.9), (1, 0.9), (1, 2.3), (-1, 2.3))])
        k.poly(slate, F(-3.0, T + 3.2, 0.55), F(3.0, T + 3.2, 0.55), F(0.9, T + 9.6, -3.6), F(-0.9, T + 9.6, -3.6))
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    k.turned(slate, [(5.6, T + 0.1), (4.3, T + 5.0), (2.2, T + 11.0), (0.7, T + 17.0), (0.06, T + 20.4)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    k.pipe(gold, [(cx, T + 20.2, cz), (cx, T + 22.4, cz)], 0.06, 4)
    for a in (-1, 1):
        for b in (-1, 1):
            c = (cx + a * 4.5, cz + b * 4.5)
            k.turned(slate, [(0.6, T - 1.8), (1.65, T + 0.2), (1.65, T + 3.2), (1.95, T + 3.3), (1.95, T + 3.6), (1.0, T + 6.2), (0.05, T + 11.2)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
            for i in range(8):
                t = TAU * i / 8
                if math.cos(t) * a + math.sin(t) * b > 0.3:
                    G = facing(c[0] + 1.53 * math.cos(t), c[1] + 1.53 * math.sin(t), math.cos(t), math.sin(t))
                    k.poly(dark, *[G(u * 0.3, T + v, 0.03) for u, v in ((-1, 1.4), (1, 1.4), (1, 2.6), (-1, 2.6))])
    # The Bernus building: white, red stone round every window, three tall red gables.
    z0, z1, x0, E = -2.5, 20.6, 5.6, 14.4
    for name, F, h in onto(x0, 16.4, z0, z1):
        if name == "E" or name == "W":
            wall(k, white, F, -h, h, 0, E, 0, 3.4)
            ledge(k, red, F, -h, h, 0, 0.8, 0, 0.2)
            for y in (2.6, 6.4, 10.2):
                ledge(k, red, F, -h, h, y - 0.1, 0.3, 0, 0.16)
            ledge(k, red, F, -h, h, E - 0.5, 0.6, 0, 0.5)
            for s in spread(-h + 0.7, h - 0.7, 2.15):
                for y, hh in ((3.6, 2.0), (7.3, 2.2), (11.0, 1.9)):
                    pane(k, red, dark, F, s, y, 0.52, hh, 0.26)
                    upright(k, white, F, s, y, y + hh, 0.08, 0.05, 0.12)
                    ledge(k, white, F, s - 0.5, s + 0.5, y + hh * 0.55, 0.08, 0.05, 0.12)
                    if y < 9:
                        k.pipe(red, [F(s - 0.85, y + hh + 0.4, 0.16), F(s, y + hh + 0.75, 0.16), F(s + 0.85, y + hh + 0.4, 0.16)], 0.12, 4, caps=False)
            for c in ((-6.2, 6.8) if name == "E" else (0,)):
                # A curved gable of red stone: its three tiers, their scrolls, a clock, a lantern of copper on top.
                line = [(3.3, E), (3.3, E + 3.4), (2.7, E + 3.7), (1.9, E + 5.4), (1.75, E + 6.6), (2.1, E + 6.8), (1.4, E + 7.6), (0.7, E + 8.4), (0.7, E + 9.0)]
                k.grid(red, [[F(c - w, y, 0.25), F(c + w, y, 0.25)] for w, y in line], angle=20)
                for e in (-1, 1):
                    k.grid(red, [[F(c + e * w, y, 0.25), F(c + e * w, y, -1.0)] for w, y in line], angle=30)
                    k.pipe(p["deep"], [F(c + e * w, y, 0.3) for w, y in line[1:]], 0.16, 4)
                k.box(red, (6.4, 3.4, 4.2), (c, E, -2.0), F)
                for s in (-2.1, 0, 2.1):
                    pane(k, p["deep"], dark, F, c + s, E + 0.9, 0.55, 1.7, 0.2, 0.25)
                for s in (-3.05, -1.05, 1.05, 3.05):
                    upright(k, p["deep"], F, c + s, E, E + 3.3, 0.36, 0.25, 0.45)
                ledge(k, p["deep"], F, c - 3.5, c + 3.5, E + 3.2, 0.35, 0.2, 0.7)
                ledge(k, p["deep"], F, c - 2.1, c + 2.1, E + 6.5, 0.3, 0.2, 0.6)
                clockface(k, white, p["deep"], dark, F, E + 5.0, 0.85, 0.3, c)
                k.ball(p["bronze"], 0.42, F(c, E + 9.5, -0.1), (1, 1.2, 1), 7, 5)
        for s in spread(-h + 4, h - 4, 1.9) if name == "E" else ():
            if abs(s - 6.8) > 3.8 and abs(s + 6.2) > 3.8:
                k.box(slate, (1.1, 1.5, 1.8), (s, E + 1.0, -1.7), F)
                k.poly(white, *[F(s + a * 0.4, E + b, -0.78) for a, b in ((-1, 1.3), (1, 1.3), (1, 2.3), (-1, 2.3))])
    slated(k, slate, x0 - 0.3, 16.9, z0 - 0.2, z1, E, E + 7.4, 0, "z")
    # The next: yellow, four rows of round-headed windows, small battlements.
    z0, z1, x0, E = -23.4, -2.5, 8.6, 15.4
    for name, F, h in onto(x0, 16.2, z0, z1):
        if name == "S":
            continue
        wall(k, yellow, F, -h, h, 0, E, 0, 3.4)
        ledge(k, grey, F, -h, h, 0, 2.2, 0, 0.16)
        for y in (5.6, 9.0, 12.2):
            ledge(k, trim, F, -h, h, y, 0.24, 0, 0.2)
        for s in spread(-h + 0.6, h - 0.6, 2.1):
            for y, hh in ((2.9, 2.2), (6.3, 2.2), (9.6, 2.1)):
                bowed(k, dark, trim if name == "E" else None, F, s, y, y + hh, 0.5, 0.18, True, 6)
            k.poly(dark, *[F(s + 0.42 * math.cos(TAU * i / 10), 13.3 + 0.42 * math.sin(TAU * i / 10), 0.05) for i in range(10)])
        corbels(k, trim, F, h, E - 0.6, 0.35, 0.8, 0.6, 0.3)
        ledge(k, trim, F, -h - 0.3, h + 0.3, E - 0.6, 0.6, 0, 0.4)
        for s in spread(-h, h, 1.1):
            k.box(yellow, (0.6, 0.7, 0.4), (s, E, 0.2), F)
    slated(k, slate, x0, 15.6, z0, z1, E, E + 6.2, 3.0, "z")
    return k.node("rententurm", 6.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ the iron footbridge
def eiserner_steg():
    # x along it, south; 0 the middle of its deck, over the river. Two trusses hung like chains between two pairs of towers.
    k = Kit()
    iron, dark, stone, deck, sign = mat("es_iron", 0x5F7466, 0.6, 0.35), mat("es_dark", 0x43534A, 0.6, 0.35), mat("es_stone", 0x9C6353, 0.95), mat("es_deck", 0x8E8A80, 0.95), mat("es_sign", 0xDDD9CC, 0.8)
    L, P, W, up = 87.0, 41.5, 3.1, 9.6
    y = level(L, 8.4, 5.6, 5.6)

    def chain(x):
        """How high over the deck the top boom runs."""
        a = abs(x)
        if a <= P:
            return 1.5 + (up - 1.5) * (a / P) ** 2.1
        return 1.3 + (up - 1.3) * ((L - a) / (L - P)) ** 1.35

    n = 58
    xs = [mix(-L, L, i / n) for i in range(n + 1)]
    k.grid(deck, [[(x, y(x) + 0.02, z) for x in xs] for z in (-2.7, 2.7)], angle=20)
    for e in (-1, 1):
        z = e * W
        top = [(x, y(x) + chain(x), z) for x in xs]
        k.pipe(iron, top, 0.26, 4, squash=0.8, angle=20)
        k.grid(iron, [[(x, y(x) + a, z + b) for a, b in ((-0.8, -0.22), (0.25, -0.22), (0.25, 0.22), (-0.8, 0.22))] for x in xs], True, 20)
        for i, x in enumerate(xs):
            if abs(x) > L - 0.5:
                continue
            k.box(iron, (0.22, chain(x), 0.2), (x, y(x), z))
            if i < n:
                q = xs[i + 1]
                a, b = ((x, y(x) + chain(x), z), (q, y(q), z)) if (abs(q) < P) == (x < 0) else ((x, y(x), z), (q, y(q) + chain(q), z))
                k.pipe(dark, [a, b], 0.1, 4, caps=False)
        k.pipe(dark, [(x, y(x) + 1.15, e * (W - 0.35)) for x in xs], 0.06, 4)
        for x in spread(-L, L, 1.5):
            k.box(dark, (0.05, 1.1, 0.05), (x, y(x), e * (W - 0.35)))
    for x in spread(-L, L, 6.0):
        k.box(dark, (0.3, 0.5, 2 * W), (x, y(x) - 0.75, 0))
    for s in (-1, 1):
        x = s * P
        for e in (-1, 1):
            k.box(iron, (0.9, up + 1.0, 0.75), (x, y(x) - 0.8, e * W))
            k.box(iron, (1.2, 0.5, 1.0), (x, y(x) + up + 0.1, e * W))
        k.box(iron, (0.5, 1.7, 2 * W), (x, y(x) + up - 1.6, 0))
        for f in (-1, 1):
            k.box(sign, (0.08, 1.15, 4.6), (x + f * 0.3, y(x) + up - 1.3, 0))
            for q in (0.25, 0.6):
                k.box(dark, (0.1, 0.1, 3.8), (x + f * 0.31, y(x) + up - 1.3 + q, 0))
        for e in (-1, 1):
            k.pipe(iron, [(x, y(x) + up - 3.2, e * W), (x, y(x) + up - 1.6, e * (W - 1.6))], 0.12, 4)
        # The pier: red sandstone, pointed up and down the river.
        rows = []
        for q, w, l in ((-13.0, 2.6, 6.8), (-6.6, 2.3, 6.4), (-2.6, 2.2, 6.0), (-2.5, 2.5, 6.3), (-1.9, 2.5, 6.3), (-1.8, 1.9, 4.6)):
            rows.append([(x + a * w, q + y(x), b * l) for a, b in ((1, -0.55), (1, 0.55), (0.45, 0.88), (0, 1), (-0.45, 0.88), (-1, 0.55), (-1, -0.55), (-0.45, -0.88), (0, -1), (0.45, -0.88))])
        k.grid(stone, rows, True, 25, True)
    # The stairs down to the bank at each end.
    for s in (-1, 1):
        k.box(stone, (3.0, 7.2, 7.6), (s * (L + 0.6), -2.0, 0))
    return k.node("eiserner-steg", 5.0, 0.5, 10, ground=False, broad=True)


# ------------------------------------------------------------------------ the bank with the gardens in it
def bands(k, m, g, P, n0, y0, y1, storey, sill=0.42, d=0.18):
    """Floors on a curved wall: P( i, y, d ) round n0 points; a strip of glass over a strip of cladding, each storey."""
    n = max(1, round((y1 - y0) / storey))
    h = (y1 - y0) / n
    k.grid(g, [[P(i, y, 0) for i in range(n0)] for y in (y0, y1)], angle=30)
    rows = []
    for j in range(n):
        y = y0 + j * h
        k.grid(m, [[P(i, q, e) for i in range(n0)] for q, e in ((y, 0), (y, d), (y + h * sill, d), (y + h * sill, 0))], angle=30)
    return rows


def grille(k, m, g, F, h, y0, y1, nu, nv, w=0.7, t=1.2, d=0.3):
    """A big flat wall of windows as cheaply as it can be had: glass, a rib for every floor, a rib for every bay."""
    wall(k, g, F, -h, h, y0, y1, 0, 60)
    for j in range(nv + 1):
        ledge(k, m, F, -h, h, mix(y0, y1 - t, j / nv), t, 0, d)
    for i in range(nu + 1):
        upright(k, m, F, mix(-h + w / 2, h - w / 2, i / nu), y0, y1, w, 0, d + 0.12)


def commerzbank():
    # x north. A three-cornered tower with rounded sides, its corners standing free of glassy gardens; 259 m, 300 with the mast.
    k = Kit()
    white, g, garden, grey, red = mat("cb_white", 0xD5D9DA, 0.5, 0.1), glass(0x66808E), glass(0x4C6672), mat("cb_grey", 0x9AA4AA, 0.5, 0.3), mat("cb_red", 0xB8352C, 0.7)
    ring = [(33.5, -2), (33.5, 0.7), (32.8, 3.4), (25.5, 9.5), (17.5, 14.9), (9.4, 19.8), (2.7, 23.6), (-4, 27.1), (-11.6, 30.5), (-13.5, 30.5), (-17.3, 29), (-20, 25.9), (-21.2, 17.0), (-21.5, 8), (-21.7, -4.5), (-21.5, -16.9), (-20.4, -25.7), (-17, -29.1), (-15, -29.9), (-11.6, -29.5), (-4.7, -26.9), (3.3, -22.9), (11.3, -18.8), (18.2, -14.4), (25.1, -10), (31.6, -5.4)]
    n = len(ring)
    corner = {0: 0, 1: 0, 2: 0, 25: 0, 24: 0, 3: 0, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 15: 2, 16: 2, 17: 2, 18: 2, 19: 2, 20: 2}

    def run(ids, y0, y1, d, m, gl, storey=4.6, sill=0.42):
        def P(i, y, e):
            x, z = ring[ids[i] % n]
            a, b = ring[(ids[i] - 1) % n], ring[(ids[i] + 1) % n]
            l = math.dist(a, b)
            nx, nz = (b[1] - a[1]) / l, -(b[0] - a[0]) / l
            return (x + nx * (d + e), y, z + nz * (d + e))
        bands(k, m, gl, P, len(ids), y0, y1, storey, sill)
        for s in (0, len(ids) - 1):
            x, z = ring[ids[s] % n]
            k.poly(white, P(s, y0, 0), P(s, y1, 0), (x * 0.8, y1, z * 0.8), (x * 0.8, y0, z * 0.8))

    # The three corners: the west one highest.
    tops = {0: 244.0, 1: 231.0, 2: 258.7}
    for c, ids in ((0, [23, 24, 25, 26, 27, 28, 29]), (1, [7, 8, 9, 10, 11, 12]), (2, [15, 16, 17, 18, 19, 20])):
        run(ids, 14.0, tops[c], 0.9, white, g)
        k.poly(white, *[(ring[i % n][0], tops[c], ring[i % n][1]) for i in ids], *[(ring[i % n][0] * 0.62, tops[c], ring[i % n][1] * 0.62) for i in reversed(ids)])
        inner = [(ring[i % n][0] * 0.62, ring[i % n][1] * 0.62) for i in ids]
        k.grid(white, [[(x, y, z) for x, z in inner] for y in (195, tops[c])], angle=30)
        for i in (ids[0], ids[-1]):
            x, z = ring[i % n]
            k.poly(white, (x, 195, z), (x, tops[c], z), (x * 0.62, tops[c], z * 0.62), (x * 0.62, 195, z * 0.62))
    # The three sides between them, eight floors of offices and then a garden four floors high, turn about.
    for side, ids in enumerate(([3, 4, 5, 6, 7], [12, 13, 14, 15], [20, 21, 22, 23])):
        y, j = 14.0, side
        while y < 205:
            h = 14.5 if j % 3 == 0 else 28.5
            top = min(y + h, 214)
            if j % 3 == 0:
                run(ids, y, top, -1.6, grey, garden, 14.5, 0.05)
                for u in range(1, 2 * (len(ids) - 1)):
                    a, b = ring[ids[u // 2]], ring[ids[min(len(ids) - 1, u // 2 + u % 2)]]
                    x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                    k.box(grey, (0.3, top - y, 0.3), (x * 0.97, y, z * 0.97))
            else:
                run(ids, y, top, 0.0, white, g)
            y, j = top, j + (1 if j % 3 == 0 else 2)
        k.poly(white, *[(ring[i % n][0], 214, ring[i % n][1]) for i in ids], (0, 214, 0))
    k.grid(g, [[(ring[i][0] * 0.55, y, ring[i][1] * 0.55) for i in range(n)] for y in (212, 226)], True, 30)
    k.poly(white, *[(x * 0.55, 226, z * 0.55) for x, z in ring])
    # The foot: a tall glazed hall.
    k.grid(g, [[(x * 0.99, y, z * 0.99) for x, z in ring] for y in (0, 14.2)], True, 30)
    for y in (0, 5, 13.2):
        k.grid(white, [[(x * q, y + e, z * q) for x, z in ring] for q, e in ((0.98, 0), (1.03, 0), (1.03, 0.9), (0.98, 0.9))], True, 20)
    # The mast on the western corner.
    x, z = -14.6, -23.0
    k.box(white, (7.0, 8.0, 7.0), (x, 252, z))
    for i in range(3):
        k.pipe(grey, [(x + 2.0 * math.cos(TAU * i / 3), 259, z + 2.0 * math.sin(TAU * i / 3)), (x, 281, z)], 0.24, 4)
    for i in range(8):
        k.pipe(red if i % 2 == 0 else white, [(x, 262 + i * 4.75, z), (x, 262 + (i + 1) * 4.75, z)], 0.75 - i * 0.06, 6)
    return k.node("commerzbank-tower", 9.0, 0.6, 8, broad=True)


def messeturm():
    # Square to the map's 35 degrees: a red granite foot, a round shaft growing out of the square one, a pyramid. 257 m.
    k = Kit()
    red, line, g, dark = mat("ms_red", 0x94675A, 0.7), mat("ms_line", 0xB08678, 0.7), glass(0x5F7480), glass(0x47585F)
    h = 20.5
    F4 = onto(-h, h, -h, h)
    for _, F, q in F4:
        grille(k, red, g, F, h, 12, 189, 14, 46, 1.0, 1.6, 0.3)
        k.panels(red, lambda u, v, d, F=F: F(mix(-h, h, u), mix(0, 12, v), d), 5, 1, (0.14, 0.12), 1.6, dark)
        for y, d in ((11.6, 0.6), (32.0, 0.35), (187.5, 0.8)):
            ledge(k, line, F, -h - d, h + d, y, 1.4, 0, d)
        for e in (-1, 1):
            upright(k, line, F, e * (h - 0.9), 12, 188, 1.8, 0, 0.35)
    k.poly(line, (-h, 189, -h), (h, 189, -h), (h, 189, h), (-h, 189, h))
    n = 48
    # The round shaft shows as a bow in every side, then stands clear of it.
    R = 20.2
    P = lambda i, y, e: ((R + e) * math.cos(TAU * i / n), y, (R + e) * math.sin(TAU * i / n))  # noqa: E731
    bands(k, red, g, P, n + 1, 189, 217, 4.0, 0.35, 0.25)
    for i in range(0, n, 2):
        t = TAU * i / n
        k.box(red, (0.5, 28, 0.5), (R * math.cos(t), 189, R * math.sin(t)))
    k.turned(line, [(R, 216.5), (R + 1.0, 217), (R + 1.0, 219), (R - 1, 219.2)], n, angle=20)
    for _, F, q in F4:
        a = lambda s, y, d=0.0, F=F: F(s, y, d)  # noqa: E731
        bow = [(9.0 * math.sin(u), 1.9 * math.cos(u) - 0.6) for u in (math.pi * (i / 8 - 0.5) for i in range(9))]
        for y in range(34, 186, 4):
            k.grid(red, [[F(s, y + e, d + o) for s, d in bow] for e, o in ((0, 0), (0, 0.2), (1.5, 0.2), (1.5, 0))], angle=30)
        k.grid(g, [[F(s, y, d) for s, d in bow] for y in (33, 188)], angle=30)
    q = 14.4
    for i, (_, F, w) in enumerate(onto(-q, q, -q, q)):
        k.facade(red, g, F, -q, q, 219, 223, 9, 1, (0.14, 0.15), 0.3)
        k.poly(g, F(-q, 223, 0), F(q, 223, 0), F(0, 257, -q))
        for j in range(1, 7):
            f = j / 7
            ledge(k, line, lambda s, y, d=0.0, F=F, f=f: F(s, y, d - q * f), -q * (1 - f), q * (1 - f), 223 + 34 * f, 0.35, 0, 0.2)
        for e in (-1, 1):
            k.pipe(line, [F(e * q, 223, 0), F(0, 257.2, -q)], 0.35, 4)
    return k.node("messeturm", 9.0, 0.6, 8, broad=True)


def main_tower():
    # x north. A round glass tower with a square one grown into its side; 200 m, 240 with the mast.
    k = Kit()
    g, line, dark, white, red = glass(0x7FA6B8), mat("mt_line", 0xB9C6CB, 0.45, 0.3), glass(0x47616E), mat("mt_white", 0xD9DCDC, 0.6), mat("cb_red", 0xB8352C, 0.7)
    n = 40
    cx, cz, R = -11.6, 1.6, 15.9
    P = lambda i, y, e: (cx + (R + e) * math.cos(TAU * i / n), y, cz + (R + e) * math.sin(TAU * i / n))  # noqa: E731
    bands(k, line, g, P, n + 1, 14, 187, 3.7, 0.16, 0.2)
    for i in range(0, n, 2):
        k.grid(line, [[P(i - 0.05, y, 0.16), P(i + 0.05, y, 0.16)] for y in (14, 187)], angle=20)
    k.grid(dark, [[P(i, y, -0.8) for i in range(n + 1)] for y in (0, 14)], angle=30)
    for y, t in ((0, 0.6), (6.5, 0.5), (13.2, 1.2), (186.4, 1.4)):
        k.grid(white, [[P(i, y + q, e) for i in range(n + 1)] for q, e in ((0, -0.5), (0, 0.5), (t, 0.5), (t, -0.5))], angle=20)
    k.turned(dark, [(R - 2.5, 187), (R - 2.5, 197)], n, (cx, 0, cz), angle=30)
    for i in range(20):
        t = TAU * i / 20
        k.box(white, (0.4, 11, 0.4), (cx + (R - 1.0) * math.cos(t), 187.4, cz + (R - 1.0) * math.sin(t)))
    k.turned(white, [(R - 2.4, 197), (R - 0.2, 197.4), (R - 0.2, 199), (2, 199.4)], n, (cx, 0, cz), angle=20)
    for i in range(6):
        k.pipe(red if i % 2 == 0 else white, [(cx, 199 + i * 6.8, cz), (cx, 199 + (i + 1) * 6.8, cz)], 0.8 - i * 0.1, 6)
    # The square one: its corners as the map has them.
    ring = [(16.2, -21.1), (30.7, 3.0), (5.9, 17.9), (-8.6, -6.2)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F, h = front(a, b)
        o = ((a[0] + b[0]) / 2 - 11.0, (a[1] + b[1]) / 2 + 1.6)
        if F.n[0] * o[0] + F.n[1] * o[1] < 0:
            F = facing(F.o[0], F.o[2], -F.n[0], -F.n[1])
        grille(k, line, g, F, h, 10, 170, 10, 43, 0.35, 0.6, 0.18)
        wall(k, dark, F, -h, h, 0, 10, -0.6, 10)
        for y, t in ((9.4, 1.0), (169.5, 2.0)):
            ledge(k, white, F, -h - 0.3, h + 0.3, y, t, -0.6, 0.4)
        for s in (-h + 0.5, h - 0.5):
            upright(k, white, F, s, 0, 170, 1.0, -0.6, 0.3)
    k.poly(white, *[(x, 170.3, z) for x, z in ring])
    k.box(line, (12, 6, 12), (12, 170, -1.5))
    return k.node("main-tower", 9.0, 0.62, 8, broad=True)


BUILD = {"romer": romer, "ostzeile": ostzeile, "nikolai-frankfurt": nikolai, "dom-frankfurt": dom, "paulskirche": paulskirche, "alte-oper": alte_oper, "eschenheimer-turm": eschenheimer, "rententurm": rententurm,
         "eiserner-steg": eiserner_steg, "commerzbank-tower": commerzbank, "messeturm": messeturm, "main-tower": main_tower}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

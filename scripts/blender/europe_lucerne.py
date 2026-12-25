"""Lucerne for City Drive, as europe.py: the Chapel Bridge with its Water Tower, the Spreuer Bridge, the Jesuit Church on the river and the Hofkirche.
  python europe_lucerne.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_iceland import lancet  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402


def way(a, b):
    """The frame of a walk from a to b: P( along, y, to the right ), and how long it is."""
    long = math.hypot(b[0] - a[0], b[1] - a[1])
    dx, dz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
    return (lambda s, y, d=0.0: (a[0] + dx * s - dz * d, y, a[1] + dz * s + dx * d)), long


def stick(k, m, p, q, w):
    k.pipe(m, [p, q], w * 0.72, 4, caps=False, angle=20)


def covered(k, m, a, b, deck, eave, ridge, half, rnd, flowers=None, bay=3.0, legs=6.0, foot=-2.0, over=0.75, hips=(0, 0), stone=None):
    """A stretch of covered bridge: its floor on trestles, boards up to the hand, posts, a tiled roof open to look up into; flowers all along it."""
    wood, plank, roof = m
    P, long = way(a, b)
    k.poly(plank, P(0, deck, -half), P(long, deck, -half), P(long, deck, half), P(0, deck, half))
    k.poly(wood, P(0, deck - 0.45, -half), P(long, deck - 0.45, -half), P(long, deck - 0.45, half), P(0, deck - 0.45, half))
    n = max(1, round(long / 6))
    for c in (-1, 1):
        for d, y0, y1 in ((half + 0.06, deck - 0.6, deck + 1.05), (half - 0.06, deck, deck + 1.05)):
            k.grid(plank, [[P(long * i / n, y, c * d) for i in range(n + 1)] for y in (y0, y1)], angle=20)
        k.poly(wood, P(0, deck + 1.05, c * (half - 0.16)), P(long, deck + 1.05, c * (half - 0.16)), P(long, deck + 1.05, c * (half + 0.16)), P(0, deck + 1.05, c * (half + 0.16)))
        k.grid(wood, [[P(s, y, c * d) for s in (0, long)] for y, d in ((eave - 0.05, half + 0.14), (eave - 0.35, half + 0.14), (eave - 0.35, half - 0.14), (eave - 0.05, half - 0.14))], angle=20)
        g0, g1 = hips
        k.poly(roof, P(-0.3, eave - 0.3, c * (half + over)), P(long + 0.3, eave - 0.3, c * (half + over)), P(long + 0.3 - g1, ridge, 0), P(-0.3 + g0, ridge, 0))
        k.poly(wood, P(-0.2, eave - 0.45, c * (half + over)), P(long + 0.2, eave - 0.45, c * (half + over)), P(long + 0.2 - g1, ridge - 0.2, 0), P(-0.2 + g0, ridge - 0.2, 0))
        k.poly(wood, P(-0.3, eave - 0.3, c * (half + over)), P(long + 0.3, eave - 0.3, c * (half + over)), P(long + 0.3, eave - 0.48, c * (half + over)), P(-0.3, eave - 0.48, c * (half + over)))
        if flowers:
            step = 0.75
            count = round(long / step)
            for i in range(count):
                s = (i + 0.5) * step
                f = flowers[rnd.choice((0, 0, 0, 1, 1, 2, 3))]
                h, o, r = rnd.uniform(0.45, 0.75), rnd.uniform(0.24, 0.42), 0.46
                k.grid(f, [[P(s + q * r, deck + 1.0 + y, c * (half + d)) for q in (-1, 1)] for y, d in ((rnd.uniform(0.18, 0.42), 0.1), (0.05, o + 0.1), (-h, 0.12))], angle=60)
    for e, g in ((-0.3, hips[0]), (long + 0.3, -hips[1])):
        if g:
            k.poly(roof, P(e, eave - 0.3, -half - over), P(e, eave - 0.3, half + over), P(e + g, ridge, 0))
        else:
            k.poly(plank, P(e * 0.6, eave - 0.2, -half), P(e * 0.6, eave - 0.2, half), P(e * 0.6, ridge - 0.25, 0))
    n = max(1, round(long / bay))
    for i in range(n + 1):
        s = min(long - 0.12, max(0.12, long * i / n))
        for c in (-1, 1):
            k.grid(wood, [[P(s + u, y, c * half + v) for u, v in ((-0.12, -0.12), (0.12, -0.12), (0.12, 0.12), (-0.12, 0.12))] for y in (deck, eave)], True, 20)
            stick(k, wood, P(s, eave - 1.0, c * (half - 0.1)), P(s, eave - 0.1, c * (half - 1.0)), 0.13)
        k.grid(wood, [[P(s + u, y, d) for d in (-half, half)] for u, y in ((-0.1, eave), (-0.1, eave - 0.25), (0.1, eave - 0.25), (0.1, eave))], True, 20)
    n = max(1, round(long / legs))
    for i in range(n):
        s = long * (i + 0.5) / n
        if stone and i % 3 == 1:
            k.box(stone, (1.3, deck - 0.6 - foot, 2 * half + 0.8), (0, foot, 0), lambda u, y, d: P(s + u, y, d))
            continue
        k.grid(wood, [[P(s + u, y, d) for d in (-half - 0.5, half + 0.5)] for u, y in ((-0.2, deck - 0.6), (-0.2, deck - 1.0), (0.2, deck - 1.0), (0.2, deck - 0.6))], True, 20)
        for c in (-1, 1):
            stick(k, wood, P(s, deck - 0.9, c * (half - 0.1)), P(s, foot, c * (half + 0.7)), 0.34)
            stick(k, wood, P(s, deck - 0.9, c * (half - 0.1)), P(s + 1.9, foot + 1.2, c * (half + 0.4)), 0.26)
            stick(k, wood, P(s, deck - 0.9, c * (half - 0.1)), P(s - 1.9, foot + 1.2, c * (half + 0.4)), 0.26)
        stick(k, wood, P(s, foot + 2.2, -half - 0.4), P(s, deck - 1.0, half), 0.2)


# ------------------------------------------------------------------------ the Chapel Bridge
def chapel_bridge():
    # x east, z south, 0 the water. From the chapel on the north bank slantwise over the river, a bend by the tower, another to the south quay.
    k = Kit()
    rnd = random.Random(4)
    wood, plank, tile, old = mat("cb_wood", 0x5C4030, 0.92), mat("cb_plank", 0x75563F, 0.94), mat("cb_tile", 0x96543A, 0.9), mat("cb_old", 0x7D5B45, 0.93)
    stone, pale, dark = mat("cb_stone", 0xB0A58E, 0.95), mat("cb_pale", 0xC8BDA6, 0.92), mat("cb_dark", 0x221E1C, 0.6)
    pink = [mat("cb_pink", 0xD13C8C, 0.85), mat("cb_rose", 0xE07AB4, 0.85), mat("cb_leaf", 0x4E7A3A, 0.9), mat("cb_white", 0xEDE6E8, 0.85)]
    m, t = (wood, plank, old), (wood, plank, tile)
    A, B, C, D, E = (52.4, -35.8), (44.0, -23.4), (-23.6, 77.0), (-66.0, 105.4), (-64.2, 119.4)
    B2, D2 = (-50.0, 94.7), (-66.0, 105.4)
    covered(k, m, B, C, 3.2, 6.0, 8.2, 2.3, rnd, pink, stone=stone)
    covered(k, m, C, B2, 3.2, 6.0, 8.2, 2.3, rnd, pink, stone=stone)
    covered(k, t, B2, D2, 3.2, 6.4, 9.4, 2.7, rnd, pink, stone=stone, hips=(3.0, 0))
    covered(k, t, D2, E, 3.2, 6.4, 9.4, 2.7, rnd, pink, stone=stone, hips=(0, 3.0))
    # (The high roof over its northern head, and little balls on its ends.)
    covered(k, m, A, B, 3.2, 7.2, 12.4, 3.0, rnd, pink, legs=7, over=1.2, hips=(1.6, 4.2))
    P, long = way(A, B)
    for s in (1.6, long - 4.0):
        k.pipe(wood, [P(s, 12.2), P(s, 14.4)], 0.07, 4)
        k.ball(wood, 0.26, P(s, 13.4), segs=6, rings=4)
    P, long = way(D2, E)
    k.box(stone, (3.0, 5, 6.4), (0, -2, 0), lambda u, y, d: P(long + 1.0 + u, y, d))
    P, long = way(A, B)
    k.box(stone, (3.0, 5, 7.0), (0, -2, 0), lambda u, y, d: P(-1.0 + u, y, d))

    # The Water Tower: eight sides of rough stone standing in the river, a gallery of boards, a steep roof with four little dormers.
    X, Z, R, T = -15.5, 81.3, 8.1, math.radians(27)
    at = lambda prof, m_, a=20: k.turned(m_, prof, 8, (X, 0, Z), turn=T, angle=a)
    at([(R + 0.5, -4), (R + 0.35, 0.8), (R + 0.1, 1.2)] + [(R - 0.02 * i, 1.2 + 3.9 * i) for i in range(1, 6)] + [(R - 0.1, 21.6)], stone)
    at([(R + 0.35, 0.8), (R + 0.6, 1.0), (R + 0.1, 1.3)], pale)
    at([(R - 0.1, 21.0), (R + 0.9, 22.4), (R + 1.0, 22.6), (R + 1.0, 25.4), (R + 0.2, 25.4)], plank)
    for y in (22.5, 23.9, 25.0):
        at([(R + 1.0, y), (R + 1.12, y), (R + 1.12, y + 0.22), (R + 1.0, y + 0.22)], wood)
    at([(R + 1.9, 25.0), (R + 1.7, 25.3), (R - 0.6, 29.4), (R * 0.52, 34.4), (R * 0.2, 38.4), (0.75, 39.6)], old)
    at([(R + 1.9, 25.0), (R + 0.6, 25.3)], wood)
    at([(0.95, 39.2), (0.95, 40.2), (0.05, 41.2)], old)
    k.pipe(wood, [(X, 41, Z), (X, 43.2, Z)], 0.06, 4)
    k.ball(mat("cb_gold", 0xD8B050, 0.4, 0.6), 0.2, (X, 42.4, Z), segs=6, rings=4)
    ap = math.cos(TAU / 16)
    for i in range(8):
        a = T + TAU * (i + 0.5) / 8
        F = facing(X + R * ap * math.cos(a), Z + R * ap * math.sin(a), math.cos(a), math.sin(a))
        for s in (-3.1, -1.55, 0, 1.55, 3.1):
            upright(k, wood, F, s, 21.4, 25.2, 0.2, 0.3, 1.08)
        for s, y, w, h in ((-0.34, 17.6, 0.26, 2.0), (0.34, 17.6, 0.26, 2.0)) if i % 2 == 0 else ((0, 12.0, 0.2, 1.3), (0, 6.4, 0.2, 1.3)):
            k.poly(pale, F(s - w - 0.12, y - 0.12, 0.05), F(s + w + 0.12, y - 0.12, 0.05), F(s + w + 0.12, y + h + 0.12, 0.05), F(s - w - 0.12, y + h + 0.12, 0.05))
            k.poly(dark, F(s - w, y, 0.09), F(s + w, y, 0.09), F(s + w, y + h, 0.09), F(s - w, y + h, 0.09))
        # (Its corners in bigger stones.)
        c = T + TAU * i / 8
        for j in range(12):
            G = facing(X + (R + 0.02 - 0.008 * j) * math.cos(c), Z + (R + 0.02 - 0.008 * j) * math.sin(c), math.cos(c), math.sin(c))
            o = 0.75 if j % 2 else 0.45
            y = 1.7 + j * 1.6
            k.grid(pale, [[G(-o, yy, -o * 0.414 + 0.05), G(0, yy, 0.06), G(o, yy, -o * 0.414 + 0.05)] for yy in (y, y + 1.1)], angle=20)
        if i % 2 == 0:
            G = facing(X + 3.4 * math.cos(a), Z + 3.4 * math.sin(a), math.cos(a), math.sin(a))
            k.box(plank, (0.9, 1.3, 1.6), (0, 34.2, 0.0), G)
            k.poly(dark, G(-0.3, 34.5, 0.82), G(0.3, 34.5, 0.82), G(0.3, 35.2, 0.82), G(-0.3, 35.2, 0.82))
            k.add(old, [G(-0.7, 35.4, 1.1), G(0.7, 35.4, 1.1), G(0, 36.2, 1.1), G(-0.7, 35.4, -1), G(0.7, 35.4, -1), G(0, 36.2, -1)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
    return k.node("chapel-bridge", 4.0, 0.42, 14, False)


# ------------------------------------------------------------------------ the Spreuer Bridge
def spreuer_bridge():
    # x east, z south, 0 the water, from its bend. A short straight stretch to the mills, a longer one slantwise over the weir, a red chapel on its pier.
    k = Kit()
    rnd = random.Random(9)
    wood, plank, tile, old = mat("sp_wood", 0x55402F, 0.92), mat("sp_plank", 0x7C5B40, 0.94), mat("sp_tile", 0x9A5E40, 0.9), mat("sp_old", 0x8A6A48, 0.93)
    stone, red, lead, dark, gold = mat("sp_stone", 0xB9B0A0, 0.95), mat("sp_red", 0x8E3B38, 0.85), mat("sp_lead", 0x9A7E70, 0.8), mat("sp_dark", 0x231F1C, 0.6), mat("sp_gold", 0xD8B050, 0.4, 0.6)
    A, B, C = (35.1, 0.0), (0.0, 0.0), (-30.0, 46.0)
    covered(k, (wood, plank, old), A, B, 3.4, 6.4, 9.0, 2.5, rnd, None, legs=40, hips=(1.5, 0))
    covered(k, (wood, plank, tile), B, C, 3.4, 6.6, 9.4, 2.6, rnd, None, legs=80, hips=(0, 1.5))
    P, long = way(B, C)
    Q, short = way(A, B)
    for F, s in ((P, 0.5), (P, long * 0.45), (P, long - 1.5), (Q, short * 0.5), (Q, 1.0)):
        k.grid(stone, [[F(s + u, y, d) for u, d in ((-0.9, -3.0), (0, -4.4), (0.9, -3.0), (0.9, 3.0), (0, 4.4), (-0.9, 3.0))] for y in (-3, 2.0)], True, 20, True)
        for c in (-1, 1):
            for e in (-1, 1):
                stick(k, wood, F(s + e * 0.7, 1.2, c * 2.3), F(s + e * 5.6, 3.0, c * 2.3), 0.36)
    s = long * 0.45
    for y0, y1, r, m in ((2.0, 3.6, 1.0, stone), (3.6, 7.4, 1.15, red)):
        k.turned(m, [(r, y0), (r, y1)], 6, P(s, 0, 3.5), angle=20)
    k.turned(lead, [(1.65, 7.2), (1.1, 8.0), (0.6, 9.4), (0.34, 11.0), (0.05, 14.4)], 6, P(s, 0, 3.5), angle=20)
    k.ball(gold, 0.16, P(s, 14.6, 3.5), segs=6, rings=4)
    return k.node("spreuer-bridge", 4.0, 0.42, 14, False)


# ------------------------------------------------------------------------ the Jesuit Church
def onion(k, m, gold, x, z, y, r, tall, n=16):
    """A green onion on a drum, its ribs, a ball and a cross on it."""
    prof = [(r * 0.86, 0), (r * 0.9, 0.05), (r * 1.12, 0.16), (r * 1.2, 0.28), (r * 1.08, 0.42), (r * 0.78, 0.55), (r * 0.42, 0.68), (r * 0.18, 0.8), (r * 0.1, 0.94), (0.05, 1.0)]
    k.turned(m, [(q, y + h * tall) for q, h in prof], n, (x, 0, z), angle=40)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(m, [(x + q * 1.015 * math.cos(a), y + h * tall, z + q * 1.015 * math.sin(a)) for q, h in prof[1:8]], 0.09, 3, caps=False)
    k.ball(gold, 0.42, (x, y + tall + 0.3, z), segs=8, rings=5)
    k.pipe(gold, [(x, y + tall, z), (x, y + tall + 4.4, z)], 0.09, 4)
    k.box(gold, (0.12, 0.2, 1.5), (x, y + tall + 2.7, z))
    k.pipe(gold, [(x, y + tall + 2.8 + 0.6 * math.sin(TAU * i / 8), z + 0.6 * math.cos(TAU * i / 8)) for i in range(9)], 0.05, 3, caps=False)


def jesuit_church():
    # +x looks over the Reuss: a front of white plaster and grey stone between two towers under green onions, a long brown roof behind.
    k = Kit()
    white, grey, dark, roof = mat("je_white", 0xE9E5DB, 0.93), mat("je_grey", 0xA9A79C, 0.93), mat("je_dark", 0x2C3136, 0.4, 0.2), mat("je_roof", 0x6B4D3F, 0.9)
    green, gold, red, door = mat("je_green", 0x6FA08C, 0.7, 0.15), mat("je_gold", 0xE0B64A, 0.3, 0.7), mat("je_red", 0x9E4634, 0.85), mat("je_door", 0x3E3A32, 0.9)
    X, W, T = 28.0, 15.8, 6.4
    F = facing(X, 0, 1, 0)
    # The front: five bays between flat columns, in two orders, each with its cornice.
    k.box(grey, (0.0 + 56.0, 1.2, 0.0 + 30.4), (0.0, 0.0, 0.0))
    wall(k, white, F, -W, W, 0, 27.4, 0, 4)
    for c in (-1, 1):
        S = facing(X - T / 2, c * W, 0, c)
        wall(k, white, S, -T / 2, T / 2, 0, 27.4, 0, 4)
        B = facing(X - T, c * (W - 4.8), -1, 0)
        wall(k, white, B, -4.8, 4.8, 12, 27.4, 0, 4)
    columns = [-15.1, -13.9, -9.6, -8.4, -4.5, -3.3, 3.3, 4.5, 8.4, 9.6, 13.9, 15.1]
    def orders(G, cols, a, b):
        for s in cols:
            for y0, y1 in ((1.2, 12.4), (15.6, 24.6)):
                upright(k, grey, G, s, y0, y1, 0.95, 0, 0.38)
                k.box(grey, (1.25, 0.9, 0.75), (s, y0, 0.24), G)
                k.box(grey, (1.2, 0.35, 0.6), (s, y1 - 1.2, 0.24), G)
                k.box(grey, (1.4, 0.8, 0.7), (s, y1 - 0.8, 0.24), G, 1.12)
        for y, h, d in ((12.4, 0.7, 0.45), (13.1, 0.7, 0.3), (13.8, 0.45, 0.95), (14.25, 0.3, 1.2), (14.55, 0.9, 0.2), (24.6, 0.8, 0.45), (25.4, 0.7, 0.3), (26.1, 0.5, 1.0), (26.6, 0.35, 1.35), (0, 1.2, 0.4)):
            ledge(k, grey, G, a - d * 0.5, b + d * 0.5, y, h, 0, d)
    orders(F, columns, -W, W)
    for c in (-1, 1):
        orders(facing(X - T / 2, c * W, 0, c), (-2.4, 2.4), -T / 2, T / 2)
    # (Doors under shells, windows over them; tall round-headed windows upstairs, the middle one an oval.)
    for s, w, h in ((-11.75, 1.0, 3.4), (-6.45, 1.0, 3.4), (0, 1.7, 5.0), (6.45, 1.0, 3.4), (11.75, 1.0, 3.4)):
        k.poly(door, F(s - w, 0.4, 0.08), F(s + w, 0.4, 0.08), F(s + w, h, 0.08), F(s - w, h, 0.08))
        for q in (-w - 0.25, w + 0.25):
            upright(k, grey, F, s + q, 0.4, h + 0.3, 0.45, 0, 0.35)
        ledge(k, grey, F, s - w - 0.6, s + w + 0.6, h + 0.3, 0.4, 0, 0.6)
        if s:
            k.poly(grey, F(s - w, h + 0.8, 0.12), F(s + w, h + 0.8, 0.12), *[F(s + w * math.cos(math.pi * i / 6), h + 0.8 + w * math.sin(math.pi * i / 6), 0.12) for i in range(1, 6)])
            k.box(grey, (1.9, 2.2, 0.22), (s, 6.6, 0.1), F)
            k.poly(dark, F(s - 0.85, 9.6, 0.1), F(s + 0.85, 9.6, 0.1), F(s + 0.85, 11.4, 0.1), F(s + 0.45, 11.9, 0.1), F(s - 0.45, 11.9, 0.1), F(s - 0.85, 11.4, 0.1))
            k.pipe(grey, [F(s - 1.0, 9.4, 0.12), F(s - 1.0, 11.5, 0.12), F(s - 0.5, 12.05, 0.12), F(s + 0.5, 12.05, 0.12), F(s + 1.0, 11.5, 0.12), F(s + 1.0, 9.4, 0.12)], 0.16, 4, caps=False)
            ledge(k, grey, F, s - 1.25, s + 1.25, 9.2, 0.3, 0, 0.35)
            bowed(k, dark, grey, F, s, 16.8, 22.4, 0.95, 0.3, True, 6)
    k.pipe(grey, [F(2.6 * math.cos(math.pi * i / 6), 5.6 + 1.2 * math.sin(math.pi * i / 6), 0.35) for i in range(7)], 0.24, 4)
    k.poly(grey, F(-1.3, 7.2, 0.12), F(1.3, 7.2, 0.12), F(1.3, 10.6, 0.12), *[F(1.3 * math.cos(math.pi * i / 6), 10.6 + 1.3 * math.sin(math.pi * i / 6), 0.12) for i in range(1, 6)], F(-1.3, 10.6, 0.12))
    k.poly(dark, F(-0.8, 7.6, 0.16), F(0.8, 7.6, 0.16), F(0.8, 10.4, 0.16), F(0, 11.2, 0.16), F(-0.8, 10.4, 0.16))
    k.turned(white, [(0.5, 7.6), (0.38, 9.0), (0.45, 9.8), (0.2, 10.1), (0.27, 10.5), (0.05, 10.8)], 8, F(0, 0, 0.3), angle=50)
    oval = lambda q, d: [F(1.25 * q * math.cos(TAU * i / 16), 19.6 + 2.5 * q * math.sin(TAU * i / 16), d) for i in range(16)]
    k.poly(dark, *oval(1.0, 0.1))
    k.grid(grey, [oval(1.0, 0.1), oval(1.0, 0.32), oval(1.26, 0.32), oval(1.28, 0)], True, 25)
    # The gable between the towers: a bow, a round window in it, and a little storey with a clock on its top, scrolls beside it.
    bow = [(7.4 * math.cos(math.pi * i / 14), 27.2 + 4.4 * math.sin(math.pi * i / 14)) for i in range(15)]
    k.poly(white, *[F(a, b, 0.0) for a, b in bow])
    k.poly(white, *[F(a, b, -1.4) for a, b in bow])
    k.grid(grey, [[F(a * q, 27.2 + (b - 27.2) * q, d) for a, b in bow] for q, d in ((0.93, 0), (0.93, 0.7), (1.04, 0.7), (1.04, -1.4))], angle=30)
    ring = lambda q, d: [F(1.0 * q * math.cos(TAU * i / 12), 29.2 + 1.0 * q * math.sin(TAU * i / 12), d) for i in range(12)]
    k.poly(dark, *ring(1.0, 0.1))
    k.grid(grey, [ring(1.0, 0.1), ring(1.0, 0.3), ring(1.3, 0.3), ring(1.3, 0)], True, 25)
    k.box(white, (3.6, 4.6, 1.3), (0, 31.0, -0.65), F)
    for s in (-1.75, 1.75):
        upright(k, grey, F, s, 31.4, 35.2, 0.55, 0, 0.3)
        c = 1 if s > 0 else -1
        k.pipe(grey, [F(s + c * (0.4 + 2.2 * t * t), 34.6 - 3.4 * t, -0.3) for t in (0, 0.25, 0.5, 0.75, 1)], 0.42, 5)
    ledge(k, grey, F, -2.3, 2.3, 35.2, 0.4, -1.3, 0.5)
    k.add(grey, [F(a, b, d) for d in (0.5, -1.3) for a, b in ((-2.3, 35.6), (2.3, 35.6), (0, 37.2))], [(0, 1, 2), (3, 4, 5), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
    clockface(k, white, grey, dark, F, 33.4, 1.05, 0.05)
    k.ball(gold, 0.3, F(0, 37.6, -0.4), segs=6, rings=4)

    # The towers above the cornice: a belfry with an arched opening on each side, flat columns on its corners, the onion.
    for c in (-1, 1):
        x, z = X - T / 2, c * (W - 4.85)
        for name, G, half in onto(x - 3.3, x + 3.3, z - 3.6, z + 3.6):
            wall(k, white, G, -half, half, 26.8, 38.4, 0, 4)
            bowed(k, dark, grey, G, 0, 29.8, 35.6, 1.05, 0.3, False, 6)
            for y in (30.6, 31.6, 32.6, 33.6):
                ledge(k, grey, G, -1.0, 1.0, y, 0.18, 0.05, 0.16)
            for s in (-half + 0.55, half - 0.55):
                upright(k, grey, G, s, 27.6, 36.6, 0.9, 0, 0.28)
            for y, h, d in ((26.95, 0.7, 0.35), (36.6, 0.5, 0.35), (37.1, 0.5, 0.2), (37.6, 0.45, 0.8), (38.05, 0.35, 1.15)):
                ledge(k, grey, G, -half - d, half + d, y, h, 0, d)
        k.box(green, (7.4, 0.5, 8.0), (x, 38.4, z), None, 0.86)
        k.turned(green, [(3.0, 38.8), (2.9, 40.4), (3.2, 40.6), (3.2, 40.9)], 16, (x, 0, z), angle=25)
        onion(k, green, gold, x, z, 40.7, 3.0, 9.6)

    # The church itself: aisles with round windows, a lean-to roof, scrolls up to the nave's half-round windows, the great roof, a red turret.
    A, N, x0, x1, cz = 14.6, 9.4, -19.0, X - T, 1.0
    for c in (-1, 1):
        G, H = facing((x0 + x1) / 2, cz + c * A, 0, c), facing((x0 + x1) / 2, cz + c * N, 0, c)
        half = (x1 - x0) / 2
        wall(k, white, G, -half, half, 0, 10.4, 0, 4)
        wall(k, white, H, -half, half, 12, 19.4, 0, 4)
        ledge(k, grey, G, -half, half, 10.0, 0.5, 0, 0.4)
        ledge(k, grey, G, -half, half, 0, 1.0, 0, 0.25)
        ledge(k, grey, H, -half, half, 18.9, 0.6, 0, 0.6)
        k.poly(roof, G(-half, 10.4, 0.6), G(half, 10.4, 0.6), G(half, 13.6, N - A), G(-half, 13.6, N - A))
        n = 6
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            o = lambda q, d: [G(s + 1.05 * q * math.cos(TAU * j / 12), 6.6 + 1.05 * q * math.sin(TAU * j / 12), d) for j in range(12)]
            k.poly(dark, *o(1.0, 0.06))
            k.grid(grey, [o(1.0, 0.06), o(1.0, 0.2), o(1.3, 0.2), o(1.3, 0)], True, 25)
            k.poly(dark, H(s - 1.5, 14.6, 0.06), H(s + 1.5, 14.6, 0.06), *[H(s + 1.5 * math.cos(math.pi * j / 6), 15.6 + 1.7 * math.sin(math.pi * j / 6), 0.06) for j in range(7)])
            k.pipe(grey, [H(s + 1.65 * math.cos(math.pi * j / 6), 15.6 + 1.85 * math.sin(math.pi * j / 6), 0.1) for j in range(7)], 0.18, 4, caps=False)
        for i in range(n + 1):
            s = mix(-half, half, i / n)
            upright(k, grey, G, s, 0, 10, 0.7, 0, 0.25)
            curve = [(N - A + 4.6, 11.4), (N - A + 3.4, 12.6), (N - A + 2.2, 13.8), (N - A + 1.0, 16.2), (N - A + 0.4, 18.6), (N - A, 18.9), (N - A, 11.4)]
            for e in (-0.4, 0.4):
                k.poly(white, *[G(s + e, y, d) for d, y in curve])
            k.grid(grey, [[G(s + e, y + 0.04, d) for d, y in curve[:6]] for e in (-0.45, 0.45)], angle=60)
    k.poly(white, (x0, 0, cz - A), (x0, 0, cz + A), (x0, 10.4, cz + A), (x0, 13.6, cz + N), (x0, 19.4, cz + N), (x0, 19.4, cz - N), (x0, 13.6, cz - N), (x0, 10.4, cz - A))
    slated(k, roof, x0 - 0.4, x1 + 0.6, cz - N - 0.9, cz + N + 0.9, 19.2, 29.4, 7.0)
    slated(k, roof, x1 - 2, X - 0.6, -7.2, 7.2, 23.0, 29.6, 1.0)
    apse = [(x0 - 9.4 * math.sin(math.pi * i / 8) * (1 if 0 < i < 8 else 0), cz - 7.6 * math.cos(math.pi * i / 8)) for i in range(9)]
    k.grid(white, [[(x, y, z) for x, z in apse] for y in (0, 5, 10, 15.4)], angle=30)
    k.grid(roof, [[(x - (0.5 if x < x0 else 0), 15.2, z) for x, z in apse], [(x0 + 0.2, 22.0, cz)] * 9], angle=40)
    for i in (2, 4, 6):
        a = math.pi * i / 8
        G = facing(x0 - 9.2 * math.sin(a), cz - 7.5 * math.cos(a), -math.sin(a), -math.cos(a))
        bowed(k, dark, grey, G, 0, 5.6, 12.4, 1.0, 0.24, True, 6)
    k.turned(red, [(1.0, 25.5), (1.0, 32.4), (1.35, 32.6), (1.35, 32.9), (0.8, 33.3), (0.75, 34.4), (1.05, 34.6), (1.15, 35.2), (0.7, 36.0), (0.2, 36.8), (0.05, 38.6)], 8, (x0 + 7.4, 0, cz), angle=35)
    # The balustrade by the water and the steps down through it.
    for a, b in ((-22, -7), (7, 22)):
        G = facing(X + 13.0, (a + b) / 2, 1, 0)
        ledge(k, grey, G, a - (a + b) / 2, b - (a + b) / 2, 0.95, 0.2, -0.36, 0)
        ledge(k, grey, G, a - (a + b) / 2, b - (a + b) / 2, 0.0, 0.25, -0.36, 0)
        for s in spread(a - (a + b) / 2, b - (a + b) / 2, 0.75):
            upright(k, grey, G, s, 0.2, 0.96, 0.24, -0.28, -0.06)
    return k.node("jesuit-church-lucerne", 5.0, 0.45, 16)


# ------------------------------------------------------------------------ the Hofkirche
def hofkirche():
    # +x looks down the steps to the lake: two Gothic towers with needle spires, a grey Renaissance front between them, a long church behind.
    k = Kit()
    rough, pale, front, dark = mat("ho_stone", 0xB9AD90, 0.95), mat("ho_pale", 0xCFC5AC, 0.93), mat("ho_front", 0xC3C6C4, 0.9), mat("ho_dark", 0x262B30, 0.4, 0.2)
    white, roof, spire, gold, door = mat("ho_white", 0xE4DECF, 0.93), mat("ho_roof", 0x74503F, 0.9), mat("ho_spire", 0x6E7270, 0.8, 0.1), mat("ho_gold", 0xE0B64A, 0.3, 0.7), mat("ho_door", 0x2F2A26, 0.9)
    X = 36.0
    for c in (-1, 1):
        z, x, r = c * 9.7, X - 4.8, 4.7
        for name, F, half in onto(x - r, x + r, z - r, z + r):
            wall(k, rough, F, -half, half, -2, 34.0, 0, 4)
            for y in (12.4, 24.0, 33.4):
                ledge(k, pale, F, -half - 0.2, half + 0.2, y, 0.4, 0, 0.3)
            for s in (-1.75, 1.75):
                lancet(k, pale, dark, F, s, 25.6, 31.6, 1.05, 0.28)
                upright(k, pale, F, s, 25.6, 30.2, 0.14, 0.05, 0.2)
                for y in (26.6, 27.6, 28.6):
                    ledge(k, pale, F, s - 1.0, s + 1.0, y, 0.12, 0.05, 0.16)
            for s in (-half + 0.35, half - 0.35):
                for j in range(14):
                    k.box(pale, (0.9 if j % 2 else 0.6, 1.0, 0.1), (s, -0.6 + j * 2.4, 0.03), F)
            k.poly(dark, F(-0.28, 18.4, 0.06), F(0.28, 18.4, 0.06), F(0.28, 20.4, 0.06), F(-0.28, 20.4, 0.06))
        # The spire: four skirts at its foot, then eight sides up to a ball and a star.
        rows = []
        for y, q, e in ((33.8, r + 0.7, 0.0), (35.4, r - 0.1, 0.16), (38.4, r * 0.74, 0.55), (42.6, r * 0.52, 0.85), (50.0, r * 0.33, 1.0), (58.0, r * 0.18, 1.0), (66.0, 0.16, 1.0)):
            row = []
            for i in range(16):
                a = TAU * i / 16
                sq = 1 / max(abs(math.cos(a)), abs(math.sin(a)))
                b = (a + TAU / 16) % (TAU / 8) - TAU / 16
                oc = math.cos(TAU / 16) / math.cos(b) * 1.08
                l = q * mix(sq, oc, e)
                row.append((x + l * math.cos(a), y, z + l * math.sin(a)))
            rows.append(row)
        k.grid(spire, rows, True, 25)
        for a in range(4):
            G = facing(x + 3.0 * math.cos(TAU * a / 4), z + 3.0 * math.sin(TAU * a / 4), math.cos(TAU * a / 4), math.sin(TAU * a / 4))
            for y, d in ((39.2, 0.2), (45.0, -0.9)):
                k.poly(dark, G(-0.3, y, d + 0.5), G(0.3, y, d + 0.5), G(0, y + 1.0, d + 0.3))
        for u in (-1, 1):
            for v in (-1, 1):
                k.pipe(gold, [(x + u * (r + 0.6), 34.0, z + v * (r + 0.6)), (x + u * (r + 1.6), 34.3, z + v * (r + 1.6))], 0.1, 4, 0.03)
        k.ball(gold, 0.5, (x, 66.2, z), segs=8, rings=5)
        k.pipe(gold, [(x, 66, z), (x, 69.4, z)], 0.08, 4)
        k.box(gold, (0.12, 0.18, 1.7), (x, 68.0, z))
    # The front between them: a great arch under rough-cut blocks, two tall windows, a rose and a saint, the clock in its scrolled gable.
    F = facing(X - 0.9, 0, 1, 0)
    k.arch(front, F, -5.1, 5.1, 0, 9.4, 0, 2.7, 4.6, 0, 1.4, 10)
    k.poly(door, F(-2.8, 0, -1.3), F(2.8, 0, -1.3), F(2.8, 7.6, -1.3), F(-2.8, 7.6, -1.3))
    for j in range(9):
        ledge(k, pale, F, -5.1, -3.0, 0.9 + j * 0.95, 0.08, 0, 0.05)
        ledge(k, pale, F, 3.0, 5.1, 0.9 + j * 0.95, 0.08, 0, 0.05)
    wall(k, front, F, -5.1, 5.1, 9.4, 19.6, 0, 3)
    for s in (-4.6, -1.9, 1.9, 4.6):
        upright(k, front, F, s, 10.4, 18.0, 0.7, 0, 0.35)
        k.box(front, (1.0, 0.6, 0.6), (s, 10.2, 0.2), F)
        k.box(front, (1.0, 0.7, 0.6), (s, 17.3, 0.2), F, 1.15)
    for y, h, d in ((9.4, 0.5, 0.6), (18.0, 0.5, 0.4), (18.5, 0.7, 0.25), (19.2, 0.4, 0.9), (0, 0.7, 0.3)):
        ledge(k, front, F, -5.3 if y else -5.1, 5.3 if y else -2.8, y, h, 0, d)
    for s in (-3.25, 3.25):
        lancet(k, pale, dark, F, s, 10.8, 16.8, 0.8, 0.24)
        upright(k, pale, F, s, 10.8, 15.6, 0.12, 0.05, 0.16)
    o = lambda r, d: [F(r * math.cos(TAU * i / 14), 16.4 + r * math.sin(TAU * i / 14), d) for i in range(14)]
    k.poly(dark, *o(0.95, 0.08))
    k.grid(front, [o(0.95, 0.08), o(0.95, 0.34), o(1.25, 0.34), o(1.25, 0)], True, 25)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(front, [F(0.2 * math.cos(a), 16.4 + 0.2 * math.sin(a), 0.16), F(0.95 * math.cos(a), 16.4 + 0.95 * math.sin(a), 0.16)], 0.07, 3, caps=False)
    k.poly(dark, F(-0.75, 11.4, 0.08), F(0.75, 11.4, 0.08), F(0.75, 14.0, 0.08), F(0, 14.8, 0.08), F(-0.75, 14.0, 0.08))
    k.turned(gold, [(0.45, 11.4), (0.35, 12.8), (0.42, 13.4), (0.18, 13.7), (0.24, 14.0), (0.05, 14.3)], 8, F(0, 0, 0.35), angle=50)
    k.ball(gold, 0.8, F(0, 8.9, 0.2), (1, 1, 0.4) if False else (0.4, 1, 1), 8, 6)
    out = [(5.2, 19.6), (5.2, 20.4), (4.3, 20.6), (3.9, 21.6), (3.6, 23.0), (2.8, 24.4), (1.5, 25.4), (0, 25.8)]
    out = out + [(-a, b) for a, b in reversed(out[:-1])]
    k.poly(front, *[F(a, b, 0.0) for a, b in out])
    k.poly(front, *[F(a, b, -1.0) for a, b in out])
    k.grid(pale, [[F(a * q, 19.6 + (b - 19.6) * q, d) for a, b in out] for q, d in ((0.94, 0), (0.94, 0.5), (1.04, 0.5), (1.04, -1.0))], angle=35)
    clockface(k, white, front, gold, F, 22.4, 1.7, 0.05)
    k.box(front, (2.6, 1.2, 0.7), (0, 25.7, -0.2), F, 0.7)
    k.ball(front, 0.7, F(0, 27.0, -0.2), segs=8, rings=6)
    for s in (-4.7, 4.7):
        k.turned(front, [(0.3, 20.4), (0.6, 21.0), (0.7, 21.6), (0.35, 22.1), (0.5, 22.4), (0.05, 23.0)], 8, F(s, 0, -0.3), angle=40)

    # The church: aisles, the nave over them, its choir; plain plastered walls, brown tiles.
    A, N, x0, x1 = 14.3, 8.2, -26.0, X - 9.4
    m, half = (x0 + x1) / 2, (x1 - x0) / 2
    for c in (-1, 1):
        G, H = facing(m, c * A, 0, c), facing(m, c * N, 0, c)
        wall(k, white, G, -half, half, -3, 11.0, 0, 4)
        wall(k, white, H, -half, half, 14, 20.4, 0, 4)
        ledge(k, pale, G, -half, half, 10.5, 0.45, 0, 0.35)
        ledge(k, pale, H, -half, half, 19.9, 0.45, 0, 0.4)
        k.poly(roof, G(-half, 11.0, 0.7), G(half, 11.0, 0.7), G(half, 15.6, N - A), G(-half, 15.6, N - A))
        for s in spread(-half, half, 6.6):
            bowed(k, dark, pale, G, s, 3.6, 9.4, 1.15, 0.26, True, 6)
            bowed(k, dark, pale, H, s, 16.6, 19.4, 0.95, 0.2, False, 6)
    for x in (x0, x1):
        k.poly(white, (x, -3, -A), (x, -3, A), (x, 11.0, A), (x, 15.6, N), (x, 20.4, N), (x, 20.4, -N), (x, 15.6, -N), (x, 11.0, -A))
    slated(k, roof, x0 - 0.4, x1 + 6.0, -N - 0.8, N + 0.8, 20.2, 29.6, 6.0)
    choir = [(x0, -7.0), (x0 - 6.4, -7.0), (x0 - 10.6, -3.0), (x0 - 10.6, 3.0), (x0 - 6.4, 7.0), (x0, 7.0)]
    for i, (F, h) in enumerate(edges(choir)):
        if i == 5:
            continue
        wall(k, white, F, -h, h, -3, 16.4, 0, 4)
        ledge(k, pale, F, -h - 0.2, h + 0.2, 15.9, 0.45, 0, 0.35)
        bowed(k, dark, pale, F, 0, 6.0, 13.6, 1.1, 0.24, True, 6)
    k.grid(roof, [[(x * 1.0 - (0.5 if x < x0 else 0), 16.3, z * 1.08) for x, z in choir], [(x0 + 0.2, 23.4, 0)] * 6], angle=40)
    k.turned(spire, [(0.9, 27.5), (0.9, 32.0), (1.3, 32.2), (0.5, 34.6), (0.05, 39.0)], 8, (x0 + 5, 0, 0), angle=30)
    # The steps down to the town, two low arcades beside their head.
    for i in range(16):
        k.box(pale, (0.62 * (i + 1), 0.34, 15 + i * 0.35), (X + 7.0 + 0.31 * (i + 1), -0.34 * (i + 1), 0))
    k.box(pale, (7.2, 0.4, 15), (X + 3.5, -0.38, 0))
    for c in (-1, 1):
        cube(k, white, X + 0.6, X + 9.0, c * 9.0 - 1.5, c * 9.0 + 1.5, -3, 4.2, 4, False)
        slated(k, roof, X + 0.2, X + 9.6, c * 9.0 - 2.1, c * 9.0 + 2.1, 4.1, 5.8, 1.4)
        G = facing(X + 4.8, c * 7.5, 0, -c)
        for s in (-2.8, 0, 2.8):
            bowed(k, dark, pale, G, s, 0.2, 3.4, 1.0, 0.2, False, 6)
    return k.node("hofkirche-lucerne", 5.0, 0.45, 16, False)


BUILD = {"chapel-bridge": chapel_bridge, "spreuer-bridge": spreuer_bridge, "jesuit-church-lucerne": jesuit_church, "hofkirche-lucerne": hofkirche}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

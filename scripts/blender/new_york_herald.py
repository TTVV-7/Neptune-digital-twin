"""Herald Square for City Drive (new-york.py makes them): the great department store's old building, its white stone front on Broadway with columns and green
bay windows three floors high, its brick sides on 34th and 35th Street, the door with the four stone women on 34th and the little corner building under its
billboard; the store's Christmas lights; and the clock with Minerva and her bell-ringers in the square. (No shop's name on anything: the signs say HERALD SQUARE.)
Metres, y up, +x out over the square, +z to the right of that; the store's walls are on its mapped outline, from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_corners import Walls, course, spread, windows  # noqa: E402
from new_york_harbor import SIGN, letter, words  # noqa: E402
from new_york_midtown import aside, entablature, flat, y  # noqa: E402
from new_york_uptown import rounded  # noqa: E402
from new_york_waterside import corinthian, flown  # noqa: E402
import sculpt  # noqa: E402

g = GROUND
# The outline as the store's light shape has it (scripts/new-york/shapes): ( x uptown, z towards Broadway ), and this model's middle and way out there.
MIDDLE, OUT = (5.75, 138.25), (0.35968, 0.93307)


def own(x, z):
    a, b = x - MIDDLE[0], z - MIDDLE[1]
    return a * OUT[0] + b * OUT[1], -a * OUT[1] + b * OUT[0]


def wall(left, right, d=0.0):
    """The wall between two corners of that outline, as seen from the street, and how long it is: s from its left end."""
    a, b = own(*left), own(*right)
    long = math.dist(a, b)
    t = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
    n = (-t[1], t[0])
    return Frame((a[0] + n[0] * d, 0, a[1] + n[1] * d), t, n), long


# The floors: the shop windows, two of white stone, three behind the columns, the arched one, the cornice.
SHOP, LEDGE, ORDER, HEAD, ATTIC, TOP, ROOF = 8.4, 17.1, 17.8, 32.4, 34.3, 40.0, 42.8


class Stuff:
    """What it's made of."""

    def __init__(self, k):
        self.k = k
        self.stone, self.white = mat("hs_stone", 0xCFC7B8, 0.8), mat("hs_white", 0xDCD6CA, 0.75)
        self.brick, self.green, self.copper = mat("hs_brick", 0x8A5A4B, 0.9), mat("hs_green", 0x47615A, 0.6), mat("hs_copper", 0x3D5A50, 0.6)
        self.pane, self.warm = mat("hs_pane", 0x5F7079, 0.12, 0.3), mat("hs_room_door_beam_w", 0xD9AE6C, 0.3)
        self.dark, self.iron, self.gold = mat("hs_dark", 0x33302C, 0.55, 0.2), mat("hs_iron", 0x2B3230, 0.6, 0.3), mat("hs_gold", 0xE3B455, 0.38, 0.45)
        self.show, self.lamp = mat("hs_show_beam_w", 0xF6D9A4, 0.4), mat("hs_lamp_beam_w", 0xFFE9C4, 0.4)
        self.goods = [mat("hs_goods%d" % i, c, 0.7) for i, c in enumerate((0xB3272F, 0x2F5C4A, 0xE9E2D2, 0x33466F, 0xC99A3F))]
        self.dice = random.Random(34)

    def glass(self, share=0.3):
        return self.warm if self.dice.random() < share else self.pane


def joints(S, m, F, s0, s1, v0, v1, d=0.0, each=0.73, cut=0.06, deep=0.05, back=None):
    """Wall in long courses with a groove between each two."""
    n = max(1, round((v1 - v0) / each))
    rows = []
    for i in range(n):
        a, b = mix(v0, v1, i / n), mix(v0, v1, (i + 1) / n)
        rows += [(a, d), (b - cut, d)] + ([(b - cut * 0.5, d - deep)] if i < n - 1 else [(b, d)])
    S.k.grid(m, [[F(s0, y(v), q), F(s1, y(v), q)] for v, q in rows], angle=15)
    if back is not None:
        for s in (s0, s1):
            flat_side(S, m, F, s, v0, v1, d, back)


def flat_side(S, m, F, s, v0, v1, d0, d1):
    S.k.poly(m, F(s, y(v0), d0), F(s, y(v1), d0), F(s, y(v1), d1), F(s, y(v0), d1))


def lights(S, F, m, s0, s1, v0, v1, n, frame=(0.1, 0.06, 0.08), deep=0.38, share=0.3, bar=None):
    """A row of n windows side by side in a stone surround."""
    for a, b in zip(spread(s0, s1, n), spread(s0, s1, n)[1:]):
        windows(S.k, m, S.glass(share), bar or S.green, F, [a, b], y(v0), y(v1), frame, deep)


def shop(S, F, stops, doors=(), far=False):
    """The street floor: a lit window between each two of the dark piers, one over it, the bronze ledge. doors: bays left open for them."""
    k = S.k
    s0, s1 = stops[0], stops[-1]
    flat(k, S.dark, F, s0, s1, 0, 0.62, 0.1)
    k.cornice(S.dark, F, s0, s1, [(0.1, y(0.62)), (0.24, y(0.66)), (0.24, y(0.74)), (-0.6, y(0.76))], False)
    k.cornice(S.dark, F, s0, s1, [(-0.6, y(3.9)), (0.08, y(3.9)), (0.12, y(4.45)), (0.62, y(4.55)), (0.62, y(4.75)), (0.1, y(4.95)), (0.1, y(5.05)), (-0.3, y(5.1))], False)
    k.cornice(S.dark, F, s0, s1, [(-0.3, y(7.45)), (0.14, y(7.45)), (0.14, y(7.75)), (0.3, y(7.85)), (0.55, y(8.1)), (0.62, y(8.3)), (0.62, y(SHOP)), (0, y(SHOP + 0.06))], True)
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
        for s in ((a, b) if i == 0 else (b,)):
            k.box(S.dark, (0.95, 7.5, 0.5), (s, y(0), 0.05), F)
            k.box(S.gold, (0.5, 0.5, 0.06), (s, y(6.9), 0.33), F)
        a, b = a + 0.47, b - 0.47
        # Over it a row of small panes, the shop's lamps behind them.
        flat(k, S.warm if S.dice.random() < 0.75 else S.pane, F, a, b, 5.1, 7.45, -0.28)
        for s in spread(a, b, 3 if far else 6)[1:-1]:
            k.box(S.iron, (0.09, 2.35, 0.1), (s, y(5.1), -0.22), F)
        k.box(S.iron, (b - a, 0.09, 0.1), ((a + b) / 2, y(6.75), -0.22), F)
        if i in doors:
            continue
        # The window: a lit room a step deep, things stood in it.
        flat(k, S.show, F, a, b, 0.74, 3.95, -0.95)
        k.poly(S.white, F(a, y(0.76), 0), F(b, y(0.76), 0), F(b, y(0.76), -0.95), F(a, y(0.76), -0.95))
        for s in (a, b):
            flat_side(S, S.white, F, s, 0.74, 3.95, 0, -0.95)
        if far:
            continue
        for q in range(3):
            m, s = S.goods[S.dice.randrange(5)], mix(a, b, (q + 0.5) / 3) + S.dice.uniform(-0.2, 0.2)
            if S.dice.random() < 0.6:                                # (Somebody dressed up, or a pile of boxes with a bow.)
                k.pipe(m, [F(s, y(0.78), -0.5), F(s, y(1.55), -0.5), F(s, y(1.95), -0.5), F(s, y(2.25), -0.5), F(s, y(2.4), -0.5)], [0.27, 0.17, 0.24, 0.2, 0.06], 7)
                k.ball(S.white, 0.13, F(s, y(2.54), -0.5), (0.85, 1.1, 0.85), 6, 5)
            else:
                k.box(m, (0.62, 0.5, 0.45), (s, y(0.77), -0.5), F)
                k.box(S.goods[S.dice.randrange(5)], (0.42, 0.36, 0.34), (s + 0.05, y(1.27), -0.5), F)
                k.box(S.gold, (0.1, 0.9, 0.5), (s, y(0.78), -0.5), F)


def rail(S, F, s0, s1, foot, high, d, step=0.2, m=None):
    """A little iron balcony: its rail and its bars, and its ends back to the wall."""
    k, m = S.k, m or S.iron
    for v in (foot + 0.06, foot + high):
        k.box(m, (s1 - s0, 0.06, 0.06), ((s0 + s1) / 2, y(v), d), F)
        for s in (s0, s1):
            k.box(m, (0.06, 0.06, d), (s, y(v), d / 2), F)
    n = max(2, round((s1 - s0) / step))
    for i in range(n + 1):
        a = mix(s0, s1, i / n)
        k.poly(m, F(a - 0.022, y(foot + 0.06), d), F(a + 0.022, y(foot + 0.06), d), F(a + 0.022, y(foot + high), d), F(a - 0.022, y(foot + high), d))


def striped(S, F, mid, half, foot, spring, wide=0.75, n=9):
    """A round-headed window in stripes of brick and white stone."""
    k = S.k
    rounded(k, F, mid, half, y(foot) - g, y(spring) - g, S.glass(), S.white, 0.03, 0.12, 0.1, 9, 1)
    for i in range(n):
        a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
        if i % 2:
            continue
        P = lambda a, r: F(mid - r * math.cos(a), y(spring) + r * math.sin(a), 0.06)  # noqa: E731
        k.poly(S.brick, P(a0, half + 0.16), P(a1, half + 0.16), P(a1, half + wide), P(a0, half + wide))
    rows = round((spring - foot) / 0.42)
    for i in range(0, rows, 2):
        a, b = mix(foot, spring, i / rows), mix(foot, spring, (i + 1) / rows)
        for e in (-1, 1):
            s = sorted((mid + e * (half + 0.16), mid + e * (half + wide)))
            flat(k, S.brick, F, s[0], s[1], a, b, 0.06)


def pavilion(S, F, s0, s1, balcony=True):
    """The brick end of a front: stone to the ledge, a window in a white temple of its own, two plain ones, the striped arch."""
    k, c, w = S.k, (s0 + s1) / 2, s1 - s0
    side = 1.15
    for a, b in ((s0, c - side), (c + side, s1)):
        joints(S, S.stone, F, a, b, SHOP, LEDGE)
        joints(S, S.brick, F, a, b, ORDER, HEAD, each=0.73, cut=0.05, deep=0.03)
    # Two floors of stone round a window each.
    windows(k, S.stone, S.pane, S.iron, F, [c - side, c + side], y(SHOP), y(12.7), (0.16, 0.14, 0.2), 0.4)
    windows(k, S.stone, S.glass(), S.green, F, [c - side, c + side], y(12.7), y(LEDGE), (0.16, 0.13, 0.16), 0.4)
    for e in (-1, 0, 1):
        k.box(S.white, (0.44, 0.95, 0.14), (c + e * 0.62, y(11.85), 0.05), F)
    if balcony:
        k.box(S.white, (2.7, 0.24, 0.8), (c, y(12.7), 0.4), F)
        for e in (-1, 1):
            k.box(S.white, (0.28, 0.6, 0.5), (c + e, y(12.1), 0.25), F, 1.2)
        rail(S, F, c - 1.3, c + 1.3, 12.94, 0.95, 0.74, 0.24)
    # The window in its white frame, a little temple's front with a shield in its gable.
    windows(k, S.white, S.glass(), S.green, F, [c - side, c + side], y(ORDER), y(23.0), (0.17, 0.12, 0.22), 0.4)
    for e in (-1, 1):
        k.box(S.white, (0.42, 3.9, 0.3), (c + e * 1.1, y(18.2), 0.12), F)
        k.box(S.white, (0.56, 0.34, 0.4), (c + e * 1.1, y(22.0), 0.17), F)
    k.box(S.white, (3.0, 0.32, 0.62), (c, y(22.35), 0.28), F)
    for e in (-1, 1):
        k.grid(S.white, [[F(c + e * 1.6, y(22.67), d), F(c, y(24.0), d), F(c, y(24.25), d), F(c + e * 1.72, y(22.9), d)] for d in (0, 0.55)], True, 20)
        k.poly(S.white, F(c + e * 1.6, y(22.67), 0.55), F(c, y(24.0), 0.55), F(c, y(24.25), 0.55), F(c + e * 1.72, y(22.9), 0.55))
    k.poly(S.white, F(c - 1.6, y(22.67), 0.18), F(c + 1.6, y(22.67), 0.18), F(c, y(24.0), 0.18))
    k.ball(S.white, 0.42, F(c, y(23.15), 0.24), (0.8, 1.1, 0.8), 8, 6)
    # Two plain ones over it, white above and below them.
    for v0, v1, sill in ((23.0, 27.7, 24.9), (27.7, HEAD, 28.6)):
        windows(k, S.brick, S.glass(), S.green, F, [c - side, c + side], y(v0), y(v1), (0.09, (sill - v0) / (v1 - v0), 0.14 if v0 < 25 else 0.06), 0.4)
        k.box(S.white, (2.7, 0.3, 0.3), (c, y(sill - 0.3), 0.1), F)
        k.box(S.white, (2.7, 0.42, 0.16), (c, y(v1 - (0.62 if v0 < 25 else 0.42)), 0.06), F)
        for e in (-1, 1):
            k.box(S.white, (0.4, 0.5, 0.14), (c + e * 1.2, y(v1 - 1.6), 0.05), F)
    flat(k, S.white, F, s0, s1, ATTIC, TOP, 0)
    striped(S, F, c, 1.2, 35.0, 37.6, min(0.95, w / 2 - 1.3))


def bay(S, F, s0, s1, sign):
    """One of the six bays between the columns: a window of three lights on each stone floor, a letter in the upper one, an arched window over the ledge, a green bay
    window of two floors over that, the attic's round arch."""
    k, c, w = S.k, (s0 + s1) / 2, s1 - s0
    side = 0.72
    for a, b in ((s0, s0 + side), (s1 - side, s1)):
        joints(S, S.stone, F, a, b, SHOP, LEDGE)
        flat_side(S, S.stone, F, b if a == s0 else a, SHOP, LEDGE, 0, -0.3)
    a, b = s0 + side, s1 - side
    G = aside(F, 0, -0.2)
    lights(S, G, S.stone, a, b, SHOP, 12.7, 3, (0.12, 0.12, 0.16), 0.3)
    lights(S, G, S.white, a, b, 12.9, LEDGE, 3, (0.1, 0.1, 0.14), 0.3)
    k.box(S.white, (b - a, 0.24, 0.55), (c, y(12.68), 0.07), F)
    for q in (1, 2):
        s = mix(a, b, q / 3)
        k.box(S.white, (0.36, 0.2, 0.3), (s, y(16.35), 0.0), F)
        k.pipe(S.white, [F(s, y(13.3), 0.0), F(s, y(16.36), 0.0)], [0.15, 0.12], 8)
    rail(S, F, a + 0.1, b - 0.1, 12.92, 0.72, 0.28, 0.26)
    wide = SIGN[sign][0] * 1.5
    letter(k, S.gold, S.gold, S.gold, lambda u, v, d: F(c - wide / 2 + u, v, d + 0.42), sign, 13.15, 1.5, 0.16, 0.012)
    # Behind the columns, a metre in.
    D = -1.0
    G = aside(F, 0, D)
    flat(k, S.brick, G, s0, s1, ORDER, 22.0)
    rounded(k, G, c, 1.75, y(18.6) - g, y(20.1) - g, S.glass(0.5), S.green, 0.04, 0.3, 0.14, 9, 3)
    k.box(S.green, (3.5, 0.12, 0.14), (c, y(20.05), 0.08), G)
    flat(k, S.green, G, s0, s1, 22.0, HEAD)
    # (The bay window: two floors of glass on three sides, a panel under each, a rail round its top.)
    run = [(-2.25, 0.0), (-1.5, 0.95), (1.5, 0.95), (2.25, 0.0)]
    W = lambda s, v, d=0.0: Q(s, v, d)  # noqa: E731
    at = [0.0]
    for p, q in zip(run, run[1:]):
        at.append(at[-1] + math.dist(p, q))

    def Q(s, v, d):
        i = 0 if s < at[1] else 1 if s < at[2] else 2
        u = (s - at[i]) / (at[i + 1] - at[i])
        (px, pd), (qx, qd) = run[i], run[i + 1]
        n = math.dist(run[i], run[i + 1])
        nx, nd = -(qd - pd) / n, (qx - px) / n
        return G(c + mix(px, qx, u) + nx * d, v, mix(pd, qd, u) + nd * d)

    def rim(d, v):
        """The bay's outline that far out, at a height."""
        m = 0.62
        return [G(c + x * (1 + d * m / 2.25), y(v), max(0.0, q + d)) if q else G(c + math.copysign(abs(x) + d * 1.25, x), y(v), 0) for x, q in run]

    k.grid(S.green, [rim(d, v) for v, d in ((21.3, -0.9), (21.7, -0.1), (22.0, 0.12), (22.15, 0.12), (22.2, 0.0))], angle=25)
    for f in (0, 1):
        v = 22.2 + f * 4.15
        for i, n in ((0, 1), (1, 3), (2, 1)):
            stops = spread(at[i] + 1e-6, at[i + 1] - 1e-6, n)
            windows(k, S.green, S.glass(0.25), S.green, lambda s, h, d=0.0: W(s, h, d), stops, y(v), y(v + 3.75), (0.11, 0.27, 0.06), 0.14)
        k.grid(S.green, [rim(d, v + h) for h, d in ((3.75, 0.0), (3.85, 0.16), (4.0, 0.2), (4.1, 0.2), (4.15, 0.0))], angle=25)
        for i, n in ((0, 1), (1, 3), (2, 1)):                        # (A raised panel under each light.)
            for a, b in zip(spread(at[i], at[i + 1], n), spread(at[i], at[i + 1], n)[1:]):
                p, q = mix(a, b, 0.18), mix(a, b, 0.82)
                k.poly(S.copper, *[W(s, y(v + h), 0.03) for s, h in ((p, 0.2), (q, 0.2), (q, 0.85), (p, 0.85))])
    k.poly(S.green, *rim(0, 30.5))
    lace = [rim(0.05, v) for v in (30.55, 31.2)]
    for row in lace:
        k.pipe(S.green, row, 0.04, 4, caps=False)
    for p, q in zip(zip(lace[0], lace[1]), list(zip(lace[0], lace[1]))[1:]):
        n = max(2, round(math.dist(p[0], q[0]) / 0.3))
        for i in range(n + 1):
            lo, hi = [tuple(mix(p[j][e], q[j][e], i / n) for e in range(3)) for j in (0, 1)]
            k.pipe(S.green, [lo, hi], 0.018, 3, caps=False)
    lights(S, aside(G, 0, 0.04), S.green, c - 2.2, c + 2.2, 30.55, HEAD - 0.05, 3, (0.1, 0.05, 0.12), 0.12, 0.1)
    # The attic: a round arch with a small pilaster and a panel each side.
    k.arch(S.white, F, s0, s1, y(ATTIC), y(TOP), c, 1.42, y(37.3), foot=y(35.0), thick=0.5, n=10, hood=(0.26, 0.12), back=S.glass())
    for q in (-0.47, 0.47):
        k.box(S.green, (0.08, 3.4, 0.08), (c + q, y(35.0), -0.44), F)
    k.box(S.green, (2.84, 0.1, 0.08), (c, y(37.25), -0.44), F)
    for e in (-1, 1):
        k.box(S.white, (0.42, 2.7, 0.16), (c + e * 2.02, y(34.6), 0.08), F)
        k.box(S.white, (0.56, 0.24, 0.24), (c + e * 2.02, y(37.25), 0.12), F)
        k.box(S.white, (0.3, 3.7, 0.08), (c + e * 2.6, y(34.9), 0.04), F)


# The store's corners as the outline has them, 34th Street's far end first: the walls between them are what's built.
RING = ((-30.45, 0.4), (-30.5, 133.5), (-24.9, 133.5), (-19.8, 148.1), (31.3, 128.4), (29.8, 0.4))


def crown(S):
    """What runs right round the store, its corners mitred: the ledge over the stone floors, the beam over the columns, the great green cornice."""
    k = S.k
    W = Walls([own(*p) for p in RING[::-1]])
    stops = W.at[:-1]
    course(k, S.white, W, stops, [(0, y(LEDGE - 0.05)), (0.16, y(LEDGE)), (0.2, y(LEDGE + 0.22)), (0.62, y(LEDGE + 0.36)), (0.7, y(ORDER - 0.12)), (0.66, y(ORDER)), (-0.3, y(ORDER + 0.02))])
    course(k, S.white, W, stops, [(-0.1, y(HEAD)), (0.12, y(HEAD)), (0.12, y(HEAD + 0.4)), (0.17, y(HEAD + 0.42)), (0.17, y(HEAD + 0.75)), (0.12, y(HEAD + 0.8)), (0.12, y(HEAD + 1.25)), (0.3, y(HEAD + 1.35)), (0.62, y(HEAD + 1.5)), (0.75, y(ATTIC - 0.18)), (0.72, y(ATTIC)), (-0.3, y(ATTIC + 0.03))])
    course(k, S.copper, W, stops, [(0, y(TOP - 0.5)), (0.14, y(TOP - 0.45)), (0.2, y(TOP - 0.05)), (0.5, y(TOP + 0.1)), (1.25, y(TOP + 0.45)), (1.45, y(TOP + 0.95)), (1.55, y(TOP + 1.3)), (1.5, y(TOP + 1.42)), (0.1, y(TOP + 1.75)), (0.1, y(ROOF)), (-0.6, y(ROOF)), (-0.6, y(ROOF - 1.4))])
    for i in range(len(RING) - 1):
        F, long = wall(RING[i], RING[i + 1])
        n = round(long / 0.95)
        for j in range(n):
            k.box(S.copper, (0.3, 0.42, 0.9), (long * (j + 0.5) / n, y(TOP + 0.08), 0.62), F)


def flank(S, F, s0, s1, n, doors=(), skip=()):
    """A side street's front: n bays, white stone to the ledge, then brick with a pair of windows in white on each of three floors, a broad arch over them.
    skip: bays whose stone floors are hidden (the door's)."""
    k = S.k
    stops = spread(s0, s1, n)
    shop(S, F, stops, doors, True)
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
        side = 0.8
        for p, q in ((a, a + side), (b - side, b)):
            if i not in skip:
                flat(k, S.stone, F, p, q, SHOP, LEDGE)
            flat(k, S.brick, F, p, q, ORDER, HEAD)
        p, q = a + side, b - side
        if i not in skip:
            lights(S, F, S.stone, p, q, SHOP, 12.75, 3, (0.12, 0.14, 0.18), 0.35, 0.3)
            lights(S, F, S.stone, p, q, 12.75, LEDGE, 3, (0.12, 0.14, 0.14), 0.35, 0.3)
            k.box(S.white, (q - p + 0.3, 0.22, 0.3), ((p + q) / 2, y(12.72), 0.1), F)
        for f in range(3):
            v = mix(ORDER, HEAD, f / 3)
            lights(S, F, S.white, p + 0.35, q - 0.35, v, mix(ORDER, HEAD, (f + 1) / 3), 2, (0.13, 0.24, 0.1), 0.32, 0.3)
        for e, r in ((p, p + 0.35), (q - 0.35, q)):
            flat(k, S.brick, F, e, r, ORDER, HEAD)
        k.arch(S.white, F, a, b, y(ATTIC), y(TOP), (a + b) / 2, 1.55, y(37.2), foot=y(35.1), thick=0.4, n=7, hood=(0.3, 0.1), back=S.glass())
        k.box(S.green, (0.1, 3.4, 0.08), ((a + b) / 2, y(35.1), -0.34), F)
        for e in (-1, 1):                                            # (Stripes of brick beside each arch.)
            for j in range(4):
                flat(k, S.brick, F, *sorted(((a + b) / 2 + e * 1.95, (a + b) / 2 + e * 2.75)), 35.1 + j * 0.62, 35.4 + j * 0.62, 0.02)
    for s in stops[1:-1]:
        k.box(S.stone, (0.9, LEDGE - SHOP, 0.14), (s, y(SHOP), 0.07), F)


def dial(S, F, v, r, m, face, ink, d=0.0, at=(4, 38), figures=True):
    """A clock's face in a round gilt frame."""
    k, n = S.k, 28
    ring = lambda q, e: [F(q * math.cos(TAU * i / n), y(v) + q * math.sin(TAU * i / n), e) for i in range(n)]  # noqa: E731
    k.grid(m, [ring(r * 1.18, d), ring(r * 1.2, d + 0.12), ring(r * 1.08, d + 0.2), ring(r, d + 0.1)], True, 40)
    k.poly(face, *ring(r, d + 0.1))
    for i in range(12 if figures else 0):
        t = TAU * i / 12
        c, s, w = math.cos(t), math.sin(t), r * (0.045 if i % 3 else 0.075)
        k.poly(ink, *[F(s * a * r + c * b * w, y(v) + c * a * r - s * b * w, d + 0.115) for a, b in ((0.68, -1), (0.68, 1), (0.92, 1), (0.92, -1))])
    for t, long, w in ((TAU * (at[0] + at[1] / 60) / 12, 0.55, 0.055), (TAU * at[1] / 60, 0.84, 0.035)):
        c, s = math.cos(t), math.sin(t)
        k.poly(ink, *[F((s * a + c * b) * r, y(v) + (c * a - s * b) * r, d + 0.13) for a, b in ((-0.15, -w), (-0.15, w), (long, w * 0.4), (long, -w * 0.4))])


def broadway_door(S, F, c):
    """Under the middle column: bronze doors, a dark canopy out over the pavement with lamps under it, and the gilt clock with a face each way over that."""
    k = S.k
    flat(k, S.show, F, c - 2.75, c + 2.75, 0.1, 3.95, -0.9)
    for s in spread(c - 2.75, c + 2.75, 5):
        k.box(S.gold if abs(s - c) > 2.7 else S.dark, (0.12, 3.6, 0.16), (s, y(0.05), -0.55), F)
    k.box(S.dark, (5.5, 0.3, 0.2), (c, y(2.65), -0.55), F)
    for e in (-1, 1):
        k.box(S.dark, (0.7, 7.4, 0.6), (c + e * 3.1, y(0), 0.08), F)
    k.box(S.dark, (8.0, 0.75, 3.9), (c, y(4.35), 2.0), F)
    k.box(S.gold, (8.1, 0.1, 4.0), (c, y(4.35), 2.0), F)
    k.box(S.gold, (8.1, 0.1, 4.0), (c, y(5.05), 2.0), F)
    for i in range(5):
        for j in range(3):
            k.box(S.lamp, (0.34, 0.05, 0.34), (c + (i - 2) * 1.5, y(4.3), 0.8 + j * 1.2), F)
    words(k, S.lamp, F, "HERALD", c - 1.5 - 0.35, 4.46, 0.52, 3.98)
    words(k, S.lamp, F, "SQUARE", c + 1.95, 4.46, 0.52, 3.98)
    for e in (-1, 1):
        k.pipe(S.iron, [F(c + e * 3.6, y(5.1), 3.5), F(c + e * 3.6, y(8.0), 0.3)], 0.05, 4)
    # The clock: a gilt box on a bracket, a face to the front and to each side.
    k.box(S.gold, (2.5, 2.6, 1.9), (c, y(8.9), 1.35), F)
    k.box(S.gold, (2.8, 0.25, 2.2), (c, y(11.5), 1.35), F)
    k.box(S.gold, (2.0, 0.5, 1.5), (c, y(8.4), 1.2), F, 1.25)
    k.box(S.dark, (0.8, 0.9, 1.3), (c, y(7.7), 0.65), F, 1.4)
    ink, face = mat("hs_ink", 0x1C1A18, 0.6), mat("hs_dial_beam_w", 0xF3EAD2, 0.4)
    dial(S, aside(F, c, 2.3), 10.2, 1.0, S.gold, face, ink)
    for e in (-1, 1):
        x, _, z = F(c + e * 1.25, 0, 1.35)
        out = (F.t[0] * e, F.t[1] * e)
        dial(S, Frame((x, 0, z), (out[1], -out[0]), out), 10.2, 0.88, S.gold, face, ink)


def street_door(S, F, c):
    """The door on 34th Street: a brown granite arch, gilt lamps, and over it two pairs of stone women holding up its beam, a clock between them."""
    k = S.k
    rock, marble, globe = mat("hs_granite", 0x99755F, 0.6), mat("hs_marble", 0xE4DED0, 0.7), mat("hs_globe_beam_w", 0xFFF1D6, 0.35)
    G = aside(F, c, 0.75)
    k.arch(rock, G, -5.0, 5.0, y(0), y(7.35), 0, 2.35, y(3.7), thick=1.5, n=14, hood=(0.42, 0.16), back=S.show)
    for e in (-1, 1):
        flat_side(S, rock, G, e * 5.0, 0, 15.6, 0, -0.9)
        k.box(rock, (1.9, 7.3, 0.3), (e * 3.9, y(0), 0.15), G)
        k.box(rock, (2.2, 0.8, 0.45), (e * 3.9, y(0), 0.2), G)
    for s in (-1.4, 0, 1.4):
        k.box(S.dark, (0.14, 5.9 - abs(s) * 0.4, 0.14), (s, y(0), -1.35), G)
    for v in (2.7, 3.7):
        k.box(S.dark, (4.7, 0.2, 0.16), (0, y(v), -1.35), G)
    k.box(rock, (0.7, 0.9, 0.4), (0, y(5.95), 0.2), G, 1.25)
    entablature(k, rock, G, -5.1, 5.1, 7.0, 9.0, 0.1, 0.75, 0.5)
    words(k, S.gold, G, "HERALD", 0, 7.62, 0.52, 0.24, 0.3)
    # Lamps: a gilt bracket of five globes under a wreath, on each pier.
    for e in (-1, 1):
        s = e * 3.9
        k.pipe(S.gold, [G(s, y(2.9), 0.35), G(s, y(3.4), 0.65), G(s, y(4.3), 0.72)], [0.1, 0.16, 0.08], 6)
        for i, (a, v) in enumerate(((-0.72, 4.15), (-0.4, 4.45), (0, 4.7), (0.4, 4.45), (0.72, 4.15))):
            k.pipe(S.gold, [G(s, y(3.35), 0.66), G(s + a * 0.8, y(3.4), 0.75), G(s + a, y(v - 0.2), 0.75)], 0.045, 4)
            k.ball(globe, 0.2, G(s + a, y(v), 0.75), (1, 1, 1), 8, 6)
        ring = [(math.cos(TAU * i / 14) * 0.55, math.sin(TAU * i / 14) * 0.55) for i in range(15)]
        k.pipe(S.gold, [G(s + a, y(6.15 + b), 0.42) for a, b in ring], 0.12, 5, caps=False)
        k.box(S.gold, (0.9, 0.5, 0.2), (s, y(5.0), 0.38), G, 0.7)
    # The porch over it.
    flat(k, rock, G, -5.0, 5.0, 9.0, 15.0, -0.75)
    flat(k, S.stone, G, -5.0, 5.0, 15.0, LEDGE, -0.74)
    lights(S, aside(G, 0, -0.72), S.white, -2.6, 2.6, 9.6, 13.4, 3, (0.08, 0.05, 0.06), 0.1, 1.0)
    for e in (-1, 1):
        k.box(rock, (2.2, 1.0, 1.3), (e * 3.85, y(9.0), -0.1), G)
        k.box(rock, (2.35, 0.16, 1.45), (e * 3.85, y(9.95), -0.1), G)
        for a in (-0.5, 0.5):
            spot = G(e * 3.85 + a, y(10.1), 0.0)
            sculpt.place(k, marble, "person", "robe", spot, 3.15, math.atan2(G.n[1], G.n[0]), 420, a > 0)
            k.pipe(marble, [G(e * 3.85 + a, y(13.2), 0.0), G(e * 3.85 + a, y(13.45), 0.0)], [0.2, 0.42], 8)
    entablature(k, rock, G, -5.1, 5.1, 13.4, 15.4, 0.35, 0.8, 0.55)
    rail(S, G, -2.7, 2.7, 9.05, 0.9, 0.35, 0.3, S.gold)
    dial(S, aside(G, 0, 0.35), 10.35, 0.92, S.gold, mat("hs_dial_beam_w", 0xF3EAD2, 0.4), mat("hs_ink", 0x1C1A18, 0.6))


def corner(S):
    """The little building on the corner that never sold, and the billboard all round it: red, with the square's name."""
    k = S.k
    red, frame, letters_ = mat("hs_board", 0xA9212C, 0.7), mat("hs_boardframe", 0xD8D2C6, 0.6), mat("hs_boardwords", 0xF4EFE4, 0.6)
    a, b, c, d = (-30.5, 133.5), (-30.5, 152.2), (-19.7, 148.2), (-24.9, 133.5)
    south, long0 = wall(a, b)
    east, long1 = wall(b, c)
    for F, long, text in ((south, long0, ("HERALD", "SQUARE")), (east, long1, ("NEW", "YORK"))):
        n = 5 if long > 15 else 3
        flat(k, S.dark, F, 0, long, 0, 0.5, 0.06)
        for s0, s1 in zip(spread(0, long, n), spread(0, long, n)[1:]):
            flat(k, S.show, F, s0 + 0.2, s1 - 0.2, 0.5, 3.6, -0.3)
            k.box(S.dark, (0.4, 3.6, 0.5), (s0, y(0), 0), F)
            windows(k, frame, S.glass(0.6), S.dark, F, [s0, s1], y(4.7), y(8.4), (0.16, 0.1, 0.1), 0.35)
        k.box(S.dark, (0.4, 3.6, 0.5), (long, y(0), 0), F)
        k.box(S.dark, (long + 0.2, 1.15, 0.7), (long / 2, y(3.6), 0.05), F)
        k.box(frame, (long + 0.6, 0.45, 0.9), (long / 2, y(8.4), 0.1), F)
        flat(k, red, F, -0.0, long + 0.35, 9.0, 22.0, 0.36)
        for v in (8.85, 21.9):
            k.box(frame, (long + 0.7, 0.22, 0.5), (long / 2 + 0.1, y(v), 0.2), F)
        high = 3.3 if long > 15 else 3.0
        for i, w in enumerate(text):
            words(k, letters_, F, w, long / 2, 16.2 - i * (high + 1.4), high, 0.4, 0.16)
        for i in range(4 if long > 15 else 2):                       # (Lamps on arms, that light it.)
            s = long * (i + 0.5) / (4 if long > 15 else 2)
            k.pipe(S.iron, [F(s, y(22.0), 0.3), F(s, y(22.5), 1.6)], 0.05, 4)
            k.box(S.lamp, (0.7, 0.12, 0.3), (s, y(22.38), 1.6), F)
    k.poly(frame, *[(own(*p)[0], y(22.0), own(*p)[1]) for p in (a, b, c, d)])


def herald_square_store():
    k = Kit()
    S = Stuff(k)
    F, long = wall((-19.8, 148.1), (31.3, 128.4))
    c, end = long / 2, 8.5
    lines = spread(end, long - end, 6)
    # ---- Broadway.
    shop(S, F, [0.25, end / 2] + lines + [long - end / 2, long - 0.25], (4, 5))
    for i, e in ((2, -1), (3, 1)):                                   # (The windows beside the door are half as wide.)
        a, b = sorted((c + e * 3.4, c + e * 5.8))
        flat(k, S.show, F, a, b, 0.74, 3.95, -0.9)
        for s in (a, b):
            flat_side(S, S.white, F, s, 0.74, 3.95, 0, -0.9)
    pavilion(S, F, 0, end)
    pavilion(S, F, long - end, long)
    for (a, b), sign in zip(zip(lines, lines[1:]), "HERALD"):
        bay(S, F, a, b, sign)
    for s in lines:
        inner = 0 < lines.index(s) < 6
        G = aside(F, s, 0.0)
        if inner:
            k.box(S.white, (1.75, 1.5, 1.7), (0, y(ORDER), -0.25), G)
            k.box(S.white, (1.95, 0.2, 1.9), (0, y(ORDER + 1.4), -0.25), G)
            corinthian(k, S.white, aside(F, s, -0.25), y(ORDER + 1.6), y(HEAD), 0.62, 12)
        else:
            e = 1 if s < c else -1
            k.box(S.white, (0.55, HEAD - ORDER, 1.1), (e * 0.27, y(ORDER), -0.45), G)
    k.poly(S.white, *[F(s, y(HEAD), d) for s, d in ((end, 0.1), (long - end, 0.1), (long - end, -1.05), (end, -1.05))])
    k.poly(S.white, *[F(s, y(ORDER + 0.02), d) for s, d in ((end, 0.1), (long - end, 0.1), (long - end, -1.05), (end, -1.05))])
    broadway_door(S, F, c)
    # Six flags leaning out over the ledge, one before each bay.
    pole = mat("hs_pole", 0xE6E2D8, 0.4, 0.1)
    for a, b in zip(lines, lines[1:]):
        s = (a + b) / 2
        k.pipe(pole, [F(s, y(17.9), 0.5), F(s, y(22.2), 3.6)], [0.07, 0.045], 6)
        k.ball(S.gold, 0.12, F(s, y(22.25), 3.63), (1, 1, 1), 6, 4)
        x, _, z = F(s, 0, 3.45)
        flown(k, (x, y(22.1), z), 0, 2.5, 1.5, "stars", (-F.n[0] * 0.55 + F.t[0] * 0.83, -F.n[1] * 0.55 + F.t[1] * 0.83))
    # ---- The side streets, the walls over the corner building.
    G, deep = wall((-30.45, 0.4), (-30.5, 133.5))
    flank(S, G, 0, deep, 21, (10,), (10,))
    street_door(S, G, deep / 42 * 21)
    H, deep = wall((31.3, 128.4), (29.8, 0.4))
    flank(S, H, 0, deep, 20)
    for left, right in (((-24.9, 133.5), (-19.8, 148.1)), ((-30.5, 133.5), (-24.9, 133.5))):
        N, wide = wall(left, right)
        joints(S, S.brick, N, 0, wide, 8, HEAD, cut=0.05, deep=0.03)
        flat(k, S.white, N, 0, wide, ATTIC, TOP)
        n = 3 if wide > 10 else 1
        for i in range(n):
            m = wide * (i + 0.5) / n
            rounded(k, N, m, 1.25, y(35.0) - g, y(37.4) - g, S.glass(), S.white, 0.03, 0.3, 0.1, 9, 1)
            for v in (24.2, 28.6):
                flat(k, S.glass(), N, m - 1.0, m + 1.0, v, v + 2.8, 0.03)
                k.box(S.white, (2.6, 0.3, 0.24), (m, y(v - 0.3), 0.1), N)
                k.box(S.white, (2.6, 0.4, 0.2), (m, y(v + 2.8), 0.08), N)
                k.box(S.green, (0.08, 2.8, 0.08), (m, y(v), 0.06), N)
    crown(S)
    corner(S)
    return k.node("herald-square-store", 5.0, 0.5, 14)


def bennett_clock():
    # The clock tower of the newspaper that gave the square its name, on its own small granite tower since 1940: Minerva in a niche before her great bell, two
    # smiths with hammers who seem to strike it, bronze owls, a white clock over them. +x looks down the square.
    k = Kit()
    rock, stone, dark = mat("bc_granite", 0xB9B2A8, 0.8), mat("bc_stone", 0xCDC6B8, 0.8), mat("bc_shade", 0x8D867B, 0.9)
    bronze, face, ink, gilt = mat("bc_bronze", 0x59655C, 0.5, 0.35), mat("bc_dial_beam_w", 0xEFE9DA, 0.4), mat("bc_ink", 0x23201C, 0.6), mat("bc_gilt", 0xC59E4C, 0.4, 0.5)
    O = Frame((0, 0, 0), (0, -1), (1, 0))
    for w, l, v0, v1 in ((6.6, 5.6, -0.4, 0.35), (6.1, 5.1, 0.35, 0.7), (5.5, 4.5, 0.7, 2.7), (5.9, 4.9, 2.7, 2.95), (5.6, 4.6, 2.95, 3.15)):
        k.box(rock, (w, v1 - v0, l), (0, y(v0), 0), O)
    flat(k, dark, O, -1.5, 1.5, 1.1, 2.3, 2.27)
    for i in range(6):
        flat(k, rock, O, -1.1 + (i % 2) * 0.25, 1.1 - (i % 2) * 0.25, 2.05 - i * 0.16, 2.12 - i * 0.16, 2.29)
    # The tower: an arch in front, a panel on every other side, pilasters at its corners.
    FR, half, deep, top = aside(O, 0, 0.55), 2.05, 1.45, 9.0
    k.arch(stone, FR, -half, half, y(3.15), y(top), 0, 1.35, y(6.75), foot=y(3.15), thick=1.55, n=14, hood=(0.3, 0.12), back=dark)
    for turn, wide, out in ((math.pi / 2, 1.45, 2.05), (-math.pi / 2, 1.45, 2.05), (math.pi, 2.05, 2.35)):
        n = (math.cos(turn), math.sin(turn))
        c = (-0.9 if abs(n[0]) < 0.5 else 0.0)
        G = Frame((c + n[0] * out if abs(n[0]) > 0.5 else c, 0, n[1] * out), (n[1], -n[0]), n)
        flat(k, stone, G, -wide, wide, 3.15, top)
        for s0, s1 in ((-wide, -wide + 0.5), (wide - 0.5, wide)):
            k.box(stone, (0.5, top - 3.15, 0.14), ((s0 + s1) / 2, y(3.15), 0.07), G)
        flat(k, dark, G, -wide + 0.72, wide - 0.72, 4.3, 7.9, 0.02)
    for e in (-1, 1):
        k.box(stone, (0.6, 5.2, 0.2), (e * 1.74, y(3.15), 0.1), FR)
        k.box(stone, (0.72, 0.4, 0.3), (e * 1.74, y(3.15), 0.15), FR)
        k.box(stone, (0.6, 0.6, 0.26), (e * 1.74, y(8.35), 0.13), FR, 1.3)
    k.box(stone, (0.5, 0.75, 0.3), (0, y(8.0), 0.12), FR, 1.3)
    M = Frame((-0.9, 0, 0), (0, -1), (1, 0))
    for w, l, v0, v1 in ((4.5, 3.3, 8.95, 9.3), (4.4, 3.2, 9.3, 9.65), (4.8, 3.6, 9.65, 9.78), (5.2, 4.0, 9.78, 10.0), (4.6, 3.4, 10.0, 10.12)):
        k.box(stone, (w, v1 - v0, l), (0, y(v0), 0), M)
    for i in range(16):
        k.box(stone, (0.14, 0.14, 0.16), (-2.2 + i * 4.4 / 15, y(9.62), 1.78), M)
    # The clock's own block between two scrolls, a low gable over it, an owl on each side.
    k.box(stone, (2.3, 2.35, 1.7), (0, y(10.1), 0), M)
    k.box(stone, (2.7, 0.22, 2.1), (0, y(12.4), 0), M)
    for d in (-0.95, 0.95):
        k.poly(stone, M(-1.3, y(12.62), d), M(1.3, y(12.62), d), M(0, y(13.1), d))
    k.grid(stone, [[M(s, y(v), d) for s, v in ((-1.35, 12.6), (0, 13.12), (1.35, 12.6))] for d in (-1.0, 1.0)], angle=20)
    for turn in (1, -1):
        D = Frame((-0.9 + turn * 0.85, 0, 0), (0, -turn), (turn, 0))
        n = 28
        ring = lambda q, e, D=D: [D(q * math.cos(TAU * i / n), y(11.25) + q * math.sin(TAU * i / n), e) for i in range(n)]  # noqa: E731
        k.grid(stone, [ring(1.02, 0), ring(1.02, 0.14), ring(0.9, 0.18), ring(0.86, 0.06)], True, 30)
        k.poly(face, *ring(0.86, 0.06))
        for i in range(12):
            t = TAU * i / 12
            c, s, w = math.cos(t), math.sin(t), 0.035
            k.poly(ink, *[D(s * a + c * b * w, y(11.25) + c * a - s * b * w, 0.075) for a, b in ((0.58, -1), (0.58, 1), (0.8, 1), (0.8, -1))])
        for t, long, w in ((TAU * (4 + 38 / 60) / 12, 0.46, 0.045), (TAU * 38 / 60, 0.74, 0.03)):
            c, s = math.cos(t), math.sin(t)
            k.poly(ink, *[D(s * a + c * b, y(11.25) + c * a - s * b, 0.09) for a, b in ((-0.12, -w), (-0.12, w), (long, w * 0.4), (long, -w * 0.4))])
    for e in (-1, 1):
        owl(k, bronze, gilt, M(e * 1.75, y(10.12), 0.6), 0.95)
        k.pipe(stone, [M(e * 1.15, y(12.1), 0), M(e * 1.4, y(11.6), 0), M(e * 1.45, y(11.0), 0), M(e * 1.9, y(10.5), 0), M(e * 2.1, y(10.2), 0)], [0.1, 0.18, 0.22, 0.26, 0.2], 6)
    # Minerva behind her bell: helmet, spear, shield.
    foot = y(3.15)
    k.box(bronze, (2.3, 0.35, 1.3), (0, foot, 0.1), O)
    k.box(bronze, (1.5, 0.9, 0.9), (0, foot + 0.35, -0.25), O, 0.85)
    at, tall = O(0, foot + 1.25, -0.25), 2.95
    sculpt.place(k, bronze, "person", "bless", at, tall, 0.0, 900)
    head = (at[0] + 0.05, at[1] + tall * 0.95, at[2])
    k.ball(bronze, 0.21, head, (1.1, 0.85, 0.9), 10, 6)
    k.pipe(bronze, [(head[0] + 0.24, head[1] + 0.16, head[2]), (head[0] + 0.08, head[1] + 0.34, head[2]), (head[0] - 0.16, head[1] + 0.28, head[2]), (head[0] - 0.34, head[1] - 0.05, head[2])], [0.04, 0.08, 0.08, 0.03], 5)
    hand = (at[0] + 0.17 * tall, at[1] + 0.9 * tall, at[2] + 0.22 * tall)
    k.pipe(bronze, [(hand[0], at[1] - 0.2, hand[2] + 0.05), (hand[0], hand[1] + 0.95, hand[2])], [0.035, 0.03], 5)
    k.pipe(bronze, [(hand[0], hand[1] + 0.9, hand[2]), (hand[0], hand[1] + 1.25, hand[2])], [0.09, 0.0], 4)
    D = aside(O, 0.62, at[0] + 0.3)                                   # (The shield on her arm, its boss to the front.)
    k.grid(bronze, [[D(math.cos(TAU * i / 20) * r, at[1] + 1.95 + math.sin(TAU * i / 20) * r, d) for i in range(20)] for r, d in ((0.05, 0.17), (0.16, 0.12), (0.2, 0.06), (0.52, 0.0), (0.58, 0.05), (0.64, -0.03), (0.4, -0.06))], True, 35)
    # The bell, hung before her from its own yoke.
    bell = O(0, foot + 0.55, 0.85)
    k.turned(bronze, [(0.0, 1.62), (0.2, 1.6), (0.34, 1.5), (0.4, 1.3), (0.43, 0.9), (0.5, 0.5), (0.62, 0.2), (0.76, 0.0), (0.72, -0.02), (0.55, 0.15)], 26, bell, angle=40)
    for r, v in ((0.44, 1.18), (0.45, 0.8), (0.66, 0.2)):
        k.turned(gilt if v > 1 else bronze, [(r, v), (r + 0.03, v + 0.02), (r, v + 0.05)], 26, bell, angle=20)
    k.pipe(bronze, [(bell[0], bell[1] + 1.6, bell[2]), (bell[0], bell[1] + 1.95, bell[2])], 0.1, 6)
    k.pipe(bronze, [(bell[0], bell[1] + 1.9, bell[2] - 0.45), (bell[0], bell[1] + 1.98, bell[2]), (bell[0], bell[1] + 1.9, bell[2] + 0.45)], [0.06, 0.11, 0.06], 6)
    # Guff and Stuff, each with his hammer.
    for e in (-1, 1):
        turn, size = -e * math.pi / 2 + e * 0.25, 2.25
        spot = (O(0, 0, 1.05)[0], foot + 0.1, e * 1.72)
        sculpt.place(k, bronze, "person", "smith", spot, size, turn, 800, e > 0)
        P = lambda a, v, b, e=e, turn=turn, size=size, spot=spot: (spot[0] + (a * math.cos(turn) - b * (-e) * math.sin(turn)) * size, spot[1] + v * size, spot[2] + (a * math.sin(turn) + b * (-e) * math.cos(turn)) * size)  # noqa: E731
        a, b = P(0.02, 0.54, 0.06), P(0.44, 0.83, -0.06)
        k.pipe(bronze, [a, b], 0.035, 5)
        k.pipe(bronze, [P(0.40, 0.92, -0.06), P(0.48, 0.73, -0.06)], 0.1, 6)
        k.box(bronze, (1.1, 0.12, 1.1), (spot[0], foot, spot[2]))
    return k.node("bennett-clock", 3.0, 0.3, 8)


def owl(k, m, eye, at, size, way=(1.0, 0.0)):
    """An owl in bronze, looking along way."""
    x, v, z = at
    P = lambda a, h, b=0.0: (x + (a * way[0] - b * way[1]) * size, v + h * size, z + (a * way[1] + b * way[0]) * size)  # noqa: E731
    k.pipe(m, [P(-0.26, 0.02), P(-0.14, 0.2), P(0.0, 0.45), P(0.05, 0.7), P(0.06, 0.8)], [0.07 * size, 0.2 * size, 0.26 * size, 0.2 * size, 0.17 * size], 9)
    k.ball(m, 0.2 * size, P(0.08, 0.88), (1, 0.9, 1.1), 9, 7)
    for e in (-1, 1):
        k.pipe(m, [P(0.1, 0.98, e * 0.12), P(0.07, 1.12, e * 0.16)], [0.05 * size, 0.0], 4)
        k.ball(eye, 0.045 * size, P(0.255, 0.9, e * 0.08), (1, 1, 1), 5, 4)
        k.pipe(m, [P(0.06, 0.66, e * 0.19), P(-0.08, 0.3, e * 0.24), P(-0.2, 0.08, e * 0.12)], [0.06 * size, 0.1 * size, 0.03 * size], 5)
        k.pipe(m, [P(0.06, 0.2, e * 0.08), P(0.1, 0.0, e * 0.08)], [0.06 * size, 0.07 * size], 5)
    k.pipe(m, [P(0.26, 0.86), P(0.3, 0.79)], [0.04 * size, 0.0], 4)


class Yule:
    """What the season's put up in: firs' green, red ribbon, small lamps."""

    def __init__(self, k):
        self.k, self.dice = k, random.Random(24)
        self.fir, self.red, self.bead = mat("hl_fir", 0x2C5A38, 0.95), mat("hl_red", 0xC4202C, 0.6, 0, 0xB01020, 0.28), mat("hl_bead", 0xD8322F, 0.3, 0.3, 0xC02020, 0.3)
        self.lamp = mat("hl_lamp", 0xFFE2A6, 0.4, 0, 0xFFC868, 1.7)
        self.cloth = mat("hl_cloth", 0xB5182A, 0.8, 0, 0xA01020, 0.35)

    def bulb(self, F, s, v, d, w=0.075, m=None):
        self.k.poly(m or self.lamp, F(s - w, y(v), d), F(s, y(v - w), d), F(s + w, y(v), d), F(s, y(v + w), d))

    def garland(self, F, pts, r=0.2, each=0.42, sides=5):
        """A fir garland along [ ( s, v, d ) ], its lamps and a red ball here and there."""
        k = self.k
        k.pipe(self.fir, [F(s, y(v), d) for s, v, d in pts], r, sides, caps=False)
        for a, b in zip(pts, pts[1:]):
            n = max(1, round(math.dist(a, b) / each))
            for i in range(n):
                u = (i + self.dice.random()) / n
                s, v, d = (mix(p, q, u) for p, q in zip(a, b))
                w = self.dice.uniform(-0.75, 0.75) * r
                self.bulb(F, s, v + w, d + math.sqrt(max(0, r * r - w * w)) + 0.03)

    def swag(self, F, s0, s1, v, sag, d, r=0.17, n=8):
        self.garland(F, [(mix(s0, s1, i / n), v - sag * (1 - (2 * i / n - 1) ** 2), d) for i in range(n + 1)], r)

    def bow(self, F, s, v, d, size):
        k = self.k
        for e in (-1, 1):
            k.poly(self.red, F(s, y(v), d + 0.05), F(s + e * size, y(v + size * 0.55), d + 0.02), F(s + e * size * 1.05, y(v - size * 0.3), d + 0.02))
            k.poly(self.red, F(s, y(v), d + 0.04), F(s + e * size * 0.35, y(v - size * 1.5), d), F(s + e * size * 0.75, y(v - size * 1.3), d))
        k.box(self.red, (size * 0.36, size * 0.36, 0.12), (s, y(v - size * 0.18), d + 0.06), F)

    def wreath(self, F, s, v, d, r):
        k, n = self.k, 16
        k.pipe(self.fir, [F(s + math.cos(TAU * i / n) * r, y(v) + math.sin(TAU * i / n) * r, d) for i in range(n + 1)], r * 0.24, 5, caps=False)
        for i in range(26):
            t, q = TAU * (i + self.dice.random() * 0.6) / 26, r * self.dice.uniform(0.84, 1.17)
            self.bulb(F, s + math.cos(t) * q, v + math.sin(t) * q, d + r * 0.24 + 0.02, 0.065)
        self.bow(F, s, v + r * 0.98, d + r * 0.25, r * 0.5)

    def tree(self, F, s, v, d, high):
        """A little fir in a tub with its lamps on."""
        k = self.k
        x, _, z = F(s, 0, d)
        r = high * 0.26
        k.turned(self.red, [(r * 0.45, 0), (r * 0.55, high * 0.12), (0, high * 0.12)], 10, (x, y(v), z), angle=30)
        rows = [(0, high * 0.12)]
        for i in range(4):
            rows += [(r * (1 - i / 4.2), high * (0.14 + i * 0.2)), (r * (1 - i / 4.2) * 0.55, high * (0.32 + i * 0.2))]
        k.turned(self.fir, rows + [(0.0, high)], 10, (x, y(v), z), angle=25)
        for i in range(34):
            q = i / 34
            t, h = i * 2.4, high * (0.18 + 0.76 * q)
            w = r * (1 - q) * 0.95 + 0.05
            G = Frame((x, 0, z), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            k.poly(self.lamp, *[G(a * 0.07, y(v) + h + b * 0.07, w) for a, b in ((-1, 0), (0, -1), (1, 0), (0, 1))])
        k.ball(self.lamp, 0.12, (x, y(v) + high + 0.05, z), (1, 1, 1), 6, 4)


def herald_square_lights():
    # The store dressed for the season: garlands and red cloth over the shop windows, a wreath with its red bow in every window over them, lamps wound round the
    # great columns, little firs on the canopy. (The walls behind are the store's.)
    k = Kit()
    Y = Yule(k)
    F, long = wall((-19.8, 148.1), (31.3, 128.4))
    c, end = long / 2, 8.5
    lines = spread(end, long - end, 6)
    for a, b in ((0.4, c - 4.2), (c + 4.2, long - 0.4)):
        Y.garland(F, [(mix(a, b, i / 8), 7.95, 0.72) for i in range(9)], 0.3, 0.16, 6)
    stops = [0.5, end / 2] + lines + [long - end / 2, long - 0.5]
    for a, b in zip(stops, stops[1:]):
        Y.bow(F, a, 7.95, 1.0, 0.55)
        if abs((a + b) / 2 - c) > 4.5:
            Y.swag(F, a, b, 4.75, 0.55, 0.72, 0.15)
    Y.bow(F, stops[-1], 7.95, 1.0, 0.55)
    for a, b in zip(lines, lines[1:]):
        Y.wreath(F, (a + b) / 2, 10.75, 0.3, 1.25)
        Y.swag(F, a, b, 17.5, 0.95, 0.85, 0.18)
        Y.bow(F, a, 17.45, 0.95, 0.6)
    Y.bow(F, lines[-1], 17.45, 0.95, 0.6)
    for s in (end / 2, long - end / 2):
        Y.wreath(F, s, 20.4, 0.35, 1.0)
    for s in lines[1:-1]:                                            # (Round and round each column.)
        turns, n = 9, 150
        for i in range(n):
            t = TAU * turns * i / n
            x, d = math.cos(t) * 0.66, math.sin(t) * 0.66 - 0.25
            if d < -0.45:
                continue
            u, w = (-math.sin(t), math.cos(t)), 0.085
            v = mix(ORDER + 2.6, HEAD - 1.7, i / n)
            k.poly(Y.lamp, *[F(s + x + u[0] * a * w, y(v + b * w), d + u[1] * a * w) for a, b in ((-1, 0), (0, -1), (1, 0), (0, 1))])
    for i in range(5):
        Y.tree(F, c + (i - 2) * 1.75, 5.12, 3.2, 1.9 if i != 2 else 2.4)
    Y.garland(F, [(c - 4.1, 5.15, 0.6), (c - 4.1, 5.15, 4.05), (c, 5.15, 4.1), (c + 4.1, 5.15, 4.05), (c + 4.1, 5.15, 0.6)], 0.18, 0.2)
    n = round(long / 0.42)                                           # (The great cornice's edge picked out.)
    for i in range(n):
        Y.bulb(F, long * (i + 0.5) / n, TOP + 1.35, 1.62, 0.09)
    # 34th Street: red cloth hung in swags over the shop windows, a wreath over each. 35th: a garland.
    G, deep = wall((-30.45, 0.4), (-30.5, 133.5))
    stops = spread(0, deep, 21)
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
        if i == 10:
            continue
        m, q = (a + b) / 2, 7
        if abs(i - 10) > 1:
            Y.wreath(G, m, 10.7, 0.42, 1.15)
        rows = [[G(mix(a, b, j / q), y(v - (0.0 if e == 0 else 0.5 + 0.75 * (1 - (2 * j / q - 1) ** 2))), 0.68) for j in range(q + 1)] for e, v in ((0, 7.95), (1, 7.95))]
        k.grid(Y.cloth, rows, angle=30)
        Y.swag(G, a, b, 7.95, 0.62, 0.8, 0.14)
        Y.bow(G, a, 7.95, 0.95, 0.5)
    H, deep = wall((31.3, 128.4), (29.8, 0.4))
    Y.garland(H, [(deep * i / 20, 7.95, 0.72) for i in range(21)], 0.24, 0.3)
    return k.node("herald-square-lights", 1.0, 0.0, 6)

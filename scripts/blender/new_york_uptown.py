"""St Bartholomew's Church on Park Avenue and the Plaza Hotel by Central Park, for City Drive (new-york.py makes them), on their mapped
outlines: the church whole, the hotel's foot, its upper floors and its roofs on a light shape of the floors between (scripts/new-york/shapes).
Metres, y up, +x uptown, +z to the right of that; from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND, gilt  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_corners import Walls, course, windows  # noqa: E402
from new_york_midtown import aside, entablature, flat, y  # noqa: E402
from new_york_waterside import flown  # noqa: E402
from paris import disc  # noqa: E402
import sculpt  # noqa: E402

g = GROUND
SOUTH, NORTH, WEST, EAST = ((0, -1), (-1, 0)), ((0, 1), (1, 0)), ((1, 0), (0, -1)), ((-1, 0), (0, 1))


def wall(side, x, z):
    """A wall that looks out that way, measured from ( x, z )."""
    return Frame((x, 0, z), *side)


def quoins(k, m, F, s, v0, v1, to, long=1.0, short=0.6, high=0.62, proud=0.07):
    """Pale blocks up an edge of a brick wall, a long one and a short one by turns. to: which way they run from the edge."""
    n = round((v1 - v0) / high)
    for i in range(n):
        a, b = mix(v0, v1, i / n) + 0.02, mix(v0, v1, (i + 1) / n) - 0.02
        e = s + to * (short if i % 2 else long)
        flat(k, m, F, min(s, e), max(s, e), a, b, proud)


def arcade(k, F, s0, s1, v0, v1, n, stone, dark, deep=0.7, rise=0.0, post=0.13):
    """A row of little round arches on slim columns with the dark behind them. rise: how much higher it is in the middle, in steps (under a gable)."""
    w = (s1 - s0) / n
    for i in range(n):
        a, b = s0 + i * w, s0 + (i + 1) * w
        up = rise * (1 - abs((i + 0.5) / n * 2 - 1))
        half = w * 0.36
        k.arch(stone, F, a, b, y(v0 + up), y(v1 + up), (a + b) / 2, half, y(v1 + up) - half - 0.22, foot=y(v0 + up), thick=deep, n=5, back=dark)
    for i in range(1, n):
        up = rise * (1 - abs(i / n * 2 - 1))
        k.column(stone, F, s0 + i * w, 0.1, y(v0 + up), y(v1 + up) - w * 0.36 - 0.2, post, 6)
    k.box(stone, (s1 - s0 + 0.2, 0.22, 0.5), ((s0 + s1) / 2, y(v0 - 0.22), 0.1), F)


def rounded(k, F, mid, half, foot, spring, pane, trim, d=0.02, wide=0.22, proud=0.12, n=7, bars=0):
    """A round-headed window laid on a wall: the dark pane, the band of stone round it, its bars."""
    ring = [(mid - half, foot)] + [(mid - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(mid + half, foot)]
    out = [(mid - half - wide, foot)] + [(mid - (half + wide) * math.cos(math.pi * i / n), spring + (half + wide) * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(mid + half + wide, foot)]
    k.poly(pane, *[F(s, y(v), d) for s, v in ring])
    k.grid(trim, [[F(s, y(v), d - 0.02) for s, v in ring], [F(s, y(v), d + proud) for s, v in ring], [F(s, y(v), d + proud) for s, v in out], [F(s, y(v), d - 0.05) for s, v in out]], angle=30)
    k.box(trim, (half * 2 + wide * 2 + 0.2, 0.18, proud + 0.14), (mid, y(foot - 0.18), d + proud / 2), F)
    for i in range(1, bars + 1):
        k.box(trim, (0.09, spring - foot + half * 0.7, 0.1), (mid - half + 2 * half * i / (bars + 1), y(foot), d + 0.05), F)


def st_bartholomews_church():
    # St Bartholomew's (1918, its dome 1930; the porch from the church before it, 1903): salmon brick striped with pale stone, a porch of three
    # deep carved arches on Park Avenue, a great arched window over it under a gallery and a gable, rose windows in the arms, and the
    # low dome in coloured tiles. The chapel beside it, the parish house, and the terrace with its umbrellas.
    k = Kit()
    stone, pale, carved = mat("sb_stone", 0xCBBFA9, 0.88), mat("sb_pale", 0xDCD2BF, 0.86), mat("sb_carved", 0xB3A68F, 0.9)
    brick, tile, ridge = mat("sb_brick", 0xA9866F, 0.9), mat("sb_tile", 0x7E5F5B, 0.8), mat("sb_ridge", 0x93746C, 0.8)
    dark, glass, door = mat("sb_dark", 0x2A2523, 0.9), mat("sb_glass", 0x3A4152, 0.25, 0.4), mat("sb_door", 0x5B4630, 0.45, 0.6)
    cream, blue, rust, gold = mat("sb_cream", 0xDCD3C3, 0.6), mat("sb_blue", 0x7C93A6, 0.6), mat("sb_rust", 0xB9836A, 0.6), gilt()
    C, FRONT, NAVE, EAVES, PEAK = 2.1, -43.4, 8.7, 21.5, 27.6

    # The steps, and the porch: a wide pale wall, the middle arch a little higher, each stepping in three times to its bronze doors.
    for i in range(5):
        k.box(stone, (25.6 + (4 - i) * 0.7, 0.17, 3.4 + (4 - i) * 0.7), (C, y(i * 0.17), FRONT + 0.6))
    W = wall(WEST, C, FRONT)
    TOP = 11.6
    for mid, half, spring, a, b in ((-7.7, 2.15, 5.3, -12.4, -4.55), (0, 2.75, 5.7, -4.55, 4.55), (7.7, 2.15, 5.3, 4.55, 12.4)):
        F = aside(W, 0, 0.35) if mid == 0 else W
        k.arch(stone, F, a, b, y(0.85), y(TOP), mid, half, y(spring), foot=y(0.85), thick=0.8, n=12, hood=(0.42, 0.16), inside=carved)
        # Its orders, each narrower and further in, on a column each side.
        for i in range(1, 4):
            r, d = half - i * 0.36, -0.8 * i
            ring = [(mid - r - 0.36, 0.85)] + [(mid - (r + 0.36) * math.cos(math.pi * j / 12), spring + (r + 0.36) * math.sin(math.pi * j / 12)) for j in range(13)] + [(mid + r + 0.36, 0.85)]
            inner = [(mid - r, 0.85)] + [(mid - r * math.cos(math.pi * j / 12), spring + r * math.sin(math.pi * j / 12)) for j in range(13)] + [(mid + r, 0.85)]
            k.grid(carved if i % 2 else stone, [[F(s, y(v), d) for s, v in ring], [F(s, y(v), d) for s, v in inner], [F(s, y(v), d - 0.8) for s, v in inner]], angle=30)
            for q in (-1, 1):
                k.column(pale, F, mid + q * (r + 0.18), d + 0.2, y(1.5), y(spring), 0.15, 8)
                k.box(stone, (0.4, 0.65, 0.4), (mid + q * (r + 0.18), y(0.85), d + 0.2), F)
        r, d = half - 1.08, -3.2
        k.poly(carved, *[F(s, y(v), d) for s, v in [(mid - r, spring - 0.5)] + [(mid - r * math.cos(math.pi * j / 10), spring + r * math.sin(math.pi * j / 10)) for j in range(11)] + [(mid + r, spring - 0.5)]])
        k.relief(carved, F, mid - r * 0.8, mid + r * 0.8, y(spring - 0.35), y(spring + r * 0.55), 14, 8, lambda s, v: -3.15 + 0.16 * abs(math.sin(s * 5.1) * math.cos(v * 4.3)))
        k.box(stone, (r * 2, 0.4, 0.3), (mid, y(spring - 0.8), d + 0.1), F)
        for q in (-1, 1):
            k.box(door, (r - 0.06, spring - 1.7, 0.16), (mid + q * r / 2, y(0.85), d + 0.05), F)
            for j in range(5):
                k.box(door, (r - 0.35, (spring - 1.7) / 5 - 0.16, 0.08), (mid + q * r / 2, y(0.95 + j * (spring - 1.7) / 5), d + 0.16), F)
    # The carved bands of figures between the arches, on columns of their own; the ledge over it all.
    for s0, s1 in ((-5.45, -3.25), (3.25, 5.45), (-12.3, -10.3), (10.3, 12.3)):
        k.relief(carved, W, s0, s1, y(5.0), y(6.5), 22, 12, lambda s, v: 0.4 + 0.3 * abs(math.sin(s * 4.2 + math.sin(v * 3) * 0.4)) * (0.5 + 0.5 * math.sin((v - 5.5) * 2.0)))
        for v in (4.7, 6.5):
            k.box(pale, (s1 - s0 + 0.2, 0.3, 0.85), ((s0 + s1) / 2, y(v), 0.38), W)
        for s in (s0 + 0.3, (s0 + s1) / 2, s1 - 0.3):
            k.column(pale, W, s, 0.42, y(1.5), y(4.7), 0.19, 8)
        k.box(stone, (s1 - s0, 0.65, 0.85), ((s0 + s1) / 2, y(0.85), 0.38), W)
    ring = [(C - 12.4, FRONT), (C + 12.4, FRONT), (C + 12.4, -38), (C - 12.4, -38)]
    P = Walls([(C - 12.4, -38.0), (C - 12.4, FRONT), (C + 12.4, FRONT), (C + 12.4, -38.0)])
    for i in (0, 2):
        a, b = P.side(i)
        flat(k, stone, P, a, b - 1e-6, 0, TOP)
        m = (a + b) / 2
        rounded(k, P.part(0), m, 1.15, 5.6, 7.4, glass, pale, 0.03, 0.35, 0.16)
        flat(k, door, P, m - 0.55, m + 0.55, 0.9, 3.4, 0.05)
    stops = [P.at[i] for i in range(4)] + [P.at[4]]
    course(k, pale, P, stops[:-1], [(0, y(TOP - 0.5)), (0.22, y(TOP - 0.35)), (0.34, y(TOP)), (0.12, y(TOP + 0.06)), (0.12, y(TOP + 0.75)), (0.24, y(TOP + 0.85)), (0.24, y(TOP + 1.0)), (-0.4, y(TOP + 1.0)), (-0.4, y(TOP))])
    k.poly(stone, *[(x, y(TOP + 0.05), z) for x, z in ring])
    # Two poles, slanting out over the steps.
    for s in (-4.6, 4.6):
        k.pipe(door, [W(s, y(TOP - 0.6), 0.1), W(s, y(TOP + 3.2), 5.4)], 0.07, 6)
        k.ball(gold, 0.16, W(s, y(TOP + 3.25), 5.45), segs=6, rings=4)

    # The west wall over the porch: two tall flat piers, between them the great arch, stepping in, five lights and their figures in it.
    F = wall(WEST, C, -38.2)
    LOW = TOP
    k.arch(brick, F, -6.7, 6.7, y(LOW), y(23.4), 0, 4.75, y(17.2), foot=y(LOW), thick=0.6, n=18, hood=(0.55, 0.12), inside=pale)
    for i in (1, 2):
        r, d = 4.75 - i * 0.34, -0.6 * i
        line = lambda r: [(-r, LOW)] + [(-r * math.cos(math.pi * j / 18), 17.2 + r * math.sin(math.pi * j / 18)) for j in range(19)] + [(r, LOW)]  # noqa: E731
        k.grid(stone if i == 1 else carved, [[F(s, y(v), d) for s, v in line(r + 0.34)], [F(s, y(v), d) for s, v in line(r)], [F(s, y(v), d - 0.6) for s, v in line(r)]], angle=30)
    R, D = 4.07, -1.75
    k.poly(glass, *[F(s, y(v), D) for s, v in line(R)])
    w = 2 * R / 5
    for i in range(5):
        s = -R + (i + 0.5) * w
        top = [17.0, 17.9, 18.2, 17.9, 17.0][i]
        k.arch(carved, aside(F, 0, D + 0.32), s - w / 2, s + w / 2, y(top - 1.4), y(top + 0.25), s, w * 0.33, y(top - 0.6), foot=y(top - 1.4), thick=0.3, n=6)
        k.box(carved, (w, 0.3, 0.3), (s, y(14.0), D + 0.12), F)
    for i in range(6):
        s = -R + i * w
        k.column(pale, F, s * 0.985, D + 0.3, y(LOW), y(16.3), 0.16, 6)
    for i in range(1, 5):
        s = -R + i * w
        sculpt.someone(k, carved, F(s, y(17.9 if i in (2, 3) else 17.4), D + 0.35), 1.9, triangles=160)
    # (Its tracery over the lights.)
    for r, s, q in ((1.0, 0, 20.0), (0.62, -1.9, 19.2), (0.62, 1.9, 19.2)):
        k.grid(carved, [disc(F, r * a, D + b, s, y(q), 16) for a, b in ((1.18, 0.05), (1.18, 0.3), (0.86, 0.3), (0.86, 0.05))], True, 25)
    # Its gallery under the gable, the gable with an eye in it, the piers and the round-cornered turrets at its sides.
    arcade(k, F, -6.7, 6.7, 22.7, 24.9, 9, pale, dark, 0.7)
    for q in (-1, 1):
        quoins(k, stone, F, q * 6.65, LOW + 0.2, 22.4, -q, 1.15, 0.6, 0.8, 0.05)
    k.poly(brick, *[F(s, y(v), 0) for s, v in ((-6.7, 24.9), (6.7, 24.9), (6.7, 25.3), (0, 29.0), (-6.7, 25.3))])
    k.grid(stone, [disc(F, r, d, 0, y(26.7), 18) for r, d in ((0.95, 0.02), (0.95, 0.2), (0.62, 0.2), (0.62, 0.05))], True, 25)
    k.poly(glass, *disc(F, 0.64, 0.05, 0, y(26.7), 18))
    for q in (-1, 1):
        rail = [(q * 8.9, 24.1), (q * 6.7, 25.3), (0, 29.0)]
        k.grid(pale, [[F(s, y(v + e), d) for s, v in rail] for e, d in ((0, 0), (0.05, 0.3), (0.42, 0.3), (0.42, -0.9), (0, -0.9))], angle=20)
        k.box(stone, (1.7, 23.9 - LOW + 1.6, 0.7), (q * 7.5, y(LOW), 0.2), F)
        k.box(pale, (1.95, 0.5, 0.95), (q * 7.5, y(25.4), 0.2), F)
        k.box(pale, (1.5, 0.6, 0.6), (q * 7.5, y(25.9), 0.2), F, 0.2)
        x, z = C + q * 9.9, -37.3
        k.turned(stone, [(1.75, y(0)), (1.75, y(22.4))], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for a in range(8):
            G = around(TAU * a / 8, 1.75 * math.cos(TAU / 16), 0, x, z)
            for v0, v1 in ((11.8, 14.0), (14.7, 17.0), (17.7, 20.0)):
                flat(k, brick, G, -0.42, 0.42, v0, v1, 0.03)
            flat(k, dark, G, -0.2, 0.2, 20.6, 21.9, 0.04)
        for v in (20.2, 22.2):
            k.turned(pale, [(1.75, y(v)), (2.0, y(v + 0.15)), (2.0, y(v + 0.45)), (1.75, y(v + 0.6))], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(brick, [(1.72, y(22.8)), (1.72, y(24.0))], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(tile, [(1.95, y(24.0)), (0.05, y(25.1))], 8, (x, 0, z), turn=TAU / 16, angle=20)

    # The nave's two long walls: three bays each, a great round arch in every one with three lights and a carved lunette in it, and the
    # gallery of little arches right along under the tiles.
    Z0, Z1 = -36.8, -15.8
    for side, x, sign in ((SOUTH, C - NAVE, -1), (NORTH, C + NAVE, 1)):
        F = wall(side, x, (Z0 + Z1) / 2)
        L = (Z1 - Z0) / 2
        for i in range(3):
            a, b = -L + i * 7, -L + (i + 1) * 7
            m = (a + b) / 2
            k.arch(brick, F, a, b, y(9), y(18.8), m, 2.35, y(15.6), foot=y(9), thick=0.55, n=12, hood=(0.36, 0.1), inside=pale, back=glass)
            G = aside(F, m, -0.3)
            k.relief(carved, G, -2.0, 2.0, y(15.6), y(17.2), 16, 8, lambda s, v: 0.1 + 0.14 * abs(math.sin(s * 4.4) * math.sin(v * 4.4)))
            k.box(pale, (4.7, 0.34, 0.3), (0, y(15.3), 0), G)
            for s in (-0.8, 0.8):
                k.column(pale, G, s, 0, y(9), y(15.3), 0.15, 6)
            for s in (-1.6, 0, 1.6):
                k.arch(pale, G, s - 0.8, s + 0.8, y(14.1), y(15.3), s, 0.58, y(14.55), foot=y(14.1), thick=0.2, n=5)
            if i:
                k.box(stone, (0.9, 9.8, 0.22), (a, y(9), 0.08), F)
        for v in (12.3, 18.6):
            k.box(pale, (2 * L, 0.3, 0.2), (0, y(v), 0.06), F)
        for i in range(3):
            for q in (0, 7):
                quoins(k, stone, F, -L + i * 7 + q, 9.4, 18.6, 1 if q == 0 else -1, 1.0, 0.7, 0.75, 0.04)
        for i in range(3):
            a = -L + i * 7
            arcade(k, F, a + 0.5, a + 6.5, 19.3, 21.1, 6, pale, dark, 0.55, 0, 0.1)
            for q in (a, a + 6.5):
                flat(k, brick, F, q, q + 0.5, 18.8, 21.1)
            flat(k, brick, F, a, a + 7, 18.8, 19.1, 0.0)
        k.cornice(pale, F, -L, L, [(0, y(21.1)), (0.15, y(21.1)), (0.55, y(21.45)), (0.55, y(21.7)), (0, y(21.8))], False)
        # The roof's slope from there up to the ridge, in rows of tiles.
        rows = [[(x + sign * (0.6 if i == 0 else 0) - sign * (NAVE + (0.6 if i == 0 else 0)) * i / 9 if i else x + sign * 0.6, y(mix(21.6, 27.4, i / 9) + e), z) for z in (Z0 - 0.6, -6.6)] for i in range(10) for e in ((0, 0.1) if 0 < i < 9 else (0,))]
        k.grid(tile, rows, angle=10)
    k.box(ridge, (0.5, 0.3, 30.4), (C, y(27.25), -22))
    k.poly(brick, *[(C + s, y(v), Z0) for s, v in ((-NAVE, 21.6), (NAVE, 21.6), (0, 27.4))])

    # The chapel along 50th Street: stone and brick in stripes, five round windows, small pairs over them, a gable to the avenue.
    X0, X1 = -16.9, C - NAVE
    F = wall(SOUTH, X0, -28)
    flat(k, brick, F, -10, 11.4, 0, 9.6)
    for v in (0, 1.6, 6.7, 9.2):
        k.box(pale if v else stone, (21.4, 0.42 if v else 1.2, 0.2), (0.7, y(v), 0.06), F)
    for i in range(5):
        s = -8 + i * 4.2
        rounded(k, F, s, 0.95, 2.4, 5.0, glass, pale, 0.03, 0.34, 0.16, 8, 1)
        for q in (-0.55, 0.55):
            rounded(k, F, s + q, 0.3, 7.5, 8.4, dark, pale, 0.03, 0.14, 0.1, 5)
    m = (X0 + X1) / 2
    k.grid(tile, [[(mix(X0 - 0.5, m, i / 6), y(mix(9.5, 13.4, i / 6) + e), z) for z in (-39.9, -15.8)] for i in range(7) for e in ((0, 0.09) if 0 < i < 6 else (0,))], angle=10)
    k.grid(tile, [[(mix(m, X1, i / 2), y(mix(13.4, 11.4, i / 2)), z) for z in (-39.9, -15.8)] for i in range(3)], angle=10)
    k.box(ridge, (0.4, 0.26, 24), (m, y(13.3), -27.9))
    F = wall(WEST, m, -40.0)
    h = (X1 - X0) / 2
    k.poly(stone, *[F(s, y(v), 0) for s, v in ((-h, 0), (h, 0), (h, 9.6), (0, 13.9), (-h, 9.6))])
    for q in (-1, 1):
        k.grid(pale, [[F(s, y(v + e), d) for s, v in ((q * (h + 0.3), 9.5), (0, 14.0))] for e, d in ((0, 0), (0, 0.22), (0.35, 0.22), (0.35, -0.5))], angle=20)
    for s in (-0.95, 0, 0.95):
        rounded(k, F, s, 0.33, 9.2, 10.7, dark, pale, 0.03, 0.16, 0.1, 6)
    rounded(k, F, -1.2, 1.3, 5.2, 7.0, glass, pale, 0.03, 0.4, 0.2, 9, 1)
    flat(k, stone, wall(SOUTH, X0, -39.7), -0.7, 0.7, 0, 9.6)
    # The narrow aisle on the other side, on 51st Street.
    F = wall(NORTH, 12.5, -27.4)
    flat(k, brick, F, -10.6, 11.6, 0, 10.6)
    for v in (0, 4.6, 10.2):
        k.box(pale, (22.2, 0.4 if v else 1.0, 0.2), (0.5, y(v), 0.06), F)
    for i in range(6):
        rounded(k, F, -8.4 + i * 3.6, 0.7, 5.6, 8.0, glass, pale, 0.03, 0.26, 0.12, 6)
    k.poly(tile, (12.9, y(10.6), -38), (12.9, y(10.6), -15.8), (C + NAVE, y(12.2), -15.8), (C + NAVE, y(12.2), -38))

    # The arms: a gable north and south, a rose of twelve petals in it, a row of blind arches under that, steps of little arches over it.
    ZM, HALF = -6.6, 9.2
    for side, x, sign in ((SOUTH, -20.5, -1), (NORTH, 21.2, 1)):
        F = wall(side, x, ZM)
        k.poly(brick, *[F(s, y(v), 0) for s, v in ((-HALF, 0), (HALF, 0), (HALF, 21.5), (0, 27.4), (-HALF, 21.5))])
        r, v0 = 4.1, 14.9
        k.grid(pale, [disc(F, r * a, d, 0, y(v0), 36) for a, d in ((1.22, 0.02), (1.22, 0.32), (1.1, 0.42), (1.03, 0.42), (1.0, 0.1))], True, 25)
        k.poly(glass, *disc(F, r, 0.08, 0, y(v0), 36))
        for i in range(12):
            a = TAU * i / 12
            c, e = math.cos(a), math.sin(a)
            k.pipe(pale, [F(c * r * q, y(v0) + e * r * q, 0.22) for q in (0.2, 0.7)], 0.11, 5)
            b = a + TAU / 24
            k.grid(pale, [disc(F, r * q, d, math.cos(b) * r * 0.82, y(v0) + math.sin(b) * r * 0.82, 9) for q, d in ((0.17, 0.08), (0.17, 0.3), (0.12, 0.3), (0.12, 0.08))], True, 25)
        for q in (0.2, 0.68):
            k.grid(pale, [disc(F, r * (q + e), d, 0, y(v0), 24) for e, d in ((0.035, 0.08), (0.035, 0.34), (-0.035, 0.34), (-0.035, 0.08))], True, 25)
        arcade(k, aside(F, 0, 0.55), -6.4, 6.4, 7.7, 9.7, 9, pale, dark, 0.5, 0, 0.12)
        k.poly(pale, F(-6.4, y(9.7), 0), F(6.4, y(9.7), 0), F(6.4, y(9.7), 0.55), F(-6.4, y(9.7), 0.55))
        for i in range(7):
            s = (i - 3) * 1.55
            v = 23.4 - abs(i - 3) * 0.85
            rounded(k, F, s, 0.42, v - 1.0, v + 0.3, dark, pale, 0.03, 0.2, 0.14, 6)
        for v in (3.6, 7.2):
            k.box(pale, (2 * HALF - 2, 0.32, 0.2), (0, y(v), 0.06), F)
        for q in (-1, 1):
            k.box(stone, (1.9, 22.4, 0.75), (q * (HALF - 0.8), y(0), 0.2), F)
            k.box(brick, (0.95, 6.5, 0.1), (q * (HALF - 0.8), y(11.2), 0.6), F)
            k.box(brick, (0.95, 6.5, 0.1), (q * (HALF - 0.8), y(3.2), 0.6), F)
            k.box(pale, (2.2, 0.5, 1.05), (q * (HALF - 0.8), y(22.4), 0.2), F)
            quoins(k, stone, F, q * (HALF - 1.75), 4.0, 20.6, -q, 1.0, 0.45, 0.75, 0.05)
            k.box(pale, (1.7, 0.9, 0.8), (q * (HALF - 0.8), y(22.9), 0.2), F, 0.15)
            k.grid(pale, [[F(s, y(v + e), d) for s, v in ((q * HALF, 21.4), (0, 27.5))] for e, d in ((0, 0), (0.03, 0.3), (0.42, 0.3), (0.42, -0.6))], angle=20)
        for i in range(4):
            rounded(k, F, -4.2 + i * 2.8, 0.62, 4.4, 6.0, glass, pale, 0.03, 0.24, 0.12, 6)
        # Its walls round the corner, and its roof.
        for face, z in ((WEST, ZM - HALF), (EAST, ZM + HALF)):
            G = wall(face, (x + C + sign * NAVE) / 2, z)
            w = abs(x - C - sign * NAVE) / 2
            flat(k, brick, G, -w, w, 0, 18.8)
            arcade(k, G, -w + 0.9, w - 0.9, 19.3, 21.1, 5, pale, dark, 0.5, 0, 0.1)
            for s0, s1, v0, v1 in ((-w, w, 18.8, 19.3), (-w, -w + 0.9, 19.3, 21.1), (w - 0.9, w, 19.3, 21.1)):
                flat(k, brick, G, s0, s1, v0, v1)
            k.cornice(pale, G, -w, w, [(0, y(21.1)), (0.15, y(21.1)), (0.55, y(21.45)), (0.55, y(21.7)), (0, y(21.8))], False)
            for q in (-1, 1):
                quoins(k, stone, G, q * w, 0.4, 18.8, -q, 1.5, 0.9, 0.75, 0.05)
            for v in (7.2, 12.3, 18.4):
                k.box(pale, (2 * w, 0.3, 0.18), (0, y(v), 0.05), G)
            rows = [[(q, y(mix(21.6, 27.3, i / 9) + e), z + (0.6 if face is EAST else -0.6) * (1 if i == 0 else 0) + (ZM - z) * i / 9) for q in (x - sign * 0.6, C)] for i in range(10) for e in ((0, 0.1) if 0 < i < 9 else (0,))]
            k.grid(tile, rows, angle=10)
    k.box(ridge, (41, 0.3, 0.5), (0.35, y(27.15), ZM))

    # The end behind the altar, plain, a gable to the street behind.
    for side, s, a, b in ((SOUTH, -9.8, -20.3, -2.6), (NORTH, 14.2, 2.6, 20.3)):
        F = wall(side, s, 0)
        flat(k, brick, F, a, b, 0, 19)
        for v in (6, 12.3, 18.6):
            k.box(pale, (b - a, 0.3, 0.18), ((a + b) / 2, y(v), 0.05), F)
        for i in range(4):
            rounded(k, F, mix(a, b, (i + 0.5) / 4), 0.8, 13.6, 16.4, glass, pale, 0.03, 0.26, 0.12, 6)
    F = wall(EAST, C, 20.3)
    k.poly(brick, *[F(s, y(v), 0) for s, v in ((-12.1, 0), (11.9, 0), (11.9, 19), (0, 24.4), (-12.1, 19))])
    for i in range(3):
        rounded(k, F, -5 + i * 5, 1.1, 11.5, 15.6, glass, pale, 0.03, 0.3, 0.14, 7)
    for q in (-1, 1):
        k.poly(tile, (C + q * 12.5, y(18.8), 2.6), (C + q * 12.5, y(18.8), 20.7), (C, y(24.5), 20.7), (C, y(24.5), 2.6))

    # The crossing: four square shoulders under low tiles, and over them eight sides of brick with pale edges, a gallery, and the dome.
    cx, cz, R = 1.4, -6.6, 9.9
    for a in range(4):
        t = TAU * (a + 0.5) / 4
        F = around(t, 0, 0, cx, cz)
        k.box(brick, (6.2, 8.6, 11.0), (0, y(21.5), 5.8), F)
        for s in (-3.1, 3.1):
            k.box(pale, (0.6, 8.6, 0.6), (s, y(21.5), 11.1), F)
        for v in (26.4, 28.6):
            k.box(pale, (6.5, 0.28, 11.3), (0, y(v), 5.8), F)
        k.relief(carved, aside(F, 0, 11.32), -2.7, 2.7, y(27.2), y(28.2), 18, 4, lambda s, v: 0.05 + 0.1 * abs(math.sin(s * 3.5)))
        k.box(tile, (7.0, 1.2, 11.6), (0, y(30.1), 5.8), F, 0.55)
    k.turned(brick, [(R, y(21.6)), (R, y(32.0))], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    for a in range(8):
        F = around(TAU * a / 8, R * math.cos(TAU / 16), 0, cx, cz)
        half = R * math.sin(TAU / 16)
        arcade(k, aside(F, 0, 0.3), -half + 0.55, half - 0.55, 32.0, 33.7, 9, pale, dark, 0.3, 0, 0.09)
        k.poly(pale, F(-half, y(32.0), 0), F(half, y(32.0), 0), F(half, y(32.0), 0.3), F(-half, y(32.0), 0.3))
        for v in (28.0, 29.4):
            k.box(pale, (2 * half, 0.22, 0.2), (0, y(v), 0.06), F)
        for i in range(7):
            flat(k, dark if i % 2 else pale, F, mix(-half + 0.8, half - 0.8, i / 7), mix(-half + 0.8, half - 0.8, (i + 1) / 7) - 0.1, 28.35, 29.25, 0.05)
        c, e = math.cos(TAU * (a + 0.5) / 8), math.sin(TAU * (a + 0.5) / 8)
        G = around(TAU * (a + 0.5) / 8, R, 0, cx, cz)
        k.box(pale, (1.15, 12.4, 0.8), (0, y(21.6), -0.2), G)
    k.turned(pale, [(R + 0.1, y(33.7)), (R + 0.55, y(33.9)), (R + 0.55, y(34.2)), (R - 0.2, y(34.35))], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    # The dome's tiles, a round of them in each of its eight sides: rings, a cross, a border.
    AROUND, UP, r0, base, tall = 13, 15, R - 0.35, 34.2, 6.3

    def spot(a, u, v):
        t = math.pi / 2 * v * 0.985
        q = math.cos(t) ** 0.92
        edge = math.cos(TAU / 16) / math.cos(u * TAU / 16)
        b = TAU * (a + u / 2) / 8
        out = r0 * q * mix(edge, 1, 0.35 + 0.65 * v)
        return (cx + math.cos(b) * out, y(base + tall * math.sin(t)), cz + math.sin(b) * out)
    for a in range(8):
        for i in range(AROUND):
            for j in range(UP):
                u, v = (i + 0.5) / AROUND * 2 - 1, (j + 0.5) / UP
                wide = max(0.05, math.cos(math.pi / 2 * v)) * 3.7
                p, q = u * wide, (v - 0.36) * 9.4
                far = math.hypot(p, q)
                if abs(u) > 0.88 or v > 0.93:
                    m = stone
                elif abs(u) > 0.74 or j == 0:
                    m = rust
                elif 2.05 < far < 2.65:
                    m = cream
                elif far <= 2.05:
                    m = cream if abs(p) < 0.42 or abs(q) < 0.42 else (blue if (i + j) % 2 else rust)
                else:
                    m = blue if (i + j) % 2 else cream
                us, vs = (i / AROUND * 2 - 1, (i + 1) / AROUND * 2 - 1), (j / UP, (j + 1) / UP)
                k.add(m, [spot(a, us[0], vs[0]), spot(a, us[1], vs[0]), spot(a, us[1], vs[1]), spot(a, us[0], vs[1])], [(0, 1, 2, 3)], 179)
        k.pipe(pale, [spot(a, 1, v / 8) for v in range(9)], [0.24 - 0.015 * v for v in range(9)], 5)
    k.turned(pale, [(1.3, y(40.2)), (1.2, y(40.9)), (0.8, y(41.0))], 12, (cx, 0, cz))
    k.turned(gold, [(0.75, y(41.0)), (0.5, y(41.3)), (0.62, y(41.7)), (0.3, y(42.1)), (0.12, y(42.3))], 12, (cx, 0, cz))
    k.pipe(gold, [(cx, y(42.2), cz), (cx, y(44.6), cz)], 0.07, 6)
    k.pipe(gold, [(cx - 0.6, y(43.9), cz), (cx + 0.6, y(43.9), cz)], 0.07, 6)

    # The parish house on 50th Street behind the terrace: brick and stone the same, three floors under a tiled roof.
    H = Walls([(-39.2, 19.1), (-39.2, -15.7), (-21, -15.7), (-21, 19.1)])
    for i in range(3):
        a, b = H.side(i)
        flat(k, brick, H, a, b - 1e-6, 0, 14)
        n = max(3, round((b - a) / 4))
        for j in range(n):
            s = mix(a, b, (j + 0.5) / n)
            for foot, spring, half in ((1.4, 3.6, 0.95), (6.0, 7.9, 0.6), (10.4, 12.0, 0.6)):
                for e in ((0,) if half > 0.9 else (-0.8, 0.8)):
                    rounded(k, H.part(0), s + e, half, foot, spring, glass, pale, 0.03, 0.22, 0.12, 6)
    flat(k, brick, wall(EAST, -30.1, 19.1), -9.1, 9.1, 0, 14)
    stops = [H.at[0], H.at[1], H.at[2], H.at[3]]
    for v, h, d in ((0, 1.0, 0.16), (5.0, 0.4, 0.14), (9.5, 0.4, 0.14), (13.4, 0.7, 0.4)):
        course(k, pale, H, stops, [(0, y(v)), (d, y(v)), (d, y(v + h)), (0, y(v + h))])
    for q in (-1, 1):
        k.grid(tile, [[(mix(-30.1 + q * 9.7, -30.1, i / 6), y(mix(13.9, 18.6, i / 6) + e), z) for z in (-16.2, 19.4)] for i in range(7) for e in ((0, 0.1) if 0 < i < 6 else (0,))], angle=10)
    for z in (-15.7, 19.1):
        k.poly(brick, (-39.2, y(14), z), (-21, y(14), z), (-30.1, y(18.5), z))
    flat(k, brick, wall(WEST, -16, 5), -5, 6.2, 0, 12.5)
    k.poly(tile, (-21, y(12.5), 5), (-9.8, y(12.5), 5), (-9.8, y(12.5), 19.1), (-21, y(12.5), 19.1))

    # The terrace on the corner of the avenue: a low stone wall with hedges on it, umbrellas and tables.
    hedge, canvas, iron = mat("sb_hedge", 0x3F5F36, 0.95), mat("sb_canvas", 0xEFE8D8, 0.85), mat("sb_iron", 0x33363A, 0.5, 0.5)
    T0, T1, Z = -39.2, -17.4, -36.4
    k.box(stone, (T1 - T0, 1.0, -15.7 - Z), ((T0 + T1) / 2, y(0), (Z - 15.7) / 2))
    for size, at in (((T1 - T0, 1.9, 0.5), ((T0 + T1) / 2, y(0), Z)), ((0.5, 1.9, -15.7 - Z), (T0, y(0), (Z - 15.7) / 2))):
        k.box(stone, size, at)
        k.box(hedge, (size[0] - 0.05 if size[0] > 1 else 0.8, 0.75, size[2] - 0.05 if size[2] > 1 else 0.8), (at[0], y(1.85), at[2]))
    for i in range(5):
        for j in range(3):
            x, z = -36.4 + i * 4.1, -33.4 + j * 5.2 + (i % 2) * 0.8
            k.pipe(iron, [(x, y(1.0), z), (x, y(3.6), z)], 0.05, 5)
            k.turned(canvas, [(1.75, y(3.15)), (1.7, y(3.35)), (0.06, y(3.95))], 8, (x, 0, z), angle=20)
            k.turned(iron, [(0.55, y(1.72)), (0.55, y(1.78)), (0, y(1.78))], 8, (x, 0, z))
    return k.node("st-bartholomews-church", 9, 0.42, 14, broad=True)


# The Plaza's outline, a wall's frame's way round: its western back first, then Central Park South, the fountain's side, 58th Street.
PLAZA = [(-31.5, -45.4), (-1.3, -45.4), (-1.1, -35.8), (18.9, -35.8), (19.1, -38.2), (30, -38.2), (30, -18.1), (28.2, -18.1), (28.2, 13.7), (30, 13.7),
         (30, 33.4), (24, 37.4), (8.2, 37.4), (8.2, 35.2), (-11.9, 35.2), (-11.9, 37.4), (-29, 37.4), (-32.7, 33), (-32.7, 13.3), (-31.5, 13.3)]


def plaza_hotel():
    # The Plaza (1907): over ten plain floors of white brick, a belt of garlands, a stone balcony all round, an open gallery of arches
    # between pavilions, and the steep green roofs: two rows of dormers, five tall gables with copper edges, a round turret with a bronze
    # dome at both corners by the fountain. And its marble foot, with the porch on the square. No name on it.
    k = Kit()
    white, marble, trim = mat("pz_white", 0xE4DDCD, 0.88), mat("pz_marble", 0xE9E3D6, 0.8), mat("pz_trim", 0xD9D0BD, 0.86)
    pane, bar, dark = mat("pz_pane", 0x39434A, 0.2, 0.4), mat("pz_bar", 0x5D6660, 0.6), mat("pz_dark", 0x2B2A28, 0.8)
    copper, tiles, bronze, brass = mat("pz_copper", 0x7FB59C, 0.65, 0.1), mat("pz_tiles", 0x4C6B57, 0.7), mat("pz_bronze", 0x4A3F36, 0.4, 0.5), mat("pz_brass", 0xB08D4C, 0.35, 0.8)
    glow = mat("pz_glow", 0xF6DFA8, 0.5, emit=0xF2C878, strength=1.1)
    W = Walls(PLAZA)
    n = len(PLAZA)
    stops = W.at[:-1]
    PAVILIONS, MIDDLES = (5, 9, 11, 15, 17), (7, 13, 19)

    def row(i, v0, v1, wide, frame, stone=white, deep=0.35, glass=pane, cross=bar, end=0.0):
        a, b = W.side(i)
        b -= 1e-6
        if b - a < 3.4 or i < 4:  # (Its back's against the next building.)
            flat(k, stone, W, a, b, v0, v1)
            return
        if end:
            flat(k, stone, W, a, a + end, v0, v1)
            flat(k, stone, W, b - end, b, v0, v1)
            a, b = a + end, b - end
        c = max(1, round((b - a) / wide))
        windows(k, stone, glass, cross, W, [mix(a, b, j / c) for j in range(c + 1)], y(v0), y(v1), frame, deep)

    def rail(F, a, b, v, d, tall=0.95, step=0.8, m=trim):
        """A stone rail on little posts."""
        k.box(m, (b - a, 0.16, 0.34), ((a + b) / 2, y(v + tall - 0.16), d), F)
        k.box(m, (b - a, 0.14, 0.34), ((a + b) / 2, y(v), d), F)
        c = max(1, round((b - a) / step))
        for j in range(c):
            s = mix(a, b, (j + 0.5) / c)
            k.grid(m, [[F(s + p * r, y(q), d + e * r) for p, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, r in ((v + 0.14, 0.07), (v + 0.36, 0.13), (v + tall - 0.16, 0.06))], True, 50)

    def garlands(i, v, step=2.6):
        a, b = W.side(i)
        c = max(1, round((b - a) / step))
        for j in range(c):
            s0, s1 = mix(a, b, j / c) + 0.12, mix(a, b, (j + 1) / c) - 0.12
            k.pipe(trim, [W(mix(s0, s1, q / 4), y(v - 0.62 * (1 - (q / 2 - 1) ** 2)), 0.12) for q in range(5)], [0.08, 0.15, 0.2, 0.15, 0.08], 4)
            k.box(trim, (0.26, 0.6, 0.24), (s0 - 0.12, y(v - 0.4), 0.1), W)

    # Its foot: three floors of marble, the lowest tall; a belt over each.
    for i in range(n):
        row(i, 0.9, 7.6, 4.3, (0.2, 0.08, 0.2), marble, 0.5, pane, bar, 0.9)
        row(i, 8.4, 12.6, 4.3, (0.24, 0.16, 0.16), marble, 0.4, pane, bar, 0.9)
        row(i, 13.2, 16.4, 4.3, (0.3, 0.2, 0.2), marble, 0.35, pane, bar, 0.9)
    course(k, marble, W, stops, [(0.3, y(0)), (0.3, y(0.8)), (0, y(0.95))])
    course(k, marble, W, stops, [(0, y(7.5)), (0.3, y(7.7)), (0.42, y(8.1)), (0.42, y(8.3)), (0, y(8.45))])
    course(k, marble, W, stops, [(0, y(12.5)), (0.22, y(12.7)), (0.3, y(13.1)), (0, y(13.25))])
    course(k, marble, W, stops, [(0, y(16.2)), (0.3, y(16.4)), (0.75, y(16.8)), (0.75, y(17.1)), (0, y(17.2))])
    for i in PAVILIONS + MIDDLES:
        a, b = W.side(i)
        c = max(1, round((b - a - 1.8) / 4.3))
        for j in range(c):
            s = mix(a + 0.9, b - 0.9, (j + 0.5) / c)
            # A key stone over the tall ones, a small balcony under every second one of the row above.
            k.box(marble, (0.7, 1.2, 0.35), (s, y(6.2), 0.14), W, 1.2)
            if (j + i) % 2 == 0:
                F = W.part(s)
                k.box(marble, (2.7, 0.24, 1.0), (0, y(8.6), 0.5), F)
                rail(F, -1.3, 1.3, 8.8, 0.9, 0.85, 0.45, marble)

    # The porch on the square: steps, eight columns in pairs, a balcony over them with lamps on it, three lit doors.
    F = wall(EAST, -1.8, 35.2)
    for i in range(4):
        k.box(marble, (18.6 + (3 - i) * 0.7, 0.18, 6.2 + (3 - i) * 0.7), (0, y(i * 0.18), 2.4), F)
    for s in (-8.4, -7.0, -3.3, -1.9, 1.9, 3.3, 7.0, 8.4):
        k.column(marble, F, s, 4.5, y(0.72), y(6.4), 0.42, 12)
    entablature(k, marble, aside(F, 0, 0), -9.2, 9.2, 6.4, 7.9, 4.95, 0.5)
    k.box(marble, (18.4, 1.5, 4.9), (0, y(6.4), 2.5), F)
    rail(F, -9.2, 9.2, 7.95, 5.0, 1.0, 0.5, marble)
    for s in (-5.2, 0, 5.2):
        k.box(dark, (3.0, 5.2, 0.5), (s, y(0.72), 0.1), F)
        for q in (-0.7, 0.7):
            k.box(glow, (1.2, 2.7, 0.1), (s + q, y(0.95), 0.38), F)
        k.box(glow, (2.6, 1.3, 0.1), (s, y(4.2), 0.38), F)
        k.box(brass, (3.0, 0.14, 0.2), (s, y(3.9), 0.4), F)
        for q in (-1.42, 0, 1.42):
            k.box(brass, (0.1, 3.2, 0.2), (s + q, y(0.72), 0.4), F)
    for s in (-9.6, -5.2, 5.2, 9.6):
        k.column(bronze, F, s, 5.7, y(0.0), y(2.9), 0.11, 6)
        for a in range(5):
            r = 0.0 if a == 4 else 0.42
            k.ball(glow, 0.2, F(s + math.cos(TAU * a / 4) * r, y(3.45 if a == 4 else 3.05), 5.7 + math.sin(TAU * a / 4) * r), segs=8, rings=5)
        k.pipe(bronze, [F(s - 0.42, y(2.8), 5.7), F(s + 0.42, y(2.8), 5.7)], 0.05, 4)
        k.pipe(bronze, [F(s, y(2.8), 5.28), F(s, y(2.8), 6.12)], 0.05, 4)

    # Over the plain floors: small balconies, a belt of garlands, one more floor, the great balcony on its blocks.
    for i in range(n):
        row(i, 53.0, 58.0, 3.3, (0.27, 0.34, 0.14))
    course(k, trim, W, stops, [(0, y(52.9)), (0.16, y(53.0)), (0.34, y(53.4)), (0.34, y(53.6)), (0, y(53.7))])
    for i in PAVILIONS + MIDDLES:
        garlands(i, 52.7)
        a, b = W.side(i)
        c = round((b - a) / 1.1)
        for j in range(c):
            k.box(trim, (0.42, 0.55, 0.8), (mix(a, b, (j + 0.5) / c), y(57.75), 0.42), W, 1.12)
    course(k, trim, W, stops, [(0, y(57.6)), (0.12, y(58.0)), (1.0, y(58.3)), (1.15, y(58.5)), (1.15, y(58.75)), (0, y(58.8))])
    for i in PAVILIONS + MIDDLES:
        a, b = W.side(i)
        rail(W, a, b, 58.8, 0.95)

    # Between the pavilions an open gallery of arches on columns, pairs of windows back in it.
    for i in range(n):
        a, b = W.side(i)
        b -= 1e-6
        if i in MIDDLES:
            c = round((b - a) / 3.95)
            for j in range(c):
                s0, s1 = mix(a, b, j / c), mix(a, b, (j + 1) / c)
                m = (s0 + s1) / 2
                k.arch(white, W, s0, s1, y(58.8), y(64.2), m, 1.42, y(62.2), foot=y(59.6), thick=1.0, n=9, hood=(0.2, 0.1))
                k.poly(white, *[W(m + p, y(v), -1.0) for p, v in ((-1.42, 59.6), (1.42, 59.6), (1.42, 63.7), (-1.42, 63.7))])
                for p in (-0.68, 0.68):
                    k.poly(pane, *[W(m + p + e, y(v), -0.96) for e, v in ((-0.5, 59.9), (0.5, 59.9), (0.5, 62.9), (-0.5, 62.9))])
                if j:
                    k.column(marble, W, s0, 0.3, y(59.6), y(63.7), 0.3, 10)
        elif i in PAVILIONS or b - a < 3.4:
            for v0, v1 in ((58.8, 62.9), (62.9, 67.1), (67.6, 71.3)):
                row(i, v0, v1, 3.3, (0.27, 0.24, 0.16), end=1.2)
        else:
            row(i, 58.8, 64.2, 3.6, (0.27, 0.3, 0.16))
    TOP, RIDGE, IN = 65.0, 79.4, 5.6
    course(k, copper, W, stops, [(0, y(64.0)), (0.2, y(64.2)), (0.75, y(64.6)), (0.8, y(64.95)), (0.4, y(65.05)), (-0.1, y(65.05))])

    # The steep green roof all round, in rows of tiles, flat on top, a copper edge there.
    rows = []
    for j in range(13):
        q = j / 12
        rows += [[W(s, y(mix(TOP, RIDGE, q) + e), -0.1 - (IN - 0.1) * q) for s in stops] for e in ((0, 0.12) if 0 < j < 12 else (0,))]
    k.grid(tiles, rows, True, 10)
    course(k, copper, W, stops, [(-IN + 0.1, y(RIDGE - 0.5)), (-IN + 0.45, y(RIDGE - 0.3)), (-IN + 0.45, y(RIDGE + 0.15)), (-IN - 0.4, y(RIDGE + 0.3))])
    k.poly(tiles, *[W(s, y(RIDGE), -IN) for s in stops])
    slope = IN / (RIDGE - TOP)

    def dormer(F, s, v, w, h, m, roofed=0.9):
        back = -(v - TOP) * slope
        far = -(v + h + roofed - TOP) * slope - 0.3
        d = back + 0.35
        for q in (-1, 1):
            k.poly(m, *[F(s + q * w / 2, y(p), e) for p, e in ((v, d), (v + h, d), (v + h, far), (v, back - 0.2))])
        k.box(m, (w + 0.3, 0.2, 0.5), (s, y(v - 0.1), d - 0.1), F)
        k.poly(m, *[F(s + q, y(p), d) for q, p in ((-w / 2, v), (w / 2, v), (w / 2, v + h), (-w / 2, v + h))])
        k.poly(pane, *[F(s + q * w * 0.33, y(p), d + 0.03) for q, p in ((-1, v + 0.25), (1, v + 0.25), (1, v + h - 0.3), (-1, v + h - 0.3))])
        k.box(m, (w * 0.7, 0.08, 0.1), (s, y(v + h * 0.52), d + 0.05), F)
        e = w / 2 + 0.2
        k.poly(m, F(s - e, y(v + h), d + 0.2), F(s + e, y(v + h), d + 0.2), F(s, y(v + h + roofed), d + 0.2))
        for q in (-1, 1):
            k.poly(m, F(s + q * e, y(v + h), d + 0.2), F(s, y(v + h + roofed), d + 0.2), F(s, y(v + h + roofed), far), F(s + q * e, y(v + h), far + 0.3))
        k.box(m, (0.16, 0.7, 0.16), (s, y(v + h + roofed - 0.1), d + 0.15), F, 0.1)
    for i in MIDDLES:
        a, b = W.side(i)
        c = round((b - a) / 3.95)
        for j in range(c):
            dormer(W, mix(a, b, (j + 0.5) / c), 65.7, 2.0, 3.1, copper, 1.0)
        for j in range(c * 2 - 1):
            s = mix(a, b, (j + 1) / (c * 2))
            dormer(W, s, 71.3, 1.15, 1.9, bronze, 0.9)
            if j % 2:
                dormer(W, s, 67.4, 0.9, 1.3, bronze, 0.6)

    # The pavilions' own roofs: steep, cut off flat under a copper railing, chimneys at their corners.
    def cap(x0, z0, x1, z1, wallfrom=65.0):
        low, high = 71.4, 83.2
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        P = Walls(ring)
        s4 = P.at[:-1]
        k.grid(white, [[P(s, y(v), -0.6) for s in s4] for v in (wallfrom, low)], True, 10)
        deep = min(x1 - x0, z1 - z0) / 2 - 1.6
        rows = []
        for j in range(11):
            q = j / 10
            rows += [[P(s, y(mix(low, high, q) + e), -deep * q) for s in s4] for e in ((0, 0.12) if 0 < j < 10 else (0,))]
        k.grid(tiles, rows, True, 10)
        k.poly(tiles, *[P(s, y(high), -deep) for s in s4])
        course(k, copper, P, s4, [(0, y(low - 0.6)), (0.35, y(low - 0.3)), (0.5, y(low + 0.05)), (-0.2, y(low + 0.1))])
        course(k, copper, P, s4, [(-deep + 0.1, y(high - 0.4)), (-deep + 0.4, y(high - 0.2)), (-deep + 0.4, y(high + 0.2)), (-deep - 0.3, y(high + 0.3))])
        for i in range(4):
            a, b = P.side(i)
            c = max(2, round((b - a - 2 * deep) / 0.9))
            for j in range(c):
                s = mix(a + deep, b - deep, j / c) if b - a > 2 * deep else (a + b) / 2
                x, _, z = P(min(max(s, a), b - 1e-6), 0, 0)
                nx, nz = P.out[i]
                px, pz = min(max(x, x0 + deep), x1 - deep), min(max(z, z0 + deep), z1 - deep)
                k.box(copper, (0.12, 0.8 if j % 3 else 1.5, 0.12), (px, y(high + 0.2), pz), taper=0.3)
        return (x0 + x1) / 2, (z0 + z1) / 2, high
    tops = [cap(8.2, 13.7, 29.9, 37.3), cap(-32.6, 13.3, -11.9, 37.3), cap(19.1, -38.1, 29.9, -18.1)]
    for x, z in ((10.0, 15.6), (28.0, 15.4), (10.0, 28.0), (-13.8, 15.4), (-13.8, 28.0), (-30.8, 15.2), (21.0, -20.0), (21.0, -36.4), (-29.0, -30), (-29.0, -10), (4, -20)):
        v = 86.4 if x != 4 else 83.5
        k.box(white, (1.9, v - 65, 1.2), (x, y(65), z))
        k.box(trim, (2.2, 0.5, 1.5), (x, y(v), z))
        for q in (-0.5, 0.5):
            k.turned(bronze, [(0.24, y(v + 0.4)), (0.2, y(v + 1.2)), (0, y(v + 1.2))], 6, (x + q, 0, z))
    # The gables: white, their edges copper with knobs up them, three windows over a green balcony, a small one over that.
    for i, mid in ((5, 0.5), (9, 0.42), (11, 0.6), (15, 0.4), (17, 0.58)):
        a, b = W.side(i)
        F = W.part(mix(a, b, mid))
        half, v0, v1 = 6.5, 71.4, 85.6
        k.poly(white, *[F(s, y(v), 0.12) for s, v in ((-half, v0), (half, v0), (0, v1))])
        for q in (-1, 1):
            k.grid(copper, [[F(q * s, y(v + e), d) for s, v in ((half + 0.35, v0 - 0.1), (0, v1 + 0.45))] for e, d in ((-0.35, 0.12), (-0.35, 0.5), (0.35, 0.5), (0.35, -0.3))], angle=20)
            # The roof running back from it.
            deep = 8.5
            k.poly(tiles, F(q * (half + 0.2), y(v0), 0), F(0, y(v1 + 0.2), 0), F(0, y(v1 + 0.2), -deep), F(q * (half + 0.2), y(v0), -deep))
            for j in range(1, 7):
                s, v = q * mix(half, 0, j / 7), mix(v0, v1, j / 7) + 0.6
                k.ball(copper, 0.26, F(s, y(v), 0.3), (0.8, 1.2, 0.8), 6, 4)
        k.box(copper, (13.6, 0.4, 0.7), (0, y(v0 - 0.35), 0.25), F)
        for s in (-1.75, 0, 1.75):
            k.poly(pane, *[F(s + e, y(v), 0.16) for e, v in ((-0.6, 72.6), (0.6, 72.6), (0.6, 74.8), (-0.6, 74.8))])
        k.box(copper, (6.0, 0.25, 1.0), (0, y(72.0), 0.6), F)
        rail(F, -2.9, 2.9, 72.2, 1.0, 0.8, 0.5, copper)
        k.box(copper, (6.2, 0.35, 0.5), (0, y(75.1), 0.3), F)
        k.poly(pane, *[F(e, y(v), 0.16) for e, v in ((-0.5, 77.8), (0.5, 77.8), (0.5, 79.6), (-0.5, 79.6))])
        k.box(copper, (1.7, 0.9, 0.9), (0, y(76.9), 0.55), F, 1.15)
        k.box(copper, (1.3, 1.1, 0.5), (0, y(79.8), 0.3), F, 0.1)
        for s in (-3.9, 3.9):
            k.poly(pane, *[F(s + e, y(v), 0.16) for e, v in ((-0.3, 72.9), (0.3, 72.9), (0.3, 74.1), (-0.3, 74.1))])
        k.turned(copper, [(0.3, y(v1 + 0.3)), (0.42, y(v1 + 0.7)), (0.16, y(v1 + 1.1)), (0.34, y(v1 + 1.6)), (0, y(v1 + 2.4))], 8, F(0, 0, 0.2))

    # The two turrets, a window in each of their outer sides at every floor, and their bronze domes.
    for cx, cz in ((26.6, 34.2), (-29.6, 34.2)):
        r, sides = 3.7, 12
        k.turned(white, [(r, y(52.9)), (r, y(74.6))], 24, (cx, 0, cz), angle=40)
        k.turned(marble, [(r, y(0)), (r, y(17.0))], 24, (cx, 0, cz), angle=40)
        for v, h, d in ((0, 0.9, 0.3), (7.6, 0.8, 0.4), (12.6, 0.6, 0.3), (16.4, 0.8, 0.7), (53.0, 0.7, 0.34), (58.2, 0.6, 1.0), (63.0, 0.4, 0.2), (67.2, 0.4, 0.2), (71.3, 0.5, 0.4), (74.3, 0.6, 0.45)):
            k.turned(copper if 60 < v < 72 else (marble if v < 20 else trim), [(r, y(v)), (r + d, y(v + h * 0.4)), (r + d, y(v + h)), (r, y(v + h + 0.05))], 24, (cx, 0, cz), angle=30)
        for a in range(sides):
            t = TAU * a / sides
            if (math.cos(t) * (1 if cx > 0 else -1) < -0.3) and math.sin(t) < 0.3:
                continue
            G = around(t, r * 0.995, 0, cx, cz)
            for v0, v1 in ((1.6, 5.6), (9.0, 11.8), (13.8, 15.7), (54.6, 57.0), (59.8, 62.3), (64.2, 66.6), (68.2, 70.6), (72.2, 73.9)):
                flat(k, pane, G, -0.48, 0.48, v0, v1, 0.06)
                k.box(trim, (1.3, 0.2, 0.3), (0, y(v0 - 0.2), 0.08), G)
                k.box(trim, (1.3, 0.2, 0.24), (0, y(v1), 0.08), G)
        k.turned(bronze, [(r + 0.15, y(74.9)), (r + 0.1, y(75.8)), (r * 0.93, y(77.0)), (r * 0.72, y(78.3)), (r * 0.42, y(79.2)), (0.4, y(79.7)), (0.3, y(80.2))], 24, (cx, 0, cz), angle=60)
        for a in range(8):
            t = TAU * a / 8
            c, s = math.cos(t), math.sin(t)
            k.pipe(copper, [(cx + c * q, y(v), cz + s * q) for q, v in ((r + 0.2, 75.0), (r * 1.0, 76.1), (r * 0.85, 77.6), (r * 0.5, 79.1), (0.3, 79.8))], 0.1, 4)
            k.turned(copper, [(0.2, y(74.9)), (0.26, y(75.5)), (0.1, y(75.9)), (0, y(76.6))], 6, (cx + c * (r + 0.35), 0, cz + s * (r + 0.35)))
        k.turned(copper, [(0.45, y(80.1)), (0.6, y(80.5)), (0.25, y(80.9)), (0.4, y(81.4)), (0, y(82.1))], 8, (cx, 0, cz))
    # Two flagpoles.
    for x, z, v in tops[:2]:
        flown(k, (x, y(v), z), 12.0, 4.4, 2.4, "stars", (0.9, 0.42), None, 0.11)
    return k.node("plaza-hotel", 12, 0.45, 12, broad=True)

"""More of New York's landmarks for City Drive (new-york.py makes them): Grace Church on Broadway, Brooklyn's Borough Hall, the
old float bridge gantries at Long Island City, the High Bridge's water tower.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_parks import crocket, gablet, spire  # noqa: E402
from new_york_round import pierce  # noqa: E402
from new_york_waterside import corinthian, flown, railing  # noqa: E402
from paris import disc, facing, pinnacle, rose, statue, temple_front  # noqa: E402

g = GROUND


def y(v):
    return g + v


def flat(k, m, F, s0, s1, v0, v1, d=0.0):
    k.poly(m, F(s0, y(v0), d), F(s1, y(v0), d), F(s1, y(v1), d), F(s0, y(v1), d))


# ---------------------------------------------------------------- Grace Church


def grace_church():
    # Grace Church of 1846, where Broadway bends at 10th Street, so that its spire stands at the end of the street: white marble
    # gone grey, a square tower in buttresses over the door with a rose window, tall louvred openings in pairs, and an eight-sided
    # marble spire cut in lozenges; behind it a nave with a windowed upper storey, transepts, battlements and pinnacles.
    # +x is the front, to Broadway.
    k = Kit()
    stone, trim, deep = mat("gc_stone", 0xC9BFAE, 0.9), mat("gc_trim", 0xD8D0C1, 0.87), mat("gc_shade", 0x9E9484, 0.92)
    glass, louvre, slate, door = mat("gc_glass", 0x2B333C, 0.25, 0.2), mat("gc_louvre", 0x3A3834, 0.85), mat("gc_slate", 0x555A5E, 0.8), mat("gc_door", 0x4B3324, 0.7)
    iron = mat("gc_iron", 0x24272A, 0.55, 0.5)

    def window(F, s0, s1, v0, v1, mid, half, foot, spring, lights=2, back=glass, hood=True, thick=0.45, m=stone):
        """A stretch of wall with one pointed window in it, its bars branching in the head."""
        pierce(k, m, F, s0, s1, y(v0), y(v1), mid, half, y(foot), y(spring), "point", thick, back, 10, (trim, 0.2, 0.12) if hood else None)
        for i in range(1, lights):
            s = mid - half + 2 * half * i / lights
            k.box(trim, (0.1, spring - foot + half * 0.55, 0.14), (s, y(foot), -thick + 0.12), F)
        w = 2 * half / lights
        for i in range(lights):
            a = mid - half + w * i
            k.pipe(trim, [F(a, y(spring), -thick + 0.12), F(a + w * 0.2, y(spring + w * 0.55), -thick + 0.12), F(a + w / 2, y(spring + w * 0.85), -thick + 0.12), F(a + w * 0.8, y(spring + w * 0.55), -thick + 0.12), F(a + w, y(spring), -thick + 0.12)], 0.05, 4, caps=False)
        if back is louvre:
            for i in range(int((spring - foot) / 0.55)):
                k.box(deep, (half * 2, 0.07, 0.2), (mid, y(foot + 0.3 + 0.55 * i), -thick + 0.08), F)

    def buttress(F, s, steps, w=0.8, top=None):
        """A buttress stepping in as it climbs: [ ( up to, how proud ) ], a pinnacle on it if there's a `top`."""
        low = -1.0
        for i, (high, d) in enumerate(steps):
            k.box(stone, (w, high - low, d), (s, y(low), d / 2), F)
            then = steps[i + 1][1] if i + 1 < len(steps) else 0.0
            a, b = s - w / 2, s + w / 2
            k.poly(trim, F(a, y(high), d + 0.06), F(b, y(high), d + 0.06), F(b, y(high + 0.75), then), F(a, y(high + 0.75), then))
            for q in (a, b):
                k.poly(trim, F(q, y(high), d + 0.06), F(q, y(high + 0.75), then), F(q, y(high), then))
            low = high
        if top:
            pinnacle(k, trim, F, s, y(low), steps[-1][1] / 2, w * 0.78, top)

    def battlements(F, s0, s1, v, d=0.0, step=1.5):
        k.box(trim, (s1 - s0, 0.32, 0.5), ((s0 + s1) / 2, y(v), d), F)
        k.box(stone, (s1 - s0, 0.45, 0.3), ((s0 + s1) / 2, y(v + 0.3), d), F)
        n = max(1, round((s1 - s0) / step))
        for i in range(n):
            k.box(trim, ((s1 - s0) / n * 0.56, 0.62, 0.34), (s0 + (s1 - s0) * (i + 0.5) / n, y(v + 0.72), d), F)

    def carved(F, s, v, r, d):
        """A round of carving: a ring with three lobes sunk in it."""
        k.grid(trim, [disc(F, a, d + b, s, y(v), 14) for a, b in ((r, 0), (r, 0.1), (r * 0.8, 0.1), (r * 0.78, 0.02))], True, 30)
        for i in range(3):
            t = math.pi / 2 + TAU * i / 3
            k.poly(deep, *disc(F, r * 0.34, d + 0.03, s + math.cos(t) * r * 0.38, y(v) + math.sin(t) * r * 0.38, 8))

    front, aisle, upper, ridge = 21.2, 9.2, 5.3, 22.4
    # The nave: an aisle wall in bays with a buttress between each, its roof, the upper windows and their battlements.
    for e in (-1, 1):
        A, U = facing(0, e * aisle, 0, e), facing(0, e * upper, 0, e)
        S = lambda x: -x * e  # noqa: E731,B023 (Along the wall, from x.)
        edges = [21.2, 17.2, 13.15, 9.1, 5.0]
        for a, b in zip(edges, edges[1:]):
            s0, s1 = sorted((S(a), S(b)))
            window(A, s0, s1, -1, 11.4, (s0 + s1) / 2, 0.95, 3.2, 7.0, 2)
            window(U, s0, s1, 13.4, 19.3, (s0 + s1) / 2, 0.95, 14.6, 16.6, 2)
        for x in edges[1:]:
            buttress(A, S(x), [(5.0, 1.15), (9.6, 0.8), (12.2, 0.5)], 0.8, 4.0)
            pinnacle(k, trim, U, S(x), y(19.4), 0.1, 0.55, 3.4)
        s0, s1 = sorted((S(21.2), S(4.4)))
        k.cornice(trim, A, s0, s1, [(0, y(1.0)), (0.22, y(1.0)), (0.22, y(1.3)), (0, y(1.55))])
        battlements(A, s0, s1, 11.4)
        battlements(U, s0, s1, 19.3)
        k.poly(slate, *[(x, y(v), e * z) for x, v, z in ((21.0, 11.7, aisle - 0.2), (4.4, 11.7, aisle - 0.2), (4.4, 13.6, upper), (21.0, 13.6, upper))])
        k.poly(slate, *[(x, y(v), e * z) for x, v, z in ((21.0, 19.6, upper), (-20.6, 19.6, upper), (-20.6, ridge, 0), (21.0, ridge, 0))])
        # The front of the aisle: its own door under a gable, a corner tower of buttresses with a tall pinnacle.
        F = facing(front, 0, 1, 0)
        s0, s1 = sorted((e * 4.3, e * aisle))
        mid = e * 6.6
        pierce(k, stone, F, s0, s1, y(-1), y(12.0), mid, 1.15, y(0.2), y(3.7), "point", 0.8, door, 10, (trim, 0.4, 0.2))
        gablet(k, trim, F, mid, 1.9, y(5.4), y(9.2), 0.0, 0.35, 5, 0.16)
        battlements(F, s0, s1, 12.0, 0.0, 1.3)
        for q in (0, 1):
            buttress(F if q == 0 else A, e * (aisle - 0.4) if q == 0 else S(front - 0.45), [(6.0, 1.3), (10.5, 0.9), (13.0, 0.6)], 0.95)
        k.box(stone, (1.0, 13.6, 1.0), (front - 0.4, y(0), e * (aisle - 0.4)))
        spire(k, trim, front - 0.4, e * (aisle - 0.4), 0.55, y(13.4), y(19.6), 6, 6, 0.13)
    # The transepts: a great window under a gable to each side, buttresses at their corners.
    for e in (-1, 1):
        T = facing(-4.2, e * 14.3, 0, e)
        half, eave = 5.1, 17.6
        flat(k, stone, T, -half, -half + 0.01, -1, 1)
        window(T, -half, half, -1, eave, 0, 2.5, 6.4, 12.6, 5, hood=True, thick=0.6)
        k.poly(stone, T(-half, y(eave), 0), T(half, y(eave), 0), T(0, y(24.2), 0))
        k.cornice(trim, T, -half, half, [(0, y(5.0)), (0.2, y(5.0)), (0.2, y(5.3)), (0, y(5.5))])
        for s in (-3.2, -1.05, 1.05, 3.2):
            window(facing(-4.2 - s * e, e * 14.32, 0, e), -0.8, 0.8, 1.2, 4.9, 0, 0.5, 1.6, 3.4, 1, hood=False, thick=0.2)
        for q in (-1, 1):
            k.add(trim, [T(q * (half + 0.35), y(eave + 0.2), d) for d in (0.35, -0.5)] + [T(0, y(25.1), d) for d in (0.35, -0.5)] + [T(q * (half + 0.35), y(eave - 0.4), 0.35), T(0, y(24.4), 0.35)], [(0, 1, 3, 2), (0, 2, 5, 4)], 20)
            for i in range(1, 7):
                k.box(trim, (0.45, 0.65, 0.4), (q * half * (1 - i / 7), y(eave + 0.1 + 7.2 * i / 7), 0.0), T)
            buttress(T, q * (half - 0.1), [(6.0, 1.2), (12.0, 0.8), (17.2, 0.5)], 0.95)
            k.box(stone, (1.0, 19.2, 1.0), (q * (half + 0.2), y(0), -0.4), T)
            c = T(q * (half + 0.2), 0, -0.4)
            spire(k, trim, c[0], c[2], 0.55, y(19.0), y(25.4), 6, 6, 0.14)
            side = facing(-4.2 + q * half, e * 9.8, q, 0)
            window(side, -4.5, 4.5, -1, eave, 0, 0.9, 8.0, 12.5, 2)
            battlements(side, -4.5, 4.5, eave, 0.0)
        k.box(trim, (0.16, 1.7, 0.16), (0, y(25.0), 0), T)
        k.box(trim, (0.95, 0.18, 0.16), (0, y(25.9), 0), T)
        for q in (-1, 1):
            k.poly(slate, *[(x, y(v), z) for x, v, z in ((-4.2 + q * half, eave + 0.3, e * 14.0), (-4.2, 23.9, e * 14.0), (-4.2, ridge + 0.02, 0), (-4.2 + q * half, eave + 0.3, e * upper))])
    # The choir behind them, a low aisle each side, its great window to the east.
    for e in (-1, 1):
        L, H = facing(0, e * 9.0, 0, e), facing(0, e * upper, 0, e)
        S = lambda x: -x * e  # noqa: E731,B023
        s0, s1 = sorted((S(-9.3), S(-17.6)))
        window(L, s0, (s0 + s1) / 2, -1, 8.4, (s0 * 3 + s1) / 4, 0.85, 2.8, 5.0, 2)
        window(L, (s0 + s1) / 2, s1, -1, 8.4, (s0 + s1 * 3) / 4, 0.85, 2.8, 5.0, 2)
        battlements(L, s0, s1, 8.4)
        flat(k, stone, facing(-17.6, e * 7.0, -1, 0), -2.2, 2.2, -1, 8.6)
        k.poly(slate, *[(x, y(v), e * z) for x, v, z in ((-9.3, 8.7, 8.9), (-17.6, 8.7, 8.9), (-17.6, 11.4, upper), (-9.3, 11.4, upper))])
        for a, b in ((-9.3, -13.4), (-13.4, -17.5), (-17.5, -21.2)):
            s0, s1 = sorted((S(a), S(b)))
            window(H, s0, s1, 0, 19.3, (s0 + s1) / 2, 0.9, 12.6, 16.2, 2)
            buttress(H, S(b), [(13.0, 0.9), (17.0, 0.6), (19.6, 0.4)], 0.7, 3.4)
        s0, s1 = sorted((S(-9.3), S(-21.2)))
        battlements(H, s0, s1, 19.3)
    E = facing(-21.2, 0, -1, 0)
    window(E, -upper, upper, -1, 19.6, 0, 2.7, 6.0, 12.6, 5, thick=0.6)
    k.poly(stone, E(-upper, y(19.6)), E(upper, y(19.6)), E(0, y(23.4)))
    k.box(stone, (6.4, 5.4, 3.2), (0, y(-1.0), 1.6), E)
    battlements(facing(-24.4, 0, -1, 0), -3.2, 3.2, 4.4)
    # The tower: its door in deep carved orders under a gable, the rose over that, ledges, then the bells' openings.
    c, r = 19.9, 4.05                            # (Its middle, half its width.)
    W = facing(c + r, 0, 1, 0)
    walls = [W, facing(c, r, 0, 1), facing(c - r, 0, -1, 0), facing(c, -r, 0, -1)]
    pierce(k, stone, W, -r, r, y(-1), y(12.4), 0, 2.45, y(0.2), y(5.0), "point", 0.35, None, 14, (trim, 0.4, 0.35))
    for i in range(4):
        q = 2.45 - i * 0.3
        pierce(k, trim if i % 2 else stone, W, -q - 0.02, q + 0.02, y(0.2), y(10.2), 0, q - 0.3, y(0.2), y(5.0), "point", 0.32, None, 14, None, -0.35 - 0.32 * i)
    from new_york_round import heads
    q = 1.27
    k.poly(deep, *[W(s, v, -1.6) for s, v in [(-q, y(3.7)), (q, y(3.7))][::-1] + heads("point", 0, q, y(5.0), 0, 14)])
    carved(W, 0, 5.35, 0.62, -1.58)
    for e in (-1, 1):
        carved(W, e * 0.78, 4.4, 0.34, -1.58)
    k.box(trim, (2.5, 0.18, 0.2), (0, y(3.7), -1.5), W)
    k.poly(door, *[W(s, y(v), -1.55) for s, v in ((-q, 0.2), (q, 0.2), (q, 3.7), (-q, 3.7))])
    k.box(trim, (0.16, 3.5, 0.12), (0, y(0.2), -1.48), W)
    gablet(k, trim, W, 0, 3.0, y(8.4), y(13.6), 0.05, 0.55, 8, 0.2)
    carved(W, 0, 10.9, 0.62, 0.6)
    for e in (-1, 1):
        carved(W, e * 1.25, 9.4, 0.42, 0.6)
    flat(k, stone, W, -r, r, 12.4, 20.6)
    rose(k, W, trim, glass, 2.45, y(16.2), 0.02, 12, 28)
    k.box(trim, (5.5, 0.1, 0.5), (0, y(0.1), 0.5), W)
    for F in walls[1:]:
        flat(k, stone, F, -r, r, -1, 20.6)
        for s in (-1.9, 0, 1.9):                 # (Blind arches under the bells.)
            k.grid(trim, [[F(p, v, d) for p, v in heads("point", s, 0.6, y(18.2), 0, 8)] for d in (0.0, 0.14)], angle=30)
            for q in (-0.68, 0.68):
                k.box(trim, (0.16, 4.2, 0.16), (s + q, y(14.0), 0.06), F)
    for v, d in ((12.6, 0.28), (20.4, 0.36), (32.6, 0.42)):
        k.band(trim, [(c - r, -r), (c + r, -r), (c + r, r), (c - r, r)], [(0, y(v)), (d, y(v + 0.12)), (d, y(v + 0.38)), (0, y(v + 0.6))])
    for F in walls:
        for e in (-1, 1):
            s0, s1 = sorted((0, e * r))
            window(F, s0, s1, 20.6, 32.8, e * 1.55, 0.88, 22.0, 28.3, 2, louvre, True, 0.6)
            gablet(k, trim, F, e * 1.55, 1.25, y(30.2), y(34.8), 0.0, 0.3, 5, 0.15)
        # The parapet, pierced, and at each corner two buttresses running all the way up.
        k.box(trim, (r * 2, 0.25, 0.35), (0, y(34.3), 0.1), F)
        for i in range(13):
            k.box(trim, (0.16, 1.1, 0.2), (-r + 0.35 + (r * 2 - 0.7) * i / 12, y(33.2), 0.1), F)
        for e in (-1, 1):
            buttress(F, e * (r - 0.5), [(7.0, 1.3), (14.0, 1.05), (20.4, 0.85), (27.0, 0.65), (32.6, 0.5)], 1.0)
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(stone, [(0.85, y(32.6)), (0.85, y(35.2)), (1.0, y(35.3)), (1.0, y(35.6)), (0.8, y(35.7))], 8, (c + a * (r - 0.1), 0, b * (r - 0.1)), turn=math.pi / 8, angle=20)
            spire(k, trim, c + a * (r - 0.1), b * (r - 0.1), 0.72, y(35.6), y(41.2), 8, 5, 0.16)
    # The spire: eight sides, a ridge up each edge and raised lozenges between, a little window at the foot of every other side.
    v0, v1, R = 33.4, 69.5, 3.55
    wide = lambda v: R * (1 - (v - v0) / (v1 - v0) * 0.965)  # noqa: E731
    k.turned(stone, [(wide(v), y(v)) for v in (v0, 45, 57, v1)], 8, (c, 0, 0), turn=math.pi / 8, angle=20)
    for j in range(8):
        a, b = TAU * (j + 0.5) / 8, TAU * j / 8
        P = lambda t, v, out=0.05: (c + math.cos(t) * (wide(v) + out), y(v), math.sin(t) * (wide(v) + out))  # noqa: E731
        k.pipe(trim, [P(a, v0), P(a, v1)], 0.16, 5, 0.07)
        for i in range(1, 16):
            v = v0 + 2 + i * 2.2
            x_, y_, z_ = P(a, v, 0.18)
            crocket(k, trim, (x_, y_, z_), 0.24 * (1 - i / 26))
        flat_ = math.cos(math.pi / 8)
        Q = lambda s, v, out=0.05: (c + math.cos(b) * (wide(v) * flat_ + out) - math.sin(b) * s, y(v), math.sin(b) * (wide(v) * flat_ + out) + math.cos(b) * s)  # noqa: E731,B023
        for lo, hi in ((41.0, 47.4), (51.5, 58.0)):
            n = 4
            for i in range(n):
                a0, a1 = mix(lo, hi, i / n), mix(lo, hi, (i + 1) / n)
                w0, w1 = wide(a0) * 0.33, wide(a1) * 0.33
                for e in (-1, 1):
                    k.pipe(trim, [Q(-e * w0, a0), Q(e * w1, a1)], 0.07, 4, caps=False)
        if j % 2 == 0:
            G = Frame((c + math.cos(b) * (wide(34) * flat_ + 0.1), 0, math.sin(b) * (wide(34) * flat_ + 0.1)), (-math.sin(b), math.cos(b)), (math.cos(b), math.sin(b)))
            pierce(k, trim, G, -0.85, 0.85, y(34.2), y(38.6), 0, 0.5, y(34.8), y(36.8), "point", 0.4, louvre, 8, None)
            for e in (-1, 1):
                k.poly(trim, G(e * 0.85, y(34.2), 0), G(e * 0.85, y(38.6), 0), G(e * 0.85, y(38.6), -1.2), G(e * 0.85, y(34.2), -0.6))
            gablet(k, trim, G, 0, 1.0, y(37.6), y(40.6), 0.0, 0.16, 4, 0.14)
    for v in (49.4, 59.6):                       # (Two bands of carving round it.)
        k.turned(trim, [(wide(v) , y(v)), (wide(v) + 0.26, y(v + 0.1)), (wide(v) + 0.26, y(v + 0.6)), (wide(v + 0.9), y(v + 0.8))], 8, (c, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(trim, [(0.15, y(v1 - 0.4)), (0.42, y(v1)), (0.2, y(v1 + 0.4)), (0.5, y(v1 + 0.9)), (0.12, y(v1 + 1.4))], 8, (c, 0, 0), angle=60)
    k.box(trim, (0.16, 2.0, 0.16), (c, y(v1 + 1.3), 0))
    k.box(trim, (0.16, 0.16, 1.1), (c, y(v1 + 2.4), 0))
    # The iron railings of its gardens either side.
    for e in (-1, 1):
        for i in range(24):
            z = e * (10.6 + i * 0.42)
            k.pipe(iron, [(23.6, y(0), z), (23.6, y(1.7), z)], 0.035, 4)
        for v in (0.25, 1.45):
            k.box(iron, (0.06, 0.07, 9.8), (23.6, y(v), e * 15.4))
    return k.node("grace-church", reach=5.0, floor=0.5)


# ---------------------------------------------------------------- Brooklyn's Borough Hall


def ionic(k, m, F, y0, y1, r, flutes=16):
    """A tall fluted column with a scroll either side of its head. F: its middle, facing out."""
    spot = lambda a, q, v: F(math.cos(a) * q, v, math.sin(a) * q)  # noqa: E731
    k.grid(m, [[spot(TAU * j / 16, q, y0 + v) for j in range(16)] for q, v in ((r * 1.35, 0), (r * 1.38, r * 0.3), (r * 1.12, r * 0.45), (r * 1.2, r * 0.65), (r * 1.0, r * 0.8))], True, 40)
    n = flutes * 2
    k.grid(m, [[spot(TAU * j / n, q * (1.0 if j % 2 else 0.9), v) for j in range(n)] for q, v in ((r, y0 + r * 0.8), (r * 0.98, mix(y0, y1, 0.4)), (r * 0.85, y1 - r * 1.5))], True, 25)
    for v in (1.55, 1.75, 1.95):
        k.grid(m, [[spot(TAU * j / 12, q, y1 - r * v + w) for j in range(12)] for q, w in ((r * 0.86, -0.05), (r * 0.95, 0), (r * 0.86, 0.05))], True, 40)
    k.grid(m, [[spot(TAU * j / 12, q, v) for j in range(12)] for q, v in ((r * 0.85, y1 - r * 1.5), (r * 0.95, y1 - r * 1.1), (r * 1.15, y1 - r * 0.7))], True, 40)
    k.box(m, (r * 2.5, r * 0.3, r * 2.3), (0, y1 - r * 0.3, 0), F)
    for e in (-1, 1):
        for d in (r * 1.05, -r * 1.05):
            ring = lambda q, d_: [F(e * r * 1.18 + math.cos(TAU * j / 12) * q, y1 - r * 0.78 + math.sin(TAU * j / 12) * q, d_) for j in range(12)]  # noqa: E731,B023
            sign = 1 if d > 0 else -1
            k.grid(m, [ring(r * 0.5, 0), ring(r * 0.54, d), ring(r * 0.42, d + 0.03 * sign), ring(r * 0.36, d - 0.06 * sign), ring(r * 0.2, d - 0.06 * sign), ring(r * 0.16, d + 0.05 * sign)], True, 30)
            k.poly(m, *ring(r * 0.16, d + 0.05 * sign))


def brooklyn_borough_hall():
    # Brooklyn's Borough Hall of 1848, white Tuckahoe marble in the Greek way: broad steps to a porch of six fluted Ionic columns
    # under a pediment, plain walls of windows either side, and over it the cupola of 1898, with columns, clocks, a green scaled
    # dome and a gilded Justice. +x is the front, to the plaza.
    k = Kit()
    stone, trim, deep = mat("bb_stone", 0xCBC5B7, 0.88), mat("bb_trim", 0xD9D4C8, 0.85), mat("bb_shade", 0xA59E90, 0.9)
    glass, frame, roof, green = mat("bb_glass", 0x33393D, 0.2, 0.25), mat("bb_frame", 0x55534E, 0.7), mat("bb_roof", 0x6B7075, 0.75), mat("bb_tile", 0x3E7A5C, 0.6)
    gold, white, black, iron = mat("bb_gilt", 0xD3A94A, 0.35, 0.7), mat("bb_white", 0xEFEBDF, 0.75), mat("bb_black", 0x1F1F20, 0.6), mat("bb_iron", 0x26292B, 0.5, 0.5)
    top = 17.0

    def windows(F, s0, s1, n, floors=((1.1, 1.0, 1.7), (4.4, 1.15, 2.7), (9.0, 1.15, 3.2), (14.0, 1.1, 1.3))):
        """A plain wall of windows, n to a floor: [ ( foot, how wide, how tall ) ] from the bottom up."""
        w = (s1 - s0) / n
        edge = [-1.0] + [(a[0] + a[2] + b[0]) / 2 for a, b in zip(floors, floors[1:])] + [top]
        for (foot, wide, tall), v0, v1 in zip(floors, edge, edge[1:]):
            for i in range(n):
                a = s0 + w * i
                mid = a + w / 2
                pierce(k, stone, F, a, a + w, y(v0), y(v1), mid, wide / 2, y(foot), y(foot + tall), "square", 0.35, glass, 2, None)
                k.box(trim, (wide + 0.5, 0.2, 0.3), (mid, y(foot - 0.2), 0.08), F)
                if tall > 2:
                    k.box(trim, (wide + 0.4, 0.34, 0.16), (mid, y(foot + tall), 0.06), F)
                    k.box(trim, (wide + 0.65, 0.16, 0.34), (mid, y(foot + tall + 0.34), 0.12), F)
                k.box(frame, (wide, 0.08, 0.06), (mid, y(foot + tall / 2), -0.26), F)
                for q in (-0.25, 0.25) if tall > 2 else (0,):
                    k.box(frame, (0.05, tall, 0.05), (mid + q * wide, y(foot), -0.27), F)

    # The plan: the main block, and the wings of its back a little further out.
    X0, X1, Z = -15.4, 13.4, 25.0
    front, back = facing(X1, 0, 1, 0), facing(-18.0, 0, -1, 0)
    for a, b in ((-Z, -9.3), (9.3, Z)):
        windows(front, a, b, 5)
        windows(back, a if a < 0 else 7.4, b if b > 0 else -7.4, 6)
    windows(front, -9.3, 9.3, 5, ((4.4, 1.4, 3.8), (9.7, 1.3, 2.6), (14.0, 1.1, 1.3)))
    windows(facing(X0, 0, -1, 0), -7.4, 7.4, 5)
    for e in (-1, 1):
        windows(facing((X1 - 18.0) / 2, e * Z, 0, e), -15.7, 15.7, 9)
        flat(k, stone, facing(-16.7, e * 7.4, 0, -e), -1.3, 1.3, -1, top)
    outline = [(-18.0, -Z), (X1, -Z), (X1, Z), (-18.0, Z), (-18.0, 7.4), (X0, 7.4), (X0, -7.4), (-18.0, -7.4)]
    k.band(trim, outline, [(0, y(top - 1.35)), (0.14, y(top - 1.35)), (0.14, y(top - 0.9)), (0.08, y(top - 0.88)), (0.08, y(top - 0.2)), (0.4, y(top)), (0.85, y(top + 0.22)), (0.95, y(top + 0.6)), (0.1, y(top + 0.75)), (0.1, y(top + 1.5)), (-0.3, y(top + 1.5)), (-0.3, y(top + 0.6))])
    k.band(trim, outline, [(0, y(3.1)), (0.2, y(3.1)), (0.2, y(3.45)), (0, y(3.55))])
    k.poly(roof, *[(x, y(top + 0.62), z) for x, z in ((-17.8, -Z + 0.2), (X1 - 0.2, -Z + 0.2), (X1 - 0.2, Z - 0.2), (-17.8, Z - 0.2))])
    lift = [(-12.0, -19.0), (8.0, -19.0), (8.0, 19.0), (-12.0, 19.0)]
    k.grid(roof, [[(x, y(top + 0.6), z) for x, z in lift], [(mix(x, -2, 0.55), y(top + 2.6), z * 0.72) for x, z in lift]], True, 20)
    k.poly(roof, *[(mix(x, -2, 0.55), y(top + 2.6), z * 0.72) for x, z in lift])
    # The porch: a floor over a basement, six columns, what they carry and the pediment.
    P = facing(18.1, 0, 1, 0)
    floor = 3.4
    k.box(deep, (18.7, floor + 1.0, 4.9), (0, y(-1.0), -2.4), P)
    k.box(trim, (19.0, 0.2, 5.2), (0, y(floor - 0.02), -2.4), P)
    for i in range(6):
        s = -8.3 + 16.6 * i / 5
        ionic(k, trim, facing(17.1, -s, 1, 0) if False else Frame((17.1, 0, s), (0, 1), (1, 0)), y(floor + 0.18), y(15.1), 0.72, 18)
    for e in (-1, 1):
        for x in (13.6,):                        # (Square piers where the porch meets the wall.)
            k.box(trim, (0.8, 15.1 - floor, 1.4), (x, y(floor), e * 8.3))
    k.box(trim, (4.7, 0.3, 18.2), (15.5, y(15.05), 0))
    ring = [(13.0, -9.3), (18.0, -9.3), (18.0, 9.3), (13.0, 9.3)]
    k.band(trim, ring, [(-0.9, y(15.1)), (0, y(15.1)), (0, y(15.5)), (0.1, y(15.52)), (0.1, y(15.95)), (0.03, y(16.0)), (0.03, y(16.8)), (0.35, y(17.0)), (0.75, y(17.2)), (0.85, y(17.6)), (0, y(17.7))])
    for i in range(34):
        k.box(trim, (0.28, 0.26, 0.3), (-9.0 + 18.0 * i / 33, y(16.78), 0.12), facing(18.0, 0, 1, 0))
    temple_front(k, stone, trim, facing(18.0, 0, 1, 0), 9.4, y(17.6), 3.5, 10.0, 0.8, False)
    k.poly(stone, *[facing(18.0, 0, 1, 0)(s, y(v), -0.02) for s, v in ((-10.1, 17.6), (10.1, 17.6), (0, 21.7))])
    for e in (-1, 1):
        k.poly(roof, (18.7, y(18.4), e * 10.2), (6.0, y(18.4), e * 10.2), (6.0, y(22.2), 0), (18.7, y(22.2), 0))
    # The steps, wider at the foot than at the top.
    n = 20
    for i in range(n):
        q = 1 - (i + 1) / n
        k.box(trim if i % 2 else stone, (17.2 + 12.0 * q, floor * (i + 1) / n + 1.0, 0.5 + 6.6 * q + 0.02), (0, y(-1.0), (0.5 + 6.6 * q) / 2 + 0.1), P)
    # The cupola: a square stage with a balustrade, an open eight-sided round of columns, a clock to each side, the dome.
    c = 5.5
    C = [facing(c + 4.6, 0, 1, 0), facing(c, 4.6, 0, 1), facing(c - 4.6, 0, -1, 0), facing(c, -4.6, 0, -1)]
    k.box(white, (9.2, 4.6, 9.2), (c, y(top + 0.5), 0))
    for F in C:
        railing(k, white, F, -4.7, 4.7, y(21.9), 0.95, 0.4, 4.6)
        k.box(white, (9.6, 0.3, 0.5), (0, y(21.7), 0.1), F)
    k.turned(white, [(3.9, y(21.9)), (3.9, y(23.4)), (4.15, y(23.5)), (4.15, y(23.8)), (3.6, y(23.9))], 8, (c, 0, 0), turn=math.pi / 8, angle=20)
    v0, v1 = 23.8, 29.4
    for j in range(8):
        a = TAU * j / 8
        F = around(a, 2.95 * math.cos(math.pi / 8), x=c)
        w = 2.95 * math.sin(math.pi / 8)
        half = 0.68 if j % 2 == 0 else 0.4
        pierce(k, white, F, -w, w, y(v0), y(v1), 0, half, y(v0 + 0.9), y(v0 + 3.4), "round", 0.35, None if j % 2 == 0 else black, 8, (trim, 0.13, 0.08))
        if j % 2 == 0:
            k.box(white, (half * 2, 0.12, 0.12), (0, y(v0 + 1.6), -0.1), F)
            for i in range(5):
                k.box(white, (0.08, 0.7, 0.08), (-half + half * 2 * (i + 0.5) / 5, y(v0 + 0.9), -0.1), F)
        else:
            k.poly(black, *disc(F, 0.32, 0.04, 0, y(v0 + 4.7), 12))
        corinthian(k, white, around(a + TAU / 16, 3.65, x=c), y(v0), y(v1), 0.27, 10)
    k.turned(white, [(3.2, y(v1)), (4.05, y(v1)), (4.05, y(v1 + 0.45)), (4.0, y(v1 + 0.5)), (4.0, y(v1 + 0.8)), (4.45, y(v1 + 1.0)), (4.5, y(v1 + 1.25)), (3.2, y(v1 + 1.4))], 8, (c, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(black, [(0.4, y(v0 + 3.6)), (0.55, y(v0 + 2.8)), (0.8, y(v0 + 2.2))], 12, (c, 0, 0), angle=60)
    k.turned(white, [(3.1, y(v1 + 1.3)), (3.05, y(v1 + 4.0)), (3.4, y(v1 + 4.15)), (3.45, y(v1 + 4.4)), (2.9, y(v1 + 4.5))], 8, (c, 0, 0), turn=math.pi / 8, angle=20)
    for j in range(8):
        a = TAU * j / 8
        F = around(a, 3.1 * math.cos(math.pi / 8) + 0.02, x=c)
        if j % 2 == 0:
            m = y(v1 + 2.75)
            k.grid(trim, [disc(F, r, d, 0, m, 20) for r, d in ((1.2, 0), (1.2, 0.2), (1.02, 0.22), (1.0, 0.1))], True, 30)
            k.poly(white, *disc(F, 1.02, 0.11, 0, m, 20))
            for i in range(12):
                t = TAU * i / 12
                k.pipe(black, [F(math.cos(t) * r, m + math.sin(t) * r, 0.13) for r in (0.72, 0.92)], 0.035, 3)
            k.pipe(black, [F(0, m, 0.15), F(-0.3, m + 0.45, 0.15)], 0.05, 4)
            k.pipe(black, [F(0, m, 0.15), F(0.35, m + 0.68, 0.15)], 0.035, 4)
        else:
            k.box(trim, (0.9, 1.7, 0.12), (0, y(v1 + 1.9), 0.02), F)
        G = around(a + TAU / 16, 3.1, x=c)       # (A scroll at each corner, an urn over it.)
        k.pipe(white, [G(0, y(v1 + 1.4), 0.75), G(0, y(v1 + 1.9), 0.85), G(0, y(v1 + 2.7), 0.35), G(0, y(v1 + 3.6), 0.25)], [0.36, 0.34, 0.24, 0.26], 7)
        k.turned(white, [(0.28, y(v1 + 4.4)), (0.18, y(v1 + 4.7)), (0.34, y(v1 + 5.1)), (0.26, y(v1 + 5.5)), (0.1, y(v1 + 5.9))], 8, tuple(q if i != 1 else 0 for i, q in enumerate(G(0, 0, 0.1))), angle=50)
    v = v1 + 4.4                                  # (The dome, in scales, a rib up each edge.)
    dome = [(2.95 * math.cos(math.radians(t)), y(v + 3.5 * math.sin(math.radians(t)))) for t in range(0, 81, 10)]
    rows = []
    for i, (r, h) in enumerate(dome):
        rows += [(r + 0.07, h - 0.02), (r, h + 0.03)] if i else [(r, h)]
    k.turned(green, rows, 32, (c, 0, 0), angle=18)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        k.pipe(green, [(c + math.cos(a) * (r + 0.05), h, math.sin(a) * (r + 0.05)) for r, h in dome], 0.1, 5)
    v += 3.4
    k.turned(black, [(0.75, y(v)), (0.8, y(v + 0.3)), (0.5, y(v + 0.45)), (0.62, y(v + 0.8)), (0.3, y(v + 0.95))], 12, (c, 0, 0), angle=40)
    statue(k, gold, (c, y(v + 0.9), 0), 3.4, 0.0, triangles=900)
    k.pipe(gold, [(c + 0.2, y(v + 3.2), 0.4), (c + 0.35, y(v + 3.25), 1.25)], 0.07, 5)
    k.pipe(gold, [(c + 0.35, y(v + 3.22), 0.85), (c + 0.35, y(v + 3.22), 1.65)], 0.035, 4)
    for z in (0.85, 1.65):
        k.pipe(gold, [(c + 0.35, y(v + 3.2), z), (c + 0.35, y(v + 2.75), z)], 0.02, 3)
        k.turned(gold, [(0.02, y(v + 2.68)), (0.2, y(v + 2.76))], 8, (c + 0.35, 0, z))
    flown(k, (13.5, y(20.5), 0), 11.0, 3.0, 1.7, way=(0.3, 0.95))
    # Two lamps with five lanterns each at the foot of the steps.
    lamp = mat("bb_lamp", 0xF3EFE2, 0.3)
    for e in (-1, 1):
        x, z = 27.5, e * 15.5
        k.box(stone, (1.1, 0.8, 1.1), (x, y(-0.1), z))
        k.turned(iron, [(0.34, y(0.7)), (0.2, y(1.1)), (0.13, y(1.4)), (0.1, y(4.2)), (0.2, y(4.3))], 8, (x, 0, z), angle=40)
        spots = [(x, z, 4.9)] + [(x + 0.8 * math.cos(TAU * i / 4), z + 0.8 * math.sin(TAU * i / 4), 4.2) for i in range(4)]
        for i, (a, b, h) in enumerate(spots):
            if i:
                k.pipe(iron, [(x, y(3.7), z), (mix(x, a, 0.6), y(3.5), mix(z, b, 0.6)), (a, y(3.7), b), (a, y(h - 0.2), b)], 0.05, 5)
            k.turned(lamp, [(0.1, y(h - 0.15)), (0.24, y(h + 0.25)), (0.26, y(h + 0.4))], 8, (a, 0, b), angle=40)
            k.turned(iron, [(0.3, y(h + 0.38)), (0.24, y(h + 0.52)), (0.05, y(h + 0.7))], 8, (a, 0, b), angle=40)
    return k.node("brooklyn-borough-hall", reach=5.0, floor=0.5)


# ---------------------------------------------------------------- the gantries at Long Island City


# The sign's plain block letters, in strokes: ( across, up ), each 0 to 1.
BLOCK = {
    "L": [[(0, 1), (0, 0), (1, 0)]],
    "O": [[(0, 0.14), (0, 0.86), (0.2, 1), (0.8, 1), (1, 0.86), (1, 0.14), (0.8, 0), (0.2, 0), (0, 0.14)]],
    "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    "G": [[(1, 0.82), (0.8, 1), (0.2, 1), (0, 0.86), (0, 0.14), (0.2, 0), (0.8, 0), (1, 0.14), (1, 0.46), (0.6, 0.46)]],
    "I": [[(0.5, 0), (0.5, 1)]],
    "S": [[(1, 0.84), (0.8, 1), (0.2, 1), (0, 0.86), (0, 0.64), (0.2, 0.5), (0.8, 0.5), (1, 0.36), (1, 0.14), (0.8, 0), (0.2, 0), (0, 0.16)]],
    "A": [[(0, 0), (0, 0.8), (0.25, 1), (0.75, 1), (1, 0.8), (1, 0)], [(0, 0.42), (1, 0.42)]],
    "D": [[(0, 0), (0, 1), (0.75, 1), (1, 0.82), (1, 0.18), (0.75, 0), (0, 0)]],
}


def long_island_gantries():
    # The float bridge's two gantries of 1925 at Hunters Point, where freight cars were rolled onto barges: black steel portals
    # on lattice legs, a long shed on top of each with LONG and ISLAND across them in red and white, the motor house between, and
    # the rails that ran down to the water. +x is the river side, +z the north.
    k = Kit()
    steel, shed, lid = mat("lg_steel", 0x23272E, 0.6, 0.45), mat("lg_shed", 0x20262F, 0.7, 0.3), mat("lg_roof", 0x2B3038, 0.8, 0.2)
    red, white, glass = mat("lg_red", 0xC4443A, 0.75), mat("lg_white", 0xEEEAE0, 0.75), mat("lg_glass", 0x6E7F88, 0.25, 0.2)
    base, rail_, rust, paving = mat("lg_base", 0xA8A296, 0.93), mat("lg_rail", 0x6B625A, 0.6, 0.5), mat("lg_rust", 0x5B4538, 0.8, 0.3), mat("lg_paving", 0xA59C8E, 0.95)
    k.poly(paving, *[(x, y(0.05), z) for x, z in ((-7, -21), (6.4, -21), (6.4, 21), (-7, 21))])
    for m0, word in ((11.4, "LONG"), (-11.4, "ISLAND")):
        half, dx, leg, low, high = 7.4, 2.1, 1.5, 9.4, 14.2
        for e in (-1, 1):
            for x in (-dx, dx):                  # (A leg: four corner posts, bars across and a zigzag on every face.)
                z = m0 + e * (half - leg / 2)
                k.box(base, (1.5, 0.8, 2.1), (x, y(-0.2), z))
                posts = [(x + a * 0.45, z + b * leg / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                for a, b in posts:
                    k.box(steel, (0.2, low - 0.5, 0.2), (a, y(0.5), b))
                n = 6
                for i in range(4):
                    (a, b), (c, d) = posts[i], posts[(i + 1) % 4]
                    for j in range(n):
                        v0, v1 = mix(0.6, low, j / n), mix(0.6, low, (j + 1) / n)
                        k.pipe(steel, [(a, y(v0), b), (c, y(v1), d)] if j % 2 else [(c, y(v0), d), (a, y(v1), b)], 0.05, 4, caps=False)
                        k.pipe(steel, [(a, y(v1), b), (c, y(v1), d)], 0.055, 4, caps=False)
            for j in range(3):                   # (Between the front leg and the back one.)
                v0, v1 = 0.8 + j * 2.8, 0.8 + (j + 1) * 2.8
                z = m0 + e * (half - 0.05)
                k.pipe(steel, [(-dx + 0.45, y(v0), z), (dx - 0.45, y(v1), z)], 0.07, 4)
                k.pipe(steel, [(dx - 0.45, y(v0), z), (-dx + 0.45, y(v1), z)], 0.07, 4)
        for x in (-dx, dx):                      # (The portal's beam, its knees.)
            k.box(steel, (0.35, 1.3, half * 2), (x, y(low - 0.6), m0))
            for e in (-1, 1):
                k.pipe(steel, [(x, y(low - 3.2), m0 + e * (half - leg)), (x, y(low - 0.5), m0 + e * (half - leg - 2.4))], 0.13, 5)
        for i in range(9):
            k.box(steel, (dx * 2, 0.3, 0.25), (0, y(low + 0.4), m0 - half + 0.3 + (half * 2 - 0.6) * i / 8))
        # The shed: ribbed sheets, a low ridge along it, vents on that, small windows in its ends.
        W = 2.55
        for F, s in ((Frame((W, 0, m0), (0, 1), (1, 0)), half + 0.2), (Frame((-W, 0, m0), (0, -1), (-1, 0)), half + 0.2)):
            flat(k, shed, F, -s, s, low + 0.7, high)
            for i in range(22):
                k.box(steel, (0.07, high - low - 0.7, 0.05), (-s + 2 * s * i / 21, y(low + 0.7), 0.02), F)
            k.box(steel, (s * 2 + 0.1, 0.35, 0.2), (0, y(low + 0.6), 0.05), F)
        F = Frame((W + 0.08, 0, m0), (0, 1), (1, 0))
        wide, gap = (2.3, 0.75) if word == "LONG" else (1.75, 0.55)
        runs = [0.5 if c == "I" else wide for c in word]
        s = (sum(runs) + gap * (len(word) - 1)) / 2     # (From the reader's left, which is this wall's far end.)
        for c, w in zip(word, runs):
            for line in BLOCK[c]:
                pts = [(s - 0.21 - a * (w - 0.42), y(low + 1.35 + b * 2.5)) for a, b in line]
                for m, h, d in ((white, 0.34, 0.03), (red, 0.21, 0.07)):
                    for p, q in zip(pts, pts[1:]):   # (A stroke: a bar, square ended.)
                        n = math.dist(p, q)
                        u = ((q[0] - p[0]) / n * h, (q[1] - p[1]) / n * h)
                        k.poly(m, *[F(a, b, d) for a, b in ((p[0] - u[0] - u[1], p[1] - u[1] + u[0]), (p[0] - u[0] + u[1], p[1] - u[1] - u[0]), (q[0] + u[0] + u[1], q[1] + u[1] - u[0]), (q[0] + u[0] - u[1], q[1] + u[1] + u[0]))])
            s -= w + gap
        for e in (-1, 1):
            E = Frame((0, 0, m0 + e * (half + 0.2)), (-e, 0), (0, e))
            k.poly(shed, *[E(s, y(v), 0) for s, v in ((-W, low + 0.7), (W, low + 0.7), (W, high), (0, high + 1.6), (-W, high))])
            k.box(white, (1.3, 1.4, 0.06), (0, y(high - 1.7), 0.02), E)
            k.box(glass, (1.1, 1.2, 0.07), (0, y(high - 1.6), 0.04), E)
            k.box(steel, (0.06, 1.2, 0.05), (0, y(high - 1.6), 0.09), E)
            k.poly(lid, (0, y(high + 1.68), m0 - half - 0.5), (e * (W + 0.35), y(high - 0.1), m0 - half - 0.5), (e * (W + 0.35), y(high - 0.1), m0 + half + 0.5), (0, y(high + 1.68), m0 + half + 0.5))
        for i in range(4):
            z = m0 - 5.2 + i * 3.5
            k.pipe(steel, [(0, y(high + 1.4), z), (0, y(high + 3.0), z)], 0.16, 7)
            k.turned(steel, [(0.28, y(high + 2.9)), (0.26, y(high + 3.1)), (0.02, y(high + 3.3))], 7, (0, 0, z), angle=40)
        # What lifted the bridge: great wheels under the shed, the weights hung on them, long screws.
        for e in (-1, 1):
            z = m0 + e * 2.7
            ring = lambda r, x: [(x, y(low - 0.9) + math.sin(TAU * i / 18) * r, z + math.cos(TAU * i / 18) * r) for i in range(18)]  # noqa: E731,B023
            for x in (-0.9, 0.9):
                k.grid(rust, [ring(0.85, x - 0.12), ring(1.0, x - 0.12), ring(1.0, x + 0.12), ring(0.85, x + 0.12)], True, 30)
                for i in range(6):
                    t = TAU * i / 6
                    k.pipe(rust, [(x, y(low - 0.9), z), (x, y(low - 0.9) + math.sin(t) * 0.9, z + math.cos(t) * 0.9)], 0.06, 4)
                k.pipe(steel, [(x, y(low - 0.9), z + e), (x, y(4.6), z + e)], 0.05, 4)
            k.box(rust, (2.3, 1.7, 0.7), (0, y(2.9), z + e))
        # The float bridge's apron, tipped up between the legs, and its rails.
        for x in (-1.0, 1.0):
            k.box(steel, (0.3, 0.6, 9.6), (x * 1.2, y(4.0), m0))
        for z in (m0 - 3.4, m0 + 3.4):
            for q in (-0.72, 0.72):
                k.box(rail_, (13.0, 0.1, 0.09), (-0.2, y(0.05), z + q))
            for i in range(9):
                k.box(rust, (0.24, 0.03, 2.4), (-6.0 + i * 1.45, y(0.05), z))
    # The motor house, low between the two, on its own legs.
    x0, zz, v0, v1 = 2.6, 5.2, 4.6, 7.9
    for x in (x0 - 1.7, x0 + 1.7):
        for z in (-zz + 0.3, 0, zz - 0.3):
            k.box(steel, (0.3, v0, 0.3), (x, y(0), z))
        for a, b in ((-zz, 0), (0, zz)):
            k.pipe(steel, [(x, y(0.4), a), (x, y(v0 - 0.2), b)], 0.06, 4)
            k.pipe(steel, [(x, y(0.4), b), (x, y(v0 - 0.2), a)], 0.06, 4)
    k.box(shed, (3.9, v1 - v0, zz * 2), (x0, y(v0), 0))
    k.box(steel, (4.3, 0.3, zz * 2 + 0.4), (x0, y(v0 - 0.2), 0))
    for e in (-1, 1):
        k.poly(lid, (x0, y(v1 + 1.1), -zz - 0.3), (x0 + e * 2.3, y(v1 - 0.1), -zz - 0.3), (x0 + e * 2.3, y(v1 - 0.1), zz + 0.3), (x0, y(v1 + 1.1), zz + 0.3))
        k.poly(shed, (x0 - 1.95, y(v1), e * zz), (x0 + 1.95, y(v1), e * zz), (x0, y(v1 + 1.0), e * zz))
        F = Frame((x0 + e * 1.95, 0, 0), (0, e), (e, 0))
        for i in range(6):
            s = -zz + 1.0 + (zz * 2 - 2.0) * i / 5
            k.box(white, (1.2, 1.5, 0.06), (s, y(v0 + 1.1), 0.02), F)
            k.box(glass, (1.04, 1.34, 0.07), (s, y(v0 + 1.18), 0.04), F)
            k.box(steel, (0.05, 1.34, 0.05), (s, y(v0 + 1.18), 0.08), F)
            k.box(steel, (1.04, 0.05, 0.05), (s, y(v0 + 1.85), 0.08), F)
    for a, b in (((0, 14.4, 3.7), (0, 14.4, -3.7)), ((1.8, 13.2, 3.7), (1.8, 13.2, -3.7)), ((1.8, 14.4, 3.7), (1.8, 14.4, -3.7))):
        k.pipe(steel, [(a[0], y(a[1]), a[2]), (b[0], y(b[1]), b[2])], 0.08, 4)
    for i in range(5):
        k.pipe(steel, [(1.8, y(13.2), -3.7 + i * 1.85), (1.8, y(14.4), -3.7 + i * 1.85)], 0.05, 4)
    return k.node("long-island-gantries", reach=4.0, floor=0.5)


# ---------------------------------------------------------------- the High Bridge's water tower


def high_bridge_tower():
    # The water tower of 1872 over the Harlem, where the Croton aqueduct came across the High Bridge: eight sides of rough
    # granite, a stair's windows winding up it, a round of arches at the top under a stepped cornice, and a bell-shaped copper
    # roof with a lantern and a spire on that.
    k = Kit()
    wall, trim, deep = mat("rampart", 0xAD9A8B, 0.94), mat("hb_trim", 0xC2B3A4, 0.9), mat("hb_shade", 0x8C7B6E, 0.93)
    copper, rib, glass, iron = mat("hb_copper", 0x7FB3A0, 0.65, 0.15), mat("hb_rib", 0x6BA08D, 0.65, 0.15), mat("hb_glass", 0x232A2E, 0.3, 0.2), mat("hb_iron", 0x2A2D2F, 0.5, 0.5)
    q, turn = math.cos(math.pi / 8), math.pi / 8
    turned = lambda m, prof: k.turned(m, [(r / q, y(v)) for r, v in prof], 8, turn=turn, angle=20)  # noqa: E731
    # The foot, stepping in, then the shaft leaning in a little all the way up.
    turned(wall, [(5.1, -1.5), (5.05, 2.6)])
    turned(trim, [(5.05, 2.6), (5.2, 2.65), (5.2, 3.0), (4.75, 3.4)])
    turned(wall, [(4.75, 3.4), (4.7, 5.2)])
    turned(trim, [(4.7, 5.2), (4.85, 5.25), (4.85, 5.55), (4.45, 5.9)])
    lean = lambda v: mix(4.45, 4.0, (v - 5.9) / (34.6 - 5.9))  # noqa: E731
    slits = {i: 9.5 + i * 3.3 for i in range(8)}
    for i in range(8):
        a = TAU * i / 8
        F = lambda s, v, d=0.0, a=a: (math.cos(a) * (lean(v - g) + d) - math.sin(a) * s, v, math.sin(a) * (lean(v - g) + d) + math.cos(a) * s)  # noqa: E731
        w = lambda v: lean(v) * math.tan(math.pi / 8)  # noqa: E731
        holes = [v for j in range(3) for v in [slits[i] + 0.0 + j * 13.2] if v < 32]
        at = 5.9
        for v in holes + [None]:                  # (Its wall in pieces, round each narrow window.)
            top = v if v else 34.6
            k.grid(wall, [[F(s * w(h), y(h)) for s in (-1, 1)] for h in (at, top)])
            if not v:
                break
            for e in (-1, 1):
                k.poly(wall, F(e * w(v), y(v)), F(e * 0.45, y(v)), F(e * 0.45, y(v + 2.6)), F(e * w(v + 2.6), y(v + 2.6)))
            k.poly(glass, *[F(s, y(h), -0.4) for s, h in ((-0.45, v), (0.45, v), (0.45, v + 2.6), (-0.45, v + 2.6))])
            arc = [(-0.45 * math.cos(math.pi * j / 6), v + 1.9 + 0.45 * math.sin(math.pi * j / 6)) for j in range(7)]
            k.grid(wall, [[F(s, y(h)) for s, h in arc], [F(s, y(v + 2.6)) for s, h in arc]])
            line = [(-0.45, v)] + arc + [(0.45, v), (-0.45, v)]
            far = [(-0.8, v - 0.3)] + [(s * 1.75, v + 1.9 + (h - v - 1.9) * 1.75) for s, h in arc] + [(0.8, v - 0.3), (-0.8, v - 0.3)]
            k.grid(trim, [[F(s, y(h), -0.4) for s, h in line], [F(s, y(h), 0.12) for s, h in line], [F(s, y(h), 0.12) for s, h in far], [F(s, y(h), 0) for s, h in far]], angle=30)
            at = v + 2.6
        R = around(a, 4.0)
        k.poly(deep, *disc(R, 0.42, 0.06, 0, y(33.4), 12))
        k.grid(trim, [disc(R, r, d, 0, y(33.4), 12) for r, d in ((0.62, 0), (0.62, 0.14), (0.42, 0.14), (0.42, 0.04))], True, 30)
    # The corbels under the gallery stage, three arches to a side, corbels again and the eaves.
    turned(trim, [(4.0, 34.6), (4.3, 34.9), (4.3, 35.2), (4.15, 35.3)])
    for i in range(8):
        a = TAU * i / 8
        F = around(a, 4.15)
        w = 4.15 * math.tan(math.pi / 8)
        for j in range(5):
            k.box(trim, (0.34, 0.7, 0.5), (-w + 2 * w * (j + 0.5) / 5, y(34.1), 0.0), around(a, 4.0))
        for j in range(3):
            s0, s1 = -w + 2 * w * j / 3, -w + 2 * w * (j + 1) / 3
            pierce(k, wall, F, s0, s1, y(35.2), y(41.2), (s0 + s1) / 2, 0.4, y(36.0), y(39.2), "round", 0.6, glass, 8, (trim, 0.12, 0.1))
            k.box(trim, (0.1, 3.2, 0.1), ((s0 + s1) / 2, y(36.0), -0.4), F)
        k.box(trim, (w * 2 + 0.1, 0.22, 0.3), (0, y(35.75), 0.06), F)
        for j in range(7):
            k.box(trim, (0.24, 0.75, 0.8), (-w + 2 * w * (j + 0.5) / 7, y(41.1), 0.25), F)
        k.box(trim, (0.55, 6.0, 0.3), (0, y(35.2), 0.0), around(a + TAU / 16, 4.15 / q))
    turned(trim, [(4.15, 41.2), (4.3, 41.3), (4.3, 41.6), (4.75, 41.85), (5.0, 42.2), (5.05, 42.6), (4.9, 42.75)])
    # The roof: eight sides of green copper falling away like a bell, a louvred lantern, and the spire with its vane.
    turned(copper, [(5.2, 42.65), (5.15, 42.9), (4.1, 44.0), (3.25, 45.3), (2.6, 46.8), (2.15, 48.4), (1.95, 49.4)])
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(rib, [(math.cos(a) * r / q, y(v + 0.03), math.sin(a) * r / q) for r, v in ((5.15, 42.9), (4.1, 44.0), (3.25, 45.3), (2.6, 46.8), (2.15, 48.4), (1.95, 49.4))], 0.09, 5)
    turned(copper, [(2.2, 49.3), (2.25, 49.6), (1.75, 49.7)])
    for i in range(8):
        a = TAU * i / 8
        F = around(a, 1.7)
        w = 1.7 * math.tan(math.pi / 8)
        k.box(rib, (0.22, 3.4, 0.22), (0, y(49.6), 0), around(a + TAU / 16, 1.7 / q))
        k.poly(glass, *[F(s, y(v), -0.12) for s, v in ((-w, 49.6), (w, 49.6), (w, 53), (-w, 53))])
        for j in range(6):
            k.box(copper, (w * 2, 0.08, 0.24), (0, y(50.0 + j * 0.5), -0.02), F)
    turned(copper, [(1.7, 52.9), (2.35, 53.0), (2.4, 53.25), (1.5, 54.4), (0.75, 56.4), (0.16, 59.2)])
    k.pipe(iron, [(0, y(59.0), 0), (0, y(62.0), 0)], 0.06, 5)
    k.ball(copper, 0.3, (0, y(59.4), 0), (1, 1, 1), 8, 6)
    for a, b in (((-0.9, 0), (0.9, 0)), ((0, -0.9), (0, 0.9))):
        k.pipe(iron, [(a[0], y(60.4), a[1]), (b[0], y(60.4), b[1])], 0.035, 4)
    k.poly(iron, (0.1, y(61.2), 0), (1.2, y(61.5), 0), (1.0, y(61.2), 0), (1.2, y(60.9), 0))
    # The door, up a few steps, with a stone hood.
    D = around(0, 5.05)
    k.box(trim, (2.4, 4.0, 0.5), (0, y(0), 0.1), D)
    k.box(glass, (1.3, 2.9, 0.1), (0, y(0.4), 0.36), D)
    k.box(trim, (2.8, 0.35, 0.9), (0, y(3.9), 0.2), D)
    for i in range(3):
        k.box(trim, (3.0, 0.14 * (3 - i), 0.4 * (i + 1)), (0, y(0), 0.3 + 0.2 * (i + 1)), D)
    return k.node("high-bridge-tower", reach=5.0, floor=0.5)

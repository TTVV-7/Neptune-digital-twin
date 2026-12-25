"""Inside the Metropolitan Museum of Art, for City Drive to drive through: up the front steps from Fifth Avenue, under the great hall's three domes, up
the grand staircase behind it or south among the Romans, or north past Egypt to a temple by the water in a hall of glass, and out into the park.
new-york.py makes both halls; its the_met is the front outside, in the same axes: metres, y up, +x along its heading (out over the avenue), +z to the
right (downtown), 0 the middle of the front. Drawn from photos anyone may look at. What hangs on its walls is our own; the temple, the sphinxes and the
kings are two to four thousand years old. Everything named "_indoor" is lit by the hall's own light (src/drive-app/city/halls.js, hall-met.js).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector  # noqa: E402
from lib import mat  # noqa: E402
from bronzes import GROUND  # noqa: E402
from mason import TAU, Kit, head, mix  # noqa: E402
from new_york_beasts import tube  # noqa: E402
from new_york_museum import holed  # noqa: E402
from paris import facing, rail, statue  # noqa: E402
from rome import flat  # noqa: E402

g = GROUND
FLOOR = g + 4.0                                     # The great hall's floor, at the top of the steps.
CX, BAY = -11.6, 14.2                               # The middle of the great hall ( x ), and from one dome's middle to the next ( z ).
PIER, ARCH, SPRING = 6.3, 5.6, 10.9                 # From a dome's middle to the piers' faces; the arches' half width, and where they spring from.
WEST, END = -23.0, 26.5                             # Its back wall ( x ), its end walls ( z ).
UP = 7.2                                            # The upper floor.
STAIR, SIDE, LAND, BACK = 4.6, 9.0, -43.0, -54.0    # The grand staircase: half its width, half its hall's, where it gets to, the wall behind.
RX, ROMANS = 4.9, 62.0                              # The Romans' gallery: half its width, its end ( z ).


def y(v):
    return FLOOR + v


def run(k, m, pts, profile, side=1, angle=22, closed=False):
    """A wall with its mouldings along an open run of ( x, z ) corners, mitred: its section [ ( out, y ) ], out to the left of the way it goes (side 1)."""
    n, rows = len(pts), [[] for _ in profile]
    for i, p in enumerate(pts):
        a, c = pts[i - 1] if i or closed else None, pts[(i + 1) % n] if i < n - 1 or closed else None
        turns = []
        for u, w in ((a, p), (p, c)):
            if u and w:
                d = Vector((w[0] - u[0], w[1] - u[1])).normalized()
                turns.append(Vector((d.y, -d.x)) * side)
        o = (turns[0] + turns[-1]) / (1 + turns[0].dot(turns[-1]))
        for row, (d, v) in zip(rows, profile):
            row.append((p[0] + o.x * d, y(v), p[1] + o.y * d))
    k.grid(m, rows, closed, angle)


def disc(k, m, at, n, r, profile, segs=20):
    """A round moulding on a slope: rings [ ( share of r, how proud ) ] round `at`, out along n."""
    n = Vector(n).normalized()
    u = n.cross(Vector((0, 1, 0)) if abs(n.y) < 0.95 else Vector((1, 0, 0))).normalized()
    w = u.cross(n)
    rows = [[tuple(Vector(at) + (u * math.cos(TAU * i / segs) + w * math.sin(TAU * i / segs)) * r * q + n * d) for i in range(segs)] for q, d in profile]
    k.grid(m, rows, True, 30)
    if profile[-1][0] > 0.02:
        k.poly(m, *rows[-1])


def ionic(k, m, x, z, v0, v1, r, turn=0.0, segs=16):
    """An Ionic column: its base, a shaft that swells, two scrolls a side."""
    k.box(m, (r * 2.7, r * 0.45, r * 2.7), (x, y(v0), z))
    a, b = v0 + r * 0.45, v1 - r * 0.95
    k.turned(m, [(r * 1.28, y(a)), (r * 1.32, y(a + r * 0.2)), (r * 1.08, y(a + r * 0.42)), (r * 1.16, y(a + r * 0.62)), (r, y(a + r * 0.75)), (r * 0.99, y(mix(a, b, 0.4))), (r * 0.84, y(b)), (r * 0.92, y(b + r * 0.12)), (r * 1.02, y(b + r * 0.4))], segs, (x, 0, z))
    c, s = math.cos(turn), math.sin(turn)
    for e in (-1, 1):
        at = [(x + (e * r * 0.92) * c - q * s, y(b + r * 0.38), z + (e * r * 0.92) * s + q * c) for q in (-r * 0.98, r * 0.98)]
        k.pipe(m, at, r * 0.4, 8, caps=True)
    k.box(m, (r * 2.3, r * 0.3, r * 2.3), (x, y(v1 - r * 0.3), z))


def picture(k, gold, scene, F, s, v, w, h):
    """A painting in a gilt frame, its middle at ( s, v )."""
    at = lambda q, d: [F(s + a * (w / 2 + q), y(v + b * (h / 2 + q)), d) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]  # noqa: E731
    t = min(0.32, h * 0.12)
    k.grid(gold, [at(0, 0.05), at(t * 0.35, 0.12), at(t * 0.7, 0.10), at(t, 0.17), at(t, 0.0)], True, 25)
    k.poly(scene, *at(0, 0.05))


def regal(k, m, P, tall, turn, crown=False):
    """A king's head in its striped cloth, two lappets down the front, on shoulders at P( -0.09, 0.73, 0 ); some with the tall crown."""
    ring = lambda f, u, a, b, n=10: [P(f + math.cos(TAU * i / n) * a, u, math.sin(TAU * i / n) * b) for i in range(n)]  # noqa: E731
    head(k, m, P(-0.058, 0.845, 0), 0.066 * tall, hair=0.0, turn=turn, segs=30, rings=22)
    k.add(m, [P(*p) for p in ((-0.02, 0.915, 0.0), (-0.03, 0.885, -0.07), (-0.05, 0.75, -0.135), (0.0, 0.66, -0.085), (0.0, 0.66, -0.035), (-0.01, 0.77, -0.05), (-0.14, 0.90, 0.0), (-0.16, 0.74, -0.08), (-0.03, 0.885, 0.07), (-0.05, 0.75, 0.135), (0.0, 0.66, 0.085), (0.0, 0.66, 0.035), (-0.01, 0.77, 0.05), (-0.16, 0.74, 0.08))],
          [(0, 1, 6), (1, 2, 7, 6), (1, 5, 4, 3, 2), (0, 6, 8), (8, 6, 13, 9), (8, 9, 10, 11, 12), (6, 7, 13)], 50)
    k.pipe(m, [P(0.012, 0.785, 0), P(0.02, 0.70, 0)], [0.012 * tall, 0.016 * tall], 5)
    if crown:
        k.grid(m, [ring(-0.075, 0.895, 0.066, 0.06), ring(-0.085, 0.96, 0.07, 0.066), ring(-0.10, 1.03, 0.045, 0.045), ring(-0.105, 1.09, 0.035, 0.035), ring(-0.105, 1.11, 0.02, 0.02)], True, 60, True)


def seated(k, m, at, turn, tall, crown=False, base=None):
    """A king or a goddess on a block of a throne, hands on their knees, in dark stone: the headcloth's two wings, its lappets down the front."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda f, u, w: (at[0] + (f * c - w * s) * tall, at[1] + u * tall, at[2] + (f * s + w * c) * tall)  # noqa: E731
    M = base or m

    def block(m, f0, f1, u0, u1, w, lean=0.0):
        k.add(m, [P(f + (lean if u == u1 else 0), u, e * w) for u in (u0, u1) for f, e in ((f0, -1), (f1, -1), (f1, 1), (f0, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)], 25)
    block(M, -0.30, 0.52, 0.0, 0.06, 0.24)
    block(m, -0.28, 0.12, 0.06, 0.40, 0.19)
    block(m, -0.28, -0.20, 0.40, 0.52, 0.19)
    ring = lambda f, u, a, b, n=10: [P(f + math.cos(TAU * i / n) * a, u, math.sin(TAU * i / n) * b) for i in range(n)]  # noqa: E731
    # Body: hips to neck.
    k.grid(m, [ring(-0.09, 0.40, 0.10, 0.155), ring(-0.09, 0.50, 0.085, 0.12), ring(-0.09, 0.60, 0.085, 0.135), ring(-0.09, 0.69, 0.08, 0.175), ring(-0.09, 0.735, 0.06, 0.13), ring(-0.08, 0.77, 0.045, 0.05)], True, 60)
    # The lap and the shins, a kilt's stiff front over them.
    k.add(m, [P(*p) for p in ((-0.02, 0.485, -0.145), (0.24, 0.475, -0.125), (0.26, 0.40, -0.13), (0.30, 0.06, -0.10), (0.12, 0.06, -0.12), (-0.02, 0.485, 0.145), (0.24, 0.475, 0.125), (0.26, 0.40, 0.13), (0.30, 0.06, 0.10), (0.12, 0.06, 0.12))],
          [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (0, 4, 3, 2, 1), (5, 6, 7, 8, 9)], 40)
    for e in (-1, 1):
        k.pipe(m, [P(0.27, 0.40, e * 0.062), P(0.255, 0.24, e * 0.06), P(0.24, 0.09, e * 0.055)], [0.052 * tall, 0.05 * tall, 0.032 * tall], 7)
        k.pipe(m, [P(0.20, 0.08, e * 0.055), P(0.42, 0.075, e * 0.06)], [0.036 * tall, 0.024 * tall], 6)
        k.pipe(m, [P(-0.09, 0.70, e * 0.165), P(-0.08, 0.545, e * 0.185), P(0.05, 0.505, e * 0.12), P(0.19, 0.495, e * 0.085)], [0.042 * tall, 0.036 * tall, 0.03 * tall, 0.018 * tall], 7)
    regal(k, m, P, tall, turn, crown)


def met_hall():
    k = Kit()
    stone, carved, plain = mat("me_stone_indoor", 0xCFC3AC, 0.85), mat("me_carved_indoor", 0xD8CDB8, 0.85), mat("me_dome_indoor", 0xDCD3C0, 0.9)
    floor, pane, bar = mat("me_floor_indoor", 0xB9AE9C, 0.2), mat("me_pane_indoor", 0xDDE8F0, 0.3), mat("me_bar_indoor", 0x3A332B, 0.6)
    ochre, wine, dark = mat("me_ochre_indoor", 0xA98650, 0.95), mat("me_wine_indoor", 0x7E3B34, 0.95), mat("me_dark_indoor", 0x2B2622, 0.9)
    bronze, brass, gilt = mat("me_bronze_indoor", 0x6A4E2C, 0.4), mat("me_brass_indoor", 0xB98F48, 0.3), mat("me_frame_gold_indoor", 0xC79A48, 0.4)
    lamp, scene, treads = mat("me_warm_lamp_indoor", 0xFFE2B4, 0.4), mat("me_scene_indoor", 0xFFFFFF, 0.9), mat("me_tread_indoor", 0xE9E1D2, 0.6)
    black, white, grey = mat("me_black_marble_indoor", 0x2A2B2D, 0.3), mat("me_statue_indoor", 0xE4DCCD, 0.6), mat("me_plinth_indoor", 0xB7AE9E, 0.7)
    rnd = random.Random(1902)

    # A pier's section: its foot, its courses, and the moulding the arches spring from.
    pier = [(0.22, 0.0), (0.22, 0.75), (0.12, 0.92), (0.0, 1.0), (0.0, 5.55), (0.0, SPRING - 0.85), (0.08, SPRING - 0.8), (0.08, SPRING - 0.55), (0.3, SPRING - 0.25), (0.34, SPRING), (0.0, SPRING)]
    mids = (-BAY, 0.0, BAY)
    E, W = CX + PIER, CX - PIER

    # ================================================================ Its piers, the arches on them and the three domes.
    for side, wall, deep in ((1, E, -2.4), (-1, W, WEST)):
        inner = CX + side * ARCH
        for z in (-BAY / 2, BAY / 2):                               # (Between two domes, an arch across the hall comes down on each.)
            pts = [(deep, z - 1.5), (wall, z - 1.5), (wall, z - 0.8), (inner, z - 0.8), (inner, z + 0.8), (wall, z + 0.8), (wall, z + 1.5), (deep, z + 1.5)]
            run(k, stone, pts, pier, -side)
        for e in (-1, 1):                                           # (And the corner ones.)
            z = e * (BAY + ARCH)
            pts = [(deep, z), (wall, z), (wall, z + e * (PIER - ARCH)), (inner, z + e * (PIER - ARCH)), (inner, e * END)]
            run(k, stone, pts, pier, -side * e)
    arc = lambda r, n=14: [(-math.cos(math.pi * i / n) * r, SPRING + math.sin(math.pi * i / n) * r) for i in range(n + 1)]  # noqa: E731
    for m in mids:
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(CX - ax * PIER, m - az * PIER, ax, az)       # (Looking in from under one of its four arches.)
            k.grid(carved, [[F(s, y(v), d) for s, v in arc(r)] for r, d in ((ARCH, 0.0), (ARCH, 0.12), (ARCH + 0.16, 0.12), (ARCH + 0.2, 0.06), (ARCH + 0.46, 0.06), (ARCH + 0.5, 0.14), (ARCH + 0.62, 0.14), (PIER, 0.0))], angle=25)
            # How deep that arch goes: half way to the next dome, or to the wall.
            far = 0.8 if az and abs(m - az * BAY) < BAY + 1 else END - BAY - PIER if az else (E if ax < 0 else W) - (-2.4 if ax < 0 else WEST)
            k.grid(stone, [[F(s, y(v), -abs(far) * q) for s, v in arc(ARCH)] for q in (0, 1)], angle=30)
        R = PIER * math.sqrt(2)
        for c in range(4):                                          # (The four curved triangles that make a round of its square, a roundel on each.)
            rows = []
            for i in range(9):
                h = PIER * i / 8
                q = math.sqrt(R * R - h * h)
                a0 = math.acos(min(1.0, PIER / q))
                rows.append([(CX + math.cos(a) * q, y(SPRING + h), m + math.sin(a) * q) for a in (math.pi / 2 * c + mix(a0, math.pi / 2 - a0, j / 8) for j in range(9))])
            k.grid(plain, rows, angle=50)
            a, h = math.pi / 2 * (c + 0.5), PIER * 0.66
            q = math.sqrt(R * R - h * h)
            disc(k, carved, (CX + math.cos(a) * (q + 0.04), y(SPRING + h), m + math.sin(a) * (q + 0.04)), (-math.cos(a) * q, -h, -math.sin(a) * q), 1.12, [(1, 0), (1, 0.16), (0.86, 0.2), (0.8, 0.08), (0.42, 0.06), (0.36, 0.14), (0.12, 0.18)])
        T = SPRING + PIER
        k.turned(carved, [(PIER + 0.05, y(T - 0.05)), (PIER - 0.12, y(T)), (PIER - 0.12, y(T + 0.22)), (PIER - 0.36, y(T + 0.42)), (PIER - 0.4, y(T + 0.62)), (PIER - 0.1, y(T + 0.68))], 40, (CX, 0, m))
        crown = lambda r: T + 0.68 + 2.5 * (1 - (r / PIER) ** 2)  # noqa: E731
        k.turned(plain, [(r, y(crown(r))) for r in (PIER - 0.05, 5.4, 4.6, 3.8)], 40, (CX, 0, m), angle=50)
        k.turned(carved, [(3.8, y(crown(3.8))), (3.76, y(crown(3.8) - 0.12)), (3.5, y(crown(3.5) - 0.12)), (3.46, y(crown(3.5))), (2.5, y(crown(2.5))), (2.46, y(crown(2.5) - 0.16)), (2.16, y(crown(2.3) - 0.16)), (2.12, y(crown(2.3) + 0.55))], 40, (CX, 0, m), angle=30)
        top = crown(2.3) + 0.5
        k.poly(pane, *[(CX + math.cos(TAU * i / 32) * 2.13, y(top), m + math.sin(TAU * i / 32) * 2.13) for i in range(32)])
        for i in range(8):
            a = TAU * i / 8
            k.pipe(bar, [(CX + math.cos(a) * r, y(top - 0.06), m + math.sin(a) * r) for r in (0.5, 2.13)], 0.05, 4, caps=False)
        for r in (0.5, 1.4):
            k.pipe(bar, [(CX + math.cos(TAU * i / 16) * r, y(top - 0.06), m + math.sin(TAU * i / 16) * r) for i in range(17)], 0.05, 4, caps=False)

    k.poly(floor, *[(x, y(0), z) for x, z in ((WEST, -END), (-0.9, -END), (-0.9, END), (WEST, END))])
    k.poly(floor, *[(x, y(0), z) for x, z in ((-0.91, -4.4), (0.05, -4.4), (0.05, 4.4), (-0.91, 4.4))])

    # ================================================================ The avenue's side: three great windows, the doors under them (the middle ones folded back).
    for m in mids:
        F = facing(-2.4, m, -1, 0)
        k.grid(stone, [[F(s, y(v), 0) for s, v in arc(r)] for r in (ARCH, 4.4)], angle=20)
        k.grid(carved, [[F(s, y(v), d) for s, v in arc(r)] for r, d in ((4.4, 0.0), (4.4, 0.1), (4.8, 0.1), (4.8, 0.0))], angle=30)
        for e in (-1, 1):
            a, b = sorted((e * 4.4, e * ARCH))
            k.poly(stone, F(a, y(0)), F(b, y(0)), F(b, y(SPRING)), F(a, y(SPRING)))
        ring = [(-4.4, 0.0)] + arc(4.4) + [(4.4, 0.0)]
        k.grid(stone, [[F(s, y(v), d) for s, v in ring] for d in (0.0, -1.42)], angle=40)
        G = facing(-0.98, m, -1, 0)
        k.poly(pane, G(-4.4, y(6.2)), *[G(s, y(v)) for s, v in arc(4.4)], G(4.4, y(6.2)))
        k.box(carved, (8.8, 0.85, 0.5), (0, y(5.38), 0.14), G)
        for s in (-3.0, -1.5, 0, 1.5, 3.0):
            k.box(bar, (0.26 if abs(s) == 1.5 else 0.08, SPRING - 6.2 + math.sqrt(4.4 ** 2 - s * s), 0.16), (s, y(6.2), 0.08), G)
        for v in (7.2, 8.4, 9.6, 10.8, 12.0, 13.2, 14.3):
            k.box(bar, (8.8 if v < SPRING else 2 * math.sqrt(4.4 ** 2 - (v - SPRING) ** 2), 0.07 if v != 10.8 else 0.24, 0.12), (0, y(v), 0.08), G)
        if m:
            k.poly(bronze, G(-4.4, y(0), 0.02), G(4.4, y(0), 0.02), G(4.4, y(5.4), 0.02), G(-4.4, y(5.4), 0.02))
            for i in range(-3, 4):
                k.box(bronze, (0.16, 5.38, 0.2), (i * 1.42, y(0), 0.1), G)
            for i in range(-3, 3):                                  # (Glass in their upper half.)
                k.poly(pane, *[G(i * 1.42 + 0.71 + a * 0.5, y(v), 0.05) for a, v in ((-1, 1.3), (1, 1.3), (1, 4.3), (-1, 4.3))])
        else:
            for e in (-1, 1):
                for q in (0.45, 1.25):
                    k.box(bronze, (0.1, 5.2, 0.7), (e * 4.27, y(0.02), q), G)

    # ================================================================ The other sides: a screen of columns under a balcony in each arch, but for the staircase's.
    def screen(F, deep, at=1.95, way=None, back=ochre, art=0):
        """F: the arch's own plane. at: how far out its columns stand; way: a way through the wall behind, half its width."""
        for e in (-1, 1):
            q = F(e * at, 0, -1.15)
            ionic(k, carved, q[0], q[2], 0.0, 5.45, 0.43, 0.0 if abs(F.n[0]) < 0.5 else math.pi / 2)
            k.box(carved, (0.7, 5.45, 0.7), (e * (ARCH - 0.3), y(0), -1.15), F)
        k.cornice(carved, F, -ARCH, ARCH, [(-1.6, y(5.45)), (-0.7, y(5.45)), (-0.7, y(5.75)), (-0.64, y(5.78)), (-0.64, y(6.08)), (-0.5, y(6.14)), (-0.24, y(6.36)), (-0.24, y(6.5)), (-1.1, y(6.5))], False)
        rail(k, carved, F, -ARCH, ARCH, y(6.5), 1.0, -0.75, 0.46)
        k.poly(floor, F(-ARCH, y(6.5), -1.0), F(ARCH, y(6.5), -1.0), F(ARCH, y(6.5), -deep), F(-ARCH, y(6.5), -deep))
        k.poly(plain, F(-ARCH, y(5.6), -1.6), F(ARCH, y(5.6), -1.6), F(ARCH, y(5.6), -deep), F(-ARCH, y(5.6), -deep))
        k.poly(back, F(-ARCH, y(6.5), -deep), *[F(s, y(v), -deep) for s, v in arc(ARCH)], F(ARCH, y(6.5), -deep))
        p = lambda s, v, d=0.0: F(s, y(v), d - deep)  # noqa: E731
        holed(k, stone, p, -ARCH, ARCH, 0, 5.6, [(-way, way)] if way else [], 0, 5.0)
        if way:
            k.grid(carved, [[p(s, v, d) for s, v in ((-way - q, 0), (-way - q, 5.0 + q), (way + q, 5.0 + q), (way + q, 0))] for q, d in ((0, 0), (0, 0.14), (0.3, 0.14), (0.34, 0.24), (0.55, 0.24), (0.55, 0))], angle=25)
        else:                                                       # (A tapestry of ours between two lamps.)
            picture(k, bronze, scene, facing(p(0, 0)[0], p(0, 0)[2], *F.n), 0, 2.9, 5.4, 3.5)
        if art:
            picture(k, gilt, scene, facing(p(0, 0)[0], p(0, 0)[2], *F.n), 0, 10.6, 5.2, 4.2)
        c = F(0, 0, -deep / 2 - 0.4)
        k.turned(bronze, [(0.05, y(11.9)), (0.05, y(10.2)), (0.3, y(10.1)), (0.34, y(9.95))], 8, (c[0], 0, c[2]))
        k.ball(lamp, 0.32, (c[0], y(9.7), c[2]), (1, 0.85, 1), 10, 6)

    for m in (-BAY, BAY):
        screen(facing(W, m, 1, 0), W - WEST, art=1)
    screen(facing(CX, -BAY - PIER, 0, 1), END - BAY - PIER, 3.35, 2.9)
    screen(facing(CX, BAY + PIER, 0, -1), END - BAY - PIER, 3.35, 2.9)

    # ================================================================ The grand staircase.
    F = facing(WEST, 0, 1, 0)
    half = STAIR
    k.grid(stone, [[F(s, y(v), 0) for s, v in arc(r)] for r in (ARCH, half)], angle=20)
    k.grid(carved, [[F(s, y(v), d) for s, v in arc(r)] for r, d in ((half, 0.0), (half, 0.1), (half + 0.45, 0.1), (half + 0.45, 0.0))], angle=30)
    for e in (-1, 1):
        a, b = sorted((e * half, e * ARCH))
        k.poly(stone, F(a, y(0)), F(b, y(0)), F(b, y(SPRING)), F(a, y(SPRING)))
    ring = [(-half, 0.0)] + arc(half) + [(half, 0.0)]
    k.grid(stone, [[F(s, y(v), d) for s, v in ring] for d in (0.0, -0.6)], angle=40)
    B = facing(WEST - 0.6, 0, -1, 0)
    k.arch(stone, B, -SIDE, SIDE, y(UP), y(19.5), 0, half, y(SPRING), None, 0.02, 14, (0.45, 0.1))
    # The flight, a landing half way.
    n, rise = 20, UP / 40
    tread = 0.43
    for part in range(2):
        x0 = WEST - 1.4 - part * (n * tread + 1.8)
        for i in range(n):
            v = (part * n + i + 1) * rise
            x1 = x0 - i * tread
            far = tread + (1.85 if part == 0 and i == n - 1 else 0.0)
            k.poly(treads, (x1, y(v - rise), -half), (x1, y(v - rise), half), (x1, y(v), half), (x1, y(v), -half))
            k.poly(treads, (x1, y(v), -half), (x1, y(v), half), (x1 - far, y(v), half), (x1 - far, y(v), -half))
    top = WEST - 1.4 - 2 * n * tread - 1.8
    k.poly(floor, *[(x, y(0), z) for x, z in ((WEST + 0.01, -half), (WEST + 0.01, half), (WEST - 1.42, half), (WEST - 1.42, -half))])
    k.poly(floor, *[(x, y(UP), z) for x, z in ((top + 0.02, -SIDE), (top + 0.02, SIDE), (BACK, SIDE), (BACK, -SIDE))])
    spots = [-25.3, -29.9, -34.5, -39.1, -43.7, -48.9]
    for e in (-1, 1):
        S = facing(0, e * half, 0, -e)                              # ( s along it is x, one way or the other.)
        at = lambda x, v, d=0.0, e=e: (x, y(v), e * (half - d))  # noqa: E731, B023
        k.grid(stone, [[at(mix(WEST - 0.6, top, i / 6), v) for i in range(7)] for v in (0.0, 2.4, 4.8, UP - 0.4)], angle=20)
        k.grid(carved, [[at(x, v, d) for x in (WEST - 0.6, top)] for v, d in ((UP - 0.4, 0.0), (UP - 0.35, 0.12), (UP, 0.14), (UP, -0.6))], angle=25)
        k.poly(floor, *[(x, y(UP), e * z) for x, z in ((WEST - 0.6, half + 0.5), (top + 0.05, half + 0.5), (top + 0.05, SIDE), (WEST - 0.6, SIDE))])
        # Its rail, and the brass one a hand's on, going up.
        R0 = facing(0, e * (half + 0.12), 0, -e)
        rail(k, carved, R0, *sorted(((WEST - 0.7) * e, top * e)), y(UP), 1.0, 0.0, 0.5)
        climb = [(WEST - 1.4, 1.0), (WEST - 1.4 - n * tread, UP / 2 + 1.0), (WEST - 1.4 - n * tread - 1.8, UP / 2 + 1.0), (top, UP + 1.0)]
        k.pipe(brass, [at(x, v, 0.14) for x, v in climb], 0.05, 6)
        # Paired columns, and what they carry: the skylit vault's foot.
        for x in spots:
            for q in (-0.62, 0.62):
                ionic(k, carved, x + q, e * (half + 0.72), UP, 12.2, 0.36)
            k.box(carved, (2.35, 0.55, 1.1), (x, y(UP), e * (half + 0.72)))
        lin = [(0.25, 12.2), (-0.25, 12.2), (-0.25, 12.5), (-0.31, 12.53), (-0.31, 12.8), (-0.45, 12.86), (-0.72, 13.1), (-0.72, 13.25), (-0.1, 13.3)]
        k.grid(carved, [[(x, y(v), e * (half + 0.62 + d)) for x in (WEST - 0.6, BACK)] for d, v in lin], angle=25)
        k.poly(plain, *[(x, y(12.2), e * z) for x, z in ((WEST - 0.6, half + 0.8), (BACK, half + 0.8), (BACK, SIDE), (WEST - 0.6, SIDE))])
        # The gallery behind, hung with pictures.
        w0, w1 = WEST - 0.6, BACK
        k.poly(wine if e > 0 else ochre, *[(x, y(v), e * SIDE) for x, v in ((w0, UP), (w1, UP), (w1, 12.2), (w0, 12.2))])
        k.box(carved, (abs(w1 - w0), 0.4, 0.1), ((w0 + w1) / 2, y(UP), e * (SIDE - 0.05)))
        H = facing(0, e * SIDE, 0, -e)
        for i, x in enumerate((-27.6, -32.24, -36.88, -41.52, -46.16, -50.8)):
            picture(k, gilt, scene, H, x * e, 9.7, 3.3, 2.5)
        for x in spots[1:]:
            k.turned(bronze, [(0.04, y(12.2)), (0.04, y(11.6)), (0.16, y(11.5))], 6, (x, 0, e * 7.4))
            k.ball(lamp, 0.2, (x, y(11.32), e * 7.4), (1, 1, 1), 8, 5)
    # The vault: square coffers up each side, glass along the top of it.
    foot, r = 13.3, half + 0.52
    bays = 11
    va = lambda a, d=0.0: (-math.cos(a) * (r + d), foot + math.sin(a) * (r + d))  # noqa: E731
    long = lambda t: mix(WEST - 0.6, BACK, t)  # noqa: E731
    for side in (0, 1):
        def over(u, v, d, side=side):
            a = math.pi * 0.30 * v
            z, h = va(a if side == 0 else math.pi - a, d)
            return (long(u), y(h), z)
        k.panels(plain, over, bays * 2, 3, 0.16, 0.22)
    for i in range(bays):
        a0, a1 = math.pi * 0.30, math.pi * 0.70
        x0, x1 = long(i / bays), long((i + 1) / bays)
        k.grid(pane, [[(x, y(va(mix(a0, a1, j / 8), 0.12)[1]), va(mix(a0, a1, j / 8), 0.12)[0]) for j in range(9)] for x in (x0, x1)], angle=60)
        k.pipe(bar, [(x0, y(va(mix(a0, a1, j / 8), 0.04)[1]), va(mix(a0, a1, j / 8), 0.04)[0]) for j in range(9)], 0.13, 4, caps=False)
    for j in range(1, 6):
        z, h = va(mix(math.pi * 0.30, math.pi * 0.70, j / 6), 0.06)
        k.pipe(bar, [(long(0), y(h), z), (long(1), y(h), z)], 0.05, 4, caps=False)
    # The wall it climbs to: one great picture, a door each side of it.
    F = facing(BACK, 0, 1, 0)
    k.poly(stone, F(-SIDE, y(UP)), F(SIDE, y(UP)), F(SIDE, y(18.6)), F(-SIDE, y(18.6)))
    picture(k, gilt, scene, F, 0, 11.3, 7.0, 4.6)
    k.box(grey, (7.4, 0.8, 0.9), (0, y(UP), 0.45), F)
    for e in (-1, 1):
        k.box(carved, (2.7, 3.9, 0.3), (e * 6.6, y(UP), 0.1), F)
        k.box(dark, (2.0, 3.4, 0.3), (e * 6.6, y(UP), 0.14), F)

    # ================================================================ South, the Romans: a long vault with the sky in it, marble people down both sides.
    vs = 7.4
    k.poly(floor, *[(CX + x, y(0), z) for x, z in ((-2.9, END - 0.01), (2.9, END - 0.01), (2.9, END + 1.51), (-2.9, END + 1.51))])
    k.poly(floor, *[(CX + x, y(0), z) for x, z in ((-RX - 0.6, END + 1.5), (RX + 0.6, END + 1.5), (RX + 0.6, ROMANS), (-RX - 0.6, ROMANS))])
    for e in (-1, 1):
        k.poly(stone, *[(CX + e * 2.9, y(v), z) for z, v in ((END, 0), (END + 1.5, 0), (END + 1.5, 5.0), (END, 5.0))])
    k.poly(plain, *[(CX + x, y(5.0), z) for x, z in ((-2.9, END), (2.9, END), (2.9, END + 1.5), (-2.9, END + 1.5))])
    N = facing(CX, END + 1.5, 0, 1)
    holed(k, stone, lambda s, v: N(s, y(v)), -RX - 0.6, RX + 0.6, 0, vs + RX + 0.4, [(-2.9, 2.9)], 0, 5.0)
    k.grid(carved, [[N(s, y(v), d) for s, v in ((-2.9 - q, 0), (-2.9 - q, 5.0 + q), (2.9 + q, 5.0 + q), (2.9 + q, 0))] for q, d in ((0, 0), (0, 0.14), (0.3, 0.14), (0.34, 0.24), (0.5, 0.24), (0.5, 0))], angle=25)
    L = ROMANS - END - 1.5
    nb = 7
    for e in (-1, 1):
        S = facing(CX + e * (RX + 0.6), (END + 1.5 + ROMANS) / 2, -e, 0)
        k.poly(stone, S(-L / 2, y(0)), S(L / 2, y(0)), S(L / 2, y(vs - 0.9)), S(-L / 2, y(vs - 0.9)))
        k.box(grey, (L, 0.6, 0.12), (0, y(0), 0.06), S)
        for i in range(nb + 1):
            s = mix(-L / 2 + 0.45, L / 2 - 0.45, i / nb)
            flat(k, carved, S, s, y(0), y(vs - 0.9), 0.85, 0.6)
        k.cornice(carved, S, -L / 2, L / 2, [(-0.05, y(vs - 0.9)), (0.3, y(vs - 0.9)), (0.36, y(vs - 0.6)), (0.42, y(vs - 0.55)), (0.42, y(vs - 0.3)), (0.8, y(vs - 0.05)), (0.8, y(vs + 0.05)), (0.55, y(vs + 0.05))], False)
        for i in range(nb):                                         # (Each on a plinth between two pilasters, no two alike.)
            s = mix(-L / 2 + 0.45, L / 2 - 0.45, (i + 0.5) / nb)
            q = S(s, 0, 0.75)
            pose = i * 2 + (e > 0)
            k.box(grey, (0.98, 1.0, 0.98), (q[0], y(0), q[2]))
            k.box(grey, (1.14, 0.12, 1.14), (q[0], y(0.95), q[2]))
            if pose % 5 == 3:                                       # (An urn, or somebody's head on a post.)
                k.turned(white, [(0.2, y(1.05)), (0.24, y(1.1)), (0.09, y(1.3)), (0.34, y(1.7)), (0.4, y(2.0)), (0.3, y(2.25)), (0.36, y(2.36)), (0.3, y(2.36))], 16, (q[0], 0, q[2]))
            elif pose % 5 == 4:
                k.box(white, (0.34, 1.0, 0.34), (q[0], y(1.05), q[2]), None, 1.15)
                k.ball(white, 0.2, (q[0], y(2.38), q[2]), (0.95, 1.25, 0.85), 12, 9)
                k.box(white, (0.62, 0.24, 0.3) if abs(S.n[1]) > 0.5 else (0.3, 0.24, 0.62), (q[0], y(1.98), q[2]))
                k.pipe(white, [(q[0], y(2.1), q[2]), (q[0], y(2.3), q[2])], 0.1, 8)
            else:
                statue(k, white, (q[0], y(1.05), q[2]), 2.15 + 0.12 * (pose % 3), math.atan2(S.n[1], S.n[0]), triangles=420)
    va = lambda a, d=0.0: (CX - math.cos(a) * (RX + d), vs + 0.05 + math.sin(a) * (RX + d))  # noqa: E731
    long = lambda t: mix(END + 1.5, ROMANS, t)  # noqa: E731
    for i in range(nb):
        glass = i % 2 == 1
        for side in (0, 1):
            def over(u, v, d, side=side, i=i):
                a = math.pi * (0.32 if glass else 0.5) * v  # noqa: B023
                x, h = va(a if side == 0 else math.pi - a, d)
                return (x, y(h), long((i + u) / nb))
            k.panels(plain, over, 3, 3 if glass else 5, 0.16, 0.2)
        if glass:
            a0, a1 = math.pi * 0.32, math.pi * 0.68
            rim = [mix(a0, a1, j / 6) for j in range(7)]
            z0, z1 = long(i / nb), long((i + 1) / nb)
            k.grid(pane, [[(va(a, 0.35)[0], y(va(a, 0.35)[1]), z) for a in rim] for z in (z0, z1)], angle=60)
            for z in (z0, z1):
                k.grid(plain, [[(va(a, d)[0], y(va(a, d)[1]), z) for a in rim] for d in (0.0, 0.35)], angle=60)
            for t in (1 / 3, 2 / 3):
                k.pipe(bar, [(va(a, 0.28)[0], y(va(a, 0.28)[1]), mix(z0, z1, t)) for a in rim], 0.06, 4, caps=False)
            for a in rim[1:-1:2]:
                k.pipe(bar, [(va(a, 0.28)[0], y(va(a, 0.28)[1]), z) for z in (z0, z1)], 0.05, 4, caps=False)
    # Its far end: a tall niche, and somebody ten feet tall in it.
    F = facing(CX, ROMANS, 0, -1)
    k.arch(stone, F, -RX - 0.6, RX + 0.6, y(0), y(vs + RX + 0.4), 0, 2.1, y(5.4), None, 1.5, 14, (0.4, 0.14), None)
    k.poly(wine, F(-2.1, y(0), -1.5), F(2.1, y(0), -1.5), *[F(math.cos(math.pi * i / 14) * 2.1, y(5.4 + math.sin(math.pi * i / 14) * 2.1), -1.5) for i in range(15)])
    q = F(0, 0, -0.1)
    k.box(grey, (2.0, 1.4, 1.6), (q[0], y(0), q[2]))
    statue(k, white, (q[0], y(1.4), q[2]), 3.7, -math.pi / 2, triangles=900)

    # Two of its most looked at, in the great hall's front corners: a king in black granite, a goddess in marble.
    k.box(grey, (2.6, 0.7, 1.7), (-4.0, y(0), -BAY))
    seated(k, black, (-4.1, y(0.7), -BAY), math.pi, 3.3)
    k.box(grey, (1.6, 1.3, 1.6), (-4.0, y(0), BAY))
    statue(k, white, (-4.0, y(1.3), BAY), 3.4, math.pi, triangles=900)
    return k.node("met-hall", 7.0, 0.4, 14, False, True)


# ------------------------------------------------------------------ Egypt, and the temple by the water

EX0, EX1, TALL1 = -16.6, -6.6, 6.0                  # The first room of Egypt: its walls ( x ), how high it is.
E1, E2, E3 = (-28.0, -62.0), (-64.0, -100.0), (-102.0, -118.0)   # Its three rooms, one after another ( z ).
WX0, WX1, TALL2 = -19.0, -4.2, 8.0                  # The kings' room.
LX0, TALL3 = -34.0, 7.0                             # The last one goes this far west.
DOOR0, DOOR1 = -108.8, -103.8                       # The way from it to the temple ( z ).
TX0, TX1, TZ0, TZ1, HIGH, LEAN = -97.0, -36.0, -147.0, -101.0, 16.0, 6.5   # The temple's hall, and how far its glass leans in.
PX0, PX1, PZ0, PZ1, PLAT = -92.0, -53.0, -143.0, -113.0, 1.0   # The granite platform.
POOL, SOUTH, STEPS, DEEP = -44.0, -108.0, -80.0, 0.4   # The water: its far edge east ( x ) and south ( z ), where the steps begin, how deep.
AXIS = -127.0                                       # The temple's middle ( z ).
GX, TFRONT, TBACK, THALF = -61.0, -69.5, -82.0, 3.9   # Its gate, its front, its back, half its width.
OUT0, OUT1 = -42.6, -37.4                           # The way out through the glass ( x ).


def cavetto(k, m, x0, z0, x1, z1, v, h=0.9, out=0.42):
    """An Egyptian cornice: a round moulding tied like reeds, over it a hollow that comes out to a flat edge."""
    k.band(m, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(0.0, y(v - 0.02)), (0.1, y(v + 0.03)), (0.13, y(v + 0.1)), (0.1, y(v + 0.17)), (0.01, y(v + 0.2)), (0.03, y(v + 0.2 + h * 0.4)), (out * 0.36, y(v + 0.2 + h * 0.72)), (out, y(v + 0.2 + h)), (out, y(v + 0.42 + h)), (0.0, y(v + 0.42 + h))])
    k.poly(m, *[(x, y(v + 0.42 + h), z) for x, z in ((x0 - out, z0 - out), (x1 + out, z0 - out), (x1 + out, z1 + out), (x0 - out, z1 + out))])


def sun_disc(k, m, F, v, w):
    """The sun between two wings, over a door."""
    c = F(0, y(v), 0.06)
    k.ball(m, w * 0.075, c, (1, 1, 1), 10, 6)
    for e in (-1, 1):
        for i, (a, b, u0, u1) in enumerate(((0.09, 0.5, 0.075, 0.02), (0.09, 0.42, 0.02, -0.03), (0.09, 0.32, -0.035, -0.075))):
            pts = [F(e * w * a, y(v + w * u0 * 0.8), 0.1), F(e * w * b, y(v + w * (u0 * 0.8 + 0.03)), 0.05), F(e * w * (b - 0.02), y(v + w * (u1 * 0.8 + 0.035)), 0.05), F(e * w * a, y(v + w * u1 * 0.8), 0.1)]
            k.poly(m, *pts)


def papyrus(k, m, x, z, v0, v1, r, leaves=8, segs=24):
    """A column whose head opens in leaves, a block on it."""
    h = r * 2.3
    k.turned(m, [(r * 1.5, y(v0)), (r * 1.5, y(v0 + r * 0.35)), (r * 0.98, y(v0 + r * 0.4)), (r * 1.02, y(v0 + r * 1.2)), (r * 0.9, y(v1 - h - r * 0.9))], segs, (x, 0, z))
    for q in range(4):                                              # (Bands round its neck.)
        t = v1 - h - r * 0.9 + q * r * 0.22
        k.turned(m, [(r * 0.9, y(t)), (r * 0.99, y(t + r * 0.05)), (r * 0.99, y(t + r * 0.15)), (r * 0.9, y(t + r * 0.2))], segs, (x, 0, z))
    rows = []
    for u, a, b in ((0.0, 0.92, 0.0), (0.25, 1.05, 0.10), (0.55, 1.25, 0.16), (0.8, 1.55, 0.2), (0.93, 1.72, 0.2), (1.0, 1.6, 0.16)):
        rows.append([(x + math.cos(TAU * i / 48) * r * q, y(v1 - r * 0.55 - h * 0.86 * (1 - u)), z + math.sin(TAU * i / 48) * r * q) for i in range(48) for q in (a + b * abs(math.cos(leaves / 2 * TAU * i / 48)) - b * 0.5,)])
    k.grid(m, rows, True, 45, True)
    k.box(m, (r * 1.7, r * 0.56, r * 1.7), (x, y(v1 - r * 0.56), z))


def sphinx(k, m, base, at, turn, size=1.0):
    """A lion lying down with a king's head on it, on its slab."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda f, u, w: (at[0] + (f * c - w * s) * size, at[1] + u * size, at[2] + (f * s + w * c) * size)  # noqa: E731
    k.add(base, [P(f, u, w) for u in (0.0, 0.3) for f, w in ((-1.75, -0.66), (1.85, -0.66), (1.85, 0.66), (-1.75, 0.66))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 20)
    L = lambda f, u, w: P(f, u + 0.3, w)  # noqa: E731
    tube(k, m, L, [(-1.6, 0.36, 0, 0.12), (-1.5, 0.44, 0, 0.32), (-1.1, 0.50, 0, 0.42), (-0.4, 0.52, 0, 0.38), (0.25, 0.58, 0, 0.42), (0.60, 0.74, 0, 0.45), (0.72, 0.98, 0, 0.42), (0.74, 1.18, 0, 0.31), (0.74, 1.3, 0, 0.14)], 14, 20, 0.98)
    for e in (-1, 1):
        tube(k, m, L, [(0.45, 0.42, e * 0.30, 0.22), (0.72, 0.17, e * 0.29, 0.17), (1.2, 0.14, e * 0.27, 0.13), (1.6, 0.13, e * 0.27, 0.14), (1.76, 0.10, e * 0.27, 0.09)], 9, 10)
        tube(k, m, L, [(-1.45, 0.30, e * 0.30, 0.16), (-1.15, 0.42, e * 0.36, 0.30), (-0.75, 0.30, e * 0.42, 0.21), (-0.55, 0.14, e * 0.44, 0.12)], 10, 8, 0.8)
        tube(k, m, L, [(-0.95, 0.10, e * 0.46, 0.11), (-0.5, 0.10, e * 0.48, 0.10), (-0.15, 0.09, e * 0.47, 0.10)], 8, 5)
    k.pipe(m, [L(-1.62, 0.3, 0.1), L(-1.6, 0.12, 0.4), L(-1.2, 0.1, 0.62), L(-0.8, 0.1, 0.62)], 0.05 * size, 6)
    t = 3.3 * size
    regal(k, m, lambda f, u, w: L(0.74 + (f + 0.075) * 3.3, 1.22 + (u - 0.735) * 3.3, w * 3.3), t, turn)


def coffin(k, mats, at, turn, tall, lift=0.0):
    """Someone's painted coffin, standing: gold face, striped blue headcloth, bands of colour down it."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda f, u, w: (at[0] + (f * c - w * s) * tall, at[1] + u * tall, at[2] + (f * s + w * c) * tall)  # noqa: E731
    ring = lambda u, a, b: [P(math.cos(TAU * i / 12) * a, u, math.sin(TAU * i / 12) * b) for i in range(12)]  # noqa: E731
    levels = [(0.0, 0.085, 0.13), (0.05, 0.09, 0.135), (0.10, 0.075, 0.115), (0.2, 0.075, 0.125), (0.3, 0.08, 0.14), (0.4, 0.085, 0.15), (0.5, 0.085, 0.16), (0.6, 0.09, 0.175), (0.7, 0.09, 0.185), (0.78, 0.085, 0.165), (0.83, 0.08, 0.125), (0.9, 0.085, 0.125), (0.96, 0.075, 0.105), (1.0, 0.035, 0.05)]
    order = (0, 1, 2, 1, 3, 1, 2, 0, 1, 0, 1, 1, 1)
    for i, m in enumerate(order):
        k.grid(mats[m], [ring(*levels[i]), ring(*levels[i + 1])], True, 60, False)
    k.ball(mats[0], 0.062 * tall, P(0.045, 0.895, 0), (0.8, 1.2, 0.95), 10, 8)
    for e in (-1, 1):
        k.pipe(mats[0], [P(0.075, 0.60, e * 0.15), P(0.10, 0.66, e * 0.02), P(0.10, 0.70, -e * 0.03)], 0.018 * tall, 5)


def dendur_hall():
    k = Kit()
    rnd = random.Random(1978)
    stone, plain, floor = mat("de_stone_indoor", 0xCDBFA4, 0.85), mat("de_plain_indoor", 0xC9BDA6, 0.9), mat("de_floor_indoor", 0x7F7C77, 0.2)
    slab, edge, bottom = mat("de_slab_floor_indoor", 0x979288, 0.25), mat("de_edge_marble_indoor", 0x7F7A72, 0.4), mat("de_bottom_indoor", 0x35383A, 0.8)
    temple, granite, black = mat("de_temple_relief_indoor", 0xC7A680, 0.95), mat("de_granite_hide_indoor", 0x8A5F52, 0.6), mat("de_black_marble_indoor", 0x2B2C2E, 0.35)
    glass, bar, water = mat("de_glass_glaze_indoor", 0xCFE0E4, 0.1), mat("de_bar_indoor", 0x4C4A46, 0.6), mat("de_water_pool_indoor", 0x1C2A2C, 0.05)
    scene, slate, dark = mat("de_scene_indoor", 0xFFFFFF, 0.9), mat("de_slate_indoor", 0x6F7C86, 0.95), mat("de_dark_indoor", 0x24211E, 0.9)
    lamp, white, bronze = mat("de_warm_lamp_indoor", 0xFFE7C2, 0.4), mat("de_white_indoor", 0xE3DBCB, 0.8), mat("de_bronze_indoor", 0x5A4730, 0.4)
    gold, blue, red, cream = mat("de_leaf_gold_indoor", 0xD2A03E, 0.35), mat("de_blue_paint_indoor", 0x2E6C8E, 0.7), mat("de_red_paint_indoor", 0x9C4430, 0.8), mat("de_cream_paint_indoor", 0xD9C391, 0.8)
    faience, pave = mat("de_faience_marble_indoor", 0x2FA3B8, 0.3), mat("de_paving", 0xA9A294, 0.9)

    def ground(m, x0, z0, x1, z1, v=0.0):
        k.poly(m, *[(x, y(v), z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])

    def chamber(x0, z0, x1, z1, high, m, holes, skirt=dark):
        """A room's four walls and its ceiling. holes: { side: ( from, to, how high ) }, the sides n, s ( z0, z1 ), w, e ( x0, x1 )."""
        for side, p, a, b in (("n", lambda s, v, d=0: (s, y(v), z0 + d), x0, x1), ("s", lambda s, v, d=0: (s, y(v), z1 - d), x0, x1), ("w", lambda s, v, d=0: (x0 + d, y(v), s), z0, z1), ("e", lambda s, v, d=0: (x1 - d, y(v), s), z0, z1)):
            h = holes.get(side)
            holed(k, m, p, a, b, 0, high, [h[:2]] if h else [], 0, h[2] if h else high)
            for c, d in ((a, h[0]), (h[1], b)) if h else ((a, b),):
                k.grid(skirt, [[p(q, v, e) for q in (c, d)] for v, e in ((0.0, 0.05), (0.34, 0.05), (0.36, 0.0))], angle=20)
        ground(plain, x0, z0, x1, z1, high)

    def spots(xs, zs, high):
        for x in xs:
            for z in zs:
                k.turned(bronze, [(0.13, y(high)), (0.13, y(high - 0.28)), (0.1, y(high - 0.3))], 8, (x, 0, z))
                k.turned(lamp, [(0.1, y(high - 0.29)), (0.0, y(high - 0.27))], 8, (x, 0, z))

    def case(x, z, w, d, h=2.3, kind=0):
        """Small old things on a lit shelf, between four thin bars."""
        k.box(dark, (w, 0.85, d), (x, y(0), z))
        k.box(white, (w - 0.08, 0.05, d - 0.08), (x, y(0.85), z))
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(bronze, (0.035, h - 0.85, 0.035), (x + a * (w / 2 - 0.02), y(0.85), z + b * (d / 2 - 0.02)))
        k.box(dark, (w, 0.12, d), (x, y(h), z))
        k.box(lamp, (w - 0.16, 0.02, d - 0.16), (x, y(h - 0.02), z))
        n = max(2, round(max(w, d) / 0.55))
        for i in range(n):
            t = (i + 0.5) / n - 0.5
            at = (x + (t * w if w > d else 0), z + (t * d if d >= w else 0))
            pick, tall = rnd.randrange(4), rnd.uniform(0.3, 0.8)
            m = rnd.choice((faience, gold, white, red, black, cream))
            if pick == 0:
                r = tall * 0.3
                k.turned(m, [(r * 0.5, y(0.9)), (r, y(0.9 + tall * 0.45)), (r * 0.8, y(0.9 + tall * 0.7)), (r * 0.35, y(0.9 + tall * 0.82)), (r * 0.5, y(0.9 + tall))], 10, (at[0], 0, at[1]))
            elif pick == 1:
                k.box(m, (0.12, tall * 0.7, 0.16), (at[0], y(0.9), at[1]), None, 0.8)
                k.ball(m, tall * 0.13, (at[0], y(0.9 + tall * 0.8), at[1]), (0.9, 1.2, 0.9), 7, 5)
            elif pick == 2:
                k.box(m, (0.3, tall * 0.4, 0.3), (at[0], y(0.9), at[1]), None, 0.75)
            else:
                k.turned(m, [(tall * 0.32, y(0.9)), (tall * 0.36, y(1.02)), (tall * 0.4, y(1.12)), (tall * 0.3, y(1.12))], 10, (at[0], 0, at[1]))

    # ================================================================ The way in from the great hall, and the first room: a nobleman's tomb, painted walls.
    for e in (-1, 1):
        k.poly(stone, *[(CX + e * 2.9, y(v), z) for z, v in ((-END, 0), (E1[0], 0), (E1[0], 5.0), (-END, 5.0))])
    ground(floor, CX - 2.9, E1[0] - 0.01, CX + 2.9, -END + 0.01)
    ground(plain, CX - 2.9, E1[0], CX + 2.9, -END, 5.0)
    ground(floor, EX0, E1[1], EX1, E1[0])
    chamber(EX0, E1[1], EX1, E1[0], TALL1, slate, {"s": (CX - 2.9, CX + 2.9, 5.0), "n": (CX - 2.9, CX + 2.9, 5.2)})
    spots((CX - 2.6, CX + 2.6), [mix(E1[0], E1[1], (i + 0.5) / 6) for i in range(6)], TALL1)
    # The tomb's front, limestone, its walls all narrow niches, a thin door in the middle.
    T = facing(EX0, -36.5, 1, 0)
    for e in (-1, 1):
        k.box(cream, (3.6, 4.9, 1.5), (e * 2.5, y(0), 0.75), T, 0.985)
        for i in range(5):
            s = e * (1.05 + 0.62 * i)
            k.box(white, (0.3, 4.1, 0.14), (s + e * 0.2, y(0.3), 1.52), T, 0.985)
    k.box(cream, (1.5, 1.7, 1.3), (0, y(3.2), 0.65), T)
    k.box(dark, (1.4, 3.2, 0.2), (0, y(0), 0.35), T)
    k.pipe(white, [T(-0.7, y(3.1), 1.3), T(0.7, y(3.1), 1.3)], 0.16, 8)
    k.box(cream, (8.9, 0.55, 1.7), (0, y(4.85), 0.8), T)
    # Painted walls, taken off other tombs: rows of people bringing things.
    for F, s0, s1 in ((facing(EX1, 0, -1, 0), 33.0, 59.0), (facing(EX0, 0, 1, 0), -59.0, -44.0)):
        k.grid(scene, [[F(s, y(v), 0.07) for s in (s0, s1)] for v in (1.0, 4.4)])
        for v in (0.86, 4.4):
            k.box(dark, (s1 - s0 + 0.2, 0.14, 0.16), ((s0 + s1) / 2, y(v), 0.06), F)
    for z in (-46.5, -51.0, -55.5):
        case(EX0 + 1.0, z, 0.8, 2.6)
    for z in (-36.0, -41.0, -46.0, -51.0, -56.0):
        case(EX1 - 0.95, z, 0.8, 2.6)
    for x, z, turn in ((EX0 + 0.9, -30.4, 0.0), (EX1 - 0.9, -30.4, math.pi), (EX0 + 0.9, -60.0, 0.0), (EX1 - 0.9, -60.0, math.pi)):
        k.box(dark, (0.9, 0.35, 1.3), (x, y(0), z))
        coffin(k, (gold, blue, cream, red), (x, y(0.35), z), turn, 2.1)

    # ================================================================ A gate like a temple's, and the kings' room.
    ground(floor, CX - 2.9, E2[0] - 0.01, CX + 2.9, E1[1] + 0.01)
    ground(plain, CX - 2.9, E2[0], CX + 2.9, E1[1], 5.2)
    for e in (-1, 1):
        k.poly(cream, *[(CX + e * 2.9, y(v), z) for z, v in ((E2[0], 0), (E1[1], 0), (E1[1], 5.2), (E2[0], 5.2))])
    G = facing(CX, E2[0], 0, -1)
    for e in (-1, 1):
        k.box(temple, (1.9, 5.3, 0.7), (e * 3.85, y(0), 0.35), G, 0.96)
    k.box(temple, (9.2, 1.0, 0.7), (0, y(5.2), 0.35), G)
    cavetto(k, temple, CX - 4.6, E2[0] - 0.7, CX + 4.6, E2[0] + 0.02, 6.2, 0.8, 0.4)
    ground(floor, WX0, E2[1], WX1, E2[0])
    chamber(WX0, E2[1], WX1, E2[0], TALL2, slate, {"s": (CX - 2.9, CX + 2.9, 5.2), "n": (CX - 3.2, CX + 3.2, 5.4)})
    spots((CX - 5.2, CX, CX + 5.2), [mix(E2[0], E2[1], (i + 0.5) / 6) for i in range(6)], TALL2)
    for e in (-1, 1):
        sphinx(k, granite, dark, (CX + e * 5.0, y(0), -70.5), math.pi / 2, 1.05)
        for i, z in enumerate((-78.0, -84.0, -90.0)):
            x = CX + e * 6.0
            m = (black, white, black)[i] if e < 0 else (white, black, granite)[i]
            k.box(dark, (1.9, 0.6, 1.5), (x, y(0), z))
            seated(k, m, (x + e * 0.1, y(0.6), z), 0.0 if e < 0 else math.pi, (2.9, 3.4, 2.7)[i], i == 1)
        papyrus(k, granite, CX + e * 5.0, -96.6, 0.0, 7.4, 0.62, 10)
        k.box(dark, (2.2, 0.62, 2.2), (CX + e * 5.0, y(7.4), -96.6))
        T = facing(WX0 if e < 0 else WX1, -81.0, -e, 0)
        for s in (-3.0, 3.0):                                       # (Slabs with their stories on, between them.)
            k.box(temple, (1.5, 3.3, 0.25), (s, y(0.9), 0.14), T)

    # ================================================================ The last room, on the way to the water.
    ground(floor, CX - 3.2, E3[0] - 0.01, CX + 3.2, E2[1] + 0.01)
    ground(plain, CX - 3.2, E3[0], CX + 3.2, E2[1], 5.4)
    for e in (-1, 1):
        k.poly(plain, *[(CX + e * 3.2, y(v), z) for z, v in ((E3[0], 0), (E2[1], 0), (E2[1], 5.4), (E3[0], 5.4))])
    ground(floor, LX0, E3[1], WX1, E3[0])
    chamber(LX0, E3[1], WX1, E3[0], TALL3, slate, {"s": (CX - 3.2, CX + 3.2, 5.4), "w": (DOOR0, DOOR1, 5.0)})
    spots([mix(LX0, WX1, (i + 0.5) / 6) for i in range(6)], (-106.0, -114.0), TALL3)
    F = facing(0, E3[1], 0, 1)
    k.grid(scene, [[F(s, y(v), 0.07) for s in (6.0, 32.0)] for v in (1.0, 4.4)])
    for v in (0.86, 4.4):
        k.box(dark, (26.2, 0.14, 0.16), (19.0, y(v), 0.06), F)
    for x in (-29.5, -24.5, -19.5, -8.0):
        case(x, E3[1] + 1.1, 2.8, 0.8)
    for x in (-30.5, -26.5, -22.5):
        k.box(dark, (1.3, 0.35, 0.9), (x, y(0), E3[0] - 0.8))
        coffin(k, (gold, blue, cream, red), (x, y(0.35), E3[0] - 0.8), -math.pi / 2, 2.1)
    ground(floor, TX1 - 0.01, DOOR0, LX0 + 0.01, DOOR1)
    ground(plain, TX1, DOOR0, LX0, DOOR1, 5.0)
    for z in (DOOR0, DOOR1):
        k.poly(stone, *[(x, y(v), z) for x, v in ((TX1, 0), (LX0, 0), (LX0, 5.0), (TX1, 5.0))])

    # ================================================================ The temple's hall: its floors, round the water and the platform.
    for box in ((TX0, SOUTH, TX1, TZ1), (TX0, TZ0, PX0, SOUTH), (PX0, SOUTH - 2.0, STEPS, SOUTH), (POOL, TZ0, TX1, SOUTH), (PX0, TZ0, POOL, PZ0)):
        ground(floor, *box)
    ground(slab, PX0, PZ0, PX1, PZ1, PLAT)
    # The platform's edge, a lip on it; steps up one end of its south side.
    lip = [(0.0, -DEEP), (0.0, PLAT - 0.16), (0.06, PLAT - 0.14), (0.06, PLAT), (-0.05, PLAT)]
    run(k, edge, [(STEPS, PZ1), (PX1, PZ1), (PX1, AXIS + 2.6)], lip, -1)
    run(k, edge, [(PX1, AXIS - 2.6), (PX1, PZ0), (PX0, PZ0), (PX0, PZ1)], lip, -1)
    n = 6
    for i in range(n):
        v, z = PLAT * (i + 1) / n, SOUTH - 2.0 - 0.5 * i
        k.poly(slab, *[(x, y(q), z) for x, q in ((PX0, v - PLAT / n), (STEPS, v - PLAT / n), (STEPS, v), (PX0, v))])
        ground(slab, PX0, z - 0.5, STEPS, z, v)
    for x in (PX0, STEPS):
        k.box(edge, (0.5, PLAT + DEEP + 0.12, 5.1), (x, y(-DEEP), SOUTH - 2.5))
    # The water: a stone lip that slopes down to it, the bottom, a slope up to the platform before the gate.
    run(k, edge, [(STEPS + 0.25, SOUTH), (POOL, SOUTH), (POOL, PZ0), (PX1, PZ0)], [(0.0, 0.0), (0.12, 0.05), (0.4, 0.05), (0.46, 0.0), (1.2, -DEEP)])
    ground(bottom, STEPS, PZ1, POOL, SOUTH, -DEEP)
    ground(bottom, PX1, PZ0, POOL, PZ1, -DEEP)
    ground(water, STEPS + 0.25, PZ1, POOL - 0.46, SOUTH - 0.46, -0.1)
    ground(water, PX1, PZ0 + 0.46, POOL - 0.46, PZ1, -0.1)
    k.poly(slab, *[(x, y(v), AXIS + z) for x, v, z in ((PX1 + 5.6, -DEEP, -2.6), (PX1 + 5.6, -DEEP, 2.6), (PX1 - 0.02, PLAT, 2.6), (PX1 - 0.02, PLAT, -2.6))])
    for e in (-1, 1):
        k.poly(edge, *[(x, y(v), AXIS + e * 2.6) for x, v in ((PX1 + 5.6, -DEEP), (PX1, -DEEP), (PX1, PLAT))])

    # Its walls of pale stone, the ceiling a grid of lit panes, the whole north side glass that leans in.
    holed(k, stone, lambda s, v: (TX1, y(v), s), -118.0, TZ1, 0, HIGH, [(DOOR0, DOOR1)], 0, 5.0)
    k.poly(stone, *[(TX1, y(v), z) for z, v in ((-118.0, 0), (-118.0, HIGH), (TZ0 + LEAN, HIGH), (TZ0, 0))])
    k.poly(stone, *[(TX0, y(v), z) for z, v in ((TZ1, 0), (TZ1, HIGH), (TZ0 + LEAN, HIGH), (TZ0, 0))])
    k.poly(stone, *[(x, y(v), TZ1) for x, v in ((TX0, 0), (TX1, 0), (TX1, HIGH), (TX0, HIGH))])
    ground(scene, TX0, TZ0 + LEAN - 0.4, TX1, TZ1, HIGH)
    lean = lambda x, v, d=0.0: (x, y(v), TZ0 + LEAN * v / HIGH + d)  # noqa: E731
    for x0, x1, v0 in ((TX0, OUT0 - 0.3, 0.3), (OUT0 - 0.3, OUT1 + 0.3, 5.3), (OUT1 + 0.3, TX1, 0.3)):
        k.poly(glass, lean(x0, v0), lean(x1, v0), lean(x1, HIGH), lean(x0, HIGH))
    for x0, x1 in ((TX0, OUT0 - 0.3), (OUT1 + 0.3, TX1)):
        k.box(edge, (x1 - x0, 0.36, 0.5), ((x0 + x1) / 2, y(-0.02), TZ0 + 0.1))
    bays = 24
    for i in range(bays + 1):
        x = mix(TX0, TX1, i / bays)
        v0 = 5.4 if OUT0 - 0.4 < x < OUT1 + 0.4 else 0.3
        k.pipe(bar, [lean(x, v0, 0.12), lean(x, HIGH, 0.12)], 0.13 if i % 3 == 0 else 0.055, 4, caps=False)
    for i in range(1, 8):
        v = i * 2.0
        for x0, x1 in (((TX0, OUT0 - 0.3), (OUT1 + 0.3, TX1)) if v < 5.2 else ((TX0, TX1),)):
            k.pipe(bar, [lean(x0, v, 0.1), lean(x1, v, 0.1)], 0.1 if i % 4 == 0 else 0.05, 4, caps=False)
    # The way out through it: a deep bronze doorway, then paving to the drive.
    for x in (OUT0 - 0.15, OUT1 + 0.15):
        k.box(bronze, (0.3, 5.3, 3.2), (x, y(0), TZ0 + 1.1))
    k.box(bronze, (OUT1 - OUT0 + 0.6, 0.36, 3.2), ((OUT0 + OUT1) / 2, y(5.0), TZ0 + 1.1))
    k.box(pave, (TX1 - TX0, 3.9, 0.3), ((TX0 + TX1) / 2, y(-3.92), TZ0 - 0.1))
    k.box(pave, (9.0, 1.6, 7.0), ((OUT0 + OUT1) / 2, y(-1.6), TZ0 - 3.5))

    # ================================================================ The gate, wide enough these days for a car.
    p0 = PLAT
    for e in (-1, 1):
        k.box(temple, (2.7, 5.3, 1.8), (GX, y(p0), AXIS + e * 2.75), None, 0.97)
    k.box(temple, (2.64, 1.05, 7.24), (GX, y(p0 + 5.3), AXIS))
    cavetto(k, temple, GX - 1.32, AXIS - 3.62, GX + 1.32, AXIS + 3.62, p0 + 6.35, 0.95, 0.42)
    for a in (-1, 1):
        sun_disc(k, temple, facing(GX + a * 1.5, AXIS, a, 0), p0 + 7.0, 6.2)

    # The temple: two columns between low walls in its front, everything on its walls cut into them.
    z0, z1, H = AXIS - THALF, AXIS + THALF, 5.2
    k.box(temple, (TFRONT - TBACK + 0.5, 0.35, THALF * 2 + 0.5), ((TFRONT + TBACK) / 2, y(p0), AXIS))
    b0 = p0 + 0.35
    batter = 0.16
    porch = TFRONT - 3.0
    for e in (-1, 1):
        k.grid(temple, [[(x + q, y(v), AXIS + e * (THALF - w)) for x, q in ((TBACK, w), (porch, 0.0), (TFRONT, -w))] for v, w in ((b0, 0.0), (b0 + H, batter))])
        k.poly(temple, *[(x, y(v), AXIS + e * (THALF - 0.9)) for x, v in ((porch, b0), (TFRONT, b0), (TFRONT, b0 + H), (porch, b0 + H))])
        k.poly(temple, *[(TFRONT - w, y(v), AXIS + e * q) for v, w, q in ((b0, 0, THALF), (b0 + H, batter, THALF - batter), (b0 + H, batter, THALF - 0.9), (b0, 0, THALF - 0.9))])
        # A low wall to the column, its top a row of snakes' heads.
        k.box(temple, (0.5, 2.3, 1.75), (TFRONT - 0.4, y(b0), AXIS + e * 2.25))
        k.box(temple, (0.62, 0.3, 1.8), (TFRONT - 0.4, y(b0 + 2.3), AXIS + e * 2.25), None, 1.1)
        papyrus(k, temple, TFRONT - 0.55, AXIS + e * 1.25, b0, b0 + H - 0.75, 0.44)
    k.grid(temple, [[(TBACK + w, y(v), z) for z in (z0 + w, z1 - w)] for v, w in ((b0, 0.0), (b0 + H, batter))])
    holed(k, temple, lambda s, v: (porch, y(v), AXIS + s), -THALF + 0.9, THALF - 0.9, b0, b0 + H, [(-0.75, 0.75)], b0, b0 + 3.4)
    k.box(dark, (0.1, 3.4, 1.5), (porch - 0.5, y(b0), AXIS))
    k.box(temple, (3.0, 0.75, THALF * 2 - 0.3), (TFRONT - 1.52, y(b0 + H - 0.75), AXIS))
    k.poly(temple, *[(x, y(b0 + H), z) for x, z in ((TBACK, z0), (TFRONT, z0), (TFRONT, z1), (TBACK, z1))])
    cavetto(k, temple, TBACK + batter, z0 + batter, TFRONT - batter, z1 - batter, b0 + H, 0.75, 0.4)
    sun_disc(k, temple, facing(TFRONT + 0.05, AXIS, 1, 0), b0 + H + 0.62, 5.4)

    # Dark goddesses along the water, on low blocks; benches.
    for x in (-57.5, -62.5, -67.5, -72.5):
        k.box(edge, (1.3, 0.4, 1.6), (x, y(p0), PZ1 - 1.4))
        seated(k, black, (x, y(p0 + 0.4), PZ1 - 1.5), math.pi / 2, 2.1)
    for e in (-1, 1):
        k.box(edge, (1.9, 0.5, 1.4), (PX1 - 1.6, y(p0), AXIS + e * 6.2))
        seated(k, black, (PX1 - 1.7, y(p0 + 0.5), AXIS + e * 6.2), 0.0, 2.6, True)
        sphinx(k, black, edge, (PX1 - 2.6, y(p0), AXIS + e * 11.0), 0.0, 0.7)
    for x in (-91.0, -73.0, -62.0):
        k.box(edge, (3.4, 0.45, 0.7), (x if x > -90 else -86.0, y(0), TZ1 - 1.0))
    return k.node("dendur-hall", 8.0, 0.42, 14, False, True)

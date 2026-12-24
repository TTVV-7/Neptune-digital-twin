"""Manhattan's best-known street corners for City Drive (new-york.py makes them): the Flatiron Building with the gilt clock across
Fifth Avenue from it, Jefferson Market's clock tower, Radio City's neon, the Custom House.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import entablature, y  # noqa: E402
from new_york_round import pierce  # noqa: E402
from paris import disc, facing, statue  # noqa: E402

g = GROUND


class Walls:
    """The walls right round a building: P( s, y, d ), s metres along them, d out from them, their corners mitred. `ring` runs as a
    wall's frame does (to the left of whoever's looking at it). `swell( s, y )`: how far they stand out there."""

    def __init__(self, ring, swell=None):
        self.ring, self.swell, n = ring, swell, len(ring)
        self.at = [0.0]
        for i in range(n):
            self.at.append(self.at[-1] + math.dist(ring[i], ring[(i + 1) % n]))
        self.long = self.at[-1]
        way = [((ring[(i + 1) % n][0] - ring[i][0]) / (self.at[i + 1] - self.at[i]), (ring[(i + 1) % n][1] - ring[i][1]) / (self.at[i + 1] - self.at[i])) for i in range(n)]
        self.out = []
        for i in range(n):
            a, b = way[i - 1], way[i]
            na, nb = (a[1], -a[0]), (b[1], -b[0])
            q = max(0.35, 1 + na[0] * nb[0] + na[1] * nb[1])
            self.out.append(((na[0] + nb[0]) / q, (na[1] + nb[1]) / q))

    def __call__(self, s, v, d=0.0):
        s %= self.long
        i = next(j for j in range(len(self.ring)) if s <= self.at[j + 1] + 1e-9)
        q, j = (s - self.at[i]) / (self.at[i + 1] - self.at[i]), (i + 1) % len(self.ring)
        d += self.swell(s, v) if self.swell else 0
        a, b, na, nb = self.ring[i], self.ring[j], self.out[i], self.out[j]
        return (mix(a[0] + na[0] * d, b[0] + nb[0] * d, q), v, mix(a[1] + na[1] * d, b[1] + nb[1] * d, q))

    def side(self, i, j=None):
        """From the ring's corner i to its corner j: where along the walls."""
        return self.at[i], self.at[(j if j is not None else i + 1)] if (j if j is not None else i + 1) else self.long

    def part(self, s0):
        return lambda s, v, d=0.0: self(s0 + s, v, d)


def course(k, m, W, stops, profile, angle=20):
    """A moulding round the walls, through every stop along them: its section [ ( d, y ) ] from the bottom up."""
    k.grid(m, [[W(s, v, d) for s in stops] for d, v in profile], True, angle)


def windows(k, stone, pane, bar, W, stops, v0, v1, frame=(0.17, 0.26, 0.12), deep=0.4, blind=()):
    """A row of windows, one between each stop and the next: the wall round each, its sides, the pane, the bar across it.
    frame: how much of the wall is at each side, under the pane and over it."""
    side, foot, head = frame
    for n, (a, b) in enumerate(zip(stops, stops[1:])):
        q = [(a, v0), (b, v0), (b, v1), (a, v1)]
        if n in blind:
            k.poly(stone, *[W(s, v, 0) for s, v in q])
            continue
        l, r, lo, hi = mix(a, b, side), mix(a, b, 1 - side), mix(v0, v1, foot), mix(v1, v0, head)
        h = [(l, lo), (r, lo), (r, hi), (l, hi)]
        verts = [W(s, v, 0) for s, v in q] + [W(s, v, 0) for s, v in h] + [W(s, v, -deep) for s, v in h]
        k.add(stone, verts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (5, 6, 10, 9), (6, 7, 11, 10), (7, 4, 8, 11)], 20)
        k.poly(pane, *verts[8:])
        if bar:
            c, t = mix(lo, hi, 0.52), 0.05
            k.poly(bar, W(l, c - t, 0.05 - deep), W(r, c - t, 0.05 - deep), W(r, c + t, 0.05 - deep), W(l, c + t, 0.05 - deep))


def spread(a, b, n):
    return [mix(a, b, i / n) for i in range(n + 1)]


def flatiron():
    # The Flatiron Building of 1902: twenty-one floors on a wedge between Broadway and Fifth Avenue, its prow a round barely two
    # metres across. Limestone for five floors, then pale terracotta worked all over, shallow bays swelling out of the long
    # sides, tall arches at the top, and a cornice standing out nearly two metres.
    k = Kit()
    stone, clay, trim = mat("fi_stone", 0xCDBFA0, 0.85), mat("fi_stone2", 0xDCCBA6, 0.85), mat("fi_carved", 0xE3D5B4, 0.82)
    pane, bar, dark, shop = mat("fi_pane", 0x39424A, 0.12, 0.6), mat("fi_bar", 0x6E6552, 0.7), mat("fi_metal", 0x2E3431, 0.55, 0.4), mat("fi_glow", 0xE9D9B0, 0.6, 0, 0xE9D2A0, 0.35)
    r, cx, cz, turn, F = 2.7, 40.9, 8.7, 66 * math.pi / 180, 3.95
    nose = [(cx + math.cos(a) * r, cz + math.sin(a) * r) for a in (mix(-turn, math.pi / 2, i / 10) for i in range(11))]
    # Round the walls: up Fifth Avenue to the prow, round it, down Broadway, and along 22nd Street.
    ring = [(-6.2, -14.9)] + nose + [(-16.2, 11.4), (-17.4, 10.6), (-17.6, 8.2), (-8.4, -14.0)]
    plain = Walls(ring)
    A = lambda q: plain.at[ring.index(q)]  # noqa: E731
    fifth, prow, broad, back = (0.0, A(nose[0])), (A(nose[0]), A(nose[-1])), (A(nose[-1]), A((-16.2, 11.4))), (A((-17.6, 8.2)), A((-8.4, -14.0)))
    n_broad, n_fifth, n_prow, n_back = 18, 17, 5, 8
    sb, sp, sf, sk = spread(*broad, n_broad), spread(*prow, n_prow), spread(*fifth, n_fifth), spread(*back, n_back)
    bays = [(sb, i) for i in (2, 7, 12)] + [(sf, i) for i in (2, 7, 12)]

    def swell(s, v):
        if not y(5 * F + 0.9) < v < y(17 * F - 0.6):
            return 0
        for stops, i in bays:
            a, b, c, d = stops[i:i + 4]
            if a < s < d:
                return 0.85 * min(1, (s - a) / (b - a), (d - s) / (d - c))
        return 0

    W = Walls(ring, swell)
    every = sorted({round(s % plain.long, 5) for s in sb + sp + sf + sk + plain.at[:-1]})
    runs = ((sb, ()), (sp, (1, 3)), (sf, ()), (sk, ()))
    # What's between the long sides and 22nd Street: its two cut corners, plain.
    for a, b in ((sb[-1], sk[0]), (sk[-1], plain.long)):
        mid = [s for s in plain.at if a + 1e-6 < s < b - 1e-6]
        for p, q in zip([a] + mid, mid + [b]):
            k.poly(clay, W(p, y(0), 0), W(q, y(0), 0), W(q, y(21 * F), 0), W(p, y(21 * F), 0))
    for stops, blind in runs:
        # The shops, their lit windows between stone piers; then four floors of limestone.
        pairs = stops[::2] + ([stops[-1]] if len(stops) % 2 == 0 else [])
        if stops is sp:
            pairs = stops
        windows(k, stone, shop, dark, W, pairs, y(0), y(F + 0.3), (0.13, 0.12, 0.14), 0.7, blind)
        for i in range(1, 5):
            windows(k, stone, pane, bar, W, stops, y(i * F + 0.3 * (i < 2)), y(i * F + F), (0.19, 0.24, 0.13), 0.55, blind)
        for i in range(5, 17):
            windows(k, clay, pane, bar, W, stops, y(i * F + (1.0 if i == 5 else 0)), y(i * F + F - (0.65 if i == 16 else 0)), (0.2, 0.25 if i > 5 else 0.12, 0.14), 0.4, blind)
        # Over the last of them, the tall arches, two windows wide and two floors high, and small windows over those.
        for a, b in zip(pairs, pairs[1:]):
            half, mid = (b - a) * (0.36 if b - a > 2.2 else 0.3), (a + b) / 2
            k.arch(clay, W, a, b, y(17 * F + 0.5), y(20 * F - 0.4), mid, half, y(20 * F - 1.0) - half, y(17 * F + 1.3), 0.7, 8, (0.28, 0.16), pane)
            if b - a > 2.2:
                for s in (mid - 0.09, ):
                    k.poly(trim, W(s, y(17 * F + 1.3), -0.62), W(s + 0.18, y(17 * F + 1.3), -0.62), W(s + 0.18, y(20 * F - 1.1), -0.62), W(s, y(20 * F - 1.1), -0.62))
                k.poly(trim, W(mid - half, y(18.6 * F), -0.6), W(mid + half, y(18.6 * F), -0.6), W(mid + half, y(18.6 * F + 0.7), -0.6), W(mid - half, y(18.6 * F + 0.7), -0.6))
            # A pier between each and the next, with a worked head.
            k.box(trim, (0.55, 2.6 * F - 1.0, 0.3), (a, y(17 * F + 0.5), 0.1), W)
            k.box(trim, (0.8, 0.7, 0.5), (a, y(19.6 * F - 0.6), 0.15), W)
        windows(k, clay, pane, None, W, stops, y(20 * F - 0.4), y(20.75 * F), (0.24, 0.3, 0.2), 0.4, blind)
    # Bands right round: over the shops, over the limestone with its round wreaths, under the arches.
    course(k, trim, W, every, [(0, y(F + 0.1)), (0.18, y(F + 0.18)), (0.3, y(F + 0.5)), (0.55, y(F + 0.62)), (0.55, y(F + 0.78)), (0, y(F + 0.86))])
    course(k, trim, W, every, [(0, y(4 * F - 0.12)), (0.25, y(4 * F)), (0.25, y(4 * F + 0.16)), (0, y(4 * F + 0.2))])
    course(k, trim, W, every, [(0, y(5 * F - 0.15)), (0.3, y(5 * F)), (0.3, y(5 * F + 0.55)), (0.75, y(5 * F + 0.72)), (0.75, y(5 * F + 0.92)), (0, y(5 * F + 1.0))])
    course(k, trim, W, every, [(0, y(17 * F - 0.75)), (0.3, y(17 * F - 0.6)), (0.35, y(17 * F - 0.1)), (0.95, y(17 * F + 0.12)), (0.95, y(17 * F + 0.38)), (0, y(17 * F + 0.5))])
    course(k, trim, W, every, [(0, y(20 * F - 0.55)), (0.22, y(20 * F - 0.45)), (0.22, y(20 * F - 0.28)), (0, y(20 * F - 0.22))])
    # The cornice: a carved band, blocks under a shelf that stands far out, and the parapet over it.
    top = 20.75 * F
    course(k, trim, W, every, [(0, y(top - 0.2)), (0.25, y(top)), (0.3, y(top + 0.7)), (0.5, y(top + 0.8)), (0.5, y(top + 1.35)), (1.75, y(top + 1.5)), (1.8, y(top + 1.95)), (2.05, y(top + 2.25)), (2.05, y(top + 2.4)), (0.2, y(top + 2.5))])
    course(k, trim, W, every, [(0.2, y(top + 2.4)), (0.35, y(top + 2.55)), (0.35, y(top + 2.8)), (0.1, y(top + 2.85)), (0.1, y(top + 3.7)), (0.35, y(top + 3.75)), (0.35, y(top + 4.0)), (-0.6, y(top + 4.0)), (-0.6, y(top + 2.4))])
    for stops, step in ((sb, 1.55), (sp, 1.2), (sf, 1.55), (sk, 1.55)):
        n = round((stops[-1] - stops[0]) / step)
        for i in range(n + 1):
            s = mix(stops[0], stops[-1], i / n)
            k.box(trim, (0.42, 0.5, 1.15), (s, y(top + 0.95), 1.05), W)
            if i % 3 == 0:
                k.box(trim, (0.5, 1.2, 0.5), (s, y(top + 2.8), 0.1), W)
    # Round wreaths in the band under the fifth floor, a lamp in each; faces between the top windows.
    for stops in (sb, sp, sf, sk):
        for i, s in enumerate(stops[1:-1]):
            F2 = W.part(s)
            k.grid(trim, [disc(lambda a, v, d: F2(a, v, d), q, d, 0, y(4.62 * F), 8) for q, d in ((0.5, 0.0), (0.46, 0.18), (0.3, 0.2), (0.24, 0.02))], True, 40)
    # The roof, its two sheds, and at the very prow a carved group round a shield.
    k.poly(dark, *[W(s, y(top + 2.5), -0.4) for s in every])
    for size, at in (((9, 3.4, 6), (-6, 0)), ((14, 2.6, 5), (8, 3.5))):
        k.box(stone, size, (at[0], y(top + 2.4), at[1]))
    F3 = facing(cx + 1.6, cz - 0.2, 0.96, 0.05)
    k.box(trim, (2.0, 0.5, 1.4), (0, y(top + 3.9), -0.3), F3)
    k.relief(trim, F3, -0.6, 0.6, y(top + 4.3), y(top + 5.7), 8, 8, lambda s, v: 0.45 * max(0, 1 - (s / 0.62) ** 2 - ((v - y(top + 5.0)) / 0.72) ** 2) ** 0.5)
    for e in (-1, 1):
        x0, _, z0 = F3(e * 0.95, 0, -0.1)
        statue(k, trim, (x0, y(top + 4.3), z0), 1.9, math.atan2(F3.n[1], F3.n[0]))
    # At the prow's foot, the little glass and iron shop added in front of it.
    x0, x1 = cx + 1.2, cx + 6.4
    for e in (-1, 1):
        for i in range(4):
            a, b = mix(x0, x1, i / 4), mix(x0, x1, (i + 1) / 4)
            z = lambda q: cz - 0.6 + e * mix(2.9, 1.5, (q - x0) / (x1 - x0))  # noqa: E731
            k.poly(shop, (a, y(0.5), z(a)), (b, y(0.5), z(b)), (b, y(3.3), z(b)), (a, y(3.3), z(a)))
            k.box(dark, (0.12, 3.6, 0.14), (b, y(0), z(b)))
    k.poly(shop, (x1, y(0.5), cz - 2.1), (x1, y(0.5), cz + 0.9), (x1, y(3.3), cz + 0.9), (x1, y(3.3), cz - 2.1))
    for v0, v1, o in ((0, 0.5, 0.05), (3.3, 3.75, 0.2)):
        cap = [(x0, cz - 3.5 - o), (x1 + o, cz - 2.1 - o), (x1 + o, cz + 0.9 + o), (x0, cz + 2.3 + o)]
        k.grid(dark, [[(a, y(v), b) for a, b in cap] for v in (v0, v1)], angle=20)
        k.poly(dark, *[(a, y(v1), b) for a, b in cap])
    return k.node("flatiron", 9.0, 0.5, 14, broad=True)


def fifth_avenue_clock():
    # The cast-iron clock of 1909 on the sidewalk across from the Flatiron: a fluted gilt column on a square foot, two faces in a
    # wreath of leaves.
    k = Kit()
    gilt, face, ink = mat("fc_gilt", 0xA98848, 0.45, 0.35), mat("fc_face", 0xF3EEDC, 0.5, 0, 0xF3EEDC, 0.25), mat("fc_ink", 0x25221C, 0.6)
    k.box(gilt, (1.0, 0.25, 1.0), (0, g, 0))
    k.box(gilt, (0.84, 0.95, 0.84), (0, g + 0.25, 0), taper=0.92)
    k.box(gilt, (0.95, 0.12, 0.95), (0, g + 1.2, 0))
    n = 24
    k.grid(gilt, [[(math.cos(TAU * j / n) * q * (1 if j % 2 else 0.9), g + v, math.sin(TAU * j / n) * q * (1 if j % 2 else 0.9)) for j in range(n)] for q, v in ((0.36, 1.32), (0.3, 1.5), (0.27, 1.7), (0.21, 4.1))], True, 25)
    k.turned(gilt, [(0.21, 4.05 + g), (0.3, 4.15 + g), (0.24, 4.25 + g), (0.42, 4.55 + g), (0.44, 4.65 + g), (0.12, 4.75 + g)], 12, angle=50)
    c = g + 5.55
    for e in (-1, 1):
        F = facing(0, 0, 0, e)
        k.grid(gilt, [disc(F, q, d, 0, c, 24) for q, d in ((0.98, 0.0), (0.98, 0.16), (0.88, 0.26), (0.76, 0.24), (0.74, 0.16))], True, 40)
        k.poly(face, *disc(F, 0.75, 0.17, 0, c, 24))
        for i in range(12):
            a = TAU * i / 12
            P = lambda s, v, d: F(math.cos(a) * v + math.sin(a) * s, c + math.sin(a) * v - math.cos(a) * s, d)  # noqa: E731,B023
            k.poly(ink, P(-0.03, 0.55, 0.18), P(0.03, 0.55, 0.18), P(0.03, 0.7, 0.18), P(-0.03, 0.7, 0.18))
        for a, l, w in ((0.62, 0.42, 0.045), (2.35, 0.62, 0.03)):
            k.poly(ink, *[F(math.cos(a) * u - math.sin(a) * v, c + math.sin(a) * u + math.cos(a) * v, 0.19) for u, v in ((-0.1, -w), (l, -w * 0.4), (l, w * 0.4), (-0.1, w))])
        for i in range(16):
            a = TAU * (i + 0.5) / 16
            k.ball(gilt, 0.13, F(math.cos(a) * 0.95, c + math.sin(a) * 0.95, 0.14), (1, 1, 0.8), 5, 4)
    k.turned(gilt, [(0.05, c + 0.95), (0.22, c + 1.0), (0.12, c + 1.15), (0.17, c + 1.3), (0.02, c + 1.55)], 8, angle=60)
    return k.node("fifth-avenue-clock", 1.5, 0.6, 12)


def jefferson_market():
    # Jefferson Market's courthouse of 1877, a library now: red brick banded with pale stone, steep slate roofs, gables, pinnacles,
    # and on the corner of 10th Street a round tower with a gallery, a clock on every side and a pointed roof 52 m up.
    k = Kit()
    brick, stone, slate, copper = mat("jm_brick", 0x9C4A38, 0.9), mat("jm_trim", 0xC9B896, 0.85), mat("jm_slate", 0x59606A, 0.75), mat("jm_copper", 0x7FAE98, 0.7)
    pane, face, ink, iron = mat("jm_pane", 0x2C333A, 0.12, 0.6), mat("jm_face", 0xF4EFDF, 0.5, 0, 0xF4EFDF, 0.35), mat("jm_ink", 0x23211E, 0.6), mat("jm_iron", 0x2B2B2A, 0.6, 0.3)
    hall = [(16.4, 8.7), (-18, 8.7), (-18, 4.2), (-13.5, 4.1), (-13.5, -3.1), (-10.6, -7.3), (-6, -7.3), (-2.3, -11.8), (3, -11.8), (7.4, -7.6), (11.3, -12.3), (20.0, -0.8)]
    front = facing(0, 8.7, 0, 1)        # ( s runs downtown, toward -x )
    EAVE = 14.2

    def bands(F, a, b, levels, d=0.0):
        for v, h in levels:
            k.cornice(stone, F, a, b, [(d, y(v)), (d + 0.07, y(v)), (d + 0.07, y(v + h)), (d, y(v + h))], False)

    def point(m, F, s0, s1, v0, v1, mid, half, foot, spring, glass=pane, trim=None, thick=0.45, d=0.0, split=0):
        """A stretch of wall with a pointed window in it, its stone round it, and stone bars splitting it."""
        pierce(k, m, F, s0, s1, y(v0), y(v1), mid, half, y(foot), y(spring), "gothic", thick, glass, 8, trim, d)
        for i in range(1, split):
            s = mix(mid - half, mid + half, i / split)
            k.box(stone, (0.16, spring - foot + half * 0.9, 0.14), (s, y(foot), d - thick + 0.12), F)
        if split:
            k.box(stone, (half * 2, 0.18, 0.12), (mid, y(spring - 0.05), d - thick + 0.12), F)

    STRIPES = [(0.0, 1.0), (3.1, 0.22), (6.3, 0.6), (8.1, 0.2), (11.6, 0.24), (13.6, 0.62)]
    # Sixth Avenue: the corner pavilion downtown, two windows under a slate roof, the great gable, the porch.
    P = facing(0, 8.95, 0, 1)
    for mid, half, foot, spring, v0, v1 in ((14.3, 1.25, 1.6, 4.0, 0, 6.5),):
        point(brick, P, 10.6, 18.2, v0, v1, mid, half, foot, spring, trim=(stone, 0.34, 0.12), split=2)
    for s0, s1, mid in ((10.6, 14.4, 12.7), (14.4, 18.2, 16.1)):
        point(brick, P, s0, s1, 6.5, 11.4, mid, 0.62, 7.4, 9.6, trim=(stone, 0.26, 0.1))
        point(brick, P, s0, s1, 11.4, 15.8, mid, 0.55, 12.2, 13.6, trim=(stone, 0.22, 0.08))
    for a, b in (((-10.6, 8.95), (-10.6, 1.0)), ((-18.2, 1.0), (-18.2, 8.95))):
        k.poly(brick, (a[0], y(0), a[1]), (b[0], y(0), b[1]), (b[0], y(15.8), b[1]), (a[0], y(15.8), a[1]))
    box4 = [(-10.6, 8.95), (-18.2, 8.95), (-18.2, 1.0), (-10.6, 1.0)]
    k.band(stone, box4, [(0, y(15.3)), (0.3, y(15.5)), (0.42, y(16.0)), (0, y(16.1))])
    for v, h in STRIPES[:-1]:
        k.band(stone, box4, [(0, y(v)), (0.07, y(v)), (0.07, y(v + h)), (0, y(v + h))])
    cx, cz = -14.4, 4.97
    k.grid(slate, [[(cx + sx * 4.2 * q, y(v), cz + sz * 4.4 * q) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for q, v in ((1, 16.0), (0.55, 20.0), (0.02, 25.2))], True, 20)
    k.pipe(iron, [(cx, y(25.0), cz), (cx, y(27.2), cz)], [0.09, 0.02], 5)
    # The two windows, and the stone dormer over them.
    for s0, s1, mid in ((3.2, 6.9, 5.1), (6.9, 10.6, 8.7)):
        point(brick, front, s0, s1, 0, 6.5, mid, 1.1, 1.3, 3.8, trim=(stone, 0.32, 0.12), split=2)
        point(brick, front, s0, s1, 6.5, EAVE, mid, 0.95, 7.6, 11.0, trim=(stone, 0.28, 0.1), split=2)
    bands(front, 3.2, 10.6, STRIPES)
    D = facing(-6.9, 8.8, 0, 1)
    point(stone, D, -1.7, 1.7, EAVE, EAVE + 3.4, 0, 0.72, EAVE + 0.8, EAVE + 2.1, split=2, thick=0.3)
    k.poly(stone, D(-2.0, y(EAVE + 3.4)), D(2.0, y(EAVE + 3.4)), D(0, y(EAVE + 6.0)))
    for e in (-1, 1):
        k.poly(slate, D(e * 2.1, y(EAVE + 3.3), 0.2), D(0, y(EAVE + 6.1), 0.2), D(0, y(EAVE + 6.1), -4), D(e * 2.1, y(EAVE + 3.3), -4))
        k.poly(stone, D(e * 1.7, y(EAVE), 0), D(e * 1.7, y(EAVE + 3.4), 0), D(e * 1.7, y(EAVE + 3.4), -3), D(e * 1.7, y(EAVE), -3))
    # The great gable: two broad pointed windows, four arches in a row, a carved stone triangle.
    G = facing(3.0, 9.1, 0, 1)
    for e in (-1, 1):
        point(brick, G, *sorted((0, e * 6.0)), 0, 7.0, e * 2.75, 1.85, 0.9, 3.1, trim=(stone, 0.5, 0.18), split=3, thick=0.6)
    for i in range(4):
        point(brick, G, -6 + i * 3, -3 + i * 3, 7.0, 13.0, -4.5 + i * 3, 0.85, 8.0, 10.6, trim=(stone, 0.32, 0.12), split=2)
    bands(G, -6, 6, [(0.0, 0.8), (6.5, 0.7), (7.7, 0.3), (12.6, 0.7)])
    k.poly(stone, G(-6, y(13.0)), G(6, y(13.0)), G(6, y(14.6)), G(0, y(23.6)), G(-6, y(14.6)))
    for i in range(3):
        point(stone, G, -1.5 + i, -0.5 + i, 13.4, 16.2, -1 + i, 0.34, 13.9, 15.2, thick=0.3, d=0.12)
    k.grid(stone, [disc(G, q, d, 0, y(18.6), 20) for q, d in ((1.35, 0), (1.35, 0.26), (1.05, 0.26), (0.95, 0.06))], True, 30)
    k.relief(stone, G, -0.7, 0.7, y(17.9), y(19.3), 7, 7, lambda s, v: 0.4 * max(0, 1 - (s / 0.7) ** 2 - ((v - y(18.6)) / 0.75) ** 2) ** 0.5)
    for i in range(5):
        for e in (-1, 1):
            q = (i + 0.5) / 5
            k.box(brick, (0.7, 0.7, 0.12), (e * mix(4.6, 1.9, q), y(mix(14.2, 18.4, q)), 0.02), G)
    for e in (-1, 1):
        # Its sloping edge, a stone coping, and the roof behind.
        k.add(stone, [G(e * 6.3, y(14.3), 0.3), G(e * 6.3, y(15.0), 0.3), G(0, y(24.5), 0.3), G(0, y(23.6), 0.3), G(e * 6.3, y(14.3), -0.5), G(e * 6.3, y(15.0), -0.5), G(0, y(24.5), -0.5), G(0, y(23.6), -0.5)], [(0, 1, 2, 3), (4, 5, 6, 7), (1, 2, 6, 5), (0, 3, 7, 4)], 20)
        k.poly(slate, G(e * 6, y(14.4), -0.4), G(0, y(23.5), -0.4), G(0, y(23.5), -8), G(e * 6, y(14.4), -8))
        k.poly(brick, G(e * 6, y(0), 0), G(e * 6, y(14.6), 0), G(e * 6, y(14.6), -1), G(e * 6, y(0), -1))
        # A pinnacle on either side: an eight-sided stone shaft with a tall cap.
        x, _, z = G(e * 6.4, 0, 0.1)
        k.turned(stone, [(0.85, y(0)), (0.85, y(7)), (0.7, y(7.3)), (0.7, y(17.0)), (0.95, y(17.3)), (0.95, y(17.7)), (0.62, y(17.8)), (0.05, y(22.6))], 8, (x, 0, z), angle=20)
        k.pipe(iron, [(x, y(22.4), z), (x, y(24.0), z)], [0.07, 0.02], 4)
    k.pipe(stone, [G(0, y(24.2), -0.1), G(0, y(26.2), -0.1)], [0.22, 0.04], 6)
    k.box(stone, (0.9, 0.2, 0.2), (0, y(25.1), -0.1), G)
    # The porch by the tower: a deep pointed doorway in a stone gable, a window over it.
    E = facing(12.4, 9.3, 0, 1)
    point(stone, E, -2.9, 2.9, 0, 6.2, 0, 1.5, 0.5, 3.0, mat("jm_door", 0x4A3022, 0.8), (stone, 0.4, 0.25), 1.2)
    k.poly(stone, E(-2.9, y(6.2)), E(2.9, y(6.2)), E(0, y(9.2)))
    k.grid(stone, [disc(E, q, d, 0, y(6.9), 14) for q, d in ((0.7, 0), (0.66, 0.16), (0.45, 0.16), (0.4, 0.02))], True, 30)
    for e in (-1, 1):
        k.poly(slate, E(e * 3.1, y(6.1), 0.2), E(0, y(9.4), 0.2), E(0, y(9.4), -1.5), E(e * 3.1, y(6.1), -1.5))
        k.poly(stone, E(e * 2.9, y(0), 0), E(e * 2.9, y(6.2), 0), E(e * 2.9, y(6.2), -1), E(e * 2.9, y(0), -1))
    for i in range(3):
        k.box(stone, (4.4 + i * 0.7, 0.17, 0.4), (0, g + 0.34 - i * 0.17 - 0.0, 0.3 + i * 0.36), E)
    point(brick, front, -16.4, -9.0, 5.5, EAVE, -12.4, 1.0, 9.4, 11.2, trim=(stone, 0.3, 0.12), split=2)
    bands(front, -16.4, -9.0, STRIPES[2:])
    # The garden's side and 10th Street's: plain banded walls with pointed windows.
    ring = hall[2:] + [(16.4, 8.7)]
    for a, b in zip(ring, ring[1:]):
        l = math.dist(a, b)
        if l < 1.2 or a == (20.0, -0.8):
            continue
        t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        F = Frame((a[0], 0, a[1]), t, (t[1], -t[0]))
        n = max(1, round(l / 4.2))
        for i in range(n):
            s0, s1 = l * i / n, l * (i + 1) / n
            point(brick, F, s0, s1, 0, 6.5, (s0 + s1) / 2, min(1.1, (s1 - s0) * 0.26), 1.5, 3.8, trim=(stone, 0.28, 0.1))
            point(brick, F, s0, s1, 6.5, EAVE, (s0 + s1) / 2, min(1.0, (s1 - s0) * 0.24), 7.8, 11.0, trim=(stone, 0.28, 0.1))
        bands(F, 0, l, STRIPES)
    # The main roof, its ridge along the avenue; the wing over 10th Street, with a gable to it; the garden side's five-sided end.
    for e, z in ((1, 8.8), (-1, -3.6)):
        k.poly(slate, (-13.6, y(EAVE), z), (18.6, y(EAVE), z), (15.6, y(22.4), 2.6), (-11, y(22.4), 2.6))
    k.poly(slate, (18.6, y(EAVE), 8.8), (18.6, y(EAVE), -3.6), (15.6, y(22.4), 2.6))
    k.poly(slate, (-13.6, y(EAVE), 8.8), (-13.6, y(EAVE), -3.6), (-11, y(22.4), 2.6))
    apse = [(-10.8, -7.5), (-6, -7.5), (-2.3, -12), (3, -12), (7.6, -7.8)]
    for a, b in zip([(-13.6, -3.4)] + apse, apse + [(9, -3)]):
        k.poly(slate, (a[0], y(EAVE), a[1]), (b[0], y(EAVE), b[1]), (0.4, y(21.0), -2.4))
    T = Frame((15.8, 0, -6.4), (0.6, 0.8), (0.8, -0.6))
    l = 6.6
    k.poly(stone, T(-l, y(EAVE)), T(l, y(EAVE)), T(0, y(EAVE + 8.4)))
    for e in (-1, 1):
        k.poly(slate, T(e * (l + 0.3), y(EAVE - 0.2), 0.3), T(0, y(EAVE + 8.7), 0.3), T(0, y(EAVE + 8.7), -13), T(e * (l + 0.3), y(EAVE - 0.2), -13))
    k.grid(pane, [disc(T, q, 0.08, 0, y(EAVE + 2.8), 18) for q in (0.01, 1.3)], True, 30)
    k.grid(stone, [disc(T, q, d, 0, y(EAVE + 2.8), 18) for q, d in ((1.75, 0), (1.7, 0.2), (1.35, 0.2), (1.3, 0.05))], True, 30)
    # Red chimneys in a row, and the green copper flèche on the ridge.
    for i in range(3):
        k.turned(brick, [(0.62, y(15)), (0.62, y(24.6)), (0.8, y(24.9)), (0.8, y(25.6)), (0.5, y(25.7))], 8, (-6.6 + i * 1.45, 0, -1.2), angle=20)
    fx, fz = 0.6, 1.2
    k.turned(slate, [(1.4, y(20.5)), (1.25, y(23.5))], 8, (fx, 0, fz), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(copper, [(fx + math.cos(a) * 1.15, y(23.4), fz + math.sin(a) * 1.15), (fx + math.cos(a) * 1.05, y(26.4), fz + math.sin(a) * 1.05)], 0.1, 4)
    k.turned(copper, [(1.3, y(23.4)), (1.3, y(23.7)), (1.1, y(23.8))], 8, (fx, 0, fz), angle=20)
    k.turned(copper, [(1.35, y(26.3)), (1.35, y(26.6)), (0.95, y(27.2)), (0.5, y(29.6)), (0.04, y(33.0))], 8, (fx, 0, fz), angle=20)
    # The tower: a round banded shaft with slits climbing round it, a gallery on corbels, then the clock's storey.
    X, Z, R = 20.3, 4.8, 4.35
    k.turned(brick, [(R + 0.35, y(0)), (R + 0.2, y(6)), (R, y(8)), (R - 0.15, y(27.2))], 32, (X, 0, Z), angle=40)
    k.turned(stone, [(R + 0.75, y(-0.4)), (R + 0.75, y(0.9)), (R + 0.35, y(1.3))], 32, (X, 0, Z), angle=40)
    for v, h in ((3.1, 0.25), (6.3, 0.6), (8.4, 0.22), (10.6, 0.22), (12.8, 0.22), (13.8, 0.55), (16.6, 0.22), (18.8, 0.22), (21.0, 0.5), (23.4, 0.22), (25.4, 0.22)):
        q = R + 0.2 if v < 7 else R - 0.0
        k.turned(stone, [(q - 0.1, y(v)), (q + 0.12, y(v)), (q + 0.12, y(v + h)), (q - 0.1, y(v + h))], 32, (X, 0, Z), angle=20)
    for i, (turn, v) in enumerate(((0.35, 2.0), (1.15, 2.0), (-0.45, 2.0), (0.0, 9.2), (0.8, 10.8), (1.6, 14.8), (0.4, 17.2), (1.2, 19.4), (0.0, 21.8), (0.8, 23.6), (1.9, 23.6), (-0.8, 14.8), (-0.8, 21.8))):
        a = turn * 1.0
        F = Frame((X + math.cos(a) * (R + 0.12), 0, Z + math.sin(a) * (R + 0.12)), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        half, tall = (0.62, 2.7) if v < 3 else (0.36, 1.6)
        top = [(-half, tall - half * 1.3), (0, tall), (half, tall - half * 1.3)]
        k.poly(pane, F(-half, y(v), 0.22), F(half, y(v), 0.22), *[F(s, y(v + q), 0.22) for s, q in top[::-1]])
        w = 0.24
        out = [(-half - w, 0), (-half - w, tall - half * 1.3 + 0.1), (0, tall + 0.42), (half + w, tall - half * 1.3 + 0.1), (half + w, 0)]
        inn = [(-half, 0), *top, (half, 0)]
        k.grid(stone, [[F(s, y(v + q), d) for s, q in run] for run, d in ((out, -0.2), (out, 0.3), (inn, 0.3), (inn, 0.1))], angle=20)
    k.turned(stone, [(R - 0.1, y(26.4)), (R + 0.25, y(26.8)), (R + 0.35, y(27.4)), (R + 1.0, y(28.0)), (R + 1.0, y(28.4)), (R - 0.6, y(28.4))], 32, (X, 0, Z), angle=30)
    for i in range(24):
        a = TAU * i / 24
        F = Frame((X + math.cos(a) * R, 0, Z + math.sin(a) * R), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        k.box(stone, (0.34, 0.9, 0.9), (0, y(27.1), 0.35), F, 0.9)
        k.box(iron, (0.07, 1.05, 0.07), (0, y(28.4), 0.86), F)
        k.box(iron, (0.05, 1.0, 0.05), (0.62, y(28.4), 0.8), F)
    k.turned(iron, [(R + 0.82, y(29.4)), (R + 0.92, y(29.4)), (R + 0.92, y(29.5)), (R + 0.82, y(29.5))], 32, (X, 0, Z), angle=20)
    H, C = 3.35, 33.9
    for ax, az in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(X + ax * H, Z + az * H, ax, az)
        k.poly(brick, F(-H, y(28.4)), F(H, y(28.4)), F(H, y(37.0)), F(-H, y(37.0)))
        for v, h in ((28.4, 0.8), (30.4, 0.5), (36.6, 0.7)):
            k.box(stone, (H * 2 + 0.2, h, 0.25), (0, y(v), 0.0), F)
        k.box(stone, (4.9, 4.9, 0.2), (0, y(C - 2.45), 0.02), F)
        k.grid(stone, [disc(F, q, d, 0, y(C), 24) for q, d in ((2.2, 0.1), (2.15, 0.42), (1.85, 0.42), (1.75, 0.2))], True, 30)
        k.poly(face, *disc(F, 1.8, 0.22, 0, y(C), 24))
        for i in range(12):
            a = TAU * i / 12
            Q = lambda s, v: F(math.cos(a) * v + math.sin(a) * s, y(C) + math.sin(a) * v - math.cos(a) * s, 0.25)  # noqa: E731,B023
            k.poly(ink, Q(-0.07, 1.3), Q(0.07, 1.3), Q(0.07, 1.68), Q(-0.07, 1.68))
        for a, l, w in ((2.2, 1.0, 0.1), (0.9, 1.5, 0.07)):
            k.poly(ink, *[F(math.cos(a) * u - math.sin(a) * v, y(C) + math.sin(a) * u + math.cos(a) * v, 0.27) for u, v in ((-0.25, -w), (l, -w * 0.4), (l, w * 0.4), (-0.25, w))])
        # Over the clock an open belfry of three arches, then a small stone gable against the roof.
        for i in range(3):
            point(stone, F, -2.4 + i * 1.6, -0.8 + i * 1.6, 37.2, 40.0, -1.6 + i * 1.6, 0.52, 37.5, 38.7, ink, thick=0.4)
        k.poly(stone, F(-2.4, y(40.0)), F(2.4, y(40.0)), F(0, y(43.0)))
        for e in (-1, 1):
            k.poly(slate, F(e * 2.55, y(39.9), 0.15), F(0, y(43.2), 0.15), F(0, y(43.2), -3), F(e * 2.55, y(39.9), -3))
            x, _, z = F(e * H, 0, 0)
        k.turned(stone, [(0.62, y(27.9)), (0.62, y(38.8)), (0.8, y(39.0)), (0.8, y(39.4)), (0.5, y(39.5)), (0.03, y(42.2))], 8, (X + (ax or az) * H * (1 if ax >= 0 else -1), 0, Z + (az if az else ax) * H), angle=20)
    k.grid(slate, [[(X + sx * h, y(v), Z + sz * h) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for h, v in ((3.6, 38.6), (3.3, 39.4), (1.35, 46.6), (0.75, 49.0))], True, 20)
    k.grid(copper, [[(X + sx * h, y(v), Z + sz * h) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for h, v in ((0.9, 48.8), (0.85, 49.2), (0.04, 51.6))], True, 20)
    k.pipe(iron, [(X, y(51.4), Z), (X, y(54.2), Z)], [0.08, 0.02], 5)
    k.box(iron, (1.1, 0.35, 0.05), (X, y(53.2), Z))
    return k.node("jefferson-market", 6.0, 0.5, 14, broad=True)

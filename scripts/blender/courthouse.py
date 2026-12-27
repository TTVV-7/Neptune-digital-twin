"""St John's courthouse on Water Street ( 1904 ), for City Drive: five floors of rock-faced granite up the hill, a gabled middle over an arched porch, a clock tower at its corner.
  python courthouse.py OUT st-johns-courthouse [preview]
x along compass 121.6, out of its front to the harbour, z to the right; y 0 the street before it. Metres.
Its plan is the open map's; the front is measured off a photo, looked at only. Its sides and back are plain guesses."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from brickwork import bar, edge  # noqa: E402
from cabot import rubble  # noqa: E402
from glasstower import lid, right  # noqa: E402
from grand import slates  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import Block  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

TAU = math.tau
FLOORS = ((0.65, 2.5), (3.8, 6.75), (8.05, 10.9), (12.65, 15.2))      # its square windows, sill and head
EAVE = 20.3


class Court(Block):
    def __init__(self):
        super().__init__()
        m = self.m
        self.rough = self.skin(rubble("ch_rubble", (0x969a8e, 0x868a81, 0xa6a294, 0x9a8c86, 0x7e837a, 0xaaa096), 0x8d8a82, 3), 5.0, "rubble")
        self.slate = self.skin(slates("ch_slates", 0x8b8f94, 5), 4.4, "slates")
        self.cut, self.sash, self.metal, self.green = m("chcut", 0xae9f94, 0.92), m("chsash", 0x4a4440, 0.7), m("chmetal", 0x51474a, 0.7), m("chgreen", 0x86ad9c, 0.7)
        self.glassy, self.void = m("chglass", 0x53636c, 0.2, 0.1), m("chvoid", 0x2a2827, 0.9)

    def sq(self, F, s, y0, y1, w):
        """A square-headed window: its opening, for wall(), with what's in it."""
        q = (s - w / 2, s + w / 2, y0, y1)
        self.light(self.rough, F, q, self.sash, 0.28, bars=2 if w > 0.9 else 1, t=0.08)
        self.k.box(self.cut, (w + 0.5, 0.32, 0.16), (s, y1, -0.02), F)
        self.k.box(self.cut, (w + 0.5, 0.2, 0.26), (s, y0 - 0.2, 0.0), F)
        return q

    def round(self, F, s, y0, spring, r, around=0.3, hood=None, d=0.0):
        """A round-headed one in a panel of cut stone."""
        top = spring + r + around
        q = (s - r - around, s + r + around, y0 - 0.2, top)
        self.k.arch(self.cut, F, q[0], q[1], q[2], q[3], s, r, spring, foot=y0, thick=0.3, n=10, back=self.glassy, hood=hood)
        self.k.box(self.sash, (0.07, spring + r - y0 - 0.02, 0.06), (s, y0, -0.24), F)
        self.k.box(self.sash, (2 * r, 0.08, 0.06), (s, y0 + (spring + r - y0) * 0.5, -0.24), F)
        self.k.box(self.cut, (2 * r + 0.5, 0.18, 0.24), (s, y0 - 0.18, 0.02), F)
        return q

    def rope(self, x, z, y0, y1, r=0.34):
        """A slim corner shaft of stacked round stones, a ball on it, a corbel under it."""
        rows, y, i = [(0.0, y0 - 0.7), (r * 0.5, y0 - 0.45), (r * 1.05, y0 - 0.1)], y0, 0
        while y < y1 - 0.5:
            rows += [(r * 0.82, y), (r * 1.08, y + 0.12), (r * 1.08, y + 0.24), (r * 0.82, y + 0.34)]
            y += 0.36
        rows += [(r * 1.25, y), (r * 1.3, y + 0.16), (r * 0.9, y + 0.24)]
        self.k.turned(self.cut, rows, 9, at=(x, 0, z), angle=60)
        self.k.ball(self.cut, r * 1.05, (x, y + 0.5, z), (1, 0.85, 1), 10, 6)

    def ledge(self, F, y, high=0.3, reach=0.16, end=0.0):
        self.k.box(self.cut, (F.long + 2 * end, high, reach + 0.1), (0, y, reach / 2 - 0.05), F)


def dial(b, F, s, y, r, d):
    k = b.k
    ring = lambda q, z, n=28: [F(s + q * math.cos(TAU * i / n), y + q * math.sin(TAU * i / n), z) for i in range(n)]  # noqa: E731
    pale, ink = b.m("chdial", 0xf0eee4, 0.5), b.m("chink", 0x2c2c30, 0.6)
    k.poly(pale, *ring(r, d)[::-1])
    k.grid(b.metal, [ring(r + 0.14, d - 0.05), ring(r + 0.14, d + 0.07), ring(r, d + 0.07), ring(r, d)], True, 30)

    def hand(t, a, c, w, z):
        """( seen from outside a frame runs to the left )"""
        u, v = -math.sin(t), math.cos(t)
        p = [(s + u * a - v * w, y + v * a + u * w), (s + u * a + v * w, y + v * a - u * w), (s + u * c + v * w, y + v * c - u * w), (s + u * c - v * w, y + v * c + u * w)]
        area = sum(m[0] * n[1] - n[0] * m[1] for m, n in zip(p, p[1:] + p[:1]))
        k.poly(ink, *[F(*q, d + z) for q in (p if area < 0 else p[::-1])])
    for i in range(12):
        hand(TAU * i / 12, r * 0.66, r * 0.95, r * (0.075 if i % 3 else 0.11), 0.015)
        hand(TAU * i / 12, r * 0.0, r * 0.45, r * 0.018, 0.012)
    hand(0.0, -0.15 * r, 0.8 * r, 0.035, 0.03)
    hand(TAU * 2 / 12, -0.1 * r, 0.52 * r, 0.05, 0.024)


def court():
    b = Court()
    k, rough, cut = b.k, b.rough, b.cut
    # ---- The long body.
    X0, X1, Z0, Z1 = -11.3, 12.3, -13.4, 11.9
    ring = right([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)])
    for F in [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]:
        o = (F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2])
        front = o[0] > 0.9
        way = 1 if (F(1, 0)[2] - F(0, 0)[2] if abs(o[0]) > 0.9 else F(1, 0)[0] - F(0, 0)[0]) > 0 else -1
        mid = F(0, 0)[2] if abs(o[0]) > 0.9 else F(0, 0)[0]
        at = lambda v: (v - mid) * way  # noqa: E731,B023
        if front:
            spots = [(9.8, 1.05), (5.76, 1.05), (1.85, 1.05), (-6.5, 0.75)]
        elif o[0] < -0.9:
            spots = [(v, 1.05) for v in (-11, -7.4, -3.8, -0.2, 3.4)]
        elif o[1] > 0:
            spots = [(v, 1.05) for v in (9.6, 6.0, 2.4, -1.2, -4.8)]
        else:
            spots = [(v, 1.05) for v in (4.4, 1.0, -2.4, -5.8, -9.2)]
        holes = []
        for v, w in spots:
            for y0, y1 in FLOORS[0 if front else 1 if o[0] >= -0.9 else 2:]:
                holes.append(b.sq(F, at(v), y0, y1, w))
            holes.append(b.round(F, at(v), 16.5, 17.8, w / 2, 0.26))
        b.wall(rough, F, -4.0, EAVE - 0.7, holes)
        for y, h, r in ((2.85, 0.3, 0.2), (11.35, 0.42, 0.14), (EAVE - 0.7, 0.42, 0.2), (EAVE - 0.28, 0.28, 0.46)):
            b.ledge(F, y, h, r, r if abs(o[0]) > 0.9 else 0.0)
    # Its slate roof, sloping up to a flat with a dark curb; the crest along the eaves.
    low = right([(X0 - 0.35, Z0 - 0.35), (X1 + 0.35, Z0 - 0.35), (X1 + 0.35, Z1 + 0.35), (X0 - 0.35, Z1 + 0.35)])
    high = right([(X0 + 4.3, Z0 + 4.3), (X1 - 4.3, Z0 + 4.3), (X1 - 4.3, Z1 - 4.3), (X0 + 4.3, Z1 - 4.3)])
    T = 23.5
    for (a, c), (d, e) in zip(zip(low, low[1:] + low[:1]), zip(high, high[1:] + high[:1])):
        b.slate.poly((c[0], EAVE, c[1]), (a[0], EAVE, a[1]), (d[0], T, d[1]), (e[0], T, e[1]))
        k.pipe(b.green, [(a[0], EAVE + 0.03, a[1]), (d[0], T, d[1])], 0.12, 5)
        F = edge(d, e)
        k.box(b.metal, (F.long + 0.3, 0.36, 0.3), (0, T - 0.05, 0), F)
    lid(b.even("tarred", 0x7c7b77, 0.95), high, T + 0.1)
    F = edge(*[(X1, z) for z in ((Z1, Z0) if edge((X1, Z1), (X1, Z0))(0, 0, 1)[0] > X1 else (Z0, Z1))])
    way = 1 if F(1, 0)[2] > F(0, 0)[2] else -1
    at = lambda v: (v - F(0, 0)[2]) * way  # noqa: E731
    for v0, v1 in ((11.5, 6.8), (4.6, 1.6), (-6.0, -7.3)):
        for y in (0.35, 0.62):
            k.pipe(b.metal, [F(at(v0), EAVE + y, 0.1), F(at(v1), EAVE + y, 0.1)], 0.03, 4)
        n = round(abs(v0 - v1) / 0.4)
        for i in range(n + 1):
            k.box(b.metal, (0.04, 0.72, 0.04), (at(v0 + (v1 - v0) * i / n), EAVE, 0.1), F)
    dormer(b, F, at(5.67), 0.05)
    # A stout chimney and the vents on the flat.
    k.box(cut, (1.0, 2.6, 2.2), (-6.0, T - 0.6, 3.0))
    k.box(cut, (1.2, 0.25, 2.4), (-6.0, T + 1.9, 3.0))
    k.turned(cut, [(0.8, T), (0.75, T + 0.4), (0.0, T + 1.0)], 10, at=(1.0, 0, -0.4))
    # A wing behind.
    wing = right([(-16.4, 6.9), (-9.6, 6.9), (-9.6, 14.4), (-16.4, 14.4)])
    for G in [edge(p, q) for p, q in zip(wing, wing[1:] + wing[:1])]:
        holes = [b.sq(G, s, y0, y1, 1.0) for s in (-1.7, 1.7) for y0, y1 in FLOORS[2:]]
        b.wall(rough, G, -4.0, 17.0, holes)
        b.ledge(G, 16.8, 0.4, 0.3)
    lid(b.even("tarred", 0x7c7b77, 0.95), wing, 17.1)
    # ---- The gabled middle, a little forward.
    c = -2.35
    B0, B1, Bx = 1.07, -5.75, X1 + 0.6
    G = edge((Bx, B0), (Bx, B1)) if edge((Bx, B0), (Bx, B1))(0, 0, 1)[0] > Bx else edge((Bx, B1), (Bx, B0))
    gw = 1 if G(1, 0)[2] > G(0, 0)[2] else -1
    bt = lambda v: (v - G(0, 0)[2]) * gw  # noqa: E731
    holes = [b.sq(G, bt(v), y0, y1, 1.05) for v in (-1.0, -3.75) for y0, y1 in FLOORS[2:]]
    half = G.long / 2
    for v in (-1.0, -3.75):
        holes.append(b.round(G, bt(v), 16.5, 17.75, 0.52, 0.3, hood=None))
        hood(b, G, bt(v), 17.75, 0.95, 0.36, 0.17)
        k.box(cut, (0.42, 0.55, 0.3), (bt(v), 18.65, 0.1), G)
    holes += [b.round(G, bt(v), 20.2, 21.1, 0.31, 0.2) for v in (-1.33, -2.39, -3.45)]
    b.wall(rough, G, 8.0, 21.3, holes)
    lift, inset = 0.35, 0.35 * half / 2.8                                                    # ( over the three small heads, then up to its point )
    b.wall(rough, G, 21.3, 21.3 + lift, holes, -half + inset, half - inset)
    for e in (-1, 1):
        q = [G(e * half, 21.3), G(e * (half - inset), 21.3), G(e * (half - inset), 21.3 + lift)]
        rough.poly(*(q if e > 0 else q[::-1]))
    rough.poly(G(half - inset, 21.3 + lift), G(-half + inset, 21.3 + lift), G(0, 24.1))
    b.ledge(G, 11.35, 0.42, 0.14)
    for e in (-1, 1):
        k.box(cut, (0.9, 0.28, 0.24), (e * (half - 0.5), 17.5, 0.05), G)
        k.pipe(cut, [G(e * (half + 0.1), 21.2, 0), G(0, 24.25, 0)], 0.2, 5)
        b.slate.poly(*[(p if e < 0 else q) for p, q in zip((G(-half - 0.1, 21.2, 0.1), G(-half - 0.1, 21.2, -4.6), G(0, 24.2, -4.6), G(0, 24.2, 0.1)), (G(0, 24.2, 0.1), G(0, 24.2, -4.6), G(half + 0.1, 21.2, -4.6), G(half + 0.1, 21.2, 0.1)))][::-1])
        side = edge(*[(G(e * half, 0, d)[0], G(e * half, 0, d)[2]) for d in ((0, -4.6) if e < 0 else (-4.6, 0))])
        side = side if (side(0, 0, 1)[2] - side(0, 0, 0)[2]) * (G(e, 0)[2] - G(0, 0)[2]) > 0 else edge(*[(G(e * half, 0, d)[0], G(e * half, 0, d)[2]) for d in ((-4.6, 0) if e < 0 else (0, -4.6))])
        b.wall(rough, side, 8.0, 21.3)
        p = G(e * half, 0, 0)
        b.rope(p[0], p[2], 19.4, 22.2)
    k.box(cut, (0.95, 0.24, 0.24), (bt(-2.375), 17.5, 0.05), G)
    k.turned(cut, [(0.3, 24.0), (0.18, 24.35), (0.2, 24.5)], 8, at=(Bx - 0.1, 0, c))
    k.ball(cut, 0.32, (Bx - 0.1, 24.75, c), (1, 1, 1), 10, 7)
    porch(b, c)
    tower(b)
    return b


def G_off(F, d):
    return lambda s, y, q=0.0: F(s, y, q + d)


def hood(b, F, s, spring, r, wide, proud, n=14):
    """A plain arch of stone standing out of a wall."""
    a, c = ([(s + q * math.cos(math.pi * i / n), spring + q * math.sin(math.pi * i / n)) for i in range(n + 1)] for q in (r, r + wide))
    b.k.grid(b.cut, [[F(*q, 0) for q in a], [F(*q, proud) for q in a], [F(*q, proud) for q in c], [F(*q, 0) for q in c]], angle=30)


def dormer(b, F, s, d):
    """The green copper dormer on the roof's front."""
    k, g = b.k, b.green
    w = 0.82
    k.arch(g, G_off(F, d), s - w, s + w, EAVE, EAVE + 2.55, s, 0.42, EAVE + 1.75, foot=EAVE + 0.25, thick=0.25, n=8, back=b.m("chblind", 0xe6e4dc, 0.7), hood=(0.12, 0.08))
    k.box(b.sash, (0.84, 0.07, 0.06), (s, EAVE + 1.25, d - 0.2), F)
    top = EAVE + 2.55
    k.poly(g, F(s + w, top, d), F(s - w, top, d), F(s, top + 0.75, d))
    for e in (-1, 1):
        k.box(b.metal, (0.2, 2.75, 0.2), (s + e * (w + 0.04), EAVE, d + 0.03), F)
        p = F(s + e * (w + 0.04), 0, d + 0.03)
        k.turned(b.metal, [(0.12, top + 0.15), (0.2, top + 0.25), (0.2, top + 0.35), (0.06, top + 0.5), (0.0, top + 0.7)], 8, at=(p[0], 0, p[2]))
        k.box(b.metal, (0.08, 2.55, 3.4), (s + e * w, EAVE, d - 1.72), F)
        q = [F(s + e * (w + 0.15), top - 0.02, d + 0.1), F(s, top + 0.85, d + 0.1), F(s, top + 0.85, d - 4.2), F(s + e * (w + 0.15), top - 0.02, d - 3.6)]
        b.slate.poly(*(q if e < 0 else q[::-1]))
        b.slate.poly(*[(x, y - 0.05, z) for x, y, z in (q[::-1] if e < 0 else q)])
        k.pipe(g, [q[0], q[1]], 0.09, 5)
    k.pipe(b.metal, [F(s, top + 0.8, d), F(s, top + 1.5, d)], 0.05, 5)
    k.box(b.metal, (0.42, 0.08, 0.08), (s, top + 1.2, d), F)


def porch(b, c):
    """The deep arched porch, its short thick columns, the pierced rail on it, the flight of steps down to the street."""
    k, cut, rough = b.k, b.cut, b.rough
    x0, x1, z0, z1, top = 12.3, 15.0, c - 3.6, c + 3.6, 7.4
    front = edge((x1, z0), (x1, z1)) if edge((x1, z0), (x1, z1))(0, 0, 1)[0] > x1 else edge((x1, z1), (x1, z0))
    b.wall(rough, front, -3.0, top, [(-2.3, 2.3, 1.75, 6.55)])
    k.arch(cut, front, -2.3, 2.3, 4.15, 6.55, 0, 1.6, 4.15, thick=0.9, n=14, hood=None)
    hood(b, front, 0, 4.15, 1.6, 0.55, 0.16)
    k.box(cut, (0.6, 0.8, 0.34), (0, 5.7, 0.12), front)
    for e in (-1, 1):
        k.box(cut, (2.0, 0.4, 0.5), (e * 2.6, 3.85, -0.1), front)
        k.box(cut, (0.9, 0.75, 0.95), (e * 1.98, 1.75, -0.42), front)
        for d in (-0.2, -0.72):
            p = front(e * 1.98, 0, d)
            k.turned(cut, [(0.27, 2.5), (0.27, 2.58), (0.2, 2.66), (0.19, 3.45), (0.3, 3.75), (0.3, 3.86)], 9, at=(p[0], 0, p[2]))
        side = edge((x0, c + e * 3.6), (x1, c + e * 3.6))
        side = side if (side(0, 0, 1)[2] - side(0, 0, 0)[2]) * e > 0 else edge((x1, c + e * 3.6), (x0, c + e * 3.6))
        b.wall(rough, side, -3.0, top)
        k.box(cut, (side.long, 0.3, 0.3), (0, top, -0.1), side)
        k.box(cut, (side.long, 0.95, 0.24), (0, top + 0.3, -0.1), side)
        b.rope(x1, c + e * 3.6, 5.7, 8.9, 0.36)
        k.box(cut, (2.6 - 1.2, 0.3, 0.2), (e * 2.95, 2.85, 0.0), front)
        # The steps' cheeks, a lamp on each.
        for i in range(5):
            k.box(cut, (0.55, 2.6, 1.02), (e * 2.42, -2.0 + 1.4 * (1 - i / 4) + 0.75 * (i < 1), 0.5 + i), front)
        q = [front(e * 2.7, 2.55, 0), front(e * 2.14, 2.55, 0), front(e * 2.14, 1.1, 4.7), front(e * 2.7, 1.1, 4.7)]
        k.poly(cut, *(q if e < 0 else q[::-1]))
        for s in (2.7, 2.14):
            q = [front(e * s, -2.5, 0), front(e * s, 2.55, 0), front(e * s, 1.1, 4.7), front(e * s, -2.5, 4.7)]
            k.poly(cut, *(q if (e > 0) == (s > 2.4) else q[::-1]))
        k.poly(cut, *[front(a, y, 4.7) for a, y in ((2.7 * e, -2.5), (2.14 * e, -2.5), (2.14 * e, 1.1), (2.7 * e, 1.1))][::1 if e > 0 else -1])
        p = front(e * 2.42, 0, 4.3)
        k.turned(b.metal, [(0.12, 1.1), (0.05, 1.4), (0.05, 3.2), (0.14, 3.3), (0.17, 3.7), (0.0, 3.95)], 7, at=(p[0], 0, p[2]))
    k.box(cut, (7.3, 0.3, 0.4), (0, top, -0.05), front)
    k.box(cut, (7.0, 0.2, 0.26), (0, top + 0.3, -0.1), front)
    k.box(cut, (7.0, 0.2, 0.3), (0, top + 1.05, -0.1), front)
    for i in range(22):
        k.box(cut, (0.15, 0.56, 0.2), (-3.2 + i * 6.4 / 21, top + 0.49, -0.1), front)
    k.poly(cut, (x0, top + 0.05, z0), (x0, top + 0.05, z1), (x1, top + 0.05, z1), (x1, top + 0.05, z0))
    # Inside it: the floor, a vaulted dark, the doors under a fanlight.
    k.box(cut, (4.6, 0.2, 2.7), (0, 1.56, -1.31), front)
    k.poly(b.void, *[front(s, y, -2.62) for s, y in ((2.3, 1.75), (-2.3, 1.75), (-2.3, 6.55), (2.3, 6.55))])
    k.box(cut, (4.6, 0.1, 1.7), (0, 6.5, -1.75), front)
    for e in (-1, 1):
        k.box(cut, (0.1, 4.8, 1.75), (e * 2.32, 1.75, -1.75), front)
        k.box(b.m("choak", 0x5a4438, 0.7), (0.78, 2.15, 0.08), (e * 0.41, 1.75, -2.52), front)
        k.box(b.glassy, (0.42, 0.9, 0.04), (e * 0.41, 2.75, -2.46), front)
    k.arch(cut, G_off(front, -2.45), -1.5, 1.5, 1.75, 5.2, 0, 0.88, 3.95, thick=0.1, n=10)
    n = 16
    for i in range(n):
        k.box(cut, (4.28, 3.6, 4.7 / n + 0.02), (0, 1.75 - 3.6 - (i + 1) * 0.165, (i + 0.5) * 4.7 / n), front)


def tower(b):
    k, cut, rough = b.k, b.cut, b.rough
    x0, x1, z0, z1 = 6.9, 14.3, -15.0, -7.6
    X, Z, TOP = (x0 + x1) / 2, (z0 + z1) / 2, 25.6
    ring = right([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
    h = 3.7
    for F in [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]:
        o = (F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2])
        seen = o[0] > 0.9 or o[1] < -0.9
        holes = []
        if seen:
            for y0, y1 in (((0.65, 2.65),) if o[0] > 0.9 else ()) + FLOORS[1:] + ((16.5, 18.3),):
                holes += [b.sq(F, s, y0, y1, 0.95) for s in (-1.53, 0, 1.53)]
            # The great half-round window.
            p = (-3.1, 3.1, 19.2, 22.35)
            k.arch(cut, F, p[0], p[1], p[2], p[3], 0, 2.0, 19.45, foot=19.45, thick=0.45, n=16, back=b.glassy)
            hood(b, F, 0, 19.45, 2.35, 0.5, 0.2)
            k.box(cut, (0.55, 0.7, 0.36), (0, 21.9, 0.1), F)
            for s in (-0.95, 0.95):
                k.box(b.sash, (0.14, 1.75, 0.1), (s, 19.45, -0.38), F)
            k.box(b.sash, (3.6, 0.12, 0.1), (0, 20.35, -0.38), F)
            holes.append(p)
        holes += [b.round(F, s, 22.8, 24.0, 0.33, 0.2) for s in (-2.35, -0.6, 0.6, 2.35)]
        b.wall(rough, F, -4.0, TOP, holes)
        for y, high, reach in ((2.85, 0.3, 0.2), (11.35, 0.42, 0.14), (19.05, 0.32, 0.18), (TOP - 0.3, 0.3, 0.22)):
            b.ledge(F, y, high, reach, reach if abs(o[0]) > 0.9 else 0.0)
        for e in (-1, 1):                                                                    # rock-faced stones up its corners
            for i in range(44):
                w = 0.95 if i % 2 else 0.6
                y = -0.4 + i * 0.52
                if y < 18.6:
                    bar(rough, F, *sorted((e * h, e * (h - w))), y, y + 0.46, -0.02, 0.1)
        # Its clock, in a dark dormer of its own on the roof's foot.
        w, foot, head = 1.28, TOP, TOP + 2.65
        q = lambda s, y, d: F(s, y, d - 0.12)  # noqa: E731,B023
        k.poly(b.metal, q(w, foot, 0), q(-w, foot, 0), q(-w, head, 0), q(w, head, 0))
        for e in (-1, 1):
            c = [q(e * w, foot, 0), q(e * w, foot, -2.6), q(e * w, head, -2.6), q(e * w, head, 0)]
            k.poly(b.metal, *(c if e < 0 else c[::-1]))
            k.box(b.metal, (0.24, 2.75, 0.24), (e * w, foot, -0.06), F)
            p = F(e * w, 0, -0.06)
            k.turned(b.metal, [(0.13, head + 0.1), (0.23, head + 0.18), (0.23, head + 0.32), (0.1, head + 0.42), (0.13, head + 0.5), (0.0, head + 0.7)], 8, at=(p[0], 0, p[2]))
        k.box(b.metal, (2.9, 0.16, 0.3), (0, head - 0.05, -0.05), F)
        dial(b, F, 0, TOP + 1.3, 0.92, -0.07)
        A = q(0, head + 2.15, -1.35)
        base = [q(w + 0.15, head + 0.08, 0.15), q(-w - 0.15, head + 0.08, 0.15), q(-w - 0.15, head + 0.08, -2.85), q(w + 0.15, head + 0.08, -2.85)]
        for u, v in zip(base, base[1:] + base[:1]):
            b.slate.poly(u, v, A)
            k.pipe(b.green, [u, A], 0.05, 4)
        k.turned(b.metal, [(0.1, A[1] - 0.1), (0.05, A[1] + 0.2), (0.1, A[1] + 0.3), (0.0, A[1] + 0.7)], 6, at=(A[0], 0, A[2]))
    # The tall slate spire between them.
    peak = (X, 31.9, Z)
    foot = right([(X - h, Z - h), (X + h, Z - h), (X + h, Z + h), (X - h, Z + h)])
    for u, v in zip(foot, foot[1:] + foot[:1]):
        b.slate.poly((v[0], TOP, v[1]), (u[0], TOP, u[1]), peak)
        k.pipe(b.green, [(u[0], TOP, u[1]), peak], 0.09, 5)
        b.rope(u[0], u[1], 22.4, 27.3, 0.36)
    k.turned(b.metal, [(0.2, 31.7), (0.1, 32.1), (0.2, 32.3), (0.06, 32.5), (0.14, 32.8), (0.03, 33.0), (0.02, 34.6)], 7, at=(X, 0, Z))


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = court()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 12, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,15,-1,46").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((90, 2), (130, 14), (30, 25), (-60, 25)), 900)

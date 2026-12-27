"""St Paul's church in Halifax ( 1750 ), for City Drive: a white clapboard front with a wide pediment, low aisles, a black timber steeple in three stages.
  python stpauls.py OUT halifax-st-pauls [preview]
x along compass 341, out of its front to the Grand Parade, z to the right; y 0 the foot of its boards. Metres.
Its plan is the open map's; the front is measured off a photo, looked at only. Its sides and back are plain guesses."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from brickwork import edge  # noqa: E402
from glasstower import lid, right  # noqa: E402
from grand import slates  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import Block, boards  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

TAU = math.tau
X0, X1, A, W = -18.6, 15.1, 8.85, 12.6                                  # back, front, half the nave, half with the aisles
EAVE, PEAK = 9.3, 14.5


def facing(p, q, away):
    """A wall's frame from p to q, whichever way round looks along `away`."""
    F = edge(p, q)
    a, b = F(0, 0, 0), F(0, 0, 1)
    return F if (b[0] - a[0]) * away[0] + (b[2] - a[2]) * away[1] > 0 else edge(q, p)


class Church(Block):
    def __init__(self):
        super().__init__()
        m = self.m
        self.white, self.black = self.skin(boards("sp_white", 0xf3f2ee), 1.6, "whiteboards"), self.skin(boards("sp_black", 0x67605f, 7), 1.6, "darkboards")
        self.roof = self.skin(slates("sp_shingle", 0x82807e, 9), 4.4, "shingles")
        self.trim, self.dark, self.copper = m("sptrim", 0xf7f6f1, 0.75), m("spdark", 0x575052, 0.75), m("spcopper", 0x8fb9aa, 0.6)
        self.glassy, self.louvre, self.plinth = m("spglass", 0x4e5c66, 0.2, 0.1), m("splouvre", 0x46665e, 0.8), m("spplinth", 0x8d969c, 0.9)

    def lancets(self, F, s, y0, top, arch=True, w=1.36):
        """Two round-headed lights side by side; up in the gallery under one arch with a little round light, below under a shelf on teeth."""
        k, t = self.k, self.trim
        r = w / 4 - 0.07
        spring = top - 0.62 - r if arch else top - r - 0.1
        high = spring + 2 * r + 0.08 if arch else top + 0.12
        q = (s - w / 2 - 0.12, s + w / 2 + 0.12, y0 - 0.12, high)
        for e in (-1, 1):
            c = s + e * w / 4
            a, b = sorted((s, c + e * (w / 4 + 0.12)))
            k.arch(t, lambda u, y, d=0.0: F(u, y, d + 0.05), a, b, q[2], q[3], c, r, spring, foot=y0, thick=0.16, n=8, back=self.glassy)
            k.box(t, (0.05, spring + r - y0, 0.05), (c, y0, -0.09), F)
            for j in (1, 2):
                k.box(t, (2 * r, 0.05, 0.05), (c, y0 + (spring - y0) * j / 2, -0.08), F)
        if arch:
            R = w / 2 + 0.12
            n = 14
            c0 = high - 0.02
            half = [(s + R * math.cos(math.pi * i / n), c0 + 0.62 * R * math.sin(math.pi * i / n)) for i in range(n + 1)]
            k.poly(t, *[F(*p, 0.05) for p in half][::-1])
            k.grid(t, [[F(*p, 0.0) for p in half], [F(s + (p[0] - s) * 1.0, p[1], 0.13) for p in half], [F(s + (p[0] - s) * 1.13, c0 + (p[1] - c0) * 1.2, 0.13) for p in half], [F(s + (p[0] - s) * 1.13, c0 + (p[1] - c0) * 1.2, 0.0) for p in half]], angle=30)
            k.poly(self.glassy, *[F(s + 0.17 * math.cos(TAU * i / 12), c0 + 0.12 + 0.17 * math.sin(TAU * i / 12), 0.065) for i in range(12)][::-1])
        else:
            k.box(t, (w + 0.5, 0.14, 0.3), (s, high, 0.1), F)
            for i in range(8):
                k.box(t, (0.09, 0.1, 0.12), (s - w / 2 - 0.05 + (w + 0.1) * i / 7, high - 0.1, 0.09), F)
        k.box(t, (w + 0.42, 0.12, 0.24), (s, y0 - 0.22, 0.06), F)
        return q

    def teeth(self, F, s0, y0, s1, y1, size=0.16, every=0.42, d=0.2):
        n = max(2, round(math.hypot(s1 - s0, y1 - y0) / every))
        for i in range(n):
            t = (i + 0.5) / n
            self.k.box(self.trim, (size, size, 0.2), (s0 + (s1 - s0) * t, y0 + (y1 - y0) * t, d - 0.02), F)

    def rake(self, F, s0, y0, s1, y1, deep=0.4, high=0.34, m=None, teeth=True):
        """A moulded board up a gable's slope."""
        k, m = self.k, m or self.trim
        for lo, hi, d in ((0.0, high, deep), (-0.24, 0.02, deep * 0.45)):
            q = [F(s0, y0 + lo, d), F(s1, y1 + lo, d), F(s1, y1 + hi, d), F(s0, y0 + hi, d)]
            p = [F(s0, y0 + lo, -0.05), F(s1, y1 + lo, -0.05), F(s1, y1 + hi, -0.05), F(s0, y0 + hi, -0.05)]
            faces = [(0, 1, 2, 3), (4, 5, 1, 0), (7, 3, 2, 6), (0, 3, 7, 4), (1, 5, 6, 2)]
            k.add(m, q + p, faces if s1 < s0 else [f[::-1] for f in faces])
        if teeth:
            self.teeth(F, s0, y0 - 0.2, s1, y1 - 0.2)


def church():
    b = Church()
    k, white, t = b.k, b.white, b.trim
    front = facing((X1, -A), (X1, A), (1, 0))
    # ---- The front.
    holes = [b.lancets(front, s, 6.1, 8.55) for s in (-5.5, 5.5)] + [b.lancets(front, s, 1.35, 3.35, False) for s in (-5.7, 5.7)]
    holes += [(-2.05, 2.05, 5.0, 8.0), (-0.95, 0.95, 8.0, 9.0), (-1.45, 1.45, 0.0, 3.2)]
    b.wall(white, front, -0.05, EAVE, holes)
    # The three-light window: a tall arch between two narrow ones, a shelf over each.
    k.arch(t, front, -0.95, 0.95, 5.0, 9.0, 0, 0.62, 8.15, foot=5.15, thick=0.2, n=12, back=b.glassy)
    ring = lambda r: [(r * math.cos(math.pi * i / 14), 8.15 + r * math.sin(math.pi * i / 14)) for i in range(15)]  # noqa: E731
    k.grid(t, [[front(*p, 0) for p in ring(0.64)], [front(*p, 0.14) for p in ring(0.64)], [front(*p, 0.14) for p in ring(0.95)], [front(*p, 0) for p in ring(0.95)]], angle=30)
    k.box(t, (0.24, 0.42, 0.24), (0, 8.72, 0.08), front)
    for i in range(1, 6):
        k.box(t, (0.035, 3.0 + 0.55 * math.sin(math.pi * i / 6), 0.05), (-0.62 + 1.24 * i / 6, 5.15, -0.14), front)
    for i in range(1, 10):
        k.box(t, (1.24, 0.035, 0.05), (0, 5.15 + i * 0.33, -0.135), front)
    for e in (-1, 1):
        q = (e * 1.45 - 0.24, e * 1.45 + 0.24, 5.15, 7.35)
        a, c = sorted((e * 0.95, e * 2.05))
        for s0, s1, y0, y1 in ((a, q[0], 5.0, 8.0), (q[1], c, 5.0, 8.0), (q[0], q[1], 5.0, 5.15), (q[0], q[1], 7.35, 8.0)):
            k.poly(t, front(s1, y0, 0.02), front(s0, y0, 0.02), front(s0, y1, 0.02), front(s1, y1, 0.02))
        k.poly(b.glassy, *[front(s, y, -0.14) for s, y in ((q[1], q[2]), (q[0], q[2]), (q[0], q[3]), (q[1], q[3]))])
        for s in (q[0], q[1]):
            k.box(t, (0.05, 2.2, 0.2), (s, 5.15, -0.06), front)
        for i in range(1, 7):
            k.box(t, (0.48, 0.035, 0.05), (e * 1.45, 5.15 + i * 0.314, -0.11), front)
        for i in (1, 2):
            k.box(t, (0.035, 2.2, 0.05), (e * 1.45 - 0.24 + i * 0.16, 5.15, -0.115), front)
        for s in (0.84, 1.95):
            k.box(t, (0.24, 2.7, 0.12), (e * s, 5.0, 0.05), front)
        k.box(t, (1.45, 0.22, 0.2), (e * 1.5, 7.72, 0.08), front)
        k.box(t, (1.7, 0.14, 0.42), (e * 1.55, 7.94, 0.16), front)
        # Wide corner boards, their caps; the pediment on them.
        k.box(t, (0.72, EAVE - 0.5, 0.14), (e * (A - 0.34), -0.05, 0.04), front)
        k.box(t, (0.84, 0.2, 0.24), (e * (A - 0.34), EAVE - 0.85, 0.06), front)
        k.box(t, (0.84, 0.3, 0.22), (e * (A - 0.34), -0.05, 0.05), front)
        b.rake(front, e * (A + 0.55), EAVE + 0.15, 0, PEAK + 0.15)
    k.box(t, (4.4, 0.16, 0.3), (0, 4.86, 0.09), front)
    k.box(t, (2 * A + 0.6, 0.3, 0.34), (0, EAVE - 0.1, 0.1), front)
    k.box(t, (2 * A + 1.0, 0.14, 0.62), (0, EAVE + 0.2, 0.2), front)
    b.teeth(front, -A, EAVE - 0.22, A, EAVE - 0.22, d=0.14)
    white.poly(front(A + 0.5, EAVE + 0.1), front(-A - 0.5, EAVE + 0.1), front(0, PEAK + 0.12))
    eye(b, front, 0, 11.4, 0.62, 0.0, t, b.glassy, t)
    # ---- Its porch, a small pediment on it, the double doors, steps the width of it and more.
    P = facing((X1 + 2.1, -2.25), (X1 + 2.1, 2.25), (1, 0))
    for s0, s1, y0, y1 in ((-2.25, -1.35, -0.05, 3.9), (1.35, 2.25, -0.05, 3.9), (-1.35, 1.35, 2.85, 3.9)):
        k.poly(t, P(s1, y0), P(s0, y0), P(s0, y1), P(s1, y1))
    for e in (-1, 1):
        side = facing((X1, e * 2.25), (X1 + 2.1, e * 2.25), (0, e))
        b.wall(white, side, -0.05, 3.9)
        k.box(t, (side.long, 0.24, 0.24), (0, 3.7, 0.08), side)
        for s in (0.42, 2.05):
            k.box(t, (0.3, 3.5, 0.1), (e * s if s > 1 else e * 1.5, 0.0, 0.04), P)
        k.box(t, (1.3, 2.7, 0.08), (e * 0.67, 0.1, -0.16), P)
        for y, h in ((0.3, 1.0), (1.5, 1.1)):
            for s in (0.36, 0.97):
                k.box(b.m("sppanel", 0xe4e2db, 0.8), (0.46, h, 0.04), (e * s, y, -0.115), P)
        k.box(t, (0.1, 2.85, 0.24), (e * 1.33, 0.0, -0.1), P)
        b.rake(P, e * 2.55, 3.95, 0, 5.2, 0.24, 0.2)
        q = [P(e * 2.62, 4.13, 0.3), P(0, 5.44, 0.3), P(0, 5.44, -2.1), P(e * 2.62, 4.13, -2.1)]
        b.roof.poly(*(q if e < 0 else q[::-1]))
    k.box(t, (5.1, 0.22, 0.46), (0, 3.78, 0.08), P)
    k.poly(t, P(2.4, 4.0), P(-2.4, 4.0), P(0, 5.2))
    fan = [(0.5 * math.cos(math.pi * i / 10), 4.12 + 0.42 * math.sin(math.pi * i / 10)) for i in range(11)]
    k.poly(b.glassy, *[P(*p, 0.03) for p in fan][::-1])
    for i in range(1, 6):
        a = math.pi * i / 6
        k.pipe(t, [P(0, 4.12, 0.04), P(0.5 * math.cos(a), 4.12 + 0.42 * math.sin(a), 0.04)], 0.02, 4)
    for i in range(6):
        k.box(b.plinth, (5.6 + i * 0.5, 0.16 + (1.4 if i == 5 else 0.6), 0.36), (0, -0.05 - 0.16 * (i + 1) - (1.4 if i == 5 else 0.6) + 0.1, 0.2 + i * 0.34), P)
    k.box(b.plinth, (4.5, 0.6, 2.2), (0, -0.62, -1.05), P)
    # ---- The nave's walls above the aisles, the aisles, all their windows.
    n = 6
    step = (X1 - X0) / n
    for e in (-1, 1):
        S = facing((X0, e * A), (X1, e * A), (0, e))
        holes = [b.lancets(S, -S.long / 2 + step * (i + 0.5), 6.4, 8.6, True, 1.2) for i in range(n)]
        b.wall(white, S, 5.2, EAVE, holes)
        k.box(t, (S.long, 0.26, 0.3), (0, EAVE - 0.08, 0.1), S)
        L = facing((X0, e * W), (X1, e * W), (0, e))
        holes = [b.lancets(L, -L.long / 2 + step * (i + 0.5), 1.35, 3.2, False) for i in range(n)]
        b.wall(white, L, -0.05, 3.7, holes)
        k.box(b.plinth, (L.long, 4.0, 0.1), (0, -4.05, -0.02), L)
        k.box(t, (L.long + 0.3, 0.22, 0.4), (0, 3.6, 0.12), L)
        b.teeth(L, -L.long / 2, 3.5, L.long / 2, 3.5, d=0.12)
        q = [(X0 - 0.2, 5.5, e * A), (X1 + 0.3, 5.5, e * A), (X1 + 0.3, 3.8, e * (W + 0.35)), (X0 - 0.2, 3.8, e * (W + 0.35))]
        b.roof.poly(*(q if e < 0 else q[::-1]))
        for x, f in ((X1, (1, 0)), (X0, (-1, 0))):
            E = facing((x, e * A), (x, e * W), f)
            sg = 1 if (E(1, 0)[2] - E(0, 0)[2]) * e > 0 else -1                              # ( +1: s runs out from the nave )
            h = E.long / 2
            o = [b.lancets(E, sg * 0.05, 1.35, 3.2, False)] if f[0] > 0 else []
            b.wall(white, E, -0.05, 3.6, o)
            q = [E(sg * h, 3.6), E(-sg * h, 3.6), E(-sg * h, 5.4)]
            white.poly(*(q if sg > 0 else q[::-1]))
            b.rake(E, sg * (h + 0.3), 3.6, -sg * h, 5.32, 0.26, 0.22)
            k.box(b.plinth, (E.long, 4.0, 0.1), (0, -4.05, -0.02), E)
            k.box(t, (0.3, 3.6, 0.1), (sg * (h - 0.15), 0, 0.03), E)
        # The small vestry with its own door beside it.
        v = right([(9.4, e * W), (X1 - 0.5, e * W), (X1 - 0.5, e * 14.9), (9.4, e * 14.9)])
        for p, q in zip(v, v[1:] + v[:1]):
            G = edge(p, q)
            b.wall(white, G, -0.05, 3.3)
            k.box(b.plinth, (G.long, 4.0, 0.1), (0, -4.05, -0.02), G)
            k.box(t, (G.long + 0.3, 0.2, 0.3), (0, 3.2, 0.08), G)
            if G(0, 0, 1)[0] > G(0, 0, 0)[0] + 0.9:
                k.box(t, (1.7, 2.5, 0.08), (0, 0.0, 0.02), G)
                for s in (-0.38, 0.38):
                    k.box(b.m("sppanel", 0xe4e2db, 0.8), (0.6, 2.2, 0.05), (s, 0.1, 0.05), G)
        hip(b, 9.2, X1 - 0.3, *sorted((e * (W - 0.1), e * 15.1)), 3.4, 4.3)
        # A chimney of brown stone by each front corner.
        c = (11.2, e * 7.5)
        st = b.m("spstone", 0x8a7766, 0.95)
        k.box(st, (0.95, 3.4, 0.8), (c[0], 9.6, c[1]))
        k.box(st, (1.2, 0.24, 1.05), (c[0], 12.7, c[1]))
        k.box(st, (0.8, 0.4, 0.7), (c[0], 12.94, c[1]))
        k.turned(b.m("sppot", 0x6b5a4c, 0.9), [(0.22, 13.3), (0.19, 13.8), (0.24, 13.9), (0.0, 13.95)], 8, at=(c[0], 0, c[1]))
        # The big roof.
        q = [(X0 - 0.4, EAVE + 0.1, e * (A + 0.6)), (X0 - 0.4, PEAK + 0.5, 0), (X1 + 0.36, PEAK + 0.5, 0), (X1 + 0.36, EAVE + 0.1, e * (A + 0.6))]
        b.roof.poly(*(q[::-1] if e < 0 else q))
    k.box(b.plinth, (2 * A, 4.0, 0.12), (0, -4.05, 0.0), front)
    # The chancel behind, lower.
    C0, half, ce, cp = -25.0, 9.7, 5.6, 9.6
    back = facing((X0, -A), (X0, A), (-1, 0))
    b.wall(white, back, 3.0, EAVE)
    white.poly(back(A + 0.25, EAVE), back(-A - 0.25, EAVE), back(0, PEAK + 0.1))
    for e in (-1, 1):
        S = facing((C0, e * half), (X0, e * half), (0, e))
        b.wall(white, S, -0.05, ce, [b.lancets(S, 0, 1.6, 4.4, True)])
        k.box(b.plinth, (S.long, 4.0, 0.1), (0, -4.05, -0.02), S)
        k.box(t, (S.long, 0.24, 0.3), (0, ce - 0.1, 0.1), S)
        q = [(C0 - 0.35, ce, e * (half + 0.4)), (C0 - 0.35, cp + 0.2, 0), (X0, cp + 0.2, 0), (X0, ce, e * (half + 0.4))]
        b.roof.poly(*(q[::-1] if e < 0 else q))
        q = [(X0 + 0.02, 5.0, e * 8.8), (X0 + 0.02, 5.0, e * 10.1), (X0 + 0.02, 5.62, e * 10.1), (X0 + 0.02, 6.14, e * 8.8)]
        white.poly(*(q if e < 0 else q[::-1]))
    R = facing((C0, -half), (C0, half), (-1, 0))
    b.wall(white, R, -0.05, ce, [b.lancets(R, s, 1.6, 4.4, True) for s in (-6.4, 0.0, 6.4)])
    white.poly(R(half, ce), R(-half, ce), R(0, cp))
    k.box(b.plinth, (2 * half, 4.0, 0.1), (0, -4.05, -0.02), R)
    for e in (-1, 1):
        b.rake(R, e * (half + 0.4), ce - 0.05, 0, cp, 0.3, 0.26, teeth=False)
        b.rake(back, e * (A + 0.55), EAVE + 0.1, 0, PEAK + 0.15, 0.3, 0.3, teeth=False)
    steeple(b)
    return b


def eye(b, F, s, y, r, d, rim, glass, bars):
    k = b.k
    ring = lambda q, z: [F(s + q * math.cos(TAU * i / 20), y + q * math.sin(TAU * i / 20), z) for i in range(20)]  # noqa: E731
    k.poly(glass, *ring(r, d + 0.03)[::-1])
    k.grid(rim, [ring(r, d), ring(r, d + 0.14), ring(r + 0.17, d + 0.14), ring(r + 0.17, d)], True, 30)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(bars, [F(s + 0.24 * r * math.cos(a), y + 0.24 * r * math.sin(a), d + 0.05), F(s + r * math.cos(a), y + r * math.sin(a), d + 0.05)], 0.03, 4, caps=False)
    k.grid(bars, [ring(0.2 * r, d + 0.06), ring(0.3 * r, d + 0.06)], True, 30)


def hip(b, x0, x1, z0, z1, y0, y1):
    base = right([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
    A_ = ((x0 + x1) / 2, y1, (z0 + z1) / 2)
    for p, q in zip(base, base[1:] + base[:1]):
        b.roof.poly((q[0], y0, q[1]), (p[0], y0, p[1]), A_)


def steeple(b):
    k, dark, copper = b.k, b.dark, b.copper
    X, h = 10.0, 2.6
    ring = right([(X - h, -h), (X + h, -h), (X + h, h), (X - h, h)])
    TOP = 19.2
    for F in [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]:
        b.wall(b.black, F, 11.5, TOP)
        for e in (-1, 1):
            k.box(dark, (0.28, TOP - 11.5, 0.1), (e * (h - 0.13), 11.5, 0.03), F)
        k.box(dark, (1.7, 1.7, 0.1), (0, 15.75, 0.03), F)
        eye(b, F, 0, 16.6, 0.56, 0.08, dark, b.glassy, b.trim)
        k.box(dark, (2 * h + 0.3, 0.3, 0.3), (0, TOP - 0.5, 0.08), F)
        k.box(dark, (2 * h + 1.0, 0.24, 0.7), (0, TOP - 0.2, 0.2), F)
        for i in range(12):
            k.box(dark, (0.14, 0.2, 0.42), (-h + 2 * h * i / 11, TOP - 0.38, 0.22), F)
    octa = lambda r, y: [(X + r * math.cos(TAU * (i + 0.5) / 8), y, r * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)]  # noqa: E731

    def skirt(m, *rows):
        k.grid(m, [octa(r, y) for r, y in rows], True, 20)
    # The square's green cap, drawn in to the eight-sided stage.
    sq = [(X + (h + 0.52) * a, TOP + 0.075, (h + 0.52) * c) for a, c in ((1, 0.41), (0.41, 1), (-0.41, 1), (-1, 0.41), (-1, -0.41), (-0.41, -1), (0.41, -1), (1, -0.41))]
    q = [(X + (h + 0.52) * a, TOP + 0.075, (h + 0.52) * c) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    low = octa(1.98, TOP + 0.62)
    k.grid(copper, [sq, low], True, 20)
    for i, c in enumerate(q):
        k.poly(copper, c, sq[(2 * i) % 8], sq[(2 * i + 1) % 8])
    k.poly(copper, *[(X + (h + 0.5) * a, TOP + 0.03, (h + 0.5) * c) for a, c in ((1, -1), (1, 1), (-1, 1), (-1, -1))][::-1])
    for r, y0, y1, hole, lip, cap in ((1.86, TOP + 0.6, 23.2, (20.9, 22.55, 0.42), 2.42, 23.9), (1.2, 23.9, 26.1, (24.6, 25.75, 0.27), 1.36, 0)):
        skirt(dark, (r + 0.14, y0), (r + 0.14, y0 + 0.5), (r + 0.02, y0 + 0.58))
        skirt(b.dark, (r, y0 + 0.5), (r, y1))
        pts = octa(r, 0)
        for p, s in zip(pts, pts[1:] + pts[:1]):
            F = facing((p[0], p[2]), (s[0], s[2]), (p[0] + s[0] - 2 * X, p[2] + s[2]))
            a, c, w = hole
            k.poly(b.louvre, F(w, a, 0.03), F(-w, a, 0.03), F(-w, c, 0.03), F(w, c, 0.03))
            for i in range(7):
                k.box(b.louvre, (2 * w, 0.06, 0.12), (0, a + (c - a) * (i + 0.5) / 7, 0.05), F)
            for e in (-1, 1):
                k.box(dark, (0.1, c - a + 0.2, 0.1), (e * (w + 0.05), a - 0.1, 0.05), F)
                k.box(dark, (0.16, y1 - y0 - 0.6, 0.12), (e * (F.long / 2 - 0.07), y0 + 0.55, 0.03), F)
            k.box(dark, (2 * w + 0.3, 0.12, 0.14), (0, c + 0.06, 0.06), F)
        skirt(dark, (r + 0.05, y1 - 0.35), (r + 0.2, y1 - 0.28), (r + 0.2, y1 - 0.12), (lip, y1), (lip, y1 + 0.18))
        if cap:
            skirt(copper, (lip, y1 + 0.18), (lip * 0.8, y1 + 0.32), (1.36, cap))
    skirt(copper, (1.36, 26.28), (1.3, 26.42), (1.16, 26.72), (0.85, 27.0), (0.45, 27.18), (0.02, 27.25))
    k.turned(copper, [(0.3, 27.1), (0.12, 27.35), (0.1, 27.7), (0.0, 27.75)], 8, at=(X, 0, 0))
    k.ball(dark, 0.24, (X, 27.92, 0), (1, 1, 1), 10, 7)
    k.pipe(dark, [(X, 28.0, 0), (X, 30.0, 0)], 0.05, 6, 0.03)
    for a, c in ((0.6, 0), (0, 0.6)):
        k.pipe(dark, [(X - a, 28.7, -c), (X + a, 28.7, c)], 0.03, 4)
    k.poly(dark, (X + 0.75, 29.5, 0), (X - 0.6, 29.5, 0), (X - 0.6, 29.72, 0), (X + 0.75, 29.6, 0))
    k.poly(dark, (X + 0.75, 29.6, 0.02), (X - 0.6, 29.72, 0.02), (X - 0.6, 29.5, 0.02), (X + 0.75, 29.5, 0.02))


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = church()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 12, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,12,0,46").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((90, 2), (130, 20), (20, 20), (-60, 25)), 900)

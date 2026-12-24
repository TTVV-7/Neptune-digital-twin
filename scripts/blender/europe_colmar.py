"""City Drive's Colmar: St Martin's, the old customs house with its glazed roofs, and the Pfister house.

A model's x runs along its `heading`, z to the right of that, y up, metres ( icon-places.js ).
  python europe_colmar.py OUT id...
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, lancet, wall  # noqa: E402
from europe_rothenburg import Burg  # noqa: E402
from europe_valletta import pierced  # noqa: E402
from europe_york import buttress, great, moulded  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def stones():
    return {
        "gold": mat("cm_stone", 0xC79F66, 0.94), "red": mat("cm_old", 0xB06F50, 0.95), "grey": mat("cm_base", 0x9A8B77, 0.96), "trim": mat("cm_pale", 0xD2B27A, 0.92),
        "tile": mat("cm_tile", 0x86573F, 0.8), "glaze": mat("cm_glaze", 0x5E9C78, 0.42), "green": mat("cm_tile2", 0x5C7F62, 0.5), "lime": mat("cm_lime", 0xB9B84E, 0.42),
        "lead": mat("cm_lead", 0x67776F, 0.7, 0.2), "render": mat("cm_render", 0xD9CBB2, 0.94), "mauve": mat("cm_mauve", 0xC5A6A4, 0.94), "ochre": mat("cm_ochre", 0xD3AC6B, 0.93),
        "rose": mat("cm_rose", 0xBF8370, 0.93), "beam": mat("cm_beam", 0x4C382B, 0.9), "oxblood": mat("cm_oxblood", 0x8A4334, 0.9), "door": mat("cm_door", 0x5E4028, 0.88),
        "pane": mat("cm_pane", 0x2C343A, 0.32, 0.25), "dark": mat("cm_dark", 0x1E1B19, 0.95), "paint": mat("cm_paint", 0xE6D3A6, 0.92), "blue": mat("cm_blue", 0x7C8C92, 0.9), "bloom2": mat("cm_bloom2", 0xC05A9A, 0.9),
    }


class Ville(Burg):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def lattice(self, m, P, w, h, step=2.2, wide=0.24, both=True, gap=None):
        """The diamonds of glazed tiles on a roof: P( u, v ) is where a point of its slope is, u along the eaves and v up it, both in metres.
        gap( v ): how much of each end a hip has cut off by then."""
        k = self.k
        cut = gap or (lambda v: 0.0)
        for e in (1, -1) if both else (1,):
            n = int((w + h) / step) + 1
            for i in range(n):
                c = -h + step * (i + 0.35)                      # u = c + v ( or its mirror )
                lo, hi = 0.0, h
                pts = []
                for j in range(9):
                    v = mix(lo, hi, j / 8)
                    u = c + v
                    if cut(v) <= u <= w - cut(v):
                        pts.append((u, v))
                if len(pts) < 2:
                    continue
                f = (lambda u: u) if e > 0 else (lambda u: w - u)
                k.grid(m, [[P(f(u - wide * 0.7), v) for u, v in pts], [P(f(u + wide * 0.7), v) for u, v in pts]], angle=15)

    def railing(self, m, F, s0, s1, y, high=1.1, d=0.2, step=1.15):
        """An openwork balustrade of stone."""
        k = self.k
        L = s1 - s0
        c = (s0 + s1) / 2
        k.box(m, (L, 0.2, 0.34), (c, y, d), F)
        k.box(m, (L, 0.16, 0.26), (c, y + high - 0.16, d), F)
        n = max(1, round(L / step))
        for i in range(n):
            a, b = mix(s0, s1, i / n), mix(s0, s1, (i + 1) / n)
            for p, q in ((a, b), (b, a)):
                k.pipe(m, [F(p, y + 0.15, d), F(q, y + high - 0.12, d)], 0.07, 4, caps=False)

    def blocks(self, F, s0, s1, y0, y1, n, ms=("red", "grey", "trim")):
        """The odd red or grey stone in a golden wall."""
        k = self.k
        for i in range(n):
            w = random.uniform(0.5, 1.5)
            s, y = random.uniform(s0 + 0.8, s1 - 0.8), y0 + 0.42 * int((y1 - y0 - 0.5) * random.random() / 0.42)
            k.poly(self.m[ms[i % len(ms)]], F(s - w / 2, y, 0.045), F(s + w / 2, y, 0.045), F(s + w / 2, y + 0.4, 0.045), F(s - w / 2, y + 0.4, 0.045))


# ------------------------------------------------------------------------ the collegiate church of St Martin
def martin():
    # heading 112: x to the choir ( east ), z to the south, where the transept has its great door.
    b = Ville()
    k, m = b.k, b.m
    G, T, R, D = m["gold"], m["trim"], m["red"], m["grey"]
    LOW, EV, RI = -1.6, 20.5, 29.4
    ZN, ZC, H, A = -1.5, 1.7, 6.2, 13.1

    def pin(F, s, d, y, tall, r=0.4, knobs=3):
        q = F(s, 0, d)
        crocket(k, T, q[0], y, q[2], r, tall, knobs)

    def strut(F, s, steps, tall=5.0, w=1.15):
        buttress(k, G, F, s, w, steps)
        pin(F, s, steps[-1][2] * 0.5, steps[-1][1] - 1.6, tall)

    def gothic(F, s, y0, y1, half, bars=2):
        lancet(k, T, m["pane"], F, s, y0, y1, half, 0.05, 0.26, bars, tuple(mix(y0, y1, t) for t in (0.36,)))

    # ---- the nave ( x -24 .. -0.5 ): its upper walls, its aisles, the arches flying between
    x0, x1 = -24.4, -0.5
    L, xm = (x1 - x0) / 2, (x0 + x1) / 2
    for side in (-1, 1):
        U, W = facing(xm, ZN + side * H, 0, side), facing(xm, ZN + side * A, 0, side)
        wall(k, G, U, -L, L, 9.0, EV, 0, 3.2)
        b.blocks(U, -L, L, 13.5, EV - 0.5, 34)
        wall(k, G, W, -L, L, LOW, 8.6, 0, 3.2)
        b.blocks(W, -L, L, 1.4, 8.4, 60)
        k.box(R, (2 * L, 1.4 - LOW, 0.36), (0, LOW, 0.08), W)
        b.railing(T, U, -L, L, EV, 1.15)
        b.railing(T, W, -L, L, 8.6, 1.0)
        ledge(k, T, U, -L, L, EV - 0.35, 0.35, 0, 0.35)
        ledge(k, T, W, -L, L, 8.3, 0.3, 0, 0.32)
        k.poly(m["tile"], W(-L, 8.7, -0.25), W(L, 8.7, -0.25), W(L, 13.0, -(A - H)), W(-L, 13.0, -(A - H)))
        n = 5
        for i in range(n):
            s = -L + 2 * L * (i + 0.5) / n
            gothic(U, s, 14.0, 19.4, 1.05)
            if not (side > 0 and W(s, 0, 0)[0] > -11.5 and W(s, 0, 0)[0] < -4.5):
                gothic(W, s, 2.8, 7.6, 1.15)
        for i in range(n + 1):
            s = -L + 2 * L * i / n
            x = W(s, 0, 0)[0]
            if x > -1.5 or x < -24:
                continue
            strut(W, s, [(LOW, 4.6, 1.9), (4.6, 9.6, 1.4)], 6.0)
            k.pipe(G, [W(s, 11.4, 0.5), U(s, 16.6, 0.0)], 0.34, 4, caps=False)
            buttress(k, G, U, s, 0.8, [(13.0, EV - 0.4, 0.55)])
            pin(U, s, 0.35, EV - 1.0, 4.2, 0.28)
    # the little chapel with a gable of its own, west of the transept
    F = facing(-7.9, 17.5, 0, 1)
    pierced(k, G, F, -2.8, 2.8, LOW, 9.2, [])
    b.blocks(F, -2.8, 2.8, 1.4, 9.0, 24)
    k.box(R, (5.6, 1.4 - LOW, 0.3), (0, LOW, 0.05), F)
    k.poly(G, F(-2.8, 9.2, 0), F(2.8, 9.2, 0), F(0, 13.8, 0))
    gothic(F, 0, 3.0, 8.4, 1.1)
    for e in (-1, 1):
        k.pipe(T, [F(e * 3.0, 9.0, 0.05), F(0, 14.0, 0.05)], 0.2, 4)
        k.poly(m["green"], F(e * 3.1, 9.0, 0.3), F(e * 3.1, 9.0, -7.0), F(0, 13.95, -7.0), F(0, 13.95, 0.3))
        wall(k, G, facing(-7.9 + e * 2.8, 14.6, e, 0), -2.9, 2.9, LOW, 9.2, 0, 3)
        strut(F, e * 2.75, [(LOW, 4.0, 1.0), (4.0, 7.4, 0.8)], 4.6, 0.8)
    pin(F, 0, 0, 13.0, 3.0, 0.24, 2)

    # ---- the transept, a tall gabled front to each side
    XT, HT = 6.15, 6.65
    for side, Z in ((1, 17.6), (-1, -18.6)):
        F = facing(XT, Z, 0, side)
        TOP = 18.6
        pierced(k, D, F, -HT, HT, LOW, 8.4, [[-2.0, 2.0, LOW, 6.4]])
        b.blocks(F, -HT, -2.6, 0.5, 8.2, 26, ("gold", "red", "gold"))
        b.blocks(F, 2.6, HT, 0.5, 8.2, 26, ("gold", "red", "gold"))
        wall(k, G, F, -HT, HT, 8.4, TOP, 0, 3.0)
        b.blocks(F, -HT, -2.6, 9.8, TOP - 0.4, 30, ("red", "red", "trim"))
        b.blocks(F, 2.6, HT, 9.8, TOP - 0.4, 30, ("red", "red", "trim"))
        # the door, deep, with rings of carving round it and figures over the two leaves
        for i in range(4):
            half = 2.0 - 0.22 * i
            k.grid(T if i % 2 else D, [[*_ogive(F, 0, LOW, 5.9 - 0.25 * i, half, 0.18 - 0.3 * i)], [*_ogive(F, 0, LOW, 5.9 - 0.25 * i, half, -0.12 - 0.3 * i)], [*_ogive(F, 0, LOW, 5.65 - 0.25 * i, half - 0.22, -0.12 - 0.3 * i)]], angle=30)
        _back(k, m["trim"], F, 2.0, LOW, 6.4, 5.9)
        k.poly(T, *_ogive(F, 0, 2.6, 5.0, 1.2, -1.0))
        for s, y, t in ((-0.55, 2.9, 0.95), (0.0, 2.9, 1.0), (0.55, 2.9, 0.95), (0.0, 4.0, 0.72), (-0.35, 4.0, 0.5), (0.35, 4.0, 0.5)):
            k.box(m["gold"], (0.24, t * 0.75, 0.2), (s, y, -0.9), F, 0.75)
            k.ball(m["gold"], t * 0.12, F(s, y + t * 0.86, -0.88), segs=6, rings=4)
        for e in (-1, 1):
            k.poly(m["door"], F(e * 0.08, LOW, -0.98), F(e * 1.2, LOW, -0.98), F(e * 1.2, 2.6, -0.98), F(e * 0.08, 2.6, -0.98))
        k.box(T, (0.2, 2.7 - LOW, 0.2), (0, LOW, -0.92), F)
        # the band over it, the great window, a saint each side
        ledge(k, T, F, -HT, HT, 8.2, 0.35, 0, 0.4)
        b.railing(T, F, -HT, HT, 8.55, 1.0, 0.25)
        great(k, T, m["pane"], F, 0, 9.7, 17.5, 1.95, 4)
        moulded(k, T, F, 0, 9.7, 17.5, 1.95, 0, 0.3, 0.3)
        for e in (-1, 1):
            q = F(e * 4.1, 10.0, 0.35)
            k.box(T, (0.9, 0.5, 0.7), (e * 4.1, 9.6, 0.3), F, 0.9)
            statue(k, T, q, 1.95, math.atan2(side, 0), triangles=300)
            k.poly(m["dark"], *_ogive(F, e * 4.1, 10.0, 12.9, 0.62, 0.03))
            for g in (-1, 1):
                k.pipe(T, [F(e * 4.1 + g * 0.85, 12.3, 0.3), F(e * 4.1, 14.6, 0.3)], 0.12, 4)
                k.box(T, (0.16, 2.4, 0.2), (e * 4.1 + g * 0.8, 10.0, 0.12), F)
            pin(F, e * 4.1, 0.3, 14.1, 1.6, 0.14, 2)
        # its parapet on brackets, and the gable behind
        for i in range(12):
            k.box(T, (0.34, 0.75, 0.6), (-HT + 0.6 + i * (2 * HT - 1.2) / 11, TOP - 0.85, 0.25), F, 0.8)
        k.box(T, (2 * HT + 0.5, 0.35, 0.95), (0, TOP - 0.1, 0.3), F)
        b.railing(T, F, -HT, HT, TOP + 0.2, 1.3, 0.55)
        k.poly(G, F(-HT + 0.6, TOP + 0.2, -0.5), F(HT - 0.6, TOP + 0.2, -0.5), F(0, 25.0, -0.5))
        for e in (-1, 1):
            k.pipe(T, [F(e * (HT - 0.5), TOP + 0.4, -0.45), F(0, 25.2, -0.45)], 0.2, 4)
        k.grid(T, [disc(F, r, -0.42 + o, 0, 21.4, 16) for r, o in ((0.95, 0), (0.95, 0.2), (0.7, 0.2))], True, 25)
        k.poly(m["pane"], *disc(F, 0.7, -0.4, 0, 21.4, 16))
        pin(F, 0, -0.5, 24.4, 2.4, 0.2, 2)
        for e in (-1, 1):
            strut(F, e * (HT - 0.1), [(LOW, 8.4, 1.7), (8.4, 15.0, 1.25), (15.0, TOP, 0.95)], 5.0, 1.35)
            E = facing(XT + e * HT, (Z + ZN + side * H) / 2, e, 0)
            h = abs(Z - ZN - side * H) / 2
            wall(k, G, E, -h, h, LOW, TOP + 0.2, 0, 3.2)
            b.blocks(E, -h, h, 10.0, TOP - 0.4, 24)
            gothic(E, 0, 10.6, 16.8, 1.0)
            b.railing(T, E, -h, h, TOP + 0.2, 1.2)
            s = (Z - side * h * 1.0)
            sgn = 1 if E(1, 0, 0)[2] * side > E(-1, 0, 0)[2] * side else -1
            strut(E, sgn * (h - 0.6), [(LOW, 8.4, 1.5), (8.4, 15.0, 1.1), (15.0, TOP, 0.8)], 5.0, 1.2)
        # its roof runs back to the nave's
        long = abs(Z - ZN) - 0.6
        q = lambda u, v, e: (XT + e * (HT - 0.55) * (1 - v), mix(TOP + 0.25, 25.0, v), Z - side * (0.55 + u))  # noqa: E731,B023
        for e in (-1, 1):
            k.grid(m["tile"], [[q(long * i / 4, v, e) for i in range(5)] for v in (0, 0.5, 1)], angle=15)
            sl = math.hypot(HT - 0.55, 25.0 - TOP)
            lift = lambda u, v, e=e: (lambda p: (p[0] + e * 0.05, p[1] + 0.06, p[2]))(q(u, v / sl, e))  # noqa: E731,B023
            b.lattice(m["glaze"], lift, long, sl, 1.9, 0.17)

    # ---- the choir: a tall lantern of windows over a lower ring of chapels
    XC, XA, HR, r1, r2 = 12.8, 30.4, 6.5, 6.5, 9.6
    nose = lambda r: [(XA + r * math.cos(a) * 1.02, ZC + r * math.sin(a)) for a in (-math.pi / 2, -0.94, -0.314, 0.314, 0.94, math.pi / 2)]  # noqa: E731
    for r, y0, y1, low in ((r2, LOW, 8.2, True), (r1, 7.0, EV, False)):
        line = [(XC, ZC - r)] + nose(r) + [(XC, ZC + r)]
        for i, (a, c) in enumerate(zip(line, line[1:])):
            q = math.dist(a, c)
            F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (c[1] - a[1]) / q, -(c[0] - a[0]) / q)
            straight = i in (0, len(line) - 2)
            bays = 4 if straight else 1
            wall(k, D if low else G, F, -q / 2, q / 2, y0, y1, 0, 3.2)
            b.blocks(F, -q / 2, q / 2, max(1.4, y0 + 4 * (not low)), y1 - 0.4, (40 if low else 60) if straight else 14, ("gold", "red", "gold") if low else ("red", "grey", "trim"))
            if low:
                k.box(R, (q, 1.4 - LOW, 0.3), (0, LOW, 0.06), F)
            ledge(k, T, F, -q / 2, q / 2, y1 - 0.35, 0.35, 0, 0.36)
            b.railing(T, F, -q / 2, q / 2, y1, 1.05)
            for j in range(bays):
                s = -q / 2 + q * (j + 0.5) / bays
                gothic(F, s, 2.6 if low else (9.9 if not straight else 11.0), 6.9 if low else 19.2, 1.0 if low else 1.12, 1 if low else 2)
            for j in range(1, bays):
                s = -q / 2 + q * j / bays
                strut(F, s, [(LOW, 6.4, 1.1)] if low else [(8.0, 13.5, 1.3), (13.5, EV - 0.6, 0.9)], 3.6 if low else 5.4, 0.95)
        for x, z in nose(r):
            d = math.hypot(x - XA, z - ZC)
            strut(facing(x, z, (x - XA) / d, (z - ZC) / d), 0, [(LOW, 6.4, 1.1)] if low else [(8.0, 13.5, 1.5), (13.5, EV - 0.6, 1.0)], 3.6 if low else 5.6, 1.0)
        if low:
            up = [(XC, ZC - r1)] + nose(r1) + [(XC, ZC + r1)]
            k.grid(m["tile"], [[(x, y1 + 0.1, z) for x, z in line], [(x, 10.0, z) for x, z in up]], angle=15)
    # the sacristy in the corner, under a green roof
    F = facing(18.1, 18.4, 0, 1)
    wall(k, m["mauve"], F, -5.3, 5.3, LOW, 7.6, 0, 3.2)
    b.blocks(F, -5.3, 5.3, 0.6, 7.4, 34, ("red", "gold", "grey"))
    wall(k, m["mauve"], facing(23.4, 14.5, 1, 0), -3.9, 3.9, LOW, 7.6, 0, 3.2)
    ledge(k, T, F, -5.3, 5.3, 7.4, 0.3, 0, 0.35)
    gothic(F, -1.6, 2.8, 6.4, 0.72, 1)
    gothic(F, 3.0, 2.8, 6.4, 0.72, 1)
    k.poly(m["door"], F(-4.6, LOW, 0.05), F(-3.2, LOW, 0.05), F(-3.2, 2.4, 0.05), F(-4.6, 2.4, 0.05))
    P = lambda u, v: (12.8 + u, 7.7 + v * 0.78, 18.7 - v * 0.62)  # noqa: E731
    k.grid(m["green"], [[P(0, 0), P(5, 0), P(10.9, 0)], [P(0, 8.6), P(4, 8.6), P(6.6, 8.6)]], angle=15)
    k.poly(m["green"], (23.7, 7.7, 18.7), (23.7, 7.7, 10.4), (19.4, 14.4, 10.4), (19.4, 14.4, 13.37))
    lift = lambda u, v: (P(u, v)[0], P(u, v)[1] + 0.05, P(u, v)[2] + 0.05)  # noqa: E731
    b.lattice(m["glaze"], lift, 10.9, 8.6, 1.5, 0.15, gap=lambda v: v * 0.5)
    for u in (3.0, 7.2):
        q = P(u, 2.6)
        k.box(m["paint"], (0.8, 0.5, 0.7), (q[0], q[1], q[2] - 0.2))
    # ---- the long roof, its diamonds, its hipped end over the choir
    slope = math.hypot(H + 0.2, RI - EV)
    apex = XA + 0.6
    for side in (-1, 1):
        def at(u, v, o=0.0, side=side):
            x = -24.4 + u
            t = v / slope
            zz = ZN if x < 0 else ZC if x > XC else mix(ZN, ZC, x / XC)
            return (x, mix(EV + 0.15, RI, t) + o, zz + side * ((H + 0.1) * (1 - t) + o))
        w = apex + 24.4
        k.grid(m["tile"], [[at(w * i / 14, slope * j / 3) for i in range(15)] for j in range(4)], angle=15)
        b.lattice(m["glaze"], lambda u, v: at(u, v, 0.05), w, slope, 1.7, 0.13)  # noqa: B023
        for i in range(9):
            q = at(4 + i * 6.0, 3.0)
            k.box(m["tile2"], (0.7, 0.6, 1.1), (q[0], q[1], q[2]))
    k.poly(G, (-24.4, EV - 0.5, ZN - H - 0.1), (-24.4, EV - 0.5, ZN + H + 0.1), (-24.4, EV + 0.15, ZN + H + 0.1), (-24.4, RI, ZN), (-24.4, EV + 0.15, ZN - H - 0.1))
    ring = [(x, EV + 0.15, z) for x, z in nose(r1 - 0.05)]
    k.grid(m["tile"], [ring, [(mix(x, apex, 0.55), mix(EV, RI, 0.55), mix(z, ZC, 0.55)) for x, _, z in ring], [(apex, RI, ZC)] * len(ring)], angle=15)
    k.pipe(m["tile2"], [(-24.4, RI + 0.05, ZN), (0, RI + 0.05, ZN), (XC, RI + 0.05, ZC), (apex, RI + 0.05, ZC)], 0.2, 6)
    # ( and the storks' nest at the end of it )
    k.turned(m["beam"], [(0.3, RI + 0.1), (0.9, RI + 0.5), (1.05, RI + 1.0), (0.5, RI + 1.05), (0.0, RI + 0.9)], 9, (apex, 0, ZC), angle=40)

    # ---- the west front: the south tower, the stump of the north one, the door and window between
    X0, X1 = -35.0, -24.4
    xm = (X0 + X1) / 2
    hx = (X1 - X0) / 2
    F = facing(X0 + 0.6, ZN - 1.4, -1, 0)
    pierced(k, G, F, -4.9, 4.9, LOW, 24.0, [[-2.6, 2.6, LOW, 8.4]], 3.2)
    b.blocks(F, -4.9, -2.8, 1.0, 23.0, 40)
    b.blocks(F, 2.8, 4.9, 1.0, 23.0, 40)
    for i in range(4):
        half = 2.6 - 0.26 * i
        k.grid(T if i % 2 else D, [[*_ogive(F, 0, LOW, 7.8 - 0.3 * i, half, 0.2 - 0.32 * i)], [*_ogive(F, 0, LOW, 7.8 - 0.3 * i, half, -0.12 - 0.32 * i)], [*_ogive(F, 0, LOW, 7.5 - 0.3 * i, half - 0.26, -0.12 - 0.32 * i)]], angle=30)
    _back(k, T, F, 2.6, LOW, 8.4, 7.8)
    k.poly(T, *_ogive(F, 0, 3.4, 6.7, 1.6, -1.05))
    for e in (-1, 1):
        k.poly(m["door"], F(e * 0.1, LOW, -1.03), F(e * 1.6, LOW, -1.03), F(e * 1.6, 3.4, -1.03), F(e * 0.1, 3.4, -1.03))
        k.pipe(T, [F(e * 3.0, 7.0, 0.35), F(0, 11.4, 0.35)], 0.17, 4)
    k.box(T, (0.24, 3.4 - LOW, 0.24), (0, LOW, -0.96), F)
    pin(F, 0, 0.35, 10.6, 2.4, 0.2, 2)
    great(k, T, m["pane"], F, 0, 10.4, 19.4, 2.2, 4)
    moulded(k, T, F, 0, 10.4, 19.4, 2.2, 0, 0.3, 0.3)
    ledge(k, T, F, -4.9, 4.9, 21.6, 0.35, 0, 0.4)
    b.railing(T, F, -4.9, 4.9, 22.0, 1.1, 0.25)
    k.poly(G, F(-4.7, 24.0, -0.4), F(4.7, 24.0, -0.4), F(0, 31.0, -0.4))
    for i in range(7):
        s = -3.6 + 1.2 * i
        k.box(T, (0.2, max(0.6, 7.0 * (1 - abs(s) / 4.7) - 0.8), 0.24), (s, 24.0, -0.32), F)
    for e in (-1, 1):
        k.pipe(T, [F(e * 4.8, 24.0, -0.3), F(0, 31.2, -0.3)], 0.22, 4)
    pin(F, 0, -0.4, 30.4, 2.6, 0.22, 2)
    # the stump
    cz = -12.7
    for nx, nz, half in ((-1, 0, 4.6), (1, 0, 4.6), (0, -1, hx), (0, 1, hx)):
        F = facing(xm + nx * hx, cz + nz * 4.6, nx, nz)
        wall(k, G, F, -half, half, LOW, 24.4, 0, 3.2)
        b.blocks(F, -half, half, 1.0, 24.0, 44)
        ledge(k, T, F, -half, half, 13.4, 0.35, 0, 0.35)
        ledge(k, T, F, -half, half, 24.2, 0.4, 0, 0.5)
        k.box(R, (2 * half, 1.4 - LOW, 0.3), (0, LOW, 0.06), F)
        if (nx, nz) in ((-1, 0), (0, -1)):
            gothic(F, 0, 15.2, 22.0, 1.05)
            gothic(F, 0, 3.6, 9.6, 1.0)
            for e in (-1, 1):
                strut(F, e * (half - 0.7), [(LOW, 9.0, 2.0), (9.0, 17.0, 1.5), (17.0, 24.6, 1.1)], 2.6, 1.4)
    k.turned(m["tile"], [(4.8 * 1.414, 24.6), (0.05, 28.6)], 4, (xm, 0, cz), turn=math.pi / 4, angle=20)
    # the tower
    cz, B, TOP = 7.6, 4.9, 52.0
    for nx, nz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        for y0, y1, q, grain in ((LOW, 21.0, B, 90), (21.0, 35.0, B - 0.25, 60), (35.0, TOP, B - 0.75, 60)):
            F = facing(xm + nx * (q + (hx - B)), cz + nz * q, nx, nz) if nx else facing(xm, cz + nz * q, 0, nz)
            half = q if nx else q + (hx - B)
            wall(k, G, F, -half, half, y0, y1, 0, 3.2)
            b.blocks(F, -half, half, max(0.8, y0 + 0.4), y1 - 0.8, grain)
            if y0 > 30:
                great(k, T, m["dark"], F, 0, 37.6, 48.8, 1.55, 2)
                moulded(k, T, F, 0, 37.6, 48.8, 1.55, 0, 0.35, 0.35)
                for i in range(9):
                    k.box(m["beam"], (3.0, 0.14, 0.2), (0, 38.0 + i * 0.95, 0.1), F)
                for e in (-1, 1):
                    k.box(T, (0.3, 13.6, 0.3), (e * 2.5, 35.6, 0.1), F)
                    pin(F, e * 2.5, 0.2, 47.6, 3.0, 0.2, 3)
                k.box(T, (2 * half + 0.5, 0.45, 0.6), (0, TOP - 1.3, 0.1), F)
                b.railing(T, F, -half, half, TOP, 1.2, 0.1)
            elif y0 > 10:
                gothic(F, 0, 23.0, 31.4, 1.25)
                ledge(k, T, F, -half - 0.3, half + 0.3, 34.6, 0.45, 0, 0.6)
                b.railing(T, F, -half - 0.3, half + 0.3, 35.0, 1.15, 0.35)
            else:
                ledge(k, T, F, -half, half, 13.8, 0.35, 0, 0.35)
                ledge(k, T, F, -half - 0.2, half + 0.2, 20.7, 0.5, 0, 0.5)
                k.box(R, (2 * half, 1.4 - LOW, 0.3), (0, LOW, 0.06), F)
                if nx < 0:                                     # the plain west door, a round window over it
                    k.poly(m["door"], *_ogive(F, 0, LOW, 4.4, 1.0, 0.06))
                    for e in (-1, 1):
                        k.pipe(T, [F(e * 1.7, 4.0, 0.2), F(0, 7.4, 0.2)], 0.16, 4)
                        k.box(T, (0.3, 4.4 - LOW, 0.3), (e * 1.2, LOW, 0.12), F)
                    k.grid(T, [disc(F, r, o, 0, 10.4, 18) for r, o in ((1.25, 0.02), (1.25, 0.28), (0.85, 0.1))], True, 25)
                    k.poly(m["pane"], *disc(F, 0.85, 0.08, 0, 10.4, 18))
                elif nz > 0:
                    gothic(F, 0, 4.0, 11.0, 0.9, 1)
        for e in (-1, 1):                                      # the buttresses, up to the bells
            F = facing(xm + nx * hx, cz + nz * B, nx, nz)
            half = B if nx else hx
            if (nx > 0 and e * F.t[1] < 0) or nz < 0:
                continue
            buttress(k, G, F, e * (half - 0.8), 1.6, [(LOW, 14.0, 2.2), (14.0, 21.4, 1.7), (21.4, 35.0, 1.2)])
    for ax in (-1, 1):
        for az in (-1, 1):
            x, z = xm + ax * (hx - 0.75), cz + az * (B - 0.75)
            k.turned(G, [(0.95, 34.8), (0.95, 49.8), (1.1, 50.3), (1.45, 50.9), (1.45, 52.0), (1.2, 52.0), (1.2, 51.6), (0, 51.6)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
            k.turned(T, [(1.5, 51.9), (1.6, 52.2), (1.6, 53.0), (1.35, 53.0)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
            crocket(k, T, x, 52.6, z, 0.24, 3.2, 3)
            for i in range(6):
                k.turned(T, [(1.0, 36.6 + 2.2 * i), (1.12, 36.75 + 2.2 * i), (1.0, 36.9 + 2.2 * i)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
    # the round stair on its south-east corner
    k.turned(G, [(1.5, LOW), (1.5, 34.6), (1.7, 35.0), (0, 37.0)], 8, (X1 + 0.3, 0, cz + B - 0.4), turn=math.pi / 8, angle=25)
    for i in range(12):
        F = facing(X1 + 0.3 + 1.42, cz + B - 0.4, 1, 0)
        k.poly(m["dark"], F(-0.1, 2.4 + 2.6 * i, 0.03), F(0.1, 2.4 + 2.6 * i, 0.03), F(0.1, 3.4 + 2.6 * i, 0.03), F(-0.1, 3.4 + 2.6 * i, 0.03))
    # its green cap: a low dome, an open lantern, a needle
    C = m["copper"]
    c = (xm, 0, cz)
    k.poly(m["lead"], *[(xm + a * 4.6, TOP + 0.1, cz + e * 4.0) for a, e in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
    k.turned(C, [(3.6, TOP), (3.7, TOP + 0.5), (3.3, TOP + 1.8), (2.4, TOP + 3.0), (1.75, TOP + 3.7), (1.7, TOP + 4.0), (0, TOP + 4.05)], 8, c, turn=math.pi / 8, angle=30)
    k.turned(C, [(1.9, TOP + 4.0), (1.95, TOP + 4.25), (1.6, TOP + 4.3), (1.6, TOP + 4.9), (0, TOP + 4.9)], 8, c, turn=math.pi / 8, angle=30)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        p = lambda r, y: (xm + math.cos(a) * r, y, cz + math.sin(a) * r)  # noqa: E731,B023
        k.pipe(C, [p(1.45, TOP + 4.8), p(1.4, TOP + 7.6)], 0.13, 5)
        k.pipe(C, [p(1.4, TOP + 7.0), p(1.75, TOP + 8.0), p(1.95, TOP + 9.2)], [0.09, 0.08, 0.03], 4)
    k.turned(m["dark"], [(0.7, TOP + 4.9), (0.7, TOP + 7.6)], 8, c, angle=40)
    k.turned(C, [(1.7, TOP + 7.5), (1.75, TOP + 7.8), (1.1, TOP + 8.5), (0.62, TOP + 9.8), (0.62, TOP + 10.2), (0.8, TOP + 10.35), (0.45, TOP + 10.9), (0.2, TOP + 14.6), (0.1, TOP + 15.4)], 8, c, turn=math.pi / 8, angle=30)
    k.turned(m["gold2"] if "gold2" in m else m["ochre"], [(0.05, TOP + 15.3), (0.42, TOP + 15.7), (0.05, TOP + 16.1)], 8, c, angle=40)
    k.pipe(m["iron"], [(xm, TOP + 16.0, cz), (xm, TOP + 19.0, cz)], 0.06, 4)
    k.box(m["iron"], (0.9, 0.1, 0.1), (xm, TOP + 17.9, cz))
    k.box(m["iron"], (0.06, 0.45, 0.8), (xm, TOP + 18.7, cz))
    return b.node("st-martin-colmar", 16)


def _ogive(F, s, y0, y1, half, d, n=6):
    from europe_flanders import ogive
    return ogive(F, s, y0, y1, half, d, n)


def _back(k, m, F, half, y0, y1, head, n=6):
    """What is left of a square hole round a pointed door."""
    o = _ogive(F, 0, y0, head, half, 0.0, n)
    mid = len(o) // 2
    k.add(m, [F(-half, y1, 0.0), *o[1:mid + 1], F(0, y1, 0.0)], [tuple([0] + list(range(1, mid + 1))), (0, mid, mid + 1)], 20)
    k.add(m, [F(half, y1, 0.0), *o[mid:-1], F(0, y1, 0.0)], [tuple([0] + list(range(len(o) - 1 - mid, 0, -1))), (0, len(o) - mid, 1)], 20)


# ------------------------------------------------------------------------ the old customs house
def koifhus():
    # heading 123.7: x to the square with the fountain, z to the main street. The hall with its stone balustrade, the stair in the
    # corner, the wing with the wooden gallery over three arches, the gabled house that ends it.
    b = Ville()
    k, m = b.k, b.m
    rnd = random.Random(1480)
    W, T, Q = m["render"], m["trim"], m["gold"]
    LOW = -1.4

    def cross(F, s, y, w=1.15, h=1.9, bars=(1, 1), d=0.0, grille=False):
        """A stone window with a cross of stone in it."""
        k.box(Q, (w + 0.5, h + 0.45, 0.12), (s, y - 0.22, d + 0.02), F)
        k.poly(m["pane"], F(s - w / 2, y, d + 0.1), F(s + w / 2, y, d + 0.1), F(s + w / 2, y + h, d + 0.1), F(s - w / 2, y + h, d + 0.1))
        for i in range(1, bars[0] + 1):
            k.box(Q, (0.13, h, 0.12), (s - w / 2 + w * i / (bars[0] + 1), y, d + 0.1), F)
        for i in range(1, bars[1] + 1):
            k.box(Q, (w, 0.12, 0.12), (s, y + h * 0.62 * i / bars[1], d + 0.1), F)
        k.box(Q, (w + 0.6, 0.14, 0.26), (s, y - 0.3, d + 0.12), F)
        if grille:
            for i in range(7):
                k.pipe(m["iron"], [F(s - w / 2 - 0.1 + (w + 0.2) * i / 6, y - 0.1, d + 0.42), F(s - w / 2 - 0.1 + (w + 0.2) * i / 6, y + h + 0.1, d + 0.42)], 0.03, 4, caps=False)
            for i in range(4):
                k.box(m["iron"], (w + 0.3, 0.05, 0.05), (s, y + h * i / 3, d + 0.42), F)
            for e in (-1, 1):
                k.box(m["iron"], (0.05, 0.05, 0.4), (s + e * (w / 2 + 0.1), y, d + 0.22), F)

    # ---- the hall
    X0, X1, Z0, Z1, EV = -16.0, 17.0, 0.7, 15.5, 8.7
    xm, zm, hx, hz = (X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2
    faces = {"s": (facing(xm, Z1, 0, 1), hx), "n": (facing(xm, Z0, 0, -1), hx), "e": (facing(X1, zm, 1, 0), hz), "w": (facing(X0, zm, -1, 0), hz)}
    for F, half in faces.values():
        wall(k, W, F, -half, half, LOW, EV, 0, 3)
        k.box(m["grey"], (2 * half + 0.1, 0.9 - LOW, 0.18), (0, LOW, 0.03), F)
        ledge(k, T, F, -half - 0.2, half + 0.2, EV - 0.3, 0.4, 0, 0.45)
        b.railing(T, F, -half - 0.1, half + 0.1, EV + 0.1, 1.25, 0.25, 0.95)
        n = round(half / 2.2)
        for i in range(n + 1):
            k.box(T, (0.4, 1.5, 0.42), (mix(-half, half, i / n), EV + 0.1, 0.25), F)
    for x, z, a, c in ((X0, Z1, -1, 1), (X1, Z1, 1, 1), (X1, Z0, 1, -1), (X0, Z0, -1, -1)):
        for i in range(12):
            w = 1.1 if i % 2 else 0.7
            y0, y1 = mix(0.6, EV - 0.4, i / 12), mix(0.6, EV - 0.4, (i + 1) / 12) - 0.04
            mm = (Q, m["red"], T)[i % 3]
            k.box(mm, (w, y1 - y0, 0.06), (x - a * w / 2, y0, z + c * 0.02))
            k.box(mm, (0.06, y1 - y0, 1.8 - w), (x + a * 0.02, y0, z - c * (1.8 - w) / 2))
    F = faces["s"][0]                                          # the long side, windows in twos, threes and fours
    ledge(k, T, F, -hx, hx, 4.55, 0.16, 0, 0.14)
    for x in (13.4, 11.9, 10.4, 8.9, 5.6, 4.1, 0.6, -0.9, -2.4, -6.2, -7.7, -11.4, -12.9):
        cross(F, xm - x if F(1, 0, 0)[0] < F(0, 0, 0)[0] else x - xm, 5.4, 1.05, 1.75)
    for x, g in ((13.0, True), (9.2, True), (7.2, False), (4.0, False), (1.6, False), (-5.0, False), (-7.6, False), (-10.2, True), (-13.0, False)):
        cross(F, xm - x if F(1, 0, 0)[0] < F(0, 0, 0)[0] else x - xm, 1.3, 1.1, 1.9, grille=g)

    def gate(F, s, half=1.35, top=3.6):
        k.poly(m["door"], *_ogive(F, s, LOW, top, half, 0.05))
        k.grid(Q, [_ogive(F, s, LOW, top, half, 0.05), _ogive(F, s, LOW, top + 0.1, half + 0.08, 0.22), _ogive(F, s, LOW, top + 0.5, half + 0.42, 0.22), _ogive(F, s, LOW, top + 0.55, half + 0.46, 0.0)], angle=30)
        for i in range(-3, 4):
            k.box(m["beam"], (0.05, top - LOW - 1.2, 0.05), (s + i * half / 3.6, LOW, 0.08), F)
    gate(F, xm + 1.4 if F(1, 0, 0)[0] < F(0, 0, 0)[0] else -1.4 - xm)
    F = faces["e"][0]                                          # its front on the square
    way = 1 if F(1, 0, 0)[2] > F(0, 0, 0)[2] else -1
    for z in (13.6, 10.4, 6.2, 3.6):
        cross(F, way * (z - zm), 5.6, 1.25, 1.8)
    cross(F, way * (12.6 - zm), 1.2, 1.35, 2.3, grille=False)
    cross(F, way * (3.2 - zm), 1.2, 1.2, 2.1)
    gate(F, way * (8.0 - zm), 1.4, 3.7)
    s = way * (5.6 - zm)                                       # a little stone hood on the wall
    k.turned(Q, [(0.05, 3.3), (0.75, 4.0), (0.75, 4.2), (0.1, 4.8)], 8, F(s, 0, 0.1), angle=30)
    k.pipe(m["iron"], [F(way * (14.6 - zm), 4.6, 0.0), F(way * (14.6 - zm), 4.8, 0.9)], 0.04, 4)
    k.box(m["iron"], (0.3, 0.55, 0.3), (way * (14.6 - zm), 4.1, 0.9), F, 0.8)
    F = faces["w"][0]
    for s in (-5, -2.4, 2.4, 5):
        cross(F, s, 5.4, 1.15, 1.8)
    F = faces["n"][0]
    for x in (15.0, 12.6, -9.0, -12.4):
        s = xm - x if F(1, 0, 0)[0] < F(0, 0, 0)[0] else x - xm
        cross(F, s, 5.4, 1.1, 1.8)
        cross(F, s, 1.4, 1.1, 1.8)

    def hipped(x0, x1, z0, z1, y0, y1, inset, base, lines, step=1.35):
        """A hipped roof of patterned tiles, its ridge along x."""
        zc, h = (z0 + z1) / 2, (z1 - z0) / 2
        sl = math.hypot(h, y1 - y0)
        L = x1 - x0
        for e in (-1, 1):
            P = lambda u, v, o=0.0, e=e: (x0 + u, mix(y0, y1, v / sl) + o, zc + e * (h * (1 - v / sl) + o))  # noqa: E731
            k.grid(base, [[P(mix(inset * j / 3, L - inset * j / 3, i / 8), sl * j / 3) for i in range(9)] for j in range(4)], angle=15)
            b.lattice(lines, lambda u, v, P=P: P(u, v, 0.045), L, sl, step, 0.13, gap=lambda v: inset * v / sl)
        sl2 = math.hypot(inset, y1 - y0)
        for e, x in ((-1, x0), (1, x1)):
            P = lambda u, v, o=0.0, e=e, x=x: (x - e * (inset * v / sl2 - o), mix(y0, y1, v / sl2) + o, z0 + u)  # noqa: E731
            k.grid(base, [[P(mix(h * j / 3, 2 * h - h * j / 3, i / 6), sl2 * j / 3) for i in range(7)] for j in range(4)], angle=15)
            b.lattice(lines, lambda u, v, P=P: P(u, v, 0.045), 2 * h, sl2, step, 0.13, gap=lambda v: h * v / sl2)
            for z in (z0, z1):
                k.pipe(m["lime"], [(x, y0, z), (x - e * inset, y1 + 0.05, zc)], 0.14, 5)
        k.pipe(m["lime"], [(x0 + inset, y1 + 0.05, zc), (x1 - inset, y1 + 0.05, zc)], 0.16, 6)
        for x in (x0 + inset, x1 - inset):
            k.turned(m["lead"], [(0.16, y1), (0.1, y1 + 0.7), (0.24, y1 + 0.95), (0.03, y1 + 1.6)], 8, (x, 0, zc), angle=40)
    k.poly(m["lead"], (X0, EV + 0.1, Z0), (X0, EV + 0.1, Z1), (X1, EV + 0.1, Z1), (X1, EV + 0.1, Z0))
    hipped(X0 + 0.9, X1 - 0.9, Z0 + 0.9, Z1 - 0.9, EV + 0.2, 18.6, 5.4, m["tile"], m["glaze"])
    # the clock's little tower on its ridge
    x, z = 8.6, zm
    k.box(m["oxblood"], (1.5, 2.2, 1.5), (x, 17.8, z))
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(x + nx * 0.76, z + nz * 0.76, nx, nz)
        k.poly(m["dial"], *disc(F, 0.55, 0.02, 0, 19.1, 16))
        k.box(m["iron"], (0.06, 0.45, 0.04), (0, 19.1, 0.04), F)
        k.box(m["iron"], (0.32, 0.06, 0.04), (0.14, 19.08, 0.04), F)
    for a in (-1, 1):
        for c in (-1, 1):
            k.pipe(m["iron"], [(x + a * 0.6, 20.0, z + c * 0.6), (x + a * 0.5, 21.3, z + c * 0.5)], 0.06, 4)
    k.turned(m["lead"], [(1.15, 20.0), (0.95, 20.1), (0, 20.1)], 4, (x, 0, z), turn=math.pi / 4, angle=20)
    k.turned(m["lead"], [(1.0, 21.2), (0.8, 21.5), (0.25, 22.2), (0.06, 23.3), (0.02, 24.2)], 8, (x, 0, z), angle=30)
    k.ball(m["ochre"], 0.3, (x, 20.75, z), segs=8, rings=6)

    # ---- the wing and its gallery
    n = (0.964, -0.265)
    F = facing((7.4 + 3.3) / 2, (-3.4 - 18.3) / 2, *n)
    L, DP, FL, EW, RW = 7.7, 8.6, 4.25, 7.5, 13.9
    holes = [(-7.1, -3.1), (-2.2, 1.8), (2.7, 6.7)]
    pierced(k, m["ochre"], F, -L, L, LOW, FL, [[a, c, LOW, 3.7] for a, c in holes], 2.4)
    for a, c in holes:
        mid, half = (a + c) / 2, 1.75
        k.arch(T, F, a, c, LOW, 3.7, mid, half, 1.45, LOW, 3.2, 14, (0.3, 0.1), None, False, m["dark"])
        k.poly(m["dark"], F(a, LOW, -3.15), F(c, LOW, -3.15), F(c, 3.7, -3.15), F(a, 3.7, -3.15))
        k.poly(m["door"], F(mid - 1.3, LOW, -3.1), F(mid + 1.3, LOW, -3.1), F(mid + 1.3, 1.9, -3.1), F(mid - 1.3, 1.9, -3.1))
    for s in (-7.5, -2.65, 2.25, 7.3):                         # stone columns under the gallery's edge
        q = F(s, 0, 0.62)
        k.turned(T, [(0.42, LOW), (0.42, 0.2), (0.3, 0.3), (0.25, 0.5), (0.22, 3.0), (0.3, 3.1), (0.42, 3.35), (0.42, 3.55)], 10, (q[0], 0, q[2]), angle=35)
        k.box(m["beam"], (0.3, 0.4, 1.5), (s, 3.6, 0.6), F)
    k.box(m["beam"], (2 * L, 0.32, 0.3), (0, 3.95, 1.25), F)
    k.box(m["beam"], (2 * L, 0.14, 1.5), (0, FL, 0.65), F)
    k.box(m["beam"], (2 * L, 0.14, 0.16), (0, FL + 1.12, 1.3), F)
    for i in range(52):
        q = F(-L + 0.15 + (2 * L - 0.3) * i / 51, 0, 1.3)
        k.turned(m["beam"], [(0.05, FL + 0.1), (0.09, FL + 0.35), (0.04, FL + 0.6), (0.08, FL + 0.85), (0.05, FL + 1.12)], 4, (q[0], 0, q[2]), angle=40)
    for s in (-7.55, -2.6, 2.4, 7.5):
        k.box(m["beam"], (0.24, EW - FL, 0.24), (s, FL, 1.28), F)
        for e in (-1, 1):
            if abs(s + e) < L:
                k.pipe(m["beam"], [F(s, 6.5, 1.28), F(s + e * 0.9, 7.25, 1.28)], 0.08, 4)
    k.box(m["beam"], (2 * L, 0.26, 0.26), (0, EW - 0.25, 1.28), F)
    wall(k, m["ochre"], F, -L, L, FL, EW, 0, 2.6)
    k.poly(m["beam"], F(-L, EW - 0.02, 0), F(L, EW - 0.02, 0), F(L, EW - 0.02, 1.6), F(-L, EW - 0.02, 1.6))
    for s, w, i in ((-6.0, 1.7, 2), (-1.9, 0.9, 1), (1.4, 0.9, 1), (5.4, 1.7, 2)):
        b.window(F, s, 5.2, w, 1.35, 0.02, Q, (i, 1))
    for s in (-3.7, 3.4):
        k.poly(m["door"], F(s - 0.5, FL + 0.1, 0.04), F(s + 0.5, FL + 0.1, 0.04), F(s + 0.5, 6.6, 0.04), F(s - 0.5, 6.6, 0.04))
        k.box(Q, (1.3, 0.16, 0.1), (s, 6.6, 0.04), F)
    for s in (-6.2, -4.7, -1.4, 0.0, 1.3, 3.7, 5.0, 6.4):      # flowers hanging over the rail
        for i in range(9):
            k.ball(m["leaf"] if i % 3 else m["bloom2"], rnd.uniform(0.14, 0.26), F(s + rnd.uniform(-0.45, 0.45), FL + 1.1 + rnd.uniform(-0.75, 0.35), 1.42 + rnd.uniform(-0.05, 0.16)), segs=5, rings=3)
    # its other side, mauve, with the stair up to the first floor
    G = facing(F(0, 0, -DP)[0], F(0, 0, -DP)[2], -n[0], -n[1])
    wall(k, m["mauve"], G, -L, L, LOW, EW, 0, 2.6)
    for s in (-6.2, -3.6, 1.2, 3.8, 6.2):
        cross(G, s, 5.0, 1.1, 1.6, (1, 1), 0, True)
        if s > 0:
            cross(G, s, 1.0, 1.0, 1.6)
    k.poly(m["door"], G(-1.7, FL, 0.06), G(-0.5, FL, 0.06), G(-0.5, FL + 2.2, 0.06), G(-1.7, FL + 2.2, 0.06))
    k.box(T, (1.8, 0.3, 0.3), (-1.1, FL + 2.2, 0.12), G)
    k.box(m["mauve"], (2.4, FL - LOW, 1.7), (-1.1, LOW, 0.85), G)
    for i in range(14):
        y = FL * (1 - (i + 1) / 14)
        k.box(m["grey"], (0.36, max(0.1, y - LOW), 1.6), (-2.45 - i * 0.33, LOW, 0.85), G)
    for i in range(16):
        s = 0.0 - i * 0.44
        y = FL if s > -2.3 else max(0, FL + (s + 2.3) * FL / 4.6)
        q = G(s, 0, 1.62)
        k.turned(T, [(0.08, y), (0.13, y + 0.3), (0.06, y + 0.6), (0.09, y + 0.85)], 6, (q[0], 0, q[2]), angle=40)
    k.pipe(T, [G(0.1, FL + 0.92, 1.62), G(-2.3, FL + 0.92, 1.62), G(-6.8, 0.98, 1.62)], 0.1, 4)
    # the roof over both
    sl = math.hypot(DP / 2 + 1.0, RW - EW)
    for e in (-1, 1):
        far = (1.7 if e > 0 else 0.7)
        run = DP / 2 + far
        rise = RW - EW + 0.05
        sl = math.hypot(run, rise)
        P = lambda u, v, o=0.0, e=e, run=run, sl=sl: F(-L - 0.3 + u, EW - 0.05 + rise * v / sl + o, -DP / 2 + e * (run * (1 - v / sl) + o))  # noqa: E731,B023
        k.grid(m["tile"], [[P((2 * L + 0.9) * i / 6, sl * j / 3) for i in range(7)] for j in range(4)], angle=15)
        b.lattice(m["glaze"], lambda u, v, P=P: P(u, v, 0.045), 2 * L + 0.9, sl, 1.35, 0.13)
        k.grid(m["beam"], [[P((2 * L + 0.9) * i / 6, 0, o) for i in range(7)] for o in (0.0, -0.22)], angle=15)
        for s in ((-3.4, 2.2) if e > 0 else (0.0,)):
            q = P(s + L + 0.3, sl * 0.45)
            D = F if e > 0 else G
            mid = D.o if hasattr(D, "o") else D(0, 0, 0)
            d = (q[0] - mid[0]) * D.n[0] + (q[2] - mid[2]) * D.n[1]
            t = (q[0] - mid[0]) * D.t[0] + (q[2] - mid[2]) * D.t[1]
            k.box(m["oxblood"], (0.95, 1.0, 1.4), (t, q[1] - 0.2, d - 0.2), D)
            k.poly(m["dark"], D(t - 0.28, q[1] + 0.02, d + 0.51), D(t + 0.28, q[1] + 0.02, d + 0.51), D(t + 0.28, q[1] + 0.62, d + 0.51), D(t - 0.28, q[1] + 0.62, d + 0.51))
            k.turned(m["lime"], [(0.95, q[1] + 0.78), (0.3, q[1] + 1.35), (0.05, q[1] + 1.7), (0.02, q[1] + 2.3)], 4, D(t, 0, d - 0.1), turn=math.pi / 4 + math.atan2(D.n[1], D.n[0]), angle=20)
    k.pipe(m["lime"], [F(-L - 0.3, RW + 0.05, -DP / 2), F(L + 0.6, RW + 0.05, -DP / 2)], 0.16, 6)

    # ---- the stair turret in the corner, plaster below, red timber above, a glazed cap
    c = (8.5, 0, -1.6)
    R = 1.95
    k.turned(m["ochre"], [(R, LOW), (R, 2.4), (R, 5.0), (R, 7.4), (R + 0.3, 7.7), (R + 0.3, 8.0), (0, 8.0)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["paint"], [(R + 0.12, 8.0), (R + 0.12, 10.3)], 8, c, turn=math.pi / 8, angle=20)
    ap = (R + 0.12) * math.cos(math.pi / 8)
    for j in range(8):
        a = TAU * j / 8
        E = facing(c[0] + math.cos(a) * ap, c[2] + math.sin(a) * ap, math.cos(a), math.sin(a))
        h = (R + 0.12) * math.sin(math.pi / 8)
        for p, q in (((-h, 8.1), (h, 8.1)), ((-h, 10.2), (h, 10.2)), ((-h, 9.1), (h, 9.1)), ((-h + 0.06, 8), (-h + 0.06, 10.3)), ((h - 0.06, 8), (h - 0.06, 10.3))):
            b.bar(E, p, q, 0.2, 0.06, m["oxblood"])
        if j % 2:
            b.bar(E, (-h, 8.1), (h, 9.1), 0.14, 0.05, m["oxblood"])
            b.bar(E, (h, 8.1), (-h, 9.1), 0.14, 0.05, m["oxblood"])
        b.window(E, 0, 9.18, 0.72, 0.85, 0.02, m["oxblood"], (1, 0), sill=False)
    k.turned(m["beam"], [(R + 0.15, 10.2), (R + 0.6, 10.35), (R + 0.6, 10.5)], 8, c, turn=math.pi / 8, angle=20)
    dome = [(R + 0.62, 10.48), (R + 0.3, 10.8), (R + 0.15, 11.5), (R - 0.35, 12.3), (0.95, 13.0), (0.35, 13.6), (0.16, 14.1)]
    for i, (p, q) in enumerate(zip(dome, dome[1:])):
        for h0, h1, mm in ((0, 0.5, m["lime"]), (0.5, 1, m["green"])):
            k.turned(mm, [(mix(p[0], q[0], h0), mix(p[1], q[1], h0)), (mix(p[0], q[0], h1), mix(p[1], q[1], h1))], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["lead"], [(0.16, 14.0), (0.3, 14.3), (0.1, 14.6), (0.22, 15.0), (0.04, 15.4), (0.02, 16.6)], 8, c, angle=40)
    a = -0.5
    E = facing(c[0] + math.cos(a) * R * 0.98, c[2] + math.sin(a) * R * 0.98, math.cos(a), math.sin(a))   # its carved door
    k.poly(m["door"], E(-0.5, LOW, 0.05), E(0.5, LOW, 0.05), E(0.5, 1.9, 0.05), E(-0.5, 1.9, 0.05))
    for e in (-1, 1):
        k.box(T, (0.2, 2.1 - LOW, 0.24), (e * 0.62, LOW, 0.08), E)
    k.box(T, (1.6, 0.35, 0.34), (0, 2.0, 0.1), E)
    k.poly(T, E(-0.7, 2.35, 0.12), E(0.7, 2.35, 0.12), E(0.45, 2.9, 0.12), E(0.0, 3.3, 0.12), E(-0.45, 2.9, 0.12))
    for y in (4.2, 6.1):
        b.window(E, 0.2, y, 0.55, 1.0, 0.03, Q, (1, 1), sill=False)

    # ---- the gabled house at the wing's end
    F = facing(4.35, -22.6, 0.962, -0.273)
    HG, DG, EG, RG = 4.0, 12.6, 8.4, 15.0
    wall(k, m["ochre"], F, -HG, HG, LOW, EG, 0, 2.6)
    steps = 6
    for i in range(steps):                                     # its stepped gable
        w = HG * (1 - i / steps) + 0.15
        y0, y1 = mix(EG, RG + 0.3, i / steps), mix(EG, RG + 0.3, (i + 1) / steps)
        for z in (0.0, -DG):
            k.box(m["ochre"], (2 * w, y1 - y0, 0.5), (0, y0, z - 0.25), F)
            for e in (-1, 1):
                k.box(T, (HG / steps + 0.1, 0.2, 0.64), (e * (w - HG / steps / 2), y1, z - 0.25), F)
    for e in (-1, 1):
        E = facing(*(lambda q: (q[0], q[2]))(F(e * HG, 0, -DG / 2)), F.t[0] * e, F.t[1] * e)
        wall(k, m["ochre"], E, -DG / 2, DG / 2, LOW, EG, 0, 3)
        k.poly(m["tile"], F(e * (HG + 0.4), EG - 0.2, -0.4), F(e * (HG + 0.4), EG - 0.2, -DG + 0.4), F(0, RG - 0.4, -DG + 0.4), F(0, RG - 0.4, -0.4))
    k.poly(m["ochre"], F(-HG, LOW, -DG), F(HG, LOW, -DG), F(HG, EG, -DG), F(-HG, EG, -DG))
    for i in range(10):
        for e in (-1, 1):
            k.box((Q, m["red"], T)[i % 3], (0.9 if i % 2 else 0.6, 0.78, 0.07), (e * (HG - (0.45 if i % 2 else 0.3)), 0.4 + i * 0.8, 0.02), F)
    for s in (-1.8, 1.7):
        cross(F, s, 1.2, 1.7, 1.9, (2, 1))
        cross(F, s, 5.0, 1.7, 1.9, (2, 1))
    cross(F, 0, 9.4, 1.3, 1.5)
    cross(F, 0, 12.2, 0.8, 1.0, (1, 0))
    ledge(k, T, F, -HG, HG, 4.3, 0.2, 0, 0.18)
    ledge(k, T, F, -HG, HG, EG - 0.1, 0.2, 0, 0.18)
    b.chimney(*(lambda q: (q[0], q[2]))(F(1.6, 0, -6.0)), 13.0, 16.4, 0.7, 1.1)
    return b.node("koifhus", 12)


# ------------------------------------------------------------------------ the Pfister house
def pfister():
    # heading 110: x to the lane that runs to the church, z to the merchants' street; the corner with the oriel is at + x, + z.
    b = Ville()
    k, m = b.k, b.m
    rnd = random.Random(1537)
    T, Q, W = m["trim"], m["gold"], m["beam"]
    LOW, F1, F2, EV, RI = -1.0, 3.7, 7.0, 9.8, 17.6
    X0, X1, Z0, Z1 = -4.4, 4.4, -6.2, 5.8
    xm, zm, hx, hz = (X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2
    E, S = facing(X1, zm, 1, 0), facing(xm, Z1, 0, 1)
    ez = 1 if E(1, 0, 0)[2] > E(0, 0, 0)[2] else -1             # which way each wall's s runs
    sx = 1 if S(1, 0, 0)[0] > S(0, 0, 0)[0] else -1
    # the ground floor: golden stone, wide round arches with the shop in them
    for F, half, arches in ((E, hz, [ez * v for v in (-4.2, -1.0, 2.2)]), (S, hx, [sx * v for v in (-0.6, 2.2)])):
        r = 1.2 if F is E else 1.05
        pierced(k, Q, F, -half, half, LOW, F1, [[c - r - 0.15, c + r + 0.15, LOW, 3.3] for c in arches], 2.4)
        for c in arches:
            k.arch(T, F, c - r - 0.15, c + r + 0.15, LOW, 3.3, c, r, 3.0 - r, LOW, 0.7, 12, (0.24, 0.1), None, False, T)
            k.poly(m["pane"], F(c - r - 0.1, LOW, -0.6), F(c + r + 0.1, LOW, -0.6), F(c + r + 0.1, 3.3, -0.6), F(c - r - 0.1, 3.3, -0.6))
            for i in (-1, 0, 1):
                k.box(W, (0.1, 3.3 - LOW, 0.1), (c + i * r * 0.62, LOW, -0.55), F)
            k.box(W, (2 * r, 0.5 - LOW, 0.12), (c, LOW, -0.54), F)
            k.box(W, (2 * r, 0.12, 0.1), (c, 2.3, -0.54), F)
        ledge(k, T, F, -half, half, F1 - 0.12, 0.26, 0, 0.24)
        # the first floor: windows in stone, faded paintings between them
        wall(k, m["paint"], F, -half, half, F1, F2, 0, 2.6)
        for i, s in enumerate([ez * v for v in (-4.6, -1.9, 0.9)] if F is E else [sx * v for v in (0.4,)]):
            k.box(T, (1.9, 2.0, 0.14), (s, 4.5, 0.02), F)
            b.window(F, s, 4.75, 1.5, 1.45, 0.07, T, (2, 1))
            k.box(T, (2.1, 0.2, 0.3), (s, 6.5, 0.1), F)
        for s in ([ez * v for v in (-5.75, -3.25, -0.5, 2.5)] if F is E else [sx * v for v in (-1.1, 1.8)]):
            q = lambda a, c, e, g, mm, o: k.poly(mm, F(s + a, c, o), F(s + e, c, o), F(s + e, g, o), F(s + a, g, o))  # noqa: E731,B023
            q(-0.42, 4.1, 0.42, 6.6, m["rose"], 0.03)
            q(-0.32, 4.2, 0.32, 6.5, m["ochre"], 0.045)
            k.poly(m["blue"], *disc(F, 0.27, 0.06, s, 5.9, 12))
            k.ball(m["paint"], 0.13, F(s, 5.92, 0.05), segs=6, rings=4)
            k.box(m["rose"], (0.3, 0.9, 0.05), (s, 4.4, 0.05), F, 0.6)
        q = [F(-half, 6.72, 0.03), F(half, 6.72, 0.03), F(half, 6.95, 0.03), F(-half, 6.95, 0.03)]
        k.poly(m["rose"], *q)
        # the second: a gallery all along, posts, balusters, flowers
        wall(k, m["ochre"], F, -half, half, F2, EV, -0.9, 2.6)
        for s in ([-4.4, -1.4, 1.6] if F is E else [-2.2, 0.9]):
            b.window(F, s, 7.95, 1.3, 1.25, -0.88, W, (2, 1))
        n = round(2 * half / 0.24)
        k.box(W, (2 * half + 0.8, 0.26, 1.3), (0, F2 - 0.05, -0.2), F)
        k.box(W, (2 * half + 0.8, 0.13, 0.16), (0, F2 + 1.1, 0.34), F)
        for i in range(n):
            p = F(-half - 0.3 + (2 * half + 0.6) * (i + 0.5) / n, 0, 0.34)
            k.turned(W, [(0.045, F2 + 0.2), (0.075, F2 + 0.45), (0.035, F2 + 0.65), (0.07, F2 + 0.85), (0.045, F2 + 1.1)], 4, (p[0], 0, p[2]), angle=40)
        posts = 5 if F is E else 3
        for i in range(posts + 1):
            s = mix(-half - 0.25, half + 0.25, i / posts)
            k.box(W, (0.2, EV - F2 - 0.1, 0.2), (s, F2 + 0.1, 0.34), F)
            for e in (-1, 1):
                if abs(s + e * 0.7) < half + 0.3:
                    k.pipe(W, [F(s, 9.1, 0.34), F(s + e * 0.6, 9.65, 0.34)], 0.06, 4)
            k.pipe(W, [F(s, 6.3, 0.02), F(s, 6.95, 0.4)], 0.09, 4)
        k.box(W, (2 * half + 0.8, 0.2, 0.22), (0, EV - 0.2, 0.34), F)
        for i in range(5 if F is E else 3):
            s = mix(-half, half, (i + 0.5) / (5 if F is E else 3))
            for j in range(12):
                k.ball(m["leaf"] if j % 3 == 0 else m["bloom"], rnd.uniform(0.1, 0.19), F(s + rnd.uniform(-0.7, 0.7), F2 + 1.05 + rnd.uniform(-0.3, 0.3), 0.5 + rnd.uniform(-0.03, 0.12)), segs=5, rings=3)
    for F, half in ((facing(X0, zm, -1, 0), hz), (facing(xm, Z0, 0, -1), hx)):
        wall(k, m["ochre"], F, -half, half, LOW, EV, 0, 3)
    # the oriel on the corner, stone, then timber, then a point
    c = (X1 + 0.1, 0, Z1 + 0.1)
    R = 1.35
    k.turned(T, [(0.1, 2.3), (0.55, 2.8), (0.9, 3.3), (R, 3.75), (R + 0.1, 3.95), (R + 0.1, 4.1), (R, 4.15)], 8, c, turn=math.pi / 8, angle=30)
    k.turned(m["paint"], [(R, 4.1), (R, 7.0)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(T, [(R, 6.8), (R + 0.22, 6.95), (R + 0.22, 7.15), (R, 7.2)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["oxblood"], [(R, 7.15), (R, 10.1)], 8, c, turn=math.pi / 8, angle=20)
    ap, h = R * math.cos(math.pi / 8), R * math.sin(math.pi / 8)
    for j in range(8):
        a = TAU * j / 8
        G = facing(c[0] + math.cos(a) * ap, c[2] + math.sin(a) * ap, math.cos(a), math.sin(a))
        if j in (4, 5, 3) and math.cos(a) < -0.5 and math.sin(a) < 0.1:
            continue
        b.window(G, 0, 4.95, 0.78, 1.5, 0.02, T, (1, 1))
        k.box(m["rose"], (0.7, 0.45, 0.05), (0, 4.35, 0.02), G)
        b.window(G, 0, 8.2, 0.78, 1.3, 0.02, m["ochre"], (1, 1))
        k.box(m["ochre"], (0.7, 0.6, 0.05), (0, 7.35, 0.02), G)
        for e in (-1, 1):
            k.box(T, (0.12, 2.6, 0.12), (e * h, 4.2, 0), G)
            k.box(m["ochre"], (0.1, 2.8, 0.1), (e * h, 7.2, 0), G)
    k.turned(m["tile"], [(R + 0.45, 10.0), (R + 0.1, 10.6), (0.65, 12.2), (0.1, 14.4)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["lead"], [(0.14, 14.2), (0.24, 14.6), (0.06, 14.9), (0.02, 16.0)], 8, c, angle=40)
    # the stair in its eight-sided tower on the street
    c = (-2.4, 0, 6.0)
    R = 1.55
    k.turned(Q, [(R, LOW), (R, 3.6), (R + 0.1, 3.7), (R + 0.1, 3.95), (R, 4.0)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["paint"], [(R, 4.0), (R, 7.5), (R, 11.6)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(T, [(R, 11.4), (R + 0.3, 11.7), (R + 0.3, 11.95)], 8, c, turn=math.pi / 8, angle=20)
    ap = R * math.cos(math.pi / 8)
    for j in range(8):
        a = TAU * j / 8
        G = facing(c[0] + math.cos(a) * ap, c[2] + math.sin(a) * ap, math.cos(a), math.sin(a))
        for i, y in enumerate((4.4, 6.9, 9.4)):
            if (i + j) % 2 == 0:
                b.window(G, 0, y + 0.3 * (j % 3), 0.55, 1.1, 0.02, T, (1, 1), sill=False)
        if j == 2:
            k.poly(m["door"], *_ogive(G, 0, LOW, 2.2, 0.48, 0.05))
            k.grid(T, [_ogive(G, 0, LOW, 2.2, 0.48, 0.12), _ogive(G, 0, LOW, 2.4, 0.62, 0.12)], angle=30)
    k.turned(m["tile"], [(R + 0.42, 11.85), (R, 12.6), (0.7, 15.2), (0.08, 18.6)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(m["lead"], [(0.12, 18.4), (0.26, 18.8), (0.05, 19.1), (0.02, 20.2)], 8, c, angle=40)
    # the steep roof: its ridge along the lane, a gable over the merchants' street
    for e in (-1, 1):
        ex = e * (hx + 0.85)
        rows = [(ex, EV - 0.15), (e * hx * 0.72, 12.2), (0, RI)]
        k.grid(m["tile"], [[(xm + x, y, mix(Z0 - 0.2, Z1 + 0.85, i / 5)) for i in range(6)] for x, y in rows], angle=15)
        k.grid(W, [[(xm + ex, EV - 0.15 - o, mix(Z0 - 0.2, Z1 + 0.85, i / 5)) for i in range(6)] for o in (0, 0.22)], angle=15)
        G = facing(xm + e * hx * 0.72, zm, e, 0)
        for s in (-3.0, 0.4, 3.4):
            b.dormer(G, s, 12.0, 0.7, 1.15, 1.1, m["ochre"], m["tile"])
        b.dormer(facing(xm + e * hx * 0.42, zm, e, 0), -1.4, 14.2, 0.6, 0.8, 0.8, m["ochre"], m["tile"])
    for z, d in ((Z1 - 0.2, 1), (Z0, -1)):
        G = facing(xm, z, 0, d)
        k.poly(m["ochre"], G(-hx, EV - 0.1, 0), G(hx, EV - 0.1, 0), G(hx * 0.72, 12.2, 0), G(0, RI - 0.1, 0), G(-hx * 0.72, 12.2, 0))
        if d > 0:
            for a, q in (((-hx, EV + 0.1), (hx, EV + 0.1)), ((-hx * 0.72, 12.2), (hx * 0.72, 12.2)), ((-1.7, 14.6), (1.7, 14.6)), ((0, EV), (0, 17.2)), ((-1.8, EV), (-1.8, 14.4)), ((1.8, EV), (1.8, 14.4)), ((-1.8, EV + 0.1), (-3.2, 12.1)), ((1.8, EV + 0.1), (3.2, 12.1)), ((0, 12.2), (-1.7, 14.5)), ((0, 12.2), (1.7, 14.5))):
                b.bar(G, a, q, 0.2, 0.06, m["oxblood"])
            for s in (-0.9, 0.9):
                b.window(G, s, 10.4, 0.85, 1.25, 0.03, W, (1, 1))
            b.window(G, 0.75, 12.6, 0.7, 1.1, 0.03, W, (1, 1))
            b.window(G, -0.75, 12.6, 0.7, 1.1, 0.03, W, (1, 1))
    k.pipe(m["tile2"], [(xm, RI + 0.02, Z0 - 0.2), (xm, RI + 0.02, Z1 + 0.85)], 0.15, 6)
    b.chimney(-1.6, -3.0, 14.6, 18.8, 0.7, 0.9)
    return b.node("maison-pfister", 8)


BUILD = {"st-martin-colmar": martin, "koifhus": koifhus, "maison-pfister": pfister}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1575)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

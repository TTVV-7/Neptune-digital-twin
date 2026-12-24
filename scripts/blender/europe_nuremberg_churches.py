"""Nuremberg's churches and its Beautiful Fountain for City Drive, as europe.py: Our Lady's on the market, St Lawrence's, St Sebald's.
  python europe_nuremberg_churches.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_nuremberg import Noris  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, rose  # noqa: E402

FLAT = lambda s, y, d: (s, y)  # noqa: E731


class Kirk(Noris):
    def __init__(self, stone="nst", trim="ntr"):
        super().__init__()
        self.W, self.Q = self.m[stone], self.m[trim]
        self.m["door"] = mat("nu_door", 0x4A3528, 0.8)

    def figure(self, m, F, s, y, h, d=0.0, sides=6):
        """Someone small in a long robe."""
        p = F(s, y, d)
        self.k.turned(self.m[m], [(h * 0.17, 0), (h * 0.14, h * 0.35), (h * 0.17, h * 0.68), (h * 0.06, h * 0.82)], sides, p, angle=40)
        self.k.ball(self.m[m], h * 0.085, (p[0], p[1] + h * 0.9, p[2]), segs=6, rings=4)

    # ---- a wall with a deep pointed porch cut in it
    def portal(self, F, s0, s1, y0, y1, s, top, half, inner, d=0.0, deep=2.2, rings=4, saints=3, doors=2, seed=1, face=None):
        k, m = self.k, self.m
        n = 6
        pts = ogive(FLAT, s, y0, top, half, 0, n)
        ys = [p[1] for p in pts]
        spring = min(y for y in ys if y > y0 + 0.01)
        W = face or self.W
        outer = []
        for a, c in pts:
            if c <= spring + 1e-6:
                outer.append((s0 if a < s else s1, c))
            else:
                u, v = a - s, c - spring
                t = min((s1 - s) / u if u > 1e-6 else 1e9, (s0 - s) / u if u < -1e-6 else 1e9, (y1 - spring) / v if v > 1e-6 else 1e9)
                outer.append((s + u * t, spring + v * t))
        k.grid(W, [[F(a, c, d) for a, c in outer], [F(a, c, d) for a, c in pts]], angle=10)
        for (a, c), (e, g) in zip(outer, outer[1:]):
            if abs(a - e) > 1e-4 and abs(c - g) > 1e-4:
                k.poly(W, F(a, c, d), F(s0 if min(a, e) < s0 + 1e-3 else s1, y1, d), F(e, g, d))
        rows = []
        for i in range(rings):
            t = i / rings
            q, z, h2 = mix(half, inner, t), d - deep * t, mix(top, top - (half - inner) * 1.5, t)
            rows += [ogive(F, s, y0, h2 + 0.02, q, z + (0.22 if i == 0 else 0.0), n), ogive(F, s, y0, h2 - (half - inner) / rings * 0.55, q - (half - inner) / rings * 0.45, z + (0.22 if i == 0 else 0.0), n), ogive(F, s, y0, h2 - (half - inner) / rings * 0.6, q - (half - inner) / rings * 0.5, z - deep / rings * 0.8, n)]
        rows.append(ogive(F, s, y0, top - (half - inner) * 1.5, inner, d - deep, n))
        k.grid(self.Q, rows, angle=20)
        b = d - deep
        t2 = top - (half - inner) * 1.5
        k.poly(self.Q, *ogive(F, s, y0, t2, inner, b, n))
        high = mix(y0, t2, 0.5)
        for i in range(doors):                                                           # the doors, a post between them, the carved field over them
            a, c = mix(s - inner, s + inner, i / doors), mix(s - inner, s + inner, (i + 1) / doors)
            k.poly(m["door"], *ogive(F, (a + c) / 2, y0, high, (c - a) / 2 - 0.22, b + 0.05, 4))
            k.grid(self.Q, [ogive(F, (a + c) / 2, y0, high + g * 1.3, (c - a) / 2 - 0.22 + g, b + u, 4) for g, u in ((0, 0.05), (0, 0.2), (0.18, 0.2), (0.2, 0.04))], angle=25)
        rnd = random.Random(seed)
        for j, y in enumerate((high + 0.5, high + 0.5 + (t2 - high) * 0.3)):
            w = inner * (0.78 if j == 0 else 0.45)
            for i in range(5 if j == 0 else 3):
                self.figure("npale", F, s + mix(-w, w, i / (4 if j == 0 else 2)), y, (t2 - high) * rnd.uniform(0.2, 0.26), b + 0.18, 5)
        for e in (-1, 1):                                                                # saints down both sides
            for i in range(saints):
                t = (i + 0.5) / saints
                self.figure("npale", F, s + e * (mix(half, inner, t) - 0.1), y0 + (spring - y0) * 0.36, min(2.0, (spring - y0) * 0.42), d - deep * t + 0.1)
                k.box(self.Q, (0.5, 0.2, 0.5), (s + e * (mix(half, inner, t) - 0.1), y0 + (spring - y0) * 0.3, d - deep * t + 0.1), F)
                k.box(self.Q, (0.55, 0.6, 0.55), (s + e * (mix(half, inner, t) - 0.1), y0 + (spring - y0) * 0.84, d - deep * t + 0.1), F, 0.3)

    def tracery(self, F, s0, s1, y0, y1, n, d=0.0, back="nst2", w=0.09):
        """A row of tall blind arches, thin ribs between."""
        k = self.k
        g = (s1 - s0) / n
        for i in range(n):
            s = s0 + g * (i + 0.5)
            k.poly(self.m[back], *ogive(F, s, y0, y1, g / 2 - w, d + 0.03, 3))
            k.grid(self.Q, [ogive(F, s, y0, y1 + 0.1, g / 2 - w, d + u, 3) for u in (0.03, 0.16)] + [ogive(F, s, y0, y1 + 0.3, g / 2, d + 0.16, 3)], angle=30)

    # ---- a high nave or choir
    def hall(self, run, eave, top, ridge, rows, inside, base=-2.5, gap=5.0, deep=1.8, tall=6.5, roof="ntile3", bars=2, pins=True, rail=True, seed=3, gables=0.0, ends=(True, True), wide=0.95):
        """run: its corners ( x, z ); ridge: the spot on the ridge over each; rows: its windows' ( foot, head, half width )."""
        k = self.k
        normals = []
        for i, (p, q) in enumerate(zip(run, run[1:])):
            F, h = self.edge(p, q, inside)
            o, u = F(0, 0, 0), F(0, 0, 1)
            normals.append((u[0] - o[0], u[2] - o[2]))
            wall(k, self.W, F, -h, h, base, eave, 0, 4)
            self.speckle(F, -h, h, 0, eave - 1.2, int(h * 9), seed + i, ("blk", "blk2", "npale", "ndark"))
            n = max(1, round(2 * h / gap))
            for j in range(n):
                s = -h + 2 * h * (j + 0.5) / n
                for y0, y1, half in rows:
                    self.pointed(F, s, y0, y1, min(half, h / n - 0.62), 0.0, bars, 0.26)
                if gables:
                    w = min(1.9, h / n - 0.3)
                    y = rows[-1][1] - 0.4
                    k.poly(self.Q, F(s - w, y, 0.3), F(s + w, y, 0.3), F(s, y + gables, 0.3)) if False else None
                    for e in (-1, 1):
                        self.bar(F, (s + e * w, y), (s, y + gables), 0.3, 0.42, self.Q)
                    self.pin(*F(s, 0, 0.2)[::2], y + gables - 0.4, 0.2, 2.6, 2)
                if j:
                    self.buttress(F, -h + 2 * h * j / n, base, eave - 1.4, wide, deep, 0.42, tall, 3, pins)
            for y0, _, _ in rows:
                k.box(self.Q, (2 * h, 0.32, 0.4), (0, y0 - 1.0, 0.1), F)
            if rail:
                self.rail(F, -h, h, eave, 0.05, 1.25, None, 1.5)
            else:
                k.cornice(self.Q, F, -h, h, [(0, eave - 0.7), (0.4, eave - 0.35), (0.45, eave), (0, eave + 0.1)])
        for i, p in enumerate(run):
            if (i == 0 and not ends[0]) or (i == len(run) - 1 and not ends[1]):
                continue
            a, c = normals[max(0, i - 1)], normals[min(i, len(normals) - 1)]
            nx, nz = a[0] + c[0], a[1] + c[1]
            t = math.hypot(nx, nz) or 1
            self.buttress(facing(p[0], p[1], nx / t, nz / t), 0, base, eave - 1.4, wide, deep + 0.2, 0.42, tall, 3, pins)
        for (p, q), (a, c) in zip(zip(run, run[1:]), zip(ridge, ridge[1:])):
            n = max(1, round(math.dist(p, q) / 5))
            k.grid(self.m[roof], [[tuple(mix(v, w, t) for v, w in zip((mix(p[0], q[0], j / n), eave + 0.15, mix(p[1], q[1], j / n)), (mix(a[0], c[0], j / n), top, mix(a[1], c[1], j / n)))) for j in range(n + 1)] for t in (0, 0.33, 0.67, 1)], angle=18)

    # ---- towers
    def shaft(self, cx, cz, half, y0, stages, seed=1, strips=True, skip=None):
        """A square tower, storey on storey: ( its top, what is in it, how far each storey stands in )."""
        k, m = self.k, self.m
        for i, (nx, nz) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
            y, h = y0, half
            for j, (top, what, inn) in enumerate(stages):
                h = half - inn
                F = facing(cx + nx * h, cz + nz * h, nx, nz)
                wall(k, self.W, F, -h, h, y, top, 0, 3.6)
                hidden = skip and skip(i, j)
                if not hidden:
                    self.speckle(F, -h, h, max(y, 0), top - 0.7, int((top - y) * 3.4), seed * 50 + i * 9 + j, ("blk", "ndark", "blk2", "npale"))
                k.box(self.Q, (2 * h + 0.5, 0.36, 0.5), (0, top - 0.4, 0.12), F)
                if strips:
                    for e in (-1, 1):
                        k.box(self.W, (1.3, top - y - 0.4, 0.35), (e * (h - 0.65), y, 0.12), F)
                if not hidden:
                    a, c = max(y, 0) + (top - max(y, 0)) * 0.2, top - (top - max(y, 0)) * 0.16
                    if what == "one":
                        k.box(self.Q, (2.6, 0.25, 0.4), (0, a - 0.3, 0.1), F)
                        self.pointed(F, 0, a, c, 0.85, 0.02, 1, 0.32)
                    elif what == "two":
                        for s in (-1.5, 1.5):
                            self.pointed(F, s, a, c, 0.72, 0.02, 1, 0.24)
                    elif what == "big":
                        self.pointed(F, 0, a - 0.6, c + 0.4, min(1.9, h - 1.9), 0.02, 3, 0.36)
                    elif what == "grille":
                        w = h - 1.75
                        self.rect(self.Q, F, -w - 0.35, w + 0.35, a - 0.65, c + 0.65, 0.05)
                        self.rect("dark", F, -w, w, a - 0.3, c + 0.3, 0.07)
                        for q in range(1, 6):
                            self.rect(self.Q, F, mix(-w, w, q / 6) - 0.09, mix(-w, w, q / 6) + 0.09, a - 0.3, c + 0.3, 0.12)
                        for q in range(1, 6):
                            v = mix(a - 0.3, c + 0.3, q / 6)
                            self.rect(self.Q, F, -w, w, v - 0.09, v + 0.09, 0.11)
                    elif what == "blind":
                        self.tracery(F, -h + 1.5, h - 1.5, a - 0.5, c + 0.4, 4, 0.02)
                    elif what == "slit":
                        self.opening(F, 0, a, 0.4, min(1.6, c - a), "ntr", 0, (0, 0), "dark")
                    elif what == "frieze":
                        self.tracery(F, -h + 1.4, h - 1.4, c - 1.3, c + 0.2, 8, 0.02, w=0.05)
                y = top

    def crown(self, cx, cz, r, y0, y1, gab, tip, band=False, ball=True):
        """The eight-sided top of a tower, eight little copper gables and a needle out of them."""
        k, m = self.k, self.m
        k.turned(self.W, [(r, y0), (r, y1)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
        ap = r * math.cos(TAU / 16)
        w = r * math.sin(TAU / 16)
        for i in range(8):
            a = TAU * i / 8
            F = facing(cx + ap * math.cos(a), cz + ap * math.sin(a), math.cos(a), math.sin(a))
            self.pointed(F, 0, y0 + (y1 - y0) * 0.22, y1 - (y1 - y0) * 0.1, w * 0.46, 0.0, 1, 0.2, True, "dark")
            k.poly(m["ncop2"], F(-w, y1, 0.18), F(w, y1, 0.18), F(0, y1 + gab, 0.18))
            for e in (-1, 1):
                k.poly(m["ncop"], F(e * w * 1.08, y1 - 0.1, 0.3), F(0, y1 + gab + 0.25, 0.3), F(0, y1 + gab, -ap * 0.62), F(e * w * 0.5, y1, -ap * 0.45))
            c = a + TAU / 16
            k.pipe(self.Q, [(cx + (r - 0.1) * math.cos(c), y1 - 0.4, cz + (r - 0.1) * math.sin(c)), (cx + (r + 0.9) * math.cos(c), y1 - 0.1, cz + (r + 0.9) * math.sin(c))], 0.12, 4)
        q = r * 0.62
        prof = [(q * 1.2, y1), (q, y1 + gab * 0.8), (q * 0.62, mix(y1, tip, 0.36)), (q * 0.3, mix(y1, tip, 0.66)), (0.08, tip)]
        k.turned(m["ncop"], prof, 8, (cx, 0, cz), turn=TAU / 16, angle=20)
        if band:
            for t in (0.42, 0.5, 0.6, 0.72):
                s = mix(q * 0.62, q * 0.3, (t - 0.36) / 0.3) if t < 0.66 else q * 0.27
                k.turned(m["gold"], [(s + 0.04, mix(y1, tip, t)), (s * 0.86 + 0.05, mix(y1, tip, t + 0.05))], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
        k.pipe(m["iron"], [(cx, tip - 0.6, cz), (cx, tip + 2.6, cz)], 0.07, 5)
        k.ball(m["gold"], 0.5, (cx, tip + 0.5, cz), segs=10, rings=7)
        k.box(m["gold"], (0.9, 0.12, 0.12), (cx, tip + 1.9, cz))


# ------------------------------------------------------------------------ Our Lady's, on the market
def frauen():
    # x to the market ( west ), z to the north; 0 = 49.4540, 11.0781.
    b = Kirk("nst")
    k, m = b.k, b.m
    C, H, X0, X1, EV, TOP = 4.2, 12.7, -23.4, 7.0, 18.0, 33.0
    for e in (-1, 1):                                                                     # the long sides
        F = facing((X0 + X1) / 2, C + e * H, 0, e)
        h = (X1 - X0) / 2
        wall(k, b.W, F, -h, h, -2.5, EV, 0, 4)
        b.speckle(F, -h, h, 0, EV - 1, 150, 3 + e, ("blk", "blk2", "blk3", "npale"))
        for i in range(4):
            s = -h + 2 * h * (i + 0.5) / 4
            b.pointed(F, s, 3.4, 15.4, 1.25, 0, 2, 0.32)
        for i in range(5):
            b.buttress(F, -h + 2 * h * i / 4, -2.5, 14.6, 1.0, 1.9, 0.4, 3.0, 3, False)
            s = -h + 2 * h * i / 4
            k.poly(m["ntile2"], F(s - 0.6, 14.6, 1.5), F(s + 0.6, 14.6, 1.5), F(s + 0.6, 16.6, 0), F(s - 0.6, 16.6, 0))
        k.cornice(b.Q, F, -h, h, [(0, EV - 0.7), (0.5, EV - 0.3), (0.5, EV), (0, EV + 0.1)])
        k.grid(m["ntile"], [[(mix(X0 + 0.3, X1 - 0.3, i / 7), mix(EV, TOP, t), C + e * (H + 0.6) * (1 - t)) for i in range(8)] for t in (0, 0.33, 0.67, 1)], angle=18)
        for i in range(4):
            b.shed(F, -h + 2 * h * (i + 0.5) / 4, EV + 3.4, 2.9, 1.4, 0.7, 2.0, "ntile")

    def steps(F, plain=False):                                                            # a gable in steps, every one with blind arches and a pinnacle
        n, w = 7, 1.6
        wall(k, b.W, F, -H, H, -2.5, EV, 0, 4)
        b.speckle(F, -H, H, 0, EV - 1, 150, 7, ("blk", "blk2", "blk3", "npale"))
        k.box(b.Q, (2 * H + 0.4, 0.4, 0.5), (0, EV - 0.3, 0.12), F)
        for e in (-1, 1):
            for i in range(n):
                a, c = H - w * i, max(0.0, H - w * (i + 1))
                if i == n - 1:
                    c = 0.0
                y1 = EV + 1.5 + 2.05 * i
                s0, s1 = sorted((e * a, e * c))
                wall(k, b.W, F, s0, s1, EV, y1, 0, 4)
                wall(k, b.W, facing(*F((s0 + s1) / 2, 0, -0.7)[::2], *[-(q - p) for p, q in zip(F(0, 0, 0)[::2], F(0, 0, 1)[::2])]), -(s1 - s0) / 2, (s1 - s0) / 2, EV, y1, 0, 4)
                k.box(b.Q, (s1 - s0 + 0.2, 0.26, 1.0), ((s0 + s1) / 2, y1, -0.32), F)
                k.poly(b.W, F(e * a, EV, 0), F(e * a, y1, 0), F(e * a, y1, -0.7), F(e * a, EV, -0.7))
                q = 2 if i < n - 1 else 3
                rows = i + 1 if i < n - 1 else i
                for r in range(rows):
                    y = EV + 0.25 + (y1 - EV - 0.4) * r / rows
                    b.tracery(F, s0 + 0.12, s1 - 0.12, y, EV + 0.25 + (y1 - EV - 0.4) * (r + 1) / rows - 0.32, q, 0.0, "nst2", 0.07)
                p = F(e * (a - 0.12), 0, -0.3)
                b.pin(p[0], p[2], y1, 0.26, 3.3, 2)
    W = facing(X1, C, 1, 0)
    steps(W)
    E = facing(X0, C, -1, 0)
    wall(k, b.W, E, -H, H, -2.5, EV, 0, 4)
    k.poly(b.W, E(-H, EV, 0), E(H, EV, 0), E(0, TOP + 0.4, 0))
    for e in (-1, 1):
        k.pipe(b.Q, [E(e * H, EV, 0.1), E(0, TOP + 0.5, 0.1)], 0.3, 4)
        b.pointed(W, e * 8.6, 3.6, 15.6, 1.15, 0, 2, 0.34)                                 # the tall windows either side of the porch
        for s, d in ((e * (H - 0.4), 2.1),):
            b.buttress(W, s, -2.5, 15.6, 1.3, d, 0.4, 3.0, 3, False)
            k.poly(m["ntr2"], W(s - 0.75, 15.6, 1.7), W(s + 0.75, 15.6, 1.7), W(s + 0.75, 17.6, 0), W(s - 0.75, 17.6, 0))
    # ---- the choir behind
    b.hall([(X0, 10.6), (-27.2, 10.6), (-31.2, 8.0), (-31.2, 1.8), (-27.2, -0.8), (X0, -0.8)], 16.5, 25.5, [(X0, 4.9), (-26, 4.9), (-26.4, 4.9), (-26.4, 4.9), (-26, 4.9), (X0, 4.9)], [(3.4, 14.4, 1.2)], (X0, 4.9), gap=4.4, deep=1.5, rail=False, pins=False, roof="ntile", ends=(False, False))
    # ---- the porch
    P, PH, PX, PY = 3.7, 4.7, 15.2, 11.6
    F = facing(PX, P, 1, 0)
    b.portal(F, -PH, PH, -0.6, PY, 0, 10.4, 3.7, 2.3, 0.0, 1.8, 4, 3, 2, 5)
    wall(k, b.W, F, -PH, PH, -2.5, -0.6, 0, 4)
    for e in (-1, 1):
        G = facing((X1 + PX) / 2, P + e * PH, 0, e)
        h = (PX - X1) / 2
        wall(k, b.W, G, -h, h, -2.5, PY, 0, 3)
        b.speckle(G, -h, h, 0, PY - 1, 40, 21 + e)
        b.pointed(G, 0, 1.6, 8.2, 1.7, 0, 2, 0.35)
        for d in (PX - 0.1, ):
            k.turned(b.Q, [(0.62, -2.5), (0.62, 3.4), (0.5, 3.6), (0.5, 9.4), (0.62, 9.6), (0.62, PY)], 8, (d, 0, P + e * PH), angle=25)
            b.figure("npale", facing(d, P + e * PH, 1, 0), 0, 4.6, 2.0, 0.55)
        b.rail(G, -h, h, PY + 0.3, 0.0, 1.35, None, 1.2)
    b.rail(F, -PH, PH, PY + 0.3, 0.0, 1.35, None, 1.2)
    k.poly(m["ntr2"], (X1, PY + 0.25, P - PH), (PX, PY + 0.25, P - PH), (PX, PY + 0.25, P + PH), (X1, PY + 0.25, P + PH))
    for i in range(9):
        b.figure("npale", F, mix(-PH + 0.5, PH - 0.5, i / 8), PY - 0.95, 0.9, 0.12, 5) if i not in (3, 4, 5) else None
    # ---- the little choir over it, of red stone, its gable with the clock
    R = [(X1, 0.5), (11.4, 0.5), (13.7, 2.2), (13.7, 5.2), (11.4, 6.9), (X1, 6.9)]
    b.W, keep = m["nst3"], b.W
    for p, q in zip(R, R[1:]):
        G, h = b.edge(p, q, (9.5, P))
        wall(k, b.W, G, -h, h, PY, 19.2, 0, 3)
        b.pointed(G, 0, 13.6, 18.4, min(1.1, h - 0.4), 0, 2, 0.24)
        k.box(m["nst3"], (2 * h + 0.2, 0.3, 0.36), (0, 19.0, 0.1), G)
        for s in (-h, h):
            k.box(m["blk3"], (0.42, 7.4, 0.42), (s, PY, 0.06), G)
    G = facing(13.75, P, 1, 0)
    for e in (-1, 1):
        for i, (s, y) in enumerate(((3.3, 19.2), (2.5, 20.8), (1.8, 22.4))):
            g = G(e * s, 0, -0.15 if i else -1.2)
            b.pin(g[0], g[2], y - 0.4, 0.2, 2.6, 2, m=m["blk3"])
        b.bar(G, (e * 3.2, 19.2), (0, 26.2), 0.42, 0.4, m["blk3"])
    k.poly(m["nst3"], G(-3.0, 19.2, 0), G(3.0, 19.2, 0), G(0, 25.9, 0))
    k.poly(m["dark"], *ogive(G, 0, 19.35, 21.6, 0.95, 0.05, 4))                             # the emperor and the seven who chose him, going round at noon
    b.figure("gold", G, 0, 19.7, 1.35, 0.35)
    for i in range(7):
        a = mix(-1.25, 1.25, i / 6)
        b.figure("red2" if i % 2 else "gold", G, a, 19.35, 0.95, 0.75 - 0.18 * abs(a), 5)
    k.box(m["blk3"], (3.6, 0.22, 1.2), (0, 19.15, 0.4), G)
    k.poly(m["gold"], *disc(G, 1.42, 0.12, 0, 23.05, 24))
    k.poly(m["white"], *disc(G, 1.26, 0.14, 0, 23.05, 24))
    for i in range(12):
        a = TAU * i / 12
        b.bar(G, (0.9 * math.cos(a), 23.05 + 0.9 * math.sin(a)), (1.13 * math.cos(a), 23.05 + 1.13 * math.sin(a)), 0.09, 0.02, m["dark"], 0.15)
    b.bar(G, (0, 23.05), (0.35, 23.75), 0.1, 0.03, m["dark"], 0.15)
    b.bar(G, (0, 23.05), (-0.95, 23.35), 0.08, 0.03, m["dark"], 0.15)
    k.ball(m["nblue"], 0.32, G(0, 25.1, 0.15), segs=8, rings=6)                              # the moon over it
    b.pin(13.6, P, 25.9, 0.2, 2.2, 2, m=m["blk3"])
    for e in (-1, 1):
        k.grid(m["ntile"], [[(13.6, 19.2, P + e * 3.3), (X1, 19.2, P + e * 3.3)], [(13.6, 25.8, P), (X1, 25.8, P)]], angle=18)
        c = (8.7, P + e * 6.3)                                                            # the stair turrets
        k.turned(keep, [(1.35, -2.5), (1.35, 12.6), (1.5, 12.8), (1.5, 13.3)], 14, (c[0], 0, c[1]), angle=25)
        k.turned(m["ntile2"], [(1.75, 13.2), (0.9, 15.4), (0.06, 18.2)], 14, (c[0], 0, c[1]), angle=30)
        for y in (3.0, 6.5, 10.0):
            g = facing(c[0] + 1.33, c[1], 1, 0)
            b.rect("dark", g, -0.14, 0.14, y, y + 1.0, 0.03)
    b.W = keep
    # ---- the turret on the point of the gable
    T = (X1 - 0.3, C)
    k.turned(b.W, [(1.75, 26.0), (1.75, 31.4), (1.95, 31.6), (1.95, 32.0), (1.55, 32.2), (1.55, 36.2), (1.75, 36.4), (1.75, 36.7), (1.4, 36.9), (1.4, 41.0), (1.75, 41.3)], 8, (T[0], 0, T[1]), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        for ap, y0, y1, w, q in ((1.75, 27.0, 31.0, 0.45, "nst2"), (1.55, 32.6, 35.9, 0.4, "dark"), (1.4, 37.3, 40.7, 0.36, "dark")):
            F = facing(T[0] + ap * math.cos(TAU / 16) * math.cos(a), T[1] + ap * math.cos(TAU / 16) * math.sin(a), math.cos(a), math.sin(a))
            b.lancet(F, 0, y0, y1, w, 0.0, q, 0.12, 1)
    k.turned(m["ncop"], [(1.85, 41.2), (1.75, 41.6), (1.35, 42.7), (0.7, 43.5), (0.2, 43.9), (0.1, 44.6)], 12, (T[0], 0, T[1]), angle=35)
    b.vane(T[0], 44.5, T[1], 2.0, 0.3, True, "gold")
    return b.node("frauenkirche-nurnberg", 8.0)


# ------------------------------------------------------------------------ the Beautiful Fountain
def fountain():
    b = Kirk("nst2")
    k, m = b.k, b.m
    O = (0.0, 0.0, 0.0)  # noqa: E741
    G, D = m["gold"], mat("nu_iron", 0x23242A, 0.6, 0.4)
    dk, rd, bl = mat("nu_paintdark", 0x2A2620, 0.7), m["red2"], mat("nu_paintblue", 0x2C4C86, 0.6)
    m["bluepaint"], m["darkpaint"] = bl, dk
    turn = TAU / 16
    for i in range(3):
        r = 6.3 - 0.45 * i
        k.turned(m["npale"], [(r, 0.17 * i - 0.3), (r, 0.17 * (i + 1)), (r - 0.6, 0.17 * (i + 1))], 8, O, turn=turn, angle=20)
    k.turned(m["npale"], [(5.3, 0.51), (3.9, 0.52)], 8, O, turn=turn, angle=20)
    k.turned(m["ntr2"], [(4.05, 0.5), (4.05, 0.75), (3.85, 0.9), (3.85, 1.6), (4.1, 1.8), (4.1, 2.05), (3.6, 2.05), (3.6, 1.75)], 8, O, turn=turn, angle=20)
    k.turned(mat("nu_pool", 0x3E6A72, 0.08, 0.1), [(3.65, 1.82), (0, 1.82)], 8, O, turn=turn, angle=60)
    # the iron fence, a net of bars between its posts
    r = 5.0
    ap, w = r * math.cos(turn), r * math.sin(turn)
    for i in range(8):
        a = TAU * i / 8
        F = facing(ap * math.cos(a), ap * math.sin(a), math.cos(a), math.sin(a))
        for y, q in ((0.62, 0.1), (1.6, 0.07), (2.55, 0.1)):
            k.box(D, (2 * w, q, q), (0, y, 0), F)
        n = 7
        for j in range(-3, n):
            for e in (-1, 1):
                p0, p1 = -w + 2 * w * j / n, -w + 2 * w * (j + 3) / n
                c0, c1 = max(p0, -w), min(p1, w)
                y = lambda s: 0.7 + 1.85 * (s - p0) / (p1 - p0)  # noqa: E731,B023
                k.pipe(D, [F(e * c0, y(c0), 0), F(e * c1, y(c1), 0)], 0.025, 3)
        for s in (-0.33, 0.33):                                                             # iron flowers along its top
            k.pipe(D, [F(s * 2 * w, 2.6, 0), F(s * 2 * w, 3.05, 0), F(s * 2 * w + 0.12, 3.2, 0.1)], 0.03, 3)
            k.ball(D, 0.12, F(s * 2 * w, 3.12, 0), segs=5, rings=3)
        c = a + turn
        k.box(D, (0.16, 2.5, 0.16), (r * math.cos(c), 0.5, r * math.sin(c)))
        k.pipe(D, [(r * math.cos(c), 2.9, r * math.sin(c)), (r * math.cos(c), 3.5, r * math.sin(c))], 0.05, 4)
        k.ball(D, 0.17, (r * math.cos(c), 3.3, r * math.sin(c)), segs=6, rings=4)
    k.turned(m["ntr2"], [(2.1, 1.2), (2.1, 2.3), (2.35, 2.5), (2.35, 2.7), (1.9, 2.8)], 8, O, turn=turn, angle=20)
    # the tower of gold: three storeys of pointed arches, people in them and on their edges
    tones = ("bluepaint", "gold", "red2", "gold")
    for t, (r, y0, y1, big) in enumerate(((1.95, 2.75, 7.6, 1.5), (1.5, 7.6, 11.6, 1.25), (1.08, 11.6, 15.2, 0.95))):
        k.turned(dk, [(r * 0.55, y0), (r * 0.5, y1)], 8, O, turn=turn, angle=20)
        k.turned(G, [(r + 0.12, y0 - 0.02), (r + 0.2, y0 + 0.08), (r + 0.12, y0 + 0.2), (r * 0.5, y0 + 0.22)], 8, O, turn=turn, angle=20)
        ap, w = r * math.cos(turn), r * math.sin(turn)
        top = mix(y0, y1, 0.66)
        for i in range(8):
            a = TAU * i / 8
            F = facing(ap * math.cos(a), ap * math.sin(a), math.cos(a), math.sin(a))
            half = w - 0.1
            k.grid(G, [ogive(F, 0, y0 + 0.2, top, half * 0.86, 0.0, 4), ogive(F, 0, y0 + 0.2, top, half * 0.86, 0.12, 4), ogive(F, 0, y0 + 0.2, top + 0.14, half, 0.1, 4), ogive(F, 0, y0 + 0.2, top + 0.14, half, -0.05, 4)], angle=30)
            gt = top + (y1 - top) * 0.92                                                    # a steep little gable over every arch
            for e in (-1, 1):
                b.bar(F, (e * w, top - 0.45), (0, gt), 0.11, 0.14, G if (i + t) % 2 else rd)
            k.poly(dk, F(-w * 0.75, top - 0.1, -0.02), F(w * 0.75, top - 0.1, -0.02), F(0, gt - 0.15, -0.02))
            k.poly(G, *disc(F, w * 0.2, 0.03, 0, mix(top, gt, 0.3), 8))
            k.ball(G, 0.09, F(0, gt + 0.08, 0.05), segs=5, rings=4)
            b.figure(tones[(i + t) % 4], F, 0, y0 + 0.24, big, -0.1 - 0.05 * t)
            c = a + turn
            p = (r * math.cos(c), r * math.sin(c))
            k.box(dk if i % 2 else rd, (0.16, y1 - y0 - 0.5, 0.16), (p[0], y0 + 0.1, p[1]))
            k.box(G, (0.22, 0.12, 0.22), (p[0], mix(y0, y1, 0.32), p[1]))
            b.pin(p[0], p[1], mix(y0, y1, 0.66), 0.1, (y1 - y0) * 0.62, 3, c, G)
            H = facing(p[0], p[1], math.cos(c), math.sin(c))
            if t < 2:
                k.box(G, (0.3, 0.16, 0.34), (0, y0 + 0.25, 0.2), H)
                b.figure(tones[(i * 3 + t + 1) % 4], H, 0, y0 + 0.42, big * 0.82, 0.24)
                k.box(G, (0.28, 0.42, 0.28), (0, y0 + 0.42 + big * 0.95, 0.2), H, 0.2)
        k.turned(dk, [(r * 0.98, y1 - 0.35), (r * 0.7, y1)], 8, O, turn=turn, angle=20)
    # the needle, leaves up its edges, someone gilt on its point
    k.turned(dk, [(0.62, 15.1), (0.5, 15.4), (0.16, 18.9)], 8, O, turn=turn, angle=20)
    for i in range(8):
        a = TAU * i / 8 + turn
        for j in range(8):
            t = (j + 0.4) / 8
            q, y = mix(0.55, 0.18, t), mix(15.3, 18.9, t)
            k.ball(G, 0.085 - 0.03 * t, (q * math.cos(a), y, q * math.sin(a)), segs=4, rings=3)
    k.turned(G, [(0.18, 18.8), (0.34, 19.0), (0.34, 19.12), (0.1, 19.2)], 8, O, angle=25)
    b.figure("gold", facing(0, 0, 1, 0), 0, 19.15, 0.95)
    return b.node("schoener-brunnen", 7.0)


# ------------------------------------------------------------------------ St Lawrence's
def lorenz():
    # x to the west, where its front is; z to the north; 0 = 49.450997, 11.078655.
    b = Kirk("nst2", "ntr")
    k, m = b.k, b.m
    C, X, TW = -1.6, 44.6, 5.0
    zs = (C - 10.6, C + 10.6)
    # ---- the two towers
    for i, z in enumerate(zs):
        b.shaft(X - TW, z, TW, -2.5, [(8.0, "one", 0.0), (15.4, "slit", 0.05), (22.4, "one", 0.1), (29.2, "one", 0.15), (36.4, "one", 0.2), (43.4, "blind", 0.25), (54.6, "grille", 0.3)], 3 + i, True, lambda f, j, i=i: f == (1 if i == 0 else 3) and j < 5)
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(X - TW + nx * 4.75, z + nz * 4.75, nx, nz)
            b.rail(F, -4.9, 4.9, 54.8, 0.0, 1.4, None, 1.3)
        for ex in (-1, 1):
            for ez in (-1, 1):
                b.pin(X - TW + ex * 4.7, z + ez * 4.7, 54.6, 0.34, 5.6, 3)
                b.buttress(facing(X - TW + ex * 4.3, z + ez * 5.0, 0, ez), 0, -2.5, 20.0, 1.2, 1.5, 0.35, 4.0, 3, True) if (ez > 0) == (i == 1) else None
        for s in (-4.2, 4.2):
            b.buttress(facing(X, z, 1, 0), s, -2.5, 27.0, 1.2, 1.7, 0.36, 5.0, 4, True)
        b.crown(X - TW, z, 3.9, 54.9, 61.4, 4.6, 80.0, i == 1)
    # ---- between them: the great door, the rose, the gable of stone lace
    F = facing(X - 0.4, C, 1, 0)
    h = 5.7
    wall(k, b.W, F, -h, h, -2.5, -0.4, 0, 4)
    b.portal(F, -h, h, -0.4, 16.4, 0, 15.2, 4.9, 2.7, 0.0, 3.2, 5, 4, 2, 9)
    wall(k, b.W, F, -h, h, 16.4, 30.6, 0, 3)
    b.tracery(F, -h + 0.2, h - 0.2, 16.6, 18.4, 14, 0.0, "dark", 0.05)
    k.box(b.Q, (2 * h, 0.4, 0.7), (0, 18.5, 0.2), F)
    rose(k, F, b.Q, m["pane"], 4.6, 24.2, 0.0, 24, 36, 0.0)
    k.grid(b.Q, [disc(F, q, 0.62, 0, 24.2, 36) for q in (1.5, 1.75)], True, 25)
    for i in range(24):                                                                     # the ring of petals round the rose
        a = TAU * i / 24
        k.ball(b.Q, 0.3, F(4.98 * math.cos(a), 24.2 + 4.98 * math.sin(a), 0.5), (1, 1, 1), 5, 3)
    b.rail(F, -h, h, 30.8, 0.1, 1.3, None, 1.1)
    G = facing(X - 1.0, C, 1, 0)
    y0, y1 = 30.6, 44.0
    at = lambda y: h * (y1 - y) / (y1 - y0)  # noqa: E731
    k.poly(m["ndark"], G(-h, y0, 0), G(h, y0, 0), G(0, y1, 0))
    n = 11
    for i in range(n):
        s = mix(-h + 0.5, h - 0.5, i / (n - 1))
        g = y1 - (y1 - y0) * (abs(s) + 0.3) / h
        if g > y0 + 1.0:
            for j in range(max(1, int((g - y0) / 3.0))):
                q = max(1, int((g - y0) / 3.0))
                a, c = mix(y0, g, j / q), mix(y0, g, (j + 1) / q)
                b.lancet(G, s, a + 0.2, c - 0.3, 0.32, 0.02, "dark", 0.1, 0)
            p = G(s, 0, 0.1)
            b.pin(p[0], p[2], g - 1.2, 0.13, 3.0, 2)
    for e in (-1, 1):
        b.bar(G, (e * h, y0), (0, y1 + 0.3), 0.5, 0.5, b.Q)
        for i in range(1, 9):
            y = mix(y0, y1, i / 9)
            k.ball(b.Q, 0.24, G(e * (at(y) + 0.28), y + 0.15, 0.2), (1, 1.3, 1), 5, 3)
    k.turned(b.W, [(0.8, 42.6), (0.8, 46.0), (1.0, 46.2)], 8, (X - 1.4, 0, C), angle=20)
    k.turned(m["ncop"], [(1.1, 46.1), (0.5, 47.6), (0.05, 51.4)], 8, (X - 1.4, 0, C), angle=20)
    # ---- the nave: low aisles, flying arches, high windows
    XN, XE = X - 2 * TW + 0.2, -13.0
    lo, hi = C - 15.4, C + 15.6
    L = (XN - XE) / 2
    mx = (XN + XE) / 2
    for e, z in ((1, hi), (-1, lo)):
        F = facing(mx, z, 0, e)
        wall(k, b.W, F, -L, L, -2.5, 12.4, 0, 4)
        b.speckle(F, -L, L, 0, 11.6, 190, 11 + e, ("blk", "blk2", "npale", "ndark"))
        inner = C + e * 6.0
        d = abs(z - inner)
        for i in range(7):
            s = -L + 2 * L * (i + 0.5) / 7
            b.pointed(F, s, 2.6, 10.6, 1.7, 0, 3, 0.3)
            K = facing(mx, inner, 0, e)
            b.pointed(K, s, 16.0, 21.0, 1.35, 0, 2, 0.28)
        for i in range(8):
            s = -L + 2 * L * i / 7
            b.buttress(F, s, -2.5, 14.4, 1.0, 1.5, 0.4, 5.2, 3, True)
            b.flyer(F, s, 0.4, 14.6, -d + 0.1, 20.6, 0.7) if 0 < i < 7 else None
        K = facing(mx, inner, 0, e)
        wall(k, b.W, K, -L, L, 12.0, 22.6, 0, 4)
        k.cornice(b.Q, K, -L, L, [(0, 22.0), (0.45, 22.3), (0.5, 22.7), (0, 22.8)])
        b.rail(F, -L, L, 12.5, 0.0, 1.0, None, 1.6)
        k.grid(m["ntile"], [[F(mix(-L, L, i / 7), 12.7, 0.0) for i in range(8)], [F(mix(-L, L, i / 7), 15.5, -d) for i in range(8)]], angle=20)
        k.grid(m["ntile"], [[(mix(XE - 1, XN + 1.0, i / 8), mix(22.7, 33.6, t), C + e * 6.5 * (1 - t)) for i in range(9)] for t in (0, 0.5, 1)], angle=18)
    # ---- the great choir
    run = [(-13.0, 17.4), (-24.4, 17.0), (-37.0, 15.6), (-43.2, 11.4), (-46.6, 5.4), (-46.8, -2.0), (-44.4, -8.2), (-39.4, -13.0), (-31.6, -15.6), (-22.4, -16.6), (-13.0, -17.4)]
    rx = [-13.0, -22.0, -30.0, -32.0, -32.4, -32.4, -32.2, -32.0, -29.0, -22.0, -13.0]
    b.hall(run, 24.0, 41.6, [(x, 0.2) for x in rx], [(3.0, 11.2, 1.75), (13.8, 21.6, 1.75)], (-28, 0.2), gap=6.2, deep=1.7, tall=7.5, roof="ntile", bars=3, seed=31, ends=(False, False))
    W = facing(-13.0, 0.0, 1, 0)
    wall(k, b.W, W, -17.4, 17.4, 12.0, 24.0, 0, 4)
    k.poly(b.W, W(-17.4, 24, 0), W(17.4, 24, 0), W(-0.2, 41.8, 0))
    for e in (-1, 1):
        k.pipe(b.Q, [W(e * 17.4, 24.2, 0.1), W(-0.2, 42.0, 0.1)], 0.3, 4)
        F = facing(-22, e * 16.8, 0, e)
        for i in range(5):
            b.shed(F, -7 + 3.5 * i, 27.6, 3.6, 1.6, 0.8, 2.0, "ntile")
    k.turned(m["ncop"], [(0.9, 41.2), (0.9, 43.4), (1.15, 43.6), (0.4, 45.4), (0.05, 49.6)], 8, (-22, 0, 0.2), angle=20)
    return b.node("st-lorenz", 9.0)


# ------------------------------------------------------------------------ St Sebald's
def sebald():
    # x to the west, z to the north; 0 = 49.455273, 11.076439.
    b = Kirk("nst3", "ntr")
    k, m = b.k, b.m
    C, X, TW = -0.7, 37.2, 4.7
    zs = (C - 10.0, C + 10.0)
    for i, z in enumerate(zs):
        b.shaft(X - TW, z, TW, -2.5, [(9.6, None, 0.0), (16.6, "slit", 0.12), (23.4, "slit", 0.2), (30.0, "frieze", 0.28), (37.6, "one", 0.34), (49.4, "big", 0.4)], 5 + i, True, lambda f, j, i=i: f == (1 if i == 0 else 3) and j < 3)
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(X - TW + nx * 4.35, z + nz * 4.35, nx, nz)
            b.tracery(F, -4.0, 4.0, 47.3, 48.8, 10, 0.02, "dark", 0.05)
            b.rail(F, -4.6, 4.6, 49.6, 0.1, 1.5, None, 1.1)
            G = facing(X - TW + nx * 3.7, z + nz * 3.7, nx, nz)
            wall(k, m["nst"], G, -3.7, 3.7, 49.4, 54.0, 0, 4)
            for s in (-1.9, 0, 1.9):
                b.opening(G, s, 51.6, 0.7, 1.1, "ntr", 0, (0, 0), "dark")
            k.box(m["ntr"], (7.9, 0.4, 0.5), (0, 53.7, 0.1), G)
        q = 3.7
        sq = lambda r: [(X - TW + r, z - r), (X - TW + r, z + r), (X - TW - r, z + r), (X - TW - r, z - r)]  # noqa: E731,B023
        if i == 0:
            prof = ((q + 0.5, 53.9), (q * 0.72, 56.4), (q * 0.42, 63.0), (q * 0.18, 70.0), (0.05, 76.6))
            k.grid(m["ncop"], [[(x, y, w) for x, w in sq(r)] for r, y in prof], True, 20)
        else:                                                                               # the north one's spire is open half way, for a lantern
            prof = ((q + 0.5, 53.9), (q * 0.72, 56.2), (q * 0.55, 59.4), (q * 0.55, 59.7))
            k.grid(m["ncop"], [[(x, y, w) for x, w in sq(r)] for r, y in prof], True, 20)
            for x, w in sq(q * 0.45):
                k.box(m["ncop2"], (0.3, 3.0, 0.3), (x, 59.6, w))
            k.box(m["dark"], (1.7, 2.9, 1.7), (X - TW, 59.6, z))
            prof = ((q * 0.62, 62.4), (q * 0.46, 63.4), (q * 0.2, 69.8), (0.05, 76.6))
            k.grid(m["ncop"], [[(x, y, w) for x, w in sq(r)] for r, y in prof], True, 20)
        k.pipe(m["iron"], [(X - TW, 76.0, z), (X - TW, 79.4, z)], 0.07, 5)
        k.ball(m["gold"], 0.45, (X - TW, 77.2, z), segs=10, rings=7)
        F = facing(X, z, 1, 0)
        b.vault(F, 0, -0.5, 1.5, 3.2, 0.36, "ntr2", 1.1, "door", 10)                          # a round-headed door in each tower's foot
        k.box(b.Q, (6.6, 0.5, 0.9), (0, 6.6, 0.4), F)
        out = facing(X - TW, z + (TW if i else -TW), 0, 1 if i else -1)
        for s in (-3.9, 3.9):
            b.buttress(out, s, -2.5, 15.0, 1.2, 1.4, 0.35, 4.0, 3, False)
    # ---- the west choir, eight-sided, between them
    w = 5.2
    R = [(X - 1.0, C - w), (X + 0.6, C - w), (X + 4.6, C - 2.4), (X + 4.6, C + 2.4), (X + 0.6, C + w), (X - 1.0, C + w)]
    for i, (p, q) in enumerate(zip(R, R[1:])):
        F, h = b.edge(p, q, (X - 1, C))
        for a, c, d in ((-2.5, 9.0, 0.3), (9.0, 19.6, 0.12), (19.6, 27.0, 0.0)):
            wall(k, b.W, F, -h - d * 0.3, h + d * 0.3, a, c, d, 3)
            k.box(b.Q, (2 * h + 0.5, 0.34, 0.5), (0, c - 0.35, d + 0.05), F)
        if h > 1.5:
            b.speckle(F, -h, h, 0, 8.6, 26, 61 + i, d=0.32)
            b.speckle(F, -h, h, 9.2, 19, 26, 71 + i, d=0.14)
            b.speckle(F, -h, h, 19.8, 26.4, 20, 81 + i, d=0.02)
            b.pointed(F, 0, 10.6, 18.4, 1.0, 0.12, 1, 0.3)
            b.rounded(F, 0, 21.6, 24.0, 0.55, 0.0, "dark", 0.22)
            b.tracery(F, -h + 0.3, h - 0.3, 25.2, 26.4, 6, 0.0, "nst2", 0.05)
        for s in (-h, h):
            k.box(b.Q, (0.45, 17.6, 0.45), (s, 9.0, 0.1), F)
    tip = (X - 0.4, 35.2, C)
    for p, q in zip(R, R[1:]):
        g = lambda v: (v[0] + (0.6 if v[0] > X else 0), 26.9, C + (v[1] - C) * 1.1)  # noqa: E731
        k.grid(m["ntile"], [[g(p), g(q)], [tuple(mix(u, v, 0.5) for u, v in zip(g(p), tip)), tuple(mix(u, v, 0.5) for u, v in zip(g(q), tip))], [tip, tip]], angle=15)
    k.grid(m["ntile"], [[(X - 2 * TW - 1, 26.9, C - 5.4), (X, 26.9, C - 5.4)], [(X - 2 * TW - 1, 35.2, C), (X, 35.2, C)], [(X - 2 * TW - 1, 26.9, C + 5.4), (X, 26.9, C + 5.4)]], angle=15)
    # ---- the old nave
    XN, XE = X - 2 * TW, -8.0
    L, mx = (XN - XE) / 2, (XN + XE) / 2
    for e in (-1, 1):
        z, inner = C + e * 14.6, C + e * 5.6
        F, K = facing(mx, z, 0, e), facing(mx, inner, 0, e)
        d = abs(z - inner)
        wall(k, b.W, F, -L, L, -2.5, 12.0, 0, 4)
        b.speckle(F, -L, L, 0, 11.4, 150, 15 + e, ("blk", "blk2", "npale", "ndark"))
        wall(k, b.W, K, -L, L, 11.6, 24.4, 0, 4)
        for i in range(6):
            s = -L + 2 * L * (i + 0.5) / 6
            b.pointed(F, s, 3.0, 10.0, 1.5, 0, 3, 0.3)
            for q in (-0.9, 0.9):
                b.rounded(K, s + q, 17.6, 21.4, 0.5, 0.0, "pane", 0.2)
        for i in range(7):
            s = -L + 2 * L * i / 6
            b.buttress(F, s, -2.5, 13.0, 1.0, 1.4, 0.36, 4.4, 3, True)
        k.cornice(b.Q, K, -L, L, [(0, 23.7), (0.45, 24.1), (0.5, 24.5), (0, 24.6)])
        b.rail(F, -L, L, 12.1, 0.0, 1.0, None, 1.6)
        k.grid(m["ntile2"], [[F(mix(-L, L, i / 6), 12.3, 0.0) for i in range(7)], [F(mix(-L, L, i / 6), 16.2, -d) for i in range(7)]], angle=20)
        k.grid(m["ntile2"], [[(mix(XE - 1, XN + 0.6, i / 7), mix(24.5, 34.0, t), C + e * 6.1 * (1 - t)) for i in range(8)] for t in (0, 0.5, 1)], angle=18)
        # the arms of its cross, a bride's door in the northern one
        A = facing(-10.6, C + e * 19.2, 0, e)
        b.portal(A, -4.4, 4.4, -0.4, 13.0, 0, 9.0, 2.6, 1.5, 0.0, 1.6, 3, 2, 1, 19)
        wall(k, b.W, A, -4.4, 4.4, -2.5, -0.4, 0, 4)
        for s in (-4.4, 4.4):
            S = facing(-10.6 + s, C + e * 16.4, 1 if s > 0 else -1, 0)
            wall(k, b.W, S, -2.8, 2.8, -2.5, 13.0, 0, 4)
        k.box(b.Q, (9.2, 0.4, 0.5), (0, 12.7, 0.1), A)
        k.grid(m["ntile2"], [[A(-4.7, 13.1, 0.3), A(4.7, 13.1, 0.3)], [A(-4.7, 16.6, -5.6), A(4.7, 16.6, -5.6)]], angle=20)
    # ---- the high choir, all windows, lace and pinnacles
    run = [(-8.0, 14.4), (-20.0, 14.6), (-31.4, 14.0), (-37.0, 10.4), (-40.2, 5.0), (-40.8, -1.2), (-38.6, -6.8), (-34.2, -11.0), (-27.6, -13.4), (-16.0, -14.2), (-8.0, -14.6)]
    rx = [-8.0, -18.0, -25.0, -27.0, -27.4, -27.4, -27.2, -27.0, -24.0, -16.0, -8.0]
    b.W = m["nst2"]
    b.hall(run, 24.6, 43.0, [(x, 0.0) for x in rx], [(5.0, 20.6, 1.6)], (-22, 0.0), gap=5.8, deep=2.0, tall=8.5, roof="ntile3", bars=3, seed=41, gables=4.4, ends=(False, False))
    W = facing(-8.0, 0.0, 1, 0)
    wall(k, b.W, W, -14.6, 14.4, 11.6, 24.6, 0, 4)
    k.poly(b.W, W(-14.6, 24.6, 0), W(14.6, 24.6, 0), W(0, 43.2, 0))
    for e in (-1, 1):
        k.pipe(b.Q, [W(e * 14.6, 24.8, 0.1), W(0, 43.4, 0.1)], 0.3, 4)
        F = facing(-18, e * 14.4, 0, e)
        for i in range(4):
            b.shed(F, -6 + 4 * i, 28.4, 3.0, 1.6, 0.8, 2.0, "ntile3")
    return b.node("st-sebald", 9.0)


BUILD = {"frauenkirche-nurnberg": frauen, "schoener-brunnen": fountain, "st-lorenz": lorenz, "st-sebald": sebald}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

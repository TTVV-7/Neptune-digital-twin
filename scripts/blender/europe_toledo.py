"""Toledo for City Drive, as europe.py: its two old bridges over the Tagus with their towers, the Alcázar and its four spires, the cathedral, the Puerta de Bisagra.
  python europe_toledo.py OUT id...    ( x out of the front door, z to the right of the map's heading; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import gallery, ogive, wall  # noqa: E402
from europe_mostar import level  # noqa: E402
from europe_segovia import Castile  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def paints():
    return {
        "rub": mat("tl_rubble", 0xA58A68, 0.97), "rub2": mat("tl_rubble2", 0x93795A, 0.98), "bk": mat("tl_trim", 0xB07E58, 0.94), "red": mat("tl_brick", 0xBC7350, 0.93),
        "ash": mat("tl_stone", 0xCBB995, 0.94), "ash2": mat("tl_quoin", 0xDCCDAE, 0.93), "ash3": mat("tl_wall", 0xB9A581, 0.95), "white": mat("tl_pale", 0xE0D8C6, 0.92), "white2": mat("tl_front", 0xD3C9B5, 0.93),
        "ptile": mat("tl_tile", 0xB46E4C, 0.92), "otile": mat("tl_tile2", 0xAC8363, 0.93), "slate": mat("tl_slate", 0x3F4650, 0.7), "slate2": mat("tl_lead", 0x565E68, 0.65), "cobble": mat("tl_paving", 0xA59C8B, 0.95),
        "lawn": mat("tl_lawn", 0x5B7440, 0.95), "glaze": mat("tl_glaze", 0x4E8A63, 0.45), "glaze2": mat("tl_glaze2", 0xE6E1CF, 0.5), "gilt": mat("tl_gilt", 0xC79A3E, 0.45, 0.6),
        "cath": mat("tc_stone", 0xD3C5A9, 0.94), "cath2": mat("tc_quoin", 0xE0D4BB, 0.93), "cath3": mat("tc_wall", 0xBFB094, 0.95), "tow": mat("tc_front", 0xBDAE94, 0.95), "tow2": mat("tc_pale", 0xD0C3AA, 0.93),
    }


class Toledo(Castile):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["cath"], self.m["cath2"]

    # ---- walls of rough stone in boxes of brick, as all the old town's are
    def toledan(self, F, s0, s1, y0, y1, d=0.0, step=1.25, m="rub"):
        wall(self.k, self.m[m], F, s0, s1, y0, y1, d, 4)
        n = max(1, round((y1 - y0) / step))
        for i in range(1, n):
            y = mix(y0, y1, i / n)
            c = max(1, round((s1 - s0) / 6))
            self.k.grid(self.m["bk"], [[F(mix(s0, s1, j / c), y + v, d + 0.035) for j in range(c + 1)] for v in (-0.1, 0.1)], angle=20)

    def prism(self, m, pts, y0, y1, lid=None, step=4.0, bands=0, d=0.0):
        """Upright walls round a run of ( x, z ) corners; bands: a course of brick every so many metres."""
        k = self.k
        n = len(pts)
        cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
        for i in range(n):
            a, c = pts[i], pts[(i + 1) % n]
            l = math.dist(a, c)
            if l < 1e-3:
                continue
            nx, nz = (c[1] - a[1]) / l, -(c[0] - a[0]) / l
            mx, mz = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
            if (mx - cx) * nx + (mz - cz) * nz < 0:
                nx, nz = -nx, -nz
            F = facing(mx, mz, nx, nz)
            if bands:
                self.toledan(F, -l / 2, l / 2, y0, y1, d, bands, m)
            else:
                wall(k, self.m[m], F, -l / 2, l / 2, y0, y1, d, step)
        if lid:
            k.poly(self.m[lid], *[(x, y1, z) for x, z in pts])

    def merlons(self, pts, y, m="rub", cap="bk", w=0.95, gap=0.85, high=1.7, thick=0.6, sill=0.7, closed=True):
        """A parapet with teeth, each under its little pointed cap, round a run of corners."""
        k = self.k
        n = len(pts)
        cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
        for i in range(n if closed else n - 1):
            a, c = pts[i], pts[(i + 1) % n]
            l = math.dist(a, c)
            if l < 0.4:
                continue
            nx, nz = (c[1] - a[1]) / l, -(c[0] - a[0]) / l
            if ((a[0] + c[0]) / 2 - cx) * nx + ((a[1] + c[1]) / 2 - cz) * nz < 0:
                nx, nz = -nx, -nz
            F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, nx, nz)
            k.box(self.m[m], (l, sill, thick), (0, y, -thick / 2), F)
            q = max(1, round((l + gap) / (w + gap)))
            for j in range(q):
                s = 0 if q == 1 else mix(-l / 2 + w / 2, l / 2 - w / 2, j / (q - 1))
                k.box(self.m[m], (w, high - sill, thick), (s, y + sill, -thick / 2), F)
                k.box(self.m[cap], (w + 0.16, 0.5, thick + 0.16), (s, y + high, -thick / 2), F, 0.12)

    # ---- Gothic odds and ends, for the cathedral
    def pin(self, x, z, y, r, tall, knobs=3, turn=math.pi / 4, m=None):
        """A pinnacle: a square shaft, four little gables, a thin spike with leaves off its four edges."""
        k, Q = self.k, m or self.Q
        at = lambda a, q, v: (x + q * math.cos(a), y + v, z + q * math.sin(a))  # noqa: E731
        k.turned(Q, [(r, y), (r, y + tall * 0.3), (r * 1.22, y + tall * 0.32), (r * 1.22, y + tall * 0.345), (r * 0.8, y + tall * 0.36), (0.03, y + tall)], 4, (x, 0, z), turn=turn, angle=20)
        for i in range(4):
            a = turn + TAU * i / 4
            for j in range(knobs):
                t = mix(0.43, 0.88, j / max(1, knobs - 1))
                q = r * 0.8 * (1.0 - t) / 0.64
                e, w = tall * 0.035 + 0.16, 0.12 + 0.13 * r
                c, d = (-math.sin(a) * w, math.cos(a) * w), q + 0.2 + 0.5 * r * (1.08 - t)
                f, o = at(a, q * 0.72, tall * t), at(a, d, tall * t + e)
                k.add(Q, [(f[0] - c[0], f[1], f[2] - c[1]), (f[0] + c[0], f[1], f[2] + c[1]), o, at(a, q * 0.55, tall * t + e * 1.15)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 20)

    def rail(self, F, s0, s1, y, d=0.0, high=1.3, m=None, step=1.7):
        """A pierced parapet."""
        k, Q = self.k, m or self.Q
        ledge(k, Q, F, s0, s1, y - 0.3, 0.4, 0, d + 0.3)
        k.box(Q, (s1 - s0, high, 0.24), ((s0 + s1) / 2, y, d + 0.1), F)
        k.box(Q, (s1 - s0, 0.18, 0.46), ((s0 + s1) / 2, y + high, d + 0.1), F)
        n = max(1, round((s1 - s0) / step))
        for i in range(n):
            c, r, v = mix(s0, s1, (i + 0.5) / n), 0.42, y + high * 0.52
            k.poly(self.m["dark"], F(c - r, v, d + 0.235), F(c, v - r, d + 0.235), F(c + r, v, d + 0.235), F(c, v + r, d + 0.235))

    def pointed(self, F, s, y0, y1, half, d=0.0, bars=1, w=0.28, eye=True, back="pane", n=4):
        """A Gothic window: glass, a deep moulding, mullions, a round eye in its head."""
        k, Q = self.k, self.Q
        k.poly(self.m[back], *ogive(F, s, y0, y1, half, d + 0.04, n))
        k.grid(Q, [ogive(F, s, y0, y1 + g * 1.4, half + g, d + u, n) for g, u in ((0, 0.04), (0, 0.24), (w, 0.24), (w * 1.6, 0.02))], angle=25)
        for i in range(1, bars + 1):
            q = s - half + 2 * half * i / (bars + 1)
            self.rect(Q, F, q - 0.07, q + 0.07, y0, y1 - half * (1.5 if eye else 0.8), d + 0.1)
        if eye:
            k.grid(Q, [disc(F, r, d + 0.1, s, y1 - half * 1.02, 10) for r in (half * 0.36, half * 0.52)], True, 25)
        k.box(Q, (2 * half + 1.0, 0.2, 0.36), (s, y0 - 0.2, d + 0.12), F)

    def buttress(self, F, s, y0, y1, w, d, r=0.7, tall=7.0, steps=2, top=True):
        k = self.k
        for i in range(steps):
            a, c, q = mix(y0, y1, i / steps), mix(y0, y1, (i + 1) / steps), d * (1 - 0.18 * i)
            k.box(self.W, (w, c - a, q), (s, a, q / 2), F)
            k.box(self.Q, (w + 0.2, 0.24, q + 0.14), (s, c - 0.24, q / 2), F)
        if top:
            p = F(s, 0, d * (1 - 0.18 * (steps - 1)) - w * 0.55)
            t = math.atan2(F(1, 0, 0)[2] - F(0, 0, 0)[2], F(1, 0, 0)[0] - F(0, 0, 0)[0]) + math.pi / 4
            self.pin(p[0], p[2], y1, r, tall, 3, t)

    def flyer(self, F, s, d0, y0, d1, y1, w=0.6):
        """A flying arch from a buttress ( d0 ) to the wall behind ( d1 )."""
        low = [(mix(d0, d1, t), mix(y0 - 1.7, y1 - 1.5, t) - 1.5 * (1 - t) ** 2 + 0.7 * math.sin(math.pi * t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        top = [(mix(d0, d1, t), mix(y0, y1, t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        self.k.grid(self.W, [[F(s + e, y, d) for d, y in row] for row, e in ((low, -w / 2), (top, -w / 2), (top, w / 2), (low, w / 2), (low, -w / 2))], angle=20)

    def block(self, x0, x1, z0, z1, y0, y1, m=None, roof=None, up=2.4, along="x", over=0.5, step=5.0, trim=True):
        """A plain block under a hipped roof ( `along`: which way its ridge runs )."""
        k = self.k
        for cx, cz, nx, nz, half in ((x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), (x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2)):
            F = facing(cx, cz, nx, nz)
            wall(k, m or self.W, F, -half, half, y0, y1, 0, step)
            if trim:
                ledge(k, self.Q, F, -half, half, y1 - 0.4, 0.42, 0, 0.4)
        if roof:
            a = min(x1 - x0, z1 - z0) / 2
            if along == "x":
                self.hip(roof, x0, x1, z0, z1, y1, y1 + up, a, a, over)
            else:
                mark = k.mark()
                self.hip(roof, z0, z1, x0, x1, y1, y1 + up, a, a, over)
                k.bent(mark, lambda x, y, z: (z, y, x))


# ------------------------------------------------------------------------ the bridges
def span(b, x0, x1, arches, deck, W, foot, m="rub", ring="ash", bands=0.0, rows=5):
    """A stone bridge along x from x0 to x1, its sides at z -W and W: arches [ ( middle, half, spring, rise ) ] through it, deck( x ) its road, foot( x ) how deep its piers stand."""
    k, M = b.k, b.m
    N = 20
    cut = [x0]
    for c, h, _, _ in arches:
        cut += [c - h, c + h]
    cut.append(x1)
    curve = lambda c, h, y, r, e=0.0: [(c - (h + e) * math.cos(math.pi * i / N), y + (r + e) * math.sin(math.pi * i / N)) for i in range(N + 1)]  # noqa: E731
    for sg in (-1, 1):
        z = sg * W
        for i in range(0, len(cut), 2):                          # the piers
            a, c = cut[i], cut[i + 1]
            n = max(1, round((c - a) / 3.5))
            xs = [mix(a, c, j / n) for j in range(n + 1)]
            k.grid(M[m], [[(x, mix(foot(x), deck(x), f / rows), z) for x in xs] for f in range(rows + 1)], angle=20)
            if bands:
                y = foot((a + c) / 2) + 1
                while y < min(deck(a), deck(c)) - 0.6:
                    k.grid(M["bk"], [[(x, y + v, z + sg * 0.03) for x in (a, c)] for v in (-0.09, 0.09)], angle=20)
                    y += bands
        for c, h, y, r in arches:                                # and over the arches
            low = curve(c, h, y, r)
            k.grid(M[m], [[(x, mix(v, deck(x), f / 3), z) for x, v in low] for f in range(4)], angle=20)
            out = curve(c, h, y, r, 0.95)
            for i in range(N):
                p = 0.09 if i % 2 else 0.05
                k.poly(M[ring if i % 2 else "ash2"], *[(x, v, z + sg * p) for x, v in (low[i], low[i + 1], out[i + 1], out[i])])
            top = lambda e: [(x, min(v, deck(x) - 0.4)) for x, v in curve(c, h, y, r, e)]  # noqa: E731, B023
            k.grid(M[ring], [[(x, v, z + sg * d) for x, v in top(e)] for e, d in ((0.93, 0.03), (0.95, 0.26), (1.2, 0.26), (1.25, 0.0))], angle=25)
            k.grid(M[ring], [[(x, v, z + sg * d) for x, v in low] for d in (0.0, 0.07)], angle=25)
        # the string course and the parapet, its coping
        n = max(2, round((x1 - x0) / 3))
        xs = [mix(x0, x1, j / n) for j in range(n + 1)]
        k.grid(M[ring], [[(x, deck(x) + h, z + sg * d) for x in xs] for h, d in ((-0.45, 0.0), (-0.32, 0.26), (-0.05, 0.26), (0.0, 0.08), (0.95, 0.08), (0.98, 0.18), (1.2, 0.14), (1.2, -0.34), (0.95, -0.36), (0.94, -0.28), (0.0, -0.28))], angle=25)
    for c, h, y, r in arches:
        low = curve(c, h, y, r)
        low = [(low[0][0], foot(low[0][0])), *low, (low[-1][0], foot(low[-1][0]))]
        k.grid(M[m], [[(x, v, z) for x, v in low] for z in (-W, -W / 3, W / 3, W)], angle=40)
    n = max(2, round((x1 - x0) / 3))
    k.grid(M["cobble"], [[(mix(x0, x1, j / n), deck(mix(x0, x1, j / n)) - 0.12, z) for j in range(n + 1)] for z in (-W, W)], angle=20)


def refuge(b, x, w, out, nose, deck, W, foot, m="rub", bands=0.0, sides=(-1, 1)):
    """A pier's cutwater carried up to the road as a bay to stand in, stone balls on its corners."""
    k, M = b.k, b.m
    for sg in sides:
        pts = [(x - w, sg * W), (x - w * 0.62, sg * (W + out)), (x, sg * (W + out + nose)), (x + w * 0.62, sg * (W + out)), (x + w, sg * W)]
        y = deck(x)
        run = pts if sg > 0 else pts[::-1]
        b.prism(m, run, foot, y, "cobble", 4.0, bands)
        for (a, c), (e, f) in zip(run, run[1:]):
            l = math.dist((a, c), (e, f))
            nx, nz = (f - c) / l, -(e - a) / l
            if nz * sg < -0.01 or (abs(nz) < 0.01 and ((a + e) / 2 - x) * nx < 0):
                nx, nz = -nx, -nz
            F = facing((a + e) / 2, (c + f) / 2, nx, nz)
            k.box(M["ash"], (l + 0.1, 1.2, 0.42), (0, y - 0.05, -0.15), F)
            k.box(M["ash2"], (l + 0.3, 0.2, 0.56), (0, y + 1.1, -0.15), F)
            k.box(M["ash"], (l + 0.2, 0.35, 0.5), (0, y - 0.45, 0.1), F)
        for q, c in (pts[1], pts[3]):
            k.box(M["ash"], (0.62, 0.5, 0.62), (q, y + 1.25, c - sg * 0.2))
            k.ball(M["ash2"], 0.42, (q, y + 2.1, c - sg * 0.2), segs=10, rings=6)


def shield(b, F, y, w, h, m="ash2", d=0.1, crown=True):
    """A stone coat of arms with nothing on it but its quarters."""
    k, M = b.k, b.m[m]
    pts = [(-w, h), (w, h), (w, h * 0.45), (w * 0.7, h * 0.14), (0, 0), (-w * 0.7, h * 0.14), (-w, h * 0.45)]
    k.grid(M, [[F(s * q, y + h / 2 + (v - h / 2) * q, d + e) for s, v in pts] for q, e in ((1.0, 0), (1.0, 0.22), (0.86, 0.24), (0.84, 0.14))], True, 25, True)
    b.rect(M, F, -0.06, 0.06, y + h * 0.1, y + h * 0.95, d + 0.2)
    b.rect(M, F, -w * 0.8, w * 0.8, y + h * 0.52, y + h * 0.58, d + 0.2)
    if crown:
        k.grid(M, [[F(s, y + h + v, d + e) for s in (-w * 0.7, -w * 0.35, 0, w * 0.35, w * 0.7)] for v, e in ((0.1, 0.05), (0.1, 0.3), (0.45, 0.36))], angle=30)
        for s in (-0.7, -0.35, 0, 0.35, 0.7):
            k.ball(M, 0.16, F(s * w, y + h + 0.6, d + 0.3), segs=6, rings=4)


def gatehouse(b, x0, x1, half, prong, deck, top, foot, way=2.05, m="rub", bands=1.25, face=1, ring="ash"):
    """A bridge's tower with the road through it. face: the way its two square turrets look ( along x ); prong: how far they stand out."""
    k, M = b.k, b.m
    P = lambda x, z: (x * face, z)  # noqa: E731
    a, c = x0, x1                                                # x0 < x1 before turning: the plain side at x0
    spring = deck + 4.0
    F1 = facing(c * face - prong * face, 0, face, 0)
    F0 = facing(a * face, 0, -face, 0)
    inner = way + 0.55
    k.arch(M[m], F1, -inner, inner, foot, top, 0, way, spring, deck - 0.1, c - prong - a, 12, (0.5, 0.16), None, False, M["ash3"])
    k.arch(M[m], F0, -half + 1.6, half - 1.6, foot, top, 0, way, spring, deck - 0.1, 0.5, 12, (0.55, 0.18), None, False, M["ash3"])
    if bands:
        for F, w in ((F1, inner), (F0, half - 1.6)):
            y = foot + bands
            while y < top - 0.4:
                r = way if y < spring else math.sqrt(max(0, way ** 2 - (y - spring) ** 2)) if y < spring + way else 0
                r = r + 0.6 if r and y > deck - 0.2 else 0 if y > spring + way + 0.6 or y < deck - 0.2 else r
                for s0, s1 in (((-w, w),) if not r else ((-w, -r), (r, w))):
                    if s1 - s0 > 0.1:
                        k.grid(M["bk"], [[F(s0, y + v, 0.035), F(s1, y + v, 0.035)] for v in (-0.1, 0.1)], angle=20)
                y += bands
    # the turrets, and the walls between them and the plain side
    for sg in (-1, 1):
        b.prism(m, [P(c, sg * inner), P(c, sg * half), P(c - prong, sg * half), P(a + 1.6, sg * half), P(a, sg * (half - 1.6)), P(a + 0.05, sg * (half - 1.62)), P(c - prong, sg * inner)], foot, top, None, 4.0, bands)
    ring_ = [P(c, inner), P(c, half), P(a + 1.6, half), P(a, half - 1.6), P(a, -half + 1.6), P(a + 1.6, -half), P(c, -half), P(c, -inner), P(c - prong, -inner), P(c - prong, inner)]
    k.poly(M["rub2"], *[(x, top - 0.02, z) for x, z in ring_])
    return ring_, F0, F1


def alcantara():
    # Along x from the town's tower ( -x ) over the Tagus to the Baroque gate; y 0 the water.
    b = Toledo()
    k, m = b.k, b.m
    deck = level(45.0, 14.2, 13.4, 12.8, 2)
    at = lambda x: deck(max(-45, min(45, x)))  # noqa: E731
    foot = lambda x: -5.0 if x < 16 else -3.0  # noqa: E731
    span(b, -39.5, 45.0, [(-30.6, 5.6, 5.0, 5.7), (0.8, 14.15, -1.4, 13.6)], at, 2.75, foot, "rub", "ash", 1.6)
    refuge(b, -19.2, 4.6, 2.2, 1.7, at, 2.75, -5.0, "rub", 1.6)
    refuge(b, 21.6, 3.4, 1.2, 0.6, at, 2.75, -3.0, "rub", 1.6)
    ring, F0, F1 = gatehouse(b, 39.2, 47.4, 6.9, 3.2, at(-43), 36.5, -4.0, face=-1)
    b.merlons(ring, 36.4, "rub")
    D = at(-43)
    # over the gate on the town's side: a framed niche, two slits; on the bridge's side the great arms
    k.box(m["ash"], (3.4, 0.3, 0.4), (0, D + 7.6, 0.1), F1)
    k.box(m["ash"], (2.6, 0.3, 0.4), (0, D + 14.6, 0.1), F1)
    for s in (-1.05, 1.05):
        k.box(m["ash"], (0.4, 6.7, 0.3), (s, D + 7.9, 0.1), F1)
    b.rect("ash3", F1, -0.85, 0.85, D + 7.9, D + 14.4, 0.06)
    b.arch("dark", F1, 0, D + 10.2, 0.6, D + 12.4, 0.1, 8)
    statue(k, m["ash2"], F1(0, D + 10.2, 0.3), 2.0, math.pi)
    k.poly(m["ash2"], F1(-1.6, D + 14.9, 0.2), F1(1.6, D + 14.9, 0.2), F1(0, D + 16.2, 0.2))
    b.rect("ash", F0, -1.9, 1.9, D + 7.4, D + 14.6, 0.08)
    for s in (-2.05, 2.05):
        k.box(m["ash2"], (0.36, 7.4, 0.36), (s, D + 7.3, 0.14), F0)
    for y in (7.1, 14.6):
        k.box(m["ash2"], (4.9, 0.36, 0.5), (0, D + y, 0.16), F0)
    shield(b, F0, D + 8.6, 1.35, 4.4)
    for F in (F0, F1):
        for s in ((-4.6, 4.6) if F is F0 else ()):
            b.rect("dark", F, s - 0.16, s + 0.16, D + 10, D + 11.8, 0.05)
    for sg in (-1, 1):
        F = facing(-43.5, sg * 6.9, 0, sg)
        b.arch("dark", F, 0, D + 12.6, 0.5, D + 14.0, 0.05, 8)
        b.ring("bk", F, 0, 0.5, D + 14.0, 0.25, 0.0, 0.1, 8, D + 12.6)
    # the gate at the far end: an arch between pilasters, a broken pediment, finials, a shield under a crown
    E0 = at(43)
    G = [facing(41.0 if s < 0 else 45.4, 0, s, 0) for s in (-1, 1)]
    for i, F in enumerate(G):
        k.arch(m["ash"], F, -4.3, 4.3, -2, E0 + 8.2, 0, 2.1, E0 + 4.2, E0 - 0.1, 4.4 if i else 0.3, 12, (0.4, 0.2), None, False, m["ash3"])
        for s in (-3.5, 3.5):
            k.box(m["ash2"], (1.0, 7.0, 0.36), (s, E0, 0.14), F)
            k.box(m["ash2"], (1.3, 0.9, 0.5), (s, E0 - 0.2, 0.2), F)
            k.box(m["ash2"], (1.25, 0.5, 0.5), (s, E0 + 6.9, 0.2), F)
        ledge(k, m["ash2"], F, -4.4, 4.4, E0 + 7.9, 0.7, 0, 0.55)
        k.arch(m["ash"], F, -2.7, 2.7, E0 + 8.6, E0 + 12.4, 0, 1.0, E0 + 10.6, E0 + 9.4, 0.5, 8, (0.25, 0.14), m["dark"])
        for s in (-2.35, 2.35):
            k.box(m["ash2"], (0.6, 3.6, 0.3), (s, E0 + 8.7, 0.1), F)
        ledge(k, m["ash2"], F, -2.9, 2.9, E0 + 12.1, 0.5, 0, 0.4)
        k.grid(m["ash2"], [[F(s, E0 + 12.5 + 1.7 * math.cos(s / 2.9 * math.pi / 2), d) for s in (-2.9, -2, -1, 0, 1, 2, 2.9)] for d in (0.4, -0.5)], angle=30)
        k.poly(m["ash"], *[F(s, E0 + 12.4 + (1.7 * math.cos(s / 2.9 * math.pi / 2) if j else 0), 0.05) for j, s in ((0, -2.9), (0, 2.9), (1, 2.9), (1, 2), (1, 1), (1, 0), (1, -1), (1, -2), (1, -2.9))])
        shield(b, F, E0 + 12.6, 0.55, 1.2, d=0.2, crown=False)
        for e in (-1, 1):                                        # the scrolls each side of the top storey
            k.grid(m["ash2"], [[F(e * s, E0 + y, d) for s, y in ((4.0, 8.5), (3.6, 9.0), (3.3, 9.9), (3.1, 11.2), (2.7, 11.8))] for d in (0.1, -0.6)], angle=30)
            k.poly(m["ash"], *[F(e * s, E0 + y, 0.08) for s, y in ((2.6, 8.5), (4.0, 8.5), (3.6, 9.0), (3.3, 9.9), (3.1, 11.2), (2.7, 11.8))])
            k.turned(m["ash2"], [(0.4, E0 + 8.6), (0.4, E0 + 9.4), (0.22, E0 + 9.6), (0.42, E0 + 10.1), (0.1, E0 + 11.6), (0.02, E0 + 12.2)], 8, (F(e * 3.9, 0, -0.6)[0], 0, F(e * 3.9, 0, -0.6)[2]), angle=30)
    for sg in (-1, 1):
        F = facing(43.2, sg * 4.3, 0, sg)
        wall(k, m["ash"], F, -2.2, 2.2, -2, E0 + 8.2, 0, 4)
        ledge(k, m["ash2"], F, -2.2, 2.2, E0 + 7.9, 0.7, 0, 0.55)
        k.poly(m["ash"], *[(43.2 + a, E0 + 8.6 + (3.8 if j else 0), sg * 2.7) for a, j in ((-2.2, 0), (2.2, 0), (2.2, 1), (-2.2, 1))])
    k.poly(m["ash3"], (41, E0 + 8.55, -4.3), (45.4, E0 + 8.55, -4.3), (45.4, E0 + 8.55, 4.3), (41, E0 + 8.55, 4.3))
    k.turned(m["ash2"], [(0.3, E0 + 14.0), (0.2, E0 + 14.6), (0.36, E0 + 15.0), (0.03, E0 + 16.2)], 8, (43.2, 0, 0), angle=30)
    return b.node("puente-alcantara", 10.0)


def san_martin():
    # Along x from the far bank's tower ( -x ) to the town's; y 0 the water.
    b = Toledo()
    k, m = b.k, b.m
    deck = level(64.0, 18.0, 15.4, 16.0, 1.7)
    at = lambda x: deck(max(-64, min(64, x)))  # noqa: E731
    span(b, -63.5, 63.5, [(-55.0, 3.4, 8.6, 3.4), (-41.2, 7.2, 3.6, 7.4), (0.0, 19.6, 0.6, 15.2), (39.0, 7.6, 3.6, 7.8), (54.6, 3.6, 8.6, 3.6)], at, 2.9, lambda x: -5.0 if abs(x) < 36 else -2.0, "ash", "ash2", 0, 6)
    refuge(b, 25.4, 5.4, 2.6, 2.4, at, 2.9, -5.0, "ash")
    refuge(b, -27.2, 3.6, 1.0, 0.0, at, 2.9, -5.0, "ash")
    for x in (-48.6, -34.0, -20.6, 47.6, 33.0):                  # the flat ribs up its piers
        for sg in (-1, 1):
            F = facing(x, sg * 2.9, 0, sg)
            for s in (-0.55, 0.55) if x != -20.6 else ():
                k.box(m["ash2"], (0.45, at(x) - 0.6 + 4, 0.36), (s, -4, 0.16), F)
                k.box(m["ash2"], (0.7, 0.4, 0.5), (s, at(x) - 1.0, 0.2), F)
    # the far tower: all of one squared stone, a pointed window, teeth under caps
    ring, F0, F1 = gatehouse(b, 63.0, 76.0, 6.6, 0.4, at(-63), at(-63) + 17.5, -4.0, 2.1, "ash", 0, -1)
    T = at(-63) + 17.4
    b.merlons(ring, T, "ash", "ash2", 1.0, 0.8, 1.8)
    for F in (F0, F1):
        b.arch("dark", F, 0, T - 7.4, 1.0, T - 4.6, 0.06, 10)
        b.ring("ash2", F, 0, 1.0, T - 4.6, 0.35, 0.02, 0.2, 10, T - 7.4)
        k.box(m["ash2"], (3.2, 0.3, 0.5), (0, T - 7.7, 0.15), F)
        for s in (-1.8, 0, 1.8):
            k.box(m["ash2"], (0.5, 0.9, 0.9), (s, T - 0.9, 0.3), F)
        k.box(m["ash"], (5.0, 1.8, 0.8), (0, T, 0.3), F)
    for sg in (-1, 1):
        F = facing(-69.5, sg * 6.6, 0, sg)
        b.arch("dark", F, 2.0, T - 5.2, 0.55, T - 3.4, 0.05, 8)
        b.ring("ash2", F, 2.0, 0.55, T - 3.4, 0.22, 0.02, 0.12, 8, T - 5.2)
        ledge(k, m["ash2"], F, -5.0, 6.3, T - 6.6, 0.28, 0, 0.16)
    # the town's tower: rough stone and brick, two rows of crossed Moorish arches over its gate
    ring, F0, F1 = gatehouse(b, 63.0, 73.0, 7.2, 3.4, at(63), at(63) + 15.6, -3.0, 2.1, "rub", 1.25, 1)
    T = at(63) + 15.5
    b.merlons(ring, T, "rub")
    for y, n, half in ((T - 5.4, 7, 4.6), (T - 2.9, 7, 4.6)):
        b.rect("bk", F0, -half - 0.2, half + 0.2, y - 0.2, y + 1.9, 0.05)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            b.arch("dark", F0, s, y, half / n * 0.66, y + 1.0, 0.08, 6)
            b.ring("ash2", F0, s, half / n * 0.66, y + 1.0, 0.1, 0.06, 0.16, 6, y)
    shield(b, F0, at(63) + 6.9, 0.8, 2.0)
    shield(b, F1, at(63) + 7.6, 1.0, 2.8)
    return b.node("puente-san-martin-toledo", 12.0)


# ------------------------------------------------------------------------ the Alcázar
def alcazar():
    # x to the north, z to the east; y 0 the streets round it. Its four faces are of four ages.
    b = Toledo()
    k, m = b.k, b.m
    W, Q, S = m["white"], m["ash2"], m["white2"]
    X0, X1, Z0, Z1, H = -43.0, 45.0, -34.6, 35.0, 27.0
    T = [(-36.8, -34.2), (-40.0, 33.4), (49.0, -32.2), (47.6, 36.0)]

    def win(F, s, y, w, h, ped=0, bal=False, d=0.0, mm=None):
        """A window in its stone frame; ped: 1 a pointed head, 2 a round one."""
        q = mm or Q
        b.rect("pane", F, s - w, s + w, y, y + h, d + 0.05)
        b.rect(q, F, s - 0.05, s + 0.05, y, y + h, d + 0.09)
        for e in (-1, 1):
            k.box(q, (0.28, h + 0.1, 0.2), (s + e * (w + 0.14), y, d + 0.08), F)
        k.box(q, (2 * w + 0.9, 0.34, 0.34), (s, y + h, d + 0.12), F)
        if ped == 1:
            k.add(q, [F(s - w - 0.5, y + h + 0.34, d + v) for v in (0, 0.36)] + [F(s + w + 0.5, y + h + 0.34, d + v) for v in (0, 0.36)] + [F(s, y + h + 1.15, d + v) for v in (0, 0.36)], [(1, 3, 5), (0, 1, 5, 4), (2, 4, 5, 3)], 20)
        elif ped == 2:
            pts = [(s - math.cos(math.pi * i / 6) * (w + 0.5), y + h + 0.34 + math.sin(math.pi * i / 6) * 0.75) for i in range(7)]
            k.poly(q, *[F(a, c, d + 0.36) for a, c in pts])
            k.grid(q, [[F(a, c, d + v) for a, c in pts] for v in (0, 0.36)], angle=30)
        if bal:
            k.box(q, (2 * w + 1.3, 0.2, 0.95), (s, y - 0.2, d + 0.45), F)
            b.rect("iron", F, s - w - 0.6, s + w + 0.6, y + 0.92, y + 1.0, d + 0.9)
            for i in range(7):
                a = mix(-w - 0.58, w + 0.58, i / 6)
                b.rect("iron", F, s + a - 0.035, s + a + 0.035, y, y + 0.95, d + 0.9)
        else:
            k.box(q, (2 * w + 0.8, 0.2, 0.3), (s, y - 0.2, d + 0.12), F)

    # ---- the south face: a rusticated arcade, then brick between flat stone pilasters
    F, half = facing(X0, 0, -1, 0), 27.6
    n = 11
    p = 2 * half / n
    wall(k, S, F, -half, half, -12, 0.4, 0.9, 5)
    for i in range(n):
        s = mix(-half, half, (i + 0.5) / n)
        k.arch(S, F, s - p / 2, s + p / 2, 0.4, 6.4, s, 1.45, 3.9, 0.4, 1.2, 8, (0.42, 0.12), m["dark"])
        for y in (1.2, 2.2, 3.2):
            for e in (-1, 1):
                k.box(S, (p / 2 - 1.75, 0.72, 0.12), (s + e * (p / 4 + 0.85), y, 0.05), F)
    ledge(k, Q, F, -half, half, 6.3, 0.6, 0, 0.6)
    wall(k, m["red"], F, -half, half, 6.9, 22.4, 0, 4)
    for y0, tall in ((6.9, 7.4), (14.7, 7.2)):
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            win(F, s, y0 + 0.4, 0.72, 3.0, 1 if y0 < 10 else 0, True, 0.02)
            win(F, s, y0 + 5.0, 0.62, 1.15, 0, False, 0.02)
        for i in range(n + 1):
            s = mix(-half, half, i / n)
            for e in ((-0.42, 0.42) if 0 < i < n else (0,)):
                k.box(Q, (0.62, tall, 0.3), (s + e, y0, 0.12), F)
            k.box(Q, (1.9, 0.4, 0.5), (s, y0 + tall - 0.4, 0.16), F)
            k.box(Q, (1.9, 0.5, 0.5), (s, y0, 0.16), F)
        ledge(k, Q, F, -half, half, y0 + tall, 0.6, 0, 0.7)
    wall(k, W, F, -half, half, 22.4, H, 0, 4)
    for i in range(2 * n):
        s = mix(-half, half, (i + 0.5) / 2 / n)
        b.arch("pane", F, s, 23.2, 0.55, 24.9, 0.05, 6)
        b.ring(Q, F, s, 0.55, 24.9, 0.2, 0.02, 0.16, 6, 23.2)
    # ---- the north face: the great door, three storeys of framed windows, an open gallery on top
    G, gh = facing(X1, 1.6, 1, 0), 28.4
    wall(k, m["ash"], G, -gh, gh, -8, 20.6, 0, 4)
    wall(k, W, G, -gh, gh, 20.6, H, 0, 4)
    for s in [mix(-gh, gh, (i + 0.5) / 9) for i in range(9)]:
        if abs(s) > 3:
            win(G, s, 2.0, 0.95, 3.3, 1)
        win(G, s, 11.2, 0.9, 3.6, 2 if abs(s) > 3 else 1, True)
        for e in (-1.55, 0, 1.55):
            b.arch("dark", G, s + e, 21.8, 0.6, 24.2, 0.05, 7)
            b.ring(Q, G, s + e, 0.6, 24.2, 0.16, 0.02, 0.18, 7, 21.8)
        k.box(Q, (0.34, 5.6, 0.36), (s + 2.6 if s < gh - 3 else s - 2.6, 20.9, 0.14), G)
    for y in (0.2, 9.6, 19.4, 20.6):
        ledge(k, Q, G, -gh, gh, y, 0.45, 0, 0.42)
    k.arch(Q, G, -3.6, 3.6, 0, 9.6, 0, 1.8, 4.6, 0, 1.6, 12, (0.5, 0.2), m["door"])
    for e in (-1, 1):
        for a in (2.6, 3.7):
            k.column(Q, G, e * a, 0.7, 0.9, 7.4, 0.32, 10)
        k.box(Q, (2.2, 0.9, 1.2), (e * 3.15, 0, 0.6), G)
    k.box(Q, (9.0, 1.1, 1.3), (0, 7.5, 0.65), G)
    shield(b, G, 15.6, 1.5, 3.2, d=0.2)
    # ---- the west face: long, regular, with the finest frames; the east: plain, a round turret, the old castle's teeth
    P, ph = facing((X0 + X1) / 2 + 1, Z0, 0, -1), 36.0
    wall(k, m["ash"], P, -ph, ph, -10, H, 0, 4.5)
    n = 13
    for i in range(n):
        s = mix(-ph, ph, (i + 0.5) / n)
        win(P, s, 2.4, 0.85, 2.6, 0)
        win(P, s, 9.2, 0.95, 3.8, 2 if i % 2 else 1, True)
        win(P, s, 17.6, 0.85, 2.6, 0, True)
        for e in (-0.62, 0.62):
            b.arch("dark", P, s + e, 22.9, 0.42, 24.6, 0.05, 6)
        b.ring(Q, P, s, 1.2, 24.4, 0.18, 0.02, 0.18, 8, 22.8)
    for y in (0.4, 7.4, 15.6, 21.9):
        ledge(k, Q, P, -ph, ph, y, 0.4, 0, 0.36)
    E, eh = facing((X0 + X1) / 2 + 1, Z1, 0, 1), 36.4
    wall(k, W, E, -eh, eh, -14, H - 2.2, 0, 4.5)
    n = 14
    for i in range(n):
        s = mix(-eh, eh, (i + 0.5) / n)
        if abs(s + 6) > 3.2:
            for y, h in ((3.0, 1.5), (9.4, 2.2), (15.8, 2.2), (21.0, 1.4)):
                win(E, s, y, 0.68, h, 0, False, 0, m["ash"])
    for y in (7.4, 14.2):
        ledge(k, Q, E, -eh, eh, y, 0.34, 0, 0.26)
    k.turned(W, [(3.4, -14), (3.2, 4), (3.1, H - 2.2), (3.5, H - 1.4), (3.5, H - 0.8)], 16, (8.0, 0, Z1), angle=30)
    n = 40
    for i in range(n):
        s = mix(-eh, eh, (i + 0.5) / n)
        k.box(W, (1.0, 1.3, 0.6), (s, H - 1.4, 0.35), E)
    k.box(W, (2 * eh, 0.9, 0.9), (0, H - 2.3, 0.2), E)
    corn = [(-0.2, H - 0.6), (0.5, H - 0.4), (0.8, H - 0.1), (0.8, H + 0.35), (-0.4, H + 0.5)]
    for U, h in ((F, half), (G, gh), (P, ph)):
        k.cornice(Q, U, -h, h, corn, False)
        c = round(h * 2 / 3.6)
        for i in range(c + 1):
            s = mix(-h, h, i / c)
            k.turned(Q, [(0.36, H + 0.4), (0.36, H + 1.3), (0.18, H + 1.5), (0.34, H + 1.9), (0.03, H + 2.7)], 6, (U(s, 0, 0.2)[0], 0, U(s, 0, 0.2)[2]), angle=30)
    # ---- the roofs round its court, the court's two storeys of arches
    w = 15.0
    for x0, x1, z0, z1, along in ((X0, X0 + w, Z0, Z1, "z"), (X1 - w, X1, Z0, Z1, "z"), (X0 + w * 0.4, X1 - w * 0.4, Z0, Z0 + w, "x"), (X0 + w * 0.4, X1 - w * 0.4, Z1 - w, Z1, "x")):
        b.tent(m["ptile"], x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, H - 0.2, H + 3.2, along, 0.0)
    cx, cz, hx, hz = (X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2 - w, (Z1 - Z0) / 2 - w
    for U, h in ((facing(cx - hx, cz, 1, 0), hz), (facing(cx + hx, cz, -1, 0), hz), (facing(cx, cz - hz, 0, 1), hx), (facing(cx, cz + hz, 0, -1), hx)):
        for y in (2.0, 10.6):
            gallery(k, Q, m["dark"], U, h, y, 7.4, 4.0, 0, 0.5)
            ledge(k, Q, U, -h, h, y + 7.4, 0.8, 0, 0.4)
        wall(k, W, U, -h, h, 18.6, H, 0, 5)
    k.poly(m["cobble"], (cx - hx, 2, cz - hz), (cx + hx, 2, cz - hz), (cx + hx, 2, cz + hz), (cx - hx, 2, cz + hz))
    # ---- the four towers and their slate spires
    R, TH = 6.35, 35.6
    for j, (x, z) in enumerate(T):
        for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            U = facing(x + nx * R, z + nz * R, nx, nz)
            if (nx < 0) == (x < 0) and nx or (nz < 0) == (z < 0) and nz:
                wall(k, W, U, -R, R, -14, TH, 0, 4)
                for y, h, pd in ((2.2, 2.0, 0), (9.6, 2.6, 1), (17.4, 2.8, 2)):
                    win(U, 0, y, 0.72, h, pd)
            else:
                wall(k, W, U, -R, R, H - 6, TH, 0, 4)
            win(U, 0, 24.6, 0.72, 2.6, 0, True)
            win(U, 0, 30.6, 0.72, 2.4, 0, True)
            for y in (0.4, 8.2, 16.0, 23.2, 29.2):
                ledge(k, Q, U, -R, R, y, 0.34, 0, 0.26)
            k.cornice(Q, U, -R - 0.7, R + 0.7, [(0, TH - 0.8), (0.35, TH - 0.6), (0.4, TH - 0.2), (0.85, TH), (0.85, TH + 0.35), (0, TH + 0.5)], False)
            for e in (-1, 1):
                k.box(Q, (0.7, TH + 14, 0.14), (e * (R - 0.35), -14, 0.03), U)
        t = math.pi / 4
        prof = [(R + 0.75, TH + 0.4), (R * 0.86, TH + 1.6), (R * 0.68, TH + 3.2), (R * 0.5, TH + 5.2), (R * 0.36, TH + 7.0), (R * 0.33, TH + 7.3)]
        k.turned(m["slate"], [(r * math.sqrt(2), y) for r, y in prof], 4, (x, 0, z), turn=t, angle=20)
        for i in range(4):
            a = TAU * i / 4
            U = facing(x + math.cos(a) * R * 0.72, z + math.sin(a) * R * 0.72, math.cos(a), math.sin(a))
            k.box(m["slate2"], (1.3, 1.5, 1.8), (0, TH + 1.6, -0.2), U)
            b.rect("dark", U, -0.42, 0.42, TH + 1.9, TH + 2.9, 0.72)
            k.add(m["slate"], [U(-0.85, TH + 3.1, 0.85), U(0.85, TH + 3.1, 0.85), U(0, TH + 4.0, 0.85), U(-0.85, TH + 3.1, -1.2), U(0.85, TH + 3.1, -1.2), U(0, TH + 4.0, -1.2)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
            c = a + t
            px, pz = x + math.cos(c) * R * 1.42, z + math.sin(c) * R * 1.42
            k.turned(m["slate2"], [(0.3, TH + 0.4), (0.3, TH + 1.1), (0.14, TH + 1.3), (0.34, TH + 1.8), (0.03, TH + 3.0)], 6, (px, 0, pz), angle=30)
        y = TH + 7.3
        q = R * 0.3
        k.turned(m["slate2"], [(q * 1.55, y - 0.1), (q * 1.55, y + 0.4), (q * 1.25, y + 0.5), (q * 1.25, y + 2.7), (q * 1.65, y + 2.9), (q * 1.65, y + 3.2), (q * 1.1, y + 3.7), (q * 0.62, y + 4.6), (q * 0.5, y + 5.2)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
        for i in range(8):
            a = TAU * i / 8
            b.arch("dark", facing(x + math.cos(a) * q * 1.17, z + math.sin(a) * q * 1.17, math.cos(a), math.sin(a)), 0, y + 0.8, 0.3, y + 2.0, 0.05, 5)
        k.turned(m["slate"], [(q * 0.5, y + 5.2), (q * 0.7, y + 5.5), (q * 0.32, y + 6.1), (q * 0.2, y + 9.0), (0.05, y + 11.6)], 8, (x, 0, z), angle=30)
        k.ball(m["slate2"], 0.34, (x, y + 9.4, z), segs=8, rings=6)
        b.cross(m["iron"], x, y + 11.4, z, 1.7)
    return b.node("alcazar-toledo", 12.0)


# ------------------------------------------------------------------------ the town's north gate
def bisagra():
    # x to the north, where its two drums and the emperor's eagle look out; z to the east.
    b = Toledo()
    k, m = b.k, b.m
    rnd = random.Random(1550)
    A, Q = m["ash3"], m["ash"]
    # ---- the drums: rough stone, a moulding, a low parapet with little teeth
    for sg in (-1, 1):
        cx, cz, r = 15.4, sg * 8.7, 5.9
        k.turned(m["rub"], [(r + 0.25, -3), (r + 0.15, 0.6), (r, 1.2), (r, 5), (r, 9), (r, 11.2)], 28, (cx, 0, cz), angle=30)
        k.turned(A, [(r + 0.02, 11.0), (r + 0.4, 11.3), (r + 0.4, 11.7), (r + 0.1, 11.9)], 28, (cx, 0, cz), angle=25)
        k.turned(m["rub"], [(r + 0.1, 11.9), (r + 0.1, 13.2), (r - 0.55, 13.2), (r - 0.55, 11.9)], 28, (cx, 0, cz), angle=25)
        k.turned(m["cobble"], [(r - 0.5, 12.0), (0.01, 12.0)], 28, (cx, 0, cz))
        for i in range(20):
            a = TAU * i / 20
            F = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
            k.box(m["rub"], (0.9, 0.6, 0.6), (0, 13.2, -0.2), F)
            k.box(A, (1.05, 0.45, 0.75), (0, 13.8, -0.2), F, 0.1)
            if i % 5 == 0:
                b.rect("dark", F, -0.14, 0.14, 7.2, 8.6, 0.06)
        for i in range(70):                                      # the odd big stone in the wall
            a, y = rnd.uniform(0, TAU), rnd.uniform(0.6, 10.6)
            F = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
            w, h = rnd.uniform(0.25, 0.5), rnd.uniform(0.14, 0.26)
            k.poly(m[rnd.choice(("rub2", "ash3", "bk"))], *[F(s * w, y + v * h, 0.03) for s, v in ((-1, -0.6), (0.2, -1), (1, -0.5), (0.9, 0.7), (-0.1, 1), (-0.9, 0.6))])
    # ---- the front between them: banded stones round the arch, the great arms over it, a pediment
    F = facing(20.6, 0, 1, 0)
    k.arch(A, F, -4.3, 4.3, -2, 7.8, 0, 2.05, 4.5, 0, 9.0, 14, None, None, False, m["ash3"])
    for i in range(15):                                          # wedge stones, one in two standing out
        a, c = math.pi * i / 15, math.pi * (i + 1) / 15
        d = 0.42 if i % 2 == 0 else 0.26
        R = 3.55 if i % 2 == 0 else 3.3
        k.grid(Q, [[F(q * math.cos(t), 4.5 + q * math.sin(t), v) for t in (a + 0.02, (a + c) / 2, c - 0.02)] for q, v in ((2.05, 0.0), (2.05, d), (R, d), (R, 0.0))], angle=20)
    for sg in (-1, 1):
        for i in range(7):
            k.box(Q, (1.3 if i % 2 else 1.6, 0.62, 0.42 if i % 2 == 0 else 0.26), (sg * (2.05 + (0.65 if i % 2 else 0.8)), 0.04 + i * 0.64, 0.12), F)
        for i in range(16):
            k.box(Q, (0.95 if i % 2 else 0.75, 0.62, 0.34), (sg * 3.95, i * 0.8, 0.12), F)
    wall(k, A, F, -4.3, 4.3, 7.8, 14.0, 0, 3)
    ledge(k, Q, F, -4.5, 4.5, 8.1, 0.4, 0, 0.5)
    ledge(k, Q, F, -4.8, 4.8, 13.9, 0.55, 0, 0.75)
    # the arms: a shield on a two-headed bird, a crown, a chain round it, two columns
    for e in (-1, 1):
        wing = [(0.5, 1.6), (1.4, 0.7), (2.0, 0.5), (2.3, 1.0), (2.75, 1.5), (2.9, 2.4), (3.05, 3.3), (2.8, 4.2), (2.3, 4.6), (1.7, 4.2), (1.1, 3.9), (0.5, 3.6)]
        k.poly(Q, *[F(e * s, 8.6 + y, 0.36) for s, y in wing])
        k.grid(Q, [[F(e * s, 8.6 + y, d) for s, y in wing] for d in (0.0, 0.36)], True, 25)
        for i in range(5):                                       # its feathers
            t = mix(0.15, 0.95, i / 4)
            k.pipe(A, [F(e * 1.0, 8.6 + mix(1.6, 3.7, t), 0.38), F(e * mix(2.1, 2.9, math.sin(t * math.pi / 2)), 8.6 + mix(0.7, 4.0, t), 0.42)], [0.13, 0.05], 4)
        k.pipe(Q, [F(e * 0.3, 12.3, 0.3), F(e * 0.55, 12.9, 0.45), F(e * 0.95, 13.05, 0.45), F(e * 1.35, 12.8, 0.4)], [0.3, 0.26, 0.22, 0.05], 6)
        k.column(Q, F, e * 3.55, 0.35, 8.6, 12.9, 0.24, 8)
        k.pipe(Q, [F(e * 0.5, 9.6, 0.35), F(e * 0.9, 9.0, 0.4), F(e * 1.3, 8.8, 0.35)], [0.18, 0.12, 0.03], 5)
    shield(b, F, 9.7, 0.95, 2.4, "ash", 0.36, True)
    k.grid(Q, [disc(F, r, d, 0, 10.9, 20) for r, d in ((1.42, 0.38), (1.42, 0.52), (1.6, 0.52), (1.6, 0.38))], True, 25)
    k.add(A, [F(-4.6, 14.5, 0.5), F(4.6, 14.5, 0.5), F(0, 16.8, 0.5), F(-4.6, 14.5, -0.9), F(4.6, 14.5, -0.9), F(0, 16.8, -0.9)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
    for e in (-1, 1):
        k.grid(Q, [[F(e * 4.9, 14.4 + v, d), F(0, 16.8 + v, d)] for v, d in ((0, 0.5), (0, 0.85), (0.4, 0.95), (0.4, -1.0))], angle=20)
        k.turned(Q, [(0.34, 14.5), (0.34, 15.2), (0.2, 15.4), (0.36, 15.9), (0.03, 16.9)], 8, (F(e * 4.6, 0, 0.2)[0], 0, F(e * 4.6, 0, 0.2)[2]), angle=30)
    k.box(Q, (0.9, 0.7, 0.9), (0, 17.0, -0.2), F)
    statue(k, Q, F(0, 17.7, -0.2), 2.3, 0)
    # ---- the block behind them, its plain wall on the court, a saint in a niche
    B = facing(9.6, 0, -1, 0)
    k.arch(m["rub"], B, -14.0, 14.0, -3, 12.0, 0, 2.05, 4.6, 0, 1.4, 14, (0.6, 0.12), None, False, m["ash3"])
    for y in [1.3 * i for i in range(1, 9)]:
        for s0, s1 in ((-14, -2.9), (2.9, 14)) if y < 7.2 else ((-14, 14),):
            k.grid(m["bk"], [[B(s0, y + v, 0.03), B(s1, y + v, 0.03)] for v in (-0.09, 0.09)], angle=20)
    ledge(k, A, B, -14, 14, 12.0, 0.4, 0, 0.3)
    k.box(Q, (1.9, 3.0, 0.4), (0, 7.6, 0.1), B)
    b.arch("dark", B, 0, 8.1, 0.6, 9.6, 0.32, 8)
    statue(k, Q, B(0, 8.1, 0.45), 1.7, math.pi)
    k.poly(m["cobble"], (9.6, 12.3, -14), (20.6, 12.3, -5), (20.6, 12.3, 5), (9.6, 12.3, 14))
    # ---- the court's two walls
    for sg in (-1, 1):
        pts = [(12.0, sg * 14.0), (-13.5, sg * 12.4)]
        for a, c, out in ((pts[0], pts[1], 1), (pts[0], pts[1], -1)):
            off = 0.0 if out == 1 else -1.6
            l = math.dist(a, c)
            G = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + sg * off, 0, sg * out)
            b.toledan(G, -l / 2, l / 2, -3, 9.0, 0, 1.4)
        G = facing(-0.75, sg * 13.2, 0, sg)
        k.box(m["rub"], (25.5, 0.8, 0.6), (0, 9.0, -0.3), G)
        k.poly(m["cobble"], (12, 9.0, sg * 14.0), (-13.5, 9.0, sg * 12.4), (-13.5, 9.0, sg * 10.6), (12, 9.0, sg * 12.4))
        for i in range(14):
            s = mix(-12.2, 12.2, i / 13)
            k.box(m["rub"], (1.0, 1.0, 0.6), (s, 9.8, -0.3), G)
            k.box(m["bk"], (1.15, 0.5, 0.75), (s, 10.8, -0.3), G, 0.12)
    k.poly(m["cobble"], (-12.6, 0.06, -11), (9.6, 0.06, -12.6), (9.6, 0.06, 12.6), (-12.6, 0.06, 11))
    # ---- the inner gate: a squared block to the town, two square towers under chequered roofs
    X0, X1, Zh, H = -22.6, -12.6, 8.2, 13.0
    S, N = facing(X0, 0, -1, 0), facing(X1, 0, 1, 0)
    k.arch(Q, S, -Zh, Zh, -3, H, 0, 2.0, 3.9, 0, 10.0, 12, (0.7, 0.16), None, False, m["ash3"])
    k.arch(m["ash"], N, -Zh, Zh, -3, H, 0, 2.0, 3.9, 0, 0.6, 12, (0.6, 0.16), None, False, m["ash3"])
    for sg in (-1, 1):
        wall(k, m["ash"], facing((X0 + X1) / 2, sg * Zh, 0, sg), -5, 5, -3, H, 0, 4)
        b.rect("pane", S, sg * 4.3 - 0.85, sg * 4.3 + 0.85, 7.6, 10.0, 0.05)
        for i in range(4):
            b.rect("iron", S, sg * 4.3 - 0.6 + i * 0.4 - 0.03, sg * 4.3 - 0.6 + i * 0.4 + 0.03, 7.6, 10.0, 0.14)
        for a in (-1.05, 1.05):
            k.box(m["ash2"], (0.3, 2.8, 0.26), (sg * 4.3 + a, 7.4, 0.1), S)
        k.box(m["ash2"], (2.9, 0.4, 0.4), (sg * 4.3, 10.0, 0.15), S)
        k.box(m["ash2"], (2.9, 0.3, 0.4), (sg * 4.3, 7.2, 0.15), S)
    shield(b, S, 7.6, 1.0, 2.4, d=0.15)
    for U in (S, N):
        ledge(k, m["ash2"], U, -Zh, Zh, 6.4, 0.3, 0, 0.25)
        ledge(k, m["ash2"], U, -Zh, Zh, 11.0, 0.35, 0, 0.35)
        for i in range(12):
            s = mix(-Zh + 0.7, Zh - 0.7, i / 11)
            b.arch("dark", U, s, 11.7, 0.36, 12.3, 0.05, 5)
    for x, z, nx, nz, h in ((X0, 0, -1, 0, Zh), (X1, 0, 1, 0, Zh), ((X0 + X1) / 2, -Zh, 0, -1, 5), ((X0 + X1) / 2, Zh, 0, 1, 5)):
        ledge(k, m["ash2"], facing(x, z, nx, nz), -h, h, H - 0.3, 0.5, 0, 0.5)
    k.poly(m["otile"], (X0, H, -Zh), (X1, H, -Zh), (X1, H, Zh), (X0, H, Zh))
    # the court's side: a deep round porch over the way, a balcony of three doors above it
    b.ring("ash2", N, 0, 2.9, 5.0, 0.6, 0.0, 0.4, 12, 0)
    for s in (-1.9, 0, 1.9):
        b.rect("dark", N, s - 0.55, s + 0.55, 8.6, 10.6, 0.06)
        k.box(m["ash2"], (1.5, 0.25, 0.3), (s, 10.6, 0.1), N)
    k.box(m["ash2"], (6.0, 0.25, 1.0), (0, 8.35, 0.5), N)
    b.rect("iron", N, -2.9, 2.9, 9.5, 9.58, 0.95)
    for i in range(15):
        b.rect("iron", N, mix(-2.9, 2.9, i / 14) - 0.03, mix(-2.9, 2.9, i / 14) + 0.03, 8.6, 9.5, 0.95)
    for sg in (-1, 1):
        cx, cz, r = X1 - 2.7, sg * 5.5, 2.7
        for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            U = facing(cx + nx * r, cz + nz * r, nx, nz)
            b.toledan(U, -r, r, H - 0.5 if nx < 0 else 0 if nx > 0 else H - 0.5, 20.6, 0, 1.5, "ash")
            for y in (15.6, 20.3):
                ledge(k, m["ash2"], U, -r, r, y, 0.35, 0, 0.3)
            for s in (-0.95, 0.95):
                b.arch("dark", U, s, 16.9, 0.55, 18.6, 0.05, 8)
                b.ring("bk", U, s, 0.55, 18.6, 0.2, 0.0, 0.1, 8, 16.9)
            if nx > 0:
                b.rect("dark", U, -0.5, 0.5, 9.0, 10.8, 0.05)
                k.box(m["ash2"], (1.5, 0.25, 0.25), (0, 10.8, 0.1), U)
        # the roof: glazed tiles in green and white
        rows = 9
        for i in range(4):
            U = facing(cx, cz, math.cos(TAU * i / 4), math.sin(TAU * i / 4))
            e0, y0, y1 = r + 0.55, 20.7, 28.4
            hs = lambda t: e0 * (1 - t)  # noqa: E731, B023
            for j in range(rows):
                t0, t1 = j / rows, (j + 1) / rows
                n = 8
                for q in range(n):
                    a, c = mix(-1, 1, q / n), mix(-1, 1, (q + 1) / n)
                    k.poly(m["glaze" if (q + j) % 2 else "glaze2"], U(a * hs(t0), mix(y0, y1, t0), hs(t0)), U(c * hs(t0), mix(y0, y1, t0), hs(t0)), U(c * hs(t1), mix(y0, y1, t1), hs(t1)), U(a * hs(t1), mix(y0, y1, t1), hs(t1)))
        k.ball(m["iron"], 0.3, (cx, 28.5, cz), segs=8, rings=6)
        b.cross(m["iron"], cx, 28.7, cz, 1.8)
    return b.node("puerta-bisagra", 9.0)


# ------------------------------------------------------------------------ the cathedral
def catedral():
    # x to the north, z to the east: the front looks down -z on the square, the cloister lies to the north ( +x ). y 0 the square.
    b = Toledo()
    k, m = b.k, b.m
    W, Q, S, T, D = m["cath"], m["cath2"], m["cath3"], m["otile"], m["dark"]
    X, ZC, ZE = -23.5, 18.5, 37.0
    R1, R2, R3 = 30.0, 18.6, 8.2
    H1, H2, H3 = 12.0, 20.4, 31.0

    def tier(R, n):
        for i in range(n):
            a = math.pi * (i + 0.5) / n
            c, v, ap, h = math.cos(a), math.sin(a), R * math.cos(math.pi / 2 / n), R * math.sin(math.pi / 2 / n)
            yield i, facing(X + c * ap, ZE + v * ap, c, v), h

    def ends(R, n):
        for i in range(n + 1):
            a = math.pi * i / n
            yield i, facing(X + math.cos(a) * R, ZE + math.sin(a) * R, math.cos(a), math.sin(a))

    # ---- the round end in three steps
    N = 9
    for R, y0, y1, low in ((R1 - 1.5, -4, H1, True), (R2, H1 - 1, H2, False), (R3, H2 - 1, H3, False)):
        for i, F, h in tier(R, N):
            wall(k, W, F, -h, h, y0, y1, 0, 4.5)
            b.rail(F, -h, h, y1, 0, 1.2)
            if low:
                b.pointed(F, 0, 3.6, 9.6, 1.3, 0, 1)
            elif R == R2:
                k.poly(m["pane"], *disc(F, 1.25, 0.05, 0, y0 + 5.2, 14))
                k.grid(Q, [disc(F, r, d, 0, y0 + 5.2, 14) for r, d in ((1.25, 0.05), (1.25, 0.25), (1.6, 0.25), (1.7, 0.0))], True, 25)
            else:
                b.pointed(F, 0, H2 + 3.4, H3 - 1.0, min(1.0, h * 0.6), 0, 1, 0.2, False)
    for (R, y), (r, v) in (((R1 - 1.6, H1 - 0.1), (R2, H1 + 1.4)), ((R2 - 0.1, H2 - 0.1), (R3, H2 + 1.8)), ((R3 - 0.1, H3 - 0.1), (0.1, H3 + 2.8))):
        k.grid(S if R > R3 else T, [[(X + math.cos(math.pi * i / N) * q, u, ZE + math.sin(math.pi * i / N) * q) for i in range(N + 1)] for q, u in ((R, y), (r, v))], angle=15)
    for i, F in ends(R1 - 2.0, N):
        b.buttress(F, 0, -4, H1 + 1.0, 1.4, 2.0, 0.7, 6.6)
    for i, F in ends(R2 - 0.4, N):
        b.buttress(F, 0, H1 - 1, H2 + 2.0, 1.2, 2.2, 0.66, 7.0)
        b.flyer(F, 0, 0.5, H2 + 1.7, R3 - R2 + 0.6, H3 - 2.6)
    for i, F in ends(R3 - 0.2, N):
        k.box(W, (0.8, H3 - H2 + 1.4, 0.8), (0, H2, 0.2), F)
        p = F(0, 0, 0.2)
        b.pin(p[0], p[2], H3 + 1.2, 0.42, 5.0, 2)

    # ---- the nave, both sides
    bays = [mix(-44.6, 9.4, i / 6) for i in range(7)]
    zm, h = (bays[0] + bays[-1]) / 2, (bays[-1] - bays[0]) / 2
    for e in (1, -1):
        G, U, V = (facing(X + e * r, zm, e, 0) for r in (R1, R2, R3 + 0.4))
        to = lambda z: e * (z - zm)  # noqa: E731, B023
        for F, y0, y1 in ((G, -5, H1), (U, H1 - 1, H2), (V, H2 - 1, H3)):
            if F is G and e > 0:
                continue
            wall(k, W, F, -h, h, y0, y1, 0, 4.5)
            b.rail(F, -h, h, y1, 0, 1.2)
        for (r, y), (q, v), mm in (((R1 - 0.1, H1 - 0.1), (R2, H1 + 1.4), S), ((R2 - 0.1, H2 - 0.1), (R3 + 0.4, H2 + 1.8), S), ((R3 + 0.3, H3 - 0.1), (0, H3 + 3.2), T)):
            k.grid(mm, [[(X + e * a, u, mix(bays[0], bays[-1], j / 6)) for j in range(7)] for a, u in ((r, y), (mix(r, q, 0.5), mix(y, v, 0.5)), (q, v))], angle=15)
        for i in range(6):
            s = to((bays[i] + bays[i + 1]) / 2)
            if e < 0:
                b.rect("pane", G, s - 0.7, s + 0.7, 6.4, 9.0, 0.05)
                k.box(Q, (2.0, 0.3, 0.3), (s, 9.0, 0.1), G)
                k.box(Q, (2.0, 0.25, 0.3), (s, 6.15, 0.1), G)
            k.poly(m["pane"], *disc(U, 1.5, 0.05, s, H1 + 4.6, 14))
            k.grid(Q, [disc(U, r, d, s, H1 + 4.6, 14) for r, d in ((1.5, 0.05), (1.5, 0.25), (1.9, 0.25), (2.0, 0.0))], True, 25)
            b.pointed(V, s, H2 + 3.0, H3 - 0.9, 2.4, 0, 3, 0.28, True, "pane", 5)
        for z in bays:
            s = to(z)
            if e < 0:
                b.buttress(G, s, -5, H1 + 0.8, 1.3, 1.1, 0.6, 5.6)
            b.buttress(U, s, H1 - 1, H2 + 1.7, 1.2, 1.8, 0.64, 6.6)
            b.flyer(U, s, 0.2, H2 + 1.5, R3 + 0.4 - R2, H3 - 2.8)
            k.box(W, (0.9, H3 - H2 + 1.4, 0.9), (s, H2, 0.2), V)
            p = V(s, 0, 0.1)
            b.pin(p[0], p[2], H3 + 1.2, 0.46, 5.6, 2)

    # ---- the transept: a rose to each side, the Lions' door below the south one
    A, HT = 8.8, 31.6
    for e in (1, -1):
        out = X + e * (R1 + 1.0)
        G = facing(out, ZC, e, 0)
        wall(k, W, G, -A, A, -5, HT, 0, 4.5)
        half = (abs(out - X) - R3) / 2
        for q in (-1, 1):
            Y = facing(X + e * (R3 + half), ZC + q * A, 0, q)
            wall(k, W, Y, -half, half, H1 - 2, HT, 0, 4.5)
            b.rail(Y, -half, half, HT, 0, 1.2)
            b.pointed(Y, q * -e * -2.0, H2 + 2.6, HT - 1.2, 1.9, 0, 2)
            k.poly(T, (X, HT + 0.2, ZC + q * A), (out, HT + 0.2, ZC + q * A), (out, HT + 3.2, ZC), (X, HT + 3.2, ZC))
            b.buttress(G, q * (A - 0.7), -5, HT + 1.4, 1.9, 1.7, 1.0, 9.6, 3)
        b.rail(G, -A, A, HT, 0, 1.2)
        k.poly(W, (out, HT, ZC - A), (out, HT, ZC + A), (out, HT + 3.2, ZC))
        k.poly(m["pane"], *disc(G, 3.0, 0.05, 0, 23.0, 20))
        k.grid(Q, [disc(G, r, d, 0, 23.0, 20) for r, d in ((3.0, 0.05), (3.0, 0.4), (3.5, 0.4), (3.7, 0.0))], True, 25)
        k.grid(Q, [disc(G, r, 0.12, 0, 23.0, 14) for r in (0.8, 1.1)], True, 25)
        for i in range(10):
            a = TAU * i / 10
            k.pipe(Q, [G(1.1 * math.cos(a), 23 + 1.1 * math.sin(a), 0.12), G(3.0 * math.cos(a), 23 + 3.0 * math.sin(a), 0.12)], 0.1, 4, caps=False)
        ledge(k, Q, G, -A, A, 17.6, 0.4, 0, 0.5)
    G = facing(X - R1 - 1.0, ZC, -1, 0)
    for r, d in ((2.4, 0.1), (3.0, 0.45), (3.6, 0.8), (4.2, 1.15)):
        k.grid(Q, [ogive(G, 0, -0.5, 8.4 + r * 0.9, r + g, d + u, 6) for g, u in ((0, 0), (0, 0.36), (0.6, 0.36), (0.6, 0))], angle=25)
    k.poly(S, *ogive(G, 0, 0, 10.4, 2.4, 0.06, 6))
    for s in (-1.15, 1.15):
        b.rect("door", G, s - 1.0, s + 1.0, 0, 5.0, 0.12)
    k.box(W, (12.0, 4.4, 1.5), (0, 12.8, 0.7), G)
    for s in (-3, 0, 3):
        k.poly(D, *disc(G, 0.8, 1.48, s, 14.9, 10))
    ledge(k, Q, G, -6.2, 6.2, 17.0, 0.5, 1.4, 0.4)

    # ---- the west front: the Door of Pardon in its deep arch between two great buttresses, a rose, a gable with a pediment
    F = facing(X, -47.0, 0, -1)
    B = 11.4
    wall(k, W, F, -B, B, -3, H3, 0, 4)
    for e in (-1, 1):
        k.box(W, (2.9, 27.4, 3.0), (e * (B - 1.4), -3, 1.4), F)
        for y in (7.2, 13.0, 18.6, 24.2):
            k.box(Q, (3.2, 0.4, 3.3), (e * (B - 1.4), y, 1.4), F)
            if y < 24:
                for s in (-0.7, 0.7):
                    statue(k, Q, F(e * (B - 1.4) + s, y + 0.6, 3.05), 2.1, -math.pi / 2)
                k.poly(D, *ogive(F, e * (B - 1.4), y + 0.5, y + 4.4, 1.15, 2.93, 4))
        p = F(e * (B - 1.4), 0, 1.4)
        b.pin(p[0], p[2], 24.6, 1.25, 9.6, 4, 0)
        # the lesser doors each side, their gables
        c = e * 6.45
        for r, d in ((1.35, 0.1), (1.75, 0.4), (2.15, 0.7)):
            k.grid(Q, [ogive(F, c, -0.5, 6.0 + r * 0.9, r + g, d + u, 5) for g, u in ((0, 0), (0, 0.3), (0.4, 0.3), (0.4, 0))], angle=25)
        k.poly(S, *ogive(F, c, 0, 7.1, 1.35, 0.06, 5))
        b.rect("door", F, c - 1.15, c + 1.15, 0, 4.5, 0.12)
        k.grid(Q, [[F(c + s, y + v, d) for s, y in ((-2.5, 8.4), (0, 12.2), (2.5, 8.4))] for v, d in ((0, 0.05), (0, 0.8), (0.4, 0.8), (0.4, 0.0))], angle=20)
    for r, d in ((2.5, 0.1), (3.05, 0.5), (3.6, 0.9), (4.15, 1.3)):
        k.grid(Q, [ogive(F, 0, -0.5, 8.6 + r * 0.95, r + g, d + u, 7) for g, u in ((0, 0), (0, 0.38), (0.6, 0.38), (0.6, 0))], angle=25)
    k.poly(S, *ogive(F, 0, 0, 10.9, 2.5, 0.06, 6))
    for s in (-1.25, 1.25):
        b.rect("door", F, s - 1.05, s + 1.05, 0, 5.2, 0.14)
        k.grid(m["gilt"], [ogive(F, s, 0, 5.9, 1.05 + g, 0.16, 4) for g in (0, 0.14)], angle=25)
    k.box(Q, (0.42, 5.8, 0.5), (0, 0, 0.3), F)
    statue(k, Q, F(0, 5.6, 0.5), 2.3, -math.pi / 2)
    k.grid(Q, [[F(s, y + v, d) for s, y in ((-4.6, 9.8), (0, 16.0), (4.6, 9.8))] for v, d in ((0, 0.05), (0, 1.8), (0.55, 1.8), (0.55, 0.0))], angle=20)
    # the Supper: thirteen figures in a row of niches
    k.box(W, (2 * B - 5.6, 3.6, 1.0), (0, 16.4, 0.5), F)
    n = 13
    for i in range(n):
        s = mix(-7.6, 7.6, i / (n - 1))
        k.poly(D, *ogive(F, s, 16.7, 19.6, 0.5, 1.03, 3))
        k.turned(Q, [(0.34, 16.7), (0.3, 17.5), (0.36, 18.1), (0.14, 18.4), (0.2, 18.7), (0.05, 18.95)], 6, F(s, 0, 1.15), angle=40)
        k.grid(Q, [ogive(F, s, 16.7, 19.7, 0.5 + g, 1.08 + u, 3) for g, u in ((0, 0), (0.08, 0.1))], angle=25)
    for y in (16.1, 20.0):
        ledge(k, Q, F, -8.6, 8.6, y, 0.4, 0, 1.4)
    # a great arch over the rose
    for r, d in ((4.9, 0.0), (5.5, 0.4)):
        k.grid(Q, [[F(x, y, d + u) for x, y in [((r + g) * math.cos(math.pi * i / 14), 24.2 + (r + g) * math.sin(math.pi * i / 14)) for i in range(15)]] for g, u in ((0, 0), (0, 0.4), (0.6, 0.4), (0.6, 0))], angle=25)
    k.poly(m["pane"], *disc(F, 3.0, 0.08, 0, 24.4, 22))
    k.grid(Q, [disc(F, r, d, 0, 24.4, 22) for r, d in ((3.0, 0.08), (3.0, 0.4), (3.5, 0.4), (3.7, 0.05))], True, 25)
    k.grid(Q, [disc(F, r, 0.14, 0, 24.4, 12) for r in (0.7, 1.0)], True, 25)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(Q, [F(1.0 * math.cos(a), 24.4 + 1.0 * math.sin(a), 0.14), F(3.0 * math.cos(a), 24.4 + 3.0 * math.sin(a), 0.14)], 0.09, 4, caps=False)
    k.box(W, (17.0, 1.6, 1.6), (0, H3 - 0.6, 0.0), F)
    ledge(k, Q, F, -8.5, 8.5, H3 + 0.8, 0.5, 0.6, 0.6)
    k.add(W, [F(-6.0, H3 + 1.3, 0.8), F(6.0, H3 + 1.3, 0.8), F(0, H3 + 4.4, 0.8), F(-6.0, H3 + 1.3, -0.8), F(6.0, H3 + 1.3, -0.8), F(0, H3 + 4.4, -0.8)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
    for s, u in ((-8.0, 1.3), (-5.6, 1.6), (0, 4.3), (5.6, 1.6), (8.0, 1.3)):
        p = F(s, 0, 0.2)
        k.turned(Q, [(0.42, H3 + u), (0.42, H3 + u + 0.8), (0.2, H3 + u + 1.0), (0.44, H3 + u + 1.6), (0.04, H3 + u + 3.2)], 8, (p[0], 0, p[2]), angle=30)
    # the railing before the doors
    for i in range(24):
        s = mix(-B - 1, B + 1, i / 23)
        k.pipe(m["iron"], [F(s, 0, 7.4), F(s, 2.6, 7.4)], 0.05, 4)
    for y in (0.5, 2.3):
        b.rect("iron", F, -B - 1, B + 1, y, y + 0.09, 7.4)

    # ---- the Mozarabic chapel: a plain block in the front's right corner, an eight-sided drum, a domed lantern
    cx, cz = X - B - 11.0, -46.4 + 7.4
    b.block(cx - 10.0, cx + 11.0, cz - 9.6, cz + 9.0, -5, 17.4, None, None)
    b.rail(facing(cx + 0.5, cz - 9.6, 0, -1), -10.5, 10.5, 17.4)
    b.rail(facing(cx - 10.0, cz - 0.3, -1, 0), -9.3, 9.3, 17.4)
    k.poly(S, (cx - 10, 17.4, cz - 9.6), (cx + 11, 17.4, cz - 9.6), (cx + 11, 17.4, cz + 9), (cx - 10, 17.4, cz + 9))
    for sx in (-9.2, 10.2):
        for sz in (-8.8, 8.2):
            b.pin(cx + sx, cz + sz, 17.4, 0.7, 7.4)
    r = 7.6
    for i in range(8):
        a = TAU * i / 8
        U = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
        h = r * math.tan(math.pi / 8)
        wall(k, W, U, -h, h, 17.4, 27.0, 0, 4)
        for s in (-1.25, 1.25):
            b.pointed(U, s, 19.4, 25.4, 0.85, 0, 1, 0.22, False)
        b.rail(U, -h, h, 27.0, 0, 1.2)
        c = a + math.pi / 8
        q = r / math.cos(math.pi / 8)
        k.box(Q, (0.9, 9.6, 0.9), (0, 17.4, 0), facing(cx + math.cos(c) * q, cz + math.sin(c) * q, math.cos(c), math.sin(c)))
        b.pin(cx + math.cos(c) * q, cz + math.sin(c) * q, 27.2, 0.46, 5.0, 2)
        k.box(Q, (0.5, 3.2, 0.5), (0, 28.2, 0), facing(cx + math.cos(a) * 6.0, cz + math.sin(a) * 6.0, math.cos(a), math.sin(a)))
        b.rect("dark", facing(cx + math.cos(c) * 6.0, cz + math.sin(c) * 6.0, math.cos(c), math.sin(c)), -0.6, 0.6, 28.6, 30.6, 0.06)
    k.turned(W, [(6.1, 27.0), (6.1, 31.2), (6.5, 31.4), (6.5, 31.8)], 24, (cx, 0, cz), angle=25)
    k.turned(S, [(6.1 * math.cos(t), 31.8 + 6.4 * math.sin(t)) for t in [math.pi / 2 * i / 8 * 0.86 for i in range(9)]], 24, (cx, 0, cz), angle=30)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(Q, [(cx + math.cos(a) * 6.16 * math.cos(t), 31.8 + 6.46 * math.sin(t), cz + math.sin(a) * 6.16 * math.cos(t)) for t in [math.pi / 2 * j / 6 * 0.86 for j in range(7)]], 0.2, 4, caps=False)
    k.turned(Q, [(1.7, 37.7), (1.7, 38.4), (1.3, 38.6), (1.3, 41.6), (1.7, 41.8), (1.7, 42.1), (1.0, 43.0), (0.4, 43.6), (0.3, 44.6), (0.5, 45.0), (0.05, 46.0)], 8, (cx, 0, cz), turn=math.pi / 8, angle=25)
    for i in range(8):
        a = TAU * i / 8
        b.arch("dark", facing(cx + math.cos(a) * 1.21, cz + math.sin(a) * 1.21, math.cos(a), math.sin(a)), 0, 38.9, 0.3, 40.8, 0.05, 5)
    b.cross(m["iron"], cx, 45.8, cz, 1.8)

    # ---- the great tower: four stages of blind arches between corner piers, bells, an eight-sided crown, a spire with three rings of thorns
    W2, Q2 = m["tow"], m["tow2"]
    tx, tz, r = 0.2, -48.6, 6.7
    Y = [-5, 9.0, 20.5, 31.5, 41.5, 52.0]
    keep = b.Q
    b.Q = Q2
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        U = facing(tx + nx * r, tz + nz * r, nx, nz)
        wall(k, W2, U, -r, r, Y[0], Y[-1], 0, 4)
        for y in Y[1:]:
            ledge(k, Q2, U, -r - 0.9, r + 0.9, y - 0.35, 0.5, 0, 1.0)
        for j in range(5):
            y0, y1 = Y[j], Y[j + 1]
            for e in (-1, 1):
                k.box(W2, (1.9, y1 - y0, 0.95), (e * (r - 0.55), y0, 0.42), U)
                for s in (-0.5, 0.5):
                    k.box(Q2, (0.18, y1 - y0 - 1.6, 0.14), (e * (r - 0.55) + s, y0 + 0.8, 0.92), U)
            if j == 4:
                for s in (-2.0, 2.0):
                    k.poly(m["dark"], *ogive(U, s, y0 + 1.6, y1 - 2.4, 1.25, 0.05, 5))
                    k.grid(Q2, [ogive(U, s, y0 + 1.6, y1 - 2.4 + g * 1.4, 1.25 + g, d, 5) for g, d in ((0, 0.05), (0, 0.35), (0.4, 0.35), (0.5, 0.02))], angle=25)
                    k.pipe(m["bronze"], [U(s, y1 - 4.4, 0.1), U(s, y1 - 5.4, 0.1), U(s, y1 - 6.3, 0.1)], [0.3, 0.6, 0.85], 8)
            elif j:
                n = 6
                for i in range(n):
                    s = mix(-4.9, 4.9, (i + 0.5) / n)
                    k.grid(Q2, [ogive(U, s, y0 + 1.0, y1 - 1.6 + g, 0.62 + g, d, 3) for g, d in ((0, 0.02), (0, 0.2), (0.16, 0.2), (0.2, 0.02))], angle=25)
                if j == 1:
                    for i in range(7):                            # a band of black and white tiles
                        k.poly(m["dark" if i % 2 else "white"], *[U(mix(-4.9, 4.9, (i + a) / 7), y0 + 0.2 + v, 0.24) for a, v in ((0, 0), (1, 0), (1, 0.9), (0, 0.9))])
        b.rail(U, -r - 0.9, r + 0.9, Y[-1], 0.7, 1.3, Q2)
    for a in (-1, 1):
        for c in (-1, 1):
            b.pin(tx + a * (r + 0.2), tz + c * (r + 0.2), Y[-1] + 0.2, 1.05, 10.0, 4, math.pi / 4, Q2)
    k.poly(S, *[(tx + a * (r + 0.6), Y[-1] + 0.1, tz + c * (r + 0.6)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    O, y0, y1 = 4.7, Y[-1], 67.6
    for i in range(8):
        a = TAU * i / 8
        U = facing(tx + math.cos(a) * O, tz + math.sin(a) * O, math.cos(a), math.sin(a))
        h = O * math.tan(math.pi / 8)
        wall(k, W2, U, -h, h, y0, y1, 0, 4)
        k.poly(m["dark"], *ogive(U, 0, y0 + 3.0, y1 - 2.6, 0.95, 0.05, 5))
        k.grid(Q2, [ogive(U, 0, y0 + 3.0, y1 - 2.6 + g * 1.4, 0.95 + g, d, 5) for g, d in ((0, 0.05), (0, 0.3), (0.32, 0.3), (0.42, 0.02))], angle=25)
        b.rect(Q2, U, -0.08, 0.08, y0 + 3.0, y1 - 4.2, 0.12)
        b.rail(U, -h, h, y1, 0, 1.0, Q2)
        c = a + math.pi / 8
        q = O / math.cos(math.pi / 8)
        P = facing(tx + math.cos(c) * q, tz + math.sin(c) * q, math.cos(c), math.sin(c))
        k.box(Q2, (0.8, y1 - y0, 1.0), (0, y0, 0.1), P)
        p = P(0, 0, 2.6)
        k.box(W2, (0.8, 8.6, 0.8), (0, y0, 2.6), P)
        b.pin(p[0], p[2], y0 + 8.6, 0.46, 5.2, 2, c, Q2)
        b.flyer(P, 0, 2.4, y0 + 9.4, 0.2, y0 + 12.6, 0.42)
        p = P(0, 0, 0.1)
        b.pin(p[0], p[2], y1 + 0.2, 0.42, 4.6, 2, c, Q2)
    b.Q = keep
    k.turned(m["slate2"], [(3.7, y1 + 0.2), (3.3, y1 + 2.4), (2.3, y1 + 7.0), (1.5, y1 + 11.6), (0.8, y1 + 16.0), (0.3, y1 + 19.4), (0.12, y1 + 21.6)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    for y, q in ((y1 + 4.0, 3.05), (y1 + 9.2, 2.05), (y1 + 14.2, 1.2)):
        k.turned(m["slate2"], [(q - 0.2, y - 0.3), (q + 0.35, y), (q + 0.35, y + 0.22), (q - 0.25, y + 0.5)], 16, (tx, 0, tz), angle=25)
        for i in range(16):
            a = TAU * i / 16
            k.pipe(m["slate2"], [(tx + math.cos(a) * (q + 0.3), y + 0.1, tz + math.sin(a) * (q + 0.3)), (tx + math.cos(a) * (q + 1.2), y + 0.45, tz + math.sin(a) * (q + 1.2))], [0.11, 0.015], 4)
    k.ball(m["gilt"], 0.42, (tx, y1 + 21.8, tz), segs=10, rings=6)
    b.cross(m["iron"], tx, y1 + 22.0, tz, 2.6)

    # ---- behind the round end: two eight-sided chapels, the taller with battlements
    for cx, cz, r, top, castle in ((-20.6, 71.6, 7.4, 20.6, False), (-3.6, 65.4, 9.4, 23.4, True)):
        for i in range(8):
            a = TAU * i / 8
            U = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
            h = r * math.tan(math.pi / 8)
            wall(k, m["ash"] if castle else W, U, -h, h, -6, top, 0, 4.5)
            ledge(k, Q, U, -h, h, 11.4, 0.35, 0, 0.3)
            c, q = a + math.pi / 8, r / math.cos(math.pi / 8)
            px, pz = cx + math.cos(c) * q, cz + math.sin(c) * q
            if castle:
                k.poly(m["pane"], *disc(U, 1.4, 0.05, 0, 16.6, 14))
                k.grid(Q, [disc(U, g, d, 0, 16.6, 14) for g, d in ((1.4, 0.05), (1.4, 0.3), (1.8, 0.3), (1.95, 0.0))], True, 25)
                k.turned(m["ash"], [(1.15, -6), (1.05, top - 2.0), (1.45, top - 1.2), (1.45, top + 1.4)], 10, (px, 0, pz), angle=30)
                for j in range(5):
                    g = c + (j - 2) * 0.8
                    k.box(m["ash"], (0.6, 0.8, 0.5), (0, top + 1.4, -0.25), facing(px + math.cos(g) * 1.45, pz + math.sin(g) * 1.45, math.cos(g), math.sin(g)))
                k.box(m["ash"], (2 * h, 0.8, 0.5), (0, top, 0.1), U)
                for s in (-0.6, 0, 0.6):
                    k.box(m["ash"], (0.9, 0.9, 0.5), (s * h, top + 0.8, 0.1), U)
            else:
                b.pointed(U, 0, 12.6, 18.4, 1.2, 0, 1)
                b.rail(U, -h, h, top, 0, 1.2)
                k.box(W, (1.2, top + 6, 1.2), (0, -6, 0), facing(px, pz, math.cos(c), math.sin(c)))
                b.pin(px, pz, top + 0.6, 0.6, 5.6, 2, c)
        k.turned(S if castle else m["otile"], [(r + 0.3, top - 0.1), (0.1, top + (1.0 if castle else 2.6))], 8, (cx, 0, cz), turn=math.pi / 8, angle=15)
    # the tall slate-roofed lantern over the walk behind the altar
    cx, cz, r = X, 53.0, 3.7
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        U = facing(cx + nx * r, cz + nz * r, nx, nz)
        wall(k, W, U, -r, r, H1, 27.4, 0, 4)
        b.arch("dark", U, 0, 20.6, 1.3, 24.0, 0.05, 8)
        ledge(k, Q, U, -r, r, 27.1, 0.5, 0, 0.5)
    k.turned(m["slate"], [((r + 0.6) * math.sqrt(2), 27.6), (r * 0.7, 30.6), (0.1, 32.6)], 4, (cx, 0, cz), turn=math.pi / 4, angle=20)
    k.turned(m["slate2"], [(0.3, 32.4), (0.4, 33.0), (0.05, 35.2)], 6, (cx, 0, cz), angle=40)

    # ---- the chapels and sacristies packed round it, under tile and slate
    block = b.block
    block(-52.0, -31.0, 57.0, 70.0, -5, 11.0, None, T, 2.6, "x", step=6)
    block(-44.0, -29.0, 70.0, 88.0, -5, 10.0, None, T, 2.8, "z", step=6)
    block(-29.0, 14.0, 74.0, 82.0, -5, 9.0, None, T, 2.0, "x", step=6)
    block(8.0, 25.0, 13.0, 24.0, -4, 13.0, None, T, 2.2, "x", step=6)
    block(6.0, 15.0, 24.0, 58.0, -4, 12.4, None, T, 2.2, "z", step=6)
    block(27.0, 42.0, 40.0, 81.0, -4, 14.0, None, m["slate"], 3.4, "z", step=6)
    block(15.0, 27.0, 58.0, 80.0, -4, 11.4, None, T, 2.4, "z", step=6)
    block(14.6, 27.4, 24.4, 38.6, -4, 19.0, None, m["slate"], 4.6, "x", step=5)
    block(27.4, 42.0, 23.6, 40.0, -4, 16.0, None, None, step=5)
    k.poly(S, (27.4, 16, 23.6), (42, 16, 23.6), (42, 16, 40), (27.4, 16, 40))
    cx, cz, r = 34.7, 31.8, 6.2                                  # the Ochavo: eight sides, a dome, a lantern
    for i in range(8):
        a = TAU * i / 8
        U = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
        h = r * math.tan(math.pi / 8)
        wall(k, W, U, -h, h, 16, 23.6, 0, 4)
        ledge(k, Q, U, -h, h, 23.3, 0.5, 0, 0.5)
        b.arch("dark", U, 0, 18.2, 0.9, 20.8, 0.05, 8)
        b.ring(Q, U, 0, 0.9, 20.8, 0.25, 0.02, 0.2, 8, 18.2)
    k.turned(S, [(6.3 * math.cos(t), 23.8 + 6.0 * math.sin(t)) for t in [math.pi / 2 * i / 7 * 0.85 for i in range(8)]], 16, (cx, 0, cz), turn=math.pi / 16, angle=25)
    k.turned(Q, [(1.7, 29.4), (1.7, 30.0), (1.25, 30.2), (1.25, 33.4), (1.7, 33.6), (1.6, 34.0), (0.5, 35.4), (0.3, 36.4), (0.05, 38.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=25)
    for i in range(8):
        a = TAU * i / 8
        b.arch("dark", facing(cx + math.cos(a) * 1.16, cz + math.sin(a) * 1.16, math.cos(a), math.sin(a)), 0, 30.6, 0.28, 32.6, 0.05, 5)

    # ---- the cloister: two storeys round a garden
    x0, x1, z0, z1 = 7.4, 59.4, -41.0, 13.0
    g0, g1, c0, c1 = 17.0, 50.6, -36.6, 2.4
    HC = 13.4
    for cx, cz, nx, nz, half in ((x1, (z0 + z1 - 15) / 2, 1, 0, (z1 - z0 + 15) / 2), ((x0 + x1) / 2 + 0.6, z0 - 15.0, 0, -1, (x1 - x0) / 2 - 0.6), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2)):
        U = facing(cx, cz, nx, nz)
        wall(k, W, U, -half, half, -5, HC, 0, 5)
        ledge(k, Q, U, -half, half, HC - 0.4, 0.5, 0, 0.5)
        ledge(k, Q, U, -half, half, 6.8, 0.3, 0, 0.22)
        n = round(2 * half / 6)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            if abs(s) > 3 or nz != -1:
                b.rect("pane", U, s - 0.7, s + 0.7, 8.6, 11.0, 0.05)
                k.box(Q, (2.0, 0.3, 0.3), (s, 11.0, 0.1), U)
                k.box(Q, (2.0, 0.24, 0.3), (s, 8.35, 0.1), U)
    U = facing(24.0, z0 - 15.0, 0, -1)                           # its own small door on the street
    b.rect(Q, U, -2.6, 2.6, 0, 6.6, 0.12)
    b.rect("door", U, -1.4, 1.4, 0, 4.4, 0.2)
    for s in (-2.1, 2.1):
        k.column(Q, U, s, 0.5, 0, 5.4, 0.3, 8)
    k.box(Q, (5.4, 0.9, 1.1), (0, 5.4, 0.5), U)
    for U, h in ((facing(g0, (c0 + c1) / 2, 1, 0), (c1 - c0) / 2), (facing(g1, (c0 + c1) / 2, -1, 0), (c1 - c0) / 2), (facing((g0 + g1) / 2, c0, 0, 1), (g1 - g0) / 2), (facing((g0 + g1) / 2, c1, 0, -1), (g1 - g0) / 2)):
        n = 5
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.poly(D, *ogive(U, s, 0.8, 6.8, 2.3, 0.03, 4))
            k.grid(Q, [ogive(U, s, 0.8, 6.8 + g, 2.3 + g, d, 4) for g, d in ((0, 0.03), (0, 0.25), (0.35, 0.25), (0.4, 0.0))], angle=25)
        wall(k, W, U, -h, h, 0, 8.2, 0, 5)
        gallery(k, Q, D, U, h, 8.2, 4.6, 2.8, 0, 0.3)
        ledge(k, Q, U, -h, h, HC - 0.5, 0.5, 0, 0.4)
    k.poly(m["lawn"], (g0, 0.1, c0), (g1, 0.1, c0), (g1, 0.1, c1), (g0, 0.1, c1))
    outer, inner = [(x0, z0 - 15), (x1, z0 - 15), (x1, z1), (x0, z1)], [(g0, c0), (g1, c0), (g1, c1), (g0, c1)]
    ridge = [(mix(p[0], q[0], 0.55), mix(p[1], q[1], 0.55)) for p, q in zip(outer, inner)]
    for i in range(4):
        j = (i + 1) % 4
        for A2, B2, y0, y1 in ((outer, ridge, HC, HC + 2.6), (inner, ridge, HC, HC + 2.6)):
            k.grid(T, [[(mix(A2[i][0], A2[j][0], t / 5), y0, mix(A2[i][1], A2[j][1], t / 5)) for t in range(6)], [(mix(B2[i][0], B2[j][0], t / 5), y1, mix(B2[i][1], B2[j][1], t / 5)) for t in range(6)]], angle=20)
    return b.node("catedral-toledo", 13.0)


BUILD = {"puente-alcantara": alcantara, "puente-san-martin-toledo": san_martin, "alcazar-toledo": alcazar, "puerta-bisagra": bisagra, "catedral-toledo": catedral}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

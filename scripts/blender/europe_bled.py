"""Lake Bled for City Drive, as europe.py: the church on its island with the houses and the 99 steps, the castle on its cliff, St Martin's on the shore.
  python europe_bled.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_heidelberg import Heidelberg  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing  # noqa: E402


def paints():
    return {
        "white": mat("bl_white", 0xF1EDE4, 0.88), "tan": mat("bl_pale", 0xCDBE9F, 0.9), "otile": mat("bl_tile", 0xBE5F3C, 0.88), "btile": mat("bl_tile2", 0x5C4034, 0.92),
        "rub": mat("bl_rubble", 0x9E9788, 0.97), "rub2": mat("bl_rubble2", 0x837D71, 0.98), "quoin": mat("bl_quoin", 0xC98A66, 0.9), "quoin2": mat("bl_trim", 0xE6DCCB, 0.9),
        "lead": mat("bl_lead", 0x3C4245, 0.6, 0.15), "lead2": mat("bl_slate", 0x565D61, 0.62), "green": mat("bl_old", 0x6E7B66, 0.85), "step": mat("bl_base", 0x8E877A, 0.96), "cobble": mat("bl_paving", 0xA39A8A, 0.96),
        "plaster": mat("bl_front", 0xD2C8B4, 0.94), "plaster2": mat("bl_wall", 0xB9AF9D, 0.96), "rock": mat("bl_rock", 0xC6BDAA, 0.98), "rock2": mat("bl_rock2", 0x9A9385, 0.98), "rock3": mat("bl_rock3", 0x77736A, 0.98),
        "turf": mat("bl_turf", 0x55683A, 1.0), "lawn": mat("bl_lawn", 0x64823F, 0.95), "slate": mat("bl_slate2", 0x474D55, 0.6), "slate2": mat("bl_slate3", 0x9AA2A6, 0.62), "spire": mat("bl_roof", 0x8D8B80, 0.8), "red": mat("bl_red", 0xC4583A, 0.88),
        "copper": mat("bl_copper", 0x6FA08E, 0.6, 0.2), "clock": mat("bl_clock", 0xEADFC4, 0.8), "gold": mat("bl_gilt", 0xE0AE3E, 0.3, 0.85), "wood": mat("bl_wood", 0x6B4A34, 0.85), "plank": mat("bl_plank", 0xB07A44, 0.75),
        "blue": mat("bl_awn0", 0x2F6DB5, 0.8), "stripe": mat("bl_awn1", 0xC8453A, 0.8), "stripe2": mat("bl_awn2", 0xEDE6D8, 0.8),
    }


class Bled(Heidelberg):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["white"], self.m["quoin2"]

    def light(self, F, s, y, w, h, q="tan", d=0.0, grille=False):
        """A window in a broad painted frame. w: half its width."""
        k, m = self.k, self.m
        self.rect(m[q], F, s - w - 0.32, s + w + 0.32, y - 0.32, y + h + 0.32, d + 0.03)
        self.rect(m["pane"], F, s - w, s + w, y, y + h, d + 0.05)
        for a in (-1, 1):
            k.box(m["wood"], (0.09, h, 0.09), (s + a * w, y, d + 0.06), F)
        k.box(m["wood"], (0.07, h, 0.08), (s, y, d + 0.06), F)
        k.box(m["wood"], (2 * w, 0.07, 0.08), (s, y + h * 0.55, d + 0.06), F)
        k.box(m["wood"], (2 * w, 0.09, 0.09), (s, y + h - 0.05, d + 0.06), F)
        k.box(m[q], (2 * w + 0.8, 0.12, 0.2), (s, y - 0.36, d + 0.08), F)

    def lancet(self, F, s, y0, y1, half, d=0.0, back="dark", w=0.2, bars=0, q=None):
        k, Q = self.k, q or self.Q
        k.poly(self.m[back], *ogive(F, s, y0, y1, half, d + 0.04, 5))
        k.grid(Q, [ogive(F, s, y0 - (0 if g < 0.01 else 0), y1 + g * 1.3, half + g, d + u, 5) for g, u in ((0, 0.04), (0, 0.18), (w, 0.18), (w * 1.3, 0.02))], angle=25)
        for i in range(1, bars + 1):
            c = s - half + 2 * half * i / (bars + 1)
            self.rect(Q, F, c - 0.06, c + 0.06, y0, y1 - half * 1.1, d + 0.09)
        k.box(Q, (2 * half + 0.7, 0.18, 0.3), (s, y0 - 0.18, d + 0.1), F)

    def rounded(self, F, s, y0, y1, half, d=0.0, back="dark", w=0.18, q=None):
        """The same with a round head."""
        k, Q = self.k, q or self.Q
        run = lambda g: [(s - half - g, y0)] + [(s - (half + g) * math.cos(math.pi * i / 8), y1 - half + (half + g) * math.sin(math.pi * i / 8)) for i in range(9)] + [(s + half + g, y0)]  # noqa: E731
        k.poly(self.m[back], *[F(a, c, d + 0.04) for a, c in run(0)])
        k.grid(Q, [[F(a, c, d + u) for a, c in run(g)] for g, u in ((0, 0.04), (0, 0.16), (w, 0.16), (w * 1.2, 0.02))], angle=25)

    def quoins(self, F, half, y0, y1, step=0.62, wide=0.95, d=0.05):
        """Blocks up both edges of a wall, long and short, red and pale."""
        n = round((y1 - y0) / step)
        for i in range(n):
            a, c, w = mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n) - 0.05, wide if i % 2 else wide * 0.62
            for e in (-1, 1):
                self.k.box(self.m["quoin" if i % 2 else "quoin2"], (w, c - a, d * 2), (e * (half - w / 2 + 0.03), a, 0.01), F)

    def ridged(self, m, sides, ridge, ends=(True, True), under=None):
        """A roof between two runs of eaves and the line of its ridge; ends: hipped down to the eaves' own ends."""
        k = self.k
        for run in sides:
            rows = []
            for i in range(len(run) - 1):
                n = max(1, round(math.dist(run[i], run[i + 1]) / 5))
                rows += [(tuple(mix(p, q, j / n) for p, q in zip(run[i], run[i + 1])), tuple(mix(p, q, j / n) for p, q in zip(ridge[i], ridge[i + 1]))) for j in range(n + (i == len(run) - 2))]
            k.grid(m, [[a for a, _ in rows], [tuple(mix(p, q, 0.5) for p, q in zip(a, c)) for a, c in rows], [c for _, c in rows]], angle=20)
            if under:
                k.grid(under, [[a for a, _ in rows], [(a[0] + (c[0] - a[0]) * 0.13, a[1] - 0.12, a[2] + (c[2] - a[2]) * 0.13) for a, c in rows]], angle=20)
        for i, on in zip((0, -1), ends):
            if on:
                k.poly(m, sides[0][i], sides[1][i], ridge[i])


def turned(k, mark, a, x, z, y=0.0):
    """What has been built since mark on its own axes, swung round by a and set down at ( x, z )."""
    c, s = math.cos(a), math.sin(a)
    k.bent(mark, lambda p, q, r: (x + p * c + r * s, y + q, z - p * s + r * c))


# ------------------------------------------------------------------------ the island
G = 14.9


def belfry(b):
    """The bell tower by itself: white, its corners picked out, an onion of lead with a lantern and a long spike."""
    k, m = b.k, b.m
    H, T = 3.6, 27.6
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(nx * H, nz * H, nx, nz)
        wall(k, m["white"], F, -H, H, -4, T, 0, 3.6)
        b.quoins(F, H, 0.8, T - 0.8)
        k.box(m["rub"], (2 * H + 0.3, 4.8, 0.2), (0, -4, 0.0), F)
        # the cornice, bowed up in the middle
        brow = lambda s: 1.05 * max(0.0, math.cos(min(1.0, abs(s) / 2.1) * math.pi / 2)) ** 1.2  # noqa: E731
        run = [-1 + 2 * i / 16 for i in range(17)]
        k.grid(m["white"], [[F(s * (H + o), T + v + brow(s * H), o) for s in run] for o, v in ((0.0, -0.75), (0.25, -0.6), (0.3, -0.25), (0.7, 0.0), (0.75, 0.32), (0.3, 0.42))], angle=30)
        k.grid(m["lead"], [[F(s * (H + 0.3), T + 0.42 + brow(s * H), 0.3) for s in run], [F(s * H * 0.78, T + 1.5 + brow(s * H) * 0.55, -0.75) for s in run], [F(s * H * 0.7, T + 2.4, -1.05) for s in run]], angle=30)
        k.poly(m["white"], *[F(s * H, T - 0.75 + brow(s * H), 0.0) for s in run], F(H, T - 0.8, 0), F(-H, T - 0.8, 0))
        # the bells' window: two lights under a green stone frame, its little balcony
        k.box(m["green"], (2.7, 0.3, 0.42), (0, 25.9, 0.12), F)
        k.box(m["green"], (2.5, 0.28, 0.4), (0, 21.9, 0.12), F)
        for s in (-1.12, 0, 1.12):
            k.box(m["green"], (0.24, 3.8, 0.28), (s, 22.1, 0.1), F)
        b.rect(m["green"], F, -1.12, 1.12, 24.9, 25.9, 0.1)
        for s in (-0.56, 0.56):
            b.rounded(F, s, 22.2, 25.3, 0.42, 0.08, "dark", 0.1, m["green"])
            for y in (23.0, 23.7, 24.4):
                k.box(m["wood"], (0.84, 0.1, 0.1), (s, y, 0.12), F)
        # the clock in its painted square
        b.rect(m["quoin"], F, -1.3, 1.3, 18.3, 20.9, 0.04)
        b.rect(m["clock"], F, -1.12, 1.12, 18.48, 20.72, 0.06)
        k.grid(m["quoin"], [disc(F, r, 0.09, 0, 19.6, 20) for r in (0.86, 1.02)], True, 30)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(m["wood"], [F(math.cos(a) * q, 19.6 + math.sin(a) * q, 0.1) for q in (0.66, 0.82)], 0.04, 4)
        for a, q in ((2.2, 0.5), (0.4, 0.74)):
            k.pipe(m["gold"], [F(0, 19.6, 0.13), F(math.cos(a) * q, 19.6 + math.sin(a) * q, 0.13)], 0.05, 4)
        for s in (-0.55, 0.55):
            b.rounded(F, s, 14.4, 16.5, 0.38, 0.0, "dark", 0.14)
        for y, h in ((10.2, 0.8), (5.4, 0.8)):
            b.rect(m["dark"], F, -0.3, 0.3, y, y + h, 0.04)
    q = math.sqrt(2)
    L, D = m["lead"], m["lead2"]
    k.turned(L, [((H + 0.72) * q, T + 0.35), ((H + 0.3) * q, T + 0.9), (3.2 * q, T + 1.7), (2.75 * q, T + 2.9), (2.7 * q, T + 3.9)], 4, turn=math.pi / 4, angle=20)
    k.turned(D, [(3.3, T + 3.7), (3.45, T + 4.1), (3.3, T + 4.6), (2.7, T + 5.4), (2.5, T + 6.0), (2.65, T + 6.2), (2.65, T + 6.5), (2.2, T + 6.6)], 8, turn=TAU / 16, angle=20)
    k.turned(m["dark"], [(1.2, T + 6.4), (1.2, T + 11.2)], 8, angle=20)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.box(L, (0.5, 4.6, 0.5), (math.cos(a) * 2.1, T + 6.4, math.sin(a) * 2.1))
    for i in range(8):                                          # the heads of the lantern's arches
        a = TAU * i / 8
        F = facing(math.cos(a) * 2.0, math.sin(a) * 2.0, math.cos(a), math.sin(a))
        b.rect(L, F, -0.85, 0.85, T + 10.0, T + 11.1, 0)
        b.rect(L, F, -0.85, 0.85, T + 6.5, T + 7.3, 0)
    k.turned(L, [(2.2, T + 10.8), (2.75, T + 11.0), (2.8, T + 11.4), (2.3, T + 11.8), (1.75, T + 12.7), (1.35, T + 13.7), (1.15, T + 14.2), (1.3, T + 14.4), (1.15, T + 14.6), (0.72, T + 18.6), (0.95, T + 18.9), (1.05, T + 19.3), (0.8, T + 19.9), (0.35, T + 20.4), (0.22, T + 22.0), (0.12, T + 22.6)], 8, turn=TAU / 16, angle=25)
    k.ball(m["gold"], 0.36, (0, T + 22.9, 0), segs=10, rings=7)
    b.cross(m["gold"], 0, T + 23.2, 0, 2.3, "z")


def church(b):
    """The Assumption: x to the north, z to the east; its floor at 0."""
    k, m = b.k, b.m
    W, X, A, B, EV, RI = m["white"], 6.2, -10.0, 10.2, 8.8, 18.4
    for sg in (-1, 1):
        F = facing(sg * X, (A + B) / 2, sg, 0)
        h = (B - A) / 2
        wall(k, W, F, -h, h, -4, EV, 0, 4)
        ledge(k, m["quoin2"], F, -h, h, EV - 0.55, 0.6, 0, 0.45)
        k.box(m["rub"], (2 * h + 0.2, 4.7, 0.16), (0, -4, 0.0), F)
        at = lambda z: (z - (A + B) / 2) * sg  # noqa: E731
        for z in (-7.0, -1.8):
            b.light(F, at(z), 4.9, 0.62, 2.2, "quoin2")
            b.rect(m["quoin"], F, at(z) - 0.9, at(z) + 0.9, 3.4, 4.0, 0.03)
        if sg < 0:                                               # the south door with its little pediment
            for e in (-1, 1):
                k.box(m["quoin2"], (0.42, 3.0, 0.3), (at(-1.8) + e * 1.0, 0, 0.12), F)
            b.rect(m["copper"], F, at(-1.8) - 0.82, at(-1.8) + 0.82, 0.1, 2.8, 0.08)
            k.box(m["quoin2"], (2.7, 0.35, 0.42), (at(-1.8), 3.0, 0.14), F)
            k.poly(m["quoin2"], F(at(-1.8) - 1.4, 3.35, 0.3), F(at(-1.8) + 1.4, 3.35, 0.3), F(at(-1.8), 4.2, 0.3))
    F = facing(0, A, 0, -1)
    wall(k, W, F, -X, X, -4, EV, 0, 4)
    ledge(k, m["quoin2"], F, -X, X, EV - 0.55, 0.6, 0, 0.45)
    b.quoins(F, X, 0.6, EV - 0.7, 0.7)
    for s in (-3.0, 3.0):
        b.light(F, s, 4.9, 0.6, 2.0, "quoin2")
    b.rounded(F, 0, 0.0, 3.2, 1.0, 0, "dark", 0.3)
    F = facing(0, B, 0, 1)                                       # the east gable with the little turret behind its peak
    wall(k, W, F, -X, X, -4, EV, 0, 4)
    k.grid(W, [[F(mix(-X, 0, t), mix(EV, RI + 0.3, t), 0) for t in (0, 0.33, 0.66, 1)], [F(mix(X, 0, t), mix(EV, RI + 0.3, t), 0) for t in (0, 0.33, 0.66, 1)]], angle=20)
    for e in (-1, 1):
        k.grid(m["quoin2"], [[F(e * (X + 0.35), EV + 0.1 + o, d), F(0, RI + 0.5 + o, d)] for o, d in ((-0.25, 0.12), (0.2, 0.12), (0.2, -0.6))], angle=20)
    for s, y in ((-1.7, 13.4), (1.7, 10.6)):
        b.rect(m["dark"], F, s - 0.32, s + 0.32, y, y + 0.7, 0.04)
    b.hip_z(m["otile"], -X, X, A, B, EV, RI, 6.0, 0.0, 0.55)
    z = B - 1.7
    k.box(m["lead"], (1.7, 2.6, 1.7), (0, RI - 1.6, z))
    k.turned(m["lead"], [(1.35, RI + 0.9), (1.45, RI + 1.2), (1.0, RI + 1.5)], 8, (0, 0, z), turn=TAU / 16, angle=20)
    k.turned(m["dark"], [(0.6, RI + 1.3), (0.6, RI + 3.6)], 8, (0, 0, z), angle=20)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.box(m["lead"], (0.26, 2.3, 0.26), (math.cos(a) * 0.86, RI + 1.4, z + math.sin(a) * 0.86))
    k.turned(m["lead2"], [(0.9, RI + 3.5), (1.4, RI + 3.7), (0.95, RI + 4.2), (0.45, RI + 4.6), (0.62, RI + 5.0), (0.85, RI + 5.5), (0.6, RI + 6.1), (0.2, RI + 6.6), (0.08, RI + 8.0)], 8, (0, 0, z), turn=TAU / 16, angle=30)
    b.cross(m["gold"], 0, RI + 7.9, z, 1.1, "z")
    # the side chapels: half an octagon each, a lead cap
    for sg, zc in ((-1, 5.4), (1, 4.6)):
        ring = [(sg * X, zc - 4.0), (sg * (X + 1.9), zc - 4.0), (sg * (X + 3.5), zc - 1.7), (sg * (X + 3.5), zc + 1.7), (sg * (X + 1.9), zc + 4.0), (sg * X, zc + 4.0)]
        for (xa, za), (xc, zc2) in zip(ring, ring[1:]):
            q = math.dist((xa, za), (xc, zc2))
            nx, nz = (zc2 - za) / q, -(xc - xa) / q
            if nx * sg + 0.01 < 0:
                nx, nz = -nx, -nz
            if abs(nx) < 0.01:
                nz = 1 if (za + zc2) / 2 > zc else -1
            F = facing((xa + xc) / 2, (za + zc2) / 2, nx, nz)
            wall(k, W, F, -q / 2, q / 2, -4, 6.6, 0, 3)
            ledge(k, m["quoin2"], F, -q / 2, q / 2, 6.2, 0.45, 0, 0.35)
            if q > 2.4:
                b.light(F, 0, 3.2, 0.5, 1.6, "quoin2")
        cap = [(x + (0.45 * sg if abs(x) > X + 0.1 else 0), 6.6, zc + (z - zc) * 1.1) for x, z in ring]
        for p, o in zip(cap, cap[1:]):
            k.poly(m["lead2"], p, o, (sg * X, 9.3, zc))
    # the sanctuary and sacristies behind it, low under one tiled roof
    b.block(-5.2, 6.6, B, 19.4, -4, 5.4, W, None, trim=False)
    b.hip_z(m["otile"], -5.2, 6.6, B, 19.4, 5.4, 10.4, 0.0, 4.6, 0.5)
    b.block(6.6, 10.6, B + 1.4, 17.8, -4, 3.6, W, m["otile"], 2.2, "z", 0.4, trim=False)
    F = facing(0.7, 19.4, 0, 1)
    ledge(k, m["quoin2"], F, -5.9, 5.9, 5.0, 0.4, 0, 0.3)
    b.rounded(F, -2.6, 0.9, 3.4, 0.85, 0, "pane", 0.25)
    b.rounded(F, 2.6, 0.9, 3.4, 0.85, 0, "pane", 0.25)
    for sg in (-1, 1):
        F = facing(-5.2 if sg < 0 else 6.6, 14.8, sg, 0)
        ledge(k, m["quoin2"], F, -4.6, 4.6, 5.0, 0.4, 0, 0.3)
        if sg < 0:
            b.light(F, 0, 1.8, 0.5, 1.6, "quoin2")


def pletna(b, x, z, turn, ms):
    """One of the lake's covered boats, that a boatman stands up to row."""
    k, m = b.k, b.m
    mark = k.mark()
    rows = []
    for t in (0, 0.06, 0.2, 0.45, 0.7, 0.88, 1):
        w = 1.15 * math.sin(math.pi * min(1, 0.12 + t * 0.8)) ** 0.7
        y = 0.55 + 0.5 * abs(t - 0.42) ** 2 * 3
        s = mix(-3.9, 4.1, t)
        rows.append([(s, y, -w), (s, y - 0.12, -w * 1.02), (s, -0.25, -w * 0.62), (s, -0.25, w * 0.62), (s, y - 0.12, w * 1.02), (s, y, w), (s, y - 0.1, w * 0.9), (s, 0.12, w * 0.6), (s, 0.12, -w * 0.6), (s, y - 0.1, -w * 0.9)])
    k.grid(m["plank"], rows, True, 30, True)
    for s in (-2.4, 2.2):
        for e in (-1, 1):
            k.box(m["plank"], (0.09, 1.75, 0.09), (s, 0.5, e * 0.95))
    n = 9
    for i in range(n):
        a, c = mix(-2.8, 2.6, i / n), mix(-2.8, 2.6, (i + 1) / n)
        arc = [(2.15 + 0.5 * math.cos(math.pi / 2 * q), 1.15 * q) for q in (-1, -0.66, -0.33, 0, 0.33, 0.66, 1)]
        k.grid(m[ms[i % len(ms)]], [[(s, y, w) for y, w in arc] for s in (a, c)], angle=40)
    for e in (-1, 1):
        k.grid(m[ms[0]], [[(s, y, e * 1.15) for s in (-2.8, 0, 2.6)] for y in (2.15, 1.9)], angle=20)
        k.box(m["plank"], (4.6, 0.08, 0.3), (0, 0.6, e * 0.7))
    c, s = math.cos(turn), math.sin(turn)
    k.bent(mark, lambda p, q, r: (x + p * c - r * s, q, z + p * s + r * c))


def island():
    # heading 0: x north, z east, y from the lake.
    b = Bled()
    k, m = b.k, b.m
    a = math.radians(6.6)
    mark = k.mark()
    church(b)
    turned(k, mark, a, -2.8, -5.0, G)
    mark = k.mark()
    belfry(b)
    turned(k, mark, a, -13.8, 4.2, G)
    # the yard on top, walled where the hill drops away
    ring = [(-60, -5.6), (-34, -5.0), (-30, 14), (-10, 19), (10, 19.6), (15.5, 6), (14.4, -4), (12, -20), (-10, -24), (-30, -24.5), (-60, -23)]
    k.poly(m["cobble"], *[(x, G, z) for x, z in ring])
    b.prism("rub", ring, G - 9, G + 0.12, None, 5)
    b.prism("rub2", [(x * 0.998, z * 0.998) for x, z in ring[1:7]] + [(10, 0), (-25, 0)], G - 2, G + 0.1, None, 9)
    k.poly(m["lawn"], *[(x, G + 0.06, z) for x, z in ((-28.5, 0.5), (-19.5, 0.5), (-19.5, 14.6), (-27.4, 12.6))])
    for (xa, za), (xc, zc) in zip(ring[1:7], ring[2:8]):         # a low wall round its edge
        q = math.dist((xa, za), (xc, zc))
        k.box(m["rub"], (q, 0.95, 0.45), (0, G, 0), facing((xa + xc) / 2, (za + zc) / 2, -(zc - za) / q, (xc - xa) / q))
    # the provost's house, the bakery between, the sexton's house at the head of the steps
    W = m["white"]

    def house(x0, x1, z0, z1, foot, eave, up, floors, step=2.8, sides="nesw", a_=None):
        for nx, nz, name in ((1, 0, "n"), (-1, 0, "s"), (0, 1, "e"), (0, -1, "w")):
            h = (z1 - z0) / 2 if nx else (x1 - x0) / 2
            F = facing(x1 if nx > 0 else x0 if nx < 0 else (x0 + x1) / 2, z1 if nz > 0 else z0 if nz < 0 else (z0 + z1) / 2, nx, nz)
            wall(k, W, F, -h, h, foot, eave, 0, 4)
            ledge(k, m["quoin2"], F, -h, h, eave - 0.35, 0.35, 0, 0.35)
            if name in sides:
                n = max(1, int((2 * h - 1.0) / step))
                for y in floors:
                    for i in range(n):
                        b.light(F, (i - (n - 1) / 2) * step, y, 0.42, 1.25)
        r = (z1 - z0) / 2 * (0.9 if a_ is None else a_)
        b.hip(m["otile"], x0, x1, z0, z1, eave, eave + up, r, r, 0.7)

    house(-50.0, -30.4, -21.0, -8.4, 6, G + 7.0, 6.2, (G + 1.0, G + 4.4), 3.0)
    house(-58.6, -50.0, -20.8, -8.0, 6, G + 5.0, 3.4, (G + 1.6,), 2.8, "ew", 0.6)
    house(-74.4, -60.0, -29.8, -18.4, 0, G + 1.6, 3.6, (G - 2.2,), 3.0, "sw")
    X0, X1, Z0, Z1, E, R = -73.2, -58.8, -18.2, -6.4, G + 4.4, G + 11.0
    c = (Z0 + Z1) / 2
    for sg in (-1, 1):
        F = facing((X0 + X1) / 2, Z1 if sg > 0 else Z0, 0, sg)
        wall(k, W, F, -7.2, 7.2, 0, E, 0, 4)
        for s in (-4.6, -1.5, 1.6, 4.7):
            b.light(F, s, G + 1.0, 0.42, 1.3)
    J = 0.62                                                     # where the gable's top is cut back into a small hip
    for x, nx in ((X0, -1), (X1, 1)):
        F = facing(x, c, nx, 0)
        h = (Z1 - Z0) / 2
        wall(k, W, F, -h, h, 0, E, 0, 4)
        top = mix(E, R, J)
        k.grid(W, [[F(-h, E, 0), F(0, E, 0), F(h, E, 0)], [F(-h * (1 - J), top, 0), F(0, top, 0), F(h * (1 - J), top, 0)]], angle=20)
        k.poly(m["otile"], F(-h * (1 - J) - 0.5, top - 0.35, 0.6), F(h * (1 - J) + 0.5, top - 0.35, 0.6), F(0, R + 0.02, -3.0))
        for s in (-1.7, 1.7):
            b.light(F, s, E + 1.3, 0.5, 1.2)
        for y, ss in ((G + 0.6, (-3.4, 0, 3.4)), (G - 3.2, (-3.4, 0, 3.4))):
            for s in ss:
                b.light(F, s, y, 0.52, 1.4)
    for sg in (-1, 1):
        z = c + sg * ((Z1 - Z0) / 2 + 0.75)
        lo = E - 0.75 * (R - E) / ((Z1 - Z0) / 2)
        q = lambda t, x: (x, mix(lo, R, t), mix(z, c, t))  # noqa: E731
        t = (mix(E, R, J) - 0.35 - lo) / (R - lo)
        k.grid(m["otile"], [[q(0, X0 - 0.6), q(0, (X0 + X1) / 2), q(0, X1 + 0.6)], [q(t, X0 - 0.6), q(t, (X0 + X1) / 2), q(t, X1 + 0.6)], [q(1, X0 + 3.0), q(1, (X0 + X1) / 2), q(1, X1 - 3.0)]], angle=20)
        k.grid(m["wood"], [[(X0 - 0.6, lo - 0.02, z), (X1 + 0.6, lo - 0.02, z)], [(X0 - 0.6, E - 0.1, c + sg * (Z1 - Z0) / 2), (X1 + 0.6, E - 0.1, c + sg * (Z1 - Z0) / 2)]], angle=20)
    for x, z in ((-66, -13.6), (-41, -13), (-36, -17)):
        k.box(W, (1.0, 3.4, 1.0), (x, G + (9.0 if x < -60 else 10.6), z))
        k.box(m["otile"], (1.3, 0.25, 1.3), (x, G + (12.4 if x < -60 else 14.0), z))
    # the hermitage north of the church, and the low shed
    house(14.4, 22.2, -13.0, -4.4, G - 8, G + 3.2, 3.6, (G + 0.8,), 3.4, "nsw", 0.95)
    # ---- the 99 steps, between rough walls
    lo, hi, Z, wide = (-101.0, 0.55), (-61.5, G), -2.2, 7.4
    b.flight(m["step"], (lo[0], lo[1], Z), (hi[0], hi[1], Z), wide, 60, -3)
    for e in (-1, 1):
        flare = lambda t: Z + e * (wide / 2 + 0.35 + 3.2 * max(0, 0.16 - t) ** 1.3 * 10.5)  # noqa: E731,B023
        rows = []
        for t in (0, 0.04, 0.1, 0.16, 0.3, 0.45, 0.6, 0.8, 1.0):
            x, y, z = mix(lo[0], hi[0], t), mix(lo[1], hi[1], t) + 1.05, flare(t)
            rows.append([(x, -3, z - 0.36), (x, y, z - 0.36), (x, y + 0.08, z), (x, y, z + 0.36), (x, -3, z + 0.36)])
        k.grid(m["rub"], rows, False, 25)
        k.poly(m["rub"], *rows[0])
    k.box(m["step"], (9.0, 3.5, 24.0), (-105.0, -3, Z - 1))
    k.box(m["step"], (3.0, 3.35, 34.0), (-111.0, -3, Z - 2))
    # the terraces beside them, and the little chapel of the Virgin on the middle one
    for x0, x1, z0, z1, y in ((-98, -78, -17.5, -6.6, 3.6), (-92, -76, -16.6, -6.5, 6.3), (-87, -73, -16.2, -6.45, 8.6)):
        b.prism("rub", [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], -3, y, "turf", 5)
    cx, cz, y = -82.4, -12.0, 8.6
    for nx, nz, h, d in ((1, 0, 2.6, 2.1), (-1, 0, 2.6, 2.1), (0, 1, 2.1, 2.6), (0, -1, 2.1, 2.6)):
        F = facing(cx + nx * d, cz + nz * d, nx, nz)
        wall(k, W, F, -h, h, y - 1, y + 3.2, 0, 3)
        for s in (-1.15, 1.15) if nx else (0,):
            b.rounded(F, s, y + 0.8, y + 2.5, 0.6, 0, "dark", 0.14)
    k.turned(m["btile"], [(4.5, y + 2.9), (3.1, y + 4.0), (1.7, y + 5.9), (0.7, y + 7.7), (0.05, y + 8.7)], 4, (cx, 0, cz), turn=math.pi / 4, angle=20)
    k.ball(m["lead"], 0.2, (cx, y + 8.9, cz), segs=8, rings=6)
    b.cross(m["lead"], cx, y + 9.0, cz, 0.8, "z")
    # boats waiting at the landing
    pletna(b, -109.8, 9.0, 1.5, ("blue",))
    pletna(b, -112.6, 0.5, 1.65, ("stripe", "stripe2"))
    pletna(b, -114.6, -9.5, 1.5, ("blue",))
    pletna(b, -105.0, 13.8, 0.25, ("stripe", "stripe2"))
    # lamps along the edge of the yard
    for x, z in ((-61, 1.8), (-44, -5.6), (-31, -2.0)):
        k.pipe(m["lead"], [(x, G, z), (x, G + 3.4, z)], 0.06, 6)
        k.turned(m["glow"], [(0.12, G + 3.4), (0.24, G + 3.9), (0.02, G + 4.1)], 6, (x, 0, z), angle=20)
    return k.node("bled-island", 6.0, 0.5, 14)


# ------------------------------------------------------------------------ the castle on its cliff
def edge(p, q, inside):
    """The frame of a wall from p to q ( x, z ), facing away from `inside`, and half its length."""
    h = math.dist(p, q) / 2
    nx, nz = (q[1] - p[1]) / (2 * h), -(q[0] - p[0]) / (2 * h)
    c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    if (c[0] - inside[0]) * nx + (c[1] - inside[1]) * nz < 0:
        nx, nz = -nx, -nz
    return facing(c[0], c[1], nx, nz), h


def castle():
    # heading 0: x north, z east; 0 is the top of the crag, 118 m over the lake.
    b = Bled()
    k, m = b.k, b.m
    rnd = random.Random(8)
    P, P2, T = m["plaster"], m["plaster2"], m["otile"]
    UP, LO = 7.6, 1.0

    def walls(pts, inside, y0, y1, mm, step=4.5):
        for p, q in zip(pts, pts[1:]):
            F, h = edge(p, q, inside)
            wall(k, mm, F, -h, h, y0, y1, 0, step)

    def shutter(F, s, y, w=0.55, h=1.3):
        """A window between shutters painted in red and white triangles."""
        b.rect(m["pane"], F, s - w, s + w, y, y + h, 0.05)
        for a in (-w, 0, w):
            k.box(m["wood"], (0.09, h, 0.09), (s + a, y, 0.06), F)
        for a in (0, h * 0.5, h):
            k.box(m["wood"], (2 * w + 0.1, 0.08, 0.09), (s, y + a - 0.04, 0.06), F)
        for e in (-1, 1):
            x0, x1 = s + e * (w + 0.1), s + e * (2 * w + 0.15)
            b.rect(m["white"], F, min(x0, x1), max(x0, x1), y, y + h, 0.09)
            for t in (0, 0.5):
                k.poly(m["red"], F(x0, y + h * t, 0.11), F(x1, y + h * (t + 0.25), 0.11), F(x0, y + h * (t + 0.5), 0.11))

    def diamond(F, s, y, w=0.55, h=1.25):
        """One in a painted frame of slanting stripes."""
        b.rect(m["clock"], F, s - w - 0.42, s + w + 0.42, y - 0.36, y + h + 0.36, 0.03)
        for i in range(5):
            for e in (-1, 1):
                v = y - 0.3 + (h + 0.5) * i / 5
                k.poly(m["wood"], F(s + e * (w + 0.04), v, 0.045), F(s + e * (w + 0.4), v + 0.18, 0.045), F(s + e * (w + 0.4), v + 0.36, 0.045), F(s + e * (w + 0.04), v + 0.18, 0.045))
        b.rect(m["pane"], F, s - w, s + w, y, y + h, 0.05)
        k.box(m["wood"], (0.08, h, 0.08), (s, y, 0.06), F)
        k.box(m["wood"], (2 * w, 0.08, 0.08), (s, y + h * 0.5, 0.06), F)

    # ---- the crag: down from the walls' foot, white where it is sheer, green on its ledges
    top = [(-4, -57, -6, 7, -16), (-26, -56, -1, 15, -36), (-39, -42, 1, 21, -60), (-51, -22, 3, 24, -77), (-57, -4, 3, 25, -80), (-60, 8, 2, 24, -78), (-57, 23, 0, 23, -66), (-48, 36, -2, 18, -48), (-35, 44, -4, 11, -30), (-18, 45, -7, 7, -18)]
    away = [(0.3, -1.0), (-0.45, -0.9), (-0.8, -0.55), (-0.95, -0.25), (-1, -0.02), (-1, 0.12), (-0.88, 0.45), (-0.6, 0.8), (-0.2, 1.0), (0.2, 1.0)]
    nu, prof = 96, ((0, 0), (0.03, 0.05), (0.08, 0.1), (0.14, 0.13), (0.2, 0.17), (0.26, 0.2), (0.33, 0.24), (0.4, 0.29), (0.47, 0.34), (0.54, 0.4), (0.61, 0.46), (0.68, 0.54), (0.75, 0.63), (0.83, 0.74), (0.91, 0.86), (1, 1.0))
    beat = [rnd.uniform(-1, 1) for _ in range(40)]

    def rib(t, scale, seed):
        """Smooth chance along the face: buttresses and clefts."""
        q = t * scale + seed
        j = int(q)
        f = q - j
        return mix(beat[j % 40], beat[(j + 1) % 40], f * f * (3 - 2 * f))

    grid, tone = [], []
    for r, (v, o) in enumerate(prof):
        row, hue = [], []
        for i in range(nu + 1):
            t = i / nu * (len(top) - 1)
            j = min(len(top) - 2, int(t))
            f = t - j
            x, z, y, out, foot = (mix(p, q, f) for p, q in zip(top[j], top[j + 1]))
            ax, az = (mix(p, q, f) for p, q in zip(away[j], away[j + 1]))
            q = math.hypot(ax, az)
            deep = 2.6 * rib(i / nu, 15, 0) + 1.5 * rib(i / nu, 34, 7.3 + v * 1.4) + 0.6 * rib(i / nu, 70, v * 31)
            d = out * o + deep * min(1, v * 9) * min(1, out / 16) * (1 - 0.35 * v)
            row.append((x + ax / q * d, mix(y, foot, v) + (rnd.uniform(-0.8, 0.8) if 0 < v < 1 else 0), z + az / q * d))
            hue.append(deep)
        grid.append(row)
        tone.append(hue)
    faces = {}
    for r in range(len(grid) - 1):
        for i in range(nu):
            a, c, d, e = grid[r][i], grid[r][i + 1], grid[r + 1][i + 1], grid[r + 1][i]
            side, low = abs(i / nu - 0.47) * 2, r / (len(grid) - 2)
            green = rib(i / nu, 22, 11 + r * 0.9) + 1.5 * max(0, side - 0.62) * 2.2 + 0.9 * max(0, low - 0.62) * 2 - (0.72 if r > 1 else 0.35)
            streak = rib(i / nu, 46, 3 + r * 0.25) * 0.6 + tone[r][i] * 0.22
            mm = "turf" if green > 0 else "rock3" if streak < -0.48 else "rock2" if streak < -0.1 else "rock"
            quad = [a, c, d, e]
            faces.setdefault(mm, []).append([(0, 1, 2), (0, 2, 3)] if (i + r) % 2 else [(0, 1, 3), (1, 2, 3)])
            faces.setdefault(mm + "#", []).append(quad)
    for mm in [q for q in faces if not q.endswith("#")]:
        seen, verts, tris = {}, [], []
        for pick, quad in zip(faces[mm], faces[mm + "#"]):
            ids = []
            for p in quad:
                if p not in seen:
                    seen[p] = len(verts)
                    verts.append(p)
                ids.append(seen[p])
            tris += [tuple(ids[v] for v in t) for t in pick]
        k.add(m[mm], verts, tris, 38)
    # ---- terraces: the upper court over the cliff, the lower one behind it
    upper = [(-36.2, -32.3), (-47.5, -18), (-51.5, -1), (-53.6, 8.6), (-44.4, 11), (-20.6, -2), (-20.6, -13.3), (-24, -34)]
    walls(upper[:5], (-30, -8), -9, UP + 0.95, P2)
    walls([(-53.6, 8.6), (-51.0, 13), (-50.0, 26), (-42, 31), (-30.2, 37)], (-30, 15), -10, 3.4, m["rub"])
    k.poly(m["cobble"], *[(x, UP, z) for x, z in upper])
    k.poly(m["cobble"], *[(x, LO, z) for x, z in ((-44, 11), (-53, 9), (-50, 26), (-42, 31), (-30, 36), (-11, 25), (-3, 10), (-4, -13), (-20, -13))])
    # ---- the long house between the courts, that stands over the cliff
    E = 15.6
    ne, sw = [(-19.4, -14.0), (-21.6, 4.6), (-39.5, 17.9)], [(-27.0, -14.6), (-29.4, -0.4), (-44.6, 9.2)]
    walls(ne, (-26, 0), -6, E, P)
    walls(sw, (-22, 2), -6, E, P)
    walls([ne[2], sw[2]], (-30, 3), -8, E, P)
    walls([ne[0], sw[0]], (-26, 0), -6, E, P)
    c = lambda pts, y, f: [(mix(-26.5, x, 1 + f), y, mix(1.0, z, 1 + f)) for x, z in pts]  # noqa: E731
    b.ridged(T, (c(ne, E - 0.15, 0.06), c(sw, E - 0.15, 0.06)), [(-23.4, 20.4, -12.0), (-25.7, 20.6, 1.8), (-39.2, 20.4, 11.6)], (True, True), m["wood"])
    F, h = edge(ne[1], ne[2], (-26, 0))
    for i in range(6):
        diamond(F, mix(-h + 2.2, h - 2.2, i / 5), 11.2)
        if i % 2:
            b.rect(m["dark"], F, mix(-h + 2.2, h - 2.2, i / 5) - 0.24, mix(-h + 2.2, h - 2.2, i / 5) + 0.24, 6.0, 7.0, 0.04)
    F, h = edge(ne[0], ne[1], (-26, 0))
    for i in range(4):
        diamond(F, mix(-h + 3, h - 3, i / 3), 11.2)
    F, h = edge(sw[1], sw[2], (-22, 2))
    sgn = 1 if F(1, 0, 0)[2] > F(0, 0, 0)[2] else -1
    for i in range(4):
        b.rounded(F, sgn * (h - 2.0 - 2.3 * i), 10.6, 13.6, 0.75, 0, "dark", 0.2)
    b.rounded(F, sgn * (-h + 2.6), 8.0, 10.6, 0.7, 0, "dark", 0.2)
    b.light(F, sgn * (-h + 5.6), 11.0, 0.5, 1.3)
    F, h = edge(sw[0], sw[1], (-22, 2))
    for s in (-4.6, 0, 4.6):
        shutter(F, s, 11.4)
        b.light(F, s, 8.2, 0.45, 1.3)
    F, h = edge(ne[2], sw[2], (-30, 3))
    for s in (-3.0, 0, 3.0):
        b.rounded(F, s, 10.4, 13.6, 0.9, 0, "pane", 0.25)
    b.light(F, 0, 5.4, 0.5, 1.2)
    # ---- the old palace and its chapel, round the upper court to the north and west
    out, in_ = [(-4.1, -14.4), (-6.6, -24.9), (-11.9, -33.9), (-28.0, -48.7)], [(-19.0, -14.2), (-21.8, -30.0), (-24.5, -33.0), (-35.6, -36.6)]
    E = 15.0
    walls(out, (-18, -28), -8, E, P)
    walls(in_, (-14, -30), -2, E, P2)
    walls([out[0], in_[0]], (-13, -25), -6, E, P)
    walls([out[3], in_[3]], (-20, -35), -9, E, P)
    c = lambda pts, f: [(mix(-16.5, x, 1 + f), E - 0.15, mix(-29, z, 1 + f)) for x, z in pts]  # noqa: E731
    b.ridged(T, (c(out, 0.05), [(x - (0.7 if i < 3 else 0.5), E - 0.15, z + (0 if i < 3 else 0.5)) for i, (x, z) in enumerate(in_)]), [(-11.6, 20.6, -18.5), (-14.4, 20.8, -27.4), (-18.6, 20.8, -33.8), (-28.4, 20.4, -40.0)], (True, True), m["wood"])
    F, h = edge(in_[0], in_[1], (-14, -30))
    for i, s in enumerate((-6, -2.2, 2.2, 6)):
        shutter(F, s, 11.8)
        shutter(F, s, UP + 1.0, 0.55, 1.4) if i != 1 else b.rounded(F, s, UP, UP + 2.6, 0.8, 0, "wood", 0.3)
    for p, q, n in ((out[0], out[1], 3), (out[1], out[2], 3), (out[2], out[3], 5), (out[3], in_[3], 3)):
        F, h = edge(p, q, (-18, -28))
        for i in range(n):
            b.light(F, mix(-h, h, (i + 0.5) / n), 11.4, 0.45, 1.25)
            if i % 2 == 0:
                b.light(F, mix(-h, h, (i + 0.5) / n), 6.6, 0.4, 1.0)
    ox, oz, r = -31.0, -31.8, 4.3                                # the chapel's end: five sides, brick-red stones painted up its corners
    pts = [(ox + math.cos(TAU * i / 8 + TAU / 16) * r, oz + math.sin(TAU * i / 8 + TAU / 16) * r) for i in range(8)]
    b.prism("tan", pts, -9, 16.0, None, 4)
    for i, (x, z) in enumerate(pts):
        a = TAU * i / 8 + TAU / 16
        F = facing(x, z, math.cos(a), math.sin(a))
        for j in range(11):
            if j % 2:
                k.box(m["quoin"], (0.62, 0.5, 0.16), (0, UP + 1.0 + j * 0.62, -0.02), F)
        a += TAU / 16
        F = facing(ox + math.cos(a) * r * math.cos(TAU / 16), oz + math.sin(a) * r * math.cos(TAU / 16), math.cos(a), math.sin(a))
        b.lancet(F, 0, UP + 2.2, UP + 5.0, 0.42, 0, "pane", 0.16)
        ledge(k, m["wood"], F, -1.8, 1.8, 15.7, 0.35, 0, 0.4)
    k.turned(T, [(5.3, 15.8), (3.2, 18.4), (0.05, 22.4)], 8, (ox, 0, oz), turn=TAU / 16, angle=20)
    k.ball(m["lead"], 0.25, (ox, 22.5, oz), segs=8, rings=6)
    # ---- the round tower over the lake
    x, z = -26.3, 34.4
    k.turned(m["rub"], [(6.2, -14), (5.5, 1.6), (5.2, 1.9)], 24, (x, 0, z), angle=30)
    k.turned(P2, [(4.75, 1.8), (4.7, 9.0)], 24, (x, 0, z), angle=30)
    k.turned(P, [(4.7, 9.0), (4.7, 17.4)], 24, (x, 0, z), angle=30)
    k.turned(m["wood"], [(4.7, 17.0), (5.6, 17.35), (5.6, 17.5)], 24, (x, 0, z), angle=20)
    k.turned(T, [(5.7, 17.4), (4.6, 18.8), (2.4, 22.2), (0.06, 26.0)], 24, (x, 0, z), angle=30)
    k.pipe(m["lead"], [(x, 25.8, z), (x, 27.8, z)], 0.07, 5)
    for a, y in ((3.4, 14.4), (2.4, 14.4), (1.5, 14.4), (3.0, 10.4), (2.0, 7.4), (4.2, 14.4)):
        F = facing(x + math.cos(a) * 4.68, z + math.sin(a) * 4.68, math.cos(a), math.sin(a))
        b.rect(m["quoin2"], F, -0.5, 0.5, y - 0.2, y + 1.2, 0.05)
        b.rect(m["dark"], F, -0.28, 0.28, y, y + 1.0, 0.07)
    # ---- the covered wall from it to the gate tower, and on along the back
    o, i_ = [(-22.6, 32.6), (-11.1, 26.2), (-5.7, 18.3), (-3.6, 12.6)], [(-24.7, 27.4), (-13.8, 20.2), (-9.6, 15.4), (-7.6, 11.6)]
    E = 8.6
    walls(o, (-20, 12), -12, E, P2)
    walls(i_, (-8, 30), -2, E, P)
    mid = [((p[0] + q[0]) / 2, 11.6, (p[1] + q[1]) / 2) for p, q in zip(o, i_)]
    b.ridged(T, ([(x + 0.7, E - 0.2, z + 0.5) for x, z in o], [(x - 0.6, E - 0.2, z - 0.5) for x, z in i_]), mid, (False, False), m["wood"])
    for p, q in zip(o, o[1:]):
        F, h = edge(p, q, (-20, 12))
        for s in ((-3.6, 0, 3.6) if h > 5.5 else (0,)):
            b.rect(m["dark"], F, s - 0.2, s + 0.2, 5.4, 6.8, 0.04)
    gx, gz, t = -5.6, 8.9, math.radians(17)
    mark = k.mark()
    for nx, nz, h, d in ((1, 0, 3.6, 3.1), (-1, 0, 3.6, 3.1), (0, 1, 3.1, 3.6), (0, -1, 3.1, 3.6)):
        F = facing(nx * d, nz * d, nx, nz)
        wall(k, P2, F, -h, h, -10, 12.6, 0, 4)
        ledge(k, m["wood"], F, -h, h, 12.3, 0.3, 0, 0.5)
        for s in (-1.4, 1.4):
            b.light(F, s, 9.0, 0.4, 1.2)
        if nx:
            b.lancet(F, 0, -4.2 if nx > 0 else 1.0, 0.4 if nx > 0 else 5.0, 1.5, 0, "dark", 0.45, 0, m["rub"])
    b.hip_z(T, -3.1, 3.1, -3.6, 3.6, 12.5, 17.0, 3.4, 3.4, 0.8)
    turned(k, mark, -t, gx, gz)
    walls([(-4.1, -14.4), (-2.2, 5.6)], (-10, -4), -8, 6.4, P2)
    F, h = edge((-4.1, -14.4), (-2.2, 5.6), (-10, -4))
    k.grid(m["btile"], [[F(s, y, d) for s in (-h, 0, h)] for y, d in ((6.3, 0.7), (7.7, -1.0), (6.3, -2.4))], angle=20)
    k.grid(P2, [[F(s, y, -1.6) for s in (-h, 0, h)] for y in (-2, 6.4)], angle=20)
    for i in range(6):
        b.rect(m["dark"], F, mix(-h, h, (i + 0.5) / 6) - 0.2, mix(-h, h, (i + 0.5) / 6) + 0.2, 3.6, 5.0, 0.04)
    # ---- the smithy on the upper court
    mark = k.mark()
    b.block(-3.9, 3.9, -3.0, 3.0, -3, 3.4, P, T, 2.6, "x", 0.6, trim=False)
    F = facing(3.9, 0, 1, 0)
    b.rounded(F, 0, 0, 2.2, 0.8, 0, "wood", 0.2)
    F = facing(0, 3.0, 0, 1)
    for s in (-2, 2):
        b.light(F, s, 1.0, 0.4, 1.0)
    turned(k, mark, -math.radians(13), -42.2, -13.6, UP)
    for x, z, y in ((-31, 3.6, 19.0), (-15, -26, 19.6), (-24, -36, 19.4)):
        k.box(P, (0.9, 2.6, 0.9), (x, y, z))
        k.box(T, (1.2, 0.25, 1.2), (x, y + 2.6, z))
    k.pipe(m["lead"], [(-52, UP, 4.0), (-52, UP + 9.5, 4.0)], 0.07, 6)
    k.grid(m["stripe"], [[(-52, UP + 9.3 - 0.6 * v, 4.0 - 2.6 * q + 0.0) for q in (0, 0.5, 1)] for v in (0, 1.6)], angle=30)
    return k.node("bled-castle", 6.0, 0.46, 14)


# ------------------------------------------------------------------------ St Martin's
def martin():
    # heading 350.3: x to the north side, z to the east, where its choir is; the lake to the west and south.
    b = Bled()
    k, m = b.k, b.m
    W, Q, S = m["white"], m["quoin2"], m["slate"]
    X, A, B, EV, RI = 9.8, -19.3, 17.8, 8.6, 21.0
    slope = lambda sg, t, z, up=0.0: (sg * mix(X + 0.6, 0, t), mix(EV - 0.6, RI, t) + up, z)  # noqa: E731

    def band(F, s0, s1, y=EV):
        b.rect(m["red"], F, s0, s1, y - 1.25, y - 0.5, 0.04)
        for i in range(max(1, round((s1 - s0) / 1.1))):
            n = max(1, round((s1 - s0) / 1.1))
            s = mix(s0, s1, (i + 0.5) / n)
            k.poly(m["white"], F(s - 0.24, y - 0.88, 0.06), F(s, y - 1.1, 0.06), F(s + 0.24, y - 0.88, 0.06), F(s, y - 0.66, 0.06))
        ledge(k, Q, F, s0, s1, y - 0.5, 0.45, 0, 0.4)

    def foot(F, s0, s1):
        k.box(m["rub"], (s1 - s0 + 0.1, 5.1, 0.22), ((s0 + s1) / 2, -4, 0.03), F)

    for sg in (-1, 1):                                           # the long sides
        F = facing(sg * X, (A + B) / 2, sg, 0)
        h = (B - A) / 2
        at = lambda z: (z - (A + B) / 2) * sg  # noqa: E731
        wall(k, W, F, -h, h, -4, EV, 0, 4)
        for p, q in (((A, -4.7), (1.8 if sg < 0 else -4.7, B)) if sg < 0 else ((A, B),)):
            band(F, min(at(p), at(q)), max(at(p), at(q)))
            foot(F, min(at(p), at(q)), max(at(p), at(q)))
        for z in (-16.4, -12.4, -8.4) + ((-4.4, -0.8) if sg > 0 else ()):
            b.lancet(F, at(z), 2.4, 6.2, 0.72, 0, "pane", 0.24, 1)
        for z in (12.2, 15.4):
            b.lancet(F, at(z), 2.6, 6.8, 0.62, 0, "pane", 0.24, 1)
        for z in (-14.4, -10.4, -6.4) + ((-2.6,) if sg > 0 else ()) + (13.8,):
            for y0, y1, d in ((-4, 4.4, 0.95), (4.4, 6.9, 0.5)):
                k.box(W, (0.75, y1 - y0, d), (at(z), y0, d / 2), F)
                k.poly(S, F(at(z) - 0.45, y1 - 0.02, d + 0.1), F(at(z) + 0.45, y1 - 0.02, d + 0.1), F(at(z) + 0.45, y1 + 0.5, 0), F(at(z) - 0.45, y1 + 0.5, 0))
        # its side of the roof, the pattern of pale slates in it
        n = 9
        k.grid(S, [[slope(sg, t, mix(A - 0.1, B, i / n)) for i in range(n + 1)] for t in (0, 0.25, 0.5, 0.75, 1)], angle=20)
        for i in range(17):
            z = mix(A + 1.6, B - 1.6, i / 16)
            for t, r in ((0.3, 0.78), (0.72, 0.6)):
                w = 0.055 * r / 0.78
                for q in (1.0,):
                    o = [slope(sg, t + w * q * v, z + r * q * u, 0.09) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))]
                    i_ = [slope(sg, t + w * 0.5 * v, z + r * 0.5 * u, 0.09) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))]
                    k.grid(m["slate2"], [o, i_], True, 20)
    k.pipe(m["lead"], [(0, RI, A), (0, RI, B)], 0.16, 6)
    # ---- the west front: one great white gable
    F = facing(0, A, 0, -1)
    wall(k, W, F, -X, X, -4, EV, 0, 4)
    k.grid(W, [[F(mix(-X, 0, t), mix(EV, RI + 0.5, t), 0) for t in (0, 0.25, 0.5, 0.75, 1)], [F(0, mix(EV, RI + 0.5, t), 0) for t in (0, 0.25, 0.5, 0.75, 1)], [F(mix(X, 0, t), mix(EV, RI + 0.5, t), 0) for t in (0, 0.25, 0.5, 0.75, 1)]], angle=20)
    for e in (-1, 1):
        k.grid(Q, [[F(e * (X + 0.75), EV - 0.55 + o, d), F(0, RI + 0.55 + o, d)] for o, d in ((-0.3, 0.16), (0.16, 0.16), (0.16, -0.7))], angle=20)
        b.lancet(F, e * 6.4, 2.0, 5.2, 0.72, 0, "pane", 0.3, 1)
        b.lancet(F, e * 0.78, 14.4, 17.2, 0.52, 0, "pane", 0.2)
        b.rect(m["dark"], F, e * 4.2 - 0.3, e * 4.2 + 0.3, 13.0, 13.6, 0.04)
    foot(F, -X, -2.8)
    foot(F, 2.8, X)
    ledge(k, Q, F, -X, X, 7.0, 0.3, 0, 0.18)
    y0, y1, half = 7.6, 13.4, 2.35                               # the great window, its stone tracery
    k.poly(m["pane"], *ogive(F, 0, y0, y1, half, 0.05, 6))
    k.grid(m["tan"], [ogive(F, 0, y0, y1 + g * 1.2, half + g, u, 6) for g, u in ((0, 0.05), (0, 0.22), (0.7, 0.22), (0.75, 0.0))], angle=25)
    for s in (-1.4, -0.47, 0.47, 1.4):
        b.lancet(F, s, y0, 11.0 if abs(s) > 1 else 11.4, 0.4, 0.04, "pane", 0.08, 0, m["tan"])
    for s, y, r in ((-0.95, 11.7, 0.42), (0.95, 11.7, 0.42), (0, 12.45, 0.5)):
        k.grid(m["tan"], [disc(F, q, 0.16, s, y, 12) for q in (r - 0.12, r)], True, 25)
    # the porch: a pointed door in deep mouldings under a crocketed gablet, a pinnacle each side
    k.box(m["tan"], (5.2, 5.6, 0.5), (0, -1, 0.2), F)
    for g, u in ((1.75, 0.46), (1.45, 0.52), (1.15, 0.56)):
        k.grid(m["tan"], [ogive(F, 0, 0, 5.0 + g * 0.9 - 0.5, g, u + 0.0, 5), ogive(F, 0, 0, 5.0 + g * 0.9 - 0.3, g + 0.2, u + 0.12, 5), ogive(F, 0, 0, 5.0 + g * 0.9 - 0.2, g + 0.3, u, 5)], angle=25)
    k.poly(m["quoin2"], *ogive(F, 0, 0, 5.4, 1.15, 0.47, 5))
    b.rect(m["wood"], F, -0.95, 0.95, 0, 3.0, 0.5)
    for y in (0.7, 2.2):
        k.box(m["dark"], (1.7, 0.09, 0.06), (0, y, 0.52), F)
    k.poly(m["tan"], F(-2.3, 4.6, 0.46), F(2.3, 4.6, 0.46), F(0, 9.0, 0.46))
    k.poly(m["quoin2"], *disc(F, 0.5, 0.5, 0, 6.8, 12))
    for e in (-1, 1):
        k.grid(m["tan"], [[F(e * 2.5, 4.4 + o, d), F(0, 9.3 + o, d)] for o, d in ((-0.3, 0.7), (0.15, 0.7), (0.15, 0.0))], angle=20)
        for t in (0.2, 0.4, 0.6, 0.8):
            k.ball(m["tan"], 0.16, F(e * 2.5 * (1 - t), 4.7 + 4.9 * t + 0.1, 0.55), segs=6, rings=4)
        p = F(e * 2.55, 0, 0.55)
        b.pin(p[0], p[2], 3.2, 0.36, 6.0, 3, math.pi / 4, m["tan"])
        k.box(m["tan"], (0.8, 4.4, 0.8), (e * 2.55, -1, 0.4), F)
    k.box(m["tan"], (0.16, 1.5, 0.16), (0, 9.2, 0.55), F)
    k.box(m["tan"], (0.8, 0.16, 0.16), (0, 10.1, 0.55), F)
    # ---- the transepts, five sides each, and the choir
    for sg in (-1, 1):
        cz = 5.6
        ring = [(sg * X, cz - 5.4), (sg * (X + 1.6), cz - 4.4), (sg * (X + 2.8), cz - 1.9), (sg * (X + 2.8), cz + 1.9), (sg * (X + 1.6), cz + 4.4), (sg * X, cz + 5.4)]
        for p, q in zip(ring, ring[1:]):
            F, h = edge(p, q, (0, cz))
            wall(k, W, F, -h, h, -4, 10.0, 0, 3)
            band(F, -h, h, 10.0)
            foot(F, -h, h)
            b.lancet(F, 0, 3.2, 7.8, min(0.62, h * 0.45), 0, "pane", 0.22, 1)
        cap = [(x + sg * 0.45, 9.9, cz + (z - cz) * 1.07) for x, z in ring]
        peak = (sg * 2.2, 19.6, cz)
        for p, o in zip(cap, cap[1:]):
            k.grid(S, [[tuple(mix(u, v, t) for u, v in zip(p, peak)) for t in (0, 0.5, 0.98)], [tuple(mix(u, v, t) for u, v in zip(o, peak)) for t in (0, 0.5, 0.98)]], angle=20)
        k.poly(S, cap[0], (sg * 2.2, 19.6, cz), (sg * X, EV - 1, cz - 5.4))
        k.poly(S, cap[-1], (sg * 2.2, 19.6, cz), (sg * X, EV - 1, cz + 5.4))
        k.ball(m["lead"], 0.28, (sg * 2.2, 19.9, cz), segs=8, rings=6)
    F = facing(0, B, 0, 1)
    wall(k, W, F, -X, X, -4, EV, 0, 4)
    k.poly(W, F(-X, EV, 0), F(X, EV, 0), F(0, RI - 0.1, 0))
    band(F, -X, -4.9)
    band(F, 4.9, X)
    foot(F, -X, X)
    ring = [(-4.9, B), (-4.9, B + 1.6), (-2.1, B + 4.4), (2.1, B + 4.4), (4.9, B + 1.6), (4.9, B)]
    for p, q in zip(ring, ring[1:]):
        F, h = edge(p, q, (0, B))
        wall(k, W, F, -h, h, -4, 10.0, 0, 3)
        band(F, -h, h, 10.0)
        foot(F, -h, h)
        if h > 1:
            b.lancet(F, 0, 3.4, 8.0, 0.72, 0, "pane", 0.24, 1)
    cap = [(x * 1.1, 9.9, B + (z - B) * 1.1) for x, z in ring]
    for p, o in zip(cap, cap[1:]):
        k.grid(S, [[tuple(mix(u, v, t) for u, v in zip(p, (0, 18.6, B - 0.2))) for t in (0, 0.5, 0.98)], [tuple(mix(u, v, t) for u, v in zip(o, (0, 18.6, B - 0.2))) for t in (0, 0.5, 0.98)]], angle=20)
    # ---- the tower on the lake side
    H, T = 3.25, 25.6
    mark = k.mark()
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(nx * H, nz * H, nx, nz)
        wall(k, W, F, -H, H, -4, T, 0, 3.3)
        foot(F, -H, H)
        for y in (9.2, 17.6):
            ledge(k, Q, F, -H, H, y, 0.32, 0, 0.22)
        for s in (-0.95, 0.95):
            b.lancet(F, s, 19.0, 23.8, 0.6, 0, "dark", 0.2)
            for y in (19.8, 20.5, 21.2, 21.9, 22.6):
                k.box(m["lead2"], (1.1, 0.12, 0.12), (s, y, 0.08), F)
            b.lancet(F, s, 13.4, 16.4, 0.45, 0, "dark", 0.18)
        b.rect(m["dark"], F, -0.28, 0.28, 11.0, 12.2, 0.04)
        b.lancet(F, 0, 3.0, 6.4, 0.6, 0, "pane", 0.22, 1)
        ledge(k, Q, F, -H, H, T - 0.4, 0.4, 0, 0.4)
        k.poly(W, F(-H, T, 0.05), F(H, T, 0.05), F(0, T + 6.6, 0.05))   # a gable on each side with the clock in it
        for e in (-1, 1):
            k.grid(Q, [[F(e * (H + 0.25), T + o, d), F(0, T + 6.9 + o, d)] for o, d in ((-0.1, 0.24), (0.3, 0.24), (0.3, -0.5))], angle=20)
        b.clock(F, 0, T + 2.1, 1.25)
        p = F(H, 0, 0)
        b.pin(p[0], p[2], T - 0.2, 0.42, 5.2, 0, math.pi / 4, Q)
        k.ball(Q, 0.26, F(0, T + 7.2, 0.0), segs=6, rings=5)
        k.pipe(m["lead"], [F(0, T + 7.2, 0), F(0, T + 8.6, 0)], 0.05, 4)
        for e in (-1, 1):                                        # its own small roof, back into the spire
            k.poly(m["spire"], F(e * H, T, 0.0), F(0, T + 6.7, 0.0), F(0, T + 6.7, -H))
    k.turned(m["spire"], [(3.0, T + 3.0), (2.6, T + 6.6), (1.5, T + 13.0), (0.12, T + 21.6)], 8, turn=TAU / 16, angle=20)
    k.ball(m["gold"], 0.32, (0, T + 21.8, 0), segs=8, rings=6)
    b.cross(m["lead"], 0, T + 22.0, 0, 2.4, "z")
    turned(k, mark, 0, -8.4, -1.45)
    b.block(-13.6, -11.6, -4.6, 1.7, -4, 4.4, W, m["copper"], 1.2, "z", 0.3, trim=False)
    k.box(m["step"], (3.0, 1.15, 7.0), (0, -1.0, 1.9), facing(0, A, 0, -1))
    return k.node("st-martin-bled", 6.0, 0.46, 16)


def hip_z(self, m, x0, x1, z0, z1, y0, y1, a, c, over=0.4):
    """Geneva's hipped roof with its ridge along z."""
    k, mid = self.k, (x0 + x1) / 2
    e0, e1 = z0 - (over if a else 0.0), z1 + (over if c else 0.0)
    for x in (x0 - over, x1 + over):
        k.grid(m, [[(x, y0, mix(e0, e1, i / 6)) for i in range(7)], [(mid, y1, mix(e0 + a, e1 - c, i / 6)) for i in range(7)]], angle=20)
    if a:
        k.poly(m, (x0 - over, y0, e0), (x1 + over, y0, e0), (mid, y1, e0 + a))
    if c:
        k.poly(m, (x0 - over, y0, e1), (x1 + over, y0, e1), (mid, y1, e1 - c))


Bled.hip_z = hip_z

BUILD = {"bled-island": island, "bled-castle": castle, "st-martin-bled": martin}

if __name__ == "__main__":
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

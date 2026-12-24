"""Heidelberg for City Drive, as europe.py: the castle's ruins (in two parts), the Old Bridge with its gate, the Church of the Holy Spirit, the Karlstor.
  python europe_heidelberg.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_mostar import level  # noqa: E402
from europe_toledo import Toledo, shield, span  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, Frame, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def paints():
    return {
        "rub": mat("hd_rubble", 0xAE7F6D, 0.97), "rub2": mat("hd_rubble2", 0x97695A, 0.98), "ash": mat("hd_stone", 0xB37662, 0.94), "ash2": mat("hd_quoin", 0xA05E4C, 0.93), "ash3": mat("hd_wall", 0xBA8C79, 0.95),
        "fried": mat("hd_front", 0xA1604F, 0.93), "fried2": mat("hd_trim", 0xB4735F, 0.92), "otto": mat("hf_front", 0xAE6249, 0.93), "otto2": mat("hf_trim", 0xBE7A62, 0.92), "trim": mat("hd_base", 0xB06E5B, 0.93),
        "pale": mat("hd_pale", 0xBE8672, 0.94), "band": mat("hd_old", 0x98584A, 0.95), "slate": mat("hd_slate", 0x343B44, 0.62), "slate2": mat("hd_lead", 0x4C545E, 0.6), "ptile": mat("hd_tile", 0xA4553F, 0.9),
        "cream": mat("hd_cream", 0xE6D9BC, 0.88), "white": mat("hd_white", 0xF0ECE3, 0.86), "cobble": mat("hd_paving", 0x9C9288, 0.95), "lawn": mat("hd_lawn", 0x5F7C42, 0.95), "gilt": mat("hd_gilt", 0xE0AE3E, 0.3, 0.85),
        "statue": mat("hd_statue", 0xC2A184, 0.9), "wood": mat("hd_wood", 0x5C4030, 0.85), "coffer": mat("hd_coffer", 0xC99A3C, 0.6, 0.2), "green": mat("hd_lamp", 0x3F5A4A, 0.6, 0.3), "glow": mat("hd_glow", 0xE9E2CB, 0.5),
        "awn": [mat(f"hd_awn{i}", c, 0.85) for i, c in enumerate((0xB5483A, 0xD9CBA6, 0x4C6B57, 0x8A8F96))],
    }


def back(F, thick):
    """The same wall seen from behind."""
    return Frame(F(0, 0, -thick), (-F.t[0], -F.t[1]), (-F.n[0], -F.n[1]))


class Heidelberg(Toledo):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["ash"], self.m["ash2"]

    # ---- a ruin's wall: open windows right through it, its top broken off
    def ruin(self, F, s0, s1, y0, y1, holes=(), m="rub", thick=1.5, top=None, q="ash2", cross=False, inner=None, seed=1, jag=1.2, pitch=5.0):
        """holes: ( middle, half, sill, head[, round? ] ); top: how much higher its broken top may stand."""
        k, M, I, Q = self.k, self.m[m], self.m[inner or m], self.m[q]
        G = back(F, thick)
        box = [[s - h, s + h, a, c] for s, h, a, c, *_ in holes]
        self.bands(F, s0, s1, y0, y1, box, 0.0, pitch, 0.5, M, M)
        self.bands(G, -s1, -s0, y0, y1, [[-b, -a, c, e] for a, b, c, e in box], 0.0, pitch, 0.5, I, I)
        for s, h, a, c, *more in holes:
            if more and more[0]:
                arc = [(s - h * math.cos(math.pi * i / 6), c - h + h * math.sin(math.pi * i / 6)) for i in range(7)]
                for H, e in ((F, 1), (G, -1)):
                    k.grid(M if e > 0 else I, [[H(e * p, v, 0) for p, v in arc], [H(e * p, c, 0) for p, _ in arc]], angle=20)
                run = [(s - h, a), *arc, (s + h, a)]
            else:
                run = [(s - h, a), (s - h, c), (s + h, c), (s + h, a)]
            k.grid(Q, [[F(p, v, 0.02) for p, v in run], [F(p, v, -thick) for p, v in run]], True, 30)
            if q:
                w = 0.26
                out = [(s + (p - s) * (h + w) / h, v + (w if v > (a + c) / 2 else -w)) for p, v in run]
                k.grid(Q, [[F(p, v, d) for p, v in r] for r, d in ((run, 0.02), (run, 0.14), (out, 0.14), (out, 0.0))], True, 25)
            if cross:
                self.rect(Q, F, s - 0.1, s + 0.1, a, c - (h * 0.2 if more and more[0] else 0), -0.4)
                self.rect(Q, F, s - h, s + h, mix(a, c, 0.6) - 0.1, mix(a, c, 0.6) + 0.1, -0.4)
        rnd = random.Random(seed)
        n = max(2, round((s1 - s0) / 1.7))
        pts, y = [], y1 + (top or 0) * rnd.random()
        for i in range(n):
            a, c = mix(s0, s1, i / n), mix(s0, s1, (i + 1) / n)
            y = min(y1 + (top if top is not None else jag), max(y1 + 0.05, y + rnd.uniform(-jag, jag)))
            pts += [(a, y), (c, y + rnd.uniform(-0.25, 0.25))]
        lid = [[F(s, v, d) for s, v in pts] for d in (0, -thick)]
        k.grid(M, [[F(s, y1, 0) for s, _ in pts], lid[0]], angle=15)
        k.grid(M, lid, angle=15)
        k.grid(I, [lid[1], [F(s, y1, -thick) for s, _ in pts]], angle=15)
        for s, v in (pts[0], pts[-1]):
            k.poly(M, F(s, y0, 0), F(s, v, 0), F(s, v, -thick), F(s, y0, -thick))

    # ---- a glazed window
    def pane(self, F, s, y, w, h, d=0.0, q="fried2", head="flat", cross=True, hood=None, sill=True, bars=1):
        """w: half its width; hood: "tri" or "seg", a little pediment on it."""
        k, Q = self.k, self.m[q]
        if head == "round":
            run = [(s - w, y), *[(s - w * math.cos(math.pi * i / 8), y + h - w + w * math.sin(math.pi * i / 8)) for i in range(9)], (s + w, y)]
        else:
            run = [(s - w, y), (s - w, y + h), (s + w, y + h), (s + w, y)]
        k.poly(self.m["pane"], *[F(a, b, d + 0.04) for a, b in run])
        g = 0.17
        out = [(a + g * (1 if a > s + 1e-6 else -1 if a < s - 1e-6 else 0), b + (g if b > y + h * 0.4 else -g)) for a, b in run]
        k.grid(Q, [[F(a, b, d + e) for a, b in r] for r, e in ((run, 0.04), (run, 0.2), (out, 0.2), (out, 0.0))], True, 25)
        f = self.m["sash"]
        if cross:
            for i in range(1, bars + 1):
                c = s - w + 2 * w * i / (bars + 1)
                self.rect(f, F, c - 0.05, c + 0.05, y, y + h - (w * 0.15 if head == "round" else 0), d + 0.07)
            self.rect(f, F, s - w, s + w, y + h * 0.6 - 0.05, y + h * 0.6 + 0.05, d + 0.07)
        if sill:
            k.box(Q, (2 * w + 0.6, 0.18, 0.34), (s, y - 0.3, d + 0.12), F)
        if hood:
            v, r = y + h + 0.24, w + 0.38
            k.box(Q, (2 * r, 0.16, 0.36), (s, v, d + 0.12), F)
            rows = [(-r, 0.12), (0, 0.62), (r, 0.12)] if hood == "tri" else [(-r * math.cos(math.pi * i / 6), 0.12 + 0.5 * math.sin(math.pi * i / 6)) for i in range(7)]
            k.poly(Q, *[F(s + a, v + b, d + 0.24) for a, b in rows])
            k.grid(Q, [[F(s + a, v + b, e) for a, b in rows] for e in (d + 0.24, d)], angle=20)

    def shutters(self, F, s, y, w, h, m, d=0.0):
        for e in (-1, 1):
            self.k.box(self.m[m], (w * 0.95, h, 0.07), (s + e * (w * 1.5 + 0.18), y, d + 0.06), F)

    def order(self, F, s, y0, y1, d=0.0, w=0.62, m="fried2"):
        """A pilaster on its pedestal."""
        k, M = self.k, self.m[m]
        h = y1 - y0
        k.box(M, (w * 1.35, h * 0.2, 0.44), (s, y0, d + 0.08), F)
        k.box(M, (w, h * 0.66, 0.34), (s, y0 + h * 0.2, d + 0.06), F)
        k.box(M, (w * 1.4, h * 0.14, 0.46), (s, y0 + h * 0.86, d + 0.08), F)

    def string(self, F, s0, s1, y, m="fried2", h=0.5, out=0.5, d=0.0):
        self.k.cornice(self.m[m], F, s0, s1, [(d, y - h * 0.5), (d + out * 0.45, y - h * 0.3), (d + out * 0.5, y), (d + out, y + h * 0.2), (d + out, y + h * 0.5), (d, y + h * 0.55)])

    def scroll(self, F, s, e, w0, w1, y0, y1, d, back_, m="fried2"):
        """A gable's rolled shoulder: a hollow curve from its foot in to its next stage, with a snail at each end."""
        k, M = self.k, self.m[m]
        c = [(w1 + (w0 - w1) * (1 - math.sin(math.pi / 2 * i / 6)), y0 + (y1 - y0) * (1 - math.cos(math.pi / 2 * i / 6))) for i in range(7)]
        k.poly(M, *[F(s + e * a, b, d) for a, b in c], F(s + e * w1, y0, d))
        k.grid(M, [[F(s + e * a, b, q) for a, b in c] for q in (d, back_)], angle=30)
        for a, b, r in ((w0 - 0.15, y0 + 0.42, 0.46), (w1 + 0.3, y1 - 0.2, 0.32)):
            k.grid(M, [disc(F, q, z, s + e * a, b, 10) for q, z in ((r, d - 0.25), (r, d + 0.18), (r * 0.45, d + 0.26))], True, 30, True)


# ------------------------------------------------------------------------ the castle, as it stands over the town
LOW = -24.0


def friedrich(b, F, court):
    """One of the Friedrichsbau's two fronts, 30 m wide: four floors, two gables."""
    k, m = b.k, b.m
    W, Q = m["fried"], m["fried2"]
    floors = ((0.0, 5.2), (5.2, 9.4), (9.4, 13.5), (13.5, 17.6))
    if court:
        floors = ((0.0, 6.0), (6.0, 11.8), (11.8, 17.6))
    wall(k, W, F, -15, 15, -4.0, 17.6, 0, 3.6)
    ats = [-15 + 0.45 + i * (29.1 / 5) for i in range(6)]
    for i, (a, c) in enumerate(floors):
        b.string(F, -15.1, 15.1, c, h=0.62, out=0.6)
        for j, s in enumerate(ats):
            b.order(F, s, a + 0.1, c - 0.35)
            if court and i and 0 < j < 5:
                statue(k, m["statue"], F(s, a + 1.25, 0.62), 2.5, math.atan2(F.n[1], F.n[0]), triangles=220)
        for j in range(5):
            for e in (-1, 1):
                s = (ats[j] + ats[j + 1]) / 2 + e * 1.28
                h = c - a
                if i == 0:
                    b.pane(F, s, a + 0.9, 0.92, h - 1.9, head="round", bars=1)
                else:
                    b.pane(F, s, a + 0.95, 0.82, h * 0.56, hood=("tri", "seg")[(i + j) % 2] if court else None)
    for c in (-7.6, 7.6):                                        # the gables
        w0, w1, w2 = 5.0, 3.5, 2.5
        for w, a, z, n in ((w0, 17.9, 22.4, 4), (w1, 22.4, 26.2, 2)):
            wall(k, W, F, c - w, c + w, a, z, 0.1, 3.0)
            for e in (-1, 1):
                k.poly(W, F(c + e * w, a, 0.1), F(c + e * w, z, 0.1), F(c + e * w, z, -4.8 if a < 20 else -6.5), F(c + e * w, a, -1.2 if a < 20 else -4.0))
            for j in range(n // 2 + 1):
                b.order(F, c - w + 0.4 + j * (2 * w - 0.8) / (n // 2), a + 0.05, z - 0.4, 0.1, 0.5)
            for j in range(n):
                g = (2 * w - 1.6) / n
                b.pane(F, c - w + 0.8 + g * (j + 0.5), a + 0.95, 0.62, (z - a) * 0.52, 0.1, sill=False)
            b.string(F, c - w - 0.1, c + w + 0.1, z, h=0.5, out=0.5, d=0.1)
        for e in (-1, 1):
            b.scroll(F, c, e, w0, w1, 22.7, 26.0, 0.2, -0.5)
            b.scroll(F, c, e, w1, 1.7, 26.5, 28.9, 0.2, -0.5)
            b.needle(Q, F, c + e * 4.8, 22.6, -0.1, 1.9, 0.26)
        k.poly(W, F(c - 1.8, 26.4, 0.1), F(c + 1.8, 26.4, 0.1), F(c + 1.8, 28.9, 0.1), F(c - 1.8, 28.9, 0.1))
        k.grid(Q, [disc(F, r, d, c, 27.7, 12) for r, d in ((0.95, 0.1), (0.95, 0.35), (0.62, 0.35), (0.55, 0.16))], True, 25, True)
        b.string(F, c - 2.0, c + 2.0, 29.0, h=0.4, out=0.45, d=0.1)
        seg = [(c - 1.9 * math.cos(math.pi * i / 6), 29.2 + 1.0 * math.sin(math.pi * i / 6)) for i in range(7)]
        k.poly(Q, *[F(a, y, 0.3) for a, y in seg])
        k.grid(Q, [[F(a, y, d) for a, y in seg] for d in (0.3, -0.4)], angle=30)
        statue(k, m["statue"], F(c, 30.1, 0.0), 1.9, math.atan2(F.n[1], F.n[0]), triangles=200)
        for e in (-1, 1):                                        # its own small roof, running back into the great one
            k.poly(m["slate"], F(c + e * w0, 22.0, 0.0), F(c, 28.4, 0.0), F(c, 28.4, -7.0), F(c + e * w0, 22.0, -3.0))
            k.poly(m["slate"], F(c + e * w0, 22.0, 0.0), F(c + e * w0, 22.0, -3.0), F(c + e * w0, 20.0, -1.5), F(c + e * w0, 20.0, 0.0))


def schloss():
    # heading 61.7: x along the terrace over the town, eastwards; z into the courtyard. y = 0: the courtyard and the terrace.
    b = Heidelberg()
    k, m = b.k, b.m
    R, Q, S = m["rub"], m["ash2"], m["ash"]
    # the terrace: a tall wall with the mouths of its lower gallery, two sentry houses
    N = facing(8.4, -54.2, 0, -1)
    holes = [[s - 1.5, s + 1.5, -6.2, -1.8] for s in (-10.5, -3.5, 3.5, 10.5)]
    b.bands(N, -18.6, 18.6, LOW, 0.0, holes, 0.0, 6.0, 0.5, R, R)
    for s in (-10.5, -3.5, 3.5, 10.5):
        b.round(N, s, -6.2, 1.5, -3.3, 0.0, 1.6, "dark", 0.0, fill="rub", inside="ash2")
    b.string(N, -18.8, 18.8, -0.7, "ash2", 0.5, 0.45)
    b.balusters(N, -15.6, 15.6, 0.0, 1.05, -0.3, 0.62, "ash2")
    for x, nx in ((-10.2, -1), (27.0, 1)):
        E = facing(x, -44.6, nx, 0)
        wall(k, R, E, -9.6, 9.6, LOW, 0.0, 0, 4)
        b.balusters(E, -9.0, 9.0, 0.0, 1.05, -0.2, 0.7, "ash2")
    k.poly(m["cobble"], (-10.2, 0, -54.2), (27.0, 0, -54.2), (27.0, 0, -34), (-10.2, 0, -34))
    for x in (-9.0, 25.8):
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            G = facing(x + nx * 1.7, -53.0 + nz * 1.7, nx, nz)
            wall(k, S, G, -1.7, 1.7, -3.0, 3.6, 0, 2.2)
            b.pane(G, 0, 1.0, 0.55, 1.9, q="ash2", head="round", sill=False)
            b.string(G, -1.8, 1.8, 3.6, "ash2", 0.4, 0.35)
        b.k.turned(m["slate"], [(2.55, 3.8), (2.5, 4.4), (2.15, 5.3), (1.3, 6.2), (0.55, 6.8), (0.3, 7.4), (0.02, 8.4)], 8, (x, 0, -53.0), turn=TAU / 16, angle=30)
        k.ball(m["gilt"], 0.2, (x, 8.5, -53.0), segs=8, rings=6)
    # ---- the Friedrichsbau
    friedrich(b, facing(12.1, -35.0, 0, -1), False)
    friedrich(b, facing(12.1, -20.0, 0, 1), True)
    for x, nx in ((-2.9, -1), (27.1, 1)):
        E = facing(x, -27.5, nx, 0)
        wall(k, m["fried"], E, -7.5, 7.5, -4, 17.6, 0, 4)
        for i in range(4):
            a, c = i / 4, (i + 1) / 4
            k.poly(m["fried"], E(-7.5 * (1 - a), 17.6 + 11.7 * a, 0), E(7.5 * (1 - a), 17.6 + 11.7 * a, 0), E(7.5 * (1 - c), 17.6 + 11.7 * c, 0), E(-7.5 * (1 - c), 17.6 + 11.7 * c, 0))
        for e in (-1, 1):
            k.grid(m["fried2"], [[E(e * 7.9, 17.4 + h, d), E(0, 29.9 + h, d)] for h, d in ((0, 0.2), (0.45, 0.2), (0.45, -0.4), (0, -0.4))], True, 20)
        k.box(m["fried2"], (1.1, 2.6, 0.9), (0, 29.4, -0.3), E)
        for y in (19.0, 23.0):
            for s in ((-2.6, 2.6) if y < 20 else (0,)):
                b.pane(E, s, y, 0.6, 1.9, sill=False)
    for z, e in ((-35.4, -1), (-19.6, 1)):
        k.grid(m["slate"], [[(mix(-2.8, 27.0, i / 8), mix(17.7, 29.6, j / 3), mix(z, -27.5, j / 3)) for i in range(9)] for j in range(4)], angle=20)
    # ---- the hall between it and the bell tower: walls with the sky behind their windows
    N = facing(39.0, -32.2, 0, -1)
    row = lambda a, c, y0, y1, n, h, r=False: [(mix(a, c, (i + 0.5) / n), h, y0, y1, r) for i in range(n)]  # noqa: E731
    b.ruin(N, -12, 13, -6, 15.0, row(-11, 9, 1.6, 4.0, 6, 0.75) + row(-11, 9, 6.0, 8.9, 6, 0.85) + row(-11, 9, 10.8, 13.8, 6, 0.85), "ash3", 1.6, 1.6, seed=4)
    C = facing(34.6, -15.6, 0, 1)
    tiers = [[s - 1.35, s + 1.35, y0, y1] for y0, y1 in ((0.0, 4.6), (6.0, 9.8), (11.2, 14.6)) for s in (-5.4, -1.8, 1.8, 5.4)]
    b.bands(C, -7.4, 7.4, -3, 16.2, tiers, 0.0, 4.4, 0.5, m["ash3"], m["ash3"])
    for s0, s1, y0, y1 in tiers:
        b.round(C, (s0 + s1) / 2, y0, 1.35, y1 - 1.35, 0.0, 2.6, "dark", 0.3, 0.12, 8, 1, "ash3", "ash2")
        if y0 > 1:
            b.balusters(C, s0, s1, y0, 0.95, -0.4, 0.45, "ash2")
    for i in range(5):
        for y0, y1 in ((0, 3.3), (6.0, 8.5), (11.2, 13.3)):
            b.corinth(C, -7.2 + 3.6 * i, y0, y1, 0.3, 0.12, "ash2", 8)
    for y in (5.2, 10.5, 15.6):
        b.string(C, -7.6, 7.6, y, "ash2", 0.5, 0.45)
    k.poly(m["cobble"], (27, 16.0, -15.7), (42, 16.0, -15.7), (42, 16.0, -20), (27, 16.0, -20))
    b.ruin(facing(41.8, -24.0, -1, 0), -8, 8, -3, 14.0, row(-7, 7, 7.0, 10.0, 3, 0.8), "ash3", 1.4, 1.5, seed=9)
    # ---- the bell tower
    X, Z = 59.2, -37.6
    k.turned(R, [(9.6, LOW), (9.0, -10), (8.6, 0), (8.4, 7), (8.4, 13.4)], 28, (X, 0, Z), angle=30)
    k.turned(Q, [(8.4, 13.2), (8.9, 13.6), (9.0, 14.1), (7.8, 14.4)], 28, (X, 0, Z), angle=30)
    for a in range(3, 26, 4):
        for y in (3.0, 9.0):
            G = facing(X + math.cos(TAU * a / 28) * 8.42, Z + math.sin(TAU * a / 28) * 8.42, math.cos(TAU * a / 28), math.sin(TAU * a / 28))
            b.pane(G, 0, y, 0.5, 1.5, q="ash2", cross=False)
    for y0, y1, r, rows, thick in ((14.2, 24.2, 7.5, ((15.4, 17.7, 0.62, False), (19.0, 22.6, 0.78, True)), 1.0), (24.6, 31.4, 7.0, ((25.7, 29.9, 0.85, True),), 1.0)):
        half = r * math.tan(math.pi / 8)
        for i in range(8):
            a = TAU * i / 8 + TAU / 16
            G = facing(X + math.cos(a) * r, Z + math.sin(a) * r, math.cos(a), math.sin(a))
            holes = [(s, h, p, q, o) for p, q, h, o in rows for s in ((-1.25, 1.25) if o else (-1.2, 1.2))]
            b.ruin(G, -half, half, y0, y1, holes, "ash", thick, 0.05, "ash2", False, "rub2", i + 3, 0.02)
            k.box(Q, (0.5, y1 - y0, 0.4), (-half, y0, 0.0), G)
        k.turned(Q, [(r + 0.4, y1 - 0.4), (r + 1.0, y1), (r + 1.0, y1 + 0.35), (r + 0.2, y1 + 0.5)], 8, (X, 0, Z), turn=0.0, angle=20)
        k.poly(m["cobble"], *[(X + math.cos(TAU * i / 8) * r * 1.05, y0 + 0.1, Z + math.sin(TAU * i / 8) * r * 1.05) for i in range(8)])
    k.turned(m["slate2"], [(8.3, 31.7), (4.0, 32.9), (0.1, 33.6)], 8, (X, 0, Z), angle=20)
    k.pipe(m["iron"], [(X, 33, Z), (X, 41, Z)], 0.12, 6)
    k.grid(m["gilt"], [[(X + 0.1 + 0.55 * i, v + 0.12 * math.sin(i * 1.4), Z + 0.25 * math.sin(i * 1.1)) for i in range(6)] for v in (38.9, 40.7)], angle=60)
    k.turned(S, [(1.7, 13.0), (1.7, 32.2), (2.0, 32.4), (2.0, 32.8), (0.05, 34.6)], 10, (X - 7.6, 0, Z + 3.6), angle=30)
    # ---- the armoury's great bastion under it
    pts = [(27.0, -44.0), (27.6, -48.4), (57.5, -63.9), (75.5, -59.9), (68.7, -43.8), (66.5, -30.0), (27.0, -31.0)]
    b.prism("ash3", pts, LOW - 2, 1.4, None, 4.4)
    k.poly(m["lawn"], *[(x, 0.4, z) for x, z in pts])
    for (x0, z0), (x1, z1) in zip(pts[1:4], pts[2:5]):
        l = math.dist((x0, z0), (x1, z1))
        G = facing((x0 + x1) / 2, (z0 + z1) / 2, (z1 - z0) / l, -(x1 - x0) / l)
        b.string(G, -l / 2, l / 2, -1.4, "ash2", 0.5, 0.4)
        for j in range(max(1, round(l / 7))):
            s = -l / 2 + (j + 0.5) * l / max(1, round(l / 7))
            b.pane(G, s, -5.6, 0.8, 1.0, q="ash2", cross=False, sill=False)
    # ---- the cask house, low between its neighbours, two pointed windows in its front
    N = facing(-13.2, -48.4, 0, -1)
    wall(k, R, N, -10.4, 10.4 - 7.4, LOW, 13.4, 0, 4)
    for s in (-6.6, -2.0):
        b.pointed(N, s, 4.4, 9.8, 1.15, 0.0, 1)
        b.pane(N, s, -2.0, 0.6, 1.4, q="ash2", cross=False)
    for x, nx, a, c in ((-10.2, 1, -48.4, -34.0),):
        E = facing(x, (a + c) / 2, nx, 0)
        wall(k, R, E, -(c - a) / 2, (c - a) / 2, -14, 13.4, 0, 4)
        b.pointed(E, 0.0, 5.0, 10.0, 1.1, 0.0, 1)
    b.string(N, -10.5, 3.1, 13.4, "ash2", 0.5, 0.5)
    mark = k.mark()
    b.hip(m["slate"], -48.4, -30.0, -23.6, -10.2, 13.5, 18.2, 6.7, 1.0, 0.5)
    k.bent(mark, lambda x, y, z: (z, y, x))
    # ---- the English Building: blind walls below, two rows of tall open windows, nothing behind them
    N = facing(-37.0, -46.3, 0, -1)
    hi = row(-13.5, 13, 12.2, 16.8, 7, 1.0)
    b.ruin(N, -14.4, 14.4, LOW, 19.2, hi + row(-13.5, 13, 5.2, 7.4, 6, 0.75), "rub", 1.8, 1.8, "ash2", True, seed=21)
    b.string(N, -14.5, 14.5, 10.2, "ash2", 0.5, 0.45)
    b.ruin(facing(-37.0, -31.0, 0, 1), -14.0, 17.0, -10, 13.0, row(-12, 15, 5.2, 9.6, 6, 1.0), "rub", 1.6, 3.0, seed=23)
    b.ruin(facing(-23.3, -38.6, 1, 0), -8.0, 8.0, -10, 17.5, row(-6, 6, 12.2, 16.2, 2, 0.95), "rub", 1.4, 1.6, seed=25)
    b.k.poly(m["lawn"], (-51, -9.0, -45), (-24, -9.0, -45), (-24, -9.0, -31), (-51, -9.0, -31))
    # ---- the Fat Tower: half of it, its hollow side to the town
    X, Z, A0, A1 = -65.2, -44.2, -0.16, math.pi + 0.10
    M_, n = 14, 26
    rnd = random.Random(8)
    at = lambda a, r, y: (X + math.cos(a) * r, y, Z + math.sin(a) * r)  # noqa: E731
    ring = lambda r, y: [at(mix(A0, A1, i / n), r, y) for i in range(n + 1)]  # noqa: E731
    k.grid(R, [ring(r, y) for r, y in ((15.6, LOW), (15.0, -14), (14.8, -4), (14.7, 4), (14.7, 12.6))], angle=30)
    k.grid(Q, [ring(r, y) for r, y in ((14.7, 12.4), (15.2, 12.8), (15.2, 13.4), (13.2, 13.5))], angle=30)
    k.grid(m["rub2"], [ring(r, y) for r, y in ((8.0, LOW), (8.2, -6), (8.4, 3), (8.8, 13.0))], angle=30)
    k.grid(R, [ring(r, 13.0) for r in (8.8, 14.0)], angle=20)
    for a in (A0, A1):                                           # its two torn ends
        ys = [LOW + (13.4 - LOW) * i / 12 for i in range(13)]
        rows = [[at(a + (0.03 + 0.09 * rnd.random()) * (-1 if a == A0 else 1) * (0 if j in (0, 4) else 1), mix(8.0, 14.8, j / 4) + (rnd.uniform(-0.3, 0.3) if 0 < j < 4 else 0), y) for j in range(5)] for y in ys]
        k.grid(m["rub2"], rows, angle=10)
    for y in (-8.0, -2.4, 3.2, 8.6):                             # rows of holes where its floors' beams went in
        for i in range(15):
            a = mix(A0 + 0.2, A1 - 0.2, i / 14)
            k.box(m["dark"], (0.5, 0.55, 0.12), (0, y, 0.0), facing(X + math.cos(a) * 8.3, Z + math.sin(a) * 8.3, -math.cos(a), -math.sin(a)))
    for i, a in enumerate((0.5, 1.15, 1.95, 2.6)):               # deep window niches
        for y, h in ((-6.4, 2.2), (4.6, 3.2)):
            G = facing(X + math.cos(a) * 8.45, Z + math.sin(a) * 8.45, -math.cos(a), -math.sin(a))
            b.pane(G, 0, y, 0.8, h, q="ash", head="round", cross=False, sill=False)
            G = facing(X + math.cos(a) * 14.72, Z + math.sin(a) * 14.72, math.cos(a), math.sin(a))
            b.pane(G, 0, y, 0.55, h * 0.8, q="ash2", cross=False)
    sides = 9                                                    # its top floor: a thinner ring of tall windows
    for i in range(sides):
        a0, a1 = mix(A0, A1, i / sides), mix(A0, A1, (i + 1) / sides)
        p, q = at(a0, 13.6, 0), at(a1, 13.6, 0)
        l, a = math.dist(p, q), (a0 + a1) / 2
        G = facing((p[0] + q[0]) / 2, (p[2] + q[2]) / 2, math.cos(a), math.sin(a))
        broken = i in (2, 6)
        b.ruin(G, -l / 2, l / 2, 13.4, 16.0 if broken else 20.4, () if broken else ((0, 1.05, 14.2, 19.2, i % 3 == 0),), "rub", 1.4, 1.6, "ash2", i % 3 != 0, seed=40 + i)
    G = facing(X + 0.0, Z + 14.75, 0, 1)                         # two princes in their niches, a tablet between
    for e in (-1, 1):
        b.round(G, e * 2.6, 6.4, 0.75, 9.0, 0.0, 0.05, "dark", 0.3, 0.2, 8, 5, False)
        statue(k, m["statue"], G(e * 2.6, 6.4, 0.45), 2.5, math.pi / 2, triangles=260)
    b.string(G, -1.6, 1.6, 9.4, "ash2", 0.4, 0.4)
    b.rect(m["ash3"], G, -1.4, 1.4, 6.9, 9.0, 0.12)
    # ---- the king's hall and its neighbour, whole and roofed
    b.block(-21.5, -2.9, -33.0, 4.0, -4, 6.2, m["rub"], None)
    for F, half in ((facing(-2.9, -8.2, 1, 0), 11.5), (facing(-12.2, 4.0, 0, 1), 9.3), (facing(-21.5, -14.5, -1, 0), 18.0)):
        wall(k, m["cream"], F, -half, half, 6.2, 11.4, -0.1, 4)
        c = max(2, round(2 * half / 3.6))
        for i in range(c):
            s = mix(-half, half, (i + 0.5) / c)
            b.pane(F, s, 7.4, 0.75, 2.5, -0.1, q="ash2")
            b.pane(F, s, 1.6, 0.75, 2.6, q="ash2", head="round" if i % 2 else "flat")
        b.string(F, -half, half, 11.4, "ash2", 0.5, 0.5)
    mark = k.mark()
    b.hip(m["ptile"], -33.0, 4.0, -21.6, -2.8, 11.6, 21.0, 6, 6, 0.6)
    k.bent(mark, lambda x, y, z: (z, y, x))
    return k.node("schloss-heidelberg", 7.0, 0.42, 14)


def hof():
    # the same frame: the buildings round the courtyard, the gate tower, the towers on the moat
    b = Heidelberg()
    k, m = b.k, b.m
    R, Q, S = m["rub"], m["ash2"], m["ash"]
    row = lambda a, c, y0, y1, n, h, r=False: [(mix(a, c, (i + 0.5) / n), h, y0, y1, r) for i in range(n)]  # noqa: E731
    # ---- the Ottheinrichsbau: three floors of windows in pairs, statues between, the sky behind the upper two
    F = facing(41.6, -2.4, -1, 0)                                # s = z's other way
    L = 17.6
    floors = ((1.6, 7.6), (7.6, 13.0), (13.0, 18.0))
    ats = [mix(-L + 0.5, L - 0.5, i / 10) for i in range(11)]
    holes = []
    for i, (a, c) in enumerate(floors):
        for j in range(10):
            if i == 0 and j in (4, 5):
                continue
            holes.append(((ats[j] + ats[j + 1]) / 2, 0.92, a + 1.0, c - 1.5))
    b.ruin(F, -L, L, -2, 18.2, holes, "otto", 1.7, 0.5, "otto2", True, "rub2", 3, 0.3, 6.0)
    for i, (a, c) in enumerate(floors):
        b.string(F, -L - 0.1, L + 0.1, c, "otto2", 0.7, 0.65)
        b.string(F, -L - 0.1, L + 0.1, a - 0.1, "otto2", 0.35, 0.3)
        for j, s in enumerate(ats):
            if j % 2 == 0:
                b.order(F, s, a + 0.1, c - 0.4, 0, 0.6, "otto2")
            elif i or j not in (5,):
                b.round(F, s, a + 1.4, 0.42, c - 1.9, 0.0, 0.03, "band", 0.2, 0.14, 6, 3, False)
                statue(k, m["statue"], F(s, a + 1.4, 0.4), 2.2, math.pi, triangles=200)
        for s, h, y0, y1 in holes[(0, 8, 18)[i]:(8, 18, 28)[i]]:
            v = y1 + 0.3
            k.poly(m["otto2"], F(s - 1.25, v, 0.24), F(s + 1.25, v, 0.24), F(s, v + 0.62, 0.24))
            k.grid(m["otto2"], [[F(s + e, v + h_, d) for e, h_ in ((-1.25, 0), (0, 0.62), (1.25, 0))] for d in (0.24, 0)], angle=20)
    # its portal, up a double stair
    for e in (-1, 1):
        for o in (1.55, 2.5):
            b.corinth(F, e * o, 1.6, 6.4, 0.24, 0.55, "otto2", 8)
    k.box(m["otto2"], (6.2, 0.9, 1.0), (0, 6.4, 0.45), F)
    b.round(F, 0, 1.6, 1.15, 4.2, 0.1, 0.02, "wood", 0.35, 0.2, 8, 7, False)
    k.box(m["otto2"], (3.6, 2.6, 0.6), (0, 7.3, 0.35), F)
    shield(b, F, 7.6, 0.9, 2.0, "statue", 0.7, False)
    k.box(m["ash"], (4.6, 1.6, 2.6), (0, 0, 1.6), F)
    b.balusters(F, -2.3, 2.3, 1.6, 0.95, 2.7, 0.45, "otto2")
    for e in (-1, 1):
        for i in range(7):
            k.box(m["ash"], (0.55, 1.6 - 0.22 * (i + 1), 2.6), (e * (2.55 + 0.52 * i), 0, 1.6), F)
    # its outer wall over the moat
    b.ruin(facing(64.4, -2.4, 1, 0), -L, L, -18, 17.0, row(-16, 16, 8.6, 11.6, 9, 0.85) + row(-16, 16, 13.4, 16.2, 9, 0.8) + row(-16, 16, 2.6, 4.8, 9, 0.7), "rub", 1.8, 1.4, seed=5)
    b.ruin(facing(53.0, 15.6, 0, 1), -11.0, 11.0, -2, 15.0, row(-9, 9, 7.5, 10.5, 3, 0.8), "rub", 1.4, 4.0, seed=6)
    k.box(R, (1.6, 7.0, 1.6), (58.0, 16.5, 14.8))
    # ---- the stair tower in the corner and Ludwig's building, broken open
    k.turned(S, [(3.0, -2), (3.0, 20.6)], 8, (42.6, 0, 18.6), turn=TAU / 16, angle=20)
    for y in (6.0, 12.4, 18.6):
        k.turned(Q, [(3.0, y - 0.2), (3.3, y), (3.3, y + 0.3), (3.0, y + 0.45)], 8, (42.6, 0, 18.6), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        G = facing(42.6 + math.cos(a) * 2.77, 18.6 + math.sin(a) * 2.77, math.cos(a), math.sin(a))
        for y in (3.0, 8.6, 15.0):
            if (i + round(y)) % 2:
                b.pane(G, 0, y, 0.5, 1.5, q="ash2", cross=False)
        for j in range(12):
            k.box(Q, (0.55 if j % 2 else 0.35, 0.8, 0.16), (-1.15 + (0.1 if j % 2 else 0), 0.1 + 1.65 * j, 0.02), G)
    F = facing(40.8, 34.0, -0.974, -0.225)
    b.ruin(F, -13.5, 12.5, -2, 12.6, row(-11.5, 10.5, 7.6, 10.6, 5, 0.9) + row(-11.5, 10.5, 2.0, 5.0, 5, 0.9), "rub", 1.6, 3.2, "ash2", True, seed=11)
    b.ruin(facing(57.0, 47.0, 0.96, 0.27), -19, 17, -18, 10.0, row(-16, 14, 5.4, 8.0, 6, 0.8), "rub", 1.8, 3.4, seed=12)
    # ---- the Apothecary's tower
    X, Z = 68.6, 24.5
    k.turned(R, [(10.4, -20), (9.8, -10), (9.5, 4.4)], 24, (X, 0, Z), angle=30)
    k.turned(Q, [(9.5, 4.2), (10.0, 4.6), (10.0, 5.0), (9.0, 5.2)], 24, (X, 0, Z), angle=30)
    half = 9.2 * math.tan(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        G = facing(X + math.cos(a) * 9.2, Z + math.sin(a) * 9.2, math.cos(a), math.sin(a))
        b.ruin(G, -half, half, 5.0, 16.6, [(s, 0.8, y, y + 3.0) for y in (6.6, 12.2) for s in (-1.9, 1.9)], "ash3", 1.4, 1.2, "ash2", True, "rub2", 60 + i, 0.7)
        b.string(G, -half, half, 10.9, "ash2", 0.45, 0.35)
        b.pane(G, 0, -4.0, 0.5, 1.2, q="ash2", cross=False)
    k.poly(m["cobble"], *[(X + math.cos(TAU * i / 8 + TAU / 16) * 9.4, 5.2, Z + math.sin(TAU * i / 8 + TAU / 16) * 9.4) for i in range(8)])
    # ---- the Powder Tower, split by the mine: walls six metres thick, a floor's vault laid bare
    X, Z = 43.5, 73.6
    at = lambda a, r, y: (X + math.cos(a) * r, y, Z + math.sin(a) * r)  # noqa: E731
    rnd = random.Random(17)
    A0, A1, n = -3.5, 0.45, 24
    tops = [mix(15.0, 17.5, rnd.random()) for _ in range(n + 1)]
    ring = lambda r, y: [at(mix(A0, A1, i / n), r, y if y is not None else tops[i]) for i in range(n + 1)]  # noqa: E731
    k.grid(R, [ring(r, y) for r, y in ((11.4, -18), (10.8, -8), (10.6, 2), (10.5, 9), (10.5, None))], angle=30)
    k.grid(R, [ring(10.5, None), ring(6.2, None)], angle=15)
    k.grid(m["rub2"], [ring(r, y) for r, y in ((5.4, -18), (5.6, -2), (6.0, 8), (6.2, None))], angle=30)
    for a, i in ((A0, 0), (A1, n)):
        ys = [mix(-18, tops[i], j / 10) for j in range(11)]
        k.grid(m["rub2"], [[at(a + (0 if j in (0, 3) else rnd.uniform(-0.14, 0.14)), mix(5.7, 10.6, j / 3), y) for j in range(4)] for y in ys], angle=10)
    k.turned(m["ash3"], [(1.0, -10), (1.0, -1.5), (1.6, 0.4), (3.4, 2.0), (5.8, 2.6)], 14, (X, 0, Z), angle=40)
    k.turned(m["ash3"], [(0.9, 2.9), (0.9, 8.0), (1.8, 9.6), (4.0, 10.8)], 14, (X, 0, Z), a0=A0, a1=A1 - 0.5, angle=40)
    k.turned(m["rub2"], [(0.1, 3.0), (6.0, 2.9), (6.0, 2.4)], 16, (X, 0, Z), angle=20)
    for a in (-2.9, -2.1, -1.3, -0.5):
        for y in (-2.0, 5.6, 11.6):
            G = facing(X + math.cos(a) * 10.56, Z + math.sin(a) * 10.56, math.cos(a), math.sin(a))
            b.pane(G, 0, y, 0.55, 1.3, q="ash2", cross=False)
    random.seed(5)
    for i in range(16):                                          # what fell into the moat
        a, r = random.uniform(0.7, 2.4), random.uniform(3, 15)
        k.ball(m["rub2"], random.uniform(0.7, 2.0), at(a, r, -13.6), (1.2, 0.8, 1.0), 6, 4, 20)
    # ---- the gate tower, its bridge over the moat
    X, Z, t = -22.2, 63.0, math.atan2(-11.8, 7.3)
    ux, uz = math.cos(t), math.sin(t)                            # along its north-west side
    H = 7.0
    for i in range(4):
        a = t + math.pi / 2 * i
        nx, nz = math.cos(a), math.sin(a)
        G = facing(X + nx * H, Z + nz * H, nx, nz)
        gate = i in (1, 3)
        hs = [[-2.3, 2.3, 0.0, 6.0]] if gate else []
        b.bands(G, -H, H, -20, 30.0, hs, 0.0, 6.4, 0.5, R, R)
        if gate:
            b.round(G, 0, 0.0, 2.3, 3.7, 0.0, 14.0 if i == 1 else 0.6, None, 0.6, 0.2, 10, 9, "rub", "rub2")
            for e in (-1, 1):
                statue(k, m["statue"], G(e * 3.6, 8.4, 0.5), 2.6, math.atan2(nz, nx), triangles=240)
            shield(b, G, 8.6, 1.2, 2.6, "statue", 0.1)
        for y in (13.0, 19.4, 25.0):
            for s in (-2.6, 2.6):
                b.pane(G, s, y, 0.65, 2.0, q="ash2", bars=1)
        b.string(G, -H, H, 12.0, "ash2", 0.5, 0.4)
        b.string(G, -H - 0.3, H + 0.3, 30.0, "ash2", 0.8, 0.8)
        for j in range(18):
            k.box(Q, (1.3 if j % 2 else 0.8, 1.3, 0.12), (-H + (0.65 if j % 2 else 0.4), -4 + 1.9 * j, 0.03), G)
            k.box(Q, (1.3 if j % 2 else 0.8, 1.3, 0.12), (H - (0.65 if j % 2 else 0.4), -4 + 1.9 * j, 0.03), G)
        b.clock(G, 0, 28.0, 1.25)
    k.turned(m["slate"], [(11.0, 30.4), (10.2, 31.0), (8.6, 33.4), (5.6, 35.2), (3.0, 36.0), (2.5, 36.6), (2.5, 39.6), (2.9, 39.8), (2.3, 41.0), (0.9, 42.4), (0.05, 45.6)], 8, (X, 0, Z), turn=t + TAU / 16, angle=30)
    k.ball(m["gilt"], 0.35, (X, 45.8, Z), segs=8, rings=6)
    # ---- the plain ones, roofed
    def plain(pts, eave, rise, mm, cols, roof="slate", low=-4.0):
        cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        b.prism(mm, pts, low, eave, None, 4.4)
        c = len(pts)
        for i in range(c):
            a, e = pts[i], pts[(i + 1) % c]
            l = math.dist(a, e)
            nx, nz = (e[1] - a[1]) / l, -(e[0] - a[0]) / l
            if ((a[0] + e[0]) / 2 - cx) * nx + ((a[1] + e[1]) / 2 - cz) * nz < 0:
                nx, nz = -nx, -nz
            G = facing((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, nx, nz)
            q = max(1, round(l / cols))
            for f in range(max(1, int(eave // 4.4))):
                for j in range(q):
                    b.pane(G, mix(-l / 2, l / 2, (j + 0.5) / q), 1.3 + 4.4 * f, 0.62, 2.1, q="ash2")
            b.string(G, -l / 2, l / 2, eave, "ash2", 0.4, 0.45)
        l0, l1 = math.dist(pts[0], pts[1]), math.dist(pts[1], pts[2])
        if l0 >= l1:                                             # its ridge runs along the longer pair of sides
            p, q = [((pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2) for i, j in ((0, 3), (1, 2))]
            sides = ((0, 1), (3, 2))
            ends = ((0, 3, 0), (1, 2, 1))
        else:
            p, q = [((pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2) for i, j in ((0, 1), (3, 2))]
            sides = ((0, 3), (1, 2))
            ends = ((0, 1, 0), (3, 2, 1))
        g = min(l0, l1) * 0.35 / max(l0, l1)
        P, T = (mix(p[0], q[0], g), eave + rise, mix(p[1], q[1], g)), (mix(q[0], p[0], g), eave + rise, mix(q[1], p[1], g))
        o = [(cx + (x - cx) * 1.03, eave + 0.15, cz + (z - cz) * 1.03) for x, z in pts]
        for i, j in sides:
            k.poly(m[roof], o[i], o[j], T, P)
        for i, j, e in ends:
            k.poly(m[roof], o[i], o[j], T if e else P)
    plain([(-20.9, 16.9), (-8.3, 20.6), (-17.8, 52.0), (-30.3, 48.3)], 12.6, 4.6, "ash3", 3.6)
    plain([(-39.6, -1.8), (-22.0, 2.4), (-26.0, 20.0), (-42.5, 16.5)], 13.4, 3.2, "rub", 3.8)
    plain([(5.7, 39.6), (46.0, 48.6), (41.9, 62.6), (1.7, 56.7)], 7.8, 7.6, "ash3", 3.8, "ptile")
    # the well house: four old columns under a steep little roof
    for x, z in ((0.4, 36.6), (5.6, 37.8), (-0.6, 42.6), (4.4, 44.0)):
        b.corinth(facing(x, z, 0, 1), 0, 0.0, 5.0, 0.36, 0, "ash3", 10)
    b.prism("ash", [(0.0, 36.0), (6.2, 37.2), (5.0, 44.6), (-1.2, 43.2)], 5.0, 6.6, "ash", 3.0)
    k.turned(m["slate"], [(5.4, 6.6), (3.6, 9.0), (0.1, 13.0)], 4, (2.5, 0, 40.2), turn=math.pi / 4 + 0.18, angle=20)
    # the walls that tie them together, and the moat's edge
    for (x0, z0), (x1, z1), top in (((-12.6, 60.5), (31.8, 68.2), 5.5), ((-31.9, 65.1), (-47.8, 51.3), 5.0), ((-49.3, 43.5), (-41.1, 17.0), 4.0), ((52.5, 66.0), (49.0, 62.0), 8.0)):
        l = math.dist((x0, z0), (x1, z1))
        G = facing((x0 + x1) / 2, (z0 + z1) / 2, -(z1 - z0) / l, (x1 - x0) / l)
        b.ruin(G, -l / 2, l / 2, -14, top, (), "rub", 1.8, 0.8, seed=round(l))
    k.turned(R, [(5.0, -14), (4.6, 5.0)], 16, (-52.0, 0, 48.0), angle=30)
    k.turned(R, [(4.6, 5.0), (3.8, 5.0), (3.8, 2.0)], 16, (-52.0, 0, 48.0), angle=20)
    return k.node("schloss-heidelberg-hof", 7.0, 0.42, 14)


# ------------------------------------------------------------------------ the Old Bridge and its gate
DECK = level(110, 10.4, 6.4, 7.6, 1.8)


def bruecke():
    # heading 358.1: x across the river to the north, z upstream ( east ). y = 0: the water.
    b = Heidelberg()
    k, m = b.k, b.m
    m["rub"], m["ash"], m["ash2"] = mat("hb_stone", 0xA9695A, 0.95), mat("hb_quoin", 0x9A5A4B, 0.94), mat("hb_base", 0xB97A69, 0.94)
    W = 4.5
    foot = lambda x: -4.0  # noqa: E731
    arches = [(-79.0, 7.6, 1.4, 5.3), (-57.8, 9.3, 1.0, 6.7), (-34.3, 10.2, 1.0, 7.4), (-10.0, 10.5, 1.0, 7.9), (14.8, 10.6, 1.0, 7.9), (39.7, 10.6, 1.0, 7.7), (64.2, 10.2, 1.0, 7.0), (88.0, 8.6, 1.2, 5.9)]
    span(b, -98.0, 110.0, arches, DECK, W, foot, "rub", "ash")
    piers = [(arches[i][0] + arches[i][1] + arches[i + 1][0] - arches[i + 1][1]) / 2 for i in range(len(arches) - 1)]
    for i, x in enumerate(piers):
        high = i in (0, 6)                                       # the two that carry statues go up to the road
        for sg in (-1, 1):
            r = 2.9 if high else 2.3
            y = DECK(x) if high else 6.2
            z = sg * (W - 0.4)
            k.turned(m["rub"], [(r + 0.5, -4.0), (r + 0.5, 0.6), (r, 0.9), (r, y - 0.5)], 12, (x, 0, z), a0=0 if sg > 0 else math.pi, a1=math.pi if sg > 0 else TAU, scale=(1, 1.25), angle=30)
            if high:
                k.turned(m["ash"], [(r, y - 0.6), (r + 0.4, y - 0.3), (r + 0.4, y + 0.02), (0.1, y + 0.03)], 12, (x, 0, z), a0=0 if sg > 0 else math.pi, a1=math.pi if sg > 0 else TAU, scale=(1, 1.25), angle=25)
                k.turned(m["ash2"], [(r + 0.15, y), (r + 0.15, y + 1.1), (r + 0.35, y + 1.15), (r + 0.35, y + 1.35), (r - 0.3, y + 1.35), (r - 0.25, y)], 12, (x, 0, z), a0=0 if sg > 0 else math.pi, a1=math.pi if sg > 0 else TAU, scale=(1, 1.25), angle=25)
            else:
                k.turned(m["ash"], [(r, 5.6), (r + 0.32, 5.8), (r + 0.32, 6.2), (r * 0.7, 6.9), (0.05, 7.7)], 12, (x, 0, z), a0=0 if sg > 0 else math.pi, a1=math.pi if sg > 0 else TAU, scale=(1, 1.25), angle=30)
                k.box(m["ash2"], (3.0, 1.5, 0.9), (x, DECK(x) - 0.05, sg * (W + 0.05)))
                k.box(m["ash2"], (3.3, 0.24, 1.15), (x, DECK(x) + 1.45, sg * (W + 0.05)))
    # Minerva at the far end, the Elector at the near one, both on the west side
    for x in (piers[0], piers[6]):
        y, z = DECK(x), -W - 1.3
        for w, h0, h1 in ((2.9, 0.0, 0.5), (2.3, 0.5, 1.0), (1.7, 1.0, 3.1), (2.1, 3.1, 3.4)):
            k.box(m["statue"] if h0 < 0.9 else m["ash2"], (w, h1 - h0, w), (x, y + h0, z))
        for e, f in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            statue(k, m["statue"], (x + e * 1.15, y + 0.9, z + f * 1.0), 1.7, math.atan2(f, e), triangles=220)
        statue(k, m["statue"], (x, y + 3.4, z), 3.5, math.pi, triangles=900)
    for i in range(9):                                           # green lamp posts on the parapet
        x, sg = -88 + 24 * i, -1 if i % 2 else 1
        y, z = DECK(x) + 1.2, sg * (W - 0.12)
        k.pipe(m["green"], [(x, y, z), (x, y + 0.5, z), (x, y + 3.1, z)], [0.11, 0.07, 0.05], 6)
        k.turned(m["glow"], [(0.13, 3.15), (0.26, 3.75)], 6, (x, y, z), angle=20)
        k.turned(m["green"], [(0.34, 3.75), (0.3, 3.85), (0.05, 4.1), (0.05, 4.3)], 6, (x, y, z), angle=20)
    gate(b, -101.4, 0.0, DECK(-101.4))
    return k.node("alte-bruecke-heidelberg", 6.0, 0.45, 14)


def gate(b, X, Z, G):
    """The bridge gate: two white towers under slate helmets, a red front between."""
    k, m = b.k, b.m
    red, trim, white = m["ash"], m["ash2"], m["white"]
    for sg in (-1, 1):
        z = Z + sg * 4.95
        n = 26
        k.turned(red, [(3.15, G - 6.5), (3.1, G + 0.9)], n, (X, 0, z), angle=30)
        for i in range(9):                                       # red and white courses by turns
            a, c = G + 0.9 + 9.3 * i / 9, G + 0.9 + 9.3 * (i + 1) / 9
            k.turned(red if i % 2 else white, [(3.02 + (0.03 if i % 2 else 0), a), (3.02 + (0.03 if i % 2 else 0), c)], n, (X, 0, z), angle=30)
        k.turned(trim, [(3.0, G + 10.1), (3.3, G + 10.3), (3.3, G + 10.6), (2.86, G + 10.8)], n, (X, 0, z), angle=30)
        k.turned(white, [(2.86, G + 10.7), (2.84, G + 13.6), (2.82, G + 17.2)], n, (X, 0, z), angle=30)
        k.turned(trim, [(2.82, G + 17.0), (3.2, G + 17.4), (3.35, G + 17.9), (3.1, G + 18.1)], n, (X, 0, z), angle=30)
        k.turned(m["slate"], [(3.25, G + 18.0), (3.12, G + 18.9), (2.7, G + 19.8), (1.9, G + 20.6), (1.05, G + 21.1), (0.75, G + 21.5), (0.95, G + 21.8), (0.62, G + 22.3), (0.3, G + 23.2), (0.16, G + 25.0)], n, (X, 0, z), angle=30)
        k.ball(m["gilt"], 0.3, (X, G + 25.2, z), segs=10, rings=6)
        k.pipe(m["iron"], [(X, G + 25.3, z), (X, G + 27.2, z)], 0.05, 5)
        k.box(m["gilt"], (0.9, 0.42, 0.05), (X + 0.3, G + 26.4, z))
        for a in (0.45, -0.45, math.pi - 0.45, math.pi + 0.45, sg * math.pi / 2):
            for y in (2.2, 5.3, 8.3, 12.2, 15.0):
                H = facing(X + math.cos(a) * 3.0, z + math.sin(a) * 3.0, math.cos(a), math.sin(a))
                if (round(y * 10) + round(a * 3)) % 3:
                    b.pane(H, 0, G + y, 0.4, 0.62, 0.0 if y < 10 else -0.14, q="ash", cross=False, sill=False)
        for a in (0.6, math.pi - 0.6):                           # a dormer in each helmet
            k.box(m["slate"], (0.7, 0.9, 0.9), (X + math.cos(a) * 2.6, G + 19.0, z + math.sin(a) * 2.6), None, 0.6)
    for nx in (1, -1):
        F = facing(X + nx * 3.7, Z, nx, 0)
        hole = [[-2.05, 2.05, G - 1.0, G + 5.6]]
        b.bands(F, -3.6, 3.6, G - 7.0, G + 8.0, hole, 0.0, 6.0, 0.5, red, red)
        b.round(F, 0, G - 1.0, 2.05, G + 3.55, 0.0, 7.4 if nx > 0 else 0.6, None, 0.55, 0.2, 10, 11, "ash", "ash")
        for e in (-1, 1):                                        # rough courses on its pilasters
            for i in range(8):
                k.box(trim if i % 2 else red, (1.35, 0.74, 0.42 if i % 2 else 0.3), (e * 2.95, G - 0.2 + 0.78 * i, 0.12), F)
        b.string(F, -3.8, 3.8, G + 6.3, "ash2", 0.6, 0.5)
        b.rect(m["statue"], F, -1.2, 1.2, G + 6.8, G + 7.8, 0.1)
        for e in (-1, 1):
            b.pane(F, e * 1.9, G + 6.9, 0.35, 0.7, q="ash2", cross=False, sill=False)
        b.string(F, -4.0, 4.0, G + 8.2, "ash2", 0.5, 0.7)
        b.gable(F, 4.0, G + 8.5, 1.9, 0.45, -1.4, "ash2", "ash", 0.0, 0.4)
        wall(k, red, F, -2.9, 2.9, G + 8.2, G + 12.2, -1.4, 3)
        for e in (-1, 1):
            b.pane(F, e * 1.75, G + 10.3, 0.5, 1.15, -1.4, q="ash2")
            k.poly(red, F(e * 2.9, G + 8.2, -1.4), F(e * 2.9, G + 12.2, -1.4), F(e * 2.9, G + 12.2, -3.7), F(e * 2.9, G + 8.2, -3.7))
            k.pipe(m["statue"], [F(e * 3.4, G + 9.3, -0.4), F(e * 2.9, G + 9.9, -0.5), F(e * 2.2, G + 9.7, -0.4)], [0.5, 0.42, 0.3], 7)
        b.string(F, -3.1, 3.1, G + 12.2, "ash2", 0.5, 0.45, -1.4)
        for e in (-1, 1):
            b.scroll(F, 0, e, 1.9, 0.5, G + 12.5, G + 13.7, -1.35, -1.9, "ash2")
        k.box(trim, (1.1, 1.7, 0.5), (0, G + 12.5, -1.6), F)
        k.poly(m["slate"], F(-2.9, G + 12.4, -1.4), F(2.9, G + 12.4, -1.4), F(2.9, G + 13.2, -3.7), F(-2.9, G + 13.2, -3.7))
        for i in range(7):                                       # the portcullis, drawn up
            if nx > 0:
                k.box(m["wood"], (0.16, 1.7, 0.16), (-1.8 + 0.6 * i, G + 4.0, -0.9), F, 0.6)
    k.poly(m["cobble"], *[(X + x, G - 0.1, Z + z) for x, z in ((-3.8, -2.05), (3.8, -2.05), (3.8, 2.05), (-3.8, 2.05))])


# ------------------------------------------------------------------------ the Church of the Holy Spirit
def heiliggeist():
    # heading 90: x to the choir ( east ), z to the south.
    b = Heidelberg()
    k, m = b.k, b.m
    m["ash"], m["ash2"], m["rub"] = mat("hh_stone", 0xA3604D, 0.95), mat("hh_quoin", 0xB06E5A, 0.94), mat("hh_wall", 0x98584A, 0.95)
    b.W, b.Q = m["ash"], m["ash2"]
    W, Q = b.W, b.Q
    C, H, X0, X1, E = 1.2, 10.2, -22.0, 24.0, 20.0               # its axis, half its width, where its nave and its sides' straight part end, its eaves
    apse = [(X1, C + H), (X1 + 6.0, C + H * 0.72), (X1 + 9.0, C + H * 0.27), (X1 + 9.0, C - H * 0.27), (X1 + 6.0, C - H * 0.72), (X1, C - H)]
    ends = []
    for sg in (-1, 1):
        F = facing((X0 + X1) / 2, C + sg * H, 0, sg)
        half = (X1 - X0) / 2
        wall(k, W, F, -half, half, -3, E, 0, 4)
        n = 9
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            nave = (s * (-sg)) < 4                               # the nave's windows are in two rows, the choir's run right up
            if nave:
                b.pointed(F, s, 11.6, 18.4, 1.2, 0, 1)
                b.pointed(F, s, 4.6, 9.8, 1.2, 0, 1)
            else:
                b.pointed(F, s, 4.4, 18.6, 1.3, 0, 2)
            for y in ((10.6,) if nave else ()):
                ledge(k, Q, F, s - 2.2, s + 2.2, y, 0.3, 0, 0.3)
        for i in range(n + 1):
            b.buttress(F, mix(-half + 0.4, half, i / n), -3, 17.2, 1.0, 1.6, steps=3, top=False)
            k.poly(m["slate2"], *[F(mix(-half + 0.4, half, i / n) + e, y, d) for e, y, d in ((-0.6, 17.2, 1.3), (0.6, 17.2, 1.3), (0.6, 18.8, 0), (-0.6, 18.8, 0))])
        b.string(F, -half, half, E, "ash2", 0.7, 0.7)
        # the little shops between the buttresses
        for i in range(n):
            if i in (4,):
                continue
            s = mix(-half + 0.4, half, (i + 0.5) / n)
            k.box(m["cream"], (4.0, 3.0, 2.8), (s, -0.1, 1.5), F)
            b.rect(m["pane"], F, s - 1.7, s + 1.7, 0.7, 2.4, 2.93)
            for q in (-1.75, 0, 1.75):
                k.box(m["wood"], (0.14, 2.9, 0.12), (s + q, 0, 2.92), F)
            k.poly(m["ptile"], F(s - 2.3, 2.9, 3.4), F(s + 2.3, 2.9, 3.4), F(s + 2.3, 4.2, 0), F(s - 2.3, 4.2, 0))
            for e in (-1, 1):
                k.poly(m["cream"], F(s + e * 2.0, 2.8, 2.9), F(s + e * 2.0, 4.1, 0), F(s + e * 2.0, 2.8, 0))
            k.poly(m["awn"][i % 4], F(s - 1.9, 2.5, 2.95), F(s + 1.9, 2.5, 2.95), F(s + 1.9, 2.0, 4.3), F(s - 1.9, 2.0, 4.3))
    for (x0, z0), (x1, z1) in zip(apse, apse[1:]):
        l = math.dist((x0, z0), (x1, z1))
        F = facing((x0 + x1) / 2, (z0 + z1) / 2, -(z1 - z0) / l, (x1 - x0) / l)
        wall(k, W, F, -l / 2, l / 2, -3, E, 0, 4)
        for s in ((-1.6, 1.6) if l > 6 else (0,)):
            b.pointed(F, s, 4.0, 18.6, 1.15, 0, 2)
        b.string(F, -l / 2 - 0.2, l / 2 + 0.2, E, "ash2", 0.7, 0.7)
        ledge(k, Q, F, -l / 2, l / 2, 3.2, 0.4, 0, 0.35)
        for s in (-l / 2, l / 2):
            b.buttress(F, s * 0.97, -3, 17.4, 1.05, 1.7, steps=3, top=False)
    # the roof: steep to a break, then flatter to its ridge, hipped round the choir
    out = [(X0, C - H), *apse[::-1], (X0, C + H)]
    mid = [(X0, C - H * 0.56), *[(X1 + (x - X1) * 0.38 - 1.6, C + (z - C) * 0.56) for x, z in apse[::-1]], (X0, C + H * 0.56)]
    top = [(X0, C)] + [(X1 - 7.0, C)] * 6 + [(X0, C)]
    big = [(x + (0.7 if x > X1 + 1 else 0), z + (0.7 if z > C + 4 else -0.7 if z < C - 4 else 0)) for x, z in out]
    k.grid(m["slate"], [[(x, E + 0.3, z) for x, z in big], [(mix(a, c, 0.5), mix(E + 0.3, 29.0, 0.5), mix(z, w, 0.5)) for (a, z), (c, w) in zip(big, mid)], [(x, 29.0, z) for x, z in mid]], angle=25)
    k.grid(m["slate2"], [[(x, 29.0, z) for x, z in mid], [(x, 34.5, z) for x, z in top]], angle=20)
    for (a, z), (c, w) in ((big[0], mid[0]), (big[-1], mid[-1])):
        k.poly(W, (a, E, C), (a, E, z), (c, 29.0, w), (c, 34.5, C))
    for x in (-14, -4, 6, 16):                                   # small hatches in its slopes
        for sg in (-1, 1):
            G = facing(x, C + sg * H * 0.86, 0, sg)
            k.box(m["slate2"], (0.9, 1.0, 1.6), (0, 23.0, 0.0), G, 0.5)
    x, y = 12.0, 34.3                                            # a small ridge turret
    k.turned(m["slate"], [(0.9, y - 0.6), (0.7, y + 1.6), (0.7, y + 3.2), (1.0, y + 3.4), (0.35, y + 4.8), (0.03, y + 8.0)], 8, (x, 0, C), angle=25)
    # ---- the tower
    X, Z, R = -27.6, C, 5.5
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + nx * R, Z + nz * R, nx, nz)
        wall(k, W, F, -R, R, -3, 36.0, 0, 3.8)
        for y in (13.0, 25.0):
            b.string(F, -R, R, y, "ash2", 0.5, 0.4)
        for e in (-1, 1):
            b.buttress(F, e * (R - 0.7), -3, 24.0, 1.3, 1.0, steps=2, top=False)
        b.pointed(F, 0, 27.4, 33.2, 1.25, 0, 1)
        b.pointed(F, 0, 15.6, 21.6, 1.1, 0, 1)
        if nx < 0:
            b.pointed(F, 0, 0.0, 6.4, 1.7, 0, 1, back="wood")
        b.string(F, -R - 0.2, R + 0.2, 36.0, "ash2", 0.8, 0.8)
        b.rail(F, -R - 0.3, R + 0.3, 36.6, 0.4, 1.3, step=1.4)
    k.poly(m["cobble"], *[(X + a * 6.2, 36.5, Z + c * 6.2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for ex, ez in ((-1, -1), (1, -1), (1, 1), (-1, 1)):          # a turret at each corner of its gallery
        p = (X + ex * 4.5, 0, Z + ez * 4.5)
        k.turned(W, [(1.05, 36.4), (1.05, 41.0)], 8, p, angle=20)
        k.turned(Q, [(1.05, 40.8), (1.35, 41.1), (1.3, 41.4)], 8, p, angle=20)
        k.turned(m["slate"], [(1.35, 41.3), (1.5, 42.0), (1.2, 42.9), (0.45, 43.6), (0.3, 44.0), (0.03, 45.6)], 8, p, angle=30)
    r = 4.5
    half = r * math.tan(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        F = facing(X + math.cos(a) * r, Z + math.sin(a) * r, math.cos(a), math.sin(a))
        wall(k, W, F, -half, half, 36.4, 50.4, 0, 3.6)
        b.round(F, 0, 38.6, 0.95, 44.4, 0.02, 0.0, "dark", 0.3, 0.16, 8, 7, False)
        for y in (39.6, 41.0, 42.4, 43.8):
            k.box(m["slate2"], (1.8, 0.16, 0.2), (0, y, 0.1), F)
        k.box(Q, (0.6, 14.0, 0.3), (-half, 36.4, 0.0), F)
        if i % 2 == 0:
            b.clock(F, 0, 47.8, 1.45)
        b.string(F, -half - 0.1, half + 0.1, 46.0, "ash2", 0.4, 0.3)
        b.string(F, -half - 0.2, half + 0.2, 50.4, "ash2", 0.7, 0.75)
    n = 16
    k.turned(m["slate"], [(5.5, 50.7), (5.75, 52.2), (5.6, 53.8), (4.7, 55.8), (3.3, 57.4), (2.3, 58.6), (2.0, 59.6)], n, (X, 0, Z), angle=30)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.box(m["slate2"], (0.42, 5.2, 0.42), (X + math.cos(a) * 1.75, 59.6, Z + math.sin(a) * 1.75))
    k.turned(m["dark"], [(1.3, 59.6), (1.3, 64.8)], 8, (X, 0, Z), angle=20)
    k.turned(m["slate"], [(2.1, 59.3), (2.3, 59.6), (2.1, 60.0)], 8, (X, 0, Z), angle=20)
    k.turned(m["slate"], [(2.5, 64.6), (2.65, 65.4), (2.2, 66.8), (1.2, 68.2), (0.75, 69.4), (0.42, 72.0), (0.12, 77.6)], n, (X, 0, Z), angle=30)
    k.ball(m["gilt"], 0.42, (X, 77.9, Z), segs=10, rings=7)
    b.cross(m["gilt"], X, 78.2, Z, 2.4, "z")
    # the stair halls either side of it
    for sg in (-1, 1):
        b.block(-33.0, -22.0, *sorted((C + sg * R, C + sg * (H + 0.8))), -3, 12.0, W, "slate", 4.0, "x", 0.4)
        F = facing(-33.0, C + sg * (R + H + 0.8) / 2, -1, 0)
        b.pointed(F, 0, 4.0, 9.6, 1.0, 0, 1)
    return k.node("heiliggeistkirche", 6.0, 0.42, 14)


# ------------------------------------------------------------------------ the Karlstor
def karlstor():
    # heading 61.9: x out of the town along its passage.
    b = Heidelberg()
    k, m = b.k, b.m
    m["ash"], m["ash2"], m["rub"] = mat("hk_stone", 0xB08574, 0.95), mat("hk_quoin", 0xA17263, 0.94), mat("hk_wall", 0xBC9382, 0.95)
    b.W, b.Q = m["ash"], m["ash2"]
    W, Q = b.W, b.Q
    D, H = 6.5, 6.9
    for nx in (1, -1):
        F = facing(nx * D, 0, nx, 0)
        b.bands(F, -H, H, -3, 13.0, [[-2.4, 2.4, -3, 9.3]], 0.0, 5.0, 0.5, W, W)
        b.round(F, 0, -3.0, 2.4, 6.9, 0.0, 2 * D if nx > 0 else 0.5, None, 0.6, 0.22, 12, 11, "ash", "ash")
        for e in (-1, 1):
            k.box(m["rub"], (3.9, 5.4, 1.5), (e * 4.75, -3, 0.6), F)
            k.box(Q, (4.1, 0.3, 1.7), (e * 4.75, 2.2, 0.6), F)
            for s in (3.55, 5.95):
                b.corinth(F, e * s, 2.5, 11.3, 0.62, 0.85, "ash", 14)
            for i in range(3):                                   # hanging swags over the arch
                k.ball(m["statue"], 0.34, F(e * (0.9 + 0.62 * i), 10.6 - 0.35 * i, 0.12), segs=7, rings=5)
        k.ball(m["statue"], 0.6, F(0, 9.9, 0.25), (1, 1.2, 1), 9, 7)
        k.box(W, (2 * H + 0.3, 1.3, 1.7), (0, 11.3, 0.5), F)
        for i in range(15):                                      # the frieze's grooved blocks
            k.box(Q, (0.42, 0.95, 0.14), (mix(-H + 0.4, H - 0.4, i / 14), 11.5, 1.4), F)
        b.string(F, -H - 0.4, H + 0.4, 12.9, "ash2", 0.9, 0.9, 1.0)
        wall(k, W, F, -5.6, 5.6, 13.2, 16.6, -0.4, 3)
        b.rect(m["rub"], F, -2.6, 2.6, 13.9, 16.0, -0.32)
        b.string(F, -5.7, 5.7, 16.6, "ash2", 0.5, 0.4, -0.4)
        for e in (-1, 1):
            b.scroll(F, 0, e, 5.4, 2.6, 16.9, 18.6, -0.4, -1.2, "ash2")
            # a lion lying at each end
            k.pipe(m["statue"], [F(e * 6.3, 13.9, 0.2), F(e * 5.4, 14.0, 0.2), F(e * 4.7, 14.5, 0.25), F(e * 4.5, 14.9, 0.35)], [0.35, 0.5, 0.52, 0.42], 8)
        shield(b, F, 16.8, 1.2, 2.3, "statue", -0.2)
    for sg in (-1, 1):
        F = facing(0, sg * H, 0, sg)
        wall(k, W, F, -D, D, -3, 13.0, 0, 4)
        b.string(F, -D - 0.4, D + 0.4, 12.9, "ash2", 0.9, 0.9)
        wall(k, W, facing(0, sg * 5.6, 0, sg), -D + 0.4, D - 0.4, 13.2, 16.6, 0, 4)
        z = sg * 8.0                                             # a round tower on each side
        n = 24
        for i in range(12):
            a = -3 + 13.4 * i / 12
            k.turned(m["ash"] if i % 2 else m["rub"], [(3.95, a), (4.0, a + 0.08), (4.0, a + 1.04), (3.95, a + 1.117)], n, (0, 0, z), angle=25)
        k.turned(Q, [(3.95, 10.2), (4.35, 10.5), (4.4, 10.9), (4.1, 11.1), (4.1, 11.9), (3.6, 11.9), (3.6, 11.0)], n, (0, 0, z), angle=25)
        for i in range(14):
            a = TAU * i / 14
            k.box(W, (0.95, 0.85, 0.5), (0, 11.9, -0.28), facing(math.cos(a) * 4.1, z + math.sin(a) * 4.1, math.cos(a), math.sin(a)))
        for a in (0.5, math.pi - 0.5, -0.5, math.pi + 0.5):
            for y in (1.6, 7.0):
                G = facing(math.cos(a) * 4.0, z + math.sin(a) * 4.0, math.cos(a), math.sin(a))
                b.pane(G, 0, y, 0.45, 1.3, q="ash2", cross=False)
        k.poly(m["cobble"], *[(math.cos(TAU * i / 16) * 3.7, 11.1, z + math.sin(TAU * i / 16) * 3.7) for i in range(16)])
    k.poly(m["cobble"], (-D, 16.6, -5.6), (D, 16.6, -5.6), (D, 16.6, 5.6), (-D, 16.6, 5.6))
    for i in range(9):                                           # the passage's gilded coffers
        for j in range(7):
            a = math.pi * (j + 1) / 8
            G = Frame((mix(-D + 0.7, D - 0.7, i / 8), 6.9 + math.sin(a) * 2.38, -math.cos(a) * 2.38), (1, 0), (0, math.cos(a)))
            p = [(mix(-D + 0.7, D - 0.7, i / 8) + u * 0.52, 6.9 + math.sin(a + v * 0.15) * 2.36, -math.cos(a + v * 0.15) * 2.36) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            k.poly(m["coffer"], *p)
            k.ball(m["glow"], 0.16, (G.o[0], 6.9 + math.sin(a) * 2.3, -math.cos(a) * 2.3), segs=6, rings=4)
    return k.node("karlstor", 5.0, 0.42, 16)


BUILD = {"schloss-heidelberg": schloss, "schloss-heidelberg-hof": hof, "alte-bruecke-heidelberg": bruecke, "heiliggeistkirche": heiliggeist, "karlstor": karlstor}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

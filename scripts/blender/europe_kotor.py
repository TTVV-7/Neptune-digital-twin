"""Kotor for City Drive, as europe.py: St Tryphon's cathedral, the Sea Gate in the Rector's palace, the clock tower, the two churches of St Luke's square,
Our Lady of Health on the hillside; and across the bay at Perast, Our Lady of the Rocks and the great bell tower.
  python europe_kotor.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_trier import Trier  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, rose  # noqa: E402


def paints():
    return {
        "lime": mat("ko_stone", 0xD9CEB6, 0.93), "lime2": mat("ko_quoin", 0xEAE1CC, 0.9), "lime3": mat("ko_wall", 0xC4B89E, 0.95), "old": mat("ko_old", 0xAFA38B, 0.97), "old2": mat("ko_old2", 0x968B75, 0.97),
        "brick": mat("ko_brick", 0xB8876B, 0.96), "brick2": mat("ko_brick2", 0xA87860, 0.96), "pinks": mat("ko_marble", 0xDDB7A6, 0.7),
        "tile": mat("ko_tile", 0xB4613F, 0.9), "tile2": mat("ko_tile2", 0xC4734C, 0.9), "lead": mat("ko_lead", 0x59636C, 0.6, 0.2), "turq": mat("ko_turq", 0x68B7C2, 0.55, 0.1), "turq2": mat("ko_turq2", 0x7FC6CE, 0.55, 0.1),
        "green": mat("ko_shutter", 0x2F5A45, 0.75), "dark": mat("ko_dark", 0x1C1915, 0.95), "gold": mat("ko_gilt", 0xD6AE4E, 0.35, 0.8), "iron": mat("ko_iron", 0x2B2B2D, 0.6, 0.4), "face": mat("ko_clock", 0xF2EDE0, 0.7),
    }


class Kotor(Trier):
    def __init__(self, stone="lime", trim="lime2"):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m[stone], self.m[trim]

    def quoins(self, x, z, sx, sz, y0, y1, h=0.55, m="lime2"):
        """The long and short stones up a corner ( sx, sz: which way it looks )."""
        n = int((y1 - y0) / h)
        for i in range(n):
            a, b = (0.75, 0.42) if i % 2 else (0.42, 0.75)
            self.k.box(self.m[m], (a, h - 0.05, b), (x - sx * a / 2 + sx * 0.05, y0 + i * h, z - sz * b / 2 + sz * 0.05))

    def arched(self, F, s, y0, half, spring, d=0.0, frame="lime2", back="dark", sill=True, edge=0.22):
        """A round-headed window laid on a wall: stone round it, the dark inside."""
        self.arch(frame, F, s, y0 - edge * 0.5, half + edge, spring, d + 0.05, 8)
        self.arch(back, F, s, y0, half, spring, d + 0.09, 8)
        if sill:
            self.k.box(self.m[frame], (2 * half + 0.6, 0.18, 0.32), (s, y0 - 0.24, d + 0.14), F)

    def shut(self, F, s, y0, w, h, d=0.0, open_=False):
        """A window with its green shutters."""
        self.rect("lime2", F, s - w / 2 - 0.14, s + w / 2 + 0.14, y0 - 0.14, y0 + h + 0.14, d + 0.04)
        self.rect("dark" if open_ else "green", F, s - w / 2, s + w / 2, y0, y0 + h, d + 0.08)
        if open_:
            for e in (-1, 1):
                self.k.box(self.m["green"], (w * 0.5, h, 0.07), (s + e * w * 0.78, y0, d + 0.1), F)
        else:
            self.rect("dark", F, s - 0.03, s + 0.03, y0, y0 + h, d + 0.11)
        self.k.box(self.m["lime2"], (w + 0.5, 0.14, 0.24), (s, y0 - 0.24, d + 0.1), F)

    def gable_roof(self, x0, x1, z0, z1, eave, ridge, along="x", m="tile", over=0.3, ends="lime"):
        """Two tiled slopes and the stone gables that close them."""
        k = self.k
        if along == "x":
            mid = (z0 + z1) / 2
            for z, e in ((z0, -1), (z1, 1)):
                k.grid(self.m[m], [[(mix(x0, x1, i / 8), eave, z + e * over) for i in range(9)], [(mix(x0, x1, i / 8), ridge, mid) for i in range(9)]], angle=10)
            for x in (x0, x1):
                k.poly(self.m[ends], (x, eave, z0), (x, eave, z1), (x, ridge - 0.05, mid))
            k.pipe(self.m["tile2"], [(x0, ridge, mid), (x1, ridge, mid)], 0.14, 6)
        else:
            mid = (x0 + x1) / 2
            for x, e in ((x0, -1), (x1, 1)):
                k.grid(self.m[m], [[(x + e * over, eave, mix(z0, z1, i / 8)) for i in range(9)], [(mid, ridge, mix(z0, z1, i / 8)) for i in range(9)]], angle=10)
            for z in (z0, z1):
                k.poly(self.m[ends], (x0, eave, z), (x1, eave, z), (mid, ridge - 0.05, z))
            k.pipe(self.m["tile2"], [(mid, ridge, z0), (mid, ridge, z1)], 0.14, 6)

    def pyramid(self, x, z, half, y0, y1, m="tile", ball=True):
        k = self.k
        c = [(x - half, z - half), (x + half, z - half), (x + half, z + half), (x - half, z + half)]
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            k.poly(self.m[m], (a[0], y0, a[1]), (b[0], y0, b[1]), (x, y1, z))
        if ball:
            k.ball(self.m["gold"], 0.22, (x, y1 + 0.15, z), segs=8, rings=6)

    def cupola(self, x, z, y0, R, tall, m="lead", n=16, point=0.12, finial=True):
        """A dome with a ridge up every other side, a ball and a cross over it."""
        k = self.k
        rows = []
        for j in range(9):
            t = j / 8 * 0.95
            r = R * math.cos(t * math.pi / 2) ** (1 - point)
            rows.append([(x + math.cos(TAU * i / n) * r, y0 + tall * math.sin(t * math.pi / 2), z + math.sin(TAU * i / n) * r) for i in range(n)])
        k.grid(self.m[m], rows, True, 50)
        for i in range(0, n, 2):
            k.pipe(self.m[m], [row[i] for row in rows], R * 0.035, 4)
        top = y0 + tall * math.sin(0.95 * math.pi / 2)
        k.turned(self.m["lime2"], [(R * 0.2, 0), (R * 0.14, R * 0.24), (R * 0.06, R * 0.34)], 8, (x, top - 0.05, z))
        if finial:
            k.ball(self.m["gold"], R * 0.11, (x, top + R * 0.42, z), segs=8, rings=6)
            self.cross(self.m["iron"], x, top + R * 0.46, z, R * 0.55)

    def cross(self, m, x, y, z, tall, along="z"):
        k, w = self.k, max(0.07, tall * 0.07)
        k.box(m, (w, tall, w), (x, y, z))
        k.box(m, (tall * 0.55 if along == "x" else w, w, w if along == "x" else tall * 0.55), (x, y + tall * 0.6, z))

    def balustrade(self, F, s0, s1, y, h=0.95, d=0.0, step=0.42, m="lime2"):
        k = self.k
        n = max(2, round((s1 - s0) / step))
        for i in range(n + 1):
            k.turned(self.m[m], [(0.07, 0), (0.13, h * 0.3), (0.06, h * 0.62), (0.09, h * 0.82)], 6, F(mix(s0, s1, i / n), y + 0.1, d), angle=40)
        for yy, hh in ((y, 0.12), (y + h * 0.88, 0.16)):
            k.box(self.m[m], (s1 - s0 + 0.2, hh, 0.34), ((s0 + s1) / 2, yy, d), F)

    def clock(self, F, s, y, r, d=0.05):
        k = self.k
        k.poly(self.m["face"], *disc(F, r, d + 0.08, s, y, 20))
        k.grid(self.m["lime2"], [disc(F, q, e, s, y, 20) for q, e in ((r, d + 0.08), (r, d + 0.2), (r * 1.22, d + 0.2), (r * 1.22, d))], True, 30)
        for i in range(12):
            a = TAU * i / 12
            k.box(self.m["iron"], (0.08, 0.14, 0.02), (s + math.sin(a) * r * 0.8, y + math.cos(a) * r * 0.8 - 0.07, d + 0.11), F)
        k.pipe(self.m["iron"], [F(s, y, d + 0.14), F(s, y + r * 0.72, d + 0.14)], 0.05, 4)
        k.pipe(self.m["iron"], [F(s, y, d + 0.15), F(s + r * 0.5, y - r * 0.12, d + 0.15)], 0.06, 4)


# ------------------------------------------------------------------------ St Tryphon's: two square towers, the great arched porch between them, a rose in the gable
def cathedral():
    # heading 104.5: x to the apses ( east ), z south; 0 = 49 m2 middle of the mapped outline ( 42.424167, 18.771559 ); the front is at x = -16.9.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1166)
    FRONT, BASE = -16.9, -2.5

    for cz, right in ((-6.0, False), (6.0, True)):
        half, cx = 2.95, FRONT + 2.95
        faces = [facing(cx - half, cz, -1, 0), facing(cx + half, cz, 1, 0), facing(cx, cz - half, 0, -1), facing(cx, cz + half, 0, 1)]
        stages = ((BASE, 9.6), (10.2, 15.6), (16.2, 20.8))
        cube(k, b.W, cx - half, cx + half, cz - half, cz + half, BASE, 20.8, 3.0, False)
        for F in faces:
            b.bosses(F, -half, half, 0, 9.4, 36, rnd, ("lime2", "lime3", "lime"), 0.5, 0.0, 0.02)
            for y in (9.6, 15.6, 20.8):
                k.box(b.Q, (2 * half + 0.6, 0.55, 0.7), (0, y, 0.02), F)
                for i in range(12):
                    k.box(m["lime3"], (0.18, 0.22, 0.24), (mix(-half, half, (i + 0.5) / 12), y - 0.24, 0.12), F)
        for sx in (-1, 1):
            for sz in (-1, 1):
                b.quoins(cx + sx * half, cz + sz * half, sx, sz, 0, 20.8)
        front = faces[0]
        b.arched(front, 0, 3.6, 0.35, 4.6)
        for y0, spring in ((11.0, 12.9), (16.9, 18.4)):
            b.arched(front, 0, y0, 0.72, spring)
            b.balustrade(front, -1.0, 1.0, y0 - 0.05, 0.8, 0.22, 0.34)
        k.poly(b.Q, front(-1.2, 14.0, 0.18), front(1.2, 14.0, 0.18), front(0, 14.9, 0.18))
        for F in faces[1:]:
            b.arched(F, 0, 16.9, 0.7, 18.4)
            b.arched(F, 0, 11.6, 0.4, 13.0, sill=False)
        if right:
            b.clock(front, 0, 19.75, 0.72)
        # the small square storey on top and its low roof
        h2 = 2.0
        cube(k, b.W, cx - h2, cx + h2, cz - h2, cz + h2, 21.3, 25.0, 2.0)
        for F in (facing(cx - h2, cz, -1, 0), facing(cx + h2, cz, 1, 0), facing(cx, cz - h2, 0, -1), facing(cx, cz + h2, 0, 1)):
            b.arched(F, 0, 22.0, 0.75 if right else 0.55, 23.4, sill=False)
            k.box(b.Q, (2 * h2 + 0.5, 0.4, 0.6), (0, 25.0, 0.0), F)
        b.pyramid(cx, cz, h2 + 0.15, 25.4, 26.5 if right else 26.0, "lime3", False)
        b.cross(m["iron"], cx, 26.3 if right else 25.9, cz, 1.3)

    # ---- the porch: one great arch between the towers, the door deep inside it
    P = facing(FRONT + 0.25, 0, -1, 0)
    k.arch(b.W, P, -3.1, 3.1, BASE, 9.4, 0, 2.85, 5.4, 0.0, 3.2, 14, (0.45, 0.22), None, False, m["lime2"])
    back = facing(FRONT + 3.5, 0, -1, 0)
    wall(k, b.W, back, -3.1, 3.1, BASE, 9.4, 0, 2.5)
    b.rect("lime2", back, -1.3, 1.3, 0.0, 4.2, 0.05)
    b.rect("dark", back, -0.95, 0.95, 0.0, 3.6, 0.09)
    k.poly(b.Q, back(-1.4, 4.2, 0.14), back(1.4, 4.2, 0.14), back(0, 5.1, 0.14))
    k.ball(m["gold"], 0.3, back(0, 5.6, 0.25), segs=8, rings=6)
    for s0, s1 in ((-2.85, -1.2), (1.2, 2.85)):
        b.balustrade(P, s0, s1, 0.0, 1.0, 0.0)
    k.box(b.Q, (6.2, 0.4, 0.8), (0, 9.3, 0.05), P)
    b.balustrade(P, -3.0, 3.0, 9.7, 1.0, 0.1)
    # ---- the gabled front of the nave behind the gallery
    G = facing(FRONT + 1.3, 0, -1, 0)
    wall(k, b.W, G, -3.2, 3.2, 9.4, 13.4, 0, 2.0)
    k.poly(b.W, G(-3.2, 13.4, 0), G(3.2, 13.4, 0), G(0, 15.7, 0))
    for e in (-1, 1):
        b.bar(G, (e * 3.35, 13.4), (0, 15.9), 0.3, 0.3, b.Q)
    rose(k, G, m["lime2"], m["dark"], 1.15, 12.2, 0.02, 16, 24)

    # ---- the body: a tall nave with low aisles, three round apses to the east
    nave = (-11.0, 13.2)
    for z, sg in ((-3.9, -1), (3.9, 1)):
        F = facing((nave[0] + nave[1]) / 2, z, 0, sg)
        h = (nave[1] - nave[0]) / 2
        wall(k, b.W, F, -h, h, BASE, 13.2, 0, 4.0)
        for i in range(6):
            b.arched(F, -h + 2 * h * (i + 0.5) / 6, 10.4, 0.45, 11.6, sill=False)
    b.gable_roof(-15.4, 13.3, -4.0, 4.0, 13.2, 15.6, "x", "tile", 0.35)
    for z0, z1, sg in ((-9.0, -3.9, -1), (3.9, 9.0, 1)):
        z = sg * 9.0
        F = facing(1.0, z, 0, sg)
        wall(k, m["brick"], F, -12.1, 12.1, BASE, 8.0, 0, 3.0)
        b.bosses(F, -12.1, 12.1, 0, 7.6, 170, rnd, ("brick2", "brick", "lime3"), 0.45, 0.0, 0.03)
        for i in range(5):
            b.arched(F, -9.6 + i * 4.8, 3.6, 0.5, 5.4, sill=False)
        for i in range(34):                                                              # the little arches under the eaves
            b.ring("lime2", F, -12.1 + 24.2 * (i + 0.5) / 34, 0.26, 7.4, 0.09, 0.02, 0.14, 5)
        k.box(b.Q, (24.4, 0.3, 0.5), (0, 7.95, 0.05), F)
        k.grid(m["tile"], [[(mix(-11.1, 13.2, i / 8), 8.2, sg * 9.3) for i in range(9)], [(mix(-11.1, 13.2, i / 8), 10.0, sg * 3.9) for i in range(9)]], angle=10)
        k.poly(b.W, (13.1, 8.0, sg * 9.0), (13.1, 8.0, sg * 3.9), (13.1, 10.0, sg * 3.9))
        cube(k, b.W, -11.0, -10.8, min(z, sg * 3.9), max(z, sg * 3.9), BASE, 8.6, 2.0)
    E = facing(13.2, 0, 1, 0)
    wall(k, b.W, E, -9.0, 9.0, BASE, 8.0, 0, 3.0)
    wall(k, b.W, E, -3.9, 3.9, 8.0, 13.2, 0, 2.0)
    b.arched(E, 0, 10.6, 0.5, 11.8)
    for cz, r, top in ((0.0, 3.0, 9.4), (-6.2, 2.0, 7.0), (6.2, 2.0, 7.0)):
        pts = [(13.2 + r * math.sin(math.pi * i / 10), cz - r * math.cos(math.pi * i / 10)) for i in range(11)]
        for i, (p, q) in enumerate(zip(pts, pts[1:])):
            F, h = b.edge(p, q, (13.2, cz))
            wall(k, m["brick"], F, -h - 0.02, h + 0.02, BASE, top, 0, 3.0)
            b.ring("lime2", F, 0, h * 0.62, top - 0.75, 0.11, 0.0, 0.14, 5)
            k.box(b.Q, (2 * h + 0.1, 0.3, 0.4), (0, top, 0.05), F)
            k.poly(m["tile"], F(-h - 0.1, top + 0.3, 0.3), F(h + 0.1, top + 0.3, 0.3), (13.25, top + 0.3 + r * 0.6, cz))
            if i in (2, 5, 7):
                b.arched(F, 0, top * 0.45, 0.22, top * 0.45 + 1.1, sill=False, edge=0.14)
    return b.node("cathedral-kotor", 7.0)


# ------------------------------------------------------------------------ the Rector's palace along the west wall, the Sea Gate through it, its gallery on top
def sea_gate():
    # heading 341.5: x north, z east ( into the town ); 0 = 42.425044, 18.769635; the harbour front is at z = -5.6.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1555)
    X0, X1, Z, BASE, EAVE, G = -31.6, 31.6, 5.6, -3.0, 9.6, -20.0

    for sg in (-1, 1):
        F = facing(0, sg * Z, 0, sg)                                                     # s runs to +x on the west, -x on the east
        def sx(x, sg=sg):
            return x if sg < 0 else -x
        wall(k, b.W, F, -31.6, 31.6, BASE, 6.4, 0, 3.0)
        b.bosses(F, -31.6, 31.6, 0, 6.2, 520, rnd, ("lime3", "lime2", "old", "lime"), 0.34, 0.0, 0.03, [(sx(G) - 3.7, sx(G) + 3.7, 0, 6.3)] if sg < 0 else ())
        k.box(b.Q, (63.4, 0.35, 0.5), (0, 6.4, 0.08), F)
        for i in range(17):
            x = X0 + 2.4 + i * 3.65
            if sg < 0 and abs(x - G) < 4.0:
                continue
            b.shut(F, sx(x), 2.6, 1.0, 1.6, 0.0, False)
            if i % 3 == 0:
                b.rect("dark", F, sx(x) - 0.4, sx(x) + 0.4, 0.3, 1.2, 0.05)
    # the upper floor: set back behind a gallery of slim pillars on the harbour side
    west, east = facing(0, -Z + 1.6, 0, -1), facing(0, Z, 0, 1)
    wall(k, m["lime2"], west, -31.6, 31.6, 6.4, EAVE, 0, 3.0)
    wall(k, b.W, east, -31.6, 31.6, 6.4, EAVE, 0, 3.0)
    for i in range(17):
        x = X0 + 2.4 + i * 3.65
        b.shut(west, -x, 7.2, 1.0, 1.5, 0.0, i % 4 == 1)
        b.shut(east, x, 7.3, 1.0, 1.5, 0.0, i % 5 == 2)
    front = facing(0, -Z, 0, -1)
    for i in range(22):
        s = -31.2 + i * 62.4 / 21
        k.column(m["lime2"], front, s, -0.3, 6.75, EAVE - 0.2, 0.2, 8)
    k.box(b.Q, (63.4, 0.3, 0.7), (0, EAVE - 0.2, -0.25), front)
    for x, nx in ((X0, -1), (X1, 1)):
        F = facing(x, 0, nx, 0)
        wall(k, b.W, F, -Z, Z, BASE, EAVE, 0, 3.0)
        for s in (-2.4, 2.4):
            b.shut(F, s, 2.6, 1.0, 1.6)
            b.shut(F, s, 7.2, 1.0, 1.5)
        k.poly(b.W, F(-Z, EAVE, 0), F(Z, EAVE, 0), F(0, 12.0, 0))
    k.grid(m["tile"], [[(mix(X0 - 0.3, X1 + 0.3, i / 24), EAVE, -Z - 0.4) for i in range(25)], [(mix(X0 - 0.3, X1 + 0.3, i / 24), 12.1, 0) for i in range(25)]], angle=10)
    k.grid(m["tile"], [[(mix(X0 - 0.3, X1 + 0.3, i / 24), EAVE, Z + 0.4) for i in range(25)], [(mix(X0 - 0.3, X1 + 0.3, i / 24), 12.1, 0) for i in range(25)]], angle=10)
    k.pipe(m["tile2"], [(X0, 12.1, 0), (X1, 12.1, 0)], 0.16, 6)
    for x in (-26.0, -8.0, 9.0, 24.0):
        k.box(m["lime3"], (0.8, 1.4, 0.8), (x, 11.0, 2.0))
        k.box(m["tile2"], (1.0, 0.2, 1.0), (x, 12.4, 2.0))
    # ---- the Sea Gate: a pink marble frame, a rusticated arch between banded columns, a plaque and the arms over it
    S = G                                                                                # ( on the harbour front s runs with x )
    b.rect("pinks", front, S - 3.3, S + 3.3, 0.0, 5.0, 0.12)
    b.arch("dark", front, S, -0.2, 1.55, 2.7, 0.18, 12)
    b.ring("lime2", front, S, 1.55, 2.7, 0.55, 0.12, 0.42, 14, 0.0)
    for i in range(13):
        a, c = math.pi * i / 13, math.pi * (i + 1) / 13
        k.poly(m["lime3" if i % 2 else "lime2"], *[front(S + r * math.cos(t), 2.7 + r * math.sin(t), 0.44) for r, t in ((1.6, a + 0.02), (2.1, a + 0.02), (2.1, c - 0.02), (1.6, c - 0.02))])
    for e in (-1, 1):
        x = S + e * 2.75
        k.turned(m["lime2"], [(0.4, 0), (0.3, 0.3)] + [p for j in range(7) for p in ((0.36, 0.35 + j * 0.56), (0.36, 0.8 + j * 0.56), (0.26, 0.86 + j * 0.56))] + [(0.45, 4.5)], 10, front(x, 0, 0.35), angle=40)
        k.ball(m["lime2"], 0.28, front(x, 5.75, 0.3), segs=8, rings=6)
    k.box(b.Q, (7.2, 0.4, 0.8), (S, 4.95, 0.25), front)
    b.rect("face", front, S - 1.3, S + 1.3, 5.45, 6.35, 0.16)
    k.poly(m["lime2"], front(S - 2.1, 6.55, 0.14), front(S + 2.1, 6.55, 0.14), front(S + 0.9, 8.0, 0.14), front(S - 0.9, 8.0, 0.14))
    k.turned(m["lime3"], [(0.15, -0.55), (0.55, 0.0), (0.4, 0.5), (0.1, 0.75)], 10, front(S, 7.2, 0.25), scale=(1.0, 0.45), angle=40)
    for x, colour in ((-0.4, "tile"), (0.4, "face")):                                    # two flags over the gate
        k.pipe(m["iron"], [front(S + x, 7.9, 0.1), front(S + x * 3, 9.5, 1.1)], 0.04, 4)
        k.poly(m[colour], front(S + x * 3, 9.45, 1.1), front(S + x * 3 + 0.9, 9.2, 1.15), front(S + x * 3 + 0.8, 8.55, 1.1), front(S + x * 3 - 0.1, 8.8, 1.05))
    for e in (-1, 1):                                                                    # lamps
        k.box(m["iron"], (0.35, 0.55, 0.35), (S + e * 4.0, 3.0, 0.3), front)
    return b.node("sea-gate-kotor", 6.0)


# ------------------------------------------------------------------------ the clock tower on the Square of Arms
def clock_tower():
    # heading 76.5: x east, z south; 0 = 42.424841, 18.770058; its face looks west, to the gate.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1602)
    H = 2.65
    cube(k, b.W, -H, H, -H, H, -2.5, 13.6, 2.0)
    faces = [facing(-H, 0, -1, 0), facing(H, 0, 1, 0), facing(0, -H, 0, -1), facing(0, H, 0, 1)]
    for F in faces:
        b.bosses(F, -H, H, 0, 13.3, 70, rnd, ("lime3", "lime2", "old"), 0.42, 0.0, 0.025)
        for y in (6.0, 13.5):
            k.box(b.Q, (2 * H + 0.5, 0.4, 0.55), (0, y, 0.02), F)
        b.arched(F, 0, 9.4, 0.6, 10.6)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.quoins(sx * H, sz * H, sx, sz, 0, 13.5)
    front = faces[0]
    b.clock(front, 0, 8.0, 0.95)
    b.arched(front, 0, 0.0, 0.7, 2.1, sill=False)
    b.shut(front, 0, 3.7, 1.0, 1.4)
    for F in faces:
        k.poly(b.W, F(-1.1, 13.9, 0.02), F(1.1, 13.9, 0.02), F(0, 14.9, 0.02))
    b.pyramid(0, 0, H + 0.25, 13.9, 16.4, "tile")
    # the pillory: a little stone pyramid at its foot
    k.box(m["lime3"], (1.7, 0.45, 1.7), (-H - 1.5, -0.2, 0))
    b.pyramid(-H - 1.5, 0, 0.65, 0.25, 2.3, "lime3", False)
    return b.node("clock-tower-kotor", 5.0)


# ------------------------------------------------------------------------ St Nicholas: the Orthodox church, two small towers under dark domes
def st_nicholas():
    # heading 333.5: x north ( to the apse ), z east; 0 = 42.425794, 18.770882; the front is at x = -14.7.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1909)
    X0, X1, Z, BASE, EAVE = -14.7, 14.7, 6.4, -2.5, 11.0
    front = facing(X0, 0, -1, 0)
    wall(k, b.W, front, -7.4, 7.4, BASE, EAVE, 0, 3.0)
    for cz in (-5.4, 5.4):                                                               # the two towers
        h, cx = 2.0, X0 + 2.0
        cube(k, b.W, cx - h - 0.15, cx + h, cz - h, cz + h, BASE, 14.0, 2.5)
        fs = [facing(cx - h - 0.15, cz, -1, 0), facing(cx + h, cz, 1, 0), facing(cx, cz - h, 0, -1), facing(cx, cz + h, 0, 1)]
        for F in fs:
            k.box(b.Q, (2 * h + 0.45, 0.45, 0.55), (0, 14.0, 0.0), F)
        b.arched(fs[0], 0, 3.0, 0.45, 4.6)
        b.arched(fs[0], 0, 9.2, 0.55, 10.8)
        k.turned(b.W, [(1.85, 14.4), (1.85, 18.2)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * i / 8
            F = facing(cx + math.cos(a) * 1.72, cz + math.sin(a) * 1.72, math.cos(a), math.sin(a))
            b.arched(F, 0, 15.2, 0.38, 16.9, sill=False, edge=0.14)
        k.turned(b.Q, [(1.85, 18.0), (2.15, 18.25), (2.15, 18.55), (1.8, 18.7)], 16, (cx, 0, cz), angle=30)
        b.cupola(cx, cz, 18.65, 1.85, 2.6, "lead", 16, 0.2)
    k.poly(b.W, front(-3.4, EAVE, 0), front(3.4, EAVE, 0), front(0, 14.2, 0))
    for e in (-1, 1):
        b.bar(front, (e * 3.6, EAVE), (0, 14.4), 0.32, 0.3, b.Q)
    b.cross(m["gold"], X0, 14.3, 0, 1.7)
    k.box(b.Q, (14.9, 0.45, 0.6), (0, EAVE, 0.05), front)
    k.box(b.Q, (6.8, 0.35, 0.5), (0, 6.3, 0.05), front)
    b.arch("lime2", front, 0, 0.0, 1.85, 3.5, 0.06, 12)
    b.arch("dark", front, 0, 0.0, 1.25, 3.2, 0.11, 12)
    b.ring("lime3", front, 0, 1.85, 3.5, 0.3, 0.05, 0.3, 14, 0.0)
    k.poly(b.Q, front(-2.6, 5.4, 0.12), front(2.6, 5.4, 0.12), front(0, 6.6, 0.12))
    k.poly(m["gold"], *disc(front, 0.75, 0.16, 0, 4.0, 14))
    rose(k, front, m["lime2"], m["dark"], 0.85, 8.4, 0.02, 10, 18)
    for s in (-1.9, 1.9):
        b.arched(front, s, 9.3, 0.4, 10.0, sill=False)
    for sg in (-1, 1):
        F = facing((X0 + 4.0 + 9.5) / 2, sg * Z, 0, sg)
        h = (9.5 - X0 - 4.0) / 2
        wall(k, b.W, F, -h, h, BASE, EAVE, 0, 3.0)
        b.bosses(F, -h, h, 0, 10.5, 150, rnd, ("lime3", "lime2"), 0.45, 0.0, 0.02)
        for i in range(4):
            b.arched(F, -h + 2 * h * (i + 0.5) / 4, 4.4, 0.6, 7.6)
        k.box(b.Q, (2 * h + 0.3, 0.4, 0.55), (0, EAVE, 0.05), F)
    b.gable_roof(X0 + 0.2, 9.5, -Z, Z, EAVE + 0.3, 14.0, "x", "tile", 0.4)
    A = facing(9.5, 0, 1, 0)
    wall(k, b.W, A, -Z, Z, BASE, EAVE, 0, 3.0)
    pts = [(9.5 + 4.6 * math.sin(math.pi * i / 6), -4.6 * math.cos(math.pi * i / 6)) for i in range(7)]
    for p, q in zip(pts, pts[1:]):
        F, h = b.edge(p, q, (9.5, 0))
        wall(k, b.W, F, -h, h, BASE, 8.6, 0, 3.0)
        b.arched(F, 0, 3.6, 0.4, 5.8, sill=False)
        k.box(b.Q, (2 * h + 0.2, 0.35, 0.45), (0, 8.6, 0.05), F)
        k.poly(m["tile"], F(-h - 0.1, 8.95, 0.3), F(h + 0.1, 8.95, 0.3), (9.55, 11.0, 0))
    return b.node("st-nicholas-kotor", 6.0)


# ------------------------------------------------------------------------ St Luke's: the small church of 1195, a bell gable and a low dome
def st_luke():
    # heading 109: x east ( to the apse ), z south; 0 = 42.425487, 18.77121; the front is at x = -6.4.
    b = Kotor("lime3", "lime2")
    k, m = b.k, b.m
    rnd = random.Random(1195)
    X0, X1, Z, BASE = -6.4, 4.3, 3.5, -2.0
    cube(k, b.W, X0, X1, -Z, Z, BASE, 6.0, 2.0, False)
    faces = [facing(X0, 0, -1, 0), facing((X0 + X1) / 2, -Z, 0, -1), facing((X0 + X1) / 2, Z, 0, 1)]
    for F, h in zip(faces, (Z, 5.35, 5.35)):
        b.bosses(F, -h, h, 0, 5.8, 80, rnd, ("lime", "old", "lime2"), 0.36, 0.0, 0.035)
        for i in range(int(h * 3)):
            b.ring("lime2", F, -h + 2 * h * (i + 0.5) / int(h * 3), h / int(h * 3) * 0.75, 5.55, 0.08, 0.02, 0.13, 5)
    b.gable_roof(X0, X1, -Z, Z, 6.0, 8.0, "x", "tile", 0.3, "lime3")
    F = faces[0]
    b.arched(F, 0, 0.0, 0.7, 2.1, sill=False, edge=0.3)
    rose(k, F, m["lime2"], m["dark"], 0.5, 4.6, 0.02, 8, 14)
    bell = facing(X0 + 0.3, 0, -1, 0)
    k.arch(b.W, bell, -0.9, 0.9, 7.6, 10.0, 0, 0.45, 9.1, 8.3, 0.5, 8, (0.15, 0.08), None, True)
    k.poly(b.Q, bell(-1.05, 10.0, 0.05), bell(1.05, 10.0, 0.05), bell(0, 10.8, 0.05))
    k.turned(m["iron"], [(0.3, 0), (0.18, 0.2), (0.1, 0.45)], 8, (X0 + 0.55, 8.6, 0))
    b.cross(m["iron"], X0 + 0.55, 10.7, 0, 0.9)
    k.turned(b.W, [(1.8, 7.0), (1.8, 8.7)], 8, (-0.6, 0, 0), turn=TAU / 16, angle=20)
    b.pyramid(-0.6, 0, 1.75, 8.7, 9.8, "tile")
    pts = [(X1 + 2.1 * math.sin(math.pi * i / 6), -2.1 * math.cos(math.pi * i / 6)) for i in range(7)]
    for p, q in zip(pts, pts[1:]):
        F, h = b.edge(p, q, (X1, 0))
        wall(k, b.W, F, -h, h, BASE, 4.4, 0, 2.0)
        k.poly(m["tile"], F(-h - 0.08, 4.4, 0.2), F(h + 0.08, 4.4, 0.2), (X1 + 0.05, 5.7, 0))
    wall(k, b.W, facing(X1, 0, 1, 0), -Z, Z, BASE, 6.0, 0, 2.0)
    return b.node("st-luke-kotor", 4.0)


# ------------------------------------------------------------------------ Our Lady of Health, on the path up the mountain: its church and the tall bell tower
def remedy():
    # heading 22.5: x north-north-east, z right; 0 = 42.42427, 18.77326 ( on a steep slope: deep footings ).
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1518)
    BASE = -9.0
    cube(k, b.W, -6.2, 6.2, -2.5, 2.5, BASE, 7.0, 3.0, False)
    for sg in (-1, 1):
        F = facing(0, sg * 2.5, 0, sg)
        b.bosses(F, -6.2, 6.2, -3, 6.6, 110, rnd, ("lime3", "old", "lime2"), 0.4, 0.0, 0.03)
        for s in (-3.4, 0.0, 3.4):
            b.arched(F, s, 2.6, 0.45, 4.2, sill=False)
    b.gable_roof(-6.2, 6.2, -2.5, 2.5, 7.0, 8.9, "x", "tile", 0.3)
    f = facing(-6.2, 0, -1, 0)
    b.arched(f, 0, 0.0, 0.75, 2.4, sill=False, edge=0.3)
    rose(k, f, m["lime2"], m["dark"], 0.55, 5.2, 0.02, 8, 14)
    T = (7.0, 0.0)
    h = 1.75
    cube(k, b.W, T[0] - h, T[0] + h, -h, h, BASE, 15.0, 3.0)
    for F in (facing(T[0] - h, 0, -1, 0), facing(T[0] + h, 0, 1, 0), facing(T[0], -h, 0, -1), facing(T[0], h, 0, 1)):
        for y in (8.6, 15.0):
            k.box(b.Q, (2 * h + 0.4, 0.4, 0.5), (0, y, 0.0), F)
        b.arched(F, 0, 10.6, 0.62, 12.8)
    k.turned(b.W, [(1.4, 15.4), (1.4, 17.4)], 8, (T[0], 0, 0), turn=TAU / 16, angle=20)
    k.turned(b.Q, [(1.4, 17.3), (1.65, 17.5), (1.35, 17.8)], 16, (T[0], 0, 0), angle=30)
    b.cupola(T[0], 0, 17.75, 1.4, 2.2, "old2", 16, 0.3)
    return b.node("remedy-kotor", 4.0)


# ------------------------------------------------------------------------ Our Lady of the Rocks, on its own islet off Perast
def rocks():
    # heading 119: x south-east, z right; 0 = 42.486699, 18.688741. The islet's flagstones lie at y 0; its stone edge goes down into the bay.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1630)
    edge = [(-30, -5), (-27, -9), (-6, -12), (14, -12), (25, -8), (28, -2), (27, 5), (20, 9), (-4, 11), (-22, 9), (-29, 4)]
    for p, q in zip(edge, edge[1:] + edge[:1]):
        F, h = b.edge(p, q, (0, 0))
        wall(k, m["old"], F, -h, h, -5.0, 0.15, 0, 2.5)
        b.bosses(F, -h, h, -0.9, 0.1, int(h * 6), rnd, ("old2", "lime3", "old"), 0.34, 0.0, 0.14)
        k.box(m["lime3"], (2 * h + 0.3, 0.22, 0.5), (0, 0.05, -0.1), F)
    k.poly(m["lime3"], *[(x, 0.12, z) for x, z in edge])
    # the church: nave, then the eight-sided drum and the blue dome
    cube(k, b.W, -12.0, 3.0, -4.2, 4.2, 0.0, 7.6, 3.0, False)
    for sg in (-1, 1):
        F = facing(-4.5, sg * 4.2, 0, sg)
        for s in (-5.0, 0.0, 5.0):
            b.arched(F, s, 3.6, 0.55, 5.4, sill=False)
        k.box(b.Q, (15.3, 0.35, 0.5), (0, 7.6, 0.05), F)
    b.gable_roof(-12.0, 3.0, -4.2, 4.2, 7.8, 10.0, "x", "tile", 0.35)
    f = facing(-12.0, 0, -1, 0)
    b.arched(f, 0, 0.0, 0.85, 2.6, sill=False, edge=0.3)
    rose(k, f, m["lime2"], m["dark"], 0.7, 5.6, 0.02, 10, 16)
    cube(k, b.W, 2.0, 11.0, -4.6, 4.6, 0.0, 8.6, 3.0)
    k.turned(b.W, [(4.4, 8.6), (4.4, 12.4)], 8, (6.5, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        F = facing(6.5 + math.cos(a) * 4.07, math.sin(a) * 4.07, math.cos(a), math.sin(a))
        b.arched(F, 0, 9.8, 0.55, 11.0, sill=False)
    k.turned(b.Q, [(4.4, 12.3), (4.85, 12.55), (4.85, 12.85), (4.35, 13.0)], 24, (6.5, 0, 0), angle=30)
    b.cupola(6.5, 0, 12.95, 4.35, 4.8, "turq", 24, 0.18)
    # the round bell tower at the church's side, its little blue cap
    T = (-1.0, -5.8)
    k.turned(b.W, [(1.75, 0.0), (1.75, 12.6)], 16, (T[0], 0, T[1]), angle=40)
    k.turned(b.Q, [(1.75, 12.5), (2.05, 12.75), (2.05, 13.05), (1.6, 13.2)], 16, (T[0], 0, T[1]), angle=30)
    for i in range(8):
        a = TAU * i / 8
        k.column(m["lime2"], facing(T[0], T[1], 0, 1), math.cos(a) * 1.35, math.sin(a) * 1.35, 13.1, 15.6, 0.17, 6)
    k.turned(m["dark"], [(0.8, 13.1), (0.8, 15.5)], 8, (T[0], 0, T[1]))
    k.turned(b.Q, [(1.35, 15.55), (1.75, 15.8), (1.75, 16.1), (1.35, 16.2)], 16, (T[0], 0, T[1]), angle=30)
    b.cupola(T[0], T[1], 16.15, 1.4, 1.8, "turq2", 12, 0.2)
    # the porch roof and the sacristy at the far end
    for x0, x1, z0, z1, high in ((11.0, 16.0, -3.6, 3.6, 5.2), (15.0, 23.0, -5.0, 3.0, 4.6)):
        cube(k, m["old"] if x0 < 12 else b.W, x0, x1, z0, z1, 0.0, high, 2.5, False)
        b.gable_roof(x0, x1, z0, z1, high, high + 1.7, "x", "tile", 0.35)
        for sg, z in ((-1, z0), (1, z1)):
            F = facing((x0 + x1) / 2, z, 0, sg)
            for s in (-1.4, 1.4):
                b.shut(F, s, 1.5, 0.8, 1.2)
    # the little house at the landing
    cube(k, b.W, -27.0, -20.0, -4.0, 2.0, 0.0, 3.6, 2.5, False)
    b.gable_roof(-27.0, -20.0, -4.0, 2.0, 3.6, 5.2, "x", "tile", 0.35)
    for sg, z in ((-1, -4.0), (1, 2.0)):
        F = facing(-23.5, z, 0, sg)
        for s in (-1.8, 0.0, 1.8):
            b.shut(F, s, 1.2, 0.8, 1.2)
    for part in k.parts.values():                                                        # ( 0 is the bay: the flags stand 1.2 m over it )
        part[1][:] = [(p[0], p[1] + 1.2, p[2]) for p in part[1]]
    return b.node("rocks-perast", 8.0)


# ------------------------------------------------------------------------ Perast's bell tower: 55 m, five storeys and a stone spire
def perast_tower():
    # heading 60: along the church; 0 = the tower's middle.
    b = Kotor()
    k, m = b.k, b.m
    rnd = random.Random(1691)
    H, BASE = 3.3, -3.0
    cube(k, b.W, -H, H, -H, H, BASE, 33.0, 3.0)
    faces = [facing(-H, 0, -1, 0), facing(H, 0, 1, 0), facing(0, -H, 0, -1), facing(0, H, 0, 1)]
    for F in faces:
        b.bosses(F, -H, H, 0, 15.0, 90, rnd, ("lime3", "lime2", "old"), 0.45, 0.0, 0.025)
        for y in (8.0, 15.4, 24.2, 32.8):
            k.box(b.Q, (2 * H + 0.7, 0.55, 0.75), (0, y, 0.02), F)
        b.arched(F, 0, 10.6, 0.45, 12.4)
        for y0, spring, half in ((17.6, 21.0, 0.55), (26.2, 29.6, 0.62)):
            for s in (-1.15, 1.15):
                b.arched(F, s, y0, half, spring)
            k.column(m["lime2"], F, 0, 0.18, y0, spring, 0.2, 8)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b.quoins(sx * H, sz * H, sx, sz, 0, 32.8)
            b.pyramid(sx * (H - 0.35), sz * (H - 0.35), 0.35, 33.3, 35.4, "lime2", False)
    k.turned(b.W, [(2.85, 33.3), (2.85, 39.4)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        F = facing(math.cos(a) * 2.63, math.sin(a) * 2.63, math.cos(a), math.sin(a))
        b.arched(F, 0, 34.6, 0.55, 37.4, sill=False)
    k.turned(b.Q, [(2.85, 39.3), (3.3, 39.6), (3.3, 40.0), (2.8, 40.2)], 16, (0, 0, 0), angle=30)
    k.turned(m["lime3"], [(2.8, 40.1), (0.16, 54.0)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.pipe(m["lime2"], [(math.cos(a) * 2.8, 40.1, math.sin(a) * 2.8), (math.cos(a) * 0.16, 54.0, math.sin(a) * 0.16)], 0.12, 4)
    k.ball(m["gold"], 0.45, (0, 54.4, 0), segs=8, rings=6)
    b.cross(m["iron"], 0, 54.7, 0, 1.8)
    return b.node("perast-tower", 6.0)


BUILD = {"cathedral-kotor": cathedral, "sea-gate-kotor": sea_gate, "clock-tower-kotor": clock_tower, "st-nicholas-kotor": st_nicholas, "st-luke-kotor": st_luke,
         "remedy-kotor": remedy, "rocks-perast": rocks, "perast-tower": perast_tower}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

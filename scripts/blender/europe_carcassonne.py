"""Carcassonne for City Drive, as europe.py: the Cité's two rings of walls with every tower the open map has, the count's
castle in it, the basilica of Saint-Nazaire.
  python europe_carcassonne.py OUT id...    ( x east, z south, y as high as the game's own ground there; metres; icon-places.js )"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_neva import spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import facing  # noqa: E402

DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "europe_carcassonne.json")))
GROUND, TOWERS = DATA["ground"], DATA["towers"]


def ground(x, z):
    c, r = clamp((x - DATA["x0"]) / 10, 0, len(GROUND[0]) - 1.001), clamp((z - DATA["z0"]) / 10, 0, len(GROUND) - 1.001)
    i, j = int(c), int(r)
    f, t = c - i, r - j
    return mix(mix(GROUND[j][i], GROUND[j][i + 1], f), mix(GROUND[j + 1][i], GROUND[j + 1][i + 1], f), t)


def arc(x, z, r, a0, a1, n):
    return [(x + r * math.cos(math.radians(mix(a0, a1, i / n))), z + r * math.sin(math.radians(mix(a0, a1, i / n)))) for i in range(n + 1)]


# The walls' middles, each run walked with the country on its left hand (from the map's own outlines).
INNER = [
    # The castle's corner, round by the north to the Tréseau.
    [(-76.3, -112.5), (-72.5, -124.5), (-65, -131.3), (-53.8, -137), (-38.3, -149.5), (-22.5, -159.5), (-7.5, -168.3), (3.8, -176.8), (23.8, -185), (49.5, -178.2), (76.3, -169.3), (90, -152.5), (99.3, -129.5), (105, -121.3), (136, -85.5)],
    [(139.3, -71.3), (135, -58), (131.3, -57.5), (126.5, -45)],
    # From the Narbonne gate by the south and the west to the castle again.
    [(116.3, -15), (112.5, 2.5), (111.3, 6.3), (100.8, 25), (97.5, 37.5), (89, 55.5), (81.8, 80.8), (70.8, 121.3), (67.5, 130), (42.5, 162.5), (18.8, 177), (-5, 188), (-51.3, 196.3), (-78.5, 202), (-88.8, 204.5), (-123.8, 216.3), (-148, 216.3), (-179.5, 214.5),
     (-181.8, 169.3), (-170, 141.3), (-162, 111.3), (-138.8, 76.5), (-124.5, 60), (-112.5, 42.5), (-95, 22.5), (-92.5, 16.3), (-92, 1.5), (-92, -26.3)],
]
OUTER = [
    [(-89, -113.8), (-86.3, -132.5), (-53.8, -161.3), (-13, -190.5), (31.3, -202), (78.6, -193.2)],
    [(86.5, -186), (127.5, -139.5), (156.3, -83.3), (143, -36.3)],
    [(135, -16.3), (136.3, -11.3), (117.5, 60.8), (103.3, 86.8), (93.8, 123.8), (86.8, 142.5), (78.8, 147.5), (68, 159.3), (73.8, 166.3), (45.5, 190), (4.5, 212.5), (-61.3, 227.3)],
    [(-81.8, 229.5), (-123.8, 239.5), (-130.5, 243), (-195.8, 243), (-193.8, 236.3), (-192.5, 167.5), (-161.8, 111.3), (-141.8, 66.8), (-123.8, 40.5), (-107, 20), (-100.5, -1.8), (-98.3, -1.8), (-98.3, -27), (-100.5, -31.3), (-100.5, -52.5)],
]


class Works:
    """The Cité's stone, and what its walls and towers are made with. dx, dz, dy: where the model's own middle is."""

    def __init__(self, dx=0.0, dz=0.0):
        self.k = Kit()
        self.o = (dx, dz)
        self.stone, self.worn, self.walk = mat("cc_rubble", 0xCBB48A, 0.96), mat("cc_rubble2", 0xB7A581, 0.97), mat("cc_walk", 0xA99C80, 0.97)
        self.pale, self.dark = mat("cc_quoin", 0xD6C39C, 0.93), mat("cc_slit", 0x2A2620, 0.95)
        self.slate, self.tile, self.pan = mat("cc_slate", 0x626A72, 0.8), mat("cc_tile", 0x9A6448, 0.95), mat("pantile", 0xB87850, 0.95)
        self.wood, self.brick, self.iron = mat("cc_wood", 0x82766A, 0.94), mat("cc_terra", 0xA9694A, 0.95), mat("cc_iron", 0x4A4D50, 0.6, 0.4)
        self.pane = mat("cc_pane", 0x2C343C, 0.3, 0.25)
        self.tops = []

    # --- the walls
    def heights(self, nodes, high, low, step=4.0):
        """Points along a run: ( x, z, the way out of it, its walk's height ), the walk eased along the hill."""
        pts = []
        for a, b in zip(nodes, nodes[1:]):
            n = max(1, round(math.dist(a, b) / step))
            pts += [(mix(a[0], b[0], t / n), mix(a[1], b[1], t / n)) for t in range(n)]
        pts.append(nodes[-1])
        way = []
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
            long = math.dist(a, b)
            way.append(((b[1] - a[1]) / long, -(b[0] - a[0]) / long))
        y = [max(ground(p[0] + n[0] * 3, p[1] + n[1] * 3) + high, ground(p[0] - n[0] * 4, p[1] - n[1] * 4) + low) for p, n in zip(pts, way)]
        for _ in range(3):
            y = [sum(y[clamp(i + d, 0, len(y) - 1)] * w for d, w in ((-2, 1), (-1, 2), (0, 3), (1, 2), (2, 1))) / 9 for i in range(len(y))]
        return [(p[0], p[1], n, h) for p, n, h in zip(pts, way, y)]

    def rampart(self, nodes, high, low, thick=2.2, m=None, step=5.4, slits=3, close=True, batter=0.5):
        k, m, (ox, oz) = self.k, m or self.stone, self.o
        line = self.heights(nodes, high, low, step)
        self.tops += [(x, z, h) for x, z, _, h in line]
        h2 = thick / 2
        rows = [[] for _ in range(9)]
        for x, z, n, y in line:
            at = lambda d: (x - ox + n[0] * d, z - oz + n[1] * d)  # noqa: E731,B023
            out, inn = min(ground(x + n[0] * 2, z + n[1] * 2), ground(x + n[0] * 6, z + n[1] * 6)), min(ground(x - n[0] * 2, z - n[1] * 2), ground(x - n[0] * 5, z - n[1] * 5))
            for r, (d, h) in zip(rows, ((h2 + batter, out - 3.5), (h2 + batter * 0.4, out + 2.0), (h2, mix(out + 2.0, y, 0.55)), (h2, y + 1.0), (h2 - 0.55, y + 1.0), (h2 - 0.55, y), (-h2, y), (-h2, mix(y, inn, 0.5)), (-h2 - 0.1, inn - 3.5))):
                q = at(d)
                r.append((q[0], h, q[1]))
        k.grid(m, rows[:6], False, 28)
        k.grid(self.walk, rows[5:7], False, 28)
        k.grid(m, rows[6:], False, 28)
        if close:
            for e in (0, -1):
                k.poly(m, *[r[e] for r in rows])
        # Its teeth, spaced along each straight, a slit in every other one; and the loops in the wall below.
        for i, ((x0, z0, n0, y0), (x1, z1, n1, y1)) in enumerate(zip(line, line[1:])):
            long = math.hypot(x1 - x0, z1 - z0)
            nx, nz = (z1 - z0) / long, -(x1 - x0) / long
            F = facing((x0 + x1) / 2 - ox + nx * h2, (z0 + z1) / 2 - oz + nz * h2, nx, nz)
            y = (y0 + y1) / 2
            n = max(1, round(long / 2.7))
            for j in range(n):
                s, rise = long * ((j + 0.5) / n - 0.5), (y1 - y0) * ((j + 0.5) / n - 0.5)
                s = s if F.t[0] * (x1 - x0) + F.t[1] * (z1 - z0) > 0 else -s
                k.box(m, (long / n * 0.62, 1.0, 0.55), (s, y + rise + 0.95, -0.275), F)
                if (i * 2 + j) % 3 == 1:
                    k.poly(self.dark, *[F(s + a, y + rise + b, 0.02) for a, b in ((-0.09, 1.05), (0.09, 1.05), (0.09, 1.75), (-0.09, 1.75))])
            if slits and i % slits == 1:
                k.box(self.dark, (0.2, 1.7, 0.1), (0, y - 2.9, 0.02), F)
        return line

    def level(self, x, z):
        return min(self.tops, key=lambda t: (t[0] - x) ** 2 + (t[1] - z) ** 2)[2]

    # --- the towers
    def body(self, m, x, z, r, y, n=20, batter=0.8, low=2.2):
        """A round tower's wall from the hill it stands on to its top."""
        k, (ox, oz) = self.k, self.o
        rows = [[] for _ in range(5)]
        for i in range(n):
            c, s = math.cos(TAU * i / n), math.sin(TAU * i / n)
            g = min(ground(x + c * (r + 1), z + s * (r + 1)), y - 4)
            for row, (q, h) in zip(rows, ((r + batter, g - 3.5), (r + batter * 0.45, g + low), (r + 0.06, mix(g + low, y, 0.35)), (r, mix(g + low, y, 0.7)), (r, y))):
                row.append((x - ox + c * q, h, z - oz + s * q))
        k.grid(m, rows, True, 50)

    def loops(self, x, z, r, y, n, high=1.7, wide=0.2, turn=0.0):
        for i in range(n):
            F = around(turn + TAU * i / n, r, 0, x - self.o[0], z - self.o[1])
            self.k.box(self.dark, (wide, high, 0.12), (0, y, 0.0), F)

    def crown(self, m, x, z, r, y, thick=0.55, string=True, teeth=None):
        """A toothed parapet round a tower's open top, and the floor in it."""
        k, (ox, oz) = self.k, self.o
        at = (x - ox, 0, z - oz)
        if string:
            k.turned(self.pale, [(r, y - 0.55), (r + 0.22, y - 0.3), (r + 0.22, y), (r + 0.05, y + 0.1)], 24, at, angle=30)
        k.turned(m, [(r + 0.05, y), (r + 0.05, y + 1.0), (r - thick, y + 1.0), (r - thick, y)], 24, at, angle=30)
        k.poly(self.walk, *[(at[0] + math.cos(TAU * i / 16) * (r - 0.1), y + 0.05, at[2] + math.sin(TAU * i / 16) * (r - 0.1)) for i in range(16)])
        n = teeth or max(7, round(TAU * r / 3.0))
        for i in range(n):
            F = around(TAU * (i + 0.5) / n, r + 0.05, 0, *(at[0], at[2]))
            k.box(m, (TAU * r / n * 0.6, 1.0, thick), (0, y + 0.95, -thick / 2), F)
            if i % 2:
                k.poly(self.dark, F(-0.09, y + 1.05, 0.03), F(0.09, y + 1.05, 0.03), F(0.09, y + 1.75, 0.03), F(-0.09, y + 1.75, 0.03))

    def spire(self, m, x, z, r, y, h, over=0.6, n=20, ball=True):
        """A cone of slates over a tower, flared at its eaves, a spike on it."""
        k, at = self.k, (x - self.o[0], 0, z - self.o[1])
        k.turned(m, [(r - 0.1, y - 0.25), (r + over, y - 0.3), (r + over, y - 0.12), (r * 0.74, y + h * 0.29), (r * 0.36, y + h * 0.63), (0.1, y + h)], n, at, angle=40)
        if ball:
            k.pipe(self.iron, [(at[0], y + h - 0.3, at[2]), (at[0], y + h + 1.9, at[2])], 0.07, 4)
            k.ball(self.iron, 0.2, (at[0], y + h + 0.5, at[2]), segs=6, rings=4)

    def windows(self, x, z, r, y, n, wide=0.95, high=1.25, turn=0.0):
        """Square openings under a roof's edge."""
        for i in range(n):
            F = around(turn + TAU * i / n, r, 0, x - self.o[0], z - self.o[1])
            self.k.box(self.dark, (wide, high, 0.14), (0, y, 0.0), F)

    def hooded(self, x, z, r, y, w, h, n, turn=0.0):
        """Roman windows: a round head turned in brick."""
        k = self.k
        for i in range(n):
            F = around(turn + TAU * i / n, r, 0, x - self.o[0], z - self.o[1])
            k.poly(self.brick, F(-w - 0.28, y, 0.05), F(w + 0.28, y, 0.05), *[F((w + 0.28) * math.cos(math.pi * j / 6), y + h - w + (w + 0.28) * math.sin(math.pi * j / 6), 0.05) for j in range(7)])
            k.poly(self.dark, F(-w, y, 0.09), F(w, y, 0.09), *[F(w * math.cos(math.pi * j / 6), y + h - w + w * math.sin(math.pi * j / 6), 0.09) for j in range(7)])

    def round_tower(self, name, kind, rise, m=None, roof=None, tall=None):
        """One of the map's round towers: open and toothed, under a slate cone, or the Romans' under a flat tiled cap."""
        x, z, r = TOWERS[name]["round"]
        m, y = m or self.stone, self.level(x, z) + rise
        g = min(ground(x + r * math.cos(a), z + r * math.sin(a)) for a in (0, 1.57, 3.14, 4.71))
        self.body(m, x, z, r, y, 18 if r < 5 else 24, 1.1 if kind == "roman" else 0.7)
        if kind == "open":
            self.crown(m, x, z, r, y)
        elif kind == "cone":
            self.spire(roof or self.slate, x, z, r, y, tall or r * 1.75)
            self.windows(x, z, r, y - 1.95, max(6, round(TAU * r / 3.4)))
        elif kind == "both":
            self.crown(m, x, z, r, y)
            self.spire(roof or self.slate, x, z, r - 1.5, y + 1.4, tall or r * 1.4, 0.2)
            self.k.turned(m, [(r - 1.6, y), (r - 1.6, y + 1.3)], 20, (x - self.o[0], 0, z - self.o[1]))
        elif kind == "roman":
            at = (x - self.o[0], 0, z - self.o[1])
            self.k.turned(self.pan, [(r - 0.1, y - 0.25), (r + 0.75, y - 0.2), (r + 0.75, y + 0.05), (r * 0.5, y + r * 0.2), (0.05, y + r * 0.4)], 24, at, angle=40)
            self.hooded(x, z, r, y - 1.9, 0.34, 1.05, 10)
            self.hooded(x, z, r, y - 5.4, 0.5, 1.5, 7, 0.3)
            for h in (3.0, 6.6, 7.0, 7.4):      # the brick courses the Romans laid between the stone
                if y - h > g + 5:
                    self.k.turned(self.brick, [(r, y - h - 0.09), (r + 0.07, y - h - 0.09), (r + 0.07, y - h + 0.09), (r, y - h + 0.09)], 20, at, angle=30)
        if y - g > 9:
            self.loops(x, z, r + 0.06, y - (6.2 if kind != "roman" else 9.4), 5, turn=0.5)
        if y - g > 15:
            self.loops(x, z, r + 0.12, y - 11.5, 5, turn=1.1)
        return x, z, r, y

    def square_tower(self, x, z, turn, w, l, y, m=None, turrets=0.0, through=None):
        """A square one, toothed all round, a round turret on each corner if it has them; through: a gateway under it, how wide."""
        k, m, (ox, oz) = self.k, m or self.stone, self.o
        c, s = math.cos(turn), math.sin(turn)
        put = lambda a, b: (x - ox + a * c - b * s, z - oz + a * s + b * c)  # noqa: E731
        for a, b, half in ((1, 0, l / 2), (0, 1, w / 2), (-1, 0, l / 2), (0, -1, w / 2)):
            q = put(a * w / 2, b * l / 2)
            F = facing(q[0], q[1], a * c - b * s, a * s + b * c)
            g = ground(q[0] + ox + F.n[0], q[1] + oz + F.n[1])
            if through and b:
                self.k.arch(m, F, -half, half, g - 3.5, y, 0, through, g + 3.0, g - 3.5, l, 8, None, None, inside=self.worn, rise=1.15)
            else:
                k.grid(m, [[F(mix(-half, half, i / 3), h, e) for i in range(4)] for h, e in ((g - 3.5, 0.5), (g + 2, 0.15), (mix(g, y, 0.55), 0), (y, 0))], False, 20)
            k.cornice(self.pale, F, -half - 0.2, half + 0.2, [(0, y - 0.5), (0.22, y - 0.3), (0.22, y), (0, y + 0.1)], False)
            k.box(m, (2 * half, 1.0, 0.55), (0, y, -0.27), F)
            n = max(2, round(2 * half / 3.0))
            for i in range(n):
                k.box(m, (2 * half / n * 0.62, 1.0, 0.55), (-half + 2 * half * (i + 0.5) / n, y + 0.95, -0.27), F)
            for e in (-half * 0.5, half * 0.5):
                if y - g > 9:
                    k.box(self.dark, (0.2, 1.7, 0.12), (e, y - 4.6, 0), F)
        k.poly(self.walk, *[(q[0], y + 0.05, q[1]) for q in (put(-w / 2, -l / 2), put(w / 2, -l / 2), put(w / 2, l / 2), put(-w / 2, l / 2))])
        if turrets:
            for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
                q = put(a * w / 2, b * l / 2)
                k.turned(m, [(0.2, y - 9), (turrets, y - 7), (turrets, y + 2.6), (turrets - 0.45, y + 2.6), (turrets - 0.45, y + 1.6), (0.05, y + 1.6)], 12, (q[0], 0, q[1]), angle=40)
                for i in range(6):
                    k.box(m, (turrets * 0.6, 0.85, 0.42), (0, y + 2.55, -0.21), around(TAU * i / 6, turrets, 0, q[0], q[1]))

    def lancet(self, F, s, y, w, h, m=None, light=2):
        """A pointed window, a pair of lights in it, its stone frame round it."""
        k = self.k
        rise = [(0, 0), (0.12, 0.42), (0.34, 0.8), (0.64, 1.14), (1, 1.42)]
        head = lambda q, e: [F(s + e, y, q)] + [F(s + e * (1 - t), y + h - w * 1.2 + w * u, q) for t, u in rise]  # noqa: E731
        left, right = head(0.05, -w - 0.22), head(0.05, w + 0.22)
        k.poly(self.pale, *right, *left[::-1][1:])
        left, right = head(0.09, -w), head(0.09, w)
        k.poly(self.pane, *right, *left[::-1][1:])
        if light == 2:
            k.box(self.pale, (0.13, h - w * 0.4, 0.12), (s, y, 0.1), F)


# -------------------------------------------------------------------------------- the walls of the Cité
def narbonnaise(w):
    """The Narbonne gate: two towers with beaks to the country, a gateway between, three tiled roofs."""
    k = w.k
    north = [(121.1, -48.2), (124.6, -47.4), (127.8, -45.4), (130.4, -42.4), (131.8, -39.0), (132.5, -35.7), (129.2, -33.4), (126.4, -32.2), (123.6, -32.1), (114.4, -33.6), (116.7, -36.9)]
    south = [(123.0, -27.4), (125.2, -25.2), (126.5, -22.4), (126.9, -18.9), (124.6, -16.6), (121.5, -15.5), (118.5, -15.0), (115, -15.5), (108.5, -17.7), (112.6, -29.0)]
    g = 45.6
    eave = g + 21.5
    for ring, peak, tall in ((north, (122.8, -40.2), 12.5), (south, (118.2, -21.8), 12.0)):
        low = [ground(*p) for p in ring]
        out = inward(ring, -0.7)
        rows = [[(p[0], q - 3.5, p[1]) for p, q in zip(out, low)], [(p[0], q + 3, p[1]) for p, q in zip(inward(ring, -0.3), low)]]
        rows += [[(p[0], h, p[1]) for p in ring] for h in (g + 7, g + 13, eave)]
        k.grid(w.stone, rows, True, 42)
        k.grid(w.pale, [[(p[0], eave - 0.7, p[1]) for p in ring], [(p[0], eave - 0.45, p[1]) for p in inward(ring, -0.25)], [(p[0], eave - 0.1, p[1]) for p in inward(ring, -0.3)]], True, 30)
        # The roof: from its eaves drawn in to a point, the slope easing out at its foot.
        x, z = peak
        lap = inward(ring, -0.75)
        k.grid(w.tile, [[(mix(p[0], x, t), eave - 0.15 + tall * h, mix(p[1], z, t)) for p in lap] for t, h in ((0, 0), (0.24, 0.2), (0.62, 0.58), (0.985, 1.0))], True, 40)
        k.pipe(w.iron, [(x, eave + tall - 0.4, z), (x, eave + tall + 2.6, z)], 0.08, 4)
        k.ball(w.iron, 0.24, (x, eave + tall + 0.6, z), segs=6, rings=4)
        k.box(w.iron, (1.0, 0.55, 0.05), (x + 0.5, eave + tall + 1.8, z))
        for F, half in edges(ring):
            if half < 0.9:
                continue
            q = F(0, 0, 0)
            back = F.n[0] < -0.5
            gate = -34.5 < q[2] < -26 and q[0] < 124
            if gate and not back:
                continue
            k.box(w.dark, (0.62, 1.25, 0.12), (0, eave - 2.7, 0.02), F)
            k.box(w.dark, (0.2, 1.8, 0.12), (0, g + 12.2, 0.02), F)
            if half > 1.3:
                k.box(w.dark, (0.2, 1.8, 0.12), (half * 0.45, g + 6.4, 0.06), F)
        # A chimney on its back slope.
        k.box(w.stone, (1.0, 4.6, 1.0), (x - 4.4, eave + 2.6, z + 1.5))
        k.box(w.pale, (1.25, 0.3, 1.25), (x - 4.4, eave + 7.1, z + 1.5))
    # Between them: the gateway, the Virgin's niche over it, the third small roof.
    a, b = (123.6, -32.1), (123.0, -27.4)
    F = facing((a[0] + b[0]) / 2 - 0.5, (a[1] + b[1]) / 2, 0.985, 0.13)
    half = math.dist(a, b) / 2 + 0.3
    k.arch(w.stone, F, -half, half, g - 3.5, eave, 0, 1.95, g + 3.9, g - 3.5, 1.6, 10, (0.45, 0.14), None, inside=w.pale, rise=1.35)
    k.box(w.dark, (0.62, 1.25, 0.12), (0, eave - 2.7, 0.02), F)
    for s in (-1.15, 1.15):
        k.box(w.dark, (0.35, 1.0, 0.12), (s, g + 17, 0.02), F)
    w.lancet(F, 0, g + 12.2, 0.55, 2.2)
    k.box(w.pale, (2.0, 0.35, 0.8), (0, g + 7.5, 0.3), F)      # her niche
    k.poly(w.dark, F(-0.75, g + 7.85, 0.06), F(0.75, g + 7.85, 0.06), F(0.75, g + 9.9, 0.06), F(0, g + 11.0, 0.06), F(-0.75, g + 9.9, 0.06))
    for s in (-0.9, 0.9):
        k.pipe(w.pale, [F(s, g + 7.8, 0.2), F(s, g + 10, 0.2), F(0, g + 11.5, 0.2)], 0.14, 5)
    q = F(0, 0, 0.35)
    k.turned(w.pale, [(0.4, g + 7.85), (0.42, g + 8.4), (0.27, g + 9.0), (0.31, g + 9.35), (0.13, g + 9.5), (0.18, g + 9.72), (0.02, g + 9.95)], 8, (q[0], 0, q[2]), angle=55)
    B = facing(113.6, -31.3, -0.97, 0.22)      # its back, on the town
    k.arch(w.stone, B, -2.9, 2.9, g - 3.5, eave, 0, 2.0, g + 4.4, g - 3.5, 1.4, 10, (0.4, 0.14), None, inside=w.pale, rise=1.3)
    k.grid(w.stone, [[(x, g + 7.4, -34), (x, g + 7.4, -26.5)] for x in (112.8, 118.5, 123.6)], False, 20)      # the vault over the way
    x, z = 118.4, -30.4
    lap = [(124.2, -33.2), (124.0, -26.6), (112.4, -28.0), (113.6, -34.6)]
    k.grid(w.tile, [[(mix(p[0], x, t), eave - 0.1 + 8.6 * h, mix(p[1], z, t)) for p in lap] for t, h in ((0, 0), (0.5, 0.45), (0.98, 1.0))], True, 30)
    k.pipe(w.iron, [(x, eave + 8.2, z), (x, eave + 10.4, z)], 0.07, 4)
    # The town's side: two storeys of tall pointed windows, small ones under the roof.
    for (p, q, n) in (((108.5, -17.7), (112.6, -29.0), 3), ((114.4, -33.6), (121.1, -48.2), 4)):
        dx, dz = q[0] - p[0], q[1] - p[1]
        long = math.hypot(dx, dz)
        G = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -abs(dz) / long, -abs(dx) / long * (1 if dx > 0 else -1) * 1.0)
        for i in range(n):
            s = (i - (n - 1) / 2) * long / n
            w.lancet(G, s, g + 11.2, 0.62, 3.6)
            k.box(w.dark, (0.5, 1.1, 0.12), (s, eave - 2.6, 0.02), G)


def treseau(w):
    """The Tréseau: the king's treasury, a horseshoe tower with a stepped gable and two square turrets on the town."""
    k = w.k
    x, z, r = TOWERS["treseau"]["round"]
    y = ground(x + r, z) + 21.5
    ring = [(x + r * math.cos(a), z + r * math.sin(a)) for a in (math.radians(mix(-99, 107, i / 18)) for i in range(19))] + [(131.1, -70.2), (127.7, -84.8), (133.2, -86.6)]
    low = [ground(*p) for p in ring]
    k.grid(w.stone, [[(p[0], q - 3.5, p[1]) for p, q in zip(inward(ring, -0.9), low)], [(p[0], q + 3, p[1]) for p, q in zip(inward(ring, -0.35), low)]] + [[(p[0], h, p[1]) for p in ring] for h in (y - 14, y - 7, y)], True, 42)
    k.grid(w.pale, [[(p[0], y - 0.55, p[1]) for p in ring], [(p[0], y - 0.3, p[1]) for p in inward(ring, -0.28)], [(p[0], y + 0.05, p[1]) for p in inward(ring, -0.28)], [(p[0], y + 0.1, p[1]) for p in ring]], True, 30)
    k.poly(w.walk, *[(p[0], y + 0.04, p[1]) for p in ring])
    for F, half in edges(ring):
        k.box(w.stone, (2 * half + 0.1, 1.0, 0.55), (0, y, -0.27), F)
    for i in range(12):
        a = math.radians(mix(-92, 100, (i + 0.5) / 12))
        F = around(a, r, 0, x, z)
        k.box(w.stone, (1.5, 1.05, 0.55), (0, y + 0.95, -0.27), F)
        if i % 3 == 1:
            k.box(w.dark, (0.2, 1.8, 0.12), (0, y - 5.5, 0.02), F)
            k.box(w.dark, (0.2, 1.8, 0.12), (0, y - 12.5, 0.02), F)
        if i % 4 == 2:
            k.box(w.dark, (0.6, 1.1, 0.12), (0, y - 3.4, 0.02), F)
    # The roof: half a cone to the country, a ridge back to the stepped gable on the town.
    gx, gz, nx, nz = 129.9, -77.6, -0.974, 0.226
    G = facing(gx, gz, nx, nz)
    top, inr = y + 8.6, r - 1.5
    ridge = [(x - 1.5, top, z + 0.3), (gx + 0.5, top, gz)]
    rim = [(x + inr * math.cos(math.radians(a)), y + 0.7, z + inr * math.sin(math.radians(a))) for a in range(-100, 105, 12)]
    k.grid(w.tile, [rim, [tuple(mix(p[i], ridge[0][i], 0.98) for i in range(3)) for p in rim]], False, 40)
    k.poly(w.tile, rim[0], ridge[0], ridge[1], (gx + 0.8, y + 0.7, gz - 6.0))
    k.poly(w.tile, rim[-1], ridge[0], ridge[1], (gx - 0.2 + 1.8, y + 0.7, gz + 6.2))
    k.pipe(w.iron, [(ridge[0][0], top - 0.2, ridge[0][2]), (ridge[0][0], top + 2.2, ridge[0][2])], 0.07, 4)
    for i in range(6):
        half = 6.4 - i * 1.12
        k.box(w.stone, (2 * half, 1.7, 0.7), (0, y + i * 1.62, -0.4), G)
        for e in (-1, 1):
            k.box(w.pale, (1.2, 0.16, 0.85), (e * (half - 0.55), y + i * 1.62 + 1.7, -0.4), G)
    for e, high in ((-1, 12.6), (1, 8.4)):
        q = G(e * 6.9, 0, -0.9)
        k.box(w.stone, (2.6, high + 5, 2.6), (e * 6.9, y - 5, -0.9), G)
        for a in range(4):
            H = around(math.atan2(nz, nx) + a * TAU / 4, 1.32, 0, q[0], q[2])
            for s in (-0.85, 0.85):
                k.box(w.stone, (0.8, 0.95, 0.4), (s, y + high, -0.2), H)
            k.box(w.dark, (0.2, 1.4, 0.1), (0, y + high - 3.2, 0.0), H)
    for s in (-3.2, 0, 3.2):
        w.lancet(G, s, y - 6.2, 0.6, 3.0)
        w.lancet(G, s, y - 12.6, 0.6, 3.0)


def barbican(w):
    """The outwork before the Narbonne gate: a low half round with teeth, its own gatehouse on the bridge."""
    k = w.k
    w.rampart([(143.6, -36.0)] + [(145.4, -35.0), (148.4, -32.0), (149.6, -28.2), (149.5, -24.4), (147.4, -21.0), (144.6, -18.6)], 7.6, 4.6, 1.5, w.worn, 2.6, 2)
    # The gatehouse: an arch a car drives through, a pair of tall open arches on its side.
    F = facing(140.7, -12.9, 0.55, 0.835)
    g = ground(140, -14) + 0.3
    y, deep = g + 9.4, 5.4
    for d, turn in ((0.0, 1), (-deep, -1)):
        G = F if turn > 0 else facing(F(0, 0, -deep)[0], F(0, 0, -deep)[2], -F.n[0], -F.n[1])
        k.arch(w.worn, G, -5.2, 5.2, g - 4, y, 0, 2.55, g + 3.1, g - 4, deep / 2, 10, (0.5, 0.12), None, inside=w.pale, rise=1.3)
        k.box(w.worn, (10.4, 1.0, 0.55), (0, y, -0.27), G)
        for s in spread(-5.2, 5.2, 2.9):
            k.box(w.worn, (1.7, 1.0, 0.55), (s, y + 0.95, -0.27), G)
        for s in (-3.9, 3.9):
            k.box(w.dark, (0.22, 1.9, 0.12), (s, g + 3.4, 0.02), G)
        k.box(w.pale, (10.7, 0.28, 0.5), (0, y - 0.25, 0.0), G)
    for e in (-1, 1):
        p = F(e * 5.2, 0, -deep / 2)
        H = facing(p[0], p[2], F.t[0] * e, F.t[1] * e)
        k.grid(w.worn, [[H(s, h, 0) for s in (-deep / 2, 0, deep / 2)] for h in (g - 4, g + 4, y)], False, 20)
        k.box(w.worn, (deep, 1.0, 0.55), (0, y, -0.27), H)
        for s in (-1.4, 1.4):
            k.box(w.worn, (1.5, 1.0, 0.55), (s, y + 0.95, -0.27), H)
            w.lancet(H, s * 0.95, g + 0.4, 0.85, 5.6, light=1)
    k.poly(w.walk, *[F(s, y + 0.05, d) for s, d in ((-5.2, 0), (5.2, 0), (5.2, -deep), (-5.2, -deep))])
    # The bridge's parapets.
    for e in (-1, 1):
        k.box(w.worn, (0.6, 4.6, 11), (e * 3.9, g - 3.6, 5.6), F)
        k.box(w.pale, (0.85, 0.2, 11.2), (e * 3.9, g + 1.0, 5.6), F)


def cite():
    """The whole double ring."""
    w = Works()
    k = w.k
    for run in INNER:
        w.rampart(run, 10.8, 5.0, 2.6, w.stone)
    # The inner towers. North: the Romans' horseshoes under flat tiles. East: slate cones. South: tall, toothed.
    for name in ("charpenterie", "avar", "vieulas"):
        w.round_tower(name, "roman", 5.2)
    for name, turn in (("samson", math.radians(26)), ("marquiere", math.radians(24)), ("connetable", math.radians(62))):
        x, z, r = TOWERS[name]["round"]
        s = min(r, 4.7) * 1.45
        y = w.level(x, z)
        c, n = math.cos(turn), math.sin(turn)
        ring = [(x + a * c * s / 2 - b * n * s / 2, z + a * n * s / 2 + b * c * s / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        g = [ground(*p) for p in ring]
        k.grid(w.worn, [[(p[0], q - 3.5, p[1]) for p, q in zip(inward(ring, -0.5), g)], [(p[0], y - 5.5, p[1]) for p in inward(ring, -0.2)], [(p[0], y - 4.9, p[1]) for p in ring]], True, 20)
        k.poly(w.walk, *[(p[0], y - 4.9, p[1]) for p in ring])
        TOWERS[name]["round"] = [x, z, s * 0.47]
        w.round_tower(name, "roman", 5.2)
    for name in ("trauquet", "st-laurent", "davejan"):
        w.round_tower(name, "cone", 4.4, tall=7.4)
    x, z, r, y = w.round_tower("balthazar", "cone", 5.6, tall=8.8)
    q = (x - 4.4, z - 2.2)      # the watch turret at its shoulder
    F = around(-0.3, 0, 0, *q)
    k.box(w.stone, (2.8, y + 8.2 - ground(*q) + 3, 2.8), (0, ground(*q) - 3, 0), F)
    for a in range(4):
        H = around(-0.3 + a * TAU / 4, 1.42, 0, *q)
        for s in (-0.95, 0.95):
            k.box(w.stone, (0.85, 1.0, 0.4), (s, y + 8.1, -0.2), H)
    for name, kind, rise in (("plo", "open", 3.6), ("castera", "open", 4.0), ("prisons", "cone", 5.2), ("st-martin", "open", 7.0), ("mipadre", "open", 6.4), ("cahuzac", "open", 4.2), ("inquisition", "cone", 5.0), ("wisigoth", "roman", 3.6)):
        w.round_tower(name, kind, rise)
    w.round_tower("moulin", "cone", 5.4, roof=w.tile, tall=7.6)
    # The Justice: big, slender, a stair turret with a spire of its own.
    x, z, r = TOWERS["justice"]["round"]
    TOWERS["justice"]["round"] = [x, z, 4.6]
    x, z, r, y = w.round_tower("justice", "cone", 9.0, tall=9.4)
    k.turned(w.stone, [(0.3, y - 6), (1.5, y - 4.2), (1.5, y + 1.6)], 12, (x + 4.2, 0, z + 2.6), angle=40)
    w.spire(w.slate, x + 4.2, z + 2.6, 1.5, y + 1.7, 5.6, 0.3, 12)
    # Saint-Nazaire's: square, a turret on each corner, its gate below; the Bishop's, across both walls.
    w.square_tower(-78.5, 202.6, math.radians(-14), 11, 10.4, w.level(-78.5, 203) + 9.5, turrets=1.25)
    w.square_tower(-161.5, 111.5, math.radians(26), 9.6, 9.6, max(w.level(-161.5, 111.5) + 4.5, ground(-161.5, 111.5) + 14.5), w.stone, 1.2)

    # The outer ring: lower, plainer, its walk hardly over the ground behind it.
    w.tops = []
    for run in OUTER:
        w.rampart(run, 8.2, 1.4, 1.9, w.worn, 5.4, 3)
    barbican(w)
    x, z, r = TOWERS["notre-dame"]["round"]
    w.rampart(arc(x, z, r - 0.9, 172, 405, 14), 8.6, 5.0, 1.7, w.worn, 2.6, 2)
    x, z, r = TOWERS["cremade"]["round"]
    w.rampart(arc(x, z, r + 0.6, 0, 180, 12), 8.4, 5.0, 1.7, w.worn, 2.6, 2)
    for name, kind, rise in (("porte-rouge", "open", 2.2), ("glaciere", "open", 1.8), ("mouretis", "open", 2.4), ("benazet", "open", 2.6), ("pouleto", "open", 2.4), ("cautieres", "open", 2.6), ("ourliac", "open", 2.2), ("brulas", "open", 3.4), ("grand-canizou", "open", 2.6), ("petit-canizou", "open", 2.8)):
        w.round_tower(name, kind, rise, w.worn)
    w.round_tower("berard", "cone", 3.6, w.worn, tall=9.6)
    w.round_tower("peyre", "cone", 3.8, w.worn, tall=10.4)
    x, z, r = TOWERS["vade"]["round"]      # the Vade: a keep of its own, five floors
    w.round_tower("vade", "open", max(2, ground(x, z) + 23 - w.level(x, z)), w.stone)
    for i, (y, n) in enumerate(((9.5, 6), (15, 6))):
        w.windows(x, z, r + 0.02, ground(x, z) + y, n, 0.6, 1.2, 0.4 + i)

    # The walled way down to the river gate, west of the castle.
    for run in ([(-143.8, -103), (-133.8, -116.3), (-92, -105)], [(-100.5, -53), (-102.5, -65), (-100.5, -98.3), (-130.5, -104.5), (-140.5, -97)], [(-93, -78), (-92, -97.5), (-90, -112.5), (-76.3, -112)]):
        w.rampart(run, 5.6, 4.4, 1.3, w.worn, 5.2, 2)
    treseau(w)
    narbonnaise(w)
    return k.node("carcassonne", 7.0, 0.5, 10, broad=True)


# ------------------------------------------------------------------------------------ the count's castle
def castle():
    """The Château Comtal: five round towers and a twin gate on its east front, wooden galleries hung out over the wall,
    its ranges and the tall Pinte tower on the west, a half-round outwork before it."""
    ox, oz = -55.0, -65.0
    w = Works(ox, oz)
    k = w.k
    window = mat("cc_glass", 0x2C343C, 0.3, 0.25)
    for run in ([(-79.6, -107), (-56.6, -106.5), (-35.5, -102.5)], [(-37.3, -100.5), (-41.5, -76.5), (-46.2, -57)], [(-49.5, -41.5), (-55.5, -24)], [(-56, -24.5), (-90, -30.5)]):
        w.rampart(run, 11.0, 9.0, 2.2, w.stone, 5.0)
    for name, rise, tall in (("major", 6.4, 8.4), ("degre", 3.6, 7.0), ("chapelle", 4.6, 7.4), ("poudre", 5.0, 6.8), ("st-paul", 6.4, 8.4)):
        w.round_tower(name, "cone", rise, tall=tall)
    # The Casernes tower wears its gallery of timber: a wider drum on struts under the slates.
    x, z, r = TOWERS["casernes"]["round"]
    y = w.level(x, z) + 4.2
    w.body(w.stone, x, z, r, y, 20)
    w.loops(x, z, r + 0.05, y - 5, 5)
    at = (x - ox, 0, z - oz)
    k.turned(w.wood, [(r, y - 1.4), (r + 1.15, y - 0.2), (r + 1.2, y + 1.9), (r + 1.5, y + 2.0)], 12, at, angle=25)
    for i in range(12):
        F = around(TAU * (i + 0.5) / 12, (r + 1.2) * math.cos(math.pi / 12) + 0.02, 0, at[0], at[2])
        k.box(w.dark, (0.8, 0.3, 0.08), (0, y + 1.25, 0.02), F)
        k.box(w.iron, (0.1, 2.1, 0.1), (-1.25, y - 0.2, 0.03), F)
    w.spire(w.slate, x, z, r + 1.2, y + 2.1, 8.0, 0.4, 12)

    def gallery(a, b):
        """Hoardings: planks on beams along the wall's head, a slot to shoot from, a pent roof."""
        long = math.dist(a, b)
        nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
        F = facing((a[0] + b[0]) / 2 - ox, (a[1] + b[1]) / 2 - oz, nx, nz)
        y = max(w.level(*a), w.level(*b)) + 0.7
        k.box(w.wood, (long, 2.3, 3.0), (0, y, 0.9), F)
        k.box(w.dark, (long - 0.5, 0.3, 0.1), (0, y + 1.45, 2.4), F)
        k.add(w.wood, [F(e * long / 2, h, d) for e in (-1, 1) for h, d in ((y + 2.2, 2.8), (y + 3.3, 0.6), (y + 2.2, -1.2))], [(0, 3, 4, 1), (1, 4, 5, 2), (0, 1, 2), (3, 5, 4), (0, 2, 5, 3)], 20)
        for s in spread(-long / 2 + 0.4, long / 2 - 0.4, 1.9):
            k.box(w.iron, (0.14, 2.3, 0.1), (s, y, 2.42), F)
            k.pipe(w.wood, [F(s, y - 1.3, 1.1), F(s, y, 2.2)], 0.13, 4)

    gallery((-38, -99.7), (-41.1, -80.2))
    gallery((-42.3, -72.8), (-45.2, -60))

    # The gate: twin towers, a body between them under a cone of its own.
    axis = (0.961, 0.276)
    g = 45.0
    for x, z in ((-46.8, -53.7), (-49.2, -44.7)):
        TOWERS["gate"] = {"round": [x, z, 3.7]}
        w.tops.append((x, z, g + 12.5))
        w.round_tower("gate", "cone", 5.0, tall=7.6)
    F = facing(-46.2 - ox, -48.8 - oz, *axis)
    k.arch(w.stone, F, -2.2, 2.2, g - 3, g + 17.6, 0, 1.45, g + 2.9, g - 3, 0.9, 10, (0.4, 0.14), w.dark, inside=w.pale, rise=1.3)
    k.box(w.pale, (2.6, 0.3, 0.7), (0, g + 6.8, 0.2), F)
    for s in (-0.95, 0.95):
        k.box(w.dark, (0.6, 1.1, 0.12), (s, g + 15.4, 0.02), F)
    w.lancet(F, 0, g + 9.6, 0.5, 2.0)
    c = F(0, 0, -2.6)
    k.turned(w.slate, [(2.9, g + 17.4), (3.0, g + 17.6), (1.6, g + 19.8), (0.08, g + 23.6)], 8, (c[0], 0, c[2]), angle=30)
    k.pipe(w.iron, [(c[0], g + 23.3, c[2]), (c[0], g + 25, c[2])], 0.06, 4)

    def house(x, z, turn, long, wide, eave, ridge, roof, rows, hip=0.0, foot=4.0, every=3.6, light=0.45):
        """A range: its walls, rows of windows ( height, how tall ), a pitched roof ( hip: its ends drawn in )."""
        c, s = math.cos(turn), math.sin(turn)
        put = lambda a, y, b: (x - ox + a * c - b * s, y, z - oz + a * s + b * c)  # noqa: E731
        L, W = long / 2, wide / 2
        for a, b, far, half in ((1, 0, L, W), (-1, 0, L, W), (0, 1, W, L), (0, -1, W, L)):
            q = put(a * far, 0, b * far)
            G = facing(q[0], q[2], a * c - b * s, a * s + b * c)
            low = min(ground(q[0] + ox + G.t[0] * e, q[2] + oz + G.t[1] * e) for e in (-half, 0, half))
            n = max(1, round(half / 3.5))
            k.grid(w.stone, [[G(mix(-half, half, i / n), h, 0) for i in range(n + 1)] for h in (low - foot, mix(low, eave, 0.5), eave)], False, 20)
            k.cornice(w.pale, G, -half - 0.1, half + 0.1, [(0, eave - 0.45), (0.2, eave - 0.3), (0.2, eave), (0, eave)], False)
            m = max(1, round(2 * half / every))
            for y, high in rows:
                if y > low + 1.5:
                    for i in range(m):
                        e = -half + 2 * half * (i + 0.5) / m
                        k.box(window, (2 * light, high, 0.1), (e, y, 0.02), G)
                        k.box(w.pale, (2 * light + 0.35, 0.2, 0.22), (e, y - 0.2, 0.05), G)
            if not hip and a:
                k.poly(w.stone, G(-half, eave, 0), G(half, eave, 0), G(0, ridge, 0))
        o, t = 0.5, 0.5 * (ridge - eave) / W
        e = L - hip * W
        v = [put(-L - (o if hip else 0.25), eave - t, -W - o), put(L + (o if hip else 0.25), eave - t, -W - o), put(L + (o if hip else 0.25), eave - t, W + o), put(-L - (o if hip else 0.25), eave - t, W + o), put(-e - (0 if hip else 0.25), ridge, 0), put(e + (0 if hip else 0.25), ridge, 0)]
        k.add(roof, v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], 20)
        return put

    house(-79.8, -76.6, math.radians(101), 47, 12, 57.5, 61.5, w.pan, [(43.5, 1.6), (47.8, 1.8), (53.4, 1.5)])
    house(-70.5, -43.4, math.radians(12.3), 33, 10, 58.0, 62.5, w.slate, [(47.5, 1.6), (51.0, 1.6), (55.4, 1.3)], every=2.7)
    house(-84.8, -57.6, math.radians(12.3), 11.5, 11.5, 60.0, 69.5, w.slate, [(48.5, 2.0), (54.5, 1.8)], hip=0.8)
    put = house(-101.2, -58, math.radians(100), 11.2, 8.0, 46.0, 50.5, w.slate, [(41.5, 1.5)], hip=1.0)
    q = put(5.62, 0, 0)
    G = facing(q[0], q[2], math.cos(math.radians(100)), math.sin(math.radians(100)))
    k.poly(w.dark, G(-1.7, 30.5, 0.06), G(1.7, 30.5, 0.06), *[G(1.7 * math.cos(math.pi * i / 8), 35.5 + 2.2 * math.sin(math.pi * i / 8), 0.06) for i in range(9)])
    # The stepped gable on the west end of the south range, beside the Pinte.
    G = facing(-87.6 - ox, -47.6 - oz, -0.977, -0.213)
    k.box(w.stone, (11, 30, 1.0), (0, 30, -0.4), G)
    for i in range(6):
        k.box(w.stone, (11 - i * 1.8, 1.7, 0.9), (0, 60 + i * 1.65, -0.4), G)
        for e in (-1, 1):
            k.box(w.pale, (1.0, 0.16, 1.1), (e * (5.0 - i * 0.9), 61.7 + i * 1.65, -0.4), G)
    for s, y in ((-2.4, 55), (0.6, 55), (-0.9, 61), (-2.4, 49.5), (0.6, 49.5)):
        k.box(window, (0.7, 1.5, 0.1), (s, y, 0.12), G)
    # The Pinte: the watch tower, square and bare, the tallest thing on the hill.
    x, z, top = -92.0, -37.4, 71.0
    for a in range(4):
        H = around(math.radians(12.3) + a * TAU / 4, 2.75, 0, x - ox, z - oz)
        k.grid(w.stone, [[H(-2.75, h, 0), H(2.75, h, 0)] for h in (30, 40, 50, 60, top)], False, 20)
        for s in (-2.1, 0, 2.1):
            k.box(w.stone, (1.25, 1.1, 0.5), (s, top + 0.8, -0.25), H)
        k.box(w.stone, (5.5, 0.85, 0.5), (0, top, -0.25), H)
        for y in (47, 55, 63):
            k.box(w.dark, (0.5, 1.2, 0.1), (0.5, y, 0.02), H)
        for s in (-1.8, -0.9, 0, 0.9, 1.8):
            k.box(w.dark, (0.3, 0.3, 0.1), (s, top - 1.6, 0.02), H)
    k.poly(w.walk, *[around(math.radians(12.3) + math.pi / 4 + a * TAU / 4, 3.8, 0, x - ox, z - oz)(0, top + 0.05, 0) for a in range(4)])

    # The outwork: a half ring on the square, its gate in the middle, and the low walls of the bridge over the ditch.
    cx, cz, R = -18.2, -40.0, 22.6
    w.tops = []
    for a0, a1 in ((-76, -10), (8, 92)):
        w.rampart(arc(cx, cz, R, a0, a1, 6), 4.6, 4.0, 1.5, w.worn, 2.9, 3)
    H = around(math.radians(-1), R + 0.9, 0, cx - ox, cz - oz)
    g2 = ground(cx + R, cz)
    for d, turn in ((0, 1), (-3.4, -1)):
        q = H(0, 0, d)
        G = facing(q[0], q[2], H.n[0] * turn, H.n[1] * turn)
        k.arch(w.worn, G, -4.0, 4.0, g2 - 3, g2 + 7.4, 0, 2.3, g2 + 3.0, g2 - 3, 1.7, 10, (0.4, 0.12), None, inside=w.pale, rise=1.1)
        for s in spread(-4, 4, 2.6):
            k.box(w.worn, (1.5, 1.0, 0.5), (s, g2 + 8.2, -0.25), G)
        k.box(w.worn, (8, 0.85, 0.5), (0, g2 + 7.4, -0.25), G)
    for e in (-1, 1):
        q = H(e * 4.0, 0, -1.7)
        k.box(w.worn, (0.3, 10.4, 3.4), (e * 3.85, g2 - 3, -1.7), H)
        a, b = (-20.5, -44.6 + e * 2.8), (-43.0, -49.0 + e * 2.8)
        rows = [[], [], [], []]
        for i in range(9):
            px, pz = mix(a[0], b[0], i / 8), mix(a[1], b[1], i / 8)
            y = ground(px, pz)
            for r, (d, h) in zip(rows, ((-0.25, y - 1.5), (-0.25, y + 0.85), (0.25, y + 0.85), (0.25, y - 1.5))):
                r.append((px - ox, h, pz - oz + d))
        k.grid(w.worn, rows, False, 20)
    k.poly(w.walk, *[H(s, g2 + 7.45, d) for s, d in ((-4, 0), (4, 0), (4, -3.4), (-4, -3.4))])
    return k.node("chateau-comtal", 7.0, 0.5, 11, broad=True)


# ------------------------------------------------------------------------------------ Saint-Nazaire
def basilica():
    """The basilica of Saint-Nazaire and Saint-Celse: a plain Romanesque nave behind a toothed bell tower, a Gothic
    transept and choir that are nearly all glass, a stair turret with a crocketed spire."""
    ox, oz = -85.0, 150.0
    w = Works(ox, oz)
    k = w.k
    stone, pale, pane = mat("cc_stone", 0xCDB78E, 0.94), mat("cc_trim", 0xD9C7A2, 0.92), mat("cc_pane", 0x2E3542, 0.3, 0.25)
    red = mat("cc_door", 0x7A2A24, 0.8)
    g = 53.0
    H = g + 21.0
    at = lambda x, z, nx, nz: facing(x - ox, z - oz, nx, nz)  # noqa: E731

    def plain(F, half, y0, y1, m=stone):
        n = max(1, round(half / 2.5))
        k.grid(m, [[F(mix(-half, half, i / n), h, 0) for i in range(n + 1)] for h in (y0, mix(y0, y1, 0.33), mix(y0, y1, 0.67), y1)], False, 20)

    def rail(F, s0, s1, y, d=0.25):
        """An open parapet."""
        k.box(pale, (s1 - s0, 0.28, 0.4), ((s0 + s1) / 2, y, d), F)
        k.box(pale, (s1 - s0, 0.2, 0.35), ((s0 + s1) / 2, y + 1.05, d), F)
        for s in spread(s0, s1, 0.85):
            k.box(pale, (0.16, 0.85, 0.2), (s, y + 0.25, d), F)

    def buttress(F, s, y0, y1, deep, wide=1.0, tip=True):
        """Three steps out from the wall, a gablet and a flower on top, a gargoyle under it."""
        k.box(stone, (wide, (y1 - y0) * 0.42, deep), (s, y0, deep / 2), F)
        k.box(stone, (wide * 0.92, (y1 - y0) * 0.36, deep * 0.74), (s, y0 + (y1 - y0) * 0.42, deep * 0.37), F)
        k.box(stone, (wide * 0.84, (y1 - y0) * 0.22, deep * 0.5), (s, y0 + (y1 - y0) * 0.78, deep * 0.25), F)
        for q, e in ((0.42, 1.0), (0.78, 0.74)):
            h = y0 + (y1 - y0) * q
            k.add(pale, [F(s + a * wide * 0.5, h, deep * e) for a in (-1, 1)] + [F(s + a * wide * 0.5, h + deep * 0.3, deep * (e - 0.25)) for a in (-1, 1)], [(0, 1, 3, 2)], 20)
        if tip:
            d, q = deep * 0.5, wide * 0.52
            k.add(pale, [F(s - q, y1, d), F(s + q, y1, d), F(s, y1 + 1.5, d), F(s - q, y1, 0), F(s + q, y1, 0), F(s, y1 + 1.5, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (3, 5, 4)], 20)
            k.pipe(pale, [F(s, y1 + 1.4, d * 0.8), F(s, y1 + 2.3, d * 0.8)], 0.11, 5)
            p = F(s, y1 + 2.35, d * 0.8)
            k.ball(pale, 0.27, tuple(p), (1, 0.7, 1), 6, 4)
            k.pipe(stone, [F(s, y1 - 0.7, d), F(s, y1 - 0.5, d + 0.7), F(s, y1 - 0.45, d + 1.5)], [0.2, 0.2, 0.13], 5)

    def tall(F, s, y, half, high, bars=3):
        """A Gothic window, bars and a ring in its head."""
        w.lancet(F, s, y, half, high, light=1)
        for i in range(1, bars):
            e = s - half + 2 * half * i / bars
            k.box(pale, (0.13, high - half * 1.35, 0.14), (e, y, 0.12), F)
        c = y + high - half * 0.72
        k.pipe(pale, [F(s + half * 0.42 * math.cos(TAU * i / 10), c + half * 0.42 * math.sin(TAU * i / 10), 0.14) for i in range(11)], 0.08, 4, caps=False)

    def rose(F, s, y, r):
        """A rose window: twelve petals round an eye, a ring of small ones outside them."""
        k.poly(pane, *[F(s + r * math.cos(TAU * i / 28), y + r * math.sin(TAU * i / 28), 0.06) for i in range(28)])
        ring = lambda cx, cy, q, n: [F(s + cx + q * math.cos(TAU * i / n), y + cy + q * math.sin(TAU * i / n), 0.16) for i in range(n + 1)]  # noqa: E731
        k.pipe(pale, ring(0, 0, r, 28), 0.3, 5, caps=False)
        k.pipe(pale, ring(0, 0, r * 0.62, 20), 0.09, 4, caps=False)
        k.pipe(pale, ring(0, 0, r * 0.18, 10), 0.12, 4, caps=False)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(pale, [F(s + r * q * math.cos(a), y + r * q * math.sin(a), 0.14) for q in (0.18, 0.96)], 0.09, 4, caps=False)
            k.pipe(pale, ring(r * 0.79 * math.cos(a + TAU / 24), r * 0.79 * math.sin(a + TAU / 24), r * 0.155, 8), 0.07, 4, caps=False)

    # The transept: a box of glass, x -98 to -71, z 133.5 to 162.5; a rose to the south and one to the north.
    x0, x1, z0, z1 = -98.2, -71.8, 134.0, 162.4
    mid = -92.2
    for F, sign in ((at((x0 + x1) / 2, z1, 0, 1), 1), (at((x0 + x1) / 2, z0, 0, -1), -1)):
        half = (x1 - x0) / 2
        along = lambda x: (x - (x0 + x1) / 2) * F.t[0]  # noqa: E731,B023
        plain(F, half, g - 4, H)
        k.cornice(pale, F, -half - 0.2, half + 0.2, [(0, H - 0.5), (0.35, H - 0.2), (0.35, H), (0, H + 0.1)], False)
        rail(F, -half, half, H)
        rose(F, along(mid), g + 13.4, 4.6)
        k.box(pale, (10.4, 0.35, 0.6), (along(mid), g + 8.0, 0.2), F)
        for i in range(7):
            w.lancet(F, along(mid) + (i - 3) * 1.35, g + 5.4 if sign > 0 else g + 2.4, 0.45, 2.2 if sign > 0 else 5.0, light=1)
        for x in (-86.8, -82.3, -77.8, -73.0):
            buttress(F, along(x), g - 4, H + 0.6, 1.9)
        for x in (-84.55, -80.05, -75.4):
            tall(F, along(x), g + 6.8 if sign > 0 else g + 3, 1.2, 12.6 if sign > 0 else 16.4)
    for (z, half) in (((z0 + 137.5) / 2, (137.5 - z0) / 2), ((158 + z1) / 2, (z1 - 158) / 2)):
        F = at(x0, z, -1, 0)
        plain(F, half, g - 4, H)
        rail(F, -half, half, H)
    F = at(x0, 147.8, -1, 0)
    plain(F, 10.4, g + 12, H)
    rail(F, -10.4, 10.4, H)
    for z, half in (((z0 + 141.5) / 2, 3.75), ((155.5 + z1) / 2, 3.45)):      # its east side, either hand of the choir
        F = at(x1, z, 1, 0)
        plain(F, half, g - 4, H)
        k.cornice(pale, F, -half, half, [(0, H - 0.5), (0.35, H - 0.2), (0.35, H), (0, H + 0.1)], False)
        rail(F, -half, half, H)
        tall(F, 0, g + 2.6, 1.35, 16.4)
        buttress(F, -half + 0.3 if F.t[1] * (z - 148) < 0 else half - 0.3, g - 4, H + 0.6, 1.9)
    # The choir: seven sides, tall windows between buttresses that come to a point.
    c = (-70.8, 148.5)
    apse = [(-71.8, 141.5), (-69.6, 141.5), (-66.9, 143.9), (-65.3, 146.6), (-65.3, 150.4), (-66.9, 153.1), (-69.6, 155.5), (-71.8, 155.5)]
    for i, (a, b) in enumerate(zip(apse, apse[1:])):
        long = math.dist(a, b)
        nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
        F = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
        plain(F, long / 2, g - 4, H)
        k.cornice(pale, F, -long / 2 - 0.15, long / 2 + 0.15, [(0, H - 0.5), (0.35, H - 0.2), (0.35, H), (0, H + 0.1)], False)
        rail(F, -long / 2, long / 2, H)
        if long > 2.5:
            tall(F, 0, g + 3.0, min(1.25, long / 2 - 0.55), 15.6, 2)
        if i:
            m = (a[0] - c[0], a[1] - c[1])
            q = math.hypot(*m)
            buttress(at(a[0] - m[0] / q * 0.2, a[1] - m[1] / q * 0.2, m[0] / q, m[1] / q), 0, g - 4, H + 0.6, 2.2, 0.9)
    k.poly(w.walk, *[(x - ox, H + 0.05, z - oz) for x, z in [(x0, z0), (x1, z0)] + apse + [(x1, z1), (x0, z1)]])
    for a, b, high in (((x0 + 1.5, 148), (-69.5, 148), 3.2),):      # low tiles behind the parapets
        k.add(w.pan, [(a[0] - ox, H + 0.2, z0 + 1.5 - oz), (x1 - 1 - ox, H + 0.2, z0 + 1.5 - oz), (x1 - 1 - ox, H + 0.2, z1 - 1.5 - oz), (a[0] - ox, H + 0.2, z1 - 1.5 - oz), (-85 - ox, H + high, z0 + 7 - oz), (-85 - ox, H + high, z1 - 7 - oz)],
              [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], 20)
    # The stair turret at the south-west corner, eight sides, an open belfry and a crocketed spire.
    tx, tz = x0 - ox + 0.2, z1 - oz + 0.2
    turn = TAU / 16
    k.turned(stone, [(2.6, g - 4), (2.6, g + 9), (2.15, g + 9.8), (2.15, H + 1.2)], 8, (tx, 0, tz), turn=turn, angle=25)
    k.turned(pale, [(2.15, H + 1.2), (2.5, H + 1.5), (2.5, H + 1.9), (2.0, H + 2.0)], 8, (tx, 0, tz), turn=turn, angle=25)
    k.turned(stone, [(2.0, H + 2.0), (2.0, H + 6.0)], 8, (tx, 0, tz), turn=turn, angle=25)
    k.turned(pale, [(2.0, H + 5.8), (2.45, H + 6.1), (2.45, H + 6.5), (1.75, H + 6.6)], 8, (tx, 0, tz), turn=turn, angle=25)
    k.turned(pale, [(1.75, H + 6.5), (0.12, H + 15.6)], 8, (tx, 0, tz), turn=turn, angle=25)
    for i in range(8):
        F = around(TAU * i / 8, 2.0 * math.cos(math.pi / 8), 0, tx, tz)
        w.lancet(F, 0, H + 2.4, 0.42, 3.0, light=1)
        k.add(pale, [F(-0.75, H + 6.4, 0.1), F(0.75, H + 6.4, 0.1), F(0, H + 8.6, 0.1), F(0, H + 8.0, -0.7)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 20)
        k.poly(w.dark, F(-0.36, H + 6.6, 0.13), F(0.36, H + 6.6, 0.13), F(0, H + 7.9, 0.13))
        a = TAU * i / 8 + turn
        for j in range(5):      # crockets up its ribs
            t = 0.2 + j * 0.16
            q = mix(1.75, 0.12, t) + 0.1
            k.ball(pale, 0.19, (tx + math.cos(a) * q, H + 6.5 + 9.1 * t, tz + math.sin(a) * q), (1, 0.8, 1), 5, 4)
        if i % 2:
            k.pipe(stone, [(tx + math.cos(a) * 2.2, H + 6.2, tz + math.sin(a) * 2.2), (tx + math.cos(a) * 3.3, H + 6.5, tz + math.sin(a) * 3.3)], [0.18, 0.1], 5)
        if i in (1, 5):
            k.box(w.dark, (0.3, 1.5, 0.1), (0, g + 13, 0.18), F)
    k.pipe(pale, [(tx, H + 15.4, tz), (tx, H + 17.2, tz)], 0.1, 4)
    k.box(pale, (0.9, 0.18, 0.18), (tx, H + 16.4, tz))
    k.ball(pale, 0.26, (tx, H + 15.6, tz), segs=6, rings=4)

    # The nave: three aisles under one low roof of tiles, small round-headed windows.
    for z, n in ((157.0, 1), (138.2, -1)):
        F = at(-108.5, z, 0, n)
        plain(F, 10.4, g - 4, g + 10.5)
        k.cornice(pale, F, -10.4, 10.4, [(0, g + 10.0), (0.4, g + 10.3), (0.4, g + 10.6), (0, g + 10.6)], False)
        for s in (-7, 0, 7):
            k.poly(pane, F(s - 0.45, g + 5, 0.06), F(s + 0.45, g + 5, 0.06), *[F(s + 0.45 * math.cos(math.pi * i / 6), g + 7.4 + 0.45 * math.sin(math.pi * i / 6), 0.06) for i in range(7)])
        for s in (-10, -3.5, 3.5):
            k.box(stone, (1.2, 13, 1.1), (s, g - 4, 0.5), F)
    k.add(w.pan, [(-119.4 - ox, g + 10.4, 157.8 - oz), (x0 + 0.1 - ox, g + 10.4, 157.8 - oz), (x0 + 0.1 - ox, g + 14.2, 147.6 - oz), (-119.4 - ox, g + 14.2, 147.6 - oz), (x0 + 0.1 - ox, g + 10.4, 137.4 - oz), (-119.4 - ox, g + 10.4, 137.4 - oz)], [(0, 1, 2, 3), (3, 2, 4, 5)], 20)
    # The west front: a wall like a keep's, taller to the north, its bells behind red shutters.
    for (xa, xb, za, zb, y) in ((-123.6, -118.6, 137.6, 145.8, g + 24.0), (-123.6, -118.6, 145.8, 156.8, g + 17.5)):
        for F, half in ((at(xa, (za + zb) / 2, -1, 0), (zb - za) / 2), (at(xb, (za + zb) / 2, 1, 0), (zb - za) / 2), (at((xa + xb) / 2, zb, 0, 1), (xb - xa) / 2), (at((xa + xb) / 2, za, 0, -1), (xb - xa) / 2)):
            plain(F, half, ground(F.o[0] + ox, F.o[2] + oz) - 4, y)
            k.box(stone, (2 * half, 0.9, 0.5), (0, y, -0.25), F)
            for s in spread(-half, half, 2.5):
                k.box(stone, (1.45, 0.9, 0.5), (s, y + 0.85, -0.25), F)
            if y > g + 20:
                for s in ((-1.7, 1.7) if half > 3 else (0,)):
                    k.poly(red, F(s - 0.6, y - 5.4, 0.06), F(s + 0.6, y - 5.4, 0.06), *[F(s + 0.6 * math.cos(math.pi * i / 6), y - 2.9 + 0.6 * math.sin(math.pi * i / 6), 0.06) for i in range(7)])
        k.poly(w.walk, *[(x - ox, y + 0.04, z - oz) for x, z in ((xa, za), (xb, za), (xb, zb), (xa, zb))])
    F = at(-123.6, 148, -1, 0)
    for s in (-7.5, -2.5, 2.5, 7.5):
        k.box(stone, (1.3, 13, 1.0), (s, g - 4, 0.4), F)
    k.poly(pane, *[F(1.5 + 0.9 * math.cos(TAU * i / 14), g + 12.6 + 0.9 * math.sin(TAU * i / 14), 0.07) for i in range(14)])

    # The chapel of Bishop Radulphe along the south, low, a red door beside it; and the one on the north.
    chapel = [(-93.0, 163.0), (-93.0, 176.4), (-71.6, 174.2), (-68.0, 172.6), (-68.0, 169.4), (-71.4, 166.6), (-73.2, 162.4)]
    top = g + 8.6
    for a, b in zip(chapel, chapel[1:] + chapel[:1]):
        long = math.dist(a, b)
        nx, nz = -(b[1] - a[1]) / long, (b[0] - a[0]) / long
        if nz < -0.8:
            continue
        F = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
        plain(F, long / 2, g - 5, top)
        k.cornice(pale, F, -long / 2 - 0.15, long / 2 + 0.15, [(0, top - 0.35), (0.35, top - 0.1), (0.35, top + 0.15), (0, top + 0.2)], False)
        if nz > 0.9:
            for i, x in enumerate((-89.6, -84.2, -79.3, -75.0)):
                s = (x - (a[0] + b[0]) / 2) * F.t[0]
                if i == 1:
                    k.poly(pale, F(s - 1.35, g - 1, 0.07), F(s + 1.35, g - 1, 0.07), F(s + 1.35, g + 2.2, 0.07), F(s + 0.75, g + 3.5, 0.07), F(s, g + 4.3, 0.07), F(s - 0.75, g + 3.5, 0.07), F(s - 1.35, g + 2.2, 0.07))
                    k.poly(red, F(s - 0.85, g - 1, 0.12), F(s + 0.85, g - 1, 0.12), F(s + 0.85, g + 2.0, 0.12), F(s + 0.45, g + 2.9, 0.12), F(s, g + 3.4, 0.12), F(s - 0.45, g + 2.9, 0.12), F(s - 0.85, g + 2.0, 0.12))
                else:
                    tall(F, s, g + 1.8, 0.75 if i else 0.4, 4.9 if i else 2.4, 2)
            for x in (-92.4, -86.9, -81.6, -77.2, -72.4):
                buttress(F, (x - (a[0] + b[0]) / 2) * F.t[0], g - 5, top - 0.7, 1.7, 0.9, False)
        elif long > 3 and nx > 0.3:
            tall(F, 0, g + 1.8, 0.75, 4.9, 2)
    k.add(w.pan, [(p[0] - ox + (0.3 if p[0] > -80 else -0.3), top + 0.15, p[1] - oz) for p in chapel] + [(-88 - ox, top + 2.4, 163.4 - oz), (-74 - ox, top + 2.2, 163.4 - oz)], [(0, 1, 7), (1, 2, 8, 7), (2, 3, 8), (3, 4, 8), (4, 5, 8), (5, 6, 8), (6, 0, 7, 8)], 20)
    F = at(-89, 127.2, 0, -1)
    plain(F, 6.2, g - 4, g + 8)
    for e in (-1, 1):
        p = F(e * 6.2, 0, -3.4)
        plain(facing(p[0], p[2], F.t[0] * e, F.t[1] * e), 3.4, g - 4, g + 8)
    for s in (-3.2, 0, 3.2):
        tall(F, s, g + 2, 0.7, 4.6, 2)
    k.add(w.pan, [F(-6.5, g + 7.9, 0.4), F(6.5, g + 7.9, 0.4), F(6.5, g + 10.6, -6.9), F(-6.5, g + 10.6, -6.9)], [(0, 1, 2, 3)], 20)
    return k.node("saint-nazaire-carcassonne", 6.0, 0.5, 12, broad=True)


BUILD = {"carcassonne": cite, "chateau-comtal": castle, "saint-nazaire-carcassonne": basilica}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1240)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

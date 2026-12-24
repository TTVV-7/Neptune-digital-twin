"""Český Krumlov for City Drive, as europe.py: the castle's painted tower on its rock, the Upper Castle with the Cloak Bridge, St Jošt's, St Vitus's.
  python europe_krumlov.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )
The castle's two models share one set of axes ( x north, z east, 0 by the tower, heights over the river )."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bled import Bled  # noqa: E402
from europe_flanders import ogive, wall  # noqa: E402
from europe_split import Split  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, around, mix  # noqa: E402
from paris import facing  # noqa: E402


def paints():
    return {
        "sgr": mat("ck_wall", 0xC9B98F, 0.95), "sgr2": mat("ck_front", 0xDDD0AC, 0.93), "sgr3": mat("ck_plaster3", 0xB4A37A, 0.95), "figure": mat("ck_plaster4", 0x8C8168, 0.95), "white": mat("ck_white", 0xEDE7DB, 0.9),
        "ochre": mat("ck_sand", 0xD3BD79, 0.93), "ochre2": mat("ck_sand2", 0xE0CF98, 0.92), "moss": mat("ck_sand3", 0xA9A673, 0.95), "under": mat("ck_sand4", 0x8F8558, 0.96),
        "pink": mat("ck_pink", 0xD79F97, 0.92), "pink2": mat("ck_rose", 0xE9CFC4, 0.92), "pink3": mat("ck_rose2", 0xB8685C, 0.92), "copper": mat("ck_copper", 0x6E9C88, 0.65, 0.15), "copper2": mat("ck_copper2", 0x4E7468, 0.7, 0.15), "gold": mat("ck_gilt", 0xE2B23F, 0.3, 0.85),
        "otile": mat("ck_tile", 0xC65F38, 0.88), "otile2": mat("ck_tile2", 0xAE5434, 0.9), "blue": mat("ck_wash", 0xC3CCD4, 0.92), "blue2": mat("ck_wash2", 0x9BA7B2, 0.93), "shut": mat("ck_shutter", 0x2C6B4F, 0.75), "clock": mat("ck_clock", 0x3D3A38, 0.7),
        "beige": mat("ck_plaster", 0xDCC797, 0.94), "beige2": mat("ck_plaster2", 0xC4AC7C, 0.95), "brown": mat("ck_wood", 0x6A4B39, 0.85), "rub": mat("ck_rubble", 0xA39882, 0.97), "rub2": mat("ck_rubble2", 0x857B69, 0.98), "rub3": mat("ck_rubble3", 0xB5AA93, 0.97), "slab": mat("ck_trim", 0xC9BFA8, 0.94),
        "rock": mat("ck_rock", 0x948F84, 0.98), "rock2": mat("ck_rock2", 0x827D73, 0.98), "rock3": mat("ck_rock3", 0x6B675E, 0.98), "turf": mat("ck_turf", 0x4A5C2C, 1.0), "turf2": mat("ck_turf2", 0x5C673A, 1.0), "bush": mat("ck_bush", 0x3F5628, 1.0), "bush2": mat("ck_bush2", 0x566B30, 1.0),
        "graf": mat("ck_wash3", 0xA3A19B, 0.93), "graf2": mat("ck_wash4", 0xD5D2C8, 0.92), "cobble": mat("ck_paving", 0xA59D8F, 0.96), "slate": mat("ck_slate", 0x4B4F55, 0.65), "grey": mat("ck_wash5", 0x969BA1, 0.92), "stonew": mat("ck_old", 0xD9D0B8, 0.94), "brick": mat("ck_rose3", 0xC4674B, 0.9),
    }


class Krumlov(Split, Bled):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["white"], self.m["white"]

    # ---- round walls
    def patch(self, m, c, a, w, y0, y1, r, n=3):
        """A strip of paint on a round wall: its middle's angle, half its width in metres."""
        q = w / r
        self.k.grid(self.m[m], [[(c[0] + r * math.cos(a + q * (2 * i / n - 1)), y, c[1] + r * math.sin(a + q * (2 * i / n - 1))) for i in range(n + 1)] for y in (y0, y1)], angle=40)

    def hoop(self, m, c, r, y0, y1, out, n=36):
        """A plain moulding right round."""
        self.k.turned(self.m[m], [(r, y0), (r + out, y0 + (y1 - y0) * 0.3), (r + out, y1 - (y1 - y0) * 0.15), (r, y1)], n, (c[0], 0, c[1]), angle=30)

    def ringarch(self, m, c, r, thick, spring, top, n, open_=0.74, steps=6, red=None):
        """A ring of round arches, open right through; its columns are drawn apart."""
        k, M = self.k, self.m[m]
        at = lambda a, y, q: (c[0] + q * math.cos(a), y, c[1] + q * math.sin(a))  # noqa: E731
        for i in range(n):
            a0, half = TAU * i / n, math.pi / n
            w = half * open_
            pts = [(-half, spring)] + [(-w * math.cos(math.pi * j / steps), spring + r * w * math.sin(math.pi * j / steps)) for j in range(steps + 1)] + [(half, spring)]
            for q in (r, r - thick):
                k.grid(M, [[at(a0 + p, y, q) for p, y in pts], [at(a0 + p, top, q) for p, _ in pts]], angle=40)
            k.grid(M, [[at(a0 + p, y, r) for p, y in pts], [at(a0 + p, y, r - thick) for p, y in pts]], angle=50)
            for j in range(0, steps, 2) if red else ():
                t0, t1 = math.pi * j / steps, math.pi * (j + 1) / steps
                f = lambda t, g: at(a0 - w * math.cos(t) * g, spring + r * w * math.sin(t) * g, r + 0.03)  # noqa: E731
                k.poly(self.m[red], f(t0, 1.0), f(t1, 1.0), f(t1, 1.24), f(t0, 1.24))

    # ---- painted fronts
    def cushions(self, F, s0, s1, y0, y1, w, h, ms, rnd, skip=lambda s, y: False, d=0.03):
        """Painted blocks, laid like bricks."""
        k, m = self.k, self.m
        rows = max(1, round((y1 - y0) / h))
        for j in range(rows):
            y = mix(y0, y1, j / rows)
            n = max(1, round((s1 - s0) / w))
            for i in range(n):
                s = mix(s0, s1, (i + (0.75 if j % 2 else 0.25)) / n)
                if s + w * 0.46 > s1 or s - w * 0.46 < s0 or skip(s, y + h / 2):
                    continue
                k.poly(m[rnd.choice(ms)], F(s - w * 0.45, y + h * 0.1, d), F(s + w * 0.45, y + h * 0.1, d), F(s + w * 0.45, y + h * 0.9, d), F(s - w * 0.45, y + h * 0.9, d))

    def painted(self, F, s, y, w, h, frame="white", rim="brown", bars=(1, 2), d=0.0, sill=True):
        """A window in a painted frame: s its middle, w and h its glass."""
        g = 0.2
        if rim:
            self.rect(rim, F, s - w / 2 - g - 0.09, s + w / 2 + g + 0.09, y - g - 0.09, y + h + g + 0.09, d + 0.035)
        self.rect(frame, F, s - w / 2 - g, s + w / 2 + g, y - g, y + h + g, d + 0.05)
        self.rect("pane", F, s - w / 2, s + w / 2, y, y + h, d + 0.065)
        for i in range(1, bars[0] + 1):
            q = s - w / 2 + w * i / (bars[0] + 1)
            self.rect("white", F, q - 0.035, q + 0.035, y, y + h, d + 0.08)
        for i in range(1, bars[1] + 1):
            q = y + h * i / (bars[1] + 1)
            self.rect("white", F, s - w / 2, s + w / 2, q - 0.03, q + 0.03, d + 0.08)
        if sill:
            self.k.box(self.m["slab"], (w + 0.55, 0.12, 0.22), (s, y - g - 0.12, d + 0.1), F)

    def saint(self, F, s, y, h, w, seed, d=0.0):
        """A painted figure in a painted niche."""
        k, m = self.k, self.m
        self.rect("sgr2", F, s - w / 2, s + w / 2, y, y + h, d + 0.035)
        r = random.Random(seed)
        lean = r.uniform(-0.06, 0.06)
        P = lambda a, b: F(s + a * h, y + b * h, d + 0.055)  # noqa: E731
        k.poly(m["figure"], P(-0.13, 0.08), P(0.12, 0.08), P(0.09, 0.45), P(0.13 + lean, 0.72), P(0.04 + lean, 0.8), P(-0.05 + lean, 0.8), P(-0.13 + lean, 0.7), P(-0.08, 0.45))
        k.poly(m["figure"], *[P(lean + 0.05 * math.cos(TAU * i / 7), 0.87 + 0.055 * math.sin(TAU * i / 7)) for i in range(7)])
        e = 1 if r.random() < 0.5 else -1
        k.poly(m["figure"], P(e * 0.11 + lean, 0.7), P(e * 0.2 + lean, r.uniform(0.62, 0.86)), P(e * 0.17 + lean, r.uniform(0.42, 0.56)), P(e * 0.08 + lean, 0.58))

    # ---- roofs
    def loft(self, sm, a, b, c, d, y0, y1, inset=(0.0, 0.0), over=0.6):
        """A hipped roof on four corners ( x, z ), its ridge from the middle of side d-a to the middle of side b-c, drawn in by `inset`."""
        k = self.k
        mid = ((a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4)

        def grown(p, q, r):
            u, v = math.dist(p, q), math.dist(p, r)
            return (p[0] + ((p[0] - q[0]) / u + (p[0] - r[0]) / v) * over, p[1] + ((p[1] - q[1]) / u + (p[1] - r[1]) / v) * over)
        A, B, C, D = grown(a, b, d), grown(b, a, c), grown(c, b, d), grown(d, c, a)
        e, f = ((a[0] + d[0]) / 2, (a[1] + d[1]) / 2), ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
        L = math.dist(e, f)
        t = lambda p, q, g: tuple(mix(u, v, g) for u, v in zip(p, q))  # noqa: E731
        E, G = t(e, f, inset[0] / L), t(f, e, inset[1] / L)
        P = lambda p, y: (p[0], y, p[1])  # noqa: E731
        self.ridged(self.m[sm], [[P(A, y0), P(B, y0)], [P(D, y0), P(C, y0)]], [P(E, y1), P(G, y1)], (True, True))
        for p, q in ((A, B), (B, C), (C, D), (D, A)):                                # the eaves' white underside
            k.poly(self.m["white"], P(p, y0), P(q, y0), P(t(q, mid, 0.09), y0 - 0.35), P(t(p, mid, 0.09), y0 - 0.35))

    def lucarne(self, F, s, y, d, w=1.1, h=1.2, roof="otile2", face="white"):
        """A small dormer with a pointed gable: d how far in from the wall its face stands."""
        k, m = self.k, self.m
        h2 = w / 2
        self.rect(face, F, s - h2, s + h2, y, y + h, -d)
        k.poly(m[face], F(s - h2, y + h, -d), F(s + h2, y + h, -d), F(s, y + h + h2 * 1.1, -d))
        self.rect("pane", F, s - h2 * 0.55, s + h2 * 0.55, y + 0.25, y + h - 0.05, -d + 0.03)
        for e in (-1, 1):
            k.poly(m[face], F(s + e * h2, y, -d), F(s + e * h2, y + h, -d), F(s + e * h2, y + h, -d - 1.6))
            k.poly(m[roof], F(s + e * (h2 + 0.18), y + h - 0.12, -d + 0.18), F(s, y + h + h2 * 1.1 + 0.1, -d + 0.18), F(s, y + h + h2 * 1.1 + 0.1, -d - 2.6), F(s + e * (h2 + 0.18), y + h - 0.12, -d - 2.0))

    def stack(self, x, z, y0, y1, w=0.85, l=1.25):
        """A plastered chimney with a little house of a cap."""
        k, W = self.k, self.m["white"]
        k.box(W, (w, y1 - y0, l), (x, y0, z))
        k.box(W, (w + 0.3, 0.22, l + 0.3), (x, y1, z))
        k.box(W, (w * 0.8, 0.5, l * 0.8), (x, y1 + 0.22, z))
        k.box(self.m["otile2"], (w + 0.2, 0.3, l + 0.2), (x, y1 + 0.7, z), taper=0.35)

    def robed(self, F, s, y, h, seed, d=0.1):
        """A stone saint."""
        k, W = self.k, self.m["stonew"]
        r = random.Random(seed)
        lean = r.uniform(-0.05, 0.05) * h
        k.grid(W, [[F(s + lean * o + w * h * math.cos(TAU * i / 10) * (1 + 0.12 * (i % 2)), y + t * h, d + e * h * math.sin(TAU * i / 10)) for i in range(10)] for t, w, e, o in ((0, 0.2, 0.17, 0), (0.12, 0.17, 0.15, 0), (0.4, 0.13, 0.12, 0.2), (0.62, 0.16, 0.12, 0.6), (0.76, 0.17, 0.1, 0.9), (0.83, 0.06, 0.06, 1))], True, 60)
        k.ball(W, h * 0.075, tuple(F(s + lean, y + h * 0.91, d)), (1, 1.2, 1), 8, 6)
        for e in (-1, 1):
            a = r.uniform(0.35, 0.75)
            k.pipe(W, [tuple(F(s + lean + e * 0.15 * h, y + 0.74 * h, d)), tuple(F(s + lean + e * 0.25 * h, y + a * h, d + 0.15)), tuple(F(s + lean + e * r.uniform(0.05, 0.3) * h, y + (a + 0.12) * h, d + 0.4))], 0.045 * h, 5)

    # ---- rock
    def crag(self, top, away, nu=72, seed=8, green=0.0, rough=1.0, bushes=60):
        """A face of rock from a line of tops [ ( x, z, y, how far out its foot is, the foot's height ) ], falling away each its own way [ ( x, z ) ]."""
        prof = ((0, 0), (0.05, 0.07), (0.12, 0.12), (0.2, 0.18), (0.28, 0.23), (0.37, 0.31), (0.46, 0.38), (0.56, 0.48), (0.66, 0.58), (0.77, 0.71), (0.89, 0.86), (1, 1.0))
        rnd = random.Random(seed)
        beat = [rnd.uniform(-1, 1) for _ in range(53)]

        def rib(t, scale, s):
            q = t * scale + s
            j = math.floor(q)
            f = q - j
            return mix(beat[j % 53], beat[(j + 1) % 53], f * f * (3 - 2 * f))
        grid, tone = [], []
        for v, o in prof:
            row, hue = [], []
            for i in range(nu + 1):
                t = i / nu * (len(top) - 1)
                j = min(len(top) - 2, int(t))
                f = t - j
                x, z, y, out, foot = (mix(p, q, f) for p, q in zip(top[j], top[j + 1]))
                ax, az = (mix(p, q, f) for p, q in zip(away[j], away[j + 1]))
                q = math.hypot(ax, az)
                deep = rough * (1.7 * rib(i / nu, nu / 5, 0) + 1.1 * rib(i / nu, nu / 2.4, 7.3 + v * 1.4) + 0.5 * rib(i / nu, nu, v * 31))
                d = out * o + deep * min(1, v * 9) * min(1, out / 12) * (1 - 0.4 * v)
                row.append((x + ax / q * d, mix(y, foot, v) + (rnd.uniform(-0.6, 0.6) if 0 < v < 1 else 0), z + az / q * d))
                hue.append(deep)
            grid.append(row)
            tone.append(hue)
        sets, ledges = {}, []
        for r in range(len(grid) - 1):
            for i in range(nu):
                quad = (grid[r][i], grid[r][i + 1], grid[r + 1][i + 1], grid[r + 1][i])
                for t in ((0, 1, 2), (0, 2, 3)) if (i + r) % 2 else ((0, 1, 3), (1, 2, 3)):
                    u, v = i + sum((0, 1, 1, 0)[j] for j in t) / 3, r + sum((0, 0, 1, 1)[j] for j in t) / 3
                    low = v / (len(grid) - 1)
                    g = 0.75 * rib(u / nu, nu / 5, 11 + v * 0.7) + 0.45 * rib(u / nu, nu / 2.2, 5 - v * 1.3) + green + 1.3 * max(0, low - 0.55) - (0.45 if v > 1 else 0.05)
                    streak = rib(u / nu, nu / 2, 3 + v * 0.25) * 0.6 + tone[r][i] * 0.25
                    mm = ("turf" if g > 0.3 else "turf2") if g > 0 else "rock3" if streak < -0.5 else "rock2" if streak < 0 else "rock"
                    sets.setdefault(mm, []).append(tuple(quad[j] for j in t))
                    if g > 0.12 and r:
                        ledges.append(tuple(sum(quad[j][w] for j in t) / 3 for w in range(3)))
        for mm, tris in sets.items():
            seen = {}
            faces = [tuple(seen.setdefault(p, len(seen)) for p in t) for t in tris]
            self.k.add(self.m[mm], list(seen), faces, 38)
        for x, y, z in rnd.sample(ledges, min(bushes, len(ledges))):                 # bushes on its ledges
            r = rnd.uniform(0.7, 1.9)
            n = 7
            self.k.grid(self.m["bush" if rnd.random() < 0.7 else "bush2"], [[(x + r * w * math.cos(TAU * (i + 0.5 * (j % 2)) / n) * rnd.uniform(0.8, 1.2), y + r * h, z + r * w * math.sin(TAU * (i + 0.5 * (j % 2)) / n) * rnd.uniform(0.8, 1.2)) for i in range(n)] for j, (w, h) in enumerate(((0.7, -0.5), (1.0, 0.15), (0.8, 0.75), (0.2, 1.1)))], True, 70, True)

    def edge(self, p, q, inside):
        """The frame of a wall from p to q ( x, z ), facing away from `inside`, and half its length."""
        h = math.dist(p, q) / 2
        nx, nz = (q[1] - p[1]) / (2 * h), -(q[0] - p[0]) / (2 * h)
        c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        if (c[0] - inside[0]) * nx + (c[1] - inside[1]) * nz < 0:
            nx, nz = -nx, -nz
        return facing(c[0], c[1], nx, nz), h


# ------------------------------------------------------------------------ the tower and the Little Castle
YARD = 22.0                     # the second courtyard, over the river
TC = (-10.4, 8.6)               # the tower's middle


def tower(b):
    k, m = b.k, b.m
    c = TC
    O = (c[0], 0, c[1])  # noqa: E741
    rnd = random.Random(5)
    # painted cushions of stone up a leaning foot
    k.turned(m["under"], [(6.75, YARD - 6), (6.5, 27), (6.2, 34), (5.9, 42.2)], 40, O, angle=40)
    rows, n = 15, 22
    r = lambda y: mix(6.5, 5.9, (y - 27) / 15.2) + 0.09  # noqa: E731
    for j in range(rows):
        y0, y1 = mix(27.4, 42.0, j / rows), mix(27.4, 42.0, (j + 1) / rows)
        for i in range(n):
            a = TAU * (i + (j % 2) * 0.5) / n
            q = TAU / n * 0.47
            P = lambda t, y, o=0.0: (c[0] + (r(y) + o) * math.cos(a + t * q), y, c[1] + (r(y) + o) * math.sin(a + t * q))  # noqa: E731
            hue = rnd.random() + (0.25 if j < 5 else 0)
            k.grid(m["moss" if hue > 0.86 else "ochre" if hue > 0.4 else "ochre2"], [[P(-1, y0 + 0.06), P(0, y0 + 0.06, 0.05), P(1, y0 + 0.06)], [P(-1, y1 - 0.06), P(0, y1 - 0.06, 0.05), P(1, y1 - 0.06)]], angle=60)
    b.hoop("white", c, 5.9, 42.0, 42.6, 0.24)
    # the pink drum: four twin windows, four painted shells between
    R = 5.75
    k.turned(m["pink"], [(R, 42.5), (R, 46.4), (R, 50.4)], 48, O, angle=40)
    for i in range(8):
        a = TAU * i / 8 + 0.32
        F = around(a, R, 0, *c)
        for e in (-1, 1):
            b.patch("white", c, a + e * 2.05 / R, 0.24, 42.6, 50.2, R + 0.06, 2)
            b.patch("pink3", c, a + e * 1.7 / R, 0.06, 42.8, 49.9, R + 0.05, 1)
        if i % 2:
            b.patch("pink2", c, a, 1.5, 42.9, 49.4, R + 0.05, 4)
            for e in (-1, 1):
                b.rounded(F, e * 0.62, 43.4, 47.6, 0.47, 0.08, "dark", 0.14, m["pink3"])
            k.poly(m["white"], *[F(0.42 * math.cos(TAU * j / 10), 48.8 + 0.42 * math.sin(TAU * j / 10), 0.12) for j in range(10)])
            k.poly(m["pink3"], *[F(0.24 * math.cos(TAU * j / 8), 48.8 + 0.24 * math.sin(TAU * j / 8), 0.15) for j in range(8)])
        else:
            b.patch("pink2", c, a, 1.45, 43.2, 47.2, R + 0.05, 4)
            for j in range(9):                                                      # the shell
                t0, t1 = math.pi * j / 9, math.pi * (j + 1) / 9
                k.poly(m["pink3" if j % 2 else "white"], F(0, 47.0, 0.12), F(1.4 * math.cos(t0), 47.0 + 1.55 * math.sin(t0), 0.02), F(1.4 * math.cos(t1), 47.0 + 1.55 * math.sin(t1), 0.02))
            b.patch("pink", c, a, 0.95, 43.6, 46.5, R + 0.08, 3)
        for j in range(3):
            b.patch("pink3", c, a + TAU / 16, 0.26, 43.6 + j * 2.2, 45.0 + j * 2.2, R + 0.04, 1)
    # the open gallery
    b.hoop("white", c, R, 49.8, 50.3, 0.18)
    for i in range(44):
        k.box(m["pink3"], (0.3, 0.62, 0.62), (0, 50.35, 0.3), around(TAU * i / 44, R, 0, *c))
    k.turned(m["white"], [(R + 0.1, 50.8), (6.55, 50.95), (6.6, 51.35), (4.7, 51.35)], 44, O, angle=30)
    for i in range(72):
        k.box(m["white"], (0.17, 0.72, 0.14), (0, 51.35, 0), around(TAU * i / 72, 6.36, 0, *c), 0.8)
    k.turned(m["white"], [(6.27, 52.05), (6.27, 52.22), (6.47, 52.22), (6.47, 52.05)], 44, O, angle=30)
    N = 18
    for i in range(N):
        a = TAU * (i + 0.5) / N
        k.turned(m["white"], [(0.24, 51.35), (0.24, 52.3), (0.17, 52.4), (0.15, 53.6), (0.27, 53.85), (0.27, 53.95)], 7, (c[0] + 6.28 * math.cos(a), 0, c[1] + 6.28 * math.sin(a)), angle=40)
    b.ringarch("pink2", c, 6.42, 0.36, 53.9, 55.25, N, 0.84, 6, "pink3")
    k.turned(m["pink2"], [(4.75, 51.3), (4.75, 57.6)], 32, O, angle=40)
    for i in range(N // 2):
        b.rounded(around(TAU * i / (N // 2) + 0.17, 4.75, 0, *c), 0, 51.5, 53.7, 0.45, 0.02, "dark", 0.12, m["pink3"])
    b.hoop("white", c, 6.42, 55.1, 55.5, 0.16, 44)
    k.turned(m["copper"], [(6.75, 55.35), (6.72, 55.55), (5.7, 56.6), (4.85, 57.75)], 44, O, angle=25)
    # the narrower drum, its clock and small red-headed windows
    k.turned(m["pink2"], [(4.62, 57.5), (4.62, 60.5)], 40, O, angle=40)
    for i in range(12):
        a = TAU * i / 12 + 0.32
        F = around(a, 4.62, 0, *c)
        if i % 3 == 1:
            b.dial(F, 0, 59.1, 0.86, 0.1, "white")
        else:
            b.rounded(F, 0, 58.2, 59.8, 0.36, 0.03, "dark", 0.18, m["pink3"])
        b.patch("pink3", c, a + TAU / 24, 0.1, 57.9, 60.2, 4.66, 1)
    b.hoop("white", c, 4.62, 60.3, 61.0, 0.52, 40)
    k.turned(m["white"], [(4.75, 60.9), (4.75, 61.9), (4.3, 61.9)], 40, O, angle=30)
    for i in range(20):
        F = around(TAU * i / 20, 4.75, 0, *c)
        k.poly(m["pink3" if i % 2 else "ochre"], *[F(0.3 * math.cos(TAU * j / 8), 61.4 + 0.3 * math.sin(TAU * j / 8), 0.04) for j in range(8)])
    # the green roof with its four turrets and dormers
    k.turned(m["copper"], [(4.55, 61.8), (4.0, 62.4), (3.35, 63.4), (2.8, 64.5), (2.5, 65.3)], 24, O, angle=30)
    for i in range(4):
        a = TAU * i / 4 + 0.32 + TAU / 8
        x, z = c[0] + 4.15 * math.cos(a), c[1] + 4.15 * math.sin(a)
        k.turned(m["pink2"], [(0.62, 60.0), (0.8, 60.9), (0.8, 63.3)], 8, (x, 0, z), angle=30)
        k.turned(m["white"], [(0.8, 63.2), (0.98, 63.35), (0.98, 63.55), (0.8, 63.6)], 8, (x, 0, z), angle=30)
        for j in range(8):
            b.rect("dark", around(TAU * j / 8 + TAU / 16, 0.74, 0, x, z), -0.13, 0.13, 61.7, 62.8, 0.03)
        k.turned(m["copper"], [(0.98, 63.55), (0.8, 63.9), (0.34, 64.4), (0.3, 64.7), (0.46, 65.0), (0.4, 65.35), (0.1, 65.9), (0.05, 66.5)], 10, (x, 0, z), angle=40)
        k.ball(m["gold"], 0.17, (x, 66.6, z), segs=8, rings=6)
        k.pipe(m["iron"], [(x, 66.6, z), (x, 68.0, z)], 0.035, 4)
        k.poly(m["gold"], (x, 67.4, z), (x + 0.55, 67.5, z + 0.2), (x + 0.5, 67.75, z + 0.18), (x, 67.85, z))
        F = around(a - TAU / 8, 3.55, 0, *c)
        k.box(m["white"], (1.1, 1.6, 1.3), (0, 62.1, -0.4), F)
        b.rect("dark", F, -0.3, 0.3, 62.35, 63.4, 0.27)
        for e in (-1, 1):
            k.poly(m["copper2"], F(e * 0.75, 63.55, 0.45), F(0, 64.4, 0.45), F(0, 64.4, -1.4), F(e * 0.75, 63.55, -1.2))
        k.poly(m["white"], F(-0.6, 63.65, 0.26), F(0.6, 63.65, 0.26), F(0, 64.32, 0.26))
    # the lantern, the onion, the ball and the swallow-tailed flag
    k.turned(m["copper2"], [(2.6, 65.2), (2.65, 65.5), (2.4, 65.7), (2.3, 66.4), (1.6, 66.4)], 16, O, angle=30)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.turned(m["copper"], [(0.24, 66.3), (0.17, 66.6), (0.15, 68.3), (0.26, 68.6)], 6, (c[0] + 2.05 * math.cos(a), 0, c[1] + 2.05 * math.sin(a)), angle=40)
    b.ringarch("copper", c, 2.2, 0.34, 68.4, 69.5, 8, 0.76, 6)
    k.turned(m["copper2"], [(0.5, 66.4), (0.5, 69.4)], 8, O, angle=40)
    k.turned(m["copper"], [(2.2, 69.4), (2.62, 69.55), (2.6, 69.8), (2.05, 70.1), (1.75, 70.6), (1.85, 71.1), (1.6, 71.8), (0.95, 72.5), (0.5, 73.0), (0.38, 73.6), (0.46, 73.9), (0.24, 74.4), (0.14, 76.0)], 18, O, angle=35)
    k.ball(m["gold"], 0.45, (c[0], 76.3, c[1]), segs=12, rings=8)
    k.pipe(m["iron"], [(c[0], 76.3, c[1]), (c[0], 79.2, c[1])], 0.05, 5)
    P = lambda s, y: (c[0] + 0.9 * s, y, c[1] + 0.43 * s)  # noqa: E731
    k.poly(m["gold"], P(0, 77.9), P(1.1, 77.9), P(1.9, 77.7), P(1.45, 78.3), P(1.9, 78.9), P(1.1, 78.7), P(0, 78.7))


def dial(self, F, s, y, r, d, rim=None):
    """A dark clock face with gilt hours and hands."""
    k, m = self.k, self.m
    ring = lambda q, o: [F(s + q * math.cos(TAU * j / 16), y + q * math.sin(TAU * j / 16), o) for j in range(16)]  # noqa: E731
    if rim:
        k.poly(m[rim], *ring(r, d))
        r *= 0.84
    k.poly(m["clock"], *ring(r, d + 0.04))
    for j in range(12):
        t = TAU * j / 12
        k.poly(m["gold"], *[F(s + r * u * math.cos(t + e), y + r * u * math.sin(t + e), d + 0.07) for u, e in ((0.72, -0.07), (0.92, -0.06), (0.92, 0.06), (0.72, 0.07))])
    for t, g in ((1.1, 0.55), (2.5, 0.76)):
        k.poly(m["gold"], *[F(s + r * u * math.cos(t) - r * v * math.sin(t), y + r * u * math.sin(t) + r * v * math.cos(t), d + 0.08) for u, v in ((0, -0.07), (g, 0), (0, 0.07))])


Krumlov.dial = dial


def graffito(b, F, half, y0, y1, n, rows, seed, blocks=True):
    """A front painted all over: stones between friezes, windows, a figure between each two."""
    rnd = random.Random(seed)
    wall(b.k, b.m["sgr"], F, -half, half, y0 - 3, y1, 0, 4.0)
    gap = 2 * half / n
    for y in rows:
        for q in (y - 1.15, y + 2.45):
            b.rect("sgr2", F, -half, half, q, q + 0.42, 0.03)
            b.rect("figure", F, -half, half, q + 0.16, q + 0.25, 0.045)
        for i in range(n):
            s = -half + gap * (i + 0.5)
            b.painted(F, s, y, 1.0, 1.65, "sgr2", "brown")
            if i:
                b.saint(F, s - gap / 2, y - 0.6, 2.7, 1.35, seed * 100 + i + round(y))

    def taken(s, y):
        q = (s + half) % gap
        for r in rows:
            if -1.35 < y - r < -0.6 or 2.3 < y - r < 2.95 or -1.35 < y - r < 2.95 and (abs(q - gap / 2) < 1.25 or min(q, gap - q) < 1.0):
                return True
        return False
    if blocks:
        b.cushions(F, -half, half, y0, y1 - 0.8, 1.15, 0.6, ("sgr2", "sgr2", "sgr3"), rnd, taken)
    b.k.cornice(b.m["white"], F, -half - 0.3, half + 0.3, [(0, y1 - 0.75), (0.14, y1 - 0.6), (0.18, y1 - 0.35), (0.42, y1 - 0.12), (0.42, y1 + 0.02)])


def hradek():
    b = Krumlov()
    k, m = b.k, b.m
    tower(b)
    EV = 36.0
    amid = lambda p, q: ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)  # noqa: E731
    # ---- the Little Castle: the front over the river, a wing back to the court
    A, B = (-26.0, -6.5), (7.4, -15.2)
    A2, B2 = ((p[0] + 0.252 * 11.6, p[1] + 0.968 * 11.6) for p in (A, B))
    for (p, q), c, seed in (((A, B), 7, 3), ((A2, A), 3, 4), ((B2, A2), 6, 5), ((B, B2), 2, 6)):
        F, h = b.edge(p, q, amid(A, B2))
        graffito(b, F, h, 23.5, EV, c, (27.2, 32.2), seed, seed in (3, 4))
        if seed == 3:                                                                # its foot: bigger blocks, leaning out
            for i in range(9):
                s0, s1 = mix(-h, h, i / 9), mix(-h, h, (i + 1) / 9)
                k.poly(m["sgr3" if i % 2 else "sgr"], F(s0, 24.0, 0.03), F(s1, 24.0, 0.03), F(s1, 19.0, 1.1), F(s0, 19.0, 1.1))
        for s in {3: (-12, -5.5, 1, 7.5, 13.5), 5: (-13, 11)}.get(seed, ()):
            b.lucarne(F, s, EV + 1.5, 1.6)
    b.loft("otile", A, B, B2, A2, EV + 0.05, EV + 5.6, (4.2, 0.0))
    for t, e in ((0.3, 0.5), (0.62, 0.42), (0.86, 0.55)):
        x, z = (mix(mix(A[i], B[i], t), mix(A2[i], B2[i], t), e) for i in (0, 1))
        b.stack(x, z, EV + 3.2, EV + 8.2)
    C, D, D2, C2 = (6.8, -14.6), (35.7, -7.3), (32.6, 4.1), (3.6, -1.2)
    for (p, q), c, seed in (((C, D), 5, 7), ((D, D2), 2, 8), ((D2, C2), 5, 9)):
        F, h = b.edge(p, q, amid(C, D2))
        graffito(b, F, h, 22.0, EV - 1.2, c, (26.4, 31.0), seed, False)
        for s in (-h * 0.45, h * 0.1, h * 0.6) if seed != 8 else ():
            b.lucarne(F, s, EV + 0.2, 1.5)
    b.loft("otile", C, D, D2, C2, EV - 1.15, EV + 4.0, (0.0, 4.0))
    b.stack(20, -3.4, EV + 2, EV + 7)
    # ---- the round bastion in front of the tower, a coping of tiles along its rim
    rim = [(-23.4, 4.8), (-23.6, 9.0), (-21.9, 13.4), (-18.6, 17.4), (-14.2, 19.6), (-9.2, 19.6), (-4.6, 17.2), (-1.0, 13.2), (1.9, 7.2), (3.8, -1.0)]
    rnd = random.Random(12)
    TOP = 30.6
    for i, (p, q) in enumerate(zip(rim, rim[1:])):
        F, h = b.edge(p, q, TC)
        b.cushions(F, -h, h, 24.2, TOP - 0.9, 1.15, 0.62, ("sgr2", "sgr2", "sgr3"), rnd, (lambda s, y: abs(s) < 0.95 and 26.0 < y < 28.2) if i % 2 else (lambda s, y: False))
        if i % 2:
            b.painted(F, 0, 26.6, 0.7, 0.9, "sgr2", "brown", (1, 1))
        b.rect("sgr2", F, -h, h, TOP - 0.85, TOP - 0.1, 0.03)
        k.poly(m["otile2"], F(-h - 0.1, TOP - 0.1, 0.5), F(h + 0.1, TOP - 0.1, 0.5), F(h * 0.86, TOP + 1.0, -1.1), F(-h * 0.86, TOP + 1.0, -1.1))
        k.poly(m["sgr3"], F(-h * 0.86, TOP + 1.0, -1.1), F(h * 0.86, TOP + 1.0, -1.1), F(h * 0.86, 27.0, -1.15), F(-h * 0.86, 27.0, -1.15))
    lean = lambda p, y: tuple(c + (u - c) * (1 + max(0.0, 24.0 - y) * 0.014) for u, c in zip(p, TC))  # noqa: E731
    k.grid(m["sgr"], [[(q[0], y, q[1]) for q in (lean(p, y) for p in rim)] for y in (14.0, 19.0, 24.0, 27.5, TOP)], angle=20)
    k.poly(m["cobble"], *[(x, 27.4, z) for x, z in rim])
    # ---- the wing below, white pilasters on grey-blue, four rows of windows
    P, Q, R, S = (0.4, -26.6), (22.0, -74.1), (32.6, -69.0), (11.0, -21.8)
    LO, HI = 8.5, 33.0
    for (p, q), c, court in (((P, Q), 10, False), ((Q, R), 2, False), ((R, S), 10, True), ((S, P), 2, False)):
        F, h = b.edge(p, q, amid(P, R))
        wall(k, m["blue"], F, -h, h, 20.0 if court else 4.0, HI, 0, 4.4)
        gap = 2 * h / c
        if not court:
            b.rect("blue2", F, -h, h, 4.0, LO + 4.6, 0.03)
            k.box(m["white"], (2 * h + 0.3, 0.35, 0.3), (0, LO + 4.6, 0.1), F)
        k.box(m["white"], (2 * h + 0.3, 0.3, 0.3), (0, LO + 15.6, 0.1), F)
        for i in range(c + 1):
            if i in (0, c) or i % 3 == 0:
                s = -h + gap * i + (0.45 if i == 0 else -0.45 if i == c else 0)
                b.rect("white", F, s - 0.42, s + 0.42, LO + 4.8, HI - 0.6, 0.04)
        for i in range(c):
            s = -h + gap * (i + 0.5)
            for y, w, t in ((LO + 1.6, 0.95, 1.15), (LO + 7.0, 1.05, 1.5), (LO + 11.6, 1.05, 1.5)) if not court else ():
                b.rect("white", F, s - w / 2 - 0.45, s + w / 2 + 0.45, y - 0.45, y + t + 0.5, 0.045)
                b.painted(F, s, y, w, t, "white", None, (1, 1), 0.01)
            y = LO + 17.6
            b.rect("white", F, s - 1.35, s + 1.35, y - 0.5, y + 2.9, 0.045)
            b.painted(F, s, y, 1.15, 2.3, "white", None, (1, 2), 0.01)
            for e in (-1, 1):                                                       # green shutters laid back
                b.rect("shut", F, *sorted((s + e * 0.66, s + e * 1.24)), y - 0.05, y + 2.35, 0.1)
        k.cornice(m["white"], F, -h - 0.3, h + 0.3, [(0, HI - 0.7), (0.16, HI - 0.5), (0.2, HI - 0.25), (0.45, HI - 0.05), (0.45, HI + 0.05)])
        for i in range(5) if c > 3 else ():
            b.lucarne(F, mix(-h, h, (i + 0.5) / 5), HI + 1.4, 1.7)
    b.loft("otile", P, Q, R, S, HI + 0.05, HI + 5.6, (3.5, 5.0))
    for t in (0.14, 0.34, 0.55, 0.76):
        x, z = (mix(mix(P[i], S[i], 0.58), mix(Q[i], R[i], 0.58), t) for i in (0, 1))
        b.stack(x, z, HI + 3.4, HI + 7.6, 0.9, 1.9)
    # a yellow wall with a gate closes the gap between the two
    F, h = b.edge((0.6, -26.4), (4.0, -14.4), (20, -18))
    wall(k, m["beige"], F, -h, h, 10, 27.5, 0, 4)
    k.box(m["otile2"], (2 * h, 0.4, 1.0), (0, 27.5, 0), F, 0.5)
    b.rounded(F, 1.5, 22.2, 25.2, 1.0, 0.0, "dark", 0.25)
    # ---- the rock
    b.crag([(33.5, -71, 14, 12, 2), (22, -76, 11, 15, 0), (9.5, -53, 10, 19, -1), (-1.5, -28, 11, 16, -1), (-1.5, -19.5, 16, 17, -1), (-13, -11.3, 20.5, 17, -0.5), (-27.2, -7.6, 21.5, 11, 1), (-27.2, 0, 21, 9, 2), (-24.6, 10, 18, 9, 3), (-19.6, 18.6, 17, 9, 4), (-9, 21, 16, 9, 5), (0, 14, 16, 9, 7)],
           [(0.1, -1), (-0.6, -0.8), (-0.91, -0.41), (-0.9, -0.42), (-0.75, -0.66), (-0.5, -0.86), (-0.9, -0.45), (-1, 0), (-0.96, 0.28), (-0.7, 0.7), (-0.1, 1), (0.6, 0.8)], 84, 8, 0.12)
    return b.node("hradek-krumlov", 9.0)


# ------------------------------------------------------------------------ the Upper Castle and the Cloak Bridge
UP = 42.0
MID = (36.0, -140.0)


def horni():
    b = Krumlov()
    k, m = b.k, b.m
    IN = (42.0, -128.0)

    def wing(p, q, deep, foot, eave, rise, cols, rows, look="beige", ends=(3.0, 3.0), lights=2, inner=True, seed=1, inside=IN):
        """A range of the castle on the line from p to q."""
        F, half = b.edge(p, q, inside)
        p2, q2 = ((u[0] - F.n[0] * deep, u[1] - F.n[1] * deep) for u in (p, q))
        mid = ((p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2)
        rnd = random.Random(seed)
        for (a, c), y0, n in (((p, q), foot, cols), ((q, q2), UP - 1, 2), ((q2, p2), UP - 1, cols if inner else 0), ((p2, p), UP - 1, 2)):
            G, g = b.edge(a, c, mid)
            wall(k, m[look], G, -g, g, y0, eave, 0, 4.6)
            k.cornice(m["slab"], G, -g - 0.25, g + 0.25, [(0, eave - 0.6), (0.16, eave - 0.45), (0.2, eave - 0.2), (0.42, eave - 0.02), (0.42, eave + 0.05)])
            for y in rows:
                for i in range(n):
                    if rnd.random() > 0.06:
                        b.painted(G, -g + 2 * g * (i + 0.5) / n + rnd.uniform(-0.25, 0.25), y, 1.05, 1.7, "white", None, (1, 2))
        b.loft("otile" if seed % 2 else "otile2", p, q, q2, p2, eave + 0.05, eave + rise, ends)
        for i in range(lights):
            b.lucarne(F, mix(-half, half, (i + 0.5) / lights), eave + 1.3, deep * 0.65 / rise + 0.15, 1.2, 1.2)
        for i in range(max(1, lights - 1)):
            t, e = (i + 1) / max(2, lights), 0.62 if i % 2 else 0.44
            x, z = (mix(mix(p[j], q[j], t), mix(p2[j], q2[j], t), e) for j in (0, 1))
            b.stack(x, z, eave + rise * 0.55, eave + rise + 1.9, 0.9, 1.6)
        return F, half
    R3 = (45.0, 49.2, 53.4)
    A0, A1, A2 = (5.5, -175.4), (35.0, -111.0), (42.5, -82.0)
    F, h = wing(A0, A1, 13.0, 27.0, 57.6, 6.8, 17, (40.6, *R3), ends=(4, 0), lights=8, seed=1)
    for s, w in ((-h + 1.2, 2.6), (-14, 1.8), (3, 1.8), (18, 2.2), (h - 1.4, 2.6)):  # buttresses down to the rock
        side = ((26, 3.6), (36, 1.5), (43, 0.05))
        k.grid(m["rub"], [[F(s + e * w / 2, y, d) for y, d in side] for e in (-1, 1)], angle=20)
        for e in (-1, 1):
            k.poly(m["rub"], *[F(s + e * w / 2, y, d) for y, d in side], F(s + e * w / 2, 26, 0))
    b.rect("rub", F, -h, h, 26, 37.6, 0.04)
    wing(A1, A2, 13.0, 28.0, 58.6, 7.4, 6, (41.0, 45.4, 49.8, 54.2), "beige2", (0, 4), 3, seed=2)
    wing((9.5, -177.6), (35.0, -190.4), 12.0, 30.0, 57.0, 6.2, 6, R3, "beige2", (2, 0), 3, seed=3)
    wing((35.7, -190.8), (56.6, -159.6), 12.0, 34.0, 56.2, 6.2, 8, R3, ends=(4, 0), lights=3, seed=4)
    wing((55.5, -157.0), (73.5, -92.0), 12.0, 36.0, 56.8, 6.4, 13, R3, ends=(0, 4), lights=6, seed=5)
    wing((44.0, -80.6), (73.6, -80.2), 14.0, 30.0, 62.0, 10.5, 7, (44.6, 49.4, 54.2, 58.4), "beige", (6, 6), 3, seed=7)   # the oldest part, the tallest roof
    wing((26.6, -139.0), (61.6, -142.0), 9.0, UP - 1, 56.4, 5.6, 8, R3, "beige2", (0, 0), 2, False, 6, (44, -120))
    k.poly(m["cobble"], (18, UP, -172), (42, UP, -178), (68, UP, -98), (46, UP, -90))
    # ---- the Cloak Bridge: three storeys of arches over the road, a walk with saints, three covered passages on top
    C0, C1, T = (25.9, -186.5), (17.8, -231.0), 8.4
    half = math.dist(C0, C1) / 2
    ax, az = (C1[0] - C0[0]) / (2 * half), (C1[1] - C0[1]) / (2 * half)
    mx, mz = (C0[0] + C1[0]) / 2, (C0[1] + C1[1]) / 2
    S = facing(mx + az * T / 2, mz - ax * T / 2, az, -ax)                             # its south face: s runs west along it
    N = facing(mx - az * T / 2, mz + ax * T / 2, -az, ax)                             # its north face: s runs east
    faces = ((S, 1), (N, -1))
    r = (-206.0 - mz) / az                                                          # where the road goes under
    RU, RS = m["rub"], m["rub2"]

    def tier(cells, y0, y1):
        """A storey of the wall: [ ( s0, s1, middle, half, spring, sill ) ]; a middle of None: no opening."""
        for s0, s1, mid, hw, spring, foot in cells:
            if mid is None:
                for d in (0, -T):
                    k.poly(RU, S(s0, y0, d), S(s1, y0, d), S(s1, y1, d), S(s0, y1, d))
                continue
            k.arch(RU, S, s0, s1, y0, y1, mid, hw, spring, foot, T, 8, None, None, True, RS)
            for G, q in faces:
                b.voussoirs(G, q * mid, hw, spring, 0.5, 0.05, 11, ("rub3", "rub2"))
    tier([(-half, r - 8, None, 0, 0, 0), (r - 8, r + 8, r, 2.9, 6.6, 0.0), (r + 8, half, None, 0, 0, 0)], 0.0, 12.0)
    tier([(-half, r - 10, None, 0, 0, 0), (r - 10, r - 4.6, r - 7.4, 1.5, 21.0, 16.5), (r - 4.6, r + 4.6, r, 2.75, 23.4, 14.2), (r + 4.6, r + 10, r + 7.4, 1.5, 22.0, 17.0), (r + 10, half, None, 0, 0, 0)], 12.0, 28.4)
    wide = [3.6, 5.0, 5.6, 6.4, 6.4, 5.6, 5.0, 3.6]
    f = 2 * half / sum(wide)
    joints = [-half + f * sum(wide[:j]) for j in range(len(wide) + 1)]
    tier([(s0, s1, (s0 + s1) / 2, (s1 - s0) * 0.31, 36.2, 29.8) for s0, s1 in zip(joints, joints[1:])], 28.4, 39.6)
    for G, q in faces:
        for y in (12.0, 28.4, 39.6):                                                # ledges between the storeys
            k.box(m["slab"], (2 * half, 0.4, 0.5), (0, y - 0.2, 0.15), G)
        for j, s in enumerate(joints[1:-1]):                                        # piers with a batter
            for y0, y1, d0, d1 in ((28.6, 39.4, 0.55, 0.3),) + (((12.2, 28.2, 1.5, 0.75),) if j in (2, 4) else ()):
                k.grid(RU, [[G(q * s + e, y, d) for e, d in ((-w, 0), (-w, o), (w, o), (w, 0))] for y, o, w in ((y0, d0, 0.75), (y1, d1, 0.65))], angle=20)
                k.poly(m["slab"], *[G(q * s + e, y1, d) for e, d in ((-0.65, 0), (-0.65, d1), (0.65, d1), (0.65, 0))])
        for i in range(4):                                                          # the walk: four wide flat arches, a saint in the middle of each
            s0, s1 = -half + half * i / 2, -half + half * (i + 1) / 2
            s = (s0 + s1) / 2
            k.arch(m["graf2"], G, s0, s1, 40.75, 46.4, s, (s1 - s0) / 2 - 0.75, 44.3, None, 0.7, 10, None, None, True, m["slab"], 0.3)
            k.box(m["slab"], (s1 - s0, 1.15, 0.7), (s, 39.6, -0.35), G)
            k.box(m["slab"], (1.3, 1.5, 1.1), (s, 39.7, 0.1), G)
            b.robed(G, s, 41.2, 2.5, i + (4 if q < 0 else 0))
        for y0, y1 in ((46.4, 50.0), (50.0, 53.4), (53.4, 56.4)):                    # the covered passages: painted panels, small square windows
            wall(k, m["graf"], G, -half, half, y0, y1, 0, 4)
            k.box(m["graf2"], (2 * half, 0.24, 0.24), (0, y1 - 0.24, 0.06), G)
            c = 13
            for i in range(c):
                s, e = -half + 2 * half * (i + 0.5) / c, half / c
                b.rect("graf2", G, s - e, s - e + 0.42, y0, y1, 0.03)
                b.rect("graf2", G, s + e - 0.42, s + e, y0, y1, 0.03)
                b.rect("graf2", G, s - 0.9, s + 0.9, y0 + 0.7, y1 - 0.62, 0.035)
                b.rect("graf", G, s - 0.74, s + 0.74, y0 + 0.84, y1 - 0.76, 0.045)
                b.rect("pane" if i % 3 != 2 else "graf2", G, s - 0.52, s + 0.52, y0 + 1.0, y1 - 0.95, 0.06)
                if i % 3 != 2:
                    b.rect("white", G, s - 0.03, s + 0.03, y0 + 1.0, y1 - 0.95, 0.075)
        k.box(m["slab"], (2 * half + 0.4, 0.35, 0.7), (0, 56.4, -0.1), G)
        for i in range(7):
            k.box(m["graf2"], (0.6, 0.9, 0.5), (-half + 2 * half * i / 6, 56.7, -0.2), G)
    for y, w in ((39.6, "slab"), (46.4, "slab"), (56.6, "otile2")):
        k.poly(m[w], S(-half, y, 0), S(half, y, 0), S(half, y, -T), S(-half, y, -T))
    # ---- the rock under the south front
    b.crag([(24, -192, 37, 15, 4), (6, -181, 33, 20, 1), (2, -173, 31, 21, -1), (13, -147, 31, 25, -1), (25, -122, 31, 27, -1), (33, -105, 31, 26, 0), (39, -83, 32, 22, 3), (44, -77, 34, 18, 8), (60, -76, 38, 14, 16)],
           [(-0.4, -0.9), (-0.75, -0.65), (-0.95, -0.1), (-0.9, 0.42), (-0.9, 0.42), (-0.93, 0.36), (-0.95, 0.3), (-0.7, 0.7), (0.0, 1)], 88, 21, 0.18, 1.25)
    k.bent({}, lambda x, y, z: (x - MID[0], y, z - MID[1]))
    return b.node("horni-hrad-krumlov", 10.0)


# ------------------------------------------------------------------------ St Jošt's by the bridge
def jost():
    b = Krumlov()
    k, m = b.k, b.m
    # the church, long since made into houses
    ring = [(9.4, -10.4), (6.8, 10.4), (-1.1, 10.6), (-14, 6.3), (-6.9, -9.0), (-4.2, -13.4)]
    mid, ridge = (-1.0, -1.0), [(3.0, 19.4, -4.6), (0.0, 19.4, 5.2)]
    for p, q in zip(ring, ring[1:] + ring[:1]):
        F, h = b.edge(p, q, mid)
        wall(k, m["graf2"], F, -h, h, -4, 10.4, 0, 4)
        c = max(1, round(2 * h / 3.4))
        for j in range(c):
            s = -h + 2 * h * (j + 0.5) / c
            b.painted(F, s, 1.0, 1.1, 1.7, "slab", None, (1, 1))
            if h > 5:
                b.rounded(F, s, 5.0, 8.4, 0.6, 0.0, "pane", 0.2)
            else:
                b.painted(F, s, 5.4, 1.0, 1.6, "white", None, (1, 1))
        k.cornice(m["white"], F, -h - 0.2, h + 0.2, [(0, 9.8), (0.3, 10.2), (0.36, 10.45), (0, 10.5)])
        P, Q = ((v[0] + (v[0] - mid[0]) * 0.05, 10.4, v[1] + (v[1] - mid[1]) * 0.05) for v in (p, q))
        a, e = (min(ridge, key=lambda t: math.hypot(t[0] - v[0], t[2] - v[1])) for v in (p, q))
        k.grid(m["otile2"], [[tuple(mix(mix(P[w], Q[w], j / 4), mix(a[w], e[w], j / 4), t) for w in range(3)) for j in range(5)] for t in (0, 0.5, 1)], angle=20)
    # the tower, grey fields between white strips, three storeys of windows
    H, EV, C, turn = 4.0, 26.4, (3.0, 10.6), -0.27
    mark = k.mark()
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(nx * H, nz * H, nx, nz)
        wall(k, m["grey"], F, -H, H, -4, EV, 0, 4)
        for e in (-1, 1):
            b.rect("white", F, *sorted((e * H, e * (H - 0.85))), -4, EV - 1.6, 0.06)
            b.rect("white", F, *sorted((e * 1.05, e * 1.75)), 1.0, EV - 1.8, 0.06)
        for y in (4.0, 10.8, 17.6):
            k.box(m["white"], (2 * H + 0.2, 0.42, 0.24), (0, y - 1.2, 0.06), F)
            b.rounded(F, 0, y, y + 4.4, 0.72, 0.05, "dark", 0.3)
            b.rect("brick", F, -0.95, 0.95, y - 0.42, y - 0.12, 0.09)
        b.rect("white", F, -H, H, EV - 1.9, EV, 0.05)
        for s in (-2.9, 2.9):
            b.rect("pink3", F, s - 0.42, s + 0.42, EV - 1.3, EV - 0.85, 0.075)
        for e, w, d in ((0.72, "white", 0.12), (0.5, "dark", 0.16)):                 # a round light under the bend of the cornice
            k.poly(m[w], *[F(e * math.cos(TAU * i / 14), EV - 0.95 + e * math.sin(TAU * i / 14), d) for i in range(14)])
        line = [(-H - 0.3, EV), (-1.5, EV), (-1.0, EV + 0.35), (0, EV + 0.75), (1.0, EV + 0.35), (1.5, EV), (H + 0.3, EV)]
        k.grid(m["white"], [[F(s, y + o, d) for s, y in line] for o, d in ((-0.45, 0.05), (-0.25, 0.32), (0.05, 0.42), (0.1, 0.0))], angle=30)
    # green copper: a skirt, the great bulb, the lantern, the small bulb, the needle
    E = H + 0.42
    eight = lambda r, y: [(r * math.cos(TAU * (i + 0.5) / 8), y, r * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)]  # noqa: E731
    base = [(E * u, EV + 0.1, E * v) for u, v in ((1, 0.42), (0.42, 1), (-0.42, 1), (-1, 0.42), (-1, -0.42), (-0.42, -1), (0.42, -1), (1, -0.42))]
    k.grid(m["copper"], [base, eight(4.0, EV + 0.9), eight(3.2, EV + 1.9), eight(2.75, EV + 2.9)], True, 25)
    for e in (1, -1):
        for g in (1, -1):
            k.poly(m["copper"], (e * E, EV + 0.1, g * E * 0.42), (e * E * 0.42, EV + 0.1, g * E), (e * E, EV + 0.1, g * E))
    k.turned(m["copper"], [(2.7, EV + 2.9), (3.1, EV + 3.4), (3.45, EV + 4.2), (3.45, EV + 5.1), (3.0, EV + 6.0), (2.2, EV + 6.8), (1.7, EV + 7.4), (1.6, EV + 7.9)], 16, angle=28)
    k.turned(m["copper2"], [(1.8, EV + 7.8), (1.8, EV + 8.2), (0.5, EV + 8.2)], 8, angle=30)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.turned(m["copper2"], [(0.2, EV + 8.1), (0.15, EV + 8.4), (0.15, EV + 10.3)], 5, (1.35 * math.cos(t), 0, 1.35 * math.sin(t)), angle=40)
    b.ringarch("copper", (0, 0), 1.5, 0.3, EV + 9.9, EV + 10.7, 8, 0.74, 5)
    k.turned(m["copper"], [(1.5, EV + 10.6), (1.8, EV + 10.75), (1.2, EV + 11.1), (1.05, EV + 11.5), (1.35, EV + 12.1), (1.25, EV + 12.7), (0.75, EV + 13.4), (0.4, EV + 14.0), (0.2, EV + 15.2), (0.09, EV + 17.0)], 12, angle=35)
    k.ball(m["copper2"], 0.3, (0, EV + 17.1, 0), segs=9, rings=6)
    k.pipe(m["iron"], [(0, EV + 17, 0), (0, EV + 19.4, 0)], 0.05, 5)
    k.poly(m["gold"], (0, EV + 18.3, 0), (0.9, EV + 18.4, 0.3), (0.6, EV + 18.7, 0.2), (0.9, EV + 19.0, 0.3), (0, EV + 19.0, 0))
    s, c = math.sin(turn), math.cos(turn)
    k.bent(mark, lambda x, y, z: (C[0] + x * c - z * s, y, C[1] + x * s + z * c))
    return b.node("svaty-jost-krumlov", 8.0)


# ------------------------------------------------------------------------ St Vitus's over the old town
def vitus():
    # x north, z east: the tower to the west, the choir to the east.
    b = Krumlov()
    k, m = b.k, b.m
    W, G = m["stonew"], m["slab"]
    X0, X1, Z0, Z1, EV, TOP = -11.6, 10.2, -19.6, 9.4, 17.0, 34.0
    cx, hx, hz = (X0 + X1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2

    def bay(F, s, y0, y1, half):
        b.lancet(F, s, y0, y1, half, 0.02, "pane", 0.24, 2, G)
    # ---- the nave: three naves under one steep roof
    for e in (-1, 1):
        F = facing(X1 if e > 0 else X0, (Z0 + Z1) / 2, e, 0)
        wall(k, W, F, -hz, hz, -5, EV, 0, 4)
        for i in range(5):
            bay(F, -hz + 2 * hz * (i + 0.5) / 5, 3.6, 14.6, 1.3)
        for i in range(6):
            s = -hz + 2 * hz * i / 5
            k.box(W, (0.95, 14.0, 1.7), (s, -5, 0.85), F)
            k.box(W, (0.85, 4.6, 1.1), (s, 9.0, 0.55), F)
            k.poly(G, F(s - 0.5, 9.0, 1.75), F(s + 0.5, 9.0, 1.75), F(s + 0.45, 10.4, 1.05), F(s - 0.45, 10.4, 1.05))
            k.poly(G, F(s - 0.5, 13.6, 1.15), F(s + 0.5, 13.6, 1.15), F(s + 0.45, 15.2, 0.02), F(s - 0.45, 15.2, 0.02))
        k.box(G, (2 * hz, 0.35, 0.3), (0, 2.4, 0.1), F)
        k.cornice(G, F, -hz - 0.2, hz + 0.2, [(0, EV - 0.7), (0.4, EV - 0.3), (0.45, EV), (0, EV + 0.1)])
        # its slope, with little lights in it
        x = X1 + 0.5 if e > 0 else X0 - 0.5
        k.grid(m["slate"], [[(mix(x, cx, j / 5), mix(EV - 0.1, TOP, j / 5), mix(Z0 + 0.1, Z1 - 0.1, i / 7)) for i in range(8)] for j in range(6)], angle=20)
        for i in range(6):
            s, y, d = -11.5 + 4.6 * i, mix(EV, TOP, 0.3), -hx * 0.3
            k.box(m["slate"], (0.8, 0.75, 1.2), (s, y - 0.1, d - 0.2), F)
            b.rect("dark", F, s - 0.25, s + 0.25, y + 0.05, y + 0.5, d + 0.42)
    for z, nz in ((Z0, -1), (Z1, 1)):
        F = facing(cx, z, 0, nz)
        wall(k, W, F, -hx, hx, -5, EV, 0, 4)
        k.grid(m["brick"] if nz > 0 else W, [[F(mix(-hx, hx, i / 6), EV, 0) for i in range(7)], [F(mix(-hx, hx, i / 6), EV + (TOP - EV) * (1 - abs(i / 3 - 1)), 0) for i in range(7)]], angle=20)
        for e in (-1, 1):
            k.pipe(G, [F(e * (hx + 0.4), EV - 0.2, 0.1), F(0, TOP + 0.25, 0.1)], 0.3, 4)
    # ---- the choir, lower, its roof red
    c0, c1, E2, T2 = -7.6, 5.2, 15.0, 26.0
    ch = [(c1, Z1), (c1, 20.6), (2.0, 26.2), (-4.4, 26.2), (c0, 20.6), (c0, Z1)]
    mid = ((c0 + c1) / 2, 14.0)
    for p, q in zip(ch, ch[1:]):
        F, h = b.edge(p, q, mid)
        wall(k, W, F, -h, h, -5, E2, 0, 4)
        n = 2 if h > 4.5 else 1
        for j in range(n):
            bay(F, -h + 2 * h * (j + 0.5) / n, 4.4, 12.8, 1.15)
        k.cornice(G, F, -h - 0.2, h + 0.2, [(0, E2 - 0.6), (0.35, E2 - 0.25), (0.4, E2), (0, E2 + 0.1)])
        for s in (-h, h):
            k.box(W, (0.9, 13.0, 1.5), (s, -5, 0.6), F)
            k.poly(G, F(s - 0.45, 8.0, 1.35), F(s + 0.45, 8.0, 1.35), F(s + 0.45, 11.0, 0.0), F(s - 0.45, 11.0, 0.0))
        P, Q = ((v[0] + (v[0] - mid[0]) * 0.07, E2, v[1] + (v[1] - mid[1]) * 0.05 * (v[1] > 10)) for v in (p, q))
        a, e = ((mid[0], T2, 19.6 if v[1] > 12 else Z1) for v in (p, q))
        k.grid(m["otile2"], [[tuple(mix(mix(P[w], Q[w], j / 4), mix(a[w], e[w], j / 4), t) for w in range(3)) for j in range(5)] for t in (0, 0.5, 1)], angle=20)
    k.turned(m["copper2"], [(0.5, T2 - 0.4), (0.45, T2 + 1.6), (0.7, T2 + 1.7), (0.3, T2 + 2.5), (0.42, T2 + 2.9), (0.06, T2 + 4.6)], 8, (mid[0], 0, 18.6), angle=35)
    # ---- a low chapel on the north side
    d, h = 4.6, 5.85
    F = facing(X1 + d, -3.25, 1, 0)
    wall(k, W, F, -h, h, -5, 8.2, 0, 4)
    for e in (-1, 1):
        k.poly(W, F(e * h, -5, 0), F(e * h, 8.2, 0), F(e * h, 10.6, -d), F(e * h, -5, -d))
    k.poly(m["slate"], F(-h - 0.3, 8.0, 0.4), F(h + 0.3, 8.0, 0.4), F(h + 0.3, 10.8, -d), F(-h - 0.3, 10.8, -d))
    for s in (-3, 3):
        bay(F, s, 1.6, 6.6, 0.9)
    # ---- the tower: square below, eight-sided above, white with red edges
    tx, tz, H = -0.9, -23.0, 3.7
    for nx, nz in ((1, 0), (-1, 0), (0, -1)):
        F = facing(tx + nx * H, tz + nz * H, nx, nz)
        wall(k, W, F, -H, H, -5, 14.0, 0, 4)
        b.quoins(F, H, 0, 13.6)
        k.box(G, (2 * H + 0.3, 0.4, 0.4), (0, 13.8, 0.1), F)
        if nz:                                                                      # the west door
            k.box(W, (4.2, 5.6, 0.9), (0, -0.5, 0.45), F)
            k.poly(m["brown"], *ogive(F, 0, -0.5, 4.0, 1.15, 0.93, 5))
            k.grid(G, [ogive(F, 0, -0.5, 4.0 + g * 1.3, 1.15 + g, 0.95 + u, 5) for g, u in ((0, 0), (0.1, 0.16), (0.45, 0.16), (0.5, 0))], angle=30)
            k.poly(m["slate"], F(-2.4, 5.0, 1.1), F(2.4, 5.0, 1.1), F(1.8, 6.4, 0), F(-1.8, 6.4, 0))
            bay(F, 0, 7.6, 12.6, 0.8)
        else:                                                                       # where the porch joins the nave
            wall(k, W, F, *sorted((nx * H, nx * (H + 0.3))), -5, 14.0, 0, 4)
    k.poly(G, (tx - H, 14.0, tz - H), (tx + H, 14.0, tz - H), (tx + H, 14.0, tz + H), (tx - H, 14.0, tz + H))
    O, r, Y = (tx, 0, tz), 3.6, 35.0  # noqa: E741
    side = 2 * r * math.tan(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        F = around(a, r, 0, tx, tz)
        wall(k, W, F, -side / 2, side / 2, 14.0, Y, 0, 3.5)
        for e in (-1, 1):
            b.rect("brick", F, *sorted((e * side / 2, e * (side / 2 - 0.26))), 14.3, Y, 0.03)
        for y in (15.6, 22.0, 28.4):
            b.lancet(F, 0, y + 0.6, y + 4.4, 0.62, 0.02, "stonew" if i % 2 else "dark", 0.2, 0, m["brick"])
            k.box(m["brick"], (side + 0.1, 0.24, 0.24), (0, y - 0.3, 0.06), F)
            k.box(G, (side + 0.2, 0.26, 0.36), (0, y - 0.06, 0.08), F)
        if i % 2 == 0:                                                              # clock faces, a sharp gable over each
            b.dial(F, 0, 33.9, 0.74, 0.06)
            k.poly(W, F(-side / 2, Y, 0.02), F(side / 2, Y, 0.02), F(0, Y + 4.6, 0.02))
            b.rect("dark", F, -0.22, 0.22, Y + 0.7, Y + 2.0, 0.05)
            for e in (-1, 1):
                k.pipe(m["copper2"], [F(e * (side / 2 + 0.1), Y - 0.1, 0.05), F(0, Y + 4.8, 0.05)], 0.16, 4)
                k.poly(m["copper"], F(e * side / 2, Y, 0), F(0, Y + 4.6, 0), F(0, Y + 4.6, -2.0))
        q = r / math.cos(math.pi / 8)
        x, z = tx + q * math.cos(a + TAU / 16), tz + q * math.sin(a + TAU / 16)
        k.box(W, (0.5, 2.4, 0.5), (x, Y - 0.6, z))                                   # pinnacles on the corners
        k.turned(m["copper"], [(0.42, Y + 1.8), (0.22, Y + 3.0), (0.04, Y + 4.8)], 4, (x, 0, z), angle=30)
    k.turned(m["slate"], [(3.6, Y + 0.2), (2.3, Y + 4.2), (1.7, Y + 7.4), (1.35, Y + 9.6), (1.5, Y + 9.8), (1.05, Y + 11.4), (0.55, Y + 15.0), (0.14, Y + 18.6)], 8, O, turn=TAU / 16, angle=30)
    k.ball(m["gold"], 0.3, (tx, Y + 18.8, tz), segs=9, rings=6)
    k.pipe(m["iron"], [(tx, Y + 18.8, tz), (tx, Y + 21.2, tz)], 0.07, 5)
    k.pipe(m["iron"], [(tx, Y + 20.4, tz - 0.6), (tx, Y + 20.4, tz + 0.6)], 0.06, 5)
    return b.node("svaty-vit-krumlov", 9.0)


BUILD = {"hradek-krumlov": hradek, "horni-hrad-krumlov": horni, "svaty-jost-krumlov": jost, "svaty-vit-krumlov": vitus}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

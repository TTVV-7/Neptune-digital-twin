"""Meteora for City Drive, as europe.py: the monasteries on their pillars of rock ( the Great Meteoron, Varlaam, Roussanou, the Holy Trinity, St Stephen's )
and a stand of bare pillars between them.
  python europe_meteora.py OUT id...    ( one id a run; x east, z south; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_matera import Matera  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import facing  # noqa: E402


def paints():
    # grey-brown conglomerate streaked black by the rain, warm monastery stone, deep red tile
    return {
        "lime": mat("me_stone", 0xC7AE84, 0.95), "lime2": mat("me_trim", 0xE0CFA8, 0.92), "lime3": mat("me_old", 0xAC9470, 0.96),
        "rock": mat("me_rock", 0x9A8E7C, 0.98), "rock2": mat("me_rock2", 0x7F7566, 0.98), "rock3": mat("me_rock3", 0x5E574D, 0.98), "moss": mat("me_scrub", 0x55662F, 0.98),
        "tile": mat("me_tile", 0xA8503A, 0.9), "tile2": mat("me_tile2", 0x8F4130, 0.9), "wood": mat("me_wood", 0x6A452C, 0.85), "dark": mat("me_dark", 0x1E1A14, 0.95), "white": mat("me_plaster", 0xE7DFCB, 0.93),
    }


class Meteora(Matera):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["lime"], self.m["lime2"]

    def pillar(self, cx, cz, rx, rz, h, seed, n=34, rows=14, base=-30.0, waist=0.22, rough=0.13, bushes=30, dome=False):
        """A pillar of rock: near upright, swelling at the foot, its sides run down with dark streaks, its top flat."""
        rnd = random.Random(seed)
        beat = [rnd.uniform(-1, 1) for _ in range(n)]
        dark = [rnd.random() for _ in range(n)]
        grid = []
        for j in range(rows):
            t = j / (rows - 1)
            spread = 1.0 + waist * (1 - t) ** 2.4 - 0.05 * math.sin(t * math.pi * 3 + seed)
            row = []
            for i in range(n):
                a = TAU * i / n
                q = spread * (1 + rough * beat[i] * (1 - 0.6 * (j == rows - 1)) + rough * 0.6 * rnd.uniform(-1, 1) + 0.07 * math.sin(3 * a + seed) * (1 - t * 0.5))
                y = mix(base, h, t) + (rnd.uniform(-1.0, 1.0) if 0 < j < rows - 1 else 0)
                row.append((cx + math.cos(a) * rx * q, y, cz + math.sin(a) * rz * q))
            grid.append(row)
        if dome:                                                                           # a bare one is worn round at the head
            last = grid[-1]
            for shrink, up in ((0.86, 0.18), (0.6, 0.32), (0.3, 0.4)):
                grid.append([(cx + (x - cx) * shrink, y + up * rx + rnd.uniform(-0.6, 0.6), cz + (z - cz) * shrink) for x, y, z in last])
        sets = {}
        for j in range(len(grid) - 1):
            for i in range(n):
                i2 = (i + 1) % n
                a, b, c, d = grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]
                v = dark[i] * 0.7 + rnd.random() * 0.3
                mm = "rock3" if v < 0.16 else "rock2" if v < 0.45 else "rock"
                sets.setdefault(mm, []).extend([(a, b, c), (a, c, d)])
        top = grid[-1]
        for i in range(n):
            sets.setdefault("rock", []).append((top[i], top[(i + 1) % n], (cx, h + 0.4 + (0.45 * rx if dome else 0), cz)))
        for mm, tris in sets.items():
            seen = {}
            faces = [tuple(seen.setdefault(p, len(seen)) for p in t) for t in tris]
            self.k.add(self.m[mm], list(seen), faces, 30)
        for _ in range(bushes):                                                            # scrub on ledges, thick at the foot
            j, i = int(rows * rnd.random() ** 2), rnd.randrange(n)
            x, y, z = grid[min(j, rows - 1)][i]
            r = rnd.uniform(0.6, 1.6)
            self.k.ball(self.m["moss"], r, (x, y, z), (1, 0.75, 1), 6, 4)

    def house(self, cx, cz, w, d, y, tall, turn=0.0, roof=True, floors=2, gallery=False, wall_m="lime"):
        """A monastery range: stone walls, rows of small windows, a low tiled hip roof."""
        k, m = self.k, self.m
        ca, sa = math.cos(turn), math.sin(turn)
        P = lambda x, z: (cx + x * ca - z * sa, cz + x * sa + z * ca)  # noqa: E731
        corners = [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)]
        for i in range(4):
            a, b = corners[i], corners[(i + 1) % 4]
            F, h = self.edge(a, b, (cx, cz))
            wall(k, m[wall_m], F, -h, h, y - 2.0, y + tall, 0, 3.0)
            for f in range(floors):
                yy = y + 1.0 + f * (tall / floors)
                for j in range(max(1, int(2 * h / 2.6))):
                    s = -h + (j + 0.5) * 2 * h / max(1, int(2 * h / 2.6))
                    self.arched(F, s, yy, 0.34, yy + 0.8, sill=False, edge=0.12)
            if gallery and i == 0:
                k.box(m["wood"], (2 * h - 0.6, 0.22, 1.3), (0, y + tall - 2.7, 0.65), F)
                k.box(m["wood"], (2 * h - 0.6, 0.12, 0.1), (0, y + tall - 1.6, 1.25), F)
                for j in range(int(2 * h / 1.6)):
                    k.box(m["wood"], (0.14, 2.5, 0.14), (-h + 0.5 + j * 1.6, y + tall - 2.5, 1.22), F)
        if roof:
            y1 = y + tall
            over = 0.5
            eave = [P(-w / 2 - over, -d / 2 - over), P(w / 2 + over, -d / 2 - over), P(w / 2 + over, d / 2 + over), P(-w / 2 - over, d / 2 + over)]
            run = max(0.0, (w - d) / 2)
            e, f = P(-run, 0), P(run, 0)
            ry = y1 + min(w, d) * 0.28
            X = lambda p, yy: (p[0], yy, p[1])  # noqa: E731
            k.poly(m["tile"], X(eave[0], y1), X(eave[1], y1), X(f, ry), X(e, ry))
            k.poly(m["tile"], X(eave[2], y1), X(eave[3], y1), X(e, ry), X(f, ry))
            k.poly(m["tile2"], X(eave[3], y1), X(eave[0], y1), X(e, ry))
            k.poly(m["tile2"], X(eave[1], y1), X(eave[2], y1), X(f, ry))

    def church(self, cx, cz, y, s=1.0):
        """A cross-shaped church with its eight-sided drum and tiled cap."""
        k, m = self.k, self.m
        self.house(cx, cz, 10 * s, 6 * s, y, 5.5 * s, 0.0, True, 1, wall_m="lime3")
        self.house(cx, cz, 5 * s, 9 * s, y, 5.5 * s, 0.0, True, 1, wall_m="lime3")
        for dx, r, tall in ((0.0, 2.2 * s, 4.0 * s), (-3.6 * s, 1.3 * s, 2.6 * s)):
            top = y + 5.5 * s
            for i in range(8):
                a, b = TAU * (i + 0.5) / 8, TAU * (i + 1.5) / 8
                F, h = self.edge((cx + dx + r * math.cos(a), cz + r * math.sin(a)), (cx + dx + r * math.cos(b), cz + r * math.sin(b)), (cx + dx, cz))
                wall(k, m["lime2"], F, -h, h, top, top + tall, 0, 2.0)
                self.arched(F, 0, top + tall * 0.3, h * 0.28, top + tall * 0.68, sill=False, edge=0.08)
            k.turned(m["tile"], [(r * 1.18, 0), (r * 0.9, r * 0.45), (r * 0.5, r * 0.75), (0.08, r * 0.92)], 8, (cx + dx, top + tall, cz), angle=40)
            self.cross(m["dark"], cx + dx, top + tall + r * 0.9, cz, 0.9 * s)

    def cypress(self, x, y, z, h):
        self.k.turned(self.m["moss"], [(0.15, 0), (h * 0.11, h * 0.25), (h * 0.09, h * 0.6), (0.05, h)], 7, (x, y, z), angle=40)

    def parapet(self, cx, cz, rx, rz, y, n=26, tall=2.2, seed=1):
        """The wall round the rim of the rock."""
        for i in range(n):
            a, b = TAU * i / n, TAU * (i + 1) / n
            p, q = (cx + rx * math.cos(a), cz + rz * math.sin(a)), (cx + rx * math.cos(b), cz + rz * math.sin(b))
            F, h = self.edge(p, q, (cx, cz))
            wall(self.k, self.W, F, -h - 0.15, h + 0.15, y - 3.0, y + tall, 0, 2.0)
            self.k.box(self.Q, (2 * h + 0.3, 0.25, 0.55), (0, y + tall, -0.1), F)


def place(seed, rx, rz, h, build, extra=(), reach=8.0, name=""):
    b = Meteora()
    b.pillar(0, 0, rx, rz, h, seed, 40, 16)
    for cx, cz, erx, erz, eh, es in extra:
        b.pillar(cx, cz, erx, erz, eh, es, 24, 12)
    build(b, h)
    return b.node(name, reach)


def great_meteoron():
    def top(b, y):
        b.parapet(0, 0, 21.0, 16.0, y, 30, 2.6)
        b.house(-9, -8, 20, 7, y, 9.0, 0.08, floors=3, gallery=True)
        b.house(11, -7, 14, 8, y, 7.5, -0.12)
        b.house(-13, 4, 8, 14, y, 7.0, 0.05)
        b.house(12, 7, 13, 7, y, 6.0, 0.2, wall_m="white")
        b.church(1.0, 2.5, y, 1.15)
        b.house(17.5, 0, 5, 5, y, 13.0, 0.0, floors=4)                                      # the tower with the net hoist
        for x, z in ((-4, 11), (-1, 12.5), (6, 11.5), (-17, -2)):
            b.cypress(x, y, z, 7.0)
    return place(21, 24.0, 19.0, 34.0, top, [(-25, 9, 9, 8, 20.0, 5), (22, 12, 7, 7, 14.0, 6)], 10.0, "great-meteoron")


def varlaam():
    def top(b, y):
        b.parapet(0, 0, 17.0, 13.0, y, 26, 2.4)
        b.house(-4, -6, 19, 7, y, 8.5, 0.0, floors=3, gallery=True)
        b.house(10, 3, 7, 12, y, 7.0, 0.15)
        b.house(-11, 4, 9, 8, y, 6.0, -0.2, wall_m="white")
        b.church(0.0, 3.5, y, 0.9)
        b.house(14, -5, 4.5, 4.5, y, 10.0, 0.0, floors=3)
        for x, z in ((-6, 10), (7, 10)):
            b.cypress(x, y, z, 6.0)
    return place(33, 19.0, 15.0, 36.0, top, [(21, 8, 8, 9, 22.0, 9)], 9.0, "varlaam-meteora")


def roussanou():
    def top(b, y):
        # one tall block of a convent, filling its narrow rock from edge to edge
        b.house(0, 0, 15, 12, y, 9.5, 0.0, floors=3)
        b.house(0, -0.5, 16.5, 7, y, 6.5, 0.0, False, 2, True)
        b.church(1.0, 0.0, y + 6.0, 0.55)
        b.house(-8.5, 1, 5, 7, y - 1.0, 7.0, 0.1)
        b.cypress(8.8, y - 1, 4, 5.0)
    return place(47, 10.5, 9.0, 34.0, top, [(-13, 6, 5, 5, 16.0, 11)], 7.0, "roussanou-meteora")


def holy_trinity():
    def top(b, y):
        b.parapet(0, 0, 12.5, 10.5, y, 20, 2.0)
        b.house(-3, -4, 14, 6, y, 6.5, 0.0, floors=2, gallery=True)
        b.house(7, 3, 6, 8, y, 5.5, 0.25)
        b.church(-2.0, 3.0, y, 0.75)
        for x, z in ((3, 7), (9, -3)):
            b.cypress(x, y, z, 5.0)
    return place(59, 14.0, 12.0, 42.0, top, [(-17, 7, 6, 6, 24.0, 13)], 8.0, "holy-trinity-meteora")


def st_stephen():
    def top(b, y):
        b.parapet(0, 0, 18.0, 12.0, y, 28, 2.4)
        b.house(-7, -5, 16, 7, y, 7.0, 0.0, floors=2)
        b.house(9, -4, 12, 7, y, 6.0, 0.1, wall_m="white")
        b.house(12, 4, 6, 7, y, 8.0, 0.0, floors=3)
        b.church(-3.0, 3.0, y, 1.05)
        for x, z in ((-13, 4), (4, 8), (-10, 8)):
            b.cypress(x, y, z, 7.0)
    return place(71, 21.0, 14.0, 24.0, top, [(-23, -7, 7, 7, 14.0, 15)], 9.0, "st-stephen-meteora")


def spires():
    b = Meteora()
    for i, (x, z, rx, rz, h) in enumerate(((0, 0, 11, 10, 84), (21, 8, 8, 7, 62), (-19, 10, 9, 8, 54), (9, -20, 7, 7, 44), (-8, -16, 5, 5, 66), (30, -10, 6, 6, 38), (-30, -6, 8, 7, 36))):
        b.pillar(x, z, rx, rz, h, 90 + i, 30, 15, waist=0.34, bushes=22, dome=True)
    return b.node("spires-meteora", 12.0)


BUILD = {"great-meteoron": great_meteoron, "varlaam-meteora": varlaam, "roussanou-meteora": roussanou, "holy-trinity-meteora": holy_trinity, "st-stephen-meteora": st_stephen, "spires-meteora": spires}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

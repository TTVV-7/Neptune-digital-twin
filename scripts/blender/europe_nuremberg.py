"""Nuremberg's old town for City Drive, as europe.py: the castle's round tower and its palace, Dürer's house, the gate by it, the Weinstadel, the hospital over the river.
  python europe_nuremberg.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_krumlov import Krumlov  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import facing  # noqa: E402


def paints():
    return {
        "nst": mat("nu_stone", 0xB28E70, 0.95), "nst2": mat("nu_old", 0x96765F, 0.96), "nst3": mat("nu_wall", 0xA77660, 0.95), "npale": mat("nu_pale", 0xC4A583, 0.94), "ndark": mat("nu_base", 0x7E6754, 0.97),
        "ntr": mat("nu_trim", 0xBE9F80, 0.94), "ntr2": mat("nu_trim2", 0x9D7E66, 0.95), "blk": mat("nu_sand", 0xC39C7C, 0.95), "blk2": mat("nu_sand2", 0x8C6A57, 0.96), "blk3": mat("nu_sand3", 0xA9684F, 0.95),
        "ntile": mat("nu_tile", 0xA04E36, 0.9), "ntile2": mat("nu_tile2", 0x7F4636, 0.92), "ntile3": mat("nu_tile3", 0x6A4A3E, 0.93), "ncop": mat("nu_copper", 0x7DB29A, 0.6, 0.15), "ncop2": mat("nu_copper2", 0x5B8674, 0.7, 0.15),
        "cream": mat("nu_cream", 0xF0E2BD, 0.92), "white": mat("nu_white", 0xF1EDE3, 0.92), "red": mat("nu_redwood", 0x7E2A22, 0.86), "red2": mat("nu_redwood2", 0x9A3226, 0.86), "brn": mat("nu_wood", 0x4C3126, 0.9), "brn2": mat("nu_wood2", 0x6B4630, 0.9),
        "board": mat("nu_wash", 0x8D949A, 0.85), "nrock": mat("nu_rock", 0x9A7560, 0.98), "nrock2": mat("nu_rock2", 0x7E6150, 0.98), "moss": mat("nu_turf", 0x5E6B34, 1.0), "gold": mat("nu_gilt", 0xE0B040, 0.3, 0.85), "flag": mat("nu_flag", 0xB82A2A, 0.8),
        "nblue": mat("nu_shutter", 0x2F4A78, 0.7), "leafy": mat("nu_leaf", 0x4E7337, 1.0),
    }


class Noris(Krumlov):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["nst"], self.m["ntr"]

    # ---- stone
    def speckle(self, F, s0, s1, y0, y1, n, seed=1, ms=("blk", "blk2", "blk3"), h=0.55, d=0.02):
        """The odd block of another colour in a sandstone wall."""
        rnd = random.Random(seed)
        laid = {}
        for _ in range(n):
            w, row = rnd.uniform(0.35, 0.95), int(rnd.uniform(0, (y1 - y0) / h - 1))
            s, y = rnd.uniform(s0 + w, s1 - w), y0 + h * row
            if any(abs(s - a) < w + b + 0.05 for a, b in laid.get(row, ())):
                continue
            laid.setdefault(row, []).append((s, w))
            self.rect(rnd.choice(ms), F, s - w, s + w, y + 0.03, y + h - 0.03, d + 0.01)

    def opening(self, F, s, y, w, h, q="ntr", d=0.0, bars=(1, 2), back="pane"):
        """A window in a stone frame: s its middle, w and h its glass."""
        self.rect(q, F, s - w / 2 - 0.16, s + w / 2 + 0.16, y - 0.18, y + h + 0.16, d + 0.03)
        self.rect(back, F, s - w / 2, s + w / 2, y, y + h, d + 0.05)
        for i in range(1, bars[0] + 1):
            c = s - w / 2 + w * i / (bars[0] + 1)
            self.rect("sash", F, c - 0.035, c + 0.035, y, y + h, d + 0.065)
        for i in range(1, bars[1] + 1):
            c = y + h * i / (bars[1] + 1)
            self.rect("sash", F, s - w / 2, s + w / 2, c - 0.03, c + 0.03, d + 0.065)

    # ---- timber
    def timbered(self, F, s0, s1, ys, n, timber="red", fill="cream", win=(0.95, 1.35), breast=0.95, skip=(), look="k", shut=None, d=0.0, seed=1):
        """Storeys of posts, rails and braces between the heights in ys; a window in each of n bays but those in skip ( (storey, bay) )."""
        k, m = self.k, self.m
        T, rnd = m[timber], random.Random(seed)
        gap = (s1 - s0) / n
        for j, (y0, y1) in enumerate(zip(ys, ys[1:])):
            wall(k, m[fill], F, s0, s1, y0, y1, d, 4)
            for y, w, e in ((y0 + 0.13, 0.28, 0.1), (y1 - 0.11, 0.24, 0.08), (y0 + breast, 0.18, 0.06), (y0 + breast + win[1] + 0.18, 0.18, 0.06)):
                self.bar(F, (s0, y), (s1, y), w, e, T, d)
            for i in range(n + 1):
                s = s0 + gap * i + (0.12 if i == 0 else -0.12 if i == n else 0)
                self.bar(F, (s, y0), (s, y1), 0.24, 0.07, T, d)
            for i in range(n):
                a, c = s0 + gap * i, s0 + gap * (i + 1)
                mid = (a + c) / 2
                if (j, i) in skip:
                    e = 1 if i < n / 2 else -1
                    p, q = (a, c) if e > 0 else (c, a)
                    self.bar(F, (p + e * 0.15, y0 + 0.2), (q - e * 0.1, y1 - 0.25), 0.2, 0.06, T, d)
                    continue
                w = min(win[0], gap - 0.5)
                for e in (-1, 1):
                    self.bar(F, (mid + e * (w / 2 + 0.1), y0 + breast), (mid + e * (w / 2 + 0.1), y0 + breast + win[1] + 0.2), 0.16, 0.06, T, d)
                self.window(F, mid, y0 + breast + 0.1, w, win[1], d + 0.01, m["sash"], (1, 2), False)
                if shut and gap > w + 1.3:
                    for e in (-1, 1):
                        c0 = mid + e * (w / 2 + 0.45)
                        self.rect(shut[0], F, c0 - 0.25, c0 + 0.25, y0 + breast + 0.1, y0 + breast + 0.1 + win[1], d + 0.09)
                        self.rect(shut[1], F, c0 - 0.25, c0 + 0.25, y0 + breast + 0.1 + win[1] * 0.3, y0 + breast + 0.1 + win[1] * 0.7, d + 0.1)
                if look == "x" or (look == "mix" and rnd.random() < 0.5):
                    self.bar(F, (a + 0.1, y0 + 0.2), (c - 0.1, y0 + breast), 0.15, 0.05, T, d)
                    self.bar(F, (c - 0.1, y0 + 0.2), (a + 0.1, y0 + breast), 0.15, 0.05, T, d)
                elif look:
                    for e in (-1, 1):
                        self.bar(F, (mid + e * 0.12, y0 + 0.2), (mid + e * (gap / 2 - 0.12), y0 + breast), 0.16, 0.05, T, d)

    def framed(self, F, half, y0, apex, rows, timber="red", fill="cream", d=0.0, wins=(), win=(0.7, 0.95), step=1.3, clip=None):
        """A gable's triangle of plaster and timber: rows the heights of its rails, wins ( s, y ); clip: where a half hip cuts it off."""
        k, m = self.k, self.m
        T = m[timber]
        at = lambda y: half * (apex - y) / (apex - y0)  # noqa: E731
        top = clip or apex
        k.poly(m[fill], F(-half, y0, d), F(half, y0, d), F(at(top), top, d), F(-at(top), top, d)) if clip else k.poly(m[fill], F(-half, y0, d), F(half, y0, d), F(0, apex, d))
        ys = [y0, *rows, top]
        for j, y in enumerate(ys[:-1]):
            h = at(y) - 0.08
            self.bar(F, (-h, y + 0.12), (h, y + 0.12), 0.24, 0.08, T, d)
            up = ys[j + 1]
            n = max(1, round(2 * at(up) / step)) if at(up) > 0.5 else 0
            for i in range(n + 1) if n else ():
                s = mix(-at(up) + 0.1, at(up) - 0.1, i / n)
                self.bar(F, (s, y), (s, up), 0.17, 0.06, T, d)
            for e in (-1, 1):
                if at(up) > 1.2:
                    self.bar(F, (e * (at(up) - 0.1), y + 0.2), (e * (at(up) - step), up), 0.16, 0.05, T, d)
        for e in (-1, 1):
            self.bar(F, (e * (half - 0.12), y0), (e * at(top), top), 0.26, 0.1, T, d)
        for s, y in wins:
            self.window(F, s, y, win[0], win[1], d + 0.02, m["sash"], (1, 1), False)

    # ---- roofs
    def shed(self, F, s, y, d, w=1.3, h=0.75, deep=2.2, roof="ntile2", face="brn2"):
        """A long low dormer with one sloping lid: its foot at ( s, y ), d in from the wall."""
        k, m = self.k, self.m
        y, h = y + 0.12, h * 1.35
        self.rect(face, F, s - w / 2, s + w / 2, y, y + h, -d)
        self.rect("dark", F, s - w * 0.36, s + w * 0.36, y + 0.16, y + h - 0.12, -d + 0.02)
        for e in (-1, 1):
            k.poly(m[face], F(s + e * w / 2, y, -d), F(s + e * w / 2, y + h, -d), F(s + e * w / 2, y + h + 0.3, -d - deep * 0.7))
        k.poly(m[roof], F(s - w / 2 - 0.18, y + h - 0.06, -d + 0.28), F(s + w / 2 + 0.18, y + h - 0.06, -d + 0.28), F(s + w / 2 + 0.1, y + h + deep * 0.34, -d - deep), F(s - w / 2 - 0.1, y + h + deep * 0.34, -d - deep))

    def saddle(self, x0, x1, z0, z1, y0, y1, m="ntile2", along="x", over=0.5, hips=(0.0, 0.0), walls=None, clip=(0.0, 0.0)):
        """A steep roof on a box; hips: how far in the ridge stops at each end; clip: how much of each gable's height a half hip takes; walls: the gables' own stuff."""
        k, M = self.k, self.m[m]
        if along == "x":
            P = lambda u, v, y: (u, y, v)  # noqa: E731
            u0, u1, v0, v1 = x0, x1, z0, z1
        else:
            P = lambda u, v, y: (v, y, u)  # noqa: E731
            u0, u1, v0, v1 = z0, z1, x0, x1
        c, w = (v0 + v1) / 2, (v1 - v0) / 2
        o = [over if not h else over for h in hips]
        a, b = u0 - o[0], u1 + o[1]
        drop = (y1 - y0) / w * over
        low = y0 - drop * 0.75
        for e in (-1, 1):
            n = max(1, round((b - a) / 5))
            rows = []
            for t in (0, 0.5, 1):
                ends = []
                for i, (u, h, q) in enumerate(((a, hips[0], clip[0]), (b, hips[1], clip[1]))):
                    s = 1 if i == 0 else -1
                    if h:
                        ends.append(u + s * (h + over) * t)
                    elif q and t > 1 - q:
                        ends.append(u + s * (t - 1 + q) * (y1 - y0) * 0.62)
                    else:
                        ends.append(u)
                rows.append([P(mix(ends[0], ends[1], i / n), c + e * (w + over) * (1 - t), mix(low, y1, t)) for i in range(n + 1)])
            for i, (u, q) in enumerate(((a, clip[0]), (b, clip[1]))):               # the corner of a half hip falls between rows: draw it plainly
                if q:
                    s = 1 if i == 0 else -1
                    t = 1 - q
                    k.poly(M, P(u, c + e * (w + over) * q, mix(low, y1, t)), P(u + s * q * (y1 - y0) * 0.62, c, y1), P(u, c, mix(low, y1, t)))
            k.grid(M, rows, angle=15)
        for i, (u, h) in enumerate(((a, hips[0]), (b, hips[1]))):
            if h:
                s = 1 if i == 0 else -1
                k.poly(M, P(u, c - w - over, low), P(u, c + w + over, low), P(u + s * (h + over), c, y1))
        for i, (u, h, q) in enumerate(((u0, hips[0], clip[0]), (u1, hips[1], clip[1]))):
            if walls and not h:
                t = 1 - q
                k.poly(self.m[walls], P(u, c - w, y0), P(u, c + w, y0), P(u, c + w * (1 - t), mix(y0, y1, t)), P(u, c - w * (1 - t), mix(y0, y1, t))) if q else k.poly(self.m[walls], P(u, c - w, y0), P(u, c + w, y0), P(u, c, y1))
        k.pipe(M, [P(a + (hips[0] + over if hips[0] else clip[0] * (y1 - y0) * 0.62), c, y1), P(b - (hips[1] + over if hips[1] else clip[1] * (y1 - y0) * 0.62), c, y1)], 0.16, 6)

    def peak(self, corners, y0, y1, m="ntile", over=0.5, bow=0.0):
        """A pyramid on a run of corners, flaring at its feet."""
        k = self.k
        n = len(corners)
        cx, cz = sum(p[0] for p in corners) / n, sum(p[1] for p in corners) / n
        r = max(math.dist(p, (cx, cz)) for p in corners)
        rows = [((r + over * 1.4) / r, y0 - 0.25), (0.86, y0 + (y1 - y0) * (0.12 + bow * 0.2)), (0.45, y0 + (y1 - y0) * (0.55 - bow)), (0.0, y1)]
        k.grid(self.m[m], [[(cx + (x - cx) * q, y, cz + (z - cz) * q) for x, z in corners] for q, y in rows], True, 15)
        k.poly(self.m["brn"], *[(cx + (x - cx) * rows[0][0], y0 - 0.26, cz + (z - cz) * rows[0][0]) for x, z in corners])

    def vane(self, x, y, z, tall=2.4, ball=0.32, flag=True, m="ncop"):
        k = self.k
        k.pipe(self.m["iron"], [(x, y - 0.6, z), (x, y + tall, z)], 0.05, 5)
        k.ball(self.m[m], ball, (x, y + ball * 0.6, z), segs=8, rings=6)
        if flag:
            k.box(self.m["gold"], (0.7, 0.34, 0.04), (x + 0.38, y + tall * 0.75, z))

    def vault(self, F, s, y, half, spring, d=0.0, q="ntr2", w=0.5, back="dark", n=8, rise=1.0, stones=True):
        """A dark round-headed way in, its ring of stones drawn proud of the wall."""
        k = self.k
        run = lambda r, dd: [F(s - r, y, dd), *[F(s - r * math.cos(math.pi * i / n), spring + (r - (r - half) * 0.0) * rise * math.sin(math.pi * i / n), dd) for i in range(n + 1)], F(s + r, y, dd)]  # noqa: E731
        k.poly(self.m[back], *run(half, d + 0.03))
        k.grid(self.m[q], [run(half, d + 0.03), run(half, d + 0.14), run(half + w, d + 0.12), run(half + w, d)], angle=25)


# ------------------------------------------------------------------------ the Sinwell Tower, on its rock, and the house over the deep well
def sinwell():
    # heading 0: x north, z east; 0 the tower's middle, y 0 the court's paving.
    b = Noris()
    k, m = b.k, b.m
    C = (0.0, 0.0)
    rnd = random.Random(7)
    # the rock under it, red and broken
    n = 26
    prof = ((11.2, -3.0), (10.4, -0.4), (9.3, 0.9), (8.6, 2.3), (7.4, 3.1), (6.5, 3.9), (5.6, 4.3))
    bump = [[rnd.uniform(0.86, 1.12) for _ in range(n)] for _ in prof]
    rows = [[(r * (bump[i][j] if 0 < i < 5 else 1) * math.cos(TAU * j / n) * (1.0 if math.sin(TAU * j / n) < 0.2 else 0.93), y + (rnd.uniform(-0.35, 0.35) if 0 < i < 6 else 0), r * (bump[i][j] if 0 < i < 5 else 1) * math.sin(TAU * j / n)) for j in range(n)] for i, (r, y) in enumerate(prof)]
    k.grid(m["nrock"], rows[:5], True, 12)
    k.grid(m["nrock2"], rows[4:], True, 12)
    for _ in range(26):
        a, r = rnd.uniform(0, TAU), rnd.uniform(7.0, 9.6)
        k.ball(m["moss"], rnd.uniform(0.35, 0.8), (r * math.cos(a), 4.6 - (r - 6) * 0.95, r * math.sin(a)), (1.3, 0.45, 1.3), 7, 4)
    # the shaft: rough blocks, swelling in rings under its head
    k.turned(m["nst2"], [(6.5, 3.0), (6.25, 4.4), (6.05, 5.2), (5.85, 9), (5.72, 14), (5.62, 19), (5.6, 23.4)], 40, (0, 0, 0), angle=40)
    k.turned(m["nst"], [(5.6, 23.4), (5.78, 23.7), (5.76, 24.5), (5.98, 24.8), (5.96, 25.6), (6.2, 25.9), (6.18, 26.7), (6.44, 27.0), (6.44, 30.2)], 40, (0, 0, 0), angle=24)
    for i in range(330):                                                                     # its blocks, no two alike
        y = 4.6 + 0.62 * rnd.randrange(0, 41)
        r = 5.6 if y > 19 else mix(5.98, 5.6, (y - 5) / 15)
        if 23.0 < y < 27.4 or y > 29.4:
            continue
        r = 6.44 if y >= 27.4 else r
        b.patch(rnd.choice(("blk", "blk2", "blk3", "ndark", "ntr")), C, rnd.uniform(0, TAU), rnd.uniform(0.35, 0.75), y + 0.05, y + 0.57, r + 0.05, 2)
    for a, ys in ((0.4, (9, 15.5, 21)), (2.4, (12, 18.5)), (4.1, (8, 14, 20)), (5.4, (11, 17.5))):
        for y in ys:
            F = facing(math.cos(a) * 5.72, math.sin(a) * 5.72, math.cos(a), math.sin(a))
            b.rect("ntr", F, -0.4, 0.4, y - 0.2, y + 1.3, 0.12)
            b.rect("dark", F, -0.18, 0.18, y, y + 1.1, 0.14)
    # the wooden walk round its head
    k.turned(m["brn2"], [(6.4, 30.0), (6.95, 30.2), (6.95, 30.55), (6.75, 30.6)], 40, (0, 0, 0), angle=25)
    k.turned(m["board"], [(6.72, 30.55), (6.72, 33.3)], 24, (0, 0, 0), angle=30)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        F = facing(math.cos(a) * 6.68, math.sin(a) * 6.68, math.cos(a), math.sin(a))
        b.rect("dark", F, -0.55, 0.55, 31.5, 32.7, 0.06)
        for s in (-0.55, 0.0, 0.55):
            b.rect("brn2", F, s - 0.07, s + 0.07, 31.4, 32.8, 0.08)
    k.turned(m["brn"], [(7.75, 32.95), (6.7, 33.35)], 32, (0, 0, 0), angle=30)
    k.turned(m["ntile"], [(7.8, 33.0), (6.9, 33.9), (5.6, 35.2), (4.5, 36.6), (4.05, 37.5)], 32, (0, 0, 0), angle=30)
    k.turned(m["ncop"], [(4.1, 37.4), (4.1, 37.8), (3.85, 37.95), (3.85, 40.2), (4.2, 40.35), (4.2, 40.6)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        F = facing(math.cos(a) * 3.56, math.sin(a) * 3.56, math.cos(a), math.sin(a))
        for s in (-0.75, 0.75):
            b.rect("dark", F, s - 0.32, s + 0.32, 38.5, 39.7, 0.05)
            b.rect("white", F, s - 0.03, s + 0.03, 38.5, 39.7, 0.07)
    k.turned(m["ntile"], [(4.75, 40.45), (3.3, 41.8), (1.8, 44.4), (0.75, 46.9), (0.12, 48.6)], 16, (0, 0, 0), angle=25)
    b.vane(0, 48.6, 0, 3.0, 0.42)
    # ---- the house over the deep well, red sandstone below, red timbers above, its gables to the court
    x0, x1, z0, z1 = 4.4, 12.0, -36.4, -22.4
    b.block(x0, x1, z0, z1, -2.0, 4.6, m["nst3"], None, step=3.4, trim=False)
    for (cx, cz, nx, nz, h, n) in (((x0 + x1) / 2, z0, 0, -1, 3.8, 3), ((x0 + x1) / 2, z1, 0, 1, 3.8, 3), (x0, (z0 + z1) / 2, -1, 0, 7.0, 6), (x1, (z0 + z1) / 2, 1, 0, 7.0, 6)):
        F = facing(cx, cz, nx, nz)
        b.speckle(F, -h, h, -0.4, 4.4, 16 if h < 5 else 26, seed=n + nz)
        G = facing(cx + nx * 0.25, cz + nz * 0.25, nx, nz)
        b.timbered(G, -h - 0.25, h + 0.25, [4.5, 7.5], n, "red", "cream", (1.0, 1.25), 0.95, ((0, 0), (0, n - 1)), "k", ("white", "red2"))
        if nz:
            b.framed(G, 4.05, 7.5, 12.3, (9.3, 10.9), "red", "cream", 0.0, ((-0.65, 7.75), (0.65, 7.75)), (0.6, 0.85))
        if nz < 0:
            b.vault(F, -0.9, -0.4, 0.65, 1.5, 0.0, "ntr", 0.25, "red")
            b.opening(F, 1.6, 0.9, 1.3, 1.5, "ntr", 0, (2, 2))
            b.flowers(G, -0.6, 0.6, 5.55, rnd)
        elif nx < 0:
            for s in (-4.2, 0.4, 4.4):
                b.opening(F, s, 1.3, 1.0, 1.3, "ntr", 0, (1, 1))
    b.saddle(x0 - 0.25, x1 + 0.25, z0 - 0.25, z1 + 0.25, 7.5, 12.3, "ntile2", "z", 0.55)
    for z in (-33.0, -29.4, -25.8):
        b.shed(facing(x0, z, -1, 0), 0, 9.0, 1.2, 1.2, 0.6, 1.8)
    k.box(m["brn2"], (1.5, 1.9, 1.5), (8.2, 11.6, -29.4))
    b.peak([(7.4, -30.2), (9.0, -30.2), (9.0, -28.6), (7.4, -28.6)], 13.5, 15.0, "ntile2", 0.25)
    # the low wall along the slope
    for p, q in (((-6.5, -6.0), (-8.6, -26.0)), ((-8.6, -26.0), (-7.4, -44.0))):
        F, h = b.edge(p, q, (6, -20))
        for e in (-1, 1):
            wall(k, m["nst3"], F if e > 0 else facing(F(0, 0, -0.55)[0], F(0, 0, -0.55)[2], -F.n[0], -F.n[1]) if hasattr(F, "n") else F, -h, h, -3.0, 1.05, 0, 4)
        k.box(m["ntr"], (2 * h, 0.22, 0.85), (0, 1.05, -0.28), F)
    return b.node("sinwellturm", 7.0)


# ------------------------------------------------------------------------ the palace, its chapel and the Heathens' Tower
def kaiserburg():
    # heading 0: x north, z east; 0 = 49.4577, 11.0758; y 0 the inner court.
    b = Noris()
    k, m = b.k, b.m
    rnd = random.Random(12)
    amid = lambda pts: (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))  # noqa: E731
    DEEP = -9.0
    # ---- the Heathens' Tower: dark blocks below, red above
    T = [(7.7, -6.0), (7.7, 2.6), (-1.4, 2.6), (-1.4, -6.0)]
    mid = amid(T)
    for i, (p, q) in enumerate(zip(T, T[1:] + T[:1])):
        F, h = b.edge(p, q, mid)
        wall(k, m["nst2"], F, -h, h, DEEP, 13.4, 0, 3.6)
        wall(k, m["nst3"], F, -h + 0.3, h - 0.3, 13.4, 27.6, -0.3, 3.6)
        k.grid(m["ntr2"], [[F(-h, 13.4, 0), F(h, 13.4, 0)], [F(-h + 0.3, 14.0, -0.3), F(h - 0.3, 14.0, -0.3)]], angle=20)
        b.speckle(F, -h, h, DEEP + 1, 13.2, 46, i + 3)
        b.speckle(F, -h + 0.3, h - 0.3, 14.2, 24.0, 34, i + 9, ("blk", "blk3", "nst2"), 0.55, -0.27)
        wall(k, m["ntile"], F, -h + 0.35, h - 0.35, 21.0, 27.4, -0.27, 3.6)
        for e in (-1, 1):
            for j in range(11):
                w = 0.95 if j % 2 else 0.6
                b.rect("ntr", F, *sorted((e * (h - 0.3), e * (h - 0.3 - w))), 21.0 + j * 0.58, 21.52 + j * 0.58, -0.24)
        for s, y in ((-1.5, 25.2), (1.5, 25.2), (0, 18.0), (0, 22.2)):
            b.opening(F, s, y, 0.55, 0.9, "ntr", -0.27, (0, 0), "dark")
        for y in (4.0, 9.0):
            b.opening(F, 0, y, 0.35, 1.2, "ntr", 0, (0, 0), "dark")
        if i == 1:                                                                          # the chapel's east end, a frieze of small arches over a bow
            k.box(m["ntr"], (2 * h, 0.35, 0.3), (0, 12.9, 0.1), F)
            for j in range(9):
                b.vault(F, mix(-h + 0.6, h - 0.6, j / 8), 11.9, 0.32, 12.2, 0.0, "ntr", 0.14, "nst2")
            c = F(0, 0, 0.0)
            k.turned(m["nst"], [(2.7, DEEP), (2.7, 7.6), (2.95, 7.8), (2.95, 8.2)], 24, (c[0], 0, c[2]), a0=0, a1=math.pi, angle=30)
            k.turned(m["ntile3"], [(3.05, 8.15), (1.6, 9.7), (0.1, 10.6)], 24, (c[0], 0, c[2]), a0=0, a1=math.pi, angle=30)
            b.opening(facing(c[0], c[2] + 2.62, 0, 1), 0, 3.0, 0.5, 1.8, "ntr", 0.08, (0, 0), "dark")
        k.box(m["ntr"], (2 * h - 0.4, 0.4, 0.4), (0, 27.3, -0.2), F)
    b.peak([(x + (0.3 if x < 0 else -0.3), z + (0.3 if z < 0 else -0.3)) for x, z in T], 27.7, 33.0, "ntile3", 0.55)
    k.pipe(m["white"], [(mid[0], 32.6, mid[1]), (mid[0], 40.2, mid[1])], 0.09, 6)
    k.grid(m["white"], [[(mid[0] + 0.1 + 0.32 * i, 39.9 - 0.12 * i + 0.1 * math.sin(i), mid[1] + 0.22 * math.sin(i * 1.3)) for i in range(8)], [(mid[0] + 0.1 + 0.32 * i, 39.15 - 0.12 * i + 0.1 * math.sin(i), mid[1] + 0.22 * math.sin(i * 1.3)) for i in range(8)]], angle=60)
    k.grid(m["flag"], [[(mid[0] + 0.1 + 0.32 * i, 39.15 - 0.12 * i + 0.1 * math.sin(i), mid[1] + 0.22 * math.sin(i * 1.3)) for i in range(8)], [(mid[0] + 0.1 + 0.32 * i, 38.4 - 0.12 * i + 0.1 * math.sin(i), mid[1] + 0.22 * math.sin(i * 1.3)) for i in range(8)]], angle=60)
    # ---- the double chapel between the tower and the palace
    b.block(-2.0, 9.4, -17.4, -5.6, DEEP, 11.6, m["nst"], None, step=3.6)
    b.saddle(-2.0, 9.4, -19.0, -5.6, 11.6, 17.4, "ntile2", "z", 0.45)
    S = facing(-2.0, -11.6, -1, 0)
    b.speckle(S, -5.8, 5.8, DEEP + 1, 11.0, 34, 4)
    for s in (-3.4, 0.0, 3.4):
        b.vault(S, s, 6.2, 0.6, 8.6, 0.0, "ntr", 0.25, "pane")
        b.opening(S, s, 0.8, 0.7, 1.3, "ntr", 0, (1, 1))
        b.shed(S, s, 13.1, 1.3, 1.2, 0.6, 1.8)

    # ---- the palace: a long block of sandstone, a row of great round-headed windows under the eaves
    def house(corners, eave, rise, looks, seed, roof="ntile2", inset=(3.0, 3.0), rows=2):
        c = amid(corners)
        for i, (p, q) in enumerate(zip(corners, corners[1:] + corners[:1])):
            F, h = b.edge(p, q, c)
            look = looks[i]
            wall(k, m["nst"], F, -h, h, DEEP if look != "court" else -2.0, eave, 0, 4.0)
            b.speckle(F, -h, h, (DEEP if look != "court" else 0) + 1, eave - 0.6, int(h * 5), seed + i)
            k.box(m["ntr"], (2 * h + 0.4, 0.4, 0.44), (0, eave - 0.42, 0.1), F)
            if not look:
                continue
            n = max(1, round(2 * h / 3.5))
            for j in range(n):
                s = mix(-h, h, (j + 0.5) / n)
                if look == "hall":                                                           # pairs of round lights under one arch
                    b.vault(F, s, eave - 5.6, 0.95, eave - 2.9, 0.0, "ntr", 0.3, "pane")
                    k.box(m["ntr"], (0.2, 3.2, 0.22), (s, eave - 5.6, 0.12), F)
                    b.opening(F, s, eave - 10.2, 1.0, 1.7, "ntr", 0, (1, 2))
                    if j % 2:
                        b.opening(F, s, eave - 14.6, 0.6, 1.0, "ntr", 0, (0, 0), "dark")
                else:
                    b.opening(F, s, eave - 3.4, 1.15, 1.9, "ntr", 0, (1, 2))
                    b.opening(F, s, eave - 7.6, 1.15, 1.9, "ntr", 0, (1, 2))
                    if look != "court" and eave > 12:
                        b.opening(F, s, eave - 11.6, 0.8, 1.2, "ntr", 0, (1, 1))
            if i % 2 == 0:
                q = max(2, round(2 * h / 4.4))
                for r in range(rows):
                    for j in range(q):
                        s = mix(-h, h, (j + 0.5 + 0.0 * r) / q)
                        if abs(s) < h - 2.2 - r * 1.6:
                            b.shed(F, s, eave + 1.5 + r * 2.6, 1.6 + r * 2.3, 1.25, 0.6, 1.8, roof)
        b.loft(roof, corners[0], corners[1], corners[2], corners[3], eave + 0.05, eave + rise, inset, 0.5)
    house([(0.7, -18.8), (13.6, -46.2), (27.2, -37.6), (19.6, -17.6)], 14.2, 8.6, ("hall", "", "court", "court"), 21, inset=(0.0, 0.0))
    house([(13.6, -45.2), (31.4, -66.3), (40.8, -58.6), (25.6, -38.4)], 12.2, 7.4, ("rooms", "rooms", "court", ""), 31, inset=(0.0, 3.5))
    house([(48.6, -34.6), (51.4, -57.7), (38.4, -61.8), (37.6, -40.0)], 12.0, 7.0, ("rooms", "rooms", "", "court"), 41, inset=(3.0, 0.0))
    # ---- the keeper's house across the court, its upper floor timbered
    b.block(24.0, 45.0, -14.6, 2.6, -2.0, 4.2, m["nst3"], None, step=4, trim=False)
    for cx, cz, nx, nz, h, n in ((24.0, -6.0, -1, 0, 8.6, 6), (45.0, -6.0, 1, 0, 8.6, 6), (34.5, 2.6, 0, 1, 10.5, 7), (34.5, -14.6, 0, -1, 10.5, 7)):
        F = facing(cx, cz, nx, nz)
        b.timbered(F, -h - 0.2, h + 0.2, [4.1, 7.2], n, "red", "cream", (0.95, 1.25), 0.95, ((0, 0), (0, n - 1)), "k", ("white", "red2"), 0.2)
        for j in range(n):
            b.opening(F, mix(-h, h, (j + 0.5) / n), 1.0, 0.95, 1.4, "ntr", 0, (1, 1)) if j != n // 2 else b.vault(F, mix(-h, h, (j + 0.5) / n), -0.4, 0.75, 1.7, 0, "ntr", 0.3, "red")
        for j in range(3) if nx else ():
            b.shed(F, -4.6 + 4.6 * j, 8.9, 1.7, 1.3, 0.65, 2.0)
        for j in range(3) if nz else ():
            b.shed(F, -5.6 + 5.6 * j, 8.9, 1.7, 1.3, 0.65, 2.0)
    b.saddle(23.8, 45.2, -14.8, 2.8, 7.2, 14.4, "ntile2", "x", 0.55, (4.0, 4.0))
    k.box(m["nst3"], (1.1, 4.0, 1.4), (31, 11.6, -5.0))
    # ---- the rock it all stands on, over the town
    b.m["rock"], b.m["rock2"], b.m["rock3"], b.m["turf"], b.m["turf2"] = m["nrock"], m["nrock2"], m["ndark"], m["moss"], m["turf2"]
    b.crag([(-1.4, 3.6, -0.6, 5, -7), (-1.9, -6, -0.8, 6, -7), (-2.4, -17.6, -1.2, 7, -8), (3.4, -26.5, -1.8, 9, -8), (9.4, -38, -2.2, 9, -8), (13.0, -46.4, -2.6, 9, -8), (22, -57, -2.6, 8, -8), (31, -67.4, -2.4, 8, -8), (41, -66, -2.0, 6, -7), (51.6, -59, -1.6, 5, -5)],
           [(-1, 0.3), (-1, 0), (-1, -0.2), (-0.9, -0.45), (-0.85, -0.5), (-0.8, -0.6), (-0.75, -0.66), (-0.4, -0.9), (0.3, -0.95), (0.8, -0.6)], 60, 14, 0.05, 0.6, 26)
    return b.node("kaiserburg-nurnberg", 8.0)


# ------------------------------------------------------------------------ Dürer's house
def durer():
    # heading 352.4: x north along its long front, z east; the square and the front are at +z; its half-hipped end with the gallery at +x.
    b = Noris()
    k, m = b.k, b.m
    X, Z = 6.1, 7.0
    LOW, S2, EV, TOP = -3.0, 7.0, 13.1, 22.4
    sides = ((0, Z, 0, 1, X, 4), (0, -Z, 0, -1, X, 4), (X, 0, 1, 0, Z, 5), (-X, 0, -1, 0, Z, 5))
    for cx, cz, nx, nz, h, n in sides:
        F = facing(cx, cz, nx, nz)
        wall(k, m["nst3"], F, -h, h, LOW, S2, 0, 3.2)
        b.speckle(F, -h, h, -0.4, S2 - 0.3, int(h * 5), 3 + n + int(nx + 2 * nz))
        G = facing(cx + nx * 0.22, cz + nz * 0.22, nx, nz)
        b.timbered(G, -h - 0.22, h + 0.22, [S2, S2 + 3.05, EV], n, "red2", "white", (1.55 if n == 4 else 1.35, 1.35), 1.0, ((0, 0), (0, n - 1), (1, n - 1)) if nx else (), "k")
        k.box(m["red"], (2 * h + 0.6, 0.3, 0.3), (0, S2 - 0.15, 0.1), F)
        for i in range(n):                                                                    # small dark panes in pairs in the upper stone floor
            s = mix(-h, h, (i + 0.5) / n)
            for e in (-1, 1):
                b.opening(F, s + e * 0.52, 4.6, 0.82, 1.5, "ntr2", 0, (1, 3))
    F = facing(0, Z, 0, 1)
    for s, half, q in ((3.9, 0.95, "dark"), (0.6, 0.95, "brn"), (-3.4, 0.7, "pane")):
        b.vault(F, s, -0.5 if q != "pane" else 1.0, half, 1.7, 0, "ntr", 0.35, q)
    F = facing(X, 0, 1, 0)
    for s, half, q in ((-3.6, 0.9, "pane"), (0.2, 0.9, "pane"), (3.8, 0.8, "brn")):
        b.vault(F, s, -0.5 if q == "brn" else 0.9, half, 1.8, 0, "ntr", 0.3, q)
    # the roof: ridge along x, its north end half hipped over a gallery of red boards
    b.saddle(-X - 0.2, X + 0.2, -Z - 0.2, Z + 0.2, EV, TOP, "ntile3", "x", 0.7, clip=(0.0, 0.42))
    for nx in (1, -1):
        G = facing(nx * (X + 0.2), 0, nx, 0)
        b.framed(G, Z + 0.2, EV, TOP, (EV + 2.9, EV + 5.4), "red2", "white", 0.0, ((-1.6, EV + 0.9), (1.6, EV + 0.9)) if nx < 0 else (), (0.9, 1.2), 1.6, EV + (TOP - EV) * 0.58 if nx > 0 else None)
    G = facing(X + 0.2, 0, 1, 0)
    k.box(m["red"], (10.4, 0.25, 1.35), (0, EV + 0.15, 0.68), G)                              # the gallery
    b.rect("red2", G, -5.2, 5.2, EV + 0.35, EV + 1.5, 1.34)
    k.box(m["red"], (10.6, 0.16, 0.2), (0, EV + 1.5, 1.34), G)
    for i in range(14):
        b.rect("red", G, mix(-5.2, 5.2, i / 13) - 0.05, mix(-5.2, 5.2, i / 13) + 0.05, EV + 0.35, EV + 1.5, 1.37)
    for s in (-5.1, -2.5, 0, 2.5, 5.1):
        k.box(m["red"], (0.2, 2.3, 0.2), (s, EV + 1.5, 1.25), G)
    k.poly(m["ntile3"], G(-6.0, EV + 3.5, 1.9), G(6.0, EV + 3.5, 1.9), G(3.8, EV + 5.7, 0.0), G(-3.8, EV + 5.7, 0.0))
    k.poly(m["brn"], G(-6.0, EV + 3.44, 1.9), G(6.0, EV + 3.44, 1.9), G(3.8, EV + 5.6, 0.0), G(-3.8, EV + 5.6, 0.0))
    for e in (-1, 1):
        k.box(m["ntile3"], (1.4, 0.7, 0.8), (e * 1.7, EV + 6.4, -0.6), G)
    # the great dormer over the front, and the small ones
    F = facing(0, Z, 0, 1)
    D = facing(1.9, Z - 0.6, 0, 1)
    w, y0 = 1.9, EV + 0.5
    b.timbered(D, -w, w, [y0, y0 + 2.6], 1, "red2", "white", (2.0, 1.2), 0.85, (), "x")
    b.framed(D, w + 0.1, y0 + 2.6, y0 + 5.0, (y0 + 3.6,), "red2", "white", 0.0, (), step=1.1)
    for e in (-1, 1):
        k.poly(m["white"], D(e * w, y0, 0), D(e * w, y0 + 2.6, 0), D(e * w, y0 + 2.6, -2.4))
        k.poly(m["ntile3"], D(e * (w + 0.4), y0 + 2.2, 0.4), D(0, y0 + 5.25, 0.4), D(0, y0 + 5.25, -4.8), D(e * (w + 0.4), y0 + 2.2, -2.3))
        k.poly(m["red2"], D(e * (w + 0.4), y0 + 2.05, 0.38), D(0, y0 + 5.1, 0.38), D(0, y0 + 5.3, 0.41), D(e * (w + 0.4), y0 + 2.3, 0.41))
    for s, y, d in ((3.2, EV + 1.6, 1.8), (-4.2, EV + 1.6, 1.8), (0.4, EV + 5.2, 4.4), (3.6, EV + 5.2, 4.4)):
        b.shed(F, s, y, d, 1.3, 0.75, 2.0, "ntile3")
    B = facing(0, -Z, 0, -1)
    for s in (-3.4, 0, 3.4):
        b.shed(B, s, EV + 1.6, 1.8, 1.3, 0.75, 2.0, "ntile3")
    k.box(m["nst3"], (0.9, 5.2, 1.5), (3.4, TOP - 3.0, -1.4))
    k.box(m["ntr"], (1.1, 0.25, 1.7), (3.4, TOP + 2.2, -1.4))
    k.box(m["nst3"], (0.8, 3.4, 0.9), (-5.2, TOP - 1.6, 0.6))
    # the lower wing behind, against the town wall
    b.block(-X + 0.6, X - 2.4, -Z - 9.0, -Z, LOW, 8.4, m["nst3"], None, step=4, trim=False)
    b.saddle(-X + 0.6, X - 2.4, -Z - 9.0, -Z + 0.5, 8.4, 13.2, "ntile3", "z", 0.4, walls="cream")
    for F, h, n in ((facing(X - 2.4, -Z - 4.5, 1, 0), 4.5, 3), (facing(-X + 0.6, -Z - 4.5, -1, 0), 4.5, 3), (facing(-0.9, -Z - 9.0, 0, -1), 4.6, 3)):
        b.speckle(F, -h, h, -0.4, 8.0, 34, n)
        for i in range(n):
            for y in (1.4, 5.2):
                b.opening(F, mix(-h, h, (i + 0.5) / n), y, 1.0, 1.4, "ntr2", 0, (1, 2))
    return b.node("duerer-haus", 6.5)


# ------------------------------------------------------------------------ the Tiergärtner gate: its tower, the tunnel through the bastion, the walk on the wall, Pilate's house
def tiergarten():
    # heading 144: x to the square, z along the wall to the south-west ( the gateway's side ).
    b = Noris()
    k, m = b.k, b.m
    rnd = random.Random(5)
    R = 4.6
    box = lambda r: [(r, -r), (r, r), (-r, r), (-r, -r)]  # noqa: E731
    k.grid(m["nst"], [[(x, y, z) for x, z in box(r)] for r, y in ((5.5, -3), (5.15, 3.0), (4.75, 9.0))], True, 20)
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(nx * R, nz * R, nx, nz)
        wall(k, m["nst2"], F, -R, R, 9.0, 27.4, 0, 3.4)
        b.speckle(F, -R, R, 9.4, 27.0, 90, 3 + nx + 2 * nz, ("blk", "ndark", "ntr", "npale"))
        for e in (-1, 1):
            for j in range(30):
                w = 1.05 if j % 2 else 0.65
                b.rect("npale" if (j * 7 + nx) % 3 else "blk", F, *sorted((e * R, e * (R - w))), 9.0 + j * 0.61, 9.55 + j * 0.61, 0.03)
        for y in (12.5, 17.5):
            b.opening(F, 0.4 if y < 14 else -0.3, y, 0.55, 1.3, "ntr", 0, (0, 0), "dark")
        k.box(m["ntr"], (2 * R + 0.5, 0.4, 0.5), (0, 22.6, 0.1), F)
        for e in (-1, 1):                                                                    # little oriels at the corners of its head
            k.box(m["npale"], (1.9, 4.2, 0.7), (e * (R - 1.0), 23.0, 0.3), F)
            k.box(m["ntr2"], (1.3, 0.8, 0.4), (e * (R - 1.0), 22.3, 0.2), F)
            b.opening(F, e * (R - 1.0), 24.6, 0.6, 1.0, "ntr", 0.65, (0, 0), "dark")
        for s in (-1.0, 1.0):
            b.opening(F, s, 24.4, 0.7, 1.1, "ntr", 0, (1, 1))
        if nx > 0:
            D = [F(1.15 * math.cos(TAU * i / 20), 19.9 + 1.15 * math.sin(TAU * i / 20), 0.1) for i in range(20)]
            k.poly(m["gold"], *[F(1.3 * math.cos(TAU * i / 20), 19.9 + 1.3 * math.sin(TAU * i / 20), 0.08) for i in range(20)])
            k.poly(m["white"], *D)
            for i in range(12):
                a = TAU * i / 12
                b.bar(F, (0.85 * math.cos(a), 19.9 + 0.85 * math.sin(a)), (1.05 * math.cos(a), 19.9 + 1.05 * math.sin(a)), 0.09, 0.02, m["dark"], 0.11)
            b.bar(F, (0, 19.9), (0.5, 20.4), 0.09, 0.03, m["dark"], 0.11)
            b.bar(F, (0, 19.9), (-0.35, 20.75), 0.07, 0.03, m["dark"], 0.11)
            b.vault(F, 0, 13.4, 0.6, 15.6, 0, "npale", 0.35, "nst")                          # a blind niche with its window
    b.peak(box(R + 0.1), 27.4, 38.6, "ntile", 0.6, 0.14)
    b.vane(0, 38.4, 0, 2.6, 0.5)
    k.box(m["nst3"], (0.9, 3.0, 1.0), (-2.4, 28.6, 2.6))
    # ---- the bastion with the tunnel, the covered walk over it
    z0, z1 = 5.2, 18.6
    F = facing(4.6, (z0 + z1) / 2, 1, 0)
    h = (z1 - z0) / 2
    k.arch(m["ndark"], F, -h, h, -3.0, 7.6, 0.6, 3.1, 2.6, -3.0, 12.0, 14, None, m["dark"], False, m["nst2"])
    ring = lambda r, d: [F(0.6 - r * math.cos(math.pi * i / 16), 2.6 + r * math.sin(math.pi * i / 16), d) for i in range(17)]  # noqa: E731
    k.grid(m["ntr"], [ring(3.1, 0.02), ring(3.1, 0.3), ring(4.0, 0.24), ring(4.0, 0.0)], angle=25)
    for y in range(9):
        for i in range(8):
            s = mix(-h + 0.8, h - 0.8, (i + (0.3 if y % 2 else 0)) / 7.4)
            if math.hypot(s - 0.6, max(0, 0.2 + y * 0.82 - 2.6)) > 4.6 and (abs(s - 0.6) > 4.4 or y > 7):
                k.box(m[("ndark", "nst2", "ntr2")[(i * 3 + y) % 3]], (1.45, 0.7, 0.26), (s, -0.1 + y * 0.82, 0.05), F, 0.93)
    k.cornice(m["ntr"], F, -h - 0.2, h + 0.2, [(0, 7.2), (0.4, 7.5), (0.4, 7.9), (0, 8.1)])
    wall(k, m["nst3"], F, -h, h, 7.9, 12.0, -0.1, 3)
    b.speckle(F, -h, h, 8.1, 11.8, 30, 8, ("blk", "npale", "ntr2"), 0.45, -0.07)
    for s in (-4.2, -1.4, 1.6, 4.6):
        b.opening(F, s, 9.6, 0.6, 1.0, "ntr", -0.08, (0, 0), "dark")
    for nz, z in ((1, z1), (-1, z0)):
        wall(k, m["nst3"], facing(-1.4, z, 0, nz), -6.0, 6.0, -3.0, 12.0, 0, 4)
    wall(k, m["nst3"], facing(-7.5, (z0 + z1) / 2, -1, 0), -h, h, -3.0, 12.0, 0, 4)
    b.saddle(-7.4, 4.6, z0, z1, 12.0, 16.4, "ntile3", "z", 0.6, (0.0, 4.0))
    for s in (-3.6, 0, 3.6):
        b.shed(F, s, 13.2, 1.6, 1.2, 0.6, 1.8, "ntile3")
    # the wall's own covered walk, both ways: dark boards under a long tiled roof
    for a, c in ((18.6, 27.0), (-5.0, -13.4)):
        lo, hi = min(a, c), max(a, c)
        G = facing(1.2, (lo + hi) / 2, 1, 0)
        q = (hi - lo) / 2
        wall(k, m["nst3"], G, -q, q, -3.0, 6.6, 0, 3.6)
        b.speckle(G, -q, q, -0.4, 6.4, 40, 11, ("blk", "npale", "ntr2", "ndark"), 0.5)
        k.box(m["brn"], (2 * q, 0.3, 1.0), (0, 6.6, 0.3), G)
        wall(k, m["brn"], G, -q, q, 6.8, 7.9, 0.7, 3)
        wall(k, m["dark"], G, -q, q, 7.9, 9.2, 0.0, 3)
        for i in range(6):
            k.box(m["brn"], (0.2, 2.4, 0.2), (mix(-q, q, i / 5), 6.8, 0.6), G)
        wall(k, m["nst3"], facing(-1.8, (lo + hi) / 2, -1, 0), -q, q, -3.0, 9.2, 0, 3.6)
        b.saddle(-1.8, 2.0, lo, hi, 9.2, 11.6, "ntile3", "z", 0.4)
        for z, nz in ((lo, -1), (hi, 1)):
            wall(k, m["nst3"], facing(-0.3, z, 0, nz), -1.5, 1.5, -3.0, 9.2, 0, 4)
    # ---- the white inn at the tower's foot, half timbered at its end
    x0, x1, z0, z1 = 4.9, 9.6, -5.2, 5.4
    b.block(x0, x1, z0, z1, -2.5, 3.2, m["white"], None, step=3.4, trim=False)
    F = facing(x1, 0.1, 1, 0)
    for s in (-3.6, 0.2, 3.6):
        b.opening(F, s, 1.2, 1.0, 0.95, "brn", 0, (1, 1))
        for e in (-1, 1):
            b.rect("brn", F, s + e * 0.85 - 0.22, s + e * 0.85 + 0.22, 1.15, 2.2, 0.06)
    b.rect("brn2", F, -2.2, -1.2, -0.4, 2.2, 0.05)
    k.poly(m["ntile3"], (x1 + 0.6, 2.9, z0 - 0.4), (x1 + 0.6, 2.9, z1 + 0.4), (x0 - 0.2, 6.6, z1 + 0.4), (x0 - 0.2, 6.6, z0 - 0.4))
    for z, nz in ((z1, 1), (z0, -1)):
        G = facing((x0 + x1) / 2, z, 0, nz)
        w = (x1 - x0) / 2
        e = 1 if G(1, 0, 0)[0] < G(0, 0, 0)[0] else -1
        k.poly(m["white"], G(-w, 3.2, 0), G(w, 3.2, 0), G(e * w, 6.3, 0))
        for s in (-w + 0.1, 0, w - 0.1):
            b.bar(G, (s, 0), (s, 3.2 + (s * e + w) / (2 * w) * 3.0), 0.2, 0.06, m["brn"])
        b.bar(G, (-w, 3.2), (w, 3.2), 0.22, 0.07, m["brn"])
        b.bar(G, (-e * w, 0.4), (0, 3.1), 0.18, 0.05, m["brn"])
    # ---- Pilate's house: tall, narrow, its timbered gable to the square ( +z )
    X0, X1, Z0, Z1 = 3.6, 13.4, -30.6, -18.2
    c = (X0 + X1) / 2
    b.block(X0, X1, Z0, Z1, -3.0, 7.2, m["nst"], None, step=3.6, trim=False)
    for cx, cz, nx, nz, h, n in ((c, Z1, 0, 1, 4.9, 4), (c, Z0, 0, -1, 4.9, 4), (X1, (Z0 + Z1) / 2, 1, 0, 6.2, 5), (X0, (Z0 + Z1) / 2, -1, 0, 6.2, 5)):
        F = facing(cx, cz, nx, nz)
        b.speckle(F, -h, h, -0.4, 7.0, 34, 17 + nx + 2 * nz)
        G = facing(cx + nx * 0.25, cz + nz * 0.25, nx, nz)
        b.timbered(G, -h - 0.25, h + 0.25, [7.1, 10.0, 12.9, 15.8], n, "brn", "white", (1.0, 1.4), 0.95, ((0, 0), (1, n - 1), (2, 0)), "mix", seed=n + nz)
        for j in range(n):
            b.opening(F, mix(-h, h, (j + 0.5) / n), 4.3, 1.0, 1.5, "ntr", 0, (1, 2))
        if nz:
            b.framed(G, 5.15, 15.8, 23.6, (18.2, 20.4), "brn", "white", 0.0, ((-1.4, 16.3), (0, 16.3), (1.4, 16.3), (0, 18.7)), (0.8, 1.2))
    F = facing(c, Z1, 0, 1)
    b.vault(F, -2.0, -0.5, 1.3, 1.6, 0, "ntr", 0.4, "brn")
    b.opening(F, 1.9, 0.8, 1.1, 1.4, "ntr", 0, (1, 1))
    b.saddle(X0 - 0.25, X1 + 0.25, Z0 - 0.25, Z1 + 0.25, 15.8, 23.6, "ntile3", "z", 0.55)
    for z in (-28, -24.4, -20.8):
        for nx, x in ((1, X1), (-1, X0)):
            b.shed(facing(x, z, nx, 0), 0, 17.6, 1.4, 1.3, 0.7, 1.9, "ntile3")
            b.shed(facing(x, z, nx, 0), 0, 20.0, 2.8, 1.1, 0.6, 1.7, "ntile3")
    # its corner oriel, with a cap of its own
    k.turned(m["brn"], [(0.3, 6.4), (1.25, 7.4)], 8, (X1, 0, Z1), angle=20)
    k.turned(m["white"], [(1.25, 7.4), (1.25, 16.6)], 8, (X1, 0, Z1), angle=20)
    for y in (7.5, 9.0, 10.0, 11.4, 12.9, 14.3, 16.5):
        k.turned(m["brn"], [(1.27, y - 0.12), (1.33, y - 0.1), (1.33, y + 0.1), (1.27, y + 0.12)], 8, (X1, 0, Z1), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        G = facing(X1 + 1.17 * math.cos(a), Z1 + 1.17 * math.sin(a), math.cos(a), math.sin(a))
        for y in (9.15, 11.55, 14.45):
            b.rect("pane", G, -0.3, 0.3, y, y + 1.15, 0.02)
            b.rect("sash", G, -0.03, 0.03, y, y + 1.15, 0.03)
    k.turned(m["ntile3"], [(1.75, 16.5), (0.95, 17.9), (0.1, 20.0)], 8, (X1, 0, Z1), angle=20)
    b.vane(X1, 19.9, Z1, 1.2, 0.18, False)
    return b.node("tiergaertnertor", 7.0)


# ------------------------------------------------------------------------ the Weinstadel, the water tower and the hangman's bridge
def weinstadel():
    # heading 0: x north, z east; 0 = 49.4535, 11.0732; y 0 the river.
    b = Noris()
    k, m = b.k, b.m
    rnd = random.Random(1446)
    W2, FLOOR, EV, TOP = 6.7, 4.4, 12.0, 22.6
    # the great store: its gable over the river, turned 14 degrees to the map
    sub = Noris()
    kk = sub.k
    L = 47.0
    sub.block(0.0, L, -W2, W2, -3.0, FLOOR, sub.m["npale"], None, step=4, trim=False)
    for nz in (1, -1):
        F = facing(L / 2, nz * W2, 0, nz)
        sub.speckle(F, -L / 2, L / 2, 0.4, FLOOR - 0.2, 90, 5 + nz)
        G = facing(L / 2, nz * (W2 + 0.5), 0, nz)
        sub.timbered(G, -L / 2 - 0.4, L / 2 + 0.2, [FLOOR, FLOOR + 3.6, EV], 15, "red", "white", (1.0, 1.35), 1.15, (), "mix", seed=3)
        for i in range(12):
            sub.opening(F, mix(-L / 2, L / 2, (i + 0.5) / 12), 1.6, 0.7, 1.1, "ntr", 0, (0, 1), "dark")
        for i in range(9):
            sub.shed(F, mix(-L / 2, L / 2, (i + 0.5) / 9), EV + 1.6, 1.6, 1.7, 0.8, 2.2, "ntile")
            sub.shed(F, mix(-L / 2, L / 2, (i + 0.5) / 9), EV + 5.0, 3.6, 1.5, 0.7, 2.0, "ntile") if i % 2 else None
    F = facing(0.0, 0, -1, 0)
    sub.speckle(F, -W2, W2, 0.4, FLOOR - 0.2, 22, 9)
    for s in (-3.0, -0.8, 1.6, 3.8):
        sub.vault(F, s, 1.9, 0.38, 3.0, 0, "ntr", 0.2, "dark")
    G = facing(-0.5, 0, -1, 0)
    wall(kk, sub.m["brn"], G, -W2 - 0.4, W2 + 0.4, FLOOR, EV, 0, 3)
    kk.poly(sub.m["brn"], (-1.9, FLOOR, -W2 - 0.6), (-1.9, FLOOR, W2 + 0.6), (0, FLOOR, W2 + 0.6), (0, FLOOR, -W2 - 0.6))
    for y0, y1, y2 in ((FLOOR, FLOOR + 1.35, FLOOR + 3.6), (FLOOR + 3.6, FLOOR + 5.9, EV)):        # two open galleries, boarded breast-high
        H = facing(-1.9, 0, -1, 0)
        w = W2 + 0.6
        wall(kk, sub.m["brn"], H, -w, w, y0, y1, 0, 3)
        for i in range(26):
            s = mix(-w, w, i / 25)
            sub.rect("brn2", H, s - 0.03, s + 0.03, y0, y1, 0.02)
        kk.box(sub.m["brn2"], (2 * w, 0.16, 0.24), (0, y1, 0.02), H)
        kk.box(sub.m["brn2"], (2 * w, 0.26, 1.5), (0, y2 - 0.26, -0.7), H)
        for i in range(8):
            s = mix(-w + 0.12, w - 0.12, i / 7)
            kk.box(sub.m["brn"], (0.24, y2 - y1, 0.24), (s, y1, -0.1), H)
            for e in (-1, 1):
                if abs(s + e * 0.5) < w:
                    sub.bar(H, (s, y2 - 0.75), (s + e * 0.6, y2 - 0.22), 0.16, 0.1, sub.m["brn"], -0.15)
        for i in range(6):
            s = mix(-w, w, (i + 0.5) / 6)
            sub.rect("white", H, s - 0.95, s + 0.95, y1 - 0.4, y2 - 0.3, -1.35)
            sub.rect("red2", H, s - 0.62, s + 0.62, y1 - 0.3, y2 - 0.45, -1.32)
            sub.rect("pane", H, s - 0.42, s + 0.42, y1 - 0.2, y2 - 0.6, -1.3)
        for e in (-1, 1):
            kk.poly(sub.m["brn"], (-1.9, y0, e * w), (0, y0, e * w), (0, y1, e * w), (-1.9, y1, e * w))
        sub.flowers(H, -2.2, 2.2, y1 + 0.1, rnd)
    G = facing(-0.3, 0, -1, 0)
    sub.framed(G, W2 + 0.6, EV, TOP, (EV + 2.7, EV + 5.0, EV + 7.0), "red2", "white", 0.0, [(-3.0 + 1.5 * i, EV + 0.6) for i in range(5)] + [(-1.6, EV + 3.2), (0, EV + 3.2), (1.6, EV + 3.2), (-0.7, EV + 5.4), (0.7, EV + 5.4)], (0.7, 0.95), 1.15)
    sub.poly = None
    kk.poly(sub.m["ntile"], (-2.9, EV - 0.7, -W2 - 1.0), (-2.9, EV - 0.7, W2 + 1.0), (-0.3, EV + 0.9, W2 + 0.3), (-0.3, EV + 0.9, -W2 - 0.3))
    kk.poly(sub.m["brn"], (-2.9, EV - 0.76, -W2 - 1.0), (-2.9, EV - 0.76, W2 + 1.0), (-0.3, EV + 0.8, W2 + 0.3), (-0.3, EV + 0.8, -W2 - 0.3))
    sub.saddle(-0.3, L, -W2 - 0.55, W2 + 0.55, EV, TOP, "ntile", "x", 0.7, walls=None)
    sub.framed(facing(L, 0, 1, 0), W2 + 0.55, EV, TOP, (EV + 3.0, EV + 6.0), "red2", "white", 0.02)
    wall(kk, sub.m["white"], facing(L, 0, 1, 0), -W2, W2, FLOOR, EV, 0, 4)
    b.put(sub, 17.2, 3.6, -7.4)
    # the little house between it and the tower, red timbers over a dark balcony
    F = facing(0.6, 2.4, -1, 0)
    b.block(1.0, 9.0, -0.4, 5.4, -3.0, 4.6, m["npale"], None, step=4, trim=False)
    b.timbered(facing(0.6, 2.5, -1, 0), -2.9, 2.9, [4.6, 7.4, 10.2], 3, "red2", "white", (1.2, 1.2), 0.95, (), "x")
    k.box(m["brn"], (5.8, 1.7, 0.5), (0, 2.4, 0.5), F)
    b.saddle(0.6, 9.0, -0.6, 5.4, 10.2, 14.6, "ntile", "z", 0.5, walls="white")
    b.shed(F, 0, 11.0, 0.6, 1.8, 0.9, 1.8, "ntile", "white")
    # ---- the water tower, black and gold blocks, brick at its head
    T = [(10.2, 6.3), (9.2, 16.2), (-0.6, 15.1), (0.6, 5.2)]
    for i, (p, q) in enumerate(zip(T, T[1:] + T[:1])):
        F, h = b.edge(p, q, (4.9, 10.7))
        wall(k, m["nst2"], F, -h, h, -3.0, 21.4, 0, 3.4)
        wall(k, m["nst3"], F, -h, h, 21.4, 28.8, 0.12, 3.4)
        k.box(m["ntr2"], (2 * h + 0.3, 0.3, 0.3), (0, 21.2, 0.08), F)
        b.speckle(F, -h, h, 0.6, 21.0, 130, 40 + i, ("ndark", "blk", "ndark", "npale", "ntr2"), 0.62)
        b.speckle(F, -h, h, 21.8, 28.4, 24, 50 + i, ("blk", "blk3", "ntr"), 0.45, 0.14)
        for s, y in ((0.8, 7.0), (-0.6, 11.6), (0.5, 16.2), (0, 19.4)):
            b.opening(F, s, y, 0.6, 0.95, "ntr", 0.0, (0, 0), "dark")
        for y in (23.0, 26.4):
            for s in (-2.6, 0, 2.6):
                b.opening(F, s, y, 0.7, 0.9, "ntr", 0.12, (0, 0), "dark")
    b.peak(T, 28.9, 34.6, "ntile", 0.6, 0.08)
    b.vane(4.85, 34.3, 10.7, 1.3, 0.25, False)
    for i, (p, q) in enumerate(zip(T, T[1:] + T[:1])):
        F, h = b.edge(p, q, (4.9, 10.7))
        b.shed(F, 0, 30.0, 1.4, 1.0, 0.6, 1.5, "ntile")
    # ---- the hangman's covered way over the river: a white house on arches
    A, B = (-0.4, 13.3), (-24.8, 6.6)
    for side in (1, -1):
        c = (-12, 40) if side > 0 else (-12, -20)
        n = 1.75
        l = math.dist(A, B)
        o = (-(B[1] - A[1]) / l * n * side, (B[0] - A[0]) / l * n * side)
        F, h = b.edge((A[0] + o[0], A[1] + o[1]), (B[0] + o[0], B[1] + o[1]), (-12.6, 10.0))
        for a, e in ((-h, -h + 8.4), (-h + 8.4, -h + 16.8), (-h + 16.8, h)):
            mid = (a + e) / 2
            k.arch(m["npale"], F, a, e, -3.0, 5.2, mid, (e - a) / 2 - 0.9, 0.9, -3.0, 2 * n, 12, (0.4, 0.06), None, False, m["nst2"], 0.9)
        wall(k, m["white"], F, -h, h, 5.2, 8.0, -0.05, 4)
        k.box(m["ntr"], (2 * h, 0.3, 0.3), (0, 5.05, 0.0), F)
        for i in range(8):
            s = mix(-h, h, (i + 0.5) / 8)
            b.rect("brn2", F, s - 0.34, s + 0.34, 6.0, 6.8, -0.02)
            b.rect("dark", F, s - 0.24, s + 0.24, 6.1, 6.7, 0.0)
    l = math.dist(A, B)
    o = (-(B[1] - A[1]) / l * 1.75, (B[0] - A[0]) / l * 1.75)
    b.loft("ntile3", (A[0] + o[0], A[1] + o[1]), (B[0] + o[0], B[1] + o[1]), (B[0] - o[0], B[1] - o[1]), (A[0] - o[0], A[1] - o[1]), 8.0, 10.6, (0, 0), 0.45)
    k.box(m["white"], (0.8, 1.9, 0.8), (-7.4, 9.6, 11.0))
    k.box(m["white"], (1.0, 0.25, 1.0), (-7.4, 11.5, 11.0))
    # ---- the hangman's tower: round, its cap a cone
    c = (-28.6, 4.6)
    k.turned(m["nst"], [(4.0, -3.0), (3.8, 3.0), (3.7, 10.6), (3.95, 11.0), (3.95, 13.2)], 24, (c[0], 0, c[1]), angle=25)
    for _ in range(70):
        y = 1.0 + 0.55 * rnd.randrange(0, 17)
        b.patch(rnd.choice(("blk", "ndark", "blk3", "npale")), c, rnd.uniform(0, TAU), rnd.uniform(0.3, 0.6), y, y + 0.5, 3.84, 2)
    for i in range(7):
        a = TAU * i / 7
        F = facing(c[0] + 3.92 * math.cos(a), c[1] + 3.92 * math.sin(a), math.cos(a), math.sin(a))
        b.opening(F, 0, 11.6, 0.6, 0.8, "ntr", 0.06, (0, 0), "dark")
    k.turned(m["ntile"], [(4.6, 12.9), (3.2, 14.4), (1.4, 16.9), (0.08, 18.8)], 24, (c[0], 0, c[1]), angle=30)
    b.vane(c[0], 18.7, c[1], 1.3, 0.25, False)
    return b.node("weinstadel", 7.5)


# ------------------------------------------------------------------------ the Hospital of the Holy Ghost, built out over the river
def spital():
    # heading 257: x to the west, up the river; z to the north. 0 the middle of its front; y 0 the river.
    b = Noris()
    k, m = b.k, b.m
    H, LOW, EV, TOP, DEEP = 19.8, -3.0, 12.4, 25.6, 13.0
    F = facing(0, 0, 1, 0)
    # the front: two low arches with the river running under, a pier with a cutwater between
    arches = ((-7.4, 5.0), (4.4, 5.0))
    cuts = [-H, -1.5, H]
    for (c, r), s0, s1 in zip(arches, cuts, cuts[1:]):
        k.arch(m["nst3"], F, s0, s1, LOW, 5.2, c, r, 0.4, LOW, DEEP + 0.5, 16, None, m["dark"], False, m["nst2"], 0.62)
        ring = lambda q, d, rr, cc=c: [F(cc - rr * math.cos(math.pi * i / 16), 0.4 + rr * 0.62 * math.sin(math.pi * i / 16) + q * 0.35, d) for i in range(17)]  # noqa: E731
        k.grid(m["npale"], [ring(0, 0.02, r), ring(0, 0.16, r), ring(1, 0.12, r + 0.75), ring(1, 0.0, r + 0.75)], angle=25)
    k.turned(m["nst2"], [(2.0, LOW), (2.0, 1.9), (0.1, 3.4)], 6, (0.2, 0, -1.5), angle=20)
    # an islet by it, green, where the poplars stand
    k.turned(m["nst2"], [(5.4, LOW), (5.3, 0.9), (4.9, 0.95)], 14, (9.0, 0, 9.6), scale=(2.1, 0.8), angle=25)
    k.turned(m["moss"], [(4.95, 0.95), (3.0, 1.5), (0, 1.7)], 14, (9.0, 0, 9.6), scale=(2.1, 0.8), angle=40)
    for y0, y1 in ((5.2, EV),):
        wall(k, m["nst3"], F, -H, H, y0, y1, 0, 3.6)
    b.speckle(F, -H, H, 5.2, EV - 0.5, 170, 6, ("blk", "npale", "ntr2", "nst2"), 0.5)
    for i in range(12):
        s = mix(-H, H, (i + 0.5) / 12)
        if abs(s) < 2.6:
            continue
        for y in (6.3, 9.4):
            b.opening(F, s, y, 1.55, 1.7, "ntr", 0, (2, 1))
            b.flowers(F, s - 0.8, s + 0.8, y - 0.15, random.Random(i), 0.02) if i % 2 == 0 and y < 7 else None
    k.box(m["ntr"], (2 * H + 0.5, 0.45, 0.5), (0, EV - 0.45, 0.14), F)
    # the chapel's bow in the middle, timbered at its head, with a needle of a spire
    B = [(-2.3, 0.0), (-1.7, 1.9), (0, 2.5), (1.7, 1.9), (2.3, 0.0)]
    pts = [F(s, 0, d) for s, d in B]
    P = [(p[0], p[2]) for p in pts]
    k.grid(m["npale"], [[(x * 1.0, 5.4, z) for x, z in P], [(x, 13.2, z) for x, z in P]], angle=20)
    k.grid(m["ntr"], [[(x * 0.05, 3.2, z * 0.3) for x, z in P], [(x * 0.6, 4.4, z * 0.8) for x, z in P], [(x, 5.4, z) for x, z in P]], angle=20)
    k.grid(m["white"], [[(x * 1.05, 13.2, z * 1.05) for x, z in P], [(x * 1.05, 16.6, z * 1.05) for x, z in P]], angle=20)
    for p, q in zip(P, P[1:]):
        G, h = b.edge(p, q, (-3, 0))
        b.vault(G, 0, 8.2, 0.48, 11.0, 0.02, "ntr", 0.18, "pane")
        b.rect("ntr", G, -h, h, 7.0, 7.3, 0.08)
        b.rect("ntr", G, -h, h, 12.9, 13.3, 0.1)
        p2, q2 = (p[0] * 1.05, p[1] * 1.05), (q[0] * 1.05, q[1] * 1.05)
        G, h = b.edge(p2, q2, (-3, 0))
        b.timbered(G, -h, h, [13.3, 16.5], 1, "red", "cream", (0.8, 1.1), 1.0, (), "x")
    tip = [(x * 1.3, z * 1.3) for x, z in P] + [(-3.4, 2.6), (-3.4, -2.6)]
    k.grid(m["ntile2"], [[(x, 16.4, z) for x, z in tip], [(x * 0.55, 18.6, z * 0.55) for x, z in tip], [(x * 0.24, 22.4, z * 0.24) for x, z in tip], [(0, 28.6, 0) for _ in tip]], True, 20)
    b.vane(0, 28.4, 0, 2.2, 0.26, False)
    # the roof, four rows of dormers
    for (cx, cz, nx, nz, h) in ((-DEEP, 0, -1, 0, H), (-DEEP / 2, H, 0, 1, DEEP / 2), (-DEEP / 2, -H, 0, -1, DEEP / 2)):
        G = facing(cx, cz, nx, nz)
        wall(k, m["nst3"], G, -h, h, LOW, EV, 0, 4)
        n = max(2, round(2 * h / 3.4))
        for i in range(n):
            for y in (6.3, 9.4):
                b.opening(G, mix(-h, h, (i + 0.5) / n), y, 1.3, 1.6, "ntr", 0, (1, 1))
    b.saddle(-DEEP, 0, -H, H, EV, TOP, "ntile3", "z", 0.6, walls="nst3")
    slope = (DEEP / 2) / (TOP - EV)
    for r, n in enumerate((9, 9, 8, 7)):
        y = EV + 1.7 + r * 2.7
        for i in range(n):
            s = mix(-H + 1.0, H - 1.0, (i + 0.5) / n)
            for f in (F, facing(-DEEP, 0, -1, 0)):
                if f is F and abs(s) < 3.2 and r < 3:
                    continue
                b.shed(f, s, y, (y - EV) * slope - 0.35, 1.5, 0.9, 1.7, "ntile2", "ntr")
    for z in (-H + 3, 9.0):
        k.box(m["nst3"], (1.0, 3.6, 1.6), (-DEEP / 2 - 0.6, TOP - 2, z))
    # the wing along the south bank and the one on the north, round the court behind
    for z0, z1, n in ((-H, -H + 11.0, 0), (H - 11.0, H, 1)):
        x0, x1 = -52.0 if n == 0 else -46.0, -DEEP
        b.block(x0, x1, z0, z1, LOW, EV - 0.6, m["nst3"], None, step=4.5, trim=False)
        for nz, z in ((-1, z0), (1, z1)):
            G = facing((x0 + x1) / 2, z, 0, nz)
            h = (x1 - x0) / 2
            q = round(2 * h / 3.6)
            for i in range(q):
                for y in (3.4, 6.4, 9.2):
                    b.opening(G, mix(-h, h, (i + 0.5) / q), y, 1.2, 1.5, "ntr", 0, (1, 1))
                b.shed(G, mix(-h, h, (i + 0.5) / q), EV + 1.0, 1.3, 1.3, 0.75, 1.8, "ntile2", "ntr") if i % 2 else None
        b.saddle(x0, x1 + 3, z0, z1, EV - 0.6, EV + 7.6, "ntile3", "x", 0.5, (3.0, 0.0))
    return b.node("heilig-geist-spital", 8.0)


# ------------------------------------------------------------------------ the emperor's stables between the Five-Cornered Tower and Luginsland
def stallung():
    # heading 65.4: x along the ridge to the east, z to the town; 0 the stables' middle.
    b = Noris()
    k, m = b.k, b.m
    rnd = random.Random(19)
    x0, x1, z0, z1, eave, ridge = -25.4, 25.6, -10.2, 10.9, 10.6, 28.4
    mid, half = (x0 + x1) / 2, (x1 - x0) / 2
    for nz, z in ((1, z1), (-1, z0)):
        F = facing(mid, z, 0, nz)
        wall(k, m["nst3"], F, -half, half, -4.0, eave, 0, 4.2)
        b.speckle(F, -half, half, 0.4, eave - 0.6, 190, 5 + nz, ("blk", "blk2", "npale", "ntr2", "blk3"), 0.58)
        for i in range(16):
            for row, y in enumerate((2.0, 5.1, 8.0)):
                t = -half + 2.0 + i * (2 * half - 4.0) / 15
                if nz > 0 and row == 0 and i in (7, 8):
                    continue
                b.opening(F, t, y, 0.95, 1.35 if row else 1.15, "ntr", 0, (1, 1))
        k.cornice(m["ntr"], F, -half - 0.1, half + 0.1, [(0, eave - 0.55), (0.22, eave - 0.35), (0.3, eave - 0.05), (0, eave)])
        k.box(m["ntr2"], (2 * half, 0.24, 0.12), (0, 4.35, 0.04), F)
        if nz > 0:                                                                           # the great door, two plain shields over it
            b.vault(F, 0, -0.4, 1.5, 2.2, 0.04, "npale", 0.5, "brn", 12)
            for e in (-1, 1):
                b.rect("npale", F, e * 1.1 - 0.75, e * 1.1 + 0.75, 4.75, 6.5, 0.06)
                k.poly(m["gold" if e > 0 else "red2"], *[F(e * 1.1 + u, v, 0.09) for u, v in ((-0.5, 6.25), (0.5, 6.25), (0.5, 5.6), (0.0, 5.0), (-0.5, 5.6))])
        else:                                                                                # buttresses to the moat
            for t in (-14, -3.5, 7, 17.5):
                k.box(m["nst2"], (1.5, 8.2, 1.7), (t, -4.0, 0.8), F, 0.8)
    for nx, x in ((1, x1), (-1, x0)):
        F = facing(x, (z0 + z1) / 2, nx, 0)
        h = (z1 - z0) / 2
        wall(k, m["nst3"], F, -h, h, -4.0, eave, 0, 4.2)
        b.speckle(F, -h, h, 0.4, eave - 0.6, 70, 12 + nx, ("blk", "blk2", "npale", "ntr2", "blk3"), 0.58)
        for i in range(5):
            for y in (2.0, 5.1, 8.0):
                b.opening(F, -h + 2.2 + i * (2 * h - 4.4) / 4, y, 0.95, 1.3, "ntr", 0, (1, 1))
        for y, n in ((11.8, 5), (15.2, 4), (18.6, 3), (22.0, 1)):
            for i in range(n):
                b.opening(F, (i - (n - 1) / 2) * 3.0, y, 0.85, 1.2, "ntr", 0, (1, 1))
    b.saddle(x0, x1, z0, z1, eave, ridge, "ntile2", "x", 0.55, walls="nst3")
    slope = ((z1 - z0) / 2) / (ridge - eave)
    for nz, z in ((1, z1), (-1, z0)):                                                         # six rows of long low dormers a side
        F = facing(mid, z, 0, nz)
        for row in range(6):
            y = eave + 1.0 + row * 2.5
            n = 11 if row % 2 else 10
            for i in range(n):
                t = -half + 3.0 + (i + (0 if row % 2 else 0.5)) * (2 * half - 6.0) / 10
                b.shed(F, t, y, (y - eave) * slope - 0.02, 2.3 if row < 4 else 1.7, 0.62, 2.0, "ntile2")
    # ---- Luginsland: a plain square tower, a turret at each corner of its steep roof
    cx, cz, R = 31.1, 2.6, 5.0
    top = 31.5
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(cx + nx * R, cz + nz * R, nx, nz)
        wall(k, m["nst"], F, -R, R, -4.0, top, 0, 3.4)
        b.speckle(F, -R, R, 0.2, top - 1.0, 120, 40 + nx + 2 * nz, ("blk", "blk2", "ntr2", "npale", "nst2"), 0.6)
        for e in (-1, 1):
            for j in range(48):
                w = 1.15 if j % 2 else 0.7
                b.rect("npale" if (j * 5 + nz) % 3 else "blk", F, *sorted((e * R, e * (R - w))), 0.2 + j * 0.62, 0.77 + j * 0.62, 0.035)
        for y, t in ((6.5, 0.4), (12.2, -0.4), (17.8, 0.3), (23.0, -0.2)):
            b.opening(F, t, y, 0.6, 1.2, "ntr", 0, (0, 0), "dark")
        for t in (-1.5, 1.5):
            b.opening(F, t, 28.0, 0.8, 1.2, "ntr", 0, (1, 1))
        for y in (9.8, 20.8):
            k.box(m["ntr"], (2 * R + 0.3, 0.3, 0.3), (0, y, 0.05), F)
        k.cornice(m["ntr"], F, -R - 0.2, R + 0.2, [(0, top - 0.7), (0.3, top - 0.35), (0.3, top), (0, top + 0.05)])
    b.peak([(cx + R, cz - R), (cx + R, cz + R), (cx - R, cz + R), (cx - R, cz - R)], top, 45.0, "ntile", 0.35, 0.05)
    b.vane(cx, 45.0, cz, 3.2, 0.5)
    for ex in (-1, 1):
        for ez in (-1, 1):
            at = (cx + ex * (R - 0.15), 0.0, cz + ez * (R - 0.15))
            k.turned(m["ntr2"], [(0.15, 27.0), (0.75, 28.0), (1.3, 28.9)], 8, at, turn=TAU / 16, angle=20)
            k.turned(m["npale"], [(1.3, 28.9), (1.3, 32.9), (1.45, 33.0), (1.45, 33.25)], 8, at, turn=TAU / 16, angle=20)
            k.turned(m["ntile"], [(1.75, 33.15), (0.9, 34.9), (0.05, 38.0)], 8, at, turn=TAU / 16, angle=20)
            k.ball(m["ncop"], 0.18, (at[0], 38.1, at[2]), segs=6, rings=4)
            for a in range(8):
                q = TAU * a / 8 + TAU / 16 + TAU / 16
                nx, nz = math.cos(q), math.sin(q)
                if nx * ex + nz * ez > 0.1:
                    b.rect("dark", facing(at[0] + nx * 1.21, at[2] + nz * 1.21, nx, nz), -0.2, 0.2, 30.7, 31.9, 0.03)
    # ---- the Five-Cornered Tower, the castle's oldest: a great sloping foot, a frieze of arches, black blocks, a paler head
    P = [(-25.1, -5.5), (-34.8, -14.1), (-24.7, -23.1), (-16.4, -14.3)]
    cx, cz = sum(p[0] for p in P) / 4, sum(p[1] for p in P) / 4
    big = lambda q: [(cx + (x - cx) * q, cz + (z - cz) * q) for x, z in P]  # noqa: E731
    foot, head, crown = 14.6, 33.0, 36.4
    k.grid(m["nst2"], [[(x, y, z) for x, z in big(q)] for q, y in ((1.36, -5.0), (1.27, 4.0), (1.2, 10.0), (1.17, foot - 1.4))], True, 20)
    for i in range(4):
        G, h = b.edge(big(1.2)[i], big(1.2)[(i + 1) % 4], (cx, cz))
        n = 11                                                                                # the arches that carry the ledge
        for j in range(n):
            t = mix(-h, h, (j + 0.5) / n)
            b.vault(G, t, foot - 1.9, 0.42, foot - 1.0, 0.0, "ntr2", 0.16, "ndark", 6)
        k.cornice(m["ntr"], G, -h - 0.35, h + 0.35, [(0, foot - 0.6), (0.45, foot - 0.35), (0.45, foot + 0.05), (-1.3, foot + 0.9)])
        F, h = b.edge(P[i], P[(i + 1) % 4], (cx, cz))
        wall(k, m["ndark"], F, -h, h, foot - 0.4, head - 5.4, 0, 3.4)
        wall(k, m["nst"], F, -h, h, head - 5.4, head, 0, 3.4)
        b.speckle(F, -h, h, foot + 0.6, head - 5.6, 150, 80 + i, ("nst2", "blk2", "ntr2", "nst2", "blk3"), 0.7)
        b.speckle(F, -h, h, head - 5.2, head - 0.3, 40, 90 + i, ("blk", "npale", "ntr2"), 0.55)
        for e in (-1, 1):
            for j in range(26):
                w = 1.25 if j % 2 else 0.75
                b.rect("ntr2" if j < 18 else "npale", F, *sorted((e * h, e * (h - w))), foot + 0.6 + j * 0.68, foot + 1.22 + j * 0.68, 0.04)
        for y, t in ((18.4, 0.5), (22.6, -0.5), (29.4, -2.6), (29.4, 2.6)):
            b.opening(F, t, y, 0.75, 1.4, "npale", 0, (0, 0) if y < 28 else (1, 1), "dark" if y < 28 else "pane")
        # its wooden head, standing out on brackets, a row of small shutters round it
        for j in range(9):
            t = mix(-h, h, j / 8)
            b.bar(F, (t, head - 1.4), (t, head), 0.2, 0.28, m["brn"], 0.1)
        E = facing(F(0, 0, 0.5)[0], F(0, 0, 0.5)[2], F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2])
        wall(k, m["brn2"], E, -h - 0.5, h + 0.5, head, crown, 0, 3)
        k.box(m["brn"], (2 * h + 1.1, 0.3, 0.2), (0, head - 0.1, 0.02), E)
        for j in range(7):
            t = mix(-h + 0.9, h - 0.9, j / 6)
            b.rect("brn", E, t - 0.62, t + 0.62, head + 1.0, head + 2.6, 0.03)
            b.rect("dark", E, t - 0.48, t + 0.48, head + 1.15, head + 2.45, 0.05)
        if i in (0, 3):                                                                      # a little closet on brackets
            k.box(m["brn2"], (2.0, 2.6, 1.3), (-2.2, 25.6, 0.6), F)
            b.rect("dark", F, -2.7, -1.7, 26.8, 27.6, 1.27)
            k.poly(m["ntile3"], F(-3.4, 28.1, 1.5), F(-1.0, 28.1, 1.5), F(-1.0, 29.2, 0.0), F(-3.4, 29.2, 0.0))
    b.peak(big(1.09), crown, 42.4, "ntile3", 0.7, 0.0)
    k.pipe(m["white"], [(cx, 42.0, cz), (cx, 50.0, cz)], 0.09, 6)
    k.ball(m["gold"], 0.2, (cx, 50.1, cz), segs=6, rings=4)
    for i, c in enumerate(("red2", "white")):
        rows = [[(cx + 0.1 + j * 0.62, 49.7 - i * 0.95 - r * 0.95, cz + 0.16 * math.sin(j * 1.35)) for j in range(6)] for r in (0, 1)]
        k.grid(m["flag" if c == "red2" else "white"], rows, angle=60)
        k.grid(m["flag" if c == "red2" else "white"], [[(x, y, z + 0.02) for x, y, z in reversed(r)] for r in rows], angle=60)
    # ---- the round tower at its foot, half sunk in the bank
    at = (-13.2, 0.0, -25.8)
    k.turned(m["nst2"], [(6.0, -5.0), (5.6, 3.0), (5.4, 8.6), (5.75, 8.8), (5.75, 9.2)], 24, at, angle=30)
    for _ in range(90):
        y = 0.4 + 0.7 * rnd.randrange(0, 11)
        b.patch(rnd.choice(("blk", "blk2", "ntr2", "npale")), (at[0], at[2]), rnd.uniform(0, TAU), rnd.uniform(0.35, 0.7), y + 0.05, y + 0.62, mix(5.72, 5.42, y / 8.6) + 0.05, 2)
    for i in range(7):
        q = TAU * (0.5 + i / 9.0)
        G = facing(at[0] + math.cos(q) * 5.42, at[2] + math.sin(q) * 5.42, math.cos(q), math.sin(q))
        b.opening(G, 0, 5.4, 1.0, 0.9, "ntr", 0.05, (0, 0), "dark")
    k.turned(m["ntile3"], [(6.15, 9.05), (4.4, 10.8), (2.2, 13.4), (0.05, 16.0)], 24, at, angle=20)
    F, h = b.edge((-9.0, -21.5), (-9.0, z0), (0, -16))
    wall(k, m["nst3"], F, -h, h, -4.0, 7.4, 0, 4)
    b.saddle(-14.5, -9.0, -21.8, z0 + 0.1, 7.4, 10.8, "ntile3", "z", 0.4)
    return b.node("kaiserstallung-nurnberg", 9.0)


BUILD = {"sinwellturm": sinwell, "kaiserburg-nurnberg": kaiserburg, "duerer-haus": durer, "tiergaertnertor": tiergarten, "weinstadel": weinstadel, "heilig-geist-spital": spital, "kaiserstallung-nurnberg": stallung}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

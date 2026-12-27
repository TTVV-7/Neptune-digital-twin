"""British Columbia's Parliament Buildings, Victoria ( Francis Rattenbury 1898, library 1915 ), for City Drive: grey-buff stone, copper domes gone green, slate roofs.
  python legislature.py OUT victoria-parliament [preview]
x along compass 102.5 ( to the right as you leave by the front door ), z to the back, from the great dome's middle; its front looks toward -z, over the harbour. y 0 the lawn. Metres.
The plan is OpenStreetMap's; heights are its and measured from photos, looked at only. No lettering; the arms over the door are only their outline."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import edge  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Frame, Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from grand import slates  # noqa: E402

TAU = math.tau


def rocks():
    """Rock-faced blocks in courses, each its own shade, weathered dark in streaks; 6.4 m to the tile, 16 courses."""
    rnd = np.random.default_rng(9)
    N = 1024
    y, x = np.mgrid[0:N, 0:N]
    row = y // 64
    at = (x + (row % 2) * 77 + (row * 37) % 50) % N
    n = 7
    own = rnd.uniform(-1, 1, (16, n))[row, at * n // N]
    v, u = (y % 64) / 64, (at * n % N) / N
    c = np.ones((N, N, 3)) * rgb(0xcbc1ae) * (1 + 0.11 * own + 0.07 * noise((N, N), 9, 11, rnd) + 0.07 * noise((N, N), 26, 30, rnd))[..., None]
    c *= (1.05 - 0.16 * v)[..., None]                                                        # each block swells: lit above, dim under
    c *= np.where((v < 0.05) | (u < 0.03), 0.66, 1.0)[..., None]
    c *= (1 - 0.14 * np.clip(noise((N, N), 200, 60, rnd), 0, 1))[..., None]
    return picture("pb_rocks", np.clip(c, 0, 1), 0.95)


def smooth_blocks():
    rnd = np.random.default_rng(5)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    row = y // 64
    at = (x + (row % 2) * 64) % N
    own = rnd.uniform(-1, 1, (8, 4))[row, at // 128]
    c = np.ones((N, N, 3)) * rgb(0xcfc6b4) * (1 + 0.05 * own + 0.05 * noise((N, N), 40, 60, rnd))[..., None]
    c *= np.where((y % 64 < 3) | (at % 128 < 3), 0.8, 1.0)[..., None]
    return picture("pb_dressed", np.clip(c, 0, 1), 0.92)


def patina():
    """Copper long gone green: sheets, runs of paler and darker down them; 5 m to the tile."""
    rnd = np.random.default_rng(6)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(0xa3d6c4) * (1 + 0.07 * noise((N, N), 90, 9, rnd) + 0.06 * noise((N, N), 30, 30, rnd))[..., None]
    c *= np.where((y % 128 < 4), 0.85, 1.0)[..., None]
    return picture("pb_patina", np.clip(c, 0, 1), 0.7, 0.05)


class Works:
    def __init__(self):
        self.k = Kit()
        m = lambda n, *a: mat("pb_" + n, *a)  # noqa: E731
        self.rock, self.smooth, self.green, self.slate = Skin(rocks(), 6.4), Skin(smooth_blocks(), 4.0), Skin(patina(), 5.0), Skin(slates("pb_slates", 0x666c74, 3), 4.4)
        self.trim, self.deep, self.pane, self.sash = m("moulding", 0xcfc6b5, 0.9), m("shade", 0x4a463f, 0.95), m("panes", 0x323a40, 0.22, 0.1), m("sash", 0x39352f, 0.8)
        self.copper, self.dark, self.gold, self.lead = m("copper", 0x9dd2c0, 0.7), m("oldcopper", 0x4f8577, 0.7), m("gilt", 0xe9b53e, 0.35, 0.5), m("lead", 0x7d7f7e, 0.95)
        self.oak = m("oak", 0x6e4a30, 0.8)
        self.plain = False                                                                    # set for the sides and backs: windows with a flat surround, no teeth

    # ---- walls and what's on them ( F: a wall's frame, s along it, y up, d out of it )
    def wall(self, F, y0, y1, s0=None, s1=None, d=0.0, skin=None):
        h = F.long / 2
        a, b = -h if s0 is None else s0, h if s1 is None else s1
        (skin or self.rock).poly(F(b, y0, d), F(a, y0, d), F(a, y1, d), F(b, y1, d))

    def course(self, F, y, high=0.3, reach=0.22, ends=0.0, m=None, d=0.0):
        turn = getattr(F, "turn", None)                                                       # ( at a corner one wall's goes on past, the next stops short of it )
        ends = ends if turn is None or d else (reach if turn == 0 else -0.03)
        h, a, b = F.long / 2 + ends, d - 0.1, d + reach
        q = [F(h, y, b), F(-h, y, b), F(-h, y + high, b), F(h, y + high, b), F(h, y, a), F(-h, y, a), F(-h, y + high, a), F(h, y + high, a)]
        self.k.add(m or self.trim, q, [(0, 1, 2, 3), (4, 5, 1, 0), (6, 7, 3, 2)] + ([(5, 6, 2, 1), (7, 4, 0, 3)] if ends > 0 or turn is None else []))

    def cornice(self, F, y, reach=0.55, teeth=True, d=0.0):
        """Two mouldings and a row of teeth under them."""
        self.course(F, y - 0.72, 0.22, reach * 0.35, 0, None, d)
        self.course(F, y - 0.32, 0.32, reach, reach * 0.9, None, d)
        if teeth and not self.plain:
            n = max(2, round(F.long / 1.15))
            for i in range(n):
                s, z = -F.long / 2 + F.long * (i + 0.5) / n, d + reach * 0.72
                q = [F(s + a, y - 0.51 + b, c) for a, b, c in ((0.2, 0, z), (-0.2, 0, z), (-0.2, 0.2, z), (0.2, 0.2, z), (0.2, 0, d), (-0.2, 0, d), (-0.2, 0.2, d), (0.2, 0.2, d))]
                self.k.add(self.trim, q, [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (7, 4, 0, 3)])

    def round_top(self, s, y0, spring, r, n=7):
        return [(s + r, y0)] + [(s + r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(s - r, y0)]

    def arched(self, F, s, y0, spring, r, d=0.0, hood=0.32, posts=True, bars=True):
        """A round-headed window: glass, its sash, a hood of cut stone over it, a slim shaft each side, a sill."""
        k = self.k
        if self.plain:
            a, b = self.round_top(s, y0, spring, r, 5), self.round_top(s, y0, spring, r + hood, 5)
            k.poly(self.pane, *[F(*q, d + 0.02) for q in a][::-1])
            k.grid(self.trim, [[F(*q, d + 0.13) for q in a], [F(*q, d + 0.13) for q in b], [F(*q, d) for q in b]], angle=30)
            self.strip(F, s, 0.09, y0, spring + r * 0.94, d + 0.05)
            self.strip(F, s, 2 * r, spring - 0.05, spring + 0.05, d + 0.06)
            return self.board(self.trim, F, s, 2 * (r + hood) + 0.1, y0 - 0.17, y0, d + 0.25)
        k.poly(self.pane, *[F(a, y, d + 0.02) for a, y in self.round_top(s, y0, spring, r)][::-1])
        if bars:
            self.strip(F, s, 0.09, y0, spring + r * 0.96, d + 0.05)
            self.strip(F, s, 2 * r, spring - 0.05, spring + 0.05, d + 0.06)
        inner, outer = self.round_top(s, spring, spring, r)[1:-1], self.round_top(s, spring, spring, r + hood)[1:-1]
        p = 0.17
        k.grid(self.trim, [[F(a, y, d) for a, y in inner], [F(a, y, d + p) for a, y in inner], [F(a, y, d + p) for a, y in outer], [F(a, y, d) for a, y in outer]], angle=30)
        if posts:
            for e in (-1, 1):
                self.board(self.trim, F, s + e * (r + hood * 0.5), hood, y0, spring, d + p)
                self.board(self.trim, F, s + e * (r + hood * 0.5), hood + 0.12, spring - 0.15, spring + 0.03, d + p + 0.06, 0.1)
        self.board(self.trim, F, s, 2 * (r + hood) + 0.1, y0 - 0.17, y0, d + 0.25)

    def strip(self, F, s, w, y, z, d):
        self.k.poly(self.sash, F(s + w / 2, y, d), F(s - w / 2, y, d), F(s - w / 2, z, d), F(s + w / 2, z, d))

    def board(self, m, F, s, w, y, z, d, back=0.2):
        a, b = s - w / 2, s + w / 2
        self.k.add(m, [F(b, y, d), F(a, y, d), F(a, z, d), F(b, z, d), F(b, y, d - back), F(a, y, d - back), F(a, z, d - back), F(b, z, d - back)], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)])

    def square(self, F, s, y0, y1, w, d=0.0, frame=True, bars=True):
        k = self.k
        k.poly(self.pane, F(s + w / 2, y0, d + 0.02), F(s - w / 2, y0, d + 0.02), F(s - w / 2, y1, d + 0.02), F(s + w / 2, y1, d + 0.02))
        if bars and w > 0.7:
            self.strip(F, s, 0.09, y0, y1, d + 0.05)
            self.strip(F, s, w, y0 + (y1 - y0) * 0.66, y0 + (y1 - y0) * 0.66 + 0.09, d + 0.06)
        if frame and self.plain:
            a, b = ([(s + w / 2 + t, y0 - t), (s + w / 2 + t, y1 + t), (s - w / 2 - t, y1 + t), (s - w / 2 - t, y0 - t)] for t in (0, 0.24))
            k.grid(self.trim, [[F(*q, d + 0.13) for q in a], [F(*q, d + 0.13) for q in b], [F(*q, d) for q in b]], True, 30)
        elif frame:
            for e in (-1, 1):
                self.board(self.trim, F, s + e * (w / 2 + 0.12), 0.24, y0, y1, d + 0.13)
            self.board(self.trim, F, s, w + 0.6, y1, y1 + 0.32, d + 0.16)
            self.board(self.trim, F, s, w + 0.6, y0 - 0.16, y0, d + 0.2)

    def eye(self, F, s, y, r, d=0.0):
        """A round window in a moulded ring."""
        ring = lambda q, z: [F(s + q * math.cos(TAU * i / 14), y + q * math.sin(TAU * i / 14), z) for i in range(14)]  # noqa: E731
        self.k.poly(self.pane, *ring(r, d + 0.02)[::-1])
        self.k.grid(self.trim, [ring(r, d), ring(r, d + 0.15), ring(r + 0.27, d + 0.15), ring(r + 0.27, d)], True, 30)

    def row(self, F, n, kind, *at, s0=None, s1=None, d=0.0, **more):
        a, b = -F.long / 2 if s0 is None else s0, F.long / 2 if s1 is None else s1
        for i in range(n):
            s = a + (b - a) * (i + 0.5) / n
            getattr(self, kind)(F, s, *at, d=d, **more)

    def balusters(self, F, s0, s1, y, d, high=0.95, every=0.5):
        k, L = self.k, s1 - s0
        k.box(self.trim, (L, 0.2, 0.36), ((s0 + s1) / 2, y, d), F)
        k.box(self.trim, (L, 0.17, 0.4), ((s0 + s1) / 2, y + high - 0.17, d), F)
        n = max(2, round(L / every))
        for i in range(n):
            s = s0 + L * (i + 0.5) / n
            self.k.grid(self.trim, [[F(s + math.cos(TAU * j / 4 + 0.8) * r, y + h, d + math.sin(TAU * j / 4 + 0.8) * r) for j in range(4)] for h, r in ((0.2, 0.09), (0.42, 0.14), (high - 0.17, 0.07))], True, 60)

    def scrolls(self, F, s, y, half, high, d, crest=False):
        """A low curled gable over a cornice."""
        k = self.k
        n = 14
        line = [(s - half + 2 * half * i / n, y + high * (0.12 + 0.88 * (0.5 - 0.5 * math.cos(math.pi * min(1, 1.25 * (1 - abs(2 * i / n - 1))))) ** 1.3)) for i in range(n + 1)]
        k.poly(self.trim, *[F(a, b, d) for a, b in [(s - half, y)] + line + [(s + half, y)]][::-1])
        k.grid(self.trim, [[F(a, b, d + 0.12) for a, b in line], [F(a, b + 0.16, d + 0.12) for a, b in line], [F(a, b + 0.16, d - 0.4) for a, b in line], [F(a, b, d - 0.4) for a, b in line]], angle=40)
        for e in (-1, 1):
            p = F(s + e * half * 0.5, y + high * 0.62, d + 0.05)
            k.ball(self.trim, 0.3 * high ** 0.5, p, (1, 1, 1), 8, 6)
        if crest:                                                                            # a shield between two beasts, a crown on it: only their outline
            c = lambda a, b, z=0.0: F(s + a, y + high + b, d + z)  # noqa: E731
            shield = [(-0.62, 1.5), (-0.62, 0.75), (-0.42, 0.25), (0, -0.05), (0.42, 0.25), (0.62, 0.75), (0.62, 1.5)]
            k.poly(self.trim, *[c(a, b, 0.32) for a, b in shield])
            k.grid(self.trim, [[c(a, b, 0.32) for a, b in shield], [c(a, b, -0.35) for a, b in shield]], True, 30)
            k.poly(self.trim, *[c(a, b, -0.35) for a, b in shield[::-1]])
            k.turned(self.trim, [(0.42, 1.55), (0.36, 1.75), (0.5, 2.0), (0.3, 2.3), (0.0, 2.45)], 8, at=(c(0, 0, -0.02)[0], y + high, c(0, 0, -0.02)[2]))
            for e in (-1, 1):                                                                # a stag and a ram, reared up against it
                k.pipe(self.trim, [c(e * 1.75, 0.15, -0.05), c(e * 1.45, 0.7, -0.05), c(e * 1.05, 1.25, 0.0)], [0.3, 0.36, 0.26], 7)
                k.pipe(self.trim, [c(e * 1.05, 1.25), c(e * 1.12, 1.7), c(e * 1.0, 1.95)], [0.2, 0.15, 0.17], 6)
                k.pipe(self.trim, [c(e * 1.0, 1.95), c(e * 0.75, 1.85)], [0.15, 0.08], 6)
                k.pipe(self.trim, [c(e * 1.8, 0.2, -0.05), c(e * 2.0, -0.35, 0.05), c(e * 1.8, -0.75, 0.05)], [0.24, 0.13, 0.1], 6)
                k.pipe(self.trim, [c(e * 1.15, 1.15, 0.12), c(e * 0.7, 1.1, 0.34)], [0.12, 0.08], 6)
                k.pipe(self.trim, [c(e * 1.05, 2.05), c(e * 1.3, 2.35), c(e * (1.2 if e > 0 else 1.6), 2.6 if e < 0 else 2.0)], 0.06, 5)
                k.ball(self.trim, 0.42, c(e * 2.7, -0.75, 0.0), (1.5, 0.7, 0.6), 8, 6)

    # ---- the green domes
    def ringed(self, m, x, z, r, y0, y1, n=8, turn=None):
        self.k.turned(m, [(r, y0), (r, y1)], n, at=(x, 0, z), turn=math.pi / n if turn is None else turn, angle=20)

    def cupola(self, x, z, r, y, big=1.0):
        """A turret's head: a ring of slots, a ledge, a ribbed green dome, a tiny open lantern and a spike."""
        k = self.k
        h = 1.25 * big
        self.ringed(self.deep, x, z, r * 0.84, y, y + h, 12)
        for i in range(8):                                                                   # piers between the slots
            a = TAU * (i + 0.5) / 8
            F = Frame((x + math.cos(a) * r * 0.86, y, z + math.sin(a) * r * 0.86), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
            k.box(self.trim, (r * 0.32, h, 0.36), (0, 0, 0), F)
        k.turned(self.trim, [(r * 0.8, y), (r * 1.08, y + 0.02), (r * 1.08, y + 0.18), (r * 0.9, y + 0.2)], 12, at=(x, 0, z))
        y += h
        k.turned(self.trim, [(r * 0.9, y), (r * 1.1, y + 0.08), (r * 1.14, y + 0.28), (r * 0.98, y + 0.32)], 12, at=(x, 0, z))
        y += 0.3
        q = r * 1.02
        up = r * 1.08
        rows = []
        n = 24
        for t in (0, 0.25, 0.5, 0.72, 0.94):
            a = t * math.pi / 2
            rows.append([(x + math.cos(TAU * i / n) * q * math.cos(a) * (1.0 if i % 2 else 0.955), y + up * math.sin(a), z + math.sin(TAU * i / n) * q * math.cos(a) * (1.0 if i % 2 else 0.955)) for i in range(n)])
        k.grid(self.copper, rows, True, 50, True)
        y += up * 0.98
        k.turned(self.dark, [(0.3 * big, y - 0.05), (0.34 * big, y + 0.1), (0.2 * big, y + 0.16), (0.2 * big, y + 0.62 * big), (0.36 * big, y + 0.66 * big), (0.3 * big, y + 0.8 * big), (0.1 * big, y + 1.05 * big), (0.13 * big, y + 1.2 * big), (0.04, y + 1.35 * big), (0.02, y + 2.0 * big)], 8, at=(x, 0, z))

    def turret(self, x, z, half, eave, skirts, slots=(1.0, 3.6), windows=(), big=1.0, faces=(0, 1, 2, 3)):
        """A square corner tower: its walls, small windows ( y0, y1, w ), three tall slots a face under its ledge ( from and to, down from it ), its cupola."""
        R = [(x - half, z - half), (x + half, z - half), (x + half, z + half), (x - half, z + half)]
        for i, (a, b) in enumerate(zip(R, R[1:] + R[:1])):
            F = edge(a, b)
            F.turn = i % 2
            self.plain = i > 0
            self.wall(F, -1.5, eave)
            for y in skirts:
                self.course(F, y, 0.28, 0.2, 0.2)
            if i in faces:
                for y0, y1, w in windows:
                    self.square(F, 0, y0, y1, w)
                if slots:
                    lo, hi = eave - slots[1], eave - slots[0]
                    for s in (-0.5, 0, 0.5):
                        self.square(F, s * half * 1.06, lo, hi, half * 0.24, frame=False, bars=False)
                    for s in (-0.76, -0.25, 0.25, 0.76):
                        self.board(self.trim, F, s * half * 1.06, half * 0.27, lo - 0.1, hi + 0.12, 0.13)
                    self.course(F, hi + 0.12, 0.2, 0.16, 0.1)
            self.cornice(F, eave, 0.42, False)
            self.scrolls(F, 0, eave, half * 0.72, 0.75 * big, 0.05)
        self.plain = False
        self.k.poly(self.lead, *[(p[0], eave, p[1]) for p in R[::-1]])
        self.cupola(x, z, half * 0.74, eave + 0.05, big)

    # ---- roofs
    def hip(self, x0, x1, z0, z1, y0, y1, over=0.35, ends=(True, True), slope=1.0, spikes=True, tint=None):
        """A slate roof on a box, its ridge along the longer way; an end that isn't hipped is a gable ( its wall is the caller's )."""
        x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
        long = x1 - x0 > z1 - z0
        P = (lambda u, y, v: (u, y, v)) if long else (lambda u, y, v: (v, y, u))
        a, b, c, d = (x0, x1, z0, z1) if long else (z0, z1, x0, x1)
        m, w = (c + d) / 2, (d - c) / 2 * slope
        r0, r1 = a + (w if ends[0] else 0), b - (w if ends[1] else 0)
        poly = lambda *q: (tint or self.slate).poly(*(q if long else q[::-1]))  # noqa: E731
        poly(P(b, y0, c), P(a, y0, c), P(r0, y1, m), P(r1, y1, m))
        poly(P(a, y0, d), P(b, y0, d), P(r1, y1, m), P(r0, y1, m))
        if ends[0]:
            poly(P(a, y0, c), P(a, y0, d), P(r0, y1, m))
        if ends[1]:
            poly(P(b, y0, d), P(b, y0, c), P(r1, y1, m))
        self.k.pipe(self.copper, [P(r0, y1, m), P(r1, y1, m)], 0.17, 5)
        for e, r, q in ((a, r0, 0), (b, r1, 1)):
            for v in (c, d):
                self.k.pipe(self.copper, [P(e, y0 + 0.02, v), P(r, y1, m)], 0.11, 4)
            if spikes:
                p = P(r, y1, m)
                self.k.turned(self.dark, [(0.2, y1), (0.08, y1 + 0.5), (0.18, y1 + 0.7), (0.02, y1 + 1.6)], 6, at=(p[0], 0, p[2]))

    def block(self, x0, x1, z0, z1, eave, levels, sides="nesw", cornice=0.5, parapet=0.0, base=True, bay=3.2, teeth=True):
        """A stone building: every wall asked for ( n the front, z0; e x1; s z1; w x0 ), its floors' windows, its ledges."""
        R = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        Fs = {}
        for name, a, b in zip("nesw", R, R[1:] + R[:1]):
            F = Fs[name] = edge(a, b)
            F.turn = "nesw".index(name) % 2
            if name not in sides:
                continue
            self.plain = name != "n" or z0 > 5
            self.wall(F, -1.5, eave + parapet)
            if base:
                self.course(F, 2.35, 0.3, 0.25, 0.25)
            n = max(1, round(F.long / bay))
            for lv in levels:
                if lv[0] == "course":
                    self.course(F, lv[1], 0.26, 0.2, 0.1)
                else:
                    self.row(F, n, *lv, s0=-F.long / 2 + 0.3, s1=F.long / 2 - 0.3)
            if cornice:
                self.cornice(F, eave, cornice, teeth)
        self.plain = False
        self.k.poly(self.lead, *[(p[0], eave - 0.05, p[1]) for p in R[::-1]])
        return Fs


BASE, GROUND, FIRST = ("square", 0.55, 1.75, 1.0), ("square", 3.6, 6.1, 1.35), ("arched", 7.75, 9.75, 0.68)
FLOORS = [BASE, GROUND, ("course", 6.85), FIRST, ("course", 11.0)]


def middle(w):
    """The front door between its two towers, the great dome over them."""
    k = w.k
    for e in (-1, 1):                                                                        # what stands back either side of the towers
        x0, x1 = sorted((e * 9.6, e * 16.2))
        R = w.block(x0, x1, -14.2, 13.0, 16.4, [], "nesw", 0.4, 1.1)
        F = R["n"]
        w.square(F, 0, 0.55, 1.75, 1.3)
        w.square(F, 0, 3.6, 6.1, 1.5)
        w.arched(F, 0, 7.75, 9.9, 0.85)
        for y in (6.85, 11.6):
            w.course(F, y, 0.3, 0.2, 0.2)
        for s in (-1.15, 1.15):
            w.arched(F, s, 12.7, 14.3, 0.72)
        S = R["e" if e > 0 else "w"]
        for y in (6.85, 11.6):
            w.course(S, y, 0.3, 0.2, 0.2)
        w.row(S, 4, "arched", 12.7, 14.3, 0.72)
        w.course(F, 17.4, 0.22, 0.12, 0.12)
        w.course(S, 17.4, 0.22, 0.12, 0.12)
        w.scrolls(F, 0, 17.5, 2.6, 0.9, -0.2)
        for z in (-8.5,):                                                                    # a tall chimney each side
            k.box(w.trim, (1.7, 6.4, 1.7), (e * 14.6, 17, z))
            k.box(w.trim, (2.1, 0.35, 2.1), (e * 14.6, 22.6, z))
            k.box(w.sash, (1.3, 1.6, 1.3), (e * 14.6, 23.2, z), None, 0.8)
    for e in (-1, 1):
        w.turret(e * 7.75, -15.0, 2.3, 20.9, (2.35, 6.85, 11.6, 16.0), (0.95, 4.2), ((3.6, 6.2, 1.0), (8.0, 10.2, 0.95), (12.9, 14.6, 0.85)), 1.25)
        w.turret(e * 7.55, 12.6, 2.2, 20.9, (16.0,), (0.95, 4.2), (), 1.25)
    F = edge((-5.45, -16.1), (5.45, -16.1))                                                  # the door's bay
    w.wall(F, 11.4, 19.0, skin=w.rock)
    w.wall(F, -1.5, 11.4, -5.45, -3.6, skin=w.smooth)
    w.wall(F, -1.5, 11.4, 3.6, 5.45, skin=w.smooth)
    # the great arch: rings stepping in, dark within, oak doors and a fanlight
    spring, r = 6.2, 3.1
    arc = [(r + 0.5) * 1.0 * math.cos(math.pi * i / 16) for i in range(17)]
    top = [(math.cos(math.pi * i / 16), math.sin(math.pi * i / 16)) for i in range(17)]
    k.grid(w.trim, [[F(a * 3.6, spring + b * 3.6, 0) for a, b in top], [F(a * 3.6, 11.4, 0) for a, b in top]], angle=20)
    for i, (q0, d0, d1) in enumerate(((3.6, 0.0, -0.45), (3.25, -0.45, -0.9), (2.9, -0.9, -1.35), (2.55, -1.35, -2.4))):
        q1 = q0 - 0.35
        k.grid(w.trim, [[F(a * q0, spring + b * q0, d0) for a, b in top], [F(a * q0, spring + b * q0, d1) for a, b in top], [F(a * q1, spring + b * q1, d1) for a, b in top]], angle=30)
        for e in (-1, 1):
            k.poly(w.trim, F(e * q0, 1.6, d0), F(e * q0, 1.6, d1), F(e * q0, spring, d1), F(e * q0, spring, d0))
            k.poly(w.trim, F(e * q0, 1.6, d1), F(e * q1, 1.6, d1), F(e * q1, spring, d1), F(e * q0, spring, d1))
    k.grid(w.trim, [[F(a * q, spring + b * q, d) for a, b in top] for q, d in ((3.6, 0), (3.6, 0.22), (4.15, 0.22), (4.15, 0))], angle=30)
    k.poly(w.pane, *[F(a * 2.2, spring + b * 2.2, -2.38) for a, b in top][::-1])
    k.poly(w.oak, F(2.2, 1.6, -2.38), F(-2.2, 1.6, -2.38), F(-2.2, spring, -2.38), F(2.2, spring, -2.38))
    for s in (-1.1, 0, 1.1):
        k.box(w.sash, (0.12, 4.6, 0.1), (s, 1.6, -2.33), F)
    k.box(w.trim, (4.4, 0.25, 0.3), (0, spring - 0.1, -2.3), F)
    k.box(w.trim, (0.7, 1.1, 0.5), (0, spring + 3.35, 0.15), F)                               # its keystone
    for e in (-1, 1):                                                                        # a niche each side, a figure in it, a round badge over
        w.arched(F, e * 4.75, 6.6, 8.4, 0.5, hood=0.22, bars=False)
        q = F(e * 4.75, 6.6, 0.12)
        k.turned(w.trim, [(0.3, 0), (0.34, 0.5), (0.26, 1.15), (0.33, 1.4), (0.13, 1.65)], 8, at=q)
        k.ball(w.trim, 0.2, (q[0], q[1] + 1.85, q[2]), (1, 1.15, 1), 8, 6)
        w.eye(F, e * 4.65, 10.2, 0.32)
    for i in range(9):                                                                       # the steps, wide and shallow, up between low walls
        out, y = 0.5 + (8 - i) * 0.42, i * 0.18 - 0.1                                          # ( narrow between the towers, wide in front of them )
        k.box(w.trim, (10.8, 0.19, min(out, 1.2)), (0, y, min(out, 1.2) / 2), F)
        if out > 1.3:
            k.box(w.trim, (12.2, 0.19, out - 1.24), (0, y, (out + 1.24) / 2), F)
    k.box(w.trim, (10.8, 1.7, 2.4), (0, -0.05, -1.2), F)
    for e in (-1, 1):
        k.box(w.trim, (0.9, 1.9, 3.2), (e * 6.6, -0.2, 2.9), F)
        k.pipe(w.sash, [F(e * 6.6, 1.7, 3.9), F(e * 6.6, 4.4, 3.9)], 0.07, 6)
        for a, b in ((0, 4.75), (-0.4, 4.3), (0.4, 4.3)):
            k.ball(mat("pb_globe", 0xf4f1e6, 0.4), 0.2, F(e * 6.6 + a, b, 3.9), (1, 1, 1), 8, 6)
    # the balcony over it, five arched windows, five round ones, the ledge and the arms
    k.box(w.trim, (10.9, 0.45, 1.5), (0, 11.0, 0.6), F)
    for i in range(7):
        k.box(w.trim, (0.45, 0.6, 1.0), (-4.5 + i * 1.5, 10.45, 0.45), F)
    w.balusters(F, -5.4, -1.7, 11.45, 1.15)
    w.balusters(F, 1.7, 5.4, 11.45, 1.15)
    k.box(w.trim, (3.4, 1.15, 0.4), (0, 11.45, 1.15), F)
    w.row(F, 5, "arched", 12.2, 14.2, 0.62)
    w.course(F, 15.55, 0.3, 0.25)
    w.row(F, 5, "eye", 17.1, 0.52)
    for i in range(6):
        w.board(w.trim, F, -5.3 + 10.6 * i / 5, 0.32, 15.85, 18.3, 0.16)
    w.cornice(F, 19.2, 0.55)
    w.scrolls(F, 0, 19.2, 4.6, 1.7, 0.1, True)
    k.poly(w.lead, *[(x, 18.9, z) for x, z in ((-9.75, -16), (-9.75, 13), (9.75, 13), (9.75, -16))])
    for a, b in (((9.75, -13), (9.75, 13)), ((-9.75, 13), (-9.75, -13))):                    # the sides of that roof, over the lower ones beside it
        W = edge(a, b)
        w.wall(W, 15.8, 18.9)
        w.course(W, 18.65, 0.3, 0.2, 0.0)
    # ---- the drum: eight sides, three arched lights in each between shafts, a balustrade, a narrower stage, curled gables
    R = 7.5 / math.cos(math.pi / 8)
    plan = lambda r: [(r * math.cos(TAU * (i + 0.5) / 8), r * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)]  # noqa: E731
    P = plan(R)
    for j, (a, b) in enumerate(zip(P, P[1:] + P[:1])):
        F = edge(a, b)
        F.turn = j % 2
        w.wall(F, 18.0, 25.4, skin=w.smooth)
        w.course(F, 21.3, 0.3, 0.22, 0.1)
        for s in (-1.62, 0, 1.62):
            w.arched(F, s, 21.9, 23.4, 0.46, hood=0.24, posts=False)
        for s in (-2.6, -0.81, 0.81, 2.6):
            k.pipe(w.trim, [F(s, 21.6, 0.28), F(s, 24.5, 0.28)], 0.2, 7, caps=False)
            k.box(w.trim, (0.55, 0.22, 0.6), (s, 24.45, 0.25), F)
        w.cornice(F, 25.7, 0.65)
        w.balusters(F, -2.65, 2.65, 25.7, -0.15, 0.95, 0.5)
        c = F(F.long / 2, 25.7, 0)                                                            # a post at each corner
        k.turned(w.trim, [(0.42, 0), (0.42, 1.0), (0.5, 1.02), (0.5, 1.2), (0.0, 1.35)], 8, at=(c[0] * 0.965, c[1], c[2] * 0.965))
    Q = plan(R * 0.905)
    for j, (a, b) in enumerate(zip(Q, Q[1:] + Q[:1])):
        F = edge(a, b)
        F.turn = j % 2
        w.wall(F, 25.4, 29.5, skin=w.smooth)
        for s in (-1.7, 0, 1.7):
            w.board(w.deep, F, s, 1.05, 27.3, 28.35, 0.03, 0.05)
            w.board(w.trim, F, s, 0.95, 27.35, 28.3, 0.07, 0.1)
        w.cornice(F, 29.4, 0.45, True)
        w.scrolls(F, 0, 29.4, 2.2, 1.0, 0.1)
        for e in (-1,):
            k.ball(w.trim, 0.36, F(e * F.long / 2, 29.9, 0.1), (1, 1.3, 1), 8, 6)
    k.poly(w.lead, *[(p[0], 25.6, p[1]) for p in P[::-1]])
    # ---- the dome: eight curved sides, ribs up its corners, raised lozenges between
    r0, y0, up = 6.75, 29.4, 7.0
    prof = lambda t: (r0 * math.cos(t * math.pi / 2) ** 0.86, y0 + up * math.sin(t * math.pi / 2))  # noqa: E731
    ends = 0.86
    for i in range(8):
        a0, a1 = TAU * (i + 0.5) / 8, TAU * (i + 1.5) / 8

        def at(u, v, d, a0=a0, a1=a1):
            r, y = prof(v * ends)
            r = (r + d) / math.cos(math.pi / 8)
            c = (math.cos(a0) + (math.cos(a1) - math.cos(a0)) * u) * r
            s = (math.sin(a0) + (math.sin(a1) - math.sin(a0)) * u) * r
            return (c, y + d * 0.4, s)
        n = 12
        for j in range(n):
            w.green.poly(at(1, j / n, 0), at(0, j / n, 0), at(0, (j + 1) / n, 0), at(1, (j + 1) / n, 0))
        k.pipe(w.copper, [at(0, j / n, 0.05) for j in range(n + 1)], [0.27 - 0.1 * j / n for j in range(n + 1)], 6, caps=False)
        for v0, v1, m in ((0.05, 0.33, 3), (0.37, 0.62, 3), (0.66, 0.92, 1)):
            for q in range(m):
                u0, u1 = 0.1 + 0.8 * q / m, 0.1 + 0.8 * (q + 1) / m
                pad = (u1 - u0) * 0.1
                C = [(u0 + pad, v0), (u1 - pad, v0), (u1 - pad, v1), (u0 + pad, v1)]
                ins = [(u0 + pad * 2.2, v0 + 0.02), (u1 - pad * 2.2, v0 + 0.02), (u1 - pad * 2.2, v1 - 0.02), (u0 + pad * 2.2, v1 - 0.02)]
                for j in range(4):                                                           # a raised frame, a diamond in it
                    l = (j + 1) % 4
                    k.poly(w.copper, at(*C[j], 0.02), at(*C[l], 0.02), at(*ins[l], 0.13), at(*ins[j], 0.13))
                uu, vv = (u0 + u1) / 2, (v0 + v1) / 2
                D = [(uu, v0 + 0.05), (u1 - pad * 3.4, vv), (uu, v1 - 0.05), (u0 + pad * 3.4, vv)]
                for j in range(4):
                    k.poly(w.copper, at(*D[j], 0.03), at(*D[(j + 1) % 4], 0.03), at(uu, vv, 0.2))
    # the lantern: a skirt, eight posts round the open middle, a little dome, the gilded captain
    yt = prof(ends)[1]
    k.turned(w.dark, [(1.95, yt - 0.35), (2.0, yt), (1.6, yt + 0.15), (1.35, yt + 1.0), (1.65, yt + 1.1), (1.65, yt + 1.3), (0.0, yt + 1.3)], 8, turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(w.dark, [(1.3 * math.cos(a), yt + 1.3, 1.3 * math.sin(a)), (1.3 * math.cos(a), yt + 3.6, 1.3 * math.sin(a))], 0.13, 6, caps=False)
    k.turned(w.copper, [(1.15, (yt + 0.5) + 3.0), (1.85, (yt + 0.5) + 3.15), (1.85, (yt + 0.5) + 3.35), (1.35, (yt + 0.5) + 3.6), (1.1, (yt + 0.5) + 4.1), (0.65, (yt + 0.5) + 4.5), (0.4, (yt + 0.5) + 4.7), (0.42, (yt + 0.5) + 4.95), (0.0, (yt + 0.5) + 4.95)], 8, turn=math.pi / 8, angle=30)
    y = (yt + 0.5) + 4.9
    G = w.gold
    for e in (-0.13, 0.13):
        k.pipe(G, [(e, y, 0.02), (e, y + 0.95, 0.0)], [0.1, 0.13], 6)
    k.turned(G, [(0.27, y + 0.75), (0.3, y + 1.0), (0.25, y + 1.25), (0.32, y + 1.65), (0.12, y + 1.8)], 8)
    k.ball(G, 0.16, (0, y + 1.97, 0), (1, 1.2, 1), 8, 6)
    k.box(G, (0.44, 0.1, 0.2), (0, y + 2.1, 0))
    k.pipe(G, [(0.3, y + 1.6, 0), (0.42, y + 1.2, -0.1), (0.3, y + 1.0, -0.2)], 0.08, 5)
    k.pipe(G, [(-0.3, y + 1.6, 0), (-0.55, y + 1.45, -0.1)], 0.08, 5)
    k.pipe(G, [(-0.55, y, -0.1), (-0.55, y + 3.0, -0.1)], 0.04, 5)
    k.poly(G, (-0.55, y + 2.9, -0.1), (-0.95, y + 1.5, 0.0), (-0.55, y + 1.3, -0.1))
    k.poly(G, (-0.55, y + 1.3, -0.1), (-0.95, y + 1.5, 0.0), (-0.55, y + 2.9, -0.1))


def wings(w):
    k = w.k
    for e in (-1, 1):
        X = lambda a, b: tuple(sorted((e * a, e * b)))  # noqa: E731,B023
        out, inn = ("e", "w") if e > 0 else ("w", "e")
        # the long low wing, its slate roof
        x0, x1 = X(16.2, 30.8)
        w.block(x0, x1, -9.2, 1.2, 12.6, FLOORS, "ns", 0.5, bay=2.45)
        w.hip(x0, x1, -9.2, 1.2, 12.6, 15.3, 0.45, (False, False), spikes=False)
        for x in (19.5,):                                                                    # a sharp copper vent on its ridge
            k.box(w.copper, (1.1, 1.2, 1.1), (e * x, 14.7, -4))
            k.turned(w.copper, [(0.95, 15.9), (0.5, 16.7), (0.06, 18.0), (0.03, 19.2)], 4, at=(e * x, 0, -4), turn=math.pi / 4, angle=20)
        # the pavilion at its end, turrets on its corners, a gable to the front; the long house behind it
        x0, x1 = X(30.8, 43.2)
        F = w.block(x0, x1, -10.9, 9.0, 15.6, [], "nesw", 0.5)
        n = F["n"]
        for y in (6.85, 11.0):
            w.course(n, y, 0.28, 0.2)
        w.row(n, 3, "square", 0.55, 1.75, 1.0, s0=-3.9, s1=3.9)
        w.row(n, 3, "square", 3.6, 6.1, 1.35, s0=-3.9, s1=3.9)
        w.row(n, 3, "arched", 7.75, 9.75, 0.68, s0=-3.9, s1=3.9)
        w.row(n, 3, "eye", 13.1, 0.5, s0=-3.9, s1=3.9)
        g = 4.2                                                                              # its gable, coped, over the ledge
        w.rock.poly(n(g, 15.6, -0.1), n(-g, 15.6, -0.1), n(0, 17.7, -0.1))
        for s in (-1, 1):
            k.pipe(w.trim, [n(s * (g + 0.2), 15.6, -0.05), n(0, 17.85, -0.05)], 0.2, 4)
        k.ball(w.trim, 0.3, n(0, 18.1, -0.05), (1, 1.5, 1), 8, 6)
        w.hip(x0, x1, -10.9, 9.0, 15.6, 20.2, 0.3, (True, False), 0.8)
        w.plain = True
        for name in (out, inn):
            for lv in (FLOORS[0], FLOORS[1], FLOORS[3]):
                w.row(F[name], 4 if name == out else 3, *lv, s0=-6.6, s1=6.6)
            for y in (6.85, 11.0):
                w.course(F[name], y, 0.28, 0.2)
            w.row(F[name], 4, "eye", 13.1, 0.5, s0=-6.6, s1=6.6)
        w.plain = False
        F = w.block(x0, x1, 9.0, 40.4, 15.6, FLOORS + [("arched", 12.0, 13.3, 0.5)], "ew", 0.5, bay=3.1)
        w.hip(x0, x1, 8.0, 41.4, 15.6, 20.6, 0.3, (False, False), 0.8)
        F = w.block(x0, x1, 40.4, 59.5, 14.6, FLOORS, "esw", 0.5, bay=3.0)
        w.hip(x0, x1, 40.4, 59.5, 14.6, 18.6, 0.3, (False, True), 0.8)
        for x, z in ((32.4, -9.9), (43.0, -9.9), (43.2, 8.5), (31.4, 40.2), (43.2, 40.2), (32.4, 58.9), (43.2, 58.9)):
            w.turret(e * x, z, 1.95, 16.6, (2.35, 6.85, 11.0), (0.8, 3.0), ((3.7, 5.9, 0.7), (7.8, 9.9, 0.8)) if z < 0 or z > 50 or x > 42 else (), 1.0)
        # behind: the low rooms by the courts, the back wing to the hall
        a, b = X(20.4, 31)
        w.block(a, b, 1.2, 6.2, 12.0, [GROUND, FIRST], "ens" if e < 0 else "wns", 0.3, bay=3.2, teeth=False)
        a, b = X(9.8, 31)
        w.block(a, b, 32.0, 42.2, 14.4, FLOORS, "ns", 0.4, bay=3.0, teeth=False)
        w.hip(a, b, 32.0, 42.2, 14.4, 17.6, 0.3, (False, False), 0.9, False)
        a, b = X(9.8, 16.6)
        w.block(a, b, 12.8, 32.2, 14.2, FLOORS, "e" if e > 0 else "w", 0.4, bay=3.0, teeth=False)
        # the block that stands by itself, a round green dome on each of its corners, an open walk to it
        a, b = X(56.9, 75.4)
        w.block(a, b, -23.0, 2.1, 13.8, FLOORS, "nesw", 0.5, bay=3.0)
        w.hip(a, b, -23.0, 2.1, 13.8, 18.2, 0.3)
        for x in (59.9, 72.4):
            for z in (-20.0, -0.9):
                h = 3.25
                T = [(e * (x + (0.35 if x > 66 else -0.35)) + s * h, z + (0.35 if z > -10 else -0.35) + t * h) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                for j, (p, r) in enumerate(zip(T, T[1:] + T[:1])):
                    W = edge(p, r)
                    W.turn, w.plain = j % 2, j > 0
                    w.wall(W, -1.5, 15.6)
                    for y in (2.35, 6.85, 11.0):
                        w.course(W, y, 0.28, 0.2, 0.2)
                    w.square(W, 0, 3.6, 6.1, 1.6)
                    w.arched(W, 0, 7.75, 9.6, 0.85)
                    w.row(W, 3, "square", 12.0, 13.9, 0.6, s0=-2, s1=2, frame=False)
                    w.cornice(W, 15.6, 0.45, False)
                w.plain = False
                c = (e * (x + (0.35 if x > 66 else -0.35)), z + (0.35 if z > -10 else -0.35))
                k.poly(w.lead, *[(p[0], 15.6, p[1]) for p in T[::-1]])
                k.turned(w.trim, [(2.95, 15.6), (2.95, 16.2), (3.1, 16.3), (3.1, 16.5), (2.8, 16.5)], 16, at=(c[0], 0, c[1]))
                k.turned(w.copper, [(2.9, 16.5), (2.75, 17.2), (2.3, 17.95), (1.5, 18.6), (0.6, 18.95), (0.3, 19.0), (0.34, 19.4), (0.1, 19.6), (0.02, 20.4)], 20, at=(c[0], 0, c[1]))
        a, b = X(44.9, 56.6)
        for z in (-3.0, 0.6):
            for i in range(5):
                k.pipe(w.trim, [(a + 0.6 + (b - a - 1.2) * i / 4, 0, z), (a + 0.6 + (b - a - 1.2) * i / 4, 5.7, z)], 0.3, 8)
        k.box(w.trim, (b - a, 1.1, 4.4), ((a + b) / 2, 5.7, -1.2))
        k.box(w.trim, (b - a, 0.25, 4.9), ((a + b) / 2, 6.8, -1.2))


def back(w):
    k = w.k
    # the chamber where they sit
    w.block(-10, 10, 13, 45.8, 17.6, [("arched", 14.2, 15.7, 0.7)], "esw", 0.45, bay=3.2, base=False)
    w.hip(-10, 10, 13, 45.8, 17.6, 22.6, 0.4, (False, True), 0.7)
    for z in (23.6, 41.0):
        k.turned(w.copper, [(1.1, 22.0), (1.1, 23.2), (1.35, 23.3), (1.0, 24.0), (0.1, 24.8), (0.03, 25.8)], 8, at=(0, 0, z))
    w.block(-4, 4, 45.6, 52, 14.5, FLOORS, "ew", 0.4, bay=3)
    # the library: a cross with a tall middle under a slate and copper hat, small domes at its corners
    tall = [GROUND, ("course", 6.85), ("arched", 8.2, 11.6, 0.8), ("course", 13.0), ("square", 14.0, 18.6, 0.95), ("course", 19.2)]
    w.block(-10.8, 10.8, 58, 79.4, 24.0, tall, "nesw", 0.6, bay=3.4)
    for a in ((-6.6, 6.6, 51.8, 58.2), (-6.6, 6.6, 79.2, 85.2), (-16.0, -10.6, 62, 75.2), (10.6, 16.0, 62, 75.2)):
        w.block(*a, 22.3, tall, "nesw", 0.55, bay=2.6)
        for x in a[:2]:
            for z in a[2:]:
                if max(abs(x) - 10.8, abs(z - 68.7) - 10.7) > 0.5:
                    k.box(w.trim, (1.7, 25.2, 1.7), (x, -1.0, z))
                    k.turned(w.trim, [(0.9, 24.2), (0.95, 24.5), (0.3, 25.0), (0.36, 25.5), (0.0, 25.9)], 8, at=(x, 0, z))
    for x in (-8.6, 8.6):
        for z in (60.2, 77.2):
            w.cupola(x, z, 1.9, 24.0, 1.1)
    w.block(-10.3, 10.3, 79.3, 87.4, 11.5, [GROUND, FIRST], "esw", 0.45, bay=3.3)
    R = [(-6.6, 62.1), (6.6, 62.1), (6.6, 75.3), (-6.6, 75.3)]
    for j, (a, b) in enumerate(zip(R, R[1:] + R[:1])):
        W = edge(a, b)
        W.turn = j % 2
        w.wall(W, 23.8, 26.0, skin=w.smooth)
        w.row(W, 4, "arched", 24.3, 25.0, 0.5, posts=False)
        w.cornice(W, 26.2, 0.4)
        p = [W(W.long / 2 + 0.3, 26.2, 0.3), W(-W.long / 2 - 0.3, 26.2, 0.3), W(-W.long / 2 + 1.9, 29.6, -1.9), W(W.long / 2 - 1.9, 29.6, -1.9)]
        w.slate.poly(*p)
        k.pipe(w.copper, [p[1], p[2]], 0.13, 4)
        k.pipe(w.copper, [p[2], p[3]], 0.16, 4)
    k.poly(w.lead, *[(x * 4.7, 29.6, 68.7 + z * 4.7) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
    k.turned(w.copper, [(1.6, 29.5), (1.6, 31), (1.9, 31.1), (1.3, 32.1), (0.15, 33.0), (0.03, 34.2)], 8, at=(0, 0, 68.7))


def house(name):
    w = Works()
    for part in (middle, wings, back):
        if part.__name__ in os.environ.get("ONLY", "middle,wings,back").split(","):
            part(w)
    o = join([s.solid(n) for s, n in ((w.rock, "rock"), (w.smooth, "smooth"), (w.green, "green"), (w.slate, "slate")) if s.faces] + [w.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.5, 10, True)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [house(name)])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,16,0,60").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((180, 5), (205, 14), (20, 25), (160, 40)), 1100)

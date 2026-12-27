"""Fort Langley, the Hudson's Bay Company's old trading fort, for City Drive: the log palisade with the walk behind it, its two bastions, the white Big House and storehouse
with their red shutters, and the dark squared-timber stores round the green.
  python langley.py OUT langley-fort [preview]    ( x east, z south of 49.1678, -122.5718; y 0 the ground )
Plan from OpenStreetMap, heights from Canada's public lidar, the look from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

# the palisade, ( east, north )
LINE = [(-3, 61), (-43, 10), (-53, 18), (-107, -50), (-76, -77), (-65, -88), (-24, -57), (60, 45), (12, 76), (0, 63)]
GATE = 6          # the stretch from LINE[ GATE ] that has the gate in its middle
WALK = (7, 8, 9)  # the stretches with a walk behind them
SINK = -4.0       # the logs run into the ground


def timber(name, colour, light, rnd, seam=0.42):
    """Squared logs laid one on another, 4 m by 3.4 m: a dark line between each, grain and a few knots."""
    H, W = 256, 256
    y, x = np.mgrid[0:H, 0:W]
    row = (y // 32).astype(int)
    c = np.ones((H, W, 3)) * rgb(colour)
    c *= (1 + 0.13 * noise((H, W), 2, 60, rnd) + 0.09 * noise((H, W), 26, 70, rnd))[..., None]
    c *= (1 + light * (rnd.random(8)[row % 8] - 0.5))[..., None]
    f = (y % 32) / 32
    c *= (1 - seam * np.exp(-((np.minimum(f, 1 - f)) / 0.05) ** 2))[..., None]
    return Skin(picture(name, np.clip(c, 0, 1), 0.95), 3.4)


def shingles(rnd):
    """Split cedar gone grey, a few with moss. 4 m."""
    N = 256
    y, x = np.mgrid[0:N, 0:N]
    row = y // 16
    u = (x + (row * 37) % 23) // 11
    tone = rnd.random((64, 64))[row % 16, u % 23]
    c = rgb(0xa3998c) + (rgb(0x776d60) - rgb(0xa3998c)) * tone[..., None]
    c = c * (1 + 0.1 * noise((N, N), 3, 2, rnd) + 0.1 * noise((N, N), 50, 50, rnd))[..., None]
    c *= (1 - 0.45 * np.exp(-((y % 16) / 2.0)))[..., None]
    c *= (1 - 0.3 * ((x + (row * 37) % 23) % 11 < 1))[..., None]
    return Skin(picture("fl_shingles", np.clip(c, 0, 1), 0.95), 4.0)


class House:
    """A house on its own axes: u along it, v across, its middle at (x, z), turned so u runs the way ( ux, uz )."""

    def __init__(self, f, ring, long_first):
        P = np.array(ring, float)
        self.f = f
        self.c = P.mean(0)
        a, b = P[1] - P[0], P[2] - P[1]
        a, b = (a, b) if long_first else (b, a)
        self.L, self.W = np.linalg.norm(a), np.linalg.norm(b)
        self.u = a / self.L
        self.v = np.array((-self.u[1], self.u[0]))

    def at(self, u, y, v):
        p = self.c + self.u * u + self.v * v
        return (p[0], y, p[1])

    def side(self, i):
        """A wall's own frame, for Kit.box: s along it, y, d out of it. 0 and 2 the long ones."""
        half = (self.W if i % 2 == 0 else self.L) / 2
        s = 1 if i < 2 else -1
        if i % 2 == 0:
            return lambda a, y, d=0.0: self.at(-a * s, y, s * (half + d))
        return lambda a, y, d=0.0: self.at(s * (half + d), y, a * s)

    def quad(self, skin, *pts):
        P = [self.at(*p) for p in pts]
        skin.poly(*P)

    def walls(self, skin, y0, y1):
        L, W = self.L / 2, self.W / 2
        c = [(-L, -W), (L, -W), (L, W), (-L, W)]
        for i in range(4):
            a, b = c[(i + 1) % 4], c[i]
            self.quad(skin, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))

    def roof(self, skin, wall, y, top, eave=0.55, hip=None):
        """hip: how far in from each end the ridge stops ( None: gables )."""
        f = self.f
        L, W = self.L / 2, self.W / 2
        e = eave
        drop = (top - y) / W * e
        r = L + e if hip is None else L - hip
        for s in (1, -1):
            q = [(s * (L + e), y - drop, s * (W + e)), (-s * (L + e), y - drop, s * (W + e)), (-s * r, top, 0), (s * r, top, 0)]
            self.quad(skin, *q[::-1])
            self.quad(f.dark_wood, *[(a, b - 0.14, c) for a, b, c in q])
            if hip is None:
                self.quad(wall, *[(s * L, y, W * s), (s * L, top - 0.05, 0), (s * L, y, -W * s)][::1])
                f.k.pipe(f.trim, [self.at(s * r, y - drop - 0.05, W + e), self.at(s * r, top - 0.05, 0), self.at(s * r, y - drop - 0.05, -W - e)], 0.1, 4)
            else:
                q = [(s * (L + e), y - drop, -s * (W + e)), (s * (L + e), y - drop, s * (W + e)), (s * r, top, 0)]
                self.quad(skin, *q[::-1])
                self.quad(f.dark_wood, *[(a, b - 0.14, c) for a, b, c in q])
        f.k.pipe(f.ridge, [self.at(-r, top + 0.03, 0), self.at(r, top + 0.03, 0)], 0.13, 5)
        if hip is not None:
            for s in (1, -1):
                for t in (1, -1):
                    f.k.pipe(f.ridge, [self.at(s * r, top + 0.02, 0), self.at(s * (L + e), y - drop + 0.02, t * (W + e))], 0.1, 5)

    def posts(self, y0, y1, gap=3.0, m=None):
        """The upright posts the logs are slotted into."""
        f = self.f
        for i in range(4):
            F = self.side(i)
            long = self.L if i % 2 == 0 else self.W
            n = max(1, round(long / gap))
            for j in range(n + 1):
                f.k.box(m or f.post, (0.26, y1 - y0, 0.09), (-long / 2 + 0.13 + (long - 0.26) * j / n, y0, 0.02), F)

    def window(self, i, s, y, w=0.95, h=1.35, frame=None, leaf=None, panes=(3, 4)):
        f, F = self.f, self.side(i)
        frame = frame or f.red
        f.k.box(f.glass, (w, h, 0.05), (s, y, 0.02), F)
        for e in (-1, 1):
            f.k.box(frame, (0.1, h + 0.16, 0.12), (s + e * (w / 2 + 0.03), y - 0.08, 0.05), F)
            if leaf:
                f.k.box(leaf, (w * 0.5, h + 0.1, 0.07), (s + e * (w * 0.78 + 0.05), y - 0.05, 0.05), F)
                for q in (0.25, 0.75):
                    f.k.box(f.iron, (w * 0.42, 0.05, 0.03), (s + e * (w * 0.78 + 0.05), y + h * q, 0.1), F)
        for q in (-0.08, h):
            f.k.box(frame, (w + 0.2, 0.1, 0.14), (s, y + q, 0.05), F)
        for j in range(1, panes[0]):
            f.k.box(frame, (0.035, h, 0.04), (s - w / 2 + w * j / panes[0], y, 0.05), F)
        for j in range(1, panes[1]):
            f.k.box(frame, (w, 0.035, 0.04), (s, y + h * j / panes[1], 0.05), F)

    def door(self, i, s, w=1.1, h=2.2, y=0.0, m=None, frame=None):
        f, F = self.f, self.side(i)
        f.k.box(m or f.board, (w, h, 0.08), (s, y, 0.03), F)
        for e in (-1, 1):
            f.k.box(frame or f.post, (0.14, h + 0.1, 0.16), (s + e * (w / 2 + 0.07), y, 0.05), F)
        f.k.box(frame or f.post, (w + 0.28, 0.16, 0.16), (s, y + h, 0.05), F)
        for q in (0.3, h - 0.45):
            f.k.box(f.iron, (w * 0.8, 0.08, 0.04), (s, y + q, 0.09), F)

    def chimney(self, u, v, y0, y1, w=1.0):
        f = self.f
        q = [(u - w / 2, v - w / 2), (u + w / 2, v - w / 2), (u + w / 2, v + w / 2), (u - w / 2, v + w / 2)]
        for i in range(4):
            a, b = q[(i + 1) % 4], q[i]
            self.quad(f.stone, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))
        self.quad(f.stone, *[(a, y1, b) for a, b in q[::-1]])
        f.k.pipe(f.clay, [self.at(u, y1, v), self.at(u, y1 + 0.5, v)], 0.2, 8)


class Fort:
    def __init__(self):
        rnd = self.rnd = np.random.default_rng(11)
        self.k = Kit()
        self.white = timber("fl_white", 0xe9e6dc, 0.05, rnd, 0.16)
        self.brown = timber("fl_brown", 0x7b5c48, 0.4, rnd)
        self.cedar = timber("fl_cedar", 0xa87a55, 0.5, rnd)
        self.dark_wood = timber("fl_under", 0x3b2f27, 0.3, rnd)
        self.deck = timber("fl_walk", 0x8f877b, 0.4, rnd)
        self.shingle = shingles(rnd)
        c = np.ones((128, 128, 3)) * rgb(0x9a8f80) * (1 + 0.2 * noise((128, 128), 9, 12, rnd))[..., None]
        self.stone = Skin(picture("fl_chimney", np.clip(c, 0, 1), 0.95), 2.0)
        c = np.ones((256, 64, 3)) * rgb(0xb5aa9a) * (1 + 0.16 * noise((256, 64), 70, 2, rnd) + 0.1 * noise((256, 64), 20, 8, rnd))[..., None]
        c[200:] *= np.linspace(1, 0.62, 56)[:, None, None]
        self.logs = Skin(picture("fl_logs", np.clip(c, 0, 1), 0.95), 4.6)
        for n, m, r in (("red", 0x7d2a26, 0.7), ("post", 0x5f493a, 0.95), ("board", 0x866a52, 0.95), ("iron", 0x232220, 0.6), ("glass", 0x2a3338, 0.15), ("trim", 0x5d5145, 0.95),
                        ("ridge", 0x6d6458, 0.95), ("clay", 0xa65f42, 0.9), ("rail", 0x8f877a, 0.95), ("canvas", 0xd9cba6, 0.9), ("bateau", 0x8f3328, 0.8), ("flag", 0xf2f0ea, 0.8),
                        ("maple", 0xc0281f, 0.8), ("barrel", 0x6b4630, 0.85), ("cut", 0xb58f62, 0.95), ("pale_post", 0xdedacd, 0.8)):
            setattr(self, n, mat("fl_" + n, m, r))

    def log(self, x, z, tx, tz, h, r):
        """One upright log: six sides, its top cut on a slant."""
        ring = [(x + r * math.cos(a), z + r * math.sin(a)) for a in (math.tau * i / 5 + 0.3 for i in range(5))]
        shift = self.rnd.random() * 3
        for i in range(5):
            a, b = ring[(i + 1) % 5], ring[i]
            n = len(self.logs.pts)
            self.logs.pts += [(a[0], SINK, a[1]), (b[0], SINK, b[1]), (b[0], h, b[1]), (a[0], h, a[1])]
            u = (shift + i / 5) * 0.35
            self.logs.at += [(u + 0.06, -0.6), (u, -0.6), (u, 0.98), (u + 0.06, 0.98)]
            self.logs.faces.append((n, n + 1, n + 2, n + 3))
        self.k.poly(self.rail, *[(a, h, b) for a, b in ring[::-1]])

    def palisade(self):
        k, rnd = self.k, self.rnd
        pts = [(x, -n) for x, n in LINE]
        mid = np.array((-18.0, 5.0))
        for i, (ax, az) in enumerate(pts):
            bx, bz = pts[(i + 1) % len(pts)]
            L = math.hypot(bx - ax, bz - az)
            tx, tz = (bx - ax) / L, (bz - az) / L
            n = np.array((-tz, tx))
            n = n if (mid - np.array(((ax + bx) / 2, (az + bz) / 2))) @ n > 0 else -n                  # into the fort
            count = int(L / 0.45)
            for j in range(count):
                s = L * (j + 0.5) / count
                if i == GATE and abs(s - L / 2) < 2.6:
                    continue
                self.log(ax + tx * s, az + tz * s, tx, tz, 4.25 + rnd.uniform(-0.16, 0.2), rnd.uniform(0.225, 0.26))
            at = lambda s, d: (ax + tx * s + n[0] * d, az + tz * s + n[1] * d)  # noqa: E731,B023
            for a, b in (((0, L),) if i != GATE else ((0, L / 2 - 2.8), (L / 2 + 2.8, L))):
                p, q = at(a, 0.27), at(b, 0.27)
                k.pipe(self.trim, [(p[0], 3.3, p[1]), (q[0], 3.3, q[1])], 0.12, 4)
                k.pipe(self.trim, [(p[0], 1.2, p[1]), (q[0], 1.2, q[1])], 0.12, 4)
            if i in WALK:                                                    # the walk men stood guard on, and its board rail
                a, b, c, d = at(0.6, 0.35), at(L - 0.6, 0.35), at(L - 0.6, 2.0), at(0.6, 2.0)
                q = [(p[0], 2.5, p[1]) for p in (a, b, c, d)]
                up = np.cross(np.subtract(q[1], q[0]), np.subtract(q[2], q[0]))[1] > 0
                self.deck.poly(*(q if up else q[::-1]))
                self.dark_wood.poly(*[(x, 2.38, z) for x, _, z in (q[::-1] if up else q)])
                m = max(2, round(L / 2.6))
                for j in range(m + 1):
                    s = 0.6 + (L - 1.2) * j / m
                    p = at(s, 2.0)
                    k.pipe(self.rail, [(p[0], -0.5, p[1]), (p[0], 3.75, p[1])], 0.1, 6)
                for y, w in ((2.32, 0.3), (2.85, 0.28), (3.3, 0.28)):
                    p, q = at(0.6, 2.06), at(L - 0.6, 2.06)
                    for f in (0, 1):
                        o = 0.05 * (1 if f else -1)
                        r = [(p[0] + n[0] * o, y, p[1] + n[1] * o), (q[0] + n[0] * o, y, q[1] + n[1] * o), (q[0] + n[0] * o, y + w, q[1] + n[1] * o), (p[0] + n[0] * o, y + w, p[1] + n[1] * o)]
                        self.deck.poly(*(r if f else r[::-1]))
                p, q = at(0.6, 2.05), at(L - 0.6, 2.05)
                k.pipe(self.rail, [(p[0], 3.75, p[1]), (q[0], 3.75, q[1])], 0.13, 4)
            if i == GATE:
                mx, mz = ax + tx * L / 2, az + tz * L / 2
                for off in (-2.75, 2.75):
                    k.box(self.post, (0.55, 5.4 - SINK, 0.55), (mx + tx * off, SINK, mz + tz * off))
                k.pipe(self.post, [(mx - tx * 3.3, 5.2, mz - tz * 3.3), (mx + tx * 3.3, 5.2, mz + tz * 3.3)], 0.3, 6)
                for off, s in ((-2.5, 1), (2.5, -1)):                        # the two leaves stand open, inward
                    h = (mx + tx * off, mz + tz * off)
                    e = (h[0] + n[0] * 2.45 - tx * s * 0.4, h[1] + n[1] * 2.45 - tz * s * 0.4)
                    q = [(h[0], 0.15, h[1]), (e[0], 0.15, e[1]), (e[0], 3.9, e[1]), (h[0], 3.9, h[1])]
                    self.cedar.poly(*q)
                    self.cedar.poly(*[(x + tx * 0.1 * s, y, z + tz * 0.1 * s) for x, y, z in q[::-1]])
                    for y in (0.8, 3.1):
                        k.pipe(self.iron, [(h[0] + tx * 0.05, y, h[1] + tz * 0.05), (e[0] + tx * 0.05, y, e[1] + tz * 0.05)], 0.1, 4)

    def bastion(self, ring):
        """Two storeys of squared timber, the upper one standing out a little, under a hipped shingle roof."""
        b = House(self, ring, True)
        b.walls(self.brown, SINK, 3.1)
        b.posts(0, 3.1, 3.2)
        b.L, b.W = b.L + 0.7, b.W + 0.7
        L, W = b.L / 2, b.W / 2
        b.quad(self.dark_wood, (-L, 3.1, -W), (L, 3.1, -W), (L, 3.1, W), (-L, 3.1, W))
        b.walls(self.brown, 3.1, 6.0)
        b.posts(3.1, 6.0, 3.4)
        for i in range(4):
            for s in (-1.8, 0, 1.8):
                self.k.box(self.iron, (0.62, 0.5, 0.06), (s, 4.4, 0.03), b.side(i))
                self.k.box(self.board, (0.74, 0.08, 0.14), (s, 4.92, 0.05), b.side(i))
        b.roof(self.shingle, self.brown, 6.0, 8.9, 0.6, hip=min(L, W * 0.98))
        self.k.pipe(self.post, [b.at(0, 8.7, 0), b.at(0, 9.6, 0)], 0.09, 5)

    def houses(self):
        k = self.k
        # The Big House, where the Governor proclaimed the colony of British Columbia in 1858: white, two rows of red-framed windows, a hipped roof with a chimney at each end.
        b = House(self, [(-59, 36), (-42, 50), (-49, 59), (-66, 45)], True)
        b.walls(self.white, SINK, 6.0)
        b.posts(0, 6.0, 3.6, self.pale_post)
        b.roof(self.shingle, self.white, 6.0, 10.9, 0.6, hip=5.6)
        for i in (0, 2):
            for s in (-8.6, -5.6, -2.8, 2.8, 5.6, 8.6):
                b.window(i, s, 1.1, 1.0, 1.55, leaf=self.red)
                b.window(i, s, 4.0, 0.95, 1.2)
            b.window(i, 0, 4.0, 0.95, 1.2)
            b.door(i, 0, 1.5, 2.4, 0.5, self.red, self.red)
            F = b.side(i)
            for j in range(3):
                k.box(self.board, (3.0, 0.2, 2.2 - j * 0.5), (0, j * 0.17, 1.1 - j * 0.25), F)
            for e in (-1.5, 1.5):
                k.box(self.red, (0.1, 1.5, 0.1), (e, 0, 2.1), F)
                k.box(self.red, (0.09, 0.09, 2.1), (e, 1.4, 1.05), F)
        for i in (1, 3):
            for s in (-3.2, 0, 3.2):
                b.window(i, s, 1.1, 1.0, 1.55, leaf=self.red)
                b.window(i, s, 4.0, 0.95, 1.2)
        for u in (-5.4, 5.4):
            b.chimney(u, 0, 9.4, 12.0, 1.1)
        # The storehouse: the one building left of the 1840s fort.
        b = House(self, [(42, -38), (49, -32), (39, -20), (32, -25)], False)
        b.walls(self.white, SINK, 3.5)
        b.posts(0, 3.5, 3.2, self.pale_post)
        b.roof(self.shingle, self.white, 3.5, 6.8, 0.5, hip=4.2)
        for i in (0, 2):
            for s in (-5.2, 5.2):
                b.window(i, s, 1.1, 1.05, 1.35, leaf=self.red)
            b.door(i, 0, 1.4, 2.2, 0.1, self.red, self.red)
        for i in (1, 3):
            b.window(i, 0, 1.1, 1.05, 1.35, leaf=self.red)
        # The dark ones.
        for ring, first, eave, top, hip, wall, up, stack in (
                ([(-10, 26), (-3, 32), (-17, 48), (-24, 42)], False, 5.7, 10.4, 5.0, self.brown, True, None),            # the depot
                ([(8, 3), (14, 8), (1, 24), (-5, 19)], False, 3.7, 7.7, None, self.brown, False, None),                  # the exhibits
                ([(26, -18), (32, -14), (22, -1), (16, -6)], False, 3.4, 6.7, None, self.cedar, False, None),            # the theatre
                ([(-21, -21), (-33, -7), (-40, -12), (-28, -27)], True, 3.6, 7.8, 4.4, self.brown, False, 0.0),          # the servants' quarters
                ([(38, -52), (33, -45), (20, -55), (26, -61)], False, 3.0, 6.7, None, self.brown, False, 4.5),           # the cooperage
                ([(-53, 7), (-61, 1), (-65, 7), (-58, 13)], True, 2.7, 5.0, None, self.brown, False, None),
                ([(50, -47), (56, -42), (52, -36), (45, -41)], True, 2.7, 5.2, None, self.brown, False, -2.0)):          # the blacksmith's
            b = House(self, ring, first)
            b.walls(wall, SINK, eave)
            b.posts(0, eave, 3.1)
            b.roof(self.shingle, wall, eave, top, 0.6, hip=hip)
            n = max(1, round(b.L / 2 / 3.6))
            for i in (0, 2):
                for j in range(-n, n + 1):
                    s = j * b.L / (2 * n + 1)
                    if j == 0:
                        b.door(i, 0, 1.4, 2.15)
                    else:
                        b.window(i, s, 1.2, 0.7, 0.85, self.board, self.board, (2, 2))
                    if up:
                        b.window(i, s, 3.9, 0.7, 0.85, self.board, self.board, (2, 2))
            for i in (1, 3):
                for s in (-1.8, 1.8):
                    b.window(i, s, 1.2, 0.7, 0.85, self.board, self.board, (2, 2))
                    if up:
                        b.window(i, s, 3.9, 0.7, 0.85, self.board, self.board, (2, 2))
                if hip is None and top > 6:
                    b.window(i, 0, eave + 0.7, 0.7, 0.9, self.board, self.board, (2, 2))
            if stack is not None:
                b.chimney(stack, 0, top - 1.2, top + 1.3, 1.1)
        b = House(self, [(17, -63), (19, -61), (16, -58), (14, -60)], True)
        b.walls(self.brown, SINK, 2.0)
        b.roof(self.shingle, self.brown, 2.0, 3.2, 0.3, hip=None)
        b.door(0, 0, 0.8, 1.7)

    def yard(self):
        """What stands about on the green: the flag, the sawpit, the fur press, a bateau under canvas, logs to sit on, barrels."""
        k, rnd = self.k, self.rnd
        k.pipe(self.flag, [(-34.7, -0.5, 23.1), (-34.7, 15.5, 23.1)], [0.13, 0.06], 8)
        k.ball(self.flag, 0.14, (-34.7, 15.6, 23.1), segs=8, rings=6)
        w = lambda s, y: (-34.7 + s, 12.9 + y - 0.12 * s, 23.1 + 0.28 * math.sin(s * 1.9))  # noqa: E731
        for a, b, m in ((0, 1.1, self.maple), (1.1, 3.3, self.flag), (3.3, 4.4, self.maple)):
            for j in range(3):
                p, q = a + (b - a) * j / 3, a + (b - a) * (j + 1) / 3
                k.poly(m, w(p, 0), w(q, 0), w(q, 2.2), w(p, 2.2))
                k.poly(m, *[(x, y, z - 0.02) for x, y, z in (w(p, 2.2), w(q, 2.2), w(q, 0), w(p, 0))])
        leaf = [(0, 0.95), (0.18, 0.6), (0.36, 0.66), (0.3, 0.2), (0.55, 0.42), (0.62, 0.28), (0.85, 0.22), (0.72, -0.02), (0.42, -0.32), (0.45, -0.45), (0.05, -0.4), (0.04, -0.85)]
        for d in (0.1, -0.12):
            for s in (1, -1):
                for (a, b), (c, e) in zip(leaf, leaf[1:]):
                    t = [(2.2, 1.1), (2.2 + s * a * 0.85, 1.1 + b * 0.85), (2.2 + s * c * 0.85, 1.1 + e * 0.85)]
                    q = [tuple(np.add(w(x, y), (0, 0, d))) for x, y in t]
                    k.poly(self.maple, *(q if (s > 0) != (d > 0) else q[::-1]))
        # the sawpit: a frame with a log on it, half sawn into boards
        x, z = -14.0, -18.5
        for a in (-2.6, 0, 2.6):
            for b in (-1, 1):
                k.pipe(self.post, [(x + a, -0.4, z + b), (x + a, 2.3, z + b)], 0.16, 6)
            k.pipe(self.post, [(x + a, 2.35, z - 1.5), (x + a, 2.35, z + 1.5)], 0.17, 6)
        for b in (-1, 1):
            k.pipe(self.post, [(x - 3.2, 2.62, z + b), (x + 3.2, 2.62, z + b)], 0.15, 6)
        k.pipe(self.cut, [(x - 3.4, 3.05, z), (x + 3.0, 3.05, z)], 0.3, 10)
        # the fur press: two posts, a long lever
        x, z = 30.6, -18.0
        for a in (-0.9, 0.9):
            k.box(self.post, (0.34, 2.5, 0.34), (x + a, -0.2, z))
        k.box(self.post, (2.5, 0.34, 0.4), (x, 2.2, z))
        k.box(self.canvas, (1.1, 0.8, 0.8), (x, 0.35, z))
        k.pipe(self.board, [(x - 4.6, 0.9, z + 0.3), (x + 1.2, 1.5, z + 0.3)], 0.12, 6)
        # the bateau, red, on blocks under a canvas fly
        cx, cz, t = -13.5, -37.0, math.atan2(-51, 40)
        at = lambda u, y, v: (cx + u * math.cos(t) - v * math.sin(t), y, cz + u * math.sin(t) + v * math.cos(t))  # noqa: E731
        rows = []
        for u in np.linspace(-4.4, 4.4, 13):
            f = (1 - abs(u / 4.4) ** 2.4)
            lift = 0.5 * abs(u / 4.4) ** 2.5
            rows.append([at(u, 0.45 + lift + y, v * f + math.copysign(0.03, v)) for v, y in ((-1.05, 1.05), (-0.85, 0.45), (-0.45, 0.0), (0.45, 0.0), (0.85, 0.45), (1.05, 1.05))])
        k.grid(self.bateau, rows, False, 30)
        k.grid(self.board, [[tuple(np.add(p, (0, 0.05, 0))) for p in r[::-1]] for r in rows], False, 30)
        for u in (-2, 0, 2):
            k.box(self.board, (0.9, 0.12, 0.9), at(u, 1.15, 0))
            k.box(self.post, (0.5, 0.5, 0.5), at(u, 0, 0))
        fly = [[at(u, y + 0.25 * abs(u) / 5, v) for u in (-5, -2.5, 0, 2.5, 5)] for v, y in ((-2.7, 2.1), (-1.2, 3.0), (0, 3.6), (1.2, 3.0), (2.7, 2.1))]
        k.grid(self.canvas, fly, False, 60)
        k.grid(self.canvas, [[tuple(np.subtract(p, (0, 0.03, 0))) for p in r[::-1]] for r in fly], False, 60)
        for u in (-5, 0, 5):
            for v, y in ((-2.7, 2.1), (2.7, 2.1), (0, 3.6)):
                if v == 0 and u == 0:
                    continue
                k.pipe(self.rail, [at(u * 1.02, -0.3, v * 1.12), at(u, y + 0.25 * abs(u) / 5 + 0.15, v)], 0.07, 5)
        # logs in a ring to sit on, round the fire
        for j in range(7):
            a = math.tau * j / 7
            x, z = -2.0 + 4.6 * math.cos(a), -6.0 + 4.6 * math.sin(a)
            k.pipe(self.board, [(x - 1.5 * math.sin(a), 0.3, z + 1.5 * math.cos(a)), (x + 1.5 * math.sin(a), 0.3, z - 1.5 * math.cos(a))], 0.27, 8)
        for j in range(6):
            a = math.tau * j / 6
            k.pipe(self.post, [(-2 + 0.7 * math.cos(a), 0.05, -6 + 0.7 * math.sin(a)), (-2, 0.8, -6)], 0.1, 5)
        profile = [(0.0, 0.0), (0.3, 0.0), (0.38, 0.3), (0.4, 0.5), (0.38, 0.7), (0.3, 1.0), (0.0, 0.96)]
        for x, z in ((28.6, -27.5), (29.5, -26.6), (31.0, -45.5), (21.5, -49.0), (22.5, -48.3), (-20.4, -13.5), (3.0, 1.0), (-14.5, 27.6), (43.2, -44.0), (13.2, -4.6)):
            k.turned(self.barrel, profile, 12, (x, 0, z))
            for y, r in ((0.2, 0.37), (0.78, 0.375)):
                k.turned(self.iron, [(r, y), (r + 0.015, y), (r + 0.015, y + 0.06), (r, y + 0.06)], 12, (x, 0, z))
        for x, z, t in ((24.0, -44.0, 0.6), (44.0, -34.6, -0.9)):              # split firewood
            for row in range(4):
                for j in range(9 - row):
                    u = (j - (8 - row) / 2) * 0.3
                    c, s = math.cos(t), math.sin(t)
                    p = (x + u * c, 0.14 + row * 0.25, z + u * s)
                    k.pipe(self.cut if (j + row) % 3 else self.board, [(p[0] - s * 0.45, p[1], p[2] + c * 0.45), (p[0] + s * 0.45, p[1], p[2] - c * 0.45)], 0.14, 5)


def fort(name):
    f = Fort()
    f.palisade()
    f.bastion([(11, -87), (6.6, -81.6), (11.4, -77.4), (16, -82.6)])
    f.bastion([(59.4, -47.4), (63, -52), (68, -48), (64, -43)])
    f.houses()
    f.yard()
    skins = (f.white, f.brown, f.cedar, f.dark_wood, f.deck, f.shingle, f.stone, f.logs)
    o = join([s.solid("fl_" + str(i)) for i, s in enumerate(skins) if s.faces] + [f.k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5, 0.5, 10, True)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [fort(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-5, 3, -5), 78, ((150, 28), (250, 32), (40, 30), (330, 30)), 1200)

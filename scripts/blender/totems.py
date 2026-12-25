"""The poles at Brockton Point, Stanley Park, for City Drive: each stands where its own does, cut round in cedar and painted.
  python totems.py OUT totem-poles|totem-poles-north|yelton-pole [preview POLE]
Metres; +z is their front. A pole is a soft solid (sculpt.py) with a picture of its paint laid over it (painted.py):
the picture is the pole seen from the front, its sides turned out flat. After the public descriptions of who made each
and which beings are on it; the shapes are ours, in the coast's manner, not copies of the carvers' own lines."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, reset  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net  # noqa: E402

WOOD, BLACK, RED, WHITE = 0x9a7350, 0x1d1b1a, 0xa32a1f, 0xe9e3d2
GREEN, BLUE, YELLOW, BROWN = 0x2c7a62, 0x2f6f86, 0xd8a02c, 0x6d4326
FACE = 0.36                                                    # where a pole's front turns to its side
HALF = 1.72                                                    # how far round the picture goes, each way


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Canvas:
    """A picture in metres: colour, and how far what's painted stands out."""

    def __init__(self, x0, x1, y0, y1, w, h, wood, seed):
        self.x0, self.x1, self.y0, self.y1, self.w, self.h_ = x0, x1, y0, y1, w, h
        self.X, self.Y = np.meshgrid(x0 + (np.arange(w) + 0.5) * (x1 - x0) / w, y1 - (np.arange(h) + 0.5) * (y1 - y0) / h)
        self.px = (x1 - x0) / w
        rnd = np.random.default_rng(seed)
        self.rnd = rnd
        self.grain = noise((h, w), 90, 2.2, rnd) * 0.55 + noise((h, w), 260, 6, rnd) * 0.45
        self.worn = noise((h, w), 60, 40, rnd) * 0.6 + noise((h, w), 17, 9, rnd) * 0.4
        self.c = np.ones((h, w, 3)) * rgb(wood)
        self.paint = np.zeros((h, w))
        self.out = np.zeros((h, w))

    def lay(self, colour, m, stand=0.0, paint=1.0):
        m = np.clip(m, 0, 1)
        self.c += (rgb(colour) - self.c) * m[..., None]
        self.paint = np.maximum(self.paint * (1 - m), m * paint)
        self.out += (stand - self.out) * m if stand else 0

    def aa(self, d):
        """A shape's mask from how far inside it each place is (metres)."""
        return np.clip(d / self.px + 0.5, 0, 1)

    def oval(self, cx, cy, rx, ry, p=2.4, low=None):
        """An ovoid: rounder over, flatter under (low: how far down it goes)."""
        x = np.abs((self.X - cx) / rx)
        y = np.where(self.Y > cy, (self.Y - cy) / ry, (cy - self.Y) / (low or ry))
        q = np.where(self.Y > cy, 2.1, p)
        n = (x ** q + np.abs(y) ** q + 1e-9) ** (1 / q)
        return self.aa((1 - n) * min(rx, ry))

    def ring(self, m_outer, m_inner):
        return np.clip(m_outer - m_inner, 0, 1)

    def stroke(self, pts, r0, r1=None):
        """A line that swells from r0 to r1 and thins at its ends."""
        r1 = r0 if r1 is None else r1
        best = np.full(self.X.shape, -9.0)
        n = len(pts) - 1
        for i, ((ax, ay), (bx, by)) in enumerate(zip(pts, pts[1:])):
            dx, dy = bx - ax, by - ay
            t = np.clip(((self.X - ax) * dx + (self.Y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            r = r0 + (r1 - r0) * (i + t) / n
            best = np.maximum(best, r - np.hypot(self.X - ax - t * dx, self.Y - ay - t * dy))
        return self.aa(best)

    def box(self, x0, x1, y0, y1):
        return self.aa(np.minimum(np.minimum(self.X - x0, x1 - self.X), np.minimum(self.Y - y0, y1 - self.Y)))

    def u(self, cx, cy, w, h, thick, up=1):
        """A U form: open one way."""
        o = self.oval(cx, cy, w / 2, h / 2, 2.6)
        i = self.oval(cx, cy + up * thick * 1.4, w / 2 - thick, h / 2 - thick * 0.6, 2.6)
        return self.ring(o, i)

    def done(self):
        """The wood's grain, the weather, and paint worn thin in places."""
        c = self.c.copy()
        bare = 1 - self.paint
        c *= (1 + self.grain * (0.05 + 0.15 * bare))[..., None]
        rub = np.clip((self.worn * 0.5 + self.grain * 0.5 - 0.50) * 5, 0, 1) * self.paint * 0.40
        c += (rgb(0x8f7a63) - c) * rub[..., None]
        silver = np.clip(self.worn * 0.5 + 0.25, 0, 0.5) * bare
        c += (rgb(0x9a9082) - c) * silver[..., None]
        for _ in range(14):                                      # long checks in the wood
            x, y, long = self.rnd.uniform(self.x0, self.x1), self.rnd.uniform(self.y0, self.y1), self.rnd.uniform(0.5, 1.8)
            line = np.exp(-((self.X - x - 0.02 * np.sin(self.Y * 3 + x * 9)) / 0.006) ** 2) * step(0, 0.3, 1 - np.abs(self.Y - y) / long)
            c *= (1 - 0.55 * line)[..., None]
        # (Pigment sits darker along the edge of what stands out.)
        edge = np.abs(self.out - blur(self.out, 3)) * 22
        return np.clip(c * (1 - np.clip(edge, 0, 0.35))[..., None], 0, 1)

    def height(self, x, y):
        i = np.clip((self.y1 - y) / (self.y1 - self.y0) * self.h_ - 0.5, 0, self.h_ - 1.01)
        j = np.clip((x - self.x0) / (self.x1 - self.x0) * self.w - 0.5, 0, self.w - 1.01)
        return self.out[i.astype(int), j.astype(int)]


class Pole:
    def __init__(self, high, r=0.60, r1=0.50, wood=WOOD, seed=1):
        self.high, self.r, self.r1 = high, r, r1
        rows = 1024 if high < 6.2 else 2048
        self.c = Canvas(-HALF, HALF, -0.1, high + 1.5, 512, rows, wood, seed)
        self.parts = []                                          # ( low, high, how, solid )
        self.wings = []
        self.seed = seed

    def rad(self, y):
        return self.r + (self.r1 - self.r) * np.clip(y / self.high, 0, 1)

    def add(self, y0, y1, f, k=0.06):
        self.parts.append((y0, y1, "add", f, k))

    def cut(self, y0, y1, f, k=0.03):
        self.parts.append((y0, y1, "cut", f, k))

    def both(self, y0, y1, f, k=0.06, how="add"):
        self.parts.append((y0, y1, how, lambda Q: f(np.stack([np.abs(Q[..., 0]), Q[..., 1], Q[..., 2]], -1)), k))

    def field(self, P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        d = np.hypot(x, z) - self.rad(y)
        d = np.maximum(d, y - self.high)
        ys = P[0, :, 0, 1]
        for y0, y1, how, f, k in self.parts:
            on = np.where((ys > y0 - 0.15) & (ys < y1 + 0.15))[0]
            if not len(on):
                continue
            s = (slice(None), slice(on[0], on[-1] + 1))
            e = f(P[s])
            d[s] = melt(d[s], e, k) if how == "add" else -melt(-d[s], e, k)
        front = np.clip((z - 0.0) / 0.25, 0, 1)
        return d - self.c.height(self.turned(P), y) * front

    @staticmethod
    def turned(P):
        x, z = P[..., 0], P[..., 2]
        return x + np.sign(x) * np.maximum(0, FACE - z)

    def make(self, name, tris):
        cell = 0.036
        w = 1.02
        points, faces = net(self.field, (-w, -0.12, -0.72), (w, self.high + 1.2, 2.3), cell)
        points, faces = cutdown(points, faces, tris)
        P = np.array(points)
        c = self.c
        art = c.done()
        tall = art.shape[0] == 2048
        if tall:                                                 # its two halves side by side, sharing a strip at the join
            pad = 40
            art = np.concatenate([art[:1024 + pad][:: 1], art[-(1024 + pad):]], 1)
        mat = picture("tp_" + name, art, 0.78)
        at = solid(name, points, faces, mat, None, 55)
        me = at.data
        lay = me.uv_layers.new(name="UVMap")
        uv = np.empty((len(me.loops), 2), np.float32)
        U = np.clip((self.turned(P) + HALF) / (2 * HALF), 0.002, 0.998)
        row = (c.y1 - P[:, 1]) / (c.y1 - c.y0) * c.h_
        middle = c.h_ / 2
        for p in me.polygons:
            vs = list(p.vertices)
            us = U[vs]
            if us.max() - us.min() > 0.5:                        # across the seam down its back
                us = np.where(us < 0.5, 0.998, us)
            v = row[vs]
            if tall:
                h = 1024 + 40
                if v.mean() < middle:
                    us, v = us / 2, np.clip(v, 0, h) / h
                else:
                    us, v = 0.5 + us / 2, np.clip(v - (2048 - h), 0, h) / h
            else:
                v = v / c.h_
            for i, a, b in zip(p.loop_indices, us, v):
                uv[i] = (a, 1 - b)
        lay.data.foreach_set("uv", uv.ravel())
        return [at] + [w(name) for w in self.wings]


# ---- the beings -------------------------------------------------------------------------------------

def eye(p, x, y, w, z, colour, socket, big=1.0):
    """Both eyes: a hollow, the ball in it, the lids' line, all painted."""
    c = p.c
    a, b = 0.165 * w * big, 0.105 * w * big
    p.both(y - 0.3, y + 0.3, lambda Q: egg(Q, (x, y, z + 0.09), (a * 1.45, b * 1.6, 0.13)), 0.04, "cut")
    p.both(y - 0.3, y + 0.3, lambda Q: egg(Q, (x, y, z - 0.055), (a * 1.12, b * 1.15, 0.10)), 0.02)
    for s in (-1, 1):
        if socket is not None:
            c.lay(socket, c.oval(s * x, y + 0.01, a * 1.75, b * 1.95, 2.6))
        c.lay(BLACK, c.oval(s * x, y, a * 1.22, b * 1.28), 0.010)
        tip = c.stroke([(s * (x - a * 1.45), y - b * 0.35), (s * x, y), (s * (x + a * 1.5), y - b * 0.05)], b * 0.30)
        c.lay(BLACK, tip, 0.010)
        c.lay(WHITE, c.oval(s * x, y, a * 0.98, b * 0.98))
        c.lay(BLACK, c.oval(s * x, y + b * 0.10, b * 0.86, b * 0.84), 0.012)
        if colour is not None:
            c.lay(colour, c.oval(s * x, y + b * 0.18, b * 0.34, b * 0.32), 0.012)


def brow(p, x, y, w, z, colour, lift=0.05):
    ends = ((x - 0.17 * w, y - 0.02, z), (x + 0.02, y + lift * w, z - 0.02), (x + 0.24 * w, y - 0.03, z - 0.17))
    for a, b in zip(ends, ends[1:]):
        p.both(y - 0.3, y + 0.3, lambda Q, a=a, b=b: limb(Q, a, b, 0.062 * w, 0.055 * w), 0.05)
    for s in (-1, 1):
        p.c.lay(colour, p.c.stroke([(s * (x - 0.19 * w), y - 0.03), (s * (x - 0.02), y + lift * w * 0.8), (s * (x + 0.15 * w), y + lift * w * 0.5), (s * (x + 0.33 * w), y - 0.07 * w)], 0.05 * w, 0.032 * w), 0.014)


def mouth(p, y, wide, deep, z, lips, teeth=True, fangs=False, curl=0.05):
    c = p.c
    z1 = z + 0.02
    up = [(-wide, y + curl, z1 - 0.17), (-wide * 0.55, y + deep * 0.5, z1 - 0.03), (0, y + deep * 0.5, z1), (wide * 0.55, y + deep * 0.5, z1 - 0.03), (wide, y + curl, z1 - 0.17)]
    lo = [(-wide, y + curl, z1 - 0.17), (-wide * 0.55, y - deep * 0.5, z1 - 0.04), (0, y - deep * 0.55, z1 - 0.01), (wide * 0.55, y - deep * 0.5, z1 - 0.04), (wide, y + curl, z1 - 0.17)]
    p.cut(y - 0.3, y + 0.3, lambda Q: egg(Q, (0, y, z1 + 0.02), (wide * 0.95, deep * 0.5, 0.12)), 0.03)
    for line in (up, lo):
        for a, b in zip(line, line[1:]):
            p.add(y - 0.3, y + 0.3, lambda Q, a=a, b=b: limb(Q, a, b, 0.042, 0.042), 0.03)
    c.lay(0x3a1512, c.oval(0, y, wide * 0.98, deep * 0.55, 3.0))
    if teeth:
        n = max(6, int(wide * 2 / 0.085))
        for i in range(n):
            x = -wide * 0.86 + (i + 0.5) * wide * 1.72 / n
            t = wide * 0.86 / n
            for s in (1, -1):
                top = deep * (0.40 - 0.10 * (x / wide) ** 2)
                c.lay(WHITE, c.box(x - t * 0.86, x + t * 0.86, y + (0.012 if s > 0 else -top), y + (top if s > 0 else -0.012)), 0.012)
        if fangs:
            for s in (-1, 1):
                p.both(y - 0.3, y + 0.3, lambda Q: limb(Q, (wide * 0.52, y + deep * 0.4, z1 - 0.03), (wide * 0.50, y - deep * 0.3, z1 - 0.01), 0.035, 0.008), 0.01)
                c.lay(WHITE, c.stroke([(s * wide * 0.52, y + deep * 0.4), (s * wide * 0.50, y - deep * 0.32)], 0.042, 0.014))
    c.lay(lips, c.stroke([(a, b) for a, b, _ in up], 0.040), 0.008)
    c.lay(lips, c.stroke([(a, b) for a, b, _ in lo], 0.040), 0.008)


def ears(p, y, w, colour, inside, tall=0.26, x=0.36):
    p.both(y - 0.2, y + tall + 0.2, lambda Q: egg(Q, (x * w, y + tall * 0.45, 0.44), (0.14 * w, tall * 0.66, 0.15)), 0.05)
    p.both(y - 0.2, y + tall + 0.2, lambda Q: egg(Q, (x * w, y + tall * 0.42, 0.60), (0.080 * w, tall * 0.44, 0.10)), 0.02, "cut")
    for s in (-1, 1):
        p.c.lay(colour, p.c.oval(s * x * w, y + tall * 0.45, 0.17 * w, tall * 0.70))
        p.c.lay(inside, p.c.oval(s * x * w, y + tall * 0.42, 0.080 * w, tall * 0.42))


def head(p, y0, hh, w, skin, lead=0.0):
    """The block of a head; gives back where its front is."""
    r = float(p.rad(y0)) * w
    z = r * 0.50 + 0.12 + lead
    yc = y0 + hh / 2
    p.add(y0 - 0.1, y0 + hh + 0.1, lambda Q: egg(Q, (0, yc, 0.10 + lead * 0.6), (r * 1.13, hh * 0.56, r * 1.06)), 0.10)
    if skin is not None:
        p.c.lay(skin, p.c.oval(0, yc, r * 1.38, hh * 0.52, 3.6))
    return 0.10 + lead * 0.6 + r * 1.02, r


def cheeks(p, y, r, colour):
    c = p.c
    for s in (-1, 1):
        c.lay(colour, c.u(s * r * 0.88, y, r * 0.46, r * 0.62, 0.05, 1), 0.010)
        c.lay(colour, c.stroke([(s * r * 0.88, y - r * 0.02), (s * r * 0.88, y + r * 0.14)], 0.03, 0.012), 0.010)


def body(p, y0, y1, w, coat, limbs, belly=None, claws=True, holds=None):
    """Squatting: knees up, feet in, and paws brought up to the breast."""
    c, h = p.c, y1 - y0
    r = float(p.rad(y0)) * w
    if coat is not None:
        c.lay(coat, c.box(-r * 1.5, r * 1.5, y0 + 0.03, y1 + 0.02))
    p.add(y0, y1, lambda Q: egg(Q, (0, y0 + h * 0.5, 0.08), (r * 0.98, h * 0.60, r * 1.02)), 0.08)
    if belly is not None:
        c.lay(belly, c.oval(0, y0 + h * 0.52, r * 0.50, h * 0.40, 3.0))
    knee, foot = min(h * 0.50, 0.75), y0 + 0.10
    arm = [(r * 1.02, y1 - 0.02, 0.10), (r * 1.10, y0 + h * 0.58, 0.30), (r * 0.42, y0 + h * 0.70, r * 1.12)]
    leg = [(r * 0.98, y0 + 0.14, 0.05), (r * 0.86, y0 + knee, r * 0.92), (r * 0.62, foot, r * 1.05)]
    for path, a, b in ((arm, 0.125, 0.095), (leg, 0.165, 0.11)):
        for i, (s, e) in enumerate(zip(path, path[1:])):
            ra, rb = (a, (a + b) / 2) if i == 0 else ((a + b) / 2, b)
            p.both(y0 - 0.1, y1 + 0.1, lambda Q, s=s, e=e, ra=ra, rb=rb: limb(Q, s, e, ra * w, rb * w), 0.035)
    flat = lambda q: (q[0] + max(0, FACE - q[2]), q[1])  # noqa: E731
    for s in (-1, 1):
        for path, a in ((leg, 0.15), (arm, 0.115)):
            line = [(s * flat(q)[0], flat(q)[1]) for q in path]
            c.lay(BLACK, c.stroke(line, (a + 0.030) * w))
            c.lay(limbs, c.stroke(line, a * w), 0.006)
        j = flat(leg[1])                                         # a joint is an eye of its own
        c.lay(BLACK, c.oval(s * (j[0] - 0.01), j[1] - 0.03, 0.105 * w, 0.085 * w))
        c.lay(WHITE, c.oval(s * (j[0] - 0.01), j[1] - 0.03, 0.078 * w, 0.060 * w))
        c.lay(BLACK, c.oval(s * (j[0] - 0.01), j[1] - 0.02, 0.045 * w, 0.038 * w))
    for x0, y, z in (arm[2], (leg[2][0], leg[2][1], leg[2][2] + 0.03)):
        n = 4
        up = -1
        for i in range(n):
            x = x0 + (i - 1.5) * 0.068 * w
            a, b = (x, y + 0.03, z + 0.03), (x, y + up * 0.12, z + (0.07 if claws else 0.05))
            p.both(y - 0.3, y + 0.3, lambda Q, a=a, b=b: limb(Q, a, b, 0.036 * w, (0.016 if claws else 0.030) * w), 0.012)
            for s in (-1, 1):
                c.lay(BLACK if claws else limbs, c.stroke([(s * a[0], a[1]), (s * b[0], b[1])], 0.031 * w, 0.018 * w))
                c.lay(BLACK, c.stroke([(s * (x + 0.034 * w), y + 0.06), (s * (x + 0.034 * w), y - 0.07)], 0.006))


def bear(p, y0, h, w=1.0, skin=BROWN, coat=None, lips=RED, brows=BLACK, socket=GREEN, belly=None, kind="bear", ear=True, limbs=None, tongue=False):
    """A bear; or a beaver (two long teeth, and its tail before it), or a wolf (a long snout)."""
    hh = min(h * 0.56, 1.30 * w)
    ear_h = 0.24 * w if ear else 0
    hy = y0 + h - hh - ear_h * 0.75
    body(p, y0, hy + 0.06, w, coat if coat is not None else skin, limbs or skin, belly)
    z, r = head(p, hy, hh, w, skin)
    if ear:
        ears(p, hy + hh * 0.90, w, skin if skin is not None else BLACK, RED, 0.27 * w)
    ey, my = hy + hh * 0.66, hy + hh * 0.20
    eye(p, r * 0.50, ey, w * 0.98, z - 0.10, None, socket)
    brow(p, r * 0.52, ey + 0.17 * w, w, z - 0.02, brows)
    cheeks(p, hy + hh * 0.36, r, socket if socket is not None else BLACK)
    long = {"bear": 0.17, "beaver": 0.10, "wolf": 0.46}[kind] * w
    ny = hy + hh * 0.44
    p.add(ny - 0.5, ny + 0.5, lambda Q: melt(limb(Q, (0, ny + 0.05, z - 0.12), (0, ny, z + long), 0.21 * w, 0.15 * w), egg(Q, (0, ny + 0.01, z + long), (0.19 * w, 0.115 * w, 0.11 * w)), 0.05), 0.07)
    p.both(ny - 0.3, ny + 0.3, lambda Q: egg(Q, (0.085 * w, ny - 0.01, z + long + 0.10 * w), (0.045 * w, 0.040 * w, 0.06 * w)), 0.015, "cut")
    c = p.c
    c.lay(lips, c.oval(0, ny, 0.21 * w, 0.12 * w, 2.8))
    for s in (-1, 1):
        c.lay(BLACK, c.oval(s * 0.085 * w, ny - 0.01, 0.055 * w, 0.045 * w))
    if kind == "wolf":
        for i in range(3):
            c.lay(BLACK, c.stroke([(-0.13 * w, ny + 0.17 + i * 0.05), (0, ny + 0.20 + i * 0.05), (0.13 * w, ny + 0.17 + i * 0.05)], 0.010))
    mouth(p, my, r * 0.80, 0.19 * w, z + (0.03 if kind != "wolf" else 0.10), lips, kind != "beaver", kind != "beaver")
    if kind == "beaver":
        for s in (-1, 1):
            p.both(my - 0.4, my + 0.2, lambda Q: limb(Q, (0.055 * w, my + 0.06, z + 0.07), (0.055 * w, my - 0.22 * w, z + 0.09), 0.05 * w, 0.042 * w), 0.01)
            c.lay(WHITE, c.box(min(s * 0.012, s * 0.10) * w, max(s * 0.012, s * 0.10) * w, my - 0.25 * w, my + 0.07))
        ty, th = y0 + (hy - y0) * 0.42, (hy - y0) * 0.42
        p.add(y0 - 0.1, hy, lambda Q: egg(Q, (0, ty, r * 1.06), (0.21 * w, th, 0.07)), 0.03)
        m = c.oval(0, ty, 0.20 * w, th, 2.6)
        c.lay(BLACK, m)
        a, b = (c.X + c.Y) / 0.075, (c.X - c.Y) / 0.075
        scale = np.clip((0.5 - np.maximum(np.abs(a % 1 - 0.5), np.abs(b % 1 - 0.5))) * 12 - 0.8, 0, 1)
        c.lay(skin if skin is not None else WOOD, c.oval(0, ty, 0.175 * w, th - 0.03, 2.6) * scale, 0.012)
    if tongue:
        p.add(my - 0.5, my + 0.2, lambda Q: limb(Q, (0, my, z + 0.05), (0, my - 0.26 * w, z + 0.12), 0.08 * w, 0.055 * w), 0.02)
        c.lay(RED, c.stroke([(0, my + 0.02), (0, my - 0.28 * w)], 0.085 * w, 0.06 * w))


def person(p, y0, h, w=1.0, skin=None, coat=None, hair=BLACK, lips=RED, hat=None, holds=None, socket=None, belly=None):
    hh = min(h * 0.46, 1.05 * w)
    hy = y0 + h - hh - (0.30 * w if hat else 0)
    body(p, y0, hy + 0.05, w, coat if coat is not None else skin, skin if skin is not None else WOOD, belly, claws=False)
    z, r = head(p, hy, hh, w * 0.94, skin)
    c = p.c
    c.lay(hair, c.oval(0, hy + hh * 0.98, r * 1.25, hh * 0.20, 3.2))
    for s in (-1, 1):
        c.lay(hair, c.stroke([(s * r * 1.02, hy + hh * 0.92), (s * r * 1.14, hy + hh * 0.30)], 0.09 * w, 0.06 * w))
    ey, my, ny = hy + hh * 0.62, hy + hh * 0.18, hy + hh * 0.38
    eye(p, r * 0.46, ey, w * 0.86, z - 0.09, None, socket)
    brow(p, r * 0.48, ey + 0.15 * w, w * 0.9, z - 0.03, BLACK, 0.045)
    p.add(ny - 0.2, ey + 0.3, lambda Q: limb(Q, (0, ey + 0.08, z - 0.06), (0, ny, z + 0.09), 0.055 * w, 0.085 * w), 0.04)
    p.both(ny - 0.2, ny + 0.2, lambda Q: egg(Q, (0.075 * w, ny - 0.01, z + 0.04), (0.06 * w, 0.05 * w, 0.07)), 0.03)
    for s in (-1, 1):
        c.lay(lips, c.oval(s * 0.062 * w, ny - 0.015, 0.062 * w, 0.045 * w))
    mouth(p, my, r * 0.46, 0.13 * w, z + 0.02, lips, True, curl=0.0)
    if hat:                                                      # a woven hat with its rings
        top = hy + hh
        for i in range(4):
            a, b = 0.62 - i * 0.12, top + 0.02 + i * 0.13
            p.add(b - 0.2, b + 0.3, lambda Q, a=a, b=b: np.maximum(np.hypot(Q[..., 0], Q[..., 2] - 0.05) - a * w, np.abs(Q[..., 1] - b - 0.06) - 0.075), 0.02)
            c.lay(hat if i % 2 == 0 else BLACK, c.box(-1.7, 1.7, b - 0.02, b + 0.12))
    if holds:
        holds(p, y0 + (hy - y0) * 0.50, z)


def beak(p, y, z, w, way, colour, under=RED, kind="raven"):
    """A bird's beak standing out from its face: straight, hooked, or very long."""
    c = p.c
    if kind == "raven":
        path = [(0, y + 0.02, z - 0.10), (0, y, z + 0.38 * w), (0, y - 0.13 * w, z + 0.78 * w)]
        size = (0.20, 0.145, 0.035)
    elif kind == "long":
        path = [(0, y + 0.02, z - 0.10), (0, y - 0.02, z + 0.75 * w), (0, y - 0.16 * w, z + 1.52 * w)]
        size = (0.19, 0.125, 0.04)
    else:
        path = [(0, y + 0.05, z - 0.10), (0, y + 0.05, z + 0.24 * w), (0, y - 0.08 * w, z + 0.42 * w), (0, y - 0.30 * w, z + 0.38 * w), (0, y - 0.38 * w, z + 0.27 * w)]
        size = (0.22, 0.185, 0.135, 0.07, 0.03)
    thin = np.array((1.25, 1, 1))
    for a, b, ra, rb in zip(path, path[1:], size, size[1:]):
        p.add(y - 0.7, y + 0.4, lambda Q, a=a, b=b, ra=ra, rb=rb: limb(Q * thin, a, b, ra * w, rb * w), 0.03)
    # the gape
    low = y - 0.075 * w
    if kind != "hook":
        end = path[-1]
        slope = (end[1] - y) / (end[2] - z)
        p.cut(y - 0.5, y + 0.2, lambda Q: np.maximum(np.maximum(np.abs(Q[..., 1] - (low + np.maximum(0, Q[..., 2] - z) * slope * 0.75)) - 0.014, z - 0.10 - Q[..., 2]), np.abs(Q[..., 0]) - 0.3), 0.008)
    p.both(y - 0.2, y + 0.3, lambda Q: egg(Q, (0.13 * w, y + 0.06 * w, z + 0.17 * w), (0.05 * w, 0.035 * w, 0.055 * w)), 0.012, "cut")
    c.lay(colour, c.oval(0, y - 0.04 * w, 0.21 * w, 0.21 * w, 2.4, 0.44 * w))
    c.lay(under, c.box(-0.21 * w, 0.21 * w, low - 0.17 * w, low - 0.015) * c.oval(0, y - 0.04 * w, 0.21 * w, 0.21 * w, 2.4, 0.44 * w) * (0 if kind == "hook" else 1))
    for s in (-1, 1):
        c.lay(RED if colour != RED else BLACK, c.oval(s * 0.125 * w, y + 0.06 * w, 0.045 * w, 0.032 * w))


def bird(p, y0, h, w=1.0, skin=BLACK, coat=None, bill=YELLOW, kind="hook", socket=WHITE, brows=BLACK, plumes=None, wings=None, folded=None, breast=None, lips=RED):
    hh = min(h * 0.48, 1.12 * w)
    hy = y0 + h - hh
    c = p.c
    r0 = float(p.rad(y0)) * w
    c.lay(coat if coat is not None else skin, c.box(-r0 * 1.5, r0 * 1.5, y0 + 0.03, hy + 0.1))
    b0, bh = y0, hy - y0
    p.add(y0, hy + 0.2, lambda Q: egg(Q, (0, y0 + bh * 0.52, 0.12), (r0 * 0.98, bh * 0.62, r0 * 1.04)), 0.08)
    # breast feathers: rows of U forms
    if breast is not None:
        rows = max(2, int(bh / 0.24))
        for j in range(rows):
            for i in range(-2, 3):
                x, y = (i + 0.5 * (j % 2)) * 0.20 * w, y0 + bh * 0.16 + j * bh * 0.82 / rows
                if abs(x) < r0 * 0.68:
                    c.lay(breast, c.oval(x, y + 0.05, 0.088 * w, 0.10, 2.4, 0.13), 0.010)
                    c.lay(coat if coat is not None else skin, c.oval(x, y + 0.075, 0.045 * w, 0.055, 2.4, 0.08))
    # feet
    for i in range(3):
        x = r0 * 0.42 + (i - 1) * 0.085 * w
        p.both(y0 - 0.1, y0 + 0.4, lambda Q, x=x: melt(limb(Q, (r0 * 0.42, y0 + 0.24, r0 * 0.95), (x, y0 + 0.13, r0 * 1.12), 0.075 * w, 0.045 * w), limb(Q, (x, y0 + 0.13, r0 * 1.12), (x, y0 + 0.02, r0 * 1.16), 0.045 * w, 0.015 * w), 0.02), 0.02)
        for s in (-1, 1):
            c.lay(bill, c.stroke([(s * r0 * 0.42, y0 + 0.25), (s * x, y0 + 0.13), (s * x, y0 + 0.03)], 0.055 * w, 0.028 * w))
    if folded is not None:                                       # wings folded down its sides
        p.both(y0 - 0.1, hy + 0.2, lambda Q: np.maximum(egg(Q, (r0 * 0.98, y0 + bh * 0.52, 0.14), (0.16 * w, bh * 0.62, 0.40)), -9), 0.03)
        for s in (-1, 1):
            m = c.box(min(s * r0 * 0.70, s * 1.35), max(s * r0 * 0.70, s * 1.35), y0 + 0.02, hy + 0.04)
            c.lay(BLACK, m)
            c.lay(folded, c.oval(s * r0 * 1.10, hy - bh * 0.18, 0.25 * w, bh * 0.17, 2.6), 0.012)
            c.lay(BLACK, c.oval(s * r0 * 1.10, hy - bh * 0.17, 0.15 * w, bh * 0.10))
            c.lay(WHITE, c.oval(s * r0 * 1.10, hy - bh * 0.165, 0.09 * w, bh * 0.06))
            for i in range(4):
                x = s * (r0 * 0.80 + i * 0.13 * w)
                c.lay(folded if i % 2 else WHITE, c.stroke([(x, y0 + bh * 0.58), (x, y0 + bh * (0.10 + 0.03 * i))], 0.045 * w, 0.028 * w), 0.012)
    z, r = head(p, hy, hh, w, skin)
    ey, by = hy + hh * 0.62, hy + hh * 0.36
    eye(p, r * 0.54, ey, w * 0.98, z - 0.12, None, socket)
    brow(p, r * 0.55, ey + 0.17 * w, w * 1.02, z - 0.05, brows if skin != BLACK else (GREEN if brows == BLACK else brows), 0.07)
    for s in (-1, 1):                                            # the corner of its mouth runs back under its eyes
        c.lay(lips, c.stroke([(s * 0.18 * w, by - 0.10 * w), (s * r * 0.75, by - 0.13 * w), (s * r * 1.10, by - 0.02 * w)], 0.045 * w, 0.022 * w), 0.012)
    beak(p, by, z, w, 1, bill, lips, kind)
    if plumes is not None:                                       # curled horns of a thunderbird
        t = hy + hh * 0.92
        for a, b, ra, rb in (((0.24, t, 0.20), (0.36, t + 0.30, 0.16), 0.085, 0.07), ((0.36, t + 0.30, 0.16), (0.30, t + 0.50, 0.26), 0.07, 0.05), ((0.30, t + 0.50, 0.26), (0.19, t + 0.46, 0.36), 0.05, 0.035)):
            p.both(t - 0.2, t + 0.8, lambda Q, a=a, b=b, ra=ra, rb=rb: limb(Q, a, b, ra * w, rb * w), 0.02)
        for s in (-1, 1):
            c.lay(plumes, c.stroke([(s * 0.24, t + 0.02), (s * 0.40, t + 0.30), (s * 0.28, t + 0.52)], 0.13 * w, 0.10 * w))
    if wings:
        p.wings.append(lambda name: spread(name, p, y0 + bh * 0.60, w, **wings))


def spread(name, p, y, w, span=1.75, tall=1.5, lift=0.45, ground=BLACK, mark=GREEN, tip=WHITE, bar=RED, two=YELLOW):
    """Both wings held out: cedar boards cut in feathers, painted front and back."""
    c = Canvas(0, 2.0, 0, 2.0, 512, 512, ground, p.seed + 40)
    # across: from the pole out; up: from the feathers' tips to the wing's shoulder. Drawn level, lifted after.
    n = 6
    edge = 0
    c.lay(ground, np.ones(c.X.shape))
    low = [0.86 - 0.62 * math.sin((i + 0.9) / (n + 0.6) * math.pi * 0.62) for i in range(n)]
    feather = [(0.30 + i * 0.29, low[i]) for i in range(n)]
    shape = np.zeros(c.X.shape)
    arm = c.stroke([(0.0, 1.30), (0.55, 1.55), (1.15, 1.52), (1.62, 1.22)], 0.30, 0.24)
    shape = np.maximum(shape, arm)
    for x, y0 in feather:
        shape = np.maximum(shape, c.stroke([(min(x, 1.55), 1.35), (x * 1.02, y0)], 0.150, 0.135))
    for i, (x, y0) in enumerate(feather):
        a, b = (min(x, 1.55), 1.18), (x * 1.02, y0)
        cut = c.stroke([a, b], 0.150, 0.135) - c.stroke([a, b], 0.122, 0.105)
        c.lay(WHITE if ground != WHITE else BLACK, cut * (c.Y < 1.15) * 0.92, 0.0)
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        c.lay(bar if i % 2 else mark, c.stroke([((a[0] * 0.75 + b[0] * 0.25), (a[1] * 0.75 + b[1] * 0.25)), (b[0], b[1] + 0.01)], 0.050, 0.085), 0.010)
        c.lay(ground, c.stroke([m, (b[0], b[1] + 0.10)], 0.012, 0.030))
        c.lay(tip, c.oval(b[0], b[1] - 0.045, 0.085, 0.045))
    c.lay(two, c.stroke([(0.10, 1.12), (0.85, 1.19), (1.56, 1.03)], 0.030, 0.025), 0.012)
    c.lay(mark, c.stroke([(0.02, 1.34), (0.55, 1.58), (1.12, 1.55), (1.50, 1.32)], 0.20, 0.15), 0.012)
    for x, y0, s in ((0.62, 1.50, 1.0), (1.22, 1.44, 0.82)):       # eyes at the joints
        c.lay(BLACK, c.oval(x, y0, 0.20 * s, 0.15 * s), 0.016)
        c.lay(WHITE, c.oval(x, y0, 0.155 * s, 0.112 * s))
        c.lay(bar, c.oval(x, y0 + 0.005, 0.10 * s, 0.080 * s), 0.016)
        c.lay(BLACK, c.oval(x, y0 + 0.012, 0.055 * s, 0.048 * s))
    # (Outlined in black where it ends.)
    inner = blur(shape, 5)
    c.lay(BLACK, step(0.86, 0.62, inner) * 1.0)
    soft = blur(shape, 1)
    k, kh = span / 1.85, tall / 1.65

    def field(P):
        x, y_, z = np.abs(P[..., 0]) , P[..., 1], P[..., 2]
        a = np.clip((x - 0.0) / k, 0, 1.999)
        b = np.clip(y_, 0, 1.999)
        i, j = ((2.0 - b) / 2.0 * 511).astype(int), (a / 2.0 * 511).astype(int)
        m = soft[i, j]
        flat = (0.5 - m) * 0.09
        return np.maximum(flat, np.abs(z) - 0.045 - c.out[i, j] * (z > 0)) + (x < 0.10) * 0.0

    points, faces = net(lambda P: field(P), (0.0, 0.0, -0.12), (span + 0.12, 1.99, 0.12), 0.034)
    points, faces = cutdown(points, faces, 1300)
    pts = np.array(points)
    uv = np.stack([np.clip(pts[:, 0] / k / 2.0, 0, 1), np.clip(pts[:, 1] / 2.0, 0, 1)], -1)
    mat = picture("tw_" + name, c.done(), 0.78)
    out = []
    r = float(p.rad(y)) * w
    for s in (-1, 1):
        q = pts.copy()
        q[:, 1] = (q[:, 1] - 1.30) * kh
        # lifted toward the tip, and swept back a little
        x, yy = q[:, 0].copy(), q[:, 1].copy()
        q[:, 1] = y + yy + lift * (x / span) ** 1.3
        q[:, 2] = pts[:, 2] - 0.02 - 0.16 * (x / span) ** 2 + 0.10
        q[:, 0] = s * (r * 0.80 + x)
        fs = [f[::-1] for f in faces] if s < 0 else faces
        out.append(solid("wing", q, fs, mat, lambda _: uv, 50))
    from lib import join
    return join(out, "wings-" + name)


def whale(p, y0, h, w=1.0, skin=BLACK, lips=RED, socket=WHITE, fin=True, mark=GREEN):
    """A killer whale coming down the pole: head low, its body up it, fin out, flukes over."""
    hh = min(h * 0.42, 1.05 * w)
    c = p.c
    r0 = float(p.rad(y0)) * w
    c.lay(skin, c.box(-r0 * 1.5, r0 * 1.5, y0 + 0.02, y0 + h - 0.02))
    z, r = head(p, y0, hh, w, skin, 0.05)
    ey, my = y0 + hh * 0.68, y0 + hh * 0.26
    eye(p, r * 0.52, ey, w * 0.92, z - 0.12, None, socket)
    brow(p, r * 0.54, ey + 0.16 * w, w, z - 0.05, mark if skin == BLACK else BLACK)
    ny = y0 + hh * 0.50
    p.add(ny - 0.3, ny + 0.3, lambda Q: egg(Q, (0, ny, z + 0.06), (0.24 * w, 0.11 * w, 0.16 * w)), 0.06)
    for s in (-1, 1):
        c.lay(lips, c.oval(s * 0.11 * w, ny, 0.075 * w, 0.055 * w))
    mouth(p, my, r * 0.92, 0.25 * w, z + 0.03, lips, True, True, 0.09)
    b0, b1 = y0 + hh, y0 + h
    bh = b1 - b0
    p.add(b0 - 0.1, b1, lambda Q: egg(Q, (0, b0 + bh * 0.40, 0.10), (r0 * 0.92, bh * 0.55, r0 * 0.98)), 0.08)
    # its blowhole, a small face
    c.lay(WHITE, c.oval(0, b0 + bh * 0.20, 0.17 * w, 0.13 * w))
    c.lay(BLACK, c.oval(0, b0 + bh * 0.21, 0.10 * w, 0.08 * w), 0.012)
    # flippers down its sides
    p.both(b0 - 0.5, b1, lambda Q: np.maximum(egg(Q, (r0 * 0.96, b0 + bh * 0.22, 0.32), (0.15 * w, bh * 0.44, 0.20 * w)), -9), 0.03)
    for s in (-1, 1):
        c.lay(WHITE, c.oval(s * r0 * 1.02, b0 + bh * 0.22, 0.24 * w, bh * 0.44, 2.8))
        c.lay(mark, c.oval(s * r0 * 1.02, b0 + bh * 0.24, 0.185 * w, bh * 0.38, 2.8), 0.010)
        for i in range(3):
            c.lay(WHITE, c.stroke([(s * (r0 * 0.92 + i * 0.08), b0 + bh * 0.20), (s * (r0 * 0.92 + i * 0.08), b0 - bh * 0.06)], 0.018, 0.010))
        c.lay(BLACK, c.oval(s * r0 * 1.02, b0 + bh * 0.42, 0.10 * w, 0.09 * w))
        c.lay(WHITE, c.oval(s * r0 * 1.02, b0 + bh * 0.42, 0.06 * w, 0.055 * w))
    if fin:                                                      # its fin stands out from the pole
        f0 = b0 + bh * 0.50
        p.add(f0 - 0.3, f0 + 0.6, lambda Q: np.maximum(limb(Q * np.array((2.2, 1, 1)), (0, f0, z - 0.25), (0, f0 + 0.22, z + 0.62), 0.24 * w, 0.09 * w), -9), 0.03)
    # flukes
    t = b1 - 0.22
    p.both(t - 0.4, t + 0.4, lambda Q: limb(Q * np.array((1, 1, 1.5)), (0.08, t - 0.12, 0.92 * r0 * 1.5), (r0 * 1.08, t + 0.12, 0.46 * r0 * 1.5), 0.13 * w, 0.075 * w), 0.03)
    for s in (-1, 1):
        c.lay(WHITE, c.stroke([(s * 0.06, t - 0.12), (s * r0 * 1.12, t + 0.12)], 0.145 * w, 0.085 * w))
        c.lay(lips, c.stroke([(s * 0.10, t - 0.10), (s * r0 * 1.05, t + 0.11)], 0.085 * w, 0.045 * w), 0.012)


def moon(p, y, r, z, ring=WHITE, face=WOOD, lips=RED):
    """A round moon with a face in it, held to the pole's front."""
    c = p.c
    p.add(y - r - 0.1, y + r + 0.1, lambda Q: np.maximum(np.hypot(Q[..., 0], Q[..., 1] - y) - r, np.abs(Q[..., 2] - z) - 0.10), 0.02)
    p.add(y - r, y + r, lambda Q: egg(Q, (0, y, z + 0.06), (r * 0.62, r * 0.68, 0.17)), 0.03)
    c.lay(ring, c.oval(0, y, r * 1.02, r * 1.02, 2.0))
    c.lay(BLACK, c.ring(c.oval(0, y, r * 1.03, r * 1.03, 2.0), c.oval(0, y, r * 0.94, r * 0.94, 2.0)), 0.01)
    c.lay(face, c.oval(0, y, r * 0.66, r * 0.72, 2.0))
    c.lay(BLACK, c.ring(c.oval(0, y, r * 0.68, r * 0.74, 2.0), c.oval(0, y, r * 0.61, r * 0.67, 2.0)), 0.01)
    for i in range(8):
        a = math.tau * (i + 0.5) / 8
        c.lay(lips, c.oval(math.cos(a) * r * 0.81, y + math.sin(a) * r * 0.81, 0.055, 0.055))
    w = r / 0.62
    eye(p, r * 0.27, y + r * 0.20, 0.66 * w, z + 0.20, None, None)
    brow(p, r * 0.28, y + r * 0.40, 0.62 * w, z + 0.20, BLACK, 0.03)
    p.add(y - 0.3, y + 0.3, lambda Q: limb(Q, (0, y + r * 0.20, z + 0.18), (0, y - r * 0.12, z + 0.29), 0.035 * w, 0.055 * w), 0.03)
    c.lay(lips, c.stroke([(-r * 0.22, y - r * 0.38), (0, y - r * 0.34), (r * 0.22, y - r * 0.38)], 0.032, 0.032), 0.012)


def frog(p, y0, h, w=1.0, skin=GREEN):
    c = p.c
    z, r = head(p, y0 + h * 0.18, h * 0.80, w * 0.95, skin)
    eye(p, r * 0.55, y0 + h * 0.74, w * 0.95, z - 0.12, None, YELLOW)
    mouth(p, y0 + h * 0.36, r * 1.02, 0.10 * w, z + 0.02, RED, False, False, 0.05)


# ---- the poles --------------------------------------------------------------------------------------

def wakas():
    """Chief Wakas's: thunderbird, killer whale, wolf, the wise one, the long-beaked Huxwhukw, bear, raven."""
    p = Pole(11.6, 0.66, 0.50, 0x8f6440, 3)
    bird(p, 0.25, 2.15, 1.10, BLACK, BLACK, BLACK, "raven", WHITE, GREEN, folded=GREEN, breast=RED)
    bear(p, 2.40, 1.75, 1.02, 0x7a3b22, None, RED, BLACK, WHITE, None, "bear")
    bird(p, 4.15, 1.55, 0.98, 0xb0452a, WHITE, BLACK, "long", WHITE, BLACK, folded=RED)
    person(p, 5.70, 1.40, 0.92, 0xc79a6a, GREEN, BLACK)
    bear(p, 7.10, 1.40, 0.90, 0x4b4a49, WHITE, RED, BLACK, WHITE, None, "wolf")
    whale(p, 8.50, 1.55, 0.88)
    bird(p, 10.00, 1.60, 0.92, WHITE, GREEN, YELLOW, "hook", GREEN, BLACK, plumes=RED, breast=WHITE, wings=dict(span=1.95, tall=1.55, lift=0.42, ground=BLACK, mark=GREEN))
    return p


def maltipi():
    """Oscar Maltipi's: a thunderbird over a killer whale, brightly painted."""
    p = Pole(10.9, 0.66, 0.52, 0x8a5a38, 5)
    bear(p, 0.25, 2.25, 1.12, BLACK, 0x7a2f1f, RED, WHITE, GREEN, WHITE, "bear", tongue=True)
    person(p, 2.50, 1.75, 1.0, 0xc58e5c, RED, BLACK)
    bird(p, 4.25, 1.85, 1.0, GREEN, WHITE, BLACK, "raven", WHITE, BLACK, folded=GREEN, breast=RED)
    whale(p, 6.10, 2.45, 1.0, BLACK, RED, WHITE, True, 0x3a8a6e)
    bird(p, 8.60, 2.20, 1.06, BLACK, WHITE, YELLOW, "hook", WHITE, GREEN, plumes=GREEN, breast=RED, wings=dict(span=2.15, tall=1.75, lift=0.50, ground=WHITE, mark=GREEN, tip=RED, bar=BLACK))
    return p


def gaakstalas():
    """Ga'akstalas: a young thunderbird at its head, red cedar-bark man, killer whale, sea otter, the giantess and others."""
    p = Pole(10.8, 0.66, 0.50, 0x966a45, 7)
    person(p, 0.25, 2.30, 1.12, BLACK, 0x51301f, RED, RED, None, None, WHITE)       # the wild woman of the woods
    bear(p, 2.55, 1.65, 1.0, 0x5d3a26, None, RED, BLACK, WHITE, WHITE, "beaver")
    bird(p, 4.20, 1.65, 0.96, BLUE, WHITE, BLACK, "raven", WHITE, BLACK, folded=BLUE, breast=RED)
    whale(p, 5.85, 1.75, 0.94, BLACK, RED, WHITE, True, BLUE)
    person(p, 7.60, 1.55, 0.90, 0xb5402b, WHITE, 0x7c2a1b)
    bird(p, 9.15, 1.70, 0.94, WHITE, BLUE, YELLOW, "hook", BLUE, BLACK, plumes=BLUE, breast=WHITE, wings=dict(span=1.70, tall=1.45, lift=0.60, ground=BLACK, mark=BLUE))
    return p


def skychief():
    """The Sky Chief's: he holds the moon; under him kingfisher, thunderbird, whale, lightning snake, wolf and the man of knowledge."""
    p = Pole(12.6, 0.68, 0.50, 0xa27a52, 11)
    person(p, 0.25, 2.05, 1.12, 0xa9774a, None, BLACK, RED)
    bear(p, 2.30, 1.75, 1.04, 0x8b5b38, None, RED, BLACK, None, None, "wolf")
    # the lightning snake, wound across the pole
    c = p.c
    line = [(-0.75, 4.18, 0.20), (-0.35, 4.34, 0.60), (0.10, 4.22, 0.70), (0.45, 4.42, 0.55), (0.74, 4.30, 0.18)]
    for a, b in zip(line, line[1:]):
        p.add(3.9, 4.8, lambda Q, a=a, b=b: limb(Q, a, b, 0.12, 0.12), 0.03)
    c.lay(BLACK, c.stroke([(x * (1 if abs(x) < 0.7 else 1.2), y) for x, y, _ in line], 0.14))
    c.lay(RED, c.stroke([(x * (1 if abs(x) < 0.7 else 1.2), y) for x, y, _ in line], 0.075), 0.012)
    whale(p, 4.60, 2.15, 0.98, 0x3a2c24, RED, None, True, 0xa27a52)
    bird(p, 6.75, 1.85, 0.98, 0x93653f, None, 0x7c5230, "hook", None, BLACK, plumes=0x7c5230, folded=0xa9774a)
    bird(p, 8.60, 1.50, 0.88, 0x5f6b6b, 0xa27a52, BLACK, "raven", WHITE, BLACK, folded=0x5f6b6b)
    person(p, 10.10, 2.55, 0.98, 0xa9774a, 0x7f3324, BLACK, RED, hat=0xa27a52, holds=lambda p, y, z: moon(p, y + 0.02, 0.50, z - 0.02, WHITE, 0xb98a55))
    return p


def beavercrest():
    """The beaver crest pole: bare cedar, no paint, the beaver at its head."""
    cedar = 0x9c6b42
    dark = 0x5a3a24
    p = Pole(8.8, 0.62, 0.52, cedar, 13)
    kw = dict(lips=0x7b4b2c, brows=dark, socket=None)
    bear(p, 0.25, 2.05, 1.08, cedar, None, ear=True, **kw)
    person(p, 2.30, 1.35, 0.92, cedar, None, dark, 0x7b4b2c)
    person(p, 3.65, 1.35, 0.90, cedar, None, dark, 0x7b4b2c)
    bird(p, 5.00, 1.60, 0.95, cedar, None, 0x7b4b2c, "hook", None, dark, folded=0xb58657, lips=0x7b4b2c)
    bear(p, 6.60, 2.15, 1.08, cedar, None, kind="beaver", **kw)
    # (Nothing on it is painted white or black: worn back to the wood.)
    c = p.c
    grey = c.c.mean(-1, keepdims=True)
    c.c = rgb(cedar) * (0.42 + 0.78 * np.clip(grey / 0.46, 0, 1.25))
    c.paint *= 0.25
    return p


def skedans():
    """Chief Skedans's mortuary pole (Haida): a great board across its head with the moon on it, mountain goat, grizzly, whale."""
    cedar = 0xa07c58
    p = Pole(8.4, 0.72, 0.68, cedar, 17)
    whale(p, 0.25, 2.30, 1.10, cedar, RED, None, False, BLACK)
    bear(p, 2.55, 2.70, 1.12, cedar, None, RED, BLACK, None, None, "bear", tongue=True)
    bear(p, 5.25, 1.75, 1.0, cedar, None, RED, BLACK, None, None, "bear", ear=False)
    for a, b, ra, rb in (((0.17, 6.85, 0.42), (0.20, 7.10, 0.62), 0.07, 0.055), ((0.20, 7.10, 0.62), (0.22, 7.26, 0.92), 0.055, 0.02)):
        p.both(6.6, 7.6, lambda Q, a=a, b=b, ra=ra, rb=rb: limb(Q, a, b, ra, rb), 0.02)     # the goat's horns
    p.wings.append(lambda name: board(name))
    return p


def board(name):
    """The mortuary board: thick planks before the grave box, the moon carved on them."""
    c = Canvas(-1.12, 1.12, -0.82, 0.82, 512, 384, 0xa07c58, 91)
    edge = c.ring(c.box(-1.10, 1.10, -0.80, 0.80), c.box(-1.02, 1.02, -0.72, 0.72))
    c.lay(BLACK, edge, 0.02)
    c.lay(RED, c.ring(c.box(-1.00, 1.00, -0.70, 0.70), c.box(-0.955, 0.955, -0.655, 0.655)), 0.01)
    c.lay(BLACK, c.ring(c.oval(0, 0, 0.62, 0.62, 2.0), c.oval(0, 0, 0.55, 0.55, 2.0)), 0.04)
    c.lay(WHITE, c.ring(c.oval(0, 0, 0.55, 0.55, 2.0), c.oval(0, 0, 0.43, 0.43, 2.0)), 0.02)
    for s in (-1, 1):
        c.lay(BLACK, c.oval(s * 0.17, 0.10, 0.125, 0.085), 0.05)
        c.lay(WHITE, c.oval(s * 0.17, 0.10, 0.095, 0.06), 0.05)
        c.lay(BLACK, c.oval(s * 0.17, 0.105, 0.05, 0.05), 0.06)
        c.lay(BLACK, c.stroke([(s * 0.05, 0.21), (s * 0.18, 0.26), (s * 0.33, 0.18)], 0.035, 0.02), 0.06)
        # wings of the crest either side of the moon
        for i in range(3):
            c.lay(BLACK, c.u(s * (0.80 - 0.02 * i), 0.42 - 0.42 * i, 0.30, 0.36, 0.045, 1), 0.02)
            c.lay(RED, c.stroke([(s * 0.80, 0.40 - 0.42 * i), (s * 0.80, 0.52 - 0.42 * i)], 0.045, 0.03), 0.02)
    c.lay(RED, c.stroke([(-0.18, -0.24), (0, -0.21), (0.18, -0.24)], 0.045, 0.045), 0.06)
    c.lay(RED, c.oval(0, -0.05, 0.07, 0.045), 0.07)
    c.lay(0xa07c58, c.stroke([(0, 0.16), (0, 0.0)], 0.03, 0.045), 0.07)
    soft = blur(c.out, 2)

    def field(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        i = np.clip((0.82 - y) / 1.64 * 383, 0, 383).astype(int)
        j = np.clip((x + 1.12) / 2.24 * 511, 0, 511).astype(int)
        front = z - 0.09 - soft[i, j] * 1.6 - 0.10 * np.clip(1 - (x * x + y * y) / 0.19, 0, 1)
        return np.maximum(np.maximum(np.abs(x) - 1.10, np.abs(y) - 0.80), np.maximum(front, -0.95 - z))

    points, faces = net(field, (-1.2, -0.9, -1.05), (1.2, 0.9, 0.42), 0.032)
    points, faces = cutdown(points, faces, 2600)
    q = np.array(points)
    uv = np.stack([(q[:, 0] + 1.12) / 2.24, (q[:, 1] + 0.82) / 1.64], -1)
    q[:, 1] += 8.05
    q[:, 2] += 0.62
    return solid("board", q, faces, picture("tb_" + name, c.done(), 0.8), lambda _: uv, 45)


def housepost():
    """The Thunderbird house post: thunderbird, wings out, over a bear that holds a man."""
    p = Pole(4.0, 0.62, 0.56, 0x7d5233, 19)
    bear(p, 0.10, 2.05, 1.12, BLACK, 0x23201e, RED, GREEN, WHITE, None, "bear")
    c = p.c
    p.add(0.4, 1.4, lambda Q: egg(Q, (0, 0.92, 0.72), (0.15, 0.19, 0.12)), 0.03)
    c.lay(0xc58e5c, c.oval(0, 0.92, 0.15, 0.19))
    for s in (-1, 1):
        c.lay(BLACK, c.oval(s * 0.055, 0.96, 0.035, 0.022))
    c.lay(RED, c.stroke([(-0.05, 0.83), (0.05, 0.83)], 0.02))
    bird(p, 2.15, 1.85, 1.10, GREEN, WHITE, YELLOW, "hook", WHITE, BLACK, plumes=RED, breast=GREEN, wings=dict(span=1.75, tall=1.70, lift=0.25, ground=YELLOW, mark=GREEN, tip=WHITE, bar=RED, two=BLACK))
    return p


def yelton():
    """Rose Cole Yelton's memorial (Squamish): bare cedar, a woman in her blanket at its foot, birds with folded wings
    over her, and at its head the moon's face between a thunderbird's straight wings."""
    cedar, dark, lip = 0x9a6340, 0x4e2f1c, 0x7a4526
    p = Pole(9.3, 0.44, 0.36, cedar, 23)
    kw = dict(lips=lip)
    p.add(0.0, 0.95, lambda Q: limb(Q, (0, 0.0, 0), (0, 0.80, 0), 0.50, 0.49), 0.02)
    p.add(0.95, 1.85, lambda Q: limb(Q, (0, 0.95, 0.03), (0, 1.75, 0.03), 0.42, 0.40), 0.04)
    p.add(1.9, 2.1, lambda Q: limb(Q, (0, 1.95, 0.05), (0, 2.05, 0.05), 0.43, 0.43), 0.02)
    person(p, 2.05, 1.75, 0.84, cedar, None, dark, lip)
    bear(p, 3.80, 0.95, 0.72, cedar, None, lip, dark, None, None, "wolf")
    person(p, 4.75, 0.85, 0.70, cedar, None, dark, lip)
    bird(p, 5.60, 1.55, 0.72, cedar, None, dark, "hook", None, dark, folded=0x8a5430, **kw)
    bird(p, 7.15, 1.55, 0.72, cedar, None, dark, "hook", None, dark, wings=dict(span=1.55, tall=0.55, lift=0.05, ground=0x8a5430, mark=dark, tip=cedar, bar=dark, two=0x9a6038), **kw)
    moon(p, 7.75, 0.34, 0.42, cedar, cedar)
    bear(p, 8.62, 0.72, 0.62, cedar, None, lip, dark, None, None, "wolf")
    c = p.c
    grey = c.c.mean(-1, keepdims=True)
    c.c = rgb(cedar) * (0.45 + 0.75 * np.clip(grey / 0.42, 0, 1.2))
    c.paint *= 0.25
    return p


POLES = {"wakas": wakas, "maltipi": maltipi, "gaakstalas": gaakstalas, "skychief": skychief, "beavercrest": beavercrest, "skedans": skedans, "housepost": housepost, "yelton": yelton}
# Where each stands: metres ( south, west ) of the middle, which is how they lie with their fronts to the west.
SETS = {
    "totem-poles": {"skedans": (13, -4), "gaakstalas": (8, -3), "housepost": (5, 4), "skychief": (-1, -3)},
    "totem-poles-north": {"wakas": (0, -2), "maltipi": (-1, 7), "beavercrest": (-6, -2)},
    "yelton-pole": {"yelton": (0, 0)},
}


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    if len(sys.argv) > 4:
        one = sys.argv[4]
        o = together(one, POLES[one]().make(one, 9000), 1.5, 0.5, 16)
        high = max(v.co.z for v in o.data.vertices)
        look(os.path.join(out, one), (0, high / 2, 0.3), high * 1.05, [(0, 3), (38, 8)], 1100)
        sys.exit()
    from mason import TAU, Kit
    from lib import mat, join
    parts = []
    for one, (x, z) in SETS[name].items():
        for o in POLES[one]().make(one, 7000):
            for v in o.data.vertices:
                v.co.x += x
                v.co.y -= z
            parts.append(o)
    k = Kit()
    for one, (x, z) in SETS[name].items():
        k.turned(mat("tp_gravel", 0x8b867c, 0.98), [(1.5, -0.4), (1.45, 0.05), (1.1, 0.10), (0.02, 0.10)], 14, at=(x, 0, z))
    os.environ["AO"] = "0"
    parts.append(k.node("ground"))
    export(os.path.join(out, name + ".glb"), [together(name, parts, 1.5, 0.5, 16)])

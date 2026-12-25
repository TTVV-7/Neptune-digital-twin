"""What the great railway hotels share, for quebec.py and victoria.py: painted window fronts, copper, and a kit of steep
hipped roofs, stone gables, dormers, hung turrets and chimneys. Everything in metres, x east, z south."""
import math
from types import SimpleNamespace

import numpy as np
from hatley import Skin  # noqa: F401
from mason import TAU
from painted import noise, picture, rgb

V = np.array


def bricks(H, W, per, rnd, clay=0xa0654f, dark=0x7f4e42):
    """Rose-brown brick, H x W pixels, a course every `per`; wraps across."""
    y, x = np.mgrid[0:H, 0:W]
    row = y // per
    long = W / round(W / (per * 2.9))
    at = (x + (row % 2) * long / 2) % W
    n = int(round(W / long))
    own = rnd.uniform(-1, 1, (H // per + 1, n))[row, (at / long).astype(int) % n]
    c = rgb(clay) * (1 + 0.15 * own + 0.07 * noise((H, W), 60, 60, rnd))[..., None]
    c += (own > 0.72)[..., None] * (rgb(dark) - rgb(clay)) * 0.6
    joint = np.maximum(y % per == 0, (at % long) < 1)
    return c + (rgb(0xb79f8a) - c) * (0.45 * joint)[..., None]


def ashlar(H, W, high, rnd, colour=0xb9ad97):
    y, x = np.mgrid[0:H, 0:W]
    row = y // high
    n = max(2, round(W / (high * 2.1)))
    long = W / n
    at = (x + (row % 2) * long / 2) % W
    own = rnd.uniform(-1, 1, (H // high + 1, n))[row, (at / long).astype(int) % n]
    c = rgb(colour) * (1 + 0.09 * own + 0.06 * noise((H, W), 8, 8, rnd) + 0.06 * noise((H, W), 40, 20, rnd))[..., None]
    return c * (1 - 0.24 * np.maximum(y % high < 2, (at % long) < 2))[..., None]


def sash(c, x0, x1, y0, y1, arch, rnd, lintel=True, trim=True):
    """One window painted in place: stone round it with quoins, a shaded reveal, a pale sash and glass with sky in it."""
    H, W, _ = c.shape
    y, x = np.mgrid[0:H, 0:W]
    mid, r = (x0 + x1) / 2, (x1 - x0) / 2

    def shape(g, up=0):
        inn = (x > x0 - g) & (x < x1 + g) & (y < y1 + min(g, up or g))
        return inn & ((y > y0 - g) if not arch else ((y > y0 + r) | (np.hypot(x - mid, y - y0 - r) < r + g)))

    pale = rgb(0xc9bda5) * (1 + 0.07 * noise((H, W), 5, 5, rnd))[..., None]
    if trim:
        around = shape(13) | ((x > x0 - 22) & (x < x1 + 22) & (y > y0 + (r if arch else -13)) & (y < y1) & ((y // 15) % 2 == 0)) | ((x > x0 - 26) & (x < x1 + 26) & (y > y1) & (y < y1 + 14))
        c[around] = pale[around]
        c[(y > y1 + 14) & (y < y1 + 20) & (x > x0 - 26) & (x < x1 + 26)] *= 0.7
    pane = shape(0)
    down = np.clip((y - y0) / (y1 - y0), 0, 1)[..., None]
    glass = rgb(0x5d7386) * (1 - down) + rgb(0x26303a) * down
    if rnd.uniform() < 0.55:
        blind = (y < y0 + (y1 - y0) * rnd.uniform(0.25, 0.55))[..., None]
        glass = np.where(blind, rgb(0xb5ab95) * 0.85, glass)
    c[pane] = glass[pane]
    frame = pane & ((x < x0 + 6) | (x > x1 - 6) | (y > y1 - 6) | (np.abs(y - (y0 + y1) / 2) < 3) | ((y < y0 + 6) if not arch else ((y < y0 + r) & (np.hypot(x - mid, y - y0 - r) > r - 6))))
    c[frame] = rgb(0x8d8b80)
    c[pane & ((y < y0 + 11) | (x < x0 + 4))] *= 0.45                     # the shade of its reveal


def fronts(name, bays, floors, arch, wall="brick", seed=1, W=256, H=256, clay=(0xa0654f, 0x7f4e42), pale=0xb9ad97):
    """A tile of wall: `bays` lists 1 ( one window ) or 2 ( a pair ) or 0."""
    rnd = np.random.default_rng(seed)
    c = bricks(H * floors, W * len(bays), 8, rnd, *clay) if wall == "brick" else ashlar(H * floors, W * len(bays), 32, rnd, pale)
    for f in range(floors):
        top = f * H
        for i, kind in enumerate(bays):
            m = W * i + W // 2
            y0, y1 = top + 62, top + 206
            for a, b in {0: [], 1: [(m - 46, m + 46)], 2: [(m - 84, m - 7), (m + 7, m + 84)]}[kind]:
                part = c[top:top + H, W * i:W * (i + 1)]
                sash(part, a - W * i, b - W * i, y0 - top, y1 - top, arch, rnd, trim=wall == "brick")
        if wall == "brick":
            band = slice(top + 0, top + 13)
            c[band] = rgb(0xc4b8a1) * (1 + 0.06 * noise((13, c.shape[1]), 3, 9, rnd))[..., None]
            c[top + 13:top + 18] *= 0.68
    return picture(name, np.clip(c, 0, 1), 0.86)


def copper(name, colour, streak, seed):
    """Sheets with standing seams up the slope."""
    N, seams = 512, 8
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    v = (x * seams / N) % 1
    own = rnd.uniform(-1, 1, (3, seams))[y * 3 // N, x * seams // N]
    c = rgb(colour) * (1 + 0.05 * own + 0.05 * noise((N, N), 5, 5, rnd))[..., None]
    run = np.clip(0.6 * noise((N, N), 90, 5, rnd) + 0.4 * noise((N, N), 40, 40, rnd), -1, 1)[..., None]
    c += (rgb(streak) - rgb(colour)) * np.clip(run, 0, 1) * 0.8
    c *= (1 + 0.25 * (v < 0.07) - 0.36 * ((v >= 0.07) & (v < 0.16)))[..., None]
    c *= (1 - 0.18 * ((y * 3 % N) < 6))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.72, 0.1)


def slates(name, colour, seed, rows=16, across=12):
    """Slates in rows, each a shade of its own."""
    N = 512
    rnd = np.random.default_rng(seed)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    row = y * rows // N
    at = (x + (row % 2) * N / across / 2) % N
    own = rnd.uniform(-1, 1, (rows, across))[row, (at * across // N).astype(int)]
    c = rgb(colour) * (1 + 0.11 * own + 0.07 * noise((N, N), 4, 4, rnd) + 0.06 * noise((N, N), 70, 40, rnd))[..., None]
    edge = np.maximum(((y * rows) % N) > N * 0.86, 0.7 * (((at * across) % N) < N * 0.07))
    return picture(name, np.clip(c * (1 - 0.34 * edge)[..., None], 0, 1), 0.7)


def grand(k, stone, trim, void, glass, bar, iron, chim, ridge):
    """The kit, bound to a model's own materials. ridge( skin ): what a roof's ridge and dormer cheeks are made of."""
    def edge(a, b):
        """A wall's own frame going a to b in ( x, z ), outside on the left: s along from its middle, y, d out of it."""
        a, b = V(a, float), V(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        out, mid = V((-t[1], t[0])), (a + b) / 2
        return lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)

    def sheet(skin, pts, at):
        i = len(skin.pts)
        skin.pts += [tuple(p) for p in pts]
        skin.at += list(at)
        skin.faces.append(tuple(range(i, i + len(pts))))

    def windows(kind, F, long, y0, y1, floors=None, bays=None, shift=0, d=0.0):
        """Whole bays and whole floors of a painted wall."""
        skin, across, up, bay = kind
        bays = bays or max(1, round(long / bay))
        floors = floors or max(1, round((y1 - y0) / 3.75))
        for i in range(0, bays, across * 3):                                       # in pieces, so that shade has corners to sit in
            j = min(bays, i + across * 3)
            s0, s1 = -long / 2 + long * i / bays, -long / 2 + long * j / bays
            u0, u1 = (i + shift) / across, (j + shift) / across
            for f in range(0, floors, 3):
                g = min(floors, f + 3)
                h0, h1 = y1 - (y1 - y0) * g / floors, y1 - (y1 - y0) * f / floors
                sheet(skin, [F(s0, h0, d), F(s1, h0, d), F(s1, h1, d), F(s0, h1, d)], [(u0, 1 - g / up), (u1, 1 - g / up), (u1, 1 - f / up), (u0, 1 - f / up)])

    def corbels(F, long, y, d=0.0, step=0.95, tall=0.8):
        """A row of little brackets under a ledge."""
        k.box(trim, (long, 0.3, 0.7), (0, y, d + 0.3), F)
        n = max(2, round(long / step))
        for i in range(n):
            k.box(trim, (0.38, tall, 0.5), (-long / 2 + long * (i + 0.5) / n, y - tall, d + 0.24), F)

    def spire(x, y, z, high, big=1.0, m=None):
        k.turned(m or iron, [(0.42 * big, y - 0.3), (0.22 * big, y + 0.5 * big), (0.42 * big, y + 0.62 * big), (0.12 * big, y + 0.95 * big), (0.09 * big, y + high * 0.6), (0.02, y + high)], 6, at=(x, 0, z))

    def cone(skin, x, z, r, y0, y1, n=16, tip=2.4):
        """A copper point, flared at its foot."""
        rows = [(r * 1.07, y0), (r * 0.90, y0 + (y1 - y0) * 0.10), (0.16, y1)]
        for (r0, h0), (r1, h1) in zip(rows, rows[1:]):
            for i in range(n):
                p = [(x + q * math.cos(t), h, z - q * math.sin(t)) for q, t, h in ((r0, TAU * i / n, h0), (r0, TAU * (i + 1) / n, h0), (r1, TAU * (i + 1) / n, h1), (r1, TAU * i / n, h1))]
                w = max(1, round(r0 * TAU / 0.6)) / 8 / n
                sheet(skin, p, [(i * w, h0 / 4.6), ((i + 1) * w, h0 / 4.6), ((i + 0.55) * w, h1 / 4.6), ((i + 0.45) * w, h1 / 4.6)])
        k.turned(void, [(r * 1.07, y0), (r * 0.9, y0 - 0.02)], n, at=(x, 0, z))
        spire(x, y1, z, tip, 0.8)

    def drum(kind, x, z, r, y0, y1, floors=None, bays=None, n=20):
        """A round wall in a painted front."""
        skin, across, up, bay = kind
        bays, floors = bays or max(3, round(r * TAU / bay)), floors or max(1, round((y1 - y0) / 3.75))
        spot = lambda i, h: (x + r * math.cos(TAU * i / n), h, z - r * math.sin(TAU * i / n))
        for i in range(n):
            u0, u1 = bays * i / n / across, bays * (i + 1) / n / across
            sheet(skin, [spot(i, y0), spot(i + 1, y0), spot(i + 1, y1), spot(i, y1)], [(u0, 1 - floors / up), (u1, 1 - floors / up), (u1, 1), (u0, 1)])

    def ledge(x, z, r, y, h=0.35, out=0.3, n=20):
        k.turned(trim, [(r, y), (r + out, y + 0.12), (r + out, y + h), (r, y + h)], n, at=(x, 0, z))

    def turret(x, z, r, foot_y, eave, tip, skin, spike=3.0, kind=None):
        """A stone turret hung on a corner from a moulded bowl."""
        k.turned(trim, [(0.3, foot_y - r * 1.5), (r * 0.55, foot_y - r * 1.0), (r * 0.62, foot_y - r * 0.85), (r * 0.86, foot_y - r * 0.45), (r * 0.9, foot_y - r * 0.3), (r + 0.18, foot_y - 0.1), (r + 0.18, foot_y + 0.2), (r, foot_y + 0.25)], 14, at=(x, 0, z))
        drum(kind, x, z, r, foot_y + 0.2, eave, None, max(4, round(r * TAU / 2.6)), 14)
        for y in np.arange(foot_y + 3.8, eave - 1, 3.75):
            ledge(x, z, r, y, 0.22, 0.12, 14)
        ledge(x, z, r, eave - 0.35, 0.4, 0.3, 14)
        cone(skin, x, z, r + 0.15, eave, tip, 14, spike)

    # ---- roofs and what stands up through them
    class Roof:
        """A steep hipped roof: its middle ( east, north ), its ridge's bearing from east, its foot and its ridge."""

        def __init__(self, cx, cn, angle, length, width, y0, y1, skin, ends=(0.55, 0.55), over=0.5, crest=True, spikes=4.0):
            a = math.radians(angle)
            self.c, self.u, self.v = V((cx, -cn)), V((math.cos(a), -math.sin(a))), V((math.sin(a), math.cos(a)))
            self.L, self.W, self.y0, self.y1, self.skin = length / 2 + over, width / 2 + over, y0, y1, skin
            e0, e1 = [min(self.W * q * 1.0, self.L * 0.92) if q else 0.0 for q in ends]
            self.e0, self.e1 = e0, e1
            kick, lift = 0.86, 0.10
            low = [(-self.L, self.W), (self.L, self.W), (self.L, -self.W), (-self.L, -self.W)]
            in0, in1 = e0 * lift * 1.6, e1 * lift * 1.6
            mid = [(-self.L + in0, self.W * kick), (self.L - in1, self.W * kick), (self.L - in1, -self.W * kick), (-self.L + in0, -self.W * kick)]
            ym = y0 + (y1 - y0) * lift
            r0, r1 = (-self.L + e0, 0.0), (self.L - e1, 0.0)
            P = lambda q, y: self.at(q[0], q[1], y)
            for i in range(4):
                j = (i + 1) % 4
                skin.poly(P(low[i], y0), P(low[j], y0), P(mid[j], ym), P(mid[i], ym))
            skin.poly(P(mid[0], ym), P(mid[1], ym), P(r1, y1), P(r0, y1))
            skin.poly(P(mid[2], ym), P(mid[3], ym), P(r0, y1), P(r1, y1))
            skin.poly(P(mid[1], ym), P(mid[2], ym), P(r1, y1))
            skin.poly(P(mid[3], ym), P(mid[0], ym), P(r0, y1))
            k.poly(void, *[P(q, y0 + 0.01) for q in low[::-1]])
            dark = ridge(skin)
            k.pipe(dark, [P(r0, y1), P(r1, y1)], 0.24, 5)
            for q, m in ((mid[0], r0), (mid[3], r0), (mid[1], r1), (mid[2], r1)):
                k.pipe(dark, [P(q, ym), P(m, y1)], 0.15, 4)
            if spikes:
                for q in (r0, r1):
                    p = P(q, y1)
                    spire(p[0], y1, p[2], spikes, max(0.8, spikes / 5.5), dark)

        def at(self, s, t, y):
            p = self.c + self.u * s + self.v * t
            return (p[0], y, p[1])

        def side(self, e):
            """The frame of its long side ( e 1 toward +v, -1 the other ) or its end ( 2, -2 ): d out from the eaves line."""
            if abs(e) == 1:
                return lambda s, y, d=0.0: self.at(s * e, (self.W + d) * e, y)
            g = e // 2
            return lambda s, y, d=0.0: self.at((self.L + d) * g, -s * g, y)

        def back(self, e, y):
            """How far in from the eaves the roof is at height y."""
            f = (y - self.y0) / (self.y1 - self.y0)
            reach = self.W if abs(e) == 1 else (self.e1 if e > 0 else self.e0)
            return reach * (f / 0.10 * 0.14 if f < 0.10 else 0.14 + (f - 0.10) / 0.90 * 0.86)

    def pane(F, s, y, w, h, d, arch=False):
        r = w / 2
        if arch:
            k.poly(glass, *[F(s + a, q, d) for a, q in [(-r, y), (r, y)] + [(r * math.cos(math.pi * i / 6), y + h - r + r * math.sin(math.pi * i / 6)) for i in range(7)]])
        else:
            k.poly(glass, F(s - r, y, d), F(s + r, y, d), F(s + r, y + h, d), F(s - r, y + h, d))
        k.box(bar, (w, 0.09, 0.08), (s, y + h * 0.5, d + 0.02), F)
        k.box(trim, (w + 0.4, 0.2, 0.3), (s, y - 0.2, d + 0.06), F)

    def small(R, e, s, y, w=1.5, h=1.7, point=2.4, lit=True, tip=True, cap=None):
        """A copper dormer with a sharp hipped hat."""
        F = R.side(e)
        d = -R.back(e, y) + 0.25
        far = -R.back(e, min(R.y1, y + h)) - 0.2
        skin = R.skin
        dark = ridge(skin)
        for a in (-1, 1):
            q = [F(s + a * w / 2, y, d), F(s + a * w / 2, y + h, far), F(s + a * w / 2, y + h, d)]
            k.poly(dark, *(q if a < 0 else q[::-1]))
        k.poly(dark, F(s - w / 2, y, d), F(s + w / 2, y, d), F(s + w / 2, y + h, d), F(s - w / 2, y + h, d))
        if lit:
            pane(F, s, y + 0.25, w * 0.56, h - 0.4, d + 0.04)
        o = w / 2 + 0.22
        skin = cap or skin
        peak = F(s, y + h + point, d - w * 0.45)
        behind = -R.back(e, min(R.y1, y + h + point * 0.85)) - 0.1
        far2 = F(s, y + h + point * 0.85, behind)
        a, b, c, g = F(s - o, y + h, d + 0.25), F(s + o, y + h, d + 0.25), F(s + o, y + h, far), F(s - o, y + h, far)
        skin.poly(a, b, peak)
        skin.poly(b, c, far2, peak)
        skin.poly(g, a, peak, far2)
        if tip:
            k.pipe(dark, [peak, (peak[0], peak[1] + 0.9, peak[2])], 0.06, 4)

    def gable(R, e, s, w, tall, tier=2, foot_y=None, d=0.35, narrow=False, plain=False):
        """A stone front standing up from the wall through the roof: windows, shoulders, an arched light and a sharp top."""
        F = R.side(e)
        y0 = R.y0 - 0.4 if foot_y is None else foot_y
        body = y0 + tall
        top = body + w * (1.15 if not narrow else 1.35)
        o = -R.W + R.W + d - 0.5 * 0
        far = -R.back(e, min(R.y1, body)) - 0.3
        h = w / 2
        # the front, waisted above the windows
        line = [(-h, y0), (h, y0), (h, body), (h * 0.80, body + 0.3), (h * 0.62, body + w * 0.30), (h * 0.50, body + w * 0.42), (0, top), (-h * 0.50, body + w * 0.42), (-h * 0.62, body + w * 0.30), (-h * 0.80, body + 0.3), (-h, body)]
        if plain:
            line = [(-h, y0), (h, y0), (h, body), (0, top), (-h, body)]
        stone.poly(*[F(s + a, y, d) for a, y in line])
        if plain:                                                                 # a coping up both its slopes
            for a in (-1, 1):
                k.pipe(trim, [F(s + a * (h + 0.1), body - 0.1, d - 0.2), F(s, top + 0.1, d - 0.2)], 0.24, 4)
        for (a, y), (b, q) in zip(line[1:], line[2:] + line[:1]):
            stone.poly(F(s + a, y, d), F(s + a, y, d - 0.7), F(s + b, q, d - 0.7), F(s + b, q, d))
        for a in (-1, 1):
            q = [F(s + a * h * 0.94, y0, d - 0.3), F(s + a * h * 0.94, y0, far), F(s + a * h * 0.94, body, far), F(s + a * h * 0.94, body, d - 0.3)]
            stone.poly(*(q if a > 0 else q[::-1]))
        ridge_back = -R.back(e, min(R.y1, body + w * 0.8)) - 0.2
        for a in (-1, 1):
            q = [F(s + a * (h * 0.98), body - 0.1, d - 0.4), F(s + a * (h * 0.98), body - 0.1, far), F(s, body + w * 0.8, ridge_back), F(s, body + w * 0.8, d - 0.4)]
            R.skin.poly(*(q if a > 0 else q[::-1]))
        k.box(trim, (w + 0.4, 0.24, 0.5), (s, body - 0.12, d + 0.02), F)
        k.box(trim, (w + 0.2, 0.22, 0.4), (s, y0 + (tall * 0.5 if tier > 1 else 0) - 0.1, d + 0.02), F)
        pairs = (-1, 1) if w > 3.4 else (0,)
        for t in range(tier):
            hh = tall / tier
            for a in pairs:
                pane(F, s + a * w * 0.19, y0 + hh * t + 0.7, w * 0.27 if len(pairs) > 1 else w * 0.44, hh - 1.35, d + 0.04)
            if len(pairs) > 1:
                k.box(trim, (0.22, hh - 1.2, 0.2), (s, y0 + hh * t + 0.6, d + 0.06), F)
        if w > 3:
            pane(F, s, body + 0.45, w * 0.26, w * 0.44, d + 0.04, True)
        else:
            k.box(void, (0.35, 0.8, 0.05), (s, body + 0.4, d + 0.02), F)
        for a, y, big in ((0, top - 0.25, 1.0), (-h * 0.86, body + 0.15, 0.7), (h * 0.86, body + 0.15, 0.7)):
            p = F(s + a, y, d - 0.3)
            k.turned(trim, [(0.30 * big, y), (0.16 * big, y + 0.35 * big), (0.34 * big, y + 0.75 * big), (0.12 * big, y + 1.15 * big), (0, y + 1.9 * big)], 6, at=(p[0], 0, p[2]))

    def chimney(x, z, y0, y1, w=1.6, l=2.6, turn=0.0):
        c, s = math.cos(turn), math.sin(turn)
        F = lambda a, y, b=0.0: (x + a * c - b * s, y, z + a * s + b * c)
        k.box(chim, (l, y1 - y0, w), (0, y0, 0), F)
        for y, g, h in ((y1 - 1.5, 0.2, 0.25), (y1 - 0.5, 0.35, 0.3), (y1, 0.1, 0.3)):
            k.box(trim if y < y1 else void, (l + g, h, w + g), (0, y, 0), F)

    def row(R, e, spots, y, **more):
        for s in spots:
            small(R, e, s, y, **more)

    return SimpleNamespace(**locals())

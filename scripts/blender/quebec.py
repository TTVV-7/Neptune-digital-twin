"""Château Frontenac, Quebec City (Bruce Price 1893, tower 1924) for City Drive: brick wings round two courts with stone
bands and quoined windows, stone gables standing up through steep green copper roofs, round corner towers, and the tall
middle tower under its own brown copper roof with a round stone turret at each corner.
  python quebec.py OUT id [preview]    ( x east, z south, metres; heading 90 in icon-places.js, standing on its middle )
The outline and the parts are OpenStreetMap's, heights measured from photos looked at only; the brick, stone and copper are
painted ( painted.py ). No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from chichen import blocks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

V = np.array
# ( east, north ), the open side on the left going along
OUTER = [(-61.3, 8.1), (-29.4, 24.1), (-22.6, 27.9), (-19.3, 30.6), (-6.8, 36.3), (-2.6, 37.2), (19.4, 46.5), (23.5, 51.0), (29.3, 50.0), (31.6, 44.1),
         (49.4, 30.2), (58.0, 16.2), (60.1, 12.7), (59.7, -16.0), (57.1, -18.6), (51.6, -18.5), (45.3, -22.4), (41.0, -29.5), (25.3, -36.2),
         (13.7, -43.7), (-13.1, -54.7), (-29.1, -62.8), (-40.2, -69.2), (-62.0, -80.0), (-85.4, -30.7), (-71.8, -24.2), (-72.6, -22.5), (-54.1, -15.7), (-52.5, -9.5)]
COURTS = [[(5.4, 24.4), (27.5, -19.0), (37.8, -13.9), (37.9, 8.8), (34.0, 15.6), (37.6, 17.4), (24.5, 28.2), (18.5, 29.9)],
          [(-50.1, -22.5), (-36.1, -48.0), (-19.4, -40.6), (5.9, -29.4), (-14.4, 10.6), (-44.7, -5.5), (-38.8, -16.9)]]
TOWER = [(-12.5, 9.2), (5.7, 18.1), (24.0, -18.9), (5.9, -27.8)]
# the ground in the height map: rows south to z, columns east to x
GX, GZ = [-90, -60, -30, 0, 30, 45, 60], [-60, -30, 0, 30, 60, 90]
GROUND = [[-3, -3, -2, -2, -3, -4, -5], [0, 0, 0, -1, 0, -1, -4], [2, 2, 2, 0, 0, -1, -4], [4, 4, 3, 1, 0, -1, -3], [7, 6, 4, 3, 1, 0, -3], [9, 9, 7, 4, 2, 0, -2]]


def ground(x, z):
    rows = [np.interp(x, GX, r) for r in GROUND]
    return float(np.interp(z, GZ, rows))


def bricks(H, W, per, rnd, bay):
    """Rose-brown brick, H x W pixels, a course every `per`; wraps across."""
    y, x = np.mgrid[0:H, 0:W]
    row = y // per
    long = W / round(W / (per * 2.9))
    at = (x + (row % 2) * long / 2) % W
    n = int(round(W / long))
    own = rnd.uniform(-1, 1, (H // per + 1, n))[row, (at / long).astype(int) % n]
    c = rgb(0xa0654f) * (1 + 0.15 * own + 0.07 * noise((H, W), 60, 60, rnd))[..., None]
    c += (own > 0.72)[..., None] * (rgb(0x7f4e42) - rgb(0xa0654f)) * 0.6
    joint = np.maximum(y % per == 0, (at % long) < 1)
    return c + (rgb(0xb79f8a) - c) * (0.45 * joint)[..., None]


def ashlar(H, W, high, rnd):
    y, x = np.mgrid[0:H, 0:W]
    row = y // high
    n = max(2, round(W / (high * 2.1)))
    long = W / n
    at = (x + (row % 2) * long / 2) % W
    own = rnd.uniform(-1, 1, (H // high + 1, n))[row, (at / long).astype(int) % n]
    c = rgb(0xb9ad97) * (1 + 0.09 * own + 0.06 * noise((H, W), 8, 8, rnd) + 0.06 * noise((H, W), 40, 20, rnd))[..., None]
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


def fronts(name, bays, floors, arch, wall="brick", seed=1, W=256, H=256):
    """A tile of wall: `bays` lists 1 ( one window ) or 2 ( a pair ) or 0."""
    rnd = np.random.default_rng(seed)
    c = bricks(H * floors, W * len(bays), 8, rnd, W) if wall == "brick" else ashlar(H * floors, W * len(bays), 32, rnd)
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


def build(name):
    k = Painted()
    wing = (Skin(fronts("qc_wing", (2, 1, 1, 2), 4, False, seed=3), 1), 4, 4, 3.4)
    high = (Skin(fronts("qc_high", (1, 1), 4, False, seed=5), 1), 2, 4, 3.6)
    round_top = (Skin(fronts("qc_round", (1, 1), 1, True, seed=7), 1), 2, 1, 3.6)
    foot = (Skin(fronts("qc_foot", (1, 1), 1, True, "ashlar", seed=9), 1), 2, 1, 3.4)
    white = (Skin(fronts("qc_white", (1, 1), 2, False, "ashlar", seed=11), 1), 2, 2, 3.2)
    stone = Skin(blocks("qc_ashlar", 0xb9ad97, 10, 0.35, 2, 0.26, 512), 5.0)
    green, brown = Skin(copper("qc_patina", 0x64806f, 0x86a08f, 4), 4.6), Skin(copper("qc_copper", 0x5a463e, 0x75584c, 6), 4.6)
    trim, void = mat("qc_dressed", 0xc6bba4, 0.88), mat("qc_void", 0x2a2b2c, 0.9)
    glass, bar = mat("qc_glass", 0x3c4a57, 0.15, 0.1), mat("qc_bar", 0x8d8b80, 0.7)
    iron, moss, lead = mat("qc_iron", 0x3a3533, 0.6, 0.3), mat("qc_moss", 0x557565, 0.7, 0.1), mat("qc_lead", 0x7b7d78, 0.9)
    chim = mat("qc_chimney", 0x94543f, 0.92)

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

    def wall(a, b, eave, shift=0, band=True, kind=None, bays=None):
        """A piece of outside or court wall: stone foot, brick floors, ledge at the eaves."""
        a, b = (a[0], -a[1]), (b[0], -b[1])
        F, long = edge(a, b), math.dist(a, b)
        low = max(ground(*a), ground(*b)) + 0.4
        stone.poly(F(-long / 2, -9, 0), F(long / 2, -9, 0), F(long / 2, low, 0), F(-long / 2, low, 0))
        windows(foot, F, long, low, low + 4.2, 1, bays)
        windows(kind or wing, F, long, low + 4.2, eave, None, bays, shift)
        k.box(trim, (long + 0.2, 0.34, 0.4), (0, low + 4.05, 0.08), F)
        k.box(trim, (long + 0.4, 0.45, 0.8), (0, eave - 0.3, 0.2), F)
        if band and long > 9:
            corbels(F, long, eave - 3.95, step=1.1, tall=0.55)
        return F, long

    def spire(x, y, z, high, big=1.0, m=iron):
        k.turned(m, [(0.42 * big, y - 0.3), (0.22 * big, y + 0.5 * big), (0.42 * big, y + 0.62 * big), (0.12 * big, y + 0.95 * big), (0.09 * big, y + high * 0.6), (0.02, y + high)], 6, at=(x, 0, z))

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

    def round_tower(e, n, r, eave, tip, band=True, skin=None, spike=5.0):
        x, z = e, -n
        low = ground(x, z) + 0.4
        k.turned(stone, [(r + 0.25, -9), (r + 0.25, low), (r, low + 0.2)], 20, at=(x, 0, z))
        drum(foot, x, z, r, low, low + 4.2, 1)
        ledge(x, z, r, low + 4.0)
        top = eave - 3.8 if band else eave
        drum(wing, x, z, r, low + 4.2, top)
        if band:
            for i in range(round(r * 5)):
                t = TAU * i / round(r * 5)
                F = lambda s, y, d=0.0, c=math.cos(t), q=math.sin(t): (x + c * (r + d) - q * s, y, z + q * (r + d) + c * s)
                k.box(trim, (0.36, 0.7, 0.55), (0, top - 0.7, 0.2), F)
            ledge(x, z, r, top, 0.4, 0.55)
            drum(round_top, x, z, r + 0.35, top + 0.3, eave)
        ledge(x, z, r + (0.35 if band else 0), eave - 0.3, 0.4, 0.4)
        cone(skin or green, x, z, r + 0.5, eave, tip, 20, spike)

    def turret(x, z, r, foot_y, eave, tip, skin, spike=3.0, kind=None):
        """A stone turret hung on a corner from a moulded bowl."""
        k.turned(trim, [(0.3, foot_y - r * 1.5), (r * 0.55, foot_y - r * 1.0), (r * 0.62, foot_y - r * 0.85), (r * 0.86, foot_y - r * 0.45), (r * 0.9, foot_y - r * 0.3), (r + 0.18, foot_y - 0.1), (r + 0.18, foot_y + 0.2), (r, foot_y + 0.25)], 14, at=(x, 0, z))
        drum(kind or white, x, z, r, foot_y + 0.2, eave, None, max(4, round(r * TAU / 2.6)), 14)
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
            dark = iron if skin is brown else moss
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

    def small(R, e, s, y, w=1.5, h=1.7, point=2.4, lit=True, tip=True):
        """A copper dormer with a sharp hipped hat."""
        F = R.side(e)
        d = -R.back(e, y) + 0.25
        far = -R.back(e, min(R.y1, y + h)) - 0.2
        skin = R.skin
        dark = iron if skin is brown else moss
        for a in (-1, 1):
            q = [F(s + a * w / 2, y, d), F(s + a * w / 2, y + h, far), F(s + a * w / 2, y + h, d)]
            k.poly(dark, *(q if a < 0 else q[::-1]))
        k.poly(dark, F(s - w / 2, y, d), F(s + w / 2, y, d), F(s + w / 2, y + h, d), F(s - w / 2, y + h, d))
        if lit:
            pane(F, s, y + 0.25, w * 0.56, h - 0.4, d + 0.04)
        o = w / 2 + 0.22
        peak = F(s, y + h + point, d - w * 0.45)
        behind = -R.back(e, min(R.y1, y + h + point * 0.85)) - 0.1
        far2 = F(s, y + h + point * 0.85, behind)
        a, b, c, g = F(s - o, y + h, d + 0.25), F(s + o, y + h, d + 0.25), F(s + o, y + h, far), F(s - o, y + h, far)
        skin.poly(a, b, peak)
        skin.poly(b, c, far2, peak)
        skin.poly(g, a, peak, far2)
        if tip:
            k.pipe(dark, [peak, (peak[0], peak[1] + 0.9, peak[2])], 0.06, 4)

    def gable(R, e, s, w, tall, tier=2, foot_y=None, d=0.35, deep=None, narrow=False):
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
        stone.poly(*[F(s + a, y, d) for a, y in line])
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

    # ---- the walls: each piece of the outside with its own eaves
    eaves = [20, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 20, 20, 20, 20, 20, 21, 18.5, 26, 27, 33, 27, 27, 27, 24, 24, 24, 20, 20]
    outer = OUTER[::-1]
    for i, a in enumerate(outer):
        b = outer[(i + 1) % len(outer)]
        e = eaves[(len(outer) - 2 - i) % len(outer)]
        pale = a == (13.7, -43.7)
        wall(a, b, e, i, band=e >= 24, kind=white if pale else None)
    for c, tops in zip(COURTS, ((10, 18.5, 20, 20, 20, 21, 21, 21), (24, 20, 27, 10, 20, 20, 20))):
        for i, a in enumerate(c):
            wall(c[(i + 1) % len(c)], a, tops[i], i, band=False)

    # ---- flat lids just under the roofs, so that nothing shows through where roofs meet
    lids = [([(-61.3, 8.1), (-22.6, 27.9), (-14.4, 10.6), (-44.7, -5.5), (-38.8, -16.9), (-50.1, -22.5), (-54.1, -15.7), (-52.5, -9.5)], 19.8),
            ([(-22.6, 27.9), (-2.6, 37.2), (5.7, 18.1), (-12.5, 9.2)], 20.8), ([(-2.6, 37.2), (19.4, 46.5), (24.5, 28.2), (18.5, 29.9), (5.4, 24.4)], 20.8),
            ([(19.4, 46.5), (31.6, 44.1), (49.4, 30.2), (57, 18), (37.6, 17.4), (24.5, 28.2)], 20.8), ([(37.6, 17.4), (60.1, 12.7), (59.7, -16), (45.3, -22.4), (37.8, -13.9), (37.9, 8.8)], 19.8),
            ([(27.5, -19.0), (37.8, -13.9), (45.3, -22.4), (41, -29.5), (25.3, -36.2)], 18.3), ([(5.9, -29.4), (24, -18.9), (27.5, -19), (25.3, -36.2), (13.7, -43.7)], 25.8),
            ([(-19.4, -40.6), (5.9, -29.4), (13.7, -43.7), (-13.1, -54.7)], 26.8), ([(-36.1, -48), (-19.4, -40.6), (-13.1, -54.7), (-29.1, -62.8)], 32.8),
            ([(-50.1, -22.5), (-36.1, -48), (-29.1, -62.8), (-62, -80), (-85.4, -30.7), (-54.1, -15.7)], 23.8)]
    lids += [([(-62, -80), (-29.1, -62.8), (-36.1, -48), (-69, -64)], 26.8), ([(5.4, 24.4), (5.7, 18.1), (24, -18.9), (27.5, -19)], 9.8), ([(5.9, -29.4), (5.9, -27.8), (-12.5, 9.2), (-14.4, 10.6)], 9.8)]
    for ring, y in lids:
        k.poly(lead, *[(e, y, -n) for e, n in ring[::-1]])

    # ---- the wing of three tall gables, over the terrace
    S = Roof(-3.5, -42.0, 24.0, 33.0, 15.0, 27.0, 38.5, green, (0.0, 0.7), spikes=3.0)
    for s in (-10.5, -2.0, 6.5):
        gable(S, 1, s, 4.4, 4.4, 1)
    row(S, 1, (-6.2, 2.2, 10.4, 13.4), 27.6, w=1.4)
    row(S, 1, (-12.5, -6.2, 2.2, 9.6), 31.6, w=1.5, h=0.5, point=0.9, lit=False, tip=False)
    row(S, 1, (-9, 0.2, 7.8), 34.6, w=1.4, h=0.45, point=0.8, lit=False, tip=False)
    row(S, -1, np.arange(-13, 14, 4.4), 27.6, w=1.5)
    for s in (-8.0, 5.5):
        p = S.at(s, 0.6, 0)
        chimney(p[0], p[2], 34, 42.5, turn=-math.radians(24))
    # the pavilion of dressed stone beside it, with the steepest roof of all
    P = Roof(-24.6, -51.8, 24.0, 22.0, 18.0, 33.0, 53.0, green, (0.92, 0.92), spikes=5.0)
    for e in (1, -1):
        gable(P, e, 0, 4.2, 4.0, 1)
        row(P, e, (-6.6, 6.6), 33.6, w=1.5)
        row(P, e, (-3.6, 3.6), 38.6, w=1.4)
        row(P, e, (0,), 44.0, w=1.6, h=0.5, point=1.0, lit=False, tip=False)
    for e in (2, -2):
        row(P, e, (-4.2, 0, 4.2), 33.8, w=1.5)
        row(P, e, (0,), 41.0, w=1.5, h=0.5, point=1.0, lit=False, tip=False)
    for a, b in (((-36.1, -48.0), (-29.1, -62.8)), ((-13.1, -54.7), (-19.4, -40.6)), ((-19.4, -40.6), (-36.1, -48.0))):
        F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
        windows(high, F, long, 19.0, 33.0, 4, d=0.03)
    F, long = edge((-29.1, 62.8), (-13.1, 54.7)), math.dist((-29.1, -62.8), (-13.1, -54.7))
    windows(white, F, long * 0.62, 21.75, 29.25, 2, 3, d=0.22)
    windows(foot, F, long * 0.62, 29.25, 33.0, 1, 3, d=0.22)
    for e in (-1, 1):
        k.box(trim, (0.35, 11.4, 0.5), (e * long * 0.31, 21.7, 0.1), F)
    k.box(trim, (long * 0.64, 0.4, 0.7), (0, 21.5, 0.15), F)
    p = P.at(9.6, -5.5, 0)
    k.turned(chim, [(1.45, 36), (1.35, 51.5), (1.6, 51.8), (1.6, 52.4), (1.3, 52.5), (1.3, 53.2), (0.9, 53.2), (0.9, 52)], 10, at=(p[0], 0, p[2]))
    # the wing on up the hill and the corner with its paired points
    U = Roof(-46.0, -63.8, 24.0, 22.0, 16.0, 27.0, 37.5, green, (0.0, 0.0), spikes=0)
    gable(U, 1, 0.5, 3.0, 3.4, 1)
    row(U, 1, (-6.5, -3.4, 4.2, 7.4), 27.6, w=1.4)
    row(U, -1, (-6, -2, 2, 6), 27.6, w=1.4)
    Q = Roof(-60.0, -66.0, 24.0, 17.0, 18.0, 27.0, 44.0, green, (0.8, 0.8), spikes=5.0)
    for e in (1, -1, 2, -2):
        gable(Q, e, 0, 3.4, 3.6, 1)
        row(Q, e, (-5.0, 5.0), 27.6, w=1.4)
        row(Q, e, (-2.6, 2.6), 35.5, w=1.4, h=0.5, point=0.9, lit=False, tip=False)
    for y0, y1, ring in ((23.0, 27.0, [(-49.0, -64.0), (-57.0, -46.5), (-72.0, -54.5)]),):
        for a, b in zip(ring, ring[1:]):
            windows(wing, edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b), y0, y1, 1)
    turret(-62.0, 80.0, 1.9, 17.0, 29.0, 37.0, green)
    turret(-39.2, 69.2, 1.8, 16.0, 29.5, 36.5, green)
    # the west wing, two roofs side by side down to the courtyard gate
    R = Roof(-75.0, -43.0, -64.0, 34.0, 15.0, 24.0, 35.0, green, (0.5, 0.0))
    row(R, 1, np.arange(-14, 12, 4.4), 24.6)
    row(R, -1, np.arange(-12, 14, 4.4), 24.6)
    gable(R, -1, 2.0, 4.2, 4.2, 1)
    R = Roof(-56.5, -35.0, -64.0, 28.0, 17.0, 24.0, 34.5, green, (0.6, 0.3))
    row(R, 1, np.arange(-11, 12, 4.4), 24.6)
    row(R, -1, np.arange(-11, 12, 4.4), 24.6)
    R = Roof(-47.6, -14.0, -64.0, 15.0, 12.5, 20.0, 29.0, green, (0.0, 0.0), spikes=0)
    row(R, 1, (-4, 0, 4), 20.6)
    row(R, -1, (-4, 0, 4), 20.6)
    # ---- the north wings
    R = Roof(-37.3, 9.4, 27.0, 45.0, 17.0, 20.0, 31.5, green, (0.6, 0.0))
    for s in (-14, -3, 8):
        gable(R, -1, s, 4.0, 4.0, 1)
    row(R, -1, (-18.5, -8.5, 2.5, 13.0), 20.6)
    row(R, 1, np.arange(-17, 18, 4.6), 20.6)
    row(R, -1, np.arange(-15, 18, 6.0), 25.5, w=1.5, h=0.5, point=0.9, lit=False, tip=False)
    p = R.at(3, 0, 0)
    chimney(p[0], p[2], 28, 35.0, turn=-math.radians(27))
    R = Roof(-8.0, 23.6, -63.5, 24.0, 18.5, 21.0, 34.5, green, (0.75, 0.0), spikes=3.5)
    gable(R, -2, 0, 5.2, 4.6, 1)
    row(R, -2, (-5.2, 5.2), 21.6)
    row(R, 1, (-6, -1.5, 3), 21.6)
    row(R, -1, (-6, -1.5, 3), 21.6)
    R = Roof(11.5, 34.6, 23.5, 27.0, 15.5, 21.0, 32.0, green, (0.0, 0.0), spikes=0)
    for s in (-7.5, 0.5, 8.5):
        gable(R, -1, s, 3.6, 3.8, 1)
    row(R, -1, (-11, -3.5, 4.5), 21.6)
    row(R, 1, (-9, -4.5, 0, 4.5, 9), 21.6)
    R = Roof(37.8, 31.0, -40.0, 27.0, 16.0, 21.0, 32.5, green, (0.0, 0.0), spikes=0)
    for s in (-5.5, 3.0):
        gable(R, -1, s, 3.8, 3.8, 1)
    row(R, -1, (-9.5, -1.2, 7), 21.6)
    row(R, 1, (-8, -3, 2, 7), 21.6)
    # ---- the river front
    R = Roof(48.8, -1.0, -89.0, 32.0, 21.0, 20.0, 31.5, green, (0.0, 0.8), spikes=3.5)
    for s in (-7.5, 1.5):
        gable(R, -1, s, 4.0, 4.0, 1)
    row(R, -1, (-12, -3, 6, 10.5), 20.6)
    row(R, 1, (-10, -5, 0, 5, 10), 20.6)
    row(R, 2, (-6, 0, 6), 20.6)
    R = Roof(33.5, -25.2, 26.0, 17.0, 16.5, 18.5, 28.0, green, (0.0, 0.3), spikes=2.5)
    for s in (-3.2, 3.6):
        gable(R, 1, s, 3.4, 3.4, 1)
    row(R, 1, (-6.4, 0.2, 7.2), 21.6, w=1.4)
    row(R, -1, (-5, 0, 5), 19.1)
    # the stone front with a turret at each side of it
    R = Roof(16.5, -32.0, 30.0, 15.0, 16.0, 26.0, 35.5, green, (0.0, 0.5), spikes=2.0)
    gable(R, 1, 1.0, 3.8, 3.0, 1)
    for s in (-2.6, 4.4):
        gable(R, 1, s, 2.2, 2.6, 1, narrow=True)
    row(R, 1, (-3.4, 0.0, 3.4), 31.0, w=1.2, h=1.3, point=1.8)
    turret(13.2, 43.4, 2.1, 13.5, 28.5, 35.5, green)
    turret(25.0, 36.0, 1.3, 13.5, 27.0, 32.5, green, 2.0)
    for ring, y0, y1, skin, tip in (((15.5, -34.0, 6.4, 30.0), 24.0, 37.0, moss, 46.0), ((38.6, 14.2, 6.6, 26.0), 18.0, 33.0, green, 42.5)):
        e, n, w, t = ring
        a = math.radians(t)
        q = [(e + (c * math.cos(a) - s * math.sin(a)) * w / 2, n + (c * math.sin(a) + s * math.cos(a)) * w / 2) for c, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for u, v in zip(q, q[1:] + q[:1]):
            F = edge((u[0], -u[1]), (v[0], -v[1]))
            windows(high, F, w, y0, y1, None, 2)
            k.box(trim, (w + 0.5, 0.5, 0.6), (0, y1 - 0.4, 0.1), F)
        T = Roof(e, n, t, w, w, y1, tip, green, (0.9, 0.9), over=0.45, spikes=3.0)
        for e in (1, -1):
            row(T, e, (0,), y1 + 0.8, w=1.2, h=1.0, point=1.4)
    round_tower(42.6, -25.6, 4.5, 23.0, 32.0)
    round_tower(52.9, 22.4, 8.1, 24.0, 40.5, spike=6.0)
    round_tower(25.6, 45.0, 6.2, 23.0, 37.0)
    round_tower(-20.6, 28.4, 2.4, 23.5, 33.0, False)
    round_tower(-4.6, 36.4, 2.4, 23.5, 33.0, False)
    turret(59.0, 16.4, 2.2, 12.0, 22.0, 29.5, green)

    # ---- the tall tower
    q = TOWER[::-1]
    a, b = V(q[0]), V(q[1])
    for i, u in enumerate(q):
        v = q[(i + 1) % 4]
        F, long = edge((u[0], -u[1]), (v[0], -v[1])), math.dist(u, v)
        n = 12 if long > 30 else 5
        windows(high, F, long, 7.4, 48.65, 11, n, i)
        stone.poly(F(-long / 2, -9, 0), F(long / 2, -9, 0), F(long / 2, 7.4, 0), F(-long / 2, 7.4, 0))
        windows(round_top, F, long, 48.65, 52.4, 1, n)
        for d, turn in ((0.4, 1), (-0.3, -1)):
            stone.poly(*[F(s, y, d) for s, y in ((-long / 2 - 0.4, 52.4), (long / 2 + 0.4, 52.4), (long / 2 + 0.4, 55.0), (-long / 2 - 0.4, 55.0))][::turn])
        k.box(trim, (long + 0.3, 0.3, 1.1), (0, 52.2, 0.1), F)
        k.box(trim, (long + 0.3, 0.25, 0.95), (0, 55.0, 0.05), F)
        corbels(F, long - 3.5, 41.4, step=0.9, tall=0.9)
        k.box(trim, (long, 0.26, 0.3), (0, 48.6, 0.05), F)
        # the attic floor behind the parapet
        windows(high, F, long - 2.4, 54.4, 58.2, 1, n, d=-1.2)
        k.box(iron, (long - 1.6, 0.35, 0.7), (0, 58.0, -1.2), F)
    k.poly(lead, *[(e, 54.5, -n) for e, n in TOWER[::-1]])
    for e, n in TOWER:
        o = (V((e, n)) - V((5.8, -4.85)))
        o = o / np.linalg.norm(o) * 0.5
        turret(e - o[0], -(n - o[1]), 2.25, 41.6, 59.0, 69.0, brown, 6.0)
    T = Roof(5.8, -4.85, -63.7, 38.8, 17.8, 58.2, 80.0, brown, (0.98, 0.98), over=0.3, spikes=0)
    for s in (-T.L + T.e0, T.L - T.e1):
        p = T.at(s, 0, 0)
        k.turned(iron, [(1.5, 78.2), (0.75, 80.4), (0.45, 82.3), (0.75, 82.5), (0.34, 83.0), (0.2, 85.0), (0.03, 90.0)], 8, at=(p[0], 0, p[2]))
    for e in (1, -1):
        for s in (-6.4, 0.0, 6.4):
            gable(T, e, s, 3.7, 9.0, 2, 54.9)
        for s in (-13.4, 13.4):
            gable(T, e, s, 2.5, 8.2, 2, 54.9)
        row(T, e, (-10.0, -3.2, 3.2, 10.0, -16.6, 16.6), 58.6, w=1.4, h=1.9)
        row(T, e, (-9.6, -4.4, 4.4, 9.6), 65.6, w=1.35, h=1.6)
        row(T, e, (-7.4, -4.6, 4.6, 7.4), 71.0, w=1.3, h=1.5, point=2.0)
        F, y = T.side(e), 70.6
        d = -T.back(e, y) + 0.35
        k.box(iron, (5.0, 1.9, 0.4), (0, y, d), F)
        for i in range(5):
            pane(F, -1.9 + i * 0.95, y + 0.25, 0.7, 1.35, d + 0.24)
    for e in (2, -2):
        gable(T, e, 0, 3.9, 9.4, 2, 54.9)
        row(T, e, (-5.2, 5.2), 58.6, w=1.5, h=1.9)
        row(T, e, (-3.4, 3.4), 63.4, w=1.4, h=1.7)
        row(T, e, (0,), 70.5, w=1.4, h=1.6)
    p = T.at(-2.5, 0.8, 0)
    chimney(p[0], p[2], 76.5, 83.5, 1.4, 1.7, math.radians(63.7))

    skins = [s[0] for s in (wing, high, round_top, foot, white)] + [stone, green, brown]
    parts = [s.solid("qc-%d" % i) for i, s in enumerate(skins) if s.faces]
    parts.append(k.node("qc-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 6.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    o = build(name)
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (10, 30, 30), 75, [(200, 40), (40, 40)], 1000)
        look("/tmp/sf/prev/" + name + "-b", (-55, 28, 40), 80, [(110, 40), (300, 30), (345, 12)], 1000)
        look("/tmp/sf/prev/" + name + "-t", (6, 58, 5), 60, [(160, 8)], 1000)

"""Lower Lonsdale's old brick blocks, North Vancouver, for City Drive.
  python lonsdaleold.py OUT lonsdale-blocks|lonsdale-corners [preview]
x along compass 123.2, z to the right of that (down the hill to the water), from 49.311745, -123.07881; y 0 is 16 m over the sea. Metres.
Where each stands and how high is off Canada's 1 m lidar; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import bar as block, edge  # noqa: E402
from glasstower import Even, curtain, lid, out, plain, slab  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from sulphur import bar  # noqa: E402

GROUND, OX, OZ = 16.0, -125.0, -150.0                                                        # (the lidar's axes are shipyards.py's: x and z there, less these)
G = lambda h: h - GROUND  # noqa: E731


def bricks(name, colour, mortar=0.84, spread=0.07, seed=17):
    """Brick in courses, each its own shade; 3 m to the tile."""
    rnd = np.random.default_rng(seed)
    N = 768
    y, x = np.mgrid[0:N, 0:N]
    course = y * 40 // N
    along = (x + (course % 2) * 28) % N
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + rnd.normal(0, spread, (40, 14))[course, along * 14 // N])[..., None]
    c = np.where(((y * 40 % N < 90) | (along * 14 % N < 40))[..., None], c * mortar + 0.05, c)
    c *= (1 + 0.05 * noise((N, N), 160, 90, rnd))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.92)


def sashes():
    """Four old sash windows in a strip: glass that mirrors sky at its top, blinds drawn to unlike heights; the frame white, so a trim can tint round it."""
    rnd = np.random.default_rng(3)
    H, W = 256, 512
    c = np.zeros((H, W, 3))
    for i, blind in enumerate((0.0, 0.45, 0.28, 0.72)):
        a = c[:, 128 * i:128 * (i + 1)]
        y, x = np.mgrid[0:H, 0:128]
        g = rgb(0x93a7b0) + (rgb(0x2c363c) - rgb(0x93a7b0)) * np.clip(y / 236, 0, 1)[..., None] ** 0.7
        g = g * (1 + 0.14 * noise((H, 128), 60, 40, rnd))[..., None]
        a[:] = np.where((y < 256 * blind)[..., None], rgb(0xcfccc0) * 0.92, g)
        a[(y < 12) | (x < 5)] *= 0.55
    return picture("lo_sash", np.clip(c, 0, 1), 0.25)


class Block:
    """The pieces every one of these is built from."""

    def __init__(self):
        self.k, self.roll = Kit(), random.Random(21)
        self.m = lambda n, *a: mat("lo_" + n, *a)
        m = self.m
        self.pane, self.shop = Skin(sashes(), 1.0), Skin(curtain("lo_shops", 0x8ea2aa, 0x39454b, 0x39454b, 1, 4, None, 0, 0.012, 0.0, vary=0.16, px=256, wide=128, seed=7), 1.0)
        self.tar, self.dark, self.lead = m("tar", 0x7a7974, 0.95), m("dark", 0x2c3032, 0.8), m("lead", 0x4a4f55, 0.7)
        self.skins = [(self.pane, "pane"), (self.shop, "shop")]

    def skin(self, material, metres, name):
        s = Skin(material, metres)
        self.skins.append((s, name))
        return s

    def even(self, name, tone, rough=0.85):
        for s, t in self.skins:
            if t == name:
                return s
        s = Even(plain("lo_" + name, tone, rough), 4.0)
        self.skins.append((s, name))
        return s

    def wall(self, skin, F, y0, y1, holes=(), s0=None, s1=None, d=0.0):
        """A wall with openings ( s0, s1, foot, head ) cut in it."""
        holes = [q for q in holes if q[3] > y0 and q[2] < y1]
        h = F.long / 2
        s0, s1 = -h if s0 is None else s0, h if s1 is None else s1
        cuts = sorted({s0, s1} | {min(max(v, s0), s1) for q in holes for v in q[:2]})
        for a, b in zip(cuts, cuts[1:]):
            if b - a < 1e-4:
                continue
            y = y0
            for q in sorted((q for q in holes if q[0] < (a + b) / 2 < q[1]), key=lambda q: q[2]):
                if q[2] > y:
                    skin.poly(F(b, y, d), F(a, y, d), F(a, q[2], d), F(b, q[2], d))
                y = q[3]
            if y < y1:
                skin.poly(F(b, y, d), F(a, y, d), F(a, y1, d), F(b, y1, d))

    def light(self, skin, F, hole, trim, deep=0.22, d=0.0, sill=None, bars=1, up=1, which=None, t=0.09, glass=None):
        """What's in an opening: its reveals ( `skin` ), a frame, a mid rail, the glass, a sill."""
        a, b, y0, y1 = hole
        k = self.k
        e = d - deep
        skin.poly(F(a, y0, d), F(a, y0, e), F(a, y1, e), F(a, y1, d))
        skin.poly(F(b, y0, e), F(b, y0, d), F(b, y1, d), F(b, y1, e))
        skin.poly(F(b, y1, d), F(a, y1, d), F(a, y1, e), F(b, y1, e))
        skin.poly(F(a, y0, d), F(b, y0, d), F(b, y0, e), F(a, y0, e))
        q = [F(b, y0, e + 0.02), F(a, y0, e + 0.02), F(a, y1, e + 0.02), F(b, y1, e + 0.02)]
        s = self.shop if glass else self.pane
        i = len(s.pts)
        s.pts += q
        if glass:
            u = self.roll.random()
            w = (b - a) / 6.0
            s.at += [(u + w, 0), (u, 0), (u, 1), (u + w, 1)]
        else:
            u = (which if which is not None else self.roll.choice((0, 0, 0, 1, 2, 3))) / 4
            s.at += [(u + 0.248, 0.02), (u + 0.002, 0.02), (u + 0.002, 0.98), (u + 0.248, 0.98)]
        s.faces.append((i, i + 1, i + 2, i + 3))
        for x in (a + t / 2, b - t / 2):
            k.box(trim, (t, y1 - y0, 0.1), (x, y0, e + 0.07), F)
        for i in range(1, bars):
            k.box(trim, (t * 0.8, y1 - y0 - 0.02, 0.09), (a + (b - a) * i / bars, y0 + 0.01, e + 0.07), F)
        for y in [y0, y1 - t] + [y0 + (y1 - y0) * i / (up + 1) - t / 2 for i in range(1, up + 1)]:
            k.box(trim, (b - a - 0.02, t, 0.08), ((a + b) / 2, y, e + 0.075), F)
        if sill:
            k.box(sill, (b - a + 0.3, 0.14, deep + 0.1), ((a + b) / 2, y0 - 0.14, d - deep / 2 + 0.09), F)

    def cornice(self, m, F, y, steps, ends=0.0, brackets=None):
        """Mouldings one over another: ( high, out ) from y up; brackets ( every, wide, high, out ) under the last."""
        h = F.long / 2 + ends
        for high, reach in steps:
            self.k.box(m, (2 * h + 2 * reach, high, reach + 0.12), (0, y, reach / 2 - 0.06), F)
            y += high
        if brackets:
            every, wide, high, reach = brackets
            n = max(2, round(2 * h / every))
            for i in range(n + 1):
                self.k.box(m, (wide, high, reach), (-h + 2 * h * i / n, y - steps[-1][0] - high, reach / 2), F)
        return y

    def band(self, m, ring, at, profile):
        """A moulding round some of a plan's corners ( `at`, their numbers ), mitred: ( out, up ) from its foot to its top."""
        rows = []
        for d, u in profile:
            o = out(ring, d)
            rows.append([(o[i][0], u, o[i][1]) for i in at])
        self.k.grid(m, rows, angle=20)

    def shopfront(self, skin, F, a, b, foot, top, trim, stall, door=None, transom=0.8, n=3):
        """Big panes on a low panel, a strip of small ones over them, a door let in."""
        k = self.k
        self.light(skin, F, (a, b, foot, top), trim, 0.35, bars=n, up=0, glass=True, t=0.12)
        k.box(trim, (b - a - 0.04, 0.14, 0.12), ((a + b) / 2, top - transom, -0.27), F)
        k.box(stall, (b - a - 0.04, 0.6, 0.14), ((a + b) / 2, foot, -0.26), F)
        if door is not None:
            k.box(self.dark, (1.3, 2.35, 0.06), (door, foot, -0.17), F)
            for x in (-0.6, 0.0, 0.6):
                k.box(trim, (0.12, 2.4, 0.1), (door + x, foot, -0.13), F)
            k.box(trim, (1.3, 0.14, 0.1), (door, foot + 2.35, -0.13), F)

    def flat(self, ring, y, rim=None, m=None):
        """A tarred roof over a plan, a coping round it."""
        s = getattr(self, "tarred", None)
        if s is None:
            s = self.tarred = self.even("tarred", 0x86857f, 0.95)
        lid(s, ring, y)
        if rim:
            for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):                      # (every other one between its neighbours, not through them)
                F = edge(a, b)
                self.k.box(m or self.lead, (F.long + (-0.74 if i % 2 else 0.1), 0.12, 0.42), (0, rim, -0.16), F)
            small = out(ring, -0.3)
            for a, b in zip(small, small[1:] + small[:1]):                                   # the wall's inner face
                s.poly((a[0], y, a[1]), (b[0], y, b[1]), (b[0], rim, b[1]), (a[0], rim, a[1]))

    def back(self, skin, F, y0, y1, rows, trim, every=3.4, w=1.1, h=1.7, skip=0.2, sill=None):
        """A plain side or back wall, sash windows here and there."""
        n = max(1, int((F.long - 1.5) / every))
        holes = [(s - w / 2, s + w / 2, y, y + h) for y in rows for i in range(n) for s in ((i + 0.5) * (F.long - 1.5) / n - (F.long - 1.5) / 2,) if self.roll.random() > skip]
        self.wall(skin, F, y0, y1, holes)
        for q in holes:
            self.light(skin, F, q, trim, 0.16, sill=sill)


def spot(x, z):
    return (x - OX, z - OZ)


def ring_of(x0, x1, z0, z1):
    """( clockwise from above: north side, east, south, west )"""
    return [spot(x0, z0), spot(x1, z0), spot(x1, z1), spot(x0, z1)]


def sides(ring):
    return [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]


def aberdeen(b):
    """Red brick of 1910: banded piers at both ends, a stone frame of five windows by two between them, shops below; two glass floors set back on its roof."""
    m, k = b.m, b.k
    red, stone, trim = b.skin(bricks("lo_red", 0xb4705f, 0.86, 0.05), 3.0, "red"), b.even("dressed", 0xb5a78e), m("teal", 0x35606a, 0.6)
    sill, panel, dark = m("dress", 0xb8aa92, 0.9), m("panel", 0xa99b83, 0.9), m("eave", 0x3e4247, 0.7)
    ring = ring_of(-110, -84, -141, -121)
    north, east, south, west = sides(ring)
    zero, top = G(15.1), G(29.2)
    y = lambda h: zero + h  # noqa: E731
    F, h = west, west.long / 2
    # The front: stone up to the first floor.
    door, left, right = (-0.95, 0.95, -0.6, y(3.7)), (1.7, h - 0.9, y(0.35), y(4.4)), (-h + 0.9, -1.7, y(-0.35), y(4.4))
    b.wall(stone, F, -4.0, y(6.1), [door, left, right])
    b.shopfront(stone, F, *left, trim, trim, 4.6, 1.0, 4)
    b.shopfront(stone, F, *right, trim, trim, -5.2, 1.0, 4)
    b.light(stone, F, door, trim, 0.7, up=1, bars=1, glass=True)
    k.box(b.dark, (1.2, 2.3, 0.1), (0, -0.6, -0.58), F)
    for s in (-1.3, 1.3):                                                                    # the way in between: banded posts, a heavy lintel, a shield
        for i in range(6):
            block(stone, F, s - 0.32, s + 0.32, y(-0.4 + i * 0.68), y(0.2 + i * 0.68), 0, 0.2)
    block(stone, F, -1.8, 1.8, y(3.75), y(4.35), 0, 0.3)
    block(stone, F, -1.95, 1.95, y(4.35), y(4.6), 0, 0.5)
    k.ball(sill, 0.34, F(0, y(5.0), 0.1), (1, 1.15, 1), 10, 7)
    for s in (-0.55, 0.55):
        k.ball(sill, 0.24, F(s, y(4.88), 0.08), (1, 0.8, 1), 8, 5)
    for i in range(4):
        block(stone, F, -h, h, y(4.75 + i * 0.36), y(5.05 + i * 0.36), 0, 0.05)
    block(stone, F, -h - 0.1, h + 0.1, y(6.0), y(6.3), 0, 0.22)
    # Its two floors: the brick, the ends' own windows, the stone frame.
    frame = (-5.2, 5.2, y(6.3), y(12.4))
    ends = [(s - 0.5, s + 0.5, y(q), y(q + 2.05)) for s in (-h + 2.4, h - 2.4) for q in (6.5, 9.75)]
    b.wall(red, F, y(6.1), top, [frame] + ends)
    for q in ends:
        b.light(red, F, q, trim, 0.2, sill=sill)
    for s0, s1 in ((-h, -5.4), (5.4, h)):                                                    # courses standing out in bands
        for i in range(12):
            q = y(6.35 + i * 0.51)
            mid = (s0 + s1) / 2
            for a, c in ((s0, mid - 0.75), (mid + 0.75, s1)):
                block(red, F, a, c, q, q + 0.4, 0, 0.06)
    wide = 10.4 / 5
    holes = [(-5.2 + wide * i + 0.24, -5.2 + wide * (i + 1) - 0.24, y(q), y(q + 2.05)) for i in range(5) for q in (6.5, 9.75)]
    b.wall(stone, F, frame[2], frame[3], holes, -5.2, 5.2, 0.1)
    for q in holes:
        b.light(stone, F, q, trim, 0.26, 0.1)
    for i in range(5):
        k.box(panel, (wide - 0.62, 0.72, 0.05), (-5.2 + wide * (i + 0.5), y(8.75), 0.1), F)
    for i in range(6):
        block(stone, F, -5.2 + wide * i - 0.1, -5.2 + wide * i + 0.1, frame[2], frame[3], 0.1, 0.2)
    block(stone, F, -5.5, 5.5, y(12.2), y(12.55), 0, 0.26)
    block(stone, F, -5.4, 5.4, y(9.5), y(9.68), 0.1, 0.2)
    b.cornice(dark, F, y(13.0), [(0.22, 0.25), (0.2, 0.5), (0.24, 0.85)], 0.0, (0.75, 0.2, 0.22, 0.55))
    block(stone, F, -1.3, 1.3, top - 0.6, top + 0.55, -0.35, 0.12)                           # the stone its date is cut in
    for s in (-7.2, 7.2):
        k.box(sill, (0.4, 0.45, 0.1), (s, top - 0.55, 0.03), F)
    b.wall(red, north, 0, top)
    b.back(red, south, -4.0, top, [y(6.6), y(9.9)], trim, sill=sill)
    b.back(red, east, -4.0, top, [y(2.6), y(6.6), y(9.9)], trim, sill=sill)
    b.flat(ring, G(28.5), top, sill)
    # The glass floors on it, their eaves thin, a rail of glass round each terrace.
    glass = b.skin(curtain("lo_glass", 0xb9ccd0, 0x647a80, 0xe6e9e7, 1, 6, 0xe6e9e7, 0.14, 0.06, 0.16), 1.0, "glass")
    eave = b.even("sail", 0xeeefeb, 0.7)
    rail, thin = m("rail", 0xb9cccd, 0.25), m("thin", 0xe9eae6, 0.7)
    for x0, z0, z1, y0, y1 in ((-107.0, -140, -122.5, G(28.6), G(32.0)), (-103.2, -139, -123.0, G(32.0), G(35.2))):
        r = ring_of(x0, -85, z0, z1)
        for F2 in sides(r):
            i, u = len(glass.pts), F2.long / 8.4
            glass.pts += [F2(F2.long / 2, y0), F2(-F2.long / 2, y0), F2(-F2.long / 2, y1), F2(F2.long / 2, y1)]
            glass.at += [(u, 0), (0, 0), (0, 1), (u, 1)]
            glass.faces.append((i, i + 1, i + 2, i + 3))
        slab(eave, out(r, 0.95), y1 - 0.02, y1 + 0.2, True, False)
        b.flat(out(r, 0.95), y1 + 0.2)
        F3 = edge(spot(x0 - 2.6, z1), spot(x0 - 2.6, z0))
        for f in (1, -1):
            e = 0.02 * f
            q = [F3(F3.long / 2, y0 + 0.15, e), F3(-F3.long / 2, y0 + 0.15, e), F3(-F3.long / 2, y0 + 1.1, e), F3(F3.long / 2, y0 + 1.1, e)]
            k.poly(rail, *(q if f > 0 else q[::-1]))
        k.box(thin, (F3.long, 0.07, 0.09), (0, y0 + 1.1, 0), F3)
    r = ring_of(-94, -87.5, -137, -128)
    for F2 in sides(r):
        b.wall(stone, F2, G(35.0), G(38.2))
    b.flat(r, G(38.2))


def boards(name, colour, seed=4):
    """Painted clapboard, a shadow under every board; 1.6 m to the tile."""
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:256, 0:256]
    c = np.ones((256, 256, 3)) * rgb(colour) * (1 + 0.04 * noise((256, 256), 90, 30, rnd))[..., None]
    c *= np.where(y % 32 < 5, 0.72, 1.0 - 0.05 * (y % 32) / 32)[..., None]
    return picture(name, np.clip(c, 0, 1), 0.85)


def plan(F, *at):
    """Points ( s, d ) of a wall's frame, on the plan."""
    return [(F(s, 0, d)[0], F(s, 0, d)[2]) for s, d in at]


def awning(b, m, F, s0, s1, y1, y0, d, skirt=0.3):
    """Cloth on a slope out from a wall, a strip hanging at its edge; seen from both sides."""
    k = b.k
    for f, e in ((1, 0.0), (-1, -0.03)):
        for q in ([(s0, y1 + e, 0.02), (s1, y1 + e, 0.02), (s1, y0 + e, d + e), (s0, y0 + e, d + e)], [(s0, y0, d + e), (s1, y0, d + e), (s1, y0 - skirt, d + e), (s0, y0 - skirt, d + e)]):
            k.poly(m, *[F(*p) for p in (q if f > 0 else q[::-1])])
        for s, g in ((s0, 1), (s1, -1)):
            q = [F(s + e * g, y1, 0.02), F(s + e * g, y0, d), F(s + e * g, y0 - skirt, d), F(s + e * g, y0 - skirt, 0.02)]
            k.poly(m, *(q if f * g > 0 else q[::-1]))


def oriel(b, skin, F, s, wide, reach, y0, y1, rows, trim, panel=None, corbel=0.7, cap=None, splay=0.75, front=2, bars=1, up=1):
    """A bay window hung on a wall, three-sided: ( foot, head ) rows of sashes, panels between, a corbel under, a cap over."""
    a = plan(F, (s - wide / 2, 0), (s - wide / 2 + splay, reach), (s + wide / 2 - splay, reach), (s + wide / 2, 0))
    for i, (p, q) in enumerate(zip(a, a[1:])):
        G2 = edge(p, q)
        n, h = (front if i == 1 else 1), G2.long / 2
        w = 2 * h / n
        holes = [(-h + w * j + 0.12, -h + w * (j + 1) - 0.12, u, v) for j in range(n) for u, v in rows]
        b.wall(skin, G2, y0, y1, holes)
        for o in holes:
            b.light(skin, G2, o, trim, 0.1, t=0.07, bars=bars, up=up)
        if panel:
            for u, v in zip([y0] + [r[1] for r in rows], [r[0] for r in rows]):
                if v - u > 0.45:
                    for j in range(n):
                        b.k.box(panel, (w - 0.3, v - u - 0.3, 0.05), (-h + w * (j + 0.5), u + 0.15, 0.015), G2)
    foot = plan(F, (s - wide / 2 + 0.5, 0), (s - wide / 2 + splay + 0.1, reach * 0.35), (s + wide / 2 - splay - 0.1, reach * 0.35), (s + wide / 2 - 0.5, 0))
    for i in range(3):
        skin.poly((foot[i + 1][0], y0 - corbel, foot[i + 1][1]), (foot[i][0], y0 - corbel, foot[i][1]), (a[i][0], y0, a[i][1]), (a[i + 1][0], y0, a[i + 1][1]))
    skin.poly(*[(x, y0 - corbel, z) for x, z in foot])
    top = plan(F, (s - wide / 2 - 0.15, 0), (s - wide / 2 + splay - 0.1, reach + 0.18), (s + wide / 2 - splay + 0.1, reach + 0.18), (s + wide / 2 + 0.15, 0))
    slab(cap or skin, top, y1, y1 + 0.24)


def keith(b):
    """Pale stucco over black shops, on the corner of First: its corner rounded, a deep green cornice all along both streets."""
    m, k = b.m, b.k
    wall, green = b.even("stucco", 0xcbd3cb), m("green", 0x6d877b, 0.8)
    black, shopw, white = m("black", 0x24282a, 0.6), b.even("fascia", 0x2f3436, 0.6), m("sashes", 0xdfe3dd, 0.7)
    zero = G(16.6)
    y = lambda h: zero + h  # noqa: E731
    x0, x1, z0, z1, r = -179, -139.4, -153.2, -137, 2.6
    arc = [spot(x1 - r + r * math.sin(a), z0 + r - r * math.cos(a)) for a in (math.radians(90 * i / 4) for i in range(5))]
    ring = [spot(x0, z0)] + arc + [spot(x1, z1), spot(-162, z1), spot(-162, -141), spot(x0, -141)]
    walls = sides(ring)
    top = y(13.2)

    def floors(F, spans):
        holes = [(s - w / 2, s + w / 2, y(q), y(q + 2.1)) for s, w in spans for q in (5.9, 9.5)]
        b.wall(wall, F, y(4.9), top, holes)
        for q in holes:
            b.light(wall, F, q, white if F.long > 3 else green, 0.16, bars=1, sill=green, which=None)

    path = [(ring[0], (0, -1))] + [(q, (math.sin(t), -math.cos(t))) for q, t in zip(arc, (math.radians(22.5 * i) for i in range(5)))] + [(ring[6], (1, 0))]

    def swept(mm, profile):
        """A moulding all along First, round the corner and down Lonsdale: ( out, up ) from its foot to its top."""
        k.grid(mm, [[(q[0] + n[0] * d, y(u), q[1] + n[1] * d) for q, n in path] for d, u in profile][::-1], angle=25)
    swept(green, [(0, 12.2), (0.2, 12.2), (0.2, 12.44), (0.46, 12.44), (0.46, 12.68), (0.8, 12.68), (0.8, 12.9), (0, 12.96)])
    swept(black, [(0, 11.85), (0.07, 11.85), (0.07, 12.19), (0, 12.19)])
    swept(green, [(0, 8.75), (0.12, 8.75), (0.12, 8.93), (0, 8.96)])
    for i, F in enumerate(walls):
        h = F.long / 2
        if i == 0:                                                                           # First Street
            spans = [(-h + v, 1.0) for v in np.linspace(1.6, 2 * h - 1.6, 13)]
            floors(F, spans)
            shops = [(-h + 0.4 + 6.02 * j, -h + 0.4 + 6.02 * j + 5.4) for j in range(6)]
            b.wall(shopw, F, -3.0, y(4.9), [(u, v, y(0.55), y(3.9)) for u, v in shops])
            for j, (u, v) in enumerate(shops):
                b.shopfront(shopw, F, u, v, y(0.55), y(3.9), black, black, (u + v) / 2 if j % 2 else u + 1.2, 0.8, 4)
            for s in (-h * 0.35, h * 0.3):                                                   # its shallow breaks forward
                k.box(green, (0.3, 7.1, 0.12), (s, y(5.0), 0.03), F)
        elif i <= 4:                                                                         # round the corner
            holes = [(-h + 0.06, h - 0.06, y(q), y(q + 2.1)) for q in (5.9, 9.5)] if i in (2, 3) else []
            b.wall(wall, F, y(4.9), top, holes)
            for q in holes:
                b.light(wall, F, q, green, 0.1, t=0.08)
            b.wall(shopw, F, -3.0, y(4.9), [(-h + 0.1, h - 0.1, y(0.3), y(3.9))])
            b.light(shopw, F, (-h + 0.1, h - 0.1, y(0.3), y(3.9)), black, 0.2, glass=True)
        elif i == 5:                                                                         # Lonsdale
            floors(F, [(-h + 2.0, 1.0), (-h + 3.2, 1.0), (-h + 6.0, 1.1), (-h + 8.4, 1.0), (h - 2.7, 1.0), (h - 1.5, 1.0)])
            shops = [(-h + 0.5, -h + 6.2), (-h + 6.7, h - 0.5)]
            b.wall(shopw, F, -4.0, y(4.9), [(u, v, y(-0.5), y(3.9)) for u, v in shops])
            for u, v in shops:
                b.shopfront(shopw, F, u, v, y(-0.5), y(3.9), black, black, (u + v) / 2, 0.8, 4)
                awning(b, m("cloth", 0x33312f, 0.9), F, u, v, y(4.0), y(3.1), 1.3)
            for q in (5.55, 9.15):                                                           # iron landings of the fire escape
                k.box(black, (2.4, 0.07, 0.95), (-h + 7.2, y(q), 0.5), F)
                for j in range(9):
                    k.box(black, (0.04, 0.95, 0.04), (-h + 6.05 + j * 0.29, y(q), 0.95), F)
                k.box(black, (2.4, 0.05, 0.05), (-h + 7.2, y(q + 0.95), 0.95), F)
            k.pipe(black, [F(-h + 6.3, y(5.6), 0.8), F(-h + 8.0, y(9.1), 0.8)], 0.05, 4)
        else:
            b.back(wall, F, -5.0, top, [y(5.9), y(9.5)], white, 3.2, 1.0, 1.9, 0.1)
    b.flat(ring, y(12.2), top, green)


def coronation(b):
    """Tan brick on Esplanade: a bay window at each end of the upper floor, four sashes between, a shopfront in grey-green all along below."""
    m, k = b.m, b.k
    tan, grey, slate = b.skin(bricks("lo_tan", 0xbd935c, 0.8, 0.09, 5), 3.0, "tan"), b.even("taupe", 0x9d978d), m("ink", 0x39434c, 0.7)
    trim, sage, sagew, stone = m("frame", 0x2b3238, 0.6), m("sage", 0x7f938c, 0.75), b.even("sagew", 0x7f938c), m("taupes", 0xa7a196, 0.85)
    ring = ring_of(-173, -158, -44, -23)
    F, east, south, west = sides(ring)
    zero, h = G(9.0), F.long / 2
    y, top = (lambda q: zero + q), zero + 8.5  # noqa: E731
    ones = [(s - 0.47, s + 0.47, y(5.15), y(6.5)) for s in (2.5, 0.85, -0.85, -2.5)]
    b.wall(tan, F, y(4.0), top, ones)
    for q in ones:
        b.light(tan, F, q, trim, 0.14, sill=stone)
        k.box(stone, (1.25, 0.28, 0.12), ((q[0] + q[1]) / 2, y(6.72), 0.02), F)
        k.box(stone, (1.0, 0.2, 0.06), ((q[0] + q[1]) / 2, y(6.52), 0.0), F)
        for v in (-0.2, 0.0, 0.2):                                                           # the small panes in the upper sash
            k.box(trim, (0.03, 0.62, 0.04), ((q[0] + q[1]) / 2 + v, y(5.85), -0.06), F)
        k.box(trim, (0.86, 0.03, 0.04), ((q[0] + q[1]) / 2, y(6.16), -0.06), F)
    for s in (4.95, -4.95):
        oriel(b, grey, F, s, 2.8, 0.7, y(4.45), y(7.3), [(y(5.15), y(6.55))], trim, slate, 0.35, b.even("taupe", 0x9d978d), 0.6, 1)
        k.box(stone, (3.2, 0.3, 0.2), (s, y(7.6), 0.06), F)
    k.box(stone, (2 * 3.4, 0.26, 0.2), (0, y(7.32), 0.06), F)
    k.box(slate, (13.4, 0.3, 0.16), (0, y(7.92), 0.03), F)
    for e in (1, -1):                                                                        # toothed brick at both corners
        for i in range(9):
            block(tan, F, *sorted((e * h, e * (h - (0.55 if i % 2 else 0.35)))), y(4.4 + i * 0.44), y(4.62 + i * 0.44), 0, 0.05)
    # The shopfront.
    shops = [(-3.2, 2.4), (-h + 1.55, -3.4), (2.6, h - 1.6)]
    doors = [(h - 1.35, h - 0.35), (-h + 0.35, -h + 1.35)]
    b.wall(sagew, F, y(-3.0), y(4.05), [(u, v, y(0.05 if n == 2 else 0.75), y(3.4)) for n, (u, v) in enumerate(shops)] + [(u, v, y(0.05), y(3.4)) for u, v in doors])
    for n, (u, v) in enumerate(shops[:2]):
        b.light(sagew, F, (u, v, y(0.75), y(3.4)), trim, 0.16, bars=3, up=0, glass=True)
        k.box(sage, (v - u - 0.06, 0.24, 0.16), ((u + v) / 2, y(2.25), -0.06), F)
        k.box(stone, (v - u - 0.1, 0.5, 0.05), ((u + v) / 2, y(0.15), 0.01), F)
    u, v = shops[2]
    b.light(sagew, F, (u, v, y(0.05), y(3.4)), trim, 1.1, bars=2, up=1, glass=True)
    k.box(b.dark, (1.0, 2.2, 0.06), (v - 0.8, y(0.05), -0.95), F)
    for u, v in doors:
        k.box(slate, (v - u, 2.35, 0.08), ((u + v) / 2, y(0.05), -0.12), F)
        b.light(sagew, F, (u, v, y(2.45), y(3.4)), trim, 0.12, glass=True, up=0)
        b.wall(sagew, F, y(0.05), y(2.45), (), u, v, -0.14)
    for e in (1, -1):
        block(tan, F, *sorted((e * h, e * (h - 0.33))), y(-1.0), y(3.55), 0, 0.12)
        k.box(stone, (0.5, 0.42, 0.32), (e * (h - 0.2), y(3.55), 0.08), F)
    k.box(slate, (2 * h - 0.4, 0.56, 0.14), (0, y(3.5), 0.05), F)
    b.cornice(slate, F, y(4.06), [(0.12, 0.2), (0.14, 0.38)])
    b.wall(tan, east, y(-4.0), y(7.4))
    b.wall(tan, west, y(-4.0), y(7.4))
    b.back(tan, south, y(-4.5), y(7.4), [y(1.4)], trim, sill=stone)
    for F2 in (east, west):                                                                  # the side walls step down with the roof
        b.wall(tan, F2, y(7.4), y(7.75))
    b.flat(ring, y(7.6), None)
    for a, c in ((ring[0], ring[1]),):
        G2 = edge(c, a)
        b.wall(tan, G2, y(7.6), top, (), None, None, -0.35)
    k.box(b.lead, (2 * h + 0.2, 0.12, 0.6), (0, top, -0.13), F)
    for s in (5.9, -6.4):
        k.pipe(b.lead, [F(s, y(7.6), -1.6), F(s, y(9.2), -1.6)], 0.13, 7)
        k.pipe(b.lead, [F(s, y(9.2), -1.6), F(s, y(9.45), -1.6)], 0.26, 7, 0.05)
    k.box(b.lead, (1.4, 0.7, 1.4), (1.0, y(7.6), -9.0), F)


def crown(b):
    """Three storeys on First, tall and deep: three stacks of bay windows between cream brick piers, the sides plain stucco with iron landings."""
    m, k = b.m, b.k
    cream, grey, stone = b.skin(bricks("lo_cream", 0xe6d9c0, 0.88, 0.05, 9), 3.0, "cream"), b.even("bluegrey", 0x9a9ea2), m("creams", 0xcdbfa4, 0.9)
    navy, trim, slate, iron = m("navy", 0x3a4356, 0.9), m("sashes", 0xdfe3dd, 0.7), m("bluegreys", 0x737c87, 0.8), m("black", 0x24282a, 0.6)
    ring = [spot(*p) for p in ((-79, -159), (-64, -159), (-64, -147), (-65.6, -147), (-65.6, -134), (-64, -134), (-64, -121), (-79, -121), (-79, -134), (-77.4, -134), (-77.4, -147), (-79, -147))]
    walls = sides(ring)
    F, h = walls[0], walls[0].long / 2
    zero = G(17.4)
    y, top = (lambda q: zero + q), zero + 13.3  # noqa: E731
    b.wall(cream, F, y(5.0), y(11.7))
    b.wall(grey, F, y(4.2), y(5.0))
    for q in (4.5, 4.78):
        k.box(slate, (2 * h - 0.1, 0.05, 0.08), (0, y(q), 0.03), F)
    b.wall(grey, F, y(11.7), top)
    bays = [(5.1, 2.9, 2), (0.0, 3.7, 3), (-5.1, 2.9, 2)]
    for s, w, n in bays:
        oriel(b, grey, F, s, w, 0.8, y(5.0), y(11.35), [(y(5.7), y(7.75)), (y(9.05), y(11.05))], trim, slate, 0.6, None, 0.65, n - 1)
    for s0, s1 in ((3.5, 2.0), (-2.0, -3.5), (h - 0.05, h - 0.9), (-h + 0.9, -h + 0.05)):         # raised brick: arched panels, a toothed band over them
        s0, s1 = sorted((s0, s1))
        for q0 in (8.3,):
            wide = s1 - s0
            for j in range(3 if wide > 1 else 1):
                w = wide / (3 if wide > 1 else 1)
                mid = s0 + w * (j + 0.5)
                block(cream, F, mid - w * 0.33, mid - w * 0.17, y(q0), y(q0 + 2.2), 0, 0.07)
                block(cream, F, mid + w * 0.17, mid + w * 0.33, y(q0), y(q0 + 2.2), 0, 0.07)
                block(cream, F, mid - w * 0.33, mid + w * 0.33, y(q0 + 2.2), y(q0 + 2.4), 0, 0.07)
        block(cream, F, s0, s1, y(11.0), y(11.15), 0, 0.1)
        for j in range(max(2, int((s1 - s0) / 0.3))):
            n = max(2, int((s1 - s0) / 0.3))
            v = s0 + (s1 - s0) * (j + 0.5) / n
            block(cream, F, v - 0.07, v + 0.07, y(11.15), y(11.55), 0, 0.1)
        block(cream, F, s0, s1, y(11.55), y(11.7), 0, 0.12)
    k.box(b.dark, (2 * h + 0.1, 0.16, 0.5), (0, top, -0.1), F)
    shops = [(1.1, h - 0.5), (-0.7, 0.7), (-h + 0.5, -1.1)]
    b.wall(cream, F, -4.0, y(4.2), [(u, v, y(0.0), y(3.3)) for u, v in shops])
    b.shopfront(cream, F, *shops[0], y(0.0), y(3.3), iron, iron, 2.2, 0.7, 4)
    b.shopfront(cream, F, *shops[2], y(0.0), y(3.3), iron, iron, -h + 1.4, 0.7, 4)
    b.light(cream, F, (*shops[1], y(0.0), y(3.3)), iron, 0.9, glass=True)
    k.box(slate, (2 * h - 0.05, 0.45, 0.16), (0, y(3.85), 0.05), F)
    awning(b, navy, F, 0.9, h - 0.2, y(4.0), y(3.1), 1.3, 0.35)
    awning(b, navy, F, -0.85, 0.85, y(4.0), y(3.15), 1.0, 0.35)
    awning(b, navy, F, -h + 0.2, -0.9, y(4.0), y(3.1), 1.3, 0.35)
    for i, W in enumerate(walls[1:], 1):
        if W.long < 3:
            b.wall(grey, W, -6.0, top - 0.7)
            continue
        b.back(grey, W, -6.0, top - (0 if i in (1, 11) else 0.7), [y(5.5), y(9.0)] + ([y(1.6)] if i == 6 else []), trim, 3.1, 0.95, 1.9, 0.15)
        if i == 11:                                                                          # iron landings down the side
            for q in (5.0, 8.6):
                k.box(iron, (1.9, 0.07, 1.0), (-2.6, y(q), 0.52), W)
                k.box(iron, (1.9, 0.05, 0.05), (-2.6, y(q + 0.95), 1.0), W)
                for j in range(8):
                    k.box(iron, (0.04, 0.95, 0.04), (-3.52 + j * 0.263, y(q), 1.0), W)
                for s in (-3.4, -1.8):
                    k.pipe(iron, [W(s, y(q), 0.95), W(s, y(q - 0.9), 0.05)], 0.035, 4)
            k.pipe(iron, [W(-3.2, y(5.1), 0.75), W(-1.9, y(8.6), 0.75)], 0.05, 4)
    b.flat(ring, top - 0.7)
    for i in (1, 11):                                                                        # the front's parapet goes back along both sides
        a, c = ring[i], ring[(i + 1) % 12]
        b.wall(grey, edge(c, a), top - 0.7, top, d=0.3)
        k.box(b.dark, (walls[i].long, 0.1, 0.42), (0, top, -0.16), walls[i])
    a, c = ring[0], ring[1]
    b.wall(grey, edge(c, a), top - 0.7, top, d=0.3)
    for z in (-151, -138, -127):
        k.box(slate, (1.0, 2.0, 0.7), (spot(-78.3, z)[0], top - 0.8, spot(0, z)[1]))


def bank(b):
    """A bank of 1910: its ground floor of banded stone, the way in across the corner under an arched head; red brick over it. (What's over the trees in its photos is a guess.)"""
    m, k = b.m, b.k
    red, stone, plum = b.skin(bricks("lo_red", 0xb4705f, 0.86, 0.05), 3.0, "red2"), b.even("greystone", 0xb9b3a6), m("plum", 0x4d2732, 0.6)
    dress, base, trim = m("greystones", 0xb3ac9e, 0.9), b.even("basestone", 0x978d80), m("sashes", 0xdfe3dd, 0.7)
    ring = [spot(*p) for p in ((-106.3, -159), (-94, -159), (-94, -141.05), (-110, -141.05), (-110, -155.3))]
    north, east, south, west, nook = sides(ring)
    zero = G(17.3)
    y, top = (lambda q: zero + q), G(32.0)  # noqa: E731

    def low(F, holes, doors=()):
        b.wall(base, F, -4.0, y(1.3), [q for q in doors])
        b.wall(stone, F, y(1.3), y(5.3), list(holes) + list(doors))
        for q in holes:
            b.light(stone, F, q, plum, 0.3, bars=1, up=0, glass=True)
            k.box(plum, (q[1] - q[0] - 0.1, 0.1, 0.1), ((q[0] + q[1]) / 2, q[3] - 0.7, -0.2), F)
            for e in (q[0] - 0.12, q[1] + 0.12):
                block(stone, F, e - 0.12, e + 0.12, q[2] - 0.1, q[3] + 0.15, 0, 0.07)
        edges = sorted([-F.long / 2] + [v for q in list(holes) + list(doors) for v in q[:2]] + [F.long / 2])
        for u, v in zip(edges[::2], edges[1::2]):                                            # its courses, cut deep
            u, v = u + (0.26 if u > -F.long / 2 + 0.01 else 0), v - (0.26 if v < F.long / 2 - 0.01 else 0)
            if v - u > 0.3:
                for i in range(7):
                    block(stone, F, u, v, y(1.52 + i * 0.44), y(1.88 + i * 0.44), 0, 0.09)
        cuts = [-F.long / 2] + [v for q in doors for v in q[:2]] + [F.long / 2]
        for u, v in zip(cuts[::2], cuts[1::2]):
            block(stone, F, u, v, y(1.2), y(1.42), 0, 0.16)

    def high(F, n):
        w = F.long / n
        holes = [(-F.long / 2 + w * (i + 0.5) - 0.6, -F.long / 2 + w * (i + 0.5) + 0.6, y(q), y(q + 2.1)) for i in range(n) for q in (6.4, 9.9)]
        b.wall(red, F, y(5.3), top, holes)
        for q in holes:
            b.light(red, F, q, trim, 0.2, sill=dress)
            block(stone, F, q[0] - 0.2, q[1] + 0.2, q[3], q[3] + 0.38, 0, 0.08)
        many = round(F.long / 0.8)
        for i in range(many):
            k.box(dress, (0.2, 0.24, 0.32), (F.long * ((i + 0.5) / many - 0.5), y(13.1), 0.36), F)
    street = (3, 4, 0, 1)
    for prof in ([(0, 4.68), (0.12, 4.7), (0.12, 4.98), (0.3, 5.02), (0.3, 5.26), (0.16, 5.3), (0.16, 5.5), (0, 5.53)], [(0, 9.0), (0.1, 9.0), (0.1, 9.2), (0, 9.24)],
                 [(0, 12.88), (0.22, 12.9), (0.22, 13.12), (0.5, 13.34), (0.5, 13.5), (0.78, 13.54), (0.78, 13.76), (0, 13.84)]):
        b.band(dress, ring, street, [(d, y(q)) for d, q in prof])
    h = west.long / 2
    low(west, [(s - 1.05, s + 1.05, y(1.75), y(4.2)) for s in (h - 2.1, h - 5.6, h - 9.1)][::-1], [(-h + 0.9, -h + 2.7, y(-0.7), y(4.2))])
    q = (-h + 0.9, -h + 2.7, y(-0.7), y(4.2))
    b.light(stone, west, q, plum, 0.5, bars=2, up=1, glass=True)
    k.box(m("oak", 0x94602f, 0.6), (0.85, 2.4, 0.08), (-h + 1.38, y(-0.7), -0.36), west)
    for i in range(3):
        k.box(dress, (2.2, 0.18, 1.0 - i * 0.3), (-h + 1.8, y(-1.24 + i * 0.18), 0.5 - i * 0.15), west)
    for s in (-h + 0.55, -h + 3.05):                                                         # a torch either side
        k.pipe(b.dark, [west(s, y(1.7), 0.32), west(s, y(2.6), 0.32), west(s, y(2.75), 0.32)], [0.04, 0.12, 0.17], 7)
    low(north, [(s - 1.05, s + 1.05, y(1.75), y(4.2)) for s in (-3.8, 0.0, 3.8)])
    high(west, 5)
    high(north, 4)
    high(nook, 1)
    low(nook, [], [(-0.95, 0.95, y(0.1), y(3.6))])                                           # the corner's way in
    b.light(stone, nook, (-0.95, 0.95, y(0.1), y(3.6)), plum, 0.5, bars=2, up=1, glass=True)
    for s in (-1.35, 1.35):
        k.column(dress, nook, s, 0.45, y(0.1), y(3.7), 0.24, 10)
        k.box(dress, (0.62, 0.9, 0.7), (s, y(-0.8), 0.42), nook)
        k.ball(m("globe", 0xf1ecd9, 0.4), 0.22, nook(s * 1.25, y(3.15), 0.95), (1, 1, 1), 9, 6)
    rows = []
    for d in (0.05, 0.95):
        rows.append([nook(1.85 * math.cos(math.pi * i / 10), y(4.15 + 0.95 * math.sin(math.pi * i / 10)), d) for i in range(11)])
    k.grid(dress, rows, angle=40)
    k.poly(dress, *rows[1][::-1])
    k.box(dress, (3.7, 0.45, 0.92), (0, y(3.7), 0.5), nook)
    b.back(red, east, -4.0, top, [y(1.6), y(6.4), y(9.9)], trim, 3.0, sill=dress)
    b.wall(red, south, -4.0, top)
    b.flat(ring, top - 0.9, top, dress)


def syndicate(b):
    """A clapboard corner shop of 1903 ( since rebuilt ) on Lonsdale and Esplanade, its corner cut off, green awnings; round and behind it the flats built in keeping with it."""
    m, k = b.m, b.k
    board, white, creamw = b.skin(boards("lo_sagesiding", 0xa9b1a0), 1.6, "siding"), m("cream", 0xe4dfcc, 0.8), b.skin(boards("lo_creamsiding", 0xe6e1cf, 5), 1.6, "siding2")
    maroon, cloth, wine = m("maroon", 0x7c4640, 0.7), m("awn", 0x1f6a4c, 0.9), m("wine", 0x6d3a36, 0.6)
    ring = [spot(*p) for p in ((-139.2, -91), (-139.2, -76.6), (-142.9, -72.9), (-153, -72.9), (-153, -77))]
    east, nook, south, west, _ = sides(ring)
    zero = G(9.4)
    y, top = (lambda q: zero + q), zero + 9.5  # noqa: E731
    for F, ones, siding in ((east, [5.2, 1.2, -1.9, -4.5, -5.9], board), (nook, [0.0], creamw), (south, [3.2, 0.4, -2.6], board)):
        h, up = F.long / 2, 0.8 if F is east else 0.0
        holes = [(s - 0.45, s + 0.45, y(5.0), y(6.95)) for s in ones]
        b.wall(siding, F, y(3.9), top, holes)
        for q in holes:
            b.light(siding, F, q, wine, 0.08, t=0.08, sill=white)
            mid = (q[0] + q[1]) / 2
            for e in (-0.53, 0.53):
                k.box(white, (0.15, 2.0, 0.07), (mid + e, y(4.95), 0.02), F)
            k.box(white, (1.3, 0.24, 0.1), (mid, y(6.97), 0.03), F)
            k.box(white, (1.5, 0.09, 0.2), (mid, y(7.21), 0.08), F)
        n = round(2 * h / 0.42)
        for i in range(1, n):
            k.box(white, (0.14, 0.13, 0.2), (-h + 2 * h * i / n, y(7.94), 0.19), F)
        k.box(b.lead, (2 * h, 0.1, 0.34), (0, top, -0.05), F)
        for e in (-1, 1):
            k.box(white, (0.2, 5.4, 0.09), (e * (h - 0.1), y(4.05), 0.03), F)
        n = {id(east): 5, id(south): 3}.get(id(F), 1)
        w = 2 * h / n
        shops = [(-h + w * i + 0.28, -h + w * (i + 1) - 0.28, y(0.7), y(3.35)) for i in range(n)]
        b.wall(creamw, F, y(-2.5), y(3.95), shops)
        for i, (u, v, p, q) in enumerate(shops):
            b.light(creamw, F, (u, v, p, q), wine, 0.14, bars=2, up=0, glass=True)
            k.box(maroon, (v - u + 0.56, 1.9 + up, 0.08), ((u + v) / 2, y(-1.5), 0.02), F)
            k.box(white, (0.22, 3.2, 0.1), (u - 0.28 + (0.1 if i == 0 else 0), y(0.42), 0.03), F)
            awning(b, cloth, F, u - 0.1, v + 0.1, y(3.75), y(2.85), 1.15)
        if F is nook:                                                                        # the way in, a gable over it
            k.box(maroon, (1.15, 2.5, 0.1), (0, y(0.1), 0.03), F)
            k.box(b.dark, (0.75, 1.5, 0.05), (0, y(0.95), 0.08), F)
            for f, d in ((1, 0.0), (-1, -0.3)):
                q = [F(h, top, d), F(-h, top, d), F(-h, top + 0.3, d), F(0, top + 0.85, d), F(h, top + 0.3, d)]
                creamw.poly(*(q if f > 0 else q[::-1]))
            for e in (-1, 1):
                k.pipe(white, [F(e * h, top + 0.3, -0.15), F(0, top + 0.86, -0.15)], 0.13, 4)
    b.band(white, ring, (0, 1, 2, 3), [(0, y(3.95)), (0.12, y(3.95)), (0.12, y(4.25)), (0.24, y(4.29)), (0.24, y(4.45)), (0.36, y(4.48)), (0.36, y(4.57)), (0, y(4.64))])
    b.band(white, ring, (0, 1, 2, 3), [(0, y(7.75)), (0.12, y(7.75)), (0.12, y(8.08)), (0.34, y(8.1)), (0.36, y(8.2)), (0.5, y(8.24)), (0.5, y(8.33)), (0, y(8.38))])
    b.wall(board, west, y(-2.5), top)
    b.flat(ring, y(8.4))
    # The flats: brick to the third floor, a pale top one set under a thin green-grey eave.
    brick, pale, eave, cream = b.skin(bricks("lo_flats", 0xb27a5c, 0.85, 0.06, 31), 3.0, "flats"), b.even("palewall", 0xdcd5c0), b.even("eaves", 0x8fa39a, 0.7), m("cream", 0xe4dfcc, 0.8)

    def front(F, y1, levels, foot=-9.0, shop=None, low=None):
        """Windows in bays between piers, `levels` floors down from the top; shops at the foot."""
        n = max(1, round(F.long / 4.4))
        h, w = F.long / 2, F.long / n
        top_, cut = y1 - 3.15, y1 - 3.15 * levels
        holes = [(-h + w * (i + 0.5) - 1.05, -h + w * (i + 0.5) + 1.05, y1 - 3.15 * j + 0.75, y1 - 3.15 * j + 2.5) for i in range(n) for j in range(1, levels + 1)] if F.long > 3 else []
        base_ = foot if low is None else low
        b.wall(pale, F, max(top_, base_), y1, holes)
        if base_ < top_:
            b.wall(brick, F, base_, top_, [q for q in holes if q[2] > base_] + ([(-h + w * i + 0.45, -h + w * (i + 1) - 0.45, shop, shop + 3.0) for i in range(n)] if shop is not None else []))
            block(pale, F, -h, h, top_ - 0.12, top_ + 0.14, 0, 0.12)
        for q in holes:
            if q[2] > base_:
                b.light(pale if q[2] > top_ else brick, F, q, cream, 0.14, bars=2, up=1, t=0.1, sill=None if q[2] > top_ else cream)
        if shop is not None:
            for i in range(n):
                u, v = -h + w * i + 0.45, -h + w * (i + 1) - 0.45
                b.shopfront(brick, F, u, v, shop, shop + 3.0, b.lead, b.dark, (u + v) / 2 if i % 2 else None, 0.7, 3)
                awning(b, cloth, F, u, v, shop + 3.5, shop + 2.9, 1.0, 0.2)
        for i in range(n + 1):                                                               # piers running up past the eave between bays of it
            s = min(max(-h + w * i, -h + 0.25), h - 0.25)
            block(pale, F, s - 0.24, s + 0.24, max(top_, base_) + 0.2, y1 + 0.5, 0, 0.2)
        for i in range(n):
            block(eave, F, -h + w * i + 0.3, -h + w * (i + 1) - 0.3, y1 - 0.05, y1 + 0.2, 0, 0.75)
    high, low_ = G(26.2), G(23.4)
    A = [spot(*p) for p in ((-177, -129), (-139.4, -129), (-139.4, -105), (-154, -105), (-154, -113), (-165, -113), (-165, -96), (-154, -96), (-154, -86), (-177, -86))]
    D = [spot(*p) for p in ((-154, -105), (-139.4, -105), (-139.4, -91.0), (-152.9, -77), (-177, -77), (-177, -86), (-154, -86))]
    for i, F in enumerate(sides(A)):
        lows = {2: low_ - 0.1, 7: low_ - 0.1, 8: low_ - 0.1}
        front(F, high, 3 if i in (0, 1, 9) else 1 if i in lows else 4, shop=G(13.4) if i == 1 else None, low=lows.get(i))
    for i, F in enumerate(sides(D)):
        if i in (0, 5):
            continue
        front(F, low_, {1: 3, 2: 1, 3: 3, 4: 3, 6: 3}[i], shop=G(9.4) if i == 3 else None, low=G(17.7) if i == 2 else None)
    b.flat(A, high)
    b.flat(D, low_)
    for x, z in ((-171, -120), (-150, -121), (-171, -98)):
        k.box(b.lead, (2.2, 1.5, 1.8), (spot(x, z)[0], high, spot(x, z)[1]))


def cottage(b):
    """A drydock company's little office of the wars, moved up the hill: blue boards, a wide hipped roof, four slim posts before the door; a floor lower at its back."""
    m, k = b.m, b.k
    blue, white, roof, brown = b.skin(boards("lo_bluesiding", 0xc0cfda, 6), 1.6, "siding3"), m("whites", 0xeceeec, 0.75), b.skin(shingles(), 2.4, "shingles"), m("chimney", 0x9a5a45, 0.9)
    ring = ring_of(-24.2, -5.8, -257.2, -247.8)
    F, east, south, west = sides(ring)
    zero = G(28.6)
    y, h = (lambda q: zero + q), F.long / 2  # noqa: E731
    front = [(s - 1.0, s + 1.0, y(0.35), y(2.55)) for s in (3.4, -3.4)]
    door = (-0.55, 0.55, y(0.0), y(2.6))
    b.wall(blue, F, -2.0 + zero, y(3.0), front + [door])
    for q in front:
        b.light(blue, F, q, white, 0.1, bars=3, up=3, t=0.08, which=1)
    b.light(blue, F, door, white, 0.12, up=0)
    k.box(white, (1.0, 0.1, 0.1), (0, y(2.05), -0.03), F)
    for e in (-0.68, 0.68):
        k.box(white, (0.18, 2.75, 0.08), (e, y(0.0), 0.03), F)
    base_ = G(24.0)
    b.back(blue, south, base_, y(3.0), [y(1.05), y(-2.7)], white, 3.4, 1.7, 1.25, 0.12)
    b.back(blue, east, base_, y(3.0), [y(1.05)], white, 3.4, 1.2, 1.25, 0.2)
    b.back(blue, west, base_, y(3.0), [y(1.05)], white, 3.4, 1.2, 1.25, 0.2)
    for W in (F, east, south, west):
        k.box(white, (W.long + 0.1, 0.3, 0.08), (0, y(2.72), 0.02), W)
        for e in (-1, 1):
            k.box(white, (0.12, 2.8, 0.1), (e * (W.long / 2 - 0.05), y(-0.1), 0.02), W)
        k.box(white, (W.long + 1.5, 0.2, 0.14), (0, y(2.95), 0.72), W)                       # gutters
    r = out(ring, 0.72)
    a, c = (r[0][0] + 5.4, (r[0][1] + r[3][1]) / 2), (r[1][0] - 5.4, (r[0][1] + r[3][1]) / 2)
    P = lambda q, up: (q[0], up, q[1])  # noqa: E731
    e0, e1 = y(3.1), y(6.1)
    roof.poly(P(r[1], e0), P(r[0], e0), P(a, e1), P(c, e1))
    roof.poly(P(r[3], e0), P(r[2], e0), P(c, e1), P(a, e1))
    roof.poly(P(r[2], e0), P(r[1], e0), P(c, e1))
    roof.poly(P(r[0], e0), P(r[3], e0), P(a, e1))
    slab(b.even("soffit", 0xe2e4e0), out(ring, 0.7), y(2.98), y(3.08), True, False)
    for u, v in ((a, c), (a, r[0]), (a, r[3]), (c, r[1]), (c, r[2])):
        k.pipe(b.dark, [P(u, e1 + 0.02), P(v, e1 + 0.02 if v is c else e0 + 0.02)], 0.09, 4)
    # Its porch: a shallow bow on four posts, two steps up.
    bow = [(1.9 * math.cos(math.pi * i / 10), 0.65 + 0.85 * math.sin(math.pi * i / 10)) for i in range(11)]
    deck = plan(F, *([(1.9, 0.02)] + bow + [(-1.9, 0.02)]))
    slab(b.even("palewall", 0xdcd5c0), deck, y(-1.0), y(0.0), False)
    slab(b.even("soffit", 0xe2e4e0), out(deck, 0.1), y(2.62), y(3.02))
    for s, d in ((1.6, 0.5), (0.95, 1.2), (-0.95, 1.2), (-1.6, 0.5)):
        k.column(white, F, s, d, y(0.0), y(2.64), 0.12, 9)
    for i in range(3):
        k.box(m("steps", 0x9b978e, 0.95), (2.2, 0.2, 0.34), (0, y(-0.75 + 0.18 * i), 2.2 - 0.3 * i), F)
    k.box(brown, (0.7, 6.4, 0.55), (4.6, y(-1.0), -0.6), south)
    k.box(b.dark, (0.85, 0.12, 0.7), (4.6, y(5.4), -0.6), south)


def shingles():
    rnd = np.random.default_rng(8)
    y, x = np.mgrid[0:384, 0:384]
    row = y // 32
    c = np.ones((384, 384, 3)) * rgb(0x4b4a48) * (1 + rnd.normal(0, 0.13, (12, 12))[row, ((x + row % 2 * 16) % 384) // 32])[..., None]
    c *= np.where((y % 32 < 4) | ((x + row % 2 * 16) % 32 < 2), 0.68, 1.0)[..., None]
    return picture("lo_shingles", np.clip(c, 0, 1), 0.95)


BLOCKS = {"lonsdale-blocks": [aberdeen, bank, crown, cottage], "lonsdale-corners": [keith, coronation, syndicate]}             # east of Lonsdale, west of it


def blocks(name):
    b = Block()
    only = os.environ.get("ONLY")
    for one in BLOCKS[name]:
        if not only or one.__name__ in only.split(","):
            one(b)
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 6.0, 0.55, 10, True)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [blocks(name)])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "18,6,26,120").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((290, 14), (20, 30), (160, 25), (60, 22)), 900)

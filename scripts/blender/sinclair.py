"""Sinclair Centre's old post office for City Drive, Hastings and Granville Streets, Vancouver (1910): a rough granite street floor of arches,
Ionic columns over it, stone dormers on a copper roof, and the clock tower with its green dome on the corner.
  python sinclair.py OUT sinclair-centre [preview]    ( x north-east up Granville, z south-east along Hastings; y 0 the street, 0, 0 the corner of the two )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge  # noqa: E402
from grand import ashlar, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import blur, look, noise, picture, rgb  # noqa: E402

V = np.array
S, W, N, E = (0.0, 0.0), (0.0, -47.6), (35.9, -47.6), (35.9, 0.0)
FOOT, PLINTH, SPRING, ROCK, BELT, COLUMNS, FRIEZE, CORNICE, TOP, ROOF = -3.0, 1.2, 4.9, 7.4, 8.1, 9.3, 17.6, 19.2, 20.0, 24.0
PAVILION, END = 10.4, 6.8
STONE = 0xb4b2aa
CX, CZ = 5.2, -5.2


def rock():
    """Split-faced granite: big blocks that bulge, a tight joint round each."""
    M, rows = 512, 8
    rnd = np.random.default_rng(1910)
    h = np.zeros((M, M))
    own = np.ones((M, M))
    t = M // rows
    for r in range(rows):
        cuts = np.linspace(0, M, 5)[:-1] + (r % 2) * M / 8 + rnd.uniform(-14, 14, 4)
        for i in range(4):
            a, b = int(cuts[i]), int(cuts[(i + 1) % 4]) + (M if i == 3 else 0)
            w = b - a
            y, x = np.mgrid[0:t, 0:w]
            swell = np.minimum(1, np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, t - 1 - y)) / 11.0)
            lump = swell * (0.6 + 0.4 * noise((t, w), 12, 20, rnd) + 0.25 * noise((t, w), 5, 7, rnd))
            at = np.arange(a, b) % M
            h[r * t:(r + 1) * t, at] = lump
            own[r * t:(r + 1) * t, at] = rnd.uniform(0.86, 1.08) * (0.55 + 0.45 * np.minimum(1, swell * 2))
    gy, gx = np.gradient(blur(h, 1))
    c = rgb(0xa09e97) * (own * np.clip(1 - 2.6 * gy - 1.8 * gx, 0.4, 1.55))[..., None]
    return picture("sc_rock", np.clip(c, 0, 1), 0.95)


def sash():
    """Four sashes: two panes in a dark green frame, some with a blind down."""
    H, M = 160, 512
    rnd = np.random.default_rng(91)
    c = np.zeros((H, M, 3))
    y, x = np.mgrid[0:H, 0:128]
    for i in range(4):
        g = rgb(0x7f9694) + (rgb(0x24302f) - rgb(0x7f9694)) * np.clip(y / 155, 0, 1)[..., None] ** 0.6
        g = g * (1 + 0.2 * noise((H, 128), 50, 30, rnd))[..., None]
        if i != 1:
            drop = rnd.integers(30, 84)
            g = np.where((y < drop)[..., None], rgb(0x8fa79c) * (0.85 + 0.1 * (y % 7 < 4))[..., None], g)
        bars = (x < 8) | (x > 119) | (y < 7) | (y > 151) | (np.abs(y - 78) < 4)
        g[bars] = rgb(0x2c3a36)
        g[(y > 6) & (y < 12)] *= 0.6
        c[:, 128 * i:128 * (i + 1)] = g
    return picture("sc_windows", np.clip(c, 0, 1), 0.25)


def shops():
    """Two arched lights at the street, and a door under its fan."""
    H, M = 256, 384
    rnd = np.random.default_rng(3)
    c = np.zeros((H, M, 3))
    y, x = np.mgrid[0:H, 0:128]
    for i in range(3):
        g = rgb(0x9a927f) + (rgb(0x34383a) - rgb(0x9a927f)) * np.clip(y / 250, 0, 1)[..., None]
        for _ in range(5):
            u, v, w = rnd.integers(8, 100), rnd.integers(120, 160), rnd.integers(8, 20)
            g[v:246, u:u + w] = rgb(int(rnd.choice([0x6f8f86, 0x7d4f42, 0xb9a47e, 0x3e4b57, 0x2c2d31])))
        sky = rgb(0x9db0bb) * (0.8 + 0.3 * noise((H, 128), 60, 60, rnd))[..., None]
        g += (sky - g) * 0.3
        bars = (x < 6) | (x > 121) | (np.abs(y - 96) < 4) | (np.abs(x - 64) < 3)
        g[bars] = rgb(0x26322e)
        if i == 2:
            door = y > 99
            g[door] = rgb(0x5f3f28) * 1.0
            pane = door & (y > 112) & (y < 205) & (np.abs(np.abs(x - 64) - 30) < 19)
            g[pane] = rgb(0x8d8468)
            g[door & (np.abs(x - 64) < 2)] *= 0.4
        c[:, 128 * i:128 * (i + 1)] = g
    return picture("sc_shops", np.clip(c, 0, 1), 0.3)


def dial():
    """A clock face: white, a ring of numerals, ten past nine."""
    M = 256
    y, x = np.mgrid[0:M, 0:M] - (M - 1) / 2
    y = -y
    r, a = np.hypot(x, y) / (M / 2), np.arctan2(x, y)
    c = np.ones((M, M, 3)) * rgb(0xe9ece8)
    dark = (r > 0.93) | (np.abs(r - 0.6) < 0.012) | (np.abs(r - 0.88) < 0.012)
    for i in range(12):
        t = i * math.pi / 6
        u, v = x * math.cos(t) - y * math.sin(t), x * math.sin(t) + y * math.cos(t)
        strokes = {0: (-9, -3, 4, 9), 3: (-5, 0, 5), 6: (-8, -2, 5), 9: (-6, 0, 6)}.get(i, (-5, 1, 6) if i % 2 else (-4, 3))
        for q in strokes:
            dark |= (np.abs(u - q) < 1.6) & (v > 82) & (v < 108)
    for t, long, wide in ((9.17 * math.pi / 6, 62, 5), (10 * math.pi / 30, 96, 3.4)):
        u, v = x * math.cos(t) - y * math.sin(t), x * math.sin(t) + y * math.cos(t)
        dark |= (np.abs(u) < wide * (1 - np.clip(v / long, 0, 1) * 0.5)) & (v > -16) & (v < long)
    dark |= r < 0.06
    c[dark] = rgb(0x22262a)
    return picture("sc_dial_lobby", c, 0.4)


def carving():
    """Scrolls and a shield in relief, for the panels and under the big arches."""
    M = 256
    rnd = np.random.default_rng(5)
    y, x = (np.mgrid[0:M, 0:M] - 127.5) / 127.5
    x = np.abs(x)
    h = np.zeros((M, M))
    for cx, cy, r, turns in ((0.55, -0.35, 0.36, 1), (0.62, 0.42, 0.32, -1), (0.18, 0.78, 0.2, 1), (0.25, -0.8, 0.2, -1)):
        d, a = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
        h = np.maximum(h, np.clip(1.15 - d / r, 0, 1) ** 0.4 * (0.55 + 0.45 * np.cos(d / r * 11 + turns * a)))
    shield = (x < 0.26) & (y > -0.5) & (y < 0.5 - x * x * 3)
    h[shield] = 0.9 - 0.25 * (np.abs(y[shield]) < 0.04) - 0.25 * (x[shield] < 0.03)
    h = blur(h, 2)
    gy, gx = np.gradient(h)
    c = rgb(0xa9a79f) * np.clip(0.62 + 0.42 * h - 5 * gy - 2.5 * gx, 0.3, 1.25)[..., None] * (1 + 0.06 * noise((M, M), 20, 20, rnd))[..., None]
    return picture("sc_carving", np.clip(c, 0, 1), 0.9)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(10)
    smooth = ashlar(256, 256, 32, rnd, STONE)
    wall = Skin(picture("sc_wall", np.clip(rgb(STONE) + (smooth - rgb(STONE)) * 0.75, 0, 1), 0.88), 4.4)
    rough, glass, shop, face, rich = Skin(rock(), 4.3), Skin(sash(), 1.0), Skin(shops(), 1.0), Skin(dial(), 1.0), Skin(carving(), 1.0)
    green = Skin(copper("sc_copper", 0x86ab9a, 0xb9cfc0, 7), 5.0)
    top = Skin(picture("sc_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x8b8a86) * (1 + 0.12 * noise((64, 64), 8, 8, rnd))[..., None], 0, 1), 0.95), 12.0)
    stone, trim, dark, verd = mat("sc_stone", 0xbab8b0, 0.85), mat("sc_trim", 0xa6a49c, 0.88), mat("sc_dark", 0x232826, 0.6), mat("sc_green", 0x6f9686, 0.7, 0.1)

    def own(m, q, uv):
        i = len(m.pts)
        m.pts += [tuple(p) for p in q]
        m.at += list(uv)
        m.faces.append(tuple(range(i, i + len(q))))

    def put(m, *q):
        m.poly(*q) if isinstance(m, Skin) else k.poly(m, *q)

    def quad(m, F, a, b, y0, y1, d):
        put(m, F(b, y0, d), F(a, y0, d), F(a, y1, d), F(b, y1, d))

    def bar(m, F, a, b, y0, y1, d0, d1, ends=True):
        """A length of moulding: front, top, underside and ends; past a corner it is cut on the slant, to meet the next wall's."""
        h = F.long / 2
        cut0, cut1 = a < -h - 1e-4, b > h + 1e-4
        ai, bi = -h - d0 if cut0 else a, h + d0 if cut1 else b
        quad(m, F, a, b, y0, y1, d1)
        put(m, F(b, y1, d1), F(a, y1, d1), F(ai, y1, d0), F(bi, y1, d0))
        put(m, F(a, y0, d1), F(b, y0, d1), F(bi, y0, d0), F(ai, y0, d0))
        if ends and not cut0:
            put(m, F(a, y0, d1), F(a, y0, d0), F(a, y1, d0), F(a, y1, d1))
        if ends and not cut1:
            put(m, F(b, y0, d0), F(b, y0, d1), F(b, y1, d1), F(b, y1, d0))

    def light(F, a, b, y0, y1, d):
        t = int(rnd.integers(4))
        own(glass, (F(b, y0, d), F(a, y0, d), F(a, y1, d), F(b, y1, d)), (((t + 1) / 4 - 0.004, 0), (t / 4 + 0.004, 0), (t / 4 + 0.004, 1), ((t + 1) / 4 - 0.004, 1)))

    def holed(m, F, a, b, y0, y1, windows, d, deep=0.38, frame=True):
        """A wall with windows one over another in it."""
        if not windows:
            return quad(m, F, a, b, y0, y1, d)
        l, r = windows[0][:2]
        quad(m, F, a, l, y0, y1, d)
        quad(m, F, r, b, y0, y1, d)
        low = y0
        for _, _, v0, v1 in windows:
            quad(m, F, l, r, low, v0, d)
            low = v1
            light(F, l, r, v0, v1, d - deep)
            for e, turn in ((l, 1), (r, -1)):
                k.poly(trim, *[F(e, v0, d), F(e, v0, d - deep), F(e, v1, d - deep), F(e, v1, d)][::turn])
            k.poly(trim, F(l, v1, d), F(r, v1, d), F(r, v1, d - deep), F(l, v1, d - deep))
            k.poly(stone, F(r, v0, d), F(l, v0, d), F(l, v0, d - deep), F(r, v0, d - deep))
            if frame:
                bar(stone, F, l - 0.22, r + 0.22, v0 - 0.2, v0 - 0.02, d, d + 0.16)
                bar(stone, F, l - 0.16, r + 0.16, v1 + 0.03, v1 + 0.3, d, d + 0.1)
        quad(m, F, l, r, low, y1, d)

    def arch(F, a, b, s, r, door=False, d=0.0):
        """The street floor of one bay: rough granite with a round-headed opening."""
        n = 10
        fan = [(s + r * math.cos(math.pi * i / n), SPRING + r * math.sin(math.pi * i / n)) for i in range(n + 1)]    # ( from s + r over to s - r )
        foot = 0.0 if door else PLINTH + 0.25
        quad(rough, F, a, s - r, 0.0, ROCK, d)
        quad(rough, F, s + r, b, 0.0, ROCK, d)
        for (u0, v0), (u1, v1) in zip(fan, fan[1:]):
            put(rough, F(u0, v0, d), F(u1, v1, d), F(u1, ROCK, d), F(u0, ROCK, d))
            k.poly(stone, F(u1, v1, d), F(u0, v0, d), F(u0, v0, d - 0.55), F(u1, v1, d - 0.55))
        if not door:
            quad(rough, F, s - r, s + r, 0.0, foot, d)
            k.poly(stone, F(s + r, foot, d), F(s - r, foot, d), F(s - r, foot, d - 0.55), F(s + r, foot, d - 0.55))
        for e, turn in ((s - r, 1), (s + r, -1)):
            k.poly(stone, *[F(e, foot, d), F(e, foot, d - 0.55), F(e, SPRING, d - 0.55), F(e, SPRING, d)][::turn])
        # Smooth stones round it, and a keystone.
        big = [(s + (r + 0.34) * math.cos(math.pi * i / n), SPRING + (r + 0.34) * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for p, q, P, Q in zip(fan, fan[1:], big, big[1:]):
            k.poly(stone, F(*p, d + 0.06), F(*P, d + 0.06), F(*Q, d + 0.06), F(*q, d + 0.06))
        for e0, e1 in ((s - r - 0.34, s - r), (s + r, s + r + 0.34)):
            quad(stone, F, e0, e1, foot, SPRING, d + 0.06)
        k.box(stone, (0.5, 1.0, 0.5), (s, SPRING + r - 0.1, d + 0.1), F, 1.25)
        pts = [(s + r, foot)] + fan + [(s - r, foot)]
        t, hi = (2 if door else int(rnd.integers(2))) / 3, SPRING + r
        own(shop, [F(u, v, d - 0.55) for u, v in pts[:1] + pts[-1:] + fan[::-1]], [(t + (u - s + r) / (2 * r) / 3 * 0.99 + 0.001, (v - foot) / (hi - foot)) for u, v in pts[:1] + pts[-1:] + fan[::-1]])

    def capital(F, s, d, r):
        """An Ionic one: a slab, and a scroll at each side of its face."""
        k.box(stone, (r * 2.7, 0.2, r * 2.5), (s, FRIEZE - 0.2, d), F)
        k.box(stone, (r * 2.3, 0.26, r * 2.1), (s, FRIEZE - 0.48, d), F)
        for q in (-1, 1):
            k.pipe(stone, [F(s + q * r * 1.12, FRIEZE - 0.5, d - r), F(s + q * r * 1.12, FRIEZE - 0.5, d + r * 1.12)], 0.25, 8)

    def column(F, s, d=0.32, r=0.43):
        x, _, z = F(s, 0, d)
        k.box(stone, (r * 2.7, 0.28, r * 2.7), (s, COLUMNS, d), F)
        k.turned(stone, [(r * 1.25, COLUMNS + 0.28), (r * 1.25, COLUMNS + 0.42), (r * 1.02, COLUMNS + 0.55), (r, COLUMNS + 2.6), (r * 0.84, FRIEZE - 0.5)], 12, (x, 0, z))
        capital(F, s, d, r * 0.95)

    def pilaster(F, s, d0, d1, w=0.95):
        bar(stone, F, s - w / 2 - 0.1, s + w / 2 + 0.1, COLUMNS, COLUMNS + 0.5, d0, d1 + 0.1)
        bar(wall, F, s - w / 2, s + w / 2, COLUMNS + 0.5, FRIEZE - 0.5, d0, d1)
        capital(F, s, d1 - 0.2, w * 0.45)

    def entablature(F, a, b, d, up=0.0, back=-0.4):
        for y0, y1, e in ((FRIEZE, FRIEZE + 0.5, 0.0), (FRIEZE + 0.5, FRIEZE + 0.62, 0.1), (FRIEZE + 0.62, CORNICE - 0.05, 0.02), (CORNICE + 0.25, CORNICE + 0.5, 0.75), (CORNICE + 0.5, TOP, 0.95)):
            bar(stone, F, a - (d + e if a <= -F.long / 2 + 0.01 else e), b + (d + e if b >= F.long / 2 - 0.01 else e), y0 + up, y1 + up, back - up, d + e)
        bar(trim, F, a - (d + 0.12 if a <= -F.long / 2 + 0.01 else 0.12), b + (d + 0.12 if b >= F.long / 2 - 0.01 else 0.12), CORNICE - 0.05 + up, CORNICE + 0.25 + up, back - up, d + 0.12)
        n = max(2, round((b - a) / 0.5))
        for i in range(n):
            k.box(stone, (0.24, 0.24, 0.26), (a + (i + 0.5) * (b - a) / n, CORNICE - 0.02, d + 0.25), F)

    def dormer(F, s, w=2.3, d=-0.25, high=23.1):
        """A stone window on the roof's edge with a curved head."""
        h = w / 2
        holed(stone, F, s - h, s + h, TOP, high, [(s - 0.62, s + 0.62, TOP + 0.75, high - 0.35)], d, 0.25, False)
        for q in (-1, 1):
            bar(stone, F, s + q * (h - 0.2) - 0.17, s + q * (h - 0.2) + 0.17, TOP, high, d, d + 0.16)
            k.poly(stone, *[F(s + q * h, TOP, d), F(s + q * h, TOP, -3.4), F(s + q * h, high, -3.4), F(s + q * h, high, d)][::-q])
        bar(stone, F, s - h - 0.18, s + h + 0.18, high, high + 0.22, -0.9, d + 0.34)
        n, rise = 6, 0.8
        R = ((h + 0.1) ** 2 + rise ** 2) / (2 * rise)
        t = math.asin((h + 0.1) / R)
        up = [(s + R * math.sin(t - 2 * t * i / n), high + 0.22 + rise - R + R * math.cos(t - 2 * t * i / n)) for i in range(n + 1)]
        k.poly(trim, *[F(u, v, d + 0.05) for u, v in up])
        for (u0, v0), (u1, v1) in zip(up, up[1:]):
            k.poly(stone, F(u0, v0 - 0.02, d + 0.34), F(u0, v0 + 0.2, d + 0.34), F(u1, v1 + 0.2, d + 0.34), F(u1, v1 - 0.02, d + 0.34))
            put(green, F(u0, v0 + 0.2, d + 0.34), F(u0, v0 + 0.2, -3.6), F(u1, v1 + 0.2, -3.6), F(u1, v1 + 0.2, d + 0.34))
            k.poly(stone, F(u1, v1 - 0.02, d + 0.34), F(u1, v1 - 0.02, d + 0.05), F(u0, v0 - 0.02, d + 0.05), F(u0, v0 - 0.02, d + 0.34))
        k.ball(trim, 0.26, F(s, high + 0.55, d + 0.08), (1, 1, 0.6), 8, 5)

    def balusters(F, a, b, y, d, high=0.95):
        bar(stone, F, a, b, y, y + 0.16, d - 0.14, d + 0.14)
        bar(stone, F, a, b, y + high - 0.16, y + high, d - 0.16, d + 0.16)
        n = max(1, round((b - a) / 0.34))
        for i in range(n):
            k.box(stone, (0.15, high - 0.32, 0.15), (a + (i + 0.5) * (b - a) / n, y + 0.16, d), F, 0.7)

    def urn(x, z, y, big=1.0):
        k.turned(stone, [(q * big, y + v * big) for q, v in ((0.5, 0), (0.5, 0.22), (0.24, 0.34), (0.3, 0.5), (0.72, 0.85), (0.8, 1.2), (0.62, 1.3), (0.66, 1.42), (0.2, 1.62), (0.14, 1.9), (0, 2.0))], 10, (x, 0, z))

    def front(a, b, near, n, doors):
        """A street's side: the tower's bay at one end ( near: the sign of s there ), n bays of columns, a smaller bay at the other."""
        F = edge(V(a), V(b))
        h = F.long / 2
        at = lambda u: near * (h - u)  # noqa: E731
        span = lambda u0, u1: sorted((at(u0), at(u1)))  # noqa: E731
        # Foot and belt, all along.
        quad(rough, F, -h, h, FOOT, 0.0, 0.0)
        # The middle.
        u0, u1 = PAVILION, F.long - END
        j = (u1 - u0) / n
        for i in range(n):
            l, r = span(u0 + j * i, u0 + j * (i + 1))
            m = (l + r) / 2
            arch(F, l, r, m, 1.25, i in doors)
            if i not in doors:
                bar(stone, F, m - 1.5, m + 1.5, PLINTH, PLINTH + 0.24, 0, 0.14)
            holed(wall, F, l, r, BELT, FRIEZE, [(m - 0.95, m + 0.95, 10.2, 12.5), (m - 0.95, m + 0.95, 14.0, 16.3)], -0.1)
            quad(trim, F, l + 0.75, r - 0.75, BELT + 0.15, COLUMNS - 0.15, -0.06)
            balusters(F, l + 0.75, r - 0.75, BELT + 0.08, 0.1, 1.05)
            dormer(F, m)
            for e0, e1 in ((l, m - 1.2), (m + 1.2, r)):
                if (e0 == l and i == (0 if near < 0 else n - 1)) or (e1 == r and i == (0 if near > 0 else n - 1)):
                    continue
                balusters(F, e0, e1, TOP, 0.05)
        for i in range(n + 1):
            s = at(u0 + j * i)
            if 0 < i < n:
                bar(wall, F, s - 0.62, s + 0.62, BELT, COLUMNS, -0.1, 0.72)
                column(F, s)
                k.box(stone, (0.6, 1.15, 0.5), (s, TOP, 0.05), F)
        l, r = span(u0, u1)
        entablature(F, l, r, 0.15)
        bar(stone, F, l, r, ROCK, BELT, -0.4, 0.32, False)
        # The far bay: pilasters in pairs, a wide dormer between two piers.
        l, r = span(u1, F.long)
        m = (l + r) / 2
        outer = max if near < 0 else min
        arch(F, l, r, m, 1.25, False, 0.3)
        e = outer(l, r)                          # ( its own return where it stands forward of the middle )
        o = l if e == r else r
        put(rough, *[F(o, FOOT, 0.3), F(o, FOOT, -0.2), F(o, ROCK, -0.2), F(o, ROCK, 0.3)][::1 if o == l else -1])
        put(wall, *[F(o, BELT, 0.3), F(o, BELT, -0.2), F(o, FRIEZE, -0.2), F(o, FRIEZE, 0.3)][::1 if o == l else -1])
        quad(rough, F, l, r, FOOT, 0.0, 0.3)
        for m_, y0, y1 in ((rough, FOOT, ROCK), (wall, BELT, FRIEZE)):
            put(m_, *[F(e, y0, 0.3), F(e, y0, -0.05), F(e, y1, -0.05), F(e, y1, 0.3)][::1 if e == l else -1])
        holed(wall, F, l, r, BELT, FRIEZE, [(m - 0.95, m + 0.95, 10.2, 12.5), (m - 0.95, m + 0.95, 14.0, 16.3)], 0.3)
        for q in (-1, 1):
            for w in (1.75, 2.85):
                bar(wall, F, m + q * w - 0.52, m + q * w + 0.52, BELT, COLUMNS, 0.3, 0.62)
                pilaster(F, m + q * w, 0.3, 0.5, 0.8)
        end = lambda d: (l - d if e == l else l, r + d if e == r else r)  # noqa: E731
        entablature(F, l, r, 0.62, 0.02)
        bar(stone, F, *end(0.6), ROCK, BELT, -0.3, 0.6)
        dormer(F, m, 2.8, 0.1, 23.5)
        for q in (-1, 1):
            k.box(wall_, (1.2, 3.4, 1.5), (m + q * 2.3, TOP, -0.45), F)
            k.box(stone, (1.45, 0.3, 1.75), (m + q * 2.3, TOP + 3.4, -0.45), F)
            k.box(stone, (1.1, 0.35, 1.3), (m + q * 2.3, TOP + 3.7, -0.45), F, 0.3)

        # The tower's bay: a doorway under two storeys, columns in pairs, a great curved head.
        l, r = span(0.0, PAVILION)
        m = (l + r) / 2
        D = 0.45
        arch(F, l, r, m, 1.35, True, D)
        quad(rough, F, l, r, FOOT, 0.0, D)
        k.box(stone, (0.75, 1.3, 0.8), (m, 6.3, D + 0.3), F, 1.2)
        o = l if near > 0 else r
        put(rough, *[F(o, FOOT, D), F(o, FOOT, -0.2), F(o, ROCK, -0.2), F(o, ROCK, D)][::1 if o == l else -1])
        put(wall, *[F(o, BELT, D), F(o, BELT, -0.2), F(o, TOP, -0.2), F(o, TOP, D)][::1 if o == l else -1])
        end = lambda d: (l - d if near < 0 else l, r + d if near > 0 else r)  # noqa: E731
        bar(stone, F, *end(D + 0.35), ROCK, BELT, -0.3, D + 0.35)
        holed(wall, F, l, r, BELT, FRIEZE, [(m - 1.0, m + 1.0, 10.2, 12.5), (m - 1.0, m + 1.0, 14.0, 16.4)], D)
        if near < 0:
            quad(rough, F, l - D, l, FOOT, ROCK, D)
            quad(wall, F, l - D, l, BELT, FRIEZE, D)
        else:
            quad(rough, F, r, r + D, FOOT, ROCK, D)
            quad(wall, F, r, r + D, BELT, FRIEZE, D)
        balusters(F, m - 1.9, m + 1.9, BELT + 0.08, D + 0.25, 1.05)
        for q in (-1, 1):
            bar(wall, F, m + q * 3.55 - 1.5, m + q * 3.55 + 1.5, BELT, COLUMNS, D, D + 1.05)
            column(F, m + q * 2.75, D + 0.5, 0.47)
            pilaster(F, m + q * 4.2, D, D + 0.65, 1.15)
            # Its own block of entablature, standing forward.
            c0, c1 = m + q * 3.55 - 1.5, m + q * 3.55 + 1.5
            for y0, y1, g in ((FRIEZE, FRIEZE + 1.1, 1.0), (FRIEZE + 1.1, FRIEZE + 1.35, 1.12), (FRIEZE + 1.35, FRIEZE + 1.6, 1.35), (FRIEZE + 1.6, FRIEZE + 1.85, 1.5)):
                bar(stone, F, c0 - g + 1.0, c1 + g - 1.0, y0, y1, -0.2, D + g)
            for i in range(6):
                k.box(trim, (0.24, 0.22, 0.2), (c0 + 0.25 + i * 0.5, FRIEZE + 1.12, D + 1.2), F)
        quad(wall, F, m - 2.05, m + 2.05, FRIEZE, FRIEZE + 0.5, D - 0.02)
        half, low, rise, t = 5.1, FRIEZE + 1.85, 3.1, 0.55
        R = (half ** 2 + rise ** 2) / (2 * rise)
        a0, c = math.asin(half / R), low + rise - R
        n_ = 14
        ring = [[(m + (R + g) * math.sin(a0 - 2 * a0 * i / n_), c + (R + g) * math.cos(a0 - 2 * a0 * i / n_)) for i in range(n_ + 1)] for g in (0.0, t, t + 0.22)]
        # ( The hollow under it, carved. )
        back = D - 0.5
        own(wall, [F(m + 2.05, FRIEZE + 0.5, back), F(m - 2.05, FRIEZE + 0.5, back), F(m - 2.05, low, back), F(m + 2.05, low, back)], [(0, 0), (0.9, 0), (0.9, 0.3), (0, 0.3)])
        k.poly(stone, F(m + 2.05, FRIEZE + 0.5, D), F(m - 2.05, FRIEZE + 0.5, D), F(m - 2.05, FRIEZE + 0.5, back), F(m + 2.05, FRIEZE + 0.5, back))
        put(wall, *[F(u, v, back) for u, v in ring[0]])
        own(rich, [F(m + 1.75, FRIEZE + 0.6, back + 0.06), F(m - 1.75, FRIEZE + 0.6, back + 0.06), F(m - 1.75, low + 2.1, back + 0.06), F(m + 1.75, low + 2.1, back + 0.06)], [(1, 0), (0, 0), (0, 1), (1, 1)])
        out = D + 1.35
        for p, q, P, Q in zip(ring[0], ring[0][1:], ring[1], ring[1][1:]):
            k.poly(stone, F(*p, out), F(*P, out), F(*Q, out), F(*q, out))
            k.poly(trim, F(*q, out), F(*q, back), F(*p, back), F(*p, out))
        for P, Q, p, q in zip(ring[2], ring[2][1:], ring[1], ring[1][1:]):
            k.poly(stone, F(*P, out + 0.2), F(*P, -1.2), F(*Q, -1.2), F(*Q, out + 0.2))
            k.poly(stone, F(*p, out + 0.2), F(*P, out + 0.2), F(*Q, out + 0.2), F(*q, out + 0.2))
            k.poly(stone, F(*q, out + 0.2), F(*q, out), F(*p, out), F(*p, out + 0.2))

    wall_ = mat("sc_block", STONE, 0.88)
    front(S, W, -1, 7, (6,))
    front(E, S, 1, 5, ())

    # The two sides away from the streets: plain, with windows.
    for a, b in ((W, N), (N, E)):
        F = edge(V(a), V(b))
        h = F.long / 2
        n = round(F.long / 4.2)
        for i in range(n):
            l, r = -h + F.long * i / n, -h + F.long * (i + 1) / n
            m = (l + r) / 2
            holed(wall, F, l, r, FOOT, TOP, [(m - 0.9, m + 0.9, y, y + 2.2) for y in (2.4, 6.3, 10.2, 14.0)], 0.0, 0.25, False)
        bar(stone, F, -h, h, CORNICE + 0.3, TOP, -0.3, 0.3)

    # The roof: copper up from behind the dormers, flat on top, a raised middle.
    ins = lambda q: [(q, -q), (q, -47.6 + q), (35.9 - q, -47.6 + q), (35.9 - q, -q)]  # noqa: E731
    lo, hi = ins(0.9), ins(3.4)
    for i in range(4):
        a, b, c, d = lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]
        put(green, (b[0], TOP, b[1]), (a[0], TOP, a[1]), (d[0], ROOF, d[1]), (c[0], ROOF, c[1]))
    up = [(x, ROOF, z) for x, z in hi]
    nrm = np.cross(V(up[1]) - V(up[0]), V(up[2]) - V(up[0]))[1]
    top.poly(*(up if nrm > 0 else up[::-1]))
    ring = ins(0.0)
    for i in range(4):
        a, b, c, d = ring[i], ring[(i + 1) % 4], lo[(i + 1) % 4], lo[i]
        k.poly(trim, (b[0], TOP - 0.03, b[1]), (a[0], TOP - 0.03, a[1]), (d[0], TOP - 0.03, d[1]), (c[0], TOP - 0.03, c[1]))
    k.box(wall_, (13, 3.2, 20), (20, ROOF, -27))
    k.box(verd, (13.6, 0.3, 20.6), (20, ROOF + 3.2, -27))
    for x, z in ((8.5, -38), (28.5, -12), (10, -22)):
        k.box(mat("sc_plant", 0x9fa09c, 0.7), (2.6, 1.6, 3.2), (x, ROOF, z))

    # The tower: a square stone foot behind the curved heads, with urns.
    def sides(w):
        for dx, dz in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            mx, mz = CX + dx * w / 2, CZ + dz * w / 2
            tx, tz = -dz, dx                     # ( out is ( tz, -tx ) as edge has it )
            a = (mx - tx * w / 2, mz - tz * w / 2)
            b = (mx + tx * w / 2, mz + tz * w / 2)
            yield edge(V(a), V(b))

    for F in sides(8.9):
        h = F.long / 2
        quad(wall, F, -h, h, CORNICE, 23.6, 0)
        bar(stone, F, -h - 0.2, h + 0.2, 23.6, 24.06, -0.8, 0.2)
    for q in (-1, 1):
        for p in (-1, 1):
            x, z = CX + q * 4.35, CZ + p * 4.35
            k.box(wall_, (1.5, 3.3, 1.5), (x, 20.6, z))
            k.box(stone, (1.75, 0.25, 1.75), (x, 23.9, z))
            urn(x, z, 24.15, 1.05)
    B, P, Q = 24.0, 25.4, 30.2
    for F in sides(7.4):
        h = F.long / 2
        bar(stone, F, -h - 0.35, h + 0.35, B, B + 0.9, -0.5, 0.35)
        bar(stone, F, -h - 0.2, h + 0.2, B + 0.9, P - 0.2, -0.5, 0.2)
        holed(wall, F, -1.55, -0.2, B, Q, [(-1.4, -0.3, P + 0.3, P + 3.2)], -0.3, 0.3, False)
        holed(wall, F, 0.2, 1.55, B, Q, [(0.3, 1.4, P + 0.3, P + 3.2)], -0.3, 0.3, False)
        bar(stone, F, -0.24, 0.24, P, P + 3.4, -0.4, -0.08)
        for q in (-1, 1):
            bar(stone, F, q * 1.44 - 0.1, q * 1.44 + 0.1, P, P + 3.4, -0.4, -0.08)
            e0, e1 = sorted((q * 1.55, q * h))
            quad(wall, F, e0, e1, B, Q, 0.0)
            put(wall, *[F(q * 1.55, B, 0.0), F(q * 1.55, B, -0.3), F(q * 1.55, Q, -0.3), F(q * 1.55, Q, 0.0)][::q])
            c = q * (h + 1.55) / 2
            own(rich, [F(c + 0.72, P + 1.1, 0.05), F(c - 0.72, P + 1.1, 0.05), F(c - 0.72, P + 2.9, 0.05), F(c + 0.72, P + 2.9, 0.05)], [(1, 0), (0, 0), (0, 1), (1, 1)])
        bar(stone, F, -1.54, 1.54, P + 3.4, P + 3.7, -0.4, -0.04, False)
        quad(wall, F, -0.2, 0.2, B, Q, -0.3)
        bar(stone, F, -1.54, 1.54, P - 0.1, P + 0.28, -0.4, 0.05)
        for y0, y1, d in ((Q, Q + 0.35, 0.15), (Q + 0.35, Q + 0.6, 0.35), (Q + 0.6, Q + 0.85, 0.75), (Q + 0.85, Q + 1.1, 0.95)):
            bar(stone, F, -h - d, h + d, y0, y1, -1.2, d)
        for i in range(15):
            k.box(trim, (0.24, 0.24, 0.24), (-h + 0.25 + i * (2 * h - 0.5) / 14, Q + 0.37, 0.45), F)
    # The clocks, each in a round head between corner piers.
    C, mid = Q + 1.1, 34.35
    for F in sides(6.5):
        h = F.long / 2
        r = 1.95
        n = 12
        fan = [(r * math.cos(math.pi * i / n), mid + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
        quad(wall, F, -h, h, C, mid, 0.0)
        put(wall, *[F(u, v, 0.0) for u, v in fan])
        bar(stone, F, -h, h, C, C + 0.5, -0.5, 0.2)
        for p, q in zip(fan, fan[1:]):
            k.poly(stone, F(*p, 0.12), F(*p, -2.4), F(*q, -2.4), F(*q, 0.12))
        for r0, r1, d, m in ((1.56, 1.95, 0.12, stone), (1.42, 1.62, 0.2, trim)):
            a_ = [(r0 * math.cos(math.tau * i / 24), mid + r0 * math.sin(math.tau * i / 24)) for i in range(25)]
            b_ = [(r1 * math.cos(math.tau * i / 24), mid + r1 * math.sin(math.tau * i / 24)) for i in range(25)]
            for p, q, P_, Q_ in zip(a_, a_[1:], b_, b_[1:]):
                k.poly(m, F(*p, d), F(*P_, d), F(*Q_, d), F(*q, d))
                k.poly(m, F(*P_, d), F(*P_, 0), F(*Q_, 0), F(*Q_, d))
        disc = [(math.cos(math.tau * i / 24), math.sin(math.tau * i / 24)) for i in range(24)]
        own(face, [F(u * 1.44, mid + v * 1.44, 0.1) for u, v in disc], [(0.5 + u / 2 * 0.99, 0.5 + v / 2 * 0.99) for u, v in disc])
    for q in (-1, 1):
        for p in (-1, 1):
            x, z = CX + q * 2.85, CZ + p * 2.85
            k.box(wall_, (1.75, 4.1, 1.75), (x, C, z))
            k.box(stone, (2.05, 0.3, 2.05), (x, C, z))
            k.box(stone, (2.1, 0.28, 2.1), (x, C + 4.1, z))
            k.box(stone, (1.7, 0.75, 1.7), (x, C + 4.38, z), None, 0.45)
            k.turned(verd, [(0.3, C + 5.1), (0.34, C + 5.3), (0.14, C + 5.45), (0.3, C + 5.75), (0.26, C + 5.95), (0.05, C + 6.15), (0, C + 6.5)], 8, (x, 0, z))
            for F in sides(9.2 - 1.75):          # ( a carved panel on each pier's two outer faces )
                for s in (-2.85, 2.85):
                    X, _, Z = F(s, 0, 0)
                    if abs(X - x) < 1 and abs(Z - z) < 1:
                        own(rich, [F(s + 0.42, C + 1.9, 0.04), F(s - 0.42, C + 1.9, 0.04), F(s - 0.42, C + 3.5, 0.04), F(s + 0.42, C + 3.5, 0.04)], [(0.8, 0.1), (0.2, 0.1), (0.2, 0.9), (0.8, 0.9)])
    # The dome, its lantern, the ball and the ship on the vane.
    rows = [(3.3, 34.6), (3.36, 35.4), (3.27, 36.4), (3.0, 37.5), (2.55, 38.6), (1.95, 39.6), (1.35, 40.35), (1.0, 40.7)]
    n = 32
    for i, ((r0, y0), (r1, y1)) in enumerate(zip(rows, rows[1:])):
        for j in range(n):
            a, b = math.tau * j / n, math.tau * (j + 1) / n
            own(green, [(CX + r0 * math.cos(b), y0, CZ + r0 * math.sin(b)), (CX + r0 * math.cos(a), y0, CZ + r0 * math.sin(a)), (CX + r1 * math.cos(a), y1, CZ + r1 * math.sin(a)), (CX + r1 * math.cos(b), y1, CZ + r1 * math.sin(b))],
                [((j + 1) / 8, i / 7), (j / 8, i / 7), (j / 8, (i + 1) / 7), ((j + 1) / 8, (i + 1) / 7)])
    at = (CX, 0, CZ)
    k.turned(verd, [(1.1, 40.5), (1.45, 40.6), (1.45, 40.85), (1.2, 41.0), (1.2, 41.45), (1.3, 41.5), (1.3, 41.6), (0, 41.6)], 8, at, turn=math.pi / 8)
    k.turned(dark, [(0.55, 41.5), (0.55, 43.1)], 8, at)
    for i in range(8):
        a = math.tau * (i + 0.5) / 8
        k.pipe(verd, [(CX + math.cos(a) * 1.05, 41.55, CZ + math.sin(a) * 1.05), (CX + math.cos(a) * 1.0, 43.05, CZ + math.sin(a) * 1.0)], 0.16, 5)
    k.turned(verd, [(0, 42.95), (1.15, 42.95), (1.2, 43.15), (1.55, 43.3), (1.55, 43.45), (1.15, 43.6), (0.95, 44.0), (0.5, 44.4), (0.2, 44.6), (0.16, 44.9), (0.34, 45.15), (0.28, 45.4), (0.06, 45.55), (0.05, 48.0), (0, 48.0)], 16, at)
    for a, b in (((-0.55, 46.6), (0.55, 46.6)),):
        k.pipe(dark, [(CX + a[0], a[1], CZ), (CX + b[0], b[1], CZ)], 0.03, 4)
        k.pipe(dark, [(CX, a[1], CZ + a[0]), (CX, b[1], CZ + b[0])], 0.03, 4)
    k.box(dark, (1.0, 0.16, 0.06), (CX, 47.5, CZ), None, 1.2)
    for dx, tall in ((-0.28, 0.6), (0.05, 0.75), (0.34, 0.5)):
        k.box(dark, (0.28, tall, 0.04), (CX + dx, 47.66, CZ), None, 0.5)

    skins = [s.solid("sc" + str(i)) for i, s in enumerate((wall, rough, glass, shop, face, rich, green, top)) if s.pts]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.5, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (10, 20, -14), 62, ((222, 4), (262, 10), (30, 40)), 900)

"""The Golden Temple, Amritsar (Sri Harmandir Sahib), for City Drive: the gilded temple on its marble platform in the pool,
the causeway and its gate, the Akal Takht behind, and the white galleries all round with a clock tower over each way in.
  python goldentemple.py OUT golden-temple [preview]
x runs along the causeway to the temple (heading 124.4 in icon-places.js), z to the right of it, metres. Outlines are
OpenStreetMap's, heights measured from photos looked at only; the gilding, inlay and arcades are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import blur, look, noise, picture, rgb, together  # noqa: E402

V = np.array


def gilding():
    """Beaten gold in panels: a cusped arch with a flower in each, bands of leaves between."""
    N = 768
    rnd = np.random.default_rng(1830)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N * 4, (N - np.arange(N) - 0.5) / N * 2)      # four panels across, two up
    u, v = (x % 1) - 0.5, y % 1
    c = np.ones((N, N, 3)) * rgb(0xcfa658)
    high = np.zeros((N, N))
    r = np.hypot(u * 1.05, (v - 0.48) * 1.0)
    a = np.arctan2(v - 0.48, u)
    high += 0.55 * (np.abs(u) < 0.40) * (v > 0.12) * (v < 0.88)                                    # the panel's field
    high += 0.35 * np.exp(-((r - 0.24 - 0.035 * np.cos(8 * a)) / 0.022) ** 2)
    high += 0.45 * np.clip(np.cos(8 * a), 0, 1) * (r < 0.17) * (r > 0.03)
    high += 0.25 * np.sin(u * 60) * np.sin(v * 60 + 2 * np.sin(u * 30)) * (r > 0.29) * (np.abs(u) < 0.40)
    high += 0.35 * (np.sin(x * TAU * 6) > 0) * ((v < 0.085) + (v > 0.915)) * (v > 0.025) * (v < 0.975)     # leaves in rows
    high = blur(high, 1)
    lit = np.roll(high, 2, 0) - np.roll(high, -2, 0)
    side = np.roll(high, 2, 1) - np.roll(high, -2, 1)
    c *= (1 - 0.42 * lit * 1.1 + 0.20 * side + 0.07 * noise((N, N), 60, 60, rnd))[..., None]
    c += (rgb(0x86602c) - c) * (0.45 * np.clip(0.5 - high, 0, 1) * (np.abs(u) < 0.45))[..., None]
    return picture("gt_gilding", np.clip(c, 0, 1), 0.42, 0.12)


def inlay():
    """White marble in framed panels with coloured stones set in it."""
    N = 512
    rnd = np.random.default_rng(3)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N * 3, (N - np.arange(N) - 0.5) / N * 2)
    u, v = (x % 1) - 0.5, (y % 1) - 0.5
    c = np.ones((N, N, 3)) * rgb(0xe6e2d8)
    edge = np.maximum(np.abs(u), np.abs(v))
    c *= (1 - 0.22 * (np.abs(edge - 0.44) < 0.022) - 0.10 * (edge > 0.47))[..., None]
    r, a = np.hypot(u, v), np.arctan2(v, u)
    leaf = np.abs(r - 0.20 * (1 + 0.5 * np.cos(6 * a))) < 0.02
    c += (rgb(0x7d8b6e) - c) * (0.55 * leaf)[..., None]
    c += (rgb(0xa8604a) - c) * (0.6 * (r < 0.05))[..., None]
    c *= (1 + 0.05 * noise((N, N), 40, 60, rnd))[..., None]
    return picture("gt_inlay", c, 0.5)


def windows():
    """An upper floor of the galleries, one bay to the tile: an arched window with a small one either side, mouldings over."""
    W, H = 384, 512                                                                                # 4.2 m by 5.6 m
    rnd = np.random.default_rng(11)
    x, y = np.meshgrid((np.arange(W) + 0.5) / W * 4.2 - 2.1, (H - np.arange(H) - 0.5) / H * 5.6)
    c = np.ones((H, W, 3)) * rgb(0xeeebe3)

    def arch(cx, w, y0, y1):
        up = y1 - w * 0.55
        top = up + w * 0.55 * np.sqrt(np.clip(1 - (np.abs(x - cx) / w) ** 1.7, 0, 1))
        return (np.abs(x - cx) < w) * (y > y0) * (y < top)
    for cx, w, y0, y1 in ((0, 0.62, 1.1, 3.7), (-1.45, 0.34, 1.3, 3.2), (1.45, 0.34, 1.3, 3.2)):
        around = arch(cx, w + 0.18, y0 - 0.12, y1 + 0.2)
        hole = arch(cx, w, y0, y1)
        c *= (1 - 0.13 * (around & ~hole))[..., None]
        c += (rgb(0x55585a) - c) * (0.9 * hole)[..., None]
        c += (rgb(0x8f938f) - c) * (0.7 * hole * ((np.abs(x - cx) < 0.03) | (np.abs(y - y0 - 1.1) < 0.04)))[..., None]
    for h, t, d in ((0.35, 0.10, 0.20), (4.45, 0.12, 0.26), (4.75, 0.06, 0.16), (5.35, 0.10, 0.22)):
        c *= (1 - d * (np.abs(y - h) < t))[..., None]
    c *= (1 - 0.10 * (np.abs(np.abs(x) - 2.0) < 0.05) + 0.04 * noise((H, W), 70, 50, rnd))[..., None]
    return picture("gt_windows", c, 0.85)


def paving():
    """The walk round the pool: white marble with bands and stars of black and ochre."""
    N = 512
    rnd = np.random.default_rng(8)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N * 4, (np.arange(N) + 0.5) / N * 4)
    own = rnd.uniform(-1, 1, (4, 4))[y.astype(int) % 4, x.astype(int) % 4]
    c = np.ones((N, N, 3)) * rgb(0xdedad0) * (1 + 0.04 * own + 0.04 * noise((N, N), 30, 30, rnd))[..., None]
    u, v = (x % 2) - 1, (y % 2) - 1
    star = np.abs(u) + np.abs(v) < 0.42
    c += (rgb(0x3c3a38) - c) * (0.8 * star)[..., None]
    c += (rgb(0xb98a4a) - c) * (0.8 * (np.abs(u) + np.abs(v) < 0.24))[..., None]
    c *= (1 - 0.22 * np.maximum((x % 1) < 0.02, (y % 1) < 0.02))[..., None]
    return picture("gt_paving", c, 0.55)


def pool():
    N = 256
    rnd = np.random.default_rng(4)
    c = np.ones((N, N, 3)) * rgb(0x4f8580) * (1 + 0.10 * noise((N, N), 9, 26, rnd) + 0.06 * noise((N, N), 60, 60, rnd))[..., None]
    return picture("gt_pool", c, 0.07)


def build(name):
    k = Kit()
    gold_skin, marble_skin, upper, floor, water = Skin(gilding(), 5.6), Skin(inlay(), 4.2), Skin(windows(), 4.2), Skin(paving(), 6.0), Skin(pool(), 24.0)
    gold, white, marble = mat("gt_gold", 0xd2a858, 0.32, 0.12), mat("gt_white", 0xefece4, 0.85), mat("gt_marble", 0xe4e0d6, 0.5)
    shade, frame, cloth = mat("gt_shade", 0x2a2521, 0.95), mat("gt_wood", 0x6a4320, 0.7), mat("gt_awning", 0xd9d5cc, 0.9)
    orange, blue, back = mat("gt_flag", 0xe8761c, 0.8), mat("gt_blue", 0x3f86ad, 0.8), mat("gt_arcade", 0xa9a59b, 0.95)
    clock, hand = mat("gt_clock", 0xf6f4ec, 0.5), mat("gt_hand", 0x222222, 0.6)

    def edge(a, b):
        """A wall's own frame, outside on the left going a to b: s along it from its middle, y, d out of it."""
        a, b = V(a, float), V(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        out = V((-t[1], t[0]))
        mid = (a + b) / 2
        return lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)

    def sheet(skin, F, s0, s1, y0, y1, across, up=1.0, d=0.0, low=0.0):
        """A flat piece wearing `across` tiles of its picture and `up` of its height."""
        i = len(skin.pts)
        skin.pts += [F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d)]
        skin.at += [(0, low), (across, low), (across, low + up), (0, low + up)]
        skin.faces.append((i, i + 1, i + 2, i + 3))

    def lay(skin, ring, y):
        i = len(skin.pts)
        skin.pts += [(x, y, z) for x, z in ring]
        skin.at += [(x / skin.size, z / skin.size) for x, z in ring]
        skin.faces.append(tuple(range(i, i + len(ring))))

    def box(x0, x1, z0, z1):
        return [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]

    def pointed(s, y, w, h, n=8):
        """The top of a cusped arch, right to left, h high over y."""
        return [(s + w * math.cos(math.pi * i / n), y + h * math.sin(math.pi * i / n) ** 0.8) for i in range(n + 1)]

    def onion(m, x, y, z, r, ribs=0, tip=True, squat=1.0, n=None):
        """A dome swelling over its foot, ribbed if it's near enough to see, lotus leaves and a finial on top."""
        if r < (1.2 if m is white else 0.7):                                                                                # a tiny one: a bud and its point
            k.turned(m, [(0.80 * r, y), (r, y + 0.35 * r), (0.80 * r, y + 0.82 * r), (0.16 * r, y + 1.2 * r), (0.15 * r, y + 1.6 * r), (0, y + 2.1 * r)], min(n or 8, 8), at=(x, 0, z), angle=70)
            return
        n = n or (ribs * 4 if ribs else 12)
        prof = [(0.80, 0.0), (0.93, 0.10), (1.0, 0.30), (0.98, 0.52), (0.86, 0.76), (0.63, 0.97), (0.36, 1.10), (0.14, 1.17)]
        rows = []
        for q, h in prof:
            rows.append([(x + r * q * (1 + (0.045 * math.cos(ribs * TAU * i / n) if ribs else 0)) * math.cos(TAU * i / n), y + h * r * squat,
                          z + r * q * (1 + (0.045 * math.cos(ribs * TAU * i / n) if ribs else 0)) * math.sin(TAU * i / n)) for i in range(n)])
        k.grid(m, rows, True, 70)
        t = y + 1.13 * r * squat
        k.turned(m, [(0.36 * r, t - 0.05 * r), (0.42 * r, t + 0.02 * r), (0.16 * r, t + 0.12 * r), (0.09 * r, t + 0.25 * r)], 10, at=(x, 0, z))
        if tip:
            k.turned(m, [(0.07 * r, t + 0.2 * r), (0.17 * r, t + 0.36 * r), (0.05 * r, t + 0.50 * r), (0.10 * r, t + 0.60 * r), (0.025 * r, t + 0.70 * r), (0.02 * r, t + 1.05 * r), (0, t + 1.07 * r)], 6, at=(x, 0, z))

    def kiosk(m, x, y, z, w, posts, high, r, ribs=0, minis=False, n=8):
        """An open pavilion under a dome: n sides, or 4 if minis, which also puts a small dome at each corner."""
        if minis:
            for i in range(posts + 1):
                for j in range(posts + 1):
                    if i in (0, posts) or j in (0, posts):
                        k.box(m, (0.16, high, 0.16), (x - w / 2 + w * i / posts, y, z - w / 2 + w * j / posts))
            for i in range(posts):
                for e in (-1, 1):
                    k.box(m, (w / posts, high * 0.24, 0.12), (x - w / 2 + w * (i + 0.5) / posts, y + high * 0.76, z + e * w / 2))
                    k.box(m, (0.12, high * 0.24, w / posts), (x + e * w / 2, y + high * 0.76, z - w / 2 + w * (i + 0.5) / posts))
            k.box(m, (w * 0.35, high, w * 0.35), (x, y, z))
            k.box(m, (w + 0.75, 0.12, w + 0.75), (x, y + high, z))
            k.box(m, (w + 0.1, 0.42, w + 0.1), (x, y + high + 0.12, z))
            for a in (-1, 1):
                for b in (-1, 1):
                    onion(m, x + a * w * 0.46, y + high + 0.55, z + b * w * 0.46, r * 0.26, n=8)
            onion(m, x, y + high + 0.5, z, r, ribs)
        else:
            for i in range(n):
                a = TAU * (i + 0.5) / n
                k.box(m, (0.17, high, 0.17), (x + math.cos(a) * w / 2, y, z + math.sin(a) * w / 2))
            k.turned(m, [(w * 0.5, y + high * 0.80), (w * 0.53, y + high), (w * 0.72, y + high + 0.03), (w * 0.72, y + high + 0.13), (w * 0.50, y + high + 0.22), (w * 0.44, y + high + 0.4)], n, at=(x, 0, z), turn=TAU / 2 / n, angle=20)
            onion(m, x, y + high + 0.3, z, r, ribs)

    # ---- the ground: the pool, the marble walk round it and its kerb
    WATER, WALK = 0.16, 0.14
    basin = [(77.5, -2.8), (76.1, 73.0), (-74.8, 78.2), (-74.4, 11.8), (-67.0, 11.6), (-66.4, -14.9), (-74.4, -15.5), (-73.1, -73.2), (71.6, -76.6), (71.2, -82.6), (78.9, -82.6)]
    lay(water, basin, WATER)
    inner = [(-82.9, -85.8), (87.8, -91.2), (88.9, 83.2), (-88.4, 92.1)]
    around = [(-73.1, -73.2), (71.6, -76.6), (77.5, 73.0), (-74.8, 78.2)]
    for i in range(4):
        j = (i + 1) % 4
        lay(floor, [inner[i], inner[j], around[j], around[i]], WALK)
    for a, b in zip(basin, basin[1:] + basin[:1]):
        F, long = edge(a, b), math.dist(a, b)
        k.box(marble, (long + 0.4, 0.80, 0.5), (0, -0.5, 0), F)
    lay(floor, box(-119, -74, -16, 13), WALK + 0.02)

    # ---- the platform and the causeway: marble, a blue line at the water, gilt railings
    deck = 0.95
    island = [(-9.6, 10.0), (11.6, 9.4), (18.2, 3.1), (18.0, -4.3), (11.2, -10.8), (-9.0, -10.1)]
    path = [(-67.4, 2.5), (-9.4, 2.4), (-9.6, 10.0), (11.6, 9.4), (18.2, 3.1), (18.0, -4.3), (11.2, -10.8), (-9.0, -10.1), (-9.2, -4.2), (-67.4, -4.3)]
    lay(floor, island, deck)
    lay(floor, [(-67.4, 2.5), (-9.4, 2.4), (-9.2, -4.2), (-67.4, -4.3)], deck)
    for a, b in zip(path, path[1:]):
        F, long = edge(a, b), math.dist(a, b)
        k.poly(marble, F(-long / 2, -0.4), F(long / 2, -0.4), F(long / 2, deck, 0), F(-long / 2, deck, 0))
        k.box(blue, (long + 0.3, 0.28, 0.5), (0, 0.0, 0.05), F)
        k.box(marble, (long + 0.3, 0.16, 0.45), (0, deck - 0.10, -0.05), F)
        n = max(1, round(long / 1.9))
        k.box(marble, (long, 0.5, 0.10), (0, deck, -0.2), F)
        for h in (0.72, 0.95):
            k.box(gold, (long, 0.05, 0.05), (0, deck + h, -0.2), F)
        for i in range(n + 1):
            k.box(marble, (0.2, 0.62, 0.2), (-long / 2 + long * i / n, deck, -0.2), F)
            k.box(gold, (0.07, 0.42, 0.07), (-long / 2 + long * i / n, deck + 0.6, -0.2), F)
    for x in np.linspace(-62, -13, 9):                                                             # lamps along it
        for z in (2.2, -4.0):
            k.box(marble, (0.34, 1.3, 0.34), (x, deck, z))
            k.turned(gold, [(0.12, deck + 1.3), (0.30, deck + 1.5), (0.30, deck + 2.0), (0.36, deck + 2.05), (0.22, deck + 2.3), (0.05, deck + 2.5), (0.02, deck + 2.8)], 8, at=(x, 0, z))
    for e in (-1, 1):                                                                              # and the awning over the people waiting
        z = -0.9 + e * 2.6
        for x in np.linspace(-65, -12, 14):
            k.pipe(gold, [(x, deck, z), (x, deck + 3.3, z)], 0.05, 5)
        k.box(gold, (54, 0.14, 0.12), (-38.5, deck + 3.25, z))
        k.poly(cloth, (-65.5, deck + 3.38, z), (-11.5, deck + 3.38, z), (-11.5, deck + 3.7, -0.9), (-65.5, deck + 3.7, -0.9))
    for x, z in ((-8.6, 9.2), (-8.2, -9.4), (11.0, 8.6), (17.3, 2.7), (17.1, -3.9), (10.8, -9.9), (-14, 2.0), (-14, -3.8)):      # little gilt shrines on pedestals
        k.turned(marble, [(0.85, 0), (0.85, deck + 0.3), (0.62, deck + 0.5), (0.62, deck + 1.0), (0.85, deck + 1.2), (0.85, deck + 1.35)], 8, at=(x, 0, z), angle=25)
        y = deck + 1.35
        k.box(gold, (1.05, 1.4, 1.05), (x, y, z))
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            k.box(shade, (0.06 if dx else 0.5, 0.9, 0.06 if dz else 0.5), (x + dx * 0.52, y + 0.2, z + dz * 0.52))
        k.box(gold, (1.6, 0.10, 1.6), (x, y + 1.4, z))
        onion(gold, x, y + 1.48, z, 0.55, n=10)

    # ---- the temple itself
    X0, X1, Z0, Z1 = -6.2, 9.8, -8.2, 6.0
    body = [(X0, Z1), (X1, Z1), (14.5, 1.0), (14.4, -3.1), (X1, Z0), (X0, Z0)]
    MARBLE, EAVE, TOP = 4.3, 9.2, 11.4

    def window(F, s, y, w, h):
        k.poly(shade, *[F(p, q, 0.05) for p, q in [(s - w / 2, y), (s + w / 2, y), (s + w / 2, y + h), (s - w / 2, y + h)]])
        for e in (-1, 1):
            k.box(gold, (0.15, h + 0.1, 0.18), (s + e * (w / 2 + 0.06), y, 0.08), F)
            k.box(frame, (w * 0.20, h, 0.05), (s + e * w * 0.38, y, 0.08), F)
        k.box(gold, (w + 0.3, 0.14, 0.24), (s, y - 0.12, 0.09), F)
        a, b = pointed(s, y + h + 0.06, w * 0.52, 0.55), pointed(s, y + h + 0.06, w * 0.66, 0.78)       # a blind arch over it
        for i in range(8):
            k.poly(gold, *[F(p, q, 0.16) for p, q in (a[i], b[i], b[i + 1], a[i + 1])])
            k.poly(gold, *[F(p, q, d) for (p, q), d in ((b[i], 0.16), (b[i], 0), (b[i + 1], 0), (b[i + 1], 0.16))])

    def balcony(F, s, y):
        """A gilt oriel with a sloping hood, a bowl of leaves under it."""
        k.box(gold, (1.7, 0.24, 0.62), (s, y - 0.24, 0.25), F)
        k.turned(gold, [(0.05, 0), (0.45, 0.35), (0.62, 0.62)], 8, at=F(s, y - 0.86, 0.1), angle=30)
        window(F, s, y + 0.15, 0.8, 1.35)
        for e in (-1, 1):
            k.box(gold, (0.14, 2.3, 0.14), (s + e * 0.75, y, 0.42), F)
        k.poly(gold, F(s - 1.15, y + 2.35, 0.85), F(s + 1.15, y + 2.35, 0.85), F(s + 0.8, y + 2.75, 0.05), F(s - 0.8, y + 2.75, 0.05))
        k.box(gold, (2.3, 0.10, 0.12), (s, y + 2.28, 0.82), F)

    for n, (a, b) in enumerate(zip(body, body[1:] + body[:1])):
        F, long = edge(a, b), math.dist(a, b)
        half = long / 2
        sheet(marble_skin, F, -half, half, deck, MARBLE, max(1, round(long / 4.2)), 1.0)
        sheet(gold_skin, F, -half, half, MARBLE, EAVE, max(1, round(long / 5.6 * 2)) / 2, 1.0)
        k.box(gold, (long + 0.2, 0.24, 0.3), (0, MARBLE - 0.06, 0), F)
        k.box(gold, (long + 0.15, 0.16, 0.24), (0, EAVE - 0.75, 0), F)
        for e in (-1, 1):
            k.box(gold, (0.34, EAVE - MARBLE, 0.24), (e * (half - 0.16), MARBLE, 0), F)
            k.box(marble, (0.40, MARBLE - deck, 0.22), (e * (half - 0.18), deck, 0), F)
        if long > 9:
            for s in (-1.75, 0, 1.75):
                window(F, s, 5.45, 1.15, 1.55)
            k.box(gold, (6.2, 0.18, 0.4), (0, 5.05, 0.1), F)
            for e in (-1, 1):
                k.box(gold, (0.24, 3.3, 0.22), (e * 3.05, 5.1, 0.05), F)
                balcony(F, e * (half - 2.1), 5.5)
            w, h = (1.35, 1.5) if n % 2 == 1 or n == 5 else (1.2, 1.5)
            k.poly(shade, *[F(s, y, 0.06) for s, y in [(-w, deck), (w, deck)] + pointed(0, deck + 1.55, w, h)])
            a0, b0 = pointed(0, deck + 1.55, w, h), pointed(0, deck + 1.55, w + 0.28, h + 0.28)
            for i in range(8):
                k.poly(gold, *[F(p, q, 0.14) for p, q in (a0[i], b0[i], b0[i + 1], a0[i + 1])])
            for e in (-1, 1):
                k.box(gold, (0.28, 1.55, 0.16), (e * (w + 0.14), deck, 0.08), F)
        else:
            window(F, 0, 5.45, 0.95, 1.5)
            k.box(gold, (1.9, 0.18, 0.4), (0, 5.05, 0.1), F)
        # the wide eave, sloping, on its row of little brackets
        k.poly(gold, F(-half - 1.0, EAVE - 0.10, 1.25), F(half + 1.0, EAVE - 0.10, 1.25), F(half, EAVE + 0.22, 0), F(-half, EAVE + 0.22, 0))
        k.poly(gold, F(half + 1.0, EAVE - 0.20, 1.25), F(-half - 1.0, EAVE - 0.20, 1.25), F(-half, EAVE - 0.08, 0), F(half, EAVE - 0.08, 0))
        k.poly(gold, F(-half - 1.0, EAVE - 0.20, 1.25), F(half + 1.0, EAVE - 0.20, 1.25), F(half + 1.0, EAVE - 0.10, 1.25), F(-half - 1.0, EAVE - 0.10, 1.25))
        for i in range(round(long / 0.8)):
            k.box(gold, (0.12, 0.26, 0.7), (-half + (i + 0.5) * long / round(long / 0.8), EAVE - 0.45, 0.3), F)
        # the parapet: tall panels, then a row of tiny domes
        sheet(gold_skin, F, -half, half, EAVE + 0.2, TOP - 0.55, max(1, round(long / 5.6 * 2)) / 2, 0.5)
        k.poly(gold, F(half, EAVE + 0.2, -0.5), F(-half, EAVE + 0.2, -0.5), F(-half, TOP - 0.55, -0.5), F(half, TOP - 0.55, -0.5))
        k.box(gold, (long + 0.2, 0.16, 0.75), (0, TOP - 0.55, -0.22), F)
        m = round(long / 0.95)
        for i in range(m):
            p = F(-half + (i + 0.5) * long / m, 0, -0.2)
            onion(gold, p[0], TOP - 0.39, p[2], 0.30, n=8)
    k.poly(marble, *[(x, EAVE + 0.6, z) for x, z in body])
    for x, z, big in ((X0 + 1.25, Z0 + 1.25, True), (X0 + 1.25, Z1 - 1.25, True), (X1 - 0.8, Z0 + 1.4, False), (X1 - 0.8, Z1 - 1.4, False)):          # a kiosk at each corner on its own raised piece
        for F, long in ((edge(a, b), math.dist(a, b)) for a, b in zip(box(x - 1.55, x + 1.55, z - 1.55, z + 1.55), box(x - 1.55, x + 1.55, z - 1.55, z + 1.55)[1:] + box(x - 1.55, x + 1.55, z - 1.55, z + 1.55)[:1])):
            sheet(gold_skin, F, -long / 2, long / 2, EAVE + 0.2, TOP + 0.35, 0.5, 0.5, 0.33)
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(gold, (0.42, TOP + 0.15 - EAVE, 0.42), (x + a * 1.42, EAVE + 0.2, z + b * 1.42))
        k.box(gold, (3.9, 0.16, 3.9), (x, TOP + 0.35, z))
        if big:
            kiosk(gold, x, TOP + 0.5, z, 2.5, 4, 1.45, 1.02, 12, True)
        else:
            kiosk(gold, x, TOP + 0.5, z, 2.2, 0, 1.45, 1.12, 12)
    # the great dome, on a square of curved gables with a small dome at each corner
    cx, cz, w = 1.6, -1.1, 3.5
    k.box(gold, (w * 2, 1.4, w * 2), (cx, EAVE + 0.6, cz))
    for a, b in zip(box(cx - w, cx + w, cz - w, cz + w), box(cx - w, cx + w, cz - w, cz + w)[1:] + box(cx - w, cx + w, cz - w, cz + w)[:1]):
        F = edge(a, b)
        bow = [(w * 1.12 * math.cos(math.pi * i / 14), 11.0 + 1.9 * math.sin(math.pi * i / 14)) for i in range(15)]
        k.poly(gold, *[F(s, y, 0.05) for s, y in bow])
        for (s, y), (t, q) in zip(bow, bow[1:]):
            k.poly(gold, F(s, y, 0.65), F(t, q, 0.65), F(t * 0.8, q + 0.25, -1.6), F(s * 0.8, y + 0.25, -1.6))
            k.poly(gold, F(s, y - 0.24, 0.65), F(t, q - 0.24, 0.65), F(t, q, 0.65), F(s, y, 0.65))
        for i in range(1, 14):
            p = F(bow[i][0], 0, 0.45)
            k.ball(gold, 0.16, (p[0], bow[i][1] + 0.10, p[2]), segs=6, rings=4)
        p = F(w, 0, 0)
        k.turned(gold, [(0.42, 11.0), (0.42, 12.0), (0.62, 12.1), (0.40, 12.3)], 8, at=(p[0], 0, p[2]))
        onion(gold, p[0], 12.3, p[2], 0.55, n=12)
    k.turned(gold, [(3.55, 11.6), (3.55, 12.4), (3.75, 12.5), (3.4, 12.75)], 32, at=(cx, 0, cz))
    for i in range(24):                                                                               # leaves standing round its foot
        a = TAU * i / 24
        k.ball(gold, 0.26, (cx + 3.5 * math.cos(a), 12.85, cz + 3.5 * math.sin(a)), segs=6, rings=4)
    onion(gold, cx, 12.55, cz, 3.45, 20, squat=0.82)
    k.pipe(gold, [(cx, 17.0, cz), (cx, 19.0, cz)], 0.05, 5)
    k.pipe(orange, [(X1 + 1.5, TOP - 0.6, Z0 + 3.4), (X1 + 1.5, TOP + 3.2, Z0 + 3.4)], 0.07, 5)
    k.poly(orange, (X1 + 1.5, TOP + 3.2, Z0 + 3.4), (X1 + 1.5, TOP + 1.2, Z0 + 3.4), (X1 + 0.6, TOP + 1.0, Z0 + 3.5))

    # ---- white buildings
    def wall(F, half, y0, floors, high=3.9):
        """Upper floors of painted windows, a bay to about 4.2 m, and a moulding over each."""
        n = max(1, round(half * 2 / 4.2))
        for i in range(floors):
            sheet(upper, F, -half, half, y0 + i * high, y0 + (i + 1) * high, n)
            k.box(white, (half * 2 + 0.3, 0.2, 0.5), (0, y0 + (i + 1) * high - 0.12, 0.1), F)

    def arcade(F, s0, s1, high, deep, bay=4.0):
        """An open walk of cusped arches along the foot of a building."""
        n = max(1, round((s1 - s0) / bay))
        w = (s1 - s0) / n
        for i in range(n):
            s, r, up = s0 + (i + 0.5) * w, w * 0.40, high * 0.52
            top = pointed(s, up, r, high * 0.27, 6)
            for (a, p), (b, q) in zip(top, top[1:]):
                k.poly(white, F(b, q), F(a, p), F(a, high), F(b, high))
                k.poly(white, F(a, p, 0), F(b, q, 0), F(b, q, -0.5), F(a, p, -0.5))
            for e in (-1, 1):
                k.poly(white, F(s + e * r, -0.5), F(s + e * w / 2, -0.5), F(s + e * w / 2, high), F(s + e * r, high))
                k.poly(white, F(s + e * r, -0.5, 0), F(s + e * r, up, 0), F(s + e * r, up, -0.5), F(s + e * r, -0.5, -0.5))
        k.poly(back, F(s0, -0.5, -deep), F(s1, -0.5, -deep), F(s1, high, -deep), F(s0, high, -deep))
        k.poly(back, F(s0, high - 0.02, 0), F(s1, high - 0.02, 0), F(s1, high - 0.02, -deep), F(s0, high - 0.02, -deep))
        k.box(white, (s1 - s0 + 0.3, 0.16, 1.3), ((s0 + s1) / 2, high, 0.45), F)

    LOW, HIGH = 4.4, 12.2
    ways = [((-82.9, -85.8), (87.8, -91.2), (84.2, -108.9), (-101.1, -99.8)), ((87.8, -91.2), (88.9, 83.2), (98.2, 76.3), (99.1, -81.3)),
            ((88.9, 83.2), (-88.4, 92.1), (-104.7, 107.6), (111.6, 99.0)), ((-88.4, 92.1), (-89.5, 13.8), (-103.5, 14.0), (-104.7, 107.6)), ((-83.8, -17.9), (-82.9, -85.8), (-101.1, -99.8), (-102.8, -17.9))]
    for a, b, c, d in ways:
        F, long = edge(a, b), math.dist(a, b)
        if (V(F(0, 0, 1))[[0, 2]] @ V(F(0, 0, 1))[[0, 2]]) > (V(F(0, 0, 0))[[0, 2]] @ V(F(0, 0, 0))[[0, 2]]):     # it faces the pool
            F = edge(b, a)
        arcade(F, -long / 2, long / 2, LOW, 4.5)
        wall(F, long / 2, LOW, 2)
        G, far = edge(d, c), math.dist(c, d)
        if (V(G(0, 0, 1))[[0, 2]] @ V(G(0, 0, 1))[[0, 2]]) < (V(G(0, 0, 0))[[0, 2]] @ V(G(0, 0, 0))[[0, 2]]):
            G = edge(c, d)
        k.poly(white, G(-far / 2, -0.5), G(far / 2, -0.5), G(far / 2, LOW), G(-far / 2, LOW))
        wall(G, far / 2, LOW, 2)
        k.poly(marble, *[(p[0], HIGH - 0.3, p[1]) for p in (a, b, c, d)])
        for q, r in ((b, c), (d, a)):
            E, el = edge(q, r), math.dist(q, r)
            k.poly(white, E(-el / 2, -0.5), E(el / 2, -0.5), E(el / 2, HIGH), E(-el / 2, HIGH))
        for f, l in ((F, long), (G, far)):
            k.box(white, (l, 0.75, 0.25), (0, HIGH, -0.1), f)
        for i in range(max(2, round(long / 28)) + 1):                                                  # small white kiosks along its roof
            p = F(-long / 2 + 2 + (long - 4) * i / max(2, round(long / 28)), 0, -2.2)
            kiosk(white, p[0], HIGH, p[2], 2.0, 0, 1.6, 1.05, 0, n=6)

    def dial(F, y, r):
        for q, m, d in ((r + 0.22, white, 0.10), (r, clock, 0.16)):
            k.poly(m, *[F(q * math.cos(TAU * i / 20), y + q * math.sin(TAU * i / 20), d) for i in range(20)])
        k.box(hand, (0.10, r * 0.8, 0.04), (0, y, 0.2), F)
        k.box(hand, (r * 0.55, 0.12, 0.04), (r * 0.25, y - 0.06, 0.2), F)
        for i in range(12):
            a = TAU * i / 12
            k.box(hand, (0.1, 0.1, 0.03), (r * 0.84 * math.cos(a), y + r * 0.84 * math.sin(a) - 0.05, 0.18), F)

    def gate(x, z, wide, deep, tall):
        """A way in: a white block with a great arch each side, a clock tower with a ribbed dome, domes about it."""
        ring = box(x - wide / 2, x + wide / 2, z - deep / 2, z + deep / 2)
        for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            F, long = edge(a, b), math.dist(a, b)
            k.poly(white, F(-long / 2, -0.5), F(long / 2, -0.5), F(long / 2, 5.4), F(-long / 2, 5.4))
            wall(F, long / 2, 5.4, 2, 4.2)
            if i % 2 == 0:
                for s, w, h in ((0, 2.3, 4.2), (-wide * 0.36, 1.1, 2.6), (wide * 0.36, 1.1, 2.6)):
                    k.poly(shade, *[F(p, q, 0.05) for p, q in [(s - w, -0.3), (s + w, -0.3)] + pointed(s, h * 0.6, w, h * 0.5)])
                    a0, b0 = pointed(s, h * 0.6, w, h * 0.5), pointed(s, h * 0.6, w + 0.35, h * 0.5 + 0.35)
                    for j in range(8):
                        k.poly(marble, *[F(p, q, 0.12) for p, q in (a0[j], b0[j], b0[j + 1], a0[j + 1])])
        top = 13.8
        k.poly(marble, *[(p, top - 0.02, q) for p, q in ring])
        k.box(white, (wide + 0.5, 0.5, deep + 0.5), (x, top, z))
        for a in (-1, 1):
            for b in (-1, 1):
                kiosk(white, x + a * wide * 0.36, top + 0.5, z + b * deep * 0.30, 3.6, 0, 2.0, 1.95, 12, n=8)
        s = 6.6
        y0, y1 = top, tall - 1.0
        ring = box(x - s / 2, x + s / 2, z - s / 2, z + s / 2)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            k.poly(white, F(-s / 2, y0), F(s / 2, y0), F(s / 2, y1), F(-s / 2, y1))
            for t in (-1.7, 0, 1.7):
                k.poly(shade, *[F(p, q, 0.05) for p, q in [(t - 0.5, y0 + 2.0), (t + 0.5, y0 + 2.0)] + pointed(t, y0 + 3.6, 0.5, 0.6, 6)])
            k.box(white, (s + 0.4, 0.3, 0.5), (0, y0 + 5.0, 0), F)
            dial(F, y1 - 2.0, 1.25)
        k.box(white, (s + 1.4, 0.3, s + 1.4), (x, tall - 1.0, z))
        k.turned(white, [(3.3, tall - 0.7), (3.3, tall + 0.3), (3.6, tall + 0.4), (3.0, tall + 0.6)], 16, at=(x, 0, z))
        for a in (-1, 1):
            for b in (-1, 1):
                kiosk(white, x + a * 3.1, tall - 0.7, z + b * 3.1, 1.1, 0, 1.0, 0.6, 0, n=6)
        onion(white, x, tall + 0.5, z, 3.2, 16)

    gate(-5.9, -99.6, 27, 18, 25.0)
    gate(3.9, 95.2, 25, 17, 25.0)

    # ---- the causeway's gate, Darshani Deori: white, a gilt arch through its middle, a crowd of small domes on it
    ring = box(-82.0, -67.6, -15.0, 11.7)
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F, long = edge(a, b), math.dist(a, b)
        half = long / 2
        k.poly(marble, F(-half, -0.5), F(half, -0.5), F(half, 5.6), F(-half, 5.6))
        wall(F, half, 5.6, 1, 4.6)
        k.box(white, (long + 2.0, 0.22, 2.0), (0, 10.3, 0.2), F)
        k.box(white, (long + 0.2, 0.9, 0.4), (0, 10.5, -0.1), F)
        if i % 2 == 1:
            s = -0.75 if i == 1 else 0.75
            F0 = lambda t, y, d=0.0, F=F, s=s: F(t + s, y, d)                                     # noqa: E731
            sheet(gold_skin, F0, -3.4, 3.4, deck - 0.6, 6.1, 1.0, 1.0, 0.14)
            k.poly(shade, *[F0(p, q, 0.2) for p, q in [(-2.1, 0), (2.1, 0)] + pointed(0, 2.9, 2.1, 2.0)])
            k.box(gold, (7.2, 0.3, 0.5), (0, 6.1, 0.1), F0)
            k.box(white, (8.2, 0.25, 1.0), (0, 6.6, 0.3), F0)
            for t in range(5):
                k.poly(shade, *[F0(p, q, 0.12) for p, q in [((t - 2) * 1.4 - 0.52, 7.0), ((t - 2) * 1.4 + 0.52, 7.0)] + pointed((t - 2) * 1.4, 8.5, 0.52, 0.6, 6)])
    k.poly(marble, *[(x, 10.6, z) for x, z in ring])
    for x, z, r in ((-71, -11.6, 1.5), (-71, 8.2, 1.5), (-78.6, -11.6, 1.5), (-78.6, 8.2, 1.5), (-71, -1.7, 1.9), (-78.6, -1.7, 1.9)):
        kiosk(white, x, 11.2, z, r * 1.9, 0, 1.9, r, 12, n=8)
    onion(gold, -74.8, 11.6, 4.2, 2.0, 12)
    onion(gold, -74.8, 11.6, -7.6, 2.0, 12)

    # ---- the Akal Takht: white storeys stepping back to a great gilt dome
    ax, az = -130.5, -3.5
    for x0, x1, z0, z1, y0, floors in ((-142, -119.5, -20, 13, 0, 3), (-140, -122.5, -15, 8, 13.8, 1), (-137, -124.5, -9.8, 2.8, 18.4, 0)):
        ring = box(x0, x1, z0, z1)
        for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            F, long = edge(a, b), math.dist(a, b)
            if floors == 0:
                k.poly(white, F(-long / 2, y0), F(long / 2, y0), F(long / 2, y0 + 4.0), F(-long / 2, y0 + 4.0))
                for t in range(5):
                    s = (t - 2) * 2.3
                    k.poly(frame, *[F(p, q, 0.05) for p, q in [(s - 0.7, y0 + 0.6), (s + 0.7, y0 + 0.6)] + pointed(s, y0 + 2.3, 0.7, 0.9, 6)])
            else:
                wall(F, long / 2, y0, floors, 4.6)
            k.box(gold if floors == 1 else white, (long + 1.6, 0.2, 1.6), (0, y0 + max(floors * 4.6, 4.0), 0.1), F)
            k.box(white, (long + 0.2, 0.9, 0.3), (0, y0 + max(floors * 4.6, 4.0) + 0.2, -0.1), F)
        k.poly(marble, *[(x, y0 + max(floors * 4.6, 4.0) + 0.05, z) for x, z in ring])
        for x in (x0 + 1.2, x1 - 1.2):
            for z in (z0 + 1.2, z1 - 1.2):
                y = y0 + max(floors * 4.6, 4.0)
                if floors:
                    k.turned(white, [(0.95, y), (0.95, y + 2.6), (1.25, y + 2.7), (1.25, y + 2.95)], 8, at=(x, 0, z), angle=25)
                    kiosk(white, x, y + 2.95, z, 1.9, 0, 1.7, 0.1, 0, n=8)
                    onion(gold, x, y + 4.9, z, 1.1, 10)
                else:
                    onion(gold, x, y + 0.6, z, 0.8, n=10)
    k.turned(gold, [(5.4, 22.6), (5.4, 23.6), (5.7, 23.7), (5.0, 24.1)], 32, at=(-130.7, 0, az))
    onion(gold, -130.7, 23.9, az, 5.2, 18, squat=1.05)
    for z in (17.6, 21.2):                                                                               # the two flag masts
        k.pipe(orange, [(-104, -0.5, z), (-104, 36, z)], 0.24, 8, 0.13)
        onion(gold, -104, 36, z, 0.4, n=8)
        k.poly(orange, (-104, 35.6, z), (-104, 32.6, z), (-101.8, 32.0, z + 0.5))
    k.pipe(hand, [(-104, 26, 17.6), (-104, 30, 21.2)], 0.05, 4)
    k.pipe(hand, [(-104, 30, 17.6), (-104, 26, 21.2)], 0.05, 4)
    parts = [s.solid(n) for s, n in ((gold_skin, "gilding"), (marble_skin, "inlay"), (upper, "windows"), (floor, "paving"), (water, "pool"))]
    return together(name, parts + [k.node("solid", ground=False)], 5.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/gt", (2, 8, 0), 26, [(300, 6), (30, 8)], 800)
        look("/tmp/sf/prev/gtw", (-15, 0, 0), 200, [(20, 28), (200, 28)], 900)
    export(os.path.join(out, name + ".glb"), [node])

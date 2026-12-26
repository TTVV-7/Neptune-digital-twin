"""The Burrard Bridge for City Drive, all 864 m of it: the steel arch of its middle span up over the road between two pairs of cream
concrete towers, a gallery with a red tile roof across the road at each, the trusses under the road either side, and the long approaches
on their rows of columns.
  python burrard.py OUT burrard-bridge [preview]    ( x along it to the north-east, y 0 the water, its middle 139 m short of the arch's )
Its look is from photos looked at only; its slope, its towers' places and heights and the arch's curve are off the public lidar."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from angkor import Painted  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

OFF = 139.0                                                    # the model's middle is this far south-west of the lidar's own
ROAD = [(-571, 16.0), (-60, 31.2), (-40, 31.75), (0, 32.2), (40, 31.8), (60, 31.2), (293, 24.3)]
LAND = [(-571, 12), (-528, 9), (-400, 7.6), (-260, 2.8), (-190, 0.6), (-150, -1), (60, -1), (76, 2), (100, 4), (170, 5), (200, 8), (244, 11), (293, 16)]
A, B = -46.5, 49.5                                             # the towers
WALK, EDGE = 9.65, 13.4                                        # the walks: from the barrier out to the rail


def on(line, x):
    return float(np.interp(x, [p[0] for p in line], [p[1] for p in line]))


def road(x):
    return on(ROAD, x)


def concrete(name, base, dirt, seed, lift=6):
    """Concrete poured a lift at a time between boards: joints across, runs of dirt down from them; 6 m to the tile."""
    N = 512
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    c = rgb(base) * (1 + 0.035 * noise((N, N), 90, 90, rnd) + 0.03 * noise((N, N), 6, 6, rnd) + 0.012 * rnd.uniform(-1, 1, lift * 6)[(y * lift * 6 // N)])[..., None]
    runs = np.clip(noise((N, N), 150, 16, rnd), 0, 1) * 0.26 + np.clip(noise((N, N), 220, 60, rnd), 0, 1) * 0.4
    c += (rgb(dirt) - c) * np.clip(runs, 0, 0.7)[..., None]
    c[(y * lift % N) < lift * 2] *= 0.91
    return picture(name, np.clip(c, 0, 1), 0.9)


def balusters():
    """The parapet: upright bars of concrete with the dark between them, a post every 3 m; 3 m to the tile, 1.2 of it used."""
    N = 512
    rnd = np.random.default_rng(32)
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(0xb9ab8c) * (1 + 0.05 * noise((N, N), 12, 12, rnd))[..., None]
    bar = (x * 15 % N) / N
    h = 1 - y / N                                              # from the foot up
    h = (h * 3.0) % 3.0
    gap = (bar > 0.52) & (x > 34) & (h > 0.24) & (h < 0.92)
    c[gap] = rgb(0x46453d)
    c[(bar > 0.44) & ~gap & (x > 34) & (h > 0.24) & (h < 0.92)] *= 0.8
    return picture("bb_rail", np.clip(c, 0, 1), 0.9)


def tiles():
    N = 256
    rnd = np.random.default_rng(7)
    y, x = np.mgrid[0:N, 0:N]
    u, v = (x * 10 % N) / N, (y * 8 % N) / N
    c = rgb(0xa8452f) * (0.62 + 0.5 * np.sin(u * math.pi))[..., None] * (1 - 0.35 * (v < 0.14))[..., None]
    c = c * (1 + 0.14 * rnd.uniform(-1, 1, (8, 10))[y * 8 // N, x * 10 // N])[..., None]
    return picture("bb_tiles", np.clip(c, 0, 1), 0.85)


def build(name):
    k = Painted()
    cream, weathered, plain = Skin(concrete("bb_cream", 0xe3d8ba, 0xb9a880, 1, 3), 6.0), Skin(concrete("bb_foot", 0x9c917a, 0x5a5545, 2), 6.0), Skin(concrete("bb_plain", 0xb9b2a0, 0x7d7666, 3), 6.0)
    rail, roof = Skin(balusters(), 3.0), Skin(tiles(), 2.4)
    gold, line, dark = mat("bb_gold", 0xe0c275, 0.9), mat("bb_line", 0xc6b995, 0.9), mat("bb_dark", 0x2c2d2b, 0.95)
    steel, under = mat("bb_steel", 0xa3aba9, 0.65, 0.15), mat("bb_under", 0x8b9391, 0.7, 0.15)
    lane = mat("bb_lane", 0x6b6b69, 0.95)
    walk, timber, lamp, glow = mat("bb_walk", 0xa7a39a, 0.95), mat("bb_wood", 0x5a4030, 0.9), mat("bb_lamp", 0x6d7470, 0.6, 0.3), mat("bb_glow", 0xfff0cf, 0.4)

    def face(m, out, *q):
        """A flat face that looks the way `out` does, however its corners run."""
        P = [np.array(p, float) for p in q]
        n = np.cross(P[1] - P[0], P[2] - P[0])
        k.poly(m, *(q if n @ np.array(out, float) > 0 else q[::-1]))

    def block(m, x0, x1, y0, y1, z0, z1, top=1.0, cap=True, foot=False):
        """A block; `top`: how much narrower its head is than its foot, about its own middle."""
        z0, z1 = sorted((z0, z1))
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        low = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
        up = [(cx + (x - cx) * top, y1, cz + (z - cz) * top) for x, _, z in low]
        for i, out in enumerate(((0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0))):
            j = (i + 1) % 4
            face(m, out, low[i], low[j], up[j], up[i])
        if cap:
            face(m, (0, 1, 0), *up)
        if foot:
            face(m, (0, -1, 0), *low)

    def beam(m, a, b, deep, wide, ends=False):
        """A bar from one spot to another: `deep` in the upright plane it lies in, `wide` across that."""
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        side = np.cross(d, (0, 1, 0))
        side = side / np.linalg.norm(side) if np.linalg.norm(side) > 0.05 else np.array((0, 0, 1.0))
        up = np.cross(side, d)
        c = [(s, u) for s, u in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        at = lambda p, q: tuple(p + side * q[0] * wide / 2 + up * q[1] * deep / 2)  # noqa: E731
        for i in range(4):
            p, q = c[i], c[(i + 1) % 4]
            face(m, side * (p[0] + q[0]) + up * (p[1] + q[1]), at(a, p), at(b, p), at(b, q), at(a, q))
        if ends:
            face(m, -d, *[at(a, p) for p in c])
            face(m, d, *[at(b, p) for p in c])

    def arched(m, F, out, s0, s1, y0, y1, half, foot, spring, deep, side=None, n=10):
        """A wall in F( s, y, d ) with a round-headed opening about s 0, its sides going `deep` in."""
        head = [(-half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for a, b in ((s0, -half), (half, s1)):
            face(m, out, F(a, y0, 0), F(b, y0, 0), F(b, y1, 0), F(a, y1, 0))
        for (a, h), (b, j) in zip(head, head[1:]):
            face(m, out, F(a, h, 0), F(b, j, 0), F(b, y1, 0), F(a, y1, 0))
        if foot > y0 + 0.01:
            face(m, out, F(-half, y0, 0), F(half, y0, 0), F(half, foot, 0), F(-half, foot, 0))
        ring = [(-half, foot)] + head + [(half, foot)]
        mid = np.array(F(0, spring, 0), float)
        for (a, h), (b, j) in zip(ring, ring[1:]):
            q = [F(a, h, 0), F(b, j, 0), F(b, j, -deep), F(a, h, -deep)]
            face(side or m, mid - (np.array(q[0], float) + np.array(q[1], float)) / 2, *q)
        return head

    # --- the deck: its slab, the barriers beside the road, the walks outside them, the parapets
    stops = sorted({-571, 293, -60, -40, 0, 40, 60, A - 4.1, A + 4.1, B - 4.1, B + 4.1, *range(-552, 293, 24)})
    stops = [x for i, x in enumerate(stops) if i == 0 or x - stops[i - 1] > 0.5]
    for a, b in zip(stops, stops[1:]):
        ya, yb = road(a), road(b)
        tower = any(abs((a + b) / 2 - t) < 4.1 for t in (A, B))
        face(lane, (0, 1, 0), (a, ya - 0.06, 9.4), (b, yb - 0.06, 9.4), (b, yb - 0.06, -9.4), (a, ya - 0.06, -9.4))
        face(plain, (0, -1, 0), (a, ya - 0.95, EDGE - 0.3), (b, yb - 0.95, EDGE - 0.3), (b, yb - 0.95, 0.3 - EDGE), (a, ya - 0.95, 0.3 - EDGE))
        for s in (-1, 1):
            z = lambda v: s * v  # noqa: E731,B023
            q = lambda z0, h0, z1, h1: [(a, ya + h0, z(z0)), (b, yb + h0, z(z0)), (b, yb + h1, z(z1)), (a, ya + h1, z(z1))]  # noqa: E731,B023
            face(line, (0, 1, 0), *q(8.95, -0.045, 9.07, -0.045))
            face(walk, (0, 1, 0), *q(WALK, 0.32, EDGE - 0.2, 0.32))
            face(plain, (0, 0, -s), *q(9.25, -0.06, 9.32, 1.0))
            face(plain, (0, 1, 0), *q(9.32, 1.0, WALK - 0.04, 1.0))
            face(plain, (0, 0, s), *q(WALK, 0.32, WALK - 0.04, 1.0))
            face(plain, (0, 0, s), *q(EDGE, -0.75, EDGE, 0.32))
            face(plain, (0, -1, s), *q(EDGE - 0.3, -0.95, EDGE, -0.75))
            if not tower:
                n = max(1, round((b - a) / 3))
                for i in range(n):                             # (a tile's 3 m each, so its posts meet)
                    c, d = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
                    for zz, out in ((EDGE - 0.22, -s), (EDGE - 0.02, s)):
                        P = [(c, road(c) + 0.32, z(zz)), (d, road(d) + 0.32, z(zz)), (d, road(d) + 1.42, z(zz)), (c, road(c) + 1.42, z(zz))]
                        P = P if (np.cross(np.subtract(P[1], P[0]), np.subtract(P[2], P[0])) @ (0, 0, out)) > 0 else [P[1], P[0], P[3], P[2]]
                        i0 = len(rail.pts)
                        rail.pts += P
                        rail.at += [(0, 0), (1, 0), (1, 1.1 / 3), (0, 1.1 / 3)]
                        rail.faces.append((i0, i0 + 1, i0 + 2, i0 + 3))
                beam(plain, (a, ya + 1.48, z(EDGE - 0.12)), (b, yb + 1.48, z(EDGE - 0.12)), 0.16, 0.36)

    # --- the towers, in their pairs
    for T in (A, B):
        y = road(T)
        block(weathered, T - 6.4, T + 6.4, -4, 4.7, -17.8, 17.8, 0.985)
        block(weathered, T - 5.9, T + 5.9, 4.7, 5.6, -17.3, 17.3, 0.97)
        # The wall between the two under the road, let in in the middle.
        for z0, z1, h in ((-10.2, -6.2, 4.0), (6.2, 10.2, 4.0)):
            block(cream, T - h, T + h, 5.5, y - 2.9, z0, z1, cap=False)
        block(cream, T - 2.7, T + 2.7, 5.5, y - 8, -6.2, 6.2, cap=False)
        block(cream, T - 4.0, T + 4.0, 5.5, 9.0, -6.2, 6.2)
        block(cream, T - 4.0, T + 4.0, y - 9.5, y - 2.9, -6.2, 6.2, cap=False, foot=True)
        block(cream, T - 3.2, T + 3.2, y - 2.9, y - 0.95, -10.2, 10.2, cap=False)
        for s in (-1, 1):
            z = lambda v: s * v  # noqa: E731,B023
            # The shaft up to the road, leaning in, its water side set out as one tall slab with a toothed foot.
            low, high = (5.6, 9.7, 17.0), (4.75, 10.0, 16.1)
            ring = lambda w, a, b, h: [(T - w, h, z(a)), (T + w, h, z(a)), (T + w, h, z(b)), (T - w, h, z(b))]  # noqa: E731,B023
            r0, r1 = ring(*low, 5.5), ring(*high, y + 0.3)
            for i, out in enumerate(((0, 0, -s), (1, 0, 0), (0, 0, s), (-1, 0, 0))):
                j = (i + 1) % 4
                face(cream, out, r0[i], r0[j], r1[j], r1[i])
            face(cream, (0, 1, 0), *r1)
            for i in range(5):
                block(cream, T - 3.7 + i * 1.55, T - 2.9 + i * 1.55, y - 9.9, y - 9.3, z(16.0), z(16.72), foot=True)
            # Over the road: a way through it for the walk, a window to the water with its balcony, a panel with the arms.
            foot, up, w = y + 0.3, y + 14.1, 4.1
            F = lambda q, h, d: (T + q, h, z(16.42 + d))  # noqa: E731,B023
            hood = arched(cream, F, (0, 0, s), -3.55, 3.55, y - 9.4, y + 6.3, 1.3, y + 1.45, y + 3.75, 1.9)
            for e in (-1, 1):
                x = T + e * 3.55
                face(cream, (e, 0, 0), (x, y - 9.4, z(15.6)), (x, y + 13.4, z(15.6)), (x, y + 13.4, z(16.42)), (x, y - 9.4, z(16.42)))
            face(cream, (0, -1, 0), (T - 3.55, y - 9.4, z(15.6)), (T + 3.55, y - 9.4, z(15.6)), (T + 3.55, y - 9.4, z(16.42)), (T - 3.55, y - 9.4, z(16.42)))
            face(cream, (0, 1, 0), (T - 3.55, y + 13.4, z(15.6)), (T + 3.55, y + 13.4, z(15.6)), (T + 3.55, y + 13.4, z(16.42)), (T - 3.55, y + 13.4, z(16.42)))
            for a, b, h0, h1 in ((-3.55, -1.65, y + 6.3, y + 13.4), (1.65, 3.55, y + 6.3, y + 13.4), (-1.65, 1.65, y + 12.9, y + 13.4), (-1.65, 1.65, y + 6.3, y + 6.8)):
                face(cream, (0, 0, s), F(a, h0, 0), F(b, h0, 0), F(b, h1, 0), F(a, h1, 0))
            face(gold, (0, 0, s), F(-1.65, y + 6.8, -0.22), F(1.65, y + 6.8, -0.22), F(1.65, y + 12.9, -0.22), F(-1.65, y + 12.9, -0.22))
            for e in (-1, 1):
                face(cream, (-e, 0, 0), F(e * 1.65, y + 6.8, 0), F(e * 1.65, y + 12.9, 0), F(e * 1.65, y + 12.9, -0.22), F(e * 1.65, y + 6.8, -0.22))
            face(cream, (0, 1, 0), F(-1.65, y + 6.8, 0), F(1.65, y + 6.8, 0), F(1.65, y + 6.8, -0.22), F(-1.65, y + 6.8, -0.22))
            shield = [(-0.42, 11.4), (0.42, 11.4), (0.42, 9.9), (0, 9.1), (-0.42, 9.9)]
            face(line, (0, 0, s), *[F(q, y + h, 0.05) for q, h in shield])
            for (p, h), (q, j) in zip(shield, shield[1:] + shield[:1]):
                face(line, (p + q, h + j - 20.6, 0), F(p, y + h, 0.05), F(q, y + j, 0.05), F(q, y + j, -0.22), F(p, y + h, -0.22))
            for h in (10.9, 11.5):                             # the two lines round its head
                for a, b in ((-3.6, -1.75), (1.75, 3.6)):
                    block(line, T + a, T + b, y + h, y + h + 0.16, z(16.4), z(16.5), foot=True)
            out = [(q * 1.42, y + 3.75 + (h - y - 3.75) * 1.42) for q, h in hood]                 # the moulding over the window
            for (a, h), (b, j), (c, m), (d, n) in zip(hood, hood[1:], out, out[1:]):
                face(line, (0, 0, s), F(a, h, 0.1), F(b, j, 0.1), F(d, n, 0.1), F(c, m, 0.1))
                face(line, (c + d, m + n - 2 * y - 7, 0), F(c, m, 0.1), F(d, n, 0.1), F(d, n, 0), F(c, m, 0))
            block(cream, T - 2.4, T + 2.4, y + 0.25, y + 1.45, z(16.3), z(17.35), foot=True)      # the balcony
            for i in range(7):
                block(line, T - 2.1 + i * 0.63, T - 1.68 + i * 0.63, y + 0.5, y + 1.15, z(17.3), z(17.43), foot=True)
            for e in (-1, 1):
                block(cream, T + e * 1.9 - 0.35, T + e * 1.9 + 0.35, y - 0.9, y + 0.25, z(16.3), z(17.1), foot=True)
            # The rest of it: its sides along the road each with the walk's arch, its face to the road, its head in steps.
            for e in (-1, 1):
                G = lambda q, h, d: (T + e * (w + d), h, z(12.05 + q))  # noqa: E731,B023
                arched(cream, G, (e, 0, 0), -2.05, 4.05, foot, up - 1.0, 1.4, foot, y + 3.6, 1.2)
                face(cream, (e, 0, 0), *[(T + e * w, h, z(v)) for v, h in ((10.0, up - 1.0), (16.1, up - 1.0), (15.7, up), (10.4, up))])
                for v0, v1 in ((10.0, 10.65), (13.45, 16.1)):          # inside, the walls either side of the way through
                    face(cream, (-e, 0, 0), *[(T + e * (w - 1.2), h, z(v)) for v, h in ((v0, foot), (v1, foot), (v1, y + 5), (v0, y + 5))])
                corner = [(T + e * 3.55, 0, z(15.6)), (T + e * w, 0, z(15.6))]
                face(cream, (0, 0, s), *[(p[0], h, z(16.1)) for p, h in ((corner[0], y + 0.3), (corner[1], y + 0.3), (corner[1], up - 1.0), (corner[0], up - 1.0))])
            face(cream, (0, -1, 0), (T - w, y + 5, z(10.0)), (T + w, y + 5, z(10.0)), (T + w, y + 5, z(16.1)), (T - w, y + 5, z(16.1)))
            face(walk, (0, 1, 0), (T - w, y + 0.33, z(WALK)), (T + w, y + 0.33, z(WALK)), (T + w, y + 0.33, z(14.6)), (T - w, y + 0.33, z(14.6)))
            face(cream, (0, 0, s), (T - w, y, z(10.62)), (T + w, y, z(10.62)), (T + w, y + 5, z(10.62)), (T - w, y + 5, z(10.62)))
            for a, b in ((-w, -1.3), (1.3, w)):
                face(cream, (0, 0, -s), (T + a, foot, z(14.55)), (T + b, foot, z(14.55)), (T + b, y + 5, z(14.55)), (T + a, y + 5, z(14.55)))
            face(cream, (0, 0, -s), (T - w, y - 0.1, z(10.0)), (T + w, y - 0.1, z(10.0)), (T + w, up - 1.0, z(10.0)), (T - w, up - 1.0, z(10.0)))
            block(cream, T - w, T + w, up - 1.0, up, z(10.0), z(16.1), 0.93)
            block(cream, T - 2.9, T + 2.9, up, up + 0.45, z(10.9), z(15.3), 0.95)
        # The gallery across the road, on its two curved brackets, under red tiles.
        g0, g1, w = y + 7.2, y + 10.7, 2.6
        for e in (-1, 1):
            x = T + e * w
            face(cream, (e, 0, 0), (x, g0, -10), (x, g0, 10), (x, g1, 10), (x, g1, -10))
            block(line, x - 0.12, x + 0.12, g0 - 0.05, g0 + 0.3, -10, 10, foot=True)
            block(line, x - 0.08, x + 0.08, g0 + 1.05, g0 + 1.2, -10, 10, foot=True)
            for c, n in ((0, 3), (-3.6, 3), (3.6, 3), (-6.6, 1), (6.6, 1)):
                for i in range(n):
                    v = c + (i - (n - 1) / 2) * 0.62
                    face(dark, (e, 0, 0), *[(x + e * 0.03, h, v + d) for d, h in ((-0.2, g0 + 1.45), (0.2, g0 + 1.45), (0.2, g0 + 2.75), (-0.2, g0 + 2.75))])
                    block(line, x - 0.1, x + 0.1, g0 + 1.33, g0 + 1.45, v - 0.27, v + 0.27, foot=True)
            for i in range(9):                                 # rafters' ends
                v = -8.8 + i * 2.2
                block(timber, T + e * (w - 0.1) - 0.35, T + e * (w - 0.1) + 0.75 * (e > 0) + 0.35 * (e < 0), g1 - 0.32, g1 - 0.02, v - 0.13, v + 0.13, foot=True) if e > 0 else block(timber, x - 0.65, x + 0.2, g1 - 0.32, g1 - 0.02, v - 0.13, v + 0.13, foot=True)
            face(roof, (e, 1, 0), (T + e * (w + 0.85), g1 - 0.05, -10), (T + e * (w + 0.85), g1 - 0.05, 10), (T, g1 + 1.75, 10), (T, g1 + 1.75, -10))
            face(timber, (0, -1, 0), (T, g1 - 0.06, -10), (T, g1 - 0.06, 10), (T + e * (w + 0.85), g1 - 0.06, 10), (T + e * (w + 0.85), g1 - 0.06, -10))
        face(cream, (0, -1, 0), (T - w, g0, -10), (T + w, g0, -10), (T + w, g0, 10), (T - w, g0, 10))
        for s in (-1, 1):
            n, c = 8, []
            for i in range(n + 1):
                a = math.pi / 2 * i / n
                c.append((s * (10 - 3.2 * (1 - math.cos(a))), g0 - 2.9 * (1 - math.sin(a))))
            for (z0, h0), (z1, h1) in zip(c, c[1:]):
                face(cream, (0, -1, -s), (T - w, h0, z0), (T + w, h0, z0), (T + w, h1, z1), (T - w, h1, z1))
                for e in (-1, 1):
                    face(cream, (e, 0, 0), (T + e * w, h0, z0), (T + e * w, h1, z1), (T + e * w, g0, z1), (T + e * w, g0, z0))
            # A ship's bow with a captain on it, out from the gallery's end towards those driving on.
            e = -1 if T == A else 1
            x, v = T + e * w, s * 8.4
            for (d0, h0, r0), (d1, h1, r1) in zip([(0, -0.5, 0.85), (0.9, -0.2, 0.7), (1.7, 0.5, 0.28), (2.0, 1.1, 0.04)], [(0.9, -0.2, 0.7), (1.7, 0.5, 0.28), (2.0, 1.1, 0.04)]):
                p = lambda d, h, r: (x + e * d, g0 + h, v + r)  # noqa: E731,B023
                for q in (-1, 1):
                    face(line, (0, -0.4, q), p(d0, h0, 0), p(d1, h1, 0), p(d1, 1.25 + d1 * 0.12, q * r1), p(d0, 1.25 + d0 * 0.12, q * r0))
                face(line, (0, 1, 0), p(d0, 1.2 + d0 * 0.12, -r0), p(d0, 1.2 + d0 * 0.12, r0), p(d1, 1.2 + d1 * 0.12, r1), p(d1, 1.2 + d1 * 0.12, -r1))
            k.turned(line, [(0.5, 0), (0.55, 0.35), (0.22, 0.75), (0.2, 0.85), (0.3, 1.1), (0.24, 1.4), (0.0, 1.5)], 10, (x + e * 0.75, g0 + 1.25, v))

    # --- the arch over the road: ten panels, its bars sloping in to the middle
    a0, b0 = A + 4.3, B - 4.3
    X = [a0 + (b0 - a0) * i / 10 for i in range(11)]
    TOP = [road(X[0]) + 0.6, 39.3, 42.2, 44.1, 45.1, 45.5, 45.1, 44.1, 42.2, 39.3, road(X[10]) + 0.6]
    LOW = [road(x) - 2.7 for x in X]
    for s in (-1, 1):
        z = s * 10.15
        for i in range(10):
            beam(steel, (X[i], TOP[i], z), (X[i + 1], TOP[i + 1], z), 0.72, 0.8, True)
            beam(steel, (X[i], LOW[i], z), (X[i + 1], LOW[i + 1], z), 0.62, 0.8)
            if 0 < i < 9:
                p, q = (i, i + 1) if i < 5 else (i + 1, i)
                beam(steel, (X[p], TOP[p], z), (X[q], LOW[q], z), 0.5 if i in (1, 2, 7, 8) else 0.4, 0.42)
            if i:
                beam(steel, (X[i], LOW[i], z), (X[i], TOP[i], z), 0.42, 0.5)
                block(steel, X[i] - 0.75, X[i] + 0.75, TOP[i] - 0.75, TOP[i] + 0.1, z - 0.44, z + 0.44, foot=True)
        beam(steel, (X[0], LOW[0], z), (X[0], TOP[0], z), 0.6, 0.6)
        beam(steel, (X[10], LOW[10], z), (X[10], TOP[10], z), 0.6, 0.6)
    for i in range(11):
        beam(under, (X[i], road(X[i]) - 1.55, -12.9), (X[i], road(X[i]) - 1.55, 12.9), 1.2, 0.45)
        for s in (-1, 1):
            beam(steel, (X[i], LOW[i], s * 10.2), (X[i], road(X[i]) - 1.2, s * 13.0), 0.35, 0.3)
        if 0 < i < 10:
            beam(steel, (X[i], TOP[i], -10.15), (X[i], TOP[i], 10.15), 0.5, 0.45)
            if 1 < i < 9:
                beam(steel, (X[i], TOP[i] - 2.3, -10.15), (X[i], TOP[i] - 2.3, 10.15), 0.32, 0.3)
                for j in range(6):
                    z0, z1 = -10.15 + 20.3 * j / 6, -10.15 + 20.3 * (j + 1) / 6
                    beam(steel, (X[i], TOP[i] - (2.3 if j % 2 else 0), z0), (X[i], TOP[i] - (0 if j % 2 else 2.3), z1), 0.2, 0.2)
            if i < 9:
                for s in (-1, 1):
                    beam(steel, (X[i], TOP[i], -s * 10.15), (X[i + 1], TOP[i + 1], s * 10.15), 0.26, 0.26)
    for z in (-6.8, -3.4, 0, 3.4, 6.8):
        for x0, x1 in ((X[0], 1.5), (1.5, X[10])):
            beam(under, (x0, road(x0) - 1.4, z), (x1, road(x1) - 1.4, z), 0.8, 0.3)

    # --- the trusses under the road either side of the towers, and what they stand on
    for x0, x1 in ((A - 4.6, -108.0), (-108.0, -164.0), (B + 4.6, 108.0)):
        n = 8
        P = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
        hi, lo = [road(x) - 2.9 for x in P], [road(x) - 11.7 for x in P]
        for s in (-1, 1):
            z = s * 9.2
            beam(under, (x0, hi[0], z), (x1, hi[n], z), 0.6, 0.65)
            beam(under, (x0, lo[0], z), (x1, lo[n], z), 0.6, 0.65)
            for i in range(n):
                p, q = (hi[i], lo[i + 1]) if i % 2 else (lo[i], hi[i + 1])
                beam(under, (P[i], p, z), (P[i + 1], q, z), 0.62 if i in (0, 7) else 0.5, 0.5)
            for i in range(n + 1):
                beam(under, (P[i], lo[i], z), (P[i], hi[i], z), 0.34, 0.4)
                h, t = (lo[i], 1) if i % 2 == 0 else (hi[i], -1)
                block(under, P[i] - 1.0, P[i] + 1.0, h - 0.35 if t > 0 else h - 0.95, h + 0.95 if t > 0 else h + 0.35, z - 0.36, z + 0.36, foot=True)
                beam(under, (P[i], hi[i] + 0.3, z), (P[i], road(P[i]) - 1.0, s * 13.0), 0.4, 0.3)
        for i in range(n + 1):
            beam(under, (P[i], road(P[i]) - 1.9, -9.6), (P[i], road(P[i]) - 1.9, 9.6), 1.5, 0.4)
            beam(under, (P[i], lo[i], -9.2), (P[i], lo[i], 9.2), 0.35, 0.35)
            if i % 2 == 0:
                beam(under, (P[i], lo[i], -9.2), (P[i], hi[i], 9.2), 0.26, 0.26)
                beam(under, (P[i], lo[i], 9.2), (P[i], hi[i], -9.2), 0.26, 0.26)
            if i < n:
                w = 9.2 if i % 2 else -9.2
                beam(under, (P[i], lo[i], w), (P[i + 1], lo[i + 1], -w), 0.26, 0.26)
        for z in (-6, -2, 2, 6):
            beam(under, (x0, road(x0) - 1.4, z), (x1, road(x1) - 1.4, z), 0.9, 0.3)
    y = road(-108) - 12.1                                      # the low one in the water between two of them
    block(weathered, -112.2, -103.8, -4, 2.2, -13.4, 13.4, 0.97)
    block(plain, -110.9, -105.1, 2.0, y - 1.0, -11.6, 11.6, 0.95)
    block(plain, -111.3, -104.7, y - 1.0, y, -11.8, 11.8, foot=True)
    for x, foot in ((-164.0, -4.0), (108.0, 1.0)):             # the ones where the columns begin, up to the road
        y = road(x)
        block(weathered, x - 4.4, x + 4.4, foot, foot + 5.4, -14.6, 14.6, 0.97)
        block(cream, x - 3.4, x + 3.4, foot + 5.2, y - 1.9, -13.2, 13.2, 0.96)
        block(cream, x - 3.5, x + 3.5, y - 1.9, y - 0.9, -13.6, 13.6, foot=True)
        for s in (-1, 1):
            for e in (-1, 1):
                block(cream, x + e * 2.2 - 0.9, x + e * 2.2 + 0.9, foot + 5.2, y - 2.2, s * 13.0, s * 13.6, 0.97)
            block(cream, x - 3.3, x + 3.3, y - 0.9, y + 1.95, s * 13.1, s * 14.3, 0.98)
    # The rows of columns, and what they carry. (None in the streets and paths under it: Beach Avenue has a longer span.)
    south = [-183 - 19 * i for i in range(20)]
    south = [-338 if x == -335 else x for x in south]
    north = [126, 143, 160, 177, 191.5, 226, 242, 258, 273]
    for x in south + north:
        y, land = road(x), on(LAND, x) - 3
        block(plain, x - 0.65, x + 0.65, y - 3.1, y - 1.9, -13.0, 13.0, foot=True)
        for z in (-10.8, -3.6, 3.6, 10.8):
            block(plain, x - 0.6, x + 0.6, land, y - 3.0, z - 0.65, z + 0.65, cap=False)
            for s in (-1, 1):                                  # the cap spreads from each
                q = [(z + s * 0.65, y - 4.4), (z + s * 0.65, y - 3.1), (z + s * 2.0, y - 3.1)]
                for e in (-1, 1):
                    face(plain, (e, 0, 0), *[(x + e * 0.55, h, v) for v, h in q])
                face(plain, (0, -1, s), *[(x + e * 0.55, h, v) for e, (v, h) in ((-1, q[0]), (1, q[0]), (1, q[2]), (-1, q[2]))])
    for ends in ([-164] + south + [-571], [108] + north + [293]):
        for a, b in zip(ends, ends[1:]):
            for z in (-10.8, -3.6, 3.6, 10.8):
                deep = 1.9 if abs(b - a) > 25 else 1.15
                beam(plain, (a, road(a) - 0.9 - deep / 2, z), (b, road(b) - 0.9 - deep / 2, z), deep, 0.6)
    for x, w in ((-566.5, 4.5), (289.5, 3.5)):
        block(plain, x - w, x + w, on(LAND, x) - 4, road(x) - 0.9, -13.2, 13.2, cap=False)

    # --- lamps along the parapets, turn about
    for i, x in enumerate(range(-556, 286, 20)):
        if min(abs(x - A), abs(x - B)) < 12:
            continue
        s = 1 if i % 2 else -1
        y, z = road(x) + 0.3, s * (EDGE - 0.12)
        k.pipe(lamp, [(x, y + 1.0, z), (x, y + 8.6, z), (x, y + 9.3, z - s * 0.5), (x, y + 9.5, z - s * 2.4)], [0.11, 0.075, 0.06, 0.05], 6)
        block(lamp, x - 0.16, x + 0.16, y + 9.42, y + 9.58, z - s * 3.1, z - s * 2.3)
        block(glow, x - 0.12, x + 0.12, y + 9.36, y + 9.42, z - s * 3.0, z - s * 2.4, foot=True)

    skins = [cream.solid("cream"), weathered.solid("foot"), plain.solid("plain"), rail.solid("rail"), roof.solid("roof")]
    o = join(skins + [k.node("bb-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 14, False)
    for v in o.data.vertices:
        v.co.x += OFF
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (92, 28, 0), 26, [(35, 14), (-50, 6)], 900)
        look("/tmp/sf/prev/" + name + "-w", (140, 26, 0), 100, [(0, 8), (200, 25)], 1200)

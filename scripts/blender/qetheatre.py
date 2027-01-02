"""The Queen Elizabeth Theatre for City Drive: Vancouver's big stage of 1959 on its plaza above Hamilton and Georgia Streets: a lobby three floors high
behind a wall of glass between white posts, a balcony with a white grille over its doors, the ribbed concrete fan of its hall over that, and its fly tower.
  python qetheatre.py OUT queen-elizabeth-theatre [preview]    ( x toward its back, z to its right as you come out of it; its front at -47.5; y 0 the plaza )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only. The fountain's sculpture isn't here."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, LOBBY, HALL, STAGE, FLY, BACK = -5.0, 10.9, 19.2, 28.0, 31.0, 16.6
X0, X1, W = -47.5, 47.5, 25.6
FAN = [(-42.4, 11.3), (-39.2, 19.5), (-27.3, 19.6), (-0.6, 15.6), (-0.6, -15.6), (-27.3, -19.6), (-39.2, -19.5), (-42.4, -11.3)]


def ribbed():
    """Concrete cast in upright ribs, streaked by the rain."""
    M = 256
    rnd = np.random.default_rng(59)
    y, x = np.mgrid[0:M, 0:M]
    c = np.ones((M, M, 3)) * rgb(0xaea595)
    c *= (1 + 0.1 * noise((M, M), 90, 5, rnd) + 0.06 * noise((M, M), 20, 20, rnd))[..., None]
    c *= (1 - 0.3 * ((x % 16) < 3) + 0.06 * ((x % 16) == 3))[..., None]
    return picture("qe_ribs", np.clip(c, 0, 1), 0.9)


def creased():
    """The stage house's concrete: square slabs, each creased from corner to corner, with stains down them."""
    M = 256
    rnd = np.random.default_rng(28)
    y, x = np.mgrid[0:M, 0:M]
    u, v = (x % 128) / 128, (y % 128) / 128
    flip = ((x // 128) + (y // 128)) % 2
    d = np.where(flip, u - v, u + v - 1)
    c = np.ones((M, M, 3)) * rgb(0xa39c8d) * (1 + 0.07 * np.sign(d) * np.minimum(1, np.abs(d) * 9) + 0.1 * noise((M, M), 50, 8, rnd))[..., None]
    c[np.abs(d) < 0.015] *= 0.7
    c[(x % 128 < 2) | (y % 128 < 2)] *= 0.55
    return picture("qe_creased", np.clip(c, 0, 1), 0.9)


def panels():
    """The sides: pale stone slabs."""
    M = 256
    rnd = np.random.default_rng(6)
    y, x = np.mgrid[0:M, 0:M]
    own = rnd.uniform(-1, 1, (4, 8))[y // 64, x // 32]
    c = np.ones((M, M, 3)) * rgb(0xcfccc2) * (1 + 0.035 * own + 0.05 * noise((M, M), 60, 14, rnd))[..., None]
    c[(x % 32 < 1) | (y % 64 < 1)] *= 0.72
    return picture("qe_panels", np.clip(c, 0, 1), 0.7)


def lobby():
    """What's seen through the glass of four bays: floors with balconies' fronts, a pale ceiling with lamps, a carpet, people's shapes, the sky in the glass."""
    H, N, each = 384, 4, 256
    rnd = np.random.default_rng(1959)
    c = np.zeros((H, N * each, 3))
    y, x = np.mgrid[0:H, 0:each]
    up = (H - y) / H * 10.2                        # m over the plaza
    for b in range(N):
        g = np.ones((H, each, 3)) * rgb(0x6a5c4e)
        g[up > 8.9] = rgb(0xcfc4ac)
        g[(up < 8.9) & (up > 7.4)] = rgb(0xb29d80)
        g[(up < 7.4) & (up > 6.3)] = rgb(0x554a3f)
        g[(up < 6.3) & (up > 4.6)] = rgb(0x94836c)
        g[up < 4.3] = rgb(0x4a423a)
        for lo, hi, hue in ((7.15, 7.4, 0xd9d2c2), (6.0, 6.3, 0xd9d2c2), (4.2, 4.65, 0xe0dbd0), (0, 0.12, 0xb9b4a8)):
            g[(up >= lo) & (up < hi)] = rgb(hue)
        bars = (up > 7.4) & (up < 8.3) | (up > 4.65) & (up < 5.6)
        g[bars & (x % 9 < 2)] *= 0.55
        g[(np.abs(up - 8.3) < 0.05) | (np.abs(up - 5.6) < 0.05)] = rgb(0xa96b3b)
        if b in (0, 3):                            # a flight of stairs across an end bay
            t = x / each if b == 0 else 1 - x / each
            for a, d in ((0.3, 3.9), (4.5, 2.7)):
                s = a + d * t
                g[(up > s) & (up < s + 0.35)] = rgb(0xded9cc)
                g[(up > s + 0.35) & (up < s + 1.2) & (x % 12 < 2)] = rgb(0x4b4640)
                g[np.abs(up - s - 1.25) < 0.05] = rgb(0xb5733f)
        for _ in range(4):                         # chandeliers
            u, v = rnd.integers(24, 232), rnd.uniform(6.6, 9.2)
            d = np.hypot((x - u) / 9, (up - v) / 0.42)
            g = np.where((d < 1)[..., None], rgb(0xf6dfae), g + (rgb(0xf0cf95) - g) * (0.35 * np.exp(-d))[..., None])
        for _ in range(5):                         # people
            u, v, t = rnd.integers(12, 244), rnd.choice([0.1, 4.7, 7.45]), rnd.uniform(1.6, 1.85)
            g[(np.abs(x - u) < 5) & (up > v) & (up < v + t)] = rgb(int(rnd.choice([0x2b3440, 0x54302c, 0x77695a, 0x233528])))
        sky = rgb(0xa9c0cf) * (0.9 + 0.2 * noise((H, each), 70, 60, rnd))[..., None]
        g += (sky - g) * (0.16 + 0.2 * np.clip(up / 10, 0, 1) ** 2)[..., None]
        third = x % (each / 3)
        g[(third < 3) | (third > each / 3 - 3) | (np.abs(up - 7.0) < 0.06) | (np.abs(up - 3.9) < 0.07) | (up < 0.1)] = rgb(0xdcdcd6)
        c[:, b * each:(b + 1) * each] = g
    return picture("qe_lobby", np.clip(c, 0, 1), 0.25)


def build(name):
    k = Painted()
    ribs, slabs, glass = Skin(ribbed(), 5.0), Skin(panels(), 9.6), Skin(lobby(), 1.0)
    cast = Skin(creased(), 4.0)
    rnd = np.random.default_rng(2)
    roof = Skin(picture("qe_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x8c8a83) * (1 + 0.1 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 11.0)
    white, blue, dark, steel, warm = mat("qe_white", 0xe4e2da, 0.6), mat("qe_blue", 0x6d8fb2, 0.6), mat("qe_dark", 0x35373a, 0.6), mat("qe_steel", 0xb9bcbd, 0.5), mat("qe_warm", 0xe9dcc0, 0.8)

    def wall(m, p, q, y0, y1, d=0.0):
        """From p to q with its outside on the left going so ( x, z: brickwork's edge )."""
        F = edge(np.array(p), np.array(q))
        h = F.long / 2
        quad = (F(h, y0, d), F(-h, y0, d), F(-h, y1, d), F(h, y1, d))
        m.poly(*quad) if isinstance(m, Skin) else k.poly(m, *quad)

    def turned(pts):
        """Round so that the outside's on the left."""
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
        return pts if area > 0 else pts[::-1]

    def mass(m, ring, y0, y1, cap=0.3):
        ring = turned(ring)
        for p, q in zip(ring, ring[1:] + ring[:1]):
            wall(m, p, q, y0, y1)
            wall(white, p, q, y1 - 0.18, y1 + cap, 0.06)
        up = [(x, y1, z) for x, z in ring]
        roof.poly(*up[::-1])

    rect = lambda x0, x1, z0, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]  # noqa: E731

    # The lobby's glass, across the front and round both corners; the slabs of the rest of it.
    front = turned(rect(X0, X1, -W, W))
    for p, q in zip(front, front[1:] + front[:1]):
        F = edge(np.array(p), np.array(q))
        h = F.long / 2
        face = abs(p[0] - X0) < 0.01 and abs(q[0] - X0) < 0.01
        side = abs(p[1] - q[1]) < 0.01
        if face:
            bays = [(-h + F.long * i / 7, -h + F.long * (i + 1) / 7) for i in range(7)]
        elif side:
            s = 1 if p[0] > q[0] else -1           # ( which end of it the front is )
            bays = [tuple(sorted((s * h, s * (h - 7.3))))]
            a, b = sorted((s * (h - 7.3), -s * h))
            slabs.poly(F(b, FOOT), F(a, FOOT), F(a, LOBBY - 0.7), F(b, LOBBY - 0.7))
            # White posts all along; between them glass up to the eaves near the front, then a row of windows over ribbed concrete.
            n = 12
            for i in range(n):
                u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
                near = (n - 1 - i) if s > 0 else i
                k.box(white, (0.5, LOBBY - 0.7, 0.3), (v if s < 0 else u, 0, 0.1), F)
                if near < 2:
                    t = (1, 2)[near]
                    sheet(glass, F, u, v, 0.0, LOBBY - 0.7, 0.03, t / 4, (t + 1) / 4, 0.0, 1.0)
                elif near not in (6, 7):
                    t = near % 2 + 1
                    sheet(glass, F, u, v, 6.3, LOBBY - 0.7, 0.03, t / 4, (t + 1) / 4, 0.0, 0.42)
                for e in (1, 2):
                    if near not in (6, 7):
                        y = 0 if near < 2 else 6.3
                        k.box(white, (0.09, LOBBY - 0.7 - y, 0.1), (u + (v - u) * e / 3, y, 0.05), F)
                if near == 2 and p[1] < 0:         # the stairs' own tower, dark below and glass on top
                    c = (u + v) / 2
                    k.box(dark, (5.0, LOBBY + 1.5 - FOOT, 2.6), (c, FOOT, 1.3), F)
                    k.box(mat("qe_lantern", 0x9fb2bb, 0.25), (4.9, 3.6, 2.5), (c, LOBBY + 1.5, 1.3), F)
                    for e in (-2.5, -0.8, 0.8, 2.5):
                        k.box(white, (0.14, 3.7, 0.14), (c + e, LOBBY + 1.5, 2.6), F)
                    for y in (0, 1.8, 3.6):
                        k.box(white, (5.2, 0.14, 2.8), (c, LOBBY + 1.5 + y, 1.3), F)
                if near in (4, 8, 10):
                    k.box(dark, (2.6, 2.6, 0.08), ((u + v) / 2, -2.6, 0.04), F)
        else:
            slabs.poly(F(h, FOOT), F(-h, FOOT), F(-h, LOBBY - 0.7), F(h, LOBBY - 0.7))
            k.box(dark, (12, 4.4, 0.1), (0, FOOT + 1.2, 0.02), F)
            bays = []
        for i, (a, b) in enumerate(bays):
            u = (0, 1, 2, 1, 2, 1, 3)[i] if face else 0
            sheet(glass, F, a, b, 0.0, LOBBY - 0.7, -0.35, u / 4, (u + 1) / 4, 0.0, 1.0)
            slabs.poly(F(b, FOOT, 0), F(a, FOOT, 0), F(a, 0.0, 0), F(b, 0.0, 0))
            for e in (a, b) if i == 0 else (b,):
                e = max(-h + 0.25, min(h - 0.25, e))
                k.box(white, (0.5, LOBBY - 0.7, 0.5), (e, 0, -0.2), F)
            for t in (1 / 3, 2 / 3):
                k.box(white, (0.09, LOBBY - 0.7, 0.16), (a + (b - a) * t, 0, -0.28), F)
            for y in (3.95, 7.0):
                k.box(white, (b - a, 0.1, 0.14), ((a + b) / 2, y, -0.28), F)
        k.poly(white, F(h, LOBBY - 0.7, 0.1), F(-h, LOBBY - 0.7, 0.1), F(-h, LOBBY + 0.25, 0.1), F(h, LOBBY + 0.25, 0.1))
        k.poly(white, F(-h, LOBBY - 0.7, 0.1), F(h, LOBBY - 0.7, 0.1), F(h, LOBBY - 0.7, -0.4), F(-h, LOBBY - 0.7, -0.4))
        if face:
            # The balcony over the doors: a blue edge, a grille of white links, four posts.
            j = F.long / 7
            a, b, out = -h + j * 2.3, h - j * 1.05, 3.3
            mid, wide = (a + b) / 2, b - a
            k.box(blue, (wide, 0.55, out), (mid, 3.75, out / 2), F)
            k.poly(warm, F(a, 3.74, out), F(b, 3.74, out), F(b, 3.74, 0), F(a, 3.74, 0))
            for y in (4.4, 5.35):
                k.box(steel, (wide, 0.06, 0.06), (mid, y, out - 0.05), F)
            for e in (a, b):
                for y in (4.4, 5.35):
                    k.box(steel, (0.06, 0.06, out), (e, y, out / 2), F)
            n = 84
            for i in range(n):
                s = a + wide * (i + 0.5) / n
                w = 0.13 if i % 2 else 0.2
                k.poly(steel, F(s + w, 4.46, out - 0.05), F(s - w, 4.46, out - 0.05), F(s - w * 0.35, 4.9, out - 0.05), F(s + w * 0.35, 4.9, out - 0.05))
                k.poly(steel, F(s + w * 0.35, 4.9, out - 0.05), F(s - w * 0.35, 4.9, out - 0.05), F(s - w, 5.36, out - 0.05), F(s + w, 5.36, out - 0.05))
            for i in range(5):
                k.box(warm, (0.45, 3.75, 0.45), (a + 0.6 + (wide - 1.2) * i / 4, 0, 2.2), F)
            # The low panels each side of it.
            k.box(steel, (j * 0.5, 4.2, 0.12), (-h + j * 2.0, 0, -0.1), F)
            # The grilles that close off the terrace in front.
            for e0, e1 in ((a - 1, a + 11), (b - 13, b - 2)):
                for y in (0.25, 1.2):
                    k.box(steel, (e1 - e0, 0.05, 0.05), ((e0 + e1) / 2, y, 7.5), F)
                for i in range(int((e1 - e0) / 0.55)):
                    s = e0 + 0.27 + i * 0.55
                    w = 0.2
                    k.poly(steel, F(s + w, 0.25, 7.5), F(s - w, 0.25, 7.5), F(s - w * 0.4, 0.72, 7.5), F(s + w * 0.4, 0.72, 7.5))
                    k.poly(steel, F(s + w * 0.4, 0.72, 7.5), F(s - w * 0.4, 0.72, 7.5), F(s - w, 1.22, 7.5), F(s + w, 1.22, 7.5))
                    k.poly(steel, F(s - w, 0.25, 7.46), F(s + w, 0.25, 7.46), F(s + w * 0.4, 0.72, 7.46), F(s - w * 0.4, 0.72, 7.46))
                    k.poly(steel, F(s - w * 0.4, 0.72, 7.46), F(s + w * 0.4, 0.72, 7.46), F(s + w, 1.22, 7.46), F(s - w, 1.22, 7.46))
    roof.poly(*[(x, LOBBY, z) for x, z in front][::-1])

    # The hall, the stage house, the fly tower over it, the workshops behind.
    ring = turned(FAN)
    high = lambda x: HALL - 2.6 * max(0.0, (x + 30) / 29.4)  # noqa: E731
    for p, q in zip(ring, ring[1:] + ring[:1]):
        F = edge(np.array(p), np.array(q))
        h = F.long / 2
        hp, hq = (high(p[0]), high(q[0])) if np.hypot(F(-h, 0)[0] - p[0], F(-h, 0)[2] - p[1]) < 0.01 else (high(q[0]), high(p[0]))
        ribs.poly(F(h, LOBBY - 0.1), F(-h, LOBBY - 0.1), F(-h, hp), F(h, hq))
        k.poly(white, F(h, hq - 0.2, 0.06), F(-h, hp - 0.2, 0.06), F(-h, hp + 0.3, 0.06), F(h, hq + 0.3, 0.06))
    roof.poly(*[(x, high(x), z) for x, z in ring if x <= -27][::-1])
    roof.poly(*[(x, high(x), z) for x, z in ring if x >= -28][::-1])
    mass(cast, rect(-0.7, 20.4, -18.9, 17.9), LOBBY - 0.1, STAGE)
    mass(cast, rect(6.0, 14.0, -11.4, 11.4), STAGE - 0.1, FLY)
    mass(slabs, rect(20.3, 45.7, -18.3, 17.9), LOBBY - 0.1, BACK)
    F = edge(np.array((-42.4, 11.3)), np.array((-42.4, -11.3)))
    F = F if F(0, 0, 1)[0] < -42.4 else edge(np.array((-42.4, -11.3)), np.array((-42.4, 11.3)))
    for s in (-8.4, -5, 0.5, 4.5, 8):
        k.box(dark, (2.3, 0.35, 0.06), (s, LOBBY + 0.55, 0.02), F)
    for x, z, w, l, y in ((30, 6, 4.5, 3, BACK), (37, -7, 3, 5, BACK), (26, -12, 2.4, 2.4, BACK), (-18, 4, 5, 2.4, HALL), (-20, -7, 2.6, 2.6, HALL), (-8, 0, 3, 7, HALL)):
        low = 3.0 if y == HALL else 0.0          # ( the hall's roof falls away under them )
        k.box(steel, (w, 1.7 + low, l), (x, y - low, z))
        k.box(dark, (w * 0.7, 0.12, l * 0.7), (x, y + 1.7, z))

    # The covered walk along its left: a thin white roof on posts.
    z0, z1 = -34.6, -25.8
    k.box(white, (74, 0.4, z1 - z0), (-10.5, 3.1, (z0 + z1) / 2))
    for i in range(13):
        for z in (z0 + 0.5, z1 - 1.0):
            k.box(white, (0.28, 3.1 - FOOT, 0.28), (-46.6 + i * 6.0, FOOT, z))

    skins = [s.solid("qe" + str(i)) for i, s in enumerate((ribs, slabs, glass, roof, cast)) if s.pts]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.4, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-20, 10, 0), 95, ((250, 4), (292, 6), (215, 30)), 900)

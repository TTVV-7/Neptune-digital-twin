"""Vancouver's Central Library for City Drive: Library Square's oval of paired columns with its open top floor, the long wall that sweeps round
its plaza, the glass concourse between the two, the garden on the roof and the rose concrete office tower that goes with them.
  python library.py OUT public-library [preview]    ( x 44.8 degrees from north, along Robson Street; that street z plus, West Georgia z minus )
Its outline is off OpenStreetMap, its heights off the public lidar ( y 0 is 22.5 m over the sea ); its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, rect, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, CLAY = -1.5, 0xcba390
MID, A, B, THICK = (-5.2, -5.3), 46.6, 34.0, 4.0              # the oval
TIERS = ((FOOT, 13.2), (13.2, 23.0), (23.0, 32.8), (32.8, 42.0))
BAY = 4.3
ARM = [(-73.5, -4.5), (-71.0, 0.6), (-67.6, 5.2), (-61.3, 13.4), (-53.4, 20.6), (-44.8, 26.7), (-34.7, 31.3), (-24.2, 35.1), (-15.6, 36.6), (-5.2, 37.8), (6.1, 37.1), (17.5, 34.7), (25.0, 31.9)]
CURVE = [(33.2, 23.2), (39.4, 18.8), (46.9, 12.3), (51.8, 6.3), (54.5, 3.0), (60.2, -5.8)]
SHOPS = [(-24.2, 35.1), (-25.2, 39.0), (-30.9, 37.4), (-36.1, 35.2), (-37.8, 38.9), (-43.2, 36.7), (-44.9, 39.1), (-50.3, 35.9), (-52.7, 39.2), (-56.6, 36.0), (-58.7, 38.1),
         (-73.4, 25.0), (-69.4, 20.8), (-73.1, 16.7), (-69.4, 13.2), (-72.7, 8.9), (-70.6, 7.6), (-74.0, 2.9), (-71.0, 0.6)]


def cast():
    """Rose concrete, cast in panels: a fine grain, joints, rain down it."""
    rnd = np.random.default_rng(31)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    t = 1 + 0.045 * noise((N, N), 3, 3, rnd) + 0.05 * noise((N, N), 70, 90, rnd) - 0.06 * np.clip(noise((N, N), 220, 9, rnd), 0, 1)
    t[(x % 256 < 2) | (y % 256 < 2)] *= 0.84
    return picture("lib_cast", np.clip(rgb(CLAY) * t[..., None], 0, 1), 0.85)


def belt():
    """The band over the columns, a bay long: three shallow squares in it."""
    rnd = np.random.default_rng(32)
    H, W = 128, 320
    y, x = np.mgrid[0:H, 0:W]
    t = 1 + 0.045 * noise((H, W), 3, 3, rnd) + 0.05 * noise((H, W), 40, 60, rnd)
    u, v = np.abs((x + 53) % 107 - 53), y - 72
    t[(u < 21) & (np.abs(v) < 21)] *= 0.93
    t[(u < 21) & (v > -21) & (v < -16)] *= 0.72
    t[(u < 21) & (v > 17) & (v < 21)] *= 1.1
    t[y < 12] *= 0.8
    return picture("lib_belt", np.clip(rgb(CLAY) * t[..., None], 0, 1), 0.85)


def lights():
    """Left: two tall windows of four by six panes. Right: two broad ones of six by four, bookshelves lit behind the lower."""
    N = 1024
    rnd = np.random.default_rng(33)
    c = np.ones((N, N, 3))

    def one(x0, x1, y0, y1, nx, ny, top, low, shelves=False):
        a = c[y0:y1, x0:x1]
        H, W = a.shape[:2]
        y, x = np.mgrid[0:H, 0:W]
        g = rgb(top) + (rgb(low) - rgb(top)) * np.clip(y / H, 0, 1)[..., None]
        tone = rnd.uniform(0.8, 1.2, (ny, nx))[np.minimum(y * ny // H, ny - 1), np.minimum(x * nx // W, nx - 1)]
        g = g * (tone * (1 + 0.12 * noise((H, W), 60, 60, rnd)))[..., None]
        if shelves:
            books = (y % 64 > 22) & (y > H * 0.35)
            hue = rnd.uniform(0.45, 1, (1, W // 5 + 1, 3)).repeat(5, 1)[:, :W] * rgb(0xa08a68)
            g = np.where(books[..., None], g * 0.55 + hue * 0.35, g)
            g[(np.abs(y - H * 0.12) < 5) & (x % 90 < 60)] = rgb(0xfff2d2)
        a[:] = g
        mx, my = (x * nx) % W, (y * ny) % H
        a[(mx < 5 * nx) | (my < 5 * ny) | (x < 9) | (x > W - 10) | (y < 9) | (y > H - 10)] = rgb(0x2c2f2f)
        a[(y < 20) | (x < 8)] *= 0.55

    one(0, 256, 0, N, 4, 6, 0x8fb0c6, 0x35485a)
    one(256, 512, 0, N, 4, 6, 0x6d8797, 0x27333c)
    one(512, N, 0, 512, 6, 4, 0x7f9cab, 0x33434c)
    one(512, N, 512, N, 6, 4, 0x4a5a60, 0x3a3630, True)
    return picture("lib_lights", np.clip(c, 0, 1), 0.2)


def garden():
    """Sedum and grasses in drifts, blue over green."""
    rnd = np.random.default_rng(34)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    t = np.sin((y + 26 * np.sin(x / N * 2 * math.pi)) / N * 2 * math.pi * 2) + 0.7 * noise((N, N), 40, 60, rnd)
    c = np.where((t > 0.35)[..., None], rgb(0x7f9f86), rgb(0x5d8248)) * (1 + 0.16 * noise((N, N), 5, 5, rnd))[..., None]
    return picture("lib_sedum", np.clip(c, 0, 1), 1.0)


def roofing():
    """A roof of glass between beams, 6 m of it."""
    rnd = np.random.default_rng(35)
    N = 256
    y, x = np.mgrid[0:N, 0:N]
    c = rgb(0x5f7f8c) * (1 + 0.15 * noise((N, N), 70, 70, rnd))[..., None]
    c[(x % 64 < 4) | (y % 64 < 4)] = rgb(0xb9c2c2)
    return picture("lib_skylight", np.clip(c, 0, 1), 0.25)


def smooth(points, step):
    """A curve through points, every so many metres."""
    p = [np.array(q, float) for q in points]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out += [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in np.linspace(0, 1, 12, endpoint=False)]
    out = np.array(out + [p[-2]])
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(out, axis=0).T))])
    n = max(1, round(s[-1] / step))
    return [tuple(float(np.interp(s[-1] * i / n, s, out[:, j])) for j in (0, 1)) for i in range(n + 1)]


def beside(line, by):
    """A line's own copy so far to the right of it."""
    out = []
    for i, p in enumerate(line):
        a, b = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]
        t = np.array((b[0] - a[0], b[1] - a[1])) / math.dist(a, b)
        out.append((p[0] - t[1] * by, p[1] + t[0] * by))
    return out


def build(name):
    k = Painted()
    rnd = np.random.default_rng(7)
    wall, band, pane = Skin(cast(), 6.4), Skin(belt(), 1.0), Skin(lights(), 1.0)
    green, sky = Skin(garden(), 26.0), Skin(roofing(), 6.0)
    top = Skin(picture("lib_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x8d8780) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    leaf2 = mat("lib_leaf_dark", 0x5b8536, 0.9)
    frame, leaf, trunk, lamp = mat("lib_frame", 0x3a4040, 0.5), mat("lib_leaf", 0x6f963c, 0.9), mat("lib_trunk", 0x5a4838, 0.9), mat("lib_lamp", 0xf5eeda, 0.4)

    def flat(F, s0, s1, y0, y1, d=0.0):
        if s1 - s0 > 0.01 and y1 - y0 > 0.01:
            wall.poly(F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d))

    def tall(F, s0, s1, y0, y1, d):
        i = int(rnd.integers(2))
        sheet(pane, F, s0, s1, y0, y1, d, i / 4 + 0.001, (i + 1) / 4 - 0.001, 0.001, 0.999)

    def broad(F, s0, s1, y0, y1, d, j=0):
        sheet(pane, F, s0, s1, y0, y1, d, 0.501, 0.999, 0.501 - 0.5 * j, 0.999 - 0.5 * j)

    def course(F, y0, y1, holes, deep=0.55, glass=True):
        """A strip of wall with openings its whole height."""
        at = -F.long / 2
        for s, w in holes:
            l, r = s - w / 2, s + w / 2
            flat(F, at, l, y0, y1)
            wall.poly(F(l, y0, 0), F(l, y0, -deep), F(l, y1, -deep), F(l, y1, 0))
            wall.poly(F(r, y0, -deep), F(r, y0, 0), F(r, y1, 0), F(r, y1, -deep))
            wall.poly(F(l, y1, 0), F(l, y1, -deep), F(r, y1, -deep), F(r, y1, 0))
            wall.poly(F(r, y0, 0), F(r, y0, -deep), F(l, y0, -deep), F(l, y0, 0))
            if glass:
                tall(F, l, r, y0, y1, -deep)
            at = r
        flat(F, at, F.long / 2, y0, y1)

    def front(F, y0, y1, ground=1.4):
        """The wall the sweep and the tower share: shops under tall piers, then a row of small squares and one of tall windows, over and over."""
        n = max(0, round((F.long - 0.6) / BAY)) if F.long > 3 else 0
        holes = [((i - (n - 1) / 2) * F.long / max(n, 1), 1.95) for i in range(n)]
        at = y0
        rows = [(ground, 10.6)] + [(14.4 + 8.0 * i, 19.6 + 8.0 * i) for i in range(7)] if y0 < 1 else [(y0 + 1.7, y1 - 1.3)] if y1 - y0 > 5 else []
        for i, (a, b) in enumerate(rows):
            if b > y1 - 1.0 or not n:
                continue
            flat(F, -F.long / 2, F.long / 2, at, a)
            wide = [(s, 2.7) for s, w in holes] if i == 0 and y0 < 1 else holes
            course(F, a, b, wide, 0.9 if i == 0 and y0 < 1 else 0.55)
            at = b
        flat(F, -F.long / 2, F.long / 2, at, y1)
        for i in range(12):
            y = 12.5 + 8.0 * i if y0 < 1 else y0 + (0.35 if rows else 1.2)
            if y > y0 + 0.2 and y < y1 - 1.4 and (i == 0 or y0 < 1):
                for s, w in holes:
                    for q in (-0.25, 0.25):
                        c = s + q * F.long / n
                        sheet(pane, F, c - 0.45, c + 0.45, y, y + 0.95, 0.025, 0.27, 0.30, 0.10, 0.13)
                        bar(wall, F, c - 0.5, c + 0.5, y - 0.1, y, 0, 0.09, False)

    def lid(skin, ring, y):
        skin.poly(*[(x, y, z) for x, z in reversed(ring)])

    def block(ring, y0, y1, drop=0.8):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            front(F, y0, y1)
            bar(wall, F, -F.long / 2, F.long / 2, y1 - 0.02, y1 + drop, -0.35, 0.0, False)
        lid(top, ring, y1)

    # ---- The oval.
    spot = lambda t, r=0.0: (MID[0] + math.cos(t) * (A - r), MID[1] + math.sin(t) * (B - r))  # noqa: E731

    def arc(t0, t1, step, r=0.0):
        t = np.linspace(t0, t1, 400)
        s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(np.cos(t) * A), np.diff(np.sin(t) * B)))])
        n = round(s[-1] / step)
        return [spot(float(np.interp(s[-1] * i / n, s, t)), r) for i in range(n + 1)]

    def post(F, s, d, y0, y1, r=0.6, n=10):
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            p, q = (s + math.cos(a) * r, d + math.sin(a) * r), (s + math.cos(b) * r, d + math.sin(b) * r)
            wall.poly(F(q[0], y0, q[1]), F(p[0], y0, p[1]), F(p[0], y1, p[1]), F(q[0], y1, q[1]))

    for t0, t1 in ((-129.6, -50.4), (138.9, 223.3), (-42.6, 39.6)):
        line = arc(math.radians(t0), math.radians(t1), 6.0)
        n = len(line) - 1
        for i in range(n):
            F = edge(line[i], line[i + 1])
            h = F.long / 2
            for j, (y0, y1) in enumerate(TIERS):
                low = y1 - 2.35
                bar(wall, F, -h - 0.02, h + 0.02, low, y1, -THICK, 0.0)
                sheet(band, F, -h, h, low + 0.05, y1 - 0.3, 0.03, 0, 1, 0, 1)
                bar(wall, F, -h - 0.04, h + 0.04, y1 - 0.32, y1 + 0.06, -0.3, 0.42)
                if j < 3:
                    broad(F, -h + 0.75, h - 0.75, (3.2 if j == 0 else y0) + 0.1, low, -1.5 if j else -THICK + 0.1, 1 if j == 0 else 0)
                if j == 3:
                    k.pipe(frame, [F(-h, y0 + 1.1, -1.3), F(h, y0 + 1.1, -1.3)], 0.05, 4)
                for e in ((-h, h) if i == n - 1 else (-h,)):
                    end = 0.75 if e < 0 and i == 0 else -0.75 if e > 0 else 0.0
                    for q in (-0.7, 0.7):
                        post(F, e + q + end * 1.3, -0.72, y0, low)
                    c = e + end * 1.3
                    bar(wall, F, c - 0.62, c + 0.62, y0, low, -THICK, -1.45, False)
    # Behind it the reading galleries' glass, right round, and their glass roof.
    inner = [spot(2 * math.pi * i / 40, THICK + 0.05) for i in range(40)]
    for a, b in zip(inner, inner[1:] + inner[:1]):
        F = edge(a, b)
        for j, (y0, y1) in enumerate(((FOOT, 13.2), (13.2, 23.0), (23.0, 32.0))):
            broad(F, -F.long / 2, F.long / 2, y0, y1, 0, 1 if j == 0 else 0)
    lid(sky, inner, 32.0)

    # ---- The box of books, with its garden.
    def crate(ring, y0, y1, roof):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            n = max(1, round(F.long / 6.1))
            for i in range(n):
                s0, s1 = -F.long / 2 + F.long * i / n, -F.long / 2 + F.long * (i + 1) / n
                broad(F, s0 + 0.35, s1 - 0.35, y0, y1 - 0.9, 0.03)
            flat(F, -F.long / 2, F.long / 2, y0, y1)
            bar(wall, F, -F.long / 2, F.long / 2, y1 - 0.02, y1 + 0.9, -0.4, 0.0, False)
        lid(roof, ring, y1)

    crate(rect(-35.3, 25.6, -27.0, 16.5), 31.5, 37.0, green)
    crate(rect(-35.3, 25.6, -19.3, 4.0), 36.5, 41.2, green)
    crate(rect(13.0, 25.0, 1.5, 10.5), 36.5, 43.6, top)
    k.turned(frame, [(4.0, 41.0), (4.0, 43.6)], 20, (-12.0, 0, -4.6))
    lid(top, [(-12.0 + 4 * math.cos(2 * math.pi * i / 20), -4.6 + 4 * math.sin(2 * math.pi * i / 20)) for i in range(20)], 43.6)
    k.box(frame, (26.0, 0.7, 2.0), (-14.0, 41.2, -13.0))
    for z in (-23.4, 13.4):
        for i in range(9):
            x = -32.0 + 6.6 * i
            if z > 0 and x > 10:
                continue
            r = 1.9 + 0.5 * rnd.random()
            k.pipe(trunk, [(x, 37.0, z), (x, 39.0, z)], 0.12, 5)
            for j in range(4):
                a = 1.57 * j + i
                k.ball(leaf if (i + j) % 3 else leaf2, r * 0.62, (x + math.cos(a) * r * 0.5, 38.2 + r * (0.6 + 0.3 * (j % 2)), z + math.sin(a) * r * 0.5), (1.1, 0.9, 1), 7, 5)

    # ---- The sweeping wall.
    out = smooth(ARM, BAY * 2)
    inn = beside(out, -THICK)
    for a, b in zip(out[::-1], out[::-1][1:]):
        front(edge(a, b), FOOT, 33.0)
    for a, b in zip(inn, inn[1:]):
        if a[0] < -40:
            front(edge(a, b), FOOT, 33.0)
    for (a, b), (c, d) in zip(zip(out, out[1:]), zip(inn, inn[1:])):
        top.poly((a[0], 33.0, a[1]), (b[0], 33.0, b[1]), (d[0], 33.0, d[1]), (c[0], 33.0, c[1]))
    # ( Its end on the plaza: two piers and, between them, arches one over another. )
    F = edge(out[0], inn[0])
    h, r = F.long / 2, F.long / 2 - 0.85
    for q in (-1, 1):
        a, b = sorted((q * h, q * r))
        flat(F, a, b, FOOT, 35.2)
        wall.poly(*([F(q * r, y, d) for y, d in ((FOOT, 0), (FOOT, -2.6), (35.2, -2.6), (35.2, 0))][::-q]))
        a, b = sorted((q * h, q * (r + 0.0)))
        bar(wall, F, a, b, 32.0, 35.2, -2.6, 0.0)
    flat(F, -r, r, FOOT, 33.0, -2.6)
    for y0, y1 in ((FOOT, 13.0), (13.0, 23.4), (23.4, 34.2)):
        s = y1 - 1.2 - r
        pts = [(r * math.cos(math.pi * i / 10), s + r * math.sin(math.pi * i / 10)) for i in range(11)]
        for a, b in zip(pts, pts[1:]):
            wall.poly(F(a[0], a[1], -0.3), F(b[0], b[1], -0.3), F(b[0], y1, -0.3), F(a[0], y1, -0.3))
            wall.poly(F(a[0], a[1], -0.3), F(a[0], a[1], -1.4), F(b[0], b[1], -1.4), F(b[0], b[1], -0.3))
        wall.poly(F(-r, y1, -0.3), F(-r, y1, -1.4), F(r, y1, -1.4), F(r, y1, -0.3))
        bar(wall, F, -r, r, y1, y1 + 0.35, -1.4, -0.15, False)

    # ---- The concourse: a glass roof from the sweep to the library, glass at both ends.
    near = [p for p in inn if p[0] > -46]
    for a, b in zip(near, near[1:]):
        c, d = (max(-36.0, min(25.6, a[0] * 0.84)), 15.5), (max(-36.0, min(25.6, b[0] * 0.84)), 15.5)
        sky.poly((a[0], 32.9, a[1]), (b[0], 32.9, b[1]), (d[0], 32.9, d[1]), (c[0], 32.9, c[1]))
        k.pipe(frame, [(a[0], 33.0, a[1]), (c[0], 33.0, c[1])], 0.2, 4)
    for a, b in (((-43.5, 23.6), (-39.6, 17.0)), ((30.0, 16.8), (34.0, 24.4))):
        F = edge(a, b)
        for y0, y1 in ((FOOT, 8.0), (8.0, 16.0), (16.0, 24.0), (24.0, 33.2)):
            broad(F, -F.long / 2, F.long / 2, y0, y1, 0)
        bar(wall, F, -F.long / 2, F.long / 2, 32.9, 33.6, -1.0, 0.1)
    sky.poly((30.0, 32.9, 16.8), (24.0, 32.9, 15.5), (25.0, 32.9, 31.0), (34.0, 32.9, 24.4))

    # ---- The shops under the sweep on the street corner, and the terrace over them.
    ring = SHOPS + [p for p in out if -66 < p[0] < -28]
    for a, b in zip(SHOPS, SHOPS[1:]):
        F = edge(a, b)
        n = max(1, round(F.long / 4.5))
        for i in range(n):
            s0, s1 = -F.long / 2 + F.long * i / n, -F.long / 2 + F.long * (i + 1) / n
            broad(F, s0 + 0.12, s1 - 0.12, FOOT, 7.6, 0.03, 1)
        flat(F, -F.long / 2, F.long / 2, FOOT, 9.4)
    lid(top, ring, 9.4)
    part = [p for p in out if -70 < p[0] < -34]
    far = beside(part, 9.5)
    ring = far[::-1] + part
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        if i < len(far):
            F = edge(a, b)
            flat(F, -F.long / 2, F.long / 2, 9.0, 21.4)
            n = max(1, round(F.long / 4.5))
            for j in range(n):
                s0, s1 = -F.long / 2 + F.long * j / n, -F.long / 2 + F.long * (j + 1) / n
                for y in (10.2, 14.2, 17.8):
                    broad(F, s0 + 0.4, s1 - 0.4, y, y + 2.5, 0.03)
    F = edge(part[-1], far[-1])
    flat(F, -F.long / 2, F.long / 2, 9.0, 21.4)
    lid(top, ring, 21.4)

    # ---- The office tower, its hollow side carrying the sweep's curve on.
    hollow = smooth(CURVE, BAY * 2)
    block(hollow + [(64.6, -3.7), (73.7, -3.3), (73.9, 39.2), (30.9, 39.1), (31.2, 29.0)], FOOT, 71.5)
    block(hollow[:-3] + [(54.0, 8.9), (64.4, 9.0), (64.6, -3.7), (73.7, -3.3), (73.9, 39.2), (30.9, 39.1), (31.2, 29.0)], 71.5, 79.0)
    block(hollow[:-3] + [(54.0, 8.9), (53.8, 19.4), (45.9, 19.5), (45.6, 30.1), (31.2, 30.0)], 79.0, 82.6)
    block([(53.9, 11.9), (73.75, 11.9), (73.85, 24.4), (67.7, 24.4), (58.7, 33.6), (58.8, 39.15), (30.9, 39.1), (31.2, 30.2), (45.6, 30.1), (45.9, 19.5), (53.7, 19.4)], 79.0, 87.6)
    block([(64.6, -3.7), (73.7, -3.3), (73.75, 9.2), (64.4, 9.0)], 79.0, 87.6)
    ring = [(23.0, 27.0), (32.6, 22.0), (31.2, 30.5), (25.2, 32.2)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        for i in range(9):
            broad(F, -F.long / 2, F.long / 2, 7.2 * i, 7.2 * i + 7.2, 0)
    lid(top, ring, 64.8)

    # Globe lamps along the plaza's side of the sweep.
    for a, b in zip(inn, inn[1:]):
        if a[0] < -44:
            F = edge(a, b)
            for s in (-F.long / 4 - BAY / 4, F.long / 4 + BAY / 4 - 0.6):
                k.pipe(frame, [F(s, 10.0, 0), F(s, 9.8, 1.3)], 0.05, 4)
                k.ball(lamp, 0.32, F(s, 9.6, 1.35), segs=8, rings=6)

    skins = [skin.solid("lib" + str(i)) for i, skin in enumerate((wall, band, pane, green, sky, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 28, 0), 170, ((210, 14), (330, 14), (120, 14), (0, 45)), 900)

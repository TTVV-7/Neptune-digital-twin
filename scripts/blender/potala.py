"""The Potala Palace for City Drive: the Red Palace on its sloping white wall, the White Palace and its bastions, golden
roofs, stairs up a dry hill.
  python potala.py OUT id [preview]    ( x east, z south, metres from 29.657981, 91.11731; heading 90 in icon-places.js: it
stands on the summit and brings the hill under its walls ) Plan from OpenStreetMap, heights measured from photos looked at only;
the limewash, windows and hillside are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb, solid  # noqa: E402

WALLS = (-108, -26, 172, 26)                                                                        # x0, z0, x1, z1: what the hilltop carries


def wash(name, colour, streak, seed, depth):
    """Limewash thrown at the wall by the bucket: it runs down in streaks, over rough stone."""
    N = 768
    rnd = np.random.default_rng(seed)
    c = np.ones((N, N, 3)) * rgb(colour)
    run = np.clip(0.7 * noise((N, N), 150, 9, rnd) + 0.5 * noise((N, N), 60, 30, rnd), 0, 1)
    c += (rgb(streak) - c) * (depth * run)[..., None]
    rough = noise((N, N), 5, 11, rnd)
    c *= (1 + 0.035 * rough + 0.03 * noise((N, N), 1.5, 1.5, rnd) + 0.03 * (np.roll(rough, 2, 0) - rough))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.95)


def opening():
    """One window: black surround, a short white curtain, a lattice."""
    H, W = 128, 96
    y, x = np.mgrid[0:H, 0:W]
    c = np.ones((H, W, 3)) * rgb(0x1d1a1a)
    inner = (x > 20) & (x < 76) & (y > 12) & (y < 112)
    c[inner] = rgb(0x39404a)
    c[inner & ((np.abs(x - 48) < 3) | (np.abs(y - 62) < 3) | (np.abs(y - 88) < 2) | (np.abs(x - 34) < 2) | (np.abs(x - 62) < 2))] = rgb(0x6d3a2a)
    c[(x > 14) & (x < 82) & (y > 8) & (y < 34)] = rgb(0xe9e5da)
    c[(x > 14) & (x < 82) & (y > 28) & (y < 34)] = rgb(0x9c3a30)
    return picture("pt_window", c, 0.8)


def hillside():
    N = 1024
    rnd = np.random.default_rng(1645)
    big, fine = noise((N, N), 70, 50, rnd), noise((N, N), 9, 7, rnd)
    c = np.ones((N, N, 3)) * rgb(0x9a8262)
    c += (rgb(0x7d776c) - c) * np.clip(big + 0.5 * fine, 0, 1)[..., None]
    shrub = np.clip(3 * (noise((N, N), 14, 14, rnd) + 0.5 * noise((N, N), 90, 90, rnd) - 0.35), 0, 1)
    c += (rgb(0x5c5f3a) - c) * (0.8 * shrub)[..., None]
    c *= (1 + 0.14 * fine + 0.10 * noise((N, N), 2, 2, rnd) + 0.25 * (np.roll(fine, 3, 0) - fine))[..., None]
    return picture("pt_hillside", np.clip(c, 0, 1), 1.0)


def hill(x, z):
    """How high the hill is, from the summit."""
    x0, z0, x1, z1 = WALLS
    away = math.hypot(max(x0 - x, 0, x - x1), max(z0 - z, 0, z - z1))
    crag = 2.6 * math.sin(x * 0.115 + z * 0.06) + 1.8 * math.sin(x * 0.23 - z * 0.17 + 1) + 1.1 * math.sin(x * 0.41 + z * 0.37)
    top = -8 if x < -60 else -8 - min(1, (x + 60) / 200) * 14
    return top - 0.60 * away + crag * min(1, away / 18)


def build(name):
    k = Painted()
    white, red = Skin(wash("pt_limewash", 0xf0ebdf, 0xc9b99c, 1, 0.55), 14.0), Skin(wash("pt_ochre_red", 0x81291f, 0x55201c, 2, 0.6), 12.0)
    yellow, ground = mat("pt_yellow", 0xd59a35, 0.9), Skin(hillside(), 60.0)
    frieze, line, roof = mat("pt_frieze", 0x4b1c1a, 0.95), mat("pt_line", 0xe9e3d5, 0.9), mat("pt_flat_roof", 0xb3a48c, 0.95)
    gold, lintel = mat("pt_gold", 0xe2ab35, 0.38, 0.12), mat("pt_lintel", 0x7a2b22, 0.9)
    pts, at, faces = [], [], []

    def pane(*q):
        i = len(pts)
        pts.extend(q)
        at.extend([(0, 0), (1, 0), (1, 1), (0, 1)])
        faces.append((i, i + 1, i + 2, i + 3))

    def block(wall, x0, x1, z0, z1, top, foot=-30, batter=0.06, rows=(4.6, 9.0, 13.4), step=4.4, high=2.5, sides="snew", band=2.2, first=0.0):
        """Leaning walls, rows of black-framed windows (metres down from the top), a dark frieze between white lines."""
        d = (top - foot) * batter
        low = [(x0 - d, foot, z0 - d), (x1 + d, foot, z0 - d), (x1 + d, foot, z1 + d), (x0 - d, foot, z1 + d)]
        up = [(x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1)]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(wall, low[j], low[i], up[i], up[j])
        k.poly(roof, *[(x, top - 0.5, z) for x, _, z in up[::-1]])
        cx, cz, w, l = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
        for m, a, b, more in ((frieze, top - band, top - 0.3, 0.5), (line, top - band - 0.35, top - band, 0.9), (line, top - 0.3, top + 0.1, 1.1)):
            for s in (-1, 1):
                k.box(m, (w + more, b - a, 0.9), (cx, a, cz + s * (l / 2 - 0.45 + more / 2)))
                k.box(m, (0.9, b - a, l + more), (cx + s * (w / 2 - 0.45 + more / 2), a, cz))
        for side in sides:
            long = w if side in "sn" else l
            n = max(1, round((long - 2) / step))
            for down in rows:
                y = top - down - high + 1.4
                out = (top - y) * batter + 0.12
                for i in range(n):
                    s = -long / 2 + 1 + (long - 2) * (i + 0.5) / n
                    p = {"s": lambda a, b, o=0: (cx + s + a, b, z1 + out + o), "n": lambda a, b, o=0: (cx - s - a, b, z0 - out - o),
                         "e": lambda a, b, o=0: (x1 + out + o, b, cz - s - a), "w": lambda a, b, o=0: (x0 - out - o, b, cz + s + a)}[side]
                    e = batter * high
                    pane(p(-1.15, y), p(1.15, y), p(0.85, y + high, -e), p(-0.85, y + high, -e))
                    k.poly(lintel, p(-1.15, y + high, 0.55), p(1.15, y + high, 0.55), p(1.15, y + high + 0.35, 0.45), p(-1.15, y + high + 0.35, 0.45))
                    k.poly(line, p(-1.15, y + high + 0.35, 0.45), p(1.15, y + high + 0.35, 0.45), p(1.15, y + high + 0.5, -e), p(-1.15, y + high + 0.5, -e))

    def golden(cx, cz, y, w, d):
        """A gilded roof, its eaves swept up at the corners."""
        k.box(red, (w * 1.45, 3.4, d * 1.45), (cx, y - 0.5, cz))
        y += 2.6
        rings = []
        for t, h in ((1.0, 0.0), (0.80, 0.55), (0.60, 1.4), (0.44, 2.6), (0.34, 3.8)):
            a, b = w * (0.42 + 0.58 * (t - 0.34) / 0.66), d * (t - 0.34) / 0.66 + 0.12
            up = 0.9 if t == 1.0 else 0.0
            rings.append([(cx + u * a, y + h + q * up, cz + v * b) for u, v, q in ((-1, 1, 1), (-0.6, 1, 0), (0.6, 1, 0), (1, 1, 1), (1, 0.5, 0), (1, -0.5, 0), (1, -1, 1), (0.6, -1, 0), (-0.6, -1, 0), (-1, -1, 1), (-1, -0.5, 0), (-1, 0.5, 0))])
        for lo, hi in zip(rings, rings[1:]):
            for i in range(12):
                j = (i + 1) % 12
                k.poly(gold, lo[i], lo[j], hi[j], hi[i])
        k.poly(gold, *rings[0][::-1])
        k.box(gold, (w * 0.9, 0.5, 0.5), (cx, y + 3.7, cz))
        for x, s in ((cx - w * 0.42, 0.8), (cx, 1.2), (cx + w * 0.42, 0.8)):
            k.turned(gold, [(0.55 * s, 0), (0.75 * s, 0.6 * s), (0.3 * s, 1.1 * s), (0.4 * s, 1.5 * s), (0.05, 2.6 * s)], 8, at=(x, y + 4.1, cz))

    def banner(x, y, z):
        k.turned(gold, [(0.35, 0), (0.35, 0.4), (0.62, 0.5), (0.55, 2.0), (0.7, 2.1), (0.05, 2.7)], 8, at=(x, y, z))

    def tower(x, z, r, top, foot, m=white):
        k.turned(m, [(r * 1.22, foot), (r, top - 2.4)], 24, at=(x, 0, z))
        k.turned(frieze, [(r + 0.25, top - 2.4), (r + 0.25, top - 0.4)], 24, at=(x, 0, z))
        k.turned(line, [(r + 0.45, top - 2.8), (r + 0.45, top - 2.4), (r + 0.2, top - 2.4)], 24, at=(x, 0, z))
        k.turned(line, [(r + 0.55, top - 0.4), (r + 0.55, top), (0.1, top)], 24, at=(x, 0, z))

    three, two, one = (4.6, 9.0, 13.4), (4.6, 9.0), (4.6,)
    # the Red Palace, and the great white wall it stands on
    block(red, -29, 24, -20, 14, 56, foot=15, batter=0.10, rows=(5.0, 9.4, 13.8, 18.2, 22.6, 27.0, 31.4), step=5.2)
    for i in range(7):                                                                                 # its middle bays: balconies one over another
        y = 56 - 7.2 - i * 4.4
        out = 14 + (56 - y) * 0.10
        for x in (-6.4, -2.2, 2.0):
            k.box(frieze, (3.9, 3.3, 1.3), (x, y, out + 0.3))
            pane((x - 1.7, y + 0.2, out + 1.0), (x + 1.7, y + 0.2, out + 1.0), (x + 1.7, y + 3.0, out + 1.0), (x - 1.7, y + 3.0, out + 1.0))
        k.box(line, (13.2, 0.35, 2.4), (-2.2, y + 3.4, out + 0.4))
    for x in (-27, -18, -9, 5, 14, 22):
        k.box(gold, (1.1, 1.1, 0.2), (x, 54.2, 14.3))
        banner(x, 56.1, 13.4)
    block(white, -40, 13, 8, 24, 21, batter=0.13, rows=one, sides="sew")
    block(white, 13, 46, 4, 26, 33, batter=0.11, rows=three, sides="sew")
    block(yellow, 22, 47, -14, 6, 45, foot=20, batter=0.02, rows=two, sides="sne")
    block(red, -50, -29, -18, 8, 49, foot=10, rows=(4.6, 9.0, 13.4, 17.8))
    for cx, cz, y, w, d in ((-19, -8, 56, 7.5, 5.2), (-1, -11, 57.5, 9, 6), (15, -7, 56, 7, 5), (-9, 4, 56, 5, 3.8), (8, 5, 56, 4.8, 3.6), (-39, -5, 49, 5.5, 4)):
        golden(cx, cz, y, w, d)
    # the White Palace, east of it
    block(white, 54, 92, -24, 8, 51, foot=0, rows=(4.6, 9.0, 13.4, 17.8, 22.2))
    block(red, 60, 86, -20, 4, 55.5, foot=48, batter=0.02, rows=one)
    golden(73, -8, 55.5, 6.5, 4.8)
    block(white, 44, 84, 2, 22, 24, batter=0.08, rows=three, sides="se")
    block(white, 84, 122, -20, 16, 37, batter=0.08, rows=(4.6, 9.0, 13.4, 17.8))
    block(white, 118, 150, -16, 22, 36, batter=0.13, rows=three, step=5.0)
    block(red, 146, 164, -22, 6, 39, foot=20, rows=three)
    tower(156, 6, 13, 21, -36)
    block(white, 158, 178, -10, 22, 8, foot=-60, batter=0.10, rows=two)
    block(white, 164, 196, -26, -8, 17, foot=-62, rows=two)
    # the west wing, stepping down along the ridge
    block(yellow, -64, -50, -16, 4, 40, foot=15, batter=0.02, rows=two)
    block(white, -92, -62, -16, 6, 41, foot=5, rows=three)
    tower(-99, -6, 7.5, 41, 0)
    block(white, -96, -38, -4, 16, 30, foot=-20, rows=three, sides="swe")
    block(white, -88, -44, 12, 24, 21, foot=-28, batter=0.08, rows=three, sides="swe")
    block(white, -140, -88, -2, 26, 20, foot=-30, batter=0.08, rows=two)
    for x0, x1, z0 in ((-74, -48, 34), (58, 84, 62), (-126, -84, 72), (36, 60, 92), (-40, -14, 96), (110, 140, 70)):  # houses on the slope
        top = hill((x0 + x1) / 2, z0 + 10) + 10.5
        block(white, x0, x1, z0, z0 + 10, top, foot=top - 24, rows=two, band=1.6)

    # the hill, dry grass and crag
    step = 9
    grid = lambda i, j: (-186 + i * step, hill(-186 + i * step, -108 + j * step), -108 + j * step)
    P = [grid(i, j) for j in range(31) for i in range(47)]
    F = [(j * 47 + i, (j + 1) * 47 + i, (j + 1) * 47 + i + 1, j * 47 + i + 1) for j in range(30) for i in range(46)]
    F = [f for f in F if not all(WALLS[0] + 10 < P[i][0] < WALLS[2] - 10 and -14 < P[i][2] < 14 for i in f)]
    slope = solid("hill", P, F, ground.m, lambda p: np.stack([p[:, 0] / 60, -np.abs(p[:, 2]) * 1.3 / 60], 1), 50)

    def flight(a, b, wide=6.0):
        """A ramp of broad steps between white walls that step down with it, on the hillside."""
        long = math.dist(a, b)
        n = round(long / 4.2)
        tx, tz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        spot = lambda s, o: (a[0] + tx * s - tz * o, a[1] + tz * s + tx * o)
        hs = [max(hill(*spot(long * (i + 0.5) / n, o)) for o in (-wide / 2, 0, wide / 2)) + 1.0 for i in range(n)]
        hs = [sum(hs[max(0, i - 2):i + 3]) / len(hs[max(0, i - 2):i + 3]) for i in range(n)]
        for i, y in enumerate(hs):
            s0, s1 = long * i / n, long * (i + 1) / n
            for q in range(3):
                e0, e1 = s0 + (s1 - s0) * q / 3, s0 + (s1 - s0) * (q + 1) / 3
                yy = y + ((hs[min(i + 1, n - 1)] - y) * q / 3)
                (p, r), (u, v) = [(spot(e0, o), spot(e1, o)) for o in (-wide / 2, wide / 2)]
                k.poly(roof, (p[0], yy, p[1]), (u[0], yy, u[1]), (v[0], yy, v[1]), (r[0], yy, r[1]))
            for o in (-wide / 2, wide / 2):
                c = spot((s0 + s1) / 2, o)
                turn = lambda s, h, d: (c[0] + tx * s - tz * d, h, c[1] + tz * s + tx * d)
                w = (s1 - s0) / 2 + 0.05
                for m, lo, hi, t in ((white, y - 9, y + 1.9, 0.5), (frieze, y + 1.9, y + 2.4, 0.7)):
                    ring = [(-w, -t), (w, -t), (w, t), (-w, t)]
                    for (s_, d_), (s2, d2) in zip(ring, ring[1:] + ring[:1]):
                        k.poly(m, turn(s2, lo, d2), turn(s_, lo, d_), turn(s_, hi, d_), turn(s2, hi, d2))
                    k.poly(m, *[turn(s_, hi, d_) for s_, d_ in ring[::-1]])

    flight((-42, 36), (30, 80))
    flight((30, 80), (6, 112))
    flight((52, 36), (150, 50))
    flight((150, 50), (84, 92))
    flight((84, 92), (112, 124))
    flight((-108, 40), (-146, 66), 5.0)
    windows = solid("windows", pts, faces, opening(), lambda _: np.array(at, float), 20)
    node = join([white.solid("white"), red.solid("red"), windows, slope, k.node("solid", ground=False)], name)
    shade(node, 8.0, 0.5, 24, False)                                                                 # ( most of it is below the summit: no ground at 0 )
    return node


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/pt", (15, 0, 0), 230, [(0, 6), (300, 14), (55, 25)], 1100)
    export(os.path.join(out, name + ".glb"), [node])

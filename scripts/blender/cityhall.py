"""Vancouver City Hall for City Drive: the white stone tower of 1936, stepping up in blocks from three floors to twelve, dark fluted panels between
its windows, a carved key pattern under each roof line, and a clock of red neon bars on all four sides.
  python cityhall.py OUT vancouver-city-hall [preview]    ( x east, its front on 12th Avenue z plus; y 0 the ground round it )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, lit, rect, sheet  # noqa: E402
from grand import ashlar  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import TAU, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE = [(-38.3, -7.6), (-34.6, -7.6), (-34.6, -12.0), (-30.3, -12.0), (-30.3, -15.5), (-15.3, -15.5), (-15.3, -11.8), (15.0, -11.8), (15.0, -15.5), (30.7, -15.5),
        (30.7, -12.0), (34.7, -12.0), (34.7, -7.5), (38.3, -7.5), (38.3, 8.4), (34.6, 8.4), (34.6, 11.7), (30.2, 11.7), (30.2, 14.9), (14.9, 14.9), (14.9, 11.9), (7.8, 11.9),
        (7.8, 18.7), (-7.8, 18.7), (-7.8, 12.0), (-15.4, 12.0), (-15.4, 14.9), (-30.4, 14.9), (-30.4, 11.6), (-34.6, 11.6), (-34.6, 7.2), (-38.3, 7.2)]
TOWER = [(-7.7, -8.3), (-5.0, -8.3), (-5.0, -10.1), (5.0, -10.1), (5.0, -8.3), (7.7, -8.3), (7.7, -5.4), (8.15, -5.4), (8.15, 3.9), (7.7, 3.9),
         (7.7, 6.8), (5.0, 6.8), (5.0, 8.9), (-5.0, 8.9), (-5.0, 6.8), (-7.7, 6.8), (-7.7, 3.9), (-8.15, 3.9), (-8.15, -5.4), (-7.7, -5.4)]
FLOORS = (2.7, 6.2, 9.7)                                      # the middles of the windows on the three lower floors
DEEP = 0.42


def lights():
    """Eight sash windows in green frames over a dark fluted panel and a white one."""
    H, W = 768, 1024
    rnd = np.random.default_rng(21)
    c = np.ones((H, W, 3))
    for i in range(8):
        a = c[0:384, 128 * i:128 * (i + 1)]
        y, x = np.mgrid[0:384, 0:128]
        g = rgb(0x788d9a) + (rgb(0x20282e) - rgb(0x788d9a)) * np.clip(y / 340, 0, 1)[..., None] ** 0.7
        g = g * (1 + 0.15 * noise((384, 128), 80, 40, rnd))[..., None]
        if i in (1, 2, 4, 7):
            g = np.where((y < rnd.uniform(70, 230))[..., None], rgb(0xc3c3b4) * rnd.uniform(0.8, 1.0), g)
        a[:] = g
        a[(x < 9) | (x > 118) | (y < 10) | (np.abs(y - 235) < 6) | (y > 366)] = rgb(0x7fa694)
        a[(y < 22) | (x < 5)] *= 0.5
    for i, (dark, tone) in enumerate(((True, 0x303a38), (False, 0xd6d1c2))):
        a = c[384:, 512 * i:512 * (i + 1)]
        y, x = np.mgrid[0:384, 0:512]
        flute = np.abs(np.sin(x / 512 * math.pi * 7))
        a[:] = rgb(tone) * ((0.62 + 0.55 * flute) if dark else (0.72 + 0.32 * flute))[..., None]
        a[(y < 16) | (y > 366)] = rgb(tone) * (1.35 if dark else 1.02)
        a[y < 8] *= 0.6
    return picture("hall_lights", np.clip(c, 0, 1), 0.3)


def keys():
    """The band of carved keys, 3.2 m long and 0.8 high."""
    H, W = 128, 512
    y, x = np.mgrid[0:H, 0:W].astype(float)
    u, h = x % 128, np.full((H, W), 0.3)
    r = np.hypot(u - 78, y - 62)
    h = np.where((np.abs(r - 30) < 7) & ~((u > 78) & (y > 62)), 1, h)
    h = np.where((r < 11), 1, h)
    h = np.where((np.abs(y - 98) < 7) & (u > 6) & (u < 84), 1, h)
    h = np.where((np.abs(u - 20) < 6) & (y > 26) & (y < 98), 1, h)
    h = np.where((np.abs(y - 32) < 6) & (u > 14) & (u < 44), 1, h)
    h = np.where((y < 12) | (y > 116), 1, h)
    return picture("hall_keys", np.clip(lit(h, 0xdcd8cb, 0.75), 0, 1), 0.8)


def flag():
    """Canada's flag, its leaf drawn from its outline."""
    H, W = 128, 256
    y, x = np.mgrid[0:H, 0:W].astype(float)
    c = np.ones((H, W, 3)) * rgb(0xf2f0ec)
    half = [(0, -48), (9, -31), (19, -36), (14, -10), (27, -23), (30, -16), (45, -18), (40, -3), (46, 2), (24, 20), (27, 28), (3, 25), (4, 48), (0, 48)]
    pts = half + [(-a, b) for a, b in reversed(half)]
    u, v, leaf = x - 128, y - 64, np.zeros((H, W), bool)
    for (a, b), (d, e) in zip(pts, pts[1:] + pts[:1]):
        if b != e:
            leaf ^= ((b > v) != (e > v)) & (u < (d - a) * (v - b) / (e - b) + a)
    c[leaf | (x < 64) | (x >= 192)] = rgb(0xd0202a)
    return picture("hall_flag", c, 0.8)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(5)
    stone = ashlar(512, 512, 64, rnd, 0xdedbd0)
    white = Skin(picture("hall_ashlar", np.clip(stone * 0.5 + rgb(0xe2dfd5) * 0.5, 0, 1), 0.72), 5.6)
    pane, band = Skin(lights(), 1.0), Skin(keys(), 1.0)
    top = Skin(picture("hall_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x9a968d) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    cloth = Skin(flag(), 1.0)
    neon = mat("hall_neon", 0x8e2a22, 0.5, 0, 0xb03024, 0.35)
    bronze, iron, lamp = mat("hall_bronze", 0x4a3b28, 0.45, 0.3), mat("hall_iron", 0x3c4442, 0.5), mat("hall_lamp", 0xf3ecd8, 0.4)

    def face(F, s0, s1, y0, y1, d=0.0):
        if s1 - s0 > 0.01 and y1 - y0 > 0.01:
            white.poly(F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d))

    def light(F, s, w, y0, y1, d=-DEEP):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d, i / 8 + 0.002, (i + 1) / 8 - 0.002, 0.502, 0.999)

    def wall(F, y0, y1, holes, DEEP=DEEP):
        """A wall with upright slots cut in it: each ( middle, width, foot, head, middles of its windows, their height, dark or white panels )."""
        h, at = F.long / 2, -F.long / 2
        for s, w, a, b, rows, tall, dark in sorted(holes):
            l, r = s - w / 2, s + w / 2
            face(F, at, l, y0, y1)
            face(F, l, r, y0, a)
            face(F, l, r, b, y1)
            white.poly(F(l, a, 0), F(l, a, -DEEP), F(l, b, -DEEP), F(l, b, 0))
            white.poly(F(r, a, -DEEP), F(r, a, 0), F(r, b, 0), F(r, b, -DEEP))
            white.poly(F(l, b, 0), F(l, b, -DEEP), F(r, b, -DEEP), F(r, b, 0))
            white.poly(F(r, a, 0), F(r, a, -DEEP), F(l, a, -DEEP), F(l, a, 0))
            low = a
            for y in rows:
                if y - tall / 2 - low > 0.05:
                    u = 0.0 if dark else 0.5
                    sheet(pane, F, l, r, low, y - tall / 2, -DEEP + 0.16, u + 0.002, u + 0.498, 0.002, 0.498)
                    bar(white, F, l, r, y - tall / 2 - 0.14, y - tall / 2, -DEEP, -DEEP + 0.24)
                light(F, s, w, y - tall / 2, y + tall / 2, -DEEP)
                low = y + tall / 2
            at = r
        face(F, at, h, y0, y1)

    def inset(ring, by):
        out = []
        for i, p in enumerate(ring):
            a, b = ring[i - 1], ring[(i + 1) % len(ring)]
            n = [(q[1], -q[0]) for q in ((p[0] - a[0], p[1] - a[1]), (b[0] - p[0], b[1] - p[1]))]
            out.append(tuple(p[j] - by * sum(np.sign(round(q[j], 3)) for q in n) for j in (0, 1)))
        return out

    def crown(ring, y1, high=0.8, drop=1.6):
        """The keys under a roof line, its coping, the roof set down behind it."""
        inn = inset(ring, 0.5)
        n = len(ring)
        for i in range(n):
            F = edge(ring[i], ring[(i + 1) % n])
            h = F.long / 2
            if F.long > 1.0:
                u = max(1, round(F.long / 3.2 * 4)) / 4
                sheet(band, F, -h + 0.12, h - 0.12, y1 - drop, y1 - drop + high, 0.03, 0, u, 0, 1)
            a, b, c, d = ring[i], ring[(i + 1) % n], inn[(i + 1) % n], inn[i]
            white.poly((a[0], y1, a[1]), (d[0], y1, d[1]), (c[0], y1, c[1]), (b[0], y1, b[1]))
            white.poly((c[0], y1 - 0.7, c[1]), (c[0], y1, c[1]), (d[0], y1, d[1]), (d[0], y1 - 0.7, d[1]))
        top.poly(*[(x, y1 - 0.7, z) for x, z in reversed(inn)])

    def slots(F, foot, head, rows, tall, dark=True, w=1.35, step=2.35, n=None):
        n = n if n is not None else (max(1, round((F.long - 1.5) / step)) if F.long > 2.9 else 0)
        return [((i - (n - 1) / 2) * step, w, foot, head, rows, tall, dark) for i in range(n)]

    def block(ring, y0, y1, rows, tall=2.3, dark=True, plan=None, drop=1.6):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            holes = plan(F, a, b) if plan else None
            if holes is None:
                holes = slots(F, rows[0] - tall / 2, rows[-1] + tall / 2, rows, tall, dark)
            wall(F, y0, y1, holes)
        crown(ring, y1, drop=drop)

    # The three lower floors; the porch on 12th Avenue has pale panels in place of dark, and its doors.
    def lower(F, a, b):
        porch = min(a[1], b[1]) > 11.5 and max(abs(a[0]), abs(b[0])) < 8
        if porch and F.long > 12:
            return [(s, 1.3, 1.55, 10.85, FLOORS, 2.3, False) for s in (-6.0, 6.0)] + [(0.0, 7.2, 0.9, 8.9, (), 2.0, True)]
        return slots(F, 1.55, 10.85, FLOORS, 2.3, False) if porch else None

    block(BASE, -1.5, 13.1, FLOORS, plan=lower)
    # ( The north porch: a tall portal between two lower blocks that stand forward of it. )
    ring = rect(-4.7, 4.7, -17.5, -9.0)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        wall(F, -1.5, 15.6, [(0.0, 5.0, 0.9, 13.2, (), 2.0, True)] if a[1] == b[1] == -17.5 else [], 1.5)
    crown(ring, 15.6)

    def side(F, a, b):
        if a[1] == b[1]:
            return slots(F, 1.55, 10.85, FLOORS, 2.3, False, n=1 if a[1] < -18 else 0)
        return slots(F, 1.55, 10.85, FLOORS, 2.3, False) if min(abs(a[0]), abs(b[0])) > 7 else []

    for x0, x1 in ((-7.8, -3.9), (3.9, 7.8)):
        block(rect(x0, x1, -18.9, -9.0), -1.5, 13.0, FLOORS, plan=side)
    for s in (-1, 1):
        x0, x1 = sorted((s * 14.5, s * 30.2))
        block(rect(x0, x1, -8.0, 6.8), 12.0, 19.2, (15.6,), 2.3)
        x0, x1 = sorted((s * 7.0, s * 15.8))
        block(rect(x0, x1, -7.4, 6.0), 12.0, 25.4, (15.0, 18.4, 21.8), 2.2, plan=lambda F, a, b: slots(F, 13.9, 22.9, (15.0, 18.4, 21.8), 2.2, w=1.2, step=1.95))

    # The tower: one window a floor at its corners, four slots up each broad side to the clock, three up the others.
    rows = [15.0 + 3.6 * i for i in range(8)]

    def shaft(F, a, b):
        if F.long < 2.2:
            return []
        if F.long < 4:
            return [(0.0, 1.05, y - 1.0, y + 1.0, (y,), 2.0, True) for y in rows]
        n, step = (4, 2.0) if F.long > 9.6 else (5, 1.72)
        return [((i - (n - 1) / 2) * step, 1.2 if n == 4 else 1.02, 13.8, rows[5] + 1.05, rows[:6], 2.1, True) for i in range(n)]

    def column(F, y0, y1, holes):
        """( Windows one over another in a wall by themselves: it's cut in courses. )"""
        cuts = sorted(holes, key=lambda q: q[2])
        low = y0
        for q in cuts:
            high = q[3] + 0.6 if q is not cuts[-1] else y1
            wall(F, low, high, [q])
            low = high

    for a, b in zip(TOWER, TOWER[1:] + TOWER[:1]):
        F = edge(a, b)
        holes = shaft(F, a, b)
        (column if len(holes) == 8 else wall)(F, 12.0, 43.4, holes)
        if F.long > 9:
            for i in range(12):
                t = TAU * i / 12
                p, q = (1.28, 2.0) if i % 3 else (1.12, 2.05)
                k.pipe(neon, [F(math.sin(t) * p, 40.0 + math.cos(t) * p, 0.14), F(math.sin(t) * q, 40.0 + math.cos(t) * q, 0.14)], 0.13, 4)
            for t, long, r in ((TAU * 0.29, 0.95, 0.12), (TAU * 0.04, 1.45, 0.09)):
                k.pipe(neon, [F(-math.sin(t) * 0.3, 40.0 - math.cos(t) * 0.3, 0.2), F(math.sin(t) * long, 40.0 + math.cos(t) * long, 0.2)], r, 4)
            k.pipe(neon, [F(0, 40.0, 0.0), F(0, 40.0, 0.28)], 0.2, 8)
    crown(TOWER, 43.4, 0.7, 1.3)
    for ring, y in (([(-8.15, -5.4), (-5.0, -5.4), (-5.0, -10.1), (5.0, -10.1), (5.0, -5.4), (8.15, -5.4), (8.15, 3.9), (5.0, 3.9), (5.0, 8.9), (-5.0, 8.9), (-5.0, 3.9), (-8.15, 3.9)], 44.9),):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            wall(edge(a, b), 43.4 if edge(a, b).long > 9 else 42.6, y, [])
        crown(ring, y, 0.7, 1.35)
    pent = rect(-3.9, 3.9, -4.5, 3.6)
    for a, b in zip(pent, pent[1:] + pent[:1]):
        wall(edge(a, b), 43.5, 46.6, [])
    crown(pent, 46.6, 0.6, 1.2)
    k.pipe(iron, [(0, 46, 0.6), (0, 56.0, 0.6)], 0.09, 6, 0.05)
    k.ball(bronze, 0.2, (0, 56.1, 0.6), segs=8, rings=6)

    n = 10
    wave = [(0.12 + 4.6 * i / n, 0.35 * math.sin(i * 0.9) * i / n) for i in range(n + 1)]
    for flip in (False, True):
        for i, (a, b) in enumerate(zip(wave, wave[1:])):
            pts = [(a[0], 53.4, 0.6 + a[1]), (b[0], 53.4, 0.6 + b[1]), (b[0], 55.7, 0.6 + b[1]), (a[0], 55.7, 0.6 + a[1])]
            at = [(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)]
            j, e = len(cloth.pts), 0.012 if flip else -0.012
            cloth.pts += [(x, y, z + e) for x, y, z in pts]
            cloth.at += at
            cloth.faces.append((j, j + 1, j + 2, j + 3) if flip else (j + 3, j + 2, j + 1, j))

    # The two ways in: bronze doors under a tall grille, set back between plain piers, a slab over them, broad steps and lamps.
    for F, head, back, wide in ((edge((7.8, 18.7), (-7.8, 18.7)), 8.9, DEEP, 2.4), (edge((-4.7, -17.5), (4.7, -17.5)), 13.2, 1.5, 1.6)):
        for s in (-wide, 0.0, wide):
            for q in (-wide / 4.8, wide / 4.8):
                light(F, s + q, wide * 0.4, 4.6, head - 0.1, -back + 0.02)
            sheet(pane, F, s - wide * 0.41, s + wide * 0.41, 3.7, 4.6, -back + 0.05, 0.002, 0.498, 0.002, 0.498)
            for q in (-wide / 4.8, wide / 4.8):
                light(F, s + q, wide * 0.4, 0.9, 3.7, -back + 0.02)
                bar(white, F, s + q - 0.02, s + q + 0.02, 0.9, 0.91, -back, -back + 0.03)
                c = F(s + q, 0, -back + 0.1)
                k.box(bronze, (wide * 0.41 if abs(F(1, 0)[0] - F(0, 0)[0]) > 0.5 else 0.1, 0.9, 0.1), (c[0], 0.9, c[2]))
        for s in (-wide / 2, wide / 2):
            bar(white, F, s - 0.22, s + 0.22, 0.9, head, -back, -0.1, False)
        if wide > 2:
            bar(white, F, -3.9, 3.9, head - 0.1, head + 0.35, 0.0, 1.5)
        for i in range(6):
            bar(white, F, -4.2, 4.2, -1.5, 0.9 - 0.16 * i, 0.0 if i == 0 else 1.2 + 0.36 * (i - 1), 1.2 + 0.36 * i, False)
        for q in (-1, 1):
            a, b = sorted((q * 4.2, q * 5.0))
            bar(white, F, a, b, -1.5, 1.35, 0.0, 3.3)
            x, _, z = F(q * 4.6, 0, 2.7)
            k.turned(iron, [(0.2, 1.35), (0.2, 1.5), (0.09, 1.65), (0.07, 3.5), (0.14, 3.6)], 8, (x, 0, z))
            k.ball(lamp, 0.3, (x, 3.9, z), (1, 1.25, 1), 10, 8)

    skins = [skin.solid("hall" + str(i)) for i, skin in enumerate((white, pane, band, top, cloth))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.6, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 20, 0), 88, ((150, 12), (40, 8), (180, 5), (0, 40)), 700)

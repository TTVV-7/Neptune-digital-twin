"""Lonsdale Quay Market, North Vancouver, for City Drive: two floors of market behind red steel, a white hotel along the top, long glass roofs,
and at the corner by the water the red stair tower with the great Q on it.
  python lonsdalequay.py OUT lonsdale-quay-market [preview]    ( x north-east, z south-east to the water; y 0 the quay )
Its plan is OpenStreetMap's, its heights and the tower's place the public lidar's; its look is from photos looked at only. The street side is partly guessed."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge, mass as massed, rect, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE, FLOOR, ROOF, HOTEL = -2.5, 4.4, 8.9, 15.2
TX, TZ = -42.4, 14.6                                           # the tower's mast


class Plain:
    """Lets brickwork's bar write plain material into the kit."""

    def __init__(self, k, m):
        self.poly = lambda *pts: k.poly(m, *pts)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(47)
    c = np.ones((256, 256, 3)) * rgb(0xe6e4dc) * (1 + 0.05 * noise((256, 256), 50, 50, rnd) + 0.05 * noise((256, 256), 90, 5, rnd))[..., None]
    c[:, ::128] *= 0.86
    c[::128] *= 0.86
    white = Skin(picture("lqm_white", np.clip(c, 0, 1), 0.85), 8.0)
    gravel = Skin(picture("lqm_top", np.clip(np.ones((64, 64, 3)) * rgb(0xa9a7a0) * (1 + 0.1 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 8.0)

    def rooms():
        """Hotel windows, four of them: a pair of tall panes, a curtain, now and then a lamp."""
        g = np.ones((128, 512, 3))
        for i in range(4):
            a = g[:, i * 128:i * 128 + 128]
            y, x = np.mgrid[0:128, 0:128]
            a[:] = rgb(0x6d828c) + (rgb(0x222b30) - rgb(0x6d828c)) * (y / 128)[..., None]
            w = int(rnd.integers(8, 34))
            a[:, 6:6 + w] = rgb(0xcfcabd) * 0.86
            a[:, 122 - w // 2:122] = rgb(0xcfcabd) * 0.8
            a[(x < 6) | (x > 121) | (y < 6) | (y > 121) | (np.abs(x - 64) < 4) | ((np.abs(y - 88) < 3) & (x < 64))] = rgb(0xeceae2)
            a[(y >= 6) & (y < 13) & (x > 6) & (x < 121)] *= 0.55
        return Skin(picture("lqm_rooms", np.clip(g, 0, 1), 0.3), 1.0)

    def stalls():
        """The market behind its glass: warm lamps, stalls in every colour, dark posts."""
        y, x = np.mgrid[0:256, 0:1024]
        g = rgb(0x2e3436) + (rgb(0x5a4f42) - rgb(0x2e3436)) * (y / 256)[..., None]
        for i in range(44):
            px, w = int(rnd.integers(0, 960)), int(rnd.integers(24, 64))
            col = rgb([0x8e3b2c, 0xb98a3c, 0x55713f, 0xc9bfa6, 0x3f6478, 0x9c6b46][int(rnd.integers(6))])
            g[int(rnd.integers(150, 185)):240, px:px + w] = col * rnd.uniform(0.6, 0.95)
        for i in range(40):
            px, py = int(rnd.integers(8, 1010)), int(rnd.integers(30, 90))
            g[py:py + 7, px:px + 7] = rgb(0xffe2a4)
        g[(x % 85 < 5) | (y < 8) | (y > 244) | (np.abs(y - 62) < 3)] = rgb(0xd9d6cc) * 0.8
        return Skin(picture("lqm_stalls", np.clip(g, 0, 1), 0.3), 1.0)

    def panes():
        y, x = np.mgrid[0:256, 0:256]
        g = np.ones((256, 256, 3)) * rgb(0x8fb0b4) * (1 + 0.12 * noise((256, 256), 60, 60, rnd))[..., None]
        for i in range(4):
            for j in range(4):
                g[i * 64:i * 64 + 64, j * 64:j * 64 + 64] *= rnd.uniform(0.85, 1.12)
        g[(x % 64 < 5) | (y % 64 < 5)] = rgb(0xe9ece8)
        return Skin(picture("lqm_glass", np.clip(g, 0, 1), 0.2), 6.0)

    room, stall, glass = rooms(), stalls(), panes()
    red, pale, dark, lamp = mat("lqm_red", 0xb3262a, 0.5), mat("lqm_pale", 0xeceae3, 0.6), mat("lqm_dark", 0x2b2d2f, 0.6), mat("lqm_lamp", 0xffe9b8, 0.5)
    pinkish, green, rib = mat("lqm_letter", 0xf4d9d3, 0.6), mat("lqm_green", 0x4e7038, 0.95), mat("lqm_rib", 0xdfe2df, 0.45)
    awn = [mat("lqm_awn" + str(i), h, 0.85) for i, h in enumerate((0xb3262a, 0x2f5d73, 0xd8a13a))]
    steel, cream = Plain(k, red), Plain(k, pale)

    def rail(F, s0, s1, y, d, m=red):
        """A railing of thin bars along a terrace."""
        k.pipe(m, [F(s0, y + 1.05, d), F(s1, y + 1.05, d)], 0.05, 4)
        k.pipe(m, [F(s0, y + 0.12, d), F(s1, y + 0.12, d)], 0.035, 3)
        n = max(2, round((s1 - s0) / 0.55))
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            k.poly(m, F(s + 0.025, y, d), F(s - 0.025, y, d), F(s - 0.025, y + 1.05, d), F(s + 0.025, y + 1.05, d))
            k.poly(m, F(s - 0.025, y, d - 0.01), F(s + 0.025, y, d - 0.01), F(s + 0.025, y + 1.05, d - 0.01), F(s - 0.025, y + 1.05, d - 0.01))

    def shopfront(F, s0, s1, y0, y1, d=0.03):
        u = float(rnd.random())
        sheet(stall, F, s0, s1, y0, y1, d, u, u + (s1 - s0) / 30.0, 0.0, 1.0)

    def windows(F, y, at, w=2.1, h=1.95, d=0.0):
        for s in at:
            i = int(rnd.integers(4))
            sheet(room, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 4 + 0.003, i / 4 + 0.247, 0.01, 0.99)
            bar(white, F, s - w / 2 - 0.1, s + w / 2 + 0.1, y - h / 2 - 0.14, y - h / 2, d, d + 0.14)

    row = lambda long, step, off=0.0: [off + (i - (round(long / step) - 1) / 2) * step for i in range(round(long / step))]  # noqa: E731

    # ---- the market: two floors over the whole plan, all glass between white posts
    x0, x1, z0, z1 = -36.8, 78.4, -34.0, 10.4
    ring = rect(x0, x1, z0, z1)
    massed(white, ring, BASE, ROOF, True, 0.5, gravel)
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F = edge(a, b)
        h = F.long / 2
        shopfront(F, -h + 0.6, h - 0.6, 0.25, 3.75)
        shopfront(F, -h + 0.6, h - 0.6, FLOOR + 0.55, 7.7)
        bar(cream, F, -h - 0.25, h + 0.25, FLOOR - 0.45, FLOOR + 0.1, 0, 0.3)
        bar(cream, F, -h - 0.3, h + 0.3, ROOF - 0.7, ROOF + 0.35, 0, 0.35)
        for s in row(F.long, 6.4):
            bar(cream, F, s - 0.3, s + 0.3, BASE, ROOF - 0.7, 0.0, 0.24, False)
        if i in (0, 1):                                        # the street sides: awnings, red frames, trees in tubs
            for j, s in enumerate(row(F.long - 8, 6.4)):
                m = awn[j % 3 if j % 4 else 0]
                k.poly(m, F(s + 2.5, 2.7, 1.7), F(s - 2.5, 2.7, 1.7), F(s - 2.5, 3.6, 0.26), F(s + 2.5, 3.6, 0.26))
                k.poly(m, F(s - 2.5, 2.69, 1.7), F(s + 2.5, 2.69, 1.7), F(s + 2.5, 3.58, 0.26), F(s - 2.5, 3.58, 0.26))
                k.poly(m, F(s + 2.5, 2.4, 1.71), F(s - 2.5, 2.4, 1.71), F(s - 2.5, 2.7, 1.71), F(s + 2.5, 2.7, 1.71))

    F = edge((x1, z0), (x1, z1))
    letters(k, red, "LONSDALE QUAY MARKET", 1.2, lambda a, h, o: F(-a, ROOF + 0.55 + h, 0.1 + o * 0.5))
    F = edge((x0, z0), (x1, z0))
    letters(k, red, "LONSDALE QUAY MARKET", 1.3, lambda a, h, o: F(-a, ROOF + 0.55 + h, 0.1 + o * 0.5))

    # ---- toward the water: a terrace on each floor behind red steel, its posts running up into masts, a red canopy along the top
    F = edge((46.0, z1), (x0, z1))
    h = F.long / 2
    D = 5.2
    bar(cream, F, -h, h, FLOOR - 0.4, FLOOR, 0.3, D)
    bar(steel, F, -h, h, FLOOR - 0.52, FLOOR - 0.36, D, D + 0.14)
    rail(F, -h, h, FLOOR, D - 0.05)
    for s in row(F.long, 7.52):
        for d in (D - 0.1,):
            k.pipe(red, [F(s, BASE, d), F(s, 11.2, d)], 0.17, 8)
            k.pipe(red, [F(s, 11.2, d), F(s, 13.0, d)], 0.05, 5)
        k.pipe(red, [F(s, 8.0, D - 0.1), F(s, 9.7, 0.3)], 0.11, 6)
        for q in (-1, 1):                                      # knees up to the canopy
            k.pipe(red, [F(s, 6.6, D - 0.1), F(s + q * 1.9, 8.0, D - 0.1)], 0.08, 5)
    for d, y in ((D - 0.1, 8.05), (2.7, 8.85)):
        k.pipe(red, [F(-h, y, d), F(h, y, d)], 0.13, 6)
    k.poly(red, F(h, 8.15, D + 0.4), F(-h, 8.15, D + 0.4), F(-h, 9.75, 0.36), F(h, 9.75, 0.36))
    k.poly(red, F(-h, 8.1, D + 0.4), F(h, 8.1, D + 0.4), F(h, 9.7, 0.36), F(-h, 9.7, 0.36))
    for s in row(F.long, 3.76):
        k.pipe(red, [F(s, 8.24, D + 0.3), F(s, 9.78, 0.5)], 0.05, 3)
        k.ball(lamp, 0.13, F(s, 7.6, D - 0.4), (1, 1, 1), 6, 4)
    for i, s in enumerate(row(F.long - 6, 5.0)):               # tables under sunshades, tubs of green
        k.turned(awn[i % 3], [(1.35, 2.35), (0.05, 2.95)], 8, (F(s, 0, D + 2.4)[0], 0, F(s, 0, D + 2.4)[2]))
        k.pipe(pale, [F(s, 0, D + 2.4), F(s, 2.9, D + 2.4)], 0.04, 5)
        k.turned(pale, [(0.55, 0.72), (0.55, 0.78), (0.0, 0.79)], 10, F(s, 0, D + 2.4))
        if i % 2:
            p = F(s + 2.4, 0, D + 0.8)
            k.box(dark, (1.4, 0.6, 0.7), p)
            k.ball(green, 0.6, (p[0], 0.85, p[2]), (1.2, 0.7, 0.8), 8, 6)

    # ---- the hotel: a long white block of two floors, round at both ends
    n = 8
    hz0, hz1, ha, hb = -12.0, 9.3, -34.4, 46.0
    mid, r = (hz0 + hz1) / 2, (hz1 - hz0) / 2
    right = [(hb + 3.6 * math.cos(t), mid + r * math.sin(t)) for t in [math.pi / 2 * (i / n * 2 - 1) for i in range(1, n)]]
    left = [(ha - 5.0 * math.cos(t), mid - r * math.sin(t)) for t in [math.pi / 2 * (i / n * 2 - 1) for i in range(1, n)]]
    plan = [(ha, hz0), (hb, hz0)] + right + [(hb, hz1), (ha, hz1)] + left
    massed(white, plan, ROOF - 0.4, HOTEL, [list(range(len(plan)))], 0.55, gravel)
    k.band(pale, [(x, z) for x, z in plan], [(0, HOTEL - 0.3), (0.16, HOTEL - 0.3), (0.16, HOTEL + 0.05), (-0.25, HOTEL + 0.05), (-0.25, HOTEL - 0.5)])
    for a, b in (((ha, hz0), (hb, hz0)), ((hb, hz1), (ha, hz1))):
        F = edge(a, b)
        for y in (10.9, 13.6):
            windows(F, y, row(F.long, 4.02))
    for pts in (right, left):
        for a, b in zip(pts, pts[1:]):
            F = edge(a, b)
            for y in (10.9, 13.6):
                windows(F, y, [0], min(1.7, F.long - 0.6))
    for i in range(9):                                         # lifts and fans on its roof
        s = -30 + i * 8.8
        k.box(pale if i % 3 else rib, (2.2, 0.9 + 0.5 * (i % 2), 1.8), (s, HOTEL - 0.6, mid + (2.6 if i % 2 else -3.0)))

    # ---- the long glass roof over the market's middle, bowed, and the glass lantern at its end
    steps = 7
    arc = [(-20.6 + 8.4 * i / steps, ROOF + 0.2 + 3.7 * math.sin(math.pi * 0.62 * i / steps) / math.sin(math.pi * 0.5)) for i in range(steps + 1)]
    for (za, ya), (zb, yb) in zip(arc, arc[1:]):
        glass.poly((-34.2, ya, za), (-34.2, yb, zb), (33.0, yb, zb), (33.0, ya, za))
    for x, t in ((-34.2, 1), (33.0, -1)):
        pts = [(x, y, z) for z, y in arc] + [(x, ROOF - 0.4, arc[-1][0]), (x, ROOF - 0.4, arc[0][0])]
        glass.poly(*(pts[::-1] if t > 0 else pts))
    for i in range(18):
        x = -34.2 + 67.2 * i / 17
        k.pipe(rib, [(x, y + 0.05, z) for z, y in arc], 0.09, 4)
    cx, cz, cr = 42.6, -16.3, 5.9
    ring8 = [(cx + cr * math.cos(math.tau * i / 12), cz + cr * math.sin(math.tau * i / 12)) for i in range(12)]
    for a, b in zip(ring8, ring8[1:] + ring8[:1]):
        F = edge(a, b)
        q = F.long / 2
        glass.poly(F(q, ROOF - 0.4), F(-q, ROOF - 0.4), F(-q, 13.2), F(q, 13.2))
        glass.poly(F(q, 13.2), F(-q, 13.2), (cx, 16.6, cz))
        k.pipe(rib, [F(q, ROOF, 0), F(q, 13.2, 0), (cx, 16.65, cz)], 0.1, 5)
    k.pipe(rib, [(x, 13.2, z) for x, z in ring8 + ring8[:1]], 0.12, 5)

    # ---- the taller corner to the street, and lower steps down to the water beside it
    massed(white, rect(49.9, 74.0, -30.0, -2.6), ROOF - 0.4, 12.9, True, 0.5, gravel)
    massed(white, rect(57.1, 68.5, -21.3, -11.4), 12.3, 16.2, True, 0.4, gravel)
    for a, b in zip(rect(49.9, 74.0, -30.0, -2.6), rect(49.9, 74.0, -30.0, -2.6)[1:] + rect(49.9, 74.0, -30.0, -2.6)[:1]):
        F = edge(a, b)
        windows(F, 11.0, row(F.long - 1, 3.9), 2.3, 1.9)
        bar(cream, F, -F.long / 2 - 0.2, F.long / 2 + 0.2, 12.5, 13.0, 0, 0.2)
    for i in range(7):                                         # planters and a pergola on the roof garden
        x = -18 + i * 8
        k.box(dark, (4.6, 0.6, 1.0), (x, ROOF - 0.5, -29.2))
        for j in range(3):
            k.ball(green, 0.85, (x - 1.5 + j * 1.5, ROOF + 0.55 + 0.2 * (j % 2), -29.2), (1, 0.9, 0.8), 8, 6)
    for i in range(12):
        x = -20 + i * 4.6
        k.pipe(red, [(x, ROOF - 0.5, -32.4), (x, 11.6, -32.4), (x, 11.6, -26.2), (x, ROOF - 0.5, -26.2)], 0.1, 5)
    for z in (-32.4, -29.3, -26.2):
        k.pipe(red, [(-20.6, 11.7, z), (31.2, 11.7, z)], 0.08, 5)

    # ---- the red stair tower: a slim mast of four tubes, two red posts beside it, landings hung off both, and the Q
    ux, uz = math.cos(math.radians(-20)), math.sin(math.radians(-20))
    P = lambda a, y, b=0.0: (TX + ux * a - uz * b, y, TZ + uz * a + ux * b)  # noqa: E731  ( a from mast toward the posts, b across )
    w = 0.62
    for a in (-w, w):
        for b in (-w, w):
            k.pipe(red, [P(a, BASE, b), P(a, 24.6, b)], 0.13, 7)
    for i in range(18):
        y = 0.4 + i * 1.36
        for p, q in (((-w, -w), (w, -w)), ((w, -w), (w, w)), ((w, w), (-w, w)), ((-w, w), (-w, -w))):
            k.pipe(red, [P(p[0], y, p[1]), P(q[0], y + 1.36, q[1])], 0.055, 4)
            k.pipe(red, [P(p[0], y, p[1]), P(q[0], y, q[1])], 0.055, 4)
    for b in (-1.5, 1.5):
        k.pipe(red, [P(4.0, BASE, b), P(4.0, 16.2, b), P(w, 20.4, b * 0.4)], 0.2, 8)
        for y in (4.0, 8.4, 12.8, 16.0):
            k.pipe(red, [P(w, y, b * 0.42), P(4.0, y, b)], 0.12, 6)
    for y in (4.0, 8.4, 12.8, 16.0):
        k.pipe(red, [P(4.0, y, -1.5), P(4.0, y, 1.5)], 0.12, 6)

    def landing(a0, a1, y, half=1.55):
        """A landing: a deck, red edge beams, and pale mesh railings round it."""
        c = lambda a, b, h: P(a, h, b)  # noqa: E731
        k.poly(rib, c(a0, -half, y), c(a0, half, y), c(a1, half, y), c(a1, -half, y))
        k.poly(red, c(a0, half, y - 0.22), c(a0, -half, y - 0.22), c(a1, -half, y - 0.22), c(a1, half, y - 0.22))
        around = [(a0, -half), (a1, -half), (a1, half), (a0, half)]
        for (p, q), (r_, s) in zip(around, around[1:] + around[:1]):
            k.poly(red, c(p, q, y - 0.22), c(p, q, y), c(r_, s, y), c(r_, s, y - 0.22))
            k.pipe(red, [c(p, q, y + 1.1), c(r_, s, y + 1.1)], 0.055, 5)
            k.pipe(pale, [c(p, q, y + 0.6), c(r_, s, y + 0.6)], 0.03, 3)
            m = max(2, round(math.hypot(r_ - p, s - q) / 0.45))
            for i in range(m + 1):
                t = i / m
                k.pipe(red if i in (0, m) else pale, [c(p + (r_ - p) * t, q + (s - q) * t, y), c(p + (r_ - p) * t, q + (s - q) * t, y + 1.1)], 0.055 if i in (0, m) else 0.02, 3)

    stops = [(-3.0, 0.7, 3.7), (3.3, 6.0, 6.0), (-3.0, 0.7, 8.2), (3.3, 6.2, 10.6), (-5.2, 0.7, 13.0)]
    for a0, a1, y in stops:
        landing(a0, a1, y)
        out = a0 if a0 < 0 else a1
        for b in (-1.3, 1.3):
            k.pipe(red, [P(out * 0.85, y - 0.2, b), P(-w if a0 < 0 else 4.0, y - 2.0, b * 0.6)], 0.09, 5)
    landing(-2.2, 0.8, 21.9, 1.1)
    levels = [(4.4, 0.0), (0.4, 3.7), (3.6, 6.0), (0.4, 8.2), (3.6, 10.6), (0.4, 13.0)]
    for i, ((a, ya), (c_, yb)) in enumerate(zip(levels, levels[1:])):
        b = 0.75 if i % 2 else -0.75
        for q in (-0.5, 0.5):
            k.pipe(red, [P(a, ya, b + q), P(c_, yb, b + q)], 0.1, 5)
            k.pipe(red, [P(a, ya + 1.05, b + q), P(c_, yb + 1.05, b + q)], 0.045, 4)
        m = 10
        for j in range(1, m):
            t = j / m
            aa, yy = a + (c_ - a) * t, ya + (yb - ya) * t
            k.poly(rib, P(aa - 0.15, yy, b - 0.5), P(aa - 0.15, yy, b + 0.5), P(aa + 0.15, yy, b + 0.5), P(aa + 0.15, yy, b - 0.5))
            k.poly(red, P(aa - 0.15, yy - 0.05, b + 0.5), P(aa - 0.15, yy - 0.05, b - 0.5), P(aa + 0.15, yy - 0.05, b - 0.5), P(aa + 0.15, yy - 0.05, b + 0.5))
    for j in range(22):                                        # the ladder up to the lamp's landing
        k.pipe(pale, [P(-w - 0.35, 13.4 + j * 0.39, -0.25), P(-w - 0.35, 13.4 + j * 0.39, 0.25)], 0.03, 3)
    k.pipe(red, [P(0, 24.4), P(0, 26.0)], 0.2, 8)

    cy, R, I, T = 27.75, 2.35, 1.28, 0.34                      # the Q itself, both faces the same
    tq = math.radians(30)
    Q = lambda s, y, d: (TX + math.cos(tq) * s + math.sin(tq) * d, cy + y, TZ - math.sin(tq) * s + math.cos(tq) * d)  # noqa: E731
    m = 40
    for turn in (1, -1):
        for i in range(m):
            t0, t1 = math.tau * i / m, math.tau * (i + 1) / m
            for r0, r1, stuff, d in ((I, I + 0.12, pale, T + 0.02), (I + 0.12, R - 0.14, red, T), (R - 0.14, R, pale, T + 0.02)):
                pts = [Q(r0 * math.cos(t0), r0 * math.sin(t0), d * turn), Q(r1 * math.cos(t0), r1 * math.sin(t0), d * turn), Q(r1 * math.cos(t1), r1 * math.sin(t1), d * turn), Q(r0 * math.cos(t1), r0 * math.sin(t1), d * turn)]
                k.poly(stuff, *(pts if turn > 0 else pts[::-1]))
        for i, ch in enumerate("LONSDALE QUAY"):               # round the top of the ring
            if ch == " ":
                continue
            t = math.radians(90 + 96 - i * 16)
            rr = (I + R) / 2 - 0.28
            co, si = math.cos(t - math.pi / 2), math.sin(t - math.pi / 2)
            letters(k, pinkish, ch, 0.56, lambda a, h_, o, co=co, si=si, t=t: Q(turn * (rr * math.cos(t) + a * co - h_ * si), rr * math.sin(t) + a * si + h_ * co, turn * (T + 0.05 + o * 0.2)))
    for i in range(m):
        t0, t1 = math.tau * i / m, math.tau * (i + 1) / m
        for r_, s in ((R, 1), (I, -1)):
            pts = [Q(r_ * math.cos(t0), r_ * math.sin(t0), T), Q(r_ * math.cos(t0), r_ * math.sin(t0), -T), Q(r_ * math.cos(t1), r_ * math.sin(t1), -T), Q(r_ * math.cos(t1), r_ * math.sin(t1), T)]
            k.poly(pale, *(pts if s > 0 else pts[::-1]))
    tail = [(-2.2 + 4.4 * i / 14, -2.05 + 0.36 * math.sin((i / 14 - 0.5) * math.tau * 0.9)) for i in range(15)]
    for (a, ya), (b, yb) in zip(tail, tail[1:]):               # its tail, a wave under it
        for turn in (1, -1):
            pts = [Q(a, ya - 0.42, turn * 0.42), Q(b, yb - 0.42, turn * 0.42), Q(b, yb, turn * 0.42), Q(a, ya, turn * 0.42)]
            k.poly(pale, *(pts if turn > 0 else pts[::-1]))
        k.poly(pale, Q(a, ya, 0.42), Q(b, yb, 0.42), Q(b, yb, -0.42), Q(a, ya, -0.42))
        k.poly(red, Q(a, ya - 0.42, -0.42), Q(b, yb - 0.42, -0.42), Q(b, yb - 0.42, 0.42), Q(a, ya - 0.42, 0.42))

    parts = [s.solid("lqm_" + str(i)) for i, s in enumerate((white, gravel, room, stall, glass))]
    o = join(parts + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7, 0.58, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-10, 10, 0), 78, ((80, 10), (40, 14), (290, 14), (120, 8)), 1200)

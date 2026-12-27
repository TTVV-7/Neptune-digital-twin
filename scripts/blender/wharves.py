"""The west half of the North Shore's bulk wharves for City Drive: the great steep-roofed ore and wood sheds, their conveyors, the tall blue
shiploader and the travelling one, the grain tanks, the long blue warehouse on the quay.
  python wharves.py OUT vancouver-wharves [preview]
x along the quay ( heading 118 ), z towards the water, from 49.3130, -123.1238; y 0 the ground, 4 m over the sea. Metres. Heights below are over the sea.
Where each thing stands and how high is off Canada's 1 m lidar; what each looks like is off photos from across the water, looked at only. No names.
Guessed: the northernmost shed ( only its frame stood when the lidar was flown ), the doors, the tanks' colour."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
import coalport  # noqa: E402
from coalport import frame, gallery, house, lattice, moved  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from portkit import bar, guard  # noqa: E402

GROUND = 4.0


def sheets(name, colour, stain, rust=0.35, seed=5):
    """Long roof sheets: their ribs, the laps across, and the streaks years of rain have drawn down them."""
    rnd = np.random.default_rng(seed)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    t = 1 + 0.07 * np.sin(x / N * 2 * math.pi * 48) + 0.05 * noise((N, N), 120, 5, rnd) + 0.04 * noise((N, N), 90, 90, rnd)
    t = np.where((y % 128 < 2) | (x % 128 < 1.5), t * 0.86, t)
    c = np.ones((N, N, 3)) * rgb(colour) * t[..., None]
    c += (rgb(stain) - c) * (np.clip(noise((N, N), 80, 4, rnd) - 0.5, 0, 1) * rust)[..., None]
    c += (rgb(stain) - c) * (np.clip(1 - (y % 256) / 34, 0, 1) * 0.35 * (1 + 0.5 * noise((N, N), 20, 9, rnd)))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.7, 0.05)


def terminal(name):
    k, roll = Kit(), random.Random(9)
    m = lambda n, *a: mat("wv_" + n, *a)  # noqa: E731
    p = {"steel": m("steel", 0x77afc8, 0.6, 0.1), "grey": m("grey", 0x9a9d9a, 0.85), "belt": m("belt", 0x2a2c2e, 0.9), "conc": m("conc", 0xa7a397, 0.95), "yellow": m("yellow", 0xdcae2c, 0.6),
         "bright": m("bright", 0x63b4d8, 0.55, 0.1), "dark": m("dark", 0x2c2f33, 0.8), "white": m("white", 0xe6e8e4, 0.6), "pane": m("pane", 0x2b3a44, 0.2, 0.3), "door": m("door", 0x5b7f8f, 0.7), "lid": m("lid", 0xc9ccc6, 0.8)}
    old, cream, clean = Skin(sheets("wv_old", 0xaebdb4, 0x8a8872), 24.0), Skin(sheets("wv_cream", 0xdcd8c4, 0xa89c7c, 0.3, 6), 24.0), Skin(sheets("wv_clean", 0xb9cbd0, 0x8d938c, 0.2, 7), 24.0)
    slate, cyan = Skin(sheets("wv_end", 0x8fa9ac, 0x77796c, 0.25, 8), 24.0), Skin(sheets("wv_cyan", 0x8acbe6, 0x5a8fa6, 0.15, 9), 24.0)
    flat, tank = Skin(sheets("wv_flat", 0xc8ccc8, 0x93968e, 0.3, 10), 32.0), Skin(sheets("wv_tank", 0xd6d8d2, 0xa9a596, 0.25, 11), 16.0)

    def ringed(r):
        """The ring turned so that Skin.walls faces out."""
        a = sum(q[0] * w[1] - w[0] * q[1] for q, w in zip(r, r[1:] + r[:1]))
        return r if a < 0 else r[::-1]

    def edge(a, b, middle):
        """A wall's frame: s from its middle, y, d out, away from `middle`."""
        t = np.array((b[0] - a[0], b[1] - a[1])) / math.dist(a, b)
        c = (np.array(a) + b) / 2
        o = np.array((t[1], -t[0]))
        if (c - middle) @ o < 0:
            t, o = -t, -o
        return lambda s, y, d: (c[0] + t[0] * s + o[0] * d, y, c[1] + t[1] * s + o[1] * d)

    def up(skin, *pts):
        """A face of roof, whichever way round it was given."""
        n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0]))
        skin.poly(*(pts if n[1] > 0 else pts[::-1]))

    def shed(nw, ne, se, sw, ridge, eave, roof, end, doors=(1, 1), side=None, vent=True):
        """A great steep shed. ridge: ( x, z ) and height of its north end and its south. The roofs come down past the low side walls."""
        (rn, hn), (rs, hs) = ridge
        mid = np.mean((nw, ne, se, sw), axis=0)
        r = [nw, ne, se, sw]
        for q, (a, b) in enumerate(zip(r, r[1:] + r[:1])):
            face = end
            face.walls([a, b] if ringed(r) is r else [b, a], GROUND - 1, eave, False)
        for (a, b), top, h in (((nw, ne), rn, hn), ((sw, se), rs, hs)):
            F = edge(a, b, mid)
            tri = [(a[0], eave, a[1]), (b[0], eave, b[1]), (top[0], h, top[1])]
            n = np.cross(np.subtract(tri[1], tri[0]), np.subtract(tri[2], tri[0]))
            out = np.subtract(F(0, 0, 1), F(0, 0, 0))
            end.poly(*(tri if n @ out > 0 else tri[::-1]))
        for a, b in ((nw, sw), (ne, se)):                                                     # the slopes, a hand past the ends and the eaves
            ax = np.array((rs[0] - rn[0], hs - hn, rs[1] - rn[1]), float)
            ax /= np.linalg.norm(ax)
            f = []
            for foot, top, h, e in ((a, rn, hn, -0.6), (b, rs, hs, 0.6)):
                lo, hi = np.array((foot[0], eave, foot[1]), float), np.array((top[0], h, top[1]), float)
                lo += (lo - hi) / np.linalg.norm(lo - hi) * 1.1
                f.append((lo + ax * e, hi + ax * e))
            rise = np.array((0, 0.3, 0))
            q = [f[0][0] + rise, f[0][1] + rise, f[1][1] + rise, f[1][0] + rise]
            up(roof, *map(tuple, q))
            under = [tuple(v - rise) for v in q]
            n = np.cross(np.subtract(under[1], under[0]), np.subtract(under[2], under[0]))
            k.poly(p["lid"], *(under if n[1] < 0 else under[::-1]))
            for i, j in ((0, 1), (3, 2), (0, 3)):
                bar(k, p["lid"], tuple(q[i] - rise / 2), tuple(q[j] - rise / 2), 0.4)
        a, b = np.array((rn[0], hn + 0.2, rn[1])), np.array((rs[0], hs + 0.2, rs[1]))
        if vent:                                                                              # the belt's own long house along the ridge
            bar(k, p["lid"], tuple(a), tuple(b), 3.0, 2.0)
        for (c, e), n in zip(((nw, ne), (sw, se), (ne, se), (nw, sw)), (*doors, side or 0, side or 0)):
            F, wide = edge(c, e, mid), math.dist(c, e)
            for i in range(n):
                s = (i - (n - 1) / 2) * wide / (n + 0.6)
                k.box(p["lid"], (8.2, 7.6, 0.3), (s, GROUND, 0.12), F)
                k.box(p["door"], (7.2, 7.0, 0.3), (s, GROUND, 0.2), F)
                for j in range(1, 7):
                    k.box(p["dark"], (7.2, 0.07, 0.06), (s, GROUND + j, 0.37), F)
                for g in (-4.6, 4.6):
                    k.pipe(p["yellow"], [F(s + g, GROUND, 1.0), F(s + g, GROUND + 1.2, 1.0)], 0.16, 6)

    def block(ring, y0, y1, wall, top=flat, rim=True, doors=()):
        """A flat-roofed building: walls, a rim, and doors ( which side, from its middle, how wide )."""
        r = ringed(ring)
        wall.walls(r, y0, y1)
        up(top, *[(a, y1 - (0.4 if rim else 0), b) for a, b in r])
        mid = np.mean(r, axis=0)
        if rim:
            for a, b in zip(r, r[1:] + r[:1]):
                F, long = edge(a, b, mid), math.dist(a, b)
                k.box(p["lid"], (long + 0.5, 0.7, 0.5), (0, y1 - 0.55, 0.02), F)
        for q, s, wide in doors:
            F = edge(ring[q], ring[(q + 1) % len(ring)], mid)
            k.box(p["dark"], (wide, 5.6, 0.2), (s, GROUND, 0.1), F)
            k.box(p["white"], (wide + 0.8, 0.45, 0.35), (s, GROUND + 5.6, 0.1), F)

    def drum(x, z, r, y1, y2, n=28):
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            A, B = (x + r * math.cos(a), z + r * math.sin(a)), (x + r * math.cos(b), z + r * math.sin(b))
            tank.poly((B[0], GROUND - 1, B[1]), (A[0], GROUND - 1, A[1]), (A[0], y1, A[1]), (B[0], y1, B[1]))
            up(tank, (A[0], y1, A[1]), (B[0], y1, B[1]), (x, y2, z))
        guard(k, p["yellow"], [(x + (r - 0.2) * math.cos(2 * math.pi * i / 16), y1, z + (r - 0.2) * math.sin(2 * math.pi * i / 16)) for i in range(17)], 6.0)
        k.turned(p["lid"], [(r + 0.25, y1 - 0.6), (r + 0.25, y1 + 0.05), (r - 0.3, y1 + 0.05)], n, (x, 0, z))
        k.box(p["steel"], (3.4, 2.4, 3.4), (x, y2 - 0.6, z))

    # The great shed, its neighbours either side of it, and the three smaller ones behind.
    shed((-85, -37), (-3.5, -43), (5.5, 85.5), (-76.5, 91.5), (((-45.5, -40), 45.6), ((-36.5, 89), 45.6)), 10.0, old, slate, (2, 1))
    shed((-117, -9.5), (-83.7, -11.5), (-78.3, 89), (-113, 90), (((-100.6, -10.5), 32.6), ((-95.5, 89.5), 32.6)), 10.0, clean, slate, (1, 1))
    shed((9.2, -41.5), (48.8, -51), (85, 99), (45.2, 108.5), (((29, -46), 30.2), ((65, 104), 30.2)), 9.0, cream, cyan, (1, 1), 2)
    shed((-74, -133), (-40.5, -131), (-48.5, -56), (-82, -58), (((-57.2, -132), 24.6), ((-65.2, -57), 24.6)), 7.0, clean, slate, (1, 0))
    shed((-36, -129.5), (-7, -127.5), (-13, -60), (-42, -62), (((-21.5, -128.5), 21.8), ((-27.5, -61), 21.8)), 8.5, clean, slate, (0, 0))
    shed((-5, -120.5), (23.5, -118.5), (18.7, -64), (-9.5, -66), (((9.3, -119.5), 23.2), ((4.6, -65), 23.2)), 8.0, clean, slate, (0, 0))
    # The low halls between them.
    block([(-113.5, -67), (-84, -65), (-71.5, -55), (-71.5, -38.2), (-85.5, -37.2), (-84, -11.8), (-114, -10)], 3, 14.6, slate, doors=((0, 0, 6),))
    block([(-107.5, -148.5), (-75, -146), (-80.5, -67.5), (-113, -67.2)], 3, 13.8, clean, doors=((0, -8, 7), (0, 8, 7), (3, -20, 6), (3, 20, 6)))
    block([(-35, -60.5), (-13, -59.5), (-13.5, -42.5), (-35, -41)], 3, 15.0, clean)
    block([(-12.5, -64), (19.5, -62.5), (20, -50), (-12.8, -47)], 3, 10.4, slate)
    block([(-3, -42), (9, -43), (13, -21), (-2, -20)], 3, 13.6, slate)
    block([(24, 38), (31, 37), (39, 62), (31, 64)], 3, 13.6, slate)
    block([(34, 77), (40, 75), (47, 104), (39, 105)], 3, 14.0, slate)
    block([(4, 61), (13, 60), (15, 81), (5, 82)], 3, 9.0, clean, doors=((0, 0, 5),))

    # The long warehouse on the quay: its low west aisle, its raised one, the tall hall at its back.
    L = lambda x, z: (x + (z - 20) * -0.03, z + (x - 175) * 0.035)  # noqa: E731
    P = lambda *q: [L(*c) for c in q]  # noqa: E731
    block(P((107, -14), (253, -14), (253, 110), (107, 110)), 3, 13.8, cyan, doors=((2, -60, 9), (2, -36, 9), (2, -12, 9), (2, 14, 9), (2, 40, 9)))
    block(P((98, -73), (253, -73), (253, -14), (98, -14)), 3, 14.3, slate, doors=((0, -20, 7), (0, 20, 7), (0, 50, 7), (3, 0, 6)))
    block(P((99, -14), (107, -14), (107, 110), (99, 110)), 3, 7.8, cyan, doors=((3, -44, 6), (3, -14, 6), (3, 16, 6), (3, 46, 6)))
    block(P((157, -12), (168, -12), (168, 109), (157, 109)), 13, 15.6, clean)
    block(P((218, -13.5), (252.5, -13.5), (252.5, 109.5), (218, 109.5)), 13, 14.9, clean)
    block(P((108, 110), (119, 110), (119, 117), (108, 117)), 3, 13.0, cyan)
    block(P((253.2, 46), (288, 46), (288, 114), (253.2, 114)), 3, 12.8, slate, doors=((2, 0, 8), (1, 14, 7), (1, -14, 7)))
    block(P((254, -19), (281, -19), (285, 45.5), (254, 45.5)), 3, 8.4, slate, rim=False)
    for a, b in ((254, 272), (285, 272)):                                                     # its low gable
        (x0, z0), (x1, z1), (x2, z2), (x3, z3) = L(a, -19), L(b, -19), L(b, 45.5), L(a, 45.5)
        up(clean, (x0, 8.4, z0), (x1, 14.6, z1), (x2, 14.6, z2), (x3, 8.4, z3))
        tri = [(x0, 8.4, z0), (x1, 8.4, z1), (x1, 14.6, z1)]
        slate.poly(*(tri if np.cross(np.subtract(tri[1], tri[0]), np.subtract(tri[2], tri[0]))[2] < 0 else tri[::-1]))
    block(P((288.5, -29), (331, -29), (339, -5), (335, 22), (288.5, 21)), 3, 14.3, cyan, doors=((3, 0, 8), (0, 0, 8)))
    block(P((98.5, -139), (124, -139), (122, -95.5), (96.5, -95.5)), 3, 22.0, slate, doors=((0, 0, 7), (1, 0, 6)))
    block(P((101, -148), (123, -148), (123, -139.2), (101, -139.2)), 3, 9.5, clean)
    block(P((101, -95.3), (118, -95.3), (118, -73.2), (101, -73.2)), 3, 15.5, clean)
    for i in range(7):                                                                        # skylights and fans along the raised aisles
        for x in (162.5, 235):
            a, b = L(x, -4 + i * 17)
            k.turned(p["lid"], [(0.9, 14.3), (0.9, 16.4), (1.3, 16.5), (0, 17.1)], 10, (a, 0, b))
    k.box(p["lid"], (118, 0.5, 5.0), (*[L(170, 113)[0], 9.4], L(170, 113)[1]))               # the awning over the quay doors
    block([(134, -158), (157.5, -157), (156, -130), (132.5, -131)], 3, 16.0, clean, doors=((0, 0, 6),))
    for i in range(4):
        x, z = 135 + i * 6.2, -125.6 + i * 0.3
        k.turned(p["white"], [(2.7, 4), (2.7, 12.4), (0, 14.2)], 14, (x, 0, z))
    block([(170, -159), (192, -158.5), (191, -121.5), (169.5, -123)], 3, 11.2, slate, doors=((2, 0, 6),))
    block([(192, -158.5), (233, -156), (232, -138), (191.4, -139)], 3, 14.8, clean, doors=((0, -8, 6), (0, 8, 6)))
    block([(191.4, -139), (232, -138), (231, -119.5), (191, -121.5)], 3, 11.2, slate, doors=((2, -8, 6), (2, 8, 6)))

    # The grain tanks, and the belts from one to the next.
    for x, z, r, y1, y2 in ((42.5, -170, 18.4, 18.6, 21.6), (68, -119.5, 18.4, 18.6, 21.4), (52.5, -85.5, 9.2, 19.2, 20.6), (76.8, -83, 9.4, 19.2, 20.6)):
        drum(x, z, r, y1, y2)
    blue = dict(p, steel=p["steel"])
    go = lambda a, b, **q: gallery(k, blue, a, b, **{"wide": 2.8, "high": 2.4, "bay": 6.0, "bents": 26.0, "foot": GROUND, **q})  # noqa: E731
    go((42.5, -170, 21.6), (68, -119.5, 21.6), wide=2.0, high=1.8, bents=400)
    go((68, -119.5, 21.6), (76.8, -83, 20.4), wide=2.0, high=1.8, bents=400)
    go((76.8, -83, 20.4), (52.5, -85.5, 20.4), wide=2.0, high=1.8, bents=400)
    # The transfer towers by the tanks, and the belts from them to the sheds' ridges.
    house(k, p, clean, 11, -135, 9.5, 15, 14, 27.6, 14)
    house(k, p, clean, 36.5, -130, 9.5, 8.5, 14, 27.6, 14)
    go((16, -134, 21.5), (32, -131.5, 22.0), bents=400)
    go((35, -126, 23.4), (28.5, -52, 27.0))
    go((9.8, -127.5, 21.5), (9.2, -119, 21.8), wide=2.4, high=2.0, bents=400)
    house(k, p, cyan, 28.2, -50, 7.5, 8.5, 24.5, 34.0, 24.5, foot=24)
    go((24, -47.5, 17.5), (-38, -43.8, 11.8), bents=400)
    go((31, -50, 20.0), (128, -53.5, 17.2), bents=22)
    house(k, p, clean, 67, -51.5, 8.5, 9, 14, 19.8, 14)
    house(k, p, clean, 128, -53.5, 9.5, 6.5, 14.4, 23.4)
    go((31, -46.5, 17.0), (97, -40.5, 11.2), bents=22)
    house(k, p, slate, -106.5, -54, 7.5, 8, 14.4, 18.8)
    go((-106, -51, 15.4), (-100.7, -11, 27.6), bents=400)
    # The receiving pit by the loop track, and its belt on to the tall silos.
    block([(290, -91.5), (297.5, -97), (304.5, -87), (297, -81.5)], 3, 14.6, cyan, doors=((0, 0, 5),))
    block([(306.5, -72.5), (313, -77), (320, -66.5), (313.5, -62)], 3, 13.2, cyan, doors=((2, 0, 5),))
    house(k, p, cyan, 305, -77.5, 7.0, 7.5, 13, 27.5, 13)
    house(k, p, cyan, 300, -71.5, 7.0, 6.5, 12, 22.5, 12)
    go((309, -79, 14.5), (371, -80, 22.0))

    # Belts down from the great shed's ridge to the quay's west end, and along it.
    house(k, p, cyan, -38, 92.6, 8.5, 5.5, 38.5, 47.5)
    go((-41, 93.6, 40.5), (-92, 94.8, 32.6), wide=3.2, bents=400)
    house(k, p, cyan, -95.3, 94.2, 9.0, 8.0, 26, 37.0, 26)
    go((-99.5, 95, 26.5), (-194, 97, 14.2), wide=3.2, bents=22)
    house(k, p, cyan, -194, 97.5, 13, 7, 9, 17.0, 9)
    go((-195, 101, 10.0), (-194, 119, 8.6), bents=400)
    house(k, p, cyan, -193.5, 123.5, 9.5, 9.5, 5, 17.6)
    go((-188, 122.5, 10.6), (-166, 123.2, 4.9), wide=2.6, bents=11)
    go((-166, 123.2, 4.9), (150, 133.5, 4.9), wide=2.6, high=1.7, bents=600)

    # The travelling loader's gallery: high over the quay on its portals, the shuttle and its boom out over the berth.
    a, b = (-153, 104.0), (-12, 110.5)
    F = frame(a, math.atan2(b[1] - a[1], b[0] - a[0]))
    long = math.dist(a, b)
    lattice(k, p["steel"], F, (0, 18.2), (long, 18.2), 6.0, 4.2, 6.0, 0.42)
    for d in (-3.0, 3.0):
        k.box(p["grey"], (long, 0.2, 1.3), (long / 2, 18.2, d * 1.25), F)
        guard(k, p["yellow"], [F(0, 18.4, d * 1.44), F(long, 18.4, d * 1.44)], 5.0)
    k.box(p["lid"], (long + 1, 0.25, 6.8), (long / 2, 22.5, 0), F)
    k.box(p["belt"], (long, 0.4, 1.8), (long / 2, 19.2, 0), F)
    for i in range(7):
        s = 4 + (long - 8) * i / 6
        for d in (-1, 1):
            bar(k, p["steel"], F(s, GROUND, d * 6.0), F(s, 18.2, d * 3.0), 0.75)
            k.box(p["conc"], (2.2, 0.9, 2.2), (s, GROUND - 0.2, d * 6.0), F)
        bar(k, p["steel"], F(s, 9.5, -4.9), F(s, 9.5, 4.9), 0.45)
        bar(k, p["steel"], F(s, 4.6, -5.9), F(s, 9.5, 4.9), 0.3)
        bar(k, p["steel"], F(s, 4.6, 5.9), F(s, 9.5, -4.9), 0.3)
        bar(k, p["steel"], F(s, 9.5, -4.9), F(s, 18.2, 3.0), 0.3)
        bar(k, p["steel"], F(s, 9.5, 4.9), F(s, 18.2, -3.0), 0.3)
    k.box(p["bright"], (8.0, 5.5, 8.6), (3.0, 18.0, 0), F)
    go((-12, 110.5, 18.6), (43, 113.0, 5.0), wide=3.4, bents=14)
    B = frame((-40, 109), math.atan2(28, 1.5))
    k.box(p["bright"], (7.0, 5.0, 8.0), (3.0, 19.0, 0), B)
    lattice(k, p["bright"], B, (4, 21.6), (47, 21.6), 3.4, 2.8, 4.3, 0.4)
    k.box(p["belt"], (44, 0.4, 1.6), (25, 22.4, 0), B)
    k.box(p["lid"], (42, 0.2, 3.8), (25.5, 24.5, 0), B)
    for d in (-1, 1):
        bar(k, p["bright"], B(5, 24, d * 2.2), B(4, 33.5, d * 0.9), 0.5)
        bar(k, p["bright"], B(-2, 22, d * 2.2), B(4, 33.5, d * 0.9), 0.4)
        for s in (26, 45):
            bar(k, p["dark"], B(4, 33.5, d * 0.9), B(s, 24.4, d * 1.7), 0.2)
        bar(k, p["bright"], B(10, 4.6, d * 4.2), B(10, 21.6, d * 1.9), 0.7)
    k.box(p["bright"], (3.4, 1.0, 10.0), (10, 4.4, 0), B)
    k.pipe(p["dark"], [B(46, 23.0, 0), B(46.5, 13.5, 0)], [1.1, 0.8], 12)
    k.box(p["white"], (2.4, 2.5, 2.2), (40, 19.0, 2.7), B)
    k.box(p["pane"], (2.46, 1.1, 2.26), (40, 20.0, 2.7), B)

    # The tall blue loader: an open portal on rails, its machine house in the air, a pyramid of a mast, the boom out over the water.
    T = p["bright"]
    M = frame((48.5, 131.0), math.pi / 2)                                                     # s out to the water, d to the west
    foot, deck = 5.6, 33.0
    for s in (-11.5, 11.5):
        for d in (-7.2, 7.2):
            bar(k, T, M(s, foot, d), M(s, deck, d), 1.25)
            k.box(T, (6.4, 1.2, 1.3), (s, foot - 0.4, d), M)
            for e in (-2.4, -0.8, 0.8, 2.4):
                k.pipe(p["dark"], [M(s + e, 4.6, d - 0.35), M(s + e, 4.6, d + 0.35)], 0.5, 8)
        bar(k, T, M(s, 12.5, -7.2), M(s, 12.5, 7.2), 0.9)
        bar(k, T, M(s, 12.5, -7.2), M(s, deck, 7.2), 0.55)
        bar(k, T, M(s, 12.5, 7.2), M(s, deck, -7.2), 0.55)
    for d in (-7.2, 7.2):
        for h in (12.5, 22.5):
            bar(k, T, M(-11.5, h, d), M(11.5, h, d), 0.9)
        for q in (-1, 1):
            bar(k, T, M(q * 11.5, 12.5, d), M(0, 22.5, d), 0.5)
            bar(k, T, M(0, 22.5, d), M(q * 11.5, deck, d), 0.5)
    k.box(T, (27.0, 1.4, 17.0), (0, deck, 0), M)
    guard(k, p["yellow"], [M(-13.5, deck + 1.4, -8.4), M(13.5, deck + 1.4, -8.4), M(13.5, deck + 1.4, 8.4), M(-13.5, deck + 1.4, 8.4), M(-13.5, deck + 1.4, -8.4)], 4.0)
    ring = [(41.6, 120.0), (55.4, 120.0), (55.4, 137.0), (41.6, 137.0)]
    cyan.walls(ringed(ring), deck + 1.4, 48.5)
    k.box(p["lid"], (14.6, 0.4, 17.8), (48.5, 48.5, 128.5))
    for i in range(5):
        for d in (-1, 1):
            k.box(p["pane"], (1.8, 1.1, 0.1), (-8.5 + i * 3.4, 44.5, d * 6.95), M)
    peak = 61.5
    for d in (-1, 1):                                                                         # the mast, its ties to the boom and back to the house
        bar(k, T, M(11.0, deck + 1, d * 6.2), M(7.5, peak, d * 1.2), 0.9)
        bar(k, T, M(-3.0, 48.8, d * 6.2), M(6.3, peak, d * 1.2), 0.7)
        bar(k, T, M(9.2, 48.0, d * 3.7), M(2.0, 55.5, d * 3.6), 0.4)
        for s in (24.0, 43.0):
            bar(k, T, M(7.5, peak, d * 1.2), M(s, 38.4, d * 1.9), 0.32)
    k.box(T, (3.4, 1.2, 4.0), (7.0, peak - 0.6, 0), M)
    bar(k, T, M(9.4, 47, -4.0), M(9.4, 47, 4.0), 0.5)
    lattice(k, T, M, (-16.0, 35.6), (46.0, 35.6), 4.0, 2.9, 4.4, 0.45)
    k.box(p["belt"], (62, 0.4, 1.8), (15, 36.5, 0), M)
    k.box(p["lid"], (32, 0.2, 4.4), (30, 38.6, 0), M)
    for d in (-1, 1):
        k.box(p["grey"], (33, 0.15, 1.1), (29.5, 35.6, d * 2.7), M)
        guard(k, p["yellow"], [M(13.5, 35.7, d * 3.2), M(46, 35.7, d * 3.2)], 5.0)
    k.pipe(p["steel"], [M(45.0, 36.5, 0), M(45.0, 21.0, 0)], [1.3, 0.9], 12)
    k.pipe(p["dark"], [M(45.0, 21.0, 0), M(45.0, 18.5, 0)], [0.9, 1.2], 12)
    k.box(p["white"], (2.8, 2.7, 2.6), (36, 32.6, 3.2), M)
    k.box(p["pane"], (2.86, 1.2, 2.66), (36, 33.7, 3.2), M)
    for i in range(6):                                                                        # its stairs up the landward end
        y0, y1 = 5.6 + i * 4.8, 5.6 + (i + 1) * 4.8
        q = 1 if i % 2 else -1
        bar(k, p["grey"], M(-14.0, y0, -q * 5.0), M(-14.0, y1, q * 5.0), 1.0, 0.2)
        k.box(p["grey"], (2.6, 0.2, 2.2), (-13.6, y1, q * 6.0), M)
        guard(k, p["yellow"], [M(-14.6, y0, -q * 5.0), M(-14.6, y1, q * 5.0)], 5.0)
    go((60, 118, 5.0), (52, 119.5, 9.5), wide=2.4, bents=400)
    for z in (119.5, 142.5):                                                                  # the rails it goes along
        for e in (0,):
            k.box(p["conc"], (150, 0.16, 1.4), (48, GROUND - 0.02, z))
    # On the quay: bollards, light masts, a few trucks' worth of bins.
    for x in (-60, 20, 100, 180, 260):
        k.pipe(p["grey"], [(x, GROUND, 116.8 if x < 90 else 122), (x, GROUND + 24, 116.8 if x < 90 else 122)], [0.32, 0.16], 8)
        for d in (-1.2, 0, 1.2):
            k.box(p["white"], (0.9, 0.35, 0.6), (x + d, GROUND + 24, 116.8 if x < 90 else 122))
    skins = [s.solid(n) for s, n in ((old, "old"), (cream, "cream"), (clean, "clean"), (slate, "ends"), (cyan, "cyan"), (flat, "tops"), (tank, "tanks"))]
    o = join([*skins, k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    moved(o, (0, 0), GROUND)
    shade(o, 8.0, 0.55, 10, True)
    return o


BUILD = {"vancouver-wharves": terminal}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (40, 5, 0), 520, ((330, 14), (30, 16), (200, 24), (0, 60)), 1100)

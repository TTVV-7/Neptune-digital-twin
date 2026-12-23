"""London's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/london.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import SIDES, disc, facing, pinnacle, rail, rose, statue, temple_front  # noqa: E402
from vancouver import glass, oblong, wall  # noqa: E402


def spike(k, m, F, s, y, d, w, tall):
    """A small pinnacle for where there are many of them: its shaft and its point."""
    k.box(m, (w, tall * 0.4, w), (s, y, d), F)
    k.box(m, (w * 1.15, tall * 0.62, w * 1.15), (s, y + tall * 0.38, d), F, 0.05)


def upright(k, m, F, s, y0, y1, w, d0, d1):
    """A bar up a wall, its front and its two sides only: it has no ends to see."""
    k.grid(m, [[F(s - w / 2, y, d0), F(s - w / 2, y, d1), F(s + w / 2, y, d1), F(s + w / 2, y, d0)] for y in (y0, y1)], angle=20)


def ledge(k, m, F, s0, s1, y, h, d0, d1):
    """A bar along a wall, the same way: its underside, front and top."""
    k.grid(m, [[F(s, y, d0), F(s, y, d1), F(s, y + h, d1), F(s, y + h, d0)] for s in (s0, s1)], angle=20)


def perp(k, m, F, half, y0, y1, n, storeys, pier=0.26, ribs=2, deep=0.4, butt=0.75, pins=4.2, crest=1.3, dark=None, s0=0.0):
    """A stretch of the Palace's kind of Gothic: tall windows in rows between buttresses that end in
    pinnacles, upright ribs running over windows and wall alike, a pierced parapet."""
    stone, trim, pane = m
    bay = 2 * half / n
    y = y0
    for a, b in list(storeys) + [(y1, y1)]:
        if a > y + 1e-3:
            k.poly(stone, F(s0 - half, y), F(s0 + half, y), F(s0 + half, a), F(s0 - half, a))
        if b > a:
            k.poly(dark or pane, F(s0 - half, a, -deep), F(s0 + half, a, -deep), F(s0 + half, b, -deep), F(s0 - half, b, -deep))
            k.poly(stone, F(s0 - half, a, 0), F(s0 + half, a, 0), F(s0 + half, a, -deep), F(s0 - half, a, -deep))
            for i in range(n):
                q = s0 - half + (i + 0.5) * bay
                # (The window's head: a shallow arch, drawn as its two corners.)
                w, h = bay * (1 - pier) / 2, min(1.1, (b - a) * 0.22)
                for e in (-1, 1):
                    k.poly(stone, F(q + e * w, b, -0.12), F(q + e * w, b - h, -0.12), F(q, b, -0.12))
            ledge(k, trim, F, s0 - half, s0 + half, mix(a, b, 0.52), 0.22, -deep, -deep * 0.35)
            ledge(k, trim, F, s0 - half, s0 + half, b + 0.05, 0.32, 0, 0.22)
        y = max(y, b)
    lo, hi = storeys[0][0], storeys[-1][1]
    for i in range(n + 1):
        q = s0 - half + i * bay
        upright(k, stone, F, q, y0, y1, bay * pier, -deep, 0.17)
        if butt:
            upright(k, trim, F, q, y0, y1 + 0.5, butt, 0, butt * 0.75)
            if pins:
                spike(k, trim, F, q, y1 + 0.4, butt * 0.2, butt * 0.8, pins)
        if i < n:
            for j in range(1, ribs + 1):
                r = q + bay * (pier / 2 + (1 - pier) * j / (ribs + 1))
                upright(k, trim, F, r, lo - 0.3, hi + 0.3, 0.15, -deep, 0.06)
    k.cornice(trim, F, s0 - half, s0 + half, [(0, y1 - 0.5), (0.35, y1 - 0.25), (0.35, y1 + 0.1), (0, y1 + 0.2)], False)
    if crest:
        rail(k, trim, F, s0 - half, s0 + half, y1 + 0.1, crest, 0.1, bay / 2)


def turret(k, m, trim, x, z, r, y0, y1, tall, sides=8, bands=(), top=None):
    """An eight-sided corner turret: its shaft, a crown of little pinnacles, and a pointed cap."""
    k.turned(m, [(r, y0), (r, y1)], sides, (x, 0, z), turn=TAU / sides / 2, angle=20)
    for i in range(sides):
        a = TAU * (i + 0.5) / sides
        k.box(trim, (r * 0.16, y1 - y0, r * 0.16), (x + math.cos(a) * r, y0, z + math.sin(a) * r))
    for y in bands:
        k.turned(trim, [(r, y - 0.2), (r * 1.14, y), (r * 1.14, y + 0.4), (r, y + 0.6)], sides, (x, 0, z), turn=TAU / sides / 2, angle=20)
    k.turned(trim, [(r, y1 - 0.4), (r * 1.2, y1), (r * 1.2, y1 + 0.8), (r * 0.8, y1 + 0.9)], sides, (x, 0, z), turn=TAU / sides / 2, angle=20)
    k.turned(top or m, [(r * 0.82, y1 + 0.8), (r * 0.76, y1 + tall * 0.35), (r * 0.9, y1 + tall * 0.38), (r * 0.5, y1 + tall * 0.55), (0.06, y1 + tall)], sides, (x, 0, z), turn=TAU / sides / 2, angle=20)


def slated(k, m, x0, x1, z0, z1, y0, y1, hip=0.0, along="x"):
    """A pitched roof on an oblong, its ridge along x (or z), its ends sloped back by `hip`."""
    P = (lambda u, y, v: (u, y, v)) if along == "x" else (lambda u, y, v: (v, y, u))
    a0, a1, b0, b1 = (x0, x1, z0, z1) if along == "x" else (z0, z1, x0, x1)
    c = (b0 + b1) / 2
    k.poly(m, P(a0, y0, b1), P(a1, y0, b1), P(a1 - hip, y1, c), P(a0 + hip, y1, c))
    k.poly(m, P(a0, y0, b0), P(a1, y0, b0), P(a1 - hip, y1, c), P(a0 + hip, y1, c))
    for a, h in ((a0, hip), (a1, -hip)):
        k.poly(m, P(a, y0, b0), P(a, y0, b1), P(a + h, y1, c))


# --------------------------------------------------------------- Elizabeth Tower (Big Ben)

def big_ben():
    # Square, 12 m a side, 96 m to its cross: a panelled shaft with slits of windows, the clock's storey
    # standing out over it, the bells behind their openings, an iron roof in two leaps with gilding.
    k = Kit()
    stone, trim = mat("stone", 0xC9B083, 0.9), mat("carved", 0xD6C193, 0.88)
    dark = glass(0x2B3138)
    iron = mat("bb_iron", 0x3E4A55, 0.55, 0.35)
    gold = mat("bb_gold", 0xD8A93C, 0.32, 0.75)
    blue = mat("bb_blue", 0x1F3F73, 0.55, 0.1)
    dial = mat("bb_dial", 0xF3EFDF, 0.4, 0.0, 0xF3EBD0, 0.35)
    black = mat("bb_hands", 0x10233F, 0.4, 0.3)
    h, top = 5.75, 49.0
    k.box(stone, (2 * h + 2.6, 2.0, 2 * h + 2.6), (0, 0, 0))
    k.band(trim, oblong(-h - 1.3, h + 1.3, -h - 1.3, h + 1.3)[::-1], [(0, 1.6), (0.3, 1.8), (0.3, 2.2), (-0.7, 3.0)])
    for ax, az in SIDES:
        F = facing(ax * h, az * h, ax, az)
        # The shaft: three lights a side in seven storeys, ribs running all the way up.
        k.poly(stone, F(-h, 2), F(h, 2), F(h, top), F(-h, top))
        for j in range(7):
            y = 4.6 + j * 6.3
            for s in (-2.55, 0, 2.55):
                for e in (-0.42, 0.42):
                    k.box(dark, (0.5, 3.7, 0.1), (s + e, y, 0.0), F)
                    k.poly(trim, F(s + e - 0.25, y + 3.7, 0.12), F(s + e + 0.25, y + 3.7, 0.12), F(s + e, y + 4.25, 0.12))
                k.box(trim, (2.1, 0.5, 0.24), (s, y - 0.9, 0.1), F)
            k.box(trim, (2 * h, 0.34, 0.42), (0, y + 4.6, 0.12), F)
        for s in (-3.85, -1.28, 1.28, 3.85):
            k.box(trim, (0.42, top - 2, 0.55), (s, 2, 0.14), F)
        for s in (-2.55, 0, 2.55):
            k.box(trim, (0.16, top - 2, 0.3), (s, 2, 0.06), F)
        for s in (-5.1, 5.1):
            k.box(stone, (1.5, top - 1, 0.9), (s, 1.5, 0.2), F)
            for e in (-0.5, 0.5):
                k.box(trim, (0.18, top - 2, 0.2), (s + e, 2, 0.72), F)
        # Corbels out to the clock's storey, a line of shields under it.
        w = 6.55
        k.grid(trim, [[F(-h, top - 1.2, 0.0), F(h, top - 1.2, 0.0)], [F(-w, top + 1.4, w - h), F(w, top + 1.4, w - h)]], angle=20)
        G = facing(ax * w, az * w, ax, az)
        k.poly(stone, G(-w, top + 1.4), G(w, top + 1.4), G(w, 62.4), G(-w, 62.4))
        for i in range(11):
            k.box(trim, (0.24, 1.7, 0.3), (mix(-w + 0.9, w - 0.9, i / 10), top + 1.4, 0.1), G)
        # The dial, 6.9 m across, in its gilded square.
        c = 56.4
        k.box(gold, (9.1, 9.1, 0.24), (0, c - 4.55, 0.05), G)
        k.box(blue, (8.6, 8.6, 0.3), (0, c - 4.3, 0.08), G)
        k.grid(gold, [disc(G, r, d, 0, c, 40) for r, d in ((3.95, 0.2), (3.95, 0.5), (3.55, 0.5), (3.55, 0.3))], True, 25)
        k.poly(dial, *disc(G, 3.56, 0.34, 0, c, 40))
        for r, t in ((3.3, 0.07), (2.5, 0.06), (0.9, 0.05)):
            k.grid(black, [disc(G, r + e, 0.37, 0, c, 40) for e in (-t, t)], True, 25)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(black, [G(math.cos(a) * r, c + math.sin(a) * r, 0.38) for r in (2.58, 3.24)], 0.11, 4)
            k.pipe(black, [G(math.cos(a + TAU / 24) * r, c + math.sin(a + TAU / 24) * r, 0.37) for r in (0.95, 2.46)], 0.035, 3)
        for a, r, t in ((math.radians(90 - 304), 2.0, 0.17), (math.radians(90 - 48), 3.1, 0.1)):
            k.pipe(black, [G(math.cos(a) * q, c + math.sin(a) * q, 0.46) for q in (-0.7, r)], t, 4)
        k.ball(gold, 0.22, G(0, c, 0.48))
        for e in (-1, 1):
            for f in (-1, 1):
                k.poly(gold, *[G(e * x, c + f * y, 0.42) for x, y in ((4.15, 4.15), (4.15, 3.0), (3.0, 4.15))])
        # Pillars either side of it, the gilded band over it.
        for s in (-5.0, 5.0):
            k.box(trim, (0.5, 11, 0.6), (s, top + 1.4, 0.15), G)
        for s in (-5.9, 5.9):
            k.box(stone, (1.5, 13.6, 1.2), (s, top + 0.6, 0.1), G)
        k.box(gold, (2 * w, 0.4, 0.5), (0, 61.3, 0.2), G)
        k.cornice(trim, G, -w - 0.5, w + 0.5, [(0, 62.0), (0.7, 62.5), (0.7, 63.1), (0, 63.2)], False)
        rail(k, gold, G, -w, w, 63.1, 1.0, 0.45, 0.8)
        # The belfry: seven tall openings a side.
        q = 5.6
        B = facing(ax * q, az * q, ax, az)
        k.poly(dark, B(-q, 63.1, -0.7), B(q, 63.1, -0.7), B(q, 68.4, -0.7), B(-q, 68.4, -0.7))
        for i in range(8):
            s = mix(-q + 0.35, q - 0.35, i / 7)
            k.box(trim, (0.5, 5.3, 0.6), (s, 63.1, -0.3), B)
            if i < 7:
                t = (2 * q - 0.7) / 7
                for e in (0, 1):
                    k.poly(trim, B(s + e * t, 66.6, -0.15), B(s + e * t, 68.2, -0.15), B(s + t / 2, 68.2, -0.15))
        k.cornice(gold, B, -q - 0.3, q + 0.3, [(0, 68.2), (0.5, 68.5), (0.5, 68.9), (0, 69.1)], False)
        # The iron roof's first leap, two rows of dormers with gilded points.
        a, b = 5.7, 3.35
        k.poly(iron, *[(x, y, z) for x, y, z in ((B(-a, 0, 0)[0], 69.0, B(-a, 0, 0)[2]), (B(a, 0, 0)[0], 69.0, B(a, 0, 0)[2]))], *[(facing(ax * b, az * b, ax, az)(s, 78.6)) for s in (b, -b)])
        for y, n in ((70.6, 5), (74.2, 3)):
            t = (y - 69.0) / 9.6
            r = mix(a, b, t)
            D = facing(ax * r, az * r, ax, az)
            for i in range(n):
                s = (i - (n - 1) / 2) * 1.75
                k.box(iron, (0.85, 1.5, 1.2), (s, y, -0.1), D)
                k.poly(gold, D(s - 0.6, y + 1.5, 0.52), D(s + 0.6, y + 1.5, 0.52), D(s, y + 2.7, 0.52))
                k.poly(dark, D(s - 0.3, y + 0.2, 0.52), D(s + 0.3, y + 0.2, 0.52), D(s + 0.3, y + 1.4, 0.52), D(s - 0.3, y + 1.4, 0.52))
        # The lantern's gallery, lit when Parliament sits.
        L = facing(ax * 3.1, az * 3.1, ax, az)
        k.cornice(gold, L, -3.6, 3.6, [(0, 78.4), (0.5, 78.7), (0.5, 79.2), (0, 79.3)], False)
        rail(k, gold, L, -3.4, 3.4, 79.2, 0.8, 0.35, 0.7)
        for i in range(6):
            k.box(iron, (0.28, 4.2, 0.28), (mix(-2.7, 2.7, i / 5), 79.2, -0.4), L)
        k.poly(dark, L(-2.7, 79.2, -0.8), L(2.7, 79.2, -0.8), L(2.7, 83.4, -0.8), L(-2.7, 83.4, -0.8))
        k.cornice(gold, L, -3.1, 3.1, [(-0.4, 83.2), (0.25, 83.5), (0.25, 83.9), (-0.4, 84.0)], False)
        # The second leap, up to the cross.
        T = facing(ax * 2.9, az * 2.9, ax, az)
        k.poly(iron, T(-2.9, 83.9), T(2.9, 83.9), T(0.3, 93.2, -2.6), T(-0.3, 93.2, -2.6))
        k.box(iron, (0.7, 1.2, 1.0), (0, 85.6, -0.6), T)
        k.poly(gold, T(-0.55, 86.8, -0.08), T(0.55, 86.8, -0.08), T(0, 88.0, -0.08))
    k.poly(iron, *[(x, 63.1, z) for x, z in oblong(-6.4, 6.4, -6.4, 6.4)])
    for x in (-1, 1):
        for z in (-1, 1):
            # A pinnacle at each corner of the clock's storey; gilded ribs down the roof's edges.
            k.box(trim, (1.5, 5.2, 1.5), (x * 5.95, 62.6, z * 5.95))
            k.turned(trim, [(1.15, 67.8), (0.9, 68.4), (0.08, 73.6)], 8, (x * 5.95, 0, z * 5.95), angle=20)
            k.ball(gold, 0.24, (x * 5.95, 73.7, z * 5.95), segs=8, rings=6)
            k.pipe(gold, [(x * 5.6, 69.1, z * 5.6), (x * 3.3, 78.6, z * 3.3)], 0.17, 4)
            k.pipe(gold, [(x * 2.85, 83.9, z * 2.85), (x * 0.3, 93.2, z * 0.3)], 0.12, 4)
    k.turned(gold, [(0.3, 92.8), (0.75, 93.2), (0.75, 93.7), (0.2, 94.1), (0.5, 94.7), (0.12, 95.2), (0.1, 97.6)], 12)
    k.box(gold, (1.1, 0.16, 0.16), (0, 96.6, 0))
    k.box(gold, (0.16, 0.16, 1.1), (0, 96.6, 0))
    return k.node("big-ben", 6.0, 0.45, 16)


# ------------------------------------------------------------- the Palace of Westminster

def parliament():
    # +x is north, +z the river. The long river front with its towers in pairs, the Victoria Tower at the
    # south-west corner, the Central Tower's spire, Westminster Hall under its great slate roof, and the
    # porch between them. (The clock tower is a file of its own: big_ben.)
    k = Kit()
    stone, trim = mat("stone", 0xC7AE80, 0.9), mat("carved", 0xD4BF92, 0.88)
    pane = glass(0x39424A)
    slate = mat("pw_iron", 0x6A6E6E, 0.7, 0.2)
    old = mat("pw_hall", 0xBFB49A, 0.92)
    hall = mat("pw_slate", 0x5B6067, 0.75, 0.1)
    gold = mat("pw_gold", 0xD8A93C, 0.35, 0.7)
    door = mat("pw_door", 0x3A2C22, 0.8)
    M = (stone, trim, pane)
    three = [(2.6, 5.6), (7.6, 13.6), (15.6, 19.6)]

    # The river front, between its end pavilions, on its terrace.
    k.box(old, (268, 3.2, 12), (-1, -3.2, 43))
    perp(k, M, facing(-1, 37, 0, 1), 103.5, 0, 21.4, 34, three)
    for x0, x1, z in ((-134.5, -105, 51.5), (103, 132, 43.5)):
        c, h = (x0 + x1) / 2, (x1 - x0) / 2
        perp(k, M, facing(c, z, 0, 1), h, 0, 22.5, 5, three)
        for e, x in ((-1, x0), (1, x1)):
            d = (z - 30) / 2
            perp(k, M, facing(x, 30 + d, e, 0), d, 0, 22.5, max(2, round(d / 2.8)), three, pins=3.4)
        for x in (x0 + 4.7, x1 - 4.7):
            tower(k, M, slate, gold, x, z - 5, 4.7, 5.4, 20, 30.5, 9)
    # The pair that mark its middle.
    for x in (-37.5, 33.5):
        tower(k, M, slate, gold, x, 32, 4.9, 5.6, 0, 34.5, 10)
    perp(k, M, facing(-2, 37.6, 0, 1), 30.5, 21.4, 26.8, 11, [(22.6, 25.6)], pins=3.4)
    k.poly(slate, (-32, 26.8, 26.5), (28, 26.8, 26.5), (28, 26.8, 37.4), (-32, 26.8, 37.4))
    slated(k, slate, -32, 28, 27, 37, 27.2, 31.5, 3)
    # The north and south ends, the west side over Old Palace Yard, the side of New Palace Yard.
    perp(k, M, facing(132, 0, 1, 0), 29.5, 0, 21.4, 11, three)
    perp(k, M, facing(-135.2, 2.5, -1, 0), 27.5, 0, 21.4, 10, three)
    perp(k, M, facing(-62.8, -48.5, 0, -1), 53, 0, 19.6, 20, [(2.6, 8.0), (10.4, 17.4)])
    perp(k, M, facing(107, -31, 0, -1), 24, 0, 17.8, 10, [(1.0, 5.4), (7.4, 11.4), (13.0, 16.2)])
    perp(k, M, facing(84, -41, 1, 0), 9, 0, 19, 4, three[:2] + [(15.0, 17.4)])
    # Behind them: roofs in ranks of iron, and the courts between.
    k.poly(slate, *[(x, 20.6, z) for x, z in ((-135, -47), (-10, -47), (-10, -30), (132, -30), (132, 37), (-135, 37))])
    for x0, x1, z0, z1, y, r in ((-134, 131, 26, 36, 21.2, 27.4), (-112, -11, -47, -37, 19.6, 26.0), (-110, -20, -10, 4, 20.6, 28.6), (12, 130, -10, 4, 20.6, 28.0), (84, 130, -30, -20, 19.0, 24.4), (-110, -20, 10, 20, 20.6, 25.4), (15, 128, 10, 20, 20.6, 25.4)):
        slated(k, slate, x0, x1, z0, z1, y, r, 2.4)
        n = max(2, round((x1 - x0) / 17))
        for i in range(n):
            x = mix(x0 + 6, x1 - 6, (i + 0.5) / n)
            k.turned(slate, [(0.75, r - 1.6), (0.7, r + 1.6), (0.95, r + 1.8), (0.1, r + 4.2)], 8, (x, 0, (z0 + z1) / 2), angle=20)
    for x in (-122, -92, -58, -20, 20, 56, 90, 118):
        for z in (7, -16):
            turret(k, stone, trim, x, z, 1.5, 20, 30.5, 5, top=slate)

    # The Victoria Tower: 98 m, an arch 15 m high for the sovereign's coach, three tiers of windows over it.
    cx, cz, h = -127.2, -35.6, 9.6
    for ax, az in SIDES:
        F = facing(cx + ax * h, cz + az * h, ax, az)
        if (ax, az) in ((0, -1), (-1, 0)):
            k.arch(stone, F, -h, h, 0, 24, 0, 4.0, 11.4, 0, 2.6, 10, (0.9, 0.5), door, rise=1.35)
            for i in range(2):
                q = 4.9 + i * 0.9
                top = [(-q * math.cos(math.pi * j / 12), 11.4 + q * 1.35 * math.sin(math.pi * j / 12)) for j in range(13)]
                k.pipe(trim, [F(-q, 0, 0.3)] + [F(s, y, 0.3) for s, y in top] + [F(q, 0, 0.3)], 0.16, 4, caps=False)
            for i in range(9):
                statue(k, trim, F(mix(-6.2, 6.2, i / 8), 19.4, 0.5), 2.6)
        else:
            k.poly(stone, F(-h, 0), F(h, 0), F(h, 24), F(-h, 24))
        k.box(trim, (2 * h, 0.6, 0.9), (0, 23.4, 0.3), F)
        # The tiers.
        for y0, y1 in ((26, 40), (43.6, 57.6), (61.2, 77)):
            k.poly(stone, F(-h, y0 - 2.6), F(h, y0 - 2.6), F(h, y0), F(-h, y0))
            for i in range(3):
                s = (i - 1) * 5.1
                k.arch(stone, F, s - 2.55 - (0.0 if i else h - 7.65), s + 2.55 + (0.0 if i < 2 else h - 7.65), y0, y1 + 0.99, s, 1.75, y1 - 2.2, y0, 0.8, 6, (0.3, 0.25), pane, rise=1.25)
                for e in (-0.6, 0.6):
                    k.box(trim, (0.2, y1 - y0 - 1.0, 0.25), (s + e, y0, -0.55), F)
                k.box(trim, (3.5, 0.35, 0.3), (s, mix(y0, y1, 0.48), -0.5), F)
            for s in (-7.65, -2.55, 2.55, 7.65):
                k.box(trim, (0.6, y1 - y0 + 3.4, 0.7), (s, y0 - 2.4, 0.2), F)
            for i in range(13):
                k.box(trim, (0.2, 1.7, 0.24), (mix(-7, 7, i / 12), y0 - 2.3, 0.1), F)
            k.box(trim, (2 * h, 0.5, 0.8), (0, y1 + 0.75, 0.3), F)
        k.poly(stone, F(-h, 77.9), F(h, 77.9), F(h, 84.4), F(-h, 84.4))
        for i in range(17):
            k.box(trim, (0.26, 4.4, 0.3), (mix(-7.2, 7.2, i / 16), 79.2, 0.1), F)
        k.cornice(trim, F, -h, h, [(0, 83.8), (0.7, 84.3), (0.7, 85.0), (0, 85.1)], False)
        rail(k, trim, F, -h, h, 85.0, 2.2, 0.4, 1.0)
        for s in (-4.8, 0, 4.8):
            pinnacle(k, trim, F, s, 85.0, 0.3, 0.8, 6.4)
    k.poly(slate, *[(cx + x, 84.6, cz + z) for x, z in oblong(-h, h, -h, h)])
    slated(k, slate, cx - 7, cx + 7, cz - 7, cz + 7, 84.6, 89.5, 6.9)
    for x in (-1, 1):
        for z in (-1, 1):
            turret(k, stone, trim, cx + x * h, cz + z * h, 2.35, 0, 87.5, 11.2, bands=(23.6, 41.4, 59, 78.4, 82), top=trim)
            k.pipe(gold, [(cx + x * h, 98.4, cz + z * h), (cx + x * h, 100.6, cz + z * h)], 0.1, 4)
    k.pipe(slate, [(cx, 89, cz), (cx, 120, cz)], 0.22, 6)
    flag(k, (cx, 119.6, cz), 5.4, 2.8)

    # The Central Tower: an eight-sided lantern and spire over the lobby, 91 m.
    c = (-3.2, 0, -11)
    k.turned(stone, [(12.6, 18), (12.6, 40)], 8, c, turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        F = facing(c[0] + math.cos(a) * 11.64, c[2] + math.sin(a) * 11.64, math.cos(a), math.sin(a))
        for s in (-2.1, 2.1):
            k.box(pane, (2.7, 12, 0.2), (s, 26, 0.0), F)
            k.poly(pane, F(s - 1.35, 38, 0.1), F(s + 1.35, 38, 0.1), F(s, 39.4, 0.1))
            k.box(trim, (0.2, 13, 0.3), (s, 26, 0.1), F)
        rail(k, trim, F, -4.8, 4.8, 40.2, 1.5, 0.2, 1.0)
        G = facing(c[0] + math.cos(a) * 6.0, c[2] + math.sin(a) * 6.0, math.cos(a), math.sin(a))
        k.box(pane, (2.6, 10.4, 0.2), (0, 47.5, 0.0), G)
        k.poly(pane, G(-1.3, 57.9, 0.1), G(1.3, 57.9, 0.1), G(0, 60, 0.1))
        k.box(trim, (0.2, 12, 0.3), (0, 47.5, 0.1), G)
        k.add(trim, [G(-2.6, 60.2, 0.3), G(2.6, 60.2, 0.3), G(0, 65.8, 0.1)], [(0, 1, 2)], 20)
        a += TAU / 16
        F = facing(c[0] + math.cos(a) * 12.4, c[2] + math.sin(a) * 12.4, math.cos(a), math.sin(a))
        k.box(trim, (1.3, 22, 1.4), (0, 19, 0), F)
        pinnacle(k, trim, F, 0, 41, -0.1, 1.2, 10)
        k.pipe(stone, [F(0, 44, -0.6), F(0, 50.5, -5.4)], 0.42, 4)
        F = facing(c[0] + math.cos(a) * 6.4, c[2] + math.sin(a) * 6.4, math.cos(a), math.sin(a))
        k.box(trim, (0.9, 17, 0.9), (0, 44, 0), F)
        pinnacle(k, trim, F, 0, 61, 0, 0.85, 7.4)
    k.turned(stone, [(12.6, 40), (6.5, 45.4), (6.5, 62), (5.4, 62.4), (0.5, 88.6)], 8, c, turn=TAU / 16, angle=20)
    for y, r in ((70, 3.94), (78, 2.4)):
        k.turned(trim, [(r, y), (r + 0.4, y + 0.3), (r + 0.4, y + 0.7), (r, y + 1)], 8, c, turn=TAU / 16, angle=20)
    k.turned(gold, [(0.5, 88.4), (0.8, 88.9), (0.1, 89.6), (0.08, 92.4)], 8, c)

    # Westminster Hall: the old King's hall, buttressed, its north front between two square towers.
    z0, z1, zc = -75.5, -51.5, -63.5
    for z, s in ((z0, -1), (z1, 1)):
        F = facing(43, z, 0, s)
        k.poly(old, F(-41, 0), F(41, 0), F(41, 13.4), F(-41, 13.4))
        for i in range(13):
            q = mix(-40, 40, i / 12)
            k.box(old, (1.5, 12.4, 2.4), (q, 0, 0.6), F, 0.8)
            if i < 12:
                k.box(pane, (2.2, 3.2, 0.16), (q + 3.33, 8.4, 0), F)
                k.poly(pane, F(q + 2.23, 11.6, 0.08), F(q + 4.43, 11.6, 0.08), F(q + 3.33, 12.8, 0.08))
        k.cornice(old, F, -41, 41, [(0, 13), (0.4, 13.2), (0.4, 13.9), (0, 14)], False)
    slated(k, hall, 3, 83, z0 - 0.6, z1 + 0.6, 13.4, 28.4)
    for i in range(3):
        x = 22 + i * 21
        k.turned(hall, [(1.5, 26), (1.4, 31.2), (1.8, 31.4), (0.1, 35.6)], 6, (x, 0, zc), angle=20)
    F = facing(84, zc, 1, 0)
    k.arch(old, F, -7.6, 7.6, 0, 8.6, 0, 2.5, 3.8, 0, 2.0, 8, (0.7, 0.4), door, rise=1.2)
    k.arch(old, F, -7.6, 7.6, 8.6, 22.0, 0, 5.4, 12.6, 9.6, 0.8, 10, (0.5, 0.35), pane, rise=1.35)
    k.poly(old, F(-7.6, 22.0), F(7.6, 22.0), F(0, 30.2))
    for j in range(1, 9):
        s = mix(-5.4, 5.4, j / 9)
        k.box(trim, (0.2, 3.0 + 7.3 * math.sqrt(max(0, 1 - (s / 5.4) ** 2)), 0.25), (s, 9.6, -0.5), F)
    k.box(trim, (10.8, 0.4, 0.4), (0, 12.6, -0.5), F)
    for e in (-1, 1):
        k.box(old, (6.2, 25.4, 6.2), (e * 10.4, 0, -2.2), F)
        for y in (6, 13, 19):
            for q in (-1.1, 1.1):
                k.box(pane, (1.0, 3.6, 0.2), (e * 10.4 + q, y, 0.92), F)
            k.box(trim, (6.5, 0.35, 6.5), (e * 10.4, y + 4.8, -2.2), F)
        for i in range(4):
            k.box(old, (1.1, 1.4, 6.3), (e * 10.4 + (i - 1.5) * 1.7, 25.4, -2.2), F)
        statue(k, trim, F(e * 5.6, 5.2, 0.6), 2.4)
    # St Stephen's porch, over the yard: a great window to the south, turrets at its corners.
    c = (-2.6, -67)
    for ax, az, w, d in ((-1, 0, 14.6, 7.6), (1, 0, 14.6, 7.6), (0, -1, 7.6, 14.6)):
        F = facing(c[0] + ax * d, c[1] + az * d, ax, az)
        if az:
            k.arch(stone, F, -w, w, 0, 24, 0, 4.2, 14.5, 5.8, 0.9, 10, (0.6, 0.35), pane, rise=1.3)
            k.box(door, (4.2, 4.4, 0.3), (0, 0, 0.02), F)
            for j in range(1, 7):
                k.box(trim, (0.18, 13, 0.25), (mix(-4.2, 4.2, j / 7), 5.8, -0.6), F)
        else:
            perp(k, M, F, w, 0, 24, 5, [(2.6, 8.4), (10.6, 20.4)], pins=4)
        k.cornice(trim, F, -w, w, [(0, 23.6), (0.5, 24), (0.5, 24.6), (0, 24.8)], False)
        rail(k, trim, F, -w, w, 24.6, 1.5, 0.2, 1.0)
    k.poly(slate, *[(c[0] + x, 24.4, c[1] + z) for x, z in oblong(-7.6, 7.6, -14.6, 14.6)])
    for x in (-1, 1):
        turret(k, stone, trim, c[0] + x * 7.6, c[1] - 14.6, 1.45, 0, 27.5, 6.5, bands=(9, 17, 24))
    slated(k, slate, -10, 4, -51, -28, 20.6, 27.5, 0, "z")
    # The low range along the hall's west side, over the lawn with Cromwell on it.
    perp(k, M, facing(40, -84, 0, -1), 28, 0, 12.4, 9, [(1.6, 5.0), (6.8, 10.8)], pins=3.4)
    k.poly(slate, (12, 12.4, -84), (68, 12.4, -84), (68, 12.4, -76), (12, 12.4, -76))
    for x, e in ((68, 1), (12, -1)):
        F = facing(x, -80, e, 0)
        k.poly(stone, F(-4, 0), F(4, 0), F(4, 12.4), F(-4, 12.4))
    return k.node("parliament", 6.0, 0.5, 8)


def tower(k, M, slate, gold, x, z, hx, hz, y0, y1, tall):
    """One of the river front's small towers: windows on all its sides, a turret at each corner, a
    steep iron roof with a crest along it."""
    stone, trim, pane = M
    for ax, az in SIDES:
        w = hz if ax else hx
        F = facing(x + ax * hx, z + az * hz, ax, az)
        perp(k, M, F, w, y0, y1, 2, [(y1 - 8.6, y1 - 2.6)] if y0 else [(2.6, 5.6), (7.6, 13.6), (15.6, 19.6), (y1 - 9, y1 - 2.6)], pins=0, butt=0.5)
    slated(k, slate, x - hx, x + hx, z - hz, z + hz, y1 + 0.2, y1 + tall * 0.8, hx * 0.7)
    for i in range(5):
        k.box(gold, (0.12, 0.9, 0.12), (x + (i - 2) * 0.55, y1 + tall * 0.8, z))
    for a in (-1, 1):
        for b in (-1, 1):
            turret(k, stone, trim, x + a * hx, z + b * hz, 0.95, y0, y1 + 1.4, 5.4, bands=(y1 - 1.6,), top=slate)


def flag(k, at, w, h):
    """The Union Flag flying from a mast, out along +x and rippling."""
    n = 8
    blue, red, white = mat("flag_blue", 0x1D2F6F, 0.8), mat("flag_red", 0xC4202F, 0.8), mat("flag_white", 0xF1F1EE, 0.8)

    def P(u, v, d=0.0):
        s = u * w
        return (at[0] + s * 0.96, at[1] - h * (1 - v) - s * 0.05, at[2] + math.sin(u * 7.0) * w * 0.045 * u + d)

    def strip(m, pts, d):
        for q in (-d, d):
            k.grid(m, [[P(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + e, q) for i in range(n + 1)] for e in (0, 1) for a, b in [pts[e]]], angle=60)

    strip(blue, (((0, 0), (1, 0)), ((0, 0), (1, 0))), 0)
    for q in (-0.012, 0.012):
        k.grid(blue, [[P(i / n, v, q * 0.5) for i in range(n + 1)] for v in (0, 1)], angle=60)
        for y0, y1 in ((0, 1), (1, 0)):
            for m, t, e in ((white, 0.1, 1.0), (red, 0.034, 1.6)):
                k.grid(m, [[P(i / n, min(1, max(0, mix(y0, y1, i / n) + o)), q * e) for i in range(n + 1)] for o in (-t, t)], angle=60)
        for m, t, e in ((white, 0.17, 2.2), (red, 0.1, 2.8)):
            k.grid(m, [[P(i / n, 0.5 + o, q * e) for i in range(n + 1)] for o in (-t, t)], angle=60)
            k.grid(m, [[P(0.5 + o * h / w, v, q * e) for v in (0, 0.5, 1)] for o in (-t, t)], angle=60)


# --------------------------------------------------------------------- St Paul's Cathedral

def light(k, m, F, s, y0, y1, half, deep=0.12, back=None, frame=None, w=0.25):
    """An upright oblong window laid on a wall, a frame round it."""
    k.poly(back, F(s - half, y0, deep * 0.3), F(s + half, y0, deep * 0.3), F(s + half, y1, deep * 0.3), F(s - half, y1, deep * 0.3))
    if frame:
        for e in (-1, 1):
            upright(k, frame, F, s + e * (half + w / 2), y0 - w, y1 + w, w, 0, deep)
        ledge(k, frame, F, s - half - w, s + half + w, y1, w, 0, deep)
        ledge(k, frame, F, s - half - w * 1.4, s + half + w * 1.4, y0 - w, w, 0, deep * 1.8)


def gable(k, m, F, s, y, half, rise, d=0.45, t=0.3):
    """A small pediment on a wall."""
    k.add(m, [F(s - half, y, d), F(s + half, y, d), F(s, y + rise, d), F(s - half, y, 0), F(s + half, y, 0), F(s, y + rise, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)


def st_pauls():
    # +x is the west front, over the steps at the top of Ludgate Hill. Two storeys of paired flat columns all
    # the way round, a portico on a portico between two towers, and the dome in its ring of columns, 111 m up.
    k = Kit()
    stone, trim = mat("stone", 0xD8D2C3, 0.9), mat("carved", 0xE4DFD2, 0.88)
    pane = glass(0x323A42)
    lead = mat("sp_lead", 0x8B969D, 0.62, 0.18)
    gold = mat("sp_gold", 0xD8A93C, 0.32, 0.75)
    door = mat("sp_door", 0x3B2A20, 0.8)
    zc = -1.5
    A, B, C = 14.2, 27.4, 32.4

    def side(F, half, n, windows=True):
        """The two storeys of wall: an arched window below, a niche with its pediment above, columns in pairs between."""
        g = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * g
            k.arch(stone, F, s - g / 2, s + g / 2, 1.8, A, s, min(1.55, g * 0.26), 8.0, 4.0, 0.55, 7, (0.35, 0.22), pane)
            k.poly(stone, F(s - g / 2, A), F(s + g / 2, A), F(s + g / 2, C - 2), F(s - g / 2, C - 2))
            light(k, None, F, s, 17.6, 22.8, min(1.15, g * 0.2), 0.2, pane if i % 2 else trim, trim, 0.3)
            gable(k, trim, F, s, 23.4, min(1.9, g * 0.32), 1.2, 0.5)
        for i in range(n + 1):
            q = -half + i * g
            for e in ((-0.62, 0.62) if g > 5 else (0,)):
                for y0, y1 in ((1.8, A - 1.2), (A + 1.6, B - 0.6)):
                    upright(k, trim, F, q + e, y0, y1, 0.85, 0, 0.38)
                    k.box(trim, (1.12, 0.9, 0.62), (q + e, y1 - 0.9, 0.25), F)
        for y, d in ((A - 1.1, 0.7), (B - 0.4, 1.05)):
            k.cornice(trim, F, -half - 0.6, half + 0.6, [(0.4, y), (0.4, y + 1.0), (d, y + 1.5), (d, y + 2.0), (0, y + 2.3)], False)
        ledge(k, trim, F, -half - 0.3, half + 0.3, 1.2, 0.6, 0, 0.45)
        k.poly(stone, F(-half, 0), F(half, 0), F(half, 1.9), F(-half, 1.9))
        rail(k, trim, F, -half, half, C - 2.4, 1.9, 0.2, 0.75)

    # The nave and the choir, the crossing's arms, the round east end.
    for s in (-1, 1):
        side(facing(38.5, zc + s * 18.6, 0, s), 22.5, 5)
        side(facing(-49.5, zc + s * 18.6, 0, s), 20.5, 5)
        for x, e in ((13.6, 1), (-29.6, -1)):
            side(facing(x, zc + s * 28, e, 0), 9.6, 2)
        F = facing(-8, zc + s * 37.6, 0, s)
        side(F, 21.6, 5)
        # The half-round porch at the end of each arm.
        k.turned(trim, [(7.2, 0), (7.2, 2.2), (6.4, 2.2)], 20, (-8, 0, zc + s * 37.6), a0=0 if s > 0 else math.pi, a1=math.pi if s > 0 else TAU)
        for i in range(6):
            a = s * math.pi * (i + 0.5) / 6
            k.turned(trim, [(0.72, 2.2), (0.62, 12.2), (0.85, 12.6)], 10, (-8 + math.cos(a) * 5.9, 0, zc + s * 37.6 + math.sin(a) * 5.9))
        k.turned(trim, [(5.2, 12.6), (6.7, 12.6), (6.8, 13.8), (7.4, 14.2), (7.4, 14.8), (6.6, 15.0), (6.4, 16.2), (0, 17.6)], 20, (-8, 0, zc + s * 37.6), a0=0 if s > 0 else math.pi, a1=math.pi if s > 0 else TAU)
        temple_front(k, stone, trim, F, 9.2, C - 1.2, 4.6, 1.2, 0.7, False)
        for q in (-9, -4.5, 0, 4.5, 9):
            statue(k, trim, F(q, C - 0.8 + (4.6 if not q else 2.3 if abs(q) < 5 else 0), 0), 3.6)
    F = facing(-70, zc, -1, 0)
    for s in (-1, 1):
        k.poly(stone, F(s * 19, 0), F(s * 7.6, 0), F(s * 7.6, C - 2), F(s * 19, C - 2))
        rail(k, trim, F, min(s * 19, s * 7.6), max(s * 19, s * 7.6), C - 2.4, 1.9, 0.2, 0.9)
        light(k, None, F, s * 13.4, 5, 10.6, 1.5, 0.2, pane, trim, 0.35)
        light(k, None, F, s * 13.4, 18, 23.4, 1.3, 0.2, pane, trim, 0.35)
    k.turned(stone, [(7.8, 0), (7.8, C - 2)], 16, (-70, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    for y, d in ((A - 1.1, 0.7), (B - 0.4, 1.0)):
        k.turned(trim, [(7.8, y), (8.1, y + 0.9), (7.8 + d, y + 1.4), (7.8 + d, y + 2.0), (7.8, y + 2.3)], 16, (-70, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    for i in range(3):
        a = math.pi * (0.5 + (i + 0.5) / 3)
        G = facing(-70 + math.cos(a) * 7.7, zc + math.sin(a) * 7.7, math.cos(a), math.sin(a))
        for y0, y1 in ((4.4, 10.4), (17.4, 23.6)):
            light(k, None, G, 0, y0, y1, 1.35, 0.3, pane, trim, 0.35)
    k.turned(lead, [(7.6, C - 2), (0, C + 1.4)], 16, (-70, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    # Roofs, behind the balustrade: lead over the high middle.
    k.poly(lead, (62, C - 2.2, zc - 18.6), (62, C - 2.2, zc + 18.6), (-70, C - 2.2, zc + 18.6), (-70, C - 2.2, zc - 18.6))
    k.poly(lead, (13.6, C - 2.2, zc - 37.6), (13.6, C - 2.2, zc + 37.6), (-29.6, C - 2.2, zc + 37.6), (-29.6, C - 2.2, zc - 37.6))
    slated(k, lead, -72, 66, zc - 7.4, zc + 7.4, C - 2.0, C + 4.2)
    slated(k, lead, -15.4, -0.6, zc - 37, zc + 37, C - 2.0, C + 4.2, 0, "z")

    # The west front: twelve columns in pairs, eight over them, St Paul in the pediment.
    X = 70.0
    F = facing(X, zc, 1, 0)
    k.poly(stone, F(-13.4, 0, -5), F(13.4, 0, -5), F(13.4, C, -5), F(-13.4, C, -5))
    for s, h in ((0, 2.5), (-7.4, 1.7), (7.4, 1.7)):
        k.box(door, (2 * h, h * 3.6, 0.3), (s, 3.2, -4.9), F)
        gable(k, trim, F, s, 3.6 + h * 3.6, h * 1.4, 1.0, -4.3)
        light(k, None, F, s, 18.6, 25, 1.4, -4.6, pane)
    for y0, y1, n, r in ((3.0, 15.0, 6, 0.95), (17.4, 28.2, 4, 0.85)):
        w = 12.6 if n == 6 else 8.4
        for i in range(n):
            s = mix(-w + 0.9, w - 0.9, i / (n - 1))
            for e in (-1.05, 1.05):
                k.turned(trim, [(r * 1.2, y0), (r * 1.2, y0 + 0.4), (r, y0 + 0.7), (r * 0.98, y0 + 4), (r * 0.85, y1 - 1.6), (r * 0.95, y1 - 1.4), (r * 1.25, y1 - 0.2), (r * 1.3, y1)], 10, F(s + e, 0, 0.6), angle=40)
        k.cornice(trim, F, -w - 1.2, w + 1.2, [(-1.4, y1), (1.6, y1), (1.7, y1 + 1.1), (2.6, y1 + 1.7), (2.6, y1 + 2.3), (-5, y1 + 2.5)], True)
    temple_front(k, stone, trim, F, 10.4, 30.6, 5.6, 5, 1.8)
    for s, y in ((0, 36.6), (-10.2, 31.4), (10.2, 31.4)):
        statue(k, trim, F(s, y, 0.8), 4.2)
    for i in range(12):
        k.box(trim, (0.75, 0.26, 32 + i * 0.5), (X + 3.2 + i * 0.72, max(0.0, 2.9 - i * 0.25), zc))
    k.box(stone, (8, 2.95, 34), (X - 1, 0, zc))
    # Its two towers: a square foot, columns round a drum with curling corners, a bell-shaped cap and a pineapple.
    for s in (-1, 1):
        cz = zc + s * 20.6
        for ax, az, h in ((1, 0, 6.8), (0, s, 6.8), (0, -s, 6.8), (-1, 0, 6.8)):
            G = facing(X - 3.4 + ax * 6.8, cz + az * 6.8, ax, az)
            k.poly(stone, G(-h, 0), G(h, 0), G(h, C + 1), G(-h, C + 1))
            for e in (-1, 1):
                for q in (0.7, 2.1):
                    for y0, y1 in ((1.8, A - 1.2), (A + 1.6, B - 0.6)):
                        upright(k, trim, G, e * (h - q), y0, y1, 0.9, 0, 0.4)
                        k.box(trim, (1.15, 0.9, 0.65), (e * (h - q), y1 - 0.9, 0.25), G)
            light(k, None, G, 0, 4.4, 9.8, 1.5, 0.3, pane, trim, 0.4)
            gable(k, trim, G, 0, 10.6, 2.2, 1.2, 0.5)
            light(k, None, G, 0, 17.8, 23.4, 1.3, 0.3, pane, trim, 0.4)
            for y, d in ((A - 1.1, 0.8), (B - 0.4, 1.2)):
                k.cornice(trim, G, -h - 0.7, h + 0.7, [(0.4, y), (0.4, y + 1.0), (d, y + 1.5), (d, y + 2.0), (0, y + 2.3)], False)
            k.box(trim, (2 * h, 4.2, 0.6), (0, B + 1.9, -0.1), G)
            if s < 0:
                # (The clock is in the southern one; the other has the bells.)
                k.poly(mat("sp_dial", 0x20242A, 0.5), *disc(G, 1.75, 0.3, 0, B + 4.0, 24))
                k.grid(gold, [disc(G, r, 0.33, 0, B + 4.0, 24) for r in (1.75, 1.5)], True, 25)
            else:
                k.poly(pane, *disc(G, 1.6, 0.3, 0, B + 4.0, 24))
        c = (X - 3.4, 0, cz)
        k.turned(stone, [(6.9, C + 0.9), (4.0, C + 1.0), (4.0, 48.6)], 20, c)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            for e in (-0.16, 0.16) if i % 2 == 0 else (0,):
                x, z = c[0] + math.cos(a + e) * 5.3, c[2] + math.sin(a + e) * 5.3
                k.turned(trim, [(0.6, 35.0), (0.5, 44.6), (0.72, 45.2)], 8, (x, 0, z))
            b = TAU * i / 8
            G = facing(c[0] + math.cos(b) * 4.0, c[2] + math.sin(b) * 4.0, math.cos(b), math.sin(b))
            k.box(pane, (1.5, 7.0, 0.3), (0, 36.0, 0), G)
            x, z = c[0] + math.cos(a) * 5.4, c[2] + math.sin(a) * 5.4
            k.turned(trim, [(0.5, 47.0), (0.75, 47.8), (0.3, 48.8), (0.5, 49.4), (0.05, 50.4)], 8, (x, 0, z))
        k.turned(trim, [(6.4, C + 0.9), (6.4, 35.0), (5.8, 35.1)], 20, c)
        k.turned(trim, [(4.6, 45.2), (6.0, 45.2), (6.4, 46.2), (6.4, 46.9), (4.2, 47.2), (4.0, 50.4), (4.7, 50.8), (4.7, 51.3)], 20, c)
        k.turned(lead, [(4.5, 51.3), (4.1, 53.0), (3.0, 55.0), (2.1, 57.4), (1.9, 58.6)], 16, c)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(trim, [(c[0] + math.cos(a) * r, y, c[2] + math.sin(a) * r) for r, y in ((4.9, 50.6), (4.5, 53.2), (3.2, 55.6), (2.3, 58.6))], 0.26, 4)
        k.turned(trim, [(1.9, 58.4), (2.3, 58.8), (2.3, 59.2), (1.4, 59.6), (1.3, 62.2), (1.8, 62.6), (0.6, 63.2)], 14, c)
        k.turned(gold, [(0.4, 63.0), (0.95, 64.4), (0.85, 65.8), (0.1, 67.4)], 10, c)

    # The dome. Its plain foot, the ring of thirty-two columns (every fourth gap filled in), the Stone Gallery,
    # the attic, the ribbed lead, the Golden Gallery, the lantern, the ball and the cross.
    c = (-8.0, 0, zc)
    k.turned(stone, [(22.4, C - 2.4), (22.4, 38.2), (21.8, 38.6)], 48, c)
    k.turned(trim, [(22.4, 37.6), (23.0, 38.0), (23.0, 38.8), (21.6, 39.0)], 48, c)
    k.turned(stone, [(17.6, 38.8), (17.6, 53.8)], 48, c)
    for i in range(32):
        a = TAU * (i + 0.5) / 32
        k.turned(trim, [(1.0, 39.0), (0.84, 39.8), (0.72, 49.2), (0.98, 50.2)], 8, (c[0] + math.cos(a) * 20.9, 0, c[2] + math.sin(a) * 20.9), angle=40)
        b = TAU * i / 32
        G = facing(c[0] + math.cos(b) * 17.6, c[2] + math.sin(b) * 17.6, math.cos(b), math.sin(b))
        if i % 4 == 0:
            H = facing(c[0] + math.cos(b) * 20.6, c[2] + math.sin(b) * 20.6, math.cos(b), math.sin(b))
            k.poly(stone, H(-1.8, 39), H(1.8, 39), H(1.8, 50.2), H(-1.8, 50.2))
            k.box(pane, (1.5, 4.6, 0.2), (0, 41.6, 0), H)
            gable(k, trim, H, 0, 46.8, 1.3, 0.8, 0.3)
        else:
            k.box(pane, (1.9, 7.2, 0.3), (0, 40.4, 0), G)
        k.box(trim, (0.5, 1.5, 0.5), (c[0] + math.cos(a) * 21.7, 52.6, c[2] + math.sin(a) * 21.7))
        G = facing(c[0] + math.cos(b) * 16.4, c[2] + math.sin(b) * 16.4, math.cos(b), math.sin(b))
        k.box(pane, (1.5, 2.3, 0.3), (0, 57.4, 0), G)
        G = facing(c[0] + math.cos(a) * 16.4, c[2] + math.sin(a) * 16.4, math.cos(a), math.sin(a))
        upright(k, trim, G, 0, 53.8, 61.6, 0.9, 0, 0.45)
        # The dome's ribs.
        k.pipe(lead, [(c[0] + math.cos(a) * r, y, c[2] + math.sin(a) * r) for r, y in ((16.95, 64.2), (16.6, 68), (15.5, 72), (13.4, 76.4), (10.3, 80.4), (6.4, 83.6), (3.6, 85.0))], 0.3, 4, caps=False)
    k.turned(trim, [(17.6, 50.2), (21.9, 50.2), (22.0, 51.2), (22.9, 51.8), (22.9, 52.5), (21.0, 52.6)], 48, c)
    k.turned(trim, [(21.9, 54.0), (22.0, 54.4), (21.4, 54.4), (21.4, 54.0)], 48, c)
    k.turned(lead, [(22, 52.6), (16.4, 53.0)], 48, c)
    k.turned(stone, [(16.4, 52.6), (16.4, 62.0)], 48, c)
    k.turned(trim, [(16.4, 61.4), (17.4, 62.2), (17.4, 63.0), (16.8, 63.2), (16.8, 64.2)], 48, c)
    k.turned(lead, [(16.8, 64.2), (16.45, 68), (15.35, 72), (13.2, 76.4), (10.1, 80.4), (6.2, 83.6), (3.4, 85.0)], 48, c)
    k.turned(gold, [(3.4, 85.0), (4.3, 85.2), (4.3, 86.4), (4.1, 86.4), (4.1, 85.4), (2.9, 85.4)], 20, c)
    k.turned(stone, [(2.7, 85.2), (2.7, 95.0)], 16, c)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        for e in (-0.14, 0.14):
            k.turned(trim, [(0.36, 87.0), (0.3, 93.4), (0.42, 93.8)], 6, (c[0] + math.cos(a + e) * 3.4, 0, c[2] + math.sin(a + e) * 3.4))
        a = TAU * i / 8
        G = facing(c[0] + math.cos(a) * 2.6, c[2] + math.sin(a) * 2.6, math.cos(a), math.sin(a))
        k.box(pane, (1.1, 5.4, 0.3), (0, 87.4, 0), G)
    k.turned(trim, [(2.6, 93.8), (3.9, 93.8), (4.1, 94.6), (2.6, 95.2), (2.5, 98.4), (3.0, 98.8), (3.0, 99.3)], 16, c)
    k.turned(lead, [(2.8, 99.3), (2.4, 100.8), (1.2, 102.2), (0.7, 103.0)], 16, c)
    k.ball(gold, 1.0, (c[0], 104.2, c[2]))
    k.box(gold, (0.34, 6.2, 0.34), (c[0], 105.0, c[2]))
    k.box(gold, (0.34, 0.4, 3.0), (c[0], 108.4, c[2]))
    return k.node("st-pauls", 7.0, 0.48, 12)


# -------------------------------------------------------------------- Buckingham Palace

def buckingham_palace():
    # +x is the east front, down the Mall: 108 m of Portland stone, a rusticated ground floor under tall flat
    # columns, a pediment at its middle over the balcony and one at each end; ranges round a courtyard behind.
    k = Kit()
    stone, trim = mat("stone", 0xDDD5C3, 0.9), mat("carved", 0xE8E2D3, 0.88)
    old = mat("bp_bath", 0xD9C69C, 0.9)
    pane = glass(0x3B444B)
    lead = mat("bp_roof", 0x7F868B, 0.75, 0.12)
    iron = mat("bp_iron", 0x1A1C1F, 0.5, 0.4)
    gold = mat("bp_gold", 0xD8A93C, 0.32, 0.75)
    zc = -15.0

    def front(F, half, n, m=stone, tall=23.0, giant=True, s0=0.0):
        g = 2 * half / n
        k.poly(m, F(s0 - half, 0), F(s0 + half, 0), F(s0 + half, tall), F(s0 - half, tall))
        for j in range(6):
            ledge(k, trim, F, s0 - half, s0 + half, 0.9 + j * 0.95, 0.72, 0, 0.12)
        for i in range(n):
            s = s0 - half + (i + 0.5) * g
            light(k, None, F, s, 1.8, 4.9, g * 0.19, 0.25, pane, trim, 0.22)
            light(k, None, F, s, 8.6, 12.4, g * 0.19, 0.3, pane, trim, 0.26)
            gable(k, trim, F, s, 13.0, g * 0.34, 0.75, 0.4)
            light(k, None, F, s, 15.2, 17.4, g * 0.19, 0.3, pane, trim, 0.22)
            for y, h in ((3.3, 0.1), (10.6, 0.1), (16.3, 0.08)):
                ledge(k, trim, F, s - g * 0.19, s + g * 0.19, y, h, 0, 0.16)
            for y0, y1 in ((1.8, 4.9), (8.6, 12.4), (15.2, 17.4)):
                upright(k, trim, F, s, y0, y1, 0.1, 0, 0.16)
        if giant:
            for i in range(n + 1):
                q = s0 - half + i * g
                upright(k, trim, F, q, 7.6, 18.2, 0.95, 0, 0.45)
                k.box(trim, (1.3, 1.1, 0.7), (q, 17.4, 0.3), F)
        k.cornice(trim, F, s0 - half - 0.4, s0 + half + 0.4, [(0, 6.6), (0.6, 6.8), (0.6, 7.4), (0, 7.6)], False)
        k.cornice(trim, F, s0 - half - 0.4, s0 + half + 0.4, [(0.45, 18.4), (0.5, 19.4), (1.3, 20.0), (1.3, 20.6), (0, 20.9)], False)
        k.poly(trim, F(s0 - half, 20.8, 0.1), F(s0 + half, 20.8, 0.1), F(s0 + half, tall, 0.1), F(s0 - half, tall, 0.1))
        ledge(k, trim, F, s0 - half - 0.3, s0 + half + 0.3, tall - 0.4, 0.5, -0.4, 0.4)

    X = 71.5
    front(facing(X, zc, 1, 0), 54, 23)
    # The pediments, on columns standing clear of the wall.
    for z, w, n in ((zc, 9.6, 4), (zc - 47, 6.4, 2), (zc + 47, 6.4, 2)):
        F = facing(X + 1.6, z, 1, 0)
        k.box(stone, (2 * w, 7.4, 1.8), (0, 0, -0.9), F)
        for i in range(3 if n == 4 else 1):
            s = (i - 1) * 6.0 if n == 4 else 0
            k.box(pane, (2.6, 4.9, 0.2), (s, 0.6, 0.0), F)
            k.poly(pane, *[F(s - 1.3 * math.cos(math.pi * j / 8), 5.5 + 1.2 * math.sin(math.pi * j / 8), 0.1) for j in range(9)])
            for q in range(5):
                k.box(iron, (0.09, 6.0, 0.1), (s + (q - 2) * 0.55, 0.6, 0.12), F)
        for i in range(n):
            s = mix(-w + 1.2, w - 1.2, i / (n - 1))
            for e in (-0.75, 0.75):
                k.turned(trim, [(0.72, 7.6), (0.62, 8.1), (0.55, 16.9), (0.8, 18.3)], 10, F(s + e, 0, -0.2), angle=40)
        k.cornice(trim, F, -w - 0.3, w + 0.3, [(-1.6, 18.3), (0.7, 18.3), (0.8, 19.4), (1.6, 20.0), (1.6, 20.6), (-1.6, 20.9)], True)
        k.box(stone, (2 * w, 3.0, 1.8), (0, 20.7, -0.9), F)
        temple_front(k, stone, trim, F, w - 0.8, 23.2, w * 0.36, 2.6, 0.7)
        if n == 4:
            # The balcony, with its red cloth put away.
            k.box(trim, (19, 0.5, 3.2), (0, 7.2, 1.2), F)
            rail(k, trim, F, -9.4, 9.4, 7.7, 1.15, 2.6, 0.45)
            for i in range(7):
                k.box(trim, (0.6, 1.2, 1.8), (mix(-8.8, 8.8, i / 6), 6.0, 0.9), F)
        for e in (-1, 1):
            statue(k, trim, F(e * w, 23.0, 0), 2.8)
    k.poly(lead, (X, 22.6, zc - 54), (X, 22.6, zc + 54), (49, 22.6, zc + 54), (49, 22.6, zc - 54))
    slated(k, lead, 51, 69, zc - 52, zc + 52, 22.7, 26.4, 5, "z")
    for i in range(9):
        z = zc + (i - 4) * 12
        k.box(stone, (4.4, 4.2, 1.6), (60, 24.8, z))
        for q in range(5):
            k.turned(mat("bp_pots", 0xB58A5E, 0.9), [(0.26, 29.0), (0.22, 29.9)], 6, (58.4 + q * 0.8, 0, z))
    for s in (-1, 1):
        front(facing(60, zc + s * 54, 0, s), 11.5, 5)
    # Round the courtyard: the older ranges, in Bath stone.
    front(facing(48.6, zc - 0.5, -1, 0), 40, 15, old, 21)
    for z0, z1 in ((-70, -56), (25, 37)):
        for z, s in ((z0, -1), (z1, 1)):
            front(facing(1, z, 0, s), 48, 18, old, 19.5, False)
        k.poly(lead, (49, 19.3, z0), (49, 19.3, z1), (-47, 19.3, z1), (-47, 19.3, z0))
        slated(k, lead, -46, 48, z0 + 1, z1 - 1, 19.4, 22.8, 3)
    front(facing(-12, zc, 1, 0), 28, 11, old, 23)
    front(facing(-47, zc, -1, 0), 28, 13, old, 21)
    k.poly(lead, (-12, 21, -44), (-12, 21, 13), (-47, 21, 13), (-47, 21, -44))
    slated(k, lead, -46, -13, -42, 11, 21, 25, 8, "z")
    k.turned(old, [(9.4, 0), (9.4, 21)], 20, (-46, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    k.turned(lead, [(9.6, 21), (8.6, 23.6), (5, 25.6), (0, 26.4)], 20, (-46, 0, zc))
    # The flag over the middle, and the forecourt's railings with their gilding, gates and lamps.
    k.pipe(trim, [(62, 25, zc), (62, 47, zc)], 0.18, 6)
    flag(k, (62, 46.8, zc), 5.4, 2.8)
    G = facing(X + 41, zc, 1, 0)
    for i in range(145):
        s = mix(-54, 54, i / 144)
        if abs(s) < 5.5 or 24 < abs(s) < 31:
            continue
        k.box(iron, (0.11, 3.3, 0.11), (s, 0.5, 0), G)
        k.box(gold, (0.22, 0.42, 0.13), (s, 3.8, 0), G, 0.1)
    for a, b in ((-54, -31), (-24, -5.5), (5.5, 24), (31, 54)):
        k.box(stone, (b - a, 0.6, 0.5), ((a + b) / 2, 0, 0), G)
        for y in (1.2, 3.1):
            k.box(iron, (b - a, 0.12, 0.14), ((a + b) / 2, y, 0), G)
    for s in (-54, -31, -24, -5.5, 5.5, 24, 31, 54):
        k.box(trim, (1.7, 4.6, 1.7), (s, 0, 0), G)
        k.box(trim, (2.2, 0.5, 2.2), (s, 4.6, 0), G)
        k.pipe(iron, [G(s, 5.0, 0), G(s, 6.6, 0)], 0.09, 5)
        k.turned(mat("bp_lamp", 0xF4E8C4, 0.4, 0.0, 0xF4E0A8, 0.5), [(0.2, 6.5), (0.36, 7.3), (0.1, 7.5)], 6, G(s, 0, 0))
        k.turned(gold, [(0.4, 7.4), (0.2, 7.9), (0.05, 8.3)], 6, G(s, 0, 0))
    return k.node("buckingham-palace", 6.0, 0.5, 10)


def victoria_memorial():
    # White marble at the head of the Mall: the Queen on her throne facing down it, Victory gilded on top.
    k = Kit()
    marble, trim = mat("stone", 0xE9E6DE, 0.75), mat("carved", 0xF1EEE7, 0.72)
    gold = mat("vm_gold", 0xDDAE42, 0.28, 0.8)
    bronze = mat("vm_bronze", 0x4C4A3C, 0.5, 0.45)
    water = mat("vm_water", 0x6E99A6, 0.12, 0.1)
    for i in range(4):
        k.turned(marble, [(17.0 - i * 0.6, i * 0.3), (17.0 - i * 0.6, (i + 1) * 0.3), (16.4 - i * 0.6, (i + 1) * 0.3)], 40)
    k.turned(marble, [(15.2, 1.2), (15.2, 2.2), (14.6, 2.3), (14.6, 1.6)], 40)
    k.turned(water, [(14.6, 1.9), (9.5, 1.9)], 40)
    k.turned(marble, [(9.5, 1.2), (9.5, 3.6), (8.9, 3.9), (7.6, 3.9)], 40)
    k.poly(marble, *[(math.cos(TAU * i / 40) * 7.6, 3.9, math.sin(TAU * i / 40) * 7.6) for i in range(40)])
    k.box(marble, (6.4, 1.6, 6.4), (0, 3.9, 0))
    k.box(marble, (4.6, 11.0, 4.6), (0, 5.5, 0), taper=0.86)
    k.box(trim, (5.2, 0.8, 5.2), (0, 16.3, 0))
    k.box(marble, (3.2, 1.8, 3.2), (0, 17.1, 0), taper=0.8)
    for ax, az in SIDES:
        F = facing(ax * 2.4, az * 2.4, ax, az)
        k.arch(trim, F, -1.5, 1.5, 6.4, 13.4, 0, 1.1, 10.4, 6.8, 0.5, 8, (0.25, 0.3), marble)
        statue(k, trim, F(0, 6.4, 1.1), 5.2 if ax > 0 else 4.2, wings=ax < 0)
        statue(k, gold, F(0, 17.2, 0.1), 2.2)
        a = math.atan2(az, ax) + math.pi / 4
        k.box(marble, (3.4, 2.8, 3.4), (math.cos(a) * 12.0, 1.2, math.sin(a) * 12.0))
        statue(k, bronze, (math.cos(a) * 12.0, 4.0, math.sin(a) * 12.0), 3.6)
    k.ball(gold, 1.0, (0, 19.6, 0))
    statue(k, gold, (0, 20.4, 0), 5.0, wings=True)
    return k.node("victoria-memorial", 5.0, 0.5, 24)


# --------------------------------------------------------------------- Westminster Abbey

def westminster_abbey():
    # +x is the west front between its two towers; +z the north side, whose transept with its rose faces
    # Parliament Square. A tall thin nave in flying buttresses; Henry VII's chapel, all turrets, at the east.
    k = Kit()
    stone, trim = mat("stone", 0xCBC3B0, 0.92), mat("carved", 0xD8D1C0, 0.9)
    pane = glass(0x353C45)
    lead = mat("wa_lead", 0x7F888D, 0.7, 0.15)
    door = mat("wa_door", 0x4A3526, 0.8)
    M = (stone, trim, pane)
    zc = -0.5
    eaves, ridge = 32.0, 42.5

    def lancet(F, s, half, y0, spring, y1, s0, s1, foot, deep=0.6, hood=(0.25, 0.2), rise=1.6, bars=1):
        k.arch(stone, F, s0, s1, y0, y1, s, half, spring, foot, deep, 6, hood, pane, rise=rise)
        for j in range(bars):
            q = s - half + 2 * half * (j + 1) / (bars + 1)
            upright(k, trim, F, q, foot, spring + half * rise * 0.7, 0.16, -deep, -deep + 0.25)
        ledge(k, trim, F, s - half, s + half, spring - 0.2, 0.22, -deep, -deep + 0.2)

    def bays(x0, x1, n, sides=(-1, 1), out=17.0):
        for side in sides:
            L, U = facing((x0 + x1) / 2, zc + side * out, 0, side), facing((x0 + x1) / 2, zc + side * 7.0, 0, side)
            h = (x1 - x0) / 2
            g = 2 * h / n
            for i in range(n):
                a = -h + i * g
                lancet(L, a + g / 2, g * 0.27, 0, 7.6, 12.0, a, a + g, 2.6)
                k.poly(stone, L(a, 12), L(a + g, 12), L(a + g, 16.2), L(a, 16.2))
                k.poly(pane, *disc(L, 1.05, 0.05, a + g / 2, 14.0, 12))
                k.grid(trim, [disc(L, r, d, a + g / 2, 14.0, 12) for r, d in ((1.05, 0.06), (1.05, 0.25), (1.3, 0.25), (1.3, 0))], True, 25)
                lancet(U, a + g / 2, g * 0.29, 17, 26.4, eaves, a, a + g, 20.0)
            for i in range(n + 1):
                q = -h + i * g
                k.box(stone, (1.3, 21.0, 3.4), (q, 0, 0.6), L, 0.82)
                pinnacle(k, trim, L, q, 20.8, 0.4, 1.2, 9.0)
                for lo, hi in ((18.4, 24.4), (22.6, 30.0)):
                    pts = [(mix(0.2, -(out - 7.2), t), mix(lo, hi, t) + 1.0 * math.sin(math.pi * t) * -0.4) for t in (0, 0.33, 0.67, 1)]
                    for e in (-0.32, 0.32):
                        k.grid(stone, [[L(q + e, y - 0.9, d) for d, y in pts], [L(q + e, y + 0.3, d) for d, y in pts]], angle=40)
                    k.grid(stone, [[L(q + e, y + 0.3, d) for d, y in pts] for e in (-0.32, 0.32)], angle=40)
                k.box(stone, (0.9, 13.4, 0.8), (q, 18.6, 0.3), U, 0.9)
            k.cornice(trim, L, -h, h, [(0, 15.8), (0.45, 16.1), (0.45, 16.7), (-0.2, 16.8)], False)
            rail(k, trim, L, -h, h, 16.7, 1.0, 0.2, 1.2)
            k.poly(lead, L(-h, 16.6, -0.2), L(h, 16.6, -0.2), U(h, 19.6, 0), U(-h, 19.6, 0))
            k.cornice(trim, U, -h, h, [(0, eaves - 0.6), (0.5, eaves - 0.2), (0.5, eaves + 0.4), (0, eaves + 0.5)], False)
            for i in range(round(2 * h / 1.5)):
                k.box(trim, (0.75, 0.9, 0.35), (-h + 0.75 + i * 1.5, eaves + 0.4, 0.2), U)

    bays(11, 65, 9)
    bays(-29, -12, 3)
    k.grid(lead, [[(x, eaves, zc - 7.2), (x, ridge, zc), (x, eaves, zc + 7.2)] for x in (68, -29)], angle=15)
    k.poly(stone, (-29, eaves, zc - 7.2), (-29, ridge, zc), (-29, eaves, zc + 7.2))
    k.turned(stone, [(17.0, 0), (17.0, 14.5), (16.4, 15.0)], 10, (-29, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    k.turned(lead, [(17.0, 14.6), (7.2, 19.6)], 10, (-29, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    k.turned(stone, [(7.2, 19), (7.2, eaves)], 10, (-29, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    k.turned(lead, [(7.4, eaves), (0, ridge)], 10, (-29, 0, zc), a0=math.pi / 2, a1=math.pi * 1.5)
    for i in range(5):
        a = math.pi * (0.5 + (i + 0.5) / 5)
        for r, y0, y1, w in ((16.3, 3, 11.6, 1.7), (6.95, 20.4, 30, 1.0)):
            G = facing(-29 + math.cos(a) * r, zc + math.sin(a) * r, math.cos(a), math.sin(a))
            k.box(pane, (2 * w, y1 - y0, 0.2), (0, y0, 0), G)
            k.poly(pane, G(-w, y1, 0.1), G(w, y1, 0.1), G(0, y1 + w * 1.4, 0.1))
            upright(k, trim, G, 0, y0, y1 + w, 0.18, 0, 0.25)
        a -= math.pi / 10
        G = facing(-29 + math.cos(a) * 17, zc + math.sin(a) * 17, math.cos(a), math.sin(a))
        k.box(stone, (1.2, 19, 2.4), (0, 0, 0.4), G, 0.85)
        pinnacle(k, trim, G, 0, 19, 0.3, 1.1, 7.5)

    # The transepts, the north one's front with its three porches and its rose.
    for side in (-1, 1):
        F = facing(-1, zc + side * 33, 0, side)
        w = 7.0
        for e in (-1, 1):
            A = facing(-1 + e * w, zc + side * 20, e, 0)
            for i in range(3):
                a = -13 + i * 8.67
                lancet(A, a + 4.33, 2.0, 17, 26.4, eaves, a, a + 8.67, 20)
                k.box(stone, (1.0, eaves - 1, 1.6), (a, 0, 0.4), A, 0.9)
            k.cornice(trim, A, -13, 13, [(0, eaves - 0.6), (0.5, eaves - 0.2), (0.5, eaves + 0.4), (0, eaves + 0.5)], False)
            G = facing(-1 + e * 14.4, zc + side * 24.5, e, 0)
            k.poly(stone, G(-8.5, 0), G(8.5, 0), G(8.5, 16.5), G(-8.5, 16.5))
            for q in (-4, 4):
                light(k, None, G, q, 3, 11, 1.3, 0.2, pane, trim, 0.3)
            k.poly(lead, G(-8.5, 16.5), G(8.5, 16.5), A(4.5 * side * e + 8.5, 19.6, 0), A(4.5 * side * e - 8.5, 19.6, 0))
            # The aisle's end wall beside the great one, and the turret between.
            s0, s1 = sorted((e * w, e * 13.6))
            lancet(F, (s0 + s1) / 2, 1.7, 0, 5.4, 16.8, s0, s1, 0.0 if side > 0 else 3.0, 0.9, (0.5, 0.35), 1.5, 0)
            gable(k, trim, F, (s0 + s1) / 2, 8.4, 3.0, 4.6, 0.7)
            for q in (e * w, e * 13.6):
                turret(k, stone, trim, *F(q, 0, 0)[::2], 1.35, 0, 37 if abs(q) < 8 else 19, 9 if abs(q) < 8 else 7, bands=(16.4,), top=trim)
        k.arch(stone, F, -w, w, 0, 13.4, 0, 3.4, 5.6, 0, 1.8, 10, (0.9, 0.5), door, rise=1.6)
        gable(k, trim, F, 0, 11.4, 5.0, 5.4, 0.8)
        k.poly(stone, F(-w, 13.4), F(w, 13.4), F(w, eaves + 1), F(-w, eaves + 1))
        for i in range(6):
            s = mix(-5.4, 5.4, i / 5)
            k.box(pane, (1.3, 3.0, 0.2), (s, 15.8, 0), F)
            k.poly(pane, F(s - 0.65, 18.8, 0.1), F(s + 0.65, 18.8, 0.1), F(s, 19.9, 0.1))
        rose(k, F, trim, pane, 4.9, 26.2, 0, 16, 32)
        k.poly(stone, F(-w - 0.4, eaves + 1), F(w + 0.4, eaves + 1), F(0, ridge + 3.0))
        for e in (-1, 1):
            k.pipe(trim, [F(e * (w + 0.4), eaves + 1, 0.2), F(0, ridge + 3.0, 0.2)], 0.4, 4)
        k.poly(pane, *disc(F, 1.6, 0.1, 0, 36.6, 14))
        k.grid(trim, [disc(F, r, d, 0, 36.6, 14) for r, d in ((1.6, 0.1), (1.6, 0.35), (2.0, 0.35), (2.0, 0))], True, 25)
        pinnacle(k, trim, F, 0, ridge + 2.6, 0, 0.7, 4)
    k.grid(lead, [[(-1 - 7.2, eaves, zc + z), (-1, ridge, zc + z), (-1 + 7.2, eaves, zc + z)] for z in (-32.6, 32.6)], angle=15)
    # The stump of a tower over the crossing.
    k.box(stone, (13.4, 11, 13.4), (-1.2, 37, zc))
    k.poly(lead, *[(-1.2 + x, 48, zc + z) for x, z in oblong(-6.5, 6.5, -6.5, 6.5)])
    for ax, az in SIDES:
        rail(k, trim, facing(-1.2 + ax * 6.7, zc + az * 6.7, ax, az), -6.7, 6.7, 48, 1.2, 0, 1.0)

    # The west front: Hawksmoor's towers, a great window over a deep door.
    X = 77.0
    F = facing(X - 1.4, zc, 1, 0)
    k.arch(stone, F, -5.6, 5.6, 0, 12.6, 0, 2.5, 4.4, 0, 3.0, 10, (0.8, 0.5), door, rise=1.6)
    k.arch(stone, F, -5.6, 5.6, 12.6, 33.4, 0, 4.4, 25.0, 14.4, 0.9, 10, (0.4, 0.3), pane, rise=1.35)
    for j in range(1, 7):
        s = mix(-4.4, 4.4, j / 7)
        upright(k, trim, F, s, 14.4, 25 + 5.8 * math.sqrt(1 - (s / 4.4) ** 2), 0.2, -0.9, -0.5)
    for y in (17.8, 21.4, 25):
        ledge(k, trim, F, -4.4, 4.4, y, 0.24, -0.9, -0.55)
    k.poly(stone, F(-5.6, 33.4), F(5.6, 33.4), F(0, 43.4))
    for i in range(10):
        statue(k, trim, F(mix(-4.8, 4.8, i / 9), 10.6, 0.5), 1.9)
    k.box(trim, (11.2, 0.5, 1.3), (0, 10.1, 0.4), F)
    for side in (-1, 1):
        cx, cz, h = X - 5.4, zc + side * 10.4, 5.1
        for ax, az in SIDES:
            G = facing(cx + ax * h, cz + az * h, ax, az)
            k.poly(stone, G(-h, 0), G(h, 0), G(h, 36), G(-h, 36))
            for y0, y1, w in ((3.4, 9.0, 1.3), (14.4, 25.4, 1.5)):
                k.box(pane, (2 * w, y1 - y0, 0.16), (0, y0, 0), G)
                k.poly(pane, G(-w, y1, 0.08), G(w, y1, 0.08), G(0, y1 + w * 1.4, 0.08))
                upright(k, trim, G, 0, y0, y1 + w, 0.2, 0, 0.25)
                ledge(k, trim, G, -w, w, (y0 + y1) / 2, 0.22, 0, 0.2)
            # Hawksmoor's clock storey: a round dial under a broken pediment.
            k.grid(trim, [disc(G, r, d, 0, 33.4, 20) for r, d in ((1.5, 0.1), (1.5, 0.35), (1.9, 0.35), (1.9, 0))], True, 25)
            k.poly(mat("wa_dial", 0x22365E, 0.5) if side > 0 else pane, *disc(G, 1.5, 0.12, 0, 33.4, 20))
            gable(k, trim, G, 0, 36.0, 3.6, 1.6, 0.6)
            k.poly(stone, G(-h, 36), G(h, 36), G(h, 60), G(-h, 60))
            for s in (-1.7, 1.7):
                k.box(mat("wa_louvre", 0x4A4842, 0.9), (1.7, 14.6, 0.16), (s, 39.6, 0), G)
                k.poly(mat("wa_louvre", 0x4A4842, 0.9), G(s - 0.85, 54.2, 0.08), G(s + 0.85, 54.2, 0.08), G(s, 55.8, 0.08))
                ledge(k, trim, G, s - 0.85, s + 0.85, 46.8, 0.3, 0, 0.25)
            for s in (-2.75, 0, 2.75):
                upright(k, trim, G, s, 37, 59, 0.3, 0, 0.3)
            for y in (12, 28.4, 37.4, 57.4):
                k.cornice(trim, G, -h, h, [(0, y), (0.45, y + 0.3), (0.45, y + 0.8), (0, y + 1.0)], False)
            rail(k, trim, G, -h, h, 60, 1.5, 0.1, 0.9)
        k.poly(lead, *[(cx + x, 59.8, cz + z) for x, z in oblong(-h, h, -h, h)])
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(stone, (2.1, 60.4, 2.1), (cx + a * (h - 0.2), 0, cz + b * (h - 0.2)), taper=0.86)
                pinnacle(k, trim, None, cx + a * (h - 0.4), 60.4, cz + b * (h - 0.4), 1.7, 8.6)

    # Henry VII's chapel: eight-sided turrets with little domes between tall crowded windows.
    for side in (-1, 1):
        L = facing(-59, zc + side * 11.6, 0, side)
        perp(k, M, L, 13, 0, 12.6, 4, [(2.4, 10.8)], butt=0, crest=1.2)
        U = facing(-59, zc + side * 5.6, 0, side)
        perp(k, M, U, 13, 12.6, 24.6, 4, [(15.4, 22.6)], butt=0.6, pins=0, crest=1.4)
        k.poly(lead, L(-13, 12.4, 0), L(13, 12.4, 0), U(13, 14.4, 0), U(-13, 14.4, 0))
        for i in range(5):
            q = mix(-13, 13, i / 4)
            x, _, z = L(q, 0, 0.3)
            turret(k, stone, trim, x, z, 1.25, 0, 18.2, 4.6, bands=(6, 12, 16), top=lead)
            k.pipe(stone, [L(q, 16.6, -0.4), L(q, 19.6, -3), L(q, 21.6, -5.8)], 0.36, 4)
    for i in range(6):
        a = math.pi * (0.5 + i / 5)
        x, z = -72 + math.cos(a) * 11.6, zc + math.sin(a) * 11.6
        turret(k, stone, trim, x, z, 1.25, 0, 18.2, 4.6, bands=(6, 12, 16), top=lead)
        k.pipe(stone, [(x, 17, z), (-72 + math.cos(a) * 5.8, 21.6, zc + math.sin(a) * 5.8)], 0.36, 4)
        if i < 5:
            a += math.pi / 10
            for r, y0, y1, w, t in ((11.0, 2.4, 10.8, 2.4, 12.6), (5.4, 15.4, 22.6, 1.1, 24.6)):
                G = facing(-72 + math.cos(a) * r, zc + math.sin(a) * r, math.cos(a), math.sin(a))
                k.poly(stone, G(-r * 0.34, 0), G(r * 0.34, 0), G(r * 0.34, t), G(-r * 0.34, t))
                k.box(pane, (2 * w, y1 - y0, 0.3), (0, y0, 0), G)
                for j in range(1, 4):
                    upright(k, trim, G, mix(-w, w, j / 4), y0, y1, 0.16, 0, 0.35)
                rail(k, trim, G, -r * 0.33, r * 0.33, t, 1.2, 0, 0.8)
    k.poly(lead, (-46, 24.4, zc - 5.6), (-46, 24.4, zc + 5.6), (-77, 24.4, zc + 5.6), (-77, 24.4, zc - 5.6))
    slated(k, lead, -77, -44, zc - 5.2, zc + 5.2, 24.5, 28.4, 4)
    # The Chapter House, eight-sided, on the south.
    c = (-20, 0, zc - 38)
    k.turned(stone, [(9.4, 0), (9.4, 18)], 8, c, turn=TAU / 16, angle=20)
    k.turned(lead, [(9.6, 18), (0, 30)], 8, c, turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        G = facing(c[0] + math.cos(a) * 8.75, c[2] + math.sin(a) * 8.75, math.cos(a), math.sin(a))
        k.box(pane, (4.2, 8.4, 0.2), (0, 5.6, 0), G)
        k.poly(pane, G(-2.1, 14, 0.1), G(2.1, 14, 0.1), G(0, 16.6, 0.1))
        for j in (-0.7, 0.7):
            upright(k, trim, G, j, 5.6, 15, 0.16, 0, 0.3)
        a += TAU / 16
        k.box(stone, (1.6, 19, 1.6), (c[0] + math.cos(a) * 9.6, 0, c[2] + math.sin(a) * 9.6), taper=0.8)
        pinnacle(k, trim, None, c[0] + math.cos(a) * 9.5, 19, c[2] + math.sin(a) * 9.5, 1.0, 5)
    return k.node("westminster-abbey", 6.0, 0.45, 10)


BUILD = {f.__name__.replace("_", "-"): f for f in (big_ben, parliament, st_pauls, buckingham_palace, victoria_memorial, westminster_abbey)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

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
from mathutils import Vector as Vec  # noqa: E402
from paris import SIDES, disc, facing, pinnacle, rail, rose, statue, temple_front  # noqa: E402
from sculpt import someone, steed  # noqa: E402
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
                statue(k, trim, F(mix(-6.2, 6.2, i / 8), 19.4, 0.5), 2.6, triangles=130)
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
    stone, trim = mat("stone", 0xD6CBB7, 0.9), mat("carved", 0xE3DAC8, 0.88)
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
    front(facing(X, zc, 1, 0), 54, 23, tall=21.4)
    # (As a photo has it: a balustrade along the top between the pediments, an attic of stone behind each of them.)
    for z0, z1 in ((zc - 40.4, zc - 9.8), (zc + 9.8, zc + 40.4)):
        G = facing(X, (z0 + z1) / 2, 1, 0)
        rail(k, trim, G, -(z1 - z0) / 2, (z1 - z0) / 2, 21.4, 1.9, -0.1, 0.62)
        for i in range(9):
            k.box(trim, (1.1, 2.3, 0.9), (mix(-(z1 - z0) / 2, (z1 - z0) / 2, i / 8), 21.3, -0.1), G)
    for z, half, y in ((zc, 11.5, 28.4), (zc - 47, 7.4, 26.2), (zc + 47, 7.4, 26.2)):
        G = facing(X - 1.2, z, 1, 0)
        k.box(stone, (2 * half, y - 21, 10), (0, 21, -5), G)
        k.cornice(trim, G, -half - 0.3, half + 0.3, [(0, y - 1.3), (0.5, y - 0.9), (0.5, y - 0.3), (0, y - 0.2)])
        k.box(trim, (2 * half - 3, 0.9, 8), (0, y - 0.1, -5), G)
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
        temple_front(k, stone, trim, F, w - 0.4, 20.9, w * 0.44, 2.6, 0.7)
        if n == 4:
            # The balcony, with its red cloth put away.
            k.box(trim, (19, 0.5, 3.2), (0, 7.2, 1.2), F)
            rail(k, trim, F, -9.4, 9.4, 7.7, 1.15, 2.6, 0.45)
            for i in range(7):
                k.box(trim, (0.6, 1.2, 1.8), (mix(-8.8, 8.8, i / 6), 6.0, 0.9), F)
        for e in (-1, 1):
            k.turned(trim, [(0.5, 20.9), (0.32, 21.6), (0.62, 22.6), (0.3, 23.3), (0.05, 23.9)], 8, F(e * (w + 0.4), 0, 0.4), angle=50) if n == 4 else None
    k.poly(lead, (X, 22.6, zc - 54), (X, 22.6, zc + 54), (49, 22.6, zc + 54), (49, 22.6, zc - 54))
    slated(k, lead, 50, 67, zc - 52, zc + 52, 22.7, 24.6, 5, "z")
    for i in (-1, 1):
        z = zc + i * 30
        k.box(stone, (4.4, 5.0, 3.6), (60, 23.4, z))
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
    # White marble at the head of the Mall: the Queen on her throne facing down it, Victory gilded on top. A round
    # podium with basins, a pedestal thick with carved groups, four bronze ones out at the corners.
    k = Kit()
    marble, trim = mat("stone", 0xE9E6DE, 0.75), mat("carved", 0xF1EEE7, 0.72)
    gold = mat("vm_gold", 0xDDAE42, 0.28, 0.8)
    bronze = mat("vm_bronze", 0x4C4A3C, 0.5, 0.45)
    water = mat("vm_water", 0x6E99A6, 0.12, 0.1)
    for i in range(4):
        k.turned(marble, [(17.0 - i * 0.6, i * 0.3), (17.0 - i * 0.6, (i + 1) * 0.3), (16.4 - i * 0.6, (i + 1) * 0.3)], 40)
    k.turned(trim, [(15.4, 1.2), (15.4, 1.5), (15.0, 1.6), (15.0, 2.7), (15.4, 2.8), (15.4, 3.1), (14.5, 3.1), (14.5, 1.6)], 40)
    k.turned(water, [(14.6, 2.3), (9.5, 2.3)], 40)
    k.turned(marble, [(9.6, 1.2), (9.6, 1.7), (9.3, 1.8), (9.3, 3.4), (9.7, 3.6), (9.7, 3.9), (7.6, 3.9)], 40)
    k.poly(marble, *[(math.cos(TAU * i / 40) * 7.6, 3.9, math.sin(TAU * i / 40) * 7.6) for i in range(40)])
    for w, y0, y1 in ((9.4, 3.9, 4.5), (8.6, 4.5, 5.1), (7.6, 5.1, 6.6), (7.9, 6.6, 7.0)):
        k.box(marble, (w, y1 - y0, w), (0, y0, 0))
    k.box(marble, (4.8, 11.4, 4.8), (0, 7.0, 0), taper=0.88)
    for w, y0, y1 in ((4.7, 17.6, 18.0), (5.4, 18.0, 18.5), (5.9, 18.5, 19.0), (3.6, 19.0, 21.2), (3.9, 21.2, 21.6)):
        k.box(trim, (w, y1 - y0, w), (0, y0, 0))
    for ax, az in SIDES:
        F = facing(ax * 2.3, az * 2.3, ax, az)
        k.arch(trim, F, -1.6, 1.6, 7.0, 14.6, 0, 1.15, 11.4, 7.4, 0.5, 8, (0.25, 0.3), marble)
        # (A group on each side: one high in the middle, one lower at each hand.)
        k.box(marble, (3.2, 1.5, 2.2), (0, 6.9, 1.2), F)
        someone(k, trim, F(0, 8.3, 1.3), 4.6 if ax > 0 else 4.0, triangles=300)
        for e in (-1, 1):
            someone(k, trim, F(e * 1.75, 6.9, 1.35), 3.3, triangles=300)
        for e in (-1, 1):
            k.turned(trim, [(0.35, 15.4), (0.16, 15.9), (0.42, 16.6), (0.05, 17.4)], 7, F(e * 1.75, 0, 0.1), angle=50)
        someone(k, gold, F(0, 19.0, 0.5), 2.7, triangles=300)
        # A bow at each basin's edge, water running from under it.
        k.box(trim, (2.4, 1.1, 1.6), (0, 2.9, 7.0), F, 0.7)
        a = math.atan2(az, ax) + math.pi / 4
        x, z = math.cos(a) * 12.6, math.sin(a) * 12.6
        G = facing(x, z, math.cos(a), math.sin(a))
        k.box(marble, (4.6, 0.5, 4.2), (0, 1.2, 0), G)
        k.box(marble, (4.0, 2.7, 3.6), (0, 1.7, 0), G)
        k.box(trim, (4.5, 0.4, 4.1), (0, 4.4, 0), G)
        someone(k, bronze, G(-0.75, 4.8, 0.2), 3.7, triangles=300)
        steed(k, bronze, G(0.95, 4.8, 0.0), 3.1)
    k.ball(gold, 1.0, (0, 22.4, 0))
    statue(k, gold, (0, 23.2, 0), 5.2, wings=True)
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
        statue(k, trim, F(mix(-4.8, 4.8, i / 9), 10.6, 0.5), 1.9, triangles=150)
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


# --------------------------------------------------------------------- the City's towers, and the Shard

def panes(k, g, trim, rows, every=1, w=0.4, out=0.12, up=None):
    """A smooth glass skin through closed rows of ( x, y, z ), with a thin line round it at each `every`th
    row and, for up = ( every, width ), one up it at each `every`th point."""
    n = len(rows[0])
    k.grid(g, rows, True, 60)
    c = [(sum(p[0] for p in r) / n, sum(p[2] for p in r) / n) for r in rows]

    def off(i, j, d, dy=0.0):
        x, y, z = rows[i][j % n]
        dx, dz = x - c[i][0], z - c[i][1]
        q = math.hypot(dx, dz) or 1
        return (x + dx / q * d, y + dy, z + dz / q * d)
    for i in range(0, len(rows), every):
        k.grid(trim, [[off(i, j, out * (1 if a else -0.2), b) for j in range(n)] for a, b in ((0, 0), (1, 0), (1, w), (0, w))], True, 20)
    if up:
        for j in range(0, n, up[0]):
            k.pipe(trim, [off(i, j, out * 0.4) for i in range(len(rows))], up[1], 3, caps=False)


def gherkin():
    # 30 St Mary Axe: 180 m, 57 across at its widest a third of the way up, its light wells winding up it as
    # dark bands between the white diamonds of its frame.
    k = Kit()
    pale, dark = glass(0x8FB2B8), glass(0x26363F)
    frame = mat("gk_frame", 0xE9ECEC, 0.45, 0.2)
    cap = glass(0x151C22)
    n, rows = 36, 38
    prof = [(0, 24.6), (20, 26.2), (45, 27.9), (66, 28.4), (90, 27.6), (112, 25.0), (132, 21.0), (148, 16.2), (160, 11.2), (168, 7.0), (174, 4.0)]

    def r(y):
        for (a, p), (b, q) in zip(prof, prof[1:]):
            if y <= b:
                t = (y - a) / (b - a)
                return mix(p, q, t)
        return prof[-1][1]

    def at(i, j, d=0.0):
        y = 7 + (174 - 7) * i / rows
        a = TAU * (j + i / 2) / n
        q = (r(y - 4) + r(y) + r(y + 4)) / 3 if 4 < y < 170 else r(y)
        return (math.cos(a) * (q + d), y, math.sin(a) * (q + d))
    for i in range(rows):
        for j in range(n):
            # (Six wells, two panes wide, turning with the frame: they lean one way right up it.)
            m = cap if i >= rows - 2 else dark if (j) % 6 in (0, 1) else pale
            k.add(m, [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)], [(0, 1, 3, 2)], 50)
    for j in range(0, n, 2):
        k.pipe(frame, [at(i, j, 0.1) for i in range(rows - 1)], 0.26, 3, caps=False)
        k.pipe(frame, [at(i, j - i, 0.1) for i in range(rows - 1)], 0.26, 3, caps=False)
    for i in (0, 8, 16, 24, 32):
        k.grid(frame, [[at(i, j, d) for j in range(n)] for d in (0, 0.3)], True)
    k.turned(cap, [(4.0, 174), (2.2, 177.6), (0, 179.6)], 24)
    k.turned(frame, [(4.2, 173.4), (4.4, 174.2), (4.0, 174.4)], 24)
    # Its open foot: the frame comes down in As before the shops.
    k.turned(dark, [(21.4, 0), (21.4, 7.6)], n)
    k.turned(frame, [(24.7, 7), (21.4, 7)], n)
    for j in range(0, n, 2):
        for e in (-1, 1):
            a, b = TAU * (j + 1 + e) / n, TAU * (j + 1) / n
            k.pipe(frame, [(math.cos(a) * 24.8, 0, math.sin(a) * 24.8), (math.cos(b) * 24.8, 7.2, math.sin(b) * 24.8)], 0.42, 5)
    return k.node("gherkin", 6.0, 0.6, 8, broad=True)


def shard():
    # Eight sheets of pale glass leaning together to 310 m, none quite meeting, open at the top.
    k = Kit()
    g, trim, inner = glass(0xA9C0C9), mat("sh_line", 0xC9D4D8, 0.4, 0.3), glass(0x5C727E)
    white = mat("sh_core", 0xDADFE0, 0.7)
    plan = [(-30, -33), (-6, -42), (26, -39), (31, -17), (27, 6), (-6, 19), (-26, 13), (-31, -8)]
    tops = [262, 306, 300, 254, 292, 274, 246, 310]
    c = (-1, -13)
    H = 318.0

    def corner(i, y, d=0.0):
        x, z = plan[i % 8]
        q = 1 - y / H * 0.955
        dx, dz = x - c[0], z - c[1]
        f = math.hypot(dx, dz)
        return (c[0] + dx * q * (1 + d / f), y, c[1] + dz * q * (1 + d / f))
    for i in range(8):
        T = tops[i]
        a0, b0 = Vec(corner(i, 12)), Vec(corner(i + 1, 12))
        a1, b1 = Vec(corner(i, T)), Vec(corner(i + 1, T))
        t = (b0 - a0).normalized()
        nrm = t.cross(a1 - a0).normalized()
        mid = (a0 + b0) / 2 - Vec((c[0], 12, c[1]))
        if nrm.dot(mid) < 0:
            nrm = -nrm
        # Each sheet runs a little past its corner and stands a little out, so there's a slot between it and the next.
        e = 0.9 if i % 2 else 0.35
        s0, s1 = 1.5 if i % 2 else -0.5, 1.5 if i % 2 else -0.5
        P = lambda u, v: tuple((a0 - t * s0) * (1 - u) * (1 - v) + (b0 + t * s1) * u * (1 - v) + (a1 - t * s0 * 0.4) * (1 - u) * v + (b1 + t * s1 * 0.4) * u * v + nrm * e)  # noqa: E731
        k.poly(g, P(0, 0), P(1, 0), P(1, 1), P(0, 1))
        Q = lambda u, v, d: tuple(Vec(P(u, v)) + nrm * d)  # noqa: E731
        # Its floors, and the uprights between its panes.
        fl = round((T - 12) / 7.6)
        for j in range(fl + 1):
            v = j / fl
            h = 0.5 / (T - 12)
            k.grid(trim, [[Q(0, v, 0), Q(1, v, 0)], [Q(0, v, 0.12), Q(1, v, 0.12)], [Q(0, v + h, 0.12), Q(1, v + h, 0.12)], [Q(0, v + h, 0), Q(1, v + h, 0)]], angle=20)
        w = (b0 - a0).length
        for j in range(1, round(w / 4.5)):
            u = j / round(w / 4.5)
            k.grid(trim, [[Q(u - 0.09 / w, v, 0.08) for v in (0, 1)], [Q(u + 0.09 / w, v, 0.08) for v in (0, 1)]], angle=20)
        # The dark slot behind.
        k.poly(inner, corner(i, 12), corner(i + 1, 12), corner(i + 1, min(T, tops[(i + 1) % 8]) - 6), corner(i, T - 6))
    # The frame showing in its open top, and the core.
    for i in range(8):
        k.pipe(trim, [corner(i, 240, -1), corner(i, 303, -0.6)], 0.22, 4)
    for y in range(250, 304, 8):
        k.grid(trim, [[corner(i, y + h, -1.0) for i in range(8)] for h in (0, 0.5)], True, 20)
    k.box(white, (5, 262, 5), (c[0], 0, c[1]))
    # Its foot: glass set back under a canopy, and the lower block to the station.
    k.grid(inner, [[corner(i, y, -2.5) for i in range(8)] for y in (0, 12.4)], True, 20)
    k.grid(white, [[corner(i, 11.6, d) for i in range(8)] for d in (-3, 1.6)], True, 20)
    k.grid(white, [[corner(i, y, 1.6) for i in range(8)] for y in (11.6, 12.8)], True, 20)
    k.tower(trim, g, (33, 66, 22), (-15, 0, 30), 9, 6, 17, (0.05, 0.1), 0.25)
    k.tower(trim, g, (18, 72, 12), (6, 0, 18), 5, 3, 18, (0.05, 0.1), 0.25)
    return k.node("shard", 8.0, 0.62, 8, broad=True)


def walkie_talkie():
    # 20 Fenchurch Street: 160 m, wider at the top than the bottom, its garden under a curved glass roof;
    # pale fins up its east and west sides ( z ), bowed glass to the river and the north ( x ).
    k = Kit()
    g, fin, trim = glass(0x3E5A6B), mat("wt_fin", 0xDDE1E2, 0.5, 0.15), mat("wt_line", 0xB6BFC4, 0.5, 0.3)
    sky = glass(0x9CC0CC)

    def half(y):
        t = y / 160
        swell = 0.80 + 0.20 * math.sin(max(0.0, t - 0.1) / 0.78 * math.pi / 2) ** 2 if t < 0.88 else 1.0 - (t - 0.88) * 0.25
        return 35.0 * swell, 28.5 * (0.84 + (swell - 0.8) * 0.8)

    def ring(y, n=10):
        a, b = half(y)
        pts = []
        for ex, ez in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
            pass
        # Two bowed ends and two straighter sides, the corners rounded.
        for q in range(4):
            for j in range(n):
                t = TAU * (q * n + j) / (4 * n)
                cs, sn = math.cos(t), math.sin(t)
                pts.append((math.copysign(abs(cs) ** 0.42, cs) * a, y, math.copysign(abs(sn) ** 0.42, sn) * b))
        return pts
    ys = [6 + 4.05 * i for i in range(35)]
    rows = [ring(y) for y in ys]
    panes(k, g, trim, rows, 1, 0.45, 0.14)
    # The fins, over the two long sides.
    for side in (-1, 1):
        for i in range(23):
            u = mix(-0.86, 0.86, i / 22)
            pts = []
            for y in ys[::3] + [150]:
                a, b = half(y)
                pts.append((u * a, y, side * (b * (1 - abs(u) ** 5 * 0.18) + 0.2)))
            for (x0, y0, z0), (x1, y1, z1) in zip(pts, pts[1:]):
                k.add(fin, [(x0 - 0.22, y0, z0), (x0 + 0.22, y0, z0), (x0, y0, z0 + side * 0.9), (x1 - 0.22, y1, z1), (x1 + 0.22, y1, z1), (x1, y1, z1 + side * 0.9)], [(0, 2, 5, 3), (2, 1, 4, 5)], 20)
    # The garden's roof: it bends over from the river to the north.
    a, b = half(ys[-1])
    y0 = ys[-1]
    top = lambda x: y0 + 16.5 * math.sqrt(max(0.0, 1 - (x / (a + 0.4)) ** 2))  # noqa: E731
    xs = [mix(-a, a, i / 16) for i in range(17)]
    k.grid(sky, [[(x, top(x), z) for x in xs] for z in (-b + 1.2, b - 1.2)], angle=60)
    for z in (-b + 1.2, b - 1.2):
        k.poly(g, *[(x, top(x), z) for x in xs])
    for i in range(0, 17):
        for q in (0,):
            k.grid(fin, [[(xs[i] + w, top(xs[i]) + 0.12, z) for z in (-b + 1, b - 1)] for w in (-0.2, 0.2)], angle=20)
    for j in range(8):
        z = mix(-b + 1.2, b - 1.2, j / 7)
        k.pipe(fin, [(x, top(x) + 0.1, z) for x in xs], 0.24, 3)
    # Its foot.
    a, b = half(6)
    k.box(glass(0x2A3A44), (2 * a - 8, 6.4, 2 * b - 8), (0, 0, 0))
    k.grid(trim, [[(x * q, 6.0, z * q) for x, _, z in ring(6)] for q in (0.8, 1.01)], True)
    for i in range(12):
        x, _, z = ring(6)[(i * 40 // 12) % 40]
        k.turned(fin, [(0.7, 0), (0.7, 6.1)], 10, (x * 0.95, 0, z * 0.95))
    return k.node("walkie-talkie", 7.0, 0.6, 8, broad=True)


def cheesegrater():
    # The Leadenhall Building: a wedge leaning back from the south (-x) to 224 m, its frame of great steel
    # diamonds on the outside, open for seven storeys underneath; the lifts in a yellow-edged stack at the back.
    k = Kit()
    g, steel, line = glass(0x6E8C9A), mat("cg_steel", 0x9FA9AE, 0.45, 0.4), mat("cg_line", 0xC3CBCF, 0.5, 0.25)
    dark = glass(0x33454F)
    yellow = mat("cg_yellow", 0xE0B32A, 0.6)
    H, y0 = 224.5, 28.0
    front = lambda y: mix(-29.0, 9.0, (y - y0) / (H - y0))  # noqa: E731
    B = 8.4
    # The glass, a little inside its frame, a line at each floor.
    k.poly(g, (front(y0), y0, -23), (front(y0), y0, 23), (front(H), H, 23), (front(H), H, -23))
    for s in (-1, 1):
        k.poly(g, (front(y0), y0, s * 23), (B + 8, y0, s * 23), (B + 8, H, s * 23), (front(H), H, s * 23))
    k.poly(steel, (front(y0), y0, -23), (B + 8, y0, -23), (B + 8, y0, 23), (front(y0), y0, 23))
    for i in range(48):
        y = y0 + i * 4.09
        x = front(y) - 0.12
        k.grid(line, [[(x, y, z), (x - 0.12, y, z), (x - 0.12 + 0.07, y + 0.4, z), (x + 0.07, y + 0.4, z)] for z in (-23, 23)], angle=20)
        for s in (-1, 1):
            k.grid(line, [[(a, y, s * 23.02), (a, y, s * 23.2), (a, y + 0.4, s * 23.2), (a, y + 0.4, s * 23.02)] for a in (x, B + 8)], angle=20)
    # The megaframe: uprights, a beam every seven storeys and the diagonals between.
    n = 7
    ys = [y0 + (H - y0) * i / n for i in range(n + 1)]
    for s in (-1, 1):
        k.pipe(steel, [(-28.9, 0, s * 23.6), (-28.9, y0, s * 23.6), (front(H) - 0.4, H, s * 23.6)], 0.62, 4)
        k.pipe(steel, [(B + 7, 0, s * 23.6), (B + 7, H, s * 23.6)], 0.62, 4)
        k.pipe(steel, [(-10.5, 0, s * 23.6), (-10.5, mix(y0, H, (29 - 10.5) / 38), s * 23.6)], 0.55, 4)
        for i, y in enumerate(ys):
            k.pipe(steel, [(front(y) - 0.4, y, s * 23.6), (B + 7, y, s * 23.6)], 0.42, 4)
        for i in range(n):
            a, b = (front(ys[i]), ys[i]), (front(ys[i + 1]), ys[i + 1])
            m = B + 7
            k.pipe(steel, [(a[0], a[1], s * 23.6), (mix(b[0], m, 0.5), b[1], s * 23.6)] if i % 2 == 0 else [(mix(a[0], m, 0.5), a[1], s * 23.6), (b[0], b[1], s * 23.6)], 0.34, 4)
            k.pipe(steel, [(m, a[1], s * 23.6), (mix(b[0], m, 0.5), b[1], s * 23.6)] if i % 2 == 0 else [(mix(a[0], m, 0.5), a[1], s * 23.6), (m, b[1], s * 23.6)], 0.34, 4)
    for i in range(n + 1):
        x = front(ys[i]) - 0.4
        k.pipe(steel, [(x, ys[i], -23.6), (x, ys[i], 23.6)], 0.42, 4)
        if i < n:
            x1 = front(ys[i + 1]) - 0.4
            for a, b in ((-23.6, -7.9), (7.9, -7.9), (7.9, 23.6)):
                a, b = (a, b) if i % 2 == 0 else (b, a)
                k.pipe(steel, [(x, ys[i], a), (x1, ys[i + 1], b)], 0.34, 4)
    # Under it: the open hall, its columns and escalators.
    k.box(dark, (10, y0, 34), (B + 1, 0, 0))
    for z in (-15, 0, 15):
        k.pipe(steel, [(-28.9, 0, z), (-28.9, y0, z)], 0.5, 6)
        k.pipe(steel, [(-10.5, 0, z), (-10.5, y0, z)], 0.5, 6)
    for z in (-3, 3):
        k.pipe(yellow, [(-20, 0.4, z), (-2, 8.4, z)], 0.7, 4)
    k.box(line, (10, 0.7, 30), (-1, 8.2, 0))
    # The northern core: lifts running in the open, its floors edged in yellow.
    k.box(dark, (12, 200, 38), (B + 14, 0, 0))
    for i in range(49):
        for s in (-1, 1):
            k.box(line, (12.6, 0.4, 12), (B + 14.2, 4 + i * 4.09 - 2, s * 13.4))
    for z in (-19.6, -7.2, 7.2, 19.6):
        k.pipe(steel, [(B + 20.6, 0, z), (B + 20.6, 201, z)], 0.42, 4)
    for z in (-3.8, 0, 3.8):
        k.pipe(yellow, [(B + 20.4, 0, z), (B + 20.4, 199, z)], 0.24, 4)
    for i in range(3):
        k.box(yellow, (2, 3.4, 2.6), (B + 21, 18 + i * 57, (i - 1) * 3.8))
    return k.node("cheesegrater", 7.0, 0.6, 8, broad=True)


def bt_tower():
    # The BT Tower, 189 m: a slim glass drum, the open rings its dishes stood on, the turning restaurant, the mast.
    k = Kit()
    g, steel, dark = glass(0x6F9A97), mat("bt_steel", 0xB9C0C1, 0.45, 0.35), mat("bt_core", 0x6E7678, 0.8)
    screen = mat("bt_screen", 0x20304A, 0.3, 0.2, 0x3A66C8, 0.6)
    k.turned(dark, [(5.4, 0), (5.4, 178)], 20)
    k.turned(g, [(8.0, 0), (8.0, 110)], 28)
    for i in range(30):
        y = 1 + i * 3.7
        k.turned(steel, [(8.0, y), (8.25, y), (8.25, y + 0.7), (8.0, y + 0.7)], 28)
    k.turned(steel, [(8.0, 110), (8.4, 110.4), (8.4, 111.2), (5.4, 111.4)], 28)
    for i in range(9):
        y = 114 + i * 4.2
        k.turned(steel, [(5.4, y), (9.4, y), (9.4, y + 0.5), (5.4, y + 0.7)], 28)
        k.turned(steel, [(9.35, y + 1.4), (9.45, y + 1.5), (9.35, y + 1.6)], 28)
        if i % 2 == 0:
            for j in range(5):
                a = TAU * (j + i * 0.37) / 5
                F = facing(math.cos(a) * 7.4, math.sin(a) * 7.4, math.cos(a), math.sin(a))
                k.grid(steel, [disc(F, r, d, 0, y + 2.6, 12) for r, d in ((1.6, 1.4), (1.5, 0.9), (0.8, 0.4), (0.05, 0.3))], True, 60)
    for i in range(10):
        a = TAU * i / 10
        k.pipe(steel, [(math.cos(a) * 9.0, 110, math.sin(a) * 9.0), (math.cos(a) * 9.0, 152, math.sin(a) * 9.0)], 0.16, 4)
    k.turned(steel, [(5.4, 151.4), (9.8, 152.0), (9.8, 153), (9.6, 153)], 32)
    k.turned(screen, [(9.6, 153), (9.6, 159)], 32)
    k.turned(steel, [(9.6, 159), (10.4, 159.4), (10.4, 160), (10.0, 160)], 32)
    k.turned(g, [(10.0, 160), (10.0, 163)], 32)
    k.turned(steel, [(10.0, 163), (10.4, 163), (10.4, 164.4), (9.8, 164.6)], 32)
    k.turned(g, [(9.8, 164.6), (9.8, 168)], 32)
    k.turned(steel, [(9.8, 168), (10.2, 168.2), (10.2, 169), (8, 169.4), (6, 169.6), (6, 175), (6.4, 175.4), (6.4, 176), (0, 176.6)], 32)
    for r, a, b in ((1.5, 176, 180), (0.9, 180, 185), (0.35, 185, 189)):
        k.turned(steel, [(r, a), (r, b), (0, b)], 10)
    k.box(mat("bt_foot", 0x9AA2A3, 0.8), (26, 8, 22), (-3, 0, 0))
    k.box(g, (26.2, 3.6, 22.2), (-3, 3, 0))
    return k.node("bt-tower", 6.0, 0.55, 8)


# ------------------------------------------------------------------------------- Trafalgar Square

def lion(k, m, at, turn, long=6.2):
    """One of Landseer's, lying with its head up. +x is where it looks before `turn`."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda x, y, z: (at[0] + x * c - z * s, at[1] + y, at[2] + x * s + z * c)  # noqa: E731
    q = long / 6.2
    body = [(-2.7, 0.7, 0.55), (-2.2, 1.0, 0.95), (-1.0, 1.05, 0.95), (0.4, 1.25, 1.0), (1.2, 1.75, 1.05), (1.7, 2.5, 0.95), (2.1, 3.1, 0.7)]
    k.pipe(m, [P(x * q, y * q, 0) for x, y, _ in body], [r * q for *_, r in body], 10)
    # (The mane: a ruff of tufts round the face, thick down the neck and chest. The muzzle long and square under it.)
    k.ball(m, 1.12 * q, P(1.72 * q, 2.85 * q, 0), (0.85, 1.15, 1.08), 10, 7)
    for i in range(12):
        a = i / 12 * math.tau
        k.ball(m, 0.44 * q, P((2.08 + 0.16 * math.cos(a)) * q, (3.28 + 0.8 * math.cos(a)) * q, 0.78 * math.sin(a) * q), (0.8, 1, 1), 6, 4)
    for i in range(7):
        k.ball(m, 0.4 * q, P((2.3 - 0.14 * abs(i - 3)) * q, (2.1 + 0.1 * abs(i - 3)) * q, (i - 3) * 0.27 * q), (0.8, 1.5, 0.9), 6, 4)
    k.ball(m, 0.68 * q, P(2.45 * q, 3.34 * q, 0), (0.95, 1.05, 0.88), 10, 7)
    k.ball(m, 0.4 * q, P(2.98 * q, 3.14 * q, 0), (1.05, 0.78, 0.95), 8, 6)
    k.ball(m, 0.2 * q, P(2.95 * q, 2.86 * q, 0), (1.1, 0.8, 1.2), 6, 4)
    k.ball(m, 0.13 * q, P(3.32 * q, 3.3 * q, 0), (0.8, 0.7, 1.4), 6, 4)
    for e in (-1, 1):
        k.pipe(m, [P(1.0 * q, 0.9 * q, e * 0.8 * q), P(1.8 * q, 0.42 * q, e * 0.85 * q), P(3.5 * q, 0.34 * q, e * 0.8 * q)], [0.55 * q, 0.42 * q, 0.34 * q], 7)
        k.ball(m, 0.66 * q, P(0.95 * q, 1.0 * q, e * 0.72 * q), (1, 1.2, 0.8), 8, 6)
        k.ball(m, 0.42 * q, P(3.6 * q, 0.36 * q, e * 0.8 * q), (1.2, 0.8, 1), 7, 5)
        k.ball(m, 0.95 * q, P(-1.7 * q, 0.95 * q, e * 0.75 * q), (1.3, 1.0, 0.6), 8, 6)
        k.ball(m, 0.17 * q, P(2.38 * q, 3.88 * q, e * 0.55 * q), (0.6, 1, 1), 6, 4)
        k.ball(m, 0.17 * q, P(2.92 * q, 3.58 * q, e * 0.27 * q), (0.8, 0.6, 1.1), 6, 4)
    k.pipe(m, [P(-2.6 * q, 0.6 * q, 0), P(-3.1 * q, 0.3 * q, 0.7 * q), P(-2.4 * q, 0.25 * q, 1.5 * q)], 0.15 * q, 5)


def nelsons_column():
    # +x faces Whitehall. 52 m: steps, a pedestal with its bronze reliefs, a fluted granite shaft, the
    # Admiral on top; four lions on their own plinths at the corners.
    k = Kit()
    granite, trim = mat("stone", 0xB9B4A8, 0.88), mat("carved", 0xCBC6B9, 0.86)
    bronze = mat("nc_bronze", 0x35362F, 0.45, 0.55)
    for i, w in enumerate((23, 18, 15.6, 13.2, 11)):
        k.box(granite, (w, 0.5, w), (0, i * 0.5, 0))
    k.box(granite, (7.0, 1.0, 7.0), (0, 2.5, 0))
    k.box(granite, (5.6, 8.2, 5.6), (0, 3.4, 0))
    for ax, az in SIDES:
        F = facing(ax * 2.8, az * 2.8, ax, az)
        k.box(bronze, (4.2, 4.2, 0.2), (0, 4.8, 0), F)
        k.relief(bronze, F, -1.9, 1.9, 5.0, 8.8, 12, 10, lambda s, y: 0.12 + 0.22 * abs(math.sin(s * 3.3 + math.sin(y * 2.1)) * math.cos(y * 2.6 + s)))
    k.box(trim, (6.6, 0.9, 6.6), (0, 11.4, 0))
    k.box(granite, (4.6, 0.8, 4.6), (0, 12.3, 0))
    rows = []
    for y, r in ((13.1, 1.95), (13.6, 1.95), (14.0, 1.62), (20, 1.6), (32, 1.46), (43.2, 1.3)):
        rows.append([(math.cos(TAU * j / 48) * r * (1 - 0.055 * (j % 2 if y > 13.9 else 0)), y, math.sin(TAU * j / 48) * r * (1 - 0.055 * (j % 2 if y > 13.9 else 0))) for j in range(48)])
    k.grid(granite, rows, True, 25)
    k.turned(bronze, [(1.3, 43.2), (1.45, 43.4), (1.35, 44.2), (1.7, 45.2), (2.1, 46.0)], 16)
    for j in range(8):
        a = TAU * j / 8
        for r, y in ((1.5, 44.2), (1.75, 45.2)):
            k.ball(bronze, 0.34, (math.cos(a + y) * r, y, math.sin(a + y) * r), (1, 1.2, 1), 6, 4)
    k.box(granite, (3.8, 0.9, 3.8), (0, 46.0, 0))
    k.turned(granite, [(1.4, 46.9), (1.3, 48.2), (1.45, 48.4)], 16)
    statue(k, trim, (0, 48.3, 0), 5.2)
    k.box(trim, (0.9, 0.34, 2.1), (0, 53.2, 0))
    k.box(trim, (0.8, 0.6, 1.0), (0, 53.3, 0))
    for a in (-1, 1):
        for b in (-1, 1):
            turn = math.atan2(b, a)
            c = (a * 9.0, 0, b * 9.0)
            co, si = math.cos(turn), math.sin(turn)
            pts = [(-4.2, -1.8), (4.2, -1.8), (4.2, 1.8), (-4.2, 1.8)]
            at = lambda q, y: [(c[0] + (x * co - z * si) * q, y, c[2] + (x * si + z * co) * q) for x, z in pts]  # noqa: E731
            k.grid(granite, [at(1.1, 0), at(1.1, 1.0), at(1, 1.2), at(1, 3.0), at(1.05, 3.2), at(1.05, 3.5)], True, 20)
            k.poly(granite, *at(1.05, 3.5))
            lion(k, bronze, (c[0], 3.45, c[2]), turn)
    return k.node("nelsons-column", 4.0, 0.5, 14)


def national_gallery():
    # +x is the front along the top of Trafalgar Square: 141 m of pale stone, eight columns on a high porch
    # at the middle, a small dome, and a pepper pot at each end.
    k = Kit()
    stone, trim = mat("stone", 0xD3CDBE, 0.9), mat("carved", 0xDFDACD, 0.88)
    pane, blind = glass(0x39424A), mat("ng_blind", 0xC3BCAC, 0.92)
    lead = mat("ng_lead", 0x7D8A8F, 0.65, 0.15)
    door = mat("ng_door", 0x3A2A20, 0.8)
    X, T = 37.0, 15.6

    def range_(F, a, b, n, windows=False, top=T):
        g = (b - a) / n
        k.poly(stone, F(a, 0), F(b, 0), F(b, top), F(a, top))
        ledge(k, trim, F, a, b, 4.4, 0.6, 0, 0.35)
        for j in range(3):
            ledge(k, trim, F, a, b, 0.8 + j * 1.15, 0.9, 0, 0.12)
        for i in range(n):
            s = a + (i + 0.5) * g
            light(k, None, F, s, 1.5, 3.6, min(0.9, g * 0.2), 0.3, pane, trim, 0.22)
            light(k, None, F, s, 6.6, 11.4, min(1.1, g * 0.22), 0.2, pane if windows else blind, trim, 0.3)
            gable(k, trim, F, s, 11.9, min(1.7, g * 0.34), 0.8, 0.45)
        for i in range(n + 1):
            upright(k, trim, F, a + i * g, 5.0, top - 2.2, 0.85, 0, 0.35)
        k.cornice(trim, F, a - 0.2, b + 0.2, [(0.35, top - 2.2), (0.4, top - 1.2), (1.1, top - 0.6), (1.1, top), (0, top + 0.2)], False)
        rail(k, trim, F, a, b, top + 0.1, 1.5, 0.1, 0.8)
    F = facing(X, -7.5, 1, 0)
    for a, b, n in ((-56.5, -30, 6), (-30, -12, 4), (12, 30, 4), (30, 56.5, 6)):
        range_(F, a, b, n)
    # The end pavilions, each with columns and its little domed turret; two more half way.
    for s in (-1, 1):
        for q, w, r, y0 in ((63, 6.6, 2.9, T + 1.4), (30, 4.2, 2.1, T + 1.2)):
            G = facing(X + 1.6, -7.5 + s * q, 1, 0)
            range_(G, -w, w, 3 if w > 5 else 1, True)
            for e in (-1, 1):
                k.poly(stone, G(e * w, 0, 0), G(e * w, 0, -1.8), G(e * w, T, -1.8), G(e * w, T, 0))
            for i in range(4 if w > 5 else 2):
                c = mix(-w + 0.8, w - 0.8, i / (3 if w > 5 else 1))
                k.turned(trim, [(0.62, 5.0), (0.55, 5.6), (0.5, 12.3), (0.75, 13.4)], 10, G(c, 0, 0.7))
            k.cornice(trim, G, -w - 0.3, w + 0.3, [(1.3, 13.4), (1.4, 14.4), (2.0, 15.0), (2.0, 15.6), (0, 15.9)], True)
            c = (X - (w if w < 5 else 5), 0, -7.5 + s * q)
            k.box(stone, (r * 2.6, 2.4, r * 2.6), (c[0], T, c[2]))
            for i in range(8):
                a = TAU * i / 8
                k.turned(trim, [(0.2, y0 + 1), (0.17, y0 + 4.4)], 6, (c[0] + math.cos(a) * r, 0, c[2] + math.sin(a) * r))
            k.turned(blind, [(r * 0.72, y0 + 0.6), (r * 0.72, y0 + 4.6)], 12, c)
            k.turned(trim, [(r * 0.8, y0 + 4.4), (r * 1.15, y0 + 4.5), (r * 1.2, y0 + 5.1), (r * 0.9, y0 + 5.2)], 16, c)
            k.turned(lead, [(r * 0.95, y0 + 5.1), (r * 0.8, y0 + 6.4), (r * 0.42, y0 + 7.4), (r * 0.12, y0 + 7.8), (0.05, y0 + 9.2)], 16, c)
    # The porch: steps up both sides to eight columns, a plain pediment, the dome behind.
    G = facing(X + 8.6, -7.5, 1, 0)
    k.box(stone, (22.6, 5.0, 9.4), (0, 0, -4.6), G)
    ledge(k, trim, G, -11.4, 11.4, 4.5, 0.55, 0, 0.3)
    for i in range(3):
        k.arch(stone, G, -11.3 + i * 7.53, -3.77 + i * 7.53, 0, 4.5, -7.53 + i * 7.53, 1.4, 1.9, 0, 0.5, 8, (0.3, 0.12), pane)
    for s in (-1, 1):
        for i in range(12):
            k.box(trim, (0.62, 0.42 * (12 - i), 5.4), (s * (11.6 + i * 0.6), 0, -4.4), G)
        k.box(stone, (8.4, 1.3, 0.5), (s * 15.2, 0, -1.5), G)
    for i in range(8):
        s = mix(-9.9, 9.9, i / 7)
        k.turned(trim, [(0.85, 5.0), (0.72, 5.6), (0.7, 9), (0.6, 13.0), (0.7, 13.2), (1.0, 14.5)], 12, G(s, 0, -0.9), angle=40)
        if i in (0, 7):
            k.turned(trim, [(0.85, 5.0), (0.72, 5.6), (0.6, 13.0), (1.0, 14.5)], 12, G(s, 0, -4.4), angle=40)
    W = facing(X + 0.1, -7.5, 1, 0)
    k.poly(stone, W(-12, 5), W(12, 5), W(12, 15), W(-12, 15))
    k.box(door, (3, 6.2, 0.2), (0, 5, 0), W)
    k.box(trim, (3.9, 0.5, 0.5), (0, 11.3, 0.1), W)
    k.cornice(trim, G, -11.4, 11.4, [(-9, 14.5), (0.1, 14.5), (0.2, 15.6), (1.0, 16.2), (1.0, 16.8), (-9, 17.0)], True)
    temple_front(k, stone, trim, G, 10.6, 16.9, 4.4, 9, 0.9, False)
    k.poly(lead, G(-11, 17, 0), G(0, 21.4, 0), G(0, 21.4, -14), G(-11, 17, -14))
    k.poly(lead, G(11, 17, 0), G(0, 21.4, 0), G(0, 21.4, -14), G(11, 17, -14))
    c = (X - 5.5, 0, -7.5)
    k.box(stone, (13, 6, 13), (c[0], T, c[2]))
    k.turned(stone, [(5.8, T + 6), (5.8, T + 9.4)], 24, c)
    for i in range(12):
        a = TAU * i / 12
        Q = facing(c[0] + math.cos(a) * 5.8, c[2] + math.sin(a) * 5.8, math.cos(a), math.sin(a))
        k.box(pane, (1.1, 2.0, 0.16), (0, T + 6.8, 0), Q)
    k.turned(trim, [(5.8, T + 9.2), (6.4, T + 9.6), (6.4, T + 10), (5.6, T + 10.2)], 24, c)
    k.turned(lead, [(5.7, T + 10), (5.3, T + 11.8), (4.0, T + 13.4), (2.2, T + 14.3), (1.0, T + 14.6), (0.9, T + 16.2), (0.3, T + 16.8), (0, T + 17.8)], 24, c)
    # Behind: lower ranges, their skylights.
    k.box(stone, (36, 14.6, 112), (17, 0, -7.5))
    k.box(stone, (40, 14.6, 88), (-16, 0, 16))
    for x in (4, 20):
        for i in range(7):
            z = -56 + i * 16
            slated(k, glass(0x9FB2B8), x - 5, x + 5, z - 6, z + 6, 14.7, 17.4, 2.5, "z")
    return k.node("national-gallery", 6.0, 0.48, 10)


def st_martins():
    # St Martin-in-the-Fields: +x is the west front, six great columns and the King's arms under a
    # pediment, the steeple rising straight out of the roof to 58 m, a gold crown on its vane.
    k = Kit()
    stone, trim = mat("stone", 0xDAD5C8, 0.9), mat("carved", 0xE6E2D7, 0.88)
    pane, lead = glass(0x39434B), mat("sm_lead", 0x7D868A, 0.7, 0.12)
    gold, dial = mat("sm_gold", 0xD8A93C, 0.32, 0.75), mat("sm_dial", 0x1E2A4A, 0.5)
    door = mat("sm_door", 0x3A2A20, 0.8)
    T = 14.2
    for s in (-1, 1):
        F = facing(-4, s * 12, 0, s)
        n, h = 7, 21.0
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            k.arch(stone, F, a, a + g, 0, T, a + g / 2, 1.25, 9.4, 6.0, 0.4, 8, (0.4, 0.2), pane)
            light(k, None, F, a + g / 2, 1.6, 4.4, 1.05, 0.2, pane, trim, 0.4)
        for i in range(n + 1):
            upright(k, trim, F, -h + i * g, 0.8, T - 1.4, 1.0, 0, 0.4)
        k.cornice(trim, F, -h - 0.4, h + 0.4, [(0.4, T - 1.6), (0.45, T - 0.6), (1.2, T - 0.1), (1.2, T + 0.5), (0, T + 0.7)], False)
        rail(k, trim, F, -h, h, T + 0.6, 1.5, 0.1, 0.8)
    for x, ax in ((-25, -1), (17, 1)):
        F = facing(x, 0, ax, 0)
        k.poly(stone, F(-12, 0), F(12, 0), F(12, T), F(-12, T))
        k.poly(stone, F(-12, T), F(12, T), F(0, T + 6.6))
        if ax < 0:
            k.arch(stone, F, -4, 4, 2, 13, 0, 2.6, 8.6, 4, 0.4, 10, (0.5, 0.25), pane)
            temple_front(k, stone, trim, F, 11.6, T + 0.6, 6.2, 0.6, 0.6, False)
    slated(k, lead, -25, 17, -12, 12, T + 0.6, T + 6.8)
    F = facing(25, 0, 1, 0)
    k.box(stone, (25, 2.4, 9.4), (0, 0, -4.7), F)
    for i in range(9):
        k.box(trim, (25 - 0.2 * i, 0.27 * (9 - i), 0.5), (0, 0, 0.2 + i * 0.48), F)
    for i in range(6):
        s = mix(-10.8, 10.8, i / 5)
        for d in ((-1.0,) if 0 < i < 5 else (-1.0, -5.0)):
            k.turned(trim, [(1.0, 2.4), (0.86, 3.2), (0.84, 7), (0.7, 11.2), (0.85, 11.4), (1.2, 12.9)], 12, F(s, 0, d), angle=40)
    k.cornice(trim, F, -12.2, 12.2, [(-8.2, 12.9), (0, 12.9), (0.1, 14.0), (1.0, 14.5), (1.0, 15.1), (-8.2, 15.3)], True)
    temple_front(k, stone, trim, F, 11.4, 15.2, 5.4, 8.2, 0.9, False)
    k.relief(trim, F, -2.4, 2.4, 16.0, 18.6, 10, 8, lambda s, y: 0.1 + 0.5 * max(0.0, 1 - (s / 2.4) ** 2) * abs(math.cos(s * 4) * math.sin(y * 3)))
    for e in (-1, 1):
        k.poly(lead, F(e * 12, 15.3, 0.5), F(0, 21.0, 0.5), F(0, 21.0, -9), F(e * 12, 15.3, -9))
    for i, h in ((-1, 1.0), (0, 1.4), (1, 1.0)):
        k.box(door, (2 * h, 3.6 + h, 0.2), (i * 6.4, 2.4, 0), facing(17.1, 0, 1, 0))
    # The steeple.
    c = (12.4, 0, 0)

    def stage(w, y0, y1, open_=True, clock=False):
        for ax, az in SIDES:
            G = facing(c[0] + ax * w, c[2] + az * w, ax, az)
            if open_:
                k.arch(stone, G, -w, w, y0, y1, 0, w * 0.36, mix(y0, y1, 0.62), mix(y0, y1, 0.16), 0.4, 8, (0.35, 0.2), pane)
            else:
                k.poly(stone, G(-w, y0), G(w, y0), G(w, y1), G(-w, y1))
            if clock:
                k.poly(dial, *disc(G, w * 0.5, 0.2, 0, (y0 + y1) / 2, 20))
                k.grid(gold, [disc(G, r, 0.22, 0, (y0 + y1) / 2, 20) for r in (w * 0.5, w * 0.42)], True)
            for e in (-1, 1):
                for q in (0.45, 1.35) if w > 3 else (0.4,):
                    upright(k, trim, G, e * (w - q), y0 + 0.4, y1 - 0.8, 0.6, 0, 0.3)
            k.cornice(trim, G, -w - 0.4, w + 0.4, [(0.3, y1 - 0.9), (0.35, y1 - 0.4), (0.85, y1), (0.85, y1 + 0.4), (-0.5, y1 + 0.5)], False)
        for a in (-1, 1):
            for b in (-1, 1):
                k.turned(trim, [(0.32, y1 + 0.4), (0.5, y1 + 0.9), (0.2, y1 + 1.6), (0.32, y1 + 1.9), (0.03, y1 + 2.5)], 8, (c[0] + a * w * 0.92, 0, c[2] + b * w * 0.92))
    stage(4.2, 14, 23.4, False)
    stage(3.9, 23.8, 32.4)
    stage(3.1, 32.8, 37.0, False, True)
    k.turned(stone, [(1.7, 37.2), (1.7, 43.2)], 8, c, turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.turned(trim, [(0.3, 37.4), (0.26, 42.4), (0.4, 42.9)], 8, (c[0] + math.cos(a) * 2.5, 0, c[2] + math.sin(a) * 2.5))
        a = TAU * i / 8
        G = facing(c[0] + math.cos(a) * 1.65, c[2] + math.sin(a) * 1.65, math.cos(a), math.sin(a))
        k.box(pane, (0.8, 3.6, 0.2), (0, 38.0, 0), G)
    k.turned(trim, [(2.0, 42.8), (3.0, 42.9), (3.0, 43.6), (2.5, 43.9)], 8, c, turn=TAU / 16, angle=20)
    k.turned(stone, [(2.4, 43.8), (1.9, 46), (1.45, 48.2), (1.0, 52), (0.45, 55.6), (0.2, 56.4)], 8, c, turn=TAU / 16, angle=20)
    k.ball(gold, 0.5, (c[0], 56.8, 0))
    k.pipe(gold, [(c[0], 57, 0), (c[0], 59.6, 0)], 0.09, 5)
    k.turned(gold, [(0.4, 59.4), (0.55, 60.0), (0.1, 60.5)], 8, c)
    return k.node("st-martins", 5.0, 0.48, 12)


# ------------------------------------------------------------------------- further out

def albert_hall():
    # An oval of red brick and buff terracotta ( long way along x ), a glass dome on iron ribs, a porch at each
    # end of both its ways, and the frieze of figures right round it.
    k = Kit()
    brick, buff = mat("ah_brick", 0x9C4A32, 0.9), mat("ah_buff", 0xD3B78C, 0.88)
    pane, iron = glass(0x3A434A), mat("ah_iron", 0xB9C2C6, 0.5, 0.3)
    dome, dark = glass(0xAFC2CA), mat("ah_frieze", 0x5B3A34, 0.85)
    A, B, n = 41.5, 37.0, 48

    def oval(q, y, m=n):
        return [(math.cos(TAU * j / m) * (A + q), y, math.sin(TAU * j / m) * (B + q)) for j in range(m)]

    def at(j, q=0.0):
        a = TAU * j / n
        x, z = math.cos(a) * (A + q), math.sin(a) * (B + q)
        nx, nz = math.cos(a) / A, math.sin(a) / B
        d = math.hypot(nx, nz)
        return facing(x, z, nx / d, nz / d)
    for j in range(n):
        F = at(j + 0.5)
        h = math.dist(F.o, F.o) or (math.hypot(math.cos(TAU * j / n) * A - math.cos(TAU * (j + 1) / n) * A, math.sin(TAU * j / n) * B - math.sin(TAU * (j + 1) / n) * B) / 2 + 0.03)
        k.arch(brick, F, -h, h, 0, 6.4, 0, h * 0.42, 3.4, 0.9, 0.5, 6, (0.35, 0.18), pane)
        k.arch(brick, F, -h, h, 6.4, 13.2, 0, h * 0.42, 10.2, 7.8, 0.5, 6, (0.4, 0.22), pane)
        k.arch(brick, F, -h, h, 13.2, 19.0, 0, h * 0.46, 16.4, 14.4, 0.5, 6, (0.4, 0.22), pane)
        G = at(j)
        upright(k, buff, G, 0, 0, 19, 0.7, -0.2, 0.55)
        k.box(buff, (1.0, 0.8, 0.9), (0, 18.2, 0.2), G)
    for y, d, h in ((0, 0.7, 0.9), (6.2, 0.75, 0.6), (13.0, 0.75, 0.6), (18.9, 1.1, 0.9), (22.6, 1.7, 0.7)):
        k.grid(buff, [oval(q, y + e) for q, e in ((0, 0), (d, h * 0.3), (d, h), (0, h * 1.2))], True, 20)
    # The frieze: pale figures on chocolate.
    k.grid(dark, [oval(0.35, 19.8), oval(0.35, 22.7)], True, 30)
    for j in range(n * 3):
        F = at(j / 3)
        t = 1.7 + 0.35 * ((j * 7) % 5) / 4
        k.box(buff, (0.42 + 0.2 * (j % 3), t, 0.16), (0, 20.0, 0.38), F, 0.6)
    k.grid(buff, [oval(1.0, 23.3), oval(1.0, 24.4), oval(0.6, 24.4), oval(0.6, 23.4)], True, 20)
    # The upper drum set back, and the dome.
    k.grid(iron, [oval(1.0, 23.4), oval(-6.5, 24.2)], True, 30)
    k.grid(brick, [oval(-6.5, 23.6), oval(-6.5, 27.4)], True, 30)
    k.grid(buff, [oval(q, y) for q, y in ((-6.5, 27.0), (-5.8, 27.4), (-5.8, 28.2), (-6.8, 28.4))], True, 20)
    prof = [(1.0, 28.2), (0.93, 31.6), (0.80, 35.2), (0.62, 38.6), (0.40, 41.2), (0.16, 42.6)]
    P = lambda j, q, y, d=0.0, m=40: (math.cos(TAU * j / m) * ((A - 6.8) * q + d), y + d, math.sin(TAU * j / m) * ((B - 6.8) * q + d))  # noqa: E731
    k.grid(dome, [[P(j, q, y) for j in range(40)] for q, y in prof], True, 60)
    for j in range(20):
        k.pipe(iron, [P(j * 2, q, y, 0.12) for q, y in prof], 0.24, 4, caps=False)
    for q, y in prof[1:-1]:
        k.pipe(iron, [P(j, q, y, 0.12) for j in list(range(40)) + [0]], 0.16, 3, caps=False)
    k.grid(iron, [[P(j, 0.16, y, d, 24) for j in range(24)] for y, d in ((42.4, 0.2), (44.2, 0.2), (44.4, 0.8), (46.4, -3.4))], True, 30)
    # The porches: a deep arch between piers, on each side.
    for ax, az in SIDES:
        F = facing(ax * 50, az * 46, ax, az)
        w = 8.0
        k.box(brick, (2 * w, 19.4, 9.4), (0, 0, -4.8), F)
        k.arch(buff, facing(ax * 50.6, az * 46.6, ax, az), -w, w, 0, 11.6, 0, 3.8, 6.2, 0, 0.55, 10, (0.6, 0.3), pane)
        for s in (-1, 1):
            G = facing(ax * 50.6, az * 46.6, ax, az)
            for y0, y1 in ((0, 11.6), (12.6, 18.6)):
                for q in (w - 0.7, w - 2.6):
                    upright(k, buff, G, s * q, y0, y1, 0.9, 0, 0.45)
            k.arch(brick, G, *sorted((s * 0.6, s * 5.0)), 12.4, 18.8, s * 2.8, 1.2, 15.8, 13.4, 0.4, 6, (0.35, 0.2), pane)
            S = facing(ax * 45.5 - az * s * w, az * 41.5 + ax * s * w, -az * s, ax * s)
            k.arch(brick, S, -4.4, 4.4, 0, 19.2, 0, 1.6, 9.6, 2.2, 0.4, 8, (0.4, 0.2), pane)
        G = facing(ax * 50.6, az * 46.6, ax, az)
        k.poly(brick, G(-0.6, 12.4), G(0.6, 12.4), G(0.6, 18.8), G(-0.6, 18.8))
        for y, d in ((11.6, 0.9), (18.8, 1.3)):
            k.cornice(buff, G, -w - 0.3, w + 0.3, [(-6, y), (d * 0.5, y), (d, y + 0.5), (d, y + 1.0), (-6, y + 1.1)], True)
        gable(k, buff, G, 0, 19.9, 4.2, 2.2, 0.3, 0.3)
        rail(k, buff, G, -w, w, 19.8, 1.0, 0.1, 0.9)
    return k.node("albert-hall", 6.0, 0.48, 10)


def battersea():
    # Battersea Power Station: +x is the river front. Four white chimneys to 103 m on brick towers at the
    # corners of a great brick hall, a lower hall down each side; its new flats a glass storey on the roofs.
    k = Kit()
    brick, trim = mat("bp_brick", 0xA0674A, 0.92), mat("bp_trim", 0x8B553C, 0.92)
    white, stone = mat("bp_white", 0xEDE9DF, 0.75), mat("bp_cream", 0xCDBFA6, 0.88)
    pane, g = glass(0x333E46), glass(0x7C98A2)
    roof = mat("bp_flat", 0x77756F, 0.95)
    X0, X1, Z = -76.0, 70.0, 31.0

    def fluted(F, a, b, y0, y1, step=2.6, d=0.5):
        k.poly(brick, F(a, y0), F(b, y0), F(b, y1), F(a, y1))
        n = max(1, round((b - a) / step))
        for i in range(n + 1):
            upright(k, brick, F, mix(a, b, i / n), y0, y1, step * 0.42, 0, d)
        for y in (y1 - 1.0, y1 - 2.2):
            ledge(k, trim, F, a, b, y, 0.4, 0, d + 0.1)
    # The boiler house.
    for s in (-1, 1):
        fluted(facing((X0 + X1) / 2, s * Z, 0, s), -(X1 - X0) / 2, (X1 - X0) / 2, 28, 50, 4.8)
    for x, s in ((X0, -1), (X1, 1)):
        F = facing(x, 0, s, 0)
        fluted(F, -Z, Z, 0, 50, 3.6)
        for i in range(5):
            q = (i - 2) * 6.6
            k.box(pane, (2.0, 30, 0.3), (q, 8, 0.45), F)
            for j in range(9):
                k.box(trim, (2.0, 0.2, 0.36), (q, 11 + j * 3.2, 0.46), F)
        k.box(trim, (40, 2.2, 0.9), (0, 48.4, 0.3), F)
    k.poly(roof, (X0, 49.4, -Z), (X1, 49.4, -Z), (X1, 49.4, Z), (X0, 49.4, Z))
    k.tower(white, g, (110, 7, 44), (-3, 49.4, 0), 26, 11, 2, (0.05, 0.08), 0.2, roof=roof)
    # The halls each side: long windows, stepped ends.
    for s, z1 in ((-1, 55.0), (1, 57.0)):
        F = facing(-3, s * z1, 0, s)
        h = 66.0
        fluted(F, -h, h, 0, 30, 6.0, 0.6)
        for i in range(17):
            q = mix(-h + 5, h - 5, i / 16)
            for y0, y1 in ((3, 9), (12.6, 25)):
                k.box(pane, (3.4, y1 - y0, 0.24), (q, y0, 0.08), F)
                for j in range(1, 4):
                    k.box(stone, (3.4, 0.16, 0.3), (q, mix(y0, y1, j / 4), 0.1), F)
                k.box(stone, (0.16, y1 - y0, 0.3), (q, y0, 0.1), F)
        for x, e in ((-3 - h, -1), (-3 + h, 1)):
            G = facing(x, s * (Z + z1) / 2, e, 0)
            fluted(G, -(z1 - Z) / 2, (z1 - Z) / 2, 0, 30, 4.0)
            for q in (-6, 0, 6):
                k.box(pane, (2.6, 17, 0.3), (q, 8, 0.4), G)
        k.poly(roof, (-3 - h, 29.4, s * Z), (-3 + h, 29.4, s * Z), (-3 + h, 29.4, s * z1), (-3 - h, 29.4, s * z1))
        k.tower(white, g, (118, 6.4, 13), (-3, 29.4, s * (Z + z1) / 2), 28, 3, 2, (0.05, 0.08), 0.2, roof=roof)
    # The four towers, stepped in twice, and their chimneys.
    for x, z in ((-81.5, -24.5), (-81.5, 24.5), (75, -25), (75, 26)):
        for w, l, y0, y1 in ((5.8, 12.4, 0, 42), (5.2, 10.6, 42, 48.6), (4.7, 8.4, 48.6, 53.6)):
            for ax, az, a, b in ((1, 0, l, w), (-1, 0, l, w), (0, 1, w, l), (0, -1, w, l)):
                F = facing(x + ax * b, z + az * b, ax, az)
                fluted(F, -a, a, y0, y1, 1.9, 0.32)
                if y0 == 0 and ax:
                    k.box(stone, (3.0, 1.0, 0.5), (0, 40.6, 0.3), F)
                    k.box(pane, (1.6, 26, 0.36), (0, 10, 0.3), F)
            k.poly(trim, *[(x + a * w, y1, z + b * l) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.turned(white, [(5.0, 53.4), (5.0, 55.4), (4.5, 56.0)], 20, (x, 0, z))
        rows = []
        for y, r in ((55.8, 4.35), (62, 4.1), (80, 3.7), (100.2, 3.4)):
            rows.append([(x + math.cos(TAU * j / 40) * r * (1 - 0.03 * (j % 2)), y, z + math.sin(TAU * j / 40) * r * (1 - 0.03 * (j % 2))) for j in range(40)])
        k.grid(white, rows, True, 20)
        k.turned(white, [(3.4, 99.6), (3.75, 100.2), (3.75, 101.0), (3.5, 101.4), (3.5, 102.4), (3.0, 103.0), (2.6, 103.0), (2.6, 100)], 20, (x, 0, z))
    return k.node("battersea", 7.0, 0.5, 8, broad=True)


def white_tower():
    # The White Tower, the Tower of London's keep: +x north. Pale stone 27 m high, flat buttresses, round-headed
    # windows, battlements, and four corner turrets under leaded onion caps with gilt weathervanes.
    k = Kit()
    stone, trim = mat("wt_rag", 0xCFC6B2, 0.95), mat("wt_quoin", 0xE2DCCB, 0.9)
    pane, lead = glass(0x2E343A), mat("wt_lead", 0x6E787D, 0.6, 0.2)
    gold, timber = mat("wt_gold", 0xD8A93C, 0.3, 0.8), mat("wt_timber", 0x5A4632, 0.9)
    A, B, T = 17.5, 15.5, 25.0
    k.grid(stone, [[(x * q, y, z * q) for x, z in ((A, -B), (A, B), (-A, B), (-A, -B))] for q, y in ((1.06, 0), (1.03, 2.4), (1, 3))], True, 20)
    for ax, az, h, d, n in ((1, 0, B, A, 5), (-1, 0, B, A, 5), (0, 1, A, B, 6), (0, -1, A, B, 6)):
        F = facing(ax * d, az * d, ax, az)
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            y = 3.0
            for y1, half, spring, foot in ((10.6, 0.7, 7.6, 5.0), (18.2, 1.0, 15.2, 12.4), (T, 0.75, 22.0, 20.2)):
                k.arch(stone, F, a, a + g, y, y1, a + g / 2, half, spring, foot, 0.5, 6, (0.35, 0.14), pane)
                y = y1
        for i in range(n + 1):
            upright(k, trim if i in (0, n) else stone, F, -h + i * g, 0, T - 2, 1.5, -0.1, 0.5)
        ledge(k, trim, F, -h, h, 10.6, 0.4, 0, 0.3)
        for i in range(round(2 * h / 2.6)):
            k.box(trim, (1.5, 1.5, 0.7), (-h + 1.3 + i * 2.6, T, -0.35), F)
        k.box(trim, (2 * h, 0.4, 0.9), (0, T - 0.3, -0.2), F)
    k.poly(lead, (A, T - 1.2, B), (-A, T - 1.2, B), (-A, T - 1.2, -B), (A, T - 1.2, -B))
    for z in (-7.6, 7.6):
        slated(k, lead, -A + 3, A - 3, z - 6.4, z + 6.4, T - 1.1, T + 1.4)
    for x, z, r, round_ in ((A, B, 3.1, True), (A, -B, 3.0, False), (-A, B, 3.0, False), (-A, -B, 3.0, False)):
        c = (x * 0.98, 0, z * 0.98)
        if round_:
            k.turned(stone, [(r + 0.3, 0), (r, 3), (r, 31)], 20, c)
            k.turned(trim, [(r, 30.4), (r + 0.3, 30.8), (r + 0.3, 31.6), (r, 31.8)], 20, c)
        else:
            k.box(stone, (2 * r, 31, 2 * r), c)
            k.box(trim, (2 * r + 0.5, 0.7, 2 * r + 0.5), (c[0], 30.7, c[2]))
            for a in (-1, 1):
                for b in (-1, 1):
                    k.box(trim, (0.8, 31, 0.8), (c[0] + a * (r - 0.25), 0, c[2] + b * (r - 0.25)))
        for ax, az in SIDES:
            G = facing(c[0] + ax * r, c[2] + az * r, ax, az)
            k.box(pane, (0.9, 2.2, 0.12), (0, 27.2, 0), G)
            for q in (-1, 0, 1):
                k.box(trim, (0.9, 0.9, 0.5), (q * (r - 0.6), 31.4, -0.25), G)
        k.turned(lead, [(r * 0.86, 31.4), (r * 0.95, 32.4), (r * 0.8, 33.8), (r * 0.42, 35.0), (r * 0.14, 36.0), (0.12, 36.8)], 16, c)
        k.pipe(gold, [(c[0], 36.6, c[2]), (c[0], 40.0, c[2])], 0.08, 5)
        k.ball(gold, 0.3, (c[0], 37.2, c[2]))
        k.poly(gold, (c[0], 39.0, c[2]), (c[0] + 1.6, 39.4, c[2]), (c[0] + 1.6, 40.2, c[2]), (c[0], 40.0, c[2]))
    # The chapel's round end on the south-east, and the timber stair up to its only door on the south.
    k.turned(stone, [(5.8, 0), (5.6, 3), (5.6, T)], 16, (-A + 5.2, 0, B - 0.4), a0=0, a1=math.pi)
    k.turned(trim, [(5.6, T - 0.4), (5.9, T - 0.1), (5.9, T + 1.0), (5.4, T + 1.1)], 16, (-A + 5.2, 0, B - 0.4), a0=0, a1=math.pi)
    for i in range(3):
        a = math.pi * (i + 0.5) / 3
        G = facing(-A + 5.2 + math.cos(a) * 5.6, B - 0.4 + math.sin(a) * 5.6, math.cos(a), math.sin(a))
        for y in (5, 12.6, 20):
            k.box(pane, (1.2, 2.8, 0.14), (0, y, 0), G)
    for i in range(14):
        k.box(timber, (3.0, 0.2, 0.7), (-A - 2.6, 0.4 + i * 0.42, -10 + i * 0.7))
    for e in (-4.0, -1.2):
        k.pipe(timber, [(-A + e, 1.4, -10.4), (-A + e, 7.2, -0.6)], 0.1, 4)
    k.box(timber, (4.4, 0.3, 3.4), (-A - 1.9, 6.1, 1.2))
    k.box(mat("wt_door", 0x3A2A1E, 0.85), (0.3, 3.0, 1.8), (-A - 0.05, 6.4, 1.2))
    return k.node("white-tower", 5.0, 0.5, 12)


def marble_arch():
    # +x is one of its two faces. 14 m of white marble: a wide arch between two narrow ones, eight tall columns.
    k = Kit()
    marble, trim = mat("stone", 0xE6E3DB, 0.78), mat("carved", 0xF0EEE8, 0.74)
    iron = mat("ma_iron", 0x23292A, 0.5, 0.4)
    D, W, T = 4.4, 8.8, 9.6
    for ax in (-1, 1):
        F = facing(ax * D, 0, ax, 0)
        for s0, s1, half, spring in ((-2.9, 2.9, 2.2, 5.0), (-W, -2.9, 1.15, 3.4), (2.9, W, 1.15, 3.4)):
            m = (s0 + s1) / 2
            k.arch(marble, F, s0, s1, 0, T, m, half, spring, 0, D, 10, (0.35, 0.16))
            if half < 2:
                k.box(trim, (2.6, 1.7, 0.16), (m, 6.4, 0.02), F)
                k.relief(trim, F, m - 1.1, m + 1.1, 6.6, 7.9, 8, 6, lambda s, y: 0.12 + 0.2 * abs(math.sin(s * 5) * math.cos(y * 4)))
        for s in (-W + 0.7, -3.4, 3.4, W - 0.7):
            k.box(trim, (1.3, 1.4, 1.3), (s, 0, 0.8), F)
            k.turned(trim, [(0.5, 1.4), (0.42, 1.8), (0.42, 4), (0.36, 7.6), (0.42, 7.8), (0.62, 8.7)], 12, F(s, 0, 0.8), angle=40)
            k.box(trim, (1.3, 2.4, 1.4), (s, 8.7, 0.62), F)
        k.cornice(trim, F, -W - 0.1, W + 0.1, [(0, 8.7), (0.25, 8.8), (0.3, 9.6), (0.9, 10.0), (0.9, 10.5), (0, 10.7)], True)
        k.poly(marble, F(-W, 10.5, 0), F(W, 10.5, 0), F(W, 12.6, 0), F(-W, 12.6, 0))
        k.poly(marble, F(-4.2, 12.6, 0), F(4.2, 12.6, 0), F(4.2, 14.0, 0), F(-4.2, 14.0, 0))
        k.cornice(trim, F, -4.4, 4.4, [(0, 13.7), (0.35, 13.8), (0.35, 14.2), (0, 14.3)], True)
        ledge(k, trim, F, -W, W, 12.3, 0.4, 0, 0.25)
        for i in range(13):
            s = (i - 6) * 0.36
            k.box(iron, (0.07, 4.9 + 1.7 * math.sqrt(max(0.0, 1 - (s / 2.2) ** 2)), 0.07), (s, 0.1, -D + 0.2), F)
    for az in (-1, 1):
        F = facing(0, az * W, 0, az)
        k.poly(marble, F(-D, 0), F(D, 0), F(D, 12.6), F(-D, 12.6))
        k.cornice(trim, F, -D, D, [(0, 8.7), (0.25, 8.8), (0.3, 9.6), (0.9, 10.0), (0.9, 10.5), (0, 10.7)], True)
        k.poly(marble, (-D, 12.6, az * 4.2), (D, 12.6, az * 4.2), (D, 14.0, az * 4.2), (-D, 14.0, az * 4.2))
    k.poly(marble, (-D, 12.6, -W), (D, 12.6, -W), (D, 12.6, W), (-D, 12.6, W))
    k.poly(marble, (-D, 14, -4.2), (D, 14, -4.2), (D, 14, 4.2), (-D, 14, 4.2))
    return k.node("marble-arch", 4.0, 0.5, 14)


def sash(k, m, F, s, y0, spring, half, d, uprights=(0,), levels=(), w=0.09):
    # The bars of a round-headed window, from its sill to the arch over it: d is how far back its glass is.
    top = lambda x: spring + math.sqrt(max(0, half * half - x * x))
    for u in uprights:
        k.box(m, (w, top(u * half) - y0, w), (s + u * half, y0, d + w / 2), F)
    for y in levels:
        reach = half if y <= spring else math.sqrt(max(0, half * half - (y - spring) ** 2))
        k.box(m, (2 * reach, w * 1.4, w * 1.2), (s, y, d + w / 2), F)


def royal_exchange():
    # +x is the west front, eight columns under a carved pediment, facing the Bank; the plan widens behind it.
    k = Kit()
    stone, trim = mat("stone", 0xD6D0C1, 0.9), mat("carved", 0xE2DDD0, 0.88)
    pane, lead = glass(0x384149), mat("rx_lead", 0x7C868B, 0.65, 0.15)
    gold, door = mat("rx_gold", 0xD8A93C, 0.32, 0.75), mat("rx_door", 0x3A2A20, 0.8)
    front = mat("rx_front", 0x1F3A30, 0.55)
    T = 17.4
    plan = [(31, -19), (31, 19), (10, 23), (-33, 27), (-41, 19), (-41, -19), (-36, -26), (-8, -24)]
    for i, p in enumerate(plan):
        if i == 0:
            continue
        F, h = wall(p, plan[(i + 1) % 8], (0, 0))
        n = max(1, round(2 * h / 5.2))
        g = 2 * h / n
        for j in range(n):
            a = -h + j * g
            k.arch(stone, F, a, a + g, 0, 7.6, a + g / 2, g * 0.3, 4.6, 0, 0.6, 8, (0.35, 0.2), pane)
            k.arch(stone, F, a, a + g, 7.6, T, a + g / 2, g * 0.24, 13.0, 9.4, 0.45, 8, (0.35, 0.2), pane)
            # (Shops under the arches: a painted front with a fanlight over it; sashes above.)
            c, w = a + g / 2, g * 0.3
            sash(k, front, F, c, 0.7, 4.6, w, -0.6, (-0.5, 0.5), (3.3, 4.6), 0.12)
            k.box(front, (2 * w, 0.75, 0.16), (c, 0, -0.52), F)
            k.box(front, (2 * w, 0.42, 0.2), (c, 3.0, -0.5), F)
            sash(k, trim, F, c, 9.4, 13.0, g * 0.24, -0.45, (0,), (11.2, 13.0), 0.1)
        for j in range(n + 1):
            upright(k, trim, F, -h + j * g, 0.6, T - 2.2, 1.0, 0, 0.45)
        k.cornice(trim, F, -h - 0.3, h + 0.3, [(0.4, T - 2.4), (0.5, T - 1.2), (1.3, T - 0.5), (1.3, T + 0.1), (0, T + 0.4)], False)
        ledge(k, trim, F, -h, h, 7.4, 0.5, 0, 0.35)
        rail(k, trim, F, -h, h, T + 0.3, 1.5, 0.1, 0.9)
        for j in range(n + 1):
            k.turned(trim, [(0.3, T + 1.7), (0.55, T + 2.3), (0.4, T + 3.0), (0.05, T + 3.6)], 8, F(-h + j * g, 0, 0.1))
    k.poly(lead, *[(x, T, z) for x, z in plan])
    F = facing(41, 0, 1, 0)
    k.box(stone, (39, 1.9, 14), (0, 0, -5), F)
    for i in range(8):
        k.box(trim, (30, 0.24 * (8 - i), 0.5), (0, 0, 2.2 + i * 0.45), F)
    for i in range(8):
        s = mix(-14.6, 14.6, i / 7)
        for d in ((0.0,) if 0 < i < 7 else (0.0, -5.0)):
            k.turned(trim, [(1.0, 1.9), (0.85, 2.8), (0.82, 7), (0.68, 12.2), (0.8, 12.4), (1.2, 14.2)], 14, F(s, 0, d), angle=40)
    W = facing(31.2, 0, 1, 0)
    k.poly(stone, W(-19, 0), W(19, 0), W(19, T), W(-19, T))
    for i in (-1, 0, 1):
        k.arch(stone, facing(31.8, 0, 1, 0), i * 7 - 3.5, i * 7 + 3.5, 1.9, 14, i * 7, 1.9 if i else 2.3, 7.0, 1.9, 0.5, 10, (0.5, 0.25), door if not i else pane)
    k.cornice(trim, F, -16, 16, [(-10, 14.2), (1.2, 14.2), (1.3, 15.6), (2.3, 16.3), (2.3, 17.1), (-10, 17.4)], True)
    G = facing(42.2, 0, 1, 0)
    temple_front(k, stone, trim, G, 15.2, 17.3, 6.4, 11, 1.1)
    for e in (-1, 1):
        k.poly(lead, G(e * 16, 17.4, 0.6), G(0, 24.2, 0.6), G(0, 24.2, -12), G(e * 16, 17.4, -12))
    # The clock tower over the east end, with Gresham's golden grasshopper.
    c = (-31, 0, 0)
    for w, y0, y1 in ((4.4, T, T + 6.4), (3.6, T + 6.4, T + 14.6)):
        for ax, az in SIDES:
            Q = facing(c[0] + ax * w, az * w, ax, az)
            if y0 == T:
                k.poly(stone, Q(-w, y0), Q(w, y0), Q(w, y1), Q(-w, y1))
                k.poly(mat("rx_dial", 0xE9E6DC, 0.6), *disc(Q, 1.7, 0.2, 0, y0 + 3.4, 20))
                k.grid(gold, [disc(Q, r, 0.24, 0, y0 + 3.4, 20) for r in (1.9, 1.6)], True)
            else:
                k.arch(stone, Q, -w, w, y0, y1, 0, 1.3, y0 + 5.0, y0 + 1.4, 0.4, 8, (0.35, 0.2), pane)
                for e in (-1, 1):
                    upright(k, trim, Q, e * (w - 0.6), y0, y1 - 0.8, 0.8, 0, 0.4)
            k.cornice(trim, Q, -w - 0.3, w + 0.3, [(0.2, y1 - 0.9), (0.9, y1 - 0.2), (0.9, y1 + 0.2), (-0.8, y1 + 0.4)], False)
    k.turned(lead, [(3.4, T + 14.8), (3.0, T + 17), (1.8, T + 18.8), (0.8, T + 19.4), (0.7, T + 21), (0.1, T + 22)], 16, c)
    k.pipe(gold, [(c[0], T + 21.6, 0), (c[0], T + 23.4, 0)], 0.1, 5)
    k.pipe(gold, [(c[0] - 1.3, T + 23.2, 0), (c[0] + 0.2, T + 23.6, 0), (c[0] + 1.4, T + 23.5, 0)], [0.1, 0.34, 0.2], 6)
    return k.node("royal-exchange", 6.0, 0.48, 10)


# ------------------------------------------------------------------------------ Tower Bridge

def tower_bridge():
    # +x runs north along the road, which is the game's own (13 m wide, 9.24 m over the water): this is
    # everything round it. Two granite towers on piers in the river, open arches through them; walkways
    # 42 m up between them; side spans hung from chains made as trusses; a gatehouse on each bank.
    k = Kit()
    stone, trim = mat("stone", 0xB9B09C, 0.92), mat("carved", 0xD8D1BE, 0.88)
    granite = mat("tb_granite", 0x9D978B, 0.95)
    pane, slate = glass(0x333C44), mat("tb_slate", 0x59636D, 0.72, 0.1)
    gold = mat("tb_gold", 0xDDAF40, 0.3, 0.78)
    blue, pale = mat("tb_blue", 0x3F86B8, 0.5, 0.15), mat("tb_pale", 0xA9D2E6, 0.5, 0.1)
    white, red = mat("tb_white", 0xEEF2F3, 0.55, 0.05), mat("tb_red", 0xB4262C, 0.55)
    walk = mat("tb_walk", 0x8E8D88, 0.95)
    start = k.mark()
    R = 9.05                                  # the slab the road lies on
    C, HX, HZ = 41.5, 5.0, 9.2                # a tower's middle, half its body along and across

    def lancet(F, s, y0, y1, half, n=1, w=0.3):
        """Pointed lights side by side in a stone frame, on a wall."""
        W = n * 2 * half + (n - 1) * w
        for i in range(n):
            c = s - W / 2 + half + i * (2 * half + w)
            k.poly(pane, F(c - half, y0, 0.06), F(c + half, y0, 0.06), F(c + half, y1 - half * 1.2, 0.06), F(c, y1, 0.06), F(c - half, y1 - half * 1.2, 0.06))
            for e in (-1, 1):
                k.add(trim, [F(c + e * half, y1 - half * 1.2, 0.07), F(c + e * half, y1 + 0.25, 0.07), F(c, y1 + 0.25, 0.07), F(c, y1, 0.07)], [(0, 1, 2, 3)], 20)
        for i in range(n + 1):
            upright(k, trim, F, s - W / 2 - w / 2 + i * (2 * half + w), y0 - 0.2, y1 + 0.4, w, 0, 0.3)
        ledge(k, trim, F, s - W / 2 - w * 1.5, s + W / 2 + w * 1.5, y1 + 0.2, 0.36, 0, 0.42)
        ledge(k, trim, F, s - W / 2 - w * 1.5, s + W / 2 + w * 1.5, y0 - 0.45, 0.36, 0, 0.5)

    def spire(x, z, r, y0, y1, tip, bands):
        """An eight-sided corner turret with a stone spire and a gilded end."""
        o = (x, 0, z)
        k.turned(stone, [(r, y0), (r, y1)], 8, o, turn=TAU / 16, angle=20)
        for y in bands:
            k.turned(trim, [(r, y), (r * 1.16, y + 0.25), (r * 1.16, y + 0.75), (r, y + 1.0)], 8, o, turn=TAU / 16, angle=20)
        top = min(5.2, (y1 - y0) * 0.14)
        for i in range(8):
            a = TAU * i / 8
            F = facing(x + math.cos(a) * r * 0.925, z + math.sin(a) * r * 0.925, math.cos(a), math.sin(a))
            k.box(pane, (r * 0.3, top * 0.62, 0.1), (0, y1 - top * 0.85, 0.02), F)
        k.turned(trim, [(r, y1 - 0.3), (r * 1.24, y1 + 0.2), (r * 1.24, y1 + 0.9), (r * 0.9, y1 + 1.1)], 8, o, turn=TAU / 16, angle=20)
        k.turned(stone, [(r * 0.94, y1 + 0.9), (r * 0.2, tip - 1.4), (0.1, tip - 0.9)], 8, o, turn=TAU / 16, angle=20)
        for i in range(0, 8, 2):
            a = TAU * (i + 1) / 8
            k.box(trim, (r * 0.3, 2.0, r * 0.3), (x + math.cos(a) * r * 1.05, y1 + 0.8, z + math.sin(a) * r * 1.05), None, 0.1)
        k.ball(gold, r * 0.19, (x, tip - 0.7, z), segs=8, rings=6)
        k.pipe(gold, [(x, tip - 0.8, z), (x, tip + 1.3, z)], [r * 0.09, 0.03], 5)

    def body(x, hx, hz, arch, y1, tiers, r, tips):
        """A tower or a gatehouse: an arch over the road through it, tiers of windows, turrets."""
        half, spring, rise, over = arch
        n = 14
        for e in (-1, 1):
            F = facing(x + e * hx, 0, e, 0)
            k.arch(stone, F, -hz, hz, R, over, 0, half, spring, R, 0.9, n, (0.9, 0.35), rise=rise)
            k.arch(trim, facing(x + e * (hx + 0.14), 0, e, 0), -half - 0.7, half + 0.7, R, spring + half * rise + 0.7, 0, half, spring, R, 0.4, n, rise=rise)
            k.poly(stone, F(-hz, over), F(hz, over), F(hz, y1), F(-hz, y1))
            G = facing(x, e * hz, 0, e)
            k.poly(stone, G(-hx, R - 1), G(hx, R - 1), G(hx, y1), G(-hx, y1))
        head = [(-half * math.cos(math.pi * i / n), spring + half * rise * math.sin(math.pi * i / n)) for i in range(n + 1)]
        ring = [(-half, R)] + head + [(half, R)]
        k.grid(granite, [[(x + a, y, s) for s, y in ring] for a in (-hx + 0.8, hx - 0.8)], angle=40)
        for a in (-hx * 0.5, 0, hx * 0.5):
            k.grid(trim, [[(x + a + b, y - q * (0.25 if abs(s) < half else 0), s - q * (0.25 if s > half * 0.98 else -0.25 if s < -half * 0.98 else 0)) for s, y in ring] for b, q in ((-0.4, 0), (-0.4, 1), (0.4, 1), (0.4, 0))], angle=20)
        for e in (-1, 1):
            for f in (-1, 1):
                spire(x + e * (hx - 0.5), f * hz, r, R - 1, y1 + 1.5, tips, tiers)
            for y in tiers:
                ledge(k, trim, facing(x + e * hx, 0, e, 0), -hz, hz, y + 0.1, 0.7, 0, 0.6)
                ledge(k, trim, facing(x, e * hz, 0, e), -hx, hx, y + 0.1, 0.7, 0, 0.6)

    def bracket(F, half, y, d=1.5):
        """A balcony on corbels."""
        k.box(trim, (2 * half, 0.4, d), (0, y, d / 2), F)
        for i in range(round(half * 2 / 1.1) + 1):
            k.box(trim, (0.3, 0.9, d * 0.7), (-half + i * 2 * half / round(half * 2 / 1.1), y - 0.85, d * 0.35), F)
        rail(k, trim, F, -half, half, y + 0.4, 1.2, d - 0.15, 0.55)

    for e in (-1, 1):
        x = e * C
        # The pier: granite, its two ends pointed against the stream, and its top a pavement round the tower.
        plan = [(10.5, -19)] + [(10.5 * math.cos(a), -19 - 9.8 * math.sin(a) ** 0.85) for a in [math.pi * i / 10 for i in range(1, 10)]] + [(-10.5, -19)]
        plan = plan + [(-px, -pz) for px, pz in plan]
        for m, rows in ((granite, ((1.05, -3.0), (1.02, 1.0), (1.0, 1.6), (1.0, R - 1.4))), (trim, ((1.0, R - 1.4), (1.045, R - 1.0), (1.045, R - 0.2), (1.0, R)))):
            k.grid(m, [[(x + px * q, y, pz * q) for px, pz in plan] for q, y in rows], True, 25)
        for sg in (-1, 1):
            # (Not where the road crosses it.)
            half = [(px, pz) for px, pz in plan if pz * sg > 0]
            k.poly(walk, *[(x + px, R + 0.32, pz) for px, pz in half], (x + half[-1][0], R + 0.32, sg * 6.55), (x + half[0][0], R + 0.32, sg * 6.55))
            k.box(trim, (21, 0.3, 0.3), (x, R + 0.04, sg * 6.6))
        k.poly(walk, *[(x + a, R, b) for a, b in oblong(-10.5, 10.5, -6.6, 6.6)])
        for sg in (-1, 1):
            # (Its wall stops where the walkways come on.)
            edge = [(x + px * 0.97, sg * abs(pz) * 0.985) for px, pz in plan[:11]]
            k.grid(trim, [[(px + a, R + 0.3 + b, pz + sg * a) for px, pz in edge] for a, b in ((0.0, 0), (0.0, 1.25), (-0.0, 1.25))], angle=40)
            k.pipe(trim, [(px, R + 1.6, pz) for px, pz in edge], 0.24, 5)
            for q in (-1, 1):
                k.grid(trim, [[(x + q * 10.2, R + 0.3 + b, sg * z) for z in (9.6, 18.8)] for b in (0, 1.25)], angle=20)
                k.box(trim, (0.45, 0.24, 9.4), (x + q * 10.2, R + 1.5, sg * 14.2))
            # The engine drivers' cabins, one at each end of the pier.
            k.box(stone, (4.4, 3.2, 3.6), (x, R + 0.3, sg * 15.4))
            for ax, az in SIDES:
                G = facing(x + ax * 2.2, sg * 15.4 + az * 1.8, ax, az)
                k.box(pane, (2.0, 1.4, 0.1), (0, R + 1.5, 0.03), G)
            k.box(trim, (4.9, 0.35, 4.1), (x, R + 3.4, sg * 15.4))
            slated(k, slate, x - 2.4, x + 2.4, sg * 15.4 - 2.0, sg * 15.4 + 2.0, R + 3.7, R + 5.4, 1.6)
        # The tower.
        body(x, HX, HZ, (7.2, R + 5.4, 0.56, 21.4), 47.0, (21.0, 31.2, 40.6), 1.95, 62.0)
        for f in (-1, 1):
            F = facing(x + f * HX, 0, f, 0)
            out = f == e
            bracket(F, 4.4, 21.9)
            lancet(F, 0, 24.6, 30.0, 0.85, 3)
            for s in (-5.5, 5.5):
                lancet(F, s, 24.4, 28.6, 0.5, 1)
                lancet(F, s, 34.2, 38.2, 0.5, 1)
            lancet(F, 0, 34.0, 39.2, 0.8, 3)
            if out:
                bracket(F, 3.2, 32.0, 1.2)
            for s in (-5.2, -2.6, 0, 2.6, 5.2) if out else (0,):
                lancet(F, s, 42.8, 45.8, 0.55, 1)
            # The crest: battlements, and a tall gabled dormer over the middle.
            k.cornice(trim, F, -HZ, HZ, [(0, 46.2), (0.7, 46.8), (0.7, 47.5), (0, 47.6)], False)
            rail(k, trim, F, -HZ + 1.8, HZ - 1.8, 47.4, 1.5, 0.3, 0.9)
            k.box(stone, (6.0, 5.0, 2.6), (0, 47.0, -1.1), F)
            lancet(facing(x + f * (HX + 0.2), 0, f, 0), 0, 48.4, 51.6, 0.6, 2)
            k.add(stone, [F(-3.0, 52, 0.2), F(3.0, 52, 0.2), F(0, 57.6, 0.2), F(-3.0, 52, -4.2), F(3.0, 52, -4.2), F(0, 57.6, -4.2)], [(0, 1, 2)], 20)
            k.add(slate, [F(-3.3, 51.8, 0.1), F(3.3, 51.8, 0.1), F(0, 57.8, 0.1), F(-3.3, 51.8, -4.6), F(3.3, 51.8, -4.6), F(0, 57.8, -4.6)], [(0, 2, 5, 3), (1, 4, 5, 2)], 20)
            for q in (-1, 1):
                k.pipe(trim, [F(q * 3.3, 51.8, 0.3), F(0, 58.0, 0.3)], 0.22, 4)
                spike(k, trim, F, q * 3.1, 51.6, 0.2, 0.7, 4.2)
            k.pipe(gold, [F(0, 57.8, 0.3), F(0, 59.8, 0.3)], [0.16, 0.04], 5)
            G = facing(x, f * HZ, 0, f)
            for y0, y1, n in ((24.6, 29.4, 2), (34.2, 38.6, 2), (42.6, 45.6, 2)):
                lancet(G, 0, y0, y1, 0.62, n)
            lancet(G, 0, R + 3.0, R + 7.6, 0.6, 2)
            k.cornice(trim, G, -HX, HX, [(0, 46.2), (0.7, 46.8), (0.7, 47.5), (0, 47.6)], False)
            k.box(stone, (4.2, 3.6, 2.4), (0, 47.0, -1.0), G)
            lancet(facing(x, f * (HZ + 0.2), 0, f), 0, 48.0, 50.2, 0.5, 2)
            k.add(stone, [G(-2.1, 50.6, 0.2), G(2.1, 50.6, 0.2), G(0, 54.6, 0.2)], [(0, 1, 2)], 20)
            k.add(slate, [G(-2.4, 50.4, 0.1), G(2.4, 50.4, 0.1), G(0, 54.8, 0.1), G(-2.4, 50.4, -4.0), G(2.4, 50.4, -4.0), G(0, 54.8, -4.0)], [(0, 2, 5, 3), (1, 4, 5, 2)], 20)
            k.pipe(gold, [G(0, 54.6, 0.2), G(0, 56.4, 0.2)], [0.13, 0.04], 5)
        # Its roof: steep, four-sided, ending in a gilded crest and a lantern.
        lo, hi = ((HX - 0.4, HZ - 0.8, 47.2), (0.9, 2.6, 61.0))
        k.grid(slate, [[(x + a * w, y, b * l) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for w, l, y in (lo, hi)], True, 20)
        k.box(trim, (2.2, 0.5, 5.6), (x, 60.8, 0))
        for i in range(9):
            for q in (-1, 1):
                k.box(gold, (0.1, 1.1, 0.24), (x + q * 0.95, 61.3, -2.4 + i * 0.6))
        k.turned(slate, [(0.75, 61.2), (0.75, 63.0), (0.95, 63.1), (0.1, 66.2)], 8, (x, 0, 0), angle=20)
        k.pipe(gold, [(x, 66.0, 0), (x, 68.4, 0)], [0.14, 0.04], 5)
        k.ball(gold, 0.34, (x, 66.4, 0), segs=8, rings=6)

    # The walkways high between the towers: two lattice boxes of steel and glass.
    X = C - HX
    for z in (-6.6, 6.6):
        for y, h, m in ((41.4, 0.7, blue), (45.9, 0.6, blue)):
            k.box(m, (2 * X, h, 3.9), (0, y, z))
        k.box(pale, (2 * X, 0.2, 4.4), (0, 46.5, z))
        for q in (-1, 1):
            F = facing(0, z + q * 1.86, 0, q)
            k.poly(pane, F(-X, 42.1, -0.2), F(X, 42.1, -0.2), F(X, 45.9, -0.2), F(-X, 45.9, -0.2))
            n = 20
            for i in range(n + 1):
                k.box(white, (0.24, 3.8, 0.3), (mix(-X, X, i / n), 42.1, 0), F)
            for i in range(n):
                a, b = mix(-X, X, i / n), mix(-X, X, (i + 1) / n)
                for u, v in ((42.1, 45.9), (45.9, 42.1)):
                    k.pipe(pale, [F(a, u, 0.02), F(b, v, 0.02)], 0.13, 4, caps=False)
            # The great tie that joins the chains, over the roof of each.
            if q == (1 if z > 0 else -1):
                k.box(blue, (2 * X, 0.7, 0.55), (0, 46.6, 0.3), F)
        k.box(gold, (3.2, 2.0, 0.3), (0, 43.0, z + (2.0 if z > 0 else -2.0)))
        k.box(red, (2.4, 1.4, 0.36), (0, 43.3, z + (2.0 if z > 0 else -2.0)))

    def parapet(x0, x1, z, y=R + 0.3, bay=1.9):
        """The bridge's own railing: blue panels with white tracery and red bosses, between posts."""
        F = facing((x0 + x1) / 2, z, 0, 1)
        h = (x1 - x0) / 2
        k.box(blue, (2 * h, 0.2, 0.34), (0, y, 0), F)
        k.box(blue, (2 * h, 0.16, 0.4), (0, y + 1.16, 0), F)
        n = max(1, round(2 * h / bay))
        g = 2 * h / n
        for q in (-0.04, 0.04):
            k.poly(pale, F(-h, y + 0.2, q), F(h, y + 0.2, q), F(h, y + 1.16, q), F(-h, y + 1.16, q))
        for i in range(n + 1):
            k.box(blue, (0.22, 1.5, 0.3), (-h + i * g, y, 0), F)
        for i in range(n):
            c = -h + (i + 0.5) * g
            for u, v in ((0.24, 1.12), (1.12, 0.24)):
                k.pipe(white, [F(c - g * 0.42, y + u, 0), F(c + g * 0.42, y + v, 0)], 0.075, 4, caps=False)
            k.box(red, (0.24, 0.24, 0.24), (c, y + 0.56, 0), F)

    def fascia(x0, x1, z, sg, y0, y1, bay=5.6):
        """The girder under the edge of a deck, in panels."""
        F = facing((x0 + x1) / 2, z, 0, sg)
        h = (x1 - x0) / 2
        k.box(blue, (2 * h, y1 - y0, 0.4), (0, y0, -0.2), F)
        for y in (y0, y1 - 0.28):
            k.box(pale, (2 * h, 0.28, 0.3), (0, y, 0.1), F)
        n = max(1, round(2 * h / bay))
        for i in range(n + 1):
            k.box(pale, (0.3, y1 - y0, 0.24), (-h + i * 2 * h / n, y0, 0.08), F)

    # The bascules, which lift: a footway each side of the road, and girders deep at the piers, slight at the middle.
    a = C - 10.5
    under = lambda x: R - 0.9 - 4.3 * (abs(x) / a) ** 2.2  # noqa: E731
    xs = [mix(-a, a, i / 24) for i in range(25)]
    k.box(blue, (2 * a, 0.35, 15.6), (0, R - 0.35, 0))
    for z in (-7.6, -2.6, 2.6, 7.6):
        for d in (-0.22, 0.22):
            k.grid(blue, [[(x, R - 0.3, z + d) for x in xs], [(x, under(x), z + d) for x in xs]], angle=20)
        k.grid(pale, [[(x, under(x) - 0.02, z + d) for x in xs] for d in (-0.4, 0.4)], angle=40)
        if abs(z) > 5:
            for i in range(1, 24):
                x = xs[i]
                k.box(pale, (0.22, R - 0.3 - under(x), 0.2), (x, under(x), z + math.copysign(0.3, z)))
    for sg in (-1, 1):
        k.box(walk, (2 * a, 0.3, 1.25), (0, R, sg * 7.14))
        parapet(-a, a, sg * 7.75)
    k.box(granite, (0.5, 0.5, 15.0), (0, R - 0.42, 0))

    # The side spans: deck, footways, the chains and what hangs from them.
    x0, x1 = C + 10.5, 134.0
    for e in (-1, 1):
        lo, hi = sorted((e * x0, e * x1))
        k.box(blue, (x1 - x0, 0.45, 18.4), ((lo + hi) / 2, R - 0.45, 0))
        for i in range(15):
            k.box(blue, (0.5, 0.9, 18.0), (e * mix(x0 + 2, x1 - 2, i / 14), R - 1.3, 0))
        for sg in (-1, 1):
            k.box(walk, (x1 - x0, 0.3, 2.5), ((lo + hi) / 2, R, sg * 7.76))
            fascia(lo, hi, sg * 9.2, sg, R - 1.7, R + 0.3)
            parapet(lo, hi, sg * 9.0, bay=2.8)
            z = sg * 9.2
            # A chain: two booms, meeting where it's pinned, and N-shaped bracing between them.
            low = 105.0

            def link(xa, ya, xb, yb, sag, deep, n):
                top, bot = [], []
                for i in range(n + 1):
                    t = i / n
                    y = mix(ya, yb, t) - sag * 4 * t * (1 - t)
                    top.append((e * mix(xa, xb, t), y + deep * 0.36 * math.sin(math.pi * t), z))
                    bot.append((e * mix(xa, xb, t), y - deep * 0.64 * math.sin(math.pi * t), z))
                for row in (top, bot):
                    for d in (-0.32, 0.32):
                        k.pipe(blue, [(p[0], p[1], p[2] + d) for p in row], 0.3, 4)
                    k.grid(pale, [[(p[0], p[1] + 0.3, p[2] + d) for p in row] for d in (-0.45, 0.45)], angle=40)
                for i in range(1, n):
                    k.pipe(white, [top[i], bot[i]], 0.17, 4, caps=False)
                for i in range(1, n - 1):
                    k.pipe(white, [top[i], bot[i + 1]] if i % 2 else [bot[i], top[i + 1]], 0.13, 4, caps=False)
                for i in range(1, n):
                    x, y, _ = bot[i]
                    if y > R + 1.8:
                        k.pipe(white, [(x, y, z), (x, R + 0.2, z)], 0.1, 5, caps=False)
                return top, bot
            link(C + HX + 0.6, 41.6, low, R + 3.0, 5.4, 5.6, 14)
            link(low, R + 3.0, x1 + 0.6, 22.0, 1.0, 2.6, 6)
            for xx, y in ((C + HX + 0.6, 41.6), (low, R + 3.0), (x1 + 0.4, 22.0)):
                k.pipe(blue, [(e * xx, y, z - 0.7), (e * xx, y, z + 0.7)], 0.95, 12)
            k.box(blue, (0.5, 2.8, 0.7), (e * low, R + 0.2, z))
        # The gatehouse where it comes ashore, on its own block of stone.
        gx = e * 138.2
        k.box(granite, (9.0, R + 3 - 0.45, 25), (gx, -3, 0))
        k.box(trim, (9.4, 0.7, 25.4), (gx, R - 0.75, 0))
        body(gx, 4.0, HZ, (7.3, R + 3.6, 0.5, 18.2), 22.0, (17.6,), 1.7, 31.0)
        for f in (-1, 1):
            F = facing(gx + f * 4.0, 0, f, 0)
            for s in (-4.4, 0, 4.4):
                lancet(F, s, 19.4, 21.2, 0.5, 1 if s else 2)
            k.cornice(trim, F, -HZ, HZ, [(0, 21.6), (0.6, 22.0), (0.6, 22.6), (0, 22.7)], False)
            rail(k, trim, F, -HZ + 1.6, HZ - 1.6, 22.6, 1.2, 0.3, 0.9)
            G = facing(gx, f * HZ, 0, f)
            lancet(G, 0, R + 3.0, R + 6.4, 0.55, 2)
            lancet(G, 0, 19.2, 21.0, 0.45, 2)
            k.cornice(trim, G, -4, 4, [(0, 21.6), (0.6, 22.0), (0.6, 22.6), (0, 22.7)], False)
            k.box(walk, (8.6, 0.34, 3.0), (gx, R - 0.02, f * 11.2))
            k.box(trim, (9.0, 1.3, 0.4), (gx, R, f * 12.5))
        slated(k, slate, gx - 3.8, gx + 3.8, -HZ + 0.6, HZ - 0.6, 22.6, 30.0, 4.4, "z")
        k.box(gold, (0.12, 0.8, 7.2), (gx, 30.0, 0))
        for q in (-3.7, 3.7):
            k.pipe(gold, [(gx, 29.8, q), (gx, 32.0, q)], [0.12, 0.04], 5)
    k.bent(start, lambda x, y, z: (x, y + 0.5, z))
    return k.node("tower-bridge", 6.0, 0.5, 8, broad=True)


# --------------------------------------------------------------------------- the London Eye

def london_eye():
    # The wheel stands in the plane of x, over the river (-z); its legs lean out from the bank to hold it.
    k = Kit()
    white, cable = mat("le_white", 0xEFF2F3, 0.4, 0.15), mat("le_cable", 0xC9D1D5, 0.5, 0.4)
    pod, floor = glass(0x7FA3B5), mat("le_floor", 0x4A5259, 0.8)
    deck, grey = mat("le_deck", 0x9A9C98, 0.95), mat("le_steel", 0x8D979D, 0.55, 0.3)
    canopy = glass(0xA9C6D2)
    cx, cy, cz, R, n = 3.0, 72.0, -11.0, 57.0, 64

    def at(i, r, d, m=n):
        a = TAU * i / m
        return (cx + math.sin(a) * r, cy + math.cos(a) * r, cz + d)
    # The rim: two tubes outside and one within, laced together.
    for r, d, t in ((R, -2.4, 0.42), (R, 2.4, 0.42), (R - 4.6, 0, 0.5)):
        k.grid(white, [[tuple(Vec(at(i, r + math.cos(TAU * j / 6) * t, d + math.sin(TAU * j / 6) * t, 96))) for j in range(6)] for i in range(97)], True, 60)
    for i in range(n):
        k.pipe(white, [at(i, R, -2.4), at(i, R, 2.4)], 0.2, 4, caps=False)
        for d in (-2.4, 2.4):
            k.pipe(white, [at(i, R, d), at(i + 0.5, R - 4.6, 0), at(i + 1, R, d)], 0.17, 4, caps=False)
        # Its spokes: cables from the inner tube to either end of the hub.
        k.pipe(cable, [at(i, R - 4.6, 0), at(i, 1.8, 4.2 if i % 2 else -4.2)], 0.09, 3, caps=False)
    # The thirty-two capsules, each an egg of glass turning in two white rings.
    for i in range(32):
        o = at(i + 0.5, R + 3.1, 0, 32)
        rows = []
        for d, r in ((-4.0, 0.25), (-3.6, 1.05), (-2.6, 1.72), (-1.2, 2.02), (1.2, 2.02), (2.6, 1.72), (3.6, 1.05), (4.0, 0.25)):
            rows.append([(o[0] + math.cos(TAU * j / 12) * r, o[1] + math.sin(TAU * j / 12) * r, o[2] + d) for j in range(12)])
        k.grid(pod, rows, True, 60)
        k.box(floor, (3.0, 0.5, 5.6), (o[0], o[1] - 1.75, o[2]))
        for d in (-1.5, 1.5):
            k.grid(white, [[(o[0] + math.cos(TAU * j / 12) * r, o[1] + math.sin(TAU * j / 12) * r, o[2] + d + e) for j in range(12)] for r, e in ((2.04, -0.16), (2.28, -0.16), (2.28, 0.16), (2.04, 0.16))], True, 40)
            k.pipe(white, [at(i + 0.5, R + 1.0, d, 32), at(i + 0.5, R - 0.2, d * 1.5, 32)], 0.24, 4, caps=False)
    # The hub on its spindle, held from one side only.
    hub = lambda d, r, m=20: [(cx + math.cos(TAU * j / m) * r, cy + math.sin(TAU * j / m) * r, cz + d) for j in range(m)]  # noqa: E731
    k.grid(white, [hub(d, r) for d, r in ((-5.0, 0.2), (-5.0, 2.3), (-3.9, 2.3), (-3.7, 1.6), (3.7, 1.6), (3.9, 2.3), (5.0, 2.3), (5.2, 1.5), (13.0, 1.5), (13.4, 0.2))], True, 30)
    for e in (-1, 1):
        foot, top = Vec((cx + 1.5 + e * 13.5, 0.4, 28.5)), Vec((cx + e * 1.2, cy - 0.4, cz + 9.6))
        pts = [tuple(foot.lerp(top, t)) for t in (0, 0.08, 0.3, 0.55, 0.8, 1)]
        k.pipe(white, pts, [0.5, 1.0, 1.75, 1.85, 1.45, 0.95], 14)
        k.box(deck, (4.4, 1.4, 5.0), (foot.x, 0, foot.z))
        # The stays, back to the ground behind.
        for q in (0, 2.2):
            k.pipe(cable, [tuple(top), (cx + 1.5 + e * (7.0 + q), 1.2, 56.0)], 0.16, 4, caps=False)
        k.box(deck, (4.4, 2.2, 6.0), (cx + 1.5 + e * 8.0, 0, 56.5))
    k.pipe(white, [tuple(Vec((cx + 1.5 - 13.5, 0.4, 28.5)).lerp(Vec((cx - 1.2, cy - 0.4, cz + 9.6)), 0.3)), tuple(Vec((cx + 1.5 + 13.5, 0.4, 28.5)).lerp(Vec((cx + 1.2, cy - 0.4, cz + 9.6)), 0.3))], 0.7, 8)
    # The landing it's boarded from, stepped out over the river, with glass canopies.
    k.box(deck, (62, 1.1, 14), (2, 4.2, -3))
    k.box(deck, (30, 0.8, 9), (3, 5.0, -10.5))
    for x in range(-26, 33, 7):
        for z in (-8, 1):
            k.turned(grey, [(0.55, -3), (0.55, 4.4)], 8, (x, 0, z))
    rail(k, grey, facing(2, -10, 0, -1), -31, -13, 5.3, 1.1, 0, 1.6)
    rail(k, grey, facing(2, -10, 0, -1), 16, 31, 5.3, 1.1, 0, 1.6)
    for e in (-1, 1):
        for z in (-15, -6):
            x = 2.5 + e * 24
            k.poly(canopy, (x - 6, 9.0, z - 2.4), (x + 6, 9.0, z - 2.4), (x + 6, 13.6, z + 2.4), (x - 6, 13.6, z + 2.4))
            for a in (-6, 0, 6):
                k.pipe(white, [(x + a, 5.2, z), (x + a, 11.2, z)], 0.14, 5)
                k.pipe(white, [(x + a, 9.0, z - 2.4), (x + a, 13.6, z + 2.4)], 0.13, 4)
        # The guard rails and the drive's towers either side of the lowest capsule.
        k.box(grey, (3.2, 9.4, 3.0), (3 + e * 15.5, 4.8, -11))
        k.box(white, (3.6, 0.5, 3.4), (3 + e * 15.5, 14.2, -11))
    return k.node("london-eye", 5.0, 0.6, 8, broad=True)


BUILD = {f.__name__.replace("_", "-"): f for f in (big_ben, parliament, st_pauls, buckingham_palace, victoria_memorial, westminster_abbey,
                                                            gherkin, shard, walkie_talkie, cheesegrater, bt_tower, nelsons_column, national_gallery, st_martins,
                                                            albert_hall, battersea, white_tower, marble_arch, royal_exchange, tower_bridge, london_eye)}

if __name__ == "__main__":
    sys.modules["london"] = sys.modules["__main__"]
    from london_more import MORE
    BUILD.update(MORE)
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

"""Manila's landmarks for City Drive, modelled on their mapped footprints and heights and on photographs looked at for reference only.
OUT_DIR [id ...] (all of them without an id). Metres, y up; x runs along each one's heading in icon-places-southeast.js, z to its right.
Every sign left off, and nobody's face: the statues are plain figures."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import glass, oblong  # noqa: E402
from india import solid  # noqa: E402
from shanghai import metal, stone  # noqa: E402
from southeast import arches, belfry, build, colonial, gate, moved, octagon, pediment, person, pilasters, sides_of, tiled  # noqa: E402


def cross(k, m, at, h, face="z"):
    x, y, z = at
    k.pipe(m, [(x, y, z), (x, y + h, z)], h * 0.06, 4)
    a = h * 0.3
    k.pipe(m, [(x, y + h * 0.68, z - a), (x, y + h * 0.68, z + a)] if face == "z" else [(x - a, y + h * 0.68, z), (x + a, y + h * 0.68, z)], h * 0.055, 4)


def rows_of(k, wall, trim, pane, pts, H, floors, bay, wide=0.4, tall=0.62, cornice=0.9, plinth=1.0, skip=(), bars=2):
    """A block on a plan: plain walls, a window in every bay of every floor, plinth and cornice, a flat roof."""
    for i, (F, h) in enumerate(sides_of(pts)):
        k.poly(wall, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
        k.box(trim, (2 * h + cornice, 0.8, cornice), (0, H - 0.8, cornice / 2 - 0.1), F)
        k.box(trim, (2 * h + 0.3, plinth, 0.4), (0, 0, 0.1), F)
        if i not in skip and h > bay * 0.45:
            colonial(k, wall, trim, None, pane, F, h, floors, max(1, round(2 * h / bay)), tall=tall, wide=wide, bars=bars)
    k.poly(trim, *[(x, H - 0.1, z) for x, z in pts])


def steps(k, m, F, wide, y, n, d0=0.0, run=0.45):
    for i in range(n):
        k.box(m, (wide, y - i * y / n, run), (0, 0, d0 + (i + 0.5) * run), F)


def rizal():
    # 1913: an obelisk of tan granite over the hero's tomb, his figure in bronze before it, groups sitting round. +x is the front.
    k = Kit()
    granite, pale, bronze, pave = stone("riz_granite", 0xB9A98C, 0.75), stone("riz_pale", 0xCDBE9F, 0.75), metal("riz_bronze", 0x3F3A2E, 0.5, 0.55), stone("riz_pave", 0xB5ABA0, 0.85)
    red = stone("riz_red", 0x8F6656, 0.8)
    k.box(pave, (34, 0.45, 34), (0, 0, 0))
    k.box(red, (15, 0.35, 15), (0, 0.45, 0))
    k.box(red, (12.4, 0.35, 12.4), (0, 0.8, 0))
    y, w = 1.15, 7.8
    for i in range(6):
        h = (0.5, 0.9, 0.9, 0.9, 0.85, 0.5)[i]
        k.box(granite if i % 2 else pale, (w, h - 0.05, w), (0, y, 0), taper=0.93)
        k.box(granite, (w * 0.9, 0.08, w * 0.9), (0, y + h - 0.08, 0))
        y += h
        w *= 0.915
    k.box(pale, (w * 1.08, 0.35, w * 1.08), (0, y, 0))
    y += 0.35
    k.box(pale, (1.75, 8.6, 1.75), (-0.5, y, 0), taper=0.72)
    k.turned(pale, [(0.88, 0), (0.7, 0.35), (0.02, 0.75)], 4, (-0.5, y + 8.6, 0), turn=TAU / 8, angle=10)
    for i in range(3):
        k.ball(metal("riz_star", 0xC9A548, 0.35, 0.7), 0.13, (0.2, y + 7.2 + (i % 2) * 0.45, (i - 1) * 0.35), (0.4, 1, 1), 6, 4)
    person(k, bronze, (0.85, y, 0), 3.0, 0, (0.14, -0.2, -0.06), (0.05, -0.33, 0.02), 0.1)
    k.box(bronze, (0.2, 1.6, 1.0), (0.62, y + 0.9, 0))
    for a, q in ((math.pi / 2, 1.0), (-math.pi / 2, 1.0), (math.pi, 1.0)):
        c = (math.cos(a) * 1.35 - 0.3, y, math.sin(a) * 1.35)
        k.box(bronze, (0.9, 0.7, 0.9), c)
        person(k, bronze, (c[0], y - 0.1, c[2]), 2.1, a + 0.4, (0.2, -0.05, 0.02), (0.1, -0.2, 0.1), 0.25, True)
        person(k, bronze, (c[0] + math.cos(a + 1.4) * 0.6, y - 0.4, c[2] + math.sin(a + 1.4) * 0.6), 1.7, a - 0.5, (0.18, 0.05, 0), None, 0.1, True)
    # The balustrade round the terrace, open in front, and pots.
    for ax, az in SIDES:
        F = facing(ax * 16.4, az * 16.4, ax, az)
        for s0, s1 in (((-16.4, -5), (5, 16.4)) if ax > 0 else ((-16.4, 16.4),)):
            m = (s0 + s1) / 2
            k.box(pale, (s1 - s0, 0.25, 0.6), (m, 0.45, 0), F)
            k.box(pale, (s1 - s0, 0.22, 0.6), (m, 1.35, 0), F)
            n = round((s1 - s0) / 0.7)
            for i in range(n):
                k.box(pale, (0.2, 0.7, 0.2), (mix(s0, s1, (i + 0.5) / n), 0.68, 0), F)
            for s in (s0, s1):
                k.box(granite, (1.1, 1.7, 1.1), (s, 0.2, 0), F)
    steps(k, pave, facing(17, 0, 1, 0), 10, 0.45, 3)
    # The great flag before it.
    white = metal("riz_pole", 0xDADDDD, 0.4, 0.3)
    k.turned(pale, [(3.2, 0), (3.2, 0.5), (1.6, 0.7), (0.9, 2.2), (0.1, 2.3)], 20, (36, 0, 0))
    k.pipe(white, [(36, 2, 0), (36, 24, 0), (36, 46, 0)], [0.42, 0.32, 0.16], 10)
    k.ball(metal("riz_star", 0xC9A548, 0.35, 0.7), 0.35, (36, 46.3, 0))
    f = lambda u, v: (36 + 0.25 + u * 9.5, 40.2 + v * 4.9 - u * 0.9, math.sin(u * 7) * 0.45 * u)  # noqa: E731
    for m, v0, v1 in ((mat("riz_flag_red", 0xB8202E, 0.8), 0, 0.5), (mat("riz_flag_blue", 0x1F3F94, 0.8), 0.5, 1)):
        for o in (0.0, 0.03):
            k.grid(m, [[(lambda p: (p[0], p[1], p[2] + o))(f(u / 12, v)) for u in range(13)] for v in ((v0, v1) if o else (v1, v0))], angle=60)
    for s in (-0.06, 0.09):
        k.poly(mat("riz_flag_white", 0xF1F1EE, 0.8), *[(p[0], p[1], p[2] + s) for p in (f(0, 0), f(0, 1), f(0.44, 0.5))][::1 if s > 0 else -1])
    return k.node("rizal-monument", 2.5, 0.5, 8)


def santiago():
    # 1593, put up again 1980s: Fort Santiago's gate: carved tuff, round arch, coat of arms, Saint James in dark wood above, scrolls and points, between long walls. +x is the way out.
    k = Kit()
    tuff, dark, trim, wood = stone("fs_tuff", 0x8B8478, 0.95), stone("fs_wall", 0x6E695F, 0.95), stone("fs_trim", 0xA3988A, 0.9), stone("fs_wood", 0x5E3B2A, 0.7)
    for s in (-1, 1):
        k.box(dark, (5, 6.2, 40), (-2.8, 0, s * 26), taper=0.93)
        k.box(tuff, (5.2, 0.5, 40.4), (-2.8, 4.9, s * 26))
        F = facing(-0.5, s * 26, 1, 0)
        for i in range(13):
            k.box(dark, (2.0, 0.9, 1.0), (mix(-19, 19, i / 12), 6.1, -0.6), F)
    F = facing(0, 0, 1, 0)
    k.box(tuff, (12.4, 0.6, 5), (0, 0, -2.4), F)
    for b in (-1, 1):
        G = F if b > 0 else facing(-5, 0, -1, 0)
        arches(k, tuff, G, -6, 6, 0, 6.4, 1, 0.3, 0.5, 5 if b > 0 else 0.2, (0.6, 0.25), None, trim)
        k.poly(tuff, G(-6, 6.4), G(6, 6.4), G(6, 8.0), G(-6, 8.0))
    for s in (-1, 1):
        k.poly(tuff, *[(x, y, s * 6) for x, y in ((0, 0), (-5, 0), (-5, 8), (0, 8))])
    k.poly(tuff, (0, 8, -6), (-5, 8, -6), (-5, 8, 6), (0, 8, 6))
    pilasters(k, trim, F, (-5.2, -3.6, 3.6, 5.2), 0.6, 6.2, 0.8, 0.45)
    k.box(trim, (12.8, 0.7, 1.4), (0, 6.2, 0.3), F)
    k.box(trim, (12.2, 0.4, 0.9), (0, 7.8, 0.2), F)
    k.box(trim, (2.4, 1.6, 0.35), (0, 5.0, 0.3), F)
    k.turned(trim, [(0.5, 0), (0.9, 0.5), (0.9, 1.2), (0.6, 1.5)], 10, F(0, 5.1, 0.3), scale=(0.35, 1))
    # Upper stage: the relief in its frame, columns, a broken pediment.
    k.box(tuff, (7.2, 5.6, 2.2), (0, 8.0, -1.1), F)
    k.box(wood, (4.4, 4.0, 0.2), (0, 8.7, 0.06), F)
    person(k, wood, F(0.3, 9.9, 0.25), 2.0, 0.2, (0.1, 0.25, 0.2), (0.2, -0.1, 0.1), 0.3)
    k.ball(wood, 0.8, F(0, 9.8, 0.2), (0.5, 0.7, 1.6), 10, 6)
    for q in (-1.2, -0.8, 0.9, 1.3):
        k.pipe(wood, [F(q * 0.8, 9.6, 0.25), F(q * 1.2, 8.9, 0.25)], 0.12, 5)
    pilasters(k, trim, F, (-3.0, 3.0), 8.2, 13.2, 0.7, 0.45)
    k.box(trim, (8.2, 0.6, 2.8), (0, 13.2, -0.9), F)
    k.box(tuff, (3.2, 1.6, 1.4), (0, 13.8, -0.9), F, taper=0.8)
    for s in (-1, 1):
        k.pipe(trim, [F(s * 5.4, 8.5, -0.4), F(s * 4.6, 9.4, -0.4), F(s * 3.7, 11.2, -0.4)], [0.45, 0.4, 0.3], 7)
        k.turned(trim, [(0.5, 0), (0.5, 0.5), (0.62, 0.6), (0.3, 0.8), (0.4, 1.3), (0.03, 2.8)], 4, F(s * 5.6, 8.0, -0.4), turn=TAU / 8, angle=15)
        k.turned(trim, [(0.4, 0), (0.45, 0.4), (0.2, 0.7), (0.32, 1.1), (0.03, 2.0)], 6, F(s * 3.6, 13.8, -0.8), angle=20)
    # The bridge over the moat.
    k.box(tuff, (15, 0.5, 6), (7.6, 0, 0))
    for s in (-1, 1):
        k.box(trim, (15, 0.9, 0.5), (7.6, 0.5, s * 3))
    return k.node("fort-santiago-gate", 2.5, 0.45, 8)


def cathedral():
    # 1958, the eighth on the spot: tan-grey stone, three deep doorways, saints between them, a gable with a rose, a square bell tower with an eight-sided top,
    # a green copper dome over the crossing. -x is the front, the axis at z = 4.
    k = Kit()
    m, trim, dark, tile, copper, pane = stone("mc_stone", 0x9E9486, 0.9), stone("mc_trim", 0xB5AB9B, 0.85), stone("mc_dark", 0x2E2A27), stone("mc_tile", 0x8E9A6B, 0.85), metal("mc_copper", 0x86BDA9, 0.6, 0.15), mat("mc_glass", 0x44566B, 0.3, 0.1)
    white = stone("mc_white", 0xEAE7E0, 0.7)
    c = 4
    # Nave, aisles, transept, apse.
    for s in (-1, 1):
        F = facing(-9, c + s * 9, 0, s)
        arches(k, m, F, -27, 31, 13, 20, 8, 0.4, 0.5, 0.5, (0.35, 0.12), pane, trim, 1, 1.6)
        A = facing(-9, c + s * 16.5, 0, s)
        arches(k, m, A, -27, 31, 0, 11.6, 8, 0.3, 0.6, 0.6, (0.3, 0.12), pane, trim, 1, 4)
        k.box(trim, (58, 0.7, 0.8), (2, 11.2, 0.2), A)
        k.box(trim, (58, 0.7, 0.8), (2, 19.6, 0.2), F)
        for i in range(9):
            k.box(trim, (1.1, 11.4, 1.0), (mix(-27, 31, i / 8), 0, 0.3), A)
        k.poly(tile, (-36, 11.8, c + s * 17), (22, 11.8, c + s * 17), (22, 13.6, c + s * 9), (-36, 13.6, c + s * 9))
        k.poly(tile, (-36, 20.2, c + s * 9.6), (41, 20.2, c + s * 9.6), (41, 24.6, c), (-36, 24.6, c))
        T = facing(20, c + s * 27, 0, s)
        k.poly(m, T(-8, 0), T(8, 0), T(8, 20), T(-8, 20))
        k.poly(m, T(-8, 20), T(8, 20), T(0, 24.6))
        arches(k, m, moved(T, 0.3), -6, 6, 2, 15, 3, 0.5, 0.7, 0.3, (0.3, 0.12), pane, trim, 1, 2)
        for x in (12, 28):
            k.poly(m, *[(x, y, z) for y, z in ((0, c + s * 9), (0, c + s * 27), (20, c + s * 27), (20, c + s * 9))])
        for a in (-1, 1):
            k.poly(tile, (20 + a * 8.5, 20, c + s * 27.6), (20 + a * 8.5, 20, c), (20, 24.6, c), (20, 24.6, c + s * 27.6))
        k.poly(m, *[(x, y, c + s * 9) for x, y in ((28, 0), (41, 0), (41, 20), (28, 20))])
    E = facing(41, c, 1, 0)
    k.poly(m, E(-9, 0), E(9, 0), E(9, 20), E(0, 24.6), E(-9, 20))
    arches(k, m, moved(E, 0.3), -7, 7, 4, 16, 3, 0.45, 0.7, 0.3, (0.3, 0.12), pane, trim)
    # The front.
    F = facing(-38.5, c, -1, 0)
    for s in (-1, 1):
        k.box(m, (0.8, 17, 2.6), (s * 15.9, 0, -1.2), F)
    for q, w, sp in ((0, 6.0, 5.0), (-10.6, 4.6, 4.6), (10.6, 4.6, 4.6)):
        for j in range(4):
            r = w * (0.78 - j * 0.12)
            a, b = (-5.6, 5.6) if q == 0 else ((-16, -5.6) if q < 0 else (5.6, 16))
            k.arch(trim if j % 2 else m, moved(F, -j * 0.6), a, b, 0.9, 15, q, r, sp, None, 0.6, 10, None, dark if j == 3 else None)
        k.box(trim, (w * 0.8, 0.5, 0.3), (q, sp, -2.2), F)
        k.box(m, (w * 0.7, 2.0, 0.2), (q, sp + 0.4, -2.2), F)
    for q in (-15.4, -5.6, 5.6, 15.4):
        k.box(trim, (1.5, 6, 0.7), (q, 0.9, 0.2), F)
        k.box(trim, (1.8, 0.4, 1.2), (q, 6.7, 0.4), F)
        person(k, white, F(q, 7.1, 0.7), 3.2, math.pi, (0.12, -0.15, 0), (0.12, -0.05, 0.03), 0, True)
    k.box(m, (32.6, 1.6, 1.2), (0, 14.8, -0.4), F)
    for i in range(33):
        k.box(trim, (0.45, 0.8, 0.5), (mix(-15.8, 15.8, i / 32), 14.7, 0.3), F)
    k.box(trim, (33.6, 0.6, 1.8), (0, 15.6, 0), F)
    for i in range(41):
        if abs(mix(-16, 16, i / 40)) > 8.6:
            k.box(trim, (0.3, 0.9, 0.3), (mix(-16, 16, i / 40), 16.2, 0.4), F)
    for s in (-1, 1):
        k.box(trim, (7.8, 0.25, 0.5), (s * 12.4, 17.1, 0.4), F)
    # Gable with the rose.
    k.poly(m, F(-16, 16, -1.6), F(16, 16, -1.6), F(9, 20.4, -1.6), F(-9, 20.4, -1.6))
    k.box(m, (17.2, 7.4, 1.8), (0, 16.2, -0.9), F)
    R = lambda r, a, d: F(math.cos(a) * r, 19.5 + math.sin(a) * r, d)  # noqa: E731
    k.poly(pane, *[R(2.5, TAU * i / 24, 0.06) for i in range(24)])
    k.grid(trim, [[R(r, TAU * i / 24, d) for i in range(24)] for r, d in ((2.4, 0.05), (2.5, 0.4), (3.2, 0.4), (3.3, 0.02))], True, 25)
    for i in range(12):
        k.pipe(trim, [R(0.5, TAU * i / 12, 0.14), R(2.5, TAU * i / 12, 0.14)], 0.1, 4)
    k.box(trim, (18.4, 0.7, 2.2), (0, 23.4, -0.8), F)
    k.box(m, (9.4, 3.0, 1.4), (0, 24.1, -0.8), F)
    pediment(k, m, moved(F, 0), 4.9, 27.0, 1.6, 0.5)
    cross(k, trim, F(0, 28.6, -0.4), 3.4)
    for s in (-1, 1):
        person(k, white, F(s * 7.4, 24.1, -0.4), 2.8, math.pi, None, None, 0, True)
    steps(k, trim, moved(F, 0.4), 34, 0.9, 5)
    # The bell tower.
    x, z = -22, -16.5
    for ax, az in SIDES:
        G = facing(x + ax * 5, z + az * 5, ax, az)
        k.poly(m, G(-5, 0), G(5, 0), G(5, 36), G(-5, 36))
        for y in (8, 14, 20, 26):
            k.box(dark, (0.9, 2.2, 0.1), (0, y, 0.02), G)
            k.box(trim, (1.4, 0.3, 0.3), (0, y - 0.4, 0.1), G)
        for q in (-4.5, 4.5):
            k.box(trim, (1.1, 36, 0.3), (q, 0, 0.1), G)
        for y in (11.4, 30, 35.4):
            k.box(trim, (10.8, 0.7, 0.8), (0, y, 0.2), G)
        k.poly(white, *[G(math.cos(TAU * i / 16) * 1.4, 33 + math.sin(TAU * i / 16) * 1.4, 0.12) for i in range(16)])
        k.box(dark, (0.14, 1.1, 0.06), (0, 33, 0.16), G)
        k.box(dark, (0.8, 0.14, 0.06), (0.35, 32.95, 0.16), G)
    belfry(k, m, trim, dark, (x, z), 4.4, 36, (6.2, 4.6), 0.8, trim, 4.4)
    # The dome over the crossing.
    x = 17
    octagon(k, m, (x, c), 8.6, 20, 26, trim)
    for i in range(8):
        a = TAU * i / 8
        q = 7.8 * math.cos(math.pi / 8)
        arches(k, m, facing(x + math.cos(a) * q, c + math.sin(a) * q, math.cos(a), math.sin(a)), -2.98, 2.98, 26, 32.4, 2, 0.5, 0.6, 0.4, (0.2, 0.1), pane, trim, 1, 1)
    k.turned(trim, [(7.8, 32), (8.6, 32.4), (8.6, 33.0), (7.6, 33.2)], 8, (x, 0, c), turn=TAU / 16, angle=10)
    k.turned(copper, [(7.5 * math.cos(q) + 0.02, 33.2 + 9.4 * math.sin(q)) for q in [i / 9 * 1.42 for i in range(10)]], 24, (x, 0, c), angle=60)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(copper, [(x + math.cos(a) * 7.6 * math.cos(q), 33.2 + 9.5 * math.sin(q), c + math.sin(a) * 7.6 * math.cos(q)) for q in (0, 0.35, 0.7, 1.05, 1.4)], 0.16, 4)
    k.turned(copper, [(1.5, 42), (1.4, 44.6), (1.8, 44.8), (1.2, 46), (0.4, 47.2), (0.2, 49)], 10, (x, 0, c), angle=30)
    cross(k, trim, (x, 48.6, c), 3)
    return k.node("manila-cathedral", 4.0, 0.42, 8)


def agustin():
    # 1607, the oldest stone church in the country: a flat grey front of two storeys of paired columns and a gable, one bell tower left of the two. +z is the front.
    k = Kit()
    m, trim, dark, tile, door, brick = stone("sa_stone", 0x9C978B, 0.95), stone("sa_trim", 0xB1AB9E, 0.9), stone("sa_dark", 0x2E2A27), stone("bat_tile", 0xA55F43, 0.9), stone("sa_door", 0x5B3527, 0.7), stone("sa_brick", 0xA08274, 0.95)
    for s in (-1, 1):
        F = facing(s * 15, -2, s, 0)
        k.poly(m, F(-32, 0), F(32, 0), F(32, 14), F(-32, 14))
        for i in range(8):
            q = mix(-29, 29, i / 7)
            k.box(m, (1.8, 11, 2.0), (q, 0, 0.6), F, taper=0.75)
            k.box(dark, (1.4, 2.6, 0.1), (q + 4, 8, 0.02), F) if i < 7 else None
    k.poly(tile, (-15.6, 14, 30), (-15.6, 14, -34), (0, 20.4, -34), (0, 20.4, 30))
    k.poly(tile, (15.6, 14, 30), (15.6, 14, -34), (0, 20.4, -34), (0, 20.4, 30))
    k.poly(m, (-15, 0, -34), (15, 0, -34), (15, 14, -34), (0, 20.2, -34), (-15, 14, -34))
    k.turned(m, [(4.4, 14), (4.4, 18), (3.8, 20), (2, 21.4), (0.05, 22)], 16, (0, 0, -17), angle=40)
    F = facing(-2, 33.4, 0, 1)      # s runs toward -x
    k.box(m, (17, 15.4, 3.4), (0, 0, -1.7), F)
    k.box(m, (6.4, 13, 4), (11.4, 0, -2), F)
    k.box(brick, (6.6, 0.6, 4.2), (11.4, 13, -2), F)
    k.arch(trim, moved(F, 0.3), -3.4, 3.4, 0, 7.2, 0, 2.0, 3.6, None, 0.6, 10, (0.5, 0.25), door)
    k.box(trim, (17.6, 0.8, 1.2), (0, 7.2, 0.4), F)
    k.box(trim, (17.6, 0.8, 1.2), (0, 14.6, 0.4), F)
    for y0, y1 in ((0, 7.2), (8.0, 14.6)):
        for s in (-1, 1):
            for q in (3.9, 5.1, 7.0, 8.1):
                k.box(trim, (0.9, 1.0, 0.9), (s * q, y0, 0.5), F)
                k.column(trim, F, s * q, 0.5, y0 + 1.0, y1, 0.34, 8)
    k.box(dark, (2.0, 2.8, 0.2), (0, 9.2, 0.05), F)
    k.box(trim, (2.8, 0.4, 0.5), (0, 12.2, 0.2), F)
    for s in (-1, 1):
        for y in (3, 10):
            k.box(dark, (1.0, 1.8, 0.1), (s * 6.05, y, 0.06), F)
    k.poly(m, F(-8.6, 15.4, 0), F(8.6, 15.4, 0), F(0, 21.6, 0))
    k.poly(m, F(-8.6, 15.4, -3), F(8.6, 15.4, -3), F(0, 21.6, -3))
    pediment(k, trim, F, 8.6, 15.4, 6.2, 0.6)
    k.poly(dark, *[F(math.cos(TAU * i / 16) * 1.1, 17.6 + math.sin(TAU * i / 16) * 1.1, 0.45) for i in range(16)])
    for s in (-1, 1):
        k.poly(tile, F(s * 8.8, 15.4, 0.3), F(s * 8.8, 15.4, -3), F(0, 21.8, -3), F(0, 21.8, 0.3))
    cross(k, trim, F(0, 21.8, 0), 2.6, "x")
    # The bell tower at the right of the front.
    x, z, a = 10.2, 30, 3.6
    solid(k, dark, x - a + 0.7, x + a - 0.7, z - a + 0.7, z + a - 0.7, 0, 25)
    for ax, az in SIDES:
        G = facing(x + ax * a, z + az * a, ax, az)
        k.poly(m, G(-a, 0), G(a, 0), G(a, 14), G(-a, 14))
        for y0, h in ((14, 6), (20, 5.4)):
            arches(k, brick, G, -a, a, y0, y0 + h, 1, 0.34, 0.5, 0.6, (0.3, 0.15), None, trim, 1, 1.0)
            pilasters(k, trim, G, (-3.2, -1.9, 1.9, 3.2), y0, y0 + h - 0.4, 0.45, 0.25)
            k.box(trim, (2 * a + 0.9, 0.5, 0.8), (0, y0 + h - 0.5, 0.2), G)
        k.box(trim, (2 * a + 0.9, 0.6, 0.8), (0, 13.6, 0.2), G)
        k.box(dark, (1.0, 1.8, 0.1), (0, 9, 0.03), G)
    k.turned(m, [(3.4, 25.4), (3.3, 26.2), (2.6, 27.6), (1.4, 28.6), (0.4, 29), (0.3, 30)], 8, (x, 0, z), turn=TAU / 16, angle=30)
    # The lions by the door.
    for s in (-3.2, 3.2):
        c = F(s, 0, 2.6)
        k.box(trim, (1.0, 1.0, 1.4), c)
        k.ball(m, 0.5, (c[0], 1.6, c[2]), (0.8, 1.2, 1.0), 8, 6)
        k.ball(m, 0.38, (c[0], 2.3, c[2] + 0.2), segs=8, rings=6)
    return k.node("san-agustin-church", 3.0, 0.42, 8)


def quiapo():
    # 1933, made bigger 1984: cream walls, a baroque front with twisted columns between two bell towers, a dome behind. +x is the front.
    k = Kit()
    m, trim, dark, roof, domed, pane = stone("qp_cream", 0xEADFC0, 0.85), stone("qp_trim", 0xF4EDD8, 0.8), stone("sa_dark", 0x2E2A27), stone("qp_roof", 0xA8A396, 0.7), stone("qp_dome", 0xC9C2AD, 0.7), mat("qp_glass", 0x6B5A48, 0.4, 0.1)
    gold = mat("qp_gold", 0xC79A3A, 0.4, 0.6)
    for s in (-1, 1):
        F = facing(10, s * 16.8, 0, s)
        k.box(m, (8, 15, 6), (30, 0, s * 13.6))
        arches(k, m, F, -25, 25, 0, 15, 8, 0.6, 0.66, 0.7, None, pane, trim, 1, 2.4)
        k.box(trim, (50.6, 0.8, 1), (0, 14.4, 0.2), F)
        for i in range(9):
            k.box(trim, (0.9, 14.4, 0.8), (mix(-25, 25, i / 8), 0, 0.3), F)
        T = facing(-21, s * 17, 0, s)
        arches(k, m, T, -6.5, 6.5, 0, 17.8, 2, 0.5, 0.66, 0.7, None, pane, trim, 1, 2.4)
        k.poly(m, (-27.5, 0, s * 17), (-27.5, 0, s * 6), (-27.5, 17.8, s * 6), (-27.5, 17.8, s * 17))
        k.poly(roof, (-15, 15, s * 17.4), (35, 15, s * 17.4), (35, 20, 0), (-15, 20, 0))
    k.box(m, (12.6, 0.4, 34), (-21, 17.6, 0))
    k.box(m, (11, 14, 13), (-32.5, 0, 0))
    k.box(trim, (11.6, 0.7, 13.8), (-32.5, 14, 0))
    # The dome.
    octagon(k, m, (-20, 0), 7.4, 17.8, 23.2, trim)
    for i in range(8):
        a = TAU * i / 8
        k.box(pane, (2.6, 3, 0.1), (0, 19, 0.03), facing(-20 + math.cos(a) * 6.86, math.sin(a) * 6.86, math.cos(a), math.sin(a)))
    k.turned(domed, [(7.2 * math.cos(q) + 0.02, 23.3 + 6.2 * math.sin(q)) for q in [i / 9 * 1.4 for i in range(10)]], 24, (-20, 0, 0), angle=60)
    k.turned(trim, [(1.4, 29), (1.3, 31), (1.7, 31.2), (0.9, 32.2), (0.05, 32.8)], 10, (-20, 0, 0), angle=30)
    cross(k, trim, (-20, 32.4, 0), 2.4)
    # The front.
    F = facing(37.4, 0, 1, 0)
    k.box(m, (28, 14.6, 6.6), (0, 0, -3.4), F)
    k.arch(trim, moved(F, 0.2), -5.4, 5.4, 0, 7.8, 0, 2.6, 3.6, None, 0.8, 10, (0.4, 0.3), dark)
    for y0, y1 in ((0, 7.4), (8.2, 14.4)):
        for s in (-1, 1):
            for q in (3.6, 5.2, 7.4, 9.2, 13.4):
                k.box(trim, (0.9, 0.9, 0.9), (s * q, y0, 0.5), F)
                k.column(trim, F, s * q, 0.5, y0 + 0.9, y1, 0.36, 8)
            k.box(dark, (1.3, 2.8, 0.1), (s * 6.3, y0 + 2.2, 0.03), F)
            k.box(trim, (1.9, 0.4, 0.4), (s * 6.3, y0 + 5.2, 0.15), F)
            k.box(pane, (1.8, 3.0, 0.1), (s * 11.3, y0 + 2, 0.03), F)
        k.box(trim, (29, 0.8, 1.5), (0, y1, 0.3), F)
    k.arch(trim, moved(F, 0.15), -2.6, 2.6, 8.2, 14.2, 0, 1.5, 11, None, 0.4, 8, (0.3, 0.2), pane)
    k.box(m, (17, 1.2, 3), (0, 15.2, -1.4), F)
    pediment(k, m, F, 8.6, 16.2, 4.6, 0.6)
    k.poly(roof, F(-8.8, 16.2, 0), F(-8.8, 16.2, -7), F(0, 20.8, -7), F(0, 20.8, 0))
    k.poly(roof, F(8.8, 16.2, 0), F(8.8, 16.2, -7), F(0, 20.8, -7), F(0, 20.8, 0))
    k.poly(gold, *[F(math.cos(TAU * i / 16) * 0.95, 18 + math.sin(TAU * i / 16) * 0.95, 0.4) for i in range(16)])
    cross(k, trim, F(0, 20.8, -0.2), 2.4)
    for s in (-1, 1):
        c = F(s * 11, 0, -3)
        k.box(m, (6.4, 2.0, 6.4), (c[0], 14.6, c[2]))
        belfry(k, m, trim, dark, (c[0], c[2]), 3.1, 16.6, (4.4, 3.6), 0.76, domed, 2.6)
    k.box(trim, (9, 0.6, 5), (0, 5.6, 2.8), F)
    for s in (-3.8, 3.8):
        for d in (2.4, 4.8):
            k.column(trim, F, s, d, 0, 5.6, 0.36, 10)
    steps(k, trim, moved(F, 0.2), 26, 0.45, 2)
    return k.node("quiapo-church", 3.0, 0.42, 8)


def binondo():
    # 1596, built again after 1945: a dark stone front trimmed in brick red under a wide gable, an eight-sided bell tower of five storeys. +x is the front.
    k = Kit()
    m, trim, dark, roof, domed = stone("bn_stone", 0x6F6C68, 0.95), stone("bn_red", 0x9C4A3C, 0.85), stone("sa_dark", 0x2E2A27), stone("bn_roof", 0x5E8D6E, 0.7), stone("bn_dome", 0x8D9296, 0.7)
    white = stone("mc_white", 0xEAE7E0, 0.7)
    for s in (-1, 1):
        F = facing(-1, s * 15.2, 0, s)
        arches(k, m, F, -36, 36, 0, 11, 9, 0.28, 0.6, 0.6, (0.35, 0.15), dark, trim, 1, 4)
        k.box(trim, (72.4, 0.7, 0.9), (0, 10.6, 0.2), F)
        for i in range(10):
            k.box(m, (1.2, 10, 1.2), (mix(-36, 36, i / 9), 0, 0.4), F)
        k.poly(roof, (-37, 11, s * 16), (34, 11, s * 16), (34, 18, 0), (-37, 18, 0))
    k.poly(m, (-37, 0, -15.2), (-37, 0, 15.2), (-37, 11, 15.2), (-37, 18, 0), (-37, 11, -15.2))
    x = -20
    octagon(k, domed, (x, 0), 7.2, 13, 19.4, trim)
    k.turned(domed, [(7.0 * math.cos(q) + 0.02, 19.5 + 6 * math.sin(q)) for q in [i / 8 * 1.45 for i in range(9)]], 24, (x, 0, 0), angle=60)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(x + math.cos(a) * 7.1 * math.cos(q), 19.5 + 6.1 * math.sin(q), math.sin(a) * 7.1 * math.cos(q)) for q in (0, 0.4, 0.8, 1.2, 1.45)], 0.24, 4)
    k.turned(trim, [(1.2, 25), (1.2, 27), (1.5, 27.2), (0.05, 28.4)], 8, (x, 0, 0), angle=20)
    F = facing(36, 0, 1, 0)
    k.box(m, (31, 11, 2.4), (0, 0, -1.2), F)
    for q, w, h in ((0, 3.6, 4.2), (-7.6, 2.0, 3.4), (7.6, 2.0, 3.4)):
        k.arch(trim, moved(F, 0.25), q - w * 0.85, q + w * 0.85, 0, h + w * 0.8, q, w / 2, h, None, 0.3, 8, None, dark)
    pilasters(k, trim, F, (-15, -11.4, -4.4, 4.4, 11.4, 15), 0, 11, 0.9, 0.45)
    for q in (-13.2, 13.2):
        k.box(dark, (1.2, 2.2, 0.1), (q, 6.4, 0.04), F)
        k.box(trim, (1.8, 0.4, 0.3), (q, 8.8, 0.1), F)
    for y, t in ((6.8, 0.5), (10.8, 0.9)):
        k.box(trim, (31.8, t, 1.0), (0, y, 0.2), F)
    k.poly(m, F(-15.4, 11.6, -0.1), F(15.4, 11.6, -0.1), F(0, 20.6, -0.1))
    k.poly(m, F(-15.4, 11.6, -2.2), F(15.4, 11.6, -2.2), F(0, 20.6, -2.2))
    for q in (-1, 1):
        k.grid(trim, [[F(q * a, y, e) for y, e in ((b - 0.1, 0.6), (b + 0.7, 0.6), (b + 0.7, 0))] for a, b in ((15.9, 11.6), (0, 20.7))], angle=15)
    pilasters(k, trim, F, (-5.4, -2.4, 2.4, 5.4), 11.7, 16.2, 0.6, 0.3)
    k.box(trim, (12.4, 0.4, 0.7), (0, 16.2, 0.1), F)
    k.box(dark, (1.5, 2.8, 0.1), (0, 12.4, 0.05), F)
    for s in (-1, 1):
        k.poly(trim, F(s * 15.8, 11.7, 0.4), F(s * 15.8, 11.7, -2.6), F(0, 21, -2.6), F(0, 21, 0.4))
        person(k, white, F(s * 3.9, 12.3, 0.4), 2.2, 0, None, None, 0, True)
        k.turned(trim, [(0.5, 0), (0.6, 0.6), (0.3, 1.0), (0.05, 2.0)], 8, F(s * 14.8, 12.2, -1), angle=20)
    cross(k, trim, F(0, 21, -1), 2.6)
    k.box(trim, (5.4, 0.7, 2.6), (0, 6.4, 1.2), F)
    # The bell tower.
    c, r, y = (34.4, -17.4), 5.0, 0
    for i, h in enumerate((7.2, 6.4, 5.6, 5.0, 4.4)):
        q, half = r * math.cos(math.pi / 8), r * math.sin(math.pi / 8)
        for j in range(8):
            t = TAU * j / 8
            G = facing(c[0] + math.cos(t) * q, c[1] + math.sin(t) * q, math.cos(t), math.sin(t))
            arches(k, m, G, -half, half, y, y + h, 1, 0.42, 0.55, 0.4, (0.28, 0.1), dark, trim, 1, 1.8 if i == 0 else 1.0)
            k.box(trim, (0.55, h, 0.4), (half, y, 0), G)
        k.turned(trim, [(r, y + h - 0.5), (r + 0.55, y + h - 0.25), (r + 0.55, y + h + 0.1), (r * 0.88, y + h + 0.2)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=10)
        y += h
        r *= 0.92
    k.turned(domed, [(r * math.cos(q) + 0.02, y + 3.2 * math.sin(q)) for q in [i / 7 * 1.4 for i in range(8)]], 16, (c[0], 0, c[1]), angle=60)
    k.turned(trim, [(0.9, y + 3), (0.85, y + 5), (1.15, y + 5.1), (0.6, y + 5.9), (0.05, y + 6.3)], 8, (c[0], 0, c[1]), angle=25)
    cross(k, trim, (c[0], y + 6, c[1]), 1.8)
    return k.node("binondo-church", 3.0, 0.42, 8)


def cityhall():
    # 1941: a long pale-yellow office round a court, a many-sided clock tower with red faces and a red cap at its north end.
    k = Kit()
    m, trim, pane, red, roof = stone("ch_cream", 0xEBDDAE, 0.85), stone("ch_trim", 0xF3EEDC, 0.8), glass(0x59646A), stone("ch_red", 0xB03A30, 0.6), stone("ch_roof", 0xA9A498, 0.9)
    grey = stone("ch_grey", 0x7F8C8F, 0.7)
    pts = [(35, -21), (32, 98), (-16, 100), (-36, -19), (-36, -80), (-21, -97), (18, -98), (33, -84)]
    rows_of(k, m, trim, pane, pts, 20.5, ((1.2, 3.6), (5.2, 3.6), (9.0, 3.6), (12.8, 3.6), (16.4, 3.4)), 4.6, 0.52, 0.6, 1.2, 1.2, bars=0)
    for F, h in sides_of(pts):
        k.box(grey, (2 * h, 0.5, 0.7), (0, 4.8, 0.2), F)
        k.box(grey, (2 * h, 0.5, 0.7), (0, 15.9, 0.2), F)
        if h > 25:
            # A front of its own in the middle of each long side.
            k.box(m, (22, 22, 1.8), (0, 0, 0.7), F)
            colonial(k, m, trim, None, pane, moved(F, 1.6), 9.6, ((5.6, 9.4),), 5, tall=0.8, wide=0.5)
            pilasters(k, trim, moved(F, 1.6), [mix(-9.8, 9.8, i / 5) for i in range(6)], 5.2, 15.6, 0.8, 0.4)
            arches(k, m, moved(F, 1.7), -9.6, 9.6, 0, 4.8, 3, 0.55, 0.5, 0.1, (0.2, 0.1), pane, trim)
            k.box(trim, (22.8, 0.8, 2.6), (0, 15.8, 0.8), F)
            pediment(k, m, moved(F, 1.6), 11.2, 22, 3.6, 0.6)
    c = (0, -63)
    octagon(k, m, c, 9.4, 20, 23.4, trim)
    y0, y1, r = 23.4, 41, 6.6
    k.turned(m, [(r, y0), (r * 0.95, y1)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=10)
    for i in range(8):
        t = TAU * i / 8
        q = r * 0.98 * math.cos(math.pi / 8)
        F = facing(c[0] + math.cos(t) * q, c[1] + math.sin(t) * q, math.cos(t), math.sin(t))
        for s in (-1, 0, 1):
            k.box(pane, (0.8, 9.4, 0.16), (s * 1.3, 24.6, 0.02), F)
        for s in (-2.45, -0.65, 0.65, 2.45):
            k.box(trim, (0.34, 11, 0.4), (s, 23.4, 0.05), F)
        if i % 2 == 0:
            R = lambda r, a, d: F(math.cos(a) * r, 37.6 + math.sin(a) * r, d)  # noqa: E731, B023
            k.poly(trim, *[R(2.05, TAU * j / 20, 0.18) for j in range(20)])
            k.grid(red, [[R(q, TAU * j / 20, d) for j in range(20)] for q, d in ((1.5, 0.2), (1.6, 0.36), (2.1, 0.36), (2.15, 0.1))], True, 30)
            for j in range(12):
                k.box(red, (0.18, 0.3, 0.08), (math.cos(TAU * j / 12) * 1.2, 37.45 + math.sin(TAU * j / 12) * 1.2, 0.22), F)
            k.box(red, (0.16, 1.2, 0.08), (0, 37.6, 0.24), F)
            k.box(red, (0.9, 0.16, 0.08), (0.4, 37.5, 0.24), F)
    k.turned(trim, [(6.2, 40.6), (7.6, 41.2), (7.6, 41.8), (5, 42)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=10)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.box(m, (0.9, 4.6, 0.9), (c[0] + math.cos(a) * 4.4, 42, c[1] + math.sin(a) * 4.4))
        b = TAU * i / 8
        k.box(trim, (0.24, 1.1, 0.24), (c[0] + math.cos(a) * 7, 41.8, c[1] + math.sin(a) * 7))
        k.box(trim, (0.24, 1.1, 0.24), (c[0] + math.cos(b) * 6.6, 41.8, c[1] + math.sin(b) * 6.6))
    k.turned(pane, [(3.4, 42), (3.4, 46.4)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=10)
    k.turned(trim, [(5.0, 46.4), (5.6, 46.8), (5.6, 47.2), (4.8, 47.3)], 16, (c[0], 0, c[1]), angle=15)
    k.turned(red, [(5.0 * math.cos(q) + 0.02, 47.3 + 3.6 * math.sin(q)) for q in [i / 7 * 1.45 for i in range(8)]], 16, (c[0], 0, c[1]), angle=50)
    k.pipe(trim, [(c[0], 50.6, c[1]), (c[0], 55, c[1])], [0.5, 0.06], 6)
    # The court's roofs.
    k.box(roof, (30, 2.4, 60), (-2, 20.4, 28))
    return k.node("manila-city-hall", 4.0, 0.42, 8)


def order(k, trim, F, half, n, d, y0, y1, r, slab=1.6, foot=1.0):
    """A row of n giant columns standing d out from a wall under a deep entablature."""
    k.box(trim, (2 * half + 2 * r + 1.4, y0, d + 1.2), (0, 0, d / 2), F)
    for i in range(n):
        k.column(trim, F, mix(-half, half, i / (n - 1)), d - 0.4, y0, y1, r, 12)
    k.box(trim, (2 * half + 2 * r + 1.6, slab, d + 0.8), (0, y1, d / 2), F)
    k.box(trim, (2 * half + 2 * r + 2.8, 0.6, d + 2.0), (0, y1 + slab, d / 2), F)


def finearts():
    # 1926: the old Congress: four tall floors behind giant pilasters, a pillared porch in the middle of each long side, a set-back attic. +-z are the fronts.
    k = Kit()
    m, trim, pane, roof = stone("nm_cream", 0xEDE7DB, 0.8), stone("nm_trim", 0xF6F2E9, 0.75), glass(0x4E5A60), stone("nm_roof", 0xA24B3C, 0.85)
    rows_of(k, m, trim, pane, oblong(-53, 53, -31, 28.5), 23, ((1.4, 4.6), (6.6, 5.2), (12.0, 5.2), (17.4, 4.2)), 4.4, 0.42, 0.62, 1.8, 5.4)
    for ax, az, h in ((0, 1, 53), (0, -1, 53), (1, 0, 29.7), (-1, 0, 29.7)):
        F = facing(ax * 53, (28.5 if az > 0 else -31) if az else -1.25, ax, az)
        n = round(2 * h / 4.4)
        pilasters(k, trim, F, [mix(-h, h, i / n) for i in range(n + 1) if not (az and abs(mix(-h, h, i / n)) < 10)], 5.8, 21, 0.9, 0.5)
        k.box(trim, (2 * h + 1, 0.6, 1.1), (0, 5.6, 0.3), F)
        if az:
            order(k, trim, F, 8.4, 6, 5.2, 6.2, 19.6, 0.85)
            arches(k, m, moved(F, 0.3), -8, 8, 6.2, 18, 5, 0.5, 0.6, 0.3, (0.3, 0.1), pane, trim)
            k.box(m, (22, 3.2, 6), (0, 22, 1.5), F)
            k.box(trim, (23, 0.7, 7), (0, 25, 1.5), F)
            steps(k, trim, moved(F, 5.8), 19, 6.2, 12, 0, 0.5)
            for s in (-1, 1):
                k.box(m, (3, 6, 7), (s * 11.6, 0, 8.4), F)
    rows_of(k, m, trim, pane, oblong(-44, 44, -19, 17), 29, ((23.4, 4.4),), 4.4, 0.5, 0.62, 1.2, 0.2)
    tiled(k, roof, -44, 44, -19, 17, 29, 4.0, 0.4)
    return k.node("museum-fine-arts", 5.0, 0.42, 8)


def round_museum(name, pts, court, dome_):
    """The twins on the circle, 1939: white, five floors, a porch of eight giant columns on the side cut to face the circle."""
    k = Kit()
    m, trim, pane, roof = stone("nh_white", 0xF0EEE8, 0.78), stone("nh_trim", 0xF8F6F1, 0.72), glass(0x4E5A60), stone("nh_roof", 0xB9B4A9, 0.9)
    rows_of(k, m, trim, pane, pts, 21, ((1.2, 4.2), (5.8, 5.4), (11.4, 5.0), (16.4, 3.8)), 4.6, 0.4, 0.6, 1.5, 5.0)
    walls_ = sides_of(pts)
    F, h = max(walls_, key=lambda w: w[1])
    for G, g in walls_:
        if g > 9:
            n = round(2 * g / 4.6)
            pilasters(k, trim, G, [mix(-g + 0.5, g - 0.5, i / n) for i in range(n + 1) if G is not F or abs(mix(-g, g, i / n)) > 15], 5.4, 16.2, 0.7, 0.35)
        k.box(trim, (2 * g + 0.8, 0.7, 1.1), (0, 16.0, 0.3), G)
    order(k, trim, F, 13.4, 8, 5.4, 4.4, 16.2, 0.85)
    arches(k, m, moved(F, 0.25), -13, 13, 4.4, 11, 5, 0.5, 0.55, 0.25, (0.3, 0.12), pane, trim)
    k.box(m, (31, 4.8, 4.6), (0, 18.4, 2.6), F)
    colonial(k, m, trim, None, pane, moved(F, 4.9), 14, ((18.6, 3.6),), 7, tall=0.56, wide=0.36)
    k.box(trim, (32, 0.8, 6), (0, 23.0, 2.6), F)
    steps(k, trim, moved(F, 6), 30, 4.4, 9, 0, 0.5)
    for s in (-1, 1):
        k.box(m, (2.4, 4.4, 6), (s * 16.4, 0, 8), F)
    x, z, r = court
    if dome_:
        frame, sky = stone("nh_frame", 0xE9ECEC, 0.5), mat("nh_glass", 0xA9C3CC, 0.12, 0.25)
        k.turned(m, [(r, 21), (r, 24), (r + 0.5, 24.2), (r - 0.8, 24.4)], 36, (x, 0, z), angle=20)
        P = lambda a, q: (x + math.cos(a) * (r - 0.8) * math.cos(q), 24.4 + 8.4 * math.sin(q), z + math.sin(a) * (r - 0.8) * math.cos(q))  # noqa: E731
        qs = [i / 7 * 1.5 for i in range(8)]
        k.grid(sky, [[P(TAU * i / 32, q) for i in range(32)] for q in qs], True, 60)
        for i in range(16):
            k.pipe(frame, [P(TAU * i / 16 + q * 0.5, q) for q in qs], 0.17, 4)
            k.pipe(frame, [P(TAU * i / 16 - q * 0.5, q) for q in qs], 0.17, 4)
    else:
        k.turned(m, [(r, 21), (r + 0.1, 23), (r + 0.8, 23.2), (r - 1.2, 23.4), (r - 1.2, 21.4)], 36, (x, 0, z), angle=20)
        tiled(k, stone("nm_roof", 0xA24B3C, 0.85), x - 9, x + 9, z - 9, z + 9, 21.4, 5)
    return k.node(name, 5.0, 0.42, 8)


def nathist():
    return round_museum("museum-natural-history", [(-30, -44), (32, -44), (38, 7), (-14, 39), (-27, 38), (-29, 18), (-39, 17), (-39, -6), (-30, -6)], (0, -9, 19.5), True)


def anthropology():
    return round_museum("museum-anthropology", [(-30, -42), (34, -42), (35, 33), (24, 41), (-35, 8), (-31, -16)], (2, -8, 18), False)


def postoffice():
    # 1926: sixteen giant Ionic columns along the front, half-round ends, an attic set back over the hall. +x is the front.
    k = Kit()
    m, trim, pane, roof = stone("po_cream", 0xDDD3BC, 0.85), stone("po_trim", 0xE8E0CC, 0.8), glass(0x4E5A60), stone("nh_roof", 0xB9B4A9, 0.9)
    for s in (-1, 1):
        # The half-round ends, two tall floors.
        n = 13
        arc = [(math.sin(math.pi * (i / n) - math.pi / 2) * 21.5, s * (41 + math.cos(math.pi * (i / n) - math.pi / 2) * 21.5)) for i in range(n + 1)]
        for a, b in zip(arc, arc[1:]):
            cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            nx, nz = cx, cz - s * 41
            l = math.hypot(nx, nz)
            F = facing(cx, cz, nx / l, nz / l)
            h = math.hypot(b[0] - a[0], b[1] - a[1]) / 2
            k.poly(m, F(-h, 0), F(h, 0), F(h, 15.4), F(-h, 15.4))
            colonial(k, m, trim, None, pane, F, h, ((0.8, 4.0), (5.6, 4.6), (10.0, 3.8)), 1, tall=0.66, wide=0.5)
            k.box(trim, (0.8, 9.4, 0.6), (h, 5.2, 0.1), F)
            for y, t, d in ((0, 0.8, 0.5), (4.8, 0.5, 0.8), (14.6, 1.0, 1.4)):
                k.box(trim, (2 * h + 0.4, t, d), (0, y, d / 2 - 0.1), F)
        k.poly(roof, *[(x, 15.4, z) for x, z in arc])
    rows_of(k, m, trim, pane, oblong(-25, 24, -41, 41), 21, ((0.8, 4.0), (5.6, 4.6), (10.4, 4.6), (15.2, 3.8)), 4.7, 0.42, 0.62, 1.6, 5.2)
    B = facing(-25, 0, -1, 0)
    pilasters(k, trim, B, [mix(-40.5, 40.5, i / 17) for i in range(18)], 5.4, 18.6, 0.8, 0.45)
    F = facing(24, 0, 1, 0)
    for q in (-35, 35):
        k.box(m, (12, 21, 4.4), (q, 0, 2.0), F)
        colonial(k, m, trim, None, pane, facing(28.25, q, 1, 0), 4.6, ((0.8, 4.0), (5.6, 4.6), (10.4, 4.6), (15.2, 3.8)), 2, tall=0.62, wide=0.42)
    order(k, trim, F, 27.6, 16, 3.8, 1.6, 15.8, 0.82, 2.4)
    k.box(m, (59, 2.6, 3.6), (0, 18.4, 2), F)
    k.box(trim, (83, 0.8, 5.8), (0, 20.6, 1.8), F)
    steps(k, trim, moved(F, 4.6), 58, 1.6, 5)
    for i in range(17):
        k.box(m, (0.7, 0.9, 0.7), (mix(-40, 40, i / 16), 21.2, 3.6), F)
    rows_of(k, m, trim, pane, oblong(-17, 15, -31, 31), 27.4, ((22, 4.2),), 4.7, 0.42, 0.5, 1.0, 0.1)
    return k.node("manila-post-office", 4.5, 0.42, 8)


def manilahotel():
    # 1912: white wings with a dark-green eave under every floor and a wide green roof, a white slab of 1975 behind. -x is the front.
    k = Kit()
    m, trim, pane, green, dark = stone("mh_white", 0xEFEEE8, 0.8), stone("mh_trim", 0xF8F7F3, 0.75), glass(0x46525A), stone("mh_green", 0x2F6A52, 0.6), stone("mh_dark", 0x2C4338, 0.7)
    for x0, x1, z0, z1 in ((-14, 4, -44, 44), (-39, -14, -44, -26), (-39, -14, 27, 45), (4, 38, -51, -36), (4, 38, 30, 46)):
        for F, h in sides_of(oblong(x0, x1, z0, z1)):
            k.poly(m, F(-h, 0), F(h, 0), F(h, 20.5), F(-h, 20.5))
            n = max(1, round(2 * h / 4.2))
            colonial(k, m, trim, None, pane, F, h, ((5.0, 3.6), (8.9, 3.6), (12.8, 3.6), (16.6, 3.4)), n, tall=0.52, wide=0.56, bars=1)
            arches(k, m, moved(F, 0.12), -h, h, 0, 4.6, n, 0.5, 0.5, 0.12, None, pane)
            for y in (8.4, 12.3, 16.2):
                k.grid(green, [[F(s, y + 0.5, 0) for s in (-h - 0.1, h + 0.1)], [F(s, y, 1.1) for s in (-h - 1, h + 1)], [F(s, y - 0.2, 1.1) for s in (-h - 1, h + 1)], [F(s, y - 0.1, 0) for s in (-h, h)]], angle=10)
        tiled(k, green, x0, x1, z0, z1, 20.5, 3.6, 1.4)
    F = facing(-14, 0, -1, 0)
    k.box(dark, (18, 0.5, 13), (0, 5.2, 6.5), F)
    for s in (-8, -2.7, 2.7, 8):
        for d in (4, 12):
            k.box(dark, (0.4, 5.2, 0.4), (s, 0, d), F)
    k.box(m, (13.5, 4, 80), (17, 0, 0))
    # The slab.
    for G, h in sides_of(oblong(9, 25, -27, 24)):
        k.poly(m, G(-h, 0), G(h, 0), G(h, 57), G(-h, 57))
        n = round(2 * h / 4)
        if h > 10:
            for i in range(15):
                y = 6 + i * 3.3
                k.box(pane, (2 * h - 7, 1.9, 0.12), (0, y, 0.02), G)
                k.box(trim, (2 * h - 6, 0.7, 1.0), (0, y - 0.8, 0.4), G)
            for i in range(n):
                k.box(trim, (0.35, 50, 0.9), (mix(-h + 3.4, h - 3.4, i / (n - 1)), 5, 0.4), G)
        else:
            k.box(pane, (2.2, 48, 0.12), (0, 5, 0.02), G)
    tiled(k, green, 9, 25, -27, 24, 57, 3.8, 1.6)
    return k.node("manila-hotel", 4.0, 0.45, 8)


def ccp():
    # 1969: a huge travertine box hung over a ramp and a pool, held on deep curved brackets. +x is the front.
    k = Kit()
    m, conc, dark, pane, pool = stone("ccp_box", 0xC4B9A6, 0.9), stone("ccp_conc", 0xA39B8D, 0.95), stone("ccp_dark", 0x4B463E), glass(0x3E4A50), mat("ccp_pool", 0x3E7C8C, 0.08, 0.2)
    solid(k, conc, -48, 1, -29, 21, 0, 23)
    solid(k, m, -34, 30, -19, 16, 20, 32.7)
    solid(k, m, -34, -14, -19.4, 15.6, 32.7, 34.2)
    # The box: slabs of travertine, a slight joint between.
    solid(k, m, 1, 49, -31, 34.5, 13.5, 23.4)
    k.poly(conc, (1, 13.5, -31), (49, 13.5, -31), (49, 13.5, 34.5), (1, 13.5, 34.5))
    for ax, az, h in ((1, 0, 32.7), (0, 1, 24), (0, -1, 24)):
        F = facing(49 if ax else 25, 1.75 if ax else (34.5 if az > 0 else -31), ax, az)
        for y in (16.8, 20.1):
            k.box(dark, (2 * h, 0.07, 0.04), (0, y, 0.0), F)
        for i in range(1, 16):
            k.box(dark, (0.07, 9.8, 0.04), (mix(-h, h, i / 16), 13.55, 0.0), F)
    # Glass hall under it, brackets curving out to its edge.
    solid(k, pane, 4, 38, -21, 24, 6, 13.5)
    for ax, az, h, n in ((1, 0, 22.5, 8), (0, 1, 15, 5), (0, -1, 15, 5)):
        F = facing(38 if ax else 21, 1.5 if ax else (24 if az > 0 else -21), ax, az)
        for i in range(n):
            s = mix(-h, h, i / (n - 1))
            rows = [[F(s + q, 6.4 + 7.1 * (1 - math.cos(t * math.pi / 2)) * 1.0, 0.3 + 9.4 * math.sin(t * math.pi / 2) ** 1.6) for q in (-0.5, 0.5)] for t in [j / 7 for j in range(8)]]
            k.grid(m, rows, angle=60)
            for q in (-0.5, 0.5):
                k.poly(m, *([r[0 if q < 0 else 1] for r in rows] + [F(s + q, 13.5, 0)]))
    # The podium with its sloping sides, the ramp, the pool.
    k.box(conc, (52, 6.4, 64), (24, 0, 1), taper=0.94)
    k.box(conc, (50, 0.9, 62), (24, 6.4, 1))
    for s in (-1, 1):
        k.grid(conc, [[(50, 6.6, 1 + s * 20), (50, 6.6, 1 + s * 28)], [(62, 3.4, 1 + s * 17), (62, 3.4, 1 + s * 25)], [(73, 0.2, 1 + s * 10), (73, 0.2, 1 + s * 18)]], angle=40)
        k.grid(conc, [[(50, 7.6, 1 + s * 28), (50, 0, 1 + s * 28)], [(62, 4.4, 1 + s * 25), (62, 0, 1 + s * 25)], [(73, 1.1, 1 + s * 18), (73, 0, 1 + s * 18)]], angle=40)
        k.grid(conc, [[(50, 7.6, 1 + s * 20), (50, 0, 1 + s * 20)], [(62, 4.4, 1 + s * 17), (62, 0, 1 + s * 17)], [(73, 1.1, 1 + s * 10), (73, 0, 1 + s * 10)]], angle=40)
    k.turned(conc, [(12, 0), (12, 0.8), (11.3, 0.8), (11.3, 0.5)], 36, (64, 0, 1), scale=(0.75, 1), angle=20)
    k.turned(pool, [(11.3, 0.55), (0.02, 0.56)], 36, (64, 0, 1), scale=(0.75, 1))
    return k.node("cultural-center-philippines", 5.0, 0.45, 8)


def globe():
    # 2006: an open globe of steel, the lands in mesh, on four slanting feet of concrete, in the middle of a roundabout.
    k = Kit()
    steel, land, conc, grass = metal("moa_steel", 0x6E6A5E, 0.5, 0.45), metal("moa_mesh", 0x9AA4A6, 0.5, 0.4), stone("moa_conc", 0xCFCBC1, 0.8), stone("moa_grass", 0x5E7F3E, 0.95)
    R, y0 = 11.5, 13.4
    P = lambda la, lo, r=R: (math.cos(la) * math.cos(lo) * r, y0 + math.sin(la) * r, math.cos(la) * math.sin(lo) * r)  # noqa: E731
    k.turned(conc, [(17, 0), (17, 0.4), (16.4, 0.4)], 40, angle=20)
    k.turned(grass, [(16.4, 0.4), (8, 0.9), (0.02, 1.0)], 40, angle=60)
    for i in range(24):
        lo = TAU * i / 24
        k.pipe(steel, [P(math.radians(q), lo) for q in range(-80, 81, 10)], 0.17, 5)
    for q in range(-75, 80, 15):
        la = math.radians(q)
        k.pipe(steel, [P(la, TAU * i / 32) for i in range(33)], 0.15, 5, caps=False)
    for q in (-80, 80):
        k.pipe(steel, [P(math.radians(q), TAU * i / 12) for i in range(13)], 0.2, 5, caps=False)
    # The lands, roughly, as patches of mesh: ( latitude, west, east ).
    for rows in (((70, -165, -65), (60, -160, -62), (50, -127, -58), (40, -123, -74), (30, -114, -82), (20, -104, -90), (10, -84, -78)), ((10, -76, -60), (0, -80, -49), (-10, -78, -36), (-20, -70, -40), (-30, -71, -51), (-40, -73, -63), (-52, -73, -68)),
                 ((36, -8, 11), (25, -15, 34), (12, -16, 44), (4, -7, 48), (-8, 13, 40), (-20, 13, 36), (-34, 18, 27)), ((72, 20, 178), (62, 6, 165), (50, 0, 140), (40, 26, 124), (30, 48, 121), (20, 73, 108), (10, 77, 106)),
                 ((-12, 131, 143), (-20, 118, 148), (-28, 114, 153), (-37, 140, 149))):
        g = [[P(math.radians(la), math.radians(mix(a, b, i / 6)), R + 0.12) for i in range(7)] for la, a, b in rows]
        k.grid(land, g, angle=60)
        k.grid(land, [r[::-1] for r in g], angle=60)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        k.pipe(conc, [(math.cos(a) * 8.4, 0.6, math.sin(a) * 8.4), (math.cos(a) * 4.0, 3.4, math.sin(a) * 4.0)], [1.0, 0.7], 6)
    k.turned(conc, [(4.4, 2.4), (4.4, 3.2), (3.6, 3.2)], 24, angle=20)
    return k.node("mall-of-asia-globe", 2.0, 0.55, 8)


def ust():
    # 1927: the first building made to ride out earthquakes: a square of grey stone round two courts, a clock tower with a cross, statues along the roof. +x is the front.
    k = Kit()
    m, trim, pane, dark = stone("ust_stone", 0xB8B0A0, 0.9), stone("ust_trim", 0xCBC3B2, 0.85), glass(0x566068), stone("ust_dark", 0x5A554B, 0.9)
    white = stone("mc_white", 0xEAE7E0, 0.7)
    rows_of(k, m, trim, pane, oblong(-35, 35, -41, 41), 19, ((1.0, 4.4), (5.8, 4.2), (10.2, 4.2), (14.4, 3.6)), 3.9, 0.46, 0.64, 1.3, 1.0)
    for ax, az in SIDES:
        F = facing(ax * 35, az * 41, ax, az)
        h = 41 if ax else 35
        n = round(2 * h / 3.9)
        for i in range(n + 1):
            k.box(trim, (0.5, 12.6, 0.35), (mix(-h, h, i / n), 5.4, 0.1), F)
        k.box(trim, (2 * h + 0.6, 0.6, 0.9), (0, 5.2, 0.2), F)
        for i in range(round(2 * h / 1.6)):
            k.box(trim, (0.3, 0.9, 0.3), (mix(-h, h, (i + 0.5) / round(2 * h / 1.6)), 19, 0.1), F)
        k.box(trim, (2 * h + 0.4, 0.25, 0.5), (0, 19.9, 0.1), F)
    F = facing(35, 0, 1, 0)
    for s in (-1, 1):
        # Corner bays standing forward, statues on top.
        k.box(m, (11, 21.6, 1.4), (s * 35, 0, 0.6), F)
        colonial(k, m, trim, None, pane, facing(36.35, s * 35, 1, 0), 5, ((1.0, 4.4), (5.8, 4.2), (10.2, 4.2), (14.4, 3.6)), 3, tall=0.64, wide=0.46)
        k.box(trim, (11.8, 0.8, 2.4), (s * 35, 21, 0.6), F)
        for q in (-4, 0, 4):
            k.box(trim, (1.2, 1.4 + (0.8 if q == 0 else 0), 1.2), (s * 35 + q, 21.8, 0.6), F)
            person(k, dark, F(s * 35 + q, 23.2 + (0.8 if q == 0 else 0), 0.6), 3.0, 0, None, (0.1, -0.1, 0), 0, True)
    k.box(m, (17, 22, 2.4), (0, 0, 1), F)
    colonial(k, m, trim, None, pane, moved(F, 2.2), 8, ((10.2, 4.2), (14.6, 4.2)), 5, tall=0.64, wide=0.46)
    k.box(trim, (18, 0.9, 3.4), (0, 21.4, 1), F)
    k.box(trim, (17, 0.9, 9), (0, 7.4, 6), F)
    for s in (-7.4, -2.6, 2.6, 7.4):
        k.box(m, (1.4, 7.4, 1.4), (s, 0, 9.4), F)
    for s in (-1, 1):
        k.box(trim, (1.2, 1.2, 1.2), (s * 7, 22.2, 1.4), F)
        person(k, dark, F(s * 7, 23.4, 1.4), 3.0, 0, None, None, 0, True)
    # The tower.
    x = 14
    for y0, y1, a in ((19, 30, 5.6), (30, 37, 4.4)):
        for ax, az in SIDES:
            G = facing(x + ax * a, az * a, ax, az)
            k.poly(m, G(-a, y0), G(a, y0), G(a, y1), G(-a, y1))
            arches(k, m, moved(G, 0.2), -a * 0.75, a * 0.75, y0 + 1, y1 - (3.6 if y0 < 25 else 1), 3, 0.5, 0.6, 0.2, (0.15, 0.1), dark, trim)
            k.box(trim, (2 * a + 1, 0.7, 1), (0, y1 - 0.7, 0.2), G)
            if y0 < 25:
                k.poly(white, *[G(math.cos(TAU * i / 16) * 1.3, 27.9 + math.sin(TAU * i / 16) * 1.3, 0.28) for i in range(16)])
                k.box(dark, (0.14, 1.0, 0.06), (0, 27.9, 0.3), G)
                k.box(dark, (0.7, 0.14, 0.06), (0.3, 27.8, 0.3), G)
            for q in (-1, 1):
                k.turned(trim, [(0.5, 0), (0.5, 1), (0.05, 2.6)], 4, G(q * a * 0.94, y1, -0.3), turn=TAU / 8, angle=15)
        k.box(trim, (2 * a, 0.2, 2 * a), (x, y1 - 0.1, 0))
    k.box(m, (5, 3.4, 5), (x, 37, 0), taper=0.7)
    k.box(m, (3, 1.6, 3), (x, 40.4, 0), taper=0.7)
    cross(k, dark, (x, 42, 0), 6)
    return k.node("santo-tomas-main", 3.5, 0.42, 8)


def sebastian():
    # 1891: the only church in Asia all of steel, painted the palest green: two open belfries with spires, a rose, pointed windows, a pinnacle on every rib. -z is the front.
    k = Kit()
    m, trim, dark, pane = stone("ss_green", 0xC9D9CC, 0.6), stone("ss_trim", 0xDCE7DC, 0.55), stone("ss_dark", 0x39423F), mat("ss_glass", 0x4A5560, 0.3, 0.1)
    roof = stone("ss_roof", 0xB9B08A, 0.7)

    def lancets(F, h, y0, y1, n, fill=0.4, back=None, sill=0.18):
        arches(k, m, F, -h, h, y0, y1, n, fill, 0.52, 0.45, (0.22, 0.12), back or pane, trim, 1.7, (y1 - y0) * sill)

    for s in (-1, 1):
        F = facing(s * 7.0, 2, s, 0)
        lancets(F, 26, 12.4, 19.4, 9)
        A = facing(s * 11.4, 0, s, 0)
        lancets(A, 28, 0, 11.4, 9, 0.4, None, 0.3)
        for i in range(10):
            q = mix(-28, 28, i / 9)
            k.box(trim, (0.7, 11.6, 0.9), (q, 0, 0.3), A)
            k.turned(trim, [(0.34, 0), (0.34, 1.4), (0.46, 1.5), (0.03, 3.6)], 4, A(q, 11.4, 0.3), angle=15)
            k.pipe(trim, [A(q, 12.4, 0.2), (s * 7.2, 16.6, q + 0.0)], 0.16, 4)
            if i:
                k.turned(trim, [(0.28, 0), (0.28, 1.0), (0.03, 2.6)], 4, (s * 7.1, 19.4, q), angle=15)
        k.poly(roof, (s * 11.6, 11.5, -28), (s * 11.6, 11.5, 28), (s * 7, 13, 28), (s * 7, 13, -28))
        k.poly(roof, (s * 7.4, 19.5, -28), (s * 7.4, 19.5, 28), (0, 24, 28), (0, 24, -28))
        k.poly(m, (s * 11.4, 0, 28), (0, 0, 28), (0, 24, 28), (s * 7, 19.5, 28), (s * 7, 13, 28), (s * 11.4, 11.4, 28))
    for a, b in (((-6, 28), (-4, 32)), ((-4, 32), (4, 32)), ((4, 32), (6, 28))):
        nx, nz = -(a[1] - b[1]), a[0] - b[0]
        l = math.hypot(nx, nz)
        cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        ux, uz = cx, cz - 28 + 0.01
        if nx * ux + nz * uz < 0:
            nx, nz = -nx, -nz
        lancets(facing(cx, cz, nx / l, nz / l), l / 2, 0, 14, 1)
        k.poly(roof, (a[0], 14, a[1]), (b[0], 14, b[1]), (0, 17, 28))
    # The lantern over the crossing.
    for i in range(8):
        t = TAU * i / 8
        q = 5.6 * math.cos(math.pi / 8)
        G = facing(math.cos(t) * q, 6 + math.sin(t) * q, math.cos(t), math.sin(t))
        lancets(G, 5.6 * math.sin(math.pi / 8), 20, 28, 1, 0.45)
        k.turned(trim, [(0.3, 20), (0.3, 29), (0.42, 29.1), (0.03, 31.4)], 4, (math.cos(t + TAU / 16) * 5.6, 0, 6 + math.sin(t + TAU / 16) * 5.6), angle=15)
    k.turned(roof, [(5.9, 28), (0.05, 31)], 8, (0, 0, 6), turn=TAU / 16, angle=15)
    # The front.
    F = facing(0, -31.4, 0, -1)
    k.arch(m, F, -4, 4, 0, 9.6, 0, 1.9, 4.4, None, 0.9, 8, (0.4, 0.3), dark, False, None, 1.6)
    k.poly(m, F(-4, 9.6), F(4, 9.6), F(4, 21.4), F(-4, 21.4))
    R = lambda r, a, d: F(math.cos(a) * r, 13.2 + math.sin(a) * r, d)  # noqa: E731
    k.poly(pane, *[R(2.1, TAU * i / 24, 0.06) for i in range(24)])
    k.grid(trim, [[R(r, TAU * i / 24, d) for i in range(24)] for r, d in ((2.0, 0.05), (2.1, 0.35), (2.6, 0.35), (2.7, 0.02))], True, 25)
    for i in range(12):
        k.pipe(trim, [R(0.4, TAU * i / 12, 0.14), R(2.1, TAU * i / 12, 0.14)], 0.07, 4)
    k.arch(trim, moved(F, 0.2), -1.3, 1.3, 16.8, 20.8, 0, 0.8, 18.8, None, 0.3, 6, None, dark, False, None, 1.5)
    person(k, trim, F(0, 17, 0.25), 1.9, -math.pi / 2, None, None, 0, True)
    k.poly(m, F(-4, 21.4), F(4, 21.4), F(0, 24.4))
    pediment(k, trim, F, 4, 21.4, 3.0, 0.4)
    cross(k, trim, F(0, 24.4, 0), 1.8, "x")
    for y in (9.8, 16.4):
        k.box(trim, (8, 0.4, 0.5), (0, y, 0.1), F)
    for s in (-1, 1):
        x, z, a = s * 7.6, -27.6, 3.9
        solid(k, dark, x - a + 0.8, x + a - 0.8, z - a + 0.8, z + a - 0.8, 0, 32)
        for ax, az in SIDES:
            G = facing(x + ax * a, z + az * a, ax, az)
            for y0, y1, n, back in ((0, 9.6, 2, None), (9.6, 16.2, 2, None), (16.2, 22, 3, None), (22, 32, 2, dark)):
                lancets(G, a, y0, y1, n, 0.42, back, 0.16)
                k.box(trim, (2 * a + 0.4, 0.4, 0.5), (0, y1 - 0.3, 0.1), G)
            for q in (-a, a):
                k.box(trim, (0.7, 32, 0.4), (q * 0.93, 0, 0.1), G)
            k.poly(m, G(-2.6, 32), G(2.6, 32), G(0, 35.6))
            k.poly(m, G(-2.6, 32, -0.3), G(2.6, 32, -0.3), G(0, 35.6, -0.3))
            for q in (-1, 1):
                k.turned(trim, [(0.4, 0), (0.4, 1.8), (0.55, 1.9), (0.03, 5.2)], 4, G(q * a * 0.93, 32, -0.25), angle=15)
        k.turned(m, [(3.7, 32), (3.0, 35), (0.12, 50.4)], 8, (x, 0, z), turn=TAU / 16, angle=12)
        for i in range(8):
            t = TAU * (i + 0.5) / 8
            k.pipe(trim, [(x + math.cos(t) * 3.05, 35, z + math.sin(t) * 3.05), (x, 50.5, z)], 0.11, 4)
        cross(k, trim, (x, 50.2, z), 2.2, "x")
    steps(k, trim, moved(F, 0.4), 20, 0.6, 3)
    return k.node("san-sebastian-church", 3.0, 0.42, 8)


def metropolitan():
    # 1931: art deco in pink: a curved wall crowned with little minarets, a great window of coloured glass over the doors, low wings. -z is the front.
    k = Kit()
    m, trim, pane, tile, dark = stone("mt_pink", 0xDDB3A2, 0.85), stone("mt_trim", 0xEFE6D8, 0.8), glass(0x54605F), stone("mt_tile", 0xA8453A, 0.85), stone("mt_dark", 0x3A3733)
    gold, green, blue, rose = mat("mt_gold", 0xD79A35, 0.35, 0.1), mat("mt_leaf", 0x4F8A5B, 0.35, 0.1), mat("mt_blue", 0x3F78A0, 0.35, 0.1), mat("mt_rose", 0xB8484A, 0.35, 0.1)
    for x0, x1 in ((-53, -17), (20, 53)):
        s = -1 if x0 < 0 else 1
        pts = [(x0, -8 if s < 0 else -24), (x1, -26 if s < 0 else -8), (x1, 30), (x0, 30)]
        rows_of(k, m, trim, pane, pts, 9.6, ((5.2, 3.8),), 4.4, 0.4, 0.62, 0.9, 0.8)
        for F, h in sides_of(pts):
            arches(k, m, moved(F, 0.25), -h, h, 0, 5, max(1, round(2 * h / 4.4)), 0.62, 0.5, 0.25, None, dark, trim)
        tiled(k, tile, x0 + 4, x1 - 4, -6, 28, 9.6, 3.4, 0.4)
        c = (s * 47, -12)
        octagon(k, m, c, 5, 0, 12.4, trim)
        k.turned(trim, [(1.4, 12.4), (1.4, 14), (1.0, 14.2), (1.0, 16), (0.4, 16.6), (0.04, 19.4)], 8, (c[0], 0, c[1]), angle=25)
    # The hall, its front stepping up in a curve.
    solid(k, m, -16, 19, -12, 28, 0, 17.5)
    solid(k, m, -14, 17, 10, 28, 17.5, 21.5)
    cx, n = 1.5, 11
    for i in range(n):
        u = (i + 0.5) / n * 2 - 1
        x = cx + u * 17.5
        z = -13 - 9 * (1 - u * u)
        top = 24.4 - 6.0 * u * u
        w = 35 / n / 2 + 0.1
        nx, nz = u * 0.95, -1
        l = math.hypot(nx, nz)
        F = facing(x, z, nx / l, nz / l)
        k.box(m, (2 * w, top, 5), (0, 0, -2.5), F)
        k.box(trim, (2 * w, 0.5, 0.5), (0, top - 3.4, 0.1), F)
        for q in (-0.55, 0.55):
            k.box(pane, (0.7, 3.0, 0.1), (q * w, 13.4, 0.04), F)
            k.box(trim, (0.3, 5.6, 0.4), (q * w * 0.1, top - 5.4, 0.1), F)
        k.box(trim, (0.5, top, 0.5), (w, 0, 0), F)
        for q in (-1, 0):
            k.turned(trim, [(0.42, 0), (0.42, 1.2), (0.55, 1.3), (0.24, 1.9), (0.03, 3.6)], 6, F(q * w, top, -0.6), angle=25)
    # The entrance block and its window.
    F = facing(cx, -31.6, 0, -1)
    k.box(m, (22, 12.4, 11), (0, 0, -5.5), F)
    for d, (w, y0, y1) in zip((0.05, 0.25), ((17, 4.4, 10.8), (15.6, 5.0, 10.2))):
        k.box(trim if d < 0.1 else dark, (w, y1 - y0, 0.2), (0, y0, d), F)
    for i in range(13):
        for j in range(4):
            c = (gold, green, blue, rose, trim)[(i * 2 + j * 3 + (i * j) % 3) % 5]
            k.box(c, (1.08, 1.16, 0.1), (mix(-7.2, 7.2, i / 12), 5.1 + j * 1.27, 0.4), F)
    k.box(trim, (22.8, 0.6, 11.6), (0, 12.2, -5.5), F)
    k.box(dark, (15.6, 3.4, 0.2), (0, 0.4, 0.04), F)
    for i in range(6):
        k.box(trim, (0.5, 3.6, 0.5), (mix(-7.8, 7.8, i / 5), 0.2, 0.2), F)
    k.grid(trim, [[F(mix(-9, 9, i / 10), 4.1 + (0.5 if i % 2 else 0), d) for i in range(11)] for d in (0, 3.2)], angle=10)
    k.grid(trim, [[F(mix(-9, 9, i / 10), 3.8 + (0.5 if i % 2 else 0), d) for i in range(11)] for d in (0, 3.2)], angle=10)
    for s in (-1, 1):
        k.box(trim, (2.0, 2.4, 2.0), (s * 13.2, 0, 0.6), F)
        person(k, dark, F(s * 13.2, 2.4, 0.6), 3.2, -math.pi / 2, (0.05, 0.34, -0.08), (0.05, 0.34, -0.08), 0, True)
    return k.node("metropolitan-theater", 3.5, 0.42, 8)


def arch_():
    # 2015: the new gate at Plaza Moraga, called the widest: three red-tiled roofs in jade, gold and red. +x is the way through.
    k = Kit()
    gate(k, (-10.4, -5.6, 5.6, 10.4), 6.4, mat("bn_tile", 0xC2632F, 0.45, 0.1), None, 3.0, 1.1)
    return k.node("manila-chinatown-arch", 2.0, 0.5, 8)


NAMES = {"rizal": "rizal-monument", "santiago": "fort-santiago-gate", "cathedral": "manila-cathedral", "agustin": "san-agustin-church", "quiapo": "quiapo-church", "binondo": "binondo-church", "cityhall": "manila-city-hall",
         "finearts": "museum-fine-arts", "nathist": "museum-natural-history", "anthropology": "museum-anthropology", "postoffice": "manila-post-office", "manilahotel": "manila-hotel", "ccp": "cultural-center-philippines", "globe": "mall-of-asia-globe",
         "ust": "santo-tomas-main", "sebastian": "san-sebastian-church", "metropolitan": "metropolitan-theater", "arch_": "manila-chinatown-arch"}

if __name__ == "__main__":
    build(NAMES, (rizal, santiago, cathedral, agustin, quiapo, binondo, cityhall, finearts, nathist, anthropology, postoffice, manilahotel, ccp, globe, ust, sebastian, metropolitan, arch_), sys.argv[1:])

"""San Diego's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=san-diego bl/bin/python scripts/blender/san-diego.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, cupola, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, rail, statue, tone  # noqa: E402
from montreal import gable, pinnacle  # noqa: E402
from north import laid, stars_and_stripes  # noqa: E402
from towers import banded, ccw, prism  # noqa: E402


def curls(k, m, F, half, y0, y1, d=0.3, n=6):
    """A baroque gable: its outline steps in and up in curls, a finial on each."""
    pts = [(-half, y0), (-half, mix(y0, y1, 0.2)), (-half * 0.86, mix(y0, y1, 0.3)), (-half * 0.72, mix(y0, y1, 0.28)), (-half * 0.66, mix(y0, y1, 0.5)), (-half * 0.5, mix(y0, y1, 0.62)), (-half * 0.36, mix(y0, y1, 0.6)), (-half * 0.28, mix(y0, y1, 0.84)), (0, y1)]
    line = pts + [(-s, y) for s, y in pts[-2::-1]]
    k.poly(m, *[F(s, y, d) for s, y in line])
    k.poly(m, *[F(s, y, d - 0.8) for s, y in line[::-1]])
    k.grid(m, [[F(s, y, d) for s, y in line], [F(s, y, d - 0.8) for s, y in line]], angle=20)
    k.pipe(m, [F(s, y, d + 0.05) for s, y in line], half * 0.035, 5)
    for s, y in (pts[1], pts[3], pts[5], pts[8]):
        for e in ((-1, 1) if s else (1,)):
            pinnacle(k, m, F(e * abs(s) if s else 0, y, d - 0.4), half * 0.055, (y1 - y0) * 0.2)


def carved(k, m, F, s0, s1, y0, y1, deep=0.5, n=26, seed=0.0):
    """A wall thick with ornament."""
    k.relief(m, F, s0, s1, y0, y1, n, max(6, int(n * (y1 - y0) / (s1 - s0))), lambda s, y: 0.06 + deep * (0.5 + 0.5 * math.sin(s * 3.1 + math.sin(y * 2.3 + seed) * 1.6)) * (0.5 + 0.5 * math.sin(y * 2.7 + math.cos(s * 1.9) * 1.4)))


def twisted(k, m, F, s, d, y0, y1, r):
    """A barley-sugar column."""
    k.box(m, (r * 3, (y1 - y0) * 0.1, r * 3), (s, y0, d), F)
    k.box(m, (r * 3, (y1 - y0) * 0.07, r * 3), (s, y1 - (y1 - y0) * 0.07, d), F)
    a, b = y0 + (y1 - y0) * 0.1, y1 - (y1 - y0) * 0.07
    rows = [[F(s + math.cos(TAU * j / 8) * r * (1 + 0.24 * math.sin(3 * TAU * j / 8 + i * 0.9)), mix(a, b, i / 16), d + math.sin(TAU * j / 8) * r * (1 + 0.24 * math.sin(3 * TAU * j / 8 + i * 0.9))) for j in range(8)] for i in range(17)]
    k.grid(m, rows, True, 60)


def tiled_dome(k, at, r, y, high, ground, star, gold, n=24):
    """A dome of glazed tiles, a star of gold on it and a lantern."""
    x, z = at
    prof = [(r * math.cos(a), y + high * math.sin(a)) for a in (math.pi / 2 * i / 10 for i in range(10))] + [(r * 0.12, y + high)]
    k.turned(ground, prof, n, (x, 0, z), angle=50)
    for i in range(8):
        t = TAU * i / 8
        k.pipe(gold, [(x + math.cos(t) * (a + 0.06), b + 0.04, z + math.sin(t) * (a + 0.06)) for a, b in prof], r * 0.022, 4)
        u = t + TAU / 16
        at_ = lambda q, w: (x + math.cos(u + w) * (math.cos(q) * r + 0.09), y + high * math.sin(q) + 0.07, z + math.sin(u + w) * (math.cos(q) * r + 0.09))  # noqa: E731
        k.poly(star, at_(0.28, 0), at_(0.62, 0.14), at_(1.02, 0), at_(0.62, -0.14))
        k.poly(gold, at_(0.44, 0), at_(0.62, 0.07), at_(0.82, 0), at_(0.62, -0.07))
    w = r * 0.13
    k.turned(gold, [(w * 1.4, y + high - 0.2), (w * 1.4, y + high + 0.4), (w, y + high + 0.5), (w, y + high + 2.6), (w * 1.4, y + high + 2.8), (w * 0.9, y + high + 3.6), (0.12, y + high + 4.6), (0.05, y + high + 6)], 10, (x, 0, z), angle=45)


def california():
    # The California Building, 1915: a wall of carved stone saints between plain walls, a dome in coloured tiles, a tower of 60 m in three tiers.
    k = Kit()
    wall, stone, pane, dark = tone("cb_wall", 0xD6CBB2), tone("cb_stone", 0xC9BB9C), glass(0x3D464B), tone("cb_dark", 0x332C26)
    blue, star, gold = tone("cb_tile", 0x35688A, 0.4), tone("cb_star", 0xE7D9A0, 0.4), tone("cb_gold", 0xD8A53A, 0.45)
    # A Greek cross under the dome, low rooms in its corners.
    for box, top in (((-21, 21, -9, 9), 17), ((-9, 9, -19, 19), 17), ((-16.5, 17, -14, 18.6), 9)):
        k.box(wall, (box[1] - box[0], top, box[3] - box[2]), ((box[0] + box[1]) / 2, 0, (box[2] + box[3]) / 2))
        for ax, az in SIDES:
            h = (box[3] - box[2]) / 2 if ax else (box[1] - box[0]) / 2
            F = facing((box[0] + box[1]) / 2 + ax * (box[1] - box[0]) / 2, (box[2] + box[3]) / 2 + az * (box[3] - box[2]) / 2, ax, az)
            ledge(k, stone, F, -h, h, top - 0.5, 0.7, 0.4)
            if top > 10 and ax != 1:
                laid(k, stone, lambda s, y, d=0.0, F=F: F(s, y, d + 0.1), -3.4, 3.4, 7, 15.4, 0, 2.4, 11.6, 7.6, 0.4, 10, (0.4, 0.25), pane, lift=0.1)
    k.turned(wall, [(9.6, 17), (9.6, 21.4), (10, 21.6), (10, 22)], 32, angle=25)
    for i in range(16):
        t = TAU * i / 16
        F = facing(math.cos(t) * 9.6, math.sin(t) * 9.6, math.cos(t), math.sin(t))
        k.box(pane, (1.1, 2.4, 0.2), (0, 18.2, 0), F)
        pinnacle(k, stone, (math.cos(t + 0.2) * 9.7, 21.8, math.sin(t + 0.2) * 9.7), 0.3, 1.8)
    tiled_dome(k, (0, 0), 9.4, 22, 9, blue, star, gold)
    for a in (-1, 1):
        for b in (-1, 1):
            tiled_dome(k, (a * 11.4, b * 12.4), 3, 9, 3, blue, star, gold, 14)
    # The front: saints in niches between carved columns, a great window, a curling head.
    F = facing(21, 0.5, 1, 0)
    k.box(stone, (13.6, 18.6, 1.6), (0, 0, 0.4), F)
    G = lambda s, y, d=0.0: F(s, y, d + 1.25)  # noqa: E731
    for e in (-1, 1):
        for s0, s1 in ((2.6, 6.6),):
            carved(k, stone, (lambda s, y, d=0.0, e=e: G(s, y, d)), e * s0 if e > 0 else -s1, e * s1 if e > 0 else -s0, 0.4, 18.2, 0.45, 12, e)
        for s in (2.9, 6.2):
            for y0, y1 in ((0.6, 8.2), (9.2, 16)):
                k.column(stone, G, e * s, 0.55, y0, y1, 0.34, 8)
        for y in (3, 11):
            k.box(dark, (1.3, 3.6, 0.2), (e * 4.55, y, 0.34), G)
            statue(k, stone, G(e * 4.55, y, 0.6), 2.9, math.atan2(0, 1))
    laid(k, stone, G, -2.6, 2.6, 0, 8.4, 0, 1.6, 4, 0, 0.8, 10, (0.5, 0.35), dark)
    laid(k, stone, G, -2.6, 2.6, 8.4, 16, 0, 1.7, 12.8, 9.2, 0.6, 10, (0.45, 0.3), pane)
    for y in (8.4, 16.4):
        ledge(k, stone, G, -7, 7, y, 0.7, 0.9)
    curls(k, stone, F, 7, 17.8, 25, 1.4)
    statue(k, stone, G(0, 17.6, 0.5), 3, math.atan2(0, 1))
    # The tower: plain to 28 m, then three tiers, each smaller and thicker with carving, a tiled cap and a ship for a vane.
    x, z = 13, -14.6
    w = 5
    for ax, az in SIDES:
        T = facing(x + ax * w, z + az * w, ax, az)
        k.poly(wall, T(-w, 0), T(w, 0), T(w, 28.4), T(-w, 28.4))
        for y in (12, 18):
            k.box(dark, (0.7, 1.5, 0.1), (0, y, 0.02), T)
        ledge(k, stone, T, -w - 0.5, w + 0.5, 27.6, 1.0, 0.7)
        for q, y0, y1, r in ((4.5, 28.6, 38.4, 1.6), (3.7, 38.8, 46, 1.2)):
            B = facing(x + ax * q, z + az * q, ax, az)
            k.arch(stone, B, -q, q, y0, y1, 0, r, y1 - 2.2 - r, y0 + 0.9, 0.9, 10, (0.4, 0.3), dark)
            for e in (-1, 1):
                carved(k, stone, B, *((r + 0.5, q) if e > 0 else (-q, -r - 0.5)), y0, y1 - 0.8, 0.3, 6, y0)
                for s in (r + 0.7, q - 0.2):
                    k.column(stone, B, e * s, 0.45, y0 + 0.4, y1 - 1, 0.27, 7)
            ledge(k, stone, B, -q - 0.6, q + 0.6, y1 - 0.8, 0.9, 0.8)
            k.turned(stone, [(0.5, 0), (1.5, 0.7), (1.6, 0.9)], 10, B(0, y0, 0.3), a0=0, a1=TAU)
            for i in range(9):
                t = math.pi * i / 8
                k.pipe(dark, [B(math.cos(t) * 1.5, y0 + 0.9, 0.3 + math.sin(t) * 1.5), B(math.cos(t) * 1.5, y0 + 1.9, 0.3 + math.sin(t) * 1.5)], 0.04, 4)
        for e in (-1, 1):
            pinnacle(k, stone, T(e * 4.4, 28.6, -0.6), 0.45, 3.4)
            pinnacle(k, stone, facing(x + ax * 4, z + az * 4, ax, az)(e * 3.6, 38.6, -0.5), 0.35, 2.8)
    k.turned(stone, [(3.2, 46), (3.2, 51.4), (3.6, 51.7), (3.6, 52.2), (3, 52.3)], 12, (x, 0, z), angle=25)
    for i in range(6):
        t = TAU * i / 6
        B = facing(x + math.cos(t) * 3.12, z + math.sin(t) * 3.12, math.cos(t), math.sin(t))
        k.arch(stone, B, -1.1, 1.1, 46.4, 51, 0, 0.75, 49, 46.8, 0.2, 7, (0.2, 0.15), dark)
        u = t + TAU / 12
        k.pipe(stone, [(x + math.cos(u) * 3.4, 46, z + math.sin(u) * 3.4), (x + math.cos(u) * 3.4, 51.6, z + math.sin(u) * 3.4)], 0.24, 6)
    tiled_dome(k, (x, z), 3.0, 52.2, 2.8, blue, star, gold, 14)
    k.pipe(dark, [(x - 0.9, 61, z), (x + 0.9, 61, z)], 0.08, 4)
    return k.node("california-building", 4.5, 0.46, 12)


def casa_del_prado():
    # Casa del Prado, 1915 and 1971: the grandest front on El Prado, twisted columns, a round window, curling gables, arcades on each hand.
    k = Kit()
    wall, stone, tile, pane, dark = tone("cp_wall", 0xDCCDB2), tone("cp_stone", 0xD2BE9C), tone("cp_tile", 0xB4694C), glass(0x465058), tone("cp_dark", 0x3A2F28)
    for box, top in (((-22, 15, -37, -20), 9.4), ((-17, 15, 22, 42), 9.4), ((8, 15, -20, 22), 9.4), ((-16, 8, -20, 4), 8.4)):
        x0, x1, z0, z1 = box
        k.box(wall, (x1 - x0, top, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
        hipped(k, tile, (x0 - 0.7, x1 + 0.7, z0 - 0.7, z1 + 0.7), top, top + 2.6, 3.2, tone("cp_flat", 0xA79C88))
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            n = max(1, round(2 * h / 5))
            for i in range(n):
                s = -h + (i + 0.5) * 2 * h / n
                k.box(stone, (1.7, 2.6, 0.12), (s, 5.6, 0), F)
                k.box(pane, (1.3, 2.2, 0.1), (s, 5.8, 0.06), F)
    # The arcade along El Prado.
    A = facing(22, 0, 1, 0)
    for s0, s1, n in ((-41, -10.5, 7), (10.5, 41, 7)):
        w = (s1 - s0) / n
        for i in range(n):
            a = s0 + i * w
            k.arch(wall, A, a, a + w, 0, 6, a + w / 2, w * 0.36, 2.9, 0, 0.8, 10, (0.25, 0.12))
            k.arch(dark, lambda s, y, d=0.0: A(s, y, d - 6.9), a + 0.8, a + w - 0.8, 0.1, 3.6, a + w / 2, 1.0, 2.2, 0.1, 0.05, 6, None, dark)
        k.poly(tile, A(s0, 6, 0.6), A(s1, 6, 0.6), A(s1, 8, -7), A(s0, 8, -7))
        k.poly(wall, A(s0, 5.9, 0), A(s0, 5.9, -7), A(s1, 5.9, -7), A(s1, 5.9, 0))
        k.box(tone("cp_floor", 0xB98F72), (s1 - s0, 0.12, 7), ((s0 + s1) / 2, 0, -3.5), A)
    # The great front.
    k.box(wall, (21, 14.6, 8), (0, 0, -3.6), A)
    F = lambda s, y, d=0.0: A(s, y, d + 0.45)  # noqa: E731
    for s, w, half in ((0, 6, 1.9), (-6.6, 5, 1.6), (6.6, 5, 1.6)):
        laid(k, stone, F, s - w / 2, s + w / 2, 0, 6.6, s, half, 3.4, 0, 1.2, 10, (0.45, 0.3), dark)
    for s in (-3.5, -2.6, 2.6, 3.5, -9.4, 9.4):
        twisted(k, stone, F, s, 0.9, 0, 8.4, 0.42)
    carved(k, stone, F, -10.2, 10.2, 6.6, 9, 0.5, 36)
    for s in (-3.05, 3.05):
        k.box(stone, (2.6, 1.2, 2.2), (s, 8.4, 0.8), F)
    carved(k, stone, F, -4.4, 4.4, 9, 15.4, 0.6, 18, 2)
    ring = [F(math.cos(TAU * i / 18) * 1.5, 12.2 + math.sin(TAU * i / 18) * 1.5, 0.75) for i in range(18)]
    k.poly(pane, *ring)
    k.pipe(stone, ring + ring[:1], 0.3, 6)
    for s in (-7.2, 7.2):
        k.box(stone, (2.4, 3.8, 0.5), (s, 9.6, 0.1), F)
        k.box(pane, (1.5, 2.9, 0.2), (s, 10, 0.3), F)
        carved(k, stone, F, s - 1.8, s + 1.8, 13.4, 15, 0.4, 8, s)
    curls(k, stone, lambda s, y, d=0.0: F(s, y, d), 5, 14.6, 21, 0.5)
    for e in (-1, 1):
        curls(k, stone, lambda s, y, d=0.0, e=e: F(s + e * 7.6, y, d), 2.9, 14.4, 18, 0.3)
    return k.node("casa-del-prado", 4.0, 0.47, 12)


def botanical():
    # The Botanical Building, 1915: a great dome and two long vaults of redwood laths, white arches at the door, a lily pond before it.
    k = Kit()
    wood, rib, white, pane, water, green = tone("bo_wood", 0x9A6A55), tone("bo_rib", 0x7D5546), tone("bo_white", 0xE3D3B8), glass(0x4C5A50), tone("bo_water", 0x4E7C78, 0.12), tone("bo_green", 0x4E7E43)
    # The vaults: laths along them, ribs over them, open between.
    for e in (-1, 1):
        for i in range(27):
            a = math.pi * i / 26
            x, y = math.cos(a) * 9.6, 4.4 + math.sin(a) * 7.2
            k.pipe(wood, [(x, y, e * 9), (x, y, e * 35.4)], 0.17, 4)
        for z in (9, 14.3, 19.6, 24.9, 30.2, 35.4):
            k.pipe(rib, [(math.cos(math.pi * i / 16) * 9.7, 4.4 + math.sin(math.pi * i / 16) * 7.3, e * z) for i in range(17)], 0.24, 5)
        for x in (-9.6, 9.6):
            k.box(white, (0.5, 1.2, 26.6), (x, 0, e * 22.2))
            for i in range(27):
                k.box(wood, (0.14, 3.4, 0.4), (x, 1.2, e * (9.2 + i)))
            k.box(rib, (0.5, 0.4, 26.6), (x, 4.3, e * 22.2))
        for i in range(19):
            s = -9 + i
            k.box(wood, (0.4, 4.4 + math.sqrt(max(0, 1 - (s / 9.6) ** 2)) * 7, 0.14), (s, 0, e * 35.4))
    # The dome.
    for i in range(40):
        t = TAU * i / 40
        k.pipe(rib if i % 5 == 0 else wood, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in [(9.6, 5)] + [(9.6 * math.cos(q), 9 + 9.4 * math.sin(q)) for q in (math.pi / 2 * j / 8 for j in range(8))] + [(1.2, 18.2)]], 0.24 if i % 5 == 0 else 0.13, 4)
    for q in range(9):
        r, y = 9.65 * math.cos(q * 0.16), 9 + 9.45 * math.sin(q * 0.16)
        k.pipe(rib, [(math.cos(TAU * j / 32) * r, y, math.sin(TAU * j / 32) * r) for j in range(33)], 0.13, 4, caps=False)
    k.turned(rib, [(1.6, 18), (1.6, 19.6), (2.2, 19.8), (1.5, 20.8), (0.3, 21.6), (0.05, 23)], 12, angle=40)
    # The white front: three tall arches on each face, a half-round of laths over them.
    for e in (1, -1):
        F = facing(e * 13, 0, e, 0)
        k.box(white, (26, 7.6, 3.6), (0, 0, -2.6), F)
        for s in (-7.4, 0, 7.4):
            k.arch(white, F, s - 3.7, s + 3.7, 0, 7.6, s, 2.2, 4, 0.2, 0.7, 12, (0.4, 0.2), pane)
        ledge(k, white, F, -13.4, 13.4, 7.4, 0.7, 0.6)
        for s in (-11.8, -3.7, 3.7, 11.8):
            k.turned(white, [(0.35, 8.1), (0.75, 8.8), (0.55, 9.4), (0.7, 9.6)], 8, F(s, 0, 0)[:3], angle=40)
        R = facing(e * 9.9, 0, e, 0)
        k.pipe(white, [R(math.cos(math.pi * i / 16) * 8.6, 8 + math.sin(math.pi * i / 16) * 8.6, 0) for i in range(17)], 0.6, 6)
        for i in range(16):
            s = -7.9 + i * 1.05
            k.box(wood, (0.42, math.sqrt(max(0.1, 8.4 ** 2 - s * s)), 0.14), (s, 8, -0.1), R)
    # Palms and ferns seen through the laths.
    for x, z, r, y in ((0, 0, 4.4, 5.6), (2, -18, 3.2, 4), (-2, 17, 3.4, 4), (1, 27, 2.6, 3), (-1, -28, 2.8, 3.2)):
        k.ball(green, r, (x, y, z), (1, 0.8, 1), 9, 6)
    # The near end of the pond.
    k.box(white, (1, 0.6, 13), (18, 0, 0))
    k.box(water, (52, 0.3, 12), (44, 0, 0))
    for z in (-6.4, 6.4):
        k.box(white, (52, 0.6, 0.8), (44, 0, z))
    lily = tone("bo_lily", 0x6E9A55)
    for i in range(34):
        t = i * 2.4
        k.turned(lily, [(0.55 + (i % 3) * 0.16, 0.34), (0, 0.36)], 9, (21 + (i * 7.3) % 46, 0, math.sin(t) * 5.2))
    return k.node("botanical-building", 3.5, 0.5, 10)


def organ():
    # The Spreckels Organ Pavilion, 1914: an organ in the open air under a tall carved arch, colonnades curving out on each hand.
    k = Kit()
    wall, stone, pipe, dark, tile = tone("sp_wall", 0xE2D8C2), tone("sp_stone", 0xD8C8A8), tone("sp_pipe", 0xC9B26A, 0.4, 0.5), tone("sp_dark", 0x3A2F28), tone("sp_tile", 0xA7604A)
    # +x is away from the seats; they are at -x.
    k.box(wall, (8.4, 17, 22), (-9.8, 0, -0.5))
    F = facing(-16.6, -0.5, -1, 0)
    k.arch(stone, F, -9, 9, 2, 19, 0, 6, 10.4, 2, 2.4, 16, (0.9, 0.5), dark)
    for i in range(23):
        s = -5.5 + i * 0.5
        h = 8 + 4.6 * math.cos(s * 0.27) ** 2 - (i % 4) * 0.5
        k.pipe(pipe, [F(s, 4.4, -1.5), F(s, 4.4 + h, -1.5)], 0.2, 7)
    k.box(stone, (12.4, 2.4, 0.8), (0, 2, -1), F)
    for e in (-1, 1):
        k.box(stone, (2.2, 17.6, 2.6), (e * 9.9, 0, 0.3), F)
        for s in (8.4, 11.2):
            k.column(stone, F, e * s, 2.2, 2, 14, 0.5, 10)
        cupola(k, tile, (-14, -0.5 + e * 9.6), 2, 20, 2.2, 0, stone, 1.6, stone, 12)
        k.box(stone, (4.4, 2.4, 4.4), (-14, 17.6, -0.5 + e * 9.6))
    ledge(k, stone, F, -11.6, 11.6, 16.6, 1.2, 1.6)
    curls(k, stone, F, 8.4, 18, 25.4, 0.6)
    k.box(stone, (30, 1.9, 9), (0, 0, 5), F)
    for i in range(5):
        k.box(stone, (28, 0.36, 0.7), (0, i * 0.36, 12.6 - i * 0.7), F)
    # The colonnades: two quarter rings, columns in pairs, a flat roof with a rail.
    for e in (-1, 1):
        pts = [(-14 + 20 * math.sin(t) ** 1.2, e * (11 + 27 * (t / (math.pi / 2)))) for t in (math.pi / 2 * i / 12 for i in range(13))]
        for i in range(12):
            (ax_, az_), (bx, bz) = pts[i], pts[i + 1]
            L = math.dist(pts[i], pts[i + 1])
            tx, tz = (bx - ax_) / L, (bz - az_) / L
            nx, nz = -tz * e, tx * e
            ox, oz = nx * 2.6, nz * 2.6
            k.add(stone, [(ax_ + a * ox, y, az_ + a * oz) for y in (7, 8.3) for a in (-1, 1)] + [(bx + a * ox, y, bz + a * oz) for y in (7, 8.3) for a in (-1, 1)], [(0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], 20)
            k.add(stone, [(ax_ + a * ox, y, az_ + a * oz) for y in (0, 1.1) for a in (-1, 1)] + [(bx + a * ox, y, bz + a * oz) for y in (0, 1.1) for a in (-1, 1)], [(2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], 20)
            for a in (-0.84, 0.84):
                k.column(stone, lambda s, y, d=0.0: (ax_ + a * ox + s, y, az_ + a * oz + d), 0, 0, 1.1, 7, 0.36, 8)
        x, z = pts[-1]
        mass(k, wall, stone, dark, (x - 3, x + 4, z - 4, z + 4), [(0, 8.6, "arch")], 7, 0.5, 0.8, tile, 1.4)
    return k.node("spreckels-organ", 4.5, 0.47, 12)


def depot():
    # Santa Fe Depot, 1915: a white mission for trains, a tall arch between two towers with domes of blue and gold tiles, red roofs, a long arcade.
    k = Kit()
    white, trim, tile, pane, dark, blue, gold = tone("sf_white", 0xE9E0CC), tone("sf_trim", 0xF3ECDC), tone("sf_tile", 0xB0603F), glass(0x5A6064), tone("sf_dark", 0x40332A), tone("sf_blue", 0x3C6C8C, 0.4), tone("sf_gold", 0xD9A238, 0.4)
    # The hall, a high middle under a pitched roof and low sides; the long wing for bags.
    k.box(white, (17, 13, 74), (0, 0, -29))
    gable(k, tile, (-9.6, 9.6, -66, 9), 13, 17.4, white, "z")
    for e in (-1, 1):
        k.box(white, (9, 7.4, 60), (e * 13.5, 0, -30))
        S = facing(e * 18, -30, e, 0)
        k.poly(tile, S(-30.6, 7.2, 0.9), S(30.6, 7.2, 0.9), S(30.6, 10, -9.6), S(-30.6, 10, -9.6))
        for i in range(10):
            s = -27 + i * 6
            laid(k, trim, lambda a, b, d=0.0, S=S: S(a, b, d + 0.12), s - 3, s + 3, 0, 6.6, s, 2.1, 3.2, 0.1, 0.5, 10, (0.3, 0.15), dark, lift=0.12)
        C = facing(e * 8.5, -30, e, 0)
        for i in range(12):
            k.box(pane, (2, 1.8, 0.16), (-30 + i * 5.4, 10.6, 0), C)
    for e in (-1, 1):
        A = facing(-4 + e * 13.4, 34, e, 0)
        for i in range(12):
            s = -29 + i * 4.9 + 2.45
            k.arch(white, A, s - 2.45, s + 2.45, 0, 6, s, 1.8, 3.2, 0, 0.7, 10, (0.25, 0.12))
    k.poly(tone("sf_floor", 0xA0644C), (-17, 0.1, 5), (9, 0.1, 5), (9, 0.1, 63), (-17, 0.1, 63))
    gable(k, tile, (-18.4, 10.4, 4, 64), 6, 11, white, "z")
    # The end that faces Broadway: a great arch, curling shoulders, the towers.
    F = facing(0, -72, 0, -1)
    k.box(white, (20, 14, 6.6), (0, 0, -5.6), F)
    k.arch(trim, lambda a, b, d=0.0: F(a, b, d + 0.5), -8.6, 8.6, 0, 14, 0, 6, 6.2, 0, 2.6, 18, (0.8, 0.4), pane)
    k.box(dark, (4, 3.8, 0.3), (0, 0, -1.7), F)
    for s in (-3, 0, 3):
        k.box(trim, (0.3, 11, 0.3), (s, 0, -1.8), F)
    for y in (4.2, 7.4):
        k.box(trim, (12, 0.35, 0.3), (0, y, -1.8), F)
    curls(k, white, F, 8, 13.4, 18.4, 0.5)
    for e in (-1, 1):
        x, z, w = e * 13.4, -69.4, 4.4
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            k.poly(white, T(-w, 0), T(w, 0), T(w, 15), T(-w, 15))
            laid(k, trim, lambda a, b, d=0.0, T=T: T(a, b, d + 0.1), -1.6, 1.6, 8.6, 13, 0, 0.8, 11, 9.2, 0.2, 8, (0.25, 0.15), dark, lift=0.1)
            ledge(k, trim, T, -w - 0.4, w + 0.4, 14.6, 0.7, 0.6)
            # The bell stage, chamfered, open on four sides.
            B = facing(x + ax * 3.5, z + az * 3.5, ax, az)
            k.arch(white, B, -2.6, 2.6, 15.2, 21.6, 0, 1.4, 18.6, 15.8, 1.0, 10, (0.35, 0.2), dark)
            ledge(k, trim, B, -3, 3, 21.2, 0.7, 0.6)
            q = facing(x + (ax - az) * 3.05, z + (ax + az) * 3.05, (ax - az) * 0.7071, (ax + az) * 0.7071)
            k.poly(white, q(-0.7, 15.2), q(0.7, 15.2), q(0.7, 21.6), q(-0.7, 21.6))
            pinnacle(k, trim, T(w - 0.6, 15.2, -0.6), 0.45, 2.6)
        k.turned(white, [(3.6, 21.8), (3.4, 22.2), (3.4, 23.2), (3.6, 23.4)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(gold, [(3.3 * math.cos(a), 23.4 + 3.3 * math.sin(a)) for a in (math.pi / 2 * i / 8 for i in range(8))] + [(0.5, 26.7)], 16, (x, 0, z), angle=50)
        for i in range(8):
            t = TAU * i / 8
            k.pipe(blue, [(x + math.cos(t) * (3.36 * math.cos(a)), 23.4 + 3.36 * math.sin(a), z + math.sin(t) * 3.36 * math.cos(a)) for a in (math.pi / 2 * j / 7 for j in range(7))], 0.24, 4)
        k.turned(trim, [(0.7, 26.6), (0.7, 27.8), (0.95, 28), (0.5, 28.6), (0.06, 29.6)], 8, (x, 0, z), angle=40)
    # The sign on the roof: blue, lit round its edge, nothing written on it.
    k.box(tone("sf_sign", 0x2B4B9A, 0.5), (0.4, 3.2, 15), (0, 18.6, -30))
    for e in (-1, 1):
        k.box(tone("sf_bulb", 0xF7EBC6, 0.3), (0.12, 0.2, 15), (e * 0.28, 18.7, -30))
        k.box(tone("sf_bulb", 0xF7EBC6, 0.3), (0.12, 0.2, 15), (e * 0.28, 21.5, -30))
    for z in (-36, -30, -24):
        k.pipe(dark, [(0, 17, z), (0, 18.7, z)], 0.14, 4)
    return k.node("santa-fe-depot", 5.0, 0.47, 10)


def coronado():
    # The Hotel del Coronado, 1888: white wood and red shingles round a garden court, a great cone of a turret over the ballroom by the sea.
    k = Kit()
    white, trim, red, pane = tone("hc_white", 0xEFEDE6), tone("hc_trim", 0xFAF9F4), tone("hc_red", 0xA3483D), glass(0x4D5860)
    rows = [(0, 4.4, "sq"), (4.4, 8, "sq"), (8, 11.6, "sq")]

    def wing(box, rise=7, along=None, three=rows):
        x0, x1, z0, z1 = box
        mass(k, white, trim, pane, box, three, 3.4, 0.36, 0.2, red, 0, lintels=False)
        top = three[-1][1]
        along = along or ("x" if x1 - x0 > z1 - z0 else "z")
        gable(k, red, (x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), top, top + rise, white, along)
        # Verandas, and dormers up the roof.
        for ax, az in ((0, 1), (0, -1)) if along == "x" else ((1, 0), (-1, 0)):
            half, deep = ((x1 - x0) / 2, (z1 - z0) / 2) if along == "x" else ((z1 - z0) / 2, (x1 - x0) / 2)
            F = facing((x0 + x1) / 2 + ax * deep, (z0 + z1) / 2 + az * deep, ax, az)
            for y in (4.4, 8):
                k.box(trim, (2 * half, 0.25, 1.7), (0, y - 0.25, 0.85), F)
                rail(k, trim, F, -half, half, y, 0.9, d=1.6, step=1.2)
            n = max(1, round(half / 2.6))
            for i in range(n + 1):
                k.box(trim, (0.2, top, 0.2), (mix(-half, half, i / n), 0, 1.6), F)
            m = max(1, round(half / 5))
            for i in range(m):
                s = mix(-half, half, (i + 0.5) / m)
                t = 0.32
                y, d = top + rise * t, -deep * t + 0.6
                k.box(white, (2.4, 2.2, 3), (s, y - 0.4, d - 1.3), F)
                k.box(pane, (1.4, 1.4, 0.12), (s, y, d + 0.2), F)
                for e in (-1, 1):
                    k.poly(red, F(s + e * 1.6, y + 1.7, d + 0.5), F(s, y + 3.1, d + 0.5), F(s, y + 3.1, d - 3.4), F(s + e * 1.6, y + 1.7, d - 3.4))
                k.poly(white, F(s - 1.4, y + 1.7, d + 0.22), F(s + 1.4, y + 1.7, d + 0.22), F(s, y + 3, d + 0.22))
    wing((48, 68, -24, 70))
    wing((-21, 48, 55, 70))
    wing((-35, -20, 0, 58))
    wing((-34, 32, -58, -42))
    wing((-50, -34, -24, 2), 6)
    wing((28, 52, -57, -40), 7)
    # The court.
    k.box(tone("hc_lawn", 0x6F9A4F), (66, 0.2, 90), (14, 0, 6))
    for x, z in ((0, 10), (26, 34), (22, -14), (-6, 38)):
        k.pipe(tone("hc_trunk", 0x8B7A62), [(x, 0, z), (x + 0.4, 9, z)], 0.3, 6)
        for i in range(12):
            t = TAU * i / 12
            k.pipe(tone("hc_palm", 0x4F7E3F), [(x + 0.4, 9, z), (x + 0.4 + math.cos(t) * 1.8, 9.9, z + math.sin(t) * 1.8), (x + 0.4 + math.cos(t) * 3.2, 8.6, z + math.sin(t) * 3.2)], [0.12, 0.24, 0.05], 4)

    def turret(x, z, r, wall, cone, windows, flag=True, broad_=1.18):
        k.turned(white, [(r, 0), (r, wall)], 20, (x, 0, z), angle=25)
        k.turned(red, [(r * broad_, wall - 0.3), (r * 0.62, wall + cone * 0.45), (0.12, wall + cone)], 20, (x, 0, z), angle=30)
        k.turned(trim, [(r, wall - 0.9), (r * broad_, wall - 0.35)], 20, (x, 0, z), angle=25)
        for y in windows:
            for i in range(int(TAU * r / 3)):
                t = TAU * i / int(TAU * r / 3)
                k.box(pane, (1.3, 2, 0.16), (0, y, 0), facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t)))
        if flag:
            k.pipe(trim, [(x, wall + cone - 0.4, z), (x, wall + cone + 4, z)], 0.08, 4)
            k.box(tone("hc_flag", 0xC23B3B), (1.8, 1.0, 0.05), (x + 0.9, wall + cone + 2.9, z))
    # The ballroom: a wide skirt of red, a cone with eyes in it, a gallery, a lantern with its own cap.
    x, z = 60, -45
    k.turned(white, [(21, 0), (21, 6.6)], 40, (x, 0, z), angle=25)
    for i in range(36):
        t = TAU * i / 36
        k.box(pane, (2.5, 3.8, 0.2), (0, 1.2, 0), facing(x + math.cos(t) * 21, z + math.sin(t) * 21, math.cos(t), math.sin(t)))
    k.turned(red, [(23, 6.2), (15.6, 10.4)], 40, (x, 0, z), angle=30)
    k.turned(white, [(15.6, 10.2), (15.6, 13.6)], 36, (x, 0, z), angle=25)
    for i in range(30):
        t = TAU * i / 30
        k.box(pane, (1.9, 2, 0.2), (0, 10.9, 0), facing(x + math.cos(t) * 15.6, z + math.sin(t) * 15.6, math.cos(t), math.sin(t)))
    k.turned(red, [(17, 13.3), (13.6, 16.6), (10, 21.6), (7.2, 26.4), (4.6, 30.8)], 36, (x, 0, z), angle=40)
    for ring_, (r, y, n) in enumerate(((13.2, 16.4, 12), (9.6, 21.4, 9))):
        for i in range(n):
            t = TAU * (i + ring_ * 0.5) / n
            F = facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t))
            k.box(white, (1.7, 1.7, 2), (0, y, -0.1), F)
            k.box(pane, (1.0, 1.0, 0.1), (0, y + 0.3, 0.95), F)
            for e in (-1, 1):
                k.poly(red, F(e * 1.2, y + 1.6, 1.1), F(0, y + 2.7, 1.1), F(0, y + 2.7, -2), F(e * 1.2, y + 1.6, -2))
    k.turned(white, [(4.6, 30.6), (5.6, 31.2), (5.6, 31.7), (3.6, 31.7), (3.6, 35.4)], 16, (x, 0, z), angle=25)
    for i in range(12):
        t = TAU * i / 12
        k.box(pane, (1.2, 2.2, 0.16), (0, 32.4, 0), facing(x + math.cos(t) * 3.56, z + math.sin(t) * 3.56, math.cos(t), math.sin(t)))
        k.pipe(trim, [(x + math.cos(t) * 5.4, 31.7, z + math.sin(t) * 5.4), (x + math.cos(t) * 5.4, 32.7, z + math.sin(t) * 5.4)], 0.06, 4)
    k.pipe(trim, [(x + math.cos(TAU * i / 20) * 5.4, 32.7, z + math.sin(TAU * i / 20) * 5.4) for i in range(21)], 0.07, 4)
    k.turned(red, [(4.7, 35.1), (2.2, 39), (0.12, 44)], 18, (x, 0, z), angle=30)
    k.pipe(trim, [(x, 43.6, z), (x, 49, z)], 0.09, 4)
    k.box(tone("hc_flag", 0xC23B3B), (2.6, 1.5, 0.05), (x + 1.3, 47.4, z))
    # The smaller turrets, and the round drawing rooms at the front corner.
    turret(-62, 14, 17, 9.4, 12, (1.4, 5.6), False, 1.1)
    turret(-46, -6, 4.4, 17, 9, (1.4, 5.4, 9.4, 13.4))
    turret(-27, 52, 4.6, 16, 9, (1.4, 5.4, 9.4, 13))
    turret(-26, -51, 4.6, 19, 10, (1.4, 5.4, 9.4, 15.4))
    turret(59, 66, 4.8, 15, 9, (1.4, 5.4, 9.4))
    return k.node("hotel-del-coronado", 7.0, 0.48, 9)


def convention():
    # The Convention Center, 1989 and 2001: a third of a mile of glass vault behind raked concrete fins, white tents along its roof.
    k = Kit()
    concrete, pane, frame, sail, deck = tone("cv_concrete", 0xC4B9A3), glass(0x5E8E8C), tone("cv_frame", 0xE3E0D6), tone("cv_sail", 0xF7F6F0, 0.6), tone("cv_deck", 0xB5AB97)
    x0, x1, z0, z1 = -56, 74, -262, 246
    k.box(concrete, (x1 - x0, 19, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
    k.poly(deck, (x0, 19.1, z0), (x1, 19.1, z0), (x1, 19.1, z1), (x0, 19.1, z1))
    # The street side: a quarter round of green glass over the doors.
    for a, b in ((x1, 1), (x0, -1)):
        rows = [[(a + b * r, y, z) for z in (z0 + i * (z1 - z0) / 56 for i in range(57))] for r, y in ((22, 5.4), (21.4, 9), (18.6, 13.4), (13.4, 17.6), (6, 20.4), (0, 21.2))]
        k.grid(pane, rows, angle=50)
        k.box(concrete, (22, 5.4, z1 - z0), (a + b * 11, 0, (z0 + z1) / 2))
        for i in range(57):
            z = z0 + i * (z1 - z0) / 56
            k.pipe(frame, [(p[0] + b * 0.1, p[1] + 0.1, p[2]) for p in (row[i] for row in rows)], 0.16, 4, caps=False)
        for j in (1, 2, 3, 4):
            k.pipe(frame, [rows[j][0], rows[j][-1]], 0.18, 4)
        # The fins: a raked leg up to a tall point, a strut back to the wall.
        n = 25
        for i in range(n):
            z = mix(z0 + 8, z1 - 8, i / (n - 1))
            if b > 0 and abs(i - 12) < 1:
                continue
            for s in (-0.9, 0.9):
                P = lambda r, y: (a + b * r, y, z + s)  # noqa: E731,B023
                k.poly(concrete, P(29, 0), P(26, 0), P(5, 27.4), P(5, 31))
                k.poly(concrete, P(5, 31), P(5, 27.4), P(2.4, 19), P(0, 19))
                k.poly(concrete, P(23.4, 5.4), P(23.4, 7.4), P(2, 20.4), P(2, 18.6))
            for (r0, y0), (r1, y1) in (((29, 0), (5, 31)), ((26, 0), (5, 27.4)), ((5, 31), (0, 19)), ((23.4, 7.4), (2, 20.4))):
                k.poly(concrete, (a + b * r0, y0, z - 0.9), (a + b * r1, y1, z - 0.9), (a + b * r1, y1, z + 0.9), (a + b * r0, y0, z + 0.9))
        for z in (z0 + 30, z0 + 150, z1 - 150, z1 - 30):
            k.box(pane, (0.4, 4, 26), (a + b * 22.2, 0.3, z))
    # The sails: peaks of white cloth in a double row over an open hall.
    n = 10
    for i in range(n):
        z = -122 + i * 13.4
        for x in (-14, 28):
            rim = [(x + a * 21, 25.4 + (0 if abs(a) + abs(b) > 1.5 else -1.2), z + b * 6.7) for a, b in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]
            mid = [(mix(p[0], x, 0.62), mix(p[1], 34, 0.42), mix(p[2], z, 0.62)) for p in rim]
            tip = [(mix(p[0], x, 0.96), 37.4, mix(p[2], z, 0.96)) for p in rim]
            k.grid(sail, [rim, mid, tip], True, 60)
            k.pipe(frame, [(x, 19, z), (x, 39.4, z)], 0.32, 6)
            for j in (0, 2, 4, 6):
                k.pipe(frame, [rim[j], (rim[j][0], 19, rim[j][2])], 0.22, 5)
    return k.node("san-diego-convention-center", 12.0, 0.52, 7, broad=True)


def library():
    # The Central Library, 2013: concrete arches and glass, a dome of open steel leaves over the reading room at the top.
    k = Kit()
    concrete, pale, pane, steel, dark = tone("li_concrete", 0xC6BFAF), tone("li_pale", 0xDDD8CA), glass(0x4C6C78), tone("li_steel", 0xBCC2C2, 0.45, 0.4), tone("li_dark", 0x4A4C4C)
    sq = [(0, 6.4, "sq")] + [(6.4 + i * 4.8, 11.2 + i * 4.8, "sq") for i in range(7)]
    mass(k, concrete, pale, pane, (-18, 21, -44, 34), sq, 6.4, 0.62, 0.6, dark, 1.2)
    mass(k, concrete, pale, pane, (21, 34, -36, 14), sq[:5], 6.4, 0.62, 0.6, dark, 1.2)
    mass(k, concrete, pale, pane, (-34, -18, 3, 23), sq[:7], 6.4, 0.5, 0.6, dark, 1.2)
    mass(k, concrete, pale, pane, (-26, -18, -37, -18), sq[:4], 6.4, 0.5, 0.6, dark, 1.2)
    # The arches on each front.
    for F, h in ((facing(34, -11, 1, 0), 26), (facing(1, -44, 0, -1), 40), (facing(-18, -30, -1, 0), 40)):
        k.arch(pale, lambda s, y, d=0.0, F=F: F(s, y, d + 0.8), -9, 9, 0, h - 2, 0, 7, h * 0.44, 0, 1.2, 18, (0.9, 0.4), pane)
    # The reading room, three floors of glass, and the dome's eight great leaves of lattice, open to the wind.
    c = (1, 13)
    k.turned(pane, [(14, 40), (14, 53)], 32, (c[0], 0, c[1]), angle=25)
    k.turned(pale, [(17, 40), (17, 41), (0, 41)], 32, (c[0], 0, c[1]), angle=25)
    k.turned(pale, [(14.6, 53), (14.6, 54), (0, 54.6)], 32, (c[0], 0, c[1]), angle=25)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(pale, [(c[0] + math.cos(t) * 14.1, 41, c[1] + math.sin(t) * 14.1), (c[0] + math.cos(t) * 14.1, 53, c[1] + math.sin(t) * 14.1)], 0.2, 5)
    R, foot, high = 21.5, 34, 33
    for leaf in range(8):
        t0 = TAU * leaf / 8
        at = lambda u, v: (lambda q, w: (c[0] + math.cos(t0 + w) * R * math.cos(q) ** 0.85, foot + high * math.sin(q), c[1] + math.sin(t0 + w) * R * math.cos(q) ** 0.85))(0.06 + v * 1.16, (u - 0.5) * TAU / 8 * (0.94 - 0.5 * v ** 3))  # noqa: E731,B023
        for e in (0, 1):
            k.pipe(steel, [at(e, j / 10) for j in range(11)], 0.42, 5)
        k.pipe(steel, [at(0.5, j / 10) for j in range(11)], 0.3, 5)
        for j in range(11):
            k.pipe(steel, [at(0, j / 10), at(0.5, j / 10), at(1, j / 10)], 0.2, 4)
        for j in range(10):
            a, b = ((0, 0.5), (1, 0.5)) if j % 2 else ((0.5, 0), (0.5, 1))
            for p, q in (a, b):
                k.pipe(steel, [at(p, j / 10), at(q, (j + 1) / 10)], 0.13, 4, caps=False)
    return k.node("san-diego-library", 7.0, 0.5, 9, broad=True)


def county():
    # The County Administration Building, 1938: pale plaster by the harbour, red tiles, a stepped tower, the Guardian of Water in granite before it.
    k = Kit()
    wall, trim, tile, pane, bronze, blue = tone("cy_wall", 0xE0CBB0), tone("cy_trim", 0xEFE0C8), tone("cy_tile", 0xB4623F), glass(0x47535A), tone("cy_bronze", 0x5E6F66, 0.6, 0.3), tone("cy_blue", 0x3F7C96, 0.4)
    four = [(0, 5, "sq"), (5, 9, "sq"), (9, 13, "sq"), (13, 17, "sq")]
    for e in (-1, 1):
        a, b = sorted((e * 10, e * 49))
        mass(k, wall, trim, pane, (8, 30, a, b), four, 3.9, 0.4, 0.6, tile, 0)
        hipped(k, tile, (7, 31, a - 1, b + 1), 17, 21.4)
        a, b = sorted((e * 49, e * 69))
        mass(k, wall, trim, pane, (8, 38, a, b), four[:3], 3.9, 0.4, 0.5, tone("cy_flat", 0xB9AB95), 1.4)
        a, b = sorted((e * 49, e * 83))
        mass(k, wall, trim, pane, (-37, -21, a, b), four[:3], 3.9, 0.4, 0.5, tone("cy_flat", 0xB9AB95), 1.4)
        k.box(wall, (29, 8, 16), (-6.5, 0, e * 57))
    # The tower, three steps in, long windows between piers, a crown of coloured tiles.
    for (x0, x1, h), y0, y1 in (((6, 32, 11), 0, 20), ((8.6, 29.4, 8.8), 20, 24.6), ((10.4, 27.6, 7.4), 24.6, 42), ((12, 26, 6), 42, 46)):
        cx, hx = (x0 + x1) / 2, (x1 - x0) / 2
        for ax, az in SIDES:
            half, at = (h, hx) if ax else (hx, h)
            F = facing(cx + ax * at, az * at, ax, az)
            k.poly(wall, F(-half, y0), F(half, y0), F(half, y1), F(-half, y1))
            ledge(k, trim, F, -half - 0.2, half + 0.2, y1 - 0.4, 0.5, 0.3)
            if y0 == 24.6:
                for s in (-3.4, 0, 3.4):
                    for j in range(4):
                        k.box(pane, (1.7, 3, 0.14), (s, 26 + j * 3.6, 0.02), F)
                        k.box(bronze, (1.7, 0.6, 0.18), (s, 29 + j * 3.6, 0.02), F)
                for s in (-5.1, -1.7, 1.7, 5.1):
                    k.box(trim, (0.9, 16, 0.5), (s, 25, 0.2), F)
            if y0 == 42:
                k.box(blue, (2 * half - 2, 1.2, 0.12), (0, 43.4, 0.04), F)
        k.poly(trim, (x0, y1, -h), (x1, y1, -h), (x1, y1, h), (x0, y1, h))
    for e, x in ((1, 32), (-1, 6)):
        F = facing(x, 0, e, 0)
        laid(k, trim, lambda s, y, d=0.0, F=F: F(s, y, d + 0.6), -6, 6, 0, 14, 0, 3.4, 7.4, 0.5, 0.8, 14, (0.6, 0.35), bronze, lift=0.6)
        for i in range(-3, 4):
            k.pipe(blue, [F(0, 7.4, 0.2), F(math.sin(i * 0.45) * 3.2, 7.4 + math.cos(i * 0.45) * 3.2, 0.2)], 0.08, 4)
        k.box(trim, (9, 0.5, 3), (0, 0, 1.5), F)
    # The Guardian: a woman with a jar on her shoulder, on a tall round fountain.
    x = 58
    stone = tone("cy_granite", 0xA8A49B)
    k.turned(blue, [(5, 0), (5, 0.8), (4.6, 0.8), (4.6, 0.5), (0, 0.5)], 20, (x, 0, 0), angle=25)
    k.turned(stone, [(2.4, 0.4), (2.1, 2.4), (1.5, 2.8), (1.5, 3.4), (0, 3.4)], 12, (x, 0, 0), angle=30)
    statue(k, stone, (x, 3.4, 0), 4, math.atan2(0, 1))
    k.turned(stone, [(0.2, 6.6), (0.46, 6.9), (0.44, 7.4), (0.24, 7.7), (0.3, 7.9)], 10, (x, 0, 0.62), angle=50)
    return k.node("san-diego-county-building", 6.0, 0.48, 10)


def midway():
    # USS Midway, 1945: an aircraft carrier 300 m long, grey, an angled deck, the island on the north side, old jets on top.
    k = Kit()
    grey, deck, line, dark, red, pale = tone("mw_grey", 0x9BA3A8), tone("mw_deck", 0x54575A), tone("mw_line", 0xE6E4DA), tone("mw_dark", 0x33383C), tone("mw_red", 0x7E3A34), tone("mw_pale", 0xC3C9CC)
    # Bow at -z. The hull, flaring up to the deck.
    stations = [(-147, 1.2, 5), (-128, 5.4, 11), (-100, 11, 15), (-60, 14.6, 17), (0, 15.4, 17.4), (60, 15.2, 17.4), (110, 13, 16.6), (138, 9.6, 15.6), (145, 8.2, 15)]
    for m, y0, y1, a, b in ((red, -2, 1.0, 0.0, 0.12), (grey, 1.0, 14, 0.12, 1)):
        rows = [[(e * mix(p, q, t ** 1.5) + 3, mix(-2, 14, (y - -2) / 16), z) for z, p, q in stations] for e in (1,) for t, y in ((mix(a, b, i / 5), mix(y0, y1, i / 5)) for i in range(6))]
        k.grid(m, rows, angle=50)
        rows = [[(-e * mix(p, q, t ** 1.5) + 3, mix(-2, 14, (y - -2) / 16), z) for z, p, q in stations] for e in (1,) for t, y in ((mix(a, b, i / 5), mix(y0, y1, i / 5)) for i in range(6))]
        k.grid(m, rows, angle=50)
    k.poly(grey, (3 - 8.2, -2, 145), (3 + 8.2, -2, 145), (3 + 15, 14, 145), (3 - 15, 14, 145))
    # The flight deck: its outline from the map.
    plan = ccw([(-11, -146), (15, -146), (22, -69), (38, -61), (39, -35), (30, -28), (32, 9), (36, 22), (40, 30), (40, 59), (32, 66), (33, 92), (28, 98), (28, 111), (36, 145), (-4, 150), (-12, 118), (-29, 107), (-30, 77), (-22, 58), (-39, -24), (-40, -49), (-13, -76)])
    prism(k, grey, plan, 14.6, 17.4, deck)
    k.poly(grey, *[(x, 14.6, z) for x, z in plan[::-1]])
    stripe = lambda a, b, w, m=line: k.poly(m, *[(p[0] + s * (b[1] - a[1]) / math.dist(a, b) * w / 2, 17.46, p[1] - s * (b[0] - a[0]) / math.dist(a, b) * w / 2) for p, s in ((a, 1), (b, 1), (b, -1), (a, -1))])  # noqa: E731
    stripe((2, 138), (-26, -44), 0.9)
    stripe((14, 138), (-13, -58), 0.5)
    stripe((-10, 104), (-34, -40), 0.5)
    for x in (-5, 9):
        stripe((x, -140), (x, -72), 0.4)
        stripe((x + 1.2, -140), (x + 1.2, -72), 0.4)
    for i in range(12):
        z = 128 - i * 14
        stripe((mix(2, -26, (138 - z) / 182), z), (mix(2, -26, (138 - z + 6) / 182), z - 6), 1.6)
    # Sponsons and galleries under the edge, both sides.
    for e, x, zs in ((1, 30, (-52, -20, 20, 48, 84)), (-1, -30, (-40, -10, 30, 62, 92))):
        for z in zs:
            k.box(grey, (12, 4, 20), (x - e * 3, 10.8, z))
            for i in range(8):
                k.box(dark, (0.2, 1.4, 1.2), (x + e * 3.05, 12, z - 8 + i * 2.3))
    for z in (-44, 8, 74):
        k.box(dark, (0.4, 7, 17), (21.4, 5, z))
    # The island.
    k.box(grey, (9, 9, 38), (27, 17.4, 0))
    k.box(grey, (8, 5, 26), (27, 26.4, -3))
    k.box(grey, (9.6, 3.2, 14), (27, 31.4, -8))
    k.box(grey, (7, 3, 9), (27, 34.6, -7))
    for y, x, w, z, l in ((28, 27, 8.1, -3, 24), (32.4, 27, 9.7, -8, 13)):
        k.box(dark, (w, 1.2, l), (x, y, z))
    k.box(dark, (6, 9, 9), (27, 31.4, 7), taper=0.9)
    for a, b in (((25, 37, -8), (27, 58, -5)), ((29, 37, -8), (27, 58, -5)), ((27, 37, -1), (27, 58, -5))):
        k.pipe(pale, [a, b], 0.3, 5)
    for y, w in ((44, 9), (50, 7), (55, 5)):
        k.box(pale, (w, 0.3, 1), (27, y, -6))
        k.box(pale, (1, 0.3, w), (27, y, -6))
    k.poly(grey, *[(27 + math.cos(TAU * i / 14) * 3.4, 41.4 + math.sin(TAU * i / 14) * 2.2, -11.6) for i in range(14)])
    k.pipe(pale, [(27, 58, -5), (27, 63, -5)], 0.12, 4)
    k.box(line, (0.12, 4, 3.6), (31.6, 20.6, 10))
    # Aeroplanes, parked.
    def jet(x, z, turn, m, wing=1.0):
        c, s = math.cos(turn), math.sin(turn)
        P = lambda a, y, b: (x + a * c - b * s, 17.46 + y, z + a * s + b * c)  # noqa: E731
        k.pipe(m, [P(-7.6, 1.9, 0), P(-6, 2, 0), P(-2, 2.1, 0), P(4, 2.1, 0), P(7, 2.2, 0)], [0.1, 0.6, 0.95, 0.95, 0.55], 8)
        k.ball(dark, 0.6, P(-3.6, 2.9, 0), (1.5, 0.7, 0.8), 8, 5)
        for e in (-1, 1):
            k.add(m, [P(-1.4, 2, e * 0.8), P(2.2, 2.2, e * 5.8 * wing), P(4, 2.2, e * 5.8 * wing), P(3.6, 2, e * 0.8)], [(0, 1, 2, 3), (3, 2, 1, 0)], 20)
            k.add(m, [P(4.8, 2.4, e * 0.4), P(6.8, 2.5, e * 2.5), P(7.6, 2.5, e * 2.5), P(7.4, 2.4, e * 0.4)], [(0, 1, 2, 3), (3, 2, 1, 0)], 20)
            k.pipe(dark, [P(1.6, 0, e * 1.6), P(1.6, 2, e * 1.4)], 0.13, 4)
        k.add(m, [P(3.6, 3, 0), P(6.6, 5.6, 0), P(7.6, 5.6, 0), P(7.4, 2.8, 0)], [(0, 1, 2, 3), (3, 2, 1, 0)], 20)
        k.pipe(dark, [P(-5, 0, 0), P(-5, 2, 0)], 0.12, 4)
    light, navy, white = tone("mw_jet", 0xD3D8DB, 0.5), tone("mw_navy", 0x2E3E5C, 0.5), tone("mw_white", 0xEDEEEA, 0.5)
    for i, (x, z, t) in enumerate(((-6, -128, 1.57), (8, -124, 1.57), (-5, -106, 1.57), (9, -102, 1.57), (-4, -84, 1.7), (11, -80, 1.4), (30, 40, 2.6), (30, 54, 2.6), (24, 72, 2.8), (24, 88, 2.8), (22, 106, 2.9), (24, 124, 2.8), (28, -44, 0.6), (30, -56, 0.6), (-18, 88, 0.4), (-14, 104, 0.4))):
        jet(x, z, t, (light, navy, white)[i % 3], 0.8 if i % 2 else 1.0)
    return k.node("uss-midway", 9.0, 0.5, 8, broad=True)


def star_of_india():
    # Star of India, 1863: an iron barque, black over red, three masts, sails half set.
    k = Kit()
    black, red, white, wood, sail, rope, deck = tone("si_black", 0x26282B, 0.6), tone("si_red", 0xA83A2C, 0.7), tone("si_white", 0xE9E6DC), tone("si_wood", 0xB9854E), tone("si_sail", 0xEDE7D6, 0.9), tone("si_rope", 0x5B5146), tone("si_deck", 0xA68A62)
    # Bow at -x.
    st = [(-32, 0.12, 0.3, 6.4), (-28, 1.1, 2.6, 5.7), (-22, 2.6, 4.2, 5), (-10, 4, 5, 4.5), (6, 4.2, 5, 4.4), (20, 3.4, 4.7, 4.7), (28, 1.6, 4, 5.4), (32, 0.4, 3.2, 6)]
    for e in (-1, 1):
        for m, lo, hi in ((red, 0, 0.36), (black, 0.36, 1), (white, 1.0, 1.08)):
            rows = [[(x, mix(-1.2, top, t), e * mix(a, b, min(1, t) ** 0.6)) for x, a, b, top in st] for t in (mix(lo, hi, i / 4) for i in range(5))]
            k.grid(m, rows, angle=60)
    k.poly(black, *[(32, mix(-1.2, 6, t), e * mix(0.4, 3.2, t ** 0.6)) for e, t in ((-1, 0), (1, 0), (1, 0.4), (1, 1), (-1, 1), (-1, 0.4))])
    k.poly(deck, *[(x, top - 0.9, b * 0.96) for x, a, b, top in st], *[(x, top - 0.9, -b * 0.96) for x, a, b, top in st[::-1]])
    for x, l, h in ((22, 9, 2.2), (-3, 5, 1.8), (-17, 4, 1.8)):
        k.box(white, (l, h, 4), (x, 3.6, 0))
        k.box(wood, (l + 0.3, 0.2, 4.3), (x, 3.6 + h, 0))
    # The bowsprit, the masts and their yards.
    k.pipe(wood, [(-29, 6, 0), (-46, 11, 0)], [0.42, 0.16], 6)
    for x, h, square in ((-15, 38, True), (3, 39.5, True), (20, 31, False)):
        k.pipe(wood, [(x, 3, 0), (x + 0.6, h * 0.62, 0), (x + 1, h, 0)], [0.42, 0.32, 0.1], 7)
        k.box(wood, (1.8, 0.2, 2.8), (x + 0.4, h * 0.42, 0))
        if square:
            for j, (y, w) in enumerate(((12, 11.4), (17, 9.8), (20.4, 9), (24.6, 7.4), (28.4, 6), (32, 4.6))):
                k.pipe(wood, [(x - 0.2, y, -w), (x - 0.5, y, 0), (x - 0.2, y, w)], [0.09, 0.22, 0.09], 5)
                if j in (0, 2):
                    drop = (6.6, 3)[j == 2]
                    rows = [[(x - 0.6 - math.sin(t * math.pi) * 1.3 - q * 0.2, y - 0.1 - t * drop, mix(-w * 0.92, w * 0.92, q0)) for q0 in (i / 8 for i in range(9)) for q in (abs(q0 - 0.5),)] for t in (i / 5 for i in range(6))]
                    k.grid(sail, rows, angle=60)
                else:
                    k.pipe(sail, [(x - 0.3, y + 0.25, -w * 0.9), (x - 0.5, y + 0.3, 0), (x - 0.3, y + 0.25, w * 0.9)], 0.24, 5)
        else:
            k.pipe(wood, [(x, 7, 0), (x + 12, 8.4, 0)], [0.2, 0.1], 5)
            k.pipe(wood, [(x, 17, 0), (x + 8, 21, 0)], [0.17, 0.08], 5)
            k.poly(sail, (x + 0.4, 7.4, 0), (x + 11.4, 8.8, 0), (x + 7.6, 20.4, 0), (x + 0.4, 16.8, 0))
        for e in (-1, 1):
            for i in range(4):
                k.pipe(rope, [(x + i * 0.9, 4.6, e * 4.9), (x + 0.5, h * 0.43, e * 0.8)], 0.045, 3, caps=False)
            for i in range(9):
                t = i / 10
                k.pipe(rope, [(mix(x, x + 0.5, t), mix(4.6, h * 0.43, t), e * mix(4.9, 0.8, t)), (mix(x + 2.7, x + 0.5, t), mix(4.6, h * 0.43, t), e * mix(4.9, 0.8, t))], 0.03, 3, caps=False)
            k.pipe(rope, [(x + 4, 4.6, e * 4.8), (x + 1, h * 0.94, 0)], 0.045, 3, caps=False)
    for a, b in (((-45, 10.8, 0), (-14.2, 36, 0)), ((-40, 9.2, 0), (-14.4, 27, 0)), ((-34, 7.6, 0), (-14.6, 17, 0)), ((-14, 37, 0), (3.6, 28, 0)), ((4, 38, 0), (20.6, 20, 0)), ((21, 30, 0), (31, 6, 0))):
        k.pipe(rope, [a, b], 0.05, 3, caps=False)
    for a, b, c in (((-40, 9.8, 0), (-17, 25.6, 0), (-19, 10.4, 0)), ((-1, 9, 0), (-13, 10, 0), (0, 24, 0)), ((17, 8, 0), (5, 9, 0), (18.6, 21, 0))):
        k.add(sail, [a, b, c], [(0, 1, 2), (2, 1, 0)], 20)
    stars_and_stripes(k, (31.4, 6, 0), 5, w=2.4, t=1.4)
    return k.node("star-of-india", 4.0, 0.5, 10)


def loma():
    # The Old Point Loma Lighthouse, 1855: a white cottage with the light growing out of its roof, a green lantern, a picket fence.
    k = Kit()
    white, roof, green, pane, dark = tone("pl_white", 0xF1EFE8), tone("pl_roof", 0x6B6A66), tone("pl_green", 0x5E8276, 0.7), glass(0x9DB2B4), tone("pl_dark", 0x3B4644)
    k.box(white, (6.6, 5.6, 12), (0, 0, 0))
    gable(k, roof, (-3.9, 3.9, -6.3, 6.3), 5.5, 8.6, white, "z")
    k.box(white, (3, 3.4, 4), (-4.6, 0, -1))
    k.poly(roof, (-6.3, 3.3, -3.2), (-3.2, 4.4, -3.2), (-3.2, 4.4, 1.2), (-6.3, 3.3, 1.2))
    for z in (-5.7, 5.7):
        k.box(white, (1.3, 10, 0.8), (0, 0, z))
    for e in (-1, 1):
        F = facing(e * 3.3, 0, e, 0)
        for s in (-4, 0, 4):
            for y in ((1, 3.6) if e > 0 else (3.6,)):
                if (s, y) != (0, 1):
                    k.box(dark, (1.1, 1.4, 0.1), (s, y, 0), F)
                    k.box(white, (0.07, 1.4, 0.12), (s, y, 0.03), F)
        for s in (-1.4, 1.4):
            k.box(dark, (0.8, 1.1, 0.1), (s, 3.6, 0), facing(0, e * 6, 0, e))
    k.box(dark, (1.1, 2.2, 0.16), (0, 0.4, 0), facing(3.3, 0, 1, 0))
    k.turned(white, [(1.75, 0), (1.55, 10), (1.95, 10.4), (2.3, 10.6), (2.3, 10.8), (1.5, 10.8)], 18, angle=25)
    k.turned(pane, [(1.25, 10.8), (1.25, 12.8)], 12, angle=25)
    k.turned(green, [(1.35, 10.8), (1.35, 11.4)], 12, angle=25)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(green, [(math.cos(t) * 1.28, 11.2, math.sin(t) * 1.28), (math.cos(t) * 1.28, 12.9, math.sin(t) * 1.28)], 0.05, 4)
        k.pipe(dark, [(math.cos(t) * 2.2, 10.8, math.sin(t) * 2.2), (math.cos(t) * 2.2, 11.8, math.sin(t) * 2.2)], 0.035, 4)
    for y in (11.3, 11.8):
        k.pipe(dark, [(math.cos(TAU * i / 20) * 2.2, y, math.sin(TAU * i / 20) * 2.2) for i in range(21)], 0.035, 4)
    k.turned(green, [(1.5, 12.8), (1.3, 13.4), (0.8, 13.9), (0.25, 14.2), (0.3, 14.5), (0.04, 14.8)], 14, angle=45)
    k.pipe(dark, [(0, 14.6, 0), (0, 16.4, 0)], 0.03, 4)
    k.ball(tone("pl_lens", 0xFFF1C4, 0.2), 0.55, (0, 11.8, 0), segs=9, rings=6)
    for a, b in (((13, -11), (13, 11)), ((-9, 11), (13, 11)), ((-9, -11), (13, -11))):
        L = math.dist(a, b)
        for i in range(int(L / 0.42)):
            t = i * 0.42 / L
            if a == (13, -11) and abs(t - 0.5) < 0.06:
                continue
            k.box(white, (0.12, 1.0, 0.12), (mix(a[0], b[0], t), 0, mix(a[1], b[1], t)))
        for y in (0.3, 0.75):
            k.pipe(white, [(a[0], y, a[1]), (b[0], y, b[1])], 0.05, 4)
    return k.node("old-point-loma-lighthouse", 3.0, 0.5, 14)


def gaslamp_arch():
    # The arch over Fifth Avenue: a green band across the street between two iron posts, a gold plate on top, lamps of five globes.
    k = Kit()
    iron, green, gold, lamp, red = tone("gl_iron", 0x2F3331, 0.6), tone("gl_green", 0x1F5A46, 0.6), tone("gl_gold", 0xD8A83E, 0.45, 0.4), tone("gl_lamp", 0xFFF1C6, 0.3), tone("gl_red", 0x8E3B2F)
    half = 9.4
    F = facing(0, 0, 1, 0)
    arc = lambda s: 6.9 + 1.7 * (1 - (s / half) ** 2)  # noqa: E731
    pts = [mix(-half, half, i / 20) for i in range(21)]
    for d in (0.35, -0.35):
        k.grid(green, [[F(s, arc(s), d) for s in pts], [F(s, arc(s) + 0.95, d) for s in pts]], angle=20)
        for o in (0, 0.95):
            k.pipe(gold, [F(s, arc(s) + o, d) for s in pts], 0.07, 5)
        for i in range(41):
            s = mix(-half + 0.4, half - 0.4, i / 40)
            if abs(s) > 0.8:
                k.ball(lamp, 0.075, F(s, arc(s) + 0.48, d * 1.15), segs=5, rings=3)
        # The plate, a lamp drawn on it.
        plate = [(-2.3, 9.5), (-2.0, 10.4), (-1.2, 10.7), (-0.8, 11.4), (0, 11.8), (0.8, 11.4), (1.2, 10.7), (2.0, 10.4), (2.3, 9.5)]
        k.poly(red, *[F(s, y, d) for s, y in plate])
        k.pipe(gold, [F(s, y, d) for s, y in plate + plate[:1]], 0.1, 5)
        k.pipe(gold, [F(0, 9.8, d * 1.1), F(0, 10.7, d * 1.1)], 0.07, 4)
        k.ball(lamp, 0.28, F(0, 11, d * 1.1), segs=8, rings=5)
        for e in (-1, 1):
            k.pipe(gold, [F(0, 10.5, d * 1.1), F(e * 0.6, 10.4, d * 1.1), F(e * 0.7, 10.7, d * 1.1)], 0.05, 4)
            k.ball(lamp, 0.2, F(e * 0.7, 10.9, d * 1.1), segs=7, rings=5)
            k.pipe(gold, [F(e * (2.3 + 0.24 * j + 0.6 * math.sin(j * 0.6)), 9.4 + 0.5 * math.cos(j * 0.9) - j * 0.12, d) for j in range(9)], 0.07, 4)
    k.grid(green, [[F(s, arc(s), d) for s in pts] for d in (-0.35, 0.35)], angle=20)
    k.grid(green, [[F(s, arc(s) + 0.95, d) for s in pts] for d in (-0.35, 0.35)], angle=20)
    for e in (-1, 1):
        s = e * half
        k.box(red, (1.3, 1.2, 1.3), (s, 0, 0), F)
        k.box(tone("gl_cap", 0xC9BCA2), (1.5, 0.2, 1.5), (s, 1.2, 0), F)
        for a in (-0.35, 0.35):
            for b in (-0.35, 0.35):
                k.pipe(iron, [F(s + a, 1.4, b), F(s + a, 8.4, b)], 0.08, 5)
        for j in range(8):
            for b in (-0.35, 0.35):
                k.pipe(iron, [F(s - 0.35, 1.5 + j * 0.86, b), F(s + 0.35, 2.36 + j * 0.86, b)], 0.04, 4)
        k.box(iron, (1.1, 0.25, 1.1), (s, 8.3, 0), F)
        k.pipe(iron, [F(s, 8.4, 0), F(s, 9.8, 0)], 0.08, 5)
        k.ball(lamp, 0.3, F(s, 10.1, 0), segs=8, rings=6)
        for j in range(4):
            t = TAU * j / 4 + TAU / 8
            p = F(s + math.cos(t) * 0.62, 9.3, math.sin(t) * 0.62)
            k.pipe(iron, [F(s, 8.9, 0), p], 0.05, 4)
            k.ball(lamp, 0.24, (p[0], p[1] + 0.24, p[2]), segs=8, rings=6)
    return k.node("gaslamp-arch", 2.5, 0.52, 14)


def america_plaza():
    # One America Plaza, 1991: the tallest in San Diego at 152 m, blue glass, a head like a cross-point screwdriver, the trolley under a crescent of glass.
    k = Kit()
    stone, pane, frame, roof = tone("ap_stone", 0xCFC8BA), glass(0x3E6488), tone("ap_frame", 0xE2E1DB), tone("ap_roof", 0x6E8290, 0.4, 0.3)
    cx, cz = 25.6, -5.4
    plan = lambda q: ccw([(cx + a * q, cz + b * q) for a, b in ((-24.6, -16.6), (-18.6, -21.6), (18.6, -21.6), (24.6, -16.6), (24.6, 16.6), (18.6, 21.6), (-18.6, 21.6), (-24.6, 16.6))])  # noqa: E731
    banded(k, stone, pane, plan(1), 0, 12, 6, 0.3, 0.3, top=False)
    banded(k, stone, pane, plan(0.985), 12, 122, 3.9, 0.26, 0.18, top=roof)
    for ax, az in SIDES:
        at, w = (24.4, 13) if ax else (21.4, 14)
        F = facing(cx + ax * at, cz + az * at, ax, az)
        k.box(pane, (w * 1.1, 128, 1.2), (0, 6, 0.2), F)
        for s in (-w * 0.55, w * 0.55):
            k.box(frame, (0.7, 128, 1.6), (s, 6, 0.3), F)
        for i in range(32):
            k.box(frame, (w * 1.1, 0.35, 0.3), (0, 9 + i * 3.9, 0.85), F)
        # The head: four gables meeting over the middle.
        k.poly(pane, F(-w * 0.6, 134, 0.8), F(w * 0.6, 134, 0.8), F(0, 147, -at * 0.4))
        for e in (-1, 1):
            k.poly(roof, F(e * w * 0.6, 134, 0.8), F(0, 147, -at * 0.4), F(0, 152, -at), F(e * w * 0.6, 128, -at * 0.5))
            k.pipe(frame, [F(e * w * 0.6, 134, 0.8), F(0, 147, -at * 0.4)], 0.4, 5)
        k.pipe(frame, [F(0, 147, -at * 0.4), F(0, 152, -at)], 0.4, 5)
    q = plan(0.985)
    k.grid(roof, [[(x, 122, z) for x, z in q], [(mix(x, cx, 0.45), 134, mix(z, cz, 0.45)) for x, z in q], [(mix(x, cx, 0.98), 150, mix(z, cz, 0.98)) for x, z in q]], True, 20)
    k.pipe(frame, [(cx, 150, cz), (cx, 160, cz)], 0.2, 5, 0.05)
    # The station's roof, and a low block beside it.
    A = [(math.cos(t) * 54 + 6, math.sin(t) * 46 - 26) for t in (mix(math.pi, math.pi * 0.5, i / 14) for i in range(15))]
    B = [(math.cos(t) * 40 + 6, math.sin(t) * 30 - 26) for t in (mix(math.pi, math.pi * 0.5, i / 14) for i in range(15))]
    k.grid(pane, [[(x, 13, z) for x, z in A], [((x + u) / 2, 16, (z + v) / 2) for (x, z), (u, v) in zip(A, B)], [(x, 13, z) for x, z in B]], angle=40)
    for (x, z), (u, v) in list(zip(A, B))[::2]:
        k.pipe(frame, [(x, 13.1, z), ((x + u) / 2, 16.1, (z + v) / 2), (u, 13.1, v)], 0.25, 5)
        for p in ((x, z), (u, v)):
            k.pipe(frame, [(p[0], 0, p[1]), (p[0], 13, p[1])], 0.32, 6)
    mass(k, stone, frame, pane, (-37, -4, 14, 28), [(0, 5, "sq"), (5, 9.6, "sq")], 5, 0.6, 0.4, roof, 1)
    return k.node("one-america-plaza", 7.0, 0.5, 8, broad=True)


def emerald_plaza():
    # Emerald Plaza, 1990: eight glass hexagons in a cluster, each a different height, lit green round their heads.
    k = Kit()
    frame, pane, green, stone = tone("em_frame", 0xCBD0CC), glass(0x477080), tone("em_green", 0x54D49A, 0.3), tone("em_stone", 0xC9C1B0)
    r = 11.6
    hexes = [(-27, -10, 129), (-28, 11, 122), (-10, -19.6, 113), (-10, 0.4, 94), (24, 0.6, 94), (24, 20, 75), (7, 10, 75), (7, -10, 104)]
    for x, z, h in hexes:
        plan = ccw([(x + math.cos(TAU * i / 6) * r, z + math.sin(TAU * i / 6) * r) for i in range(6)])
        banded(k, frame, pane, plan, 0, h, 3.9, 0.3, 0.14, top=stone)
        # A slanted glass head, and the green line.
        top = [(p[0], h + 7 * (0.5 + (p[0] - x) / r / 2), p[1]) for p in plan]
        k.grid(pane, [[(a, h, b) for a, b in plan], top], True, 20)
        k.poly(pane, *top)
        k.pipe(green, top + top[:1], 0.32, 5)
        for a, b in plan[::2]:
            k.pipe(frame, [(a, 0, b), (a, h, b)], 0.3, 4)
    mass(k, stone, frame, pane, (-38, 39, -29, 29), [(0, 6, "sq"), (6, 11, "sq")], 6, 0.6, 0.5, stone, 1.2)
    return k.node("emerald-plaza", 7.0, 0.5, 8, broad=True)


def el_cortez():
    # El Cortez, 1927: a cream Spanish tower on the hill over downtown, carved round its door, arches along its top.
    k = Kit()
    cream, trim, pane, tile, dark = tone("ec_cream", 0xE6D9BE), tone("ec_trim", 0xF2E9D4), glass(0x4C555B), tone("ec_tile", 0xAF6040), tone("ec_dark", 0x3E332B)
    low = [(0, 6, "arch"), (6, 10, "sq")]
    rows = low + [(10 + i * 3.4, 13.4 + i * 3.4, "sq") for i in range(9)] + [(40.6, 45.6, "arch")]
    mass(k, cream, trim, pane, (-44, 44, -15, 15), low, 5, 0.42, 0.4, tone("ec_flat", 0xB5AA94), 1.2)
    mass(k, cream, trim, pane, (-22, 22, -13.6, 13.6), rows, 3.8, 0.4, 0.3, tile, 1.2)
    mass(k, cream, trim, pane, (-9, 9, -10, 10), [(46, 51, "arch")], 4.4, 0.44, 0.4, tile, 0)
    hipped(k, tile, (-10, 10, -11, 11), 51, 55)
    F = facing(44, 0, 1, 0)
    laid(k, trim, lambda s, y, d=0.0: F(s, y, d + 0.4), -4, 4, 0, 9, 0, 2.2, 4.4, 0, 0.8, 12, (0.6, 0.4), dark, lift=0.4)
    for G in (facing(22, 0, 1, 0), facing(-22, 0, -1, 0)):
        for s in (-10, 10):
            carved(k, trim, (lambda a, y, d=0.0, G=G, s=s: G(a + s, y, d)), -2, 2, 37, 40.4, 0.3, 8, s)
    # The sign's frame on the roof, dark, nothing written in it.
    for z in (-12.4, -4, 4, 12.4):
        k.pipe(dark, [(0, 55, 0) if abs(z) < 5 else (0, 47, z), (0, 61, z)], 0.18, 4)
    for y in (57, 61):
        k.pipe(dark, [(0, y, -12.6), (0, y, 12.6)], 0.16, 4)
    return k.node("el-cortez", 5.0, 0.48, 10)


def mission():
    # Mission San Diego de Alcala, the first of California's missions: a plain white front with a curling head, a wall of five bells.
    k = Kit()
    white, tile, wood, bell, dark = tone("ms_white", 0xF3F0E8), tone("ms_tile", 0xAC6245), tone("ms_wood", 0x6E4A31), tone("ms_bell", 0x5E7F72, 0.5, 0.4), tone("ms_dark", 0x3A302A)
    k.box(white, (50, 7.8, 11.6), (6, 0, -13))
    gable(k, tile, (-20, 30.4, -20, -6), 7.8, 10.6, white)
    F = facing(31.4, -13.2, 1, 0)
    head = [(-7.2, 0), (-7.2, 9.4), (-5.4, 9.5), (-4.4, 10.2), (-3.4, 11.3), (-1.6, 11.6), (0, 12.2)]
    line = head + [(-s, y) for s, y in head[-2::-1]]
    for d, pts in ((0.7, line), (-0.7, line[::-1])):
        k.poly(white, *[F(s, y, d) for s, y in pts])
    k.grid(white, [[F(s, y, 0.7) for s, y in line], [F(s, y, -0.7) for s, y in line]], angle=20)
    laid(k, white, lambda s, y, d=0.0: F(s, y, d + 0.95), -2.6, 2.6, 0, 4.6, 0, 1.4, 2.4, 0, 0.4, 10, (0.25, 0.15), wood, lift=0.05)
    k.box(white, (5.6, 0.35, 0.7), (0, 4.6, 0.95), F)
    k.box(dark, (0.9, 2.3, 0.2), (0, 6.2, 0.65), F)
    k.box(wood, (0.08, 2.3, 0.1), (0, 6.2, 0.8), F)
    # Buttresses running out on both sides of the door.
    for e in (-1, 1):
        s = e * 7.2
        k.add(white, [F(s - e * 0.2, 0, 0), F(s + e * 1.4, 0, 0), F(s - e * 0.2, 5.4, 0), F(s + e * 1.4, 5.0, 0), F(s + e * 1.6, 0, 6), F(s + e * 3.2, 0, 6), F(s + e * 1.6, 2.4, 6), F(s + e * 3.2, 2.2, 6)], [(0, 2, 6, 4), (1, 3, 7, 5), (2, 3, 7, 6), (4, 5, 7, 6)], 20)
    # The bell wall: two, two and one.
    C = facing(31.6, -2.4, 1, 0)
    k.box(white, (6.6, 5, 1.7), (0, 0, 0), C)
    for y0, h, w, spots in ((5, 3.6, 6.2, (-1.5, 1.5)), (8.6, 3.0, 4.6, (-1.1, 1.1)), (11.6, 2.7, 2.6, (0,))):
        b = w / len(spots)
        for s in spots:
            half = 0.72 if len(spots) > 1 else 0.6
            for G in (C, facing(31.6, -2.4, -1, 0)):
                H = lambda a, y, d=0.0, G=G: G(a, y, d + 0.7)  # noqa: E731
                m = s if G is C else -s
                left = m - b / 2 if len(spots) == 1 or m < 0 else 0
                right = m + b / 2 if len(spots) == 1 or m > 0 else 0
                k.arch(white, H, left, right, y0, y0 + h, m, half, y0 + h - 0.8 - half, y0 + 0.4, 0.75, 10)
            k.turned(bell, [(0.5, 0), (0.42, 0.14), (0.3, 0.6), (0.16, 0.82), (0, 0.86)], 12, C(s, y0 + h - 1.95, 0), angle=50)
            k.pipe(wood, [C(s - half, y0 + h - 1.0, 0), C(s + half, y0 + h - 1.0, 0)], 0.09, 5)
        for e in (-1, 1):
            k.box(white, (0.02, h, 1.4), (e * w / 2, y0, 0), C)
        k.box(white, (w + 0.5, 0.26, 1.7), (0, y0 + h - 0.1, 0), C)
    k.poly(white, C(-1.4, 14.4, 0.7), C(1.4, 14.4, 0.7), C(0, 15.4, 0.7))
    k.poly(white, C(1.4, 14.4, -0.7), C(-1.4, 14.4, -0.7), C(0, 15.4, -0.7))
    for e in (-1, 1):
        k.poly(white, C(e * 1.4, 14.4, 0.7), C(0, 15.4, 0.7), C(0, 15.4, -0.7), C(e * 1.4, 14.4, -0.7))
    k.box(white, (0.24, 1.7, 0.24), (0, 15.3, 0), C)
    k.box(white, (1.0, 0.24, 0.24), (0, 16.2, 0), C)
    # The rooms round the garden behind, under tiles, a walk along them.
    for box, along in (((-24, 30, 12, 21), "x"), ((-37, -28, -18, 1), "z"), ((-27, -19, -6, 12), "z")):
        x0, x1, z0, z1 = box
        k.box(white, (x1 - x0, 4, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
        gable(k, tile, (x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), 4, 6.2, white, along)
    W = facing(3, 12, 0, -1)
    for i in range(11):
        s = -25 + i * 5
        k.box(wood, (0.3, 3, 0.3), (s, 0, 2.6), W)
        k.box(wood if i % 2 else dark, (1.1, 2.2, 0.12), (s + 2, 0.1, 0), W)
    k.poly(tile, W(-27, 3.1, 3.2), W(27, 3.1, 3.2), W(27, 4.1, 0.6), W(-27, 4.1, 0.6))
    return k.node("mission-san-diego", 4.0, 0.5, 12)


def balboa_theatre():
    # The Balboa Theatre, 1924: tan brick on Fourth Avenue under a dome of blue and gold tiles.
    k = Kit()
    brick, trim, pane, lamp, dark = tone("bt_brick", 0xC2A078), tone("bt_trim", 0xE3D2B0), glass(0x4A5459), tone("bt_lamp", 0xFFE9AE, 0.3), tone("bt_dark", 0x3A302A)
    blue, star, gold = tone("bt_blue", 0x2F6F92, 0.4), tone("bt_star", 0xE9D58F, 0.4), tone("bt_gold", 0xD6A038, 0.4)
    mass(k, brick, trim, pane, (-14.4, 14.4, -23, 23), [(0, 5.2, "sq"), (5.2, 9.4, "sq"), (9.4, 13.4, "sq"), (13.4, 17.4, "arch")], 4.6, 0.42, 0.4, tone("bt_roof", 0xA59880), 1.8)
    k.box(brick, (22, 6, 26), (-2, 17.4, 8))
    c = (7, -15)
    k.turned(trim, [(6.4, 17.4), (6.4, 21), (6.8, 21.3), (6.8, 21.9)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
    tiled_dome(k, c, 6.2, 21.9, 5, blue, star, gold)
    F = facing(14.4, 0, 1, 0)
    k.box(dark, (12, 1.6, 3.6), (0, 4, 1.8), F)
    for i in range(24):
        k.ball(lamp, 0.12, F(-5.75 + i * 0.5, 4.2, 3.7), segs=5, rings=3)
        k.ball(lamp, 0.12, F(-5.75 + i * 0.5, 5.4, 3.7), segs=5, rings=3)
    return k.node("balboa-theatre", 4.0, 0.47, 12)


BUILD = {
    "california-building": california, "casa-del-prado": casa_del_prado, "botanical-building": botanical, "spreckels-organ": organ, "santa-fe-depot": depot, "hotel-del-coronado": coronado,
    "san-diego-convention-center": convention, "san-diego-library": library, "san-diego-county-building": county, "uss-midway": midway, "star-of-india": star_of_india, "old-point-loma-lighthouse": loma,
    "gaslamp-arch": gaslamp_arch, "one-america-plaza": america_plaza, "emerald-plaza": emerald_plaza, "el-cortez": el_cortez, "mission-san-diego": mission, "balboa-theatre": balboa_theatre,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

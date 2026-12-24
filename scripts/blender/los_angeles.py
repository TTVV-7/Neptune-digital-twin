"""Los Angeles's best-known sights for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/los_angeles.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and photographs looked at, not used.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from usa import (SIDES, TAU, Frame, Kit, board, colonnade, cover, curtain, facing, glass, loft, main, mat, middle, mix, oblong, openings, oval, pediment, plain, pyramid, round_head, scaled, sides, strip, swept, upright, write)  # noqa: E402,F401


def lamp(name, tone, power=1.2):
    return mat("la_lit_" + name, tone, 0.4, 0, tone, power)


def paint(name, tone, rough=0.85, metal=0.0):
    return mat("la_" + name, tone, rough, metal)


def turned_plan(pts, a, at=(0, 0)):
    c, s = math.cos(a), math.sin(a)
    return [(at[0] + x * c - z * s, at[1] + x * s + z * c) for x, z in pts]


def city_hall():
    # 1928: a white tower of 32 floors that narrows to a square colonnade and a stepped pyramid; wings with red roofs, an arched forecourt.
    k = Kit()
    white, trim, pane, tile, dark = paint("terracotta", 0xE4E0D6), paint("granite", 0xCDC8BC), glass(0x4A555A), paint("redtile", 0x8E4A38), paint("dark", 0x2D2C2B, 0.9)
    # The base, all round.
    base = oblong(-39, 41, -66, 66)
    plain(k, trim, base, 0, 17, white, 0.8)
    for F, h in sides(base):
        n = max(3, round(h / 3.3))
        for i in range(n):
            s = mix(-h + 4, h - 4, i / (n - 1))
            round_head(k, pane, F, s, 1.3, 4.5, 10, 0.06, 8, white, 0.4, 0.3)
            openings(k, pane, F, [(s, 1.6)], 13, 15.2)
    # Two wings of offices above it, and what joins them.
    for z0, z1 in ((-62, -14), (14, 62)):
        plan = oblong(-24, 22, z0, z1)
        curtain(k, white, pane, plan, 17, 42, 4.1, 3.9, 0.48, 0.2, 2.2, 0.25, tile, 0.6)
        for F, h in sides(plan):
            strip(k, white, F, -h - 0.8, h + 0.8, 41.4, 42.8, 1.0, -0.5)
        pyramid(k, tile, scaled(plan, 1.0), 42.8, 46, None, 0.72)
    # The tower.
    def shaft(hx, hz, y0, y1, bays, solid):
        plan = oblong(-hx, hx, -hz, hz)
        plain(k, white, plan, y0, y1, white, 0.6, white)
        for F, h in sides(plan):
            w = h - solid
            for i in range(bays):
                s = mix(-w, w, (i + 0.5) / bays)
                n = round((y1 - y0 - 5) / 3.75)
                for j in range(n):
                    openings(k, pane, F, [(s, 1.35)], y0 + 2.4 + j * 3.75, y0 + 4.5 + j * 3.75, 0.08)
            for i in range(bays + 1):
                upright(k, white, F, mix(-w, w, i / bays), y0, y1 - 2, 0.8, 0.45)
    shaft(17.5, 17.5, 17, 84, 7, 7.5)
    shaft(14.6, 14.6, 84, 104, 7, 4.6)
    # The colonnade near the top, open to the sky behind it.
    a = 12.6
    plain(k, white, oblong(-a, a, -a, a), 104, 107, white, 0.8, white)
    plain(k, dark, oblong(-8.6, 8.6, -8.6, 8.6), 107, 119)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(white, (6.2, 13, 6.2), (sx * (a - 3.1), 107, sz * (a - 3.1)))
    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        for i in range(6):
            k.column(white, F, (i - 2.5) * 2.05, -0.9, 107, 118, 0.62, 8)
    plain(k, white, oblong(-a - 0.3, a + 0.3, -a - 0.3, a + 0.3), 118, 122, white, 0.6, white)
    for ax, az in SIDES:
        openings(k, dark, facing(ax * (a + 0.3), az * (a + 0.3), ax, az), [((i - 2) * 2.4, 1.0) for i in range(5)], 119.6, 121)
    plain(k, white, oblong(-9.6, 9.6, -9.6, 9.6), 122, 126, white, 0.5, white)
    for i in range(9):
        q = 9.0 * (1 - i / 10.5)
        k.box(trim, (2 * q, 1.16, 2 * q), (0, 126 + i * 1.12, 0))
    k.turned(trim, [(1.3, 136), (1.3, 137.4), (0.5, 138), (0.1, 139.5)], 8)
    # The forecourt: an arcade before the door on Spring Street, and the great flight of steps.
    F = facing(41, 0, 1, 0)
    k.box(trim, (47, 15.6, 9), (0, 0, 4.5), F)
    F2 = facing(50, 0, 1, 0)
    for i in range(5):
        round_head(k, dark, F2, (i - 2) * 7.2, 2.7, 1.8, 9, 0.08, 10, white, 0.6, 0.35)
    for i in range(6):
        k.column(white, F2, (i - 2.5) * 7.2, 0.7, 1.8, 9.4, 0.5, 8)
    strip(k, white, F2, -23.5, 23.5, 14.8, 16.2, 0.9, -0.5)
    for i in range(10):
        k.box(trim, (40, 0.18 * (10 - i), 0.42), (0, 0, 9 + i * 0.42 + 0.2), F)
    return k.node("la-city-hall", 9.0, 0.5, 8)


BH = [(98.8, -10), (91.4, -3.6), (84.9, -7.5), (68.1, -4.6), (55.3, -9.5), (51.8, -19.9), (43.9, -24.3), (35, -26.3), (26.1, -24.8), (22.2, -23.4), (18.7, -15), (20.7, -10.5), (26.1, -3.6), (34, 0.4), (42.9, 2.3), (51.3, 1.4), (65.2, 2.8), (78, 26.6), (15.3, 78), (-2.5, 73), (-22.3, 70.1), (-34.1, 77), (-69.2, 78.5), (-83.6, 58.7), (-73.7, 32), (-38.6, -0.1), (-28.2, -1.1), (-18.8, -2.6), (5.4, 31), (35.5, 13.2), (52.8, 5.8), (32.1, 3.8), (17.2, -9), (5.4, -7), (-13.9, -7.5), (-30.7, -15.4), (0.9, -10), (15.3, -16.9), (17.2, -28.8), (4.9, -45.6), (17.7, -42.1), (-15.9, -83.2), (-59.3, -56), (-67.7, -65.9), (-61.8, -73.3), (-75.6, -90.6), (-67.2, -97.5), (-52.9, -80.7), (-27.2, -101.9), (-41.1, -119.2), (-32.7, -126.2), (-18.3, -108.9), (-9.4, -113.3), (-1, -103.4), (-7.5, -95.5), (35.5, -44.1), (41.9, -63.4), (49.4, -69.8), (100.2, -10.5)]


def beverly_hills_city_hall():
    # 1932, Spanish: long low white wings, a plain white tower with a carved crown, and a dome of coloured tiles with a gold lantern.
    k = Kit()
    white, carved, pane, tile, gold, dark = paint("bhwhite", 0xF1EDE3), paint("bhcarved", 0xCFC3AB), glass(0x46525A), paint("bhtile", 0x5F9E9A, 0.45), paint("bhgold", 0xE0B040, 0.3, 0.7), paint("dark", 0x2D2C2B, 0.9)
    # ( Its rings are in metres north and east of the map's middle for it: turned to face the boulevard, about the tower. )
    a = math.radians(320)
    turn = lambda n, e: ((e + 85.2) * math.sin(a) + (n + 34.6) * math.cos(a), (e + 85.2) * math.cos(a) - (n + 34.6) * math.sin(a))  # noqa: E731
    ring = [turn(n, e) for n, e in BH]
    plain(k, white, ring, 0, 9.4, paint("roof", 0xBDB6A8, 0.95), 1.0, carved)
    for F, h in sides(ring):
        if h > 6:
            n = max(1, round(h / 2.6))
            for i in range(n):
                round_head(k, pane, F, mix(-h, h, (i + 0.5) / n), 1.0, 1.6, 5.2, 0.06, 6, carved, 0.3, 0.2)
    # A block round the tower's foot.
    plan = oblong(-17, 12, -15, 15)
    plain(k, white, plan, 0, 16, None, 0.9, carved)
    cover(k, tile, plan, 16)
    for F, h in sides(plan):
        n = round(h / 2.4)
        for i in range(n):
            openings(k, pane, F, [(mix(-h, h, (i + 0.5) / n), 1.3)], 10.6, 14)
    b = 7.6
    sq = oblong(-b, b, -b, b)
    plain(k, white, sq, 16, 39, white, 0.6, carved)
    for F, h in sides(sq):
        for j in range(5):
            openings(k, pane, F, [(s, 1.15) for s in (-1.8, 0, 1.8)], 18 + j * 4.2, 20.8 + j * 4.2)
            for s in (-5.2, 5.2):
                openings(k, dark, F, [(s, 0.6)], 18.8 + j * 4.2, 20 + j * 4.2)
        # Carving hangs from the corners; urns stand on them.
        strip(k, carved, F, -h - 0.9, h + 0.9, 38.4, 40.4, 1.0, -0.6)
        for s in (-1, 1):
            k.poly(carved, F(s * h, 38.4, 0.35), F(s * (h - 2.6), 38.4, 0.35), F(s * h, 33.4, 0.35))
        for s in (-h, -h / 2, h / 2):
            x, _, z = F(s, 0, 0)
            k.turned(carved, [(0.5, 40.4), (0.9, 41.4), (0.4, 42.2), (0.1, 43.4)], 6, (x, 0, z))
    oct_ = lambda r: [(math.cos(TAU * (i + 0.5) / 8) * r, math.sin(TAU * (i + 0.5) / 8) * r) for i in range(8)]  # noqa: E731
    plain(k, carved, oct_(6.3), 40.2, 47.4, carved, 0.6, white)
    for F, h in sides(oct_(6.3)):
        round_head(k, dark, F, 0, 1.15, 41, 44.2, 0.06, 8, white, 0.35, 0.4)
        for s in (-h, h):
            k.column(white, F, s * 0.86, 0.45, 41, 46, 0.32, 6)
        strip(k, white, F, -h - 0.3, h + 0.3, 46.6, 47.8, 0.8, -0.3)
    k.turned(tile, [(5.4, 47.6), (5.3, 49), (4.6, 50.8), (3.2, 52.3), (1.3, 53.1)], 24)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(gold, [(math.cos(t) * r * 1.01, y, math.sin(t) * r * 1.01) for r, y in ((5.4, 47.7), (5.3, 49), (4.6, 50.8), (3.2, 52.3), (1.3, 53.1))], 0.13, 4, caps=False)
    k.turned(gold, [(1.5, 53), (1.5, 53.6), (1.1, 53.8), (1.1, 55.8), (1.5, 56), (0.9, 57), (0.3, 57.6), (0.1, 60)], 10)
    # The door: a carved front on the garden side, and one behind.
    for F in (facing(12, 0, 1, 0), facing(-17, 0, -1, 0)):
        k.box(carved, (12, 14, 1.4), (0, 0, 0.7), F)
        round_head(k, dark, F, 0, 2.6, 0.4, 5.6, 1.5, 12, white, 0.9, 1.0)
        for s in (-4.6, 4.6):
            k.column(white, F, s, 1.9, 0.4, 9, 0.5, 8)
    return k.node("beverly-hills-city-hall", 7.0, 0.5, 9)


def griffith_observatory():
    # 1935, white concrete on a hill's edge: a big copper-green dome over the planetarium, and a small one at each end. ( +x is north, its lawn. )
    k = Kit()
    white, trim, dome, dark, pane, bronze = paint("obs", 0xEDE8DC), paint("obstrim", 0xD9D2C2), paint("copper", 0x5F7F74, 0.5, 0.35), paint("dark", 0x2D2C2B, 0.9), glass(0x4C575C), paint("bronze", 0x6E5A3E, 0.45, 0.5)
    # The long front block, the round hall to the south, and the terrace it stands on.
    arc = [(-4 - math.cos(t) * 27, -1 + math.sin(t) * 30) for t in (mix(-1.45, 1.45, i / 30) for i in range(31))]
    for d, y0, y1 in ((0, -14, 1.0), (0.7, 0, 1.0)):
        k.grid(trim, [[(x * (1 - d / 27), y, z * (1 - d / 30)) for x, z in arc] for y in (y0, y1)], angle=30)
    k.poly(trim, *[(x, 0.06, z) for x, z in arc])
    main_ = oblong(-8, 19, -20, 18)
    plain(k, white, main_, 0, 9.4, trim, 1.0, trim)
    for z in (-28, 26):
        k.turned(white, [(9.6, 0), (9.6, 7.8), (10.1, 8.0), (10.1, 9.4), (9.4, 9.4), (9.4, 8.8), (0, 8.8)], 8, (12.5, 0, z), turn=TAU / 16)
        k.turned(white, [(6.0, 8.8), (6.0, 12.4), (6.3, 12.6), (6.3, 13.2), (5.8, 13.2)], 24, (12.5, 0, z))
        k.turned(dome, [(5.8, 13.2), (5.6, 15.2), (4.8, 17), (3.3, 18.4), (1.4, 19.1), (0.1, 19.2)], 28, (12.5, 0, z))
        k.box(dark, (4.6, 5.2, 0.5), (14.6, 13.3, z), None, 0.3)
        for i in range(8):
            t = TAU * i / 8
            openings(k, dark, facing(12.5 + math.cos(t) * 8.9, z + math.sin(t) * 8.9, math.cos(t), math.sin(t)), [(-1.6, 1.0), (1.6, 1.0)], 2.4, 6)
        plain(k, white, oblong(5, 17, 17, 19) if z > 0 else oblong(5, 17, -21.5, -19), 0, 8.4, trim)
    # The rotunda's front: tall, plain, a stepped top, bronze doors under five thin windows.
    F = facing(19, -1, 1, 0)
    k.box(white, (17, 13, 5), (0, 0, 0.5), F)
    k.box(trim, (15.4, 1.6, 4.4), (0, 13, 0.4), F)
    k.box(white, (12.4, 1.4, 3.8), (0, 14.6, 0.3), F)
    openings(k, bronze, F, [(0, 3.4)], 0.6, 5.6, 3.06)
    for i in range(5):
        openings(k, dark, F, [((i - 2) * 1.5, 0.72)], 6.6, 11.6, 3.06)
    for s in (-1, 1):
        upright(k, trim, F, s * 5.6, 0, 12.6, 1.3, 3.6)
    for i in range(6):
        k.box(trim, (9, 0.16 * (6 - i), 0.4), (0, 0, 3.4 + i * 0.4), F)
    for s in (-14, 14):
        openings(k, pane, F, [(s + j * 2.3, 1.1) for j in (-1.5, -0.5, 0.5, 1.5)], 2.2, 6.6)
    k.turned(white, [(7.8, 9), (7.8, 14.4), (8.1, 14.6), (8.1, 15.4), (0, 15.6)], 24, (11, 0, -1))
    # The planetarium.
    c = (-9, 0, -1)
    k.turned(white, [(19.6, 0), (19.6, 6.6), (20.2, 6.8), (20.2, 7.8), (18, 7.8)], 48, c)
    k.turned(white, [(14.6, 7.6), (14.6, 14.4), (15.2, 14.7), (15.2, 16.2), (13.6, 16.2)], 48, c)
    for i in range(32):
        t = TAU * i / 32
        F = facing(c[0] + math.cos(t) * 14.6, c[2] + math.sin(t) * 14.6, math.cos(t), math.sin(t))
        openings(k, trim, F, [(0, 1.3)], 9.4, 13.4)
        if math.cos(t) < 0.4:
            F = facing(c[0] + math.cos(t) * 19.55, c[2] + math.sin(t) * 19.55, math.cos(t), math.sin(t))
            round_head(k, dark, F, 0, 1.2, 0.6, 3.8, 0.1, 6, trim, 0.3, 0.3)
    prof = [(math.cos(t) * 13.7, 16.2 + math.sin(t) * 12.6) for t in (mix(0, math.pi / 2, i / 10) for i in range(11))]
    k.turned(dome, prof, 48, c)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(dome, [(c[0] + math.cos(t) * r * 1.008, y, c[2] + math.sin(t) * r * 1.008) for r, y in prof[:-1]], 0.1, 3, caps=False)
    # The astronomers' pillar on the lawn.
    k.box(trim, (3.6, 1, 3.6), (62, 0, -1))
    k.turned(white, [(1.5, 1), (1.4, 6), (1.0, 6.4), (0.7, 11), (0.1, 12)], 6, (62, 0, -1))
    for i in range(6):
        t = TAU * i / 6
        k.pipe(white, [(62 + math.cos(t) * 1.6, 1, -1 + math.sin(t) * 1.6), (62 + math.cos(t) * 1.5, 4.6, -1 + math.sin(t) * 1.5)], [0.5, 0.3], 6)
        k.ball(white, 0.34, (62 + math.cos(t) * 1.5, 5, -1 + math.sin(t) * 1.5), (1, 1.1, 1), 6, 4)
    k.ball(bronze, 0.9, (62, 12.6, -1), (1, 1, 1), 10, 7)
    return k.node("griffith-observatory", 7.0, 0.5, 9)


def capitol_records():
    # Thirteen round floors with white sunshades between them, like a stack of records with the needle down.
    k = Kit()
    white, pane, base, dark, red, roof = paint("cap", 0xE9E6DD, 0.7), glass(0x4E6066), paint("capbase", 0xC9BEA8), paint("dark", 0x2D2C2B, 0.9), lamp("needle", 0xFF4A3A, 2), paint("roof", 0xBDB6A8, 0.95)
    # ( Its heading looks west, to Vine Street. )
    plain(k, base, oblong(-12, 16, -32, 23), 0, 7.6, roof, 0.8, white)
    openings(k, pane, facing(16, -4.5, 1, 0), [((i - 5.5) * 4.4, 3.2) for i in range(12)], 0.8, 4.4)
    strip(k, white, facing(16, -4.5, 1, 0), -20, 20, 5, 5.7, 2.4)
    r = 14.4
    for f in range(11):
        y = 8.4 + f * 3.32
        k.turned(pane, [(r - 0.9, y), (r - 0.9, y + 3.32)], 44)
        k.turned(white, [(r - 0.9, y - 0.1), (r - 0.1, y - 0.1), (r - 0.1, y + 1.0), (r - 0.9, y + 1.0)], 44)
        # Its sunshade: a thin ring standing out on brackets.
        k.turned(white, [(r + 0.35, y + 2.72), (r + 1.75, y + 2.5), (r + 1.75, y + 2.72), (r + 0.35, y + 2.94)], 44)
        for i in range(22):
            t = TAU * i / 22
            k.pipe(white, [(math.cos(t) * (r - 0.8), y + 2.8, math.sin(t) * (r - 0.8)), (math.cos(t) * (r + 1.6), y + 2.6, math.sin(t) * (r + 1.6))], 0.08, 3, caps=False)
    y = 8.4 + 11 * 3.32
    k.turned(white, [(r - 0.9, y - 0.1), (r + 0.3, y - 0.1), (r + 0.3, y + 1.9), (r - 0.3, y + 1.9), (r - 0.3, y + 1.2), (0, y + 1.3)], 44)
    k.turned(dark, [(11.4, y + 1.2), (11.6, y + 4.6), (11.0, y + 4.7), (11.0, y + 1.2)], 40)
    k.turned(white, [(11.6, y + 4.6), (11.8, y + 4.9), (0, y + 5)], 40)
    # The needle: three fins that meet in a point, and a star of lights on it.
    for i in range(3):
        t = TAU * i / 3
        c, n = math.cos(t), math.sin(t)
        k.grid(white, [[(c * r + n * w * e, yy, n * r - c * w * e) for e in (-1, 1)] for r, yy, w in ((2.2, y + 4.8, 0.5), (0.9, y + 18, 0.25), (0.12, y + 31, 0.06))], angle=20)
    k.pipe(white, [(0, y + 4.8, 0), (0, y + 18, 0), (0, y + 31, 0)], [1.5, 0.7, 0.1], 6)
    k.ball(red, 0.45, (0, y + 31, 0), (1, 1, 1), 8, 6)
    k.pipe(white, [(5, y + 4.8, 5), (5, y + 14, 5)], 0.1, 4)
    return k.node("capitol-records", 5.0, 0.55, 12)


def deco_tower(k, tile, gold, pane, plan, y0, y1, bay=2.6, floor=3.8):
    for F, h in sides(plan):
        k.poly(pane, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
        n = max(2, round(2 * h / bay))
        for i in range(n + 1):
            upright(k, tile, F, mix(-h, h, i / n), y0, y1 + 0.8, 1.15 if i in (0, n) else 0.9, 0.5)
        for j in range(round((y1 - y0) / floor) + 1):
            strip(k, gold if j % 1 else tile, F, -h, h, y0 + j * floor - 0.7, y0 + j * floor + 0.7, 0.16)
    cover(k, paint("roof", 0xBDB6A8, 0.95), plan, y1)


def eastern_columbia():
    # 1930: thirteen floors of glazed turquoise and gold on Broadway, and a clock tower with a stack of fins on top.
    k = Kit()
    tile, blue, gold, pane, dark, white = paint("turq", 0x3F9C93, 0.35), paint("cobalt", 0x2A4C8A, 0.4), paint("decogold", 0xD8A93E, 0.35, 0.6), glass(0x3E5A60), paint("dark", 0x2D2C2B, 0.9), lamp("clockface", 0xF4F1E6, 0.5)
    hx, hz = 17.2, 24.1
    plan = oblong(-hx, hx, -hz, hz)
    deco_tower(k, tile, gold, pane, plan, 8, 46)
    for F, h in sides(plan):
        k.poly(dark, F(-h, 0), F(h, 0), F(h, 8), F(-h, 8))
        n = round(h / 3)
        for i in range(n + 1):
            upright(k, tile, F, mix(-h, h, i / n), 0, 8, 1.1, 0.5)
        strip(k, gold, F, -h, h, 5.6, 7.4, 0.7)
        strip(k, tile, F, -h, h, 7.4, 9, 0.6)
        strip(k, gold, F, -h, h, 44.2, 45.2, 0.7)
        for i in range(round(h)):
            k.box(gold if i % 2 else tile, (0.7, 1.6, 0.6), (mix(-h, h, (i + 0.5) / round(h)), 46, 0.2), F)
    # The entrance: a sunburst two floors high.
    F = facing(hx, 0, 1, 0)
    k.box(dark, (8, 8.4, 0.4), (0, 0, 0.7), F)
    for i in range(9):
        t = math.pi * (i + 0.5) / 9
        k.pipe(gold, [F(math.cos(t) * 1.2, 4.4 + math.sin(t) * 1.0, 1.0), F(math.cos(t) * 3.6, 4.4 + math.sin(t) * 3.6, 1.0)], 0.14, 4)
    # The clock tower, over the middle of the front.
    tx = 6
    deco_tower(k, tile, gold, pane, oblong(tx - 9.5, tx + 9.5, -11, 11), 46, 58)
    sq = oblong(tx - 6.6, tx + 6.6, -6.6, 6.6)
    plain(k, tile, sq, 58, 73, tile, 0.8, gold)
    for F, h in sides(sq):
        for s in (-5.8, -4.6, 4.6, 5.8):
            upright(k, tile, F, s, 58, 75, 0.8, 0.5)
        k.poly(white, *[F(math.cos(TAU * i / 28) * 3.1, 67 + math.sin(TAU * i / 28) * 3.1, 0.3) for i in range(28)])
        ring = [F(math.cos(TAU * i / 28) * 3.2, 67 + math.sin(TAU * i / 28) * 3.2, 0.35) for i in range(29)]
        k.pipe(gold, ring, 0.22, 4, caps=False)
        k.pipe(dark, [F(0, 67, 0.45), F(0, 69.4, 0.45)], 0.14, 4)
        k.pipe(dark, [F(0, 67, 0.45), F(1.5, 66.1, 0.45)], 0.16, 4)
        for i in range(12):
            t = TAU * i / 12
            k.pipe(dark, [F(math.cos(t) * 2.4, 67 + math.sin(t) * 2.4, 0.4), F(math.cos(t) * 2.85, 67 + math.sin(t) * 2.85, 0.4)], 0.09, 3)
        openings(k, pane, F, [(-1.6, 1.0), (0, 1.0), (1.6, 1.0)], 58.6, 62.6)
    plain(k, tile, oblong(tx - 4.2, tx + 4.2, -4.2, 4.2), 73, 78, tile, 0.4, gold)
    k.box(tile, (2.6, 9, 2.6), (tx, 78, 0), None, 0.7)
    for ax, az in SIDES:
        F = facing(tx + ax * 1.2, az * 1.2, ax, az)
        for d, y in ((0.0, 86), (1.2, 83), (2.2, 80.4)):
            k.poly(tile, F(-0.3, 78, d + 1.2), F(0.3, 78, d + 1.2), F(0.3, y, d), F(-0.3, y, d))
            k.poly(tile, F(-0.3, 78, d), F(-0.3, y, d), F(-0.3, 78, d + 1.2))
            k.poly(tile, F(0.3, 78, d), F(0.3, y, d), F(0.3, 78, d + 1.2))
    return k.node("eastern-columbia", 6.0, 0.5, 11)


def wiltern():
    # The corner of Wilshire and Western: a slim tower of blue-green tile set across the corner, on a low block with a theatre in it. ( +x looks over the corner. )
    k = Kit()
    tile, pane, trim, dark, lit, roof = paint("wiltern", 0x5FA79B, 0.4), glass(0x6A8488), paint("wilterntrim", 0x86C2B4, 0.4), paint("dark", 0x2D2C2B, 0.9), lamp("marquee", 0xFFE3A0, 1.0), paint("roof", 0xBDB6A8, 0.95)
    # ( The low wings: along each street, at 45 degrees to the tower. )
    a = math.radians(-315)
    ring = [(19.9, -44.6), (28.3, -42.2), (32.7, -33.8), (30.2, 45.3), (26.8, 48.7), (1.6, 48.7), (1.1, 35.4), (-31.5, 35.9), (-35.5, 19.6), (-32, -11.5), (-30.5, -41.7)]
    pts = [(z * math.sin(math.radians(315)) + x * math.cos(math.radians(315)), z * math.cos(math.radians(315)) - x * math.sin(math.radians(315))) for x, z in ring]
    deco_tower(k, tile, trim, pane, pts, 4.6, 11)
    for F, h in sides(pts):
        k.poly(dark, F(-h, 0), F(h, 0), F(h, 4.6), F(-h, 4.6))
        for i in range(max(2, round(h / 2.6)) + 1):
            upright(k, tile, F, mix(-h, h, i / max(2, round(h / 2.6))), 0, 11.8, 0.8, 0.6)
    # The tower's middle: at ( 16, -27 ) north and east of the map's own.
    cx, cz = -27 * math.sin(math.radians(315)) + 16 * math.cos(math.radians(315)), -27 * math.cos(math.radians(315)) - 16 * math.sin(math.radians(315))
    for hx, hz, y0, y1 in ((6.6, 13.4, 11, 44), (5.2, 11.2, 44, 50), (3.6, 8.4, 50, 55)):
        deco_tower(k, tile, trim, pane, oblong(cx - hx, cx + hx, cz - hz, cz + hz), y0, y1, 2.0)
        for F, h in sides(oblong(cx - hx, cx + hx, cz - hz, cz + hz)):
            n = round(h)
            for i in range(n + 1):
                upright(k, trim, F, mix(-h, h, i / n), y1 - 5, y1 + 2.2, 0.35, 0.62)
    F = facing(cx + 7, cz, 1, 0)
    k.box(dark, (12, 1.8, 3.4), (0, 4.4, 4), F)
    k.box(lit, (11.4, 1.3, 0.2), (0, 4.65, 5.75), F)
    # Its upright sign, after dark in red.
    red = lamp("wilternred", 0xFF5A44, 1.3)
    k.box(tile, (2.0, 11, 0.8), (0, 12, 8.2), F)
    board(k, red, facing(cx + 15.7, cz, 1, 0), "THEATRE", 0, 17.5, 1.0, 0.05, 0.16, down=True, step=1.42)
    return k.node("wiltern", 6.0, 0.5, 11)


def hollywood_sign():
    # Nine white letters of corrugated steel, 13.7 metres high, stepping along the hillside on a forest of poles. ( +x looks out over the city. )
    k = Kit()
    white, pole = paint("signwhite", 0xF6F5F1, 0.6), paint("pole", 0x8B8E90, 0.6, 0.4)
    word, wide, rng = "HOLLYWOOD", 9.6, random.Random(4)
    # ( How far each stands forward, and how high its foot is. )
    place = [(-2, 1.0), (0, 0.4), (1.4, -0.4), (2.4, -0.6), (1.0, 0.6), (-0.6, 1.4), (1.0, 0.6), (2.2, 0.2), (2.8, 0.4)]
    for i, ch in enumerate(word):
        s = (i - 4) * 12.6
        d, lift = place[i]
        turn = (rng.random() - 0.5) * 0.24
        F = facing(d, -s, math.cos(turn), math.sin(turn))
        board(k, white, F, ch, 0, lift + 6.85, 11.6, 0.35, 2.1, thin=0.72)
        G = facing(d - 0.36, -s, math.cos(turn), math.sin(turn))
        board(k, pole, G, ch, 0, lift + 6.85, 11.6, 0.33, 2.0, thin=0.72)
        for q in (-3.6, -1.2, 1.2, 3.6):
            k.pipe(pole, [F(q, -9, -1.0), F(q, lift + 12.6, -0.3)], 0.16, 4, caps=False)
            k.pipe(pole, [F(q, -9, -6.5), F(q, lift + 9.0, -0.4)], 0.13, 4, caps=False)
        for y in (2, 6, 10):
            k.pipe(pole, [F(-4, lift + y, -0.4), F(4, lift + y, -0.4)], 0.12, 4, caps=False)
    return k.node("hollywood-sign", 6.0, 0.7, 9)


def watts_towers():
    # One man's work of thirty-three years: tall openwork cones of steel rod wrapped in mortar, set with bits of tile, glass and shell.
    k = Kit()
    grey, rng = paint("mortar", 0xA89A88, 0.9), random.Random(7)
    bits = [paint("bit%d" % i, t, 0.35) for i, t in enumerate((0x3F8FA8, 0xD8A23A, 0xB8483A, 0x5E9A5A, 0xE8E2D2))]

    def spire(x, z, r, tall, legs):
        prof = lambda y: r * (1 - min(1, y / tall) ** 0.8) ** 0.72 + 0.12  # noqa: E731
        for i in range(legs):
            t = TAU * i / legs
            k.pipe(grey, [(x + math.cos(t) * prof(tall * j / 9), tall * j / 9, z + math.sin(t) * prof(tall * j / 9)) for j in range(10)], [mix(0.16, 0.06, j / 9) for j in range(10)], 4, caps=False)
        y, j = 0.9, 0
        while y < tall * 0.95:
            q = prof(y)
            n = max(6, legs)
            k.pipe(grey, [(x + math.cos(TAU * i / n) * q, y, z + math.sin(TAU * i / n) * q) for i in range(n + 1)], 0.075, 4, caps=False)
            if j % 2 == 0 and q > 0.5:
                for i in range(0, legs, 2):
                    t = TAU * i / legs
                    k.pipe(grey, [(x, y - 0.5, z), (x + math.cos(t) * q, y, z + math.sin(t) * q)], 0.05, 3, caps=False)
            for i in range(3):
                t = TAU * rng.random()
                k.ball(bits[rng.randrange(5)], 0.14, (x + math.cos(t) * q, y, z + math.sin(t) * q), (1, 1, 1), 4, 3)
            y += 0.85 + y * 0.028
            j += 1
        k.pipe(grey, [(x, 0, z), (x, tall + 1.2, z)], [0.2, 0.05], 5, caps=False)
    for x, z, r, tall, legs in ((0, -9.5, 2.5, 30.3, 12), (0.4, 0, 2.4, 29.6, 12), (-0.4, 8, 1.9, 16.8, 10), (1.6, 14.5, 1.4, 11, 8), (-2.4, -16.5, 1.4, 12, 8), (2.8, 4.6, 0.8, 7, 6), (2.6, -4.6, 0.8, 7.6, 6)):
        spire(x, z, r, tall, legs)
    # Arches that lean from one to another.
    for a, b, h in (((0, -9.5), (0.4, 0), 9), ((0.4, 0), (-0.4, 8), 7), ((-0.4, 8), (1.6, 14.5), 5), ((0, -9.5), (-2.4, -16.5), 6)):
        for d in (0, 1.6):
            k.pipe(grey, [(mix(a[0], b[0], i / 8), h + d + 1.8 * math.sin(math.pi * i / 8), mix(a[1], b[1], i / 8)) for i in range(9)], 0.09, 4, caps=False)
    # The wall round them, scalloped, set with tile.
    wall_ = [(5.4, -22), (4.6, 18), (0, 23), (-5, 18), (-5.4, -22)]
    for F, h in sides(wall_):
        n = max(2, round(h / 1.6))
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            w = h / n
            pts = [(s - w, 0), (s + w, 0)] + [(s + w * math.cos(math.pi * q / 5), 2.0 + 0.7 * math.sin(math.pi * q / 5)) for q in range(6)]
            k.poly(grey, *[F(a, y, 0.0) for a, y in pts])
            k.poly(grey, *[F(a, y, -0.2) for a, y in pts])
            k.poly(bits[i % 5], F(s - w * 0.5, 0.7, 0.03), F(s + w * 0.5, 0.7, 0.03), F(s + w * 0.5, 1.6, 0.03), F(s - w * 0.5, 1.6, 0.03))
    return k.node("watts-towers", 4.0, 0.55, 12)


def theme_building():
    # The airport's flying saucer of 1961: a round restaurant hung under two crossed white arches.
    k = Kit()
    white, pane, dark, lit = paint("themewhite", 0xF3F1EC, 0.55), glass(0x4E6C7C), paint("dark", 0x2D2C2B, 0.9), lamp("theme", 0x9A7BFF, 1.0)
    # Two arches across each other, each leg a tapering box beam ( 41 m high in the middle ).
    for i in range(4):
        t = TAU * i / 4 + math.radians(7)
        c, s = math.cos(t), math.sin(t)
        rows = []
        for j in range(17):
            u = j / 16
            r, y = 51.5 * (1 - u), 41 * (1 - (1 - u) ** 2.3)
            slope = math.atan2(41 * 2.3 * (1 - u) ** 1.3, -51.5)
            nx, ny = math.sin(slope), -math.cos(slope)
            w, d = mix(1.0, 3.0, u ** 0.7), mix(0.8, 1.7, u)
            rows.append([(c * (r + a * nx * d) - s * b * w, y + a * ny * d, s * (r + a * nx * d) + c * b * w) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))])
        k.grid(white, rows, True, 30)
    # Lower legs that hold the saucer.
    for i in range(4):
        t = TAU * i / 4 + math.radians(7)
        c, s = math.cos(t), math.sin(t)
        k.pipe(white, [(c * r, y, s * r) for r, y in ((30, 0), (24, 8.5), (17, 14), (8, 17))], [0.9, 1.1, 1.2, 1.2], 6)
    k.turned(white, [(5.4, 0), (5.4, 15)], 24)
    k.turned(white, [(6, 14.6), (15, 15.6), (21, 17.4), (22.2, 18.2), (21, 18.6)], 48)
    k.turned(pane, [(20.4, 18.5), (19.2, 22.4)], 48)
    for i in range(32):
        t = TAU * i / 32
        k.pipe(white, [(math.cos(t) * 20.5, 18.5, math.sin(t) * 20.5), (math.cos(t) * 19.3, 22.4, math.sin(t) * 19.3)], 0.1, 3, caps=False)
    k.turned(white, [(19, 22.2), (20.6, 22.6), (20.6, 23.4), (14, 24.4), (0, 24.8)], 48)
    k.turned(white, [(3.4, 24.6), (3.4, 27), (0, 27.2)], 16)
    k.pipe(lit, [(math.cos(TAU * i / 48) * 21.6, 17.6, math.sin(TAU * i / 48) * 21.6) for i in range(49)], 0.2, 4, caps=False)
    # The low round building and pierced wall at its foot.
    k.turned(white, [(26, 0), (26, 4.6), (25.4, 4.6), (25.4, 0)], 48)
    for i in range(48):
        t = TAU * i / 48
        openings(k, dark, facing(math.cos(t) * 25.98, math.sin(t) * 25.98, math.cos(t), math.sin(t)), [(-0.8, 0.9), (0.8, 0.9)], 0.7, 2.1, 0.06)
        openings(k, dark, facing(math.cos(t) * 25.98, math.sin(t) * 25.98, math.cos(t), math.sin(t)), [(-0.8, 0.9), (0.8, 0.9)], 2.6, 4.0, 0.06)
    return k.node("theme-building", 6.0, 0.55, 10)


def century_tower():
    # One of the pair: a three-sided tower of 44 floors, all fine upright aluminium lines.
    k = Kit()
    metal, pane = paint("century", 0xD3D5D6, 0.45, 0.25), mat("la_centuryglass", 0x6E777C, 0.25, 0.3)
    # ( A side is 81 metres; blunt corners. The point at -z. )
    r = 45.5
    c = [(math.cos(TAU * i / 3 - TAU / 4) * r, math.sin(TAU * i / 3 - TAU / 4) * r) for i in range(3)]
    plan = []
    for i in range(3):
        a, b, p = c[i], c[(i + 1) % 3], c[i - 1]
        plan += [(mix(a[0], p[0], 0.035), mix(a[1], p[1], 0.035)), (mix(a[0], b[0], 0.035), mix(a[1], b[1], 0.035))]
    for F, h in sides(plan):
        k.poly(pane, F(-h, 9), F(h, 9), F(h, 170), F(-h, 170))
        n = max(1, round(h / 1.35))
        for i in range(n + 1):
            upright(k, metal, F, mix(-h, h, i / n), 0, 171, 0.62, 0.55, cap=False)
        strip(k, metal, F, -h, h, 166, 175, 0.62)
        strip(k, metal, F, -h, h, 7.6, 9.4, 0.3)
        k.poly(pane, F(-h, 0, -4), F(h, 0, -4), F(h, 8, -4), F(-h, 8, -4))
        for j in range(1, 11):
            strip(k, metal, F, -h, h, 9 + j * 15, 9.5 + j * 15, 0.12)
    cover(k, paint("roof", 0xBDB6A8, 0.95), plan, 174)
    cover(k, metal, plan, 9)
    return k.node("century-tower", 9.0, 0.5, 9)


def pacific_design_center():
    # The Blue Whale: a block-long shed of blue glass with a barrel vault along its back. ( +x is south-west... its long axis. )
    k = Kit()
    blue, line, dark = mat("la_whale", 0x2456A8, 0.15, 0.45), paint("whaleline", 0x4B7CC4, 0.35, 0.3), paint("dark", 0x2D2C2B, 0.9)
    hx = 80.6
    prof = [(38, 0), (38, 21), (33, 27), (24, 27), (24, 33), (14, 33)] + [(math.cos(math.pi * i / 10) * 14, 33 + math.sin(math.pi * i / 10) * 8.5) for i in range(1, 10)] + [(-14, 33), (-24, 33), (-24, 27), (-33, 27), (-38, 21), (-38, 0)]
    for (z0, y0), (z1, y1) in zip(prof, prof[1:]):
        k.poly(blue, (-hx, y0, z0), (hx, y0, z0), (hx, y1, z1), (-hx, y1, z1))
        long = math.hypot(z1 - z0, y1 - y0)
        n = max(1, round(long / 3.4))
        for i in range(n):
            q = i / n
            k.pipe(line, [(-hx, mix(y0, y1, q), mix(z0, z1, q)), (hx, mix(y0, y1, q), mix(z0, z1, q))], 0.1, 3, caps=False)
    for i in range(41):
        x = mix(-hx, hx, i / 40)
        k.pipe(line, [(x, y, z) for z, y in prof], 0.12 if i % 4 else 0.24, 3, caps=False)
    for x in (-hx, hx):
        k.poly(blue, *[(x, y, z) for z, y in prof])
        for i in range(1, 12):
            y = i * 3.4
            w = max(abs(z) for (z, yy), (z2, y2) in zip(prof, prof[1:]) if min(yy, y2) <= y <= max(yy, y2)) if y < 41 else 5
            k.pipe(line, [(x, y, -w), (x, y, w)], 0.1, 3, caps=False)
    k.turned(blue, [(9.5, 0), (9.5, 33), (0, 33)], 28, (-46, 0, 36))
    for i in range(28):
        t = TAU * i / 28
        k.pipe(line, [(-46 + math.cos(t) * 9.55, 0, 36 + math.sin(t) * 9.55), (-46 + math.cos(t) * 9.55, 33, 36 + math.sin(t) * 9.55)], 0.1, 3, caps=False)
    openings(k, dark, facing(0, -38, 0, -1), [(-20, 14), (20, 14)], 0, 5, 0.1)
    openings(k, dark, facing(0, 38, 0, 1), [(-10, 14), (30, 14)], 0, 5, 0.1)
    return k.node("blue-whale", 9.0, 0.5, 8)


def sail(k, m, a, b, y0, ya, yb, belly=3.0, lean=2.5, flare=0.0, back=True):
    """A bent sheet of steel standing on the line a-b, its outer face to the right of that; its top runs from ya to yb. belly: how far its middle swells out; lean: how far the top leans out."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    long = math.hypot(dx, dz)
    ox, oz = -dz / long, dx / long
    rows = []
    for j in range(8):
        v = j / 7
        row = []
        for i in range(9):
            u = i / 8
            top = mix(ya, yb, u) - 3.0 * math.sin(math.pi * u) * (0.35 if abs(ya - yb) > 4 else 0.8)
            q = belly * math.sin(math.pi * u) * (0.55 + 0.45 * v) + lean * v * v + flare * (u - 0.5) * v
            e = (u - 0.5) * long * 0.10 * v
            row.append((a[0] + dx * u + ox * q + dx / long * e, mix(y0, top, v), a[1] + dz * u + oz * q + dz / long * e))
        rows.append(row)
    k.grid(m, rows, angle=60)
    if back:
        k.grid(m, [[(x - ox * 0.9, y, z - oz * 0.9) for x, y, z in r] for r in rows], angle=60)
        k.grid(m, [rows[-1], [(x - ox * 0.9, y, z - oz * 0.9) for x, y, z in rows[-1]]], angle=20)
        for i in (0, -1):
            k.grid(m, [[r[i] for r in rows], [(r[i][0] - ox * 0.9, r[i][1], r[i][2] - oz * 0.9) for r in rows]], angle=20)


def disney_hall():
    # Great bent sheets of brushed steel, like sails, round a concert hall; a stone garden terrace behind. ( +x is Grand Avenue. )
    k = Kit()
    steel, bright, stone, pane, dark = mat("la_steel", 0xC9CED2, 0.3, 0.55), mat("la_steel2", 0xDCE0E3, 0.18, 0.65), paint("limestone", 0xCDBFA4), glass(0x3E4B52), paint("dark", 0x2D2C2B, 0.9)
    plain(k, stone, [(-45, -64), (-39, -65), (-5, -73), (30, -75), (42, -58), (50, -20), (48, 20), (46, 45), (34, 64), (-45, 64)], 0, 5.4, stone, 0.6)
    plain(k, pane, oblong(-24, 26, -40, 34), 5, 24, steel)
    F = facing(47.6, 8, 1, 0)
    for i in range(12):
        openings(k, pane, F, [((i - 5.5) * 4, 3.3)], 0.5, 4.6, 0.9)
    # ( Going round: each has its outer face to the right of a-b. )
    S = lambda a, b, y0, ya, yb, **q: sail(k, bright if q.pop("shine", False) else steel, a, b, y0, ya, yb, **q)  # noqa: E731
    # Grand Avenue's side, from the corner of First Street.
    S((46, -58), (50, -22), 4.4, 30, 22, belly=-3, lean=4)
    S((34, -52), (40, -16), 5, 25, 37, belly=4, lean=3)
    S((49, -24), (48, 2), 4.6, 19, 25, belly=3.5, lean=1.5, shine=True)
    S((38, -18), (36, 14), 5, 38, 31, belly=-4, lean=4)
    S((48, 0), (46, 34), 4.6, 26, 17, belly=-3.5, lean=3.5)
    S((34, 10), (30, 42), 5, 32, 36, belly=3, lean=2)
    S((46, 32), (30, 60), 4.6, 16, 23, belly=3, lean=2.5, shine=True)
    # The south-west end, and the garden.
    S((30, 44), (0, 50), 5, 30, 24, belly=4, lean=3)
    S((28, 60), (-6, 62), 4.6, 13, 17, belly=-2, lean=2)
    S((2, 46), (-28, 36), 5, 26, 33, belly=-3, lean=3.5)
    S((-24, 40), (-32, 6), 5, 34, 27, belly=4, lean=2)
    S((-30, 10), (-28, -26), 5, 26, 36, belly=-4, lean=3.5, shine=True)
    S((-28, -20), (-22, -52), 5, 35, 24, belly=3, lean=2)
    # First Street's end.
    S((-24, -46), (8, -58), 5, 22, 33, belly=3, lean=3)
    S((-8, -68), (24, -72), 4.6, 15, 27, belly=-2.5, lean=3.5)
    S((6, -56), (36, -50), 5, 35, 28, belly=-3, lean=3, shine=True)
    S((22, -72), (47, -56), 4.6, 28, 19, belly=3, lean=3)
    # The roofs between them, and glass where they part.
    k.poly(steel, (-26, 25, -44), (36, 27, -46), (36, 27, 40), (-26, 25, 36))
    # The entrance: steps up under the sails at the corner.
    for i in range(9):
        k.box(stone, (0.8, 0.5 * (9 - i), 20), (50.6 + i * 0.8, 0, -22))
    return k.node("disney-hall", 8.0, 0.6, 9)


def the_broad():
    # A white honeycomb veil, slanted eyes in rows, lifted at the two street corners like a skirt; one dent in its middle.
    k = Kit()
    veil, dark, pane = paint("veil", 0xF0EFEB, 0.6), paint("veildark", 0x5A5C5E, 0.8), glass(0x3E4B52)
    hx, hz, y0, y1 = 29.6, 29.0, 2.6, 23
    plain(k, pane, oblong(-hx + 1.5, hx - 1.5, -hz + 1.5, hz - 1.5), 0, 6)
    cover(k, veil, oblong(-hx, hx, -hz, hz), y1)
    for n, (F, h) in enumerate(sides(oblong(-hx, hx, -hz, hz))):
        front = abs(F(0, 0, 1)[0] - F(0, 0, 0)[0]) > 0.5 and F(0, 0, 1)[0] > 0
        cols = 26

        def low(s):
            e = max(0, (abs(s) - (h - 9)) / 9)
            return y0 + (4.6 * e * e if front else 0)
        dent = lambda s, y: -2.6 * math.exp(-((s + 2) / 5) ** 2 - ((y - 13) / 3.2) ** 2) if front else 0  # noqa: E731
        k.grid(veil, [[F(mix(-h, h, i / 40), max(low(mix(-h, h, i / 40)), mix(y0, y1 + 0.8, j / 10)), dent(mix(-h, h, i / 40), mix(y0, y1, j / 10))) for i in range(41)] for j in range(11)], angle=40)
        for j in range(9):
            y = y0 + 1.5 + j * 2.15
            for i in range(cols):
                s = mix(-h, h, (i + 0.5 + 0.5 * (j % 2)) / cols)
                if s > h - 1.2 or y < low(s) + 1.0:
                    continue
                d = dent(s, y) + 0.07
                k.poly(dark, F(s - 0.75, y - 0.75, d), F(s - 0.1, y - 0.55, d), F(s + 0.75, y + 0.65, d), F(s + 0.1, y + 0.5, d))
        # The ribs between the eyes, leaning.
        for i in range(-6, cols):
            s0, s1 = mix(-h, h, i / cols), mix(-h, h, i / cols) + 9.0
            a, b = max(-h, s0), min(h, s1)
            if b - a < 1:
                continue
            ya, yb = mix(y0, y1, (a - s0) / 9), mix(y0, y1, (b - s0) / 9)
            ya = max(ya, low(a))
            if front and abs((a + b) / 2 + 2) < 8:
                continue
            k.pipe(veil, [F(a, ya, 0.05), F(b, yb, 0.05)], 0.2, 4, caps=False)
    return k.node("the-broad", 6.0, 0.55, 11)


def library_tower():
    # 310 metres of pale granite and green-grey glass that goes from square-shouldered to round as it climbs, with a glass crown.
    k = Kit()
    stone, pane, crown, lit = paint("libstone", 0xD6CDBC, 0.7), mat("la_libglass", 0x6B8287, 0.18, 0.45), mat("la_libcrown", 0xA9C6CB, 0.2, 0.35), lamp("crown", 0xFFF1D0, 0.7)
    ring = lambda r, p=2.0, t=0.0: [(math.cos(TAU * i / 32 + t) * r * (abs(math.cos(TAU * i / 32 * 2)) ** p * 0.07 + 0.96), math.sin(TAU * i / 32 + t) * r * (abs(math.cos(TAU * i / 32 * 2)) ** p * 0.07 + 0.96)) for i in range(32)]  # noqa: E731
    for r, y0, y1 in ((28.5, 0, 92), (26.2, 92, 170), (23.4, 170, 222), (20.4, 222, 262), (17.2, 262, 292)):
        curtain(k, stone, pane, ring(r), y0, y1, 4.0, 2.9, 0.42, 0.18, 0.95, 0.35, stone, 1.0)
        k.turned(stone, [(r * 0.98, y1 - 1.6), (r * 1.05, y1 - 1.6), (r * 1.05, y1 + 0.8), (r * 0.98, y1 + 0.8)], 32)
    k.turned(crown, [(15.4, 292), (15.4, 307), (14.4, 310), (14.0, 310), (14.6, 306.6), (14.6, 296)], 32)
    k.turned(lit, [(14.4, 296), (14.4, 306)], 32)
    for i in range(32):
        t = TAU * i / 32
        k.pipe(stone, [(math.cos(t) * 15.5, 292, math.sin(t) * 15.5), (math.cos(t) * 15.5, 307, math.sin(t) * 15.5), (math.cos(t) * 14.4, 310.4, math.sin(t) * 14.4)], 0.2, 4, caps=False)
    k.turned(stone, [(14.5, 295), (0, 296)], 24)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        k.box(stone, (9, 34, 9), (math.cos(t) * 24.5, 0, math.sin(t) * 24.5))
    return k.node("library-tower", 11.0, 0.5, 8)


def sail_tower():
    # The tallest in the city: blue glass, a curved sail for a crown, and a spire at its edge, 335 metres.
    k = Kit()
    bar, pane, white, stone, lit = paint("sailbar", 0x8FA4B4, 0.4, 0.4), mat("la_sailglass", 0x4F7FA2, 0.12, 0.5), mat("la_sailcrown", 0xC9DCE6, 0.2, 0.35), paint("sailbase", 0xC9C4BA), lamp("sail", 0xD6EEFF, 0.8)
    # The low building and the podium between.
    curtain(k, bar, pane, [(6, 33), (41, 33), (40.1, 62.6), (7.7, 64.7)], 0, 40, 4.4, 4, 0.2, 0.15, 0.6, 0.4, stone, 1.2)
    plain(k, stone, [(-30, 32), (41, 32), (41, 8), (-42, 8)], 0, 18, stone, 1.0)
    # The tower: bowed long sides.
    def plan(w=1.0):
        out = [(mix(-36, 36, i / 12), -47 + 8 * (1 - (mix(-1, 1, i / 12)) ** 2) * -0.62) for i in range(13)]
        return [(x * w, z) for x, z in out] + [(x * w, 8 + 5 * (1 - (x / 36) ** 2)) for x, z in reversed(out)]
    p = plan()
    curtain(k, bar, pane, p, 0, 262, 4.2, 3.0, 0.16, 0.12, 0.22, 0.3, None)
    # The crown: its skin goes on up and curls over from one end to the other.
    cx = lambda u: mix(-36, 36, u)  # noqa: E731
    top = lambda u: 262 + 32 * math.sin(math.pi / 2 * u) ** 0.8  # noqa: E731
    for side in (0, 1):
        rows = []
        for j in range(6):
            row = []
            for i in range(13):
                u = i / 12
                x = cx(u)
                z = p[i][1] if side == 0 else p[25 - i][1]
                y = mix(262, top(u), j / 5)
                bend = 1 - 0.55 * (j / 5) ** 2 * u
                zc = -18
                row.append((x, y, zc + (z - zc) * bend))
            rows.append(row)
        k.grid(white, rows, angle=50)
        k.pipe(lit, rows[-1], 0.35, 4, caps=False)
        for i in range(13):
            k.pipe(bar, [r[i] for r in rows], 0.22, 3, caps=False)
    k.grid(white, [[(cx(i / 12), top(i / 12), -18 + (p[i][1] + 18) * (1 - 0.55 * i / 12)) for i in range(13)], [(cx(i / 12), top(i / 12), -18 + (p[25 - i][1] + 18) * (1 - 0.55 * i / 12)) for i in range(13)]], angle=30)
    for x in (-36, 36):
        u = 0 if x < 0 else 1
        k.poly(white, (x, 262, p[0][1]), (x, 262, 8), (x, top(u), -18 + 26 * (1 - 0.55 * u)), (x, top(u), -18 - 29 * (1 - 0.55 * u)))
    k.pipe(white, [(30, 285, -18), (30, 335, -18)], [1.5, 0.25], 8)
    k.ball(lamp("beacon", 0xFF4030, 2), 0.7, (30, 335, -18), (1, 1, 1), 6, 4)
    return k.node("sail-tower", 11.0, 0.55, 8)


def mirror_hotel():
    # Five round towers of mirrored glass on a concrete deck, with glass lifts running up the outside.
    k = Kit()
    pane, bar, stone, dark = mat("la_mirror", 0xB4C6D0, 0.1, 0.55), paint("mirrorbar", 0x5C6C78, 0.4, 0.4), paint("bonstone", 0xB9AF9F, 0.95), paint("dark", 0x2D2C2B, 0.9)
    base = [(43.6, 46.4), (-21, 46.9), (-47.4, 13.1), (-46.8, -43.2), (42.6, -42.8)]
    for y0, y1 in ((0, 6.4), (8.2, 13.4), (15.2, 20.4), (22.2, 26)):
        plain(k, stone, base, y0, y1, stone, 0.0)
    plain(k, dark, scaled(base, 0.95), 0, 25)
    for F, h in sides(base):
        for i in range(max(2, round(h / 8)) + 1):
            upright(k, stone, F, mix(-h, h, i / max(2, round(h / 8))), 0, 26, 2.2, 0.8)

    def drum(x, z, r, y1, n):
        k.turned(pane, [(r, 26), (r, y1)], n, (x, 0, z), angle=60)
        for j in range(int((y1 - 26) / 3.2) + 1):
            y = 26 + j * 3.2
            k.pipe(bar, [(x + math.cos(TAU * i / n) * r * 1.004, y, z + math.sin(TAU * i / n) * r * 1.004) for i in range(n + 1)], 0.11, 3, caps=False)
        for i in range(n):
            t = TAU * i / n
            k.pipe(bar, [(x + math.cos(t) * r * 1.004, 26, z + math.sin(t) * r * 1.004), (x + math.cos(t) * r * 1.004, y1, z + math.sin(t) * r * 1.004)], 0.09, 3, caps=False)
        k.turned(stone, [(r, y1), (r + 0.4, y1), (r + 0.4, y1 + 1.6), (r - 0.4, y1 + 1.6), (r - 0.4, y1 + 0.6), (0, y1 + 0.7)], n, (x, 0, z))
    drum(-2, 2, 17.5, 112, 32)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        x, z = -2 + math.cos(t) * 29, 2 + math.sin(t) * 29
        drum(x, z, 13.2, 99, 24)
        # A lift's shaft and its car.
        a = t + 0.75
        lx, lz = -2 + math.cos(a) * 20, 2 + math.sin(a) * 20
        k.box(stone, (3.4, 80, 3.4), (lx, 26, lz))
        k.turned(pane, [(0.2, 0), (1.7, 1), (1.7, 3.6), (0.2, 4.6)], 10, (-2 + math.cos(a) * 23, 48 + i * 11, 2 + math.sin(a) * 23))
    k.turned(dark, [(15.8, 113), (15.8, 116.5)], 32, (-2, 0, 2))
    k.turned(stone, [(16.4, 116.5), (16.4, 118), (0, 118.4)], 32, (-2, 0, 2))
    return k.node("mirror-hotel", 9.0, 0.6, 8)


def union_station():
    # 1939, half mission, half modern: white walls and red tiles, one great arched door edged in blue tile, tall windows, a clock tower. ( +x is Alameda Street. )
    k = Kit()
    white, tile, blue, pane, dark, brown, lit = paint("uswhite", 0xEFE9DC), paint("redtile", 0x8E4A38), paint("ustile", 0x3D5F86, 0.45), glass(0x4C565A), paint("dark", 0x2D2C2B, 0.9), paint("usbrown", 0x8A5E48, 0.7), lamp("usclock", 0xF6F2E6, 0.4)

    def gabled(x0, x1, z0, z1, y, rise, along):
        plan = oblong(x0, x1, z0, z1)
        plain(k, white, plan, 0, y)
        xm, zm, e = (x0 + x1) / 2, (z0 + z1) / 2, 1.0
        if along == "x":
            for z in (z0 - e, z1 + e):
                k.poly(tile, (x0 - e, y - 0.4, z), (x1 + e, y - 0.4, z), (x1 + e, y + rise, zm), (x0 - e, y + rise, zm))
            for x in (x0, x1):
                k.poly(white, (x, y, z0), (x, y, z1), (x, y + rise * 0.96, zm))
        else:
            for x in (x0 - e, x1 + e):
                k.poly(tile, (x, y - 0.4, z0 - e), (x, y - 0.4, z1 + e), (xm, y + rise, z1 + e), (xm, y + rise, z0 - e))
            for z in (z0, z1):
                k.poly(white, (x0, y, z), (x1, y, z), (xm, y + rise * 0.96, z))
    # The door's block, gable to the street; the old ticket hall to its north; the waiting room behind.
    gabled(42.7, 85, -25, 7, 15.5, 4.6, "x")
    gabled(49, 80.4, 7, 51.5, 14.2, 4.2, "z")
    gabled(0, 43, -21, 9, 13.8, 4.2, "x")
    gabled(-3, 0.5, -51, 82, 8, 1.6, "z")
    gabled(-66, -38, -64, 80, 7.5, 2.0, "z")
    plain(k, white, oblong(-38, -3, -64, 82), 0, 6.5, tile, 0.6)
    plain(k, white, oblong(58, 73, 51, 81), 0, 7.4, tile, 0.6)
    plain(k, white, oblong(4, 48, -63.5, -53), 0, 6.6, tile, 0.6)
    F = facing(85, -9, 1, 0)
    for half, m, d, y in ((7.4, brown, 0.06, 9.4), (6.4, blue, 0.12, 9.2), (5.6, white, 0.18, 9.0), (5.0, dark, 0.24, 9.0)):
        round_head(k, m, F, 0, half, 0.6, y, d, 16)
    k.box(brown, (14, 0.7, 3.4), (0, 4.0, 1.7), F)
    round_head(k, pane, F, 0, 3.6, 5.2, 8.4, 0.3, 12, blue, 0.4, 0.25)
    F = facing(80.4, 29, 1, 0)
    for s in (-16, -5.4, 5.4, 16):
        round_head(k, brown, F, s, 4.0, 0.8, 7.6, 0.06, 12)
        round_head(k, pane, F, s, 3.1, 0.8, 7.6, 0.12, 12, white, 0.3, 0.2)
        for q in (-1.0, 1.0):
            k.box(dark, (0.2, 9.4, 0.15), (s + q, 0.9, 0.12), F)
    k.box(brown, (44, 0.6, 3.0), (0, 3.8, 1.5), F)
    for z, n in ((9, 1), (-21, -1)):
        for i in range(5):
            round_head(k, pane, facing(5 + i * 8.4, z, 0, n), 0, 2.4, 2.4, 8.4, 0.07, 8, white, 0.4, 0.3)
    # The arcade south of the door, and its wall.
    G = facing(85, -41, 1, 0)
    k.box(white, (32, 6.4, 1.0), (0, 0, -0.5), G)
    k.box(tile, (33, 0.5, 5), (0, 6.4, -2.2), G)
    for i in range(6):
        round_head(k, dark, G, (i - 2.5) * 5.1, 1.9, 0, 3.2, 0.06, 8, white, 0.3, 0.2)
    # The tower.
    tx, tz, b = 68, -33, 4.6
    sq = oblong(tx - b, tx + b, tz - b, tz + b)
    plain(k, white, sq, 0, 30.4, white)
    plain(k, white, scaled(sq, 0.9), 30.4, 35.4, white, 0.4)
    k.turned(white, [(3.4, 35.4), (3.4, 37), (2.6, 37.2), (2.4, 38.6), (0.2, 39.4)], 8, (tx, 0, tz))
    k.pipe(dark, [(tx, 39, tz), (tx, 43.5, tz)], 0.12, 4)
    for F, h in sides(sq):
        k.poly(blue, *[F(math.cos(TAU * i / 24) * 2.3, 26.4 + math.sin(TAU * i / 24) * 2.3, 0.06) for i in range(24)])
        k.poly(lit, *[F(math.cos(TAU * i / 24) * 1.9, 26.4 + math.sin(TAU * i / 24) * 1.9, 0.12) for i in range(24)])
        k.pipe(dark, [F(0, 26.4, 0.2), F(0, 27.9, 0.2)], 0.09, 3)
        k.pipe(dark, [F(0, 26.4, 0.2), F(1.0, 26.0, 0.2)], 0.1, 3)
    for F, h in sides(scaled(sq, 0.9)):
        for s in (-1.8, 0, 1.8):
            round_head(k, dark, F, s, 0.62, 31, 33.4, 0.06, 6)
    # Planters with bowls on pillars, before the door.
    for i in range(4):
        for s in (-1, 1):
            x, z = 92 + i * 9, -9 + s * 8.4
            k.box(white, (2, 4, 2), (x, 0, z))
            k.box(white, (1.4, 1.6, 1.4), (x, 4, z), None, 1.9)
            k.box(white, (3.0, 0.3, 3.0), (x, 5.6, z))
    return k.node("la-union-station", 7.0, 0.5, 10)


def chinese_theatre():
    # 1927: curved white court walls, and between them a pagoda on two coral-red columns, a stone dragon behind, its copper roof swept up to a ridge. ( +x is Hollywood Boulevard. )
    k = Kit()
    wall, red, copper, stone, dark, gold, orn = paint("ctwall", 0xDDD9CD), paint("ctred", 0xD8502A, 0.6), paint("ctcopper", 0x9DB37A, 0.6, 0.1), paint("ctstone", 0x7C766C, 0.9), paint("ctdark", 0x36393C, 0.9), paint("ctgold", 0xC79A3C, 0.45, 0.45), paint("ctorn", 0x3F5A50, 0.6, 0.2)
    plain(k, wall, oblong(-32, 26, -21, 21.5), 0, 17, paint("roof", 0xBDB6A8, 0.95), 0.8)
    for s in (-1, 1):
        # A square front each side of the court, with an arch in it and a tall spire at its inner corner.
        plan = oblong(27, 44.3, min(s * 9.6, s * 23), max(s * 9.6, s * 23))
        plain(k, wall, plan, 0, 14.6, None, 0.5, stone)
        cover(k, paint("roof", 0xBDB6A8, 0.95), plan, 14.6)
        F = facing(44.3, s * 17.5, 1, 0)
        round_head(k, stone, F, 0, 4.0, 0, 3.4, 0.08, 12)
        round_head(k, dark, F, 0, 3.0, 0, 3.0, 0.14, 12)
        k.box(stone, (3, 3.6, 0.9), (0, 9.4, 0.3), F)
        k.box(copper, (4.2, 1.4, 1.6), (0, 13, 0.6), F, 0.5)
        k.box(dark, (4.8, 1.8, 0.4), (0, 7.4, 0.2), F)
        x, z = 42.4, s * 11.2
        k.box(wall, (4.4, 16.6, 4.4), (x, 0, z), None, 0.92)
        k.box(stone, (4.9, 0.9, 4.9), (x, 15, z))
        k.box(red, (0.5, 8, 1.8), (x + 2.35, 5.4, z))
        k.box(copper, (2.6, 7.6, 2.6), (x, 16.6, z), None, 0.56)
        pyramid(k, copper, oblong(x - 0.8, x + 0.8, z - 0.8, z + 0.8), 24.2, 26)
        for ax, az in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            k.pipe(orn, [(x + ax * 1.6, 16.4, z + az * 1.6), (x + ax * 2.1, 18, z + az * 2.1), (x + ax * 1.8, 19.6, z + az * 1.8)], [0.3, 0.22, 0.04], 4)
        for q in range(4):
            t = TAU * q / 4
            k.pipe(orn, [(x, 25.8, z), (x + math.cos(t) * 0.8, 26.8, z + math.sin(t) * 0.8), (x + math.cos(t) * 0.5, 28, z + math.sin(t) * 0.5)], 0.08, 3)
        # The court's curved wall, tiled along the top.
        arc = [(27 + math.cos(t) * 13, s * (8 + math.sin(t) * 10.6)) for t in (mix(math.pi * 0.98, math.pi * 0.42, i / 12) for i in range(13))]
        k.grid(wall, [[(x2, y, z2) for x2, z2 in arc] for y in (0, 11.4)], angle=40)
        k.pipe(red, [(x2, 11.6, z2) for x2, z2 in arc], 0.55, 5)
        for i in (3, 6, 9):
            x2, z2 = arc[i]
            k.box(stone, (0.9, 1.8, 0.9), (x2 + 0.4, 6.4, z2 - s * 0.4))
    # The pagoda.
    x0 = 27
    k.box(dark, (1, 19, 13), (x0, 0, 0))
    F = facing(x0 + 0.5, 0, 1, 0)
    k.box(stone, (6.0, 11.4, 0.5), (0, 4.6, 0.3), F)
    rng = random.Random(3)
    line = [(math.sin(j * 0.72) * 1.9, 5.8 + j * 0.62, 0.7) for j in range(16)]
    k.pipe(stone, [F(*q) for q in line], [0.5 - 0.02 * j for j in range(16)], 6)
    for j in range(26):
        k.ball(stone, 0.28 + rng.random() * 0.3, F((rng.random() - 0.5) * 5, 5.2 + rng.random() * 10, 0.55), (1, 1, 1), 5, 4)
    k.box(gold, (11.6, 3.6, 0.7), (0, 0, 0.5), F)
    for s in (-3.8, 0, 3.8):
        k.box(dark, (2.6, 2.7, 0.2), (s, 0, 0.9), F)
        k.box(gold, (1.9, 2.0, 0.1), (s, 0.3, 1.0), F)
    for s in (-1, 1):
        z = s * 7.2
        k.pipe(red, [(x0 + 3.2, 0, z), (x0 + 3.0, 10.4, z * 0.97)], [1.25, 1.02], 8)
        k.ball(orn, 1.5, (x0 + 3.2, 11.2, z * 0.97), (1, 1, 1), 8, 6)
        for q in range(3):
            k.box((red, gold, red)[q], (2.4 + q * 0.45, 1.7, 2.2 + q * 0.4), (x0 + 3.0, 12 + q * 1.8, z * 0.97))
        for q in range(4):
            k.pipe(orn, [(x0 + 3 + q * 0.4 - 0.6, 17, z), (x0 + 3.4 + q * 0.5 - 0.6, 20 + q * 0.5, z + s * 1.6), (x0 + 3.2 + q * 0.5 - 0.6, 24 + q * 0.8, z + s * 3.0)], [0.6, 0.42, 0.05], 4)
        # A pair of heavenly dogs in stone.
        k.box(wall, (1.8, 1.2, 1.5), (x0 + 6.4, 0, z * 1.12))
        k.pipe(wall, [(x0 + 5.8, 1.4, z * 1.12), (x0 + 6.3, 2.4, z * 1.12), (x0 + 6.7, 3.2, z * 1.12)], [0.62, 0.6, 0.55], 7)
    k.box(orn, (4.4, 1.5, 17), (x0 + 2.4, 17.2, 0))
    # Its roof: a sagging eave, and sides that curve up to a short ridge.
    rows = []
    for y, hx, hz, sag in ((18.4, 5.4, 8.8, 1.7), (19.4, 4.6, 7.4, 1.4), (22, 3.5, 5.7, 0.8), (25.4, 2.5, 4.4, 0.3), (28.6, 1.7, 3.5, 0.0), (29.4, 1.2, 3.2, 0.0)):
        ring = []
        for ax, az, bx, bz in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)):
            for i in range(6):
                u = i / 6
                ring.append((x0 + 1.6 + mix(ax, bx, u) * hx, y + sag * (2 * u - 1) ** 2, mix(az, bz, u) * hz))
        rows.append(ring)
    k.grid(copper, rows, True, 25)
    k.poly(copper, *rows[-1])
    for j in range(1, 9):
        y = 19 + j * 1.15
        q = min(4, max(0, next(i for i in range(5) if rows[i + 1][3][1] >= y - 0.01)))
        u = (y - rows[q][3][1]) / max(0.01, rows[q + 1][3][1] - rows[q][3][1])
        ring = [tuple(mix(a, b, max(0, min(1, u))) * (1.0 if n == 1 else 1.0) for n, (a, b) in enumerate(zip(p, r))) for p, r in zip(rows[q], rows[q + 1])]
        k.pipe(orn, ring + ring[:1], 0.09, 3, caps=False)
    for s in (-1, 1):
        k.pipe(gold, [(x0 + 1.6, 29.2, s * 3.1), (x0 + 1.6, 31, s * 3.3), (x0 + 1.6, 32.6, s * 3.0)], [0.34, 0.22, 0.05], 5)
    return k.node("chinese-theatre", 5.0, 0.55, 12)


def cinema_dome():
    # A cinema in a ball: three hundred and sixteen concrete panels, five and six sided.
    k = Kit()
    white, line, dark, lit = paint("cdwhite", 0xE9E5DB, 0.8), paint("cdline", 0xB3ADA1, 0.9), paint("dark", 0x2D2C2B, 0.9), lamp("marquee", 0xFFE3A0, 1.0)
    r, h = 21, 21
    at = lambda a, t: (math.cos(t) * math.cos(a) * r, math.sin(a) * h, math.sin(t) * math.cos(a) * r)  # noqa: E731
    k.turned(white, [(math.cos(a) * r, math.sin(a) * h) for a in (mix(0.0, 1.56, i / 14) for i in range(15))], 44, angle=60)
    n = 26
    for j in range(8):
        a0, a1, a2 = (0.10 + (j + q) * 0.172 for q in (0, 0.34, 1.0))
        m = n if j < 4 else 18 if j < 6 else 10
        for i in range(m):
            t = TAU * (i + 0.5 * (j % 2)) / m
            w = TAU / m / 2
            if a2 > 1.5:
                continue
            up = lambda p: tuple(c * 1.004 for c in p)  # noqa: E731
            k.pipe(line, [up(at(a1, t - w)), up(at(a0, t)), up(at(a1, t + w)), up(at(a2, t + w))], 0.09, 3, caps=False)
    F = facing(r - 1, 0, 1, 0)
    k.box(white, (30, 5.4, 6), (0, 0, 1.6), F)
    k.box(dark, (26, 3.6, 0.2), (0, 0.3, 4.7), F)
    k.box(white, (36, 1.6, 4.6), (0, 4.4, 5.4), F)
    k.box(lit, (35, 1.0, 0.2), (0, 4.7, 7.8), F)
    board(k, dark, facing(r + 7, 0, 1, 0), "CINEMA", 0, 5.2, 0.8, 0.05, 0.14)
    return k.node("cinema-dome", 6.0, 0.55, 11)


def car_museum():
    # The car museum in its red box, wrapped in ribbons of bent steel that stream round it like wind.
    k = Kit()
    red, steel, dark, pane = paint("cmred", 0xB3202A, 0.5), mat("la_ribbon", 0xD2D6D9, 0.28, 0.5), paint("dark", 0x2D2C2B, 0.9), glass(0x3E4B52)
    plan = [(-51, -15), (-33, -19), (-19.6, -47), (-0.3, -40), (-0.3, -26), (45, -26), (45, 28), (-10, 28)]
    plan = [(-44, -30), (43, -30), (43, 28), (-44, 28)]
    plain(k, red, plan, 0, 24, red, 0.8)
    for F, h in sides(plan):
        openings(k, pane, F, [((i - 4.5) * h / 5.4, h / 6.2) for i in range(10)], 0.4, 4.6, 0.1)
    # The ribbons: along two street sides and over the roof at the corner.
    path = [(-46, -33)] + [(mix(-44, 40, i / 16), -34) for i in range(17)] + [(45.5, -30)] + [(47, mix(-28, 30, i / 11)) for i in range(12)]
    rng = random.Random(11)
    for j in range(11):
        y = 5.8 + j * 1.9
        amp, ph, thick = 1.3 + rng.random() * 1.3, rng.random() * 6, 0.75 + rng.random() * 0.5
        rows = [[], [], [], []]
        for i, (x, z) in enumerate(path):
            u = i / (len(path) - 1)
            out = 0.8 + 1.3 * math.sin(u * 9 + ph + j * 0.35) ** 2
            up = y + amp * math.sin(u * 7.5 + ph) + 5.5 * math.exp(-((u - 0.56) / 0.12) ** 2) * (j / 10)
            nx, nz = (0, -1) if i < 17 else (0.7, -0.7) if i == 18 else (1, 0)
            for q, (dy, dd) in enumerate(((-thick, 0), (-thick * 0.7, 0.7), (thick * 0.7, 0.7), (thick, 0))):
                rows[q].append((x + nx * (out + dd), up + dy, z + nz * (out + dd)))
        k.grid(steel, rows, angle=40)
    for j in range(6):
        z = -31 + j * 4.2
        k.grid(steel, [[(x, 25.2 + 5.6 * math.exp(-((x - 34) / 18) ** 2) + 0.8 * math.sin(x * 0.11 + j), z + e + 2.2 * math.sin(x * 0.06 + j)) for x in range(-40, 47, 6)] for e in (-1.2, 1.2)], angle=40)
    return k.node("car-museum", 7.0, 0.55, 10)


def movie_museum():
    # A film museum's cinema: a great concrete ball with its underside showing, a glass dome over the terrace on top. ( And the department store's gold corner beside it. )
    k = Kit()
    stone, pane, bar, gold, dark, white = paint("mmstone", 0xC9C4BA, 0.85), mat("la_mmglass", 0xB6CDD6, 0.1, 0.3, 0xB6CDD6, 0.05, 0.45), paint("mmbar", 0xE4E6E6, 0.5, 0.2), paint("mmgold", 0xD9A93C, 0.3, 0.7), paint("dark", 0x2D2C2B, 0.9), paint("mmwhite", 0xE6E1D4)
    r, c = 22, 21
    prof = [(math.sin(t) * r, c - math.cos(t) * r) for t in (mix(0.42, 1.85, i / 14) for i in range(15))]
    k.turned(stone, prof, 48, angle=60)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(dark, [(math.cos(t) * q * 1.002, y, math.sin(t) * q * 1.002) for q, y in prof], 0.07, 3, caps=False)
    k.turned(stone, [(21.2, 27), (0, 27.1)], 40)
    dome = [(math.sin(t) * r, c - math.cos(t) * r) for t in (mix(1.85, 3.1, i / 9) for i in range(10))]
    k.turned(pane, dome, 40, angle=60)
    for i in range(20):
        t = TAU * i / 20
        k.pipe(bar, [(math.cos(t) * q, y, math.sin(t) * q) for q, y in dome], 0.14, 3, caps=False)
    for q, y in dome[1:-1:2]:
        k.pipe(bar, [(math.cos(TAU * i / 40) * q, y, math.sin(TAU * i / 40) * q) for i in range(41)], 0.12, 3, caps=False)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        k.pipe(stone, [(math.cos(t) * 12, 0, math.sin(t) * 12), (math.cos(t) * 11, 6, math.sin(t) * 11)], [2.4, 2.8], 8)
    # ( A bridge of glass to the old store. )
    k.box(bar, (18, 0.5, 4), (-27, 16, 6))
    k.box(pane, (18, 3, 4), (-27, 16.5, 6))
    return k.node("movie-museum", 6.0, 0.55, 10)


def street_lights():
    # Two hundred and two old street lamps in close rows, painted one grey, all lit.
    k = Kit()
    grey, globe = paint("ulgrey", 0xA9AAA4, 0.6), lamp("globe", 0xFFF3D6, 1.1)
    rng = random.Random(9)
    for i in range(9):
        for j in range(13):
            x, z = (i - 4) * 2.5, (j - 6) * 1.9
            tall = 7.6 if abs(j - 6) < 2 else 6.9 if abs(j - 6) < 4 else 6.2 if abs(j - 6) < 5 else 5.4
            k.turned(grey, [(0.36, 0), (0.34, 0.5), (0.2, 0.9), (0.24, 1.2), (0.13, 1.5), (0.09, tall - 0.6), (0.2, tall - 0.4), (0.14, tall)], 6, (x, 0, z))
            if tall > 7 and i % 2 == 0:
                for s in (-0.45, 0.45):
                    k.pipe(grey, [(x, tall - 0.4, z), (x, tall - 0.3, z + s), (x, tall, z + s)], 0.05, 3, caps=False)
                    k.ball(globe, 0.27, (x, tall + 0.24, z + s), (1, 1.1, 1), 6, 5)
            else:
                k.ball(globe, 0.3, (x, tall + 0.3, z), (1, 1.15, 1), 6, 5)
    k.box(paint("ulbase", 0xC7C3B8, 0.95), (23, 0.14, 26), (0, 0, 0))
    return k.node("street-lights", 3.0, 0.55, 12)


def pier_wheel():
    # The pier's wheel: red and yellow gondolas, all bulbs, run on sunshine.
    k = Kit()
    white, red, yellow, blue = paint("pwwhite", 0xEEF0F0, 0.5, 0.1), paint("pwred", 0xD23A2E, 0.5), paint("pwyel", 0xF0C23A, 0.5), paint("pwblue", 0x3F74C0, 0.5)
    bulb = [lamp("pw%d" % i, t, 1.5) for i, t in enumerate((0xFFE7A0, 0xFF6A5A, 0x6AC8FF))]
    c, r, n = 14.6, 12.6, 20
    for z in (-1.1, 1.1):
        for q, w in ((r, 0.16), (r * 0.62, 0.11), (2.2, 0.16)):
            k.pipe(white, [(math.cos(TAU * i / 40) * q, c + math.sin(TAU * i / 40) * q, z) for i in range(41)], w, 4, caps=False)
        for i in range(n):
            t = TAU * i / n
            k.pipe(white, [(0, c, z), (math.cos(t) * r, c + math.sin(t) * r, z)], 0.09, 3, caps=False)
            for q in (0.35, 0.55, 0.75, 0.95):
                k.ball(bulb[(i + int(q * 10)) % 3], 0.15, (math.cos(t) * r * q, c + math.sin(t) * r * q, z * 1.12), (1, 1, 1), 4, 3)
    for i in range(n):
        t = TAU * i / n
        x, y = math.cos(t) * (r + 0.1), c + math.sin(t) * (r + 0.1)
        k.pipe(white, [(x, y, -1.1), (x, y, 1.1)], 0.09, 4)
        m = red if i % 2 else yellow
        k.turned(m, [(0.5, -2.1), (0.95, -1.8), (1.0, -1.1)], 10, (x, y, 0))
        k.turned(m, [(1.15, -0.1), (0.7, 0.2), (0.05, 0.45)], 10, (x, y, 0))
        for e in (-0.9, 0.9):
            k.pipe(white, [(x + e, y - 1.2, 0), (x + e, y - 0.1, 0)], 0.05, 3, caps=False)
    for z in (-1, 1):
        for s in (-1, 1):
            k.pipe(blue, [(s * 7, 0, z * 3.0), (0, c, z * 1.6)], 0.34, 6)
    k.pipe(blue, [(0, c, -1.9), (0, c, 1.9)], 0.6, 10)
    k.box(blue, (17, 1.0, 7), (0, 0, 0))
    k.box(yellow, (17.2, 0.25, 7.2), (0, 1.0, 0))
    # The coaster beside it: a yellow track on a trestle.
    path = [(-14, 5, -9), (-4, 9, -11), (8, 15, -12), (18, 14, -13), (26, 6, -17), (30, 4, -24), (24, 9, -30), (12, 11, -31), (0, 5, -29), (-12, 4, -26), (-18, 7, -18), (-14, 5, -9)]
    line = []
    for i in range(len(path) - 1):
        a, b, d, e = path[i - 1] if i else path[-2], path[i], path[i + 1], path[i + 2] if i + 2 < len(path) else path[1]
        for j in range(5):
            t = j / 5
            line.append(tuple(0.5 * (2 * q + (w - p) * t + (2 * p - 5 * q + 4 * w - v) * t * t + (3 * q - p - 3 * w + v) * t ** 3) for p, q, w, v in zip(a, b, d, e)))
    line.append(path[-1])
    for o in (-0.5, 0.5):
        k.pipe(yellow, [(x, y, z + o) for x, y, z in line], 0.14, 4, caps=False)
    for x, y, z in line[::2]:
        k.pipe(red, [(x, 0, z - 0.8), (x, y, z - 0.5)], 0.12, 4, caps=False)
        k.pipe(red, [(x, 0, z + 0.8), (x, y, z + 0.5)], 0.12, 4, caps=False)
    return k.node("pier-wheel", 4.0, 0.6, 12)


def pier_gate():
    # The blue arch over the top of the pier's ramp, its letters in neon.
    k = Kit()
    blue, white, rim, neon = paint("pgblue", 0x2F62A8, 0.5), paint("pgwhite", 0xF2F0E8, 0.6), paint("pgrim", 0xE9B93C, 0.4, 0.2), lamp("pgneon", 0xFFF2C8, 1.3)
    F = facing(0, 0, 1, 0)
    half, foot = 9.0, 5.2
    top = lambda s: foot + 3.4 * math.sqrt(max(0, 1 - (s / (half + 0.4)) ** 2)) + 1.0  # noqa: E731
    low = lambda s: foot + 0.7 * math.sqrt(max(0, 1 - (s / half) ** 2))  # noqa: E731
    ss = [mix(-half, half, i / 24) for i in range(25)]
    for d in (-0.45, 0.45):
        k.grid(blue, [[F(s, low(s), d) for s in ss], [F(s, top(s), d) for s in ss]], angle=20)
    for f, m in ((low, rim), (top, rim)):
        k.pipe(m, [F(s, f(s), 0) for s in ss], 0.5 if f is top else 0.36, 6)
        for d in (-0.6, 0.6):
            if f is top:
                k.pipe(neon, [F(s, f(s) - 0.45, d) for s in ss[1:-1]], 0.07, 4, caps=False)
    for s in (-half, half):
        k.pipe(blue, [F(s, 0, 0), F(s, foot + 1.4, 0)], 0.4, 10)
        k.ball(rim, 0.6, F(s, foot + 1.9, 0), (1, 1, 1), 8, 6)
    for d, n in ((0.5, 1), (0.5, -1)):
        G = facing(n * 0.02, 0, n, 0)
        board(k, white, G, "SANTA MONICA", 0, 8.0, 1.05, d, 0.17, step=1.0, thin=0.62)
        board(k, white, G, "PIER", 0, 6.72, 0.62, d, 0.12, step=1.1, thin=0.7)
    return k.node("pier-gate", 3.0, 0.6, 14)


def venice_sign():
    # The letters hung across Windward Avenue, as they were in 1905.
    k = Kit()
    white, wire, post, bulb = paint("vswhite", 0xF4F1E8, 0.6), paint("dark", 0x2D2C2B, 0.9), paint("vspost", 0x4A5650, 0.6, 0.2), lamp("bulbs", 0xFFE7A8, 1.6)
    F = facing(0, 0, 1, 0)
    half = 10.5
    sag = lambda s: 9.4 - 1.5 * (1 - (s / half) ** 2)  # noqa: E731
    for s in (-half, half):
        k.pipe(post, [F(s, 0, 0), F(s, 9.8, 0)], [0.17, 0.12], 8)
        k.turned(post, [(0.36, 0), (0.34, 0.7), (0.2, 1.0)], 8, F(s, 0, 0))
    for o in (0, -1.75):
        k.pipe(wire, [F(mix(-half, half, i / 20), sag(mix(-half, half, i / 20)) + (0 if o == 0 else o + 0.12), 0) for i in range(21)], 0.035, 3, caps=False)
    for i in range(41):
        s = mix(-half, half, i / 40)
        k.ball(bulb, 0.075, F(s, sag(s) - 0.09, 0), (1, 1.2, 1), 4, 3)
    board(k, white, F, "VENICE", 0, sag(0) - 0.86, 1.6, 0.1, 0.34, step=1.6, thin=0.74)
    return k.node("venice-sign", 2.0, 0.6, 14)


def big_donut():
    # A drive-in of 1953 with a doughnut ten metres high on its roof.
    k = Kit()
    dough, glaze, white, pane, red, steel = paint("dough", 0xC58A4C, 0.8), paint("glaze", 0xB0743A, 0.45), paint("bdwhite", 0xF1EFE8, 0.8), glass(0x4C5A60), paint("bdred", 0xC23A30, 0.5), paint("bdsteel", 0x8E9498, 0.4, 0.5)
    plain(k, white, oblong(-6, 6, -4.6, 4.6), 0, 3.2, white)
    k.box(red, (14.4, 0.6, 11), (0, 3.2, 0))
    k.box(white, (14.6, 0.2, 11.2), (0, 3.8, 0))
    for F, h in sides(oblong(-6, 6, -4.6, 4.6)):
        openings(k, pane, F, [(0, 1.7 * h)], 1.1, 2.8, 0.06)
    R, r, c = 3.55, 1.45, 9.1
    rows = [[((R + r * math.cos(TAU * i / 14)) * math.sin(TAU * j / 40), c + (R + r * math.cos(TAU * i / 14)) * math.cos(TAU * j / 40), r * 1.05 * math.sin(TAU * i / 14)) for i in range(14)] for j in range(41)]
    # ( It faces along x: turned a quarter. )
    k.grid(dough, [[(z, y, x) for x, y, z in ro] for ro in rows], True, 60)
    for s in (-1, 1):
        k.grid(glaze, [[(s * (r + 0.07) * 1.05 * math.sin(a), c + (R + (r + 0.07) * math.cos(a)) * math.cos(TAU * j / 40), (R + (r + 0.07) * math.cos(a)) * math.sin(TAU * j / 40)) for a in (mix(0.42 + (0.09 * math.sin(j * 1.9)), math.pi - 0.42 + 0.09 * math.sin(j * 2.3), q / 6) for q in range(7))] for j in range(41)], angle=60)
    for s in (-3, 3):
        k.pipe(steel, [(0, 3.8, s), (0, 6.6, s * 0.9)], 0.16, 5)
        k.pipe(steel, [(-3, 3.8, s), (0, 6.4, s * 0.9)], 0.12, 5)
    return k.node("big-donut", 3.0, 0.6, 14)


def light_pylons():
    # The ring of glass columns at the airport's gate, that change colour after dark.
    k = Kit()
    tones = [0xFF6AB0, 0x9A6AFF, 0x4A9AFF, 0x46E0D0, 0x7AF07A]
    white, bar = paint("lpwhite", 0xE9ECEC, 0.5), paint("lpbar", 0x8E9498, 0.5, 0.4)
    n = 15
    for i in range(n):
        t = TAU * i / n
        x, z = math.cos(t) * 27, math.sin(t) * 27
        m = mat("la_lp%d" % (i % 5), tones[i % 5], 0.35, 0, tones[i % 5], 0.55)
        k.turned(white, [(2.1, 0), (2.1, 0.9), (1.9, 1.0)], 12, (x, 0, z))
        k.turned(m, [(1.85, 1), (1.85, 30.6), (0, 30.7)], 12, (x, 0, z))
        for j in range(7):
            y = 1 + j * 4.9
            k.turned(bar, [(1.85, y), (1.97, y), (1.97, y + 0.22), (1.85, y + 0.22)], 12, (x, 0, z))
    return k.node("light-pylons", 5.0, 0.7, 8)


def coliseum():
    # 1923: a great oval of seats half sunk in the ground, and at its east end a screen of arches with a gabled one in the middle and a torch on top. ( +x is Figueroa Street and the statues. )
    k = Kit()
    stone, seat, grey, grass, sand, dark, pane, flame, bronze = paint("colstone", 0xDCD5C3), paint("colseat", 0x8E2A30, 0.7), paint("colgrey", 0xA8A49A), paint("colgrass", 0x4F8A3C, 0.95), paint("colsand", 0xC7B79A, 0.95), paint("dark", 0x2D2C2B, 0.9), glass(0x4C5A60), lamp("flame", 0xFFB24A, 2.2), paint("colbronze", 0x6E5A3C, 0.5, 0.4)
    cx, cz, n = -65, -12, 72
    ang = [mix(0.42, TAU - 0.42, i / n) for i in range(n + 1)]
    ring = lambda a, b, y: [(cx + math.cos(t) * a, y, cz + math.sin(t) * b) for t in ang]  # noqa: E731
    k.grid(seat, [ring(mix(104, 134, j / 4), mix(54, 86, j / 4), mix(1.2, 8.0, j / 4)) for j in range(5)], angle=30)
    k.grid(grey, [ring(134, 86, 8.0), ring(134, 86, 9.2), ring(138, 90, 9.2)], angle=20)
    k.grid(seat, [ring(mix(138, 156, j / 3), mix(90, 111, j / 3), mix(9.2, 16.4, j / 3)) for j in range(4)], angle=30)
    k.grid(stone, [ring(156, 111, 16.4), ring(156, 111, 17.6), ring(158.5, 113.5, 17.6), ring(158.5, 113.5, 0)], angle=20)
    for i in range(0, n + 1, 3):
        t = ang[i]
        k.pipe(grey, [(cx + math.cos(t) * mix(105, 156, u), mix(1.4, 16.6, u) + 0.12, cz + math.sin(t) * mix(55, 111, u)) for u in (0, 0.55, 0.64, 1)], 0.5, 4, caps=False)
    for i in range(n):
        t, q = (ang[i] + ang[i + 1]) / 2, ang[i]
        x, z = cx + math.cos(t) * 158.5, cz + math.sin(t) * 113.5
        nx, nz = math.cos(t) / 158.5, math.sin(t) / 113.5
        l = math.hypot(nx, nz)
        F = facing(x, z, nx / l, nz / l)
        openings(k, dark, F, [(0, 4.2)], 0.4, 5.4, 0.35)
        openings(k, dark, F, [(0, 4.2)], 8.4, 13.4, 0.35)
    # The field and the ground round it.
    k.poly(sand, *[(cx + math.cos(TAU * i / 48) * 104, 0.12, cz + math.sin(TAU * i / 48) * 54) for i in range(48)])
    k.poly(grass, *[(cx + x, 0.2, cz + z) for x, z in ((-56, -26), (56, -26), (56, 26), (-56, 26))])
    for i in range(21):
        k.box(stone, (0.3, 0.05, 50), (cx - 50 + i * 5, 0.2, cz))
    # The box for the press, on the south side.
    k.box(stone, (62, 22, 13), (cx, 14, cz + 106))
    for j in range(5):
        k.box(pane, (60, 2.4, 0.4), (cx, 16.2 + j * 3.9, cz + 99.4))
        k.box(pane, (60, 2.4, 0.4), (cx, 16.2 + j * 3.9, cz + 112.6))
    # Two video walls at the east end, and the screen of arches between.
    for s in (-1, 1):
        k.box(dark, (2.4, 14, 26), (56, 15, cz + s * 66))
        for q in (-9, 9):
            k.box(stone, (1.4, 15, 1.4), (56, 0, cz + s * 66 + q))
    x0 = 78
    k.box(stone, (13, 0.9, 112), (x0, 0, cz))
    for s in (-1, 1):
        for i in range(8):
            z = cz + s * (14.5 + i * 5.4)
            k.box(stone, (4.4, 11.6, 1.9), (x0, 0.9, z))
        for f in (-2.2, 2.2):
            for i in range(7):
                zc = cz + s * (17.2 + i * 5.4)
                F = facing(x0 + f, zc, 1 if f > 0 else -1, 0)
                arc = [(math.cos(math.pi * q / 8) * 1.75, 8.6 + math.sin(math.pi * q / 8) * 1.75) for q in range(9)]
                k.grid(stone, [[F(a, y, 0) for a, y in arc], [F(a, 12.5, 0) for a, y in arc]], angle=10)
        k.box(stone, (4.4, 0.4, 38), (x0, 12.5, cz + s * 33.4))
        k.box(stone, (5.2, 1.0, 39), (x0, 12.9, cz + s * 33.4))
        k.box(stone, (8, 15, 8), (x0, 0.9, cz + s * 56))
    # The middle: a tall arch, two lower ones stepping up to it on each side, under a stepped gable.
    for f in (-3, 3):
        F = facing(x0 + f, cz, 1 if f > 0 else -1, 0)
        out = [(-13.6, 13), (-13.6, 14.6), (-9.6, 17.4), (-4.2, 21.6), (4.2, 21.6), (9.6, 17.4), (13.6, 14.6), (13.6, 13)]
        spans = [(-11, 1.8, 9), (-6.4, 1.9, 11), (0, 3.4, 13), (6.4, 1.9, 11), (11, 1.8, 9)]
        top = lambda s: next(mix(a[1], b[1], (s - a[0]) / (b[0] - a[0])) for a, b in zip(out[1:], out[2:]) if a[0] <= s <= b[0] + 1e-6)  # noqa: E731
        edge = -13.6
        for c, h, y in spans + [(15.6, 2, 0)]:
            k.poly(stone, F(edge, 0.9), F(c - h, 0.9), F(c - h, top(c - h)), F(edge, top(edge)))
            edge = c + h
        for c, h, y in spans:
            arc = [(c + math.cos(math.pi * q / 12) * h, y + math.sin(math.pi * q / 12) * h) for q in range(13)]
            k.grid(stone, [[F(a, b, 0) for a, b in arc], [F(a, top(a), 0) for a, b in arc]], angle=10)
    for c, h, y in ((-11, 1.8, 9), (-6.4, 1.9, 11), (0, 3.4, 13), (6.4, 1.9, 11), (11, 1.8, 9)):
        path = [(c - h, 0.9), (c - h, y)] + [(c - math.cos(math.pi * q / 12) * h, y + math.sin(math.pi * q / 12) * h) for q in range(1, 12)] + [(c + h, y), (c + h, 0.9)]
        k.grid(stone, [[(x0 + f, b, cz + a) for a, b in path] for f in (-3, 3)], angle=30)
    out = [(-13.6, 0.9), (-13.6, 14.6), (-9.6, 17.4), (-4.2, 21.6), (4.2, 21.6), (9.6, 17.4), (13.6, 14.6), (13.6, 0.9)]
    k.grid(stone, [[(x0 + f, b, cz + a) for a, b in out] for f in (-3, 3)], angle=20)
    k.turned(stone, [(2.6, 21.6), (2.4, 23), (1.9, 23.2), (1.4, 29.6), (1.7, 30), (1.7, 30.8), (1.2, 31)], 12, (x0, 0, cz))
    k.turned(bronze, [(1.1, 31), (2.2, 32.6), (2.2, 33), (0, 33)], 14, (x0, 0, cz))
    k.pipe(flame, [(x0, 33, cz), (x0 + 0.2, 34.6, cz), (x0, 36.4, cz)], [1.3, 0.9, 0.05], 7)
    # The two bronze athletes on their gate, out in front.
    for s in (-1, 1):
        k.box(dark, (1.4, 6, 1.4), (x0 + 24, 0, cz + s * 2.6))
        k.pipe(bronze, [(x0 + 24, 7.0, cz + s * 1.5), (x0 + 24, 8.6, cz + s * 1.5), (x0 + 24, 10.2, cz + s * 1.5)], [0.34, 0.42, 0.55], 7)
    k.box(dark, (1.8, 1.0, 8.4), (x0 + 24, 6, cz))
    return k.node("la-coliseum", 9.0, 0.5, 8)


def ballpark():
    # The ballpark in the ravine, 1962: four decks of pastel seats in a great fan, and zigzag roofs over the bleachers. ( +x is the outfield. )
    k = Kit()
    white, dark, grass, clay, pane, steel = paint("bpwhite", 0xE7E4DA), paint("dark", 0x2D2C2B, 0.9), paint("bpgrass", 0x4B8F3C, 0.95), paint("bpclay", 0xA9694A, 0.95), glass(0x4C5A60), paint("bpsteel", 0x9FB6C4, 0.5, 0.3)
    tones = [paint("bpyel", 0xE9C04E, 0.7), paint("bpora", 0xE08A4A, 0.7), paint("bpsea", 0x6FBFB4, 0.7), paint("bpsky", 0x6FA6D2, 0.7)]
    inner = [(95, -67), (58, -50), (26, -32), (4, -19), (-6, -6), (-6, 6), (4, 20), (26, 36), (58, 54), (94, 70)]
    outer = [(117, -118), (80, -125), (28, -107), (-28, -76), (-74, -44), (-74, 44), (-28, 76), (28, 107), (80, 127), (114, 121)]

    def dense(pts):
        out = []
        for i in range(len(pts) - 1):
            a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
            for j in range(5):
                t = j / 5
                out.append(tuple(0.5 * (2 * q + (w - p) * t + (2 * p - 5 * q + 4 * w - v) * t * t + (3 * q - p - 3 * w + v) * t ** 3) for p, q, w, v in zip(a, b, c, d)))
        return out + [pts[-1]]
    I, O = dense(inner), dense(outer)
    at = lambda f, y: [(mix(a[0], b[0], f), y, mix(a[1], b[1], f)) for a, b in zip(I, O)]  # noqa: E731
    for n, (f0, f1, y0, y1) in enumerate(((0.0, 0.36, 0.8, 8.4), (0.30, 0.50, 11.4, 17), (0.46, 0.70, 20.4, 29), (0.68, 0.93, 32.6, 43))):
        k.grid(tones[n], [at(mix(f0, f1, j / 3), mix(y0, y1, j / 3)) for j in range(4)], angle=20)
        if n:
            k.grid(white, [at(f0, y0 + 0.9), at(f0 - 0.004, y0 - 1.0), at(f0 + 0.06, y0 - 1.4), at(1.0, y0 - 1.4)], angle=20)
        A, B = at(f0, y0 + 0.15), at(f1, y1 + 0.15)
        for i in range(0, len(A), 2):
            k.pipe(white, [A[i], B[i]], 0.35, 3, caps=False)
    for y in (0, 10, 19, 31.2, 43.6):
        k.grid(white, [at(1.0, y), at(1.0, y + 1.3)], angle=20)
    k.grid(dark, [at(0.94, 0), at(0.94, 43.6)], angle=30)
    A = at(1.0, 0)
    for i in range(0, len(A), 1):
        k.box(white, (1.4, 44.8, 1.4), (A[i][0], 0, A[i][2]))
    k.grid(steel, [at(0.80, 47.6), at(1.02, 46)], angle=20)
    k.grid(steel, [at(0.80, 47.3), at(1.02, 45.7)], angle=20)
    for e in (0, -1):
        for f0, f1, y0, y1 in ((0, 0.36, 0.8, 8.4), (0.36, 0.7, 8.4, 29), (0.7, 1.0, 29, 43.6)):
            a, b, c, d = (at(f, y)[e] for f, y in ((f0, 0), (f1, 0), (f1, y1), (f0, y0)))
            k.poly(white, a, b, c, d)
    # The field.
    k.poly(grass, *[(x, 0.14, z) for x, z in [(-6, -6), (4, -19), (26, -32), (58, -50), (95, -67), (112, -52), (125, -20), (127, 8), (120, 36), (94, 70), (58, 54), (26, 36), (4, 20), (-6, 6)]])
    k.poly(clay, *[(12 + 0, 0.2, 0.5)] + [(12 + math.cos(t) * 44, 0.2, 0.5 + math.sin(t) * 44) for t in (mix(-0.8, 0.8, i / 12) for i in range(13))])
    k.poly(grass, (17, 0.26, 0.5), (32, 0.26, -14), (47, 0.26, 0.5), (32, 0.26, 15))
    k.turned(clay, [(2.8, 0.3), (0, 0.55)], 12, (30.5, 0, 0.5))
    # The bleachers behind the outfield, under their folded roofs; the screens over them.
    for s in (-1, 1):
        arc = [(12 + math.cos(t) * 122, 0.5 + math.sin(t) * 122) for t in (s * mix(0.16, 0.62, i / 10) for i in range(11))]
        far = [(12 + math.cos(t) * 142, 0.5 + math.sin(t) * 142) for t in (s * mix(0.16, 0.62, i / 10) for i in range(11))]
        k.grid(tones[0], [[(x, 3, z) for x, z in arc], [(x, 12, z) for x, z in far]], angle=30)
        k.grid(white, [[(x, 0, z) for x, z in arc], [(x, 3, z) for x, z in arc]], angle=30)
        k.grid(white, [[(x, 0, z) for x, z in far], [(x, 13, z) for x, z in far]], angle=30)
        rows = []
        for q in (0.25, 1.12):
            row = []
            for i in range(21):
                a, b = min(9, i // 2), i / 2 - min(9, i // 2)
                x = mix(mix(arc[a][0], arc[a + 1][0], b), mix(far[a][0], far[a + 1][0], b), q)
                z = mix(mix(arc[a][1], arc[a + 1][1], b), mix(far[a][1], far[a + 1][1], b), q)
                row.append((x, 16.5 + (2.2 if i % 2 else 0), z))
            rows.append(row)
        k.grid(steel, rows, angle=10)
        k.grid(steel, [[(x, y - 0.3, z) for x, y, z in ro] for ro in rows], angle=10)
        for i in range(0, 11, 2):
            k.pipe(white, [(far[i][0], 12, far[i][1]), (far[i][0], 17, far[i][1])], 0.3, 5)
        # A six-sided screen each side.
        cx, cz = 12 + math.cos(s * 0.4) * 150, 0.5 + math.sin(s * 0.4) * 150
        F = facing(cx, cz, -math.cos(s * 0.4), -math.sin(s * 0.4))
        hexa = [(-17, 27), (-13, 20.5), (13, 20.5), (17, 27), (13, 33.5), (-13, 33.5)]
        k.poly(dark, *[F(a, b, 0.4) for a, b in hexa])
        k.grid(white, [[F(a * 1.03, 27 + (b - 27) * 1.05, d) for a, b in hexa + hexa[:1]] for d in (0.5, -1)], angle=20)
        k.poly(white, *[F(a * 1.03, 27 + (b - 27) * 1.05, -1) for a, b in reversed(hexa)])
        for q in (-9, 9):
            k.pipe(white, [F(q, 0, -0.5), F(q, 21, -0.5)], 0.6, 6)
    # Lights along the top.
    B = at(0.97, 47)
    for i in (4, 11, 18, 27, 34, 41):
        x, y, z = B[min(i, len(B) - 1)]
        k.pipe(white, [(x, 44, z), (x, 60, z)], 0.35, 5)
        k.box(lamp("bplight", 0xFFF7E0, 1.5), (1.2, 4, 9), (x, 58, z))
    return k.node("la-ballpark", 9.0, 0.5, 8)


def royce_hall():
    # The university's hall, 1929: two unmatched brick towers and three arches between, after a church in Milan. ( +x looks south over the lawn. )
    k = Kit()
    brick, trim, tile, dark, pane = paint("rbrick", 0xCB9A78), paint("rtrim", 0xE2D3B8), paint("redtile", 0x9C4F3A), paint("dark", 0x2D2C2B, 0.9), glass(0x4C5A60)
    plain(k, brick, oblong(-33, 39, -30, 30), 0, 15.5, None, 0.8, trim)
    for z0, z1, y, x1 in ((-30, 30, 15.5, 39),):
        for z in (z0 - 1, z1 + 1):
            k.poly(tile, (-34, y, z), (x1 + 1, y, z), (x1 + 1, y + 5.6, 0), (-34, y + 5.6, 0))
        for x in (-33.2, x1):
            k.poly(brick, (x, y, z0), (x, y, z1), (x, y + 5.4, 0))
    plain(k, brick, oblong(-17, 22, 30, 41.5), 0, 9.5, tile, 0.6, trim)
    plain(k, brick, oblong(-49, 22, -47, -30), 0, 9.5, tile, 0.6, trim)
    plain(k, brick, oblong(39, 41, -18.8, 13.8), 0, 13.6, trim, 0.5, trim)
    F = facing(41, -2.5, 1, 0)
    for s in (-8, 0, 8):
        round_head(k, dark, F, s, 2.5, 0, 6.4, 0.08, 14, trim, 0.7, 0.4)
    for i in range(9):
        round_head(k, dark, F, (i - 4) * 1.75, 0.55, 9.6, 11.2, 0.08, 6, trim, 0.2, 0.2)
    G = facing(39, 0, 1, 0)
    k.poly(trim, *[G(math.cos(TAU * i / 20) * 2.2, 17.2 + math.sin(TAU * i / 20) * 2.2, 0.1) for i in range(20)])
    k.poly(pane, *[G(math.cos(TAU * i / 20) * 1.7, 17.2 + math.sin(TAU * i / 20) * 1.7, 0.16) for i in range(20)])
    for y in (3.4, 6.8, 10.2):
        for H, h in sides(oblong(-33, 39, -30, 30)):
            k.box(trim, (2 * h, 0.28, 0.16), (0, y, 0.06), H)
    for n in (-1, 1):
        for i in range(8):
            round_head(k, pane, facing(-27 + i * 8, n * 30, 0, n), 0, 1.3, 10.4, 12.6, 0.12, 8, trim, 0.3, 0.2)
    # The towers: ( unlike each other in their windows. )
    for cz, b, tall in ((-35, 5.2, 33.5), (30.4, 5.2, 33.5)):
        cx = 28.4
        sq = oblong(cx - b, cx + b, cz - b, cz + b)
        plain(k, brick, sq, 0, tall, None, 0.6, trim)
        k.poly(tile, *[(x, tall + 0.2, z) for x, z in sq])
        pyramid(k, tile, sq, tall + 0.3, tall + 3.4)
        for H, h in sides(sq):
            for j, y in enumerate((9, 14, 19, 24)):
                k.box(trim, (2 * h, 0.35, 0.25), (0, y, 0.1), H)
                w = (1, 2, 2, 3)[j]
                if j < 3:
                    for q in range(w):
                        round_head(k, dark, H, (q - (w - 1) / 2) * 2.4, 0.6, y + 1.2, y + 3.2, 0.08, 6, trim, 0.22, 0.2)
            for q in (-2.2, 0, 2.2) if cz < 0 else (-3, -1, 1, 3):
                round_head(k, dark, H, q, 0.85 if cz < 0 else 0.72, 25.4, 29.8, 0.08, 8, trim, 0.25, 0.25)
            for q in range(9):
                k.box(trim, (0.5, 0.8, 0.35), ((q - 4) * 1.15, tall - 2.0, 0.15), H)
            for q in (-h + 0.6, h - 0.6):
                upright(k, brick, H, q, 0, tall - 1, 1.2, 0.35)
    for i in range(6):
        k.box(trim, (0.7, 0.16 * (6 - i), 30), (41.6 + i * 0.7, 0, -2.5))
    return k.node("royce-hall", 6.0, 0.5, 11)


BUILD = {"la-city-hall": city_hall, "beverly-hills-city-hall": beverly_hills_city_hall, "griffith-observatory": griffith_observatory, "capitol-records": capitol_records, "eastern-columbia": eastern_columbia, "wiltern": wiltern,
         "hollywood-sign": hollywood_sign, "watts-towers": watts_towers, "theme-building": theme_building, "century-tower": century_tower, "blue-whale": pacific_design_center,
         "disney-hall": disney_hall, "the-broad": the_broad, "library-tower": library_tower, "sail-tower": sail_tower, "mirror-hotel": mirror_hotel, "la-union-station": union_station, "chinese-theatre": chinese_theatre, "cinema-dome": cinema_dome,
         "car-museum": car_museum, "movie-museum": movie_museum, "street-lights": street_lights, "pier-wheel": pier_wheel, "pier-gate": pier_gate, "venice-sign": venice_sign, "big-donut": big_donut, "light-pylons": light_pylons, "la-coliseum": coliseum, "la-ballpark": ballpark, "royce-hall": royce_hall}

if __name__ == "__main__":
    main(BUILD)

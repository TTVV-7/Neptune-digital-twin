"""Osaka's best-known buildings for City Drive, one file each, as tokyo.py's are: worked from their own footprints on
the open map, their known heights, and photographs that were only looked at. No real shop's name or mark is on any.

    ~/bl/bin/python scripts/blender/osaka.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from japan import chidori, fish, great_hall, lights, pagoda, paints, stones, turn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix, table  # noqa: E402
from tokyo import SIDES, facing, gabled, gate, lattice, ruled, skirt  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402


def osaka_castle():
    # The keep of 1931 on the stone base of the 1620s: white walls in five roofs of green copper edged with gold, a gable the
    # width of the front in the lowest, and on top a black storey with gilded tigers, a railing round it and two gold fish.
    k = Kit()
    white, tile, gold = mat("oc_white", 0xEDEAE0, 0.9), mat("oc_copper", 0x4F8576, 0.6, 0.12), mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    trim, black, slit = mat("oc_trim", 0xD9D5C8, 0.85), mat("oc_black", 0x1B1C1E, 0.5), mat("jp_slit", 0x24262A, 0.7)
    stones(k, 23.0, 21.0, 19.6, 17.6, 0, 13.0, 2.2, seed=4, curve=0.5)

    def body(a, b, y0, y1, na, nb, w=0.8, h=1.3, skirting=True):
        for ax, az in SIDES:
            half, far, n = (b, a, nb) if ax else (a, b, na)
            F = facing(ax * far, az * far, ax, az)
            k.poly(white, F(-half, y0), F(half, y0), F(half, y1), F(-half, y1))
            if skirting:
                k.box(black, (2 * half + 0.1, (y1 - y0) * 0.24, 0.14), (0, y0, 0.05), F)
            for i in range(n):
                s = mix(-half, half, (i + 0.5) / n)
                for d in (-0.62, 0.62):
                    k.box(slit, (w, h, 0.1), (s + d, y0 + (y1 - y0) * 0.45, 0.02), F)
                k.box(trim, (3.0, 0.14, 0.16), (s, y0 + (y1 - y0) * 0.45 + h, 0.05), F)
            for h2, d in ((0.35, 0.5), (0.8, 0.9)):
                k.box(trim, (2 * half + d, 0.4, 0.3 + d), (0, y1 - 0.9 + h2, 0), F)

    def roof(a, b, a1, b1, y0, y1, over, lift=1.0):
        skirt(k, tile, trim, a + over, b + over, a1, b1, y0, y1, lift=lift, rib=0.9, rows=5, thick=0.42)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.ball(gold, 0.34, (sx * (a + over), y0 + lift + 0.3, sz * (b + over)), (1, 1.5, 1), 6, 4)

    body(18.6, 16.6, 13.0, 20.2, 6, 5)
    roof(18.6, 16.6, 15.6, 13.6, 20.2, 24.0, 2.6)
    body(15.4, 13.4, 23.2, 28.0, 5, 4)
    roof(15.4, 13.4, 12.4, 10.6, 28.0, 31.2, 2.4)
    body(12.2, 10.4, 30.6, 35.2, 4, 3)
    roof(12.2, 10.4, 9.0, 8.0, 35.2, 38.4, 2.3)
    body(8.8, 7.8, 37.8, 42.0, 3, 3)
    roof(8.8, 7.8, 7.2, 6.4, 42.0, 43.8, 2.0, 0.8)
    # The gables: one the front's own width, a smaller one higher, pairs on the sides.
    for s in (-1, 1):
        chidori(k, tile, white, trim, gold, facing(s * 19.6, 0, s, 0), 20.8, 11.6, 7.4, 7.0, slits=5)
        chidori(k, tile, white, trim, gold, facing(s * 13.0, 0, s, 0), 35.7, 6.6, 5.2, 5.0, slits=3)
        chidori(k, tile, white, trim, gold, facing(0, s * 14.4, 0, s), 28.5, 7.6, 5.4, 5.0, slits=3)
        for x in (-7.8, 7.8):
            chidori(k, tile, white, trim, gold, facing(x, s * 17.4, 0, s), 20.8, 5.6, 4.0, 5.0, slits=2)
    # The top: black and gold, open under its eaves.
    a, b = 6.6, 5.9
    k.box(black, (2 * a, 6.0, 2 * b), (0, 43.4, 0))
    k.box(black, (2 * a + 3.2, 0.35, 2 * b + 3.2), (0, 46.2, 0))
    for ax, az in SIDES:
        half, far = (b, a) if ax else (a, b)
        F = facing(ax * far, az * far, ax, az)
        for y in (46.9, 47.5):
            k.box(gold if y > 47 else black, (2 * half + 3.0, 0.14, 0.14), (0, y, 1.45), F)
        for i in range(9):
            k.box(black, (0.16, 1.1, 0.16), (mix(-half - 1.45, half + 1.45, i / 8), 46.5, 1.45), F)
            k.box(gold, (0.24, 0.24, 0.24), (mix(-half - 1.45, half + 1.45, i / 8), 47.55, 1.45), F)
        # A tiger either side, crouched: gilded, striped by the dark behind it.
        for s in (-1, 1):
            m = s * half * 0.5
            for q, h, w, t in ((0.0, 44.5, 1.5, 0.75), (0.95, 44.9, 0.5, 0.62), (-0.9, 44.6, 0.7, 0.5)):
                x, y, z = F(m + s * q, h, 0.12)
                k.ball(gold, 1, (x, y, z), (0.16 if ax else w, t, w if ax else 0.16), 8, 6)
            for q in (-1.2, -0.6, 0.4, 1.0):
                k.box(gold, (0.24, 0.8, 0.16), (m + s * q, 43.6, 0.1), F)
            k.pipe(gold, [F(m - s * 1.4, 44.7, 0.14), F(m - s * 2.0, 45.3, 0.14), F(m - s * 1.6, 45.9, 0.14)], 0.12, 5)
        for i in range(5):
            k.box(gold, (0.2, 2.6, 0.12), (mix(-half, half, i / 4), 46.6, 0.04), F)
        k.box(mat("oc_pane", 0x40382C, 0.4), (2 * half - 0.6, 1.9, 0.06), (0, 47.0, 0.0), F)
        k.box(gold, (2 * half, 0.22, 0.2), (0, 49.0, 0.1), F)
    roof(a, b, 4.3, 4.6, 49.4, 51.8, 2.9, 1.1)
    mark = k.mark()
    gabled(k, tile, white, trim, 4.6, 4.3, 51.7, 3.6, rib=0.8, rows=4, over=1.1, gold=gold)
    for s in (-1, 1):
        fish(k, gold, (0, 55.6, s * 5.0), 2.3, -s)
    turn(k, mark)
    # The stair up the base, and the porch at its head.
    for i in range(14):
        k.box(mat("jp_stone0", 0x9A9384, 0.95), (0.9, 13.0 * (1 - (i + 0.5) / 14), 7.0), (20.5 + i * 0.95, 0, -9.5))
    k.box(white, (3.4, 4.2, 6.6), (20.2, 13.0, 0))
    skirt(k, tile, trim, 2.9, 4.6, 0.3, 2.0, 17.2, 19.4, at=(20.4, 0), lift=0.4, rib=0.8, rows=3, thick=0.3)
    k.box(slit, (0.2, 3.0, 3.4), (21.95, 13.1, 0))
    return k.node("osaka-castle", 7.0, 0.42, 12)


def tsutenkaku():
    # The tower of 1956 over a crossing in Shinsekai: four legs with the street between them, a shaft of white lattice, a
    # deck that flares like a lampshade, and the ball on top that's lit in the colour of tomorrow's weather.
    k = Kit()
    steel, pane = mat("tsu_steel", 0xD5DADD, 0.5, 0.2), glass(0x51636C)
    grey, dark = mat("tsu_grey", 0xAEB4B6, 0.7, 0.1), mat("tsu_dark", 0x4C5357, 0.7, 0.1)
    lit = mat("tsu_lit", 0xE8F2FF, 0.4, 0, 0xCFE4FF, 0.8)
    prof = [(0, 12.2), (8, 10.6), (17, 8.6), (26, 6.6), (38, 5.2), (52, 4.4), (66, 4.2), (76, 4.6), (84, 5.6)]
    half = lambda y: table(prof, y)[0]  # noqa: E731
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(grey, (4.6, 2.2, 4.6), (sx * 12.0, 0, sz * 12.0), taper=0.8)
            k.pipe(steel, [(sx * half(y), y, sz * half(y)) for y in (0, 8, 17)], 1.0, 4, 0.8, caps=False)
            for dx, dz in ((3.4, 0), (0, 3.4)):
                k.pipe(steel, [(sx * (half(1) - dx), 1, sz * (half(1) - dz)), (sx * (half(9) - dx * 0.6), 9, sz * (half(9) - dz * 0.6))], 0.42, 4, caps=False)
    # The round hall over the street, two storeys of glass, its belly painted.
    k.turned(mat("tsu_belly", 0x8FB7C4, 0.7), [(0.5, 8.4), (11.6, 8.6)], 24)
    k.turned(grey, [(11.6, 8.6), (12.6, 9.0), (12.6, 10.2)], 24)
    k.turned(pane, [(12.3, 10.2), (12.3, 13.4)], 24)
    k.turned(grey, [(12.7, 13.4), (12.7, 14.4)], 24)
    k.turned(pane, [(12.3, 14.4), (12.3, 17.2)], 24)
    k.turned(grey, [(12.9, 17.2), (12.9, 18.4), (6, 18.8)], 24)
    for i in range(24):
        a = TAU * i / 24
        k.box(steel, (0.35, 8.8, 0.35), (math.cos(a) * 12.45, 9.4, math.sin(a) * 12.45))
    white = lambda y: steel  # noqa: E731
    lattice(k, 0, half, [18.4, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84], 0.62, 0.45, white, 1)
    for y in range(24, 84, 6):
        k.box(steel, (2 * half(y) + 0.3, 0.3, 2 * half(y) + 0.3), (0, y - 0.15, 0))
    k.box(mat("tsu_shaft", 0x9FA8AC, 0.7), (4.6, 68, 4.6), (0, 18, 0))
    # A long lit board up each side of the shaft: plain bars of light.
    for ax, az in SIDES:
        F = facing(ax * 5.6, az * 5.6, ax, az)
        k.box(dark, (3.6, 38, 0.5), (0, 30, 0), F)
        for i in range(13):
            k.box(lit if i % 3 else mat("tsu_blue", 0x2F6FD0, 0.5, 0, 0x2F6FD0, 0.6), (2.6, 1.9, 0.12), (0, 31.4 + i * 2.8, 0.28), F)
    # The deck, wider as it goes up; eight sides.
    t = TAU / 16
    for rows, m in ((((5.4, 80), (7.2, 84)), steel), (((7.2, 84), (8.1, 87)), pane), (((8.3, 87), (8.5, 88.2)), steel), (((8.4, 88.2), (9.3, 91.4)), pane), (((9.5, 91.4), (9.8, 92.8)), steel),
                    (((9.8, 92.8), (7.0, 94.4), (6.4, 94.6)), grey), (((6.2, 94.6), (6.2, 97.4)), pane), (((6.6, 97.4), (6.6, 98.4), (3.0, 99.4)), steel)):
        k.turned(m, list(rows), 8, turn=t, angle=20)
    for i in range(24):
        a, c = TAU * i / 24, math.cos(TAU / 16)
        q = c / math.cos((a % (TAU / 8)) - TAU / 16)
        k.pipe(steel, [(math.cos(a) * r * q, y, math.sin(a) * r * q) for r, y in ((7.3, 84), (8.35, 88), (9.45, 91.6))], 0.12, 4, caps=False)
    k.turned(mat("tsu_amber", 0xE8B25A, 0.5, 0, 0xFFB347, 0.6), [(8.62, 87.4), (8.72, 87.8)], 8, turn=t)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(steel, [(math.cos(a) * 9.7, 92.6, math.sin(a) * 9.7), (math.cos(a) * 9.9, 94.6, math.sin(a) * 9.9)], 0.1, 4)
    k.turned(steel, [(9.9, 94.4), (9.9, 94.6)], 8, turn=t)
    k.turned(lit, [(2.4, 99.2), (2.8, 100.4), (2.8, 102.4), (2.2, 103.4)], 16)
    k.turned(steel, [(2.9, 101.2), (3.0, 101.3), (2.9, 101.5)], 16)
    k.pipe(steel, [(0, 103, 0), (0, 108, 0)], 0.3, 6, 0.08)
    # A round clock on the shaft's south side.
    k.pipe(steel, [(0, 76, 5.4), (0, 76, 6.2)], 2.6, 20)
    k.pipe(mat("tsu_face", 0xF4F3EC, 0.6, 0, 0xF4F3EC, 0.3), [(0, 76, 6.2), (0, 76, 6.3)], 2.2, 20)
    k.box(dark, (0.2, 1.7, 0.1), (0, 76, 6.36))
    k.box(dark, (1.2, 0.2, 0.1), (0.5, 75.9, 6.36))
    return k.node("tsutenkaku", 7.0, 0.45, 12)


def umeda_sky():
    # Two towers of mirror glass joined over your head by a garden with a round hole in it, escalators crossing the gap in
    # tubes of steel.
    k = Kit()
    pane, frame = glass(0x8FB4C6), mat("us_frame", 0xC3CDD2, 0.45, 0.35)
    pale, dark = mat("us_pale", 0xB9BEBF, 0.7, 0.1), mat("us_dark", 0x6E777C, 0.6, 0.2)
    roof = mat("us_roof", 0x9A9C99, 0.95)
    for s in (-1, 1):
        z0, z1 = sorted((s * 27.4, s * 54.8))
        ruled(k, frame, pane, oblong(-27.5, 28, z0, z1), 0, 138, 3.7, 4.0, (0.09, 0.14), 0.2, roof, 0.4)
        # (A recess of pale stone up the middle of each outer face, and one lift of windows in it.)
        F = facing(0, s * 54.8, 0, s)
        k.box(pale, (11, 138, 0.7), (0, 0, 0.1), F)
        for i in range(34):
            k.box(dark, (7.4, 1.8, 0.2), (0, 3 + i * 4, 0.42), F)
        for x in (-27.6, 28.1):
            F = facing(x, s * 41, 1 if x > 0 else -1, 0)
            k.box(pale, (6.0, 138, 0.6), (0, 0, 0.1), F)
            for i in range(34):
                k.box(dark, (3.6, 1.8, 0.2), (0, 3 + i * 4, 0.36), F)
    # The garden in the air: a slab as wide as both, two storeys deep, a hole through it.
    hole = [(math.cos(TAU * i / 48) * 15.5, math.sin(TAU * i / 48) * 15.5) for i in range(48)]

    def edge(x, z):
        q = min(28.0 / max(1e-6, abs(x)), 54.8 / max(1e-6, abs(z)))
        return (x * q, z * q)

    corners = [(28.0, 54.8), (-28.0, 54.8), (-28.0, -54.8), (28.0, -54.8)]
    rim = [edge(x, z) for x, z in hole]
    for c in corners:
        j = min(range(48), key=lambda i: math.dist(rim[i], c))
        rim[j] = c
    for y0, y1, m in ((138, 140.5, frame), (140.5, 146, pane), (146, 148, frame), (148, 153.5, pane), (153.5, 157, frame), (157, 163, pane), (163, 166, frame)):
        k.grid(m, [[(x, y0, z) for x, z in rim], [(x, y1, z) for x, z in rim]], True, 20)
        k.grid(m if m is frame else dark, [[(x, y0, z) for x, z in hole], [(x, y1, z) for x, z in hole]], True, 60)
    for y, m in ((138, frame), (166, roof)):
        k.grid(m, [[(x, y, z) for x, z in rim], [(x, y, z) for x, z in hole]], True, 20)
    for i in range(48):
        x, z = rim[i]
        k.box(frame, (0.35, 28, 0.35), (x, 138, z))
    # The deck round the hole, open to the sky, with its railing.
    for r, y in ((16.4, 171.0), (24.5, 171.0)):
        k.turned(frame, [(r, y - 0.2), (r + 0.25, y), (r, y + 0.2)], 48)
    k.grid(frame, [[(math.cos(TAU * i / 48) * r, 169.4, math.sin(TAU * i / 48) * r) for i in range(48)] for r in (15.5, 25.0)], True, 20)
    k.turned(pale, [(25.0, 166), (25.0, 169.4)], 48)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(frame, [(math.cos(a) * 24.5, 169.4, math.sin(a) * 24.5), (math.cos(a) * 24.5, 171, math.sin(a) * 24.5)], 0.1, 4)
    for s in (-1, 1):
        k.box(pale, (18, 5, 9), (0, 166, s * 42))
        k.box(frame, (0.5, 7, 9.4), (s * 9, 166, s * 42))
    # The two escalators, each a round truss from one tower to the hole's edge; the lifts' two masts and the bridge.
    for s in (-1, 1):
        p, q = (s * 6, 120, s * 27.6), (s * 6, 139, -s * 12.5)
        k.pipe(glass(0x9DB9C4), [p, q], 1.7, 10)
        for i in range(12):
            t = i / 11
            c = [mix(a, b, t) for a, b in zip(p, q)]
            k.pipe(frame, [(c[0], c[1] - 0.12, c[2]), (c[0], c[1] + 0.12, c[2] + 0.01)], 2.2, 10)
        for d in (-2.0, 2.0):
            k.pipe(frame, [(p[0] + d, p[1], p[2]), (q[0] + d, q[1], q[2])], 0.24, 5)
        k.box(dark, (4.2, 136, 3.4), (-s * 13, 0, s * 25.6))
        for y in range(8, 136, 8):
            k.box(frame, (4.6, 0.4, 3.8), (-s * 13, y, s * 25.6))
    k.box(pane, (5, 4, 55), (-20, 86, 0))
    k.box(frame, (5.6, 0.5, 55), (-20, 90, 0))
    k.box(frame, (5.6, 0.5, 55), (-20, 85.6, 0))
    # The low hall at their feet.
    k.box(pale, (40, 5, 26), (0, 0, 0))
    k.box(roof, (42, 0.6, 28), (0, 5, 0))
    return k.node("umeda-sky", 12.0, 0.5, 8)


def abeno_harukas():
    # Three hundred metres in three boxes, each set back from the one below, pale glass with a fine frit; braces show at the
    # corners and in three open bands. The department store fills the block beside it.
    k = Kit()
    pane, frame = glass(0x9DB6BE), mat("ah_frame", 0xCFD8DB, 0.45, 0.3)
    dark, roof = mat("ah_dark", 0x77858B, 0.6, 0.2), mat("ah_roof", 0x9FA29F, 0.95)
    brace = mat("ah_brace", 0xE4EAEC, 0.45, 0.2)
    steps = [(-36, 46, 0, 78), (-36, 22, 78, 192), (-36, -3, 192, 296)]
    z0, z1 = -134.5, -63
    for x0, x1, y0, y1 in steps:
        ruled(k, frame, pane, oblong(x0, x1, z0, z1), y0, y1, 3.6, 4.3, (0.1, 0.16), 0.18, roof, 1.6)
        # Braces in the corner bays.
        for s, z in ((-1, z0), (1, z1)):
            F = facing((x0 + x1) / 2, z, 0, s)
            half = (x1 - x0) / 2
            for e in (-1, 1):
                n = max(2, round((y1 - y0) / 26))
                for i in range(n):
                    a, b = mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n)
                    m = (a + b) / 2
                    k.pipe(brace, [F(e * half, a, 0.3), F(e * (half - 9), m, 0.3), F(e * half, b, 0.3)], 0.42, 4)
    for x0, x1, y in ((-36, 46, 70), (-36, 22, 184), (-36, -3, 286)):
        for ax, az in SIDES:
            half, cx, cz = ((z1 - z0) / 2, (x1 if ax > 0 else x0), (z0 + z1) / 2) if ax else ((x1 - x0) / 2, (x0 + x1) / 2, (z1 if az > 0 else z0))
            F = facing(cx, cz, ax, az)
            k.box(dark, (2 * half, 7.0, 0.3), (0, y, 0.12), F)
            n = max(3, round(half * 2 / 7.5))
            for i in range(n):
                a, b = mix(-half, half, i / n), mix(-half, half, (i + 1) / n)
                k.pipe(brace, [F(a, y, 0.4), F((a + b) / 2, y + 7, 0.4), F(b, y, 0.4)], 0.3, 4)
            for h in (y, y + 7):
                k.box(brace, (2 * half, 0.5, 0.5), (0, h - 0.25, 0.3), F)
    # The gardens on the setbacks, and the helipad.
    green = mat("ah_green", 0x5C7A45, 0.95)
    for x0, x1, y in ((23, 45, 78), (-2, 21, 192)):
        for i in range(5):
            k.box(green, (x1 - x0 - 6, 2.4, 4.4), ((x0 + x1) / 2, y, mix(z0 + 8, z1 - 8, i / 4)))
    k.box(frame, (22, 1.0, 22), (-19.5, 298.5, -98))
    for s in (-1, 1):
        k.box(dark, (6, 3, 14), (-19.5 + s * 9, 296, -98))
    # The store: a pale block in three heights.
    cream, shop = mat("ah_cream", 0xD9D3C4, 0.85), glass(0x56676E)
    ruled(k, cream, shop, [(-37, -60), (40, -60), (38, 34), (-30, 28)], 0, 52, 6.5, 5.2, (0.5, 0.5), 0.3, roof, 1.4)
    ruled(k, cream, shop, [(-41, 28), (18, 33), (6, 88), (-12, 135), (-49, 132), (-42, 92)], 0, 44, 6.5, 5.2, (0.5, 0.5), 0.3, roof, 1.4)
    for x, z in ((40.4, -14), (20.0, 40)):
        k.box(glass(0x7FA3B0), (0.6, 30, 18), (x, 8, z))
    k.box(frame, (6, 0.8, 90), (43, 6, -14))
    return k.node("abeno-harukas", 14.0, 0.5, 8)


def dotonbori_crab():
    # A seafood house on Dōtonbori: a giant crab on its front with its legs out over the street, lattice windows lit from
    # behind and rows of lanterns above it, an octopus on the corner of the roof. (No house's name; the letters say "crab".)
    k = Kit()
    wood, dark, paper = mat("db_wood", 0x5A3A28, 0.85), mat("db_dark", 0x2A1E18, 0.85), mat("db_paper", 0xF6E3B4, 0.7, 0, 0xFFD98A, 0.55)
    red, deep, pale = mat("db_red", 0xD2371F, 0.5), mat("db_deep", 0xA82A18, 0.55), mat("db_pale", 0xF0D9B8, 0.6)
    lant, tile = mat("db_lantern", 0xE8452B, 0.6, 0, 0xE8452B, 0.45), mat("tk_tile", 0x5B6166, 0.6, 0.15)
    a, b, top = 7.6, 7.8, 22.0
    k.box(dark, (2 * a, top, 2 * b), (0, 0, 0))
    k.box(mat("db_roof", 0x8E8A82, 0.95), (2 * a + 0.2, 0.3, 2 * b + 0.2), (0, top, 0))
    for ax, az in SIDES:
        half, far = (b, a) if ax else (a, b)
        F = facing(ax * far, az * far, ax, az)
        front = ax == 1
        for f in range(5):
            y = 4.4 + f * 3.5
            if front and f in (0, 1):
                continue
            k.box(paper, (2 * half - 0.5, 2.3, 0.1), (0, y + 0.2, 0.05), F)
            for i in range(13):
                k.box(wood, (0.12, 2.3, 0.2), (mix(-half + 0.2, half - 0.2, i / 12), y + 0.2, 0.08), F)
            for h in (0.2, 0.95, 1.7, 2.4):
                k.box(wood, (2 * half - 0.3, 0.1, 0.2), (0, y + h, 0.1), F)
            k.box(wood, (2 * half + 0.3, 0.5, 0.9), (0, y + 2.7, 0.3), F)
            if front:
                lights(k, F, lant if f % 2 else paper, 12, half - 0.6, y + 2.1, 0.3, 0.8, 1.0)
    F = facing(a, 0, 1, 0)
    # The way in: a tiled eave, curtains, tanks of light.
    k.box(paper, (13.6, 2.6, 0.1), (0, 0.5, 0.06), F)
    for i in range(9):
        k.box(wood, (0.2, 3.4, 0.3), (mix(-7.4, 7.4, i / 8), 0, 0.1), F)
    for i in range(5):
        k.box(red, (1.3, 1.1, 0.06), (-3 + i * 1.5, 2.2, 0.5), F)
    k.grid(tile, [[F(mix(-8.0, 8.0, i / 40), y + (0.1 if i % 2 else 0), d) for i in range(41)] for d, y in ((1.7, 3.5), (0.8, 3.95), (0.0, 4.6))], False, 50)
    k.box(wood, (16, 0.2, 0.2), (0, 3.3, 1.6), F)
    lights(k, F, lant, 10, 7.4, 2.4, 0.28, 0.75, 1.45)
    # The crab: a wide shell, eyes on stalks, eight jointed legs and two claws.
    board = mat("db_board", 0xF3EDE0, 0.7, 0, 0xF3EDE0, 0.25)
    k.box(board, (15.0, 6.6, 0.3), (0, 4.7, 0.15), F)
    c = (0, 8.0, 1.5)
    x, y, z = F(*c)
    k.ball(red, 1.0, (x, y, z), (1.15, 1.75, 2.75), 18, 12)
    k.ball(deep, 1.0, (x + 0.35, y + 0.35, z), (0.95, 1.2, 2.2), 14, 8)
    k.ball(pale, 1.0, (x - 0.05, y - 0.75, z), (1.1, 1.05, 2.2), 14, 8)
    for s in (-1, 1):
        k.pipe(red, [F(s * 0.7, 9.4, 1.9), F(s * 0.85, 10.2, 2.4)], 0.16, 6)
        k.ball(mat("db_eye", 0x15110F, 0.25), 0.32, F(s * 0.88, 10.4, 2.45), segs=8, rings=6)
        for i in range(4):
            h = 8.6 - i * 0.72
            reach = (6.9, 7.2, 6.8, 5.8)[i]
            k.pipe(red, [F(s * 2.3, h, 1.4), F(s * (reach * 0.62), h + 1.5 - i * 0.55, 2.6), F(s * reach, h - 0.6 - i * 0.55, 2.0), F(s * (reach + 0.35), h - 2.0 - i * 0.35, 1.5)], [0.42, 0.36, 0.26, 0.07], 7)
            k.ball(deep, 0.42, F(s * (reach * 0.62), h + 1.5 - i * 0.55, 2.6), segs=8, rings=6)
        k.pipe(red, [F(s * 1.9, 9.0, 2.1), F(s * 3.6, 10.9, 3.4), F(s * 2.9, 12.2, 3.6)], [0.5, 0.46, 0.5], 8)
        k.ball(red, 0.95, F(s * 2.6, 12.9, 3.6), (0.8, 1.35, 0.95), 10, 8)
        for e, w in ((-0.45, 0.34), (0.4, 0.26)):
            k.pipe(pale if e > 0 else red, [F(s * 2.6 + e, 13.5, 3.6), F(s * 2.6 + e * 1.5, 14.4, 3.7), F(s * 2.6 + e * 0.3, 15.2, 3.7)], [w, w * 0.8, 0.05], 7)
    # An octopus sprawled on the corner of the roof.
    x, y, z = a - 1.4, top + 0.3, -b + 2.4
    pink = mat("db_pink", 0xE0563F, 0.5)
    k.ball(pink, 1.9, (x, y + 2.6, z), (1.0, 1.15, 1.0), 14, 10)
    for i in range(8):
        t = TAU * i / 8 + 0.2
        cs, sn = math.cos(t), math.sin(t)
        far = 3.6 + (i % 3) * 0.4
        k.pipe(pink, [(x + cs * 1.0, y + 1.3, z + sn * 1.0), (x + cs * 2.2, y + 0.9, z + sn * 2.2), (x + cs * far, y + 0.3 - (1.4 if cs > 0.5 else 0), z + sn * far), (x + cs * (far + 0.3), y + 0.9 - (1.8 if cs > 0.5 else 0), z + sn * (far + 0.4))], [0.62, 0.48, 0.32, 0.1], 7)
    for s in (-1, 1):
        k.ball(board, 0.5, (x + 1.55, y + 2.7, z + s * 0.75), segs=8, rings=6)
        k.ball(mat("db_eye", 0x15110F, 0.25), 0.26, (x + 1.95, y + 2.7, z + s * 0.75), segs=8, rings=6)
    k.pipe(pale, [(x + 1.6, y + 1.8, z), (x + 2.4, y + 1.7, z)], 0.36, 8)
    k.pipe(red, [(x - 0.1, y + 3.9, z - 1.8), (x + 0.4, y + 4.1, z), (x - 0.1, y + 3.9, z + 1.8)], 0.3, 6)
    # A tall sign down the corner: a red board, white bars where the letters would be.
    F2 = facing(a, b - 0.9, 1, 0)
    k.box(red, (0.35, 11, 1.7), (0.6, 10.0, 1.1), F2)
    for i in range(4):
        for s in (-1, 1):
            k.box(board, (0.03, 1.8, 1.2), (0.6 + s * 0.19, 10.8 + i * 2.5, 1.1), F2)
            for q in (0.35, 0.85, 1.35):
                k.box(deep, (0.03, 0.16, 0.9), (0.6 + s * 0.21, 10.8 + i * 2.5 + q, 1.1), F2)
            k.box(deep, (0.03, 1.4, 0.16), (0.6 + s * 0.21, 11.0 + i * 2.5, 1.1), F2)
    return k.node("dotonbori-crab", 4.0, 0.5, 14)


def shitennoji():
    # Japan's oldest temple that the state founded, as rebuilt in 1963: south gate, five-storey pagoda and golden hall in one
    # line inside a cloister, vermilion and white with green lattices.
    k = Kit()
    paint = paints("vermilion")
    red, white, dark, tile, gold, stone = paint
    green = mat("st_green", 0x3F6E55, 0.8)
    pagoda(k, paint, 5, 1.3, 3.6, 2.2, 3.7, 3.2, 28.5, 39.2, r=0.26, lift=0.8, rib=0.7)
    mark = k.mark()
    great_hall(k, paint, 7.0, 9.0, 1.4, 7.0, 13.0, 3.8, 15.4, 20.0, 4, 5, r=0.34, lift=1.0, rib=0.85, two=(3.4, 2.0))
    k.bent(mark, lambda x, y, z: (x - 28.7, y, z))
    mark = k.mark()
    gate(k, 3.2, 7.6, 5.4, 3, (0, 1, 2), 10.2, 11.2, 16.2, paint, r=0.34, lift=1.0, ribs=0.85)
    k.bent(mark, lambda x, y, z: (x + 29.7, y, z))
    # The cloister round them.
    for s in (-1, 1):
        for (x0, z0), (x1, z1) in (((29.7, s * 10.6), (29.7, s * 25)), ((29.7, s * 25), (-43, s * 25)), ((-43, s * 25), (-43, 0))):
            long = math.dist((x0, z0), (x1, z1))
            along = ((x1 - x0) / long, (z1 - z0) / long)
            out = (along[1], -along[0])
            if out[0] * ((x0 + x1) / 2 + 7) + out[1] * (z0 + z1) / 2 < 0:
                out = (-out[0], -out[1])
            P = lambda s_, y, d: (x0 + along[0] * s_ + out[0] * d, y, z0 + along[1] * s_ + out[1] * d)  # noqa: B023,E731
            n = max(2, round(long / 3.6))
            k.poly(white, P(0, 0.4, 0), P(long, 0.4, 0), P(long, 3.6, 0), P(0, 3.6, 0))
            for i in range(n + 1):
                k.pipe(red, [P(long * i / n, 0, 0), P(long * i / n, 3.6, 0)], 0.17, 6)
                k.pipe(red, [P(long * i / n, 0, -3.4), P(long * i / n, 3.6, -3.4)], 0.17, 6)
                if i < n:
                    for q in range(6):
                        c = P(long * (i + 0.24 + q * 0.105) / n, 1.4, 0.05)
                        k.box(green, (0.12, 1.4, 0.12), c)
            for y in (3.5, 1.2, 2.9):
                k.pipe(red, [P(0, y, 0.04), P(long, y, 0.04)], 0.1, 4)
            m = 2 * max(3, round(long / 1.0))
            for side in (-1, 1):
                k.grid(tile, [[P(mix(-0.6, long + 0.6, i / m), y + (0.1 if i % 2 else 0), -1.7 + side * d) for i in range(m + 1)] for d, y in ((2.9, 3.55), (1.5, 4.25), (0, 5.3))], False, 50)
            k.pipe(tile, [P(-0.6, 5.4, -1.7), P(long + 0.6, 5.4, -1.7)], 0.24, 5)
    return k.node("shitennoji", 5.0, 0.42, 10)


def sumiyoshi_bridge():
    # Sumiyoshi's drum bridge: a half circle of red timber over a pond, on square stone legs.
    k = Kit()
    red, stone, black = mat("tk_vermilion", 0xC4381F, 0.65), mat("tk_stone", 0xB9B4A9, 0.95), mat("sm_cap", 0x23211F, 0.5, 0.2)
    wood = mat("sm_deck", 0xB9866A, 0.9)
    half, rise, wide = 10.0, 4.4, 2.75
    n = 24
    arc = lambda t: (mix(-half, half, t), rise * (1 - (2 * t - 1) ** 2) ** 0.92 + 0.35)  # noqa: E731
    pts = [arc(i / n) for i in range(n + 1)]
    k.grid(wood, [[(x, y, -wide) for x, y in pts], [(x, y, wide) for x, y in pts]], False, 30)
    k.grid(red, [[(x, y - 0.4, -wide) for x, y in pts], [(x, y - 0.4, wide) for x, y in pts]], False, 30)
    for i in range(n * 2):
        x, y = arc((i + 0.5) / (n * 2))
        k.box(wood, (0.1, 0.09, 2 * wide - 0.5), (x, y, 0))
    for s in (-1, 1):
        k.grid(red, [[(x, y - 0.5, s * (wide + 0.02)) for x, y in pts], [(x, y + 0.12, s * (wide + 0.02)) for x, y in pts]], False, 30)
        for h, r in ((1.15, 0.13), (0.75, 0.08), (0.4, 0.08)):
            k.pipe(red, [(x, y + h, s * wide) for x, y in pts], r, 6)
        for i in range(0, 9):
            x, y = arc(i / 8)
            tall = 1.6 if i % 4 == 0 else 1.15
            k.pipe(red, [(x, y - 0.5, s * wide), (x, y + tall, s * wide)], 0.15 if i % 4 else 0.2, 8)
            if i % 4 == 0:
                k.ball(black, 0.27, (x, y + tall + 0.12, s * wide), (1, 1.3, 1), 8, 6)
        for i in range(24):
            x, y = arc((i + 0.5) / 24)
            k.box(red, (0.07, 1.1, 0.07), (x, y, s * wide))
    for x in (-5.2, 0, 5.2):
        top = arc((x + half) / (2 * half))[1]
        for z in (-1.9, 0, 1.9):
            k.box(stone, (0.55, top + 1.6, 0.55), (x, -2.0, z))
        k.box(stone, (0.6, 0.5, 5.4), (x, top - 0.9, 0))
        k.box(stone, (0.4, 0.35, 5.0), (x, top * 0.45 - 0.6, 0))
    for s in (-1, 1):
        k.box(stone, (3.0, 0.45, 6.4), (s * 11.0, -0.1, 0))
        k.box(stone, (1.0, 2.6, 6.8), (s * 10.0, -2.3, 0))
    return k.node("sumiyoshi-bridge", 3.0, 0.45, 14)


def tempozan_wheel():
    # The wheel by the harbour, a hundred metres across: sixty cabins on a net of white spokes, on two pairs of legs over
    # its low station.
    k = Kit()
    steel, spoke = mat("tw_steel", 0xE7EAEB, 0.45, 0.2), mat("tw_spoke", 0xC7CED1, 0.5, 0.3)
    R, cy, n = 50.0, 62.0, 60
    P = lambda a, r, x: (x, cy + math.sin(a) * r, math.cos(a) * r)  # noqa: E731
    for x in (-1.9, 1.9):
        k.pipe(steel, [P(TAU * i / 60, R - 1.6, x) for i in range(61)], 0.32, 5, caps=False)
        k.pipe(steel, [P(TAU * i / 60, R - 4.6, x) for i in range(61)], 0.24, 4, caps=False)
        for i in range(30):
            a = TAU * i / 30
            k.pipe(spoke, [P(a + 0.05, 2.6, x * 1.6), P(a, R - 4.6, x)], 0.09, 3, caps=False)
    colours = [mat("tw_cab%d" % i, c, 0.45, 0.05) for i, c in enumerate((0x2F6FB4, 0xF2F2EC, 0x37A07A, 0xE9C443, 0xD9593A))]
    pane = glass(0x4C6472)
    for i in range(n):
        a = TAU * i / n
        b = TAU * (i + 0.5) / n
        for x in (-1.9, 1.9):
            k.pipe(spoke, [P(a, R - 1.6, x), P(b, R - 4.6, x), P(a + TAU / n, R - 1.6, x)], 0.13, 3, caps=False)
        k.pipe(steel, [P(a, R - 1.6, -1.9), P(a, R - 1.6, 1.9)], 0.16, 4, caps=False)
        x, y, z = P(a, R, 0)
        m = colours[i % 5]
        k.box(m, (2.5, 0.9, 2.1), (0, y - 2.5, z))
        k.box(pane, (2.4, 1.0, 2.0), (0, y - 1.6, z))
        k.box(m, (2.5, 0.35, 2.1), (0, y - 0.6, z), taper=0.7)
    k.pipe(steel, [(-7, cy, 0), (7, cy, 0)], 1.7, 14)
    for x in (-3.0, 3.0):
        k.pipe(steel, [(x - 0.3, cy, 0), (x + 0.3, cy, 0)], 3.6, 20)
    for s in (-1, 1):
        for z in (-1, 1):
            k.pipe(steel, [(s * 6.2, cy, z * 0.8), (s * 10.5, 8, z * 21)], 1.25, 10, 1.5)
        k.pipe(steel, [(s * 8.4, 34, -10.6), (s * 8.4, 34, 10.6)], 0.6, 8)
    ruled(k, mat("tw_hall", 0xC9CCC9, 0.8), glass(0x5F7A84), oblong(-12, 12, -28, 28), 0, 8, 4.0, 4, (0.16, 0.25), 0.3, mat("tw_roof", 0x9A9C98, 0.95), 0.8)
    k.box(steel, (8, 0.6, 22), (0, 9.4, 0))
    return k.node("tempozan-wheel", 10.0, 0.5, 8)


def kaiyukan():
    # The aquarium: two great boxes like a butterfly's wings, blue below with fish on it, a band of red, and grey glass
    # flaring out at the top, a slot between them.
    k = Kit()
    blue, red, pane = mat("ky_blue", 0x28407A, 0.7), mat("ky_red", 0xB5382C, 0.6), glass(0x9FB0B8)
    frame, dark = mat("ky_frame", 0xC2C9CC, 0.5, 0.3), mat("ky_dark", 0x36404A, 0.7)
    yellow = mat("ky_yellow", 0xC9A23B, 0.6)
    a = 31.0
    fishes = [mat("ky_fish%d" % i, c, 0.7) for i, c in enumerate((0x6FA8C8, 0xC7D4D8, 0xD98A3A, 0x4F78B0))]
    for s in (-1, 1):
        # (Each wing in its own three layers, leaning out as it rises, its top edge higher at the outer end.)
        for m, y0, y1, d0, d1, z0, z1 in ((blue, 0, 21, 0, 0, 5.0, 31.0), (red, 21, 33, 0.0, 4.5, 4.4, 34.0), (pane, 33, 46, 4.5, 8.0, 5.2, 37.0)):
            lift = 0 if m is blue else 3.8 if m is red else 5.2
            low = 0 if m is blue else 0 if m is red else 3.8
            rows = []
            for y, d, up in ((y0, d0, low), (y1, d1, lift)):
                A = a - 3 + d
                out = z1 - (4 if m is not blue and y == y0 else 0)
                rows.append([(A, y, s * z0), (A, y + up, s * out), (-A, y + up, s * out), (-A, y, s * z0)])
            k.grid(m, rows, True, 15, True)
            if m is pane:
                (p0, p1, p2, p3), (q0, q1, q2, q3) = rows
                for (p, r), (q, u), n in (((p0, p1), (q0, q1), 9), ((p1, p2), (q1, q2), 18), ((p2, p3), (q2, q3), 9)):
                    for i in range(n + 1):
                        t = i / n
                        k.pipe(frame, [[mix(e, f, t) for e, f in zip(p, r)], [mix(e, f, t) for e, f in zip(q, u)]], 0.22, 4)
                    for v in (0.33, 0.66, 1.0):
                        k.pipe(frame, [[mix(mix(e, g, v), mix(f, h, v), t) for e, f, g, h in zip(p, r, q, u)] for t in (0, 1)], 0.24, 4)
        # The fish on the blue, made of tiles.
        for ax in (-1, 1):
            F = facing(ax * (a - 3), s * 18, ax, 0)
            for i, (x, y, w) in enumerate(((-8, 14, 3.0), (-1, 9, 2.2), (6, 15, 2.6), (9, 6, 1.6), (-5, 4.5, 1.8), (3, 4, 1.4), (0, 17, 1.5))):
                m = fishes[(i + (s > 0)) % 4]
                k.poly(m, F(x - w, y, 0.08), F(x - w * 0.3, y - w * 0.45, 0.08), F(x + w * 0.6, y, 0.08), F(x - w * 0.3, y + w * 0.45, 0.08))
                k.poly(m, F(x + w * 0.5, y, 0.08), F(x + w, y - w * 0.4, 0.08), F(x + w, y + w * 0.4, 0.08))
    # The slot between: dark glass, a stair of steel and a yellow frame at its head.
    k.box(dark, (2 * a - 8, 34, 10.4), (0, 0, 0))
    for s in (-1, 1):
        F = facing(s * (a - 3.8), 0, s, 0)
        for y in range(4, 36, 5):
            k.box(frame, (9.4, 0.3, 0.3), (0, y, 0.2), F)
        for i in range(5):
            k.box(frame, (0.2, 34, 0.2), (mix(-4.6, 4.6, i / 4), 0, 0.2), F)
        for z in (-4.4, 4.4):
            k.box(yellow, (0.8, 11, 0.8), (z, 34, 0.6), F)
        k.box(yellow, (9.6, 0.9, 0.9), (0, 44.4, 0.6), F)
        k.box(yellow, (9.6, 0.7, 0.8), (0, 39.4, 0.6), F)
    k.box(frame, (30, 5, 30), (0, 45, 0), taper=0.7)
    return k.node("kaiyukan", 10.0, 0.45, 10)


def osaka_public_hall():
    # The Central Public Hall of 1918: red brick laced with pale granite, an arch as wide as its front under a green copper
    # roof, a domed turret either side.
    k = Kit()
    brick, stone = mat("ph_brick", 0x9E4530, 0.9), mat("ph_stone", 0xCFC8BB, 0.9)
    copper, pane = mat("ph_copper", 0x6E9A86, 0.65, 0.1), glass(0x3C484C)
    dark, roof = mat("ph_dark", 0x2C2A28, 0.9), mat("ph_slate", 0x54605E, 0.7, 0.1)

    def side(F, h, tall, bays):
        """Brick with granite at its foot, three rows of windows framed in stone, white courses right across."""
        k.poly(brick, F(-h, 0), F(h, 0), F(h, tall), F(-h, tall))
        k.box(stone, (2 * h + 0.3, 3.0, 0.4), (0, 0, 0.1), F)
        w = 2 * h / bays
        for y0, y1 in ((3.0, 8.4), (8.9, 14.4), (14.8, tall - 1.2)):
            for i in range(bays):
                s = -h + w * (i + 0.5)
                k.box(stone, (min(2.4, w * 0.62), y1 - y0 - 0.6, 0.24), (s, y0 + 0.3, 0.04), F)
                k.box(pane, (min(1.5, w * 0.4), y1 - y0 - 1.7, 0.1), (s, y0 + 0.8, 0.14), F)
        for y in (4.2, 5.4, 6.6):
            k.box(stone, (2 * h + 0.1, 0.36, 0.12), (0, y, 0.02), F)
        for y, d in ((8.5, 0.5), (14.5, 0.6), (tall - 1.1, 1.1)):
            k.box(stone, (2 * h + d, 0.6, d), (0, y, d / 2 - 0.1), F)
        k.box(stone, (2 * h, 0.7, 0.4), (0, tall, 0), F)

    def body(x0, x1, z0, z1, tall, nx, nz):
        for F, h, n in ((facing(x1, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2, nz), (facing(x0, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, nz),
                        (facing((x0 + x1) / 2, z1, 0, 1), (x1 - x0) / 2, nx), (facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2, nx)):
            side(F, h, tall, n)
        # A roof of slate, steep at the edge, and copper dormers along it.
        rows = [[(mix(x0, x1, u) + (-q if u == 0 else q) * -1, y, mix(z0, z1, v) - (-q if v == 0 else q)) for u, v in ((1, 0), (1, 1), (0, 1), (0, 0))] for q, y in ((0.2, tall + 0.4), (2.2, tall + 4.0), (3.4, tall + 4.6))]
        k.grid(roof, rows, True, 15, True)
        for z, s in ((z0, -1), (z1, 1)):
            n = max(1, round((x1 - x0) / 7))
            for i in range(n):
                x = mix(x0, x1, (i + 0.5) / n)
                k.box(copper, (2.0, 2.4, 1.6), (x, tall + 0.6, z - s * 1.4))
                k.pipe(pane, [(x, tall + 2.0, z - s * 0.56), (x, tall + 2.0, z - s * 0.5)], 0.55, 10)
                k.pipe(copper, [(x, tall + 2.9, z - s * 2.4), (x, tall + 2.9, z - s * 0.4)], 1.05, 10)

    body(-30, 26, -14, 14, 19.5, 9, 5)
    body(-26, -13, -27, 27, 19.5, 3, 9)
    body(11, 25, -21.5, 21.5, 19.5, 3, 7)
    # The front: six pairs of columns, the great arch over them with its fan of brick and stone.
    x = 27.0
    F = facing(x, 0, 1, 0)
    k.box(brick, (6, 21, 19), (x - 3.02, 0, 0))
    k.box(stone, (19, 3.4, 0.5), (0, 0, 0.2), F)
    k.poly(dark, F(-8.6, 3.4, 0.05), F(8.6, 3.4, 0.05), F(8.6, 14.6, 0.05), F(-8.6, 14.6, 0.05))
    for i in range(6):
        k.column(stone, F, mix(-8.4, 8.4, i / 5), 1.3, 3.4, 14.4, 0.62, 10)
        if i < 5:
            s = mix(-8.4, 8.4, (i + 0.5) / 5)
            k.box(stone, (2.3, 4.0, 0.3), (s, 9.6, 0.25), F)
            k.box(pane, (1.4, 2.9, 0.1), (s, 10.1, 0.42), F)
            k.box(brick, (2.3, 1.2, 0.3), (s, 8.2, 0.2), F)
    k.box(stone, (19.4, 1.9, 2.4), (0, 14.4, 0.9), F)
    for i in range(7):
        k.box(stone, (17, 3.2 - i * 0.45, 0.42), (0, 0, 2.0 + i * 0.42), F)
    k.box(copper, (12, 0.35, 3.4), (0, 6.6, 2.4), F)
    cy, r1 = 16.3, 9.6
    k.poly(stone, *([F(math.cos(math.pi * i / 24) * 6.2, cy + math.sin(math.pi * i / 24) * 6.2, 0.3) for i in range(25)]))
    for i in range(1, 6):
        t = math.pi * i / 6
        k.box(pane, (1.5, 2.0, 0.1), (math.cos(t) * 3.9, cy + math.sin(t) * 3.9 - 1.0, 0.36), F)
    k.box(pane, (3.0, 2.4, 0.1), (0, cy + 0.2, 0.36), F)
    n = 27
    for i in range(n):
        t0, t1 = math.pi * i / n, math.pi * (i + 1) / n
        k.poly(brick if i % 2 else stone, *[F(math.cos(t) * r, cy + math.sin(t) * r, 0.4) for r, t in ((6.2, t0), (r1, t0), (r1, t1), (6.2, t1))])
    ring = [(math.cos(math.pi * i / 24), math.sin(math.pi * i / 24)) for i in range(25)]
    k.grid(copper, [[F(c * r, cy + s * r, d) for c, s in ring] for r, d in ((r1, 0.3), (r1 + 0.1, 1.1), (r1 + 1.0, 1.2), (r1 + 1.0, -26), (r1, -26))], False, 25)
    k.poly(brick, *[F(c * (r1 + 0.9), cy + s * (r1 + 0.9), -26.1) for c, s in ring])
    for c in (-1.4, 0, 1.4):
        k.ball(copper, 0.7, F(c, cy + r1 + 1.4 + (0.6 if c == 0 else 0), 0), (0.8, 1.6, 0.8), 6, 5)
    # The turrets.
    for s in (-1, 1):
        z = s * 13.0
        k.box(brick, (7.4, 21, 7.4), (x - 3.2, 0, z))
        for ax, az in SIDES:
            G = facing(x - 3.2 + ax * 3.7, z + az * 3.7, ax, az)
            k.box(stone, (7.7, 3.2, 0.4), (0, 0, 0.1), G)
            for q in (-3.2, 3.2):
                k.box(stone, (1.1, 21, 0.3), (q, 0, 0.12), G)
            for y in (4.2, 5.4, 6.6):
                k.box(stone, (7.5, 0.36, 0.12), (0, y, 0.02), G)
            for y, h in ((4.0, 3.6), (9.4, 4.2)):
                k.box(stone, (2.4, h, 0.3), (0, y, 0.08), G)
                k.box(pane, (1.5, h - 1.1, 0.1), (0, y + 0.5, 0.22), G)
            for y, d in ((14.4, 0.8), (20.2, 1.1)):
                k.box(stone, (7.6 + d, 0.8, d), (0, y, d / 2 - 0.1), G)
            k.pipe(stone, [G(0, 17.7, 0.0), G(0, 17.7, 0.25)], 1.6, 16)
            k.pipe(brick, [G(0, 17.7, 0.2), G(0, 17.7, 0.32)], 1.0, 16)
        k.box(stone, (6.6, 1.0, 6.6), (x - 3.2, 21, z))
        k.turned(stone, [(2.7, 22), (2.7, 24.6), (3.2, 24.8), (3.2, 25.3)], 12, (x - 3.2, 0, z))
        for i in range(8):
            t = TAU * i / 8
            k.box(dark, (0.7, 1.7, 0.7), (x - 3.2 + math.cos(t) * 2.45, 22.5, z + math.sin(t) * 2.45))
        k.turned(copper, [(3.1, 25.3), (2.8, 26.8), (1.9, 28.2), (0.6, 29.0), (0.4, 29.8), (0.05, 32.0)], 14, (x - 3.2, 0, z))
    return k.node("osaka-public-hall", 6.0, 0.42, 12)


def kyocera_dome():
    # The dome by the river: a silver saucer whose lower rim rolls round it in waves.
    k = Kit()
    skin, seam = mat("kd_skin", 0xBFC6C9, 0.35, 0.5), mat("kd_seam", 0x9AA3A8, 0.5, 0.4)
    wave, pane = mat("kd_wave", 0xD5DADB, 0.4, 0.35), glass(0x55666E)
    conc = mat("kd_conc", 0xB4B0A7, 0.9)
    k.turned(conc, [(94, 0), (94, 12)], 48)
    k.turned(pane, [(92, 12), (92, 22)], 48)
    for i in range(48):
        a = TAU * i / 48
        k.pipe(conc, [(math.cos(a) * 93, 0, math.sin(a) * 93), (math.cos(a) * 98, 22, math.sin(a) * 98)], 0.9, 5)
    n = 144
    rows = []
    for r, y, amp in ((88, 21, 0.4), (104, 23, 3.0), (108, 27, 4.2), (105, 31, 3.6), (94, 36, 1.4), (84, 39, 0.2)):
        rows.append([(math.cos(TAU * i / n) * (r + amp * 0.5 * math.sin(TAU * i / n * 12)), y + amp * math.sin(TAU * i / n * 12), math.sin(TAU * i / n) * (r + amp * 0.5 * math.sin(TAU * i / n * 12))) for i in range(n)])
    k.grid(wave, rows, True, 50)
    k.turned(pane, [(84, 38.6), (82, 44)], 72)
    k.turned(skin, [(83.5, 44), (82, 46.5), (76, 53), (66, 61), (52, 69.5), (36, 76.5), (18, 81), (0.2, 82.6)], 72, angle=25)
    for i in range(36):
        a = TAU * i / 36
        k.pipe(seam, [(math.cos(a) * r, y + 0.15, math.sin(a) * r) for r, y in ((82, 46.5), (76, 53), (66, 61), (52, 69.5), (36, 76.5), (18, 81))], 0.3, 3, caps=False)
    for r, y in ((76, 53), (52, 69.5), (18, 81)):
        k.turned(seam, [(r + 0.3, y), (r, y + 0.4)], 72)
    k.turned(seam, [(14, 81.4), (14, 83.6), (10, 84.6), (0.2, 85.0)], 24)
    return k.node("kyocera-dome", 14.0, 0.5, 8)


def hep_five_wheel():
    # The red wheel on a shopping centre's roof in Umeda, its foot hidden by the building: 75 m across, 106 to the top.
    k = Kit()
    red, deep = mat("hf_red", 0xD62F26, 0.45, 0.1), mat("hf_deep", 0xA8231C, 0.5, 0.1)
    pane = glass(0x5A3A3A)
    R, cy, n = 35.5, 69.5, 52
    P = lambda a, r, x: (x, cy + math.sin(a) * r, math.cos(a) * r)  # noqa: E731
    for x in (-1.6, 1.6):
        for r, q in ((R - 1.5, 0.34), (R - 4.4, 0.24)):
            k.pipe(red, [P(TAU * i / n, r, x) for i in range(n + 1)], q, 5, caps=False)
        for i in range(26):
            k.pipe(deep, [P(TAU * i / 26 + 0.05, 2.0, x * 1.5), P(TAU * i / 26, R - 4.4, x)], 0.11, 3, caps=False)
    for i in range(n):
        a = TAU * i / n
        for x in (-1.6, 1.6):
            k.pipe(red, [P(a, R - 1.5, x), P(a + TAU / n / 2, R - 4.4, x), P(a + TAU / n, R - 1.5, x)], 0.14, 3, caps=False)
        x, y, z = P(a, R, 0)
        k.box(red, (2.2, 0.8, 1.8), (0, y - 2.2, z))
        k.box(pane, (2.1, 0.9, 1.7), (0, y - 1.4, z))
        k.box(red, (2.2, 0.35, 1.8), (0, y - 0.5, z), taper=0.7)
    k.pipe(red, [(-5, cy, 0), (5, cy, 0)], 1.5, 12)
    for s in (-1, 1):
        for z in (-1, 1):
            k.pipe(red, [(s * 4.4, cy, z * 0.7), (s * 6.4, 28, z * 15)], 0.95, 8, 1.15)
    return k.node("hep-five-wheel", 8.0, 0.5, 8, ground=False)


def yasaka_lion():
    # Namba Yasaka's stage: a lion's head twelve metres high whose open mouth is the stage, there to swallow bad luck.
    k = Kit()
    fur, mane = mat("yl_fur", 0x4F6A62, 0.8), mat("yl_mane", 0x3A4F49, 0.85)
    red, tooth, gold = mat("yl_red", 0xB03424, 0.7), mat("yl_tooth", 0xEFE7D2, 0.6), mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    black, stone = mat("yl_black", 0x181614, 0.4), mat("tk_stone", 0xB9B4A9, 0.95)
    k.box(stone, (10.5, 1.0, 11.6), (0, 0, 0))
    # The skull, cut off above the mouth: brow, cheeks, muzzle.
    k.ball(fur, 1.0, (-0.6, 8.2, 0), (4.8, 3.9, 5.4), 26, 16)
    k.box(fur, (8.2, 5.4, 1.4), (-0.9, 1.0, -4.9))
    k.box(fur, (8.2, 5.4, 1.4), (-0.9, 1.0, 4.9))
    k.box(red, (0.4, 5.4, 8.8), (-4.6, 1.0, 0))
    k.box(red, (8.0, 0.3, 8.6), (-0.6, 6.2, 0))
    k.box(mat("yl_wood", 0x8C6A4C, 0.85), (8.6, 0.4, 8.6), (-0.3, 1.0, 0))
    k.ball(fur, 1.0, (3.4, 7.3, 0), (2.4, 1.5, 3.9), 20, 12)
    for s in (-1, 1):
        k.ball(black, 0.62, (5.4, 7.9, s * 1.0), (0.7, 0.75, 1), 10, 8)
        k.ball(gold, 1.12, (3.35, 9.5, s * 2.25), (0.75, 1, 1), 16, 10)
        k.ball(black, 0.52, (4.05, 9.5, s * 2.25), (0.5, 1, 1), 12, 8)
        k.pipe(mane, [(3.6, 10.5, s * 0.9), (3.9, 11.0, s * 2.4), (2.8, 10.6, s * 3.9)], [0.35, 0.62, 0.3], 8)
        k.ball(mane, 1.0, (-0.6, 11.2, s * 4.0), (0.6, 1.25, 1.0), 10, 8)
        for i in range(5):
            k.ball(mane, 0.95, (0.6 - i * 0.9, 9.8 - i * 1.5, s * (4.9 + 0.12 * i)), (1, 1, 0.55), 10, 8)
        # Fangs above and below, then the row between.
        k.pipe(tooth, [(4.9, 6.5, s * 3.0), (5.1, 4.9, s * 2.9)], [0.52, 0.08], 8)
        k.pipe(tooth, [(4.2, 1.2, s * 3.9), (4.5, 3.1, s * 3.8)], [0.5, 0.08], 8)
    for i in range(6):
        k.box(tooth, (0.5, 0.9, 0.72), (5.0, 5.55, mix(-2.1, 2.1, i / 5)))
        k.box(tooth, (0.5, 0.7, 0.8), (4.3, 1.3, mix(-2.7, 2.7, i / 5)))
    k.pipe(red, [(4.7, 6.55, -3.7), (5.5, 6.7, -1.8), (5.7, 6.75, 0), (5.5, 6.7, 1.8), (4.7, 6.55, 3.7)], 0.34, 7)
    k.pipe(red, [(3.9, 1.2, -4.4), (4.5, 1.15, 0), (3.9, 1.2, 4.4)], 0.32, 7)
    return k.node("yasaka-lion", 3.0, 0.45, 14)


BUILD = {f.__name__.replace("_", "-"): f for f in (osaka_castle, tsutenkaku, umeda_sky, abeno_harukas, dotonbori_crab, shitennoji, sumiyoshi_bridge, tempozan_wheel, kaiyukan, osaka_public_hall,
                                                         kyocera_dome, hep_five_wheel, yasaka_lion)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

"""Kyoto's best-known buildings for City Drive, one file each, as tokyo.py's are: worked from their own footprints on
the open map, their known heights, and photographs that were only looked at.

    ~/bl/bin/python scripts/blender/kyoto.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from japan import chidori, finial, great_hall, lights, pagoda, paints, stones, torii, turn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, brackets, facing, gabled, gate, hall, ruled, skirt  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402


def kiyomizu_stage():
    # Kiyomizu-dera's main hall under its great hipped roof of cypress bark, and the stage before it ( +x, south ) held out
    # over the hillside on a forest of tied posts.
    k = Kit()
    timber, board, dark, bark, gold, stone = paints("darkbark")
    a, b = 11.0, 17.0
    at = (-6.0, 0)
    k.box(board, (2 * a + 4, 0.5, 2 * b + 4), (at[0], 0, 0))
    hall(k, timber, board, dark, a, b, 0.5, 6.6, 6, 9, at=at, r=0.36, open_=[(0, i) for i in range(9)], lattice=timber)
    brackets(k, timber, board, a, b, 6.6, at=at, step=2.6, out=1.6, high=1.0)
    skirt(k, bark, timber, a + 4.4, b + 4.4, 1.0, 8.0, 7.9, 18.0, at=at, lift=1.3, rib=2.2, rows=9, curve=1.35, thick=0.7, raised=0.0)
    k.box(bark, (2.2, 1.0, 17.0), (at[0], 17.7, 0))
    k.box(mat("tk_tile", 0x5B6166, 0.6, 0.15), (1.5, 0.7, 17.6), (at[0], 18.6, 0))
    # Two gabled wings reaching out either side of the stage.
    for s in (-1, 1):
        z = -3.0 + s * 13.0
        k.box(board, (13, 0.5, 9.4), (11.5, 0, z))
        for q in (-3.6, 3.6):
            for x in (8.0, 12.5, 17.0):
                k.pipe(timber, [(x, 0.4, z + q), (x, 5.8, z + q)], 0.3, 8)
        k.box(timber, (13, 0.5, 8.0), (11.0, 5.5, z))
        mark = k.mark()
        gabled(k, bark, board, timber, 5.6, 5.4, 5.9, 3.9, rib=2.0, rows=5, over=1.2, gold=gold)
        turn(k, mark)
        k.bent(mark, lambda x, y, zz: (x + 12.0, y, zz + z))  # noqa: B023
    # The stage: bare boards, a railing with onion-headed posts.
    x0, x1, half = 4.6, 23.0, 8.4
    mark = k.mark()
    k.box(board, (x1 - x0, 0.4, 2 * half), ((x0 + x1) / 2, 0.0, 0))
    for i in range(14):
        k.box(timber, (x1 - x0, 0.03, 0.07), ((x0 + x1) / 2, 0.4, mix(-half, half, i / 13)))
    runs = [((x1, -half), (x1, half)), ((18, half), (x1, half)), ((18, -half), (x1, -half))]
    cap = mat("ko_cap", 0x4F7A6A, 0.6, 0.3)
    for p, q in runs:
        for y, r in ((0.7, 0.07), (1.05, 0.07), (1.45, 0.11)):
            k.pipe(timber, [(p[0], y, p[1]), (q[0], y, q[1])], r, 5)
        n = max(3, round(math.dist(p, q) / 2.4))
        for i in range(n + 1):
            x, z = mix(p[0], q[0], i / n), mix(p[1], q[1], i / n)
            k.pipe(timber, [(x, 0, z), (x, 1.6 if i % 3 else 1.9, z)], 0.11, 6)
            if i % 3 == 0:
                k.ball(cap, 0.2, (x, 2.0, z), (1, 1.4, 1), 6, 5)
    k.bent(mark, lambda x, y, z: (x, y, z - 3.0))
    # Its legs, thirteen metres and more of zelkova, tied both ways at five heights.
    deep = -15.0
    half = 17.4
    xs, zs = [7.0, 10.6, 14.2, 17.6], [mix(-half, half, i / 9) - 3.0 for i in range(10)]
    for z in (-10.6, -6.8, -3.0, 0.8, 4.6):
        k.pipe(timber, [(22.2, deep, z), (22.2, 0, z)], 0.38, 8)
    for i in range(5):
        k.box(timber, (0.22, 0.5, 16.4), (22.2, -1.6 - i * 2.7, -3.0))
        for z in (-10.6, -3.0, 4.6):
            k.box(timber, (5.6, 0.5, 0.22), (20.0, -2.2 - i * 2.7, z))
    for x in xs:
        for z in zs:
            k.pipe(timber, [(x, deep, z), (x, 0, z)], 0.36, 8)
        for i in range(5):
            y = -1.6 - i * 2.7
            k.box(timber, (0.22, 0.5, 2 * half + 0.6), (x, y, -3.0))
    for z in zs:
        for i in range(5):
            k.box(timber, (xs[-1] - xs[0] + 1.6, 0.5, 0.22), ((xs[0] + xs[-1]) / 2, -2.2 - i * 2.7, z))
    k.box(stone, (22, 15, 2 * b + 4), (at[0] - 1, -15, 0))
    return k.node("kiyomizu-stage", 7.0, 0.42, 12, ground=False)


def kiyomizu_gate():
    # The Niō gate at the top of the lane, all vermilion under cypress bark, on its flight of steps; the west gate and the
    # three-storeyed pagoda stand behind it.
    k = Kit()
    paint = paints("bark")
    mark = k.mark()
    gate(k, 2.6, 5.1, 5.2, 3, (1,), 9.6, 10.3, 14.3, paint, r=0.3, roof2=True, lift=1.0, ribs=1.6)
    k.bent(mark, lambda x, y, z: (x, y + 3.4, z))
    stone = paint[5]
    k.box(stone, (9.4, 3.4, 15), (0, 0, 0))
    for i in range(14):
        k.box(stone, (0.42, 3.4 * (1 - (i + 0.5) / 14), 11), (4.9 + i * 0.42, 0, 0))
    for s in (-1, 1):
        k.box(stone, (6.0, 1.0, 0.5), (7.4, 1.2, s * 5.8))
        # (The guardian dogs.)
        k.box(stone, (1.4, 2.2, 1.4), (12.2, 0, s * 6.8))
        k.ball(stone, 0.6, (12.2, 2.9, s * 6.8), (1, 1.2, 0.7), 8, 6)
        k.ball(stone, 0.42, (12.5, 3.7, s * 6.8), segs=8, rings=6)
    return k.node("kiyomizu-gate", 4.0, 0.42, 14)


def kiyomizu_pagoda():
    # Thirty-one metres in three storeys, the brightest vermilion in the city, green and gold under its eaves.
    k = Kit()
    pagoda(k, paints("bark")[:3] + (mat("tk_tile", 0x5B6166, 0.6, 0.15),) + paints("bark")[4:], 3, 1.1, 3.1, 2.6, 3.1, 2.9, 21.5, 30.6, r=0.26, lift=0.9, rib=0.65)
    return k.node("kiyomizu-pagoda", 4.0, 0.42, 14)


def yasaka_pagoda():
    # The one over the lanes of Higashiyama: five storeys of bare dark timber, near enough the same width all the way up.
    k = Kit()
    bronze = mat("ko_bronze", 0x5E6B62, 0.5, 0.5)
    pagoda(k, paints("timber"), 5, 1.2, 3.2, 2.5, 3.1, 2.8, 34.6, 46.0, r=0.25, lift=0.8, rib=0.65, shut=bronze)
    return k.node("yasaka-pagoda", 4.0, 0.42, 14)


def toji_pagoda():
    # The tallest old pagoda in Japan, fifty-five metres, black with age.
    k = Kit()
    bronze = mat("ko_bronze", 0x5E6B62, 0.5, 0.5)
    pagoda(k, paints("dark"), 5, 1.4, 4.7, 3.6, 4.2, 3.7, 40.5, 54.8, r=0.34, lift=1.0, rib=0.8, shut=bronze)
    return k.node("toji-pagoda", 5.0, 0.42, 14)


def fushimi_inari():
    # The way into Fushimi Inari: a great vermilion torii on the path, a fox either side, then the two-storeyed gate of 1589
    # with its wings.
    k = Kit()
    paint = paints("bark")
    red, white, dark, bark, gold, stone = paint
    mark = k.mark()
    gate(k, 2.6, 4.9, 5.6, 3, (1,), 9.8, 10.6, 15.0, paint, r=0.3, lift=1.1, ribs=1.6)
    k.bent(mark, lambda x, y, z: (x, y + 1.6, z))
    k.box(stone, (8.6, 1.6, 30), (0, 0, 0))
    for i in range(7):
        k.box(stone, (0.42, 1.6 * (1 - (i + 0.5) / 7), 10), (4.5 + i * 0.42, 0, 0))
    for s in (-1, 1):
        z = s * 11.2
        hall(k, red, white, dark, 1.9, 3.6, 1.6, 5.0, 1, 3, at=(0, z), r=0.18, lattice=red)
        skirt(k, bark, red, 3.2, 4.8, 0.3, 4.2, 5.1, 7.4, at=(0, z), lift=0.4, rib=1.6, rows=4, thick=0.3, raised=0)
        # A fox on its plinth, tail up, a bib of red.
        x, z = 9.4, s * 6.0
        k.box(stone, (2.2, 2.4, 1.7), (x, 0, z), taper=0.85)
        fox = mat("ko_fox", 0x6D7468, 0.7, 0.2)
        k.pipe(fox, [(x - 0.7, 2.7, z), (x + 0.1, 3.4, z), (x + 0.45, 4.3, z)], [0.5, 0.42, 0.26], 9)
        for q in (-0.2, 0.2):
            k.pipe(fox, [(x + 0.45, 3.9, z + q), (x + 0.62, 2.4, z + q)], 0.12, 6)
            k.pipe(fox, [(x + 0.4, 4.7, z + q * 0.9), (x + 0.36, 5.15, z + q)], [0.13, 0.02], 5)
        k.pipe(fox, [(x + 0.25, 4.5, z), (x + 0.65, 4.5, z), (x + 1.0, 4.35, z)], [0.28, 0.24, 0.07], 8)
        k.pipe(fox, [(x - 0.9, 2.7, z), (x - 1.25, 3.7, z), (x - 0.9, 4.9, z)], [0.18, 0.32, 0.05], 8)
        k.box(mat("ko_bib", 0xD23A24, 0.8), (0.1, 0.6, 0.6), (x + 0.75, 3.5, z))
    mark = k.mark()
    torii(k, mat("ko_torii", 0xE2481F, 0.5), mat("ko_cap2", 0x1D1A18, 0.5), mat("ko_foot", 0x1D1A18, 0.5), 8.4, 9.6, 0.5, at=(34, 0), plate=dark)
    return k.node("fushimi-inari", 4.0, 0.42, 14)


def kinkaku():
    # The Golden Pavilion on the edge of its pond: white walls and dark posts below, two storeys leafed in gold above, roofs
    # of fine shingle, a phoenix on the point.
    k = Kit()
    leaf = mat("kk_leaf", 0xE3B341, 0.32, 0.65)
    pale = mat("kk_pale", 0xEBC563, 0.35, 0.55)
    timber, white, dark = mat("jp_timber", 0x4A3A2E, 0.85), mat("tk_plaster", 0xEFE8DA, 0.9), mat("tk_dark", 0x2A1C16, 0.85)
    shingle, stone = mat("kk_shingle", 0x5E5247, 0.9), mat("tk_stone", 0xB9B4A9, 0.95)
    a, b = 4.3, 5.8
    # A footing of rocks at the water's edge.
    import random
    rnd = random.Random(3)
    for i in range(34):
        t = TAU * i / 34
        k.ball(stone, rnd.uniform(0.5, 0.95), (math.cos(t) * (a + 2.2), rnd.uniform(-0.3, 0.1), math.sin(t) * (b + 2.0)), (1.1, 0.8, 1.2), 6, 5, 25)
    k.box(stone, (2 * a + 3.6, 1.2, 2 * b + 3.4), (0, -0.6, 0))
    hall(k, timber, white, dark, a, b, 0.9, 4.0, 4, 5, r=0.13, open_=[(0, i) for i in range(1, 5)])
    k.box(timber, (2 * a + 2.0, 0.18, 2 * b + 2.0), (0, 0.75, 0))

    def rail(a, b, y, m, h=0.85):
        for ax, az in SIDES:
            half, far = (b, a) if ax else (a, b)
            F = facing(ax * far, az * far, ax, az)
            for q in (0.35, 0.6, h):
                k.box(m, (2 * half + 0.5, 0.08, 0.08), (0, y + q, 0), F)
            for i in range(8):
                k.box(m, (0.1, h + 0.1, 0.1), (mix(-half, half, i / 7), y, 0), F)

    rail(a + 0.95, b + 0.95, 0.9, timber, 0.6)
    k.box(leaf, (2 * a + 2.6, 0.24, 2 * b + 2.6), (0, 4.0, 0))
    rail(a + 1.2, b + 1.2, 4.2, leaf)
    hall(k, leaf, pale, leaf, a, b, 4.2, 6.9, 4, 5, r=0.13)
    skirt(k, shingle, leaf, a + 2.4, b + 2.4, 2.9, 2.9, 6.9, 8.1, lift=0.75, rib=1.2, rows=5, thick=0.3, raised=0)
    k.box(leaf, (8.0, 0.2, 8.0), (0, 7.9, 0))
    rail(3.7, 3.7, 8.0, leaf, 0.75)
    hall(k, leaf, pale, leaf, 2.75, 2.75, 8.0, 10.3, 3, 3, r=0.11)
    # (The bell-headed windows of its top storey.)
    for ax, az in SIDES:
        F = facing(ax * 2.68, az * 2.68, ax, az)
        for s in (-1.83, 1.83):
            k.poly(dark, *[F(s + x, 8.5 + y, 0) for x, y in ((-0.55, 0), (0.55, 0), (0.48, 0.7), (0.3, 1.05), (0, 1.2), (-0.3, 1.05), (-0.48, 0.7))])
            k.box(leaf, (0.06, 1.1, 0.06), (s, 8.5, 0.02), F)
        k.box(dark, (1.2, 1.5, 0.04), (0, 8.2, 0), F)
        k.box(leaf, (0.08, 1.5, 0.08), (0, 8.2, 0.02), F)
    skirt(k, shingle, leaf, 4.7, 4.7, 0.25, 0.25, 10.3, 12.4, lift=0.7, rib=1.2, rows=6, curve=1.4, thick=0.28, raised=0)
    k.box(leaf, (0.9, 0.35, 0.9), (0, 12.2, 0))
    k.pipe(leaf, [(0, 12.4, 0), (0, 13.1, 0)], 0.12, 6)
    k.ball(leaf, 0.3, (0, 13.3, 0), (1.5, 0.8, 0.8), 8, 6)
    k.pipe(leaf, [(0.3, 13.4, 0), (0.55, 13.8, 0), (0.75, 13.8, 0)], [0.13, 0.08, 0.02], 5)
    for s in (-1, 1):
        k.poly(leaf, (0.1, 13.4, 0), (-0.2, 14.2, s * 0.9), (-0.5, 13.9, s * 0.8), (-0.4, 13.3, 0))
    k.poly(leaf, (-0.3, 13.3, 0), (-1.0, 14.3, 0.15), (-1.1, 13.9, -0.15))
    # The little fishing deck on its west side.
    k.box(timber, (3.0, 0.16, 3.4), (-1.6, 0.9, b + 3.0))
    for x in (-2.9, -0.3):
        for z in (b + 1.6, b + 4.5):
            k.pipe(timber, [(x, -0.6, z), (x, 3.0, z)], 0.1, 6)
    skirt(k, shingle, timber, 2.1, 2.3, 0.15, 1.4, 3.0, 4.0, at=(-1.6, b + 3.0), lift=0.2, rib=1.2, rows=3, thick=0.18, raised=0)
    return k.node("kinkaku", 3.0, 0.45, 14)


def ginkaku():
    # The Silver Pavilion, which never was silvered: two small storeys of worn timber and white paper, a phoenix of bronze.
    k = Kit()
    timber, white, dark = mat("gk_timber", 0x5A4637, 0.9), mat("tk_plaster", 0xEFE8DA, 0.9), mat("tk_dark", 0x2A1C16, 0.85)
    shingle, stone = mat("kk_shingle", 0x5E5247, 0.9), mat("tk_stone", 0xB9B4A9, 0.95)
    a, b = 3.5, 4.1
    k.box(stone, (2 * a + 2.4, 0.5, 2 * b + 2.4), (0, 0, 0))
    hall(k, timber, white, dark, a, b, 0.5, 3.3, 3, 4, r=0.12)
    skirt(k, shingle, timber, a + 1.9, b + 1.9, 2.7, 2.7, 3.3, 4.6, lift=0.4, rib=1.2, rows=5, thick=0.26, raised=0)
    for ax, az in SIDES:
        F = facing(ax * 3.3, az * 3.3, ax, az)
        for q in (0.3, 0.7):
            k.box(timber, (6.7, 0.08, 0.08), (0, 4.5 + q, 0), F)
        for i in range(7):
            k.box(timber, (0.09, 0.8, 0.09), (mix(-3.3, 3.3, i / 6), 4.5, 0), F)
    hall(k, timber, white, dark, 2.6, 2.6, 4.5, 7.0, 3, 3, r=0.11)
    for ax, az in SIDES:
        F = facing(ax * 2.52, az * 2.52, ax, az)
        for s in (-1.73, 0, 1.73):
            k.poly(dark, *[F(s + x, 5.0 + y, 0) for x, y in ((-0.5, 0), (0.5, 0), (0.44, 0.7), (0.26, 1.05), (0, 1.2), (-0.26, 1.05), (-0.44, 0.7))])
    skirt(k, shingle, timber, 4.5, 4.5, 0.22, 0.22, 7.0, 9.3, lift=0.5, rib=1.2, rows=6, curve=1.35, thick=0.26, raised=0)
    bronze = mat("ko_bronze", 0x5E6B62, 0.5, 0.5)
    k.pipe(bronze, [(0, 9.2, 0), (0, 9.9, 0)], 0.12, 6)
    k.ball(bronze, 0.26, (0, 10.1, 0), (1.5, 0.8, 0.8), 8, 6)
    for s in (-1, 1):
        k.poly(bronze, (0.1, 10.2, 0), (-0.2, 10.8, s * 0.75), (-0.45, 10.6, s * 0.7), (-0.35, 10.1, 0))
    return k.node("ginkaku", 3.0, 0.45, 14)


def kyoto_tower():
    # A hundred and thirty-one metres by the station: a white candle with a red-rimmed lantern at its top, on a nine-storey
    # hotel of long bands of windows.
    k = Kit()
    white, red = mat("kt_white", 0xF0EEE8, 0.6), mat("kt_red", 0xC8412E, 0.5)
    pane, amber = glass(0x4A5A60), mat("kt_amber", 0xD9A24A, 0.45, 0.3)
    conc, roof = mat("kt_conc", 0xCFCBC2, 0.85), mat("kt_roof", 0x9B9890, 0.95)
    pts = [(-22, -27), (15, -27), (22, -20), (22, 27), (-22, 27)]
    ruled(k, conc, pane, pts, 0, 28.5, 5.2, 3.5, (0.14, 0.5), 0.6, roof, 1.0)
    k.poly(roof, *[(x, 28.6, z) for x, z in pts])
    ruled(k, conc, pane, oblong(-16, 14, -20, 20), 28.5, 32.5, 4.4, 4, (0.1, 0.3), 0.3, roof, 0.6)
    # The saucer it stands in, then the shaft: smooth, waisted, a skin of steel plates.
    k.turned(white, [(9.5, 32.5), (11.5, 34.5), (13.6, 38.0), (13.6, 39.2), (9.0, 39.8), (6.8, 41.5)], 36)
    k.turned(pane, [(12.2, 35.6), (13.7, 38.0)], 36)
    for i in range(36):
        t = TAU * i / 36
        k.pipe(white, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in ((11.6, 34.4), (13.9, 38.2))], 0.14, 4)
    shaft = [(5.9, 40), (5.3, 50), (4.75, 62), (4.35, 74), (4.1, 86), (4.05, 95), (4.6, 98.5)]
    k.turned(white, shaft, 32)
    seam = mat("kt_seam", 0xD5D2CA, 0.7)
    for i in range(1, 16):
        y = 40 + i * 3.6
        r = next(mix(r0, r1, (y - y0) / (y1 - y0)) for (r0, y0), (r1, y1) in zip(shaft, shaft[1:]) if y0 <= y <= y1)
        k.turned(seam, [(r, y - 0.05), (r + 0.05, y), (r, y + 0.05)], 32)
    # The lantern: a red dish of ribs, glass, a white roof; the gilded drum and the mast.
    k.turned(red, [(4.4, 97.5), (6.8, 100.0), (9.0, 101.8)], 32)
    k.turned(white, [(9.0, 101.8), (9.5, 102.0), (9.5, 102.6)], 32)
    k.turned(pane, [(9.2, 102.6), (9.3, 105.4)], 32)
    k.turned(white, [(9.6, 105.4), (9.6, 106.0), (8.4, 106.4)], 32)
    k.turned(pane, [(7.4, 106.4), (7.4, 108.4)], 32)
    k.turned(white, [(7.8, 108.4), (7.6, 109.0), (5.0, 110.2), (3.0, 111.0)], 32)
    k.turned(red, [(10.9, 103.0), (11.2, 103.2), (11.2, 103.6), (10.9, 103.8)], 40)
    for i in range(28):
        t = TAU * i / 28
        c, s = math.cos(t), math.sin(t)
        k.pipe(red, [(c * 6.4, 99.4, s * 6.4), (c * 10.4, 101.2, s * 10.4), (c * 11.1, 103.4, s * 11.1), (c * 9.4, 105.9, s * 9.4)], 0.13, 4)
    k.turned(white, [(2.7, 110.8), (2.7, 113.0), (3.0, 113.2), (3.0, 113.8), (2.2, 114.2)], 20)
    k.turned(amber, [(2.0, 114.0), (2.0, 118.6)], 16)
    k.turned(white, [(2.3, 118.6), (2.3, 119.2), (1.2, 119.8)], 16)
    k.turned(amber, [(1.1, 119.8), (1.1, 124.0)], 12)
    k.pipe(red, [(0, 124, 0), (0, 131, 0)], 0.35, 6, 0.08)
    return k.node("kyoto-tower", 7.0, 0.45, 10)


def kyoto_station():
    # Hiroshi Hara's station of 1997: a cliff of grey stone and glass nearly half a kilometre long, split in the middle by a
    # valley under a vault of glass and steel; the platforms' roofs behind.
    k = Kit()
    stone, pane = mat("ks_stone", 0x9FA6A8, 0.7, 0.1), glass(0x5D7B8E)
    pale, dark = mat("ks_pale", 0xC9C7C0, 0.8), mat("ks_dark", 0x4B5459, 0.7, 0.1)
    steel, sky = mat("ks_steel", 0xD3DADD, 0.45, 0.3), glass(0x8FAFBF)
    buff, roof = mat("ks_buff", 0xC9A878, 0.8), mat("ks_roof", 0x8F928F, 0.95)
    # (West, the store, up to sixty metres; east, the hotel and theatre: both step down to the hall between.)
    x0, x1 = 47.0, 100.0
    for z0, z1, top, m in ((-236, -190, 45, stone), (-190, -120, 60, stone), (-120, -84, 52, pale), (-84, -46, 38, stone), (40, 76, 36, pale), (76, 128, 48, stone), (128, 168, 60, stone), (168, 214, 42, pale)):
        ruled(k, m, pane, oblong(x0, x1 if top > 40 else x1 - 6, z0, z1), 0, top, 4.4, 4.2, (0.34, 0.34) if m is stone else (0.5, 0.42), 0.3, roof, 1.2)
    # Big plain plates and holes on the front, and bands of dark glass across it.
    F = facing(x1, 0, 1, 0)
    for z, y, w, h, m in ((-155, 12, 44, 22, pane), (-155, 38, 60, 14, dark), (-213, 10, 30, 26, pale), (102, 10, 40, 20, pane), (148, 14, 26, 34, dark), (190, 8, 34, 22, pane), (-102, 14, 24, 28, pane)):
        k.box(m, (w, h, 0.5), (z, y, 0.1), F)
        n = max(3, round(w / 4))
        for i in range(n + 1):
            k.box(steel, (0.22, h, 0.3), (z - w / 2 + w * i / n, y, 0.4), F)
        for j in range(max(2, round(h / 4)) + 1):
            k.box(steel, (w, 0.22, 0.3), (z, y + h * j / max(2, round(h / 4)), 0.4), F)
    for z in (-228, -198, 176, 206):
        k.pipe(dark, [F(z, 37, 0.0), F(z, 37, 0.25)], 2.6, 20)
    # The hall: a curved wall of glass to the square and a vault behind it, held on a cage of steel.
    zs = (-46.0, 40.0)
    prof = [(98, 8), (99.5, 16), (98.5, 26), (94, 36), (86, 43.5), (75, 47.5), (62, 48.5), (50, 46)]
    n = 22
    k.grid(sky, [[(x, y, mix(*zs, i / n)) for i in range(n + 1)] for x, y in prof], False, 60)
    for i in range(n + 1):
        k.pipe(steel, [(x + 0.25, y + 0.2, mix(*zs, i / n)) for x, y in prof], 0.28, 4, caps=False)
    for x, y in prof:
        k.pipe(steel, [(x + 0.25, y + 0.2, zs[0]), (x + 0.25, y + 0.2, zs[1])], 0.3, 4)
    for i in range(0, n, 2):
        for (xa, ya), (xb, yb) in zip(prof[:5], prof[1:6]):
            k.pipe(steel, [(xa + 0.25, ya + 0.2, mix(*zs, i / n)), (xb + 0.25, yb + 0.2, mix(*zs, (i + 2) / n))], 0.16, 3, caps=False)
    k.box(dark, (44, 8, 80), (74, 0, -3))
    for i in range(12):
        k.pipe(steel, [(97, 0, mix(-42, 36, i / 11)), (97, 9, mix(-42, 36, i / 11))], 0.5, 8)
    k.box(steel, (9, 0.8, 84), (100, 8, -3))
    # (The great stair inside, going up to the west, warm behind the glass.)
    for i in range(12):
        k.box(buff, (24, 3.0, 3.6), (68, 8 + i * 2.6, -8 - i * 3.0))
    # A walk in the sky right along the top.
    k.box(pane, (4, 3.4, 90), (56, 49.5, -3))
    k.box(steel, (4.6, 0.5, 90), (56, 53, -3))
    # The entrance canopy along the square, and the platforms behind.
    k.box(steel, (7, 0.6, 170), (104, 5.4, 40))
    for i in range(15):
        k.pipe(steel, [(106, 0, mix(-40, 120, i / 14)), (106, 5.4, mix(-40, 120, i / 14))], 0.24, 6)
    for i in range(9):
        x = 26 - i * 16.5
        k.grid(roof, [[(x + d, y, z) for d, y in ((-5, 5.4), (0, 6.4), (5, 5.4))] for z in (-190, 190)], False, 20)
        k.box(pale, (7.4, 1.1, 380), (x, 0, 0))
        for j in range(20):
            k.pipe(steel, [(x, 1, mix(-185, 185, j / 19)), (x, 6.2, mix(-185, 185, j / 19))], 0.2, 5)
    k.box(pale, (150, 5, 16), (-30, 8, -60))
    k.box(pane, (150, 2.4, 16.4), (-30, 9.4, -60))
    return k.node("kyoto-station", 14.0, 0.5, 8)


def heian_gate():
    # Ōtenmon, the gate of the Heian Shrine: two storeys of vermilion under green glazed tiles, gilded tails on its ridge.
    k = Kit()
    paint = paints("green")
    red, white, dark, tile, gold, stone = paint
    gate(k, 3.8, 10.6, 6.0, 5, (1, 2, 3), 12.0, 13.2, 19.0, paint, r=0.42, lift=1.1, ribs=0.85)
    for s in (-1, 1):
        for i in range(8):
            z = s * (13.4 + i * 3.4)
            k.pipe(red, [(1.6, 0, z), (1.6, 3.6, z)], 0.2, 6)
            k.pipe(red, [(-1.6, 0, z), (-1.6, 3.6, z)], 0.2, 6)
        k.box(white, (0.2, 3.4, 24), (0, 0.2, s * 25.4))
        n = 48
        for q in (-1, 1):
            k.grid(tile, [[(q * x, y + (0.1 if i % 2 else 0), s * mix(12.4, 38, i / n)) for i in range(n + 1)] for x, y in ((3.0, 3.6), (1.5, 4.4), (0, 5.6))], False, 50)
        k.pipe(tile, [(0, 5.7, s * 12.4), (0, 5.7, s * 38)], 0.24, 5)
    return k.node("heian-gate", 5.0, 0.42, 14)


def heian_hall():
    # Daigokuden: the Heian Shrine's hall of state, eleven bays wide and open along its front, green tiles, gold at the
    # ridge's ends, a red railing round its terrace.
    k = Kit()
    paint = paints("green")
    red, white, dark, tile, gold, stone = paint
    a, b = 8.0, 17.6
    great_hall(k, paint, a, b, 1.6, 6.8, 8.2, 4.2, 11.6, 16.8, 4, 11, r=0.36, lift=1.1, rib=0.9, open_=[(0, i) for i in range(11)], steps=False)
    k.poly(dark, (a - 3, 1.7, -b), (a - 3, 1.7, b), (a - 3, 6.8, b), (a - 3, 6.8, -b))
    for s in (-1, 1):
        k.pipe(gold, [(0, 17.0, s * 14.8), (0, 18.0, s * 15.4), (0, 19.2, s * 14.6)], [0.5, 0.45, 0.08], 7)
        for i in range(5):
            k.box(stone, (0.5, 1.6 * (1 - (i + 0.5) / 5), 4.2), (a + 2.8 + i * 0.45, 0, s * 9))
    F = facing(a + 2.4, 0, 1, 0)
    for z0, z1 in ((-b - 2.4, -11.4), (-6.6, 6.6), (11.4, b + 2.4)):
        for y in (0.4, 0.85):
            k.box(red, (z1 - z0, 0.13, 0.13), ((z0 + z1) / 2, 1.6 + y, 0), F)
        n = max(2, round((z1 - z0) / 1.8))
        for i in range(n + 1):
            k.box(red, (0.15, 1.1, 0.15), (mix(z0, z1, i / n), 1.6, 0), F)
    lights(k, facing(a + 3.2, 0, 1, 0), mat("ko_bronze", 0x5E6B62, 0.5, 0.5), 10, 15, 6.0, 0.3, 0.8, 0)
    return k.node("heian-hall", 5.0, 0.42, 12)


def heian_torii():
    # The great torii over Jingū-michi, 1928: twenty-four metres of vermilion concrete, traffic going under it.
    k = Kit()
    red = mat("ko_torii", 0xE2481F, 0.5)
    torii(k, red, mat("ko_cap3", 0x4B5B50, 0.6), mat("ko_foot2", 0xA9A59A, 0.9), 18.2, 24.4, 1.85, sides=24, lean=0.012, curve=0.02, plate=red)
    return k.node("heian-torii", 6.0, 0.6, 12)


def nijo_gate():
    # Nijō Castle's eastern gate: a white storey with a tiled roof carried on black gates bound in gilded iron, between
    # walls of cut stone.
    k = Kit()
    white, tile, gold = mat("oc_white", 0xEDEAE0, 0.9), mat("tk_tile", 0x5B6166, 0.6, 0.15), mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    black, wood = mat("nj_black", 0x201C1A, 0.6), mat("jp_timber", 0x4A3A2E, 0.85)
    a, half = 4.2, 15.0
    for s in (-1, 1):
        mark = k.mark()
        stones(k, a + 0.9, 5.4, a + 0.2, 4.7, 0, 5.8, 1.5, seed=6 + s)
        k.bent(mark, lambda x, y, z: (x, y, z + s * 10.4))  # noqa: B023
    # The doors: two leaves standing open, posts and a lintel, all of it studded.
    for x in (3.6, -3.6):
        for z in (-5.2, -2.6, 2.6, 5.2):
            k.box(black, (0.9, 5.8, 0.9), (x, 0, z))
            for y in (0.4, 2.7, 4.9):
                k.box(gold, (0.96, 0.5, 0.96), (x, y, z))
        k.box(black, (1.0, 0.9, 11.4), (x, 5.0, 0))
        for z in (-3.9, 3.9):
            k.box(black, (0.3, 5.0, 2.6), (x, 0, z))
    for s in (-1, 1):
        k.box(black, (2.6, 4.9, 0.25), (1.9, 0, s * 2.3))
        for y in (0.6, 2.4, 4.2):
            k.box(gold, (2.2, 0.28, 0.3), (1.9, y, s * 2.3))
    k.box(wood, (7.6, 0.3, 11), (0, 5.8, 0))
    k.box(white, (2 * a, 4.4, 2 * half), (0, 6.0, 0))
    for sx in (-1, 1):
        F = facing(sx * a, 0, sx, 0)
        k.box(black, (12.6, 1.9, 0.5), (0, 7.4, 0.2), F)
        for i in range(24):
            k.box(wood, (0.2, 1.7, 0.2), (mix(-6, 6, i / 23), 7.5, 0.5), F)
        for z in (-10.4, 10.4):
            k.box(black, (1.0, 0.9, 0.1), (z, 8.0, 0.02), F)
        k.grid(tile, [[F(mix(-7.6, 7.6, i / 40), y + (0.1 if i % 2 else 0), d) for i in range(41)] for d, y in ((1.6, 5.9), (0.8, 6.3), (0, 6.9))], False, 50)
        k.box(white, (2 * half + 0.6, 0.35, 0.8), (0, 10.1, 0.2), F)
    skirt(k, tile, white, a + 1.7, half + 1.7, a * 0.6, half - 0.6, 10.5, 12.2, lift=0.4, rib=0.75, rows=4, thick=0.35)
    gabled(k, tile, white, white, a * 0.6, half - 0.6, 12.2, 1.9, rib=0.75, rows=3, over=0.9, gold=None)
    # Walls of white plaster along the moat either side.
    for s in (-1, 1):
        mark = k.mark()
        stones(k, 2.2, 9.6, 1.6, 9.2, 0, 3.4, 1.5, seed=12 + s)
        k.bent(mark, lambda x, y, z: (x, y, z + s * 24.6))  # noqa: B023
        k.box(white, (0.7, 2.0, 18.4), (0.6, 3.4, s * 24.6))
        k.box(tile, (1.9, 0.6, 18.6), (0.6, 5.4, s * 24.6), taper=0.35)
    return k.node("nijo-gate", 5.0, 0.42, 14)


def chionin_gate():
    # Chion-in's Sanmon, 1621: the biggest wooden gate in Japan, twenty-four metres high and fifty wide, bare dark timber,
    # its stairs covered at either end.
    k = Kit()
    paint = paints("dark")
    timber, board, dark, tile, gold, stone = paint
    mark = k.mark()
    gate(k, 6.2, 13.4, 8.2, 5, (1, 2, 3), 15.4, 16.6, 24.2, paint, r=0.55, lift=1.6, ribs=1.0)
    k.bent(mark, lambda x, y, z: (x, y + 0.0, z))
    for s in (-1, 1):
        z = s * 22.0
        k.box(stone, (8, 0.6, 9), (0, 0, z))
        hall(k, timber, board, dark, 2.6, 3.4, 0.6, 5.0, 2, 2, at=(0, z), r=0.24)
        skirt(k, tile, timber, 4.2, 5.0, 0.3, 3.4, 5.2, 8.2, at=(0, z), lift=0.5, rib=0.9, rows=4, thick=0.3)
        k.grid(tile, [[(x, y, s * 18.8) for x, y in ((-2.0, 6.4), (0, 8.0), (2.0, 6.4))], [(x, y, s * 13.0) for x, y in ((-2.0, 11.4), (0, 13.0), (2.0, 11.4))]], False, 30)
        k.poly(board, *[(1.8, y, s * zz) for zz, y in ((18.8, 3.6), (13.0, 8.6), (13.0, 11.6), (18.8, 6.6))])
        k.poly(board, *[(-1.8, y, s * zz) for zz, y in ((18.8, 3.6), (13.0, 8.6), (13.0, 11.6), (18.8, 6.6))])
        k.box(board, (0.6, 3.2, 12), (0, 0, s * 31))
        k.box(tile, (1.6, 0.5, 12), (0, 3.2, s * 31), taper=0.35)
    for i in range(7):
        k.box(stone, (0.45, 0.55 * (1 - (i + 0.5) / 7) + 0.1, 20), (8.0 + i * 0.45, 0, 0))
    k.box(dark, (0.3, 2.2, 3.4), (7.9, 13.6, 0))
    k.box(gold, (0.1, 1.5, 2.6), (8.1, 13.95, 0))
    return k.node("chionin-gate", 6.0, 0.42, 14)


def nanzenji_gate():
    # Nanzen-ji's Sanmon, 1628: twenty-two metres of bare timber among maples, open right through on its stone floor.
    k = Kit()
    paint = paints("timber")
    timber, white, dark, tile, gold, stone = paint
    gate(k, 5.4, 12.2, 7.4, 5, (1, 2, 3), 14.0, 15.2, 22.0, paint, r=0.5, lift=1.4, ribs=1.0)
    for s in (-1, 1):
        z = s * 19.6
        k.box(stone, (8, 0.5, 9), (0, 0, z))
        hall(k, timber, white, dark, 2.4, 3.4, 0.5, 4.6, 2, 2, at=(0, z), r=0.22)
        skirt(k, tile, timber, 3.9, 4.9, 0.3, 3.4, 4.8, 7.4, at=(0, z), lift=0.4, rib=0.9, rows=4, thick=0.3)
        k.grid(tile, [[(x, y, s * 16.6) for x, y in ((-1.8, 6.0), (0, 7.4), (1.8, 6.0))], [(x, y, s * 12.0) for x, y in ((-1.8, 10.2), (0, 11.6), (1.8, 10.2))]], False, 30)
    return k.node("nanzenji-gate", 5.0, 0.42, 14)


def higashi_honganji():
    # The founder's hall of Higashi Hongan-ji: seventy-six metres along its front, one of the biggest wooden buildings
    # anywhere, two seas of grey tile one above the other.
    k = Kit()
    paint = paints("timber")
    timber, white, dark, tile, gold, stone = paint
    great_hall(k, paint, 22.0, 31.0, 2.2, 9.4, 17.2, 7.0, 23.0, 37.5, 7, 13, r=0.55, lift=2.2, rib=1.5, two=(7.0, 4.2))
    # The porch over the steps, its gilded beam-ends.
    for z in (-9, -3, 3, 9):
        k.pipe(timber, [(32.5, 0, z), (32.5, 7.4, z)], 0.5, 8)
        k.ball(gold, 0.42, (33.4, 7.4, z), segs=8, rings=6)
    k.box(timber, (1.0, 0.9, 21), (32.5, 7.2, 0))
    skirt(k, tile, timber, 5.2, 12.4, 1.2, 11.0, 8.2, 11.4, at=(30.2, 0), lift=0.8, rib=1.4, rows=4, thick=0.5)
    F = facing(24.6, 0, 1, 0)
    for s in (-1, 1):
        for y in (0.5, 1.0):
            k.box(timber, (21, 0.16, 0.16), (s * 22.5, 2.2 + y, 0), F)
        for i in range(12):
            k.box(timber, (0.2, 1.3, 0.2), (s * mix(12, 33, i / 11), 2.2, 0), F)
    return k.node("higashi-honganji", 9.0, 0.42, 10)


def yasaka_gate():
    # The western gate of the Yasaka Shrine at the end of Shijō: two storeys of vermilion and white up a flight of steps,
    # little wings either side, lanterns, a guardian in each bay.
    k = Kit()
    paint = paints("vermilion")
    red, white, dark, tile, gold, stone = paint
    up = 2.4
    mark = k.mark()
    gate(k, 2.2, 4.4, 4.4, 3, (1,), 7.8, 8.5, 11.8, paint, r=0.26, lift=0.8, ribs=0.7)
    k.bent(mark, lambda x, y, z: (x, y + up, z))
    k.box(stone, (8.4, up, 26), (-0.4, 0, 0))
    for i in range(11):
        k.box(stone, (0.42, up * (1 - (i + 0.5) / 11), 13), (4.0 + i * 0.42, 0, 0))
    for s in (-1, 1):
        z = s * 9.0
        hall(k, red, white, dark, 1.7, 3.0, up, up + 3.2, 1, 3, at=(0, z), r=0.16, lattice=red)
        skirt(k, tile, red, 2.9, 4.1, 0.25, 2.8, up + 3.3, up + 5.2, at=(0, z), lift=0.35, rib=0.65, rows=4, thick=0.26)
        k.box(red, (0.14, 0.14, 7), (3.4, up + 0.8, s * 9.6))
        for i in range(6):
            k.box(red, (0.14, 0.9, 0.14), (3.4, up, s * mix(6.4, 12.8, i / 5)))
        k.box(stone, (0.7, 2.8, 0.7), (9.6, 0, s * 7.4), taper=0.8)
        k.box(stone, (1.5, 0.9, 1.5), (9.6, 2.8, s * 7.4))
        k.box(stone, (2.0, 0.6, 2.0), (9.6, 3.7, s * 7.4), taper=0.3)
    lights(k, facing(2.6, 0, 1, 0), mat("tk_paper", 0xF0E6D0, 0.7, 0, 0xF0E6D0, 0.3), 5, 4.0, up + 3.3, 0.24, 0.7, 0.6)
    return k.node("yasaka-gate", 3.6, 0.42, 14)


def minamiza():
    # The Kabuki theatre at the end of Shijō bridge: a palace gable over a front of 1929, a turret for the drum on the roof,
    # purple cloths, a row of lanterns and boards of actors' names (blank here).
    k = Kit()
    wall, tile, gold = mat("mz_wall", 0xC7B79A, 0.85), mat("tk_tile", 0x5B6166, 0.6, 0.15), mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    white, trim, dark = mat("tk_plaster", 0xEFE8DA, 0.9), mat("mz_trim", 0x5B3E2C, 0.8), mat("tk_dark", 0x2A1C16, 0.85)
    pane, roof = glass(0x4A5A60), mat("mz_roof", 0x8E8A82, 0.95)
    purple = mat("mz_purple", 0x4B2F6E, 0.85)
    ruled(k, wall, pane, oblong(-23, 16, -14, 12), 0, 20, 4.0, 4.4, (0.42, 0.44), 0.35, roof, 1.0)
    k.box(wall, (20, 6, 20), (-9, 20, -1))
    F = facing(16.2, -1, 1, 0)
    k.box(wall, (26.4, 20.4, 5.8), (0, 0, 2.6), F)
    G = facing(21.8, -1, 1, 0)
    for i in range(9):
        k.box(trim, (0.5, 13.4, 0.35), (mix(-12.8, 12.8, i / 8), 4.8, 0.1), G)
    for y, h in ((6.4, 3.0), (11.6, 3.2)):
        for i in range(8):
            s = mix(-12.8, 12.8, (i + 0.5) / 8)
            k.box(mat("mz_paper", 0xF1E3BC, 0.7, 0, 0xFFDF9A, 0.35), (2.2, h, 0.1), (s, y, 0.05), G)
            for q in (-0.55, 0, 0.55):
                k.box(trim, (0.1, h, 0.16), (s + q, y, 0.1), G)
            k.box(trim, (2.3, 0.12, 0.16), (s, y + h * 0.5, 0.1), G)
    for y in (5.0, 10.2, 15.6):
        k.box(trim, (26.6, 0.6, 0.6), (0, y, 0.2), G)
        for i in range(17):
            k.box(gold, (0.3, 0.3, 0.1), (mix(-12.8, 12.8, i / 16), y + 0.15, 0.52), G)
    # The eaves and the gables: one broad, a curled one over the door.
    k.grid(tile, [[G(mix(-14.6, 14.6, i / 60), y + (0.1 if i % 2 else 0) + 0.7 * abs(2 * i / 60 - 1) ** 5, d) for i in range(61)] for d, y in ((2.6, 16.8), (1.0, 17.8), (-1.4, 19.8), (-4.6, 21.6))], False, 50)
    k.box(trim, (29.0, 0.4, 2.6), (0, 16.4, 1.2), G)
    chidori(k, tile, white, trim, gold, facing(22.8, -1, 1, 0), 17.4, 8.6, 6.0, 7.0, over=1.0, slits=3)
    k.box(dark, (22, 4.2, 0.2), (0, 0.2, 0.0), G)
    for i in range(6):
        k.box(gold, (2.4, 3.2, 0.1), (mix(-9, 9, i / 5), 0.3, 0.12), G)
        k.box(trim, (0.2, 3.4, 0.14), (mix(-9, 9, i / 5), 0.3, 0.16), G)
    arc = [(s, 5.2 + 1.7 * math.cos(math.pi * s / 11) ** 2 - 0.2 * (abs(s) / 5.5) ** 4) for s in [mix(-5.5, 5.5, i / 20) for i in range(21)]]
    k.grid(tile, [[G(s, y, d) for s, y in arc] for d in (3.6, 0.2)], False, 40)
    k.grid(trim, [[G(s, y - q, 3.62) for s, y in arc] for q in (0, 0.7)], False, 40)
    k.box(purple, (10.5, 1.4, 0.08), (0, 3.6, 3.2), G)
    for s in (-1, 0, 1):
        k.box(white, (0.9, 0.9, 0.1), (s * 3.2, 3.85, 3.24), G)
        k.box(trim, (0.3, 5.0, 0.3), (s * 5.2 if s else 5.2, 0, 3.4), G)
    lights(k, G, mat("mz_lantern", 0xD8452F, 0.6, 0, 0xD8452F, 0.4), 16, 12.2, 9.0, 0.32, 0.95, 0.9)
    # The drum turret, hung with purple.
    mark = k.mark()
    k.box(purple, (4.2, 2.6, 5.0), (0, 24.0, 0))
    k.box(trim, (4.6, 0.3, 5.4), (0, 23.8, 0))
    for s in (-1, 1):
        for q in (-1, 1):
            k.box(trim, (0.24, 4.4, 0.24), (s * 2.2, 23.0, q * 2.6))
    skirt(k, tile, trim, 3.4, 3.8, 0.2, 2.6, 27.0, 28.8, lift=0.4, rib=0.7, rows=3, thick=0.25)
    k.bent(mark, lambda x, y, z: (x + 13.0, y, z - 1))
    return k.node("minamiza", 5.0, 0.42, 14)


def sanjusangendo():
    # Sanjūsangen-dō, a hundred and twenty metres of timber hall under one unbroken roof, white doors in every bay.
    k = Kit()
    paint = paints("timber")
    timber, white, dark, tile, gold, stone = paint
    a, b = 8.2, 58.5
    k.box(stone, (2 * a + 5, 0.9, 2 * b + 5), (0, 0, 0))
    hall(k, timber, white, dark, a, b, 0.9, 6.0, 5, 33, r=0.28)
    for sx in (-1, 1):
        k.box(timber, (2.0, 0.25, 2 * b + 3), (sx * (a + 1.0), 1.2, 0))
    k.box(timber, (0.3, 0.6, 2 * b), (a, 6.0, 0))
    k.box(timber, (0.3, 0.6, 2 * b), (-a, 6.0, 0))
    skirt(k, tile, timber, a + 3.8, b + 3.8, a * 0.58, b * 0.965, 7.0, 10.6, lift=1.2, rib=1.7, rows=5, thick=0.5)
    gabled(k, tile, white, timber, a * 0.58, b * 0.965, 10.6, 5.2, rib=1.7, rows=4, over=1.2, gold=None)
    for z in (-6, -2, 2, 6):
        k.pipe(timber, [(a + 6.2, 0.2, z), (a + 6.2, 5.0, z)], 0.3, 8)
    skirt(k, tile, timber, 4.2, 8.4, 0.5, 7.4, 5.4, 8.0, at=(a + 4.2, 0), lift=0.5, rib=1.2, rows=4, thick=0.4)
    for i in range(3):
        k.box(stone, (0.5, 0.9 * (1 - (i + 0.5) / 3), 12), (a + 7.2 + i * 0.5, 0, 0))
    return k.node("sanjusangendo", 6.0, 0.42, 10)


BUILD = {f.__name__.replace("_", "-"): f for f in (kiyomizu_stage, kiyomizu_gate, kiyomizu_pagoda, yasaka_pagoda, toji_pagoda, fushimi_inari, kinkaku, ginkaku, kyoto_tower, kyoto_station, heian_gate, heian_hall,
                                                         heian_torii, nijo_gate, chionin_gate, nanzenji_gate, higashi_honganji, yasaka_gate, minamiza, sanjusangendo)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

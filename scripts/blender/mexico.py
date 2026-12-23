"""Mexico City's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=mexico bl/bin/python scripts/blender/mexico.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, block, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mat, middle, mix, oblong, portico, rail, scaled, statue, tone, wall, words  # noqa: E402

FLAG = (0x0B6B47, 0xF4F2EC, 0xC8202F)


def arch_glass(k, m, F, half, y0, spring, d=0.0, n=14):
    k.poly(m, *[F(a, b, d) for a, b in [(-half, y0), (half, y0), (half, spring)] + [(half * math.cos(math.pi * j / n), spring + half * math.sin(math.pi * j / n)) for j in range(1, n)] + [(-half, spring)]])


def archivolt(k, m, F, half, y0, spring, wide=0.8, deep=0.6, n=14):
    """The moulding round an arch, down to its foot."""
    pts = lambda r: [(-r, y0)] + [(-r * math.cos(math.pi * j / n), spring + r * math.sin(math.pi * j / n)) for j in range(n + 1)] + [(r, y0)]  # noqa: E731
    k.grid(m, [[F(a, b, d) for a, b in pts(r)] for r, d in ((half, 0), (half, deep), (half + wide, deep), (half + wide, 0))], angle=30)


def bellas_artes():
    # The palace of fine arts, 1904 to 1934: white Carrara marble, three domes of orange and gold tiles over ribs of iron, a great arch at the door.
    k = Kit()
    marble, trim, pane = tone("ba_marble", 0xEFEAE0), tone("ba_trim", 0xF6F2E9), glass(0x3B4248)
    tile, gold, iron, bronze = tone("ba_tile", 0xE58A2C, 0.45, 0.15), tone("ba_gold", 0xF0C04A, 0.4, 0.3), tone("ba_iron", 0x8C6A3E, 0.5, 0.4), tone("ba_bronze", 0x4F5B4C, 0.6, 0.3)
    rows = [(0, 7, "arch"), (7, 13.5, "sq"), (13.5, 18, "sq")]
    mass(k, marble, trim, pane, (-48, 34, -29, 29), rows, 5.4, 0.42, 0.7, marble, 1.6, (7, 17.4, 0.42))
    for e in (-1, 1):
        lo, hi = sorted((e * 15, e * 35))
        mass(k, marble, trim, pane, (-14, 40, lo, hi), rows, 5.2, 0.42, 0.7, marble, 1.6, (7, 17.4, 0.42))
        lo, hi = sorted((e * 24, e * 38))
        mass(k, marble, trim, pane, (-48, -26, lo, hi), rows, 5.2, 0.42, 0.7, marble, 1.6, (7, 17.4, 0.42))
    # The middle of the front: a round-headed gable over the half dome of the door, columns either side.
    F = facing(44, 0, 1, 0)
    k.box(marble, (30, 21, 12), (0, 0, -6), F)
    k.poly(marble, *[F(12.4 * math.cos(math.pi * j / 16), 21 + 6.0 * math.sin(math.pi * j / 16), 0) for j in range(17)])
    k.grid(trim, [[F(12.4 * math.cos(math.pi * j / 16) * q, 21 + 6.0 * math.sin(math.pi * j / 16) * q, d) for j in range(17)] for q, d in ((1, -10), (1.05, -10), (1.05, 0.8), (0.92, 0.8), (0.92, 0))], angle=40)
    arch_glass(k, pane, F, 8.4, 0.2, 11.0, 0.05)
    archivolt(k, trim, F, 8.4, 0.2, 11.0, 1.5, 1.1)
    k.relief(trim, F, -7.8, 7.8, 11.4, 18.6, 34, 16, lambda s, y: 0.1 + (0.7 * abs(math.sin(s * 1.6 + math.cos(y * 1.2))) if s * s + (y - 11) ** 2 < 58 else -0.4))
    k.box(trim, (16.8, 1.0, 1.0), (0, 10.4, 0.4), F)
    for s in (-4.2, 0, 4.2):
        k.box(bronze, (3.0, 6.6, 0.4), (s, 1.4, 0.3), F)
        k.box(trim, (0.7, 9.6, 0.9), (s + 2.1, 0.8, 0.5), F)
    for s in (-13.4, -10.9, 10.9, 13.4):
        k.column(trim, F, s, 1.5, 3.2, 17.4, 0.72, 14)
        k.box(marble, (2.0, 3.2, 2.6), (s, 0, 1.2), F)
    for e in (-1, 1):
        k.box(trim, (5.2, 1.8, 3), (e * 12.2, 17.4, 1.2), F)
        statue(k, trim, F(e * 12.2, 19.2, 1.4), 4.6, 0, True)
    statue(k, trim, F(0, 27.2, 0.2), 4.4, 0, True)
    for i in range(8):
        k.box(trim, (32 - i * 0.6, 0.19 * (8 - i), 0.5), (0, 0, 0.5 + i * 0.5), F)
    # The domes: the great one on its drum of iron and glass, a lesser either side.
    x, z = 16, 0
    k.box(marble, (27, 9, 34), (15, 19, 0))
    ledge_ = [(0, 27.2), (0.9, 27.8), (0.9, 28.6), (0, 28.9)]
    k.band(trim, oblong(1.5, 28.5, -17, 17), ledge_)
    k.turned(marble, [(13.2, 28), (13.2, 31)], 32, (x, 0, z))
    drum(k, marble, trim, pane, (x, z), 12.2, 31, 35.5, 16)
    k.turned(gold, [(13.4, 35.4), (13.6, 36.2), (12.6, 37)], 40, (x, 0, z))
    cupola(k, tile, (x, z), 12.2, 36.4, 9.4, 16, gold, None, None, 40, 1.0, 0.5)
    for y, r in ((40.2, 11.3), (43.2, 8.8)):
        k.turned(gold, [(r + 0.05, y - 0.35), (r + 0.3, y), (r - 0.15, y + 0.45)], 40, (x, 0, z))
    k.turned(gold, [(3.4, 45.2), (3.4, 46.4), (2.6, 46.6), (2.4, 48.2), (2.8, 48.4), (0.9, 49.6), (0.5, 50.4)], 16, (x, 0, z), angle=25)
    statue(k, bronze, (x, 50.2, z), 3.4, 0, True)
    for cx, cz, r in ((16, 21, 6.6), (16, -21, 6.6), (34.6, 0, 6.4)):
        k.box(marble, (r * 2.1, 3.4, r * 2.1), (cx, 19, cz))
        k.turned(trim, [(r + 0.4, 22.2), (r + 0.4, 23.4), (r, 23.6)], 28, (cx, 0, cz), angle=25)
        cupola(k, tile, (cx, cz), r, 23.4, 6.0, 12, gold, 2.4, gold, 28)
    mass(k, marble, trim, pane, (-44, -14, -17, 17), [(18, 26, "sq"), (26, 34, "blank")], 6, 0.4, 0.5, marble, 1.4)
    for e in (-1, 1):
        for cx in (52, 57):
            k.turned(trim, [(1.0, 0), (1.0, 1.6), (0.5, 1.8)], 8, (cx, 0, e * 24))
    flagpole(k, (44, 26, 7), 9, FLAG, True)
    return k.node("bellas-artes", 7.0, 0.45, 10)


def latino():
    # The Latin American Tower, 1956: blue-grey glass and aluminium stepping in to a mast at 204 m, the tower that stood through every earthquake.
    k = Kit()
    frame, pane, blue, base = tone("tl_frame", 0xAEB9BE, 0.5, 0.2), glass(0x3E5A6C), tone("tl_blue", 0x5C87A6, 0.5, 0.1), tone("tl_base", 0x8D989C)
    block(k, frame, pane, oblong(-17, 17, -19, 19), 5, 33, 2.8, 3.6, (0.09, 0.2), 0.25, base, 1.0)
    block(k, tone("tl_dark", 0x39424A, 0.5), pane, oblong(-16.6, 16.6, -18.6, 18.6), 0, 5, 5, 5, (0.06, 0.12), 0.3, None, 0)
    block(k, frame, pane, oblong(-14, 14, -14, 14), 33, 54, 2.6, 3.5, (0.09, 0.2), 0.25, base, 1.0)
    block(k, frame, pane, oblong(-12, 12, -12, 12), 54, 160, 2.4, 3.53, (0.1, 0.24), 0.25, base, 1.2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(blue, (1.3, 106, 1.3), (sx * 11.8, 54, sz * 11.8))
    block(k, frame, pane, oblong(-10, 10, -10, 10), 160, 176, 2.5, 3.2, (0.1, 0.22), 0.25, base, 1.0)
    rail(k, frame, facing(10, 0, 1, 0), -10, 10, 176, 1.8, -0.3, 1.0)
    rail(k, frame, facing(-10, 0, -1, 0), -10, 10, 176, 1.8, -0.3, 1.0)
    k.box(frame, (11, 6, 11), (0, 176, 0))
    lit = mat("am_tl_lit", 0xE8F2F6, 0.4, 0, 0xDDEFF8, 0.9)
    for ax, az in SIDES:
        F = facing(ax * 5.6, az * 5.6, ax, az)
        k.box(tone("tl_dark", 0x39424A, 0.5), (9, 4.6, 0.3), (0, 176.8, 0), F)
        for t in range(12):
            a = TAU * t / 12
            k.box(lit, (0.35, 0.35, 0.2), (math.cos(a) * 1.9, 179.1 + math.sin(a) * 1.9 - 0.17, 0.2), F)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(frame, [(sx * 3, 182, sz * 3), (sx * 0.9, 196, sz * 0.9), (0, 204, 0)], 0.18, 4)
    for y, w in ((185, 2.55), (188, 2.1), (191, 1.65), (194, 1.2)):
        k.pipe(frame, [(-w, y, -w), (w, y, -w), (w, y, w), (-w, y, w), (-w, y, -w)], 0.1, 4)
    return k.node("torre-latinoamericana", 8.0, 0.55, 8)


def catedral():
    # The cathedral on the Zócalo, 1573 to 1813: grey stone, two towers with bell-shaped caps, a clock between them, and the dome behind. Its neighbour the Sagrario has a front carved like an altarpiece in red volcanic stone.
    k = Kit()
    stone, trim, pane, dark = tone("cm_stone", 0xB3A898), tone("cm_trim", 0xD0C7B7), glass(0x2E3032), tone("shade", 0x3B2C22)
    tez, white, bell = tone("cm_tez", 0x7A3F35), tone("cm_white", 0xDAD0BF), tone("cm_bell", 0x5E6A5B, 0.6, 0.4)
    c = -7.0
    # Aisles, nave and crossing.
    mass(k, stone, trim, pane, (-62, 56, c - 29, c + 29), [(0, 15, "blank")], 8, 0.4, 0.5, stone, 1.4)
    mass(k, stone, trim, pane, (-60, 56, c - 19, c + 19), [(16, 23, "arch")], 9, 0.3, 0.6, stone, 1.2)
    mass(k, stone, trim, pane, (-62, 58, c - 9, c + 9), [(23, 30, "arch")], 9, 0.3, 0.6, stone, 1.0)
    mass(k, stone, trim, pane, (-9, 9, c - 29, c + 29), [(15, 29, "blank")], 9, 0.3, 0.6, stone, 1.0)
    for i in range(12):
        for e in (-1, 1):
            F = facing(mix(-57, 40, i / 11), c + e * 29, 0, e)
            k.box(trim, (1.6, 16.6, 1.2), (0, 0, 0.4), F)
            k.turned(trim, [(0.5, 16.4), (0.5, 17.4), (0.05, 20)], 6, (mix(-57, 40, i / 11), 0, c + e * 29.4))
    k.turned(stone, [(10.4, 30), (10.4, 32)], 8, (0, 0, c), turn=TAU / 16)
    drum(k, stone, trim, pane, (0, c), 8.8, 32, 40, 8)
    cupola(k, tone("cm_dome", 0xC4B79C), (0, c), 9.0, 40.4, 9.5, 8, trim, 9, trim, 32)
    # The front: three doors each in its own carved frame, the clock above.
    F = facing(60, c, 1, 0)
    k.box(stone, (39, 27, 8), (0, 0, -4), F)
    for s, w, h in ((-13, 5.6, 25), (0, 6.6, 31), (13, 5.6, 25)):
        k.box(trim, (2 * w - 1, h, 1.2), (s, 0, 0.5), F)
        for e in (-1, 1):
            for d in (0, 1.8):
                k.column(trim, F, s + e * (w - 1.0 - d), 1.7, 0.8, 11, 0.5, 8)
                k.column(trim, F, s + e * (w - 1.0 - d), 1.7, 13, 21.5, 0.42, 8)
        k.box(trim, (2 * w + 0.6, 1.3, 2.4), (s, 11.4, 1.2), F)
        k.box(trim, (2 * w + 0.6, 1.0, 2.4), (s, 21.6, 1.2), F)
        G = lambda a, y, d=0.0, s=s: F(s + a, y, d + 1.15)  # noqa: E731
        arch_glass(k, dark, G, w * 0.36, 0.2, 6.2 if s else 7.0, 0.03)
        archivolt(k, white, G, w * 0.36, 0.2, 6.2 if s else 7.0, 0.5, 0.35)
        k.box(white, (w * 0.8, 6.0, 0.5), (s, 14, 1.2), F)
        k.relief(white, G, -w * 0.36, w * 0.36, 14.3, 19.6, 12, 10, lambda a, y: 0.5 + 0.35 * abs(math.sin(a * 2.4 + math.cos(y * 2.1))))
        if s:
            k.poly(trim, F(s - w, 22.6, 1.2), F(s + w, 22.6, 1.2), F(s, 26.4, 1.2))
    k.box(trim, (7.4, 8, 5), (0, 31, -2), F)
    k.poly(mat("am_dial", 0xF4EFDC, 0.5, 0, 0xF4EFDC, 0.3), *disc(F, 2.2, 0.56, 0, 35, 24))
    k.pipe(dark, [F(0, 35, 0.7), F(0, 36.6, 0.7)], 0.1, 4)
    k.pipe(dark, [F(0, 35, 0.7), F(-1.0, 34.4, 0.7)], 0.13, 4)
    for s, h in ((-2.6, 4.2), (0, 5.4), (2.6, 4.2)):
        statue(k, white, F(s, 39, -1), h)
    for s in (-18, -8, 8, 18):
        k.turned(trim, [(0.6, 27), (0.6, 28.6), (0.9, 29), (0.1, 32)], 8, F(s, 0, -0.6))
    # The towers.
    for e in (-1, 1):
        z = c + e * 25.0
        x = 58.5
        r = 8.0
        for ax, az in SIDES:
            G = facing(x + ax * r, z + az * r, ax, az)
            k.poly(stone, G(-r, 0), G(r, 0), G(r, 28), G(-r, 28))
            for q in (-1, 1):
                k.box(trim, (1.8, 28, 0.8), (q * (r - 0.9), 0, 0.2), G)
            for y in (6, 13, 20):
                k.box(pane, (1.2, 2.6, 0.12), (0, y, 0.02), G)
                k.box(trim, (2.0, 0.4, 0.5), (0, y + 2.8, 0.1), G)
        k.band(trim, oblong(x - r, x + r, z - r, z + r), [(0, 27), (1.2, 27.8), (1.2, 28.8), (0, 29.1)])
        k.poly(trim, (x - r, 29, z - r), (x + r, 29, z - r), (x + r, 29, z + r), (x - r, 29, z + r))
        for y0, y1, w, n in ((29, 42, 7.0, 2), (43, 53, 5.0, 1)):
            for ax, az in SIDES:
                G = facing(x + ax * w, z + az * w, ax, az)
                span = 2 * w / n
                for i in range(n):
                    a = -w + i * span
                    k.arch(stone, G, a, a + span, y0, y1, a + span / 2, span * 0.24, y1 - 4.4, y0 + 1.2, 1.4, 8, (0.4, 0.3), dark)
                    k.turned(bell, [(1.0, y1 - 7), (0.8, y1 - 6), (0.5, y1 - 5.2), (0.1, y1 - 5)], 10, G(a + span / 2, 0, -0.5))
                for i in range(n + 1):
                    k.column(trim, G, -w + i * span + (0.6 if i == 0 else -0.6 if i == n else 0), 0.5, y0, y1 - 0.6, 0.5, 8)
            k.band(trim, oblong(x - w, x + w, z - w, z + w), [(0, y1 - 0.8), (1.0, y1 - 0.2), (1.0, y1 + 0.6), (0, y1 + 1)])
            k.poly(trim, (x - w, y1 + 1, z - w), (x + w, y1 + 1, z - w), (x + w, y1 + 1, z + w), (x - w, y1 + 1, z + w))
            for sx in (-1, 1):
                for sz in (-1, 1):
                    k.turned(white, [(0.5, y1 + 1), (0.8, y1 + 2), (0.3, y1 + 3), (0.4, y1 + 3.6), (0.02, y1 + 4.6)], 7, (x + sx * w, 0, z + sz * w))
        # The cap like a bell.
        k.turned(tone("cm_cap", 0xC9BBA0), [(4.9, 54), (4.6, 55), (3.7, 57), (3.1, 59.4), (2.7, 61.6), (1.6, 63.2), (0.5, 63.8)], 16, (x, 0, z), angle=50)
        k.ball(white, 0.9, (x, 64.6, z))
        k.pipe(white, [(x, 65, z), (x, 67.4, z)], 0.14, 4)
        k.box(white, (0.2, 0.25, 1.3), (x, 66.4, z))
    # The Sagrario, east of it.
    s0, sx0 = -61, 44
    mass(k, tez, white, pane, (sx0 - 22, sx0 + 22, s0 - 22, s0 + 22), [(0, 11, "blank")], 6, 0.4, 0.4, stone, 1.0)
    for a, b in (((sx0 - 23, sx0 + 23), (s0 - 8, s0 + 8)), ((sx0 - 8, sx0 + 8), (s0 - 23, s0 + 23))):
        mass(k, tez, white, pane, (*a, *b), [(0, 17, "blank")], 6, 0.4, 0.4, stone, 1.0)
    for ax, az in ((1, 0), (0, -1)):
        G = facing(sx0 + ax * 23.2, s0 + az * 23.2, ax, az)
        k.box(white, (13, 20, 1.2), (0, 0, 0.3), G)
        k.relief(white, G, -6.4, 6.4, 0.4, 19.6, 52, 40, lambda a, y: 0.95 + (0.75 * abs(math.sin(a * 2.4)) * (0.6 + 0.4 * abs(math.sin(y * 2.0 + math.sin(a * 3)))) if abs(a) > 2 or y > 8.4 else 0))
        arch_glass(k, dark, G, 1.7, 0.2, 5.4, 1.05)
        archivolt(k, white, G, 1.7, 0.2, 5.4, 0.5, 1.5)
        k.poly(white, G(-6.5, 20, 0.8), G(6.5, 20, 0.8), G(4.6, 22.4, 0.8), G(1.6, 23, 0.8), G(0, 26, 0.8), G(-1.6, 23, 0.8), G(-4.6, 22.4, 0.8))
        for q in (-1, 1):
            k.poly(tez, G(q * 6.5, 17, 0.1), G(q * 8, 17, 0.1), G(q * 21, 11, 0.1), G(q * 6.5, 11, 0.1))
    k.turned(tez, [(6, 17), (6, 22)], 8, (sx0, 0, s0), turn=TAU / 16)
    cupola(k, tone("cm_dome", 0xC4B79C), (sx0, s0), 6, 22, 5, 8, white, 4, white, 24)
    return k.node("catedral-mexico", 8.0, 0.42, 10)


def palacio_nacional():
    # The whole east side of the Zócalo, 200 m of dark red volcanic stone: small windows, a tower at each end, and over the middle door the bell Hidalgo rang.
    k = Kit()
    tez, trim, pane, roof = tone("pn_tez", 0x8A4A3E), tone("pn_trim", 0xC9B79E), glass(0x2E3236), tone("pn_roof", 0xA88A78)
    rows = [(0, 7, "sq"), (7, 14, "sq"), (14, 19.5, "sq")]
    for box in ((84, 102, -101, 101), (-102, -84, -101, 10), (-32, 84, 84, 101), (-84, 84, -101, -84)):
        mass(k, tez, trim, pane, box, rows, 5.4, 0.34, 0.5, roof, 1.4)
    for x in (-24, 26):
        mass(k, tez, trim, pane, (x - 8, x + 8, -84, 84), rows[:2], 6, 0.5, 0.6, roof, 1.0)
    mass(k, tez, trim, pane, (-16, 84, 20, 32), rows[:2], 6, 0.5, 0.6, roof, 1.0)
    mass(k, tez, trim, pane, (-84, -32, 0, 10), rows[:2], 6, 0.5, 0.6, roof, 1.0)
    mass(k, tez, trim, pane, (-84, 84, -34, -22), rows[:2], 6, 0.5, 0.6, roof, 1.0)
    for z in (-94, 94):
        mass(k, tez, trim, pane, (86, 103, z - 8, z + 8), rows + [(19.5, 25, "sq")], 5.2, 0.34, 0.5, roof, 1.4)
    F = facing(102, 0, 1, 0)
    for i in range(-24, 25):
        k.box(trim, (1.0, 1.7, 0.8), (i * 4, 20.6, -0.2), F)
    green = tone("pn_door", 0x4A3A2C)
    for s in (-52, 0, 52):
        w = 5.4 if s else 7.4
        k.box(trim, (2 * w, 15, 1.0), (s, 0, 0.3), F)
        G = lambda a, y, d=0.0, s=s: F(s + a, y, d + 0.8)  # noqa: E731
        k.box(green, (w * 0.84, 6.0, 0.2), (s, 0, 0.8), F)
        for e in (-1, 1):
            k.box(trim, (1.1, 14.6, 0.8), (s + e * (w - 1), 0, 1.0), F)
            k.box(trim, (0.8, 6.6, 0.6), (s + e * w * 0.5, 0, 1.0), F)
        k.box(trim, (w * 1.2, 0.8, 1.1), (s, 6.4, 1.0), F)
        k.box(trim, (2 * w + 0.6, 0.9, 1.7), (s, 7.2, 1.0), F)
        rail(k, green, G, -w + 0.4, w - 0.4, 8.1, 1.1, 0.9, 0.5)
        k.box(pane, (w * 0.7, 4.4, 0.2), (s, 8.4, 0.8), F)
    # The balcony's crown: the bell in its arch, the eagle and the flag.
    k.box(trim, (11, 9, 2), (0, 19.8, -0.6), F)
    k.box(trim, (12, 0.8, 2.6), (0, 27.6, -0.5), F)
    arch_glass(k, tone("shade", 0x3B2C22), F, 1.6, 21.6, 24.0, 0.42)
    archivolt(k, tez, F, 1.6, 21.6, 24.0, 0.5, 0.8)
    k.turned(tone("pn_bell", 0x6E7A58, 0.5, 0.5), [(1.0, 22.2), (0.8, 23), (0.5, 24.2), (0.1, 24.5)], 14, F(0, 0, 0.6))
    for e in (-1, 1):
        statue(k, trim, F(e * 3.4, 21, 0.8), 4.6)
    k.poly(trim, *[F(4.6 * math.cos(math.pi * j / 10), 28.4 + 2.6 * math.sin(math.pi * j / 10), 0.4) for j in range(11)])
    flagpole(k, F(0, 30, -0.4), 12, FLAG, True, 6, 3.6)
    return k.node("palacio-nacional", 7.0, 0.5, 6)


def palacio_postal():
    # The post office, 1907: cream stone as fine as lace, rows of small arches under the eaves, and a corner cut off for the door.
    k = Kit()
    stone, trim, pane, iron = tone("pp_stone", 0xDCCDB0), tone("pp_trim", 0xEBDFC8), glass(0x35393C), tone("pp_iron", 0x3A332C, 0.6, 0.3)
    plan = [(22, -30), (16, -37), (-22, -37), (-22, 36), (22, 36)]
    c = (0, 0)
    rows = [(0, 7, "arch"), (7, 12.4, "sq"), (12.4, 17.4, "arch"), (17.4, 22, "arch")]
    for i in range(5):
        F, h = wall(plan[i], plan[(i + 1) % 5], c)
        for j, (y0, y1, kind) in enumerate(rows):
            front(k, stone, trim, pane, F, -h, h, [(y0, y1, kind)], (4.6, 4.6, 2.5, 1.55)[j] if h > 6 else 3.2, (0.56, 0.44, 0.6, 0.66)[j], 0.6)
        k.cornice(trim, F, -h - 1, h + 1, [(0, 21.6), (0.5, 22), (1.5, 22.6), (1.5, 23.2), (0.2, 23.3)], False)
        n = max(2, round(2 * h / 1.3))
        for j in range(n):
            s = mix(-h, h, (j + 0.5) / n)
            k.poly(trim, F(s - 0.55, 23.2, 0.3), F(s + 0.55, 23.2, 0.3), F(s + 0.55, 24.2, 0.3), F(s, 25.4, 0.3), F(s - 0.55, 24.2, 0.3))
        m = max(1, round(2 * h / 4.6)) if h > 6 else 1
        for j in range(m):
            s = mix(-h, h, (j + 0.5) / m)
            if (j % 2 == 0) or h < 6:
                k.box(trim, (3.4, 0.3, 1.2), (s, 7.0, 0.5), F)
                rail(k, trim, F, s - 1.6, s + 1.6, 7.3, 1.0, 1.0, 0.4)
    k.poly(stone, *[(x, 23.25, z) for x, z in plan])
    # The cut corner carries the door, its iron canopy and a little loggia tower.
    F, h = wall(plan[0], plan[1], c)
    k.box(stone, (8, 6.4, 5), (0, 23, -2.4), F)
    for s in (-2.4, 0, 2.4):
        G = lambda a, y, d=0.0, s=s: F(s + a, y, d)  # noqa: E731
        arch_glass(k, pane, G, 0.8, 24, 26.6, 0.14)
        archivolt(k, trim, G, 0.8, 24, 26.6, 0.3, 0.4)
    k.box(trim, (9, 0.7, 6), (0, 29.2, -2.4), F)
    hipped(k, tone("pp_tile", 0x9A5A42), (15.6, 22.4, -36.4, -28.4), 29.8, 32.2)
    k.box(iron, (9, 0.35, 4.4), (0, 5.8, 2.2), F)
    k.box(tone("shade", 0x3B2C22), (3.4, 5.2, 0.2), (0, 0, 0.12), F)
    mass(k, stone, trim, pane, (-10, 10, -22, 22), [(23, 27, "arch")], 3, 0.5, 0.5, tone("pp_glass", 0x9DB4BA, 0.3), 0.6)
    return k.node("palacio-postal", 5.0, 0.42, 12)


def angel():
    # The Angel of Independence, 1910: a column of 36 m on a stepped round base, and on it a gilded winged Victory.
    k = Kit()
    stone, trim, gold, bronze = tone("ai_stone", 0xC9C0AE), tone("ai_trim", 0xDCD4C3), tone("ai_gold", 0xF2BE3E, 0.3, 0.6), tone("ai_bronze", 0x5C6A55, 0.6, 0.35)
    green = tone("ai_green", 0x5E8A4A)
    k.turned(green, [(24, 0.0), (24, 0.7), (15.8, 1.0)], 48, angle=20)
    k.turned(stone, [(24.6, 0), (24.6, 0.8), (24, 0.8)], 48)
    for i in range(8):
        r = 16 - i * 0.75
        k.turned(stone, [(r, 0.8 + i * 0.3), (r, 1.1 + i * 0.3), (r - 0.76, 1.1 + i * 0.3)], 48, angle=20)
    k.box(stone, (13, 2.0, 13), (0, 3.2, 0))
    k.box(trim, (13.8, 0.4, 13.8), (0, 5.2, 0))
    k.box(stone, (7.6, 6.4, 7.6), (0, 5.6, 0), None, 0.86)
    k.box(trim, (7.8, 0.6, 7.8), (0, 12, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(stone, (2.8, 3.6, 2.8), (sx * 5.4, 3.2, sz * 5.4))
            statue(k, bronze, (sx * 5.4, 6.8, sz * 5.4), 4.2, math.atan2(sz, sx))
    for ax, az in SIDES:
        F = facing(ax * 3.8, az * 3.8, ax, az)
        statue(k, trim, F(0, 5.6, 1.6), 4.4, math.atan2(az, ax))
        k.poly(trim, *disc(F, 1.3, 0.0, 0, 10.6, 16))
    # The lion and the child, in bronze, at the front.
    k.box(bronze, (3.8, 1.7, 1.3), (8.4, 3.4, 0))
    k.ball(bronze, 1.05, (10.4, 5.4, 0))
    for z in (-0.5, 0.5):
        k.pipe(bronze, [(9.9, 4.4, z), (10.2, 3.3, z)], 0.25, 5)
        k.pipe(bronze, [(6.8, 4.4, z), (6.6, 3.3, z)], 0.25, 5)
    # The column, bands and garlands on its shaft.
    k.turned(trim, [(2.6, 12.6), (2.6, 13.4), (2.1, 14), (1.95, 14.4)], 28, angle=25)
    k.turned(stone, [(1.85, 14.4), (1.65, 33.6)], 28)
    for i in range(14):
        t = TAU * i / 14
        k.pipe(trim, [(math.cos(t) * 1.86, 17, math.sin(t) * 1.86), (math.cos(t) * 1.68, 33.2, math.sin(t) * 1.68)], 0.1, 3, caps=False)
    for y in (16.8, 20.2, 27):
        k.turned(trim, [(1.8, y), (2.05, y + 0.2), (2.05, y + 0.7), (1.8, y + 0.9)], 28, angle=25)
    k.turned(trim, [(1.7, 33.4), (2.0, 34), (2.6, 35.4), (3.0, 35.8), (3.0, 36.4), (1.6, 36.6), (1.6, 38), (1.2, 38.2)], 24, angle=25)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.ball(trim, 0.7, (sx * 1.8, 35.2, sz * 1.8), (1, 1, 1), 8, 6)
    # The angel: one foot, a laurel crown held out, a broken chain, the great wings back.
    y = 38.2
    k.ball(gold, 0.55, (0, y + 0.4, 0))
    k.turned(gold, [(0.25, y + 0.6), (0.75, y + 1.4), (0.85, y + 2.4), (0.55, y + 3.8), (0.7, y + 4.6), (0.6, y + 5.2), (0.2, y + 5.5)], 14, angle=60)
    k.ball(gold, 0.42, (0.1, y + 5.95, 0), (1, 1.15, 1))
    k.pipe(gold, [(0, y + 5.0, 0.5), (0.7, y + 5.5, 1.2), (1.7, y + 6.3, 1.4)], 0.17, 6)
    k.pipe(gold, [(1.7 + math.cos(t) * 0.5, y + 6.6 + math.sin(t) * 0.5, 1.4) for t in (TAU * i / 12 for i in range(13))], 0.09, 5)
    k.pipe(gold, [(0, y + 5.0, -0.5), (-0.1, y + 4.0, -1.2), (0.5, y + 3.2, -1.5)], 0.17, 6)
    for e in (-1, 1):
        pts = [(-0.3, y + 5.2, e * 0.4), (-1.0, y + 7.0, e * 1.6), (-1.7, y + 7.4, e * 2.9), (-2.4, y + 5.6, e * 3.4), (-2.2, y + 3.4, e * 2.6), (-1.4, y + 2.6, e * 1.4), (-0.5, y + 3.6, e * 0.5)]
        k.poly(gold, *pts)
        k.poly(gold, *[(x - 0.16, yy, z) for x, yy, z in reversed(pts)])
        for j in range(5):
            a, b = pts[1], pts[2 + min(j, 3)]
            k.pipe(gold, [(mix(a[0], b[0], 0.3) + 0.06, mix(a[1], b[1], 0.3), mix(a[2], b[2], 0.3)), (b[0] + 0.06, b[1], b[2])], 0.07, 3)
    return k.node("angel-independencia", 4.0, 0.5, 14)


def revolucion():
    # The Monument to the Revolution, 1938, 67 m: the iron frame meant for a parliament, clad in black and cream stone, four giant arches under a copper dome.
    k = Kit()
    stone, dark, trim, copper = tone("mr_stone", 0xB8A98F), tone("mr_dark", 0x5A4E45), tone("mr_trim", 0xD2C5AC), tone("mr_copper", 0xB0683F, 0.5, 0.35)
    r = 17.0
    for ax, az in SIDES:
        F = facing(ax * r, az * r, ax, az)
        k.arch(stone, F, -r, r, 0, 41, 0, 9.0, 22, 0, 7.5, 20, (1.6, 0.6), rear=True)
        k.box(dark, (4.6, 9, 0.5), (-r + 3.4, 0, 0.1), F)
        k.box(dark, (4.6, 9, 0.5), (r - 3.4, 0, 0.1), F)
        for e in (-1, 1):
            for q in (9.9, 12.9, 15.9):
                k.box(trim, (0.7, 27, 0.4), (e * q, 9, 0.1), F)
        for e in (-1, 1):
            lo, hi = sorted((e * 9.1, e * 17.8))
            ledge(k, trim, F, lo, hi, 8.6, 0.9, 0.8)
        for y, h, o in ((36, 0.9, 0.9), (40, 1.4, 1.6)):
            ledge(k, trim, F, -r - o, r + o, y, h, o)
        for i in range(17):
            k.box(dark, (1.0, 2.4, 0.3), (mix(-14.6, 14.6, i / 16), 37.2, 0.1), F)
    k.poly(stone, (-r, 41, -r), (r, 41, -r), (r, 41, r), (-r, 41, r))
    k.poly(trim, (-r, 37, -r), (-r, 37, r), (r, 37, r), (r, 37, -r))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 11.6, sz * 11.6
            k.box(stone, (5.6, 6, 5.6), (x, 41, z), None, 0.92)
            for a, b, h in ((0, 0, 7.6), (1.7, 0, 5.8), (0, 1.7, 5.8)):
                k.box(trim, (1.7, h, 1.7), (x + sx * a, 46, z + sz * b), None, 0.75)
                k.ball(trim, 0.7, (x + sx * a, 46.4 + h, z + sz * b), (1, 1.2, 1), 8, 6)
    k.turned(stone, [(13.6, 41), (13.6, 48), (14.4, 48.4), (14.4, 49.4), (13.4, 49.6), (13.4, 52)], 8, turn=TAU / 16, angle=20)
    for i in range(24):
        t = TAU * i / 24
        k.box(dark, (0.8, 4.4, 0.2), (0, 42.6, 0), facing(math.cos(t) * 13.1, math.sin(t) * 13.1, math.cos(t), math.sin(t)))
    cupola(k, copper, (0, 0), 13.4, 51.6, 11, 24, tone("mr_rib", 0x8E5130, 0.5, 0.35), None, None, 48)
    k.turned(trim, [(4.6, 60.8), (5.4, 61.4), (5.4, 62.2), (4.6, 62.4)], 28, angle=25)
    k.turned(glass(0x4A5A60), [(3.6, 62.2), (3.6, 65)], 20)
    for i in range(10):
        t = TAU * i / 10
        k.pipe(trim, [(math.cos(t) * 3.8, 62.2, math.sin(t) * 3.8), (math.cos(t) * 3.8, 65, math.sin(t) * 3.8)], 0.22, 5)
    k.turned(copper, [(4.4, 65), (4.3, 65.5), (2.4, 66.5), (0.1, 67)], 24, angle=40)
    k.pipe(tone("mr_lift", 0xB8C4C8, 0.4, 0.4), [(0, 1, 0), (0, 41, 0)], 1.4, 10)
    for x in (-24, 24):
        for z in (-24, 24):
            k.turned(stone, [(3, 0), (3, 0.6), (2.6, 0.7)], 16, (x, 0, z))
    return k.node("monumento-revolucion", 8.0, 0.45, 12)


def soumaya():
    # The Soumaya museum, 2011: a twisted anvil 46 m high in 16,000 hexagons of polished aluminium that never touch.
    k = Kit()
    alu, joint = tone("so_alu", 0xCED3D8, 0.22, 0.75), tone("so_joint", 0x6D7479, 0.6, 0.3)
    rings = {
        0: [(-9, -34), (-2, -35), (2, -33), (18, -17), (22, -10), (28, 25), (28, 31), (23, 35), (14, 35), (-9, 31), (-19, 27), (-23, 24), (-25, 20), (-26, 7), (-26, -8), (-23, -19), (-21, -25), (-16, -31)],
        12.5: [(-7, -32), (-2, -33), (1, -31), (16, -16), (19, -10), (25, 23), (24, 27), (20, 31), (14, 31), (-7, 29), (-16, 26), (-19, 23), (-21, 21), (-22, 19), (-23, 6), (-23, -7), (-21, -17), (-19, -23), (-15, -27)],
        20: [(-6, -22), (0, -21), (2, -19), (10, -11), (12, -7), (24, 18), (24, 21), (23, 23), (20, 26), (17, 26), (-5, 27), (-10, 25), (-15, 19), (-20, 0), (-20, -12), (-17, -16), (-11, -21)],
        25.5: [(-11, -19), (-8, -21), (-2, -20), (0, -18), (12, -5), (25, 17), (24, 21), (21, 24), (18, 25), (-2, 27), (-8, 26), (-14, 20), (-21, 2), (-22, -7), (-21, -11), (-19, -14)],
        35: [(-27, -7), (-21, -13), (-12, -19), (-6, -20), (-1, -16), (9, -7), (27, 13), (29, 15), (28, 18), (24, 22), (0, 30), (-3, 31), (-6, 30), (-15, 23), (-19, 17), (-28, 0), (-28, -5)],
        46: [(-31, -4), (-30, -14), (-28, -20), (-25, -25), (-22, -28), (-10, -38), (-6, -40), (-1, -40), (4, -37), (22, -16), (25, -11), (31, 28), (31, 35), (27, 39), (20, 40), (-22, 32), (-26, 30), (-29, 24), (-31, 16)]}
    N = 72

    def reach(pts, t):
        cx, cz = 0.0, 2.0
        dx, dz = math.cos(t), math.sin(t)
        best = 0.0
        for i in range(len(pts)):
            (ax, az), (bx, bz) = pts[i], pts[(i + 1) % len(pts)]
            ex, ez = bx - ax, bz - az
            det = dx * -ez + ex * dz
            if abs(det) < 1e-9:
                continue
            px, pz = ax - cx, az - cz
            s = (px * -ez + ex * pz) / det
            u = (dx * pz - dz * px) / det
            if s > 0 and -1e-6 <= u <= 1 + 1e-6:
                best = max(best, s)
        return best
    rad = {}
    for y, pts in rings.items():
        raw = [reach(pts, TAU * i / N) for i in range(N)]
        for _ in range(3):
            raw = [(raw[i - 1] + 2 * raw[i] + raw[(i + 1) % N]) / 4 for i in range(N)]
        rad[y] = raw
    ys = sorted(rad)

    def at(t, y, out=0.0):
        i = (t / TAU * N) % N
        a, f = int(i) % N, i - int(i)
        val = lambda q: mix(rad[q][a], rad[q][(a + 1) % N], f)  # noqa: E731
        for j in range(len(ys) - 1):
            if y <= ys[j + 1]:
                break
        y0, y1 = ys[j], ys[j + 1]
        u = max(0, min(1, (y - y0) / (y1 - y0)))
        p0, p1, p2, p3 = val(ys[max(0, j - 1)]), val(y0), val(y1), val(ys[min(len(ys) - 1, j + 2)])
        r = p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))) + out
        return math.cos(t) * r, y, 2.0 + math.sin(t) * r
    rows = 26
    k.grid(joint, [[at(TAU * i / N, 46 * j / rows) for i in range(N)] for j in range(rows + 1)], True, 80)
    # The hexagons.
    across, high = 84, 34
    da, dy = TAU / across, 46.0 / high
    for j in range(high):
        for i in range(across):
            t, y = (i + (j % 2) / 2) * da, (j + 0.5) * dy
            if y < 6 and abs(((t + math.pi) % TAU) - math.pi) < 0.16:
                continue
            pts = []
            for q in range(6):
                a = TAU * q / 6 + TAU / 12
                yy = min(45.95, max(0.05, y + math.sin(a) * dy * 0.60))
                pts.append(at(t + math.cos(a) * da * 0.52, yy, 0.16))
            k.poly(alu, *pts)
    top = [at(TAU * i / N, 46) for i in range(N)]
    k.poly(tone("so_roof", 0xDADFE2, 0.6), *[(x, 45.6, z) for x, _, z in top])
    k.box(glass(0x2C3940), (2.0, 5.4, 9), (at(0, 3)[0] - 0.4, 0, 2))
    for i in range(7):
        k.box(tone("so_step", 0xE4E2DD), (0.6, 0.18 * (7 - i), 40), (at(0, 0.1)[0] + 1.5 + i * 0.6, 0, 2))
    return k.node("museo-soumaya", 10.0, 0.6, 12)


def chapultepec():
    # The castle on Grasshopper Hill, 1785 and Maximilian's palace from 1864: a long pale house on a terrace, a tower in its roof garden.
    k = Kit()
    stone, trim, pane, rock = tone("cc_stone", 0xD9CDB6), tone("cc_trim", 0xEDE5D4), glass(0x3A4247), tone("cc_rock", 0x9A8C78)
    red = tone("cc_red", 0xA8604A)
    # The terrace they stand on.
    k.box(rock, (178, 5, 60), (0, -4, 0))
    rail(k, trim, facing(89, 0, 1, 0), -29, 29, 1, 1.1, 0, 1.4)
    for e in (-1, 1):
        rail(k, trim, facing(0, e * 30, 0, e), -88, 88, 1, 1.1, 0, 2.0)
    # The palace, two floors of arcades round a roof garden.
    mass(k, stone, trim, pane, (24, 82, -22, 22), [(1, 7, "arch"), (7, 13, "arch")], 4.6, 0.56, 1.4, trim, 1.6)
    for x, z in ((27, -19), (27, 19), (79, -19), (79, 19)):
        mass(k, stone, trim, pane, (x - 4, x + 4, z - 4, z + 4), [(13, 17.4, "arch")], 4, 0.5, 0.5, None, 1.0)
        hipped(k, red, (x - 4.2, x + 4.2, z - 4.2, z + 4.2), 18.4, 21)
    mass(k, stone, trim, pane, (44, 62, -11, 11), [(13, 18.4, "arch")], 3.6, 0.52, 0.6, trim, 1.0)
    # The Tall Knight, the old watch-tower.
    k.turned(stone, [(5, 13), (4.6, 19), (4.6, 27)], 20, (53, 0, 0))
    for i in range(10):
        t = TAU * i / 10
        F = facing(53 + math.cos(t) * 4.6, math.sin(t) * 4.6, math.cos(t), math.sin(t))
        k.box(pane, (1.1, 3.4, 0.1), (0, 21.5, 0.03), F)
        k.box(trim, (1.7, 0.3, 0.4), (0, 25, 0.05), F)
    k.turned(trim, [(4.6, 26.6), (5.5, 27.2), (5.5, 28), (4.8, 28)], 20, (53, 0, 0), angle=25)
    for i in range(12):
        t = TAU * i / 12
        k.box(trim, (1.4, 1.1, 0.5), (0, 28, 0), facing(53 + math.cos(t) * 5.2, math.sin(t) * 5.2, math.cos(t), math.sin(t)))
    flagpole(k, (53, 28, 0), 16, FLAG, True, 7, 4.2)
    # The military college's long wings to the back.
    mass(k, stone, trim, pane, (-84, 16, 6, 20), [(1, 6.5, "arch"), (6.5, 11.6, "sq")], 4.6, 0.5, 0.7, trim, 1.2)
    mass(k, stone, trim, pane, (-84, 16, -24, -12), [(1, 6.5, "arch"), (6.5, 11.6, "sq")], 4.6, 0.5, 0.7, trim, 1.2)
    mass(k, stone, trim, pane, (-86, -72, -24, 20), [(1, 6.5, "arch"), (6.5, 11.6, "sq")], 4.6, 0.5, 0.7, trim, 1.2)
    leaf = tone("cc_leaf", 0x4F7A3E)
    for i in range(9):
        k.ball(leaf, 2.0, (mix(-64, 8, i / 8), 3.4, -3), (1, 1.2, 1), 8, 6)
        k.box(rock, (0.5, 3, 0.5), (mix(-64, 8, i / 8), 0.6, -3))
    return k.node("castillo-chapultepec", 6.0, 0.45, 10)


def curved(k, frame, pane, pts, y0, y1, bay, floor, deep=0.2, bars=(0.05, 0.22)):
    """A wall of glass on an open run of points."""
    c = middle(pts)
    for a, b in zip(pts, pts[1:]):
        F, h = wall(a, b, c)
        k.panels(frame, lambda u, v, d: F(mix(-h, h, u), mix(y0, y1, v), d), max(1, round(2 * h / bay)), max(1, round((y1 - y0) / floor)), bars, deep, pane)


def torre_mayor():
    # Torre Mayor, 2003, 235 m: a curved sheet of green glass to the avenue against a slab of rose granite.
    k = Kit()
    frame, pane, stone, dark = tone("tm_frame", 0x93A7A2, 0.4, 0.3), mat("am_tm_glass", 0x3F6E68, 0.08, 0.55), tone("tm_stone", 0xB8927E), glass(0x33454C)
    arc = [(-6 + 31 * math.cos(t), 26 * math.sin(t)) for t in (mix(-1.15, 1.15, i / 12) for i in range(13))]
    curved(k, frame, pane, arc, 12, 226, 3.2, 4.1)
    curved(k, frame, pane, [(x * 1.03, z * 1.03) for x, z in arc], 0, 12, 3.6, 12, 0.3, (0.04, 0.05))
    k.poly(frame, *[(x, 226, z) for x, z in arc])
    # A crown of glass that goes on past the roof.
    curved(k, frame, pane, [(x * 0.94, z * 0.86) for x, z in arc[2:-2]], 226, 235, 3.2, 4.5)
    k.box(stone, (16, 233, 50), (-1, 0, 0))
    block(k, stone, dark, oblong(-22, 6, -26.6, 26.6), 0, 215, 4.5, 4.1, (0.2, 0.26), 0.4, stone, 1.2)
    block(k, stone, dark, oblong(-34, -14, -39, 39), 0, 42, 4, 4, (0.2, 0.3), 0.4, stone, 1.0)
    for z in (-30, 30):
        k.box(frame, (10, 0.6, 12), (24, 7, z * 0.7))
    return k.node("torre-mayor", 10.0, 0.55, 8)


def torre_reforma():
    # Torre Reforma, 2016, 246 m: two walls of bare concrete opened like a book, slits cut through them, and across the mouth of the book a leaning sheet of glass held by steel vees.
    k = Kit()
    conc, slot, pane, steel = tone("tr_conc", 0xA9A49B), glass(0x2D3C45), mat("am_tr_glass", 0x5B7D8E, 0.08, 0.5), tone("tr_steel", 0xD9DCDB, 0.4, 0.3)
    A, B, C = (-20, 19), (-20, -19), (36, -19)   # corner of the book at B: walls run B to A and B to C
    top = 246
    def book(p, q, y0, y1, thick, out):
        F, h = wall(p, q, middle([A, B, C]))
        k.box(conc, (2 * h, y1 - y0, thick), (0, y0, -thick / 2), F)
        n = max(1, round(2 * h / 13))
        for f in range(13):
            y = 20 + f * 17
            for i in range(n):
                s = mix(-h, h, (i + 0.5) / n) + (2.6 if f % 2 else -2.6)
                k.box(slot, (0.9, 12.5, 0.3), (s, y, 0.0), F)
        for f in range(1, 58):
            k.box(tone("tr_line", 0x95908A), (2 * h, 0.09, 0.06), (0, f * 4.2, 0.0), F)
    book(B, C, 0, top, 1.6, 1)
    book(A, B, 0, top - 6, 1.6, 1)
    # The glass, folded: it leans out as it climbs and in again at the top.
    rows, floors = [], 58
    def edge(y):
        q = y / 216
        lean = math.sin(min(1, q) * math.pi) * 3.4
        a, c = (A[0] + 0.6, A[1] - 0.4), (C[0] - 0.4, C[1] + 0.8)
        nx, nz = 0.56, 0.83
        cut = max(0, (y - 200) / 46)
        a = (mix(a[0], B[0], cut * 0.55), mix(a[1], B[1], cut * 0.55))
        return a, (c[0], c[1]), lean, nx, nz
    N = 14
    for f in range(floors + 1):
        y = 9 + f * (232 - 9) / floors
        a, c, lean, nx, nz = edge(y)
        rows.append([(mix(a[0], c[0], i / N) + nx * lean * math.sin(math.pi * i / N) ** 0.5, y, mix(a[1], c[1], i / N) + nz * lean * math.sin(math.pi * i / N) ** 0.5) for i in range(N + 1)])
    k.grid(pane, rows, angle=12)
    for f in range(0, floors + 1):
        k.pipe(steel, [(x + 0.08, y, z + 0.1) for x, y, z in rows[f]], 0.14, 3, caps=False)
    for f in range(0, floors - 13, 14):
        lo, hi = rows[f], rows[f + 14]
        for i in (0, 7):
            for a, b in (((lo[i + 3]), hi[i]), (lo[i + 4], hi[min(N, i + 7)])):
                k.pipe(steel, [(a[0] + 0.5, a[1], a[2] + 0.7), (b[0] + 0.5, b[1], b[2] + 0.7)], 0.5, 6)
    k.poly(conc, *[(x, 232, z) for x, _, z in rows[-1]] + [(C[0], 232, C[1]), (B[0], 232, B[1])])
    k.poly(conc, *[(x, 9, z) for x, _, z in rows[0]] + [(C[0], 9, C[1]), (B[0], 9, B[1])])
    block(k, steel, slot, [(-18, 15), (-18, -17), (28, -17)], 0, 9, 4, 9, (0.05, 0.05), 0.2, None, 0)
    # The old mansion kept at its foot.
    stone, trim = tone("tr_house", 0xC9A98E), tone("tr_white", 0xE6DDCB)
    mass(k, stone, trim, slot, (8, 27, 4, 20), [(0, 5, "arch"), (5, 9.6, "arch")], 3.6, 0.5, 0.4, stone, 1.4)
    return k.node("torre-reforma", 10.0, 0.5, 8)


def torre_510():
    # The bank tower at Reforma 510, 2015, 235 m: bare purple-brown steel in vees outside the glass, a screen of slats, and gardens cut in every ninth floor.
    k = Kit()
    steel, pane, slat, leaf = tone("bb_steel", 0x6E5A66, 0.55, 0.25), glass(0x37454E), tone("bb_slat", 0x9A7F86, 0.6, 0.15), tone("bb_leaf", 0x4F7A3E)
    plan = [(22, -24), (22, 21), (-20, 21), (-20, -24)]
    c = (1, -1.5)
    top = 225
    for g in range(6):
        y0 = 14 + g * 35.2
        block(k, slat, pane, scaled(plan, 0.93, c), y0 + 3.6, y0 + 35.2, 2.7, 3.9, (0.1, 0.34), 0.5, slat, 0.0)
        k.poly(slat, *[(x, y0 + 3.6, z) for x, z in reversed(scaled(plan, 0.93, c))])
        for i in range(9):
            t = TAU * i / 9
            k.ball(leaf, 1.3, (c[0] + math.cos(t) * 18, y0 + 1.4, c[1] + math.sin(t) * 19), (1, 1, 1), 7, 5)
        k.box(pane, (30, 3.8, 32), (c[0], y0, c[1]))
    block(k, slat, pane, scaled(plan, 0.9, c), 0, 14, 4, 7, (0.06, 0.1), 0.3, None, 0)
    for i in range(4):
        F, h = wall(plan[i], plan[(i + 1) % 4], c)
        for g in range(6):
            y0, y1 = 14 + g * 35.2, 14 + (g + 1) * 35.2
            for a, b in ((-h, 0), (h, 0)):
                k.pipe(steel, [F(a, y0, 0.4), F(b, (y0 + y1) / 2, 0.4), F(a, y1, 0.4)], 0.62, 5)
            k.box(steel, (2 * h, 1.1, 1.0), (0, y0 - 0.5, 0.3), F)
        for s in (-h, h):
            k.box(steel, (1.7, top + 6, 1.7), (s, 0, 0), F)
    k.box(steel, (45, 1.4, 47), (c[0], top + 0.5, c[1]))
    k.turned(slat, [(14, top + 1.5), (14, top + 7), (13, top + 7.2)], 28, (4, 0, -4))
    k.turned(steel, [(15, top + 8), (15, top + 9)], 28, (4, 0, -4))
    k.poly(steel, *[(4 + math.cos(-TAU * i / 28) * 15, top + 9, -4 + math.sin(-TAU * i / 28) * 15) for i in range(28)])
    blue = mat("am_bb_lit", 0x2B62B8, 0.4, 0, 0x3A7BE0, 1.0)
    for i in (0, 1):
        F, h = wall(plan[i], plan[(i + 1) % 4], c)
        k.box(blue, (12, 0.5, 0.3), (0, top - 7, 1.5), F)
    return k.node("torre-reforma-510", 10.0, 0.5, 8)


def basilica():
    # The new basilica of Guadalupe, 1976: a round tent of green copper hung from one high mast, open to the square, and the leaning old basilica beside it.
    k = Kit()
    copper, seam, conc, pane, gold = tone("bg_copper", 0x6F9A82, 0.7), tone("bg_seam", 0x587F6B, 0.7), tone("bg_conc", 0xC2B8A6), glass(0x3A4348), tone("bg_gold", 0xE3BC5A, 0.4, 0.3)
    ax0 = -10  # the mast stands back from the middle
    N, M = 72, 14
    rows = []
    for j in range(M + 1):
        q = j / M
        row = []
        for i in range(N):
            t = TAU * i / N
            ex, ez = math.cos(t) * 50, math.sin(t) * 50
            r = 1 - q
            flare = 12.6 + (2.6 if math.cos(t) > 0.8 else 0)
            y = flare + (42 - 12.6) * q ** 2.3
            row.append((mix(ax0, ex, r ** 0.92), y, ez * r ** 0.92))
        rows.append(row)
    k.grid(copper, rows, True, 60)
    for i in range(N):
        k.pipe(seam, [(x, y + 0.05, z) for x, y, z in (rows[j][i] for j in range(0, M, 2))], 0.13, 3, caps=False)
    k.grid(conc, [[(x, y + d, z) for x, y, z in rows[0]] for d in (0.1, -1.8)] + [[(x * 0.93, y - 1.8, z * 0.93) for x, y, z in rows[0]]], True, 25)
    k.turned(copper, [(3.2, 36), (2.2, 42), (1.6, 46)], 12, (ax0, 0, 0), angle=40)
    k.pipe(gold, [(ax0, 45, 0), (ax0, 54, 0)], 0.35, 6)
    k.box(gold, (0.5, 0.6, 4.4), (ax0, 50.6, 0))
    # A great M in the mast, for Mary.
    F = facing(ax0 + 2.9, 0, 1, 0)
    k.pipe(gold, [F(-2.4, 40.4, 0.4), F(-2.2, 45, 0.4), F(0, 42, 0.4), F(2.2, 45, 0.4), F(2.4, 40.4, 0.4)], 0.26, 5)
    # Under the eaves: walls, and at the front the open mouth of seven doors with a balcony above.
    k.turned(conc, [(44, 0), (44, 13)], N)
    for i in range(36):
        t = TAU * i / 36
        G = facing(math.cos(t) * 44, math.sin(t) * 44, math.cos(t), math.sin(t))
        if math.cos(t) > 0.62:
            k.box(tone("shade", 0x3B2C22), (6.2, 8.2, 0.3), (0, 0, 0.1), G)
            k.box(pane, (6.4, 3.0, 0.3), (0, 9.4, 0.1), G)
        else:
            k.box(pane, (2.6, 4.2, 0.3), (0, 6.6, 0.1), G)
        k.box(conc, (0.9, 13, 2.4), (3.8, 0, 0.9), G)
    G = facing(45, 0, 1, 0)
    k.box(conc, (30, 1.6, 5), (0, 8.2, 2), G)
    words(k, gold, G, "NO ESTOY YO AQUI QUE SOY TU MADRE", 0, 9.0, 0.86, 4.7, 0.08, 1.0)
    return k.node("basilica-guadalupe", 7.0, 0.5, 10)


def caballito():
    # The Little Horse, 1992: Sebastián's yellow steel horse's head, 28 m, standing where the avenue turns; it hides the vent of a drain.
    k = Kit()
    y_, lit, base = tone("ca_yellow", 0xF2C21C, 0.45), tone("ca_edge", 0xD9A80F, 0.45), tone("ca_base", 0x8D8A84)
    k.turned(base, [(8, 0), (8, 0.8), (7.4, 0.9)], 32)
    # Neck: a tapering square tube leaning back, folded in flat planes; head: a wedge; ears: two tall blades.
    def loft(sections):
        k.grid(y_, sections, True, 10)
        k.poly(y_, *sections[-1])
    sec = lambda x, y, a, b, tilt=0.0: [(x - a, y - tilt * a, -b), (x + a, y + tilt * a, -b), (x + a, y + tilt * a, b), (x - a, y - tilt * a, b)]  # noqa: E731
    loft([sec(0, 0.8, 4.4, 3.4), sec(-0.8, 7, 3.4, 2.8), sec(-1.4, 13, 2.9, 2.4, 0.15), sec(-0.8, 18, 3.4, 2.4, 0.3)])
    head = [(-3.8, 20.6), (1.6, 21.4), (8.2, 14.2), (6.6, 11.6), (1.2, 15.0), (-2.6, 14.4)]
    for e in (-1, 1):
        k.poly(y_, *[(x, y, e * (2.4 if x < 3 else 1.3)) for x, y in (head if e > 0 else head[::-1])])
    for i in range(6):
        (x0, y0), (x1, y1) = head[i], head[(i + 1) % 6]
        w0, w1 = (2.4 if x0 < 3 else 1.3), (2.4 if x1 < 3 else 1.3)
        k.poly(lit, (x0, y0, w0), (x1, y1, w1), (x1, y1, -w1), (x0, y0, -w0))
    for e in (-1, 1):
        k.add(y_, [(-3.6, 20.4, e * 2.3), (-0.4, 20.9, e * 2.3), (-0.4, 20.9, e * 0.8), (-3.6, 20.4, e * 0.8), (-2.8, 28.4, e * 2.6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 10)
    for i in range(5):
        k.box(lit, (1.6, 2.2, 1.1), (-4.0 - (0.4 if i > 2 else 0), 5.6 + i * 3.0, 0))
    return k.node("caballito", 3.0, 0.55, 14)


def diana():
    # Diana the Huntress, 1942: a bronze archer aiming at the stars over a stepped fountain.
    k = Kit()
    stone, water, bronze, foam = tone("di_stone", 0xB9B0A0), mat("am_pool2", 0x4F8FA0, 0.1, 0.2), tone("di_bronze", 0x4E5B49, 0.5, 0.4), tone("di_foam", 0xEAF3F6, 0.5)
    k.turned(stone, [(15, 0), (15, 1.1), (14.3, 1.1), (14.3, 0.7)], 48, angle=20)
    k.turned(water, [(14.3, 0.8), (6.2, 0.8)], 48)
    k.turned(stone, [(6.4, 0.6), (6.4, 2.2), (5.9, 2.2), (5.9, 1.9)], 32, angle=20)
    k.turned(water, [(5.9, 2.0), (2.5, 2.0)], 32)
    k.turned(stone, [(2.8, 1.8), (2.4, 4.0), (1.9, 4.4), (1.9, 5.2), (0.1, 5.3)], 8, angle=20)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(foam, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in ((13.6, 0.9), (12, 3.4), (10.2, 4.2), (8.4, 3.4), (6.9, 1.0))], 0.07, 4, caps=False)
    y = 5.3
    k.pipe(bronze, [(0.3, y, 0.25), (0.1, y + 1.0, 0.2), (0, y + 1.9, 0.12)], [0.12, 0.17, 0.2], 7)
    k.pipe(bronze, [(-0.7, y + 0.25, -0.35), (-0.3, y + 1.1, -0.25), (0, y + 1.9, -0.12)], [0.12, 0.17, 0.2], 7)
    k.pipe(bronze, [(0, y + 1.8, 0), (-0.05, y + 2.4, 0), (-0.2, y + 3.0, 0), (-0.25, y + 3.3, 0)], [0.32, 0.24, 0.32, 0.14], 9)
    k.ball(bronze, 0.24, (-0.25, y + 3.62, 0), (1, 1.2, 1))
    k.pipe(bronze, [(-0.2, y + 3.1, 0.25), (0.4, y + 3.6, 0.2), (1.0, y + 4.2, 0.1)], 0.09, 6)
    k.pipe(bronze, [(-0.2, y + 3.1, -0.25), (-0.9, y + 3.2, -0.3), (-0.4, y + 3.5, -0.1)], 0.09, 6)
    k.pipe(bronze, [(0.0, y + 5.2, 0.1), (0.7, y + 4.8, 0.1), (1.05, y + 4.2, 0.1), (1.2, y + 3.5, 0.1), (1.0, y + 2.8, 0.1)], 0.05, 5)
    return k.node("diana-cazadora", 3.0, 0.55, 14)


def estela():
    # The Pillar of Light, 2012: 104 m of thin quartz panels, two blades side by side.
    k = Kit()
    steel, quartz = tone("el_steel", 0xC9CCCC, 0.4, 0.4), mat("am_el_quartz", 0xE8DCC8, 0.35, 0, 0xFFE9C4, 0.35)
    for e in (-1, 1):
        k.box(steel, (1.6, 104, 0.3), (0, 0, e * 4.6))
        k.box(steel, (1.6, 104, 0.3), (0, 0, e * 0.35))
        for i in range(63):
            for ax in (-1, 1):
                k.box(quartz, (0.12, 1.5, 3.9), (ax * 0.6, 0.8 + i * 1.64, e * 2.48))
    k.box(tone("el_base", 0x9A968E), (20, 0.5, 30), (0, 0, 0))
    return k.node("estela-de-luz", 4.0, 0.6, 8)


def bandera():
    # The flag in the middle of the Zócalo: 14 by 25 m on a pole of 50, filling and folding in the wind.
    k = Kit()
    white, stone = tone("bandera_pole", 0xE4E4DF, 0.45), tone("bandera_base", 0xA9A49A, 0.9)
    for r, y in ((4.4, 0), (3.4, 0.3), (2.4, 0.6)):
        k.turned(stone, [(r, y), (r, y + 0.3), (0, y + 0.3)], 32)
    for y, r in ((0.9, 0.55), (18, 0.45), (35, 0.33)):
        k.pipe(white, [(0, y, 0), (0, min(52, y + 17.2), 0)], r, 10)
    n, w, t, top = 30, 25.0, 14.0, 51.2
    at = lambda i: (0.4 + w * 0.94 * i / n, 1.5 * math.sin(i * 0.62) * min(1, i / 8))
    for i in range(n):
        m = tone("flag_%06x" % FLAG[i * 3 // n], FLAG[i * 3 // n], 0.85)
        (x, z), (X, Z) = at(i), at(i + 1)
        drop = lambda q: 1.6 * (q / n) ** 2
        a, b = top - drop(i), top - drop(i + 1)
        k.poly(m, (x, a - t, z), (X, b - t, Z), (X, b, Z), (x, a, z))
        k.poly(m, (x, a, z - 0.04), (X, b, Z - 0.04), (X, b - t, Z - 0.04), (x, a - t, z - 0.04))
    return k.node("bandera-zocalo", 4.0, 0.6, 8)


BUILD = {"bandera-zocalo": bandera, "bellas-artes": bellas_artes, "torre-latinoamericana": latino, "catedral-mexico": catedral, "palacio-nacional": palacio_nacional, "palacio-postal": palacio_postal, "angel-independencia": angel, "monumento-revolucion": revolucion, "museo-soumaya": soumaya,
         "castillo-chapultepec": chapultepec, "torre-mayor": torre_mayor, "torre-reforma": torre_reforma, "torre-reforma-510": torre_510, "basilica-guadalupe": basilica, "caballito": caballito, "diana-cazadora": diana, "estela-de-luz": estela}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

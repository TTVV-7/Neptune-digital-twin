"""Buenos Aires's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=buenos-aires bl/bin/python scripts/blender/buenos-aires.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, block, cupola, disc, drum, facing, front, glass, hipped, ledge, make, mass, mat, middle, mix, oblong, portico, rail, scaled, statue, tone, wall, words  # noqa: E402
from mexico import arch_glass, archivolt  # noqa: E402

SKY, WHITE_F, SUN = 0x74ACDF, 0xF6F4EE, 0xE8A92C


def argentina(k, at, h=9, w=4.4, t=2.7):
    x, y, z = at
    k.pipe(tone("pole", 0xD5D5D0, 0.4), [(x, y, z), (x, y + h, z)], 0.1, 5)
    for i, c in enumerate((SKY, WHITE_F, SKY)):
        k.box(tone("flag_%06x" % c, c, 0.85), (w, t / 3, 0.05), (x + w / 2, y + h - 0.2 - t * (i + 1) / 3, z))
    k.ball(tone("sun", SUN), t * 0.12, (x + w / 2, y + h - 0.2 - t / 2, z), (1, 1, 0.4), 8, 5)


def lamp_ball(k, at, h=4):
    x, y, z = at
    k.pipe(tone("lamp_iron", 0x3A4038, 0.6, 0.3), [(x, y, z), (x, y + h, z)], 0.1, 5)
    k.ball(mat("am_globe", 0xF7F1DE, 0.4, 0, 0xFFF0CC, 0.6), 0.32, (x, y + h + 0.2, z), (1, 1, 1), 8, 6)


def obelisco():
    # The Obelisk, 1936: 67.5 m of white stone on the crossing of Corrientes and 9 de Julio.
    k = Kit()
    stone, dark, base = tone("ob_stone", 0xECE8DD), tone("ob_dark", 0x33383C), tone("ob_base", 0xCFC8BA)
    k.turned(tone("ob_lawn", 0x5E8A4A), [(15, 0.02), (15, 0.3), (0, 0.35)], 40)
    k.box(base, (13, 0.5, 13), (0, 0.2, 0))
    k.box(base, (10, 0.5, 10), (0, 0.6, 0))
    k.box(stone, (7.4, 1.2, 7.4), (0, 1.0, 0))
    w0, w1 = 3.4, 1.75
    ys = [2.2] + [2.2 + i * 6.8 for i in range(1, 9)] + [63]
    k.grid(stone, [[(sx * mix(w0, w1, (y - 2.2) / 60.8), y, sz * mix(w0, w1, (y - 2.2) / 60.8)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y in ys], True, 10)
    k.grid(stone, [[(sx * w, y, sz * w) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, y in ((w1, 63), (0.2, 67), (0.02, 67.5))], True, 10)
    for ax, az in SIDES:
        F = facing(ax * w1, az * w1, ax, az)
        k.box(dark, (0.8, 1.5, 0.12), (0, 60.6, 0.02), F)
        G = facing(ax * 3.42, az * 3.42, ax, az)
        k.box(dark, (1.3, 2.2, 0.1), (0, 2.2, 0.0), G)
        for i in range(6):
            k.box(tone("ob_words", 0xA39C8C), (3.4 - (i % 3) * 0.5, 0.16, 0.08), (0, 9.4 - i * 0.55, -0.16), G)
        for i in range(14):
            s = mix(-6, 6, i / 13)
            k.box(dark, (0.09, 1.3, 0.09), (s, 0.6, 3.3), G)
        k.box(dark, (12.4, 0.09, 0.09), (0, 1.8, 3.3), G)
    return k.node("obelisco", 4.0, 0.6, 14)


def casa_rosada():
    # The Pink House, 1898: a deep arch between two unlike halves, the balcony Evita spoke from, statues on the roof.
    k = Kit()
    pink, trim, pane, roof = tone("cr_pink", 0xD98F88), tone("cr_trim", 0xF0C9BE), glass(0x3D4146), tone("cr_roof", 0x8C8A86)
    rows = [(0, 6.6, "arch"), (6.6, 13, "arch"), (13, 18.6, "arch")]
    mass(k, pink, trim, pane, (-40, 38, -52, -8), rows, 4.4, 0.46, 0.6, roof, 1.6, (6.6, 18, 0.3))
    mass(k, pink, trim, pane, (-40, 38, 8, 41), rows, 4.4, 0.46, 0.6, roof, 1.6, (6.6, 18, 0.3))
    mass(k, pink, trim, pane, (-40, 33, -8, 8), rows, 5.3, 0.46, 0.6, roof, 1.6)
    mass(k, pink, trim, pane, (-32, 34, 41, 47), rows, 5.4, 0.46, 0.6, roof, 1.4)
    mass(k, pink, trim, pane, (-12, 12, 47, 54), rows + [(18.6, 23, "arch")], 4.4, 0.5, 0.8, roof, 1.6)
    # The end blocks, a floor of loggia and French roofs over them.
    for z0, z1 in ((-54, -38), (28, 43), (-24, -10), (10, 24)):
        mass(k, pink, trim, pane, (28, 40.5, z0, z1), rows, 3.8, 0.5, 0.9, None, 1.6, (6.6, 18, 0.3))
        hipped(k, roof, (28.6, 39.9, z0 + 0.6, z1 - 0.6), 19.6, 24.6, 3.0, tone("cr_flat", 0x9A9792))
        F = facing(40.6, (z0 + z1) / 2, 1, 0)
        k.box(pink, (4.4, 4.6, 1.6), (0, 19.4, -1.2), F)
        k.poly(trim, F(-2.8, 24, -0.3), F(2.8, 24, -0.3), F(0, 26, -0.3))
        arch_glass(k, pane, lambda a, y, d=0.0, F=F: F(a, y, d - 0.36), 1.0, 20, 22)
    # The great arch.
    F = facing(39.6, 0, 1, 0)
    k.arch(pink, F, -9.5, 9.5, 0, 22, 0, 5.4, 11.6, 0, 6.4, 18, (1.2, 0.5), pane)
    for e in (-1, 1):
        for q in (6.5, 8.7):
            k.column(trim, F, e * q, 0.7, 0.6, 18, 0.55, 10)
    k.box(trim, (20, 1.2, 2.4), (0, 18.4, 0.4), F)
    k.poly(trim, F(-9.6, 22, 0.1), F(9.6, 22, 0.1), F(0, 25.6, 0.1))
    k.box(trim, (3.0, 2.4, 1.6), (0, 24.4, -0.4), F)
    statue(k, trim, F(0, 26.6, -0.4), 3.6)
    for e in (-1, 1):
        statue(k, trim, F(e * 8.6, 23, 0), 3.2)
    # The balconies.
    for z in (-17, 17):
        G = facing(40.6, z, 1, 0)
        k.box(trim, (12, 0.5, 2.4), (0, 6.5, 1.1), G)
        rail(k, trim, G, -5.8, 5.8, 7.0, 1.1, 2.0, 0.6)
    for z in (-46, 35.5):
        G = facing(40.6, z, 1, 0)
        k.box(trim, (7, 0.4, 1.6), (0, 6.5, 0.8), G)
        rail(k, trim, G, -3.3, 3.3, 6.9, 1.0, 1.3, 0.6)
    argentina(k, (33, 24, 0), 13, 6, 3.7)
    for z in range(-50, 51, 10):
        lamp_ball(k, (50, 0, z))
    return k.node("casa-rosada", 6.0, 0.45, 10)


def congreso():
    # The Congress, 1906: grey-white stone, a temple front with a four-horse chariot, and an 80 m dome of green copper on a tall drum.
    k = Kit()
    stone, trim, pane, copper = tone("cg_stone", 0xD3CEC2), tone("cg_trim", 0xE4DFD3), glass(0x3A4146), tone("cg_copper", 0x8FBFA8, 0.7)
    bronze = tone("cg_bronze", 0x55685A, 0.6, 0.35)
    rows = [(0, 7, "arch"), (7, 15.5, "arch"), (15.5, 21, "sq")]
    for box in ((-38, 39, -30, 32), (-38, 47, -55, -38), (-38, 47, 33, 53), (-30, 30, -40, 36)):
        mass(k, stone, trim, pane, box, rows, 5, 0.42, 0.7, stone, 2.0, (7, 20.4, 0.42))
    for z0, z1 in ((-55, -39), (35, 52)):
        mass(k, stone, trim, pane, (31, 48, z0, z1), rows + [(21, 25, "sq")], 5, 0.42, 0.7, stone, 1.8, (7, 20.4, 0.42))
        k.box(trim, (8, 2.0, 5), (40, 26.4, (z0 + z1) / 2))
        for q in (-1.4, 1.4):
            statue(k, bronze, (40, 28.4, (z0 + z1) / 2 + q), 4.4, 0, True)
    # The chamber's curved back.
    k.turned(stone, [(17.5, 0), (17.5, 22), (18.4, 22.5), (18.4, 23.4), (16, 23.6)], 32, (-33, 0, -3), angle=25)
    k.turned(tone("roof", 0x9C978E), [(16.4, 23.4), (9, 27), (0.1, 28)], 32, (-33, 0, -3), angle=40)
    # The portico: six columns up a carriage ramp, a pediment, the chariot.
    z = -3.5
    F = facing(39.4, z, 1, 0)
    portico(k, stone, F, 12.4, 7.4, 6.0, 18.4, 6, 0.95, 2.0, 12, 5.0, trim)
    for s in (-7.4, -2.5, 2.5, 7.4):
        k.box(pane, (2.4, 8, 0.1), (s, 6.6, 0.08), F)
    for e in (-1, 1):
        k.add(trim, [F(e * 12.4, 0, 7), F(e * 26, 0, 7), F(e * 12.4, 5, 7), F(e * 12.4, 0, 1), F(e * 26, 0, 1), F(e * 12.4, 5, 1)], [(0, 1, 2), (3, 4, 5), (1, 4, 5, 2)], 10)
    mass(k, stone, trim, pane, (24, 40, z - 11, z + 11), [(21, 28.5, "sq")], 5, 0.36, 0.6, stone, 1.4)
    k.box(trim, (9, 3.4, 7), (35, 29, z))
    k.box(bronze, (3.2, 1.8, 2.4), (33.6, 32.4, z))
    statue(k, bronze, (33.2, 33.4, z), 4.0, 0, True)
    for i in range(4):
        zz = z - 3 + i * 2
        k.pipe(bronze, [(35.0, 34.0, zz), (37.2, 34.3, zz), (38.0, 35.6, zz), (38.6, 35.4, zz)], [0.5, 0.55, 0.32, 0.2], 7)
        for x in (35.2, 37.1):
            k.pipe(bronze, [(x, 34, zz), (x + 0.3, 32.4, zz)], 0.14, 4)
    # The dome.
    x, z = 11, -5
    k.box(stone, (25, 12, 25), (x, 21, z))
    k.band(trim, oblong(x - 12.5, x + 12.5, z - 12.5, z + 12.5), [(0, 32), (1.0, 32.6), (1.0, 33.6), (0, 34)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(stone, (4, 5, 4), (x + sx * 10, 34, z + sz * 10))
            cupola(k, copper, (x + sx * 10, z + sz * 10), 2.1, 39, 2.4, 0, None, 1.6, copper, 12)
    k.turned(stone, [(11.4, 34), (11.4, 36.4)], 40, (x, 0, z))
    for i in range(16):
        t = TAU * i / 16
        for d in (-0.06, 0.06):
            G = facing(x + math.cos(t + d) * 10.6, z + math.sin(t + d) * 10.6, math.cos(t), math.sin(t))
            k.column(trim, G, 0, 0, 36.4, 46.4, 0.5, 8)
    drum(k, stone, trim, pane, (x, z), 9.0, 36.4, 47, 16, False)
    k.turned(trim, [(9, 46.4), (11.4, 46.8), (11.4, 48), (9.8, 48.2), (9.8, 49.4)], 40, (x, 0, z), angle=25)
    drum(k, stone, trim, pane, (x, z), 9.2, 49, 53, 16, True)
    k.turned(trim, [(9.2, 53), (10.0, 53.4), (10, 54.2), (9, 54.4)], 40, (x, 0, z), angle=25)
    cupola(k, copper, (x, z), 9.0, 54, 13.5, 16, tone("cg_rib", 0x6E9C86, 0.7), None, None, 40, 1.0, 0.44)
    k.turned(copper, [(2.9, 66.6), (2.9, 67.6)], 16, (x, 0, z))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(copper, [(x + math.cos(t) * 2.4, 67.4, z + math.sin(t) * 2.4), (x + math.cos(t) * 2.4, 71.6, z + math.sin(t) * 2.4)], 0.3, 5)
    k.turned(copper, [(2.9, 71.4), (2.9, 72), (2.2, 74), (0.7, 75.6), (0.4, 78), (0.05, 80)], 16, (x, 0, z), angle=40)
    argentina(k, (44, 26, 24), 9)
    return k.node("congreso", 7.0, 0.45, 10)


def teatro_colon():
    # The Colón opera house, 1908: cream and ochre in three tiers, a porch for carriages, a pitched roof over the horseshoe hall.
    k = Kit()
    stone, trim, pane, roof = tone("tc_stone", 0xD9BE94), tone("tc_trim", 0xEDDDBF), glass(0x3A3E42), tone("tc_roof", 0x7F8A88)
    rows = [(0, 7, "arch"), (7, 14, "arch"), (14, 18.6, "sq")]
    mass(k, stone, trim, pane, (-56, 18, -28, 28), rows, 4.8, 0.44, 0.7, trim, 1.6, (0.4, 18, 0.42))
    mass(k, stone, trim, pane, (18, 50, -22, 24), rows, 4.8, 0.46, 0.8, trim, 1.6, (0.4, 18, 0.45))
    mass(k, stone, trim, pane, (-50, 15, -23, 18), [(18.6, 23, "sq"), (23, 28, "arch")], 4.8, 0.4, 0.5, None, 1.4)
    # The roof, its gable to the street.
    k.add(roof, [(-51, 28.6, -23.6), (16, 28.6, -23.6), (16, 37, -2.5), (-51, 37, -2.5), (-51, 28.6, 18.6), (16, 28.6, 18.6)], [(0, 1, 2, 3), (3, 2, 5, 4)], 10)
    for x in (-50.4, 15.4):
        k.poly(stone, (x, 28.4, -23), (x, 28.4, 18), (x, 36.8, -2.5))
    F = facing(16, -2.5, 1, 0)
    k.pipe(trim, [F(-21, 28.4, 0.2), F(0, 37.2, 0.2), F(21, 28.4, 0.2)], 0.5, 4)
    arch_glass(k, pane, F, 4, 29.4, 30.6, 0.12)
    hipped(k, roof, (20, 48, -20, 22), 20.2, 24.6, 10)
    # The porch.
    F = facing(50, 0.5, 1, 0)
    for s in (-5.8, -2.0, 2.0, 5.8):
        k.column(trim, F, s, 7.2, 0.3, 6.4, 0.5, 10)
    k.box(stone, (14.4, 1.4, 8.4), (0, 6.4, 4.2), F)
    rail(k, trim, F, -7, 7, 7.8, 1.0, 8.0, 0.6)
    for i, s in enumerate((-9.5, -5, 0, 5, 9.5)):
        k.poly(trim, F(s - 1.9, 13.4, 0.4), F(s + 1.9, 13.4, 0.4), F(s, 14.6, 0.4))
    for e in (-1, 1):
        k.box(trim, (3.4, 1.6, 2), (e * 18, 20.2, -1.2), F)
        statue(k, trim, F(e * 18, 21.8, -1.2), 3.4)
    # Iron canopies down the sides.
    iron = tone("tc_iron", 0x3E4A44, 0.6, 0.3)
    for e in (-1, 1):
        G = facing(-10, e * 28.4, 0, e)
        k.box(iron, (20, 0.3, 3.4), (0, 5.4, 1.6), G)
    return k.node("teatro-colon", 6.0, 0.45, 10)


def barolo():
    # Palacio Barolo, 1923, 100 m, built after Dante: grey stone swelling out in bays, a tower that thins like a lighthouse and carries a lamp.
    k = Kit()
    stone, trim, pane = tone("bl_stone", 0xB9AC98), tone("bl_trim", 0xCDC2AF), glass(0x35393C)
    rows = [(0, 9, "arch")]
    mass(k, stone, trim, pane, (-29, 29, -21, 21), rows, 6, 0.6, 1.2, None, 0)
    mass(k, stone, trim, pane, (-29, 29, -21, 21), [(9 + i * 3.7, 12.7 + i * 3.7, "sq") for i in range(11)], 4.2, 0.36, 0.5, stone, 1.6)
    for ax in (-1, 1):
        F = facing(ax * 29, 0, ax, 0)
        # Swelling bays up the front, a small turret on each, balconies like wasps' nests.
        for s in (-15, -5.6, 5.6, 15):
            pts = [F(s + math.cos(a) * 3.0, 0, 0 + math.sin(a) * 2.0) for a in (math.pi * i / 8 for i in range(9))]
            k.grid(stone, [[(x, y, z) for x, _, z in pts] for y in (11, 44)], angle=60)
            for f in range(9):
                y = 12 + f * 3.7
                k.grid(trim, [[F(s + math.cos(math.pi * i / 8) * (3.0 + o), yy, math.sin(math.pi * i / 8) * (2.0 + o)) for i in range(9)] for o, yy in ((0, y - 0.5), (0.45, y - 0.3), (0.45, y), (0, y + 0.1))], angle=25)
                for a in (0.9, 1.57, 2.24):
                    G = lambda u, v, d=0.0, a=a, s=s, y=y: F(s + math.cos(a) * (3.05 + d) - math.sin(a) * u, y + v, math.sin(a) * (2.05 + d) + math.cos(a) * u)  # noqa: E731
                    k.poly(pane, G(-0.5, 0.5), G(0.5, 0.5), G(0.5, 2.5), G(-0.5, 2.5))
            x, _, z = F(s, 0, 0.2)
            k.turned(stone, [(3.0, 44), (3.0, 49), (3.4, 49.4), (3.4, 50), (2.8, 50.2)], 14, (x, 0, z), angle=30)
            cupola(k, trim, (x, z), 2.8, 50, 3.4, 0, None, 2.2, trim, 14)
            k.turned(trim, [(0.6, 9.4), (2.4, 11), (3.1, 11.4)], 12, (x, 0, z))
    # The tower.
    t0 = (12.0, 0.0)
    x, z = t0
    for y0, y1, r in ((49, 62, 7.4), (62, 74, 6.4), (74, 82, 5.2)):
        k.turned(stone, [(r, y0), (r * 0.95, y1 - 1), (r * 1.1, y1 - 0.5), (r * 1.1, y1), (r * 0.8, y1 + 0.1)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        n = max(2, round((y1 - y0) / 3.9))
        for i in range(8):
            t = TAU * (i + 0.5) / 8 + TAU / 16
            G = facing(x + math.cos(t) * r * 0.915, z + math.sin(t) * r * 0.915, math.cos(t), math.sin(t))
            for f in range(n):
                y = y0 + 1 + f * (y1 - y0 - 1) / n
                k.box(pane, (r * 0.32, 2.2, 0.14), (0, y, 0.06), G)
                k.box(trim, (r * 0.44, 0.3, 0.5), (0, y - 0.3, 0.1), G)
            tt = t - TAU / 16
            k.turned(trim, [(0.7, y1 - 3), (0.7, y1 + 1.4), (0.05, y1 + 3)], 7, (x + math.cos(tt) * r * 1.02, 0, z + math.sin(tt) * r * 1.02))
    cupola(k, stone, (x, z), 4.4, 82, 5.4, 8, trim, None, None, 24)
    k.turned(trim, [(2.5, 86.6), (2.5, 87.6)], 16, (x, 0, z))
    k.turned(mat("am_bl_lamp", 0xF4F0D8, 0.2, 0, 0xFFF3C0, 1.0), [(1.9, 87.6), (1.9, 90.6)], 14, (x, 0, z))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(trim, [(x + math.cos(t) * 2, 87.6, z + math.sin(t) * 2), (x + math.cos(t) * 2, 90.8, z + math.sin(t) * 2)], 0.14, 4)
    k.turned(trim, [(2.5, 90.6), (2.4, 91), (1.4, 92.6), (0.2, 93.4)], 16, (x, 0, z), angle=40)
    k.pipe(trim, [(x, 93, z), (x, 100, z)], 0.1, 4)
    return k.node("palacio-barolo", 5.0, 0.42, 12)


def kavanagh():
    # The Kavanagh building, 1936, 120 m: plain grey concrete stepped like a ship's prow, all in upright lines.
    k = Kit()
    conc, pane, lip = tone("kv_conc", 0xCBC6BA), glass(0x3C474D), tone("kv_lip", 0xDAD6CB)
    base = [(8, 32), (9, 11), (0, 10), (-12, 27), (-22, 19), (11, -29), (16, -32), (19, -32), (22, -29), (22, 32)]
    c = (13, -4)
    for q, y0, y1 in ((1.0, 0, 46), (0.86, 46, 62), (0.72, 62, 76), (0.58, 76, 88), (0.46, 88, 98)):
        block(k, conc, pane, scaled(base, q, c), y0, y1, 3.1, 3.1, (0.3, 0.26), 0.35, lip, 0.9, None)
    # The stem: a slim tower over the prow climbing straight past the steps.
    stem = [(8, -6), (12.5, -27), (16, -29.5), (19, -29.5), (21, -27), (21, 8), (9, 8)]
    block(k, conc, pane, stem, 46, 104, 3.0, 3.1, (0.3, 0.26), 0.35, lip, 0.9)
    block(k, conc, pane, scaled(stem, 0.76, (15, -11)), 104, 112, 3.0, 4, (0.3, 0.3), 0.35, lip, 0.8)
    block(k, conc, pane, scaled(stem, 0.5, (15, -11)), 112, 118, 3.0, 5, (0.34, 0.3), 0.3, lip, 0.8)
    k.pipe(tone("pole", 0xD5D5D0, 0.4), [(15, 118, -11), (15, 128, -11)], 0.15, 5)
    for (x, z) in ((11.6, -29.2), (22.2, -29.2)):
        k.box(lip, (1.0, 46, 1.0), (x, 0, z))
    k.box(tone("kv_door", 0x2C2F31), (7, 4.4, 2), (17.4, 0, -31.6))
    return k.node("kavanagh", 7.0, 0.5, 8)


def cabildo():
    # The colonial town hall, 1725: whitewash, two floors of arches, red tiles, a clock tower with a tiled cap.
    k = Kit()
    white, trim, pane, tile, green = tone("cb_white", 0xF1EDE3), tone("cb_trim", 0xFAF7F0), glass(0x33383A), tone("cb_tile", 0xB5613F), tone("cb_green", 0x3F5A46)
    dark = tone("shade", 0x3B2C22)
    mass(k, white, trim, pane, (-9, 5, -18, 18), [(0, 6, "sq"), (6, 12, "sq")], 4.4, 0.34, 0.4, white, 0, None, (1, 2, 3))
    F = facing(9.2, 0, 1, 0)
    for f, y in enumerate((0, 6)):
        for i in range(11):
            a = mix(-18, 18, i / 11)
            w = 36 / 11
            k.arch(white, F, a, a + w, y, y + 6, a + w / 2, 1.18, y + 3.6, y + 0.02, 0.9, 8, (0.2, 0.1))
        ledge(k, trim, F, -18.2, 18.2, y + 5.7, 0.35, 0.35)
        k.poly(white, F(-18, y, -4.2), F(18, y, -4.2), F(18, y + 6, -4.2), F(-18, y + 6, -4.2))
        for i in range(0, 11):
            s = mix(-18, 18, (i + 0.5) / 11)
            k.box(green if i % 2 else pane, (1.4, 3.2, 0.1), (s, y + 0.1, -4.12), F)
        k.poly(trim, F(-18, y + 5.95, -4.2), F(18, y + 5.95, -4.2), F(18, y + 5.95, 0), F(-18, y + 5.95, 0))
    for i in range(11):
        s = mix(-18, 18, (i + 0.5) / 11)
        rail(k, green, F, s - 1.1, s + 1.1, 6.1, 1.0, -0.3, 0.3)
    k.poly(tone("cb_floor", 0xC9B9A2), F(-18, 6.03, -4.2), F(-18, 6.03, 0), F(18, 6.03, 0), F(18, 6.03, -4.2))
    for e in (-1, 1):
        k.poly(white, (9.2, 0, e * 18), (4, 0, e * 18), (4, 12, e * 18), (9.2, 12, e * 18))
    for x0, x1, y0, y1 in ((10.2, 0, 12.1, 16), (-10, 0, 12.1, 16)):
        k.poly(tile, (x0, y0, -18.8), (x0, y0, 18.8), (x1, y1, 18.8), (x1, y1, -18.8))
    for i in range(50):
        z = mix(-18.6, 18.6, i / 49)
        k.pipe(tile, [(10.25, 12.15, z), (0.1, 16.1, z)], 0.13, 4)
    for e in (-1, 1):
        k.poly(white, (-10, 12, e * 18), (10, 12, e * 18), (0, 16, e * 18))
    # The tower.
    x, w = 6.2, 3.6
    for ax, az in SIDES:
        G = facing(x + ax * w, az * w, ax, az)
        k.poly(white, G(-w, 0), G(w, 0), G(w, 20), G(-w, 20))
        ledge(k, trim, G, -w - 0.3, w + 0.3, 14.8, 0.5, 0.5)
        ledge(k, trim, G, -w - 0.4, w + 0.4, 19.6, 0.6, 0.6)
        k.poly(mat("am_dial", 0xF4EFDC, 0.5, 0, 0xF4EFDC, 0.3), *disc(G, 1.25, 0.12, 0, 17.4, 20))
        k.pipe(dark, [G(0, 17.4, 0.2), G(0, 18.4, 0.2)], 0.06, 4)
        k.pipe(dark, [G(0, 17.4, 0.2), G(0.6, 17.2, 0.2)], 0.08, 4)
        H = facing(x + ax * 2.8, az * 2.8, ax, az)
        k.arch(white, H, -2.8, 2.8, 20, 26, 0, 1.1, 23.6, 21, 0.8, 8, (0.25, 0.15), dark)
        ledge(k, trim, H, -3.1, 3.1, 25.6, 0.6, 0.5)
        for q in (-3.4, 3.4):
            k.turned(trim, [(0.35, 20.1), (0.5, 20.8), (0.05, 22.4)], 7, G(q, 0, -0.2))
    k.turned(white, [(2.6, 26), (2.6, 27.4)], 8, (x, 0, 0), turn=TAU / 16)
    cupola(k, tone("cb_dome", 0x5C7FA0, 0.5), (x, 0), 2.7, 27.4, 2.8, 8, trim, 2.4, trim, 16)
    argentina(k, (x, 12, 6.4), 8, 3, 1.9)
    # The gate under the tower and the lamps either side.
    k.box(dark, (2.4, 4.6, 0.2), (0, 0, 0.55), facing(9.3, 0, 1, 0))
    for z in (-3, 3):
        lamp_ball(k, (13, 0, z), 3.4)
    return k.node("cabildo", 3.6, 0.42, 14)


def catedral_ba():
    # The cathedral on Plaza de Mayo: no towers at all, but a Greek temple front of twelve columns, and a tiled dome well back.
    k = Kit()
    stone, trim, pane, tile, roof = tone("ct_stone", 0xDDD3BF), tone("ct_trim", 0xEBE3D2), glass(0x34383B), tone("ct_tile", 0x7C96A0, 0.5), tone("ct_roof", 0xA9907C)
    z = 3
    mass(k, stone, trim, pane, (-46, 38, z - 22, z + 22), [(0, 11, "sq")], 7, 0.24, 0.5, roof, 1.2)
    mass(k, stone, trim, pane, (-46, 30, z - 8.5, z + 8.5), [(11, 19, "arch")], 8, 0.3, 0.5, None, 0.8)
    mass(k, stone, trim, pane, (-20, -4, z - 21, z + 21), [(11, 19, "sq")], 8, 0.3, 0.5, None, 0.8)
    for a in ((-46, 30, z - 9, z + 9),):
        k.add(roof, [(a[0], 19.4, a[2]), (a[1], 19.4, a[2]), (a[1], 24.7, z), (a[0], 24.7, z), (a[0], 19.4, a[3]), (a[1], 19.4, a[3])], [(0, 1, 2, 3), (3, 2, 5, 4)], 10)
        for x in a[:2]:
            k.poly(stone, (x, 19.3, a[2]), (x, 19.3, a[3]), (x, 24.6, z))
    F = facing(38.4, z, 1, 0)
    k.poly(tone("shade2", 0x8C8270), F(-22, 0, 0.1), F(22, 0, 0.1), F(22, 14, 0.1), F(-22, 14, 0.1))
    portico(k, stone, F, 22.6, 7.8, 1.2, 13.6, 12, 0.8, 2.6, 5, 7.0, trim)
    door = tone("ct_door", 0x5B3E2A)
    for s, w in ((-13, 1.6), (0, 2.3), (13, 1.6)):
        k.box(door, (2 * w, 7.4 if s else 9, 0.2), (s, 1.2, 0.2), F)
        k.box(trim, (2 * w + 1.6, 0.8, 0.8), (s, 8.8 if s else 10.4, 0.4), F)
    # Joseph and his brothers carved in the pediment.
    for i in range(17):
        s = mix(-13, 13, i / 16)
        statue(k, trim, F(s, 18.1, 8.2), max(1.4, 5.4 * (1 - abs(s) / 21) - 0.9))
    k.box(trim, (0.3, 2.6, 0.3), (0, 24.6, 7.4), F)
    k.box(trim, (1.5, 0.3, 0.3), (0, 26, 7.4), F)
    x, zz = -12, z
    k.box(stone, (18, 6, 18), (x, 19, zz))
    drum(k, stone, trim, pane, (x, zz), 7.6, 25, 31.6, 12)
    cupola(k, tile, (x, zz), 7.7, 32.2, 8, 12, trim, 5, trim, 32)
    return k.node("catedral-buenos-aires", 6.0, 0.45, 10)


def aguas():
    # The palace of running waters, 1894: a water tank dressed in 300,000 glazed bricks and tiles from England, under steep slate roofs.
    k = Kit()
    brick, cream, teal, pane, slate = tone("aa_brick", 0xB5653F, 0.6), tone("aa_cream", 0xE7D3A4, 0.5), tone("aa_teal", 0x4F8F86, 0.45), glass(0x34424A), tone("aa_slate", 0x59676F, 0.7)
    rows = [(0, 7, "arch"), (7, 13, "sq"), (13, 19.5, "arch")]
    mass(k, brick, cream, pane, (-47, 47, -47, 47), rows, 5.0, 0.42, 0.6, None, 2.0, (0.4, 19, 0.5))
    k.poly(slate, (-30, 20, -30), (30, 20, -30), (30, 20, 30), (-30, 20, 30))
    for i, (ax, az) in enumerate(SIDES):
        F = facing(ax * 47, az * 47, ax, az)
        # A strip of mansard round the edge with dormers.
        k.poly(slate, F(-47, 20.4, 0), F(47, 20.4, 0), F(43, 26.6, -4), F(-43, 26.6, -4))
        k.poly(slate, F(-43, 26.6, -4), F(43, 26.6, -4), F(38, 26.6, -11), F(-38, 26.6, -11))
        ledge(k, cream, F, -43, 43, 26.4, 0.5, -3.6)
        for j in range(19):
            s = mix(-45, 45, j / 18)
            k.box(teal, (1.4, 1.6, 0.3), (s, 11.2, 0.3), F)
            k.ball(teal, 0.6, F(s, 18.6, 0.6), (1, 1, 1), 7, 5)
        for s in (-30, -20, -11, 11, 20, 30):
            k.box(brick, (3, 4.4, 2.4), (s, 20.4, -1.4), F)
            k.poly(pane, F(s - 0.9, 21, -0.15), F(s + 0.9, 21, -0.15), F(s + 0.9, 23.6, -0.15), F(s - 0.9, 23.6, -0.15))
            k.poly(cream, F(s - 2, 24.6, -0.1), F(s + 2, 24.6, -0.1), F(s, 27, -0.1))
            k.add(slate, [F(s - 2, 24.6, -0.1), F(s, 27, -0.1), F(s + 2, 24.6, -0.1), F(s - 2, 24.6, -4), F(s, 27, -4), F(s + 2, 24.6, -4)], [(0, 1, 4, 3), (1, 2, 5, 4)], 10)
        # The middle pavilion.
        k.box(brick, (17, 25, 5), (0, 0, -0.8), F)
        front(k, brick, cream, pane, lambda a, y, d=0.0, F=F: F(a, y, d + 1.95), -8.5, 8.5, rows + [(19.5, 25, "arch")], 5.6, 0.5, 0.05, (0.4, 24, 0.5))
        k.box(cream, (18.4, 1, 6.4), (0, 25, -0.6), F)
        a = F(-8.6, 26, 2), F(8.6, 26, 2), F(8.6, 26, -10), F(-8.6, 26, -10)
        b = F(-3.6, 38, -2.4), F(3.6, 38, -2.4), F(3.6, 38, -5.6), F(-3.6, 38, -5.6)
        k.grid(slate, [list(a), list(b)], True, 10)
        k.poly(slate, *b)
        rail(k, teal, F, -3.6, 3.6, 38, 1.2, -2.6, 0.7)
        k.box(cream, (5, 5.6, 1.4), (0, 26, 1.2), F)
        k.poly(cream, F(-3.4, 31.6, 1.9), F(3.4, 31.6, 1.9), F(0, 34.6, 1.9))
        k.poly(teal, *disc(F, 1.3, 1.96, 0, 29, 16))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 43, sz * 43
            mass(k, brick, cream, pane, (x - 6, x + 6, z - 6, z + 6), rows + [(19.5, 25.5, "arch")], 4, 0.46, 0.6, None, 1.4, (0.4, 25, 0.45))
            hipped(k, slate, (x - 6.3, x + 6.3, z - 6.3, z + 6.3), 26, 37, 4.6)
            rail(k, teal, facing(x + 1.6, z, 1, 0), -1.6, 1.6, 37, 1.2, 0, 0.7)
            k.pipe(teal, [(x, 37, z), (x, 43, z)], 0.14, 5)
    argentina(k, (47, 34, 0), 10)
    return k.node("aguas-corrientes", 7.0, 0.42, 8)


def derecho():
    # The law faculty, 1949: a bare grey temple, fourteen great Doric columns at the head of a wide stair.
    k = Kit()
    stone, trim, pane, bronze = tone("fd_stone", 0xC4BEB1), tone("fd_trim", 0xD3CEC2), glass(0x32393D), tone("fd_bronze", 0x4B4238, 0.6, 0.3)
    mass(k, stone, trim, pane, (-46, 36, -54, 54), [(0, 6, "sq"), (6, 20, "sq")], 6, 0.3, 0.6, trim, 2.4)
    mass(k, stone, trim, pane, (-42, 26, -64, 64), [(0, 6, "sq"), (6, 16, "sq")], 6, 0.3, 0.6, trim, 1.6)
    F = facing(36.4, -3, 1, 0)
    k.poly(tone("fd_shade", 0x8F897D), F(-45, 4, 0.05), F(45, 4, 0.05), F(45, 20, 0.05), F(-45, 20, 0.05))
    k.box(stone, (92, 4, 13), (0, 0, 6.5), F)
    for i in range(14):
        k.column(stone, F, mix(-41, 41, i / 13), 10.4, 4, 20, 1.35, 16)
        if i < 13:
            s = mix(-41, 41, (i + 0.5) / 13)
            k.box(pane, (3.0, 11.4, 0.12), (s, 5, 0.1), F)
            k.box(bronze, (3.4, 0.4, 0.2), (s, 9.4, 0.1), F)
    k.box(stone, (92, 4.4, 12.6), (0, 20, 6.3), F)
    k.box(trim, (93.6, 0.8, 13.6), (0, 24.4, 6.4), F)
    words(k, bronze, F, "FACULTAD DE DERECHO Y CIENCIAS SOCIALES", 0, 21.4, 1.7, 12.7, 0.12, 1.0)
    for i in range(20):
        k.box(trim, (74, 0.2 * (20 - i), 0.55), (0, 0, 13.2 + i * 0.55), F)
    for e in (-1, 1):
        k.box(stone, (6, 4.4, 11.6), (e * 40, 0, 18.4), F)
    return k.node("facultad-derecho", 8.0, 0.45, 8)


def bombonera():
    # Boca Juniors' ground, 1940: the chocolate box, three steep curved stands and one flat, all in blue and gold.
    k = Kit()
    blue, gold, conc, pane = tone("bo_blue", 0x1B4B9B, 0.7), tone("bo_gold", 0xF3BC1C, 0.7), tone("bo_conc", 0xB6B1A6), glass(0x33485A)
    grass, line = tone("bo_grass", 0x4F8F3C), tone("bo_line", 0xF2F2EC)
    out = [(57, -92), (29, -94), (11, -94), (-5, -93), (-24, -90), (-39, -84), (-46, -76), (-51, -62), (-56, -35), (-57, 11), (-56, 36), (-53, 56), (-49, 69), (-43, 79), (-34, 86), (-22, 90), (-9, 92), (28, 94), (57, 94)]
    inn = [(52, -57), (29, -57), (16, -57), (4, -57), (-8, -57), (-17, -56), (-22, -54), (-26, -48), (-28, -28), (-28, 4), (-28, 28), (-26, 46), (-23, 52), (-18, 55), (-10, 57), (0, 57), (8, 57), (26, 57), (52, 57)]
    at = lambda q: [(mix(a[0], b[0], q), mix(a[1], b[1], q)) for a, b in zip(inn, out)]  # noqa: E731
    k.box(grass, (82, 0.3, 114), (13, 0, 0))
    for z in (-52, 52):
        k.box(line, (62, 0.04, 0.25), (12, 0.3, z))
    for x in (-19, 43):
        k.box(line, (0.25, 0.04, 104), (x, 0.3, 0))
    k.box(line, (62, 0.04, 0.25), (12, 0.3, 0))
    # Three tiers, one over the next, each painted in bands.
    for q0, q1, y0, y1 in ((0.02, 0.42, 1.6, 9), (0.36, 0.72, 11.5, 20), (0.62, 0.98, 22.5, 33)):
        n = 9
        rows = []
        for i in range(n + 1):
            q, y = mix(q0, q1, i / n), mix(y0, y1, i / n)
            rows.append([(x, y, z) for x, z in at(q)])
            if i < n:
                rows.append([(x, mix(y0, y1, (i + 1) / n), z) for x, z in at(q)])
        for i in range(0, len(rows) - 1):
            k.grid(gold if (i // 6) % 2 else blue, [rows[i], rows[i + 1]], angle=20)
        k.grid(blue, [[(x, y0, z) for x, z in at(q0)], [(x, y0 - 2.0, z) for x, z in at(q0)], [(x, y1 - 2.2, z) for x, z in at(q1)]], angle=20)
    # The outside: gold wall, blue bands, ribs.
    c = (0, 0)
    for i in range(len(out) - 1):
        F, h = wall(out[i], out[i + 1], c)
        for y0, y1, m in ((0, 7, blue), (7, 13, gold), (13, 15, blue), (15, 24, gold), (24, 26.5, blue), (26.5, 34, gold)):
            k.poly(m, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
        n = max(1, round(2 * h / 7))
        for j in range(n):
            s = mix(-h, h, (j + 0.5) / n)
            k.box(conc, (0.9, 34.6, 1.4), (mix(-h, h, j / n), 0, 0.5), F)
            for y in (8.4, 17, 28):
                k.box(pane, (min(3.6, 2 * h / n * 0.6), 2.6, 0.14), (s, y, 0.02), F)
        k.box(blue, (2 * h + 0.4, 0.6, 1.8), (0, 34, 0), F)
    for e in (0, -1):
        a, b = at(0.02)[e], out[e]
        F, h = wall(a, b, (-100, 0))
        k.add(blue, [F(-h, 0), F(h, 0), F(-h, 34), F(h, 34), F(-h, 0, -0.5), F(h, 0, -0.5), F(-h, 34, -0.5), F(h, 34, -0.5)], [(0, 1, 3, 2), (4, 5, 7, 6)], 10)
    # The flat side: a thin tower of boxes straight up from the touchline.
    block(k, gold, pane, oblong(56, 67, -56, 58), 4, 30, 4.8, 4.3, (0.12, 0.26), 0.8, blue, 1.0)
    k.box(blue, (11.4, 4, 114.4), (61.5, 0, 1))
    for y in (12.6, 21.2):
        k.box(blue, (11.8, 0.9, 114.8), (61.5, y, 1))
    F = facing(67.2, 0, 1, 0)
    k.box(blue, (46, 5, 0.5), (0, 23.6, 0.3), F)
    words(k, gold, F, "LA BOCA", 0, 24.8, 2.8, 0.7, 0.24)
    for x, z in ((54, -90), (54, 90), (-46, -70), (-46, 70)):
        k.pipe(conc, [(x, 0, z), (x, 48, z)], 0.6, 6)
        k.box(mat("am_flood", 0xF6F8FA, 0.4, 0, 0xF6F8FA, 0.6), (1.0, 4.4, 7), (x, 46, z))
    return k.node("bombonera", 9.0, 0.5, 8)


def floralis():
    # Floralis Genérica, 2002: an aluminium flower 20 m high that opens each morning over a pool.
    k = Kit()
    alu, stem, water, stone = tone("fl_alu", 0xD5DADE, 0.18, 0.8), tone("fl_stem", 0x9BA3A8, 0.35, 0.6), mat("am_pool2", 0x4F8FA0, 0.1, 0.2), tone("fl_stone", 0xC6C0B4)
    k.turned(stone, [(22, 0), (22, 0.7), (20.8, 0.7), (20.8, 0.4)], 56, angle=20)
    k.turned(water, [(20.8, 0.5), (0.1, 0.5)], 56)
    k.turned(alu, [(3.2, 5.4), (2.2, 4.6), (0.9, 3.4), (0.8, 0.4)], 16, angle=50)
    for i in range(6):
        t = TAU * i / 6
        c, s = math.cos(t), math.sin(t)
        rows, back = [], []
        for j in range(15):
            q = j / 14
            r = 1.6 + 14.4 * q ** 0.82
            y = 4.8 + 16.5 * q ** 1.7
            w = 6.9 * math.sin(math.pi * min(1, 0.09 + q * 0.90)) ** 0.75
            row, rb = [], []
            for a in range(9):
                u = a / 4 - 1
                lift = (u * u) * w * 0.34
                rr = r - lift * 0.75
                yy = y + lift * 0.5
                row.append((c * rr - s * u * w, yy, s * rr + c * u * w))
                rb.append((c * (rr + 0.14) - s * u * w, yy - 0.16, s * (rr + 0.14) + c * u * w))
            rows.append(row)
            back.append(rb)
        k.grid(alu, rows, angle=80)
        k.grid(alu, back[::-1], angle=80)
        k.pipe(stem, [((rows[j][4][0]) + c * 0.12, rows[j][4][1] - 0.2, rows[j][4][2] + s * 0.12) for j in range(15)], 0.26, 5)
        for a in (2, 6):
            k.pipe(stem, [(rows[j][a][0] + c * 0.12, rows[j][a][1] - 0.2, rows[j][a][2] + s * 0.12) for j in range(2, 14, 2)], 0.1, 4)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        k.pipe(stem, [(0, 5, 0), (math.cos(t) * 1.6, 9, math.sin(t) * 1.6), (math.cos(t) * 2.4, 12, math.sin(t) * 2.4)], [0.3, 0.24, 0.14], 6)
        k.ball(stem, 0.5, (math.cos(t) * 2.4, 12.4, math.sin(t) * 2.4), (1, 1.6, 1), 8, 6)
    return k.node("floralis-generica", 5.0, 0.6, 12)


def planetario():
    # The planetarium in Palermo, 1967: a dome on three sloping legs, like a craft just landed, with Saturn's ring round it.
    k = Kit()
    conc, dome, pane, white = tone("pl_conc", 0xB9B6AC), tone("pl_dome", 0xD6D6CE, 0.5, 0.2), glass(0x3D5662), tone("pl_white", 0xE4E2DA)
    water = mat("am_pool2", 0x4F8FA0, 0.1, 0.2)
    k.turned(water, [(24, 0.06), (0.1, 0.06)], 40)
    k.turned(conc, [(24.6, 0), (24.6, 0.4), (24, 0.4), (24, 0.06)], 40, angle=20)
    N = 48
    for r0, r1, y0, y1 in ((13.4, 17.2, 7.0, 9.4),):
        k.turned(conc, [(8, 5.4), (r0, y0), (r1, y1), (17.2, 10.2), (11.4, 11.0)], N, angle=20)
    k.turned(pane, [(12.4, 6.4), (15.8, 8.7)], N)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(conc, [(math.cos(t) * 8, 5.6, math.sin(t) * 8), (math.cos(t) * 17.2, 9.5, math.sin(t) * 17.2)], 0.24, 4)
    k.turned(pane, [(8, 0.4), (8, 5.6)], 24)
    k.turned(dome, [(11.2, 10.8)] + [(11.2 * math.cos(a), 11.6 + 12.2 * math.sin(a)) for a in (math.pi / 2 * i / 12 for i in range(12))] + [(0.05, 23.9)], N, angle=50)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(white, [(math.cos(t) * 11.3 * math.cos(a), 11.6 + 12.25 * math.sin(a), math.sin(t) * 11.3 * math.cos(a)) for a in (math.pi / 2 * j / 8 for j in range(8))], 0.1, 3, caps=False)
    for i in range(3):
        t = TAU * i / 3 + 0.5
        for d in (-0.2, 0.2):
            k.pipe(conc, [(math.cos(t) * 20.4, 0, math.sin(t) * 20.4), (math.cos(t + d) * 11, 7.6, math.sin(t + d) * 11)], [0.6, 1.1], 4)
    k.box(conc, (20, 0.5, 4), (16, 2.2, 0))
    k.box(conc, (0.8, 2.2, 3.4), (22, 0, 0))
    return k.node("planetario", 6.0, 0.5, 12)


def torre_monumental():
    # The clock tower the British gave in 1916: red brick and pale stone, 60 m, a copper cap and a ship for a weather vane.
    k = Kit()
    brick, stone, copper, pane = tone("tm2_brick", 0xA8503C), tone("tm2_stone", 0xD9CDB4), tone("tm2_copper", 0x7FA592, 0.7), glass(0x33383A)
    dial, dark = mat("am_dial", 0xF4EFDC, 0.5, 0, 0xF4EFDC, 0.3), tone("shade", 0x3B2C22)
    for i in range(6):
        k.box(stone, (16 - i, 0.24, 16 - i), (0, i * 0.24, 0))
    w = 4.2
    for ax, az in SIDES:
        F = facing(ax * (w + 0.8), az * (w + 0.8), ax, az)
        k.arch(stone, F, -w - 0.8, w + 0.8, 1.4, 11, 0, 1.5, 5.0, 1.42, 1.0, 10, (0.5, 0.4), dark)
        for e in (-1, 1):
            for d in (0, 1.5):
                k.column(stone, F, e * (4.4 - d), 0.5, 1.4, 9.4, 0.4, 8)
        ledge(k, stone, F, -w - 1.6, w + 1.6, 9.6, 1.4, 1.0)
        rail(k, stone, F, -w - 0.8, w + 0.8, 11, 1.0, 0.4, 0.6)
        G = facing(ax * w, az * w, ax, az)
        k.poly(brick, G(-w, 11), G(w, 11), G(w, 36), G(-w, 36))
        for e in (-1, 1):
            k.box(stone, (0.9, 25, 0.35), (e * (w - 0.45), 11, 0.05), G)
            for i in range(12):
                k.box(stone, (1.7, 0.7, 0.35), (e * (w - 0.8), 11.5 + i * 2.1, 0.08), G)
        for y in (14, 20, 26):
            k.box(pane, (1.1, 3.4, 0.1), (0, y, 0.03), G)
            k.box(stone, (1.9, 0.4, 0.5), (0, y + 3.5, 0.1), G)
            k.box(stone, (1.9, 0.3, 0.5), (0, y - 0.4, 0.1), G)
        ledge(k, stone, G, -w - 0.9, w + 0.9, 34.6, 1.4, 0.9)
        # The clock and the belfry over it.
        k.poly(stone, G(-w, 36), G(w, 36), G(w, 45), G(-w, 45))
        k.poly(dial, *disc(G, 2.3, 0.3, 0, 40.4, 28))
        k.grid(brick, [disc(G, q, 0.4, 0, 40.4, 28) for q in (2.6, 2.25)], True)
        k.pipe(dark, [G(0, 40.4, 0.45), G(0, 42.2, 0.45)], 0.09, 4)
        k.pipe(dark, [G(0, 40.4, 0.45), G(-1.0, 39.8, 0.45)], 0.12, 4)
        ledge(k, stone, G, -w - 0.7, w + 0.7, 44.6, 0.9, 0.7)
        H = facing(ax * 3.4, az * 3.4, ax, az)
        k.arch(brick, H, -3.4, 3.4, 45.4, 52, 0, 1.3, 49.0, 46.2, 0.9, 8, (0.3, 0.2), dark)
        for e in (-1, 1):
            k.column(stone, H, e * 2.7, 0.35, 45.4, 51.4, 0.35, 8)
        ledge(k, stone, H, -4, 4, 51.4, 0.9, 0.6)
        for e in (-1, 1):
            k.turned(stone, [(0.5, 45.4), (0.7, 46.2), (0.1, 48.6)], 7, G(e * 3.9, 0, -0.3))
    k.turned(copper, [(3.9, 52.2), (3.7, 53.2), (3.0, 55.4), (2.0, 57), (1.2, 57.8), (1.2, 59), (1.5, 59.2), (0.4, 60.4), (0.1, 61)], 8, turn=TAU / 16, angle=30)
    k.pipe(copper, [(0, 60.6, 0), (0, 64, 0)], 0.09, 4)
    k.box(copper, (2.0, 0.4, 0.16), (0, 63.2, 0))
    k.poly(copper, (-0.8, 63.6, 0), (0.8, 63.6, 0), (0.3, 65.2, 0), (-0.6, 65.0, 0))
    return k.node("torre-monumental", 3.6, 0.45, 14)


def correo():
    # The old central post office, 1928, now the Palacio Libertad: a French block a street long under a slate mansard, a round-topped pavilion in the middle.
    k = Kit()
    stone, trim, pane, slate = tone("co_stone", 0xCFC6B3), tone("co_trim", 0xE0D8C7), glass(0x363D42), tone("co_slate", 0x5F6A70, 0.75)
    rows = [(0, 7.5, "arch"), (7.5, 14, "sq"), (14, 20, "sq"), (20, 26, "sq"), (26, 31, "sq")]
    mass(k, stone, trim, pane, (-37, 37, -55, 54), rows, 5, 0.42, 0.6, None, 1.8, (7.5, 30, 0.42))
    hipped(k, slate, (-37, 37, -55, 54), 32, 41, 6, tone("co_flat", 0xA7A59F))
    for sx in (-1, 1):
        for z in (-49, 48):
            x = sx * 31.5
            mass(k, stone, trim, pane, (x - 7, x + 7, z - 7.5, z + 7.5), rows, 4.6, 0.42, 0.6, None, 1.8, (7.5, 30, 0.42))
            hipped(k, slate, (x - 6.8, x + 6.8, z - 7.3, z + 7.3), 32, 45, 4.0)
        F = facing(sx * 37, -0.5, sx, 0)
        for j in range(12):
            s = mix(-38, 38, j / 11)
            if abs(s) > 11:
                k.box(stone, (2.6, 4, 2.4), (s, 32, -1.8), F)
                k.poly(pane, F(s - 0.8, 32.6, -0.55), F(s + 0.8, 32.6, -0.55), F(s + 0.8, 35, -0.55), F(s - 0.8, 35, -0.55))
                k.poly(trim, F(s - 1.7, 36, -0.5), F(s + 1.7, 36, -0.5), F(s, 37.4, -0.5))
        # Tall columns before the middle, and the square dome.
        k.box(stone, (24, 31, 4), (0, 0, -0.6), F)
        for i in range(8):
            k.column(trim, F, mix(-10.4, 10.4, i / 7), 2.6, 7.5, 25.4, 0.75, 12)
        for i in range(7):
            s = mix(-8.9, 8.9, i / 6)
            for y in (9, 15.4, 21):
                k.box(pane, (1.5, 3.8, 0.12), (s, y, 1.44), F)
        for s in (-6.6, 0, 6.6):
            G = lambda a, y, d=0.0, s=s, F=F: F(s + a, y, d + 1.45)  # noqa: E731
            arch_glass(k, pane, G, 1.8, 0.2, 4.4)
            archivolt(k, trim, G, 1.8, 0.2, 4.4, 0.5, 0.4)
        k.box(trim, (25, 1.0, 5.4), (0, 6.8, 0.6), F)
        k.box(trim, (25, 2.4, 5), (0, 25.4, 0.8), F)
        k.box(stone, (22, 4, 3.4), (0, 31, -0.4), F)
    k.box(stone, (40, 6, 24), (0, 40, -0.5))
    k.grid(slate, [[(sx * w * 1.55, y, -0.5 + sz * w) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, y in ((12.4, 46), (11.6, 50), (9.6, 53), (6.4, 54.8))], True, 40)
    k.poly(slate, *[(sx * 9.9, 54.8, -0.5 + sz * 6.4) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    argentina(k, (0, 54.6, -0.5), 12, 6, 3.7)
    return k.node("palacio-libertad", 7.0, 0.45, 8)


def puente_mujer():
    # Calatrava's footbridge at Puerto Madero, 2001: a white deck of 160 m and one leaning mast with its cables, a couple in a tango.
    k = Kit()
    white, deck, cable = tone("pm_white", 0xF1F1EE, 0.5), tone("pm_deck", 0xB7A68C), tone("pm_cable", 0xDDE1E3, 0.4, 0.3)
    L = 80
    ys = lambda x: 6.6 + 1.0 * (1 - (x / L) ** 2)  # noqa: E731
    pts = [mix(-L, L, i / 32) for i in range(33)]
    k.grid(deck, [[(x, ys(x), z) for x in pts] for z in (-2.6, 2.6)], angle=60)
    k.grid(white, [[(x, ys(x) - d, z) for x in pts] for z, d in ((-3.2, 0), (-2.2, 1.6), (2.2, 1.6), (3.2, 0))], angle=30)
    for z in (-3.1, 3.1):
        k.pipe(white, [(x, ys(x) + 1.15, z) for x in pts], 0.08, 4)
        for i in range(81):
            x = mix(-L, L, i / 80)
            k.pipe(white, [(x, ys(x), z), (x, ys(x) + 1.15, z)], 0.035, 3, caps=False)
    # The mast leans away from the span it holds.
    foot, tip = (16, 7.2, 0), (-22, 41, 0)
    secs = []
    for i in range(9):
        q = i / 8
        x, y = mix(foot[0], tip[0], q), mix(foot[1], tip[1], q) - 3.0 * math.sin(math.pi * q)
        w, h = mix(1.9, 0.18, q), mix(2.6, 0.2, q)
        secs.append([(x - h * 0.6, y - h * 0.6, 0), (x, y, -w), (x + h * 0.7, y + h * 0.7, 0), (x, y, w)])
    k.grid(white, secs, True, 20, caps=True)
    for i in range(19):
        q = 0.2 + 0.78 * i / 18
        x, y = mix(foot[0], tip[0], q), mix(foot[1], tip[1], q) - 3.0 * math.sin(math.pi * q)
        k.pipe(cable, [(x, y, 0), (mix(4, -76, i / 18), ys(mix(4, -76, i / 18)) + 0.1, 0)], 0.07, 3, caps=False)
    for x, r in ((16, 3.6), (-52, 1.6), (52, 1.6)):
        k.turned(white, [(r, -1), (r * 0.8, 4), (r, 5.6)], 20, (x, 0, 0))
    return k.node("puente-de-la-mujer", 4.0, 0.6, 8)


def caminito():
    # Caminito's houses in La Boca: tin and plank tenements painted from the ends of ships' paint pots, laundry, balconies, a life-size figure waving.
    k = Kit()
    paint = [0xE2432F, 0xF2B71F, 0x2A78C0, 0x3E9A58, 0xF07F2C, 0x7A4FA0, 0x38B0B8, 0xE66A94]
    trim, roof, pane, wood = tone("cm2_trim", 0xF0EBDD), tone("cm2_tin", 0x9AA2A4, 0.6, 0.3), glass(0x2E3639), tone("cm2_wood", 0x6A4A32)
    rnd = random.Random(8)
    z = -15.0
    n = 0
    for w, fl in ((6.4, 2), (5.2, 3), (6.8, 2), (5.6, 2), (6.0, 3)):
        c, c2, c3 = (tone("cm2_%d" % ((n + d) % 8), paint[(n * 3 + d) % 8], 0.7) for d in (0, 1, 2))
        z0, z1 = z, z + w
        h = 3.3 * fl + 0.4
        k.box(c, (9, h, w), (-0.5, 0, (z0 + z1) / 2))
        for ax in (1, -1):
            F = facing(-0.5 + ax * 4.5, (z0 + z1) / 2, ax, 0)
            # Corrugations, each floor its own colour.
            for f in range(fl):
                m = (c, c2, c3)[f % 3]
                m2 = (c2, c3, c)[f % 3]
                y = 3.3 * f
                pts = []
                g = int(w / 0.3)
                for i in range(g + 1):
                    pts.append((mix(-w / 2, w / 2, i / g), 0.05 + 0.07 * (i % 2)))
                k.grid(m, [[F(s, yy, d) for s, d in pts] for yy in (y + 0.02, y + 3.28)], angle=60)
                k.box(trim, (w, 0.2, 0.3), (0, y + 3.2, 0.12), F)
                nn = 2
                for i in range(nn):
                    s = mix(-w / 2, w / 2, (i + 0.5) / nn)
                    door = f == 0 and i == n % 2
                    hh, y0 = (2.3, y + 0.05) if door else (1.7, y + 0.8)
                    k.box(m2, (1.5, hh + 0.24, 0.16), (s, y0 - 0.1, 0.12), F)
                    k.box(wood if door else pane, (1.1, hh, 0.12), (s, y0, 0.18), F)
                    if not door:
                        for e in (-1, 1):
                            k.box(m2, (0.5, hh, 0.1), (s + e * 1.02, y0, 0.16), F)
                if f and (n + f) % 2 == 0:
                    k.box(wood, (w * 0.86, 0.14, 1.2), (0, y - 0.06, 0.7), F)
                    rail(k, m2, F, -w * 0.43, w * 0.43, y + 0.08, 0.95, 1.2, 0.3)
        k.box(roof, (10, 0.14, w + 0.2), (-0.5, h, (z0 + z1) / 2))
        if n % 2:
            k.poly(c2, *[(4.1, h, z0), (4.1, h, z1), (4.1, h + 1.8, (z0 + z1) / 2)])
            k.poly(c2, *[(-4.8, h, z1), (-4.8, h, z0), (-4.8, h + 1.8, (z0 + z1) / 2)])
            k.add(roof, [(4.3, h, z0 - 0.2), (4.3, h + 1.9, (z0 + z1) / 2), (4.3, h, z1 + 0.2), (-5, h, z0 - 0.2), (-5, h + 1.9, (z0 + z1) / 2), (-5, h, z1 + 0.2)], [(0, 1, 4, 3), (1, 2, 5, 4)], 10)
        z = z1
        n += 1
    # The two ends, which look down a street each: tin sheets floor by floor, windows with shutters, a balcony.
    for zz, az, fl, first in ((-15, -1, 2, 0), (15, 1, 3, 4)):
        F = facing(-0.5, zz, 0, az)
        for f in range(fl):
            y, m, m2 = 3.3 * f, tone("cm2_%d" % ((first + 2 * f + 2) % 8), paint[(first + 2 * f + 2) % 8], 0.7), tone("cm2_%d" % ((first + 2 * f + 1) % 8), paint[(first + 2 * f + 1) % 8], 0.7)
            pts = [(mix(-4.5, 4.5, i / 30), 0.05 + 0.07 * (i % 2)) for i in range(31)]
            k.grid(m, [[F(s, yy, d) for s, d in pts] for yy in (y + 0.02, y + 3.28)], angle=60)
            k.box(trim, (9, 0.2, 0.3), (0, y + 3.2, 0.12), F)
            for i in range(3):
                s, door = -2.9 + 2.9 * i, i == 1
                hh, y0 = (2.3, y + 0.05) if door else (1.7, y + 0.8)
                k.box(m2, (1.5, hh + 0.24, 0.16), (s, y0 - 0.1, 0.12), F)
                k.box(wood if door else pane, (1.1, hh, 0.12), (s, y0, 0.18), F)
                if not door:
                    for e in (-1, 1):
                        k.box(m2, (0.5, hh, 0.1), (s + e * 1.02, y0, 0.16), F)
            if f == 1:
                k.box(wood, (7.6, 0.14, 1.2), (0, y - 0.06, 0.7), F)
                rail(k, m2, F, -3.8, 3.8, y + 0.08, 0.95, 1.2, 0.3)
    # Washing across the front and three waving figures on a balcony.
    k.pipe(wood, [(4.6, 5.8, -14), (5.6, 5.3, -4), (4.6, 5.8, 6)], 0.02, 3)
    for i in range(9):
        k.box(tone("cm2_%d" % (i % 8), paint[i % 8], 0.9), (0.03, 0.8, 0.6), (5.3, 4.6 + 0.05 * (i % 3), -11.4 + i * 1.6))
    skin = tone("cm2_skin", 0xE0B08C)
    for i, zz in enumerate((-6.6, -5.9, -5.2)):
        k.turned(tone("cm2_%d" % (i + 2), paint[i + 2], 0.9), [(0.3, 6.7), (0.26, 7.6), (0.1, 8.0)], 8, (4.9, 0, zz))
        k.ball(skin, 0.18, (4.9, 8.2, zz), (1, 1.2, 1), 8, 6)
        k.pipe(skin, [(4.9, 7.7, zz + 0.2), (5.1, 8.3, zz + 0.5)], 0.06, 4)
    return k.node("caminito", 2.6, 0.45, 14)


BUILD = {"obelisco": obelisco, "casa-rosada": casa_rosada, "congreso": congreso, "teatro-colon": teatro_colon, "palacio-barolo": barolo, "kavanagh": kavanagh, "cabildo": cabildo, "catedral-buenos-aires": catedral_ba, "aguas-corrientes": aguas,
         "facultad-derecho": derecho, "bombonera": bombonera, "floralis-generica": floralis, "planetario": planetario, "torre-monumental": torre_monumental, "palacio-libertad": correo, "puente-de-la-mujer": puente_mujer, "caminito": caminito}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

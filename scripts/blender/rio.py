"""Rio de Janeiro's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=rio bl/bin/python scripts/blender/rio.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mat, mix, oblong, portico, rail, statue, tone  # noqa: E402

GREEN, WHITE = 0x6FA08C, 0xF1EDE3


def theatro_municipal():
    # 1909, after the Paris Opera: a double loggia of columns between two round corner pavilions, copper domes
    # green over gold, and the great dome with its eagle behind them.
    k = Kit()
    stone, trim, pane = tone("tm_stone", 0xDCCFB4), tone("tm_trim", 0xEBE2CE), glass(0x35464E)
    copper, gold, dark, granite = tone("tm_copper", 0x4F8C88, 0.6, 0.2), mat("am_gold", 0xD9A93E, 0.32, 0.75), tone("shade", 0x4A3C30), tone("tm_granite", 0x84776A)
    top = 21.0
    rows = [(0, 5.4, "sq"), (5.4, 13.6, "arch"), (13.6, top, "sq")]
    mass(k, stone, trim, pane, (-42, 26, -27, 27), rows, 5.4, 0.42, 0.6, tone("roof", 0x9C978E), 1.6)
    F = facing(30, 0, 1, 0)
    # The way in: three doors up the stairs, the loggia over them.
    k.box(granite, (30, 5.4, 6), (0, 0, -2), F)
    for i in range(8):
        k.box(trim, (28 - i * 0.5, 0.34 * (8 - i), 0.5), (0, 0, 1.2 + i * 0.5), F)
    for s in (-7, 0, 7):
        k.box(dark, (3.4, 4.6, 0.2), (s, 2.7, 1.05), F)
    k.poly(dark, F(-14, 5.4, -3.2), F(14, 5.4, -3.2), F(14, 17.4, -3.2), F(-14, 17.4, -3.2))
    for i in range(7):
        s = mix(-13, 13, i / 6)
        k.column(trim, F, s, 0, 6.6, 16.6, 0.72, 10)
    for i in range(6):
        s = mix(-13, 13, (i + 0.5) / 6)
        k.poly(pane, *[F(s + a, 6.8 + b, -3.1) for a, b in ((-1.2, 0), (1.2, 0), (1.2, 6.4), (0, 7.6), (-1.2, 6.4))])
    rail(k, trim, F, -13, 13, 5.6, 1.0, 0.5, 0.8)
    k.box(stone, (30, 3.6, 5.4), (0, 16.8, -1.8), F)
    ledge(k, trim, F, -15.4, 15.4, 20.2, 0.7, 1.7)
    # (Gilded garlands along the frieze, and over the columns.)
    for i in range(6):
        k.box(gold, (3.2, 0.7, 0.12), (mix(-13, 13, (i + 0.5) / 6), 15.6, 0.1), F)
    for s in (-13.2, 13.2):
        k.box(gold, (2.6, 0.9, 0.1), (s, 17.9, 0.95), F)
    words_y = 18.0
    for i in range(18):
        k.box(gold, (0.72, 0.8, 0.08), (mix(-9.5, 9.5, i / 17), words_y, 0.95), F)
    for e in (-1, 1):
        x, z = 29, e * 21.5
        k.turned(stone, [(7.4, 0), (7.4, top)], 24, (x, 0, z))
        k.turned(granite, [(7.7, 0), (7.7, 1.8), (7.4, 2)], 24, (x, 0, z))
        for i in range(12):
            t = TAU * i / 12
            G = facing(x + math.cos(t) * 7.4, z + math.sin(t) * 7.4, math.cos(t), math.sin(t))
            for y0, y1, w in ((2.2, 4.8, 0.8), (7.2, 12.4, 1.0), (14.6, 18.2, 0.9)):
                k.box(pane, (w * 2, y1 - y0, 0.2), (0, y0, 0.0), G)
                k.box(trim, (w * 2 + 0.7, 0.35, 0.5), (0, y1 + 0.1, 0.1), G)
            t += TAU / 24
            G = facing(x + math.cos(t) * 7.4, z + math.sin(t) * 7.4, math.cos(t), math.sin(t))
            k.box(trim, (0.8, 13.4, 0.5), (0, 5.6, 0), G)
            k.box(gold, (1.0, 0.8, 0.62), (0, 18.3, 0), G)
        k.turned(trim, [(7.4, top - 1), (8.6, top - 0.2), (8.6, top + 0.5), (7.2, top + 0.6), (7.2, top + 2.0), (6.9, top + 2.1)], 24, (x, 0, z), angle=25)
        cupola(k, copper, (x, z), 6.7, top + 2.0, 7.6, 12, gold, 4.2, gold, 24)
        for i in range(6):
            t = TAU * i / 6
            k.ball(gold, 0.7, (x + math.cos(t) * 6.9, top + 3.4, z + math.sin(t) * 6.9), (1, 1.3, 1), 8, 6)
    # The house, its stage and the dome between.
    mass(k, stone, trim, pane, (-40, -8, -17, 17), [(top, 31.5, "sq")], 6.8, 0.3, 0.4, copper, 1.2)
    hipped(k, copper, (-40, -8, -17, 17), 32.4, 37, 6)
    drum(k, stone, trim, pane, (5, 0), 12.4, top, 26.5, 16)
    y = cupola(k, copper, (5, 0), 12.2, 27.0, 9.6, 16, gold, 4.0, gold, 32)
    k.ball(gold, 0.9, (5, y - 0.4, 0))
    for e in (-1, 1):
        k.add(gold, [(5, y + 0.4, 0), (4.4, y + 2.6, e * 3.4), (5.6, y + 1.8, e * 3.1), (5.2, y, e * 0.8)], [(0, 1, 2, 3)], 60)
        statue(k, trim, (30.6, top + 0.8, e * 12), 4.2, 0, True)
        statue(k, trim, (30.6, top + 0.8, e * 5), 3.4, 0)
    return k.node("theatro-municipal", 7.0, 0.45, 14)


def arcos_da_lapa():
    # The aqueduct of 1750 that carries the yellow tram to Santa Teresa: 42 arches in two tiers, whitewashed.
    k = Kit()
    white, dirty, track = tone("ar_white", 0xF2EFE7), tone("ar_base", 0xD9D3C6), tone("ar_track", 0x8B8378)
    n, half, T = 21, 146.0, 2.9
    w = 2 * half / n
    for i in range(n):
        x = mix(-half, half, (i + 0.5) / n)
        for z, e in ((T, 1), (-T, -1)):
            F = facing(x, z, 0, e)
            k.arch(white, F, -w / 2, w / 2, 0, 8.4, 0, w * 0.34, 8.4 - w * 0.34 - 0.9, 0, T if e > 0 else 0.0, 10, None, None, False, None if e > 0 else False)
            k.arch(white, F, -w / 2, w / 2, 8.4, 16.4, 0, w * 0.33, 16.4 - w * 0.33 - 1.0, 8.8, T if e > 0 else 0.0, 10, None, None, False, None if e > 0 else False)
            k.arch(white, facing(x, 0, 0, e), -w / 2, w / 2, 0, 0.01, 0, w * 0.34, 8.4 - w * 0.34 - 0.9, 0, T, 10, None, None, False, None) if False else None
        # (Each opening's lining carried right through.)
        for y0, sp, h in ((0, 8.4 - w * 0.34 - 0.9, w * 0.34), (8.8, 16.4 - w * 0.33 - 1.0, w * 0.33)):
            ring = [(x - h, y0)] + [(x - h * math.cos(math.pi * j / 10), sp + h * math.sin(math.pi * j / 10)) for j in range(11)] + [(x + h, y0)]
            k.grid(white, [[(a, b, T) for a, b in ring], [(a, b, -T) for a, b in ring]], angle=40)
            k.poly(white, (x - h, y0, T), (x + h, y0, T), (x + h, y0, -T), (x - h, y0, -T)) if y0 else None
    for i in range(n + 1):
        x = mix(-half, half, i / n)
        k.box(dirty, (w * 0.34, 1.1, 2 * T + 0.5), (x, 0, 0))
    for e in (-1, 1):
        F = facing(0, e * T, 0, e)
        ledge(k, white, F, -half, half, 8.2, 0.4, 0.35)
        ledge(k, white, F, -half, half, 16.2, 0.45, 0.45)
        k.box(white, (2 * half, 1.0, 0.4), (0, 16.6, -0.2), F)
    k.box(track, (2 * half, 0.2, 2 * T - 0.6), (0, 16.4, 0))
    # The tram on its way over: an open yellow car.
    yellow, roof, dark = tone("tram", 0xF2B81F, 0.5), tone("tram_roof", 0xE9E4D6, 0.6), tone("tram_dark", 0x2D2A28)
    k.box(yellow, (9.4, 0.9, 2.2), (12, 17.2, 0))
    k.box(roof, (10.2, 0.25, 2.5), (12, 19.7, 0))
    k.box(dark, (8.8, 0.5, 1.6), (12, 16.75, 0))
    for i in range(9):
        for e in (-1, 1):
            k.box(yellow, (0.12, 1.7, 0.12), (mix(7.6, 16.4, i / 8), 18.0, e * 1.05))
        if i < 8:
            k.box(dark, (0.3, 0.6, 1.9), (mix(8, 16, i / 7), 18.1, 0))
    for x in (7.4, 16.6):
        k.box(yellow, (0.2, 2.6, 2.2), (x, 17.2, 0))
    return k.node("arcos-da-lapa", 6.0, 0.5, 14)


def museu_do_amanha():
    # Calatrava's museum on Praca Maua's pier, 2015: a long white shell on ribs, its roof of moving wings, reaching far out over the square and the bay.
    k = Kit()
    white, rib, pane, water = tone("mu_white", 0xF6F6F3, 0.5), tone("mu_rib", 0xE9EBEA, 0.5), glass(0x5F7F8A), mat("am_pool", 0x4E8C93, 0.12, 0.2)
    panel = tone("mu_panel", 0x9DB2BC, 0.35, 0.4)
    # Half as wide as it is at each place along, and where its underside and its spine run.
    def form(t):
        w = 3.0 + 14.5 * math.sin(math.pi * min(1, max(0, (t + 0.04) / 1.08))) ** 0.8
        y1 = 14.5 + 5.0 * math.sin(math.pi * t) + 2.6 * t
        y0 = 8.4 - 6.4 * math.sin(math.pi * min(1, max(0, (t - 0.16) / 0.66))) ** 0.7 if 0.16 < t < 0.82 else 8.4 + (abs(t - 0.5) - 0.32) * 12
        return w, y0, y1
    x0, x1 = -150.0, 152.0
    n = 46
    left, right, spine, low = [], [], [], []
    for i in range(n + 1):
        t = i / n
        x = mix(x0, x1, t)
        w, y0, y1 = form(t)
        for e, row in ((-1, left), (1, right)):
            row.append([(x, y0, 0), (x, y0 + 0.4, e * w * 0.55), (x, y0 + 2.6, e * w * 0.86), (x, y1 - 4.4, e * w * 1.0)])
        spine.append((x, y1, 0))
        low.append((x, y0, 0))
    for e, side in ((-1, left), (1, right)):
        k.grid(white, side, angle=60)
        k.grid(pane, [[row[3], (row[3][0], spine[i][1] - 1.4, row[3][2] * 0.5), spine[i]] for i, row in enumerate(side)], angle=60)
        # Its ribs, one to each stretch, from under the belly to the spine.
        for i in range(1, n):
            a = side[i]
            k.pipe(rib, [a[1], (a[2][0], a[2][1], a[2][2] * 1.05), (a[3][0], a[3][1], a[3][2] * 1.04), (a[3][0], spine[i][1] - 1.0, a[3][2] * 0.5), spine[i]], 0.24, 4, caps=False)
        # The wings over the roof, tipped up to the sun.
        for i in range(3, n - 2):
            x, y, _ = spine[i]
            w = abs(side[i][3][2])
            b = 1.3 + w * 0.62
            k.poly(panel, (x - 2.4, y + 0.5, e * 0.7), (x + 2.6, y + 0.5, e * 0.7), (x + 2.2, y + 1.6 + b * 0.24, e * (0.7 + b)), (x - 1.2, y + 1.6 + b * 0.24, e * (0.7 + b)))
            k.pipe(white, [(x, y + 0.4, e * 0.5), (x + 0.5, y + 1.5 + b * 0.24, e * (0.7 + b))], 0.16, 4)
        k.pipe(white, [(p[3][0], p[3][1], p[3][2] * 1.03) for p in side], 0.42, 6)
    k.pipe(white, [(x, y + 0.3, z) for x, y, z in spine], 0.8, 6)
    # What it stands on, and the pool round it.
    k.box(white, (170, 4.2, 14), (2, 0, 0), None, 0.96)
    k.box(pane, (168, 2.6, 15), (2, 1.0, 0))
    k.box(water, (150, 0.25, 9), (0, 0, 21))
    k.box(water, (150, 0.25, 9), (0, 0, -21))
    k.box(white, (152, 0.45, 0.5), (0, 0, 25.6))
    k.box(white, (152, 0.45, 0.5), (0, 0, -25.6))
    return k.node("museu-do-amanha", 9.0, 0.55, 12)


def catedral_rio():
    # The Metropolitan Cathedral, 1979: a cone cut short, 96 m across and 75 high, its concrete sides a honeycomb, a strip of coloured glass up each of the four quarters to a cross of glass in the roof.
    k = Kit()
    grey, dark, pale = tone("ca_grey", 0x9E988D), tone("ca_dark", 0x3C3A37), tone("ca_pale", 0xB9B3A7)
    glassy = [mat("am_ca_glass%d" % i, c, 0.3, 0.1, c, 0.22) for i, c in enumerate((0x3E7F5E, 0xB4423A, 0x3A6FB0, 0xD9A53A))]
    def at(y):
        return 48.0 - 33.0 * (y / 75.0) ** 0.86
    levels = [0, 6.0] + [6.0 + 62.0 * i / 20 for i in range(1, 21)] + [71, 75]
    q = 0.12
    for a in range(4):
        t0, t1 = TAU * a / 4 + q, TAU * (a + 1) / 4 - q
        for j in range(1, 21):
            y0, y1 = levels[j], levels[j + 1]
            k.panels(grey, lambda u, v, d, y0=y0, y1=y1: (math.cos(mix(t0, t1, u)) * (at(mix(y0, y1, v)) + d), mix(y0, y1, v), math.sin(mix(t0, t1, u)) * (at(mix(y0, y1, v)) + d)), 12, 1, (0.13, 0.17), 1.1, dark)
        for y0, y1 in ((0, 6), (68, 75)):
            k.grid(pale, [[(math.cos(mix(t0, t1, i / 12)) * at(y), y, math.sin(mix(t0, t1, i / 12)) * at(y)) for i in range(13)] for y in (y0, y1)], angle=50)
        # The strip of glass, and the concrete either side of it standing out.
        t = TAU * a / 4
        rows = []
        for j in range(15):
            y = mix(4, 75, j / 14)
            w = at(y) * math.sin(q) * mix(0.72, 0.85, j / 14)
            rows.append([(math.cos(t) * at(y) * 0.985 - math.sin(t) * e * w, y, math.sin(t) * at(y) * 0.985 + math.cos(t) * e * w) for e in (-1, 1)])
        for j in range(14):
            for h in range(4):
                a0, a1 = rows[j], rows[j + 1]
                pick = lambda r, u: tuple(mix(r[0][c], r[1][c], u) for c in range(3))  # noqa: E731
                k.poly(glassy[(j * 3 + h + a) % 4] if (j + h) % 3 else glassy[a], pick(a0, h / 4), pick(a0, (h + 1) / 4), pick(a1, (h + 1) / 4), pick(a1, h / 4))
        for e in (-1, 1):
            k.pipe(pale, [(math.cos(t + e * q) * (at(y) + 0.5), y, math.sin(t + e * q) * (at(y) + 0.5)) for y in (0, 15, 35, 55, 75)], 1.2, 4)
            k.pipe(pale, [(math.cos(t + e * q) * (at(4) + 5), 4.4, math.sin(t + e * q) * (at(4) + 5)), (math.cos(t + e * q) * at(4), 5.2, math.sin(t + e * q) * at(4))], 0.6, 4)
        F = facing(math.cos(t) * 48, math.sin(t) * 48, math.cos(t), math.sin(t))
        k.box(dark, (9.5, 4, 0.3), (0, 0, 0.3), F)
        k.box(pale, (12, 0.7, 6), (0, 4.2, 2.6), F)
    k.turned(pale, [(at(75), 75), (at(75) + 0.6, 75.4), (at(75) + 0.6, 76), (0.1, 76.2)], 48, angle=30)
    for a in range(2):
        k.box(glassy[2], (at(75) * 1.9 if a else 2.6, 0.3, 2.6 if a else at(75) * 1.9), (0, 76.1, 0))
    # The bell tower beside it: four uprights holding a cross.
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(pale, (0.7, 22, 0.7), (54 + sx * 2, 0, 44 + sz * 2), None, 0.7)
    k.box(pale, (4.4, 0.5, 4.4), (54, 12, 44))
    k.box(pale, (0.5, 5, 0.5), (54, 21, 44))
    k.box(pale, (0.5, 0.5, 3.2), (54, 23.6, 44))
    return k.node("catedral-rio", 9.0, 0.5, 10)


def candelaria():
    # Our Lady of Candelaria: a white and grey baroque front between two towers, a pale dome over the crossing, in the middle of the traffic of Presidente Vargas.
    k = Kit()
    white, grey, pane = tone("cd_white", 0xEFEAE0), tone("cd_grey", 0x8F877C), glass(0x39444B)
    tile, dark, roof = tone("cd_dome", 0xDDD8CB, 0.6), tone("cd_door", 0x4A3A2C), tone("cd_roof", 0xA8674C)
    top = 17.0
    rows = [(0, 9, "arch"), (9, top, "sq")]
    mass(k, white, grey, pane, (-36, 30, -18.4, 18.4), rows, 6, 0.34, 0.5, roof, 1.2, (0, top, 0.42))
    hipped(k, roof, (-35, 28, -10, 10), top + 0.4, 25, 9.8)
    F = facing(34, 0, 1, 0)
    front(k, white, grey, dark, F, -9.6, 9.6, [(1.4, 9, "door"), (9, top + 1, "arch")], 6.4, 0.42, 0.7)
    for i in range(6):
        s = (-9.6, -6.0, -3.2, 3.2, 6.0, 9.6)[i]
        k.box(grey, (1.0, top - 0.4, 0.8), (s, 1.4, 0.2), F)
        k.box(grey, (1.5, 0.9, 1.2), (s, 1.4, 0.2), F)
    ledge(k, grey, F, -10.4, 10.4, 9, 0.8, 1.0)
    ledge(k, grey, F, -10.4, 10.4, top + 0.6, 1.0, 1.4)
    # The curled gable between the towers.
    line = [(-8.6, 0), (-8.4, 1.6), (-6.2, 2.4), (-5.0, 5.4), (-2.8, 6.8), (0, 8.4), (2.8, 6.8), (5.0, 5.4), (6.2, 2.4), (8.4, 1.6), (8.6, 0)]
    k.poly(white, *[F(a, top + 1.6 + b, 0.2) for a, b in line])
    k.pipe(grey, [F(a, top + 1.6 + b, 0.4) for a, b in line], 0.34, 5)
    k.poly(pane, *disc(F, 1.7, 0.3, 0, top + 4.4))
    k.box(grey, (0.35, 2.8, 0.35), (0, top + 9.8, 0.2), F)
    k.box(grey, (1.7, 0.35, 0.35), (0, top + 11.4, 0.2), F)
    k.box(grey, (34, 1.4, 7), (0, 0, 2.6), F)
    k.box(grey, (30, 0.8, 9), (0, 0, 3.6), F)
    for e in (-1, 1):
        z = e * 14
        mass(k, white, grey, pane, (24, 34.6, z - 4.6, z + 4.6), [(0, 9, "arch"), (9, top + 1, "sq")], 9.2, 0.3, 0.5, white, 0.8, (0, top + 1, 0.6))
        mass(k, white, grey, pane, (25, 33.8, z - 4, z + 4), [(top + 1.4, 28.5, "arch")], 8, 0.4, 0.9, white, 0.7, (top + 1.4, 28.5, 0.5))
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.turned(grey, [(0.5, 28.9), (0.7, 29.6), (0.3, 30.4), (0.05, 31.8)], 6, (29.4 + sx * 4, 0, z + sz * 3.7))
        k.turned(tile, [(3.6, 29), (3.7, 30.4), (3.1, 32), (1.8, 33.6), (1.1, 34.6), (1.0, 36), (0.4, 37), (0.1, 39)], 8, (29.4, 0, z), turn=TAU / 16, angle=30)
    drum(k, white, grey, pane, (-5, 0), 9.4, 22, 33.5, 12)
    k.box(white, (20, 7, 20), (-5, top, 0))
    cupola(k, tile, (-5, 0), 9.2, 34, 12.5, 16, grey, 8.0, tile, 32)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        statue(k, white, (-5 + math.cos(t) * 10.4, 34, math.sin(t) * 10.4), 3.0, t)
    return k.node("candelaria", 7.0, 0.45, 14)


def maracana():
    # The great football ground, 1950, roofed over in 2013: a ring of concrete uprights 32 m high with stands inside, under a pale stretched roof with an oval cut out of it.
    k = Kit()
    concrete, white, seat, pitch = tone("ma_conc", 0xD9D5CB), tone("ma_white", 0xF3F2ED, 0.55), [tone("ma_s%d" % i, c, 0.7) for i, c in enumerate((0x2F62A8, 0xF0C63A, 0xEFEFEA, 0x3E7FC4))], tone("ma_grass", 0x4F8A3C)
    dark, steel = tone("ma_dark", 0x4B4C4C), tone("ma_steel", 0xC9CDCE, 0.4, 0.3)
    N = 60
    A, B = 154.0, 146.0
    ring = lambda a, b, y, n=N: [(math.cos(TAU * i / n) * a, y, math.sin(TAU * i / n) * b) for i in range(n)]  # noqa: E731
    k.grid(dark, [ring(A - 9, B - 9, 0), ring(A - 9, B - 9, 26)], True, 30)
    for y in (6.5, 12.8, 19.2):
        k.grid(concrete, [ring(A - 9, B - 9, y), ring(A - 1, B - 1, y), ring(A - 1, B - 1, y + 1.4), ring(A - 9, B - 9, y + 1.4)], True, 20)
    for i in range(N):
        t = TAU * (i + 0.5) / N
        c, s = math.cos(t), math.sin(t)
        # The uprights lean out as they rise, forked under the roof's edge.
        k.pipe(concrete, [(c * (A - 1.5), 0, s * (B - 1.5)), (c * (A - 1), 20, s * (B - 1)), (c * (A + 5), 28.5, s * (B + 5))], [1.0, 0.95, 0.5], 4, angle=20)
        k.pipe(concrete, [(c * (A - 1), 20, s * (B - 1)), (c * (A - 12), 27, s * (B - 12))], 0.6, 4)
    k.grid(concrete, [ring(A + 5, B + 5, 28.0), ring(A + 5, B + 5, 30.4), ring(A - 2, B - 2, 30.6)], True, 20)
    # The roof: a membrane in folds between cables, dipping to its inner edge.
    n = N * 2
    rows = []
    for q in (0.0, 0.33, 0.66, 1.0):
        rows.append([(math.cos(TAU * i / n) * mix(A + 4, 86, q), mix(30.6, 27.6, q) + (1.5 if i % 2 else -0.6) * math.sin(math.pi * min(1, q + 0.12)) + 2.4 * math.sin(math.pi * q), math.sin(TAU * i / n) * mix(B + 4, 66, q)) for i in range(n)])
    k.grid(white, rows, True, 60)
    k.grid(steel, [[(p[0] * f, p[1] + d, p[2] * f) for p in rows[-1]] for f, d in ((1, -0.4), (1, 1.4), (0.985, 1.4), (0.985, -0.4))], True, 30)
    for i in range(0, n, 6):
        k.pipe(steel, [rows[-1][i], (rows[-1][i][0] * 1.02, 36, rows[-1][i][2] * 1.02), rows[1][i]], 0.3, 4, caps=False)
    # The seats and the pitch.
    for j, (a0, a1, y0, y1) in enumerate(((82, 104, 2.0, 9.5), (106, 124, 10.5, 17.5), (125, 142, 18, 26))):
        for i in range(24):
            t0, t1 = TAU * i / 24, TAU * (i + 1) / 24
            k.grid(seat[(i * 7 + j * 3 + i // 5) % 4], [[(math.cos(mix(t0, t1, u / 3)) * a, y, math.sin(mix(t0, t1, u / 3)) * (a - 14)) for u in range(4)] for a, y in ((a0, y0), (a1, y1))], angle=60)
    k.box(pitch, (112, 0.3, 76), (0, 0.2, 0))
    k.box(tone("ma_line", 0xF5F5F0), (0.4, 0.05, 68), (0, 0.5, 0))
    # The two long ramps up from the avenues.
    for e in (-1, 1):
        k.add(concrete, [(e * 60, 12, e * 126), (e * 84, 12, e * 114), (e * 148, 0.3, e * 190), (e * 126, 0.3, e * 202)], [(0, 1, 2, 3)], 10)
        k.add(concrete, [(e * 60, 13.2, e * 126), (e * 126, 1.5, e * 202), (e * 126, 0, e * 202), (e * 60, 10.6, e * 126)], [(0, 1, 2, 3)], 10)
        k.add(concrete, [(e * 84, 13.2, e * 114), (e * 148, 1.5, e * 190), (e * 148, 0, e * 190), (e * 84, 10.6, e * 114)], [(0, 1, 2, 3)], 10)
        for q in (0.2, 0.42, 0.64):
            x, z, y = e * mix(72, 137, q), e * mix(120, 196, q), mix(11.6, 0.3, q)
            k.pipe(concrete, [(x, 0, z), (x, y, z)], 1.1, 6)
    return k.node("maracana", 18.0, 0.5, 8)


def copacabana_palace():
    # The white hotel on the avenue, 1923: eight storeys, its middle and ends standing forward, awnings along the terrace over the pool of traffic.
    k = Kit()
    white, trim, pane = tone("cp_white", 0xF6F3EA), tone("cp_trim", 0xFFFDF6, 0.8), glass(0x4C5F68)
    awning, dark = tone("cp_awn", 0xE8E2D0), tone("shade", 0x3B342E)
    rows = [(5.6, 9.6, "arch")] + [(9.6 + i * 3.7, 9.6 + (i + 1) * 3.7, "sq") for i in range(5)]
    top = rows[-1][1]
    mass(k, white, trim, pane, (-16, 11, -37, 37), [(0, 5.6, "arch")] + rows, 3.9, 0.42, 0.35, trim, 1.6)
    for z0, z1 in ((-37, -25), (-9, 9), (25, 37)):
        mass(k, white, trim, pane, (8, 15, z0, z1), [(0, 5.6, "arch")] + rows, 3.9, 0.42, 0.35, trim, 1.8, (9.6, top, 0.28), (0, 1, 3))
    F = facing(15, 0, 1, 0)
    for z0, z1 in ((-37, -25), (-9, 9), (25, 37)):
        for y in (13.0, 16.7, 20.4, 24.1):
            for i in range(round((z1 - z0) / 3.9)):
                s = -(z0 + (i + 0.5) * (z1 - z0) / round((z1 - z0) / 3.9))
                k.box(trim, (2.6, 0.16, 0.9), (s, y - 2.9, 0.4), F)
                k.box(trim, (2.6, 0.8, 0.08), (s, y - 2.75, 0.8), F)
    mass(k, white, trim, pane, (-12, 8, -9, 9), [(top + 1.2, top + 5.4, "sq")], 4.5, 0.4, 0.3, trim, 1.0)
    # The terrace over the street, its balustrade and striped shades.
    k.box(white, (78, 4.6, 6), (0, 0, 2.6), F)
    rail(k, trim, F, -39, 39, 4.6, 1.0, 5.4, 0.7)
    for i in range(13):
        s = mix(-36, 36, i / 12)
        k.poly(dark, *[F(s + a, b, 5.66) for a, b in ((-1.7, 0.2), (1.7, 0.2), (1.7, 2.6), (0, 3.8), (-1.7, 2.6))])
        k.add(awning, [F(s - 2.1, 3.9, 5.7), F(s + 2.1, 3.9, 5.7), F(s + 2.1, 3.1, 7.1), F(s - 2.1, 3.1, 7.1)], [(0, 1, 2, 3)], 10)
    flagpole(k, (2, top + 6, 0), 7, (0x1E8A4A, 0xF4CF3A, 0x1E8A4A))
    for z in (-6, 6):
        flagpole(k, (2, top + 6, z), 5.5, (0xF4F2EC, 0x2F5FA8, 0xF4F2EC))
    return k.node("copacabana-palace", 5.0, 0.5, 12)


def central_do_brasil():
    # The railway station's tower, 1943: 134 m of plain stepped art deco with a clock ten metres across on each side.
    k = Kit()
    cream, trim, pane = tone("ce_cream", 0xD8CBB0), tone("ce_trim", 0xE7DDC6), glass(0x3D494F)
    dial, hand = mat("am_ce_dial", 0xF3EFE2, 0.5, 0, 0xF3EFE2, 0.25), tone("ce_hand", 0x2A2926)
    mass(k, cream, trim, pane, (-44, 40, -46, 46), [(0, 8, "door"), (8, 13, "sq"), (13, 18, "sq"), (18, 23, "sq")], 5.2, 0.5, 0.5, tone("roof", 0x9C978E), 1.4)
    F = facing(40, 0, 1, 0)
    k.box(trim, (60, 1.0, 5), (0, 7.6, 2.4), F)
    # The train hall behind, its roof in ridges.
    mass(k, cream, trim, pane, (-121, -44, -46, 46), [(0, 9, "sq")], 7, 0.5, 0.4, tone("roof", 0x9C978E), 0.8)
    for j in range(8):
        z = -40 + j * 11.4
        k.grid(tone("ce_shed", 0xB8BCBA, 0.7), [[(x, 9.1, z - 5.2), (x, 12, z), (x, 9.1, z + 5.2)] for x in (-119, -46)], angle=10)
    for y0, y1, r in ((23, 88, 13), (88, 101, 11.4), (101, 116, 9.6)):
        n = 7 if r > 12 else 5
        for ax, az in SIDES:
            G = facing(22 + ax * r, az * r, ax, az)
            if r > 12:
                k.panels(cream, lambda u, v, d: G(mix(-r + 2.6, r - 2.6, u), mix(y0, y1, v), d - 0.5), n, 18, (0.22, 0.2), 0.4, pane)
                for i in range(n + 1):
                    k.box(trim, (0.8, y1 - y0, 0.8), (mix(-r + 2.6, r - 2.6, i / n), y0, -0.1), G)
            else:
                k.poly(cream, G(-r, y0), G(r, y0), G(r, y1), G(-r, y1))
            for e in (-1, 1):
                k.box(cream, (2.8, y1 - y0, 0.8), (e * (r - 1.3), y0, -0.3), G)
            ledge(k, trim, G, -r, r, y1 - 0.5, 0.9, 0.7)
            if r == 9.6 or r == 11.4:
                pass
        k.poly(trim, *[(22 + x, y1, z) for x, z in ((-r, -r), (r, -r), (r, r), (-r, r))])
    for ax, az in SIDES:
        G = facing(22 + ax * 9.6, az * 9.6, ax, az)
        k.poly(dial, *disc(G, 5.4, 0.25, 0, 108.4, 32))
        k.grid(hand, [disc(G, r, 0.4, 0, 108.4, 32) for r in (5.7, 5.3)], True)
        for i in range(12):
            t = TAU * i / 12
            k.pipe(hand, [G(math.cos(t) * q, 108.4 + math.sin(t) * q, 0.4) for q in (4.3, 5.0)], 0.18, 4)
        k.pipe(hand, [G(0, 108.4, 0.5), G(-2.0, 110.8, 0.5)], 0.26, 4)
        k.pipe(hand, [G(0, 108.4, 0.55), G(1.2, 104.4, 0.55)], 0.18, 4)
    k.box(cream, (12, 6, 12), (22, 116, 0), None, 0.8)
    k.box(trim, (7, 6, 7), (22, 122, 0), None, 0.7)
    k.pipe(trim, [(22, 128, 0), (22, 136, 0)], 0.3, 5)
    return k.node("central-do-brasil", 9.0, 0.45, 10)


def petrobras():
    # The oil company's head office, 1973: a cube of 27 storeys with whole gardens cut out of its sides.
    k = Kit()
    steel, fin, pane, dark, leaf = tone("pe_steel", 0xA99F90), tone("pe_fin", 0x8E8577), glass(0x3A474C), tone("pe_dark", 0x2E3031), tone("pe_leaf", 0x51763F)
    R, top, y0 = 37.0, 108.0, 9.0
    k.box(dark, (30, y0, 30), (0, 0, 0))
    for sx in (-1, 0, 1):
        for sz in (-1, 0, 1):
            k.box(steel, (5, y0, 5), (sx * 31, 0, sz * 31))
    floors = 25
    h = (top - y0) / floors
    # Which cells of its three by five face are open: a garden, two bays wide, stepping from side to side.
    holes = {(0, 1), (2, 1), (1, 2), (0, 3), (2, 3)}
    for q, (ax, az) in enumerate(SIDES):
        F = facing(ax * R, az * R, ax, az)
        for i in range(3):
            for j in range(5):
                a, b = mix(-R, R, i / 3), mix(-R, R, (i + 1) / 3)
                c, d = y0 + j * (top - y0) / 5, y0 + (j + 1) * (top - y0) / 5
                if ((i + q) % 3, j) in holes:
                    k.box(dark, (b - a, d - c, 0.4), ((a + b) / 2, c, -11.5), F)
                    k.box(steel, (b - a, 0.8, 11), ((a + b) / 2, c, -5.6), F)
                    for s in (a, b):
                        k.box(steel, (0.6, d - c, 11), (s, c, -5.6), F)
                    for t in range(5):
                        k.ball(leaf, 2.0, F(mix(a + 3, b - 3, t / 4), c + 2.4, -2.8 - (t % 2) * 3), (1, 1.1, 1), 7, 5)
                    k.box(steel, (b - a, 0.7, 0.7), ((a + b) / 2, d - 0.7, -0.4), F)
                else:
                    k.panels(steel, lambda u, v, w, a=a, b=b, c=c, d=d: F(mix(a, b, u), mix(c, d, v), w), 8, 5, (0.09, 0.14), 0.7, pane)
                    for t in range(9):
                        k.box(fin, (0.24, d - c, 0.9), (mix(a, b, t / 8), c, 0.3), F)
        for j in range(6):
            k.box(steel, (2 * R + 1, 1.0, 1.1), (0, y0 + j * (top - y0) / 5 - 0.5, 0.2), F)
    k.poly(tone("roof", 0x9C978E), (-R, top, -R), (R, top, -R), (R, top, R), (-R, top, R))
    k.poly(dark, (-R, y0, -R), (R, y0, -R), (R, y0, R), (-R, y0, R))
    k.box(steel, (24, 4, 24), (0, top, 0))
    return k.node("petrobras", 10.0, 0.45, 8)


def biblioteca_nacional():
    # The National Library, 1910: iron and stone behind a temple front of six columns.
    k = Kit()
    stone, trim, pane, copper = tone("bn_stone", 0xE3D9C2), tone("bn_trim", 0xF0E9D8), glass(0x3C484E), tone("bn_cop", 0x7C9A8C, 0.7)
    rows = [(0, 5.6, "sq"), (5.6, 11.8, "arch"), (11.8, 17, "sq"), (17, 21.6, "sq")]
    mass(k, stone, trim, pane, (-29, 22, -46, 46), rows, 4.8, 0.42, 0.5, tone("roof", 0x9C978E), 1.5, (5.6, 21, 0.3))
    F = facing(22, 0, 1, 0)
    mass(k, stone, trim, pane, (14, 23.4, -14, 14), rows, 4.6, 0.42, 0.5, None, 0)
    G = lambda s, y, d=0.0: F(s, y, d + 1.4)  # noqa: E731
    portico(k, trim, G, 13.5, 6, 5.4, 18.6, 6, 0.85, 2.4, 9, 5.4, stone)
    for e in (-1, 1):
        mass(k, stone, trim, pane, (15, 24, e * 40 - 6, e * 40 + 6), rows, 4, 0.42, 0.5, None, 0, (5.6, 21, 0.3))
        cupola(k, copper, (19.5, e * 40), 5.4, 22.6, 4.6, 8, trim, 2.2, trim, 20)
    drum(k, stone, trim, pane, (0, 0), 9, 22, 26, 12)
    cupola(k, copper, (0, 0), 9, 26.4, 6.2, 12, trim, 3.4, trim, 28)
    return k.node("biblioteca-nacional", 6.0, 0.45, 12)


def sambadromo():
    # The arch at the end of the parade, 1984: Niemeyer's thin concrete M, 25 m high, over the square the samba schools end in.
    k = Kit()
    white, tail = tone("sa_white", 0xF4F2EC, 0.7), tone("sa_dark", 0xD5D1C7)
    n = 14
    def leg(e):
        line = [(e * (1.2 + 20 * (1 - math.cos(math.pi * i / n)) / 2 * 1.0), 25 * math.sin(math.pi * i / n) ** 0.62) for i in range(n + 1)]
        return line
    for e in (-1, 1):
        pts = leg(e)
        rows = []
        for i, (z, y) in enumerate(pts):
            w = mix(2.8, 1.1, math.sin(math.pi * i / n))
            t = 1.0
            a = pts[min(n, i + 1)]
            b = pts[max(0, i - 1)]
            dz, dy = a[0] - b[0], a[1] - b[1]
            q = math.hypot(dz, dy)
            nz, ny = -dy / q * t / 2, dz / q * t / 2
            rows.append([(-w / 2, y + ny, z + nz), (w / 2, y + ny, z + nz), (w / 2, y - ny, z - nz), (-w / 2, y - ny, z - nz)])
        k.grid(white, rows, True, 30)
    k.box(white, (2.4, 1.2, 4.4), (0, 0, 0))
    # The slab hung between, and the stage under it.
    k.box(tail, (0.8, 0.8, 30), (0, 12.0, 0))
    k.box(tail, (16, 1.1, 40), (-10, 0, 0))
    return k.node("sambadromo", 5.0, 0.5, 14)


def rio_star():
    # The wheel by the harbour, 2019: 88 m high, white, 54 cabins.
    k = Kit()
    white, cabin, lit = tone("rs_white", 0xF2F4F4, 0.45), glass(0x4C6F86), mat("am_rs_lit", 0xBFE4FF, 0.4, 0, 0x8FD0FF, 0.5)
    R, H = 40.0, 46.0
    for z in (-2.2, 2.2):
        for r, w in ((R, 0.38), (R - 3.2, 0.26)):
            k.pipe(white, [(math.cos(TAU * i / 72) * r, H + math.sin(TAU * i / 72) * r, z) for i in range(73)], w, 5, caps=False)
        for i in range(36):
            a, b = TAU * i / 36, TAU * (i + 0.5) / 36
            k.pipe(white, [(math.cos(a) * R, H + math.sin(a) * R, z), (math.cos(b) * (R - 3.2), H + math.sin(b) * (R - 3.2), z)], 0.14, 3, caps=False)
            k.pipe(white, [(math.cos(b) * (R - 3.2), H + math.sin(b) * (R - 3.2), z), (0, H, z * 0.8)], 0.07, 3, caps=False)
    k.pipe(lit, [(math.cos(TAU * i / 72) * (R + 0.3), H + math.sin(TAU * i / 72) * (R + 0.3), 0) for i in range(73)], 0.16, 4, caps=False)
    for i in range(54):
        t = TAU * i / 54
        x, y = math.cos(t) * (R + 0.4), H + math.sin(t) * (R + 0.4)
        k.pipe(white, [(math.cos(t) * R, H + math.sin(t) * R, -2.2), (math.cos(t) * R, H + math.sin(t) * R, 2.2)], 0.12, 4, caps=False)
        k.box(cabin, (1.7, 1.9, 2.2), (x, y - 2.3, 0))
        k.box(white, (1.8, 0.22, 2.3), (x, y - 0.45, 0))
        k.box(white, (1.8, 0.4, 2.3), (x, y - 2.6, 0))
    k.pipe(white, [(0, H, -5), (0, H, 5)], 1.6, 12)
    for e in (-1, 1):
        for sx in (-1, 1):
            k.pipe(white, [(0, H, e * 4.4), (sx * 15, 0, e * 10)], [0.7, 1.0], 8)
        k.pipe(white, [(-8, H * 0.47, e * 7.4), (8, H * 0.47, e * 7.4)], 0.4, 6)
    k.box(tone("rs_deck", 0xB9BBB8), (44, 1.4, 24), (0, 0, 0))
    k.box(white, (30, 3.6, 5), (0, 1.4, 9.6))
    return k.node("rio-star", 8.0, 0.55, 8)


def mac_niteroi():
    # Niemeyer's museum across the bay, 1996: a white saucer 50 m across on one stalk, a red ramp winding up to it.
    k = Kit()
    white, pane, red, pool = tone("mac_white", 0xF6F5F0, 0.55), glass(0x2C3A42), tone("mac_red", 0xC2402F, 0.7), mat("am_pool", 0x4E8C93, 0.12, 0.2)
    k.turned(pool, [(17, 0.3), (0.1, 0.3)], 40)
    k.turned(white, [(17.6, 0), (17.6, 0.6), (17, 0.6)], 40, angle=25)
    k.turned(white, [(4.6, 0), (4.5, 3), (5.4, 5), (10, 6.6), (18.6, 8.8)], 56, angle=50)
    k.turned(pane, [(18.6, 8.8), (21.2, 11.2)], 56, angle=50)
    k.turned(white, [(21.0, 11.2), (24.4, 14.6), (24.8, 15.4), (24.4, 16.0), (20, 16.2), (0.1, 16.8)], 56, angle=50)
    for i in range(28):
        t = TAU * i / 28
        k.pipe(white, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in ((18.7, 8.8), (21.3, 11.3))], 0.12, 4)
    # The ramp: out, round and back.
    line = []
    for i in range(41):
        q = i / 40
        t = math.pi * (0.1 + 1.75 * q)
        r = 14 + 22 * math.sin(math.pi * min(1, q * 1.05)) ** 0.8
        line.append((math.cos(t) * r + 14 * (1 - q) ** 2, 0.1 + 9.6 * max(0, (q - 0.05) / 0.95) ** 0.9, math.sin(t) * r))
    left, right = [], []
    for i, p in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(40, i + 1)]
        dx, dz = b[0] - a[0], b[2] - a[2]
        q = math.hypot(dx, dz) or 1
        left.append((p[0] - dz / q * 1.9, p[1], p[2] + dx / q * 1.9))
        right.append((p[0] + dz / q * 1.9, p[1], p[2] - dx / q * 1.9))
    k.grid(red, [left, right], angle=60)
    for side in (left, right):
        k.grid(white, [[(x, y - 0.8, z) for x, y, z in side], [(x, y + 1.0, z) for x, y, z in side]], angle=60)
    return k.node("mac-niteroi", 7.0, 0.55, 14)


def ilha_fiscal():
    # The green palace on its island, 1889: a customs post dressed as a Gothic castle, where the empire held its last ball.
    k = Kit()
    green, trim, pane = tone("if_green", 0x9CC4B0), tone("if_trim", 0xEFE9DA), glass(0x3E4B52)
    roof = tone("if_roof", 0x6F7F78, 0.7)
    from india import battlements, spire
    rows = [(0, 6, "arch"), (6, 11.4, "arch")]
    mass(k, green, trim, pane, (-9, 9, -31, 31), rows, 4.4, 0.4, 0.4, roof, 0)
    mass(k, green, trim, pane, (-11, 11, -8, 8), [(0, 6, "door"), (6, 13.4, "arch")], 5.2, 0.42, 0.5, roof, 0)
    for ax, az in SIDES:
        F = facing(ax * 9, az * 31, ax, az)
        battlements(k, trim, F, -(31 if ax else 9), 31 if ax else 9, 11.5, 0.9, 1.2)
        F = facing(ax * 11, az * 8, ax, az)
        battlements(k, trim, F, -(8 if ax else 11), 8 if ax else 11, 13.5, 0.9, 1.2)
    y = spire(k, green, trim, (0, 0), 3.8, 13, [(8, 1), (7, 0.92)], "spire", pane, 4, roof)
    for sx in (-1, 1):
        for sz in (-1, 1):
            spire(k, green, trim, (sx * 9, sz * 31), 1.5, 0, [(12.5, 1), (4, 1)], "spire", pane, 8, roof)
            k.turned(trim, [(0.4, y - 0.5), (0.4, y + 1.5), (0.03, y + 4)], 6, (sx * 3.5, 0, sz * 3.5))
    k.box(trim, (34, 0.7, 76), (0, 0, 0))
    for e in (-1, 1):
        for i in range(4):
            x, z = e * 14, mix(-28, 28, i / 3)
            k.pipe(tone("palm_trunk", 0xA89F8E), [(x, 0, z), (x, 11, z)], [0.36, 0.26], 6)
            for j in range(9):
                t = TAU * j / 9
                k.add(tone("palm_leaf", 0x4F7A3A), [(x, 11, z), (x + math.cos(t - 0.16) * 2.2, 12.1, z + math.sin(t - 0.16) * 2.2), (x + math.cos(t) * 4.0, 10.4, z + math.sin(t) * 4.0), (x + math.cos(t + 0.16) * 2.2, 12.1, z + math.sin(t + 0.16) * 2.2)], [(0, 1, 2, 3)], 60)
    return k.node("ilha-fiscal", 5.0, 0.48, 12)


def sugarloaf_cable():
    # The station on Morro da Urca, the two cables to the Sugarloaf's top, 750 m on and 176 up, and a car on each.
    k = Kit()
    white, pane, steel, red = tone("sc_white", 0xEDEBE4), glass(0x3C5866), tone("sc_steel", 0x3A3D40, 0.5, 0.4), tone("sc_red", 0xC7392F)
    X, Y = 742.0, 176.0
    for x, y, s in ((0, 0, 1), (X, Y, -1)):
        k.box(white, (22, 1.2, 20), (x - s * 6, y, 0))
        k.box(pane, (18, 5, 16), (x - s * 7, y + 1.2, 0))
        k.box(white, (24, 1.0, 21), (x - s * 6, y + 6.2, 0))
        k.box(white, (8, 7.5, 3), (x + s * 2, y, 7))
        k.box(white, (8, 7.5, 3), (x + s * 2, y, -7))
    sag = 20
    def line(q):
        return mix(2, X - 2, q), mix(8, Y + 8, q) - sag * 4 * q * (1 - q)
    for z in (-4.6, 4.6):
        for o in (-0.55, 0.55):
            k.pipe(steel, [(*line(i / 26), z + o) for i in range(27)], 0.11, 3, caps=False)
    for z, q in ((-4.6, 0.36), (4.6, 0.64)):
        x, y = line(q)
        k.pipe(steel, [(x, y, z), (x, y - 3.0, z)], 0.16, 4)
        k.box(steel, (3.4, 0.5, 1.5), (x, y - 0.2, z))
        rows = [[(x + dx * a, y - 6.2 + h, z + dz * a * 0.62) for dx, dz in ((-3.2, -2.4), (3.2, -2.4), (3.9, 0), (3.2, 2.4), (-3.2, 2.4), (-3.9, 0))] for h, a in ((0, 0.72), (0.7, 1.0))]
        k.grid(white, rows, True, 20, True)
        k.grid(pane, [rows[1], [(px, y - 3.7, pz) for px, _, pz in rows[1]]], True, 20)
        k.grid(white, [[(px, y - 3.7, pz) for px, _, pz in rows[1]], [(mix(x, px, 0.8), y - 3.1, mix(z, pz, 0.8)) for px, _, pz in rows[1]]], True, 20, True)
        k.box(red, (6.4, 0.25, 0.06), (x, y - 5.4, z + 1.55))
    return k.node("sugarloaf-cable", 5.0, 0.6, 8)


def posto():
    # A lifeguard post on the sand: a white concrete mushroom with its number, and the flags along the beach.
    k = Kit()
    white, blue, dark, red = tone("po_white", 0xF4F2EA), tone("po_blue", 0x2E6FB5), tone("po_dark", 0x39464E), tone("po_red", 0xC93A30)
    k.box(white, (5.2, 2.9, 4.4), (0, 0, 0))
    k.box(blue, (5.24, 0.6, 4.44), (0, 1.9, 0))
    k.box(dark, (1.2, 2.1, 0.1), (-1.2, 0, 2.2))
    k.box(white, (1.6, 4.8, 1.6), (0, 2.9, 0))
    k.turned(white, [(0.8, 6.2), (3.2, 7.3), (3.2, 7.6), (0.1, 7.6)], 20, angle=30)
    k.turned(dark, [(2.2, 7.6), (2.2, 9.2)], 12)
    for i in range(8):
        t = TAU * i / 8
        k.pipe(white, [(math.cos(t) * 2.4, 7.6, math.sin(t) * 2.4), (math.cos(t) * 2.4, 9.6, math.sin(t) * 2.4)], 0.09, 4)
    k.turned(white, [(3.0, 9.6), (3.2, 9.9), (0.1, 10.5)], 20, angle=30)
    k.pipe(white, [(0, 10.4, 0), (0, 14, 0)], 0.06, 4)
    k.box(red, (1.7, 1.1, 0.05), (0.9, 12.7, 0))
    for e in (-1, 1):
        for j, c in enumerate((red, tone("po_yel", 0xF2C530), blue)):
            x, z = e * (7 + j * 3.6), 4 - j * 1.6
            k.pipe(white, [(x, 0, z), (x, 2.2, z)], 0.05, 4)
            k.turned(c, [(1.5, 1.9), (0.8, 2.5), (0.03, 2.75)], 10, (x, 0, z), angle=60)
            k.turned(white, [(1.52, 1.86), (1.52, 1.95), (1.1, 2.26)], 10, (x, 0, z), angle=60) if j == 0 else None
    return k.node("posto", 3.0, 0.5, 16)


def tribune(k, x0, x1, e, near, far, top, boxes=True):
    # One side's stand: stepped rows up and away from the avenue on slanting concrete ribs, boxes with awnings under them.
    raw, pale, dark, rail, awning = tone("sm_raw", 0xC9C4B8, 0.9), tone("sm_white", 0xEFEDE6, 0.8), tone("sm_dark", 0x4B4A47), tone("sm_rail", 0x9FA5A6, 0.5), tone("sm_awning", 0x2F6FB0, 0.8)
    rows, foot = 15, 3.6 if boxes else 1.2
    deep, rise = (far - near) / rows, (top - foot) / rows
    P = lambda x, y, z: (x, y, e * z)
    def quad(m, *pts):
        k.poly(m, *(pts if e > 0 else pts[::-1]))
    for i in range(rows):
        z, y = near + i * deep, foot + (i + 1) * rise
        quad(raw if i % 2 else pale, P(x0, y, z), P(x0, y, z + deep), P(x1, y, z + deep), P(x1, y, z))
        quad(raw, P(x0, y - rise, z), P(x0, y, z), P(x1, y, z), P(x1, y - rise, z))
    # Under and behind: the slab's belly and its back edge.
    quad(raw, P(x0, foot - 0.7, near), P(x1, foot - 0.7, near), P(x1, top - 0.9, far), P(x0, top - 0.9, far))
    quad(pale, P(x0, top - 0.9, far), P(x1, top - 0.9, far), P(x1, top + 1.1, far), P(x0, top + 1.1, far))
    quad(pale, P(x0, top + 1.1, far - 0.25), P(x0, top + 1.1, far), P(x1, top + 1.1, far), P(x1, top + 1.1, far - 0.25))
    quad(pale, P(x0, top, far - 0.25), P(x0, top + 1.1, far - 0.25), P(x1, top + 1.1, far - 0.25), P(x1, top, far - 0.25))
    for x in (x0, x1):
        side = [P(x, foot - 0.7, near), P(x, foot + 0.4, near), P(x, top + 0.5, far), P(x, top - 0.9, far)]
        k.poly(pale, *side)
        k.poly(pale, *side[::-1])
    n = max(2, round((x1 - x0) / 7.5))
    for i in range(n + 1):
        x = x0 + 0.4 + (x1 - x0 - 0.8) * i / n
        for z, y in ((near + (far - near) * 0.42, foot + (top - foot) * 0.42 - 0.8), (far - 1.4, top - 1.6)):
            k.box(raw, (0.55, y, 0.9), (x, 0, e * z))
        k.pipe(rail, [P(x, foot, near), P(x, foot + 1.0, near)], 0.04, 4)
    k.pipe(rail, [P(x0, foot + 1.0, near), P(x1, foot + 1.0, near)], 0.05, 4)
    # Stairs up through the rows, and what's shut in under the seats.
    for i in range(1, max(2, n // 2)):
        x = x0 + (x1 - x0) * i / max(2, n // 2)
        quad(dark, P(x - 0.6, foot + rise + 0.03, near), P(x - 0.6, top + 0.03 , far - deep), P(x + 0.6, top + 0.03, far - deep), P(x + 0.6, foot + rise + 0.03, near))
    k.box(dark, (x1 - x0 - 1, foot - 0.7, 0.3), ((x0 + x1) / 2, 0, e * (near + 5)))
    if boxes:
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            k.box(pale, (0.2, 2.9, 4.6), (a + 0.1, 0, e * (near + 2.6)))
            k.box(pale, (b - a, 1.0, 0.18), ((a + b) / 2, 0, e * (near + 0.2)))
            quad(awning if i % 2 else pale, P(a, 2.2, near - 1.3), P(a, 2.9, near), P(b, 2.9, near), P(b, 2.2, near - 1.3))


def setor():
    # Sixty metres of the avenue's stands, both sides.
    k = Kit()
    for e in (-1, 1):
        tribune(k, -28.5, 28.5, e, 19, 38, 17)
    return k.node("sambadromo-setor", 4.0, 0.5, 12)


def praca():
    # The stands set further back round the square where the parade ends.
    k = Kit()
    for e in (-1, 1):
        tribune(k, -58, 58, e, 45, 71, 15, False)
    return k.node("sambadromo-praca", 4.0, 0.5, 12)


BUILD = {"sambadromo-setor": setor, "sambadromo-praca": praca, "theatro-municipal": theatro_municipal, "arcos-da-lapa": arcos_da_lapa, "museu-do-amanha": museu_do_amanha, "catedral-rio": catedral_rio, "candelaria": candelaria, "maracana": maracana, "copacabana-palace": copacabana_palace,
         "central-do-brasil": central_do_brasil, "petrobras": petrobras, "biblioteca-nacional": biblioteca_nacional, "sambadromo": sambadromo, "rio-star": rio_star, "mac-niteroi": mac_niteroi, "ilha-fiscal": ilha_fiscal, "sugarloaf-cable": sugarloaf_cable, "posto": posto}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

"""Honolulu's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=honolulu bl/bin/python scripts/blender/honolulu.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, cupola, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, portico, rail, statue, tone  # noqa: E402
from montreal import dial, gable, lancet, pinnacle  # noqa: E402
from north import hawaii, laid  # noqa: E402
from towers import banded, ccw, fins, prism  # noqa: E402


def arcade(k, m, trim, F, s0, s1, y0, y1, n, deep, half=0.36, back=None, foot=0.0):
    """An open gallery of round arches before a wall, its floor and its ceiling."""
    w = (s1 - s0) / n
    G = lambda s, y, d=0.0: F(s, y, d + deep)  # noqa: E731
    for i in range(n):
        a = s0 + i * w
        q = w * half
        k.arch(m, G, a, a + w, y0, y1, a + w / 2, q, max(y0 + 0.6, y1 - 0.7 - q), y0 + foot, 0.6, 8, (0.25, 0.12))
    k.poly(trim, F(s0, y1, 0), F(s0, y1, deep), F(s1, y1, deep), F(s1, y1, 0))
    k.poly(m, F(s0, y1 - 0.02, 0), F(s1, y1 - 0.02, 0), F(s1, y1 - 0.02, deep), F(s0, y1 - 0.02, deep))
    if back:
        for i in range(n):
            s = s0 + (i + 0.5) * w
            k.box(back, (w * 0.42, (y1 - y0) * 0.66, 0.1), (s, y0 + 0.1, 0.02), F)


def iolani():
    # Iolani Palace, 1882: the king's and queen's house, two floors of open galleries on iron columns, square towers at the corners and the middle.
    k = Kit()
    stone, trim, pane, slate, gold, dark = tone("io_stone", 0xD2C6AC), tone("io_trim", 0xE8DFC9), glass(0x55606A), tone("io_slate", 0x6E7278), tone("io_shutter", 0xC99A45), tone("io_dark", 0x4B4A48)
    hx, hz = 11.4, 16.6
    mass(k, stone, trim, pane, (-hx, hx, -hz, hz), [(0, 3, "blank"), (3, 8.8, "arch"), (8.8, 14.4, "arch")], 3.8, 0.36, 0.3, slate, 0.6)
    hipped(k, slate, (-hx, hx, -hz, hz), 15, 18.4, 7, dark)
    for ax, az in SIDES:
        half, at = (hz, hx) if ax else (hx, hz)
        F = facing(ax * at, az * at, ax, az)
        d = 4.2
        k.box(stone, (2 * half, 3, d), (0, 0, d / 2), F)
        n = 10 if ax else 6
        for y0, y1 in ((3, 8.6), (8.8, 14.2)):
            k.box(trim, (2 * half + 1, 0.5, d + 0.5), (0, y1 - 0.2, d / 2), F)
            for i in range(n + 1):
                s = mix(-half + 1, half - 1, i / n)
                for e in ((-0.32, 0.32) if i % 2 == 0 else (0,)):
                    k.column(trim, F, s + e, d - 0.5, y0, y1 - 0.2, 0.2, 7)
            rail(k, trim, F, -half, half, y0, 1.0, d=d - 0.35, step=0.8)
        k.poly(slate, F(-half, 14.7, d + 0.4), F(half, 14.7, d + 0.4), F(half - 1, 15.6, 0), F(-half + 1, 15.6, 0))
        for i in range(2 * n + 1):
            k.box(trim, (0.3, 0.7, 0.5), (mix(-half, half, i / (2 * n)), 13.7, d + 0.3), F)
    # The towers: four at the corners, one in the middle of the front and the back.
    for x, z, w, top in [(a * 13.6, b * 18.8, 2.9, 17) for a in (-1, 1) for b in (-1, 1)] + [(13.4, 0, 4.2, 20.2), (-13.4, 0, 4.2, 20.2)]:
        big = w > 4
        for ax, az in SIDES:
            F = facing(x + ax * w, z + az * w, ax, az)
            k.poly(stone, F(-w, 0), F(w, 0), F(w, top), F(-w, top))
            for e in (-1, 1):
                for i in range(int(top / 0.9)):
                    k.box(trim, (0.9 if i % 2 else 0.6, 0.62, 0.2), (e * (w - 0.35), 0.1 + i * 0.9, 0.03), F)
            for y in (3, 8.7, 14.3, top - 0.4):
                ledge(k, trim, F, -w - 0.3, w + 0.3, y, 0.45, 0.5)
            if big:
                for y, h in ((8.9 + 5.9, 3.6),):
                    for s in (-2.4, -0.8, 0.8, 2.4):
                        laid(k, trim, lambda a, b, d=0.0, F=F: F(a, b, d + 0.12), s - 0.75, s + 0.75, y, y + h, s, 0.5, y + h - 1.1, y + 0.6, 0.2, 6, None, pane, lift=0.12)
                for y in (3.2, 9):
                    laid(k, trim, lambda a, b, d=0.0, F=F: F(a, b, d + 0.14), -2, 2, y, y + 4.8, 0, 1.4, y + 2.9, y, 0.3, 8, (0.3, 0.2), dark, lift=0.14)
            else:
                for y in (4, 9.8):
                    laid(k, trim, lambda a, b, d=0.0, F=F: F(a, b, d + 0.12), -1.3, 1.3, y, y + 3.8, 0, 0.75, y + 2.4, y + 0.3, 0.2, 7, (0.25, 0.18), gold, lift=0.12)
        # Steep concave roof, a round window in each side, iron along the top.
        q = w + 0.2
        k.turned(slate, [(q * 1.414, top), (q * 1.414 * 0.84, top + w * 0.36), (q * 1.414 * 0.74, top + w * 0.86)], 4, (x, 0, z), turn=TAU / 8, angle=20)
        y = top + w * 0.86
        r = q * 0.74
        k.poly(slate, (x - r, y, z - r), (x + r, y, z - r), (x + r, y, z + r), (x - r, y, z + r))
        for ax, az in SIDES:
            F = facing(x + ax * w * 0.9, z + az * w * 0.9, ax, az)
            c = [F(math.cos(TAU * i / 14) * w * 0.3, top + w * 0.36 + math.sin(TAU * i / 14) * w * 0.3, 0.25) for i in range(14)]
            k.pipe(trim, c + c[:1], w * 0.07, 5)
            k.poly(dark, *c)
            E = facing(x + ax * r, z + az * r, ax, az)
            for i in range(7):
                k.box(dark, (0.07, 0.75, 0.07), (mix(-r, r, i / 6), y, 0), E)
            k.box(dark, (2 * r, 0.08, 0.08), (0, y + 0.5, 0), E)
        if big:
            k.pipe(trim, [(x, y, z), (x, y + 9, z)], 0.09, 5)
    for e in (-1, 1):
        F = facing(e * 15.8, 0, e, 0)
        for i in range(12):
            k.box(trim, (10.5 - 0.1 * i, 0.26, 0.5), (0, 0.25 * i, 6 - 0.45 * i), F)
        for s in (-5.8, 5.8):
            k.box(stone, (1.1, 3.2, 6), (s, 0, 3), F)
            k.pipe(dark, [F(s, 3.2, 5), F(s, 5.6, 5)], 0.09, 5)
            k.ball(tone("io_lamp", 0xFFF6DC, 0.3), 0.36, F(s, 5.9, 5), segs=8, rings=5)
    hawaii(k, (13.4, 23.8, 0), 9)
    return k.node("iolani-palace", 5.0, 0.46, 12)


def bandstand():
    # The bandstand in the palace grounds, 1883: eight sides, a green copper dome like a crown with the arms round it.
    k = Kit()
    white, buff, copper, arms, dark = tone("bs_white", 0xEDE9DD), tone("bs_buff", 0xD9BE95), tone("bs_copper", 0xA9B5A2, 0.7), tone("bs_arms", 0xB7584A), tone("bs_dark", 0x57544D)
    k.turned(buff, [(6.6, 0), (6.6, 1.5), (6.9, 1.6), (6.9, 1.9), (0, 1.9)], 8, turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * i / 8 + TAU / 16
        k.pipe(white, [(math.cos(t) * 6.2, 1.9, math.sin(t) * 6.2), (math.cos(t) * 6.2, 6.4, math.sin(t) * 6.2)], 0.26, 8)
        u = TAU * i / 8
        F = facing(math.cos(u) * 5.75, math.sin(u) * 5.75, math.cos(u), math.sin(u))
        if i:
            rail(k, white, F, -2.3, 2.3, 1.9, 1.0, step=0.5)
        laid(k, dark, facing(math.cos(u) * 6.12, math.sin(u) * 6.12, math.cos(u), math.sin(u)), -1.1, 1.1, 0.2, 1.4, 0, 0.8, 0.5, 0.3, 0.1, 8, None, dark)
        S = facing(math.cos(u) * 6.3, math.sin(u) * 6.3, math.cos(u), math.sin(u))
        k.poly(white, S(-1.25, 7.0, 0.25), S(1.25, 7.0, 0.25), S(1.25, 8.4, 0.0), S(0.7, 9.1, -0.2), S(0, 9.4, -0.3), S(-0.7, 9.1, -0.2), S(-1.25, 8.4, 0.0))
        k.poly(arms, S(-0.7, 7.4, 0.32), S(0.7, 7.4, 0.32), S(0.62, 8.2, 0.12), S(0, 8.6, 0.02), S(-0.62, 8.2, 0.12))
    k.turned(white, [(6.0, 6.2), (6.8, 6.4), (7.0, 6.9), (6.7, 7.0)], 8, turn=TAU / 16, angle=20)
    k.turned(copper, [(6.7, 7.0), (6.5, 8.2), (5.6, 9.6), (4.2, 10.7), (2.5, 11.3), (1.6, 11.5)], 24, angle=50)
    k.turned(copper, [(1.9, 11.4), (1.7, 11.9), (0.8, 12.4), (0.25, 13.2), (0.05, 14.8)], 12, angle=40)
    k.poly(white, *[(math.cos(-TAU * i / 8 + TAU / 16) * 6, 6.3, math.sin(-TAU * i / 8 + TAU / 16) * 6) for i in range(8)])
    F = facing(6.3, 0, 1, 0)
    for i in range(7):
        k.box(buff, (3.2, 0.27, 0.42), (0, 0.27 * i, 2.7 - 0.4 * i), F)
    return k.node("iolani-bandstand", 3.0, 0.48, 14)


def capitol():
    # The State Capitol, 1969: concrete columns like palms round an open court, chambers like volcanoes, blue pools on every side.
    k = Kit()
    concrete, pale, dark, wood, water, tile = tone("sc_concrete", 0xC9BFAA), tone("sc_pale", 0xDAD1BD), tone("sc_dark", 0x3E3E3C), tone("sc_wood", 0x7D6248), tone("sc_water", 0x5FA3A8, 0.15), tone("sc_tile", 0x6FA7A6, 0.6)
    pane = glass(0x36414A)
    hx, hz = 38, 52
    # The pools, a wall round them, and the bridges across from each street.
    for a, b, c, d in ((-hx - 6, hx + 6, 14, hz + 6), (-hx - 6, hx + 6, -hz - 6, -14)):
        k.box(water, (b - a, 0.5, d - c), ((a + b) / 2, 0, (c + d) / 2))
        for x in (a, b):
            k.box(pale, (0.5, 1.5, d - c), (x, 0, (c + d) / 2))
        for z in (c, d):
            k.box(pale, (b - a, 1.5, 0.5), ((a + b) / 2, 0, z))
    k.box(pale, (2 * hx + 12, 0.6, 28), (0, 0, 0))
    k.box(tile, (17, 0.12, 17), (0, 0.6, 0))
    for e in (-1, 1):
        # A chamber: walls of lava rock leaning in as they rise.
        z = e * 31
        rows = [[(sx * a, y, z + sz * b) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for y, a, b in ((0.6, 23, 14.5), (8, 19, 12.6), (15, 13, 9))]
        k.grid(tone("sc_lava", 0x6A5B50), rows, True, 20)
        for i in range(17):
            for sx in (-1, 1):
                t = mix(-13.4, 13.4, i / 16)
                k.pipe(wood, [(sx * 23.2, 0.6, z + t), (sx * 19.2, 8, z + t * 0.87), (sx * 13.2, 15, z + t * 0.62)], 0.22, 4)
    # The columns, flaring into the floor above.
    for ax, az in SIDES:
        half, at = (hz, hx) if ax else (hx, hz)
        F = facing(ax * at, az * at, ax, az)
        n = 8 if ax else 6
        for i in range(n):
            s = mix(-half + 6, half - 6, i / (n - 1))
            rows = [[F(s + u * w, y, -4.4 + v * w) for u, v in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for y, w in ((0, 0.95), (11, 0.8), (14, 1.1), (16.4, 2.2), (17.8, 4.2))]
            k.grid(pale, rows, True, 40)
        # The office floors set back behind upright bars.
        G = facing(ax * (at - 9), az * (at - 9), ax, az)
        w = half - 9
        for y0, y1 in ((8.6, 12.6), (13, 17)):
            k.poly(pane, G(-w, y0), G(w, y0), G(w, y1), G(-w, y1))
            k.box(concrete, (2 * w + 1.4, 0.5, 1.2), (0, y0 - 0.5, 0.4), G)
            m = int(w * 2 / 1.5)
            for i in range(m + 1):
                k.box(wood, (0.16, y1 - y0, 0.4), (mix(-w, w, i / m), y0, 0.3), G)
        # The top floor, out over it all: a deep wall of blades on a flat slab.
        k.box(pale, (2 * half + 2.4, 1.0, 3), (0, 17.8, -0.6), F)
        k.box(pale, (2 * half + 3.6, 1.1, 4), (0, 24.6, -0.4), F)
        k.poly(dark, F(-half + 2, 18.8, -2), F(half - 2, 18.8, -2), F(half - 2, 24.6, -2), F(-half + 2, 24.6, -2))
        m = int(half * 2 / 2.1)
        for i in range(m + 1):
            k.box(pale, (0.32, 5.8, 2.4), (mix(-half, half, i / m), 18.8, -0.4), F)
        # Round the court.
        C = facing(-ax * -15 if ax else 0, -az * -15 if az else 0, -ax, -az)
        for y in (8.4, 13, 18, 24.6):
            k.box(pale, (30, 1.1, 1), (0, y, -0.3), C)
        for y in (9.5, 14, 19):
            k.poly(dark, C(-15, y, -1.6), C(15, y, -1.6), C(15, y + 3.6, -1.6), C(-15, y + 3.6, -1.6))
    for a, b, c, d in ((-hx, hx, 15, hz), (-hx, hx, -hz, -15), (15, hx, -15, 15), (-hx, -15, -15, 15)):
        k.box(concrete, (b - a, 0.4, d - c), ((a + b) / 2, 17.6, (c + d) / 2))
        k.box(tone("sc_roof", 0xB9B09D), (b - a, 0.4, d - c), ((a + b) / 2, 25.4, (c + d) / 2))
    # The crown: a sloped ring of louvres up to the open sky.
    rows = [[(sx * a, y, sz * b) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for y, a, b in ((25.8, 28, 38), (27, 28, 38), (30.6, 16, 17), (30.6, 15, 15), (25.8, 15, 15))]
    k.grid(pale, rows, True, 20)
    for i in range(20):
        t = mix(-1, 1, i / 19)
        for e in (-1, 1):
            k.pipe(concrete, [(e * 28, 27.2, t * 38), (e * 16, 30.8, t * 17)], 0.22, 4)
            k.pipe(concrete, [(t * 28, 27.2, e * 38), (t * 16, 30.8, e * 17)], 0.22, 4)
    # The state's seal hung over each way in, a plain bronze disc.
    for e in (-1, 1):
        F = facing(e * 30, 0, e, 0)
        k.poly(tone("sc_bronze", 0x7F8D84, 0.5, 0.4), *[F(math.cos(TAU * i / 28) * 2.3, 13 + math.sin(TAU * i / 28) * 2.3, 0.4) for i in range(28)])
        k.pipe(dark, [F(math.cos(TAU * i / 28) * 2.3, 13 + math.sin(TAU * i / 28) * 2.3, 0.4) for i in range(29)], 0.12, 4)
    return k.node("hawaii-capitol", 9.0, 0.46, 12, broad=True)


def aloha_tower():
    # Aloha Tower, 1926: ten floors and a dome, 56 m, clocks and ALOHA on all four sides, a mast that told ships the way in.
    k = Kit()
    white, trim, pane, green, dark = tone("at_white", 0xE9E6D8), tone("at_trim", 0xF4F1E6), glass(0x4A565E), tone("at_green", 0x8FA79A, 0.7), tone("at_dark", 0x3C403E)
    w = 5.9
    for ax, az in SIDES:
        F = facing(ax * w, az * w, ax, az)
        k.arch(white, F, -w, w, 0, 9.4, 0, 2.3, 5.4, 0, 1.4, 10, (0.5, 0.25), dark)
        ledge(k, trim, F, -w - 0.5, w + 0.5, 9.2, 0.8, 0.8)
        # Tall strips of windows between piers.
        k.poly(white, F(-w, 10), F(w, 10), F(w, 34), F(-w, 34))
        for s in (-2.1, 0, 2.1):
            for y in range(7):
                k.box(pane, (1.05, 2.3, 0.1), (s, 11 + y * 3.2, 0.02), F)
            k.box(trim, (0.3, 22.8, 0.3), (s - 1.05, 10.4, 0.05), F)
        k.box(trim, (0.3, 22.8, 0.3), (3.15, 10.4, 0.05), F)
        for e in (-1, 1):
            k.box(trim, (1.5, 25, 0.7), (e * (w - 0.7), 9.4, 0.12), F)
        ledge(k, trim, F, -w - 0.5, w + 0.5, 33.4, 0.8, 0.8)
        # The clock's storey, the word over it, a little balcony.
        G = facing(ax * 5.3, az * 5.3, ax, az)
        k.poly(white, G(-5.3, 34), G(5.3, 34), G(5.3, 43), G(-5.3, 43))
        dial(k, G, 0, 37.4, 1.9, 0.1)
        k.box(dark, (7.4, 1.6, 0.16), (0, 40.6, 0.02), G)
        # A L O H A
        for i, ch in enumerate("ALOHA"):
            s = (i - 2) * 1.35
            lines = {"A": [[(-0.4, 0), (0, 1.1), (0.4, 0)], [(-0.24, 0.4), (0.24, 0.4)]], "L": [[(-0.3, 1.1), (-0.3, 0), (0.35, 0)]], "O": [[(math.cos(TAU * j / 10) * 0.42, 0.55 + math.sin(TAU * j / 10) * 0.55) for j in range(11)]], "H": [[(-0.36, 0), (-0.36, 1.1)], [(0.36, 0), (0.36, 1.1)], [(-0.36, 0.55), (0.36, 0.55)]]}[ch]
            for line in lines:
                k.pipe(trim, [G(-s - a, 40.85 + b, 0.2) for a, b in line], 0.09, 4)
        k.box(trim, (8, 0.35, 1.2), (0, 34.4, 0.7), G)
        rail(k, trim, G, -3.9, 3.9, 34.7, 0.9, d=1.2, step=0.5)
        ledge(k, trim, G, -6, 6, 42.7, 0.7, 0.8)
        for e in (-1, 1):
            k.box(trim, (1.3, 9, 0.6), (e * 4.7, 34, 0.1), G)
            pinnacle(k, trim, G(e * 4.9, 43.4, -0.4), 0.55, 3)
        # The open lantern under the dome.
        H = facing(ax * 3.4, az * 3.4, ax, az)
        k.arch(white, H, -3.4, 3.4, 43.4, 49, 0, 1.4, 46.4, 43.6, 0.6, 8, (0.3, 0.2), dark)
        ledge(k, trim, H, -3.8, 3.8, 48.7, 0.5, 0.5)
    k.poly(white, (-6, 34, -6), (6, 34, -6), (6, 34, 6), (-6, 34, 6))
    k.poly(white, (-5.4, 43.3, -5.4), (5.4, 43.3, -5.4), (5.4, 43.3, 5.4), (-5.4, 43.3, 5.4))
    k.turned(green, [(4.2, 49.2), (3.7, 50.8), (2.6, 52.2), (1.3, 53), (0.8, 53.2), (0.8, 54.6), (0.2, 55.4)], 16, angle=45)
    k.pipe(tone("at_mast", 0xDAD8CE, 0.5), [(0, 55, 0), (0, 67, 0)], 0.16, 6, 0.08)
    for y, r in ((59, 3.2), (62.5, 2.2)):
        k.pipe(dark, [(0, y, -r), (0, y, r)], 0.09, 4)
        k.pipe(dark, [(-r, y, 0), (r, y, 0)], 0.09, 4)
    return k.node("aloha-tower", 4.0, 0.47, 14)


def kawaiahao():
    # Kawaiahao Church, 1842: fourteen thousand blocks of coral cut from the reef, a white porch, a square clock tower.
    k = Kit()
    coral, trim, pane, slate, door = tone("kw_coral", 0xB9AB92), tone("kw_trim", 0xEDE8DA), glass(0x3F4A52), tone("kw_slate", 0x7F7B73), tone("kw_door", 0xA56F32)
    x0, x1, hz = -22, 21, 12.6
    k.box(coral, (x1 - x0, 11.6, 2 * hz), ((x0 + x1) / 2, 0, 0))
    gable(k, slate, (x0 - 0.5, x1 + 0.4, -hz - 0.8, hz + 0.8), 11.5, 18.2, coral)
    blocks = tone("kw_block", 0xA8997F)
    for e in (-1, 1):
        F = facing((x0 + x1) / 2, e * hz, 0, e)
        ledge(k, trim, F, -21.6, 21.6, 11.2, 0.4, 0.5)
        for i in range(7):
            s = mix(-18, 18, i / 6)
            k.box(trim, (1.9, 2.6, 0.18), (s, 1.4, 0), F)
            k.box(pane, (1.5, 2.2, 0.1), (s, 1.6, 0.08), F)
            laid(k, trim, lambda a, b, d=0.0, F=F: F(a, b, d + 0.1), s - 1.3, s + 1.3, 5, 10.4, s, 0.95, 8.3, 5.4, 0.16, 8, None, pane, lift=0.1)
        for j in range(12):
            for i in range(14):
                if (i * 7 + j * 5) % 3 == 0:
                    k.box(blocks, (1.3, 0.62, 0.07), (-20 + i * 3 + (j % 2) * 1.2, 0.3 + j * 0.92, 0), F)
    F = facing(x1, 0, 1, 0)
    for e in (-1, 1):
        for y, h in ((1.6, 2.4), (6.4, 3.4)):
            laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.1), e * 9.2 - 1.3, e * 9.2 + 1.3, y - 0.4, y + h + 0.6, e * 9.2, 0.9, y + h - 0.8, y, 0.16, 8, None, pane, lift=0.1)
        k.poly(coral, F(e * 13.2, 11.4, 0.1), F(0, 18, 0.1), F(0, 11.4, 0.1))
    for j in range(16):
        for i in range(12):
            y = 0.3 + j * 0.92
            s = -11.4 + i * 2 + (j % 2)
            if (i * 5 + j * 7) % 3 == 0 and abs(s) < min(12, (18 - y) * 1.8) and abs(s) > 6.4:
                k.box(blocks, (1.3, 0.62, 0.07), (s, y, 0.1), F)
    for s, w in ((-3.6, 0.95), (0, 1.2), (3.6, 0.95)):
        laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.12), s - 1.7, s + 1.7, 1.8, 7, s, w, 4.6, 1.8, 0.2, 8, (0.2, 0.12), door, lift=0.12)
    laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.12), -1.3, 1.3, 7.4, 11, 0, 0.8, 9.4, 7.8, 0.2, 8, None, pane, lift=0.12)
    portico(k, trim, F, 6.2, 4.2, 1.8, 11.2, 4, 0.62, 1.1, 6)
    k.poly(trim, F(-7, 12.7, 4.4), F(7, 12.7, 4.4), F(4.4, 14, 0.2), F(-4.4, 14, 0.2))
    # The tower.
    for ax, az in SIDES:
        T = facing(15.6 + ax * 4, az * 4, ax, az)
        k.poly(coral, T(-4, 12), T(4, 12), T(4, 26.2), T(-4, 26.2))
        for e in (-1, 1):
            k.box(coral, (1, 14.2, 0.4), (e * 3.5, 12, 0.05), T)
        dial(k, T, 0, 18.4, 1.75, 0.15, 0x23262A)
        ledge(k, trim, T, -4.5, 4.5, 20.9, 0.5, 0.5)
        laid(k, trim, lambda a, b, d=0.0, T=T: T(a, b, d + 0.1), -1.5, 1.5, 21.4, 25.4, 0, 1, 23.6, 21.8, 0.2, 8, (0.2, 0.12), pane, lift=0.1)
        ledge(k, trim, T, -4.6, 4.6, 25.8, 0.5, 0.6)
        for i in range(5):
            k.box(coral, (1.1, 1.3, 0.6), (-3.8 + i * 1.9, 26.2, -0.2), T)
    k.poly(slate, (11.6, 26.2, -4), (19.6, 26.2, -4), (19.6, 26.2, 4), (11.6, 26.2, 4))
    return k.node("kawaiahao-church", 4.5, 0.46, 12)


def hale():
    # Honolulu Hale, the city hall, 1928: a white Spanish palace round a court, red tiles, three carved doors, a tower with eight sides.
    k = Kit()
    white, trim, tile, pane, dark = tone("hh_white", 0xEAE4D6), tone("hh_trim", 0xD9C9A8), tone("hh_tile", 0xB0573B), glass(0x3E474E), tone("hh_dark", 0x4A3526)
    def wing(box, top, rows, rise=3.4, bay=4.6, eave=1.2):
        mass(k, white, trim, pane, box, rows, bay, 0.3, 0.4, tile, 0)
        x0, x1, z0, z1 = box
        hipped(k, tile, (x0 - eave, x1 + eave, z0 - eave, z1 + eave), top, top + rise)
        k.poly(white, (x0 - eave, top - 0.05, z0 - eave), (x1 + eave, top - 0.05, z0 - eave), (x1 + eave, top - 0.05, z1 + eave), (x0 - eave, top - 0.05, z1 + eave))
    two = [(0, 5.4, "sq"), (5.4, 9.6, "sq")]
    three = [(0, 5, "sq"), (5, 9.4, "sq"), (9.4, 13.2, "sq")]
    wing((14, 32, -32, -14), 13.2, three)
    wing((14, 32, 12, 28), 13.2, three)
    wing((-33, -14, -21, 32), 13.2, three)
    wing((-14, 14, -21, -9), 13.2, three)
    wing((-14, 14, 16, 31), 13.2, three)
    # The hall over the court, a storey of small lights under its roof.
    wing((-14, 21, -10, 17), 17.4, [(0, 13.4, "blank"), (13.4, 17.4, "arch")], 4.4, 3.2)
    # The front between the wings: three great doors, a loggia over them.
    F = facing(27, -1, 1, 0)
    k.box(white, (26.4, 9.4, 8), (0, 0, -4), F)
    for s in (-7.6, 0, 7.6):
        laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.2), s - 2.6, s + 2.6, 0.4, 6.4, s, 1.7, 3.8, 0.6, 0.5, 10, (0.5, 0.3), dark, lift=0.2)
        for i in range(3):
            k.box(pane, (0.8, 1.7, 0.1), (s + (i - 1) * 1.5, 7, 0.02), F)
    k.poly(tile, F(-13.4, 9.4, 0.9), F(13.4, 9.4, 0.9), F(13.4, 12, -6), F(-13.4, 12, -6))
    for i in range(5):
        k.box(trim, (24 - i * 0.2, 0.16, 0.5), (0, 0.13 * i, 3.4 - i * 0.6), F)
    # The tower.
    at = (-4, -14)
    k.turned(white, [(5.6, 0), (5.6, 22), (5.2, 22.4), (5.2, 27.4)], 8, (at[0], 0, at[1]), turn=TAU / 16, angle=20)
    k.turned(trim, [(5.2, 27.2), (5.9, 27.6), (5.9, 28.1), (5.4, 28.2)], 8, (at[0], 0, at[1]), turn=TAU / 16, angle=20)
    k.turned(tile, [(5.7, 28.1), (0.1, 30.2)], 8, (at[0], 0, at[1]), turn=TAU / 16, angle=20)
    for i in range(8):
        u = TAU * i / 8
        T = facing(at[0] + math.cos(u) * 4.82, at[1] + math.sin(u) * 4.82, math.cos(u), math.sin(u))
        for s in (-0.8, 0.8):
            k.box(pane, (0.7, 2.0, 0.12), (s, 24, 0), T)
        T = facing(at[0] + math.cos(u) * 5.2, at[1] + math.sin(u) * 5.2, math.cos(u), math.sin(u))
        if i % 2 == 0:
            laid(k, trim, T, -1.2, 1.2, 17.4, 21.4, 0, 0.8, 19.6, 17.8, 0.1, 8, (0.2, 0.12), pane)
            k.box(trim, (2.4, 0.4, 1), (0, 17.2, 0.4), T)
    return k.node("honolulu-hale", 6.0, 0.46, 12)


def kamehameha(k, at, turn=1):
    """The king in his gold cloak and helmet, one hand out, a spear in the other, on a stone plinth (6 m in all)."""
    x, y, z = at
    gold, bronze, stone = tone("km_gold", 0xD8A93A, 0.45, 0.5), tone("km_bronze", 0x4A3A2E, 0.5, 0.4), tone("km_stone", 0xB8AFA0)
    k.box(stone, (3.4, 0.5, 3.4), (x, y, z))
    k.box(stone, (2.2, 2.3, 2.2), (x, y + 0.5, z), taper=0.92)
    y += 2.8
    for e in (-1, 1):
        k.pipe(bronze, [(x + 0.1, y, z + e * 0.2), (x, y + 0.8, z + e * 0.17), (x, y + 1.35, z + e * 0.13)], [0.12, 0.15, 0.17], 7)
    k.turned(bronze, [(0.26, y + 1.3), (0.3, y + 1.7), (0.34, y + 2.05), (0.14, y + 2.2), (0.13, y + 2.3)], 10, (x, 0, z), angle=60)
    k.ball(bronze, 0.19, (x + 0.02, y + 2.42, z), segs=9, rings=7)
    k.pipe(gold, [(x + 0.24, y + 2.5, z), (x + 0.1, y + 2.72, z), (x - 0.14, y + 2.72, z), (x - 0.28, y + 2.45, z)], [0.05, 0.1, 0.1, 0.05], 6)
    # The cloak, open at the front.
    k.turned(gold, [(0.78, y + 0.15), (0.6, y + 1.0), (0.46, y + 1.7), (0.36, y + 2.12), (0.16, y + 2.24)], 14, (x - 0.02, 0, z), a0=0.9, a1=TAU - 0.9, angle=60)
    k.turned(gold, [(0.3, y + 1.0), (0.33, y + 1.4)], 10, (x, 0, z), angle=60)
    k.pipe(bronze, [(x, y + 2.0, z + 0.34), (x + 0.4, y + 1.72, z + 0.5), (x + 0.86, y + 1.86, z + 0.42)], [0.12, 0.1, 0.07], 6)
    k.pipe(bronze, [(x, y + 2.0, z - 0.34), (x + 0.1, y + 1.66, z - 0.66), (x + 0.3, y + 1.9, z - 0.78)], [0.12, 0.1, 0.07], 6)
    k.pipe(gold, [(x + 0.3, y, z - 0.8), (x + 0.3, y + 3.5, z - 0.8)], 0.035, 5)


def aliiolani():
    # Aliiolani Hale, 1874: the kingdom's law courts, two floors of arches and columns, a clock tower, and the king's gold statue before it.
    k = Kit()
    cream, trim, pane, roof = tone("al_cream", 0xDACDAE), tone("al_trim", 0xEFE7D2), glass(0x4A545C), tone("al_roof", 0x8D887C)
    rows = [(0, 6.4, "arch"), (6.4, 12.4, "arch")]
    for box in ((2, 37, -26.5, 26.5), (-37, -19, -26.5, 26.5), (-19, 2, -13, 9)):
        mass(k, cream, trim, pane, box, rows, 3.9, 0.34, 0.4, roof, 1.5, (0.4, 12, 0.32))
        hipped(k, roof, (box[0] + 1, box[1] - 1, box[2] + 1, box[3] - 1), 12.6, 15, 6)
    F = facing(37, -1, 1, 0)
    for z in (-7, 7):
        k.box(cream, (1, 12.4, 3), (z, 0, 1.5), F)
    # The porch: pairs of columns on both floors.
    for y0, y1 in ((0.8, 6.2), (6.8, 12.2)):
        k.box(trim, (15.4, 0.6, 4.4), (0, y0 - 0.6, 2.2), F)
        k.box(trim, (15.6, 0.7, 4.8), (0, y1, 2.2), F)
        for s in (-6.8, -5.8, -2.4, 2.4, 5.8, 6.8):
            k.column(trim, F, s, 3.6, y0, y1, 0.36, 10)
    rail(k, trim, F, -7.2, 7.2, 6.9, 1, d=3.9, step=0.8)
    rail(k, trim, F, -7.6, 7.6, 12.9, 1.1, d=4, step=0.8)
    # The tower: four floors up to the clock.
    x, z, w = 31, -1, 4.3
    for ax, az in SIDES:
        T = facing(x + ax * w, z + az * w, ax, az)
        k.poly(cream, T(-w, 12), T(w, 12), T(w, 25.4), T(-w, 25.4))
        for e in (-1, 1):
            k.box(trim, (1, 13.4, 0.4), (e * (w - 0.5), 12, 0.05), T)
        for s in (-1.7, 0, 1.7):
            laid(k, trim, lambda a, b, d=0.0, T=T: T(a, b, d + 0.1), s - 0.8, s + 0.8, 13.6, 18.4, s, 0.55, 16.8, 14.2, 0.2, 7, None, pane, lift=0.1)
        ledge(k, trim, T, -w - 0.5, w + 0.5, 18.6, 0.6, 0.6)
        dial(k, T, 0, 22, 1.7, 0.15)
        ledge(k, trim, T, -w - 0.7, w + 0.7, 25, 0.8, 0.9)
        rail(k, trim, T, -w - 0.2, w + 0.2, 25.8, 1, d=0.3, step=0.7)
    k.poly(roof, (x - w, 25.5, z - w), (x + w, 25.5, z - w), (x + w, 25.5, z + w), (x - w, 25.5, z + w))
    kamehameha(k, (54, 0, -1))
    return k.node("aliiolani-hale", 5.0, 0.46, 12)


def royal_hawaiian():
    # The Royal Hawaiian, 1927: the Pink Palace of the Pacific, stucco the colour of coral, bell towers, a loggia to the sea.
    k = Kit()
    pink, trim, pane, tile, dark, green = tone("rh_pink", 0xF0A09A), tone("rh_trim", 0xF7BDB4), glass(0x4C5A64), tone("rh_tile", 0xD9877E), tone("rh_dark", 0x5E3A3A), tone("rh_awning", 0x7F4B52)
    six = [(0, 5, "arch")] + [(5 + i * 3.4, 8.4 + i * 3.4, "sq") for i in range(5)]
    four = six[:4]
    def block(box, rows, bay=4.2, balconies=True):
        top = mass(k, pink, trim, pane, box, rows, bay, 0.34, 0.3, tile, 1.1, None, (0, 1, 2, 3), 0.5, lintels=False)
        x0, x1, z0, z1 = box
        if balconies:
            for ax, az in SIDES:
                half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
                F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
                n = max(1, round(2 * half / bay))
                for r, (y0, y1, _) in enumerate(rows[1:]):
                    for i in range(n):
                        if (i + r) % 3 == 0 or i in (n // 2,):
                            k.box(trim, (2.2, 0.2, 0.9), (-half + (i + 0.5) * 2 * half / n, y0 + 0.4, 0.45), F)
                            k.box(green, (2.1, 0.7, 0.06), (-half + (i + 0.5) * 2 * half / n, y0 + 0.6, 0.86), F)
        return top
    # The long body, the wings, the arms down to the beach.
    block((0, 22, -41, 40), six)
    block((-38, 0, -44, -31), four)
    block((-32, -19, -72, -44), four)
    block((-40, 0, 28, 45), four)
    block((-37, -9, 45, 72), four)
    block((41, 55, -71, -34), six[:3])
    block((22, 42, -45, -33), six[:3])
    block((22, 58, 17, 36), six[:3])
    block((43, 58, 36, 68), six[:3])
    # Stepped shoulders and the bell tower over the door.
    for z0, z1, top in ((-12, 12, 25), (-8, 8, 28.4)):
        block((3, 25, z0, z1), six + [(22, top, "sq")], 4.2, False)
    F = facing(25, 0, 1, 0)
    laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.3), -5, 5, 0, 7.4, 0, 3, 3.6, 0, 1.2, 12, (0.5, 0.3), dark, lift=0.3)
    k.box(trim, (13, 0.8, 5), (0, 7.2, 2.5), F)
    for s in (-5.4, 5.4):
        k.box(pink, (1.6, 7.2, 1.6), (s, 0, 4), F)
    for y in (12.6, 16, 19.4):
        k.box(trim, (3.6, 0.3, 1.4), (0, y, 0.7), F)
        rail(k, trim, F, -1.8, 1.8, y + 0.3, 0.9, d=1.2, step=0.5)
    k.poly(tone("rh_crest", 0x9FB59A, 0.6), *[F(math.cos(TAU * i / 14) * 1.2, 24 + math.sin(TAU * i / 14) * 1.5, 0.12) for i in range(14)])
    for x, z, w, y0, y1 in ((14, 0, 3.6, 28, 35), (11, -36, 3, 22, 28), (11, 35, 3, 22, 28)):
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            k.arch(pink, T, -w, w, y0, y1, 0, w * 0.42, y1 - 1 - w * 0.42, y0 + 1.6, 0.6, 8, (0.3, 0.15), dark)
            ledge(k, trim, T, -w - 0.4, w + 0.4, y1 - 0.3, 0.6, 0.5)
            pinnacle(k, trim, T(w - 0.3, y1 + 0.3, -0.3), 0.35, 1.8)
        k.turned(trim, [(w * 0.92, y1 + 0.2), (w * 0.9, y1 + 1.2), (w * 0.7, y1 + 2.5), (w * 0.32, y1 + 3.3), (w * 0.24, y1 + 4.6), (0.08, y1 + 6.2)], 14, (x, 0, z), angle=45)
    flagpole(k, (14, 40, 0), 7, [0xF4F0E8, 0xF0A09A], w=3, t=1.8)
    return k.node("royal-hawaiian-hotel", 6.0, 0.48, 10)


def moana():
    # The Moana, 1901: Waikiki's first big hotel, white wood on Kalakaua Avenue, a tall porch, wings on each hand, a banyan court behind.
    k = Kit()
    white, trim, grey, pane, roof = tone("mo_white", 0xEDEBE1), tone("mo_trim", 0xFAF8F0), tone("mo_grey", 0xBFC3BE), glass(0x4F5B63), tone("mo_roof", 0x74777A)
    low = [(0, 5.4, "arch"), (5.4, 9.4, "sq"), (9.4, 13.4, "sq"), (13.4, 17.4, "sq")]
    high = low + [(17.4, 21.4, "sq"), (21.4, 25.2, "sq")]
    def wing(box, rows, rise=3, wall=white):
        top = mass(k, wall, trim, pane, box, rows, 3.9, 0.4, 0.3, roof, 0, None, (0, 1, 2, 3), lintels=False)
        x0, x1, z0, z1 = box
        for ax, az in SIDES:
            half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            n = max(1, round(2 * half / 1.95))
            for i in range(n):
                k.box(trim, (0.24, 1.0, 1.1), (-half + (i + 0.5) * 2 * half / n, top - 1.1, 0.5), F)
        hipped(k, roof, (x0 - 1.4, x1 + 1.4, z0 - 1.4, z1 + 1.4), top, top + rise)
        k.poly(trim, (x0 - 1.4, top - 0.03, z0 - 1.4), (x1 + 1.4, top - 0.03, z0 - 1.4), (x1 + 1.4, top - 0.03, z1 + 1.4), (x0 - 1.4, top - 0.03, z1 + 1.4))
    wing((13, 29, -30, 32), low, 3.4, grey)
    wing((13, 44, 21, 55), high)
    wing((-20, 13, 41, 55), high)
    wing((13, 40, -55, -30), high)
    wing((-42, 13, -53, -34), low)
    # The gallery along the street.
    F = facing(29, 1, 1, 0)
    arcade(k, trim, trim, F, -30, -8.4, 0, 5.6, 6, 3.4)
    arcade(k, trim, trim, F, 8.4, 20, 0, 5.6, 3, 3.4)
    rail(k, trim, F, -30, -8.4, 5.6, 1, d=3.2, step=0.7)
    rail(k, trim, F, 8.4, 20, 5.6, 1, d=3.2, step=0.7)
    # The tall middle, its lookout and its flag.
    M = facing(31, 1, 1, 0)
    mass(k, white, trim, pane, (19, 32, -8, 10), low + [(17.4, 20.6, "sq")], 3.6, 0.42, 0.3, roof, 0.5, lintels=False)
    hipped(k, roof, (17, 34, -10, 12), 20.8, 23.2, 4.6)
    k.box(white, (8, 4, 8), (25.5, 22.4, 1))
    for ax, az in SIDES:
        T = facing(25.5 + ax * 4, 1 + az * 4, ax, az)
        for i in range(4):
            k.box(pane, (1.2, 2, 0.12), ((i - 1.5) * 1.8, 23.4, 0), T)
    hipped(k, roof, (20, 31, -4.5, 6.5), 26.3, 28.6, 5)
    hawaii(k, (25.5, 28, 1), 9)
    # The porch: four fluted columns to a side, a carriage's width out from the door.
    for s in (-7.4, -2.6, 2.6, 7.4):
        for d in (4.4, 12):
            k.column(trim, M, s, d, 0.3, 11, 0.6, 12)
    k.box(trim, (17.6, 1.6, 10), (0, 11, 8.2), M)
    k.box(trim, (18.8, 0.4, 11.2), (0, 12.6, 8.2), M)
    for i in range(18):
        k.box(trim, (0.3, 0.4, 0.5), (mix(-8.8, 8.8, i / 17), 12.2, 13.4), M)
    rail(k, trim, M, -8.6, 8.6, 13, 1.1, d=13, step=0.8)
    for e in (-1, 1):
        rail(k, trim, facing(39.6, 1 + e * 8.6, 0, e), -4.6, 4.6, 13, 1.1, step=0.8)
    return k.node("moana-hotel", 6.0, 0.47, 10)


def rainbow_tower():
    # The Rainbow Tower, 1968: thirty-one floors by the lagoon with a rainbow in tiles down each narrow end, 87 m.
    k = Kit()
    white, dark, pane = tone("rt_white", 0xDDD8CA), tone("rt_dark", 0x46443E), glass(0x46525A)
    x0, x1, hz, z = -45, 45.5, 11, 9.5
    n, y0, h = 29, 7.4, 2.68
    for e in (-1, 1):
        F = facing(0, z + e * hz, 0, e)
        k.poly(pane, F(-45, 0, -1.6), F(45, 0, -1.6), F(45, 85, -1.6), F(-45, 85, -1.6))
        for i in range(n + 1):
            y = y0 + i * h
            k.box(white, (90, 0.3, 1.9), (0, y - 0.3, -0.7), F)
            if i < n:
                k.box(dark, (90, 0.85, 0.08), (0, y + 0.05, 0.18), F)
        for i in range(19):
            k.box(white, (0.36, 85 - y0, 1.8), (mix(-45, 45, i / 18), y0 - 0.3, -0.75), F)
    # The ends: a frame of balconies, the rainbow between.
    sky, colours = (0x3E9FD8, 0x2D7FC4, 0x7CC4E4), (0xE2473C, 0xF08A2C, 0xF6CE3A, 0x5FB04A, 0x2E8FCB, 0x5A4C9E)
    for e in (-1, 1):
        F = facing(45.4 if e > 0 else -45, z, e, 0)
        k.poly(white, F(-hz, 0, -0.2), F(hz, 0, -0.2), F(hz, 86, -0.2), F(-hz, 86, -0.2))
        for s in (-1, 1):
            for i in range(n):
                k.box(white, (3.2, 1.0, 1.1), (s * (hz - 1.7), y0 + i * h, 0.4), F)
                k.box(dark, (2.8, 1.3, 0.1), (s * (hz - 1.7), y0 + 1.1 + i * h, -0.15), F)
        half, lo, hi = 7.0, 7.2, 85.4
        # Tiles: the arc of the rainbow bends across the panel from its foot to its head.
        nu, nv = 14, 60
        cells = {}
        for j in range(nv):
            for i in range(nu):
                u, v = (i + 0.5) / nu * 2 - 1, (j + 0.5) / nv
                mid = 0.62 * math.sin(v * 2.9 - 0.45) * e
                q = (u - mid + 0.62) / 1.24
                if 0 <= q < 1:
                    c = colours[int(q * 6)]
                elif v < 0.16:
                    c = 0xE8912F if (i + j) % 5 else 0xC4432F
                elif v > 0.9:
                    c = 0x1F6FB2
                else:
                    c = sky[(i * 3 + j * 5) % 3]
                cells.setdefault(c, []).append((i, j))
        for c, spots in cells.items():
            m = tone("rt_tile_%06x" % c, c, 0.45)
            for i, j in spots:
                a, b = mix(-half, half, i / nu), mix(-half, half, (i + 1) / nu)
                p, q = mix(lo, hi, j / nv), mix(lo, hi, (j + 1) / nv)
                k.poly(m, F(a, p, 0.1), F(b, p, 0.1), F(b, q, 0.1), F(a, q, 0.1))
        for s in (-half - 0.3, half + 0.3):
            k.box(white, (0.6, 79, 0.9), (s, 7, 0), F)
    k.box(white, (91.4, 1.8, 2 * hz + 0.8), (0.2, 85, z))
    k.box(white, (30, 4.4, 10), (4, 86.6, z))
    # Its foot: a low hall with a thick flat roof on the town side.
    k.box(tone("rt_base", 0xC4BCA8), (90, 7.2, 21.6), (0, 0, z))
    k.box(pane, (52, 5.4, 16), (6, 0.4, -11))
    k.box(white, (58, 1.4, 20), (6, 5.8, -11.6))
    for i in range(9):
        k.box(white, (0.9, 5.8, 0.9), (-20 + i * 6.5, 0, -20.4))
    return k.node("rainbow-tower", 7.0, 0.48, 8, broad=True)


def lighthouse():
    # Diamond Head Lighthouse, 1917: white concrete 17 m high on the cliff, a red lantern, the keeper's white house with a red roof beside it.
    k = Kit()
    white, red, pane, dark, roof = tone("dh_white", 0xF2F0E8), tone("dh_red", 0xC5473F, 0.6), glass(0x9DB4BC), tone("dh_dark", 0x4B4B49), tone("dh_roof", 0xA4604B)
    k.box(white, (5, 1.2, 5), (0, 0, 0))
    k.box(white, (4.5, 9.8, 4.5), (0, 1, 0), taper=0.72)
    k.turned(white, [(1.95, 10.6), (2.6, 11), (2.6, 11.3), (1.62, 11.3), (1.6, 13.8), (2.05, 14.1), (2.05, 14.3), (1.4, 14.3)], 16, angle=25)
    k.turned(pane, [(1.3, 14.3), (1.3, 15.9)], 12, angle=25)
    for i in range(10):
        t = TAU * i / 10
        k.pipe(white, [(math.cos(t) * 1.32, 14.3, math.sin(t) * 1.32), (math.cos(t) * 1.32, 15.9, math.sin(t) * 1.32)], 0.06, 4)
        for r, y in ((2.5, 11.3), (1.98, 14.3)):
            k.pipe(dark, [(math.cos(t) * r, y, math.sin(t) * r), (math.cos(t) * r, y + 0.95, math.sin(t) * r)], 0.035, 4)
    for r, y in ((2.5, 11.3), (1.98, 14.3)):
        for h in (0.5, 0.95):
            k.pipe(dark, [(math.cos(TAU * i / 20) * r, y + h, math.sin(TAU * i / 20) * r) for i in range(21)], 0.03, 4)
    k.turned(red, [(1.65, 15.8), (1.55, 16.1), (1.2, 16.7), (0.6, 17.1), (0.2, 17.2), (0.28, 17.5), (0.05, 17.9)], 16, angle=45)
    k.pipe(dark, [(0, 17.6, 0), (0, 19.6, 0)], 0.03, 4)
    k.ball(tone("dh_lens", 0xFFF2C8, 0.2), 0.6, (0, 15.1, 0), segs=10, rings=7)
    for ax, az in SIDES:
        for y, q in ((4, 2.03), (8, 1.75)):
            k.box(dark, (0.7, 1.2, 0.2), (0, y, q), facing(0, 0, ax, az))
    k.box(dark, (1.1, 2.3, 0.2), (0, 0.2, 2.42), facing(0, 0, 1, 0))
    return k.node("diamond-head-lighthouse", 3.0, 0.5, 14)


def st_andrew():
    # St Andrew's Cathedral, 1867 to 1958: stone sent from England, a long nave with a wall of coloured glass, a square tower, a cloister.
    k = Kit()
    stone, trim, pane, slate, dark = tone("sa_stone", 0xB3A084), tone("sa_trim", 0xD3C5A6), glass(0x3B4148), tone("sa_slate", 0x5F6063), tone("sa_dark", 0x3A3029)
    z = -23.5
    # The aisles, the high nave, the round east end.
    k.box(stone, (50, 7, 17.6), (1, 0, z))
    for e in (-1, 1):
        A = facing(1, z + e * 8.8, 0, e)
        k.poly(slate, A(-25, 7, 0.4), A(25, 7, 0.4), A(25, 9.6, -3.8), A(-25, 9.6, -3.8))
        for i in range(9):
            for q in (-0.75, 0.75):
                lancet(k, trim, pane, A, -21 + i * 5.2 + q, 2.2, 4, 5.2, 0.55, 0.05, 0.1, False)
            k.box(stone, (0.9, 6, 0.9), (-23.6 + i * 5.2, 0, 0.3), A)
        N = facing(1, z + e * 5, 0, e)
        for i in range(24):
            k.box(pane, (1.1, 1.6, 0.12), (-23.5 + i * 2.05, 11, 0), N)
    k.box(stone, (50, 13.4, 10), (1, 0, z))
    gable(k, slate, (-24, 26.4, z - 5.7, z + 5.7), 13.3, 18.2, stone)
    k.turned(stone, [(8.4, 0), (8.4, 9), (5.2, 9.4), (5.2, 13)], 10, (-22, 0, z), angle=20)
    k.turned(slate, [(5.8, 13), (0.1, 17.6)], 10, (-22, 0, z), angle=20)
    # The great west window over the doors: panes of every blue, red and gold.
    F = facing(26.2, z, 1, 0)
    k.box(stone, (17, 14.6, 2.2), (0, 0, -0.6), F)
    k.poly(stone, F(-8.5, 14.6, 0.5), F(8.5, 14.6, 0.5), F(0, 19.6, 0.5))
    k.poly(stone, F(8.5, 14.6, -1.7), F(-8.5, 14.6, -1.7), F(0, 19.6, -1.7))
    hues = [0x2B4FA0, 0x3A6CC0, 0xA83232, 0xD9A53A, 0x3E8A66, 0x5B3F8E, 0x2B4FA0, 0x86A9D8]
    for i in range(12):
        for j in range(15):
            s, y = -5.7 + i * 0.95, 4.6 + j * 0.92
            if y + 0.9 > 18 - abs(s + 0.47) * 0.52:
                continue
            c = hues[(i * 5 + j * 3 + i * j) % 8]
            k.poly(tone("sa_glass_%06x" % c, c, 0.25), F(s, y, 0.62), F(s + 0.87, y, 0.62), F(s + 0.87, y + 0.84, 0.62), F(s, y + 0.84, 0.62))
    k.box(dark, (11.6, 14, 0.1), (0, 4.2, 0.5), F)
    k.box(dark, (7, 3.6, 0.2), (0, 0.3, 0.5), F)
    # The tower: belfry openings with louvres, a stair turret, four blunt pinnacles.
    x, zt, w = -4, 23.6, 4.2
    for ax, az in SIDES:
        T = facing(x + ax * w, zt + az * w, ax, az)
        k.poly(stone, T(-w, 0), T(w, 0), T(w, 33), T(-w, 33))
        for e in (-1, 1):
            k.box(stone, (1.5, 31, 0.9), (e * (w - 0.6), 0, 0.3), T)
        for s in (-1.3, 1.3):
            lancet(k, trim, dark, T, s, 22, 28, 30.4, 0.95)
            for i in range(9):
                k.box(trim, (1.7, 0.12, 0.3), (s, 22.6 + i * 0.7, 0.16), T)
            lancet(k, trim, pane, T, s, 14.4, 17, 18, 0.5, 0.05, 0.1, False)
        for y in (8, 13, 20.6, 32.4):
            ledge(k, trim, T, -w - 0.4, w + 0.4, y, 0.4, 0.5)
    k.poly(slate, (x - w, 32.8, zt - w), (x + w, 32.8, zt - w), (x + w, 32.8, zt + w), (x - w, 32.8, zt + w))
    for a in (-1, 1):
        for b in (-1, 1):
            tall = 40 if a < 0 and b < 0 else 36.6
            k.turned(stone, [(1.1, 30), (1.1, tall - 1.4), (1.35, tall - 1.2), (1.2, tall - 0.6), (0.3, tall)], 8, (x + a * w, 0, zt + b * w), angle=25)
    # The cloister between them, and the parish house beside it.
    for e in (-1, 1):
        C = facing(-0.5 + e * 1.8, 2, e, 0)
        for i in range(8):
            k.arch(stone, C, -16 + i * 4, -12 + i * 4, 0, 4.6, -14 + i * 4, 1.35, 2.5, 0.8, 0.5, 8, (0.25, 0.12))
    gable(k, slate, (-2.8, 1.8, -14.5, 18.2), 4.6, 6.8, stone, "z")
    k.box(stone, (28, 6, 9), (0, 0, 11.6))
    gable(k, slate, (-14.6, 14.6, 6.6, 16.6), 6, 11, stone)
    P = facing(14, 11.6, 1, 0)
    for s in (-2.8, 2.8):
        lancet(k, trim, pane, P, s, 1.8, 3.6, 5, 0.8)
    k.box(stone, (3.6, 3.4, 2), (0, 0, 1), P)
    k.poly(slate, P(-2.1, 3.3, 2.2), P(0, 5.4, 2.2), P(0, 5.4, 0), P(-2.1, 3.3, 0))
    k.poly(slate, P(0, 5.4, 2.2), P(2.1, 3.3, 2.2), P(2.1, 3.3, 0), P(0, 5.4, 0))
    lancet(k, trim, dark, P, 0, 0.1, 2, 3, 0.9, 2.05)
    return k.node("st-andrews-honolulu", 5.0, 0.46, 12)


def theatre():
    # The Hawaii Theatre, 1922: cream walls, tall arched windows, a big lit marquee over the pavement and an upright sign.
    k = Kit()
    cream, trim, pane, red, lamp, dark = tone("ht_cream", 0xE2D5B8), tone("ht_trim", 0xF0E7D0), glass(0x4A5259), tone("ht_red", 0xB03A33), tone("ht_lamp", 0xFFE9AE, 0.3), tone("ht_dark", 0x3A3230)
    mass(k, cream, trim, pane, (-21, 21, -18.4, 18), [(0, 5.4, "blank"), (5.4, 14.4, "blank")], 6, roof=tone("ht_roof", 0x9A9384), crown=1.6)
    k.box(cream, (20, 8, 24), (-9, 14, 0))
    F = facing(21, -0.2, 1, 0)
    for i in range(5):
        s = (i - 2) * 6.6
        laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.15), s - 2.7, s + 2.7, 6, 13.6, s, 1.9, 10.6, 6.6, 0.5, 10, (0.4, 0.25), pane, lift=0.15)
        k.box(pane if i != 2 else dark, (5, 3.6, 0.2), (s, 0.3, 0), F)
    for i in range(6):
        k.box(trim, (0.9, 8.6, 0.5), ((i - 2.5) * 6.6, 5.6, 0.2), F)
    # The marquee, bulbs along its edges, no words on it.
    k.box(red, (17, 1.9, 4.6), (0, 4.2, 2.3), F)
    k.box(tone("ht_board", 0xF7F2E2, 0.4), (15.4, 1.2, 0.1), (0, 4.55, 4.6), F)
    for i in range(35):
        for y in (4.3, 6.0):
            k.ball(lamp, 0.11, F(-8.4 + i * 0.494, y, 4.72), segs=5, rings=3)
    k.box(red, (1.0, 9.4, 2.2), (0, 7.2, 2), F)
    for i in range(17):
        k.ball(lamp, 0.12, F(0, 7.4 + i * 0.55, 3.2), segs=5, rings=3)
    k.poly(trim, F(-6, 16, 0.2), F(6, 16, 0.2), F(3.4, 18, 0.2), F(-3.4, 18, 0.2))
    return k.node("hawaii-theatre", 4.0, 0.47, 12)


def bank_center():
    # First Hawaiian Center, 1996: the tallest in the islands at 131 m, a curved wall of grey glass and white stone, open louvres.
    k = Kit()
    white, pane, dark, steel = tone("fh_white", 0xDAD8CE), glass(0x3F5C70), tone("fh_dark", 0x55585A), tone("fh_steel", 0xBFC4C6, 0.4, 0.4)
    slab = ccw([(-3, -34), (7, -32), (13, -23), (17, -16), (13, 0), (3, 20), (-11, 34), (-16, 31), (-11, 0)])
    core = ccw([(-24, 22), (-18, -32), (-4, -29), (-11, 0), (-15, 25)])
    low = ccw([(-11, 34), (-3, 10), (6, -30), (-1, -42), (24, -36), (21, 42), (9, 40), (-3, 36)])
    banded(k, white, pane, low, 0, 21, 5.2, 0.34, 0.3, top=dark, lip=1.2)
    banded(k, steel, pane, slab, 21, 129, 4.1, 0.24, 0.16, top=dark, lip=1.6)
    prism(k, pane, slab, 0, 21, False)
    banded(k, white, pane, core, 0, 122, 4.1, 0.56, 0.2, top=dark, lip=1.4)
    # Louvres down the curve towards the sea.
    fins(k, white, slab, 21, 131, 6.5, 0.5, 0.9)
    k.box(white, (10, 5, 18), (-6, 129, -4))
    return k.node("first-hawaiian-center", 7.0, 0.5, 8, broad=True)


def convention():
    # The Hawaii Convention Center, 1998: walls of glass under roofs like canoe sails and tall white masts, palms on the terraces.
    k = Kit()
    white, pane, stone, copper, sail = tone("cc_white", 0xEFEDE4), glass(0x4F7F8C), tone("cc_stone", 0xC9BB9E), tone("cc_copper", 0x8FAE9E, 0.7), tone("cc_sail", 0xF7F6F0, 0.6)
    mass(k, stone, white, pane, (-64, 45, -98, 86), [(0, 9, "sq"), (9, 18, "sq"), (18, 27, "sq")], 9, 0.7, 0.8, tone("cc_deck", 0xB9B29F), 1.4)
    mass(k, stone, white, pane, (-80, -20, 86, 116), [(0, 9, "sq"), (9, 18, "sq")], 9, 0.6, 0.7, tone("cc_deck", 0xB9B29F), 1.2)
    # The great hall's roof, copper folds.
    for i in range(6):
        gable(k, copper, (-67 + i * 18.7, -49 + i * 18.7, 21, 86), 29, 40, pane, "z")
    k.box(white, (112, 2, 65), (-11, 27, 53))
    # The corner toward the avenue: five square sails held up over glass.
    for x, z in ((51, -16), (50, -35), (69, -36), (52, 20), (57, -80)):
        for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            k.pipe(white, [(x + a * 9, 0, z + b * 9), (x + a * 9, 28, z + b * 9)], 0.7, 8)
        corners = [(x + a * 13, 26.5, z + b * 13) for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1))]
        for i in range(4):
            p, q = corners[i], corners[(i + 1) % 4]
            mid = ((p[0] + q[0]) / 2 * 0.86 + x * 0.14, 28.4, (p[2] + q[2]) / 2 * 0.86 + z * 0.14)
            k.poly(sail, p, mid, (x, 36, z))
            k.poly(sail, mid, q, (x, 36, z))
            k.poly(sail, mid, p, (x, 35.7, z))
            k.poly(sail, q, mid, (x, 35.7, z))
            k.poly(pane, (x + (p[0] - x) * 0.66, 0, z + (p[2] - z) * 0.66), (x + (q[0] - x) * 0.66, 0, z + (q[2] - z) * 0.66), (x + (q[0] - x) * 0.66, 27, z + (q[2] - z) * 0.66), (x + (p[0] - x) * 0.66, 27, z + (p[2] - z) * 0.66))
            for y in (5, 10, 15, 20, 25):
                k.pipe(white, [(x + (p[0] - x) * 0.67, y, z + (p[2] - z) * 0.67), (x + (q[0] - x) * 0.67, y, z + (q[2] - z) * 0.67)], 0.18, 4)
        k.pipe(white, [(x, 27, z), (x, 46, z)], 0.35, 6, 0.12)
        for p in corners:
            k.pipe(white, [(x, 44, z), p], 0.08, 4)
    F = facing(45, -6, 1, 0)
    k.box(white, (150, 1, 9), (0, 9.6, 3), F)
    return k.node("hawaii-convention-center", 10.0, 0.5, 8, broad=True)


def library():
    # The State Library, 1913: white, a long front of tall windows and a porch of ten Tuscan columns, round an open court.
    k = Kit()
    white, trim, pane, roof = tone("sl_white", 0xE6E0D0), tone("sl_trim", 0xF3EEE1), glass(0x46525A), tone("sl_roof", 0xA9654C)
    rows = [(0, 1.4, "blank"), (1.4, 8.4, "arch"), (8.4, 12.4, "sq")]
    for box in ((26, 43, -21, 21), (-43, -26, -21, 21), (-26, 26, -21, -10), (-26, 26, 10, 21)):
        mass(k, white, trim, pane, box, rows, 4.2, 0.4, 0.4, roof, 0)
        x0, x1, z0, z1 = box
        hipped(k, roof, (x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), 12.5, 15.6)
    F = facing(43, 0, 1, 0)
    portico(k, white, F, 14, 4.6, 1.4, 9.6, 8, 0.62, 1.8, 4, 0.0, trim)
    k.box(white, (28, 1.4, 0.5), (0, 11.7, 4.2), F)
    return k.node("hawaii-state-library", 5.0, 0.47, 12)


BUILD = {
    "iolani-palace": iolani, "iolani-bandstand": bandstand, "hawaii-capitol": capitol, "aloha-tower": aloha_tower, "kawaiahao-church": kawaiahao, "honolulu-hale": hale, "aliiolani-hale": aliiolani,
    "royal-hawaiian-hotel": royal_hawaiian, "moana-hotel": moana, "rainbow-tower": rainbow_tower, "diamond-head-lighthouse": lighthouse, "st-andrews-honolulu": st_andrew, "hawaii-theatre": theatre,
    "first-hawaiian-center": bank_center, "hawaii-convention-center": convention, "hawaii-state-library": library,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

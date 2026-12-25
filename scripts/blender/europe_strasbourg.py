"""Strasbourg for City Drive, as europe.py: the cathedral, the towers of the Ponts Couverts, the Barrage Vauban.
  python europe_strasbourg.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, ogive, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import fence, pointed, spike, tall_window  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_turin import teeth_row  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail, rose, statue  # noqa: E402


def strings(k, m, F, s0, s1, y0, y1, d, step=0.95, w=0.2, skip=()):
    """The harp strings: slim shafts standing clear of the wall, a pointed head from each to the next."""
    n = max(1, round((s1 - s0) / step))
    g = (s1 - s0) / n
    for i in range(n + 1):
        s = s0 + g * i
        if any(a < s < b for a, b in skip):
            continue
        upright(k, m, F, s, y0, y1 - g * 0.8, w, d - 0.18, d)
        if i < n and not any(a < s + g < b for a, b in skip):
            k.grid(m, [[F(s, y1 - g * 0.8, d), F(s + g / 2, y1 + g * 0.35, d), F(s + g, y1 - g * 0.8, d)], [F(s, y1 - g * 0.8 + 0.2, d), F(s + g / 2, y1 + g * 0.35 + 0.34, d), F(s + g, y1 - g * 0.8 + 0.2, d)]])


def peak(k, m, F, s, half, y0, y1, d, w=0.4, knobs=5, fill=None):
    """A steep openwork gable over a door or a window, leaves up its edges."""
    if fill:
        k.poly(fill, F(s - half, y0, d - 0.12), F(s + half, y0, d - 0.12), F(s, y1, d - 0.12))
    for e in (-1, 1):
        a, b, c = (s + e * half, y0), (s, y1), w * math.hypot(half, y1 - y0) / half
        k.grid(m, [[F(*a, q), F(*b, q)] for q in (d - 0.25,)] + [[F(*a, d), F(*b, d)], [F(a[0] - e * w, y0, d), F(s, y1 - c, d)], [F(a[0] - e * w, y0, d - 0.25), F(s, y1 - c, d - 0.25)]], angle=20)
        for i in range(1, knobs + 1):
            t = i / (knobs + 1)
            k.box(m, (0.34, 0.5, 0.34), (mix(a[0], b[0], t) + e * 0.12, mix(y0, y1, t), d - 0.12), F)
    k.box(m, (0.3, 1.5, 0.3), (s, y1 - 0.2, d - 0.12), F)
    k.box(m, (0.9, 0.35, 0.5), (s, y1 + 0.45, d - 0.12), F)


# ------------------------------------------------------------------------ the cathedral
def cathedral():
    # heading 240.5: x to the west front (its wall at x 54.4), z to the north, where the one spire stands.
    k = Kit()
    stone, trim, shade = mat("st_stone", 0xA57E6E, 0.94), mat("st_trim", 0xBC9583, 0.92), mat("st_shade", 0x7F5C50, 0.96)
    glass, roof, roof2 = mat("st_glass", 0x2C3036, 0.35, 0.2), mat("st_roof", 0x7E9C8B, 0.8, 0.05), mat("st_roof2", 0x6F8C7C, 0.8, 0.05)
    door, gold, slate = mat("st_door", 0x37302B, 0.8), mat("st_gold", 0xD0A548, 0.4, 0.5), mat("st_slate", 0x6A5148, 0.92)
    Z = 0.5
    # ---- the west front: a block 44 m wide and 66 m high, four buttresses, three storeys.
    X, HALF, P = 54.4, 21.6, 66.0
    F = facing(X, Z, 1, 0)
    # (F's s runs to the left as you face it: the spire's side is... onto the frame's own: s = -z or z, whichever.)
    side = 1 if F(1, 0, 0)[2] > Z else -1
    cube(k, stone, 36.4, X, Z - HALF, Z + HALF, 0, P, 5.5)
    k.poly(shade, (36.4, P + 0.05, Z - HALF), (X, P + 0.05, Z - HALF), (X, P + 0.05, Z + HALF), (36.4, P + 0.05, Z + HALF))
    piers = (-20.6, -7.9, 7.9, 20.6)
    for s in piers:
        for y0, y1, d in ((0, 29, 4.2), (29, 49.5, 3.3), (49.5, P, 2.3)):
            wall(k, stone, F, s - 1.35, s + 1.35, y0, y1, d, 5)
            for e in (-1, 1):
                k.poly(stone, F(s + e * 1.35, y0, 0), F(s + e * 1.35, y1, 0), F(s + e * 1.35, y1, d), F(s + e * 1.35, y0, d))
            for t in (-1.2, -0.4, 0.4, 1.2):
                upright(k, trim, F, s + t, y0 + 1.5, y1 - 0.8, 0.18, d, d + 0.22)
            k.box(trim, (3.2, 0.7, 0.9), (s, y1 - 0.6, d - 0.1), F)
            k.box(trim, (3.0, 0.4, 0.5), (s, y0 + 1.0, d), F)
        # A king on his horse high on each, under a canopy.
        statue(k, trim, F(s, 30.4, 3.7), 3.0, 0)
        peak(k, trim, F, s, 1.5, 34.2, 37.6, 4.1, 0.3, 2, shade)
        statue(k, trim, F(s, 14.6, 4.6), 2.6, 1)
        peak(k, trim, F, s, 1.4, 17.8, 21.0, 5.0, 0.3, 2, shade)
        spike(k, trim, F, s, 29.0, 3.7, 1.1, 5.5) if abs(s) > 9 else None
    bays = ((-14.25, 5.0), (0, 6.5), (14.25, 5.0))
    for s, h in bays:
        # The door in its rings of carving, a gable over it.
        top = 17.5 if s == 0 else 14.6
        half = 5.2 if s == 0 else 3.9
        r0, d0 = half, 3.4
        w0, w1 = s - h - 0.05, s + h + 0.05
        outer = ogive(F, s, 0, top, half, d0, 6)
        n = len(outer)
        frame = []
        for i in range(n):
            t = i / (n - 1)
            if i == 0:
                frame.append(F(w0, 0, d0))
            elif i == n - 1:
                frame.append(F(w1, 0, d0))
            elif t <= 0.32:
                frame.append(F(w0, mix(0, 18.6, min(1, t / 0.3)), d0))
            elif t >= 0.68:
                frame.append(F(w1, mix(0, 18.6, min(1, (1 - t) / 0.3)), d0))
            else:
                frame.append(F(mix(w0, w1, (t - 0.32) / 0.36), 18.6, d0))
        k.grid(stone, [frame, outer])
        k.poly(stone, F(w0, 18.6, d0), F(w1, 18.6, d0), F(w1, 18.6, 0), F(w0, 18.6, 0))
        rings = 5 if s == 0 else 4
        for i in range(rings):
            a, b = half * (1 - 0.115 * i), half * (1 - 0.115 * (i + 1))
            ya, yb = top - i * half * 0.17, top - (i + 1) * half * 0.17
            da, db = d0 - i * 0.62, d0 - (i + 1) * 0.62
            k.grid(trim if i % 2 else stone, [ogive(F, s, 0, ya, a, da, 6), ogive(F, s, 0, ya, a, db + 0.1, 6), ogive(F, s, 0, yb, b, db, 6)], angle=25)
            # Little figures up the rings: a knob for each.
            pts = ogive(F, s, 4.8, (ya + yb) / 2, (a + b) / 2, db + 0.35, 6)
            for p in pts[1:-1]:
                k.box(trim, (0.5, 0.85, 0.5), (p[0], p[1] - 0.4, p[2]), taper=0.35)
            for e in (-1, 1):
                statue(k, trim, F(s + e * (a + b) / 2, 1.9, da - 0.1), 2.7, i, triangles=110)
        inn, yi, di = half * (1 - 0.115 * rings), top - rings * half * 0.17, d0 - rings * 0.62
        k.poly(trim, *ogive(F, s, 0, yi, inn, di + 0.05, 6))
        k.poly(door, F(s - inn + 0.3, 0, di + 0.12), F(s + inn - 0.3, 0, di + 0.12), F(s + inn - 0.3, 5.4, di + 0.12), F(s - inn + 0.3, 5.4, di + 0.12))
        k.box(trim, (0.6, 5.4, 0.7), (s, 0, di + 0.2), F)
        for j in range(3):
            y = 5.8 + j * (yi - 6.6) / 3
            m = inn * (0.8 - 0.22 * j)
            k.box(shade, (2 * m, 0.16, 0.3), (s, y - 0.15, di + 0.15), F)
            for q in spread(s - m, s + m, 0.72):
                k.box(stone, (0.42, (yi - 6.6) / 3 * 0.72, 0.3), (q, y, di + 0.12), F, 0.1)
        peak(k, trim, F, s, h + 0.2, 13.0, 28.6 if s == 0 else 25.6, d0 + 0.8, 0.55, 7)
        k.grid(trim, [disc(F, q, d0 + e, s, 20.6 if s == 0 else 18.0, 12) for q, e in ((1.5, 0.35), (1.5, 0.65), (1.15, 0.65), (1.1, 0.35))], True, 25)
        strings(k, trim, F, s - h, s + h, 18.6, 29.2, 2.4, 0.86, 0.17)
        ledge(k, trim, F, s - h, s + h, 28.4, 0.6, 0, 2.6)
        fence(k, trim, F, s - h, s + h, 29.0, 1.2, 2.4, 1.0)
        # ---- the second storey: the great rose, a tall window at each side.
        if s == 0:
            k.poly(shade, F(-h, 29.2, 0.05), F(h, 29.2, 0.05), F(h, 45.6, 0.05), F(-h, 45.6, 0.05))
            rose(k, F, trim, glass, 6.1, 37.6, 0.35, 16, 30)
            k.grid(trim, [disc(F, 6.35 + math.cos(i % 2 * math.pi) * 0.0 + q, e, 0, 37.6, 30) for i, (q, e) in enumerate(((0.55, 0.6), (0.55, 1.3), (0.25, 1.3), (0.2, 0.6)))], True, 25)
            for i in range(16):
                a = TAU * (i + 0.5) / 16
                k.grid(trim, [disc(F, q, 0.62, math.cos(a) * 5.1, 37.6 + math.sin(a) * 5.1, 8) for q in (0.86, 0.66)], True)
                k.box(trim, (0.3, 0.3, 0.3), (math.cos(a) * 7.0, 37.45 + math.sin(a) * 7.0, 1.0), F)
            for e in (-1, 1):
                for y in (31.0, 44.2):
                    k.grid(trim, [disc(F, q, 0.4, e * 5.5, y, 10) for q in (0.8, 0.5)], True)
                upright(k, trim, F, e * 6.4, 29.2, 45.6, 0.4, 0, 1.2)
        else:
            tall_window(k, trim, glass, F, s, 31.0, 44.6, 3.0, 3)
            pointed(k, trim, F, s, 41.6, 3.4, 4.4, 0.8)
            strings(k, trim, F, s - h, s + h, 29.6, 45.4, 1.9, 1.15, 0.17, ((s - 2.6, s + 2.6),))
        # The gallery of the apostles.
        ledge(k, trim, F, s - h, s + h, 45.6, 0.6, 0, 2.2)
        k.poly(shade, F(s - h, 46.2, 0.3), F(s + h, 46.2, 0.3), F(s + h, 49.0, 0.3), F(s - h, 49.0, 0.3))
        for q in spread(s - h, s + h, 1.15):
            statue(k, trim, F(q, 46.2, 1.2), 2.2, 0, triangles=70) if s == 0 else k.box(trim, (0.45, 2.1, 0.45), (q, 46.2, 1.2), F, 0.08)
        strings(k, trim, F, s - h, s + h, 46.2, 49.6, 1.9, 1.15, 0.16)
        ledge(k, trim, F, s - h, s + h, 49.6, 0.6, 0, 2.2)
        fence(k, trim, F, s - h, s + h, 50.2, 1.1, 2.0, 1.0)
        # ---- the third: the belfry's windows.
        if s == 0:
            for t in (-3.0, 3.0):
                tall_window(k, trim, glass, F, t, 52.4, 61.4, 1.7, 3)
                pointed(k, trim, F, t, 59.4, 2.1, 3.0, 0.6)
                peak(k, trim, F, t, 2.3, 59.6, 65.0, 1.0, 0.3, 4)
            for t in (-5.7, 0, 5.7):
                spike(k, trim, F, t, 52.0, 0.8, 0.7, 11)
        else:
            for t in (-3.1, 0, 3.1):
                k.poly(glass, *ogive(F, s + t, 51.6, 63.4, 1.05, 0.12))
                k.grid(trim, [ogive(F, s + t, 51.6, 63.4, 1.05, 0.12), ogive(F, s + t, 51.6, 63.4, 1.05, 0.7), ogive(F, s + t, 51.6, 64.0, 1.4, 0.7)], angle=25)
                upright(k, trim, F, s + t, 51.6, 62.4, 0.16, 0.12, 0.4)
                peak(k, trim, F, s + t, 1.45, 61.4, 65.4, 0.9, 0.24, 2)
            strings(k, trim, F, s - h, s + h, 51.0, 64.0, 1.7, 1.55, 0.17)
    k.cornice(trim, F, -HALF, HALF, [(0, P - 1.0), (1.4, P - 0.7), (2.7, P - 0.2), (2.8, P + 0.3), (0, P + 0.4)], False)
    # Its sides and back.
    for G, half in ((facing(45.4, Z - HALF, 0, -1), 9.0), (facing(45.4, Z + HALF, 0, 1), 9.0)):
        for s in (-7.9, 7.9):
            for y0, y1, d in ((0, 29, 3.4), (29, 49.5, 2.4), (49.5, P, 1.5)):
                k.box(stone, (2.4, y1 - y0, d), (s, y0, d / 2), G)
                for t in (-0.8, 0, 0.8):
                    upright(k, trim, G, s + t, y0 + 1.5, y1 - 0.8, 0.18, d, d + 0.2)
                k.box(trim, (2.7, 0.6, d + 0.3), (s, y1 - 0.5, d / 2), G)
        tall_window(k, trim, glass, G, 0, 8, 25, 2.8, 3)
        pointed(k, trim, G, 0, 22, 3.2, 5, 0.6)
        tall_window(k, trim, glass, G, 0, 31, 46, 2.8, 3)
        pointed(k, trim, G, 0, 43, 3.2, 5, 0.6)
        for t in (-2.0, 2.0):
            tall_window(k, trim, glass, G, t, 52, 63.4, 1.2, 2)
        for y in (28.6, 49.4):
            ledge(k, trim, G, -6.7, 6.7, y, 0.7, 0, 0.9)
        strings(k, trim, G, -6.6, 6.6, 9, 28, 1.2, 1.3, 0.17, ((-3.4, 3.4),))
        k.cornice(trim, G, -half, half, [(0, P - 1.0), (0.8, P - 0.6), (1.6, P + 0.3), (0, P + 0.4)], False)
    B = facing(36.4, Z, -1, 0)
    for s in (-14.25, 0, 14.25):
        tall_window(k, trim, glass, B, s, 50.0, 62.0, 1.9 if s else 1.4, 2)
        ledge(k, trim, B, s - 6.6, s + 6.6, 48.6, 0.6, 0, 0.6)
    for s in piers:
        upright(k, stone, B, s, 20, P, 2.4, 0, 1.2)
    for G, half in ((F, HALF + 0.6), (B, HALF)):
        fence(k, trim, G, -half, half, P + 0.4, 1.4, 2.2 if G is F else 0.2, 1.1)
    for e in (-1, 1):
        fence(k, trim, facing(45.4, Z + e * HALF, 0, e), -9, 9, P + 0.4, 1.4, 1.2, 1.1)
    # The keeper's house on the platform, on the side with no spire.
    cube(k, stone, 39.5, 48.0, -19.0, -9.5, P, P + 5.0, 4.5)
    pitched(k, slate, slate, 39.2, 48.3, -19.3, -9.2, P + 5.0, P + 8.6, "x") if False else k.grid(slate, [[(39.2, P + 5, -19.4), (48.3, P + 5, -19.4), (48.3, P + 5, -9.1), (39.2, P + 5, -9.1)], [(42.0, P + 8.8, -14.3), (45.6, P + 8.8, -14.3), (45.6, P + 8.8, -14.2), (42.0, P + 8.8, -14.2)]], True, 20)

    # ---- the spire's octagon: eight tall open windows, a stair winding up in the open at each corner.
    cx, cz, r = 46.7, 14.7, 6.1
    Y0, Y1 = P, 97.5
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        G = around(a, r * math.cos(math.pi / 8), 0, cx, cz)
        h = r * math.sin(math.pi / 8)
        k.arch(stone, G, -h, h, Y0, 90.0, 0, 1.35, 86.2, Y0 + 1.6, 1.1, 8, (0.25, 0.25), inside=trim, rise=1.7)
        k.arch(stone, G, -h, h, 90.0, Y1, 0, 1.25, 94.6, 91.0, 1.0, 6, (0.2, 0.2), inside=trim, rise=1.5)
        for q in (-0.45, 0.45):
            upright(k, trim, G, q, Y0 + 1.6, 87.6, 0.16, -0.7, -0.45)
        for y in (74.0, 81.0):
            k.box(trim, (2.7, 0.3, 0.3), (0, y, -0.6), G)
        peak(k, trim, G, 0, 1.9, 86.6, 91.6, 0.8, 0.25, 3)
        ledge(k, trim, G, -h - 0.3, h + 0.3, 89.8, 0.5, 0, 0.7)
        ledge(k, trim, G, -h - 0.4, h + 0.4, Y1 - 0.4, 0.6, 0, 0.9)
        fence(k, trim, G, -h - 0.3, h + 0.3, Y1 + 0.2, 1.3, 0.7, 0.9)
        C = around(TAU * i / 8, r, 0, cx, cz)
        k.box(stone, (1.1, Y1 - Y0, 1.1), (0, Y0, 0.1), C)
        for y in (72.5, 79.5, 86.5):
            peak(k, trim, C, 0, 0.75, y, y + 2.6, 0.95, 0.2, 1, shade)
        spike(k, trim, C, 0, Y1, 0.3, 1.0, 8.5)
    k.poly(shade, *[(cx + math.cos(TAU * i / 8) * r, P + 0.6, cz + math.sin(TAU * i / 8) * r) for i in range(8)][::-1])
    k.turned(shade, [(r - 0.4, Y1), (0.1, Y1 + 0.05)], 8, (cx, 0, cz), angle=20)
    k.turned(shade, [(r - 1.1, 89.6), (0.1, 89.7)], 8, (cx, 0, cz), angle=20)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        x, z, q = cx + math.cos(a) * 8.6, cz + math.sin(a) * 8.6, 1.75
        k.turned(shade, [(0.45, Y0), (0.45, 99.0)], 5, (x, 0, z), angle=20)
        for j in range(6):
            b = TAU * j / 6
            k.box(trim, (0.34, 33.0, 0.34), (x + math.cos(b) * q, Y0, z + math.sin(b) * q))
        # The steps seen between the shafts, and the bands that tie them.
        turns = 9
        k.grid(stone, [[(x + math.cos(TAU * j / 6) * g, Y0 + 32.4 * j / (turns * 6), z + math.sin(TAU * j / 6) * g) for j in range(turns * 6 + 1)] for g in (0.45, q - 0.1)], angle=30)
        for y in (Y0, 74.2, 82.4, 90.6, 98.2):
            k.turned(trim, [(q + 0.1, y), (q + 0.35, y + 0.15), (q + 0.35, y + 0.6), (q + 0.1, y + 0.75)], 6, (x, 0, z), angle=20)
        k.turned(stone, [(q + 0.35, 98.8), (q + 0.35, 100.2), (0.1, 100.2)], 6, (x, 0, z), angle=20)
        for y in (74.4, 82.6, 90.8, 98.4):
            k.pipe(trim, [(x, y, z), (cx + math.cos(a) * r * 0.95, y, cz + math.sin(a) * r * 0.95)], 0.35, 4)
    # ---- the spire: eight tiers of stairs and pinnacles drawing in to a lantern and a cross.
    tiers = [(6.0, 97.6), (5.2, 102.6), (4.45, 107.6), (3.75, 112.4), (3.1, 117.0), (2.5, 121.4), (1.95, 125.6), (1.45, 129.4), (1.2, 132.2)]
    for (ra, ya), (rb, yb) in zip(tiers, tiers[1:]):
        k.turned(shade, [(ra * 0.72, ya), (rb * 0.72, yb)], 8, (cx, 0, cz), angle=20)
        k.turned(trim, [(ra + 0.1, ya - 0.1), (ra + 0.3, ya + 0.2), (ra + 0.2, ya + 0.6), (ra * 0.75, ya + 0.7)], 8, (cx, 0, cz), angle=20)
        for i in range(8):
            a = TAU * i / 8
            c, s = math.cos(a), math.sin(a)
            k.pipe(stone, [(cx + c * ra * 0.95, ya, cz + s * ra * 0.95), (cx + c * rb * 0.95, yb, cz + s * rb * 0.95)], 0.16 + ra * 0.045, 4, caps=False)
            t = max(0.42, ra * 0.17)
            k.turned(trim, [(t, ya + 0.3), (t, ya + (yb - ya) * 0.62), (t * 1.35, ya + (yb - ya) * 0.66), (0.03, ya + (yb - ya) * 1.42)], 4, (cx + c * ra * 0.98, 0, cz + s * ra * 0.98), turn=a + math.pi / 4, angle=20)
            G = around(a + math.pi / 8, (ra + rb) / 2 * 0.9 * math.cos(math.pi / 8), 0, cx, cz)
            w = ra * 0.27
            if ra > 2:
                k.grid(trim, [[G(-w, ya + 0.6, 0), G(-w, mix(ya, yb, 0.6), 0), G(0, yb - 0.2, 0), G(w, mix(ya, yb, 0.6), 0), G(w, ya + 0.6, 0)], [G(-w * 0.68, ya + 0.6, 0), G(-w * 0.68, mix(ya, yb, 0.58), 0), G(0, yb - 0.8, 0), G(w * 0.68, mix(ya, yb, 0.58), 0), G(w * 0.68, ya + 0.6, 0)]])
    k.turned(stone, [(1.15, 132.2), (0.8, 133.0), (0.8, 135.4), (1.15, 135.8), (1.1, 136.3), (0.45, 137.2), (0.35, 138.4), (0.7, 138.9), (0.3, 139.5), (0.12, 140.4)], 8, (cx, 0, cz), angle=20)
    k.box(trim, (0.24, 2.4, 0.24), (cx, 140.0, cz))
    k.box(trim, (0.24, 0.24, 1.4), (cx, 141.2, cz))

    # ---- the nave: seven bays, copper roof, flying arches from piers over the aisles.
    n0, n1, w, aisle, eave = -21.5, 36.4, 8.4, 19.4, 31.5
    for e in (-1, 1):
        G, A = facing((n0 + n1) / 2, Z + e * w, 0, e), facing((n0 + n1) / 2, Z + e * aisle, 0, e)
        L = (n1 - n0) / 2
        wall(k, stone, G, -L, L, 15, eave, 0, 5)
        wall(k, stone, A, -L, L, 0, 15.6, 0, 5)
        k.poly(roof2, A(-L, 15.8, 0.1), A(L, 15.8, 0.1), A(L, 19.6, w - aisle), A(-L, 19.6, w - aisle))
        for i in range(7):
            s = -L + 2 * L / 7 * (i + 0.5)
            tall_window(k, trim, glass, G, s, 20.2, 30.2, 2.9, 4)
            tall_window(k, trim, glass, A, s, 4.6, 13.8, 2.9, 4)
            pointed(k, trim, A, s, 11.4, 3.3, 3.6, 0.4)
        for i in range(8):
            s = min(L - 0.8, max(-L + 0.8, -L + 2 * L / 7 * i))
            k.box(stone, (1.5, 22.0, 2.2), (s, 0, 1.0), A)
            k.box(trim, (1.8, 0.5, 2.5), (s, 15.4, 1.0), A)
            k.box(trim, (1.8, 0.5, 2.5), (s, 5.0, 1.0), A)
            k.poly(stone, A(s - 0.75, 22, 2.1), A(s + 0.75, 22, 2.1), A(s, 24.2, 2.1))
            k.grid(stone, [[A(s - 0.85, 21.9, d), A(s, 24.4, d), A(s + 0.85, 21.9, d)] for d in (2.2, -0.2)], angle=20)
            spike(k, trim, A, s, 22.6, 1.0, 0.8, 7.0)
            # The flying arch: its straight back, its curved underside.
            for t in (-0.32, 0.32):
                k.grid(stone, [[A(s + t, y, d) for d, y in ((0, 21.6), (-3.6, 24.0), (-7.2, 26.4), (-11.0, 29.0))], [A(s + t, y, d) for d, y in ((0, 17.4), (-3.6, 21.8), (-7.2, 24.8), (-11.0, 26.6))]], angle=20)
            k.grid(trim, [[A(s + t, y, d) for d, y in ((0, 21.8), (-3.6, 24.2), (-7.2, 26.6), (-11.0, 29.2))] for t in (-0.42, 0.42)], angle=30)
            upright(k, stone, G, s, 17, eave, 1.0, 0, 0.5)
        ledge(k, trim, G, -L, L, eave - 0.5, 0.7, 0, 0.6)
        fence(k, trim, G, -L, L, eave + 0.2, 1.1, 0.4, 1.3)
        ledge(k, trim, A, -L, L, 15.0, 0.7, 0, 0.6)
        fence(k, trim, A, -L, L, 15.7, 1.1, 0.4, 1.3)
        # The low arcade along the street in front of the aisles.
        x0, x1 = 2.0, 38.0
        C = facing((x0 + x1) / 2, Z + e * 29.0, 0, e)
        l = (x1 - x0) / 2
        k.poly(stone, C(-l, 0, 0), C(l, 0, 0), C(l, 7.6, 0), C(-l, 7.6, 0))
        k.poly(roof2, C(-l, 7.6, 0), C(l, 7.6, 0), C(l, 8.6, -6.6), C(-l, 8.6, -6.6))
        k.poly(shade, C(-l, 7.6, -6.6), C(l, 7.6, -6.6), C(l, 8.6, -6.6), C(-l, 8.6, -6.6))
        for q in (-l, l):
            k.poly(stone, C(q, 0, 0), C(q, 7.6, 0), C(q, 8.6, -6.6), C(q, 0, -9.4))
        for s in spread(-l, l, 5.1):
            tall_window(k, trim, glass, C, s, 1.7, 6.6, 1.75, 3)
            peak(k, trim, C, s, 2.1, 5.6, 9.4, 0.5, 0.24, 2)
        for i in range(8):
            s = -l + 2 * l * i / 7
            k.box(stone, (0.9, 7.8, 1.2), (s, 0, 0.4), C)
            spike(k, trim, C, s, 7.8, 0.5, 0.7, 4.0)
        fence(k, trim, C, -l, l, 7.7, 1.0, 0.2, 1.2)
    k.grid(roof, [[(x, eave + 0.3, Z - w - 0.2), (x, 42.0, Z), (x, eave + 0.3, Z + w + 0.2)] for x in (-30.0, -10.0, 10.0, n1)], angle=20)

    # ---- the transepts: thick Romanesque walls; south, a clock between windows, two roses, a gable with the sundials.
    t0, t1 = -38.2, -21.5
    mid, tw = (t0 + t1) / 2, (t1 - t0) / 2
    zs, zn = -28.6, 30.8
    for zz, e in ((zs, -1), (zn, 1)):
        G = facing(mid, zz, 0, e)
        wall(k, stone, G, -tw, tw, 0, 28, 0, 4.2)
        k.poly(stone, G(-tw, 28, 0), G(tw, 28, 0), G(0, 37.6, 0))
        for s in (-1, 1):
            W = facing(mid + s * tw, (zz + Z + e * w) / 2, s, 0)
            half = abs(zz - Z - e * w) / 2
            wall(k, stone, W, -half, half, 0, 28, 0, 4.6)
            for q in (-half * 0.5, half * 0.5):
                tall_window(k, trim, glass, W, q, 18.6, 26, 1.4, 2)
            ledge(k, trim, W, -half, half, 27.4, 0.7, 0, 0.5)
            # A stair turret on each corner, open under its spike.
            x = mid + s * (tw + 0.1)
            k.box(stone, (2.6, 24.0, 3.0), (s * (tw + 0.2), 0, 0.5), G)
            k.poly(stone, G(s * (tw + 0.2) - 1.3, 24, 2.0), G(s * (tw + 0.2) + 1.3, 24, 2.0), G(s * (tw + 0.2) + 1.3, 26, 0), G(s * (tw + 0.2) - 1.3, 26, 0))
            k.turned(stone, [(1.5, 24), (1.5, 29.4), (1.75, 29.6), (1.75, 30.2), (1.35, 30.3)], 8, (x, 0, zz), angle=20)
            for j in range(8):
                c = TAU * j / 8
                k.box(trim, (0.24, 4.2, 0.24), (x + math.cos(c) * 1.35, 30.2, zz + math.sin(c) * 1.35))
            k.turned(shade, [(0.7, 30.2), (0.7, 34.4)], 6, (x, 0, zz), angle=20)
            k.turned(stone, [(1.5, 34.2), (1.75, 34.6), (1.5, 35.2), (0.12, 42.6), (0.4, 42.9), (0.1, 43.6)], 8, (x, 0, zz), angle=20)
            for j in range(4):
                c = TAU * (j + 0.5) / 4
                k.turned(trim, [(0.24, 34.4), (0.24, 35.6), (0.02, 37.2)], 4, (x + math.cos(c) * 1.6, 0, zz + math.sin(c) * 1.6), angle=20)
        for s in (-1, 1):
            rose(k, G, trim, glass, 2.75, 21.4, 0.05, 8, 20, s * 3.75)
            for j in range(8):
                c = TAU * (j + 0.5) / 8
                k.grid(trim, [disc(G, q, 0.4, s * 3.75 + math.cos(c) * 2.0, 21.4 + math.sin(c) * 2.0, 7) for q in (0.68, 0.48)], True)
            hoop(k, trim, G, s * 3.75, 22.4, 3.45, 0.4, 0, 0.5, 12)
            for q in (2.4, 5.0):
                arched(k, glass, G, s * q, 8.4, 15.2, 0.95, 0.06, 6)
                hoop(k, trim, G, s * q, 14.25, 1.0, 0.36, 0, 0.4, 7)
                for f in (-1.2, 1.2):
                    k.pipe(trim, [G(s * q + f, 8.4, 0.22), G(s * q + f, 14.2, 0.22)], 0.16, 5, caps=False)
            # Double doors with half-round carvings over them.
            for i in range(3):
                hoop(k, trim if i % 2 else stone, G, s * 2.6, 4.4, 1.35 + i * 0.4, 0.4, 0, 0.35 + i * 0.3, 10)
            arched(k, trim, G, s * 2.6, 3.4, 5.75, 1.35, 0.14, 8)
            k.poly(door, G(s * 2.6 - 1.2, 0, 0.12), G(s * 2.6 + 1.2, 0, 0.12), G(s * 2.6 + 1.2, 3.6, 0.12), G(s * 2.6 - 1.2, 3.6, 0.12))
            for f in (-1.75, 1.75):
                k.pipe(trim, [G(s * 2.6 + f, 0, 0.5), G(s * 2.6 + f, 4.4, 0.5)], 0.22, 6)
        ledge(k, trim, G, -tw, tw, 7.2, 0.4, 0, 0.6)
        ledge(k, trim, G, -tw, tw, 16.4, 0.4, 0, 0.9)
        fence(k, trim, G, -tw + 1, tw - 1, 16.8, 1.1, 0.7, 0.9)
        ledge(k, trim, G, -tw, tw, 27.4, 0.5, 0, 0.7)
        fence(k, trim, G, -tw + 1.4, tw - 1.4, 27.9, 1.1, 0.5, 0.9)
        for s in (-1, 1):
            k.grid(trim, [[G(s * (tw + 0.1), 28.2, d), G(0, 38.0, d)] for d in (0.4, -0.5)], angle=20)
        k.box(trim, (0.4, 2.2, 0.4), (0, 37.8, 0), G)
        k.box(trim, (1.3, 0.5, 0.6), (0, 38.9, 0), G)
        if e < 0:
            k.box(trim, (3.4, 4.0, 0.9), (0, 11.0, 0.4), G)
            clockface(k, mat("st_dial", 0x2F4A44, 0.5), gold, gold, G, 13.0, 1.45, 0.92, 0)
            statue(k, trim, G(0, 7.8, 0.8), 2.6, 0)
            statue(k, trim, G(0, 22.0, 0.8), 2.8, 0)
            for i in range(9):
                c = math.pi * (i + 1) / 10
                k.pipe(gold, [G(math.cos(c) * 0.9, 33.0 - math.sin(c) * 0.6, 0.08), G(math.cos(c) * 3.0, 33.2 - math.sin(c) * 2.2, 0.08)], 0.05, 3)
        else:
            # Saint Lawrence's porch, late Gothic: a canopy of crossing arches.
            cube(k, stone, mid - 5.6, mid + 5.6, zz, zz + 5.0, 0, 11.6, 4)
            H = facing(mid, zz + 5.0, 0, 1)
            k.poly(shade, *ogive(H, 0, 0, 9.6, 3.6, 0.05))
            k.poly(door, H(-1.7, 0, 0.12), H(1.7, 0, 0.12), H(1.7, 4.6, 0.12), H(-1.7, 4.6, 0.12))
            for j in range(3):
                k.grid(trim, [ogive(H, 0, 0, 9.6 - j * 0.9, 3.6 - j * 0.55, 0.1 + j * 0.12), ogive(H, 0, 0, 9.6 - j * 0.9, 3.6 - j * 0.55, 0.5), ogive(H, 0, 0, 9.3 - j * 0.9, 3.35 - j * 0.55, 0.5)], angle=25)
            for s in (-5.0, -4.2, 4.2, 5.0):
                spike(k, trim, H, s, 3.0, 0.5, 0.7, 11.5)
            fence(k, trim, H, -5.6, 5.6, 11.6, 1.2, 0, 1.0)
            for i in range(6):
                statue(k, trim, H((i - 2.5) * 1.9, 9.8, 0.4), 1.5, i, triangles=80)
    k.grid(roof, [[(t0 - 0.3, 28.3, z), (mid, 38.2, z), (t1 + 0.3, 28.3, z)] for z in (zs, -10.0, 11.0, zn)], angle=20)

    # ---- over the crossing: an octagon with a gallery of little arches and a gable to each side, its tall roof.
    r, y0, y1 = 9.0, 28.0, 41.5
    c = (mid, 0, Z)
    k.turned(stone, [(r, y0), (r, 35), (r, y1)], 8, c, turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, mid, Z)
        h = r * math.sin(math.pi / 8)
        for q in spread(-h + 0.3, h - 0.3, 1.25):
            arched(k, shade, G, q, 36.8, 39.6, 0.42, 0.05, 5)
            k.pipe(trim, [G(q + 0.6, 36.8, 0.2), G(q + 0.6, 39.3, 0.2)], 0.12, 5, caps=False)
        ledge(k, trim, G, -h - 0.2, h + 0.2, 36.2, 0.5, 0, 0.6)
        ledge(k, trim, G, -h - 0.2, h + 0.2, 40.2, 0.6, 0, 0.6)
        k.poly(stone, G(-h, y1 - 0.6, 0.1), G(h, y1 - 0.6, 0.1), G(0, 47.4, 0.1))
        for e in (-1, 1):
            k.grid(trim, [[G(e * (h + 0.2), y1 - 0.5, d), G(0, 47.9, d)] for d in (0.5, -0.4)], angle=20)
            k.poly(roof2, G(e * h, y1 - 0.5, 0.1), G(0, 47.6, 0.1), G(0, 49.0, -4.2))
        k.grid(trim, [disc(G, q, 0.22, 0, 43.2, 9) for q in (1.05, 0.75)], True)
        k.poly(glass, *disc(G, 0.75, 0.16, 0, 43.2, 9))
        C = around(TAU * (i + 0.5) / 8, r, 0, mid, Z)
        spike(k, trim, C, 0, y1 - 0.8, 0.0, 0.8, 6.2)
    k.turned(roof, [(r - 0.3, y1), (r * 0.52, 50.0), (0.3, 58.0)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(gold, [(0.3, 57.8), (0.55, 58.4), (0.1, 59.0), (0.08, 60.6)], 6, c, angle=30)

    # ---- the choir behind, flat ended, a chapel at each side of it, and two more by the nave.
    cube(k, stone, -51.5, t0, Z - 8.0, Z + 8.6, 0, 27.0, 4.6)
    k.grid(roof, [[(x, 27.2, Z - 8.2), (x, 36.0, Z), (x, 27.2, Z + 8.8)] for x in (-51.7, -30.0)], angle=20)
    G = facing(-51.5, Z, -1, 0)
    k.poly(stone, G(-8.8, 27, 0), G(8.2, 27, 0), G(0, 36, 0))
    tall_window(k, trim, glass, G, 0, 13, 24, 2.2, 3)
    for s in (-5.4, 5.4):
        tall_window(k, trim, glass, G, s, 15, 22, 1.0, 1)
    for z0, z1 in ((Z + 8.6, 19.5), (-19.5, Z - 8.0)):
        cube(k, stone, -51.4, t0, z0, z1, 0, 13.0, 4.6)
        e = 1 if z1 > 0 else -1
        k.poly(roof2, (-51.4, 13.1, z1 if e > 0 else z0), (t0, 13.1, z1 if e > 0 else z0), (t0, 17.6, z0 if e > 0 else z1), (-51.4, 17.6, z0 if e > 0 else z1))
        G = facing(-44.8, z1 if e > 0 else z0, 0, e)
        for s in (-3.2, 3.2):
            tall_window(k, trim, glass, G, s, 3.6, 11, 1.3, 2)
        ledge(k, trim, G, -6.6, 6.6, 12.6, 0.6, 0, 0.5)
    for e, x0, x1, zz in ((-1, -21.5, 0.0, 29.0), (1, -21.5, 0.5, 31.0)):
        z0, z1 = sorted((Z + e * aisle, e * zz))
        cube(k, stone, x0, x1, z0, z1, 0, 15.0, 4.6)
        k.poly(roof2, (x0, 15.1, z0), (x1, 15.1, z0), (x1, 15.1, z1), (x0, 15.1, z1))
        G = facing((x0 + x1) / 2, e * zz, 0, e)
        half = (x1 - x0) / 2
        for s in spread(-half, half, 7.0):
            tall_window(k, trim, glass, G, s, 3.6, 13.0, 2.2, 3)
            peak(k, trim, G, s, 2.9, 11.4, 17.6, 0.5, 0.3, 3)
        for i in range(4):
            s = -half + 0.6 + (2 * half - 1.2) * i / 3
            k.box(stone, (1.1, 15.6, 1.8), (s, 0, 0.7), G)
            spike(k, trim, G, s, 15.6, 0.9, 0.9, 6.5)
        ledge(k, trim, G, -half, half, 14.6, 0.6, 0, 0.5)
        fence(k, trim, G, -half, half, 15.2, 1.1, 0.3, 1.2)
        E = facing(x1, (z0 + z1) / 2, 1, 0)
        tall_window(k, trim, glass, E, 0, 9.6, 13.4, 1.6, 2)
    return k.node("strasbourg-cathedral", 8.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ a tower of the Ponts Couverts
def tower():
    k = Kit()
    ms = [mat("pc_a", 0xAA977D, 0.95), mat("pc_b", 0xAF9C82, 0.95), mat("pc_c", 0xA59278, 0.96)]
    dark, trim, tile, tile2 = mat("pc_dark", 0x2B2724, 0.8), mat("pc_trim", 0xA57C6A, 0.93), mat("pc_tile", 0x6F6052, 0.93), mat("pc_tile2", 0x7B6B5B, 0.93)
    h, H = 4.4, 22.4
    import random
    rnd = random.Random(7)
    for name, F, half in onto(-h, h, -h, h):
        n = 26
        for j in range(n):
            y0, y1 = -3 + (H + 3) * j / n, -3 + (H + 3) * (j + 1) / n
            cuts = [-half] + sorted(half * (q + rnd.uniform(-0.16, 0.16)) for q in (-0.5, 0.0, 0.5)) + [half]
            for a, b in zip(cuts, cuts[1:]):
                k.poly(rnd.choice(ms), F(a, y0, 0), F(b, y0, 0), F(b, y1, 0), F(a, y1, 0))
        for s in (-2.9, -0.97, 0.97, 2.9):
            arched(k, dark, F, s, 19.4, 21.0, 0.34, 0.04, 6)
            hoop(k, ms[1], F, s, 20.66, 0.34, 0.14, 0, 0.06, 6)
        for s, y in ((-2.2, 15.6), (2.2, 15.4), (-2.2, 11.8), (2.1, 12.0), (-1.8, 8.0), (-1.0, 4.2)):
            k.poly(dark, F(s - 0.09, y, 0.03), F(s + 0.09, y, 0.03), F(s + 0.09, y + 1.0, 0.03), F(s - 0.09, y + 1.0, 0.03))
        for s, y, w, t in ((0.4, 13.6, 0.32, 0.8), (2.4, 5.0, 0.3, 0.9), (-2.2, 0.1, 0.42, 1.8), (0.2, 0.1, 0.62, 2.1)):
            k.poly(trim, F(s - w - 0.16, y - 0.1, 0.03), F(s + w + 0.16, y - 0.1, 0.03), F(s + w + 0.16, y + t + 0.18, 0.03), F(s - w - 0.16, y + t + 0.18, 0.03))
            k.poly(dark, F(s - w, y, 0.06), F(s + w, y, 0.06), F(s + w, y + t, 0.06), F(s - w, y + t, 0.06))
        for j in range(5):
            for s in (-3.6, -1.2, 1.2, 3.6):
                k.box(dark, (0.16, 0.16, 0.06), (s + 0.3 * (j % 2), 3.4 + j * 3.6, 0.0), F)
        k.box(trim, (2 * half + 0.5, 0.3, 0.4), (0, H - 0.1, 0.1), F)
    # The roof: steep, its foot kicked out, two rows of colour.
    rows = [(h + 0.5, H), (h - 0.2, H + 1.0), (h * 0.62, H + 3.3), (h * 0.3, H + 5.4), (0.14, H + 7.0)]
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        k.grid((tile, tile2)[i % 2], [[(e * q[0], q[1], f * q[0]) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q in (a, b)], True, 20)
    k.poly(tile, *[(e * (h + 0.5), H, f * (h + 0.5)) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(dark, [(0.16, H + 6.9), (0.05, H + 7.4), (0.04, H + 8.4)], 5, (0, 0, 0), angle=30)
    k.box(mat("pc_foot", 0xB9A68C, 0.95), (2 * h + 1.0, 0.6, 2 * h + 1.0), (0, -0.4, 0))
    return k.node("strasbourg-tower", 3.0, 0.5, 14, broad=True)


# ------------------------------------------------------------------------ the Barrage Vauban
def barrage():
    # x towards the towers; z along it; y 0 the quays, the water some 4 m below.
    k = Kit()
    stone, plaster, trim = mat("bv_stone", 0xA88877, 0.95), mat("bv_plaster", 0xCDC3AE, 0.93), mat("bv_trim", 0xB48F7D, 0.93)
    dark, glass, grass, iron = mat("bv_dark", 0x272523, 0.85), mat("bv_glass", 0x4A5152, 0.4, 0.2), mat("bv_grass", 0x6E8347, 0.98), mat("bv_iron", 0x3A3F40, 0.6, 0.3)
    L, W, N = 60.0, 6.6, 13
    g = 2 * L / N
    for e in (-1, 1):
        F = facing(e * W, 0, e, 0)
        for i in range(N):
            s = -L + g * (i + 0.5)
            k.arch(stone, F, s - g / 2, s + g / 2, -6.0, 1.6, s, g * 0.36, -2.2, -6.0, 13.0 if e > 0 else 0.6, 9, (0.35, 0.15), inside=stone)
            # The cutwater between two arches.
            for q in ((s - g / 2,) if i else ()):
                k.grid(stone, [[F(q - 0.95, y, 0), F(q, y, 1.9), F(q + 0.95, y, 0)] for y in (-6.0, -1.4)], angle=20)
                k.poly(trim, F(q - 0.95, -1.4, 0), F(q, -1.4, 1.9), F(q + 0.95, -1.4, 0), F(q, -0.4, 0))
            # Two storeys over each: a pair of round-headed windows.
            for t in (-1.35, 1.35):
                arched(k, trim, F, s + t, 2.9, 6.5, 0.95, 0.03, 8)
                arched(k, glass, F, s + t, 3.05, 6.3, 0.72, 0.06, 8)
                hoop(k, trim, F, s + t, 5.58, 0.74, 0.3, 0, 0.16, 8)
                k.poly(trim, F(s + t - 0.05, 3.05, 0.09), F(s + t + 0.05, 3.05, 0.09), F(s + t + 0.05, 6.2, 0.09), F(s + t - 0.05, 6.2, 0.09))
                k.poly(trim, F(s + t - 0.7, 4.6, 0.09), F(s + t + 0.7, 4.6, 0.09), F(s + t + 0.7, 4.7, 0.09), F(s + t - 0.7, 4.7, 0.09))
            upright(k, trim, F, s - g / 2 + (0.5 if i == 0 else 0), 1.6, 7.6, 0.9, 0, 0.16)
        wall(k, plaster, F, -L, L, 1.6, 7.6, 0, 4.6)
        ledge(k, trim, F, -L, L, 1.4, 0.4, 0, 0.3)
        k.cornice(trim, F, -L, L, [(0, 7.4), (0.25, 7.5), (0.5, 7.9), (0.5, 8.3), (0.1, 8.5), (0.1, 9.3), (-0.4, 9.3), (-0.4, 8.7)], False)
        n = 60
        for i in range(n + 1):
            k.box(iron, (0.06, 1.0, 0.06), (-L + 2 * L * i / n, 9.3, -0.15), F)
        for y in (9.8, 10.25):
            k.box(iron, (2 * L, 0.06, 0.06), (0, y, -0.15), F)
    k.poly(grass, (-W + 0.4, 8.75, -L), (W - 0.4, 8.75, -L), (W - 0.4, 8.75, L), (-W + 0.4, 8.75, L))
    k.box(mat("bv_path", 0xB7AB98, 0.95), (3.0, 0.12, 2 * L - 4), (0, 8.72, 0))
    for e in (-1, 1):
        # A gatehouse at each bank: a big round door, a gable.
        F = facing(0, e * L, 0, e)
        wall(k, plaster, F, -W, W, -6, 9.3, 0.0, 4.4)
        F = facing(0, e * (L + 0.3), 0, e)
        for i in range(2):
            hoop(k, trim, F, 0, 3.4, 2.0 + i * 0.4, 0.4, -0.3, 0.2 - i * 0.08, 12)
        arched(k, dark, F, 0, 0.0, 5.4, 2.0, -0.2, 12)
        for s in (-W + 0.8, W - 0.8, -3.2, 3.2):
            upright(k, trim, F, s, 0, 7.6, 0.8, -0.3, -0.05)
        k.cornice(trim, F, -W, W, [(-0.3, 7.4), (0, 7.5), (0.3, 7.9), (0.3, 8.3), (-0.3, 8.5)], False)
    return k.node("barrage-vauban", 3.0, 0.5, 12, broad=True)


BUILD = {"strasbourg-cathedral": cathedral, "strasbourg-tower": tower, "barrage-vauban": barrage}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

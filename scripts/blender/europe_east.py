"""Eastern Europe's landmarks for City Drive, as europe_north.py: Moscow's St Basil's, St Petersburg's St Isaac's and
the Saviour on the Blood, Krakow's square, Warsaw's Palace of Culture, and more.
  python europe_east.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_more import lancet, spire  # noqa: E402,F401
from europe_north import dormer, fence, pierced, pointed, tall_window  # noqa: E402,F401
from europe_south import lead_dome  # noqa: E402,F401
from europe_west import block, bowed, off, sides, top  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, slated, spike, upright  # noqa: E402,F401
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, rose, statue, temple_front  # noqa: E402,F401
from rome import cupola, flat, giant, horse, person, window  # noqa: E402,F401

# An onion's outline: how wide at how high, both as parts of its own.
ONION = ((0.62, 0.0), (0.84, 0.07), (0.98, 0.18), (1.0, 0.27), (0.95, 0.37), (0.82, 0.48), (0.62, 0.59), (0.41, 0.69), (0.24, 0.79), (0.12, 0.89), (0.05, 1.0))


def onion(k, ms, x, z, r, y0, y1, kind="plain", n=16, gold=None, cross=1.0):
    """A Russian dome. kind: plain, ribs, swirl ( ribs that wind round it ), studs ( little points in two
    colours ) or zigzag; ms its colours."""
    rows = [(a * r, mix(y0, y1, t)) for a, t in ONION]
    at = lambda i, j, d=0.0: (x + math.cos(TAU * i / n) * (rows[j][0] + d), rows[j][1], z + math.sin(TAU * i / n) * (rows[j][0] + d))  # noqa: E731
    m = len(rows) - 1
    if kind == "plain":
        k.turned(ms[0], rows, n * 2, (x, 0, z), angle=50)
    elif kind in ("ribs", "swirl"):
        # Rounded ribs: two faces each, a deep line between, the colours taking turns.
        turn = 1.15 if kind == "swirl" else 0.0
        for i in range(n):
            line = []
            for j in range(m + 1):
                a = i + turn * (rows[j][1] - y0) / (y1 - y0) * 3
                line.append([at(a, j), at(a + 0.28, j, r * 0.075 * ONION[j][0]), at(a + 0.72, j, r * 0.075 * ONION[j][0]), at(a + 1, j)])
            k.grid(ms[i % len(ms)], line, angle=30)
    elif kind == "net":
        # Big gold diamonds in a green net.
        k.turned(ms[0], rows, n * 2, (x, 0, z), angle=50)
        for way in (-1, 1):
            for i in range(n):
                k.pipe(ms[1], [at(i + way * 3.4 * j / m, j, 0.03) for j in range(m + 1)], [r * 0.055 * max(0.3, ONION[j][0]) for j in range(m + 1)], 4, caps=False)
    elif kind == "studs":
        for j in range(m):
            for i in range(n):
                q = [at(i + (j % 2) * 0.5, j), at(i + 1 + (j % 2) * 0.5, j), at(i + 1 + (j % 2) * 0.5, j + 1), at(i + (j % 2) * 0.5, j + 1)]
                c = at(i + 0.5 + (j % 2) * 0.5, j, r * 0.13 * (ONION[j][0] + ONION[j + 1][0]) / 2)
                c = (c[0], (q[0][1] + q[2][1]) / 2, c[2])
                k.add(ms[(i + j) % len(ms)], q + [c], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 5)
    else:
        for j in range(m):
            for i in range(n):
                up = 1 if i % 2 else -1
                a, b, c, d = at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)
                p, q = ms[j % len(ms)], ms[(j + 1) % len(ms)]
                if up > 0:
                    k.poly(p, a, b, c)
                    k.poly(q, a, c, d)
                else:
                    k.poly(p, a, b, d)
                    k.poly(q, b, c, d)
    if gold:
        k.ball(gold, r * 0.1 + 0.08, (x, y1 + r * 0.05, z), segs=8, rings=6)
        h = cross
        k.box(gold, (0.12, 2.4 * h, 0.12), (x, y1, z))
        k.box(gold, (0.09, 0.12, 1.1 * h), (x, y1 + 1.55 * h, z))
        k.box(gold, (0.09, 0.1, 0.6 * h), (x, y1 + 1.95 * h, z))


def kokoshniks(k, m, back, x, z, r, y, n, rise, turn=0.0, d=0.35):
    """A ring of the little round-and-pointed gables Russian churches wear like petals."""
    for i in range(n):
        F = around(turn + TAU * (i + 0.5) / n, r * math.cos(math.pi / n), 0, x, z)
        h = math.tan(math.pi / n) * r * math.cos(math.pi / n) * 1.04
        head = [(-h, y), (-h, y + rise * 0.2), (-h * 0.86, y + rise * 0.55), (-h * 0.45, y + rise * 0.82), (0, y + rise), (h * 0.45, y + rise * 0.82), (h * 0.86, y + rise * 0.55), (h, y + rise * 0.2), (h, y)]
        k.poly(back, *[F(s * 0.8, y + (t - y) * 0.84, d * 0.7) for s, t in head])
        k.grid(m, [[F(s, t, 0) for s, t in head], [F(s, t, d) for s, t in head], [F(s * 0.78, y + (t - y) * 0.82, d) for s, t in head], [F(s * 0.78, y + (t - y) * 0.82, d * 0.6) for s, t in head]], angle=25)


# ------------------------------------------------------------------------ Moscow: St Basil's
def st_basils():
    # Nine churches on one foot: a tent in the middle, four big domes round it, four small ones between; -z looks up Red Square.
    k = Kit()
    brick, white, dark = mat("sb_brick", 0x9C4A38, 0.9), mat("sb_white", 0xE3DBCB, 0.88), mat("sb_dark", 0x241F1F, 0.5)
    green, gold = mat("sb_green", 0x3F7A58, 0.55, 0.1), mat("sb_gold", 0xE4B545, 0.28, 0.6)
    deep, teal = mat("sb_deep", 0x2F6E4C, 0.5), mat("sb_teal", 0x2E6E78, 0.5)
    blue, red, yellow, pale, lime = mat("sb_blue", 0x2F5FA8, 0.5), mat("sb_red", 0xB0352E, 0.55), mat("sb_yellow", 0xE0B23E, 0.5), mat("sb_pale", 0xE9E6DC, 0.5), mat("sb_lime", 0x4F9A5E, 0.5)
    cx, cz = -2.8, 2.5
    # The foot: an eight-sided arcade, a painted gallery on it, green roofs.
    for r, y0, y1 in ((20.5, 0, 6.2), (19.6, 6.2, 11.6)):
        k.turned(brick, [(r, y0), (r, y1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, cx, cz)
            half = r * math.sin(math.pi / 8)
            n = 5
            for q in range(n):
                s = -half + (q + 0.5) * 2 * half / n
                w = half / n
                if not y0:
                    k.poly(dark, F(s - w * 0.62, 0.2, 0.05), F(s + w * 0.62, 0.2, 0.05), F(s + w * 0.62, 3.6, 0.05), F(s, 4.6, 0.05), F(s - w * 0.62, 3.6, 0.05))
                    k.pipe(white, [F(s - w * 0.7, 0.2, 0.12), F(s - w * 0.7, 3.6, 0.12), F(s, 4.8, 0.12), F(s + w * 0.7, 3.6, 0.12), F(s + w * 0.7, 0.2, 0.12)], 0.14, 4, caps=False)
                else:
                    bowed(k, dark, white, F, s, 7.4, 10.2, w * 0.5, 0.18, False, 5)
                k.box(white if y0 else brick, (0.5, y1 - y0, 0.34), (s + w, y0, 0.1), F)
            for y in (y1 - 0.7, y1 - 0.2):
                k.cornice(white, F, -half - 0.2, half + 0.2, [(0, y - 0.15), (0.34, y), (0.34, y + 0.2), (0, y + 0.3)], False)
            for q in range(10):
                k.box(green if q % 2 else white, (0.7, 0.7, 0.12), (-half + (q + 0.5) * half / 5, y0 + 0.5 if y0 else y1 - 1.7, 0.08), F)
    k.turned(green, [(20.4, 11.6), (9, 14.6)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    # The porches over the stairs, each under a tent of green and white.
    for x, z in ((-22.5, -7), (-22.5, 11), (4.5, -19.5), (-9, -19.5)):
        k.box(brick, (5.4, 5.4, 5.4), (x, 0, z))
        for ax, az in SIDES:
            F = facing(x + ax * 2.7, z + az * 2.7, ax, az)
            bowed(k, dark, white, F, 0, 0.2, 4.2, 1.5, 0.3, False)
            k.cornice(white, F, -2.8, 2.8, [(0, 5.0), (0.3, 5.2), (0.3, 5.5), (0, 5.6)], False)
        kokoshniks(k, white, green, x, z, 3.7, 5.4, 4, 1.5, math.pi / 4)
        k.turned(green, [(2.9, 5.6), (0.1, 11)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.ball(gold, 0.24, (x, 11.2, z), segs=8, rings=5)

    def church(x, z, r, base, drum, y0, y1, big, kind, ms):
        """One of the eight: an eight-sided body, three rings of petals, a drum with slits, its own dome."""
        k.turned(brick, [(r, 0), (r, base)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            h = r * math.sin(math.pi / 8)
            bowed(k, dark, white, F, 0, base - r * 1.15, base - r * 0.35, h * 0.3, 0.2, False, 5)
            for s in (-h, h):
                k.box(white, (0.34, base - 9, 0.4), (s, 9, 0), F)
            if big:
                # Tall white gables drawn on the brick, one in another.
                for q in (1.0, 0.62):
                    k.pipe(white, [F(-h * 0.8 * q, 12, 0.06), F(0, 12 + (base - 13) * q, 0.06), F(h * 0.8 * q, 12, 0.06)], 0.13, 4, caps=False)
        k.turned(white, [(r, base - 0.5), (r + 0.4, base - 0.1), (r + 0.4, base + 0.1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(green, [(r + 0.5, base + 0.1), (r + 0.5, base + 0.3), (r, base + 0.5)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        kokoshniks(k, white, brick, x, z, r + 0.15, base + 0.3, 8, r * 0.52, math.pi / 8)
        kokoshniks(k, white, green, x, z, r * 0.86, base + r * 0.42, 8, r * 0.46, 0)
        if big:
            kokoshniks(k, white, brick, x, z, r * 0.74, base + r * 0.8, 8, r * 0.42, math.pi / 8)
        k.turned(brick, [(r * 0.86, base), (r * 0.62, base + r * 1.1), (drum, base + r * 1.2), (drum, y0 - 0.5)], 16, (x, 0, z), angle=25)
        for i in range(8):
            F = around(TAU * i / 8, drum, 0, x, z)
            k.box(white, (0.34, y0 - base - r * 1.25, 0.24), (0, base + r * 1.2, 0), around(TAU * (i + 0.5) / 8, drum, 0, x, z))
            bowed(k, dark, white, off(F, 0.04), 0, base + r * 1.35, y0 - 1.2, drum * 0.16, 0.16, False, 5)
        k.turned(white, [(drum, y0 - 0.9), (drum + 0.36, y0 - 0.6), (drum + 0.36, y0 - 0.2), (drum, y0)], 16, (x, 0, z), angle=25)
        onion(k, ms, x, z, drum * (1.5 if big else 1.42), y0, y1, kind, 16, gold, 1.0 if big else 0.8)

    church(-17.8, 1.5, 4.4, 19.0, 2.75, 28.6, 38.4, True, "studs", (red, deep))
    church(11.3, 5.3, 4.3, 18.0, 2.75, 27.6, 37.4, True, "swirl", (deep, pale))
    church(-0.8, -10.0, 4.5, 18.0, 2.9, 27.6, 38.0, True, "ribs", (blue, pale))
    church(-4.8, 17.3, 4.4, 18.0, 2.75, 27.6, 37.4, True, "zigzag", (red, pale))
    church(4.8, 10.6, 3.2, 14.0, 1.8, 20.6, 27.4, False, "swirl", (lime, pale))
    church(-10.5, -5.3, 3.2, 14.0, 1.8, 20.6, 27.4, False, "net", (yellow, deep))
    church(-12.3, 9.8, 3.2, 14.0, 1.8, 20.6, 27.4, False, "swirl", (red, lime))
    church(6.5, -3.8, 3.2, 14.0, 1.8, 20.6, 27.4, False, "studs", (teal, teal, red))
    # Basil's own small chapel at the corner, low, with a spiky green dome.
    k.turned(brick, [(4.6, 0), (4.6, 8)], 8, (14.6, 0, -4), turn=math.pi / 8, angle=20)
    kokoshniks(k, white, green, 14.6, -4, 4.8, 8, 8, 2.2, math.pi / 8)
    k.turned(green, [(4.6, 8.4), (1.8, 10.4), (1.5, 10.6), (1.5, 13.6)], 12, (14.6, 0, -4), angle=25)
    onion(k, (lime, red, yellow), 14.6, -4, 2.5, 13.6, 19.4, "studs", 14, gold, 0.8)
    # The tent in the middle.
    k.turned(brick, [(7.0, 0), (7.0, 29.6)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for y, r in ((29.4, 7.2), (31.6, 6.4), (33.6, 5.6)):
        kokoshniks(k, white, brick, cx, cz, r, y, 8, 3.0, math.pi / 8 if y != 31.6 else 0)
    for i in range(8):
        F = around(TAU * i / 8, 7.0 * math.cos(math.pi / 8), 0, cx, cz)
        bowed(k, dark, white, F, 0, 20, 27.4, 1.0, 0.24)
        for s in (-2.65, 2.65):
            k.box(white, (0.5, 29, 0.5), (s, 0, 0), F)
    k.turned(brick, [(5.4, 29.6), (4.7, 36.4), (4.7, 40.2)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 4.7 * math.cos(math.pi / 8), 0, cx, cz)
        bowed(k, dark, white, F, 0, 36.8, 39.4, 0.7, 0.18, False)
        k.box(white, (0.4, 4, 0.4), (1.8, 36.4, 0), F)
    k.turned(green, [(4.7, 39.6), (5.6, 40.3), (5.6, 40.6), (4.9, 41)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.turned(brick, [(4.9, 41), (1.35, 55.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(white, [(cx + math.cos(a) * r, y, cz + math.sin(a) * r) for r, y in ((4.95, 41), (1.4, 55.4))], [0.22, 0.12], 4, caps=False)
        F = around(TAU * i / 8, 0, 0, cx, cz)
        # A green toothed edge at its foot, gold beads up it.
        for q in (-1.25, 0, 1.25):
            k.poly(green, F(q - 0.62, 41.05, 4.62), F(q + 0.62, 41.05, 4.62), F(q, 42.7, 4.24))
        for j in range(9):
            y = 42.4 + j * 1.35
            r = mix(4.9, 1.35, (y - 41) / 14.4) * math.cos(math.pi / 8)
            for q in (-0.45, 0.45) if r > 2.2 else (0,):
                k.ball(gold, 0.15, F(q * r * 0.5, y, r + 0.05), segs=4, rings=3)
    k.turned(white, [(1.35, 55), (1.8, 55.4), (1.8, 55.8), (1.3, 56), (1.3, 58)], 8, (cx, 0, cz), angle=20)
    onion(k, (gold,), cx, cz, 2.3, 58, 62.6, "plain", 10, gold, 1.3)
    # The bell tower, a tent of its own striped green and white.
    x, z = 17.3, 20.8
    k.turned(brick, [(5.6, 0), (5.6, 8.6)], 4, (x, 0, z), turn=math.pi / 4, angle=20)
    k.turned(brick, [(4.0, 8.6), (4.0, 13.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 4.0 * math.cos(math.pi / 8), 0, x, z)
        bowed(k, dark, white, F, 0, 9.4, 12.6, 0.9, 0.2, False)
    k.turned(white, [(4.0, 13), (4.5, 13.4), (4.5, 14)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        for j in range(8):
            a0, a1 = TAU * (i + 0.5) / 8, TAU * (i + 1.5) / 8
            r0, r1 = mix(4.4, 0.5, j / 8), mix(4.4, 0.5, (j + 1) / 8)
            y0, y1 = 14 + j * 1.8, 15.8 + j * 1.8
            k.poly((green, white)[j % 2], (x + math.cos(a0) * r0, y0, z + math.sin(a0) * r0), (x + math.cos(a1) * r0, y0, z + math.sin(a1) * r0), (x + math.cos(a1) * r1, y1, z + math.sin(a1) * r1), (x + math.cos(a0) * r1, y1, z + math.sin(a0) * r1))
    onion(k, (gold,), x, z, 0.95, 28.2, 30.6, "plain", 8, gold, 0.8)
    return k.node("st-basils", 5.0, 0.46, 16, broad=True)


# ------------------------------------------------------------------------ St Petersburg: St Isaac's, the Saviour on the Blood
def portico(k, stone, trim, col, F, w, y, rise, n, deep, r, foot, rows=1):
    """A front of great columns under a pediment, standing `deep` before its wall; F is that wall."""
    for j in range(rows):
        for i in range(n if not j else 4):
            q = i if not j else (0, 2, n - 3, n - 1)[i]
            giant(k, col, F, -w + r * 1.5 + q * (2 * w - 3 * r) / (n - 1), deep - r * 1.5 - j * r * 4.2, foot, y, r, 14)
    k.box(trim, (2 * w, y * 0.0 + r * 3.4, deep), (0, y, deep / 2), F)
    k.cornice(trim, off(F, deep), -w - 0.4, w + 0.4, [(0, y + r * 3.0), (r * 1.0, y + r * 3.6), (r * 1.0, y + r * 4.0), (0, y + r * 4.2)])
    y1 = y + r * 4.0
    k.poly(stone, F(-w, y1, deep - 0.3), F(w, y1, deep - 0.3), F(0, y1 + rise, deep - 0.3))
    for e in (-1, 1):
        k.pipe(trim, [F(e * (w + 0.7), y1 + 0.1, deep + 0.3), F(0, y1 + rise + 0.5, deep + 0.3)], r * 0.55, 4)
        k.poly(stone, F(e * (w + 0.7), y1 + 0.2, deep + 0.5), F(0, y1 + rise + 0.8, deep + 0.5), F(0, y1 + rise + 0.8, -2), F(e * (w + 0.7), y1 + 0.2, -2))


def st_isaacs():
    k = Kit()
    stone, trim, dark = mat("si_stone", 0x8D8A84, 0.88), mat("si_trim", 0xA19D95, 0.86), mat("si_dark", 0x22272B, 0.35, 0.2)
    red, bronze, gold = mat("si_red", 0x7A4A40, 0.35), mat("si_bronze", 0x4A5A4E, 0.55, 0.35), mat("si_gold", 0xE8BC4C, 0.2, 0.75)
    roof = mat("si_roof", 0x5E6A66, 0.7, 0.2)
    zc = 1.0
    block(k, stone, -33, 31, zc - 32.5, zc + 32.5, 33)
    top(k, roof, -33, 31, zc - 32.5, zc + 32.5, 33.1)
    for F, half, out, w, n, rows in ((facing(-1, zc + 32.5, 0, 1), 32, 7.6, 19.4, 8, 2), (facing(-1, zc - 32.5, 0, -1), 32, 7.6, 19.4, 8, 2),
                                     (facing(31, zc, 1, 0), 32.5, 9.6, 21, 8, 1), (facing(-33, zc, -1, 0), 32.5, 9.6, 21, 8, 1)):
        portico(k, stone, trim, red, F, w, 21.4, 7.6, n, out, 0.95, 4.0, rows)
        # Bronze figures on the pediment's corners and point, reliefs in it.
        for s, y in ((-w, 25.4), (0, 33.4), (w, 25.4)):
            statue(k, bronze, F(s, y, out - 0.6), 4.0, triangles=120)
        for i in range(9):
            q = -w * 0.6 + i * w * 0.15
            up = 7.0 * (1 - abs(q) / w)
            person(k, bronze, F(q, 25.9, out + 0.1), min(3.6, up * 0.7), 5)
        for i in range(9):
            t = 4.0 - i * 0.42
            k.box(trim, (2 * w + 2 + i * 0.8, 0.44, out + 1.2 + i * 0.8), (0, t - 0.42, (out + 1.2 + i * 0.8) / 2), F)
        # The wall behind: great doors of bronze, tall windows, pilasters at its ends.
        k.poly(bronze, F(-2.6, 4, 0.1), F(2.6, 4, 0.1), F(2.6, 15.4, 0.1), F(-2.6, 15.4, 0.1))
        for s in (-10.5, 10.5):
            window(k, trim, dark, F, s, 6.0, 1.9, 8.4, 1, 0.05, 0.5)
        for e in (-1, 1):
            for s in (half - 1.4, half - 9.6):
                flat(k, trim, F, e * s, 4, 25.2, 2.0, 0.9)
            window(k, trim, dark, F, e * (half - 5.5), 6.4, 1.7, 9.6, 1, 0.05, 0.5)
            k.poly(dark, F(e * (half - 5.5) - 1.2, 28.4, 0.06), F(e * (half - 5.5) + 1.2, 28.4, 0.06), F(e * (half - 5.5) + 1.2, 30.8, 0.06), F(e * (half - 5.5) - 1.2, 30.8, 0.06))
        for y, d in ((3.6, 0.5), (24.8, 1.5), (32.4, 1.0)):
            k.cornice(trim, F, -half - d, half + d, [(0, y - 0.8), (d, y - 0.2), (d, y + 0.4), (0, y + 0.7)], False)
        for e in (-1, 1):
            # Angels with lamps at the four corners.
            statue(k, bronze, F(e * (half - 1.6), 33.6, -1.6), 4.6, wings=True, triangles=160)
    # Four bell towers, each with a gilded cap.
    for a in (-1, 1):
        for c in (-1, 1):
            x, z = -1 + a * 24.6, zc + c * 25.4
            k.box(stone, (9.6, 4.0, 9.6), (x, 33, z))
            for ax, az in SIDES:
                F = facing(x + ax * 3.6, z + az * 3.6, ax, az)
                k.arch(stone, F, -3.6, 3.6, 37, 46, 0, 1.5, 42.4, 37.6, 0.8, 10, (0.4, 0.2), dark)
                for s in (-2.9, 2.9):
                    giant(k, red, F, s, 0.8, 37.2, 45, 0.42, 9)
                k.cornice(trim, F, -4.6, 4.6, [(0.6, 45), (1.5, 45.6), (1.5, 46.2), (0, 46.4)])
            k.turned(gold, [(4.0, 46.4), (3.9, 48), (3.2, 50), (1.9, 51.4), (0.9, 52), (0.9, 54), (0.5, 54.8), (0.1, 55.6)], 20, (x, 0, z), angle=40)
            k.box(gold, (0.14, 2.2, 0.14), (x, 55.4, z))
            k.box(gold, (1.1, 0.14, 0.14), (x, 56.7, z))
    # The drum: twenty-four red columns standing free round it, a gallery with angels, the gilded dome.
    x, z = -1.0, zc
    k.turned(stone, [(18.4, 33), (18.4, 40), (18.8, 40.4), (18.8, 41.4), (13.6, 41.4), (13.6, 58), (17.4, 58), (18.4, 58.6), (18.4, 60.2), (17.8, 60.4)], 48, (x, 0, z), angle=25)
    for i in range(24):
        F = around(TAU * i / 24, 16.9, 0, x, z)
        giant(k, red, F, 0, 0, 41.4, 57, 0.86, 12)
        k.box(trim, (0.9, 1.6, 0.9), (0, 60.4, 0.6), F)
        if i % 2 == 0:
            statue(k, bronze, F(0, 62.0, 0.6), 3.0, triangles=70)
        G = around(TAU * (i + 0.5) / 24, 13.6, 0, x, z)
        if i % 2:
            bowed(k, dark, trim, off(G, 0.04), 0, 43.6, 54.4, 1.0, 0.24)
        fence(k, trim, around(TAU * (i + 0.5) / 24, 17.9 * math.cos(TAU / 48), 0, x, z), -1.9, 1.9, 60.4, 1.3, 0, 0.8)
    k.turned(trim, [(17.4, 57), (18.0, 57.4), (18.0, 58.2), (17.0, 58.6)], 48, (x, 0, z), angle=25)
    k.turned(stone, [(14.0, 60), (14.0, 67.4), (14.8, 68), (14.8, 68.8), (13.9, 69)], 48, (x, 0, z), angle=25)
    for i in range(24):
        F = around(TAU * i / 24, 14.0, 0, x, z)
        window(k, trim, dark, F, 0, 62, 0.8, 3.6, 0, 0.03, 0.2)
    dome = [(13.8 * math.cos(t), 69 + 15.4 * math.sin(t)) for t in [math.pi / 2 * i / 12 * 0.9 for i in range(13)]]
    k.turned(gold, dome, 48, (x, 0, z), angle=40)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(gold, [(x + math.cos(a) * (r + 0.05), y, z + math.sin(a) * (r + 0.05)) for r, y in dome], 0.24, 4, caps=False)
    for i in range(12):
        F = around(TAU * (i + 0.5) / 12, dome[3][0], 0, x, z)
        k.box(gold, (1.7, 2.0, 1.8), (0, dome[3][1] - 0.8, -0.5), F)
        k.poly(dark, *disc(F, 0.6, 0.45, 0, dome[3][1] + 0.3, 12))
    y = dome[-1][1]
    k.turned(stone, [(3.4, y - 0.4), (3.4, y + 0.6), (1.9, y + 0.8), (1.9, y + 7.6)], 16, (x, 0, z), angle=25)
    for i in range(8):
        F = around(TAU * i / 8, 2.7, 0, x, z)
        giant(k, trim, F, 0, 0, y + 0.8, y + 7.2, 0.32, 8)
        k.poly(dark, *[around(TAU * (i + 0.5) / 8, 1.94, 0, x, z)(q, t) for q, t in ((-0.5, y + 1.4), (0.5, y + 1.4), (0.5, y + 6), (-0.5, y + 6))])
    k.turned(gold, [(3.3, y + 7.4), (3.3, y + 8.2), (2.5, y + 9.4), (1.2, y + 11), (0.7, y + 11.6), (0.8, y + 12.6), (0.1, y + 13.4)], 20, (x, 0, z), angle=35)
    k.box(gold, (0.3, 5.0, 0.3), (x, y + 13, z))
    k.box(gold, (0.3, 0.3, 2.6), (x, y + 16, z))
    return k.node("st-isaacs", 7.0, 0.5, 14, broad=True)


def saviour_on_blood():
    # -x is its bell tower over the canal, +x the three round ends. Enamel domes round a tall tent.
    k = Kit()
    brick, white, dark = mat("sp_brick", 0x9A5A43, 0.9), mat("sp_white", 0xDDD4C2, 0.86), mat("sp_dark", 0x23262A, 0.35, 0.2)
    green, gold = mat("sp_green", 0x4E8A72, 0.5, 0.15), mat("sp_gold", 0xE6B946, 0.24, 0.65)
    blue, lime, yellow, pale, sky = mat("sp_blue", 0x2C62A6, 0.35), mat("sp_lime", 0x4C9C62, 0.35), mat("sp_yellow", 0xE3B73A, 0.35), mat("sp_pale", 0xECE8DC, 0.4), mat("sp_sky", 0x4FA6B8, 0.35)
    H = 19.0
    block(k, brick, -13, 17, -15.5, 15.5, H)
    slated(k, green, -13.4, 17.4, -6, 6, H + 0.2, H + 6, 0, "x")
    slated(k, green, -4, 8, -15.9, 15.9, H + 0.2, H + 6, 0, "z")
    top(k, green, -13, 17, -15.5, 15.5, H + 0.1)

    def bays(F, half, n, high):
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            w = half / n
            for y, y1 in ((3.0, 6.6), (9.2, 14.6)):
                for q in (-0.3, 0.3):
                    bowed(k, dark, white, F, s + q * w, y, y1, w * 0.2, 0.2, False)
                k.poly(sky, *disc(F, w * 0.22, 0.12, s, y1 + w * 0.42, 10))
                k.grid(white, [disc(F, r, d, s, y1 + w * 0.42, 10) for r, d in ((w * 0.36, 0.05), (w * 0.36, 0.26), (w * 0.22, 0.26), (w * 0.22, 0.12))], True, 30)
            k.box(white, (0.4, high, 0.4), (s + w, 0, 0.1), F)
            # Bright tiles in a row, coats of arms under the windows.
            for j in range(5):
                k.box((sky, yellow, lime, blue, yellow)[j], (w * 0.3, w * 0.3, 0.14), (s - w * 0.8 + j * w * 0.4, 7.4, 0.06), F)
        for y in (2.2, 8.4, high - 2.6, high - 0.4):
            k.cornice(white, F, -half - 0.2, half + 0.2, [(0, y - 0.25), (0.34, y), (0.34, y + 0.25), (0, y + 0.4)], False)

    for e in (-1, 1):
        F = facing(2, e * 15.5, 0, e)
        bays(F, 15, 5, H)
        for i in range(5):
            s = -12 + i * 6.0
            head = [(s - 2.9, H - 0.3), (s - 2.8, H + 1.4), (s - 1.6, H + 2.7), (s, H + 3.8), (s + 1.6, H + 2.7), (s + 2.8, H + 1.4), (s + 2.9, H - 0.3)]
            k.poly(blue if i % 2 else yellow, *[F(q, t, 0.1) for q, t in head])
            k.pipe(white, [F(q, t, 0.25) for q, t in head], 0.28, 4)
            person(k, pale, F(s, H - 0.2, 0.35), 2.4, 5)
        # The south and north porches, a tent over a mosaic.
        k.box(brick, (7.4, 9, 4.4), (-4.0 * (1 if F(1, 0)[0] > F(0, 0)[0] else -1), 0, 2.0), F)
    # Three round ends to the east.
    for z, r, h in ((0, 6.4, 17), (-10.6, 4.2, 13), (10.6, 4.2, 13)):
        k.turned(white if False else brick, [(r, 0), (r, h)], 12, (17, 0, z), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
        k.turned(white, [(r, h - 0.6), (r + 0.4, h - 0.2), (r + 0.4, h + 0.2), (r, h + 0.3)], 12, (17, 0, z), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
        k.turned(gold if not z else green, [(r + 0.3, h + 0.2), (r * 0.8, h + r * 0.45), (r * 0.4, h + r * 0.75), (0.3, h + r * 0.9)], 16, (17, 0, z), a0=-math.pi / 2, a1=math.pi / 2, angle=35)
        for i in range(5 if not z else 3):
            n = 5 if not z else 3
            F = around(-math.pi / 2 + math.pi * (i + 0.5) / n, r * math.cos(math.pi / 24), 0, 17, z)
            for y, y1 in ((3.4, 7), (9, h - 2.6)):
                bowed(k, dark, white, off(F, 0.05), 0, y, y1, 0.62, 0.22, False)
            k.box(sky, (1.0, 0.8, 0.16), (0, 7.9, 0.1), F)
        onion(k, (gold,), 17 + r * 0.25, z, 1.3 if z else 1.8, h + r * 0.95, h + r * 0.95 + (3.4 if z else 4.6), "plain", 10, gold, 0.7)
        k.turned(brick, [(0.9 if not z else 0.65, h + r * 0.5), (0.9 if not z else 0.65, h + r * 0.95)], 10, (17 + r * 0.25, 0, z), angle=30)
    # The four enamelled domes and the tent between them with a fifth.
    for x, z, ms, kind in ((-5.6, -7.6, (blue, pale), "swirl"), (-5.6, 7.6, (lime, yellow), "studs"), (9.6, -7.6, (yellow, lime, pale), "zigzag"), (9.6, 7.6, (sky, pale, yellow), "studs")):
        k.turned(brick, [(3.3, H), (3.3, H + 9.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, 3.3 * math.cos(math.pi / 8), 0, x, z)
            bowed(k, dark, white, F, 0, H + 3, H + 7.4, 0.55, 0.2, False)
            k.box(white, (0.34, 9, 0.34), (1.26, H, 0), F)
        kokoshniks(k, white, sky, x, z, 3.5, H + 8.6, 8, 1.7, math.pi / 8)
        k.turned(white, [(3.3, H + 9.2), (2.6, H + 10.4), (2.6, H + 11)], 12, (x, 0, z), angle=25)
        onion(k, ms, x, z, 3.9, H + 11, H + 21.6, kind, 16, gold, 1.1)
    x, z = 2.0, 0.0
    k.turned(brick, [(5.0, H), (5.0, H + 17)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 5.0 * math.cos(math.pi / 8), 0, x, z)
        bowed(k, dark, white, F, 0, H + 6, H + 13.6, 1.0, 0.26, False)
        k.box(white, (0.45, 17, 0.45), (1.9, H, 0), F)
        k.box(yellow, (1.8, 0.7, 0.14), (0, H + 14.8, 0.06), F)
    kokoshniks(k, white, blue, x, z, 5.3, H + 16.4, 8, 2.8, math.pi / 8)
    kokoshniks(k, white, lime, x, z, 4.4, H + 18.6, 8, 2.3, 0)
    k.turned(brick, [(4.9, H + 17), (1.25, H + 41)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(white, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((4.95, H + 17), (1.3, H + 41))], [0.22, 0.12], 4, caps=False)
        F = around(TAU * i / 8, 0, 0, x, z)
        for j in range(6):
            y = H + 21.6 + j * 3.1
            r = mix(4.9, 1.25, (y - H - 17) / 24) * math.cos(math.pi / 8)
            w = r * 0.2
            k.poly((lime, yellow, sky)[j % 3], F(-w, y - w, r + 0.3), F(w, y - w, r + 0.3), F(w, y + w, r + 0.05), F(-w, y + w, r + 0.05))
    k.turned(white, [(1.25, H + 40.6), (1.7, H + 41), (1.7, H + 41.6), (1.2, H + 42), (1.2, H + 44)], 8, (x, 0, z), angle=20)
    onion(k, (sky, pale, lime), x, z, 2.1, H + 44, H + 50.6, "swirl", 12, gold, 1.6)
    # The bell tower to the west, over the water, its big gilded dome.
    x, z = -21.0, 0.0
    k.box(brick, (16, 16, 13), (-20.6, 0, 0))
    F = facing(-28.6, 0, -1, 0)
    bays(F, 6.5, 2, 16)
    for e in (-1, 1):
        bays(facing(-20.6, e * 6.5, 0, e), 8, 3, 16)
    k.poly(mat("sp_mosaic", 0x3E6FA0, 0.4), F(-2.2, 8.8, 0.5), F(2.2, 8.8, 0.5), F(2.2, 14, 0.5), F(0, 15.6, 0.5), F(-2.2, 14, 0.5))
    person(k, gold, F(0, 9.0, 0.7), 4.4, 6)
    kokoshniks(k, white, brick, x, z, 7.0, 16, 8, 3.0, math.pi / 8)
    k.turned(brick, [(5.9, 16), (5.9, 38)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 5.9 * math.cos(math.pi / 8), 0, x, z)
        k.arch(brick, off(F, 0.16), -2.2, 2.2, 28.4, 37, 0, 1.35, 33.4, 29.4, 0.1, 8, (0.32, 0.2), dark)
        for y in (19, 22, 25):
            for q in (-1.1, 0, 1.1):
                k.box((yellow, sky, lime)[(i + int(y)) % 3], (0.9, 1.9, 0.14), (q, y, 0.06), F)
        k.box(white, (0.5, 22, 0.5), (2.3, 16, 0), F)
        for y in (18, 28, 37.4):
            k.cornice(white, F, -2.4, 2.4, [(0, y - 0.3), (0.4, y), (0.4, y + 0.4), (0, y + 0.5)], False)
    kokoshniks(k, white, sky, x, z, 6.2, 37.8, 8, 2.8, math.pi / 8)
    k.turned(white, [(5.6, 38), (4.6, 40.6), (4.6, 41.6)], 16, (x, 0, z), angle=25)
    onion(k, (gold,), x, z, 6.1, 41.4, 57.6, "plain", 18, gold, 2.0)
    return k.node("saviour-on-blood", 5.0, 0.46, 16, broad=True)


# ------------------------------------------------------------------------ Moscow: the Kremlin's clock tower
def spasskaya_tower():
    # +x looks on Red Square: the gate, the white-stone lace over it, the great clock, a green tent, a red star.
    k = Kit()
    brick, white, dark = mat("kt_brick", 0x8E3B30, 0.9), mat("kt_white", 0xDDD5C6, 0.86), mat("kt_dark", 0x23201F, 0.5)
    green, gold, ruby = mat("kt_green", 0x3E6E58, 0.55, 0.15), mat("kt_gold", 0xE6B946, 0.24, 0.65), mat("kt_ruby", 0xC4262A, 0.25, 0.2)
    k.box(brick, (15, 27, 16), (0, 0, 0))
    k.box(brick, (9, 13, 13), (10, 0, 0))
    for ax, az in SIDES:
        w, d = (8, 7.5) if ax else (7.5, 8)
        F = facing(ax * d, az * d, ax, az)
        for s in (-w + 0.5, w - 0.5):
            k.box(brick, (1.1, 27, 0.5), (s, 0, 0.1), F)
        for y in (13, 20, 26):
            k.cornice(white, F, -w, w, [(0, y - 0.3), (0.3, y), (0.3, y + 0.3), (0, y + 0.4)], False)
        for s in (-4, 0, 4):
            window(k, white, dark, F, s, 15, 0.7, 2.6, 1, 0.02, 0.2)
        # White-stone arches, beasts and little spires in a crown round the top.
        n = 7
        for i in range(n):
            s = -w + (i + 0.5) * 2 * w / n
            k.pipe(white, [F(s + math.cos(math.pi * j / 6) * w / n * 0.8, 27.4 + math.sin(math.pi * j / 6) * 1.7, 0.1) for j in range(7)], 0.17, 4)
            spike(k, white, F, s + w / n, 27, 0.1, 0.42, 4.6)
        k.box(white, (2 * w, 0.5, 0.6), (0, 27, 0.1), F)
    G = facing(14.5, 0, 1, 0)
    for F in (G, facing(-7.5, 0, -1, 0)):
        k.arch(white, off(F, 0.2), -3.4, 3.4, 0, 9.4, 0, 2.3, 5.0, 0, 0.18, 12, (0.4, 0.2), dark)
        window(k, white, mat("kt_icon", 0xA8823E, 0.5, 0.2), F, 0, 10, 0.9, 2.4, 1, 0.1, 0.3)
    for i in range(6):
        k.box(brick, (1.2, 1.6, 0.8), (-5.4 + i * 2.16, 13, -0.4), G)
    k.box(brick, (10.6, 10.6, 10.6), (0, 27, 0))
    for ax, az in SIDES:
        F = facing(ax * 5.3, az * 5.3, ax, az)
        k.grid(gold, [disc(F, r, d, 0, 33.2, 32) for r, d in ((3.25, 0.1), (3.25, 0.6), (2.85, 0.6), (2.85, 0.3))], True, 30)
        k.poly(mat("kt_face", 0x17181A, 0.5), *disc(F, 2.9, 0.34, 0, 33.2, 32))
        for t in range(12):
            a = TAU * t / 12
            k.box(gold, (0.24, 0.6, 0.08), (math.cos(a) * 2.4, 32.9 + math.sin(a) * 2.4, 0.4), F)
        k.pipe(gold, [F(0, 33.2, 0.5), F(1.4, 34.4, 0.5)], 0.13, 4)
        k.pipe(gold, [F(0, 33.2, 0.5), F(-0.3, 30.9, 0.5)], 0.1, 4)
        for s in (-4.7, 4.7):
            k.box(white, (0.7, 10.6, 0.5), (s, 27, 0.1), F)
            spike(k, white, F, s, 37.6, -0.4, 0.8, 5)
        k.cornice(white, F, -5.6, 5.6, [(0, 37), (0.5, 37.4), (0.5, 38), (0, 38.2)])
        gable(k, white, F, 0, 38, 2.4, 2.6, 0.4, 0.6)
    k.turned(brick, [(4.6, 37.6), (4.6, 47)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 4.6 * math.cos(math.pi / 8))
        bowed(k, dark, white, off(F, 0.03), 0, 40, 45.4, 1.05, 0.3, False)
        k.box(white, (0.5, 9.4, 0.5), (1.76, 37.6, 0), F)
    k.turned(white, [(4.6, 46.4), (5.3, 47), (5.3, 47.6), (4.8, 47.8)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(green, [(4.8, 47.8), (1.1, 63.4)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(gold, [(math.cos(a) * r, y, math.sin(a) * r) for r, y in ((4.85, 47.8), (1.15, 63.4))], [0.16, 0.1], 4, caps=False)
        F = around(TAU * i / 8, 0)
        if i % 2 == 0:
            dormer(k, green, green, dark, off(F, 3.9), 0, 50.4, 0.3, 0.5, 1.2, 1.4)
    k.turned(gold, [(1.1, 63.4), (1.5, 63.8), (0.6, 64.6), (0.4, 66.4)], 8, angle=25)
    # The star of ruby glass, edged in gold.
    star = [(math.sin(TAU * i / 10) * (1.9 if i % 2 == 0 else 0.76), 68.3 + math.cos(TAU * i / 10) * (1.9 if i % 2 == 0 else 0.76)) for i in range(10)]
    for i in range(10):
        a, c = star[i], star[(i + 1) % 10]
        for e in (-1, 1):
            k.poly(ruby, (0, a[1], a[0]), (0, c[1], c[0]), (e * 0.5, 68.3, 0))
    k.pipe(gold, [(0, y, z) for z, y in star + star[:1]], 0.09, 4)
    return k.node("spasskaya-tower", 5.0, 0.46, 18)


# ------------------------------------------------------------------------ Warsaw: the Palace of Culture
def palace_of_culture():
    k = Kit()
    stone, trim, dark = mat("pk_stone", 0xB7A88C, 0.92), mat("pk_trim", 0xC9BB9F, 0.9), mat("pk_dark", 0x3A3F43, 0.4, 0.25)
    gold = mat("pk_gold", 0xD8B04A, 0.3, 0.5)

    def tier(cx, cz, w, d, y0, y1, nx, nz, crown=True, frame=(0.3, 0.3)):
        """A block of upright bands of windows, a crown of little obelisks on its edge."""
        for ax, az in SIDES:
            half, far, n = (d, w, nz) if ax else (w, d, nx)
            F = facing(cx + ax * far, cz + az * far, ax, az)
            k.poly(stone, F(-half, y0), F(half, y0), F(half, y1), F(-half, y1))
            bay = 2 * half / n
            for i in range(n):
                s = -half + (i + 0.5) * bay
                q = bay * (0.5 - frame[0] / 2)
                k.poly(dark, F(s - q, y0 + 1.2, 0.04), F(s + q, y0 + 1.2, 0.04), F(s + q, y1 - 2.4, 0.04), F(s - q, y1 - 2.4, 0.04))
                storeys = max(1, round((y1 - y0 - 3.6) / 3.7))
                for j in range(1, storeys):
                    y = y0 + 1.2 + (y1 - y0 - 3.6) * j / storeys
                    ledge(k, trim, F, s - q, s + q, y - 0.5, 1.0, 0.02, 0.14)
                upright(k, stone, F, s + bay / 2, y0, y1 - 1.6, bay * frame[0], 0, 0.5)
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, y1 - 1.8), (0.7, y1 - 1.2), (0.7, y1 - 0.2), (0, y1)], False)
            if crown:
                m = max(3, round(2 * half / 7.5))
                for i in range(m + 1):
                    s = -half + 0.7 + i * (2 * half - 1.4) / m
                    k.box(trim, (1.2, 1.8, 1.2), (s, y1, -0.6), F)
                    k.box(trim, (0.9, 2.6, 0.9), (s, y1 + 1.8, -0.6), F, 0.15)
                k.box(trim, (2 * half, 1.2, 0.5), (0, y1, -0.6), F)
        k.poly(stone, (cx - w, y1, cz - d), (cx + w, y1, cz - d), (cx + w, y1, cz + d), (cx - w, y1, cz + d))

    # The wide feet: four corner halls, the wings, the front halls with their columns.
    tier(0, 0, 58, 56, 0, 18, 26, 25)
    for a in (-1, 1):
        for c in (-1, 1):
            tier(a * 67, c * 95, 13.4, 25.6, 0, 22.5, 7, 13)
            tier(a * 67, c * 95, 9, 20, 22.5, 28, 5, 10)
        tier(a * 72, 0, 18, 34, 0, 22.5, 9, 16)
        F = facing(a * 90, 0, a, 0)
        for i in range(10):
            giant(k, trim, F, -22.5 + i * 5, 3.6, 2, 18, 1.1, 10)
        k.box(trim, (50, 3.4, 6), (0, 18, 2.6), F)
        for i in range(5):
            k.box(trim, (54 + i * 1.6, 0.4, 7 + i * 1.6), (0, 1.6 - i * 0.4, 3.4 + i * 0.8), F)
        tier(0, a * 43, 17.4, 23, 18, 30, 8, 11)
        # A round hall at the north, and the wings between, lower.
        tier(0, a * 95, 12, 30, 0, 14, 6, 14, False)
    # The shaft: a broad block with set-back corners, then the tower itself, its crown, the needle.
    tier(0, 0, 32, 35, 18, 48, 13, 15)
    tier(0, 0, 26, 28, 48, 66, 11, 12)
    for a in (-1, 1):
        for c in (-1, 1):
            tier(a * 25, c * 27, 6.4, 6.4, 48, 58, 3, 3)
            k.turned(trim, [(3.4, 58), (3.0, 66), (0.3, 71)], 8, (a * 25, 0, c * 27), turn=math.pi / 8, angle=20)
    tier(0, 0, 20.5, 21, 66, 140, 9, 9)
    for ax, az in SIDES:
        F = facing(ax * 20.8, az * 21.3, ax, az)
        # The four clocks, six metres across.
        k.box(trim, (12, 12, 1.6), (0, 141, -1.2), F)
        k.grid(gold, [disc(F, r, d, 0, 147, 32) for r, d in ((3.6, -0.4), (3.6, 0.1), (3.2, 0.1), (3.2, -0.3))], True, 30)
        k.poly(mat("pk_face", 0xE8E2D2, 0.5), *disc(F, 3.25, -0.26, 0, 147, 32))
        for t in range(12):
            a = TAU * t / 12
            k.box(dark, (0.3, 0.6, 0.08), (math.cos(a) * 2.7, 146.7 + math.sin(a) * 2.7, -0.2), F)
        k.pipe(dark, [F(0, 147, -0.1), F(1.5, 148.2, -0.1)], 0.14, 4)
        k.pipe(dark, [F(0, 147, -0.1), F(-0.6, 144.6, -0.1)], 0.11, 4)
        gable(k, trim, F, 0, 153, 6.4, 3.2, -0.4, 1.4)
    tier(0, 0, 15.5, 15.5, 140, 156, 7, 7)
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(trim, [(2.6, 140), (2.6, 150), (1.4, 153), (0.2, 157)], 8, (a * 17.6, 0, c * 18), turn=math.pi / 8, angle=20)
    tier(0, 0, 11, 11, 156, 168, 5, 5)
    k.turned(stone, [(8.4, 168), (8.4, 178), (9, 178.4), (9, 179.2), (6, 180), (6, 186), (4.4, 187)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 8.4 * math.cos(math.pi / 8))
        bowed(k, dark, trim, off(F, 0.04), 0, 169.6, 176, 1.8, 0.4, False)
    k.turned(gold, [(4.4, 187), (1.0, 206)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(trim, [(1.0, 206), (0.8, 220), (0.2, 236)], 8, (0, 0, 0), angle=30)
    return k.node("palace-of-culture", 8.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ Krakow: St Mary's, the Cloth Hall, the Town Hall's tower
def st_marys_krakow():
    # -x looks on the square: the watch tower with its crown of points on the left ( -z ), the lower tower on the right.
    k = Kit()
    brick, trim, dark = mat("km_brick", 0x96543E, 0.92), mat("km_trim", 0xD0C2A6, 0.88), mat("km_dark", 0x26282B, 0.4, 0.2)
    slate, copper, gold = mat("km_slate", 0x5A5F62, 0.7, 0.15), mat("km_copper", 0x6C8A7C, 0.6, 0.2), mat("km_gold", 0xE6BA48, 0.25, 0.65)
    # The nave, the long tall choir, low aisles and chapels.
    for x0, x1, h, y, r in ((-22, 17, 7.6, 27, 39), (17, 40, 6.4, 27, 38)):
        block(k, brick, x0, x1, -h, h, y)
        slated(k, slate, x0, x1, -h - 0.5, h + 0.5, y + 0.3, r, 0, "x")
    k.turned(brick, [(6.4, 0), (6.4, 27)], 8, (40, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(slate, [(6.9, 27.3), (0.1, 38)], 8, (40, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    for e in (-1, 1):
        a, c = sorted((e * 7, e * 18))
        block(k, brick, -20, 17, a, c, 11)
        k.poly(slate, (-20, 11.1, e * 18.4), (17.4, 11.1, e * 18.4), (17.4, 17, e * 7.4), (-20, 17, e * 7.4))
        for i in range(6):
            F, G = facing(-16.6 + i * 6.1, e * 18, 0, e), facing(-16.6 + i * 6.1, e * 7.6, 0, e)
            tall_window(k, trim, dark, F, 0, 3, 9.4, 1.0, 1, 0.08, True, 0.16)
            tall_window(k, trim, dark, G, 0, 17.6, 25.6, 1.0, 1, 0.08, True, 0.16)
            for H, y in ((F, 10.4), (G, 26)):
                k.box(brick, (1.0, y, 1.2), (3.05, 0, 0.2), H)
                k.box(trim, (1.1, 0.4, 1.4), (3.05, y, 0.2), H)
        for i in range(5):
            F = facing(19.6 + i * 4.6, e * 6.4, 0, e)
            tall_window(k, trim, dark, F, 0, 9, 25.4, 0.95, 2, 0.08, True, 0.16)
            k.box(brick, (1.0, 25.6, 1.8), (2.3, 0, 0.5), F)
            k.box(trim, (1.2, 0.5, 2.0), (2.3, 25.6, 0.5), F)
    for i in range(4):
        F = around(-math.pi / 2 + math.pi * (i + 0.5) / 4, 6.4 * math.cos(math.pi / 8), 0, 40, 0)
        tall_window(k, trim, dark, F, 0, 8, 25.4, 1.1, 2, 0.08, True, 0.16)
        k.box(brick, (1.0, 25.6, 1.8), (2.4, 0, 0.4), F)
    # A thin green spire on the ridge.
    k.turned(copper, [(1.2, 38), (1.2, 42), (1.6, 42.4), (0.9, 44), (0.5, 46), (0.08, 52)], 8, (14, 0, 0), angle=25)
    # The front: a tall window between the towers under a brick gable, a small copper-roofed porch.
    k.box(brick, (6, 32, 9), (-22.6, 0, 0.3))
    F = facing(-25.6, 0.3, -1, 0)
    tall_window(k, trim, dark, F, 0, 12, 28, 2.3, 3, 0.1, True, 0.24)
    k.poly(brick, F(-4.4, 32, 0), F(4.4, 32, 0), F(0, 39, 0))
    k.pipe(trim, [F(-4.4, 32, 0.1), F(0, 39.2, 0.1), F(4.4, 32, 0.1)], 0.22, 4)
    k.turned(trim, [(4.6, 0), (4.6, 7), (5.0, 7.3), (5.0, 7.8)], 6, (-26, 0, 0.3), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    k.turned(copper, [(5.0, 7.8), (4.0, 9.6), (1.6, 11), (1.2, 11.6), (1.2, 12.6), (0.1, 14)], 6, (-26, 0, 0.3), a0=math.pi / 2, a1=math.pi * 1.5, angle=30)
    for i in range(5):
        G = around(math.pi / 2 + math.pi * (i + 0.5) / 5, 4.6 * math.cos(math.pi / 12), 0, -26, 0.3)
        bowed(k, dark, brick, G, 0, 0.3, 5.6, 0.75, 0.2, False)

    def storeys(x, z, w, levels, pairs):
        """A brick tower's storeys: tall paired openings in white stone, one over the other, corners in stone."""
        for j, (y0, y1) in enumerate(zip(levels, levels[1:])):
            for ax, az in SIDES:
                F = facing(x + ax * w, z + az * w, ax, az)
                for q in ((-w * 0.42, w * 0.42) if pairs else (0,)):
                    tall_window(k, trim, dark, F, q, y0 + 1.4, y1 - 1.2, w * (0.17 if pairs else 0.3), 1 if pairs else 2, 0.08, True, 0.24)
                k.cornice(trim, F, -w - 0.1, w + 0.1, [(0, y1 - 0.25), (0.26, y1 - 0.1), (0.26, y1 + 0.15), (0, y1 + 0.25)], False)
                for e in (-1, 1):
                    k.box(trim, (0.5, y1 - y0, 0.24), (e * (w - 0.25), y0, 0), F)

    # The taller tower: square, then eight-sided, eight turrets round a leaded point that wears a gold crown.
    x, z, w = -23.4, -9.0, 4.6
    k.box(brick, (2 * w, 45, 2 * w), (x, 0, z))
    storeys(x, z, w, (3, 9, 16, 23, 30, 37.4, 45), True)
    k.turned(brick, [(4.7, 45), (4.7, 58)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 4.7 * math.cos(math.pi / 8), 0, x, z)
        tall_window(k, trim, dark, F, 0, 47, 56, 0.8, 1, 0.08, True, 0.26)
        k.box(trim, (0.36, 13, 0.3), (1.75, 45, 0), F)
    k.turned(slate, [(4.7, 57.6), (5.6, 58.2), (5.6, 59.6), (4.6, 60)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.turned(slate, [(4.0, 60), (3.0, 63), (1.5, 72), (0.5, 76.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        q, t = x + math.cos(a) * 4.7, z + math.sin(a) * 4.7
        k.turned(slate, [(0.95, 59), (0.95, 62.6), (1.1, 62.8), (0.06, 68)], 6, (q, 0, t), angle=20)
        k.ball(gold, 0.26, (q, 68.2, t), segs=6, rings=5)
        k.poly(dark, *[around(a, 0.88, 0, q, t)(s, y) for s, y in ((-0.25, 60.4), (0.25, 60.4), (0.25, 62), (-0.25, 62))])
    k.turned(gold, [(1.5, 70.4), (2.0, 71.4), (1.9, 71.8), (1.5, 71.4)], 16, (x, 0, z), angle=30)
    for i in range(10):
        a = TAU * i / 10
        k.ball(gold, 0.3, (x + math.cos(a) * 1.95, 72.2, z + math.sin(a) * 1.95), (0.7, 1.4, 0.7), 6, 4)
    k.pipe(slate, [(x, 76, z), (x, 80, z)], 0.16, 5)
    k.ball(gold, 0.6, (x, 80, z), segs=10, rings=7)
    k.pipe(gold, [(x, 80, z), (x, 82.4, z)], 0.07, 4)
    # The lower tower under a Renaissance cap, with four small ones.
    x, z, w = -23.8, 9.6, 5.0
    k.box(brick, (2 * w, 47, 2 * w), (x, 0, z))
    storeys(x, z, w, (3, 9.4, 16.6, 24, 31.4, 39, 47), True)
    k.poly(slate, (x - w, 47.2, z - w), (x + w, 47.2, z - w), (x + w, 47.2, z + w), (x - w, 47.2, z + w))
    k.turned(copper, [(4.6, 47.2), (4.7, 48.6), (4.3, 51), (3.0, 53.4), (1.8, 54.4), (1.6, 55), (1.6, 58.4), (2.0, 58.8), (1.8, 60), (1.0, 61.6), (0.4, 62.4), (0.3, 64), (0.05, 67)], 12, (x, 0, z), angle=35)
    for i in range(6):
        k.poly(dark, *[around(TAU * i / 6, 1.62, 0, x, z)(s, y) for s, y in ((-0.35, 55.4), (0.35, 55.4), (0.35, 57.8), (-0.35, 57.8))])
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(copper, [(1.0, 47.2), (1.0, 50), (1.3, 50.4), (1.2, 51.4), (0.5, 52.6), (0.3, 53.2), (0.05, 55.4)], 8, (x + a * (w - 0.8), 0, z + c * (w - 0.8)), angle=30)
            k.ball(gold, 0.22, (x + a * (w - 0.8), 55.5, z + c * (w - 0.8)), segs=6, rings=4)
    k.ball(gold, 0.42, (x, 67.2, z), segs=8, rings=6)
    return k.node("st-marys-krakow", 5.0, 0.48, 16, broad=True)


def cloth_hall():
    # A long hall over the middle of the square: arcades down both sides, a crown of stone curls along the top.
    k = Kit()
    wall_, trim, dark = mat("cl_wall", 0xD8BE92, 0.92), mat("cl_trim", 0xE5D9BF, 0.88), mat("cl_dark", 0x2A2724, 0.6)
    roof, stone = mat("cl_roof", 0x7D4436, 0.85), mat("cl_stone", 0xBDB29C, 0.9)
    block(k, wall_, -54, 55, -5.4, 5.4, 13)
    slated(k, roof, -53, 54, -4.6, 4.6, 13.2, 17, 2, "x")
    for e in (-1, 1):
        a, c = sorted((e * 5, e * 13))
        for x0, x1 in ((-47, -6.5), (7.5, 48)):
            block(k, wall_, x0, x1, a, c, 9.2)
            k.poly(roof, (x0, 9.3, e * 17.6), (x1, 9.3, e * 17.6), (x1, 11.8, e * 5.4), (x0, 11.8, e * 5.4))
            # The arcade: round-and-pointed arches on short columns, a lamp in each.
            n = 11
            F = facing((x0 + x1) / 2, e * 17.2, 0, e)
            half = (x1 - x0) / 2
            bay = 2 * half / n
            for i in range(n):
                s = -half + (i + 0.5) * bay
                k.arch(wall_, F, s - bay / 2, s + bay / 2, 0, 8.4, s, bay * 0.38, 4.2, 0, 1.0, 8, (0.3, 0.14), None, True, rise=1.25)
                k.box(trim, (bay * 0.34, 0.5, 1.5), (s + bay / 2, 3.8, -0.4), F)
                k.box(stone, (bay * 0.3, 1.0, 1.5), (s + bay / 2, 0, -0.4), F)
                k.poly(dark, F(s - 0.9, 0.2, -4.14), F(s + 0.9, 0.2, -4.14), F(s + 0.9, 3.4, -4.14), F(s - 0.9, 3.4, -4.14))
                k.box(dark, (0.3, 0.6, 0.3), (s, 5.4, -2.4), F)
            k.cornice(trim, F, -half, half, [(0, 8.2), (0.5, 8.6), (0.5, 9.1), (0, 9.3)])
            fence(k, trim, F, -half, half, 9.2, 1.0, 0.1, 1.2)
        # The attic over the hall's wall: blind arches, then curls and masks and points along its edge.
        G = facing(0.5, e * 5.4, 0, e)
        for i in range(36):
            s = -53.6 + (i + 0.5) * 109 / 36 - 0.4
            k.arch(trim, off(G, 0.12), s - 1.5, s + 1.5, 13, 16.6, s, 0.95, 15.0, 13.4, 0.1, 6, None, wall_)
            k.box(trim, (0.5, 3.6, 0.4), (s + 1.5, 13, 0.1), G)
            for q in (-0.75, 0.75):
                k.pipe(trim, [G(s + q + math.cos(TAU * j / 7 * 0.8 + 0.4) * 0.5 * (1 - j * 0.09) * (1 if q > 0 else -1), 17.5 + math.sin(TAU * j / 7 * 0.8 + 0.4) * 0.6 * (1 - j * 0.09), 0) for j in range(8)], 0.16, 4)
            if i % 2:
                k.ball(trim, 0.42, G(s, 18.5, 0.05), (1, 1.3, 1), 7, 5)
            else:
                k.box(trim, (0.5, 1.9, 0.5), (s, 17.4, 0), G, 0.2)
            if 6.5 < abs(s) and i % 2 == 0:
                window(k, trim, dark, G, s, 11.9 - 0.3, 0.5, 0.9, 0, 0.0, 0.12)
        k.cornice(trim, G, -54.4, 54.4, [(0, 12.4), (0.5, 12.8), (0.5, 13.2), (0, 13.4)])
        k.box(trim, (109, 0.4, 0.7), (0, 16.6, 0), G)
        k.poly(trim, G(-54.4, 13, -0.3), G(54.4, 13, -0.3), G(54.4, 16.8, -0.3), G(-54.4, 16.8, -0.3))
        # The cross-wing in the middle, its gable full of curls.
        F = facing(0.5, e * 18, 0, e)
        k.box(wall_, (13.4, 13.4, 13), (0, 0, -6.6), F)
        for q in (-4.1, 0, 4.1):
            k.arch(stone, off(F, 0.3), q - 2.05, q + 2.05, 0, 6.6, q, 1.4, 3.6, 0, 0.22, 8, (0.3, 0.14), dark, rise=1.2)
            bowed(k, dark, trim, F, q, 8.0, 11.8, 0.85, 0.2)
        for y in (6.8, 12.9):
            k.cornice(trim, F, -6.9, 6.9, [(0, y - 0.3), (0.5, y), (0.5, y + 0.4), (0, y + 0.6)])
        for w, y, h in ((6.7, 13.4, 3.0), (4.4, 16.4, 2.8), (2.2, 19.2, 2.2)):
            k.box(wall_, (2 * w, h, 0.9), (0, y, -0.45), F)
            k.box(trim, (2 * w + 0.5, 0.35, 1.2), (0, y + h - 0.2, -0.45), F)
            for a in (-1, 1):
                k.grid(trim, [disc(F, r, d, a * (w + 0.1), y + 0.8, 10) for r, d in ((0.85, -0.8), (0.85, 0.1), (0.3, 0.1))], True, 30)
                k.box(trim, (0.5, 2.0, 0.5), (a * (w - 0.3), y + h, -0.4), F, 0.15)
        gable(k, trim, F, 0, 21.4, 2.4, 1.4, 0.0, 0.9)
        k.ball(trim, 0.45, F(0, 23.3, -0.4), segs=8, rings=5)
        slated(k, roof, 0.5 - 6.2, 0.5 + 6.2, *sorted((e * 5, e * 17.2)), 13.4, 19.4, 0, "z")
    # The two ends: an arch through, stairs under a little loggia, the same crown.
    for x, a in ((-54, -1), (55, 1)):
        F = facing(x, 0, a, 0)
        k.arch(stone, off(F, 0.3), -5.4, 5.4, 0, 7.4, 0, 2.2, 3.8, 0, 0.24, 10, (0.5, 0.2), dark)
        for q in (-3.4, 0, 3.4):
            window(k, trim, dark, F, q, 8.6, 0.8, 2.6, 1, 0.02, 0.2)
        k.cornice(trim, F, -5.8, 5.8, [(0, 12.4), (0.5, 12.8), (0.5, 13.2), (0, 13.4)])
        for w, y, h in ((5.4, 13.2, 3.4), (3.2, 16.6, 2.6)):
            k.box(wall_, (2 * w, h, 0.8), (0, y, -0.4), F)
            k.box(trim, (2 * w + 0.5, 0.35, 1.1), (0, y + h - 0.2, -0.4), F)
            for c in (-1, 1):
                k.box(trim, (0.5, 1.8, 0.5), (c * (w - 0.3), y + h, -0.4), F, 0.15)
        for c in (-1, 1):
            z0, z1 = sorted((c * 5.4, c * 16.4))
            k.box(wall_, (7, 6.4, 11), (x - a * 3.5, 0, c * 10.9))
            G = facing(x, c * 10.9, a, 0)
            for q in (-3.6, 0, 3.6):
                k.arch(trim, off(G, 0.3), q - 1.8, q + 1.8, 0, 6, q, 1.3, 3.4, 0, 0.24, 8, (0.2, 0.1), dark)
            fence(k, trim, G, -5.5, 5.5, 6.4, 1.0, 0.1, 0.9)
            k.box(roof, (7, 0.3, 11), (x - a * 3.5, 6.4, c * 10.9))
    return k.node("cloth-hall", 5.0, 0.5, 16, broad=True)


def krakow_tower():
    k = Kit()
    brick, stone, dark = mat("kw_brick", 0x9B614B, 0.92), mat("kw_stone", 0xC9BCA2, 0.9), mat("kw_dark", 0x26282B, 0.4, 0.2)
    copper, gold = mat("kw_copper", 0x5E6F68, 0.6, 0.25), mat("kw_gold", 0xE6BA48, 0.25, 0.65)
    k.box(stone, (12, 9, 13.6), (0.5, 0, 0), taper=0.96)
    k.box(brick, (11.2, 31, 12.8), (0.5, 9, 0))
    for ax, az in SIDES:
        w, d = (6.4, 5.6) if ax else (5.6, 6.4)
        F = facing(0.5 + ax * d, az * d, ax, az)
        for s in (-w + 0.4, w - 0.4):
            for y in range(9, 40, 2):
                k.box(stone, (1.1 if y % 4 == 1 else 0.7, 1.0, 0.24), (s, y, 0), F)
        tall_window(k, stone, dark, F, 0, 11, 18, 1.2, 1, 0.08, True, 0.28)
        tall_window(k, stone, dark, F, 0, 21, 28, 1.0, 1, 0.08, True, 0.28)
        for y in (9, 19.6, 30):
            k.cornice(stone, F, -w, w, [(0, y - 0.3), (0.35, y), (0.35, y + 0.3), (0, y + 0.45)], False)
        k.grid(gold, [disc(F, r, d2, 0, 34.6, 28) for r, d2 in ((2.4, 0.1), (2.4, 0.4), (2.1, 0.4), (2.1, 0.25))], True, 30)
        k.poly(mat("kw_face", 0x24282E, 0.5), *disc(F, 2.15, 0.28, 0, 34.6, 28))
        for t in range(12):
            a = TAU * t / 12
            k.box(gold, (0.18, 0.45, 0.06), (math.cos(a) * 1.75, 34.4 + math.sin(a) * 1.75, 0.33), F)
        k.pipe(gold, [F(0, 34.6, 0.4), F(1.0, 35.4, 0.4)], 0.09, 4)
        k.pipe(gold, [F(0, 34.6, 0.4), F(-0.4, 33.0, 0.4)], 0.07, 4)
        k.cornice(stone, F, -w - 0.4, w + 0.4, [(0, 39), (0.8, 39.8), (0.8, 40.4), (0, 40.6)])
        fence(k, stone, F, -w - 0.4, w + 0.4, 40.4, 1.2, 0.5, 0.9)
    k.poly(copper, (-5.6, 40.5, -7), (6.6, 40.5, -7), (6.6, 40.5, 7), (-5.6, 40.5, 7))
    k.box(brick, (8.8, 8.6, 9.2), (0.5, 40.4, 0))
    for ax, az in SIDES:
        F = facing(0.5 + ax * (4.4), az * 4.6, ax, az)
        bowed(k, dark, stone, F, 0, 42, 47, 1.2, 0.26, False)
        k.cornice(stone, F, -4.8, 4.8, [(0, 48.4), (0.5, 48.8), (0.5, 49.2), (0, 49.3)])
    k.turned(copper, [(6.0, 49.2), (5.8, 50.4), (4.4, 52.6), (2.8, 54.2), (2.2, 55), (2.1, 59), (2.6, 59.4), (2.4, 60.6), (1.3, 62.4), (0.6, 63.4), (0.4, 66), (0.06, 70)], 8, (0.5, 0, 0), turn=math.pi / 8, angle=26)
    for i in range(8):
        k.poly(dark, *[around(TAU * i / 8, 2.12 * math.cos(math.pi / 8) + 0.03, 0, 0.5, 0)(q, y) for q, y in ((-0.4, 55.6), (0.4, 55.6), (0.4, 58.4), (-0.4, 58.4))])
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(copper, [(0.9, 49), (0.9, 51), (1.1, 51.3), (0.4, 53), (0.05, 55)], 8, (0.5 + a * 3.9, 0, c * 4.1), angle=30)
    k.ball(gold, 0.5, (0.5, 70.2, 0), segs=8, rings=6)
    k.pipe(gold, [(0.5, 70, 0), (0.5, 72.4, 0)], 0.07, 4)
    # Two stone lions by its stair.
    G = facing(-5.6, 0, -1, 0)
    for i in range(6):
        k.box(stone, (4.0, 0.3, 0.5 * (6 - i)), (0, i * 0.3, 0.25 * (6 - i)), G)
    k.arch(stone, off(G, 0.24), -2.2, 2.2, 1.8, 7.4, 0, 1.1, 4.4, 1.8, 0.2, 8, (0.4, 0.2), dark, rise=1.4)
    return k.node("krakow-tower", 4.0, 0.46, 18)


BUILD = {"st-basils": st_basils, "st-isaacs": st_isaacs, "saviour-on-blood": saviour_on_blood, "spasskaya-tower": spasskaya_tower,
         "palace-of-culture": palace_of_culture, "st-marys-krakow": st_marys_krakow, "cloth-hall": cloth_hall, "krakow-tower": krakow_tower}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

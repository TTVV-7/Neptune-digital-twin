"""Europe's sunny side for City Drive, as europe.py: Seville's Plaza de Espana, cathedral and Torre del Oro, Pisa's
cathedral and baptistery, Porto's Clerigos.
  python europe_sun.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_north import fence, tall_window  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, statue  # noqa: E402
from rome import window  # noqa: E402


# ------------------------------------------------------------------------ Seville: Plaza de Espana
def plaza_de_espana():
    # The half circle opens to -x. Its middle stands at x -101; the gallery runs at 140 to 166 m from it.
    k = Kit()
    brick, stone, dark = mat("pe_brick", 0xB87A55, 0.9), mat("pe_stone", 0xDDCBA6, 0.88), mat("pe_dark", 0x2E2B2A, 0.5, 0.15)
    tile, blue, gold = mat("pe_tile", 0x9A5B42, 0.85), mat("pe_blue", 0x2F5E9E, 0.4, 0.1), mat("pe_ochre", 0xE0B04A, 0.5)
    slate = mat("pe_slate", 0x5B6E86, 0.55, 0.15)
    cx, r0, r1 = -101.0, 140.0, 166.0

    def ring(a, r, y=0.0):
        return (cx + math.cos(a) * r, y, math.sin(a) * r)

    def inward(a, r):
        """The wall that faces the plaza at this angle, r from the middle."""
        return around(a + math.pi, -r, 0, cx, 0)

    # Each wing: from the middle building's flank to the tower.
    a0, a1 = 0.235, 1.53
    for e in (-1, 1):
        n = 18
        A = [e * mix(a0, a1, i / n) for i in range(n + 1)]
        # Back walls, floor above the arcade, tiled roofs.
        k.grid(brick, [[ring(a, r1 - 0.2, 0) for a in A], [ring(a, r1 - 0.2, 13.4) for a in A]][::-e], angle=20)
        k.grid(brick, [[ring(a, r0 + 5.4, 0) for a in A], [ring(a, r0 + 5.4, 12.4) for a in A]][::e], angle=20)
        k.grid(stone, [[ring(a, r1 + 0.5, 13.4) for a in A], [ring(a, r1 + 0.5, 14.2) for a in A], [ring(a, r1 - 0.8, 14.2) for a in A]][::-e], angle=20)
        k.grid(tile, [[ring(a, r1 + 0.3, 14.1) for a in A], [ring(a, r1 - 10, 17.4) for a in A], [ring(a, r0 + 5.2, 12.8) for a in A]][::-e], angle=20)
        k.grid(tile, [[ring(a, r0 + 5.4, 8.9) for a in A], [ring(a, r0 - 0.2, 7.9) for a in A]][::-e], angle=20)
        k.grid(stone, [[ring(a, r0 + 5.4, 0.9) for a in A], [ring(a, r0 - 0.6, 0.9) for a in A], [ring(a, r0 - 0.6, 0) for a in A]][::-e], angle=20)
        # The arcade: arches on twin columns the whole way round, a balustrade over them, tall windows behind.
        m = 32
        for i in range(m):
            a = e * mix(a0, a1, (i + 0.5) / m)
            F = inward(a, r0)
            half = r0 * (a1 - a0) / m / 2 + 0.04
            k.arch(brick, F, -half, half, 0.9, 7.6, 0, half * 0.8, 4.7, 0.9, 0.7, 5, (0.24, 0.1), None, False, inside=None)
            k.box(stone, (0.46, 3.4, 0.46), (half, 0.9, -0.25), F)
            k.box(stone, (0.8, 0.34, 0.8), (half, 4.3, -0.25), F)
            k.box(stone, (2 * half, 0.5, 1.1), (0, 7.5, -0.2), F)
            k.box(stone, (2 * half, 0.22, 0.4), (0, 8.95, 0.05), F)
            for q in (-0.5, 0.5):
                k.box(stone, (0.3, 1.0, 0.24), (q * half, 7.95, 0.05), F)
            G = inward(a, r0 + 5.4)
            if i % 2:
                window(k, stone, dark, G, 0, 9.4, 1.3, 2.2, 1, 0.02, 0.16)
            else:
                bowed(k, dark, stone, G, 0, 9.4, 11.8, 0.9, 0.2, False, 4)
            if i % 2 == 0:
                bowed(k, dark, stone, G, 0, 1.2, 5.4, 0.9, 0.2, False, 4)
                k.turned(stone, [(0.24, 0), (0.24, 0.5), (0.36, 0.7), (0.02, 1.9)], 5, F(half, 9.0, 0.05))
            # The provinces' tiled alcoves, along the foot of the arcade.
            if i % 2:
                H = inward(a, r0 - 0.7)
                k.box(brick, (3.6, 2.3, 0.4), (0, 0, 0), H)
                k.poly(blue if i % 4 == 1 else gold, H(-1.6, 0.6, 0.22), H(1.6, 0.6, 0.22), H(1.6, 2.1, 0.22), H(-1.6, 2.1, 0.22))
                k.box(gold if i % 4 == 1 else blue, (2.2, 0.9, 0.06), (0, 0.9, 0.24), H)
                k.box(blue, (3.8, 0.16, 0.6), (0, 2.3, 0), H)
                for c in (-1, 1):
                    k.box(gold, (0.5, 1.3, 1.5), (c * 2.0, 0, 0.6), H)
                k.box(blue, (3.4, 0.5, 0.6), (0, 0, 0.5), H)
            B = around(a, r1 - 0.2, 0, cx, 0)
            if i % 4 == 1:
                window(k, stone, dark, B, 0, 2, 1.8, 3.4, 0, 0.02, 0.2)
                window(k, stone, dark, B, 0, 8, 1.8, 3.2, 0, 0.02, 0.2)
        # A raised pavilion half way along, with its own gable and two spires.
        a = e * 0.93
        F = inward(a, r0 - 1.5)
        k.box(brick, (15, 17.6, 29), (0, 0, -14.6), F)
        for q in (-4.9, 0, 4.9):
            k.arch(stone, off(F, 0.4), q - 2.45, q + 2.45, 0, 8.2, q, 1.6, 4.8, 0.3, 0.32, 9, (0.3, 0.14), dark)
            bowed(k, dark, stone, F, q, 10, 15.4, 1.1, 0.24)
            for c in (-1, 1):
                k.column(stone, F, q + c * 2.1, 0.75, 0.3, 7.6, 0.3, 6)
        k.cornice(stone, F, -7.6, 7.6, [(0, 8.2), (0.9, 8.7), (0.9, 9.2), (0, 9.4)])
        k.cornice(stone, F, -7.6, 7.6, [(0, 16.8), (0.6, 17.3), (0.6, 17.8), (0, 18.0)])
        fence(k, stone, F, -7.5, 7.5, 17.8, 1.1, 0.1, 1.9)
        G = off(F, -14.6)
        k.poly(tile, G(-7.6, 17.8, 14.8), G(7.6, 17.8, 14.8), G(0, 22, 0))
        k.poly(tile, G(7.6, 17.8, 14.8), G(7.6, 17.8, -14.8), G(0, 22, 0))
        k.poly(tile, G(7.6, 17.8, -14.8), G(-7.6, 17.8, -14.8), G(0, 22, 0))
        k.poly(tile, G(-7.6, 17.8, -14.8), G(-7.6, 17.8, 14.8), G(0, 22, 0))
        for c in (-1, 1):
            k.turned(stone, [(0.9, 17.8), (0.9, 20.6), (1.2, 20.9), (0.5, 22), (0.06, 25.4)], 8, F(c * 6.8, 0, -0.9), angle=30)

        # The towers, north and south: 74 m, brick below, stone galleries and a tiled lantern above.
        tx, tz, w = -106.0, e * 157.0, 6.2
        k.box(brick, (24, 15, 27), (tx, 0, tz))
        for ax, az in SIDES:
            hw, d = (13.5, 12) if ax else (12, 13.5)
            F = facing(tx + ax * d, tz + az * d, ax, az)
            for q in (-7.6, 0, 7.6):
                bowed(k, dark, stone, F, q, 1.2, 7.4, 1.4, 0.3, False, n=6)
                window(k, stone, dark, F, q, 9.4, 1.8, 3.2, 0, 0.02, 0.24)
            k.cornice(stone, F, -hw, hw, [(0, 14.2), (0.7, 14.7), (0.7, 15.2), (0, 15.4)])
            fence(k, stone, F, -hw, hw, 15.2, 1.2, 0.1, 1.5)
            for c in (-1, 1):
                k.turned(stone, [(0.5, 15), (0.5, 16.6), (0.7, 16.8), (0.05, 19.4)], 6, F(c * (hw - 0.4), 0, -0.3))
        k.poly(tile, (tx - 12, 15.1, tz - 13.5), (tx + 12, 15.1, tz - 13.5), (tx + 12, 15.1, tz + 13.5), (tx - 12, 15.1, tz + 13.5))
        k.box(brick, (2 * w, 32, 2 * w), (tx, 15, tz))
        for ax, az in SIDES:
            F = facing(tx + ax * w, tz + az * w, ax, az)
            for y in (18, 25.6, 33.2):
                bowed(k, dark, stone, F, 0, y, y + 5, 1.15, 0.26, False, n=6)
                k.box(stone, (3.6, 0.3, 1.0), (0, y - 0.5, 0.4), F)
            for c in (-1, 1):
                k.box(stone, (1.0, 32, 0.4), (c * (w - 0.5), 15, 0), F)
            for y in (24, 31.6, 39.4):
                k.cornice(stone, F, -w, w, [(0, y - 0.3), (0.35, y), (0.35, y + 0.3), (0, y + 0.5)], False)
            k.grid(stone, [disc(F, r, d, 0, 43, 18) for r, d in ((1.7, 0.05), (1.7, 0.35), (1.35, 0.35), (1.35, 0.1))], True, 30)
            k.poly(dark, *disc(F, 1.4, 0.12, 0, 43, 18))
            k.cornice(stone, F, -w - 0.3, w + 0.3, [(0, 46.2), (1.1, 47), (1.1, 47.6), (0, 47.8)])
            fence(k, stone, F, -w - 0.8, w + 0.8, 47.6, 1.2, 0.8, 1.3)
            # The open belfry.
            G = facing(tx + ax * 4.6, tz + az * 4.6, ax, az)
            k.arch(brick, G, -4.6, 4.6, 47.4, 57.4, 0, 1.7, 53, 47.6, 0.9, 10, (0.36, 0.2), None, True)
            for c in (-1, 1):
                k.column(stone, G, c * 2.6, 0.45, 47.6, 56.6, 0.36, 7)
                k.column(stone, G, c * 4.1, 0.45, 47.6, 56.6, 0.36, 7)
            k.cornice(stone, G, -4.9, 4.9, [(0, 56.6), (0.9, 57.2), (0.9, 57.8), (0, 58)])
        k.poly(stone, *[(tx + a * 5.2, 57.8, tz + c * 5.2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for a in (-1, 1):
            for c in (-1, 1):
                k.turned(stone, [(0.8, 47.5), (0.8, 50), (1.0, 50.3), (0.4, 51.4), (0.05, 54)], 6, (tx + a * 6.4, 0, tz + c * 6.4))
                k.turned(blue, [(0.7, 57.8), (0.7, 59.4), (0.9, 59.7), (0.36, 60.8), (0.05, 63)], 6, (tx + a * 4.4, 0, tz + c * 4.4))
        k.turned(brick, [(3.1, 57.8), (3.1, 63), (3.6, 63.3), (3.6, 63.8)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, 3.1 * math.cos(math.pi / 8), 0, tx, tz)
            bowed(k, dark, stone, G, 0, 58.4, 62.4, 0.62, 0.16, False, 4)
        k.turned(slate, [(3.4, 63.8), (3.3, 65), (2.6, 66.8), (1.4, 68), (0.9, 68.6), (0.9, 70.4), (1.2, 70.7), (0.5, 71.8), (0.06, 74.6)], 12, (tx, 0, tz), angle=30)
        k.ball(gold, 0.4, (tx, 74.4, tz), segs=7, rings=5)

    # The middle building: a tall portico of paired columns before a brick block, corner turrets.
    block(k, brick, 38, 87, -40, 40, 16.4)
    block(k, brick, 34, 90, -21, 21, 24)
    slated(k, tile, 38, 87, -40, 40, 16.8, 20.6, 8, "z")
    slated(k, tile, 34, 90, -21, 21, 24.6, 29, 9, "x")
    for (x, z, ax, az), hw, y, n in (((38, 30.5, -1, 0), 9.5, 16.4, 4), ((38, -30.5, -1, 0), 9.5, 16.4, 4), ((87, 0, 1, 0), 40, 16.4, 13), ((62.5, 40, 0, 1), 24.5, 16.4, 8), ((62.5, -40, 0, -1), 24.5, 16.4, 8)):
        F = facing(x, z, ax, az)
        k.cornice(stone, F, -hw, hw, [(0, y - 0.8), (0.8, y - 0.2), (0.8, y + 0.4), (0, y + 0.6)])
        k.cornice(stone, F, -hw, hw, [(0, 7.6), (0.4, 7.9), (0.4, 8.3), (0, 8.5)], False)
        fence(k, stone, F, -hw, hw, y + 0.4, 1.1, 0.2, 1.6)
        for i in range(n):
            q = -hw + (i + 0.5) * 2 * hw / n
            bowed(k, dark, stone, F, q, 1.4, 6.6, 1.1, 0.24, False, n=5)
            window(k, stone, dark, F, q, 10, 1.8, 3.6, 0, 0.02, 0.24)
    F = facing(34, 0, -1, 0)
    k.cornice(stone, F, -21, 21, [(0, 22.8), (1.0, 23.5), (1.0, 24.2), (0, 24.5)])
    fence(k, stone, F, -21, 21, 24.2, 1.2, 0.3, 1.6)
    for q in range(-3, 4):
        s = q * 5.6
        k.arch(stone, off(F, 0.3), s - 2.4, s + 2.4, 0.9, 10, s, 1.55, 6, 0.9, 0.24, 9, (0.3, 0.14), dark)
        window(k, stone, dark, F, s, 13.4, 2.1, 5.2, 2 if q % 2 else 1, 0.02, 0.28)
        for c in (-0.55, 0.55):
            if q < 3:
                k.column(stone, F, s + 2.8 + c, 1.6, 0.9, 11.4, 0.42, 8)
                k.column(stone, F, s + 2.8 + c, 1.6, 12.6, 21.8, 0.36, 8)
    for y in (11.4, 21.8):
        k.box(stone, (42.6, 1.1, 2.8), (0, y, 1.0), F)
    k.box(stone, (44, 0.9, 6), (0, 0, 2.4), F)
    for i in range(4):
        k.box(stone, (16 + 3 * i, 0.9 - 0.22 * (i + 0.5), 0.7), (0, 0, 5.6 + 0.7 * i), F)
    gable(k, stone, F, 0, 25.2, 5.4, 4.2, 0.2, 1.2)
    k.grid(gold, [disc(F, r, d, 0, 26.6, 16) for r, d in ((1.3, 0.9), (1.3, 1.2), (0.5, 1.2))], True, 30)
    for q in range(-3, 4):
        if q:
            k.turned(stone, [(0.4, 25.2), (0.4, 26.4), (0.6, 26.7), (0.25, 27.8), (0.04, 29.4)], 6, F(q * 5.6, 0, 1.4))
    for e in (-1, 1):
        x, z = 38, e * 23.6
        k.box(brick, (6.4, 31, 6.4), (x, 0, z))
        for ax, az in SIDES:
            G = facing(x + ax * 3.2, z + az * 3.2, ax, az)
            for y in (18.4, 25):
                bowed(k, dark, stone, G, 0, y, y + 4, 0.8, 0.22, False, n=5)
            k.cornice(stone, G, -3.4, 3.4, [(0, 30.2), (0.7, 30.8), (0.7, 31.3), (0, 31.5)])
        k.turned(slate, [(3.4, 31.3), (3.1, 33), (1.8, 34.8), (1.1, 35.4), (1.1, 37.6), (1.4, 37.9), (0.5, 39.2), (0.05, 42)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    # The plaza's fountain.
    k.turned(stone, [(13.4, 0), (13.4, 0.9), (12.6, 0.9), (12.6, 0.5), (0.1, 0.5)], 40, (-52, 0, 0), angle=30)
    k.turned(mat("pe_water", 0x6FA3B4, 0.12, 0.1), [(12.6, 0.62), (0.05, 0.62)], 40, (-52, 0, 0))
    k.turned(stone, [(4.4, 0.5), (4.4, 1.5), (3.9, 1.6), (3.9, 1.3), (1.1, 1.3), (0.8, 2.6), (2.0, 3.2), (1.9, 3.4), (0.1, 3.3)], 20, (-52, 0, 0), angle=30)
    # Blue and white balusters round the terrace before the galleries, lamp posts between.
    for e in (-1, 1):
        for i in range(32):
            a, b = (e * mix(0.10, 1.5, (i + q) / 32) for q in (0, 1))
            r = 120
            F = around((a + b) / 2, r, 0, cx, 0)
            half = r * abs(b - a) / 2
            k.box(stone, (2 * half, 0.16, 0.4), (0, 1.0, 0), F)
            k.box(stone, (2 * half, 0.24, 0.5), (0, 0, 0), F)
            for q in (-0.5, 0.5):
                k.box(blue, (0.34, 0.78, 0.24), (q * half, 0.24, 0), F)
            k.box(stone, (0.5, 1.3, 0.5), (half, 0, 0), F)
            if i % 3 == 0:
                k.turned(blue, [(0.3, 1.3), (0.2, 1.7), (0.1, 2.2), (0.08, 4.4)], 6, F(half, 0, 0))
                k.ball(stone, 0.32, F(half, 4.6, 0), segs=6, rings=4)
    return k.node("plaza-de-espana", 6.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ Seville: the cathedral and the Giralda
def giralda(k, x, z):
    brick, pale, stone, dark = mat("gi_brick", 0xC79A6C, 0.92), mat("gi_pale", 0xDCC198, 0.9), mat("gi_stone", 0xD9C7A4, 0.9), mat("gi_dark", 0x2B2622, 0.6)
    bronze = mat("gi_bronze", 0x5C5A44, 0.5, 0.5)
    w = 6.8
    k.box(stone, (2 * w + 0.4, 3.4, 2 * w + 0.4), (x, 0, z))
    k.box(brick, (2 * w, 48, 2 * w), (x, 3.4, z))
    for ax, az in SIDES:
        F = facing(x + ax * w, z + az * w, ax, az)
        # Three upright panels: carved diamonds each side, arched windows with their balconies in the middle.
        for s in (-4.5, 4.5):
            for y0, y1 in ((20.4, 33.6), (35.2, 48.4)):
                k.poly(pale, F(s - 1.5, y0, 0.03), F(s + 1.5, y0, 0.03), F(s + 1.5, y1, 0.03), F(s - 1.5, y1, 0.03))
                for q in (-1.5, 1.5):
                    k.box(brick, (0.24, y1 - y0, 0.3), (s + q, y0, 0.05), F)
                for q in (y0, y1):
                    k.box(brick, (3.2, 0.24, 0.3), (s, q - 0.12, 0.05), F)
                # The net of curved lines.
                rows = 6
                h = (y1 - y0 - 0.4) / rows
                for j in range(rows):
                    for c in (-1, 0, 1):
                        a, b = s + c * 0.96, y0 + 0.2 + j * h
                        line = ((-0.46, 0), (-0.42, 0.45), (0, 1), (0.42, 0.45), (0.46, 0))
                        k.grid(brick, [[F(a + u * f, b + h * v + g, 0.1) for u, v in line] for f, g in ((1.18, 0.06), (0.8, -0.14))])
            for y in (22.5, 28.5):
                pass
        for y in (9, 16.6, 24, 31.4, 39):
            for q in (-0.75, 0.75):
                bowed(k, dark, pale, F, q, y, y + 3.6, 0.52, 0.16, False, 5)
            k.pipe(pale, [F(math.cos(math.pi * i / 10) * 1.75, y + 2.7 + math.sin(math.pi * i / 10) * 2.3, 0.12) for i in range(11)], 0.14, 4)
            k.box(stone, (3.9, 0.22, 1.2), (0, y - 0.5, 0.5), F)
            for q in range(7):
                k.box(stone, (0.14, 0.9, 0.14), (-1.8 + q * 0.6, y - 0.3, 1.0), F)
            k.box(stone, (3.9, 0.14, 0.22), (0, y + 0.6, 1.0), F)
        # The blind arcade under the ledge.
        for i in range(10):
            s = -w + (i + 0.5) * 2 * w / 10
            bowed(k, dark, pale, F, s, 49, 51, 0.34, 0.12, False, 4)
        k.cornice(stone, F, -w, w, [(0, 51.4), (0.9, 52.2), (0.9, 52.8), (0, 53)])
        fence(k, stone, F, -w - 0.6, w + 0.6, 52.8, 1.3, 0.6, 1.0)
        # The belfry: a tall arch between two lower, bells in all, small round openings over them.
        G = off(F, -0.4)
        k.arch(stone, G, -2.0, 2.0, 52.6, 64, 0, 1.3, 59.6, 53, 1.3, 10, (0.26, 0.14), None, True)
        for c in (-1, 1):
            a, b = sorted((c * 2.0, c * 6.4))
            k.arch(stone, G, a, b, 52.6, 64, c * 3.9, 0.95, 57.4, 53, 1.3, 8, (0.22, 0.12), None, True)
            k.grid(stone, [disc(G, r, d, c * 3.9, 61.2, 12) for r, d in ((0.95, 0.05), (0.95, 0.25), (0.65, 0.25))], True, 30)
            k.poly(dark, *disc(G, 0.66, 0.06, c * 3.9, 61.2, 12))
        for s in (-6.0, -2.0, 2.0, 6.0):
            k.box(pale, (0.6, 11.4, 0.4), (s, 52.8, 0.1), G)
        for s, y, r in ((0, 57.2, 0.8), (-3.9, 55.2, 0.6), (3.9, 55.2, 0.6)):
            k.turned(bronze, [(r, 0), (r * 0.8, r * 0.3), (r * 0.62, r * 1.2), (r * 0.3, r * 1.5), (0.04, r * 1.6)], 9, G(s, y, -0.7))
        k.cornice(stone, G, -w, w, [(0, 63.6), (0.9, 64.4), (0.9, 65), (0, 65.2)])
        fence(k, stone, G, -w - 0.5, w + 0.5, 65, 1.3, 0.6, 1.2)
        # The upper stages.
        H = facing(x + ax * 4.3, z + az * 4.3, ax, az)
        k.arch(stone, H, -4.3, 4.3, 65, 73.4, 0, 1.5, 69.4, 65.4, 0.6, 9, (0.3, 0.16), dark)
        for c in (-1, 1):
            bowed(k, dark, pale, H, c * 3.0, 66.4, 70.6, 0.6, 0.16)
            k.column(stone, H, c * 2.0, 0.3, 65, 72.6, 0.24, 6)
        k.cornice(stone, H, -4.4, 4.4, [(0, 72.6), (0.7, 73.2), (0.7, 73.8), (0, 74)])
        fence(k, stone, H, -4.7, 4.7, 73.8, 1.1, 0.4, 1.2)
    k.box(mat("gi_floor", 0xB79E77, 0.95), (12, 0.3, 12), (x, 52.7, z))
    k.box(brick, (4.6, 12, 4.6), (x, 52.8, z))
    k.box(stone, (13.4, 0.5, 13.4), (x, 64.6, z))
    k.box(stone, (8.4, 0.5, 8.4), (x, 73.4, z))
    k.box(stone, (7.6, 8.2, 7.6), (x, 65.1, z))
    for a in (-1, 1):
        for c in (-1, 1):
            for r, y, q in ((6.5, 65, 1.0), (4.3, 73.8, 0.7)):
                k.turned(stone, [(0.34 * q, y), (0.34 * q, y + 1.2 * q), (0.6 * q, y + 1.6 * q), (0.45 * q, y + 2.4 * q), (0.12 * q, y + 2.8 * q), (0.1 * q, y + 3.4 * q)], 6, (x + a * r, 0, z + c * r))
    for r, y0, y1 in ((3.2, 74, 82), (2.3, 83, 88.6)):
        k.turned(stone, [(r * 0.78, y0), (r * 0.78, y1), (r, y1 + 0.1), (r + 0.2, y1 + 0.7), (r * 0.8, y1 + 1.0)], 16, (x, 0, z), angle=30)
        for i in range(8):
            F = around(TAU * (i + 0.5) / 8, r * 0.78, 0, x, z)
            k.column(stone, F, 0, r * 0.18, y0, y1, 0.2, 6)
            bowed(k, dark, pale, around(TAU * i / 8, r * 0.77, 0, x, z), 0, y0 + 0.8, y1 - 0.8, r * 0.16, 0.1, False)
    k.turned(stone, [(1.8, 89.6), (1.7, 91), (1.0, 92.4), (0.5, 93), (0.5, 94.4)], 12, (x, 0, z), angle=30)
    k.ball(bronze, 0.8, (x, 95, z), segs=10, rings=7)
    statue(k, bronze, (x, 95.7, z), 5.6, turn=math.pi, triangles=500)
    k.pipe(bronze, [(x - 0.9, 96, z), (x - 0.9, 102, z)], 0.07, 4)


def seville_cathedral():
    k = Kit()
    stone, trim, dark = mat("sc_stone", 0xC7AE85, 0.92), mat("sc_trim", 0xDCC9A4, 0.9), mat("sc_dark", 0x272524, 0.45, 0.15)
    roof, tile = mat("sc_roof", 0xB49C78, 0.95), mat("sc_tile", 0x9A5E45, 0.85)
    lit = mat("sc_glass", 0x4A4F63, 0.3, 0.15)

    def crown(F, a, b, y, step=5.2, tall=4.2):
        """A pierced parapet with points standing along it."""
        k.cornice(trim, F, a, b, [(0, y - 0.7), (0.5, y - 0.3), (0.5, y + 0.1), (0, y + 0.2)], False)
        fence(k, trim, F, a, b, y, 1.3, 0.1, 1.6)
        n = max(1, round((b - a) / step))
        for i in range(n + 1):
            s = mix(a, b, i / n)
            k.box(trim, (0.8, tall * 0.45, 0.8), (s, y, 0.1), F)
            k.turned(trim, [(0.62, tall * 0.45), (0.05, tall)], 4, F(s, y, 0.1), turn=math.pi / 4)

    def buttress(F, s, y0, y1, reach, w=1.1):
        """A flying one: an arm from the aisle's pier up to the high wall."""
        pts = [F(s, mix(y0, y1, t) + 1.4 * math.sin(t * math.pi) * 0.5, mix(reach, 0, t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        k.pipe(stone, pts, 0.55, 4, squash=1.0)
        k.box(stone, (w, y0 - 24 + 4, 1.8), (s, 24, reach), F)
        k.turned(trim, [(0.95, y0 + 4), (0.4, y0 + 6), (0.06, y0 + 9)], 4, F(s, 0, reach), turn=math.pi / 4)

    # Low outer chapels, the aisles, then the tall nave, choir and crossing arms.
    block(k, stone, -64, 56, -23.5, 60, 15)
    block(k, stone, -63, 55, -14, 50, 25.6)
    block(k, stone, -64, 48, 6, 24, 37)
    block(k, stone, -3.5, 14, -23.8, 60.2, 37)
    for x0, x1, z0, z1, y in ((-64, 56, -23.5, 60, 15.1), (-63, 55, -14, 50, 25.7), (-64, 48, 6, 24, 37.1), (-3.5, 14, -23.8, 60.2, 37.1)):
        k.poly(roof, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
    for x0, x1 in ((-64, -3.5), (14, 48)):
        for z, e in ((6, -1), (24, 1)):
            F = facing((x0 + x1) / 2, z, 0, e)
            half = (x1 - x0) / 2
            crown(F, -half, half, 37)
            n = 5 if x0 < 0 else 3
            for i in range(n):
                s = -half + (i + 0.5) * 2 * half / n
                tall_window(k, trim, lit, F, s, 27.4, 35.4, 2.3, 3, 0.08, False, 0.2)
                if i < n - 1:
                    buttress(F, s + half / n, 28.6, 34, 10.5)
        for z, e in ((-14, -1), (50, 1)):
            F = facing((x0 + x1) / 2, z, 0, e)
            half = (x1 - x0) / 2
            crown(F, -half, half, 25.6)
            n = 5 if x0 < 0 else 3
            for i in range(n):
                s = -half + (i + 0.5) * 2 * half / n
                tall_window(k, trim, lit, F, s, 16.4, 24, 2.0, 2, 0.08, False, 0.2)
                k.box(stone, (1.2, 10.6, 2.0), (s + half / n, 15, 0.8), F)
                k.turned(trim, [(0.95, 25.6), (0.4, 28), (0.06, 31.4)], 4, F(s + half / n, 0, 1.0), turn=math.pi / 4)
    for x, e in ((-3.5, -1), (14, 1)):
        for z0, z1 in ((-23.8, 6), (24, 60.2)):
            F = facing(x, (z0 + z1) / 2, e, 0)
            half = (z1 - z0) / 2
            crown(F, -half, half, 37)
            for q in (-half * 0.5, half * 0.4):
                tall_window(k, trim, lit, F, q, 27.4, 35.4, 2.2, 3, 0.08, False, 0.2)
    # The crossing's low lantern.
    k.box(stone, (15, 4, 15), (5.2, 37, 15))
    for ax, az in SIDES:
        crown(facing(5.2 + ax * 7.5, 15 + az * 7.5, ax, az), -7.5, 7.5, 41, 3.75, 5)

    def portal(F, half, tall, w, rise):
        """A tall pointed door under a gable, turrets at its corners, a round window over."""
        for q in (1.0, 0.84, 0.7):
            k.arch(trim if q == 0.84 else stone, off(F, 1.8 - 1.5 * (1 - q) / 0.3), -half * q - 0.4, half * q + 0.4, 0.4, rise * q ** 0.5 + 1.2, 0, w * q, rise * 0.46 * q, 0.4, 0.5, 9, (0.26, 0.12), dark if q == 0.7 else None, True, rise=1.45)
        k.grid(trim, [disc(F, r, d, 0, tall - 8, 24) for r, d in ((3.4, 0.05), (3.4, 0.5), (2.8, 0.5), (2.8, 0.1))], True, 30)
        k.poly(lit, *disc(F, 2.85, 0.12, 0, tall - 8, 24))
        for i in range(8):
            a = TAU * i / 8
            k.pipe(trim, [F(0, tall - 8, 0.2), F(math.cos(a) * 2.8, tall - 8 + math.sin(a) * 2.8, 0.2)], 0.1, 3, caps=False)

    # The west front ( -x ): three doors between buttress towers.
    F = facing(-64, 15, -1, 0)
    k.box(stone, (22, 33, 3), (0, 0, -1.4), F)
    portal(F, 6.4, 33, 4.4, 15)
    crown(F, -11, 11, 37, 3.7)
    for c in (-1, 1):
        G = off(F, 0)
        k.box(stone, (3.0, 36, 3.4), (c * 11, 0, 0.6), G)
        k.turned(stone, [(1.5, 36), (1.5, 41), (1.8, 41.3), (1.2, 42), (0.08, 48)], 8, F(c * 11, 0, 0.6), angle=20)
        for y in (12, 20, 28):
            k.box(trim, (3.3, 0.4, 3.7), (c * 11, y, 0.6), G)
        H = facing(-64, 15 + c * 22, -1, 0)
        k.box(stone, (17, 26, 2), (0, 0, -0.9), H)
        portal(H, 4.4, 26, 3.0, 11)
        crown(H, -8.5, 8.5, 25.6, 3.4)
        k.box(stone, (2.2, 26, 2.6), (c * 9 * (1 if True else -1), 0, 0.4), H)
        k.turned(trim, [(1.2, 26), (0.4, 29), (0.06, 33)], 6, H(9, 0, 0.4))
    # The two transept doors.
    for z, e in ((-23.8, -1), (60.2, 1)):
        F = facing(5.2, z, 0, e)
        portal(F, 5.4, 35, 3.8, 14)
        crown(F, -8.7, 8.7, 37, 3.5)
        for c in (-1, 1):
            k.box(stone, (2.6, 37, 3.0), (c * 9, 0, 0.6), F)
            k.turned(stone, [(1.3, 37), (1.3, 41), (1.6, 41.3), (1.0, 42), (0.06, 47)], 8, F(c * 9, 0, 0.6), angle=20)
    # The chapels' wall between.
    for x0, x1 in ((-64, -5), (16, 47)):
        for z, e in ((-23.5, -1), (60, 1)):
            F = facing((x0 + x1) / 2, z, 0, e)
            half = (x1 - x0) / 2
            crown(F, -half, half, 15, 5.0, 3.4)
            n = round(half / 4.6)
            for i in range(n):
                s = -half + (i + 0.5) * 2 * half / n
                tall_window(k, trim, lit, F, s, 5.4, 13, 1.7, 2, 0.08, False, 0.2)
                k.box(stone, (1.1, 15, 1.4), (s + half / n, 0, 0.5), F)
    # The Royal Chapel's round end ( +x ), its dome in rings of stone.
    k.box(stone, (14, 22, 19), (54, 0, 13.7))
    k.turned(stone, [(9.4, 0), (9.4, 22), (10, 22.4), (10, 23.2), (9, 23.4)], 16, (60.6, 0, 13.7), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    for i in range(5):
        G = around(-math.pi / 2 + math.pi * (i + 0.5) / 5, 9.3, 0, 60.6, 13.7)
        bowed(k, lit, trim, G, 0, 12, 18.4, 1.0, 0.24)
        for c in (-1, 1):
            k.column(trim, G, c * 2.1, 0.1, 9, 21, 0.34, 6)
        k.box(trim, (5.2, 0.5, 0.9), (0, 8.6, 0.1), G)
    crown(facing(61, 23.2, 0, 1), -7, 7, 22, 3.5)
    crown(facing(61, 4.2, 0, -1), -7, 7, 22, 3.5)
    k.turned(trim, [(7.8, 23), (7.8, 26), (8.1, 26.3), (7.2, 30), (5.4, 33), (2.9, 35.2), (1.5, 35.8), (1.5, 38.4), (1.8, 38.7), (0.9, 40), (0.06, 41.4)], 20, (55.4, 0, 13.7), angle=20)
    # Sacristies and chapter house on the south side, low and flat, one with a dome.
    block(k, stone, 15, 67, 55, 80, 14)
    block(k, stone, -51, -3, 60, 80, 9.4)
    for x0, x1, z0, z1, y in ((15, 67, 55, 80, 14.1), (-51, -3, 60, 80, 9.5)):
        k.poly(roof, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
    k.turned(trim, [(8.8, 14), (8.8, 18), (9.2, 18.3), (8.2, 21.4), (5.6, 24.2), (2.0, 25.6), (1.6, 25.8), (1.6, 28.4), (0.06, 31)], 20, (37, 0, 65), angle=20)
    for x0, x1, z, y, n in ((15, 67, 80, 14, 9), (-51, -3, 80, 9.4, 8)):
        F = facing((x0 + x1) / 2, z, 0, 1)
        half = (x1 - x0) / 2
        k.cornice(trim, F, -half, half, [(0, y - 0.8), (0.6, y - 0.3), (0.6, y + 0.2), (0, y + 0.4)])
        fence(k, trim, F, -half, half, y, 1.2, 0.2, 1.5)
        for i in range(n + 1):
            k.turned(trim, [(0.4, 0), (0.4, 1.5), (0.6, 1.8), (0.3, 2.6), (0.04, 4)], 6, F(mix(-half, half, i / n), y, 0.2))
            if i < n:
                s = -half + (i + 0.5) * 2 * half / n
                window(k, trim, dark, F, s, 2.4, 1.6, 2.6, 2 if i % 2 else 1, 0.02, 0.24)
                if y > 12:
                    window(k, trim, dark, F, s, 8.2, 1.5, 2.4, 0, 0.02, 0.22)
                k.box(trim, (0.7, y, 0.24), (s + half / n, 0, 0), F)
    G = facing(67, 67.5, 1, 0)
    k.cornice(trim, G, -12.5, 12.5, [(0, 13.2), (0.6, 13.7), (0.6, 14.2), (0, 14.4)])
    for q in (-8, 0, 8):
        window(k, trim, dark, G, q, 2.6, 1.6, 2.6, 1, 0.02, 0.24)
        window(k, trim, dark, G, q, 8.2, 1.5, 2.4, 0, 0.02, 0.22)
    # The Patio of the Orange Trees: a crenellated wall round it, the Sagrario church on its west side, its trees.
    wall_ = mat("sc_patio", 0xD2B083, 0.92)
    block(k, stone, -67, -46, -80.5, -23, 22)
    k.poly(roof, (-67, 22.1, -80.5), (-46, 22.1, -80.5), (-46, 22.1, -23), (-67, 22.1, -23))
    for z0, z1 in ((-80.5, -23),):
        F = facing(-67, (z0 + z1) / 2, -1, 0)
        for i in range(7):
            s = -28.75 + (i + 0.5) * 57.5 / 7
            for y, h in ((3, 3.4), (10, 3.4), (16.4, 2.8)):
                window(k, trim, dark, F, s, y, 1.7, h, 1, 0.02, 0.26)
            for c in ((-1,) if i else (-1, )):
                for y0, y1 in ((0.4, 7.6), (8.4, 14.6), (15.4, 21)):
                    k.box(trim, (0.8, y1 - y0, 0.4), (s - 57.5 / 14, y0, 0.1), F)
        for y in (8, 15, 21.6):
            k.cornice(trim, F, -28.75, 28.75, [(0, y - 0.4), (0.6, y), (0.6, y + 0.4), (0, y + 0.6)])
        fence(k, trim, F, -28.75, 28.75, 22, 1.2, 0.2, 1.6)
    k.turned(trim, [(6.4, 22), (6.4, 25), (6.8, 25.3), (5.9, 28.6), (3.6, 31), (1.2, 32), (1.2, 34.4), (0.06, 36)], 18, (-56.5, 0, -40), angle=20)
    for (x0, x1, z0, z1), (ax, az) in (((-46, 47.5, -80.5, -73), (0, -1)), ((40.5, 47.5, -73, -33), (1, 0))):
        block(k, wall_, x0, x1, z0, z1, 10)
        k.poly(tile, (x0, 10.1, z0), (x1, 10.1, z0), (x1, 10.1, z1), (x0, 10.1, z1))
        F = facing((x0 + x1) / 2 if az else x1, z0 if az else (z0 + z1) / 2, ax, az)
        half = (x1 - x0) / 2 if az else (z1 - z0) / 2
        n = round(half * 2 / 1.7)
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            k.box(wall_, (1.1, 0.7, 0.6), (s, 10, -0.3), F)
            k.box(wall_, (0.6, 0.6, 0.6), (s, 10.7, -0.3), F)
        for i in range(round(half / 3.6) + 1):
            s = -half + i * 2 * half / round(half / 3.6)
            k.box(wall_, (1.2, 9.6, 0.9), (s, 0, 0.3), F)
        G = facing((x0 + x1) / 2 if az else x0, z1 if az else (z0 + z1) / 2, -ax, -az)
        for i in range(round(half / 3.2)):
            s = -half + (i + 0.5) * 2 * half / round(half / 3.2)
            k.arch(wall_, off(G, 0.6), s - half / round(half / 3.2), s + half / round(half / 3.2), 0, 9.4, s, 1.9, 4.4, 0, 0.5, 8, (0.3, 0.12), dark, rise=1.2)
    # The Gate of Forgiveness on the street, and the orange trees in their rows.
    F = facing(4, -80.5, 0, -1)
    k.box(wall_, (12, 14.4, 2.4), (0, 0, 0), F)
    k.arch(trim, off(F, 1.6), -4.4, 4.4, 0, 12.6, 0, 2.7, 6, 0, 0.36, 12, (0.4, 0.2), dark, rise=1.3)
    for i in range(7):
        k.box(wall_, (0.9, 1.1, 0.6), (-5.1 + i * 1.7, 14.4, 1.0), F)
    trunk, leaf, fruit = mat("sc_trunk", 0x6B5641, 0.95), mat("sc_leaf", 0x3F6B32, 0.9), mat("sc_orange", 0xE58A2B, 0.6)
    rnd = random.Random(4)
    for i in range(8):
        for j in range(5):
            x, z = -39 + i * 10.4, -67 + j * 9
            if i == 4 and j == 2:
                k.turned(trim, [(2.6, 0), (2.6, 0.8), (2.2, 0.8), (2.2, 0.5), (0.4, 0.5), (0.3, 1.6), (1.1, 1.9), (0.05, 1.9)], 12, (x, 0, z), angle=30)
                continue
            k.pipe(trunk, [(x, 0, z), (x, 2.4, z)], 0.14, 5, caps=False)
            k.ball(leaf, 1.7, (x, 3.6, z), (1, 0.85, 1), 7, 5)
            for q in range(1):
                a, y = rnd.random() * TAU, rnd.uniform(-0.6, 0.7)
                k.ball(fruit, 0.13, (x + math.cos(a) * 1.62, 3.6 + y, z + math.sin(a) * 1.62), segs=4, rings=3)
    giralda(k, 55, -25.8)
    return k.node("seville-cathedral", 6.0, 0.46, 14, broad=True)


def torre_del_oro():
    k = Kit()
    stone, pale, dark = mat("to_stone", 0xCDAE7E, 0.93), mat("to_pale", 0xDCC498, 0.9), mat("to_dark", 0x2A2623, 0.6)
    green, gold = mat("to_green", 0x5D8A6A, 0.4), mat("to_gold", 0xE0B13E, 0.3, 0.5)

    def teeth(n, r, y, w, h):
        for i in range(n):
            for j in range(3):
                a = TAU * (i + (j + 0.5) / 3 - 0.5) / n
                F = around(TAU * i / n, r * math.cos(math.pi / n), 0)
                s = (j - 1) * 2 * r * math.sin(math.pi / n) / 3
                k.box(stone, (w, h * 0.6, 0.7), (s, y, -0.2), F)
                k.turned(stone, [(w * 0.7, 0), (0.05, h * 0.5)], 4, F(s, y + h * 0.6, -0.2), turn=math.pi / 4 - TAU * i / n)

    k.turned(stone, [(8.1, 0), (7.7, 2), (7.6, 20), (7.9, 20.3), (7.9, 20.9), (7.6, 21)], 12, turn=math.pi / 12, angle=15)
    k.turned(pale, [(7.7, 20.95), (0.1, 20.95)], 12, turn=math.pi / 12)
    teeth(12, 7.7, 21, 0.95, 2.2)
    for i in range(12):
        F = around(TAU * i / 12, 7.62 * math.cos(math.pi / 12))
        for c in (-1, 1):
            k.box(pale, (0.44, 20, 0.2), (c * 1.8, 0, 0), F)
        k.box(pale, (4.0, 0.3, 0.24), (0, 14.2, 0), F)
        if i % 2 == 0:
            for q in (-0.5, 0.5):
                bowed(k, dark, pale, F, q, 15.4, 18, 0.36, 0.12, False)
        for y in (5, 10):
            if (i + y) % 3 == 0:
                k.box(dark, (0.4, 1.3, 0.1), (0, y, 0), F)
    F = around(0, 7.62)
    k.arch(pale, off(F, 0.3), -1.6, 1.6, 0, 4.6, 0, 0.95, 2.4, 0, 0.3, 8, (0.24, 0.1), dark)
    k.turned(stone, [(4.1, 20.9), (4.1, 29), (4.4, 29.2), (4.4, 29.7), (4.1, 29.8)], 12, turn=math.pi / 12, angle=15)
    teeth(12, 4.2, 29.7, 0.5, 1.4)
    for i in range(12):
        G = around(TAU * i / 12, 4.1 * math.cos(math.pi / 12))
        if i % 2 == 0:
            for q in (-0.42, 0.42):
                bowed(k, dark, green if i % 4 else pale, G, q, 23.4, 26.6, 0.3, 0.12, False)
        else:
            bowed(k, pale, stone, G, 0, 23.4, 27, 0.7, 0.14, False)
        k.box(green, (2.1, 0.24, 0.1), (0, 27.8, 0), G)
    k.turned(stone, [(2.1, 29.7), (2.1, 33.4), (2.4, 33.6), (2.4, 34)], 12, angle=15)
    for i in range(6):
        bowed(k, dark, pale, around(TAU * i / 6, 2.08), 0, 30.6, 33, 0.36, 0.1, False)
    k.turned(gold, [(2.2, 34), (2.1, 34.8), (1.5, 35.8), (0.5, 36.4), (0.2, 36.8), (0.05, 38)], 14, angle=30)
    return k.node("torre-del-oro", 3.0, 0.46, 18)


# ------------------------------------------------------------------------ Pisa
def marble():
    return (mat("pi_marble", 0xE4DDCD, 0.8), mat("pi_grey", 0xA9ABA8, 0.85), mat("pi_shade", 0xCFC7B6, 0.88), mat("pi_dark", 0x34322F, 0.5, 0.1),
            mat("pi_lead", 0x9A968F, 0.75, 0.1), mat("pi_bronze", 0x5E5638, 0.45, 0.5))


def gallery(k, m, shade, F, a, b, y0, y1, n, deep=1.3, r=0.2, sides=6, slope=None):
    """A row of little arches on free columns, a wall in shadow behind; slope: how low its two ends' arches are."""
    bay = (b - a) / n
    k.poly(shade, F(a, y0, -deep), F(b, y0, -deep), F(b, y1, -deep), F(a, y1, -deep))
    k.poly(shade, F(a, y0, 0.1), F(b, y0, 0.1), F(b, y0, -deep), F(a, y0, -deep))
    k.poly(shade, F(a, y1, 0.1), F(a, y1, -deep), F(b, y1, -deep), F(b, y1, 0.1))
    spring = y1 - bay * 0.5 - 0.25
    for i in range(n):
        s = a + (i + 0.5) * bay
        k.arch(m, F, s - bay / 2, s + bay / 2, spring, y1, s, bay * 0.4, spring, spring, 0.5, 5)
    for i in range(n + 1):
        s = a + i * bay
        k.column(m, F, s, -0.25, y0, spring + 0.05, r, sides)


def blind(k, m, shade, dark, F, a, b, y0, y1, n, lozenge=None, pane=True):
    """Tall round arches laid on a wall on half columns, a slit or a lozenge in each."""
    bay = (b - a) / n
    for i in range(n):
        s = a + (i + 0.5) * bay
        half = bay / 2 - 0.3
        top = y1 - half - 0.5
        k.pipe(m, [F(s - half * math.cos(math.pi * q / 8), top + half * math.sin(math.pi * q / 8), 0.14) for q in range(9)], 0.26, 4, caps=False)
        if lozenge and i % 2:
            q = half * 0.5
            k.poly(lozenge, F(s, top - q, 0.06), F(s + q, top, 0.06), F(s, top + q, 0.06), F(s - q, top, 0.06))
        elif pane:
            bowed(k, dark, None, F, s, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.62, min(0.6, half * 0.4))
    for i in range(n + 1):
        s = a + i * bay
        k.box(m, (0.6, y1 - bay / 2 - 0.5 - y0, 0.34), (s, y0, 0.12), F)


def striped(k, m, F, a, b, y0, y1, step=1.5, d=0.03):
    y = y0 + step
    while y < y1 - 0.4:
        k.poly(m, F(a, y, d), F(b, y, d), F(b, y + 0.34, d), F(a, y + 0.34, d))
        y += step


def pisa_cathedral():
    # -x is the west front, the apse at +x; the crossing two thirds along, an oval dome on it; arms out to z +-34, each with a small apse.
    k = Kit()
    white, grey, shade, dark, lead, bronze = marble()
    # Outer aisles, the tall middle, the arms.
    block(k, white, -47, 41, -16.4, 16.4, 17)
    block(k, white, -47, 41, -7.4, 7.4, 28.6)
    block(k, white, 9, 25, -31, 31, 17)
    block(k, white, 11.6, 22.4, -31, 31, 25.4)
    for z in (-1, 1):
        k.poly(lead, (-47, 17.05, z * 16.8), (41, 17.05, z * 16.8), (41, 21.4, z * 7.4), (-47, 21.4, z * 7.4))
        k.poly(lead, (-47.2, 28.5, z * 7.9), (41, 28.5, z * 7.9), (41, 32.6, 0), (-47.2, 32.6, 0))
        k.poly(white, (41, 28.6, -7.4), (41, 28.6, 7.4), (41, 32.6, 0))
    for x, o in ((9, -1), (25, 1)):
        for z in (-1, 1):
            mid = 11.6 if o < 0 else 22.4
            k.poly(lead, (x + o * 0.4, 17.05, z * 31), (x + o * 0.4, 17.05, z * 16.4), (mid, 20.6, z * 16.4), (mid, 20.6, z * 31))
            k.poly(lead, (mid + o * 0.4, 25.3, z * 31.3), (mid + o * 0.4, 25.3, z * 7.4), (17, 28.6, z * 7.4), (17, 28.6, z * 31.3))
    # Their walls: tall blind arches below, a row of pilasters over them, windows in the middle's.
    for ax, az in ((0, -1), (0, 1)):
        for a, b, n in ((-47, 9, 14), (25, 41, 4)):
            F = facing((a + b) / 2, az * 16.4, ax, az)
            half = (b - a) / 2
            striped(k, grey, F, -half, half, 0.6, 16, 1.5)
            blind(k, white, shade, dark, F, -half, half, 0, 11.2, n, grey)
            k.cornice(white, F, -half, half, [(0, 11.2), (0.4, 11.5), (0.4, 11.8), (0, 12)], False)
            for i in range(n * 2 + 1):
                k.box(white, (0.34, 4.2, 0.24), (-half + i * half / n, 12, 0.08), F)
            for i in range(n):
                bowed(k, dark, None, F, -half + (i + 0.5) * 2 * half / n, 12.7, 15.2, 0.5)
            k.cornice(white, F, -half, half, [(0, 16.3), (0.6, 16.8), (0.6, 17.1), (0, 17.3)], False)
            H = facing((a + b) / 2, az * 7.4, ax, az)
            striped(k, grey, H, -half, half, 21.6, 28, 1.5)
            for i in range(n):
                s = -half + (i + 0.5) * 2 * half / n
                bowed(k, dark, white, H, s, 22.8, 26.4, 0.62, 0.16, False, 6)
                k.box(white, (0.34, 6.4, 0.22), (s + half / n, 21.4, 0.08), H)
            k.cornice(white, H, -half, half, [(0, 27.8), (0.5, 28.3), (0.5, 28.6), (0, 28.8)], False)
    for x, o in ((9, -1), (25, 1)):
        for z in (-1, 1):
            F = facing(x, z * 23.7, o, 0)
            striped(k, grey, F, -7.3, 7.3, 0.6, 16, 1.5)
            blind(k, white, shade, dark, F, -7.3, 7.3, 0, 11.2, 4, grey)
            k.cornice(white, F, -7.3, 7.3, [(0, 11.2), (0.4, 11.5), (0.4, 11.8), (0, 12)], False)
            for i in range(9):
                k.box(white, (0.34, 4.2, 0.24), (-7.3 + i * 14.6 / 8, 12, 0.08), F)
            k.cornice(white, F, -7.3, 7.3, [(0, 16.3), (0.6, 16.8), (0.6, 17.1), (0, 17.3)], False)
            H = facing(11.6 if o < 0 else 22.4, z * 23.7, o, 0)
            for i in range(4):
                bowed(k, dark, white, H, -5.5 + i * 3.65, 21.4, 24, 0.5, 0.14, False, 5)
            k.cornice(white, H, -7.6, 7.6, [(0, 24.7), (0.5, 25.1), (0.5, 25.4), (0, 25.6)], False)

    # The ends: the arms' and the choir's gables, each with an apse of arches and little galleries.
    def apse(F, at, r, y1, tiers, turn):
        n = 9
        k.turned(white, [(r, 0), (r, y1)], n * 2, at, a0=turn - math.pi / 2, a1=turn + math.pi / 2)
        k.turned(lead, [(r + 0.5, y1), (r * 0.55, y1 + r * 0.42), (0.05, y1 + r * 0.6)], n * 2, at, a0=turn - math.pi / 2, a1=turn + math.pi / 2, angle=30)
        for i in range(n):
            G = around(turn - math.pi / 2 + math.pi * (i + 0.5) / n, r * math.cos(math.pi / n / 2) + 0.02, 0, at[0], at[2])
            half = r * math.pi / n / 2
            for y0, yy, free in tiers:
                if free:
                    gallery(k, white, shade, off(G, 0.7), -half, half, y0, yy, 2, 0.7, 0.13, 5)
                else:
                    blind(k, white, shade, dark, G, -half, half, y0, yy, 1, None, i % 2 == 0)
                k.box(white, (2 * half + 0.6, 0.36, 1.1), (0, yy, 0.2), G)

    for z in (-1, 1):
        F = facing(17, z * 31, 0, z)
        k.poly(white, F(-5.8, 25.4), F(5.8, 25.4), F(0, 28.8))
        striped(k, grey, F, -8, 8, 0.6, 16.6, 1.5)
        blind(k, white, shade, dark, F, -8, 8, 0, 11.2, 4, grey)
        for i in range(5):
            bowed(k, dark, white, F, -4 + i * 2, 19, 22.6, 0.4, 0.14, False, 5)
        k.cornice(white, F, -8.2, 8.2, [(0, 16.3), (0.6, 16.8), (0.6, 17.1), (0, 17.3)])
        apse(F, (17, 0, z * 31), 4.6, 12.5, ((0, 7.4, False), (7.8, 11.8, False)), z * math.pi / 2)
    F = facing(41, 0, 1, 0)
    striped(k, grey, F, -16.2, 16.2, 0.6, 16.4, 1.5)
    for c in (-1, 1):
        blind(k, white, shade, dark, off(F, 0.0), c * 12 - 4.2, c * 12 + 4.2, 0, 11.2, 2, grey)
    k.cornice(white, F, -16.6, 16.6, [(0, 16.3), (0.6, 16.8), (0.6, 17.1), (0, 17.3)])
    for i in range(3):
        bowed(k, dark, white, F, -3 + i * 3, 23, 26.6, 0.6, 0.16, False, 6)
    apse(F, (41, 0, 0), 7.4, 20, ((0, 8.6, False), (9, 13.8, True), (14.2, 19.4, True)), 0)
    # The dome: an oval on a ring of pointed arches (added two hundred years later), pinnacles round its foot, a lantern.
    k.turned(white, [(8.6, 25), (8.6, 33.4), (8.9, 33.6), (8.9, 34.2)], 24, (17, 0, 0), (1.0, 0.86), angle=20)
    for i in range(24):
        a = TAU * i / 24
        G = lambda s, y, d=0.0, a=a: (17 + math.cos(a) * (8.75 + d) - math.sin(a) * s, y, (math.sin(a) * (8.75 + d) + math.cos(a) * s) * 0.86)
        k.column(white, G, 0, 0.5, 28.8, 33, 0.16, 5)
        k.add(white, [G(-1.1, 33.2, 0.6), G(1.1, 33.2, 0.6), G(0, 35.6, 0.6), G(-1.1, 33.2, 0.2), G(1.1, 33.2, 0.2), G(0, 35.6, 0.2)], [(0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5)])
        k.turned(white, [(0.16, 33.4), (0.03, 36.4)], 4, G(1.13, 0, 0.5))
    k.turned(lead, [(8.7, 34.2), (8.5, 36.5), (7.6, 39.6), (5.9, 42.4), (3.6, 44.4), (1.2, 45.4)], 24, (17, 0, 0), (1.0, 0.86), angle=40)
    k.turned(white, [(1.2, 45.3), (1.2, 47.2), (1.6, 47.5), (0.9, 48.4), (0.12, 49.6), (0.1, 51)], 10, (17, 0, 0), angle=30)
    k.ball(bronze, 0.4, (17, 51, 0), segs=7, rings=5)

    # The west front: seven arches, three bronze doors, four galleries one over another, the upper ones narrower.
    F = facing(-47.0, 0, -1, 0)
    W = 17.4
    k.grid(white, [[F(mix(-W, W, i / 14), y, 0.4) for i in range(15)] for y in (0, 0.9, 4, 8, 11.6, 12.4, 13.4)])
    for c in (-1, 1):
        k.poly(white, F(c * W, 0, 0.4), F(c * W, 0, -1.4), F(c * W, 18.4, -1.4), F(c * W, 18.4, 0.4))
    G = off(F, 0.4)
    striped(k, grey, G, -W, W, 0.6, 12.6, 1.4)
    blind(k, white, shade, dark, G, -W, W, 0, 12.6, 7, grey, False)
    bay = 2 * W / 7
    for i in (1, 3, 5):
        s = -W + (i + 0.5) * bay
        w = 1.7 if i == 3 else 1.35
        k.box(white, (2 * w + 1.2, 7.4, 0.3), (s, 0, 0.1), G)
        k.poly(bronze, G(s - w, 0, 0.3), G(s + w, 0, 0.3), G(s + w, 6.6, 0.3), G(s - w, 6.6, 0.3))
        for q in range(1, 5):
            k.box(white if q == 5 else bronze, (2 * w, 0.12, 0.08), (s, q * 1.32, 0.32), G)
        k.box(bronze, (0.12, 6.6, 0.08), (s, 0, 0.32), G)
    k.box(shade, (2 * W + 5, 0.5, 4), (0, 0, 2), F)
    k.cornice(white, G, -W, W, [(0, 12.6), (0.6, 13), (0.6, 13.5), (0, 13.7)])
    for a, y0, y1, n in ((W, 13.7, 18.4, 19), (9.2, 23.0, 27.2, 9), (6.6, 27.6, 30.8, 7)):
        gallery(k, white, shade, off(F, 1.1), -a, a, y0, y1, n, 1.5, 0.2)
        k.cornice(white, off(F, 1.1), -a - 0.2, a + 0.2, [(0, y1), (0.4, y1 + 0.14), (0.4, y1 + 0.4), (0, y1 + 0.44)])
        if a > 7:
            k.poly(white, F(-a, y0, -1.2), F(a, y0, -1.2), F(a, y1 + 0.3, -1.2), F(-a, y1 + 0.3, -1.2))
    # (The second gallery's ends come down with the aisle roofs: shorter columns, lower arches.)
    H = off(F, 1.1)
    gallery(k, white, shade, H, -9.2, 9.2, 18.8, 22.6, 9, 1.5, 0.2)
    for c in (-1, 1):
        for i, top in enumerate((21.9, 21.0, 20.1)):
            s = c * (9.2 + (i + 0.5) * 2.5)
            gallery(k, white, shade, H, s - 1.25, s + 1.25, 18.8, top, 1, 1.5, 0.16, 5)
        k.pipe(white, [H(c * 9.0, 23.2, 0.1), H(c * 17.4, 19.3, 0.1)], 0.32, 4)
        k.poly(white, H(c * 9.2, 18.8, -1.45), H(c * 17.2, 18.8, -1.45), H(c * 17.2, 19.4, -1.45), H(c * 9.2, 23, -1.45))
        statue(k, white, H(c * 17.1, 19.4, -0.3), 2.2)
        statue(k, white, H(c * 9.0, 27.7, -0.3), 2.0)
    k.cornice(white, H, -9.4, 9.4, [(0, 22.6), (0.4, 22.74), (0.4, 23), (0, 23.04)])
    # (Its gable.)
    k.poly(white, H(-8.4, 31.2, -0.2), H(8.4, 31.2, -0.2), H(0, 35.2, -0.2))
    k.poly(white, H(-6.6, 27.6, -1.4), H(6.6, 27.6, -1.4), H(6.6, 31.2, -1.4), H(-6.6, 31.2, -1.4))
    for c in (-1, 1):
        k.pipe(white, [H(c * 8.8, 31.1, 0), H(0, 35.4, 0)], 0.34, 4)
        k.poly(lead, H(c * 8.8, 31.2, 0), H(0, 35.5, 0), H(0, 32.6, -6), H(c * 7.9, 28.5, -6))
    k.box(white, (17.6, 0.44, 1.2), (0, 30.9, -0.4), H)
    statue(k, white, H(0, 35.5, -0.1), 2.6)
    return k.node("pisa-cathedral", 6.0, 0.55, 14, broad=True)


def pisa_baptistery():
    # Round: arches below, a ring of little gables and pinnacles, windows under gablets, a dome with a smaller one looking out of it.
    k = Kit()
    white, grey, shade, dark, lead, bronze = marble()
    tile = mat("pi_tile", 0xB4694C, 0.85)
    N = 20
    k.turned(shade, [(20.4, 0), (20.4, 0.3), (19.6, 0.3), (19.6, 0.6), (18.9, 0.6), (18.9, 0.9), (17, 0.9)], 40, angle=20)
    k.turned(white, [(17.4, 0), (17.4, 13.2)], N * 2, angle=20)
    for y in range(9):
        k.turned(grey, [(17.44, 2 + y * 1.3), (17.44, 2.34 + y * 1.3)], N * 2, angle=20)
    k.turned(white, [(17.4, 13), (18.1, 13.4), (18.1, 14), (16.9, 14.1)], N * 2, angle=20)
    k.turned(shade, [(16.9, 14), (16.9, 20.2)], N * 2, angle=20)
    k.turned(white, [(16.9, 18.6), (18.1, 18.8), (18.1, 19.3), (15.3, 20.4)], N * 2, angle=20)
    k.turned(white, [(15.3, 20), (15.3, 29.6), (15.9, 30), (15.9, 30.6), (14.9, 30.8)], N * 2, angle=20)
    for i in range(N):
        a = TAU * i / N
        F = around(a, 17.4 * math.cos(math.pi / N / 2))
        half = 17.4 * math.pi / N
        door = i % 5 == 0
        k.pipe(white, [F(-(half - 0.35) * math.cos(math.pi * q / 8), 9.4 + (half - 0.35) * math.sin(math.pi * q / 8), 0.24) for q in range(9)], 0.34, 4, caps=False)
        k.column(white, F, half, 0.1, 0.9, 9.4, 0.34, 8)
        if door:
            k.box(white, (3.6, 6.4, 0.5), (0, 0.9, 0.1), F)
            k.poly(bronze, F(-1.25, 0.9, 0.4), F(1.25, 0.9, 0.4), F(1.25, 6.2, 0.4), F(-1.25, 6.2, 0.4))
            bowed(k, shade, white, off(F, 0.1), 0, 6.8, 9.2, 1.4, 0.3, False)
        else:
            bowed(k, dark, white, F, 0, 3.6, 8, 0.55, 0.2, False, 5)
        # The gallery: three small arches a bay, a pointed gable over each pair, pinnacles between.
        G = around(a, 17.9 * math.cos(math.pi / N / 2))
        gallery(k, white, shade, G, -half, half, 14.1, 18.6, 3, 1.0, 0.17, 5)
        for c in (-1, 1):
            m = c * half / 2
            k.add(white, [G(m - 1.1, 19.2, 0.1), G(m + 1.1, 19.2, 0.1), G(m, 22.2, 0.1), G(m - 1.1, 19.2, -0.4), G(m + 1.1, 19.2, -0.4), G(m, 22.2, -0.4)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (2, 1, 4, 5)])
            k.poly(shade, *disc(G, 0.42, 0.13, m, 20.1, 8))
            k.box(white, (0.5, 1.9, 0.5), (m + half / 2, 19.2, -0.1), G)
            k.turned(white, [(0.42, 21.1), (0.04, 23.6)], 4, G(m + half / 2, 0, -0.1))
        # The upper storey's windows, every other under a gable that stands up in front of the dome.
        H = around(a, 15.3 * math.cos(math.pi / N / 2))
        bowed(k, dark, white, H, 0, 22.6, 27.4, 0.85, 0.24, True, 6)
        if i % 2 == 0:
            k.add(white, [H(-1.9, 28.6, 0.5), H(1.9, 28.6, 0.5), H(0, 33.4, 0.5), H(-1.9, 28.6, -0.6), H(1.9, 28.6, -0.6), H(0, 33.4, -0.6)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (2, 1, 4, 5)])
            k.poly(grey, *disc(H, 0.6, 0.54, 0, 30, 8))
        k.box(white, (0.6, 10.4, 0.6), (15.3 * math.pi / N, 20.2, 0.1), H)
        k.turned(white, [(0.5, 30.6), (0.05, 34)], 4, H(15.3 * math.pi / N, 0, 0.1))
    # The dome: red tiles on the side to the sea wind's lee, lead on the west, twelve ribs, and its cone's own small dome.
    dome = [(14.9, 30.6), (14.4, 34), (12.9, 37.6), (10.4, 41.2), (7.4, 44.4), (4.5, 47.2)]
    k.turned(tile, dome, 20, a0=-math.pi / 2, a1=math.pi / 2, angle=40)
    k.turned(lead, dome, 20, a0=math.pi / 2, a1=math.pi * 1.5, angle=40)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.pipe(white, [(math.cos(a) * (r + 0.05), y, math.sin(a) * (r + 0.05)) for r, y in dome], 0.22, 4, caps=False)
    k.turned(white, [(4.6, 47), (4.6, 47.8), (4.1, 47.9), (4.1, 49.4), (4.5, 49.6)], 16, angle=30)
    k.turned(lead, [(4.4, 49.6), (3.9, 51.2), (2.4, 52.6), (0.5, 53.3), (0.4, 53.8)], 16, angle=40)
    statue(k, bronze, (0, 53.6, 0), 2.4)
    return k.node("pisa-baptistery", 5.0, 0.55, 16)


# ------------------------------------------------------------------------ Porto
def clerigos():
    # One long granite building down a hill: an oval church at +x, its house, and at -x the tower, 76 m.
    k = Kit()
    granite, trim, dark = mat("cl_granite", 0x9A9284, 0.92), mat("cl_trim", 0x857D70, 0.92), mat("cl_dark", 0x2A2927, 0.5, 0.1)
    plaster, tile, bronze = mat("cl_plaster", 0xDDD8CC, 0.9), mat("cl_tile", 0x9E5A41, 0.85), mat("cl_bronze", 0x4E5A48, 0.5, 0.4)

    def rich(F, s, y, w, h, bow=True):
        """A baroque window: a broad frame, a curved head with a shell on it."""
        k.poly(dark, F(s - w, y, 0.06), F(s + w, y, 0.06), F(s + w, y + h, 0.06), F(s - w, y + h, 0.06))
        t = w * 0.34
        for e in (-1, 1):
            k.box(trim, (t, h + t, 0.34), (s + e * (w + t / 2), y - t * 0.3, 0.12), F)
        k.box(trim, (2 * w + 3.4 * t, t, 0.6), (s, y - t, 0.2), F)
        arc = [(s + (w + 1.6 * t) * u, y + h + t * 0.4 + (0.9 * w * (1 - u * u) if bow else 0)) for u in (-1, -0.66, -0.33, 0, 0.33, 0.66, 1)]
        k.pipe(trim, [F(a, b, 0.24) for a, b in arc], t * 0.62, 4)
        k.poly(trim, F(s - w, y + h, 0.1), F(s + w, y + h, 0.1), *[F(a, b, 0.1) for a, b in arc[::-1]])
        k.ball(trim, t * 0.9, F(s, y + h + t * 0.6 + 0.9 * w, 0.3), (1, 1.2, 0.6), 7, 5)

    # The house between, five floors down its slope.
    block(k, plaster, -29.5, 3, -7.6, 7.6, 15.6)
    for z in (-1, 1):
        k.poly(tile, (-29.5, 15.6, z * 8), (3, 15.6, z * 8), (3, 19.4, 0), (-29.5, 19.4, 0))
        F = facing(-13.2, z * 7.6, 0, z)
        for i in range(8):
            s = -14.2 + i * 4.06
            for y, h in ((1.6, 2.2), (6.2, 2.6), (11, 2.4)):
                k.poly(dark, F(s - 0.65, y, 0.05), F(s + 0.65, y, 0.05), F(s + 0.65, y + h, 0.05), F(s - 0.65, y + h, 0.05))
                for q in (-0.8, 0.8):
                    k.box(trim, (0.3, h + 0.6, 0.2), (s + q, y - 0.3, 0.06), F)
                for q in (y - 0.3, y + h):
                    k.box(trim, (1.9, 0.3, 0.24), (s, q, 0.08), F)
        k.cornice(trim, F, -16.3, 16.3, [(0, 14.8), (0.6, 15.3), (0.6, 15.8), (0, 16)], False)
        for s in (-16, 16):
            k.box(trim, (0.9, 15, 0.3), (s, 0, 0.1), F)
    # The church: an oval of granite with pilasters, its tall front at the far end up a double stair.
    k.turned(plaster, [(1, 0), (1, 18.6)], 28, (18.6, 0, 0), (16.6, 10.2), angle=30)
    k.turned(trim, [(1.0, 17.6), (1.05, 18.2), (1.05, 18.9), (0.99, 19.1)], 28, (18.6, 0, 0), (16.6, 10.2), angle=30)
    k.turned(tile, [(1.03, 18.9), (0.6, 22), (0.02, 24)], 28, (18.6, 0, 0), (16.6, 10.2), angle=30)
    for i in range(14):
        a = TAU * (i + 0.5) / 14
        if abs(math.sin(a)) < 0.3:
            continue
        c, d = math.cos(a), math.sin(a)
        nx, nz = c / 16.6, d / 10.2
        l = math.hypot(nx, nz)
        F = facing(18.6 + c * 16.6, d * 10.2, nx / l, nz / l)
        k.box(granite, (1.3, 18, 0.7), (0, 0, 0), F)
        c, d = math.cos(a + TAU / 28), math.sin(a + TAU / 28)
        nx, nz = c / 16.6, d / 10.2
        l = math.hypot(nx, nz)
        if abs(d) > 0.4:
            rich(off(facing(18.6 + c * 16.6, d * 10.2, nx / l, nz / l), 0.12), 0, 9.4, 1.0, 3.6)
    F = facing(36.2, 0, 1, 0)
    k.box(granite, (15.6, 20.4, 3.4), (0, 0, -1.7), F)
    for s in (-7, -3.4, 3.4, 7):
        k.box(trim, (1.1, 19.6, 0.5), (s, 0, 0.2), F)
    k.cornice(trim, F, -7.9, 7.9, [(0, 10.2), (0.7, 10.7), (0.7, 11.2), (0, 11.4)])
    k.cornice(trim, F, -7.9, 7.9, [(0, 19.4), (0.9, 20), (0.9, 20.7), (0, 21)])
    rich(off(F, 0.1), 0, 12.4, 1.5, 4.4)
    for s in (-5.2, 5.2):
        rich(off(F, 0.1), s, 12.8, 0.8, 3.2)
        rich(off(F, 0.1), s, 4.6, 0.8, 3.0)
    k.arch(trim, off(F, 0.3), -2.6, 2.6, 1.6, 9.4, 0, 1.5, 6.4, 1.6, 0.3, 9, (0.4, 0.3), dark)
    # (A gable in scrolls, urns and a cross over it.)
    pts = [(-7.4, 21), (-6.4, 21.6), (-5.2, 22), (-4.6, 23.6), (-3, 24.8), (-1.6, 26.4), (0, 27.2), (1.6, 26.4), (3, 24.8), (4.6, 23.6), (5.2, 22), (6.4, 21.6), (7.4, 21)]
    for d in (0.0, -1.0):
        k.poly(granite, *[F(a, b, d) for a, b in (pts if d == 0 else pts[::-1])])
    k.grid(trim, [[F(a, b + 0.1, 0.35) for a, b in pts], [F(a, b + 0.1, -1.2) for a, b in pts]], angle=50)
    k.pipe(trim, [F(a, b, 0.2) for a, b in pts], 0.34, 4)
    for s in (-7.2, 7.2):
        k.turned(trim, [(0.5, 21), (0.4, 21.8), (0.85, 22.6), (0.75, 23.4), (0.3, 24), (0.06, 25)], 8, F(s, 0, -0.5), angle=30)
    k.box(trim, (0.3, 2.6, 0.3), (0, 27.2, -0.4), F)
    k.box(trim, (1.5, 0.3, 0.3), (0, 28.6, -0.4), F)
    for i in range(6):
        k.box(trim, (13 - i * 0.5, 0.27, 5.4 - i * 0.8), (0, i * 0.27, 2.6 - i * 0.4), F)

    # The tower: six floors, a balustrade twice, bells, its clock, a small dome.
    x = -33.4
    w = 4.4
    block(k, granite, x - w, x + w, -w, w, 57)
    for ax, az in SIDES:
        F = facing(x + ax * w, az * w, ax, az)
        for c in (-1, 1):
            k.box(trim, (1.3, 56, 0.5), (c * 3.75, 0, 0.15), F)
        for y in (12.6, 24.6, 36.4, 44.6):
            k.cornice(trim, F, -w, w, [(0, y), (0.6, y + 0.4), (0.6, y + 0.9), (0, y + 1.1)])
        for y, h in ((15.6, 4.6), (27.6, 4.6), (38.4, 3.4)):
            rich(off(F, 0.05), 0, y, 1.0, h)
        if ax < 0 or az:
            k.arch(trim, off(F, 0.35), -2.2, 2.2, 0, 8.4, 0, 1.2, 4.8, 0, 0.34, 9, (0.36, 0.3), dark)
        # The bells.
        k.box(granite, (2 * w, 0.1, 0.1), (0, 45.6, 0.1), F)
        bowed(k, dark, trim, off(F, 0.12), 0, 47, 53.6, 1.35, 0.4, False)
        k.turned(bronze, [(0.95, 48.6), (0.78, 49), (0.6, 50.2), (0.3, 50.7), (0.05, 50.8)], 9, F(0, 0, 0.5))
        k.cornice(trim, F, -w, w, [(0, 55.6), (0.9, 56.3), (0.9, 57), (0, 57.2)])
        fence(k, trim, F, -w - 0.7, w + 0.7, 57, 1.2, 0.6, 0.9)
        k.turned(trim, [(0.42, 57), (0.42, 58.6), (0.6, 58.8), (0.62, 59.6), (0.2, 60.2), (0.05, 61.4)], 8, F(w + 0.5, 0, 0.5), angle=30)
    v = 2.9
    block(k, granite, x - v, x + v, -v, v, 67.4, 57)
    for ax, az in SIDES:
        F = facing(x + ax * v, az * v, ax, az)
        for c in (-1, 1):
            k.box(trim, (0.8, 10, 0.4), (c * 2.5, 57, 0.12), F)
        k.poly(plaster, *disc(F, 1.25, 0.12, 0, 60.4, 16))
        k.grid(trim, [disc(F, r, d, 0, 60.4, 16) for r, d in ((1.25, 0.1), (1.35, 0.3), (1.6, 0.3), (1.65, 0.05))], True, 30)
        for a, l in ((1.1, 0.8), (-0.5, 1.05)):
            k.pipe(dark, [F(0, 60.4, 0.2), F(math.sin(a) * l, 60.4 + math.cos(a) * l, 0.2)], 0.05, 4)
        bowed(k, dark, trim, off(F, 0.06), 0, 62.6, 66.2, 0.7, 0.24, False, 6)
        k.cornice(trim, F, -v, v, [(0, 66.6), (0.6, 67.1), (0.6, 67.6), (0, 67.8)])
        k.turned(trim, [(0.3, 67.6), (0.3, 68.4), (0.45, 68.8), (0.05, 70)], 6, F(v, 0, 0.2))
    k.turned(granite, [(2.7, 67.6), (2.8, 68.8), (2.3, 70.2), (1.4, 71), (1.2, 71.2), (1.2, 72.6), (1.5, 72.8), (0.8, 73.6), (0.1, 74.2)], 12, (x, 0, 0), angle=30)
    k.box(bronze, (0.14, 2, 0.14), (x, 74, 0))
    k.box(bronze, (0.14, 0.14, 1.0), (x, 75, 0))
    return k.node("clerigos", 5.0, 0.48, 14)


BUILD = {"plaza-de-espana": plaza_de_espana, "seville-cathedral": seville_cathedral, "torre-del-oro": torre_del_oro,
         "pisa-cathedral": pisa_cathedral, "pisa-baptistery": pisa_baptistery, "clerigos": clerigos}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

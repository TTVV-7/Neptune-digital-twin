"""Helsinki and Oslo for City Drive, as europe.py: the white cathedral over the Senate Square, the red Uspenski Cathedral on its rock;
the Opera House you can walk over, the Royal Palace, the City Hall.
  python europe_nordic.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_athens import ionic  # noqa: E402
from europe_flanders import cube, wall  # noqa: E402
from europe_dresden import hoop, pil  # noqa: E402
from europe_halls import clockface, pane, pediment  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402
from rome import flat, giant, horse  # noqa: E402


def cross(k, m, at, tall, turn=0.0, t=0.09):
    """A gilt ball and cross."""
    x, y, z = at
    k.turned(m, [(0.05, 0), (tall * 0.12, tall * 0.1), (tall * 0.12, tall * 0.16), (0.05, tall * 0.26)], 8, at)
    F = facing(x, z, math.cos(turn), math.sin(turn))
    k.box(m, (t, tall * 0.76, t), (0, y + tall * 0.24, 0), F)
    k.box(m, (tall * 0.42, t, t), (0, y + tall * 0.7, 0), F)


# ------------------------------------------------------------------------ Helsinki Cathedral
def helsinki_cathedral():
    # Its front ( +x ) looks south over the Senate Square, down the great stair. All white, a porch of six columns to every side.
    k = Kit()
    white, trim = mat("hc_white", 0xEDEDE9, 0.86), mat("hc_trim", 0xF6F6F2, 0.82)
    grey, dark = mat("hc_grey", 0xD5D8D8, 0.88), mat("hc_dark", 0x39434C, 0.32, 0.22)
    copper, green, gold = mat("hc_copper", 0x6F9485, 0.68, 0.12), mat("hc_green", 0x3F6355, 0.6, 0.15), mat("hc_gold", 0xE4B84E, 0.32, 0.55)
    zinc, stair = mat("hc_zinc", 0xC9CDC9, 0.75), mat("hc_stair", 0xB3A79B, 0.95)
    stair2, bronze = mat("hc_stair2", 0x9C9086, 0.95), mat("hc_bronze", 0x3B4A41, 0.55, 0.35)
    red, door = mat("hc_red", 0x7E4A41, 0.8), mat("hc_door", 0x5B4A3C, 0.8)
    foot, cap, eave = 0.9, 12.7, 15.4
    # the floor it all stands on
    for i, o in enumerate((1.5, 1.0, 0.5)):
        for x0, x1, z0, z1 in ((-31 - o, 31 + o, -13.6 - o, 13.6 + o), (-13.6 - o, 13.6 + o, -31 - o, 31 + o), (-18 - o, 18 + o, -18 - o, 18 + o)):
            k.box(grey, (x1 - x0, 0.3 if i else 1.3, z1 - z0), ((x0 + x1) / 2, 0.3 * i - (0 if i else 1.0), (z0 + z1) / 2))
    for q, (ax, az) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        # --- an arm: its walls, its columns, its pediment
        F = facing(ax * 30.2, az * 30.2, ax, az)
        B = facing(ax * 25.4, az * 25.4, ax, az)
        wall(k, grey, B, -12.2, 12.2, foot, eave, 0, 3)
        for e in (-1, 1):
            S = facing(ax * 21.7 - az * 12.4 * e, az * 21.7 + ax * 12.4 * e, -az * e, ax * e)
            wall(k, white, S, -4.2, 3.9, foot, eave, 0, 3)
            for s in (-0.2,):
                pane(k, trim, dark, S, s, 3.0, 0.95, 3.4, 0.25)
                pane(k, trim, dark, S, s, 8.6, 0.95, 2.4, 0.25)
            for s in (-3.6, 3.3):
                flat(k, trim, S, s, foot, cap, 1.05, 0.4)
            # the columns at the corner, and one behind each
            for j in range(3):
                giant(k, trim, F, e * (2.35 + 4.7 * j), -0.9, foot, cap, 0.66, 12)
            giant(k, trim, F, e * 11.75, -4.4, foot, cap, 0.62, 10, True)
            for s in (4.7, 9.4):
                flat(k, trim, B, e * s, foot, cap, 1.0, 0.35)
                pane(k, trim, dark, B, e * (s - 2.3), 3.0, 0.9, 3.2, 0.25) if s > 5 else None
            pane(k, trim, dark, B, e * 7.05, 8.6, 0.95, 2.2, 0.25)
        k.box(door, (2.7, 6.2, 0.2), (0, foot, 0.05), B)
        for y in range(4):
            k.box(grey, (2.7, 0.08, 0.1), (0, foot + 1.2 + y * 1.4, 0.2), B)
        k.box(trim, (4.0, 0.6, 0.7), (0, foot + 6.4, 0.2), B)
        for e in (-1, 1):
            k.box(trim, (0.5, 6.4, 0.4), (e * 1.65, foot, 0.1), B)
        k.box(white, (24.8, 0.4, 5.4), (0, eave - 0.2, -2.5), F)
        # what the columns carry, all round the arm
        for G, h in ((F, 12.9), (facing(ax * 24.0 - az * 12.9, az * 24.0 + ax * 12.9, -az, ax), 6.3), (facing(ax * 24.0 + az * 12.9, az * 24.0 - ax * 12.9, az, -ax), 6.3)):
            for y, t, d in ((cap, 0.5, 0.05), (cap + 0.5, 0.5, 0.15), (cap + 1.0, 1.0, 0.02), (cap + 2.0, 0.3, 0.4), (cap + 2.3, 0.45, 0.95)):
                ledge(k, trim if y != cap + 1.0 else white, G, -h - d, h + d, y, t, -1.4, d)
            for s in spread(-h, h, 1.0):
                k.box(trim, (0.34, 0.26, 0.5), (s, cap + 2.03, 0.45), G)
        pediment(k, trim, grey, F, 13.2, eave, 4.9, 0.9)
        slated(k, copper, *((min(ax * 17.5, ax * 30), max(ax * 17.5, ax * 30), -13.6, 13.6) if ax else (-13.6, 13.6, min(az * 17.5, az * 30), max(az * 17.5, az * 30))), eave + 0.2, 20.0, 0, "x" if ax else "z")
        for s, y, t in ((0, 20.7, 3.3), (-13.2, 15.9, 3.1), (13.2, 15.9, 3.1)):
            k.box(trim, (1.3, 0.9, 1.3), (s, y - 0.5, 0.2), F)
            statue(k, zinc, F(s, y + 0.4, 0.2), t, math.atan2(az, ax), triangles=240)
        # the core over it: a wall with a balustrade, a half-round window
        U = facing(ax * 18.2, az * 18.2, ax, az)
        wall(k, white, U, -18.2, 18.2, eave - 1.5, 22.4, 0, 4)
        ledge(k, trim, U, -18.6, 18.6, 21.2, 0.35, 0, 0.35)
        ledge(k, trim, U, -18.9, 18.9, 22.0, 0.6, 0, 0.8)
        for s in spread(-10.4, 10.4, 0.9):
            k.box(trim, (0.3, 0.9, 0.3), (s, 22.6, 0.2), U)
        k.box(trim, (21, 0.3, 0.6), (0, 23.5, 0.2), U)
    k.poly(copper, (-18.2, 22.6, -18.2), (18.2, 22.6, -18.2), (18.2, 22.6, 18.2), (-18.2, 22.6, 18.2))
    # the lower corners between the arms
    for a in (-1, 1):
        for b in (-1, 1):
            cube(k, white, min(a * 11, a * 18), max(a * 11, a * 18), min(b * 11, b * 18), max(b * 11, b * 18), foot, eave, 4, False)
            for G in (facing(a * 18.05, b * 15.6, a, 0), facing(a * 15.6, b * 18.05, 0, b)):
                pane(k, trim, dark, G, 0, 3.0, 0.95, 3.4, 0.25)
                pane(k, trim, dark, G, 0, 8.6, 0.95, 2.4, 0.25)
                for s in (-2.0, 2.0):
                    flat(k, trim, G, s, foot, cap, 0.9, 0.35)
                for y, t, d in ((cap + 0.4, 0.5, 0.15), (cap + 2.0, 0.3, 0.4), (cap + 2.3, 0.45, 0.95)):
                    ledge(k, trim, G, -2.5 - d, 2.5 + d, y, t, 0, d)
            # --- a corner tower: a square belfry with an arch to every side, a small green dome sown with gold stars
            x, z = a * 13.9, b * 13.9
            for nm, G, h in onto(x - 4.1, x + 4.1, z - 4.1, z + 4.1):
                wall(k, white, G, -h, h, 22, 27.0, 0, 4.1)
                k.arch(white, G, -h, h, 27.0, 34.2, 0, 1.35, 31.0, 28.2, 0.8, 9, (0.35, 0.16), dark)
                for e in (-1, 1):
                    flat(k, trim, G, e * 3.4, 27.4, 33.4, 0.8, 0.3)
                for y, t, d in ((26.4, 0.5, 0.4), (33.4, 0.4, 0.3), (33.9, 0.5, 0.8)):
                    ledge(k, trim, G, -h - d, h + d, y, t, 0, d)
                k.poly(trim, G(-2.6, 34.4, 0.6), G(2.6, 34.4, 0.6), G(0, 35.5, 0.6))
            k.poly(copper, *[(x + p * 4.3, 34.4, z + q * 4.3) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            k.turned(trim, [(3.3, 34.3), (3.3, 36.2), (3.6, 36.4), (3.6, 36.8), (3.2, 36.9)], 20, (x, 0, z), angle=30)
            dome = [(3.2 * math.cos(t), 36.8 + 3.3 * math.sin(t)) for t in [math.pi / 2 * i / 7 for i in range(7)]] + [(0.4, 40.2)]
            k.turned(green, dome, 20, (x, 0, z), angle=45)
            for r_, n in ((1, 10), (3, 9), (5, 6)):
                p, y = dome[r_]
                for i in range(n):
                    G = around(TAU * (i + 0.5 * (r_ % 4 == 3)) / n, p + 0.05, 0, x, z)
                    k.poly(gold, G(-0.16, y), G(0, y - 0.18), G(0.16, y), G(0, y + 0.18))
            cross(k, gold, (x, 40.2, z), 3.2, 0)
    # --- the great dome: a tall drum with columns and windows between, clocks to the four quarters
    c = (0, 0, 0)
    k.turned(white, [(11.4, 22.6), (11.4, 25.4), (11.8, 25.7), (11.8, 26.4), (10.0, 26.7), (9.4, 27.2)], 40, c, angle=30)
    k.turned(white, [(7.7, 27), (7.7, 31), (7.7, 35), (7.7, 39.6)], 48, c, angle=50)
    n = 12
    for i in range(n):
        G = around(TAU * i / n, 7.72, 0)
        pane(k, trim, dark, G, 0, 28.4, 0.8, 3.2, 0.22)
        if i % 3 == 0:
            clockface(k, dark, trim, gold, off(G, 0.15), 35.2, 1.15, 0.05)
        else:
            pane(k, trim, dark, G, 0, 33.8, 0.8, 2.6, 0.22)
        for s in (-0.13, 0.13):
            H = around(TAU * (i + 0.5) / n + s * 0.62, 8.25, 0)
            giant(k, trim, H, 0, 0, 27.2, 38.4, 0.36, 9)
    k.turned(trim, [(7.7, 38.4), (8.8, 38.4), (8.8, 39.4), (9.0, 39.5), (9.5, 40.1), (9.5, 40.6), (8.6, 40.8)], 48, c, angle=25)
    k.turned(white, [(8.4, 40.7), (8.4, 43.6), (8.7, 43.8), (8.7, 44.3), (8.2, 44.5)], 48, c, angle=30)
    dome = [(8.2 * math.cos(t) ** 0.96, 44.4 + 8.4 * math.sin(t)) for t in [math.pi / 2 * i / 10 for i in range(10)]]
    k.turned(copper, dome + [(0.9, 52.8)], 40, c, angle=50)
    for i in range(20):
        a = TAU * i / 20
        k.pipe(copper, [(math.cos(a) * (r + 0.04), y, math.sin(a) * (r + 0.04)) for r, y in dome[::2]], 0.11, 4, caps=False)
    k.turned(copper, [(1.5, 52.4), (1.2, 53.6), (0.7, 54.6), (0.5, 55.6)], 12, c, angle=35)
    k.turned(gold, [(0.4, 55.4), (0.95, 56.2), (0.95, 56.9), (0.35, 57.6)], 12, c, angle=60)
    cross(k, gold, (0, 57.4, 0), 4.6, 0, 0.16)
    # --- the great stair down to the square
    drop, x0, x1, half = 10.6, 39.5, 61.0, 31.0
    n = 26
    prof = []
    for i in range(n):
        x, y = mix(x0, x1, i / n), -drop * i / n + 0.15
        prof += [(x, y), (mix(x0, x1, (i + 1) / n), y)]
    for i in range(n):
        a, b = prof[2 * i], prof[2 * i + 1]
        for m, p, q in ((stair, a, b), (stair2, b, (b[0], b[1] - drop / n))):
            k.grid(m, [[(p[0], p[1], mix(half, -half, j / 6)) for j in range(7)], [(q[0], q[1], mix(half, -half, j / 6)) for j in range(7)]], angle=20)
    for e in (-1, 1):
        k.poly(stair2, (x0, 0.15, e * half), (x1, -drop, e * half), (x1, -drop - 3, e * half), (x0, -drop - 3, e * half))
        k.box(stair, (3.0, 1.2, 1.0), (x0 + 0.5, 0.1, e * (half - 0.2)))
    k.poly(stair, (34, 0.14, -half), (x0, 0.14, -half), (x0, 0.14, half), (34, 0.14, half))
    # --- Tsar Alexander II in the middle of the square, Law and her lion before him
    x, y = 97.5, -13.2
    for r, h in ((6.4, 0.3), (5.2, 0.6), (4.0, 0.9)):
        k.turned(stair, [(r, y - 3), (r, y + h), (0.1, y + h)], 8, (x, 0, 0), turn=math.pi / 8, angle=20)
    k.box(red, (3.6, 1.0, 3.6), (x, y + 0.9, 0))
    k.box(red, (2.6, 3.6, 2.6), (x, y + 1.9, 0))
    k.box(red, (3.2, 0.5, 3.2), (x, y + 5.5, 0))
    statue(k, bronze, (x, y + 6.0, 0), 3.4, 0, triangles=460)
    for a in range(4):
        G = facing(x + math.cos(a * math.pi / 2) * 2.0, math.sin(a * math.pi / 2) * 2.0, math.cos(a * math.pi / 2), math.sin(a * math.pi / 2))
        for s in (-0.55, 0.55):
            statue(k, bronze, G(s, y + 1.9, 0.3), 2.3, a * math.pi / 2, triangles=200)
    return k.node("helsinki-cathedral", 6.0, 0.45, 12)


# ------------------------------------------------------------------------ the Uspenski Cathedral
def uspenski():
    # x looks west over the harbour from the top of its rock, z north. Red brick, green copper, thirteen gold balls.
    k = Kit()
    brick, trim = mat("us_brick", 0xA2543C, 0.93), mat("us_trim", 0xB4644A, 0.92)
    deep, dark = mat("us_deep", 0x7C3D2D, 0.95), mat("us_dark", 0x28303A, 0.32, 0.22)
    copper, rib, gold = mat("us_copper", 0x6FA58E, 0.7, 0.1), mat("us_rib", 0x5D8F7B, 0.7, 0.12), mat("us_gold", 0xE8B740, 0.3, 0.6)
    rock, fence, door = mat("us_rock", 0x8C7F76, 0.97), mat("us_fence", 0xEDEAE2, 0.8), mat("us_door", 0x5C3322, 0.85)
    cx, cz = 2.5, 7.0

    def lit(F, s, y0, y1, w, t=0.28):
        """A round-headed window between little columns, under a brick hood."""
        hoop(k, trim, dark, F, s, y0, y1, w, t, 7)
        for q in (y0 + (y1 - w - y0) * f for f in (0.36, 0.72)):
            k.box(fence, (2 * w, 0.07, 0.06), (s, q, 0.08), F)
        k.box(fence, (0.07, y1 - y0 - 0.1, 0.06), (s, y0, 0.08), F)

    def teeth(F, a, b, y, m=trim, step=0.8):
        """A row of little round arches under an eave, as brick corbels."""
        for s in spread(a, b, step):
            k.box(m, (step * 0.42, 0.75, 0.34), (s, y - 0.75, 0.12), F)
        ledge(k, m, F, a, b, y, 0.35, 0, 0.42)
        ledge(k, m, F, a - 0.1, b + 0.1, y + 0.35, 0.3, 0, 0.7)

    def turret(x, z, y0, y1, r, tall, ball=0.62):
        """A corner turret: brick, a green point, a gold onion."""
        for nm, G, h in onto(x - r, x + r, z - r, z + r):
            wall(k, brick, G, -h, h, y0, y1, 0, 3)
            hoop(k, trim, deep, G, 0, y1 - 2.6, y1 - 0.8, r * 0.42, 0.16, 6)
            ledge(k, trim, G, -h - 0.3, h + 0.3, y1 - 0.3, 0.5, 0, 0.35)
            k.poly(copper, G(-r * 0.8, y1 + 0.2, 0.3), G(r * 0.8, y1 + 0.2, 0.3), G(0, y1 + 1.5, 0.3))
        k.turned(copper, [(r * 1.62, y1 + 0.2), (r * 1.1, y1 + tall * 0.3), (r * 0.5, y1 + tall * 0.68), (r * 0.26, y1 + tall)], 4, (x, 0, z), turn=math.pi / 4, angle=25)
        y = y1 + tall
        k.turned(gold, [(r * 0.24, y - 0.1), (ball * 0.6, y + ball * 0.25), (ball, y + ball * 0.9), (ball * 0.8, y + ball * 1.5), (ball * 0.28, y + ball * 2.1), (0.05, y + ball * 2.7)], 10, (x, 0, z), angle=60)
        k.box(gold, (0.09, 1.7, 0.09), (x, y + ball * 2.4, z))
        k.box(gold, (0.09, 0.09, 0.85), (x, y + ball * 2.4 + 1.1, z))

    # --- the body: a square with its corners low, a gabled arm out to every side
    L, W, low, high = 14.2, 7.4, 13.0, 16.6
    for a in (-1, 1):
        for b in (-1, 1):
            x0, x1 = sorted((cx + a * (W - 1), cx + a * (L - 1.0)))
            z0, z1 = sorted((cz + b * (W - 1), cz + b * (L - 1.0)))
            for nm, G, h in onto(x0, x1, z0, z1):
                p, q = G(0, 0, 0), G(0, 0, 1)
                if (q[0] - p[0]) * a + (q[2] - p[2]) * b < 0:
                    continue
                wall(k, brick, G, -h, h, -3, low, 0, 3)
                k.box(deep, (2 * h, 3.6, 0.35), (0, -2.6, 0.1), G)
                ledge(k, trim, G, -h, h, 6.4, 0.4, 0, 0.35)
                lit(G, 0, 1.8, 5.4, 0.62)
                lit(G, 0, 8.0, 11.4, 0.7)
                for s in (-h + 0.5, h - 0.5):
                    pil(k, trim, G, s, 0.8, low - 0.8, 0.7, 0.35)
                teeth(G, -h, h, low - 0.4)
            k.grid(copper, [[(x, y, z) for x, z in inward([(x0 - 0.6, z0 - 0.6), (x1 + 0.6, z0 - 0.6), (x1 + 0.6, z1 + 0.6), (x0 - 0.6, z1 + 0.6)], d)] for d, y in ((0, low + 0.2), (3.0, low + 3.4))], True, 20)
            turret(cx + a * (L - 1.4), cz + b * (L - 1.4), low - 1, low + 4.4, 1.0, 3.4)
    for q, (ax, az) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        F = facing(cx + ax * L, cz + az * L, ax, az)
        if ax >= 0:
            wall(k, brick, F, -W, W, -3, high, 0, 3)
            for e in (-1, 1):
                S = facing(cx + ax * (L - 4) - az * W * e, cz + az * (L - 4) + ax * W * e, -az * e, ax * e)
                wall(k, brick, S, -4, 4, -3, high, 0, 3)
                teeth(S, -4, 4, high - 0.4)
            k.box(deep, (2 * W, 3.6, 0.4), (0, -2.6, 0.12), F)
            ledge(k, trim, F, -W, W, 6.6, 0.4, 0, 0.4)
            # a doorway under a little gable of its own
            k.arch(brick, off(F, 2.4), -2.6, 2.6, -1, 4.6, 0, 1.35, 2.6, -1, 2.4, 9, (0.4, 0.22), door)
            k.poly(brick, F(-2.6, 4.6, 2.4), F(2.6, 4.6, 2.4), F(0, 6.6, 2.4))
            for e in (-1, 1):
                k.poly(copper, F(e * 3.0, 4.4, 2.8), F(0, 6.9, 2.8), F(0, 6.9, -0.2), F(e * 3.0, 4.4, -0.2))
                k.pipe(trim, [F(e * 2.9, 4.45, 2.6), F(0, 6.75, 2.6)], 0.2, 4)
                k.poly(brick, F(e * 2.6, -1, 2.4), F(e * 2.6, 4.6, 2.4), F(e * 2.6, 4.6, 0), F(e * 2.6, -1, 0))
                k.column(trim, F, e * 1.9, 2.75, 0, 2.7, 0.24, 8)
            for s in (-5.2, 5.2):
                lit(F, s, 1.8, 5.4, 0.7)
                lit(F, s, 8.0, 11.6, 0.7)
            for s in (-2.6, 2.6):
                lit(F, s, 7.6, 11.0, 0.55)
            lit(F, 0, 7.4, 10.8, 0.8)
        lit(F, 0, 12.4, 19.0, 1.55, 0.45)
        for s in (-3.6, 3.6):
            k.poly(deep, *disc(off(F, 0.06), 1.0, 0, s, 14.8, 14))
            k.grid(trim, [disc(off(F, 0.06), r, d, s, 14.8, 14) for r, d in ((1.0, 0.05), (1.0, 0.3), (1.35, 0.3), (1.4, 0))], True, 30)
        for s in (-W + 0.6, W - 0.6):
            pil(k, trim, F, s, 0.8, high - 1, 0.95, 0.45)
        # the gable, stepped arches running up under it
        top = 21.6
        n = 8
        k.poly(brick, F(-W, high, 0), F(W, high, 0), F(0, top, 0))
        for e in (-1, 1):
            for j in range(n):
                s = e * mix(W, 0.5, (j + 0.5) / n)
                y = mix(high, top, (j + 0.5) / n)
                k.box(trim, (0.42, 0.95, 0.36), (s, y - 1.25, 0.12), F)
            k.grid(trim, [[F(e * (W + 0.7), high - 0.4, d), F(0, top - 0.1, d)] if e > 0 else [F(0, top - 0.1, d), F(e * (W + 0.7), high - 0.4, d)] for d in (0, 0.7)] + [[F(e * (W + 0.7), high + 0.35, 0.75), F(0, top + 0.7, 0.75)] if e > 0 else [F(0, top + 0.7, 0.75), F(e * (W + 0.7), high + 0.35, 0.75)]], angle=20)
            k.poly(copper, F(e * (W + 0.8), high + 0.35, 0.8), F(0, top + 0.75, 0.8), F(0, top + 0.75, -L + 3), F(e * (W + 0.8), high + 0.35, -L + 3))
        x, _, z = F(0, 0, -0.6)
        for e in (-1, 1):
            x, _, z = F(e * (W - 0.2), 0, -1.0)
            turret(x, z, high - 1, high + 2.8, 0.85, 2.9, 0.55)
    # the three apses to the east, the middle one the biggest
    for z, r, h in ((cz, 5.0, 13.0), (cz - 7.6, 3.2, 8.4), (cz + 7.6, 3.2, 8.4)):
        x = cx - L + 1.2
        ring = [math.pi + math.radians(d) for d in range(-90, 91, 18)]
        rows = [-3, 0, 3, 6, h - 1.4]
        k.grid(brick, [[(x + math.cos(a) * r, y, z + math.sin(a) * r) for a in ring] for y in rows], angle=40)
        k.grid(trim, [[(x + math.cos(a) * (r + d), y, z + math.sin(a) * (r + d)) for a in ring] for d, y in ((0, h - 1.4), (0.35, h - 1.1), (0.35, h - 0.5), (0.7, h - 0.2), (0.7, h + 0.2))], angle=25)
        k.grid(copper, [[(x + math.cos(a) * (r + 0.75) * f, h + 0.2 + u, z + math.sin(a) * (r + 0.75) * f) for a in ring] for f, u in ((1, 0), (0.7, 1.7), (0.35, 2.7), (0.02, 3.1))], angle=40)
        for i in range(5 if r > 4 else 3):
            t = math.pi + math.radians(-72 + 36 * i if r > 4 else -54 + 54 * i)
            G = facing(x + math.cos(t) * r * 0.985, z + math.sin(t) * r * 0.985, math.cos(t), math.sin(t))
            lit(G, 0, 1.6, 4.9, 0.55, 0.22)
            if r > 4:
                lit(G, 0, 7.0, 10.6, 0.6, 0.22)
    # --- the drum and the tent over the crossing: twelve sides, a round arch over every window
    c = (cx, 0, cz)
    n, r = 12, 6.1
    k.turned(copper, [(9.6, 19.0), (6.6, 22.4)], 12, c, turn=TAU / 24, angle=20)
    for i in range(n):
        G = around(TAU * i / n, r, 0, cx, cz)
        h = r * math.tan(math.pi / n)
        k.arch(brick, G, -h, h, 20.5, 30.6, 0, 0.72, 28.0, 22.8, 0.5, 8, (0.3, 0.2), dark)
        k.box(fence, (0.07, 5.8, 0.06), (0, 22.8, -0.42), G)
        for q in (24.4, 26.2):
            k.box(fence, (1.4, 0.07, 0.06), (0, q, -0.42), G)
        arc = [((h + 0.12) * math.cos(math.pi * j / 8), 30.2 + 1.5 * math.sin(math.pi * j / 8)) for j in range(9)]
        k.poly(brick, *[G(s, y, 0.2) for s, y in arc])
        k.grid(trim, [[G(s * a, 30.2 + (y - 30.2) * a, d) for s, y in arc] for a, d in ((0.82, 0.2), (0.82, 0.5), (1.1, 0.5), (1.1, -1.6))], angle=30)
        H = around(TAU * (i + 0.5) / n, r / math.cos(math.pi / n) + 0.1, 0, cx, cz)
        k.column(trim, H, 0, 0, 22.4, 30.3, 0.3, 8)
    k.turned(trim, [(6.7, 20.4), (6.9, 20.7), (6.9, 21.2), (6.4, 21.5)], 12, c, turn=TAU / 24, angle=20)
    tent = [(6.7, 31.0), (6.2, 32.4), (5.2, 34.2), (3.9, 35.8), (3.0, 37.0), (2.7, 37.6), (2.9, 37.9), (2.3, 38.6), (1.5, 40.6), (1.1, 42.2)]
    k.turned(copper, tent, 12, c, turn=TAU / 24, angle=25)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.pipe(rib, [(cx + math.cos(a) * p, y, cz + math.sin(a) * p) for p, y in tent], 0.13, 4, caps=False)
    k.turned(trim, [(1.2, 42.0), (1.2, 42.9), (1.4, 43.1)], 10, c, angle=30)
    k.turned(gold, [(1.0, 43.0), (1.75, 43.9), (2.05, 45.0), (1.7, 46.1), (0.9, 47.1), (0.3, 48.0), (0.12, 48.9)], 18, c, angle=60)
    k.box(gold, (0.16, 3.8, 0.16), (cx, 48.6, cz))
    k.box(gold, (0.16, 0.16, 1.9), (cx, 51.0, cz))
    k.box(gold, (0.16, 0.16, 1.0), (cx, 51.7, cz))
    # --- the bell tower to the south, and the porch that joins it to the church
    tx, tz = 2.5, -18.6
    for y0, y1, h in ((-3, 6.2, 3.1), (6.2, 13.0, 2.7), (13.0, 20.2, 2.5)):
        for nm, G, _ in onto(tx - h, tx + h, tz - h, tz + h):
            if y0 < 0:
                wall(k, brick, G, -h, h, y0, y1, 0, 3)
                k.arch(brick, off(G, 0.5), -h, h, -1, y1 - 0.6, 0, 1.2, 3.0, -1, 0.5, 9, (0.35, 0.2), door)
            elif y0 < 10:
                wall(k, brick, G, -h, h, y0, y1, 0, 3)
                lit(G, 0, 7.6, 11.2, 0.6)
            else:
                k.arch(brick, G, -h, h, y0, y1, 0, 0.85, 17.4, 14.0, 0.7, 8, (0.3, 0.2), None, rear=True)
            for e in (-1, 1):
                pil(k, trim, G, e * (h - 0.35), max(0.4, y0 + 0.4), y1 - 0.6, 0.62, 0.3)
            teeth(G, -h, h, y1 - 0.6, step=0.7)
            if y0 > 10:
                k.poly(copper, G(-1.7, y1 + 0.2, 0.6), G(1.7, y1 + 0.2, 0.6), G(0, y1 + 1.7, 0.6))
                k.poly(copper, G(-1.7, y1 + 0.2, 0.6), G(0, y1 + 1.7, 0.6), G(0, y1 + 1.7, -1.5))
                k.poly(copper, G(1.7, y1 + 0.2, 0.6), G(0, y1 + 1.7, 0.6), G(0, y1 + 1.7, -1.5))
    k.turned(copper, [(4.5, 20.3), (3.0, 21.9), (1.7, 24.4), (0.8, 26.6), (0.6, 27.2)], 4, (tx, 0, tz), turn=math.pi / 4, angle=20)
    k.turned(gold, [(0.5, 27.0), (0.95, 27.6), (1.05, 28.2), (0.7, 28.9), (0.2, 29.6), (0.06, 30.2)], 12, (tx, 0, tz), angle=60)
    k.box(gold, (0.1, 2.1, 0.1), (tx, 30.0, tz))
    k.box(gold, (0.1, 0.1, 1.05), (tx, 31.3, tz))
    cube(k, brick, tx - 2.6, tx + 2.6, tz + 2.4, cz - L + 0.6, -3, 5.0, 3, False)
    slated(k, copper, tx - 3.1, tx + 3.1, tz + 2.4, cz - L + 0.6, 5.0, 7.4, 0, "z")
    for e in (-1, 1):
        G = facing(tx + e * 2.6, (tz + 2.4 + cz - L + 0.6) / 2, e, 0)
        for s in (-2.2, 2.2):
            lit(G, s, 1.6, 4.0, 0.5, 0.2)
    # --- the wall round its terrace, on the bare rock, a white iron fence on it
    ring = [(33, -13), (33, 20), (28, 27.5), (-24, 29), (-25, -14)]
    for (a, b), (c_, d) in zip(ring, ring[1:]):
        long = math.hypot(c_ - a, d - b)
        G = facing((a + c_) / 2, (b + d) / 2, (d - b) / long, -(c_ - a) / long)
        wall(k, rock, G, -long / 2, long / 2, -11, 0.5, 0, 2.5)
        k.box(rock, (long, 0.3, 0.8), (0, 0.4, -0.2), G)
        for q in (1.5, 0.95):
            k.box(fence, (long, 0.07, 0.07), (0, q, -0.2), G)
        for s in spread(-long / 2, long / 2, 0.75):
            k.box(fence, (0.06, 0.95, 0.06), (s, 0.7, -0.2), G)
        for s in spread(-long / 2, long / 2, 6):
            k.box(fence, (0.22, 1.3, 0.22), (s, 0.7, -0.2), G)
    return k.node("uspenski-cathedral", 5.0, 0.42, 12)


# ------------------------------------------------------------------------ Oslo: the Opera House
def oslo_opera():
    # x looks out over the fjord, z back towards the station. White marble that comes up out of the water, over the roof on both sides of a hall of glass.
    k = Kit()
    rnd = random.Random(2008)
    marble, joint = mat("oo_marble", 0xE8E5DC, 0.72), mat("oo_joint", 0xBDB9AF, 0.85)
    white, metal = mat("oo_white", 0xF0EFEB, 0.7), mat("oo_metal", 0xC9CDD0, 0.45, 0.45)
    seam, glass = mat("oo_seam", 0xA5ABB0, 0.5, 0.45), mat("oo_glass", 0x3F6272, 0.12, 0.55)
    bar, wood, dark = mat("oo_bar", 0xD9DEE0, 0.6, 0.2), mat("oo_wood", 0xA8713F, 0.8), mat("oo_dark", 0x27333B, 0.25, 0.35)

    def line(pts, n):
        """So many spots along a line of ( x, z, y )s, evenly by leg."""
        out = []
        for a, b in zip(pts, pts[1:]):
            out += [tuple(mix(p, q, i / n) for p, q in zip(a, b)) for i in range(n)]
        return out + [pts[-1]]

    def slab(outer, inner, n, across, m=marble):
        a, b = line(outer, n), line(inner, n)
        rows = [[(mix(p[0], q[0], j / across), mix(p[2], q[2], j / across), mix(p[1], q[1], j / across)) for p, q in zip(a, b)] for j in range(across + 1)]
        k.grid(m, rows, angle=20)
        # the joints between its slabs, laid askew as the artists drew them
        for j in range(1, across * 2):
            t = j / across / 2
            for i in range(len(a) - 1):
                if rnd.random() < 0.8:
                    p = [mix(a[i][c], b[i][c], t) for c in range(3)]
                    q = [mix(a[i + 1][c], b[i + 1][c], t + rnd.uniform(-0.03, 0.03)) for c in range(3)]
                    l = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
                    u, v = -(q[1] - p[1]) / l * 0.09, (q[0] - p[0]) / l * 0.09
                    k.poly(joint, (p[0] - u, p[2] + 0.04, p[1] - v), (q[0] - u, q[2] + 0.04, q[1] - v), (q[0] + u, q[2] + 0.04, q[1] + v), (p[0] + u, p[2] + 0.04, p[1] + v))
        for i in range(1, len(a) - 1):
            p, q = a[i], b[i]
            l = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
            u, v = -(q[1] - p[1]) / l * 0.09, (q[0] - p[0]) / l * 0.09
            k.poly(joint, (p[0] - u, p[2] + 0.04, p[1] - v), (q[0] - u, q[2] + 0.04, q[1] - v), (q[0] + u, q[2] + 0.04, q[1] + v), (p[0] + u, p[2] + 0.04, p[1] + v))

    # the shore: from the walk by the street down into the fjord
    slab([(-62, 0, 2.4), (-62, 60, 2.4), (-62, 113, 1.6), (40, 110, -1.6), (50, 40, -1.6), (62, -37, 0.8)], [(-59, 0, 3.4), (-30, 41, 3.0), (2, 86, 2.6), (32, 84, 2.2), (42, 20, 2.4), (50, -39, 3.0)], 5, 5)
    k.grid(marble, [[(x, y, z) for x, z in ((-62, 0), (-62, 113), (40, 110), (50, 40), (62, -37))] for y in (-7, 0.0)], angle=20)
    k.poly(marble, (62, -7, -37), (62, 1.0, -37), (50, 3.0, -39), (50, -7, -39))
    # the two great ramps, out of the shore to the roof
    O = [(-59, 0, 20), (2, 86, 3.4), (32, 84, 3.2), (50, -39, 17.2), (53, -63, 20)]
    I = [(-30, -20, 20), (-4, 43, 9.8), (26, 42, 9.4), (38.4, -39, 18), (41, -57, 20)]
    slab(O, I, 7, 4)
    # its thick white edge, the walls below it, a strip of windows in them
    for a, b, lit in ((O[0], O[1], 1), (O[2], O[3], 1), (O[3], O[4], 1), (O[1], O[2], 0)):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
        if nx * a[0] + nz * (a[1] - 20) < 0:
            nx, nz = -nx, -nz
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
        p = F(1, 0, 0)
        e = 1 if (p[0] - F(0, 0, 0)[0]) * (b[0] - a[0]) + (p[2] - F(0, 0, 0)[2]) * (b[1] - a[1]) > 0 else -1
        n = max(2, round(long / 5))
        up = lambda i: mix(a[2], b[2], i / n)       # noqa: E731
        S = lambda i: e * mix(-long / 2, long / 2, i / n)      # noqa: E731
        for r0, r1, d, m in ((lambda h: 1.0, lambda h: h - 1.3, 0, white), (lambda h: h - 1.3, lambda h: h + 1.0, 0.7, marble)):
            rows = []
            for t in (0, 0.33, 0.66, 1):
                rows.append([F(S(i), mix(r0(up(i)), max(r0(up(i)), r1(up(i))), t), d) for i in range(n + 1)])
            k.grid(m, rows if e > 0 else [r[::-1] for r in rows], angle=20)
        for y, d0, d1 in ((1.0, 0.7, -0.4),):
            row = [[F(S(i), up(i) + y, d) for i in range(n + 1)] for d in (d0, d1)]
            k.grid(marble, row if e > 0 else [r[::-1] for r in row], angle=20)
            row = [[F(S(i), up(i) + q, d1) for i in range(n + 1)] for q in (y, 0)]
            k.grid(marble, row if e > 0 else [r[::-1] for r in row], angle=20)
        if lit:
            for i in range(n):
                h0, h1 = up(i) - 2.0, up(i + 1) - 2.0
                base = 3.6
                if min(h0, h1) > base + 0.8:
                    k.poly(dark, F(S(i), base, 0.1), F(S(i + 1), base, 0.1), F(S(i + 1), h1, 0.1), F(S(i), h0, 0.1))
                    k.box(white, (0.4, h0 - base, 0.3), (S(i), base, 0.1), F)
                    for y in (7.4, 11.4, 15.4):
                        if y < min(h0, h1):
                            k.box(white, (abs(S(1) - S(0)), 0.9, 0.24), ((S(i) + S(i + 1)) / 2, y, 0.1), F)
    # --- the hall of glass: walls leaning out a little, a white lid
    hall = [(-4, 43), (26, 42), (41, -57), (-30, -20)]
    top, lean = 23.0, 1.6
    low = [9.6, 9.2, 19.8, 19.8]
    for i in range(4):
        a, b = hall[i], hall[(i + 1) % 4]
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
        if nx * (a[0] - 5) + nz * a[1] < 0:
            nx, nz = -nx, -nz
        if i == 2:
            continue
        n = round(long / 2.6)
        P = lambda t, y, d=0.0: (mix(a[0], b[0], t) + nx * (lean * (y - 9) / 14 + d), y, mix(a[1], b[1], t) + nz * (lean * (y - 9) / 14 + d))      # noqa: E731
        base = lambda t: mix(low[i], low[(i + 1) % 4], t) - 0.4     # noqa: E731
        rows = [[P(j / n, mix(base(j / n), top, r / 3)) for j in range(n + 1)] for r in range(4)]
        q0, q1, q2 = rows[0][0], rows[0][1], rows[1][0]
        cr = (q1[1] - q0[1]) * (q2[2] - q0[2]) - (q1[2] - q0[2]) * (q2[1] - q0[1]), (q1[0] - q0[0]) * (q2[1] - q0[1]) - (q1[1] - q0[1]) * (q2[0] - q0[0])
        if cr[0] * nx + cr[1] * nz < 0:
            rows = [r[::-1] for r in rows]
        k.grid(glass, rows, angle=20)
        for j in range(n + 1):
            t = j / n
            k.pipe(bar, [P(t, base(t), 0.06), P(t, top, 0.06)], 0.07, 4, caps=False)
        for y in (12.4, 15.9, 19.4):
            t1 = 1 if y > base(1) else (y - base(0)) / max(0.01, base(1) - base(0))
            if base(0) < y:
                k.pipe(bar, [P(0, y, 0.06), P(t1, y, 0.06)], 0.06, 4, caps=False)
        # the leaning white columns inside, seen through it
        for j in range(3 if i == 0 else 7):
            t = (j + 0.5) / (3 if i == 0 else 7)
            if base(t) < 17:
                k.pipe(white, [P(t - 1.6 / long, base(t), 0.03), P(t + 2.2 / long, top, 0.03)], 0.42, 5, caps=False)
    lid = [(x * 1.0 + (1.9 if x > 0 else -1.9), z + (2.2 if z > 0 else -1.0)) for x, z in hall]
    k.grid(white, [[(x, y, z) for x, z in lid] for y in (top - 0.1, top + 1.4)], True, 20)
    k.grid(white, [[(x, top + 1.4, z) for x, z in lid[:2]], [(x, top + 1.4, z) for x, z in lid[2:][::-1]]], angle=20)
    k.poly(joint, *[(x, top - 0.1, z) for x, z in lid])
    # --- the high terrace, and the workshops behind with their metal walls and long windows
    k.poly(marble, (-59, 20, 0), (-30, 20, -20), (41, 20, -57), (53, 20, -63), (56, 20, -87), (-57, 20, -57))
    works = [(-60, -56), (-53, -111), (60, -113.5), (53, -62)]
    for G, h in edges(works):
        p = G(0, 0, 0)
        if p[2] > -60 - abs(p[0]) * 0.02 and abs(p[0]) < 30:
            continue
        wall(k, metal, G, -h, h, -4, 19.0, 0, 4)
        for y in (2.0, 6.2, 10.4, 14.6):
            n = round(2 * h / 7)
            for j in range(n):
                s = mix(-h + 1.5, h - 1.5, (j + 0.5) / n)
                w = (h - 1.5) / n * rnd.choice((0.55, 0.7, 0.86))
                k.poly(dark, G(s - w, y, 0.06), G(s + w, y, 0.06), G(s + w, y + 2.0, 0.06), G(s - w, y + 2.0, 0.06))
                k.box(white, (2 * w + 0.3, 0.2, 0.4), (s, y + 2.0, 0.1), G)
        for y in (0.8, 5.0, 9.2, 13.4, 17.6):
            ledge(k, seam, G, -h, h, y, 0.12, 0, 0.1)
    k.poly(white, *[(x, 19.0, z) for x, z in works])
    for x, z, w, d, h in ((-30, -90, 12, 9, 2.6), (20, -98, 18, 7, 2.2), (44, -96, 9, 10, 3)):
        k.box(metal, (w, h, d), (x, 19.0, z))
    # the stage's tower, clad in pressed aluminium, and the small stage's
    for ring, y0, y1 in (([(-7, -4), (-4, -28.5), (28, -24.5), (25, 0.5)], 20, 36.5), ([(-42, -31), (-39, -53), (-16, -50), (-19, -28)], 19, 26)):
        for G, h in edges(ring):
            wall(k, metal, G, -h, h, y0, y1, 0, 3.2)
            for y in [y0 + 1.6 * j for j in range(1, int((y1 - y0) / 1.6) + 1)]:
                ledge(k, seam, G, -h, h, y, 0.1, 0, 0.12)
            for s in spread(-h, h, 3.4):
                upright(k, seam, G, s, y0, y1, 0.09, 0, 0.09)
            ledge(k, white, G, -h - 0.2, h + 0.2, y1, 0.5, -0.3, 0.2)
        k.poly(white, *[(x, y1 + 0.3, z) for x, z in ring])
    return k.node("oslo-opera", 7.0, 0.5, 12)


# ------------------------------------------------------------------------ the Royal Palace
def norway(k, at, w, h):
    """The Norwegian flag, out along +z and rippling."""
    red, blue, white = mat("nf_red", 0xBA1F33, 0.8), mat("nf_blue", 0x1B2C5C, 0.8), mat("nf_white", 0xF3F3F0, 0.8)

    def P(u, v, d=0.0):
        return (at[0] + math.sin(u * 7) * w * 0.05 * u + d, at[1] - h * (1 - v) - u * w * 0.04, at[2] + u * w)

    for m, u0, u1, v0, v1, d in ((red, 0, 1, 0, 1, 0.0), (white, 0, 1, 0.375, 0.625, 0.03), (white, 0.273, 0.455, 0, 1, 0.03), (blue, 0, 1, 0.4375, 0.5625, 0.05), (blue, 0.318, 0.409, 0, 1, 0.05)):
        for q in (-d - 0.005, d + 0.005):
            rows = [[P(mix(u0, u1, i / 6), v, q) for i in range(7)] for v in (v0, v1)]
            k.grid(m, rows if q > 0 else rows[::-1], angle=60)


def oslo_palace():
    # Its front ( +x ) looks down Karl Johans gate. Pale yellow over a grey ground floor, a porch of six columns on five arches.
    k = Kit()
    wall_, pale = mat("op_yellow", 0xEBD59A, 0.9), mat("op_pale", 0xDCD6C2, 0.9)
    trim, dark = mat("op_trim", 0xF1ECDC, 0.86), mat("op_dark", 0x2C343C, 0.32, 0.22)
    roof, pole = mat("op_roof", 0x4E565A, 0.7, 0.15), mat("op_pole", 0xEDEAE0, 0.7)
    stone, bronze = mat("op_stone", 0xA88978, 0.88), mat("op_bronze", 0x4F7C6A, 0.6, 0.25)
    box = mat("op_box", 0x2F3B34, 0.7)

    def floors(G, h, gap=4.4, skip=None):
        wall(k, pale, G, -h, h, -2, 7.2, 0.12, 3.6)
        wall(k, wall_, G, -h, h, 7.2, 21.6, 0, 3.6)
        k.box(stone, (2 * h, 1.8, 0.4), (0, -0.9, 0.25), G)
        for y, t, d, m in ((6.9, 0.45, 0.45, trim), (13.6, 0.25, 0.2, trim), (18.8, 0.3, 0.2, trim), (21.0, 0.5, 0.4, trim), (21.5, 0.55, 1.1, trim)):
            ledge(k, m, G, -h - d, h + d, y, t, 0, d)
        for i in range(5):
            ledge(k, trim, G, -h, h, 1.7 + i * 1.05, 0.05, 0.1, 0.17)
        for s in spread(-h, h, gap):
            if skip and abs(s) < skip:
                continue
            hoop(k, trim, dark, off(G, 0.12), s, 2.0, 5.2, 0.72, 0.18, 6)
            pane(k, trim, dark, G, s, 9.0, 0.82, 3.0, 0.24)
            k.box(trim, (2.5, 0.28, 0.6), (s, 12.5, 0.25), G)
            pane(k, trim, dark, G, s, 14.9, 0.78, 2.3, 0.22)
            k.poly(dark, G(s - 0.5, 19.4, 0.05), G(s + 0.5, 19.4, 0.05), G(s + 0.5, 20.2, 0.05), G(s - 0.5, 20.2, 0.05))

    for nm, G, h in onto(4, 30, -50, 50):
        floors(G, h, 4.55, 12.5 if G(0, 0, 1)[0] > 30.5 else None)
    for e in (-1, 1):
        z0, z1 = sorted((e * 36, e * 50))
        for nm, G, h in onto(-36, 4, z0, z1):
            if G(0, 0, 0)[0] < 3:
                floors(G, h, 4.4)
        slated(k, roof, -36.6, 6, z0 - 0.6, z1 + 0.6, 22.0, 24.6, 4)
    slated(k, roof, 3.4, 30.6, -50.6, 50.6, 22.0, 25.6, 8, "z")
    F0 = facing(30, 0, 1, 0)
    for s in spread(-49.5, 49.5, 3.3):
        k.box(roof, (0.1, 0.9, 0.1), (s, 22.0, 0.6), F0)
    k.box(roof, (99, 0.08, 0.08), (0, 22.9, 0.6), F0)
    # --- the porch: five arches, a terrace, six Ionic columns two storeys tall, a pediment
    F = facing(37.2, 0, 1, 0)
    for i in range(5):
        s = -9.6 + 4.8 * i
        k.arch(pale, F, s - 2.4, s + 2.4, -1, 7.6, s, 1.72, 4.0, -1, 1.2, 10, (0.36, 0.2), None, rear=True)
    for e in (-1, 1):
        k.box(pale, (1.4, 8.6, 1.5), (e * 12.6, -1, -0.55), F)
        S = facing(33.8, e * 13.2, 0, e)
        k.arch(pale, S, -3.6, 3.6, -1, 7.6, 0, 1.6, 4.0, -1, 1.2, 9, (0.36, 0.2), None, rear=True)
        # sentry boxes, lamps
        k.box(box, (1.1, 2.5, 1.1), (e * 10.4, 0, 2.4), F)
        k.poly(dark, F(e * 10.4 - 0.36, 0.1, 2.97), F(e * 10.4 + 0.36, 0.1, 2.97), F(e * 10.4 + 0.36, 2.1, 2.97), F(e * 10.4 - 0.36, 2.1, 2.97))
        k.turned(box, [(0.9, 2.5), (0.1, 3.3)], 4, F(e * 10.4, 0, 2.4), turn=math.pi / 4)
        k.pipe(box, [F(e * 4.8, 0, 2.2), F(e * 4.8, 3.8, 2.2)], 0.09, 6)
        for q in (-0.5, 0, 0.5):
            k.ball(trim, 0.22, F(e * 4.8 + q, 4.0 + (0.35 if q == 0 else 0), 2.2), segs=6, rings=5)
    wall(k, pale, facing(30.2, 0, 1, 0), -13, 13, -1, 7.4, 0, 3.6)
    for i in range(5):
        s = -9.6 + 4.8 * i
        if i == 2:
            k.box(box, (2.6, 4.6, 0.2), (0, 0, 0.35), F0)
        else:
            hoop(k, trim, dark, off(F0, 0.3), s, 1.6, 5.2, 0.9, 0.2, 6)
    k.box(trim, (27.4, 0.7, 8.4), (0, 7.4, -3.4), F)
    rail(k, box, F, -11.6, 11.6, 8.1, 1.0, 0.2, 0.7)
    for i in range(6):
        s = -11.6 + 4.64 * i
        k.box(trim, (1.6, 0.9, 1.6), (s, 8.1, -0.8), F)
        ionic(k, trim, F, s, -0.8, 9.0, 19.0, 0.6, 12)
        if i < 5:
            q = s + 2.32
            for y, t in ((9.0, 3.0), (14.9, 2.3)):
                pane(k, trim, dark, off(F0, 0.02), q, y, 0.85, t, 0.24)
    for e in (-1, 1):
        S = facing(33.8, e * 12.4, 0, e)
        ionic(k, trim, S, 0.6, -0.8, 9.0, 19.0, 0.6, 12)
    for y, t, d in ((19.0, 0.9, 0.0), (19.9, 0.9, -0.12), (20.8, 0.35, 0.3), (21.1, 0.5, 0.9)):
        k.box(trim, (25.4 + 2 * d, t, 8.0 + 2 * d), (0, y, -3.6), F)
    for s in spread(-12.8, 12.8, 0.8):
        k.box(trim, (0.3, 0.26, 0.4), (s, 20.85, 0.6), F)
    k.poly(wall_, F(-12.4, 21.6, 0.2), F(12.4, 21.6, 0.2), F(0, 26.4, 0.2))
    for e in (-1, 1):
        k.grid(trim, [[F(e * 13.7, 21.5, d), F(0, 26.9, d)] if e < 0 else [F(0, 26.9, d), F(e * 13.7, 21.5, d)] for d in (0.2, 1.1)][::-1], angle=20)
        k.add(trim, [F(e * 13.7, 21.5, 1.1), F(0, 26.9, 1.1), F(0, 26.1, 1.1), F(e * 11.8, 21.6, 1.1)], [(0, 1, 2, 3) if e > 0 else (3, 2, 1, 0)], 20)
        k.poly(roof, F(e * 13.8, 21.6, 1.1), F(0, 27.0, 1.1), F(0, 27.0, -13), F(e * 13.8, 21.6, -13))
        k.ball(trim, 0.6, F(e * 13.4, 22.4, 0.7), (1, 1.3, 1), 8, 6)
    k.turned(trim, [(0.7, 26.8), (0.5, 27.4), (0.9, 28.0), (0.2, 28.8)], 8, F(0, 0, 0.6))
    k.pipe(pole, [F(0, 27, -1.4), F(0, 38.0, -1.4)], 0.1, 6)
    norway(k, F(0, 37.8, -1.4), 4.4, 3.2)
    # --- King Karl Johan on his horse, out on the gravel
    x = 78.0
    k.box(stone, (8.4, 0.5, 5.6), (x, -0.2, 0))
    k.box(stone, (6.4, 1.0, 3.8), (x, 0.3, 0))
    k.box(stone, (5.2, 3.6, 2.8), (x, 1.3, 0))
    k.box(stone, (5.9, 0.5, 3.4), (x, 4.9, 0))
    horse(k, bronze, (x, 5.4, 0), 5.2, 0, True, 0.0, 520)
    return k.node("oslo-palace", 6.0, 0.42, 12)


# ------------------------------------------------------------------------ the City Hall
def oslo_city_hall():
    # x looks over the harbour; two great square towers of handmade brick behind the hall where the Peace Prize is given.
    k = Kit()
    rnd = random.Random(1950)
    brick, brick2 = mat("ch_brick", 0x9A5A47, 0.94), mat("ch_brick2", 0x86493A, 0.95)
    granite, trim = mat("ch_granite", 0xB5AEA6, 0.92), mat("ch_trim", 0xD3CBBE, 0.88)
    dark, roof = mat("ch_dark", 0x27313A, 0.3, 0.25), mat("ch_roof", 0x5D7F72, 0.75, 0.1)
    gold, white, bronze = mat("ch_gold", 0xDDB04A, 0.35, 0.5), mat("ch_white", 0xEFECE4, 0.75), mat("ch_bronze", 0x3C4A41, 0.55, 0.3)
    # --- the hall
    for nm, G, h in onto(-9, 42, -31, 31):
        front = G(0, 0, 1)[0] > 42.5
        if G(0, 0, 0)[0] < -8:
            wall(k, brick, G, -h, h, -2, 27, 0, 4)
            continue
        wall(k, granite, G, -h, h, -2, 7.6, 0.4, 3.8)
        wall(k, brick, G, -h, h, 7.6, 27, 0, 3.9)
        ledge(k, trim, G, -h - 0.5, h + 0.5, 7.4, 0.5, 0, 0.7)
        ledge(k, brick2, G, -h - 0.2, h + 0.2, 21.0, 0.4, 0, 0.3)
        ledge(k, trim, G, -h - 0.3, h + 0.3, 26.6, 0.7, 0, 0.5)
        for s in spread(-h, h, 4.4):
            pane(k, trim, dark, off(G, 0.4), s, 1.4, 0.9, 2.2, 0.22)
            pane(k, trim, dark, off(G, 0.4), s, 4.6, 0.9, 1.9, 0.22)
        if front:
            # seven tall windows of the great hall between brick piers, a loggia over them
            for i in range(7):
                s = -15.6 + 5.2 * i
                pane(k, trim, dark, G, s, 9.0, 1.45, 10.4, 0.3)
                for y in (11.6, 14.2, 16.8):
                    k.box(trim, (2.9, 0.14, 0.12), (s, y, 0.1), G)
                for q in (-0.5, 0.5):
                    k.box(trim, (0.12, 10.4, 0.12), (s + q, 9.0, 0.1), G)
            for i in range(8):
                upright(k, brick2, G, -18.2 + 5.2 * i, 7.9, 21.0, 1.1, 0, 0.5)
            for e in (-1, 1):
                for s in (21.4, 25.0, 28.6):
                    for y in (9.6, 13.2, 16.8):
                        pane(k, trim, dark, G, e * s, y, 0.8, 1.9, 0.2)
            # the ship's bell clock's face in the middle, a broad granite porch
            k.box(granite, (17, 8.8, 3.0), (0, -1, 1.6), G)
            for s in (-5.4, 0, 5.4):
                k.poly(dark, G(s - 1.5, 0.1, 3.13), G(s + 1.5, 0.1, 3.13), G(s + 1.5, 5.6, 3.13), G(s - 1.5, 5.6, 3.13))
                k.box(trim, (3.7, 0.4, 0.4), (s, 5.7, 3.1), G)
            for s in (-7.6, -2.7, 2.7, 7.6):
                statue(k, bronze, G(s, 7.9, 2.4), 2.7, 0, triangles=200)
        else:
            for s in spread(-h, h, 4.4):
                for y in (9.6, 13.2, 16.8):
                    pane(k, trim, dark, G, s, y, 0.85, 2.0, 0.2)
        for s in spread(-h + 0.5, h - 0.5, 2.6):
            k.poly(dark, G(s - 0.75, 22.2, 0.05), G(s + 0.75, 22.2, 0.05), G(s + 0.75, 25.6, 0.05), G(s - 0.75, 25.6, 0.05))
            upright(k, trim, G, s + 1.3, 21.8, 26.2, 0.6, 0, 0.35)
    k.poly(roof, (-9, 27.2, -31), (42, 27.2, -31), (42, 27.2, 31), (-9, 27.2, 31))
    slated(k, roof, -4, 34, -17.5, 17.5, 27.2, 31.0, 6)
    # --- the towers
    for e, top in ((-1, 63.0), (1, 66.0)):
        z0, z1 = sorted((e * 15.6, e * 32))
        for nm, G, h in onto(-41.6, -9.2, z0, z1):
            wall(k, brick, G, -h, h, -2, top, 0, 4.2)
            out = G(0, 0, 1)[0] - G(0, 0, 0)[0]
            wide = h > 10
            # rows of small square windows, a pattern of darker brick in courses between
            gap = 3.3
            for s in spread(-h + 1.4, h - 1.4, gap):
                for j in range(int((top - 12) / 3.55)):
                    y = 4.0 + j * 3.55
                    if y < 28 and out > 0.5:
                        continue
                    k.poly(dark, G(s - 0.66, y, 0.05), G(s + 0.66, y, 0.05), G(s + 0.66, y + 1.9, 0.05), G(s - 0.66, y + 1.9, 0.05))
                    k.box(trim, (1.7, 0.16, 0.24), (s, y - 0.16, 0.1), G)
            for s in spread(-h, h, 2 * h / (6 if wide else 3)):
                upright(k, brick2, G, s + h / (6 if wide else 3) * 0.98, 2, top - 7.4, 0.5, 0, 0.22)
            # the top storey: a band of pale stone, tall slots, a cornice
            ledge(k, trim, G, -h - 0.2, h + 0.2, top - 7.2, 0.6, 0, 0.4)
            for s in spread(-h + 1, h - 1, 2.2):
                k.poly(dark, G(s - 0.55, top - 5.8, 0.05), G(s + 0.55, top - 5.8, 0.05), G(s + 0.55, top - 2.0, 0.05), G(s - 0.55, top - 2.0, 0.05))
            ledge(k, trim, G, -h - 0.4, h + 0.4, top - 0.8, 1.0, 0, 0.6)
            if out < -0.5 or (e > 0 and wide and (G(0, 0, 1)[2] - G(0, 0, 0)[2]) > 0):
                clockface(k, white, gold, bronze, off(G, 0.3), top - 14, 3.9, 0.12)
        k.poly(roof, (-41.6, top + 0.1, z0), (-9.2, top + 0.1, z0), (-9.2, top + 0.1, z1), (-41.6, top + 0.1, z1))
        k.box(brick2, (18, 3.2, 8), (-25, top, (z0 + z1) / 2))
        k.box(roof, (18.6, 0.3, 8.6), (-25, top + 3.2, (z0 + z1) / 2))
    cube(k, brick, -21.4, -9, -15.6, 15.6, -2, 27, 4)
    G = facing(-21.4, 0, -1, 0)
    for s in spread(-14, 14, 4):
        for y in (9.6, 13.2, 16.8, 20.4):
            pane(k, trim, dark, G, s, y, 0.85, 2.0, 0.2)
    k.box(granite, (12, 9, 2.4), (0, -1, 1.2), G)
    for s in (-3.6, 0, 3.6):
        k.poly(dark, G(s - 1.2, 0.1, 2.43), G(s + 1.2, 0.1, 2.43), G(s + 1.2, 6, 2.43), G(s - 1.2, 6, 2.43))
    k.pipe(white, [(-25, 69, 23.8), (-25, 80, 23.8)], 0.12, 6)
    norway(k, (-25, 79.8, 23.8), 5.0, 3.6)
    return k.node("oslo-city-hall", 6.0, 0.45, 12)


BUILD = {"helsinki-cathedral": helsinki_cathedral, "uspenski-cathedral": uspenski, "oslo-opera": oslo_opera, "oslo-palace": oslo_palace, "oslo-city-hall": oslo_city_hall}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

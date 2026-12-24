"""Florence for City Drive, as europe.py: Palazzo Vecchio with its loggia and fountain, Santa Croce, Santa Maria Novella.
  python europe_florence.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, ogive, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop, off, rubble  # noqa: E402
from europe_naples import prism  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_verona import tails  # noqa: E402
from europe_windsor import teeth  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import glass, ledge, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402
from sculpt import steed  # noqa: E402


def bifora(k, F, s, y0, y1, half, white, pane_, dark, stone, d=0.05, blind=False):
    """Two round-headed lights under one round head, in white marble, rough stones fanned about it."""
    arched(k, white, F, s, y0 - 0.12, y1 + 0.14, half + 0.16, d + 0.04, 12)
    if not blind:
        for e in (-1, 1):
            arched(k, pane_, F, s + e * half * 0.51, y0, y1 - half * 0.62, half * 0.43, d + 0.07, 8)
            k.poly(dark, F(s + e * half * 0.51 - 0.04, y0, d + 0.09), F(s + e * half * 0.51 + 0.04, y0, d + 0.09), F(s + e * half * 0.51 + 0.04, y1 - half * 0.7, d + 0.09), F(s + e * half * 0.51 - 0.04, y1 - half * 0.7, d + 0.09))
        k.poly(dark, *[F(s + 0.17 * half * math.cos(a), y1 - half * 0.42 + 0.17 * half * math.sin(a), d + 0.08) for a in (i * TAU / 8 for i in range(8))])
        k.pipe(white, [F(s, y0, d + 0.12), F(s, y1 - half * 1.05, d + 0.12)], 0.09, 5)
    for i in range(9):
        a, b = math.pi * i / 9 + 0.03, math.pi * (i + 1) / 9 - 0.03
        p = lambda r, t: F(s + r * math.cos(t), y1 - half + r * math.sin(t), d + 0.1)  # noqa: E731
        k.poly(stone[i % 2], p(half + 0.2, a), p(half + (1.05 if i % 2 else 0.85), a), p(half + (1.05 if i % 2 else 0.85), b), p(half + 0.2, b))


def shield(k, F, s, y, w, d, kind, m):
    """A painted coat of arms, its point down."""
    k.poly(m[0], *[F(s + a * w, y + b * w, d) for a, b in ((-0.5, 0.62), (0.5, 0.62), (0.5, 0), (0.28, -0.42), (0, -0.66), (-0.28, -0.42), (-0.5, 0))][::-1])
    q = d + 0.03
    if kind == 0:
        k.poly(m[1], F(s - 0.09 * w, y - 0.6 * w, q), F(s + 0.09 * w, y - 0.6 * w, q), F(s + 0.09 * w, y + 0.62 * w, q), F(s - 0.09 * w, y + 0.62 * w, q))
        k.poly(m[1], F(s - 0.5 * w, y + 0.06 * w, q), F(s + 0.5 * w, y + 0.06 * w, q), F(s + 0.5 * w, y + 0.24 * w, q), F(s - 0.5 * w, y + 0.24 * w, q))
    elif kind == 1:
        k.poly(m[1], F(s, y - 0.66 * w, q), F(s + 0.28 * w, y - 0.42 * w, q), F(s + 0.5 * w, y, q), F(s + 0.5 * w, y + 0.62 * w, q), F(s, y + 0.62 * w, q))
    elif kind == 2:
        for a, b, r in ((0, 0.2, 0.2), (-0.22, 0.05, 0.13), (0.22, 0.05, 0.13), (0, -0.22, 0.13)):
            k.poly(m[1], *[F(s + (a + r * 0.7 * math.cos(t)) * w, y + (b + r * 1.4 * math.sin(t)) * w, q) for t in (i * TAU / 6 for i in range(6))])
    else:
        k.poly(m[2], *[F(s + a * w, y + b * w, q) for a, b in ((-0.36, 0.48), (0.36, 0.48), (0.36, 0.02), (0, -0.46), (-0.36, 0.02))][::-1])


def gallery(k, m, dark, F, half, foot, spring, top, out, n, arms=None, w=0.5):
    """A battlemented wall's jutting walk: brackets, the round arches they carry, arms painted under them. F: the wall under it."""
    step = 2 * half / n
    G = off(F, 0, 0, out)
    for i in range(n + 1):
        s = -half + step * i
        k.add(m, [F(s - w / 2, foot, 0), F(s + w / 2, foot, 0), F(s + w / 2, spring, out), F(s - w / 2, spring, out), F(s - w / 2, spring, 0), F(s + w / 2, spring, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
    for i in range(n):
        s = -half + step * i
        k.arch(m, G, s, s + step, spring, top, s + step / 2, step / 2 - w / 2, spring, None, out, 6)
        if arms:
            shield(k, F, s + step / 2, mix(foot, spring, 0.62), step * 0.52, 0.08, (0, 2, 1, 3)[i % 4], arms)


# ------------------------------------------------------------------------ Palazzo Vecchio, the Loggia dei Lanzi, the Neptune
def palazzo_vecchio():
    # x west-north-west over the square, z to the north. 4.4: the front's wall.
    k = Kit()
    rnd = random.Random(7)
    stone = mat("pv_stone", 0xAD8F63, 0.96)
    shades = [mat("pv_a", 0x9C7D53, 0.96), mat("pv_b", 0xBD9F70, 0.96), mat("pv_c", 0x8F7450, 0.96)]
    white, blue, dark = mat("pv_white", 0xE4DDCB, 0.9), glass(0x6F8FA0), mat("pv_dark", 0x29231C, 0.7)
    tile, iron, plain = mat("pv_tile", 0xA8623F, 0.93), mat("pv_iron", 0x2E2E2E, 0.6), mat("pv_plain", 0xC9AE80, 0.95)
    red, arms, azure, gold = mat("pv_red", 0xA8302A, 0.85), mat("pv_arms", 0xEDE6D6, 0.88), mat("pv_azure", 0x35528C, 0.85), mat("pv_gold", 0xC79A3E, 0.5, 0.5)
    marble, bronze, pietra = mat("pv_marble", 0xE8E3D8, 0.8), mat("pv_bronze", 0x3F4A3E, 0.6, 0.3), mat("pv_pietra", 0xB7AA8E, 0.94)
    green = mat("pv_green", 0x2F7A4A, 0.85)
    X0, X1, Z0, Z1 = -29.0, 4.4, -21.8, 23.3
    fan = (shades[0], shades[1])

    # The old block: rough stone, a course under each row of windows.
    cube(k, stone, X0, X1, Z0, Z1, -2, 36.6, 3.4, False)
    for name, F, half in onto(X0, X1, Z0, Z1):
        if name == "W":
            continue
        rubble(k, shades, F, -half + 0.05, half - 0.05, 0.4, 31.4, rnd, 0.3 if name == "E" else 0.22, 0.05, 0.72)
        for y in (13.4, 25.3):
            ledge(k, pietra, F, -half - 0.12, half + 0.12, y, 0.34, 0, 0.24)
        n = round(2 * half / 2.25)
        gallery(k, stone, dark, F, half + 0.15, 31.9, 34.7, 37.1, 1.7, n, (arms, red, azure))
    for x in (X0, X1):
        for z in (Z0, Z1):
            C, a, b = facing(x, z, 1, 0), (1 if x > 0 else -1), (1 if z > 0 else -1)
            k.box(stone, (1.75, 2.4, 1.75), (b * 0.85, 34.7, a * 0.85), C)
            k.add(stone, [(x, 31.9, z), (x + a * 1.7, 34.7, z), (x + a * 1.7, 34.7, z + b * 1.7), (x, 34.7, z + b * 1.7)], [(0, 1, 2), (0, 2, 3)], 20)
    F = facing(X1, 0, 1, 0)
    zs = lambda f: 23.3 - 45.1 * f  # noqa: E731  ( left to right along a photograph of the front )
    for f in (0.10, 0.236, 0.367, 0.835, 0.942):
        bifora(k, F, zs(f), 13.9, 19.6, 1.55, white, blue, dark, fan)
        bifora(k, F, zs(f), 25.8, 30.2, 1.25, white, blue, dark, fan)
    bifora(k, F, zs(0.642), 13.9, 19.0, 1.05, white, blue, dark, fan, 0.05, True)
    bifora(k, F, zs(0.632), 25.8, 29.6, 0.9, white, blue, dark, fan, 0.05, True)
    for y0, y1, h in ((13.9, 18.0, 0.72), (25.8, 29.6, 0.75)):
        arched(k, white, F, zs(0.484), y0, y1 + 0.16, h + 0.16, 0.05)
        arched(k, blue, F, zs(0.484), y0, y1, h, 0.08)
    for f in (0.10, 0.236, 0.361):
        k.poly(dark, *[F(zs(f) + a, y, 0.08) for a, y in ((-0.5, 21.6), (0.5, 21.6), (0.5, 22.7), (-0.5, 22.7))])
    k.poly(blue, *[F(zs(0.484) + a, y, 0.08) for a, y in ((-0.5, 21.6), (0.5, 21.6), (0.5, 22.8), (-0.5, 22.8))])
    arched(k, white, F, zs(0.642), 20.8, 22.9, 0.6, 0.06)
    for f in (0.83, 0.942):
        arched(k, pietra, F, zs(f), 20.3, 23.1, 1.15, 0.05)
        arched(k, blue, F, zs(f), 20.4, 22.9, 1.0, 0.08)
    for f in (0.46, 0.51):
        k.poly(dark, *[F(zs(f) + a, y, 0.08) for a, y in ((-0.45, 30.6), (0.45, 30.6), (0.45, 31.5), (-0.45, 31.5))])
    # (The other two sides, plainer.)
    for name, G, half in onto(X0, X1, Z0, Z1):
        if name in "SN":
            for s in spread(-half, half, 6.6):
                bifora(k, G, s, 13.9, 19.0, 1.35, white, blue, dark, fan)
                bifora(k, G, s, 25.8, 30.0, 1.2, white, blue, dark, fan)
                k.poly(dark, *[G(s + a, y, 0.08) for a, y in ((-0.5, 21.6), (0.5, 21.6), (0.5, 22.7), (-0.5, 22.7))])
                k.poly(dark, *[G(s + a, y, 0.08) for a, y in ((-0.6, 5.0), (0.6, 5.0), (0.6, 7.2), (-0.6, 7.2))])

    # The gallery's wall, its row of openings, its battlements, its roof.
    O = 1.7
    for name, G, half in onto(X0 - O, X1 + O, Z0 - O, Z1 + O):
        wall(k, stone, G, -half, half, 37.1, 41.4, 0, 3.4)
        rubble(k, shades, G, -half + 0.05, half - 0.05, 37.2, 41.2, rnd, 0.2, 0.05, 0.66)
        ledge(k, pietra, G, -half - 0.1, half + 0.1, 37.0, 0.24, 0, 0.18)
        ledge(k, pietra, G, -half - 0.1, half + 0.1, 41.2, 0.24, 0, 0.16)
        n = 13 if name in "EW" else 10
        for i in range(n):
            arched(k, dark, G, mix(-half, half, (i + 0.5) / n), 38.3, 40.1, 0.62, 0.07, 7)
        teeth(k, stone, G, half, 41.4, 0, 2.05, 1.15, 1.75, 0.7)
    k.poly(tile, *[(x, 41.0, z) for x, z in ((X0 - O, Z0 - O), (X1 + O, Z0 - O), (X1 + O, Z1 + O), (X0 - O, Z1 + O))])
    k.poly(plain, *[(x, 35.0, z) for x, z in ((X0 - O, Z0 - O), (X1 + O, Z0 - O), (X1 + O, Z1 + O), (X0 - O, Z1 + O))])

    # The tower: up from the front's own plane, its clock, its jutting gallery, the belfry on four fat columns.
    T, h = -3.2, 4.1
    tx = X1 + O - h
    box = lambda e: onto(tx - h - e, tx + h + e, T - h - e, T + h + e)  # noqa: E731
    cube(k, stone, tx - h, tx + h, T - h, T + h, 40, 68, 3.4, False)
    for name, G, half in box(0):
        rubble(k, shades, G, -half + 0.05, half - 0.05, 41.8 if name != "E" else 43.4, 63.0, rnd, 0.26, 0.05, 0.72)
        gallery(k, stone, dark, G, half + 0.1, 63.2, 67.4, 69.6, 1.5, 5, None, 0.42)
        for y in (54.0, 60.0):
            arched(k, dark, G, 0.6, y, y + 1.5, 0.4, 0.07, 6)
    for a in (-1, 1):
        for b in (-1, 1):
            C = facing(tx + a * h, T + b * h, 1, 0)
            k.box(stone, (1.55, 2.2, 1.55), (b * 0.75, 67.4, a * 0.75), C)
            k.add(stone, [C(0, 63.2, 0), C(0, 67.4, a * 1.5), C(b * 1.5, 67.4, a * 1.5), C(b * 1.5, 67.4, 0)], [(0, 1, 2), (0, 2, 3)], 20)
    clockface(k, arms, pietra, iron, facing(tx + h, T, 1, 0), 46.2, 2.2, 0.1)
    for name, G, half in box(1.5):
        wall(k, stone, G, -half, half, 69.6, 74.2, 0, 3)
        rubble(k, shades, G, -half + 0.05, half - 0.05, 69.8, 74, rnd, 0.22, 0.05, 0.66)
        ledge(k, pietra, G, -half - 0.1, half + 0.1, 69.6, 0.22, 0, 0.16)
        for s in (-2.9, 0, 2.9):
            for e in (-0.42, 0.42):
                arched(k, dark, G, s + e, 71.0, 72.9, 0.33, 0.07, 6)
        teeth(k, stone, G, half, 74.2, 0, 1.5, 0.95, 1.7, 0.6)
    k.poly(stone, *[(tx + a * 5.6, 74.0, T + b * 5.6) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    b = 2.7
    for ex in (-1, 1):
        for ez in (-1, 1):
            k.turned(stone, [(0.95, 74), (0.95, 74.6), (0.78, 74.8), (0.74, 80.2), (1.0, 80.7), (1.05, 81.3)], 12, (tx + ex * b, 0, T + ez * b), angle=30)
    for name, G, half in onto(tx - b - 0.6, tx + b + 0.6, T - b - 0.6, T + b + 0.6):
        k.arch(stone, G, -half, half, 81.3, 85.0, 0, b - 0.5, 81.3, None, 1.2, 10)
        corbels(k, stone, G, half, 85.0, 0.75, 1.1, 1.0, 0.34)
    for name, G, half in onto(tx - b - 1.35, tx + b + 1.35, T - b - 1.35, T + b + 1.35):
        wall(k, stone, G, -half, half, 85.0, 86.4, 0, 3)
        tails(k, stone, G, half, 86.4, 0, 1.15, 0.75, 1.5, 0.45)
    k.poly(stone, *[(tx + a * 4, 85.0, T + c * 4) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.poly(stone, *[(tx + a * 4, 86.2, T + c * 4) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(tile, [(2.4, 86.2), (0.25, 89.6)], 4, (tx, 0, T), a0=math.pi / 4, a1=TAU + math.pi / 4, angle=20)
    k.pipe(iron, [(tx, 89.4, T), (tx, 93.6, T)], 0.09, 5)
    k.ball(gold, 0.5, (tx, 90.2, T), segs=10, rings=7)
    k.box(gold, (0.95, 0.5, 0.14), (0, 92.2, 0), facing(tx, T, 1, 0))
    k.ball(gold, 0.27, (tx, 92.8, T + 0.5), segs=6, rings=5)

    # The doors, the lions over them on a blue field, the balcony and its three flags, the small barred windows.
    s = -4.6
    arched(k, dark, F, s, 0.4, 5.6, 1.55, 0.06)
    k.poly(plain, F(s - 1.55, 0.4, 0.09), F(s + 1.55, 0.4, 0.09), F(s + 1.55, 4.0, 0.09), F(s - 1.55, 4.0, 0.09))
    for i in range(11):
        a, c = math.pi * i / 11 + 0.02, math.pi * (i + 1) / 11 - 0.02
        p = lambda r, t: F(s + r * math.cos(t), 4.05 + r * math.sin(t), 0.1)  # noqa: E731
        k.poly(fan[i % 2], p(1.6, a), p(2.7 if i % 2 else 2.4, a), p(2.7 if i % 2 else 2.4, c), p(1.6, c))
    k.box(white, (6.4, 0.3, 0.7), (s, 7.0, 0.35), F)
    k.poly(azure, F(s - 2.9, 7.3, 0.12), F(s + 2.9, 7.3, 0.12), F(s + 2.9, 9.6, 0.12), F(s, 11.0, 0.12), F(s - 2.9, 9.6, 0.12))
    for e in (-1, 1):
        upright(k, white, F, s + e * 3.05, 7.0, 10.0, 0.3, 0, 0.3)
        k.add(white, [F(s + e * 3.2, 9.6, 0.05), F(s + e * 3.2, 9.6, 0.35), F(s, 11.2, 0.35), F(s, 11.2, 0.05), F(s + e * 3.2, 9.95, 0.35), F(s, 11.55, 0.35)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
        for i in range(6):
            k.box(white, (0.22, 0.5, 0.2), (s + e * mix(3.0, 0.3, i / 5), mix(10.0, 11.5, i / 5), 0.22), F)
        k.pipe(gold, [F(s + e * 2.3, 8.0, 0.4), F(s + e * 1.3, 8.15, 0.45)], 0.3, 7, 0.34)
        k.ball(gold, 0.38, F(s + e * 1.0, 8.5, 0.5), segs=8, rings=6)
        for a in (1.2, 1.5, 2.2, 2.45):
            k.pipe(gold, [F(s + e * a, 7.95, 0.45), F(s + e * a, 7.3, 0.5)], 0.09, 4)
        for a, y in ((0.7, 9.3), (1.6, 9.3), (2.4, 9.0), (2.6, 7.8), (0.5, 7.7)):
            k.poly(gold, F(s + e * a - 0.09, y, 0.15), F(s + e * a + 0.09, y, 0.15), F(s + e * a, y + 0.32, 0.15))
    k.turned(gold, [(0.0, 9.6), (0.55, 9.6), (0.55, 9.75), (0.0, 9.75)], 12, F(s, 0, 0.3), angle=30)
    c = zs(0.49)
    k.box(pietra, (5.0, 0.25, 1.1), (c, 13.4, 0.55), F)
    corbels(k, iron, off(F, c), 2.2, 13.4, 0.9, 1.4, 0.9, 0.16)
    k.pipe(iron, [F(c - 2.45, 14.65, 0.05), F(c - 2.45, 14.65, 1.05), F(c + 2.45, 14.65, 1.05), F(c + 2.45, 14.65, 0.05)], 0.05, 4)
    for q in spread(-2.45, 2.45, 0.3):
        k.pipe(iron, [F(c + q, 13.65, 1.05), F(c + q, 14.65, 1.05)], 0.025, 3)
    for e, cloth in ((-2.1, (arms, arms, arms)), (0.0, (red, arms, green)), (2.1, (azure, azure, azure))):
        k.pipe(iron, [F(c + e, 14.6, 0.9), F(c + e, 18.2, 2.3)], 0.05, 4)
        for j, m in enumerate(cloth):
            u = -0.75 + 0.5 * j
            k.grid(m, [[F(c + e + (u + 0.5 * q) * (1 - 0.35 * t), 18.0 - 3.6 * t, 2.2 - 0.9 * t + 0.16 * math.sin(t * 6 + (u + 0.5 * q) * 3)) for t in (i / 5 for i in range(6))] for q in (0, 1)], angle=60)
    for q in (19.4, 15.0, 9.6, 5.0, -12.2, -17.6):
        k.poly(dark, F(q - 0.5, 3.0, 0.08), F(q + 0.5, 3.0, 0.08), F(q + 0.5, 5.0, 0.08), F(q - 0.5, 5.0, 0.08))
        for a in (-0.25, 0, 0.25):
            k.poly(iron, F(q + a - 0.03, 3.0, 0.12), F(q + a + 0.03, 3.0, 0.12), F(q + a + 0.03, 5.0, 0.12), F(q + a - 0.03, 5.0, 0.12))
    k.poly(iron, F(1.0, 6.6, 0.12), F(3.6, 6.6, 0.12), F(3.6, 9.6, 0.12), F(1.0, 9.6, 0.12))

    # The steps before it, and who stands on them.
    for i in range(3):
        k.box(pietra, (36.0, 0.17, 5.6 - i * 0.5), (-3.8, i * 0.17, (5.6 - i * 0.5) / 2), F)
    for z, m, up, tall in ((0.9, marble, 2.2, 5.0), (-10.2, marble, 2.5, 5.1), (7.0, bronze, 2.6, 2.6)):
        P = facing(8.0, z, 1, 0)
        for w, y, t in ((2.5, 0.5, 0.4), (2.0, 0.9, up - 0.7), (2.35, up + 0.2, 0.3)):
            k.box(marble, (w, t, w), (0, y, 0), P)
        statue(k, m, (8.0, up + 0.5, z), tall, 0.0, triangles=700)
    P = facing(8.0, 12.2, 1, 0)
    k.box(pietra, (1.3, 1.5, 1.6), (0, 0.5, 0), P)
    k.pipe(pietra, [(7.5, 2.1, 12.2), (8.0, 2.9, 12.2), (8.2, 3.6, 12.2)], [0.5, 0.42, 0.4], 8)
    k.ball(pietra, 0.45, (8.3, 3.75, 12.2), segs=8, rings=6)

    # The palace behind it, lower, roofed in tile.
    back = [(X0, -21.8 - 7.2), (X0, 23.2), (-60.6, 28.6), (-111.5, 31.6), (-98.0, -23.5), (-85.6, -48.6), (-59.5, -35.7)]
    prism(k, plain, back, -3, 26.4)
    for (ax, az), (bx, bz) in zip(back[1:], back[2:] + back[:1]):
        L = math.hypot(bx - ax, bz - az)
        nx, nz = -(bz - az) / L, (bx - ax) / L
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        if nx * (mx + 65) + nz * (mz + 5) < 0:
            nx, nz = -nx, -nz
        G = facing(mx, mz, nx, nz)
        ledge(k, tile, G, -L / 2 - 0.9, L / 2 + 0.9, 26.3, 0.35, 0, 1.1)
        ledge(k, pietra, G, -L / 2, L / 2, 12.4, 0.35, 0, 0.2)
        for q in spread(-L / 2, L / 2, 5.4):
            pane(k, pietra, dark, G, q, 3.6, 1.1, 2.2, 0.24)
            pane(k, pietra, blue, G, q, 13.8, 1.3, 2.7, 0.28)
            pane(k, pietra, blue, G, q, 20.6, 1.2, 1.9, 0.24)
    cx, cz = -68.0, -4.0
    k.grid(tile, [[(x, 26.6, z) for x, z in back + back[:1]], [(mix(x, cx, 0.62), 32.0, mix(z, cz, 0.62)) for x, z in back + back[:1]]], angle=20)
    k.poly(tile, *[(mix(x, cx, 0.62), 32.0, mix(z, cz, 0.62)) for x, z in back])

    # The Loggia dei Lanzi across the way: three round arches on clustered piers, the virtues in their trefoils, a pierced parapet.
    ax, az, bx, bz = 51.4, -11.1, 13.5, -19.1
    L = math.hypot(bx - ax, bz - az)
    ux, uz = (bx - ax) / L, (bz - az) / L
    nx, nz = -uz * -1, ux * -1
    if nz < 0:
        nx, nz = -nx, -nz
    mx, mz = (ax + bx) / 2, (az + bz) / 2
    G = facing(mx, mz, nx, nz)
    W, D = 36.4, 13.0
    H = W / 2
    S = facing(*(lambda p: (p[0], p[2]))(G(-H, 0, -D / 2)), *(lambda p, q: ((q[0] - p[0]) / 10, (q[2] - p[2]) / 10))(G(0, 0, 0), G(-10, 0, 0)))
    N = facing(*(lambda p: (p[0], p[2]))(G(H, 0, -D / 2)), *(lambda p, q: ((q[0] - p[0]) / 10, (q[2] - p[2]) / 10))(G(0, 0, 0), G(10, 0, 0)))
    bay = W / 3
    for i in range(6):
        k.box(pietra, (W + 2.0 - i * 0.6, 0.2, 1.6 - i * 0.3 + 0.4), (0, i * 0.2, (1.6 - i * 0.3) / 2), G)
    k.poly(pietra, G(-H, 1.2, 0), G(H, 1.2, 0), G(H, 1.2, -D), G(-H, 1.2, -D))
    for i in range(3):
        a = -H + bay * i
        k.arch(pietra, G, a, a + bay, 10.2, 18.0, a + bay / 2, bay / 2 - 1.1, 10.2, None, 1.6, 14, (0.5, 0.16), rear=True)
    for Q in (S, N):
        k.arch(pietra, Q, -D / 2, D / 2, 10.2, 18.0, 0, D / 2 - 1.1, 10.2, None, 1.4, 14, (0.5, 0.16), rear=True)
    for i in range(4):
        q = -H + bay * i + (1.0 if i == 0 else -1.0 if i == 3 else 0)
        for a, e, r in ((0, 0, 0.72), (-0.72, 0, 0.42), (0.72, 0, 0.42), (0, 0.72, 0.42), (0, -0.72, 0.42)):
            k.pipe(pietra, [G(q + a, 1.2, -0.95 + e), G(q + a, 9.0, -0.95 + e)], r, 8)
        k.box(pietra, (2.3, 0.7, 2.3), (q, 1.2, -0.95), G)
        k.box(pietra, (2.0, 0.25, 2.0), (q, 5.2, -0.95), G)
        k.box(pietra, (2.1, 1.0, 2.1), (q, 8.7, -0.95), G, 1.18)
        k.box(pietra, (2.5, 0.5, 2.4), (q, 9.7, -0.95), G)
    wall(k, plain, off(G, 0, 0, -D + 0.2), -H, H, 1.2, 16.5, 0, 3.4)
    wall(k, pietra, facing(*(lambda p: (p[0], p[2]))(G(0, 0, -D)), -nx, -nz), -H, H, -2, 21.0, 0, 3.4)
    k.poly(plain, G(-H, 16.4, 0), G(H, 16.4, 0), G(H, 16.4, -D), G(-H, 16.4, -D))
    for Q, h2 in ((G, H), (S, D / 2), (N, D / 2)):
        ledge(k, pietra, Q, -h2 - 0.2, h2 + 0.2, 17.9, 0.3, 0, 0.3)
        corbels(k, pietra, Q, h2, 19.0, 0.8, 0.9, 0.8, 0.3)
        ledge(k, pietra, Q, -h2 - 0.8, h2 + 0.8, 19.0, 0.35, 0, 0.9)
        n = round(2 * h2 / 1.3)
        for i in range(n):
            q = mix(-h2, h2, (i + 0.5) / n)
            for d in (0.75, 0.45):
                k.grid(pietra, [[Q(q + 0.62 * a, 19.35 + b_, d) for a, b_ in ((-1, 0), (1, 0), (1, 1.5), (-1, 1.5), (-1, 0))], [Q(q + 0.62 * a, 19.35 + b_, d) for a, b_ in ((-0.6, 0.25), (0.6, 0.25), (0.6, 1.2), (-0.6, 1.2), (-0.6, 0.25))]], angle=20)
        ledge(k, pietra, Q, -h2 - 0.8, h2 + 0.8, 20.85, 0.25, 0.3, 0.9)
    k.poly(pietra, G(-H, 19.3, 0), G(H, 19.3, 0), G(H, 19.3, -D), G(-H, 19.3, -D))
    for i in range(4):
        q = -H + bay * i + (1.3 if i == 0 else -1.3 if i == 3 else 0)
        for a, b_ in ((0, 0.55), (-0.55, -0.25), (0.55, -0.25), (0, 0)):
            k.poly(azure, *[G(q + a + 0.62 * math.cos(t), 15.4 + b_ + 0.62 * math.sin(t), 0.06 + 0.01 * (a + b_)) for t in (j * TAU / 10 for j in range(10))])
        statue(k, marble, G(q, 14.7, 0.25), 1.5, math.atan2(nz, nx), triangles=160)
    for q, m, y, tall in ((-H + bay * 0.5, marble, 3.0, 3.6), (0.5, marble, 2.6, 2.6), (H - bay * 0.5, bronze, 3.6, 3.2)):
        k.box(marble, (1.7, y - 1.2, 1.7), (q, 1.2, -2.2), G)
        statue(k, m, G(q, y, -2.2), tall, math.atan2(nz, nx), triangles=500)
    for q in (-8.4, -4.2, 4.2, 8.4):
        k.box(marble, (1.1, 1.3, 1.1), (q, 1.2, -9.5), G)
        statue(k, marble, G(q, 2.5, -9.5), 2.3, math.atan2(nz, nx), triangles=200)

    # The Fountain of Neptune at the palace's corner, and the duke on his horse beyond it.
    fx, fz = 16.6, 27.4
    k.turned(marble, [(7.4, -0.5), (7.4, 0.25), (6.9, 0.25), (6.9, 0.5), (6.5, 0.6), (6.55, 1.35), (6.75, 1.5), (6.1, 1.5), (6.1, 0.8)], 8, (fx, 0, fz), a0=math.pi / 8, a1=TAU + math.pi / 8, angle=20)
    k.poly(mat("pv_water", 0x5E8C94, 0.15), *[(fx + 6.15 * math.cos(math.pi / 8 + i * TAU / 8), 1.1, fz + 6.15 * math.sin(math.pi / 8 + i * TAU / 8)) for i in range(8)])
    k.turned(marble, [(2.6, 0.9), (2.3, 1.6), (1.6, 2.0), (1.35, 3.3), (1.7, 3.6), (1.2, 3.9)], 10, (fx, 0, fz), angle=30)
    for a in range(4):
        t = a * math.pi / 2 + 0.6
        k.turned(marble, [(0.0, -0.12), (0.8, -0.12), (0.8, 0.12), (0.0, 0.12)], 10, (fx + 2.2 * math.cos(t), 1.9, fz + 2.2 * math.sin(t)), angle=20)
        steed(k, bronze if a % 2 else marble, (fx + 3.2 * math.cos(t), 1.0, fz + 3.2 * math.sin(t)), 2.0, t, "rear" if a % 2 else "walk", 260)
    statue(k, marble, (fx, 3.8, fz), 5.6, 0.5, triangles=800)
    for i in range(8):
        t = math.pi / 8 + i * TAU / 8
        statue(k, bronze, (fx + 6.6 * math.cos(t), 1.45, fz + 6.6 * math.sin(t)), 1.7, t, triangles=180)
    P = facing(35.0, 37.6, 1, 0)
    for w, d, y, t in ((3.6, 6.4, 0, 0.35), (3.1, 5.8, 0.35, 0.35), (2.3, 4.8, 0.7, 3.2), (2.7, 5.3, 3.9, 0.4)):
        k.box(marble, (w, t, d), (0, y - (0.3 if y == 0 else 0), 0), P)
    steed(k, bronze, (35.0, 4.3, 37.6), 4.6, 0.0, "walk", 900)
    statue(k, bronze, (34.8, 6.4, 37.6), 2.7, 0.0, triangles=420)
    return k.node("palazzo-vecchio", 5.0, 0.42, 14)


# ------------------------------------------------------------------------ marble fronts: what the two churches share
def framed(k, m, F, s0, s1, y0, y1, w=0.16, d=0.06):
    """A flat band of coloured marble round an oblong."""
    out, in_ = ((s0, y0), (s1, y0), (s1, y1), (s0, y1)), ((s0 + w, y0 + w), (s1 - w, y0 + w), (s1 - w, y1 - w), (s0 + w, y1 - w))
    k.grid(m, [[F(*p, d) for p in out], [F(*p, d) for p in in_]], True, 20)


def strip(k, m, F, s0, s1, y0, y1, d=0.06):
    k.poly(m, F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d))


def circle(k, m, F, s, y, r0, r1, d0, d1, n=24):
    """A flat ring, or with d0 and d1 apart one that stands out."""
    k.grid(m, [[F(s + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n), d) for i in range(n)] for r, d in ((r1, d0), (r1, d1), (r0, d1), (r0, d0))], True, 25)


def plate(k, m, F, s, y, r, d, n=20, a0=0.0):
    k.poly(m, *[F(s + r * math.cos(a0 + TAU * i / n), y + r * math.sin(a0 + TAU * i / n), d) for i in range(n)])


def point(F, s, y0, y1, half, d):
    """A pointed opening's outline."""
    return ogive(F, s, y0, y1, half, d)


def finial(k, m, x, z, y, w=0.9, h=2.6, up=1.9):
    """A little open shrine with a pointed cap, on a pier's top."""
    k.box(m, (w * 1.3, 0.3, w * 1.3), (x, y, z))
    k.box(m, (w * 0.62, h * 0.62, w * 0.62), (x, y + 0.3, z))
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(m, (w * 0.18, h * 0.62, w * 0.18), (x + a * w * 0.42, y + 0.3, z + b * w * 0.42))
            k.turned(m, [(w * 0.13, y + 0.3 + h * 0.62), (0.02, y + 0.5 + h)], 4, (x + a * w * 0.42, 0, z + b * w * 0.42))
    k.turned(m, [(w * 0.62, y + 0.3 + h * 0.62), (w * 0.4, y + 0.6 + h * 0.62), (0.03, y + 0.3 + h * 0.62 + up)], 8, (x, 0, z), angle=20)


# ------------------------------------------------------------------------ Santa Croce
def santa_croce():
    # x to its square (west-north-west): the marble front at x 62.5, z -20 ... 20.7; the tower at the far end, on the right.
    k = Kit()
    white, green, pink = mat("sc_white", 0xE9E4DA, 0.88), mat("sc_green", 0x3F564E, 0.85), mat("sc_pink", 0xD2A79B, 0.88)
    stone, rough, pale = mat("sc_stone", 0xB49668, 0.96), mat("sc_rough", 0xA38556, 0.96), mat("sc_pale", 0xC4A97C, 0.95)
    dark, glass_, wood = mat("sc_dark", 0x2A2724, 0.6), mat("sc_glass", 0x3A342F, 0.4, 0.2), mat("sc_wood", 0x4A3423, 0.85)
    tile, blue, gold, relief = mat("sc_tile", 0xAA6844, 0.95), mat("sc_blue", 0x2F5C9E, 0.7), mat("sc_gold", 0xD0A23F, 0.5, 0.3), mat("sc_relief", 0xCFC7B8, 0.9)
    step = mat("sc_step", 0x9C968B, 0.95)
    rnd = random.Random(12)
    c, H = 0.4, 2.4
    # ---- the steps before it, right across.
    for i in range(10):
        k.box(step, (0.62, H * (10 - i) / 10 + 0.6, 42 + i * 0.5), (64.2 + i * 0.62, -0.6, c))
    k.box(step, (6, H + 0.6, 41.6), (61, -0.6, c))
    F = facing(62.6, c, 1, 0)
    G = off(F, 0, H, 0)
    # The bare front of the wall: the aisles, the nave, their gables.
    wall(k, white, G, -20.2, 20.2, 0, 17, 0, 5)
    wall(k, white, G, -10.5, 10.5, 17, 27, 0, 5)
    k.poly(white, G(-10.9, 27), G(10.9, 27), G(0, 33.6))
    for e in (-1, 1):
        k.poly(white, G(e * 10.5, 17), G(e * 18.6, 17), G(e * 14.55, 20.8))
        k.poly(white, *[F(s, y + H, -0.8) for s, y in ((e * 10.5, 17), (e * 14.55, 20.8), (e * 18.6, 17))])
    # Bands: the plinth, three cornices, stripes of green and pink with them.
    for y0, y1, d, m in ((0, 0.5, 0.35, step), (0.5, 0.95, 0.25, green), (0.95, 1.9, 0.2, white), (1.9, 2.2, 0.3, pink), (8.2, 8.5, 0.24, pink), (8.5, 9.0, 0.45, white), (9.0, 9.25, 0.2, green), (16.4, 16.7, 0.24, pink), (16.7, 17.2, 0.6, white)):
        k.box(m, (40.6, y1 - y0, 2 * d), (0, H + y0, 0), F)
    for y0, y1, d, m in ((17.4, 17.6, 0.1, green), (18.7, 18.95, 0.22, pink), (18.95, 19.25, 0.4, white), (26.2, 26.4, 0.2, pink), (26.4, 26.9, 0.7, white)):
        k.box(m, (21.4, y1 - y0, 2 * d), (0, H + y0, 0), F)
    for i in range(17):
        s = -9.6 + i * 1.2
        k.poly(pink if i % 2 else green, *[G(s + a * 0.42, 18.15 + b * 0.42, 0.06) for a, b in ((-1, 0), (0, -1), (1, 0), (0, 1))])
    # White fields in green frames, tall and narrow, in every storey.
    for y0, y1 in ((2.5, 7.9), (9.6, 12.6), (12.9, 15.9)):
        for e in (-1, 1):
            for a, b in ((6.1, 7.5), (7.7, 9.1)):
                framed(k, green, G, *sorted((e * a, e * b)), y0, y1)
            for a, b in ((11.8, 12.9), (16.2, 17.3)) if y0 < 9 else ((11.8, 13.1), (13.3, 14.4), (14.7, 15.8), (16.0, 17.3)):
                if y0 != 9.6 or a not in (13.3, 14.7):
                    framed(k, green, G, *sorted((e * a, e * b)), y0, y1)
            for a, b in ((3.9, 5.7),) if y0 > 9 else ():
                framed(k, green, G, *sorted((e * a, e * b)), y0, y1)
    for y0, y1 in ((19.7, 22.7), (23.0, 25.9)):
        for e in (-1, 1):
            for a, b in ((4.1, 6.0), (6.2, 8.1)):
                framed(k, green, G, *sorted((e * a, e * b)), y0, y1)
    # Small arches in a row under the cornices.
    for e in (-1, 1):
        for i in range(8):
            arched(k, green, G, e * (11.6 + i * 0.82), 16.0, 16.38, 0.16, 0.07, 5)
        for i in range(10):
            arched(k, green, G, e * (0.8 + i * 0.95), 16.0, 16.38, 0.16, 0.07, 5)
    # The piers at the corners and beside the nave: niches, shrines on their heads.
    for s, top in ((-19.3, 17.2), (19.3, 17.2), (-10.3, 26.9), (10.3, 26.9)):
        for y0, y1, w, d in ((0, 8.8, 2.0, 1.0), (8.8, 17.1, 1.8, 0.85), (17.1, top, 1.7, 0.75)):
            if y1 - y0 < 0.5:
                continue
            upright(k, white, G, s, y0, y1, w, 0, d)
            n = 2 if y1 > 9 else 1
            for j in range(n):
                a, b = mix(y0, y1, j / n) + (1.4 if y0 == 0 else 0.7), mix(y0, y1, (j + 1) / n) - 0.6
                k.poly(pink, *point(G, s, a, b, w * 0.3, d + 0.05))
                k.poly(white, *point(G, s, a + 0.18, b - 0.3, w * 0.2, d + 0.09))
            for y, h, m in ((y1 - 0.25, 0.4, white), (y0 + 0.2, 0.25, green)):
                k.box(m, (w + 0.24, h, d + 0.2), (s, H + y, d / 2 + 0.05), F)
        x, _, z = F(s, 0, -0.2)
        finial(k, white, x, z, H + top, 1.5, 3.0, 2.0)
    # Gables: hanging arches up both edges, triangles of pink inside, the star.
    for e in (-1, 1):
        for i in range(13):
            t = (i + 0.5) / 13
            arched(k, green, G, e * mix(10.0, 0.4, t), mix(27.25, 32.6, t) - 0.45, mix(27.25, 32.6, t) + 0.35, 0.22, 0.09, 5)
        k.pipe(white, [G(e * 11.4, 26.9, 0.35), G(0, 34.0, 0.35)], 0.36, 4)
        k.pipe(pink, [G(e * 9.6, 26.9, 0.12), G(0, 32.0, 0.12)], 0.14, 4)
        k.poly(pink, G(e * 8.6, 27.1, 0.06), G(e * 3.6, 27.1, 0.06), G(e * 3.6, 29.6, 0.06))
        k.poly(white, G(e * 7.6, 27.35, 0.1), G(e * 3.9, 27.35, 0.1), G(e * 3.9, 29.1, 0.1))
        k.pipe(white, [G(e * 10.4, 17.2, 0.2), G(e * 14.55, 21.2, 0.2), G(e * 18.7, 17.2, 0.2)], 0.24, 4)
        k.poly(pink, G(e * 12.0, 17.5, 0.06), G(e * 17.1, 17.5, 0.06), G(e * 14.55, 19.9, 0.06))
        k.poly(white, G(e * 12.7, 17.7, 0.1), G(e * 16.4, 17.7, 0.1), G(e * 14.55, 19.4, 0.1))
        k.box(green, (0.22, 1.2, 0.1), (e * 14.55, H + 17.8, 0.12), F)
        k.box(green, (0.8, 0.2, 0.1), (e * 14.55, H + 18.45, 0.12), F)
        x, _, z = F(e * 14.55, 0, 0)
        k.turned(white, [(0.4, H + 21.1), (0.2, H + 21.6), (0.32, H + 22.0), (0.03, H + 22.9)], 6, (x, 0, z))
    circle(k, white, G, 0, 29.4, 2.35, 2.75, 0.05, 0.2)
    plate(k, relief, G, 0, 29.4, 2.35, 0.08, 24)
    for a0 in (math.pi / 2, -math.pi / 2):
        plate(k, blue, G, 0, 29.4, 2.05, 0.13 if a0 > 0 else 0.16, 3, a0)
    plate(k, white, G, 0, 29.4, 0.95, 0.2, 18)
    plate(k, gold, G, 0, 29.4, 0.7, 0.23, 18)
    x, _, z = F(0, 0, 0)
    k.turned(white, [(1.0, H + 33.5), (0.7, H + 34.4), (0.75, H + 35.4), (0.15, H + 36.0)], 8, (x, 0, z), angle=30)
    k.pipe(white, [(x, H + 35.8, z), (x, H + 38.2, z)], 0.1, 4)
    k.pipe(white, [(x, H + 37.4, z - 0.7), (x, H + 37.4, z + 0.7)], 0.1, 4)
    # The round window in its deep patterned ring, a square of marble round it.
    framed(k, pink, G, -3.85, 3.85, 19.35, 26.1, 0.25, 0.08)
    for r0, r1, d, m in ((3.3, 3.6, 0.35, white), (3.0, 3.3, 0.28, green), (2.65, 3.0, 0.24, white)):
        circle(k, m, G, 0, 22.7, r0, r1, 0.05, d, 32)
    plate(k, glass_, G, 0, 22.7, 2.66, 0.08, 32)
    for i in range(-2, 3):
        q = math.sqrt(2.62 ** 2 - (i * 0.88) ** 2)
        k.pipe(dark, [G(i * 0.88, 22.7 - q, 0.12), G(i * 0.88, 22.7 + q, 0.12)], 0.05, 4)
        k.pipe(dark, [G(-q, 22.7 + i * 0.88, 0.12), G(q, 22.7 + i * 0.88, 0.12)], 0.05, 4)
    # The three doors: a pointed arch in steps under a steep gable, a carved field over the lintel.
    for s, half, spring, apex, top, dw, dh in ((0, 4.1, 7.8, 12.6, 15.8, 1.95, 6.2), (-14.55, 2.5, 5.6, 8.7, 11.8, 1.25, 4.7), (14.55, 2.5, 5.6, 8.7, 11.8, 1.25, 4.7)):
        for i, m in enumerate((white, pink, white, green, white)):
            q = half - i * half * 0.1
            k.poly(m, *point(G, s, 0.5, apex - i * half * 0.13, q, 1.0 + i * 0.05))
        side = [G(s - half, 0.5, 1.0)] + point(G, s, 0.5, apex, half, 1.0)[1:-1] + [G(s + half, 0.5, 1.0)]
        k.grid(white, [side, [G(*p, 0) for p in ((s + (i / (len(side) - 1) * 2 - 1) * half, 0.5 if i in (0, len(side) - 1) else spring) for i in range(len(side)))]], angle=30)
        k.poly(relief, *point(G, s, dh + 0.7, apex - half * 0.62, half * 0.56, 1.26))
        k.box(white, (dw * 2 + 1.0, 0.6, 0.3), (s, H + dh, 1.2), F)
        k.poly(wood if s else dark, G(s - dw, 0.5, 1.27), G(s + dw, 0.5, 1.27), G(s + dw, dh, 1.27), G(s - dw, dh, 1.27))
        if s:
            k.box(dark, (0.08, dh - 0.6, 0.06), (s, H + 0.5, 1.28), F)
        for e in (-1, 1):
            k.pipe(white, [G(s + e * half * 1.22, spring + 0.6, 1.05), G(s, top, 1.05)], 0.2 + half * 0.03, 4)
            k.poly(white, G(s + e * half * 1.15, spring + 0.6, 0.98), G(s, spring + 0.6, 0.98), G(s, top - 0.1, 0.98))
            for j in range(3):
                k.column(pink if j == 1 else white, G, s + e * half * (0.94 - j * 0.115), 1.05 + j * 0.05, 0.5, spring, half * 0.05, 8)
            w = 0.62 if s else 0.95
            upright(k, white, G, s + e * half * 1.28, 0, spring + 1.4, w, 0, 1.25)
            x, _, z = F(s + e * half * 1.28, 0, 0.75)
            finial(k, white, x, z, H + spring + 1.4, w * 0.95, 1.7, 1.4)
        circle(k, gold if not s else pink, G, s, mix(apex, top, 0.42), half * 0.13, half * 0.22, 0.99, 1.12, 14)
        x, _, z = F(s, 0, 1.05)
        k.turned(white, [(0.36, H + top - 0.1), (0.2, H + top + 0.4), (0.34, H + top + 0.9), (0.04, H + top + 1.9)], 6, (x, 0, z))
    # ---- behind the marble: brown stone, a gable over every bay of the aisles, a brick roof.
    for e, zn, za in ((-1, c - 9.6, -20.2), (1, c + 9.6, 20.4)):
        A, N = facing(16, za, 0, e), facing(16, zn, 0, e)
        wall(k, stone, A, -46.4, 46.4, 0, 18.6, 0, 6)
        rubble(k, (rough, pale), A, -46, 46, 1, 18.4, rnd, 0.12, 0.05, 0.9)
        wall(k, stone, N, -46.4, 46.4, 18, 28.4, 0, 6)
        for i in range(7):
            s = -46.4 + (i + 0.5) * 92.8 / 7
            half = 92.8 / 14
            k.poly(stone, A(s - half + 0.4, 18.6), A(s + half - 0.4, 18.6), A(s, 23.4))
            k.pipe(pale, [A(s - half + 0.2, 18.5, 0.05), A(s, 23.6, 0.05), A(s + half - 0.2, 18.5, 0.05)], 0.22, 4)
            x = 16 + (s if e < 0 else -s)
            pitched(k, tile, x - half + 0.2, x + half - 0.2, *sorted((za, zn)), 18.6, 23.4, "z")
            upright(k, stone, A, s - half, 0, 19, 1.6, 0, 1.0)
            k.poly(glass_, *point(A, s, 7, 15.4, 0.95, 0.1))
            circle(k, pale, A, s, 19.6, 0.55, 0.85, 0.02, 0.14, 12)
            plate(k, dark, A, s, 19.6, 0.55, 0.08, 12)
            k.poly(glass_, *point(N, s, 22.6, 27.2, 0.7, 0.1))
        upright(k, stone, A, 46.4, 0, 19, 1.6, 0, 1.0)
        k.box(pale, (92.8, 0.4, 0.8), (0, 28.0, 0), N)
    pitched(k, tile, -41.6, 62.2, c - 10.4, c + 10.4, 28.4, 35.4, "x")
    for e in (-1, 1):
        wall(k, stone, facing(-35.6, c + e * 9.6, 0, e), -5.5, 5.5, 22, 28.4, 0, 6)
    wall(k, stone, facing(-41, c, -1, 0), -9.6, 9.6, 18, 28.4, 0, 6)
    k.poly(stone, *[facing(-41, c, -1, 0)(s, y) for s, y in ((-10, 28.4), (10, 28.4), (0, 35.2))])
    wall(k, stone, off(F, 0, 0, -0.9), -10.4, 10.4, 19, 28.4, 0, 6)
    k.poly(stone, *[F(s, y, -0.9) for s, y in ((10.4, 28.4), (-10.4, 28.4), (0, 35.3))])
    # The cross arm, a row of chapels behind it, the choir's five sides rising between them.
    for _, B, half in onto(-41, -30, -31.6, 29):
        wall(k, stone, B, -half, half, 0, 24, 0, 6)
        rubble(k, (rough, pale), B, -half, half, 1, 23.6, rnd, 0.1, 0.05, 0.9)
    for z, e in ((-31.6, -1), (29, 1)):
        B = facing(-35.5, z, 0, e)
        k.poly(stone, B(-5.5, 24), B(5.5, 24), B(0, 28.6))
        k.poly(glass_, *point(B, 0, 8, 20, 1.5, 0.1))
        k.pipe(pale, [B(-5.8, 23.9, 0.05), B(0, 28.9, 0.05), B(5.8, 23.9, 0.05)], 0.25, 4)
    pitched(k, tile, -41.6, -29.4, -31.4, 28.8, 24, 28.6, "z")
    for i in range(10):
        z0 = -31.6 + i * 5.7
        if i in (5, 4):
            continue
        cube(k, stone, -51, -40.8, z0 + 0.1, z0 + 5.6, 0, 13, 5)
        pitched(k, tile, -51.4, -40.8, z0 - 0.1, z0 + 5.8, 13, 15.6, "x")
        k.poly(glass_, *point(facing(-51, z0 + 2.85, -1, 0), 0, 5, 11, 0.7, 0.1))
        k.poly(stone, (-51, 13, z0 + 0.1), (-51, 13, z0 + 5.6), (-51, 15.5, z0 + 2.85))
    ring = [(-40.8, -11.4), (-52.6, -11.2), (-57.4, -8.2), (-58.4, -3.4), (-55.6, 0.6), (-40.8, 1.2)]
    for a, b in zip(ring, ring[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        B = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / L * -1, (b[0] - a[0]) / L)
        wall(k, stone, B, -L / 2, L / 2, 0, 27, 0, 6)
        for s in ((0,) if L < 7 else (-3, 1.5)):
            k.poly(glass_, *point(B, s, 7, 24, 0.95, 0.1))
        for e in (-1, 1):
            upright(k, stone, B, e * L / 2, 0, 26, 1.0, 0, 0.8)
        k.poly(tile, B(-L / 2, 27, 0.5), B(L / 2, 27, 0.5), (-46, 32, -5))
    # ---- the tower of 1842: a plain shaft, tall gothic bell windows under gables, a stone needle.
    tx, tz, r = -34.6, -26.0, 3.5
    for i in range(4):
        B = around(TAU * i / 4, r, 0, tx, tz)
        wall(k, stone, B, -r, r, 0, 52, 0, 4)
        rubble(k, (rough, pale), B, -r, r, 24, 51, rnd, 0.14, 0.05, 0.8)
        for s in (-r + 0.4, r - 0.4):
            upright(k, pale, B, s, 24, 52, 0.8, 0, 0.3)
        for y in (34.5, 41.6, 52):
            k.box(pale, (2 * r + 0.9, 0.5, 0.9), (0, y - 0.5, 0), B)
        k.poly(dark, *point(B, 0, 37.0, 39.6, 0.35, 0.08))
        k.poly(pale, *point(B, 0, 43.0, 50.6, 1.75, 0.06))
        for e in (-1, 1):
            k.poly(dark, *point(B, e * 0.72, 43.3, 48.6, 0.55, 0.12))
            k.pipe(pale, [B(e * (r + 0.2), 51.6, 0.1), B(0, 57.0, -0.5)], 0.22, 4)
            x, _, z = B(e * r * 0.95, 0, -0.15)
            finial(k, pale, x, z, 52, 0.75, 2.2, 1.7)
        plate(k, dark, B, 0, 49.3, 0.42, 0.13, 10)
        k.poly(stone, B(-r, 52), B(r, 52), B(0, 56.8, -0.4))
        plate(k, dark, B, 0, 53.4, 0.55, 0.06, 12)
    k.turned(stone, [(2.75, 52), (2.7, 60.5), (3.1, 60.9), (3.1, 61.5), (2.3, 61.5), (1.55, 68.4), (1.9, 68.8), (1.9, 69.2), (1.25, 69.2), (0.08, 77.6)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    for i in range(8):
        B = around(TAU * i / 8, 2.72 * math.cos(math.pi / 8), 0, tx, tz)
        k.poly(dark, *point(B, 0, 56.6, 59.8, 0.42, 0.09))
        B = around(TAU * (i + 0.5) / 8, 2.95, 0, tx, tz)
        k.turned(pale, [(0.2, 61.4), (0.16, 62.6), (0.02, 63.8)], 4, tuple(B(0, 0)[j] if j != 1 else 0 for j in range(3)))
    k.pipe(dark, [(tx, 77.4, tz), (tx, 80, tz)], 0.07, 4)
    # Dante on his plinth, by the church's left corner.
    q = F(23.4, 0, 3.0)
    k.box(white, (3.0, 1.0, 3.0), (q[0], -0.2, q[2]))
    k.box(white, (2.1, 3.4, 2.1), (q[0], 0.8, q[2]))
    k.box(white, (2.6, 0.35, 2.6), (q[0], 4.2, q[2]))
    statue(k, white, (q[0], 4.55, q[2]), 4.8, 0, triangles=1500)
    return k.node("santa-croce", 6.0, 0.5, 12)


# ------------------------------------------------------------------------ Santa Maria Novella
def santa_maria_novella():
    # x to its square (south): the front at x 54.2, z -14.6 ... 19; the tower to the left behind, the wall of old tombs to the right.
    k = Kit()
    white, green, pink = mat("mn_white", 0xE6E0D3, 0.88), mat("mn_green", 0x3A4A46, 0.82), mat("mn_pink", 0xC9A08E, 0.9)
    stone, rough, brick = mat("mn_stone", 0xB2946B, 0.96), mat("mn_rough", 0x9F8159, 0.96), mat("mn_brick", 0xA0634A, 0.95)
    dark, glass_, wood = mat("mn_dark", 0x2A2724, 0.6), mat("mn_glass", 0x3E4650, 0.35, 0.2), mat("mn_wood", 0x7E8078, 0.85)
    tile, inlay, plaster = mat("mn_tile", 0xAA6844, 0.95), mat("mn_inlay", 0x9C9688, 0.88), mat("mn_plaster", 0xCDB48F, 0.94)
    step, rose = mat("mn_step", 0xA39C90, 0.95), mat("mn_rose", 0xBDA79C, 0.75)
    rnd = random.Random(7)
    c, W = 2.2, 16.9
    F = facing(54.2, c, 1, 0)
    k.box(step, (2 * W + 1, 0.5, 3.4), (0, -0.1, 1.2), F)
    wall(k, white, F, -W, W, 0, 16.4, 0, 5)
    wall(k, white, F, -8.6, 8.6, 16.4, 26.4, 0, 5)

    def stripes(s, w, y0, y1, d, h=0.5):
        """A pier in white and green courses."""
        n = max(2, round((y1 - y0) / h))
        for i in range(n):
            k.box(green if i % 2 else white, (w, (y1 - y0) / n, d), (s, mix(y0, y1, i / n), d / 2), F)

    def door(s, half, spring, top, dh):
        """A door under a round arch in white and green blocks."""
        for i in range(11):
            a, b = math.pi * i / 11, math.pi * (i + 1) / 11
            k.poly(green if i % 2 else white, *[F(s + r * math.cos(t), spring + r * math.sin(t), 0.3) for r, t in ((half, a), (top, a), (top, b), (half, b))])
        arched(k, white, F, s, 0.4, spring + half, half, 0.12, 12)
        k.poly(wood if not s else dark, F(s - half * 0.78, 0.4, 0.2), F(s + half * 0.78, 0.4, 0.2), F(s + half * 0.78, dh, 0.2), F(s - half * 0.78, dh, 0.2))
        k.box(white, (half * 2, 0.35, 0.4), (s, dh, 0.15), F)
        for e in (-1, 1):
            k.column(white, F, s + e * (half + 0.12), 0.32, 0.4, spring, 0.16, 8)

    # ---- below: four green columns on tall feet, the doors, tall blind arches, a row of old tombs along the ground.
    for e in (-1, 1):
        stripes(e * (W - 0.55), 1.2, 0.4, 10.6, 0.5)
        for s in (e * (W - 1.75), e * 4.35):
            k.box(white, (1.3, 0.9, 1.1), (s, 0.4, 0.55), F)
            k.column(green, F, s, 0.55, 1.3, 9.7, 0.5, 14)
            k.box(white, (1.35, 0.8, 1.15), (s, 9.4, 0.55), F)
        for i in range(4):
            s = e * (5.95 + i * 2.55)
            w = 1.1
            circle_ = [(s + w * math.cos(t), 8.4 + w * math.sin(t)) for t in (math.pi * j / 10 for j in range(11))]
            k.grid(green, [[F(*p, 0.12) for p in [(s + w, 4.6)] + circle_ + [(s - w, 4.6)]], [F(s + (p[0] - s) * 0.84, p[1] if p[1] < 5 else 8.4 + (p[1] - 8.4) * 0.84, 0.12) for p in [(s + w, 4.6)] + circle_ + [(s - w, 4.6)]]], angle=20)
            for q in (-1, 1):
                for a, b in ((4.8, 6.4), (6.6, 8.2)):
                    framed(k, green, F, *sorted((s + q * 0.08, s + q * 0.84)), a, b, 0.09, 0.08)
                k.column(white, F, s + q * w * 1.12, 0.12, 4.5, 8.4, 0.11, 6)
            if i == 1:
                continue
            # (A tomb: a pointed niche with a striped arch, a carved chest under it.)
            k.poly(plaster, *point(F, s, 1.7, 4.0, 0.86, 0.08))
            for j in range(8):
                t0, t1 = math.pi * j / 8, math.pi * (j + 1) / 8
                k.poly(green if j % 2 else white, *[F(s + r * math.cos(t), 2.95 + r * 1.15 * math.sin(t), 0.16) for r, t in ((0.86, t0), (1.2, t0), (1.2, t1), (0.86, t1))])
            k.box(white, (2.1, 1.1, 0.5), (s, 0.45, 0.2), F)
            framed(k, green, F, s - 0.8, s + 0.8, 0.65, 1.4, 0.1, 0.47)
        door(e * 8.5, 0.95, 3.1, 1.45, 3.0)
    door(0, 2.35, 6.4, 3.1, 6.2)
    k.poly(pink, *[F(2.2 * math.cos(t), 6.8 + 2.0 * math.sin(t), 0.16) for t in (math.pi * j / 12 for j in range(13))])
    stripes(-3.35, 0.7, 0.4, 9.6, 0.4)
    stripes(3.35, 0.7, 0.4, 9.6, 0.4)
    # ---- the cornice, the attic with its fifteen squares.
    k.cornice(white, F, -W - 0.1, W + 0.1, [(0, 10.2), (0.6, 10.4), (0.6, 10.9), (1.15, 11.2), (1.15, 11.5), (0, 11.7)])
    strip(k, green, F, -W, W, 11.75, 12.0)
    strip(k, green, F, -W, W, 15.0, 15.25)
    for i in range(15):
        s = -W + 1.7 + i * (2 * W - 3.4) / 14
        framed(k, green, F, s - 0.72, s + 0.72, 12.8, 14.25, 0.3, 0.07)
        plate(k, inlay, F, s, 13.52, 0.24, 0.08, 10)
    k.cornice(white, F, -W, W, [(0, 15.4), (0.4, 15.6), (0.4, 16.0), (0.8, 16.2), (0.8, 16.5), (0, 16.7)])
    # ---- above: the temple front, striped piers, nine flowers either side, the round window.
    for s in (-8.0, -4.1, 4.1, 8.0):
        stripes(s, 0.95, 16.7, 24.4, 0.3, 0.48)
    for e in (-1, 1):
        for a, b in ((4.75, 6.0), (6.15, 7.4)):
            for j in range(3):
                y = 17.0 + j * 2.42
                framed(k, green, F, *sorted((e * a, e * b)), y, y + 2.3, 0.1, 0.07)
                plate(k, inlay, F, e * (a + b) / 2, y + 1.15, 0.3, 0.08, 8)
        for a, b in ((0.1, 1.15), (1.25, 2.3), (2.4, 3.5)):
            framed(k, green, F, *sorted((e * a, e * b)), 23.1, 24.3, 0.1, 0.07)
    for r0, r1, d, m in ((2.7, 3.0, 0.3, green), (2.2, 2.7, 0.36, white), (2.0, 2.2, 0.3, green)):
        circle(k, m, F, 0, 19.7, r0, r1, 0.05, d, 32)
    plate(k, glass_, F, 0, 19.7, 2.02, 0.08, 32)
    for i in range(8):
        t = TAU * i / 8
        k.pipe(white, [F(0, 19.7, 0.12), F(2.0 * math.cos(t), 19.7 + 2.0 * math.sin(t), 0.12)], 0.05, 4)
    k.cornice(white, F, -8.8, 8.8, [(0, 24.4), (0.35, 24.6), (0.35, 25.0), (0.2, 25.0), (0.2, 26.0), (1.0, 26.3), (1.0, 26.7), (0, 26.9)])
    strip(k, inlay, F, -8.2, 8.2, 25.2, 25.8, 0.24)
    k.poly(white, F(-9.0, 26.8), F(9.0, 26.8), F(0, 31.5))
    k.poly(white, *[F(s, y, -0.7) for s, y in ((9.0, 26.8), (-9.0, 26.8), (0, 31.5))])
    for e in (-1, 1):
        k.pipe(white, [F(e * 9.9, 26.75, 0.45), F(0, 32.0, 0.45)], 0.38, 4)
        k.poly(green, F(e * 7.6, 27.2, 0.06), F(e * 2.2, 27.2, 0.06), F(e * 2.2, 29.9, 0.06))
        k.poly(inlay, F(e * 6.8, 27.4, 0.1), F(e * 2.5, 27.4, 0.1), F(e * 2.5, 29.5, 0.1))
        # The great scrolls that hide the aisle roofs, the first of their kind, a wheel of inlay in each.
        curve = [(8.5, 24.0), (8.9, 22.6), (9.8, 21.2), (11.0, 20.4), (12.4, 19.9), (14.0, 19.2), (15.3, 18.4), (16.0, 17.6), (16.2, 16.6)]
        k.poly(white, F(e * 8.5, 16.6), *[F(e * a, b) for a, b in reversed(curve)])
        k.poly(white, *[F(e * a, b, -0.8) for a, b in [(8.5, 16.6)] + curve[::-1]])
        k.pipe(white, [F(e * a, b, 0.0) for a, b in curve], 0.42, 5)
        circle(k, white, F, e * 15.3, 17.6, 0.35, 0.95, 0, 0.35, 14)
        circle(k, white, F, e * 9.0, 23.6, 0.25, 0.7, 0, 0.35, 12)
        for r0, r1, m in ((1.55, 1.8, green), (1.0, 1.4, inlay), (0.3, 0.85, green)):
            circle(k, m, F, e * 11.1, 18.55, r0, r1, 0.03, 0.08, 20)
        k.poly(green, F(e * 13.0, 17.0, 0.05), F(e * 14.2, 17.0, 0.05), F(e * 13.4, 18.6, 0.05))
    circle(k, green, F, 0, 28.7, 1.35, 1.65, 0.05, 0.16, 20)
    plate(k, inlay, F, 0, 28.7, 1.35, 0.1, 20)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(green, [F(0.4 * math.cos(t), 28.7 + 0.4 * math.sin(t), 0.14), F(1.3 * math.cos(t), 28.7 + 1.3 * math.sin(t), 0.14)], 0.07, 3)
    x, _, z = F(0, 0, 0.2)
    k.pipe(dark, [(x, 31.8, z), (x, 34.6, z)], 0.07, 4)
    k.pipe(dark, [(x, 33.9, z - 0.6), (x, 33.9, z + 0.6)], 0.06, 4)
    # ---- the church behind it: brown stone, low aisles, the nave's little gables, the arm and the choir.
    for e, zn, za in ((-1, c - 7.4, -14.4), (1, c + 7.4, 18.6)):
        A, N = facing(21, za, 0, e), facing(21, zn, 0, e)
        wall(k, stone, A, -33, 33, 0, 13.6, 0, 6)
        wall(k, stone, N, -33, 33, 13, 23, 0, 6)
        rubble(k, (rough,), A, -33, 33, 0.6, 13.4, rnd, 0.12, 0.05, 0.9)
        k.grid(tile, [[(x, 13.7, za + e * 0.5) for x in (-12, 5, 22, 38, 53.6)], [(x, 17.6, zn) for x in (-12, 5, 22, 38, 53.6)]], angle=20)
        for i in range(6):
            s = -27.5 + i * 11
            upright(k, stone, A, s - 5.5, 0, 13.4, 1.4, 0, 0.8)
            k.poly(glass_, *point(A, s, 5, 11.4, 0.75, 0.1))
            circle(k, rough, N, s, 20.2, 0.8, 1.1, 0.02, 0.14, 14)
            plate(k, dark, N, s, 20.2, 0.8, 0.08, 14)
    pitched(k, tile, -12, 53.6, c - 8.1, c + 8.1, 23, 28.4, "x")
    k.poly(stone, *[F(s, y, -0.8) for s, y in ((7.4, 23), (-7.4, 23), (0, 28.2))])
    wall(k, stone, facing(-11.8, c, -1, 0), -7.4, 7.4, 20, 23, 0, 6)
    k.poly(stone, *[facing(-11.8, c, -1, 0)(s, y) for s, y in ((-8, 23), (8, 23), (0, 28.3))])
    for x0, x1, z0, z1, h, up in ((-33.6, -11.8, -28.6, 27.6, 22, 5), (-49, -33.4, -7.8, 8.6, 24, 4.6), (-44.2, -33.4, -21.6, -7.8, 13, 2.4), (-44.2, -33.4, 8.6, 21.4, 13, 2.4)):
        along = "z" if z1 - z0 > x1 - x0 else "x"
        for n, B, half in onto(x0, x1, z0, z1):
            wall(k, stone, B, -half, half, 0, h, 0, 6)
            rubble(k, (rough,), B, -half, half, 0.6, h - 0.4, rnd, 0.1, 0.05, 0.9)
            end = (n in "NS") if along == "z" else (n in "EW")
            if end:
                k.poly(stone, B(-half, h), B(half, h), B(0, h + up))
                k.poly(glass_, *point(B, 0, h * 0.36, h * 0.86, min(1.8, half * 0.22), 0.1))
            else:
                for s in spread(-half, half, 7):
                    k.poly(glass_, *point(B, s, h * 0.42, h * 0.82, 0.7, 0.1))
            for e in (-1, 1):
                upright(k, stone, B, e * (half - 0.6), 0, h - 0.4, 1.2, 0, 0.6)
        pitched(k, tile, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, h, h + up, along)
    # ---- the tower: stone below, three storeys of round-arched lights, four gables and a brick needle.
    tx, tz, r = -33.8, 19.0, 3.7
    for i in range(4):
        B = around(TAU * i / 4, r, 0, tx, tz)
        wall(k, stone, B, -r, r, 0, 45, 0, 4)
        rubble(k, (rough,), B, -r, r, 14, 44, rnd, 0.16, 0.05, 0.8)
        for e in (-1, 1):
            upright(k, rough, B, e * (r - 0.4), 14, 45, 0.8, 0, 0.22)
        for y, n, w in ((25, 1, 0.7), (31.4, 2, 0.75), (37.8, 3, 0.72)):
            for j in range(n):
                s = (j - (n - 1) / 2) * 1.7
                arched(k, dark, B, s, y, y + 4.2, w, 0.08, 10)
                hoop(k, brick, B, s, y + 4.2 - w, w, 0.24, 0.02, 0.18, 10)
            for j in range(n - 1):
                k.column(white, B, (j - (n - 2) / 2) * 1.7, 0.12, y, y + 3.4, 0.14, 8)
            k.box(rough, (2 * r + 0.6, 0.35, 0.6), (0, y - 0.6, 0), B)
            corbels(k, rough, B, r, y + 5.6, 0.22, 0.75, 0.5, 0.24)
        k.box(rough, (2 * r + 0.9, 0.5, 0.9), (0, 44.6, 0), B)
        k.poly(brick, B(-r, 45), B(r, 45), B(0, 50.4))
        k.pipe(rough, [B(-r - 0.2, 45, 0.05), B(0, 50.7, 0.05), B(r + 0.2, 45, 0.05)], 0.2, 4)
        circle(k, white, B, 0, 46.9, 0.6, 0.85, 0.02, 0.14, 12)
        plate(k, dark, B, 0, 46.9, 0.6, 0.08, 12)
    k.turned(brick, [(3.6, 45), (3.55, 47), (0.12, 65.4)], 8, (tx, 0, tz), turn=math.pi / 8, angle=15)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.pipe(rough, [(tx + 3.55 * math.cos(t), 47, tz + 3.55 * math.sin(t)), (tx, 65.4, tz)], [0.14, 0.05], 4)
    k.ball(dark, 0.5, (tx, 65.9, tz), segs=8, rings=6)
    k.pipe(dark, [(tx, 66.2, tz), (tx, 68.6, tz)], 0.07, 4)
    # ---- the wall of tombs to the right of the front, and an obelisk on its bronze tortoises in the square.
    B = facing(54.0, -24.6, 1, 0)
    wall(k, stone, B, -9.6, 9.6, 0, 5.6, 0, 4)
    wall(k, stone, facing(52.6, -24.6, -1, 0), -9.6, 9.6, 0, 5.6, 0, 4)
    k.grid(tile, [[B(-9.9, 5.6, 0.5), B(9.9, 5.6, 0.5)], [B(-9.9, 6.3, -0.7), B(9.9, 6.3, -0.7)], [B(-9.9, 5.6, -1.9), B(9.9, 5.6, -1.9)]], angle=20)
    for i in range(7):
        s = -8.2 + i * 2.75
        k.poly(plaster, *point(B, s, 1.7, 4.4, 0.95, 0.06))
        for j in range(8):
            t0, t1 = math.pi * j / 8, math.pi * (j + 1) / 8
            k.poly(green if j % 2 else white, *[B(s + q * math.cos(t), 3.2 + q * 1.15 * math.sin(t), 0.14) for q, t in ((0.95, t0), (1.32, t0), (1.32, t1), (0.95, t1))])
        k.box(white, (2.3, 1.1, 0.5), (s, 0.4, 0.2), B)
        framed(k, green, B, s - 0.9, s + 0.9, 0.62, 1.32, 0.1, 0.47)
        stripes_at = s + 1.375
        for j in range(5):
            k.box(green if j % 2 else white, (0.36, 0.36, 0.3), (stripes_at, 1.4 + j * 0.36, 0.1), B)
    for ox, oz in ((88.2, -15.6), (167.0, -2.0)):
        for w, y0, y1 in ((3.4, -1.5, 0.5), (2.6, 0.5, 0.9), (2.1, 0.9, 2.9), (2.5, 2.9, 3.3)):
            k.box(step, (w, y1 - y0, w), (ox, y0, oz))
        for a in (-1, 1):
            for b in (-1, 1):
                k.ball(dark, 0.26, (ox + a * 0.62, 3.5, oz + b * 0.62), (1.3, 0.8, 1.0), 8, 5)
        k.box(rose, (1.5, 7.4, 1.5), (ox, 3.7, oz), None, 0.6)
        k.turned(rose, [(0.64, 11.1), (0.02, 12.0)], 4, (ox, 0, oz), turn=math.pi / 4, angle=20)
        k.turned(dark, [(0.08, 11.9), (0.08, 12.4), (0.4, 12.8), (0.1, 13.2), (0.28, 13.6), (0.02, 14.2)], 8, (ox, 0, oz))
    return k.node("santa-maria-novella", 6.0, 0.5, 12)


BUILD = {"palazzo-vecchio": palazzo_vecchio, "santa-croce": santa_croce, "santa-maria-novella": santa_maria_novella}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

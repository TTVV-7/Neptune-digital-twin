"""Florence for City Drive, as europe.py: Palazzo Vecchio with its loggia and fountain, Santa Croce, Santa Maria Novella.
  python europe_florence.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop, off, rubble  # noqa: E402
from europe_naples import prism  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_verona import tails  # noqa: E402
from europe_windsor import teeth  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import glass, ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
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


BUILD = {"palazzo-vecchio": palazzo_vecchio}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

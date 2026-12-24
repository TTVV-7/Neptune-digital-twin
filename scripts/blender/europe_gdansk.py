"""Gdańsk for City Drive, as europe.py: the medieval harbour crane, the town hall, Artus Court with Neptune before it, St Mary's great brick church, the armoury.
  python europe_gdansk.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import sculpt  # noqa: E402
from europe_bern import dial  # noqa: E402
from europe_flanders import cube, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched, quoins  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import fence  # noqa: E402
from europe_zurich import sides8  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


def crosswin(k, trim, dark, F, s, y, w, h, d=0.0, across=2, up=2, t=0.16):
    """A big Dutch window: stone mullions in a cross, small panes behind them."""
    k.poly(dark, F(s - w, y, d + 0.05), F(s + w, y, d + 0.05), F(s + w, y + h, d + 0.05), F(s - w, y + h, d + 0.05))
    for i in range(across + 1):
        upright(k, trim, F, mix(s - w, s + w, i / across), y - t / 2, y + h + t / 2, t, d + 0.05, d + 0.17)
    for i in range(up + 1):
        ledge(k, trim, F, s - w - t / 2, s + w + t / 2, mix(y, y + h, i / up) - t / 2, t, d + 0.05, d + 0.17)


def scroll(k, m, F, s, y, r, d, e, w=0.35):
    """A volute standing on a ledge: a curl seen from the front, some thickness to it."""
    pts = [(s + e * r * q, y + r * p) for q, p in ((1.0, 0.0), (1.05, 0.35), (0.72, 0.62), (0.3, 0.75), (0.12, 1.15), (0.0, 1.7))]
    back = [(s, y)]
    out = [F(a, b, d) for a, b in pts + back]
    k.poly(m, *(out if e < 0 else out[::-1]))
    k.grid(m, [[F(a, b, d) for a, b in pts], [F(a, b, d - w) for a, b in pts]], angle=40)
    c = (s + e * r * 0.68, y + r * 0.3)
    k.grid(m, [disc(F, r * q, d + g, c[0], c[1], 10) for q, g in ((0.32, 0.0), (0.3, 0.1), (0.16, 0.1), (0.14, 0.02))], True, 40)


# ------------------------------------------------------------------------ the crane
def zuraw():
    # heading 111.5: x to the river, z along the quay to the south; the wooden shaft between two round-fronted brick towers.
    k = Kit()
    brick, brick2, trim = mat("zu_brick", 0x96604B, 0.95), mat("zu_brick2", 0x824F3E, 0.96), mat("zu_trim", 0xC9BBA2, 0.9)
    wood, wood2, dark = mat("zu_wood", 0x6E4B3A, 0.92), mat("zu_wood2", 0x583B2D, 0.94), mat("zu_dark", 0x1D1917, 0.9)
    tile, ridge, iron = mat("zu_tile", 0xB4553B, 0.88), mat("zu_ridge", 0x9C4630, 0.9), mat("zu_iron", 0x2B2C2C, 0.6, 0.3)
    green, gold = mat("zu_green", 0x6F8074, 0.8), mat("zu_gold", 0xC9A24A, 0.5, 0.4)
    E = 16.4

    # ---- the two towers: round to the river, flat behind.
    for zc, r in ((10.0, 5.4), (-9.6, 5.6)):
        cx = -1.3
        N = 9
        arc = [(cx + math.sin(math.pi * i / N) * r, zc - math.cos(math.pi * i / N) * r) for i in range(N + 1)]
        run = [(-7.2, zc - r)] + arc + [(-7.2, zc + r)]
        for i, (p, q) in enumerate(zip(run, run[1:])):
            dx, dz = q[0] - p[0], q[1] - p[1]
            l = math.hypot(dx, dz)
            G = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dz / l, -dx / l)
            h = l / 2
            wall(k, brick, G, -h, h, 0, E, 0, 2.1)
            ledge(k, brick2, G, -h, h, 0, 1.0, 0, 0.12)
            for y in (6.4, 12.0, E - 0.5):
                ledge(k, brick2, G, -h - 0.02, h + 0.02, y, 0.3, 0, 0.16)
            if i % 3 == 2:
                for y in (8.0, 3.4):
                    k.poly(dark, G(-0.5, y, 0.04), G(0.5, y, 0.04), G(0.5, y + 1.3, 0.04), G(-0.5, y + 1.3, 0.04))
                    k.poly(green, G(-0.46, y, 0.07), G(-0.04, y, 0.07), G(-0.04, y + 1.26, 0.07), G(-0.46, y + 1.26, 0.07))
                    k.poly(green, G(0.04, y, 0.07), G(0.46, y, 0.07), G(0.46, y + 1.26, 0.07), G(0.04, y + 1.26, 0.07))
                arched(k, dark, G, 0, 13.0, 14.6, 0.36, 0.04, 6)
            elif i % 3 == 1:
                arched(k, dark, G, 0, 13.0, 14.6, 0.36, 0.04, 6)
            for s in spread(-h, h, 0.9):
                k.box(brick2, (0.4, 0.36, 0.3), (s, E - 0.9, 0.1), G)
        o = r + 0.75
        eave = [(-7.6, E - 0.2, zc - o)] + [(cx + math.sin(math.pi * i / N) * o, E - 0.2, zc - math.cos(math.pi * i / N) * o) for i in range(N + 1)] + [(-7.6, E - 0.2, zc + o)]
        top = [(-7.6, 24.6, zc)] + [(cx, 24.6, zc)] * (N + 1) + [(-7.6, 24.6, zc)]
        rows = [[tuple(mix(a, b, t) for a, b in zip(p, q)) for p, q in zip(eave, top)] for t in (0, 0.33, 0.66)]
        k.grid(tile, rows, angle=12)
        for i in range(len(eave) - 1):
            if top[i] == top[i + 1]:
                k.poly(tile, rows[2][i], rows[2][i + 1], top[i])
            else:
                k.poly(tile, rows[2][i], rows[2][i + 1], top[i + 1], top[i])
        for p, q in list(zip(eave, top))[1:-1:3]:
            k.pipe(ridge, [p, q], 0.13, 4)
        k.pipe(ridge, [(-7.6, 24.65, zc), (cx, 24.65, zc)], 0.16, 4)
        k.pipe(iron, [(cx, 24.6, zc), (cx, 26.4, zc)], 0.05, 4)
        k.poly(iron, (cx, 25.7, zc), (cx, 25.7, zc + 0.8), (cx, 26.2, zc + 0.6), (cx, 26.2, zc))
        B = facing(-7.2, zc, -1, 0)
        wall(k, brick, B, -r, r, 0, E, 0, 2.6)
        for s in (-2.6, 0, 2.6):
            for y in (3.0, 7.6, 12.0):
                pane(k, trim, dark, B, s, y, 0.55, 1.7, 0.12)
        k.poly(brick, B(-r, E, 0), B(r, E, 0), B(0, 24.3, 0))
    # A sundial on the southern tower.
    G = facing(-1.3 + math.sin(math.pi * 0.72) * 5.4, 10.0 - math.cos(math.pi * 0.72) * 5.4, math.sin(math.pi * 0.72), -math.cos(math.pi * 0.72))
    k.poly(trim, *disc(G, 0.85, 0.16, 0, 13.6, 16))
    k.grid(gold, [disc(G, q, 0.2, 0, 13.6, 16) for q in (0.62, 0.7)], True)
    # ---- between them: a brick house behind, the wooden shaft in front, leaning out twice and then again at the top.
    H = 27.2
    for e in (-1, 1):
        G = facing(-2.4, e * 4.0, 0, e)
        wall(k, brick, G, -4.8, 4.8, 0, H, 0, 2.6)
        ledge(k, brick2, G, -4.8, 4.8, H - 0.8, 0.5, 0, 0.2)
    B = facing(-7.2, 0, -1, 0)
    wall(k, brick, B, -4.2, 4.2, 0, H, 0, 2.6)
    k.poly(brick, B(-4.2, H, 0), B(4.2, H, 0), B(0, H + 4.4, 0))
    arched(k, dark, B, 0, 0, 4.4, 1.7, 0.05, 9)
    for y in (7.4, 12.2, 17.0, 21.8):
        for s in (-2.2, 0, 2.2):
            pane(k, trim, dark, B, s, y, 0.55, 1.8, 0.12)
    prof = [(4.6, 7.0), (8.2, 7.0), (9.6, 8.5), (20.0, 8.5), (21.6, 9.1), (24.0, 9.1), (26.4, 11.2), (H, 11.2)]
    w = 4.05
    for i in range(18):
        a, b = mix(-w, w, i / 18), mix(-w, w, (i + 1) / 18)
        m = wood if i % 2 else wood2
        k.grid(m, [[(x + (0.05 if i % 2 else 0.0), y, -a) for y, x in prof], [(x + (0.05 if i % 2 else 0.0), y, -b) for y, x in prof]], angle=20)
    for e in (-1, 1):
        for j in range(12):
            a, b = mix(2.2, 11.2, j / 12), mix(2.2, 11.2, (j + 1) / 12)
            low, high = [], []
            for x in (a, b):
                ys = 4.6
                for (y0, x0), (y1, x1) in zip(prof, prof[1:]):
                    if x > x0 + 1e-6 and x1 > x0:
                        ys = mix(y0, y1, min(1, (x - x0) / (x1 - x0)))
                low.append((x, ys, e * w))
                high.append((x, H, e * w))
            n = 6
            k.grid(wood if j % 2 else wood2, [[tuple(mix(p[q], r[q], t / n) for q in range(3)) for p, r in zip(low, high)][:: e] for t in range(n + 1)], angle=20)
        for y in (9.6, 14.6, 20.0, 24.0):
            k.box(wood2, (6.0 if y < 21 else 6.8, 0.3, 0.16), (5.4, y, e * (w + 0.05)))
        for x, y in ((4.0, 17.0), (6.0, 17.0), (4.0, 22.4), (6.4, 22.4), (4.6, 12.0)):
            k.poly(dark, *[(x + u, y + v, e * (w + 0.06)) for u, v in ((-0.3, 0), (0.3, 0), (0.3, 0.7), (-0.3, 0.7))][:: -e])
        # The braces under the top's overhang.
        for x0, y0, x1, y1 in ((9.0, 22.4, 11.0, 26.0), (6.9, 6.2, 8.4, 9.4)):
            k.pipe(wood2, [(x0, y0, e * (w - 0.2)), (x1, y1, e * (w - 0.2))], 0.18, 4)
    F = facing(0, 0, 1, 0)
    for y, x in prof[2:]:
        k.box(wood2, (2 * w + 0.2, 0.34, 0.3), (0, y - 0.2, x), F)
    for y, h, x in ((5.4, 2.0, 7.0), (10.6, 2.2, 8.5), (13.8, 2.2, 8.5), (17.0, 2.2, 8.5), (21.9, 1.8, 9.1), (24.5, 1.6, 10.2)):
        q = 0.0 if y < 24 else 0.45
        k.poly(dark, F(-0.62, y, x + 0.09), F(0.62, y, x + 0.09), F(0.62, y + h, x + 0.09 + 1.0 * q), F(-0.62, y + h, x + 0.09 + 1.0 * q))
        for s in (-0.95, 0.95):
            k.poly(wood, F(s - 0.3, y, x + 0.12), F(s + 0.3, y, x + 0.12), F(s + 0.3, y + h, x + 0.12 + 1.0 * q), F(s - 0.3, y + h, x + 0.12 + 1.0 * q))
    # The great wheel's jib: two beams, a hood, the rope and its hook.
    for s in (-0.7, 0.7):
        k.box(wood2, (0.36, 0.5, 2.0), (s, 26.3, 12.0), F)
    for e in (-1, 1):
        k.poly(tile, *[F(s, y, x) for s, y, x in ((0, 30.4, 9.6), (0, 30.0, 13.4), (e * 1.6, 28.0, 13.4), (e * 1.6, 28.0, 11.2))][:: e])
        k.poly(wood2, *[F(s, y, x) for s, y, x in ((e * 1.4, 26.6, 11.2), (e * 1.4, 26.6, 13.0), (e * 1.4, 28.2, 13.0), (e * 1.4, 28.2, 11.2))][:: e])
    k.poly(wood2, F(-1.4, 27.0, 13.0), F(1.4, 27.0, 13.0), F(1.4, 28.2, 13.0), F(0, 29.9, 13.0), F(-1.4, 28.2, 13.0))
    for y in (26.4,):
        c = F(0, y + 0.4, 12.6)
        k.turned(iron, [(0.45, -0.2), (0.45, 0.2)], 10, c)
        k.pipe(iron, [c, F(0, 3.4, 12.6)], 0.05, 4)
        k.pipe(iron, [F(0, 3.4, 12.6), F(0.25, 3.0, 12.6), F(0, 2.7, 12.6), F(-0.25, 2.9, 12.6)], 0.07, 4)
    # The passage: posts, a black opening, the two tiled skirts either side.
    k.poly(dark, F(-w, 0, 2.6), F(w, 0, 2.6), F(w, 4.6, 2.6), F(-w, 4.6, 2.6))
    for s in (-3.8, -1.7, 1.7, 3.8):
        for x in (3.4, 6.7):
            k.box(wood2, (0.42, 4.6, 0.42), (s, 0, x), F)
    k.box(wood2, (2 * w + 0.3, 0.5, 5.0), (0, 4.3, 4.6), F)
    for e in (-1, 1):
        lo, hi = [(7.4, 3.6, e * 6.1), (2.6, 3.6, e * 6.1)], [(7.0, 9.0, e * 4.05), (2.6, 9.0, e * 4.05)]
        k.poly(tile, *((lo + hi[::-1]) if e < 0 else (lo + hi[::-1])[::-1]))
        k.poly(wood, *[(7.35, y, e * z) for y, z in ((3.6, 6.1), (3.6, 4.0), (9.0, 4.0))][:: e])
        k.poly(wood, *[(7.3, y, e * z) for y, z in ((3.6, 6.1), (3.6, 4.0), (9.0, 4.0))][:: -e])
        k.box(wood2, (4.9, 0.3, 0.3), (5.0, 3.4, e * 6.0))
        k.pipe(wood2, [(7.2, 0.4, e * 4.0), (7.2, 3.6, e * 5.9)], 0.16, 4)
    # The roof over both, hipped at the river end.
    y0, y1, z = H - 0.2, 32.0, 4.8
    for e in (-1, 1):
        for j, (p, q) in enumerate(((0, 0.33), (0.33, 0.66), (0.66, 1))):
            k.grid(tile, [[(mix(x, min(x, 8.8), t), mix(y0, y1, t), e * z * (1 - t)) for x in (-7.8, -3, 2, 7, 12.0)] for t in (p, q)], angle=20)
        k.pipe(ridge, [(12.0, y0, e * z), (8.8, y1, 0)], 0.13, 4)
    k.poly(tile, (12.0, y0, -z), (12.0, y0, z), (8.8, y1, 0))
    k.poly(wood2, (12.0, y0 - 0.02, -z), (12.0, y0 - 0.02, z), (2.0, y0 - 0.02, z), (2.0, y0 - 0.02, -z))
    k.pipe(ridge, [(-7.8, y1, 0), (8.8, y1, 0)], 0.17, 4)
    k.pipe(iron, [(8.6, y1, 0), (8.6, y1 + 2.6, 0)], 0.06, 4)
    k.poly(gold, (8.6, y1 + 1.6, 0), (10.0, y1 + 1.7, 0), (10.4, y1 + 2.4, 0), (8.6, y1 + 2.2, 0))
    return k.node("zuraw-gdansk", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the town hall
def townhall():
    # heading 118.75: x to the Long Market, z to Długa street; the tower stands on Długa at x 2, z 14.
    k = Kit()
    brick, brick2, trim = mat("gt_brick", 0xA5695A, 0.95), mat("gt_brick2", 0x8D5446, 0.96), mat("gt_trim", 0xC4B9A6, 0.9)
    dark, tile, green = mat("gt_dark", 0x33383A, 0.3, 0.25), mat("gt_tile", 0xA8523C, 0.88), mat("gt_green", 0x3F6B5C, 0.55, 0.2)
    green2, gold, pale = mat("gt_green2", 0x2C4A42, 0.55, 0.25), mat("gt_gold", 0xD2A443, 0.4, 0.5), mat("gt_pale", 0xC9A79B, 0.92)
    face, door, stone = mat("gt_face", 0x3E6A60, 0.6), mat("gt_door", 0x3C2C22, 0.8), mat("gt_stone", 0xA9A294, 0.92)
    T = 27.6

    # ---- the front to the Long Market: three floors of big windows, then the blind arches and a crest between two turrets.
    zc, h = 10.6, 7.7
    X = 20.0
    G = facing(X, zc, 1, 0)
    wall(k, brick, G, -h, h, 0, T, 0, 2.6)
    k.box(stone, (2 * h + 0.3, 1.1, 0.4), (0, 0, 0), G)
    for y in (5.4, 11.6, 16.2):
        ledge(k, trim, G, -h, h, y, 0.3, 0, 0.2)
    for i in range(4):
        s = mix(-h, h, (i + 0.5) / 4)
        crosswin(k, trim, dark, G, s, 1.6, 0.85, 3.0, 0, 2, 3)
        crosswin(k, trim, dark, G, s, 6.6, 0.95, 4.2, 0, 2, 3)
        crosswin(k, trim, dark, G, s, 12.4, 0.9, 3.0, 0, 2, 2)
        for y in (17.6, 20.4, 22.9):
            pane(k, trim, dark, G, s, y, 0.46, 1.1, 0.16, -0.0, True)
        # The blind arch over each row, its pale round.
        k.grid(brick2, [[G(s + math.cos(math.pi * j / 8) * r, 24.0 + math.sin(math.pi * j / 8) * r, d) for j in range(9)] for r, d in ((1.35, 0.03), (1.35, 0.3), (1.75, 0.3), (1.8, 0))], angle=30)
        k.poly(pale, *disc(G, 0.42, 0.06, s, 24.55, 12))
    for i in range(5):
        s = mix(-h + 0.35, h - 0.35, i / 4)
        upright(k, brick2, G, s, 16.6, 24.2, 0.6, 0, 0.32)
    k.cornice(trim, G, -h, h, [(0, 26.0), (0.3, 26.2), (0.6, 26.6), (0.6, 26.9), (0, 27.0)], False)
    rail(k, stone, G, -h + 1.2, h - 1.2, T - 0.6, 1.5, 0.1, 0.55)
    for s in spread(-h + 2, h - 2, 3.4):
        k.box(stone, (0.5, 0.9, 0.5), (s, T + 0.9, 0.1), G, 0.4)
    for e in (-1, 1):
        x, z = X - 0.3, zc + e * (h - 0.1)
        k.turned(stone, [(0.2, 15.0), (0.9, 16.4), (1.55, 17.6), (1.6, 18.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(brick, [(1.5, 18.0), (1.5, 21.5), (1.5, 25.0), (1.5, 30.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i, a, S, q in sides8(x, z, 1.5):
            for y in (19.6, 23.4):
                k.poly(dark, S(-0.24, y, 0.04), S(0.24, y, 0.04), S(0.24, y + 1.2, 0.04), S(-0.24, y + 1.2, 0.04))
            for y in (18.0, 21.8, 26.2, 29.6):
                ledge(k, trim, S, -q, q, y, 0.3, 0, 0.14)
            u, v = math.cos(a + math.pi / 8), math.sin(a + math.pi / 8)
            k.pipe(green2, [(x + u * 1.15, 30.0, z + v * 1.15), (x + u * 1.15, 32.6, z + v * 1.15)], 0.13, 5)
        k.turned(green2, [(1.75, 29.9), (1.75, 30.2), (0.7, 30.2)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(green2, [(0.6, 30.2), (0.6, 32.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(green, [(1.75, 32.4), (1.75, 32.8), (1.35, 33.2), (1.45, 34.0), (0.9, 34.9), (0.35, 35.6), (0.28, 36.2), (0.5, 36.6), (0.1, 37.4), (0.05, 40.0)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
        k.ball(gold, 0.26, (x, 38.0, z), segs=7, rings=5)
        k.poly(gold, (x, 39.2, z), (x, 39.2, z + 0.9), (x, 39.7, z + 0.7), (x, 39.7, z))
    # The block behind it, roofed to the west.
    for e, zz in ((-1, zc - h), (1, zc + h)):
        S = facing(14.0, zz, 0, e)
        top = 22.0
        wall(k, brick, S, -6.0, 6.0, 0, top, 0, 2.6)
        k.box(stone, (12.0, 1.1, 0.4), (0, 0, 0), S)
        for y in (5.4, 11.6, 16.2):
            ledge(k, trim, S, -6, 6, y, 0.3, 0, 0.2)
        for s in (-3.8, 0, 3.8):
            crosswin(k, trim, dark, S, s, 1.8, 0.8, 2.6, 0, 2, 2)
            crosswin(k, trim, dark, S, s, 6.6, 0.95, 4.2, 0, 2, 3)
            crosswin(k, trim, dark, S, s, 12.4, 0.9, 3.0, 0, 2, 2)
        k.poly(brick, S(-6.0, top, 0), S(6.0, top, 0), *([S(6.0, T, 0)] if S(6, 0, 0)[0] > S(-6, 0, 0)[0] else [S(-6.0, T, 0)]))
    B = facing(8.0, zc, -1, 0)
    k.poly(tile, (X - 0.4, T - 0.4, zc - h - 0.2), (X - 0.4, T - 0.4, zc + h + 0.2), (8.0, 21.9, zc + h + 0.2), (8.0, 21.9, zc - h - 0.2))
    # ---- the wing along Długa, the north wing, the court's low front.
    a, b = -16.4, 8.0
    S = facing((a + b) / 2, zc + h - 0.6, 0, 1)
    w = (b - a) / 2
    wall(k, brick, S, -w, w, 0, 17.6, 0, 2.6)
    k.box(stone, (2 * w, 1.1, 0.4), (0, 0, 0), S)
    for y in (5.4, 11.6):
        ledge(k, trim, S, -w, w, y, 0.3, 0, 0.2)
    k.cornice(trim, S, -w, w, [(0, 16.9), (0.3, 17.1), (0.5, 17.5), (0, 17.8)], True)
    for i in range(6):
        s = mix(-w, w, (i + 0.5) / 6)
        x = S(s, 0, 0)[0]
        if not -2.6 < x < 7.0:
            crosswin(k, trim, dark, S, s, 1.8, 0.8, 2.6, 0, 2, 2)
            crosswin(k, trim, dark, S, s, 6.6, 0.95, 4.2, 0, 2, 3)
            crosswin(k, trim, dark, S, s, 12.4, 0.9, 3.4, 0, 2, 2)
    W = facing(a, zc, -1, 0)
    wall(k, brick, W, -7.1, 7.1, 0, 17.6, 0, 2.6)
    k.grid(brick, [[W(mix(-7.1, 7.1, i / 6) * (1 - t), 17.6 + 7.6 * t, 0) for i in range(7)] for t in (0, 0.33, 0.66, 0.98)], angle=20)
    for y in (2.0, 7.0, 12.6):
        for s in (-4.4, 0, 4.4):
            crosswin(k, trim, dark, W, s, y, 0.85, 3.0, 0, 2, 2)
    N = facing((a + b) / 2, 3.4, 0, -1)
    wall(k, brick, N, -w, w, 0, 17.6, 0, 3)
    pitched(k, tile, a - 0.3, b + 5.0, 2.9, 18.2, 17.6, 25.4)
    # (Its own green-tipped turret at the west corner.)
    x, z = a, zc + 6.6
    k.turned(stone, [(0.2, 13.4), (1.1, 15.4), (1.2, 15.8)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.turned(brick, [(1.1, 15.8), (1.1, 22.6), (1.35, 23.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.turned(green, [(1.4, 23.0), (0.08, 30.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for q0, q1, z0, z1, y, ry, along in ((-16.4, -4.0, -11.0, 3.4, 15.0, 21.0, "z"), (-20.0, -16.4, -16.0, -6.0, 9.0, 12.0, "z")):
        cube(k, brick, q0, q1, z0, z1, 0, y, 3)
        pitched(k, tile, q0 - 0.4, q1 + 0.4, z0 - 0.3, z1 + 0.3, y, ry, along)
        for e, z in ((-1, z0), (1, z1)):
            V = facing((q0 + q1) / 2, z, 0, e)
            k.poly(brick, V(-(q1 - q0) / 2, y, 0), V((q1 - q0) / 2, y, 0), V(0, ry, 0))
        for x, e in ((q0, -1), (q1, 1)):
            V = facing(x, (z0 + z1) / 2, e, 0)
            for s in spread(-(z1 - z0) / 2 + 2, (z1 - z0) / 2 - 2, 3.4):
                for yy in (2.0, 6.4, 10.8):
                    if yy + 2 < y:
                        crosswin(k, trim, dark, V, s, yy, 0.7, 2.4, 0, 2, 2)
    cube(k, brick, -4.0, 7.4, -16.4, -13.0, 0, 6.4, 3)
    cube(k, brick, 6.4, 7.4, -13.0, 3.0, 0, 6.4, 3)
    # ---- the doorstep on Długa: a double stair, columns, a carved gable.
    cx, cz = 2.1, 14.0
    D = facing(cx, zc + h + 0.9, 0, 1)
    k.box(stone, (3.4, 2.4, 2.4), (0, 0, 1.0), D)
    for e in (-1, 1):
        for j in range(8):
            k.box(stone, (0.5, 2.4 - j * 0.3, 1.8), (e * (1.9 + j * 0.48), 0, 1.1), D)
        rail(k, stone, facing(cx + e * 3.7, zc + h + 2.9, 0, 1), -2.0, 2.0, 0.6, 1.0, 0, 0.5)
        k.turned(stone, [(0.34, 2.4), (0.3, 2.7), (0.24, 6.0), (0.4, 6.4)], 10, D(e * 1.25, 0, 0.8)[:1] + (0,) + D(e * 1.25, 0, 0.8)[2:])
    k.box(stone, (3.6, 0.7, 1.6), (0, 6.4, 0.5), D)
    k.poly(stone, D(-1.8, 7.1, 1.2), D(1.8, 7.1, 1.2), D(0.9, 8.9, 1.0), D(-0.9, 8.9, 1.0))
    arched(k, door, D, 0, 2.4, 6.0, 0.95, 0.16, 9)
    # ---- the tower: plain below, tall blind arches, a gilt dial to every side.
    x0, x1, z0, z1, Q = cx - 4.3, cx + 4.3, cz - 4.3, cz + 4.9, 50.0
    cz = (z0 + z1) / 2
    for name, G, h in onto(x0, x1, z0, z1):
        wall(k, brick, G, -h, h, 0, Q, 0, 2.7)
        for y in (17.6, 27.0, 35.4, 43.6):
            ledge(k, trim, G, -h - 0.02, h + 0.02, y, 0.32, 0, 0.22)
        for y in (9.0, 13.0, 19.4, 23.0):
            for s in (-1.6, 1.6):
                arched(k, dark, G, s, y, y + 1.9, 0.38, 0.05, 6)
        for y0, y1, n in ((28.2, 34.8, 4), (36.4, 43.0, 4)):
            for i in range(n):
                s = mix(-h + 0.4, h - 0.4, (i + 0.5) / n)
                k.poly(pale if i in (0, n - 1) else dark, *ogive(G, s, y0, y1, 0.6, 0.05, 4))
                k.grid(brick2, [ogive(G, s, y0, y1, 0.6, 0.05, 4), ogive(G, s, y0, y1, 0.6, 0.24, 4), ogive(G, s, y0 - 0.2, y1 + 0.4, 0.84, 0.24, 4)], angle=30)
                if i not in (0, n - 1):
                    upright(k, trim, G, s, y0, y1 - 1.0, 0.1, 0.06, 0.12)
        dial(k, G, face, gold, 46.9, 2.55, 0.14, 0, False)
        k.cornice(trim, G, -h, h, [(0, Q - 0.6), (0.4, Q - 0.4), (0.8, Q), (0.8, Q + 0.3), (0, Q + 0.4)], True)
        rail(k, trim, G, -h - 0.4, h + 0.4, Q + 0.3, 1.2, 0.4, 0.5)
        for s in (-h + 0.3, h - 0.3):
            upright(k, brick2, G, s, 27.4, Q - 0.6, 0.6, 0, 0.26)
    k.poly(green2, (x0, Q + 0.2, z0), (x1, Q + 0.2, z0), (x1, Q + 0.2, z1), (x0, Q + 0.2, z1))

    def tier(r, y0, y1, posts=0.16, core=0.55, m=green2, heads=True):
        """An open storey of the spire: eight posts with arches, a dark core."""
        k.turned(green2, [(r * core, y0), (r * core, y1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i, a, G, h in sides8(cx, cz, r):
            u, v = math.cos(a + math.pi / 8), math.sin(a + math.pi / 8)
            k.pipe(m, [(cx + u * r, y0, cz + v * r), (cx + u * r, y1, cz + v * r)], posts, 5)
            if heads:
                k.grid(m, [[G(math.cos(math.pi * j / 6) * h * 0.86, y1 - h * 0.9 + math.sin(math.pi * j / 6) * h * 0.86, 0.02) for j in range(7)], [G(mix(h, -h, j / 6), y1 + 0.05, 0.02) for j in range(7)]], angle=30)

    def turn8(m, prof, ang=30):
        k.turned(m, prof, 8, (cx, 0, cz), turn=math.pi / 8, angle=ang)

    turn8(green, [(3.9, Q + 0.2), (3.7, Q + 1.4), (3.25, Q + 1.9)])
    for i, a, G, h in sides8(cx, cz, 3.2):
        wall(k, green, G, -h, h, Q + 1.8, 55.6, 0, 2)
        k.poly(green2, *ogive(G, 0, Q + 2.4, 55.0, h * 0.62, 0.05, 4))
        upright(k, green, G, -h, Q + 1.8, 55.6, 0.4, 0, 0.25)
        k.box(green, (0.5, 1.6, 0.5), (h, 55.6, 0.1), G, 0.1)
        k.ball(gold, 0.13, G(h, 57.3, 0.1), segs=5, rings=4)
    turn8(green, [(3.6, 55.4), (3.6, 55.9), (2.6, 56.3), (2.5, 57.8), (2.9, 58.2), (2.9, 58.7), (2.3, 58.8)])
    turn8(gold, [(2.93, 58.2), (2.97, 58.4), (2.93, 58.6)])
    tier(2.2, 58.7, 63.2)
    turn8(green2, [(2.6, 63.0), (2.75, 63.5), (2.5, 64.0)])
    turn8(gold, [(2.52, 64.0), (2.6, 64.3), (2.4, 64.6)])
    turn8(green, [(2.4, 64.5), (2.15, 65.3), (1.5, 66.1), (1.25, 66.8), (1.4, 67.0)])
    tier(1.1, 67.0, 69.6, 0.1)
    turn8(gold, [(1.3, 69.5), (1.45, 69.8), (1.3, 70.1)])
    turn8(green, [(1.3, 70.0), (1.05, 70.8), (0.55, 71.5), (0.45, 72.2)])
    turn8(gold, [(0.45, 72.2), (0.85, 72.8), (0.95, 73.4), (0.5, 74.3), (0.28, 75.4)], 50)
    turn8(green2, [(0.28, 75.4), (0.3, 76.2), (0.12, 76.6), (0.09, 78.6)])
    k.ball(gold, 0.32, (cx, 76.4, cz), segs=8, rings=5)
    # The gilded king with his banner on the very tip.
    statue(k, gold, (cx, 78.6, cz), 2.1, 0, triangles=170)
    k.pipe(gold, [(cx + 0.4, 78.8, cz + 0.4), (cx + 0.4, 81.8, cz + 0.4)], 0.05, 4)
    k.poly(gold, (cx + 0.4, 80.8, cz + 0.4), (cx + 0.4, 80.8, cz + 1.7), (cx + 0.4, 81.7, cz + 1.7), (cx + 0.4, 81.7, cz + 0.4))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = cx + sx * 3.7, cz + sz * 3.9
            k.turned(green2, [(0.62, Q + 0.3), (0.62, 52.6), (0.8, 52.8), (0.8, 53.1), (0.45, 53.6), (0.6, 54.3), (0.25, 55.0), (0.08, 55.6), (0.05, 57.6)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
            k.ball(gold, 0.27, (x, 55.9, z), segs=7, rings=5)
            k.poly(gold, (x, 56.9, z), (x, 56.9, z + 0.8), (x, 57.4, z + 0.8), (x, 57.4, z))
    return k.node("gdansk-town-hall", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ Artus Court, and Neptune
def artus():
    # heading 200: x to the Long Market, z to the west; the front at x 14, the fountain out at x 28.
    k = Kit()
    white, joint, trim = mat("ac_white", 0xCBD0D6, 0.92), mat("ac_joint", 0x8E949C, 0.95), mat("ac_trim", 0xD9D3C6, 0.9)
    glass, brick, tile = mat("ac_glass", 0x6E7F78, 0.3, 0.2), mat("ac_brick", 0x94604E, 0.95), mat("ac_tile", 0xA8523C, 0.88)
    stone, gold, bronze = mat("ac_stone", 0x9E978A, 0.92), mat("ac_gold", 0xCDA048, 0.45, 0.5), mat("ac_bronze", 0x35332C, 0.45, 0.5)
    door, black, water = mat("ac_door", 0x6A3524, 0.8), mat("ac_black", 0x2E2E30, 0.45, 0.1), mat("ac_water", 0x5D7F86, 0.12, 0.2)
    iron, red, pink = mat("ac_iron", 0x26282A, 0.6, 0.3), mat("ac_red", 0xB03A34, 0.8), mat("ac_pink", 0xC79A8A, 0.9)
    Z, h, X = 0.5, 8.7, 14.0
    G = facing(X, Z, 1, 0)
    B, C = 2.0, 17.2
    # ---- the front: three tall pointed windows in a white wall of drawn stones.
    wall(k, white, G, -h, h, 0, C, 0, 2.6)
    k.box(stone, (2 * h, B, 0.5), (0, 0, 0), G)
    for j in range(1, 26):
        y = B + j * 0.6
        ledge(k, joint, G, -h, h, y, 0.05, 0, 0.012)
    for j in range(25):
        for i in range(9):
            s = mix(-h, h, (i + (0.5 if j % 2 else 0.15)) / 9)
            if min(abs(s - q) for q in (-5.6, 0, 5.6)) > 2.0 or B + j * 0.6 > 14.8:
                upright(k, joint, G, s, B + j * 0.6, B + (j + 1) * 0.6, 0.05, 0, 0.013)
    for s in (-5.6, 0, 5.6):
        y0 = 4.4 if s else 7.4
        outer, inner = ogive(G, s, y0, 15.4, 2.25, 0.05, 8), ogive(G, s, y0, 14.7, 1.7, 0.05, 8)
        k.grid(white, [outer, ogive(G, s, y0, 15.4, 2.25, 0.3, 8), ogive(G, s, y0, 14.9, 1.86, 0.3, 8), inner], angle=30)
        k.poly(glass, *ogive(G, s, y0, 14.7, 1.72, 0.07, 8))
        for i in range(1, 6):
            q = s - 1.7 + 3.4 * i / 6
            upright(k, trim, G, q, y0, 13.6 - abs(q - s) * 1.0, 0.09, 0.08, 0.16)
        for i in range(int((13.8 - y0) / 0.75)):
            y = y0 + (i + 1) * 0.75
            w = 1.7 if y < 11.6 else 1.7 * max(0.2, 1 - ((y - 11.6) / 3.3) ** 1.6)
            ledge(k, trim, G, s - w, s + w, y, 0.07, 0.08, 0.14)
        for i in range(12):
            a = math.pi * (i + 0.5) / 12
            p = (s + math.cos(a) * 2.35, 12.0 + math.sin(a) * 3.3)
            q = (s + math.cos(a) * 3.2, 12.0 + math.sin(a) * 4.3)
            k.pipe(joint, [G(p[0], p[1], 0.03), G(q[0], q[1], 0.03)], 0.04, 3)
    # Four carved people on brackets between the windows.
    for s in (-8.1, -2.8, 2.8, 8.1):
        k.box(pink, (1.0, 0.9, 0.9), (s, 9.7, 0.4), G, -0.5)
        statue(k, pink, G(s, 10.6, 0.5), 2.3, 0, triangles=170)
    # The door up its steps.
    for j in range(7):
        k.box(stone, (7.0 + (6 - j) * 0.7, B / 7, 0.4 + (6 - j) * 0.36), (0, j * B / 7, (0.4 + (6 - j) * 0.36) / 2), G)
    k.box(trim, (5.0, 4.6, 0.7), (0, B, 0.35), G)
    arched(k, door, G, 0, B, 5.9, 1.3, 0.74, 9)
    k.grid(trim, [[G(math.cos(math.pi * j / 10) * r, 4.6 + math.sin(math.pi * j / 10) * r, d) for j in range(11)] for r, d in ((1.3, 0.76), (1.3, 0.95), (1.7, 0.95), (1.75, 0.7))], angle=30)
    for s in (-2.1, 2.1):
        k.turned(trim, [(0.3, B), (0.24, B + 0.3), (0.2, 6.0), (0.32, 6.4)], 9, (G(s, 0, 1.0)[0], 0, G(s, 0, 1.0)[2]))
    k.cornice(trim, G, -2.7, 2.7, [(0.6, 6.4), (1.2, 6.6), (1.4, 6.9), (0.0, 7.1)], True)
    # (The stair down to the cellar: a little slate dome on a hut.)
    k.box(stone, (2.4, 2.4, 2.4), (-5.6, 0, 1.9), G)
    c = G(-5.6, 0, 1.9)
    k.turned(black, [(1.6, 2.4), (1.5, 2.7), (1.0, 3.2), (1.05, 3.8), (0.5, 4.4), (0.08, 5.2), (0.05, 6.2)], 8, (c[0], 0, c[2]), turn=math.pi / 8, angle=40)
    k.poly(iron, G(-6.3, 0, 3.13), G(-4.9, 0, 3.13), G(-4.9, 2.0, 3.13), G(-6.3, 2.0, 3.13))
    # ---- the attic: a pierced band, four windows between columns and statues, scrolls and obelisks at its ends.
    k.cornice(trim, G, -h, h, [(0, C - 0.5), (0.3, C - 0.3), (0.55, C), (0.55, C + 0.25), (0, C + 0.3)], True)
    a, T = 6.2, 23.0
    F = facing(X - 0.4, Z, 1, 0)
    k.box(white, (2 * a, T - C, 1.0), (0, C, -0.4), F)
    k.box(trim, (2 * h, 1.2, 0.5), (0, C + 0.2, 0.0), F)
    for s in spread(-h + 0.6, h - 0.6, 1.1):
        k.poly(pink, *disc(F, 0.36, 0.28, s, C + 0.8, 10))
    for i in range(4):
        s = mix(-a, a, (i + 0.5) / 4)
        crosswin(k, trim, glass, F, s, 18.9, 0.92, 2.9, 0.1, 3, 4, 0.12)
    for i in range(5):
        s = mix(-a + 0.2, a - 0.2, i / 4)
        for q in (-0.28, 0.28):
            c = F(s + q, 0, 0.45)
            k.turned(trim, [(0.2, 18.7), (0.16, 19.0), (0.14, 21.8), (0.22, 22.1)], 7, (c[0], 0, c[2]))
        k.box(trim, (1.0, 0.3, 0.8), (s, 18.4, 0.3), F)
    for s in (-a / 2, a / 2):
        statue(k, trim, F(s, 18.7, 0.75), 2.0, 0, triangles=150)
    k.cornice(trim, F, -a, a, [(0.1, 22.0), (0.5, 22.3), (0.8, 22.6), (0.8, 22.9), (0, T)], True)
    rail(k, trim, F, -a, a, T, 1.3, 0.2, 0.42)
    for e in (-1, 1):
        scroll(k, trim, F, e * a, C + 1.4, 2.4, 0.2, e)
        k.turned(trim, [(0.42, C + 0.3), (0.42, C + 1.4), (0.55, C + 1.5), (0.36, C + 1.8), (0.08, C + 6.4)], 4, F(e * (h - 0.4), 0, -0.1)[:1] + (0,) + F(e * (h - 0.4), 0, -0.1)[2:], turn=math.pi / 4, angle=20)
        k.box(trim, (0.9, 2.8, 0.9), (e * (a - 0.3), T, 0.0), F)
        k.box(trim, (1.2, 0.3, 1.2), (e * (a - 0.3), T + 2.7, 0.0), F)
        statue(k, bronze, F(e * (a - 0.3), T + 3.0, 0.0), 1.5, 0, triangles=110)
    k.pipe(iron, [F(0, T, -0.4), F(0, T + 6.6, -0.4)], 0.06, 4)
    k.grid(red, [[F(0.05 + 0.5 * u, y - 0.1 * u * u, -0.4 + 0.22 * math.sin(u * 1.7)) for u in (0, 1, 2, 3, 4)] for y in (T + 6.4, T + 5.0)], angle=60)
    # ---- the hall behind.
    for e in (-1, 1):
        S = facing(1.0, Z + e * h, 0, e)
        wall(k, brick, S, -13.0, 13.0, 0, 14.0, 0, 3)
        for s in spread(-10, 10, 4.2):
            lancet(k, trim, glass, S, s, 5.0, 12.0, 1.0, 0.06, 0.22, 1)
    R = facing(-12.0, Z, -1, 0)
    wall(k, brick, R, -h, h, 0, 14.0, 0, 3)
    k.grid(brick, [[R(mix(-h, h, i / 6) * (1 - t), 14.0 + 8.0 * t, 0) for i in range(7)] for t in (0, 0.33, 0.66, 0.98)], angle=20)
    for s in (-5.2, 0, 5.2):
        lancet(k, trim, glass, R, s, 4.0, 12.0, 1.2, 0.06, 0.24, 2)
    k.poly(brick, *[(X - 0.9, y, Z + z) for y, z in ((C, -h), (C, h), (14.0, h), (14.0, -h))])
    pitched(k, tile, -12.4, X - 0.6, Z - h - 0.4, Z + h + 0.4, 14.0, 22.0)
    # ---- Neptune's fountain: a black cup on a carved foot, the god striding on it with his trident, an iron fence with gilt tips.
    fx, fz = 28.5, 0.5
    for r, y in ((4.9, 0.2), (4.5, 0.4)):
        k.turned(stone, [(r, 0), (r, y), (0.1, y)], 8, (fx, 0, fz), turn=math.pi / 8, angle=20)
    k.turned(stone, [(3.0, 0.4), (3.0, 1.1), (3.2, 1.2), (3.2, 1.4), (2.8, 1.4), (2.8, 1.0)], 12, (fx, 0, fz), angle=20)
    k.turned(water, [(2.9, 1.15), (0.1, 1.15)], 12, (fx, 0, fz))
    k.turned(trim, [(1.2, 1.0), (1.0, 1.5), (0.6, 1.9), (0.55, 2.6), (0.9, 3.0)], 10, (fx, 0, fz), angle=40)
    for i in range(4):
        q = TAU * i / 4 + 0.4
        k.ball(trim, 0.3, (fx + math.cos(q) * 1.3, 1.9, fz + math.sin(q) * 1.3), (1, 1.5, 1), 8, 5)
        k.ball(trim, 0.2, (fx + math.cos(q) * 1.45, 2.45, fz + math.sin(q) * 1.45), segs=7, rings=5)
        k.ball(gold, 0.22, (fx + math.cos(q) * 2.25, 3.35, fz + math.sin(q) * 2.25), (1, 1.2, 1), 7, 5)
        k.pipe(water, [(fx + math.cos(q) * 2.35, 3.2, fz + math.sin(q) * 2.35), (fx + math.cos(q) * 2.6, 2.5, fz + math.sin(q) * 2.6), (fx + math.cos(q) * 2.65, 1.2, fz + math.sin(q) * 2.65)], 0.035, 4)
    k.turned(black, [(0.6, 2.7), (1.4, 2.95), (2.1, 3.35), (2.4, 3.75), (2.4, 3.9), (2.2, 3.9), (1.6, 3.65), (0.1, 3.55)], 20, (fx, 0, fz), angle=40)
    k.turned(water, [(2.15, 3.8), (0.1, 3.8)], 14, (fx, 0, fz))
    k.turned(bronze, [(0.95, 3.6), (0.75, 4.1), (0.8, 4.4), (0.4, 4.6)], 9, (fx, 0, fz), angle=40)
    sculpt.someone(k, bronze, (fx, 4.55, fz), 2.7, 0.35, "stride", 900)
    k.pipe(bronze, [(fx - 1.1, 5.6, fz - 0.9), (fx + 1.6, 8.2, fz - 0.5)], 0.05, 5)
    for u in (-0.26, 0, 0.26):
        k.pipe(bronze, [(fx + 1.55, 8.15, fz - 0.5), (fx + 1.6 + u * 0.7, 8.25 - u * 0.75, fz - 0.5), (fx + 2.05 + u * 0.7, 8.7 - u * 0.75, fz - 0.45)], 0.035, 4)
    for i in range(8):
        q0, q1 = TAU * (i - 0.5) / 8, TAU * (i + 0.5) / 8
        p, q = (fx + math.cos(q0) * 5.3, fz + math.sin(q0) * 5.3), (fx + math.cos(q1) * 5.3, fz + math.sin(q1) * 5.3)
        k.turned(stone, [(0.3, 0), (0.3, 1.0), (0.38, 1.1), (0.2, 1.3)], 6, (p[0], 0, p[1]), angle=20)
        for y in (0.5, 2.0):
            k.pipe(iron, [(p[0], y, p[1]), (q[0], y, q[1])], 0.035, 4)
        for j in range(12):
            t = (j + 0.5) / 12
            x, z = mix(p[0], q[0], t), mix(p[1], q[1], t)
            k.pipe(iron, [(x, 0.4, z), (x, 2.2, z)], 0.026, 4)
            k.turned(gold, [(0.05, 2.2), (0.08, 2.3), (0.01, 2.55)], 4, (x, 0, z))
    return k.node("artus-court", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ St Mary's
def mary():
    # heading 279.5: x to the west tower, z to the north; walls 28 m high, three steep roofs side by side, green needles on the turrets.
    k = Kit()
    brick, brick2, trim = mat("mg_brick", 0x8C4F3A, 0.96), mat("mg_brick2", 0x74402F, 0.97), mat("mg_trim", 0xBFB195, 0.92)
    dark, tile, green = mat("mg_dark", 0x2C3032, 0.35, 0.2), mat("mg_tile", 0xA9492F, 0.88), mat("mg_green", 0x74AE96, 0.7, 0.05)
    louvre, gold, door = mat("mg_louvre", 0x4B4034, 0.9), mat("mg_gold", 0xC9A24A, 0.5, 0.4), mat("mg_door", 0x3D2B20, 0.85)
    H, R = 28.0, 40.0

    def frieze(G, h):
        """The top of a wall: a row of white-backed little arches under a stepped parapet."""
        for s in spread(-h + 0.9, h - 0.9, 1.5):
            k.poly(trim, G(s - 0.45, H - 2.6, 0.04), G(s + 0.45, H - 2.6, 0.04), G(s + 0.45, H - 1.5, 0.04), G(s, H - 1.0, 0.04), G(s - 0.45, H - 1.5, 0.04))
        ledge(k, brick2, G, -h, h, H - 3.1, 0.3, 0, 0.2)
        ledge(k, brick2, G, -h, h, H - 0.7, 0.4, 0, 0.3)
        for s in spread(-h + 0.6, h - 0.6, 2.2):
            k.box(brick, (1.2, 0.9, 0.5), (s, H - 0.3, 0.0), G)

    def long(G, s, half=1.35, top=23.0):
        lancet(k, trim, dark, G, s, 5.2, top, half, 0.07, 0.24, 2, (9.6, 14.0, 18.4), m=brick2)
        k.grid(brick2, [ogive(G, s, 4.4, top + 0.7, half + 0.35, 0.02, 4), ogive(G, s, 4.4, top + 0.7, half + 0.35, 0.3, 4), ogive(G, s, 4.0, top + 1.2, half + 0.75, 0.3, 4)], angle=30)

    def gable(G, s, half, y0=H, y1=R + 1.2):
        """A steep brick gable with pinnacles standing up through it and tall blind arches between them."""
        k.grid(brick, [[G(s + mix(-half, half, i / 6) * (1 - t), mix(y0, y1, t), 0) for i in range(7)] for t in (0, 0.25, 0.5, 0.75, 0.98)], angle=20)
        n = 5
        for i in range(n):
            q = mix(-half + 0.5, half - 0.5, i / (n - 1))
            t = 1 - abs(q) / half
            top = mix(y0, y1, max(0.06, t)) + 2.2
            k.box(brick2, (0.7, top - y0 + 0.6, 0.7), (s + q, y0 - 0.6, 0.0), G)
            k.turned(trim, [(0.55, top - 0.1), (0.05, top + 1.5)], 4, (G(s + q, 0, 0)[0], 0, G(s + q, 0, 0)[2]), turn=math.pi / 4, angle=20)
            if i < n - 1:
                m = q + (half * 2 - 1) / (n - 1) / 2
                t = 1 - abs(m) / half
                if t > 0.2:
                    k.poly(trim, *ogive(G, s + m, y0 + 0.8, mix(y0, y1, t) - 0.8, 0.75, 0.05, 3))

    def turret(x, z, needle=True, r=2.0, top=43.0, tip=69.0):
        k.turned(brick, [(r, 0), (r, 14), (r, 28), (r, 35), (r, top)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i, a, G, h in sides8(x, z, r):
            for y in (H - 3, 35.0, top - 0.7):
                ledge(k, brick2, G, -h, h, y, 0.4, 0, 0.2)
            for y0, y1 in ((29.0, 34.0), (36.0, 41.4)):
                k.poly(trim if i % 2 else dark, *ogive(G, 0, y0, min(y1, top - 1.2), h * 0.55, 0.05, 3))
        if needle:
            k.turned(green, [(r + 0.35, top - 0.2), (r * 0.72, top + 4.0), (r * 0.42, top + 13), (0.07, tip)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            k.ball(gold, 0.35, (x, tip + 0.1, z), segs=6, rings=4)
            k.pipe(gold, [(x, tip, z), (x, tip + 2.4, z)], 0.06, 4)
        else:
            k.turned(tile, [(r + 0.35, top - 0.2), (0.07, top + 5.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)

    # ---- the long hall: nave and aisles under three roofs.
    n0, n1, zc, half = -51.0, 32.0, -0.4, 19.8
    for e in (-1, 1):
        G = facing((n0 + n1) / 2, zc + e * half, 0, e)
        h = (n1 - n0) / 2
        wall(k, brick, G, -h, h, 0, H, 0, 3.6)
        k.box(brick2, (2 * h, 1.4, 0.4), (0, 0, 0), G)
        frieze(G, h)
        for x in (28.0, 21.5, 15.0, 8.5, 2.0, -41.0, -47.0):
            if (e > 0 and x > 0) or (e < 0 and x > 0) or x < -40:
                long(G, (x - (n0 + n1) / 2) * (1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1), 1.3 if x > 0 else 1.1)
    P = 2 * half / 3
    for i in range(3):
        z = zc - half + P * (i + 0.5)
        for t0, t1 in ((0, 0.33), (0.33, 0.66), (0.66, 1)):
            for e in (-1, 1):
                k.grid(tile, [[(x, mix(H - 0.4, R, t), z + e * P / 2 * (1 - t)) for x in (n0 + 0.4, -30, -10, 10, n1)] for t in (t0, t1)], angle=20)
        k.pipe(brick2, [(n0, R + 0.1, z), (n1, R + 0.1, z)], 0.22, 4)
        E = facing(n0, z, -1, 0)
        wall(k, brick, E, -P / 2, P / 2, 0, H, 0, 3.6)
        frieze(E, P / 2)
        long(E, 0, 2.2 if i == 1 else 1.6, 24.0)
        gable(E, 0, P / 2 - 0.4)
        k.poly(brick, *[(n1, y, z + v) for y, v in ((H - 1, P / 2), (H - 1, -P / 2), (R, 0))])
    wall(k, brick, facing(n1, -14.0, 1, 0), -6.2, 6.2, 0, H, 0, 3.6)
    wall(k, brick, facing(n1, 14.6, 1, 0), -4.8, 4.8, 0, H, 0, 3.6)
    for z in (-14.0, 14.6):
        long(facing(n1, z, 1, 0), 0, 1.5)
        frieze(facing(n1, z, 1, 0), 5.0)
    # ---- the transept: three gables to the south, two to the north.
    for e, x0, x1, n, out in ((-1, -37.0, -2.0, 3, 33.0), (1, -30.0, -3.0, 2, 32.4)):
        G = facing((x0 + x1) / 2, e * out, 0, e)
        w = (x1 - x0) / n
        h = (x1 - x0) / 2
        wall(k, brick, G, -h, h, 0, H, 0, 3.6)
        k.box(brick2, (2 * h, 1.4, 0.4), (0, 0, 0), G)
        frieze(G, h)
        for x, ax in ((x0, -1), (x1, 1)):
            S = facing(x, e * (out + half) / 2, ax, 0)
            wall(k, brick, S, -(out - half) / 2 - 0.3, (out - half) / 2 + 0.3, 0, H, 0, 3.6)
            frieze(S, (out - half) / 2)
            long(S, 0, 1.4)
        for i in range(n):
            x = x0 + w * (i + 0.5)
            s = (x - (x0 + x1) / 2) * (1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1)
            if not (i == n // 2 and n == 3) and not (n == 2 and i == 0):
                long(G, s, 1.8, 24.0)
            else:
                long(G, s, 1.6, 24.0)
                k.poly(brick2, *ogive(G, s, 0, 7.4, 2.4, 0.1, 6))
                k.grid(trim, [ogive(G, s, 0, q, u, d, 6) for q, u, d in ((7.4, 2.4, 0.1), (7.4, 2.4, 0.5), (8.4, 3.1, 0.5), (8.5, 3.2, 0))], angle=30)
                k.poly(door, *ogive(G, s, 0, 6.0, 1.7, 0.16, 6))
            gable(G, s, w / 2 - 0.4)
            for t0, t1 in ((0, 0.33), (0.33, 0.66), (0.66, 1)):
                for d in (-1, 1):
                    k.grid(tile, [[(x + d * w / 2 * (1 - t), mix(H - 0.4, R, t), e * z) for z in (out - 0.4, 24, 14)] for t in (t0, t1)], angle=20)
            k.pipe(brick2, [(x, R + 0.1, e * out), (x, R + 0.1, e * 14)], 0.22, 4)
    # ---- the turrets, most with a green needle, and the slim one over the crossing.
    turret(n0 + 0.6, zc - half + 0.6)
    turret(n0 + 0.6, zc + half - 0.6)
    turret(-37.0, -32.6, True)
    turret(-2.4, -32.6, False, 1.8, 41.0)
    turret(-30.0, 32.0, False, 1.8, 41.0)
    turret(-3.4, 32.0, True)
    turret(31.0, zc + half - 0.8, True, 1.8, 41.0, 63.0)
    x, z = -20.0, zc
    k.turned(green, [(1.5, R - 2), (1.5, R + 9), (1.9, R + 9.4), (1.9, R + 10)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i, a, G, h in sides8(x, z, 1.5):
        k.poly(dark, *ogive(G, 0, R + 3, R + 8.4, h * 0.6, 0.05, 3))
    k.turned(brick2, [(1.9, R + 10), (1.7, R + 13), (1.5, R + 15)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.turned(green, [(1.7, R + 15), (0.8, R + 20), (0.07, 73.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.35, (x, 73.2, z), segs=6, rings=4)
    # ---- the tower: a brick block 76 m high, strips of buttress, pairs of louvred openings under pale rounds.
    x0, x1, z0, z1 = 32.0, 48.6, -8.2, 9.6
    levels = (0, 27.0, 47.0, 58.4, 71.8)
    for name, G, h in onto(x0, x1, z0, z1):
        wall(k, brick, G, -h, h, 0, 71.8, 0, 3.6)
        wall(k, trim, G, -h - 0.02, h + 0.02, 71.8, 76.0, 0.02, 2.2)
        for i, s in enumerate(spread(-h + 1, h - 1, 1.5)):
            k.box(brick2 if i % 2 else trim, (0.7, 0.6, 0.1), (s, 73.0 + (i % 3) * 0.9, 0.06), G)
        for j, y in enumerate(levels[1:]):
            ledge(k, trim, G, -h - 0.02, h + 0.02, y, 0.45, 0, 0.3)
        k.box(brick2, (2 * h + 0.6, 1.6, 0.6), (0, 0, 0), G)
        for s, w in ((-h + 1.9, 3.8), (0, 2.2), (h - 1.9, 3.8)):
            for (a, b), d in zip(zip(levels, levels[1:]), (1.9, 1.45, 1.0, 0.6)):
                k.box(brick, (w, b - a, d), (s, a, d / 2 - 0.02), G)
                k.box(trim, (w + 0.1, 0.35, d + 0.25), (s, b - 0.2, d / 2), G)
        for s in (-(h - 1.1) / 2 + 0.1, (h - 1.1) / 2 - 0.1):
            for y0, y1, pair in ((48.6, 57.2, True), (60.0, 70.6, True), (30.0, 34.6, False), (37.6, 42.6, False), (13.0, 19.0, False)):
                if pair:
                    k.grid(brick2, [ogive(G, s, y0, y1, 1.95, d, 6) for d in (0.03, 0.32)] + [ogive(G, s, y0, y1 + 0.5, 2.3, 0.32, 6)], angle=30)
                    for q in (-0.95, 0.95):
                        k.poly(louvre, *ogive(G, s + q, y0 + 0.5, y1 - 2.4, 0.72, 0.06, 4))
                        k.poly(trim, *ogive(G, s + q, y1 - 3.7, y1 - 2.35, 0.7, 0.08, 4))
                        for t in range(int((y1 - y0 - 4.4) / 0.55)):
                            ledge(k, brick2, G, s + q - 0.68, s + q + 0.68, y0 + 0.7 + t * 0.55, 0.12, 0.07, 0.15)
                    k.poly(trim, *disc(G, 0.58, 0.07, s, y1 - 1.5, 14))
                else:
                    k.poly(brick2, *ogive(G, s, y0 - 0.4, y1 + 0.8, 1.3, 0.03, 5))
                    k.poly(louvre, *ogive(G, s, y0, y1, 0.85, 0.06, 4))
                    ledge(k, trim, G, s - 1.4, s + 1.4, y0 - 0.6, 0.25, 0, 0.3)
        k.cornice(brick2, G, -h, h, [(0, 75.4), (0.4, 75.7), (0.8, 76.0), (0.8, 76.3), (0, 76.4)], True)
    # Its roof: two hipped ridges running west, a lower one across between them.
    for z in (-3.9, 5.3):
        a0, a1, w = x0 - 0.9, x1 + 0.9, 5.2
        for e in (-1, 1):
            k.grid(tile, [[(mix(x, min(max(x, a0 + 4), a1 - 4), t), 76.2 + 7.2 * t, z + e * w * (1 - t)) for x in (a0, a0 + 5, a1 - 5, a1)] for t in (0, 0.5, 1)], angle=20)
        k.poly(tile, (a1, 76.2, z - w), (a1, 76.2, z + w), (a1 - 4, 83.4, z))
        k.poly(tile, (a0, 76.2, z + w), (a0, 76.2, z - w), (a0 + 4, 83.4, z))
        k.pipe(brick2, [(a0 + 4, 83.5, z), (a1 - 4, 83.5, z)], 0.2, 4)
        for x in (a0 + 4, a1 - 4):
            k.pipe(gold, [(x, 83.4, z), (x, 85.8, z)], 0.06, 4)
    pitched(k, tile, 36.0, 44.6, -4.0, 5.4, 78.6, 82.6, "z")
    # The west door between the buttresses.
    W = facing(x1, 0.7, 1, 0)
    k.box(brick2, (6.6, 9.4, 1.8), (0, 0, 0.9), W)
    for j in range(4):
        q = 2.6 - j * 0.32
        k.poly((trim, brick2)[j % 2], *ogive(W, 0, 0, 8.4 - j * 0.5, q, 1.84 + j * 0.05, 6))
    k.poly(door, *ogive(W, 0, 0, 6.2, 1.5, 2.06, 6))
    return k.node("st-marys-gdansk", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the great armoury
def armoury():
    # heading 115.75: x to Piwna street, z to the south-west; two stair towers at the front, four gables behind to the Coal Market.
    k = Kit()
    brick, brick2, trim = mat("ga_brick", 0xAD6A5B, 0.94), mat("ga_brick2", 0x8E5145, 0.96), mat("ga_trim", 0xC8BFAD, 0.9)
    dark, tile, green = mat("ga_dark", 0x343A3C, 0.3, 0.25), mat("ga_tile", 0xA8523C, 0.88), mat("ga_green", 0x5E9C86, 0.65, 0.1)
    gold, iron, door = mat("ga_gold", 0xCDA048, 0.45, 0.5), mat("ga_iron", 0x282A2C, 0.6, 0.3), mat("ga_door", 0x4A3426, 0.85)
    stone, green2 = mat("ga_stone", 0xA39A89, 0.92), mat("ga_green2", 0x47796A, 0.65, 0.1)
    S1, S2, A = 6.8, 13.8, 18.4

    def quoined(F, s, y, w, h, across=2, up=3):
        """A big window with toothed stones up its sides."""
        crosswin(k, trim, dark, F, s, y, w, h, 0, across, up, 0.17)
        for e in (-1, 1):
            for j in range(int(h / 0.62)):
                q = 0.62 if j % 2 else 0.34
                a, b = sorted((s + e * w, s + e * (w + q)))
                k.poly(trim, F(a, y + j * 0.62, 0.06), F(b, y + j * 0.62, 0.06), F(b, y + j * 0.62 + 0.6, 0.06), F(a, y + j * 0.62 + 0.6, 0.06))

    def bands(F, h, ys):
        for y in ys:
            k.cornice(trim, F, -h, h, [(0, y - 0.35), (0.2, y - 0.2), (0.4, y), (0.4, y + 0.2), (0, y + 0.28)], True)

    def crest(F, s, half, y, d=0.0, windows=True, m=1.0):
        """A Dutch gable: two storeys drawing in by scrolls, obelisks on their shoulders, a pediment and an iron-looking burst on top."""
        a, b, c = half, half * 0.62, half * 0.34
        y1, y2, y3 = y + 3.9 * m, y + 6.6 * m, y + 8.3 * m
        for w, p, q in ((a, y, y1), (b, y1, y2), (c, y2, y3)):
            k.box(brick, (2 * w, q - p, 0.7), (s, p, d - 0.35), F)
            k.box(trim, (2 * w + 0.7, 0.32, 1.0), (s, q - 0.16, d - 0.3), F)
        if windows:
            crosswin(k, trim, dark, F, s, y + 0.8 * m, half * 0.34, 2.3 * m, d, 3, 2, 0.16)
            for e in (-1, 1):
                crosswin(k, trim, dark, F, s + e * half * 0.66, y + 0.8 * m, half * 0.15, 2.0 * m, d, 2, 2, 0.14)
                k.grid(trim, [disc(F, r, d + 0.08, s + e * half * 0.32, y1 + 1.3 * m, 10) for r in (0.35, 0.55)], True)
            crosswin(k, trim, dark, F, s, y1 + 0.5 * m, half * 0.2, 1.5 * m, d, 2, 1, 0.14)
        k.grid(trim, [disc(F, r, d + 0.08, s, y2 + 0.85 * m, 12) for r in (0.34, 0.56)], True)
        for e in (-1, 1):
            scroll(k, trim, F, s + e * b, y1 + 0.1, (a - b) * 0.95, d, e, 0.6)
            scroll(k, trim, F, s + e * c, y2 + 0.1, (b - c) * 0.9, d, e, 0.6)
            for w, p, t in ((a - 0.25, y1, 2.5), (b - 0.2, y2, 1.9)):
                q = F(s + e * w, 0, d - 0.3)
                k.turned(trim, [(0.26, p), (0.26, p + 0.3), (0.18, p + 0.4), (0.04, p + t)], 4, (q[0], 0, q[2]), turn=math.pi / 4, angle=20)
                k.ball(gold, 0.13, (q[0], p + t + 0.1, q[2]), segs=5, rings=4)
        k.poly(trim, F(s - c - 0.4, y3, d + 0.1), F(s + c + 0.4, y3, d + 0.1), F(s + c * 0.6, y3 + 0.8, d + 0.1), F(s, y3 + 1.05, d + 0.1), F(s - c * 0.6, y3 + 0.8, d + 0.1))
        k.poly(trim, F(s + c + 0.4, y3, d - 0.7), F(s - c - 0.4, y3, d - 0.7), F(s, y3 + 1.05, d - 0.7))
        q = F(s, y3 + 1.5, d - 0.3)
        for i in range(9):
            t = math.pi * i / 8
            k.pipe(iron, [q, F(s + math.cos(t) * 0.95, y3 + 1.5 + math.sin(t) * 0.95, d - 0.3 + 0.3 * math.sin(i * 2.4))], [0.09, 0.02], 4)
        k.ball(iron, 0.26, q, segs=6, rings=4)

    def portal(F, s):
        """A rough-cut gateway: banded stones, a shield between two lions, a dark arch."""
        k.box(stone, (4.4, 5.6, 0.7), (s, 0, 0.35), F)
        for j in range(8):
            for e in (-1, 1):
                k.box(trim if j % 2 else stone, (0.9, 0.62, 0.95), (s + e * 1.75, j * 0.7, 0.5), F)
        arched(k, door, F, s, 0, 4.7, 1.3, 0.74, 9)
        for i in range(7):
            t = math.pi * (i + 0.5) / 7
            c = F(s + math.cos(t) * 1.65, 3.4 + math.sin(t) * 1.65, 0.85)
            k.box(trim, (0.55, 0.55, 0.4), (s + math.cos(t) * 1.65, 3.15 + math.sin(t) * 1.65, 0.8), F)
        k.box(trim, (4.9, 0.4, 1.2), (s, 5.6, 0.5), F)
        k.ball(gold, 0.55, F(s, 6.7, 0.4), (0.4, 1.1, 0.9), 8, 5)
        for e in (-1, 1):
            k.ball(trim, 0.5, F(s + e * 1.2, 6.5, 0.4), (0.7, 1.0, 1.1), 8, 5)
            k.ball(trim, 0.34, F(s + e * 0.95, 7.2, 0.45), segs=7, rings=5)

    # ---- the front to Piwna.
    zc, h = 0.5, 19.5
    X = 24.0
    G = facing(X, zc, 1, 0)
    wall(k, brick, G, -h, h, 0, S2, 0, 3)
    k.box(stone, (2 * h, 0.9, 0.35), (0, 0, 0), G)
    bands(G, h, (S1, S2))
    for i, s in enumerate((-8.4, -5.4, -2.7, 2.7, 5.4, 8.4)):
        quoined(G, s, S1 + 1.0, 0.98, 5.0, 2, 3)
        if abs(s) not in (5.4,):
            crosswin(k, trim, dark, G, s, 1.8, 0.9, 3.0, 0, 2, 2)
    for s in (-5.4, 5.4):
        portal(G, s)
    for s in (-17.4, 17.4):
        quoined(G, s, S1 + 1.0, 0.98, 5.0, 2, 3)
        crosswin(k, trim, dark, G, s, 1.8, 0.8, 2.6, 0, 2, 2)
    # Between the doors the well under its stone canopy, over it Minerva in a niche.
    c = G(0, 0, 1.6)
    k.turned(stone, [(1.5, 0), (1.5, 0.4), (1.3, 0.5), (1.3, 1.4), (1.45, 1.6)], 10, (c[0], 0, c[2]), angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(trim, [(c[0] + math.cos(a) * 1.15, 1.6, c[2] + math.sin(a) * 1.15), (c[0] + math.cos(a) * 1.15, 4.4, c[2] + math.sin(a) * 1.15)], 0.13, 5)
    k.turned(gold, [(0.95, 1.8), (0.95, 3.9)], 8, (c[0], 0, c[2]))
    k.turned(trim, [(1.45, 4.4), (1.5, 4.7), (1.2, 5.2), (0.6, 5.8), (0.3, 6.0), (0.4, 6.4), (0.05, 7.0)], 10, (c[0], 0, c[2]), angle=40)
    k.box(trim, (2.5, 6.6, 0.9), (0, S1 + 0.4, 0.3), G)
    arched(k, stone, G, 0, S1 + 1.6, 12.4, 0.78, 0.78, 8)
    statue(k, trim, G(0, S1 + 1.6, 0.95), 3.3, 0, triangles=300)
    k.box(trim, (3.1, 0.4, 1.4), (0, 13.3, 0.4), G)
    # The attic storey: windows in fours, strapwork over the drains, statues on the shoulders, two gables.
    Q = facing(X - 0.3, zc, 1, 0)
    wall(k, brick, Q, -11.6, 11.6, S2, A, 0, 3)
    for s in (-5.4, 5.4):
        crosswin(k, trim, dark, Q, s, 14.8, 1.5, 2.6, 0, 4, 2)
        for e in (-1, 1):
            crosswin(k, trim, dark, Q, s + e * 2.9, 14.8, 0.7, 2.2, 0, 2, 2)
        crest(facing(X - 0.3, zc, 1, 0), s, 3.4, A, 0.05, False, 0.92)
    k.cornice(trim, Q, -11.6, 11.6, [(0, A - 0.4), (0.25, A - 0.2), (0.4, A), (0, A + 0.2)], False)
    for s in (0, -10.4, 10.4):
        k.grid(trim, [disc(Q, r, d, s, 16.4, 12) for r, d in ((1.25, 0.0), (1.25, 0.2), (0.95, 0.2), (0.9, 0.02))], True, 30)
        k.poly(brick2, *disc(Q, 0.9, 0.03, s, 16.4, 12))
        k.ball(gold, 0.24, Q(s, 16.4, 0.15), segs=6, rings=4)
        k.box(trim, (1.5, 0.9, 0.9), (s, A, -0.2), Q)
        statue(k, trim, Q(s, A + 0.9, -0.2), 2.3, 0, triangles=170)
        k.pipe(green2, [Q(s, 14.6, 0.2), Q(s, 14.2, 1.5)], 0.13, 5)
        upright(k, iron, G, s + 0.05, 0.4 if s else S2, 14.0, 0.14, 0.42, 0.56)
    # ---- the two eight-sided stair towers with their green caps.
    for z in (-13.4, 14.6):
        x, r, T = 24.6, 3.5, 23.6
        k.turned(brick, [(r, 0), (r, 6), (r, 12), (r, 18), (r, T)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i, a, S, q in sides8(x, z, r):
            for y in (S1, S2, 18.8, T - 0.2):
                k.cornice(trim, S, -q - 0.1, q + 0.1, [(0, y - 0.35), (0.2, y - 0.2), (0.4, y), (0.4, y + 0.2), (0, y + 0.28)], False)
            for e, s in ((1, -q), (-1, q)):
                quoins(k, trim, S, s, 1.0, T - 0.6, e, 0.62, 0.62, 0.05)
            if i in (0, 1, 7, 2, 6):
                for y, t in ((2.4, 2.6), (S1 + 1.2, 4.6), (S2 + 0.9, 2.8), (19.6, 2.8)):
                    crosswin(k, trim, dark, S, 0, y, 0.68, t, 0, 2, 3 if t > 4 else 2, 0.15)
        prof = ((r + 0.5, T), (r + 0.4, T + 0.7), (2.9, T + 1.6), (2.7, T + 2.5), (3.0, T + 2.7), (2.8, T + 3.3), (2.1, T + 4.2), (2.0, T + 5.2), (2.4, T + 5.4), (2.2, T + 5.9), (1.4, T + 6.7), (1.2, T + 8.0), (1.6, T + 8.3), (1.3, T + 8.8), (0.5, T + 9.6), (0.2, T + 10.6), (0.06, T + 13.0))
        k.turned(green, prof, 8, (x, 0, z), turn=math.pi / 8, angle=22)
        for i, a, S, q in sides8(x, z, 2.05):
            k.poly(iron, S(-q * 0.6, T + 4.3, 0.04), S(q * 0.6, T + 4.3, 0.04), S(q * 0.6, T + 5.1, 0.04), S(-q * 0.6, T + 5.1, 0.04))
        k.ball(gold, 0.3, (x, T + 11.2, z), segs=7, rings=5)
        k.poly(gold, (x, T + 12.2, z), (x, T + 12.2, z + 1.1), (x, T + 12.8, z + 1.1), (x, T + 12.8, z))
        # The rough little guard huts at their feet.
        G2 = facing(28.2, z, 1, 0)
        k.box(stone, (4.2, 4.0, 3.0), (0, 0, -1.4), G2)
        k.box(trim, (4.6, 0.35, 3.4), (0, 4.0, -1.4), G2)
        for y in (0.8, 1.6, 2.4, 3.2):
            ledge(k, trim, G2, -2.1, 2.1, y, 0.14, 0.1, 0.18)
        arched(k, door, G2, 0, 0, 2.9, 0.8, 0.2, 7)
    # ---- the sides and the west front with its four gables.
    for e in (-1, 1):
        S = facing(-1.8, zc + e * h, 0, e)
        wall(k, brick, S, -25.8, 25.8, 0, S2, 0, 3.4)
        k.box(stone, (51.6, 0.9, 0.35), (0, 0, 0), S)
        bands(S, 25.8, (S1, S2))
        for s in spread(-23.4, 23.4, 4.0):
            quoined(S, s, S1 + 1.0, 0.95, 4.8, 2, 3)
            crosswin(k, trim, dark, S, s, 1.8, 0.85, 2.8, 0, 2, 2)
    W = facing(-27.6, zc, -1, 0)
    wall(k, brick, W, -h, h, 0, S2, 0, 3)
    k.box(stone, (2 * h, 0.9, 0.35), (0, 0, 0), W)
    bands(W, h, (S1, S2))
    P = 2 * h / 4
    for i in range(4):
        s = mix(-h, h, (i + 0.5) / 4)
        crest(W, s, P / 2 - 0.35, S2 + 0.1, -0.05, True, 1.35)
        for q in (-3.2, -1.05, 1.05, 3.2):
            quoined(W, s + q, S1 + 1.0, 0.72, 4.8, 2, 3)
        for q in (-3.0, 3.0):
            crosswin(k, trim, dark, W, s + q, 1.9, 0.8, 2.8, 0, 2, 2)
        if i in (1, 2):
            portal(W, s)
        if i < 3:
            u = mix(-h, h, (i + 1) / 4)
            k.box(trim, (0.8, 1.0, 0.8), (u, S2 + 0.2, 0), W)
            statue(k, trim, W(u, S2 + 1.2, 0), 2.2, 0, triangles=150)
            upright(k, iron, W, u, 0.4, S2, 0.14, 0.42, 0.56)
        z = zc - h + P * (i + 0.5)
        for t0, t1 in ((0, 0.5), (0.5, 1)):
            for e in (-1, 1):
                k.grid(tile, [[(x, mix(S2, 24.4, t), z + e * P / 2 * (1 - t)) for x in (-27.2, -10, 8, 23.4 - (0 if i in (1, 2) else 4) * t)] for t in (t0, t1)], angle=20)
        k.poly(tile if i in (0, 3) else brick, (23.4, S2, z - P / 2), (23.4, S2, z + P / 2), (23.4 - (0 if i in (1, 2) else 4), 24.4, z))
    return k.node("great-armoury", 5.0, 0.45, 12, broad=True)


BUILD = {"zuraw-gdansk": zuraw, "gdansk-town-hall": townhall, "artus-court": artus, "st-marys-gdansk": mary, "great-armoury": armoury}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        path = os.path.join(out, name + ".glb")
        export(path, [node])

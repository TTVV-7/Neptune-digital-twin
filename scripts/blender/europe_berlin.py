"""More of Berlin for City Drive, as europe.py: the Gendarmenmarkt's two domes and its concert house.
  python europe_berlin.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_liverpool import round_  # noqa: E402
from europe_monaco import arched, off  # noqa: E402
from europe_naples import prism  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, glass, ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402
from sculpt import steed  # noqa: E402


def corinth(k, m, F, s, d, y0, y1, r, n=12):
    """A tall column with a leafy capital."""
    q = lambda w, y, leaf=0.0: [F(s + math.cos(TAU * i / n) * w * (1 + leaf * (i % 2)), y, d + math.sin(TAU * i / n) * w * (1 + leaf * (i % 2))) for i in range(n)]  # noqa: E731
    h = 2.3 * r
    k.grid(m, [q(r * 1.3, y0 + r * 0.3), q(r * 1.3, y0 + r * 0.62), q(r, y0 + r * 0.75), q(r, mix(y0, y1, 0.35)), q(r * 0.86, y1 - h)], True, 50)
    k.grid(m, [q(r * 0.9, y1 - h), q(r * 1.12, y1 - h * 0.62, 0.18), q(r * 0.95, y1 - h * 0.56), q(r * 1.28, y1 - h * 0.18, 0.22), q(r * 1.1, y1 - h * 0.12)], True, 25)
    k.box(m, (r * 2.9, r * 0.32, r * 2.9), (s, y0, d), F)
    k.box(m, (r * 2.7, h * 0.13, r * 2.7), (s, y1 - h * 0.13, d), F)


def tympanum(k, m, trim, F, half, y, rise, d, back, figures=5):
    """A pediment on a portico: the field, its mouldings, figures in it; its roof runs `back` m behind."""
    k.poly(m, F(-half - 0.7, y, d - 0.5), F(half + 0.7, y, d - 0.5), F(0, y + rise + 0.3, d - 0.5))
    for e in (-1, 1):
        a, b = (half + 0.7, y), (0, y + rise + 0.45)
        k.add(trim, [F(e * a[0], a[1], d + 0.5), F(e * a[0], a[1] + 0.75, d + 0.5), F(b[0], b[1] + 0.4, d + 0.5), F(b[0], b[1] - 0.4, d + 0.5), F(e * a[0], a[1] + 0.75, d - 1.4), F(b[0], b[1] + 0.4, d - 1.4), F(e * a[0], a[1], d - 0.5), F(b[0], b[1] - 0.4, d - 0.5)],
              [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6)], 20)
    for i in range(figures):
        s = mix(-half * 0.55, half * 0.55, i / (figures - 1))
        tall = rise * 0.8 * (1 - abs(s) / half)
        statue(k, trim, F(s, y + 0.1, d - 0.25), tall, math.atan2(F(0, 0, 1)[2] - F(0, 0, 0)[2], F(0, 0, 1)[0] - F(0, 0, 0)[0]), triangles=130)
    if back:
        k.grid(k_roof[0], [[F(s, h, q) for s, h in ((-half - 0.7, y + 0.7), (0, y + rise + 0.8), (half + 0.7, y + 0.7))] for q in (d - 1.4, d - back)], angle=20)


k_roof = [None]  # (What the porticoes' roofs are made of; set by each building.)


def group(k, m, at, tall, turn):
    """A seated figure between two smaller ones, on a corner."""
    c, s = math.cos(turn), math.sin(turn)
    statue(k, m, at, tall, turn, triangles=170)
    for e in (-1, 1):
        statue(k, m, (at[0] - e * s * tall * 0.36, at[1], at[2] + e * c * tall * 0.36), tall * 0.62, turn, triangles=110)
    k.ball(m, tall * 0.26, (at[0], at[1] + tall * 0.12, at[2]), (1.1, 0.8, 1.6), 7, 5)


# ------------------------------------------------------------------------ the Gendarmenmarkt: the French and the German dome
def dome(french):
    # The tower stands on 0, 0; porticoes to the north, the east and the south ( +z ), the church behind to the west.
    k = Kit()
    wall_, stone = mat("gd_wall", 0xDCD2B6, 0.93), mat("gd_stone", 0xC4B391, 0.93)
    trim, figure, dark = mat("gd_trim", 0xCDBE9E, 0.92), mat("gd_figure", 0x6A6354, 0.92), mat("gd_dark", 0x2B2F33, 0.4)
    copper, rib, gold = mat("gd_copper", 0x2F4B42, 0.6, 0.3), mat("gd_rib", 0x5E8874, 0.65, 0.2), mat("gd_gold", 0xD9A93A, 0.3, 0.7)
    slate, red, step = mat("gd_slate", 0x4A5054, 0.8), mat("gd_red", 0x8C3F2C, 0.9), mat("gd_step", 0xA79F8E, 0.95)
    k_roof[0] = slate
    B, A, P = 12.4, 16.2, 17.1

    # The body: a square, its three arms, the columns before them.
    cube(k, wall_, -B, B, -B, B, -1, 13.2, 3.3, False)
    for ax, az in ((0, 1), (1, 0), (0, -1)):
        F = facing(ax * A, az * A, ax, az)
        wall(k, wall_, F, -B, B, -1, 13.2, 0, 3.3)
        for e in (-1, 1):
            q = e * B
            k.grid(wall_, [[F(q, y, d) for d in (0, -(A - B))] for y in (-1, 4, 9, 13.2)], angle=20)
        for i in range(6):
            corinth(k, stone, F, (i - 2.5) * 4.6, 0.95, 2.0, 13.2, 0.62)
            k.box(stone, (1.9, 3.0, 2.0), ((i - 2.5) * 4.6, -1, 0.9), F)
        for i in (0, 1, 3, 4):
            s = (i - 2) * 4.6
            pane(k, trim, dark, F, s, 3.3, 0.72, 3.0, 0.26)
            gable(k, trim, F, s, 7.0, 1.3, 0.62, 0.34)
            pane(k, trim, dark, F, s, 9.3, 0.8, 1.7, 0.24)
        k.poly(dark, F(-1.5, 2.0, 0.12), F(1.5, 2.0, 0.12), F(1.5, 12.2, 0.12), F(-1.5, 12.2, 0.12))
        arched(k, trim, F, 0, 2.0, 7.4, 1.35, 0.08)
        arched(k, dark, F, 0, 2.0, 7.0, 1.05, 0.12)
        for i in range(7):
            k.box(step, (12.4 + (6 - i) * 0.75, 0.3, 1.9 + (6 - i) * 0.42), (0, -0.05 + i * 0.3, (1.9 + (6 - i) * 0.42) / 2), F)
        # Its entablature, all round the arm, and the pediment.
        for y, h, d in ((13.2, 0.9, 1.5), (14.1, 0.8, 1.35), (14.9, 0.35, 1.8), (15.25, 0.3, 2.15)):
            k.box(trim, (2 * B + 2 * (d - 1.35) + 0.5, h, A - B + d), (0, y, (d - (A - B)) / 2), F)
        tympanum(k, wall_, trim, F, B, 15.55, 5.0, 1.6, 9.5)
        for s, y in ((-B, 16.2), (0, 21.2), (B, 16.2)):
            k.box(trim, (1.3, 0.8, 1.3), (s, y - 0.4, 0.6), F)
            statue(k, figure, F(s, y + 0.4, 0.6), 2.7, math.atan2(az, ax), triangles=230)
    for name, F, half in onto(-B, B, -B, B):
        for y, h, d in ((13.2, 0.9, 0.2), (14.1, 0.8, 0.1), (14.9, 0.35, 0.5), (15.25, 0.3, 0.8)):
            ledge(k, trim, F, -half - d, half + d, y, h, 0, d)
    k.poly(slate, (-B, 15.5, -B), (B, 15.5, -B), (B, 15.5, B), (-B, 15.5, B))

    # The stepped foot of the tower, its groups of figures.
    for r, y0, y1 in ((10.9, 15.5, 20.4), (10.2, 20.4, 22.2)):
        cube(k, wall_, -r, r, -r, r, y0, y1, 3.6)
        for name, F, half in onto(-r, r, -r, r):
            ledge(k, trim, F, -half - 0.3, half + 0.3, y1 - 0.45, 0.45, 0, 0.35)
            if y0 > 20:
                for s in (-5.5, 0, 5.5):
                    k.poly(dark, *disc(F, 0.42, 0.05, s, 21.2, 10))
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(trim, (3.0, 1.0, 3.0), (a * 9.3, 22.2, b * 9.3))
            group(k, figure, (a * 9.3, 23.2, b * 9.3), 2.7, math.atan2(b, a))
    k.turned(wall_, [(10.0, 22.2), (10.0, 25.6), (10.3, 25.8), (10.3, 26.4), (7.4, 26.4)], 40, angle=25)

    # Twelve columns round a drum, windows and niches between them.
    k.turned(wall_, [(7.5, 26.4), (7.5, 31), (7.5, 36), (7.5, 40.8)], 36, angle=30)
    for i in range(12):
        F = round_(0, 0, 9.15, TAU * (i + 0.5) / 12)
        corinth(k, stone, F, 0, 0, 26.4, 39.6, 0.66)
        G = round_(0, 0, 7.44, TAU * i / 12)
        if i % 2:
            pane(k, trim, dark, G, 0, 28.0, 0.72, 3.2, 0.26, 0.1)
            gable(k, trim, off(G, 0, 0, 0.12), 0, 31.8, 1.25, 0.6, 0.3)
        else:
            arched(k, trim, G, 0, 28.0, 32.0, 1.0, 0.14)
            arched(k, stone, G, 0, 28.1, 31.7, 0.78, 0.18)
            statue(k, trim, G(0, 28.3, 0.4), 2.5, TAU * i / 12, triangles=150)
        k.box(trim, (1.7, 1.7, 0.2), (0, 35.0, 0.1), G)
    k.turned(trim, [(7.5, 39.4), (9.9, 39.4), (9.9, 40.4), (9.7, 40.4), (9.7, 41.5), (10.3, 41.8), (10.7, 42.1), (10.7, 42.5), (9.8, 42.7), (7.4, 42.7)], 48, angle=25)
    for i in range(24):
        F = round_(0, 0, 9.55 * math.cos(math.pi / 24), TAU * i / 24)
        rail(k, trim, F, -1.22, 1.22, 42.7, 1.25, 0, 0.6)
        if i % 2:
            k.box(trim, (0.7, 1.5, 0.7), (0, 42.7, 0), F)
            k.turned(figure, [(0.12, 44.2), (0.34, 44.6), (0.3, 45.0), (0.1, 45.4)], 6, F(0, 0, 0), angle=40)

    # The upper drum with its round windows, the ribbed copper dome, the gilded figure.
    k.turned(wall_, [(7.6, 42.7), (7.6, 45.2), (7.6, 47.6), (8.1, 47.9), (8.1, 48.3), (7.0, 48.6)], 36, angle=25)
    for i in range(12):
        F = round_(0, 0, 7.6, TAU * i / 12)
        k.poly(dark, *disc(F, 0.74, 0.12, 0, 45.4, 14))
        k.grid(trim, [disc(F, q, e, 0, 45.4, 14) for q, e in ((0.74, 0.1), (0.74, 0.24), (1.05, 0.24), (1.08, 0.0))], True, 30)
        G = round_(0, 0, 7.62, TAU * (i + 0.5) / 12)
        k.box(trim, (0.55, 4.6, 0.24), (0, 43.0, 0.06), G)
        k.turned(figure, [(0.1, 48.4), (0.3, 48.9), (0.22, 49.3), (0.06, 49.9)], 6, G(0, 0, 0.1), angle=40)
    shape = [(6.75 * math.cos(t) ** 0.86, 48.5 + 9.4 * math.sin(t)) for t in (math.pi / 2 * i / 11 * 0.93 for i in range(12))]
    k.turned(copper, shape, 36, angle=40)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.pipe(rib, [((r + 0.06) * math.cos(a), y, (r + 0.06) * math.sin(a)) for r, y in shape], 0.24, 4, 0.12, caps=False)
        b = TAU * i / 12
        r, y = shape[5]
        n = (math.cos(b) * 0.86, 0.5, math.sin(b) * 0.86)
        side = (-math.sin(b), 0.0, math.cos(b))
        up = (-math.cos(b) * 0.5, 0.86, -math.sin(b) * 0.5)
        at = lambda u, v, d: tuple((r * math.cos(b), y, r * math.sin(b))[j] + side[j] * u + up[j] * v + n[j] * d for j in range(3))  # noqa: E731,B023
        k.poly(gold, *[at(0.55 * math.cos(t), 0.55 * math.sin(t), 0.16) for t in (j * TAU / 10 for j in range(10))])
        k.grid(rib, [[at(q * math.cos(t), q * math.sin(t), d) for t in (j * TAU / 10 for j in range(10))] for q, d in ((0.55, 0.16), (0.78, 0.2), (0.86, -0.1))], True, 30)
    k.turned(copper, [(1.1, 57.6), (1.1, 58.4), (1.5, 58.6), (1.5, 58.9), (0.7, 59.6), (0.5, 60.8), (0.72, 61.0), (0.72, 61.3), (0, 61.3)], 12, angle=35)
    statue(k, gold, (0, 61.3, 0), 5.0, 0.0, triangles=460)
    k.pipe(gold, [(0.7, 63.0, 0.8), (0.7, 67.6, 0.8)], 0.06, 4)

    if french:
        # The Friedrichstadt church: a long oval under a red roof, low wings joining it to the tower.
        ring = [(-34.2 + 16.6 * math.cos(t), 20.0 * math.sin(t)) for t in (i * TAU / 28 for i in range(28))]
        ring = [(max(-46.8, x), z) for x, z in ring]
        prism(k, wall_, ring, -1, 9.4, step=4.5)
        for (r0, y0), (r1, y1), m in (((1.03, 9.0), (1.05, 9.8), trim), ((1.05, 9.8), (0.86, 14.4), red), ((0.86, 14.4), (0.12, 19.6), red)):
            k.grid(m, [[(-34.2 + (x + 34.2) * r, y, z * r) for x, z in ring + ring[:1]] for r, y in ((r0, y0), (r1, y1))], angle=30)
        for i in range(0, 28, 2):
            (ax, az), (bx, bz) = ring[i], ring[(i + 1) % 28]
            L = math.hypot(bx - ax, bz - az)
            if L < 1 or ax > -21:
                continue
            nx, nz = (bz - az) / L, -(bx - ax) / L
            if nx * ((ax + bx) / 2 + 34.2) + nz * (az + bz) / 2 < 0:
                nx, nz = -nx, -nz
            F = facing((ax + bx) / 2, (az + bz) / 2, nx, nz)
            arched(k, trim, F, 0, 2.4, 7.9, 1.25, 0.06)
            arched(k, dark, F, 0, 2.6, 7.6, 1.0, 0.1)
            if i % 4 == 0:
                D = off(F, 0, 0, -1.4)
                k.box(rib, (1.5, 1.3, 1.6), (0, 11.2, 0), D)
                k.poly(dark, *disc(D, 0.42, 0.84, 0, 11.9, 10))
        k.turned(rib, [(0.5, 19.4), (0.3, 20.6), (0.05, 21.6)], 8, (-34.2, 0, 0), angle=30)
        for z0, z1 in ((6.8, 12.6), (-12.4, -6.6)):
            cube(k, wall_, -23.5, -B, z0, z1, -1, 7.6, 3)
            for name, F, half in onto(-23.5, -B, z0, z1):
                ledge(k, trim, F, -half, half, 7.3, 0.4, 0, 0.3)
                if name in "SN":
                    for s in (-3, 0, 3):
                        pane(k, trim, dark, F, s, 2.6, 0.7, 2.8, 0.2)
    else:
        # The New Church: five sides about a low dome.
        ring = [(-B, 13.4), (-18.5, 13.3), (-24.0, 17.2), (-26.4, 18.4), (-32.4, 16.2), (-34.6, 13.8), (-35.4, 8.4), (-40.6, 5.0), (-42.2, 1.2), (-42.2, -1.8), (-40.4, -4.2), (-35.2, -7.9), (-33.8, -14.0), (-32.0, -16.2), (-26.6, -17.8), (-24.0, -16.4), (-18.5, -13.2), (-B, -13.3)]
        prism(k, wall_, ring, -1, 13.2, step=4)
        cx = -28.0
        k.grid(trim, [[(cx + (x - cx) * r, y, z * r) for x, z in ring] for r, y in ((1, 13.2), (1.02, 13.2), (1.02, 14.8), (1.06, 14.9), (1.06, 15.5), (0.8, 15.9))], angle=20)
        k.poly(slate, *[(cx + (x - cx) * 0.8, 15.9, z * 0.8) for x, z in ring])
        for (ax, az), (bx, bz) in zip(ring, ring[1:]):
            L = math.hypot(bx - ax, bz - az)
            nx, nz = -(bz - az) / L, (bx - ax) / L
            if nx * ((ax + bx) / 2 - cx) + nz * (az + bz) / 2 < 0:
                nx, nz = -nx, -nz
            F = facing((ax + bx) / 2, (az + bz) / 2, nx, nz)
            for e in (-1, 1):
                upright(k, stone, F, e * (L / 2 - 0.5), 1.0, 13.2, 0.8, 0, 0.3)
            if L > 4.4:
                arched(k, trim, F, 0, 3.2, 10.2, 1.25, 0.06)
                arched(k, dark, F, 0, 3.4, 9.9, 1.0, 0.1)
        k.turned(wall_, [(12.2, 15.6), (12.2, 18.6), (12.6, 18.8), (12.6, 19.2)], 32, (cx, 0, 0), angle=25)
        for i in range(16):
            F = round_(cx, 0, 12.2, TAU * i / 16)
            k.poly(dark, *disc(F, 0.6, 0.06, 0, 17.2, 10))
        low = [(12.5 * math.cos(t), 19.2 + 7.0 * math.sin(t)) for t in (math.pi / 2 * i / 8 * 0.95 for i in range(9))]
        k.turned(slate, low, 32, (cx, 0, 0), angle=40)
        for i in range(16):
            a = TAU * i / 16
            k.pipe(slate, [(cx + (r + 0.04) * math.cos(a), y, (r + 0.04) * math.sin(a)) for r, y in low], 0.14, 4, caps=False)
        k.turned(slate, [(1.4, 26.0), (1.4, 28.0), (1.7, 28.2), (0.5, 29.4), (0.1, 30.4)], 10, (cx, 0, 0), angle=30)
        k.ball(gold, 0.36, (cx, 30.7, 0), segs=8, rings=6)
    return k.node("franzosischer-dom" if french else "deutscher-dom", 6.0, 0.45, 14)


# ------------------------------------------------------------------------ the Konzerthaus
def konzerthaus():
    # x east over the square: a flight of steps to a portico, its own great gable behind and above, two wings.
    k = Kit()
    stone, trim, dark = mat("kh_stone", 0xC2AE82, 0.94), mat("kh_trim", 0xCDBC95, 0.93), mat("kh_dark", 0x33302C, 0.5)
    base, step, roof = mat("kh_base", 0xAE9C76, 0.95), mat("kh_step", 0xA39A88, 0.95), mat("kh_roof", 0x55595A, 0.85)
    bronze, marble, warm = mat("kh_bronze", 0x4E6F5E, 0.6, 0.3), mat("kh_marble", 0xE9E5DC, 0.8), glass(0x6E7C82)
    H = 17.0

    def storeys(F, half, y1=H, bays=None, rows=((6.6, 3.9), (11.4, 3.4))):
        # Schinkel's grid: nothing but narrow piers and the windows between them.
        n = bays or max(1, round(2 * half / 2.55))
        for y, h in rows:
            for i in range(n):
                s = mix(-half, half, (i + 0.5) / n)
                w = half / n * 0.66
                k.poly(warm, F(s - w, y, 0.05), F(s + w, y, 0.05), F(s + w, y + h, 0.05), F(s - w, y + h, 0.05))
                for a in (-0.34, 0.34):
                    k.poly(dark, F(s + a * w - 0.05, y, 0.09), F(s + a * w + 0.05, y, 0.09), F(s + a * w + 0.05, y + h, 0.09), F(s + a * w - 0.05, y + h, 0.09))
                k.poly(dark, F(s - w, y + h * 0.55, 0.09), F(s + w, y + h * 0.55, 0.09), F(s + w, y + h * 0.55 + 0.1, 0.09), F(s - w, y + h * 0.55 + 0.1, 0.09))
            for i in range(n + 1):
                s = mix(-half, half, i / n)
                upright(k, trim, F, s, y, y + h, half / n * 0.52, 0, 0.3)
                k.box(trim, (half / n * 0.7, 0.28, 0.42), (s, y + h - 0.28, 0.18), F)
            ledge(k, trim, F, -half, half, y + h, 0.5, 0, 0.36)
            ledge(k, trim, F, -half, half, y - 0.4, 0.4, 0, 0.4)

    def crown(F, half, y=H):
        for a, h, d in ((-0.2, 0.7, 0.25), (0.5, 0.35, 0.7), (0.85, 0.3, 0.95)):
            ledge(k, trim, F, -half - d, half + d, y + a - 0.9, h, 0, d)
        n = round(2 * half / 0.8)
        for i in range(n):
            k.box(trim, (0.4, 0.3, 0.45), (mix(-half, half, (i + 0.5) / n), y - 0.7, 0.4), F)

    # The wings, the middle, on a rusticated foot.
    for x0, x1, z0, z1 in ((-22.6, 14.6, -38.6, -22.5), (-22.6, 14.6, 22.5, 38.6), (-25.5, 24.4, -22.5, 22.5)):
        cube(k, stone, x0, x1, z0, z1, 5.6, H, 3.6, False)
        cube(k, base, x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, -1.5, 5.6, 3.6, False)
        k.poly(roof, (x0, H + 0.2, z0), (x1, H + 0.2, z0), (x1, H + 0.2, z1), (x0, H + 0.2, z1))
        for name, F, half in onto(x0, x1, z0, z1):
            if (name == "N" and z0 == 22.5) or (name == "S" and z1 == -22.5):
                continue
            storeys(F, half - 0.9)
            for e in (-1, 1):
                upright(k, trim, F, e * (half - 0.6), 5.6, H - 1, 1.2, 0, 0.34)
            crown(F, half)
            G = off(F, 0, 0, 0.3)
            for y in (0.9, 2.1, 3.3, 4.5):
                k.poly(dark, G(-half, y, 0.02), G(half, y, 0.02), G(half, y + 0.06, 0.02), G(-half, y + 0.06, 0.02))
            for s in spread(-half, half, 5.1):
                if name != "E" or x1 < 20:
                    pane(k, trim, dark, G, s, 1.5, 0.85, 1.9, 0.2)
            ledge(k, trim, G, -half - 0.1, half + 0.1, 5.3, 0.4, 0, 0.25)

    # The great hall above, with a gable east and west.
    x0, x1, z = -22.0, 19.4, 14.6
    cube(k, stone, x0, x1, -z, z, H, 27.2, 3.6, False)
    for name, F, half in onto(x0, x1, -z, z):
        storeys(F, half - 1.4, 0, None, ((20.6, 3.6),))
        for e in (-1, 1):
            upright(k, trim, F, e * (half - 0.8), H, 26.2, 1.5, 0, 0.34)
        crown(F, half, 27.2)
    pitched(k, roof, x0 - 0.8, x1 + 0.8, -z - 0.9, z + 0.9, 27.4, 32.0, "x")
    k_roof[0] = roof
    for x, a in ((x1, 1), (x0, -1)):
        F = facing(x, 0, a, 0)
        tympanum(k, stone, trim, F, z, 27.4, 4.7, 0.5, 0, 9)
    # Apollo in his chariot, drawn by griffins, on the gable; tripods at its corners.
    k.box(trim, (4.0, 1.4, 5.0), (17.8, 32.0, 0))
    for e in (-1, 1):
        steed(k, bronze, (20.2, 33.2, e * 1.3), 3.4, 0.0, "wings", 420)
        k.turned(bronze, [(1.05, -0.12), (1.05, 0.12)], 12, (17.2, 34.4, e * 1.2), angle=20)
        k.turned(bronze, [(0.5, 28.0), (0.25, 29.4), (1.3, 30.4), (1.35, 30.7), (0, 30.5)], 10, (x1 - 0.4, 0, e * z), angle=30)
    k.turned(bronze, [(0.9, 33.4), (1.2, 34.0), (1.25, 34.9)], 10, (17.2, 0, 0), angle=30)
    statue(k, bronze, (17.2, 34.0, 0), 3.4, 0.0, triangles=360)
    steed(k, bronze, (x0 + 1.2, 33.0, 0), 3.6, math.pi, "wings", 300)

    # The portico: six Ionic columns at the head of the steps, a gable with its name, figures on its points.
    F = facing(24.4, 0, 1, 0)
    W, D, Y0, Y1 = 13.6, 7.0, 5.6, 14.6
    k.poly(step, F(-W, Y0, 0), F(W, Y0, 0), F(W, Y0, D), F(-W, Y0, D))
    k.poly(trim, F(-W, Y1, 0), F(W, Y1, 0), F(W, Y1, D), F(-W, Y1, D))
    for i in range(6):
        s = (i - 2.5) * 5.0
        k.column(trim, F, s, D - 0.9, Y0, Y1, 0.66, 14)
        for e in (-1, 1):
            for d in (-0.62, 0.62):
                k.poly(trim, *[F(s + e * 0.72 + 0.34 * math.cos(t), Y1 - 0.75 + 0.34 * math.sin(t), D - 0.9 + d * 1.18) for t in (j * TAU / 8 for j in range(8))])
    for y, h, d in ((Y1, 0.75, 0.0), (Y1 + 0.75, 0.85, -0.06), (Y1 + 1.6, 0.35, 0.4), (Y1 + 1.95, 0.3, 0.7)):
        k.box(trim, (2 * W + 2 * d, h, D + d), (0, y, (D + d) / 2), F)
    tympanum(k, stone, trim, F, W, Y1 + 2.25, 4.3, D - 0.2, D - 0.2, 7)
    for s, y in ((-W, Y1 + 3.0), (0, Y1 + 7.1), (W, Y1 + 3.0)):
        k.box(trim, (1.2, 0.7, 1.2), (s, y - 0.2, D - 0.6), F)
        statue(k, bronze, F(s, y + 0.5, D - 0.6), 2.6, 0.0, triangles=240)
    for i in range(5):
        s = (i - 2) * 5.0
        k.poly(dark, F(s - 1.1, Y0, 0.4), F(s + 1.1, Y0, 0.4), F(s + 1.1, Y0 + 3.6, 0.4), F(s - 1.1, Y0 + 3.6, 0.4))
    n = 20
    for i in range(n):
        y = Y0 - (i + 1) * Y0 / n
        a = D + i * 0.62
        k.grid(step, [[F(s, y + Y0 / n, a), F(s, y + Y0 / n, a + 0.02), F(s, y, a + 0.02), F(s, y, a + 0.64)] for s in (-W + 1.4, W - 1.4)], angle=20)
    for e in (-1, 1):
        G = off(F, e * (W - 0.1), 0, 0)
        long = D + n * 0.62
        for q in (-1.5, 1.5):
            k.grid(base, [[G(q, y, mix(D - 1, long, i / 4)) for i in range(5)] for y in (-1, 2.4, Y0)], angle=20)
        k.grid(base, [[G(mix(-1.5, 1.5, i), y, long) for i in (0, 1)] for y in (-1, 2.4, Y0)], angle=20)
        k.poly(trim, G(-1.5, Y0, D - 1), G(1.5, Y0, D - 1), G(1.5, Y0, long), G(-1.5, Y0, long))
        for d in (D - 1, long):
            pass
        ledge(k, trim, facing(24.4 + long, e * (W - 0.1), 1, 0), -1.7, 1.7, Y0 - 0.4, 0.5, 0, 0.25)
        k.box(trim, (2.4, 1.0, 4.4), (0, Y0, long - 2.8), G)
        steed(k, bronze, G(0, Y0 + 1.0, long - 2.8), 3.4, 0.0, "walk", 420)
        p = G(0, Y0 + 2.7, long - 2.9)
        statue(k, bronze, p, 1.9, 0.0, triangles=200)

    # Schiller in white marble on his fountain, four women about his feet.
    cx = 56.0
    for r, y0, y1 in ((4.6, -0.5, 0.3), (3.2, 0.3, 0.8)):
        k.turned(marble, [(r, y0), (r, y1), (0, y1)], 24, (cx, 0, 0), angle=25)
    for i in range(24):
        F = round_(cx, 0, 4.4, TAU * i / 24)
        k.pipe(dark, [F(0, 0.3, 0), F(0, 1.3, 0)], 0.04, 4)
        k.pipe(dark, [F(-0.6, 1.25, 0), F(0.6, 1.25, 0)], 0.04, 4)
    k.box(marble, (2.2, 0.8, 2.2), (cx, 0.8, 0))
    k.box(marble, (1.5, 1.9, 1.5), (cx, 1.6, 0), None, 0.92)
    k.box(marble, (1.8, 0.3, 1.8), (cx, 3.5, 0))
    statue(k, marble, (cx, 3.8, 0), 2.9, 0.0, triangles=520)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        k.turned(marble, [(0.9, 0.8), (0.8, 1.5), (0, 1.5)], 8, (cx + 1.9 * math.cos(a), 0, 1.9 * math.sin(a)), angle=30)
        statue(k, marble, (cx + 1.9 * math.cos(a), 1.3, 1.9 * math.sin(a)), 1.7, a, triangles=260)
    return k.node("konzerthaus", 5.0, 0.45, 14)


BUILD = {"franzosischer-dom": lambda: dome(True), "deutscher-dom": lambda: dome(False), "konzerthaus": konzerthaus}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

"""Madrid's Almudena cathedral, the bullring of Las Ventas and Atocha's old iron hall for City Drive, as europe.py.
  python europe_madrid.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


# ------------------------------------------------------------------------ the Almudena
def almudena():
    # x north to the palace's square, z to the right of it (east). Front at 37.5; crossing at -22; apse to -63.
    k = Kit()
    stone, trim, grey = mat("al_stone", 0xC2B7A4, 0.93), mat("al_trim", 0xDCD4C5, 0.9), mat("al_grey", 0xA39F98, 0.94)
    glass, dark, door = mat("al_glass", 0x39434D, 0.35, 0.2), mat("al_dark", 0x34322F, 0.6), mat("al_door", 0x3E3A2C, 0.6, 0.4)
    slate, bronze, gold = mat("al_slate", 0x4C5563, 0.6), mat("al_bronze", 0x3D403A, 0.5, 0.5), mat("al_gold", 0xC9A24A, 0.35, 0.8)
    B, X = 1.8, 37.5
    F0 = facing(X, 0, 1, 0)
    F = lambda s, y, d=0.0: F0(s, y + B, d)  # noqa: E731

    def cornice(P, a, b, y, d=0.9, h=1.2, m=trim):
        k.cornice(m, P, a, b, [(0, y - h), (0.2, y - h), (0.2, y - h * 0.55), (d * 0.5, y - h * 0.35), (d, y - h * 0.12), (d, y + 0.15), (0, y + 0.3)])

    for i in range(10):
        x0 = X + 0.42 * i
        k.box(grey, (0.44, B * (10 - i) / 10, 40), (x0 + 0.2, 0, 0))
    cube(k, grey, 24, X, -20.4, 20.4, 0, B, 6)

    # ---- the towers either side of the porch.
    for e in (-1, 1):
        z0, z1 = sorted((e * 12.6, e * 20.4))
        for name, P0, half in onto(28.5, X, z0, z1):
            P = lambda s, y, d=0.0, Q=P0: Q(s, y + B, d)  # noqa: E731
            wall(k, grey, P, -half, half, 0, 15.6, 0, 3.9)
            wall(k, grey, P, -half + 0.4, half - 0.4, 15.6, 31.2, -0.4, 3.9)
            k.box(trim, (2 * half + 0.4, 1.4, 0.5), (0, 0, 0), P)
            for y in range(2, 15):
                k.poly(stone, *[P(a, y + b, 0.03) for a, b in ((-half, 0), (half, 0), (half, 0.07), (-half, 0.07))])
            cornice(P, -half, half, 16.6, 1.0, 2.0)
            rail(k, trim, P, -half, half, 17.0, 1.1, 0.4, 0.9)
            for s in (-half + 0.95, half - 0.95):
                upright(k, stone, P, s, 18, 28.6, 1.1, -0.4, -0.05)
            cornice(P, -half + 0.4, half - 0.4, 30.8, 0.7, 2.0)
            pane(k, trim, dark, P, 0, 20.0, 1.0, 3.6, 0.4, -0.36)
            k.poly(trim, *disc(P, 1.05, -0.3, 0, 27.0, 14))
            if name in "E":
                # A saint's relief below, the arms over it.
                k.box(trim, (4.0, 3.9, 0.3), (0, 10.4, 0.05), P)
                k.box(stone, (2.6, 2.6, 0.5), (0, 11.0, 0.1), P)
                k.ball(trim, 1.0, P(0, 12.4, 0.5), (0.5, 1.2, 1.0), 8, 6)
                x, y, z = P(0, 3.2, 0.5)
                statue(k, trim, (x, y, z), 4.4, wings=True, triangles=220)
                k.box(trim, (3.4, 0.5, 1.2), (0, 2.6, 0.2), P)
        cx, cz = 33, (z0 + z1) / 2
        y0 = B + 31.2
        cube(k, grey, cx - 3.5, cx + 3.5, cz - 3.3, cz + 3.3, y0, y0 + 3.4, 3.4)
        # The bell stage: arches on four sides, a canted buttress and a scroll at every corner, a small slate spire.
        for name, P, half in onto(cx - 2.9, cx + 2.9, cz - 2.9, cz + 2.9):
            ledge(k, trim, P, -3.5, 3.5, y0 + 3.0, 0.5, 0, 0.85)
            k.arch(stone, P, -2.9, 2.9, y0 + 3.4, y0 + 11.0, 0, 1.25, y0 + 8.0, y0 + 4.2, 0.7, 10, (0.4, 0.2), dark, False, trim)
            for s in (-2.0, 2.0):
                k.column(trim, P, s, 0.28, y0 + 3.5, y0 + 9.6, 0.32, 8)
            cornice(P, -2.9, 2.9, y0 + 11.0, 0.9, 1.3)
            hoop(k, trim, P, 0, y0 + 11.2, 1.3, 0.5, -0.2, 0.7, 8)
        k.ball(bronze, 0.75, (cx, y0 + 6.2, cz), (1, 1.1, 1), 10, 6)
        for a in (-1, 1):
            for b in (-1, 1):
                k.grid(trim, [[(cx + a * (q + w), y0 + y, cz + b * (q - w)) for w in (-0.4, 0.4)] for q, y in ((4.0, 3.4), (3.9, 5.0), (3.4, 6.6), (3.1, 9.0), (3.1, 10.0))], angle=30)
                urn(k, trim, cx + a * 3.3, y0 + 11.3, cz + b * 3.3, 1.9)
        k.turned(slate, [(3.9, y0 + 11.3), (3.4, y0 + 12.4), (2.1, y0 + 14.0), (1.5, y0 + 15.6), (1.1, y0 + 16.2)], 8, (cx, 0, cz), turn=TAU / 16, angle=25)
        k.turned(slate, [(1.45, y0 + 16.0), (1.45, y0 + 16.4), (0.9, y0 + 16.8), (0.3, y0 + 21.4)], 8, (cx, 0, cz), turn=TAU / 16, angle=25)
        k.ball(gold, 0.55, (cx, y0 + 21.8, cz), (1, 1, 1), 8, 6)
        k.box(bronze, (0.14, 2.6, 0.14), (cx, y0 + 22.2, cz))
        k.box(bronze, (0.14, 0.14, 1.5), (cx, y0 + 23.8, cz))

    # ---- the porch: six great granite columns, a loggia of six more over them, saints between.
    k.box(stone, (25.2, 0.4, 0.1), (0, 0, 0), F)
    P = facing(X - 5.2, 0, 1, 0)
    Q = lambda s, y, d=0.0: P(s, y + B, d)  # noqa: E731
    wall(k, grey, Q, -12.6, 12.6, 0, 15.6, 0, 4.2)
    for s, w, h in ((-8.2, 1.4, 6.6), (0, 1.9, 8.6), (8.2, 1.4, 6.6)):
        k.box(trim, (2 * w + 1.2, h + 0.6, 0.3), (s, 0, 0.02), Q)
        k.poly(door, Q(s - w, 0.1, 0.36), Q(s + w, 0.1, 0.36), Q(s + w, h, 0.36), Q(s - w, h, 0.36))
    for s in (-8.2, -4.1, 0, 4.1, 8.2):
        k.box(trim, (3.0, 2.8, 0.3), (s, 11.0, 0.02), Q)
        k.poly(dark, Q(s - 1.2, 11.3, 0.36), Q(s + 1.2, 11.3, 0.36), Q(s + 1.2, 13.5, 0.36), Q(s - 1.2, 13.5, 0.36))
    k.poly(stone, Q(-12.6, 14.4, 0), Q(12.6, 14.4, 0), F(12.6, 14.4, 0), F(-12.6, 14.4, 0))
    cols = (-11.4, -7.2, -2.7, 2.7, 7.2, 11.4)
    for s in cols:
        k.box(grey, (1.9, 0.5, 1.9), (s, 0, -1.1), F)
        k.column(grey, F, s, -1.1, 0.5, 14.2, 0.78, 14)
        k.box(trim, (1.9, 0.45, 1.9), (s, 14.0, -1.1), F)
    k.box(grey, (25.2, 1.0, 1.7), (0, 14.4, -1.1), F)
    cornice(F, -12.6, 12.6, 16.6, 1.0, 1.4)
    k.poly(stone, *[F(s, 16.8, d) for s, d in ((-12.6, 0), (12.6, 0), (12.6, -5.2), (-12.6, -5.2))])
    rail(k, trim, F, -12.6, 12.6, 17.0, 1.2, 0.3, 0.75)
    U = lambda s, y, d=0.0: P(s, y + B, d + 0.6)  # noqa: E731
    wall(k, grey, U, -12.6, 12.6, 16.8, 31.0, 0, 4.2)
    k.poly(stone, *[F(s, 28.2, d) for s, d in ((-12.6, 0), (12.6, 0), (12.6, -5.2), (-12.6, -5.2))])
    for s in (-8.8, -4.6, 4.6, 8.8):
        k.box(trim, (2.9, 2.8, 0.25), (s, 23.6, 0.02), U)
        k.box(stone, (2.4, 2.3, 0.35), (s, 23.85, 0.04), U)
        arched(k, dark, U, s, 18.2, 21.8, 0.75, 0.06, 8)
        hoop(k, trim, U, s, 21.05, 0.75, 0.35, 0, 0.25, 8)
        x, y, z = U(s, 18.3, 0.35)
        statue(k, trim, (x, y, z), 2.6, triangles=110)
    pane(k, trim, dark, U, 0, 18.0, 1.4, 4.4, 0.4, 0.02)
    hoop(k, trim, U, 0, 24.4, 1.9, 0.5, 0, 0.4, 10)
    for s in cols:
        k.box(trim, (1.5, 0.9, 1.5), (s, 17.0, -1.0), F)
        k.column(trim, F, s, -1.0, 17.9, 28.2, 0.58, 14)
        k.box(trim, (1.6, 0.4, 1.4), (s, 28.0, -1.0), F)
    k.box(trim, (25.2, 0.9, 1.4), (0, 28.3, -1.0), F)
    cornice(F, -12.6, 12.6, 30.8, 1.0, 1.4)
    k.poly(stone, *[F(s, 31.0, d) for s, d in ((-12.6, 0), (12.6, 0), (12.6, -9), (-12.6, -9))])
    for a, b in ((-12.6, -5), (5, 12.6)):
        rail(k, trim, F, a, b, 31.1, 1.2, 0.2, 0.75)
    for s in (-12.0, -8.2, 8.2, 12.0):
        k.box(trim, (1.3, 1.6, 1.3), (s, 31.0, 0), F)
        x, y, z = F(s, 32.5, 0)
        statue(k, trim, (x, y, z), 2.9, triangles=130)
    # The shrine on top: an arch with the Virgin in it, scrolls down to either side, a curved gable.
    k.arch(trim, F, -2.6, 2.6, 31.0, 39.6, 0, 1.35, 36.6, 32.6, 1.6, 10, (0.4, 0.25), dark, False, stone)
    k.box(trim, (5.2, 1.7, 2.2), (0, 31.0, -0.6), F)
    x, y, z = F(0, 32.7, -0.5)
    statue(k, trim, (x, y, z), 4.0, triangles=170)
    for s in (-2.1, 2.1):
        k.column(trim, F, s, 0.35, 32.7, 38.8, 0.36, 9)
    for e in (-1, 1):
        k.grid(trim, [[F(e * a, y, d) for d in (0.1, -1.3)] for a, y in ((2.5, 38.2), (3.0, 36.4), (3.9, 34.6), (5.2, 33.4), (6.4, 32.9), (6.4, 31.0))], angle=35)
        k.poly(stone, *[F(e * a, y, 0.1) for a, y in ((2.5, 31), (2.5, 38.2), (3.0, 36.4), (3.9, 34.6), (5.2, 33.4), (6.4, 32.9), (6.4, 31.0))])
        k.ball(trim, 0.75, F(e * 6.2, 33.4, -0.5), (1.2, 1, 1), 10, 6)
    cornice(F, -2.8, 2.8, 39.8, 0.7, 0.8)
    hoop(k, trim, F, 0, 40.0, 2.0, 0.6, -1.4, 0.6, 10)
    k.poly(stone, *[F(a, 40.0 + b, 0.1) for a, b in ((-2.1, 0), (2.1, 0), (1.5, 1.5), (0, 2.1), (-1.5, 1.5))])
    urn(k, trim, *F(0, 42.5, -0.3), 1.8)

    # ---- the long wings to the square, the block on the east: two storeys and a balustrade.
    for x0, x1, z0, z1, h in ((22.5, 36.9, -66.6, -20.4, 13.0), (23.4, 36.9, 20.4, 67.0, 13.0), (-8.6, 23.4, 34.2, 67.0, 14.0)):
        for name, P, half in onto(x0, x1, z0, z1):
            wall(k, stone if name != "E" else grey, P, -half, half, 0, h, 0, 4.4)
            k.box(grey, (2 * half, 1.4, 0.3), (0, 0, 0.02), P)
            ledge(k, trim, P, -half, half, 7.4, 0.5, 0, 0.3)
            cornice(P, -half, half, h, 0.8, 1.1)
            rail(k, trim, P, -half, half, h + 0.3, 1.1, -0.2, 0.9)
            for s in spread(-half, half, 4.6):
                pane(k, trim, dark, P, s, 2.4, 0.75, 3.0, 0.3, 0.02)
                pane(k, trim, dark, P, s, 8.8, 0.6, 1.9, 0.26, 0.02)
        k.poly(slate, (x0, h + 0.1, z0), (x1, h + 0.1, z0), (x1, h + 0.1, z1), (x0, h + 0.1, z1))
    # ---- the church behind: aisles, the higher nave, the arms, the apse with its chapels.
    def flank(x0, x1, z, e, h, step, big=False):
        P = facing((x0 + x1) / 2, z, 0, e)
        half = (x1 - x0) / 2
        wall(k, stone, P, -half, half, 0, h, 0, 4.4)
        cornice(P, -half, half, h, 0.7, 1.1)
        for s in spread(-half, half, step):
            arched(k, trim, P, s, h - (9.2 if big else 6.6), h - 2.0, 1.75 if big else 1.45, 0.08, 9)
            arched(k, glass, P, s, h - (8.8 if big else 6.2), h - 2.4, 1.35 if big else 1.05, 0.16, 9)
        n = round(2 * half / step)
        for i in range(n + 1):
            k.box(trim, (1.0, h, 0.9), (-half + 2 * half * i / n, 0, 0.1), P)

    for e in (-1, 1):
        flank(-8.6, 28.5, e * 19, e, 18.6, 6.2)
        k.poly(slate, (-8.6, 18.8, e * 19), (28.5, 18.8, e * 19), (28.5, 21.0, e * 6.9), (-8.6, 21.0, e * 6.9))
        flank(-8.6, 30.5, e * 6.9, e, 25.6, 6.2)
        for s in spread(-8.6, 28.5, 6.2):
            k.box(stone, (0.9, 5.0, 7.6), (s + 3.1, 17.6, e * 12.6), None, 0.6)
        # The arm: a great window under a gable.
        z = e * 35
        P = facing(-22.3, z, 0, e)
        wall(k, stone, P, -13.8, 13.8, 0, 25.8, 0, 4.6)
        cornice(P, -13.8, 13.8, 25.8, 0.8, 1.2)
        k.add(stone, [P(-13.8, 26, 0), P(13.8, 26, 0), P(0, 31.4, 0)], [(0, 1, 2)])
        for q in (-1, 1):
            k.grid(trim, [[P(q * 14.4, 25.9, d), P(0, 32.0, d)] for d in (0.8, -2)] + [[P(q * 13.4, 25.9, 0.8), P(0, 31.2, 0.8)]], angle=20)
            for s in (4.4, 12.6):
                upright(k, trim, P, q * s, 1, 24.6, 1.3, 0, 0.4)
        arched(k, trim, P, 0, 9.0, 21.0, 3.6, 0.1, 14)
        arched(k, glass, P, 0, 9.5, 20.5, 3.1, 0.18, 14)
        for s in (-1.05, 1.05):
            k.box(trim, (0.24, 9.4, 0.16), (s, 9.5, 0.2), P)
        for s in (-8.5, 8.5):
            pane(k, trim, dark, P, s, 4.0, 1.0, 3.4, 0.35, 0.02)
            arched(k, dark, P, s, 13.0, 18.4, 1.1, 0.1, 9)
            hoop(k, trim, P, s, 17.3, 1.1, 0.4, 0, 0.3, 9)
        slated(k, slate, -36.1, -8.5, *sorted((e * 12.5, z)), 26.0, 32.0, 0, "z")
        for x, a in ((-8.5, 1), (-36.1, -1)):
            W = facing(x, e * 27, a, 0)
            wall(k, stone, W, -8, 8, 0, 25.8, 0, 4.6)
            cornice(W, -8, 8, 25.8, 0.7, 1.1)
            for s in (-4.0, 4.0):
                arched(k, trim, W, s, 15.6, 22.2, 1.5, 0.08, 9)
                arched(k, glass, W, s, 16.0, 21.8, 1.1, 0.16, 9)
                upright(k, trim, W, s * 1.8, 0, 24.6, 1.0, 0, 0.35)
    slated(k, slate, -8.6, 30.5, -7.5, 7.5, 25.8, 31.2, 0, "x")
    seg = 10
    for r, h, m0 in ((26.0, 12.4, True), (16.5, 25.8, False)):
        zr = 18.5 if m0 else 9.0
        ring = [(-36 - math.sin(math.pi * i / seg) * r, zr * math.cos(math.pi * i / seg)) for i in range(seg + 1)]
        k.grid(stone, [[(x, h * j / 5, z) for x, z in ring] for j in range(6)], angle=20)
        k.grid(trim, [[(-36 + (x + 36) * q, y, z * q) for x, z in ring] for q, y in ((1, h - 0.9), (1.035, h - 0.4), (1.035, h), (1, h + 0.1))], angle=20)
        for i in range(seg):
            (xa, za), (xb, zb) = ring[i], ring[i + 1]
            a = math.pi * (i + 0.5) / seg
            long = math.hypot(za - zb, xa - xb)
            W = facing((xa + xb) / 2, (za + zb) / 2, (zb - za) / long, (xa - xb) / long)
            arched(k, trim, W, 0, h - (7.2 if m0 else 8.6), h - 1.8, 1.35, 0.1, 8)
            arched(k, glass, W, 0, h - (6.9 if m0 else 8.2), h - 2.2, 1.0, 0.18, 8)
        if m0:
            k.grid(slate, [[(x, h + 0.1, z) for x, z in ring], [(-36 + (x + 36) * 0.6, 16.0, z * 0.5) for x, z in ring]], angle=20)
        else:
            k.grid(slate, [[(x, h + 0.1, z) for x, z in ring], [(-36, 31.4, z * 0.02) for x, z in ring]], angle=20)

    # ---- the dome over the crossing: an eight-sided drum of great arches ringed by bronze apostles, slate, a tall lantern.
    cx = -22.3
    cube(k, stone, cx - 13.0, cx + 13.0, -13.0, 13.0, 25, 32.0, 4)
    for name, P, half in onto(cx - 13.0, cx + 13.0, -13.0, 13.0):
        cornice(P, -half, half, 32.0, 0.8, 1.2)
        rail(k, trim, P, -half, half, 32.3, 1.3, 0, 0.8)
        for s in (-12.6, -4.6, 4.6):
            k.box(trim, (1.1, 1.6, 1.1), (s, 32.2, 0), P)
            x, y, z = P(s, 33.8, 0)
            statue(k, bronze, (x, y, z), 3.2, triangles=120)
    R = 11.6
    apo = R * math.cos(TAU / 16)
    k.turned(stone, [(R, 32), (R, 36), (R, 42.4)], 8, (cx, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        W = facing(cx + math.cos(a) * apo, math.sin(a) * apo, math.cos(a), math.sin(a))
        half = R * math.sin(TAU / 16)
        arched(k, trim, W, 0, 34.0, 41.6, 3.35, 0.12, 14)
        arched(k, glass, W, 0, 34.4, 41.1, 2.9, 0.2, 14)
        hoop(k, trim, W, 0, 38.2, 2.95, 0.5, 0.1, 0.5, 14)
        for s in (-1.0, 1.0):
            k.box(trim, (0.3, 6.2, 0.2), (s, 34.4, 0.25), W)
        cornice(W, -half, half, 43.0, 0.8, 1.2)
        a += TAU / 16
        x, z = cx + math.cos(a) * R, math.sin(a) * R
        W = facing(x, z, math.cos(a), math.sin(a))
        k.grid(trim, [[W(s, y, d) for s in (-0.55, 0.55)] for y, d in ((32.2, 2.6), (34.4, 2.4), (37.0, 1.2), (40.4, 0.6), (43.0, 0.9), (43.6, 0.9))], angle=30)
        for q in (-0.55, 0.55):
            k.poly(trim, *[W(q, y, d) for y, d in ((32.2, 2.6), (34.4, 2.4), (37.0, 1.2), (40.4, 0.6), (43.0, 0.9), (43.0, -0.5), (32.2, -0.5))])
        x, _, z = W(0, 0, 0.3)
        urn(k, trim, x, 43.5, z, 2.8)
    dome = [(10.7, 43.0), (10.6, 45.4), (10.0, 47.8), (8.9, 50.2), (7.3, 52.4), (5.2, 54.2), (3.1, 55.3)]
    k.turned(slate, dome, 32, (cx, 0, 0))
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(slate, [(cx + math.cos(a) * (q + 0.08), y, math.sin(a) * (q + 0.08)) for q, y in dome], [0.34] * 5 + [0.28, 0.2], 4)
        a = TAU * i / 8
        W = facing(cx + math.cos(a) * 9.6, math.sin(a) * 9.6, math.cos(a), math.sin(a))
        k.ball(trim, 0.85, W(0, 49.0, -0.2), (1, 1, 1), 8, 5)
        k.poly(dark, *disc(W, 0.45, 0.62, 0, 49.1, 8))
    k.turned(trim, [(3.6, 55.0), (4.0, 55.4), (4.0, 55.9), (2.7, 56.2), (2.4, 56.8)], 8, (cx, 0, 0), turn=TAU / 16, angle=25)
    k.turned(stone, [(2.2, 56.4), (2.2, 61.6)], 8, (cx, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        W = facing(cx + math.cos(a) * 2.03, math.sin(a) * 2.03, math.cos(a), math.sin(a))
        arched(k, dark, W, 0, 57.4, 60.8, 0.5, 0.06, 6)
        a += TAU / 16
        k.box(trim, (0.5, 5.0, 0.5), (cx + math.cos(a) * 2.3, 56.6, math.sin(a) * 2.3))
    k.turned(trim, [(2.4, 61.2), (3.1, 61.6), (3.1, 62.2), (2.3, 62.6), (1.3, 63.2), (1.0, 64.0), (0.3, 69.0)], 8, (cx, 0, 0), turn=TAU / 16, angle=25)
    k.ball(gold, 0.6, (cx, 69.4, 0), (1, 1, 1), 8, 6)
    k.box(bronze, (0.16, 3.2, 0.16), (cx, 69.8, 0))
    k.box(bronze, (0.16, 0.16, 1.7), (cx, 71.8, 0))
    return k.node("almudena", 7, 0.46)


# ------------------------------------------------------------------------ the bullring
def shoe(F, s, y0, y1, half, d, n=9):
    """A Moorish arch's outline, its circle drawn in below the middle: from y0 up to y1."""
    c = y1 - half
    pts = [F(s - half * 0.82, y0, d), F(s - half * 0.82, c - half * 0.55, d)]
    a0 = math.radians(214)
    pts += [F(s + math.cos(a0 - (a0 * 2 - math.pi) * i / n) * half, c + math.sin(a0 - (a0 * 2 - math.pi) * i / n) * half, d) for i in range(n + 1)]
    return pts + [F(s + half * 0.82, c - half * 0.55, d), F(s + half * 0.82, y0, d)]


def eye(k, m, F, s, y1, half, w, d0, d1, n=9):
    """The raised ring round a Moorish arch's circle."""
    c = y1 - half
    a0 = math.radians(214)
    rows = []
    for r, d in ((half, d0), (half, d1), (half + w, d1), (half + w, d0)):
        rows.append([F(s + math.cos(a0 - (a0 * 2 - math.pi) * i / n) * r, c + math.sin(a0 - (a0 * 2 - math.pi) * i / n) * r, d) for i in range(n + 1)])
    k.grid(m, rows, angle=30)


def ventas():
    # The ring's middle at 0, its great gate to +x ( south-south-east, the Calle de Alcala ).
    k = Kit()
    brick, pale, tile = mat("lv_brick", 0xB9764F, 0.94), mat("lv_pale", 0xC98A62, 0.93), mat("lv_tile", 0xD8D0B8, 0.6)
    blue, dark, stone = mat("lv_blue", 0x9DB0A8, 0.6), mat("lv_dark", 0x38291F, 0.8), mat("lv_stone", 0xCFC5B3, 0.93)
    roof, sand, red = mat("lv_roof", 0xB08664, 0.92), mat("lv_sand", 0xD9BC8A, 0.98), mat("lv_red", 0x9C2A24, 0.7)
    seat, iron = mat("lv_seat", 0xA9A59C, 0.95), mat("lv_iron", 0x6F7B7C, 0.6, 0.4)
    crimson, yellow = mat("lv_flag", 0xB3262C, 0.8), mat("lv_flagy", 0xE0B22E, 0.8)
    R, n, H = 62.0, 60, 21.6
    apo = R * math.cos(math.pi / n)
    half = R * math.sin(math.pi / n)
    towers = [math.radians(a) for a in (55.6, 110.6, 180, -110.6, -55.6)]
    for i in range(n):
        a = TAU * (i + 0.5) / n
        away = abs((a + math.pi) % TAU - math.pi) * R
        if away < 14.5:
            continue
        F = facing(math.cos(a) * apo, math.sin(a) * apo, math.cos(a), math.sin(a))
        wall(k, brick, F, -half, half, 0, H, 0, 5.4)
        if any(abs((a - t + math.pi) % TAU - math.pi) * R < 2.5 for t in towers):
            continue
        k.poly(stone, F(-half, 0, 0.06), F(half, 0, 0.06), F(half, 1.0, 0.06), F(-half, 1.0, 0.06))
        # The arcade at the ground, its terrace and tiled eaves.
        G = facing(math.cos(a) * (apo + 2.6), math.sin(a) * (apo + 2.6), math.cos(a), math.sin(a))
        wide = half * (R + 2.6) / R
        k.poly(brick, G(-wide, 0, 0), G(wide, 0, 0), G(wide, 6.6, 0), G(-wide, 6.6, 0))
        k.poly(dark, *shoe(G, 0, 0, 5.3, 1.9, 0.07, 10))
        eye(k, pale, G, 0, 5.3, 1.9, 0.5, 0.02, 0.22, 10)
        k.box(pale, (0.8, 5.6, 0.35), (-wide, 0, 0.05), G)
        k.grid(roof, [[G(-wide, 6.5, 0.6), G(wide, 6.5, 0.6)], [G(-wide, 7.0, 0), G(wide, 7.0, 0)]], angle=20)
        k.poly(brick, G(-wide, 6.3, 0.02), G(wide, 6.3, 0.02), G(wide, 6.5, 0.6), G(-wide, 6.5, 0.6))
        k.poly(seat, G(-wide, 7.0, 0), G(wide, 7.0, 0), F(half, 7.0, 0), F(-half, 7.0, 0))
        k.poly(brick, G(-wide, 6.9, -0.02), G(wide, 6.9, -0.02), G(wide, 7.9, -0.02), G(-wide, 7.9, -0.02))
        k.poly(tile, G(-wide, 7.2, 0.02), G(wide, 7.2, 0.02), G(wide, 7.55, 0.02), G(-wide, 7.55, 0.02))
        # Pairs of arches, pairs under a tiled round, threes under the eaves.
        for s in (-1.35, 1.35):
            k.poly(dark, *shoe(F, s, 8.0, 11.6, 1.0, 0.07, 8))
            eye(k, pale, F, s, 11.6, 1.0, 0.22, 0.02, 0.16, 8)
            k.poly(dark, *shoe(F, s, 13.2, 16.3, 0.95, 0.12, 8))
            eye(k, tile, F, s, 16.3, 0.95, 0.2, 0.1, 0.22, 8)
        k.poly(blue, *[F(math.cos(math.pi * j / 10) * 2.75, 14.9 + math.sin(math.pi * j / 10) * 2.3, 0.07) for j in range(11)])
        k.box(pale, (5.4, 0.3, 0.4), (0, 12.6, 0.05), F)
        for s in (-1.7, 0, 1.7):
            k.poly(dark, *shoe(F, s, 18.3, 20.4, 0.62, 0.07, 6))
        k.box(pale, (5.6, 0.25, 0.35), (0, 18.0, 0.05), F)
        k.poly(blue, F(-half, 20.7, 0.05), F(half, 20.7, 0.05), F(half, 21.2, 0.05), F(-half, 21.2, 0.05))
        k.box(brick, (0.7, H - 7.4, 0.4), (-half, 7.0, 0.05), F)
        k.cornice(tile, F, -half, half, [(0, 21.2), (0.5, 21.5), (0.5, 21.8), (0.9, 22.0), (0.9, 22.3), (0, 22.6)], False)
        k.poly(brick, F(-half, 22.2, 0.1), F(half, 22.2, 0.1), F(half, 23.0, 0.1), F(-half, 23.0, 0.1))
        k.add(brick, [F(half * (j / 2 - 0.75) + q, 23.0 + (0.9 if q == 0 else 0), 0.1) for j in range(4) for q in (-0.7, 0, 0.7)], [(3 * j, 3 * j + 2, 3 * j + 1) for j in range(4)])
    # ---- the towers on its sides, eaves on brackets, tiles.
    def tower(x, z, w, h, ang):
        """One turned to face out of the ring, w wide."""
        c, s_ = math.cos(ang), math.sin(ang)
        sides = [facing(x + c * w, z + s_ * w, c, s_), facing(x - s_ * w, z + c * w, -s_, c), facing(x + s_ * w, z - c * w, s_, -c), facing(x - c * w, z - s_ * w, -c, -s_)]
        for j, P in enumerate(sides):
            wall(k, brick, P, -w, w, 0, h, 0, 3.6)
            k.poly(stone, P(-w, 0, 0.06), P(w, 0, 0.06), P(w, 1.2, 0.06), P(-w, 1.2, 0.06))
            if j < 3:
                for y in (8.6, 13.4):
                    k.poly(dark, *shoe(P, 0, y, y + 3.2, 0.85, 0.07, 8))
                    eye(k, tile, P, 0, y + 3.2, 0.85, 0.3, 0.02, 0.2, 8)
                for q in (-1.3, 0, 1.3):
                    k.poly(dark, *shoe(P, q, 18.4, 21.0, 0.5, 0.07, 6))
                k.poly(blue, P(-w + 0.3, 21.4, 0.05), P(w - 0.3, 21.4, 0.05), P(w - 0.3, 22.4, 0.05), P(-w + 0.3, 22.4, 0.05))
                for y in (7.4, 12.6, 17.6):
                    k.box(pale, (2 * w + 0.2, 0.35, 0.35), (0, y, 0.02), P)
            for q in spread(-w, w, 0.95):
                k.box(tile, (0.3, 0.8, 1.2), (q, h - 1.0, 0.4), P)
        o = 1.5
        ring = [(x + c * a - s_ * b, z + s_ * a + c * b) for a, b in ((w + o, -w - o), (w + o, w + o), (-w - o, w + o), (-w - o, -w - o))]
        k.grid(roof, [[(p, h - 0.1, q) for p, q in ring], [(p, h + 0.25, q) for p, q in ring], [(mix(x, p, 0.1), h + 1.7, mix(z, q, 0.1)) for p, q in ring]], True, 20)
        k.poly(brick, *[(p, h - 0.1, q) for p, q in ring])
        k.turned(brick, [(0.45, h + 1.5), (0.3, h + 2.0), (0.5, h + 2.4), (0.05, h + 3.2)], 6, (x, 0, z))
        for p, q in ring:
            k.ball(brick, 0.32, (mix(x, p, 0.92), h + 0.7, mix(z, q, 0.92)), (1, 1.6, 1), 6, 4)

    for t in towers:
        tower(math.cos(t) * (R + 0.6), math.sin(t) * (R + 0.6), 3.7, 25.4, t)

    # ---- the great gate: a block with a tower at each end, a horseshoe three storeys high, a loggia over it, the stepped gable.
    X = 68.0
    F = facing(X, 0, 1, 0)
    for e in (-1, 1):
        a, b = sorted((e * 5.2, e * 11.2))
        wall(k, brick, F, a, b, 0, 25.6, 0, 3.6)
        tower(X - 3.1, e * 14.0, 3.6, 30.4, 0.0)
        P = facing(56, e * 17.3, 0, e)
        wall(k, brick, P, -9, 9, 0, 25.6, 0, 4.5)
        for s in (-5, 0, 5):
            for y in (8.6, 13.4, 18.6):
                k.poly(dark, *shoe(P, s, y, y + 3.0, 0.85, 0.07, 8))
                eye(k, tile, P, s, y + 3.0, 0.85, 0.25, 0.02, 0.18, 8)
        for s in (7.2, 9.2):
            k.poly(red, *shoe(F, e * s, 1.0, 4.6, 0.8, 0.07, 8))
            eye(k, pale, F, e * s, 4.6, 0.8, 0.25, 0.02, 0.2, 8)
        k.poly(tile, F(e * 6.2, 6.6, 0.06), F(e * 10.6, 6.6, 0.06), F(e * 10.6, 7.4, 0.06), F(e * 6.2, 7.4, 0.06))
        for y, h, w in ((8.8, 3.6, 1.0), (14.0, 3.4, 0.95), (19.0, 2.8, 0.85)):
            k.poly(dark, *shoe(F, e * 8.4, y, y + h, w, 0.07, 9))
            eye(k, tile, F, e * 8.4, y + h, w, 0.45, 0.02, 0.24, 9)
        for y in (8.0, 13.2, 18.2):
            k.box(pale, (6.0, 0.4, 0.4), (e * 8.2, y, 0.02), F)
    k.box(stone, (36.0, 1.2, 0.3), (0, 0, 0.02), F)
    wall(k, brick, F, -5.2, 5.2, 13.0, 25.6, 0, 3.6)
    # The horseshoe: a real opening, its thickness, tiles in the square round it.
    c, r = 7.4, 3.5
    a0 = math.radians(214)
    curve = [(-r * 0.83, 0), (-r * 0.83, c - r * 0.56)] + [(math.cos(a0 - (2 * a0 - math.pi) * i / 14) * r, c + math.sin(a0 - (2 * a0 - math.pi) * i / 14) * r) for i in range(15)] + [(r * 0.83, c - r * 0.56), (r * 0.83, 0)]
    rim = [(-5.2, 0), (-5.2, 4)] + [(max(-5.2, min(5.2, math.cos(a0 - (2 * a0 - math.pi) * i / 14) * 9)), max(4.0, min(13.0, c + math.sin(a0 - (2 * a0 - math.pi) * i / 14) * 9))) for i in range(15)] + [(5.2, 4), (5.2, 0)]
    k.grid(brick, [[F(s, y, 0) for s, y in rim], [F(s, y, 0) for s, y in curve]], angle=20)
    k.grid(pale, [[F(s, y, d) for s, y in curve] for d in (0, -3.2)], angle=40)
    k.poly(dark, *[F(s, y, -3.2) for s, y in curve])
    eye(k, tile, F, 0, c + r, r, 0.9, 0.02, 0.3, 16)
    for i in range(17):
        a = a0 - (2 * a0 - math.pi) * i / 16
        k.ball(pale, 0.3, F(math.cos(a) * r, c + math.sin(a) * r, 0.1), (1, 1, 1), 5, 3)
    for e in (-1, 1):
        k.poly(blue, F(e * 5.0, 9.4, 0.06), F(e * 3.6, 10.6, 0.06), F(e * 1.2, 11.9, 0.06), F(e * 0.1, 12.0, 0.06), F(e * 0.1, 12.8, 0.06), F(e * 5.0, 12.8, 0.06))
        k.box(pale, (0.5, 13.0, 0.5), (e * 5.2, 0, 0.05), F)
    # The loggia: a tall arch between two small, on white columns.
    k.box(pale, (11.0, 0.5, 0.6), (0, 13.0, 0.05), F)
    k.poly(blue, F(-4.9, 14.0, 0.05), F(4.9, 14.0, 0.05), F(4.9, 22.6, 0.05), F(-4.9, 22.6, 0.05))
    k.poly(dark, *shoe(F, 0, 14.2, 21.4, 2.0, 0.12, 14))
    eye(k, tile, F, 0, 21.4, 2.0, 0.6, 0.06, 0.4, 14)
    for e in (-1, 1):
        k.poly(dark, *shoe(F, e * 3.7, 14.2, 18.2, 0.85, 0.12, 9))
        eye(k, tile, F, e * 3.7, 18.2, 0.85, 0.3, 0.06, 0.3, 9)
        for s in (2.2, 2.8, 4.7):
            k.column(tile, F, e * s, 0.35, 14.2, 17.2, 0.17, 7)
    rail(k, tile, F, -4.6, 4.6, 13.6, 1.1, 0.4, 0.5)
    for s in spread(-11.2, 11.2, 1.0):
        k.poly(tile if round(s) % 2 else blue, F(s - 0.4, 23.4, 0.06), F(s + 0.4, 23.4, 0.06), F(s + 0.4, 24.8, 0.06), F(s, 25.2, 0.06), F(s - 0.4, 24.8, 0.06))
    k.cornice(tile, F, -11.2, 11.2, [(0, 25.2), (0.5, 25.5), (0.5, 25.9), (1.0, 26.2), (1.0, 26.5), (0, 26.9)])
    for w, y0, y1 in ((7.4, 26.4, 29.2), (5.4, 29.2, 30.8), (3.2, 30.8, 32.6), (1.5, 32.6, 34.0)):
        k.box(brick, (2 * w, y1 - y0, 1.6), (0, y0, -0.9), F)
        k.box(tile, (2 * w + 0.5, 0.35, 2.1), (0, y1 - 0.1, -0.9), F)
        for e in (-1, 1):
            k.ball(brick, 0.4, F(e * (w - 0.3), y1 + 0.7, -0.9), (1, 1.5, 1), 6, 4)
    k.poly(tile, F(-6.6, 27.2, -0.02), F(6.6, 27.2, -0.02), F(6.6, 28.6, -0.02), F(-6.6, 28.6, -0.02))
    k.poly(blue, *disc(F, 1.0, 0.0, 0, 31.4, 12))
    k.poly(roof, (46, 25.6, -17.3), (X, 25.6, -17.3), (X, 25.6, 17.3), (46, 25.6, 17.3))
    P = facing(47, 0, -1, 0)
    wall(k, brick, P, -17.3, 17.3, 0, 25.6, 0, 5)
    for z, y, w in ((0, 34, 3.6), (-14, 32, 2.6), (14, 32, 2.6)):
        x = X - 0.9 if z == 0 else X - 3.1
        k.box(iron, (0.14, 6.0, 0.14), (x, y - 0.3, z))
        for m, q0, q1 in (((crimson, 0, 0.25), (yellow, 0.25, 0.75), (crimson, 0.75, 1)) if z == 0 else ((crimson, 0, 1),)):
            k.grid(m, [[(x + 0.05 + math.sin(t * 6) * 0.18, y + 3.6 + 1.9 * (1 - q) - t * 0.35, z + t * w) for t in (0, 0.25, 0.5, 0.75, 1)] for q in (q0, q1)], angle=60)

    # ---- inside: the sand, the red fence, the stone tiers, two storeys of galleries under the roof's ring.
    k.poly(sand, *[(math.cos(TAU * i / 48) * 30.4, 0.45, math.sin(TAU * i / 48) * 30.4) for i in range(48)])
    k.turned(red, [(30.2, 0.4), (30.2, 2.0), (30.5, 2.0), (30.5, 0.4)], 48, angle=30)
    tiers = [(32.6, 0.4), (32.6, 2.6)]
    for i in range(10):
        r, y = 32.6 + 1.7 * i, 2.6 + 1.05 * i
        tiers += [(r + 1.7, y), (r + 1.7, y + 1.05)]
    k.turned(seat, tiers, 60, angle=20)
    k.turned(brick, [(49.6, 12.6), (49.6, 14.4), (50.0, 14.4)], 60, angle=20)
    k.turned(seat, [(50.0, 14.0), (56, 18), (R - 0.4, 18.4)], 60, angle=20)
    k.turned(roof, [(50.2, 21.4), (50.2, 21.9), (56, 23.2), (R - 0.2, 22.4)], 60, angle=20)
    k.turned(brick, [(R - 0.2, 7), (R - 0.2, 22.4)], 60, angle=20)
    for i in range(60):
        a = TAU * i / 60
        k.box(tile, (0.28, 7.2, 0.28), (math.cos(a) * 50.3, 14.3, math.sin(a) * 50.3))
    return k.node("las-ventas", 7, 0.46)


# ------------------------------------------------------------------------ Atocha
def atocha():
    # x north-north-west to the roundabout, z to the right. The iron hall 48 m wide down the middle, brick along both sides.
    k = Kit()
    brick, stone, pale = mat("at_brick", 0xB9704F, 0.94), mat("at_stone", 0xDCCDB4, 0.92), mat("at_pale", 0xC98B69, 0.93)
    iron, rib, glass = mat("at_iron", 0x77827E, 0.6, 0.3), mat("at_rib", 0x8E9993, 0.6, 0.3), mat("at_glass", 0x505C5F, 0.25, 0.3)
    zinc, seam, dark = mat("at_zinc", 0x7D8386, 0.6, 0.3), mat("at_seam", 0x6D7376, 0.6, 0.3), mat("at_dark", 0x33363A, 0.5)
    white, gold = mat("at_white", 0xEFECE2, 0.6), mat("at_gold", 0xC9A24A, 0.4, 0.7)
    crimson, yellow = mat("at_red", 0xB3262C, 0.8), mat("at_yellow", 0xE0B22E, 0.8)
    L, X = 82.0, 82.0
    prof = [(24.4, 9.6), (23.0, 12.4), (20.4, 15.6), (16.8, 18.8), (12.4, 21.8), (7.6, 24.4), (3.6, 26.2), (0, 27.4)]
    full = [(-z, y) for z, y in prof] + [(z, y) for z, y in reversed(prof[:-1])]

    def top(s):
        s = abs(s)
        for (a, p), (b, q) in zip(prof, prof[1:]):
            if s >= b:
                return mix(q, p, (s - b) / (a - b))
        return prof[-1][1]

    # ---- the roof: zinc in strips, a glazed ridge.
    xs = [-L + 164 * i / 16 for i in range(17)]
    k.grid(zinc, [[(x, y, z) for x in xs] for z, y in full], angle=20)
    for x in xs[1:-1]:
        k.pipe(seam, [(x, y + 0.1, z) for z, y in full], 0.16, 4, caps=False)
    k.grid(glass, [[(x, y, z) for x in (-L + 6, L - 6)] for z, y in ((-5.4, 26.0), (-5.2, 26.9), (0, 29.0), (5.2, 26.9), (5.4, 26.0))], angle=20)
    for x in spread(-L + 6, L - 6, 3.0):
        k.pipe(rib, [(x, 26.9, -5.25), (x, 29.05, 0), (x, 26.9, 5.25)], 0.1, 4, caps=False)
    for x, a in ((L - 6, 1), (-L + 6, -1)):
        W = facing(x, 0, a, 0)
        k.poly(iron, W(-5.4, 25.0, 0), W(5.4, 25.0, 0), W(5.2, 26.9, 0), W(0, 29.0, 0), W(-5.2, 26.9, 0))

    # ---- the great glass fan: mullions, a lattice under the arch, its iron rim, the clock's shrine below.
    for x, a in ((X, 1), (-X, -1)):
        F = facing(x, 0, a, 0)
        m = [-24.4 + 48.8 * i / 28 for i in range(29)]
        k.grid(glass, [[F(s, 0.6, -0.6) for s in m], [F(s, top(s) - 0.3, -0.6) for s in m]], angle=20)
        k.box(stone, (48.8, 1.4, 1.0), (0, 0, -0.4), F)
        if a < 0:
            for s in m[::2]:
                k.box(iron, (0.2, top(s) - 1, 0.3), (s, 0.6, -0.5), F)
            continue
        for i, s in enumerate(m):
            k.box(iron, (0.34 if i % 4 == 0 else 0.2, top(s) - 1.6, 0.55 if i % 4 == 0 else 0.35), (s, 0.8, -0.45), F)
        for y in (6.2, 12.6, 18.6):
            w = max(s for s in m if top(s) > y + 0.5)
            k.box(iron, (2 * w, 0.24, 0.3), (0, y, -0.45), F)
        for j in range(28):
            s = (m[j] + m[j + 1]) / 2
            for q in range(1, 5):
                y = top(s) - 1.2 - q * 2.6
                if y > 2:
                    k.ball(rib, 0.13, F(s, y, -0.35), (1, 1, 1), 4, 2)
        for w, d0, d1, mm in ((0.0, -0.8, 0.9, rib), (1.5, -0.5, 0.45, iron)):
            pts = [(s * (1 - w / 26), y - w * (0.55 + 0.45 * (1 - abs(s) / 24.4))) for s, y in full]
            t = 0.8 if w == 0 else 0.35
            low = [(s * (1 - t / 24.4), y - t * (0.55 + 0.45 * (1 - abs(s) / 24.4))) for s, y in pts]
            k.grid(mm, [[F(s, y, d0) for s, y in low], [F(s, y, d1) for s, y in low], [F(s, y, d1) for s, y in pts], [F(s, y, d0) for s, y in pts]], angle=20)
        # (Little rounds between the two rims.)
        for i in range(48):
            s = -23.4 + 46.8 * i / 47
            k.poly(rib, *disc(F, 0.34, -0.1, s * 0.965, top(s) - 1.15, 6))
        for i in range(60):
            s = -24 + 48 * i / 59
            k.ball(rib, 0.24, F(s, top(s) + 0.25, 0.6), (1, 1, 1), 5, 3)
        # The crown: a swag between two griffins, the globe, the flag.
        k.box(rib, (8.4, 1.6, 1.4), (0, 26.6, 0.0), F)
        k.box(rib, (9.2, 0.4, 1.8), (0, 28.1, 0.0), F)
        for e in (-1, 1):
            x1, y1, z1 = F(e * 3.4, 28.5, 0)
            lion(k, dark, (x1, y1, z1), math.pi / 2 * e, 2.6)
            for q in range(5):
                k.ball(rib, 0.26, F(e * (0.5 + q * 0.75), 27.5 - math.sin(q / 4 * math.pi) * 0.5, 0.8), (1, 1, 1), 5, 3)
        k.turned(rib, [(0.9, 28.4), (0.6, 29.2), (0.45, 30.0)], 8, F(0, 0, 0))
        k.ball(stone, 1.25, F(0, 31.0, 0), (1, 1, 1), 14, 9)
        k.box(iron, (0.12, 5.4, 0.12), (0, 32.0, 0), F)
        for mm, q0, q1 in ((crimson, 0, 0.25), (yellow, 0.25, 0.75), (crimson, 0.75, 1)):
            k.grid(mm, [[F(t * 3.4, 35.2 + 2.0 * (1 - q) - t * 0.3, 0.05 + math.sin(t * 6) * 0.2) for t in (0, 0.25, 0.5, 0.75, 1)] for q in (q0, q1)], angle=60)
        # The clock, in stone with scrolls and a coat of arms.
        k.box(stone, (9.2, 3.0, 2.2), (0, 0, 1.0), F)
        k.box(stone, (5.2, 5.4, 1.6), (0, 3.0, 0.8), F, 0.86)
        k.box(stone, (3.4, 1.4, 1.4), (0, 8.3, 0.8), F, 0.8)
        k.ball(stone, 0.8, F(0, 10.4, 0.8), (1, 1.2, 1), 8, 6)
        clockface(k, white, gold, dark, facing(X + 1.65, 0, 1, 0), 5.9, 1.45, 0.05)
        for e in (-1, 1):
            k.grid(stone, [[F(e * s, y, d) for d in (0.2, 1.7)] for s, y in ((2.4, 7.6), (3.0, 6.4), (3.5, 5.0), (4.4, 3.9), (4.6, 3.0))], angle=35)
            k.poly(stone, *[F(e * s, y, 1.7) for s, y in ((2.2, 3.0), (2.4, 7.6), (3.0, 6.4), (3.5, 5.0), (4.4, 3.9), (4.6, 3.0))])

    # ---- the brick: arcades down both sides, a pavilion of two storeys at each corner with a rounded zinc roof.
    def bay(F, s, w, two=True):
        """One bay: an arched window in stone below, a square one with a brow above, a pier either side."""
        arched(k, stone, F, s, 1.2, 5.7, 1.35, 0.06, 9)
        arched(k, dark, F, s, 1.5, 5.3, 1.0, 0.14, 9)
        k.box(stone, (0.12, 3.6, 0.12), (s, 1.5, 0.12), F)
        if two:
            pane(k, stone, dark, F, s, 7.6, 0.75, 2.3, 0.3, 0.03)
            k.box(stone, (2.4, 0.3, 0.45), (s, 10.2, 0.1), F)
        for q in (-0.5, 0.5):
            k.box(pale, (0.9, 11.2, 0.35), (s + q * w, 0, 0.05), F)

    for e in (-1, 1):
        for x0, x1, tall in ((60.0, 84.0, True), (-84.0, -62.0, True)):
            z0, z1 = sorted((e * 25.0, e * 44.4))
            for name, P, half in onto(x0, x1, z0, z1):
                wall(k, brick, P, -half, half, 0, 11.6, 0, 3.9)
                k.box(stone, (2 * half + 0.2, 1.0, 0.4), (0, 0, 0.05), P)
                k.box(stone, (2 * half + 0.2, 0.5, 0.5), (0, 6.4, 0.05), P)
                k.cornice(stone, P, -half, half, [(0, 10.8), (0.3, 11.0), (0.3, 11.4), (0.9, 11.8), (0.9, 12.2), (0, 12.4)])
                n = 4 if half < 10 else 5
                for i in range(n):
                    bay(P, -half + 2 * half * (i + 0.5) / n, 2 * half / n)
                rail(k, stone, P, -half, half, 12.3, 0.9, 0.3, 1.0)
            rows = []
            for inn, y in ((0.4, 12.3), (0.7, 14.2), (1.7, 15.9), (3.4, 17.1), (5.8, 17.7)):
                rows.append([(x0 + inn, y, z0 + inn), (x1 - inn, y, z0 + inn), (x1 - inn, y, z1 - inn), (x0 + inn, y, z1 - inn)])
            k.grid(zinc, rows, True, 25)
            k.poly(zinc, *rows[-1])
            for i in range(4):
                k.pipe(seam, [r[i] for r in rows], 0.22, 4)
            for name, P, half in onto(x0, x1, z0, z1):
                for s in (-half * 0.5, 0, half * 0.5):
                    k.box(stone, (1.7, 2.2, 1.5), (s, 12.8, -0.9), P)
                    k.poly(dark, *disc(P, 0.55, -0.12, s, 14.0, 10))
                    hoop(k, stone, P, s, 14.9, 0.5, 0.45, -1.6, 0.0, 6)
        F = facing(-1, e * 43.4, 0, e)
        wall(k, brick, F, -61, 61, 0, 9.6, 0, 4.8)
        k.box(stone, (122, 1.0, 0.35), (0, 0, 0.03), F)
        k.box(stone, (122, 0.45, 0.4), (0, 6.4, 0.03), F)
        k.cornice(stone, F, -61, 61, [(0, 9.0), (0.6, 9.4), (0.6, 9.8), (0, 10.0)])
        for i in range(24):
            bay(F, -61 + 122 * (i + 0.5) / 24, 122 / 24, False)
        a, b = e * 43.4, e * 24.4
        k.poly(zinc, (-62, 9.9, a), (60, 9.9, a), (60, 12.6, b), (-62, 12.6, b))
        for x in spread(-62, 60, 8.0):
            k.pipe(seam, [(x, 10.0, a), (x, 12.7, b)], 0.13, 4)
        W = facing(0, e * 24.4, 0, e)
        k.grid(iron, [[W(s, y, 0) for s in (-L, 0, L)] for y in (0, 13.0)], angle=20)
    return k.node("atocha", 7, 0.48)


BUILD = {"almudena": almudena, "las-ventas": ventas, "atocha": atocha}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

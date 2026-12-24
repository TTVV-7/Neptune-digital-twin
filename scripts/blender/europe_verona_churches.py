"""Verona's two big churches for City Drive, as europe_verona.py: Sant'Anastasia and the cathedral, each with its tower.
  python europe_verona_churches.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail  # noqa: E402


def courses(k, ms, F, s0, s1, y0, y1, h=0.62, d=0.0, step=9.0):
    """A wall in stripes, brick and tufa by turns."""
    n, w = max(1, round((y1 - y0) / h)), max(1, round((s1 - s0) / step))
    for i in range(n):
        a, b = mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n)
        k.grid(ms[i % len(ms)], [[F(mix(s0, s1, j / w), y, d) for j in range(w + 1)] for y in (a, b)], angle=20)


def lancet(k, m, F, s, y0, y1, half, d):
    """A pointed patch laid on a wall."""
    k.poly(m, *ogive(F, s, y0, y1, half, d))


def rake(k, m, F, a, b, step=0.8, w=0.3, drop=0.75, d=0.22):
    """The row of little hanging arches under an edge, level or up a gable: a: ( s, y ) to b."""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    n = max(1, round(L / step))
    for i in range(n + 1):
        s, y = mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)
        k.add(m, [F(s - w / 2, y - drop, 0.02), F(s + w / 2, y - drop, 0.02), F(s + w / 2, y, d), F(s - w / 2, y, d), F(s - w / 2, y, 0), F(s + w / 2, y, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
    k.grid(m, [[F(*a, d), F(*b, d)], [F(a[0], a[1] + 0.34, d), F(b[0], b[1] + 0.34, d)], [F(a[0], a[1] + 0.34, -0.1), F(b[0], b[1] + 0.34, -0.1)]], angle=20)


def pinnacle(k, stone, tip, x, z, y0, y1, w=0.9, spire=2.2):
    """A square turret with a pointed cap and a cross, as both churches have at every corner."""
    k.box(stone, (w, y1 - y0, w), (x, y0, z))
    k.box(stone, (w * 1.35, 0.3, w * 1.35), (x, y1, z))
    k.turned(tip, [(w * 0.62, y1 + 0.3), (0.05, y1 + 0.3 + spire)], 8, (x, 0, z), angle=20)
    k.pipe(tip, [(x, y1 + spire, z), (x, y1 + spire + 1.0, z)], 0.05, 4)


def twolight(k, white, dark, F, s, y0, y1, half, d=0.05):
    """A tall pointed window: two lights and a round one over them, in a white frame."""
    lancet(k, white, F, s, y0 - 0.25, y1 + 0.35, half + 0.35, d)
    for e in (-1, 1):
        lancet(k, dark, F, s + e * half * 0.5, y0, y1 - half * 1.05, half * 0.42, d + 0.06)
    k.poly(dark, *disc(F, half * 0.4, d + 0.07, s, y1 - half * 0.62, 10))


# ------------------------------------------------------------------------ Sant'Anastasia
def sant_anastasia():
    # x south-west to the little square: the bare front at x 48.6; z north-west. The tower stands over the chapels on that side.
    k = Kit()
    brick, old, plain = mat("sa_brick", 0x9C5F47, 0.95), mat("sa_old", 0x874E3B, 0.96), mat("sa_plain", 0x9C8671, 0.96)
    worn = mat("sa_worn", 0x8E7763, 0.97)
    white, red, dark = mat("sa_white", 0xDFD8CA, 0.9), mat("sa_red", 0xB5796A, 0.9), mat("sa_dark", 0x2A2724, 0.6)
    tile, wood, spire_ = mat("sa_tile", 0xA8603F, 0.95), mat("sa_wood", 0x4E3828, 0.85), mat("sa_spire", 0x7A4A3A, 0.95)
    c = -1.6
    n0, n1, a0, a1 = c - 6.3, c + 6.3, -14.4, 11.2
    # ---- the nave and its aisles.
    for e, zn, za in ((-1, n0, a0), (1, n1, a1)):
        F, G = facing(24, zn, 0, e), facing(24, za, 0, e)
        wall(k, brick, F, -24.4, 24.4, 14, 22, 0, 6)
        wall(k, brick, G, -24.4, 24.4, 0, 12, 0, 6)
        rake(k, white, F, (-24.4, 21.4), (24.4, 21.4), 1.0)
        rake(k, white, G, (-24.4, 11.5), (24.4, 11.5), 1.0)
        k.grid(tile, [[(x, 12.2, za + e * 0.6) for x in (-0.4, 12, 24, 36, 48.3)], [(x, 16.6, zn) for x in (-0.4, 12, 24, 36, 48.3)]], angle=20)
        for i in range(6):
            x = 3.6 + i * 8.1
            s = (24 - x) * e
            # The spur walls over the aisle roofs, their tops in white stone, a pinnacle on each one's foot.
            z0, z1 = zn, za + e * 0.9
            for q in (-0.35, 0.35):
                k.poly(old, (x + q, 12, z0), (x + q, 19.6, z0), (x + q, 14.4, z1), (x + q, 12, z1))
            k.grid(white, [[(x - 0.45, y, z), (x + 0.45, y, z)] for y, z in ((19.75, z0), (14.55, z1))], angle=20)
            k.box(old, (1.0, 14.5, 1.3), (x, 0, za + e * 0.55))
            pinnacle(k, old, spire_, x, za + e * 0.6, 14.4, 16.6, 0.85, 1.9)
            if i < 5:
                m = s - e * 4.05
                k.poly(dark, *disc(F, 1.0, 0.09, m, 18.4, 14))
                hoop(k, white, F, m, 18.4, 1.0, 0.26, 0.02, 0.2, 10)
                twolight(k, white, dark, G, m, 4.2, 9.8, 0.8)
    pitched(k, tile, -1, 48.4, n0 - 0.7, n1 + 0.7, 22, 27.2, "x")
    # ---- the front, never finished: rough courses between brick piers, a round window, the double door.
    F = facing(48.6, c, 1, 0)
    courses(k, (plain, worn, plain), F, -6.3, 6.3, 0, 22, 0.8, 0, 6)
    k.poly(plain, F(-6.3, 22), F(6.3, 22), F(0, 27.1))
    k.poly(plain, *[F(s, y, -0.5) for s, y in ((6.3, 22), (-6.3, 22), (0, 27.1))])
    for e in (-1, 1):
        w = 6.3 if e > 0 else 6.5
        courses(k, (plain, worn, plain), F, *sorted((e * 6.3, e * (6.3 + w))), 0, 12.4, 0.8, 0, 6)
        k.poly(plain, F(e * 6.3, 12.4), F(e * (6.3 + w), 12.4), F(e * 6.3, 17))
        rake(k, white, F, (e * (6.6 + w), 11.9), (e * 6.6, 16.6), 0.9)
        rake(k, white, F, (e * 6.9, 21.5), (0, 27.0), 0.9)
        for s, y in ((e * 6.3, 22.0), (e * (5.9 + w), 12.4)):
            upright(k, brick, F, s, 0, y, 1.3, 0, 0.7)
        k.pipe(white, [F(e * 6.9, 22.2, 0.1), F(0, 27.6, 0.1)], 0.2, 4)
        pinnacle(k, brick, spire_, 48.2, c + e * (5.9 + w), 12.4, 16, 1.2, 2.6)
        pinnacle(k, brick, spire_, 48.2, c + e * 6.3, 21.8, 24.6, 1.2, 2.6)
        twolight(k, white, dark, F, e * 9.5, 4.4, 11.2, 0.95, 0.1)
        k.poly(dark, *[F(s, y, 0.12) for s, y in ((e * 2.2 - 0.3, 23), (e * 2.2 + 0.3, 23), (e * 2.2 + 0.3, 24.4), (e * 2.2 - 0.3, 24.4))])
    k.poly(dark, *disc(F, 2.0, 0.14, 0, 16.2, 28))
    k.grid(white, [[F(r * math.cos(t), 16.2 + r * math.sin(t), d) for t in (TAU * i / 28 for i in range(28))] for r, d in ((2.55, 0.02), (2.5, 0.3), (2.05, 0.3), (2.0, 0.12))], True, 25)
    for i in range(6):
        t = TAU * i / 6
        k.pipe(white, [F(0.1, 16.2, 0.2), F(2.0 * math.cos(t), 16.2 + 2.0 * math.sin(t), 0.2)], 0.07, 4)
    # The portal: five pointed arches one in another, white, red and dark, a white gable over them.
    P = lambda s, y, d=0.0: F(s, y, d)  # noqa: E731
    k.box(white, (10.4, 0.45, 2.6), (0, -0.1, 1.4), F)
    k.box(white, (9.4, 0.45, 1.6), (0, 0.3, 0.9), F)
    for i, m in enumerate((white, red, dark, white, red, white)):
        lancet(k, m, F, 0, 0.6, 11.4 - i * 0.55, 4.3 - i * 0.33, 0.4 + i * 0.06)
    for e in (-1, 1):
        for i, m in enumerate((white, red, dark, white)):
            k.column(m, F, e * (4.05 - i * 0.36), 0.86 + i * 0.02, 0.7, 6.4, 0.16, 8)
        k.pipe(white, [P(e * 5.0, 8.4, 0.5), P(0, 13.2, 0.5)], 0.26, 4)
        k.poly(wood, F(e * 0.25, 0.7, 0.78), F(e * 2.3, 0.7, 0.78), F(e * 2.3, 5.4, 0.78), F(e * 0.25, 5.4, 0.78))
        for y in spread(0.9, 5.2, 0.9):
            for s in (0.75, 1.3, 1.85):
                k.box(dark, (0.4, 0.62, 0.08), (e * s, y - 0.3, 0.8), F)
    k.box(white, (0.45, 5.2, 0.4), (0, 0.6, 0.7), F)
    k.box(white, (5.4, 0.5, 0.5), (0, 5.5, 0.7), F)
    k.poly(plain, P(-4.7, 8.5, 0.35), P(4.7, 8.5, 0.35), P(0, 12.9, 0.35))
    # ---- the arms, gabled, a tall window and a deep blind arch in each end.
    for z0, z1, e in ((-21.6, n0, -1), (n1, 19.9, 1)):
        for F, x in ((facing(-0.6, (z0 + z1) / 2, 1, 0), 1), (facing(-11.5, (z0 + z1) / 2, -1, 0), -1)):
            half = (z1 - z0) / 2
            wall(k, brick, F, -half, half, 0, 22, 0, 5)
            rake(k, white, F, (-half, 21.4), (half, 21.4), 1.0)
            if x > 0:
                lancet(k, dark, F, e * 2.6, 5, 15, 0.55, 0.08)
        F = facing(-6.05, z0 if e < 0 else z1, 0, e)
        wall(k, brick, F, -5.45, 5.45, 0, 22, 0, 4)
        k.poly(brick, F(-5.45, 22), F(5.45, 22), F(0, 27))
        lancet(k, old, F, 0, 2, 23.4, 3.3, 0.05)
        twolight(k, white, dark, F, 0, 7, 17.6, 1.7, 0.1)
        for q in (-1, 1):
            k.pipe(white, [F(q * 5.9, 22.3, 0), F(0, 27.8, 0)], 0.3, 4)
            rake(k, white, F, (q * 5.45, 21.4), (0, 26.4), 0.9)
            upright(k, brick, F, q * 4.9, 0, 21.8, 1.2, 0, 0.6)
            pinnacle(k, brick, spire_, *F(q * 5.0, 0, -0.4)[::2], 22, 24.6, 1.1, 2.4)
        pinnacle(k, brick, spire_, *F(0, 0, -0.3)[::2], 27, 28.6, 0.8, 1.8)
    pitched(k, tile, -12.1, 0, -21.3, 19.6, 22, 27.1, "z")
    # ---- behind them the choir with its many-sided end, two chapels to a side, the sacristy.
    def chapel(x0, x1, z0, z1, h, rise, m, sides=5, lights=(0.3, 0.85), half=0.6):
        """A chapel running back to x0 with a five-sided end, a hanging frieze, a tiled roof."""
        zc, r = (z0 + z1) / 2, (z1 - z0) / 2
        xc = x0 + r
        ring = [(xc - r * math.sin(math.pi * i / sides) / math.cos(math.pi / sides / 2) * 0.97, zc - r * math.cos(math.pi * i / sides)) for i in range(sides + 1)]
        for a, b in zip(ring, ring[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
            F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
            wall(k, m, F, -L / 2, L / 2, 0, h, 0, 5)
            lancet(k, white, F, 0, h * lights[0] - 0.2, h * lights[1] + 0.3, half + 0.25, 0.05)
            lancet(k, dark, F, 0, h * lights[0], h * lights[1], half, 0.12)
            rake(k, white, F, (-L / 2, h - 0.6), (L / 2, h - 0.6), 0.75)
            for e in (-1, 1):
                upright(k, m, F, e * L / 2, 0, h, 0.7, 0, 0.35)
            k.poly(tile, F(-L / 2 - 0.2, h, 0.5), F(L / 2 + 0.2, h, 0.5), (xc, h + rise, zc))
        for e, z in ((-1, z0), (1, z1)):
            F = facing((xc + x1) / 2, z, 0, e)
            wall(k, m, F, -(x1 - xc) / 2, (x1 - xc) / 2, 0, h, 0, 5)
            rake(k, white, F, (-(x1 - xc) / 2, h - 0.6), ((x1 - xc) / 2, h - 0.6), 0.9)
        pitched(k, tile, xc, x1, z0 - 0.5, z1 + 0.5, h, h + rise, "x")

    chapel(-41.4, -11, -9.2, 1.4, 20.5, 4.2, brick, 5, (0.22, 0.82), 0.75)
    chapel(-34, -11, -15.2, -9.2, 11.5, 2.6, brick, 3)
    chapel(-33.6, -11, -21.6, -15.2, 11, 2.6, brick, 3)
    chapel(-34.6, -11, 1.4, 7.4, 11.5, 2.6, brick, 3)
    chapel(-34.2, -11, 7.4, 15.6, 11, 2.6, brick, 3)
    chapel(-40.6, -11.6, 16.4, 25.6, 8.8, 2.8, old, 5, (0.4, 0.85), 0.5)
    # ---- the tower: a brick shaft in four long panels, three-arched bells, a white rail, a spire edged in white.
    tx, tz, r = -17.0, 10.2, 4.35
    for i in range(4):
        F = around(TAU * i / 4, r, 0, tx, tz)
        wall(k, brick, F, -r, r, 0, 54.2, 0, 4.2)
        for s in (-r + 0.5, r - 0.5):
            upright(k, brick, F, s, 8, 53.4, 1.0, 0, 0.3)
        for s in (-1.35, 1.35):
            upright(k, brick, F, s, 13, 44, 0.45, 0, 0.18)
        for y in (13, 22, 31, 40, 44.6, 53.4):
            rake(k, brick if y < 44 else white, F, (-r, y), (r, y), 0.62, 0.24, 0.5, 0.26)
        for j in range(8):
            y = 9 + j * 5.2
            k.box(white, (0.9, 0.24, 0.1), ((-1) ** j * (r - 0.45), y, 0.3), F)
        for y in (17, 27, 36):
            lancet(k, dark, F, 0, y, y + 1.7, 0.28, 0.1)
        for s in (-2.05, 0, 2.05):
            arched(k, dark, F, s, 46.0, 51.4, 0.82, 0.08, 10)
            hoop(k, brick, F, s, 50.58, 0.82, 0.28, 0.02, 0.22, 10)
        for s in (-3.05, -1.02, 1.02, 3.05):
            k.column(white, F, s, 0.18, 46.0, 50.6, 0.17, 8)
        k.box(white, (2 * r + 0.8, 0.3, 0.7), (0, 45.6, 0.05), F)
        k.box(white, (2 * r + 1.2, 0.5, 1.1), (0, 54.0, 0.1), F)
        rail(k, white, F, -r - 0.45, r + 0.45, 54.5, 1.35, 0.35, 0.7)
    k.poly(plain, *[(tx + a * r, 54.45, tz + b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(spire_, [(3.7, 54.4), (3.7, 55.6), (0.12, 69.6)], 8, (tx, 0, tz), turn=math.pi / 8, angle=15)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.pipe(white, [(tx + 3.72 * math.cos(t), 55.6, tz + 3.72 * math.sin(t)), (tx, 69.7, tz)], [0.17, 0.06], 4)
        for j in range(7):
            u = (j + 0.5) / 7
            k.box(white, (0.26, 0.42, 0.26), (tx + 3.75 * (1 - u) * math.cos(t), mix(55.6, 69.6, u), tz + 3.75 * (1 - u) * math.sin(t)))
    k.ball(white, 0.38, (tx, 70.0, tz), segs=8, rings=6)
    k.pipe(dark, [(tx, 70.2, tz), (tx, 73.0, tz)], 0.07, 4)
    k.pipe(dark, [(tx - 0.6, 72.2, tz), (tx + 0.6, 72.2, tz)], 0.06, 4)
    return k.node("sant-anastasia", 6.0, 0.5, 12)


# ------------------------------------------------------------------------ the cathedral
def verona_duomo():
    # x south-west to its square: the front at x 38.4; z north-west. The white tower stands by the south-east flank, a chapel before it.
    k = Kit()
    pale, rose, tufa = mat("vd_pale", 0xDCCFB5, 0.93), mat("vd_rose", 0xD2A992, 0.93), mat("vd_tufa", 0xD6BE8C, 0.95)
    brick, white, dark = mat("vd_brick", 0xAA6448, 0.95), mat("vd_white", 0xE9E2D2, 0.9), mat("vd_dark", 0x2A2826, 0.6)
    tile, wood, tip, plaster = mat("vd_tile", 0xA8603F, 0.95), mat("vd_wood", 0x4A3A2C, 0.85), mat("vd_tip", 0x9A5A42, 0.95), mat("vd_plaster", 0xCDB994, 0.94)
    c = 2.0
    n0, n1, a0, a1 = c - 6.7, c + 6.7, c - 15, c + 15
    striped = (brick, tufa)
    for e, zn, za in ((-1, n0, a0), (1, n1, a1)):
        F, G = facing(5, zn, 0, e), facing(5, za, 0, e)
        courses(k, striped, F, -33, 33, 19, 24.3, 0.6, 0, 11)
        courses(k, striped, G, -33, 33, 0, 17, 0.6, 0, 11)
        rake(k, tufa, F, (-33, 23.6), (33, 23.6), 1.1)
        rake(k, tufa, G, (-33, 16.4), (33, 16.4), 1.1)
        k.grid(tile, [[(x, 17.2, za + e * 0.6) for x in (-28, -10, 10, 25, 38)], [(x, 21.4, zn) for x in (-28, -10, 10, 25, 38)]], angle=20)
        for i in range(6):
            x = 33 - i * 11.6
            s = (5 - x) * e
            courses(k, striped, facing(x, za + e * 1.1, 0, e), -0.65, 0.65, 0, 18.6, 0.6)
            for q in (-1, 1):
                courses(k, striped, facing(x + q * 0.65, za + e * 0.55, q, 0), -0.55, 0.55, 0, 18.6, 0.6)
            pinnacle(k, brick, tip, x, za + e * 0.5, 18.6, 20.4, 1.1, 2.4)
            pinnacle(k, brick, tip, x, zn + e * 0.2, 24.0, 25.6, 0.9, 1.9)
            if i < 5:
                m = s + e * 5.8
                k.poly(dark, *disc(F, 0.85, 0.09, m, 22.0, 14))
                hoop(k, white, F, m, 22.0, 0.85, 0.24, 0.02, 0.2, 10)
                if not (e < 0 and i in (3, 4)):
                    twolight(k, white, dark, G, m, 5.6, 12.6, 0.85)
    pitched(k, tile, -28, 38.2, n0 - 0.6, n1 + 0.6, 24.4, 28.2, "x")
    k.poly(plaster, (-28, 24.3, n0), (-28, 24.3, n1), (-28, 28.0, c))
    wall(k, plaster, facing(-28, c, -1, 0), -15, 15, 0, 17, 0, 6)
    wall(k, plaster, facing(-28, c, -1, 0), -6.7, 6.7, 17, 24.3, 0, 6)
    for e in (-1, 1):
        k.poly(plaster, (-28, 17, c + e * 15), (-28, 17, c + e * 6.7), (-28, 21.4, c + e * 6.7))
    # ---- the front: three steps of roof, pale and rose courses, hanging arches along every edge.
    F = facing(38.4, c, 1, 0)
    skin = (pale, pale, rose, pale)
    courses(k, skin, F, -15, 15, 0, 4.2, 0.7, 0, 5)
    courses(k, (pale, pale, pale, rose), F, -15, 15, 4.2, 17, 1.0, 0, 5)
    wall(k, pale, F, -6.7, 6.7, 17, 24.3, 0, 4)
    k.poly(pale, F(-6.7, 24.3), F(6.7, 24.3), F(0, 28))
    for e in (-1, 1):
        k.poly(pale, F(e * 6.7, 17), F(e * 15, 17), F(e * 6.7, 21.4))
        rake(k, white, F, (e * 15.2, 16.6), (e * 6.9, 21.0), 0.75)
        rake(k, white, F, (e * 6.7, 20.4), (0, 23.7), 0.75, 0.3, 0.75, 0.5)
        rake(k, white, F, (e * 7.1, 24.2), (0, 27.9), 0.75, 0.3, 0.75, 0.34)
        k.box(white, (8.3, 0.22, 0.25), (e * 10.9, 16.9, 0.1), F)
        # The piers beside the middle, a knob on each.
        upright(k, white, F, e * 6.4, 0, 19.2, 1.0, 0, 1.0)
        k.ball(white, 0.42, F(e * 6.4, 19.7, 0.5), segs=8, rings=6)
        upright(k, pale, F, e * 14.5, 0, 16.6, 1.0, 0, 0.5)
        pinnacle(k, white, tip, 37.8, c + e * 14.2, 17.2, 19.8, 1.2, 2.0)
        pinnacle(k, white, tip, 37.8, c + e * 6.4, 24.3, 26.2, 1.0, 1.8)
        # A great gothic window in a white frame to each side.
        k.box(white, (4.2, 8.6, 0.24), (e * 10.8, 6.0, 0.06), F)
        k.box(pale, (3.4, 7.8, 0.1), (e * 10.8, 6.3, 0.14), F)
        for q in (-1, 1):
            lancet(k, dark, F, e * 10.8 + q * 0.62, 6.5, 12.4, 0.46, 0.24)
            k.pipe(white, [F(e * 10.8 + q * 1.3, 6.4, 0.24), F(e * 10.8 + q * 1.3, 11.6, 0.24), F(e * 10.8, 13.9, 0.24)], 0.13, 5)
        k.poly(dark, *disc(F, 0.4, 0.25, e * 10.8, 13.0, 10))
        arched(k, dark, F, e * 10.8, 17.4, 18.9, 0.3, 0.08, 6)
        arched(k, dark, F, e * 2.8, 24.4, 25.8, 0.32, 0.08, 6)
        # Little galleries beside the porch, two storeys and a blind one over them.
        for y0, y1 in ((13.2, 15.2), (15.7, 17.7)):
            for q in (-0.62, 0, 0.62):
                arched(k, dark, F, e * 5.0 + q, y0, y1, 0.25, 0.1, 6)
                k.column(white, F, e * 5.0 + q + 0.31, 0.16, y0, y1 - 0.4, 0.07, 6)
            k.box(white, (2.2, 0.16, 0.3), (e * 5.0, y0 - 0.16, 0.05), F)
        for i in range(6):
            arched(k, rose, F, e * (2.5 + i * 0.62), 18.6, 20.0, 0.22, 0.07, 6)
    k.poly(dark, *disc(F, 1.5, 0.6, 0, 19.9, 24))
    k.grid(white, [[F(r * math.cos(t), 19.9 + r * math.sin(t), d) for t in (TAU * i / 24 for i in range(24))] for r, d in ((2.0, 0.02), (1.95, 0.72), (1.55, 0.72), (1.5, 0.58))], True, 25)
    k.box(white, (1.3, 1.7, 0.2), (0, 25.1, 0.1), F)
    pinnacle(k, white, tip, 38.0, c, 27.8, 30.4, 1.1, 2.0)
    # The porch in two storeys: a round arch below on winged beasts and twisted columns, a loggia over it under a gable.
    P = facing(42.6, c, 1, 0)
    k.arch(white, P, -4.0, 4.0, 0.4, 11.0, 0, 3.15, 6.6, 0.4, 3.9, 14, (0.4, 0.16), None)
    k.arch(white, P, -4.0, 4.0, 11.4, 16.0, 0, 3.3, 12.6, 11.4, 3.9, 14, (0.35, 0.14), None)
    k.box(rose, (8.6, 0.42, 4.4), (0, 11.0, -2.0), P)
    k.poly(white, P(-4.0, 16.0), P(4.0, 16.0), P(0, 18.7))
    pitched(k, white, 38.4, 43.0, c - 4.4, c + 4.4, 16.0, 19.0, "x")
    for e in (-1, 1):
        rake(k, white, P, (e * 4.3, 15.7), (0, 18.6), 0.6, 0.24, 0.5, 0.2)
        k.column(rose, P, e * 3.7, 0.45, 1.8, 7.0, 0.27, 10)
        k.ball(white, 0.62, P(e * 3.7, 1.15, 0.55), (1.5, 1.0, 0.9), 8, 6)
        k.ball(white, 0.42, P(e * 3.7, 1.75, 1.25), segs=8, rings=6)
        k.box(rose, (0.9, 0.5, 1.9), (e * 3.7, 0.3, 0.55), P)
    for i, m in enumerate((white, rose, white)):
        arched(k, m, F, 0, 0.4, 9.0 - i * 0.5, 2.9 - i * 0.4, 0.05 + i * 0.05, 14)
    arched(k, plaster, F, 0, 5.4, 8.0, 1.7, 0.2, 12)
    k.poly(wood, F(-1.6, 0.5, 0.25), F(1.6, 0.5, 0.25), F(1.6, 5.2, 0.25), F(-1.6, 5.2, 0.25))
    k.box(dark, (0.08, 4.7, 0.05), (0, 0.5, 0.26), F)
    k.box(white, (3.6, 0.4, 0.4), (0, 5.2, 0.2), F)
    k.poly(plaster, F(-3.3, 11.4, 0.05), F(3.3, 11.4, 0.05), F(3.3, 15.8, 0.05), F(-3.3, 15.8, 0.05))
    k.box(wood, (2.0, 2.0, 0.2), (0, 13.6, 0.1), F)
    for s in (-0.8, 0, 0.8):
        arched(k, dark, F, s, 11.6, 13.2, 0.3, 0.1, 6)
    rail(k, white, P, -3.3, 3.3, 11.4, 0.9, -0.2, 0.5)
    for i in range(3):
        k.box(pale, (12 - i, 0.2 * (3 - i), 0.7), (0, -0.2, 3.4 - i * 0.55 if i else 3.4), P)
    k.box(pale, (31, 0.6, 5.4), (0, -0.2, 2.6), F)
    # ---- the round end behind, in tufa: thin pilasters, a frieze, a tiled half cone.
    n = 14
    for i in range(n):
        t = math.pi / 2 + math.pi * (i + 0.5) / n
        G = around(t, 7.8 * math.cos(math.pi / n / 2), 0, -34.6, 1.0)
        w = 7.8 * math.sin(math.pi / n / 2)
        wall(k, tufa, G, -w, w, 0, 16.6, 0, 4)
        upright(k, tufa, G, -w, 0, 15.4, 0.36, 0, 0.26)
        if i in (3, 7, 10):
            arched(k, dark, G, 0, 5, 11, 0.42, 0.08, 8)
        rake(k, white, G, (-w, 15.9), (w, 15.9), 0.5, 0.2, 0.5, 0.24)
        k.poly(tile, G(-w * 1.06, 16.8, 0.5), G(w * 1.06, 16.8, 0.5), (-34.6, 20.6, 1.0))
    for e in (-1, 1):
        wall(k, tufa, facing(-31.3, 1.0 + e * 7.8, 0, e), -3.4, 3.4, 0, 16.6, 0, 4)
    pitched(k, tile, -34.6, -27.8, 1.0 - 8.3, 1.0 + 8.3, 16.8, 20.6, "x")
    # ---- the chapel before the tower: striped, a five-sided end, a plastered drum with a flat cone of lead.
    ring = [(-2.2, -12.8), (-2.2, -20.4), (-4.4, -24.4), (-9.6, -24.6), (-12.4, -20.6), (-12.4, -12.8)]
    for a, b in zip(ring, ring[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
        courses(k, striped, G, -L / 2, L / 2, 0, 10.4, 0.6)
        rake(k, tufa, G, (-L / 2, 8.0), (L / 2, 8.0), 0.6)
        for e in (-1, 1):
            upright(k, brick, G, e * L / 2, 0, 10.4, 0.6, 0, 0.3)
        k.poly(tile, G(-L / 2 - 0.2, 10.5, 0.5), G(L / 2 + 0.2, 10.5, 0.5), (-7.3, 12.8, -17.6))
    G = facing(-2.2, -16.6, 1, 0)
    courses(k, striped, G, -3.8, 3.8, 10.4, 13.4, 0.6)
    arched(k, brick, G, 0, 8.6, 12.4, 2.5, 0.1, 12)
    arched(k, dark, G, 0, 8.8, 12.1, 2.1, 0.16, 12)
    k.box(brick, (9.8, 3.4, 7.2), (-7.2, 10, -16.4))
    k.turned(plaster, [(4.6, 13), (4.6, 18.4), (4.95, 18.7)], 24, (-7.3, 0, -17.4), angle=30)
    k.turned(mat("vd_lead", 0x4E4F50, 0.7), [(5.0, 18.7), (5.0, 18.9), (0.1, 20.4)], 24, (-7.3, 0, -17.4), angle=20)
    for i in range(6):
        G = around(TAU * i / 6 + 0.3, 4.6, 0, -7.3, -17.4)
        arched(k, white, G, 0, 14.0, 17.4, 0.85, 0.02, 10)
        arched(k, dark, G, 0, 14.2, 17.1, 0.6, 0.09, 10)
    # ---- the tower, begun by Sanmicheli: two plinths, a shaft with paired piers, a deep cornice, the eight-sided top.
    tx, tz = -18.3, -19.4
    for r, y0, y1 in ((6.0, 0, 15.6), (5.65, 15.6, 20.4), (5.3, 20.4, 49.6), (5.0, 52.6, 55.4)):
        for i in range(4):
            G = around(TAU * i / 4, r, 0, tx, tz)
            wall(k, white, G, -r, r, y0, y1, 0, 4)
            if y1 < 21:
                k.cornice(white, G, -r, r, [(0, y1 - 1.4), (0.18, y1 - 1.3), (0.18, y1 - 0.7), (0.6, y1 - 0.3), (0.6, y1), (0, y1 + 0.15)])
            elif y1 < 50:
                for s in (-r + 0.75, -r + 2.3, r - 2.3, r - 0.75):
                    upright(k, white, G, s, 21.0, 46.8, 1.1, 0, 0.26)
                    k.box(white, (1.35, 0.45, 0.42), (s, 46.4, 0.1), G)
                k.box(white, (2 * r, 0.7, 0.5), (0, 20.5, 0.05), G)
                # Its window: a balcony, two half columns, a bowed hood.
                arched(k, dark, G, 0, 24.4, 30.0, 0.85, 0.08, 12)
                hoop(k, white, G, 0, 29.15, 0.85, 0.35, 0.02, 0.3, 12)
                for e in (-1, 1):
                    k.column(white, G, e * 1.55, 0.2, 24.4, 31.2, 0.24, 8)
                k.box(white, (4.2, 0.7, 0.7), (0, 31.2, 0.15), G)
                k.grid(white, [[G(2.3 * math.cos(t), 31.9 + 1.25 * math.sin(t), d) for t in (math.pi * j / 10 for j in range(11))] for d in (0.02, 0.6)], angle=30)
                k.poly(white, *[G(2.3 * math.cos(t), 31.9 + 1.25 * math.sin(t), 0.45) for t in (math.pi * j / 10 for j in range(11))])
                k.box(white, (3.4, 0.3, 1.1), (0, 23.0, 0.45), G)
                rail(k, white, G, -1.6, 1.6, 23.3, 1.1, 0.8, 0.4)
                k.box(white, (1.5, 3.6, 0.2), (0, 38.0, 0.06), G)
                k.box(dark, (0.6, 2.3, 0.06), (0, 38.5, 0.18), G)
                k.box(white, (2.2, 0.35, 0.45), (0, 41.6, 0.1), G)
                # The cornice on its brackets.
                k.cornice(white, G, -r, r, [(0, 46.8), (0.35, 47.0), (0.35, 48.6), (0.6, 48.8), (0.6, 49.6), (1.5, 50.4), (1.5, 51.2), (1.2, 51.4), (-0.4, 52.6)])
                for s in spread(-r - 0.4, r + 0.4, 1.5):
                    k.box(white, (0.55, 0.8, 0.95), (s, 49.5, 0.9), G)
            else:
                k.cornice(white, G, -r, r, [(0, 54.6), (0.4, 54.9), (0.4, 55.4), (0, 55.5)])
                rail(k, white, G, -r, r, 55.4, 1.2, 0.1, 0.55)
        if y1 > 50:
            for a in (-1, 1):
                for b in (-1, 1):
                    k.turned(white, [(0.55, 55.4), (0.55, 57.0), (0.4, 57.1), (0.06, 60.4)], 4, (tx + a * 4.6, 0, tz + b * 4.6), turn=math.pi / 4, angle=20)
    k.poly(white, *[(tx + a * 5, 55.45, tz + b * 5) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(white, [(4.3, 55.4), (4.3, 59.4), (4.5, 59.6), (4.5, 60.0), (3.9, 60.0)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, 3.9 * math.cos(math.pi / 8), 0, tx, tz)
        w = 3.9 * math.sin(math.pi / 8)
        k.arch(white, G, -w, w, 60, 66.6, 0, w * 0.6, 63.6, 60, 0.7, 10, (0.2, 0.12), dark)
        for e in (-1, 1):
            k.column(white, G, e * w * 0.9, 0.24, 60, 66.4, 0.26, 8)
        rail(k, white, G, -w * 0.6, w * 0.6, 60, 1.0, -0.1, 0.3)
        k.cornice(white, G, -w, w, [(0, 66.4), (0.35, 66.6), (0.35, 67.4), (1.0, 67.9), (1.0, 68.4), (0.2, 68.8)])
        k.box(white, (1.0, 0.9, 0.3), (0, 68.6, 0.0), G)
    k.turned(white, [(3.9, 68.7), (3.6, 69.4), (0.1, 70.4)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    k.pipe(dark, [(tx, 70.2, tz), (tx, 73.0, tz)], 0.07, 4)
    return k.node("verona-duomo", 6.0, 0.5, 12)


BUILD = {"sant-anastasia": sant_anastasia, "verona-duomo": verona_duomo}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

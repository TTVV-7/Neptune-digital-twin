"""New Orleans's best-known buildings for City Drive, one file each, made and placed as Washington's are (washington.py).

    ~/bl/bin/python scripts/blender/new-orleans.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import lib  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import Kit  # noqa: E402
from america import *  # noqa: E402,F403
from london import gable  # noqa: E402


def cap(k, m, pts, y):
    k.poly(m, *[(x, y, z) for x, z in pts])


def clock(k, F, y, r, name, d=0.08):
    dial, hand = mat(name + "_dial", 0xF2EEDC, 0.5), mat(name + "_hand", 0x22262A, 0.6)
    k.poly(dial, *[F(math.cos(TAU * i / 24) * r, y + math.sin(TAU * i / 24) * r, d) for i in range(24)])
    for a, l in ((0.7, 0.8), (2.5, 0.55)):
        k.pipe(hand, [F(0, y, d + 0.06), F(math.cos(a) * l * r, y + math.sin(a) * l * r, d + 0.06)], r * 0.05, 4)


def lace(k, m, F, s0, s1, y, high=1.05, step=0.55, d=0.0):
    """A railing of cast iron: rails, uprights, a loop between each two."""
    for h in (0.06, high):
        k.pipe(m, [F(s0, y + h, d), F(s1, y + h, d)], 0.045, 4)
    n = max(1, round((s1 - s0) / step))
    w = (s1 - s0) / n
    for i in range(n + 1):
        k.pipe(m, [F(s0 + w * i, y, d), F(s0 + w * i, y + high, d)], 0.025, 3, caps=False)
    for i in range(n):
        s = s0 + w * (i + 0.5)
        k.pipe(m, [F(s - w * 0.4, y + high * 0.5, d), F(s, y + high * 0.92, d), F(s + w * 0.4, y + high * 0.5, d), F(s, y + high * 0.1, d), F(s - w * 0.4, y + high * 0.5, d)], 0.024, 3, caps=False)


def st_louis_cathedral():
    # Pale stucco on Jackson Square, rebuilt in 1850: three slate spires, the middle one 41 m high over the clock, two orders of paired columns.
    k = Kit()
    M = stone, trim, pane, roof = paint("slc", 0xE3DCC9, 0xF1ECDD, 0x3A4248, 0x4A4F56)
    iron = mat("slc_iron", 0x2A2C2E, 0.6, 0.3)
    for e in (-1, 1):
        F = facing(-4, e * 14, 0, e)
        arched(k, M, F, -25, 25, 0, 11, 8, 7.4, 1.0, 2.6, 0.5, (0.3, 0.15))
        k.cornice(trim, F, -25, 25, [(0, 10.4), (0.6, 11), (0.6, 11.7), (0, 11.7)], False)
        lean = [(-29, 11.7, e * 14.2), (21, 11.7, e * 14.2), (21, 14, e * 7.5), (-29, 14, e * 7.5)]
        k.poly(roof, *(lean if e > 0 else lean[::-1]))
        G = facing(-4, e * 7.5, 0, e)
        arched(k, M, G, -25, 25, 14, 17.4, 8, 15.8, 0.8, 14.6, 0.3, (0.2, 0.1))
    pitched(k, roof, -29.4, 22, -8, 8, 17.2, 22.6, "x", 0, stone)
    k.poly(stone, (-29, 0, -14), (-29, 0, 14), (-29, 11.7, 14), (-29, 11.7, -14))
    k.poly(stone, (-29, 11, -7.5), (-29, 11, 7.5), (-29, 17.4, 7.5), (-29, 17.4, -7.5))
    # The front: a flat screen in three parts, the middle standing out.
    F = facing(24, 0, 1, 0)
    k.poly(stone, F(-14, 0), F(14, 0), F(14, 15.4), F(-14, 15.4))
    for y0, y1 in ((0.6, 7.6), (8.6, 14.6)):
        for s in (-13, -10.6, 10.6, 13):
            k.column(trim, F, s, 0.55, y0, y1, 0.5, 10)
        for e in (-1, 1):
            k.box(pane, (1.7, 3.6, 0.12), (e * 7.9, y0 + 1.4, 0.05), F)
            k.arch(trim, lambda s, y, d=0.0: F(s, y, d + 0.1), e * 7.9 - 1.4, e * 7.9 + 1.4, y0 + 0.6, y0 + 6.2, e * 7.9, 0.9, y0 + 4.6, y0 + 1.2, 0.1, 8, (0.24, 0.15), pane)
        k.cornice(trim, F, -14.4, 14.4, [(0, y1), (0.9, y1 + 0.3), (1.2, y1 + 0.8), (1.2, y1 + 1.1), (0, y1 + 1.1)])
    P = facing(26.4, 0, 1, 0)
    k.box(stone, (11.4, 22, 5), (0, 0, -2.5), P)
    for y0, y1 in ((0.6, 7.6), (8.6, 14.6)):
        for s in (-5, -3.3, 3.3, 5):
            k.column(trim, P, s, 0.55, y0, y1, 0.5, 10)
        k.cornice(trim, P, -6, 6, [(0, y1), (0.9, y1 + 0.3), (1.3, y1 + 0.8), (1.3, y1 + 1.1), (0, y1 + 1.1)])
    k.arch(trim, lambda s, y, d=0.0: P(s, y, d + 0.1), -2.6, 2.6, 0.4, 7.4, 0, 1.6, 4.4, 0.6, 0.1, 12, (0.4, 0.2), mat("slc_door", 0x4A3424, 0.8))
    k.arch(trim, lambda s, y, d=0.0: P(s, y, d + 0.1), -2.2, 2.2, 8.8, 14.4, 0, 1.2, 12, 9.8, 0.1, 12, (0.35, 0.2), pane)
    lace(k, iron, lambda s, y, d=0.0: P(s, y, d + 1.4), -5.6, 5.6, 8.7, 1.0, 0.5)
    clock(k, P, 18.7, 1.5, "slc")
    k.pipe(trim, [P(math.cos(TAU * i / 24) * 1.7, 18.7 + math.sin(TAU * i / 24) * 1.7, 0.06) for i in range(25)], 0.16, 4)
    k.cornice(trim, P, -6, 6, [(0, 21.2), (0.7, 21.8), (0.7, 22.4), (0, 22.4)])
    x = 23.9
    k.turned(stone, [(4.4, 22), (4.4, 27.4), (4.9, 27.8), (4.9, 28.3), (4.2, 28.4)], 6, (x, 0, 0), angle=20)
    slits(k, pane, x, 0, 3.86, 6, 23.2, 26.6, 1.2, TAU / 12)
    k.turned(roof, [(4.7, 28.3), (3.2, 31.5), (0.12, 41.5)], 6, (x, 0, 0), angle=20)
    k.pipe(iron, [(x, 41, 0), (x, 44.5, 0)], 0.09, 4)
    k.box(iron, (0.12, 0.16, 1.4), (x, 43.2, 0))
    for e in (-1, 1):
        z = e * 11.4
        k.turned(stone, [(2.7, 15), (2.7, 19.4), (3.1, 19.7), (3.1, 20.2), (2.6, 20.3)], 6, (21.6, 0, z), angle=20)
        slits(k, pane, 21.6, z, 2.36, 6, 16.2, 18.8, 0.8, TAU / 12)
        k.turned(roof, [(3.0, 20.2), (2.0, 22.4), (0.1, 29.4)], 6, (21.6, 0, z), angle=20)
        k.pipe(iron, [(21.6, 29, z), (21.6, 31.4, z)], 0.07, 4)
        k.box(iron, (0.1, 0.12, 0.9), (21.6, 30.6, z))
    return k.node("st-louis-cathedral", 4.0, 0.52, 14)


def cabildo():
    # The Cabildo and, its twin across the cathedral, the Presbytere: a deep arcade on each of two floors, a pediment, a steep French roof with dormers and a cupola.
    k = Kit()
    M = stone, trim, pane, roof = paint("cab", 0xD9CDB4, 0xEDE6D4, 0x333B41, 0x555A60)
    iron = mat("cab_iron", 0x2A2C2E, 0.6, 0.3)
    X, Z = 13, 17
    F = facing(X, 0, 1, 0)
    for y0, y1, spring in ((0, 6.4, 4.2), (6.4, 12.6, 9.9)):
        arched(k, M, F, -Z, Z, y0, y1, 9, spring, 1.25, y0 + (0.0 if y0 == 0 else 0.3), 3.2, (0.24, 0.14))
        k.cornice(trim, F, -Z, Z, [(0, y1 - 0.5), (0.6, y1 - 0.1), (0.6, y1 + 0.35), (0, y1 + 0.35)], False)
        for i in range(10):
            s = -Z + 2 * Z * i / 9
            k.box(trim, (0.55, y1 - y0 - 0.6, 0.5), (min(max(s, -Z + 0.28), Z - 0.28), y0, 0), F)
    for i in range(9):
        s = -Z + 2 * Z * (i + 0.5) / 9
        lace(k, iron, lambda a, y, d=0.0: F(a, y, d - 0.2), s - 1.2, s + 1.2, 6.8, 1.0, 0.48)
    for p, q in (((-X, -Z), (X, -Z)), ((X, Z), (-X, Z)), ((-X, Z), (-X, -Z))):
        G, h = wall(p, q, (0, 0))
        storeys(k, M, G, -h, h, 0, [(6.4, (0.6, 0.4), 0.5), (6.2, (0.6, 0.36), 0.7)], 4, 0.4)
    gable(k, trim, F, 0, 13, 5.8, 3.0, 0.6)
    k.poly(mat("cab_ped", 0xC9BC9E, 0.9), F(-4.6, 13.4, 0.66), F(4.6, 13.4, 0.66), F(0, 15.6, 0.66))
    # The roof: a steep side, then a flat one, dormers all along.
    k.grid(roof, [[(x * a, y, z * b) for x, z in ((-X, -Z), (X, -Z), (X, Z), (-X, Z))] for a, b, y in ((1.02, 1.02, 13), (0.8, 0.85, 18.6), (0.35, 0.5, 20.8))], True, 20, True)
    for sx, sz, n in ((1, 0, 6), (-1, 0, 6), (0, 1, 3), (0, -1, 3)):
        for i in range(n):
            G = facing(sx * X * 0.94, sz * Z * 0.95, sx, sz)
            s = ((i + 0.5) / n - 0.5) * 2 * (Z if sx else X) * 0.86
            if sx == 1 and abs(s) < 4:
                continue
            k.box(trim, (1.7, 2.5, 2.4), (s, 14, -1.2), G)
            k.box(pane, (1.0, 1.7, 0.06), (s, 14.4, 0.02), G)
            gable(k, trim, G, s, 16.5, 1.0, 0.8, 0.05)
    k.turned(trim, [(2.0, 20.6), (2.0, 23.6), (2.4, 23.8), (2.4, 24.2)], 8, turn=TAU / 16, angle=20)
    slits(k, pane, 0, 0, 1.87, 8, 21.2, 23.2, 0.8)
    k.turned(roof, [(2.3, 24.2), (2.0, 25.4), (1.0, 26.4), (0.1, 27)], 12, angle=50)
    k.pipe(iron, [(0, 26.8, 0), (0, 29, 0)], 0.06, 4)
    return k.node("cabildo-new-orleans", 4.0, 0.52, 14)


def superdome():
    # 1975: a flying saucer 207 m across, its bronze-gold wall leaning out and in again under a pale ribbed dome.
    k = Kit()
    gold, line, white, con = mat("sup_gold", 0xB89F78, 0.38, 0.7), mat("sup_line", 0x8F7A5A, 0.45, 0.6), mat("sup_dome", 0xE6E4DC, 0.7), mat("sup_conc", 0xBDB7AA, 0.93)
    pane, dark = glass(0x33404A), mat("sup_dark", 0x5A5248, 0.9)
    N = 96
    # The square podium with its ramps, its corners cut.
    pts = [(-118, -92), (-92, -118), (92, -118), (118, -92), (118, 92), (92, 118), (-92, 118), (-118, 92)]
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 8], (0, 0))
        openings(k, con, dark, F, -h, h, -1, 7.4, round(2 * h / 9), 2, (0.18, 0.4), 1.6)
        k.box(con, (2 * h, 1.4, 0.6), (0, 7.4, -0.3), F)
    cap(k, con, pts, 7.6)
    drum(k, pane, 0, 0, [(84, 7.6), (84, 16)], N, 40)
    drum(k, gold, 0, 0, [(84, 15.4), (96, 20), (102.6, 27), (103.6, 34), (102, 44), (98.6, 52), (96.4, 54), (96.4, 55.4), (94, 55.4)], N, 25)
    for i in range(N):
        a = TAU * (i + 0.5) / N
        c, s = math.cos(a), math.sin(a)
        k.pipe(line, [(c * r, y, s * r) for r, y in ((96.2, 19.8), (102.9, 27), (103.9, 34), (102.3, 44), (98.9, 52))], 0.28, 4, caps=False)
    rows = [(96 * math.cos(t * math.pi / 2 * 0.98), 55 + 28 * math.sin(t * math.pi / 2) ** 1.0) for t in [i / 10 for i in range(11)]]
    drum(k, white, 0, 0, rows, 64, 50)
    for i in range(32):
        a = TAU * i / 32
        k.pipe(mat("sup_rib", 0xCFCBC0, 0.7), [(math.cos(a) * r, y + 0.1, math.sin(a) * r) for r, y in rows[::2]], 0.4, 4, caps=False)
    for i in range(1, 5):
        r, y = rows[i * 2]
        k.pipe(mat("sup_rib", 0xCFCBC0, 0.7), [(math.cos(TAU * j / 64) * r, y + 0.1, math.sin(TAU * j / 64) * r) for j in range(65)], 0.3, 4)
    drum(k, white, 0, 0, [(9, 82.4), (9, 84.4), (0.1, 85.2)], 24, 25)
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        # The towers of ramps at the corners.
        k.turned(con, [(9, -1), (9, 22), (9.6, 22.4), (9.6, 23.4), (0.1, 23.4)], 20, (sx * 92, 0, sz * 92), angle=30)
        for y in (3, 8, 13, 18):
            k.turned(dark, [(9.04, y), (9.06, y + 0.1), (9.06, y + 1.6), (9.04, y + 1.7)], 20, (sx * 92, 0, sz * 92), angle=60)
    return k.node("superdome", 8.0, 0.55, 10, broad=True)


def jackson_statue():
    # Clark Mills's of 1856: the general on a horse up on its hind legs, hat lifted, on a tall marble block among flower beds.
    k = Kit()
    bronze, marble, hedge = mat("jac_bronze", 0x4C5A50, 0.45, 0.5), mat("jac_marble", 0xD9D5CA, 0.8), mat("jac_hedge", 0x3F6B34, 0.95)
    flower, pave = mat("jac_flower", 0xC8405A, 0.9), mat("jac_pave", 0xB9B2A4, 0.95)
    k.turned(pave, [(11, 0), (11, 0.12), (7.2, 0.12)], 40, angle=20)
    k.turned(hedge, [(7.2, 0), (7.2, 0.9), (6.4, 0.9), (6.4, 0)], 40, angle=20)
    k.turned(flower, [(6.4, 0.1), (5.6, 0.7), (4.6, 0.5), (4.4, 0.1)], 40, angle=60)
    k.box(marble, (5.6, 0.7, 4.0), (0, 0, 0))
    k.box(marble, (4.8, 0.6, 3.2), (0, 0.7, 0))
    k.box(marble, (3.9, 3.2, 2.2), (0, 1.3, 0))
    k.box(marble, (4.5, 0.4, 2.8), (0, 4.5, 0))
    k.box(bronze, (3.4, 0.2, 1.7), (0, 4.9, 0))
    # The horse, rearing towards +x: from the haunch up through the barrel to the neck and head.
    k.pipe(bronze, [(-1.0, 6.6, 0), (-0.55, 7.0, 0), (0.15, 7.6, 0), (0.75, 8.25, 0)], [0.5, 0.58, 0.55, 0.42], 10)
    k.ball(bronze, 0.62, (-0.85, 6.7, 0), (1, 1.05, 0.95), 10, 8)
    k.pipe(bronze, [(0.7, 8.1, 0), (1.0, 8.9, 0), (1.05, 9.45, 0)], [0.46, 0.32, 0.24], 8)
    k.pipe(bronze, [(0.95, 9.5, 0), (1.35, 9.35, 0), (1.75, 9.0, 0)], [0.25, 0.22, 0.13], 7)
    for e in (-1, 1):
        k.pipe(bronze, [(0.98, 9.6, e * 0.12), (0.95, 9.9, e * 0.14)], [0.07, 0.02], 4)
        k.pipe(bronze, [(-0.8, 6.6, e * 0.32), (-0.45, 6.0, e * 0.36), (-1.0, 5.55, e * 0.34), (-0.8, 5.1, e * 0.34)], [0.36, 0.22, 0.13, 0.15], 7)
        k.pipe(bronze, [(0.65, 8.0, e * 0.3), (1.35, 7.95 + e * 0.1, e * 0.34), (1.55, 7.4 + e * 0.15, e * 0.34), (1.35, 7.1 + e * 0.15, e * 0.34)], [0.22, 0.15, 0.1, 0.11], 6)
    k.pipe(bronze, [(-1.35, 6.9, 0), (-1.8, 6.5, 0), (-1.85, 5.6, 0), (-1.6, 5.1, 0)], [0.12, 0.2, 0.18, 0.05], 6)
    k.pipe(bronze, [(0.72, 8.75, 0), (0.68, 9.3, 0), (0.85, 9.75, 0)], [0.12, 0.14, 0.04], 5)
    # The general.
    k.pipe(bronze, [(0.0, 7.9, 0), (-0.12, 8.5, 0), (-0.12, 9.1, 0)], [0.28, 0.26, 0.3], 8)
    k.ball(bronze, 0.19, (-0.08, 9.5, 0), (1, 1.2, 1), 8, 6)
    for e in (-1, 1):
        k.pipe(bronze, [(0.0, 8.0, e * 0.25), (0.4, 7.7, e * 0.6), (0.2, 7.0, e * 0.66), (0.42, 6.9, e * 0.66)], [0.19, 0.16, 0.11, 0.09], 6)
    k.pipe(bronze, [(-0.12, 9.05, 0.3), (0.05, 8.9, 0.68), (0.35, 9.35, 0.85)], [0.12, 0.09, 0.07], 6)
    k.turned(bronze, [(0.04, 9.35), (0.32, 9.4), (0.3, 9.46), (0.1, 9.72), (0.02, 9.72)], 8, (0.42, 0, 0.9), angle=60)
    k.pipe(bronze, [(-0.12, 9.05, -0.3), (0.05, 8.55, -0.5), (0.45, 8.6, -0.2)], [0.12, 0.09, 0.07], 6)
    k.pipe(bronze, [(-0.1, 8.3, -0.36), (-0.75, 7.3, -0.5)], 0.035, 4)
    return k.node("jackson-statue", 2.5, 0.55, 14)


def poydras_tower():
    # 1972, the tallest in Louisiana: 212 m of white travertine ribs and dark glass, fifty-one floors all alike.
    k = Kit()
    white, pane, roof = mat("poy_stone", 0xE4E0D6, 0.8), glass(0x2A3036), mat("poy_roof", 0xA8A59C, 0.9)
    pts = oblong(-29.6, 29.6, -21, 21)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (0, 0))
        n = 9 if h > 25 else 6
        k.poly(pane, F(-h, 0, -4), F(h, 0, -4), F(h, 12, -4), F(-h, 12, -4))
        for j in range(n + 1):
            k.box(white, (1.5, 210, 1.3), (max(-h + 0.75, min(h - 0.75, -h + 2 * h * j / n)), 0, -0.4), F)
        openings(k, white, pane, F, -h, h, 12, 203, n, 50, (0.2, 0.36), 0.7)
        k.poly(white, F(-h, 203), F(h, 203), F(h, 212), F(-h, 212))
    k.poly(white, *[(x, 12, z) for x, z in pts[::-1]])
    cap(k, roof, pts, 211)
    return k.node("poydras-tower", 6.0, 0.55, 8, broad=True)


def steamboat():
    # A sternwheeler as they still run from the foot of Toulouse Street: three white decks, two black funnels with crowns, the pilot house, a red wheel.
    k = Kit()
    white, red, black, deck = mat("stb_white", 0xF1EFE8, 0.65), mat("stb_red", 0xB6322A, 0.7), mat("stb_black", 0x23262A, 0.6, 0.2), mat("stb_deck", 0x9C8A70, 0.95)
    pane, gold = glass(0x33424E), mat("stb_gold", 0xD8A93C, 0.35, 0.7)
    hull = [(-27, -6), (-29, 0), (-27, 6), (24, 6.4), (31, 4), (35, 0), (31, -4), (24, -6.4)]
    k.grid(white, [[(x * a, y, z * a) for x, z in hull] for a, y in ((0.94, -1.5), (1, 1.6))], True, 25)
    k.band(red, hull, [(0.02, 0.0), (0.06, 0.05), (0.06, 0.5), (0.02, 0.55)])
    k.poly(deck, *[(x, 1.6, z) for x, z in hull[::-1]])
    k.poly(deck, *[(x, 1.6, z) for x, z in hull])
    for n_, (x0, x1, w, y) in enumerate(((-24, 24, 5.0, 1.6), (-24, 20, 4.6, 4.9), (-18, 12, 3.6, 8.2))):
        for i, p in enumerate(oblong(x0, x1, -w, w)):
            F, h = wall(p, oblong(x0, x1, -w, w)[(i + 1) % 4], ((x0 + x1) / 2, 0))
            openings(k, white, pane, F, -h, h, y, y + 3.1, round(2 * h / 2.4), 1, (0.5, 0.45), 0.15)
        a0, a1, b = x0 - 2, x1 + 4, w + 1.5
        k.box(deck, (a1 - a0, 0.22, 2 * b), ((a0 + a1) / 2, y + 3.1, 0))
        k.box(white, (a1 - a0 + 0.1, 0.3, 2 * b + 0.1), ((a0 + a1) / 2, y + 2.95, 0))
        for e in (-1, 1):
            F = facing((a0 + a1) / 2, e * b, 0, e)
            h = (a1 - a0) / 2
            m = round(2 * h / 3)
            for j in range(m + 1):
                k.pipe(white, [F(-h + 2 * h * j / m, y, -0.1), F(-h + 2 * h * j / m, y + 3.1, -0.1)], 0.08, 4)
            if n_ < 2:
                lace(k, white, F, -h, h, y + 3.3, 1.0, 0.75, -0.1)
        for e in (a0, a1):
            F = facing(e, 0, 1 if e > 0 else -1, 0)
            lace(k, white, F, -b, b, y + 3.3, 1.0, 0.75, -0.1)
    k.box(white, (5, 3, 4.6), (7, 11.5, 0))
    for ax, az, h in ((1, 0, 2.3), (-1, 0, 2.3), (0, 1, 2.5), (0, -1, 2.5)):
        k.box(pane, (2 * h - 0.7, 1.5, 0.1), (0, 12.6, 0.03), facing(7 + ax * 2.5, az * 2.3, ax, az))
    k.grid(white, [[(7 + a * 3, 14.5, b * 2.9) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(7, 15.6, 0)] * 4], True, 20)
    for e in (-1, 1):
        k.pipe(black, [(13, 8, e * 3.6), (13, 23, e * 3.6)], 0.62, 12)
        k.turned(black, [(0.62, 22.6), (0.9, 23.2), (1.3, 24.4), (1.25, 24.5), (0.6, 23.4)], 12, (13, 0, e * 3.6), angle=40)
        k.pipe(gold, [(13 + math.cos(TAU * i / 12) * 0.68, 20.8, e * 3.6 + math.sin(TAU * i / 12) * 0.68) for i in range(13)], 0.1, 4)
        k.pipe(black, [(13, 19, e * 3.6), (4, 11.5, e * 4.4)], 0.05, 3)
    k.pipe(black, [(13, 19.5, -3.6), (13, 19.5, 3.6)], 0.1, 4)
    # The wheel at the stern.
    x, y, r = -32, 3.2, 3.9
    for z in (-4.6, -1.6, 1.6, 4.6):
        k.pipe(red, [(x + math.cos(TAU * i / 18) * r * 0.92, y + math.sin(TAU * i / 18) * r * 0.92, z) for i in range(19)], 0.12, 4)
        for i in range(9):
            a = TAU * i / 18
            k.pipe(red, [(x - math.cos(a) * r, y - math.sin(a) * r, z), (x + math.cos(a) * r, y + math.sin(a) * r, z)], 0.09, 4)
    for i in range(18):
        a = TAU * i / 18
        k.pipe(red, [(x + math.cos(a) * r, y + math.sin(a) * r, -4.9), (x + math.cos(a) * r, y + math.sin(a) * r, 4.9)], 0.34, 4, squash=0.25)
    k.pipe(black, [(x, y, -5.6), (x, y, 5.6)], 0.3, 8)
    for e in (-1, 1):
        k.pipe(white, [(-27, 2, e * 5.6), (x, y, e * 5.6)], 0.35, 4)
    return k.node("paddle-steamer", 4.0, 0.6, 12, ground=False)


def war_museum():
    # The national museum of the Second World War: grey concrete boxes tipped and cut, and over them all a white canopy 45 m high on four legs.
    k = Kit()
    con, dark, pane, white = mat("wwm_conc", 0xB4B1A9, 0.93), mat("wwm_line", 0x918E86, 0.95), glass(0x3A4A58), mat("wwm_white", 0xEFF1F1, 0.5, 0.1)
    roof, pave = mat("wwm_roof", 0x9C9A93, 0.93), mat("wwm_pave", 0xB6B0A3, 0.95)

    def slabby(pts, y1, lean=0.0, cut=()):
        c = middle(pts)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % len(pts)], c)
            if i in cut:
                glazed_(F, h, y1 - 1)
                k.poly(con, F(-h, y1 - 1, 0.1), F(h, y1 - 1, 0.1), F(h, y1 + lean * (i % 2), 0.1), F(-h, y1, 0.1))
                continue
            k.poly(con, F(-h, 0), F(h, 0), F(h, y1), F(-h, y1))
            for q in range(1, max(2, round(y1 / 3))):
                k.box(dark, (2 * h, 0.12, 0.1), (0, q * 3, 0), F)
            for q in range(1, round(2 * h / 6)):
                k.box(dark, (0.12, y1, 0.1), (-h + q * 6, 0, 0), F)
        k.poly(roof, *[(x, y1, z) for x, z in pts])

    def glazed_(F, h, top):
        k.poly(pane, F(-h, 0, -0.6), F(h, 0, -0.6), F(h, top, -0.6), F(-h, top, -0.6))
        n = round(2 * h / 2.4)
        for j in range(n + 1):
            k.box(white, (0.14, top, 0.3), (-h + 2 * h * j / n, 0, -0.5), F)
        for y in range(4, int(top), 4):
            k.box(white, (2 * h, 0.14, 0.3), (0, y, -0.5), F)

    slabby([(-52, -12), (-10, -12), (-10, 12), (-16, 30), (-16, 52), (-50, 52)], 20, cut=(1,))
    slabby([(8, -52), (52, -52), (52, -4), (8, -4)], 21, cut=(3,))
    slabby([(14, 4), (46, 2), (50, 12), (20, 30)], 14, cut=(0,))
    k.poly(pave, (-10, 0.08, -50), (8, 0.08, -50), (14, 0.08, 40), (-14, 0.08, 40))
    # The canopy: a great white sheet folded to four points.
    P = [(-34, 38, -38), (36, 38, -34), (34, 38, 34), (-32, 38, 36)]
    mid_ = [(0, 45, -14), (15, 45, 0), (0, 45, 15), (-15, 45, 0)]
    for i in range(4):
        j = (i + 1) % 4
        for m, d in ((white, 0), (white, -0.7)):
            a = [P[i], mid_[i], mid_[i - 1]]
            k.poly(m, *[(x, y + d, z) for x, y, z in (a if d else a[::-1])])
        k.pipe(white, [P[i], mid_[i]], 0.5, 5)
        k.pipe(white, [P[i], mid_[i - 1]], 0.5, 5)
        k.pipe(white, [mid_[i - 1], mid_[i]], 0.4, 5)
        k.pipe(white, [mid_[i - 1], (0, 41, 0)], 0.3, 5)
        x, y, z = P[i]
        k.pipe(white, [(x * 0.62, 0, z * 0.62), P[i]], [0.9, 0.5], 6)
        k.pipe(white, [(x * 0.62, 0, z * 0.62), mid_[i]], [0.7, 0.35], 6)
    return k.node("war-museum-new-orleans", 5.0, 0.52, 12)


def armstrong_arch():
    # The way into Armstrong Park on Rampart Street: a white steel arch hung with bulbs, the name across it, a pillar either side.
    k = Kit()
    white, bulb, brick = mat("arm_white", 0xF2F2EE, 0.5), mat("arm_bulb", 0xFFE9B0, 0.4, 0, 0xFFD070, 1.6), mat("arm_brick", 0x9A5A48, 0.9)
    green = mat("arm_iron", 0x2A3A34, 0.6, 0.3)
    F = facing(0, 0, 1, 0)
    R, r = 9.6, 7.4
    for d in (-0.45, 0.45):
        for q in (R, r):
            k.pipe(white, [F(math.cos(math.pi * i / 32) * q, 3.6 + math.sin(math.pi * i / 32) * q * 0.86, d) for i in range(33)], 0.17, 5)
        for i in range(32):
            a, b = math.pi * i / 32, math.pi * (i + 1) / 32
            p = lambda t, q: F(math.cos(t) * q, 3.6 + math.sin(t) * q * 0.86, d)  # noqa: E731,B023
            k.pipe(white, [p(a, R), p(b, r)] if i % 2 else [p(a, r), p(b, R)], 0.08, 4)
    for q in (R + 0.1, r - 0.1):
        for i in range(41):
            a = math.pi * i / 40
            k.ball(bulb, 0.13, F(math.cos(a) * q, 3.6 + math.sin(a) * q * 0.86, 0.62), segs=5, rings=3)
    for e in (-1, 1):
        k.box(brick, (3.4, 3.4, 1.9), (e * 8.5, 0, 0), F)
        k.box(white, (3.8, 0.4, 2.3), (e * 8.5, 3.4, 0), F)
        k.box(brick, (12, 1.0, 0.6), (e * 16.2, 0, 0), F)
        lace(k, green, F, *sorted((e * 10.4, e * 22)), 1.0, 1.5, 0.6)
    # The letters ride on the arch, one behind another.
    text = "ARMSTRONG"
    for i, c in enumerate(text):
        a = math.pi * (0.5 + (4 - i) * 0.083)
        q = (R + r) / 2 - 0.7
        s, y = -math.cos(a) * q, 3.6 + math.sin(a) * q * 0.86
        words(k, mat("arm_word", 0xC8382C, 0.4, 0, 0xFF5238, 0.9), F, c, s, y, 1.5, 0.95, 0.12, 0.66)
    return k.node("armstrong-arch", 2.5, 0.65, 12)


def pontalba():
    # The Pontalba buildings of 1850, one down either side of Jackson Square: red brick rows with shops below and two floors of the finest iron galleries.
    k = Kit()
    M = brick, trim, pane, roof = paint("pon", 0x96503C, 0xE2DAC8, 0x2E363C, 0x6A6E72)
    iron, shutter, door = mat("pon_iron", 0x24302C, 0.6, 0.3), mat("pon_shutter", 0x2F4A40, 0.8), mat("pon_door", 0x3A4A44, 0.7)
    stoneM = (trim, trim, pane, roof)
    Z, X0, X1 = 56, 6, 23
    pts = oblong(X0, X1, -Z, Z)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = round(2 * h / 3.5)
        if i in (1,):
            openings(k, trim, pane, F, -h, h, 0, 4.4, n, 1, (0.2, 0.2), 0.5)
        else:
            storeys(k, stoneM, F, -h, h, 0, [(4.4, (0.5, 0.3), 0)], 3.5, 0.3)
        storeys(k, M, F, -h, h, 4.4, [(4.2, (0.6, 0.26), 0), (3.8, (0.6, 0.3), 0), (2.0, (0.6, 0.5), 0)], 3.5, 0.3)
        k.cornice(trim, F, -h, h, [(0, 13.9), (0.6, 14.4), (0.6, 15), (0, 15)], False)
        for y0, y1 in ((5.0, 8.0), (9.2, 11.8)):
            for j in range(n):
                s = -h + 2 * h * (j + 0.5) / n
                for e in (-1, 1):
                    k.box(shutter, (0.5, y1 - y0, 0.08), (s + e * 0.98, y0, 0.05), F)
    pitched(k, roof, X0 - 0.4, X1 + 0.4, -Z, Z, 15, 18.6, "z", 0, brick)
    # The galleries, over the sidewalk towards the square and round both ends.
    for F, h in ((facing(X1, 0, 1, 0), Z + 2.2), (facing(14.5, Z, 0, 1), 8.5), (facing(14.5, -Z, 0, -1), 8.5)):
        n = round(2 * h / 3.5)
        for y in (4.5, 8.7):
            k.box(trim, (2 * h, 0.16, 2.3), (0, y - 0.1, 1.15), F)
            lace(k, iron, F, -h, h, y + 0.05, 1.05, 0.62, 2.2)
            for j in range(n + 1):
                s = -h + 2 * h * j / n
                k.pipe(iron, [F(s, y, 2.2), F(s, y + (3.9 if y < 5 else 3.1), 2.2)], 0.05, 4)
                if y < 5:
                    k.pipe(iron, [F(s, 0, 2.2), F(s, 4.4, 2.2)], 0.09, 6)
        k.poly(roof, F(-h, 11.8, 2.35), F(h, 11.8, 2.35), F(h, 12.6, 0), F(-h, 12.6, 0))
        k.poly(trim, F(-h, 12.5, 0), F(h, 12.5, 0), F(h, 11.7, 2.35), F(-h, 11.7, 2.35))
    F = facing(X1, 0, 1, 0)
    for s in (-38, 0, 38):
        gable(k, brick, F, s, 15, 5.4, 4.0, 0.3)
        k.poly(pane, *[F(s + math.cos(TAU * q / 14) * 0.8, 16.6 + math.sin(TAU * q / 14) * 0.8, 0.36) for q in range(14)])
        for e in (-1, 1):
            k.pipe(trim, [F(s + e * 5.6, 14.9, 0.3), F(s, 19.2, 0.3)], 0.22, 4)
    for j in range(8):
        z = -Z + 2 * Z * (j + 0.5) / 8
        for x in (10.5, 18.5):
            k.box(brick, (1.0, 3.4, 2.2), (x, 16.2, z))
    # (The lower wings behind.)
    hall(k, M, oblong(-20, X0, -Z, -40), 0, [(4.2, (0.55, 0.36), 0.2), (4.2, (0.55, 0.36), 0)], 3.4, 0.5, 0.4, skip=(1,))
    hall(k, M, oblong(-20, X0, 40, Z), 0, [(4.2, (0.55, 0.36), 0.2), (4.2, (0.55, 0.36), 0)], 3.4, 0.5, 0.4, skip=(1,))
    return k.node("pontalba-building", 4.0, 0.52, 12)


def french_market():
    # The coffee stand at the head of the French Market: a long low hall of white columns with awnings striped green and white, tables under them.
    k = Kit()
    M = stone, trim, pane, roof = paint("fmk", 0xE4DCC8, 0xF4F0E4, 0x39434A, 0x7C5A48)
    green, white, dark = mat("fmk_green", 0x2F6B4A, 0.85), mat("fmk_awn", 0xF1EEE4, 0.85), mat("fmk_table", 0x6E6A60, 0.7, 0.2)
    pts = oblong(-6, 7, -46, 46)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = max(3, round(2 * h / 4))
        k.poly(stone, F(-h, 0, -2.4), F(h, 0, -2.4), F(h, 5, -2.4), F(-h, 5, -2.4))
        for j in range(n):
            s = -h + 2 * h * (j + 0.5) / n
            k.box(pane, (2.2, 3.0, 0.1), (s, 0.6, -2.36), F)
        for j in range(n + 1):
            k.column(trim, F, max(-h + 0.4, min(h - 0.4, -h + 2 * h * j / n)), -0.4, 0, 4.4, 0.34, 10)
        k.box(stone, (2 * h, 1.1, 0.8), (0, 4.4, -0.4), F)
        k.cornice(trim, F, -h, h, [(0, 5.1), (0.5, 5.4), (0.5, 5.8), (0, 5.8)], False)
        # Awnings, a stripe at a time.
        m = round(2 * h / 1.0)
        for j in range(m):
            a, b = -h + 2 * h * j / m, -h + 2 * h * (j + 1) / m
            c = green if j % 2 else white
            k.poly(c, F(a, 4.3, 0.1), F(b, 4.3, 0.1), F(b, 3.2, 3.0), F(a, 3.2, 3.0))
            k.poly(c, F(a, 3.2, 3.0), F(b, 3.2, 3.0), F(b, 4.3, 0.1), F(a, 4.3, 0.1))
            k.poly(c, F(a, 2.8, 3.02), F(b, 2.8, 3.02), F(b, 3.2, 3.0), F(a, 3.2, 3.0))
        if h > 20:
            for j in range(n):
                s = -h + 2 * h * (j + 0.5) / n
                k.turned(dark, [(0.3, 0), (0.05, 0.05), (0.05, 0.72), (0.42, 0.74), (0.42, 0.78), (0.02, 0.78)], 10, F(s, 0, 1.4), angle=40)
                for e in (-1, 1):
                    k.box(green, (0.4, 0.45, 0.4), (s + e * 0.75, 0, 1.4), F)
                    k.box(green, (0.06, 0.45, 0.4), (s + e * 0.95, 0.45, 1.4), F)
    pitched(k, roof, -6.6, 7.6, -46.6, 46.6, 5.8, 8.6, "z", 5)
    return k.node("french-market-cafe", 3.0, 0.52, 12)


def plaza_tower():
    # 1969, empty since 2002: a slab of forty-five floors in dun marble and bronze glass, wider at its top storeys, on a low block of garages.
    k = Kit()
    stone, pane, con, roof = mat("plz_stone", 0xA99C88, 0.85), mat("plz_glass", 0x4A3F34, 0.2, 0.45), mat("plz_conc", 0xB7B0A2, 0.93), mat("plz_roof", 0x8A857A, 0.93)
    dark = mat("plz_dark", 0x4A453E, 0.95)
    for i, (p, q) in enumerate(zip(oblong(-42, 38, -38, -24), oblong(-42, 38, -38, -24)[1:] + oblong(-42, 38, -38, -24)[:1])):
        F, h = wall(p, q, (-2, -31))
        openings(k, con, dark, F, -h, h, 0, 18, max(1, round(2 * h / 8)), 5, (0.16, 0.5), 1.4)
    cap(k, con, oblong(-42, 38, -38, -24), 18)
    pts = oblong(-41.5, -1, -24, 11)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = 9 if h > 18 else 7
        openings(k, con, pane, F, -h, h, 0, 9, n, 1, (0.24, 0.2), 1.2)
        openings(k, stone, pane, F, -h, h, 9, 138, n, 36, (0.34, 0.34), 0.5)
        for j in range(n + 1):
            k.box(stone, (1.1, 138, 1.4), (-h + 2 * h * j / n, 0, 0), F)
    big = oblong(-44, 1.5, -26.5, 13.5)
    k.grid(stone, [[(x, 138, z) for x, z in pts], [(x, 141, z) for x, z in big]], True, 20)
    for i, p in enumerate(big):
        F, h = wall(p, big[(i + 1) % 4], middle(big))
        openings(k, stone, pane, F, -h, h, 141, 156, 10, 3, (0.3, 0.3), 0.6)
        k.poly(stone, F(-h, 156), F(h, 156), F(h, 162), F(-h, 162))
    cap(k, roof, big, 162)
    return k.node("plaza-tower", 6.0, 0.55, 8, broad=True)


def charity_hospital():
    # 1939, twenty floors of pale stone stepping up to the middle, the best Deco block in the South; shut since the flood of 2005.
    k = Kit()
    M = stone, trim, pane, roof = paint("cha", 0xCDC5B2, 0xD8D1C0, 0x333B41, 0x9A958A)

    def slab(x0, x1, z0, z1, y0, y1):
        pts = oblong(x0, x1, z0, z1)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], middle(pts))
            n = max(2, round(2 * h / 5.0))
            m = max(1, round((y1 - y0 - 2) / 5.2))
            openings(k, stone, pane, F, -h, h, y0, y1 - 2, n, m, (0.5, 0.4), 0.45)
            for j in range(n + 1):
                k.box(stone, (0.8, y1 - y0 - 1, 0.5), (-h + 2 * h * j / n, y0, 0), F)
            k.poly(stone, F(-h, y1 - 2), F(h, y1 - 2), F(h, y1), F(-h, y1))
            k.box(trim, (2 * h + 0.4, 0.4, 0.5), (0, y1 - 0.4, 0), F)
        cap(k, roof, pts, y1)

    slab(-62, 58, -14, 12, 0, 62)
    slab(-14, 14, -20, 16, 0, 78)
    slab(-9, 9, -15, 12, 78, 88)
    slab(-54, -30, -52, -14, 0, 54)
    slab(26, 50, -52, -14, 0, 54)
    slab(-48, -16, 12, 44, 0, 50)
    slab(10, 40, 12, 40, 0, 50)
    F = facing(0, -20, 0, -1)
    k.box(stone, (22, 9, 3), (0, 0, 1.5), F)
    k.box(pane, (12, 7, 0.2), (0, 0.6, 3.05), F)
    for j in range(7):
        k.box(mat("cha_metal", 0xB9B4A4, 0.4, 0.6), (0.35, 7, 0.3), (-6 + j * 2, 0.6, 3.15), F)
    return k.node("charity-hospital", 6.0, 0.5, 10, broad=True)


def gallier_hall():
    # The city hall of 1853: white marble, ten Ionic columns in two rows, a pediment with Justice in it.
    k = Kit()
    M = stone, trim, pane, roof = paint("gal", 0xE3DFD4, 0xEFEBE1, 0x333B41, 0x8E8B83)
    hall(k, M, oblong(-30, 23, -14, 14), 0, [(3.4, (0.6, 0.5), 0.4), (6.2, (0.6, 0.3), 0), (4.6, (0.6, 0.4), 0)], 4.2, 1.0, 1.4, foot=1)
    F = facing(23, 0, 1, 0)
    k.box(stone, (26, 3.4, 6.4), (0, 0, 3.2), F)
    portico(k, M, F, 12.6, 3.4, 14.8, 6, 6.2, 4.2, 0.78, 2.2, 1, sided=12)
    steps(k, trim, F, 10.6, 0, 3.4, 6.4, 13.5, 14, cheeks=1.4)
    for e in (-1, 1):
        k.pipe(mat("gal_iron", 0x2A2C2E, 0.6, 0.3), [F(e * 11.4, 1.6, 12), F(e * 11.4, 5.2, 12)], 0.12, 6)
        k.ball(mat("gal_lamp", 0xFFF0CC, 0.4, 0, 0xFFE0A0, 1.0), 0.36, F(e * 11.4, 5.5, 12), segs=8, rings=6)
    return k.node("gallier-hall", 4.0, 0.48, 14)


def custom_house():
    # Begun in 1848 and never quite finished: a whole block of grey Quincy granite, four storeys, great fluted columns at the middle of each side.
    k = Kit()
    M = stone, trim, pane, roof = paint("cus", 0xA9A59A, 0xB7B3A8, 0x2C343A, 0x8A877E)
    pts = oblong(-46, 46, -50, 50)
    rows = [(6.4, (0.5, 0.36), 0.7), (6.0, (0.55, 0.34), 0), (5.4, (0.55, 0.36), 0), (4.4, (0.55, 0.4), 0)]
    y = hall(k, M, pts, 0, rows, 5.4, 1.6, 2.0, deep=0.8, order=(1, 3, 1.1, 0.4))
    for ax, az, out in ((1, 0, 46), (-1, 0, 46), (0, 1, 50), (0, -1, 50)):
        F = facing(ax * out, az * out, ax, az)
        k.box(stone, (24, 6.4, 2.6), (0, 0, 1.3), F)
        for s in (-9, -3, 3, 9):
            k.column(trim, F, s, 1.3, 6.4, y - 1.6, 1.15, 14)
        k.box(stone, (24, 3.4, 2.8), (0, y - 1.6, 1.4), F)
        k.cornice(trim, lambda s, h, d=0.0: F(s, h, d + 2.8), -12, 12, [(0, y + 0.6), (0.9, y + 1.2), (0.9, y + 1.8), (0, y + 1.8)])
        for s in (-6, 0, 6):
            k.box(pane, (2.4, 4.4, 0.2), (s, 0, 2.55), F)
    return k.node("custom-house-new-orleans", 5.0, 0.48, 12)


def crescent_city_connection(w=9.5, name="crescent-city-connection"):
    # The twin bridges to Algiers, of 1958 and 1988: cantilevered trusses in pale steel, 480 m between the river piers, the road through the middle (the deck is the map's own).
    k = Kit()
    steel, con = mat("ccc_steel", 0xC9C6BA, 0.6, 0.3), mat("ccc_conc", 0xB4AE9F, 0.93)
    y, span, side = 46.0, 240, 180
    # Its top line: up to a peak over each pier, dipping to the middle and to the ends; its bottom line, down to the piers and level in the middle.
    top = lambda x: y + 9 + 26 * max(0.0, 1 - abs(abs(x) - span) / (150 if abs(x) < span else 175)) ** 1.5 + (4 * math.cos(x / 110 * math.pi / 2) if abs(x) < 110 else 0)  # noqa: E731
    low = lambda x: y - 2.4 - 15 * max(0.0, 1 - abs(abs(x) - span) / 95) ** 1.3  # noqa: E731
    xs = [-(span + side) + 15 * i for i in range(2 * (span + side) // 15 + 1)]
    for e in (-1, 1):
        z = e * w
        k.pipe(steel, [(x, top(x), z) for x in xs], 0.7, 4)
        k.pipe(steel, [(x, low(x), z) for x in xs], 0.75, 4)
        k.pipe(steel, [(x, y - 1.6, z) for x in (xs[0], xs[-1])], 0.55, 4)
        for i, x in enumerate(xs):
            k.pipe(steel, [(x, low(x), z), (x, top(x), z)], 0.34, 4, caps=False)
            if i + 1 < len(xs):
                q = xs[i + 1]
                k.pipe(steel, [(x, low(x), z), (q, top(q), z)] if (i % 2) else [(x, top(x), z), (q, low(q), z)], 0.36, 4, caps=False)
    for i, x in enumerate(xs):
        k.pipe(steel, [(x, top(x), -w), (x, top(x), w)], 0.32, 4, caps=False)
        if i + 1 < len(xs):
            q = xs[i + 1]
            k.pipe(steel, [(x, top(x), -w), (q, top(q), w)], 0.2, 4, caps=False)
        if top(x) > y + 13:
            k.pipe(steel, [(x, y + 8.5, -w), (x, y + 8.5, w)], 0.3, 4, caps=False)
            k.pipe(steel, [(x, y + 8.5, -w), (x, top(x), 0), (x, y + 8.5, w)], 0.2, 4, caps=False)
    for x in (-(span + side), -span, span, span + side):
        for e in (-1, 1):
            k.pipe(con, [(x, -14, e * w), (x, low(x) - 0.6, e * w)], [3.2, 2.3], 10)
        k.box(con, (4, 3.4, 2 * w), (x, low(x) - 5.5, 0))
        if abs(x) == span:
            k.box(con, (14, 9, 2 * w + 15), (x, -7, 0))
    return k.node(name, 8.0, 0.75, 6, ground=False, broad=True)


BUILD = {
    "st-louis-cathedral": st_louis_cathedral, "cabildo-new-orleans": cabildo, "superdome": superdome, "jackson-statue": jackson_statue, "poydras-tower": poydras_tower, "paddle-steamer": steamboat,
    "war-museum-new-orleans": war_museum, "armstrong-arch": armstrong_arch, "pontalba-building": pontalba, "french-market-cafe": french_market, "plaza-tower": plaza_tower,
    "charity-hospital": charity_hospital, "gallier-hall": gallier_hall, "custom-house-new-orleans": custom_house, "crescent-city-connection": crescent_city_connection,
    "crescent-city-connection-wide": lambda: crescent_city_connection(15.6, "crescent-city-connection-wide"),
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for key in ids or BUILD:
        reset()
        lib._mats.clear()
        export(os.path.join(out, key + ".glb"), [BUILD[key]()])

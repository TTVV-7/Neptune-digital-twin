"""Castles for City Drive, as europe.py: Edinburgh Castle, its rock and all (the height map has the rock 30 m too low), and Christiansborg
  in Copenhagen with its riding ground.
  python europe_castles.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import block, bowed, off, top  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing  # noqa: E402


def placed(k, mark, x, z, turn):
    """What was built round ( 0, 0 ) since mark, turned by `turn` degrees ( x towards z ) and set down at ( x, z )."""
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    k.bent(mark, lambda a, y, b: (x + a * c - b * s, y, z + a * s + b * c))


def battled(k, m, F, half, y, high=0.9, wide=1.7, gap=1.0, thick=0.7, d=0.0):
    """Battlements along a wall's top: a parapet and its teeth."""
    k.box(m, (2 * half, 0.9, thick), (0, y, d - thick / 2), F)
    n = max(1, round(2 * half / (wide + gap)))
    for i in range(n):
        k.box(m, (2 * half / n - gap, high, thick), (mix(-half, half, (i + 0.5) / n), y + 0.9, d - thick / 2), F)


# ------------------------------------------------------------------------ Edinburgh Castle
def edinburgh_castle():
    # x east, z south; 0 is the map's ground under the middle of it, about 100 m above the sea. The esplanade is at 7, the top of the rock at 28.
    k = Kit()
    stone, dark_, pale = mat("ec_stone", 0x8D8372, 0.95), mat("ec_rough", 0x776E60, 0.97), mat("ec_dressed", 0xA79C88, 0.93)
    slate, rock, turf = mat("ec_slate", 0x575D62, 0.85), mat("ec_rock", 0x5B564C, 0.98), mat("ec_turf", 0x5F7040, 1.0)
    glass, sash, lead = mat("ec_glass", 0x2A3036, 0.35, 0.2), mat("ec_sash", 0xDAD5C8, 0.8), mat("ec_lead", 0x7C8488, 0.7, 0.3)
    court = mat("ec_court", 0x8A8478, 0.97)
    rnd = random.Random(7)
    LOW, MID, HIGH = 9.5, 18.0, 28.0

    # The outer wall, from the gatehouse round by the north: ( x, z, its foot, its top, how far out the rock goes, turf on it ).
    R = [(119, -9, 7, 13, 9, 1), (102, -19, 6, 13, 14, 1), (96, -16, 6, 13, 18, 1), (70, -25, 7, 14, 26, 1), (62, -37, 9, 17, 30, 1), (50, -38, 11.5, 18.6, 34, 0), (41, -46, 13.5, 19.4, 38, 0),
         (28, -54, 14.5, 19.6, 42, 0), (10, -53, 15, 19.6, 45, 0), (-8, -52, 14.5, 19.6, 46, 0), (-17, -61, 14, 19.4, 42, 0), (-30, -67, 13.5, 19, 40, 0), (-36, -72, 13, 18.6, 38, 0), (-59, -83, 12, 18, 36, 0), (-67, -83, 12.5, 18, 36, 0),
         (-89, -94, 11, 17, 34, 0), (-106, -79, 10, 16.6, 36, 0), (-113, -67, 11, 16.6, 40, 0), (-128, -35, 9.5, 16.6, 38, 0), (-119, -18, 11, 16.6, 40, 0), (-108, -2, 11.5, 16.6, 42, 0), (-106, 8, 11, 16.6, 40, 0), (-94, 13, 11.5, 17, 38, 0),
         (-86, 25, 11, 17, 40, 0), (-72, 42, 11.5, 17, 40, 0), (-55, 60, 11, 17.4, 38, 0), (-33, 70, 12, 17.6, 34, 0), (-17, 63, 14, 20, 36, 0), (0, 64, 15.5, 22, 36, 0), (15, 64, 16.5, 27, 36, 0), (18, 77, 16, 27, 27, 0), (37, 76, 17, 27, 27, 0),
         (62, 76, 17, 27, 27, 0), (84, 71, 15.5, 27, 28, 0), (87, 53, 13, 27, 32, 1), (95, 45, 9.5, 14, 34, 1), (112, 41, 7, 11.5, 22, 1), (121, 27, 7, 11, 8, 1), (122, 8, 7, 11, 5, 1)]
    plan = [(p[0], p[1]) for p in R]
    n = len(R)

    # The rock: down from the wall's foot, steep and broken on three sides, a grassy bank to the south-east.
    fine = []
    for i, a in enumerate(R):
        b = R[(i + 1) % n]
        steps = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 9))
        for j in range(steps):
            t = j / steps
            fine.append([mix(a[q], b[q], t) for q in range(5)] + [a[5]])
    far = []
    for i, (x, z, foot, high, out, green) in enumerate(fine):
        p, q = fine[i - 1], fine[(i + 1) % len(fine)]
        p2, q2 = fine[i - 3], fine[(i + 3) % len(fine)]
        tx, tz = (q[0] - p[0]) + (q2[0] - p2[0]), (q[1] - p[1]) + (q2[1] - p2[1])
        l = math.hypot(tx, tz) or 1
        far.append((-tz / l * -1, tx / l * -1))
    side = 1 if sum((x - 0) * f[0] + (z - 0) * f[1] for (x, z, *_), f in zip(fine, far)) > 0 else -1
    rows = []
    for t in (0.0, 0.12, 0.26, 0.42, 0.6, 0.8, 1.0):
        row = []
        for (x, z, foot, high, out, green), (nx, nz) in zip(fine, far):
            u = t ** (1.05 if green else 1.7)
            base = -4 if x > 100 else -26
            y = mix(foot + 0.8, base, t ** (0.95 if green else 0.8))
            wild = (0 if t == 0 else 1) * (0.5 if green else 2.6)
            row.append((x + nx * side * (out * u - 0.3 + rnd.uniform(-wild, wild)), y + rnd.uniform(-wild, wild) * 0.8, z + nz * side * (out * u - 0.3 + rnd.uniform(-wild, wild))))
        rows.append(row)
    m_ = len(fine)
    for i in range(len(rows) - 1):
        for j in range(m_):
            q = (j + 1) % m_
            green = fine[j][5]
            steep = rows[i][j][1] - rows[i + 1][j][1] > 1.1 * math.hypot(rows[i][j][0] - rows[i + 1][j][0], rows[i][j][2] - rows[i + 1][j][2])
            m = turf if green or (not steep and i > 3) or (i > 1 and rnd.random() < 0.16) else rock
            k.add(m, [rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]], [(0, 1, 2), (0, 2, 3)], 20)

    # The wall itself, and what's inside it: the lower yard by the gate, the middle one, the top of the rock.
    def walled(a, b, foot0, foot1, top0, top1, teeth=True):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        nx, nz = dz, -dx
        if (a[0] + b[0]) / 2 * nx + ((a[1] + b[1]) / 2 - 0) * nz < 0 and side:
            pass
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx * OUT, nz * OUT)
        h = long / 2
        P = lambda s, y, d=0.0: F(s if (F(h, 0, 0)[0] - b[0]) ** 2 + (F(h, 0, 0)[2] - b[1]) ** 2 < 1 else -s, y, d)
        k.poly(dark_, P(-h, foot0 - 3, 0.7), P(h, foot1 - 3, 0.7), P(h, top1, 0), P(-h, top0, 0))
        k.poly(dark_, P(-h, foot0, -1.1), P(h, foot1, -1.1), P(h, top1, -1.1), P(-h, top0, -1.1))
        k.poly(pale, P(-h, top0, 0), P(h, top1, 0), P(h, top1, -1.1), P(-h, top0, -1.1))
        if teeth:
            c = max(1, round(long / 3.4))
            for i in range(c):
                s0, s1 = mix(-h, h, (i + 0.18) / c), mix(-h, h, (i + 0.82) / c)
                y0, y1 = mix(top0, top1, (i + 0.18) / c), mix(top0, top1, (i + 0.82) / c)
                v = [P(s, y + e, d) for e in (0, 0.8) for s, y in ((s0, y0), (s1, y1)) for d in (0, -0.6)]
                k.add(stone, v, [(0, 2, 6, 4), (1, 3, 7, 5), (4, 6, 7, 5), (0, 1, 5, 4), (2, 3, 7, 6)], 20)

    turn = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1]))
    OUT = 1 if turn > 0 else -1
    for i, a in enumerate(R):
        b = R[(i + 1) % n]
        if a[0] > 118 and b[0] > 118:
            continue
        walled(a, b, a[2], b[2], a[3], b[3])
    lower = [(119, -9), (102, -19), (96, -16), (70, -25), (62, -37), (50, -38), (44, -24), (60, -14), (75, 3), (88, 12), (98, 28), (95, 45), (112, 41), (121, 27), (122, 8)]
    k.poly(court, *[(x, LOW, z) for x, z in lower])
    k.poly(court, *[(x, MID - 0.2, z) for x, z in plan[5:29] + [(-4, 50), (-4, 0), (8, -22), (44, -24)]])
    citadel = [(4, -22), (15, -27), (34, -30), (50, -24), (62, -15), (75, 3), (84, 8), (92, 15), (97, 25), (98, 34), (95, 43), (87, 52), (86, 70), (62, 76), (37, 76), (18, 77), (15, 62), (2, 60), (-6, 48), (-7, 30), (-5, 12), (-3, -4)]
    k.poly(court, *[(x, HIGH, z) for x, z in citadel])
    feet = [18, 17, 16, 14, 10, 9, 8.5, 8, 7.5, 7.5, 8, 11, 11, 12, 12, 11, 12, 16, 17.6, 17.6, 17.6, 17.6]
    tops = [29, 29, 29, 29, 29, 29.6, 30.4, 30.6, 30.6, 30.6, 30.4, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29]
    for i, a in enumerate(citadel):
        b = citadel[(i + 1) % len(citadel)]
        walled(a, b, feet[i], feet[(i + 1) % len(feet)], tops[i], tops[(i + 1) % len(tops)], not 11 <= i <= 14)
    # (The Half Moon Battery's string course, and its row of gun ports.)
    for a, b in zip(citadel[5:11], citadel[6:12]):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / long, -(b[0] - a[0]) / long)
        k.box(pale, (long, 0.5, 0.7), (0, 27.6, 0.2), F)
        k.poly(glass, F(-0.7, 28.6, 0.35), F(0.7, 28.6, 0.35), F(0.7, 30.0, 0.3), F(-0.7, 30.0, 0.3))

    def house(x0, x1, z0, z1, y0, eave, ridge, rows, step, along="x", m=stone, crow=True, stacks=2, w=0.62, h=1.7):
        """A plain stone house: sashes in rows, gables stepped like stairs, chimneys on them."""
        block(k, m, x0, x1, z0, z1, eave, y0)
        slated(k, slate, x0 + 0.4, x1 - 0.4, z0 - 0.4, z1 + 0.4, eave, ridge, 0.0, along) if along == "x" else slated(k, slate, x0 - 0.4, x1 + 0.4, z0 + 0.4, z1 - 0.4, eave, ridge, 0.0, along)
        for name, F, half in onto(x0, x1, z0, z1):
            for y in rows:
                for s in spread(-half + 1.2, half - 1.2, step):
                    pane(k, sash, glass, F, s, y, w, h, 0.14, 0, False, False)
        for e in (0, 1):
            if along == "x":
                F, half = facing(x1 if e else x0, (z0 + z1) / 2, 1 if e else -1, 0), (z1 - z0) / 2
            else:
                F, half = facing((x0 + x1) / 2, z1 if e else z0, 0, 1 if e else -1), (x1 - x0) / 2
            if crow:
                for i in range(6):
                    k.box(m, (2 * half * (1 - i / 6) + 0.5, (ridge - eave) / 6 + 0.45, 0.8), (0, eave + (ridge - eave) * i / 6, -0.3), F)
            else:
                k.poly(m, F(-half, eave, 0), F(half, eave, 0), F(0, ridge, 0))
            k.box(m, (2.4, 2.6, 1.0), (0, ridge - 0.4, -0.5), F)
        for i in range(1, stacks):
            t = i / stacks
            at = (mix(x0, x1, t), ridge - 1.2, (z0 + z1) / 2) if along == "x" else ((x0 + x1) / 2, ridge - 1.2, mix(z0, z1, t))
            k.box(m, (1.2, 3.0, 2.6) if along == "x" else (2.6, 3.0, 1.2), at)

    # The New Barracks over the western cliff, five storeys on that side; the Governor's House beside them.
    at = k.mark()
    house(-31.2, 31.2, -9.2, 9.2, 4, 31, 36.6, [8.6, 12.6, 16.8, 21.0, 25.2], 4.4, stacks=5, crow=False, w=0.75, h=2.2)
    for y in (12, 30.4):
        for name, F, half in onto(-31.2, 31.2, -9.2, 9.2):
            k.box(pale, (2 * half + 0.5, 0.45, 0.5), (0, y, 0.05), F)
    placed(k, at, -43.7, 35.5, math.degrees(math.atan2(47, 41)))
    at = k.mark()
    house(-17, 17, -5.6, 5.6, 16, 26.6, 31.6, [19.2, 22.8], 3.6, stacks=4)
    house(-6, 6, 4.8, 7.6, 16, 28.4, 32.0, [19.2, 22.8, 25.8], 3.0, "z", stacks=1)
    placed(k, at, -39.2, -3.2, math.degrees(math.atan2(22, 12)))
    # The Hospital's two ranges and the museum's; the Cart Sheds on Mills Mount.
    house(-95, -58, -58.6, -46.4, 14, 25.4, 30.8, [18.4, 21.8], 3.7, stacks=4)
    house(-93, -55, -36, -21, 14, 24.6, 30.2, [18.4, 21.6], 3.7, stacks=4)
    house(-66.5, -57.5, -48, -34, 14, 24.4, 28.8, [18.4, 21.6], 3.4, "z", stacks=1)
    at = k.mark()
    house(-15, 15, -5.4, 5.4, 16, 22.4, 26.6, [18.8], 3.4, stacks=1, crow=False, w=0.8, h=2.0)
    placed(k, at, -37, -47.5, -45)
    # The old prison, the regimental museum, and behind them the way up through Foog's Gate.
    house(-13, 4, 46.5, 60.5, 14, 29.6, 34.0, [20.4, 24.0, 27.0], 3.4)
    house(-3, 16.4, 30, 50, 24, 33.6, 38.2, [29.4], 3.4, "z", stacks=3)

    # St Margaret's Chapel, the oldest of it all, at the very top.
    house(20, 29.6, -14, -8.4, 27, 32.6, 35.4, [], 3, crow=False, stacks=0)
    for x in (22.4, 26.8):
        for z, a in ((-14, -1), (-8.4, 1)):
            bowed(k, glass, None, facing(x, z, 0, a), 0, 29.6, 31.4, 0.32, n=4)

    # The National War Memorial: a tall hall on the north of Crown Square, its shrine standing out at the back on the bare rock.
    house(30, 66, 16.4, 29.6, 26, 38.6, 43.6, [], 4, stacks=0)
    for name, F, half in onto(30, 66, 16.4, 29.6):
        for s in spread(-half + 2.4, half - 2.4, 5.2):
            bowed(k, glass, pale, F, s, 31.0, 36.6, 0.9, 0.24, True, 5)
            for q in (-2.2, 2.2):
                k.box(pale, (0.7, 11.4, 0.9), (s + q, 27, 0.3), F, 0.8)
    k.turned(stone, [(6.0, 20), (6.0, 44.6)], 8, (46, 0, 14.0), turn=TAU / 16, angle=20)
    k.turned(pale, [(6.0, 44.0), (6.4, 44.5), (6.4, 45.6), (5.8, 45.6), (5.8, 44.9)], 8, (46, 0, 14.0), turn=TAU / 16, angle=20)
    k.turned(slate, [(5.8, 45.0), (0.1, 49.0)], 8, (46, 0, 14.0), turn=TAU / 16, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 6.0 * math.cos(TAU / 16), 0, 46, 14.0)
        bowed(k, glass, pale, F, 0, 33.0, 41.6, 0.85, 0.24, True, 5)

    # Crown Square's other three sides: the Great Hall on its cellars, the Queen Anne Building, the Royal Palace.
    block(k, stone, 37, 62.4, 61, 74.6, 38.4, 9)
    slated(k, slate, 37.4, 62, 62, 73.6, 38.6, 44.0, 0.0)
    for name, F, half in onto(37, 62.4, 61, 74.6):
        battled(k, stone, F, half, 38.2)
        k.box(pale, (2 * half + 0.4, 0.4, 0.5), (0, 37.9, 0.05), F)
        if name in ("n", "s") or half > 8:
            for s in (-8.6, -2.9, 2.9, 8.6):
                for q in (-0.75, 0.75):
                    k.poly(glass, F(s + q - 0.62, 31.2, 0.05), F(s + q + 0.62, 31.2, 0.05), F(s + q + 0.62, 36.8, 0.05), F(s + q - 0.62, 36.8, 0.05))
                k.box(pale, (3.4, 0.35, 0.4), (s, 36.8, 0.05), F)
                k.box(pale, (3.4, 0.3, 0.4), (s, 30.9, 0.05), F)
                k.box(pale, (0.2, 5.6, 0.2), (s, 31.2, 0.05), F)
                pane(k, sash, glass, F, s, 22, 0.5, 1.3, 0.14, 0, False, False)
    for e in (37.6, 61.8):
        k.poly(stone, (e, 38.4, 62), (e, 38.4, 73.6), (e, 44.4, 67.8))
    k.turned(lead, [(0.9, 43.6), (0.9, 45.2), (1.2, 45.3), (0.05, 47.6)], 8, (49.7, 0, 67.8), angle=20)
    house(18, 36, 37, 75.6, 9, 39.0, 44.6, [14, 18.4, 22.8, 29.6, 34.0], 4.2, "z", stacks=4)

    block(k, stone, 64, 84.6, 35, 73.0, 43.0, 7)
    top(k, lead, 64.6, 84, 35.6, 72.4, 43.4)
    slated(k, slate, 67, 81.6, 38, 70, 43.2, 47.4, 3.0, "z")
    for name, F, half in onto(64, 84.6, 35, 73.0):
        battled(k, stone, F, half, 43.0, 1.1)
        for y in (29.6, 34.6, 42.5):
            k.box(pale, (2 * half + 0.4, 0.4, 0.5), (0, y, 0.05), F)
        for s in spread(-half + 2.2, half - 2.2, 4.4):
            for y, h in ((17.0, 1.5), (22.4, 2.0), (31.0, 2.6), (36.4, 3.2)):
                if y > 28 or name != "w":
                    pane(k, pale, glass, F, s, y, 0.7, h, 0.2)
    for x, z in ((84.6, 35), (84.6, 73), (64, 73), (64, 35)):
        k.turned(stone, [(0.2, 37.6), (1.7, 40.2), (1.7, 45.6)], 10, (x, 0, z), angle=30)
        k.turned(lead, [(1.95, 45.5), (1.2, 46.9), (0.1, 48.6)], 10, (x, 0, z), angle=30)
    # (Two bays that look out over the town, and the clock tower with the flag.)
    F = facing(84.6, 54, 1, 0)
    for s in (-10.5, 9.0):
        k.box(stone, (4.8, 11.4, 1.6), (s, 28.4, 0.7), F)
        k.add(stone, [F(s - 2.4, 28.4, 1.5), F(s + 2.4, 28.4, 1.5), F(s + 1.6, 26.2, 0), F(s - 1.6, 26.2, 0)], [(0, 1, 2, 3)])
        for y in (30.4, 35.4):
            for q in (-1.25, 0, 1.25):
                k.poly(glass, F(s + q - 0.5, y, 1.56), F(s + q + 0.5, y, 1.56), F(s + q + 0.5, y + 3.0, 1.56), F(s + q - 0.5, y + 3.0, 1.56))
        k.box(pale, (5.2, 0.4, 2.0), (s, 39.8, 0.8), F)
    x, z = 64.2, 48.0
    k.turned(stone, [(3.3, 26), (3.3, 52.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(pale, [(3.3, 52.0), (3.8, 52.6), (3.8, 53.8), (3.3, 53.8), (3.3, 53.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(stone, [(2.4, 53.0), (2.4, 56.0), (2.8, 56.3), (2.8, 57.0), (2.3, 57.0), (2.3, 56.6), (0, 56.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 3.3 * math.cos(TAU / 16), 0, x, z)
        for y in (30.5, 35.5, 41, 45.4):
            k.poly(glass, F(-0.35, y, 0.05), F(0.35, y, 0.05), F(0.35, y + 1.5, 0.05), F(-0.35, y + 1.5, 0.05))
        k.box(pale, (0.9, 0.9, 0.6), (0, 53.8, -0.25), F)
        if i % 2 == 0:
            clockface(k, sash, pale, glass, F, 49.8, 1.15)
    k.pipe(sash, [(x, 56, z), (x, 68, z)], 0.12, 6)
    blue, red, white = mat("flag_blue", 0x1F2F6B, 0.8), mat("flag_red", 0xB5202B, 0.8), mat("flag_white", 0xEDEBE6, 0.8)
    F = lambda s, y, d=0.0: (x + s, y, z + 0.5 * math.sin(s * 1.1) * min(1, s / 2) + d)
    for d, a in ((0.0, 1), (0.02, 1)):
        k.grid(blue, [[F(s * 0.9, y, d) for s in range(8)] for y in (64.2, 67.8)], angle=60)
    for d in (-0.05, 0.07):
        for m, w, e in ((white, 0.75, 0), (red, 0.42, 0.02 if d > 0 else -0.02)):
            k.grid(m, [[F(s * 0.9, 66 + q * w, d + e) for s in range(8)] for q in (-1, 1)], angle=60)
            k.grid(m, [[F(3.15 + q * w, y, d + e) for q in (-1, 0, 1)] for y in (64.2, 67.8)], angle=60)

    # The Portcullis Gate under the Argyle Tower, half way up; the Gatehouse on the esplanade, over its dry ditch.
    at = k.mark()
    block(k, stone, -6.6, 6.6, -5.2, 5.2, 25.6, 8)
    slated(k, slate, -5.8, 5.8, -4.4, 4.4, 26.0, 30.4, 2.0)
    for name, F, half in onto(-6.6, 6.6, -5.2, 5.2):
        battled(k, stone, F, half, 25.6, 0.9, 1.4, 0.9)
        for s in spread(-half + 2.4, half - 2.4, 3.6):
            pane(k, pale, glass, F, s, 20.8, 0.6, 2.4, 0.2, 0, False)
        if half > 6:
            bowed(k, glass, pale, F, 0, LOW, 14.6, 1.9, 0.4, False)
    placed(k, at, 47.2, -29.5, -45)
    house(66, 95, -21, -13.6, 8, 14.4, 18.0, [11.0], 3.6, stacks=3, crow=False)
    at = k.mark()
    block(k, stone, -5, 5, -16, 16, 17.0, 3)
    block(k, stone, -5.2, 6.4, -5.4, 5.4, 20.0, 3)
    top(k, lead, -4.4, 4.4, -15.4, 15.4, 17.2)
    for (x0, x1, z0, z1, y) in ((-5, 5, -16, 16, 17.0), (-5.2, 6.4, -5.4, 5.4, 20.0)):
        for name, F, half in onto(x0, x1, z0, z1):
            k.box(pale, (2 * half + 0.6, 0.5, 0.7), (0, y - 0.5, 0.1), F)
            battled(k, stone, F, half, y, 0.9, 1.3, 0.8, 0.6, 0.2)
    F = facing(6.4, 0, 1, 0)
    bowed(k, glass, pale, F, 0, 7.0, 13.2, 2.0, 0.55, False, 10)
    k.box(pale, (2.6, 2.4, 0.4), (0, 14.6, 0.15), F)
    for s in (-4.0, 4.0):
        k.box(pale, (1.5, 3.4, 0.3), (s, 8.6, 0.1), F)
        k.poly(glass, F(s - 0.45, 9.0, 0.3), F(s + 0.45, 9.0, 0.3), F(s + 0.45, 11.4, 0.3), F(s - 0.45, 11.4, 0.3))
    F = facing(5, 0, 1, 0)
    for s in (-13.4, -10.2, 10.2, 13.4):
        for y in (8.6, 13.0):
            pane(k, pale, glass, F, s, y, 0.45, 1.6, 0.2, 0, False, False)
    for z in (-15.6, 15.6):
        k.turned(stone, [(0.2, 13.4), (1.3, 15.2), (1.3, 19.2)], 8, (5, 0, z), angle=30)
        k.turned(lead, [(1.5, 19.1), (0.1, 21.4)], 8, (5, 0, z), angle=30)
    for z in (-3.6, 3.6):
        k.box(stone, (12, 1.3, 0.6), (12, 6.4, z))
    placed(k, at, 115.5, 9, 7)
    return k.node("edinburgh-castle", 6.0, 0.5, 14, ground=False)


# ------------------------------------------------------------------------ Copenhagen: Christiansborg
def christiansborg():
    # +x looks over the palace square; behind, the wings, the riding ground between its arcades, the Marble Bridge's two pavilions.
    k = Kit()
    stone, base, trim = mat("cb2_stone", 0x8E8071, 0.93), mat("cb2_base", 0x6F6A66, 0.95), mat("cb2_trim", 0xA99B88, 0.92)
    roof, copper, glass, sash = mat("cb2_roof", 0x56605F, 0.8, 0.1), mat("cb2_copper", 0x6F9C8C, 0.75, 0.15), mat("cb2_glass", 0x2D3338, 0.35, 0.2), mat("cb2_sash", 0xE2DED2, 0.8)
    pale, gold = mat("cb2_plaster", 0xC6B695, 0.92), mat("cb2_gold", 0xE2B64A, 0.3, 0.5)
    H = 25.6
    ring = [(138, -64), (138, 51.5), (17.5, 51.5), (17.5, 28), (111, 28), (111, -41), (17.5, -41), (17.5, -64)]
    for F, half in edges(ring):
        k.poly(stone, F(-half, -1.5, 0), F(half, -1.5, 0), F(half, H, 0), F(-half, H, 0))
        k.box(base, (2 * half + 0.4, 7.4, 0.4), (0, -1.5, 0.05), F)
        for y, d in ((6.0, 0.6), (18.4, 0.35), (H - 0.6, 1.0)):
            k.cornice(trim, F, -half - d * 0.5, half + d * 0.5, [(0, y - 0.5), (d, y), (d, y + 0.5), (0, y + 0.7)], False)
        for s in spread(-half + 2.0, half - 2.0, 4.3):
            bowed(k, glass, None, off(F, 0.27), s, 1.2, 4.6, 0.95, 0.3, False, 6)
            for y, h, t in ((7.8, 2.2, 0.16), (12.0, 4.4, 0.24), (20.2, 2.6, 0.16)):
                pane(k, sash, glass, F, s, y, 0.8, h, t)
            k.box(trim, (2.6, 0.35, 0.5), (s, 16.9, 0.2), F)
    rows = [[(x, y, z) for x, z in inward(ring, d)] for d, y in ((-0.7, H), (2.6, H + 7.4), (10.4, H + 11.4))]
    k.grid(roof, rows, True, 20)
    k.poly(roof, *rows[-1])
    for F, half in edges(ring):
        for s in spread(-half + 6, half - 6, 8.6):
            k.box(copper, (1.9, 2.6, 2.4), (s, H + 1.4, -1.6), F)
            k.poly(glass, F(s - 0.6, H + 1.8, -0.36), F(s + 0.6, H + 1.8, -0.36), F(s + 0.6, H + 3.6, -0.36), F(s - 0.6, H + 3.6, -0.36))
    # The end of each wing stands up in a roof of its own; so do the front's two corners. Pilasters all the way up them.
    for x0, x1, z0, z1 in ((17, 38, -64.6, -40.4), (17, 38, 27.4, 52.1), (117, 138.6, -64.6, -40.4), (117, 138.6, 27.4, 52.1)):
        xm, zm, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        block(k, stone, x0, x1, z0, z1, H + 1.4, 6)
        k.grid(roof, [[(xm + p * (a + e), y, zm + q * (b + e)) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for e, y in ((0.8, H + 1.6), (-1.0, H + 6.4), (-3.2, H + 10.4), (-7.6, H + 13.4))], True, 20)
        k.poly(copper, *[(xm + p * (a - 7.6), H + 13.4, zm + q * (b - 7.6)) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for e in (-1, 1):
            k.box(base, (1.6, 4.6, 2.4), (xm + e * 5, H + 11, zm))
        for name, F, half in onto(x0, x1, z0, z1):
            k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, H), (0.9, H + 0.6), (0.9, H + 1.2), (0, H + 1.5)])
            if (xm < 60 and F(0, 0, 1)[0] > x1) or (xm > 60 and F(0, 0, 1)[0] < x0):
                continue
            for s in (-half + 1.0, -half * 0.36, half * 0.36, half - 1.0):
                k.box(trim, (1.3, 17.6, 0.5), (s, 7.0, 0.15), F)
            for s in (-half * 0.68, 0, half * 0.68):
                for y, h in ((7.8, 2.2), (12.0, 4.4), (20.2, 2.6)):
                    pane(k, sash, glass, off(F, 0.04), s, y, 0.85, h, 0.2)
                bowed(k, glass, base, off(F, 0.02), s, 1.2, 4.6, 0.85, 0.3, False, 5)
            k.box(copper, (3.2, 3.0, 2.6), (0, H + 1.6, -1.4), F)
            k.poly(glass, F(-0.9, H + 2.2, -0.05), F(0.9, H + 2.2, -0.05), F(0.9, H + 4.0, -0.05), F(-0.9, H + 4.0, -0.05))
    for z0, z1 in ((-41, -25.4), (13.5, 28.4)):
        block(k, stone, 33, 52, z0, z1, H - 1, -1)
        for name, F, half in onto(33, 52, z0, z1):
            for s in spread(-half + 2, half - 2, 4.3):
                for y, h in ((1.4, 2.8), (7.8, 2.2), (12.0, 4.4), (20.2, 2.6)):
                    pane(k, sash, glass, F, s, y, 0.8, h, 0.16)
            k.cornice(trim, F, -half, half, [(0, H - 1.6), (0.6, H - 1.1), (0.6, H - 0.6), (0, H - 0.4)])
    # The tower, square and plain, a clock on each side; its copper crown open through and through, three crowns on the point.
    x, z, r = 112.6, -6.6, 7.4
    block(k, stone, x - r, x + r, z - r, z + r, 51, -1)
    for name, F, half in onto(x - r, x + r, z - r, z + r):
        for s in (-half + 0.8, half - 0.8):
            k.box(trim, (1.6, 26, 0.5), (s, 25, 0.15), F)
        for y, d in ((26, 0.5), (37.4, 0.6), (50.4, 1.1)):
            k.cornice(trim, F, -half - d, half + d, [(0, y - 0.8), (d, y), (d, y + 0.5), (0, y + 0.7)])
        for s in (-2.6, 0, 2.6):
            bowed(k, glass, trim, F, s, 28.4, 34.6, 0.8, 0.3, False, 6)
        bowed(k, glass, trim, F, 0, 2, 9.6, 2.4, 0.6, False, 10)
        clockface(k, sash, trim, glass, F, 43.8, 2.5)
        k.box(copper, (2 * half + 1.6, 1.3, 0.3), (0, 51, 0.7), F)
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(copper, [(1.3, 51), (1.3, 54), (1.6, 54.4), (0.6, 56), (0.1, 60)], 8, (x + a * 6.2, 0, z + b * 6.2), angle=25)
    y = 51.0
    for r0, tall in ((5.6, 9.0), (4.3, 8.0), (3.1, 7.0), (2.1, 6.0)):
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.box(copper, (1.0 * r0 / 5, tall * 0.72, 1.0 * r0 / 5), (x + math.cos(a) * r0, y, z + math.sin(a) * r0))
            F = around(TAU * i / 8, r0 * math.cos(TAU / 16), 0, x, z)
            k.pipe(copper, [F(math.cos(math.pi * j / 4) * r0 * 0.33, y + tall * 0.5 + math.sin(math.pi * j / 4) * tall * 0.2, 0) for j in range(5)], 0.16, 4)
        k.turned(glass, [(r0 * 0.55, y), (r0 * 0.5, y + tall * 0.72)], 8, (x, 0, z), angle=20)
        k.turned(copper, [(r0 * 1.0, y + tall * 0.68), (r0 * 1.22, y + tall * 0.74), (r0 * 1.2, y + tall * 0.8), (r0 * 0.94, y + tall * 0.9), (r0 * 0.8, y + tall)], 8, (x, 0, z), turn=TAU / 16, angle=25)
        y += tall
    k.turned(copper, [(1.7, y - 0.4), (1.1, y + 2.4), (0.5, y + 7), (0.2, y + 13)], 8, (x, 0, z), angle=25)
    for q in (2.6, 5.4, 8.2):
        k.turned(gold, [(1.5 - q * 0.1, y + q), (1.9 - q * 0.1, y + q + 0.9), (1.4 - q * 0.1, y + q + 0.5)], 8, (x, 0, z), angle=50)
    k.ball(gold, 0.45, (x, y + 13.2, z), segs=8, rings=5)

    # Round the riding ground: two storeys over an arcade, bent round at the far end; a taller house in the middle of each side.
    def range_(ring, open_, eave, up, m=pale, rows=((7.4, 2.6),)):
        for F, half in edges(ring):
            if half < 1.5:
                continue
            k.poly(m, F(-half, -1.5, 0), F(half, -1.5, 0), F(half, eave, 0), F(-half, eave, 0))
            k.cornice(trim, F, -half, half, [(0, eave - 0.5), (0.5, eave), (0.5, eave + 0.3), (0, eave + 0.4)], False)
            k.cornice(trim, F, -half, half, [(0, 5.9), (0.25, 6.1), (0.25, 6.4), (0, 6.5)], False)
            for s in spread(-half + 1.7, half - 1.7, 3.9):
                if open_:
                    bowed(k, glass, None, F, s, 0.1, 5.2, 1.35, 0.3, False, 8)
                else:
                    pane(k, sash, glass, F, s, 1.6, 0.8, 2.8, 0.16)
                for y, h in rows:
                    pane(k, sash, glass, F, s, y, 0.75, h, 0.16)
        k.grid(roof, [[(x, y, z) for x, z in inward(ring, d)] for d, y in ((-0.5, eave), (8.0, up))], True, 20)
        k.poly(roof, *[(x, up, z) for x, z in inward(ring, 8.0)])

    for e in (-1, 1):
        c = -5.6 if e < 0 else -5.9
        P = lambda pts, e=e: [(x, -5.6 + e * z) for x, z in pts]
        range_(P([(24, 65), (24, 85), (-26, 85), (-26, 65)]), True, 10.4, 13.6)
        range_(P([(-26, 61), (-26, 85.6), (-93, 85.6), (-93, 61)]), True, 16.6, 25.0, rows=((7.4, 2.6), (12.2, 2.4)))
        arc = [(-93, 61.4), (-93, 85.2), (-104, 84), (-118, 77.4), (-129, 66), (-135, 51), (-137, 40), (-118, 38), (-114.6, 50), (-107, 58.6), (-99.6, 61.4)]
        range_(P(arc), True, 10.4, 13.6)
        range_(P([(-117, 13.4), (-117, 38), (-126, 38), (-126, 13.4)]), True, 6.6, 7.4, rows=())
        # The pavilions at the Marble Bridge: an arch through each, trophies over it.
        x0, x1, z0, z1 = -140, -129.6, min(-5.6 + e * 14, -5.6 + e * 40), max(-5.6 + e * 14, -5.6 + e * 40)
        block(k, pale, x0, x1, z0, z1, 9.4, -6)
        top(k, copper, x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 9.8)
        for name, F, half in onto(x0, x1, z0, z1):
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, 8.6), (0.7, 9.2), (0.7, 9.8), (0, 10.0)])
            for s in (-half + 0.5, half - 0.5):
                k.box(trim, (0.9, 8.6, 0.35), (s, 0, 0.12), F)
            if half > 8:
                for s in (-8.6, -4.4, 4.4, 8.6):
                    pane(k, sash, glass, F, s, 2.0, 0.95, 4.4, 0.24)
                bowed(k, glass, trim, off(F, 0.05), 0, 0, 6.6, 1.8, 0.5, False, 10)
        at = (x0 + x1) / 2, -5.6 + e * 18.4
        k.turned(trim, [(3.4, 9.6), (3.2, 11.0), (2.2, 12.6), (1.0, 13.4), (0.8, 14.6), (0.05, 15.4)], 10, (at[0], 0, at[1]), (1, 1.1), angle=40)
        for i in range(6):
            a = TAU * i / 6
            k.pipe(trim, [(at[0] + math.cos(a) * 1.4, 11.6, at[1] + math.sin(a) * 1.4), (at[0] + math.cos(a) * 3.0, 14.8, at[1] + math.sin(a) * 3.0)], [0.4, 0.16], 5)
    # The low wings toward the arsenal.
    for x0, x1 in ((23.6, 33), (119.6, 133)):
        range_([(x0, 51), (x0, 91), (x1, 91), (x1, 51)], False, 11.6, 12.6)
    return k.node("christiansborg", 6.0, 0.5, 12)


BUILD = {"edinburgh-castle": edinburgh_castle, "christiansborg": christiansborg}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

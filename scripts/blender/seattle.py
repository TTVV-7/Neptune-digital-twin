"""Seattle's best-known buildings for City Drive, one file each, made and placed as Washington's are (washington.py).

    ~/bl/bin/python scripts/blender/seattle.py OUT_DIR [id ...]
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


def columbia_center():
    # 285 m of near-black glass, three concave slabs of three heights leaning on one another.
    k = Kit()
    sky, bars, roof = mat("col_glass", 0x1E252D, 0.12, 0.5), mat("col_bar", 0x3A424A, 0.4, 0.5), mat("col_roof", 0x2C3034, 0.9)
    foot = [(-19, 18), (-19, 12), (-20, 9), (-23, 3), (-27, -2), (-35, -6), (-36, -37), (37, -36), (37, -26), (35, 37), (-19, 37)]
    glazed(k, glass(0x2A3238), mat("col_stone", 0x6E5A50, 0.6), foot, -6, 14, 3, 5, 0.5, 0.3)
    cap(k, roof, foot, 14)
    for pts, top in (([(-9, -2), (-10, 1), (-15, 0), (-20, -2), (-29, -7), (-16, -29), (-10, -25), (-7, -24), (0, -23), (8, -25), (15, -30), (25, -11), (22, -9), (13, -24), (4, -18), (0, -15), (-7, -7)][::1], 223),
                     ([(-21, -21), (-29, -7), (-20, -2), (-10, 1), (-13, 8), (-15, 13), (-15, 19), (-19, 18), (-19, 12), (-20, 9), (-23, 3), (-27, -2), (-35, -6), (-24, -23)], 160),
                     ([(26, -2), (20, 2), (17, 4), (13, 10), (11, 17), (11, 26), (-15, 25), (-15, 13), (-12, 3), (-9, -2), (-7, -7), (0, -15), (9, -22), (13, -24)], 284)):
        n = round((top - 14) / 3.7)
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        if area < 0:
            pts = pts[::-1]
        for i, p in enumerate(pts):
            # (Not a convex plan: which way is out comes from its winding, not from its middle.)
            q = pts[(i + 1) % len(pts)]
            dx, dz = q[0] - p[0], q[1] - p[1]
            L = math.hypot(dx, dz)
            F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dz / L, -dx / L)
            h = L / 2
            k.poly(sky, F(-h, 14), F(h, 14), F(h, top), F(-h, top))
            for j in range(0, n, 2):
                y = mix(14, top, j / n)
                k.poly(bars, F(-h, y, 0.06), F(h, y, 0.06), F(h, y + 0.5, 0.06), F(-h, y + 0.5, 0.06))
            for s in (-h + 0.1, h - 0.1) if h > 2 else ():
                k.poly(bars, F(s - 0.12, 14, 0.07), F(s + 0.12, 14, 0.07), F(s + 0.12, top, 0.07), F(s - 0.12, top, 0.07))
        cap(k, roof, pts, top)
    for x, z in ((2, 14), (8, -8)):
        k.pipe(bars, [(x, 284, z), (x, 296, z)], 0.3, 5)
    return k.node("columbia-center", 6.0, 0.7, 8, broad=True)


def smith_tower():
    # 1914, for years the tallest west of the Mississippi: white terracotta over granite, a slim tower with a steep pyramid and a glass ball.
    k = Kit()
    M = stone, trim, pane, roof = paint("smi", 0xE6E0D0, 0xF0EBDD, 0x2E373D, 0x8E8A80)
    granite = paint("smi_gran", 0xAFA99C, 0xBFB9AB, 0x2E373D, 0x8E8A80)
    pts = oblong(-18, 18, -20, 20)
    y = hall(k, granite, pts, 0, [(5.5, (0.72, 0.6), 0.5), (4.5, (0.66, 0.5), 0.6)], 4.4, 0.8, 0, flat=False)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (0, 0))
        n = round(2 * h / 3.3)
        openings(k, stone, pane, F, -h, h, 10, 72, n, 17, (0.46, 0.36), 0.35)
        for j in range(n + 1):
            k.box(stone, (0.7, 62, 0.4), (-h + 2 * h * j / n, 10, 0), F)
        openings(k, stone, pane, F, -h, h, 72, 77.5, n, 1, (0.4, 0.4), 0.4)
        k.cornice(trim, F, -h - 1.4, h + 1.4, [(0, 77), (0.6, 78), (1.7, 79), (1.7, 80), (-1, 80)], False)
    cap(k, roof, pts, 78.6)
    x, z, h = 9.0, 4.5, 7.6
    for ax, az in SIDES:
        F = facing(x + ax * h, z + az * h, ax, az)
        openings(k, stone, pane, F, -h, h, 78, 112, 4, 10, (0.5, 0.36), 0.3)
        for s in (-h + 0.5, -h / 2, 0, h / 2, h - 0.5):
            k.box(stone, (0.8, 34, 0.4), (s, 78, 0), F)
        k.cornice(trim, F, -h - 0.8, h + 0.8, [(0, 111), (0.9, 112), (0.9, 112.8), (-0.5, 112.8)], False)
        # The Chinese Room's arches, a balcony under them.
        arched(k, M, F, -h, h, 112.8, 119, 3, 116.6, 1.5, 113.6, 0.7, (0.3, 0.2))
        k.cornice(trim, F, -h - 0.9, h + 0.9, [(0, 118.4), (1.1, 119.4), (1.1, 120.2), (-1, 120.2)], False)
        G = facing(x + ax * 6.4, z + az * 6.4, ax, az)
        openings(k, stone, pane, G, -6.4, 6.4, 120, 125, 5, 1, (0.5, 0.36), 0.3)
        k.cornice(trim, G, -6.8, 6.8, [(0, 124.4), (0.6, 125), (0.6, 125.5), (-0.5, 125.5)], False)
        for i, (r, y0) in enumerate(((5.4, 126.5), (4.3, 131), (3.2, 135.5))):
            H = facing(x + ax * r, z + az * r, ax, az)
            for s in ((-1.6, 1.6) if i == 0 else (0,)):
                k.box(stone, (1.3, 2.0, 1.4), (s, y0, -0.7), H)
                k.box(pane, (0.8, 1.3, 0.1), (s, y0 + 0.3, 0.02), H)
                gable(k, stone, H, s, y0 + 2.0, 0.8, 0.9, 0.05)
    k.grid(stone, [[(x + a * r, y, z + b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, y in ((6.3, 125.4), (1.2, 144))], True, 20)
    drum(k, trim, x, z, [(1.4, 144), (1.4, 145.4), (0.3, 146)], 8, 30)
    k.ball(mat("smi_ball", 0x9FC4E0, 0.2, 0.2, 0x6FA8E8, 0.6), 1.2, (x, 147, z))
    k.pipe(trim, [(x, 148, z), (x, 158, z)], 0.12, 5)
    return k.node("smith-tower", 6.0, 0.52, 10, broad=True)


def pike_place_market():
    # The market's front at the end of Pike Street: low green-trimmed arcades, awnings and stalls, and over the roof the red neon words and the clock.
    k = Kit()
    M = stone, trim, pane, roof = paint("pike", 0xD8CDB2, 0x2F5A48, 0x343A3C, 0x7E8078)
    red = mat("pike_neon", 0xD8281E, 0.35, 0, 0xFF3A22, 1.6)
    steel, lamp = mat("pike_steel", 0x33403A, 0.6, 0.3), mat("pike_lamp", 0xFFE2A8, 0.4, 0, 0xFFC868, 1.2)
    veg = [mat("pike_v%d" % i, c, 0.8) for i, c in enumerate((0xC9382C, 0xE8A32C, 0x5F9A3C, 0xF0E2C0, 0x8A3A6A, 0xE8742C))]
    wood = mat("pike_wood", 0x7A5A3C, 0.85)
    y = 8.6
    pts = oblong(-17, 17, -9, 25)
    # (It stands at the top of the bluff: its cellars go down the hill behind.)
    k.box(stone, (33.6, 20, 33.6), (0, -20, 8))
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        openings(k, stone, pane, F, -h, h, 4.6, y, round(2 * h / 2.4), 1, (0.34, 0.4), 0.25)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, y), (0.6, y + 0.3), (0.6, y + 0.9), (-0.4, y + 0.9)], False)
        # Open below: posts, lit lamps, the stalls heaped up behind them.
        n = round(2 * h / 4.2)
        for j in range(n + 1):
            k.box(trim, (0.45, 4.6, 0.45), (-h + 0.2 + (2 * h - 0.4) * j / n, 0, -0.2), F)
        k.poly(pane, F(-h, 0, -5), F(h, 0, -5), F(h, 4.6, -5), F(-h, 4.6, -5))
        k.poly(wood, F(-h, 4.55, -5), F(h, 4.55, -5), F(h, 4.55, 0), F(-h, 4.55, 0))
        k.poly(trim, F(-h, 4.6, 0.05), F(h, 4.6, 0.05), F(h, 3.7, 2.4), F(-h, 3.7, 2.4))
        k.poly(trim, F(-h, 3.7, 2.4), F(h, 3.7, 2.4), F(h, 4.6, 0.05), F(-h, 4.6, 0.05))
        k.poly(trim, F(-h, 3.7, 2.4), F(h, 3.7, 2.4), F(h, 3.3, 2.4), F(-h, 3.3, 2.4))
        for j in range(n):
            s = -h + 2 * h * (j + 0.5) / n
            k.box(wood, (3.2, 0.9, 1.4), (s, 0, -1.4), F)
            for q in range(4):
                k.box(veg[(i + j + q) % 6], (0.7, 0.35, 1.2), (s - 1.15 + q * 0.77, 0.9, -1.4), F, 0.6)
            k.ball(lamp, 0.2, F(s, 3.9, -1.0), segs=6, rings=4)
    k.poly(roof, *[(x, y + 0.5, z) for x, z in pts])
    # The words, on their frame over the edge of the roof, to be read coming down Pike Street.
    F = facing(15.5, 12, 1, 0)
    for s in range(-9, 10, 3):
        k.pipe(steel, [F(s, y, 0), F(s, y + 8.2, 0)], 0.1, 4)
        k.pipe(steel, [F(s, y + 5, 0), F(s, y, -3)], 0.08, 4)
    for h in (1.2, 4.4, 4.9, 8.0):
        k.pipe(steel, [F(-9.4, y + h, 0), F(9.4, y + h, 0)], 0.09, 4)
    words(k, red, F, "PUBLIC MARKET", 0, y + 5.3, 2.4, 0.98, 0.13, 0.15)
    words(k, red, F, "CENTER", 2.6, y + 1.7, 2.4, 1.2, 0.13, 0.15)
    dial = mat("pike_dial", 0xF2EEDC, 0.5, 0, 0xFFF2CC, 0.8)
    k.poly(dial, *[F(-5.6 + math.cos(TAU * i / 24) * 1.7, y + 2.9 + math.sin(TAU * i / 24) * 1.7, 0.2) for i in range(24)])
    k.pipe(red, [F(-5.6 + math.cos(TAU * i / 24) * 1.85, y + 2.9 + math.sin(TAU * i / 24) * 1.85, 0.2) for i in range(25)], 0.12, 4)
    for a, l in ((1.2, 1.4), (2.9, 1.0)):
        k.pipe(pane, [F(-5.6, y + 2.9, 0.26), F(-5.6 + math.cos(a) * l, y + 2.9 + math.sin(a) * l, 0.26)], 0.08, 4)
    G = facing(17.7, 12, 1, 0)
    words(k, red, G, "FARMERS MARKET", 0, 5.4, 1.2, 0.62, 0.07, 0.1)
    return k.node("pike-place-market", 3.0, 0.5, 14)


def central_library():
    # 2004: a cut jewel, floors pushed about over one another and a net of steel diamonds and pale glass stretched over the lot.
    k = Kit()
    pale, net, roof = mat("lib_glass", 0x9DB8C0, 0.12, 0.45), mat("lib_net", 0x8FA9AE, 0.4, 0.5), mat("lib_roof", 0x8A9698, 0.8)
    rings = [((-34, 32, -34, 34), 0), ((-35, 30, -35, 28), 9), ((-24, 36, -30, 36), 19), ((-24, 36, -30, 36), 33), ((-36, 28, -34, 26), 40), ((-36, 28, -34, 26), 49), ((-30, 20, -24, 24), 59)]
    pts = lambda b, y: [(b[0], y, b[2]), (b[1], y, b[2]), (b[1], y, b[3]), (b[0], y, b[3])]  # noqa: E731
    for (a, y0), (b, y1) in zip(rings, rings[1:]):
        p, q = pts(a, y0), pts(b, y1)
        for i in range(4):
            j = (i + 1) % 4
            k.poly(pale, p[i], p[j], q[j])
            k.poly(pale, p[i], q[j], q[i])
            # The diamonds.
            n = 11
            m = max(1, round((y1 - y0) / 4.6))
            at = lambda u, v: tuple(mix(mix(p[i][c], p[j][c], u), mix(q[i][c], q[j][c], u), v) for c in range(3))  # noqa: E731,B023
            for r in range(m):
                for c in range(n):
                    k.pipe(net, [at(c / n, r / m), at((c + 1) / n, (r + 1) / m)], 0.16, 4, caps=False)
                    k.pipe(net, [at((c + 1) / n, r / m), at(c / n, (r + 1) / m)], 0.16, 4, caps=False)
            k.pipe(net, [p[i], q[i]], 0.3, 4)
            k.pipe(net, [q[i], q[j]], 0.24, 4)
    k.poly(roof, *pts(rings[-1][0], 59))
    for x0, x1, z0, z1, y in ((-34, 30, -32, 30, 9.1), (-23, 35, -29, 35, 26), (-35, 27, -33, 25, 44)):
        k.poly(mat("lib_floor", 0xC7C9C2, 0.8), (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
    return k.node("seattle-central-library", 6.0, 0.6, 10, broad=True)


def blob(k, m, ring, high, lean=(0, 0), wild=0.0, seed=0.0, n=60, rows=13):
    """A crumpled bag of metal on a plan: the outline swells, folds and closes over."""
    c = middle(ring)
    total = [0]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        total.append(total[-1] + math.dist(a, b))
    pts = []
    for i in range(n):
        d = total[-1] * i / n
        j = max(q for q in range(len(ring)) if total[q] <= d + 1e-6)
        a, b = ring[j], ring[(j + 1) % len(ring)]
        t = (d - total[j]) / max(1e-6, total[j + 1] - total[j])
        pts.append((mix(a[0], b[0], t), mix(a[1], b[1], t)))
    # (Rounded off a little.)
    for _ in range(2):
        pts = [tuple((pts[i - 1][q] + 2 * pts[i][q] + pts[(i + 1) % n][q]) / 4 for q in (0, 1)) for i in range(n)]
    grid = []
    for r in range(rows + 1):
        t = r / rows
        f = max(0.02, math.cos(t * math.pi / 2)) ** 0.42 * (1 + 0.08 * math.sin(t * 6 + seed))
        row = []
        for i, (x, z) in enumerate(pts):
            w = 1 + (wild * math.sin(i / n * TAU * 3 + t * 4 + seed) + wild * 0.45 * math.sin(i / n * TAU * 7 - t * 5 + seed * 3)) * math.sin(t * math.pi) ** 0.6
            y = high * math.sin(t * math.pi / 2) ** 1.1 * (1 + wild * 1.2 * math.sin(i / n * TAU * 2 + seed * 2) * (1 - t) ** 0.5)
            row.append((c[0] + (x - c[0]) * f * w + lean[0] * t * t, y, c[1] + (z - c[1]) * f * w + lean[1] * t * t))
        grid.append(row)
    k.grid(m, grid, True, 50, True)


def mopop():
    # Frank Gehry's of 2000, a guitar smashed and melted: crumpled skins of steel in silver, gold, red, pale blue and a purple that shifts.
    k = Kit()
    silver, gold, red = mat("mop_silver", 0xB9BEC2, 0.25, 0.85), mat("mop_gold", 0xC79A4A, 0.28, 0.85), mat("mop_red", 0xB03A2C, 0.35, 0.5)
    blue, purple, pane = mat("mop_blue", 0x7FA9C9, 0.35, 0.4), mat("mop_purple", 0x8A5A8F, 0.22, 0.85), glass(0x2A3238)
    blob(k, silver, [(-12, -13), (-4, -12), (-2, 2), (-3, 18), (-9, 20), (-17, 20), (-24, 20), (-27, 13), (-28, 6), (-28, -1), (-26, -8), (-24, -11), (-17, -13)], 22, (3, 2), 0.1, 0.4)
    blob(k, purple, [(-17, 20), (-12, 26), (-5, 26), (-1, 35), (12, 43), (13, 52), (5, 55), (-14, 55), (-21, 53), (-27, 43), (-27, 28), (-28, 19)], 21, (2, -3), 0.12, 1.7)
    blob(k, red, [(-2, -35), (-1, -40), (3, -47), (7, -49), (15, -55), (27, -54), (35, -43), (22, -32), (17, -23), (12, -24), (10, -27), (4, -23), (1, -26)], 20, (-2, 3), 0.12, 2.6)
    blob(k, gold, [(-2, -35), (1, -26), (-5, -15), (-12, -13), (-17, -13), (-24, -11), (-26, -8), (-31, -10), (-34, -13), (-35, -16), (-35, -22), (-32, -30), (-32, -35), (-27, -38), (-19, -39), (-14, -39)], 21, (2, 2), 0.11, 3.4)
    blob(k, silver, [(-2, -10), (1, -19), (8, -27), (12, -24), (15, -25), (20, -24), (23, -29), (27, -31), (35, -33), (35, -28), (33, -17), (33, -11), (35, 6), (21, 8), (10, 7)], 19, (-2, 0), 0.1, 4.4)
    blob(k, blue, [(35, 6), (34, 21), (31, 25), (30, 28), (31, 35), (29, 39), (31, 42), (25, 48), (20, 48), (20, 54), (15, 54), (12, 43), (-1, 34), (-5, 26), (-12, 26), (-9, 20), (-3, 18), (0, 14), (10, 7)], 20, (-1, -2), 0.12, 5.2)
    # The glass that ripples over the top like broken strings, and the doors.
    for i in range(5):
        k.pipe(gold if i % 2 else silver, [(-22 + i * 2, 20, 30 - i * 3), (-6 + i, 25.5 + math.sin(i) * 1.5, 10), (6, 24 - i * 0.5, -10 - i), (18, 19.5, -30 - i * 2)], 0.35, 5)
    for x, z, ax, az in ((36, -2, 1, 0), (-33, 2, -1, 0)):
        k.box(pane, (12, 5, 6), (0, 0, -2.6), facing(x, z, ax, az))
        k.box(silver, (14, 0.6, 8), (0, 5, -1.8), facing(x, z, ax, az))
    return k.node("museum-of-pop-culture", 5.0, 0.5, 14, broad=True)


def science_center():
    # Minoru Yamasaki's for the fair of 1962: white halls of pointed ribs round a pool, five open arches standing 34 m over it.
    k = Kit()
    white, pane, roof = mat("psc_white", 0xEDEAE1, 0.75), glass(0x8E9A9C), mat("psc_roof", 0xC9C6BC, 0.9)
    water, pave = mat("psc_pool", 0x3F7F92, 0.08, 0.2), mat("psc_pave", 0xBDB8AA, 0.95)
    hollow = mat("psc_panel", 0xD9D5C9, 0.85)

    def ribs(F, h, top):
        n = max(1, round(2 * h / 3.1))
        k.poly(hollow, F(-h, 0, -0.3), F(h, 0, -0.3), F(h, top, -0.3), F(-h, top, -0.3))
        w = 2 * h / n
        for j in range(n + 1):
            s = -h + w * j
            k.box(white, (0.3, top, 0.5), (s, 0, 0), F)
            if j < n:
                # (Two tiers of pointed arches.)
                for y0, y1 in ((0, top * 0.52), (top * 0.52, top)):
                    a = y1 - 2.1
                    k.pipe(white, [F(s, a, 0.05), F(s + w * 0.16, a + 1.1, 0.05), F(s + w / 2, y1, 0.05), F(s + w * 0.84, a + 1.1, 0.05), F(s + w, a, 0.05)], 0.13, 4, caps=False)
        k.box(white, (2 * h, 0.7, 0.9), (0, top - 0.1, -0.1), F)

    for x0, x1, z0, z1, top in ((-73, -40, -51, -14, 14), (-52, -20, 29, 60, 14), (7, 38, -50, -14, 14), (20, 71, 14, 55, 14), (-20, 20, 44, 68, 10), (-85, -52, -14, 39, 10)):
        pts = oblong(x0, x1, z0, z1)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 4], middle(pts))
            ribs(F, h, top)
        cap(k, roof, pts, top)
    dome(k, white, 64, -40, 17, 0, 13, 32, 16)
    k.poly(pave, (-40, 0.1, -50), (20, 0.1, -50), (20, 0.1, 44), (-52, 0.1, 44))
    k.poly(water, (-36, 0.25, -30), (4, 0.25, -30), (4, 0.25, 34), (-36, 0.25, 34))
    for x, z, h in ((-10, -14, 33), (-24, 2, 29), (-8, 12, 33.5), (-22, -20, 25), (-20, 20, 26)):
        r = 5.2 * h / 33
        ring = []
        for a in (-1, 1):
            for b in (-1, 1):
                foot = [(x + a * r, 0, z + b * r), (x + a * r * 0.92, h * 0.4, z + b * r * 0.92), (x + a * r * 0.8, h * 0.7, z + b * r * 0.8)]
                k.pipe(white, foot, [0.42, 0.34, 0.3], 5)
                ring.append(foot[-1])
                # The rib that bends over to the middle, and those to its neighbours, meeting in a point.
                k.pipe(white, [foot[-1], (x + a * r * 0.55, h * 0.88, z + b * r * 0.55), (x, h, z)], 0.26, 5)
        c = r * 0.8
        for ax, az in SIDES:
            tip = (x + ax * c, h * 0.9, z + az * c)
            for e in (-1, 1):
                a = (x + ax * c - az * c * e, h * 0.7, z + az * c - ax * c * e)
                k.pipe(white, [a, (mix(a[0], tip[0], 0.45), h * 0.83, mix(a[2], tip[2], 0.45)), tip], 0.22, 4)
                for q in (0.12, 0.24, 0.36, 0.48, 0.6):
                    s = e * c * (1 - q * 0.25) * 0.98
                    y0 = h * q
                    k.pipe(white, [(x + ax * c * 1.1 - az * s, y0, z + az * c * 1.1 - ax * s), (x + ax * c * 1.1, y0 + h * 0.09, z + az * c * 1.1)], 0.13, 4, caps=False)
            k.pipe(white, [tip, (x, h, z)], 0.2, 4)
    return k.node("pacific-science-center", 5.0, 0.55, 12)


def great_wheel():
    # 53 m high at the end of its pier, forty-two closed cabins, lights along every spoke.
    k = Kit()
    white, cabin, pane = mat("whl_white", 0xE8EBEE, 0.5, 0.2), mat("whl_cabin", 0xF2F3F4, 0.35, 0.1), mat("whl_pane", 0x2A3A48, 0.1, 0.4)
    light, wood = mat("whl_light", 0xBFD8FF, 0.4, 0, 0x7FB0FF, 0.9), mat("whl_deck", 0x7C6A55, 0.95)
    R, y = 24.0, 29.0
    n = 42
    for e in (-1, 1):
        k.pipe(white, [(e * 1.6, y + math.cos(TAU * i / 84) * R, math.sin(TAU * i / 84) * R) for i in range(85)], 0.24, 5)
        k.pipe(light, [(e * 1.65, y + math.cos(TAU * i / 84) * (R - 1.7), math.sin(TAU * i / 84) * (R - 1.7)) for i in range(85)], 0.12, 4)
        for s in (-1, 1):
            k.pipe(white, [(e * 7.0, 1.4, s * 10), (e * 2.6, y, 0)], [0.75, 0.55], 7)
        k.pipe(white, [(e * 7, 9, -7.2), (e * 7, 9, 7.2)], 0.3, 5) if False else None
    for i in range(n):
        a = TAU * i / n
        c, s = math.cos(a), math.sin(a)
        for e in (-1, 1):
            k.pipe(light if i % 2 else white, [(e * 1.2, y + c * 1.6, s * 1.6), (e * 1.6, y + c * R, s * R)], 0.09, 4, caps=False)
        k.pipe(white, [(-1.7, y + c * R, s * R), (1.7, y + c * R, s * R)], 0.12, 4)
        p = (0, y + c * (R + 1.3) - 1.0, s * (R + 1.3))
        k.box(cabin, (2.2, 0.75, 1.7), (p[0], p[1] - 0.9, p[2]))
        k.box(pane, (2.1, 1.0, 1.6), (p[0], p[1] - 0.15, p[2]))
        k.box(cabin, (2.2, 0.3, 1.7), (p[0], p[1] + 0.85, p[2]))
    k.pipe(white, [(-3.4, y, 0), (3.4, y, 0)], 1.5, 12)
    # The end of its pier: planks on piles, a rail round the three sides over the water.
    k.box(wood, (46, 1.0, 62), (0, 0.4, 0))
    k.box(mat("whl_beam", 0x54473A, 0.95), (45, 0.8, 61), (0, -0.4, 0))
    for i in range(6):
        for j in range(8):
            k.pipe(mat("whl_beam", 0x54473A, 0.95), [(-21 + i * 8.4, -9, -29 + j * 8.3), (-21 + i * 8.4, 0, -29 + j * 8.3)], 0.3, 5, caps=False)
    for y0 in (2.0, 2.45):
        k.pipe(white, [(-22.6, y0, -30.6), (22.6, y0, -30.6), (22.6, y0, 30.6), (-22.6, y0, 30.6)], 0.05, 4)
    for x, z in [(22.6, -30 + i * 5) for i in range(13)] + [(-20 + i * 5, e * 30.6) for i in range(9) for e in (-1, 1)]:
        k.pipe(white, [(x, 1.4, z), (x, 2.5, z)], 0.06, 4)
    k.box(white, (9, 3, 16), (0, 1.4, 0))
    return k.node("seattle-great-wheel", 4.0, 0.7, 8, ground=False, broad=True)


def rainier_tower():
    # Yamasaki's of 1977: a white tower of thin ribs standing on a stem eleven floors high that spreads up to it in one curve.
    k = Kit()
    white, pane, bars, roof = mat("rai_white", 0xDFDCD2, 0.8), mat("rai_glass", 0x4A5660, 0.2, 0.35), mat("rai_bar", 0xE6E4DB, 0.6, 0.1), mat("rai_roof", 0xA8A59C, 0.9)
    rows = []
    for i in range(13):
        t = i / 12
        r = 10.4 + 9.6 * (1 - math.cos(t * math.pi / 2)) ** 1.15
        rows.append([(a * r, t * 36, b * r * 1.05) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.grid(white, rows, True, 30)
    for i in range(1, 9):
        k.poly(mat("rai_line", 0xC2BEB2, 0.9), *[]) if False else None
    pts = oblong(-20, 20, -21, 21)
    glazed(k, pane, bars, pts, 36, 152, 30, 1.45, 0.3, 0.16)
    glazed(k, white, bars, pts, 152, 157, 1, 1.45, 0.3, 0.16)
    cap(k, roof, pts, 157)
    return k.node("rainier-tower", 6.0, 0.55, 10, broad=True)


def spheres():
    # Three glass balls grown into one another, the biggest 27 m high, on a net of white steel five-sided shapes, a forest inside.
    k = Kit()
    pane, net = mat("sph_glass", 0xA9CDD0, 0.06, 0.45), mat("sph_net", 0xF0F2F0, 0.5, 0.1)
    leaf, deep = mat("sph_leaf", 0x3F7A3C, 0.9), mat("sph_leaf2", 0x2F5F34, 0.9)
    balls = [((2, -5), 19.6, 27.5), ((17, 9), 15, 19), ((-23, -8), 11, 15.5)]
    g = (1 + 5 ** 0.5) / 2
    raw = [(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)]
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    unit = lambda v: tuple(c / math.sqrt(sum(q * q for q in v)) for c in v)  # noqa: E731
    P = [unit(v) for v in raw]
    tris = [(P[a], P[b], P[c]) for a, b, c in faces]
    for _ in range(2):
        out = []
        for a, b, c in tris:
            ab, bc, ca = (unit(tuple(p + q for p, q in zip(*e))) for e in ((a, b), (b, c), (c, a)))
            out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
        tris = out
    for n_, ((x, z), r, high) in enumerate(balls):
        cy = high - r
        put = lambda v: (x + v[0] * r, cy + v[1] * r, z + v[2] * r)  # noqa: E731,B023
        inside = lambda p: any(q != n_ and math.dist(p, (bx, bh - br, bz)) < br - 0.2 for q, ((bx, bz), br, bh) in enumerate(balls))  # noqa: E731,B023
        seen = set()
        for t in tris:
            pts = [put(v) for v in t]
            if max(p[1] for p in pts) < 0 or all(inside(p) for p in pts):
                continue
            k.poly(pane, *pts[::-1])
            # (Bars from each face's middle to its neighbours': fives and sixes, as the real net is made of fives.)
            for a, b in ((0, 1), (1, 2), (2, 0)):
                key = tuple(sorted((tuple(round(c, 3) for c in t[a]), tuple(round(c, 3) for c in t[b]))))
                seen.add(key)
        mid = {}
        for t in tris:
            c = unit(tuple(sum(v[q] for v in t) for q in range(3)))
            for a, b in ((0, 1), (1, 2), (2, 0)):
                key = tuple(sorted((tuple(round(q, 3) for q in t[a]), tuple(round(q, 3) for q in t[b]))))
                if key in mid:
                    p, q = put(c), put(mid[key])
                    if key in seen and min(p[1], q[1]) > -1.5:
                        k.pipe(net, [p, q], 0.26, 5)
                else:
                    mid[key] = c
        for i in range(12):
            a, d = i * 2.4, r * 0.62 * math.sqrt((i + 0.5) / 12)
            h = high * (0.35 + 0.35 * ((i * 7) % 5) / 5)
            k.ball(leaf if i % 2 else deep, r * 0.27, (x + math.cos(a) * d, h * 0.75, z + math.sin(a) * d), (1, 1.2, 1), 8, 6)
        drum(k, deep, x, z, [(r * 0.8, 0), (r * 0.72, high * 0.2), (0.1, high * 0.42)], 14, 60)
    return k.node("glass-spheres", 4.0, 0.7, 10, broad=True)


def football_stadium():
    # Seattle's football and soccer ground: two roofs hung from great arches over the long sides, open to the north, the tall end stand with its screen.
    k = Kit()
    con, steel, roof = mat("sfs_conc", 0xB9B3A6, 0.92), mat("sfs_steel", 0xE4E8EA, 0.45, 0.4), mat("sfs_roof", 0xDCE0E2, 0.55, 0.2)
    seat, grass, stripe, pane = mat("sfs_seat", 0x2F4F7A, 0.85), mat("sfs_grass", 0x4F8A3C, 0.98), mat("sfs_grass2", 0x5B9845, 0.98), glass(0x3A4A56)
    brick, white = mat("sfs_brick", 0x8A5A48, 0.9), mat("sfs_white", 0xF0F0EA, 0.8)
    k.poly(grass, (-62, 0.3, -36), (62, 0.3, -36), (62, 0.3, 36), (-62, 0.3, 36))
    for i in range(11):
        x = -50 + i * 10
        k.box(white, (0.35, 0.05, 60), (x, 0.32, 0))
        if i < 10 and i % 2:
            k.poly(stripe, (x, 0.33, -30), (x + 10, 0.33, -30), (x + 10, 0.33, 30), (x, 0.33, 30))
    for e in (-1, 1):
        # A long side: two tiers of seats, the glass of the boxes between, the wall outside.
        for z0, z1, y0, y1 in ((40, 66, 1.5, 13), (70, 104, 20, 43)):
            for r in range(8):
                u, v = r / 8, (r + 1) / 8
                a, b = mix(z0, z1, u) * e, mix(z0, z1, v) * e
                h0, h1 = mix(y0, y1, u), mix(y0, y1, v)
                k.poly(seat, (-78, h0, a), (78, h0, a), (78, h1, a), (-78, h1, a))
                k.poly(con, (-78, h1, a), (78, h1, a), (78, h1, b), (-78, h1, b))
        k.poly(pane, (-78, 13, e * 66), (78, 13, e * 66), (78, 20, e * 69), (-78, 20, e * 69))
        F = facing(0, e * 106, 0, e)
        openings(k, brick, pane, F, -84, 84, 0, 12, 28, 1, (0.3, 0.3), 0.8)
        openings(k, con, pane, F, -84, 84, 12, 44, 21, 4, (0.24, 0.34), 1.2)
        for s in (-1, 1):
            G = facing(s * 84, e * 86, s, 0)
            openings(k, con, pane, G, -20, 20, 0, 42, 6, 5, (0.4, 0.4), 0.6)
        # The arch along the outer edge of the roof, and the roof hung from it.
        arc = [(-112 + 224 * i / 28, 34 + 40 * math.sin(math.pi * i / 28), e * 72) for i in range(29)]
        for d in (0, 5):
            k.pipe(steel, [(x, y - d, z + e * d * 0.5) for x, y, z in arc], 0.9, 6)
        for a, b in zip(arc[::1], arc[1:]):
            k.pipe(steel, [a, (b[0], b[1] - 5, b[2] + e * 2.5)], 0.3, 4)
        rows = [[(-100 + 200 * i / 20, 44 + 11 * math.sin(math.pi * i / 20) + w, e * z) for i in range(21)] for z, w in ((44, 2), (76, 4), (110, 0))]
        k.grid(roof, rows if e > 0 else [r[::-1] for r in rows], False, 40)
        k.grid(steel, [[(x, y - 1.4, z) for x, y, z in r] for r in (rows[::-1] if e > 0 else [r[::-1] for r in rows[::-1]])], False, 40)
        for i in range(3, 26, 3):
            x, y, z = arc[i]
            for w in (46, 100):
                k.pipe(steel, [(x, y, z), (x, 46 + 9 * math.sin(math.pi * (x + 100) / 200), e * w)], 0.16, 4)
        for s in (-1, 1):
            k.pipe(con, [(s * 112, -1, e * 72), (s * 112, 35, e * 72)], [3.4, 2.2], 8)
    # South end: a lower bowl; north: the steep stand and its tower of screens.
    for s, top in ((-1, 26), (1, 15)):
        for r in range(8):
            u, v = r / 8, (r + 1) / 8
            a, b = s * mix(66, 104, u), s * mix(66, 104, v)
            h0, h1 = mix(1.5, top, u), mix(1.5, top, v)
            k.poly(seat, (a, h0, -44), (a, h0, 44), (a, h1, 44), (a, h1, -44))
            k.poly(con, (a, h1, -44), (a, h1, 44), (b, h1, 44), (b, h1, -44))
        openings(k, con, pane, facing(s * 105, 0, s, 0), -48, 48, 0, top, 14, max(2, round(top / 6)), (0.3, 0.3), 0.8)
    F = facing(96, 0, -1, 0)
    k.box(steel, (36, 60, 5), (0, 0, -3), F)
    k.box(mat("sfs_screen", 0x1F3F6A, 0.3, 0, 0x2F6AB0, 0.7), (28, 16, 0.3), (0, 38, -0.4), F)
    k.box(pane, (30, 8, 0.3), (0, 26, -0.4), F)
    # Its back, to the plaza and downtown: a frame of steel with its floors showing, and a tall lit sign.
    G = facing(101.6, 0, 1, 0)
    for i in range(7):
        k.box(con, (0.9, 60, 0.9), (-17.5 + i * 35 / 6, 0, 0.3), G)
    for y in range(6, 61, 6):
        k.box(con, (36.6, 0.7, 0.9), (0, y - 0.7, 0.3), G)
    for i in range(6):
        for y in range(6, 54, 6):
            if i not in (2, 3) or y < 18:
                k.box(pane, (4.6, 4.2, 0.2), (-14.6 + i * 35 / 6, y + 0.6, 0.1), G)
    k.box(mat("sfs_screen", 0x1F3F6A, 0.3, 0, 0x2F6AB0, 0.7), (10.4, 34, 0.6), (0, 21, 0.9), G)
    return k.node("seattle-football-stadium", 6.0, 0.55, 8, broad=True)


def ballpark():
    # Seattle's baseball ground of 1999: brick and green steel, and a roof in three pieces that rolls back over the railway.
    k = Kit()
    brick, steel, pane = mat("sbp_brick", 0x8F4F3E, 0.9), mat("sbp_steel", 0x2F5A58, 0.6, 0.3), glass(0x33404A)
    con, roof, truss = mat("sbp_conc", 0xBAB3A4, 0.92), mat("sbp_roof", 0xE2E5E4, 0.6, 0.1), mat("sbp_truss", 0xD6DADB, 0.5, 0.4)
    shade = mat("sbp_shade", 0x23292C, 0.9)
    grass, dirt, seat, white = mat("sbp_grass", 0x4F8F3C, 0.98), mat("sbp_dirt", 0xA8673F, 0.98), mat("sbp_seat", 0x2F6A5E, 0.85), mat("sbp_white", 0xF0F0EA, 0.8)
    out = [(-64, -60), (-40, -72), (54, -72), (64, -50), (64, 62), (40, 72), (-46, 72), (-64, 50)]
    home = (-28, 28)
    field = []
    for i in range(24):
        a = TAU * i / 24
        # (Towards the far corner the grass runs out 122 m, behind the plate 18.)
        away = max(0, math.cos(a - math.atan2(-1, 1)))
        r = 20 + 62 * away ** 1.1
        field.append((home[0] + math.cos(a) * r, home[1] + math.sin(a) * r))
    k.poly(grass, *[(x, 0.3, z) for x, z in field[::-1]])
    k.poly(dirt, *[(home[0] + x, 0.36, home[1] + z) for x, z in ((-5, 5), (-5, -30), (14, -34), (32, -15), (32, 5))])
    k.poly(grass, *[(home[0] + x, 0.42, home[1] + z) for x, z in ((2, -2), (2, -20), (20, -20), (20, -2))])
    k.turned(dirt, [(2.8, 0.44), (0.1, 0.8)], 14, (home[0] + 11, 0, home[1] - 11))
    for x, z in ((0, 0), (0, -22), (22, -22), (22, 0)):
        k.box(white, (0.9, 0.1, 0.9), (home[0] + x, 0.45, home[1] + z))
    n = 48
    ring = []
    for i in range(n):
        a = TAU * i / n
        best = 1e9
        for p, q in zip(out, out[1:] + out[:1]):
            dx, dz = q[0] - p[0], q[1] - p[1]
            den = math.cos(a) * dz - math.sin(a) * dx
            if abs(den) > 1e-9:
                t = (p[0] * dz - p[1] * dx) / den
                u = (p[0] * math.sin(a) - p[1] * math.cos(a)) / den
                if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                    best = min(best, t)
        ring.append((math.cos(a) * best, math.sin(a) * best))
    inner = []
    for x, z in ring:
        d, a = math.hypot(x - home[0], z - home[1]), math.atan2(z - home[1], x - home[0])
        away = max(0, math.cos(a - math.atan2(-1, 1)))
        r = min(d - 7, 20 + 62 * away ** 1.1)
        inner.append((home[0] + math.cos(a) * r, home[1] + math.sin(a) * r))
    for i in range(n):
        j = (i + 1) % n
        F, h = wall(ring[i], ring[j], (0, 0))
        p, q, a, b = ring[i], ring[j], inner[i], inner[j]
        deep = (math.dist(p, a) + math.dist(q, b)) / 2
        top = 30 if deep > 22 else 13
        m = max(1, round(2 * h / 6.4))
        arched(k, (brick, con, pane, roof), F, -h, h, 0, 11, m, 6.4, 2.1, 0.3, 0.9, (0.4, 0.14))
        k.box(con, (2 * h, 0.5, 0.5), (0, 10.6, 0.1), F)
        if top > 13:
            # Over the brick the walkways are open to the street: dark behind, floors and rails, green posts standing out with braces between.
            k.poly(shade, F(-h, 11, -2.4), F(h, 11, -2.4), F(h, top, -2.4), F(-h, top, -2.4))
            for y in (11, 17.3, 23.6):
                k.box(con, (2 * h + 0.2, 0.7, 2.6), (0, y - 0.1, -1.2), F)
                k.box(steel, (2 * h, 0.12, 0.12), (0, y + 1.7, 0.1), F)
                k.box(steel, (2 * h, 0.7, 0.05), (0, y + 0.7, 0.1), F)
            for w in range(m):
                s = -h + 2 * h * (w + 0.5) / m
                k.box(steel, (0.6, top - 10.6, 0.7), (s, 10.6, 0.4), F)
                k.pipe(steel, [F(s, 23.4, 0.5), F(s, top - 0.4, 2.6)], 0.2, 4)
            if i % 2:
                k.pipe(steel, [F(-h, 11.4, 0.2), F(h, 17.2, 0.2)], 0.16, 4)
                k.pipe(steel, [F(h, 17.6, 0.2), F(-h, 23.4, 0.2)], 0.16, 4)
        k.cornice(steel, F, -h, h, [(0, top - 0.5), (0.7, top), (0.7, top + 0.7), (-0.5, top + 0.7)], False)
        rows = max(3, round(deep / 3.4))
        P = lambda f, o, t, y: (mix(f[0], o[0], t), y, mix(f[1], o[1], t))  # noqa: E731
        for r in range(rows):
            u, v = r / rows, (r + 1) / rows
            y0, y1 = 1.4 + (top - 3) * u, 1.4 + (top - 3) * v
            k.poly(seat, P(a, p, u, y0), P(b, q, u, y0), P(b, q, u, y1), P(a, p, u, y1))
            k.poly(con, P(a, p, u, y1), P(b, q, u, y1), P(b, q, v, y1), P(a, p, v, y1))
        k.poly(steel, (a[0], 0.3, a[1]), (b[0], 0.3, b[1]), (b[0], 1.5, b[1]), (a[0], 1.5, a[1]))
    # The gate on the corner behind the plate: a round brick house with tall arches, its name over them and a cone of green steel.
    gx, gz = -54, -67
    for i in range(16):
        t0, t1 = TAU * i / 16, TAU * (i + 1) / 16
        c = (t0 + t1) / 2
        F = facing(gx + math.cos(c) * 13.7, gz + math.sin(c) * 13.7, math.cos(c), math.sin(c))
        w = 14 * math.sin(math.pi / 16)
        k.arch(brick, F, -w, w, 0, 19, 0, 1.75, 11.5, 0.3, 0.9, 8, (0.4, 0.16), pane)
        k.box(con, (2 * w + 0.1, 0.7, 0.5), (0, 14.6, 0.15), F)
        k.box(con, (2 * w + 0.3, 0.9, 0.9), (0, 18.6, 0.2), F)
        k.box(steel, (0.5, 3.4, 0.5), (0, 19.4, -0.6), F)
    drum(k, con, gx, gz, [(13.4, 19), (0.2, 19.2)], 16, 30)
    k.turned(steel, [(15.6, 22.6), (15.6, 23.2), (9, 25.6), (0.1, 27.6)], 16, (gx, 0, gz), angle=30)
    F = facing(gx - 0.46 * 15.8, gz - 0.89 * 15.8, -0.46, -0.89)
    k.box(steel, (19, 3.6, 0.3), (0, 15.2, -0.3), F)
    words(k, mat("sbp_word", 0xF4F1E6, 0.5, 0, 0xFFF3D0, 0.5), F, "BALLPARK", 0, 15.9, 2.2, 1.35, 0.15, 0.05)
    # The roof rolled back to the east (-z here is right of the heading, +z the railway): three spans on their legs.
    for w, (z0, z1, y) in enumerate(((58, 82, 52), (62, 88, 60), (68, 96, 55))):
        rows = [[(-72 + 144 * i / 16, y + 9 * math.sin(math.pi * i / 16), z) for i in range(17)] for z in (z0, z1)]
        k.grid(roof, rows, False, 40)
        k.grid(truss, [[(x, q - 2.4, z) for x, q, z in r] for r in rows[::-1]], False, 40)
        for z in (z0, z1):
            up = [(-72 + 144 * i / 16, y + 9 * math.sin(math.pi * i / 16), z) for i in range(17)]
            low = [(x, q - 6.5, z) for x, q, z in up]
            k.pipe(truss, low, 0.5, 5)
            for i in range(16):
                k.pipe(truss, [up[i], low[i + 1]], 0.25, 4)
                k.pipe(truss, [low[i], up[i + 1]], 0.25, 4)
            for x in (-72, 72):
                k.pipe(truss, [(x, 0, z), (x, y, z)], 0.9, 6)
    return k.node("seattle-ballpark", 6.0, 0.55, 8, broad=True)


def king_street_station():
    # 1906: red brick over granite, and a clock tower after the campanile of St Mark's.
    k = Kit()
    M = stone, trim, pane, roof = paint("kss", 0x85493A, 0xD9D0BC, 0x2C343A, 0x4F6A60)
    granite = paint("kss_gran", 0xB9B2A4, 0xC9C2B3, 0x2C343A, 0x4F6A60)
    y = hall(k, granite, oblong(-14, 58, -20, 14), 0, [(5, (0.5, 0.36), 0.5)], 5, 0, 0, flat=False)
    hall(k, M, oblong(-13.6, 57.6, -19.6, 13.6), y, [(6.2, (0.55, 0.3), 0), (4.6, (0.55, 0.36), 0)], 5, 1.4, 0, flat=False)
    pitched(k, roof, -14.6, 58.6, -20.6, 14.6, 16, 21.5, "x", 9)
    hall(k, M, oblong(-58, -20, -14, 10), 0, [(5, (0.55, 0.36), 0.4), (4.4, (0.55, 0.36), 0)], 5, 1.0, 0, flat=False)
    pitched(k, roof, -59, -19, -15, 11, 9.6, 14, "x", 5)
    x, z, h = -14.5, -8, 5.4
    for ax, az in SIDES:
        F = facing(x + ax * h, z + az * h, ax, az)
        k.poly(granite[0], F(-h, 0, 0.3), F(h, 0, 0.3), F(h, 9, 0.3), F(-h, 9, 0.3))
        k.poly(stone, F(-h, 9), F(h, 9), F(h, 44), F(-h, 44))
        for s in (-h + 0.6, -1.8, 1.8, h - 0.6):
            k.box(stone, (0.9, 32, 0.5), (s, 10, 0), F)
        for i in range(6):
            for s in (-3.2, 0, 3.2):
                k.box(pane, (0.7, 2.2, 0.1), (s, 13 + i * 5, 0.04), F)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, 43.4), (0.7, 44.2), (0.7, 45), (0, 45)], False)
        # The clock's storey, the belfry of arches, the roof.
        k.poly(stone, F(-h, 45), F(h, 45), F(h, 53), F(-h, 53))
        dial = mat("kss_dial", 0xF2EEDC, 0.5, 0, 0xFFF2CC, 0.7)
        k.poly(dial, *[F(math.cos(TAU * i / 24) * 2.9, 49 + math.sin(TAU * i / 24) * 2.9, 0.1) for i in range(24)])
        for a, l in ((0.6, 2.4), (2.4, 1.6)):
            k.pipe(pane, [F(0, 49, 0.2), F(math.cos(a) * l, 49 + math.sin(a) * l, 0.2)], 0.14, 4)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, 52.4), (0.8, 53.2), (0.8, 54), (0, 54)], False)
        arched(k, (trim, trim, pane), F, -h, h, 54, 61, 4, 58, 0.95, 55.2, 0.8, (0.2, 0.15))
        k.cornice(trim, F, -h - 0.8, h + 0.8, [(0, 60.4), (1.1, 61.4), (1.1, 62.2), (-0.8, 62.2)], False)
    k.grid(roof, [[(x + a * r, q, z + b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, q in ((5.6, 62), (0.5, 73.4))], True, 20)
    k.ball(trim, 0.8, (x, 74, z), segs=8, rings=6)
    k.pipe(trim, [(x, 74.5, z), (x, 78, z)], 0.1, 4)
    for s, d in ((58, 1), (-13.6, 0)):
        if d:
            F = facing(s, -3, 1, 0)
            k.box(mat("kss_can", 0x39453F, 0.5, 0.4), (22, 0.5, 5), (0, 4.6, 2.4), F)
    return k.node("king-street-station", 4.5, 0.48, 12)


def seattle_arena():
    # 1962, Paul Thiry's: a great tent of a roof, square, hung to a ridge each way, its corners carried by leaning concrete arms.
    k = Kit()
    con, roof, pane = mat("are_conc", 0xCFCAC0, 0.9), mat("are_roof", 0xD6D8D6, 0.6, 0.15), mat("are_glass", 0x5F7682, 0.15, 0.35)
    bars = mat("are_bar", 0xB9BEC0, 0.5, 0.4)
    X, Z, top = 58, 66, 33
    # The four falls of the roof, each sagging a little to its eave.
    for ax, az in SIDES:
        half, out = (Z, X) if ax else (X, Z)
        rows = []
        for i in range(9):
            t = i / 8
            w = half * t
            drop = top - (top - 15) * t ** 1.0 - 3.2 * math.sin(math.pi * t)
            row = []
            for j in range(13):
                s = -w + 2 * w * j / 12
                lift = 2.2 * t * (abs(s) / half) ** 2
                row.append(facing(0, 0, ax, az)(s, drop + lift, out * t))
            rows.append(row)
        k.grid(roof, rows, False, 40)
        F = facing(ax * out * 0.92, az * out * 0.92, ax, az)
        h = half * 0.92
        k.poly(pane, F(-h, 0), F(h, 0), F(h, 16, 0), F(0, 14.4, 0), F(-h, 16, 0))
        n = 30
        for j in range(n + 1):
            s = -h + 2 * h * j / n
            k.box(bars, (0.3, 14.6, 0.5), (s, 0, 0.1), F)
        for y in (4.6, 9.6):
            k.box(bars, (2 * h, 0.4, 0.5), (0, y, 0.1), F)
        G = facing(ax * out, az * out, ax, az)
        edge = [G(-half + 2 * half * j / 12, 15 + 2.2 * (abs(-1 + j / 6)) ** 2, 0) for j in range(13)]
        k.pipe(con, edge, 0.9, 6)
        # The arms, from the ground well outside up to the ridge's end.
        k.pipe(con, [G(0, -1, 14), G(0, 9, 7), G(0, 16.4, -0.5)], [2.6, 2.0, 1.5], 6)
        k.pipe(con, [G(0, 15.6, 0.4), facing(0, 0, ax, az)(0, top + 0.4, 0)], 1.0, 6)
    for a in (-1, 1):
        for b in (-1, 1):
            k.pipe(con, [(a * (X + 5), -1, b * (Z + 5)), (a * X, 17.4, b * Z)], [2.2, 1.2], 6)
            k.pipe(con, [(a * X, 17.4, b * Z), (a * X * 0.5, 22, b * Z * 0.5), (0, top + 0.4, 0)], 0.8, 5)
    k.turned(con, [(4, top - 0.4), (4, top + 2), (0.2, top + 3)], 8)
    return k.node("seattle-center-arena", 6.0, 0.55, 10, broad=True)


def gas_works():
    # Gas Works Park: the rusted towers of a coal-gas plant shut in 1956, left standing on a green hill by Lake Union.
    k = Kit()
    rust, dark, pipe_ = mat("gas_rust", 0x7A4A34, 0.95), mat("gas_dark", 0x54382C, 0.95), mat("gas_pipe", 0x8E6248, 0.9)
    steel = mat("gas_rail", 0x4A3A32, 0.8, 0.2)
    towers = [(-4, -19, 3.4, 24), (4, -19, 3.4, 24), (-4, -8, 3.0, 21), (4, -8, 3.0, 21), (0, 4, 2.6, 17), (-3, 14, 2.0, 14), (4, 14, 2.0, 14), (0, 22, 1.7, 11)]
    for n_, (x, z, r, h) in enumerate(towers):
        m = rust if n_ % 2 else dark
        drum(k, m, x, z, [(r, 0), (r, h * 0.62), (r * 1.12, h * 0.63), (r * 1.12, h * 0.66), (r * 0.86, h * 0.68), (r * 0.86, h * 0.92), (r * 0.74, h * 0.955), (r * 0.42, h * 0.985), (r * 0.16, h), (r * 0.16, h + 1.0), (0.1, h + 1.05)], 18, 30)
        for y in (0.2, 0.42, 0.63):
            drum(k, pipe_, x, z, [(r + 0.02, h * y), (r + 0.16, h * y + 0.05), (r + 0.16, h * y + 0.3), (r + 0.02, h * y + 0.35)], 18, 60)
        # A gallery round it, and the ladder up.
        y = h * 0.66
        k.pipe(steel, [(x + math.cos(TAU * i / 14) * r * 1.3, y + 1.1, z + math.sin(TAU * i / 14) * r * 1.3) for i in range(15)], 0.05, 4)
        for i in range(14):
            a = TAU * i / 14
            k.pipe(steel, [(x + math.cos(a) * r * 1.3, y, z + math.sin(a) * r * 1.3), (x + math.cos(a) * r * 1.3, y + 1.1, z + math.sin(a) * r * 1.3)], 0.05, 4)
        drum(k, dark, x, z, [(r, y - 0.1), (r * 1.34, y - 0.1), (r * 1.34, y + 0.05), (r * 0.8, y + 0.05)], 14, 30)
        F = facing(x + r + 0.3, z, 1, 0)
        for s in (-0.25, 0.25):
            k.pipe(steel, [F(s, 0, 0), F(s, h * 0.9, 0)], 0.05, 4)
    for a, b, y in ((0, 1, 19), (2, 3, 17), (0, 2, 12), (1, 3, 14), (2, 4, 10), (4, 5, 9), (4, 6, 11), (5, 7, 7)):
        p, q = towers[a], towers[b]
        k.pipe(pipe_, [(p[0], y, p[1]), (mix(p[0], q[0], 0.5), y + 1.6, mix(p[1], q[1], 0.5)), (q[0], y, q[1])], 0.55, 7)
    for x, z, h in ((-8.5, -13, 18), (8.5, -13, 16), (-6, 4, 13)):
        k.pipe(pipe_, [(x, 0, z), (x, h, z), (x * 0.5, h + 1, z)], 0.45, 7)
    # The two stacks, the long pipes along the ground, a scaffold of pipes between the big towers.
    for x, z, h, r in ((0, -15.2, 33, 1.05), (0.4, -4.4, 26, 0.8), (-0.6, 9, 20, 0.7)):
        drum(k, pipe_, x, z, [(r, 0), (r, h - 0.4), (r * 1.18, h - 0.4), (r * 1.18, h), (r * 0.8, h)], 14, 30)
    for x, y, r in ((-7.4, 1.6, 0.5), (7.6, 2.2, 0.42)):
        k.pipe(pipe_, [(x, 0, -24), (x, y, -23), (x, y, 22), (x, 0, 23)], r, 7)
    for z in (-24, -13.5, -3):
        for y in (5, 9.5, 14):
            k.pipe(steel, [(-8, y, z), (8, y, z)], 0.12, 4)
        for x in (-8, 0, 8):
            k.pipe(steel, [(x, 0, z), (x, 15, z)], 0.14, 4)
        k.pipe(steel, [(-8, 5, z), (0, 9.5, z), (8, 14, z)], 0.09, 4)
    # The frames of concrete beside them.
    con = mat("gas_conc", 0xA8A294, 0.95)
    for i in range(5):
        for e in (-1, 1):
            k.box(con, (0.9, 6.4, 0.9), (14 + e * 2.6, 0, -18 + i * 7))
        k.box(con, (6.2, 0.9, 0.9), (14, 6.4, -18 + i * 7))
    return k.node("gas-works-park", 4.0, 0.5, 12)


BUILD = {
    "columbia-center": columbia_center, "smith-tower": smith_tower, "pike-place-market": pike_place_market, "seattle-central-library": central_library, "museum-of-pop-culture": mopop,
    "pacific-science-center": science_center, "seattle-great-wheel": great_wheel, "rainier-tower": rainier_tower, "glass-spheres": spheres, "seattle-football-stadium": football_stadium,
    "seattle-ballpark": ballpark, "king-street-station": king_street_station, "seattle-center-arena": seattle_arena, "gas-works-park": gas_works,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for key in ids or BUILD:
        reset()
        lib._mats.clear()
        export(os.path.join(out, key + ".glb"), [BUILD[key]()])

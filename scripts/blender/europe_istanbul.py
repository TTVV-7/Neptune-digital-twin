"""More of Istanbul for City Drive, as europe.py: the Süleymaniye mosque with its sultans' tombs, the Maiden's Tower.
  python europe_istanbul.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop, off, rubble  # noqa: E402
from europe_naples import prism  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_south import lead_dome, minaret  # noqa: E402
from europe_windsor import teeth  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, rail  # noqa: E402


# ------------------------------------------------------------------------ the Süleymaniye
def suleymaniye():
    # x south-east, the way it prays: the yard before the hall ( -57 ... -2 ), the hall ( -2 ... 57 ), the tombs behind.
    k = Kit()
    stone, trim, warm = mat("su_stone", 0xC3BEB1, 0.93), mat("su_trim", 0xD8D3C6, 0.9), mat("su_warm", 0xB4AD9D, 0.95)
    lead, eave = mat("su_lead", 0x8B9298, 0.7, 0.08), mat("su_eave", 0x6E7174, 0.8)
    dark, gold, red = mat("su_dark", 0x2B3036, 0.45, 0.2), mat("su_gold", 0xDDB140, 0.32, 0.5), mat("su_red", 0x9A6A5C, 0.9)
    lattice, paving = mat("su_lattice", 0x7C827F, 0.7), mat("su_paving", 0xBDB7AA, 0.95)
    cx = 27.0

    def windows(F, ss, y0, y1, half=0.72, tall=False):
        """Latticed lights with pointed heads (the lower ones square, behind bars)."""
        for s in ss:
            if tall:
                arched(k, trim, F, s, y0 - 0.2, y1 + 0.25, half + 0.24, 0.06, 8)
                arched(k, lattice, F, s, y0, y1, half, 0.12, 8)
                for i in range(int((y1 - y0 - half) / 0.62)):
                    for q in (-0.5, 0, 0.5):
                        y = y0 + 0.36 + i * 0.62
                        k.poly(dark, F(s + q * half - 0.15, y - 0.19, 0.16), F(s + q * half + 0.15, y - 0.19, 0.16), F(s + q * half + 0.15, y + 0.19, 0.16), F(s + q * half - 0.15, y + 0.19, 0.16))
            else:
                pane(k, trim, dark, F, s, y0, half, y1 - y0, 0.24, 0.05, False)

    # What it stands on: a step all round.
    cube(k, paving, -60, 60, -33, 33, -1.6, 0.35, 8)
    # ---- the hall: its walls to 17 m, the prayer wall's piers, windows in three rows.
    cube(k, stone, -2, 57, -27, 27, 0, 17, 4)
    k.poly(lead, (-2, 17.05, -27), (57, 17.05, -27), (57, 17.05, 27), (-2, 17.05, 27))
    F = facing(57, 0, 1, 0)
    for s in (-27, -17.4, -8, 8, 17.4, 27):
        cube(k, stone, 56, 59.4 if abs(s) < 20 else 58.6, s - 1.7, s + 1.7, 0, 18.4 if abs(s) > 12 else 21, 4)
    for s in (-22.2, -12.7, 0, 12.7, 22.2):
        windows(F, (s - 1.7, s + 1.7) if s else (-4.4, 0, 4.4), 2.0, 4.8, 0.8)
        windows(F, (s - 1.6, s + 1.6) if s else (-4.6, 0, 4.6), 7.0, 10.0, 0.8, True)
        windows(F, (s,) if s else (-4.6, 0, 4.6), 11.6, 15.2, 0.9, True)
    # Along each side: two storeys of arches between the great piers, an eave over them; a porch at either end.
    for e in (-1, 1):
        F = facing(cx, e * 27, 0, e)
        for x0, x1 in ((-2, 6.5), (47.5, 57)):
            cube(k, stone, x0, x1, *sorted((e * 26.5, e * 31.6)), 0, 17, 4)
            G = facing((x0 + x1) / 2, e * 31.6, 0, e)
            windows(G, (-2, 2), 2.0, 4.8, 0.75)
            windows(G, (-2, 2), 7.0, 10.0, 0.75, True)
            windows(G, (-2, 2), 11.8, 14.8, 0.75, True)
            k.cornice(trim, G, -(x1 - x0) / 2, (x1 - x0) / 2, [(0, 16.4), (0.5, 16.8), (0.5, 17.3), (0, 17.5)])
            lead_dome(k, lead, stone, dark, gold, (x0 + x1) / 2, e * 25.6, 4.4, 17.2, 22.6, 1.7, 8, None, 18, True, 8)
        for q in (-1, 1):
            # The great piers, taller than the walls, a little domed turret on each.
            x = cx + q * 14.4
            z0, z1 = sorted((e * 15.5, e * 32.4))
            cube(k, stone, x - 2.7, x + 2.7, z0, z1, 0, 27, 4)
            G = facing(x, e * 32.4, 0, e)
            k.cornice(trim, G, -2.7, 2.7, [(0, 26.3), (0.4, 26.6), (0.4, 27.1), (0, 27.3)])
            windows(G, (0,), 19, 21.6, 0.7, True)
            k.turned(trim, [(2.5, 27), (2.5, 30.2), (2.85, 30.5), (2.85, 30.9)], 8, (x, 0, e * 29.6), turn=math.pi / 8, angle=20)
            for i in range(8):
                arched(k, dark, around(TAU * i / 8, 2.5 * math.cos(math.pi / 8), 0, x, e * 29.6), 0, 27.9, 29.8, 0.42, 0.1, 6)
            lead_dome(k, lead, trim, dark, gold, x, e * 29.6, 2.7, 30.8, 33.4, 0, 0, None, 14, True)
            # The way in beside it: two tall arches up some steps.
            P = facing(cx + q * 19.0, e * 31.0, 0, e)
            for s in (-1, 1):
                k.arch(stone, P, s - 1, s + 1, 1.4, 12, s, 0.8, 7.2, 1.4, 1.0, 8, (0.22, 0.1), dark, rise=1.3)
            for i in range(4):
                k.box(paving, (4.4, 0.36, 3.4 - i * 0.7), (0, 0.3 + i * 0.32, 1.6 - i * 0.35), P)
            k.box(lead, (4.4, 0.4, 5), (0, 12, -2.2), P)
        A = facing(cx, e * 31.6, 0, e)
        w = 23.4 / 9
        for i in range(9):
            s = -11.7 + (i + 0.5) * w
            k.arch(trim if i % 2 else stone, A, s - w / 2, s + w / 2, 0.3, 6.6, s, w * 0.37, 3.6, 1.5, 0.8, 8, None, dark, rise=1.25)
            k.box(stone, (w, 1.3, 0.5), (s, 0.3, 0), A)
            for q in (0, 1):
                t = s + (q - 0.5) * w / 2
                k.arch(trim, A, t - w / 4, t + w / 4, 6.6, 10.4, t, w * 0.19, 8.8, 7.4, 0.5, 6, None, dark, rise=1.2)
        for i in range(10):
            k.column(red if i % 3 == 1 else trim, A, -11.7 + i * w, 0.12, 1.5, 4.2, 0.26, 8)
        k.box(stone, (23.4, 0.35, 5), (0, 10.4, -2.4), A)
        k.grid(eave, [[A(s, y, d) for s in (-11.9, -4, 4, 11.9)] for y, d in ((9.7, 2.5), (9.9, 2.6), (11.6, -1.2), (12.4, -4.6))], angle=20)
        for i in range(24):
            k.poly(eave, A(-11.6 + i, 9.75, 2.4), A(-11.45 + i, 9.75, 2.4), A(-11.45 + i, 10.3, 0.1), A(-11.6 + i, 10.3, 0.1))
        # Over it the wall of the aisle, its five domes, great and small by turns.
        windows(F, spread(-11, 11, 3.7), 12.9, 15.8, 0.8, True)
        k.cornice(trim, F, -11.7, 11.7, [(0, 16.4), (0.5, 16.8), (0.5, 17.3), (0, 17.5)])
        for dx, r in ((0, 4.7), (-9.0, 3.2), (9.0, 3.2)):
            lead_dome(k, lead, stone, dark, gold, cx + dx, e * 21.4, r, 17.2, 17.2 + r * 1.22, 1.5, 8, None, 18, True, 8)
        # The arch that carries the dome, a wall full of lights set back in it, steps up to its crown.
        T = facing(cx, e * 17, 0, e)
        k.arch(stone, T, -14.4, 14.4, 18, 38.4, 0, 11.6, 24.4, 18, 2.4, 22, (0.7, 0.25), None)
        B = facing(cx, e * 14.7, 0, e)
        wall(k, warm, B, -12, 12, 18, 37, 0, 4)
        windows(B, spread(-10.6, 10.6, 3.0), 19.4, 22.6, 0.85, True)
        windows(B, spread(-9.6, 9.6, 3.2), 24.6, 27.8, 0.85, True)
        windows(B, spread(-6.6, 6.6, 3.3), 29.6, 32.6, 0.8, True)
        k.poly(lead, T(-14.4, 38.45, 0.3), T(14.4, 38.45, 0.3), T(14.4, 38.45, -4), T(-14.4, 38.45, -4))
        for i in range(4):
            for q in (-1, 1):
                s0, s1 = sorted((q * (14.4 + i * 1.5), q * (12.9 + i * 1.5)))
                k.box(stone, (1.5, 38.4 - 3.0 * (i + 1) - 17, 2.4), ((s0 + s1) / 2, 17, -1.2), T)
    # The square under the dome.
    cube(k, stone, cx - 16.8, cx + 16.8, -14.6, 14.6, 17, 38.4, 4)
    k.poly(lead, (cx - 16.8, 38.45, -14.6), (cx + 16.8, 38.45, -14.6), (cx + 16.8, 38.45, 14.6), (cx - 16.8, 38.45, 14.6))
    # A half dome before and behind, two small ones leaning on each.
    for e in (-1, 1):
        a, x = (0 if e > 0 else math.pi), cx + e * 13.6
        k.turned(stone, [(14.0, 17), (14.0, 24.4)], 18, (x, 0, 0), a0=a - math.pi / 2, a1=a + math.pi / 2, angle=30)
        lead_dome(k, lead, stone, dark, gold, x, 0, 13.4, 24, 38.6, 3.6, 13, a, 44, seams=16)
        for q in (-1, 1):
            b = a + q * 0.86
            px, pz = x + math.cos(b) * 10.6, math.sin(b) * 10.6
            k.turned(stone, [(5.6, 17), (5.6, 20)], 14, (px, 0, pz), angle=30)
            lead_dome(k, lead, stone, dark, gold, px, pz, 5.4, 19.6, 26.2, 2.0, 9, None, 20, False, 8)
        for z in (-1, 1):
            # The weights on the four piers.
            tx, tz = cx + e * 15.2, z * 15.2
            k.turned(stone, [(3.0, 36), (3.0, 41.6), (3.35, 41.9), (3.35, 42.3)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
            for i in range(8):
                arched(k, warm, around(TAU * i / 8, 3.0 * math.cos(math.pi / 8), 0, tx, tz), 0, 38.8, 41.2, 0.66, 0.1, 6)
            lead_dome(k, lead, trim, dark, gold, tx, tz, 3.2, 42.2, 45.4, 0, 0, None, 16, True)
    # The dome: thirty two lights in its drum, little buttresses between them.
    lead_dome(k, lead, trim, dark, gold, cx, 0, 13.7, 38.2, 53.4, 4.4, 32, None, 40, True, 32)
    # ---- the yard: arcades round it under little domes, the great gate in the middle of its far side.
    for F, half in ((facing(-29.5, -29, 0, -1), 27.5), (facing(-29.5, 29, 0, 1), 27.5), (facing(-57, 0, -1, 0), 29)):
        wall(k, stone, F, -half, half, 0, 11.4, 0, 4)
        ss = [s for s in spread(-half + 2, half - 2, 4.6) if half < 28 or abs(s) > 6.4]
        windows(F, ss, 2.0, 4.8, 0.85)
        windows(F, ss, 6.6, 9.0, 0.75, True)
        k.cornice(trim, F, -half, half, [(0, 10.6), (0.55, 11.0), (0.55, 11.5), (0, 11.7)])
        for i in range(int(half * 2 / 1.1)):
            k.box(trim, (0.5, 0.7, 0.35), (-half + 0.6 + i * 1.1, 11.5, 0.1), F)
    for z0, z1 in ((-29, -22), (22, 29)):
        k.poly(lead, (-57, 11.5, z0), (-2, 11.5, z0), (-2, 11.5, z1), (-57, 11.5, z1))
        for i in range(8):
            lead_dome(k, lead, stone, dark, gold, -53.4 + i * 6.9, (z0 + z1) / 2, 2.9, 11.5, 14.8, 0.6, 0, None, 14, i % 2 == 0, 6)
    k.poly(lead, (-57, 11.5, -22), (-50, 11.5, -22), (-50, 11.5, 22), (-57, 11.5, 22))
    for z in (-17.4, -10.6, 10.6, 17.4):
        lead_dome(k, lead, stone, dark, gold, -53.4, z, 2.9, 11.5, 14.8, 0.6, 0, None, 14, False, 6)
    cube(k, stone, -9, -2, -22, 22, 13, 15.6, 5)
    for i in range(5):
        lead_dome(k, lead, stone, dark, gold, -5.6, -17.6 + i * 8.8, 3.6 if i == 2 else 3.0, 15.6, 20.4 if i == 2 else 19, 0.8, 0, None, 16, True, 6)
    for G, half, n, y in ((facing(-29.5, -22, 0, 1), 20.5, 6, 11.4), (facing(-29.5, 22, 0, -1), 20.5, 6, 11.4), (facing(-50, 0, 1, 0), 22, 6, 11.4), (facing(-9, 0, -1, 0), 22, 5, 13.4)):
        w = half / n
        for i in range(n):
            s = -half + (2 * i + 1) * w
            k.arch(stone, G, s - w, s + w, 0.3, y, s, w * 0.8, y * 0.5, 0.3, 0.8, 10, (0.5, 0.12), dark, rise=1.15)
            k.column(red if i % 2 else trim, G, s - w, 0.1, 0.3, y * 0.52, 0.42, 10)
    k.poly(paving, (-50, 0.4, -22), (-9, 0.4, -22), (-9, 0.4, 22), (-50, 0.4, 22))
    cube(k, trim, -32, -26, -4, 4, 0.4, 3.6, 4)
    k.box(lead, (7, 0.4, 9), (-29, 3.6, 0))
    # The gate: three storeys of windows either side of a deep niche.
    cube(k, trim, -58.8, -50.6, -6.2, 6.2, 0, 18.6, 4)
    F = facing(-58.8, 0, -1, 0)
    k.poly(dark, F(-1.5, 0.3, 0.1), F(1.5, 0.3, 0.1), F(1.5, 4.6, 0.1), F(-1.5, 4.6, 0.1))
    arched(k, warm, F, 0, 0.3, 12.4, 2.6, 0.05, 12)
    hoop(k, stone, F, 0, 9.8, 2.6, 0.5, 0, 0.3, 14)
    for s in (-4.4, 4.4):
        for y in (2.0, 6.2, 10.4, 14.2):
            windows(F, (s,), y, y + 2.4, 0.7, y > 10)
    windows(F, (-1.4, 1.4), 14.2, 16.6, 0.6, True)
    for ax, G, half in onto(-58.8, -50.6, -6.2, 6.2):
        k.cornice(trim, G, -half, half, [(0, 17.7), (0.6, 18.2), (0.6, 18.8), (0, 19)])
        for i in range(int(half * 2 / 1.2)):
            k.box(trim, (0.55, 1.0, 0.35), (-half + 0.6 + i * 1.2, 18.8, 0), G)
    for i in range(3):
        k.box(paving, (0.9, 0.36 * (3 - i), 9 + i * 1.4), (-59.4 - i * 0.8, -0.3, 0))
    # The minarets: the two by the hall 76 m high with three balconies, the two at the far corners lower, with two.
    for e in (-1, 1):
        minaret(k, stone, trim, lead, gold, -3.4, e * 30.2, 18, 76, 2.35, [0.38, 0.58, 0.78], 16, 0.16)
        minaret(k, stone, trim, lead, gold, -56.2, e * 30.2, 13, 56, 2.0, [0.5, 0.76], 14, 0.18)
    # ---- behind the hall: Süleyman's tomb in its ring of columns, Hürrem's smaller one.
    for x, z, r, out, h in ((84.3, -0.6, 6.0, 8.7, 11.4), (106.3, -19.7, 5.6, 0, 10.4)):
        k.turned(stone, [(r, -1), (r, h)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(paving, [((out or r + 1) + 0.6, -1.5), ((out or r + 1) + 0.6, 0.6), (r, 0.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            windows(G, (-1.0, 1.0), 1.8, 4.2, 0.55)
            windows(G, (-1.0, 1.0), h - 4.2, h - 1.8, 0.55, True)
            k.cornice(trim, G, -r * 0.39, r * 0.39, [(0, h - 0.6), (0.4, h - 0.2), (0.4, h + 0.4), (0, h + 0.6)])
            if out:
                P = around(TAU * i / 8, out * math.cos(math.pi / 8), 0, x, z)
                w = out * math.sin(math.pi / 8)
                for q in (-1, -0.33, 0.33):
                    k.column(trim, P, q * w, -0.1, 0.6, 4.4, 0.24, 8)
                k.box(trim, (w * 2, 0.7, 0.5), (0, 4.4, -0.1), P)
                k.grid(lead, [[P(-w * 1.08, 5.0, 0.8), P(w * 1.08, 5.0, 0.8)], [P(-r * 0.4, 6.6, -(out - r) * 0.95), P(r * 0.4, 6.6, -(out - r) * 0.95)]], angle=20)
        lead_dome(k, lead, trim, dark, gold, x, z, r * 0.97, h + 0.4, h + r * 0.95, 0.4, 0, None, 24, True, 16)
    return k.node("suleymaniye", 7.0, 0.5, 10)


# ------------------------------------------------------------------------ the Maiden's Tower on its rock
def maidens_tower():
    # x east to the Asian shore, z south; y = 0 is the water. The white rooms to the east, the little fort behind them.
    k = Kit()
    rnd = random.Random(5)
    stone, rough, pale = mat("mt_stone", 0xB79F7E, 0.95), mat("mt_rough", 0xA48B6B, 0.96), mat("mt_pale", 0xC9B594, 0.94)
    white, cream, tile = mat("mt_white", 0xEFEBE0, 0.88), mat("mt_cream", 0xDCD3BF, 0.9), mat("mt_tile", 0xA4553D, 0.9)
    lead, iron, dark = mat("mt_lead", 0x565A60, 0.6, 0.15), mat("mt_iron", 0x33363A, 0.6, 0.3), mat("mt_dark", 0x2A2E33, 0.4, 0.2)
    gold, wood, red = mat("mt_gold", 0xDDB140, 0.3, 0.5), mat("mt_wood", 0x6B4630, 0.85), mat("mt_red", 0xC4262C, 0.75)
    rock, quay = mat("mt_rock", 0x5D5A50, 0.97), mat("mt_quay", 0xBDB6A8, 0.94)
    S, C = math.sin(math.radians(82)), math.cos(math.radians(82))

    def own(e, n):
        e, n = e + 6, n - 3
        return (e * S + n * C, e * C - n * S)

    ring = [own(*p) for p in ((-19.5, 17), (-7, 21), (7, 20.5), (16.5, 4), (19, -12), (3, -17), (-14, -18), (-20.5, -14))]
    ring = ring if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) > 0 else ring[::-1]
    prism(k, quay, ring, -3, 1.5, 0, 4)
    k.poly(quay, *[(x, 1.5, z) for x, z in ring])
    mx, mz = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    # The rocks it's heaped on, all round the quay's foot, a spit of them to the north.
    spots = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        for i in range(int(L / 1.25)):
            t = (i + rnd.random()) / (L / 1.25)
            x, z = mix(a[0], b[0], t), mix(a[1], b[1], t)
            q = math.hypot(x - mx, z - mz)
            o = rnd.uniform(0.2, 2.2)
            spots.append((x + (x - mx) / q * o, z + (z - mz) / q * o, rnd.uniform(0.7, 1.3) * (1.15 - o * 0.2)))
    bx, bz = own(-3, 20.5)
    for i in range(26):
        spots.append((bx + rnd.uniform(-3.5, 3.5), bz - rnd.uniform(0, 7), rnd.uniform(0.6, 1.3)))
    for x, z, r in spots:
        k.ball(rock, r, (x, rnd.uniform(-0.25, 0.3), z), (1.25, 0.72, 1.0), 6, 4, 20)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        for i in range(int(L / 2.6)):
            t = (i + 0.5) / int(L / 2.6)
            x, z = mix(a[0], b[0], t), mix(a[1], b[1], t)
            q = math.hypot(x - mx, z - mz)
            k.box(white, (0.55, 0.75, 0.55), (x - (x - mx) / q * 0.5, 1.5, z - (z - mz) / q * 0.5))
    # ---- the fort: rough stone, battlements, its yard's roof.
    cube(k, stone, -10.5, 4.6, -9.5, 9.6, 1.4, 7.6, 3)
    for n, F, half in onto(-10.5, 4.6, -9.5, 9.6):
        rubble(k, (rough, pale), F, -half, half, 1.6, 7.4, rnd, 0.4)
        k.cornice(pale, F, -half, half, [(0, 7.0), (0.18, 7.1), (0.18, 7.35), (0, 7.45)])
        teeth(k, stone, F, half, 7.6, 0, 1.5, 0.75, 1.05, 0.6)
        for s in spread(-half + 1.5, half - 1.5, 5.2):
            arched(k, dark, F, s, 2.6, 4.2, 0.55, 0.09, 8)
            hoop(k, pale, F, s, 3.65, 0.55, 0.3, 0.02, 0.14, 8)
    # ---- the white rooms before it: a low red roof, brown shutters, a porch with a gable in the middle.
    cube(k, white, 4.6, 10.4, -9.4, 9.8, 1.4, 4.9, 3)
    k.grid(tile, [[(x, y, z) for z in (-9.9, -5, 0, 5, 10.3)] for x, y in ((11.1, 4.7), (11.1, 4.95), (4.5, 7.3))], angle=20)
    for z in (-9.9, 10.3):
        k.poly(white, (11.0, 4.85, z * 0.99), (4.5, 7.2, z * 0.99), (4.5, 4.7, z * 0.99))
    for i in range(30):
        z = -9.6 + i * 0.67
        k.pipe(tile, [(11.1, 5.05, z), (4.6, 7.38, z)], 0.09, 4, caps=False)
    F = facing(10.4, 0.2, 1, 0)
    for s in (-7.9, -6.1, -4.3, 4.3, 6.1, 7.9):
        pane(k, cream, dark, F, s, 2.35, 0.5, 1.6, 0.14, 0.05, True)
        for e in (-1, 1):
            k.box(wood, (0.42, 1.6, 0.08), (s + e * 0.78, 2.35, 0.08), F)
    for e in (-1, 1):
        k.column(white, F, e * 1.7, 1.5, 1.5, 4.7, 0.2, 10)
    pitched(k, tile, 9.4, 12.6, -2.6, 2.2, 4.9, 6.5, "x")
    k.poly(white, (12.1, 4.75, -2.3), (12.1, 4.75, 1.9), (12.1, 6.3, -0.2))
    k.box(white, (2.2, 0.3, 4.4), (11.3, 4.55, -0.2))
    k.poly(dark, F(-0.9, 1.5, 0.08), F(0.9, 1.5, 0.08), F(0.9, 4.1, 0.08), F(-0.9, 4.1, 0.08))
    for z, e in ((-9.4, -1), (9.8, 1)):
        G = facing(7.5, z, 0, e)
        for s in (-1.4, 1.4):
            pane(k, cream, dark, G, s, 2.35, 0.5, 1.6, 0.14, 0.05, True)
    # ---- the tower: a square shaft of stone, its corners cut, flaring to a white gallery.
    tx, tz, r = -0.4, 5.0, 4.2
    eight = lambda q, cut: [(tx + a * q, tz + b * q) for a, b in ((1, -cut), (1, cut), (cut, 1), (-cut, 1), (-1, cut), (-1, -cut), (-cut, -1), (cut, -1))]  # noqa: E731
    rows = [[(x, y, z) for x, z in eight(q, c)] for q, c, y in ((r, 0.86, 1.4), (r, 0.86, 7), (r * 0.985, 0.84, 12), (r * 0.97, 0.8, 15.2))]
    k.grid(stone, rows, True, 20)
    for i, (nx, nz) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        F = facing(tx + nx * r * 0.985, tz + nz * r * 0.985, nx, nz)
        rubble(k, (rough, pale), off(F, 0, 0, 0.03), -3.2, 3.2, 7.8, 15.0, rnd, 0.42)
        for y in (9.0, 12.6):
            arched(k, dark, F, 0.4, y, y + 1.3, 0.32, 0.14, 6)
            hoop(k, pale, F, 0.4, y + 0.98, 0.32, 0.22, 0.06, 0.2, 8)
        k.box(pale, (6.9, 0.3, 0.3), (0, 11.2, 0), F)
    k.grid(cream, [[(x, y, z) for x, z in eight(q, c)] for q, c, y in ((r * 0.97, 0.8, 15.2), (r * 1.1, 0.62, 16.1), (r * 1.36, 0.43, 17.2), (r * 1.36, 0.43, 17.6))], True, 30)
    k.poly(cream, *[(x, 17.6, z) for x, z in eight(r * 1.36, 0.43)])
    for i in range(8):
        G = around(TAU * i / 8, r * 1.32, 0, tx, tz)
        w = r * 1.32 * math.tan(math.pi / 8)
        for y in (17.75, 18.6):
            k.pipe(iron, [G(-w, y), G(w, y)], 0.06, 4)
        for j in range(11):
            k.pipe(iron, [G(mix(-w, w, j / 10), 17.6), G(mix(-w, w, j / 10), 18.6)], 0.07 if j % 10 == 0 else 0.035, 4, caps=False)
        # The white room: a tall window to every side.
        H = around(TAU * i / 8, 3.35, 0, tx, tz)
        w = 3.35 * math.tan(math.pi / 8)
        wall(k, white, H, -w, w, 17.6, 21.6, 0, 3)
        pane(k, cream, dark, H, 0, 18.3, 0.62, 2.2, 0.16, 0.05, True)
        for e in (-1, 1):
            k.box(cream, (0.24, 3.8, 0.14), (e * (w - 0.1), 17.6, 0.05), H)
        k.cornice(white, H, -w * 1.06, w * 1.06, [(0, 21.2), (0.35, 21.5), (0.35, 21.85), (0, 22.0)])
    # Its lead cap like a bell, a second little gallery, the white mast with the flag and a gilded tip.
    k.turned(lead, [(3.75, 21.95), (3.6, 22.5), (3.3, 23.5), (2.75, 24.5), (2.0, 25.3), (1.55, 25.8), (1.5, 26.1)], 24, (tx, 0, tz), angle=40)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(lead, [(tx + math.cos(a) * q, y, tz + math.sin(a) * q) for q, y in ((3.63, 22.5), (3.33, 23.5), (2.78, 24.5), (2.03, 25.3))], 0.07, 3, caps=False)
    k.turned(iron, [(1.5, 26.0), (2.05, 26.4), (2.05, 26.6), (0.1, 26.6)], 12, (tx, 0, tz), angle=30)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(iron, [(tx + math.cos(a) * 1.95, 26.6, tz + math.sin(a) * 1.95), (tx + math.cos(a) * 1.95, 27.5, tz + math.sin(a) * 1.95)], 0.045, 4, caps=False)
    k.turned(iron, [(2.0, 27.42), (2.0, 27.54), (1.9, 27.54)], 12, (tx, 0, tz))
    k.turned(white, [(0.6, 26.6), (0.5, 28.2), (0.2, 28.6), (0.16, 36.5)], 10, (tx, 0, tz), angle=30)
    k.turned(gold, [(0.2, 36.5), (0.55, 37.0), (0.5, 37.6), (0.16, 38.0), (0.36, 38.5), (0.1, 39.0), (0.22, 39.5), (0.03, 41.0)], 10, (tx, 0, tz), angle=50)
    flag = [[(tx + 0.2 + i * 0.55, y + 0.05 * math.sin(i * 1.4), tz + 0.22 * math.sin(i * 1.5) + i * 0.12) for i in range(6)] for y in (33.4, 35.4)]
    k.grid(red, flag, angle=60)
    k.grid(red, [[(a, b, c - 0.03) for a, b, c in row[::-1]] for row in flag], angle=60)
    # The beacon at the north end: a stout cone, white and red.
    for y0, y1, m in ((1.4, 3.0, white), (3.0, 4.6, red), (4.6, 6.4, white)):
        q = lambda y: mix(1.9, 1.05, (y - 1.4) / 5)  # noqa: E731
        k.turned(m, [(q(y0), y0), (q(y1), y1)], 14, (bx, 0, bz), angle=30)
    k.turned(white, [(1.05, 6.4), (1.25, 6.5), (1.25, 6.7), (0.3, 6.7), (0.28, 7.6), (0.02, 7.8)], 12, (bx, 0, bz), angle=30)
    return k.node("maidens-tower", 5.0, 0.5, 14, ground=False)


BUILD = {"suleymaniye": suleymaniye, "maidens-tower": maidens_tower}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

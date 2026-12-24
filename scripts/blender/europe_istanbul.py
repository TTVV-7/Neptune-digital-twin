"""More of Istanbul for City Drive, as europe.py: the Süleymaniye mosque with its sultans' tombs, the Maiden's Tower, the mosque at Ortaköy.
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


# ------------------------------------------------------------------------ the mosque at Ortaköy
def ortakoy():
    # x south-east over the water: the hall ( 21 m square ), the sultan's two-storey pavilion behind it with its wings, two minarets.
    k = Kit()
    stone, trim, panel = mat("ok_stone", 0xDED4C2, 0.93), mat("ok_trim", 0xECE4D5, 0.9), mat("ok_panel", 0xCFC2AC, 0.94)
    lead, dark, gold = mat("ok_lead", 0x8E979E, 0.65, 0.1), mat("ok_dark", 0x2A3138, 0.4, 0.2), mat("ok_gold", 0xDDB140, 0.32, 0.5)
    lattice, paving, iron = mat("ok_lattice", 0xB9B2A2, 0.8), mat("ok_paving", 0xC4BCAE, 0.95), mat("ok_iron", 0x2E3134, 0.6, 0.4)
    W = 10.55

    def pillar(F, s, d, y0, y1, r):
        """A round shaft half in the wall, its foot, a leafy capital."""
        k.turned(trim, [(r * 1.5, y0), (r * 1.5, y0 + r * 0.8), (r * 1.15, y0 + r * 1.1), (r, y0 + r * 1.5), (r * 0.94, mix(y0, y1, 0.5)), (r * 0.86, y1 - r * 2.4), (r * 1.05, y1 - r * 2.2), (r * 1.55, y1 - r * 0.4), (r * 1.6, y1)], 10, F(s, 0, d), angle=30)

    def tall(F, s, y0, y1, half, bars=2, d=0.0):
        """An arched window in a moulded frame, its iron bars."""
        arched(k, dark, F, s, y0, y1, half, d + 0.1, 10)
        hoop(k, trim, F, s, y1 - half, half, 0.3, d, d + 0.32, 10)
        for e in (-1, 1):
            k.box(trim, (0.3, y1 - half - y0, 0.32), (s + e * (half + 0.15), y0, d + 0.16), F)
        k.box(trim, (2 * half + 1.0, 0.28, 0.5), (s, y0 - 0.28, d + 0.25), F)
        for i in range(1, bars + 1):
            k.box(trim, (0.09, y1 - y0 - half * 0.25, 0.1), (s - half + 2 * half * i / (bars + 1), y0, d + 0.12), F)
        for j in range(1, 5):
            y = mix(y0, y1 - half, j / 4)
            k.box(trim, (2 * half, 0.08, 0.1), (s, y, d + 0.12), F)

    def pierced(F, s, y0, y1, half):
        """The lower lights: a stone lattice of circles behind the arch."""
        arched(k, dark, F, s, y0, y1, half, 0.08, 10)
        hoop(k, trim, F, s, y1 - half, half, 0.26, 0, 0.3, 10)
        for e in (-1, 1):
            k.box(trim, (0.26, y1 - half - y0, 0.3), (s + e * (half + 0.13), y0, 0.15), F)
        n = max(2, round((y1 - y0 - half * 0.4) / (half * 0.94)))
        for j in range(n):
            for e in (-1, 1):
                y, r = y0 + half * 0.5 + j * half * 0.94, half * 0.45
                at = [[F(s + e * half * 0.48 + q * math.cos(TAU * i / 10), y + q * math.sin(TAU * i / 10), 0.13) for i in range(10)] for q in (r, r * 0.68)]
                k.grid(lattice, at, True, 20)

    def curve(s, half, rise, y):
        """The great arch over a front: level at its ends, its middle `rise` m higher."""
        return y + rise * math.cos(math.pi / 2 * min(1, abs(s) / half)) ** 0.8 if abs(s) < half else y

    # ---- what it stands on.
    cube(k, paving, -31.2, 12.4, -19.2, 19.2, -5, 0.3, 6)
    # ---- the hall's four fronts.
    for F, open_ in ((facing(W, 0, 1, 0), True), (facing(0, W, 0, 1), True), (facing(0, -W, 0, -1), True), (facing(-W, 0, -1, 0), False)):
        wall(k, stone, F, -W, W, -0.4, 17.6, 0, 3)
        top = 17.6
        ss = [-7.8 + 15.6 * i / 16 for i in range(17)]
        crest = [curve(s, 7.8, 4.1, top) for s in ss]
        k.grid(stone, [[F(s, top, 0) for s in ss], [F(s, y, 0) for s, y in zip(ss, crest)]], angle=20)
        for (a0, b0, a1, b1), m in (((0, 0.0, 0.55, 0.2), trim), ((0.55, 0.2, 0.75, 0.62), trim), ((0.75, 0.62, 0.75, 1.0), trim), ((0.75, 1.0, -0.4, 1.12), trim)):
            k.grid(m, [[F(s, y + b0, a0) for s, y in zip(ss, crest)], [F(s, y + b1, a1) for s, y in zip(ss, crest)]], angle=20)
        # (The barrel of lead behind each arch, back to the dome.)
        k.grid(lead, [[F(s, y + 1.1, -0.4) for s, y in zip(ss, crest)], [F(s * 0.92, y * 0.98 + 0.5, -4.6) for s, y in zip(ss, crest)]], angle=30)
        if not open_:
            for s in (-4.6, 0, 4.6):
                tall(F, s, 12.0, 16.2, 1.0)
            continue
        # A plinth; the lower order: three pierced lights between flat piers; a full moulding between the floors.
        k.cornice(trim, F, -W, W, [(0.5, -0.4), (0.5, 1.0), (0.3, 1.2), (0, 1.3)])
        for s in (-4.5, 0, 4.5):
            pierced(F, s, 2.3, 6.3, 1.0)
            k.box(panel, (2.9, 0.12, 0.22), (s, 6.9, 0.1), F)
        for s in (-6.75, -2.25, 2.25, 6.75):
            k.box(trim, (1.15, 6.5, 0.34), (s, 1.2, 0.17), F)
            k.box(panel, (0.6, 4.4, 0.06), (s, 2.2, 0.36), F)
        k.cornice(trim, F, -W, W, [(0, 7.5), (0.42, 7.7), (0.42, 8.1), (0.75, 8.4), (0.75, 8.7), (0, 8.9)])
        # The upper one: three tall lights between round columns, a moulding that goes up over the middle as the arch.
        for s in (-4.5, 0, 4.5):
            tall(F, s, 9.9, 15.2, 1.15)
        for s in (-7.15, -6.35, -2.25, 2.25, 6.35, 7.15):
            k.box(trim, (0.95, 0.9, 0.95), (s, 8.9, 0.4), F)
            pillar(F, s, 0.5, 9.8, 16.2, 0.33)
        k.cornice(trim, F, -7.7, 7.7, [(0, 16.2), (0.85, 16.4), (0.85, 16.75), (1.05, 17.0), (1.05, 17.3), (0, 17.5)])
        # In the field under the arch: a rayed shell and two swags.
        for i in range(9):
            a = math.pi * (i + 0.5) / 9
            k.pipe(trim, [F(0.5 * math.cos(a), 18.2 + 0.4 * math.sin(a), 0.1), F(1.7 * math.cos(a), 18.2 + 1.8 * math.sin(a), 0.16)], [0.08, 0.2], 5)
        for e in (-1, 1):
            k.pipe(trim, [F(e * (2.0 + 0.8 * i), 19.3 - 0.35 * i - 0.5 * math.sin(math.pi * i / 4), 0.1) for i in range(5)], 0.16, 5)
    # ---- the piers at the corners, each with its own turret.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * 9.75, b * 9.75
            cube(k, stone, x - 1.75, x + 1.75, z - 1.75, z + 1.75, -0.4, 19.2, 3)
            for G in (facing(x + a * 1.75, z, a, 0), facing(x, z + b * 1.75, 0, b)):
                for y0, y1 in ((2.4, 6.6), (10.2, 15.6)):
                    k.box(trim, (2.3, y1 - y0 + 0.5, 0.12), (0, y0 - 0.25, 0.06), G)
                    arched(k, panel, G, 0, y0, y1, 0.78, 0.15, 8)
                    hoop(k, trim, G, 0, y1 - 0.78, 0.78, 0.2, 0.12, 0.3, 8)
                    k.ball(trim, 0.4, G(0, y1 - 1.0, 0.2), segs=8, rings=5)
                for prof in ([(0, 7.5), (0.42, 7.7), (0.42, 8.1), (0.75, 8.4), (0.75, 8.7), (0, 8.9)], [(0, 16.2), (0.4, 16.4), (0.4, 16.9), (0, 17.1)], [(0, 18.3), (0.35, 18.5), (0.6, 18.9), (0.6, 19.3), (0, 19.4)]):
                    k.cornice(trim, G, -1.75, 1.75, prof)
                k.cornice(trim, G, -1.75, 1.75, [(0.3, -0.4), (0.3, 1.0), (0, 1.3)])
            k.turned(stone, [(1.5, 19.3), (1.5, 19.9), (1.15, 20.2), (1.15, 22.2), (1.5, 22.5), (1.5, 22.8)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(8):
                arched(k, dark if i % 2 == 0 else panel, around(TAU * i / 8, 1.15 * math.cos(math.pi / 8), 0, x, z), 0, 20.4, 22.0, 0.3, 0.07, 6)
            k.turned(trim, [(1.45, 22.8), (1.5, 23.4), (1.1, 24.2), (0.4, 24.8), (0.16, 25.3), (0.24, 25.6), (0.02, 26.3)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
    # ---- the roof, the drum, the ribbed dome.
    k.poly(lead, (-W, 17.7, -W), (W, 17.7, -W), (W, 17.7, W), (-W, 17.7, W))
    k.turned(stone, [(8.6, 17.6), (8.6, 20.4), (8.9, 20.6), (8.9, 21.0), (8.5, 21.1)], 32, angle=20)
    lead_dome(k, lead, trim, dark, gold, 0, 0, 8.3, 21.0, 29.0, 0, 0, None, 32, True, 16)

    # ---- the pavilion: two floors of windows, a rail on its roof.
    H = 10.6

    def floors(F, half, n, w=0.72, base=True):
        k.cornice(trim, F, -half, half, [(0.4, -0.4), (0.4, 0.9), (0, 1.2)])
        k.cornice(trim, F, -half, half, [(0, 5.3), (0.3, 5.5), (0.3, 5.8), (0, 6.0)])
        k.cornice(trim, F, -half, half, [(0, H - 0.9), (0.35, H - 0.7), (0.35, H - 0.4), (0.7, H - 0.2), (0.7, H + 0.1), (0, H + 0.2)])
        for s in (-half + 0.4, half - 0.4):
            k.box(trim, (0.8, H - 1.6, 0.24), (s, 0.8, 0.12), F)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            tall(F, s, 1.9, 4.6, w, 1)
            pane(k, trim, dark, F, s, 6.7, w, 2.4, 0.24, 0.08)
            k.poly(trim, F(s - w - 0.4, 9.35, 0.3), F(s + w + 0.4, 9.35, 0.3), F(s, 9.85, 0.3))
        k.box(trim, (2 * half, 0.22, 0.4), (0, H + 1.1, -0.2), F)
        m = max(2, round(2 * half / 0.62))
        for i in range(m):
            k.box(trim, (0.2, 0.9, 0.22), (mix(-half, half, (i + 0.5) / m), H + 0.2, -0.2), F)

    cube(k, stone, -20.2, -W, -14.9, 14.7, -0.4, H, 4)
    cube(k, stone, -16.5, -W, -17.8, 17.5, -0.4, H, 4)
    for e in (-1, 1):
        cube(k, stone, -30.0, -16.4, *sorted((e * 7.4, e * 17.7)), -0.4, H, 4)
        floors(facing(-23.2, e * 17.7, 0, e), 6.8, 4)
        floors(facing(-30.0, e * 12.55, -1, 0), 5.15, 3)
        floors(facing(-25.1, e * 7.4, 0, -e), 4.9, 3)
        floors(facing(-13.5, e * 17.6, 0, e), 2.9, 2)
        floors(facing(-W, e * 14.7, 1, 0), 3.0, 2)
        k.box(lead, (12.6, 0.8, 9.2), (-23.2, H, e * 12.55))
        # The minaret: a foot of its own on the pavilion's roof, a fluted shaft, one balcony on leaves, a stone cap.
        x, z = -13.2, e * 13.0
        cube(k, stone, x - 1.9, x + 1.9, z - 1.9, z + 1.9, H, 14.4, 2)
        for G in (facing(x + 1.9, z, 1, 0), facing(x - 1.9, z, -1, 0), facing(x, z + 1.9, 0, 1), facing(x, z - 1.9, 0, -1)):
            k.cornice(trim, G, -1.9, 1.9, [(0, 13.6), (0.3, 13.8), (0.3, 14.2), (0, 14.5)])
            k.box(panel, (2.2, 1.7, 0.08), (0, 11.5, 0.03), G)
        n = 20
        shaft = lambda y, r: [(x + r * (1 if i % 2 else 0.93) * math.cos(TAU * i / n), y, z + r * (1 if i % 2 else 0.93) * math.sin(TAU * i / n)) for i in range(n)]  # noqa: E731,B023
        k.turned(trim, [(1.9, 14.4), (1.9, 14.8), (1.5, 15.2), (1.65, 15.6), (1.3, 16.1)], 16, (x, 0, z), angle=30)
        k.grid(stone, [shaft(y, r) for y, r in ((16.0, 1.24), (18, 1.22), (21, 1.19), (24, 1.16), (27, 1.13), (29.6, 1.1))], True, 25)
        k.turned(trim, [(1.12, 29.4), (1.25, 29.6), (1.2, 30.0), (1.5, 30.6), (2.0, 31.6), (2.1, 31.8), (2.1, 32.9), (1.98, 32.9), (1.98, 31.9), (0.9, 31.9)], 16, (x, 0, z), angle=30)
        for i in range(12):
            F = around(TAU * i / 12, 1.3, 0, x, z)
            k.pipe(trim, [F(0, 29.9, 0), F(0, 31.0, 0.5), F(0, 31.2, 0.85)], [0.18, 0.24, 0.12], 4)
        k.grid(stone, [shaft(y, r) for y, r in ((31.8, 0.98), (33.6, 0.96), (35.6, 0.94), (37.4, 0.92))], True, 25)
        k.turned(trim, [(0.92, 37.2), (1.3, 37.5), (1.3, 37.9), (1.0, 38.0), (1.02, 38.8), (0.72, 40.4), (0.4, 42.2), (0.16, 43.6), (0.05, 43.8)], 12, (x, 0, z), angle=30)
        k.pipe(gold, [(x, 43.6, z), (x, 45.8, z)], 0.07, 4)
        for y, r in ((44.1, 0.24), (44.7, 0.17)):
            k.ball(gold, r, (x, y, z), segs=6, rings=4)
    # Its own front between the wings: steps, a porch on four columns, tall windows.
    F = facing(-20.2, 0, -1, 0)
    floors(F, 7.4, 5)
    for i in range(5):
        k.box(paving, (7.4 - i * 0.3, 0.26, 4.0 - i * 0.6), (0, 0.26 * i, 2.0 - i * 0.3), F)
    for s in (-2.6, -1.1, 1.1, 2.6):
        pillar(F, s, 1.9, 1.3, 5.2, 0.24)
    k.box(trim, (6.4, 0.7, 2.6), (0, 5.2, 1.2), F)
    k.box(lead, (12.4, 0.8, 14.0), (-15.0, H, 0))
    # ---- a rail of iron round the point, over the water.
    for F, half in ((facing(12.2, 0, 1, 0), 19.0), (facing(-9.4, 19.0, 0, 1), 21.4)):
        for y in (0.7, 1.25):
            k.pipe(iron, [F(-half, y, 0), F(half, y, 0)], 0.05, 4)
        for s in spread(-half, half, 1.6):
            k.pipe(iron, [F(s, 0.3, 0), F(s, 1.4, 0)], 0.05, 4)
    return k.node("ortakoy", reach=6.0, floor=0.45)


BUILD = {"suleymaniye": suleymaniye, "maidens-tower": maidens_tower, "ortakoy": ortakoy}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

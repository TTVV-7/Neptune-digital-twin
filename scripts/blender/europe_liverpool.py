"""Liverpool for City Drive, as europe.py: the Three Graces on the Pier Head (the Royal Liver Building, the Cunard Building, the Port of
Liverpool Building), the two cathedrals, St George's Hall and the Albert Dock's warehouses.
  python europe_liverpool.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_dresden import horse, hoop, pil  # noqa: E402
from europe_flanders import crocket, cube, gallery, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, lion, upright  # noqa: E402
from europe_iceland import lancet as tall  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, statue, temple_front  # noqa: E402


def glass(k, dark, trim, F, s, y, w, h, d=0.04, sill=True):
    """The least a window can be: its glass and a sill, 8 triangles."""
    k.poly(dark, F(s - w, y, d), F(s + w, y, d), F(s + w, y + h, d), F(s - w, y + h, d))
    if sill:
        ledge(k, trim, F, s - w - 0.15, s + w + 0.15, y - 0.25, 0.25, 0, 0.28)


def trio(k, dark, trim, F, s, y, w, h, d=0.04):
    """Three lights side by side under one lintel, w half of all of it."""
    glass(k, dark, trim, F, s, y, w, h, d)
    for q in (-w * 0.42, w * 0.42):
        upright(k, trim, F, s + q, y, y + h, 0.28, d, 0.2)
    ledge(k, trim, F, s - w - 0.2, s + w + 0.2, y + h, 0.3, 0, 0.22)


def cornice(k, m, F, a, b, y, t, d, teeth=0.0):
    """A cornice in three steps, brackets under it `teeth` apart."""
    for q, h, o in ((0, 0.3, 0.35), (0.3, 0.35, 0.7), (0.62, 0.38, 1.0)):
        ledge(k, m, F, a - d * o, b + d * o, y + t * q, t * h, 0, d * o)
    if teeth:
        for s in spread(a + 0.4, b - 0.4, teeth):
            upright(k, m, F, s, y - t * 0.2, y + t * 0.62, 0.4, 0, d * 0.85)


def liver_bird(k, m, at, tall, turn=0.0):
    """A long-necked bird with its wings held up."""
    x, y, z = at
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v, w: (x + (u * c - w * s) * tall, y + v * tall, z + (u * s + w * c) * tall)
    k.ball(m, tall * 0.17, P(-0.02, 0.36, 0), (1.15, 1.3, 0.95), 8, 6)
    k.pipe(m, [P(0.05, 0.46, 0), P(0.13, 0.62, 0), P(0.1, 0.76, 0), P(0.14, 0.86, 0)], tall * 0.065, 6, tall * 0.035)
    k.ball(m, tall * 0.055, P(0.15, 0.88, 0), (1.3, 1, 1), 6, 4)
    k.pipe(m, [P(0.19, 0.88, 0), P(0.32, 0.84, 0)], tall * 0.02, 4, tall * 0.008)
    k.pipe(m, [P(-0.12, 0.28, 0), P(-0.3, 0.08, 0)], tall * 0.07, 5, tall * 0.1, squash=0.5)
    for e in (-1, 1):
        k.pipe(m, [P(0, 0.24, e * 0.06), P(0.02, 0.0, e * 0.07)], tall * 0.03, 4)
        front = [P(0.07, 0.44, e * 0.12), P(0.04, 0.62, e * 0.26), P(-0.03, 0.82, e * 0.36), P(-0.1, 0.97, e * 0.4)]
        back = [P(-0.16, 0.3, e * 0.12), P(-0.2, 0.44, e * 0.24), P(-0.2, 0.62, e * 0.32), P(-0.16, 0.86, e * 0.37)]
        for q in (0.0, 0.03):
            rows = [[(a, b, c + e * q * tall) for a, b, c in row] for row in (front, back)]
            k.grid(m, rows if (e > 0) == (q > 0) else rows[::-1], angle=50)


# ------------------------------------------------------------------------ the Royal Liver Building
def royal_liver():
    # +x looks over the Pier Head to the river. Granite, ten floors to its great cornice, a clock tower in five stages at either end;
    # three clocks on the river's, one on the city's, a copper bird on each.
    k = Kit()
    stone, pale, foot = mat("lv_stone", 0xC6BAA2, 0.93), mat("lv_pale", 0xD4CAB5, 0.9), mat("lv_foot", 0xAFA591, 0.95)
    dark, roof = mat("lv_dark", 0x2C3238, 0.32, 0.2), mat("lv_roof", 0x8D887B, 0.92)
    dome, green = mat("lv_dome", 0xDDD8CC, 0.75), mat("lv_green", 0x5F9C85, 0.7, 0.1)
    face, black = mat("lv_face", 0xF1EFE6, 0.6), mat("lv_black", 0x222529, 0.6)
    H = 43.6
    floors = [12.4 + 3.72 * j for j in range(8)]

    def windows(G, cols, kind, w=0.95):
        """The windows of a stretch of wall, floor by floor. kind: 1 plain, 3 in threes with an arch over the top two floors."""
        for s in cols:
            glass(k, dark, pale, G, s, 1.4, w, 3.6, 0.04)
            glass(k, dark, pale, G, s, 6.6, w, 2.7, 0.04)
            for j, y in enumerate(floors):
                if kind == 3 and j >= 6:
                    continue
                if kind == 3:
                    trio(k, dark, pale, G, s, y, w * 1.25, 2.3)
                else:
                    glass(k, dark, pale, G, s, y, w, 2.2)
            if kind == 3:
                hoop(k, pale, dark, G, s, floors[6], 40.3, w * 1.3, 0.35, 8)
                for q in (-0.4, 0.4):
                    upright(k, pale, G, s + q * w * 1.3, floors[6], 39.6, 0.2, 0.04, 0.2)
                ledge(k, pale, G, s - w * 1.3, s + w * 1.3, 37.4, 0.3, 0.04, 0.2)
                ledge(k, pale, G, s - w * 1.7, s + w * 1.7, floors[6] - 0.9, 0.9, 0, 0.75)

    def skin(G, half, loggia=True):
        """The mouldings along a wall: the foot in rough courses, a belt, the open loggia under the cornice, the cornice."""
        for y in (0.9, 5.7):
            ledge(k, foot, G, -half, half, y, 0.35, 0, 0.3)
        cornice(k, pale, G, -half, half, 10.3, 1.1, 0.7)
        if loggia:
            n = max(1, round(2 * half / 2.4))
            k.poly(dark, G(-half + 0.5, 41.0, 0.03), G(half - 0.5, 41.0, 0.03), G(half - 0.5, 43.2, 0.03), G(-half + 0.5, 43.2, 0.03))
            for i in range(n + 1):
                k.column(pale, G, -half + 0.5 + (2 * half - 1) * i / n, 0.2, 40.9, 43.3, 0.26, 6)
        ledge(k, pale, G, -half, half, 40.4, 0.5, 0, 0.5)
        cornice(k, pale, G, -half, half, H, 1.7, 1.7, 1.9)

    # --- the body, its corners and middles standing out as mapped
    blocks = [(-45.9, 38.5, -24.6, 24.6, H + 1.4), (30, 42.8, -11, 11, H + 1.4), (-48.2, -40, -11.8, 11.8, H + 1.4),
              (22, 37.4, -27.6, 27.6, H + 1.4), (-44, -28.4, -27.6, 27.6, H + 1.4)]
    for e in (-1, 1):
        blocks += [(34, 40.3, min(e * 18.5, e * 25.2), max(e * 18.5, e * 25.2), H + 1.4), (-47.3, -42, min(e * 18.7, e * 25.2), max(e * 18.7, e * 25.2), H + 1.4)]
    for x0, x1, z0, z1, y1 in blocks:
        for _, G, h in onto(x0, x1, z0, z1):
            wall(k, foot, G, -h, h, -4, 10.4, 0, 4.8)
            wall(k, stone, G, -h, h, 10.4, y1, 0, 4.8)
        k.poly(roof, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))
    for e, mid, rec, cor, zc in ((1, 42.8, 38.5, 40.3, 11.0), (-1, -48.2, -45.9, -47.3, 11.8)):
        G = facing(mid, 0, e, 0)
        skin(G, zc)
        windows(G, (-9.2, 9.2), 1, 0.8)
        for s in (-5.4, -2.7, 0, 2.7, 5.4):
            for y in floors:
                glass(k, dark, pale, G, s, y, 0.95, 2.5)
            glass(k, dark, pale, G, s, 6.6, 0.9, 2.6)
        for s in (-7.3, 7.3):
            upright(k, stone, G, s, 10.4, 40.4, 1.1, 0, 0.5)
        for z in (-1, 1):
            R = facing(rec, z * (zc + 18.5) / 2, e, 0)
            skin(R, (18.5 - zc) / 2)
            windows(R, (-1.8, 1.8), 3, 0.95)
            C = facing(cor, z * 21.85, e, 0)
            skin(C, 3.35, False)
            windows(C, (0,), 1, 0.8)
    for e in (-1, 1):
        for a, b in ((22, 37.4), (-44, -28.4)):
            G = facing((a + b) / 2, e * 27.6, 0, e)
            skin(G, (b - a) / 2, False)
            windows(G, (-5.9, 5.9), 1, 0.8)
            windows(G, (-1.8, 1.8), 3, 0.95)
        G = facing(-3.2, e * 24.6, 0, e)
        skin(G, 25.2)
        windows(G, [-22.4 + 5.6 * i for i in range(9)], 3, 1.15)
        for i in range(8):
            upright(k, stone, G, -19.6 + 5.6 * i, 10.4, 40.4, 1.0, 0, 0.45)
    # --- the attic over the cornice, a low dome at each corner of it
    for x0, x1, z0, z1, y1 in ((-42, 35.5, -21.5, 21.5, 50.8),):
        cube(k, stone, x0, x1, z0, z1, H + 1.4, y1, 4.6, False)
        k.poly(roof, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))
        for _, G, h in onto(x0, x1, z0, z1):
            for s in spread(-h + 2, h - 2, 3.4):
                glass(k, dark, pale, G, s, 46.4, 0.85, 2.3)
            cornice(k, pale, G, -h, h, 49.4, 0.9, 0.6)
    for cx in (29.7, -36.2):
        for e in (-1, 1):
            cz = e * 19.4
            cube(k, stone, cx - 6.6, cx + 6.6, cz - 6.6, cz + 6.6, H + 1.4, 52.4, 4.4)
            for _, G, h in onto(cx - 6.6, cx + 6.6, cz - 6.6, cz + 6.6):
                for s in (-3.8, 0, 3.8):
                    glass(k, dark, pale, G, s, 46.6, 0.8, 3.0)
                cornice(k, pale, G, -h, h, 50.6, 0.9, 0.7)
                for s in (-5.6, 5.6):
                    k.box(pale, (1.5, 1.8, 1.5), (s, 52.4, -0.9), G)
                    k.ball(pale, 0.7, G(s, 54.6, -0.9), (1, 1, 1), 6, 4)
            k.turned(stone, [(4.6, 52.4), (4.6, 54.2), (4.9, 54.3), (4.9, 54.8), (4.4, 54.9)], 16, (cx, 0, cz), angle=30)
            k.turned(dome, [(4.4, 54.8), (4.1, 56.4), (3.2, 57.7), (1.8, 58.6), (0.3, 58.9)], 16, (cx, 0, cz), angle=60)
            k.ball(pale, 0.5, (cx, 59.2, cz), (1, 1, 1), 6, 4)
    # --- the two towers
    for e, tx, clocks in ((1, 33.6, ("+x", "+z", "-z")), (-1, -39.0, ("-x",))):
        T = lambda hx, y0, y1, step=4.0: cube(k, stone, tx - hx, tx + hx, -hx, hx, y0, y1, step)
        T(8.7, H + 1.4, 58.6)
        four = [facing(tx + a * 1.0, b * 1.0, a, b) for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1))]
        for (a, b) in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            G = facing(tx + a * 8.7, b * 8.7, a, b)
            # the great arch with its half-round window, a balcony over it
            hoop(k, pale, dark, G, 0, 46.0, 54.0, 4.2, 1.0, 12)
            for q in (-2.4, -0.8, 0.8, 2.4):
                upright(k, pale, G, q, 46.0, 53.6 - abs(q) * 0.5, 0.3, 0.04, 0.35)
            ledge(k, pale, G, -4.2, 4.2, 49.6, 0.45, 0.04, 0.35)
            for q in (-7.1, 7.1):
                for y in (46.4, 50.4, 54.4):
                    glass(k, dark, pale, G, q, y, 0.7, 2.2)
            cornice(k, pale, G, -8.7, 8.7, 57.4, 1.2, 1.0, 1.7)
            for q in (-1, 1):
                k.box(pale, (1.7, 2.4, 1.7), (q * 7.7, 58.6, -1.0), G)
                k.ball(pale, 0.8, G(q * 7.7, 61.5, -1.0), (1, 1.1, 1), 6, 4)
            k.box(pale, (12.0, 1.1, 0.35), (0, 58.6, -0.3), G)
        T(7.0, 58.6, 63.4)
        for (a, b) in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            G = facing(tx + a * 7.0, b * 7.0, a, b)
            for q in (-1.9, 0, 1.9):
                glass(k, dark, pale, G, q, 59.4, 0.7, 2.6)
            for q in (-5, 5):
                glass(k, dark, pale, G, q, 59.6, 0.6, 2.2)
            cornice(k, pale, G, -7.0, 7.0, 62.7, 0.9, 0.6)
        T(6.0, 63.4, 74.2, 3.0)
        for nm, (a, b) in (("+x", (1, 0)), ("+z", (0, 1)), ("-x", (-1, 0)), ("-z", (0, -1))):
            G = facing(tx + a * 6.0, b * 6.0, a, b)
            if nm in clocks:
                clockface(k, face, black, black, G, 68.7, 3.75, 0.16)
                for i in range(12):
                    q = TAU * i / 12
                    k.poly(black, *[G(r * math.sin(q + o), 68.7 + r * math.cos(q + o), 0.22) for r, o in ((2.6, -0.05), (2.6, 0.05), (3.5, 0.07), (3.5, -0.07))][::-1])
            else:
                hoop(k, pale, dark, G, 0, 65.4, 71.6, 1.7, 0.5, 8)
            cornice(k, pale, G, -6.0, 6.0, 73.2, 1.1, 0.8)
            for i in range(5):
                k.box(pale, (0.9, 0.9, 0.5), (-3 + 1.5 * i, 74.3, -0.3), G)
        for a in (-1, 1):
            for b in (-1, 1):
                c = (tx + a * 6.0, 0, b * 6.0)
                k.turned(stone, [(1.55, 60.4), (1.55, 65), (1.55, 70), (1.55, 74.6), (1.95, 74.8), (1.95, 75.5), (1.35, 75.6), (1.35, 76.4)], 8, c, turn=math.pi / 8, angle=30)
                k.turned(dome, [(1.45, 76.3), (1.3, 77.1), (0.8, 77.7), (0.05, 77.95)], 8, c, angle=60)
        # the open stage: four piers with stepped heads, an arch in each side
        for (a, b) in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            G = facing(tx + a * 3.9, b * 3.9, a, b)
            k.arch(stone, G, -3.9, 3.9, 74.2, 83.4, 0, 1.25, 80.6, 75.2, 1.2, 8, (0.35, 0.2), None, rear=True)
            ledge(k, pale, G, -4.0, 4.0, 78.0, 0.4, 0, 0.3) if False else None
            cornice(k, pale, G, -3.9, 3.9, 82.6, 0.9, 0.6)
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(stone, (2.1, 7.2, 2.1), (tx + a * 4.0, 74.2, b * 4.0))
                k.box(pale, (2.5, 0.5, 2.5), (tx + a * 4.0, 81.4, b * 4.0))
                k.box(stone, (1.5, 2.6, 1.5), (tx + a * 3.8, 81.9, b * 3.8), None, 0.8)
                k.ball(dome, 0.75, (tx + a * 3.8, 84.9, b * 3.8), (1, 1.1, 1), 6, 4)
        k.box(stone, (7.4, 0.8, 7.4), (tx, 83.0, 0))
        # the lantern, its dome, the bird
        c = (tx, 0, 0)
        k.turned(stone, [(2.9, 83.6), (2.9, 84.6), (1.5, 84.7), (1.5, 88.3)], 12, c, angle=30)
        for i in range(8):
            G = around(TAU * (i + 0.5) / 8, 2.35, 0) if False else facing(tx + 2.35 * math.cos(TAU * (i + 0.5) / 8), 2.35 * math.sin(TAU * (i + 0.5) / 8), math.cos(TAU * (i + 0.5) / 8), math.sin(TAU * (i + 0.5) / 8))
            k.box(pale, (0.62, 3.8, 0.62), (0, 84.6, 0), G)
        k.turned(pale, [(1.2, 88.3), (3.0, 88.4), (3.2, 88.9), (2.7, 89.2)], 12, c, angle=30)
        k.turned(dome, [(2.75, 89.1), (2.55, 90.2), (1.9, 91.2), (0.9, 91.8), (0.5, 91.9), (0.5, 92.6), (0.05, 92.65)], 12, c, angle=60)
        liver_bird(k, green, (tx, 92.5, 0), 5.6, 0 if e > 0 else math.pi)
    # --- the porch on the river, half round, and the door to the city
    k.turned(foot, [(5.9, -4), (5.9, 0.9), (5.4, 1.0)], 20, (43.0, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=30)
    for i in range(7):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 7
        k.column(pale, facing(43.0 + 4.9 * math.cos(a), 4.9 * math.sin(a), math.cos(a), math.sin(a)), 0, 0, 0.9, 6.6, 0.5, 8)
    k.turned(pale, [(5.2, 6.6), (5.7, 6.7), (5.7, 7.5), (6.1, 7.7), (6.1, 8.2), (5.3, 8.3), (5.3, 9.2), (0.1, 9.3)], 20, (43.0, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=30)
    hoop(k, pale, dark, facing(42.8, 0, 1, 0), 0, 0.9, 6.2, 1.8, 0.5, 8)
    B = facing(-48.2, 0, -1, 0)
    for s in (-4.2, 0, 4.2):
        hoop(k, pale, dark, B, s, 0.6, 5.4, 1.3, 0.45, 8)
    return k.node("royal-liver", 7.0, 0.4, 12)


# ------------------------------------------------------------------------ the Cunard Building
def cunard():
    # A palazzo in pale stone between the two: a rough foot, three floors of windows, a carved top floor under a great cornice.
    k = Kit()
    stone, trim, foot = mat("cu_stone", 0xD3CBB8, 0.93), mat("cu_trim", 0xDFD8C8, 0.9), mat("cu_foot", 0xBDB5A3, 0.95)
    dark, roof = mat("cu_dark", 0x2D3339, 0.32, 0.2), mat("cu_roof", 0x8E8A80, 0.92)
    bronze, granite = mat("cu_bronze", 0x3F4C43, 0.5, 0.4), mat("cu_granite", 0xB5AFA4, 0.9)
    H = 30.5
    ring = [(46.2, -25.8), (46.2, 26.6), (-44.4, 28.4), (-46.2, -28.3)]
    walls = []
    for i in range(4):
        a, b = ring[i], ring[(i + 1) % 4]
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        ox, oz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
        walls.append((facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ox, oz), long / 2, i))
    for G, h, i in walls:
        n = round(2 * h / 4.45)
        w = 2 * h / n
        wall(k, foot, G, -h, h, -4, 9.0, 0, 4.6)
        wall(k, stone, G, -h, h, 9.0, H, 0, 4.4)
        for y in (0.7, 2.4, 4.1, 5.8, 7.5):
            ledge(k, foot, G, -h - 0.15, h + 0.15, y, 1.45, 0, 0.16)
        cornice(k, trim, G, -h, h, 8.8, 0.9, 0.6)
        for j in range(n):
            s = -h + w * (j + 0.5)
            hoop(k, trim, dark, G, s, 1.2, 5.2, 0.95, 0.3, 6)
            glass(k, dark, trim, G, s, 6.3, 0.85, 1.7, 0.2)
            pane(k, trim, dark, G, s, 11.0, 0.95, 2.8, 0.3)
            if j % 2 == i % 2:
                gable(k, trim, G, s, 14.5, 1.6, 0.8, 0.5)
            else:
                ledge(k, trim, G, s - 1.6, s + 1.6, 14.5, 0.4, 0, 0.55)
            pane(k, trim, dark, G, s, 16.6, 0.95, 2.4, 0.25)
            pane(k, trim, dark, G, s, 20.8, 0.95, 2.0, 0.25)
            glass(k, dark, trim, G, s, 25.6, 0.85, 1.9)
            # a carved shield between the top windows
            k.box(trim, (1.5, 2.3, 0.3), (s - w / 2, 25.4, 0.12), G)
            k.ball(trim, 0.55, G(s - w / 2, 26.6, 0.3), (1, 1.3, 0.4), 6, 4)
        for y, t, d in ((19.7, 0.3, 0.25), (24.3, 0.55, 0.5)):
            ledge(k, trim, G, -h - d, h + d, y, t, 0, d)
        cornice(k, trim, G, -h, h, H - 2.3, 1.7, 1.7, 1.5)
        k.box(trim, (2 * h, 1.3, 0.5), (0, H - 0.5, -0.3), G)
        for s in spread(-h + 0.8, h - 0.8, 4.45):
            k.box(trim, (1.0, 0.5, 0.8), (s, H + 0.8, -0.3), G)
        # the doors in the middle
        if i in (0, 2):
            for s in (-w, 0, w):
                k.arch(trim, G, s - 1.8, s + 1.8, -0.5, 6.0, s, 1.25, 4.2, -0.4, 1.0, 8, (0.3, 0.2), dark) if s == 0 else None
            for s in (-2.6, 2.6):
                k.column(trim, G, s, 1.1, 0, 6.0, 0.55, 10)
            k.box(trim, (7.2, 1.0, 2.2), (0, 6.0, 0.9), G)
    k.poly(roof, *[(x * 0.99, H - 0.3, z * 0.99) for x, z in ring])
    # what stands on the roof, set well back
    cube(k, stone, -36, 34, -17, 17, H - 0.4, 35.0, 5, False)
    k.poly(roof, (-36, 35, -17), (34, 35, -17), (34, 35, 17), (-36, 35, 17))
    for _, G, h in onto(-36, 34, -17, 17):
        for s in spread(-h + 2, h - 2, 4.4):
            glass(k, dark, trim, G, s, 31.6, 0.9, 1.9)
        ledge(k, trim, G, -h - 0.3, h + 0.3, 34.6, 0.6, 0, 0.35)
    for x, z in ((-22, 0), (20, 0)):
        cube(k, stone, x - 4, x + 4, z - 5, z + 5, 35, 40.5, 4)
        ledge_ = [ledge(k, trim, G, -h - 0.3, h + 0.3, 40.1, 0.6, 0, 0.35) for _, G, h in onto(x - 4, x + 4, z - 5, z + 5)]
    k.pipe(trim, [(0, 35, 0), (0, 52, 0)], 0.16, 5, 0.07)
    # --- a king on horseback on the lawn before it
    x = 101.0
    for q, y in ((3.6, 0.0), (3.0, 0.5)):
        k.box(granite, (q * 2.2, 0.55, q * 1.5), (x, y - 0.05, 0))
    k.box(granite, (5.0, 4.6, 2.8), (x, 1.0, 0), None, 0.92)
    k.box(granite, (5.2, 0.4, 3.0), (x, 5.6, 0))
    horse(k, bronze, (x, 6.0, 0), 5.0, 0.0, True, 0.0, 420)
    return k.node("cunard", 7.0, 0.4, 12)


# ------------------------------------------------------------------------ the Port of Liverpool Building
def port_of_liverpool():
    # Five floors of Portland stone with a cupola at each corner and a great ribbed dome that was drawn for a cathedral.
    k = Kit()
    stone, trim, foot = mat("pl_stone", 0xD2C8B2, 0.93), mat("pl_trim", 0xDDD5C3, 0.9), mat("pl_foot", 0xBAB09C, 0.95)
    dark, roof = mat("pl_dark", 0x2C3238, 0.32, 0.2), mat("pl_roof", 0x74797C, 0.8, 0.1)
    copper, cap = mat("pl_copper", 0x5B4E42, 0.55, 0.3), mat("pl_cap", 0xC2B8A4, 0.85)
    H = 24.0
    cube(k, stone, -31.6, 30.1, -30.5, 30.5, 9.5, H, 4.6, False)
    cube(k, stone, -24, 22.5, -38.5, 38.5, 9.5, H, 4.6, False)
    cube(k, foot, -31.9, 30.4, -30.5, 30.5, -4, 9.6, 4.6, False)
    cube(k, foot, -24, 22.5, -38.8, 38.8, -4, 9.6, 4.6, False)
    sides = [(facing(30.1, 0, 1, 0), 28.5, 12), (facing(-31.6, 0, -1, 0), 28.5, 12), (facing(-0.8, 38.5, 0, 1), 20.0, 9), (facing(-0.8, -38.5, 0, -1), 20.0, 9)]
    for i, (G, h, n) in enumerate(sides):
        w = 2 * h / n
        mid = (n - 1) / 2
        for y in (0.8, 2.6, 4.4, 6.2, 8.0):
            ledge(k, foot, G, -h, h, y, 1.5, 0.2, 0.42)
        cornice(k, trim, G, -h, h, 9.4, 1.0, 0.8)
        for j in range(n):
            s = -h + w * (j + 0.5)
            hoop(k, trim, dark, G, s, 1.0, 5.0, 1.0, 0.35, 6)
            glass(k, dark, trim, G, s, 6.2, 0.85, 1.9, 0.45)
            hoop(k, trim, dark, G, s, 11.4, 15.8, 1.0, 0.35, 6)
            pane(k, trim, dark, G, s, 17.2, 0.9, 2.5, 0.25)
            q = abs(j - mid)
            if q < 2:
                continue
            k.column(trim, G, s - w / 2, 0.55, 10.4, 20.6, 0.5, 7) if j % 2 == 0 else pil(k, trim, G, s - w / 2, 10.4, 20.6, 0.95, 0.4)
        for s in (-h, h):
            pil(k, trim, G, s, 10.4, 20.6, 1.0, 0.45)
        cornice(k, trim, G, -h, h, 20.7, 1.9, 1.3, 1.5)
        # the attic floor and the parapet
        for j in range(n):
            s = -h + w * (j + 0.5)
            glass(k, dark, trim, G, s, 23.6 + 0.6, 0.85, 2.0, 0.04)
        wall(k, stone, G, -h, h, H, 27.6, -0.05, 4.6)
        cornice(k, trim, G, -h, h, 27.2, 0.8, 0.5)
        k.box(trim, (2 * h, 0.9, 0.4), (0, 28.0, -0.25), G)
        for s in spread(-h + 0.5, h - 0.5, w):
            k.box(trim, (0.8, 1.5, 0.7), (s, 28.0, -0.25), G)
        # the middle: four columns and a round-headed gable
        k.box(stone, (4 * w + 1.6, 14.4, 1.6), (0, 9.8, -0.2), G)
        for s in (-2 * w, -w, 0, w, 2 * w):
            for e in ((-0.55, 0.55) if s else ()):
                k.column(trim, G, s + e, 1.35, 10.6, 20.6, 0.5, 8)
        for s in (-w / 2 * 3, -w / 2, w / 2, w / 2 * 3):
            hoop(k, trim, dark, off_(G, 0.6), s, 11.4, 15.8, 1.0, 0.35, 6)
            pane(k, trim, dark, off_(G, 0.6), s, 17.2, 0.9, 2.5, 0.25)
        cornice(k, trim, off_(G, 0.7), -2 * w - 0.8, 2 * w + 0.8, 20.7, 1.9, 1.3, 1.5)
        r = 2 * w + 0.6
        arc = [(r * math.cos(math.pi * a / 14), 24.2 + 4.6 * math.sin(math.pi * a / 14)) for a in range(15)]
        k.poly(stone, *[G(a, b, 0.5) for a, b in arc])
        k.grid(trim, [[G(a * q, 24.2 + (b - 24.2) * q, d) for a, b in arc] for q, d in ((0.9, 0.5), (0.9, 1.1), (1.06, 1.3), (1.06, -2.5))], angle=30)
        statue(k, trim, G(0, 24.4, 0.9), 3.2, None, triangles=150) if False else k.ball(trim, 1.2, G(0, 26.4, 0.6), (1.3, 1.1, 0.4), 8, 6)
        if i < 2:
            hoop(k, trim, dark, off_(G, 0.75), 0, 0.2, 6.6, 1.9, 0.7, 10)
    for x0, x1, z0, z1 in ((-31.6, 30.1, -30.5, 30.5), (-24, 22.5, -38.5, 38.5)):
        k.poly(roof, (x0, 27.5, z0), (x1, 27.5, z0), (x1, 27.5, z1), (x0, 27.5, z1))
    # --- the four corners: eight-sided, a ring of columns on top and a stone cap
    for cx in (-26.6, 25.2):
        for e in (-1, 1):
            c = (cx, 0, e * 33.6)
            k.turned(foot, [(6.6, -4), (6.6, 0.6), (6.3, 0.7), (6.3, 5), (6.3, 9.6)], 8, c, turn=math.pi / 8, angle=20)
            k.turned(stone, [(6.1, 9.6), (6.1, 14), (6.1, 18), (6.1, 22), (6.1, 26), (6.1, 30.2)], 8, c, turn=math.pi / 8, angle=20)
            for y, t, d in ((9.4, 1.0, 0.7), (20.8, 1.8, 1.1), (29.6, 1.0, 0.8)):
                k.turned(trim, [(6.1, y), (6.1 + d * 0.5, y + t * 0.3), (6.1 + d, y + t * 0.7), (6.1 + d, y + t), (5.8, y + t + 0.1)], 8, c, turn=math.pi / 8, angle=20)
            for i in range(8):
                a = TAU * i / 8
                G = facing(cx + 5.66 * math.cos(a), e * 33.6 + 5.66 * math.sin(a), math.cos(a), math.sin(a))
                if (cx > 0) == (math.cos(a) > -0.1) or (e > 0) == (math.sin(a) > -0.1):
                    glass(k, dark, trim, G, 0, 1.4, 0.95, 3.4, 0.4)
                    glass(k, dark, trim, G, 0, 6.2, 0.8, 1.9, 0.4)
                    hoop(k, trim, dark, G, 0, 11.4, 15.8, 1.0, 0.3, 6)
                    pane(k, trim, dark, G, 0, 17.2, 0.85, 2.4, 0.25)
                    glass(k, dark, trim, G, 0, 24.2, 0.85, 2.6)
                # the ring of columns
                U = facing(cx + 4.7 * math.cos(a), e * 33.6 + 4.7 * math.sin(a), math.cos(a), math.sin(a))
                for q in (-0.75, 0.75):
                    k.column(trim, U, q, 0.1, 31.6, 36.6, 0.34, 6)
                V = facing(cx + 3.6 * math.cos(a + TAU / 16), e * 33.6 + 3.6 * math.sin(a + TAU / 16), math.cos(a + TAU / 16), math.sin(a + TAU / 16))
                hoop(k, trim, dark, V, 0, 31.8, 35.8, 0.8, 0.2, 5)
            k.turned(stone, [(5.4, 30.6), (5.4, 31.6), (3.7, 31.7), (3.7, 36.6)], 16, c, angle=30)
            k.turned(trim, [(3.7, 36.6), (5.2, 36.7), (5.5, 37.4), (5.5, 37.9), (4.3, 38.0), (4.3, 39.0)], 16, c, angle=30)
            k.turned(cap, [(4.4, 39.0), (4.2, 40.4), (3.4, 41.8), (2.1, 42.8), (0.7, 43.2), (0.6, 44.2), (0.05, 45.4)], 16, c, angle=60)
    # --- the great dome, over the hall in the middle
    c = (7.0, 0, 0)
    cube(k, stone, -7, 21, -14, 14, 27.4, 32.5, 4.6)
    for _, G, h in onto(-7, 21, -14, 14):
        cornice(k, trim, G, -h, h, 31.6, 0.9, 0.7)
    k.turned(stone, [(13.0, 32.4), (13.0, 35.5), (11.3, 35.6), (11.3, 39), (11.3, 42.5), (11.3, 46)], 40, c, angle=30)
    for i in range(16):
        a = TAU * i / 16
        G = facing(c[0] + 11.3 * math.cos(a), 11.3 * math.sin(a), math.cos(a), math.sin(a))
        if i % 4 == 2:
            # a pier at each corner, with a little cap of its own
            k.box(stone, (5.2, 11.0, 3.2), (0, 35.5, 0.6), G)
            for q in (-1.7, 1.7):
                k.column(trim, G, q, 2.5, 36.2, 44.6, 0.48, 8)
            k.box(trim, (6.2, 1.4, 4.2), (0, 45.0, 0.9), G)
            k.turned(cap, [(1.8, 46.4), (1.7, 47.6), (1.1, 48.7), (0.05, 49.3)], 10, G(0, 0, 1.0), angle=60)
        else:
            hoop(k, trim, dark, G, 0, 37.0, 43.4, 1.15, 0.35, 8)
        if i % 4 != 2:
            H_ = facing(c[0] + 11.3 * math.cos(a + TAU / 32), 11.3 * math.sin(a + TAU / 32), math.cos(a + TAU / 32), math.sin(a + TAU / 32))
            k.column(trim, H_, 0, 0.75, 36.0, 44.6, 0.46, 8)
    k.turned(trim, [(11.3, 44.6), (12.4, 44.8), (12.9, 45.6), (12.9, 46.2), (11.0, 46.3)], 40, c, angle=30)
    k.turned(stone, [(10.7, 46.2), (10.7, 49.6)], 40, c, angle=30)
    for i in range(20):
        a = TAU * (i + 0.5) / 20
        glass(k, dark, trim, facing(c[0] + 10.7 * math.cos(a), 10.7 * math.sin(a), math.cos(a), math.sin(a)), 0, 47.0, 0.7, 1.8)
    k.turned(trim, [(10.7, 49.5), (11.4, 49.7), (11.4, 50.2), (10.2, 50.4)], 40, c, angle=30)
    prof = [(10.2 * math.cos(t), 50.3 + 9.6 * math.sin(t)) for t in [math.pi / 2 * j / 9 * 0.87 for j in range(10)]]
    k.turned(copper, prof, 40, c, angle=60)
    for i in range(20):
        a = TAU * i / 20
        k.pipe(copper, [(c[0] + (r + 0.12) * math.cos(a), y + 0.05, (r + 0.12) * math.sin(a)) for r, y in prof], 0.24, 4, 0.12, caps=False)
    y = prof[-1][1]
    k.turned(trim, [(2.6, y - 0.6), (2.6, y + 0.5), (1.6, y + 0.6), (1.6, y + 4.6), (2.3, y + 4.7), (2.3, y + 5.2)], 12, c, angle=30)
    for i in range(8):
        a = TAU * i / 8
        glass(k, dark, trim, facing(c[0] + 1.62 * math.cos(a), 1.62 * math.sin(a), math.cos(a), math.sin(a)), 0, y + 1.2, 0.36, 2.6, 0.04, False)
    k.turned(copper, [(2.1, y + 5.1), (1.8, y + 6.3), (0.8, y + 7.2), (0.35, y + 7.6), (0.3, y + 9.6), (0.03, y + 12.0)], 10, c, angle=60)
    return k.node("port-of-liverpool", 7.0, 0.4, 12)


def off_(F, d):
    return lambda s, y, q=0.0: F(s, y, q + d)


def round_(cx, cz, r, a):
    """The frame of a wall standing on a circle, at the angle a."""
    return facing(cx + r * math.cos(a), cz + r * math.sin(a), math.cos(a), math.sin(a))


# ------------------------------------------------------------------------ the Metropolitan Cathedral
def metropolitan():
    # A great tent of concrete: sixteen slanting legs, a ring of chapels between them, a cone of a roof and a crown of coloured glass on it.
    # +x looks down its steps to Hope Street, ten metres lower; the floor it stands on is the roof of an older church's crypt.
    k = Kit()
    stone, pale, leg = mat("mc_stone", 0xDCD5C4, 0.9), mat("mc_pale", 0xEAE4D6, 0.88), mat("mc_leg", 0xE6E3DA, 0.8)
    grey, step, granite = mat("mc_grey", 0x9A9C9B, 0.95), mat("mc_step", 0xA7A49B, 0.95), mat("mc_granite", 0x8D8A84, 0.95)
    metal, ridge = mat("mc_metal", 0xB4B9BD, 0.5, 0.35), mat("mc_ridge", 0xC9CCCD, 0.55, 0.3)
    dark, blue, black = mat("mc_dark", 0x272B30, 0.3, 0.2), mat("mc_blue", 0x234A8E, 0.25, 0.2), mat("mc_black", 0x3A3733, 0.8)
    panes = [mat(f"mc_glass{i}", c, 0.25, 0.25) for i, c in enumerate((0x3C4650, 0x4A5358, 0x35414E, 0x56584E, 0x40505A))]
    lit = [mat(f"mc_lit{i}", c, 0.35) for i, c in enumerate((0xC0283A, 0x2C4FA8, 0x7A2C86, 0xE0702C, 0x1F9AA5, 0x16181C))]
    teal, bronze = mat("mc_teal", 0x4C9C96, 0.25, 0.2), mat("mc_bronze", 0x5B4332, 0.5, 0.4)
    # --- the floor it stands on, its walls going down with the hill, and the steps
    ring = [(61.5, -15), (61.5, 16.5), (42, 16.5), (42, 41), (14.5, 41.5), (14, 47), (-14.5, 47), (-14.5, 41.5), (-107, 40), (-107, -41.5), (-14, -42.5), (-14, -47), (16, -47), (16, -42), (43, -42), (43, -15)]
    k.poly(granite, *[(x, 0.02, z) for x, z in ring])
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / long, -(b[0] - a[0]) / long)
        if i == 0:
            continue
        wall(k, stone, G, -long / 2, long / 2, -11, 0, 0, 5)
        k.box(pale, (long, 1.1, 0.5), (0, 0, -0.3), G)
        if long > 40:
            for s in spread(-long / 2 + 4, long / 2 - 4, 7):
                hoop(k, pale, dark, G, s, -7.5, -2.2, 1.3, 0.4, 6)
    n = 52
    for i in range(n):
        # (Four flights with a landing after each.)
        x = 61.5 + 25.5 * i / n + 0.0
        y = -9.4 * (i + 1) / n
        k.poly(step, (x, y + 9.4 / n, 16), (x, y + 9.4 / n, -14.5), (x, y, -14.5), (x, y, 16)) if i % 2 else k.poly(granite, (x, y + 9.4 / n, 16), (x, y + 9.4 / n, -14.5), (x, y, -14.5), (x, y, 16))
        k.poly(step, (x, y, 16), (x, y, -14.5), (x + 25.5 / n, y, -14.5), (x + 25.5 / n, y, 16))
    for z in (-15.2, 16.7):
        for i in range(4):
            x = 61.5 + 25.5 * i / 4
            k.box(stone, (6.4, 11, 1.4), (x + 3.2, -9.4 * (i + 0.6) / 4 - 9.6, z))
    for z in (-12, 13.5):
        # two pillars of coloured glass by the street
        x = 101
        k.box(grey, (2.8, 1.6, 3.4), (x, -10.6, z))
        for q in (-1.75, 1.75):
            k.box(metal, (2.4, 14.5, 0.3), (x, -9.4, z + q))
        for f in (-1, 1):
            G = facing(x + f * 0.9, z, f, 0)
            rnd = [(-1.6, 0, 3), (-0.7, 1, 0), (0.1, 5, 2), (0.6, 3, 4), (1.2, 2, 1), (1.6, 0, 0)]
            for i in range(5):
                for j in range(6):
                    y0, y1 = -9.0 + 2.25 * j, -9.0 + 2.25 * (j + 1)
                    s0, s1 = rnd[i][0], rnd[i + 1][0]
                    k.poly(lit[(rnd[i][1 + (j + i) % 2] + j * (i % 2)) % 6], G(s0, y0), G(s1, y0), G(s1, y1), G(s0, y1))
    # --- the ring of chapels: solid drums and boxes, thin strips of blue glass between them
    k.turned(blue, [(28.6, 0), (28.6, 13.4)], 64, (0, 0, 0), angle=30)
    for i in range(16):
        a = TAU * i / 16
        G = round_(0, 0, 29.2, a)
        if i in (0, 8):
            continue
        kind = (0, 1, 2, 0, 1, 0, 2, 1)[i % 8]
        w, h = 4.6, (10.6, 11.6, 9.6)[kind]
        if kind == 0:
            pts = [(-w, 0), (-w, 1.6), (-w * 0.8, 4.2), (-w * 0.35, 5.7), (w * 0.35, 5.7), (w * 0.8, 4.2), (w, 1.6), (w, 0)]
        elif kind == 1:
            pts = [(-w, 0), (-w, 5.0), (w, 5.0), (w, 0)]
        else:
            pts = [(-w, 0), (-w, 3.0), (0, 6.2), (w, 3.0), (w, 0)]
        for y0, y1 in ((0, h / 2), (h / 2, h)):
            k.grid(stone, [[G(p, y, q) for p, q in pts] for y in (y0, y1)], angle=35 if kind == 0 else 15)
        k.poly(grey, *[G(p, h - 0.2, q) for p, q in pts])
        k.grid(pale, [[G(p * f, y, q * f) for p, q in pts] for f, y in ((1.0, h - 0.5), (1.03, h - 0.5), (1.03, h + 0.35), (0.93, h + 0.35), (0.93, h - 0.3))], angle=15)
        # slits for windows
        if kind == 1:
            for s in (-2.4, -0.8, 0.8, 2.4):
                k.box(dark, (0.35, 7.2, 0.1), (s, 2.0, 5.02), G)
        elif kind == 0:
            for s in range(-3, 4):
                k.box(dark, (0.5, 0.9, 0.12), (s * 0.55, 4.6, 5.68), G)
        else:
            for f in (-1, 1):
                k.poly(dark, G(f * 2.0, 1.4, 4.8 + 0.06 * 1), G(f * 2.5, 1.4, 4.55), G(f * 2.5, 8.0, 4.55), G(f * 2.0, 8.0, 4.86)) if f < 0 else k.poly(dark, G(2.5, 1.4, 4.55), G(2.0, 1.4, 4.86), G(2.0, 8.0, 4.86), G(2.5, 8.0, 4.55))
    # --- the cone, ribbed, and the sixteen legs through it
    k.turned(metal, [(30.4, 12.6), (30.6, 13.4), (24.9, 18.2), (19.3, 23.0), (13.6, 27.9)], 64, (0, 0, 0), angle=30)
    k.turned(pale, [(28.6, 11.8), (30.9, 11.9), (31.0, 13.2), (30.2, 13.6)], 64, (0, 0, 0), angle=30)
    for i in range(16 * 5):
        a = TAU * i / 80
        if i % 5 == 0:
            continue
        G = round_(0, 0, 0, a)
        k.pipe(ridge, [G(0, 13.6, 30.4), G(0, 28.0, 13.7)], 0.09, 3, caps=False)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        G = round_(0, 0, 0, a)
        w = 0.62
        # (Each leg is one bent beam: from the ground outside up to the ring under the crown, deep at its elbow.)
        low, high = [(47.0, -0.2), (31.2, 14.2), (13.4, 29.6)], [(48.6, -0.2), (32.2, 15.6), (13.4, 31.4)]
        rows = [[G(e * w, y, d) for d, y in line] for e, line in ((-1, low), (-1, high), (1, high), (1, low))]
        k.grid(leg, rows, True, angle=20)
        k.poly(leg, G(-w, 0.0, 47.0), G(w, 0.0, 47.0), G(w, 0.0, 48.6), G(-w, 0.0, 48.6))
        k.grid(leg, [[G(e * w * 0.9, y, d) for e in (-1, 1)] for d, y in ((29.4, 0), (29.4, 12.8))], angle=20)
    # --- the crown: a dark collar, sixteen tall panes narrowing upward, a ring, sixteen spires joined by hoops
    k.turned(black, [(13.6, 27.6), (14.1, 28.0), (14.1, 30.8), (13.1, 31.0)], 32, (0, 0, 0), angle=30)
    y0, y1, r0, r1 = 31.0, 51.6, 12.9, 10.6
    for i in range(16):
        a0, a1, am = TAU * i / 16, TAU * (i + 1) / 16, TAU * (i + 0.5) / 16
        P = lambda a, t, d=0.0: ((mix(r0, r1, t) + d) * math.cos(a), mix(y0, y1, t), (mix(r0, r1, t) + d) * math.sin(a))  # noqa: E731
        for j in range(10):
            for q in range(3):
                u0, u1 = a0 + (a1 - a0) * q / 3, a0 + (a1 - a0) * (q + 1) / 3
                m = panes[(i * 7 + j * 5 + q * 3 + (i * j) % 4) % 5]
                k.poly(m, P(u1, j / 10), P(u0, j / 10), P(u0, (j + 1) / 10), P(u1, (j + 1) / 10))
        for j in range(1, 10):
            k.pipe(black, [P(a0, j / 10, 0.02), P(a1, j / 10, 0.02)], 0.09, 3, caps=False)
        k.pipe(leg, [P(a0, -0.03, 0.1), P(a0, 1.0, 0.1)], 0.52, 4, 0.44)
        c, s = math.cos(a0), math.sin(a0)
        k.pipe(leg, [(c * 10.7, 50.6, s * 10.7), (c * 10.5, 55.6, s * 10.5)], 0.42, 4, 0.36)
        top = 72.6 if i % 2 == 0 else 70.2
        k.pipe(ridge, [(c * 10.5, 55.4, s * 10.5), (c * 10.1, top, s * 10.1)], 0.26, 5, 0.05)
        for q in range(4):
            y = 57.5 + q * 3.1
            k.ball(leg, 0.32, (c * 10.4, y, s * 10.4), (1, 0.5, 1), 5, 3)
        c1, s1 = math.cos(a1), math.sin(a1)
        for y, r in ((58.4, 10.45), (60.0, 10.4)):
            k.pipe(leg, [(c * r, y, s * r), (math.cos(am) * r, y + 0.0, math.sin(am) * r), (c1 * r, y, s1 * r)], 0.11, 3, caps=False)
        k.pipe(leg, [(c * 10.45, 58.4, s * 10.45), (math.cos(am) * 10.4, 60.0, math.sin(am) * 10.4), (c1 * 10.45, 58.4, s1 * 10.45)], 0.07, 3, caps=False)
    k.turned(stone, [(10.6, 51.4), (11.2, 51.5), (11.2, 53.6), (10.4, 53.7), (10.2, 52.6), (0.1, 52.8)], 32, (0, 0, 0), angle=30)
    # --- the front: a wedge of stone with four bells in its head and three crosses cut in it
    F = facing(53.0, 1.2, 1, 0)
    H = 27.0
    lean = lambda s, y, d=0.0: F(s, y, d - 2.4 * y / H)  # noqa: E731
    wide = lambda y: mix(8.6, 7.4, y / H)  # noqa: E731
    for y0_, y1_ in ((4.4, 10), (10, 16), (16, 21.4)):
        k.grid(stone, [[lean(-wide(y) + 2 * wide(y) * q / 6, y) for q in range(7)] for y in (y0_, y1_)], angle=20)
    k.poly(stone, lean(-wide(24.6), 24.6), lean(wide(24.6), 24.6), lean(wide(H), H), lean(-wide(H), H))
    cuts = (-5.0, -1.8, 1.8, 5.0)
    edges = [-wide(22)] + [q for c in cuts for q in (c - 1.05, c + 1.05)] + [wide(22)]
    for i in range(0, len(edges), 2):
        k.poly(stone, lean(edges[i], 21.4), lean(edges[i + 1], 21.4), lean(edges[i + 1], 24.6), lean(edges[i], 24.6))
    for c in cuts:
        for a, b in (((c - 1.05, 21.4), (c - 1.05, 24.6)), ((c + 1.05, 24.6), (c + 1.05, 21.4)), ((c - 1.05, 24.6), (c + 1.05, 24.6)), ((c + 1.05, 21.4), (c - 1.05, 21.4))):
            k.poly(pale, lean(*a), lean(*b), lean(*b, -3.0), lean(*a, -3.0))
        k.turned(bronze, [(0.72, 22.0), (0.6, 22.3), (0.42, 23.2), (0.3, 23.7), (0.05, 23.8)], 10, (lean(c, 22, -1.4)[0], 0, lean(c, 22, -1.4)[2]), angle=50)
        k.poly(dark, lean(c - 1.05, 21.4, -3.0), lean(c + 1.05, 21.4, -3.0), lean(c + 1.05, 24.6, -3.0), lean(c - 1.05, 24.6, -3.0))
    for e in (-1, 1):
        sidep = [F(e * wide(0), 0, 0), F(e * wide(H), H, -2.4), F(e * wide(H), H, -4.8), F(e * wide(14), 14, -12.5), F(e * wide(12), 12, -23), F(e * wide(0), 0, -23)]
        k.poly(stone, *(sidep if e < 0 else sidep[::-1]))
    k.poly(pale, lean(-wide(H), H), lean(wide(H), H), lean(wide(H), H, -2.4), lean(-wide(H), H, -2.4))
    k.poly(stone, F(-wide(H), H, -4.8), F(wide(H), H, -4.8), F(wide(14), 14, -12.5), F(-wide(14), 14, -12.5))
    k.poly(grey, F(-wide(14), 14, -12.5), F(wide(14), 14, -12.5), F(wide(12), 12, -23), F(-wide(12), 12, -23))
    # the crosses, in steps, the middle one higher
    for cx, cy, q in ((0, 12.6, 1.25), (-3.6, 8.6, 0.95), (3.6, 8.6, 0.95)):
        for w, h, x, y in ((0.9, 6.6, 0, -2.4), (4.4, 0.9, 0, 1.0), (3.0, 0.7, 0, 2.3), (2.6, 0.7, 0, -0.4), (1.7, 0.7, 0, 3.4)):
            G = off_(F, -2.4 * (cy + y * q) / H + 0.12)
            k.box(pale, (w * q, h * q, 0.34), (cx + x, cy + y * q, 0.1), G)
    for e in (-1, 1):
        for i in range(5):
            k.box(pale, (0.45, 1.2 + 0.3 * (i % 2), 0.3), (e * (2.0 + 0.85 * i), 6.2, -0.45), F)
    # the glass doors under it
    k.poly(dark, F(-7.4, 0, -2.0), F(7.4, 0, -2.0), F(7.4, 4.4, -2.0), F(-7.4, 4.4, -2.0))
    for s in range(-3, 4):
        k.box(metal, (0.14, 4.4, 0.14), (s * 2.1, 0, -1.9), F)
    k.poly(stone, F(-8.2, 4.4, 0), F(-8.2, 4.4, -2.0), F(8.2, 4.4, -2.0), F(8.2, 4.4, 0))
    # --- the altar in the open at the back: a great frame round a grey wall with a cross
    B = facing(-39.5, 0, -1, 0)
    for e in (-1, 1):
        k.box(pale, (1.3, 17.0, 9.0), (e * 7.7, 0, -4.4), B)
    k.box(pale, (16.7, 1.5, 9.0), (0, 17.0, -4.4), B)
    wall(k, grey, B, -7.1, 7.1, 0, 17, -4.0, 4)
    k.box(bronze, (0.5, 6.0, 0.4), (0, 5.6, -3.7), B)
    k.box(bronze, (4.2, 0.5, 0.4), (0, 9.3, -3.7), B)
    for i in range(4):
        k.box(step, (10 - i * 0.8, 0.45, 4.2 - i * 0.9), (0, 0.45 * i, -1.2 - i * 0.4), B)
    # a round glass room beside it
    k.turned(teal, [(6.0, 0), (6.0, 3.8)], 20, (-44, 0, -23), angle=30)
    k.turned(metal, [(6.0, 3.8), (7.2, 3.9), (7.2, 4.4), (3.0, 5.0), (2.6, 5.0), (2.6, 5.6), (0.1, 5.7)], 20, (-44, 0, -23), angle=30)
    return k.node("metropolitan-cathedral", 6.0, 0.42, 12)


# ------------------------------------------------------------------------ the Anglican cathedral
def liverpool_cathedral():
    # The longest church there is, all in red sandstone, on a rock over the city: it runs from +z ( its great arched end ) to -z ; +x is
    # the side it's seen from, with the porch between two transepts, the tower over it and the Lady Chapel at the far end.
    k = Kit()
    red, trim, old = mat("la_red", 0xB57F6A, 0.95), mat("la_trim", 0xC4937D, 0.92), mat("la_old", 0x92675A, 0.96)
    dark, roof = mat("la_dark", 0x272C33, 0.3, 0.2), mat("la_roof", 0x8B8A84, 0.9)
    copper, green = mat("la_copper", 0x5FAE9C, 0.75, 0.05), mat("la_green", 0x3F7F6C, 0.5, 0.3)
    iron = mat("la_iron", 0x23272A, 0.6, 0.3)
    X = -6.8

    def top(G, half, y, step=1.5, high=1.3):
        """A parapet: a moulding, a row of blocks."""
        ledge(k, trim, G, -half - 0.4, half + 0.4, y - 0.5, 0.6, 0, 0.55)
        k.box(trim, (2 * half, high * 0.6, 0.6), (0, y, -0.2), G)
        for s in spread(-half + 0.5, half - 0.5, step):
            k.box(trim, (step * 0.5, high * 0.45, 0.6), (s, y + high * 0.6, -0.2), G)

    def butt(G, s, y0, y1, w=1.8, d=3.0, tip=0.0):
        """A buttress in three setbacks, its head sloped."""
        a = y0
        for q, t in ((1.0, 0.45), (0.78, 0.78), (0.55, 1.0)):
            b = mix(y0, y1, t)
            k.grid(red, [[G(s - w / 2, y, 0), G(s - w / 2, y, d * q), G(s + w / 2, y, d * q), G(s + w / 2, y, 0)] for y in (a, b)], angle=20)
            k.poly(trim, G(s - w / 2 - 0.1, b, d * q + 0.12), G(s + w / 2 + 0.1, b, d * q + 0.12), G(s + w / 2 + 0.1, b + 1.6 * d * 0.3, d * (q - 0.24)), G(s - w / 2 - 0.1, b + 1.6 * d * 0.3, d * (q - 0.24)))
            a = b
        if tip:
            p = G(s, y1, d * 0.3)
            crocket(k, trim, p[0], y1 - 0.5, p[2], w * 0.42, tip, 2)

    def great(G, s, y0, y1, w, n=2):
        """One of its big windows: lights with a wheel over them, under a deep round arch."""
        spring = y1 - w
        arc = [(math.cos(math.pi * j / 10), math.sin(math.pi * j / 10)) for j in range(11)]
        line = [(s + w, y0)] + [(s + w * a, spring + w * b) for a, b in arc] + [(s - w, y0)]
        k.poly(dark, *[G(a, b, 0.05) for a, b in line[::-1]][::-1])
        for r0, r1, d0, d1 in ((1.0, 1.22, 0.06, 0.32), (1.22, 1.45, 0.32, 0.62)):
            rows = []
            for r, d in ((r0, d0), (r0 + 0.02, d1), (r1, d1)):
                rows.append([G(s + w * r, y0, d)] + [G(s + w * r * a, spring + w * r * b, d) for a, b in arc] + [G(s - w * r, y0, d)])
            k.grid(trim if r0 == 1.0 else red, rows, angle=30)
        for i in range(1, n):
            upright(k, trim, G, s - w + 2 * w * i / n, y0, spring + 0.4, 0.36, 0.05, 0.3)
        for i in range(n):
            q = s - w + 2 * w * (i + 0.5) / n
            h = w / n
            k.pipe(trim, [G(q - h, spring - h * 0.9, 0.18), G(q, spring + h * 0.35, 0.18), G(q + h, spring - h * 0.9, 0.18)], 0.15, 3)
        k.pipe(trim, [G(s + w * 0.42 * math.cos(TAU * j / 8), spring + w * 0.42 + w * 0.42 * math.sin(TAU * j / 8) * 0.8, 0.18) for j in range(9)], 0.15, 3, caps=False)
        ledge(k, trim, G, s - w * 1.4, s + w * 1.4, y0 - 0.5, 0.5, 0, 0.7)
        for y in spread(y0 + 1.6, spring - 1, 2.4):
            ledge(k, iron, G, s - w, s + w, y, 0.1, 0.05, 0.1)

    LOW = -9.0
    # --- the nave and its great end
    cube(k, red, -21.4, 7.8, 59.5, 88.0, LOW, 41, 5, False)
    k.poly(roof, (-21.4, 40.8, 59.5), (7.8, 40.8, 59.5), (7.8, 40.8, 88), (-21.4, 40.8, 88))
    cube(k, old, 7.8, 11.4, 59.4, 84.3, LOW, 13, 5)
    E = facing(X, 88.0, 0, 1)
    for e in (-1, 1):
        # its two corner towers, stepped, an open turret on each
        k.box(red, (6.2, 53, 6.0), (X + e * 11.4, LOW, 88.0))
        for q, y1 in ((8.6, 38.0), (14.4, 33.0)):
            butt(E, e * q, LOW, y1, 2.6, 5.0 if q < 10 else 4.0, 6.0)
        cx, cz = X + e * 11.4, 88.0
        k.turned(red, [(3.0, 44), (3.0, 49.6)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            hoop(k, trim, dark, round_(cx, cz, 2.78, TAU * i / 8), 0, 45, 48.8, 0.55, 0.2, 5)
            p = round_(cx, cz, 2.9, TAU * (i + 0.5) / 8)(0, 0)
            crocket(k, trim, p[0], 49.4, p[2], 0.3, 2.6, 1)
        k.turned(trim, [(3.2, 49.4), (3.4, 49.9), (3.0, 50.1), (0.1, 51.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for q in (-1, 1):
            G = facing(cx, cz + 3.0, 0, 1)
            crocket(k, trim, cx + q * 2.8, 43.4, cz + 2.7, 0.5, 5.0, 2)
    # the arch between them, three tall lights far back in it, a bronze figure over the door
    k.arch(red, off_(E, 2.2), -8.4, 8.4, LOW, 42.0, 0, 6.6, 29.5, -1.5, 5.0, 14, (0.9, 0.35), None, inside=trim)
    k.arch(trim, off_(E, -2.4), -6.6, 6.6, LOW, 36.5, 0, 5.4, 28.4, -1.5, 1.2, 14, None, red, inside=red)
    for s, y1 in ((-3.3, 27.0), (0, 28.8), (3.3, 27.0)):
        tall(k, trim, dark, off_(E, -3.55), s, 9.0, y1, 1.25, 0.3)
        for y in spread(10.5, y1 - 3, 2.6):
            ledge(k, iron, off_(E, -3.5), s - 1.2, s + 1.2, y, 0.1, 0.0, 0.12)
    ledge(k, trim, off_(E, -3.6), -5.4, 5.4, 7.6, 0.9, 0, 0.9)
    k.poly(dark, *[off_(E, -3.4)(a, b) for a, b in ((-1.6, -1.5), (1.6, -1.5), (1.6, 3.4), (0, 4.6), (-1.6, 3.4))])
    statue(k, green, E(0, 8.2, -2.4), 4.4, math.pi / 2, triangles=260)
    gallery(k, trim, dark, off_(E, 2.3), 8.0, 38.4, 2.4, 1.6)
    top(off_(E, 2.3), 8.4, 42.0)
    for e, x in ((1, 7.8), (-1, -21.4)):
        G = facing(x, 73.5, e, 0)
        great(G, 0, 17.0, 31.0, 3.6)
        for s in (-7.6, 7.6):
            butt(G, s, LOW + 4, 36, 1.9, 3.2, 5)
        gallery(k, trim, dark, G, 12.0, 35.6, 2.2, 1.7)
        top(G, 13.6, 41)
        if e > 0:
            A = facing(11.4, 71.8, 1, 0)
            for s in spread(-9, 9, 6):
                hoop(k, trim, dark, A, s, 3.0, 9.0, 1.3, 0.4, 6)
            top(A, 12.4, 13)
            # its green slope against the wall
            k.poly(copper, (11.4, 13.4, 60), (11.4, 13.4, 84), (7.8, 16.0, 84), (7.8, 16.0, 60))
    # --- the two transepts, on both sides: a tall window in each, turrets at their corners
    for z0, z1 in ((29.0, 50.2), (-19.5, 1.5)):
        cube(k, red, -35.0, 25.4, z0, z1, LOW, 42.5, 5, False)
        k.poly(roof, (-35, 42.3, z0), (25.4, 42.3, z0), (25.4, 42.3, z1), (-35, 42.3, z1))
        zc, half = (z0 + z1) / 2, (z1 - z0) / 2
        for e, x in ((1, 25.4), (-1, -35.0)):
            G = facing(x, zc, e, 0)
            great(G, 0, 9.0, 32.0, 3.4, 2)
            hoop(k, trim, dark, G, -1.8, 3.4, 7.6, 1.1, 0.35, 6)
            hoop(k, trim, dark, G, 1.8, 3.4, 7.6, 1.1, 0.35, 6)
            for s in (-half + 1.6, half - 1.6):
                k.box(red, (3.4, 49, 1.8), (s, LOW, 0.7), G)
                k.box(red, (2.9, 6.0, 2.6), (s, 40.0, -0.4), G)
                k.box(trim, (3.4, 0.7, 3.1), (s, 46.0, -0.4), G)
                k.box(red, (2.2, 2.0, 2.0), (s, 46.7, -0.4), G)
            for s in (-half + 5.4, half - 5.4):
                upright(k, red, G, s, LOW, 38, 1.0, 0, 0.7)
            top(G, half - 3.4, 42.5)
        for zz, d in ((z0, -1), (z1, 1)):
            for x in (17.0, -27.5):
                G = facing(x, zz, 0, d)
                for s in (-3.2, 0, 3.2):
                    pane(k, trim, dark, G, s, 28.0, 1.0, 3.4, 0.3)
                top(G, 7.6, 42.5)
    # --- the porch between them: one huge round arch, a deep vault, doors at the back
    for e, x in ((1, 21.5), (-1, -31.5)):
        G = facing(x, 15.2, e, 0)
        k.arch(red, G, -14, 14, LOW, 24.0, 0, 7.6, 9.4, -2.5, 9.0, 16, (1.1, 0.5), old, inside=red)
        for r, d in ((7.0, -1.6), (6.4, -3.4)):
            k.grid(trim, [[G(r * math.cos(math.pi * j / 14) * q, 9.4 + r * math.sin(math.pi * j / 14) * q, d + o) for j in range(15)] for q, o in ((1.09, 0.0), (1.0, 0.0), (1.0, -1.0))], angle=30)
        for s in (-3.6, 0, 3.6):
            hoop(k, trim, dark, off_(G, -8.9), s, -2.5, 4.6 if s else 5.6, 1.35, 0.4, 7)
        great(off_(G, -8.9), 0, 8.0, 13.4, 3.0, 3)
        for i in range(8):
            k.box(trim, (15.0, 0.35, 0.9), (0, -2.6 - 0.35 * i, 0.4 + 0.9 * i), G)
        gallery(k, trim, dark, G, 11.0, 19.6, 2.2, 1.6)
        top(G, 13.8, 24.0)
        for s in (-11.4, 11.4):
            butt(G, s, LOW, 21, 2.2, 2.6, 0)
        cube(k, red, min(x, x - e * 14), max(x, x - e * 14), 1.5, 28.9, 23.0, 24.0, 6)
    # --- the tower: a square stage with a wheel window, then eight sides, narrowing
    tx, tz = X, 15.2
    cube(k, red, tx - 14.5, tx + 14.5, tz - 14.0, tz + 14.0, 23, 55, 5, False)
    for _, G, h in onto(tx - 14.5, tx + 14.5, tz - 14.0, tz + 14.0):
        # the wheel
        n = 20
        k.poly(dark, *[G(4.0 * math.cos(TAU * j / n), 45.5 + 4.0 * math.sin(TAU * j / n), 0.05) for j in range(n)])
        k.grid(trim, [[G(r * math.cos(TAU * j / n), 45.5 + r * math.sin(TAU * j / n), d) for j in range(n)] for r, d in ((4.0, 0.05), (4.0, 0.45), (4.9, 0.45), (5.0, 0.0))], True, 30)
        for j in range(8):
            a = TAU * j / 8
            k.pipe(trim, [G(0.9 * math.cos(a), 45.5 + 0.9 * math.sin(a), 0.16), G(4.0 * math.cos(a), 45.5 + 4.0 * math.sin(a), 0.16)], 0.15, 3)
            k.pipe(trim, [G(2.6 * math.cos(a), 45.5 + 2.6 * math.sin(a), 0.16), G(2.6 * math.cos(a + TAU / 8), 45.5 + 2.6 * math.sin(a + TAU / 8), 0.16)], 0.12, 3)
        gallery(k, trim, dark, G, 8.0, 51.0, 2.6, 1.6)
        for s in (-12.6, 12.6, -9.6, 9.6):
            upright(k, red, G, s, 23, 54, 1.8, 0, 0.9 if abs(s) > 10 else 0.5)
        ledge(k, trim, G, -h - 0.6, h + 0.6, 54.4, 0.9, 0, 0.7)
    eight = lambda a, c: [(a, -c), (a, c), (c, a), (-c, a), (-a, c), (-a, -c), (-c, -a), (c, -a)]  # noqa: E731
    lv = [(55.0, 14.2, 10.4), (57.5, 13.3, 8.4), (74, 12.8, 8.0), (88, 12.3, 7.7), (94.5, 12.1, 7.6)]
    for (y0, a0, c0), (y1, a1, c1) in zip(lv, lv[1:]):
        k.grid(red, [[(tx + x, y, tz + z) for x, z in eight(a, c)] for y, a, c in ((y0, a0, c0), (mix(y0, y1, 0.5), (a0 + a1) / 2, (c0 + c1) / 2), (y1, a1, c1))], True, 15)
    for i in range(4):
        d = ((1, 0), (0, 1), (-1, 0), (0, -1))[i]
        G = facing(tx + d[0] * 12.75, tz + d[1] * 12.75, *d)
        L = lambda s, y, q=0.0, G=G: G(s, y, q - 0.03 * (y - 72))  # noqa: E731
        for s in (-3.0, 3.0):
            tall(k, trim, dark, L, s, 62.0, 84.0, 1.75, 0.5)
            upright(k, trim, L, s, 62.0, 82.0, 0.28, 0.05, 0.3)
            for y in spread(63.4, 80.5, 1.9):
                ledge(k, old, L, s - 1.7, s + 1.7, y, 0.5, 0.05, 0.25)
        for s in (-6.6, 0, 6.6):
            upright(k, red, L, s, 56, 88, 1.1, 0, 0.8)
            p = L(s, 88, 0.4)
            crocket(k, trim, p[0], 87.6, p[2], 0.45, 3.6, 1)
        ledge(k, trim, L, -7.8, 7.8, 60.0, 0.6, 0, 0.6)
        gallery(k, trim, dark, L, 7.2, 88.6, 3.4, 1.5)
        ledge(k, trim, L, -7.9, 7.9, 93.6, 0.8, 0, 0.7)
        for s in spread(-6.6, 6.6, 1.5):
            k.box(trim, (0.75, 1.3, 0.5), (s, 94.4, -0.9), G)
        # the slanting corner between: a thin window, two thick piers with a spire on each
        a = math.pi / 4 + i * math.pi / 2
        r = (12.6 + 7.9) / math.sqrt(2)
        D = facing(tx + r * math.cos(a), tz + r * math.sin(a), math.cos(a), math.sin(a))
        M = lambda s, y, q=0.0, D=D: D(s, y, q - 0.03 * (y - 72))  # noqa: E731
        tall(k, trim, dark, M, 0, 64.0, 84.0, 0.85, 0.4)
        for s in (-3.0, 3.0):
            upright(k, red, M, s, 55, 94, 1.7, -0.6, 0.9)
            p = M(s, 94, 0.0)
            crocket(k, trim, p[0], 93.6, p[2], 0.8, 8.4, 3)
        ledge(k, trim, M, -3.2, 3.2, 93.6, 0.8, 0, 0.7)
        gallery(k, trim, dark, M, 2.2, 88.6, 3.4, 1.4)
    k.poly(roof, *[(tx + x, 94.4, tz + z) for x, z in eight(12.0, 7.5)])
    # --- the choir: three tall bays each side between buttresses, an arcade under the parapet, green roofs at its foot
    cube(k, red, -20.6, 7.4, -74.0, -19.5, LOW, 38.0, 5, False)
    k.poly(roof, (-20.6, 37.8, -74), (7.4, 37.8, -74), (7.4, 37.8, -19.5), (-20.6, 37.8, -19.5))
    k.grid(roof, [[(x, y, z) for z in (-72, -21)] for x, y in ((-18.6, 38), (-6.6, 43.5), (5.4, 38))], angle=20)
    for e, x in ((1, 7.4), (-1, -20.6)):
        G = facing(x, -46.7, e, 0)
        S = -e
        for i, s in enumerate((-20.0, -6.8, 6.8, 20.0)):
            great(G, s, 14.5, 27.0, 3.0)
            for q in (-1.5, 1.5):
                hoop(k, trim, dark, G, s + q, 10.4, 13.6, 0.9, 0.3, 6)
        for s in (-26.6, -13.4, 0, 13.4, 26.6):
            butt(G, s, 0, 36, 1.8, 3.6, 5)
        gallery(k, trim, dark, G, 26.4, 31.2, 2.6, 1.7)
        top(G, 27, 38.0)
        x1 = x + e * 6.0
        cube(k, old, min(x, x1), max(x, x1), -59, -19.5, LOW, 6.4, 5)
        A = facing(x1, -39.2, e, 0)
        for s in spread(-17, 17, 5.6):
            hoop(k, trim, dark, A, s, 0.6, 4.6, 1.1, 0.35, 6)
        top(A, 19.7, 6.4)
        k.poly(*((copper, (x1, 7.0, -59), (x1, 7.0, -20), (x, 9.8, -20), (x, 9.8, -59)) if e > 0 else (copper, (x1, 7.0, -20), (x1, 7.0, -59), (x, 9.8, -59), (x, 9.8, -20))))
    W = facing(X, -74.0, 0, -1)
    great(W, 0, 12.0, 32.0, 6.0, 4)
    gallery(k, trim, dark, W, 9.0, 34.0, 2.4, 1.6)
    top(W, 9.6, 38.0)
    for s in (-9.6, 9.6):
        butt(W, s, LOW, 34, 2.2, 3.4, 5)
    for e in (-1, 1):
        # the two spired turrets at that end
        cx, cz = X + e * 13.2, -72.0
        k.box(red, (5.4, 50, 5.4), (cx, LOW, cz))
        k.box(trim, (6.2, 0.7, 6.2), (cx, 41, cz))
        for _, G, h in onto(cx - 2.7, cx + 2.7, cz - 2.7, cz + 2.7):
            tall(k, trim, dark, G, 0, 35.5, 40.0, 0.8, 0.3)
            gable(k, trim, G, 0, 41.6, 2.6, 3.6, 0.2)
            k.poly(red, G(-2.6, 41.6, 0.05), G(2.6, 41.6, 0.05), G(0, 45.2, 0.05))
        k.turned(red, [(2.4, 41.5), (2.2, 44.6), (1.3, 47.6), (0.1, 51.0)], 8, (cx, 0, cz), turn=math.pi / 8, angle=30)
        for a in (-1, 1):
            for b in (-1, 1):
                crocket(k, trim, cx + a * 2.6, 41, cz + b * 2.6, 0.5, 5.6, 2)
    # --- the Lady Chapel at the corner: seven bays of tall windows, a round end, a loggia of two arches where it joins
    lx, hz = 16.6, 6.6
    side = [(lx + hz, -61.5), (lx + hz, -84.0)]
    line = [(lx + hz, -61.5), (lx + hz, -84.0), (lx + 4.4, -89.2), (lx - 4.4, -89.2), (lx - hz, -84.0), (lx - hz, -74.0)]
    for i, (a, b) in enumerate(zip(line, line[1:])):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        ux, uz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -uz, ux)
        wall(k, old, G, -long / 2, long / 2, LOW, 3.0, 0, 5)
        wall(k, red, G, -long / 2, long / 2, 3.0, 19.0, 0, 5)
        n = max(1, round(long / 5.4))
        for j in range(n):
            s = -long / 2 + long * (j + 0.5) / n
            w = min(1.5, long / n * 0.28)
            tall(k, trim, dark, G, s, 4.4, 15.4, w, 0.4)
            upright(k, trim, G, s, 4.4, 14.0, 0.22, 0.05, 0.25)
            for q in (-0.5, 0.5):
                hoop(k, trim, dark, G, s + q * w * 1.3, -2.8, 0.6, w * 0.5, 0.25, 5)
            butt(G, s - long / 2 / n, LOW, 17.2, 1.1, 2.0, 5)
        ledge(k, trim, G, -long / 2, long / 2, 2.6, 0.6, 0, 0.6)
        gallery(k, trim, dark, G, long / 2 - 0.3, 16.0, 1.8, 1.5)
        top(G, long / 2, 19.0)
    k.poly(roof, *[(x, 19.0, z) for x, z in line + [(lx - hz, -61.5)]])
    cube(k, red, 10, 28.6, -61.6, -52.8, LOW, 22, 5, False)
    P = facing(28.6, -57.2, 1, 0)
    k.poly(old, P(-4.2, 9, 0.05), P(4.2, 9, 0.05), P(4.2, 17.5, 0.05), P(-4.2, 17.5, 0.05))
    k.arch(red, off_(P, 0.7), -4.4, 0, 6.6, 22, -2.2, 1.7, 14.6, 8.6, 0.6, 8, (0.35, 0.2), dark)
    k.arch(red, off_(P, 0.7), 0, 4.4, 6.6, 22, 2.2, 1.7, 14.6, 8.6, 0.6, 8, (0.35, 0.2), dark)
    k.arch(red, off_(P, 0.7), -4.4, 4.4, LOW, 6.6, 0, 2.6, 0.6, LOW, 1.6, 10, (0.4, 0.25), iron)
    for x in (10, 28.6):
        k.poly(red, *[(x, y, z) for y, z in (((22, -61.6), (27.5, -57.2), (22, -52.8)) if x > 20 else ((22, -52.8), (27.5, -57.2), (22, -61.6)))][::-1])
    k.poly(red, P(-4.4, 22, 0.7), P(4.4, 22, 0.7), P(0, 27.8, 0.7))
    gable(k, trim, off_(P, 0.7), 0, 22.0, 4.6, 5.8, 0.4)
    for e in (-1, 1):
        k.poly(roof, *[(x, y, z) for x, y, z in ((10, 27.5, -57.2), (28.6, 27.5, -57.2), (28.6, 22, -57.2 + e * 4.5), (10, 22, -57.2 + e * 4.5))][::e])
        p = P(e * 4.6, 0, 0.5)
        k.box(red, (1.6, 34, 1.6), (p[0], LOW, p[2]))
        crocket(k, trim, p[0], 25, p[2], 0.7, 6, 2)
    # --- the wall and the small gate at the foot of the transept, the lawn on it
    for z0, z1 in ((-30, -19.5), (50.4, 60.0)):
        cube(k, old, 13.4, 35.6, z0, z1, LOW, 3.0, 5)
        G = facing(35.6, (z0 + z1) / 2, 1, 0)
        k.arch(old, off_(G, 0.6), -5, 5, LOW, 3.4, 0, 2.4, -3.0, LOW, 1.2, 10, (0.5, 0.25), iron)
        top(off_(G, 0.6), 5, 3.4)
    return k.node("liverpool-cathedral", 7.0, 0.4, 12)


# ------------------------------------------------------------------------ St George's Hall
def st_georges_hall():
    # A Greek and Roman temple of a concert hall, 150 m of it: sixteen columns along the front ( +x ), a gabled portico at one end ( +z ),
    # a half-round one at the other, the great hall's attic over all.
    k = Kit()
    stone, trim, foot = mat("sg_stone", 0xC9B48E, 0.93), mat("sg_trim", 0xD6C5A2, 0.9), mat("sg_foot", 0xAFA083, 0.95)
    dark, roof = mat("sg_dark", 0x2B2B2B, 0.4, 0.15), mat("sg_roof", 0x76797A, 0.85, 0.1)
    bronze, iron = mat("sg_bronze", 0x4A5A4E, 0.5, 0.4), mat("sg_iron", 0x2B2E30, 0.6, 0.3)
    B, C, T = 3.6, 18.4, 23.4          # ( the floor, the tops of the columns, the top of the entablature )

    def beam(G, a, b, d=0.0, ends=True):
        """What lies on the columns: three bands, a frieze, a cornice with its teeth."""
        for y, t, q in ((C, 0.55, 0.0), (C + 0.55, 0.6, 0.12), (C + 1.15, 0.35, 0.3)):
            ledge(k, trim, G, a - (q if ends else 0), b + (q if ends else 0), y, t, d - 1.4, d + q)
        wall(k, stone, G, a, b, C + 1.5, C + 3.2, d, 4)
        cornice(k, trim, G, a, b, C + 3.2, 1.6, 1.5, 1.1)

    def column(G, s, d, r=0.82):
        k.column(trim, G, s, d, B, C, r, 12)
        k.box(trim, (r * 2.5, 0.4, r * 2.5), (s, B, d), G)

    # --- the block, and what stands before it
    cube(k, stone, -18.4, 18.4, -62, 58, -3, T, 4.6, False)
    cube(k, stone, -25.4, 18.4, -33, 28, -3, T, 4.6, False)
    k.poly(roof, (-25.4, T, -62), (25.4, T, -62), (25.4, T, 58), (-25.4, T, 58))
    # the long portico
    F = facing(25.3, -2.6, 1, 0)
    n = 16
    half = 30.8
    for i in range(n):
        s = -half + 1.2 + (2 * half - 2.4) * i / (n - 1)
        column(F, s, -1.2)
        if i < n - 1:
            q = s + (2 * half - 2.4) / (n - 1) / 2
            W = facing(18.4, -2.6, 1, 0)
            if 3 < i < 11:
                k.box(trim, (3.0, 0.4, 0.4), (q, 14.6, 0.1), W)
            hoop(k, trim, dark, W, q, B, 11.0, 1.15, 0.35, 7) if i in (6, 7, 8) else pane(k, trim, dark, W, q, B + 2.0, 0.9, 4.0, 0.3)
    beam(F, -half, half, 0)
    for e in (-1, 1):
        S = facing(21.9, -2.6 + e * half, 0, e)
        beam(S, -3.4, 3.4, 0, False)
        k.box(trim, (1.7, C - B, 1.7), (-2.6 * e * -1, B, -1.0), S)
    k.poly(trim, (18.4, C, 28.2), (18.4, C, -33.4), (25.3, C, -33.4), (25.3, C, 28.2))
    # its steps, all along
    for i in range(12):
        k.box(foot, (2 * half + 3 + 0.5 * i, 0.3, 0.55), (0, B - 0.3 * (i + 1), 0.3 + 0.55 * i), F)
    k.box(foot, (2 * half + 2.4, 6.6, 9.0), (0, -3.0, -4.2), F)
    # plain walls either side of it: square pillars half in the wall, screens between them
    for e, a, b in ((1, -62, -33.4), (1, 28.4, 57.6), (-1, -62, -33.4), (-1, 28.4, 57.6), (-1, -33, 28)):
        x = 18.4 if e > 0 else (-18.4 if abs(a) > 30 and a != -33 else -25.4)
        G = facing(x, (a + b) / 2, e, 0)
        h = (b - a) / 2
        m = max(2, round(2 * h / 5.0))
        for i in range(m + 1):
            s = -h + 1.0 + (2 * h - 2.0) * i / m
            k.box(trim, (1.5, C - B, 0.9), (s, B, 0.3), G)
            k.box(trim, (1.9, 0.9, 1.2), (s, C - 0.9, 0.35), G)
            k.box(trim, (1.9, 0.7, 1.2), (s, B, 0.35), G)
            if i < m:
                q = s + (2 * h - 2.0) / m / 2
                k.box(stone, ((2 * h - 2.0) / m - 1.5, 8.0, 0.4), (q, B, 0.1), G)
                ledge(k, trim, G, q - 1.8, q + 1.8, B + 8.0, 0.5, 0, 0.6)
                pane(k, trim, dark, G, q, B + 9.4, 1.0, 3.6, 0.25)
        beam(G, -h, h, 0.75)
        ledge(k, foot, G, -h - 1, h + 1, -3, B + 3.0, 0, 2.0)
    # --- the south end: eight columns two deep under a gable, on a cliff of steps
    P = facing(0, 77.0, 0, 1)
    k.box(foot, (46.6, B + 6, 21.0), (0, -6, -9.8), P)
    for i in range(10):
        k.box(foot, (30 + 0.6 * i, 0.36, 0.6), (0, B - 0.36 * (i + 1), 0.9 + 0.6 * i), P)
    for e in (-1, 1):
        k.box(foot, (6.0, 5.2, 7.0), (e * 20.0, -2.4, 4.0), P)
    for d in (-1.4, -7.4):
        for i in range(8):
            s = -20.6 + 41.2 * i / 7
            if d < -5 and 1 < i < 6:
                continue
            column(P, s, d, 0.95)
    for e in (-1, 1):
        S = facing(e * 22.0, 67.5, e, 0)
        for s in (-7.5, -2.5, 2.5):
            k.column(trim, S, s * -e if False else s, -1.4, B, C, 0.95, 12)
        beam(S, -9.6, 9.6, 0, False)
    beam(P, -22.2, 22.2, 0)
    temple_front(k, stone, trim, off_(P, 0.3), 22.4, T, 7.6, 20.0, 1.4)
    for e in (-1, 1):
        a, b = P(e * 23.6, T, 1.5), P(0, T + 8.2, 1.5)
        c, d = P(0, T + 8.2, -20.4), P(e * 23.6, T, -20.4)
        k.poly(roof, *((a, d, c, b) if e < 0 else (a, b, c, d)))
    for s in (-3.8, 0, 3.8):
        k.poly(dark, *[facing(0, 58.05, 0, 1)(s + q, y) for q, y in ((-1.2, B), (1.2, B), (1.2, 11.5), (-1.2, 11.5))])
    k.poly(trim, (-22, C, 58), (22, C, 58), (22, C, 77), (-22, C, 77))
    # --- the north end, half round, its columns against the wall
    c = (0, 0, -62.0)
    a0, a1 = math.pi, TAU
    k.turned(stone, [(13.6, -6), (13.6, 2), (13.6, 8), (13.6, 14), (13.6, T)], 28, c, a0=a0, a1=a1, angle=40)
    k.turned(foot, [(16.4, -6), (16.4, B - 0.6), (15.8, B), (13.6, B)], 28, c, a0=a0, a1=a1, angle=30)
    k.turned(trim, [(14.6, C), (14.6, C + 1.1), (14.9, C + 1.2), (14.9, C + 1.5), (14.6, C + 1.6), (14.6, C + 3.2), (15.4, C + 3.8), (16.0, C + 4.3), (16.0, C + 4.9), (13.4, T)], 28, c, a0=a0, a1=a1, angle=25)
    k.turned(roof, [(13.6, T), (0.1, T + 3.4)], 28, c, a0=a0, a1=a1, angle=40)
    for i in range(10):
        a = math.pi + math.pi * (i + 0.5) / 10
        G = round_(0, -62.0, 13.6, a)
        k.column(trim, G, 0, 0.75, B, C, 0.72, 10)
        if i < 9:
            H = round_(0, -62.0, 13.6, a + math.pi / 20)
            pane(k, trim, dark, H, 0, B + 2.5, 0.75, 4.6, 0.25)
            pane(k, trim, dark, H, 0, B + 9.6, 0.65, 2.4, 0.2)
    # --- the great hall over it
    cube(k, stone, -13.6, 13.6, -29.5, 24.5, T, 32.0, 4.6, False)
    k.poly(roof, (-13.6, 32, -29.5), (13.6, 32, -29.5), (13.6, 32, 24.5), (-13.6, 32, 24.5))
    for _, G, h in onto(-13.6, 13.6, -29.5, 24.5):
        ledge(k, trim, G, -h - 0.4, h + 0.4, T + 0.2, 0.9, 0, 0.5)
        cornice(k, trim, G, -h, h, 31.0, 1.5, 1.3, 1.4)
        for s in spread(-h + 1.2, h - 1.2, 5.4):
            k.box(trim, (1.1, 5.8, 0.4), (s, T + 1.2, 0.1), G)
    k.pipe(trim, [(0, 32, 0), (0, 47, 0)], 0.15, 5, 0.06)
    # --- on the terrace before it: a long low stone, four lions, lamps
    k.box(trim, (3.0, 1.0, 24.0), (56.0, -0.2, -2.6))
    k.box(stone, (2.2, 3.2, 20.0), (56.0, 0.6, -2.6))
    k.box(bronze, (2.4, 1.9, 18.6), (56.0, 1.2, -2.6))
    for z in (-36, -18, 13, 31):
        k.box(foot, (6.4, 2.8, 2.9), (60.0, -0.2, z))
        k.box(trim, (6.8, 0.4, 3.3), (60.0, 2.4, z))
        lion(k, stone, (59.6, 2.8, z), 0.0, 4.4)
    for z in (-44, -27, -9.6, 4.4, 22, 40):
        k.turned(iron, [(0.42, -0.2), (0.42, 0.7), (0.16, 1.1), (0.12, 4.4), (0.2, 4.5)], 6, (52.0, 0, z), angle=40)
        k.ball(trim, 0.34, (52.0, 4.9, z), (1, 1.2, 1), 6, 4)
    return k.node("st-georges-hall", 6.0, 0.42, 12)


# ------------------------------------------------------------------------ the Albert Dock
def albert_dock():
    # Five brick warehouses round a square of water ( the map's outlines; its middle at 116, 48 here ), on fat iron columns painted red.
    k = Kit()
    brick, brick2, stone = mat("ad_brick", 0x8C4F3C, 0.95), mat("ad_brick2", 0x7A4434, 0.96), mat("ad_stone", 0xB5A68E, 0.92)
    red, dark, slate = mat("ad_red", 0xCB4A33, 0.6), mat("ad_dark", 0x2A2B2D, 0.4, 0.15), mat("ad_slate", 0x5B5F63, 0.85)
    shop, white, wood = mat("ad_shop", 0x4A3A30, 0.5, 0.1), mat("ad_white", 0xE8E4DA, 0.6), mat("ad_wood", 0x6A4B34, 0.8)
    quay, navy = mat("ad_quay", 0x9A9286, 0.95), mat("ad_navy", 0x2B3F5C, 0.6)
    ox, oz = 116.0, 48.0
    H = 18.8
    rings = [
        [(-100.2, 75.3), (-133.6, 75.7), (-134.1, 28.5), (-118, 28.6), (-118.3, 1.5), (-133.8, 0.9), (-132.8, -34.9), (-117.1, -34.9), (-117.6, -62.5), (-132.8, -62.2), (-132.3, -98.6), (-116.6, -98.3), (-116.3, -125.9), (-131.9, -125.4), (-131.2, -173.6), (-97.2, -173), (-100.2, 50.4)],
        [(51.3, -69.5), (49.4, -71.5), (46.2, -148.6), (75.9, -149.4), (76.5, -118.4), (64.4, -118), (64.5, -96), (76.9, -96.2), (77.3, -68.4)],
        [(15, 80.2), (-5.5, 82.5), (-7.2, 59.5), (-36.1, 62.2), (-33.9, 84.9), (-81.1, 89.3), (-82.2, 74.2), (-100.0, 75.9), (-100.0, 50.4), (38.1, 37.5), (41.6, 78.1)],
        [(77.7, 1.6), (65.2, 1.8), (65.7, 24.7), (77.7, 23.8), (78.5, 55.3), (51.6, 55.8), (50.6, 38), (49.7, -25.9), (76.8, -28.1)],
        [(-11.3, -181.6), (-11.3, -169.4), (10.2, -169.2), (10.1, -182), (41.1, -181.6), (40.7, -152.8), (-40.2, -153.6), (-39.9, -182)]]
    for no, ring in enumerate(rings):
        ring = [(x + ox, z + oz) for x, z in ring]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) / 2
        if area < 0:
            ring = ring[::-1]
        k.poly(slate, *[(x, H - 0.6, z) for x, z in ring])
        for a, b in zip(ring, ring[1:] + ring[:1]):
            long = math.hypot(b[0] - a[0], b[1] - a[1])
            if long < 0.6:
                continue
            nx, nz = (b[1] - a[1]) / long, -(b[0] - a[0]) / long
            mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            G = facing(mx, mz, nx, nz)
            h = long / 2
            px, pz = mx + nx * 6 - ox, mz + nz * 6 - oz
            wet = long > 30 and -98 < px < 49 and -153 < pz < 48
            if wet:
                n = max(3, round(long / 5.7))
                w = long / n
                wall(k, brick, G, -h, h, 8.8, H, 0, 5)
                # what's behind the columns: shops, a floor over them
                wall(k, shop, G, -h, h, -1.2, 5.2, -4.4, 6)
                k.poly(dark, G(-h, 5.0, -4.4), G(-h, 5.0, 0), G(h, 5.0, 0), G(h, 5.0, -4.4))
                k.poly(quay, G(-h, 0.1, -4.6), G(h, 0.1, -4.6), G(h, 0.1, 5.4), G(-h, 0.1, 5.4))
                wide = [i for i in range(n) if n > 6 and i % 7 == 3]
                for i in range(n):
                    s0, s1 = -h + w * i, -h + w * (i + 1)
                    if i in wide:
                        k.arch(brick, G, s0, s1, 4.8, 8.8, (s0 + s1) / 2, w / 2 - 0.25, 5.0, 4.8, 4.4, 10, (0.4, 0.08), None, inside=brick2, rise=1.1)
                    else:
                        k.poly(brick, G(s0, 5.4, 0), G(s1, 5.4, 0), G(s1, 8.8, 0), G(s0, 8.8, 0))
                        ledge(k, dark, G, s0, s1, 4.8, 0.65, -0.6, 0.06)
                        for q in (0.28, 0.72):
                            glass(k, dark, stone, G, mix(s0, s1, q), 6.6, 0.72, 1.5)
                    k.poly(mat("ad_lit", 0xE9B873, 0.7), G(s0 + 0.9, 0.8, -4.3), G(s1 - 0.9, 0.8, -4.3), G(s1 - 0.9, 3.9, -4.3), G(s0 + 0.9, 3.9, -4.3))
                    for q in (0.33, 0.67):
                        upright(k, shop, G, mix(s0, s1, q), 0.8, 3.9, 0.16, -4.3, -4.2)
                for i in range(n + 1):
                    s = -h + w * i
                    s = min(max(s, -h + 0.9), h - 0.9)
                    p = G(s, 0, -0.9)
                    k.turned(red, [(1.05, 0.0), (1.05, 0.4), (0.84, 0.5), (0.8, 4.1), (1.1, 4.5), (1.1, 5.0)], 8, (p[0], 0, p[2]), angle=40)
                rows = (10.0, 13.0, 16.0)
                for i in range(n):
                    for q in (0.28, 0.72):
                        for y in rows:
                            glass(k, dark, stone, G, -h + w * (i + q), y, 0.72, 1.5)
                # chains between posts along the edge of the quay
                m = max(2, round(long / 8))
                for i in range(m + 1):
                    k.box(dark, (0.26, 1.1, 0.26), (-h + long * i / m, 0.1, 4.9), G)
            else:
                wall(k, brick, G, -h, h, -3, H, 0, 5)
                n = max(1, round(long / 3.3))
                if long > 5:
                    for i in range(n):
                        s = -h + long * (i + 0.5) / n
                        for y in (1.2, 4.6, 7.8, 11.0, 14.2):
                            if y < 2 and i % 4 == 1:
                                hoop(k, stone, red, G, s, 0.0, 3.2, 1.0, 0.25, 6)
                            else:
                                glass(k, dark, stone, G, s, y, 0.65, 1.4, 0.04, False)
            ledge(k, stone, G, -h - 0.2, h + 0.2, H - 1.1, 0.4, 0, 0.35)
            k.box(brick2, (long + 0.2, 1.1, 0.7), (0, H - 0.7, -0.25), G)
            ledge(k, stone, G, -h - 0.2, h + 0.2, H + 0.3, 0.2, -0.6, 0.25)
    # --- the dock office at the corner, a portico of iron columns on it
    x0, x1, z0, z1 = 46.6 + ox, 67.3 + ox, -174.5 + oz, -154.2 + oz
    cube(k, brick, x0, x1, z0, z1, -3, 12.6, 5, False)
    k.poly(slate, (x0, 12.4, z0), (x1, 12.4, z0), (x1, 12.4, z1), (x0, 12.4, z1))
    for nm, G, h in onto(x0, x1, z0, z1):
        for s in spread(-h + 2.4, h - 2.4, 3.8):
            for y, t in ((1.4, 2.4), (5.6, 2.2), (9.2, 1.6)):
                pane(k, stone, dark, G, s, y, 0.75, t, 0.22)
        cornice(k, stone, G, -h, h, 11.8, 1.1, 0.8)
        k.box(stone, (2 * h, 0.7, 0.5), (0, 12.9, -0.2), G)
    G = facing(74.6 + ox, -164.4 + oz, 1, 0)
    for s in (-5.8, -1.95, 1.95, 5.8):
        k.column(red, G, s, -0.9, 0.4, 8.6, 0.7, 10)
    k.box(stone, (14.4, 0.7, 8.0), (0, -0.3, -3.6), G)
    k.box(red, (14.0, 1.7, 7.4), (0, 8.6, -3.6), G)
    k.poly(red, G(-7.2, 10.3, 0.1), G(7.2, 10.3, 0.1), G(0, 13.2, 0.1))
    gable(k, red, off_(G, 0.1), 0, 10.3, 7.3, 2.9, 0.4)
    for e in (-1, 1):
        q = (G(0, 13.3, 0.4), G(e * 7.6, 10.3, 0.4), G(e * 7.6, 10.3, -7.4), G(0, 13.3, -7.4))
        k.poly(slate, *(q if e < 0 else q[::-1]))
    # --- boats at their moorings: yachts and narrow canal boats
    def boat(x, z, turn, long, hull, sail):
        c, s = math.cos(turn), math.sin(turn)
        Q = lambda u, y, w: (x + ox + u * c - w * s, y - 2.0, z + oz + u * s + w * c)  # noqa: E731
        w = long * (0.15 if sail else 0.1)
        deck = [(-0.5, 0.8), (-0.2, 1.0), (0.15, 0.95), (0.38, 0.55), (0.5, 0.0)]
        rim = [(u * long, q * w) for u, q in deck] + [(u * long, -q * w) for u, q in deck[-2::-1]]
        k.grid(hull, [[Q(u, y, v * f) for u, v in rim] for y, f in ((-0.5, 0.8), (0.95, 1.0))][::-1], True, 40)
        k.poly(white if sail else wood, *[Q(u, 0.9, v) for u, v in rim][::-1])
        if sail:
            k.box(white, (long * 0.3, 0.6, w * 1.1), Q(-0.04 * long, 0.9, 0), None, 0.85) if abs(s) < 0.5 else k.box(white, (w * 1.1, 0.6, long * 0.3), Q(-0.04 * long, 0.9, 0), None, 0.85)
            k.pipe(white, [Q(0.08 * long, 0.9, 0), Q(0.08 * long, 0.9 + long * 1.15, 0)], 0.09, 5, 0.05)
            k.pipe(navy, [Q(0.07 * long, 2.4, 0), Q(-0.38 * long, 2.5, 0)], 0.2, 5, 0.12)
            for u in (0.49, -0.49):
                k.pipe(dark, [Q(u * long, 1.0, 0), Q(0.08 * long, 0.8 + long * 1.12, 0)], 0.025, 3, caps=False)
        else:
            k.box(hull, (long * 0.72, 1.15, w * 1.7), Q(-0.05 * long, 0.9, 0)) if abs(s) < 0.5 else k.box(hull, (w * 1.7, 1.15, long * 0.72), Q(-0.05 * long, 0.9, 0))
            k.box(white, (long * 0.74, 0.12, w * 1.8), Q(-0.05 * long, 2.05, 0)) if abs(s) < 0.5 else k.box(white, (w * 1.8, 0.12, long * 0.74), Q(-0.05 * long, 2.05, 0))
    h = math.pi / 2
    for x, z, t, l, m, sail in ((-90, -140, h, 11, white, True), (-90, -118, h, 9.5, navy, True), (-90, -64, h, 10.5, white, True), (-90, -20, -h, 18, mat("ad_hullr", 0x7E2B2A, 0.6), False), (-90, 14, h, 12, white, True),
                                (-70, 41, 0.0, 17, mat("ad_hullg", 0x2E5A45, 0.6), False), (-44, 38, 0.0, 10, white, True), (-10, 33, 0.0, 9, navy, True), (40, -20, h, 10, white, True), (38, -96, h, 17, mat("ad_hullr", 0x7E2B2A, 0.6), False), (36, -124, h, 11, white, True), (10, -147, 0.0, 10, white, True), (-22, -147, math.pi, 12, navy, True)):
        boat(x, z, t, l, m, sail)
    return k.node("albert-dock", 5.0, 0.45, 12)


BUILD = {"royal-liver": royal_liver, "cunard": cunard, "port-of-liverpool": port_of_liverpool, "metropolitan-cathedral": metropolitan,
         "liverpool-cathedral": liverpool_cathedral, "st-georges-hall": st_georges_hall, "albert-dock": albert_dock}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

"""What stands round Europe's great squares for City Drive, as europe.py: Moscow's State Department Store ( the Upper Trading Rows ) and
State Historical Museum on Red Square.
  python europe_squares.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_east import kokoshniks  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_west import block, bowed, off, sides  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, facing  # noqa: E402


def steep(k, m, x0, x1, z0, z1, y0, y1, q):
    """A tall roof cut off flat: q how far in its top is."""
    a = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
    b = [(x0 + q, y1, z0 + q), (x1 - q, y1, z0 + q), (x1 - q, y1, z1 - q), (x0 + q, y1, z1 - q)]
    k.add(m, a + b, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 20)


def zigzag(k, m, F, a, b, y, step=1.5, rise=1.1, d=0.3):
    """The old Russian crown on a wall's top: a row of little gables on a ledge."""
    k.cornice(m, F, a, b, [(0, y - 0.9), (d, y - 0.3), (d, y), (0, y)])
    n = max(1, round((b - a) / step))
    for i in range(n):
        s0, s1 = mix(a, b, i / n), mix(a, b, (i + 1) / n)
        k.poly(m, F(s0, y, d), F(s1, y, d), F((s0 + s1) / 2, y + rise, d))
        k.poly(m, F(s0, y, d - 0.35), F(s1, y, d - 0.35), F((s0 + s1) / 2, y + rise, d - 0.35))
        k.add(m, [F(s0, y, d), F((s0 + s1) / 2, y + rise, d), F(s1, y, d), F(s0, y, d - 0.35), F((s0 + s1) / 2, y + rise, d - 0.35), F(s1, y, d - 0.35)], [(0, 1, 4, 3), (1, 2, 5, 4)], 20)


# ------------------------------------------------------------------------ Moscow: the Upper Trading Rows
def gum():
    # -x looks over Red Square. Three glass-roofed arcades run the whole of its length ( z ), 267 m; the gate under two green spires in the middle.
    k = Kit()
    stone, trim, dark = mat("gm_stone", 0xC6B38C, 0.92), mat("gm_trim", 0xD9CAA6, 0.9), mat("gm_dark", 0x2C3338, 0.35, 0.2)
    green, lead = mat("gm_green", 0x4B5F55, 0.65, 0.15), mat("gm_lead", 0x777E80, 0.7, 0.2)
    pale, rib = mat("gm_glass", 0x9FB4BC, 0.25, 0.25), mat("gm_rib", 0x5C6A6C, 0.6, 0.3)
    H = 18.5
    block(k, stone, -47, 47.5, -131, 131, H)
    k.poly(lead, (-47, H + 0.02, -131), (47.5, H + 0.02, -131), (47.5, H + 0.02, 131), (-47, H + 0.02, 131))
    for x0, x1 in ((-28, -11.5), (-3.5, 11), (18.5, 34.5)):
        c, r = (x0 + x1) / 2, (x1 - x0) / 2
        arc = [(c - math.cos(math.pi * i / 8) * r, H + math.sin(math.pi * i / 8) * r * 0.72) for i in range(9)]
        k.grid(pale, [[(x, y, z) for x, y in arc] for z in (-124, 124)], angle=60)
        for z in (-124, 124):
            k.poly(pale, *[(x, y, z) for x, y in arc])
        for i in range(32):
            z = -124 + 8 * i
            k.pipe(rib, [(x, y + 0.08, z) for x, y in arc], 0.13, 3, caps=False)

    def bays(F, a, b, plain=False, high=H, step=6.6):
        """The Rows' own wall: arched shop windows, an arched pair over each, small windows in twos under the cornice."""
        n = max(1, round((b - a) / step))
        w = (b - a) / n
        for i in range(n):
            s = a + (i + 0.5) * w
            bowed(k, dark, trim, F, s, 0.9, 5.2, 1.9, 0.34, False, 6)
            for q in ((0,) if plain else (-1.15, 1.15)):
                bowed(k, dark, trim, F, s + q, 7.6, 11.6, 0.95 if not plain else 1.5, 0.26, False, 5)
            for q in (-1.2, 1.2):
                pane(k, trim, dark, F, s + q, 13.8, 0.62, 2.1, 0.22, 0.0, False, False)
                if not plain:
                    gable(k, trim, F, s + q, 16.1, 0.95, 0.7, 0.25)
            if not plain:
                # The wide moulding over the pair.
                k.pipe(trim, [F(s - math.cos(math.pi * j / 6) * 2.5, 10.6 + math.sin(math.pi * j / 6) * 1.9, 0.12) for j in range(7)], 0.17, 4, caps=False)
            k.box(trim, (0.55, high - 0.6, 0.35), (a + i * w, 0, 0.1), F)
        k.box(trim, (0.55, high - 0.6, 0.35), (b, 0, 0.1), F)
        for y, d in ((6.3, 0.35), (12.7, 0.3)):
            k.cornice(trim, F, a, b, [(0, y - 0.3), (d, y), (d, y + 0.35), (0, y + 0.5)], False)
        k.cornice(trim, F, a, b, [(0, high - 0.9), (0.5, high - 0.4), (0.7, high), (0.7, high + 0.4), (0, high + 0.5)], False)

    front, back = facing(-47, 0, -1, 0), facing(47.5, 0, 1, 0)
    for a, b in ((-113, -72), (-53, -14), (14, 53), (72, 113)):
        bays(front, a, b)
        bays(back, a, b, True, H, 8.2)
    for az in (-1, 1):
        E = facing(0, az * 131, 0, az)
        bays(E, -46, -8, True)
        bays(E, 8, 46, True)
        block(k, stone, -7, 7, min(az * 131, az * 133), max(az * 131, az * 133), 22.5)
        P = facing(0, az * 133, 0, az)
        k.arch(trim, off(P, 0.12), -7, 7, 0, 10.5, 0, 2.8, 5.2, 0, 0.1, 10, (0.6, 0.3), dark)
        for s in (-4, 0, 4):
            bowed(k, dark, trim, P, s, 13, 17.6, 1.2, 0.3, False, 6)
        k.cornice(trim, P, -7, 7, [(0, 21.6), (0.6, 22.2), (0.6, 22.8), (0, 22.9)])
        steep(k, green, -7, 7, min(az * 126, az * 133), max(az * 126, az * 133), 22.6, 28, 2.6)
    # The six pavilions of the long sides: at the ends and halfway, each with its own green roof.
    for ax in (-1, 1):
        x = -49.5 if ax < 0 else 49.5
        for c in (-1, 1):
            for z, half, high, roof in ((62.5, 9.5, 22.5, 33.5), (122.5, 9.8, 21.5, 24.6)):
                x0, x1 = (x, x + 13) if ax < 0 else (x - 13, x)
                block(k, stone, x0, x1, c * z - half, c * z + half, high)
                F = facing(x, c * z, ax, 0)
                if z < 100:
                    k.arch(trim, off(F, 0.12), -4.2, 4.2, 0, 9.4, 0, 2.4, 4.6, 0, 0.1, 10, (0.6, 0.35), dark)
                    for s in (-6.9, 6.9):
                        bowed(k, dark, trim, F, s, 0.9, 5.2, 1.3, 0.3, False, 6)
                    for s in (-6.4, -2.2, 2.2, 6.4):
                        bowed(k, dark, trim, F, s, 11, 15, 1.05, 0.28, False, 6)
                else:
                    for s in (-6.4, 0, 6.4):
                        bowed(k, dark, trim, F, s, 0.9, 5.2, 1.7, 0.32, False, 6)
                        for q in (-1.1, 1.1):
                            bowed(k, dark, trim, F, s + q, 7.6, 11.6, 0.9, 0.24, False, 5)
                            pane(k, trim, dark, F, s + q, 14.2, 0.7, 3.2, 0.24, 0.0, False, False)
                for i in range(6 if z < 100 else 0):
                    pane(k, trim, dark, F, -7 + i * 2.8, 17.4, 0.6, 2.2, 0.24, 0.0, False, False)
                for s in (-half + 0.5, half - 0.5):
                    k.box(trim, (1.0, high - 0.5, 0.4), (s, 0, 0.12), F)
                for y in (6.3, 10.2 if z < 100 else 12.8):
                    k.cornice(trim, F, -half, half, [(0, y - 0.3), (0.35, y), (0.35, y + 0.35), (0, y + 0.5)])
                k.cornice(trim, F, -half, half, [(0, high - 1.0), (0.6, high - 0.4), (0.8, high), (0.8, high + 0.4), (0, high + 0.5)])
                for e in (-1, 1):
                    k.cornice(trim, facing(x - ax * 6.5, c * z + e * half, 0, e), -6.5, 6.5, [(0, high - 1.0), (0.5, high - 0.4), (0.5, high + 0.4), (0, high + 0.5)])
                if z < 100:
                    steep(k, green, x0, x1, c * z - half + 2.6, c * z + half - 2.6, high, roof, 4.4)
                    block(k, green, x0 + 4.6, x1 - 4.6, c * z - 2.4, c * z + 2.4, roof + 0.9, roof)
                    for e in (-1, 1):
                        k.pipe(green, [((x0 + x1) / 2, roof, c * z + e * 2.3), ((x0 + x1) / 2, roof + 3.6, c * z + e * 2.3)], [0.22, 0.03], 5)
                    for s in (-2.4, 2.4):
                        k.box(green, (1.3, 2.6, 2.4), (s, high + 1.4, -2.1), F)
                        k.poly(dark, F(s - 0.4, high + 1.8, -0.88), F(s + 0.4, high + 1.8, -0.88), F(s + 0.4, high + 3.4, -0.88), F(s - 0.4, high + 3.4, -0.88))
                        gable(k, green, off(F, -1.6), s, high + 4.0, 0.9, 1.0, 0.8)
                else:
                    slated(k, green, x0, x1, c * z - half, c * z + half, high + 0.3, roof, 5, "z")
    # The gate: a great arch, five storeys of carving over it, two square towers with tall green spires.
    for ax in (-1, 1):
        x = -49.8 if ax < 0 else 49.8
        x0, x1 = (x, x + 16) if ax < 0 else (x - 16, x)
        block(k, stone, x0, x1, -13.8, 13.8, 22)
        block(k, stone, x0, x1, -10, 10, 27.6 if ax < 0 else 24)
        F = facing(x, 0, ax, 0)
        G = off(F, 0.14)
        k.arch(trim, G, -6.2, 6.2, 0, 11.2, 0, 3.7, 5.6, 0, 0.12, 14, (0.9, 0.5), dark)
        k.pipe(trim, [F(-math.cos(math.pi * j / 12) * 5.4, 5.6 + math.sin(math.pi * j / 12) * 5.4, 0.3) for j in range(13)], 0.3, 5)
        for s in (-12, 12):
            for q in (-1.0, 1.0):
                bowed(k, dark, trim, F, s + q * 0.9, 13.4, 17.6, 0.75, 0.24, False, 5)
            bowed(k, dark, trim, F, s, 1, 5.6, 1.0, 0.3, False, 6)
            bowed(k, dark, trim, F, s, 7.6, 11.4, 1.1, 0.3, False, 6)
        for s in (-8.2, 8.2):
            for y in (7.4, 13.2):
                pane(k, trim, dark, F, s, y, 0.9, 3.4, 0.36, 0.0, True)
                gable(k, trim, F, s, y + 4.0, 1.6, 1.3, 0.4)
        for i in range(4):
            bowed(k, dark, trim, F, -4.5 + 3 * i, 13.2, 17.4, 1.05, 0.28, False, 6)
        if ax < 0:
            for i in range(9):
                pane(k, trim, dark, F, -8 + 2 * i, 21.4, 0.5, 2.2, 0.24, 0.0, False, False)
        for y, h in ((12, 13.8), (19.4, 13.8)):
            k.cornice(trim, F, -h, h, [(0, y - 0.4), (0.45, y), (0.45, y + 0.4), (0, y + 0.6)])
        k.cornice(trim, F, -13.8, 13.8, [(0, 21.2), (0.6, 21.8), (0.6, 22.3), (0, 22.5)])
        for s in (-13.3, -10.2, -6.6, 6.6, 10.2, 13.3):
            k.box(trim, (0.8, 21, 0.45), (s, 0, 0.14), F)
        for c in (-1, 1):
            k.box(green, (3.8, 1.4, 9), (c * 11.9, 22.2, -5), F, 0.6)
        if ax > 0:
            slated(k, green, x0, x1, -10, 10, 24, 29, 5, "z")
            continue
        for e in range(4):
            fx, fz = SIDES[e]
            half = 10 if fx else 8
            k.cornice(trim, facing((x0 + x1) / 2 + fx * 8, fz * 10, fx, fz), -half, half, [(0, 26.2), (0.6, 27), (0.9, 27.6), (0.9, 28.1), (0, 28.2)])
        steep(k, green, x0 + 1.2, x1 - 1.2, -5.6, 5.6, 28, 35, 2.4)
        fence_y = 35
        for s in (-3.2, -1.6, 0, 1.6, 3.2):
            k.pipe(green, [(x0 + 3.6, fence_y, s), (x0 + 3.6, fence_y + 1.6, s)], 0.09, 4)
        k.pipe(green, [(x0 + 3.6, fence_y + 1.2, -3.2), (x0 + 3.6, fence_y + 1.2, 3.2)], 0.09, 4)
        for s in (-2.6, 0, 2.6):
            k.poly(dark, F(s - 0.5, 29.6, -1.0), F(s + 0.5, 29.6, -1.0), F(s + 0.5, 31.2, -1.45), F(s - 0.5, 31.2, -1.45))
            gable(k, green, off(F, -1.6), s, 31.2, 0.9, 0.9, 0.9)
        for c in (-1, 1):
            z, cx = c * 7.6, x0 + 3.4
            q = math.sqrt(2)
            k.turned(green, [(3.0 * q, 28), (1.45 * q, 38)], 4, (cx, 0, z), turn=TAU / 8, angle=15)
            k.turned(green, [(1.45 * q, 38), (1.9 * q, 38.4), (1.9 * q, 38.8), (1.35 * q, 39), (1.35 * q, 42), (1.8 * q, 42.4), (1.8 * q, 42.8), (1.3 * q, 43), (0.1, 51.5)], 4, (cx, 0, z), turn=TAU / 8, angle=15)
            for ox, oz in SIDES:
                T = facing(cx + ox * 1.36, z + oz * 1.36, ox, oz)
                k.poly(dark, T(-0.6, 39.3, 0.04), T(0.6, 39.3, 0.04), T(0.6, 41.6, 0.04), T(-0.6, 41.6, 0.04))
                D = facing(cx + ox * 2.7, z + oz * 2.7, ox, oz)
                k.poly(dark, D(-0.5, 29.8, 0.1), D(0.5, 29.8, 0.1), D(0.5, 31.6, 0.1), D(-0.5, 31.6, 0.1))
                gable(k, green, off(D, -0.8), 0, 31.6, 0.95, 1.1, 0.95)
            k.pipe(green, [(cx, 51.2, z), (cx, 55, z)], 0.07, 4)
            k.poly(green, (cx, 53.4, z), (cx, 54.6, z), (cx + 0.1, 54.4, z + 1.3), (cx + 0.1, 53.6, z + 1.3))
    return k.node("gum", 7.0, 0.52, 12)


# ------------------------------------------------------------------------ Moscow: the State Historical Museum
def historical_museum():
    # +z looks down Red Square, -z over the Manege square. Dark red brick, every wall crowned; silver tents and gilded eagles.
    k = Kit()
    brick, trim, dark = mat("hm_brick", 0x8E4235, 0.92), mat("hm_trim", 0xA85B49, 0.9), mat("hm_dark", 0x2A2526, 0.4, 0.15)
    tin, gold, sash = mat("hm_tin", 0xC3C8CA, 0.42, 0.4), mat("hm_gold", 0xE0B347, 0.26, 0.65), mat("hm_sash", 0xB99A5B, 0.7)

    def tent(x, z, r, y0, y1, n=8, m=tin, turn=None):
        k.turned(m, [(r, y0), (r * 0.08, y1)], n, (x, 0, z), turn=math.pi / n if turn is None else turn, angle=15)

    def eagle(x, y, z, q=1.0):
        k.ball(gold, 0.34 * q, (x, y + 0.2 * q, z), segs=7, rings=5)
        k.box(gold, (0.12 * q, 1.5 * q, 0.5 * q), (x, y + 0.5 * q, z))
        for c in (-1, 1):
            k.poly(gold, (x, y + 0.8 * q, z), (x + c * 0.95 * q, y + 1.1 * q, z), (x + c * 0.8 * q, y + 2.0 * q, z), (x, y + 1.6 * q, z))

    def storey(F, a, b, rows, step):
        n = max(1, round((b - a) / step))
        w = (b - a) / n
        for i in range(n):
            s = a + (i + 0.5) * w
            for y0, y1, half, round_ in rows:
                if round_:
                    bowed(k, dark, trim, F, s, y0, y1, half, 0.3, True, 6)
                else:
                    pane(k, trim, dark, F, s, y0, half, y1 - y0, 0.28, 0.0, True, True)
                    gable(k, trim, F, s, y1 + 0.3, half + 0.6, half + 0.3, 0.3)
            if i:
                k.box(trim, (0.5, rows[-1][1] + 1, 0.3), (a + i * w, 0, 0.1), F)

    # The long body: two and a half storeys, its own crown all the way along; five square bays that stand higher.
    block(k, brick, -25, 25, -55, 55, 17.6)
    slated(k, tin, -25, -13.5, -46, 47, 17.6, 21, 3, "z")
    slated(k, tin, 13.5, 25, -46, 47, 17.6, 21, 3, "z")
    block(k, brick, -14, 14, -37, 47, 20.4)
    slated(k, tin, -14, 14, -37, 47, 20.4, 28.5, 6, "z")
    for ax in (-1, 1):
        F = facing(ax * 25, 0, ax, 0)
        f = -ax  # ( s runs along -z on the +x side )
        rows = ((1.4, 5.0, 1.0, True), (7.6, 12.0, 0.95, True), (13.6, 15.6, 0.7, False))
        for z0, z1, high, peak in ((-44, -27, 23, 29), (-24.5, -14.5, 21.5, 31), (12.5, 22.5, 21.5, 31), (24, 39, 20, 25)):
            x0, x1 = (ax * 26.4, ax * 15) if ax < 0 else (15, 26.4)
            block(k, brick, x0, x1, z0, z1, high)
            G = facing(ax * 26.4, (z0 + z1) / 2, ax, 0)
            h = (z1 - z0) / 2
            storey(G, -h + 0.6, h - 0.6, ((1.4, 5.0, 1.0, True), (7.6, 12.2, 1.0, True), (14.2, 17.4, 0.9, True)), 4.2)
            zigzag(k, trim, G, -h, h, high - 0.2, 1.7, 1.2)
            k.turned(tin, [(1.0, high + 0.2), (0.05, peak)], 4, ((x0 + x1) / 2, 0, (z0 + z1) / 2), (5.3 * 1.414, h * 1.35), turn=TAU / 8, angle=15)
            k.pipe(gold, [((x0 + x1) / 2, peak - 0.3, (z0 + z1) / 2), ((x0 + x1) / 2, peak + 1.8, (z0 + z1) / 2)], [0.14, 0.03], 5)
        for a, b in ((-14.5, 12.5), (39, 47), (-55, -44)):
            a, b = sorted((f * a, f * b))
            storey(F, a, b, rows, 4.4)
            zigzag(k, trim, F, a, b, 17.4, 1.7, 1.1)
        for y in (6.4, 12.9):
            k.cornice(trim, F, -55, 55, [(0, y - 0.3), (0.3, y), (0.3, y + 0.3), (0, y + 0.45)], False)

    # Red Square's front: the twin towers, the stacked gables and tent between them, a turret at each corner, the porch below.
    S = facing(0, 55, 0, 1)
    block(k, brick, -10.5, 10.5, 44, 55, 27)
    kokoshniks_y = 27
    for i, (n, w, y) in enumerate(((5, 3.6, 27), (3, 3.6, 29.4), (1, 4.4, 31.6))):
        for j in range(n):
            s = (j - (n - 1) / 2) * w
            k.poly(brick, S(s - w / 2, y, 0.1 - i * 0.9), S(s + w / 2, y, 0.1 - i * 0.9), S(s + w * 0.42, y + w * 0.4, 0.1 - i * 0.9), S(s, y + w * 0.78, 0.1 - i * 0.9), S(s - w * 0.42, y + w * 0.4, 0.1 - i * 0.9))
            k.pipe(trim, [S(s - w / 2, y, 0.2 - i * 0.9), S(s - w * 0.42, y + w * 0.4, 0.2 - i * 0.9), S(s, y + w * 0.78, 0.2 - i * 0.9), S(s + w * 0.42, y + w * 0.4, 0.2 - i * 0.9), S(s + w / 2, y, 0.2 - i * 0.9)], 0.22, 4)
    block(k, brick, -9, 9, 45, 54.2, 29.4, 27)
    block(k, brick, -5.4, 5.4, 45, 53.3, 31.8, 29.4)
    steep(k, tin, -9, 9, 44, 53.4, 29.2, 39.5, 4.2)
    for i in range(5):
        k.pipe(tin, [(-4 + 2 * i, 39.4, 49), (-4 + 2 * i, 40.6, 49)], 0.08, 4)
    for s in (-5.2, 0, 5.2):
        bowed(k, sash, trim, S, s, 15.4, 20.6 if s else 21.2, 1.15 if s else 1.6, 0.4, True, 8)
        bowed(k, dark, None, off(S, 0.03), s, 15.7, 20.3 if s else 20.9, 0.9 if s else 1.3, 0.3, False, 8)
    for i in range(6):
        bowed(k, dark, trim, S, -7.5 + 3 * i, 23, 25.4, 0.6, 0.24, False, 5)
    for y in (14.2, 22.2, 26.6):
        k.cornice(trim, S, -10.5, 10.5, [(0, y - 0.35), (0.4, y), (0.4, y + 0.35), (0, y + 0.5)], False)
    for c in (-1, 1):
        x, z, w = c * 14.2, 51, 4.1
        block(k, brick, x - w, x + w, z - w, z + w + 0.6, 33)
        for F, h, (ax, az) in sides(x - w, x + w, z - w, z + w + 0.6):
            if az >= 0:
                bowed(k, sash, trim, F, 0, 15.2, 20.8, 1.5, 0.45, True, 8)
                bowed(k, dark, None, off(F, 0.03), 0, 15.5, 20.5, 1.2, 0.3, False, 8)
            for s in (-1.7, 0, 1.7):
                bowed(k, dark, trim, F, s, 25.4, 28.4, 0.55, 0.24, False, 5)
            for s in (-h + 0.4, h - 0.4):
                k.box(trim, (0.8, 33, 0.35), (s, 0, 0.1), F)
            for y in (14.2, 23.4, 29.6):
                k.cornice(trim, F, -h, h, [(0, y - 0.35), (0.4, y), (0.4, y + 0.35), (0, y + 0.5)])
            zigzag(k, trim, F, -h, h, 33, 1.6, 1.4, 0.5)
        k.turned(brick, [(3.1, 33), (3.1, 35.6)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        kokoshniks(k, trim, brick, x, z, 3.0, 35.4, 8, 1.7)
        k.turned(brick, [(2.6, 35.6), (1.5, 40.6)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        k.turned(trim, [(1.5, 40.4), (1.9, 40.8), (1.7, 41.3)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        tent(x, z, 1.6, 41.2, 47)
        eagle(x, 47, z, 1.15)
        # The corner's turret: eight-sided, a ribbed silver cap.
        x, z = c * 23, 52
        k.turned(brick, [(3.3, 0), (3.3, 25)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        for i in range(8):
            T = around(TAU * i / 8, 3.3 * math.cos(math.pi / 8), 0, x, z)
            bowed(k, dark, trim, T, 0, 16.4, 21, 0.75, 0.28, True, 6)
            if i in (0, 1, 2, 3, 4):
                bowed(k, dark, trim, T, 0, 7.6, 12, 0.75, 0.28, False, 6)
        for y in (6.4, 13.6, 22.6):
            k.turned(trim, [(3.35, y - 0.4), (3.75, y), (3.75, y + 0.4), (3.35, y + 0.6)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        k.turned(trim, [(3.35, 24), (3.9, 25), (3.9, 25.6), (3.3, 25.7)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        rows = [(3.3, 25.6), (2.5, 27.4), (1.7, 28.8), (1.3, 29.8)]
        k.grid(tin, [[(x + math.cos(TAU * j / 32) * (r + (0.14 if j % 2 else -0.1)), y, z + math.sin(TAU * j / 32) * (r + (0.14 if j % 2 else -0.1))) for j in range(32)] for r, y in rows], True, 10)
        k.turned(tin, [(1.3, 29.7), (1.75, 30.2), (1.5, 31.2), (0.3, 32)], 12, (x, 0, z), angle=25)
        eagle(x, 32, z, 0.8)
    # The porch: a lower front with its own crown, a silver tent on each shoulder.
    block(k, brick, -11, 11, 55, 58.6, 15)
    block(k, brick, -20.5, 20.5, 55, 57.6, 10.2)
    P = facing(0, 58.6, 0, 1)
    for c in (-1, 1):
        block(k, brick, min(c * 6, c * 11), max(c * 6, c * 11), 55, 59.6, 15.4)
        Q = facing(c * 8.5, 59.6, 0, 1)
        bowed(k, sash, trim, Q, 0, 3, 9.4, 1.35, 0.42, True, 8)
        bowed(k, dark, None, off(Q, 0.03), 0, 3.3, 9.1, 1.1, 0.3, False, 8)
        zigzag(k, trim, Q, -2.5, 2.5, 15.4, 1.25, 1.1, 0.45)
        k.cornice(trim, Q, -2.5, 2.5, [(0, 10.6), (0.35, 11), (0.35, 11.4), (0, 11.5)])
        for s in (-1.2, 1.2):
            bowed(k, dark, trim, Q, s, 12, 14, 0.5, 0.22, False, 5)
        k.turned(brick, [(2.3, 15.4), (2.3, 17)], 8, (c * 8.5, 0, 56.6), turn=math.pi / 8, angle=15)
        kokoshniks(k, trim, brick, c * 8.5, 56.6, 2.2, 17, 8, 1.3)
        tent(c * 8.5, 56.6, 2.0, 17.6, 23.6)
        k.pipe(gold, [(c * 8.5, 23.2, 56.6), (c * 8.5, 25, 56.6)], [0.12, 0.03], 5)
        W = facing(c * 15.6, 57.6, 0, 1)
        bowed(k, dark, trim, W, 0, 2.2, 7.6, 1.6, 0.42, True, 8)
        zigzag(k, trim, W, -4.6, 4.6, 10.2, 1.5, 1.1, 0.45)
        k.turned(tin, [(3.4 * 1.414, 10.6), (0.1, 16.6)], 4, (c * 18, 0, 54.4), turn=TAU / 8, angle=15)
    zigzag(k, trim, P, -6, 6, 15, 1.5, 1.1, 0.4)
    for s in (-1.4, 1.4):
        bowed(k, dark, trim, P, s, 9.8, 13.2, 0.75, 0.3, True, 6)
    # The door under its onion-shaped gable.
    k.poly(trim, *[P(s * 3.3, 1.6 + y * 5.8, 0.35) for s, y in ((-1, 0), (1, 0), (1, 0.45), (0.78, 0.66), (0.4, 0.8), (0.12, 0.92), (0, 1.08), (-0.12, 0.92), (-0.4, 0.8), (-0.78, 0.66), (-1, 0.45))])
    k.poly(dark, P(-1.5, 0, 0.42), P(1.5, 0, 0.42), P(1.5, 3.4, 0.42), P(0, 4.6, 0.42), P(-1.5, 3.4, 0.42))
    k.box(trim, (7.4, 0.5, 1.6), (0, 0, 0.6), P)

    # The Manege side: two eight-sided towers, a gabled middle, a small tent over the door.
    N = facing(0, -55, 0, -1)
    block(k, brick, -14.5, 14.5, -55, -37, 25.6)
    slated(k, tin, -14.5, 14.5, -55, -37, 25.6, 34, 7, "x")
    storey(N, -13.5, 13.5, ((1.4, 5.0, 1.1, True), (8, 13, 1.15, True), (15.4, 20, 1.0, True), (21.8, 24, 0.7, False)), 4.6)
    zigzag(k, trim, N, -14.5, 14.5, 25.6, 1.7, 1.4, 0.45)
    for y in (6.6, 14, 21):
        k.cornice(trim, N, -14.5, 14.5, [(0, y - 0.35), (0.4, y), (0.4, y + 0.35), (0, y + 0.5)])
    for c in (-1, 1):
        x, z = c * 19.6, -50.4
        block(k, brick, x - 5.2, x + 5.2, z - 5.2, z + 5.2, 19)
        for F, h, (ax, az) in sides(x - 5.2, x + 5.2, z - 5.2, z + 5.2):
            zigzag(k, trim, F, -h, h, 19, 1.7, 1.3, 0.4)
            if az <= 0:
                for s in (-2.2, 2.2):
                    bowed(k, dark, trim, F, s, 8, 12.8, 0.95, 0.32, True, 6)
                    bowed(k, dark, trim, F, s, 1.4, 5, 0.95, 0.32, False, 6)
                    bowed(k, dark, trim, F, s, 14.4, 17.2, 0.8, 0.28, False, 5)
        for r, y0, y1 in ((4.7, 19, 27), (3.8, 27, 34)):
            k.turned(brick, [(r, y0), (r, y1)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
            k.turned(trim, [(r, y1 - 1), (r + 0.5, y1 - 0.2), (r + 0.5, y1 + 0.3), (r - 0.4, y1 + 0.4)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
            for i in range(8):
                T = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
                bowed(k, dark, trim, T, 0, y0 + 1.6, y1 - 1.8, 0.8, 0.28, False, 6)
        kokoshniks(k, trim, brick, x, z, 4.4, 27.2, 8, 1.9)
        kokoshniks(k, trim, brick, x, z, 3.5, 34.2, 8, 1.6)
        k.turned(brick, [(3.3, 34.3), (2.0, 39)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        k.turned(trim, [(2.0, 38.8), (2.4, 39.2), (2.1, 39.7)], 8, (x, 0, z), turn=math.pi / 8, angle=15)
        tent(x, z, 2.1, 39.6, 47)
        eagle(x, 47, z, 1.15)
    block(k, brick, -4.5, 4.5, -59, -55, 13)
    D = facing(0, -59, 0, -1)
    k.arch(trim, off(D, 0.12), -3.4, 3.4, 0, 7.6, 0, 1.9, 3.9, 0, 0.1, 10, (0.5, 0.3), dark)
    zigzag(k, trim, D, -4.5, 4.5, 13, 1.5, 1.2, 0.4)
    for s in (-1.8, 1.8):
        bowed(k, dark, trim, D, s, 8.6, 11.6, 0.8, 0.28, False, 6)
    k.turned(brick, [(3.0, 13), (3.0, 18.6)], 8, (0, 0, -56.6), turn=math.pi / 8, angle=15)
    kokoshniks(k, trim, brick, 0, -56.6, 2.8, 18.4, 8, 1.5)
    tent(0, -56.6, 2.6, 19, 27)
    eagle(0, 27, -56.6, 0.8)
    return k.node("historical-museum", 5.0, 0.5, 14)


# ------------------------------------------------------------------------ Moscow: the Kremlin's wall along Red Square
def kremlin_wall():
    # +x looks on Red Square. From the Nikolskaya tower ( z -101 ) past the Senate tower ( 56 ) nearly to the Spasskaya; the mausoleum before it.
    k = Kit()
    brick, white, dark = mat("kw_brick", 0x8E3B30, 0.92), mat("kw_white", 0xE3DBCB, 0.86), mat("kw_dark", 0x241F1E, 0.6)
    green, gold, ruby = mat("kw_green", 0x4C8A74, 0.55, 0.15), mat("kw_gold", 0xE6B946, 0.24, 0.65), mat("kw_ruby", 0xC4262A, 0.25, 0.2)
    red, black, grey = mat("kw_granite", 0x7C3A33, 0.42), mat("kw_black", 0x24252A, 0.3), mat("kw_grey", 0xA6A29A, 0.85)
    fir, bark = mat("kw_fir", 0x4A6660, 0.95), mat("kw_bark", 0x4A3A2E, 0.95)

    # The wall: a ledge near its top, and the swallow-tailed battlements.
    def wall(a, b, H=12.0):
        (x0, z0), (x1, z1) = a, b
        long = math.hypot(x1 - x0, z1 - z0)
        t = ((x1 - x0) / long, (z1 - z0) / long)
        out = (t[1], -t[0])
        F = lambda s, y, d=0.0: (x0 + t[0] * s + out[0] * d, y, z0 + t[1] * s + out[1] * d)  # noqa: E731
        k.box(brick, (long, H, 4.0), (long / 2, 0, 0), F)
        k.cornice(white, F, 0, long, [(2.0, H - 0.9), (2.3, H - 0.7), (2.3, H - 0.4), (2.0, H - 0.3)], False)
        n = round(long / 2.6)
        w = long / n
        for i in range(n):
            s = (i + 0.5) * w
            shape = [(-0.8, 0), (0.8, 0), (0.8, 2.3), (0.45, 2.5), (0, 1.75), (-0.45, 2.5), (-0.8, 2.3)]
            c, d = 1.95, 1.25
            for e in (c, d):
                k.poly(brick, *[F(s + q, H + y, e) for q, y in shape[:2]], F(s + 0.8, H + 1.75, e), F(s - 0.8, H + 1.75, e))
                for g in (-1, 1):
                    k.poly(brick, F(s, H + 1.75, e), F(s + g * 0.8, H + 1.75, e), F(s + g * 0.8, H + 2.3, e), F(s + g * 0.45, H + 2.5, e))
            ring = shape[1:] + shape[:1]
            k.grid(brick, [[F(s + q, H + y, c) for q, y in ring], [F(s + q, H + y, d) for q, y in ring]], angle=20)
    wall((-10, -94), (-10, 51.5))
    wall((-9.5, 60.5), (-18.5, 204))

    # The Senate tower.
    block(k, brick, -13, -4.5, 51, 61, 19)
    for F, h, _ in sides(-13, -4.5, 51, 61):
        k.cornice(white, F, -h, h, [(0, 18), (0.35, 18.4), (0.35, 19), (0, 19.1)])
        bowed(k, dark, white, F, 0, 13.4, 16.4, 0.7, 0.24, False, 5)
    steep(k, green, -13, -4.5, 51, 61, 19, 27, 2.6)
    for F, h, (ax, az) in sides(-12.2, -5.3, 51.8, 60.2):
        for s in (-1.3, 1.3):
            k.box(brick, (1.3, 2.2, 1.8), (s, 19.6, -0.4), F)
            k.poly(dark, F(s - 0.35, 19.9, 0.53), F(s + 0.35, 19.9, 0.53), F(s + 0.35, 21.4, 0.53), F(s - 0.35, 21.4, 0.53))
            gable(k, green, off(F, -1.3), s, 21.8, 0.9, 1.0, 1.9)
    block(k, brick, -10.6, -6.9, 53.6, 58.4, 30.4, 27)
    for F, h, _ in sides(-10.6, -6.9, 53.6, 58.4):
        for s in (-h + 0.25, h - 0.25):
            k.box(white, (0.5, 3.4, 0.3), (s, 27, 0.02), F)
        for s in (-0.85, 0.85):
            bowed(k, dark, white, F, s, 27.5, 29.8, 0.5, 0.2, False, 5)
        k.cornice(white, F, -h, h, [(0, 30), (0.4, 30.4), (0.4, 30.8), (0, 30.9)])
    k.turned(green, [(2.9 * 1.3, 30.8), (0.1, 35.4)], 4, (-8.75, 0, 56), turn=TAU / 8, angle=15)
    k.pipe(gold, [(-8.75, 35, 56), (-8.75, 38.4, 56)], [0.12, 0.04], 5)
    k.poly(gold, (-8.75, 36.8, 56), (-8.75, 38, 56), (-8.75, 37.8, 57.5), (-8.75, 37.0, 57.5))

    # The Nikolskaya tower: a red square foot, and white lace all the way up to its green tent and ruby star.
    cx, cz = -3.2, -101.2
    block(k, brick, -13.5, 3, -109, -93.5, 23.6)
    block(k, brick, 2.5, 14.5, -107.5, -94, 17.6)
    for F, h, (ax, az) in sides(-13.5, 3, -109, -93.5):
        for s in (-h + 0.6, h - 0.6):
            k.box(white, (1.1, 23.4, 0.4), (s, 0, 0.12), F)
        k.cornice(white, F, -h, h, [(0, 21.6), (0.4, 22), (0.4, 22.6), (0.8, 23.2), (0.8, 23.8), (0, 24)])
        n = 9
        for i in range(n):
            s = -h + (i + 0.5) * 2 * h / n
            k.pipe(white, [F(s + math.cos(math.pi * j / 5) * h / n, 20.4 + math.sin(math.pi * j / 5) * 1.3, 0.12) for j in range(6)], 0.13, 4)
        for s in (-h + 0.9, h - 0.9):
            # A pinnacle on each corner.
            k.box(white, (1.7, 4.4, 1.7), (s, 23.8, -0.9), F)
            k.box(dark, (0.6, 2.8, 1.8), (s, 24.6, -0.9), F)
            k.turned(white, [(1.35, 28), (0.05, 33.4)], 4, F(s, 0, -0.9), turn=TAU / 8, angle=15)
        k.cornice(white, F, -h, h, [(-0.5, 23.8), (-0.3, 23.8), (-0.3, 25.2), (-0.5, 25.2)], False)
    for F, h, (ax, az) in sides(2.5, 14.5, -107.5, -94):
        if ax < 0:
            continue
        k.cornice(white, F, -h, h, [(0, 16.2), (0.4, 16.7), (0.6, 17.4), (0.6, 18), (0, 18.1)])
        for s in (-h + 0.5, h - 0.5):
            k.box(white, (0.9, 17, 0.35), (s, 0, 0.1), F)
        if ax:
            k.arch(white, off(F, 0.12), -3.6, 3.6, 0, 8.4, 0, 2.5, 4.4, 0, 0.1, 10, (0.8, 0.35), dark)
            k.pipe(white, [F(s, y, 0.25) for s, y in ((-4.6, 8), (-4.4, 9.6), (-2.6, 11.4), (0, 14.4), (2.6, 11.4), (4.4, 9.6), (4.6, 8))], 0.28, 5)
            bowed(k, mat("kw_icon", 0xA8823E, 0.5, 0.2), white, F, 0, 9.4, 12, 0.8, 0.28, False, 6)
            for s in (-5.4, 5.4):
                k.box(white, (0.7, 17, 0.4), (s, 0, 0.12), F)
        else:
            for s in (-2.4, 2.4):
                bowed(k, dark, white, F, s, 8, 12, 0.7, 0.26, False, 6)
    for r0, r1, y0, y1, w, high in ((6.4, 5.6, 23.6, 38.4, 1.15, 10.6), (4.2, 3.6, 40, 53, 0.72, 9.4)):
        k.turned(brick, [(r0, y0), (r1, y1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=15)
        for i in range(8):
            a = TAU * i / 8
            c = math.cos(math.pi / 8)
            G = lambda s, y, d=0.0, a=a: around(a, mix(r0, r1, (y - y0) / (y1 - y0)) * c, 0, cx, cz)(s, y, d)  # noqa: E731,B023
            # The edges, a tall pointed window in white stone, small ones over it.
            half = r0 * math.sin(math.pi / 8)
            k.pipe(white, [G(half, y0, 0.05), G(half * r1 / r0, y1, 0.05)], 0.34 if r0 > 5 else 0.26, 5)
            k.poly(dark, G(-w * 0.72, y0 + 2, 0.08), G(w * 0.72, y0 + 2, 0.08), G(w * 0.72, y0 + high * 0.72, 0.08), G(0, y0 + high, 0.08), G(-w * 0.72, y0 + high * 0.72, 0.08))
            k.pipe(white, [G(-w, y0 + 1.6, 0.15), G(-w, y0 + high * 0.72, 0.15), G(0, y0 + high + 0.8, 0.15), G(w, y0 + high * 0.72, 0.15), G(w, y0 + 1.6, 0.15)], 0.24 if r0 > 5 else 0.18, 4)
            k.pipe(white, [G(0, y0 + 2, 0.15), G(0, y0 + high, 0.15)], 0.12, 4)
            k.pipe(white, [G(-half * 0.9, y1 - 2.4, 0.12), G(0, y1 - 0.8, 0.12), G(half * 0.9, y1 - 2.4, 0.12)], 0.16, 4)
        k.turned(white, [(r1, y1 - 0.8), (r1 + 0.9, y1), (r1 + 0.9, y1 + 0.5), (r1 + 0.2, y1 + 0.6)], 8, (cx, 0, cz), turn=math.pi / 8, angle=15)
        for i in range(16):
            a = TAU * i / 16
            k.box(white, (0.24, 1.3, 0.24), (cx + math.cos(a) * (r1 + 0.6), y1 + 0.5, cz + math.sin(a) * (r1 + 0.6)))
        k.turned(white, [(r1 + 0.45, y1 + 1.7), (r1 + 0.75, y1 + 1.7), (r1 + 0.75, y1 + 2), (r1 + 0.45, y1 + 2)], 8, (cx, 0, cz), turn=math.pi / 8, angle=15)
    k.turned(green, [(3.9, 53.4), (0.35, 67.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=15)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(gold, [(cx + math.cos(a) * r, y, cz + math.sin(a) * r) for r, y in ((3.95, 53.4), (0.4, 67.3))], [0.09, 0.06], 3, caps=False)
    k.turned(gold, [(0.4, 67.2), (0.7, 67.6), (0.2, 68.4), (0.15, 69)], 8, (cx, 0, cz), angle=25)
    star = [(math.sin(TAU * i / 10) * (1.7 if i % 2 == 0 else 0.68), 70.6 + math.cos(TAU * i / 10) * (1.7 if i % 2 == 0 else 0.68)) for i in range(10)]
    for i in range(10):
        (a0, b0), (a1, b1) = star[i], star[(i + 1) % 10]
        for e in (-0.35, 0.35):
            k.poly(ruby, (cx, b0, cz + a0), (cx, b1, cz + a1), (cx + e, 70.6, cz))

    # The mausoleum: steps of red and black granite.
    for x0, x1, z0, z1, y0, y1, m in ((9.5, 34, 41, 68, 0, 0.7, grey), (12, 33, 43, 66.6, 0.7, 2.8, black), (12.6, 32, 43.6, 66, 2.8, 4.2, red), (12.6, 31, 44, 65.5, 4.2, 5.2, black), (13.5, 29, 47, 62.6, 5.2, 6.8, red),
                                      (14.5, 25.6, 49.4, 60.4, 6.8, 8.2, red), (16, 24.5, 50.6, 59.2, 8.2, 9.6, red), (17.4, 23.4, 51.8, 58, 11.6, 12.4, red)):
        block(k, m, x0, x1, z0, z1, y1, y0)
    for i in range(4):
        for x in (17.8, 23):
            k.box(red, (0.7, 2.0, 0.7), (x, 9.6, 52.2 + i * 1.8))
    block(k, black, 18.6, 22.2, 52.8, 57, 11.6, 9.6)
    for c in (-1, 1):
        block(k, red, 27, 38.6, 54.9 + c * 9.4 - 3.4, 54.9 + c * 9.4 + 3.4, 3.4)
    block(k, black, 31, 34.2, 51, 58.8, 4.6)
    k.box(dark, (0.2, 3.0, 2.2), (34.25, 0.7, 54.9))
    # The stands either side: rows of grey stone.
    for z0, z1 in ((-54, 27), (82, 164)):
        for i in range(5):
            block(k, grey, 10.5 + i * 0.1, 24.5 - i * 2.7, z0, z1, 0.7 * (i + 1), -6)
    # Blue spruces under the wall.
    for i in range(34):
        z = -88 + i * 8.4
        if 46 < z < 66:
            continue
        x = (-4.4 if z < 56 else -4.4 - (z - 56) * 0.06) + math.sin(i * 2.3) * 0.7
        h = 7.6 + 1.7 * math.sin(i * 1.7)
        k.pipe(bark, [(x, -6, z), (x, 1.2, z)], 0.2, 4, caps=False)
        for j, (r, y0, y1) in enumerate(((2.3, 0.8, 0.5), (1.85, 0.27, 0.68), (1.35, 0.46, 0.84), (0.8, 0.66, 1.0))):
            lo = 0.8 if j == 0 else y0 * h
            hi = y1 * h if j else 0.5 * h
            k.grid(fir, [[(x + math.cos(TAU * q / 9 + j) * r * (1.0 if q % 2 else 0.8), lo - (0.25 if q % 2 else 0), z + math.sin(TAU * q / 9 + j) * r * (1.0 if q % 2 else 0.8)) for q in range(9)], [(x, hi, z)] * 9], True, 40)
    return k.node("kremlin-wall", 5.0, 0.52, 12)


BUILD = {"gum": gum, "historical-museum": historical_museum, "kremlin-wall": kremlin_wall}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

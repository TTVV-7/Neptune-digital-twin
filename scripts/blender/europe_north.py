"""The rest of Europe's big cities for City Drive, as europe.py: Cologne's cathedral, Munich's Frauenkirche and its
New Town Hall, and more.
  python europe_north.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe import at_height  # noqa: E402,F401
from europe_more import lancet, spire  # noqa: E402
from europe_south import lead_dome  # noqa: E402,F401
from europe_west import block, bowed, off, sides, top  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, slated, spike, upright  # noqa: E402,F401
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, rose, statue, temple_front  # noqa: E402,F401
from rome import cupola, flat, giant, horse, person, window  # noqa: E402,F401
from vancouver import wall  # noqa: E402,F401


# ------------------------------------------------------------------------ Cologne: the cathedral
def tall_window(k, trim, dark, F, s, y0, y1, half, bars=1, d=0.08, hood=True, w=0.16):
    """A pointed window drawn on its wall: the glass, its bars, a moulding and a small gable over its head."""
    spring = y1 - half * 1.6
    k.poly(dark, F(s - half, y0, d), F(s + half, y0, d), F(s + half, spring, d), F(s + half * 0.62, y1 - half * 0.62, d), F(s, y1, d), F(s - half * 0.62, y1 - half * 0.62, d), F(s - half, spring, d))
    for i in range(1, bars + 1):
        q = s - half + 2 * half * i / (bars + 1)
        k.box(trim, (w, spring + half * 0.5 - y0, w), (q, y0, d + w * 0.4), F)
    if hood:
        k.pipe(trim, [F(s - half - 0.1, y0, d + 0.1), F(s - half - 0.1, spring, d + 0.1), F(s - half * 0.66, y1 - half * 0.5, d + 0.1), F(s, y1 + 0.2, d + 0.1), F(s + half * 0.66, y1 - half * 0.5, d + 0.1), F(s + half + 0.1, spring, d + 0.1), F(s + half + 0.1, y0, d + 0.1)], w, 3, caps=False)


def pierced(k, m, x, z, r, y0, y1, n=8, rings=9, bar=0.34, turn=None, tip=None):
    """An openwork stone spire: its ribs, a ring at every storey, and tracery between."""
    turn = math.pi / n if turn is None else turn
    at = lambda i, t: (x + math.cos(turn + TAU * i / n) * mix(r, r * 0.06, t), mix(y0, y1, t), z + math.sin(turn + TAU * i / n) * mix(r, r * 0.06, t))  # noqa: E731
    levels = [1 - (1 - i / rings) ** 1.22 for i in range(rings + 1)]
    for i in range(n):
        k.pipe(m, [at(i, t) for t in (0, 0.5, 1)], [bar * 1.5, bar * 1.1, bar * 0.6], 4, caps=False)
        for j in range(12):
            t = (j + 0.5) / 12.5
            p, q = at(i, t), 1.0 + 0.5 * bar / max(0.2, mix(r, r * 0.06, t)) * 3
            k.box(m, (bar * 1.7 * (1 - t * 0.5), bar * 2.0 * (1 - t * 0.5), bar * 1.7 * (1 - t * 0.5)), (x + (p[0] - x) * q, p[1], z + (p[2] - z) * q), taper=0.4)
    for j, (a, b) in enumerate(zip(levels, levels[1:])):
        for i in range(n):
            k.pipe(m, [at(i, a), at(i + 1, a)], bar * 0.8 * (1 - a * 0.4), 4, caps=False)
            if j < rings - 2:
                m0, m1 = [(p + q) / 2 for p, q in zip(at(i, a), at(i + 1, a))], [(p + q) / 2 for p, q in zip(at(i, b), at(i + 1, b))]
                mid = [(p + q) / 2 for p, q in zip(m0, m1)]
                k.pipe(m, [m0, mid], bar * 0.5, 3, caps=False)
                k.pipe(m, [at(i, mix(a, b, 0.55)), m1, at(i + 1, mix(a, b, 0.55))], bar * 0.5, 3, caps=False)
    if tip:
        X, Y, Z = x, y1, z
        for y, q in ((Y - 1.4, tip), (Y + 1.6, tip * 0.7)):
            for i in range(4):
                a = TAU * i / 4 + turn
                k.ball(m, q * 0.42, (X + math.cos(a) * q * 0.7, y, Z + math.sin(a) * q * 0.7), segs=6, rings=4)
        k.pipe(m, [(X, Y - 2, Z), (X, Y + 3, Z)], tip * 0.24, 5)


def pointed(k, m, F, s, y, half, rise, d=0.4, w=0.24):
    """The open, steep gable over a Gothic window: its two sides, a ring in it, a leaf on its top."""
    k.pipe(m, [F(s - half, y, d), F(s, y + rise, d), F(s + half, y, d)], w * 1.1, 3, caps=False)
    q, r = y + rise * 0.42, half * 0.3
    k.pipe(m, [F(s + math.cos(TAU * i / 6) * r, q + math.sin(TAU * i / 6) * r, d) for i in range(7)], w * 0.7, 3, caps=False)
    k.box(m, (w * 3.4, w * 3, w * 3), (s, y + rise + w, d), F, 0.5)


def fence(k, m, F, a, b, y, h=1.1, d=0.0, step=1.4):
    """A pierced parapet, lighter than rail(): only the faces one sees from outside and from below."""
    ledge(k, m, F, a, b, y, 0.16, d - 0.14, d + 0.14)
    ledge(k, m, F, a, b, y + h - 0.18, 0.18, d - 0.14, d + 0.14)
    n = max(1, round((b - a) / step))
    for i in range(n + 1):
        upright(k, m, F, mix(a, b, i / n), y + 0.1, y + h - 0.1, 0.2, d - 0.08, d + 0.08)


def cologne_cathedral():
    # -x is its west front, between the two great towers.
    k = Kit()
    stone, trim, dark = mat("kd_stone", 0x5F5B54, 0.95), mat("kd_trim", 0x757067, 0.93), mat("kd_dark", 0x23262A, 0.45, 0.2)
    lead, gold = mat("kd_lead", 0x6E7D79, 0.7, 0.2), mat("kd_gold", 0xD9AE4A, 0.35, 0.5)
    zc = -0.5
    # The high nave, choir and transept under steep lead roofs.
    block(k, stone, -50, 47, zc - 7.2, zc + 7.2, 45)
    slated(k, lead, -50, 47, zc - 7.6, zc + 7.6, 45.4, 61, 0, "x")
    block(k, stone, -1.5, 14, -38, 37, 45)
    slated(k, lead, -1.9, 14.4, -37.6, 36.6, 45.4, 61, 0, "z")
    k.turned(stone, [(7.2, 0), (7.2, 45)], 10, (47, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(lead, [(7.6, 45.4), (0.1, 61)], 10, (47, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    # The aisles, and the ring of chapels round the choir.
    for x0, x1 in ((-50, -1.5), (14, 47)):
        block(k, stone, x0, x1, zc - 22.4, zc + 22.4, 20)
        for e in (-1, 1):
            k.poly(lead, (x0, 20.2, zc + e * 22.4), (x1, 20.2, zc + e * 22.4), (x1, 25.6, zc + e * 7.2), (x0, 25.6, zc + e * 7.2))
    k.turned(stone, [(20.6, 0), (20.6, 20)], 7, (47, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(lead, [(20.8, 20.2), (7.2, 26)], 14, (47, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    bays = [-46.5 + 7.6 * i for i in range(6)] + [18.0 + 7.5 * i for i in range(4)]
    for e in (-1, 1):
        for i, x in enumerate(bays):
            F, G = facing(x, zc + e * 22.4, 0, e), facing(x, zc + e * 7.2, 0, e)
            tall_window(k, trim, dark, F, 0, 5, 18.6, 2.3, 3)
            pointed(k, trim, F, 0, 17.6, 2.7, 6.4, 0.4)
            tall_window(k, trim, dark, G, 0, 27, 43.4, 2.4, 3)
            pointed(k, trim, G, 0, 42, 2.8, 8.0, 0.4)
            fence(k, trim, F, -3.7, 3.7, 20, 1.2, 0.1, 1.4)
            fence(k, trim, G, -3.7, 3.7, 45, 1.2, 0.1, 1.4)
            s = 3.75
            # Two piers to each bay's end, each with its pinnacle, and two flying arches one over the other.
            k.box(stone, (1.5, 31, 3.0), (s, 0, 0.2), F)
            k.box(trim, (1.7, 0.6, 3.3), (s, 20.4, 0.2), F)
            spike(k, trim, F, s, 31, 0.2, 1.8, 14)
            for a in (-0.75, 0.75):
                k.box(trim, (0.7, 4.2, 0.7), (s + a, 28, 1.1), F, 0.05)
            k.box(stone, (1.3, 34, 1.7), (s, 0, -7.6), F)
            spike(k, trim, F, s, 34, -7.6, 1.4, 11)
            for y in (0, 8.6):
                k.pipe(stone, [F(s, 24 + y, -0.8), F(s, 28 + y, -4.4), F(s, 30 + y, -7.6)], 0.46, 4)
                k.pipe(stone, [F(s, 27.4 + y, -7.6), F(s, 31.4 + y, -11.4), F(s, 33.6 + y, -15.0)], 0.46, 4)
            k.box(stone, (1.3, 20, 1.0), (s, 26, 0.3), G)
            spike(k, trim, G, s, 45, 0.4, 1.3, 8.5)
    for i in range(7):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 7
        F, G = around(a, 20.6 * math.cos(math.pi / 14), 0, 47, zc), around(a, 7.2 * math.cos(math.pi / 14), 0, 47, zc)
        # Each chapel stands out by three sides of its own.
        cx, cz = 47 + math.cos(a) * 17.6, zc + math.sin(a) * 17.6
        k.turned(stone, [(5.0, 0), (5.0, 20)], 6, (cx, 0, cz), turn=a - math.pi / 6 * 3, angle=20)
        k.turned(lead, [(5.1, 20.2), (0.1, 25.6)], 6, (cx, 0, cz), turn=a - math.pi / 6 * 3, angle=20)
        for q in (-1, 0, 1):
            H = around(a + q * math.pi / 3, 5.0 * math.cos(math.pi / 6), 0, cx, cz)
            tall_window(k, trim, dark, H, 0, 5, 18.6, 1.3, 1)
        tall_window(k, trim, dark, G, 0, 27, 43.4, 1.1, 1)
        pointed(k, trim, G, 0, 42.6, 1.4, 5.6, 0.4)
        H = around(a + math.pi / 14, 21.6, 0, 47, zc)
        if i < 6:
            k.box(stone, (1.4, 31, 2.8), (0, 0, 0.2), H)
            spike(k, trim, H, 0, 31, 0.2, 1.7, 13)
            for y in (0, 8.6):
                k.pipe(stone, [H(0, 24 + y, -0.8), H(0, 29.4 + y, -6), H(0, 33 + y, -13.8)], 0.46, 4)
            J = around(a + math.pi / 14, 7.3, 0, 47, zc)
            spike(k, trim, J, 0, 45, 0.2, 1.2, 8)
    # The transept's two fronts: three doors under gables, a great window, the gable over it.
    for e, z in ((-1, -38), (1, 37)):
        F = facing(6.25, z, 0, e)
        block(k, stone, -13, 25.5, min(z, z - e * 15.4), max(z, z - e * 15.4), 20)
        for s, h, t in ((0, 2.2, 11.0), (-12.6, 1.8, 9.4), (12.6, 1.8, 9.4)):
            for q in range(3):
                w = h - q * 0.34
                k.pipe(trim, [F(s - w - 0.6, 0.2, 0.7 - q * 0.24), F(s - w - 0.6, t - 3.6, 0.7 - q * 0.24), F(s - w * 0.55, t - 0.6, 0.7 - q * 0.24), F(s, t + 0.8, 0.7 - q * 0.24), F(s + w * 0.55, t - 0.6, 0.7 - q * 0.24), F(s + w + 0.6, t - 3.6, 0.7 - q * 0.24), F(s + w + 0.6, 0.2, 0.7 - q * 0.24)], 0.32, 5)
            tall_window(k, trim, dark, F, s, 0.2, t, h, 1, 0.1, False)
            pointed(k, trim, F, s, t - 2, h + 2.0, h + 6.6, 0.8, 0.3)
        tall_window(k, trim, dark, F, 0, 18, 42.4, 4.8, 5, 0.1, True, 0.3)
        k.poly(stone, F(-8.1, 45, -0.3), F(8.1, 45, -0.3), F(0, 62.6, -0.3))
        for a in (-1, 1):
            k.pipe(trim, [F(a * 8.1, 45, 0), F(0, 63, 0)], 0.4, 4)
            for q in range(6):
                spike(k, trim, F, a * (7.2 - q * 1.2), 46.4 + q * 2.55, 0, 0.6, 3.0)
            tall_window(k, trim, dark, F, a * 2.2, 47, 53, 0.9, 1)
            for y1, w, p in ((45, 2.6, 14), ):
                k.box(stone, (w, y1, 3.0), (a * 8.6, 0, -0.6), F)
                for y in (8, 20, 32):
                    tall_window(k, trim, dark, off(F, 0.92), a * 8.6, y, y + 9, 0.6, 0)
                spike(k, trim, F, a * 8.6, y1, -0.6, 2.2, p + 4)
            k.box(stone, (2.4, 28, 3.0), (a * 18.4, 0, -0.8), F)
            spike(k, trim, F, a * 18.4, 28, -0.8, 1.9, 13)
        tall_window(k, trim, dark, F, 0, 47, 56, 1.1, 1)
        for y in (17.2, 45):
            fence(k, trim, F, -8, 8, y, 1.3, 0.3, 1.4)
        spike(k, trim, F, 0, 62.6, -0.3, 0.9, 5)
    # The slim spire over the crossing.
    k.turned(lead, [(4.4, 57), (4.0, 66), (4.4, 66.4), (4.4, 67.4)], 8, (6.2, 0, zc), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 3.7, 0, 6.2, zc)
        k.box(lead, (0.6, 10, 0.6), (1.5, 67.4, 0), F)
        k.poly(dark, F(-1.3, 67.6, -0.3), F(1.3, 67.6, -0.3), F(1.3, 74.6, -0.3), F(0, 77, -0.3), F(-1.3, 74.6, -0.3))
        gable(k, lead, F, 0, 76, 1.7, 4.0, 0.3, 0.3)
    k.turned(lead, [(3.9, 77.4), (2.0, 90), (0.16, 106)], 8, (6.2, 0, zc), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.7, (6.2, 106.4, zc), segs=8, rings=6)
    k.pipe(gold, [(6.2, 106, zc), (6.2, 109.4, zc)], 0.12, 4)
    # The west front's two towers.
    x = -60.0
    for z in (-18.0, 17.0):
        for y0, y1, w in ((0, 21, 11.0), (21, 47, 10.4), (47, 71, 9.6)):
            k.box(stone, (2 * w, y1 - y0, 2 * w), (x, y0, z))
            for ax, az in SIDES:
                F = facing(x + ax * w, z + az * w, ax, az)
                for s in (-w + 1.2, 0, w - 1.2):
                    big = 2.6 if s else 1.7
                    k.box(stone, (big, y1 - y0 + 1, big * 0.8), (s, y0, 0.4), F)
                    for q in (-0.28, 0.28):
                        upright(k, trim, F, s + q * big, y0, y1, 0.2, 0.4 + big * 0.4, 0.62 + big * 0.42)
                    spike(k, trim, F, s, y1 + 1, 0.6, big * 0.62, 9)
                    for q in (-1, 1):
                        k.box(trim, (0.62, 4.4, 0.62), (s + q * big * 0.42, y1 - 0.8, 1.0), F, 0.05)
                for s in (-w * 0.46, w * 0.46):
                    tall_window(k, trim, dark, F, s, y0 + (6 if y0 else 5), y1 - 4.6, w * 0.27, 2, 0.1, True, 0.24)
                    pointed(k, trim, F, s, y1 - 6, w * 0.36, 9.6, 0.5)
                    if y0:
                        for q in range(4):
                            upright(k, trim, F, s - w * 0.21 + w * 0.14 * q, y0 + 0.6, y0 + 5.0, 0.24, 0, 0.3)
                k.cornice(trim, F, -w - 0.4, w + 0.4, [(0, y1 - 1.0), (0.7, y1 - 0.6), (0.7, y1), (0, y1 + 0.2)])
                fence(k, trim, F, -w, w, y1, 1.4, 0.5, 1.4)
        # The octagon: tall openings one can see the sky through, four corner turrets.
        k.turned(stone, [(8.6, 71), (8.6, 74)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            H = around(a, 8.0, 0, x, z)
            k.box(stone, (1.9, 27, 2.2), (0, 72, 0), H)
            for q in (-0.5, 0.5):
                upright(k, trim, H, q, 73, 99, 0.24, 1.0, 1.34)
            spike(k, trim, H, 0, 99, 0.3, 1.5, 11)
            F = around(TAU * i / 8, 8.0 * math.cos(math.pi / 8), 0, x, z)
            k.box(trim, (0.3, 20, 0.4), (0, 74, 0), F)
            k.pipe(trim, [F(-2.2, 92, 0), F(-1.4, 95.4, 0), F(0, 97.4, 0), F(1.4, 95.4, 0), F(2.2, 92, 0)], 0.42, 4)
            k.pipe(trim, [F(math.cos(TAU * j / 8) * 1.1, 93.2 + math.sin(TAU * j / 8) * 1.1, 0) for j in range(9)], 0.2, 4, caps=False)
            k.box(stone, (4.6, 2.2, 0.8), (0, 97.2, 0), F)
            pointed(k, trim, F, 0, 96.4, 2.9, 9.8, 0.2)
            fence(k, trim, F, -3, 3, 99.4, 1.3, 0.2, 1.4)
            fence(k, trim, F, -3, 3, 74, 1.3, 0.4, 1.4)
        k.turned(dark, [(5.4, 73), (5.4, 74.2)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for a in (-1, 1):
            for b in (-1, 1):
                q, w = x + a * 7.9, z + b * 7.9
                k.turned(stone, [(1.7, 71), (1.7, 88)], 6, (q, 0, w), angle=20)
                for i in range(6):
                    tall_window(k, trim, dark, around(TAU * (i + 0.5) / 6, 1.7 * math.cos(math.pi / 6), 0, q, w), 0, 74, 86, 0.45, 0, 0.05, False)
                    spike(k, trim, around(TAU * i / 6, 1.7, 0, q, w), 0, 87, 0, 0.5, 4)
                spire(k, trim, trim, q, w, 1.6, 88, 101, 6, False)
        pierced(k, trim, x, z, 7.3, 99.4, 152.6, 8, 10, 0.4, tip=2.0)
    # Between the towers: the great door under its gable, the great window, a gable over that.
    F = facing(-70.4, zc, -1, 0)
    k.box(stone, (20.4, 45, 15.4), (-60.2, 0, zc))
    for s, h, t in ((0, 2.9, 15.0), (-17.5, 2.0, 11.4), (17.5, 2.0, 11.4)):
        D = off(F, 0.2 if not s else 1.2)
        for q in range(4):
            w = h - q * 0.34
            k.pipe(trim, [D(s - w - 0.8, 0.2, 1.2 - q * 0.28), D(s - w - 0.8, t - 4.6, 1.2 - q * 0.28), D(s - w * 0.58, t - 0.8, 1.2 - q * 0.28), D(s, t + 1.0, 1.2 - q * 0.28), D(s + w * 0.58, t - 0.8, 1.2 - q * 0.28), D(s + w + 0.8, t - 4.6, 1.2 - q * 0.28), D(s + w + 0.8, 0.2, 1.2 - q * 0.28)], 0.36, 5)
        tall_window(k, trim, dark, D, s, 0.2, t, h, 1, 0.24, False)
        pointed(k, trim, D, s, t - 2.4, h + 2.2, h + 8.2, 1.3, 0.34)
        for a in (-1, 1):
            spike(k, trim, D, s + a * (h + 2.2), t - 2, 0.7, 1.0, 9)
            for y in (4, 7):
                k.box(trim, (0.5, 2.2, 0.5), (s + a * (h + 1.6), y, 1.0), D)
    tall_window(k, trim, dark, F, 0, 21, 42, 5.0, 5, 0.2, True, 0.34)
    fence(k, trim, F, -7.4, 7.4, 20, 1.4, 0.5, 1.4)
    fence(k, trim, F, -7.4, 7.4, 45, 1.4, 0.3, 1.4)
    k.poly(stone, F(-7.6, 45, -0.5), F(7.6, 45, -0.5), F(0, 62, -0.5))
    for a in (-1, 1):
        k.pipe(trim, [F(a * 7.6, 45, -0.2), F(0, 62.4, -0.2)], 0.42, 4)
        for q in range(6):
            spike(k, trim, F, a * (6.8 - q * 1.13), 46.6 + q * 2.55, -0.2, 0.6, 3)
        tall_window(k, trim, dark, off(F, -0.5), a * 2.2, 47, 53.6, 0.8, 1)
    tall_window(k, trim, dark, off(F, -0.5), 0, 47, 57, 1.0, 1)
    spike(k, trim, F, 0, 62, -0.4, 0.9, 5)
    return k.node("cologne-cathedral", 7.0, 0.45, 14, broad=True)


# ------------------------------------------------------------------------ Munich: the Frauenkirche
def frauenkirche():
    # -x is its west front, the two towers with their round green caps on it.
    k = Kit()
    brick, trim, dark = mat("fk_brick", 0x8F5E4A, 0.92), mat("fk_trim", 0xA98C73, 0.9), mat("fk_dark", 0x2C2A2A, 0.45, 0.2)
    tile, copper, gold = mat("fk_tile", 0x8C4B3A, 0.85), mat("fk_copper", 0x6E9C86, 0.55, 0.25), mat("fk_gold", 0xE0B548, 0.32, 0.5)
    zc = 3.25
    # The hall: one great roof over nave and aisles, the walls buttressed inside, so nearly plain.
    block(k, brick, -40, 34, -16.5, 23, 32)
    slated(k, tile, -40.4, 34, -17.1, 23.6, 32.4, 60, 0, "x")
    k.turned(brick, [(19.75, 0), (19.75, 32)], 6, (34, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(tile, [(20.4, 32.4), (0.1, 60)], 6, (34, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.poly(brick, (-39.9, 32, -16.5), (-39.9, 32, 23), (-39.9, 59, zc))
    for e, z in ((-1, -16.5), (1, 23)):
        for i in range(9):
            x = -34 + i * 8.2
            if x > 34:
                continue
            F = facing(x, z, 0, e)
            low = e < 0 and x > 12
            tall_window(k, trim, dark, F, 0, 14 if low else 7, 28.6, 1.7, 2, 0.1, True, 0.18)
            for s in (-4.1, 4.1):
                k.box(brick, (1.1, 31, 0.9), (s, 0, 0.3), F)
        F = facing(0, z, 0, e)
        S = 1 if (F(1, 0)[0] - F(0, 0)[0]) > 0 else -1
        a, b = sorted((-40 * S, 34 * S))
        k.cornice(trim, F, a, b, [(0, 30.6), (0.5, 31), (0.5, 31.6), (0.8, 32), (0.8, 32.5), (0, 32.6)])
        for q in range(37):
            k.box(trim, (0.9, 0.9, 0.34), (a + 1 + q * 2.0, 29.4, 0.1), F)
        # Little dormers up the roof.
        for row, (y, n) in enumerate(((36, 8), (43, 7), (50, 6))):
            for i in range(n):
                x = -34 + row * 3 + i * 9
                d = -(y - 32) * 20.35 / 27.6
                G = off(facing(x, z + e * 0.6, 0, e), d)
                k.box(tile, (1.5, 1.8, 2.4), (0, y - 0.4, -0.6), G)
                k.poly(dark, G(-0.5, y + 0.2, 0.62), G(0.5, y + 0.2, 0.62), G(0.5, y + 1.1, 0.62), G(-0.5, y + 1.1, 0.62))
                k.poly(copper, G(-0.95, y + 1.3, 0.8), G(0.95, y + 1.3, 0.8), G(0.95, y + 2.6, -2), G(-0.95, y + 2.6, -2))
    for i in range(6):
        F = around(-math.pi / 2 + math.pi * (i + 0.5) / 6, 19.75 * math.cos(math.pi / 12), 0, 34, zc)
        tall_window(k, trim, dark, F, 0, 7, 28.6, 2.0, 3, 0.1, True, 0.18)
        for s in (-5.0, 5.0):
            k.box(brick, (1.2, 31, 1.0), (s, 0, 0.3), F)
        k.cornice(trim, F, -5.2, 5.2, [(0, 30.6), (0.5, 31), (0.5, 31.6), (0.8, 32), (0.8, 32.5), (0, 32.6)], False)
    # The low sacristy on the north side.
    block(k, brick, 13, 40, -23, -16, 9)
    k.poly(tile, (13, 9.1, -23.5), (40, 9.1, -23.5), (40, 13.5, -16.4), (13, 13.5, -16.4))
    for i in range(5):
        tall_window(k, trim, dark, facing(16 + i * 5.2, -23, 0, -1), 0, 2.6, 7.6, 0.8, 1, 0.08, True, 0.12)
    # The front between the towers: the great door, the tall window over it, the gable with its blind arches.
    block(k, brick, -51.5, -39, -1, 7.5, 44)
    F = facing(-51.5, zc, -1, 0)
    k.poly(tile, (-51.5, 44.2, -1), (-39, 44.2, -1), (-39, 50, zc), (-51.5, 50, zc))
    k.poly(tile, (-51.5, 44.2, 7.5), (-39, 44.2, 7.5), (-39, 50, zc), (-51.5, 50, zc))
    k.poly(brick, F(-4.25, 44), F(4.25, 44), F(0, 50.4))
    for q in range(4):
        w = 2.0 + q * 0.42
        k.pipe(trim if q % 2 else brick, [F(-w, 0.2, 0.2 + q * 0.3), F(-w, 7.6, 0.2 + q * 0.3), F(-w * 0.6, 10.4, 0.2 + q * 0.3), F(0, 11.8 + q * 0.4, 0.2 + q * 0.3), F(w * 0.6, 10.4, 0.2 + q * 0.3), F(w, 7.6, 0.2 + q * 0.3), F(w, 0.2, 0.2 + q * 0.3)], 0.24, 5)
    k.poly(mat("fk_door", 0x5A3B26, 0.7), F(-1.9, 0.2, 0.1), F(1.9, 0.2, 0.1), F(1.9, 6.4, 0.1), F(-1.9, 6.4, 0.1))
    k.poly(trim, F(-1.9, 6.4, 0.12), F(1.9, 6.4, 0.12), F(1.9, 7.6, 0.12), F(0, 11.4, 0.12), F(-1.9, 7.6, 0.12))
    tall_window(k, trim, dark, F, 0, 15, 38, 2.2, 3, 0.1, True, 0.2)
    # The towers: storey over storey of plain brick with one tall panel each side, the octagon, the cap.
    for z in (-8.75, 15.25):
        x, w = -47.25, 7.8
        for j, (y0, y1) in enumerate(((0, 14), (14, 27), (27, 40), (40, 53), (53, 66))):
            q = w - j * 0.12
            k.box(brick, (2 * q, y1 - y0, 2 * q), (x, y0, z))
            for ax, az in SIDES:
                F = facing(x + ax * q, z + az * q, ax, az)
                for s in (-q + 0.9, q - 0.9):
                    k.box(brick, (1.8, y1 - y0, 0.7), (s, y0, 0.2), F)
                k.cornice(trim, F, -q - 0.4, q + 0.4, [(0, y1 - 1.3), (0.4, y1 - 1.0), (0.4, y1 - 0.5), (0.75, y1 - 0.2), (0.75, y1 + 0.2), (0, y1 + 0.35)])
                if j:
                    for s in (-3.2, 3.2) if j > 2 else (0,):
                        tall_window(k, trim, dark, F, s, y0 + 2.6, y1 - 3, 1.3 if j > 2 else 1.6, 1, 0.08, True, 0.18)
                for t in range(6):
                    k.box(trim, (0.9, 0.9, 0.3), (-5 + t * 2, y1 - 2.4, 0.1), F)
                if j == 3:
                    # A clock on each side.
                    k.grid(trim, [disc(F, r, d, 0, 47, 24) for r, d in ((2.4, 0.1), (2.4, 0.4), (2.05, 0.4), (2.05, 0.26))], True, 30)
                    k.poly(mat("fk_face", 0x2E3A52, 0.6), *disc(F, 2.1, 0.28, 0, 47, 24))
                    for t in range(12):
                        a = TAU * t / 12
                        k.box(gold, (0.16, 0.42, 0.06), (math.cos(a) * 1.75, 46.8 + math.sin(a) * 1.75, 0.34), F)
                    k.pipe(gold, [F(0, 47, 0.4), F(0.9, 48.1, 0.4)], 0.09, 4)
                    k.pipe(gold, [F(0, 47, 0.4), F(-0.6, 45.6, 0.4)], 0.07, 4)
        r = 7.7
        k.turned(brick, [(r, 66), (r, 79)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            for s in (-1.45, 1.45):
                tall_window(k, trim, dark, F, s, 68.4, 76, 0.95, 1, 0.08, True, 0.16)
            H = around(TAU * (i + 0.5) / 8, r, 0, x, z)
            k.box(brick, (1.0, 13, 0.8), (0, 66, 0), H)
        k.turned(trim, [(r, 78), (r + 0.5, 78.4), (r + 0.5, 79), (r + 0.9, 79.4), (r + 0.9, 79.9), (r, 80)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        # The famous cap: a round swelling dome, a lantern, a smaller one on it, a gold ball and cross.
        cap = [(7.2, 79.9), (7.5, 81.4), (7.5, 83.4), (7.0, 85.8), (5.9, 88.0), (4.3, 89.8), (2.7, 91.0), (2.0, 91.6), (1.9, 93.6), (2.4, 94.0), (2.5, 94.8), (2.0, 95.9), (1.0, 96.8), (0.3, 97.4)]
        k.turned(copper, cap, 32, (x, 0, z), angle=40)
        for i in range(16):
            a = TAU * i / 16
            k.pipe(copper, [(x + math.cos(a) * (q + 0.04), y, z + math.sin(a) * (q + 0.04)) for q, y in cap[:7]], 0.12, 4, caps=False)
        for i in range(8):
            F = around(TAU * i / 8, 7.45, 0, x, z)
            k.box(copper, (1.3, 1.9, 1.2), (0, 82.2, 0), F)
            k.poly(dark, F(-0.45, 82.5, 0.64), F(0.45, 82.5, 0.64), F(0.45, 83.7, 0.64), F(-0.45, 83.7, 0.64))
        k.ball(gold, 0.55, (x, 97.8, z), segs=12, rings=8)
        k.box(gold, (0.12, 2.4, 0.12), (x, 98.2, z))
        k.box(gold, (0.12, 0.12, 1.3), (x, 99.6, z))
    return k.node("frauenkirche", 7.0, 0.5, 16, broad=True)


# ------------------------------------------------------------------------ Munich: the New Town Hall
def stepped(k, m, trim, dark, F, half, y, rise, steps=5, d=0.0, deep=1.0):
    """A stepped Gothic gable, a pinnacle on every step, blind arches in it."""
    for i in range(steps):
        w = half * (1 - i / steps)
        k.box(m, (2 * w, rise / steps + 0.02, deep), (0, y + rise * i / steps, d - deep / 2), F)
        for e in (-1, 1):
            spike(k, trim, F, e * (w - 0.25), y + rise * i / steps, d - 0.2, 0.6, rise / steps * 1.9)
    spike(k, trim, F, 0, y + rise, d - 0.3, 0.8, rise * 0.42)
    n = steps - 1
    for i in range(-n + 1, n):
        q = half * 0.82 * i / n
        up = rise * (1 - abs(q) / half) - rise / steps * 0.9
        if up > 1.6:
            tall_window(k, trim, dark, F, q, y + 0.6, y + up, half * 0.055, 0, d + 0.04, False)


def dormer(k, m, roof, dark, F, s, y, d, half, tall, deep):
    """A small gabled window standing out of a roof."""
    k.box(m, (2 * half, tall, deep), (s, y, d - deep / 2), F)
    k.poly(dark, F(s - half * 0.62, y + tall * 0.24, d + 0.05), F(s + half * 0.62, y + tall * 0.24, d + 0.05), F(s + half * 0.62, y + tall * 0.92, d + 0.05), F(s - half * 0.62, y + tall * 0.92, d + 0.05))
    k.poly(m, F(s - half, y + tall, d), F(s + half, y + tall, d), F(s, y + tall + half, d))
    for e in (-1, 1):
        k.poly(roof, F(s + e * half * 1.25, y + tall - half * 0.25, d + 0.15), F(s, y + tall + half * 1.15, d + 0.15), F(s, y + tall + half * 1.15, d - deep), F(s + e * half * 1.25, y + tall - half * 0.25, d - deep))


def munich_rathaus():
    # -x faces Marienplatz: a long front of Gothic arches, the great tower standing out of it.
    k = Kit()
    stone, trim, dark = mat("mr_stone", 0x8E8472, 0.94), mat("mr_trim", 0xA79B85, 0.92), mat("mr_dark", 0x2A2C30, 0.4, 0.2)
    roof, copper, gold = mat("mr_roof", 0x6A4A3E, 0.88), mat("mr_copper", 0x6B9A86, 0.55, 0.25), mat("mr_gold", 0xDDB046, 0.32, 0.5)
    flowers = mat("mr_flowers", 0xB5342E, 0.9)
    H = 24.0
    rnd = random.Random(5)
    # Five ranges round the block and one across its middle, each with its steep roof.
    x0, x1, z0, z1 = -41.6, 45.2, -52.5, 47.6
    ranges = ((x0, x0 + 15, z0, z1, "z"), (x1 - 13, x1, z0, z1, "z"), (x0 + 15, x1 - 13, z0, z0 + 14, "x"), (x0 + 15, x1 - 13, z1 - 14, z1, "x"), (x0 + 15, x1 - 13, -12, 3, "x"))
    for a, b, c, d, way in ranges:
        block(k, stone, a, b, c, d, H)
        slated(k, roof, a - 0.4, b + 0.4, c - 0.4, d + 0.4, H + 0.3, H + 11, 5 if way == "z" else 0, way)
    for F, half, n, grand in ((facing(x0, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, 17, True), (facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2, 14, False),
                              (facing((x0 + x1) / 2, z1, 0, 1), (x1 - x0) / 2, 14, False), (facing(x1, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2, 16, False)):
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            # The arcade, three rows of windows, the parapet, the flowers on every sill.
            k.arch(stone, off(F, 0.5), s - bay / 2, s + bay / 2, 0, 6.6, s, bay * 0.36, 3.6, 0, 0.42, 6, (0.24, 0.14), dark, rise=1.3)
            for y, y1, w in ((8.0, 11.8, 0.62), (13.4, 17.2, 0.62), (18.8, 22.0, 0.55)):
                for q in (-bay * 0.22, bay * 0.22):
                    tall_window(k, trim, dark, off(F, 0.02), s + q, y, y1, w, 1, 0.06, True, 0.13)
                if grand and y < 18:
                    k.box(flowers, (bay * 0.8, 0.45, 0.5), (s, y - 0.75, 0.5), F)
                    k.box(trim, (bay * 0.86, 0.3, 0.6), (s, y - 1.0, 0.5), F)
            k.box(stone, (0.8, H + 1, 1.0), (s + bay / 2, 0, 0.35), F)
            spike(k, trim, F, s + bay / 2, H, 0.4, 0.9, 5.4)
            for y in (9, 14.6):
                if grand:
                    # A king or saint under a canopy on every pier.
                    statue(k, trim, F(s + bay / 2, y, 1.15), 2.0, triangles=70)
                    k.box(trim, (0.8, 1.7, 0.8), (s + bay / 2, y + 2.3, 1.1), F, 0.1)
                    k.box(trim, (0.7, 0.4, 0.7), (s + bay / 2, y - 0.4, 1.1), F)
        for y in (6.8, 12.3, 17.8):
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, y - 0.3), (0.42, y - 0.1), (0.42, y + 0.2), (0, y + 0.35)], False)
        fence(k, trim, F, -half, half, H, 1.5, 0.4, 1.7)
        for q in range(max(2, n // 4)):
            s = -half + (q + 0.5) * 2 * half / max(2, n // 4)
            if grand and abs(s) < 27 and -30 < s * 1 < -14:
                continue
            G = lambda t, y, d=0.0, s=s, F=F: F(s + t, y, d)  # noqa: E731
            stepped(k, stone, trim, dark, G, 4.6, H, 9.6, 5, 0.3, 1.2)
        for i in range(n * 2):
            s = -half + (i + 0.5) * bay / 2
            dormer(k, stone, copper, dark, F, s, H + 2.2 + (i % 2) * 2.8, -1.3 - (i % 2) * 1.9, 0.55, 1.3, 2.2)
    # Corner turrets, round and pointed.
    for x, z in ((x0, z0), (x0, z1), (x1, z0), (x1, z1)):
        k.turned(stone, [(0.8, 6), (2.6, 8.6), (2.6, H + 4), (3.0, H + 4.4), (3.0, H + 5)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            for y in (10, 15.4, 20.6):
                tall_window(k, trim, dark, around(TAU * i / 8, 2.6 * math.cos(math.pi / 8), 0, x, z), 0, y, y + 3.6, 0.6, 0, 0.06, True, 0.12)
        k.turned(copper, [(3.0, H + 5), (0.1, H + 16)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.ball(gold, 0.35, (x, H + 16.2, z), segs=8, rings=5)
    # The tower: square to forty metres, its two bays of bells and dancers, two eight-sided storeys, an open spire.
    x, z, w = -39.0, -22.0, 5.9
    k.box(stone, (2 * w, 41, 2 * w), (x, 0, z))
    for ax, az in SIDES:
        F = facing(x + ax * w, z + az * w, ax, az)
        for s in (-w + 0.7, w - 0.7):
            k.box(stone, (1.8, 43, 1.6), (s, 0, 0.3), F)
            for q in (-0.7, 0.7):
                upright(k, trim, F, s + q, 0, 43, 0.2, 1.0, 1.25)
            spike(k, trim, F, s, 43, 0.3, 1.4, 9)
        for y, y1 in ((8, 15), (17, 24), (26, 32)):
            tall_window(k, trim, dark, F, 0, y, y1, 1.9, 3, 0.08, True, 0.2)
        k.cornice(trim, F, -w - 0.6, w + 0.6, [(0, 40), (0.8, 40.6), (0.8, 41.4), (0, 41.6)])
        fence(k, trim, F, -w - 0.6, w + 0.6, 41.4, 1.5, 0.7, 1.0)
        # The clock.
        k.grid(trim, [disc(F, r, d, 0, 37, 24) for r, d in ((2.3, 0.1), (2.3, 0.5), (1.95, 0.5), (1.95, 0.3))], True, 30)
        k.poly(mat("mr_face", 0x2B3B58, 0.6), *disc(F, 2.0, 0.32, 0, 37, 24))
        for t in range(12):
            a = TAU * t / 12
            k.box(gold, (0.16, 0.4, 0.06), (math.cos(a) * 1.6, 36.8 + math.sin(a) * 1.6, 0.38), F)
        k.pipe(gold, [F(0, 37, 0.45), F(1.1, 37.9, 0.45)], 0.08, 4)
        k.pipe(gold, [F(0, 37, 0.45), F(-0.5, 38.5, 0.45)], 0.07, 4)
    F = facing(x - w, z, -1, 0)
    k.arch(stone, off(F, 0.9), -4.0, 4.0, 0, 8, 0, 2.2, 4.0, 0, 0.8, 8, (0.5, 0.3), dark, rise=1.4)
    # The clock with the dancing figures: two green stages, one over the other, bells in the pointed top.
    for y in (24.6, 28.6):
        k.turned(copper, [(2.2, y - 0.5), (2.8, y), (2.8, y + 0.3)], 12, F(0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=30)
        k.turned(dark, [(1.7, y), (1.7, y + 3.0)], 12, F(0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=30)
        k.turned(copper, [(2.7, y + 3.0), (2.8, y + 3.4), (2.5, y + 3.6)], 12, F(0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=30)
        for i in range(7):
            a = math.pi / 2 + math.pi * (i + 0.5) / 7
            c = F(0, 0, 0)
            person(k, mat("mr_f%d" % (i % 4), (0xB23A34, 0x2F5E9A, 0xD8B24A, 0x4C8A52)[i % 4], 0.8), (c[0] + math.cos(a) * 2.25, y + 0.3, c[2] + math.sin(a) * 2.25), 1.9)
        for i in range(8):
            a = math.pi / 2 + math.pi * i / 7
            c = F(0, 0, 0)
            k.pipe(copper, [(c[0] + math.cos(a) * 2.7, y, c[2] + math.sin(a) * 2.7), (c[0] + math.cos(a) * 2.7, y + 3.1, c[2] + math.sin(a) * 2.7)], 0.11, 5)
    k.turned(copper, [(2.7, 32.0), (0.1, 35.0)], 12, F(0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    for y0, y1, r in ((41, 55, 5.0), (55, 66, 3.9)):
        k.turned(stone, [(r, y0), (r, y1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            tall_window(k, trim, dark, G, 0, y0 + 2.6, y1 - 2, r * 0.24, 1, 0.08, True, 0.18)
            pointed(k, trim, G, 0, y1 - 2.4, r * 0.34, 4.6, 0.3, 0.2)
            J = around(TAU * (i + 0.5) / 8, r + 0.3, 0, x, z)
            k.box(stone, (0.9, y1 - y0, 1.0), (0, y0, 0), J)
            spike(k, trim, J, 0, y1, 0, 0.9, 6)
        k.turned(trim, [(r, y1 - 0.6), (r + 0.8, y1), (r + 0.8, y1 + 0.5), (r - 0.4, y1 + 0.5)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    pierced(k, trim, x, z, 3.4, 66.5, 81, 8, 5, 0.26)
    # The child in a monk's habit, Munich's own sign, on the very top.
    k.ball(gold, 0.5, (x, 81.6, z), segs=8, rings=6)
    person(k, mat("mr_monk", 0x3A332C, 0.8), (x, 82.0, z), 2.4)
    return k.node("munich-rathaus", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Hamburg: the concert hall on the harbour
def elbphilharmonie():
    # A brick warehouse, a glass wave on top of it; its high point, over the river, is at -x.
    k = Kit()
    brick, lip, dark = mat("ep_brick", 0x8A4F3D, 0.92), mat("ep_lip", 0x6F4234, 0.92), mat("ep_dark", 0x23272B, 0.4, 0.2)
    glass = [mat("ep_glass%d" % i, c, 0.12, 0.55) for i, c in enumerate((0x8FA9B8, 0x7893A5, 0xA7BDC8, 0x637F92))]
    white, frame, roof = mat("ep_white", 0xE4E8EA, 0.6), mat("ep_frame", 0xBFC9CF, 0.5, 0.2), mat("ep_roof", 0xD5DADD, 0.7)
    ring = [(53.7, -41.5), (54, 41.5), (-54, -20.5), (-54, -41.5)]
    # Which way round the walls run, each as a frame facing out.
    walls = []
    mx, mz = sum(p[0] for p in ring) / 4, sum(p[1] for p in ring) / 4
    for a, c in zip(ring, ring[1:] + ring[:1]):
        L = math.dist(a, c)
        ox, oz = (c[1] - a[1]) / L, -(c[0] - a[0]) / L
        if ox * ((a[0] + c[0]) / 2 - mx) + oz * ((a[1] + c[1]) / 2 - mz) < 0:
            ox, oz = -ox, -oz
        walls.append((facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, ox, oz), L))
    k.poly(brick, *[(x, 0, z) for x, z in ring])
    for F, L in walls:
        n = max(4, round(L / 4.6))
        # The warehouse: rows of small square windows deep in the brick, loading hatches between piers.
        k.poly(brick, F(-L / 2, 0), F(L / 2, 0), F(L / 2, 37), F(-L / 2, 37))
        for i in range(n):
            s = -L / 2 + (i + 0.5) * L / n
            for y in range(8):
                y0 = 4.6 + y * 4.0
                if y0 > 34:
                    continue
                k.poly(dark, F(s - 0.95, y0, 0.05), F(s + 0.95, y0, 0.05), F(s + 0.95, y0 + 1.7, 0.05), F(s - 0.95, y0 + 1.7, 0.05))
                for e in (-1, 1):
                    upright(k, lip, F, s + e * 1.05, y0 - 0.2, y0 + 1.9, 0.2, 0, 0.16)
                ledge(k, lip, F, s - 1.15, s + 1.15, y0 - 0.25, 0.25, 0, 0.22)
        for i in range(0, n + 1, 4):
            k.box(brick, (1.1, 37, 0.5), (min(L / 2 - 0.55, max(-L / 2 + 0.55, -L / 2 + i * L / n)), 0, 0.2), F)
        k.cornice(lip, F, -L / 2 - 0.2, L / 2 + 0.2, [(0, 36), (0.35, 36.3), (0.35, 37), (-0.6, 37)], False)
        fence(k, frame, F, -L / 2, L / 2, 37, 1.2, -0.3, 2.4)
    # The open terrace between, its glass set back, round white columns.
    small = [(x * 0.9 + mx * 0.1, z * 0.9 + mz * 0.1) for x, z in ring]
    k.grid(glass[1], [[(x, y, z) for x, z in small] for y in (37, 44)], True, 10)
    k.poly(white, *[(x, 37.05, z) for x, z in ring])

    def top_at(x, z):
        """The wave of the roof: between its peaks it hangs like a sail."""
        u = (x + 54) / 108
        line = mix(109, 82, u ** 0.8)
        cusps = (0.0, 0.22, 0.47, 0.74, 1.0)
        for a, c in zip(cusps, cusps[1:]):
            if u <= c + 1e-6:
                t = (u - a) / (c - a)
                break
        wide = mix(-20.5, 41.5, u) + 41.5
        v = min(1, max(0, (z + 41.5) / wide))
        return line - 13.5 * (1 - (2 * t - 1) ** 2) * 0.86 - mix(4, 10, u) * (1 - (2 * v - 1) ** 2)

    rnd = random.Random(11)
    for F, L in walls:
        n = max(5, round(L / 4.3))
        tops = [top_at(F(-L / 2 + L * i / (n * 2), 0)[0], F(-L / 2 + L * i / (n * 2), 0)[2]) for i in range(n * 2 + 1)]
        for i in range(n):
            s0, s1 = -L / 2 + L * i / n, -L / 2 + L * (i + 1) / n
            t0, tm, t1 = tops[2 * i], tops[2 * i + 1], tops[2 * i + 2]
            y, row = 41.5, 0
            while y < min(t0, t1, tm) - 0.4:
                y1 = y + 3.5
                last = y1 > min(t0, t1, tm) - 1.0
                a, c = (t0, t1) if last else (y1, y1)
                g = glass[rnd.choice((0, 0, 1, 1, 2, 3))]
                m0, m1 = s0 + 0.07, s1 - 0.07
                # Each pane bulges a little; now and then one is a balcony with a rounded white mouth.
                b = 0.28 if rnd.random() < 0.4 else 0.0
                if last:
                    k.poly(g, F(m0, y, 0.02), F(m1, y, 0.02), F(m1, c, 0.02), F((s0 + s1) / 2, tm, 0.02), F(m0, a, 0.02))
                else:
                    k.poly(g, F(m0, y, 0), F((s0 + s1) / 2, y, b), F((s0 + s1) / 2, y1 - 0.1, b), F(m0, y1 - 0.1, 0))
                    k.poly(g, F((s0 + s1) / 2, y, b), F(m1, y, 0), F(m1, y1 - 0.1, 0), F((s0 + s1) / 2, y1 - 0.1, b))
                    if row > 1 and rnd.random() < 0.13:
                        q, w, h = (s0 + s1) / 2, (s1 - s0) * 0.42, 1.35
                        oval = lambda f, d: [F(q + math.cos(TAU * j / 14) * w * f, (y + y1) / 2 - 0.05 + math.sin(TAU * j / 14) * h * f, d) for j in range(14)]  # noqa: E731
                        k.grid(white, [oval(1.0, 0.3), oval(1.0, 0.62), oval(0.78, 0.62), oval(0.74, 0.32)], True, 30)
                        k.poly(dark, *oval(0.75, 0.36))
                y = y1
                row += 1
                if last:
                    break
        # White lines of the floors, the bright edge of the wave.
        k.pipe(white, [F(-L / 2 + L * i / (n * 2), tops[i] + 0.1, 0) for i in range(n * 2 + 1)], 0.42, 5)
        ledge(k, white, F, -L / 2, L / 2, 40.9, 0.7, -8, 0.15)
        for e in (-1, 1):
            k.pipe(frame, [F(e * L / 2, 41.5, 0), F(e * L / 2, tops[0 if e < 0 else -1], 0)], 0.22, 5)
    k.poly(white, *[(x, 41.0, z) for x, z in ring])
    # The roof itself, white, sparkling with round plates.
    N, M = 44, 16
    at = lambda i, j: (mix(-54, 53.85, i / N), mix(-41.5, mix(-20.5, 41.5, i / N), j / M))  # noqa: E731
    k.grid(roof, [[(at(i, j)[0], top_at(*at(i, j)), at(i, j)[1]) for j in range(M + 1)] for i in range(N + 1)], angle=60)
    for _ in range(420):
        i, j = rnd.uniform(1, N - 1), rnd.uniform(0.6, M - 0.6)
        x, z = at(i, j)
        r = rnd.uniform(0.5, 1.0)
        e = 0.5
        if abs(top_at(x + 1, z) - top_at(x - 1, z)) > 1.8:
            continue
        gx, gz = (top_at(x + e, z) - top_at(x - e, z)) / (2 * e), (top_at(x, z + e) - top_at(x, z - e)) / (2 * e)
        k.poly(white if rnd.random() < 0.7 else frame, *[(x + math.cos(TAU * q / 7) * r, top_at(x, z) + 0.16 + math.cos(TAU * q / 7) * r * gx + math.sin(TAU * q / 7) * r * gz, z + math.sin(TAU * q / 7) * r) for q in range(7)])
    # The way in, a wide dark mouth at the city's end; the warehouse's old cranes on the water side.
    F, L = walls[0]
    k.box(white, (22, 5.4, 1.0), (0, 0, 0.3), F)
    k.poly(dark, F(-10, 0.1, 0.86), F(10, 0.1, 0.86), F(10, 4.6, 0.86), F(-10, 4.6, 0.86))
    F, L = walls[3]
    for s in (-28, -4, 20):
        k.box(frame, (0.7, 13, 0.7), (s, 24, 0.5), F)
        k.box(frame, (4.6, 3.2, 3.4), (s, 34, 1.6), F)
        k.pipe(frame, [F(s, 36.6, 2.4), F(s + 1, 43, 13)], [0.42, 0.2], 5)
        k.pipe(frame, [F(s, 37.6, -1), F(s + 1, 43, 13)], 0.1, 4)
    return k.node("elbphilharmonie", 6.0, 0.6, 14, broad=True)


def hamburg_rathaus():
    # +x faces the market square; the tall copper-topped tower stands in the middle of that front.
    k = Kit()
    stone, trim, dark = mat("hr_stone", 0x9E9786, 0.93), mat("hr_trim", 0xB5AD9A, 0.92), mat("hr_dark", 0x282B30, 0.35, 0.2)
    copper, gold = mat("hr_copper", 0x6FA08C, 0.55, 0.25), mat("hr_gold", 0xD9AE46, 0.32, 0.5)
    H = 25.0
    x1, zz = 20.5, 55.0
    block(k, stone, -24.5, x1, -zz, zz, H)
    slated(k, copper, 5.5, x1 + 0.5, -zz - 0.5, zz + 0.5, H + 0.5, 41, 4, "z")
    for e in (-1, 1):
        slated(k, copper, -25, 7, e * 49.5 - 6, e * 49.5 + 6, H + 0.5, 39, 3, "x")
    slated(k, copper, -25, -14, -zz, zz, H + 0.5, 37, 3, "z")
    for F, half, n, grand in ((facing(x1, 0, 1, 0), zz, 21, True), (facing(-24.5, 0, -1, 0), zz, 19, False), (facing(-2, zz, 0, 1), 22.5, 9, False), (facing(-2, -zz, 0, -1), 22.5, 9, False)):
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            k.poly(dark, F(s - bay * 0.3, 1.2, 0.05), F(s + bay * 0.3, 1.2, 0.05), F(s + bay * 0.3, 5.2, 0.05), F(s - bay * 0.3, 5.2, 0.05))
            bowed(k, dark, trim, F, s, 7.6, 14.0, bay * 0.3, 0.3)
            window(k, trim, dark, F, s, 16.0, bay * 0.26, 3.6, 1 if grand and i % 2 else 0)
            for q in (-bay * 0.16, bay * 0.16):
                k.poly(dark, F(s + q - 0.5, 21.6, 0.05), F(s + q + 0.5, 21.6, 0.05), F(s + q + 0.5, 23.4, 0.05), F(s + q - 0.5, 23.4, 0.05))
            for y in (1.0, 2.6, 4.2):
                k.box(trim, (bay * 0.38, 0.5, 0.3), (s + bay / 2, y, 0.1), F)
            flat(k, trim, F, s + bay / 2, 6.6, 20.4, 0.8, 0.5)
            if grand and abs(s) > 8:
                # Germany's emperors, in bronze, between the windows of the great hall.
                statue(k, mat("hr_bronze", 0x4A5C50, 0.6, 0.3), F(s + bay / 2, 15.4, 0.75), 2.7, triangles=90)
                k.box(trim, (1.1, 0.5, 1.0), (s + bay / 2, 14.9, 0.5), F)
            # A dormer with its own pediment, two storeys of them.
            if i % 2 == 0:
                dormer(k, trim, copper, dark, F, s, H + 0.8, 0.15, 1.1, 2.6, 4.0)
                k.ball(copper, 0.3, F(s, H + 5.0, 0.1), segs=6, rings=4)
            else:
                dormer(k, copper, copper, dark, F, s, H + 6.6, -2.0, 0.7, 1.4, 2.4)
        for y, d in ((6.0, 0.5), (14.6, 0.35), (20.6, 0.4), (24.4, 0.9)):
            k.cornice(trim, F, -half - d, half + d, [(0, y - 0.4), (d, y - 0.1), (d, y + 0.35), (0, y + 0.5)], False)
        fence(k, trim, F, -half, half, H, 1.2, 0.5, 1.6)
        for s in [-half + 0.8 + j * (2 * half - 1.6) / (n // 2) for j in range(n // 2 + 1)]:
            k.box(trim, (0.7, 1.7, 0.7), (s, H, 0.5), F)
            statue(k, trim, F(s, H + 1.7, 0.5), 2.0, triangles=60)
    # End pavilions with their round gables, on the square.
    F = facing(x1, 0, 1, 0)
    for s in (-45, 45):
        k.box(stone, (13, H + 5, 2.4), (s, 0, 0.4), F)
        for q in (-3.6, 0, 3.6):
            bowed(k, dark, trim, off(F, 1.62), s + q, 7.6, 14, 1.15, 0.26)
            window(k, trim, dark, F, s + q, 16, 1.0, 3.6, 1, 1.62)
            window(k, trim, dark, F, s + q, 23, 0.9, 3.4, 0, 1.62)
            bowed(k, dark, trim, off(F, 1.62), s + q, 0.6, 5.2, 1.3, 0.2)
        for q in (-5.6, -1.8, 1.8, 5.6):
            flat(k, trim, off(F, 1.7), s + q, 6.6, 21, 0.7, 0.5)
        for y in (6, 14.6, 21.4, 28.6):
            k.cornice(trim, F, s - 7, s + 7, [(1.5, y - 0.4), (2.2, y), (2.2, y + 0.4), (1.5, y + 0.6)])
        for w, y, h in ((5.6, 30, 4.6), (3.6, 34.6, 3.6), (1.8, 38.2, 2.4)):
            k.box(stone, (2 * w, h, 1.8), (s, y, 0.4), F)
            k.box(trim, (2 * w + 0.8, 0.5, 2.2), (s, y + h - 0.3, 0.4), F)
            for e in (-1, 1):
                k.grid(trim, [disc(F, r, d, s + e * (w + 0.2), y + 0.9, 10) for r, d in ((0.9, 0.2), (0.9, 1.1), (0.3, 1.1))], True, 30)
                spike(k, trim, F, s + e * (w - 0.3), y + h, 0.6, 0.5, 2.2)
        window(k, trim, dark, F, s, 31, 1.2, 2.6, 2, 1.3)
        gable(k, trim, F, s, 40.6, 2.0, 1.6, 1.2, 1.0)
        statue(k, trim, F(s, 42.2, 0.6), 2.6, triangles=80)
        slated(k, copper, x1 - 14, x1 + 0.6, s - 5.6, s + 5.6, 30, 39.4, 0, "x")
    # The tower.
    x, z, w = 18.0, -1.0, 6.9
    k.box(stone, (2 * w, 50, 2 * w), (x, 0, z))
    for ax, az in SIDES:
        F = facing(x + ax * w, z + az * w, ax, az)
        for s in (-w + 0.9, w - 0.9):
            k.box(stone, (2.0, 50, 1.0), (s, 0, 0.2), F)
            for y in range(2, 48, 3):
                k.box(trim, (2.2, 0.5, 1.2), (s, y, 0.2), F)
            k.box(trim, (1.4, 2.4, 1.4), (s, 50.6, 0.2), F)
            k.turned(copper, [(0.9, 53), (0.9, 54.4), (0.3, 56), (0.05, 58.4)], 8, F(s, 0, 0.2), angle=30)
        for y, y1 in ((27.5, 33.5), (43, 48.5)):
            for q in (-2.6, 0, 2.6):
                bowed(k, dark, trim, F, q, y, y1, 0.85, 0.3)
        for y in (6, 14.6, 26, 35.2, 41.6, 49.6):
            k.cornice(trim, F, -w - 0.7, w + 0.7, [(0, y - 0.5), (0.9, y), (0.9, y + 0.6), (0, y + 0.8)])
        k.grid(trim, [disc(F, r, d, 0, 38.4, 28) for r, d in ((2.7, 0.1), (2.7, 0.7), (2.25, 0.7), (2.25, 0.35))], True, 30)
        k.poly(mat("hr_face", 0x1E2A38, 0.5), *disc(F, 2.3, 0.4, 0, 38.4, 28))
        for t in range(12):
            a = TAU * t / 12
            k.box(gold, (0.2, 0.5, 0.08), (math.cos(a) * 1.9, 38.15 + math.sin(a) * 1.9, 0.46), F)
        k.pipe(gold, [F(0, 38.4, 0.55), F(1.3, 39.2, 0.55)], 0.1, 4)
        k.pipe(gold, [F(0, 38.4, 0.55), F(0.3, 36.7, 0.55)], 0.08, 4)
        fence(k, trim, F, -w, w, 50.4, 1.3, 0.4, 1.2)
        k.box(gold, (2.4, 2.0, 0.2), (0, 23.2, 0.2), F)
    F = facing(x + w, z, 1, 0)
    k.arch(stone, off(F, 1.2), -4.4, 4.4, 0, 14, 0, 2.6, 5.4, 0, 1.1, 10, (0.6, 0.4), dark)
    for s in (-3.7, 3.7):
        giant(k, trim, F, s, 1.7, 0.4, 9.6, 0.5, 10)
    k.box(trim, (9.4, 0.9, 2.6), (0, 9.8, 1.0), F)
    bowed(k, dark, trim, off(F, 1.22), 0, 11, 13.4, 1.4, 0.3)
    k.poly(mat("hr_mosaic", 0xB8923E, 0.4, 0.3), F(-1.8, 15.6, 0.3), F(1.8, 15.6, 0.3), F(1.8, 21.6, 0.3), F(-1.8, 21.6, 0.3))
    statue(k, mat("hr_bronze", 0x4A5C50, 0.6, 0.3), F(0, 15.9, 0.9), 3.6, triangles=160)
    k.turned(stone, [(6.6, 50.4), (6.2, 51), (6.2, 60)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, 6.2 * math.cos(math.pi / 8), 0, x, z)
        bowed(k, dark, trim, G, 0, 52, 58.4, 1.3, 0.34)
        J = around(TAU * (i + 0.5) / 8, 6.3, 0, x, z)
        k.box(trim, (0.9, 9.4, 0.8), (0, 51, 0), J)
        k.turned(copper, [(0.5, 60.6), (0.5, 62), (0.05, 64.6)], 6, J(0, 0, 0), angle=30)
    k.turned(trim, [(6.2, 59.4), (7.0, 60), (7.0, 60.6), (6.0, 60.8)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    # Its copper helm: a swelling skirt, an open lantern, a long thin spire with an eagle on it.
    k.turned(copper, [(6.4, 60.8), (6.3, 62.4), (5.2, 65.4), (4.0, 68), (3.4, 70.4), (3.2, 72), (3.6, 72.4), (3.6, 73)], 8, (x, 0, z), turn=math.pi / 8, angle=24)
    for i in range(8):
        J = around(TAU * (i + 0.5) / 8, 2.9, 0, x, z)
        k.box(copper, (0.6, 7, 0.6), (0, 73, 0), J)
        G = around(TAU * i / 8, 5.4, 0, x, z)
        if i % 2 == 0:
            dormer(k, copper, copper, dark, G, 0, 62.4, 0.9, 0.7, 1.8, 2.4)
    k.turned(dark, [(1.6, 73), (1.6, 80)], 8, (x, 0, z), angle=20)
    k.turned(copper, [(3.4, 79.6), (3.9, 80), (3.9, 80.8), (3.0, 82.4), (2.0, 85.6), (1.5, 88.4), (1.9, 88.8), (1.9, 89.6), (1.1, 91), (0.7, 98), (0.16, 108)], 8, (x, 0, z), turn=math.pi / 8, angle=24)
    k.ball(gold, 0.55, (x, 108.4, z), segs=10, rings=7)
    k.pipe(gold, [(x, 108, z), (x, 110.4, z)], 0.12, 4)
    for e in (-1, 1):
        k.poly(gold, (x, 110.2, z), (x, 110.9, z + e * 1.1), (x, 111.9, z + e * 1.3), (x, 111.2, z))
    k.ball(gold, 0.35, (x, 111.2, z), (0.7, 1.6, 0.7), 8, 6)
    return k.node("hamburg-rathaus", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Brussels: the town hall and the cathedral
def brussels_town_hall():
    # +x faces the Grand-Place; the belfry stands out of that front, a little to one side of its middle.
    k = Kit()
    stone, trim, dark = mat("bt_stone", 0xA39B8C, 0.93), mat("bt_trim", 0xB9B1A0, 0.92), mat("bt_dark", 0x2A2D31, 0.4, 0.2)
    slate, gold = mat("bt_slate", 0x4B5158, 0.72, 0.1), mat("bt_gold", 0xE2B64A, 0.3, 0.55)
    x0, x1, z0, z1, H = 6.5, 22.2, -31.5, 30.5, 20.5
    zm, half = (z0 + z1) / 2, (z1 - z0) / 2
    block(k, stone, x0, x1, z0, z1, H)
    slated(k, slate, x0 - 0.3, x1 + 0.2, z0, z1, H + 0.4, H + 15, 0, "z")
    for z in (z0, z1):
        q = z + (0.12 if z > 0 else -0.12)
        k.poly(stone, (x0, H, q), (x1, H, q), ((x0 + x1) / 2, H + 15.8, q))
    F = facing(x1, zm, 1, 0)
    n = 17
    bay = 2 * half / n
    tower = -3.0 - zm
    S = 1 if F(1, 0)[2] > F(0, 0)[2] else -1
    ts = tower * S
    for i in range(n):
        s = -half + (i + 0.5) * bay
        if abs(s - ts) < 5.4:
            continue
        # The arcade, its vault dark behind it; two storeys of tall windows; saints on every pier.
        k.arch(stone, off(F, 1.2), s - bay / 2, s + bay / 2, 0, 6.4, s, bay * 0.37, 3.7, 0, 1.1, 6, (0.2, 0.14), dark, rise=1.35)
        k.poly(stone, F(s - bay / 2, 6.4, 1.2), F(s + bay / 2, 6.4, 1.2), F(s + bay / 2, 6.4, 0), F(s - bay / 2, 6.4, 0))
        for y, y1 in ((8.0, 12.6), (14.2, 18.8)):
            tall_window(k, trim, dark, F, s, y, y1, bay * 0.3, 2, 0.06, True, 0.14)
            k.box(trim, (bay * 0.6, 0.14, 0.14), (s, y + 1.9, 0.12), F)
        k.box(stone, (0.7, H, 0.7), (s + bay / 2, 0, 0.3), F)
        for y in (8.4, 14.6):
            statue(k, trim, F(s + bay / 2, y, 0.95), 1.9, triangles=70)
            k.box(trim, (0.7, 1.5, 0.7), (s + bay / 2, y + 2.2, 0.9), F, 0.1)
            k.box(trim, (0.6, 0.4, 0.7), (s + bay / 2, y - 0.4, 0.9), F)
        spike(k, trim, F, s + bay / 2, H, 0.4, 0.6, 3.6)
        # Four rows of dormers up the steep slate.
        for row in range(4):
            if (i + row) % 2 == 0 or row == 0:
                y = H + 1.6 + row * 3.1
                dormer(k, slate, slate, dark, F, s, y, -(y - H) * 8.0 / 15 + 0.35, 0.55 - row * 0.05, 1.3, 1.7)
                k.pipe(gold, [F(s, y + 1.7, -(y - H) * 8 / 15 + 0.3), F(s, y + 2.7, -(y - H) * 8 / 15 + 0.3)], 0.05, 3)
    for y in (6.6, 13.2, 19.8):
        for a, c in ((-half, ts - 5.4), (ts + 5.4, half)):
            k.cornice(trim, F, a, c, [(0, y - 0.3), (0.5, y), (0.5, y + 0.3), (0, y + 0.45)], False)
    for a, c in ((-half, ts - 5.4), (ts + 5.4, half)):
        fence(k, trim, F, a, c, 6.5, 1.0, 1.0, 1.0)
        fence(k, trim, F, a, c, H, 1.3, 0.5, 0.9)
    # The two sides and the back of that range, plainer; the ranges round the courtyard behind.
    block(k, stone, -14, x0 + 1, 11, 28.5, 17)
    slated(k, slate, -14, x0 + 1, 10.6, 28.9, 17.3, 27, 0, "x")
    block(k, stone, -14, x0 + 1, -33, -19.6, 17)
    slated(k, slate, -14, x0 + 1, -33.4, -19.2, 17.3, 26, 0, "x")
    block(k, stone, -29.5, -13, -37, 26, 17)
    slated(k, slate, -30, -12.6, -37.4, 26.4, 17.3, 24.6, 4, "z")
    for G, w, m in ((facing(-4, 28.5, 0, 1), 10, 5), (facing(-4, -33, 0, -1), 10, 5), (facing(-29.5, -5.5, -1, 0), 31, 13), (facing(-21, 26, 0, 1), 8, 4), (facing(-21, -37, 0, -1), 8, 4),
                    (facing((x0 + x1) / 2, z0, 0, -1), 7.6, 4), (facing((x0 + x1) / 2, z1, 0, 1), 7.6, 4)):
        for i in range(m):
            s = -w + (i + 0.5) * 2 * w / m
            for y in (1.6, 7.2, 12.4):
                window(k, trim, dark, G, s, y, 0.75, 3.0, 0, 0.0, 0.2)
        for y in (5.8, 16.4):
            k.cornice(trim, G, -w, w, [(0, y - 0.2), (0.4, y), (0.4, y + 0.4), (0, y + 0.5)], False)
    # Corner turrets, eight-sided, open at the top under a stone point.
    for x, z in ((x1, z0), (x1, z1), (x0, z0), (x0, z1)):
        k.turned(stone, [(1.5, 0), (1.5, H + 9)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for y in (H + 1, H + 5):
            k.turned(trim, [(1.5, y - 0.3), (2.0, y), (2.0, y + 1.0), (1.8, y + 1.0), (1.8, y)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(8):
                k.poly(dark, *[around(TAU * i / 8, 1.5 * math.cos(math.pi / 8) + 0.03, 0, x, z)(q, t) for q, t in ((-0.3, y + 1.2), (0.3, y + 1.2), (0.3, y + 3.0), (0, y + 3.6), (-0.3, y + 3.0))])
        spire(k, trim, trim, x, z, 1.7, H + 9, H + 17, 8, True, 6)
        k.pipe(gold, [(x, H + 17, z), (x, H + 19, z)], 0.07, 4)
    # The belfry: square to the roof's foot, then eight sides, ever slimmer, the archangel on its point.
    x, z, w = 17.2, -3.0, 5.0
    k.box(stone, (2 * w + 2, 38, 2 * w), (x + 0.4, 0, z))
    for ax, az in SIDES:
        G = facing(x + 0.4 + ax * (w + 1), z + az * w, ax, az)
        W = w if ax else w + 1
        for s in (-W + 0.6, W - 0.6):
            k.box(stone, (1.7, 39, 1.5), (s, 0, 0.3), G)
            for q in (-0.6, 0.6):
                upright(k, trim, G, s + q, 0, 39, 0.18, 0.9, 1.15)
            spike(k, trim, G, s, 39, 0.3, 1.2, 9)
        for y, y1 in ((8, 13.4), (14.8, 20.4), (22, 29), (30.4, 37)):
            for s in (-1.9, 1.9):
                tall_window(k, trim, dark, G, s, y, y1, 1.15, 2, 0.08, True, 0.16)
        for y in (7, 14, 21.2, 29.6, 38):
            k.cornice(trim, G, -W - 0.3, W + 0.3, [(0, y - 0.3), (0.5, y), (0.5, y + 0.4), (0, y + 0.6)], False)
        fence(k, trim, G, -W, W, 38.4, 1.3, 0.4, 0.9)
    G = facing(x + 0.4 + w + 1, z, 1, 0)
    for q in range(4):
        h = 1.7 + q * 0.36
        k.pipe(trim, [G(-h, 0.2, 0.3 + q * 0.3), G(-h, 3.8, 0.3 + q * 0.3), G(-h * 0.6, 5.8, 0.3 + q * 0.3), G(0, 6.8 + q * 0.3, 0.3 + q * 0.3), G(h * 0.6, 5.8, 0.3 + q * 0.3), G(h, 3.8, 0.3 + q * 0.3), G(h, 0.2, 0.3 + q * 0.3)], 0.2, 5)
    k.poly(mat("bt_door", 0x4C3524, 0.8), G(-1.6, 0.1, 0.12), G(1.6, 0.1, 0.12), G(1.6, 4.2, 0.12), G(0, 6.4, 0.12), G(-1.6, 4.2, 0.12))
    for y0, y1, r in ((38.4, 53, 4.6), (53, 65, 3.7), (65, 74, 2.7)):
        k.turned(stone, [(r * 0.8, y0), (r * 0.8, y1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, r * 0.8 * math.cos(math.pi / 8), 0, x, z)
            tall_window(k, trim, dark, G, 0, y0 + 1.6, y1 - 1.6, r * 0.24, 1, 0.08, True, 0.15)
            pointed(k, trim, G, 0, y1 - 2.0, r * 0.32, r * 1.05, 0.35, 0.16)
            J = around(TAU * (i + 0.5) / 8, r, 0, x, z)
            k.box(stone, (0.7, y1 - y0, 0.9), (0, y0, 0), J)
            spike(k, trim, J, 0, y1, 0, 0.75, r * 1.5)
        k.turned(trim, [(r * 0.8, y1 - 0.4), (r + 0.4, y1), (r + 0.4, y1 + 0.4), (r * 0.7, y1 + 0.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    pierced(k, trim, x, z, 2.3, 74.4, 90, 8, 7, 0.22)
    # St Michael in gilded metal, his sword up, the dragon under him.
    k.ball(gold, 0.6, (x, 90.6, z), segs=10, rings=7)
    statue(k, gold, (x, 91, z), 4.6, wings=True, triangles=260)
    k.pipe(gold, [(x, 94, z + 0.9), (x, 97, z + 1.5)], 0.1, 4)
    return k.node("brussels-town-hall", 6.0, 0.48, 14, broad=True)


def brussels_cathedral():
    # -x is its west front, over the wide stair: two square towers that never got their spires.
    k = Kit()
    stone, trim, dark = mat("bc_stone", 0xA29A89, 0.94), mat("bc_trim", 0xB6AE9C, 0.92), mat("bc_dark", 0x2B2E33, 0.4, 0.2)
    slate, copper, gold = mat("bc_slate", 0x545B61, 0.72, 0.1), mat("bc_copper", 0x6E9483, 0.55, 0.25), mat("bc_gold", 0xDDB046, 0.32, 0.5)
    zc = 0.3
    block(k, stone, -46, 32, zc - 6.4, zc + 6.4, 27)
    slated(k, slate, -46, 34, zc - 6.8, zc + 6.8, 27.4, 39, 0, "x")
    k.turned(stone, [(6.4, 0), (6.4, 27)], 10, (32, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(slate, [(6.8, 27.4), (0.1, 39)], 10, (34, 0, zc), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    block(k, stone, 0, 13, -19, 21.5, 27)
    slated(k, slate, -0.4, 13.4, -18.6, 21, 27.4, 39, 0, "z")
    for e in (-1, 1):
        block(k, stone, -44, 30, *sorted((zc + e * 6, zc + e * 15.4)), 12.6)
        k.poly(slate, (-44, 12.8, zc + e * 15.6), (30, 12.8, zc + e * 15.6), (30, 17, zc + e * 6.4), (-44, 17, zc + e * 6.4))
        # The two great chapels beside the choir.
        a, c = sorted((zc + e * 14, zc + e * 27.6))
        block(k, stone, 14, 34, a, c, 17)
        slated(k, slate, 13.6, 34, a - 0.4, c + 0.4, 17.3, 27.5, 0, "x")
        k.turned(stone, [(6.8, 0), (6.8, 17)], 6, (34, 0, (a + c) / 2), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
        k.turned(slate, [(7.2, 17.3), (0.1, 27.5)], 6, (34, 0, (a + c) / 2), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
        for i in range(6):
            H = around(-math.pi / 2 + math.pi * (i + 0.5) / 6, 6.8 * math.cos(math.pi / 12), 0, 34, (a + c) / 2)
            tall_window(k, trim, dark, H, 0, 3, 15.4, 1.15, 1, 0.08, True, 0.15)
        for i in range(4):
            F = facing(16.6 + i * 5.0, zc + e * 27.6, 0, e)
            tall_window(k, trim, dark, F, 0, 3, 15.4, 1.6, 3, 0.08, True, 0.15)
            k.box(stone, (1.0, 19, 1.4), (2.5, 0, 0.3), F)
            spike(k, trim, F, 2.5, 19, 0.3, 0.9, 5)
            fence(k, trim, F, -2.5, 2.5, 17, 1.0, 0.2, 1.0)
        for i in range(12):
            x = -41 + i * 6.1
            G = facing(x, zc + e * 6.4, 0, e)
            if not -4 < x < 15:
                tall_window(k, trim, dark, G, 0, 17.6, 26, 1.9, 3, 0.08, True, 0.16)
            if x < -2:
                F = facing(x, zc + e * 15.4, 0, e)
                tall_window(k, trim, dark, F, 0, 3.4, 11.8, 1.8, 3, 0.08, True, 0.16)
                gable(k, stone, off(F, 0.05), 0, 12.4, 2.9, 3.8, 0.2, 0.3)
                fence(k, trim, F, -3, 3, 12.6, 0.9, 0.2, 1.0)
                k.box(stone, (1.1, 19, 2.0), (3.05, 0, 0.2), F)
                spike(k, trim, F, 3.05, 19, 0.2, 1.2, 6)
                k.pipe(stone, [F(3.05, 16.4, -0.6), F(3.05, 20, -4.2), F(3.05, 22.6, -8.6)], 0.42, 4)
            k.box(stone, (0.9, 11, 0.8), (3.05, 16.4, 0.2), G)
            spike(k, trim, G, 3.05, 27, 0.2, 0.8, 4)
            fence(k, trim, G, -3, 3, 27, 1.0, 0.2, 1.1)
    for i in range(7):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 7
        tall_window(k, trim, dark, around(a, 6.4 * math.cos(math.pi / 14), 0, 32, zc), 0, 14, 26, 1.0, 1, 0.08, True, 0.15)
        spike(k, trim, around(a + math.pi / 14, 6.6, 0, 32, zc), 0, 26, 0, 0.8, 5)
    # The round copper-topped chapel behind the choir.
    k.turned(stone, [(5.0, 0), (5.0, 11)], 8, (43, 0, zc), turn=math.pi / 8, angle=20)
    k.turned(copper, [(5.3, 11), (4.4, 14), (2.0, 16), (1.4, 16.4), (1.4, 18.6), (0.1, 20.6)], 16, (43, 0, zc), angle=30)
    # The transept's fronts.
    for e, z in ((-1, -19), (1, 21.5)):
        F = facing(6.5, z, 0, e)
        tall_window(k, trim, dark, F, 0, 9, 25, 3.6, 5, 0.1, True, 0.24)
        tall_window(k, trim, dark, F, 0, 0.2, 7, 1.6, 1, 0.1, True, 0.24)
        k.poly(stone, F(-6.7, 27, -0.3), F(6.7, 27, -0.3), F(0, 40.4, -0.3))
        for a in (-1, 1):
            k.pipe(trim, [F(a * 6.7, 27, 0), F(0, 40.8, 0)], 0.32, 4)
            k.box(stone, (1.8, 29, 2.2), (a * 6.4, 0, 0), F)
            spike(k, trim, F, a * 6.4, 29, 0, 1.6, 9)
        tall_window(k, trim, dark, off(F, -0.3), 0, 29, 34, 1.0, 1)
        fence(k, trim, F, -6, 6, 27, 1.1, 0.2, 1.0)
    # A small copper spire over the crossing.
    k.turned(copper, [(1.6, 38), (1.6, 43), (2.0, 43.4), (1.4, 45), (0.08, 52)], 8, (6.5, 0, zc), angle=24)
    # The west towers.
    for z in (-14.2, 9.8 + 0.0):
        x, z = -49.6, z
        for y0, y1, w in ((0, 14, 6.9), (14, 27, 6.6), (27, 45, 6.2), (45, 62, 5.8)):
            k.box(stone, (2 * w, y1 - y0, 2 * w), (x, y0, z))
            for ax, az in SIDES:
                F = facing(x + ax * w, z + az * w, ax, az)
                for s in (-w + 0.9, w - 0.9):
                    k.box(stone, (1.9, y1 - y0, 1.5), (s, y0, 0.3), F)
                    for q in (-0.7, 0.7):
                        upright(k, trim, F, s + q, y0, y1, 0.18, 0.9, 1.2)
                    k.box(trim, (0.9, 4.6, 0.9), (s, y1 - 0.4, 0.8), F, 0.05)
                if y0 >= 27:
                    for s in (-w * 0.32, w * 0.32):
                        tall_window(k, trim, dark, F, s, y0 + 2, y1 - 3, w * 0.2, 1, 0.1, True, 0.2)
                    pointed(k, trim, F, 0, y1 - 5, w * 0.6, 6.4, 0.4, 0.2)
                elif y0:
                    tall_window(k, trim, dark, F, 0, y0 + 1.6, y1 - 1.4, w * 0.42, 3, 0.1, True, 0.22)
                k.cornice(trim, F, -w - 0.3, w + 0.3, [(0, y1 - 0.7), (0.5, y1 - 0.4), (0.5, y1), (0, y1 + 0.2)], False)
                fence(k, trim, F, -w, w, y1, 1.2, 0.35, 0.9)
        for a in (-1, 1):
            for c in (-1, 1):
                k.turned(stone, [(1.2, 60), (1.2, 65)], 8, (x + a * 5.4, 0, z + c * 5.4), angle=20)
                k.turned(trim, [(1.4, 65), (0.1, 68.6)], 8, (x + a * 5.4, 0, z + c * 5.4), angle=20)
        k.poly(slate, (x - 5.6, 62.2, z - 5.6), (x + 5.6, 62.2, z - 5.6), (x + 5.6, 62.2, z + 5.6), (x - 5.6, 62.2, z + 5.6))
    # Between them: three doors, the great window, a gable with stone tracery.
    zf = -2.2
    F = facing(-54.6, zf, -1, 0)
    k.box(stone, (9, 34, 11), (-50, 0, zf))
    tall_window(k, trim, dark, F, 0, 13, 32, 4.0, 5, 0.12, True, 0.28)
    for s, d, h, t in ((0, 0.2, 2.4, 9.4), (-12, 2.0, 1.8, 8.0), (12, 2.0, 1.8, 8.0)):
        D = off(F, d)
        for q in range(3):
            w = h - q * 0.32
            k.pipe(trim, [D(s - w - 0.6, 0.2, 0.9 - q * 0.26), D(s - w - 0.6, t - 3.6, 0.9 - q * 0.26), D(s - w * 0.58, t - 0.8, 0.9 - q * 0.26), D(s, t + 0.8, 0.9 - q * 0.26), D(s + w * 0.58, t - 0.8, 0.9 - q * 0.26), D(s + w + 0.6, t - 3.6, 0.9 - q * 0.26), D(s + w + 0.6, 0.2, 0.9 - q * 0.26)], 0.28, 5)
        tall_window(k, trim, dark, D, s, 0.2, t, h, 1, 0.2, False)
        pointed(k, trim, D, s, t - 2, h + 1.6, h + 4.0, 0.9, 0.26)
    fence(k, trim, F, -5.4, 5.4, 11.6, 1.2, 0.6, 0.9)
    k.poly(stone, F(-5.6, 34, -0.3), F(5.6, 34, -0.3), F(0, 45, -0.3))
    for a in (-1, 1):
        k.pipe(trim, [F(a * 5.6, 34, 0), F(0, 45.4, 0)], 0.32, 4)
        tall_window(k, trim, dark, off(F, -0.3), a * 1.7, 35, 40, 0.65, 0)
        for q in range(5):
            k.box(trim, (0.5, 2.4, 0.5), (a * (4.9 - q * 0.95), 35.4 + q * 1.9, 0), F, 0.05)
    tall_window(k, trim, dark, off(F, -0.3), 0, 35, 42.4, 0.75, 0)
    k.ball(gold, 0.4, F(0, 46, -0.1), segs=8, rings=5)
    # The stair up to it.
    for i in range(12):
        k.box(trim, (0.9 * (12 - i) + 0.4, 0.17, 30), (-56 - 0.45 * (12 - i), i * 0.17 - 0.4, zf))
    return k.node("brussels-cathedral", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Copenhagen: the Marble Church, the City Hall
def marmorkirken():
    # +z is its portico, looking to the palaces; the green ribbed dome over a drum of columns.
    k = Kit()
    stone, trim, dark = mat("mk_stone", 0xB9B5AA, 0.9), mat("mk_trim", 0xCBC7BC, 0.88), mat("mk_dark", 0x272B2F, 0.35, 0.2)
    copper, rib, gold = mat("mk_copper", 0x5F9A86, 0.5, 0.25), mat("mk_rib", 0x7FB09C, 0.5, 0.25), mat("mk_gold", 0xE0B84E, 0.3, 0.55)
    cx, cz, R = 0.0, -2.5, 20.6
    k.turned(stone, [(R + 0.7, 0), (R + 0.7, 2.6), (R, 2.8), (R, 21), (R + 1.0, 21.6), (R + 1.0, 22.4), (R, 22.6), (R, 24)], 32, (cx, 0, cz), angle=25)
    n = 16
    for i in range(n):
        a = TAU * (i + 0.5) / n
        F = around(a, R * math.cos(math.pi / 32), 0, cx, cz)
        if abs(math.sin(a) - 1) < 0.12:
            continue
        window(k, trim, dark, F, 0, 5.0, 1.3, 5.6, 1, 0.05)
        window(k, trim, dark, F, 0, 14.4, 1.2, 3.4, 0, 0.05)
        G = around(TAU * i / n, R, 0, cx, cz)
        flat(k, trim, G, 0, 2.8, 21, 1.3, 0.7)
        if math.sin(TAU * i / n) < 0.86:
            # The Church's great men, in bronze, round its roof and its foot.
            k.box(trim, (1.3, 1.6, 1.3), (0, 24, -0.4), G)
            statue(k, mat("mk_bronze", 0x55695F, 0.6, 0.3), G(0, 25.6, -0.4), 2.9, triangles=80)
    for q in range(48):
        G = around(TAU * q / 48, R - 0.3, 0, cx, cz)
        k.box(trim, (0.5, 1.2, 0.4), (0, 22.6, 0), G)
    k.turned(trim, [(R, 23.7), (R + 0.2, 23.9), (R + 0.2, 24.2), (R - 0.6, 24.2)], 32, (cx, 0, cz), angle=25)
    k.turned(copper, [(R - 0.4, 24), (18.6, 26)], 32, (cx, 0, cz), angle=25)
    # The two ends, north and south, and the back.
    for ax, az, half, out in ((1, 0, 3.6, 22.4), (-1, 0, 3.6, 22.4), (0, -1, 12.6, 24.4)):
        F = facing(cx + ax * out, cz + az * out, ax, az)
        k.box(stone, (2 * half, 21, 8), (0, 0, -4), F)
        for s in ([-half * 0.62, 0, half * 0.62] if half > 5 else [0]):
            window(k, trim, dark, F, s, 5.0, 1.3, 5.6, 1, 0.05)
            window(k, trim, dark, F, s, 14.4, 1.2, 3.4, 0, 0.05)
        for s in (-half + 0.7, half - 0.7):
            flat(k, trim, F, s, 0.4, 20.4, 1.2, 0.6)
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 20.4), (0.9, 21.2), (0.9, 22.0), (0, 22.2)])
        gable(k, trim, F, 0, 22, half + 0.7, half * 0.42, 0.7, 1.6)
    # The portico.
    F = facing(0, 24.6, 0, 1)
    k.box(stone, (25, 21, 14), (0, 0, -7.4), F)
    temple_front(k, stone, trim, facing(0, 24.6, 0, 1), 19.0, 18.8, 5.0, 3.0, 1.0)
    for i in range(6):
        giant(k, trim, F, -7.6 + i * 3.04 + (0.0 if 0 < i < 5 else 0), 1.6, 1.6, 17.0, 0.86, 14)
    k.box(trim, (19.4, 1.9, 3.4), (0, 17.0, 1.3), F)
    k.poly(dark, F(-1.6, 1.6, 0.05), F(1.6, 1.6, 0.05), F(1.6, 8.6, 0.05), F(-1.6, 8.6, 0.05))
    for s in (-5, 5):
        window(k, trim, dark, F, s, 3.2, 1.0, 4.2, 0, 0.02)
    for s in (-5, 0, 5):
        window(k, trim, dark, F, s, 11.6, 1.0, 2.6, 0, 0.02)
    k.box(gold, (13, 0.55, 0.1), (0, 17.75, 3.05), F)
    for i in range(8):
        k.box(trim, (21 + (8 - i) * 0.5, 0.2, 3.6 + (8 - i) * 0.5), (0, i * 0.2, 1.6 + (8 - i) * 0.25), F)
    # The drum: twenty-four columns in pairs, tall windows, the oval lights of the attic.
    r = 16.6
    k.turned(stone, [(18.4, 25), (18.4, 27.4), (r, 27.8), (r, 40), (r + 1.4, 40.8), (r + 1.4, 41.6), (r + 0.2, 41.8), (r + 0.2, 44.4), (r + 0.8, 44.8), (r + 0.8, 45.4), (r, 45.6)], 48, (cx, 0, cz), angle=25)
    for i in range(12):
        F = around(TAU * (i + 0.5) / 12, r - 0.05, 0, cx, cz)
        window(k, trim, dark, F, 0, 29.4, 1.35, 7.4, 1 if i % 2 else 2, 0.08)
        for s in (-1, 1):
            G = around(TAU * i / 12 + s * 0.052, r + 0.9, 0, cx, cz)
            giant(k, trim, G, 0, 0, 27.6, 40.2, 0.52, 9)
        k.poly(dark, *disc(F, 0.8, 0.32, 0, 43.1, 12))
        k.grid(trim, [disc(F, q, d, 0, 43.1, 12) for q, d in ((1.1, 0.2), (1.1, 0.5), (0.82, 0.5), (0.8, 0.3))], True, 30)
    # The dome, a rib over every pair of columns, two rows of round lights with gold about them.
    dome = [(16.4 * math.cos(t) ** 0.94 + 0.0, 45.4 + 15.6 * math.sin(t)) for t in [math.pi / 2 * i / 14 * 0.87 for i in range(15)]]
    k.turned(copper, dome, 48, (cx, 0, cz), angle=40)
    for i in range(12):
        a = TAU * i / 12
        for q in (-0.035, 0.035):
            k.pipe(rib, [(cx + math.cos(a + q * (1 + j * 0.02)) * (rr + 0.12), y, cz + math.sin(a + q * (1 + j * 0.02)) * (rr + 0.12)) for j, (rr, y) in enumerate(dome)], 0.3, 4, caps=False)
        a += math.pi / 12
        for t, w in ((3, 1.0), (7, 0.75)):
            rr, y = dome[t]
            F = around(a, rr, 0, cx, cz)
            k.box(copper, (2.4 * w, 2.4 * w, 2.6), (0, y - 1.0 * w, -0.7), F)
            k.grid(gold, [disc(F, q * w, d, 0, y + 0.2, 14) for q, d in ((1.05, 0.6), (1.05, 0.85), (0.78, 0.85), (0.76, 0.64))], True, 30)
            k.poly(dark, *disc(F, 0.78 * w, 0.66, 0, y + 0.2, 14))
    top = dome[-1][1]
    k.turned(copper, [(dome[-1][0] + 0.6, top - 0.3), (dome[-1][0] + 0.8, top + 0.5), (3.2, top + 0.9)], 24, (cx, 0, cz), angle=30)
    for i in range(8):
        F = around(TAU * i / 8, 2.7, 0, cx, cz)
        k.column(rib, F, 0, 0, top + 0.8, top + 5.0, 0.32, 8)
        k.poly(dark, *[around(TAU * (i + 0.5) / 8, 2.0, 0, cx, cz)(q, y) for q, y in ((-0.7, top + 0.9), (0.7, top + 0.9), (0.7, top + 4.6), (-0.7, top + 4.6))])
    k.turned(copper, [(3.3, top + 5.0), (3.4, top + 5.6), (2.6, top + 6.2), (2.2, top + 7.6), (1.0, top + 8.8), (0.3, top + 9.6), (0.12, top + 12)], 16, (cx, 0, cz), angle=35)
    k.ball(gold, 0.6, (cx, top + 12.4, cz), segs=10, rings=7)
    k.box(gold, (0.16, 2.6, 0.16), (cx, top + 12.8, cz))
    k.box(gold, (1.5, 0.16, 0.16), (cx, top + 14.4, cz))
    return k.node("marmorkirken", 6.0, 0.5, 16, broad=True)


def copenhagen_city_hall():
    # -z faces the square: a long red front, a gold bishop over the door; the slim tower stands behind its right end.
    k = Kit()
    brick, trim, dark = mat("ch_brick", 0x8A4C3B, 0.92), mat("ch_trim", 0xB9A78E, 0.9), mat("ch_dark", 0x25292D, 0.35, 0.2)
    slate, copper, gold = mat("ch_slate", 0x4B4543, 0.78), mat("ch_copper", 0x6D9B88, 0.55, 0.25), mat("ch_gold", 0xE4B94C, 0.28, 0.6)
    x0, x1, z0, z1 = -37.8, 36.4, -64.4, 64.4
    H = 22.0
    for a, c, d, e, way, up in ((x0, x1, z0, z0 + 14, "x", 34), (x0, x1, z1 - 12, z1, "x", 30), (x0, x0 + 12, z0 + 14, z1 - 12, "z", 30), (x1 - 12, x1, z0 + 14, z1 - 12, "z", 30), (x0 + 12, x1 - 12, -20, -8, "x", 31)):
        block(k, brick, a, c, d, e, H)
        slated(k, slate, a + 0.5, c - 0.5, d + 0.7, e - 0.7, H + 0.2, up, 0 if way == "x" and up == 34 else 3, way)
    fronts = ((facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2, 17, True), (facing((x0 + x1) / 2, z1, 0, 1), (x1 - x0) / 2, 15, False),
              (facing(x0, 0, -1, 0), z1, 25, False), (facing(x1, 0, 1, 0), z1, 25, False))
    for F, half, n, grand in fronts:
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            if grand and abs(s) < 4.4:
                continue
            bowed(k, dark, trim, F, s, 1.4, 5.4, bay * 0.27, 0.2)
            for y, h in ((7.6, 3.2), (12.4, 3.4)):
                for q in (-0.24, 0.24):
                    light(k, trim, F, s + q * bay, y, y + h, bay * 0.16, 0.1, dark, trim, 0.14)
            for q in (-0.28, 0, 0.28):
                bowed(k, dark, trim, F, s + q * bay, 17.4, 19.8, bay * 0.09, 0.12, False)
            if i % 3 == 2:
                k.box(brick, (0.9, H, 0.45), (s + bay / 2, 0, 0.1), F)
        for y in (6.2, 11.4, 16.6):
            k.cornice(trim, F, -half, half, [(0, y - 0.2), (0.22, y - 0.1), (0.22, y + 0.2), (0, y + 0.3)], False)
        # The parapet with its battlements, small watch-turrets at the corners.
        m = round(half * 2 / 2.6)
        k.box(brick, (2 * half, 1.4, 0.6), (0, H, -0.2), F)
        for i in range(m):
            s = -half + (i + 0.5) * 2 * half / m
            k.box(brick, (1.3, 1.3, 0.6), (s, H + 1.4, -0.2), F)
            k.box(trim, (1.45, 0.25, 0.8), (s, H + 2.7, -0.2), F)
            k.box(trim, (0.5, 1.1, 0.5), (s, H - 1.2, 0.2), F)
        for i in range(n // 2):
            s = -half + (i * 2 + 1) * bay
            dormer(k, brick, slate, dark, F, s, H + 2.6, -2.6, 0.7, 1.6, 2.6)
    for x, z in ((x0 + 0.6, z0 + 0.6), (x1 - 0.6, z0 + 0.6), (x0 + 0.6, z1 - 0.6), (x1 - 0.6, z1 - 0.6)):
        k.turned(brick, [(0.6, H - 5), (1.9, H - 2.4), (1.9, H + 5), (2.3, H + 5.4), (2.3, H + 6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            k.poly(dark, *[around(TAU * i / 8, 1.9 * math.cos(math.pi / 8) + 0.04, 0, x, z)(q, y) for q, y in ((-0.3, H + 1), (0.3, H + 1), (0.3, H + 3.6), (0, H + 4.2), (-0.3, H + 3.6))])
        k.turned(copper, [(2.3, H + 6), (0.08, H + 13)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.ball(gold, 0.3, (x, H + 13.2, z), segs=8, rings=5)
    # The door, Bishop Absalon in gold over it, his canopy, six watchmen in bronze on the roof.
    F = fronts[0][0]
    k.box(brick, (9.6, H + 3, 1.2), (0, 0, 0.2), F)
    G = off(F, 0.82)
    k.arch(trim, off(G, 0.25), -3.0, 3.0, 0, 6.8, 0, 1.7, 3.8, 0, 0.24, 10, (0.5, 0.25), mat("ch_door", 0x4A2F20, 0.7))
    for s in (-3.2, 3.2):
        for y, h in ((8.2, 3.2), (13.0, 3.4)):
            light(k, trim, G, s, y, y + h, 0.7, 0.1, dark, trim, 0.14)
    k.box(trim, (2.6, 0.5, 1.3), (0, 8.6, 0.4), G)
    k.poly(mat("ch_niche", 0x5E3527, 0.9), G(-1.5, 9, 0.05), G(1.5, 9, 0.05), G(1.5, 14.6, 0.05), G(0, 16, 0.05), G(-1.5, 14.6, 0.05))
    statue(k, gold, G(0, 9.1, 0.7), 4.6, triangles=260)
    k.box(gold, (2.4, 1.3, 1.4), (0, 14.4, 0.5), G, 0.1)
    for i in range(6):
        statue(k, mat("ch_bronze", 0x4C5E54, 0.6, 0.3), F(-20 + i * 8.0, H + 3.0, -0.2), 2.6, triangles=80)
    # Stepped gable in the middle of the roof.
    for i in range(4):
        w = 5.2 - i * 1.2
        k.box(brick, (2 * w, 2.4, 1.2), (0, H + 3 + i * 2.3, 0.0), F)
        k.box(trim, (2 * w + 0.3, 0.3, 1.4), (0, H + 5.3 + i * 2.3, 0.0), F)
    for q in (-2.2, 0, 2.2):
        bowed(k, dark, trim, off(F, 0.62), q, H + 4, H + 7.4, 0.6, 0.14, False)
    # The tower: plain brick to the bells, the clock, a green point with four small ones, a gold vane.
    x, z, w = 33.0, -14.0, 4.7
    k.box(brick, (2 * w, 66, 2 * w), (x, 0, z))
    for ax, az in SIDES:
        F = facing(x + ax * w, z + az * w, ax, az)
        for s in (-w + 0.8, w - 0.8):
            k.box(brick, (1.6, 66, 0.6), (s, 0, 0.1), F)
        for y in range(26, 50, 6):
            for q in (-1.3, 1.3):
                light(k, trim, F, q, y, y + 2.4, 0.42, 0.1, dark, trim, 0.12)
        k.grid(trim, [disc(F, r, d, 0, 53.4, 28) for r, d in ((2.9, 0.1), (2.9, 0.5), (2.5, 0.5), (2.5, 0.3))], True, 30)
        k.poly(mat("ch_face", 0xD9CFB8, 0.6), *disc(F, 2.55, 0.32, 0, 53.4, 28))
        for t in range(12):
            a = TAU * t / 12
            k.box(dark, (0.18, 0.55, 0.06), (math.cos(a) * 2.1, 53.1 + math.sin(a) * 2.1, 0.36), F)
        k.pipe(dark, [F(0, 53.4, 0.45), F(1.3, 54.4, 0.45)], 0.1, 4)
        k.pipe(dark, [F(0, 53.4, 0.45), F(-0.4, 51.4, 0.45)], 0.08, 4)
        for q in (-2.4, 0, 2.4):
            bowed(k, dark, trim, F, q, 58, 63.6, 0.72, 0.24)
        k.cornice(trim, F, -w - 0.5, w + 0.5, [(0, 64.6), (0.7, 65.4), (0.7, 66), (0, 66.2)])
        k.cornice(trim, F, -w - 0.3, w + 0.3, [(0, 49.4), (0.3, 49.6), (0.3, 50), (0, 50.2)], False)
        for i in range(5):
            k.box(brick, (1.1, 1.3, 0.6), (-w + 0.9 + i * (2 * w - 1.8) / 4, 66, 0.2), F)
    k.turned(brick, [(4.0, 66), (4.0, 76)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        bowed(k, dark, trim, around(TAU * i / 8, 4.0 * math.cos(math.pi / 8), 0, x, z), 0, 68, 73.6, 0.85, 0.22, False)
    k.turned(copper, [(4.5, 76), (4.6, 76.8), (3.0, 82), (1.4, 92), (0.12, 102)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(brick, [(0.9, 66), (0.9, 70)], 8, (x + a * (w - 0.4), 0, z + c * (w - 0.4)), angle=20)
            k.turned(copper, [(1.1, 70), (0.06, 76)], 8, (x + a * (w - 0.4), 0, z + c * (w - 0.4)), angle=20)
    k.ball(gold, 0.55, (x, 102.4, z), segs=10, rings=7)
    k.pipe(gold, [(x, 102, z), (x, 105.6, z)], 0.1, 4)
    k.box(gold, (1.8, 0.9, 0.08), (x + 0.9, 104.2, z))
    return k.node("copenhagen-city-hall", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Stockholm: the City Hall
def stockholm_city_hall():
    # +z faces the water, its arches open to the garden; the great brick tower at the south-east corner, +x +z.
    k = Kit()
    brick, trim, dark = mat("st_brick", 0x7E3F30, 0.93), mat("st_trim", 0xA08D78, 0.9), mat("st_dark", 0x24282C, 0.35, 0.2)
    copper, gold = mat("st_copper", 0x6B9F8B, 0.52, 0.25), mat("st_gold", 0xE6BC4E, 0.28, 0.6)
    H = 24.0
    # The south range over its open arcade, the west block, the north and east ranges, the blue hall between.
    block(k, brick, -31, 51.6, 17.5, 34, H, 9.0)
    top(k, dark, -31, 51.6, 17.5, 34, 0.1)
    for a, c, d, e, way in ((-31, 51.6, 17.5, 34, "x"), (-67.6, -31, -34, 33.4, "z"), (-31, 60.5, -38, -23, "x"), (43, 60.5, -23, 17.5, "z"), (-31, -1, -23, 17.5, "z")):
        if (a, d) != (-31, 17.5):
            block(k, brick, a, c, d, e, H if a != -67.6 else 21)
        y = H if a != -67.6 else 21
        slated(k, copper, a - 0.3, c + 0.3, d - 0.3, e + 0.3, y + 0.2, y + (6.5 if c - a > 20 and e - d > 20 else 5.0), 3, way)
    block(k, brick, 0, 43, -23, 17.5, 19)
    slated(k, copper, -0.3, 43.3, -23.3, 17.8, 19.2, 23, 6, "x")
    S = facing(10.3, 34, 0, 1)
    sg = 1 if S(1, 0)[0] > S(0, 0)[0] else -1
    n = 11
    bay = 82.6 / n
    for F, deep in ((S, 1.6), (facing(10.3, 17.5, 0, -1), 1.6)):
        for i in range(n):
            s = -41.3 + (i + 0.5) * bay
            k.arch(brick, F, s - bay / 2, s + bay / 2, 0, 9.0, s, bay * 0.36, 5.2, 0, deep, 10, (0.35, 0.12), None, True)
            k.box(trim, (bay * 0.3, 0.5, 2.0), (s + bay / 2, 4.7, -0.7), F)
    def rows(F, half, m, base, tops):
        """Tall narrow windows close together, a great blank wall over them, small ones under the eaves."""
        b2 = 2 * half / m
        for i in range(m):
            s = -half + (i + 0.5) * b2
            for y, h, w in base:
                light(k, trim, F, s, y, y + h, w, 0.08, dark, trim, 0.12)
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, tops - 0.9), (0.4, tops - 0.5), (0.4, tops), (0, tops + 0.2)], False)
        for i in range(round(half * 2 / 1.5)):
            k.box(brick, (0.7, 0.7, 0.4), (-half + 0.75 + i * 1.5, tops - 1.7, 0.1), F)
    rows(S, 41.3, 22, ((11.4, 7.6, 0.95), (20.4, 1.6, 0.6)), H)
    rows(facing(-49.3, 33.4, 0, 1), 18.3, 11, ((2, 3, 0.7), (7, 4.6, 0.7), (13.4, 4.0, 0.7)), 21)
    rows(facing(-49.3, -34, 0, -1), 18.3, 11, ((2, 3, 0.7), (7, 4.6, 0.7), (13.4, 4.0, 0.7)), 21)
    rows(facing(-67.6, 0, -1, 0), 33.5, 20, ((2, 3, 0.7), (7, 4.6, 0.7), (13.4, 4.0, 0.7)), 21)
    rows(facing(14.8, -38, 0, -1), 45.6, 26, ((2, 3.4, 0.75), (8, 5.4, 0.75), (16.4, 4.0, 0.75)), H)
    rows(facing(60.5, -7.7, 1, 0), 30, 17, ((2, 3.4, 0.75), (8, 5.4, 0.75), (16.4, 4.0, 0.75)), H)
    # Small towers with onion tops of copper: two on the west block, the northern pair, a gold moon and sun.
    for x, z, r, y0, y1 in ((-28.8, 35.4, 2.7, 0, 30), (-28.6, -35.6, 3.2, 0, 36), (62.4, -33.4, 3.2, 0, 34), (-2.2, 13.6, 2.8, 20, 33), (-2.6, -17.2, 2.8, 20, 33)):
        k.turned(brick, [(r, y0), (r, y1), (r + 0.4, y1 + 0.4), (r + 0.4, y1 + 1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            bowed(k, dark, trim, around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z), 0, y1 - 5, y1 - 1.4, r * 0.24, 0.16, False)
        k.turned(copper, [(r + 0.4, y1 + 1), (r + 0.3, y1 + 2.4), (r * 0.62, y1 + 4.4), (r * 0.42, y1 + 5.4), (r * 0.42, y1 + 7.4), (r * 0.6, y1 + 8), (r * 0.5, y1 + 9), (r * 0.12, y1 + 10.4), (0.06, y1 + 13)], 12, (x, 0, z), angle=30)
        k.ball(gold, 0.4, (x, y1 + 13.2, z), segs=8, rings=6)
    # The tower, leaning in a little as it goes up, its corners stone-dressed; the open belfry; three gold crowns.
    x, z = 59.7, 30.7
    w0, w1 = 8.0, 6.7
    top_y = 72.0
    k.box(brick, (2 * w0, top_y, 2 * w0), (x, 0, z), taper=w1 / w0)
    for ax, az in SIDES:
        for y, h, half in ((4, 4.4, 1.0), (14, 3, 0.6), (22, 3, 0.6), (30, 3, 0.6), (38, 3, 0.6), (46, 3, 0.6), (54, 3, 0.6)):
            w = mix(w0, w1, (y + h / 2) / top_y)
            F = facing(x + ax * w, z + az * w, ax, az)
            for s in ((-2.6, 2.6) if h < 4 else (0,)):
                light(k, trim, F, s, y, y + h, half, 0.18, dark, trim, 0.16)
        F = facing(x + ax * w1, z + az * w1, ax, az)
        k.cornice(trim, F, -w1 - 0.5, w1 + 0.5, [(-0.1, top_y - 1), (0.5, top_y - 0.4), (0.5, top_y + 0.2), (0, top_y + 0.4)])
        # The belfry: three tall arches a side, one sees through them.
        G = facing(x + ax * 5.4, z + az * 5.4, ax, az)
        for i in range(3):
            k.arch(brick, G, -5.4 + i * 3.6, -1.8 + i * 3.6, top_y, top_y + 12, -3.6 + i * 3.6, 1.05, top_y + 8.4, top_y + 1.2, 1.0, 8, (0.2, 0.1), None, True)
        k.cornice(copper, G, -5.8, 5.8, [(0, top_y + 11.6), (0.6, top_y + 12), (0.6, top_y + 12.6), (0, top_y + 12.8)])
        for s in (-w1 + 0.7, w1 - 0.7):
            k.box(brick, (1.3, 2.0, 1.3), (s, top_y, -0.7), F)
            k.turned(copper, [(0.8, top_y + 2), (0.05, top_y + 4.6)], 6, F(s, 0, -0.7), angle=20)
    k.poly(copper, (x - 5.6, top_y + 12.6, z - 5.6), (x + 5.6, top_y + 12.6, z - 5.6), (x + 5.6, top_y + 12.6, z + 5.6), (x - 5.6, top_y + 12.6, z + 5.6))
    k.turned(copper, [(5.4, top_y + 12.6), (3.4, top_y + 15.4), (3.0, top_y + 16)], 8, (x, 0, z), turn=math.pi / 8, angle=24)
    for i in range(8):
        k.column(copper, around(TAU * (i + 0.5) / 8, 2.7, 0, x, z), 0, 0, top_y + 16, top_y + 22, 0.32, 6)
    k.turned(copper, [(3.2, top_y + 22), (3.3, top_y + 22.8), (2.2, top_y + 24.4), (1.0, top_y + 26), (0.5, top_y + 27.4), (0.12, top_y + 30)], 12, (x, 0, z), angle=30)
    Y = top_y + 29.4
    k.pipe(gold, [(x, Y - 1, z), (x, Y + 4.6, z)], 0.16, 5)
    for i in range(3):
        a = TAU * i / 3 + 0.5
        cx, cz = x + math.cos(a) * 1.6, z + math.sin(a) * 1.6
        k.pipe(gold, [(x, Y + 0.6, z), (cx, Y + 1.4, cz)], 0.12, 4)
        k.turned(gold, [(0.55, Y + 1.4), (0.95, Y + 2.6), (0.9, Y + 2.7)], 10, (cx, 0, cz), angle=30)
        for j in range(5):
            k.ball(gold, 0.22, (cx + math.cos(TAU * j / 5) * 0.92, Y + 3.0, cz + math.sin(TAU * j / 5) * 0.92), segs=6, rings=4)
    return k.node("stockholm-city-hall", 7.0, 0.5, 14, broad=True)


# ------------------------------------------------------------------------ Edinburgh: the Scott Monument
def scott_monument():
    k = Kit()
    stone, trim, dark = mat("sm_stone", 0x5A5146, 0.95), mat("sm_trim", 0x6E6455, 0.94), mat("sm_dark", 0x1E1E1F, 0.6)
    marble = mat("sm_marble", 0xDDD9CF, 0.55)
    for i in range(6):
        w = 9.6 - i * 0.45
        k.box(trim, (2 * w, 0.28, 2 * w), (0, i * 0.28, 0))
    B = 1.68
    # The writer in white marble, his dog beside him, under the great arches.
    k.box(trim, (3.4, 1.6, 3.4), (0, B, 0))
    k.box(marble, (2.0, 1.2, 1.9), (-0.2, B + 1.6, 0))
    person(k, marble, (0.1, B + 1.8, 0), 3.6, 8)
    k.ball(marble, 0.6, (0.9, B + 2.1, 0.9), (1.5, 0.8, 0.7), 10, 7)
    # Four piers, four pointed arches, and leaning out from each corner a pier of its own on a flying arch.
    w = 4.4
    for ax, az in SIDES:
        F = facing(ax * w, az * w, ax, az)
        k.arch(stone, F, -w, w, B, 17.6, 0, 2.7, 8.6, B, 1.5, 10, (0.4, 0.3), None, True, rise=1.75)
        pointed(k, trim, F, 0, 12.4, 3.4, 9.4, 0.5, 0.24)
        for s in (-1.6, 0, 1.6):
            tall_window(k, trim, dark, F, s, 17.8, 21.6, 0.5, 0, 0.08, True, 0.12)
        k.cornice(trim, F, -w - 0.3, w + 0.3, [(0, 17), (0.5, 17.4), (0.5, 18), (0, 18.2)])
        fence(k, trim, F, -w - 0.3, w + 0.3, 22, 1.2, 0.4, 0.7)
    k.box(stone, (2 * w, 4.6, 2 * w), (0, 17.6, 0))
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(stone, [(1.25, B), (1.25, 24)], 8, (a * w, 0, c * w), turn=math.pi / 8, angle=20)
            spire(k, trim, trim, a * w, c * w, 1.1, 24, 31, 8, False)
            x, z = a * 6.9, c * 6.9
            k.box(stone, (2.6, 11, 2.6), (x, B, z), taper=0.86)
            for ax, az in SIDES:
                F = facing(x + ax * 1.2, z + az * 1.2, ax, az)
                tall_window(k, trim, dark, F, 0, B + 1.4, B + 8.6, 0.6, 1, 0.12, True, 0.12)
                pointed(k, trim, F, 0, B + 9, 1.2, 3.6, 0.1, 0.16)
                statue(k, trim, F(0, B + 11.4, 0.0), 1.5, triangles=60)
            k.box(stone, (1.9, 5, 1.9), (x, B + 11, z))
            for q in (-1, 1):
                for r in (-1, 1):
                    spike(k, trim, facing(x, z, 1, 0), q * 1.0, B + 13, r * 1.0, 0.5, 5.4)
            spire(k, trim, trim, x, z, 1.1, B + 16, B + 24, 8, True, 5)
            for y in (0, 3.0):
                k.pipe(stone, [(x, 11 + y, z), (a * 5.7, 13.6 + y, c * 5.7), (a * 4.8, 17 + y, c * 4.8)], 0.42, 5)
    # The upper stages, each set back, each with its gallery and its points.
    for y0, y1, r in ((22, 33, 3.5), (33, 43, 2.5), (43, 49, 1.7)):
        k.turned(stone, [(r * 0.84, y0), (r * 0.84, y1)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, r * 0.84 * math.cos(math.pi / 8))
            tall_window(k, trim, dark, F, 0, y0 + 1.6, y1 - 1.8, r * 0.2, 0, 0.06, True, 0.12)
            pointed(k, trim, F, 0, y1 - 2.4, r * 0.34, r * 1.2, 0.3, 0.13)
            J = around(TAU * (i + 0.5) / 8, r)
            k.box(stone, (r * 0.24, y1 - y0, r * 0.3), (0, y0, 0), J)
            spike(k, trim, J, 0, y1 - 0.4, 0, r * 0.22, r * 1.7)
            if r > 2:
                statue(k, trim, J(0, y0 + 3, r * 0.26), 1.4, triangles=50)
        k.turned(trim, [(r * 0.84, y1 - 0.4), (r + 0.3, y1), (r + 0.3, y1 + 0.3), (r * 0.6, y1 + 0.3)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
        for i in range(8):
            fence(k, trim, around(TAU * i / 8, (r + 0.2) * math.cos(math.pi / 8)), -r * 0.42, r * 0.42, y1 + 0.2, 1.0, 0, 0.5)
    spire(k, trim, trim, 0, 0, 1.4, 49, 59.4, 8, True, 9)
    k.turned(trim, [(0.05, 58.8), (0.5, 59.6), (0.15, 60.2), (0.35, 60.6), (0.03, 61.4)], 8, angle=30)
    return k.node("scott-monument", 4.0, 0.4, 18)


BUILD = {"cologne-cathedral": cologne_cathedral, "frauenkirche": frauenkirche, "munich-rathaus": munich_rathaus,
         "elbphilharmonie": elbphilharmonie, "hamburg-rathaus": hamburg_rathaus,
         "brussels-town-hall": brussels_town_hall, "brussels-cathedral": brussels_cathedral,
         "marmorkirken": marmorkirken, "copenhagen-city-hall": copenhagen_city_hall, "stockholm-city-hall": stockholm_city_hall, "scott-monument": scott_monument}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

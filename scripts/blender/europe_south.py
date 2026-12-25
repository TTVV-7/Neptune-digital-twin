"""More of Europe's best-known buildings for City Drive: Budapest, Istanbul, Athens, Florence, Venice, Madrid, Lisbon, Berlin's two
domes, and Gaudi's two houses. See europe.py.

    ~/bl/bin/python scripts/blender/europe_south.py OUT_DIR [id ...]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402,F401
from europe import at_height  # noqa: E402
from europe_more import lancet, spire  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, perp, slated, spike, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, rose, statue, temple_front  # noqa: E402
from rome import cupola, flat, giant, horse, letters, person, window  # noqa: E402
from vancouver import wall  # noqa: E402


def lead_dome(k, lead, stone, dark, gold, x, z, r, y0, y1, drum=0.0, windows=0, half=None, segs=28, tip=True, seams=0):
    """A mosque's dome on a low drum with a ring of windows; half: only the half that looks that way."""
    a0, a1 = (0, TAU) if half is None else (half - math.pi / 2, half + math.pi / 2)
    n = segs if half is None else segs // 2
    if drum:
        k.turned(stone, [(r * 1.02, y0), (r * 1.02, y0 + drum), (r * 1.05, y0 + drum + 0.1), (r * 1.05, y0 + drum + 0.4), (r, y0 + drum + 0.5)], n, (x, 0, z), a0=a0, a1=a1, angle=30)
        for i in range(windows):
            F = around(mix(a0, a1, (i + 0.5) / windows), r * 1.02, 0, x, z)
            w = (a1 - a0) * r / windows
            light(k, dark, F, 0, y0 + drum * 0.16, y0 + drum * 0.74, w * 0.2, 0.1, dark)
            k.poly(dark, *[F(w * 0.2 * math.cos(math.pi * j / 5), y0 + drum * 0.74 + w * 0.2 * math.sin(math.pi * j / 5), 0.03) for j in range(6)])
            k.box(stone, (w * 0.22, drum + 0.5, w * 0.24), (w / 2, y0, 0.05), F)
    h = y1 - y0 - drum
    curve = [(r * math.cos(t) + 0.001, y0 + drum + h * math.sin(t)) for t in [math.pi / 2 * i / 7 for i in range(8)]]
    k.turned(lead, curve, n, (x, 0, z), a0=a0, a1=a1)
    for i in range(seams):
        a = mix(a0, a1, (i + 0.5) / seams)
        k.pipe(lead, [(x + math.cos(a) * q * 1.001, y + 0.02, z + math.sin(a) * q * 1.001) for q, y in curve[:-1]], r * 0.007 + 0.03, 3, caps=False)
    if tip and half is None:
        t = max(0.9, r * 0.16)
        k.pipe(gold, [(x, y1 - 0.1, z), (x, y1 + t * 2.0, z)], t * 0.06, 4)
        for y, q in ((0.35, 0.2), (0.85, 0.15), (1.2, 0.1)):
            k.ball(gold, t * q, (x, y1 + t * y, z), segs=7, rings=5)


def minaret(k, stone, trim, lead, gold, x, z, base, h, r, balconies, n=14, tip=0.2):
    """A minaret: its square foot, a slender shaft, its balconies on their brackets, a pointed lead cap."""
    k.box(stone, (r * 3.2, base, r * 3.2), (x, 0, z))
    k.turned(stone, [(r * 1.6, base - 0.1), (r, base + r * 2.2)], n, (x, 0, z), angle=20)
    cap = h * (1 - tip)
    levels = [mix(base, cap, b) for b in balconies]
    y, q = base + r * 2, r
    for b in levels + [cap]:
        # (Rings near its ends: shading is worked out per corner, and both ends lie in a balcony's shade.)
        k.turned(stone, [(q, y), (q * 0.997, y + min(r * 1.4, (b - y) * 0.36)), (q * 0.975, b - min(r * 2.6, (b - y) * 0.42)), (q * 0.97, b)], n, (x, 0, z), angle=20)
        if b < cap:
            k.turned(trim, [(q * 0.97, b - r * 1.5), (q * 1.25, b - r * 0.9), (q * 1.55, b - r * 0.3), (q * 1.85, b), (q * 1.85, b + r * 0.9), (q * 1.75, b + r * 0.9), (q * 1.75, b + 0.1), (q * 0.9, b + 0.1)], n, (x, 0, z), angle=20)
        y, q = b, q * 0.88
    k.turned(trim, [(q, cap - 0.3), (q * 1.3, cap), (q * 1.3, cap + 0.3)], n, (x, 0, z), angle=20)
    k.turned(lead, [(q * 1.3, cap + 0.3), (q * 0.66, mix(cap, h, 0.5)), (0.05, h)], n, (x, 0, z), angle=30)
    k.pipe(gold, [(x, h - 0.2, z), (x, h + r * 2.0, z)], 0.07, 4)
    k.ball(gold, r * 0.24, (x, h + r * 0.5, z), segs=6, rings=4)
    k.ball(gold, r * 0.17, (x, h + r * 1.1, z), segs=6, rings=4)


def inlaid(k, frame, inner, F, s0, s1, y0, y1, nu, nv, w=0.22, d=0.03, core=None):
    """Marble in panels: a frame of one colour round each square of another."""
    for i in range(nu):
        for j in range(nv):
            a, b, c, e = mix(s0, s1, i / nu), mix(s0, s1, (i + 1) / nu), mix(y0, y1, j / nv), mix(y0, y1, (j + 1) / nv)
            m = min(b - a, e - c) * w * 0.5
            k.poly(frame, F(a + m, c + m, d), F(b - m, c + m, d), F(b - m, e - m, d), F(a + m, e - m, d))
            k.poly(inner, F(a + 2 * m, c + 2 * m, d * 2), F(b - 2 * m, c + 2 * m, d * 2), F(b - 2 * m, e - 2 * m, d * 2), F(a + 2 * m, e - 2 * m, d * 2))
            if core:
                k.poly(core, F((a + b) / 2, c + 4 * m, d * 3), F(b - 4 * m, (c + e) / 2, d * 3), F((a + b) / 2, e - 4 * m, d * 3), F(a + 4 * m, (c + e) / 2, d * 3))


def lion(k, m, x, y, z, q=1.0, way=1):
    """A bronze lion lying on its plinth, its head up, its paws before it; it looks along z."""
    at = lambda a, b, c: (x + a * q, y + b * q, z + way * c * q)  # noqa: E731
    k.pipe(m, [at(0, 0.62, -2.0), at(0, 0.78, -1.5), at(0, 0.74, -0.4), at(0, 0.95, 0.6), at(0, 1.3, 1.1)], [q * r for r in (0.42, 0.62, 0.56, 0.68, 0.6)], 9)
    k.ball(m, 0.78 * q, at(0, 1.55, 1.05), segs=9, rings=7)
    k.ball(m, 0.46 * q, at(0, 1.72, 1.6), segs=8, rings=6)
    k.box(m, (0.44 * q, 0.34 * q, 0.5 * q), at(0, 1.4, 1.95))
    for e in (-1, 1):
        k.pipe(m, [at(e * 0.42, 0.62, 0.9), at(e * 0.46, 0.24, 1.2), at(e * 0.44, 0.2, 2.4)], [q * 0.3, q * 0.24, q * 0.22], 6)
        k.pipe(m, [at(e * 0.45, 0.7, -1.5), at(e * 0.72, 0.62, -0.9), at(e * 0.7, 0.2, -1.0), at(e * 0.7, 0.18, -0.2)], [q * 0.42, q * 0.4, q * 0.26, q * 0.2], 6)
        k.ball(m, 0.15 * q, at(e * 0.36, 2.15, 1.3), segs=5, rings=4)
    k.pipe(m, [at(0, 0.5, -2.2), at(0.5, 0.2, -2.5), at(0.95, 0.14, -1.9), at(1.0, 0.14, -1.1)], q * 0.1, 5)


# ------------------------------------------------------------------------ Budapest: the Parliament
def budapest_parliament():
    # Its long front to the Danube looks along -z; its steps and lions are on +z, on Kossuth square.
    k = Kit()
    stone, trim, pane = mat("bp_stone", 0xD9CFB8, 0.92), mat("bp_trim", 0xE9E1CD, 0.88), mat("bp_pane", 0x36424B, 0.25, 0.3)
    tile, dark, gold = mat("bp_tile", 0x7A3B30, 0.75), mat("bp_dark", 0x262322, 0.9), mat("bp_gold", 0xD8B24A, 0.35, 0.5)
    m = (stone, trim, pane)
    rows = [(6.4, 11.8), (14.0, 19.6)]

    def front(F, half, n, y1=22, pins=3.4, ribs=1, s0=0.0, storeys=rows, foot=True):
        perp(k, m, F, half, 0, y1, n, storeys, 0.34, ribs, 0.45, 0.6, pins, 1.2, s0=s0)
        if foot:
            for i in range(n):
                s = s0 - half + (i + 0.5) * 2 * half / n
                light(k, pane, F, s, 1.4, 4.4, half / n * 0.42, 0.14, pane, trim, 0.18)

    def arcade(F, half, n, y1=22, up=((14.0, 19.6),), y0=3.2, spring=8.4, crown=12.6, pins=3.4):
        """The river's side: an open gallery of round arches, its windows deep behind, the Gothic rows above it."""
        bay = 2 * half / n
        k.poly(stone, F(-half, 0), F(half, 0), F(half, y0), F(-half, y0))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            k.arch(stone, F, s - bay / 2, s + bay / 2, y0, crown, s, bay * 0.37, spring, None, 1.5, 8, (0.32, 0.2), pane)
            k.box(trim, (0.16, spring + bay * 0.36 - y0, 0.16), (s, y0, -1.35), F)
            k.box(trim, (bay * 0.74, 0.2, 0.18), (s, spring - 0.1, -1.35), F)
            for e in (-1, 1):
                k.box(trim, (bay * 0.13, 0.5, 0.4), (s + e * bay * 0.435, spring - 0.4, 0.1), F)
        rail(k, trim, F, -half, half, y0, 1.1, 0.1, bay)
        ledge(k, trim, F, -half, half, y0 - 0.1, 0.4, 0, 0.4)
        ledge(k, trim, F, -half, half, crown - 0.1, 0.4, 0, 0.35)
        perp(k, m, F, half, crown, y1, n, list(up), 0.34, 1, 0.45, 0.6, pins, 1.2)

    def small(x, z, w, y0, y1, tall, lights=True):
        """One of its many square turrets."""
        k.box(stone, (2 * w, y1 - y0, 2 * w), (x, y0, z))
        for ax, az in SIDES:
            G = facing(x + ax * w, z + az * w, ax, az)
            if lights:
                for s in (-w * 0.42, w * 0.42):
                    light(k, pane, G, s, y1 - (y1 - y0) * 0.72, y1 - 1.6, w * 0.24, 0.14, pane, trim, 0.2)
            k.cornice(trim, G, -w, w, [(0, y1 - 0.6), (0.4, y1 - 0.2), (0.4, y1 + 0.3), (0, y1 + 0.4)])
            gable(k, trim, G, 0, y1, w * 0.62, w * 1.2, 0.3)
        for a in (-1, 1):
            for b in (-1, 1):
                F = facing(x + a * w, z + b * w, a, 0)
                spike(k, trim, F, 0, y1 - 1.2, 0, w * 0.26, w * 1.7 + 1.5)
        k.box(tile, (1.7 * w, tall, 1.7 * w), (x, y1 + 0.2, z), None, 0.08)
        k.pipe(gold, [(x, y1 + tall, z), (x, y1 + tall + w * 0.8, z)], 0.08, 4)

    # The long bar on the river, its two ends, the arms toward the square.
    F = facing(0, -48, 0, -1)
    for e in (-1, 1):
        arcade(facing(e * 88.6, -48, 0, -1), 14.4, 6)
        arcade(facing(e * 38, -48, 0, -1), 9.6, 4)
        arcade(facing(e * 61, -49.2, 0, -1), 13.2, 5, 24)
        front(facing(e * 118, -55, 0, -1), 15, 6)
        front(facing(e * 133, -42, e, 0), 13, 5)
        front(facing(e * 127, -2, e, 0), 12, 5)
        front(facing(e * 115, 10.5, 0, 1), 12, 5)
        front(facing(e * 79, 1, 0, 1), 24, 9)
        front(facing(e * 47, 8, 0, 1), 8, 3)
        # (Each body stands well behind its fronts: their windows are sunk half a metre, the river's gallery one and a half.)
        front(facing(e * 131, -21.5, e, 0), 7.5, 3, 24)
        k.box(stone, (28.6, 21.6, 25.4), (e * 117.5, 0, -41.1))
        k.box(stone, (22.6, 21.6, 27.3), (e * 114.5, 0, -4.4))
        k.box(stone, (50, 21.6, 46), (e * 79, 0, -23.2))
        k.box(stone, (40, 21.6, 53), (e * 35, 0, -19.7))
        k.box(stone, (5, 23.6, 17), (e * 127.5, 0, -21.5))
        # Its roofs.
        for x0, x1, z0, z1, y0, y1, hip, way in ((104, 132, -54.4, -31, 22.4, 34, 8, "x"), (104, 126, -14, 10, 22.4, 34, 8, "x"), (112, 131.4, -30, -13, 24.2, 33, 0, "x"), (76, 104, -47.6, -30, 22.4, 32, 0, "x"), (76, 104, -14, 0.6, 22.4, 30, 0, "x"), (17, 47, -47.6, -30, 22.4, 32, 0, "x"), (12, 47, -28, -15, 24, 37, 0, "x"), (30, 56, -7, 7.6, 22.4, 31, 0, "x"), (76, 104, -30, -14, 21.8, 28, 0, "x")):
            a, b = (x0, x1) if e > 0 else (-x1, -x0)
            slated(k, tile, a, b, z0, z1, y0, y1, hip, way)
        for x, z in ((123.6, -51.6), (105.8, -51.6), (105.6, 7.6), (124, 7.6)):
            small(e * x, z, 2.5, 20, 30, 14)
        for x, z in ((73.4, -44.5), (50.4, -44.5)):
            small(e * x, z - 1.5, 3.4, 22, 28, 8)
        # A chamber: tall, its steep roof with a tower at each corner.
        x = e * 60.5
        for ax, az in SIDES:
            G = facing(x + ax * 13.6, -21.5 + az * 13.6, ax, az)
            perp(k, m, G, 13.6, 21, 34, 6, [(24, 32)], 0.34, 1, 0.45, 0.6, 3.0, 1.2)
        k.box(stone, (25.2, 12.6, 25.2), (x, 21.2, -21.5))
        k.box(tile, (26.4, 14, 26.4), (x, 34, -21.5), None, 0.3)
        k.box(tile, (8.4, 1.0, 8.4), (x, 48, -21.5))
        for ax, az in SIDES:
            rail(k, gold, facing(x + ax * 3.9, -21.5 + az * 3.9, ax, az), -3.9, 3.9, 49, 1.2, 0, 0.7)
            G = facing(x + ax * 11, -21.5 + az * 11, ax, az)
            k.box(stone, (3.0, 5, 2.4), (0, 35, 0), G)
            light(k, pane, G, 0, 36, 39, 0.8, 1.3, pane)
            k.poly(pane, G(-0.8, 36, 1.24), G(0.8, 36, 1.24), G(0.8, 39, 1.24), G(-0.8, 39, 1.24))
            gable(k, trim, G, 0, 40, 1.8, 3, 1.5, 0.3)
        for a in (-1, 1):
            for b in (-1, 1):
                small(x + a * 11.6, -21.5 + b * 11.6, 2.9, 32, 42, 14)
        # The two tall spires on the river, either side of the middle.
        x, z = e * 21.6, -54.6
        k.turned(stone, [(4.6, 0), (4.6, 38.5)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, 4.6 * math.cos(math.pi / 8), 0, x, z)
            for y0, y1 in ((6.4, 11.8), (14, 19.6), (23, 27), (30, 36.6)):
                light(k, pane, G, 0, y0, y1, 0.9, 0.16, pane, trim, 0.24)
            H = around(TAU * (i + 0.5) / 8, 4.6, 0, x, z)
            upright(k, trim, H, 0, 0, 39, 0.6, 0, 0.5)
            spike(k, trim, H, 0, 38.6, 0.2, 0.62, 6)
            gable(k, trim, G, 0, 38.4, 1.4, 3.6, 0.3)
        for y in (21, 28.6, 38):
            k.turned(trim, [(4.6, y - 0.3), (5.1, y), (5.1, y + 0.5), (4.6, y + 0.7)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(stone, [(3.8, 38.4), (3.7, 44.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            light(k, dark, around(TAU * i / 8, 3.74 * math.cos(math.pi / 8), 0, x, z), 0, 39.4, 43.6, 0.7, 0.14, dark, trim, 0.2)
        spire(k, stone, trim, x, z, 3.7, 44.4, 66, 8, True, 9, ball=gold)
        small(e * 33.4, 2.4, 2.9, 20, 36, 14)
        # The wings on the square.
        x = e * 35.4
        front(facing(x, 54, 0, 1), 3.8, 2, 24)
        for a in (-1, 1):
            front(facing(x + a * 3.8, 30, a, 0), 23.8, 9, 24, s0=0)
        k.box(stone, (5.6, 23.6, 46.8), (x, 0, 29.3))
        slated(k, tile, x - 3.8, x + 3.8, 6, 54, 24.4, 33, 4, "z")
        front(facing(e * 22.6, 34, 0, 1), 8.6, 3)
        k.box(stone, (18, 21.6, 29), (e * 22.6, 0, 18.2))
        k.poly(tile, (e * 14, 22, 4), (e * 32, 22, 4), (e * 32, 22, 34), (e * 14, 22, 34))
    # (The middle on the river: its great windows are the hall's, seven round arches on the floor above.)
    F = facing(0, -52.4, 0, -1)
    k.poly(stone, F(-17, 0), F(17, 0), F(17, 10.2), F(-17, 10.2))
    for i in range(7):
        s = -17 + (i + 0.5) * 34 / 7
        light(k, pane, F, s, 1.6, 3.8, 0.8, 0.14, pane, trim, 0.18)
        light(k, pane, F, s, 5.4, 8.8, 1.0, 0.14, pane, trim, 0.22)
    arcade(facing(0, -52.4, 0, -1), 17, 7, 25.4, ((20.6, 24.0),), 10.4, 15.2, 19.2, 4)
    k.box(stone, (33.6, 24.6, 12), (0, 0, -44.4))
    slated(k, tile, -17, 17, -52, -34, 25.4, 34, 0, "x")
    # The great door on the square: three arches between two square towers, steps, two lions.
    F = facing(0, 58.8, 0, 1)
    for s in (-4.6, 0, 4.6):
        k.arch(stone, F, s - 2.3, s + 2.3, 0, 12, s, 1.6, 6.4, 2.4, 2.2, 10, (0.4, 0.2), dark)
        light(k, pane, F, s, 14, 22, 1.4, 0.2, pane, trim, 0.3)
        gable(k, trim, F, s, 24.2, 2.2, 5.2, 0.4)
    k.poly(stone, F(-7, 12), F(7, 12), F(7, 25), F(-7, 25))
    k.box(stone, (28, 25, 11.6), (0, 0, 50.4))
    k.box(stone, (15, 13, 2.6), (0, 12, 57.4))
    slated(k, tile, -14, 14, 45, 58.6, 25, 36, 3, "x")
    slated(k, tile, -8.4, 8.4, 4, 46, 27, 37, 0, "z")
    k.box(stone, (16.8, 27, 44), (0, 0, 24))
    for e in (-1, 1):
        x = e * 10.8
        k.box(stone, (6.4, 31, 14), (x, 0, 52))
        for F2, w in ((facing(x, 59, 0, 1), 3.2), (facing(x + e * 3.2, 52, e, 0), 7)):
            for y0, y1 in ((3, 8), (11, 16), (19, 24), (26, 29.6)):
                for s in ((-w * 0.4, w * 0.4) if w < 4 else (-4, 0, 4)):
                    light(k, pane, F2, s, y0, y1, 0.75, 0.16, pane, trim, 0.24)
            k.cornice(trim, F2, -w, w, [(0, 30.6), (0.5, 31), (0.5, 31.5), (0, 31.6)])
        k.box(tile, (6.4, 11, 14), (x, 31.4, 52), None, 0.3)
        for a in (-1, 1):
            spike(k, trim, facing(x + a * 3, 58.8, 0, 1), 0, 30, 0, 0.9, 6)
        k.box(stone, (3, 2.2, 5), (e * 11.5, 0, 66))
        lion(k, dark, e * 11.5, 2.2, 66, 1.0)
    for i in range(12):
        k.box(trim, (17, 0.2, 7 - i * 0.55), (0, i * 0.2, 62.2 - i * 0.27))
    # The dome: sixteen sides, a flying buttress and a pinnacle to each, tall gables, ribs, a lantern and its star.
    z = -21.5
    k.turned(stone, [(17.4, 20), (17.4, 34), (16.6, 35)], 16, (0, 0, z), turn=math.pi / 16, angle=20)
    k.turned(stone, [(12.6, 34), (12.6, 55)], 16, (0, 0, z), turn=math.pi / 16, angle=20)
    curve = [(12.4 * math.cos(t) ** 0.8 + 0.01, 55 + 21.5 * math.sin(t) ** 0.95) for t in [math.pi / 2 * 0.9 * i / 9 for i in range(10)]]
    k.turned(tile, curve, 32, (0, 0, z), turn=math.pi / 16)
    for i in range(16):
        G = around(TAU * i / 16, 12.6 * math.cos(math.pi / 16), 0, 0, z)
        light(k, pane, G, 0, 38, 51.4, 1.35, 0.2, pane, trim, 0.32)
        k.poly(pane, *[G(1.35 * math.cos(math.pi * j / 6), 51.4 + 1.6 * math.sin(math.pi * j / 6), 0.1) for j in range(7)])
        for q in (-0.45, 0.45):
            k.box(trim, (0.16, 13.4, 0.2), (q, 38, 0.1), G)
        gable(k, trim, G, 0, 53.6, 2.1, 6.4, 0.6, 0.2)
        light(k, pane, around(TAU * i / 16, 17.4 * math.cos(math.pi / 16), 0, 0, z), 0, 24, 31, 1.4, 0.16, pane, trim, 0.3)
        H = around(TAU * (i + 0.5) / 16, 12.6, 0, 0, z)
        upright(k, trim, H, 0, 34, 57, 0.9, 0, 0.8)
        spike(k, trim, H, 0, 56.6, 0.5, 0.9, 6.4)
        k.box(stone, (1.1, 16, 1.6), (0, 32, 4.6), H)
        spike(k, trim, H, 0, 47.4, 4.6, 1.2, 7.5)
        k.pipe(trim, [H(0, 44.6, 4.6), H(0, 48.6, 2.2), H(0, 50.4, 0.2)], 0.4, 4)
        a = TAU * (i + 0.5) / 16
        k.pipe(trim, [(math.cos(a) * (q + 0.08), y, z + math.sin(a) * (q + 0.08)) for q, y in curve[::2] + curve[-1:]], 0.3, 4)
    k.turned(trim, [(3.0, 75.6), (3.2, 76.4), (2.6, 76.8), (2.6, 82)], 8, (0, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        light(k, dark, around(TAU * i / 8, 2.6 * math.cos(math.pi / 8), 0, 0, z), 0, 77.4, 81, 0.6, 0.12, dark, trim, 0.16)
        spike(k, trim, around(TAU * (i + 0.5) / 8, 2.7, 0, 0, z), 0, 80.6, 0, 0.4, 5)
    spire(k, tile, trim, 0, z, 2.5, 82, 94, 8, True, 6, ball=gold)
    return k.node("budapest-parliament", 6.0, 0.55, 8)


# ------------------------------------------------------------------------ Istanbul: Hagia Sophia
def hagia_sophia():
    # +x looks south-east, the way its apse does.
    k = Kit()
    rose_, pale, lead = mat("hs_rose", 0xC39A86, 0.95), mat("hs_pale", 0xD9C3AE, 0.93), mat("hs_lead", 0x7E878C, 0.62, 0.2)
    dark, brick, stone, gold = mat("hs_dark", 0x2E2A2A, 0.6), mat("hs_brick", 0xA9654E, 0.95), mat("hs_stone", 0xC9C0AE, 0.92), mat("hs_gold", 0xDDB140, 0.32, 0.5)
    cx, cz = -6.5, 8.7

    def holes(F, half, n, y0, y1, w=0.8, s0=0.0):
        for i in range(n):
            s = s0 - half + (i + 0.5) * 2 * half / n
            light(k, dark, F, s, y0, y1, w, 0.12, dark, pale, 0.2)
            k.poly(dark, *[F(s + w * math.cos(math.pi * j / 6), y1 + w * math.sin(math.pi * j / 6), 0.05) for j in range(7)])

    # The square of the church, its galleries' lead roofs, the long porch on the north-west.
    for x0, x1, z0, z1, y in ((-45, 32, -29, 45, 21), (-56, -45, -29, 45, 17)):
        k.box(rose_, (x1 - x0, y, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
    for e, z in ((-1, -29), (1, 45)):
        F = facing(-6.5, z, 0, e)
        holes(F, 37, 13, 4, 8, 1.0)
        holes(F, 37, 13, 13, 17, 1.0)
        k.cornice(pale, F, -38.5, 38.5, [(0, 20.4), (0.6, 20.8), (0.6, 21.3), (0, 21.5)])
        k.poly(lead, F(-38.5, 21.3, 0.6), F(38.5, 21.3, 0.6), F(38.5, 25.6, -15), F(-38.5, 25.6, -15))
    for x, e, y in ((32, 1, 21), (-56, -1, 17)):
        F = facing(x, 8, e, 0)
        holes(F, 35, 11, 3.6, 8, 1.1)
        holes(F, 35, 11, 11.4, 14.6, 0.9)
        k.cornice(pale, F, -37, 37, [(0, y - 0.6), (0.6, y - 0.2), (0.6, y + 0.3), (0, y + 0.5)])
    k.poly(lead, (-56.6, 17.3, -29.4), (-56.6, 17.3, 45.4), (-45, 21.4, 45.4), (-45, 21.4, -29.4))
    k.poly(lead, (-45, 25.6, -14), (32, 25.6, -14), (32, 25.6, 31), (-45, 25.6, 31))
    for x in (-45, 32):
        k.poly(rose_, (x, 21, -29), (x, 21, 45), (x, 25.6, 31), (x, 25.6, -14))
    # Four huge buttresses, two to a side, taller than the galleries, each with its stair's little dome.
    for x in (-21.8, 8.4):
        for z0, z1, e in ((-28.6, -13.6, -1), (31, 45.2, 1)):
            z = (z0 + z1) / 2
            k.box(rose_, (7.4, 35, z1 - z0), (x, 0, z))
            slated(k, lead, x - 4, x + 4, z0 - 0.4, z1 + 0.4, 35, 37.4, 0, "z")
            F = facing(x, z1 if e > 0 else z0, 0, e)
            k.arch(rose_, facing(x, (z1 if e > 0 else z0) + e * 0.1, 0, e), -3.7, 3.7, 22, 35, 0, 1.8, 29.6, 24, 0.7, 8, (0.3, 0.15), dark)
            k.cornice(pale, F, -3.7, 3.7, [(0, 34.2), (0.4, 34.6), (0.4, 35), (0, 35.1)])
            for s in (0,):
                light(k, dark, F, s, 11.5, 15.5, 1.0, 0.14, dark, pale, 0.2)
    # The square under the dome: a great blind arch full of windows to each side.
    k.box(rose_, (26, 16.8, 42), (cx, 24.2, cz))
    for e in (-1, 1):
        k.box(rose_, (6.8, 16.8, 45), (cx + e * 16.4, 24.2, cz))
    for e in (-1, 1):
        F = facing(cx, cz + e * 22.6, 0, e)
        k.arch(rose_, F, -13, 13, 25, 42.2, 0, 10.8, 29.6, 25.4, 1.6, 20, (1.0, 0.4), pale)
        G = facing(cx, cz + e * 21.1, 0, e)
        holes(G, 9, 7, 26.8, 29.6, 0.7)
        holes(G, 6.6, 5, 32.6, 35, 0.7)
        k.poly(lead, F(-13.4, 42.2, 0.4), F(13.4, 42.2, 0.4), F(13.4, 43, -3), F(-13.4, 43, -3))
    k.poly(lead, (cx - 20.2, 41.2, cz - 23), (cx + 20.2, 41.2, cz - 23), (cx + 20.2, 41.2, cz + 23), (cx - 20.2, 41.2, cz + 23))
    # The half domes, two great and four small, and the dome with its forty windows.
    for e, x in ((1, 13.2), (-1, -26.2)):
        k.turned(rose_, [(17.2, 24), (17.2, 30.6)], 24, (x, 0, cz), a0=(0 if e > 0 else math.pi) - math.pi / 2, a1=(0 if e > 0 else math.pi) + math.pi / 2, angle=30)
        lead_dome(k, lead, rose_, dark, gold, x, cz, 16.8, 26.6, 40.4, 3.6, 11, 0 if e > 0 else math.pi, 40, seams=14)
        for q in (-1, 1):
            a = (0 if e > 0 else math.pi) + q * e * 0.9
            px, pz = x + math.cos(a) * 14, cz + math.sin(a) * 14
            k.turned(rose_, [(7.4, 20), (7.4, 25)], 16, (px, 0, pz), angle=30)
            lead_dome(k, lead, rose_, dark, gold, px, pz, 7.2, 24.4, 31.4, 2.2, 10, None, 20, False, 8)
    k.turned(rose_, [(17.6, 40.8), (17.6, 42)], 40, (cx, 0, cz), angle=30)
    lead_dome(k, lead, pale, dark, gold, cx, cz, 16.6, 41.6, 56.2, 4.6, 40, None, 40, True, 40)
    k.turned(rose_, [(7.2, 0), (7.2, 24.4)], 10, (31, 0, cz), angle=20)
    lead_dome(k, lead, rose_, dark, gold, 31, cz, 7.2, 24.4, 30.4, 0.4, 0, None, 20, False)
    for i in range(3):
        holes(around((i - 1) * 0.63, 7.2 * math.cos(math.pi / 10), 0, 31, cz), 1.4, 1, 11, 18, 1.2)
    # Its neighbours in the yard: sultans' tombs and the library, domes in lead.
    for x, z, r, h in ((27, 90.5, 8.6, 13), (6, 78.5, 9.4, 12), (-11.5, 97.5, 8.4, 13), (-21.5, 84.5, 3.6, 6.5), (-45, 98, 5.4, 8.5), (-21.5, 52, 6, 11), (9.2, -37.6, 5.2, 10), (-20.8, -35, 6, 11), (52, -16, 7, 11), (-3, -33.4, 4.4, 8), (38, -6, 6, 13)):
        k.turned(stone, [(r * 1.06, 0), (r * 1.06, h)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            light(k, dark, around(TAU * i / 8, r * 1.06 * math.cos(math.pi / 8), 0, x, z), 0, h * 0.3, h * 0.66, r * 0.14, 0.1, dark, pale, 0.16)
        lead_dome(k, lead, stone, dark, gold, x, z, r, h - 0.2, h + r * 0.8, 1.0, 0, None, 16, True)
    # The minarets: one in brick, one slim in stone, the two broad ones by Sinan.
    minaret(k, brick, stone, lead, gold, 37.4, 41.6, 22, 68, 2.3, [0.62], 12, 0.2)
    minaret(k, stone, pale, lead, gold, 46.6, -31, 20, 70, 2.0, [0.6], 14, 0.2)
    for z in (-30.8, 41.8):
        minaret(k, stone, pale, lead, gold, -60.4, z, 24, 70, 3.0, [0.58], 16, 0.2)
    return k.node("hagia-sophia", 7.0, 0.5, 10)


# ------------------------------------------------------------------------ Istanbul: the Blue Mosque
def blue_mosque():
    # -z is its courtyard, +z the way it prays... (the map's own axes: +z looks south-east.)
    k = Kit()
    stone, trim, lead = mat("bm_stone", 0xB9B6AC, 0.93), mat("bm_trim", 0xCFCBBF, 0.9), mat("bm_lead", 0x97938B, 0.72, 0.08)
    dark, gold = mat("bm_dark", 0x2C3238, 0.45, 0.2), mat("bm_gold", 0xDDB140, 0.32, 0.5)
    cx, cz = 0.5, 26.4

    def holes(F, half, n, y0, y1, w=0.7, s0=0.0):
        for i in range(n):
            s = s0 - half + (i + 0.5) * 2 * half / n
            light(k, dark, F, s, y0, y1, w, 0.12, dark, trim, 0.18)
            k.poly(dark, *[F(s + w * math.cos(math.pi * j / 6), y1 + w * math.sin(math.pi * j / 6), 0.05) for j in range(7)])

    k.box(stone, (57, 19, 54), (cx, 0, cz))
    for ax, az in SIDES:
        half, out = (27, 28.5) if ax else (28.5, 27)
        F = facing(cx + ax * out, cz + az * out, ax, az)
        for y0, y1 in ((3, 6.4), (9, 12), (14.4, 16.8)):
            holes(F, half - 2, 11, y0, y1)
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, 18.2), (0.6, 18.7), (0.6, 19.2), (0, 19.4)])
        # The wall steps up in the middle, to the half dome's foot.
        G = facing(cx + ax * 21.5, cz + az * 21.5, ax, az)
        k.poly(stone, G(-21.5, 19), G(21.5, 19), G(21.5, 23), G(14, 23), G(14, 26), G(-14, 26), G(-14, 23), G(-21.5, 23))
        holes(G, 13, 9, 20, 23.6)
        k.poly(lead, F(-half, 19.3), F(half, 19.3), G(21.5, 20.6), G(-21.5, 20.6))
        a = math.atan2(az, ax)
        hx, hz = cx + ax * 11.4, cz + az * 11.4
        k.turned(stone, [(12.0, 23), (12.0, 27.6)], 18, (hx, 0, hz), a0=a - math.pi / 2, a1=a + math.pi / 2, angle=30)
        lead_dome(k, lead, stone, dark, gold, hx, hz, 11.6, 26.8, 37.6, 2.8, 13, a, 36, seams=12)
        for q in (-1, 0, 1):
            b = a + q * 1.0
            px, pz = hx + math.cos(b) * 10.4, hz + math.sin(b) * 10.4
            k.turned(stone, [(4.9, 19), (4.9, 22.6)], 14, (px, 0, pz), angle=30)
            lead_dome(k, lead, stone, dark, gold, px, pz, 4.7, 22.2, 27.4, 1.7, 8, None, 16, False, 6)
    k.box(stone, (43, 4, 43), (cx, 19, cz))
    k.poly(lead, (cx - 21.5, 23.1, cz - 21.5), (cx + 21.5, 23.1, cz - 21.5), (cx + 21.5, 23.1, cz + 21.5), (cx - 21.5, 23.1, cz + 21.5))
    k.box(stone, (25, 13, 25), (cx, 22, cz))
    for ax, az in SIDES:
        G = facing(cx + ax * 12.5, cz + az * 12.5, ax, az)
        k.poly(stone, G(-12.5, 34.9), G(12.5, 34.9), G(8, 38.4), G(-8, 38.4))
        k.poly(lead, G(-12.5, 35, 0.3), G(-8, 38.5, 0.3), G(-8, 38.5, -3), G(-12.5, 35, -3))
        k.poly(lead, G(12.5, 35, 0.3), G(8, 38.5, 0.3), G(8, 38.5, -3), G(12.5, 35, -3))
    lead_dome(k, lead, stone, dark, gold, cx, cz, 12.0, 36.6, 48.6, 3.8, 28, None, 36, True, 28)
    for a in (-1, 1):
        for b in (-1, 1):
            # The weights over the four piers: tall ribbed turrets with a dome each; and a dome in each corner.
            x, z = cx + a * 14.6, cz + b * 14.6
            k.turned(stone, [(2.4, 22), (2.4, 38)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(8):
                upright(k, trim, around(TAU * (i + 0.5) / 8, 2.4, 0, x, z), 0, 24, 38, 0.34, 0, 0.24)
            lead_dome(k, lead, trim, dark, gold, x, z, 2.5, 38, 41.6, 0.5, 0, None, 14)
            x, z = cx + a * 22.6, cz + b * 21.4
            k.turned(stone, [(4.6, 18), (4.6, 22.6)], 12, (x, 0, z), angle=30)
            lead_dome(k, lead, stone, dark, gold, x, z, 4.4, 22.4, 28.6, 1.6, 10, None, 18, True, 8)
    # The courtyard: an arcade of small domes round it, a gate in the middle of each side, the fountain.
    # (Each side's wall stops well short of its arcade: the arches are open, dark behind.)
    for x0, x1, z0, z1, a0, a1, b0, b1 in ((-33, -25, -57, -2, -33, -26.2, -57, -2), (25, 33, -57, -2, 26.2, 33, -57, -2), (-25, 25, -57, -49, -26.2, 26.2, -57, -50.2)):
        k.box(stone, (a1 - a0, 10.4, b1 - b0), ((a0 + a1) / 2, 0, (b0 + b1) / 2))
        k.poly(lead, (x0, 10.5, z0), (x1, 10.5, z0), (x1, 10.5, z1), (x0, 10.5, z1))
    for F, half in ((facing(-33, -29.5, -1, 0), 27.5), (facing(33, -29.5, 1, 0), 27.5), (facing(0, -57, 0, -1), 33)):
        holes(F, half - 1.5, 13, 2.4, 5, 0.8)
        holes(F, half - 1.5, 13, 7, 8.6, 0.6)
        k.cornice(trim, F, -half, half, [(0, 9.8), (0.5, 10.2), (0.5, 10.7), (0, 10.8)])
    for G, half, n in ((facing(-25, -25.5, 1, 0), 23.5, 8), (facing(25, -25.5, -1, 0), 23.5, 8), (facing(0, -49, 0, 1), 25, 8), (facing(0, -6, 0, -1), 25, 8)):
        w = half / n
        for i in range(n):
            s = -half + (2 * i + 1) * w
            k.arch(trim, G.__class__(G(0, 0, 0.05), (G(1, 0)[0] - G(0, 0)[0], G(1, 0)[2] - G(0, 0)[2]), (G(0, 0, 1)[0] - G(0, 0)[0], G(0, 0, 1)[2] - G(0, 0)[2])), s - w, s + w, 0, 9.6, s, w * 0.74, 5.2, 0, 0.8, 8, None, dark, rise=1.2)
    for i in range(10):
        for x in (-29, 29):
            lead_dome(k, lead, stone, dark, gold, x, -53 + i * 5.3, 2.4, 10.4, 13.2, 0.7, 0, None, 14, i % 3 == 0)
    for i in range(9):
        lead_dome(k, lead, stone, dark, gold, -22.4 + i * 5.6, -53, 2.4, 10.4, 13.2, 0.7, 0, None, 14, False)
        lead_dome(k, lead, stone, dark, gold, -22.4 + i * 5.6, -4.4, 2.6, 14, 17, 0.7, 0, None, 14, False)
    k.box(stone, (56, 14.2, 3.6), (0, 0, -2.9))
    k.box(stone, (56, 4.6, 1.3), (0, 9.6, -5.3))
    for F, tall in ((facing(0, -58.2, 0, -1), 16.5), (facing(-34, -29.5, -1, 0), 13), (facing(34, -29.5, 1, 0), 13), (facing(0, -6.2, 0, -1), 17)):
        k.arch(trim, F, -4, 4, 0, tall, 0, 1.9, tall * 0.42, 0, 1.4, 10, (0.5, 0.2), dark, rise=1.5)
        k.box(trim, (8, tall, 3), (0, 0, -3), F)
        gable(k, lead, F, 0, tall, 4.2, 1.6, 0.3, 0.3)
        lead_dome(k, lead, trim, dark, gold, *F(0, 0, -3)[::2], 2.7, tall, tall + 3.6, 1.2, 8, None, 16)
    k.turned(trim, [(3.0, 0), (3.0, 5), (3.3, 5.2), (3.3, 5.8)], 6, (0, 0, -29), angle=20)
    lead_dome(k, lead, trim, dark, gold, 0, -29, 3.0, 5.8, 8.2, 0, 0, None, 14)
    # Six minarets, thin as pencils: four at the hall's corners with three balconies, two at the yard's with two.
    for x, z, h, b in ((30.8, 54.4, 64, 3), (-30.8, 54.4, 64, 3), (30.8, -1, 64, 3), (-30.8, -1, 64, 3), (31.6, -56, 54, 2), (-31.6, -56, 54, 2)):
        minaret(k, stone, trim, lead, gold, x, z, 15 if z > -20 else 12, h, 1.6, [0.3, 0.56, 0.8][:b] if b == 3 else [0.44, 0.78], 14, 0.17)
    return k.node("blue-mosque", 6.0, 0.55, 10)


# ------------------------------------------------------------------------ Athens: the Parthenon
def parthenon():
    # +x is its east front.
    k = Kit()
    marble, worn, new = mat("pn_marble", 0xDCCBA8, 0.9), mat("pn_worn", 0xC4AF88, 0.95), mat("pn_new", 0xEDE6D6, 0.86)
    rnd = random.Random(9)
    X, Z = 34.75, 15.45
    for i in range(3):
        o = 1.4 - i * 0.7
        k.box(worn, (2 * (X + o), 0.55, 2 * (Z + o)), (0, i * 0.52, 0))
    k.box(worn, (76, 0.9, 38), (0, -0.88, 0))
    # (What it stands on where the rock falls away, to the south most of all: courses of big rough blocks.)
    for i in range(8):
        k.box(worn if i % 2 else marble, (75.4 + 0.25 * (i % 3), 1.18, 37.4 + 0.25 * (i % 3)), (0, -2.1 - i * 1.2, 0))
    y0, y1 = 1.6, 12.0

    def doric(m, x, z, top=1.0, r=0.95):
        n = 20
        rows = []
        for t in (0, 0.35, 0.7, 1.0):
            if t > top + 1e-6 and rows:
                t = top
            q = r * (1 - 0.19 * t - 0.05 * t * t)
            y = mix(y0, y1 - 0.85, t)
            rows.append([(x + math.cos(TAU * (j + 0.5) / 40) * q * (1.0 if j % 2 else 0.93), y, z + math.sin(TAU * (j + 0.5) / 40) * q * (1.0 if j % 2 else 0.93)) for j in range(2 * n)])
            if t == top and top < 1:
                break
        k.grid(m, rows, True, 10, top < 1)
        if top >= 1:
            k.turned(m, [(r * 0.76, y1 - 0.86), (r * 1.05, y1 - 0.45)], 16, (x, 0, z), angle=60)
            k.box(m, (2.0, 0.45, 2.0), (x, y1 - 0.45, z))

    # (On the long sides the middle columns were blown down in 1687; the north's have been stood up again, the south's only partly.)
    for i in range(17):
        x = mix(-X + 1, X - 1, i / 16)
        for e in (-1, 1):
            gone = e < 0 and 6 <= i <= 9
            doric(new if (e > 0 and i in (5, 8, 9)) or (e < 0 and i in (5, 10)) else marble, x, e * (Z - 1), 1.0 if not gone else [0.5, 0.32, 0.2, 0.62][i - 6])
    for i in range(1, 7):
        z = mix(-Z + 1, Z - 1, i / 7)
        for e in (-1, 1):
            doric(marble, e * (X - 1), z)
    for i in range(6):
        z = mix(-Z + 4.6, Z - 4.6, i / 5)
        doric(worn, -X + 5.6, z, 1.0, 0.86)
        if i in (0, 5, 4):
            doric(worn, X - 5.6, z, 1.0 if i == 0 else 0.55, 0.86)

    def beam(F, s0, s1, whole=True):
        """The stones over the columns: a plain beam, then grooved blocks and carved squares, then the ledge."""
        c, w = (s0 + s1) / 2, s1 - s0
        k.box(marble, (w, 1.35, 1.8), (c, y1, -0.9), F)
        if not whole:
            return
        k.box(marble, (w, 1.35, 1.6), (c, y1 + 1.35, -0.9), F)
        n = max(1, round(w / 2.15))
        for i in range(n + 1):
            s = mix(s0 + 0.42, s1 - 0.42, i / n)
            for q in (-0.28, 0, 0.28):
                k.box(marble, (0.2, 1.25, 0.16), (s + q, y1 + 1.38, 0.0), F)
            if i < n:
                s += (w - 0.84) / n / 2
                k.relief(worn, F, s - 0.62, s + 0.62, y1 + 1.45, y1 + 2.6, 6, 5, lambda u, v: -0.06 + 0.24 * abs(math.sin(u * 3.3 + v) * math.cos(v * 1.9 + u)))
        k.box(marble, (w + 0.4, 0.5, 2.6), (c, y1 + 2.7, -0.4), F)

    for e in (-1, 1):
        F = facing(e * X, 0, e, 0)
        beam(F, -Z, Z)
        # What's left of the pediments: the corners' slopes, broken off.
        for q in (-1, 1):
            reach = [0.52, 0.3][(q + 1) // 2] if e > 0 else [0.62, 0.86][(q + 1) // 2]
            a, b = q * (Z + 0.3), q * (Z + 0.3) * (1 - reach)
            h = 3.9 * reach
            k.poly(worn, F(a, y1 + 3.2, -1.2), F(b, y1 + 3.2, -1.2), F(b, y1 + 3.2 + h, -1.2))
            k.add(marble, [F(a, y1 + 3.2, 0.5), F(b, y1 + 3.2 + h, 0.5), F(b, y1 + 3.75 + h, 0.5), F(a, y1 + 3.7, 0.5), F(a, y1 + 3.2, -1.6), F(b, y1 + 3.2 + h, -1.6), F(b, y1 + 3.75 + h, -1.6), F(a, y1 + 3.7, -1.6)], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5)], 20)
            for j in range(3):
                person(k, new if j == 1 else worn, F(mix(a * 0.86, b, (j + 0.5) / 3), y1 + 3.2, -0.2), 1.0 + h * (j + 0.5) / 3 * 0.7, 6)
    for e in (-1, 1):
        F = facing(0, e * Z, 0, e)
        flip = 1 if F(1, 0)[0] > 0 else -1
        for a, b, whole in (((-X, X, True),) if e > 0 else ((-X, -12.6, True), (-12.6, -10.5, False), (10.2, X, True), (8.0, 10.2, False))):
            s0, s1 = sorted((a * flip, b * flip))
            beam(F, s0, s1, whole)
    # The inner room's walls, as far up as they stand.
    for e in (-1, 1):
        for i in range(26):
            x = -24 + i * 1.85
            t = 0.96 if x < -13 else 0.42 + 0.3 * abs(math.sin(i * 1.3)) if (e > 0 or x > 12) else 0.12 + 0.12 * rnd.random()
            k.box(worn if i % 3 else new, (1.87, 10.6 * t, 1.1), (x, y0, e * 9.9))
    for x, t in ((-23.6, 0.98), (22.4, 0.3)):
        for z in (-7.6, 7.6):
            k.box(worn, (1.2, 10.6 * t, 4.8), (x, y0, z))
    k.box(worn, (1.2, 2.0, 20), (-23.6, y0 + 8.6, 0))
    for i in range(30):
        x, z = rnd.uniform(-20, 28), rnd.uniform(-8, 8)
        k.box(worn if i % 2 else marble, (rnd.uniform(0.7, 1.9), rnd.uniform(0.4, 1.0), rnd.uniform(0.6, 1.4)), (x, y0, z))
    return k.node("parthenon", 4.0, 0.55, 14)


# ------------------------------------------------------------------------ Florence: the Duomo, its bell tower and the Baptistery
def marbles():
    return mat("fl_white", 0xE6E0D2, 0.88), mat("fl_green", 0x51685A, 0.85), mat("fl_pink", 0xC99A8B, 0.88), mat("fl_trim", 0xEFEADE, 0.84), mat("fl_dark", 0x2A2C30, 0.5, 0.2), mat("fl_tile", 0xA5553A, 0.92), mat("fl_gold", 0xDDB140, 0.3, 0.5)


def florence_duomo():
    # -z is its front, west; +z the way to its altar.
    k = Kit()
    white, green, pink, trim, dark, tile, gold = marbles()

    def panelled(F, half, y0, y1, bays, rows=2, s0=0.0, oculi=False, lights=False, ledge_=True):
        k.poly(white, F(s0 - half, y0), F(s0 + half, y0), F(s0 + half, y1), F(s0 - half, y1))
        bay = 2 * half / bays
        for i in range(bays):
            s = s0 - half + (i + 0.5) * bay
            if lights:
                q = bay * 0.3
                inlaid(k, green, white, F, s - bay / 2, s - q * 0.75, y0 + 0.6, y1 - 1.2, 1, rows * 2, 0.3)
                inlaid(k, green, white, F, s + q * 0.75, s + bay / 2, y0 + 0.6, y1 - 1.2, 1, rows * 2, 0.3)
                w = min(1.3, bay * 0.12)
                light(k, dark, F, s, y0 + (y1 - y0) * 0.2, y0 + (y1 - y0) * 0.68, w, 0.2, dark, pink, 0.4)
                k.poly(dark, F(s - w, y0 + (y1 - y0) * 0.68, 0.06), F(s + w, y0 + (y1 - y0) * 0.68, 0.06), F(s, y0 + (y1 - y0) * 0.68 + w * 1.6, 0.06))
                gable(k, trim, F, s, y0 + (y1 - y0) * 0.72, w * 2.0, w * 3.0, 0.35)
                k.box(trim, (0.14, (y1 - y0) * 0.5, 0.16), (s, y0 + (y1 - y0) * 0.2, 0.1), F)
            else:
                inlaid(k, green, white if (i + rows) % 2 else pink, F, s - bay / 2, s + bay / 2, y0 + 0.5, y1 - 1.0, 2, rows, 0.26)
            if oculi:
                r = min(2.4, bay * 0.3)
                for q, m, d in ((r * 1.4, trim, 0.1), (r * 1.18, green, 0.14), (r, dark, 0.18)):
                    k.poly(m, *disc(F, q, d, s, (y0 + y1) / 2, 20))
        if ledge_:
            k.cornice(trim, F, s0 - half, s0 + half, [(0, y1 - 0.9), (0.5, y1 - 0.4), (0.9, y1), (0.9, y1 + 0.5), (0, y1 + 0.6)])

    # The nave and its aisles.
    for e in (-1, 1):
        G = facing(e * 21.5, -38, e, 0)
        panelled(G, 40, 0, 22.5, 4, 3, lights=True)
        for i in range(5):
            k.box(white, (2.6, 25, 1.4), (-40 + i * 20, 0, 0.6), G)
            inlaid(k, green, pink, facing(G(-40 + i * 20, 0, 1.3)[0], G(-40 + i * 20, 0, 1.3)[2], e, 0), -1.2, 1.2, 0.8, 24, 1, 8, 0.4)
        H = facing(e * 11, -38, e, 0)
        panelled(H, 40, 26, 38.4, 4, 2, oculi=True)
        k.poly(tile, G(-40, 23, 0.8), G(40, 23, 0.8), H(40, 28, 0), H(-40, 28, 0))
        k.poly(tile, H(-40, 39, 0.9), H(40, 39, 0.9), (0.2, 44.6, -38 + H(40, 0)[2] + 38), (0.2, 44.6, H(-40, 0)[2]))
    # The front, in three doors, a gallery of statues and a great round window.
    F = facing(0, -78.2, 0, -1)
    panelled(F, 21.6, 0, 27, 6, 5, ledge_=False)
    k.poly(white, F(-10.8, 27), F(10.8, 27), F(10.8, 41), F(0, 46.6), F(-10.8, 41))
    inlaid(k, green, white, F, -10.8, 10.8, 31, 40.6, 8, 3, 0.3)
    for e in (-1, 1):
        k.poly(white, F(e * 21.6, 27), F(e * 10.8, 27), F(e * 10.8, 31.6))
        k.pipe(trim, [F(e * 21.8, 27, 0.3), F(e * 10.8, 31.8, 0.3)], 0.5, 4)
        k.pipe(trim, [F(e * 11.2, 41, 0.3), F(0, 47, 0.3)], 0.5, 4)
        for s, y1 in ((21, 29), (11, 43)):
            k.box(white, (2.4, y1, 1.8), (e * s, 0, 0.8), F)
            inlaid(k, pink, green, facing(e * s * (F(1, 0)[0] / abs(F(1, 0)[0])), -79.95, 0, -1), -1.1, 1.1, 0.8, y1 - 0.8, 1, 12, 0.4)
            spike(k, trim, F, e * s, y1, 0.8, 1.5, 7)
    for s, w, y in ((0, 2.9, 8.2), (-15.8, 2.1, 6.4), (15.8, 2.1, 6.4)):
        k.arch(trim, facing(s, -78.9, 0, -1), -w - 1.4, w + 1.4, 0, y + w * 1.7 + 1.2, 0, w, y * 0.72, 0.6, 1.0, 10, (0.8, 0.4), dark, rise=1.4)
        G = facing(s, -79.1, 0, -1)
        gable(k, trim, G, 0, y + w * 1.5, w * 1.7, w * 3.0, 0.4)
        k.ball(gold, 0.7, G(0, y + w * 2.4, 0.4), (1, 1, 0.3), 8, 6)
        for e in (-1, 1):
            spike(k, trim, G, e * (w + 1.5), 0, 0.4, 1.0, y + w * 3.2)
    for r, m, d in ((4.6, trim, 0.2), (4.0, pink, 0.26), (3.4, dark, 0.32)):
        k.poly(m, *disc(F, r, d, 0, 33.4, 28))
    for i in range(12):
        a = TAU * i / 12
        k.pipe(trim, [F(math.cos(a) * q, 33.4 + math.sin(a) * q, 0.4) for q in (0.4, 3.4)], 0.12, 4)
    for s in (-15.8, 15.8):
        for r, m, d in ((2.4, trim, 0.2), (1.8, dark, 0.28)):
            k.poly(m, *disc(F, r, d, s, 19.5, 20))
    k.box(trim, (19.4, 0.6, 1.3), (0, 24.2, 0.5), F)
    for i in range(13):
        s = -9 + i * 1.5
        person(k, trim, F(s, 24.8, 0.5), 2.3, 6)
        k.poly(green, F(s - 0.55, 24.8, 0.1), F(s + 0.55, 24.8, 0.1), F(s + 0.55, 27.2, 0.1), F(s, 27.9, 0.1), F(s - 0.55, 27.2, 0.1))
    # The three great apses, five sides each, half domes in tile over them.
    cx, cz = 0.4, 30.4
    for t in (-math.pi / 2 + math.pi / 2, math.pi / 2, math.pi):
        ax, az = math.cos(t), math.sin(t)
        px, pz = cx + ax * 29, cz + az * 29
        for i in range(5):
            a = t + (i - 2) * math.pi / 4 * 0.98
            q = 18.6 * math.cos(math.pi / 8)
            G = around(a, q, 0, px, pz)
            panelled(G, 18.6 * math.sin(math.pi / 8), 0, 22.5, 1, 3, lights=True)
            for e in (-1, 1):
                k.box(white, (1.6, 25, 2.2), (e * 18.6 * math.sin(math.pi / 8), 0, -0.2), G)
            G2 = around(a, 14.4 * math.cos(math.pi / 8), 0, px, pz)
            panelled(G2, 14.4 * math.sin(math.pi / 8), 25.6, 34, 1, 1, lights=False)
            k.poly(tile, G(-7.2, 23, 0.8), G(7.2, 23, 0.8), G2(5.6, 27, 0), G2(-5.6, 27, 0))
        k.turned(tile, [(14.8, 34.5), (13.2, 39), (9, 43.4), (2.4, 46.4), (0.1, 46.8)], 8, (px, 0, pz), turn=t + math.pi / 8, angle=20)
        k.box(white, (30, 34, 30), (mix(cx, px, 0.5), 0, mix(cz, pz, 0.5)))
        k.turned(trim, [(0.9, 46.4), (0.9, 49), (1.3, 49.2), (0.05, 51.6)], 8, (px, 0, pz))
    for i in range(4):
        # (Between them, small round chapels.)
        a = math.pi / 4 + i * math.pi / 2
        px, pz = cx + math.cos(a) * 25.4, cz + math.sin(a) * 25.4
        k.turned(white, [(6.6, 0), (6.6, 36)], 16, (px, 0, pz), angle=30)
        for y in (23, 36):
            k.turned(trim, [(6.6, y - 0.5), (7.3, y), (7.3, y + 0.5), (6.6, y + 0.6)], 16, (px, 0, pz), angle=30)
        for j in range(7):
            G = around(a + (j - 3) * 0.42, 6.62, 0, px, pz)
            k.poly(green, G(-0.95, 25.5, 0.04), G(0.95, 25.5, 0.04), G(0.95, 32, 0.04), G(0, 33.4, 0.04), G(-0.95, 32, 0.04))
            k.poly(trim, G(-0.7, 25.8, 0.08), G(0.7, 25.8, 0.08), G(0.7, 31.8, 0.08), G(0, 32.9, 0.08), G(-0.7, 31.8, 0.08))
        k.turned(tile, [(7.2, 36.6), (0.1, 42.4)], 16, (px, 0, pz), angle=30)
    # The drum, a round window in each of its eight sides, and Brunelleschi's dome.
    R = 28.4
    k.turned(white, [(R, 34), (R, 55.6)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, R * math.cos(math.pi / 8), 0, cx, cz)
        half = R * math.sin(math.pi / 8)
        inlaid(k, green, white, G, -half + 1, half - 1, 41, 52.6, 6, 2, 0.26)
        for r, m, d in ((4.0, trim, 0.2), (3.4, green, 0.26), (2.9, dark, 0.32)):
            k.poly(m, *disc(G, r, d, 0, 46.8, 24))
        k.cornice(trim, G, -half, half, [(0, 53), (0.6, 53.4), (1.2, 54.4), (1.2, 55), (0, 55.4)], False)
        k.box(white, (1.8, 21.6, 1.0), (0, 34, 0), around(TAU * (i + 0.5) / 8, R, 0, cx, cz))
        if i == 7:
            # (One side had its gallery built. Michelangelo called it a cage for crickets.)
            for j in range(12):
                s = -half + (j + 0.5) * half / 6
                k.arch(trim, facing(G(0, 0, 1.4)[0], G(0, 0, 1.4)[2], math.cos(TAU * 7 / 8), math.sin(TAU * 7 / 8)), s - half / 12, s + half / 12, 53, 57, s, half / 12 * 0.7, 55.4, 53, 0.5, 6, None, dark)
    curve = []
    for i in range(13):
        # (A pointed fifth: each edge is an arc struck from the far side.)
        t = i / 12
        a = math.asin(t * math.sin(math.radians(64)))
        curve.append((R * (1.6 * math.cos(a) - 0.6), 55.6 + R * 1.6 * math.sin(a) * 0.86))
    k.turned(tile, curve, 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(cx + math.cos(a) * (q + 0.1), y, cz + math.sin(a) * (q + 0.1)) for q, y in curve], 0.85, 5)
        G = around(TAU * i / 8, 0, 0, cx, cz)
        for j, w in ((3, 0), (6, 0), (9, 0)):
            q, y = curve[j]
            k.poly(dark, *disc(G, 0.5, q * math.cos(math.pi / 8) + 0.12, 0, y, 8))
    q, y = curve[-1]
    k.turned(trim, [(q + 0.6, y - 0.6), (q + 1.4, y), (q + 1.4, y + 1.2), (3.4, y + 1.3), (3.2, y + 12)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, 3.2 * math.cos(math.pi / 8), 0, cx, cz)
        light(k, dark, G, 0, y + 2, y + 9.4, 0.7, 0.12, dark, trim, 0.2)
        H = around(TAU * (i + 0.5) / 8, 3.2, 0, cx, cz)
        k.box(trim, (0.7, 8.4, 2.0), (0, y + 1.2, 0.9), H)
        k.pipe(trim, [H(0, y + 9.4, 1.8), H(0, y + 11, 0.4)], 0.36, 4)
        spike(k, trim, H, 0, y + 11.6, 0.2, 0.7, 3)
    k.turned(trim, [(3.5, y + 11.6), (3.9, y + 12.2), (3.2, y + 12.8), (0.4, y + 20)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.ball(gold, 1.2, (cx, y + 21, cz), segs=12, rings=8)
    k.box(gold, (0.2, 3.4, 0.2), (cx, y + 22, cz))
    k.box(gold, (1.8, 0.2, 0.2), (cx, y + 24.2, cz))
    return k.node("florence-duomo", 7.0, 0.55, 10)


def giottos_campanile():
    k = Kit()
    white, green, pink, trim, dark, tile, gold = marbles()
    w = 6.2
    levels = [0, 11, 21, 36, 51, 76]
    for ax, az in SIDES:
        F = facing(ax * w, az * w, ax, az)
        k.poly(white, F(-w, 0), F(w, 0), F(w, 80), F(-w, 80))
        inlaid(k, green, pink, F, -w + 1.4, w - 1.4, 0.6, 5, 7, 1, 0.3, core=white)
        inlaid(k, green, trim, F, -w + 1.4, w - 1.4, 5.4, 10, 7, 1, 0.3, core=pink)
        inlaid(k, pink, dark, F, -w + 1.6, w - 1.6, 12, 16.4, 4, 1, 0.4)
        inlaid(k, green, white, F, -w + 1.6, w - 1.6, 16.8, 20, 4, 1, 0.3, core=pink)
        for a, b in ((22, 35.4), (37, 50.4)):
            inlaid(k, green, white, F, -w + 1.4, -3.4, a, b, 1, 4, 0.3, core=pink)
            inlaid(k, green, white, F, 3.4, w - 1.4, a, b, 1, 4, 0.3, core=pink)
            inlaid(k, pink, white, F, -0.8, 0.8, a, b, 1, 4, 0.3)
            for s in (-2.1, 2.1):
                light(k, dark, F, s, a + 2.4, a + 8.6, 0.95, 0.24, dark, trim, 0.32)
                k.poly(dark, F(s - 0.95, a + 8.6, 0.08), F(s + 0.95, a + 8.6, 0.08), F(s, a + 10.2, 0.08))
                k.box(trim, (0.16, 6.6, 0.2), (s, a + 2.4, 0.14), F)
                gable(k, trim, F, s, a + 9.2, 1.4, 3.2, 0.3)
        inlaid(k, green, white, F, -w + 1.4, -3.9, 52.4, 75, 1, 6, 0.3, core=pink)
        inlaid(k, green, white, F, 3.9, w - 1.4, 52.4, 75, 1, 6, 0.3, core=pink)
        light(k, dark, F, 0, 55, 67.6, 2.7, 0.3, dark, trim, 0.44)
        k.poly(dark, F(-2.7, 67.6, 0.1), F(2.7, 67.6, 0.1), F(0, 71.4, 0.1))
        for q in (-0.9, 0.9):
            k.box(trim, (0.24, 14, 0.3), (q, 55, 0.2), F)
        gable(k, trim, F, 0, 68.4, 3.6, 7, 0.36)
        for y in levels[1:-1]:
            k.cornice(trim, F, -w, w, [(0, y - 0.6), (0.5, y - 0.2), (0.5, y + 0.4), (0, y + 0.6)], False)
        k.cornice(trim, F, -w - 1.6, w + 1.6, [(0, 77), (0.5, 77.6), (1.6, 79.6), (1.6, 80.6), (0, 80.8)], False)
        for i in range(11):
            k.box(dark, (0.6, 1.5, 0.1), ((i - 5) * 1.25, 78, 1.0), F)
        rail(k, trim, facing(ax * (w + 1.5), az * (w + 1.5), ax, az), -w - 1.5, w + 1.5, 80.8, 1.8, 0, 0.7)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * w, b * w
            k.turned(white, [(1.9, 0), (1.75, 80)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(8):
                G = around(TAU * i / 8, 1.8 * math.cos(math.pi / 8), 0, x, z)
                n = 13
                for j in range(n):
                    k.poly(green if j % 2 else pink, *[G(p, q, 0.06) for p, q in ((-0.46, 1 + j * 6), (0.46, 1 + j * 6), (0.46, 5.8 + j * 6), (-0.46, 5.8 + j * 6))])
            for y in levels[1:]:
                k.turned(trim, [(1.8, y - 0.6), (2.3, y - 0.2), (2.3, y + 0.4), (1.8, y + 0.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            k.turned(trim, [(1.8, 77), (3.2, 79.6), (3.2, 80.6), (2.8, 80.8)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.box(tile, (2 * w + 2.4, 3.4, 2 * w + 2.4), (0, 81, 0), None, 0.05)
    return k.node("giottos-campanile", 4.0, 0.58, 14)


def florence_baptistery():
    # Its golden doors look along +z, at the Duomo's front.
    k = Kit()
    white, green, pink, trim, dark, tile, gold = marbles()
    R = 17.4 / math.cos(math.pi / 8) * 0.98
    for i in range(8):
        a = TAU * i / 8
        F = around(a, R * math.cos(math.pi / 8), 0)
        half = R * math.sin(math.pi / 8)
        k.poly(white, F(-half, 0), F(half, 0), F(half, 25.6), F(-half, 25.6))
        for j in range(3):
            s = (j - 1) * half * 0.62
            q = half * 0.29
            inlaid(k, green, white, F, s - q, s + q, 1.4, 9.4, 1, 2, 0.24)
            # (Round arches in green stone, a window with a gable in each.)
            k.arch(green, around(a, R * math.cos(math.pi / 8) + 0.09, 0), s - q, s + q, 11.2, 19, s, q * 0.8, 15.4, 11.4, 0.05, 10, None, white, inside=False)
            light(k, dark, F, s, 12.4, 15.2, 0.62, 0.2, dark, trim, 0.26)
            gable(k, trim, F, s, 15.8, 1.1, 1.1 if j % 2 else 0.8, 0.24)
            inlaid(k, green, white, F, s - q, s + q, 20.6, 24.4, 2, 1, 0.24)
        for y in (0.2, 10, 19.6):
            k.cornice(trim, F, -half, half, [(0, y), (0.4, y + 0.3), (0.4, y + 0.7), (0, y + 0.9)], False)
        k.cornice(trim, F, -half, half, [(0, 24.6), (0.5, 25), (0.8, 25.6), (0.8, 26.1), (0, 26.2)], False)
        H = around(TAU * (i + 0.5) / 8, R, 0)
        k.box(white, (2.2, 25.8, 1.2), (0, 0, -0.2), H)
        for y in range(10):
            k.box(green, (2.24, 0.5, 1.24), (0, 1.6 + y * 2.4, -0.2), H)
        if i in (0, 2, 4):
            k.poly(gold if i == 2 else mat("fl_bronze", 0x5E6148, 0.45, 0.5), F(-1.7, 0.4, 0.14), F(1.7, 0.4, 0.14), F(1.7, 6.4, 0.14), F(-1.7, 6.4, 0.14))
            k.relief(gold if i == 2 else mat("fl_bronze", 0x5E6148, 0.45, 0.5), F, -1.6, 1.6, 0.6, 6.2, 16, 25, lambda u, v: 0.16 + 0.12 * abs(math.sin(u * 5.9) * math.sin(v * 2.8 + 0.4)))
            for e in (-1, 1):
                k.column(trim, F, e * 2.3, 0.4, 0.4, 7, 0.3, 8)
            k.box(trim, (5.6, 0.8, 1.0), (0, 7, 0.4), F)
    k.turned(white, [(R + 0.2, 26), (3.2, 34.6)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(math.cos(a) * q, y, math.sin(a) * q) for q, y in ((R + 0.2, 26.1), (3.2, 34.7))], 0.3, 4)
        light(k, dark, around(TAU * i / 8, 1.8, 0), 0, 35, 37.4, 0.4, 0.1, dark, trim, 0.14)
    k.turned(trim, [(2.0, 34.4), (2.0, 37.8), (2.4, 38), (0.3, 40.6)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.4, (0, 41, 0), segs=8, rings=6)
    k.box(gold, (0.1, 1.4, 0.1), (0, 41.2, 0))
    k.box(gold, (0.8, 0.1, 0.1), (0, 42.1, 0))
    return k.node("florence-baptistery", 4.0, 0.56, 14)


# ------------------------------------------------------------------------ Venice: St Mark's bell tower
def san_marco_campanile():
    k = Kit()
    brick, stone, green, gold, dark = mat("sm_brick", 0xA55A40, 0.94), mat("sm_stone", 0xE3DDCD, 0.86), mat("sm_green", 0x6E9C86, 0.6, 0.15), mat("sm_gold", 0xE2B63E, 0.28, 0.55), mat("sm_dark", 0x2A2522, 0.9)
    white = mat("sm_white", 0xEDE8DC, 0.8)
    w = 6.0
    for i in range(4):
        k.box(stone, (2 * w + 3.2 - i * 0.7, 0.32, 2 * w + 3.2 - i * 0.7), (0, i * 0.3, 0))
    for ax, az in SIDES:
        F = facing(ax * w, az * w, ax, az)
        k.poly(brick, F(-w, 0), F(w, 0), F(w, 50), F(-w, 50))
        # (Long shallow strips up it, joined by small arches at the top.)
        for i in range(5):
            s = -w + 0.7 + i * (2 * w - 1.4) / 4
            k.box(brick, (1.2, 48, 0.36), (s, 1.2, 0.16), F)
            if i < 4:
                m = s + (2 * w - 1.4) / 8
                k.pipe(brick, [F(m + math.cos(math.pi * j / 8) * 0.8, 47.4 + math.sin(math.pi * j / 8) * 0.8, 0.2) for j in range(9)], 0.2, 4)
                if ax and i in (0, 2) or az and i in (1, 3):
                    for y in (10, 19, 28, 37):
                        light(k, dark, F, m, y, y + 1.5, 0.22, 0.1, dark)
        k.cornice(stone, F, -w - 0.2, w + 0.2, [(0, 49.4), (0.5, 49.8), (0.9, 50.6), (0.9, 51.1), (0, 51.2)], False)
        # The bells' floor: four arches a side between columns of white stone.
        n = 4
        for i in range(n):
            s = -w + (i + 0.5) * 2 * w / n
            k.arch(white, F, s - w / n, s + w / n, 51, 60.4, s, w / n * 0.68, 57, 52, 1.0, 10, (0.26, 0.16), dark)
        for i in range(n + 1):
            k.column(white, F, -w + i * 2 * w / n, 0.12, 52, 57.2, 0.32, 8)
        k.cornice(stone, F, -w - 0.4, w + 0.4, [(0, 60), (0.5, 60.4), (1.1, 61.2), (1.1, 61.8), (0, 61.9)], False)
        rail(k, white, F, -w, w, 61.8, 1.2, 0.5, 0.5)
        w2 = w - 0.6
        G = facing(ax * w2, az * w2, ax, az)
        k.poly(brick, G(-w2, 61.8), G(w2, 61.8), G(w2, 73.4), G(-w2, 73.4))
        for e in (-1, 1):
            k.box(stone, (1.0, 11.6, 0.3), (e * (w2 - 0.5), 61.8, 0.1), G)
        # (A white lion of St Mark on two sides, Justice on the others.)
        if ax:
            k.pipe(white, [G(-2.2, 67, 0.3), G(0, 67.5, 0.4), G(1.6, 67.8, 0.4)], [0.7, 0.8, 0.8], 7)
            k.ball(white, 0.95, G(2.4, 68.8, 0.5), (1, 1, 0.8), 8, 6)
            for s in (-1.9, -1.2, 1.0, 1.9):
                k.pipe(white, [G(s, 67, 0.4), G(s + 0.2, 65, 0.4)], [0.34, 0.24], 5)
            k.add(white, [G(-0.6, 68, 0.4), G(1.0, 68.3, 0.4), G(-1.6, 71, 0.4), G(-2.4, 69.6, 0.4)], [(0, 1, 2, 3)], 60)
        else:
            statue(k, white, G(0, 64.6, 0.5), 5.0, math.atan2(az, ax))
            k.box(white, (2.4, 0.6, 1.0), (0, 64, 0.3), G)
        k.cornice(stone, G, -w2 - 0.3, w2 + 0.3, [(0, 72.8), (0.6, 73.2), (1.0, 74), (1.0, 74.5), (0, 74.6)], False)
        rail(k, white, G, -w2, w2, 74.6, 1.0, 0.4, 0.5)
    k.poly(stone, *[(a * (w - 0.6), 74.5, b * (w - 0.6)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.box(green, (2 * w - 1.8, 19.4, 2 * w - 1.8), (0, 74.6, 0), None, 0.03)
    for a in (-1, 1):
        for b in (-1, 1):
            k.pipe(green, [(a * (w - 0.9), 74.8, b * (w - 0.9)), (0, 94.2, 0)], [0.24, 0.12], 4)
    k.ball(gold, 0.5, (0, 94.4, 0), segs=8, rings=6)
    statue(k, gold, (0, 94.8, 0), 4.0, math.pi, True)
    return k.node("san-marco-campanile", 4.0, 0.55, 14)


# ------------------------------------------------------------------------ Madrid: the Puerta de Alcala
def puerta_de_alcala():
    # -x is the city's side, +x the road's from Alcala, with its columns.
    k = Kit()
    granite, white, dark = mat("al_granite", 0xBDB3A2, 0.92), mat("al_white", 0xE8E0CE, 0.86), mat("al_dark", 0x6E675C, 0.95)
    for e in (-1, 1):
        F = facing(e * 4.2, 0, e, 0)
        sign = 1 if F(1, 0)[2] > 0 else -1
        # Three round arches, and a square way at each end.
        for s, half, w, sp, top in ((0, 5.9, 2.65, 7.6, 14.2), (-9.0, 3.1, 2.3, 7.0, 14.2), (9.0, 3.1, 2.3, 7.0, 14.2)):
            k.arch(granite, F, s - half, s + half, 0, top, s, w, sp, thick=4.2, n=14, hood=(0.6, 0.22), inside=white)
            k.box(white, (0.9, 1.6, 0.8), (s, sp + w - 0.2, 0.3), F)
            k.ball(white, 0.5, F(s, sp + w + 0.9, 0.7), (1, 1.2, 0.8), 8, 6)
        for q in (-1, 1):
            s = q * 16.9
            for a, b in ((s - 4.8 * 1.0, s - 1.65), (s + 1.65, s + 4.8)):
                k.poly(granite, F(a, 0), F(b, 0), F(b, 14.2), F(a, 14.2))
            k.poly(granite, F(s - 1.65, 6.0), F(s + 1.65, 6.0), F(s + 1.65, 14.2), F(s - 1.65, 14.2))
            k.poly(white, F(s - 1.65, 0), F(s - 1.65, 6), F(s - 1.65, 6, -4.2), F(s - 1.65, 0, -4.2))
            k.poly(white, F(s + 1.65, 0), F(s + 1.65, 6), F(s + 1.65, 6, -4.2), F(s + 1.65, 0, -4.2))
            k.poly(white, F(s - 1.65, 6), F(s + 1.65, 6), F(s + 1.65, 6, -4.2), F(s - 1.65, 6, -4.2))
            k.box(white, (4.2, 0.6, 0.6), (s, 6.0, 0.2), F)
            k.relief(white, F, s - 1.5, s + 1.5, 7.6, 11, 14, 12, lambda u, v: 0.1 + 0.34 * abs(math.sin(u * 2.3) * math.cos(v * 1.3)))
        # Ten columns on the road's side; pilasters on the city's, columns only by its middle.
        spots = [-20.6, -13.2, -12.0 + 0.0, -5.6, -4.2, 4.2, 5.6, 12.0, 13.2, 20.6]
        for i, s in enumerate(spots):
            if e > 0 or i in (3, 4, 5, 6):
                k.box(granite, (1.7, 2.2, 1.9), (s, 0, 0.8), F)
                giant(k, white, F, s, 0.9, 2.2, 12.8, 0.62, 12)
            else:
                k.box(granite, (1.5, 2.2, 0.8), (s, 0, 0.3), F)
                flat(k, white, F, s, 2.2, 12.8, 1.2, 0.5)
        for s0, s1, d in ((-21.7, -11.0, 0.6), (-6.8, 6.8, 1.7), (11.0, 21.7, 0.6), (-11, -6.8, 0.2), (6.8, 11, 0.2)):
            if e > 0:
                d = max(d, 1.7) if abs(s0) != 11 or abs(s1) != 6.8 else d
            k.box(white, (s1 - s0, 1.4, d + 0.5), ((s0 + s1) / 2, 12.8, d / 2), F)
            k.cornice(white, F, s0, s1, [(d, 14), (d + 0.7, 14.5), (d + 0.7, 15), (0, 15.1)])
        # The top: a plain parapet with trophies, and in the middle a tablet under a round pediment.
        rail(k, white, F, -21.4, -6.6, 15, 1.3, 0, 0.8)
        rail(k, white, F, 6.6, 21.4, 15, 1.3, 0, 0.8)
        k.box(granite, (12.4, 4.6, 4.2), (0, 15, -2.1), F)
        for q in (-1, 1):
            k.box(white, (1.2, 4.6, 0.4), (q * 5.4, 15, 0.1), F)
        k.box(white, (8.4, 2.6, 0.24), (0, 15.8, 0.08), F)
        letters(k, dark, F, "REGE CAROLO III", 0, 17.2, 0.62, 0.24)
        letters(k, dark, F, "ANNO MDCCLXXVIII", 0, 16.3, 0.62, 0.24)
        k.cornice(white, F, -6.6, 6.6, [(0, 19.4), (0.7, 19.8), (0.7, 20.3), (0, 20.4)])
        arc = [(6.6 * math.cos(math.pi * i / 14), 20.3 + 2.3 * math.sin(math.pi * i / 14)) for i in range(15)]
        k.poly(granite, *[F(a, b, 0.1) for a, b in arc])
        k.pipe(white, [F(a, b, 0.2) for a, b in arc], 0.32, 4)
        k.relief(white, F, -2.6, 2.6, 20.4, 22.2, 14, 6, lambda u, v: 0.16 + 0.4 * abs(math.sin(u * 1.9) * math.cos(v)))
        for q in (-1, 1):
            for s in (8.6, 13.4, 18.6):
                if e < 0:
                    person(k, white, F(q * s, 16.3, 0.2), 2.4)
                else:
                    k.turned(white, [(0.5, 0), (0.7, 0.8), (0.3, 1.2), (0.6, 1.8), (0.1, 2.4)], 8, F(q * s, 16.3, 0.2))
            person(k, white, F(q * 5.2, 20.4, 0.1), 2.0)
    k.poly(granite, (-4.2, 15, -21.7), (4.2, 15, -21.7), (4.2, 15, 21.7), (-4.2, 15, 21.7))
    k.box(white, (4.4, 1.1, 1.6), (0, 22.4, 0))
    k.ball(white, 1.0, (0, 24.1, 0), (1, 1.2, 0.8), 10, 8)
    for i in range(6):
        t = i / 6
        a, b = [(math.cos(math.pi * u) * 6.6, 20.3 + 2.3 * math.sin(math.pi * u)) for u in (t, (i + 1) / 6)]
        k.poly(granite, (-4.2, a[1], a[0]), (4.2, a[1], a[0]), (4.2, b[1], b[0]), (-4.2, b[1], b[0]))
    for e in (-1, 1):
        G = facing(0, e * 21.7, 0, e)
        k.poly(granite, G(-4.2, 0), G(4.2, 0), G(4.2, 15), G(-4.2, 15))
    return k.node("puerta-de-alcala", 4.0, 0.52, 14)


# ------------------------------------------------------------------------ Lisbon: the arch at the end of the Rua Augusta
def rua_augusta_arch():
    # +z looks at the square and the river.
    k = Kit()
    stone, white, dark, clock = mat("ra_stone", 0xDAD2C0, 0.9), mat("ra_white", 0xEBE5D6, 0.86), mat("ra_dark", 0x55504A, 0.95), mat("ra_clock", 0xF2EDDF, 0.7)
    for e in (-1, 1):
        F = facing(0, e * 6.4, 0, e)
        k.arch(stone, F, -9.6, 9.6, 0, 16.4, 0, 3.5, 8.6, thick=6.4, n=16, hood=(0.9, 0.3), inside=white)
        k.box(white, (1.3, 2.4, 1.0), (0, 11.7, 0.4), F)
        if e > 0:
            for s in (-8.2, -5.2, 5.2, 8.2):
                k.box(stone, (2.0, 3.4, 2.4), (s, 0, 1.0), F)
                giant(k, white, F, s, 1.1, 3.4, 14.6, 0.78, 14)
                k.box(white, (2.4, 1.8, 2.6), (s, 14.6, 0.9), F)
        else:
            for s in (-8.2, -5.2, 5.2, 8.2):
                k.box(stone, (1.7, 3.4, 0.9), (s, 0, 0.3), F)
                flat(k, white, F, s, 3.4, 14.6, 1.3, 0.5)
            k.poly(clock, *disc(F, 1.9, 0.5, 0, 19.2, 28))
            k.grid(white, [disc(F, q, d, 0, 19.2, 28) for q, d in ((2.3, 0), (2.3, 0.7), (1.9, 0.7), (1.9, 0.5))], True, 30)
            k.pipe(dark, [F(0, 19.2, 0.58), F(0.9, 20.2, 0.58)], 0.08, 4)
            k.pipe(dark, [F(0, 19.2, 0.58), F(-0.8, 19.4, 0.58)], 0.1, 4)
            for i in range(12):
                a = TAU * i / 12
                k.box(dark, (0.12, 0.3, 0.05), (math.cos(a) * 1.6, 19.05 + math.sin(a) * 1.6, 0.54), F)
        k.box(white, (19.6, 1.6, 0.9), (0, 14.8, 0.2), F)
        d = 2.2 if e > 0 else 0.4
        k.cornice(white, F, -9.9, 9.9, [(d * 0.4, 16.2), (d + 0.5, 16.7), (d + 0.5, 17.2), (0, 17.3)])
        rail(k, white, F, -9.4, 9.4, 17.2, 1.3, 0.2, 0.7)
        # The attic, its inscription, and the giants on it.
        k.box(stone, (13.4, 5.6, 5.2), (0, 17.2, -4.0), F)
        for q in (-6.2, -3.6, 3.6, 6.2):
            k.box(white, (0.9, 5.4, 0.4), (q, 17.2, -1.3), F)
        k.cornice(white, F, -7, 7, [(-1.4, 22.4), (-0.7, 22.8), (-0.7, 23.3), (-1.4, 23.4)])
        if e > 0:
            letters(k, dark, F, "VIRTVTIBVS", 0, 20.7, 0.8, -1.3)
            letters(k, dark, F, "MAIORVM", 0, 19.4, 0.8, -1.3)
            for s in (-8.2, -5.2, 5.2, 8.2):
                statue(k, white, F(s, 17.2, 1.2), 3.3, math.pi / 2 * e)
        for i in range(4):
            k.box(white, (8.6 - i * 1.5, 0.7, 4.6), (0, 23.3 + i * 0.7, -4.0), F)
    k.poly(stone, (-9.6, 17.2, -6.4), (9.6, 17.2, -6.4), (9.6, 17.2, 6.4), (-9.6, 17.2, 6.4))
    statue(k, white, (0, 25.6, 2.0), 6.4, math.pi / 2, True)
    for e in (-1, 1):
        statue(k, white, (e * 2.6, 24.6, 2.0), 4.4, math.pi / 2)
        k.pipe(white, [(e * 0.8, 30.4, 2.4), (e * 2.2, 29.8, 2.6)], 0.24, 5)
        G = facing(e * 9.6, 0, e, 0)
        k.poly(stone, G(-6.4, 0), G(6.4, 0), G(6.4, 17), G(-6.4, 17))
        for s in (-3.2, 3.2):
            window(k, white, dark, G, s, 5.4, 0.8, 3.2, 1)
        k.cornice(white, G, -6.6, 6.6, [(0, 16.2), (0.6, 16.7), (0.6, 17.2), (0, 17.3)])
    return k.node("rua-augusta-arch", 4.0, 0.55, 14)


# ------------------------------------------------------------------------ Berlin: the Reichstag and the cathedral
def arched(k, trim, pane, F, s, y0, y1, w, t=0.28, d=0.0):
    """A tall round-headed window on a wall: its glass, a moulding round it with a keystone, a sill, bars."""
    k.poly(pane, F(s - w, y0, d + 0.05), F(s + w, y0, d + 0.05), *[F(s + w * math.cos(math.pi * i / 8), y1 - w + w * math.sin(math.pi * i / 8), d + 0.05) for i in range(9)])
    q = w + t / 2
    k.pipe(trim, [F(s - q, y0, d + 0.1), F(s - q, y1 - w, d + 0.1)] + [F(s - q * math.cos(math.pi * i / 8), y1 - w + q * math.sin(math.pi * i / 8), d + 0.1) for i in range(1, 8)] + [F(s + q, y1 - w, d + 0.1), F(s + q, y0, d + 0.1)], t, 4, caps=False)
    k.box(trim, (2 * w + 3 * t, t * 1.2, 0.5), (s, y0 - t * 1.2, d + 0.2), F)
    k.box(trim, (t * 1.6, t * 3, 0.5), (s, y1 - t * 0.4, d + 0.2), F)
    k.box(trim, (0.1, y1 - y0 - 0.1, 0.08), (s, y0, d + 0.08), F)
    k.box(trim, (2 * w, 0.12, 0.08), (s, y1 - w * 1.05, d + 0.08), F)


def reichstag():
    # -z is its west front, on the Platz der Republik.
    k = Kit()
    stone, trim, dark, pane = mat("rt_stone", 0xB7AA90, 0.93), mat("rt_trim", 0xC9BDA3, 0.9), mat("rt_dark", 0x33302C, 0.9), mat("rt_pane", 0x3E4C55, 0.18, 0.35)
    glassy, steel, roof = mat("rt_glass", 0xA9C0C8, 0.08, 0.35), mat("rt_steel", 0xDDE2E4, 0.35, 0.5), mat("rt_roof", 0x8F938F, 0.8)
    mirror = mat("rt_mirror", 0xE4EAEC, 0.05, 0.9)

    def side(F, half, n, s0=0.0, giants=False):
        k.poly(stone, F(s0 - half, 0), F(s0 + half, 0), F(s0 + half, 24), F(s0 - half, 24))
        bay = 2 * half / n
        for i in range(n):
            s = s0 - half + (i + 0.5) * bay
            window(k, trim, pane, F, s, 1.6, bay * 0.16, 2.2, 0, 0.02, 0.24)
            arched(k, trim, pane, F, s, 6.9, 13.1, bay * 0.225)
            window(k, trim, pane, F, s, 15.2, bay * 0.17, 3.6, 0, 0.02, 0.3)
        for i in range(n + 1):
            s = s0 - half + i * bay
            if giants:
                k.box(trim, (1.6, 14, 0.7), (s, 6, 0.25), F)
                k.box(trim, (1.9, 1.2, 1.0), (s, 19, 0.35), F)
        for y in range(5):
            ledge(k, trim, F, s0 - half, s0 + half, 0.8 + y, 0.12, 0, 0.12)
        k.cornice(trim, F, s0 - half, s0 + half, [(0, 5.2), (0.4, 5.5), (0.4, 6), (0, 6.1)], False)
        k.cornice(trim, F, s0 - half, s0 + half, [(0, 20.4), (0.5, 20.8), (1.2, 21.6), (1.2, 22.2), (0, 22.3)], False)
        rail(k, trim, F, s0 - half, s0 + half, 23.9, 1.2, 0.1, 1.1)

    # The body, its four corner towers standing forward.
    k.box(stone, (130, 22, 88), (0, 0, 0))
    k.poly(roof, (-66, 24, -45), (66, 24, -45), (66, 24, 45), (-66, 24, 45))
    for e in (-1, 1):
        side(facing(0, e * 44.4, 0, e), 50, 17, giants=True)
        side(facing(e * 65.6, 0, e, 0), 27, 9, giants=True)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * 57.4, b * 35.4
            k.box(stone, (19.6, 23.4, 21.6), (x, 0, z))
            for ax, az in SIDES:
                if ax * a < 0 or az * b < 0:
                    continue
                w, out = (10.9, 10.0) if ax else (10.0, 10.9)
                side(facing(x + ax * out, z + az * out, ax, az), w, 3, giants=True)
            k.box(stone, (14.4, 15.6, 14.4), (x, 23.6, z))
            for ax, az in SIDES:
                G = facing(x + ax * 7.2, z + az * 7.2, ax, az)
                k.arch(stone, facing(x + ax * 7.3, z + az * 7.3, ax, az), -7.3, 7.3, 25, 38, 0, 2.2, 32.4, 27, 1.0, 10, (0.6, 0.3), pane)
                for s in (-5.6, 5.6):
                    flat(k, trim, G, s, 26, 37.4, 1.4, 0.5)
                k.cornice(trim, G, -7.5, 7.5, [(0, 37.4), (0.6, 37.9), (1.2, 38.8), (1.2, 39.4), (0, 39.5)])
                for s in (-6.4, 0, 6.4):
                    person(k, trim, G(s, 39.4, -0.4), 3.2)
            k.box(roof, (13, 1.2, 13), (x, 39.3, z), None, 0.8)
            for i in range(7):
                k.pipe(steel, [(x, 40, z), (x, 47, z)], 0.09, 4) if i == 0 else None
            k.add(mat("rt_flag", 0x1E1E1E, 0.8), [(x, 46.9, z), (x + 3.4, 46.7, z + 0.3), (x + 3.4, 46.0, z + 0.3), (x, 46.2, z)], [(0, 1, 2, 3)], 60)
            k.add(mat("rt_flag2", 0xC8202C, 0.8), [(x, 46.2, z), (x + 3.4, 46.0, z + 0.3), (x + 3.4, 45.3, z + 0.3), (x, 45.5, z)], [(0, 1, 2, 3)], 60)
            k.add(mat("rt_flag3", 0xF0C038, 0.8), [(x, 45.5, z), (x + 3.4, 45.3, z + 0.3), (x + 3.4, 44.6, z + 0.3), (x, 44.8, z)], [(0, 1, 2, 3)], 60)
    # The west porch: wide steps, six great columns, DEM DEUTSCHEN VOLKE, and its pediment.
    F = facing(0, -52.4, 0, -1)
    k.box(stone, (31, 23, 10), (0, 0, -47))
    for i in range(16):
        k.box(trim, (32 + (16 - i) * 0.3, 0.32, 13 - i * 0.62), (0, i * 0.32, 4 - i * 0.31), F)
    k.poly(dark, F(-13.6, 5.4, 0.1), F(13.6, 5.4, 0.1), F(13.6, 18.4, 0.1), F(-13.6, 18.4, 0.1))
    for i in range(6):
        giant(k, trim, F, -13.0 + i * 5.2, 3.0, 5.2, 19, 1.0, 16)
        if i < 5:
            k.box(pane, (2.6, 8.6, 0.2), (-10.4 + i * 5.2, 5.4, 0.2), F)
            k.box(trim, (3.4, 0.7, 0.5), (-10.4 + i * 5.2, 14, 0.2), F)
    k.box(trim, (30.4, 2.8, 5), (0, 19, 1.9), F)
    letters(k, dark, F, "DEM DEUTSCHEN VOLKE", 0, 19.8, 1.35, 4.5)
    k.cornice(trim, F, -15.6, 15.6, [(4.4, 21.6), (5.4, 22.2), (5.4, 22.8), (0, 22.9)])
    temple_front(k, stone, trim, facing(0, -56.6, 0, -1), 15.2, 22.8, 6.2, 5, 1.0)
    for e in (-1, 1):
        k.poly(roof, (e * 16, 22.9, -57), (0, 29.6, -57), (0, 29.6, -30), (e * 16, 22.9, -30))
    # A turret at each end of the pediment, a stone crown on it.
    for e in (-1, 1):
        x, z = e * 17.6, -53.4
        k.box(stone, (4.4, 23.6, 5.0), (x, 0, z))
        k.box(stone, (4.0, 7.4, 4.0), (x, 23.4, z))
        for ax, az in SIDES:
            G = facing(x + ax * 2.0, z + az * 2.0, ax, az)
            k.cornice(trim, G, -2.4, 2.4, [(0, 24.2), (0.4, 24.5), (0.4, 25.0), (0, 25.1)])
            k.cornice(trim, G, -2.7, 2.7, [(0, 30.0), (0.7, 30.5), (0.7, 31.1), (0, 31.2)])
            for q in (-1.5, 1.5):
                flat(k, trim, G, q, 25.0, 30.0, 0.7, 0.3)
            k.poly(dark, *[G(q, y, 0.05) for q, y in ((-0.7, 25.6), (0.7, 25.6), (0.7, 28.4), (0, 29.2), (-0.7, 28.4))])
            k.ball(trim, 0.55, (x + ax * 1.9 + az * 1.9, 31.8, z + az * 1.9 - ax * 1.9), segs=6, rings=5)
        k.turned(trim, [(1.9, 31.0), (1.5, 32.0), (1.7, 33.0), (2.1, 33.6), (1.9, 34.0), (1.1, 34.9), (0.4, 35.6), (0.5, 36.1), (0.05, 36.6)], 12, (x, 0, z), angle=40)
    # The glass dome: ribs and rings, two ramps winding up it, the cone of mirrors inside.
    r, y0, h = 19.6, 25.2, 23.0
    k.box(stone, (42, 2.6, 42), (0, 23.4, 0))
    k.turned(steel, [(r + 0.6, 25), (r + 0.6, 26), (r, 26.2)], 48, (0, 0, 0), angle=30)
    P = lambda t, a, q=1.0: (math.cos(a) * r * math.cos(t) ** 0.8 * q, y0 + h * math.sin(t), math.sin(a) * r * math.cos(t) ** 0.8 * q)  # noqa: E731
    top = math.pi / 2 * 0.86
    k.grid(glassy, [[P(top * i / 17, TAU * j / 48, 0.985) for j in range(48)] for i in range(18)], True, 50)
    for j in range(24):
        k.pipe(steel, [P(top * i / 10, TAU * j / 24) for i in range(11)], 0.2, 4, caps=False)
    for i in range(1, 18):
        t = top * i / 17
        q, y = math.cos(t) ** 0.8 * r, y0 + h * math.sin(t)
        k.turned(steel, [(q - 0.05, y - 0.12), (q + 0.42, y - 0.06), (q + 0.42, y + 0.06), (q - 0.05, y + 0.1)], 48, (0, 0, 0), angle=20)
    q = r * math.cos(top) ** 0.8
    k.turned(steel, [(q, y0 + h * math.sin(top) - 0.2), (q + 0.7, y0 + h * math.sin(top)), (q + 0.7, y0 + h * math.sin(top) + 0.5), (q - 0.6, y0 + h * math.sin(top) + 0.5)], 40, (0, 0, 0), angle=30)
    k.turned(mirror, [(1.4, 25.4), (2.2, 34), (4.6, 41), (6.4, 44.5)], 24, (0, 0, 0), angle=10)
    return k.node("reichstag", 7.0, 0.55, 8)


def berliner_dom():
    # -x is its front, on the Lustgarten.
    k = Kit()
    stone, trim, dark, copper, gold = mat("bd_stone", 0xA59B88, 0.94), mat("bd_trim", 0xB9AF9B, 0.91), mat("bd_dark", 0x2C2F33, 0.35, 0.25), mat("bd_copper", 0x6FA392, 0.6, 0.15), mat("bd_gold", 0xDDB140, 0.3, 0.5)
    k.box(stone, (62, 26, 58), (0, 0, -2))
    k.box(stone, (30, 26, 72), (-6, 0, 0))

    def side(F, half, n, y1=26.0, columns=True):
        k.poly(stone, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            window(k, trim, dark, F, s, 3, bay * 0.2, 4.4, 0)
            window(k, trim, dark, F, s, 10.6, bay * 0.21, 7.4, 2 if i % 2 else 1)
        for i in range(n + 1):
            if columns:
                flat(k, trim, F, -half + i * bay, 8.4, 21.6, 1.3, 0.6)
        for y in (7.4, 21.6):
            k.cornice(trim, F, -half, half, [(0, y), (0.6, y + 0.4), (0.9, y + 1.2), (0.9, y + 1.8), (0, y + 1.9)], False)
        rail(k, trim, F, -half, half, y1, 1.4, 0.1, 0.9)

    side(facing(31, -2, 1, 0), 29, 8)
    for e in (-1, 1):
        side(facing(4, -2 + e * 29.1, 0, e), 27, 7)
    # The front: a great arch in the middle, a row of columns to each side of it, two towers.
    F = facing(-32, -1, -1, 0)
    k.poly(stone, F(-29, 0), F(29, 0), F(29, 26), F(-29, 26))
    k.arch(trim, facing(-35.4, -1, -1, 0), -8.6, 8.6, 0, 30, 0, 5.4, 16.6, 0, 3.6, 18, (1.2, 0.5), dark)
    # (Its block, open where the arch is; at the back of it a mosaic on gold over a bronze door between columns.)
    k.box(stone, (4.7, 7.6, 17.0), (-32.75, 22.4, -1))
    for e in (-1, 1):
        k.box(stone, (4.7, 22.6, 2.5), (-32.75, 0, -1 + e * 7.25))
    G = facing(-32.0, -1, -1, 0)
    mosaic, robe, door = mat("bd_mosaic", 0xC9A04A, 0.5, 0.2), mat("bd_robe", 0x4A5F86, 0.7), mat("bd_door", 0x5B4A38, 0.55, 0.3)
    k.poly(mosaic, *[G(5.2 * math.cos(math.pi * i / 16), 16.2 + 5.2 * math.sin(math.pi * i / 16), 0.1) for i in range(17)])
    for s, y, w, h, m in ((0, 16.6, 1.0, 3.9, trim), (-1.9, 16.5, 0.8, 2.6, robe), (1.9, 16.5, 0.8, 2.6, robe), (-3.4, 16.4, 0.7, 1.7, trim), (3.4, 16.4, 0.7, 1.7, trim)):
        k.poly(m, G(s - w, y, 0.16), G(s + w, y, 0.16), G(s + w * 0.6, y + h * 0.78, 0.16), G(s - w * 0.6, y + h * 0.78, 0.16))
        k.poly(m, *[G(s + w * 0.42 * math.cos(TAU * i / 8), y + h * 0.9 + w * 0.42 * math.sin(TAU * i / 8), 0.18) for i in range(8)])
    k.box(trim, (10.8, 1.2, 0.8), (0, 15.0, 0.4), G)
    k.box(trim, (6.4, 11.4, 0.4), (0, 2.8, 0.2), G)
    k.poly(door, G(-2.2, 2.8, 0.44), G(2.2, 2.8, 0.44), G(2.2, 11.6, 0.44), G(-2.2, 11.6, 0.44))
    k.box(trim, (0.16, 8.8, 0.1), (0, 2.8, 0.46), G)
    gable(k, trim, G, 0, 12.6, 3.4, 1.6, 0.7)
    for e in (-1, 1):
        for s in (6.9, ):
            giant(k, trim, facing(-35.4, -1, -1, 0), e * s, 0.9, 7.4, 20.4, 0.8, 14)
        for i in range(4):
            giant(k, trim, F, e * (10.4 + i * 3.4), 2.6, 7.4, 20.4, 0.72, 12)
            k.poly(dark, *[F(e * (12.1 + i * 3.4) + a, b, 0.06) for a, b in ((-0.9, 8.6), (0.9, 8.6), (0.9, 17), (-0.9, 17))])
        k.box(trim, (13.6, 7.2, 4.4), (e * 15.6, 0, 1.8), F)
        k.box(trim, (13.6, 2.2, 4.4), (e * 15.6, 20.4, 1.8), F)
        k.cornice(trim, F, min(e * 9, e * 22.4), max(e * 9, e * 22.4), [(3.8, 22.4), (4.8, 23), (4.8, 23.6), (0, 23.7)])
        for i in range(4):
            person(k, trim, F(e * (10.4 + i * 3.4), 23.6, 3.0), 3.2)
    G = facing(-35.4, -1, -1, 0)
    k.cornice(trim, G, -9, 9, [(0, 28.8), (0.6, 29.2), (1.2, 30), (1.2, 30.6), (0, 30.7)])
    k.box(stone, (12, 5, 4), (0, 30.4, -2.4), G)
    k.box(trim, (10.4, 3.4, 0.3), (0, 31.2, -0.5), G)
    k.box(stone, (9.4, 2.6, 0.1), (0, 31.6, -0.32), G)
    k.cornice(trim, facing(-34.8, -1, -1, 0), -6, 6, [(0, 34.6), (0.5, 34.9), (0.5, 35.5), (0, 35.6)])
    for e in (-1, 1):
        statue(k, copper, G(e * 4.6, 35.4, -2.2), 3.6, math.pi)
    statue(k, copper, G(0, 35.4, -2.2), 5.0, math.pi)
    for i in range(12):
        k.box(trim, (36 - i * 0.3, 0.24, 9 - i * 0.7), (0, i * 0.24, 4.6 - i * 0.35), facing(-32, -1, -1, 0))
    # Four corner towers, the two at the front with tall lanterns.
    for x, z, r, y1, tall in ((-28, -34.4, 6.6, 45, 14), (-25, 32, 6.6, 45, 14), (27, -32, 4.6, 33, 8), (29, 24.6, 4.6, 33, 8)):
        k.box(stone, (2 * r + 2, 28, 2 * r + 2), (x, 0, z))
        for ax, az in SIDES:
            H = facing(x + ax * (r + 1), z + az * (r + 1), ax, az)
            window(k, trim, dark, H, 0, 10, 1.4, 7.4, 1)
            window(k, trim, dark, H, 0, 2.6, 1.2, 4, 0)
            for s in (-r * 0.8, r * 0.8):
                flat(k, trim, H, s, 8.4, 25, 1.3, 0.6)
            k.cornice(trim, H, -r - 1.2, r + 1.2, [(0, 26.4), (0.6, 26.8), (1.1, 27.6), (1.1, 28.2), (0, 28.3)])
        drum = y1 - 28
        for i in range(8):
            H = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            h = r * math.sin(math.pi / 8)
            k.arch(stone, H, -h, h, 28, y1, 0, h * 0.5, 28 + drum * 0.62, 28 + drum * 0.16, 0.8, 8, (0.3, 0.16), dark)
            J = around(TAU * (i + 0.5) / 8, r, 0, x, z)
            k.column(trim, J, 0, 0.3, 28 + drum * 0.1, y1 - 0.8, 0.5, 8)
        k.turned(trim, [(r, y1 - 0.6), (r * 1.16, y1), (r * 1.16, y1 + 0.7), (r, y1 + 0.8)], 24, (x, 0, z), angle=30)
        curve = [(r * math.cos(t) + 0.01, y1 + 0.8 + tall * 0.5 * math.sin(t)) for t in [math.pi / 2 * 0.86 * i / 7 for i in range(8)]]
        k.turned(copper, curve, 24, (x, 0, z))
        for i in range(8):
            a = TAU * i / 8
            k.pipe(gold if i % 2 else copper, [(x + math.cos(a) * q, y + 0.05, z + math.sin(a) * q) for q, y in curve[::2] + curve[-1:]], 0.14, 4)
        y = curve[-1][1]
        k.turned(trim, [(r * 0.24, y - 0.4), (r * 0.24, y + tall * 0.2), (r * 0.32, y + tall * 0.22)], 8, (x, 0, z))
        k.turned(copper, [(r * 0.32, y + tall * 0.22), (r * 0.2, y + tall * 0.36), (0.1, y + tall * 0.44)], 10, (x, 0, z))
        k.ball(gold, 0.4, (x, y + tall * 0.46, z), segs=8, rings=6)
        k.box(gold, (0.14, 2.0, 0.14), (x, y + tall * 0.46, z))
        k.box(gold, (0.14, 0.14, 1.0), (x, y + tall * 0.46 + 1.3, z))
    # The dome.
    x, z = 6.5, -3
    k.turned(stone, [(23, 26), (23, 31), (21.4, 31.4)], 32, (x, 0, z), angle=30)
    k.turned(stone, [(18.4, 31), (18.4, 50)], 16, (x, 0, z), turn=math.pi / 16, angle=20)
    for i in range(16):
        H = around(TAU * i / 16, 18.4 * math.cos(math.pi / 16), 0, x, z)
        h = 18.4 * math.sin(math.pi / 16)
        window(k, trim, dark, H, 0, 35, 1.35, 8.4, 2, 0.04)
        for s in (-h + 0.5, h - 0.5):
            giant(k, trim, H, s, 0.7, 33, 47, 0.62, 8)
        k.box(trim, (2 * h + 0.6, 1.6, 1.8), (0, 47, 0.5), H)
        k.cornice(trim, H, -h - 0.2, h + 0.2, [(0, 48.4), (1.6, 48.8), (2.0, 49.6), (2.0, 50.2), (0, 50.3)], False)
        person(k, trim, around(TAU * (i + 0.5) / 16, 19.4, 0, x, z)(0, 50.2, 0), 2.6)
    curve = [(18.0 * math.cos(t) ** 0.92 + 0.01, 50.2 + 23.5 * math.sin(t)) for t in [math.pi / 2 * 0.86 * i / 10 for i in range(11)]]
    k.turned(copper, curve, 48, (x, 0, z))
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(copper, [(x + math.cos(a) * (q + 0.1), y, z + math.sin(a) * (q + 0.1)) for q, y in curve[::2]], 0.42, 5)
        if i % 2 == 0:
            q, y = curve[4]
            H = around(TAU * i / 16, q, 0, x, z)
            k.box(copper, (2.4, 3.4, 2.2), (0, y - 1.6, -0.2), H)
            k.poly(dark, *disc(H, 0.9, 0.95, 0, y + 0.2, 12))
    q, y = curve[-1]
    k.turned(gold, [(q, y - 0.3), (q + 0.5, y + 0.2), (q + 0.5, y + 0.7), (q - 0.6, y + 0.8)], 24, (x, 0, z), angle=30)
    k.turned(trim, [(q - 0.8, y + 0.4), (q - 0.8, y + 7.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        light(k, dark, around(TAU * i / 8, (q - 0.8) * math.cos(math.pi / 8), 0, x, z), 0, y + 1.4, y + 6.4, 0.75, 0.14, dark, trim, 0.2)
        k.column(trim, around(TAU * (i + 0.5) / 8, q - 0.6, 0, x, z), 0, 0.2, y + 0.8, y + 7.4, 0.3, 7)
    k.turned(copper, [(q - 0.2, y + 7.4), (q, y + 8), (q * 0.86, y + 10), (q * 0.4, y + 12.4), (0.3, y + 14)], 20, (x, 0, z))
    k.ball(gold, 1.0, (x, y + 14.8, z), segs=12, rings=8)
    k.box(gold, (0.34, 5.6, 0.34), (x, y + 15.4, z))
    k.box(gold, (0.34, 0.34, 3.0), (x, y + 18.8, z))
    return k.node("berliner-dom", 7.0, 0.5, 10)


# ------------------------------------------------------------------------ Barcelona: Gaudi's two houses, and Columbus
def casa_batllo():
    # +x is its front, on the Passeig de Gracia. Behind it the house is plain.
    k = Kit()
    bone, cream, dark, iron = mat("ct_bone", 0xDED2B4, 0.8), mat("ct_cream", 0xEDE4CC, 0.75), mat("ct_dark", 0x2A3338, 0.2, 0.3), mat("ct_iron", 0xE8DFC2, 0.6)
    wood, plain = mat("ct_wood", 0x6B4A30, 0.7), mat("ct_plain", 0xCFC3A6, 0.92)
    shards = [mat("ct_sea", 0x7FA8A0, 0.35), mat("ct_sky", 0x8FB4C4, 0.35), mat("ct_sand", 0xCDBE97, 0.4), mat("ct_moss", 0x7E9A74, 0.35), mat("ct_violet", 0x9A93B4, 0.35), mat("ct_rust", 0xB98463, 0.4), mat("ct_white", 0xDCE2D6, 0.35)]
    scales = [mat("ct_s1", 0x3F7F7A, 0.28, 0.15), mat("ct_s2", 0x4F9A72, 0.28, 0.15), mat("ct_s3", 0x6C8FB4, 0.28, 0.15), mat("ct_s4", 0xA8637E, 0.28, 0.15), mat("ct_s5", 0xC98A4E, 0.28, 0.15)]
    red, white, gold = mat("ct_red", 0xA8483A, 0.4), mat("ct_mosaic", 0xEFEBDD, 0.4), mat("ct_gold", 0xD8AE42, 0.35, 0.4)
    rnd = random.Random(3)
    F = facing(24.6, 0, 1, 0)
    w = 7.25
    k.box(plain, (50, 23, 14.4), (-1, 0, 0))
    k.box(plain, (18, 4, 14), (10, 23, 0))

    def roof(s):
        # (The top edge: a wave that rises to the dragon's back.)
        return 24.4 + 2.6 * math.exp(-((s - 1.6) / 3.4) ** 2) + 0.5 * math.sin(s * 0.9)

    # The wall in broken tile: bluer up, sandier down, a little in and out of true.
    nx, y0 = 29, 9.6
    at = lambda s, y: F(s, y, 0.28 * math.sin(s * 0.9 + y * 0.32) * math.cos(y * 0.5 - s * 0.3) + 0.3)  # noqa: E731
    ny = 30
    for j in range(ny):
        for i in range(nx):
            s0, s1 = mix(-w, w, i / nx), mix(-w, w, (i + 1) / nx)
            q = [(s0, mix(y0, roof(s0), j / ny)), (s1, mix(y0, roof(s1), j / ny)), (s1, mix(y0, roof(s1), (j + 1) / ny)), (s0, mix(y0, roof(s0), (j + 1) / ny))]
            t = j / ny + rnd.uniform(-0.25, 0.25)
            k.add(shards[rnd.choice((2, 6, 5, 2) if t < 0.3 else (0, 1, 3, 6) if t < 0.75 else (1, 0, 4, 3))], [at(*p) for p in q], [(0, 1, 2, 3)], 60)
    # Three floors of windows, a balcony like a mask to each.
    for y, cols in ((10.6, (-5.2, 5.2)), (14.4, (-5.2, -1.75, 1.75, 5.2)), (18.2, (-5.2, -1.75, 1.75, 5.2)), (21.8, (-3.4, 0.4))):
        for s in cols:
            h = 2.5 if y < 21 else 1.9
            k.box(cream, (1.9, h + 0.4, 0.5), (s, y - 0.1, 0.44), F)
            k.poly(dark, F(s - 0.72, y + 0.1, 0.72), F(s + 0.72, y + 0.1, 0.72), F(s + 0.72, y + h - 0.2, 0.72), F(s - 0.72, y + h - 0.2, 0.72))
            k.box(wood, (0.1, h - 0.3, 0.08), (s, y + 0.1, 0.72), F)
            # (The mask: a shell for its foot, its rail bowed out, two eyes in it.)
            n = 10
            ring = lambda r, d, yy: [F(s + math.cos(math.pi * i / n) * r, yy, 0.6 + math.sin(math.pi * i / n) * d) for i in range(n + 1)]  # noqa: E731, B023
            k.grid(iron, [ring(0.5, 0.25, y - 0.7), ring(1.15, 0.85, y - 0.1), ring(1.22, 0.95, y + 0.1), ring(1.22, 0.92, y + 0.34), ring(1.1, 0.8, y + 0.36)], angle=50)
            k.grid(iron, [ring(1.14, 0.86, y + 0.78), ring(1.24, 0.96, y + 1.1), ring(1.14, 0.86, y + 1.14)], angle=50)
            for i in (0, 2, 5, 8, 10):
                p, q = ring(1.2, 0.92, y + 0.3)[i], ring(1.2, 0.92, y + 0.9)[i]
                k.pipe(iron, [p, q], 0.14 if i in (0, 5, 10) else 0.09, 4)
    # The noble floor: bones for columns, great lazy windows like yawning mouths.
    G = facing(25.4, 0, 1, 0)
    k.poly(dark, G(-w + 0.3, 4.8, -0.5), G(w - 0.3, 4.8, -0.5), G(w - 0.3, 10, -0.5), G(-w + 0.3, 10, -0.5))
    for y, r, m in ((4.6, 0.55, bone), (9.9, 0.55, bone)):
        k.pipe(m, [G(s, y + 0.25 * math.sin(s * 1.1), 0.5 + 0.7 * math.cos(s / w * 1.3)) for s in [mix(-w, w, i / 20) for i in range(21)]], r, 8)
    for s in (-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6):
        d = 0.5 + 0.7 * math.cos(s / w * 1.3)
        k.pipe(bone, [G(s, 4.8, d), G(s, 5.6, d), G(s, 6.8, d), G(s, 7.3, d), G(s, 7.8, d), G(s, 9.2, d), G(s, 9.9, d)], [0.44, 0.2, 0.17, 0.27, 0.17, 0.2, 0.46], 8)
    for i in range(8):
        s = -6.2 + i * 1.77
        k.box(wood, (0.08, 4.6, 0.1), (s, 5.0, 0.3), G)
    k.pipe(wood, [G(s, 8.2, 0.34 + 0.6 * math.cos(s / w * 1.3)) for s in [mix(-w + 0.4, w - 0.4, i / 12) for i in range(13)]], 0.08, 4)
    k.poly(bone, G(-w, 3.6, 0), G(w, 3.6, 0), G(w, 4.6, 0), G(-w, 4.6, 0))
    k.poly(bone, G(-w, 9.8, -0.6), G(w, 9.8, -0.6), G(w, 10.6, -0.7), G(-w, 10.6, -0.7))
    # The street: arches between legs like an elephant's.
    n = 5
    for i in range(n):
        s = -w + (i + 0.5) * 2 * w / n
        k.arch(bone, G, s - w / n, s + w / n, 0, 4.4, s, w / n * 0.78, 2.6, 0, 1.2, 8, (0.16, 0.2), dark, rise=0.9)
    for i in range(n + 1):
        s = -w + i * 2 * w / n
        k.pipe(bone, [G(s, 0, 0.1), G(s, 1.2, 0.1), G(s, 3.0, 0.2), G(s, 4.5, 0.6)], [0.5, 0.34, 0.36, 0.66], 8)
    # The dragon's back: scales of glazed tile, a spine of fat round tiles, and the tower with its four-armed cross.
    deep = 5.0
    ridge = lambda s: roof(s) + 1.9 + 0.9 * math.exp(-((s - 1.8) / 3.0) ** 2)  # noqa: E731
    P = lambda s, v: F(s, mix(roof(s) - 0.2, ridge(s), math.sin(v * math.pi / 2)), 0.5 - deep * 0.6 * v * v)  # noqa: E731
    nu, nv = 24, 9
    for i in range(nu):
        for j in range(nv):
            s0, s1 = mix(-w * 0.62, w, i / nu), mix(-w * 0.62, w, (i + 1) / nu)
            o = 0.5 * (s1 - s0) if j % 2 else 0
            v0, v1 = j / nv, (j + 1.35) / nv
            t = i / nu * 4.2 + rnd.uniform(-0.5, 0.5)
            m = scales[max(0, min(4, int(t)))]
            a, b = min(w, s0 + o), min(w, s1 + o)
            if b - a < 0.05:
                continue
            c = (a + b) / 2
            up = lambda p, h: (p[0] + h, p[1] + h * 0.6, p[2])  # noqa: E731
            k.add(m, [P(a, min(1, v1)), P(b, min(1, v1)), up(P(b, v0 + 0.05), 0.08), up(P(c, max(0, v0 - 0.03)), 0.16), up(P(a, v0 + 0.05), 0.08)], [(0, 1, 2, 3, 4)], 30)
    back = lambda s: F(s, roof(s) - 0.4, -deep)  # noqa: E731
    S = [mix(-w * 0.62, w, i / 24) for i in range(25)]
    k.grid(scales[0], [[P(s, 1) for s in S], [back(s) for s in S]], angle=50)
    for i in range(17):
        s = mix(-w * 0.6, w - 0.3, i / 16)
        p = P(s, 1)
        k.ball([scales[4], scales[3], scales[1], scales[2]][i % 4], 0.42, (p[0], p[1] + 0.08, p[2]), (1.1, 0.9, 1.15), 8, 6)
    s = -w * 0.74
    c = F(s, 0, -0.9)
    k.turned(white, [(1.35, 22.4), (1.35, 26.4), (1.5, 27.2), (1.2, 29), (0.95, 30.2), (1.15, 31), (0.6, 32.2)], 16, c, angle=50)
    k.turned(gold, [(1.38, 28), (1.3, 28.6)], 16, c)
    k.turned(red, [(1.4, 25), (1.42, 25.5)], 16, c)
    k.turned(white, [(0.55, 32), (0.7, 32.8), (0.4, 33.6), (0.6, 34.4), (0.05, 35.8)], 10, c)
    for ax, az in SIDES:
        k.pipe(white, [(c[0] + ax * q, 33.4, c[2] + az * q) for q in (0.2, 0.9, 1.5)], [0.4, 0.3, 0.5], 7)
    # (Its stepped neighbour's side: a small terrace by the tower.)
    k.poly(cream, F(-w, 23.4, 0.3), F(-w * 0.6, 24.2, 0.3), F(-w * 0.6, 24.2, -4), F(-w, 23.4, -4))
    for i, (x, z) in enumerate(((-6, -3), (-6, 1), (-6, 4), (4, -4), (4, 3))):
        k.turned(shards[i % 7], [(0.5, 23), (0.42, 26.4), (0.62, 26.8), (0.1, 28.2)], 8, (x, 0, z), angle=60)
    return k.node("casa-batllo", 3.0, 0.55, 14)


def casa_mila():
    # +z is the Carrer de Provenca's side, -x the Passeig de Gracia's, a round corner between them.
    k = Kit()
    stone, pale, dark, iron = mat("cm_stone", 0xD8CDB6, 0.92), mat("cm_pale", 0xE6DDC9, 0.88), mat("cm_dark", 0x2E3438, 0.35, 0.2), mat("cm_iron", 0x2B2A2C, 0.6, 0.3)
    white, sand, tile = mat("cm_white", 0xEFEADD, 0.7), mat("cm_sand", 0xCBB893, 0.9), mat("cm_tile", 0xB08A62, 0.9)
    # The street's line, bay after bay of waves.
    base = [(29, 14.8), (23.5, 15.6), (17.5, 15.0), (11, 15.8), (4.5, 14.8), (-2, 15.6), (-9, 15.4), (-15.5, 15.6), (-19.4, 13.4), (-22.4, 9.6), (-26.6, 5.8), (-28.2, 0.6), (-28.0, -6), (-28.4, -12), (-28.2, -17.4)]

    def smooth(pts, per=7):
        out = []
        for i in range(len(pts) - 1):
            p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
            for j in range(per):
                t = j / per
                out.append(tuple(0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
        return out + [pts[-1]]

    line = smooth(base)
    n = len(line)
    norm = []
    for i in range(n):
        a, b = line[max(0, i - 1)], line[min(n - 1, i + 1)]
        d = math.dist(a, b)
        norm.append(((b[1] - a[1]) / d * 1.0, -(b[0] - a[0]) / d))
    # (Outwards: away from the block's middle.)
    norm = [(-x, -z) if (x * line[i][0] + z * line[i][1]) < 0 else (x, z) for i, (x, z) in enumerate(norm)]
    run = [0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1] + math.dist(a, b))

    def P(i, y, d):
        return (line[i][0] + norm[i][0] * d, y, line[i][1] + norm[i][1] * d)

    swell = lambda i, f: 0.75 * math.sin(run[i] * 0.62 + f * 1.9) + 0.35 * math.sin(run[i] * 1.3 + f * 0.7)  # noqa: E731
    # Six floors: a rolling ledge of stone over each, dark hollows between, its pillars leaning.
    floors = [0, 5.0, 9.2, 12.9, 16.4, 19.7, 22.8]
    k.grid(dark, [[P(i, y, -1.3) for i in range(n)] for y in (0, 23)], angle=60)
    for f in range(6):
        a, b = floors[f], floors[f + 1]
        h = 1.55 if f else 1.7
        prof = [(-1.2, b - h * 0.62), (0.15, b - h * 0.5), (0.75, b - h * 0.12), (0.7, b + h * 0.2), (0.1, b + h * 0.36), (-1.2, b + h * 0.4)]
        k.grid(pale if f % 2 else stone, [[P(i, y + 0.2 * swell(i, f + 2), d + (0.42 + swell(i, f) * 0.5) * (1 if d > -1 else 0)) for i in range(n)] for d, y in prof], angle=60)
        step = 5 if f else 6
        for i in range(2 + (f * 2) % 3, n - 1, step):
            r = 0.95 if f == 0 else 0.62
            k.pipe(stone, [P(i, a - 0.2, 0.0), P(i, a + 1.0, 0.1), P(i, (a + b) / 2, 0.15), P(i, b - h * 0.5, 0.2), P(i, b, 0.1)], [r * 1.35, r * 1.05, r * 0.85, r * 1.1, r * 1.5], 8, squash=1.1)
            if i + step < n:
                m = i + step // 2
                # (A window's frame and its bars, in the hollow.)
                for q in (m - 1, m, m + 1):
                    if q < n:
                        k.pipe(sand, [P(q, a + 0.6, -0.9), P(q, b - 0.9, -0.9)], 0.07, 4, caps=False)
                if f and (i + f) % 2 == 0:
                    # (Balconies like tangled seaweed.)
                    rnd = random.Random(i * 7 + f)
                    ys = a + h * 0.36
                    idx = [q for q in range(i + 1, i + step) if q < n]
                    for u in range(26):
                        p = rnd.choice(idx)
                        o = rnd.uniform(0.75, 1.05) + 0.42
                        p2 = min(n - 1, p + rnd.choice((0, 1, 1)))
                        A, B = P(p, ys + rnd.uniform(0, 0.4), o), P(p2, ys + rnd.uniform(0.7, 1.15), o + rnd.uniform(-0.1, 0.2))
                        M = tuple((x + z) / 2 + rnd.uniform(-0.25, 0.25) for x, z in zip(A, B))
                        k.pipe(iron, [A, M, B], [0.05, 0.1, 0.05], 3, caps=False)
                    k.grid(iron, [[P(q, ys + 1.1 + e, 1.24 + e) for q in idx] for e in (0, 0.1)], angle=60)
    # The attic, set back, in pale stone with small windows; the walk on the roof, and its guards and chimneys.
    inner = [P(i, 0, -2.6) for i in range(n)]
    k.grid(pale, [[(x, y, z) for x, _, z in inner] for y in (22.8, 25.0)] + [[(x * 0.97, 27.4 + 0.5 * math.sin(run[i] * 0.4), z * 0.97) for i, (x, _, z) in enumerate(inner)]], angle=60)
    k.poly(sand, *[(x * 0.97, 27.2, z * 0.97) for x, _, z in inner[::3]], (28, 27.2, -12))
    k.poly(sand, *[P(i, 23.1, 0.6) for i in range(0, n, 2)], (28, 23.1, -12))
    for i in range(3, n - 2, 4):
        F = facing(inner[i][0], inner[i][2], norm[i][0], norm[i][1])
        k.poly(dark, F(-0.4, 24.0, 0.08), F(0.4, 24.0, 0.08), F(0.4, 24.9, 0.06), F(-0.4, 24.9, 0.06))
    k.box(stone, (44, 23, 22), (6, 0, -2))
    k.box(stone, (1, 23, 28), (28.4, 0, 1.2))
    k.box(stone, (53, 22.6, 5), (1.9, 0, -13.6))
    # Stair heads like hooded warriors, white with broken tile, a cross on each; chimneys twisted like helmets.
    for x, z, r, m, cross in ((22, 7, 2.4, white, 1), (3, 9.6, 2.5, sand, 1), (-14, 9, 2.6, white, 1), (-21, -1, 2.4, sand, 1), (12, -6, 2.3, white, 1), (-9, -8, 2.4, white, 1)):
        rows = []
        for j in range(15):
            t = j / 14
            q = r * (1.0 - 0.34 * t + 0.2 * math.sin(t * 6.4)) * (1 - 0.72 * max(0, t - 0.74) / 0.26)
            tw = t * 1.5
            rows.append([(x + math.cos(TAU * i / 20 + tw) * q * (1 + 0.13 * math.cos(TAU * i / 5)), 27 + t * 6.4, z + math.sin(TAU * i / 20 + tw) * q * (1 + 0.13 * math.cos(TAU * i / 5))) for i in range(20)])
        k.grid(m, rows, True, 60, True)
        for ax, az in SIDES:
            k.pipe(m, [(x + ax * p, 34.2, z + az * p) for p in (0, 0.5, 0.95)], [0.3, 0.24, 0.42], 6)
        k.turned(m, [(0.5, 33), (0.34, 33.8), (0.5, 34.6), (0.05, 35.4)], 8, (x, 0, z))
    for i, (x, z) in enumerate(((16, 9), (17.6, 7.6), (-3, 5), (-4.6, 4), (-5, 5.8), (-20, 6), (-22, -9), (-23.4, -7.4), (22, -8), (9, 10.6), (-10, 2))):
        rows = [[(x + math.cos(TAU * a / 8 + t * 2.2) * q, 27 + t * 4.6, z + math.sin(TAU * a / 8 + t * 2.2) * q) for a in range(8)] for t, q in ((0, 0.62), (0.3, 0.5), (0.6, 0.42), (0.7, 0.62), (0.84, 0.7), (0.95, 0.5), (1, 0.1))]
        k.grid(tile if i % 3 else sand, rows, True, 30)
        k.add(dark, [(x + math.cos(1.0 + i) * 0.72 + a, 27 + 3.7 + b, z + math.sin(1.0 + i) * 0.72) for a, b in ((-0.2, 0), (0.2, 0), (0, 0.4))], [(0, 1, 2)], 30)
    return k.node("casa-mila", 4.0, 0.5, 14)


def columbus_monument():
    k = Kit()
    stone, trim, iron, bronze, green = mat("co_stone", 0xB9AF9C, 0.93), mat("co_trim", 0xCFC6B3, 0.9), mat("co_iron", 0x6B5A44, 0.55, 0.4), mat("co_bronze", 0x5A5A48, 0.45, 0.5), mat("co_green", 0x6F8F7C, 0.55, 0.3)
    gold = mat("co_gold", 0xD8AE42, 0.35, 0.5)
    k.turned(stone, [(13.6, 0), (13.6, 0.4), (13.0, 0.4), (13.0, 0.8), (12.4, 0.8), (12.4, 1.2), (9.6, 1.2)], 32, (0, 0, 0), angle=20)
    k.turned(stone, [(9.4, 1.2), (9.4, 5.0), (8.6, 5.2)], 16, (0, 0, 0), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        F = around(a, 9.4 * math.cos(math.pi / 16), 0)
        k.relief(bronze, F, -1.5, 1.5, 1.8, 4.4, 14, 10, lambda u, v: 0.1 + 0.2 * abs(math.sin(u * 3) * math.cos(v * 2)))
        # Eight lions round it, looking out.
        c, s = math.cos(TAU * i / 8), math.sin(TAU * i / 8)
        L = lambda d, y, q=0.0, c=c, s=s: (c * d - s * q, y, s * d + c * q)  # noqa: E731
        k.box(stone, (3.0, 1.6, 1.8), (0, 1.2, 0), around(TAU * i / 8, 11.0, 0))
        k.pipe(bronze, [L(9.8, 3.6), L(11.0, 3.7), L(12.2, 4.1)], [0.5, 0.52, 0.62], 7)
        k.ball(bronze, 0.62, L(12.7, 4.7), (1, 1, 1), 8, 6)
        for q in (-0.35, 0.35):
            for d in (10, 12.1):
                k.pipe(bronze, [L(d, 3.6, q), L(d + 0.2, 2.8, q)], 0.17, 5)
    # The eight-sided middle, four broad buttresses with seated figures, winged Fames above.
    k.turned(stone, [(6.4, 5), (6.4, 6), (5.4, 6.4), (5.4, 13), (6.0, 13.4), (6.0, 14.2), (4.6, 14.4)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(4):
        F = around(TAU * i / 4, 5.0, 0)
        k.box(trim, (2.2, 8, 2.4), (0, 5, 1.2), F)
        k.box(stone, (2.6, 1.8, 3.0), (0, 5, 2.4), F)
        statue(k, trim, F(0, 6.6, 3.0), 3.6, TAU * i / 4)
        statue(k, green, F(0, 14.2, 0.6), 4.0, TAU * i / 4, True)
        G = around(TAU * (i + 0.5) / 4, 5.0, 0)
        k.poly(bronze, *disc(G, 0.95, 0.16, 0, 9.8, 16))
    # The iron column, then its leafy head, a crown, a globe, and him, pointing out to sea.
    k.turned(iron, [(2.7, 14.2), (2.7, 15.6), (2.2, 16.2), (2.3, 17), (1.75, 17.6), (1.7, 24)], 24, (0, 0, 0))
    for y in (17.8, 23.6):
        k.turned(gold, [(1.7, y), (1.95, y + 0.2), (1.95, y + 0.5), (1.7, y + 0.7)], 24, (0, 0, 0), angle=30)
    n = 20
    rows = [[(math.cos(TAU * j / (2 * n)) * q * (1 if j % 2 else 0.9), y, math.sin(TAU * j / (2 * n)) * q * (1 if j % 2 else 0.9)) for j in range(2 * n)] for q, y in ((1.68, 24), (1.55, 33), (1.36, 42.6))]
    k.grid(iron, rows, True, 10)
    k.relief(iron, around(0, 1.7, 0), -0.8, 0.8, 18.8, 23, 8, 16, lambda u, v: 0.1 + 0.16 * abs(math.sin(u * 4) * math.cos(v * 2.4)))
    k.turned(gold, [(1.38, 42.4), (1.6, 42.8), (1.5, 43.2)], 20, (0, 0, 0), angle=30)
    k.turned(iron, [(1.4, 43), (1.6, 44.2), (2.5, 45.8), (2.2, 46), (2.6, 46.6)], 16, (0, 0, 0), angle=50)
    k.box(iron, (4.8, 0.8, 4.8), (0, 46.4, 0))
    k.turned(iron, [(2.0, 47.2), (2.0, 48.4), (2.6, 49.0), (2.6, 49.4), (1.6, 49.4)], 16, (0, 0, 0), angle=30)
    for i in range(10):
        k.pipe(gold, [(math.cos(TAU * i / 10) * 2.5, 49.2, math.sin(TAU * i / 10) * 2.5), (math.cos(TAU * i / 10) * 2.8, 50.2, math.sin(TAU * i / 10) * 2.8)], [0.2, 0.05], 4)
    k.ball(iron, 1.7, (0, 50.6, 0), segs=14, rings=10)
    k.turned(bronze, [(1.1, 51.9), (0.95, 53.4), (0.7, 55), (1.05, 57), (0.86, 57.8), (0.34, 58.1)], 10, (0, 0, 0), (0.8, 1), angle=60)
    k.ball(bronze, 0.55, (0, 58.7, 0), (1, 1.15, 1), 8, 6)
    k.pipe(bronze, [(0.2, 57.6, 0.8), (1.6, 57.8, 1.6), (3.0, 58.2, 2.0)], [0.34, 0.24, 0.1], 5)
    k.pipe(bronze, [(0, 57.4, -0.9), (0.3, 56, -1.3), (0.7, 55, -1.0)], [0.34, 0.26, 0.2], 5)
    return k.node("columbus-monument", 3.0, 0.52, 14)


# ------------------------------------------------------------------------ Milan: the Duomo
def milan_duomo():
    # -z is its front, west; +z its altar's end.
    k = Kit()
    marble, trim, dark, roof, gold = mat("ml_marble", 0xE2D8CE, 0.9), mat("ml_trim", 0xF0E9E0, 0.86), mat("ml_dark", 0x2C3338, 0.3, 0.3), mat("ml_roof", 0xCFC8BF, 0.9), mat("ml_gold", 0xE8BC40, 0.25, 0.6)
    leaf, bronze = mat("ml_leaf", 0x2E3A34, 0.6, 0.3), mat("ml_bronze", 0x4A5A4E, 0.5, 0.4)
    tops = []

    def needle(x, z, y, tall, w=0.9):
        F = facing(x, z, 1, 0)
        spike(k, trim, F, 0, y, 0, w, tall)
        person(k, trim, (x, y + tall * 0.94, z), 2.0, 5)
        tops.append((x, z))

    def bays(F, half, n, y1, needles=11.0, wide=1.7):
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            lancet(k, marble, trim, dark, F, s, 0, y1 - 2.4, bay * 0.2, bay, 1.0, 2)
            k.poly(marble, F(s - bay / 2, y1 - 2.4), F(s + bay / 2, y1 - 2.4), F(s + bay / 2, y1), F(s - bay / 2, y1))
            for q in (-0.3, -0.1, 0.1, 0.3):
                upright(k, trim, F, s + q * bay + (0.12 if abs(q) < 0.2 else 0) * (1 if q > 0 else -1) * bay, 1, y1 - 2.6, 0.16, 0, 0.16) if abs(q) > 0.2 else None
            for j in range(4):
                gable(k, trim, F, s - bay / 2 + (j + 0.5) * bay / 4, y1 - 0.2, bay * 0.11, 2.0, 0.3)
        for i in range(n + 1):
            s = -half + i * bay
            upright(k, marble, F, s, 0, y1 + 2, wide, 0, 2.2)
            for e in (-1, 1):
                upright(k, trim, F, s + e * wide * 0.3, 0, y1 + 1.4, 0.24, 2.2, 2.45)
            for y in (8.5, 17):
                person(k, trim, F(s, y, 2.7), 2.4, 5)
            p = F(s, 0, 1.0)
            needle(p[0], p[2], y1 + 1.6, needles, 1.3)
        ledge(k, trim, F, -half, half, y1 - 2.5, 0.5, 0, 0.4)

    # Five aisles, stepping up to the middle: walls at 24, 34 and 45 m, terraces of marble between.
    for e in (-1, 1):
        G = facing(e * 31, -35, e, 0)
        bays(G, 35, 9, 24)
        G2 = facing(e * 21, -35, e, 0)
        k.poly(marble, G2(-37, 24), G2(37, 24), G2(37, 34), G2(-37, 34))
        G3 = facing(e * 10.4, -35, e, 0)
        k.poly(marble, G3(-37, 34), G3(37, 34), G3(37, 45), G3(-37, 45))
        k.poly(roof, G(-37, 24.4), G(37, 24.4), G2(37, 27.4), G2(-37, 27.4))
        k.poly(roof, G2(-37, 34.2), G2(37, 34.2), G3(37, 38), G3(-37, 38))
        k.poly(roof, (e * 10.4, 45, -72), (e * 10.4, 45, 2), (0, 48.4, 2), (0, 48.4, -72))
        for i in range(10):
            z = -70 + i * 7.78
            for F2, y, s in ((G2, 34, 1.0), (G3, 45, 1.0)):
                p = F2(0, 0, 0.2)
                needle(p[0], z, y - 0.4, 11 if y < 40 else 10, 1.1)
                k.poly(dark, *[F2(q + (z + 35) * (1 if F2(1, 0)[2] > F2(0, 0)[2] else -1) + 3.9, v, 0.06) for q, v in ((-0.9, y - 6.4), (0.9, y - 6.4), (0.9, y - 3), (0, y - 1.9), (-0.9, y - 3))]) if i < 9 else None
            # (Flying buttresses, one over the other.)
            k.pipe(trim, [(e * 31, 27, z), (e * 26, 31, z), (e * 21, 33, z)], 0.36, 4)
            k.pipe(trim, [(e * 21, 38, z), (e * 15.6, 42, z), (e * 10.4, 44, z)], 0.36, 4)
        # The arms, with their own little apses.
        for z, az in ((1, -1), (44, 1)):
            F2 = facing(e * 36, z, 0, az)
            k.poly(marble, F2(-5, 0), F2(5, 0), F2(5, 40), F2(-5, 40))
            lancet(k, marble, trim, dark, facing(e * 36, z + az * 0.1, 0, az), 0, 0, 30, 1.7, 10, 1.0, 2)
        H = facing(e * 41, 22.5, e, 0)
        bays(H, 21.5, 5, 30, 12)
        k.poly(marble, H(-21.5, 30), H(21.5, 30), H(12, 40), H(0, 48), H(-12, 40))
        k.box(marble, (30, 34, 23), (e * 26, 0, 22.5))
        slated(k, roof, min(e * 10, e * 41), max(e * 10, e * 41), 11, 34, 38, 48.4, 0, "x")
        k.box(marble, (31, 24, 42), (e * 25.4, 0, 22.5))
        for z in (1, 11, 34, 44):
            needle(e * 41, z, 30, 14, 1.3)
            needle(e * 26, z, 34, 12, 1.1)
        L = facing(e * 25, 53, 0, 1)
        k.box(marble, (12, 26, 18), (e * 25, 0, 53))
        lancet(k, marble, trim, dark, facing(e * 31.1, 53, e, 0), 0, 0, 26, 1.6, 18, 0.9, 2)
        for x, z in ((31, 45), (31, 62), (20, 62)):
            needle(e * x, z, 26, 12, 1.3)
    k.box(marble, (62, 24, 74), (0, 0, -35))
    k.box(marble, (42, 33.8, 74), (0, 0, -35))
    k.box(marble, (20.8, 45, 137), (0, 0, -3.5))
    slated(k, roof, -10.4, 10.4, 34, 65, 45, 48.4, 4, "z")
    k.box(marble, (40, 24, 28), (0, 0, 50))
    # The altar's end: three vast windows.
    ring = [(-19, 62), (-10.4, 72), (10.4, 72), (19, 62)]
    for p, q in zip(ring, ring[1:]):
        F, half = wall(p, q, (0, 50), 0)
        lancet(k, marble, trim, dark, F, 0, 0, 38, min(4.6, half * 0.62), 2 * half, 1.2, 5)
        for e in (-1, 1):
            upright(k, marble, F, e * half, 0, 40, 2.0, 0, 1.8)
            pt = F(e * half, 0, 0.8)
            needle(pt[0], pt[2], 39, 13, 1.4)
        k.poly(roof, F(-half, 38, 0), F(half, 38, 0), (4 if F(half, 0)[0] > 0 else -4, 45, 58), (-4 if F(-half, 0)[0] < 0 else 4, 45, 58))
    # The front, as a photo has it: a broad gable stepping up to the middle between six great piers, each with two spires;
    # ribs up every bit of wall; five doors under round pediments, a window over each, three traceried ones above those.
    F = facing(0, -76, 0, -1)
    edge = [(-33, 27), (-21, 35), (-11, 45.4), (0, 52), (11, 45.4), (21, 35), (33, 27)]
    k.poly(marble, F(-33, 0), F(33, 0), *[F(q, y) for q, y in reversed(edge)])
    k.poly(marble, F(-33, 0, -4), F(33, 0, -4), *[F(q, y, -4) for q, y in reversed(edge)])
    high = lambda q: next(mix(ya, yb, (q - sa) / (sb - sa)) for (sa, ya), (sb, yb) in zip(edge, edge[1:]) if sa <= q <= sb)  # noqa: E731
    doors = ((0, 2.7, 10.4), (-16.2, 1.8, 7.6), (16.2, 1.8, 7.6), (-27.4, 1.6, 6.8), (27.4, 1.6, 6.8))
    big = ((0, 30.5, 43.5, 3.1), (-16.2, 22.5, 31.5, 1.7), (16.2, 22.5, 31.5, 1.7))

    def pointed(s, y0, y1, w, n):
        """A traceried window laid on the wall: dark glass, its lights, a wheel in its head, three mouldings round it."""
        spring = y1 - w * 1.5
        arch = lambda q, up=0.0: [(s + e * (w + q) * math.cos(math.pi / 2 * i / 6) ** 0.8, spring + (w * 1.5 + up) * math.sin(math.pi / 2 * i / 6)) for e, i in [(-1, i) for i in range(6)] + [(1, 6 - i) for i in range(7)]]  # noqa: E731
        k.poly(dark, F(s + w, y0, 0.08), *[F(q, y, 0.08) for q, y in reversed(arch(0))], F(s - w, y0, 0.08))
        for q, up, t, d in ((0.2, 0.3, 0.3, 0.28), (0.75, 0.9, 0.26, 0.5)):
            k.pipe(trim, [F(s - w - q, y0 - 0.4, d)] + [F(a_, b_, d) for a_, b_ in arch(q, up)] + [F(s + w + q, y0 - 0.4, d)], t, 4, caps=False)
        for i in range(1, n):
            q = s - w + 2 * w * i / n
            k.box(trim, (0.2, spring - y0, 0.22), (q, y0, 0.2), F)
        for i in range(n):
            q = s - w + 2 * w * (i + 0.5) / n
            k.pipe(trim, [F(q + g * w / n, spring - 0.1 + v, 0.24) for g, v in ((-1, 0), (0, w / n * 1.5), (1, 0))], 0.11, 3, caps=False)
        for g, v, o in ((0, 0.62, 0.36), (-0.42, 0.22, 0.2), (0.42, 0.22, 0.2)):
            k.pipe(trim, [F(s + g * w + math.cos(TAU * i / 10) * w * o, spring + v * w + math.sin(TAU * i / 10) * w * o, 0.24) for i in range(11)], 0.12, 4, caps=False)
        k.box(trim, (2 * w + 3.0, 0.7, 1.2), (s, y0 - 1.0, 0.5), F)
        gable(k, trim, F, s, y1 + 0.6, w * 0.7, w * 1.1, 0.5)

    for s, w, y in doors:
        # (A door: two bronze leaves, a pilaster each side, a carved stone over it, a round pediment.)
        k.box(trim, (2 * w + 3.0, 0.9, 1.7), (s, 0, 0.6), F)
        k.poly(leaf, F(s - w, 0.5, 0.5), F(s + w, 0.5, 0.5), F(s + w, y, 0.5), F(s - w, y, 0.5))
        for e in (-1, 1):
            for j in range(4):
                k.box(bronze, (w * 0.72, (y - 1.6) / 4 - 0.25, 0.14), (s + e * w * 0.48, 0.9 + j * (y - 1.2) / 4, 0.55), F)
            k.box(trim, (0.9, y - 0.6, 1.4), (s + e * (w + 0.75), 0.6, 0.7), F)
            k.box(trim, (1.3, 0.8, 1.8), (s + e * (w + 0.75), y, 0.8), F)
        k.box(trim, (2 * w, 0.5, 0.9), (s, y, 0.45), F)
        q, base = w + 1.6, y + 0.8
        arc = [(s + q * math.cos(math.pi * i / 10), base + q * 0.62 * math.sin(math.pi * i / 10)) for i in range(11)]
        k.poly(marble, *[F(a_, b_, 0.7) for a_, b_ in arc])
        k.pipe(trim, [F(a_, b_, 1.2) for a_, b_ in arc], 0.42, 4)
        k.box(trim, (2 * q + 0.8, 0.5, 1.9), (s, base - 0.4, 0.8), F)
        for e in (-0.42, 0, 0.42):
            person(k, trim, F(s + e * q, base, 1.0), (2.6 if e == 0 else 1.9) * q / 4.3, 8)
        # The window over it.
        y2 = base + q * 0.62 + 2.6
        k.box(trim, (2 * w + 1.7, 0.6, 1.4), (s, y2 - 0.9, 0.5), F)
        window(k, trim, dark, F, s, y2, w * 0.72, w * 2.2 if s else 6.0, 1 if s else 2, 0.05, 0.55)
        for e in (-1, 1):
            k.box(trim, (0.5, w * 2.2 if s else 6.0, 0.7), (s + e * (w * 0.72 + 1.0), y2, 0.35), F)
    for s, y0, y1, w in big:
        pointed(s, y0, y1, w, 4 if s == 0 else 3)
    # (Ribs up the wall wherever there's no window, a small pointed head to each pair, a band across every few metres.)
    q = -31.4
    while q < 31.5:
        top = high(q) - 1.4
        lo = 1.0
        for s, w, y in doors:
            if abs(q - s) < w + 2.0:
                lo = max(lo, y + (w + 1.6) * 0.62 + 2.6 + (w * 2.2 if s else 6.0) + (2.6 if s else 3.4))
        spans = [[lo, top]]
        for s, y0, y1, w in big:
            if abs(q - s) < w + 1.2:
                spans = [[lo, y0 - 1.2], [y1 + (1.6 if abs(q - s) > w * 0.6 else 3.6), top]]
        if min(abs(q - g) for g in (-33, -21.6, -11, 11, 21.6, 33)) > 1.9:
            for a_, b_ in spans:
                if b_ - a_ > 1.4:
                    upright(k, trim, F, q, a_, b_, 0.22, 0, 0.32)
                    gable(k, trim, F, q + 0.5, b_ - 0.2, 0.5, 1.1, 0.3)
        q += 1.02
    for (sa, ya), (sb, yb) in zip(edge, edge[1:]):
        k.add(roof, [F(sa, ya, 0), F(sb, yb, 0), F(sb, yb, -4), F(sa, ya, -4)], [(0, 1, 2, 3)], 20)
        k.pipe(trim, [F(sa, ya, 0.4), F(sb, yb, 0.4)], 0.42, 4)
        for j in range(7):
            t = (j + 0.5) / 7
            s, y = mix(sa, sb, t), mix(ya, yb, t)
            gable(k, trim, F, s, y - 0.2, abs(sb - sa) / 15, 2.7, 0.3)
            spike(k, trim, F, mix(sa, sb, j / 7), mix(ya, yb, j / 7) - 0.2, 0, 0.42, 4.6)
    for i, (s, y) in enumerate(((-33, 28), (-21.6, 35), (-11, 45), (11, 45), (21.6, 35), (33, 28))):
        wide = 4.4 if i in (0, 5) else 3.4
        upright(k, marble, F, s, 0, y + 1.4, wide, 0, 2.6)
        # (Its foot: a plinth, a relief with figures, a moulding.)
        k.box(trim, (wide + 0.7, 1.1, 3.4), (s, 0, 1.5), F)
        k.box(marble, (wide + 0.3, 5.0, 3.1), (s, 1.1, 1.4), F)
        k.box(trim, (wide + 0.8, 0.6, 3.5), (s, 6.1, 1.5), F)
        for e in (-1, 1):
            person(k, trim, F(s + e * wide * 0.27, 1.8, 3.1), 3.4, 8)
        for j in range(4):
            upright(k, trim, F, s + (j - 1.5) * wide * 0.3, 6.6, y + 1.0, 0.24, 2.6, 2.95)
        for h in (8.6, 15.4, 22.2, 29.0, 35.8):
            if h < y - 5:
                person(k, trim, F(s, h, 3.2), 3.0, 8 if h < 20 else 6)
                k.box(trim, (wide * 0.62, 0.5, 1.3), (s, h - 0.5, 3.0), F)
                k.box(trim, (wide * 0.42, 2.0, 1.2), (s, h + 3.3, 3.0), F, 0.1)
                for e in (-1, 1):
                    gable(k, trim, F, s + e * wide * 0.36, h + 4.0, wide * 0.13, 1.5, 2.95)
        for j, e in enumerate((-1, 1)):
            p = F(s + e * wide * 0.27, 0, 1.2)
            needle(p[0], p[2], y + 1.2, 15.5 if j else 14, 1.4)
    for i in range(7):
        k.box(trim, (72 - i * 0.8, 0.2, 7 - i * 0.8), (0, i * 0.2, 2.6 - i * 0.4), F)
    # The crossing: an eight-sided lantern, four stair spires, the tall one with the golden Madonna.
    k.turned(marble, [(9.6, 45), (9.6, 58), (8.0, 63), (4.6, 66)], 8, (0, 0, 22.5), turn=math.pi / 8, angle=20)
    for i in range(8):
        H = around(TAU * i / 8, 9.6 * math.cos(math.pi / 8), 0, 0, 22.5)
        light(k, dark, H, 0, 48, 55, 1.4, 0.2, dark, trim, 0.3)
        gable(k, trim, H, 0, 57.4, 2.6, 3.4, 0.4)
        p = around(TAU * (i + 0.5) / 8, 10.2, 0, 0, 22.5)(0, 0)
        needle(p[0], p[2], 56, 16 if i % 2 else 13, 1.2)
        p = around(TAU * (i + 0.5) / 8, 4.8, 0, 0, 22.5)
        k.pipe(trim, [p(0, 65.6), p(0, 72, -1.6), p(0, 80, -2.6)], 0.34, 4)
        spike(k, trim, p, 0, 65, 0, 0.7, 7)
    k.turned(trim, [(2.6, 65.6), (2.1, 80), (2.6, 80.4), (2.6, 81), (1.7, 81.2)], 8, (0, 0, 22.5), turn=math.pi / 8, angle=20)
    for i in range(8):
        light(k, dark, around(TAU * i / 8, 2.3, 0, 0, 22.5), 0, 67, 78, 0.5, 0.1, dark)
        spike(k, trim, around(TAU * (i + 0.5) / 8, 2.4, 0, 0, 22.5), 0, 80.6, 0, 0.5, 6)
    spire(k, trim, trim, 0, 22.5, 1.7, 81, 102.4, 8, True, 14)
    statue(k, gold, (0, 102.2, 22.5), 4.6, math.pi * 1.5)
    k.pipe(gold, [(1.3, 102.4, 22.5), (1.3, 109, 22.5)], 0.08, 4)
    return k.node("milan-duomo", 7.0, 0.55, 8)


BUILD = {f.__name__.replace("_", "-"): f for f in (budapest_parliament, hagia_sophia, blue_mosque, parthenon, florence_duomo, giottos_campanile, florence_baptistery, san_marco_campanile, puerta_de_alcala, rua_augusta_arch, reichstag, berliner_dom, casa_batllo, casa_mila, columbus_monument, milan_duomo)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

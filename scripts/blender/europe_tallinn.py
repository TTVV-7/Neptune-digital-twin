"""Tallinn for City Drive, as europe.py: the Nevsky cathedral, the town hall, St Olaf's, the Viru Gate.
  python europe_tallinn.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bologna import ogee, pointed  # noqa: E402
from europe_east import kokoshniks, onion  # noqa: E402
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402


def keel(w, rise, n=5):
    """Half a keel-shaped gable's edge, from its foot out at w to its tip: round, then drawn up to a point."""
    round_ = [(w * math.cos(t), rise * 0.62 * math.sin(t)) for t in (math.radians(72) * i / n for i in range(n + 1))]
    return round_ + [(w * 0.15, rise * 0.78), (0, rise)]


def kokoshnik(k, trim, fill, F, s, y, w, rise, d=0.4, band=0.24, gold=None):
    """One big keel-shaped gable on a wall: its moulding, its field, a mosaic on it if there's gold for one."""
    half = keel(w, rise)
    line = half + [(-a, b) for a, b in half[-2::-1]]
    at = lambda f, e, up=0.0: [F(s + a * f, y + b * f + up, e) for a, b in line]  # noqa: E731
    k.grid(trim, [at(1.06, 0), at(1.06, d + 0.12), at(1.0, d + 0.12), at(1.0, d), at(1 - band, d), at(1 - band, 0.1)], angle=25)
    k.poly(fill, *at(1 - band, 0.1))
    if gold:
        k.poly(gold, *at(0.56, 0.16, rise * 0.03))


def drum(k, trim, brick, dark, x, z, r, y0, y1, n):
    """A Russian drum: brick between white shafts, a round-headed light in each side, little arches under its cornice."""
    k.turned(brick, [(r, y0), (r, (y0 + y1) / 2), (r, y1)], n * 2, (x, 0, z), angle=30)
    for y, t, d in ((y0, 0.5, 0.25), (y1 - 1.5, 0.25, 0.14), (y1 - 0.5, 0.6, 0.4)):
        k.turned(trim, [(r, y), (r + d, y), (r + d, y + t), (r - 0.1, y + t + 0.05)], n * 2, (x, 0, z), angle=20)
    for i in range(n):
        t = TAU * i / n
        F = facing(x + math.cos(t) * r * math.cos(math.pi / n / 2) * 0.99, z + math.sin(t) * r * math.cos(math.pi / n / 2) * 0.99, math.cos(t), math.sin(t))
        bowed(k, dark, trim, F, 0, y0 + 0.9, y1 - 1.8, r * math.sin(math.pi / n) * 0.42, 0.16, False, 6)
        t += math.pi / n
        F = facing(x + math.cos(t) * r * 0.97, z + math.sin(t) * r * 0.97, math.cos(t), math.sin(t))
        upright(k, trim, F, 0, y0 + 0.4, y1 - 1.4, 0.42, 0, 0.2)


# ------------------------------------------------------------------------ the Nevsky cathedral
def nevsky():
    # x west-south-west, its front over the castle square; the three apses behind. White trim on orange brick, five black domes.
    k = Kit()
    trim, plain, brick, foot, dark, slate, gold, red = mat("nt_trim", 0xEDE9E0, 0.85), mat("nt_plain", 0xCDBDA8, 0.92), mat("nt_brick", 0xA45B3B, 0.93), mat("nt_foot", 0x7A5546, 0.8), mat("nt_dark", 0x23262B, 0.4), mat("nt_slate", 0x453F39, 0.55), mat("nt_gold", 0xC99B34, 0.35, 0.8), mat("nt_door", 0x5B2A20, 0.7)
    mosaic = mat("nt_mosaic", 0xC59A42, 0.5, 0.3)

    def storey(F, h, y0, y1, bays, w, tall, y, pair=False, corner=True):
        """Brick between white-edged piers, tall lights under a joined row of white hoods."""
        wall(k, brick, F, -h, h, y0, y1, 0, 3.4)
        ledge(k, trim, F, -h - 0.1, h + 0.1, y0, 0.45, 0, 0.3)
        ledge(k, trim, F, -h - 0.1, h + 0.1, y1 - 1.7, 0.3, 0, 0.16)
        k.grid(trim, [[F(s, q, d) for s in (-h - 0.2, h + 0.2)] for q, d in ((y1 - 1.0, 0), (y1 - 1.0, 0.25), (y1 - 0.5, 0.35), (y1 - 0.45, 0.65), (y1, 0.7), (y1 + 0.05, -0.2))], angle=20)
        for s in spread(-h, h, 1.15):
            k.box(trim, (0.42, 0.42, 0.2), (s, y1 - 1.36, 0.1), F)
        if corner:
            for e in (-1, 1):
                upright(k, plain, F, e * (h - 0.75), y0 + 0.4, y1 - 0.9, 1.5, 0, 0.2)
        for s in bays:
            for e in (-0.5, 0.5) if pair else (0,):
                bowed(k, dark, trim, F, s + e * 2.5 * w, y, y + tall, w, 0.3, False, 6)
            if not pair:
                for e in (-1, 1):
                    k.column(trim, F, s + e * (w + 0.45), 0.2, y - 0.3, y + tall - w * 0.6, 0.17, 6)
                k.pipe(trim, [F(s + (w + 0.6) * math.cos(math.pi * i / 6), y + tall - w * 0.7 + (w + 0.75) * math.sin(math.pi * i / 6), 0.22) for i in range(7)], 0.22, 4, caps=False)

    # The lower storey on its granite foot: the oblong, then the straight-sided east end.
    plan = [(23, -13), (23, 13), (-19, 12.8), (-21.9, 9.4), (-27, 3.7), (-27, -3.7), (-21.9, -9.4), (-19, -12.8)]
    for i, (a, b) in enumerate(zip(plan, plan[1:] + plan[:1])):
        l = math.dist(a, b)
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, (a[0] - b[0]) / l)
        h = l / 2
        wall(k, foot, F, -h - 0.15, h + 0.15, 0, 1.9, 0.3, 4)
        ledge(k, foot, F, -h - 0.15, h + 0.15, 1.7, 0.25, 0, 0.42)
        bays = (-7.4, 7.4) if i == 0 else [s for s in spread(-h + 2, h - 2, 4.3)] if l > 20 else (0,)
        if i in (1, 7):
            bays = [s for s in bays if not -6.5 < (s if i == 7 else -s) + 2 - 1.2 < 6.0]
        storey(F, h, 1.9, 9.0, bays, 0.5 if l > 8 else 0.45, 3.4, 3.6, True, l > 20)
    k.poly(slate, *[(x * 1.02, 9.1, z * 1.02) for x, z in plan])
    # The upper part: a block with a bay standing out of each side, a keel-shaped gable over each.
    for name, F, h in onto(-14, 18.4, -10.2, 10.2):
        if name == "W":
            wall(k, brick, F, -h, h, 9, 17, 0, 4)
            continue
        side = name != "E"
        storey(F, h, 9.0, 17.0, (-h + 2.9, h - 2.9), 0.62, 4.0, 10.2)
        c = 0 if not side else (2 if name == "N" else -2) * 1.0
        G = lambda s, y, d=0.0, F=F, c=c: F(s + c, y, d + 1.1)  # noqa: E731
        for a, b in ((-5.4, -5.4), (5.4, 5.4)):
            k.poly(plain, G(a, 9, 0), G(a, 9, -1.1), G(a, 18.2, -1.1), G(a, 18.2, 0))
        storey(G, 5.4, 9.0, 18.2, (-1.9, 0, 1.9), 0.5, 4.4, 10.6)
        kokoshnik(k, trim, brick, G, 0, 18.2, 5.5, 5.4, 0.35, 0.26, mosaic)
        half = keel(5.5, 5.4)
        line = half + [(-a, b) for a, b in half[-2::-1]]
        k.grid(slate, [[G(a, 18.25 + b * 1.02, 0) for a, b in line], [G(a * 0.9, 18.25 + b * 0.92, -7.5) for a, b in line]], angle=35)
    k.poly(slate, (-14.4, 17.1, -10.6), (18.8, 17.1, -10.6), (18.8, 17.1, 10.6), (-14.4, 17.1, 10.6))
    # Three round apses over the straight ones.
    for x, z, r, y in ((-14, 0, 5.4, 17.5), (-14, -7.4, 3.2, 13.6), (-14, 7.4, 3.2, 13.6)):
        k.turned(brick, [(r, 9.0), (r, 12.6), (r, y)], 20, (x, 0, z), a0=math.pi / 2, a1=math.pi * 1.5, angle=40)
        for q, t, d in ((9.0, 0.5, 0.2), (y - 1.6, 0.3, 0.16), (y - 0.7, 0.7, 0.45)):
            k.turned(trim, [(r, q), (r + d, q), (r + d, q + t), (r, q + t)], 20, (x, 0, z), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
        k.turned(slate, [(r + 0.5, y), (r * 0.6, y + 1.5), (0.1, y + 2.1)], 20, (x, 0, z), a0=math.pi / 2, a1=math.pi * 1.5, angle=40)
        for t in (0.72, 1.0, 1.28) if r > 5 else (0.85, 1.15):
            t *= math.pi
            F = facing(x + math.cos(t) * r * 0.99, z + math.sin(t) * r * 0.99, math.cos(t), math.sin(t))
            bowed(k, dark, trim, F, 0, 10.2, 14.6 if r > 5 else 12.2, 0.55, 0.3, False, 6)
    # The great dome in a wreath of little gables, four belfries at the corners.
    kokoshniks(k, trim, brick, 2, 0, 6.9, 17.1, 12, 2.6)
    kokoshniks(k, trim, brick, 2, 0, 5.9, 19.2, 12, 2.4, 0.26)
    drum(k, trim, brick, dark, 2, 0, 4.7, 20.8, 30.2, 12)
    onion(k, (slate,), 2, 0, 5.3, 30.4, 40.0, "plain", 16, gold, 1.5)
    for x, z in ((12.2, -7.2), (12.2, 7.2), (-8.4, -7.2), (-8.4, 7.2)):
        kokoshniks(k, trim, brick, x, z, 3.7, 17.1, 8, 1.9, 0.39)
        drum(k, trim, brick, dark, x, z, 2.75, 18.4, 25.0, 8)
        onion(k, (slate,), x, z, 3.35, 25.2, 31.6, "plain", 12, gold, 1.1)
    # The porches: a keel gable over twin arches at the front, up its steps, and one at either side.
    for x, z, nx, nz, w, deep in ((27.2, 0, 1, 0, 4.4, 4.2), (-1.2, 19.3, 0, 1, 4.2, 6.4), (-1.2, -19.3, 0, -1, 4.2, 6.4)):
        F = facing(x, z, nx, nz)
        front = nx == 1
        for e in (-1, 1):
            k.grid(plain, [[F(e * w, y, 0), F(e * w, y, -deep)] for y in (0, 4.5, 9.2)], angle=20)
            for y in range(4):
                k.box(trim, (1.5, 1.5, 0.35), (e * (w - 0.8), 2.1 + y * 1.75, 0.1), F)
                k.box(brick, (0.5, 0.5, 0.1), (e * (w - 0.8), 2.6 + y * 1.75, 0.3), F)
            if front:
                k.arch(trim, F, min(0, e * (w - 1.6)), max(0, e * (w - 1.6)), 1.9, 9.2, e * 1.35, 1.15, 5.6, 1.9, 1.6, 8, (0.3, 0.14), red)
        wall(k, trim, F, -w, w, 0 if not front else 7.4, 9.2, -0.12, 3)
        if not front:
            for s in (-1.35, 1.35):
                bowed(k, dark, trim, F, s, 3.4, 7.0, 0.75, 0.3, False, 6)
        k.box(foot, (2 * w + 0.4, 1.9, 0.5), (0, 0, -0.1), F)
        ledge(k, trim, F, -w - 0.3, w + 0.3, 8.9, 0.6, 0, 0.5)
        kokoshnik(k, trim, trim, F, 0, 9.4, w + 0.2, 5.6 if front else 4.6, 0.4, 0.3, mosaic)
        half = keel(w + 0.3, 5.6 if front else 4.6)
        line = half + [(-a, b) for a, b in half[-2::-1]]
        k.grid(slate, [[F(a, 9.45 + b * 1.05, 0.3) for a, b in line], [F(a, 9.45 + b * 0.9, -deep) for a, b in line]], angle=35)
        if front:
            for i in range(7):
                k.box(foot, (5.2, 1.9 - i * 0.27, 0.42), (0, 0, 0.35 + i * 0.4), F)
            for e in (-1, 1):
                k.pipe(dark, [F(e * 2.75, 2.9, 0.3), F(e * 2.75, 1.1, 3.2)], 0.05, 4)
    return k.node("nevsky-tallinn", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the town hall
def raekoda():
    # x east-south-east, z south-south-west: its arcade at -z over the square, the tower riding the east gable.
    k = Kit()
    stone, pale, tile, dark, white, copper, gold = mat("rk_stone", 0xB5AC98, 0.95), mat("rk_pale", 0xCFC7B4, 0.92), mat("rk_tile", 0x7C4334, 0.92), mat("rk_dark", 0x2B2A2A, 0.5), mat("rk_white", 0xE3DED2, 0.92), mat("rk_copper", 0x3C3733, 0.55), mat("rk_gold", 0xC49A3A, 0.4, 0.7)
    X, Z0, Z1, top = 18.7, -7.7, 7.5, 14.4
    F = facing(0, Z0, 0, -1)    # ( s = +x )
    P = 3.52
    for i in range(8):
        s = 16.6 - i * P
        k.arch(stone, F, s - P / 2, s + P / 2 if i else X, 0, 6.2, s, 1.36, 3.0, 0, 0.9, 8, (0.32, 0.1), None, rise=1.3)
        k.box(pale, (0.95, 0.35, 0.3), (s - P / 2, 2.75, 0.05), F)
        k.box(pale, (0.95, 0.55, 0.25), (s - P / 2, 0, 0.05), F)
        # (The whitewashed passage behind.)
        if i % 2:
            k.box(dark, (0.7, 0.9, 0.08), (s, 2.6, -3.25), F)
    a, b = 16.6 - 7.5 * P, X
    k.poly(white, F(a, 0.05, -3.3), F(b, 0.05, -3.3), F(b, 5.2, -3.3), F(a, 5.2, -3.3))
    k.poly(white, F(a, 5.2, -3.3), F(b, 5.2, -3.3), F(b, 5.2, -0.8), F(a, 5.2, -0.8))
    k.poly(white, F(a, 0, -3.3), F(a, 5.2, -3.3), F(a, 5.2, 0), F(a, 0, 0))
    k.poly(pale, F(a, 0.06, -3.3), F(b, 0.06, -3.3), F(b, 0.06, 0), F(a, 0.06, 0))
    wall(k, stone, F, -X, a, 0, 6.2, 0, 3)
    wall(k, stone, F, -X, X, 6.2, top, 0, 3)
    k.poly(dark, *pointed(F, -15.6, 0.2, 3.9, 1.1, 0.06))
    ogee(k, pale, F, -15.6, 0.2, 3.9, 1.1, 0.35, 0.16)
    k.poly(dark, *pointed(F, -12.0, 0.2, 2.5, 0.6, 0.06))
    ogee(k, pale, F, -12.0, 0.2, 2.5, 0.6, 0.25, 0.14)
    for s, y0, y1, w in ((16.1, 7.2, 9.4, 0.5), (12.8, 7.2, 9.4, 0.5), (9.0, 7.6, 9.4, 0.42), (5.8, 7.0, 10.3, 0.5), (3.4, 6.9, 9.2, 0.48), (-0.9, 6.7, 10.2, 0.62), (-3.1, 6.7, 10.2, 0.62), (-6.7, 6.7, 10.4, 0.62), (-8.9, 6.7, 10.4, 0.62), (-12.6, 6.7, 10.4, 0.7)):
        k.box(pale, (2 * w + 0.5, y1 - y0 + 0.5, 0.1), (s, y0 - 0.25, 0.05), F)
        k.box(dark, (2 * w, y1 - y0, 0.12), (s, y0, 0.07), F)
        k.box(pale, (0.09, y1 - y0, 0.14), (s, y0, 0.08), F)
        k.box(pale, (2 * w, 0.09, 0.14), (s, y0 + (y1 - y0) * 0.55, 0.08), F)
    clockface(k, white, dark, dark, F, 11.9, 0.75, 0.1, 3.0)
    # The other long side and the two gabled ends.
    B = facing(0, Z1, 0, 1)
    wall(k, stone, B, -X, X, 0, top, 0, 3.6)
    for s in spread(-X, X, 4.6):
        k.box(dark, (1.0, 1.8, 0.1), (s, 7.4, 0.05), B)
        k.box(dark, (0.8, 1.2, 0.1), (s, 2.6, 0.05), B)
    ridge, mid = 26.0, (Z0 + Z1) / 2
    for e in (-1, 1):
        G = facing(e * X, mid, e, 0)
        h = (Z1 - Z0) / 2
        wall(k, stone, G, -h, h, 0, top, 0, 3)
        k.grid(stone, [[G(mix(-h * (1 - t), h * (1 - t), u / 4), mix(top, ridge + 0.8, t), 0) for u in range(5)] for t in (0, 0.25, 0.5, 0.75, 0.97)], angle=20)
        for u in (-1, 1):
            k.pipe(pale, [G(u * (h + 0.1), top, -0.3), G(0, ridge + 1.2, -0.3)], 0.42, 4)
            k.box(dark, (0.9, 1.9, 0.1), (u * 3.0, 7.4, 0.05), G)
            k.box(dark, (0.6, 1.0, 0.1), (u * 1.3, 16.4, 0.05), G)
        k.poly(dark, *pointed(G, 0, 11.4, 13.2, 0.55, 0.06))
        if e < 0:
            for u in (-1, 1):
                k.box(stone, (4.4, 5.0, 1.0), (u * 4.6 + 0.3, 0, 0.45), G, 0.96)
            k.turned(copper, [(0.32, ridge + 1), (0.4, ridge + 2.2), (0.12, ridge + 2.6), (0.05, ridge + 5.6)], 6, G(0, 0, -0.3))
            k.ball(gold, 0.24, G(0, ridge + 4.2, -0.3), segs=6, rings=4)
    for Q, h in ((F, X), (B, X)):
        # (Battlements on a corbelled course along the eaves.)
        ledge(k, pale, Q, -h - 0.1, h + 0.1, top - 0.5, 0.5, 0, 0.4)
        k.grid(stone, [[Q(s, y, d) for s in (-h - 0.1, h + 0.1)] for y, d in ((top, 0.4), (top + 0.6, 0.4), (top + 0.6, 0.0))], angle=20)
        n = 19
        for i in range(n):
            k.box(stone, (1.15, 0.75, 0.42), (mix(-h, h, (i + 0.5) / n), top + 0.6, 0.2), Q)
        for s in (-9, 0, 9):
            k.pipe(copper, [Q(s, top - 0.2, 0.2), Q(s, top + 0.1, 1.3), Q(s, top + 0.5, 1.7)], [0.14, 0.12, 0.2], 5)
    for z in (Z0 + 0.3, Z1 - 0.3):
        k.grid(tile, [[(x, y, mix(z, mid, t)) for x in (-X, -6, 6, X)] for y, t in ((top + 0.2, 0), ((top + ridge) / 2, 0.5), (ridge, 1))], angle=20)
    for x in (-11, 2, 10):
        k.box(white, (0.9, 2.2, 0.9), (x, ridge - 1.2, mid))
    # The tower: eight plain sides, a head on little arches, its spire in three stages with Old Thomas on top.
    c = (15.9, 0.6)
    T = lambda m, prof, n=8: k.turned(m, prof, n, (c[0], 0, c[1]), turn=math.pi / 8, angle=20)  # noqa: E731
    T(pale, [(2.75, 13)] + [(mix(2.75, 2.35, t), mix(13, 35, t)) for t in (0.2, 0.4, 0.6, 0.8, 1.0)] + [(2.9, 36.4), (2.9, 38.6), (3.1, 38.7), (3.1, 39.0)])
    for i in range(8):
        t = TAU * i / 8
        r = 2.4 * math.cos(math.pi / 8)
        Q = facing(c[0] + r * math.cos(t), c[1] + r * math.sin(t), math.cos(t), math.sin(t))
        k.poly(dark, *pointed(Q, 0, 30.6, 33.6, 0.36, 0.12))
        ogee(k, white, Q, 0, 30.6, 33.6, 0.36, 0.2, 0.16)
        k.poly(dark, *pointed(Q, 0, 36.7, 38.2, 0.5, 0.36))
    T(copper, [(3.2, 39.0), (3.3, 39.4), (3.0, 39.9), (2.7, 41.6), (2.3, 43.0), (1.7, 44.2), (1.5, 45.4), (1.6, 45.6)])
    T(copper, [(1.6, 48.2), (1.75, 48.5), (1.7, 49.4), (1.2, 50.6), (0.95, 51.6), (1.05, 51.8)])
    T(copper, [(1.05, 53.6), (1.15, 53.8), (0.95, 54.8), (0.5, 56.0), (0.22, 58.0), (0.08, 62.0)])
    for r, y0, y1 in ((1.45, 45.5, 48.3), (0.92, 51.7, 53.7)):
        for i in range(8):
            t = TAU * (i + 0.5) / 8
            k.pipe(copper, [(c[0] + r * math.cos(t), y0, c[1] + r * math.sin(t)), (c[0] + r * math.cos(t), y1, c[1] + r * math.sin(t))], 0.13, 4, caps=False)
    for i in range(16):
        t = TAU * i / 16
        k.pipe(copper, [(c[0] + 3.2 * math.cos(t), 39.3, c[1] + 3.2 * math.sin(t)), (c[0] + 3.2 * math.cos(t), 40.3, c[1] + 3.2 * math.sin(t))], 0.05, 4, caps=False)
    k.turned(copper, [(3.16, 40.25), (3.28, 40.25), (3.28, 40.4), (3.16, 40.4)], 16, (c[0], 0, c[1]), angle=20)
    k.ball(gold, 0.34, (c[0], 58.6, c[1]), segs=8, rings=5)
    k.ball(gold, 0.22, (c[0], 60.6, c[1]), segs=8, rings=5)
    k.box(copper, (0.28, 1.2, 0.2), (c[0], 62.0, c[1]))
    k.pipe(copper, [(c[0], 62.8, c[1]), (c[0] - 0.9, 63.4, c[1])], 0.06, 4)
    k.box(gold, (0.8, 0.5, 0.05), (c[0] - 1.2, 63.0, c[1]))
    return k.node("raekoda", 5.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ St Olaf's
def oleviste():
    # x north, z east: the tower at the west end, the choir at the east.
    k = Kit()
    wash, trim, roof, dark, green, black = mat("ol_wash", 0xE2DCCB, 0.92), mat("ol_trim", 0xCFC8B6, 0.92), mat("ol_roof", 0x55585A, 0.7), mat("ol_dark", 0x2C3038, 0.45), mat("ol_green", 0x5E9A84, 0.7), mat("ol_black", 0x39403E, 0.7)

    def lancet(F, s, y0, y1, w, bars=2):
        k.poly(dark, *pointed(F, s, y0, y1, w, 0.05))
        ogee(k, trim, F, s, y0, y1, w, 0.3, 0.14)
        for i in range(bars):
            k.box(trim, (0.1, y1 - y0 - w * 1.2, 0.1), (s + mix(-w, w, (i + 1) / (bars + 1)), y0, 0.08), F)

    # --- the tower: plain walls drawn in a little as they rise, two rows of openings, the great spire
    x0, x1, z0, z1, top = -5.2, 10.2, -32.2, -18.0, 57.0
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for name, F, h in onto(x0, x1, z0, z1):
        n = 12
        low = 0 if name == "N" else 0
        k.grid(wash, [[F(u * h * (1 - 0.05 * j / n), mix(low, top, j / n), -0.05 * h * j / n) for u in (-1, -0.5, 0, 0.5, 1)] for j in range(n + 1)], angle=20)
        G = lambda s, y, d=0.0, F=F, h=h: F(s, y, d - 0.05 * h * y / top)  # noqa: E731
        for i in range(5):
            s = mix(-h, h, (i + 0.5) / 5) * 0.9
            k.poly(dark, *[G(s - 0.62, 51.2, 0.06), G(s + 0.62, 51.2, 0.06)], *[G(s + 0.62 * math.cos(math.pi * j / 6), 54.2 + 0.62 * math.sin(math.pi * j / 6), 0.06) for j in range(7)])
        for s in (-3.6, 0, 3.6):
            lancet(G, s, 42.5, 47.5, 0.75, 1)
        for y in (40.6, 49.4, 56.2):
            ledge(k, trim, G, -h, h, y, 0.55, 0, 0.35)
        if name == "N":
            lancet(G, 0, 13, 31, 1.9, 3)
            # (The door, its pointed arch in steps.)
            k.poly(dark, *pointed(G, 0, 0.3, 6.0, 1.7, 0.08))
            for i in range(3):
                ogee(k, trim, G, 0, 0.3, 6.0 + i * 0.8, 1.7 + i * 0.55, 0.42, 0.16 + i * 0.1)
        elif name in "EW":
            lancet(G, 0, 34, 39, 0.8, 1)
    # (Eight sides on four: the corners fold over into it.)
    k.turned(black, [(10.4, 57.0), (8.2, 60.0), (6.5, 64.0)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    # (Old copper: black still on some sides, green on others, never at the same height.)
    rnd = random.Random(5)
    r = lambda y: mix(6.5, 0.18, (y - 64) / 57)  # noqa: E731
    for i in range(8):
        a, b = TAU * (i + 0.5) / 8, TAU * (i + 1.5) / 8
        y, m = 64, black if i % 3 else green
        while y < 121:
            top_ = min(121, y + rnd.uniform(9, 24))
            if top_ > 116:
                top_ = 121
            k.grid(m, [[(cx + r(q) * math.cos(t), q, cz + r(q) * math.sin(t)) for t in (a, b)] for q in (y, top_)], angle=20)
            y, m = top_, green if m is black else black
    k.ball(green, 0.75, (cx, 121.2, cz), segs=8, rings=6)
    k.pipe(black, [(cx, 121, cz), (cx, 125.2, cz)], 0.12, 4)
    k.pipe(black, [(cx, 123.6, cz - 0.9), (cx, 123.6, cz + 0.9)], 0.1, 4)
    for i in range(4):
        t = TAU * i / 4
        F = facing(cx + 6.4 * math.cos(t), cz + 6.4 * math.sin(t), math.cos(t), math.sin(t))
        k.poly(wash, F(-2.0, 57.2, 0.4), F(2.0, 57.2, 0.4), F(0, 61.6, 0.1))
        k.poly(dark, F(-0.5, 57.8, 0.42), F(0.5, 57.8, 0.42), F(0, 59.6, 0.4))
        for e in (-1, 1):
            k.poly(black, F(e * 2.2, 57.1, 0.6), F(0, 62.0, 0.3), F(0, 62.0, -2.4), F(e * 2.2, 57.1, -1.4))

    # --- nave and aisles, the aisles' roofs leaning on the nave
    for name, F, h in onto(-5.2, 10.2, -18.0, 9.5):
        if name in "EW":
            wall(k, wash, F, -h, h, 18, 29, 0, 4)
            for s in spread(-h, h, 6.6):
                lancet(F, s, 22.8, 27.2, 0.9, 1)
            ledge(k, trim, F, -h, h, 28.4, 0.7, 0, 0.5)
    slated(k, roof, -5.8, 10.8, -18.2, 10.0, 29, 39.5, 0, "z")
    for sx, a, b in ((1, 10.2, 19.6), (-1, -5.2, -15.8)):
        za, zb = -28.0 if sx > 0 else -28.4, 10.0
        F = facing(b, (za + zb) / 2, sx, 0)
        h = (zb - za) / 2
        wall(k, wash, F, -h, h, 0, 15, 0, 4)
        ledge(k, trim, F, -h, h, 14.4, 0.6, 0, 0.45)
        ledge(k, trim, F, -h, h, 0, 1.1, 0, 0.25)
        for s in spread(-h, h, 6.4):
            lancet(F, s, 4.6, 12.4, 1.25, 2)
        for i in range(7):
            k.box(wash, (1.3, 12.5, 1.5), (mix(-h + 0.7, h - 0.7, i / 6), 0, 0.6), F, 0.86)
        k.poly(roof, F(-h - 0.2, 14.9, 0.6), F(h + 0.2, 14.9, 0.6), F(h + 0.2, 24, -abs(b - a)), F(-h - 0.2, 24, -abs(b - a)))
        for z, nz in ((za, -1), (zb, 1)):
            G = facing((a + b) / 2, z, 0, nz)
            w = abs(b - a) / 2
            wall(k, wash, G, -w, w, 0, 15, 0, 4)
            up = [(-w, 15), (w, 15)]
            hi = 1 if (nz > 0) == (sx < 0) else -1    # ( the end nearer the nave )
            k.poly(wash, G(-w, 15, 0), G(w, 15, 0), G(hi * w, 24.6, 0))
            k.pipe(trim, [G(-hi * w, 15, -0.2), G(hi * w, 24.8, -0.2)], 0.35, 4)
            if nz < 0:
                lancet(G, 0, 5.2, 13.4, 1.3, 2)
    # --- the choir, lower windows tall between its buttresses, its east end five-sided
    ring = [(13.4, 9.6), (13.2, 25.1), (9.2, 30.5), (3.7, 33.8), (-2.2, 33.8), (-8.2, 29.8), (-11.0, 24.5), (-11.0, 9.6)]
    for a, b in zip(ring, ring[1:]):
        l = math.dist(a, b)
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, (a[0] - b[0]) / l)
        h = l / 2
        wall(k, wash, F, -h, h, 0, 23, 0, 4)
        ledge(k, trim, F, -h - 0.1, h + 0.1, 22.4, 0.7, 0, 0.5)
        ledge(k, trim, F, -h - 0.1, h + 0.1, 0, 1.2, 0, 0.3)
        for s in (-3.9, 3.9) if l > 12 else (0,):
            lancet(F, s, 6.0, 19.6, 1.3, 2)
        for s in (-h, 0, h) if l > 12 else (-h, h):
            k.box(wash, (1.2, 20, 1.7), (s, 0, 0.4), F, 0.8)
    apex = (1.2, 37.0, 22.5)
    west = (1.2, 37.0, 9.6)
    for a, b in zip(ring, ring[1:]):
        out = lambda q: (1.2 + (q[0] - 1.2) * 1.05, 23.0, q[1] + (0.6 if q[1] > 20 else 0))  # noqa: E731
        if abs(a[1] - b[1]) > 12:
            k.poly(roof, out(a), out(b), apex, west)
        else:
            k.poly(roof, out(a), out(b), apex)
    k.poly(wash, (13.4, 23, 9.8), (-11, 23, 9.8), west)
    k.turned(black, [(0.9, 36.4), (0.9, 39.6), (1.3, 39.8), (0.7, 41.4), (0.1, 46.5)], 8, (1.2, 0, 21.5), angle=30)
    # --- the porch on the south side and the little chapel beside the choir
    for x0, x1, z0, z1, y, up, way in ((-24.4, -15.6, -14.7, -3.8, 11.0, 17.0, "x"), (-21.6, -10.8, 9.6, 21.8, 12.5, 19.0, "z")):
        cube(k, wash, x0, x1, z0, z1, 0, y, 4, False)
        slated(k, roof, x0 - 0.3, x1, z0 - 0.3, z1 + 0.3, y, up, 0 if way == "x" else 3.5, way)
        F = facing(x0, (z0 + z1) / 2, -1, 0)
        h = (z1 - z0) / 2
        if way == "x":
            k.poly(wash, F(-h, y, 0), F(h, y, 0), F(0, up, 0))
        for s in (-h / 2, h / 2):
            lancet(F, s, 3.0, 9.4, 1.0, 1)
        ledge(k, trim, F, -h - 0.1, h + 0.1, y - 0.4, 0.5, 0, 0.35)
    return k.node("oleviste", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Viru Gate
def viru():
    # x north, z east; the street runs through between the two towers, 0 in the middle of it.
    k = Kit()
    stone, old, tile, dark, iron = mat("vg_stone", 0xB2A78F, 0.96), mat("vg_old", 0x8C8069, 0.97), mat("vg_tile", 0xA9523A, 0.9), mat("vg_dark", 0x26231F, 0.7), mat("vg_iron", 0x2E3032, 0.5, 0.4)
    rnd = random.Random(7)

    def tower(x, z, r, eaves, tip, ruin):
        n = 28
        rows = []
        for j in range(13):
            y = eaves * j / 12
            q = r * (1.08 - 0.08 * min(1, y / 5))
            rows.append([(x + (q + rnd.uniform(-0.05, 0.05)) * math.cos(TAU * i / n), y, z + (q + rnd.uniform(-0.05, 0.05)) * math.sin(TAU * i / n)) for i in range(n)])
            rows[-1].append(rows[-1][0])
        k.grid(stone, rows, angle=35)
        k.turned(stone, [(r, eaves - 0.5), (r + 0.18, eaves - 0.4), (r + 0.3, eaves), (r - 0.2, eaves)], n, (x, 0, z), angle=30)
        # (The tiles' ridges run up it.)
        k.turned(tile, [(r + 0.5, eaves - 0.15), (r * 0.5, mix(eaves, tip, 0.52)), (0.12, tip)], n, (x, 0, z), angle=15)
        for i in range(n):
            t = TAU * (i + 0.5) / n
            k.pipe(tile, [(x + (r + 0.52) * math.cos(t), eaves - 0.08, z + (r + 0.52) * math.sin(t)), (x + 0.2 * math.cos(t), tip - 0.15, z + 0.2 * math.sin(t))], [0.11, 0.03], 3, caps=False)
        k.ball(iron, 0.2, (x, tip + 0.1, z), segs=8, rings=5)
        k.pipe(iron, [(x, tip, z), (x, tip + 2.4, z)], 0.05, 4)
        k.box(iron, (0.05, 0.4, 0.8), (x, tip + 1.7, z + 0.4))
        for t, y, w, h in ((0.3, 11.2, 0.34, 1.1), (1.9, 12.0, 0.3, 0.9), (3.2, 11.0, 0.34, 1.1), (4.9, 12.2, 0.3, 0.9), (0.9, 7.6, 0.3, 0.9), (2.6, 8.0, 0.3, 0.9), (5.6, 7.4, 0.34, 1.0)):
            k.box(dark, (w, h, 0.12), (0, y, 0.02), facing(x + r * math.cos(t), z + r * math.sin(t), math.cos(t), math.sin(t)))
        # (The broken end of the old gate's wall, and the way out onto it high up.)
        ax, az = ruin
        F = facing(x + ax * r * 0.7, z + az * r * 0.7, ax, az)
        cut = [(0, 0), (0, 8.2), (1.0, 7.6), (1.5, 6.2), (2.3, 5.6), (2.7, 3.4), (3.1, 0)]
        for e in (-1.05, 1.05):
            k.poly(old, *[F(e, y, d) for d, y in cut])
        k.grid(old, [[F(e, y, d) for e in (-1.05, -0.3, 0.45, 1.05)] for d, y in cut[1:]], angle=20)
        k.box(dark, (0.95, 2.2, 0.3), (0, 8.4, r * 0.3 - 0.06), F)

    def link(x0, x1, z, thick, y, up):
        """The low house between, over its pointed way through."""
        c, h = (x0 + x1) / 2, abs(x1 - x0) / 2
        for sz in (-1, 1):
            F = facing(c, z + sz * thick / 2, 0, sz)
            k.arch(stone, F, -h, h, 0, y, 0, min(1.35, h * 0.62), 1.9, 0, thick if sz > 0 else 0.4, 8, (0.3, 0.08), None, rise=1.6)
            for s in (-0.9, 0.9) if h > 1.8 else (0,):
                k.box(dark, (0.5, 0.95, 0.1), (s, y - 1.7, 0.03), F)
                k.box(old, (0.8, 0.2, 0.12), (s, y - 0.7, 0.05), F)
            ledge(k, stone, F, -h, h, y - 0.2, 0.2, 0, 0.2)
        for sz in (-1, 1):
            k.poly(tile, (x0, y, z + sz * (thick / 2 + 0.3)), (x1, y, z + sz * (thick / 2 + 0.3)), (x1, up, z), (x0, up, z))
            for i in range(int(2 * h / 0.4)):
                x = min(x0, x1) + 0.2 + i * 0.4
                k.pipe(tile, [(x, y + 0.05, z + sz * (thick / 2 + 0.3)), (x, up + 0.03, z)], 0.07, 3, caps=False)

    tower(-7.0, -2.0, 2.75, 14.2, 19.8, (0.45, -0.89))
    tower(6.7, 1.4, 2.4, 13.2, 18.2, (-0.5, 0.86))
    link(-13.6, -8.6, -2.2, 2.9, 6.6, 7.9)
    link(8.4, 12.2, 1.4, 2.2, 5.8, 7.0)
    # The bastion: a drum half as wide again as it's high, stretched a little, a string course round it.
    at, sc = (-18.2, 0, -1.2), (1.08, 0.84)
    k.turned(stone, [(4.7, 0), (4.5, 1.6), (4.4, 3), (4.4, 5.2)], 32, at, sc, angle=35)
    k.turned(stone, [(4.4, 5.2), (4.62, 5.35), (4.62, 5.65), (4.4, 5.8), (4.4, 7.4), (4.66, 7.7), (4.66, 7.9)], 32, at, sc, angle=25)
    k.turned(tile, [(4.95, 7.8), (3.0, 10.1), (1.0, 12.4)], 32, at, sc, angle=15)
    k.turned(tile, [(1.0, 12.4), (0.05, 12.6)], 32, at, sc, angle=15)
    for i in range(32):
        t = TAU * (i + 0.5) / 32
        k.pipe(tile, [(at[0] + 4.97 * sc[0] * math.cos(t), 7.88, at[2] + 4.97 * sc[1] * math.sin(t)), (at[0] + 1.0 * sc[0] * math.cos(t), 12.45, at[2] + 1.0 * sc[1] * math.sin(t))], [0.12, 0.04], 3, caps=False)
    k.box(stone, (0.8, 2.4, 0.7), (at[0] + 1.4, 10.2, at[2] + 1.7))
    for t, y, w, h in ((1.0, 6.2, 0.5, 0.6), (1.0, 3.6, 0.55, 1.0), (2.2, 6.2, 0.5, 0.6), (2.2, 3.6, 0.55, 1.0), (4.2, 6.2, 0.5, 0.6), (4.2, 3.6, 0.55, 1.0), (5.3, 6.2, 0.5, 0.6), (5.3, 3.6, 0.55, 1.0)):
        x, z = 4.4 * sc[0] * math.cos(t), 4.4 * sc[1] * math.sin(t)
        nx, nz = math.cos(t) / sc[0], math.sin(t) / sc[1]
        l = math.hypot(nx, nz)
        F = facing(at[0] + x, at[2] + z, nx / l, nz / l)
        k.box(old, (w + 0.4, h + 0.4, 0.14), (0, y - 0.2, 0.0), F)
        k.box(dark, (w, h, 0.16), (0, y, 0.03), F)
    # (The blind niche on the side towards the park.)
    t = 1.55
    F = facing(at[0] + 4.4 * sc[0] * math.cos(t), at[2] + 4.4 * sc[1] * math.sin(t), math.cos(t), math.sin(t))
    ogee(k, stone, F, 0, 1.3, 4.4, 0.6, 0.22, 0.2)
    # (Low iron rails round the towers' feet.)
    for x, z, r in ((-7.0, -2.0, 3.7), (6.7, 1.4, 3.3)):
        k.turned(iron, [(r, 0.95), (r + 0.05, 0.95), (r + 0.05, 1.0), (r, 1.0)], 20, (x, 0, z), angle=20)
        for i in range(40):
            t = TAU * i / 40
            k.pipe(iron, [(x + r * math.cos(t), 0, z + r * math.sin(t)), (x + r * math.cos(t), 1.12, z + r * math.sin(t))], 0.025, 3, caps=False)
    return k.node("viru-gate", 4.0, 0.42, 14, broad=True)


# ------------------------------------------------------------------------ Kiek in de Kok and the Maiden's Tower
def kiek():
    # x north, z east; 0 the great round tower. The square one stands uphill of it, 57 m to the north-west.
    k = Kit()
    stone, pale, tile, dark, iron = mat("kk_stone", 0xA59C8A, 0.96), mat("kk_pale", 0xC2B9A6, 0.95), mat("kk_tile", 0xA04E38, 0.9), mat("kk_dark", 0x26231F, 0.7), mat("kk_iron", 0x2E3032, 0.5, 0.4)
    rnd = random.Random(11)
    n = 44
    rows = []
    for j in range(17):
        y = 31.0 * j / 16
        r = 8.75 - 0.75 * min(1, y / 22)
        rows.append([((r + rnd.uniform(-0.05, 0.05)) * math.cos(TAU * i / n), y, (r + rnd.uniform(-0.05, 0.05)) * math.sin(TAU * i / n)) for i in range(n)])
        rows[-1].append(rows[-1][0])
    k.grid(stone, rows, angle=35)
    for y, t, d in ((0, 1.2, 0.35), (22.6, 0.5, 0.35), (30.4, 0.7, 0.45)):
        r = 8.75 - 0.75 * min(1, y / 22)
        k.turned(pale, [(r, y), (r + d, y + 0.1), (r + d, y + t), (r, y + t + 0.1)], n, angle=25)
    k.turned(tile, [(8.8, 30.9), (6.0, 34.6), (3.0, 38.4), (0.15, 41.4)], n, angle=20)
    for i in range(n):
        t = TAU * (i + 0.5) / n
        k.pipe(tile, [(8.82 * math.cos(t), 30.98, 8.82 * math.sin(t)), (3.05 * math.cos(t), 38.45, 3.05 * math.sin(t))], [0.13, 0.07], 3, caps=False)
    k.ball(iron, 0.3, (0, 41.6, 0), segs=8, rings=5)
    k.pipe(iron, [(0, 41.4, 0), (0, 45, 0)], 0.07, 4)
    k.box(iron, (0.06, 0.6, 1.2), (0, 43.8, 0.6))
    for y, m, w, h, off_ in ((27.0, 10, 0.95, 1.05, 0.0), (17.4, 8, 0.6, 1.0, 0.2), (11.6, 7, 0.8, 1.0, 0.5), (5.6, 6, 0.6, 0.9, 0.1)):
        r = 8.75 - 0.75 * min(1, y / 22)
        for i in range(m):
            t = TAU * i / m + off_
            F = facing(r * math.cos(t) * 0.995, r * math.sin(t) * 0.995, math.cos(t), math.sin(t))
            k.box(pale, (w + 0.5, h + 0.5, 0.12), (0, y - 0.25, 0.02), F)
            k.box(dark, (w, h, 0.16), (0, y, 0.03), F)
    # The Maiden's Tower: four plain walls, big old windows to the town, a steep tiled hat.
    a = math.radians(39)
    c, h = (52.4, -23.4), 5.6
    for q in range(4):
        t = -a + q * math.pi / 2
        F = facing(c[0] + h * math.cos(t), c[1] + h * math.sin(t), math.cos(t), math.sin(t))
        wall(k, stone, F, -h, h, 0, 23, 0, 3)
        ledge(k, pale, F, -h - 0.3, h + 0.3, 22.4, 0.6, 0, 0.35)
        k.poly(tile, F(-h - 0.6, 22.9, 0.6), F(h + 0.6, 22.9, 0.6), F(0, 33.4, -h))
        for i in range(24):
            s = mix(-h - 0.5, h + 0.5, (i + 0.5) / 24)
            f = 1 - abs(s) / (h + 0.6)
            k.pipe(tile, [F(s, 22.98, 0.6), F(s, mix(22.95, 33.4, f), mix(0.6, -h, f))], 0.06, 3, caps=False)
        for s in (-2.9, 0, 2.9):
            k.box(dark, (0.7, 1.0, 0.12), (s, 19.6, 0.03), F)
        for y in (8.0, 13.6):
            for s in (-2.3, 2.3):
                k.box(pale, (1.7, 2.5, 0.1), (s, y - 0.25, 0.03), F)
                k.box(dark, (1.3, 2.0, 0.14), (s, y, 0.04), F)
                k.box(pale, (0.1, 2.0, 0.16), (s, y, 0.05), F)
    k.pipe(iron, [(c[0], 33.2, c[1]), (c[0], 35.6, c[1])], 0.06, 4)
    return k.node("kiek-in-de-kok", 6.0, 0.42, 14, broad=True)


BUILD = {"nevsky-tallinn": nevsky, "raekoda": raekoda, "oleviste": oleviste, "viru-gate": viru, "kiek-in-de-kok": kiek}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

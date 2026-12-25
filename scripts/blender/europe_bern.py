"""Bern for City Drive, as europe.py: the Swiss parliament, the clock tower over the old town's streets, the minster, one of the painted fountains.
  python europe_bern.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bucharest import edges  # noqa: E402
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import fence, pierced  # noqa: E402
from europe_strasbourg import peak  # noqa: E402
from europe_turin import order, teeth_row  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


# ------------------------------------------------------------------------ the parliament
def parliament():
    # heading 351.3: x to the square; the front pavilion's middle is at z 0.7. South, over the river, the round hall between two towers.
    k = Kit()
    stone, joint, trim = mat("bh_stone", 0xB3AA94, 0.95), mat("bh_joint", 0x857D6B, 0.97), mat("bh_trim", 0xC4BCA8, 0.93)
    foot, glass, iron = mat("bh_foot", 0x9C978C, 0.95), mat("bh_glass", 0x56646E, 0.25, 0.2), mat("bh_iron", 0x23262A, 0.6, 0.3)
    copper, copper2, gold = mat("bh_copper", 0x86B9A4, 0.75, 0.05), mat("bh_copper2", 0x6FA08D, 0.75, 0.05), mat("bh_gold", 0xD0A440, 0.4, 0.5)
    white, dark, flat = mat("bh_white", 0xDCD7CA, 0.9), mat("bh_dark", 0x3A3A38, 0.8), mat("bh_flat", 0x8D8A82, 0.9)
    Z, S1, S2, TOP = 0.7, 7.9, 13.9, 19.0

    def coursed(F, h, y0, y1, d=0.0, step=0.92):
        """A wall of long blocks: a dark joint between every two courses."""
        wall(k, stone, F, -h, h, y0, y1, d, 3.4)
        for j in range(1, int((y1 - y0) / step)):
            ledge(k, joint, F, -h, h, y0 + j * step, 0.05, d, d + 0.015)

    def rays(F, s, y, w, n=7, d=0.0, l=0.9):
        """The long wedge stones round an arch's head."""
        for i in range(n):
            a = math.pi * (i + 0.5) / n
            b, c = a - math.pi / n * 0.42, a + math.pi / n * 0.42
            k.poly(trim, F(s + math.cos(b) * w, y + math.sin(b) * w, d + 0.1), F(s + math.cos(b) * (w + l), y + math.sin(b) * (w + l), d + 0.1), F(s + math.cos(c) * (w + l), y + math.sin(c) * (w + l), d + 0.1), F(s + math.cos(c) * w, y + math.sin(c) * w, d + 0.1))

    def pair(F, s, y0, y1, w, d=0.0, head=False):
        """Two round-headed lights side by side, a small column between them."""
        for e in (-1, 1):
            arched(k, trim, F, s + e * w * 0.55, y0 - 0.1, y1 + 0.18, w * 0.5 + 0.12, d + 0.05, 7)
            arched(k, glass, F, s + e * w * 0.55, y0, y1, w * 0.5 - 0.06, d + 0.11, 7)
        k.box(trim, (0.24, y1 - y0 - w * 0.3, 0.24), (s, y0, d + 0.1), F)
        k.box(trim, (w * 2.5, 0.22, 0.4), (s, y0 - 0.3, d + 0.1), F)
        if head:
            rays(F, s, y1 - w * 0.42, w * 1.18, 7, d, w * 0.62)

    def single(F, s, y0, y1, w, d=0.0):
        arched(k, trim, F, s, y0 - 0.1, y1 + 0.2, w + 0.2, d + 0.05, 7)
        arched(k, glass, F, s, y0, y1, w, d + 0.11, 7)
        k.box(trim, (w * 2.6, 0.24, 0.4), (s, y0 - 0.3, d + 0.1), F)
        rays(F, s, y1 - w, w + 0.25, 5, d, 0.55)

    def crown(F, h, y, out=1.1, ends=True):
        k.cornice(trim, F, -h, h, [(0, y - 1.5), (0.18, y - 1.4), (0.18, y - 0.8), (out * 0.45, y - 0.6), (out, y - 0.3), (out, y), (0, y + 0.15)], ends)
        teeth_row(k, trim, F, h - 0.1, y - 0.95, 0.35, 0.8, 0.32, 0.4, 0.5)

    # ---- the long front block and its sides.
    A = [(28.2, -29.3), (28.2, 30.7), (13.0, 30.7), (13.0, 26.2), (-19.6, 26.2), (-19.6, 17.0), (-19.6, -18.0), (-19.6, -26.4), (13.0, -26.4), (13.0, -29.3)]
    for F, h in edges(A):
        c = F(0, 0, 0)
        if abs(c[0] + 19.6) < 0.1:
            continue
        front, side = c[0] > 28, h > 10 and c[0] < 28
        k.box(foot, (2 * h + 0.5, 1.5, 0.5), (0, -0.3, 0), F)
        coursed(F, h, 1.0, TOP - 0.4)
        for y in (S1, S2):
            k.cornice(trim, F, -h, h, [(0, y - 0.25), (0.3, y), (0.35, y + 0.25), (0, y + 0.4)], True)
        crown(F, h, TOP)
        k.box(trim, (2 * h - 0.3, 1.3, 0.5), (0, TOP + 0.05, -0.6), F)
        if h < 3 and not front:
            continue
        cols = [e * s for s in (15.7, 20.8, 25.9) for e in (-1, 1)] if front else spread(-h, h, 5.2) if side else [0]
        for s in cols:
            single(F, s, 3.6, 6.2, 0.7)
            pair(F, s, 8.9, 11.9, 1.05, 0, True)
            pair(F, s, 14.7, 16.9, 0.9)
    k.poly(flat, *[(x, TOP + 0.1, z) for x, z in A][::-1])
    for x, z in ((27.2, -28.4), (27.2, 29.8), (14.2, 29.8), (14.2, -28.4)):
        k.box(trim, (1.9, 1.7, 1.9), (x, TOP, z))
        k.box(trim, (1.5, 1.5, 1.5), (x, TOP + 1.7, z), None, 0.35)
        k.ball(trim, 0.55, (x, TOP + 3.2, z), segs=8, rings=5)

    # ---- the pavilion: three gates, a balcony on brackets, four great columns, the pediment.
    F, H, D = facing(28.2, Z, 1, 0), 13.6, 5.0
    P = facing(33.2, Z, 1, 0)
    for e in (-1, 1):
        G = facing(30.7, Z + e * H, 0, e)
        coursed(G, 2.5, 1.0, 25.0)
        k.box(foot, (5.4, 1.5, 0.5), (0, -0.3, 0), G)
        k.cornice(trim, G, -2.5, 2.5, [(0, S1 - 0.25), (0.3, S1), (0.35, S1 + 0.25), (0, S1 + 0.4)], True)
        single(G, 0, 4.2, 6.0, 0.45)
    k.box(foot, (2 * H + 0.5, 1.5, 0.5), (0, -0.3, 0), P)
    for a, b, m, w, sp, t in ((-13.6, -8.55, -11.0, 0.9, 5.0, 0.8), (-8.55, -2.85, -5.7, 1.65, 4.4, 1.6), (-2.85, 2.85, 0, 1.65, 4.4, 1.6), (2.85, 8.55, 5.7, 1.65, 4.4, 1.6), (8.55, 13.6, 11.0, 0.9, 5.0, 0.8)):
        k.arch(stone, P, a, b, 0.4 if w > 1 else 1.0, S1, m, w, sp, 0.4 if w > 1 else 2.0, t, 10, (0.2, 0.12), back=dark if w > 1 else trim)
        rays(P, m, sp, w + 0.22, 9 if w > 1 else 7, 0.02, 1.0)
        if w > 1:
            for q in (-1.05, -0.35, 0.35, 1.05):
                k.pipe(iron, [P(m + q, 0.4, -1.1), P(m + q, sp + math.sqrt(w * w - q * q) - 0.05, -1.1)], 0.07, 4, caps=False)
            for y in (2.4, 4.4):
                k.box(iron, (2 * w, 0.14, 0.1), (m, y, -1.1), P)
        else:
            statue(k, white, P(m, 2.0, -0.4), 2.7, 0, triangles=200)
    for j in range(1, 8):
        for a, b in ((-13.6, -12.1), (-9.7, -7.6), (-3.8, -1.9), (1.9, 3.8), (7.6, 9.7), (12.1, 13.6)):
            ledge(k, joint, P, a, b, 0.4 + j * 0.92, 0.05, 0, 0.015)
    for s in (-12.4, -8.55, -2.85, 2.85, 8.55, 12.4):
        k.box(trim, (1.1, 0.7, 1.5), (s, S1 - 0.9, 0.6), P, 0.0)
        k.box(trim, (0.95, 1.0, 0.9), (s, S1 - 1.8, 0.35), P, -0.3)
    k.box(trim, (2 * H + 0.4, 0.5, 1.7), (0, S1 - 0.2, 0.7), P)
    rail(k, trim, P, -H + 0.2, H - 0.2, S1 + 0.3, 1.15, 1.25, 0.42)
    for s in (-13.4, -8.55, -2.85, 2.85, 8.55, 13.4):
        k.box(trim, (0.9, 1.3, 0.6), (s, S1 + 0.25, 1.25), P)
    leaf, bloom = mat("bh_leaf", 0x4F7038, 0.9), mat("bh_bloom", 0xB23A34, 0.9)
    for i, s in enumerate((-13.0, -5.7, 0, 5.7, 13.0)):
        k.ball(leaf, 0.75, P(s, S1 + 1.75, 1.3), (1, 0.55, 0.8), 7, 4)
        for q in (-0.45, 0, 0.45):
            k.ball(bloom, 0.2, P(s + q, S1 + 1.95, 1.65), segs=5, rings=3)
    # (The upper storey: a wall set back behind the columns.)
    U = facing(31.0, Z, 1, 0)
    coursed(U, H, S1, 22.0)
    k.poly(trim, P(-H, S1 + 0.3, 0.2), P(H, S1 + 0.3, 0.2), P(H, S1 + 0.3, -2.3), P(-H, S1 + 0.3, -2.3))
    k.poly(trim, P(-H, 21.4, 0.0), P(H, 21.4, 0.0), P(H, 21.4, -2.3), P(-H, 21.4, -2.3))
    for s in (-5.7, 0, 5.7):
        arched(k, trim, U, s, 10.4, 17.6, 2.15, 0.08, 12)
        arched(k, stone, U, s, 10.4, 17.3, 1.9, 0.12, 12)
        for e in (-1, 1):
            arched(k, glass, U, s + e * 0.88, 10.6, 15.8, 0.74, 0.17, 8)
            order(k, trim, U, s + e * 1.78, 0.3, 10.4, 15.2, 0.15, 6)
        order(k, trim, U, s, 0.3, 10.4, 15.2, 0.15, 6)
        k.grid(trim, [disc(U, q, d, s, 16.35, 10) for q, d in ((0.62, 0.14), (0.62, 0.24), (0.42, 0.24))], True)
        k.poly(glass, *disc(U, 0.42, 0.19, s, 16.35, 10))
        rays(U, s, 15.4, 2.2, 9, 0.02, 0.8)
        k.box(trim, (4.4, 0.4, 0.5), (s, 10.1, 0.2), U)
    for e in (-1, 1):
        s = e * 10.7
        k.poly(joint, *[U(s + math.cos(math.pi * i / 8) * 0.95, 14.6 + math.sin(math.pi * i / 8) * 0.95, 0.06) for i in range(9)], U(s - 0.95, 11.0, 0.06), U(s + 0.95, 11.0, 0.06))
        k.box(trim, (2.3, 0.4, 1.0), (s, 10.6, 0.4), U)
        statue(k, white, U(s, 11.0, 0.5), 3.3, 0 if e > 0 else 1, triangles=360)
        k.box(trim, (2.3, 0.9, 0.2), (s, 17.0, 0.06), U)
        k.box(joint, (1.9, 0.55, 0.1), (s, 17.2, 0.14), U)
        # The pavilion's corner piers.
        k.box(stone, (2.4, 21.6 - S1, 2.5), (e * 12.4, S1, -1.05), P)
        for j in range(1, 13):
            k.box(joint, (2.44, 0.05, 2.54), (e * 12.4, S1 + 1.2 + j * 0.92, -1.05), P)
        k.box(trim, (2.9, 0.8, 2.8), (e * 12.4, S1 + 0.3, -1.0), P)
        k.box(trim, (2.7, 1.5, 2.7), (e * 12.4, 19.9, -1.0), P, -0.12)
        k.box(trim, (3.1, 0.3, 3.1), (e * 12.4, 21.2, -1.0), P)
    for s in (-8.55, -2.85, 2.85, 8.55):
        k.box(trim, (2.1, 0.9, 1.9), (s, S1 + 0.3, -0.75), P)
        order(k, trim, P, s, -0.75, S1 + 1.2, 21.5, 0.74, 14)
    E = [(33.5, Z - H - 0.3), (33.5, Z + H + 0.3), (28.0, Z + H + 0.3), (28.0, Z - H - 0.3)]
    for G, h in edges(E):
        if G(0, 0, 0)[0] < 28.1:
            continue
        wall(k, trim, G, -h, h, 21.4, 24.6, 0, 3.4)
        ledge(k, trim, G, -h, h, 22.2, 0.18, 0, 0.12)
        crown(G, h, 25.2, 1.5)
    # (Where the building's Latin title stands: a plain recessed strip.)
    k.poly(joint, P(-8.6, 22.8, 0.33), P(8.6, 22.8, 0.33), P(8.6, 23.6, 0.33), P(-8.6, 23.6, 0.33))
    k.poly(stone, P(-8.5, 22.86, 0.35), P(8.5, 22.86, 0.35), P(8.5, 23.54, 0.35), P(-8.5, 23.54, 0.35))
    AP = 30.6
    k.grid(stone, [[P(mix(-H - 0.6, H + 0.6, i / 10) * (1 - j / 5), mix(25.2, AP - 0.4, j / 5), 0.1) for i in range(11)] for j in range(6)], angle=20)
    # The mountains carved in it, in facets.
    for i, (s, y, w, hh) in enumerate(((-6.8, 25.6, 2.6, 1.5), (-3.2, 25.6, 3.0, 3.0), (0.6, 25.6, 3.2, 3.8), (4.2, 25.6, 3.0, 2.6), (7.6, 25.6, 2.2, 1.2))):
        k.poly(foot, P(s - w, y, 0.13), P(s, y, 0.3), P(s - 0.3, y + hh, 0.16))
        k.poly(trim, P(s, y, 0.3), P(s + w, y, 0.13), P(s - 0.3, y + hh, 0.16))
    for e in (-1, 1):
        k.grid(trim, [[P(e * (H + 2.0), 25.2, d), P(0, AP + 0.6, d)] for d in (-5.0, 1.7)] + [[P(e * (H + 2.0), 24.6, 1.7), P(0, AP - 0.2, 1.7)], [P(e * (H + 1.4), 24.8, 0.3), P(0, AP - 0.4, 0.3)]], angle=20)
        for i in range(15):
            t = (i + 0.6) / 15.4
            k.box(trim, (0.4, 0.45, 1.0), (e * (H + 1.2) * (1 - t), mix(24.7, AP - 0.75, t), 0.75), P)
        # A griffin on each corner.
        c = P(e * 12.6, 26.6, -0.5)
        k.box(trim, (2.4, 1.6, 2.4), (c[0], 25.2, c[2]))
        # ( sitting up on its haunches, wings raised behind it, looking out along the front )
        o = lambda u, y, x=0.0: (c[0] + x, 26.8 + y, c[2] + e * u)  # noqa: E731,B023
        k.pipe(white, [o(-0.75, 0.35), o(-0.55, 0.75), o(0.0, 1.35), o(0.35, 1.95), o(0.45, 2.45)], [0.42, 0.62, 0.55, 0.42, 0.3], 8)
        k.ball(white, 0.36, o(0.62, 2.72), (0.85, 0.95, 1.15), 8, 5)
        k.pipe(white, [o(0.85, 2.72), o(1.1, 2.6), o(1.12, 2.42)], [0.17, 0.11, 0.03], 5)
        for q in (-0.36, 0.36):
            k.pipe(white, [o(0.35, 1.5, q), o(0.62, 0.8, q), o(0.68, 0.0, q)], [0.2, 0.15, 0.17], 6)
            k.pipe(white, [o(-0.5, 0.6, q * 1.3), o(-0.1, 0.25, q * 1.4), o(0.25, 0.1, q * 1.4)], [0.36, 0.22, 0.14], 6)
            fan = [o(0.15, 1.7, q), o(-0.25, 3.5, q * 2.2), o(-0.75, 3.7, q * 2.4), o(-1.15, 3.3, q * 2.3), o(-1.35, 2.7, q * 2.0), o(-1.2, 2.0, q * 1.6), o(-0.6, 1.4, q * 1.1)]
            k.poly(white, *fan)
            k.poly(white, *fan[::-1])
    k.box(trim, (4.2, 1.3, 2.0), (0, AP + 0.2, -0.3), P)
    statue(k, white, P(0, AP + 1.5, -0.3), 4.6, 0, triangles=520)
    k.pipe(white, [P(-1.0, AP + 2.4, 0), P(-1.5, AP + 7.2, 0)], [0.12, 0.05], 5)
    k.poly(white, P(-1.45, AP + 7.0, 0), P(-1.2, AP + 4.4, 0), P(-0.7, AP + 4.6, 0.1))
    for s in (-1.7, 1.7):
        statue(k, white, P(s, AP + 1.4, 0), 2.6, 1, triangles=260)

    # ---- the drum: a square with its corners cut, a curved gable on each side, the copper dome, the golden lantern.
    q = 0.66
    shape = lambda r, q=q, x=-1.0: [(x + a * r, Z + b * r) for a, b in ((1, -q), (1, q), (q, 1), (-q, 1), (-1, q), (-1, -q), (-q, -1), (q, -1))]  # noqa: E731
    k.box(trim, (25.0, 4.6, 25.0), (-1.0, TOP, Z), None, 0.06)
    for y0, y1, r in ((23.4, 27.0, 11.6), (27.0, 41.6, 10.6)):
        for F, h in edges(shape(r)):
            wall(k, stone, F, -h, h, y0, y1, 0, 3.4)
            for j in range(1, int((y1 - y0) / 0.92)):
                ledge(k, joint, F, -h, h, y0 + j * 0.92, 0.05, 0, 0.015)
    k.band(trim, shape(10.6), [(1.1, 26.9), (1.1, 27.4), (0.3, 27.7), (0, 27.8)])
    k.band(trim, shape(10.6), [(0, 32.9), (0.3, 33.0), (0.3, 33.5), (0, 33.6)])
    k.band(trim, shape(10.6), [(0, 39.6), (0.2, 39.7), (0.2, 40.4), (0.7, 40.7), (1.3, 41.0), (1.35, 41.5), (0, 41.8)])
    for F, h in edges(shape(10.6)):
        teeth_row(k, trim, F, h, 40.2, 0.4, 0.85, 0.34, 0.45, 0.6)
        if h < 5:
            k.box(trim, (2.2, 2.2, 0.25), (0, 35.6, 0.05), F)
            continue
        for i in range(5):
            s = (i - 2) * 2.35
            arched(k, trim, F, s, 34.2, 38.9, 0.98, 0.05, 8)
            arched(k, glass, F, s, 34.4, 38.6, 0.78, 0.11, 8)
            for e in (-1, 1):
                order(k, trim, F, s + e * 1.17, 0.18, 34.2, 37.8, 0.16, 6)
        # The curved gable.
        n = 14
        arc = [(-7.2 + 14.4 * i / n, 41.7 + 3.1 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        k.poly(stone, *[F(s, y, 0.35) for s, y in arc])
        k.grid(trim, [[F(s * a, 41.7 + (y - 41.7) * a + b, d) for s, y in arc] for a, b, d in ((0.93, -0.1, 0.4), (0.95, 0.0, 0.9), (1.04, 0.25, 1.35), (1.05, 0.55, 1.35), (1.0, 0.7, -2.0))], angle=30)
        k.grid(trim, [disc(F, r, 0.6, 0, 43.0, 14) for r in (0.95, 0.7)], True)
        for e in (-1, 1):
            k.pipe(trim, [F(e * q, 42.95 - 0.62 * t, 0.5) for t, q in ((0, 1.0), (0.35, 2.2), (0.75, 3.6), (1.2, 5.0))], [0.3, 0.24, 0.18, 0.1], 5)
    prof = [(10.3, 41.8), (10.0, 43.4), (9.7, 44.6), (9.2, 46.6), (8.3, 48.7), (6.9, 50.5), (5.0, 51.9), (3.1, 52.6)]
    rings = [[(x, y, z) for x, z in shape(r, mix(q, 0.42, i / 7))] for i, (r, y) in enumerate(prof)]
    k.grid(trim, rings[:3], True, 25)
    k.grid(copper, rings[2:], True, 40)
    for i in range(8):
        k.pipe(copper2, [g[i] for g in rings[2:]], 0.2, 4, caps=False)
    for i in range(8):
        a, b = i, (i + 1) % 8
        for t in ((0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88) if i % 2 == 0 else (0.33, 0.67)):
            k.pipe(copper2, [tuple(mix(u, v, t) for u, v in zip(g[a], g[b])) for g in rings[2:]], 0.07, 3, caps=False)
        if i % 2 == 0:
            # A dormer in dark metal, and a golden rib up from it.
            m = tuple(mix(u, v, 0.5) for u, v in zip(rings[3][a], rings[3][b]))
            nx, nz = m[0] + 1.0, m[2] - Z
            l = math.hypot(nx, nz)
            G = facing(m[0], m[2], nx / l, nz / l)
            k.box(dark, (1.7, 2.3, 2.4), (0, 46.7, -0.9), G)
            k.pipe(copper2, [G(0, 48.9, -2.6), G(0, 49.2, 0.4)], [1.0, 1.0], 8)
            k.poly(glass, *[G(math.cos(TAU * j / 10) * 0.62, 48.0 + math.sin(TAU * j / 10) * 0.8, 0.33) for j in range(10)])
        else:
            for g, gg in zip(rings[3:], rings[4:]):
                for t in (0.35, 0.65):
                    k.pipe(gold, [tuple(mix(u, v, t) for u, v in zip(p[a], p[b])) for p in (g, gg)], 0.13, 4, caps=False)
    k.turned(gold, [(3.3, 52.4), (3.4, 52.9), (2.4, 53.2)], 8, (-1.0, 0, Z), turn=math.pi / 8, angle=20)
    k.turned(dark, [(1.7, 53.0), (1.7, 57.0)], 8, (-1.0, 0, Z), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(gold if i % 2 else trim, [(-1.0 + math.cos(a) * 2.05, 53.0, Z + math.sin(a) * 2.05), (-1.0 + math.cos(a) * 2.05, 57.2, Z + math.sin(a) * 2.05)], 0.24, 5, caps=False)
    k.turned(gold, [(2.6, 57.0), (2.7, 57.5), (2.1, 57.9), (2.0, 58.6), (1.4, 59.6), (0.5, 60.3), (0.4, 60.8), (0.6, 61.1), (0.1, 61.5)], 8, (-1.0, 0, Z), turn=math.pi / 8, angle=30)
    k.box(gold, (0.24, 2.6, 0.24), (-1.0, 61.4, Z))
    k.box(gold, (0.24, 0.24, 1.6), (-1.0, 62.7, Z))

    # ---- the round hall on the river's side, on open arches; the shields of the cantons under its cornice.
    curve = [(-28.6, 18.4), (-32.6, 13.6), (-35.0, 8.4), (-36.1, 3.4), (-36.1, -2.4), (-34.6, -8.2), (-32.0, -13.6), (-28.4, -19.4)]
    low = -7.0
    shields = [mat("bh_sh%d" % i, c, 0.8) for i, c in enumerate((0xB8322C, 0x2F5D9C, 0xE0C04A, 0x2E2E30, 0xE8E4DA))]
    for i, (a, b) in enumerate(zip(curve, curve[1:])):
        dx, dz = b[0] - a[0], b[1] - a[1]
        h = math.hypot(dx, dz) / 2
        n = (dz / 2 / h, -dx / 2 / h)
        if n[0] * (a[0] + 10) + n[1] * a[1] < 0:
            n = (-n[0], -n[1])
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, *n)
        k.arch(stone, F, -h, h, low, 0.6, 0, h * 0.66, low + 3.6, low, 1.4, 8, (0.35, 0.15), back=dark)
        coursed(F, h, 0.6, TOP + 1.0)
        for y in (0.6, 5.2):
            k.cornice(trim, F, -h - 0.15, h + 0.15, [(0, y - 0.25), (0.35, y), (0.4, y + 0.3), (0, y + 0.45)], False)
        for s in (-h * 0.5, 0, h * 0.5):
            pane(k, trim, glass, F, s, 1.9, 0.45, 2.0, 0.2)
        k.box(trim, (2 * h + 0.3, 0.45, 1.5), (0, 6.2, 0.7), F)
        rail(k, trim, F, -h, h, 6.6, 1.1, 1.3, 0.55)
        single(F, 0, 7.6, 12.2, 1.1)
        k.grid(trim, [disc(F, g, d, 0, 15.2, 12) for g, d in ((1.15, 0.03), (1.15, 0.3), (0.8, 0.3))], True)
        k.poly(glass, *disc(F, 0.8, 0.1, 0, 15.2, 10))
        for j in range(4):
            s = (j - 1.5) * h * 0.5
            k.box(shields[(i * 4 + j * 3) % 5], (0.75, 0.9, 0.2), (s, 18.0, 0.25), F, 0.0)
            k.box(shields[(i + j) % 4 + 1], (0.75, 0.42, 0.22), (s, 18.0, 0.27), F)
        order(k, trim, F, -h, 0.35, 6.6, 17.2, 0.5, 10)
        k.box(trim, (1.2, 1.0, 1.2), (-h, 17.2, 0.3), F)
        k.cornice(trim, F, -h - 0.4, h + 0.4, [(0, TOP - 0.2), (0.4, TOP), (1.2, TOP + 0.4), (1.25, TOP + 0.8), (0, TOP + 0.95)], False)
        rail(k, trim, F, -h, h, TOP + 0.9, 1.2, 0.3, 0.8)
        k.box(trim, (1.0, 1.5, 1.0), (-h, TOP + 0.8, 0.2), F)
        if i:
            statue(k, white, F(-h, TOP + 2.3, 0.2), 2.6, i % 2, triangles=200)
    k.poly(flat, *[(x, TOP + 0.9, z) for x, z in curve], (-19.4, TOP + 0.9, -19.0), (-19.4, TOP + 0.9, 18.0))
    k.grid(copper, [[(-22 + math.cos(t) * r * 0.75, y, Z + math.sin(t) * r) for t in [math.pi / 2 + math.pi * j / 10 for j in range(11)]] for r, y in ((13.6, TOP + 1.0), (9, 22.4), (3, 23.6))], angle=40)
    # Its two towers.
    for z0, z1 in ((17.4, 28.0), (-29.2, -18.8)):
        x0, x1 = -29.6, -18.8
        for _, F, h in onto(x0, x1, z0, z1):
            coursed(F, h, low, 28.0)
            for y in (0.4, 5.2, 13.2, 19.2):
                k.cornice(trim, F, -h, h, [(0, y - 0.25), (0.3, y), (0.35, y + 0.3), (0, y + 0.45)], True)
            for y0, y1, w in ((2.0, 4.0, 0.7), (7.6, 11.2, 0.9), (15.0, 17.4, 0.85)):
                pair(F, 0, y0, y1, w)
            for s in (-1.9, 0, 1.9):
                arched(k, trim, F, s, 21.4, 25.4, 0.85, 0.05, 8)
                arched(k, glass, F, s, 21.6, 25.1, 0.64, 0.11, 8)
            crown(F, h, 28.2, 1.2)
        cx, cz, r = (x0 + x1) / 2, (z0 + z1) / 2, 4.9
        pr = [(1.0, 28.2), (1.0, 29.0), (0.95, 29.2), (0.93, 30.6), (0.82, 32.0), (0.62, 33.2), (0.34, 34.0), (0.1, 34.3)]
        rg = [[(cx + a * r * w, y, cz + b * r * w) for a, b in ((1, -q), (1, q), (q, 1), (-q, 1), (-1, q), (-1, -q), (-q, -1), (q, -1))] for w, y in pr]
        k.grid(trim, rg[:3], True, 25)
        k.grid(copper, rg[2:], True, 40)
        for i in range(8):
            k.pipe(copper2, [g[i] for g in rg[2:]], 0.14, 4, caps=False)
        k.turned(gold, [(0.5, 34.2), (0.55, 34.6), (0.15, 35.0)], 8, (cx, 0, cz))
        k.pipe(white, [(cx, 34.8, cz), (cx, 41.0, cz)], 0.07, 4)
        red, cross = mat("bh_flag", 0xC8242B, 0.9), mat("bh_cross", 0xF3F1EC, 0.9)
        wave = lambda u, y: (cx - 0.05 - u * 2.0, y, cz + 0.22 * math.sin(u * 4.2))  # noqa: E731,B023
        k.grid(red, [[wave(i / 6, y) for i in range(7)] for y in (40.8, 38.8)], angle=60)
        for u0, u1, y0, y1 in ((0.42, 0.58, 39.15, 40.45), (0.24, 0.76, 39.62, 39.98)):
            for o in (-0.03, 0.03):
                k.grid(cross, [[(p[0], p[1], p[2] + o) for p in (wave(mix(u0, u1, i / 2), y) for i in range(3))] for y in (y1, y0)], angle=60)

    # ---- the galleries to its neighbours: open arches below, a loggia above.
    for e, z0 in ((-1, 26.4), (1, 26.2)):
        for x0, x1, a in ((14.2, 20.6, 29.3 if e < 0 else 30.7), (-9.8, -2.6, z0)):
            l = 40.6 - a
            for x, n in ((x1, 1), (x0, -1)):
                F = facing(x, e * (a + l / 2), n, 0)
                m = 2
                w = l / m
                for i in range(m):
                    s = -l / 2 + (i + 0.5) * w
                    k.arch(stone, F, s - w / 2, s + w / 2, 0, S1, s, w / 2 - 0.65, 4.2, 0, 0.8, 10, (0.3, 0.12), rear=True)
                    k.box(trim, (1.5, 0.4, 1.1), (s - w / 2, 4.0, -0.35), F)
                k.box(trim, (l, 0.5, 0.5), (0, S1, 0.05), F)
                m = 5
                w = l / m
                for i in range(m):
                    s = -l / 2 + (i + 0.5) * w
                    k.arch(stone, F, s - w / 2, s + w / 2, 11.4, 13.4, s, w / 2 - 0.22, 11.6, 11.4, 0.5, 8, (0.12, 0.08), rear=True)
                    order(k, trim, F, s - w / 2, -0.25, S1 + 1.3, 11.5, 0.24, 8)
                k.box(stone, (l, 1.0, 0.45), (0, S1 + 0.4, -0.25), F)
                for i in range(int(l / 0.8)):
                    k.ball(leaf, 0.42, F(-l / 2 + 0.4 + i * 0.8, S1 + 1.4, 0.15), (1, 0.6, 0.7), 5, 3)
                    if i % 2:
                        k.ball(bloom, 0.16, F(-l / 2 + 0.4 + i * 0.8, S1 + 1.6, 0.42), segs=4, rings=3)
                k.cornice(trim, F, -l / 2, l / 2, [(0, 13.2), (0.2, 13.3), (0.6, 13.8), (0.6, 14.1), (0, 14.2)], False)
            mx = (x0 + x1) / 2
            k.poly(trim, *[(x, S1, e * z) for x, z in ((x0, a), (x1, a), (x1, a + l), (x0, a + l))])
            k.grid(copper2, [[(x, y, e * z) for z in (a, a + l)] for x, y in ((x0 - 0.5, 14.1), (mx, 15.6), (x1 + 0.5, 14.1))], angle=20)
    return k.node("bundeshaus", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the clock tower
def dial(k, F, face, line, y, r, d, s=0.0, sun=True):
    """A great dial: gold rings, twelve numerals as gold strokes, hands with suns on them."""
    k.poly(face, *disc(F, r, d, s, y, 36))
    for q, w in ((1.0, 0.035), (0.76, 0.022), (0.66, 0.014)):
        k.grid(line, [disc(F, r * q * (1 - w), d + 0.05, s, y, 36), disc(F, r * q, d + 0.05, s, y, 36)], True)
    for i in range(12):
        a = TAU * i / 12
        n = (1, 2, 3, 2, 1, 2, 3, 3, 2, 1, 2, 2)[i]
        for j in range(n):
            b = a + (j - (n - 1) / 2) * 0.075
            u, v = math.cos(b), math.sin(b)
            p, q0, q1 = 0.016 * r, r * 0.8, r * 0.94
            k.poly(line, F(s + u * q0 - v * p, y + v * q0 + u * p, d + 0.06), F(s + u * q0 + v * p, y + v * q0 - u * p, d + 0.06), F(s + u * q1 + v * p, y + v * q1 - u * p, d + 0.06), F(s + u * q1 - v * p, y + v * q1 + u * p, d + 0.06))
    for a, l in ((0.5, 0.86), (3.6, 0.6)):
        u, v = math.cos(a), math.sin(a)
        k.pipe(line, [F(s - u * r * 0.2, y - v * r * 0.2, d + 0.16), F(s + u * r * l, y + v * r * l, d + 0.16)], [0.045 * r * 0.6, 0.02 * r], 4)
        if sun:
            c = (s + u * r * l * 0.72, y + v * r * l * 0.72)
            k.poly(line, *[F(c[0] + math.cos(TAU * j / 16) * r * (0.12 if j % 2 else 0.07), c[1] + math.sin(TAU * j / 16) * r * (0.12 if j % 2 else 0.07), d + 0.2) for j in range(16)])
    k.poly(line, *[F(s + math.cos(TAU * j / 16) * r * (0.15 if j % 2 else 0.07), y + math.sin(TAU * j / 16) * r * (0.15 if j % 2 else 0.07), d + 0.22) for j in range(16)])


def zytglogge():
    # heading 88.25: x east down the Kramgasse, z south; the way through it runs along x.
    k = Kit()
    stone, quoin, dark = mat("zg_stone", 0x9C9A88, 0.95), mat("zg_quoin", 0x86857A, 0.95), mat("zg_dark", 0x33332F, 0.9)
    white, soffit, joint = mat("zg_white", 0xE4E1D8, 0.92), mat("zg_soffit", 0xC2C1B8, 0.92), mat("zg_joint", 0x72716A, 0.96)
    black, gold, copper = mat("zg_black", 0x1E2126, 0.5, 0.1), mat("zg_gold", 0xD8AC45, 0.35, 0.55), mat("zg_copper", 0x7FB09E, 0.7, 0.05)
    red, blue, rose = mat("zg_red", 0x9E3B34, 0.8), mat("zg_blue", 0x7C93A8, 0.85), mat("zg_rose", 0xC98F78, 0.9)
    tiles = [mat("zg_tile%d" % i, c, 0.88) for i, c in enumerate((0x8E4C38, 0x7E4433, 0x9C5A42, 0x6F3E30))]
    glass = mat("zg_glass", 0x434C52, 0.3, 0.2)
    M = 13.4
    # ---- the foot, thicker than the rest, the arch through it.
    x0, x1, z0, z1 = -6.6, 6.5, -5.6, 5.2
    for name, F, h in onto(x0, x1, z0, z1):
        if name in "EW":
            c = 0.2 if name == "E" else -0.2
            k.arch(stone, F, -h, h, 0, 6.0, c, 2.15, 3.1, 0, 6.6, 12, (0.55, 0.12), inside=quoin)
            wall(k, stone, F, -h, h, 6.0, M, 0, 3)
        else:
            wall(k, stone, F, -h, h, 0, M, 0, 3)
        for s in (-h + 0.75, h - 0.75):
            upright(k, stone, F, s, 0, M - 0.8, 1.5, 0, 0.22)
        k.cornice(stone, F, -h, h, [(0, 5.7), (0.22, 5.8), (0.3, 6.1), (0, 6.25)], True)
        k.cornice(quoin, F, -h, h, [(0, M - 0.9), (0.2, M - 0.8), (0.5, M - 0.35), (0.85, M - 0.2), (0.85, M + 0.05), (0, M + 0.35)], True)
        k.box(quoin, (2 * h + 0.3, 0.9, 0.3), (0, 0, 0.02), F) if name in "NS" else None
    for name, F, h in onto(x0, x1, z0, z1):
        if name in "NS":
            for y in (8.0,):
                for s in (-2.6, 2.6):
                    pane(k, quoin, glass, F, s, y, 0.55, 1.7, 0.2)
    k.box(quoin, (13.0, 0.25, 10.7), (-0.05, M + 0.1, -0.2))
    # ---- the shaft: grey corner stones, white plaster between them, the great dials east and west.
    a0, a1, b0, b1, E = -5.7, 5.7, -5.05, 4.75, 26.0
    for name, F, h in onto(a0, a1, b0, b1):
        wall(k, stone, F, -h, h, M, E + 1.6, 0, 3)
        for j in range(14):
            w = 1.55 if j % 2 else 1.15
            for e in (-1, 1):
                k.box(quoin, (w, 0.72, 0.12), (e * (h - w / 2), M + 0.5 + j * 0.86, 0.02), F)
        if name in "EW":
            p = h - 1.7
            k.poly(white, F(-p, M + 0.5, 0.05), F(p, M + 0.5, 0.05), F(p, E - 0.3, 0.05), F(-p, E - 0.3, 0.05))
        else:
            k.poly(white, F(-h + 1.7, M + 0.5, 0.05), F(h - 1.7, M + 0.5, 0.05), F(h - 1.7, E - 0.3, 0.05), F(-h + 1.7, E - 0.3, 0.05))
            for s, y in ((-2.0, 16.4), (2.0, 16.4), (0, 21.4)):
                pane(k, quoin, glass, F, s, y, 0.5, 1.5, 0.2, 0.05)
        # The frieze under the eaves, a grille over each bay, the wide coved eaves.
        k.cornice(quoin, F, -h, h, [(0, E - 0.4), (0.15, E - 0.3), (0.2, E), (0, E + 0.05)], True)
        for s in spread(-h, h, 2.3):
            k.box(dark, (1.4, 0.75, 0.12), (s, E + 0.35, 0.0), F)
            for q in (-0.45, -0.15, 0.15, 0.45):
                k.box(soffit, (0.1, 0.75, 0.16), (s + q, E + 0.35, 0.02), F)
            k.box(soffit, (1.4, 0.1, 0.17), (s, E + 0.68, 0.02), F)
    B = [(a1, b0), (a1, b1), (a0, b1), (a0, b0)]
    k.band(soffit, B, [(0, E + 1.2), (0.25, E + 1.3), (0.5, E + 1.7), (1.3, E + 2.05), (2.0, E + 2.15)])
    k.band(quoin, B, [(2.0, E + 2.15), (2.05, E + 2.5), (1.8, E + 2.55)])
    # The roof, sweeping up from its eaves, in rows of mixed tiles.
    cx, cz, hx, hz = 0.0, (b0 + b1) / 2, (a1 - a0) / 2, (b1 - b0) / 2
    prof = [(2.05, 28.4), (1.2, 28.95), (0.35, 29.65), (-0.5, 30.6), (-1.25, 31.7), (-1.95, 33.0), (-2.6, 34.5), (-3.1, 36.0)]
    sq = lambda d, y: [(cx + u * (hx + d), y, cz + v * (hz + d)) for u, v in ((1, -1), (1, -0.5), (1, 0), (1, 0.5), (1, 1), (0.5, 1), (0, 1), (-0.5, 1), (-1, 1), (-1, 0.5), (-1, 0), (-1, -0.5), (-1, -1), (-0.5, -1), (0, -1), (0.5, -1))]  # noqa: E731
    rows = 26
    line = []
    for i in range(rows + 1):
        t = i / rows * (len(prof) - 1)
        j = min(len(prof) - 2, int(t))
        line.append(sq(mix(prof[j][0], prof[j + 1][0], t - j), mix(prof[j][1], prof[j + 1][1], t - j)))
    for i in range(rows):
        for s in range(16):
            n = (s + 1) % 16
            k.poly(tiles[(i * 7 + s * 5 + (i * s) % 3) % 4], line[i][s], line[i][n], line[i + 1][n], line[i + 1][s])
    for u, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        k.pipe(tiles[3], [(cx + u * (hx + d), y + 0.05, cz + v * (hz + d)) for d, y in prof], 0.16, 4, caps=False)
    for name, F, h in onto(a0, a1, b0, b1):
        # A dormer on each side, its round head in grey stone.
        k.box(soffit, (1.5, 2.0, 2.6), (0, 30.0, -1.3), F)
        k.pipe(tiles[1], [F(0, 31.9, 0.15), F(0, 32.2, -2.8)], [0.86, 0.86], 10)
        arched(k, white, F, 0, 30.3, 32.35, 0.62, 0.04, 8)
        arched(k, glass, F, 0, 30.5, 32.15, 0.45, 0.08, 8)
        for e in (-1, 1):
            c = F(e * 0.95, 0, -0.1)
            k.box(soffit, (0.3, 1.6, 0.3), (c[0], 30.0, c[2]), taper=0.2)
            k.ball(soffit, 0.2, (c[0], 31.8, c[2]), segs=6, rings=4)
    # The bell turret: copper foot, four posts, the golden man at the hour bell, the thin green spire.
    sq4 = lambda r, y: [(cx + r, y, cz - r), (cx + r, y, cz + r), (cx - r, y, cz + r), (cx - r, y, cz - r)]  # noqa: E731
    k.grid(copper, [sq4(2.55, 35.8), sq4(2.6, 36.2), sq4(1.9, 36.6), sq4(1.75, 37.0)], True, 25)
    k.poly(copper, *sq4(1.75, 37.0))
    for u in (-1, 1):
        for v in (-1, 1):
            k.box(dark, (0.34, 2.9, 0.34), (cx + u * 1.5, 36.9, cz + v * 1.5))
    for q in (-1, 1):
        k.box(dark, (3.2, 0.2, 0.2), (cx, 38.0, cz + q * 1.5))
        k.box(dark, (0.2, 0.2, 3.2), (cx + q * 1.5, 38.0, cz))
    k.turned(mat("zg_bell", 0x6B5A38, 0.45, 0.6), [(1.0, 37.5), (0.95, 37.9), (0.62, 38.7), (0.4, 39.1), (0.05, 39.2)], 10, (cx, 0, cz), angle=40)
    statue(k, gold, (cx + 1.0, 37.0, cz), 2.2, 0, triangles=260)
    k.poly(dark, *sq4(1.9, 39.7)[::-1])
    k.grid(copper, [sq4(1.85, 39.6), sq4(2.25, 39.8), sq4(2.2, 40.0), sq4(1.65, 40.5), sq4(1.3, 41.4), sq4(0.95, 43.6), sq4(0.5, 48.0), sq4(0.12, 52.6)], True, 25)
    for u in (-1, 1):
        for v in (-1, 1):
            k.pipe(mat("zg_copper2", 0x9AC4B4, 0.7, 0.05), [(cx + u * r, y, cz + v * r) for r, y in ((1.65, 40.5), (1.3, 41.4), (0.95, 43.6), (0.5, 48.0), (0.12, 52.6))], 0.07, 4, caps=False)
    k.ball(gold, 0.36, (cx, 52.9, cz), segs=10, rings=6)
    k.pipe(gold, [(cx, 53.1, cz), (cx, 54.8, cz)], 0.05, 4)
    k.poly(gold, (cx - 0.1, 54.2, cz), (cx - 1.1, 54.0, cz), (cx - 0.9, 54.35, cz), (cx - 1.1, 54.7, cz), (cx - 0.1, 54.5, cz))
    k.poly(gold, (cx - 0.1, 54.5, cz), (cx - 1.1, 54.7, cz), (cx - 0.9, 54.35, cz), (cx - 1.1, 54.0, cz), (cx - 0.1, 54.2, cz))
    # ---- the east face.
    F = facing(a1, cz, 1, 0)
    dial(k, F, black, gold, 19.7, 3.35, 0.14)
    k.box(quoin, (1.5, 0.35, 0.3), (0, 23.45, 0.1), F, 0.2)
    k.ball(quoin, 0.42, F(0, 24.3, 0.2), (1, 1.1, 0.6), 10, 6)
    for e in (-1, 1):
        k.pipe(quoin, [F(e * (0.5 + 2.7 * t), 15.6 - 0.75 * math.sin(math.pi * t) + 0.9 * t, 0.2) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], [0.2, 0.26, 0.3, 0.3, 0.24, 0.18], 5)
        k.pipe(quoin, [F(e * 3.2, 16.5, 0.2), F(e * 3.25, 14.6, 0.2)], [0.26, 0.12], 5)
        k.pipe(quoin, [F(e * (0.4 + 2.7 * t), 24.45 - 0.7 * math.sin(math.pi * t) + 0.35 * t, 0.18) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], [0.14, 0.2, 0.24, 0.24, 0.18, 0.12], 5)
        k.pipe(quoin, [F(e * 3.1, 24.85, 0.18), F(e * 3.15, 23.2, 0.18)], [0.2, 0.08], 5)
    k.ball(quoin, 0.6, F(0, 15.0, 0.2), segs=10, rings=6)
    k.box(quoin, (1.1, 0.4, 0.4), (0, 14.1, 0.15), F, 0.3)
    G = facing(x1, 0, 1, 0)
    c = 0.2
    # The astronomical clock in its painted panel, five gods in a strip above it.
    k.poly(blue, G(c - 2.45, 6.5, 0.1), G(c + 2.45, 6.5, 0.1), G(c + 2.45, 11.2, 0.1), G(c - 2.45, 11.2, 0.1))
    for a, b, y0, y1 in ((c - 2.65, c - 2.45, 6.4, 12.6), (c + 2.45, c + 2.65, 6.4, 12.6), (c - 2.65, c + 2.65, 11.2, 11.35), (c - 2.65, c + 2.65, 6.3, 6.5)):
        k.poly(red, G(a, y0, 0.14), G(b, y0, 0.14), G(b, y1, 0.14), G(a, y1, 0.14))
    k.poly(mat("zg_sky", 0x9FAFB6, 0.9), G(c - 2.45, 11.35, 0.1), G(c + 2.45, 11.35, 0.1), G(c + 2.45, 12.6, 0.1), G(c - 2.45, 12.6, 0.1))
    skin = mat("zg_skin", 0xC9A083, 0.9)
    for i in range(5):
        s = c + (i - 2) * 0.95
        k.box((rose, red, skin, gold, rose)[i], (0.42, 0.75, 0.1), (s, 11.45, 0.12), G, 0.35)
        k.ball(skin, 0.13, G(s, 12.32, 0.16), segs=6, rings=4)
    k.poly(black, *disc(G, 2.1, 0.16, c, 8.85, 32))
    k.grid(gold, [disc(G, q, 0.2, c, 8.85, 32) for q in (2.1, 2.02)], True)
    for i in range(24):
        a = TAU * i / 24
        k.box(gold, (0.09, 0.09, 0.05), (c + math.cos(a) * 1.86, 8.8 + math.sin(a) * 1.86, 0.2), G)
    k.poly(red, *disc(G, 1.68, 0.22, c, 8.85, 28))
    k.grid(gold, [disc(G, q, 0.25, c, 8.85, 28) for q in (1.68, 1.62)], True)
    for i in range(12):
        a = TAU * i / 12
        k.box(gold, (0.1, 0.1, 0.05), (c + math.cos(a) * 1.35, 8.8 + math.sin(a) * 1.35, 0.25), G)
    k.poly(blue, *disc(G, 1.05, 0.27, c + 0.1, 8.75, 24))
    k.poly(rose, *disc(G, 0.75, 0.3, c + 0.12, 8.7, 20))
    k.poly(black, *disc(G, 0.42, 0.33, c + 0.05, 8.75, 16))
    k.grid(gold, [disc(G, q, 0.34, c + 0.25, 8.6, 20) for q in (0.98, 0.9)], True)
    for a, l in ((0.35, 1.75), (2.5, 1.2), (4.4, 0.9)):
        k.pipe(gold, [G(c, 8.85, 0.42), G(c + math.cos(a) * l, 8.85 + math.sin(a) * l, 0.42)], 0.045, 4)
    # The figures' play: a carved bay with its little roof, the jester at his bells, the bears going round.
    s = -3.35
    k.box(quoin, (1.5, 0.35, 1.0), (s, 7.4, 0.45), G)
    k.box(quoin, (1.2, 1.1, 0.8), (s, 6.3, 0.35), G, -0.6)
    k.box(dark, (1.2, 2.6, 0.2), (s, 7.75, 0.15), G)
    for e in (-1, 1):
        k.box(quoin, (0.22, 2.7, 0.7), (s + e * 0.66, 7.7, 0.4), G)
        statue(k, gold, G(s + e * 0.92, 8.4, 0.55), 0.85, 0, triangles=90)
        k.box(quoin, (0.4, 0.2, 0.5), (s + e * 0.92, 8.2, 0.5), G)
    k.pipe(quoin, [G(s + 0.75 * math.cos(math.pi * i / 6), 10.3 + 0.75 * math.sin(math.pi * i / 6), 0.45) for i in range(7)], 0.17, 5)
    k.pipe(quoin, [G(s + 0.5 * math.cos(math.pi * i / 6), 11.2 + 0.55 * math.sin(math.pi * i / 6), 0.45) for i in range(7)], 0.13, 5)
    statue(k, mat("zg_king", 0x7E5C3A, 0.8), G(s, 8.6, 0.45), 1.2, 1, triangles=130)
    statue(k, red, G(s, 10.45, 0.5), 0.85, 0, triangles=110)
    for q in (-0.42, 0, 0.42):
        k.ball(mat("zg_bear", 0x5A4230, 0.9), 0.17, G(s + q, 7.95, 0.7), (0.8, 1.2, 0.8), 6, 4)
    # The stair turret at its corner, eight-sided under a pointed cap.
    tx, tz = x1 + 0.4, 4.3
    k.turned(stone, [(1.95, 0), (1.95, 4), (1.95, 8), (1.95, 10.4), (2.15, 10.6), (2.15, 10.9), (1.95, 11.0), (1.95, 12.3), (2.35, 12.6), (2.35, 12.8)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    k.turned(quoin, [(2.4, 12.75), (1.3, 13.3), (0.5, 14.3), (0.15, 15.6), (0.25, 15.8), (0.03, 16.1)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
    for a in (-0.0, math.pi / 4, math.pi / 2):
        Q = facing(tx + math.cos(a) * 1.8, tz + math.sin(a) * 1.8, math.cos(a), math.sin(a))
        for y, h in ((2.6, 1.2), (6.4, 1.2), (11.3, 0.8)):
            k.box(dark, (0.3, h, 0.06), (0, y, 0.0), Q)
    # ---- the west face: a painting in ochre and rose round a golden dial, a small roof and windows under it.
    F = facing(a0, cz, -1, 0)
    p = hz - 1.7
    for y0, y1, x, w, m in ((M + 0.5, 25.7, 0, p, rose), (M + 0.6, 17.4, -1.8, 1.2, skin), (M + 0.6, 17.0, 1.7, 1.2, mat("zg_ochre", 0xC9A468, 0.9)), (22.6, 25.6, -1.9, 1.1, blue), (22.6, 25.6, 1.9, 1.1, skin)):
        k.poly(m, F(x - w, y0, 0.07 if w == p else 0.09), F(x + w, y0, 0.07 if w == p else 0.09), F(x + w, y1, 0.07 if w == p else 0.09), F(x - w, y1, 0.07 if w == p else 0.09))
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.box(dark if i % 2 else rose, (0.75, 0.75, 0.05), (math.cos(a) * 2.85, 19.35 + math.sin(a) * 2.85, 0.1), F)
    dial(k, F, mat("zg_ochre2", 0xD2A85E, 0.8), gold, 19.7, 2.4, 0.16)
    statue(k, skin, F(-1.7, 14.2, 0.1), 2.4, 1, triangles=110)
    statue(k, red, F(1.6, 14.2, 0.1), 2.4, 0, triangles=110)
    G = facing(x0, 0, -1, 0)
    k.poly(white, G(-3.9, 7.0, 0.08), G(3.9, 7.0, 0.08), G(3.9, 12.3, 0.08), G(-3.9, 12.3, 0.08))
    for s in (-2.4, 0, 2.4):
        pane(k, quoin, glass, G, s, 8.6, 0.6, 2.0, 0.22, 0.08)
    return k.node("zytglogge", 4.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the minster
def minster():
    # heading 264.5: x to the west front, z north; the tower stands on the front, the choir ends at x -42.
    k = Kit()
    stone, trim, shade = mat("bm_stone", 0xA69D83, 0.95), mat("bm_trim", 0xB9B098, 0.93), mat("bm_shade", 0x6F6858, 0.97)
    glass, tile, tile2 = mat("bm_glass", 0x3A4045, 0.35, 0.2), mat("bm_tile", 0x8A4B3A, 0.9), mat("bm_tile2", 0x774031, 0.9)
    door, gold, paint, blue = mat("bm_door", 0x4A2F22, 0.8), mat("bm_gold", 0xB98F45, 0.6, 0.3), mat("bm_paint", 0x9C4A38, 0.85), mat("bm_blue", 0x52687C, 0.85)
    Z = -0.4

    def ledges(G, h, ys, d=0.0, out=0.35):
        for y in ys:
            ledge(k, trim, G, -h, h, y, 0.4, d, d + out)

    def pier(G, s, w, steps, tip=0.0):
        """A buttress in steps ( top, how deep ), panelled, a pinnacle on it."""
        y0 = 0
        for y1, d in steps:
            k.box(stone, (w, y1 - y0, d), (s, y0, d / 2), G)
            k.box(trim, (w + 0.3, 0.4, d + 0.35), (s, y1 - 0.25, d / 2), G)
            for t in (-w * 0.25, w * 0.25):
                upright(k, trim, G, s + t, y0 + 1.2, y1 - 1.0, 0.16, d, d + 0.12)
            y0 = y1
        if tip:
            c = G(s, 0, steps[-1][1] / 2)
            crocket(k, trim, c[0], y0, c[2], w * 0.42, tip, 4)

    def portal(G, s, half, top, d0, rings, wide, high, painted=False):
        """A deep porch: carved rings, saints in them, two doors, the Last Judgement over the middle one."""
        outer = ogive(G, s, 0, top, half, d0, 6)
        n = len(outer)
        frame = []
        for i in range(n):
            t = i / (n - 1)
            u = min(t, 1 - t)
            e = -wide if t < 0.5 else wide
            frame.append(G(s + e, 0 if i in (0, n - 1) else mix(0, high, min(1, u / 0.3)), d0) if u <= 0.32 else G(s + mix(-wide, wide, (t - 0.32) / 0.36), high, d0))
        k.grid(stone, [frame, outer], angle=20)
        for i in range(rings):
            a, b = half * (1 - 0.1 * i), half * (1 - 0.1 * (i + 1))
            ya, yb = top - i * half * 0.13, top - (i + 1) * half * 0.13
            da, db = d0 - i * 0.7, d0 - (i + 1) * 0.7
            k.grid(trim if i % 2 else stone, [ogive(G, s, 0, ya, a, da, 6), ogive(G, s, 0, ya, a, db + 0.12, 6), ogive(G, s, 0, yb, b, db, 6)], angle=25)
            for q in ogive(G, s, top * 0.42, (ya + yb) / 2, (a + b) / 2, db + 0.35, 6)[1:-1]:
                k.box(trim, (0.5, 0.8, 0.5), (q[0], q[1] - 0.4, q[2]), taper=0.35)
            for e in (-1, 1):
                statue(k, trim, G(s + e * (a + b) / 2, 1.8, da - 0.2), 2.2, i, triangles=110)
        inn, yi, di = half * (1 - 0.1 * rings), top - rings * half * 0.13, d0 - rings * 0.7
        k.poly(shade, *ogive(G, s, 0, yi, inn, di + 0.04, 6))
        dh = min(4.4, yi * 0.5)
        k.poly(door, G(s - inn + 0.2, 0, di + 0.1), G(s + inn - 0.2, 0, di + 0.1), G(s + inn - 0.2, dh, di + 0.1), G(s - inn + 0.2, dh, di + 0.1))
        k.box(trim, (0.5, dh, 0.6), (s, 0, di + 0.2), G)
        k.box(trim, (2 * inn, 0.4, 0.6), (s, dh, di + 0.2), G)
        if painted:
            for j, (y, m, c) in enumerate(((dh + 0.5, inn * 0.88, 11), (dh + 1.9, inn * 0.7, 9), (dh + 3.3, inn * 0.45, 5))):
                k.poly((blue, paint, gold)[j], G(s - m, y, di + 0.12), G(s + m, y, di + 0.12), G(s + m * 0.9, y + 1.35, di + 0.12), G(s - m * 0.9, y + 1.35, di + 0.12))
                for i, q in enumerate(spread(s - m, s + m, 2 * m / c)):
                    k.box((gold, paint, trim, blue)[(i * 3 + j) % 4], (0.34, 0.95, 0.3), (q, y + 0.05, di + 0.2), G, 0.3)
                    k.ball(trim, 0.13, G(q, y + 1.12, di + 0.24), segs=5, rings=3)
        else:
            lancet(k, trim, glass, G, s, dh + 0.6, yi - 0.4, inn * 0.75, di + 0.06, 0.18, 2)

    # ---- the tower: square to 48 m, buttresses at its corners.
    x0, x1, z0, z1, Q = 23.0, 38.0, Z - 7.6, Z + 7.6, 48.4
    for name, G, h in onto(x0, x1, z0, z1):
        wall(k, stone, G, -h, h, 0, Q, 0, 3.6)
        ledges(G, h, (14.6, 31.6))
        for s in (-h + 1.0, h - 1.0):
            pier(G, s, 2.0, ((15.0, 3.4), (26.0, 2.6), (37.0, 1.8), (46.0, 1.0)) if name != "W" else ((26.0, 0.8), (46.0, 0.7)), 0)
            for y, d in ((19.0, 2.7), (30.0, 1.9), (39.0, 1.1)):
                c = G(s, 0, d - 0.2 if name != "W" else 0.9)
                crocket(k, trim, c[0], y, c[2], 0.5, 6.5, 3)
        tall = (17.0, 30.0) if name == "E" else (20.0, 30.6)
        lancet(k, trim, glass, G, 0, *tall, 2.2, 0.08, 0.5, 2, (21.4, 25.4) if name == "E" else ())
        peak(k, trim, G, 0, 3.0, tall[1] - 3.2, tall[1] + 2.6, 0.9, 0.3, 4)
        lancet(k, trim, glass, G, 0, 33.4, 43.0, 1.35, 0.08, 0.45, 1, (36.4, 38.6))
        # Blind tracery under the gallery: two pointed heads, circles in them.
        for s in (-3.0, 3.0):
            k.grid(trim, [ogive(G, s, 43.4, 47.2, 2.5, d, 5) for d in (0.06, 0.4)] + [ogive(G, s, 43.4, 47.6, 2.85, 0.4, 5)], angle=25)
            for q, y, r in ((-0.85, 44.4, 0.75), (0.85, 44.4, 0.75), (0, 45.8, 0.75)):
                k.grid(trim, [disc(G, r, 0.25, s + q, y, 9), disc(G, r * 0.72, 0.25, s + q, y, 9)], True)
        k.cornice(trim, G, -h, h, [(0, Q - 0.8), (0.4, Q - 0.6), (1.0, Q - 0.1), (1.0, Q + 0.3), (0, Q + 0.4)], True)
        fence(k, trim, G, -h - 0.6, h + 0.6, Q + 0.35, 1.5, 0.8, 0.85)
        for s in (-h + 1.0, 0, h - 1.0):
            c = G(s, 0, 0.7)
            crocket(k, trim, c[0], Q + 0.4, c[2], 0.5, 6.0 if s else 4.0, 3)
    k.poly(shade, (x0, Q + 0.3, z0), (x1, Q + 0.3, z0), (x1, Q + 0.3, z1), (x0, Q + 0.3, z1))
    # The octagon: two rows of windows, four slim stair turrets, a gallery hung with tracery.
    cx, cz, R, Y = (x0 + x1) / 2, Z, 6.7, 69.0
    a8 = R * math.cos(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        G = facing(cx + math.cos(a) * a8, cz + math.sin(a) * a8, math.cos(a), math.sin(a))
        h = R * math.sin(math.pi / 8)
        wall(k, stone, G, -h, h, Q, Y, 0, 3)
        lancet(k, trim, glass, G, 0, 50.2, 56.0, 1.25, 0.06, 0.34, 2)
        lancet(k, trim, glass, G, 0, 58.6, 66.0, 1.3, 0.06, 0.4, 2, (61.0,))
        ledge(k, trim, G, -h, h, 57.2, 0.4, 0, 0.4)
        k.cornice(trim, G, -h - 0.35, h + 0.35, [(0, Y - 1.3), (0.35, Y - 1.0), (1.0, Y - 0.2), (1.0, Y + 0.2), (0, Y + 0.3)], False)
        for q in spread(-h, h, 1.3):
            k.grid(trim, [disc(G, r, 0.55, q, Y - 0.85, 7) for r in (0.6, 0.4)], True)
        fence(k, trim, G, -h - 0.3, h + 0.3, Y + 0.2, 1.5, 0.85, 0.75)
        b = a + math.pi / 8
        u, v = math.cos(b), math.sin(b)
        for y, t in ((Q, 9.4), (57.4, 8.0)):
            k.box(stone, (0.85, t - 0.6, 0.85), (cx + u * (R + 0.05), y, cz + v * (R + 0.05)))
        crocket(k, trim, cx + u * (R + 0.65), Y - 0.4, cz + v * (R + 0.65), 0.42, 6.2, 3)
        for y in (54.4, 63.2):
            k.box(trim, (0.8, 0.8, 0.8), (cx + u * (R + 0.5), y - 0.8, cz + v * (R + 0.5)), taper=-0.4)
            crocket(k, trim, cx + u * (R + 0.55), y, cz + v * (R + 0.55), 0.34, 4.2, 2)
        if i % 2:
            # A stair turret on every slanting side, all openwork.
            c = (cx + math.cos(a) * (a8 + 1.3), cz + math.sin(a) * (a8 + 1.3))
            for j in range(6):
                w = TAU * j / 6
                k.pipe(trim, [(c[0] + math.cos(w) * 1.05, Q, c[1] + math.sin(w) * 1.05), (c[0] + math.cos(w) * 1.05, Y + 1.6, c[1] + math.sin(w) * 1.05)], 0.16, 4, caps=False)
            for y in [Q + 2.1 * j for j in range(11)]:
                k.turned(trim, [(1.0, y - 0.18), (1.2, y), (1.0, y + 0.18)], 6, (c[0], 0, c[1]), angle=40)
            k.turned(shade, [(0.55, Q), (0.55, Y + 1.0)], 6, (c[0], 0, c[1]), angle=20)
            k.turned(trim, [(1.35, Y + 1.5), (1.4, Y + 1.8), (0.75, Y + 3.2), (0.35, Y + 4.4), (0.16, Y + 5.6), (0.4, Y + 5.8), (0.03, Y + 6.8)], 6, (c[0], 0, c[1]), angle=20)
    k.poly(shade, *[(cx + math.cos(TAU * (i + 0.5) / 8) * R, Y + 0.2, cz + math.sin(TAU * (i + 0.5) / 8) * R) for i in range(8)])
    pierced(k, trim, cx, cz, 5.3, Y + 0.2, 98.0, 8, 9, 0.32, math.pi / 8, 0.9)
    k.turned(shade, [(3.4, Y + 0.2), (2.0, 80), (0.5, 92)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    # ---- the west porches either side of the tower's own, a gallery over them.
    W = facing(41.6, Z, 1, 0)
    for s, half, top, wide, n in ((0, 4.9, 12.6, 6.6, 5), (-11.6, 3.0, 9.4, 4.4, 3), (11.6, 3.0, 9.4, 4.4, 3)):
        portal(W, s, half, top, 0.0, n, wide, 14.0, s == 0)
    for s in (-16.4, -7.0, 7.0, 16.4):
        pier(W, s, 1.7, ((6.5, 1.9), (12.6, 1.3)), 8.4)
    k.cornice(trim, W, -16.6, 16.6, [(0, 13.4), (0.4, 13.6), (0.8, 14.0), (0.8, 14.4), (0, 14.5)], True)
    fence(k, trim, W, -16.6, 16.6, 14.4, 1.4, 0.4, 0.95)
    for s in (-11.6, 0, 11.6):
        peak(k, trim, W, s, 2.6 if s else 3.6, 9.4 if s else 12.4, 16.6 if s else 19.4, 0.5, 0.26, 5)
    k.poly(shade, W(-16.6, 14.3, 0), W(16.6, 14.3, 0), W(16.6, 14.3, -6), W(-16.6, 14.3, -6))
    for e in (-1, 1):
        G = facing(32.0, Z + e * 16.6, 0, e)
        wall(k, stone, G, -9.6, 9.6, 0, 14.0, 0, 3.4)
        lancet(k, trim, glass, G, 0, 3.6, 11.2, 2.4, 0.06, 0.36, 3)
        for s in (-9.0, 9.0):
            pier(G, s, 1.5, ((7.0, 1.8), (12.0, 1.2)), 6.5)
        k.cornice(trim, G, -9.6, 9.6, [(0, 13.4), (0.4, 13.6), (0.8, 14.0), (0.8, 14.4), (0, 14.5)], True)
        fence(k, trim, G, -9.6, 9.6, 14.4, 1.4, 0.4, 0.95)
        k.poly(tile, *[(x, y, Z + e * z) for x, y, z in ((22.6, 14.3, 16.6), (41.4, 14.3, 16.6), (41.4, 17.4, 7.6), (22.6, 17.4, 7.6))])
        G = facing(40.0, Z + e * 12.0, 1, 0)
        k.poly(stone, G(-4.6, 14.3, -1), G(4.6, 14.3, -1), G(-e * 4.6, 17.4, -1))
    # ---- the nave: chapels, aisles, flying buttresses, a tall red roof.
    a, b = -24.0, 22.6
    N = 7
    for e in (-1, 1):
        G = facing((a + b) / 2, Z + e * 16.4, 0, e)
        h = (b - a) / 2
        wall(k, stone, G, -h, h, 0, 10.4, 0, 3.4)
        k.box(shade, (2 * h, 1.2, 0.5), (0, 0, 0), G)
        k.cornice(trim, G, -h, h, [(0, 9.8), (0.4, 10.1), (0.7, 10.4), (0.7, 10.7), (0, 10.8)], False)
        fence(k, trim, G, -h, h, 10.7, 1.2, 0.4, 1.0)
        C = facing((a + b) / 2, Z + e * 6.6, 0, e)
        wall(k, stone, C, -h, h, 11.0, 20.6, 0, 3.4)
        k.cornice(trim, C, -h, h, [(0, 19.9), (0.4, 20.2), (0.8, 20.6), (0.8, 20.9), (0, 21.0)], False)
        k.poly(tile2, *[(x, y, Z + e * z) for x, y, z in ((a, 10.6, 16.0), (b, 10.6, 16.0), (b, 14.0, 6.6), (a, 14.0, 6.6))])
        for i in range(N + 1):
            x = mix(a + 0.6, b - 0.6, i / N)
            s = (x - (a + b) / 2) * (1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1)
            pier(G, s, 1.1, ((5.0, 1.0), (10.0, 0.7)), 0)
            z = Z + e * 13.0
            k.box(stone, (1.0, 7.4, 2.4), (x, 9.6, z))
            k.box(trim, (1.3, 0.35, 2.7), (x, 16.8, z))
            crocket(k, trim, x, 17.0, z, 0.55, 6.0, 3)
            pts = [(12.0, 13.6), (10.0, 16.4), (8.4, 17.8), (6.5, 18.6)]
            low, high = [(x, y, Z + e * q) for q, y in pts], [(x, 16.0 + (12.0 - q) * 0.62, Z + e * q) for q, y in pts]
            for o in (-0.32, 0.32):
                k.grid(stone, [[(p[0] + o, p[1], p[2]) for p in g] for g in (low, high)], angle=20)
            k.grid(trim, [[(p[0] + o, p[1] + 0.02, p[2]) for p in high] for o in (-0.42, 0.42)], angle=20)
            k.grid(trim, [[(p[0] + o, p[1], p[2]) for p in low] for o in (0.32, -0.32)], angle=20)
            if i < N:
                m = s + (b - a - 1.2) / N / 2 * (1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1)
                lancet(k, trim, glass, G, m, 2.4, 8.9, 2.0, 0.06, 0.3, 3)
                lancet(k, trim, glass, C, m, 14.6, 19.4, 1.9, 0.06, 0.3, 3)
    rows = 9
    for e in (-1, 1):
        for j in range(rows):
            p, q = j / rows, (j + 1) / rows
            k.grid((tile, tile2)[j % 2] if j % 3 else tile, [[(x, 20.7 + 9.4 * t, Z + e * 7.6 * (1 - t)) for x in (a, -8, 8, b)] for t in (p, q)], angle=20)
    k.pipe(tile2, [(a, 30.2, Z), (b, 30.2, Z)], 0.22, 5)
    for x, s in ((-12, 0.5), (2, 0.5), (14, 0.5)):
        for e in (-1, 1):
            z = Z + e * 4.4
            k.box(tile2, (1.4, 1.2, 1.6), (x, 23.6, z + e * 0.5))
            k.poly(shade, *facing_box(x, 24.0, z + e * 1.32, e))
    # The choir: three sides of an octagon, tall windows between buttresses.
    c, r = -30.6, 8.4
    pts = [(-23.9, r), (c, r), (c - r * 0.76, r * 0.62), (c - r * 1.22, 0.0), (c - r * 0.76, -r * 0.62), (c, -r), (-23.9, -r)]
    hh = 20.6
    for p, q in zip(pts, pts[1:]):
        dx, dz = q[0] - p[0], q[1] - p[1]
        l = math.hypot(dx, dz)
        nx, nz = dz / l, -dx / l
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        if nx * (m[0] - c) + nz * m[1] < 0:
            nx, nz = -nx, -nz
        G = facing(m[0], Z + m[1], nx, nz)
        wall(k, stone, G, -l / 2, l / 2, 0, hh, 0, 3.4)
        lancet(k, trim, glass, G, 0, 4.6, 18.4, min(1.9, l * 0.3), 0.06, 0.34, 2, (8.6, 12.6))
        k.cornice(trim, G, -l / 2 - 0.3, l / 2 + 0.3, [(0, hh - 0.7), (0.4, hh - 0.4), (0.8, hh), (0.8, hh + 0.3), (0, hh + 0.4)], False)
        fence(k, trim, G, -l / 2, l / 2, hh + 0.3, 1.2, 0.5, 1.0)
        k.poly(tile, G(-l / 2 - 0.2, hh + 0.3, 0.1), G(l / 2 + 0.2, hh + 0.3, 0.1), *([(-23.9, 30.1, Z), (c + 1.0, 30.1, Z)] if abs(nz) > 0.95 else [(c + 1.0, 30.1, Z)]))
    for x, z in pts[1:-1]:
        u, v = x - c - 0.01, z
        l = math.hypot(u, v)
        G = facing(x, Z + z, u / l, v / l)
        pier(G, 0, 1.3, ((8.0, 2.6), (15.0, 1.8), (19.0, 1.1)), 7.0)
    # The low chapels round it.
    for e in (-1, 1):
        cube(k, stone, -29.4, -23.9, Z + e * 11.2 - 5.0, Z + e * 11.2 + 5.0, 0, 10.4, 3.4)
        k.poly(tile2, *[(x, y, Z + e * z) for x, y, z in ((-29.8, 10.4, 16.4), (-23.8, 10.4, 16.4), (-23.8, 14.0, 7.0), (-29.8, 14.0, 7.0))])
        G = facing(-26.6, Z + e * 16.2, 0, e)
        lancet(k, trim, glass, G, 0, 2.6, 8.8, 1.3, 0.06, 0.28, 2)
        k.poly(stone, *[(-29.4, y, Z + e * z) for y, z in ((10.4, 16.2), (10.4, 7.0), (14.0, 7.0))])
    return k.node("bern-minster", 7.0, 0.45, 12, broad=True)


def facing_box(x, y, z, e, w=0.45, h=0.6):
    """The four corners of a small opening looking along z."""
    p = [(x - w, y, z), (x + w, y, z), (x + w, y + h, z), (x - w, y + h, z)]
    return p if e > 0 else p[::-1]


# ------------------------------------------------------------------------ a painted fountain: the bear in armour with his banner
def fountain():
    k = Kit()
    stone, stone2, water = mat("bf_stone", 0xA7A294, 0.95), mat("bf_stone2", 0x8D897D, 0.95), mat("bf_water", 0x5D8088, 0.12, 0.1)
    red, green, gold, blue = mat("bf_red", 0xA5322B, 0.6), mat("bf_green", 0x3F6B4A, 0.6), mat("bf_gold", 0xD8A93E, 0.4, 0.5), mat("bf_blue", 0x35507A, 0.6)
    fur, steel, white, black = mat("bf_fur", 0x4A3426, 0.95), mat("bf_steel", 0x9AA0A6, 0.4, 0.6), mat("bf_white", 0xE8E2D2, 0.8), mat("bf_black", 0x26221F, 0.7)
    t = math.pi / 8
    k.turned(stone2, [(3.5, 0), (3.5, 0.22), (3.0, 0.22)], 8, (0, 0, 0), turn=t, angle=20)
    k.turned(stone, [(2.6, 0.2), (2.75, 0.4), (2.75, 0.95), (2.95, 1.05), (2.95, 1.22), (2.5, 1.22), (2.5, 0.8)], 8, (0, 0, 0), turn=t, angle=20)
    k.poly(water, *[(math.cos(TAU * i / 8 + t) * 2.52, 1.06, math.sin(TAU * i / 8 + t) * 2.52) for i in range(8)][::-1])
    for i in range(8):
        a = TAU * i / 8
        F = facing(math.cos(a) * 2.54, math.sin(a) * 2.54, math.cos(a), math.sin(a))
        k.box(stone2, (1.5, 0.4, 0.06), (0, 0.48, 0.02), F)
    k.turned(stone, [(0.72, 0.8), (0.72, 1.5), (0.55, 1.6), (0.55, 2.0)], 8, (0, 0, 0), turn=t, angle=20)
    for i in range(4):
        a = TAU * i / 4
        k.pipe(steel, [(math.cos(a) * 0.6, 1.8, math.sin(a) * 0.6), (math.cos(a) * 1.3, 1.75, math.sin(a) * 1.3)], 0.05, 5)
        k.pipe(water, [(math.cos(a) * r, y, math.sin(a) * r) for r, y in ((1.3, 1.74), (1.45, 1.6), (1.55, 1.08))], 0.03, 4)
        k.ball(gold, 0.16, (math.cos(a) * 0.62, 1.84, math.sin(a) * 0.62), segs=6, rings=4)
    # The shaft: a red and gold drum with garlands, flutes in red, green and gold, a leafy head.
    k.turned(gold, [(0.62, 2.0), (0.62, 2.15), (0.48, 2.25)], 12, (0, 0, 0), angle=40)
    k.turned(red, [(0.48, 2.2), (0.46, 3.0)], 12, (0, 0, 0), angle=40)
    k.turned(gold, [(0.46, 2.98), (0.56, 3.06), (0.56, 3.18), (0.42, 3.24)], 12, (0, 0, 0), angle=40)
    for i in range(12):
        a, b = TAU * i / 12, TAU * (i + 1) / 12
        k.poly((red, gold, green, gold)[i % 4], *[(math.cos(q) * r, y, math.sin(q) * r) for q, r, y in ((b, 0.41, 3.22), (a, 0.41, 3.22), (a, 0.36, 4.9), (b, 0.36, 4.9))])
        if i % 3 == 0:
            k.ball(green, 0.13, (math.cos(a) * 0.48, 2.75, math.sin(a) * 0.48), segs=6, rings=4)
            k.ball((red, white)[i % 2], 0.1, (math.cos(a + 0.26) * 0.5, 2.6, math.sin(a + 0.26) * 0.5), segs=6, rings=4)
    k.turned(gold, [(0.36, 4.86), (0.46, 4.94), (0.38, 5.02), (0.42, 5.3), (0.62, 5.62)], 12, (0, 0, 0), angle=40)
    k.box(green, (1.25, 0.12, 1.25), (0, 5.6, 0))
    k.box(red, (1.4, 0.14, 1.4), (0, 5.72, 0))
    k.box(gold, (1.3, 0.08, 1.3), (0, 5.86, 0))
    for i in range(8):
        a = TAU * i / 8
        k.box(green if i % 2 else red, (0.2, 0.34, 0.2), (math.cos(a) * 0.48, 5.22, math.sin(a) * 0.48), taper=-0.4)
    # The bear, upright, in breastplate and closed helmet, sword at his side; a cub at his feet with a bunch of grapes.
    y = 5.94
    for e in (-1, 1):
        k.pipe(fur, [(0.02, y + 0.9, e * 0.2), (0.05, y + 0.45, e * 0.24), (0.0, y + 0.08, e * 0.24)], [0.22, 0.18, 0.15], 8)
        k.box(fur, (0.42, 0.14, 0.24), (0.1, y, e * 0.25))
        k.pipe(steel, [(0.04, y + 0.62, e * 0.24), (0.03, y + 0.2, e * 0.24)], [0.2, 0.17], 8)
    k.turned(steel, [(0.36, y + 0.72), (0.4, y + 0.9), (0.33, y + 1.1), (0.4, y + 1.4), (0.36, y + 1.62), (0.14, y + 1.76)], 12, (0, 0, 0), angle=50)
    k.turned(gold, [(0.35, y + 1.05), (0.38, y + 1.1), (0.35, y + 1.15)], 12, (0, 0, 0), angle=50)
    for i in range(10):
        a = TAU * i / 10
        k.box(red if i % 2 else gold, (0.16, 0.26, 0.16), (math.cos(a) * 0.36, y + 0.55, math.sin(a) * 0.36), taper=0.2)
    k.ball(gold, 0.27, (0.02, y + 1.95, 0), (1, 1.05, 0.95), 10, 7)
    k.box(gold, (0.3, 0.16, 0.24), (0.24, y + 1.8, 0), taper=0.3)
    k.box(black, (0.06, 0.04, 0.3), (0.28, y + 1.98, 0))
    k.pipe(gold, [(-0.2, y + 2.0, 0), (-0.02, y + 2.3, 0), (0.15, y + 2.2, 0)], [0.05, 0.09, 0.03], 5)
    k.pipe(fur, [(0.05, y + 1.5, 0.36), (0.25, y + 1.2, 0.52), (0.45, y + 1.35, 0.5)], [0.15, 0.13, 0.12], 7)
    k.pipe(fur, [(0.05, y + 1.5, -0.36), (0.2, y + 1.1, -0.5), (0.35, y + 0.9, -0.42)], [0.15, 0.13, 0.12], 7)
    k.pipe(red, [(0.45, y, 0.52), (0.45, y + 3.4, 0.52)], 0.035, 5)
    k.ball(gold, 0.07, (0.45, y + 3.45, 0.52), segs=6, rings=4)
    # (The banner of Zähringen: red, a golden lion on it.)
    for s in (0, 1):
        g = [[(0.45 + 0.03 * math.sin(u * 5) + s * 0.012, v, 0.52 + 0.85 * u) for u in (0, 0.25, 0.5, 0.75, 1)] for v in (y + 3.3, y + 2.3)]
        k.grid(red, g if s else g[::-1], angle=60)
        for u0, u1, v0, v1 in ((0.35, 0.6, 2.62, 3.0), (0.5, 0.68, 2.9, 3.14), (0.28, 0.4, 2.45, 2.7), (0.55, 0.65, 2.42, 2.66)):
            x = 0.45 + (0.05 if s else -0.045)
            p = [(x, y + v0, 0.52 + 0.85 * u0), (x, y + v0, 0.52 + 0.85 * u1), (x, y + v1, 0.52 + 0.85 * u1), (x, y + v1, 0.52 + 0.85 * u0)]
            k.poly(gold, *(p if not s else p[::-1]))
    k.poly(gold, (0.52, y + 1.25, -0.72), (0.5, y + 1.25, -0.2), (0.52, y + 0.75, -0.22), (0.54, y + 0.5, -0.46), (0.52, y + 0.75, -0.7))
    k.poly(red, (0.56, y + 1.12, -0.6), (0.54, y + 1.12, -0.32), (0.57, y + 0.68, -0.46))
    k.ball(fur, 0.2, (0.36, y + 0.24, 0.05), (0.9, 1.2, 0.9), 8, 5)
    k.ball(fur, 0.13, (0.42, y + 0.5, 0.05), segs=8, rings=5)
    return k.node("bern-fountain", 3.0, 0.3, 12, broad=True)


BUILD = {"bundeshaus": parliament, "zytglogge": zytglogge, "bern-minster": minster, "bern-fountain": fountain}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        path = os.path.join(out, name + ".glb")
        export(path, [node])

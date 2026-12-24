"""Segovia for City Drive, as europe.py: the Roman aqueduct striding over the Plaza del Azoguejo and off up the hill, the Alcázar on its rock, the cathedral, San Esteban's tower.
  python europe_segovia.py OUT id...    ( x out of the front door, z to the right of the map's heading; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_amalfi import Coast  # noqa: E402
from europe_flanders import crocket, ogive, wall  # noqa: E402
from europe_geneva import Geneva  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, Frame, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def stones():
    return {
        "gran": mat("sg_stone", 0xAC9F8A, 0.96), "gran2": mat("sg_front", 0x9F927E, 0.96), "gran3": mat("sg_wall", 0xB8AB96, 0.96), "attic": mat("sg_rubble", 0xAE9F87, 0.98), "cope": mat("sg_trim", 0x9C907D, 0.96),
        "gold": mat("sg_pale", 0xD9B98C, 0.93), "gold2": mat("sg_quoin", 0xE3CBA0, 0.92), "brick": mat("sg_brick", 0xB98A63, 0.94), "brick2": mat("sg_trim2", 0xC79B74, 0.93), "cat": mat("sc_pale", 0xD9AF78, 0.93), "cat2": mat("sc_quoin", 0xE4C391, 0.92), "cat3": mat("sc_base", 0xC79C68, 0.95), "warm": mat("sg_base", 0xC9A779, 0.95), "slate": mat("sg_slate", 0x59606B, 0.7), "lead": mat("sg_lead", 0x6E747C, 0.6),
        "pane": mat("sg_pane", 0x2A3037, 0.3, 0.25), "dark": mat("sg_dark", 0x16140F, 0.95), "tile": mat("sg_tile", 0xB5714E, 0.92), "door": mat("sg_door", 0x4C3726, 0.85), "iron": mat("sg_iron", 0x34322F, 0.6, 0.4),
        "rock": mat("sg_rubble2", 0xA8977B, 0.98), "red": mat("sg_red", 0xA8322A, 0.85), "yellow": mat("sg_yellow", 0xE0B030, 0.85),
        "bronze": mat("sg_statue", 0x8F8674, 0.9),
    }


class Castile(Coast, Geneva):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}
        self.m["trim"] = self.m["gold2"]


# ------------------------------------------------------------------------ the aqueduct
PITCH = 6.36


def pier(b, F, s, y0, y1, w, d, set_=0.22, stages=4, top=True):
    """A pier of granite blocks laid dry: it steps in at each string course on its way up. w, d: how wide and deep it is at its top."""
    k, m = b.k, b.m
    rnd = random.Random(round(s * 7 + y1 * 3))
    hs = [mix(y0, y1, (i / stages) ** 0.92) for i in range(stages + 1)]
    for i in range(stages):
        q = (stages - 1 - i) * set_
        a, c = w + q * 1.0, d + q * 1.7
        n = max(1, round((hs[i + 1] - hs[i] - 0.36) / 0.86))
        for j in range(n):
            y, h = mix(hs[i], hs[i + 1] - 0.36, j / n), (hs[i + 1] - 0.36 - hs[i]) / n
            k.box(m[rnd.choice(("gran", "gran", "gran3", "gran2"))], (a + rnd.uniform(-0.07, 0.05), h, c + rnd.uniform(-0.07, 0.05)), (s + rnd.uniform(-0.03, 0.03), y, 0), F)
        if i < stages - 1 or top:
            k.box(m["cope"], (a + 0.24, 0.36, c + 0.24), (s, hs[i + 1] - 0.36, 0), F)


def arches(b, F, s0, n, pitch, spring, half, top, deep, seed=0):
    """A run of round arches from s0 on, their wedge stones each its own grey."""
    k, m = b.k, b.m
    rnd = random.Random(seed)
    G = lambda s, y, d: F(s, y, d + deep / 2)  # noqa: E731
    for i in range(n):
        c = s0 + pitch * (i + 0.5)
        k.arch(m["gran"], G, c - pitch / 2, c + pitch / 2, spring, top, c, half, spring, None, deep, 10, None, None, True, m["gran2"])
        for e, H in ((1, G), (-1, lambda s, y, d: F(s, y, -deep / 2 - d))):
            for j in range(11):
                a0, a1 = math.pi * (j + 0.03) / 11, math.pi * (j + 0.97) / 11
                q = 0.82 + rnd.uniform(-0.1, 0.12)
                p = [H(c + r * math.cos(a), spring + r * math.sin(a), 0.05) for r, a in ((half, a0), (half + q, a0), (half + q, a1), (half, a1))]
                k.poly(m[rnd.choice(("gran2", "gran3", "gran", "cope"))], *(p if e > 0 else p[::-1]))


def stretch(b, F, s0, n, pitch, top, floor, seed=0, single=False):
    """So many bays of it, along F. top( s ), floor( s ): how high the channel and the ground are."""
    k, m = b.k, b.m
    rnd = random.Random(seed + 7)
    for i in range(n + 1):
        s = s0 + pitch * i
        T, g = top(s), floor(s) - 2.0
        if single:
            pier(b, F, s, g, T - 5.4, 1.7, 2.0, 0.2, max(1, round((T - 5.4 - g) / 3.4)))
        else:
            pier(b, F, s, g, T - 14.0, 1.95, 2.55, 0.22, max(1, min(5, round((T - 14 - g) / 2.9))))
            pier(b, F, s, T - 10.7, T - 5.4, 1.75, 2.0, 0.12, 2)
    for i in range(n):
        a = s0 + pitch * i
        T = top(a + pitch / 2)
        if not single:
            arches(b, F, a, 1, pitch, T - 14.0, pitch / 2 - 1.0, T - 11.1, 2.5, seed + i)
            k.box(m["cope"], (pitch, 0.4, 2.95), (a + pitch / 2, T - 11.1, 0), F)
        arches(b, F, a, 1, pitch, T - 5.4, pitch / 2 - 0.88, T - 2.5, 1.95, seed + 60 + i)
        k.box(m["cope"], (pitch, 0.3, 2.3), (a + pitch / 2, T - 2.55, 0), F)
        k.box(m["attic"], (pitch, 1.9 + rnd.uniform(-0.05, 0.05), 1.85), (a + pitch / 2, T - 2.25, 0), F)
        k.box(m["gran3"], (pitch - rnd.uniform(0.1, 0.5), 0.35, 2.15), (a + pitch / 2, T - 0.35 + rnd.uniform(-0.05, 0.05), 0), F)


def ground_main(x):
    P = [(-140, 14), (-120, 12.5), (-100, 10.5), (-80, 9), (-60, 8), (-40, 6), (-20, 3), (0, 0), (20, -1.5), (40, -1.2), (60, 1), (80, 2), (100, 2), (140, 4)]
    for (a, p), (c, q) in zip(P, P[1:]):
        if x <= c:
            return mix(p, q, max(0, (x - a) / (c - a)))
    return P[-1][1]


def azoguejo():
    # Over the square, 28 m of it, not a drop of mortar. x along it to the south-east, z to the old town's side; height 0 is the square under its middle.
    b = Castile()
    k, m = b.k, b.m
    F = facing(0, 0, 0, 1)                                                           # s runs to -x
    top = lambda s: 26.4  # noqa: E731
    floor = lambda s: ground_main(-s)  # noqa: E731
    stretch(b, F, -139.9, 36, PITCH, top, floor, 1)
    stretch(b, F, -139.9 + 36 * PITCH, 8, PITCH, top, floor, 50, True)
    # the band over three arches that carried the bronze letters, the niche over the middle one
    c = -139.9 + PITCH * 24
    for y, h, w, d in ((15.7, 0.35, 3 * PITCH + 0.9, 3.3), (16.05, 1.5, 3 * PITCH + 0.4, 2.95), (17.55, 0.35, 3 * PITCH + 0.9, 3.4)):
        k.box(m["gran3"], (w, h, d), (c, y, 0), F)
    for e in (1, -1):
        G = facing(-c, e * 1.05, 0, e)
        b.arch("dark", G, 0, 18.0, 0.55, 20.0, 0.1, 8)
        b.ring("gran3", G, 0, 0.55, 20.0, 0.3, 0.05, 0.3, 8, 18.0)
        statue(k, m["bronze"], G(0, 18.0, 0.3), 1.8, None, pose="robe")
    return b.node("acueducto-segovia", 10.0)



def este():
    # The rest of it, 640 m on up the hill, two rows of arches and then one, until the ground has all but caught up with the water. x to the east, z to the south; 0 is the ground at its second bend.
    b = Castile()
    k, m = b.k, b.m
    P = [(-278.7, -48.2), (-262.6, -22.5), (0.0, 0.0), (122.6, 53.2), (179.3, 95.1), (261.8, 205.0)]
    G = [(0, 80.8), (24, 82.6), (31, 83.2), (55, 85.5), (79, 86.5), (103, 87.2), (127, 87.8), (151, 88.2), (175, 88.9), (199, 89.1), (223, 89.5), (247, 90.1), (271, 91.0), (294, 92.0), (318, 92.7), (342, 93.4), (366, 93.6), (390, 93.8), (414, 94.2), (428, 94.4), (452, 94.8), (476, 95.3), (498, 95.8), (522, 96.1), (546, 96.3), (570, 96.4), (594, 96.8), (636, 97.8)]
    ZERO = 92.0
    TOP = 103.75 - ZERO

    def ground(d):
        for (a, p), (c, q) in zip(G, G[1:]):
            if d <= c:
                return mix(p, q, max(0, (d - a) / (c - a))) - ZERO
        return G[-1][1] - ZERO

    far = 0.0
    for i, ((ax, az), (cx, cz)) in enumerate(zip(P, P[1:])):
        L = math.hypot(cx - ax, cz - az)
        dx, dz = (cx - ax) / L, (cz - az) / L
        F = Frame((ax, 0, az), (dx, dz), (dz, -dx))
        for a, c, single in ((0.0, 120.4, False), (120.4, L, True)) if i == 1 else ((0.0, L, i > 0),):
            n = max(1, round((c - a) / (PITCH if not single else 6.6)))
            stretch(b, F, a, n, (c - a) / n, lambda s: TOP, lambda s, o=far: ground(o + s), 100 + i * 40 + single * 7, single)
        if i:
            g = ground(far)
            k.box(m["gran"], (3.0, TOP - g + 1.6, 3.0), (ax, g - 2.0, az))
            for y in (0.35, 0.7, 1.0):
                k.box(m["cope"], (3.4, 0.35, 3.4), (ax, mix(g, TOP, y) - 0.3, az))
        far += L
    # the little stone house where the water is let to settle, at its far end
    x, z = P[-1]
    k.box(m["gran"], (6.0, TOP - ground(far) + 3.2, 5.0), (x + 1.5, ground(far) - 2.0, z + 2.0))
    b.hip(m["tile"], x - 1.9, x + 4.9, z - 0.9, z + 4.9, TOP + 1.2, TOP + 2.8, 1.6, 2.6)
    return b.node("acueducto-segovia-este", 10.0)


# ------------------------------------------------------------------------ the Alcázar
def alcazar():
    # A ship of a castle on its rock. x out to the square ( height 0 ), the prow behind at -75; z to the south-west, the Clamores' side.
    b = Castile()
    k, m = b.k, b.m
    W, Q, L = m["gold"], m["gold2"], m["slate"]
    rnd = random.Random(5)

    def edge(p, q):
        l = math.dist(p, q)
        nx, nz = (q[1] - p[1]) / l, -(q[0] - p[0]) / l
        return facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, nx, nz), l / 2

    def cone(x, z, r, y, tall, n=14, cross=True):
        """A steep slate hat, its brim turned out."""
        k.turned(L, [(r + 0.55, y - 0.15), (r + 0.5, y + 0.05), (r * 0.86, y + tall * 0.1), (r * 0.5, y + tall * 0.45), (r * 0.16, y + tall * 0.84), (0.09, y + tall)], n, (x, 0, z), angle=35)
        k.turned(m["lead"], [(0.09, y + tall), (0.3, y + tall + 0.3), (0.06, y + tall + 0.6)], 6, (x, 0, z), angle=50)
        if cross:
            b.cross(m["iron"], x, y + tall + 0.5, z, 1.3 + r * 0.2)

    def turret(x, z, r, low, y, tall, n=14, held=False, lit=3, band=None):
        """A round turret under such a hat; held: on a corbel, not from the ground."""
        rows = [(0.15, low - r * 1.9), (r * 0.55, low - r * 1.1), (r * 0.6, low - r * 0.9), (r * 0.98, low - 0.2), (r * 1.08, low), (r, low + 0.25)] if held else [(r * 1.03, low), (r, max(low + 1, 0.5))]
        k.turned(W, rows + [(r, y - 0.7)], n, (x, 0, z), angle=30)
        k.turned(Q, [(r, y - 0.75), (r + 0.3, y - 0.4), (r + 0.34, y)], n, (x, 0, z), angle=30)
        if band:
            k.turned(Q, [(r, band - 0.9), (r + 0.45, band - 0.3), (r + 0.45, band), (r, band + 0.1)], n, (x, 0, z), angle=30)
            for i in range(n):
                a = TAU * i / n
                k.box(Q, (0.35, 0.6, 0.3), (0, band - 0.85, 0.2), facing(x + math.cos(a) * r, z + math.sin(a) * r, math.cos(a), math.sin(a)))
        for i in range(lit):
            a = TAU * i / lit + 0.4
            F = facing(x + math.cos(a) * r * 0.985, z + math.sin(a) * r * 0.985, math.cos(a), math.sin(a))
            b.rect("pane", F, -0.32, 0.32, y - 3.4, y - 2.0, 0.05)
            k.box(Q, (0.95, 0.2, 0.18), (0, y - 2.0, 0.03), F)
        cone(x, z, r, y, tall, n)

    def light(F, s, y, w=0.55, h=1.7, twin=False, grille=False):
        if twin:
            for e in (-1, 1):
                b.arch("pane", F, s + e * w * 0.62, y, w * 0.5, y + h - w * 0.5, 0.05, 6)
            k.pipe(Q, [F(s, y, 0.1), F(s, y + h - w * 0.4, 0.1)], 0.07, 5)
            b.ring("gold2", F, s, w * 1.3, y + h - w * 0.55, 0.22, 0.02, 0.16, 8, y)
        else:
            b.rect("pane", F, s - w, s + w, y, y + h, 0.04)
            for u in (-w - 0.1, w + 0.1):
                k.box(Q, (0.2, h + 0.3, 0.14), (s + u, y - 0.1, 0.04), F)
            k.box(Q, (2 * w + 0.5, 0.24, 0.18), (s, y + h, 0.05), F)
        k.box(Q, (2 * w + 0.6, 0.18, 0.24), (s, y - 0.18, 0.06), F)

    def teeth(F, s0, s1, y, high=1.5, thick=0.55, step=1.9, mm=None):
        n = max(1, round((s1 - s0) / step))
        k.box(mm or W, (s1 - s0, high * 0.5, thick), ((s0 + s1) / 2, y, -thick / 2), F)
        for i in range(n):
            k.box(mm or W, ((s1 - s0) / n * 0.55, high * 0.5, thick), (mix(s0, s1, (i + 0.5) / n), y + high * 0.5, -thick / 2), F)
    # ---- the body: its walls down to the rock, the rock down into the trees
    south = [(48.2, 25.0), (34.1, 25.2), (-8.6, 25.6), (-8.8, 16.2), (-31, 16.4), (-57, 13.0)]
    north = [(-59, -9.2), (-55, -11.8), (-38, -13.4), (-4, -22.4), (35, -26.6), (48.2, -28.5)]
    ring = south + north
    foot = {(48.2, 25.0): -4, (34.1, 25.2): -8, (-8.6, 25.6): -14, (-8.8, 16.2): -14, (-31, 16.4): -20, (-57, 13.0): -28, (-59, -9.2): -32, (-55, -11.8): -31, (-38, -13.4): -28, (-4, -22.4): -20, (35, -26.6): -11, (48.2, -28.5): -8}
    tops = {0: 13.0, 1: 13.0, 2: 13.0, 3: 12.0, 4: 12.0, 5: 12.0, 6: 12.0, 7: 12.0, 8: 12.6, 9: 13.4, 10: 13.4, 11: 13.0}
    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        F, h = edge(q, p)
        base = min(foot[p], foot[q])
        wall(k, W, F, -h, h, -5.0, tops[i], 0, 4)
        k.box(Q, (2 * h, 0.35, 0.3), (0, 0.6, 0.05), F)
        if base < -5:
            n = max(1, round(h / 2.2))
            rows = []
            for y, d in ((-4.8, 0.0), (-5.2, 0.9), (-9.0, 1.4), (-11, 3.0), (-16, 3.6), (-19, 5.4), (-26, 6.2), (-36, 9.0)):
                if y > base - 8:
                    rows.append([F(mix(-h, h, j / n), y + (0 if y > -5 else rnd.uniform(-0.8, 0.8)), d + (0 if y > -5 else rnd.uniform(-0.6, 0.6))) for j in range(n + 1)])
            k.grid(m["rock"], rows, angle=25)
    # ---- the north range: a long slate roof with its dormers, ridged in crow steps
    deep, eave, ridge = 13.0, 13.3, 22.0
    for a, c, gables, n in (((-32, -15.0), (-4, -22.4), (-1, 0.1), 5), ((-4, -22.4), (35, -26.6), (-1, 0.0, 1), 8)):
        F, h = edge(a, c)                                                            # looks north
        far = h + (2.0 if a[0] < -10 else 0)
        k.grid(L, [[F(mix(-far, h, i / 6), y, d) for i in range(7)] for y, d in ((eave - 0.2, 0.6), (eave + 0.6, 0.0), (ridge, -deep / 2), (eave, -deep))], angle=20)
        ledge(k, Q, F, -h, h, eave - 0.7, 0.45, 0, 0.55)
        for t in gables:                                                             # the crow-stepped gables
            s = t * h
            for j in range(9):
                q = j / 9
                for e in (-1, 1):
                    k.box(W, (0.75, 1.5, deep / 18 + 0.05), (s, mix(eave - 0.3, ridge, q), -deep / 2 + e * deep / 2 * (1 - q) - e * deep / 36), F)
            k.poly(W, F(s, eave, 0), F(s, ridge, -deep / 2), F(s, eave, -deep))
        for i in range(n):
            s = mix(-h + 2.4, h - 2.4, i / (n - 1))
            light(F, s, 8.6, 0.42, 1.5) if i % 3 else light(F, s, 8.2, 0.7, 2.3, True)
            if i % 3 == 1:
                light(F, s + 1.2, 2.2, 0.35, 1.0)
            b.rect("pane", F, s - 0.42, s + 0.42, eave + 1.35, eave + 2.35, -0.2)
            k.box(m["lead"], (1.25, 1.35, 1.3), (s, eave + 1.15, -0.93), F)
            k.poly(L, F(s - 0.8, eave + 2.4, -0.1), F(s + 0.8, eave + 2.4, -0.1), F(s, eave + 3.3, -0.6))
            for e in (-1, 1):
                k.poly(L, F(s + e * 0.8, eave + 2.4, -0.1), F(s, eave + 3.3, -0.6), F(s, eave + 3.3, -2.4), F(s + e * 0.8, eave + 2.4, -1.6))
    # ---- the south ranges
    b.hip(L, -8.4, 33.0, 11.0, 25.4, 13.0, 21.4, 7.0, 6.0, 0.5)
    b.hip(L, -31, -8.0, 4.0, 16.2, 12.0, 18.4, 0.0, 0.0, 0.5)
    for z0, z1, x0, x1, y in ((-14, 12, -31, 35, 9.0), (-26, 24.8, 33, 48.0, 12.4), (-13, 14, -58, -30, 10.0)):
        k.poly(m["tile"], (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
    for G, s0, s1, y1 in ((facing(12.7, 25.42, 0, 1), -20.5, 20.5, 13.0), (facing(-20, 16.3, 0, 1), -10.5, 10.5, 12.0)):
        ledge(k, Q, G, s0, s1, y1 - 0.6, 0.45, 0, 0.5)
        n = round((s1 - s0) / 5.2)
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            light(G, s, 7.4, 0.55, 2.2, i % 2 == 0)
            light(G, s + 0.8, 1.8, 0.42, 1.2)
            if i % 2:
                k.box(m["lead"], (1.3, 1.3, 1.4), (s, y1 + 1.2, -1.3), G)
                b.rect("pane", G, s - 0.42, s + 0.42, y1 + 1.35, y1 + 2.25, -0.55)
                k.turned(L, [(1.0, y1 + 2.45), (0.05, y1 + 3.9)], 4, tuple(G(s, 0, -1.3)), turn=TAU / 8, angle=20)
    # ---- the front: a plain wall either side of King John's tower, a round turret at each end of it
    G = facing(48.2, 0, 1, 0)
    for s0, s1 in ((-28.5, -6), (18, 25)):
        b.corbels(Q, G, s0, s1, 11.6, 0.8, 0.4, 0.8)
        teeth(G, s0, s1, 12.9)
        for i in range(max(1, round((s1 - s0) / 6))):
            light(G, mix(s0, s1, (i + 0.5) / max(1, round((s1 - s0) / 6))), 6.6, 0.5, 1.6)
    turret(48.6, -28.6, 3.1, -9, 16.4, 13.5, 18, False, 6, 9.6)
    turret(48.6, 26.2, 2.7, -7, 14.6, 12.0, 16, False, 5, 9.2)
    turret(37.5, -27.4, 1.7, 9.0, 18.6, 7.6, 12, True, 3)
    # a square tower behind the corner, its slate roof as tall as itself
    X, Z, h = 38.0, -19.5, 4.4
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        T = facing(X + ax * h, Z + az * h, ax, az)
        wall(k, W, T, -h, h, 8, 20.0, 0, 4)
        ledge(k, Q, T, -h - 0.2, h + 0.2, 19.6, 0.5, 0, 0.45)
        light(T, 0, 16.6, 0.55, 1.6)
    k.turned(L, [((h + 0.5) * 1.414, 20.0), (h * 1.2, 21.4), (0.1, 35.5)], 4, (X, 0, Z), turn=TAU / 8, angle=20)
    k.turned(m["lead"], [(0.12, 35.3), (0.4, 35.8), (0.05, 36.3)], 6, (X, 0, Z), angle=50)
    b.cross(m["iron"], X, 36.2, Z, 2.2)
    # ---- King John's tower: twelve turrets hung round its head
    x0, x1, z0, z1, TOP = 34.5, 49.6, -6.0, 18.0, 36.0
    CX, CZ, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for ax, az, far, half, spots in ((1, 0, hx, hz, (-10.2, -3.6, 3.6, 10.2)), (-1, 0, hx, hz, (-10.2, -3.6, 3.6, 10.2)), (0, 1, hz, hx, (-5.7, 5.7)), (0, -1, hz, hx, (-5.7, 5.7))):
        T = facing(CX + ax * far, CZ + az * far, ax, az)
        wall(k, W, T, -half, half, -8, TOP, 0, 4)
        for y in (12.8, 21.6):
            k.box(Q, (2 * half + 0.3, 0.32, 0.3), (0, y, 0.05), T)
        for e in (-1, 1):                                                            # its smooth corners
            k.box(Q, (0.9, TOP + 8, 0.12), (e * (half - 0.45), -8, 0.03), T)
        b.corbels(Q, T, -half, half, TOP - 2.6, 1.3, 0.75, 0.95)
        k.box(W, (2 * half, 1.5, 0.5), (0, TOP - 1.0, 0.6), T)
        n = round(2 * half / 1.7)
        for i in range(n):
            k.box(W, (0.95, 1.5, 0.5), (mix(-half, half, (i + 0.5) / n), TOP + 0.5, 0.6), T)
        for s in spots:
            p = T(s, 0, 0.75)
            r = 1.75
            k.turned(W, [(0.12, 24.4), (0.5, 25.3), (0.45, 25.6), (1.1, 26.9), (1.05, 27.2), (1.72, 28.5), (r, 28.7), (r, TOP + 1.4)], 14, (p[0], 0, p[2]), angle=30)
            k.turned(Q, [(r, TOP + 1.3), (r + 0.22, TOP + 1.6), (r + 0.22, TOP + 3.3), (r - 0.35, TOP + 3.3), (r - 0.35, TOP + 2.0), (0.1, TOP + 2.0)], 14, (p[0], 0, p[2]), angle=30)
            for i in range(14):
                a = TAU * i / 14
                k.ball(W, 0.26, (p[0] + math.cos(a) * (r + 0.2), TOP + 2.4, p[2] + math.sin(a) * (r + 0.2)), (1, 1, 1), 5, 3)
        for y, row in ((3.2, (-0.55, 0.62)), (8.6, (-0.6, 0.1, 0.72)), (15.2, (-0.62, 0.0, 0.6))):
            for u in row:
                light(T, u * half, y, 0.5, 1.9)
        for u in ((-0.29, 0.29) if half > 9 else (0.0,)):                            # the hooded balconies between the turrets
            k.turned(Q, [(0.1, 22.8), (0.9, 24.0), (1.0, 24.4), (1.0, 26.4), (0.2, 27.6), (0.05, 28.3)], 8, tuple(T(u * half, 0, 0.1)), angle=30)
    T = facing(x1, CZ, 1, 0)
    light(T, 8.2, 16.4, 0.8, 2.9, True)
    k.poly(m["tile"], (x0, TOP - 0.2, z0), (x1, TOP - 0.2, z0), (x1, TOP - 0.2, z1), (x0, TOP - 0.2, z1))
    b.arch("door", T, 3.0, -0.2, 1.7, 3.4, 0.08)
    b.ring("gold2", T, 3.0, 1.7, 3.4, 0.7, 0.02, 0.3, 12, -0.2)
    k.box(Q, (6.4, 1.0, 0.5), (3.0, 6.0, 0.1), T)
    k.pipe(m["iron"], [(CX, TOP, z1 - 2), (CX, TOP + 12.5, z1 - 2)], 0.09, 5)
    for y, h, c in ((9.4, 0.6, "red"), (10.0, 1.2, "yellow"), (11.2, 0.6, "red")):
        k.grid(m[c], [[(CX - 0.1 - 0.7 * i, TOP + y + q * h + 0.14 * math.sin(i * 1.4), z1 - 2 + 0.3 * math.sin(i * 1.1)) for i in range(6)] for q in (0, 1)], angle=60)
    # ---- the keep at the prow: a square mass, five turrets, a round tower that stands out of its west face
    x0, x1, z0, z1, TOP = -57.0, -32.0, -11.0, 13.0, 23.0
    CX, CZ, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for ax, az, far, half in ((1, 0, hx, hz), (-1, 0, hx, hz), (0, 1, hz, hx), (0, -1, hz, hx)):
        T = facing(CX + ax * far, CZ + az * far, ax, az)
        wall(k, W, T, -half, half, -30, TOP, 0, 4)
        b.corbels(Q, T, -half, half, TOP - 1.4, 0.9, 0.45, 0.9)
        teeth(T, -half, half, TOP + 0.1, 1.7, 0.6, 2.0)
        for y, row, tw in ((15.2, (-0.55, 0.0, 0.55), True), (8.4, (-0.3, 0.4), False), (1.0, (-0.45, 0.3), False)):
            for u in row:
                light(T, u * half, y, 0.6, 2.3, tw)
    k.poly(m["tile"], (x0, TOP - 0.1, z0), (x1, TOP - 0.1, z0), (x1, TOP - 0.1, z1), (x0, TOP - 0.1, z1))
    for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0), (CX + 1, z1 + 0.3)):
        turret(x, z, 1.75, 12.6, TOP + 3.4, 7.2, 12, True, 3)
    X, Z, R = -58.2, 0.6, 5.5
    k.turned(W, [(R + 0.4, -34), (R, -6), (R, TOP + 3.8)], 24, (X, 0, Z), angle=30)
    k.turned(Q, [(R, TOP + 3.6), (R + 0.7, TOP + 4.6), (R + 0.7, TOP + 5.6), (R + 0.2, TOP + 5.7)], 24, (X, 0, Z), angle=30)
    for i in range(24):
        q = TAU * i / 24
        k.box(Q, (0.5, 1.0, 0.6), (0, TOP + 3.6, 0.3), facing(X + math.cos(q) * R, Z + math.sin(q) * R, math.cos(q), math.sin(q)))
    k.turned(L, [(R + 1.2, TOP + 5.6), (R + 1.0, TOP + 5.9), (R * 0.62, TOP + 9.0), (R * 0.42, TOP + 13.0), (0.22, TOP + 22.5)], 20, (X, 0, Z), angle=35)
    k.turned(m["lead"], [(0.2, TOP + 22.3), (0.55, TOP + 22.9), (0.08, TOP + 23.6)], 6, (X, 0, Z), angle=50)
    b.cross(m["iron"], X, TOP + 23.4, Z, 2.4)
    for i, y in ((0, 14), (1, 8), (2, 17), (3, 3)):
        q = math.pi + (i - 1.5) * 0.55
        light(facing(X + math.cos(q) * R * 0.99, Z + math.sin(q) * R * 0.99, math.cos(q), math.sin(q)), 0, y, 0.4, 1.5)
    # ---- the terraces at its feet, a turret like a pepper pot at each corner
    for pts, y in (([(-59, -9), (-75, -5.5), (-66, 6), (-58, 12.7)], -7.0), ([(-57.5, 12.5), (-64.5, 26.4), (-44, 24), (-34, 16.5)], -9.0)):
        k.poly(m["warm"], *[(x, y, z) for x, z in pts])
        for p, q in zip(pts, pts[1:]):
            F, h = edge(p, q)
            if F(0, 0, 1)[0] * 0 + math.hypot(F(0, 0, 1)[0] - pts[0][0] * 0.5 - pts[-1][0] * 0.5, F(0, 0, 1)[2] - pts[0][1] * 0.5 - pts[-1][1] * 0.5) < math.hypot(F(0, 0, 0)[0] - pts[0][0] * 0.5 - pts[-1][0] * 0.5, F(0, 0, 0)[2] - pts[0][1] * 0.5 - pts[-1][1] * 0.5):
                F, h = edge(q, p)
            wall(k, W, F, -h, h, y - 12, y + 0.6, 0, 4)
            teeth(F, -h, h, y + 0.6, 1.4, 0.5, 1.8)
            n = max(1, round(h / 2.2))
            k.grid(m["rock"], [[F(mix(-h, h, j / n), v + rnd.uniform(-0.7, 0.7) * (d > 0), d + rnd.uniform(-0.5, 0.5) * (d > 0)) for j in range(n + 1)] for v, d in ((y - 11, 0), (y - 11.6, 1.2), (y - 17, 1.8), (y - 19, 3.4), (y - 27, 5.0))], angle=25)
    turret(-75, -5.6, 1.8, -24, -1.0, 5.2, 12, False, 3)
    turret(-64.6, 26.6, 2.0, -26, -1.6, 6.0, 12, False, 3)
    # ---- the parapet along the ditch before the front, the bridge's gate posts
    for z0, z1 in ((-32, 6.6), (12.4, 30)):
        F = facing(60.0, 0, 1, 0)
        k.box(W, (z1 - z0, 1.3, 0.7), ((z0 + z1) / 2, -0.4, 0), F)
        k.box(Q, (z1 - z0, 0.25, 0.95), ((z0 + z1) / 2, 0.9, 0), F)
    for z in (6.2, 12.8):
        k.box(Q, (1.3, 3.0, 1.3), (60.0, -0.4, z))
        k.box(Q, (1.7, 0.3, 1.7), (60.0, 2.6, z))
        k.ball(Q, 0.55, (60.0, 3.4, z), segs=10, rings=6)
    return b.node("alcazar-segovia", 14.0)


# ------------------------------------------------------------------------ the cathedral
def catedral():
    # x to the north-east ( the Plaza Mayor's side ), z to the south-east ( its round end ); the west front looks down -z. y 0 is the square's paving.
    b = Castile()
    k, m = b.k, b.m
    W, Q, S, D, T = m["cat"], m["cat2"], m["cat3"], m["pane"], m["tile"]
    X, ZC, ZE = 17.5, 17.0, 31.0           # the church's middle line; its crossing; the middle of its round end
    R1, R2, R3 = 26.0, 17.4, 7.6           # chapels, aisles, nave: how far out each stands
    H1, H2, H3 = 12.6, 20.6, 30.4          # and how high

    def pin(x, z, y, r, tall, knobs=4, turn=math.pi / 4):
        """A pinnacle: a square shaft, four little gables, a thin spike with leaves curling off its four edges."""
        at = lambda a, q, v: (x + q * math.cos(a), y + v, z + q * math.sin(a))  # noqa: E731
        k.turned(Q, [(r, y), (r, y + tall * 0.3), (r * 1.22, y + tall * 0.32), (r * 1.22, y + tall * 0.345), (r * 0.8, y + tall * 0.36), (0.05, y + tall * 0.97), (0.015, y + tall)], 4, (x, 0, z), turn=turn, angle=20)
        n = max(3, knobs + (1 if r > 0.8 else 0) - (1 if r < 0.6 else 0))
        for i in range(4):
            a = turn + TAU * i / 4
            g, h = a + math.pi / 4, 0.707
            u = (-math.sin(g), math.cos(g))
            p = at(g, r * h * 1.2, 0)
            k.poly(Q, (p[0] - u[0] * r * 0.8, y + tall * 0.33, p[2] - u[1] * r * 0.8), (p[0] + u[0] * r * 0.8, y + tall * 0.33, p[2] + u[1] * r * 0.8), (p[0], y + tall * 0.47, p[2]))
            for j in range(n):
                t = mix(0.41, 0.9, j / (n - 1))
                q = r * 0.8 * (0.97 - t) / 0.61
                e, w = tall * 0.035 + 0.16, 0.12 + 0.13 * r
                c, d = (-math.sin(a) * w, math.cos(a) * w), q + 0.2 + 0.5 * r * (1.08 - t)
                f, o = at(a, q * 0.72, tall * t), at(a, d, tall * t + e)
                k.add(Q, [(f[0] - c[0], f[1], f[2] - c[1]), (f[0] + c[0], f[1], f[2] + c[1]), o, at(a, q * 0.55, tall * t + e * 1.15)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 20)

    def rail(F, s0, s1, y, d=0.0, high=1.35):
        """The pierced parapet that runs round every roof."""
        ledge(k, Q, F, s0, s1, y - 0.3, 0.4, 0, d + 0.32)
        k.box(Q, (s1 - s0, high, 0.24), ((s0 + s1) / 2, y, d + 0.1), F)
        k.box(Q, (s1 - s0, 0.18, 0.5), ((s0 + s1) / 2, y + high, d + 0.1), F)
        n = max(1, round((s1 - s0) / 1.4))
        for i in range(n):
            c = mix(s0, s1, (i + 0.5) / n)
            r, v = 0.4, y + high * 0.52
            k.poly(m["dark"], F(c - r, v, d + 0.235), F(c, v - r, d + 0.235), F(c + r, v, d + 0.235), F(c, v + r, d + 0.235))

    def light(F, s, y0, half, spring, d=0.0, bars=1):
        """A round-headed window in its deep splayed frame."""
        b.arch("pane", F, s, y0, half, spring, d + 0.04, 8)
        for w, d0, d1 in ((0.22, 0.02, 0.16), ):
            b.ring(Q, F, s, half, spring, w, d + d0, d + d1, 8, y0)
        b.ring(Q, F, s, half + 0.5, spring, 0.24, d + 0.0, d + 0.22, 8, y0)
        for i in range(1, bars + 1):
            q = s - half + 2 * half * i / (bars + 1)
            b.rect(Q, F, q - 0.06, q + 0.06, y0, spring + half * 0.6, d + 0.09)
        for j in (1, 2):
            y = mix(y0, spring, j / 2.4)
            b.rect(m["iron"], F, s - half, s + half, y - 0.035, y + 0.035, d + 0.07)
        k.box(Q, (2 * half + 1.5, 0.22, 0.4), (s, y0 - 0.22, d + 0.15), F)

    def pier(F, s, y0, y1, w, d, r, tall, steps=2):
        """A buttress up the wall, its weatherings, its crocketed spire."""
        for i in range(steps):
            a, c = mix(y0, y1, i / steps), mix(y0, y1, (i + 1) / steps)
            q = d * (1 - 0.18 * i)
            k.box(W, (w, c - a, q), (s, a, q / 2), F)
            k.box(Q, (w + 0.24, 0.26, q + 0.16), (s, c - 0.26, q / 2), F)
        p = F(s, 0, d * (1 - 0.18 * (steps - 1)) - w * 0.55)
        t = math.atan2(F(1, 0, 0)[2] - F(0, 0, 0)[2], F(1, 0, 0)[0] - F(0, 0, 0)[0]) + math.pi / 4
        pin(p[0], p[2], y1, r, tall, 4, t)

    def flyer(F, s, d0, y0, d1, y1, w=0.6):
        """A flying arch from a buttress ( d0 ) to the wall behind ( d1 )."""
        low = [(mix(d0, d1, t), mix(y0 - 1.7, y1 - 1.5, t) - 1.0 * (1 - t) ** 2 * 1.5 + 0.7 * math.sin(math.pi * t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        top = [(mix(d0, d1, t), mix(y0, y1, t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        k.grid(W, [[F(s + e, y, d) for d, y in row] for row, e in ((low, -w / 2), (top, -w / 2), (top, w / 2), (low, w / 2), (low, -w / 2))], angle=20)

    # ---- the round end: chapels, the walk round the altar, the altar's own tall wall
    def tier(R, y0, y1, n=7):
        for i in range(n):
            a = math.pi * (i + 0.5) / n
            c, v, ap, h = math.cos(a), math.sin(a), R * math.cos(math.pi / 2 / n), R * math.sin(math.pi / 2 / n)
            yield i, facing(X + c * ap, ZE + v * ap, c, v), h

    def ends(R, n=7):
        for i in range(n + 1):
            a = math.pi * i / n
            yield i, facing(X + math.cos(a) * R, ZE + math.sin(a) * R, math.cos(a), math.sin(a))

    for i, F, h in tier(R1, 0, H1):
        wall(k, W, F, -h, h, -9, H1, 0, 4)
        k.box(Q, (2 * h, 0.5, 0.3), (0, 0.9, 0.05), F)
        ledge(k, Q, F, -h, h, 4.4, 0.24, 0, 0.18)
        light(F, 0, 5.3, 0.85, 8.6)
        rail(F, -h, h, H1)
    for i, F, h in tier(R2, H1, H2):
        wall(k, W, F, -h, h, H1 - 1, H2, 0, 4)
        for e in (-1, 1):
            light(F, e * 1.05, H1 + 2.6, 0.72, H1 + 5.0, 0, 0)
        b.ring(Q, F, 0, 2.35, H1 + 4.9, 0.3, 0, 0.3, 10, H1 + 2.4)
        rail(F, -h, h, H2)
    for i, F, h in tier(R3, H2, H3):
        wall(k, W, F, -h, h, H2 - 1, H3, 0, 4)
        rail(F, -h, h, H3, 0, 1.1)
    for (R, y), (r, v) in (((R1 - 0.2, H1 - 0.1), (R2, H1 + 2.2)), ((R2 - 0.2, H2 - 0.1), (R3, H2 + 2.6)), ((R3 - 0.1, H3 - 0.1), (0.1, H3 + 2.6))):
        k.grid(T, [[(X + math.cos(math.pi * i / 7) * q, u, ZE + math.sin(math.pi * i / 7) * q) for i in range(8)] for q, u in ((R, y), (r, v))], angle=15)
    for i, F in ends(R1 - 0.6):
        if 0 < i:
            pier(F, 0, -9, H1 + 1.2, 1.7, 2.8, 0.84, 8.8, 3)
    for i, F in ends(R2 - 0.5):
        pier(F, 0, H1 - 1, H2 + 2.4, 1.6, 2.6, 0.84, 9.4)
        flyer(F, 0, 0.6, H2 + 1.9, R3 - R2 + 0.8, H3 - 3.0)
    for i, F in ends(R3 - 0.3):
        k.box(W, (1.1, H3 - H2 + 1.6, 1.0), (0, H2, 0.2), F)
        p = F(0, 0, 0.2)
        pin(p[0], p[2], H3 + 1.4, 0.5, 6.6, 3)

    # ---- one side of the nave: chapels, aisle, clerestory, each with its parapet; e: +1 the square's side
    def side(e, bays, x1=R1, open_=True):
        n = len(bays) - 1
        zm, h = (bays[0] + bays[-1]) / 2, abs(bays[-1] - bays[0]) / 2
        G, U, V = (facing(X + e * r, zm, e, 0) for r in (x1, R2, R3 + 0.4))
        to = lambda z: e * (z - zm)  # noqa: E731
        wall(k, W, G, -h, h, -9 if e > 0 else -2, H1, 0, 4)
        wall(k, W, U, -h, h, H1 - 1, H2, 0, 4)
        wall(k, W, V, -h, h, H2 - 1, H3, 0, 4)
        k.box(Q, (2 * h, 0.5, 0.3), (0, 0.9, 0.05), G)
        ledge(k, Q, G, -h, h, 4.4, 0.24, 0, 0.18)
        for F, y in ((G, H1), (U, H2), (V, H3)):
            rail(F, -h, h, y, 0, 1.35 if y < H3 else 1.1)
        for (r, y), (q, v) in (((x1 - 0.2, H1 - 0.1), (R2, H1 + 2.0)), ((R2 - 0.2, H2 - 0.1), (R3 + 0.4, H2 + 2.8)), ((R3 + 0.3, H3 - 0.1), (0, H3 + 2.8))):
            k.grid(T, [[(X + e * a, u, mix(bays[0], bays[-1], j / 4)) for j in range(5)] for a, u in ((r, y), (mix(r, q, 0.5), mix(y, v, 0.5)), (q, v))], angle=15)
        for i in range(n):
            s = to((bays[i] + bays[i + 1]) / 2)
            for c in ((-1.9, 1.9) if e > 0 else ()):
                light(G, s + c, 5.4, 0.72, 8.8)
            light(U, s, H1 + 2.7, 1.25, H1 + 4.9, 0, 1)
            light(V, s, H2 + 3.0, 1.35, H2 + 6.2, 0, 1)
        for z in bays:
            s = to(z)
            pier(G, s, -9 if e > 0 else 0, H1 + 1.0, 1.5, 2.2, 0.74, 8.0, 3)
            pier(U, s, H1 - 1, H2 + 1.8, 1.4, 1.7, 0.72, 7.6)
            flyer(U, s, 0.2, H2 + 1.6, R3 + 0.4 - R2, H3 - 3.2)
            k.box(W, (1.0, H3 - H2 + 1.6, 0.9), (s, H2, 0.2), V)
            p = V(s, 0, 0.1)
            pin(p[0], p[2], H3 + 1.4, 0.5, 6.4, 3)

    nave = [mix(-48.6, 8.4, i / 5) for i in range(6)]
    side(1, nave)
    side(-1, [z for z in nave if z > -34])

    # ---- the transept: a tall arm to each side, the square's with its great arch
    A, HT = 8.6, 31.4
    for e in (1, -1):
        out = X + e * (R1 + 1.6)
        G = facing(out, ZC, e, 0)
        wall(k, W, G, -A, A, -9, HT, 0, 4)
        for q in (-1, 1):
            Y = facing((X + e * R3 + out) / 2, ZC + q * A, 0, q)
            half = abs(out - X - e * R3) / 2
            wall(k, W, Y, -half, half, H1 - 2, HT, 0, 4)
            rail(Y, -half, half, HT, 0, 1.2)
            ledge(k, Q, Y, -half, half, 20.6, 0.24, 0, 0.16)
            to = lambda x: q * -(x - (X + e * R3 + out) / 2)  # noqa: E731
            light(Y, to(X + e * (R2 + 3.4)), 22.4, 1.05, 25.8, 0, 1)
        rail(G, -A, A, HT, 0, 1.2)
        k.poly(T, (X, HT + 0.2, ZC - A), (out, HT + 0.2, ZC - A), (out, HT + 2.6, ZC), (X, HT + 2.6, ZC))
        k.poly(T, (X, HT + 0.2, ZC + A), (out, HT + 0.2, ZC + A), (out, HT + 2.6, ZC), (X, HT + 2.6, ZC))
        k.poly(W, (out, HT, ZC - A), (out, HT, ZC + A), (out, HT + 2.6, ZC))
        # the round window
        k.poly(D, *disc(G, 2.0, 0.05, 0, 24.6, 16))
        for r0, r1, d in ((2.0, 2.45, 0.3), (2.75, 3.05, 0.2)):
            k.grid(Q, [disc(G, r, u, 0, 24.6, 18) for r, u in ((r0, 0.02), (r0, d), (r1, d), (r1, 0))], True, 25)
        for i in range(6):
            a = TAU * i / 6
            k.grid(Q, [disc(G, r, 0.12, math.cos(a) * 1.18, 24.6 + math.sin(a) * 1.18, 8) for r in (0.42, 0.6)], True, 25)
        ledge(k, Q, G, -A, A, 19.6, 0.35, 0, 0.5)
        for s in (-1, 1):
            pier(G, s * (A - 0.6), -9, HT + 1.2, 2.1, 1.7, 1.15, 13.5, 4)
            p = G(s * (A - 0.6), 0, 0.9)
            for u in (0.36, 0.55, 0.75, 0.9):
                k.turned(Q, [(1.28, HT * u), (1.5, HT * u + 0.5), (1.24, HT * u + 1.4)], 8, (p[0], 0, p[2]), angle=20)
        # the old spirelets that stand on its inner corners
        for q in (-1, 1):
            pin(X + e * (R3 + 0.8), ZC + q * (A - 0.4), HT + 1.0, 0.6, 7.4, 4)

    # ---- the porch of San Frutos: a deep round arch, and in it a front of grey stone with columns in two orders
    P = facing(X + R1 + 6.4, ZC, 1, 0)
    top = 18.8
    k.arch(W, P, -7.6, 7.6, -9, top, 0, 4.9, 11.0, -9, 4.6, 16, (0.55, 0.3), None, False, S)
    b.ring(Q, P, 0, 5.75, 11.0, 0.35, 0, 0.22, 16)
    for q in (-1, 1):
        Y = facing(X + R1 + 4.0, ZC + q * 7.6, 0, q)
        wall(k, W, Y, -2.4, 2.4, -9, top, 0, 4)
        rail(Y, -2.4, 2.4, top, 0, 1.2)
        ledge(k, Q, Y, -2.4, 2.4, 11.0, 0.3, 0, 0.3)
    k.poly(S, (X + R1 + 1.6, top, ZC - 7.6), (X + R1 + 6.4, top, ZC - 7.6), (X + R1 + 6.4, top, ZC + 7.6), (X + R1 + 1.6, top, ZC + 7.6))
    rail(P, -7.6, 7.6, top, 0, 1.2)
    ledge(k, Q, P, -7.6, 7.6, top - 1.0, 0.3, 0, 0.4)
    N, G1, G2 = facing(X + R1 + 1.75, ZC, 1, 0), m["gran3"], m["gran"]
    b.rect(G1, N, -4.9, 4.9, -1, 15.8, 0.02)
    b.rect("door", N, -1.45, 1.45, 0, 4.6, 0.12)
    b.arch("door", N, 0, 4.6, 1.45, 4.6, 0.12, 8)
    b.ring(G2, N, 0, 1.45, 4.6, 0.4, 0.05, 0.3, 10, 0)
    for s in (-3.9, -2.5, 2.5, 3.9):
        k.column(G1, N, s, 0.75, 0.9, 7.2, 0.36, 10)
        k.box(G2, (0.95, 0.9, 0.95), (s, 0, 0.75), N)
    k.box(G1, (9.4, 1.0, 1.4), (0, 7.2, 0.7), N)
    k.box(G2, (9.7, 0.3, 1.8), (0, 8.2, 0.75), N)
    for s in (-2.1, 2.1):
        k.column(G1, N, s, 0.6, 8.6, 12.4, 0.26, 8)
    k.box(G1, (5.4, 0.6, 1.1), (0, 12.4, 0.6), N)
    k.add(G1, [N(-2.9, 13.0, 0.05), N(2.9, 13.0, 0.05), N(0, 14.7, 0.05), N(-2.9, 13.0, 1.2), N(2.9, 13.0, 1.2), N(0, 14.7, 1.2)], [(3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 20)
    b.rect("dark", N, -1.15, 1.15, 8.7, 11.2, 0.06)
    b.arch("dark", N, 0, 11.2, 1.15, 11.2, 0.06, 8)
    statue(k, G1, N(0, 8.6, 0.55), 2.7, math.pi / 2)
    for s in (-3.6, 3.6):
        k.turned(G1, [(0.0, 8.5), (0.42, 8.5), (0.3, 9.1), (0.48, 9.3), (0.04, 11.2)], 8, (N(s, 0, 0.7)[0], 0, N(s, 0, 0.7)[2]), angle=25)

    # ---- the plain square block in the corner by the round end, with its little stair turret
    x0, x1, z0, z1, h = X + R2 + 1, X + R1 + 2.6, ZC + A - 0.2, ZE + 5.2, 13.4
    for cx, cz, nx, nz, half in ((x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2)):
        F = facing(cx, cz, nx, nz)
        wall(k, W, F, -half, half, -9, h, 0, 4)
        k.box(Q, (2 * half, 0.5, 0.3), (0, 0.9, 0.05), F)
        rail(F, -half, half, h)
        b.rect("dark", F, -0.45, 0.45, 8.0, 9.6, 0.05)
        k.box(Q, (1.5, 0.25, 0.3), (0, 7.75, 0.1), F)
    for s in (-3.6, 3.6):
        light(facing(x1, (z0 + z1) / 2, 1, 0), s - 0.0, 3.4, 0.7, 6.6)
    k.poly(S, (x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1))
    tx, tz = (x0 + x1) / 2 + 0.6, z1 - 4.4
    k.turned(W, [(2.6, h), (2.6, h + 3.4), (2.95, h + 3.6), (2.95, h + 4.0), (2.7, h + 4.0), (2.7, h + 4.9), (2.4, h + 5.0)], 14, (tx, 0, tz), angle=25)
    k.turned(Q, [(2.3, h + 4.6), (1.9, h + 6.0), (1.0, h + 7.0), (0.5, h + 7.3), (0.5, h + 8.0), (0.62, h + 8.2), (0.05, h + 10.2)], 14, (tx, 0, tz), angle=25)
    for i in range(14):
        a = TAU * i / 14
        k.turned(Q, [(0.16, h + 4.9), (0.24, h + 5.2), (0.02, h + 6.0)], 4, (tx + 2.75 * math.cos(a), 0, tz + 2.75 * math.sin(a)), angle=20)

    # ---- the crossing's dome
    def dome(x, z, y, r, tall, lamp, body, ribs=16, steps=7, n=26):
        """Its courses stepped like a beehive, a lantern of eight lights, a spire."""
        prof = [(r + 0.5, y - 0.5), (r + 0.5, y)]
        for i in range(steps):
            a0, a1 = math.pi / 2 * i / steps * 0.9, math.pi / 2 * (i + 1) / steps * 0.9
            prof += [(r * math.cos(a0), y + tall * math.sin(a0)), (r * math.cos(a1) + 0.14, y + tall * math.sin(a1) - 0.08), (r * math.cos(a1) + 0.14, y + tall * math.sin(a1))]
        k.turned(body, prof, n, (x, 0, z), angle=22)
        u, q = y + tall * math.sin(math.pi / 2 * 0.9), lamp
        k.turned(Q, [(q * 1.5, u - 0.5), (q * 1.55, u + 0.5), (q * 1.2, u + 0.7), (q, u + 0.9), (q, u + q * 2.4), (q * 1.3, u + q * 2.55), (q * 1.35, u + q * 2.8), (q * 0.95, u + q * 2.85), (q * 0.8, u + q * 3.5), (q * 0.42, u + q * 4.0), (q * 0.34, u + q * 4.3), (q * 0.46, u + q * 4.5), (q * 0.2, u + q * 5.6), (0.05, u + q * 6.6)], 16, (x, 0, z), angle=25)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            F = facing(x + math.cos(a) * q * 0.98, z + math.sin(a) * q * 0.98, math.cos(a), math.sin(a))
            b.rect("dark", F, -q * 0.2, q * 0.2, u + 1.3, u + q * 1.9, 0.05)
            b.arch("dark", F, 0, u + q * 1.9, q * 0.2, u + q * 1.9, 0.05, 6)
            a = TAU * i / 8
            k.box(Q, (0.24, q * 1.7, 0.3), (0, u + 0.9, 0), facing(x + math.cos(a) * q * 1.04, z + math.sin(a) * q * 1.04, math.cos(a), math.sin(a)))
        t = u + q * 6.5
        b.cross(m["iron"], x, t, z, 2.0)
        return t

    C = 9.0
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(X + nx * C, ZC + nz * C, nx, nz)
        wall(k, W, F, -C, C, H3 - 1, 36.4, 0, 4)
        rail(F, -C, C, 36.4, 0, 1.1)
        for s in (-4.2, 0, 4.2):
            light(F, s, 33.0, 0.6, 34.6, 0, 0)
    k.poly(S, (X - C, 36.4, ZC - C), (X + C, 36.4, ZC - C), (X + C, 36.4, ZC + C), (X - C, 36.4, ZC + C))
    for a in (-1, 1):
        for c in (-1, 1):
            pin(X + a * (C - 0.2), ZC + c * (C - 0.2), 36.4, 0.62, 7.2, 4)
    k.turned(W, [(8.1, 36.4), (8.1, 38.6), (8.5, 38.9), (8.5, 39.3)], 32, (X, 0, ZC), angle=25)
    dome(X, ZC, 39.3, 7.9, 8.4, 2.1, m["cat3"])

    # ---- the west front: the nave's tall gable between two great buttresses, the aisles and chapels stepping down
    F = facing(X, -50.0, 0, -1)
    wall(k, W, F, -R3 - 0.4, R3 + 0.4, -3, H3, 0, 4)
    crest = [(-R3 - 0.2, H3), (-R3 * 0.62, H3 + 0.9), (-R3 * 0.3, H3 + 2.7), (0, H3 + 3.7), (R3 * 0.3, H3 + 2.7), (R3 * 0.62, H3 + 0.9), (R3 + 0.2, H3)]
    k.poly(W, *[F(s, y, 0) for s, y in crest])
    k.poly(W, *[F(s, y, -1.0) for s, y in crest[::-1]])
    k.grid(Q, [[F(s, y + v, d) for s, y in crest] for v, d in ((-0.4, 0.05), (-0.4, 0.4), (0.9, 0.4), (0.9, -1.1), (-0.4, -1.1))], angle=25)
    for i in range(1, 12):
        s = mix(crest[0][0], crest[-1][0], i / 12)
        y = next(mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) for p, q in zip(crest, crest[1:]) if p[0] <= s <= q[0])
        k.turned(Q, [(0.14, y + 0.9), (0.22, y + 1.2), (0.02, y + 1.9)], 4, (F(s, 0, -0.3)[0], 0, F(s, 0, -0.3)[2]), angle=20)
    k.box(Q, (0.5, 1.6, 0.5), (0, H3 + 4.5, -0.3), F)
    light(F, 0, 17.6, 1.8, 23.0, 0, 2)
    ledge(k, Q, F, -R3, R3, 14.6, 0.35, 0, 0.35)
    for e in (-1, 1):
        A2 = facing(X + e * (R3 + R2) / 2, -49.6, 0, -1)
        B2 = facing(X + e * (R2 + R1) / 2, -49.2, 0, -1)
        w2, w1 = (R2 - R3) / 2, (R1 - R2) / 2
        wall(k, W, A2, -w2, w2, -3, H2, 0, 4)
        rail(A2, -w2, w2, H2)
        light(A2, 0, 14.4, 1.25, 17.4, 0, 1)
        ledge(k, Q, A2, -w2, w2, 12.4, 0.3, 0, 0.25)
        if e > 0:
            wall(k, W, B2, -w1, w1, -3, H1, 0, 4)
            rail(B2, -w1, w1, H1)
            light(B2, 0, 5.4, 0.85, 8.6)
            pier(B2, w1 - 0.4, -3, H1 + 2.6, 1.7, 2.2, 0.85, 9.0, 3)
        pier(F, e * (R3 + 0.9), -3, H3 + 2.2, 2.6, 2.6, 1.35, 13.4, 4)
        for u in (0.42, 0.6, 0.78, 0.93):
            p = F(e * (R3 + 0.9), 0, 1.2)
            k.turned(Q, [(1.5, H3 * u), (1.8, H3 * u + 0.5), (1.45, H3 * u + 1.6)], 8, (p[0], 0, p[2]), angle=20)
        pier(A2, e * (w2 - 0.2), -3, H2 + 2.4, 1.9, 2.2, 1.0, 10.4, 3)
        # the side doors
        for w, d in ((2.0, 0.05), (2.6, 0.5)):
            b.ring(Q, A2, 0, w, 5.2, 0.5, d - 0.05, d + 0.2, 12, 0)
        b.arch("door", A2, 0, 0, 1.9, 5.2, 0.06, 10)
        b.rect(Q, A2, -0.16, 0.16, 0, 7.0, 0.2)
        k.box(Q, (4.4, 0.4, 0.5), (0, 4.4, 0.2), A2)
    # the Door of Pardon
    for r, d in ((2.7, 0.0), (3.3, 0.35), (3.9, 0.7), (4.5, 1.05)):
        k.grid(Q, [ogive(F, 0, -0.5, 9.6 + r * 0.75, r + g, d + u, 7) for g, u in ((0, 0), (0, 0.36), (0.6, 0.36), (0.6, 0))], angle=25)
    k.poly(m["cat3"], *ogive(F, 0, -0.5, 11.6, 2.7, 0.03, 6))
    for s in (-1.25, 1.25):
        b.rect("door", F, s - 0.98, s + 0.98, 0, 4.7, 0.09)
        b.arch("door", F, s, 4.7, 0.98, 4.7, 0.09, 8)
        b.ring(Q, F, s, 0.98, 4.7, 0.2, 0.05, 0.28, 8, 0)
    k.box(Q, (0.4, 5.2, 0.5), (0, 0, 0.3), F)
    statue(k, Q, F(0, 4.2, 0.62), 2.5, -math.pi / 2)
    # the paved terrace before it, and its steps
    k.box(m["gran2"], (62, 0.9, 13.0), (X - 2, -0.9, -56.5))
    for i in range(5):
        k.box(m["gran3"], (24 + i * 1.2, 0.2, 14.0 + i * 1.2), (X, -1.1 - 0.2 * i, -57.0))

    # ---- the tower
    TX, TZ, TW = -18.6, -41.0, 8.3
    BY = [-14, 9.0, 19.0, 30.5, 42.0, 58.5]
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(TX + nx * TW, TZ + nz * TW, nx, nz)
        wall(k, W, F, -TW, TW, BY[0], BY[-1], 0, 4)
        for y in BY[1:]:
            ledge(k, Q, F, -TW, TW, y - 0.3, 0.45, 0, 0.42)
        for i in range(1, 5):
            y0, y1 = BY[i], BY[i + 1]
            belfry = i == 4
            for s in (-3.1, 0, 3.1) if not belfry else (-2.15, 2.15):
                half = 1.18 if not belfry else 1.45
                spring = y1 - 2.4 - half if not belfry else y1 - 5.2
                b.ring(Q, F, s, half, spring, 0.3, 0.0, 0.34, 9, y0 + 0.6)
                if belfry:
                    b.arch("dark", F, s, y0 + 1.6, half - 0.12, spring, 0.05, 10)
                    k.pipe(m["bronze"], [F(s, spring - 0.4, 0.12), F(s, spring - 1.6, 0.12), F(s, spring - 2.4, 0.12)], [0.3, 0.6, 0.85], 8)
                    b.rect("iron", F, s - half, s + half, spring - 0.32, spring - 0.12, 0.1)
                elif i in (1, 3) and s:
                    b.arch("dark", F, s, y0 + 3.4, 0.62, y0 + 5.6, 0.05, 8)
                    b.ring(Q, F, s, 0.62, y0 + 5.6, 0.2, 0.02, 0.2, 8, y0 + 3.4)
            if belfry:
                for s in (-4.6, 0, 4.6):
                    k.box(Q, (0.5, y1 - y0 - 1.0, 0.5), (s, y0 + 0.4, 0.2), F)
                    p = F(s, 0, 0.35)
                    pin(p[0], p[2], y1 - 3.4, 0.3, 3.8, 2)
        rail(F, -TW, TW, BY[-1], 0, 1.3)
    for a in (-1, 1):
        for c in (-1, 1):
            x, z = TX + a * TW, TZ + c * TW
            k.turned(W, [(1.7, -14), (1.7, BY[2]), (1.55, BY[2] + 0.4), (1.55, BY[4]), (1.4, BY[4] + 0.4), (1.4, BY[5] + 1.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for y in BY[1:]:
                k.turned(Q, [(1.72, y - 0.3), (1.95, y - 0.1), (1.95, y + 0.1), (1.55, y + 0.3)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(2, 5):
                k.turned(Q, [(1.55, BY[i] + 5.4), (1.85, BY[i] + 5.8), (1.5, BY[i] + 7.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            pin(x, z, BY[5] + 1.0, 1.15, 13.0, 5, 0)
    k.poly(S, (TX - TW, BY[-1], TZ - TW), (TX + TW, BY[-1], TZ - TW), (TX + TW, BY[-1], TZ + TW), (TX - TW, BY[-1], TZ + TW))
    O, OT = 6.7, 70.6                        # the eight-sided stage over it
    for i in range(8):
        a = TAU * i / 8
        F = facing(TX + math.cos(a) * O, TZ + math.sin(a) * O, math.cos(a), math.sin(a))
        h = O * math.tan(math.pi / 8)
        wall(k, W, F, -h, h, BY[-1], OT, 0, 4)
        b.arch("dark", F, 0, BY[-1] + 2.4, 0.95, OT - 4.6, 0.05, 10)
        b.ring(Q, F, 0, 0.95, OT - 4.6, 0.3, 0.02, 0.3, 10, BY[-1] + 2.4)
        ledge(k, Q, F, -h, h, OT - 2.4, 0.3, 0, 0.25)
        rail(F, -h, h, OT, 0, 1.0)
        q = a + math.pi / 8
        x, z = TX + math.cos(q) * O / math.cos(math.pi / 8), TZ + math.sin(q) * O / math.cos(math.pi / 8)
        k.box(Q, (0.9, OT - BY[-1], 0.9), (0, BY[-1], 0), facing(x, z, math.cos(q), math.sin(q)))
        pin(x, z, OT + 0.2, 0.42, 4.2, 2)
    dome(TX, TZ, OT + 0.2, 5.9, 6.2, 1.45, m["cat3"], steps=6, n=24)

    # ---- behind the tower: the cloister round its court, the long plain hall, the chapel with its eight-sided slate lantern
    def block(x0, x1, z0, z1, y0, y1, lights=(), roof=None, n=4.2):
        for cx, cz, nx, nz, half in ((x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), (x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2)):
            F = facing(cx, cz, nx, nz)
            wall(k, W, F, -half, half, y0, y1, 0, 6.5)
            ledge(k, Q, F, -half, half, y1 - 0.4, 0.45, 0, 0.45)
            c = max(1, round(2 * half / n)) if (nx, nz) in lights else 0
            for i in range(c):
                light(F, mix(-half, half, (i + 0.5) / c), y1 - 6.2, 0.75, y1 - 3.4, 0, 0)

    def tent(mm, x0, x1, z0, z1, y0, y1, along, over):
        b.tent(mm, x0, x1, z0, z1, y0, y1, along, over)
        for u in ((x0, x1) if along == "x" else (z0, z1)):
            k.poly(W, *([(u, y0, z0), (u, y0, z1), (u, y1, (z0 + z1) / 2)] if along == "x" else [(x0, y0, u), (x1, y0, u), ((x0 + x1) / 2, y1, u)]))

    block(-47.6, -27.6, -48.6, -33.0, -16, 15.0, ((-1, 0), (0, -1)))
    tent(m["lead"], -47.6, -27.6, -48.6, -33.0, 15.0, 19.0, "x", 0.5)
    block(-50.4, -40.0, -33.0, 34.0, -18, 10.4, ((-1, 0),))
    block(-40.0, -9.0, -33.0, -24.0, -14, 10.4)
    block(-40.0, -11.0, 5.0, 14.0, -14, 10.4, ((0, 1),))
    tent(T, -50.4, -40.0, -33.0, 34.0, 10.4, 13.0, "z", 0.4)
    tent(T, -40.0, -9.0, -33.0, -24.0, 10.4, 12.6, "x", 0.2)
    tent(T, -40.0, -9.0, 5.0, 14.0, 10.4, 12.6, "x", 0.2)
    for z in [mix(-31, 32, i / 7) for i in range(8)]:
        F = facing(-50.4, z, -1, 0)
        pier(F, 0, -18, 11.0, 1.3, 1.6, 0.55, 4.6, 3)
    block(-40.0, -9.0, 14.0, 34.0, -16, 12.4, ((-1, 0), (0, 1)))
    tent(T, -40.0, -9.0, 14.0, 34.0, 12.4, 16.8, "x", 0.4)
    # the chapel: a square body, an eight-sided drum, a slate roof with its lantern
    cx, cz, cw = -13.5, 47.0, 9.6
    block(cx - cw, cx + cw, cz - cw - 4, cz + cw, -16, 15.6, ((-1, 0), (0, 1)), None, 6.0)
    k.poly(S, (cx - cw, 15.6, cz - cw - 4), (cx + cw, 15.6, cz - cw - 4), (cx + cw, 15.6, cz + cw), (cx - cw, 15.6, cz + cw))
    for a in (-1, 1):
        pin(cx + a * (cw - 0.4), cz + cw - 0.4, 15.6, 0.62, 5.6, 3)
        pin(cx + a * (cw - 0.4), cz - cw + 0.4, 15.6, 0.62, 5.6, 3)
    r = 8.4
    for i in range(8):
        a = TAU * i / 8
        F = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
        h = r * math.tan(math.pi / 8)
        wall(k, W, F, -h, h, 15.6, 24.4, 0, 4)
        ledge(k, Q, F, -h, h, 24.2, 0.5, 0, 0.5)
        light(F, 0, 18.4, 0.8, 21.2, 0, 0)
    k.turned(m["slate"], [(9.7, 24.7), (7.0, 26.6), (4.4, 28.0), (2.6, 28.8), (2.5, 29.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.turned(m["lead"], [(2.3, 29.2), (2.3, 34.0), (2.8, 34.3), (2.8, 34.7), (2.2, 35.6), (2.0, 37.0), (1.1, 38.6), (0.5, 39.2), (0.35, 41.0), (0.7, 41.6), (0.1, 42.6), (0.06, 46.0)], 8, (cx, 0, cz), turn=math.pi / 8, angle=25)
    for i in range(8):
        a = TAU * i / 8
        F = facing(cx + math.cos(a) * 2.16, cz + math.sin(a) * 2.16, math.cos(a), math.sin(a))
        b.arch("dark", F, 0, 29.9, 0.52, 32.4, 0.04, 6)
    return b.node("catedral-segovia", 14.0)


# ------------------------------------------------------------------------ the old town's Romanesque churches
def gallery(b, F, s0, s1, n, door=None, y=0.0, W="gold", tile_back=4.2, up=2.0, low=-4.0, mitre=(0, 0)):
    """An arcaded porch along a church: a granite bench wall, pairs of thin columns, round arches, a cornice on carved brackets, a tiled lean-to."""
    k, m = b.k, b.m
    W, Q, G = m[W], m["gold2"], m["gran"]
    rnd = random.Random(round(s0 * 7 + n))
    pitch, foot, spring, top = (s1 - s0) / n, y + 1.5, y + 4.35, y + 6.5
    for i in range(n):
        a, c = s0 + pitch * i, s0 + pitch * (i + 1)
        mid, gate = (a + c) / 2, door == i
        half = pitch / 2 - 0.24
        k.arch(W, F, a, c, spring, top, mid, half, spring, None, 0.62, 10, None, None, True, Q)
        b.ring(Q, F, mid, half + 0.02, spring, 0.3, 0.0, 0.14, 10)
        for j in range(11):
            t = math.pi * (j + 0.5) / 11
            r = half + 0.17
            k.ball(Q, 0.1, F(mid + r * math.cos(t), spring + r * math.sin(t), 0.14), segs=4, rings=2)
        if not gate:
            k.box(G, (pitch, foot - low, 0.95), (mid, low, -0.3), F)
            k.box(m["cope"], (pitch, 0.2, 1.1), (mid, foot - 0.1, -0.3), F)
        else:
            for q in (a, c):
                k.box(W, (0.62, spring - y + 0.4, 0.9), (q, y - 0.4, -0.3), F)
            k.box(m["gran3"], (pitch, 0.3, 1.6), (mid, y - 0.3, 0.2), F)
            k.box(m["gran3"], (pitch + 0.6, 0.3, 2.4), (mid, y - 0.6, 0.5), F)
    for i in range(n + 1):
        q = s0 + pitch * i
        if door is not None and i in (door, door + 1):
            continue
        if i in (0, n):
            k.box(W, (0.6, spring - foot + 0.2, 0.66), (q + (0.2 if i == 0 else -0.2), foot, -0.31), F)
            continue
        k.box(m["cope"], (0.62, 0.26, 0.9), (q, foot + 0.1, -0.31), F)
        for d in (-0.1, -0.52):
            P = F(q, 0, d)
            k.turned(m["gran2"], [(0.2, foot + 0.34), (0.15, foot + 0.5), (0.14, spring - 0.75)], 8, (P[0], 0, P[2]), angle=40)
        k.box(Q, (0.44, 0.3, 0.8), (q, spring - 0.75, -0.31), F, 1.0)
        k.grid(Q, [[F(q + e * w, v, -0.31 + c * l) for e, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for v, w, l in ((spring - 0.72, 0.2, 0.4), (spring - 0.4, 0.3, 0.46), (spring - 0.16, 0.4, 0.56), (spring - 0.16, 0.44, 0.6), (spring, 0.44, 0.6))], True, 25)
    for i in range(round((s1 - s0) / 0.62)):
        q = s0 + 0.62 * (i + 0.5)
        k.add(m[rnd.choice(("gold2", "gold", "warm"))], [F(q - 0.13, top - 0.5, 0.0), F(q + 0.13, top - 0.5, 0.0), F(q + 0.13, top - 0.06, 0.42), F(q - 0.13, top - 0.06, 0.42), F(q - 0.13, top - 0.06, 0), F(q + 0.13, top - 0.06, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
    k.box(Q, (s1 - s0 + 0.5, 0.24, 1.2), ((s0 + s1) / 2, top - 0.06, -0.05), F)
    c = max(2, round((s1 - s0) / 3))
    e0, e1 = (0.7 if q else 0.4 for q in mitre)
    k.grid(m["tile"], [[F(mix(s0 - e0 + (e0 + tile_back) * mitre[0] * t, s1 + e1 - (e1 + tile_back) * mitre[1] * t, i / c), v, d) for i in range(c + 1)] for v, d, t in ((top + 0.16, 0.7, 0), (top + 0.36, 0.7, 0), (top + up, -tile_back, 1))], angle=15)
    wall(k, m["warm"], F, s0 + tile_back * mitre[0], s1 - tile_back * mitre[1], y - 0.2, top + up, -tile_back, 4)
    k.poly(m["gran3"], F(s0, y + 0.02, 0), F(s1, y + 0.02, 0), F(s1, y + 0.02, -tile_back), F(s0, y + 0.02, -tile_back))


def belltower(b, x, z, half, foot, stages, roof, W="gold", Q="gold2", turnm="slate"):
    """A square bell tower, a string course under every stage, twin or triple arches nested in one another. stages: [ ( top, kind, how many ) ]"""
    k, m = b.k, b.m
    W, Q = m[W], m[Q]
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(x + nx * half, z + nz * half, nx, nz)
        y = foot
        for top, kind, n in stages:
            wall(k, W, F, -half, half, y, top, 0, 3.5)
            k.box(Q, (2 * half + 0.5, 0.26, 0.4), (0, top - 0.26, 0.05), F)
            for i in range(n):
                w = (2 * half - 1.3) / n
                c = -half + 0.65 + w * (i + 0.5)
                r = w / 2 - 0.12
                spring = top - 0.75 - r
                b.ring(Q, F, c, r - 0.22, spring, 0.24, 0.0, 0.24, 9)
                b.ring(Q, F, c, r - 0.72, spring - 0.1, 0.26, 0.0, 0.14, 9, y + 0.45)
                for e in (-1, 1):
                    p = F(c + e * (r - 0.1), 0, 0.14)
                    k.turned(Q, [(0.2, y + 0.1), (0.13, y + 0.4), (0.13, spring - 0.4), (0.25, spring - 0.08), (0.25, spring + 0.06)], 7, (p[0], 0, p[2]), angle=40)
                if kind == "open":
                    b.arch("dark", F, c, y + 0.7, r - 0.76, spring - 0.1, 0.03, 9)
                elif kind == "blind":
                    b.arch("warm", F, c, y + 0.45, r - 0.74, spring - 0.1, 0.03, 9)
            y = top
        for e in (-1, 1):
            p = F(e * half, 0, 0)
            if e > 0:
                k.turned(Q, [(0.3, stages[0][0]), (0.24, stages[0][0] + 0.3), (0.24, stages[-1][0] - 0.4)], 8, (p[0], 0, p[2]), angle=40)
    top = stages[-1][0]
    h = half + 0.55
    k.box(Q, (2 * h, 0.3, 2 * h), (x, top, z))
    prof = [(h * 1.414 * r, top + v) for r, v in roof]
    k.turned(m[turnm], prof, 4, (x, 0, z), turn=math.pi / 4, angle=15)
    return prof[-1][1]


def cock(b, x, y, z):
    """The iron ball, cross and weathercock on top."""
    k, m = b.k, b.m["iron"]
    k.box(b.m["lead"], (0.5, 1.0, 0.5), (x, y - 0.5, z), None, 0.8)
    k.ball(m, 0.3, (x, y + 0.9, z), segs=8, rings=6)
    k.box(m, (0.08, 3.4, 0.08), (x, y + 1.0, z))
    k.box(m, (0.07, 0.08, 1.2), (x, y + 1.9, z))
    c = [(-0.5, 0.0), (-0.1, -0.25), (0.25, -0.1), (0.62, 0.35), (0.7, 0.75), (0.45, 0.55), (0.15, 0.25), (-0.2, 0.35), (-0.4, 0.75), (-0.62, 0.6), (-0.56, 0.3)]
    for d in (0.03, -0.03):
        p = [(x + d, y + 3.2 + v, z + u) for u, v in c]
        k.poly(m, *(p if d > 0 else p[::-1]))


def body(b, x0, x1, z0, z1, y0, y1, m="gold", roof=None, along="z", up=2.4, lights=(), over=0.5):
    """A plain part of a church, its tiled roof, and small square windows [ ( nx, nz, s, y, w, h ) ]."""
    k = b.k
    M = b.m[m]
    for cx, cz, nx, nz, half in ((x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), (x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2)):
        F = facing(cx, cz, nx, nz)
        wall(k, M, F, -half, half, y0, y1, 0, 4)
        ledge(k, b.m["gold2"], F, -half, half, y1 - 0.34, 0.34, 0, 0.34)
        for a, c, s, y, w, h in lights:
            if (a, c) == (nx, nz):
                b.rect("gold2", F, s - w / 2 - 0.2, s + w / 2 + 0.2, y - 0.2, y + h + 0.2, 0.03)
                b.rect("pane", F, s - w / 2, s + w / 2, y, y + h, 0.06)
    if roof == "hip":
        q = min(x1 - x0, z1 - z0) / 2
        a, c = ((x0 + q, x1 - q), ((z0 + z1) / 2,) * 2) if along == "x" else (((x0 + x1) / 2,) * 2, (z0 + q, z1 - q))
        o = over
        P = [(x0 - o, y1, z0 - o), (x1 + o, y1, z0 - o), (x1 + o, y1, z1 + o), (x0 - o, y1, z1 + o)]
        A, C = (a[0], y1 + up, c[0]), (a[1], y1 + up, c[1])
        T = b.m["tile"]
        if along == "x":
            for f in ((P[0], P[1], C, A), (P[1], P[2], C), (P[2], P[3], A, C), (P[3], P[0], A)):
                k.poly(T, *f)
        else:
            for f in ((P[0], P[1], A), (P[1], P[2], C, A), (P[2], P[3], C), (P[3], P[0], A, C)):
                k.poly(T, *f)
    elif roof == "tent":
        b.tent(b.m["tile"], x0, x1, z0, z1, y1, y1 + up, along, over)
        for u in ((x0, x1) if along == "x" else (z0, z1)):
            k.poly(M, *([(u, y1, z0), (u, y1, z1), (u, y1 + up, (z0 + z1) / 2)] if along == "x" else [(x0, y1, u), (x1, y1, u), ((x0 + x1) / 2, y1 + up, u)]))


def apse(b, x, z, r, y0, y1, face=-1, m="gold", n=9, turn=None):
    """A round end with slim columns up it, a window in each second bay, its half cone of tiles. face: which way along z it swells."""
    k = b.k
    a0 = math.pi if face < 0 else 0.0
    k.turned(b.m[m], [(r, y0), (r, mix(y0, y1, 0.5)), (r, y1 - 0.5), (r + 0.35, y1 - 0.3), (r + 0.35, y1)], n * 2, (x, 0, z), a0=a0, a1=a0 + math.pi, angle=30)
    k.turned(b.m["tile"], [(r + 0.5, y1), (0.02, y1 + r * 0.5)], n * 2, (x, 0, z), a0=a0, a1=a0 + math.pi, angle=25)
    for i in range(4):
        a = a0 + math.pi * (i + 0.5) / 4
        P = (x + r * math.cos(a), z + r * math.sin(a))
        k.turned(b.m["gold2"], [(0.22, y0), (0.17, y1 - 0.9), (0.3, y1 - 0.5)], 7, (P[0], 0, P[1]), angle=40)
    for i in range(3):
        a = a0 + math.pi * (i + 1) / 4
        F = facing(x + r * math.cos(a) * 1.0, z + r * math.sin(a) * 1.0, math.cos(a), math.sin(a))
        v = y1 - 4.6
        b.arch("dark", F, 0, v, 0.42, v + 1.9, 0.05, 8)
        b.ring("gold2", F, 0, 0.42, v + 1.9, 0.22, 0.0, 0.2, 8, v)
        b.ring("gold2", F, 0, 0.85, v + 1.9, 0.22, -0.1, 0.2, 8, v)


def esteban():
    # x to the south, over its square; z to the west. y 0 is the paving at the porch's door.
    b = Castile()
    k, m = b.k, b.m
    FX, TZ = 13.7, -7.4
    # the tower
    X, H = FX - 4.3, 4.35
    st = [(16.4, "none", 0), (23.0, "blind", 2), (29.6, "blind", 2), (35.6, "open", 2), (41.6, "open", 2), (47.2, "open", 3)]
    end = belltower(b, X, TZ, H, -4, st, [(1.0, 0.3), (0.5, 3.6), (0.03, 7.0)])
    cock(b, X, end + 0.3, TZ)
    k.box(m["gran"], (2 * H + 0.9, 6.2, 2 * H + 0.9), (X, -4, TZ))
    k.box(m["cope"], (2 * H + 1.1, 0.25, 2 * H + 1.1), (X, 2.1, TZ))
    F = facing(X + H, TZ, 1, 0)
    b.arch("dark", F, 0.6, 3.2, 0.5, 5.0, 0.04, 8)
    b.ring("gold2", F, 0.6, 0.5, 5.0, 0.24, 0, 0.16, 8, 3.2)
    # the porch along the south side and round the west end
    S = facing(FX, 9.3, 1, 0)                 # s = +z
    gallery(b, S, -12.3, 12.0, 10, 4, 0, "gold", 4.2, 2.1, mitre=(0, 1))
    V = facing(4.2, 21.3, 0, 1)               # s = -x
    gallery(b, V, -9.5, 5.6, 6, 3, 0, "gold", 4.2, 2.1, mitre=(1, 0))
    k.box(m["gold"], (0.7, 6.4, 0.7), (FX - 0.32, 0, 20.95))
    # the church behind: nave, transept, round ends, the sacristies
    body(b, -8.4, 9.5, -3.4, 17.3, -4, 11.6, "gold", "hip", "z", 3.0, [(1, 0, s, 9.0, 0.95, 1.4) for s in (-6.6, 0.4, 7.2)] + [(0, 1, 0, 8.6, 1.5, 1.9)])
    body(b, -12.6, 5.0, -13.4, -3.4, -4, 12.6, "gold", "hip", "x", 2.6, [(-1, 0, 0, 8.6, 1.0, 1.6), (0, -1, -5, 9, 0.9, 1.4)])
    apse(b, -4.0, -13.4, 4.2, -4, 10.4)
    body(b, 5.2, 13.6, -21.6, -11.8, -4, 5.4, "gold", "hip", "z", 2.0, [(1, 0, 0.6, 2.6, 0.9, 1.3), (1, 0, -3.0, 2.6, 0.9, 1.3)])
    body(b, -15.6, -8.4, -10.4, 5.6, -4, 7.4, "warm", "tent", "z", 1.6, [(-1, 0, s, 4.2, 0.9, 1.2) for s in (-4, 0, 4)])
    # the round west door under the porch
    D = facing(9.5, 7.0, 1, 0)
    for r, d in ((1.35, 0.1), (1.75, 0.3), (2.15, 0.5)):
        b.ring("gold2", D, 0, r, 3.0, 0.4, d - 0.1, d + 0.1, 10, 0)
    b.arch("door", D, 0, 0, 1.35, 3.0, 0.05, 10)
    return b.node("san-esteban-segovia", 14.0)


def martin():
    # x to the south ( the street of Juan Bravo ), z to the west. y 0 is the ground under its middle; the street is 2 to 3 m lower.
    b = Castile()
    k, m = b.k, b.m
    # the brick tower over its crossing, a stone foot, a slate roof with its lantern
    end = belltower(b, -1.6, -3.2, 3.9, 9.0, [(16.2, "none", 0), (20.8, "open", 2), (25.4, "open", 2)], [(1.0, 0.3), (0.62, 1.6), (0.36, 3.4)], "brick", "brick2")
    n = 8
    x, z = -1.6, -3.2
    k.turned(m["lead"], [(1.55, end - 0.2), (1.55, end + 0.3), (1.05, end + 0.5), (1.05, end + 2.8), (1.5, end + 3.0), (1.45, end + 3.3), (0.95, end + 4.0), (0.6, end + 5.0), (0.62, end + 5.8), (0.85, end + 5.95), (0.35, end + 6.9), (0.05, end + 9.4)], n, (x, 0, z), turn=math.pi / 8, angle=25)
    for i in range(n):
        a = TAU * i / n
        F = facing(x + math.cos(a) * 0.98, z + math.sin(a) * 0.98, math.cos(a), math.sin(a))
        b.arch("dark", F, 0, end + 0.8, 0.24, end + 2.1, 0.04, 6)
    cock(b, x, end + 9.4, z)
    # nave and aisles, the arms of its cross, the three round ends
    body(b, -5.6, 4.0, -14.0, 18.8, -5, 13.2, "gold", "hip", "z", 2.4, [(1, 0, s, 10.4, 0.8, 1.6) for s in (7, 11.5)])
    body(b, -13.4, 11.4, -9.6, -0.6, -5, 11.8, "gold", "tent", "x", 2.2, [])
    body(b, -14.8, 11.4, -0.6, 18.6, -5, 8.8, "gold", "tent", "z", 3.0, [])
    body(b, -14.8, -5.8, -18.0, -9.6, -5, 12.2, "warm", "hip", "z", 2.0, [(0, -1, 0, 6.0, 1.3, 1.9), (-1, 0, 0, 6, 1.1, 1.7)])
    apse(b, -0.6, -20.0, 4.6, -5, 9.6)
    body(b, -5.0, 3.8, -20.0, -13.8, -5, 10.2, "gold", "tent", "z", 1.8)
    apse(b, 7.6, -14.0, 3.0, -5, 8.4)
    body(b, 4.6, 10.6, -14.0, -9.6, -5, 9.0, "gold", "tent", "z", 1.4)
    # the twin windows of the south arm
    F = facing(11.4, -5.1, 1, 0)
    for s in (-1.05, 1.05):
        b.arch("dark", F, s, 7.2, 0.6, 9.2, 0.05, 8)
        b.ring("gold2", F, s, 0.6, 9.2, 0.26, 0, 0.18, 8, 7.2)
        b.ring("gold2", F, s, 0.98, 9.2, 0.2, 0, 0.1, 8, 7.2)
    # the porches: along the street, and across the west front with its tall door
    gallery(b, facing(16.0, 6.4, 1, 0), -12.2, 12.2, 11, None, -0.6, "gold", 4.6, 2.3, low=-6.0)
    k.box(m["gold"], (4.4, 7.6, 0.6), (13.8, -1.0, -5.9))
    b.arch("dark", facing(13.8, -6.2, 0, -1), 0, -0.6, 1.2, 2.6, 0.04, 10)
    b.ring("gold2", facing(13.8, -6.2, 0, -1), 0, 1.2, 2.6, 0.4, 0, 0.25, 10, -0.6)
    W = facing(0.6, 23.2, 0, 1)
    k.arch(m["gold"], W, -5.2, 5.2, -5, 8.2, 0, 2.3, 3.6, -0.6, 1.0, 14, None, None, False, m["gold2"])
    for r, d in ((2.3, 0.05), (2.8, 0.25), (3.3, 0.45)):
        b.ring("gold2", W, 0, r, 3.6, 0.42, d - 0.1, d + 0.12, 14, -0.6)
    k.poly(m["dark"], W(-2.3, -0.6, -1.0), W(2.3, -0.6, -1.0), W(2.3, 6.0, -1.0), W(-2.3, 6.0, -1.0))
    for z0, x0 in ((21.0, 5.8), (21.0, -4.6)):
        e = 1 if x0 > 0 else -1
        G = facing(x0, z0, e, 0)
        wall(k, m["gold"], G, -2.2, 2.2, -5, 8.2, 0, 4)
    b.tent(m["tile"], -4.6, 5.8, 18.6, 23.2, 8.2, 10.2, "z", 0.4)
    k.poly(m["gold"], (-4.6, 8.2, 23.2), (5.8, 8.2, 23.2), (0.6, 10.2, 23.2))
    # the walled terrace at its feet
    T = facing(17.4, 2.0, 1, 0)
    k.box(m["gran"], (32, 5.0, 0.7), (0, -6.0, 0.6), T)
    k.box(m["cope"], (32.2, 0.22, 0.95), (0, -1.0, 0.6), T)
    k.poly(m["gran3"], (13.0, -0.9, -14.0), (18.0, -0.9, -14.0), (18.0, -0.9, 18.6), (13.0, -0.9, 18.6))
    return b.node("san-martin-segovia", 14.0)


BUILD = {"acueducto-segovia": azoguejo, "acueducto-segovia-este": este, "alcazar-segovia": alcazar, "catedral-segovia": catedral, "san-esteban-segovia": esteban, "san-martin-segovia": martin}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

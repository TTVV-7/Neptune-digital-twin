"""City Drive's Lyon: the basilica on its hill, the metal tower beside it, St John's cathedral, the town hall, the law courts' columns, the king on Bellecour.

A model's x runs along its `heading`, z to the right of that, y up, metres ( icon-places.js ).
  python europe_lyon.py OUT id...
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import horse, jet, limbs, person, pool, rider, water  # noqa: E402
from europe_colmar import Ville  # noqa: E402
from europe_flanders import crocket, lancet, ogive, wall  # noqa: E402
from europe_valletta import pierced  # noqa: E402
from europe_york import buttress, moulded  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, rose, statue  # noqa: E402


def stones():
    return {
        "white": mat("ly_stone", 0xDAD2C2, 0.92), "trim": mat("ly_pale", 0xE6DFD0, 0.9), "shade": mat("ly_base", 0xBDB4A3, 0.95), "gold": mat("ly_old", 0xD3BE98, 0.93),
        "goldt": mat("ly_quoin", 0xDCCBA8, 0.92), "copper": mat("ly_copper", 0x6FA08A, 0.7, 0.25), "bronze": mat("ly_bronze", 0x4C5A4E, 0.6, 0.35), "granite": mat("ly_granite", 0x5B5F68, 0.45),
        "slate": mat("ly_slate", 0x4A4F57, 0.8), "lead": mat("ly_lead", 0x7C858B, 0.6, 0.3), "tile": mat("ly_tile", 0x9C6247, 0.88), "gilt": mat("ly_gilt", 0xDDAE3E, 0.32, 0.8),
        "pane": mat("ly_pane", 0x262C33, 0.32, 0.25), "dark": mat("ly_dark", 0x1B1A19, 0.95), "iron": mat("ly_iron", 0x4B4641, 0.7, 0.4), "door": mat("ly_door", 0x5B3A2A, 0.85),
        "front": mat("ly_front", 0xD5C8AB, 0.92), "ledge": mat("ly_pale_warm", 0xE0D5BC, 0.9), "clock": mat("ly_clock", 0xE8E2D2, 0.7), "ledgrey": mat("ly_granite2", 0xA9A49A, 0.85), "lead_old": mat("ly_leaden", 0x5D6668, 0.55, 0.35), "rock": mat("ly_rock", 0x6F6C66, 0.95), "steel": mat("ly_steel", 0x5E5750, 0.65, 0.35), "blind": mat("ly_blind", 0xE4DBBE, 0.9),
    }


class Lyon(Ville):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def corbels(self, m, F, s0, s1, y, high=1.0, out=0.4, step=0.62, d=0.0):
        """Little stone arms under a cornice, and the cornice."""
        k = self.k
        n = max(1, round((s1 - s0) / step))
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            k.box(m, (step * 0.42, high, out * 0.8), (s, y, d + out * 0.4), F)
        ledge(k, m, F, s0, s1, y + high, 0.34, d, d + out + 0.1)

    def crown(self, m, F, s0, s1, y, step=0.95, high=0.85, d=0.0, thick=0.3):
        """A parapet with rounded teeth."""
        k = self.k
        n = max(1, round((s1 - s0) / step))
        k.box(m, (s1 - s0, 0.34, thick), ((s0 + s1) / 2, y, d - thick / 2), F)
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            k.box(m, ((s1 - s0) / n * 0.62, high - 0.34, thick), (s, y + 0.34, d - thick / 2), F, taper=0.7)

    def prism(self, m, x, z, r, n, y0, y1, turn, step=4.0):
        """The walls of a tower of n sides; gives the frame of each and half its width."""
        out = []
        for i in range(n):
            a = turn + TAU * i / n
            ap, h = r * math.cos(math.pi / n), r * math.sin(math.pi / n)
            F = facing(x + math.cos(a) * ap, z + math.sin(a) * ap, math.cos(a), math.sin(a))
            wall(self.k, m, F, -h, h, y0, y1, 0, step)
            out.append((F, h, a))
        return out


# ------------------------------------------------------------------------ Notre-Dame de Fourvière
def fourviere():
    # heading 95.9: x to the east, where its apse stands over the city; the doors are at the west ( -x ).
    b = Lyon()
    k, m = b.k, b.m
    W, T, S = m["white"], m["trim"], m["shade"]
    LOW, C = -9.0, -1.0
    pi8 = math.pi / 8

    def tower(x, z, low):
        for F, h, a in b.prism(S, x, z, 4.95, 8, low, 6.4, 0.0):
            ledge(k, T, F, -h, h, 6.2, 0.4, 0, 0.25)
            b.corbels(T, F, -h, h, 5.3, 0.8, 0.2, 0.7)
        for i, (F, h, a) in enumerate(b.prism(W, x, z, 4.5, 8, 6.4, 23.4, 0.0)):
            for y in (9.4, 15.0, 20.4):
                if i % 2 == 0:
                    k.poly(m["dark"], *disc(F, 0.48, 0.05, 0, y, 14))
                    k.grid(T, [disc(F, r, d, 0, y, 14) for r, d in ((0.48, 0.05), (0.5, 0.14), (0.72, 0.14), (0.74, 0.0))], True, 30)
            b.corbels(T, F, -h, h, 22.4, 0.9, 0.34, 0.6)
            ledge(k, T, F, -h - 0.15, h + 0.15, 23.5, 0.5, 0, 0.5)
        for F, h, a in b.prism(W, x, z, 4.15, 8, 23.9, 35.2, 0.0):
            lancet(k, T, m["dark"], F, 0, 25.6, 32.6, 0.72, 0.05, 0.26, 0)
            for j in range(9):
                k.box(m["steel"], (1.3, 0.1, 0.1), (0, 26.0 + j * 0.62, 0.1), F)
            k.box(T, (1.7, 1.1, 0.14), (0, 25.1, 0.14), F)
            b.corbels(T, F, -h, h, 33.6, 1.3, 0.42, 0.5)
            G = facing(F(0, 0, 0.5)[0], F(0, 0, 0.5)[2], math.cos(a), math.sin(a))
            wall(k, W, G, -h - 0.2, h + 0.2, 35.2, 36.3, 0, 4)
            b.crown(T, G, -h - 0.2, h + 0.2, 36.3, 0.72, 0.95)
        for i in range(8):                                                           # slim shafts at the belfry's corners
            a = pi8 + TAU * i / 8
            k.pipe(T, [(x + math.cos(a) * 4.2, y, z + math.sin(a) * 4.2) for y in (24.0, 33.8)], 0.22, 6)
        k.turned(m["lead"], [(4.3, 36.2), (0.8, 37.4)], 8, (x, 0, z), turn=pi8, angle=15)
        k.turned(m["bronze"], [(0.95, 37.0), (0.7, 38.0), (0.55, 38.8), (0.9, 39.1), (0.85, 39.5), (0.5, 39.8), (0.42, 40.6), (0.16, 46.4)], 8, (x, 0, z), angle=25)
        k.turned(m["bronze"], [(0.55, 39.4), (1.0, 39.7), (0.55, 40.0)], 10, (x, 0, z), angle=60)
        k.box(m["bronze"], (0.2, 2.4, 0.2), (x, 46.2, z))
        k.box(m["bronze"], (0.2, 0.2, 1.6), (x, 47.4, z))

    for x, z, low in ((-30.8, 8.0, -3.0), (-30.8, -10.0, -3.0), (28.6, 8.0, LOW), (28.6, -10.0, LOW)):
        tower(x, z, low)
    # ---- the nave: three great windows a side between piers like towers
    H = 10.4
    for e in (-1, 1):
        F = facing(-1.0, C + e * H, 0, e)                                            # s = -e * ( x + 1 )
        L = 25.6
        S_ = lambda x: -e * (x + 1.0)  # noqa: E731
        wall(k, W, F, -L, L, LOW, 24.0, 0, 3.4)
        b.corbels(T, F, -L, L, 21.6, 1.7, 0.5, 0.8)
        b.crown(T, F, -L, L, 23.7, 1.1, 1.1, 0.55, 0.4)
        ledge(k, T, F, -L, L, 5.9, 0.4, 0, 0.3)
        for x in (-8.9, 6.4, -22.6, 20.0):
            wide = 2.2 if x in (-8.9, 6.4) else 1.25
            for g, q in ((0.0, 0.12), (0.7, 0.32)):
                moulded(k, T, F, S_(x), 8.2, 19.6 + g, wide + g, q * 0.5, 0.36, 0.4)
            lancet(k, T, m["pane"], F, S_(x), 8.2, 19.6, wide, 0.06, 0.2, 2 if wide > 2 else 1, (15.0,))
            k.grid(T, [disc(F, r, 0.3, S_(x), 17.2, 8) for r in (0.35, 0.62)], True, 30)
        for x in (-17.3, -0.6, 13.6):
            G = facing(x, C + e * (H + 1.1), 0, e)
            for y0, y1, w, d in ((LOW, 6.2, 4.4, 2.6), (6.2, 25.0, 3.9, 2.2)):
                k.box(W, (w, y1 - y0, d), (0, y0, 0.0), G)
            for nx, nz, q, r in ((0, e, 1.95, 1.1), (1, 0, 1.1, 1.95), (-1, 0, 1.1, 1.95)):
                P = facing(x + nx * r, C + e * (H + 1.1) + nz * r, nx, nz)
                b.corbels(T, P, -q, q, 23.2, 1.7, 0.4, 0.62)
                wall(k, W, facing(x + nx * (r + 0.45), C + e * (H + 1.1) + nz * (r + 0.45), nx, nz), -q - 0.4, q + 0.4, 25.0, 26.4, 0, 4)
                b.crown(T, facing(x + nx * (r + 0.45), C + e * (H + 1.1) + nz * (r + 0.45), nx, nz), -q - 0.4, q + 0.4, 26.4, 0.8, 1.0)
            k.box(T, (4.6, 0.3, 3.0), (0, 24.8, 0.0), G)
            k.box(W, (1.5, 3.4, 1.0), (0, 19.8, 1.5), G, taper=1.0)
    # its low roof of lead
    for e in (-1, 1):
        k.grid(m["lead"], [[(x, y, C + e * z) for x in (-28.0, -14, 0, 14, 26.0)] for y, z in ((28.4, 0.0), (24.1, H + 0.3))], angle=15)
    # ---- the west front: three arches on dark granite, a row of nine, a carved gable
    F = facing(-33.2, C, -1, 0)                                                      # s = -( z - C )
    I = facing(-28.6, C, -1, 0)
    half = 5.6
    wall(k, W, I, -half, half, -1.0, 16.0, 0, 3)
    for j in range(16):
        ledge(k, S, I, -half, half, j * 0.95 - 0.2, 0.08, 0, 0.05)
    k.box(m["door"], (2.2, 4.4, 0.2), (0, 0.4, 0.1), I)
    k.box(T, (4.0, 0.5, 0.7), (0, 4.9, 0.3), I)
    k.poly(T, I(-2.1, 5.4, 0.5), I(2.1, 5.4, 0.5), I(0, 7.4, 0.5))
    ledge(k, T, I, -half, half, 6.6, 1.4, 0, 0.24)
    for s in (-3.75, 0, 3.75):
        k.arch(W, F, s - 1.875, s + 1.875, 11.4, 17.0, s, 1.45, 13.0, 11.4, 1.0, 12, (0.5, 0.25), None, True, T)
        k.ball(T, 0.55, I(s, 12.6, 0.2), (1, 1, 1), 8, 6)
    k.poly(S, F(-half, 14.6, -1.0), F(half, 14.6, -1.0), I(half, 14.6, 0), I(-half, 14.6, 0))
    for s in (-5.45, -1.875, 1.875, 5.45):
        p = F(s, 0, -0.5)
        k.turned(T, [(0.72, 0.0), (0.72, 0.5), (0.6, 0.7), (0.52, 0.9)], 10, (p[0], 0, p[2]), angle=30)
        k.turned(m["granite"], [(0.46, 0.9), (0.4, 9.6)], 12, (p[0], 0, p[2]), angle=40)
        k.turned(T, [(0.42, 9.6), (0.5, 9.9), (0.82, 10.9), (0.95, 11.2), (0.95, 11.45)], 8, (p[0], 0, p[2]), turn=pi8, angle=30)
        statue(k, T, F(s * 0.96, 14.4, 0.35), 2.2, math.pi)
    ledge(k, T, F, -half, half, 17.0, 0.4, 0, 0.45)
    b.corbels(T, F, -half, half, 16.1, 0.7, 0.3, 0.5)
    n = 9
    for i in range(n):
        a, c = -half + 2 * half * i / n, -half + 2 * half * (i + 1) / n
        q = (a + c) / 2
        k.arch(W, F, a, c, 17.4, 21.0, q, 0.42, 20.0, 17.9, 0.9, 6, None, m["dark"], False, S)
        p = F(a, 0, 0.12)
        if i:
            k.turned(T, [(0.2, 17.9), (0.13, 18.2), (0.13, 19.7), (0.25, 20.2)], 6, (p[0], 0, p[2]), angle=40)
    for y in (21.0, 22.6):
        ledge(k, T, F, -half, half, y, 0.35, 0, 0.4)
    wall(k, W, F, -half, half, 21.35, 25.6, 0, 3)
    b.corbels(T, F, -half, half, 21.6, 0.8, 0.3, 0.5)
    k.poly(W, F(-half, 25.6, 0), F(half, 25.6, 0), F(half, 26.2, 0), F(0, 30.2, 0), F(-half, 26.2, 0))
    for e in (-1, 1):
        k.pipe(T, [F(e * half, 26.3, 0.15), F(0, 30.4, 0.15)], 0.36, 4)
        k.poly(m["lead"], F(e * half, 26.3, 0), F(0, 30.3, 0), (-26, 28.4, C), (-26, 24.6, C + e * H * 0.55))
    for i in range(13):
        s = -4.8 + 9.6 * i / 12
        statue(k, T, F(s, 23.3, 0.12), 1.7 if i != 6 else 3.2, math.pi, triangles=240)
    k.box(T, (0.4, 1.8, 0.4), (0, 30.2, 0), F)
    k.box(T, (1.4, 0.4, 0.4), (0, 31.1, 0), F)
    # its stairs, and the wall of railings before them
    for i in range(9):
        k.box(S, (13.4 + i * 0.5, 0.42, 0.75), (0, 0.0 - 0.36 * (i + 1), 0.9 + i * 0.72), F)
    k.box(S, (13.4, 3.2, 5.6), (0, -3.2, -2.2), F)
    for e in (-1, 1):
        k.box(T, (0.7, 1.1, 7.6), (e * 7.6, -2.4, 4.4), F)
    # ---- the apse: a drum of tall lights behind columns, over the crypt's gallery
    ax, R = 30.4, 8.3
    n = 9
    for i in range(n):
        a = -math.pi / 2 + math.pi * (i + 0.5) / n
        ap, h = R * math.cos(math.pi / 2 / n), R * math.sin(math.pi / 2 / n)
        F = facing(ax + math.cos(a) * ap, C + math.sin(a) * ap, math.cos(a), math.sin(a))
        wall(k, W, F, -h, h, LOW, 7.6, 0, 3)
        k.arch(W, F, -h, h, 7.6, 21.8, 0, h - 0.34, 19.0, 8.2, 0.7, 8, (0.28, 0.2), m["pane"], False, T)
        for y in (11.0, 14.0, 17.0):
            k.box(m["steel"], (2 * h - 0.7, 0.1, 0.1), (0, y, -0.6), F)
        k.box(m["steel"], (0.1, 11.0, 0.1), (0, 8.2, -0.6), F)
        k.box(T, (2 * h, 0.7, 0.9), (0, 7.4, 0.2), F)
        wall(k, W, F, -h, h, 21.8, 24.6, 0, 3)
        b.corbels(T, F, -h, h, 22.6, 1.8, 0.5, 0.56)
        G = facing(ax + math.cos(a) * (ap + 0.6), C + math.sin(a) * (ap + 0.6), math.cos(a), math.sin(a))
        wall(k, W, G, -h - 0.1, h + 0.1, 24.7, 26.0, 0, 3)
        b.crown(T, G, -h - 0.1, h + 0.1, 26.0, 0.72, 0.9)
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * i / n
        p = (ax + math.cos(a) * (R + 0.35), 0, C + math.sin(a) * (R + 0.35))
        k.turned(T, [(0.5, 7.9), (0.5, 8.4), (0.34, 8.7), (0.3, 17.6), (0.56, 18.7), (0.56, 19.0)], 8, p, angle=35)
        k.pipe(W, [(p[0], 19.0, p[2]), (p[0], 22.4, p[2])], 0.36, 6)
    k.turned(m["copper"], [(R + 0.4, 26.1), (4.6, 28.0), (1.6, 29.6), (1.5, 30.2)], 24, (ax, 0, C), angle=12)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(m["bronze"], [(ax + math.cos(a) * r, y, C + math.sin(a) * r) for r, y in ((R + 0.2, 26.3), (4.6, 28.12), (1.6, 29.7))], 0.09, 4)
    k.turned(m["copper"], [(1.9, 29.7), (2.0, 30.3), (1.5, 30.4), (0.7, 31.2), (0.5, 32.4)], 12, (ax, 0, C), angle=30)
    person(k, m["copper"], (ax, 32.2, C), 0, 4.0, ((0.1, 1.12, 0.3), (0.2, 0.62, -0.3)), 0.05, True, 0.75)
    # the crypt's gallery round its foot
    ring = [(33.5, 8.2), (37.0, 6.2), (39.4, 3.0), (39.4, -5.0), (37.0, -8.2), (33.5, -10.2)]
    for (xa, za), (xc, zc) in zip(ring, ring[1:]):
        q = math.dist((xa, za), (xc, zc))
        nx, nz = -(zc - za) / q, (xc - xa) / q
        if nx < 0:
            nx, nz = -nx, -nz
        F = facing((xa + xc) / 2, (za + zc) / 2, nx, nz)
        wall(k, W, F, -q / 2, q / 2, LOW, -0.4, 0, 3)
        n2 = max(3, round(q / 1.25))
        for i in range(n2):
            a, c = -q / 2 + q * i / n2, -q / 2 + q * (i + 1) / n2
            k.arch(W, F, a, c, -0.4, 3.4, (a + c) / 2, (c - a) * 0.36, 2.1, 0.2, 0.9, 6, None, m["dark"], False, S)
        ledge(k, T, F, -q / 2, q / 2, -0.5, 0.4, 0, 0.3)
        ledge(k, T, F, -q / 2, q / 2, 3.4, 0.4, 0, 0.45)
        b.crown(T, F, -q / 2, q / 2, 3.8, 0.9, 0.9, 0.35)
        k.poly(m["lead"], F(-q / 2, 3.7, 0), F(q / 2, 3.7, 0), (31, 6.4, C), (31, 6.4, C))
    F = facing(39.6, C, 1, 0)
    k.arch(W, F, -1.9, 1.9, LOW, -1.6, 0, 1.2, -4.0, -8.0, 0.8, 8, (0.35, 0.2), m["dark"], False, S)
    k.poly(T, F(-2.6, 3.9, 0.4), F(2.6, 3.9, 0.4), F(0, 6.6, 0.4))
    b.rounded_ = None
    k.arch(W, F, -1.2, 1.2, 0.0, 3.8, 0, 0.7, 2.4, 0.2, 0.6, 8, (0.3, 0.2), m["dark"], False, S)
    # ---- the old chapel to the south, its bell tower and the golden Virgin
    G, Q = m["gold"], m["goldt"]
    x0, x1, z0, z1, top = -14.0, 26.0, 18.6, 33.6, 9.0
    for x, z, nx, nz, h in ((x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2), (x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2)):
        F = facing(x, z, nx, nz)
        wall(k, G, F, -h, h, LOW, top, 0, 3.4)
        ledge(k, Q, F, -h - 0.2, h + 0.2, top - 0.3, 0.45, 0, 0.4)
        c = max(2, round(2 * h / 5.0))
        for i in range(c):
            s = -h + 2 * h * (i + 0.5) / c
            lancet(k, Q, m["pane"], F, s, 3.4, 7.2, 0.7, 0.04, 0.22, 0)
    zm, zh = (z0 + z1) / 2, (z1 - z0) / 2
    for e in (-1, 1):
        k.grid(m["tile"], [[(x, y, zm + e * z) for x in (x0 - 0.3, 6, x1 + 0.3)] for y, z in ((12.6, 0.0), (top + 0.1, zh + 0.5))], angle=15)
        k.poly(G, (x0 if e < 0 else x1, top, zm - zh), (x0 if e < 0 else x1, top, zm + zh), (x0 if e < 0 else x1, 12.5, zm))
    tx, tz = -10.0, 22.6
    for y0, y1, h in ((LOW, 9.6, 3.7), (9.6, 15.4, 3.35), (15.4, 20.0, 3.0)):
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(tx + nx * h, tz + nz * h, nx, nz)
            if y0 == LOW:
                wall(k, G, F, -h, h, y0, y1, 0, 3)
                for s in (-1.2, 1.2):
                    lancet(k, Q, m["dark"], F, s, 4.4, 8.0, 0.75, 0.04, 0.24, 0)
            else:
                w, c0, y2, y3 = (0.42, 0.0, 12.2, 14.4) if y0 < 12 else (0.4, 0.0, 16.4, 19.0)
                cs = (-0.95, 0, 0.95)
                pierced(k, G, F, -h, h, y0, y1, [(s - w, s + w, y2, y3) for s in cs], 3)
                for s in cs:
                    k.arch(G, F, s - w, s + w, y2, y3, s, w - 0.05, y3 - w, y2, 0.7, 6, None, m["dark"], False, Q)
                if y0 < 12:
                    k.poly(m["clock"], *disc(F, 0.62, 0.08, 0, 10.9, 16))
                    k.grid(Q, [disc(F, r, d, 0, 10.9, 16) for r, d in ((0.62, 0.08), (0.62, 0.2), (0.85, 0.2), (0.85, 0.0))], True, 30)
            ledge(k, Q, F, -h - 0.15, h + 0.15, y1 - 0.25, 0.4, 0, 0.3)
            if y0 > 12:
                k.poly(G, F(-1.9, y1, 0.05), F(1.9, y1, 0.05), F(0, y1 + 2.1, 0.05))
                for e in (-1, 1):
                    k.pipe(Q, [F(e * 2.0, y1, 0.1), F(0, y1 + 2.2, 0.1)], 0.14, 4)
        if y0 > 12:
            for e in (-1, 1):
                for f in (-1, 1):
                    crocket(k, Q, tx + e * 2.75, y1 - 0.2, tz + f * 2.75, 0.4, 3.0, 2)
    k.turned(m["slate"], [(3.1, 20.0), (3.05, 21.2), (2.75, 22.8), (2.1, 24.4), (1.2, 25.6), (0.9, 25.9)], 8, (tx, 0, tz), turn=pi8, angle=25)
    k.turned(Q, [(1.05, 25.8), (1.05, 26.1), (0.75, 26.3), (0.7, 27.4), (0.95, 27.6), (0.8, 27.9), (0.6, 28.4)], 8, (tx, 0, tz), angle=30)
    statue(k, m["gilt"], (tx, 28.3, tz), 5.2, math.pi / 2, triangles=900)
    return b.node("fourviere", 14, rays=14)


# ------------------------------------------------------------------------ the metal tower on the hill
def metal():
    b = Lyon()
    k, m = b.k, b.m
    I = m["steel"]
    prof = [(0, 8.4), (6, 7.0), (13, 5.6), (22, 4.3), (32, 3.3), (43, 2.5), (54, 1.95), (60, 1.75)]
    half = lambda y: next(mix(a[1], c[1], (y - a[0]) / (c[0] - a[0])) for a, c in zip(prof, prof[1:]) if a[0] <= y <= c[0])  # noqa: E731
    lev = [0, 4.5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 48.5, 52, 55, 58, 60]
    for a, c in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        for g in (0.0, 0.16):                                                        # each leg a pair of bars, thick at the foot
            k.pipe(I, [(a * half(y) * (1 - g * (1 - y / 60) * 0.9), y, c * half(y)) for y in lev], [mix(0.42, 0.2, y / 60) for y in lev], 4)
            k.pipe(I, [(a * half(y), y, c * half(y) * (1 - g * (1 - y / 60) * 0.9)) for y in lev], [mix(0.42, 0.2, y / 60) for y in lev], 4)
        k.box(m["shade"], (3.0, 2.0, 3.0), (a * 8.2, -1.4, c * 8.2))
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        P = lambda s, y: ((nx * half(y) - nz * s * half(y)), y, (nz * half(y) + nx * s * half(y)))  # noqa: E731,B023
        for y0, y1 in zip(lev, lev[1:]):
            r = mix(0.15, 0.08, y0 / 60)
            if y0 >= 9:
                k.pipe(I, [P(-1, y0), P(1, y0)], r, 4, caps=False)
                k.pipe(I, [P(-1, y0), P(1, y1)], r, 4, caps=False)
                k.pipe(I, [P(1, y0), P(-1, y1)], r, 4, caps=False)
            else:                                                                    # the legs stand apart, laced each by itself
                for e in (-1, 1):
                    k.pipe(I, [P(e, y0), P(e * 0.62, (y0 + y1) / 2), P(e, y1)], r, 4, caps=False)
                    k.pipe(I, [P(e * 0.62, y0 + 0.2), P(e * 0.62, y1)], r * 1.4, 4, caps=False)
        k.pipe(I, [P(-0.66 * math.cos(t), 3.0 + 5.6 * math.sin(t)) for t in [math.pi * i / 10 for i in range(11)]], 0.2, 4)       # the arch between its feet
        k.pipe(I, [P(-1, 60), P(1, 60)], 0.12, 4)
    # the platforms: the old restaurant's, and the aerials' above it
    for y, r, h in ((60.0, 3.1, 1.1), (63.6, 2.7, 1.0), (67.0, 2.3, 1.0)):
        k.turned(I, [(1.4, y - 1.0), (r, y - 0.1), (r, y + 0.2)], 8, turn=math.pi / 8, angle=20)
        k.turned(I, [(r, y + 0.2), (r - 0.05, y + 0.2)], 8, turn=math.pi / 8)
        k.turned(m["lead"], [(r, y + 0.2), (0.3, y + 0.25)], 8, turn=math.pi / 8)
        for i in range(8):
            a, c = TAU * (i + 0.5) / 8, TAU * (i + 1.5) / 8
            for q in (0.55, h):
                k.pipe(I, [(math.cos(a) * r, y + 0.2 + q, math.sin(a) * r), (math.cos(c) * r, y + 0.2 + q, math.sin(c) * r)], 0.05, 4, caps=False)
            k.pipe(I, [(math.cos(a) * r, y + 0.2, math.sin(a) * r), (math.cos(a) * r, y + 0.2 + h, math.sin(a) * r)], 0.05, 4, caps=False)
    for a in range(4):
        q = math.pi / 4 + a * math.pi / 2
        k.pipe(I, [(math.cos(q) * 1.6, 60, math.sin(q) * 1.6), (math.cos(q) * 1.1, 70.5, math.sin(q) * 1.1)], 0.13, 4)
        for i in range(5):
            y0, y1, r0 = 60 + 2.1 * i, 62.1 + 2.1 * i, 1.6 - 0.1 * i
            c = q + math.pi / 2
            k.pipe(I, [(math.cos(q) * r0, y0, math.sin(q) * r0), (math.cos(c) * r0, y1, math.sin(c) * r0)], 0.07, 4, caps=False)
    k.turned(m["clock"], [(0.75, 70.4), (0.75, 78.0), (0.3, 78.4)], 10, angle=30)
    k.turned(m["door"], [(0.77, 73.0), (0.77, 74.6)], 10, angle=30)
    k.pipe(I, [(0, 78, 0), (0, 85.9, 0)], [0.16, 0.05], 5)
    for y, a in ((64.8, 0.3), (65.4, 2.1), (68.4, 4.0), (62.0, 5.2)):
        k.turned(m["clock"], [(0.05, 0), (0.55, 0.12), (0.62, 0.3)], 10, (math.cos(a) * 2.3, y, math.sin(a) * 2.3), angle=40)
    return b.node("tour-metallique", 8, rays=12)


# ------------------------------------------------------------------------ St John's cathedral
def saint_jean():
    # heading 113: x to the choir and the river; the front is at -x, on its square.
    b = Lyon()
    k, m = b.k, b.m
    W, T, S = m["gold"], m["goldt"], m["white"]
    LOW, C, FX, FH = -1.6, -0.8, -29.0, 17.3
    F = facing(FX, C, -1, 0)                                                          # s = -( z - C )
    # ---- the front, first storey: three deep doors under gables
    doors = ((0.0, 3.3, 9.6), (-10.2, 2.7, 8.4), (10.2, 2.7, 8.4))
    holes = [(s - h, s + h, 0.0, y) for s, h, y in doors]
    pierced(k, W, F, -FH, FH, LOW, 15.2, holes, 3)
    for s, h, y in doors:
        rings = 5
        for i in range(rings):                                                       # each order set in behind the last
            q = i / rings
            hh, yy, d = h * (1 - 0.46 * q), y * (1 - 0.13 * q), -2.2 * q
            k.grid(T if i % 2 else W, [ogive(F, s, 0.0, yy, hh, d), ogive(F, s, 0.0, yy - y * 0.026, hh - h * 0.092, d - 0.44)], angle=30)
            k.pipe(T, ogive(F, s, 0.3, yy - 0.05, hh - 0.08, d + 0.03), 0.1, 5, caps=False)
        spring = y - h * 1.75
        for e in (-1, 1):
            k.poly(W, *[F(s + e * a, c, 0) for a, c in ((h, spring), (h, y), (0, y))])
        inner, iy = h * 0.54, y * 0.87
        k.poly(T, *ogive(F, s, 0.0, iy, inner, -2.2))
        k.box(m["door"], (inner * 1.25, 3.7, 0.12), (s, 0, -2.12), F)
        k.box(m["dark"], (inner * 0.7, 2.9, 0.1), (s, 0, -2.02), F)
        k.poly(T, F(s - h - 0.6, y * 0.62, 0.12), F(s + h + 0.6, y * 0.62, 0.12), F(s + h + 0.6, y * 0.62 + 0.4, 0.12), F(s - h - 0.6, y * 0.62 + 0.4, 0.12)) if False else None
        apex = y + h * 1.75
        for e in (-1, 1):                                                            # its steep gable
            k.pipe(T, [F(s + e * (h + 0.5), y * 0.74, 0.25), F(s, apex, 0.25)], 0.22, 4)
            for j in range(5):
                t = (j + 0.8) / 5.6
                k.ball(T, 0.22, F(s + e * mix(h + 0.6, 0.1, t), mix(y * 0.74, apex, t) + 0.18, 0.28), segs=5, rings=4)
        k.grid(T, [disc(F, r, d, s, y + h * 0.62, 14) for r, d in ((h * 0.26, 0.05), (h * 0.26, 0.24), (h * 0.36, 0.24), (h * 0.36, 0.05))], True, 30)
        k.turned(T, [(0.16, apex - 0.2), (0.3, apex + 0.5), (0.06, apex + 1.3)], 6, F(s, 0, 0.25)[:1] + (0,) + F(s, 0, 0.25)[2:], angle=40)
    for s in (-16.3, -14.2, -6.3, -4.4, 4.4, 6.3, 14.2, 16.3):                        # niches with spires over them
        for y in (3.2,):
            k.box(T, (1.1, 0.35, 0.6), (s, y, 0.3), F)
            k.poly(m["dark"], *ogive(F, s, y + 0.4, y + 3.2, 0.42, 0.04))
            q = F(s, 0, 0.35)
            crocket(k, T, q[0], y + 3.3, q[2], 0.42, 4.6, 3)
    n = 22
    for i in range(n):                                                               # blind arches under the gallery
        s = -FH + 2 * FH * (i + 0.5) / n
        k.grid(T, [ogive(F, s, 15.8, 18.4, 0.52, d) for d in (0.02, 0.2)] + [ogive(F, s, 15.8, 18.75, 0.7, d) for d in (0.2, 0.02)], angle=30)
        if i % 3 == 1:
            k.poly(m["dark"], F(s - 0.12, 16.2, 0.05), F(s + 0.12, 16.2, 0.05), F(s + 0.12, 17.7, 0.05), F(s - 0.12, 17.7, 0.05))
    wall(k, W, F, -FH, FH, 15.2, 19.4, 0, 3)
    ledge(k, T, F, -FH - 0.2, FH + 0.2, 15.1, 0.3, 0, 0.3)
    ledge(k, T, F, -FH - 0.3, FH + 0.3, 19.2, 0.4, 0, 0.6)
    b.railing(T, F, -FH, FH, 19.6, 1.15, 0.45, 1.3)
    for s in (-17.2, -13.4, -7.2, 7.2, 13.4, 17.2):
        q = F(s, 0, 0.3)
        crocket(k, T, q[0], 19.5, q[2], 0.45, 4.8, 4)
    # ---- the second storey, set back: the rose, the clock, the niches
    U = facing(FX + 1.2, C, -1, 0)
    UH = 15.4
    wall(k, W, U, -UH, UH, 19.4, 32.4, 0, 3)
    rose(k, U, T, m["pane"], 4.1, 26.0, 0.05, 12)
    for i in range(12):
        a = TAU * i / 12
        k.grid(T, [disc(U, r, 0.34, math.cos(a) * 2.75, 26.0 + math.sin(a) * 2.75, 10) for r in (0.58, 0.72)], True, 30)
    k.box(m["door"], (3.0, 3.6, 0.5), (-10.4, 23.0, 0.25), U)
    k.poly(m["door"], U(-12.1, 26.6, 0.6), U(-8.7, 26.6, 0.6), U(-10.4, 27.7, 0.6))
    k.poly(m["clock"], *disc(U, 1.2, 0.56, -10.4, 24.7, 18))
    for a, q in ((1.9, 0.6), (0.4, 0.95)):
        k.pipe(m["dark"], [U(-10.4, 24.7, 0.6), U(-10.4 + math.cos(a) * q, 24.7 + math.sin(a) * q, 0.6)], 0.06, 4)
    for s in (-11.4, -9.4, 9.4, 11.4):
        q = U(s, 0, 0.2)
        crocket(k, T, q[0], 27.9, q[2], 0.45, 3.8, 3)
        if s > 0:
            k.box(T, (1.5, 0.4, 0.7), (s, 22.6, 0.3), U)
            k.poly(m["dark"], *ogive(U, s, 23.4, 27.4, 0.55, 0.05))
    ledge(k, T, U, -UH - 0.2, UH + 0.2, 32.2, 0.4, 0, 0.5)
    b.railing(T, U, -6.2, 6.2, 32.6, 1.0, 0.35, 1.2)
    # its two stump towers, their round stair turrets outside, and the gable between
    for e in (-1, 1):
        x0, zc, h = FX + 1.2, C + e * 10.8, 4.6
        for nx, nz in ((-1, 0), (1, 0), (0, 1), (0, -1)):
            G = facing(x0 + h + nx * h, zc + nz * h, nx, nz)
            wall(k, W, G, -h, h, 19.4 if nx >= 0 else 32.4, 39.6, 0, 3)
            lancet(k, T, m["dark"], G, 0, 34.0, 38.2, 0.95, 0.05, 0.3, 1, (35.8,))
            ledge(k, T, G, -h - 0.1, h + 0.1, 39.4, 0.35, 0, 0.4)
            b.railing(T, G, -h, h, 39.7, 1.0, 0.2, 1.1)
        k.turned(m["tile"], [(6.2, 39.8), (0.1, 41.0)], 4, (x0 + h, 0, zc), turn=math.pi / 4, angle=20)
        for a, c in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            crocket(k, T, x0 + h + a * h, 39.4, zc + c * h, 0.42, 3.6, 3)
        k.turned(W, [(1.75, 19.4), (1.75, 39.8), (1.95, 40.0), (1.95, 40.8)], 8, (x0 + 1.4, 0, zc + e * 5.0), turn=math.pi / 8, angle=20)
        for i in range(4):
            a = math.pi / 4 + TAU * i / 4
            crocket(k, T, x0 + 1.4 + math.cos(a) * 1.5, 40.6, zc + e * 5.0 + math.sin(a) * 1.5, 0.2, 1.8, 2)
    k.poly(W, U(-5.6, 32.6, -0.1), U(5.6, 32.6, -0.1), U(0, 44.6, -0.1))
    lancet(k, T, m["pane"], U, 0, 34.2, 39.6, 0.95, 0.0, 0.3, 1)
    for e in (-1, 1):
        k.pipe(T, [U(e * 5.8, 32.6, 0.05), U(0, 44.8, 0.05)], 0.26, 4)
        for j in range(9):
            t = (j + 0.6) / 9.4
            k.ball(T, 0.3, U(e * mix(5.9, 0.1, t), mix(32.6, 44.8, t) + 0.25, 0.05), segs=5, rings=4)
        k.poly(m["tile"], U(e * 5.8, 32.4, -0.1), U(0, 44.4, -0.1), U(0, 35.4, -9.0), U(e * 5.8, 30.6, -9.0))
    statue(k, T, U(0, 44.6, 0), 1.8, math.pi)
    # ---- the nave with its flying arches, the chapels along it
    H, A, EV, RI = 6.6, 17.4, 27.6, 34.6
    x0, x1 = FX + 2, 24.0
    L, xm = (x1 - x0) / 2, (x0 + x1) / 2
    for e in (-1, 1):
        N, O = facing(xm, C + e * H, 0, e), facing(xm, C + e * A, 0, e)
        wall(k, W, N, -L, L, 14.0, EV, 0, 3.2)
        wall(k, W, O, -L, L, LOW, 13.2, 0, 3.2)
        ledge(k, T, N, -L, L, EV - 0.4, 0.5, 0, 0.45)
        b.railing(T, N, -L, L, EV + 0.1, 1.0, 0.3, 1.3)
        ledge(k, T, O, -L, L, 12.9, 0.4, 0, 0.4)
        b.railing(T, O, -L, L, 13.3, 0.95, 0.25, 1.3)
        k.poly(m["tile"], O(-L, 13.2, -0.3), O(L, 13.2, -0.3), O(L, 18.4, -(A - H)), O(-L, 18.4, -(A - H)))
        n = 8
        for i in range(n):
            s = -L + 2 * L * (i + 0.5) / n
            for q in (-1.15, 1.15):
                lancet(k, T, m["pane"], N, s + q, 20.0, 26.2, 0.85, 0.05, 0.22, 1)
            lancet(k, T, m["pane"], O, s, 4.2, 11.4, 1.35, 0.05, 0.26, 2, (7.0,))
        for i in range(n + 1):
            s = -L + 2 * L * i / n
            buttress(k, W, O, s, 1.1, [(LOW, 8.0, 1.5), (8.0, 13.6, 1.0)])
            q = O(s, 0, 0.4)
            crocket(k, T, q[0], 13.2, q[2], 0.48, 5.6, 4)
            k.pipe(W, [O(s, 16.4, 0.0), O(s, 19.6, -4.4), N(s, 24.6, 0.0)], 0.36, 4, caps=False)
            buttress(k, W, N, s, 0.8, [(16.0, EV - 0.4, 0.5)])
        k.grid(m["tile"], [[(x, y, C + e * z) for x in (x0, x0 + 16, x0 + 34, x1 + 14)] for y, z in ((RI, 0.0), (EV + 0.3, H + 0.15))], angle=15)
    # ---- the two towers over the transept
    for e, cz in ((-1, -18.3), (1, 18.6)):
        cx, h = 29.0, 6.1
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            G = facing(cx + nx * h, cz + nz * h, nx, nz)
            wall(k, W, G, -h, h, LOW, 42.4, 0, 3.2)
            for y in (13.0, 23.4, 29.4):
                ledge(k, T, G, -h - 0.1, h + 0.1, y, 0.35, 0, 0.3)
            for s in (-1, 1):
                k.box(W, (1.2, 42.0 - LOW, 0.7), (s * (h - 0.6), LOW, 0.2), G)
            if nz == e:
                rose(k, G, T, m["pane"], 3.0, 18.4, 0.05, 12)
            else:
                lancet(k, T, m["pane"], G, 0, 15.0, 21.0, 1.1, 0.05, 0.28, 1)
            for s in (-2.4, 0, 2.4):
                lancet(k, T, m["dark"], G, s, 24.8, 28.8, 0.78, 0.05, 0.26, 0)
                for j in range(5):
                    k.box(m["door"], (1.4, 0.12, 0.12), (s, 25.2 + j * 0.55, 0.12), G)
            for s in (-1.75, 1.75):
                lancet(k, T, m["dark"], G, s, 31.0, 40.6, 1.3, 0.05, 0.32, 1, (34.2,))
                for j in range(9):
                    k.box(m["door"], (2.4, 0.12, 0.12), (s, 31.4 + j * 0.62, 0.1), G)
            ledge(k, T, G, -h - 0.1, h + 0.1, 42.0, 0.5, 0, 0.45)
        k.turned(m["door"], [(9.5, 42.5), (9.5, 42.75)], 4, (cx, 0, cz), turn=math.pi / 4, angle=20)
        k.turned(m["tile"], [(9.6, 42.75), (0.1, 45.4)], 4, (cx, 0, cz), turn=math.pi / 4, angle=20)
        k.poly(m["door"], *[(cx + a * 6.7, 42.5, cz + c * 6.7) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.box(m["iron"], (0.16, 3.0, 0.16), (cx, 45.2, cz))
        k.box(m["iron"], (0.16, 0.16, 1.6), (cx, 47.2, cz))
        wall(k, W, facing(23, C + e * 9.4, -1, 0), -3.2, 3.2, 13.0, EV, 0, 3)
        for nz, zz in ((e, C + e * 11.0),):
            pass
    # the transept's roof between them
    for f, x in ((-1, 22.8), (1, 35.2)):
        k.poly(m["tile"], (29, RI - 0.6, C - 12), (29, RI - 0.6, C + 12), (x, EV, C + 12), (x, EV, C - 12))
        G = facing(x, C, f, 0)
        wall(k, W, G, -12, 12, 13.0, EV, 0, 3)
    # ---- the choir over the river: tall lights, buttresses, a crown of openwork
    ax, R, top = 47.2, 8.0, 23.6
    sides = [((35.2, C - R), (ax, C - R))]
    pts = [(ax + R * math.sin(t), C - R * math.cos(t)) for t in [math.pi * i / 7 for i in range(8)]]
    sides += list(zip(pts, pts[1:])) + [((ax, C + R), (35.2, C + R))]
    for j, ((xa, za), (xc, zc)) in enumerate(sides):
        q = math.dist((xa, za), (xc, zc))
        nx, nz = (zc - za) / q, -(xc - xa) / q
        G = facing((xa + xc) / 2, (za + zc) / 2, nx, nz)
        wall(k, W, G, -q / 2, q / 2, LOW, top, 0, 3)
        spots = (0,) if q < 6 else (-3.6, 0, 3.6)
        for s in spots:
            lancet(k, T, m["pane"], G, s, 15.6, 22.4, 1.1, 0.05, 0.28, 1, (18.0,))
            lancet(k, T, m["pane"], G, s, 3.6, 11.6, 0.8, 0.05, 0.24, 0)
            for f in (-0.8, 0.8):
                k.poly(m["dark"], *ogive(G, s + f, 12.6, 14.6, 0.42, 0.04))
        for y in (12.0, 15.0):
            ledge(k, T, G, -q / 2, q / 2, y, 0.3, 0, 0.3)
        ledge(k, T, G, -q / 2 - 0.1, q / 2 + 0.1, top - 0.3, 0.45, 0, 0.5)
        b.railing(T, G, -q / 2, q / 2, top + 0.2, 1.1, 0.35, 1.2)
        P = facing(xa, za, *((nx, nz) if j in (0,) else ((za - C) * 0 + (xa - ax) / R, (za - C) / R)))
        buttress(k, W, P, 0, 1.0, [(LOW, 11.6, 1.5), (11.6, 19.6, 1.0), (19.6, top, 0.6)])
        p = P(0, 0, 0.4)
        crocket(k, T, p[0], top + 0.1, p[2], 0.4, 4.4, 4)
        k.poly(m["tile"], (xa, top + 0.2, za), (xc, top + 0.2, zc), (min(ax, max(xc, 36)), 28.4, C), (min(ax, xa), 28.4, C))
    # its low chapels either side
    for e in (-1, 1):
        G = facing(41.2, C + e * 13.6, 0, e)
        wall(k, W, G, -6.0, 6.0, LOW, 11.0, 0, 3)
        wall(k, W, facing(47.2, C + e * 10.8, 1, 0), -2.8, 2.8, LOW, 11.0, 0, 3)
        ledge(k, T, G, -6.0, 6.0, 10.8, 0.35, 0, 0.35)
        k.poly(m["tile"], (35.2, 11.1, C + e * 14.0), (47.6, 11.1, C + e * 14.0), (47.2, 14.0, C + e * 8.0), (35.2, 14.0, C + e * 8.0))
        for s in (-2.8, 2.8):
            lancet(k, T, m["pane"], G, s, 3.6, 9.4, 1.1, 0.05, 0.26, 1)
    k.box(S, (3.2, 0.5, 37), (FX - 1.4, -0.35, C))
    k.box(S, (5.0, 0.35, 38.6), (FX - 1.6, -0.6, C))
    return b.node("saint-jean-lyon", 14, rays=14)


# ------------------------------------------------------------------------ the town hall on the Place des Terreaux
def hotel():
    # heading 262.7: x to the square ( west ); its courts run back behind the front to the opera.
    b = Lyon()
    k, m = b.k, b.m
    W, T, Q = m["front"], m["ledge"], m["shade"]
    X, C, H = 75.4, 17.1, 23.6
    F = facing(X, C, 1, 0)                                                            # s = z - C
    back, P2 = 55.0, 9.6
    L1, L2, L3 = 8.2, 16.4, 21.8

    def tall(F, s, y, w, h, d, head="flat"):
        """A tall window in its stone frame, blinds down or panes, with a head over it."""
        k.box(T, (w + 0.8, h + 0.5, 0.18), (s, y - 0.25, d + 0.06), F)
        k.box(m["blind"], (w, h, 0.1), (s, y, d + 0.14), F)
        k.box(m["pane"], (w * 0.94, h * 0.5, 0.1), (s, y + 0.05, d + 0.17), F)
        k.box(T, (0.1, h, 0.12), (s, y, d + 0.2), F)
        for t in (0.25, 0.5):
            k.box(T, (w, 0.08, 0.12), (s, y + h * t, d + 0.2), F)
        k.box(T, (w + 1.1, 0.24, 0.5), (s, y + h + 0.4, d + 0.2), F)
        if head == "round":
            k.grid(T, [[F(s - (w / 2 + 0.55) * math.cos(math.pi * i / 10), y + h + 0.64 + 1.0 * math.sin(math.pi * i / 10) * f, d + o) for i in range(11)] for f, o in ((0.7, 0.1), (0.7, 0.5), (1.0, 0.5), (1.0, 0.05))], angle=40)
        elif head == "point":
            k.poly(T, F(s - w / 2 - 0.55, y + h + 0.64, d + 0.4), F(s + w / 2 + 0.55, y + h + 0.64, d + 0.4), F(s, y + h + 1.5, d + 0.4))

    def floors(F, s0, s1, d, n, pav=False):
        k.box(W, (s1 - s0, L3 - -1.0, 2.0), ((s0 + s1) / 2, -1.0, d - 1.0), F)
        for y, h, o in ((0.0, 0.9, 0.18), (L1 - 0.5, 0.7, 0.45), (L2 - 0.5, 0.7, 0.55), (L3 - 0.3, 0.6, 0.7)):
            ledge(k, T, F, s0, s1, y, h, d, d + o)
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            # an arch with its blind down, a tall window over it, an oval or a low one at the top
            ring = [F(s - 1.15 * math.cos(math.pi * j / 10), 4.6 + 1.15 * math.sin(math.pi * j / 10), d + 0.1) for j in range(11)]
            k.poly(m["blind"], F(s - 1.15, 1.2, d + 0.1), F(s + 1.15, 1.2, d + 0.1), *ring[::-1])
            k.grid(T, [[F(s - r * math.cos(math.pi * j / 10), 4.6 + r * math.sin(math.pi * j / 10), d + o) for j in range(11)] for r, o in ((1.15, 0.1), (1.15, 0.26), (1.55, 0.26), (1.55, 0.02))], angle=40)
            for e in (-1, 1):
                k.box(T, (0.4, 3.4, 0.24), (s + e * 1.35, 1.2, d + 0.12), F)
            tall(F, s, L1 + 1.0, 1.7, 3.9, d, "round" if i % 2 else "point")
            tall(F, s, L2 + 0.9, 1.6, 2.2, d, "round")
            if i:
                q = mix(s0, s1, i / n)
                k.poly(m["bronze"], *disc(F, 0.5, d + 0.3, q, 5.9, 12))
                k.grid(T, [disc(F, r, d + o, q, 5.9, 12) for r, o in ((0.5, 0.3), (0.72, 0.3), (0.72, 0.02))], True, 30)
        for s in (s0 + 0.5, s1 - 0.5):                                               # bossed stones at the corners
            for j in range(26):
                k.box(T, (1.0 if j % 2 else 0.75, 0.62, 0.22), (s, 0.9 + j * 0.8, d + 0.1), F)

    floors(F, -H + P2, H - P2, 0.0, 6)
    for e in (-1, 1):
        s0, s1 = sorted((e * H, e * (H - P2)))
        floors(F, s0, s1, 1.0, 2)
        c = (s0 + s1) / 2
        # the pavilion's gable, its square dome of slate and gilding
        k.poly(W, F(s0 + 0.6, L3 + 0.3, 1.0), F(s1 - 0.6, L3 + 0.3, 1.0), F(c, L3 + 3.6, 1.0))
        for f in (-1, 1):
            k.pipe(T, [F(c + f * (P2 / 2 - 0.2), L3 + 0.4, 1.3), F(c, L3 + 3.9, 1.3)], 0.32, 4)
        k.poly(m["bronze"], *disc(F, 0.7, 1.08, c, L3 + 1.4, 14))
        p = F(c, 0, -4.2)
        k.box(W, (P2 + 0.2, 2.6, P2 + 0.8), (p[0], L3, p[2]))
        k.turned(m["slate"], [(7.4, L3 + 2.4), (7.2, L3 + 4.2), (6.1, L3 + 6.0), (4.2, L3 + 7.2), (2.0, L3 + 7.7)], 4, (p[0], 0, p[2]), turn=math.pi / 4, angle=30)
        for a in range(4):
            q = math.pi / 4 + a * math.pi / 2
            k.pipe(m["gilt"], [(p[0] + math.cos(q) * r, y, p[2] + math.sin(q) * r) for r, y in ((7.4, L3 + 2.6), (7.25, L3 + 4.2), (6.15, L3 + 6.05), (4.2, L3 + 7.25), (2.0, L3 + 7.75))], 0.16, 5)
            G = facing(p[0] + math.cos(a * math.pi / 2) * 4.75, p[2] + math.sin(a * math.pi / 2) * 4.75, math.cos(a * math.pi / 2), math.sin(a * math.pi / 2))
            k.grid(m["gilt"], [disc(G, r, d, 0, L3 + 4.9, 12) for r, d in ((0.62, 0.1), (0.62, 0.5), (0.95, 0.5), (0.95, 0.0))], True, 40)
            k.poly(m["dark"], *disc(G, 0.62, 0.2, 0, L3 + 4.9, 12))
        k.turned(m["gilt"], [(1.4, L3 + 7.6), (1.0, L3 + 8.2), (0.35, L3 + 8.6), (0.5, L3 + 9.2), (0.1, L3 + 10.6)], 10, (p[0], 0, p[2]), angle=40)
        for f in (-1, 1):
            q = F(e * (H - P2) - e * 1.0, 0, -5.0 - (1 + f) * 3.4)
            k.box(W, (1.5, 6.4, 2.6), (q[0], L3, q[2]))
            k.box(T, (1.8, 0.4, 2.9), (q[0], L3 + 6.4, q[2]))
    for s in [mix(-H + P2 + 0.5, -5.2, i / 9) for i in range(10)] + [mix(5.2, H - P2 - 0.5, i / 9) for i in range(10)]:      # the balustrade
        q = F(s, 0, 0.35)
        k.turned(T, [(0.16, L3 + 0.3), (0.22, L3 + 0.7), (0.12, L3 + 1.2)], 6, (q[0], 0, q[2]), angle=40)
    for e in (-1, 1):
        k.box(T, (H - P2 - 5.0, 0.26, 0.5), (e * (H - P2 + 5.0) / 2, L3 + 1.2, 0.35), F)
        k.box(T, (1.0, 1.7, 1.0), (e * 8.0, L3 + 0.3, 0.3), F)
        statue(k, T, F(e * 8.0, L3 + 2.0, 0.3), 2.9, 0.0, triangles=500)
    # the middle: the king in bronze over the door, and the clock tower behind
    k.box(m["door"], (2.6, 5.4, 0.3), (0, 0, 0.1), F)
    for e in (-1, 1):
        q = F(e * 2.2, 0, 0.9)
        k.turned(T, [(0.55, 0), (0.55, 0.4), (0.42, 0.6), (0.38, 5.6), (0.55, 6.1), (0.6, 6.4)], 12, (q[0], 0, q[2]), angle=40)
    k.box(T, (6.4, 0.9, 1.8), (0, 6.4, 0.7), F)
    b.railing(T, F, -3.2, 3.2, 7.3, 1.0, 1.4, 0.6)
    k.box(W, (8.4, 5.4, 1.4), (0, L3 - 5.2, 0.2), F)
    ring = [F(-4.2 * math.cos(math.pi * j / 14), L3 + 0.2 + 3.7 * math.sin(math.pi * j / 14), 0.9) for j in range(15)]
    k.poly(W, *ring)
    k.grid(T, [[F(-r * math.cos(math.pi * j / 14), L3 + 0.2 + r * 0.88 * math.sin(math.pi * j / 14), o) for j in range(15)] for r, o in ((4.2, 0.9), (4.2, 1.4), (4.75, 1.4), (4.75, 0.0))], angle=40)
    horse(k, T, F(0, L3 - 2.6, 1.0), math.pi / 2, 1.55)
    rider(k, T, F(0, L3 - 2.6, 1.0), math.pi / 2, 1.55, arm=0.6)
    for (p, s, d, c) in ((m["door"], 0.7, 1.2, 0), (m["clock"], 0.0, 1.2, 1), (m["bronze"], -0.7, 1.2, 2)):       # flags over the balcony
        k.pipe(m["iron"], [F(s, 7.6, 1.3), F(s * 1.6, 10.6, 2.6)], 0.05, 4)
    cx = X - 6.0
    for y0, y1, h in ((L3, 29.0, 3.4), (29.0, 34.6, 3.0)):
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            G = facing(cx + nx * h, C + nz * h, nx, nz)
            wall(k, W, G, -h, h, y0, y1, 0, 3)
            ledge(k, T, G, -h - 0.2, h + 0.2, y1 - 0.4, 0.5, 0, 0.5)
            for e in (-1, 1):
                k.box(T, (0.9, y1 - y0 - 0.4, 0.3), (e * (h - 0.5), y0, 0.12), G)
            if y0 < 25:
                tall(G, 0, 24.6, 1.7, 2.8, 0.0, "round")
            else:
                k.poly(m["clock"], *disc(G, 1.35, 0.2, 0, 31.9, 22))
                k.grid(T, [disc(G, r, d, 0, 31.9, 22) for r, d in ((1.35, 0.2), (1.35, 0.45), (1.8, 0.45), (1.8, 0.0))], True, 30)
                for a, q in ((2.0, 0.7), (0.5, 1.05)):
                    k.pipe(m["dark"], [G(0, 31.9, 0.25), G(math.cos(a) * q, 31.9 + math.sin(a) * q, 0.25)], 0.06, 4)
                k.grid(T, [[G(-r * math.cos(math.pi * j / 10), 34.4 + r * 0.6 * math.sin(math.pi * j / 10), o) for j in range(11)] for r, o in ((1.7, 0.2), (1.7, 0.6), (2.1, 0.6), (2.1, 0.1))], angle=40)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.box(T, (0.6, 3.2, 0.6), (cx + math.cos(a) * 2.35, 34.6, C + math.sin(a) * 2.35))
    k.turned(m["dark"], [(1.7, 34.6), (1.7, 37.8)], 8, (cx, 0, C), angle=20)
    k.turned(T, [(2.9, 34.6), (2.9, 35.0), (2.6, 35.1)], 8, (cx, 0, C), turn=math.pi / 8, angle=20)
    k.turned(T, [(2.6, 37.6), (3.0, 37.9), (3.0, 38.3), (2.6, 38.4)], 16, (cx, 0, C), angle=25)
    k.turned(m["lead"], [(2.6, 38.3), (2.75, 39.2), (2.5, 40.4), (1.8, 41.5), (0.8, 42.2), (0.5, 42.4)], 16, (cx, 0, C), angle=40)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(m["gilt"], [(cx + math.cos(a) * r, y, C + math.sin(a) * r) for r, y in ((2.65, 38.4), (2.8, 39.2), (2.55, 40.4), (1.85, 41.5), (0.8, 42.25))], 0.1, 4)
    k.turned(m["gilt"], [(0.6, 42.3), (0.4, 43.0), (0.55, 43.4), (0.1, 44.2)], 10, (cx, 0, C), angle=40)
    k.pipe(m["iron"], [(cx, 44, C), (cx, 47.4, C)], 0.06, 4)
    # ---- the roof behind the balustrade, and the wings round the courts
    k.box(W, (18.6, L3 + 1.0, 2 * H - 0.6), ((X - 1.5 + back) / 2, -1.0, C))

    def wing(x0, x1, z0, z1, top, rise=5.0, faces="nsew"):
        for name, x, z, nx, nz, h in (("w", x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), ("e", x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2), ("s", (x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2), ("n", (x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2)):
            G = facing(x, z, nx, nz)
            wall(k, W, G, -h, h, -1.0, top, 0, 4)
            if name not in faces:
                continue
            for y, q in ((5.2, 0.35), (top - 0.5, 0.6)):
                ledge(k, T, G, -h, h, y, 0.5, 0, q)
            n = max(1, round(2 * h / 4.2))
            for i in range(n):
                s = -h + 2 * h * (i + 0.5) / n
                for y, hh in ((1.2, 3.0), (6.6, 3.6), (11.4, 2.0)):
                    if y + hh < top - 0.8:
                        k.box(T, (1.9, hh + 0.4, 0.12), (s, y - 0.2, 0.05), G)
                        k.box(m["pane"], (1.4, hh, 0.12), (s, y, 0.09), G)
                        k.box(T, (0.08, hh, 0.14), (s, y, 0.12), G)
        i = min(3.4, (z1 - z0) / 2, (x1 - x0) / 2)
        o = [(x0 - 0.4, z0 - 0.4), (x1 + 0.4, z0 - 0.4), (x1 + 0.4, z1 + 0.4), (x0 - 0.4, z1 + 0.4)]
        q = [(x0 + i, z0 + i), (x1 - i, z0 + i), (x1 - i, z1 - i), (x0 + i, z1 - i)]
        for a in range(4):
            c = (a + 1) % 4
            k.poly(m["slate"], (o[a][0], top, o[a][1]), (o[c][0], top, o[c][1]), (q[c][0], top + rise, q[c][1]), (q[a][0], top + rise, q[a][1]))
        k.poly(m["lead"], *[(x, top + rise, z) for x, z in q])

    wing(56.0, 73.0, C - H + 0.8, C + H - 0.8, L3 + 0.2, 4.4, "")
    wing(-27.0, 56.0, -5.0, 6.4, 14.4, 4.6)
    wing(-27.0, 56.0, 28.6, 40.4, 14.4, 4.6)
    wing(-6.8, 3.0, 5.0, 29.6, 14.4, 4.4)
    wing(-40.0, -26.6, -4.2, 40.6, 17.6, 5.2)
    return b.node("hotel-de-ville-lyon", 14, rays=12)


# ------------------------------------------------------------------------ the law courts with twenty-four columns, on the Saône
def courts():
    # heading 106: x to the river.
    b = Lyon()
    k, m = b.k, b.m
    W, T, Q = m["gold"], m["trim"], m["shade"]
    X, H, F0, YC, YE = 34.4, 37.0, 2.4, 13.2, 16.2
    F = facing(X, 0, 1, 0)                                                            # s = z
    for i in range(8):
        k.box(Q, (2 * H - 2, 0.32, 0.5), (0, F0 - 0.3 * (i + 1), 0.4 + i * 0.42), F)
    k.box(Q, (2 * H, F0 + 1.6, 7.0), (0, -1.6, -3.4), F)
    n = 24
    for i in range(n):
        s = -H + 1.6 + (2 * H - 3.2) * i / (n - 1)
        q = F(s, 0, -1.0)
        k.box(T, (1.7, 0.3, 1.7), (q[0], F0, q[2]))
        k.turned(T, [(0.78, F0 + 0.3), (0.8, F0 + 0.5), (0.66, F0 + 0.7), (0.64, F0 + 4.0), (0.55, YC - 1.6)], 14, (q[0], 0, q[2]), angle=40)
        k.turned(T, [(0.56, YC - 1.6), (0.7, YC - 1.2), (0.66, YC - 0.9), (0.95, YC - 0.35), (0.8, YC - 0.3)], 8, (q[0], 0, q[2]), turn=math.pi / 8, angle=25)
        k.box(T, (1.7, 0.3, 1.7), (q[0], YC - 0.3, q[2]))
        if i < n - 1 and i % 2 == 0:                                                 # doors and tall windows in the wall behind
            c = s + (2 * H - 3.2) / (n - 1) / 2
            B = facing(X - 5.6, 0, 1, 0)
            k.box(T, (2.3, 6.4, 0.2), (c, F0, 0.08), B)
            k.box(m["pane"] if i % 4 else m["door"], (1.7, 5.8, 0.2), (c, F0, 0.13), B)
    wall(k, W, facing(X - 5.6, 0, 1, 0), -H, H, 0.0, YE, 0, 3.4)
    k.box(T, (2 * H + 0.4, YE - YC, 2.2), (0, YC, -1.0), F)
    for y, h, o in ((YC + 1.0, 0.16, 0.12), (YE - 0.6, 0.6, 0.75)):
        ledge(k, T, F, -H - 0.2, H + 0.2, y, h, 0.1, 0.1 + o)
    b.corbels(T, F, -H, H, YE - 1.1, 0.4, 0.4, 0.9, 0.1)
    k.poly(Q, F(-H, YC, -2.0), F(H, YC, -2.0), F(H, YC, -5.6), F(-H, YC, -5.6))
    # the attic, set back, with its row of palmettes
    A = facing(X - 1.8, 0, 1, 0)
    k.box(W, (2 * H - 1.4, 3.2, 14.0), (0, YE, -7.0), A)
    ledge(k, T, A, -H + 0.7, H - 0.7, YE + 2.8, 0.5, 0, 0.5)
    for i in range(38):
        s = -H + 1.4 + (2 * H - 2.8) * i / 37
        k.ball(T, 0.42, A(s, YE + 3.6, 0.2), (0.4, 1.35, 1), 6, 5)
    # the ends and the house behind
    for x0, x1, z0, z1, top in ((-13.6, 29.6, -42.8, 42.8, 13.0), (-34.0, -13.0, -40.0, 40.0, 13.0)):
        for x, z, nx, nz, h in ((x1, 0, 1, 0, z1), (x0, 0, -1, 0, z1), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2), ((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2)):
            G = facing(x, z, nx, nz)
            if nx > 0:
                for s0, s1 in ((-h, -H + 0.5), (H - 0.5, h)):
                    wall(k, W, G, s0, s1, -1.4, top, 0, 3.6)
                    ledge(k, T, G, s0, s1, top - 0.4, 0.6, 0, 0.6)
                continue
            wall(k, W, G, -h, h, -1.4, top, 0, 3.6)
            for y, q in ((6.2, 0.25), (top - 0.4, 0.6)):
                ledge(k, T, G, -h, h, y, 0.6, 0, q)
            c = max(2, round(2 * h / 4.4))
            for i in range(c):
                s = -h + 2 * h * (i + 0.5) / c
                for y, hh in ((1.6, 3.4), (7.8, 3.4)):
                    k.box(T, (2.1, hh + 0.5, 0.14), (s, y - 0.2, 0.06), G)
                    k.box(m["pane"], (1.5, hh, 0.14), (s, y, 0.1), G)
        k.poly(m["tile"], (x0 - 0.5, top + 0.1, z0 - 0.5), (x1 + 0.5, top + 0.1, z0 - 0.5), ((x0 + x1) / 2, top + 4.2, z0 + 12))
        k.poly(m["tile"], (x0 - 0.5, top + 0.1, z1 + 0.5), (x1 + 0.5, top + 0.1, z1 + 0.5), ((x0 + x1) / 2, top + 4.2, z1 - 12))
        for x in (x0 - 0.5, x1 + 0.5):
            k.poly(m["tile"], (x, top + 0.1, z0 - 0.5), (x, top + 0.1, z1 + 0.5), ((x0 + x1) / 2, top + 4.2, z1 - 12), ((x0 + x1) / 2, top + 4.2, z0 + 12))
    return b.node("palais-justice-lyon", 12, rays=12)


# ------------------------------------------------------------------------ the king on his horse, Place Bellecour
def king():
    b = Lyon()
    k, m = b.k, b.m
    T, Q = m["trim"], m["shade"]
    for i, (x, z) in enumerate(((4.4, 3.4), (4.0, 3.0), (3.6, 2.6))):
        k.box(Q, (2 * x, 0.3, 2 * z), (0, -0.3 + i * 0.28, 0))
    k.box(T, (5.4, 0.9, 3.5), (0, 0.5, 0))
    k.box(T, (4.7, 4.4, 2.8), (0, 1.4, 0))
    k.box(T, (5.0, 0.3, 3.1), (0, 5.5, 0))
    k.box(T, (5.5, 0.35, 3.6), (0, 5.8, 0))
    k.box(T, (4.7, 0.45, 2.8), (0, 6.15, 0))
    for e in (-1, 1):                                                                # the two rivers, lying either side in bronze
        F = facing(0, e * 1.4, 0, e)
        k.box(T, (4.0, 1.0, 1.1), (0, 0.9, 0.55), F)
        limbs(k, m["bronze"], lambda x, y, z=0.0: F(x, 1.9 + y, 0.55 + z), 1.0,
              [(1.3, 0.75, 0, 0.3), (0.9, 0.5, 0, 0.32), (0.4, 0.32, 0, 0.3), (-0.1, 0.3, 0, 0.3)],
              [(-0.1, 0.32, 0.1, 0.22), (-0.8, 0.55, 0.15, 0.16), (-1.35, 0.12, 0.15, 0.1), (-1.6, 0.16, 0.15, 0.08)],
              [(-0.1, 0.25, -0.1, 0.2), (-0.9, 0.2, -0.05, 0.15), (-1.7, 0.12, 0.0, 0.09)],
              [(1.25, 0.8, 0.22, 0.12), (0.8, 0.95, 0.35, 0.09), (0.35, 0.7, 0.4, 0.07)],
              [(1.35, 0.72, -0.15, 0.12), (1.55, 0.3, 0.05, 0.09), (1.3, 0.05, 0.2, 0.08)])
        k.pipe(m["bronze"], [F(1.32, 2.7, 0.55), F(1.4, 3.05, 0.58)], 0.13, 7)
        k.ball(m["bronze"], 0.24, F(1.42, 3.15, 0.58), (0.95, 1.2, 0.95), 9, 7)
        k.box(m["bronze"], (1.6, 1.0, 0.08), (0, 4.0, 0.04), F)
    horse(k, m["bronze"], (0, 6.6, 0), 0, 1.85)
    rider(k, m["bronze"], (0, 6.6, 0), 0, 1.85, arm=0.25)
    for x, z, h, nx, nz in ((7.2, 0, 5.4, 1, 0), (-7.2, 0, 5.4, -1, 0), (0, 5.4, 7.2, 0, 1), (0, -5.4, 7.2, 0, -1)):       # a low wall of balusters round it
        F = facing(x, z, nx, nz)
        k.box(T, (2 * h, 0.35, 0.5), (0, 0.0, -0.25), F)
        k.box(T, (2 * h + 0.3, 0.2, 0.6), (0, 0.85, -0.25), F)
        k.box(T, (0.8, 0.95, 0.62), (h - 0.3, 0, -0.25), F)
        n = round(2 * h / 1.1)
        for i in range(1, n):
            k.box(T, (0.55 if i % 4 == 0 else 0.22, 0.5, 0.3), (-h + 2 * h * i / n, 0.35, -0.25), F)
    return b.node("louis-xiv-lyon", 6)


# ------------------------------------------------------------------------ Bartholdi's fountain, Place des Terreaux
def leaper(k, m, at, turn, size, pitch, fling):
    """A horse of the river breaking out of the water: chest high, forelegs thrown out."""
    c, s, cp, sp = math.cos(turn), math.sin(turn), math.cos(pitch), math.sin(pitch)

    def P(x, y, z=0.0):
        x, y = x * cp - (y - 1.0) * sp, 1.0 + x * sp + (y - 1.0) * cp
        return at[0] + (x * c - z * s) * size, at[1] + y * size, at[2] + (x * s + z * c) * size
    limbs(k, m, P, size,
          [(-1.12, 1.42, 0, 0.12), (-0.98, 1.4, 0, 0.32), (-0.5, 1.36, 0, 0.36), (0.1, 1.3, 0, 0.36), (0.6, 1.38, 0, 0.4), (0.92, 1.46, 0, 0.3), (1.05, 1.5, 0, 0.12)],
          [(0.7, 1.5, 0, 0.34), (0.98, 1.88, 0, 0.26), (1.2, 2.2, 0, 0.2), (1.3, 2.36, 0, 0.15)],
          [(1.2, 2.34, 0, 0.15), (1.45, 2.26, 0, 0.16), (1.72, 2.04, 0, 0.105), (1.83, 1.95, 0, 0.09)],
          [(1.5, 2.1, 0, 0.07), (1.72, 1.9, 0, 0.05)],
          [(0.6, 1.74, 0, 0.14), (0.8, 2.1, 0.03, 0.14), (1.02, 2.46, -0.03, 0.11), (1.2, 2.5, 0, 0.05)],
          [(-1.1, 1.55, 0, 0.1), (-1.45, 1.5, 0, 0.14), (-1.8, 1.2, 0.04, 0.1), (-2.0, 0.8, 0.04, 0.03)])
    for z, f in ((0.2, fling), (-0.2, 1.0 - fling)):                                 # forelegs, webbed at the foot
        limbs(k, m, P, size, [(0.78, 1.28, z, 0.2), (1.2, 1.12 + 0.3 * f, z * 1.2, 0.13), (1.52, 1.0 + 0.2 * f, z * 1.25, 0.085), (1.72, 0.6 + 0.35 * f, z * 1.25, 0.06), (1.86, 0.42 + 0.35 * f, z * 1.25, 0.12)])
        limbs(k, m, P, size, [(-0.8, 1.3, z, 0.24), (-0.6, 0.85, z * 1.1, 0.15), (-1.0, 0.5, z * 1.1, 0.09), (-0.9, 0.1, z * 1.1, 0.08)])
    for z in (-0.07, 0.07):
        k.pipe(m, [P(1.26, 2.42, z), P(1.2, 2.6, z * 1.5)], [0.05 * size, 0.012 * size], 5)
    return P


def bartholdi():
    # x to the west, the way the four rivers run: France drives them, her back to the town hall.
    b = Lyon()
    k, m = b.k, b.m
    L, W, D = m["ledgrey"], water(), m["lead_old"]
    wall_ = [(1.0, 0.0), (1.0, 0.55), (1.03, 0.62), (1.03, 0.75), (0.95, 0.78), (0.93, 0.6), (0.93, 0.1)]
    n = 40
    rim = lambda q, y, i: ((8.6 * math.cos(TAU * i / n)) * q, y, 6.6 * math.sin(TAU * i / n) * q)  # noqa: E731
    k.grid(L, [[rim(q, y - 0.1, i) for i in range(n)] for q, y in wall_], True, 30)
    k.poly(W, *[rim(0.94, 0.46, i) for i in range(n)][::-1])
    rng = random.Random(4)
    for i in range(46):                                                              # the rock they break out of
        a, r = rng.random() * TAU, rng.random() ** 0.6
        x, z = -0.6 + math.cos(a) * r * 4.6, math.sin(a) * r * 3.3
        h = (1 - r) * 1.9 + 0.5
        k.box(m["rock"], (1.5 + rng.random(), h, 1.3 + rng.random()), (x, 0.2, z), taper=0.62)
    for z, turn, y, pitch, f in ((-2.5, -0.62, 0.55, 0.26, 0.1), (-0.9, -0.2, 0.95, 0.42, 0.9), (0.9, 0.22, 0.95, 0.36, 0.2), (2.5, 0.66, 0.55, 0.22, 0.8)):
        P = leaper(k, D, (1.5 - abs(z) * 0.35, y, z), turn, 1.32, pitch, f)
        for e in (-0.1, 0.1):
            a = P(1.86, 1.96, e)
            jet(k, W, a, (a[0] + math.cos(turn) * 1.7, 0.5, a[2] + math.sin(turn) * 1.7 + e), 0.5, 0.05)
    # her chariot: a shell on two wheels, piled with reeds and fish
    k.turned(D, [(0.5, 1.7), (1.5, 2.0), (1.9, 2.8), (1.75, 3.0), (1.2, 2.5), (0.3, 2.3)], 16, (-2.5, 0, 0), angle=40)
    for e in (-1, 1):
        F = facing(-2.5, e * 1.75, 0, e)
        k.grid(D, [disc(F, r, d, 0, 2.0, 18) for r, d in ((0.85, 0.0), (0.85, 0.28), (1.1, 0.28), (1.1, 0.0))], True, 30)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(D, [F(0, 2.0, 0.14), F(math.cos(a) * 0.95, 2.0 + math.sin(a) * 0.95, 0.14)], 0.06, 5)
    k.box(D, (1.5, 1.2, 1.7), (-2.7, 2.3, 0), taper=0.8)
    G = lambda x, y, z=0.0: (-2.6 + x * 1.75, 3.2 + y * 1.75, z * 1.75)  # noqa: E731
    limbs(k, D, G, 1.75,                                                             # she sits, robed, one arm on the reins
          [(-0.05, 0.1, 0, 0.27), (0.0, 0.4, 0, 0.21), (0.03, 0.7, 0, 0.23), (0.02, 0.86, 0, 0.12), (0.03, 0.96, 0, 0.07)],
          [(0.0, 0.16, 0.14, 0.18), (0.5, 0.2, 0.18, 0.15), (0.58, -0.28, 0.18, 0.13), (0.62, -0.5, 0.18, 0.12)],
          [(0.0, 0.16, -0.14, 0.18), (0.48, 0.16, -0.18, 0.15), (0.6, -0.3, -0.2, 0.13), (0.66, -0.5, -0.2, 0.12)],
          [(0.03, 0.78, 0.22, 0.09), (0.2, 0.52, 0.34, 0.065), (0.48, 0.56, 0.3, 0.05)],
          [(0.03, 0.78, -0.22, 0.09), (0.24, 0.6, -0.36, 0.065), (0.5, 0.78, -0.34, 0.05)])
    k.pipe(D, [G(0.02, 0.85), G(0.05, 1.08)], 0.12, 8)
    k.ball(D, 0.22, G(0.05, 1.12), (0.95, 1.2, 0.9), 10, 8)
    k.ball(D, 0.25, G(-0.02, 1.17), (1.0, 0.95, 1.05), 8, 6)
    k.ball(D, 0.13, G(-0.16, 1.12), segs=7, rings=5)
    for z, x in ((0.75, -2.0), (-0.85, -2.1)):                                       # the two children by her
        person(k, D, (x, 3.0, z), 0.3 if z > 0 else -0.4, 1.35, ((0.3, 0.75, 0.3), (0.2, 0.5, -0.3)), 0.1)
    for z in (-1, 1):
        k.pipe(D, [G(0.5, 0.56, 0.3 * z), (0.2, 3.0, 0.9 * z), (2.0, 3.1, 1.2 * z)], 0.035, 5)
        jet(k, W, (-1.4, 2.4, z * 1.6), (-0.6, 0.5, z * 5.0), 0.5, 0.05)
    return b.node("bartholdi-lyon", 6)


BUILD = {"bartholdi-lyon": bartholdi, "fourviere": fourviere, "tour-metallique": metal, "saint-jean-lyon": saint_jean, "hotel-de-ville-lyon": hotel, "palais-justice-lyon": courts, "louis-xiv-lyon": king}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1896)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

"""The Amalfi coast for City Drive, as europe.py: Positano's church under its tiled dome with its bell tower, the big white dome of the New Church up the hill, the round watchtower on the cliff;
Amalfi's striped cathedral at the head of its long stairs, the tiled bell tower beside it.
  python europe_amalfi.py OUT id...    ( x out of the front door, z to the right of the map's heading; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_antwerp import Hall  # noqa: E402
from europe_flanders import wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def paints():
    return {
        "yel": mat("am_yellow", 0xE9D29A, 0.93), "grey": mat("am_stone", 0xD3C7B3, 0.94), "greyt": mat("am_pale", 0xC2B49D, 0.94), "old": mat("am_old", 0x85745F, 0.96), "plas": mat("am_plaster", 0xEFE9DB, 0.92), "brown": mat("am_brown", 0x8E7253, 0.92),
        "tile": mat("am_tile", 0xBE6A4A, 0.9), "white": mat("am_white", 0xF1EEE6, 0.85), "maj": [mat(f"am_maj{i}", c, 0.38) for i, c in enumerate((0xC4A43C, 0x4F8056, 0x2F5F86, 0xE9E3CF, 0xA8432F))], "pane": mat("am_pane", 0x2A3037, 0.3, 0.25), "dark": mat("am_dark", 0x15140F, 0.95),
        "door": mat("am_door", 0x3E5A4B, 0.8), "rub": mat("am_rubble", 0xA99A82, 0.97), "iron": mat("am_iron", 0x3A3A38, 0.6, 0.4), "gold": mat("am_gilt", 0xD9AE48, 0.35, 0.8),
        "cw": mat("am_front", 0xE3DACA, 0.9), "cd": mat("am_base", 0x4B403B, 0.9), "camp": mat("am_wall", 0xC9A980, 0.95), "lace": mat("am_lace", 0xECE6D8, 0.85), "ochre": mat("am_ochre", 0xD3A44A, 0.6), "mosg": mat("am_mosaic", 0xD8B25C, 0.45, 0.35), "mosb": mat("am_mosaicblue", 0x3F6A94, 0.5),
        "mosr": mat("am_mosaicred", 0xA85A48, 0.5), "step": mat("am_quoin", 0x9B948A, 0.95), "rose": mat("am_rose", 0xE0C2A2, 0.93), "glass": mat("am_pane2", 0x3A5C86, 0.35, 0.25),
    }


class Coast(Hall):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.m["trim"] = self.m["greyt"]

    def rect(self, m, F, s0, s1, y0, y1, d=0.05):
        self.k.poly(self.m[m] if isinstance(m, str) else m, F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d))

    def arch(self, m, F, s, y0, half, spring, d=0.05, n=10, flat=1.0):
        self.k.poly(self.m[m], F(s - half, y0, d), F(s + half, y0, d), *[F(s + half * math.cos(math.pi * i / n), spring + flat * half * math.sin(math.pi * i / n), d) for i in range(n + 1)])

    def ring(self, m, F, s, half, spring, w, d0=0.02, d1=0.12, n=12, foot=None):
        """A band round an arch's head ( and down its sides to `foot` )."""
        at = [(math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)]
        P = lambda r, q: [*([F(s + r, foot, q)] if foot is not None else []), *[F(s + r * c, spring + r * v, q) for c, v in at], *([F(s - r, foot, q)] if foot is not None else [])]  # noqa: E731
        self.k.grid(self.m[m] if isinstance(m, str) else m, [P(half, d0), P(half, d1), P(half + w, d1), P(half + w, d0)], angle=30)

    def voussoirs(self, F, s, half, spring, w, d, n=13, ms=("cw", "cd"), a0=0.0, a1=math.pi):
        for i in range(n):
            a, c = mix(a0, a1, i / n), mix(a0, a1, (i + 1) / n)
            m = self.m[ms[i % 2]] if isinstance(ms[0], str) else ms[i % len(ms)]
            self.k.poly(m, *[F(s + r * math.cos(t), spring + r * math.sin(t), d) for r, t in ((half, a), (half + w, a), (half + w, c), (half, c))])

    def tiled(self, x, z, y, R, tall, n, rows, look, point=0.25, end=0.96):
        """A dome laid with coloured tiles: look( i, j ) which of them."""
        P = []
        for j in range(rows + 1):
            t = j / rows * end
            r = R * math.cos(t * math.pi / 2) ** (1 - point * 0.6)
            P.append([(x + math.cos(TAU * i / n) * r, y + tall * math.sin(t * math.pi / 2), z + math.sin(TAU * i / n) * r) for i in range(n)])
        sets = {}
        for j in range(rows):
            for i in range(n):
                sets.setdefault(look(i, j), []).append((i, j))
        for c, cells in sets.items():
            for i, j in cells:
                self.k.poly(self.m["maj"][c], P[j][i], P[j][(i + 1) % n], P[j + 1][(i + 1) % n], P[j + 1][i])
        return P[-1]


# ------------------------------------------------------------------------ Positano's church
def assunta():
    b = Coast()
    k, m = b.k, b.m
    Y, G, T, P = m["yel"], m["grey"], m["greyt"], m["pane"]
    LOW = -9.0
    CZ = 1.55

    def window(F, s, y0, w, h, d=0.0, trim="brown", head=False):
        b.rect("pane", F, s - w, s + w, y0, y0 + h, d + 0.05)
        for q in (-w - 0.16, w + 0.16):
            k.box(m[trim], (0.32, h + 0.5, 0.22), (s + q, y0 - 0.1, d + 0.06), F)
        k.box(m[trim], (2 * w + 0.9, 0.36, 0.34), (s, y0 + h, d + 0.1), F)
        k.box(m[trim], (2 * w + 0.8, 0.24, 0.3), (s, y0 - 0.24, d + 0.1), F)
        k.box(m["white"], (0.1, h, 0.08), (s, y0, d + 0.07), F)
        k.box(m["white"], (2 * w, 0.1, 0.08), (s, y0 + h * 0.6, d + 0.07), F)
        if head:
            k.poly(m[trim], F(s - w - 0.6, y0 + h + 0.35, d + 0.2), F(s + w + 0.6, y0 + h + 0.35, d + 0.2), F(s, y0 + h + 1.0, d + 0.2))
    # ---- the front: two storeys of worn grey stucco
    F = facing(19.1, CZ, 1, 0)
    wall(k, G, F, -12, 12, LOW, 11.0, 0, 3)
    wall(k, G, F, -6.7, 6.7, 12.2, 21.6, 0, 3)
    for q in (-1, 1):
        for s in (11.5, 9.9, 6.0, 4.5):
            b.pilaster(F, q * s, 0.8, 10.7, 0.0, 0.85, "greyt")
        for s in (6.05, 4.6):
            b.pilaster(F, q * s, 12.6, 20.6, 0.0, 0.7, "greyt")
        s = q * 7.95                                                                 # a side door, a blind panel over it
        b.rect("door", F, s - 0.75, s + 0.75, 0.3, 3.7, 0.04)
        for u in (-0.92, 0.92):
            k.box(T, (0.34, 3.8, 0.3), (s + u, 0.1, 0.08), F)
        k.box(T, (2.7, 0.4, 0.5), (s, 3.8, 0.12), F)
        k.box(T, (2.1, 1.0, 0.1), (s, 6.3, 0.02), F)
        k.grid(T, [disc(F, r, d, s, 8.4, 12) for r, d in ((0.55, 0.02), (0.62, 0.14), (0.8, 0.14), (0.85, 0.02))], True, 30)
        k.poly(P, *disc(F, 0.56, 0.04, s, 8.4, 12))
        k.box(T, (0.9, 0.9, 0.9), (q * 11.4, 12.2, -0.4), F)
        p = F(q * 11.4, 0, -0.4)
        k.turned(T, [(0.2, 13.1), (0.42, 13.5), (0.5, 14.1), (0.2, 14.5), (0.24, 14.8), (0.02, 15.3)], 8, (p[0], 0, p[2]), angle=40)
        k.poly(G, F(q * 12, 12.2, -0.2), F(q * 6.7, 12.2, -0.2), F(q * 6.7, 16.2, -0.2), F(q * 8.2, 13.8, -0.2), F(q * 10.4, 13.0, -0.2))
        k.grid(T, [[F(q * s, y, d) for s, y in ((12, 12.3), (10.4, 13.1), (8.2, 13.9), (6.7, 16.3))] for d in (0.0, -0.9)], angle=40)
    b.rect("door", F, -1.15, 1.15, 0.3, 4.5, 0.04)
    for u in (-1.45, 1.45):
        k.box(T, (0.55, 4.7, 0.45), (u, 0.1, 0.12), F)
    k.box(T, (4.2, 0.6, 0.8), (0, 4.75, 0.2), F)
    k.poly(T, F(-2.1, 5.35, 0.5), F(2.1, 5.35, 0.5), F(0, 6.7, 0.5))
    for q in (-1, 1):
        k.pipe(T, [F(q * 2.2, 5.4, 0.4), F(0, 6.85, 0.4)], 0.17, 4)
    k.box(T, (3.0, 1.5, 0.12), (0, 7.4, 0.02), F)
    k.box(G, (24.3, 0.9, 0.5), (0, 10.6, 0.05), F)
    for i in range(33):
        k.box(T, (0.34, 0.7, 0.24), (mix(-11.6, 11.6, i / 32), 10.7, 0.3), F)
    ledge(k, T, F, -12.4, 12.4, 11.5, 0.7, 0, 0.9)
    k.poly(P, *disc(F, 1.25, 0.03, 0, 16.4, 20))
    k.grid(T, [disc(F, r, d, 0, 16.4, 20) for r, d in ((1.2, 0.0), (1.25, 0.2), (1.75, 0.2), (1.85, 0.0))], True, 30)
    for a in range(8):
        k.pipe(T, [F(0, 16.4, 0.08), F(math.cos(TAU * a / 8) * 1.25, 16.4 + math.sin(TAU * a / 8) * 1.25, 0.08)], 0.06, 4)
    k.box(T, (7.4, 1.5, 0.1), (0, 18.9, 0.02), F)
    ledge(k, T, F, -6.9, 6.9, 20.6, 0.5, 0, 0.4)
    ledge(k, T, F, -7.5, 7.5, 21.5, 0.6, 0, 1.0)
    k.grid(m["tile"], [[F(s, y, d) for s in (-7.6, 7.6)] for y, d in ((22.1, 1.05), (22.5, 0.4), (22.5, -0.8), (22.1, -1.1))], angle=20)
    for s, y in ((0, 22.4), ):
        k.box(T, (2.6, 0.7, 0.9), (s, y, -0.2), F)
        k.box(T, (1.2, 0.8, 0.7), (s, y + 0.7, -0.2), F)
        p = F(s, 0, -0.2)
        b.cross(m["iron"], p[0], y + 1.5, p[2], 1.9)
    for e in (-1, 1):
        wall(k, G, facing(18.6, CZ + e * 6.7, 0, e), -0.55, 0.55, 12, 22, 0, 4)
    # ---- the nave under red tiles, flat-roofed aisles with a white hump over each bay
    for e in (-1, 1):
        U = facing(4.0, CZ + e * 6.2, 0, e)
        wall(k, Y, U, -14.8, 14.8, 7.0, 14.6, 0, 3)
        for i in range(5):
            window(U, mix(-12, 12, i / 4), 10.9, 0.75, 2.2)
        ledge(k, m["white"], U, -14.8, 14.8, 14.3, 0.4, 0, 0.45)
        A = facing(4.6, CZ + e * 11.7, 0, e)
        wall(k, Y, A, -14.4, 14.4, LOW, 8.4, 0, 3)
        ledge(k, m["white"], A, -14.4, 14.4, 8.2, 0.4, 0, 0.35)
        for i in range(5):
            s = mix(-12, 12, i / 4)
            b.arch("pane", A, s, 3.4, 0.75, 5.2, 0.04)
            b.ring("brown", A, s, 0.75, 5.2, 0.24, 0.02, 0.14, 8, 3.4)
            x = 4.6 + s * -e if e > 0 else 4.6 + s
            k.turned(m["white"], [(2.6, 8.5), (2.2, 9.1), (1.3, 9.6), (0.1, 9.8)], 10, (mix(-7, 14, i / 4), 0, CZ + e * 9.0), angle=60)
        k.poly(m["white"], *[(x, 8.55, z) for x, z in ((-10, CZ + e * 6), (19, CZ + e * 6), (19, CZ + e * 11.8), (-10, CZ + e * 11.8))])
    b.tent(m["tile"], -10, 18.4, CZ - 6.2, CZ + 6.2, 14.6, 18.0, "x", 0.6)
    k.poly(G, (18.5, 14.6, CZ - 6.7), (18.5, 14.6, CZ + 6.7), (18.5, 18.1, CZ))
    # ---- the arms either side of the dome, the choir with its cut corners
    plan = [(-2.5, -15.2), (-15.5, -15.2), (-20.5, -10.5), (-23.6, -4.2), (-23.6, 6.4), (-19.9, 9.5), (-17.7, 14.6), (-2.5, 16.0)]
    for (xa, za), (xb, zb) in zip(plan, plan[1:] + plan[:1]):
        l = math.hypot(xb - xa, zb - za)
        nx, nz = (zb - za) / l, -(xb - xa) / l
        if nx * ((xa + xb) / 2 + 9) + nz * ((za + zb) / 2 - 1) < 0:
            nx, nz = -nx, -nz
        A = facing((xa + xb) / 2, (za + zb) / 2, nx, nz)
        wall(k, Y, A, -l / 2, l / 2, LOW, 12.2, 0, 3)
        ledge(k, m["white"], A, -l / 2 - 0.2, l / 2 + 0.2, 12.0, 0.45, 0, 0.45)
        for i in range(max(1, round(l / 5)) if l < 30 else 0):
            s = mix(-l / 2, l / 2, (i + 0.5) / max(1, round(l / 5)))
            window(A, s, 7.6, 0.7, 2.2)
            b.arch("pane", A, s, 1.4, 0.8, 3.2, 0.04)
            b.ring("white", A, s, 0.8, 3.2, 0.2, 0.02, 0.12, 8, 1.4)
            b.arch("dark", A, s, -5.6, 1.5, -3.4, 0.04)
            b.ring("yel", A, s, 1.5, -3.4, 0.35, 0.02, 0.2, 10, -5.6)
        k.box(m["white"], (l, 0.3, 0.25), (0, 5.8, 0.05), A)
    k.poly(m["white"], *[(x, 12.4, z) for x, z in plan])
    for x, z, r in ((-9, -10.4, 4.4), (-9, 12.6, 3.4), (-19, 1.2, 4.2)):
        k.turned(m["white"], [(r, 12.4), (r * 0.9, 13.4), (r * 0.6, 14.3), (r * 0.25, 14.8), (0.1, 14.9)], 14, (x, 0, z), angle=60)
    # ---- the drum, the dome in yellow, green and blue tiles, the lantern
    D = (-9.0, CZ)
    r8 = [TAU * (i + 0.5) / 8 for i in range(8)]
    k.grid(Y, [[(D[0] + math.cos(a) * r, y, D[1] + math.sin(a) * r) for a in r8] for y, r in ((11.5, 6.9), (14.6, 6.9), (15.4, 6.2), (21.4, 6.2))], True, 20)
    for i in range(8):
        a = TAU * i / 8
        A = facing(D[0] + math.cos(a) * 5.73, D[1] + math.sin(a) * 5.73, math.cos(a), math.sin(a))
        window(A, 0, 17.0, 0.75, 2.4, 0.0, "brown", i % 2 == 0)
        k.box(m["white"], (4.9, 0.4, 0.5), (0, 21.0, 0.1), A)
        for s in (-2.1, 2.1):
            k.box(m["plas"], (0.55, 6.0, 0.2), (s, 15.2, 0.03), A)
    k.turned(m["tile"], [(6.6, 21.3), (6.7, 21.6), (5.7, 22.1)], 32, (*D[:1], 0, D[1]), angle=30)

    def look(i, j):
        v = i % 8
        if v in (0, 1):
            return (4, 3, 2, 3)[(j + v) % 4]
        return 1 if (i + j) % 3 == 0 else 0
    b.tiled(D[0], D[1], 21.9, 5.75, 7.4, 64, 18, look, 0.32, 0.93)
    k.turned(Y, [(1.5, 28.7), (1.5, 29.2), (1.1, 29.3), (1.1, 31.8), (1.45, 32.0), (1.45, 32.4)], 8, (D[0], 0, D[1]), angle=25)
    for i in range(8):
        a = TAU * i / 8
        b.arch("pane", facing(D[0] + math.cos(a) * 1.12, D[1] + math.sin(a) * 1.12, math.cos(a), math.sin(a)), 0, 29.6, 0.22, 31.0, 0.02, 6)
    k.turned(m["maj"][0], [(1.35, 32.4), (1.1, 33.1), (0.5, 33.7), (0.1, 34.0)], 12, (D[0], 0, D[1]), angle=50)
    k.turned(m["iron"], [(0.05, 34.0), (0.32, 34.5), (0.05, 34.9)], 8, (D[0], 0, D[1]), angle=50)
    b.cross(m["iron"], D[0], 34.8, D[1], 1.7)
    # ---- the bell tower: brown stone corners, white panels, a row of points round the top
    X, Z, h = 14.1, 19.6, 3.6
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + ax * h, Z + az * h, ax, az)
        wall(k, m["old"], F, -h, h, LOW, 9.0, 0, 3)
        wall(k, m["plas"], F, -h, h, 9.0, 24.0, 0, 3)
        for y0, y1, o in ((0.0, 8.6, 1.15), (9.4, 16.4, 1.1), (17.2, 23.4, 1.0)):
            for s in (-h + 0.55, h - 0.55, -h + 1.65, h - 1.65):
                k.box(m["old"], (0.85, y1 - y0, 0.35), (s, y0, 0.06), F)
            c = mix(y0, y1, 0.3)
            b.arch("dark" if y0 > 5 else "old", F, 0, c, o, c + (y1 - y0) * 0.36, 0.05)
            b.ring("old", F, 0, o, c + (y1 - y0) * 0.36, 0.3, 0.02, 0.2, 10, c)
            for d, w in ((0.0, 0.5), (0.5, 0.9)):
                k.box(m["old"], (2 * h + w, 0.4, w), (0, y1 + d - 0.1, 0.1), F)
        for i in range(8):
            s = mix(-h, h, i / 7)
            p = F(s, 0, 0.1)
            k.turned(m["old"], [(0.2, 24.0), (0.2, 24.5), (0.3, 24.8), (0.05, 25.4)], 6, (p[0], 0, p[2]), angle=40)
    k.poly(m["plas"], *[(X + a * h, 24.0, Z + c * h) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    return b.node("positano-church", 12.0)


# ------------------------------------------------------------------------ the New Church on the hill
def nuova():
    # A round church of plain plaster under one wide white dome, seen over all the roofs; its thin bell tower beside it. x to the sea.
    b = Coast()
    k, m = b.k, b.m
    C = m["grey"]
    LOW = -8.0
    n = 24
    k.grid(C, [[(math.cos(TAU * i / n) * r, y, math.sin(TAU * i / n) * r) for i in range(n)] for y, r in ((LOW, 7.6), (0, 7.5), (7.6, 7.5))], True, 30)
    k.turned(m["greyt"], [(7.5, 7.4), (8.0, 7.7), (8.0, 8.1), (7.0, 8.3), (6.9, 11.6), (7.3, 11.9), (7.3, 12.3), (6.8, 12.5)], n, (0, 0, 0), angle=30)
    k.turned(m["white"], [(6.9, 12.4), (6.6, 13.6), (5.8, 14.8), (4.5, 15.7), (2.6, 16.3), (0.1, 16.5)], n, (0, 0, 0), angle=60)
    k.turned(m["iron"], [(0.06, 16.4), (0.25, 16.9), (0.05, 17.2)], 6, (0, 0, 0), angle=50)
    b.cross(m["iron"], 0, 17.1, 0, 1.4)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        F = facing(math.cos(a) * 6.95, math.sin(a) * 6.95, math.cos(a), math.sin(a))
        b.arch("pane", F, 0, 8.7, 1.1, 9.9, 0.06, 8)
        b.ring("greyt", F, 0, 1.1, 9.9, 0.22, 0.0, 0.18, 8, 8.7)
        F = facing(math.cos(a) * 7.5, math.sin(a) * 7.5, math.cos(a), math.sin(a))
        b.rect("pane", F, -0.6, 0.6, 3.6, 5.6, 0.1)
        for q in (-0.8, 0.8):
            k.box(m["greyt"], (0.26, 2.4, 0.2), (q, 3.4, 0.08), F)
        k.box(m["greyt"], (2.2, 0.3, 0.4), (0, 5.7, 0.1), F)
    # the porch and front, a low hall behind
    F = facing(9.6, 0, 1, 0)
    wall(k, C, F, -5.2, 5.2, LOW, 8.2, 0, 3)
    for e in (-1, 1):
        wall(k, C, facing(6.0, e * 5.2, 0, e), -3.6, 3.6, LOW, 8.2, 0, 3)
        for s in (4.7, 2.4):
            b.pilaster(F, e * s, 0.4, 7.6, 0, 0.6, "greyt")
    k.poly(m["white"], (9.6, 8.2, -5.2), (9.6, 8.2, 5.2), (2.4, 8.2, 5.2), (2.4, 8.2, -5.2))
    ledge(k, m["greyt"], F, -5.6, 5.6, 7.9, 0.5, 0, 0.5)
    k.poly(C, F(-4.0, 8.4, 0.1), F(4.0, 8.4, 0.1), F(0, 10.2, 0.1))
    b.rect("door", F, -0.95, 0.95, 0.2, 3.6, 0.04)
    k.box(m["greyt"], (2.9, 0.4, 0.5), (0, 3.7, 0.1), F)
    b.arch("pane", F, 0, 5.0, 0.8, 5.9, 0.04)
    # the bell tower: three small storeys, a cap of coloured tiles
    X, Z, h = 5.6, 8.6, 1.35
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + ax * h, Z + az * h, ax, az)
        wall(k, m["rose"], F, -h, h, LOW, 18.2, 0, 3)
        for y in (8.0, 12.0, 15.2, 18.0):
            k.box(m["white"], (2 * h + 0.5, 0.3, 0.45), (0, y, 0.08), F)
        for y in (9.0, 12.8, 15.9):
            b.arch("dark", F, 0, y, 0.5, y + 1.3, 0.04, 8)
            b.ring("white", F, 0, 0.5, y + 1.3, 0.16, 0.0, 0.12, 8, y)
        for s in (-h + 0.2, h - 0.2):
            k.box(m["white"], (0.4, 10.0, 0.12), (s, 8.0, 0.03), F)
    k.turned(m["tile"], [(1.55, 18.3), (1.5, 18.9), (1.0, 19.9), (0.35, 20.9), (0.05, 21.8)], 8, (X, 0, Z), turn=TAU / 16, angle=30)
    b.cross(m["iron"], X, 21.6, Z, 1.2)
    return b.node("positano-chiesa-nuova", 8.0)


# ------------------------------------------------------------------------ the watchtower
def tower():
    b = Coast()
    k, m = b.k, b.m
    n = 20
    r = random.Random(4)
    k.grid(m["rub"], [[(math.cos(TAU * i / n) * (q + r.uniform(-0.05, 0.05)), y, math.sin(TAU * i / n) * (q + r.uniform(-0.05, 0.05))) for i in range(n)] for y, q in ((-9, 5.6), (-3, 5.3), (0, 5.2), (3, 5.0), (6, 4.85), (9, 4.7), (11.6, 4.65))], True, 50)
    k.turned(m["rub"], [(4.65, 11.5), (4.95, 11.8), (4.95, 13.4), (4.4, 13.4), (4.4, 12.2)], n, (0, 0, 0), angle=30)
    k.poly(m["step"], *[(math.cos(TAU * i / n) * 4.5, 12.2, math.sin(TAU * i / n) * 4.5) for i in range(n)])
    for i in range(10):
        a = TAU * (i + 0.5) / 10
        F = facing(math.cos(a) * 4.68, math.sin(a) * 4.68, math.cos(a), math.sin(a))
        k.box(m["rub"], (1.7, 1.0, 0.55), (0, 13.4, 0), F)
    for a, y, w, h, top in ((0.12, 8.4, 0.45, 1.5, True), (-0.2, 8.4, 0.45, 1.5, True), (0.35, 0.6, 0.7, 2.2, False), (-0.35, 0.6, 0.7, 2.2, False), (1.6, 6.6, 0.5, 1.4, True), (-1.6, 6.6, 0.5, 1.4, True), (0.0, 4.6, 0.3, 0.6, False)):
        q = mix(5.2, 4.68, min(1, (y + h / 2) / 9.5)) + 0.04
        F = facing(math.cos(a) * q, math.sin(a) * q, math.cos(a), math.sin(a))
        (b.arch("pane", F, 0, y, w, y + h - w, 0.05, 8) if top else b.rect("dark", F, -w, w, y, y + h, 0.05))
        k.box(m["step"], (2 * w + 0.5, 0.25, 0.25), (0, y - 0.25, 0.04), F)
    for i in range(7):                                                               # a pine's crown on the roof, as there is
        a = i * 2.4
        k.ball(m["leaf"] if "leaf" in m else mat("am_leaf", 0x55663A, 1.0), 1.3, (math.cos(a) * 1.7 - 1.0, 14.6 + (i % 3) * 0.6, math.sin(a) * 1.7), (1.2, 0.7, 1.2), 8, 5, 60)
    return b.node("torre-trasita", 6.0)


# ------------------------------------------------------------------------ Amalfi's cathedral
def amalfi():
    # Height 0 is the square. The stairs climb 10.5 m from it to a porch striped black and white; the gilded front stands over that, the bell tower to its left.
    b = Coast()
    k, m = b.k, b.m
    W, D, L = m["cw"], m["cd"], m["lace"]
    Y0 = 10.5
    LOW = -6.0
    MID = 2.4
    F = facing(30.0, 0, 1, 0)

    def frieze(F, s0, s1, y, h, d=0.04, step=1.0):
        """A row of little squares set cornerwise, yellow and black and white by turns."""
        k.box(W, (s1 - s0, h, 0.08), ((s0 + s1) / 2, y, d - 0.03), F)
        n = max(1, round((s1 - s0) / step))
        for i in range(n):
            s, q = mix(s0, s1, (i + 0.5) / n), h * 0.42
            c = y + h / 2
            k.poly(D, F(s - q, c, d + 0.03), F(s, c - q, d + 0.03), F(s + q, c, d + 0.03), F(s, c + q, d + 0.03))
            q *= 0.5
            k.poly(m["ochre"] if i % 2 else W, F(s - q, c, d + 0.05), F(s, c - q, d + 0.05), F(s + q, c, d + 0.05), F(s, c + q, d + 0.05))
    # ---- the stairs: one long flight between walls, broad steps spreading at its foot
    b.flight(m["step"], (57.0, 0.0, MID), (33.5, Y0, MID), 11.0, 60, LOW)
    k.poly(m["step"], (33.6, Y0, MID - 5.5), (33.6, Y0, MID + 5.5), (29.9, Y0, MID + 5.5), (29.9, Y0, MID - 5.5))
    for e in (-1, 1):
        z = MID + e * 5.9
        for q in (-0.4, 0.4):
            k.poly(m["plas"], (57.4, LOW, z + q), (30, LOW, z + q), (30, Y0 + 1.0, z + q), (33.5, Y0 + 1.0, z + q), (57.4, 0.9, z + q))
        k.grid(m["grey"], [[(57.4, 0.9, z + q), (33.5, Y0 + 1.0, z + q), (30, Y0 + 1.0, z + q)] for q in (-0.55, 0.55)], angle=20)
        k.box(m["grey"], (1.5, 2.4, 1.5), (58.0, -0.6, z))
        k.turned(m["grey"], [(0.35, 1.8), (0.7, 2.3), (0.72, 2.9), (0.3, 3.4), (0.05, 3.6)], 10, (58.0, 0, z), angle=40)
        for i in range(4):
            k.box(m["step"], (2.6 - i * 0.5, 0.18 * (i + 1) + 1.0, 4.6 - i * 0.9), (57.9, -1.0, z + e * 2.6))
    for i in range(5):
        r = 6.6 + (5 - i) * 0.42
        k.box(m["step"], (1.2 + (5 - i) * 0.42, 0.17, 2 * r), (57.2 + (5 - i) * 0.21, -0.17 * (5 - i), MID))
    # ---- the porch: three bays of woven tracery, a wide arch, the tall one, a wide arch, one more bay
    pitch = 5.35
    bays = [(MID + (i - 1) * pitch, kind) for i, kind in ((-1, "lace"), (0, "wide"), (1, "tall"), (2, "wide"), (3, "lace"), (4, "lace"), (5, "lace"))]
    s0, s1 = bays[0][0] - pitch / 2, bays[-1][0] + pitch / 2
    TOP = Y0 + 8.4
    holes = []
    for s, kind in bays:
        half, spring = (2.15, Y0 + 4.6) if kind != "tall" else (2.2, Y0 + 8.4)
        if kind == "tall":
            holes.append([s - half, s + half, Y0, TOP])
        else:
            holes.append([s - half, s + half, Y0 + (1.15 if kind == "lace" else 0), spring + half])
            n = 12
            arc = [(s - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]
            k.grid(W, [[F(a, y, 0) for a, y in arc], [F(a, spring + half, 0) for a, y in arc]])
        b.voussoirs(F, s, half, spring, 0.62, 0.05, 17)
        # its inside, deep
        edge = [(s - half, Y0), *[(s - half * math.cos(math.pi * i / 10), spring + half * math.sin(math.pi * i / 10)) for i in range(11)], (s + half, Y0)]
        k.grid(m["rose"], [[F(a, y, d) for a, y in edge] for d in (0.05, -1.0)], angle=40)
        if kind == "lace":
            for z0, z1, mm in ((0, 1.15, "cw"), ):
                b.rect(mm, F, s - half, s + half, Y0 + z0, Y0 + z1, 0.0)
            for i in range(5):
                c = mix(s - half, s + half, (i + 0.5) / 5)
                b.rect("ochre" if i % 2 else "cd", F, c - 0.36, c + 0.36, Y0 + 0.2, Y0 + 0.95, 0.03)
                w = 0.1
                b.rect("cd" if i % 2 else "cw", F, c - w, c + w, Y0 + 0.28, Y0 + 0.87, 0.05)
                b.rect("cd" if i % 2 else "cw", F, c - 0.28, c + 0.28, Y0 + 0.48, Y0 + 0.68, 0.05)
            k.box(L, (2 * half, 0.18, 0.5), (s, Y0 + 1.1, -0.1), F)
            cols = [s + q * 0.86 for q in (-2, -1, 0, 1, 2)]
            for c in cols:
                k.pipe(L, [F(c, Y0 + 1.25, -0.2), F(c, Y0 + 4.0, -0.2)], 0.1, 6, caps=False)
                k.box(L, (0.34, 0.26, 0.34), (c, Y0 + 3.9, -0.2), F)
                for e in (-1, 1):                                                    # arches crossing one another till the big one stops them
                    pts = []
                    for i in range(11):
                        t = i / 10
                        u, y = c + e * 2.15 * (1 - math.cos(t * math.pi / 2)) * 1.25, Y0 + 4.1 + 2.6 * math.sin(t * math.pi / 2)
                        if (u - s) ** 2 + max(0.0, y - spring) ** 2 > half * half * 0.98:
                            break
                        pts.append(F(u, y, -0.2))
                    if len(pts) > 1:
                        k.pipe(L, pts, 0.1, 5, caps=False)
        else:
            for e in (-1, 1):
                k.pipe(m["plas"], [F(s + e * (half + 0.15), Y0 + 0.5, 0.35), F(s + e * (half + 0.15), Y0 + 4.2, 0.35)], 0.26, 8, caps=False)
                k.box(m["plas"], (0.9, 0.6, 0.8), (s + e * (half + 0.15), Y0 + 4.15, 0.3), F)
                k.box(m["plas"], (0.8, 0.5, 0.8), (s + e * (half + 0.15), Y0, 0.3), F)
                if kind == "tall":
                    k.pipe(m["plas"], [F(s + e * (half + 0.2), Y0 + 4.8, 0.3), F(s + e * (half + 0.2), Y0 + 8.0, 0.3)], 0.2, 8, caps=False)
                    k.box(m["plas"], (0.7, 0.45, 0.7), (s + e * (half + 0.2), Y0 + 8.0, 0.25), F)
    b.bands(F, s0, s1, Y0, TOP, holes, 0.0, 0.95, 0.5, W, D)
    b.bands(F, s0, s1, LOW, Y0, [], 0.0, 1.3, 0.5, W, D)
    b.bands(facing(26.6, s0, 0, -1), -3.4, 3.4, LOW, TOP, [], 0.0, 0.95, 0.5, W, D)
    k.poly(m["dark"], F(s0, Y0, -6.4), F(s1, Y0, -6.4), F(s1, TOP + 0.6, -6.4), F(s0, TOP + 0.6, -6.4))
    k.poly(m["rose"], F(s0, Y0 + 0.02, 0), F(s1, Y0 + 0.02, 0), F(s1, Y0 + 0.02, -6.4), F(s0, Y0 + 0.02, -6.4))
    B = facing(23.7, 0, 1, 0)                                                          # inside: the bronze doors under a gold half round, painted walls
    b.rect("rose", B, MID - 6.5, MID + 6.5, Y0, Y0 + 11.0, 0.0)
    b.rect("door", B, MID - 1.3, MID + 1.3, Y0, Y0 + 4.2, 0.1)
    b.arch("mosg", B, MID, Y0 + 4.5, 1.7, Y0 + 4.6, 0.1)
    b.ring("cw", B, MID, 1.7, Y0 + 4.6, 0.35, 0.05, 0.25, 12, Y0)
    b.arch("mosb", B, MID, Y0 + 6.9, 0.9, Y0 + 8.6, 0.1)
    for q in (0, 1):
        frieze(F, s0, s1 if q == 0 else s1, TOP - 0.1 + q * 0.62, 0.6, 0.06 + q * 0.06, 0.95 - q * 0.2)
    ledge(k, D, F, s0 - 0.2, s1 + 0.1, TOP + 1.1, 0.25, 0, 0.5)
    k.grid(m["tile"], [[F(s, y, d) for s in (s0 - 0.2, s1)] for y, d in ((TOP + 1.35, 0.55), (TOP + 1.6, 0.0), (TOP + 3.0, -6.4))], angle=20)
    # the porch's own gable over the three middle bays, all patterns
    gw, gy, ga = 8.3, TOP + 1.1, TOP + 6.4
    hs, hsp, hh = MID, Y0 + 8.4, 2.2
    n = 14
    arc = [(hs - hh * math.cos(math.pi * i / n), hsp + hh * math.sin(math.pi * i / n)) for i in range(n + 1)]
    line = lambda s: gy + (ga - gy) * (1 - abs(s - hs) / gw)  # noqa: E731
    k.grid(W, [[F(a, y, 0.1) for a, y in arc], [F(a, line(a), 0.1) for a, y in arc]])
    for e in (-1, 1):
        k.poly(W, F(hs + e * hh, TOP, 0.1), F(hs + e * gw, TOP, 0.1), F(hs + e * gw, gy, 0.1), F(hs + e * hh, line(hs + e * hh), 0.1))
        for r in range(4):
            for c in range(7):
                s, y = hs + e * (hh + 0.95 + c * 0.85), gy + 0.55 + r * 0.85
                if y + 0.6 < line(s + e * 0.45):
                    q = 0.38
                    k.poly(D, F(s - q, y, 0.13), F(s, y - q, 0.13), F(s + q, y, 0.13), F(s, y + q, 0.13))
                    q = 0.17
                    k.poly(m["ochre"] if (r + c) % 2 else W, F(s - q, y, 0.15), F(s, y - q, 0.15), F(s + q, y, 0.15), F(s, y + q, 0.15))
        for o, mm, w in ((0.0, D, 0.28), (0.45, W, 0.2), (0.8, D, 0.16)):
            k.pipe(mm, [F(hs + e * (gw + 0.3), gy - o * 1.1 + 0.1, 0.25), F(hs, ga - o * 1.1 + 0.15, 0.25)], w, 4)
        k.grid(m["tile"], [[F(hs + e * (gw + 0.6), gy - 0.15, d), F(hs, ga + 0.35, d)] for d in (0.6, -6.6)], angle=20)
    b.voussoirs(F, hs, hh, hsp, 0.7, 0.16, 19)
    k.grid(m["mosb"], [[F(a, y, 0.05) for a, y in arc], [F(a, y, -6.0) for a, y in arc]], angle=60)
    # ---- the front of the church itself, over the porch
    X = 23.4
    G = facing(X, 0, 1, 0)
    NW, AW = 7.0, 12.2
    N0, EAVE, APEX = TOP + 2.5, Y0 + 22.4, Y0 + 26.8
    for e in (-1, 1):                                                                # the aisles' sloping shoulders
        a, y0, y1 = MID + e * NW, Y0 + 17.0, Y0 + 13.6
        z = MID + e * AW
        k.poly(W, G(a, N0 - 3, 0), G(z, N0 - 3, 0), G(z, y1, 0), G(a, y0, 0))
        for i in range(4):
            y = N0 + 0.4 + i * 0.9
            for j in range(5):
                s = a + e * (0.7 + j * 1.0)
                if y + 0.8 < mix(y0, y1, (abs(s - MID) + 0.5 - NW) / (AW - NW)):
                    k.poly(D, *[G(s + u * 0.42, y + v * 0.42, 0.04) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))])
                    k.poly(m["ochre"], *[G(s + u * 0.18, y + v * 0.18, 0.06) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))])
        k.pipe(D, [G(z, y1, 0.15), G(a, y0, 0.15)], 0.25, 4)
        k.grid(m["tile"], [[G(MID + e * (AW + 0.5), y1 + 0.05, d), G(a, y0 + 0.4, d)] for d in (0.4, -36)], angle=20)
    b.bands(G, MID - NW, MID + NW, N0 - 3, N0 + 4.6, [], 0.0, 0.8, 0.5, W, D)
    for i in range(9):                                                               # tall pointed windows in a row, blue glass
        x = MID + (i - 4) * 1.45
        b.ring("cw", G, x, 0.42, N0 + 3.2, 0.2, 0.02, 0.12, 8, N0 + 1.0)
        k.poly(m["glass"], G(x - 0.42, N0 + 1.0, 0.05), G(x + 0.42, N0 + 1.0, 0.05), G(x + 0.42, N0 + 3.2, 0.05), G(x + 0.24, N0 + 3.7, 0.05), G(x, N0 + 3.95, 0.05), G(x - 0.24, N0 + 3.7, 0.05), G(x - 0.42, N0 + 3.2, 0.05))
    frieze(G, MID - NW, MID + NW, N0 + 4.6, 0.8, 0.05, 0.9)
    b.rect("mosg", G, MID - NW, MID + NW, N0 + 5.4, EAVE - 0.5, 0.05)
    k.box(m["ochre"], (2 * NW, 0.3, 0.2), (MID, N0 + 6.5, 0.1), G)
    for i in range(24):                                                              # a row of small arches crossing, under the saints
        x = MID + (i - 11.5) * 0.575
        b.ring("cw", G, x, 0.36, N0 + 5.95, 0.1, 0.06, 0.12, 6)
    for i in range(12):                                                              # the saints each in a niche between thin columns, no more than coloured robes from below
        x = MID + (i - 5.5) * 1.14
        y = N0 + 6.8
        b.arch("dark", G, x, y, 0.4, y + 2.5, 0.07, 8)
        b.ring("ochre", G, x, 0.4, y + 2.5, 0.16, 0.05, 0.24, 8, y)
        mm = ("mosb", "mosr", "cw", "mosg", "ochre", "mosr")[i % 6]
        k.poly(m[mm], G(x - 0.27, y + 0.1, 0.1), G(x + 0.27, y + 0.1, 0.1), G(x + 0.19, y + 2.0, 0.1), G(x - 0.19, y + 2.0, 0.1))
        k.poly(m["rose"], *disc(G, 0.17, 0.12, x, y + 2.25, 8))
    frieze(G, MID - NW, MID + NW, EAVE - 1.1, 0.6, 0.06, 0.6)
    ledge(k, m["ochre"], G, MID - NW - 0.1, MID + NW + 0.1, EAVE - 0.5, 0.5, 0, 0.4)
    k.poly(m["mosg"], G(MID - NW - 0.2, EAVE, 0.05), G(MID + NW + 0.2, EAVE, 0.05), G(MID, APEX, 0.05))
    k.poly(m["cw"], *[G(MID + math.cos(t) * 5.6, EAVE + 0.25 + math.sin(t) * 2.3 * (1 if abs(math.cos(t)) < 0.6 else 0.62), 0.08) for t in (math.pi * j / 16 for j in range(17))])
    k.poly(m["mosg"], *disc(G, 1.55, 0.1, MID, EAVE + 1.8, 18))
    k.poly(m["mosb"], G(MID - 0.95, EAVE + 0.6, 0.12), G(MID + 0.95, EAVE + 0.6, 0.12), G(MID + 0.62, EAVE + 2.1, 0.12), G(MID - 0.62, EAVE + 2.1, 0.12))
    k.poly(m["mosr"], G(MID - 0.3, EAVE + 0.6, 0.13), G(MID + 0.42, EAVE + 0.6, 0.13), G(MID + 0.2, EAVE + 1.9, 0.13), G(MID - 0.24, EAVE + 1.9, 0.13))
    k.poly(m["rose"], *disc(G, 0.34, 0.14, MID, EAVE + 2.45, 10))
    r = random.Random(7)
    for i in range(16):                                                              # the crowd either side in pale robes, leaning in
        x = (i - 7.5) * 0.68
        if abs(x) > 1.7:
            q = 1 if x < 0 else -1
            h = min(1.5, 2.3 - abs(x) * 0.3)
            k.poly(m[("rose", "cw", "mosb", "rose", "grey")[i % 5]], G(MID + x - 0.36, EAVE + 0.3, 0.1), G(MID + x + 0.36, EAVE + 0.3, 0.1), G(MID + x + 0.2 + q * 0.3, EAVE + 0.3 + h * r.uniform(0.75, 1), 0.1), G(MID + x - 0.12 + q * 0.3, EAVE + 0.3 + h, 0.1))
    for e in (-1, 1):
        k.pipe(m["ochre"], [G(MID + e * (NW + 0.6), EAVE - 0.1, 0.35), G(MID, APEX + 0.35, 0.35)], 0.3, 4)
        for i in range(11):
            t = (i + 0.5) / 11
            k.box(m["plas"], (0.3, 0.4, 0.5), (MID + e * mix(NW + 0.3, 0.2, t), mix(EAVE, APEX, t) - 0.35, 0.3), G)
        k.grid(m["tile"], [[G(MID + e * (NW + 0.9), EAVE - 0.1, d), G(MID, APEX + 0.7, d)] for d in (0.8, -44)], angle=20)
        wall(k, m["plas"], facing(X - 21, MID + e * NW, 0, e), -21, 21, Y0 + 14, EAVE, 0, 3)
        wall(k, m["plas"], facing(X - 18, MID + e * AW, 0, e), -18, 18, LOW, Y0 + 13.6, 0, 3)
        for i in range(7):
            b.arch("pane", facing(X - 21, MID + e * NW, 0, e), (i - 3) * 5.4, Y0 + 18.2, 0.7, Y0 + 20.2, 0.05, 8)
            b.arch("pane", facing(X - 18, MID + e * AW, 0, e), (i - 3) * 4.8, Y0 + 6.0, 0.8, Y0 + 8.4, 0.05, 8)
    k.box(m["plas"], (0.7, 1.0, 0.7), (X, APEX + 0.4, MID))
    b.cross(m["iron"], X, APEX + 1.3, MID, 2.3)
    # the arms, a low dome behind, the choir
    for e in (-1, 1):
        wall(k, m["plas"], facing(-22.0, MID - 1 + e * 14.4, 0, e), -5, 5, LOW, Y0 + 19, 0, 3)
    for ax in (-1, 1):
        wall(k, m["plas"], facing(-22.0 + ax * 5, MID - 1, ax, 0), -14.4, 14.4, LOW, Y0 + 19, 0, 3)
    b.tent(m["tile"], -27.0, -17.0, MID - 15.4, MID + 13.4, Y0 + 19, Y0 + 22.4, "z", 0.5)
    k.turned(m["plas"], [(5.2, Y0 + 18), (5.2, Y0 + 25.5), (5.6, Y0 + 25.8)], 8, (-22, 0, MID), turn=TAU / 16, angle=20)
    k.turned(m["tile"], [(5.8, Y0 + 25.8), (4.4, Y0 + 27.6), (2.2, Y0 + 28.8), (0.2, Y0 + 29.3)], 8, (-22, 0, MID), turn=TAU / 16, angle=20)
    k.turned(m["plas"], [(6.0, LOW), (6.0, Y0 + 14)], 12, (-28, 0, MID - 2), angle=40)
    k.turned(m["tile"], [(6.4, Y0 + 14), (0.2, Y0 + 17.5)], 12, (-28, 0, MID - 2), angle=40)
    # ---- the older church to its left, behind the porch
    C = facing(23.0, 21.0, 1, 0)
    k.poly(m["rose"], C(-5.6, LOW, 0), C(5.6, LOW, 0), C(5.6, Y0 + 12.6, 0), C(0, Y0 + 16.0, 0), C(-5.6, Y0 + 12.6, 0))
    k.poly(m["pane"], *disc(C, 0.65, 0.04, 0, Y0 + 14.0, 14))
    k.grid(m["plas"], [disc(C, r, d, 0, Y0 + 14.0, 14) for r, d in ((0.62, 0.0), (0.65, 0.12), (0.9, 0.12), (0.95, 0.0))], True, 30)
    for i in range(6):
        b.arch("pane", C, (i - 2.5) * 1.6, Y0 + 11.0, 0.36, Y0 + 12.1, 0.04, 8)
        b.ring("plas", C, (i - 2.5) * 1.6, 0.36, Y0 + 12.1, 0.14, 0.0, 0.1, 8, Y0 + 11.0)
    for e in (-1, 1):
        wall(k, m["rose"], facing(8.0, 21.0 + e * 5.6, 0, e), -15, 15, LOW, Y0 + 12.6, 0, 3)
    wall(k, m["rose"], facing(-7.0, 21.0, -1, 0), -5.6, 5.6, LOW, Y0 + 12.6, 0, 3)
    b.tent(m["tile"], -7.4, 23.4, 15.4, 26.6, Y0 + 12.6, Y0 + 16.1, "x", 0.5)
    # ---- the cloister: a ring of low white rooms with a garden in the middle
    out = [(33.0, 37.0), (10.6, 51.7), (3.7, 51.0), (0.3, 27.0), (26.0, 27.0)]
    cx, cz = 14.0, 38.0
    inn = [(mix(cx, x, 0.5), mix(cz, z, 0.5)) for x, z in out]
    CT = Y0 + 5.6
    b.solid(m["white"], [(x, CT, z) for x, z in out], [(x, LOW, z) for x, z in out], m["white"])
    k.grid(m["tile"], [[(mix(cx, x, 1.02), CT + 0.1, mix(cz, z, 1.02)) for x, z in out], [(mix(cx, x, 0.76), CT + 1.7, mix(cz, z, 0.76)) for x, z in out], [(x, CT + 0.1, z) for x, z in inn]], True, 20)
    k.poly(mat("am_garden", 0x5F7A44, 1.0), *[(x, CT + 0.12, z) for x, z in inn])
    # ---- the bell tower, turned a little from the front: brown stone and stucco, windows in dark surrounds; five drums of yellow and green tiles on top
    TX, TZ, turn, h = 37.5, 29.2, -0.41, 5.3
    S1, S2, S3 = 15.0, 23.4, 32.0
    for q in range(4):
        a = turn + q * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        F = facing(TX + ca * h, TZ + sa * h, ca, sa)
        wall(k, m["grey"], F, -h, h, LOW, S1, 0, 3)
        wall(k, m["camp"], F, -h + 0.15, h - 0.15, S1, S3, -0.1, 3)
        for y in (S1, S2, S3 - 0.4):
            k.box(m["old"], (2 * h + 0.3, 0.6, 0.5), (0, y - 0.2, 0), F)
        b.arch("dark", F, 0, 1.0 if q == 0 else 7.4, 1.4, 5.0 if q == 0 else 10.0, 0.04)
        b.ring("old", F, 0, 1.4, 5.0 if q == 0 else 10.0, 0.45, 0.0, 0.2, 12, 1.0 if q == 0 else 7.4)
        for y0, wide, lights in ((S1 + 1.4, 2.0, 2), (S2 + 1.2, 2.7, 3)):
            sp = y0 + (3.6 if lights == 2 else 4.6)
            b.ring("old", F, 0, wide, sp, 0.55, -0.1, 0.12, 14, y0)
            b.arch("camp", F, 0, y0, wide, sp, -0.05, 14)
            w = wide * 2 / lights
            for i in range(lights):
                s = -wide + w * (i + 0.5)
                b.arch("dark", F, s, y0 + 0.2, w * 0.42, y0 + 2.6 + (0.4 if i == 1 and lights == 3 else 0), -0.02, 8)
                b.ring("old", F, s, w * 0.42, y0 + 2.6 + (0.4 if i == 1 and lights == 3 else 0), 0.16, -0.04, 0.05, 8)
            for i in range(1, lights):
                k.pipe(L, [F(-wide + w * i, y0 + 0.2, 0.05), F(-wide + w * i, y0 + 2.6, 0.05)], 0.13, 6, caps=False)
            if lights == 3:
                k.poly(m["white"], *disc(F, 0.95, 0.06, 0, sp + 0.9, 20))
                k.grid(m["old"], [disc(F, r, 0.1, 0, sp + 0.9, 20) for r in (0.92, 1.1)], True, 20)
                for g, l in ((0.5, 0.7), (3.6, 0.5)):
                    k.pipe(m["mosb"], [F(0, sp + 0.9, 0.1), F(math.sin(g) * l, sp + 0.9 + math.cos(g) * l, 0.1)], 0.07, 4)
    k.poly(m["tile"], *[(TX + math.cos(turn + math.pi / 4 + i * math.pi / 2) * h * 1.42, S3 + 0.2, TZ + math.sin(turn + math.pi / 4 + i * math.pi / 2) * h * 1.42) for i in range(4)])
    J = m["maj"]

    def drum(x, z, r, y0, y1, n, dome, bays):
        """A round of plaster laced over with arches of yellow and green tiles, a tiled cap."""
        k.turned(m["plas"], [(r, y0), (r, y1)], n * 2, (x, 0, z), angle=40)
        tall = y1 - y0
        for i in range(bays):
            a = turn + TAU * i / bays + math.pi / 4
            c, s = math.cos(a), math.sin(a)
            wide = TAU * r / bays
            bend = lambda u, y, d, a=a: (x + math.cos(a + u / r) * (r + d), y, z + math.sin(a + u / r) * (r + d))  # noqa: E731
            b.arch_on(bend, wide * 0.2, y0 + tall * 0.08, y0 + tall * 0.34)
            for q, (o, g) in enumerate(((0.26, 0.0), (0.56, 0.12))):
                R, sp = wide * o, y0 + tall * (0.34 + g)
                cells = 9 if q == 0 else 15
                for j in range(cells):
                    t0, t1 = math.pi * j / cells, math.pi * (j + 1) / cells
                    k.poly(J[(0, 1)[j % 2]], *[bend(math.cos(t) * e, sp + math.sin(t) * e, 0.05 + q * 0.02) for e, t in ((R, t0), (R + wide * 0.1, t0), (R + wide * 0.1, t1), (R, t1))])
                for e in (-1, 1):
                    for j in range(4):
                        ya, yb = mix(y0, sp, j / 4), mix(y0, sp, (j + 1) / 4)
                        k.poly(J[(1, 0)[j % 2]], *[bend(e * u, y, 0.05 + q * 0.02) for u, y in ((R, ya), (R + wide * 0.1, ya), (R + wide * 0.1, yb), (R, yb))])
            if bays > 5:
                k.poly(m["old"], *[bend(wide / 2 + math.cos(TAU * j / 10) * 0.42, y0 + tall * 0.72 + math.sin(TAU * j / 10) * 0.42, 0.06) for j in range(10)])
                k.grid(J[3], [[bend(wide / 2 + math.cos(TAU * j / 10) * e, y0 + tall * 0.72 + math.sin(TAU * j / 10) * e, 0.08) for j in range(10)] for e in (0.4, 0.62)], True, 20)
        cells = n * 4
        for row in range(3):
            for i in range(cells):
                a0, a1 = TAU * i / cells, TAU * (i + 1) / cells
                y = y0 + tall * (0.86 + row * 0.045)
                k.poly(J[(0, 1, 3)[(i + row) % 3]], *[(x + math.cos(t) * (r + 0.09), v, z + math.sin(t) * (r + 0.09)) for t, v in ((a0, y), (a1, y), (a1, y + tall * 0.045), (a0, y + tall * 0.045))])
        k.turned(m["old"], [(r + 0.05, y1 - 0.05), (r + 0.4, y1 + 0.15), (r + 0.4, y1 + 0.35)], n * 2, (x, 0, z), angle=30)
        b.tiled(x, z, y1 + 0.3, r + 0.35, dome, n * 2, 6, lambda i, j: 1 if j % 3 else 0, 0.0, 0.94)
    top = S3 + 0.2
    drum(TX, TZ, 3.75, top, top + 8.4, 14, 2.1, 8)
    for i in range(4):
        a = turn + math.pi / 4 + i * math.pi / 2
        x, z = TX + math.cos(a) * 5.55, TZ + math.sin(a) * 5.55
        drum(x, z, 1.55, top, top + 5.2, 8, 1.2, 4)
        k.turned(m["old"], [(0.35, top + 6.6), (0.35, top + 7.2), (0.5, top + 7.3), (0.05, top + 7.8)], 6, (x, 0, z), angle=40)
    k.turned(J[0], [(0.75, top + 10.6), (0.7, top + 11.8), (0.95, top + 11.9), (0.6, top + 12.5), (0.05, top + 12.9)], 10, (TX, 0, TZ), angle=40)
    k.pipe(m["iron"], [(TX, top + 12.8, TZ), (TX, top + 14.6, TZ)], 0.05, 4)
    return b.node("amalfi-cathedral", 12.0)


def arch_on(self, bend, half, y0, spring, n=8):
    self.k.poly(self.m["dark"], bend(-half, y0, 0.03), bend(half, y0, 0.03), *[bend(half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n), 0.03) for i in range(n + 1)])


Coast.arch_on = arch_on
BUILD = {"positano-church": assunta, "positano-chiesa-nuova": nuova, "torre-trasita": tower, "amalfi-cathedral": amalfi}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

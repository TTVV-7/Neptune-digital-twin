"""City Drive's Marseille: the basilica over the port with the gilded Virgin, the striped cathedral by the docks, the fort at the harbour's mouth.

A model's x runs along its `heading`, z to the right of that, y up, metres ( icon-places.js ).
  python europe_marseille.py OUT id...
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import water  # noqa: E402
from europe_flanders import wall  # noqa: E402
from europe_lyon import Lyon  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402
from sculpt import steed  # noqa: E402


def stones():
    return {
        "pale": mat("ms_stone", 0xE4D3B1, 0.92), "band": mat("ms_base", 0x74766A, 0.92), "trim": mat("ms_pale", 0xEBDDBF, 0.9), "fort": mat("ms_old", 0xCDB68F, 0.95), "fortt": mat("ms_quoin", 0xD8C5A2, 0.94),
        "rock": mat("ms_rubble", 0xB9A17C, 0.97), "dome": mat("ms_lead", 0x8B8578, 0.75, 0.1), "rib": mat("ms_lead_pale", 0xA8A08F, 0.75, 0.1), "scale": mat("ms_front", 0xD9CDB2, 0.9), "roof": mat("ms_roof", 0x6B6862, 0.85),
        "slate": mat("ms_slate", 0x4E545C, 0.8), "gilt": mat("ms_gilt", 0xE0B040, 0.3, 0.85), "dark": mat("ms_dark", 0x1C1B1A, 0.95), "pane": mat("ms_pane", 0x2A3037, 0.32, 0.25), "iron": mat("ms_iron", 0x44413C, 0.6, 0.4),
        "red": mat("ms_door", 0x8E3A30, 0.8), "rose": mat("ms_wall", 0xC79F88, 0.92), "tile": mat("ms_tile", 0xB9774F, 0.9), "pave": mat("ms_inner", 0xCFC3A9, 0.95), "wood": mat("ms_wood", 0x5C4433, 0.85), "grass": mat("ms_grass", 0x7F8A4F, 1.0), "gravel": mat("ms_gravel", 0xBFAE8E, 1.0),
    }


class Marseille(Lyon):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def bands(self, F, s0, s1, y0, y1, holes=(), d=0.0, pitch=1.1, share=0.42, pale=None, dark=None):
        """A wall of pale courses and dark ones by turns; holes left in it: [ s0, s1, y0, y1 ] each."""
        k, m = self.k, self.m
        mats = (pale or m["pale"], dark or m["band"])
        y, i = y0, 0
        while y < y1 - 1e-6:
            e = min(y1, 0.1 if i == 0 and y < -1 else y + pitch * (share if i % 2 else 1 - share))
            cuts = sorted({y, e, *(v for q in holes for v in q[2:4] if y < v < e)})
            for a, b in zip(cuts, cuts[1:]):
                free = [(s0, s1)]
                for q in holes:
                    if q[2] < (a + b) / 2 < q[3]:
                        free = [p for u, v in free for p in ((u, min(v, q[0])), (max(u, q[1]), v)) if p[1] - p[0] > 1e-3]
                for u, v in free:
                    k.poly(mats[i % 2], F(u, a, d), F(v, a, d), F(v, b, d), F(u, b, d))
            y, i = e, i + 1

    def pier(self, F, s0, s1, y0, y1, d, base=0.0, pitch=1.1, share=0.42, sides=True, holes=()):
        """A striped pier standing out of a wall."""
        self.bands(F, s0, s1, y0, y1, holes, d, pitch, share)
        if sides:
            for s in (s0, s1):
                self.bands(lambda a, y, _, s=s: F(s, y, a), base, d, y0, y1, (), 0, pitch, share)

    def round(self, F, s, y0, half, spring, d=0.0, deep=0.5, back="pane", ring=0.4, proud=0.1, n=8, stones=None, fill=True, inside=None, bars=0, sill=False):
        """A round-headed opening for a hole [ s - half, s + half, y0, spring + half ], its head of pale and dark stones by turns; gives the hole."""
        k, m = self.k, self.m
        top = spring + half
        arc = [(s - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]
        if fill:
            k.grid(m["pale"] if fill is True else m[fill], [[F(a, b, d) for a, b in arc], [F(a, top, d) for a, b in arc]])
        edge = [(s - half, y0), *arc, (s + half, y0)]
        k.grid(m[inside or "pale"], [[F(a, b, d + (proud if ring and b >= spring else 0)) for a, b in edge], [F(a, b, d - deep) for a, b in edge]], angle=40)
        if back:
            k.poly(m[back], *[F(a, b, d - deep) for a, b in edge])
        for i in range(1, bars + 1):
            q = -half + 2 * half * i / (bars + 1)
            k.box(m["iron"], (0.09, spring + math.sqrt(max(0, half * half - q * q)) - y0, 0.08), (s + q, y0, d - deep + 0.06), F)
        if ring:
            c = stones or max(7, 2 * round(math.pi * (half + ring / 2) / 0.85 / 2) + 1)
            at = lambda r, t, e: F(s - r * math.cos(math.pi * t), spring + r * math.sin(math.pi * t), d + e)  # noqa: E731
            for i in range(c):
                k.poly(m["band" if i % 2 else "pale"], at(half, i / c, proud), at(half, (i + 1) / c, proud), at(half + ring, (i + 1) / c, proud), at(half + ring, i / c, proud))
            k.grid(m["trim"], [[at(half + ring, i / c, e) for i in range(c + 1)] for e in (0, proud)], angle=40)
        if sill:
            k.box(m["trim"], (2 * half + 0.5, 0.22, 0.3), (s, y0 - 0.22, d + 0.1), F)
        return [s - half, s + half, y0, top]

    def eye(self, F, s, y, r, d=0.05, back="pane", petals=8, ring=0.3):
        """A round window with a ring of small rounds about it."""
        k, m = self.k, self.m
        k.poly(m[back], *disc(F, r, d, s, y, 16))
        k.grid(m["trim"], [disc(F, q, e, s, y, 16) for q, e in ((r, d), (r, d + 0.16), (r + ring, d + 0.16), (r + ring, d - 0.05))], True, 30)
        for i in range(petals):
            a = math.pi * i / petals * 2
            k.pipe(m["trim"], [F(s + math.cos(a) * r * 0.25, y + math.sin(a) * r * 0.25, d + 0.08), F(s + math.cos(a) * r, y + math.sin(a) * r, d + 0.08)], r * 0.06, 4)

    def cross(self, m, x, y, z, tall, along="z"):
        k, w = self.k, tall * 0.055
        k.box(m, (w, tall, w), (x, y, z))
        k.box(m, (tall * 0.5 if along == "x" else w, w, w if along == "x" else tall * 0.5), (x, y + tall * 0.62, z))

    def melon(self, x, z, y, R, tall, ribs, m="dome", dip=0.93, turn=0.0, point=0.0):
        """A dome with swelling ribs."""
        n, rows = ribs * 2, []
        for j in range(8):
            t = j / 7 * 0.97
            r, h = R * math.cos(t * math.pi / 2) ** (1 - point * 0.3), tall * math.sin(t * math.pi / 2)
            rows.append([(x + math.cos(turn + TAU * i / n) * r * (dip if i % 2 else 1.0), y + h, z + math.sin(turn + TAU * i / n) * r * (dip if i % 2 else 1.0)) for i in range(n)])
        self.k.grid(self.m[m], rows, True, 50, True)

    def solid(self, m, top, foot, lid=None):
        """A block between two outlines [ ( x, y, z ) ], one over the other."""
        self.k.grid(m, [foot, top], True, 20)
        self.k.poly(lid or m, *top)

    def tent(self, m, x0, x1, z0, z1, y0, y1, along="x", over=0.4):
        """Two slopes of a roof."""
        k = self.k
        if along == "x":
            c = (z0 + z1) / 2
            for z in (z0 - over, z1 + over):
                k.grid(m, [[(mix(x0, x1, i / 6), y0, z) for i in range(7)], [(mix(x0, x1, i / 6), y1, c) for i in range(7)]], angle=20)
        else:
            c = (x0 + x1) / 2
            for x in (x0 - over, x1 + over):
                k.grid(m, [[(x, y0, mix(z0, z1, i / 4)) for i in range(5)], [(c, y1, mix(z0, z1, i / 4)) for i in range(5)]], angle=20)

    def flight(self, m, a, b, wide, n, foot, rail=None):
        """A straight flight of steps from a to b [ ( x, y, z ) ], its sides down to `foot`, a parapet along the side it is told."""
        k = self.k
        dx, dz = b[0] - a[0], b[2] - a[2]
        l = math.hypot(dx, dz)
        ux, uz = dx / l, dz / l
        P = lambda t, y, o: (a[0] + dx * t - uz * o, y, a[2] + dz * t + ux * o)  # noqa: E731
        rows = []
        for i in range(n):
            y = mix(a[1], b[1], (i + 1) / n)
            for t in (i / n, (i + 1) / n):
                rows.append([P(t, y, o) for o in (-wide / 2, wide / 2)])
        k.grid(m, rows, angle=10)
        for o in (-wide / 2, wide / 2):
            k.poly(m, P(0, foot, o), P(1, foot, o), P(1, b[1], o), P(0, a[1], o))
        for o in rail or ():
            G = lambda t, y, e, o=o: P(t, y, o + e)  # noqa: E731
            k.grid(self.m["trim"], [[G(t, mix(a[1], b[1], t) + h, e) for h, e in ((-0.2, -0.16), (1.15, -0.16), (1.15, 0.16), (-0.2, 0.16))] for t in (0, 1)], True, 20)


# ------------------------------------------------------------------------ Notre-Dame de la Garde
def garde():
    # heading 313.5: x to the port ( the tower ), z to the north-east. y = 0: the church's floor, on its fort.
    b = Marseille()
    k, m = b.k, b.m
    P, D, T = m["pale"], m["band"], m["trim"]
    C = -2.75
    # ---- the tower
    X, t = 21.6, 4.1
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + nx * t, C + nz * t, nx, nz)
        front = nx == 1
        for e in (-1, 1):
            b.bands(F, *sorted((e * t, e * 2.25)), -0.5, 35.2, (), 0, 1.02, 0.46)
            k.grid(P, [[F(e * 2.25, y, d) for y in (-0.5, 35.2)] for d in (0, -0.3)])
        holes = [b.round(F, 0, -0.5, 1.6, 3.2, -0.3, 0.9, "dark" if front else "band", 0.6, 0.3)]
        for y0, spring in ((8.3, 11.8), (18.0, 21.4)):
            for s in (-1.45, 0, 1.45):
                holes.append(b.round(F, s, y0, 0.44, spring, -0.3, 0.35, "pane" if s == 0 else "trim", 0.2, 0.08, 6, 5))
                for q in (-0.72, 0.72):
                    k.pipe(T, [F(s + q, y0, -0.2), F(s + q, spring, -0.2)], 0.09, 5)
        for s in (-1.5, 0, 1.5):
            holes.append(b.round(F, s, 27.3, 0.62, 33.2, -0.3, 0.7, "dark", 0.16, 0.1, 6, 5))
            for j in range(6):
                k.box(m["iron"], (1.2, 0.12, 0.2), (s, 28.0 + j * 0.9, -0.8), F)
        for s in (-2.2, -0.75, 0.75, 2.2):
            k.pipe(T, [F(s, 27.4, -0.12), F(s, 33.2, -0.12)], 0.14, 6)
            k.box(T, (0.42, 0.35, 0.42), (s, 33.1, -0.12), F)
        b.bands(F, -2.25, 2.25, -0.5, 27.0, holes, -0.3, 3.4, 0.09)
        b.bands(F, -2.25, 2.25, 27.0, 35.2, holes, -0.3, 1.02, 0.46)
        for y in (13.7, 24.3):
            for s in (-1.5, 0, 1.5):
                k.poly(D, F(s, y + 0.4, -0.24), F(s + 0.4, y, -0.24), F(s, y - 0.4, -0.24), F(s - 0.4, y, -0.24))
        for y, h, out in ((6.4, 0.4, 0.3), (14.6, 0.35, 0.22), (16.7, 0.35, 0.22), (23.2, 0.35, 0.22), (25.8, 0.5, 0.35)):
            ledge(k, T, F, -t - out * 0.6, t + out * 0.6, y, h, -0.3, out)
        k.box(D, (2 * t + 0.1, 0.5, 0.2), (0, 34.9, 0.05), F)
        b.corbels(T, F, -t - 0.3, t + 0.3, 35.3, 0.9, 0.5, 0.62)
        G = facing(X + nx * (t + 0.6), C + nz * (t + 0.6), nx, nz)
        q = t + 0.6
        wall(k, P, G, -q, q, 36.4, 38.4, 0, 4)
        k.box(T, (2 * q + 0.2, 0.28, 0.5), (0, 37.0, 0), G)
        for s in (-2.4, -0.8, 0.8, 2.4):                                              # the parapet's teeth
            k.box(P, (1.0, 1.0, 0.6), (s, 38.4, -0.3), G)
            k.box(m["dark"], (0.34, 0.9, 0.05), (s, 37.4, 0.03), G)
    k.poly(P, *[(X + a * 4.6, 36.6, C + c * 4.6) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a in (-1, 1):
        for c in (-1, 1):
            x, z = X + a * 4.35, C + c * 4.35
            k.box(P, (1.7, 3.0, 1.7), (x, 36.6, z))
            k.box(T, (2.0, 0.35, 2.0), (x, 39.5, z))
            g = math.atan2(c, a)
            statue(k, P, (x, 39.8, z), 3.6, g, wings=True, triangles=420)
            k.pipe(m["gilt"], [(x + math.cos(g) * 0.3, 42.7, z + math.sin(g) * 0.3), (x + math.cos(g) * 1.7, 43.1, z + math.sin(g) * 1.7)], [0.05, 0.16], 5)   # their trumpets
    k.turned(P, [(3.0, 36.6), (3.0, 40.2), (2.75, 40.5), (2.75, 43.0), (3.05, 43.2), (3.05, 43.7), (1.95, 43.8), (1.95, 48.5)], 20, (X, 0, C), angle=30)
    for i in range(12):
        a = TAU * i / 12
        x, z = X + math.cos(a) * 2.45, C + math.sin(a) * 2.45
        k.pipe(T, [(x, 43.7, z), (x, 48.0, z)], 0.2, 6)
        F = facing(X + math.cos(a + TAU / 24) * 2.0, C + math.sin(a + TAU / 24) * 2.0, math.cos(a + TAU / 24), math.sin(a + TAU / 24))
        k.box(m["dark"], (0.62, 3.2, 0.06), (0, 44.4, 0), F)
    k.turned(T, [(1.9, 47.9), (2.75, 48.0), (2.95, 48.4), (2.95, 49.0), (2.5, 49.3), (2.1, 50.2), (1.7, 51.0), (1.65, 51.5), (1.95, 51.7), (1.95, 52.1), (0.1, 52.1)], 20, (X, 0, C), angle=30)
    statue(k, m["gilt"], (X, 52.1, C), 10.6, 0.0, pose="veil", triangles=1700)       # the Good Mother, and the child on her arm
    statue(k, m["gilt"], (X + 1.35, 57.9, C - 1.35), 4.2, 0.0, pose="bless", triangles=520)
    k.turned(m["gilt"], [(0.46, 62.1), (0.52, 62.4), (0.62, 62.95), (0.42, 62.6)], 9, (X + 0.15, 0, C), angle=20)
    # ---- the nave: three striped arches a side
    H = 8.5
    for e in (-1, 1):
        F = facing(0, C + e * H, 0, e)
        S = lambda x, e=e: -e * x  # noqa: E731
        holes = []
        for x in (-6.8, 1.6, 10.0):
            holes.append(b.round(F, S(x), 1.2, 2.75, 8.6, 0, 0.45, None, 1.15, 0.12, 12, 17))
            G = facing(x, C + e * (H - 0.45), 0, e)
            w = b.round(G, 0, 5.4, 0.85, 8.6, 0, 0.35, "pane", 0.5, 0.1, 8, 9, bars=1, sill=True)
            b.bands(G, -2.76, 2.76, 1.2, 11.4, [w], 0, 2.2, 0.12)
            for q in range(5):                                                        # the shell over each bay
                a = math.pi * (q + 0.5) / 5
                k.poly(T, F(S(x), 14.6, 0.0), *[F(S(x) + 1.5 * math.cos(a + v), 14.6 + 1.5 * math.sin(a + v), 0.16) for v in (-0.24, 0, 0.24)])
            k.poly(D, *disc(F, 0.34, 0.2, S(x), 14.7, 10))
        s0, s1 = sorted((S(-11.3), S(17.5)))
        b.bands(F, s0, s1, -0.5, 13.0, holes, 0, 1.02, 0.4)
        ledge(k, T, F, s0, s1, 13.0, 0.4, 0, 0.35)
        wall(k, P, F, s0, s1, 13.0, 16.6, 0, 4)
        b.corbels(T, F, s0, s1, 16.0, 0.6, 0.35, 0.7)
        for x in (14.6, 17.1):
            b.pier(F, S(x) - 0.75, S(x) + 0.75, -0.5, 16.0, 0.35, 0, 1.02, 0.46)
        for i in range(24):                                                           # the roof's pale ribs
            x = mix(-10.8, 17.2, i / 23)
            k.pipe(m["rib"], [(x, 16.95, C + e * (H + 0.35)), (x, 20.95, C)], 0.13, 4)
    b.tent(m["roof"], -11.3, 17.5, C - H, C + H, 16.8, 20.9)
    k.poly(P, (17.5, 16.8, C - H), (17.5, 20.8, C), (17.5, 16.8, C + H))
    b.bands(facing(17.5, C, 1, 0), -H, H, -0.5, 16.8, (), 0, 1.02, 0.4)
    # ---- the transept with its great arch either side, and the end wall
    X0, X1, Q = -25.6, -11.3, 9.25
    M, h = (X0 + X1) / 2, (X1 - X0) / 2
    for nx, nz, w, D_ in ((0, 1, h, Q), (0, -1, h, Q), (-1, 0, Q, h)):
        F = facing(M + nx * D_, C + nz * D_, nx, nz)
        big = b.round(F, 0, 0.8, 4.2, 12.2, 0, 0.4, None, 1.5, 0.14, 14, 23)
        G = facing(M + nx * (D_ - 0.4), C + nz * (D_ - 0.4), nx, nz)
        wins = [b.round(G, s, 7.2, 0.78, 11.4, 0, 0.35, "pane", 0.3, 0.08, 8, 9, bars=1) for s in (-1.15, 1.15)]
        b.eye(G, 0, 14.6, 0.95)
        for i in range(10):
            a = TAU * i / 10
            k.poly(D, *disc(G, 0.2, 0.06, 1.55 * math.cos(a), 14.6 + 1.55 * math.sin(a), 8))
        b.bands(G, -4.22, 4.22, 0.8, 16.45, wins, 0, 2.2, 0.12)
        b.bands(F, -w, w, -0.5, 16.6, [big], 0, 1.02, 0.44)
        for e in (-1, 1):
            b.pier(F, e * (w - 1.0) - 1.0, e * (w - 1.0) + 1.0, -0.5, 16.2, 0.3, 0, 1.02, 0.46)
        k.poly(P, F(-w, 16.6, 0), F(w, 16.6, 0), F(0, 20.7, 0))
        for e in (-1, 1):                                                             # the gable's edge
            k.grid(T, [[F(e * (w + 0.4), 16.3, d) for d in (-0.3, 0.55)], [F(e * (w + 0.4), 16.9, d) for d in (-0.3, 0.55)], [F(0, 21.2, d) for d in (-0.3, 0.55)], [F(0, 20.6, d) for d in (-0.3, 0.55)]], True, 20)
    b.bands(facing(X1, C, 1, 0), -Q, Q, -0.5, 16.6, (), 0, 1.02, 0.44)
    b.tent(m["roof"], X0, X1, C - Q, C + Q, 16.7, 20.8, "z")
    k.grid(m["roof"], [[(X0, 16.7, C - Q), (X0, 20.8, C), (X0, 16.7, C + Q)], [(M, 20.8, C - Q), (M, 20.8, C), (M, 20.8, C + Q)]], angle=20)
    # ---- the drum and its ribbed dome
    for i, (F, w, a) in enumerate(b.prism(P, M, C, 7.0, 8, 17.0, 28.4, math.pi / 8 * 0)):
        lit = b.round(F, 0, 21.4, 1.0, 26.0, 0.12, 0.1, "pane", 0.6, 0.16, 8, 11, fill=False, bars=1, sill=True)
        b.bands(F, -w, w, 19.6, 21.2, (), 0.06, 0.8, 0.45)
        k.poly(P, F(-w, 28.3, 0.35), F(w, 28.3, 0.35), F(0, 30.4, 0.35))
        for e in (-1, 1):
            k.grid(T, [[F(e * (w + 0.2), y, d) for y, d in ((28.0, -0.6), (28.0, 0.6), (28.5, 0.6), (28.5, -0.6))], [F(0, y, d) for y, d in ((30.3, -0.6), (30.3, 0.6), (30.8, 0.6), (30.8, -0.6))]], True, 20)
        c = a + math.pi / 8
        x, z = M + math.cos(c) * 7.0, C + math.sin(c) * 7.0
        k.turned(P, [(0.75, 18.5), (0.75, 27.6), (0.95, 27.8), (0.95, 28.3), (0.6, 28.5), (0.1, 30.2)], 8, (x, 0, z), angle=30)
        for y in range(9):
            k.turned(D, [(0.77, 19.0 + y), (0.77, 19.42 + y)], 8, (x, 0, z), angle=30)
    b.melon(M, C, 28.6, 6.3, 8.0, 20, point=0.35)
    k.turned(T, [(6.5, 28.2), (6.5, 28.9), (6.1, 29.0)], 24, (M, 0, C), angle=30)
    k.turned(m["rib"], [(0.9, 36.2), (0.7, 36.7), (0.5, 37.4), (0.1, 38.2)], 8, (M, 0, C), angle=30)
    b.cross(m["gilt"], M, 38.0, C, 3.0)
    # ---- the fort it stands on: walls of old warm stone, down to the hill
    O, OT = m["fort"], m["fortt"]
    low = -24.0

    def block(x0, x1, z0, z1, top, batter=0.0, foot=low, lid=None, rail=True):
        bt = batter
        up = [(x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1)]
        b.solid(O, up, [(x0 - bt, foot, z0 - bt), (x1 + bt, foot, z0 - bt), (x1 + bt, foot, z1 + bt), (x0 - bt, foot, z1 + bt)], lid or m["pave"])
        if rail:
            for nx, nz, w, x, z in ((1, 0, (z1 - z0) / 2, x1, (z0 + z1) / 2), (-1, 0, (z1 - z0) / 2, x0, (z0 + z1) / 2), (0, 1, (x1 - x0) / 2, (x0 + x1) / 2, z1), (0, -1, (x1 - x0) / 2, (x0 + x1) / 2, z0)):
                k.box(OT, (2 * w + 0.3, 1.0, 0.45), (0, top - 0.1, -0.1), facing(x, z, nx, nz))

    block(-30, 27.5, -24.0, 14.0, -0.5)                                               # the terrace
    block(-29, 16.5, 13.0, 29.5, -4.5)                                                # the long wing to the town
    block(-26, 13.0, 12.0, 24.5, -1.2, foot=-6)
    block(16, 32.0, 12.0, 31.5, 0.3, 0.5)                                             # the gate's block
    block(17.2, 30.5, 13.0, 27.5, 4.4, foot=-1)
    block(-44, 11.0, -36.0, -23.5, -2.0)                                              # the wing at the back
    block(-46, -29.0, -25.0, 0.5, 3.6)
    block(-44, -31, -20.0, -4.0, 6.0, foot=0)
    F = facing(0, 29.5, 0, 1)
    for i in range(7):
        x = -23.5 + i * 6.0
        for q in (-0.85, 0, 0.85):
            k.box(m["pane"], (0.5, 1.6, 0.1), (-x + q, -9.6, 0.02), F)
        k.box(OT, (3.0, 0.3, 0.3), (-x, -10.0, 0.05), F)
        k.box(OT, (3.0, 0.3, 0.3), (-x, -7.9, 0.05), F)
    ledge(k, OT, F, -16.5, 29.0, -5.9, 0.5, 0, 0.5)
    ledge(k, OT, F, -16.5, 29.0, -11.6, 0.3, 0, 0.2)
    for x, r in ((-16.0, 2.3), (7.5, 2.3)):
        b.round(F, -x, low, r, -14.0, 0.12, 0.1, "band", 0.7, 0.2, 10, 1, fill=False)
    for x in (-21.5, 1.2):
        k.poly(m["pane"], *disc(F, 0.5, 0.05, -x, -13.2, 12))
    F = facing(0, 24.5, 0, 1)
    for i in range(30):
        k.box(m["band"], (0.5, 0.5, 0.06), (24.5 - i * 1.25, -2.6, 0.02), F)
    G = facing(24.0, 31.5, 0, 1)
    b.round(G, 0, low, 3.0, -11.6, 0.55, 0.1, "rock", 1.1, 0.35, 12, 1, fill=False)
    b.round(G, 0, low, 1.6, -13.2, 0.75, 0.1, "dark", 0.35, 0.2, 8, 1, fill=False)
    for e in (-1, 1):
        k.box(O, (4.0, 20.6, 1.0), (e * 6.0, low, 0.6), G)
        for y in range(9):
            k.box(OT, (4.1, 0.1, 1.1), (e * 6.0, -15.6 + y * 1.35, 0.62), G)
        k.box(m["dark"], (0.25, 1.6, 0.06), (e * 3.2, -6.8, 0.3), G)
    k.box(m["dark"], (0.25, 2.2, 0.06), (0, -5.6, 0.3), G)
    ledge(k, OT, G, -8.3, 8.3, -3.4, 0.6, 0, 1.3)
    for s in (-4.5, -1.2, 0, 1.2, 4.5):
        k.box(m["dark"], (0.4, 0.8, 0.06), (s, -1.9, 0.15), G)
    for nx, nz, x, z, w in ((0, 1, 23.85, 27.5, 6.65), (1, 0, 30.5, 20.25, 7.25)):
        G = facing(x, z, nx, nz)
        for i in range(6):
            s = mix(-w + 0.5, w - 0.5, i / 5)
            k.box(OT, (0.6, 3.6, 0.25), (s, 0.4, 0.1), G)
            if i < 5:
                k.box(m["dark"], (0.3, 1.5, 0.06), (s + (2 * w - 1) / 10, 1.4, 0.02), G)
        ledge(k, OT, G, -w, w, 3.9, 0.5, 0, 0.4)
    # the old bulwark like a ship's bow
    top = [(9.0, -0.6, -20.0), (14.0, -0.6, -27.0), (24.0, 1.0, -30.0), (31.0, 2.6, -31.0), (34.5, 3.0, -29.0), (35.0, 2.6, -24.0), (33.0, 1.4, -18.0), (27.0, -0.4, -13.0)]
    foot = [(9.0, low, -20.0), (13.0, low, -29.5), (24.0, low, -33.5), (33.5, low, -36.0), (39.5, low, -33.0), (40.0, low, -25.0), (36.0, low, -16.0), (28.0, low, -12.0)]
    b.solid(O, top, foot, m["pave"])
    for p, q in zip(top[1:], top[2:]):
        k.grid(OT, [[(x, y + h, z) for x, y, z in (p, q)] for h in (-0.1, 1.0)], angle=20)
    # the two flights up its front
    b.flight(m["trim"], (32.0, -13.5, 11.0), (32.0, -7.0, -11.0), 2.8, 26, low, (-1.5, 1.5))
    b.solid(O, [(28.0, -7.0, -15.0), (33.6, -7.0, -15.0), (33.6, -7.0, -11.0), (28.0, -7.0, -11.0)], [(28.0, low, -15.0), (33.6, low, -15.0), (33.6, low, -11.0), (28.0, low, -11.0)], m["trim"])
    b.flight(m["trim"], (29.0, -7.0, -11.0), (29.0, -0.5, 9.0), 2.8, 26, low, (-1.5,))
    b.solid(O, [(27.4, -0.5, 9.0), (30.5, -0.5, 9.0), (30.5, -0.5, 13.0), (27.4, -0.5, 13.0)], [(27.4, low, 9.0), (30.5, low, 9.0), (30.5, low, 13.0), (27.4, low, 13.0)], m["trim"])
    return b.node("notre-dame-de-la-garde", 14.0)


# ------------------------------------------------------------------------ the cathedral of La Major
def major():
    # heading 192: x to the doors, z to the sea. Its axis runs along z = C.
    b = Marseille()
    k, m = b.k, b.m
    P, D, T = m["pale"], m["band"], m["trim"]
    C, low = 13.4, -5.0
    XF = 59.5
    # ---- the front, with its deep porch and the two towers over it
    F = facing(XF, C, 1, 0)

    def flank(G, s0, s1, rows=True):
        """One tower's part of the front: a door, pairs of blind arches, a row of little ones."""
        c, holes = (s0 + s1) / 2, []
        holes.append(b.round(G, c, low, 1.9, 4.6, 0, 1.6, "dark", 0.9, 0.16, 10, 13))
        for y0, sp in ((8.8, 11.2), (15.0, 17.6)):
            for q in (-1.15, 1.15):
                holes.append(b.round(G, c + q, y0, 0.78, sp, 0, 0.3, "rose", 0.42, 0.12, 6, 7))
            k.pipe(T, [G(c, y0, 0.05), G(c, sp, 0.05)], 0.16, 5, caps=False)
        for i in range(4):
            q = mix(-2.0, 2.0, i / 3)
            holes.append(b.round(G, c + q, 22.6, 0.45, 25.2, 0, 0.35, "band", 0.14, 0.1, 6, 1))
            k.pipe(T, [G(c + q + 0.67, 22.6, 0.08), G(c + q + 0.67, 25.2, 0.08)], 0.1, 5)
        b.bands(G, s0, s1, low, 27.6, holes, 0, 1.36, 0.4)
        for e, s in ((-1, s0), (1, s1)):
            b.pier(G, s - 0.95, s + 0.95, low, 27.6, 0.45, 0, 1.36, 0.46)

    porch = b.round(F, 0, low, 4.4, 14.4, 0, 8.0, None, 1.7, 0.2, 16, 25, inside="trim")
    niches = [b.round(F, mix(-4.5, 4.5, i / 6), 22.6, 0.6, 25.4, 0, 0.7, "band", 0.16, 0.1, 6, 1) for i in range(7)]
    b.bands(F, -5.7, 5.7, low, 27.6, [porch, *niches], 0, 1.36, 0.34)
    for i in range(7):
        statue(k, T, tuple(F(mix(-4.5, 4.5, i / 6), 22.6, -0.25)), 3.0, 0.0, pose="robe" if i % 2 else "cloak", triangles=150)
        k.pipe(T, [F(mix(-5.25, 5.25, i / 6 if i else 0), 22.6, 0.12), F(mix(-5.25, 5.25, i / 6 if i else 0), 25.4, 0.12)], 0.12, 5)
    for e in (-1, 1):
        flank(F, *sorted((e * 7.0, e * 14.7)))
    B = facing(XF - 8.0, C, 1, 0)                                                     # inside the porch
    door = b.round(B, 0, low, 2.3, 4.4, 0, 0.6, "red", 0.7, 0.2, 10, 13)
    b.bands(B, -4.45, 4.45, low, 18.8, [door], 0, 1.36, 0.2)
    b.eye(B, 0, 14.6, 1.7, 0.1, petals=12, ring=0.5)
    for i in range(7):
        k.box(m["pane"], (0.8, 2.6, 0.08), (mix(-3.6, 3.6, i / 6), 8.8, 0.05), B)
        k.pipe(T, [B(mix(-4.2, 3.0, i / 6), 8.8, 0.25), B(mix(-4.2, 3.0, i / 6), 11.6, 0.25)], 0.14, 6)
    for y, h, o in ((8.0, 0.4, 0.4), (11.8, 0.5, 0.4)):
        ledge(k, T, B, -4.4, 4.4, y, h, 0, o)
    x0, x1 = 44.0, XF
    for e in (-1, 1):
        G = facing((x0 + x1) / 2, C + e * 16.0, 0, e)
        flank(G, -5.2, 5.2)
        b.bands(G, -7.75, -5.2, low, 27.6, (), 0, 1.36, 0.4)
        b.bands(G, 5.2, 7.75, low, 27.6, (), 0, 1.36, 0.4)
    b.bands(facing(x0, C, -1, 0), -16, 16, 22.0, 28.0, (), 0, 1.36, 0.4)
    for nx, nz, x, z, w in ((1, 0, XF, C, 16.0), (0, 1, (x0 + x1) / 2, C + 16, 7.75), (0, -1, (x0 + x1) / 2, C - 16, 7.75), (-1, 0, x0, C, 16.0)):
        G = facing(x, z, nx, nz)
        for y, h, o in ((21.2, 0.5, 0.5), (27.4, 0.7, 0.7), (7.6, 0.35, 0.3)):
            if nx == 1 and y < 21:
                for e in (-1, 1):
                    ledge(k, T, G, *sorted((e * 6.4, e * 16.0)), y, h, 0, o)
            elif nx > -1 or y > 20:
                ledge(k, T, G, -w - o * 0.7, w + o * 0.7, y, h, 0, o)
        b.corbels(T, G, -w, w, 26.7, 0.7, 0.5, 1.3)
    k.poly(m["scale"], (x0, 28.1, C - 16), (x1, 28.1, C - 16), (x1, 28.1, C + 16), (x0, 28.1, C + 16))
    k.box(T, (0.4, 0.35, 11.0), (XF - 0.2, 30.0, C))                                   # the pierced parapet between the towers
    k.box(T, (0.4, 0.3, 11.0), (XF - 0.2, 28.1, C))
    for i in range(12):
        k.box(T, (0.35, 1.6, 0.35), (XF - 0.2, 28.4, mix(C - 5.2, C + 5.2, i / 11)))
        if i % 2:
            k.turned(T, [(0.1, 30.3), (0.32, 30.6), (0.1, 31.1)], 6, (XF - 0.2, 0, mix(C - 5.2, C + 5.2, i / 11)), angle=30)
    for e in (-1, 1):
        cx, cz, w = 52.6, C + e * 10.6, 5.0
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            G = facing(cx + nx * w, cz + nz * w, nx, nz)
            k.grid(T, [[G(s * (w + g), y, g) for s in (-1, 1)] for y, g in ((28.1, 0.5), (29.6, 0.5), (30.2, 0.05))], angle=20)
            big = b.round(G, 0, 30.2, 2.9, 37.4, 0, 0.45, None, 0.95, 0.14, 12, 17)
            b.bands(G, -w, w, 29.6, 41.2, [big], 0, 1.0, 0.44)
            J = facing(cx + nx * (w - 0.45), cz + nz * (w - 0.45), nx, nz)
            wins = [b.round(J, q, 31.2, 0.98, 35.8, 0, 0.4, "dark", 0.28, 0.1, 6, 7) for q in (-1.36, 1.36)]
            b.bands(J, -2.92, 2.92, 30.2, 40.4, wins, 0, 40, 0.0, m["rose"], m["rose"])
            for q in (-1.36, 1.36):
                for j in range(5):
                    k.grid(m["iron"], [[J(q + e, 31.8 + j * 0.9 + h, d) for e in (-0.95, 0.95)] for h, d in ((0.3, -0.35), (0, -0.1))])
            for q in (-2.6, 0, 2.6):
                k.pipe(D if q else T, [J(q, 31.2, 0.12), J(q, 35.8, 0.12)], 0.2, 5, caps=False)
                k.box(T, (0.62, 0.4, 0.5), (q, 35.6, 0.1), J)
            b.eye(J, 0, 38.3, 0.85, 0.05, petals=6)
            for s in (-1, 1):
                b.pier(G, s * 4.35 - 0.65, s * 4.35 + 0.65, 29.8, 41.2, 0.28, 0, 1.0, 0.46)
            b.bands(lambda s, y, d, G=G: G(s * (1 - (y - 41.2) / 2.0), y, d), -w, w, 41.2, 43.1, (), 0, 0.95, 0.44)
            for s in (-1, 1):                                                         # each face ends in a low gable
                k.grid(T, [[G(s * (w + 0.35), y, d) for y, d in ((41.0, -0.4), (41.0, 0.6), (41.6, 0.6), (41.6, -0.4))], [G(0, y, d) for y, d in ((43.0, -0.4), (43.0, 0.6), (43.6, 0.6), (43.6, -0.4))]], True, 20)
        for a in (-1, 1):
            for c in (-1, 1):                                                         # the corners' little lanterns
                k.turned(P, [(0.85, 40.8), (0.85, 42.2), (0.6, 42.3), (0.6, 44.2), (0.85, 44.3), (0.8, 44.7), (0.1, 46.6)], 6, (cx + a * 4.75, 0, cz + c * 4.75), angle=30)
        for i, (G, h, a) in enumerate(b.prism(P, cx, cz, 4.75, 8, 41.4, 42.4, math.pi / 8 * 0)):
            b.bands(G, -h, h, 42.4, 46.2, (), 0, 0.95, 0.44)
            k.box(m["dark"], (0.36, 1.3, 0.08), (0, 43.7, 0.02), G)
            k.box(m["dark"], (1.3, 0.36, 0.08), (0, 44.17, 0.02), G)
            ledge(k, T, G, -h - 0.15, h + 0.15, 46.0, 0.5, 0, 0.4)
        k.turned(m["scale"], [(4.6, 46.4), (4.6, 47.0), (4.4, 48.6), (3.9, 50.2), (3.0, 51.6), (1.9, 52.6), (0.7, 53.2), (0.45, 53.8)], 18, (cx, 0, cz), angle=40)
        for y, r in ((47.8, 4.56), (49.4, 4.24), (50.9, 3.55)):
            k.turned(T, [(r, y - 0.09), (r + 0.1, y), (r, y + 0.09)], 18, (cx, 0, cz), angle=60)
        k.turned(T, [(0.5, 53.6), (0.7, 54.0), (0.2, 54.5)], 8, (cx, 0, cz), angle=40)
        b.cross(m["iron"], cx, 54.3, cz, 3.4)
    # ---- the nave: three great bays a side under gables of their own, and the roof over them
    W = 15.0
    for e in (-1, 1):
        G = facing(0, C + e * W, 0, e)
        S = lambda x, e=e: -e * x  # noqa: E731
        cs = (0.3, 15.0, 29.7)
        holes, inner = [], []
        for x in cs:
            holes.append(b.round(G, S(x), 13.6, 5.0, 18.2, 0, 0.6, None, 1.5, 0.16, 14, 25))
            J = facing(x, C + e * (W - 0.6), 0, e)
            wins = [b.round(J, q, 14.4, 1.0, sp, 0, 0.5, "pane", 0.35, 0.1, 6, 7, bars=1) for q, sp in ((-2.7, 18.3), (0, 19.4), (2.7, 18.3))]
            b.bands(J, -5.02, 5.02, 13.6, 23.2, wins, 0, 1.36, 0.34)
            for q in (-3.9, -1.35, 1.35, 3.9):
                k.pipe(T, [J(q, 14.4, 0.12), J(q, 18.2, 0.12)], 0.18, 5, caps=False)
            for q in (-3.6, 0, 3.6):                                                  # blind arches along the foot
                holes.append(b.round(G, S(x) + q, low, 1.35, 7.2, 0, 0.3, "band" if q else "pane", 0.45, 0.12, 6, 7))
            b.bands(lambda s, y, d, G=G, x=x, S=S: G(S(x) + s * (1 - (y - 23.6) / 4.6), y, d), -7.35, 7.35, 23.6, 28.1, (), 0, 1.36, 0.4)
            for s in (-1, 1):
                k.grid(T, [[G(S(x) + s * 7.4, y, d) for y, d in ((23.2, -0.5), (23.2, 0.7), (23.9, 0.7), (23.9, -0.5))], [G(S(x), y, d) for y, d in ((27.8, -0.5), (27.8, 0.7), (28.5, 0.7), (28.5, -0.5))]], True, 20)
                k.poly(m["slate"], G(S(x) + s * 7.35, 23.7, 0), G(S(x), 28.3, 0), G(S(x), 28.3, -7.0), G(S(x) + s * 7.35, 23.7, -7.0))
        s0, s1 = sorted((S(-7.1), S(44.2)))
        b.bands(G, s0, s1, low, 23.6, holes, 0, 1.36, 0.4)
        ledge(k, T, G, s0, s1, 12.4, 0.6, 0, 0.5)
        ledge(k, T, G, s0, s1, 0.8, 0.4, 0, 0.25)
        for x in (-7.0, 7.65, 22.35, 37.1):
            b.pier(G, S(x) - 0.95, S(x) + 0.95, low, 23.4, 0.6, 0, 1.36, 0.46)
            k.turned(T, [(0.8, 23.4), (0.8, 24.6), (0.1, 26.6)], 6, tuple((x, 0, C + e * (W + 0.1))), angle=30)
        J = facing(0, C + e * 9.0, 0, e)                                              # the upper wall
        b.bands(J, s0, s1, 23.0, 31.0, (), 0, 1.36, 0.34)
        b.corbels(T, J, s0, s1, 30.3, 0.8, 0.5, 1.3)
        k.turned(P, [(4.2, low), (4.2, 11.0), (4.5, 11.1), (4.5, 11.8)], 8, (41.5, 0, C + e * 16.4), turn=math.pi / 8, angle=20)   # a small round chapel at the tower's foot
        k.turned(m["scale"], [(4.3, 11.8), (3.9, 13.4), (2.6, 14.9), (0.9, 15.6), (0.1, 16.8)], 16, (41.5, 0, C + e * 16.4), angle=40)
    b.tent(m["slate"], -8, 45, C - 9, C + 9, 31.0, 36.6)
    k.box(T, (52, 0.4, 0.4), (19, 36.5, C))
    k.poly(P, (45, 31, C - 9), (45, 36.6, C), (45, 31, C + 9))
    # ---- the transept, a dome over its middle and one over either end
    M = -15.4
    b.bands(facing(M + 8.4, C, 1, 0), -27.6, 27.6, 20, 31, (), 0, 1.36, 0.4)
    b.bands(facing(M - 8.4, C, -1, 0), -27.6, 27.6, 12.0, 31, (), 0, 1.36, 0.4)
    for e in (-1, 1):
        for nx, w, o in ((0, 8.4, 27.6), (1, 6.3, 8.4), (-1, 6.3, 8.4)):
            G = facing(M, C + e * o, 0, e) if nx == 0 else facing(M + nx * o, C + e * 21.3, nx, 0)
            holes = [b.round(G, q, 10.4, 0.85, 13.4, 0, 0.5, "pane", 0.35, 0.12, 6, 7, bars=1) for q in (-2.5, 0, 2.5)]
            holes += [b.round(G, q, low, 1.2, 5.2, 0, 0.4, "pane" if q else "band", 0.4, 0.12, 6, 7) for q in ((-3.4, 0, 3.4) if nx > -1 else ())]
            big = b.round(G, 0, 15.4, 3.4, 18.6, 0, 0.4, None, 1.15, 0.16, 12, 19)
            J = lambda s, y, d, G=G: G(s, y, d - 0.4)  # noqa: E731
            b.bands(J, -3.42, 3.42, 15.4, 22.0, (), 0, 1.36, 0.3)
            b.eye(J, 0, 18.8, 1.5, 0.08, petals=10, ring=0.4)
            b.bands(G, -w, w, low, 23.6, [*holes, big], 0, 1.36, 0.42)
            b.bands(lambda s, y, d, G=G, w=w: G(s * (1 - (y - 23.6) / 4.2), y, d), -w, w, 23.6, 27.7, (), 0, 1.36, 0.42)
            for s in (-1, 1):
                k.grid(T, [[G(s * (w + 0.3), y, d) for y, d in ((23.3, -0.5), (23.3, 0.6), (24.0, 0.6), (24.0, -0.5))], [G(0, y, d) for y, d in ((27.4, -0.5), (27.4, 0.6), (28.1, 0.6), (28.1, -0.5))]], True, 20)
            ledge(k, T, G, -w, w, 8.6, 0.5, 0, 0.45)
            ledge(k, T, G, -w, w, 14.4, 0.4, 0, 0.35)
        for a in (-1, 1):
            k.turned(P, [(1.35, low), (1.35, 25.0), (1.6, 25.2), (1.6, 26.0), (1.1, 26.1), (1.1, 28.6), (1.5, 28.8), (1.4, 29.4), (0.1, 32.6)], 8, (M + a * 8.4, 0, C + e * 27.4), angle=30)
            for y in range(11):
                k.turned(D, [(1.38, 13.0 + y * 1.12), (1.38, 13.5 + y * 1.12)], 8, (M + a * 8.4, 0, C + e * 27.4), angle=30)
        zc = C + e * 19.8
        for i, (G, h, a) in enumerate(b.prism(P, M, zc, 7.0, 12, 24.0, 28.0, 0)):
            b.round(G, 0, 29.0, 0.72, 32.0, 0.08, 0.06, "pane", 0.32, 0.12, 6, 7, fill=False)
            b.bands(G, -h, h, 28.0, 34.2, (), 0, 1.1, 0.42)
            ledge(k, T, G, -h - 0.15, h + 0.15, 34.0, 0.6, 0, 0.5)
            ledge(k, T, G, -h, h, 28.0, 0.4, 0, 0.35)
            c = a + math.pi / 12
            k.pipe(T, [(M + math.cos(c) * 7.0, 28.2, zc + math.sin(c) * 7.0), (M + math.cos(c) * 7.0, 34.0, zc + math.sin(c) * 7.0)], 0.26, 5, caps=False)
        b.melon(M, zc, 34.5, 6.7, 7.2, 14, "dome", 0.95)
        k.turned(T, [(0.9, 41.2), (0.9, 41.8), (0.4, 42.2), (0.7, 42.8), (0.1, 44.4)], 8, (M, 0, zc), angle=30)
    # the great drum: sixteen gables with a round window each, and the dome
    n, R = 16, 10.0
    b.solid(P, [(M + a * 10.2, 33.0, C + c * 10.2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(M + a * 10.2, 23.0, C + c * 10.2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], m["slate"])
    for i in range(8):
        a = TAU * i / 8
        ap, h = R * math.cos(math.pi / 8), R * math.sin(math.pi / 8)
        G = facing(M + math.cos(a) * ap, C + math.sin(a) * ap, math.cos(a), math.sin(a))
        big = b.round(G, 0, 36.0, 2.3, 40.6, 0, 0.5, None, 0.95, 0.16, 12, 17)
        b.bands(G, -h, h, 32.0, 43.6, [big], 0, 1.1, 0.42)
        J = lambda s, y, d, G=G: G(s, y, d - 0.5)  # noqa: E731
        b.bands(J, -2.32, 2.32, 36.0, 42.9, (), 0, 1.1, 0.25)
        b.eye(J, 0, 40.4, 1.35, 0.08, petals=8, ring=0.35)
        for q in (-1.2, 0, 1.2):
            k.box(m["pane"], (0.7, 1.9, 0.08), (q, 36.4, 0.06), J)
        b.bands(lambda s, y, d, G=G, h=h: G(s * (1 - (y - 43.6) / 2.6), y, d), -h, h, 43.6, 46.1, (), 0, 1.1, 0.42)
        for s in (-1, 1):
            k.grid(T, [[G(s * (h + 0.3), y, d) for y, d in ((43.3, -1.6), (43.3, 0.6), (43.9, 0.6), (43.9, -1.6))], [G(0, y, d) for y, d in ((45.9, -1.6), (45.9, 0.6), (46.6, 0.6), (46.6, -1.6))]], True, 20)
        c = a + math.pi / 8
        x, z = M + math.cos(c) * R, C + math.sin(c) * R
        k.turned(P, [(0.95, 31.5), (0.95, 43.0), (1.2, 43.2), (1.2, 43.8), (0.7, 44.0), (0.7, 45.2), (0.1, 47.0)], 8, (x, 0, z), angle=30)
        for y in range(3, 10):
            k.turned(D, [(0.98, 32.4 + y * 1.1), (0.98, 32.86 + y * 1.1)], 8, (x, 0, z), angle=30)
    k.turned(T, [(9.3, 44.2), (9.3, 45.2), (8.9, 45.4)], 32, (M, 0, C), angle=30)
    k.turned(m["dome"], [(8.9, 45.2), (8.85, 47.2), (8.35, 50.2), (7.3, 53.0), (5.6, 55.4), (3.6, 57.0), (1.9, 57.7)], 32, (M, 0, C), angle=40)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(m["scale"], [(M + math.cos(a) * r, y, C + math.sin(a) * r) for r, y in ((9.0, 45.4), (8.95, 47.2), (8.45, 50.2), (7.4, 53.1), (5.7, 55.5), (3.7, 57.1), (2.0, 57.8))], 0.2, 3, caps=False)
    k.turned(T, [(2.4, 57.4), (2.5, 58.2), (2.1, 58.4), (1.0, 58.4), (1.0, 62.6)], 16, (M, 0, C), angle=30)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(T, [(M + math.cos(a) * 1.7, 58.4, C + math.sin(a) * 1.7), (M + math.cos(a) * 1.7, 62.4, C + math.sin(a) * 1.7)], 0.2, 5, caps=False)
    k.turned(m["scale"], [(1.6, 62.3), (2.2, 62.5), (2.2, 63.1), (2.0, 63.3), (1.9, 64.6), (1.2, 65.9), (0.3, 66.6), (0.2, 67.4)], 16, (M, 0, C), angle=30)
    b.cross(m["iron"], M, 67.2, C, 3.6)
    # ---- the choir, the ring of chapels about it, and the last chapel with its own dome
    xb = M - 8.4
    for e in (-1, 1):
        G = facing((xb - 47.0) / 2, C + e * 25.0, 0, e)
        w = (xb + 47.0) / 2
        holes = [b.round(G, mix(-w + 2.2, w - 2.2, i / 6), 5.0, 0.85, 9.4, 0, 0.45, "pane", 0.4, 0.12, 6, 7) for i in range(7)]
        b.bands(G, -w, w, low, 14.4, holes, 0, 1.36, 0.4)
        b.corbels(T, G, -w, w, 13.8, 0.7, 0.45, 1.3)
        ledge(k, T, G, -w, w, 3.6, 0.4, 0, 0.35)
        b.bands(facing(-47.0, C + e * 19.0, -1, 0), -6.0, 6.0, low, 14.4, (), 0, 1.36, 0.4)
        k.poly(m["slate"], (xb, 14.6, C + e * 25.4), (-47.2, 14.6, C + e * 25.4), (-47.2, 17.5, C + e * 11), (xb, 17.5, C + e * 11))
    top = 28.0
    ring = [(xb, C - 10.5), (-46.0, C - 10.5), *[(-46.0 - 10.5 * math.sin(math.pi * i / 8), C - 10.5 * math.cos(math.pi * i / 8)) for i in range(1, 8)], (-46.0, C + 10.5), (xb, C + 10.5)]
    for (ax, az), (bx, bz) in zip(ring, ring[1:]):
        l = math.hypot(bx - ax, bz - az)
        nx, nz = (bz - az) / l, -(bx - ax) / l
        if nx * ((ax + bx) / 2 + 40) + nz * ((az + bz) / 2 - C) < 0:
            nx, nz = -nx, -nz
        G = facing((ax + bx) / 2, (az + bz) / 2, nx, nz)
        c = 4 if l > 8 else 1
        holes = [b.round(G, mix(-l / 2, l / 2, (i + 0.5) / c), 18.6, 0.95, 23.2, 0, 0.45, "pane", 0.4, 0.12, 6, 7) for i in range(c)]
        b.bands(G, -l / 2, l / 2, 10.0, top, holes, 0, 1.36, 0.4)
        b.corbels(T, G, -l / 2, l / 2, top - 0.7, 0.7, 0.45, 1.3)
    k.poly(m["slate"], *[(x, top + 0.1, z) for x, z in ring])
    k.grid(m["slate"], [[(x, top + 0.1, z) for x, z in ring], [(mix(x, max(x, -46.0), 1.0), top + 5.6, C) for x, z in ring]], angle=20)
    k.turned(P, [(17.0, low), (17.0, 11.6), (17.5, 11.8), (17.5, 12.4)], 16, (-47.0, 0, C), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    k.turned(m["slate"], [(17.5, 12.4), (10.4, 16.0)], 16, (-47.0, 0, C), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    for i in range(12):
        k.turned(D, [(17.05, 0.4 + i * 1.0), (17.05, 0.8 + i * 1.0)], 16, (-47.0, 0, C), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    for g in (-62, -31, 31, 62):
        a = math.pi + math.radians(g)
        x, z = -47.0 + math.cos(a) * 18.4, C + math.sin(a) * 18.4
        for G, h, q in b.prism(P, x, z, 4.0, 8, low, 9.4, a):
            if math.cos(q - a) > 0.3:
                b.round(G, 0, 3.0, 0.7, 6.4, 0.08, 0.06, "pane", 0.35, 0.12, 6, 7, fill=False)
            for i in range(9):
                k.box(D, (2 * h, 0.4, 0.06), (0, 0.3 + i, 0.0), G)
            ledge(k, T, G, -h - 0.1, h + 0.1, 9.2, 0.5, 0, 0.35)
        k.turned(m["scale"], [(4.0, 9.6), (3.6, 11.2), (2.4, 12.6), (0.8, 13.2), (0.1, 14.4)], 16, (x, 0, z), angle=40)
    cx = -76.0
    for G, h, q in b.prism(P, cx, C, 6.6, 8, low, 3.0, 0):
        big = b.round(G, 0, 4.2, 1.7, 9.6, 0, 0.4, None, 0.7, 0.14, 10, 13)
        b.bands(G, -h, h, 3.0, 13.2, [big], 0, 1.1, 0.42)
        J = lambda s, y, d, G=G: G(s, y, d - 0.4)  # noqa: E731
        b.bands(J, -1.72, 1.72, 4.2, 11.3, (), 0, 1.1, 0.25)
        b.eye(J, 0, 9.4, 0.95, 0.08, petals=6)
        k.box(m["pane"], (1.6, 2.6, 0.08), (0, 4.8, 0.06), J)
        b.bands(lambda s, y, d, G=G, h=h: G(s * (1 - (y - 13.2) / 2.2), y, d), -h, h, 13.2, 15.3, (), 0, 1.0, 0.42)
        for s in (-1, 1):
            k.grid(T, [[G(s * (h + 0.25), y, d) for y, d in ((12.9, -0.8), (12.9, 0.5), (13.5, 0.5), (13.5, -0.8))], [G(0, y, d) for y, d in ((15.1, -0.8), (15.1, 0.5), (15.7, 0.5), (15.7, -0.8))]], True, 20)
    k.turned(m["scale"], [(6.2, 13.4), (6.0, 15.6), (5.2, 18.0), (3.6, 20.0), (1.6, 21.0), (0.3, 21.4), (0.2, 23.4)], 20, (cx, 0, C), angle=40)
    k.box(P, (8.0, 11.0 - low, 8.0), (-67.0, low, C))
    k.box(m["slate"], (8.4, 0.5, 8.4), (-67.0, 11.0, C))
    return b.node("la-major", 14.0)


# ------------------------------------------------------------------------ the fort of St John, at the harbour's mouth
def saint_jean():
    # heading 90: x to the east, z to the south. y = 0: the sea.
    b = Marseille()
    k, m = b.k, b.m
    O, OT, R = m["fort"], m["fortt"], m["rock"]
    TOP, low = 14.2, -4.0

    def rampart(pts, top, foot=low, batter=1.6, parapet=1.1, closed=False, out=1):
        """A wall leaning back as it rises, along a line of corners ( the fort on its right hand )."""
        n = len(pts)
        norms = []
        for i in range(n):
            p, q = pts[max(0, i - 1) if not closed else i - 1], pts[min(n - 1, i + 1) if not closed else (i + 1) % n]
            dx, dz = q[0] - p[0], q[1] - p[1]
            l = math.hypot(dx, dz) or 1
            norms.append((dz / l * out, -dx / l * out))
        row = lambda y, o: [(x + a * o, y, z + c * o) for (x, z), (a, c) in zip(pts, norms)]  # noqa: E731
        t = top if callable(top) else (lambda i: top)
        up = lambda h, o: [(x + a * o, t(i) + h, z + c * o) for i, ((x, z), (a, c)) in enumerate(zip(pts, norms))]  # noqa: E731
        k.grid(R, [row(foot, batter + 0.5), row(foot + 6.5, batter)], closed, 25)
        k.grid(O, [row(foot + 6.5, batter), up(-1.6, 0.0)], closed, 25)
        k.grid(OT, [up(-1.6, 0.0), up(-1.6, 0.35), up(-1.15, 0.35), up(-1.15, 0.0)], closed, 25)
        k.grid(O, [up(-1.15, 0.0), up(parapet, 0.0), up(parapet, -1.3), up(0, -1.3)], closed, 25)

    # the round bastion under the lighthouse, the long wall to the harbour side, the square tower's end
    sea = [(-49.5, -56.0), (-76.0, -61.0), (-85.5, -30.8)]
    sea += [(-84.5 + 12.6 * math.cos(a), -18.0 + 12.6 * math.sin(a)) for a in (math.radians(v) for v in range(-95, -266, -19))]
    sea += [(-81.0, -5.0), (-57.5, 36.9), (-15.0, 63.0), (-5.4, 81.6), (45.0, 89.4)]
    rampart(sea, TOP)
    land = [(61.0, 82.0), (69.3, 67.7), (34.1, 16.5), (19.8, 18.7), (17.2, 16.1), (5.0, -25.2), (6.7, -29.5), (19.3, -36.0), (21.1, -100.3), (-49.7, -55.6)]
    rampart(land, TOP - 1.2)
    k.poly(m["gravel"], *[(x, TOP - 1.4, z) for x, z in [*sea, *land]])
    for bed in ([(-42, -50), (14, -86), (14, -40), (-1, -33), (-4, -6), (-22, -4)], [(-70, -52), (-48, -48), (-42, -34), (-66, -38)], [(28, 22), (56, 60), (52, 72), (36, 52)], [(-2, 0), (6, 2), (16, 28), (8, 30)]):
        k.poly(m["grass"], *[(x, TOP - 1.3, z) for x, z in bed])
    # the low battery by the water, with its gun ports
    outer = [(-49.7, -63.4), (-82.3, -70.3), (-92.2, -35.6)]
    outer += [(-86.0 + 18.6 * math.cos(a), -17.8 + 17.6 * math.sin(a)) for a in (math.radians(v) for v in range(-110, -266, -22))]
    outer += [(-88.0, 0.4), (-63.6, 43.0), (-42.8, 55.6), (-25.0, 66.0), (-28.0, 70.0), (-16.0, 80.0)]
    rampart(outer, 4.6, low, 0.8, 0.0)
    inner = [(-46.0, -60.0), *sea[1:-2]]
    k.grid(m["pave"], [[(x, 3.9, z) for x, z in outer], [(mix(x, -40, 0.32), 3.9, mix(z, -5, 0.32)) for x, z in outer]], angle=20)
    for (ax, az), (bx, bz) in zip(outer, outer[1:]):
        l = math.hypot(bx - ax, bz - az)
        nx, nz = (bz - az) / l, -(bx - ax) / l
        c = max(1, round(l / 5.2))
        for i in range(c):
            t = (i + 0.5) / c
            k.box(OT, (l / c * 0.62, 1.5, 1.6), (0, 4.4, -0.8), facing(mix(ax, bx, t), mix(az, bz, t), nx, nz), taper=0.9)
    # ---- the lighthouse tower, round
    x, z = -83.5, -17.6
    k.turned(O, [(6.4, TOP - 2), (6.4, TOP + 2.2), (5.7, TOP + 2.8), (5.45, 24.0), (5.55, 24.1), (5.55, 24.5), (5.35, 24.6), (5.2, 29.4)], 28, (x, 0, z), angle=30)
    for i in range(36):
        a = TAU * i / 36
        k.box(OT, (0.42, 1.4, 1.0), (0, 29.0, 0.35), facing(x + math.cos(a) * 5.2, z + math.sin(a) * 5.2, math.cos(a), math.sin(a)))
    k.turned(OT, [(5.2, 30.3), (6.2, 30.4), (6.2, 30.9), (4.7, 31.0)], 28, (x, 0, z), angle=30)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(m["iron"], [(x + math.cos(a) * 6.05, 30.9, z + math.sin(a) * 6.05), (x + math.cos(a) * 6.05, 32.0, z + math.sin(a) * 6.05)], 0.04, 4)
    k.turned(m["iron"], [(6.0, 31.95), (6.1, 31.95), (6.1, 32.05), (6.0, 32.05)], 28, (x, 0, z), angle=60)
    k.turned(O, [(4.75, 30.9), (4.7, 37.0), (4.8, 37.1), (4.8, 37.5), (4.65, 37.6), (4.6, 41.6), (4.7, 41.7), (4.7, 42.1), (4.55, 42.2), (4.5, 43.6)], 28, (x, 0, z), angle=30)
    k.turned(OT, [(4.5, 43.4), (5.0, 43.6), (5.0, 44.0), (3.1, 44.1), (3.1, 45.0)], 28, (x, 0, z), angle=30)
    k.turned(O, [(3.1, 45.0), (3.0, 46.2), (2.4, 47.4), (1.3, 48.2), (0.1, 48.5)], 20, (x, 0, z), angle=50)
    F = facing(x + 5.65, z, 1, 0)
    b.round(F, 0, TOP + 2.6, 0.75, TOP + 4.6, 0.1, 0.1, "red", 0.4, 0.12, 8, 1, fill=False)
    for a, y in ((0.6, 27.0), (2.3, 27.0), (4.0, 27.0), (5.4, 35.0), (1.5, 35.0), (3.3, 40.0)):
        r = 5.5 if y < 30 else 4.85
        k.box(m["dark"], (0.35, 1.5, 0.1), (0, y, 0), facing(x + math.cos(a) * r, z + math.sin(a) * r, math.cos(a), math.sin(a)))
    # ---- King René's square tower
    X, Z, w = 53.0, 89.0, 7.0
    b.solid(O, [(X + a * w, 31.0, Z + c * w) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(X + a * (w + 0.9), low, Z + c * (w + 0.9)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], m["pave"])
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(X + nx * w, Z + nz * w, nx, nz)
        for i in range(17):
            k.box(OT, (0.42, 1.5, 0.95), (mix(-w + 0.2, w - 0.2, i / 16), 29.6, 0.4), F, taper=1.0)
        q = w + 0.95
        G = facing(X + nx * q, Z + nz * q, nx, nz)
        k.box(O, (2 * q, 1.7, 0.7), (0, 31.0, -0.35), G)
        k.box(OT, (2 * q + 0.1, 0.3, 0.85), (0, 32.7, -0.35), G)
        k.box(OT, (2 * q, 0.3, 1.0), (0, 30.8, -0.5), G)
        for s, y, ww, h in ((0, 24.0, 0.9, 1.6), (3.2, 17.0, 0.8, 1.4), (-2.6, 10.5, 0.8, 1.4)):
            f = 0.9 * (31 - y) / 35 + 0.04
            k.box(m["dark"], (ww, h, 0.1), (s, y, f), F)
            k.box(OT, (ww + 0.5, 0.24, 0.2), (s, y - 0.24, f), F)
        ledge(k, OT, F, -w - 0.5, w + 0.5, 6.4, 0.4, 0.4, 0.95)
    # ---- the houses inside: the old barracks and stores
    def house(pts, eave, rise, floors=2, step=3.6, over=0.45):
        cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        y0 = TOP - 1.4
        n = len(pts)
        for i in range(n):
            (ax, az), (bx, bz) = pts[i], pts[(i + 1) % n]
            l = math.hypot(bx - ax, bz - az)
            nx, nz = (bz - az) / l, -(bx - ax) / l
            if nx * ((ax + bx) / 2 - cx) + nz * ((az + bz) / 2 - cz) < 0:
                nx, nz = -nx, -nz
            F = facing((ax + bx) / 2, (az + bz) / 2, nx, nz)
            wall(k, m["pale"], F, -l / 2, l / 2, y0, y0 + eave, 0, 4)
            c = int(l // step)
            for f in range(floors):
                for j in range(c):
                    s, y, h = mix(-l / 2, l / 2, (j + 0.5) / c), y0 + 0.9 + f * (eave - 0.6) / floors, min(1.9, eave / floors - 1.3)
                    k.box(m["pane"], (1.05, h, 0.06), (s, y, 0.02), F)
                    k.box(m["trim"], (1.4, 0.2, 0.2), (s, y - 0.2, 0.06), F)
            ledge(k, m["trim"], F, -l / 2 - 0.2, l / 2 + 0.2, y0 + eave - 0.3, 0.35, 0, 0.4)
        if rise and n == 4:                                                           # hipped tiles over four corners
            a, c, d, e = [(x + (x - cx) * over / 6, z + (z - cz) * over / 6) for x, z in pts]
            if math.dist(a, c) < math.dist(c, d):
                a, c, d, e = c, d, e, a
            p, q = ((a[0] + e[0]) / 2, (a[1] + e[1]) / 2), ((c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
            t = min(0.4, math.dist(a, e) / 2 / math.dist(a, c))
            p, q = (mix(p[0], q[0], t), mix(p[1], q[1], t)), (mix(q[0], p[0], t), mix(q[1], p[1], t))
            Y, H = y0 + eave, y0 + eave + rise
            for poly in (((*a, Y), (*c, Y), (*q, H), (*p, H)), ((*c, Y), (*d, Y), (*q, H)), ((*d, Y), (*e, Y), (*p, H), (*q, H)), ((*e, Y), (*a, Y), (*p, H))):
                k.poly(m["tile"], *[(u, y, v) for u, v, y in poly])
        else:
            k.poly(m["pave"], *[(x_, y0 + eave, z_) for x_, z_ in pts])

    house([(-74.9, -16.1), (-60.6, -25.6), (-38.4, 8.3), (-53.2, 17.8)], 8.6, 2.6, 2)
    house([(-15.8, 48.6), (-19.7, 36.5), (3.7, 28.7), (7.6, 39.1)], 5.2, 2.0, 1)
    house([(-21.9, 26.0), (-26.3, 15.6), (-9.8, 10.4), (-6.7, 20.4)], 5.2, 2.0, 1)
    house([(25.4, 59.9), (44.9, 60.8), (45.8, 72.9), (26.3, 71.0)], 7.0, 2.4, 1)
    house([(-1.1, 67.0), (8.0, 63.4), (20.6, 75.5), (19.3, 84.7), (-3.0, 80.0)], 7.4, 0, 2)
    # the barracks standing in the wall by the water, with its rows of arched windows
    F = facing(20.0, 85.9, math.sin(math.radians(-8.8)) * -0.0 - 0.153, 0.988)
    k.box(O, (24.0, 21.0 - low, 5.0), (4.0, low, -0.6), F)
    k.box(OT, (24.4, 0.5, 5.6), (4.0, 20.6, -0.6), F)
    k.box(m["tile"], (24.4, 1.6, 5.6), (4.0, 21.1, -0.6), F, taper=0.72)
    for y0, sp in ((6.6, 8.6), (11.4, 13.4), (16.2, 18.2)):
        for i in range(7):
            b.round(F, 4.0 + mix(-9.9, 9.9, i / 6), y0, 0.8, sp, 2.0, 0.06, "pane", 0.3, 0.1, 6, 1, fill=False)
    # the watch box on the corner, and the flagstaff
    for x, z in ((-76.0, -61.0), (20.4, -98.0)):
        k.turned(O, [(0.3, TOP - 2.4), (1.1, TOP - 0.6), (1.1, TOP + 2.2), (1.3, TOP + 2.3), (0.1, TOP + 3.6)], 6, (x, 0, z), angle=20)
    k.pipe(m["iron"], [(-66.0, TOP, -45.0), (-66.0, TOP + 12, -45.0)], [0.11, 0.05], 6)
    return b.node("fort-saint-jean", 12.0)


# ------------------------------------------------------------------------ the Palais Longchamp
def longchamp():
    # heading 235.4: x to its gates and the avenue, z to the north-west. y = 0: the ground under its middle; it falls away to the front.
    b = Marseille()
    k, m = b.k, b.m
    P, T, S = mat("lc_stone", 0xE2CFA6, 0.93), mat("lc_pale", 0xEBDDBC, 0.9), mat("lc_base", 0xCDB98F, 0.95)
    m["pale"], m["trim"] = P, T
    W, J = water(), mat("ms_fall", 0xE9F2F4, 0.35)
    A, FLOOR, low = -0.5, 6.0, -9.0

    def rail(a, c, y, h=1.1, step=0.74):
        """A balustrade from one spot to another [ ( x, z ) ]."""
        l = math.dist(a, c)
        F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (c[1] - a[1]) / l, -(c[0] - a[0]) / l)
        k.box(T, (l + 0.2, 0.2, 0.42), (0, y, 0), F)
        k.box(T, (l + 0.2, 0.2, 0.42), (0, y + h - 0.2, 0), F)
        for i in range(max(1, round(l / step))):
            k.pipe(T, [F(mix(-l / 2, l / 2, (i + 0.5) / max(1, round(l / step))), y + v, 0) for v in (0.2, h - 0.2)], 0.12, 4, caps=False)

    joint = mat("lc_joint", 0xA39069, 0.98)

    def groove(F, s, half, y):
        """A deep joint between two courses."""
        k.poly(joint, *[F(s + e * half, y + h, 0.04) for e, h in ((-1, 0), (1, 0), (1, 0.1), (-1, 0.1))])

    def order(F, s, y0, y1, r, d, sides=9):
        """A column: its plinth, shaft and spreading head."""
        k.box(T, (r * 2.7, 0.35, r * 2.7), (s, y0, d), F)
        k.pipe(T, [F(s, y0 + 0.35, d), F(s, y1 - 0.9, d)], [r, r * 0.86], sides, caps=False)
        k.box(T, (r * 2.1, 0.9, r * 2.1), (s, y1 - 0.9, d), F, taper=1.35)

    def cap(F, w, y, h=0.9, out=0.9, blocks=0.8):
        """The great cornice with its blocks."""
        ledge(k, T, F, -w, w, y, h * 0.4, 0, out * 0.35)
        if blocks:
            n = max(2, round(2 * w / blocks))
            for i in range(n):
                k.box(T, (blocks * 0.42, h * 0.3, out * 0.55), (mix(-w, w, (i + 0.5) / n), y + h * 0.4, out * 0.4), F)
        ledge(k, T, F, -w - out, w + out, y + h * 0.7, h * 0.3, 0, out)

    # ---- the middle: the arch over the falls
    x1, x0, w = 8.6, -3.4, 8.2
    F = facing(x1, A, 1, 0)
    k.poly(T, *[(x, FLOOR, A + z) for x, z in ((x0, -w), (x1, -w), (x1, w), (x0, w))])
    for G, half, holes in ((F, w, [b.round(F, 0, FLOOR, 3.7, 12.4, 0, 2.6, None, 1.0, 0.25, 14, 1)]), (facing(x0, A, -1, 0), w, [b.round(facing(x0, A, -1, 0), q, FLOOR, 1.5, 11.0, 0, 1.4, None, 0.4, 0.12, 8, 1) for q in (-4.0, 0, 4.0)]), (facing((x0 + x1) / 2, A + w, 0, 1), 6.0, []), (facing((x0 + x1) / 2, A - w, 0, -1), 6.0, [])):
        b.bands(G, -half, half, low, 21.0, holes, 0, 1.5, 0.5, P, P)
        for i in range(10):                                                           # its courses, cut deep
            y = FLOOR + 0.8 + i * 0.95
            for e in (-1, 1):
                groove(G, e * (half - 0.9), 0.75, y)
        cap(G, half, 20.8, 1.7, 1.5, 0.9)
        ledge(k, T, G, -half, half, 17.0, 0.4, 0, 0.3)
    k.poly(m["roof"], *[(x, 22.5, A + z) for x, z in ((x0 - 1.5, -w - 1.5), (x1 + 1.5, -w - 1.5), (x1 + 1.5, w + 1.5), (x0 - 1.5, w + 1.5))])
    k.box(S, (6.0, 0.1, 15), (2, 16.95, A))
    for e in (-1, 1):
        k.box(T, (2.2, 1.6, 1.9), (e * 5.7, FLOOR - 0.6, 1.1), F)
        order(F, e * 5.7, FLOOR + 1.0, 15.0, 0.62, 1.25, 12)
        k.box(T, (2.3, 1.5, 2.2), (e * 5.7, 15.0, 1.1), F)
        k.box(T, (2.8, 0.4, 2.6), (e * 5.7, 16.5, 1.1), F)
        statue(k, T, tuple(F(e * 5.7, 16.9, 1.1)), 3.6, 0.0, pose="god", triangles=420)
    rnd = random.Random(4)
    for i in range(13):                                                              # the frieze of children and garlands
        k.ball(T, 0.5, F(mix(-3.8, 3.8, i / 12), 19.1 + rnd.uniform(-0.25, 0.25), 0.05), (rnd.uniform(0.6, 0.9), rnd.uniform(0.9, 1.5), 0.5), 7, 5)
    k.box(T, (9.2, 0.2, 0.3), (0, 18.0, 0.1), F)
    k.box(T, (1.3, 1.7, 0.7), (0, 15.6, 0.5), F, taper=1.25)
    # what stands on top: the arms held by two figures, the round crown, a griffin at either side
    k.box(T, (5.2, 1.0, 13.0), (3.4, 22.5, A))
    rim = [(-5.6, 23.5), (-5.0, 25.2), (-3.0, 26.4), (0, 26.9), (3.0, 26.4), (5.0, 25.2), (5.6, 23.5)]
    k.grid(T, [[(x, y, A + z) for z, y in rim] for x in (1.4, 5.6)], angle=30)
    for x in (1.4, 5.6):
        k.poly(P, *[(x, y, A + z) for z, y in rim])
    k.turned(T, [(2.9, 26.2), (2.9, 28.4), (3.3, 28.6), (3.3, 29.1), (2.2, 29.3), (0.2, 29.9)], 16, (3.2, 0, A), angle=30)
    k.ball(T, 1.0, (5.9, 25.0, A), (0.4, 1.5, 1.1), 10, 8)
    for e in (-1, 1):
        statue(k, T, (6.0, 23.5, A + e * 1.9), 3.0, 0.0, pose="nude", triangles=300)
        statue(k, T, (5.8, 23.5, A + e * 3.4), 2.4, 0.0, pose="robe", triangles=240)
        steed(k, T, (3.6, 27.0, A + e * 3.3), 2.9, e * 0.9, "wings", 300)
        k.turned(T, [(0.5, 23.4), (0.6, 24.0), (0.3, 25.0), (0.1, 25.6)], 8, (5.4, 0, A + e * 6.2), angle=40)
    k.pipe(m["iron"], [(3.2, 29.8, A), (3.2, 38.0, A)], [0.08, 0.04], 5)
    # ---- the Durance and her two companions over the water, and the bulls
    k.box(T, (3.4, 1.8, 4.6), (9.4, FLOOR - 0.4, A), taper=0.85)
    statue(k, T, (9.6, FLOOR + 1.4, A), 5.2, 0.0, pose="bless", triangles=700)
    for e in (-1, 1):
        statue(k, T, (9.9, FLOOR + 1.0, A + e * 1.7), 3.9, e * 0.35, pose="robe", triangles=420)
        for i in range(2):                                                            # the Camargue's bulls, wading out
            x, z = 11.4 + i * 0.9, A + e * (2.9 + i * 1.7)
            k.ball(T, 1.0, (x, FLOOR + 0.7, z), (1.5, 0.9, 0.8), 9, 7)
            k.ball(T, 0.62, (x + 1.5, FLOOR + 1.3, z), (1.1, 0.85, 0.8), 8, 6)
            for q in (-1, 1):
                k.pipe(T, [(x + 1.5, FLOOR + 1.7, z + q * 0.3), (x + 1.6, FLOOR + 1.95, z + q * 0.8), (x + 1.9, FLOOR + 2.4, z + q * 0.85)], [0.11, 0.08, 0.04], 5)
    # the rocks, and the falls between them
    for i in range(46):
        t = rnd.random()
        x, z, y = 9.5 + t * 8.5 + rnd.uniform(-1, 1), A + rnd.uniform(-1, 1) * (6.8 - t * 0.6), FLOOR - 1.2 - t * 7.6
        k.ball(m["rock"] if i % 3 else m["grass"], rnd.uniform(1.0, 2.0), (x, y, z), (1.0, rnd.uniform(0.7, 1.2), rnd.uniform(0.8, 1.4)), 7, 5, 20)
    b.solid(m["rock"], [(8, FLOOR - 0.8, A - 6.5), (12.6, FLOOR - 0.9, A - 5.6), (12.6, FLOOR - 0.9, A + 5.6), (8, FLOOR - 0.8, A + 6.5)], [(8, low, A - 8), (19.5, low, A - 7.6), (19.5, low, A + 7.6), (8, low, A + 8)])
    for z, wide in ((-4.4, 1.7), (-1.5, 1.2), (1.6, 1.2), (4.5, 1.7)):
        rows = [[(x + 0.35 * math.cos(q * 5 + z), y, A + z + (q / 4 - 0.5) * 2 * wide * g) for q in range(5)] for x, y, g in ((12.0, FLOOR - 0.5, 0.8), (13.6, FLOOR - 0.7, 0.9), (14.6, FLOOR - 2.4, 1.0), (15.6, 0.6, 1.1), (17.4, -0.6, 1.15), (18.6, -2.9, 1.25))]
        k.grid(J, rows, angle=60)
    # ---- a bay either side, and the curved colonnades
    for e in (-1, 1):
        zc = A + e * 11.3
        for x, nx, hole in ((8.0, 1, 1.6), (-0.4, -1, 1.6)):
            G = facing(x, zc, nx, 0)
            h = [b.round(G, 0, FLOOR, hole, 10.0, 0, 1.2, None, 0.45, 0.14, 10, 1)]
            b.bands(G, -3.2, 3.2, low, 13.2, h, 0, 1.5, 0.5, P, P)
            cap(G, 3.2, 13.0, 1.0, 0.7, 0)
        k.box(T, (8.4, 0.3, 6.4), (3.8, 13.95, zc))
        k.box(T, (8.4, 0.25, 6.4), (3.8, FLOOR - 0.25, zc))
        wall(k, P, facing(3.8, A + e * 14.5, 0, e), -4.2, 4.2, low, FLOOR, 0, 4)
        k.box(T, (2.6, 1.5, 2.2), (6.2, 14.2, A + e * 9.8))
        steed(k, T, (6.0, 15.7, A + e * 9.8), 3.1, 0.0, "wings", 340)
        statue(k, T, (9.6, FLOOR + 1.4, A + e * 13.4), 3.3, 0.0, pose="god", triangles=420)
        k.box(T, (1.5, 1.5, 1.5), (9.6, FLOOR - 0.1, A + e * 13.4))
        # the round basin's tower, a great shell on its front
        k.turned(S, [(3.7, low), (3.6, 1.6), (3.75, 1.7), (3.75, 2.1), (3.55, 2.2), (3.55, 5.6), (3.85, 5.7), (3.85, 6.1), (0.1, 6.1)], 18, (9.8, 0, zc), angle=25)
        for i in range(7):
            k.turned(S, [(3.62, -4.2 + i * 0.9), (3.68, -4.15 + i * 0.9), (3.62, -4.1 + i * 0.9)], 18, (9.8, 0, zc), angle=60)
        k.turned(T, [(0.4, 1.7), (1.5, 2.6), (1.9, 3.3), (1.75, 3.35), (0.2, 3.0)], 14, (13.2, 0, zc), angle=50)
        k.turned(J, [(0.1, 3.2), (1.7, 3.2)], 12, (13.2, 0, zc))
        k.ball(T, 0.7, (12.9, 3.8, zc), (1.0, 1.2, 1.6), 8, 6)
        ring = [(9.8 + 3.6 * math.cos(q), zc + 3.6 * math.sin(q)) for q in (mix(-math.pi / 2, math.pi / 2, i / 6) for i in range(7))]
        for a, c in zip(ring, ring[1:]):
            rail(a, c, 6.1)
        # the steps that go down along the colonnade's foot
        cxx, r0, r1 = 22.3, 13.0, 18.2
        cz = A + e * 15.6
        at = lambda r, t, e=e, cz=cz, cxx=cxx: (cxx - r * math.cos(t * math.pi / 2), cz + e * r * math.sin(t * math.pi / 2))  # noqa: E731
        n = 12
        arc = lambda r, y0, y1, mm, o=0.0: k.grid(mm, [[(at(r, i / n)[0], y, at(r, i / n)[1]) for i in range(n + 1)] for y in (y0, y1)], angle=30)  # noqa: E731
        arc(r0 - 0.4, low, FLOOR, P)
        arc(r1 + 0.4, low, FLOOR, P)
        flat = lambda ra, rb, y, mm: k.grid(mm, [[(at(r, i / n)[0], y, at(r, i / n)[1]) for i in range(n + 1)] for r in (ra, rb)], angle=30)  # noqa: E731
        flat(r0 - 0.4, r1 + 0.4, FLOOR, T)
        for ra, rb, y, h in ((r0 - 0.6, r0 - 0.4, FLOOR - 0.5, 0.5), (r0 - 0.55, r0 - 0.4, 1.4, 0.35), (r1 + 0.4, r1 + 0.6, FLOOR - 0.5, 0.5)):
            for r in (ra, rb):
                arc(r, y, y + h, T)
            flat(ra, rb, y + h, T)
            flat(ra, rb, y, T)
        for i in range(n):                                                            # arched windows in the wall below
            if i % 2:
                x, z = at(r0 - 0.4, (i + 0.5) / n)
                q = (i + 0.5) / n * math.pi / 2
                b.round(facing(x, z, math.cos(q), -e * math.sin(q)), 0, low, 0.7, 2.6, 0.06, 0.05, "pane", 0.3, 0.1, 6, 1, fill=False)
        cols = 9
        for i in range(cols):
            t = (i + 0.5) / cols
            for r in (r0 + 0.35, r1 - 0.35):
                x, z = at(r, t)
                q = t * math.pi / 2
                order(facing(x, z, math.cos(q), -e * math.sin(q)), 0, FLOOR, 12.0, 0.36, 0, 8)
        for ra, rb, y, h, mm in ((r0 - 0.25, r0 + 0.95, 12.0, 1.1, P), (r1 - 0.95, r1 + 0.25, 12.0, 1.1, P), (r0 - 0.75, r1 + 0.75, 13.1, 0.55, T)):
            for r in (ra, rb):
                arc(r, y, y + h, mm)
            flat(ra, rb, y, mm)
            flat(ra, rb, y + h, mm)
        flat(r0 + 0.9, r1 - 0.9, 12.6, S)
        for i in range(n):
            for r, y in ((r0 - 0.3, FLOOR), (r0 - 0.4, 13.65)):
                rail(at(r, i / n), at(r, (i + 1) / n), y)
                k.box(T, (0.55, 1.25, 0.55), (at(r, i / n)[0], y, at(r, i / n)[1]))
            x, z = at(r0 - 0.4, i / n)
            k.ball(T, 0.32, (x, 15.2, z), (1, 1.1, 1), 7, 5)
        # ---- the pavilion where the colonnade meets the museum
        px, pz, h = 25.2, A + e * 33.6, 5.3
        for nx, nz in ((1, 0), (-1, 0), (0, -e)):
            G = facing(px + nx * h, pz + nz * h, nx, nz)
            holes = [b.round(G, 0, low + 5.0, 1.35, 2.4, 0, 0.5, "pane", 0.45, 0.14, 8, 1, bars=2), b.round(G, 0, FLOOR + 0.6, 1.9, 12.2, 0, 1.0, "dark", 0.5, 0.16, 10, 1)]
            b.bands(G, -h, h, low, 17.0, holes, 0, 1.5, 0.5, P, P)
            for i in range(12):
                y = -4.0 + i * 0.85 if i < 11 else 5.0
                for q in (-1, 1):
                    groove(G, q * (h - 1.2), 1.1, y)
            for i in range(9):
                for q in (-1, 1):
                    groove(G, q * (h - 0.9), 0.8, FLOOR + 1.4 + i * 1.0)
            ledge(k, T, G, -h - 0.3, h + 0.3, FLOOR - 0.6, 0.6, 0, 0.4)
            k.box(T, (5.2, 0.3, 1.3), (0, FLOOR + 0.1, 0.6), G)
            for y in (0.4, 1.3):
                k.box(T, (5.2, 0.18, 0.3), (0, FLOOR + y, 1.05), G)
            for i in range(9):
                k.pipe(T, [G(mix(-2.4, 2.4, i / 8), FLOOR + 0.5, 1.05), G(mix(-2.4, 2.4, i / 8), FLOOR + 1.35, 1.05)], 0.11, 4, caps=False)
            for q in (-1, 1):
                k.ball(T, 0.6, G(q * 3.0, 15.4, 0.1), (0.7, 1.3, 0.6), 7, 5)
            cap(G, h, 16.8, 1.3, 1.1, 1.0)
        k.poly(T, *[(px + a * (h + 1.1), 18.1, pz + c * (h + 1.1)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.box(P, (8.6, 1.4, 8.6), (px, 18.1, pz))
        k.box(T, (9.2, 0.35, 9.2), (px, 19.5, pz))
        k.box(m["roof"], (8.8, 2.0, 8.8), (px, 19.85, pz), taper=0.45)
        k.box(T, (3.4, 0.8, 3.4), (px, 21.8, pz))
        k.pipe(m["iron"], [(px, 22.6, pz), (px, 28.5, pz)], [0.07, 0.03], 5)
        for a in (-1, 1):
            for c in (-1, 1):
                k.turned(T, [(0.45, 18.1), (0.45, 18.9), (0.25, 19.0), (0.5, 19.7), (0.1, 20.6)], 7, (px + a * 5.2, 0, pz + c * 5.2), angle=40)
        # ---- the museum: a long body between two wings
        def side(G, w, c, big=False, y0=low):
            """One of its fronts: arches below, a gallery of tall round-headed windows, the great cornice."""
            lower, upper = [], []
            for i in range(c):
                s = mix(-w, w, (i + 0.5) / c)
                g = min(1.35, w / c * 0.52)
                lower.append(b.round(G, s, -5.2, g * 0.85, 2.6, 0, 0.4, "pane", 0.35, 0.1, 6, 1))
                upper.append(b.round(G, s, 7.6, g, 12.2, 0, 0.6, "pane", 0.35, 0.12, 8, 1, bars=1 if big else 0))
            b.bands(G, -w, w, y0, 5.2, lower, 0, 40, 0.5, S, S)
            for i in range(9):
                for q in range(c + 1):
                    s = mix(-w, w, q / c)
                    a, d = max(-w, s - w / c * 0.42), min(w, s + w / c * 0.42)
                    if i % 2 == 0:
                        groove(G, (a + d) / 2, (d - a) / 2, -5.0 + i * 1.05)
            ledge(k, T, G, -w, w, 5.0, 0.7, 0, 0.45)
            b.bands(G, -w, w, 5.6, 16.4, upper, 0, 40, 0.5, P, P)
            ledge(k, T, G, -w, w, 7.0, 0.3, 0, 0.22)
            for q in range(c + 1):
                s = min(w - 0.45, max(-w + 0.45, mix(-w, w, q / c)))
                k.box(T, (0.8, 8.3, 0.3), (s, 7.3, 0.12), G)
                k.box(T, (1.05, 0.7, 0.45), (s, 15.0, 0.15), G)
            cap(G, w, 16.0, 1.6, 1.2, 1.35)

        zi, zo, zw = A + e * 39.3, A + e * 60.0, A + e * 68.0
        boxes = ((6.4, 43.2, zi, zo), (43.2, 56.6, zi, zw), (-5.6, 6.4, zi, zw))
        side(facing(24.8, zi, 0, -e), 18.4, 8)
        side(facing(24.8, zo, 0, e), 18.4, 6)
        mid = (zi + zw) / 2
        hw = abs(zw - zi) / 2
        side(facing(56.6, mid, 1, 0), hw, 6, True)
        side(facing(49.9, zi, 0, -e), 6.7, 3, True)
        side(facing(49.9, zw, 0, e), 6.7, 3)
        side(facing(-5.6, mid, -1, 0), hw, 6)
        side(facing(0.4, zi, 0, -e), 6.0, 2)
        side(facing(0.4, zw, 0, e), 6.0, 2)
        for x, nx in ((43.2, -1), (6.4, 1)):
            wall(k, P, facing(x, (zo + zw) / 2, nx, 0), -4, 4, low, 16.4, 0, 4)
        for a, c, z0, z1 in boxes:
            u, v = sorted((z0, z1))
            k.poly(T, (a, 17.6, u), (c, 17.6, u), (c, 17.6, v), (a, 17.6, v))
            k.box(m["roof"], (c - a - 3, 1.7, v - u - 3), ((a + c) / 2, 17.6, (u + v) / 2), taper=0.7)
        for i in range(9):                                                            # shells and vases along the front's top
            k.turned(T, [(0.35, 17.5), (0.5, 18.2), (0.2, 18.7), (0.05, 19.0)], 6, (57.2, 0, mix(zi, zw, i / 8)), angle=40)
        for i in range(5):
            k.turned(T, [(0.35, 17.5), (0.5, 18.2), (0.2, 18.7), (0.05, 19.0)], 6, (mix(43.6, 56.8, i / 4), 0, zi - e * 0.6), angle=40)
        k.box(T, (1.6, 1.2, 4.4), (56.6, 17.6, mid))
        k.ball(T, 1.5, (56.8, 19.8, mid), (0.5, 1.2, 1.1), 9, 7)
        for q in (-1.4, 1.4):
            statue(k, T, (56.8, 18.6, mid + q), 2.6, 0.0, pose="nude", triangles=240)
    # ---- the pool below the falls, and the water going down its steps to the gates
    ry = -3.0
    pts = [(17.0 + 0.0, -9.0), (21, -12.5), (28, -13.4), (35, -11.5), (39.5, -6.5), (41, 0), (39.5, 6.5), (35, 11.5), (28, 13.4), (21, 12.5), (17, 9.0)]
    k.poly(W, *[(x, ry, A + z) for x, z in pts])
    for o0, o1, y0, y1 in ((0.0, 0.7, ry - 0.5, ry + 0.35),):
        g = lambda o: [(x + (x - 28) / 14 * o, A + z + z / 12 * o) for x, z in pts]  # noqa: E731
        k.grid(T, [[(x, y, z) for x, z in g(o)] for o, y in ((o0, y0), (o0, y1), (o1, y1), (o1, y0 - 5))], angle=30)
    for i in range(9):
        q = rnd.uniform(-1, 1)
        k.ball(m["rock"], rnd.uniform(0.6, 1.4), (rnd.uniform(18, 24), ry + 0.1, A + q * 9), (1.2, 0.8, 1.0), 7, 5, 20)
    x, y, n = 41.5, ry - 0.2, 14
    brown = mat("lc_steps", 0x7A5A42, 0.7)
    for i in range(n):
        a, d = 41.5 + i * 3.4, 41.5 + (i + 1) * 3.4
        ya = -3.2 - i * 0.24
        k.box(brown, (d - a + 0.2, 3.0, 9.0), ((a + d) / 2, ya - 3.0, A))
        k.poly(W, (a, ya + 0.06, A - 4.2), (d, ya + 0.06, A - 4.2), (d, ya + 0.06, A + 4.2), (a, ya + 0.06, A + 4.2))
        k.grid(J, [[(d + v, h, A + z) for z in (-4.2, 0, 4.2)] for v, h in ((-0.05, ya + 0.1), (0.35, ya - 0.2))], angle=60)
        for e in (-1, 1):
            k.box(T, (d - a, 1.0, 1.1), ((a + d) / 2, ya - 0.3, A + e * 5.0))
            k.turned(T, [(0.5, ya + 0.7), (0.62, ya + 1.0), (0.3, ya + 1.2), (0.75, ya + 1.8), (0.65, ya + 1.9), (0.1, ya + 1.7)], 8, (a + 1.7, 0, A + e * 5.0), angle=40)
    # the last basin behind its balustrade on the square, the gate's four piers and their lions
    ye = -7.0
    k.poly(W, (89.5, ye + 0.4, A - 14), (101.5, ye + 0.4, A - 17), (105, ye + 0.4, A - 9), (106, ye + 0.4, A), (105, ye + 0.4, A + 9), (101.5, ye + 0.4, A + 17), (89.5, ye + 0.4, A + 14))
    edge = [(101.5, A - 17.6), (105.4, A - 9.2), (106.6, A), (105.4, A + 9.2), (101.5, A + 17.6)]
    for a, c in zip(edge, edge[1:]):
        l = math.dist(a, c)
        G = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, abs(c[1] - a[1]) / l, -(c[0] - a[0]) / l)
        k.box(S, (l + 0.4, 4.2, 0.9), (0, ye - 3.0, 0), G)
        rail(a, c, ye + 1.2, 1.2, 0.75)
    for q in edge:
        k.box(T, (1.1, 5.4, 1.1), (q[0], ye - 3.0, q[1]))
    for z in (-37.0, -21.5, 21.5, 37.0):
        x = 100.5 if abs(z) < 30 else 104.0
        k.box(S, (4.2, 4.4, 4.2), (x, ye - 3.0, A + z))
        k.box(P, (3.7, 4.2, 3.7), (x, ye + 1.4, A + z))
        for i in range(4):
            k.box(T, (3.8, 0.1, 3.8), (x, ye + 1.9 + i * 0.9, A + z))
        k.box(T, (4.6, 0.6, 4.6), (x, ye + 5.6, A + z))
        k.box(T, (3.4, 1.2, 3.4), (x, ye + 6.2, A + z), taper=0.85)
        lion(k, T, (x, ye + 7.4, A + z), 0.0, 3.6)
    for z0, z1 in ((-35.0, -23.5), (23.5, 35.0), (-19.4, -17.8), (17.8, 19.4)):         # iron gates and railings
        n = max(2, round((z1 - z0) / 0.45))
        xa, xb = (104.0, 100.5) if z0 < -30 else (100.5, 104.0) if z0 > 20 else (100.8, 101.4) if z0 < 0 else (101.4, 100.8)
        if abs(z0) > 21 and abs(z1) > 23:
            half = [(0, 0.24), (0.76, 1)]                                             # ( The gates stand open. )
        else:
            half = [(0, 1)]
        for t0, t1 in half:
            for i in range(round(n * (t1 - t0)) + 1):
                t = mix(t0, t1, i / max(1, round(n * (t1 - t0))))
                x, z = mix(xa, xb, t), A + mix(z0, z1, t)
                k.pipe(m["iron"], [(x, ye - 1.0, z), (x, ye + 4.0, z)], [0.05, 0.02], 4, caps=False)
            for y in (ye + 0.6, ye + 3.4):
                k.pipe(m["iron"], [(mix(xa, xb, t0), y, A + mix(z0, z1, t0)), (mix(xa, xb, t1), y, A + mix(z0, z1, t1))], 0.06, 4)
    return b.node("palais-longchamp", 12.0)


BUILD = {"notre-dame-de-la-garde": garde, "la-major": major, "fort-saint-jean": saint_jean, "palais-longchamp": longchamp}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1864)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

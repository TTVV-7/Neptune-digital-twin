"""Matera for City Drive, as europe.py: the cathedral and its bell tower, St Francis of Assisi, the rock church of the Idris on its crag,
St Peter Caveoso under it, and Tramontano's unfinished castle with its three round towers.
  python europe_matera.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_kotor import Kotor  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import facing, rose  # noqa: E402


def paints():
    # the pale honey tufa of the Sassi, its weathered and shaded blocks, and the rock it was cut from
    return {
        "lime": mat("ma_tufa", 0xD8C49A, 0.95), "lime2": mat("ma_trim", 0xE6D5AC, 0.92), "lime3": mat("ma_old", 0xC4AE84, 0.96), "old": mat("ma_old2", 0xAC9770, 0.97), "old2": mat("ma_shade", 0x8F7D5E, 0.97),
        "rock": mat("ma_rock", 0xB6A27C, 0.98), "rock2": mat("ma_rock2", 0x97855F, 0.98), "rock3": mat("ma_rock3", 0x76694E, 0.98), "moss": mat("ma_scrub", 0x6E7440, 0.98),
        "tile": mat("ma_tile", 0xB29063, 0.93), "tile2": mat("ma_tile2", 0x9E7F55, 0.93), "wood": mat("ma_wood", 0x5A3A26, 0.85), "dark": mat("ma_dark", 0x1E1A14, 0.95), "glass": mat("ma_glass", 0x5E8A93, 0.4, 0.2),
        "iron": mat("ma_iron", 0x2B2B2D, 0.6, 0.4), "lead": mat("ma_lead", 0x59636C, 0.6, 0.2),
    }


class Matera(Kotor):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["lime"], self.m["lime2"]

    def door(self, F, s, w, h, d=0.0, rings=3, y0=0.0):
        """A round-headed doorway with mouldings one inside another."""
        half, spring = w / 2, y0 + h - w / 2
        for i in range(rings, 0, -1):
            self.arch("lime2" if i % 2 else "lime3", F, s, y0, half + 0.28 * i, spring, d + 0.04 + 0.03 * (rings - i), 10)
        self.arch("wood", F, s, y0, half, spring, d + 0.18, 10)
        self.rect("dark", F, s - 0.03, s + 0.03, y0, spring, d + 0.2)

    def blind(self, F, s0, s1, y0, y1, n, d=0.0):
        """A row of little shallow arches on thin pilasters."""
        w = (s1 - s0) / n
        for i in range(n + 1):
            self.k.box(self.m["lime2"], (0.24, y1 - y0 - w / 2, 0.16), (s0 + i * w, y0, d + 0.08), F)
        for i in range(n):
            self.ring("lime2", F, s0 + (i + 0.5) * w, w / 2 - 0.14, y1 - w / 2, 0.22, d, d + 0.16, 7)

    def merlons(self, cx, cz, r, y, n, w=1.3, h=1.3, m="lime"):
        for i in range(n):
            a = TAU * i / n
            F = facing(cx + math.cos(a) * r, cz + math.sin(a) * r, math.cos(a), math.sin(a))
            self.k.box(self.m[m], (w, h, 0.5), (0, y, -0.25), F)

    def lump(self, cx, cz, rx, rz, h, y0, seed, n=30, rows=12, rough=0.2):
        """A weathered crag: rings of rock drawn in as they rise, knocked about, in three shades."""
        rnd = random.Random(seed)
        noise = [[rnd.uniform(-1, 1) for _ in range(n)] for _ in range(rows)]
        grid = []
        for j in range(rows):
            t = j / (rows - 1)
            r = 1.0 - 0.72 * t ** 2.2
            row = []
            for i in range(n):
                a = TAU * i / n
                q = r * (1 + rough * noise[j][i] + 0.14 * math.sin(3 * a + seed + j * 0.3) + 0.08 * math.sin(7 * a + j))
                y = mix(y0, h, t) + (rnd.uniform(-0.6, 0.6) if 0 < j < rows - 1 else 0)
                row.append((cx + math.cos(a) * rx * q, y, cz + math.sin(a) * rz * q))
            grid.append(row)
        sets = {}
        for j in range(rows - 1):
            for i in range(n):
                i2 = (i + 1) % n
                a, b, c, d = grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]
                for tri in ((a, b, c), (a, c, d)):
                    v = rnd.random() + noise[j][i] * 0.4
                    sets.setdefault("rock3" if v < 0.12 else "rock2" if v < 0.42 else "rock", []).append(tri)
        top = grid[-1]
        mid = (cx, h + 0.5, cz)
        for i in range(n):
            sets.setdefault("rock", []).append((top[i], top[(i + 1) % n], mid))
        for mm, tris in sets.items():
            seen = {}
            faces = [tuple(seen.setdefault(p, len(seen)) for p in t) for t in tris]
            self.k.add(self.m[mm], list(seen), faces, 30)
        for _ in range(26):                                                                # scrub in the cracks
            j, i = rnd.randrange(4, rows), rnd.randrange(n)
            x, y, z = grid[j][i]
            self.k.ball(self.m["moss"], rnd.uniform(0.3, 0.7), (x, y, z), (1, 0.6, 1), 6, 4)


# ------------------------------------------------------------------------ the cathedral: an Apulian front with its rose, arcaded flanks, the tall bell tower
def cathedral():
    # heading 90: x east, z south; 0 = 42.666807-ish middle of the mapped outline ( 40.666807, 16.611332 ); the front is at x = -23.
    b = Matera()
    k, m = b.k, b.m
    BASE, F0, X1, N, A = -5.0, -23.0, 23.0, 5.6, 11.0
    rnd = random.Random(1270)

    # ---- the west front: a high gable for the nave, half gables for the aisles
    W = facing(F0, 0, -1, 0)
    wall(k, b.W, W, -A, A, BASE, 10.0, 0, 3.0)
    wall(k, b.W, W, -N, N, 10.0, 16.0, 0, 3.0)
    k.poly(b.W, W(-N, 16.0, 0), W(N, 16.0, 0), W(0, 19.6, 0))
    for e in (-1, 1):
        k.poly(b.W, W(e * N, 10.0, 0), W(e * A, 10.0, 0), W(e * N, 12.8, 0))
        b.bar(W, (e * (N + 0.25), 16.0), (0, 19.9), 0.35, 0.35, b.Q)
        b.bar(W, (e * (A + 0.2), 10.0), (e * N, 13.0), 0.35, 0.35, b.Q)
    for s in (-A, -N, N, A):
        k.box(b.Q, (0.7, 10.0 - BASE if abs(s) > N else 16.0 - BASE, 0.4), (s, BASE, 0.1), W)
    b.door(W, 0, 2.6, 5.0, 0.0, 4)
    k.poly(b.Q, W(-2.4, 5.9, 0.2), W(2.4, 5.9, 0.2), W(0, 7.8, 0.2))
    for s in (-8.3, 8.3):
        b.door(W, s, 1.5, 3.2, 0.0, 2)
        b.arched(W, s, 5.2, 0.5, 6.4)
    rose(k, W, m["lime2"], m["dark"], 2.0, 12.8, 0.02, 14, 28)
    k.box(b.Q, (2 * A + 0.6, 0.3, 0.45), (0, 9.4, 0.08), W)
    b.blind(W, -N + 0.4, N - 0.4, 14.4, 15.8, 9, 0.02)
    b.cross(m["iron"], F0, 19.8, 0, 1.6)
    for s in (-3.4, 3.4):
        b.arched(W, s, 8.0, 0.35, 8.9)

    # ---- the nave walls with their clerestory, and the roof over it
    for z, sg in ((-N, -1), (N, 1)):
        F = facing((F0 + 8.0) / 2, z, 0, sg)
        h = (8.0 - F0) / 2
        wall(k, b.W, F, -h, h, 9.0, 16.0, 0, 4.0)
        for i in range(6):
            b.arched(F, -h + 2 * h * (i + 0.5) / 6, 12.6, 0.55, 14.0, sill=True)
        b.blind(F, -h, h, 15.0, 15.9, 30, 0.02)
        k.box(b.Q, (2 * h, 0.25, 0.4), (0, 16.0, 0.05), F)
    b.gable_roof(F0, 8.0, -N, N, 16.0, 19.4, "x", "tile", 0.3)

    # ---- the aisles: a blind arcade along each, and on the south the two carved doors onto the square
    for z, sg in ((-A, -1), (A, 1)):
        F = facing((F0 + 8.0) / 2, z, 0, sg)
        h = (8.0 - F0) / 2
        wall(k, b.W, F, -h, h, BASE, 10.0, 0, 4.0)
        b.blind(F, -h + 0.3, h - 0.3, 0.0, 8.4, 9, 0.02)
        b.bosses(F, -h, h, 0, 9.6, 130, rnd, ("lime3", "lime2", "old"), 0.4, 0.0, 0.02)
        k.box(b.Q, (2 * h, 0.3, 0.45), (0, 9.8, 0.08), F)
        k.grid(m["tile"], [[(mix(F0, 8.0, i / 8), 10.0, sg * (A + 0.3)) for i in range(9)], [(mix(F0, 8.0, i / 8), 12.2, sg * N) for i in range(9)]], angle=10)
        if sg > 0:
            for x in (-12.0, -0.5):                                                        # ( s = -( x - mid ) on the south side )
                s = x - (F0 + 8.0) / 2
                b.door(F, s if sg < 0 else -s, 2.2, 4.6, 0.2, 4)
                for e in (-1, 1):                                                          # a lion each side
                    ls = (-s) + e * 2.3
                    k.box(b.Q, (0.7, 1.6, 0.7), (ls, 0, 0.55), F)
                    k.ball(m["lime3"], 0.42, F(ls, 1.9, 0.55), (1.2, 0.9, 1.0), 8, 6)
                    k.ball(m["lime3"], 0.26, F(ls, 2.25, 0.85), segs=8, rings=6)
                b.arched(F, -s, 6.0, 0.45, 6.9)
        k.poly(b.W, (F0, 10.0, sg * A), (F0, 10.0, sg * N), (F0, 12.2, sg * N))

    # ---- the transept and the east end
    for z, sg in ((-A, -1), (A, 1)):
        F = facing(12.0, z, 0, sg)
        wall(k, b.W, F, -4.0, 4.0, BASE, 15.0, 0, 3.0)
        k.poly(b.W, F(-4.0, 15.0, 0), F(4.0, 15.0, 0), F(0, 17.4, 0))
        rose(k, F, m["lime2"], m["dark"], 0.9, 12.6, 0.02, 10, 20)
        b.arched(F, 0, 5.0, 0.6, 7.4)
        b.blind(F, -3.7, 3.7, 8.6, 10.0, 7, 0.02)
    for x, nx in ((8.0, -1), (16.0, 1)):
        F = facing(x, 0, nx, 0)
        wall(k, b.W, F, -A, A, BASE if nx > 0 else 10.0, 15.0, 0, 3.0)
    b.gable_roof(8.0, 16.0, -A, A, 15.0, 17.4, "z", "tile", 0.3)
    E = facing(X1, 0, 1, 0)
    wall(k, b.W, E, -N, N, BASE, 13.0, 0, 3.0)
    for z, sg in ((-N, -1), (N, 1)):
        F = facing(19.5, z, 0, sg)
        wall(k, b.W, F, -3.5, 3.5, BASE, 13.0, 0, 3.0)
        b.arched(F, 0, 6.0, 0.5, 8.4)
    b.gable_roof(16.0, X1, -N, N, 13.0, 15.6, "x", "tile", 0.3)
    rose(k, E, m["lime2"], m["dark"], 1.3, 9.5, 0.02, 12, 24)

    # ---- the bell tower, at the north-west behind the front: a plain shaft, three belfry storeys, a little pyramid, 52 m
    cx, cz, hf = -11.0, -8.2, 3.4
    faces = [facing(cx - hf, cz, -1, 0), facing(cx + hf, cz, 1, 0), facing(cx, cz - hf, 0, -1), facing(cx, cz + hf, 0, 1)]
    cube(k, b.W, cx - hf, cx + hf, cz - hf, cz + hf, 9.0, 27.0, 3.0, False)
    for F in faces:
        k.box(b.Q, (2 * hf + 0.6, 0.55, 0.6), (0, 27.0, 0.02), F)
        b.blind(F, -hf + 0.2, hf - 0.2, 25.4, 26.9, 8, 0.02)
        b.arched(F, 0, 20.0, 0.4, 21.6)
    y = 27.5
    for i, (half, tall) in enumerate(((3.1, 7.4), (2.75, 6.8))):
        cube(k, b.W, cx - half, cx + half, cz - half, cz + half, y, y + tall, 3.0, False)
        for F in (facing(cx - half, cz, -1, 0), facing(cx + half, cz, 1, 0), facing(cx, cz - half, 0, -1), facing(cx, cz + half, 0, 1)):
            for e in (-0.75, 0.75):
                b.arched(F, e, y + 1.6, 0.55, y + tall - 2.0, sill=False)
            k.column(m["lime2"], F, 0, 0.18, y + 1.5, y + tall - 2.0, 0.12, 8)
            k.box(b.Q, (2 * half + 0.6, 0.45, 0.6), (0, y + tall, 0.02), F)
            b.blind(F, -half + 0.2, half - 0.2, y + tall - 1.2, y + tall - 0.1, 7, 0.02)
        y += tall + 0.45
    half = 2.2
    cube(k, b.W, cx - half, cx + half, cz - half, cz + half, y, y + 3.6, 2.0)
    for F in (facing(cx - half, cz, -1, 0), facing(cx + half, cz, 1, 0), facing(cx, cz - half, 0, -1), facing(cx, cz + half, 0, 1)):
        b.arched(F, 0, y + 0.9, 0.45, y + 2.1)
        k.box(b.Q, (2 * half + 0.5, 0.35, 0.55), (0, y + 3.6, 0.02), F)
    b.pyramid(cx, cz, half + 0.2, y + 3.9, y + 6.6, "lime3", True)
    b.cross(m["iron"], cx, y + 6.8, cz, 1.4)
    return b.node("cathedral-matera", 7.0)


# ------------------------------------------------------------------------ St Francis: a baroque front in two storeys, swags, niches and a curling top
def san_francesco():
    # heading 13.5: x north-north-east, z right; 0 = 40.665516, 16.609311; the front looks south from x = -18.
    b = Matera()
    k, m = b.k, b.m
    F0, BASE, H = -18.0, -3.0, 10.0
    rnd = random.Random(1218)
    W = facing(F0, 0, -1, 0)
    wall(k, b.W, W, -10.0, 10.0, BASE, 12.5, 0, 3.0)
    for s in (-9.6, -6.2, -3.3, 3.3, 6.2, 9.6):                                              # pilasters and their capitals
        k.box(b.Q, (0.65, 11.0, 0.45), (s, 0.6, 0.12), W)
        k.box(m["lime3"], (0.95, 0.5, 0.6), (s, 11.6, 0.15), W)
    for y, h in ((0.0, 0.8), (12.1, 0.7), (12.9, 0.35)):
        k.box(b.Q, (20.8, h, 0.75 if y > 1 else 0.6), (0, y, 0.12), W)
    b.door(W, 0, 2.6, 5.2, 0.05, 3)
    k.poly(b.Q, W(-2.4, 6.0, 0.35), W(-0.7, 6.0, 0.35), W(-1.0, 7.3, 0.35))
    k.poly(b.Q, W(2.4, 6.0, 0.35), W(0.7, 6.0, 0.35), W(1.0, 7.3, 0.35))
    b.arched(W, 0, 7.8, 0.9, 10.4, back="glass")
    for s in (-4.8, 4.8):
        b.shut(W, s, 7.6, 1.1, 1.7, 0.0, True)
        k.poly(b.Q, W(s - 0.9, 9.8, 0.2), W(s + 0.9, 9.8, 0.2), W(s, 10.5, 0.2))
    for s in (-7.9, 7.9):
        b.shut(W, s, 3.4, 0.9, 1.5, 0.0, True)
    # the upper storey, narrower, with its niche and the saint, and volutes running down to the corners
    wall(k, b.W, W, -5.6, 5.6, 12.5, 19.5, 0.05, 2.0)
    for s in (-5.2, -2.6, 2.6, 5.2):
        k.box(b.Q, (0.55, 5.8, 0.4), (s, 13.2, 0.18), W)
    k.box(b.Q, (12.0, 0.55, 0.65), (0, 19.0, 0.18), W)
    b.arch("lime2", W, 0, 14.0, 1.25, 16.6, 0.2, 10)
    b.arch("old2", W, 0, 14.3, 0.95, 16.6, 0.28, 10)
    k.turned(m["lime3"], [(0.45, 0), (0.4, 0.9), (0.28, 1.5), (0.2, 1.75), (0.24, 1.95), (0.1, 2.15)], 9, W(0, 14.45, 0.55), angle=40)
    for e in (-1, 1):
        rows = [(e * 9.7, 12.9), (e * 8.6, 13.4), (e * 7.2, 14.4), (e * 6.3, 16.0), (e * 5.6, 17.6)]
        k.poly(b.W, *[W(s, y, 0.0) for s, y in rows], W(e * 5.6, 12.9, 0.0))
        for p, q in zip(rows, rows[1:]):
            b.bar(W, p, q, 0.35, 0.45, b.Q)
        k.ball(b.Q, 0.55, W(e * 9.3, 13.4, 0.35), segs=10, rings=7)
        for s in (e * 9.6, e * 5.3):                                                        # statues and urns on the cornices
            y = 13.2 if abs(s) > 8 else 19.5
            k.turned(m["lime3"], [(0.3, 0), (0.18, 0.5), (0.34, 0.9), (0.2, 1.4), (0.24, 1.7), (0.08, 2.0)], 9, W(s, y, 0.25), angle=40)
    # the curved crest
    crest = [(-5.6, 19.5), (-3.8, 20.2), (-2.4, 21.6), (-1.2, 22.7), (0, 23.0), (1.2, 22.7), (2.4, 21.6), (3.8, 20.2), (5.6, 19.5)]
    k.poly(b.W, *[W(s, y, 0.05) for s, y in crest])
    for p, q in zip(crest, crest[1:]):
        b.bar(W, p, q, 0.34, 0.45, b.Q)
    rose(k, W, m["lime2"], m["dark"], 0.7, 20.9, 0.1, 8, 16)
    b.cross(m["iron"], F0, 23.1, 0, 1.5)
    # steps up to the door
    for i in range(4):
        k.box(b.Q, (10.0 - i * 0.8, 0.22, 1.2), (0, -0.55 + i * 0.22, 1.9 - i * 0.45), W)

    # ---- the body behind, plainer
    for z, sg in ((-8.6, -1), (8.6, 1)):
        F = facing(0, z, 0, sg)
        wall(k, b.W, F, -18.0, 18.0, BASE, H + 1.0, 0, 4.0)
        b.bosses(F, -17.5, 17.5, 0, H, 140, rnd, ("lime3", "lime2", "old"), 0.4, 0.0, 0.02)
        for i in range(5):
            b.arched(F, -14 + i * 7.0, 6.0, 0.6, 8.0)
        k.box(b.Q, (36.2, 0.35, 0.5), (0, H + 0.95, 0.06), F)
    E = facing(18.0, 0, 1, 0)
    wall(k, b.W, E, -8.6, 8.6, BASE, H + 1.0, 0, 3.0)
    b.gable_roof(F0 + 0.4, 18.0, -8.6, 8.6, H + 1.1, 15.8, "x", "tile", 0.3)
    return b.node("san-francesco-matera", 7.0)


# ------------------------------------------------------------------------ the Idris: a small church front set into a great bare rock, an iron cross on top
def idris():
    # heading 82: x east, z south; 0 = 40.664079, 16.612090; the front looks west from x = -7.
    b = Matera()
    k, m = b.k, b.m
    b.lump(5.0, 0.0, 12.0, 11.0, 14.0, -9.0, 4, 32, 13)
    b.lump(10.0, -6.0, 6.0, 5.0, 10.0, -9.0, 9, 20, 9)
    b.lump(1.0, 7.5, 5.0, 4.0, 7.0, -9.0, 15, 18, 8)
    W = facing(-7.2, -0.5, -1, 0)
    wall(k, b.W, W, -3.6, 3.6, -5.0, 5.4, 0, 2.0)
    k.poly(b.W, W(-3.6, 5.4, 0), W(3.6, 5.4, 0), W(1.4, 7.0, 0), W(-1.4, 7.0, 0))
    b.bar(W, (-3.7, 5.4), (-1.4, 7.05), 0.3, 0.3, b.Q)
    b.bar(W, (-1.4, 7.05), (1.4, 7.05), 0.3, 0.3, b.Q)
    b.bar(W, (1.4, 7.05), (3.7, 5.4), 0.3, 0.3, b.Q)
    b.door(W, 0, 1.4, 2.8, 0.0, 2)
    b.arched(W, 0, 4.0, 0.32, 4.7)
    b.arched(W, -2.3, 2.2, 0.22, 2.8, sill=False)
    for sg in (-1, 1):
        F = facing(-4.8, -0.5 + sg * 3.6, 0, sg)
        wall(k, b.W, F, -2.4, 2.4, -5.0, 5.4, 0, 2.0)
    k.box(b.W, (4.8, 0.3, 7.2), (-4.8, 5.3, -0.5))
    # a bell gable at one corner, and the cross at the crest
    for z in (-2.6, -1.2):
        k.box(b.W, (0.5, 2.0, 0.4), (-6.9, 6.8, z))
    k.box(b.Q, (0.6, 0.35, 2.0), (-6.9, 8.8, -1.9))
    k.ball(m["iron"], 0.32, (-6.9, 8.1, -1.9), (1, 1.1, 1), 8, 6)
    b.cross(m["iron"], 4.0, 14.2, 1.0, 3.4, "z")
    for i in range(9):                                                                    # the steps up to the door
        k.box(b.Q, (0.55, 0.22, 3.6), (-12.0 + i * 0.5, -2.2 + i * 0.22, -0.5))
    return b.node("idris-matera", 8.0)


# ------------------------------------------------------------------------ St Peter Caveoso: a flat-fronted church with three doors and a tall tower beside it
def caveoso():
    # heading 107.5: x east-south-east, z right; 0 = 40.664343, 16.612696; the front looks west from x = -16.
    b = Matera()
    k, m = b.k, b.m
    F0, BASE, H = -16.0, -5.0, 10.0
    rnd = random.Random(1218)
    W = facing(F0, 0, -1, 0)
    wall(k, b.W, W, -8.0, 8.0, BASE, H, 0, 3.0)
    for s in (-7.6, -3.0, 3.0, 7.6):
        k.box(b.Q, (0.6, H, 0.35), (s, 0, 0.1), W)
    k.box(b.Q, (16.8, 0.45, 0.65), (0, H - 0.1, 0.15), W)
    b.door(W, 0, 2.0, 3.9, 0.02, 3)
    for s in (-5.3, 5.3):
        b.door(W, s, 1.3, 2.9, 0.02, 2)
        b.arched(W, s, 4.6, 0.55, 5.8)
    rose(k, W, m["lime2"], m["dark"], 1.0, 7.2, 0.02, 10, 20)
    crest = [(-8.2, H + 0.3), (-4.0, H + 0.9), (-2.6, H + 2.4), (0, H + 3.2), (2.6, H + 2.4), (4.0, H + 0.9), (8.2, H + 0.3)]
    k.poly(b.W, *[W(s, y, 0.02) for s, y in crest])
    for p, q in zip(crest, crest[1:]):
        b.bar(W, p, q, 0.32, 0.4, b.Q)
    b.arched(W, 0, H + 0.8, 0.45, H + 1.7)
    b.cross(m["iron"], F0, H + 3.3, 0, 1.4)
    for z, sg in ((-8.0, -1), (8.0, 1)):
        F = facing(0, z, 0, sg)
        wall(k, b.W, F, -16.0, 16.0, BASE, H, 0, 4.0)
        b.bosses(F, -15.5, 15.5, 0, H - 0.6, 90, rnd, ("lime3", "lime2", "old"), 0.4, 0.0, 0.02)
        for i in range(4):
            b.arched(F, -11.0 + i * 7.3, 5.2, 0.55, 6.9)
    wall(k, b.W, facing(16.0, 0, 1, 0), -8.0, 8.0, BASE, H, 0, 3.0)
    b.gable_roof(F0 + 0.4, 16.0, -8.0, 8.0, H, 12.8, "x", "tile", 0.3)
    # the tower, south of the front
    cx, cz, hf = -13.6, 10.6, 2.6
    cube(k, b.W, cx - hf, cx + hf, cz - hf, cz + hf, BASE, 15.0, 3.0, False)
    faces = lambda h: (facing(cx - h, cz, -1, 0), facing(cx + h, cz, 1, 0), facing(cx, cz - h, 0, -1), facing(cx, cz + h, 0, 1))  # noqa: E731
    for F in faces(hf):
        k.box(b.Q, (2 * hf + 0.5, 0.45, 0.55), (0, 15.0, 0.02), F)
        b.arched(F, 0, 9.0, 0.4, 10.4)
    y = 15.4
    for half, tall in ((2.35, 5.4), (2.0, 4.6)):
        cube(k, b.W, cx - half, cx + half, cz - half, cz + half, y, y + tall, 3.0, False)
        for F in faces(half):
            b.arched(F, 0, y + 1.0, 0.75, y + tall - 1.6, sill=False)
            k.box(b.Q, (2 * half + 0.6, 0.4, 0.55), (0, y + tall, 0.02), F)
            for e in (-half + 0.25, half - 0.25):
                k.box(b.Q, (0.35, tall, 0.2), (e, y, 0.08), F)
        y += tall + 0.4
    b.cupola(cx, cz, y, 1.7, 2.4, "lime3", 12, 0.12)
    return b.node("caveoso-matera", 7.0)


# ------------------------------------------------------------------------ Tramontano's castle: a great round tower between two lesser ones, never finished
def tramontano():
    # heading 154.5: x south-south-east, z right ( west ); 0 = 40.663910, 16.605907; the town is at -z.
    b = Matera()
    k, m = b.k, b.m
    rnd = random.Random(1501)
    BASE = -4.0
    for cx, r, h, n in ((0.0, 8.6, 21.0, 20), (-24.0, 6.4, 15.0, 16), (24.0, 6.4, 15.0, 16)):
        O = (cx, 0, 0)  # noqa: E741
        k.turned(b.W, [(r + 0.9, BASE), (r + 0.1, 3.0), (r, h - 1.6), (r + 0.55, h - 1.0), (r + 0.55, h), (r - 0.6, h), (r - 0.6, h - 0.8)], 40, O, angle=30)
        k.turned(m["lime3"], [(r + 0.25, 3.0), (r + 0.5, 3.3), (r + 0.1, 3.6)], 40, O, angle=30)
        k.poly(m["old"], *[(cx + math.cos(TAU * i / 24) * (r - 0.6), h - 0.8, math.sin(TAU * i / 24) * (r - 0.6)) for i in range(24)])
        for i in range(n):                                                                 # the little brackets under the parapet
            a = TAU * i / n
            F = facing(cx + math.cos(a) * (r - 0.05), math.sin(a) * (r - 0.05), math.cos(a), math.sin(a))
            k.box(m["lime2"], (0.5, 0.9, 0.55), (0, h - 1.9, 0.25), F)
        b.merlons(cx, 0, r + 0.55, h, n, TAU * (r + 0.5) / n * 0.55, 1.2)
        for a in (-math.pi / 2, -math.pi * 0.78, -math.pi * 0.22, math.pi / 2):            # slits and windows
            F = facing(cx + math.cos(a) * (r + 0.06), math.sin(a) * (r + 0.06), math.cos(a), math.sin(a))
            b.arched(F, 0, h * 0.55, 0.4, h * 0.55 + 1.2, sill=True)
            b.arched(F, 0, h * 0.25, 0.18, h * 0.25 + 0.7, sill=False)
        for _ in range(110):
            a, y = rnd.uniform(0, TAU), rnd.uniform(0.4, h - 3.0)
            F = facing(cx + math.cos(a) * (r + 0.05), math.sin(a) * (r + 0.05), math.cos(a), math.sin(a))
            k.box(m[rnd.choice(("lime3", "lime2", "old"))], (rnd.uniform(0.5, 1.0), 0.36, 0.1), (0, y, 0), F)
    for x0, x1 in ((-18.0, -8.2), (8.2, 18.0)):                                              # the curtain walls between them
        for z, sg in ((-2.6, -1), (2.6, 1)):
            F = facing((x0 + x1) / 2, z, 0, sg)
            h = (x1 - x0) / 2
            wall(k, b.W, F, -h, h, BASE, 10.0, 0, 2.5)
            b.bosses(F, -h, h, 0, 9.4, 45, rnd, ("lime3", "lime2", "old"), 0.4, 0.0, 0.03)
            k.box(b.Q, (2 * h, 0.3, 0.4), (0, 9.9, 0.05), F)
            for i in range(int(2 * h / 2.2)):
                k.box(b.W, (1.2, 1.1, 0.5), (-h + 1.1 + i * 2.2, 10.0, -0.25), F)
        k.poly(m["old"], (x0, 10.0, -2.6), (x1, 10.0, -2.6), (x1, 10.0, 2.6), (x0, 10.0, 2.6))
    return b.node("tramontano-matera", 8.0)


BUILD = {"cathedral-matera": cathedral, "san-francesco-matera": san_francesco, "idris-matera": idris, "caveoso-matera": caveoso, "tramontano-matera": tramontano}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

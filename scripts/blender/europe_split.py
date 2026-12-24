"""Split for City Drive, as europe.py: the emperor's tomb with the cathedral's bell tower, the Peristyle, the red arcades of Republic Square, the Franciscans' church.
  python europe_split.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from europe_heidelberg import Heidelberg  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, rose, statue  # noqa: E402

ROUND = ((1, 0), (0, 1), (-1, 0), (0, -1))


def paints():
    return {
        "brac": mat("sp_stone", 0xDDD1B9, 0.92), "brac2": mat("sp_quoin", 0xE8DEC9, 0.9), "brac3": mat("sp_wall", 0xC9BC9F, 0.94), "old": mat("sp_old", 0xD3C6AC, 0.94), "old2": mat("sp_trim", 0xDFD4BD, 0.92),
        "worn": mat("sp_rubble", 0xA79A83, 0.97), "worn2": mat("sp_rubble2", 0x8F836F, 0.98), "gran": mat("sp_granite", 0x8D8A88, 0.6), "pinkg": mat("sp_granite2", 0xA98B80, 0.6), "vein": mat("sp_marble", 0xCFC9BD, 0.5),
        "otile": mat("sp_tile", 0xB9674A, 0.9), "spire": mat("sp_lead", 0xCFC8B8, 0.85), "cobble": mat("sp_paving", 0xD6CDBD, 0.7), "sphinx": mat("sp_sphinx", 0x34322F, 0.45),
        "rosy": mat("sp_wash", 0xCF4E4A, 0.88), "rosy2": mat("sp_wash2", 0xB9443F, 0.9), "white": mat("sp_white", 0xEFE6D5, 0.86), "inside": mat("sp_cream", 0xC9CDBB, 0.9), "shut": mat("sp_shutter", 0x1F7A55, 0.7), "shut2": mat("sp_shutter2", 0x17563E, 0.75),
        "cream": mat("sp_front", 0xE9DDC4, 0.9), "clock": mat("sp_clock", 0x7FA9A2, 0.6), "dome": mat("sp_dome", 0xC59A78, 0.8), "wood": mat("sp_wood", 0x4B3A2E, 0.85), "flagr": mat("sp_awn0", 0xC5323A, 0.85), "flagb": mat("sp_awn1", 0x2C4E93, 0.85),
    }


class Split(Heidelberg):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m["brac"], self.m["brac2"]

    # ---- a Romanesque tower's parts
    def teeth(self, F, s0, s1, y, h=0.22, w=0.24, d=0.0, out=0.2, m=None):
        """A row of dentils under a cornice."""
        n = max(1, round((s1 - s0) / (w * 2)))
        for i in range(n):
            self.k.box(m or self.Q, (w, h, out), (mix(s0, s1, (i + 0.5) / n), y, d + out / 2), F)

    def shaft(self, F, s, y0, y1, r, d, m=None, sides=7):
        p = F(s, 0, d)
        self.k.turned(m or self.Q, [(r * 1.5, y0), (r * 1.4, y0 + r * 0.9), (r, y0 + r * 1.3), (r * 0.92, y1 - r * 2.6), (r * 1.5, y1 - r * 0.5), (r * 1.5, y1)], sides, (p[0], 0, p[2]), angle=40)

    def twin(self, F, s, sill, spring, r, t, top, w0, w1, W=None):
        """Two round-headed lights on a slim column, open right through a wall t thick; it fills the wall from w0 to w1, sill to top."""
        k, W, Q = self.k, W or self.W, self.Q
        c = r + 0.13
        for a, e in ((w0, -1), (w1, 1)):
            j = s + e * (c + r)
            w = abs(a - j)
            if w > 0.02:
                k.box(W, (w, spring - sill, t), ((a + j) / 2, sill, -t / 2), F)
        k.arch(W, F, w0, s, spring, top, s - c, r, spring, None, t, 6, None, None, True, Q)
        k.arch(W, F, s, w1, spring, top, s + c, r, spring, None, t, 6, None, None, True, Q)
        self.shaft(F, s, sill, spring, 0.15, -t / 2)
        k.box(Q, (0.36, 0.2, t), (s, spring - 0.12, -t / 2), F)
        k.box(Q, (2 * (c + r) + 0.2, 0.14, 0.3), (s, sill - 0.14, 0.02), F)
        self.ring(Q, F, s, c + r + 0.12, spring, 0.2, 0.0, 0.16, 9)

    def frieze(self, F, s0, s1, y, n, high=1.0, back="brac3"):
        """Little arches on little columns, blind."""
        k, Q = self.k, self.Q
        w = (s1 - s0) / n
        r = w / 2 - 0.07
        self.rect(back, F, s0, s1, y, y + high + r * 0.6, 0.015)
        for i in range(n):
            c = s0 + w * (i + 0.5)
            self.ring(Q, F, c, r, y + high - 0.1, 0.09, 0.0, 0.2, 5)
        for i in range(n + 1):
            k.box(Q, (0.13, high - 0.1, 0.2), (s0 + w * i, y, 0.1), F)

    def cornice_(self, x, z, h, y, out=0.5, m=None, teeth=True, turn=0):
        """Mouldings round a square tower, their dentils under them."""
        k = self.k
        k.band(m or self.Q, [(x - h, z - h), (x + h, z - h), (x + h, z + h), (x - h, z + h)], [(0.0, y - 0.55), (out * 0.4, y - 0.42), (out * 0.45, y - 0.2), (out, y - 0.05), (out, y + 0.14), (0.0, y + 0.3)])
        if teeth:
            for nx, nz in ROUND:
                self.teeth(facing(x + nx * h, z + nz * h, nx, nz), -h, h, y - 0.42, 0.24, 0.24, 0.0, 0.34)

    def corinthian(self, x, z, y0, y1, r, m, sides=12, cap=None, F=None):
        """An old column: Attic foot, plain shaft of granite, white leafy capital."""
        k, C = self.k, cap or self.m["old2"]
        h = r * 2.3
        k.box(C, (r * 2.9, r * 0.45, r * 2.9), (x, y0, z), F)
        P = F(x, 0, z) if F else (x, 0, z)
        k.turned(C, [(r * 1.4, y0 + r * 0.45), (r * 1.42, y0 + r * 0.75), (r * 1.12, y0 + r * 1.0)], sides, P, angle=40)
        k.turned(m, [(r * 1.04, y0 + r), (r, mix(y0, y1, 0.35)), (r * 0.87, y1 - h)], sides, P, angle=40)
        k.turned(C, [(r * 0.98, y1 - h), (r * 1.2, y1 - h * 0.78), (r * 1.02, y1 - h * 0.66), (r * 1.32, y1 - h * 0.42), (r * 1.1, y1 - h * 0.34), (r * 1.5, y1 - r * 0.4)], sides, P, angle=25)
        k.box(C, (r * 3.0, r * 0.4, r * 3.0), (x, y1 - r * 0.4, z), F)


def octagon(x, z, a):
    """Corners of an octagon whose sides are a from its middle, one side square to +x."""
    r = a / math.cos(math.pi / 8)
    return [(x + r * math.cos(math.pi / 8 + math.pi / 4 * i), z + r * math.sin(math.pi / 8 + math.pi / 4 * i)) for i in range(8)]


def sides8(x, z, a):
    """Its eight walls' frames, and half how long each is."""
    h = a * math.tan(math.pi / 8)
    return [facing(x + a * math.cos(t), z + a * math.sin(t), math.cos(t), math.sin(t)) for t in (math.pi / 4 * i for i in range(8))], h


def duje():
    # x to the west, over the Peristyle; z to the north. y 0 is the Peristyle's paving. The tomb's middle is at 0, 0.
    b = Split()
    k, m = b.k, b.m
    W, Q, D = m["brac"], m["brac2"], m["brac3"]
    O, O2 = m["old"], m["old2"]

    # ---- the tomb: a podium, a ring of columns with its flat roof, the eight-sided drum and its low tiled roof
    low = -3.0
    pod = octagon(0, 0, 13.1)
    b.prism("old", pod, low, 2.7, None, 3.5)
    k.band(O2, pod, [(0.0, 2.3), (0.35, 2.5), (0.35, 2.95), (-0.1, 3.0)])
    k.band(O2, pod, [(0.4, low), (0.4, 0.5), (0.0, 0.8)])
    k.poly(m["old2"], *[(x, 2.98, z) for x, z in pod])
    b.prism("old", octagon(0, 0, 9.2), 2.9, 18.3, None, 2.6)
    core, h = sides8(0, 0, 9.2)
    for i, F in enumerate(core):
        if i == 0:
            continue
        ledge(k, O2, F, -h, h, 10.6, 0.4, 0, 0.25)
        if i % 2 == 0:
            b.rect("brac3", F, -0.9, 0.9, 13.0, 15.0, 0.05)
            b.rect("dark", F, -0.6, 0.6, 13.3, 14.7, 0.08)
    top = octagon(0, 0, 9.2)
    k.band(O2, top, [(0.0, 17.2), (0.15, 17.3), (0.2, 17.7), (0.75, 18.1), (0.8, 18.5), (0.0, 18.6)])
    for F in core:
        b.teeth(F, -h, h, 17.45, 0.3, 0.32, 0.0, 0.5, O2)
    # (The roof: eight slopes, each cut in rows, a tile's lip at the eaves, a small stone knob.)
    rows = [(10.35, 18.45), (10.35, 18.65), (7.2, 20.1), (4.0, 21.6), (0.25, 23.2)]
    for i in range(8):
        a, c = octagon(0, 0, 1)[i], octagon(0, 0, 1)[(i + 1) % 8]
        k.grid(m["otile"], [[(mix(a[0], c[0], j / 4) * r, y, mix(a[1], c[1], j / 4) * r) for j in range(5)] for r, y in rows], angle=15)
        k.pipe(m["otile"], [(a[0] * r, y + 0.08, a[1] * r) for r, y in rows[1:]], 0.17, 5)
    k.turned(O2, [(0.5, 22.9), (0.5, 23.4), (0.3, 23.5), (0.42, 23.9), (0.0, 24.4)], 8)
    # The colonnade: three to a side and one at each corner. (Its west side is broken open by the tower.)
    ring_, h2 = sides8(0, 0, 12.15)
    corners = octagon(0, 0, 12.15)
    for i, (x, z) in enumerate(corners):
        b.corinthian(x, z, 3.0, 8.7, 0.36, m[("gran", "pinkg", "vein", "pinkg")[i % 4]], 10)
    for i, F in enumerate(ring_):
        if i == 0:
            continue
        for s in (-h2 / 3, h2 / 3):
            p = F(s, 0, 0)
            b.corinthian(p[0], p[2], 3.0, 8.7, 0.36, m[("pinkg", "gran", "vein")[(i + (s > 0)) % 3]], 10)
    outer, inner = octagon(0, 0, 12.65), octagon(0, 0, 11.65)
    for i in range(1, 8):
        # (Side i lies between corners i - 1 and i.)
        a, c, p, q = outer[i - 1], outer[i], inner[i - 1], inner[i]
        n = 5
        at = lambda u, v, t: (mix(u[0], v[0], t / n), mix(u[1], v[1], t / n))  # noqa: E731
        run = lambda u, v, y: [(at(u, v, t)[0], y, at(u, v, t)[1]) for t in range(n + 1)]  # noqa: E731
        k.grid(O2, [run(p, q, 8.7), run(a, c, 8.7), run(a, c, 9.6)], angle=20)
        k.grid(O, [run(p, q, 9.6), run(p, q, 8.7)], angle=20)
        big = octagon(0, 0, 13.15)
        k.grid(O2, [run(a, c, 9.6), run(big[i - 1], big[i], 9.95), run(big[i - 1], big[i], 10.25), run(octagon(0, 0, 9.2)[i - 1], octagon(0, 0, 9.2)[i], 10.75)], angle=20)
        F, hh = ring_[i], h2
        b.teeth(F, -hh, hh, 9.6, 0.26, 0.3, 0.5, 0.32, O2)
        wall(k, m["old2"], F, -hh, hh, 9.55, 9.56, -0.5, 4)

    # ---- the choir behind it: a plain block, a tiled roof, oval windows
    b.block(-34.4, -9.4, -16.2, 1.0, low, 11.4, m["worn"], m["otile"], 3.0, "x", 0.5, 3.5, False)
    for F, ss in ((facing(-22, 1.0, 0, 1), (-7.5, -1.5, 4.5)), (facing(-22, -16.2, 0, -1), (-6, 0, 6)), (facing(-34.4, -7.6, -1, 0), (-4.5, 0.5, 5.0))):
        for s in ss:
            k.poly(m["pane"], *[F(s + 1.05 * math.cos(TAU * i / 14), 8.6 + 0.72 * math.sin(TAU * i / 14), 0.05) for i in range(14)])
            k.grid(O2, [[F(s + (1.05 + g) * math.cos(TAU * i / 14), 8.6 + (0.72 + g) * math.sin(TAU * i / 14), d) for i in range(14)] for g, d in ((0, 0.04), (0, 0.16), (0.24, 0.16), (0.28, 0.0))], True, 25)
        ledge(k, O2, F, -8.5, 8.5, 10.9, 0.4, 0, 0.4)

    # ---- the bell tower. Its foot is an open porch: steps climb through a tall arch from the Peristyle to the church's door.
    X, Z, H = 16.5, 0.0, 5.35
    foot = low
    F = facing(X + H, Z, 1, 0)
    for f in (F, facing(X - H, Z, -1, 0)):
        for e in (-1, 1):
            a, c = sorted((e * 2.6, e * H))
            wall(k, W, f, a, c, foot, 9.2, 0, 3)
        k.arch(W, f, -2.6, 2.6, 6.4, 9.2, 0, 2.2, 6.4, None, 1.2, 14, None, None, False, Q)
        b.ring(Q, f, 0, 2.2, 6.4, 0.55, 0.0, 0.3, 14)
    for e in (-1, 1):
        f = facing(X, Z + e * H, 0, e)
        wall(k, W, f, -H, H, foot, 9.2, 0, 3)
        for s in (-2.4, 2.4):
            b.arch("dark", f, s, 3.6, 0.5, 6.4, 0.04, 8)
            b.ring(Q, f, s, 0.5, 6.4, 0.22, 0.0, 0.2, 8, 3.6)
        # The porch's own walls and vault inside.
        g = facing(X, Z + e * 2.6, 0, -e)
        wall(k, D, g, -H, H, foot, 6.4, 0, 3)
    k.grid(D, [[(X + u, 6.4 + 2.6 * math.sin(math.pi * i / 10), Z - 2.6 * math.cos(math.pi * i / 10)) for i in range(11)] for u in (-H, 0, H)], angle=40)
    for i in range(13):
        k.box(m["old2"], (0.36 + (H + 3.4 if i == 12 else 0), 0.24, 5.2 if i > 4 else 2.5), (X + H + 0.9 - 0.36 * i - ((H + 3.4) / 2 if i == 12 else 0), 0.24 * i - 0.02, Z))
    b.arch("wood", facing(9.25, 0, 1, 0), 0, 3.0, 1.3, 5.6, 0.12, 10)
    b.ring(Q, facing(9.25, 0, 1, 0), 0, 1.3, 5.6, 0.5, 0.0, 0.3, 10, 3.0)
    for e in (-1, 1):
        # Clusters of columns up its corners, a lion either side of the way in.
        for nx in (-1, 1):
            for j, r in ((0, 0.34), (0.75, 0.26), (1.4, 0.22)):
                p = (X + nx * (H + 0.18), Z + e * (H - 0.35 - j))
                k.turned(Q, [(r * 1.5, 2.3), (r, 2.7), (r, 8.0), (r * 1.6, 8.6), (r * 1.6, 8.8)], 8, (p[0], 0, p[1]), angle=40)
        k.box(m["old2"], (1.9, 2.3, 0.85), (X + H - 0.7, 0, Z + e * 1.72))
        lion(k, m["old2"], (X + H - 0.7, 2.3, Z + e * 1.72), 0.0, 1.8)
    b.cornice_(X, Z, H, 9.6, 0.45)
    k.box(W, (2 * H, 0.4, 2 * H), (X, 9.1, Z))

    # The stages: ( from, to, half as wide, what )
    def corner(x, z, h, y0, y1):
        for a in (-1, 1):
            for c in (-1, 1):
                k.turned(Q, [(0.42, y0), (0.3, y0 + 0.35), (0.28, y1 - 0.7), (0.44, y1 - 0.25), (0.44, y1)], 8, (x + a * (h - 0.05), 0, z + c * (h - 0.05)), angle=40)

    # (Over the porch: a floor with slits, hidden from below by the arcade, then the tall niches in threes.)
    h1 = 5.15
    for nx, nz in ROUND:
        f = facing(X + nx * h1, Z + nz * h1, nx, nz)
        wall(k, W, f, -h1, h1, 9.8, 14.6, 0, 2.6)
        for s in (-2.6, 0, 2.6):
            b.rect("dark", f, s - 0.2, s + 0.2, 11.6, 13.4, 0.03)
            b.ring(Q, f, s, 0.2, 13.4, 0.16, 0.0, 0.12, 5, 11.6)
        ledge(k, Q, f, -h1, h1, 14.6, 0.3, 0, 0.22)
        # Three deep arches on pairs of columns.
        wall(k, D, f, -h1, h1, 14.9, 21.6, -0.95, 3)
        for e in (-1, 1):
            k.box(W, (1.1, 6.9, 0.98), (e * (h1 - 0.55), 14.8, -0.49), f)
        p3 = (2 * h1 - 2.2) / 3
        for i in range(3):
            s0 = -h1 + 1.1 + p3 * i
            k.arch(W, f, s0, s0 + p3, 19.7, 21.6, s0 + p3 / 2, p3 / 2 - 0.22, 19.7, None, 0.95, 8, None, None, False, Q)
            b.ring(Q, f, s0 + p3 / 2, p3 / 2 - 0.22, 19.7, 0.24, 0.0, 0.14, 8)
            b.rect("dark", f, s0 + p3 / 2 - 0.18, s0 + p3 / 2 + 0.18, 16.6, 18.4, -0.92)
        for i in range(4):
            s = -h1 + 1.1 + p3 * i
            for d in (-0.22, -0.7):
                b.shaft(f, s + (0.08 if i == 0 else -0.08 if i == 3 else 0), 14.9, 19.5, 0.19, d, None, 7)
            k.box(Q, (0.52, 0.28, 0.98), (s, 19.44, -0.49), f)
        wall(k, W, f, -h1, h1, 21.6, 22.6, 0, 3)
    corner(X, Z, h1, 14.9, 22.3)
    b.cornice_(X, Z, h1, 22.7, 0.55)
    y = 22.9
    for top, h, r in ((30.0, 4.85, 0.62), (36.8, 4.65, 0.62), (43.0, 4.45, 0.58)):
        k.box(D, (2 * h, 0.3, 2 * h), (X, y - 0.15, Z))
        sill, spring = y + 1.0, top - 2.75
        for nx, nz in ROUND:
            f = facing(X + nx * h, Z + nz * h, nx, nz)
            c = h * 0.46
            wall(k, W, f, -h, h, y, sill, 0, 2.5)
            b.twin(f, -c, sill, spring, r, 0.85, top - 1.85, -h, 0)
            b.twin(f, c, sill, spring, r, 0.85, top - 1.85, 0, h)
            for e in (-1, 1):
                b.shaft(f, e * 0.24, y + 0.2, top - 1.95, 0.17, 0.1)
                b.shaft(f, e * (h - 0.62), y + 0.2, top - 1.95, 0.17, 0.1)
            ledge(k, Q, f, -h, h, top - 1.95, 0.16, 0, 0.26)
            wall(k, W, f, -h, h, top - 1.85, top - 0.3, 0, 2.5)
            b.frieze(f, -h + 0.35, h - 0.35, top - 1.8, 8, 0.85)
        corner(X, Z, h, y, top - 0.4)
        b.cornice_(X, Z, h, top - 0.15, 0.6)
        y = top
    k.box(D, (9.4, 0.3, 9.4), (X, y - 0.1, Z))
    for a in (-1, 1):
        for c in (-1, 1):
            k.turned(Q, [(0.5, y), (0.36, y + 0.5), (0.42, y + 0.9), (0.0, y + 1.7)], 6, (X + a * 4.1, 0, Z + c * 4.1), angle=30)
    # The eight-sided belfry and its stone spire.
    A = 3.55
    faces, h8 = sides8(X, Z, A)
    for f in faces:
        wall(k, W, f, -h8, h8, y, y + 0.9, 0, 3)
        b.twin(f, 0, y + 0.9, y + 3.7, 0.46, 0.55, y + 4.35, -h8, h8)
        b.frieze(f, -h8 + 0.2, h8 - 0.2, y + 4.4, 4, 0.62)
        wall(k, W, f, -h8, h8, y + 4.35, y + 5.5, 0, 3)
        b.teeth(f, -h8, h8, y + 5.35, 0.2, 0.2, 0.0, 0.3)
    for x, z in octagon(X, Z, A - 0.02):
        k.turned(Q, [(0.34, y), (0.24, y + 0.3), (0.22, y + 5.0), (0.34, y + 5.3)], 7, (x, 0, z), angle=40)
    e8 = octagon(X, Z, A)
    k.band(Q, e8, [(0.0, y + 5.2), (0.2, y + 5.3), (0.25, y + 5.5), (0.6, y + 5.65), (0.6, y + 5.85), (0.0, y + 5.95)])
    y += 5.85
    one = octagon(0, 0, 1)
    for i in range(8):
        a, c = one[i], one[(i + 1) % 8]
        k.grid(m["spire"], [[(X + mix(a[0], c[0], j / 2) * r, v, Z + mix(a[1], c[1], j / 2) * r) for j in range(3)] for r, v in ((4.0, y), (3.75, y + 0.35), (1.9, y + 3.6), (0.22, y + 6.6))], angle=10)
        k.pipe(m["spire"], [(X + a[0] * r, v, Z + a[1] * r) for r, v in ((3.78, y + 0.35), (0.24, y + 6.6))], 0.1, 5)
    y += 6.5
    k.turned(Q, [(0.24, y), (0.4, y + 0.25), (0.42, y + 0.55), (0.12, y + 0.95), (0.06, y + 1.1)], 8, (X, 0, Z), angle=50)
    I = m["iron"]
    k.box(I, (0.1, 2.6, 0.1), (X, y + 1.0, Z))
    k.box(I, (0.1, 0.1, 1.7), (X, y + 2.6, Z))
    for p in ((0, 3.65), (-0.9, 2.65), (0.9, 2.65)):
        k.ball(I, 0.17, (X, y + p[1], Z + p[0]), segs=6, rings=4)
    return b.node("sveti-duje", 9.0)


# ------------------------------------------------------------------------ the Peristyle
def column_row(b, F, ss, y0, y1, d, r=0.36, seed=0, skip=()):
    for i, s in enumerate(ss):
        if i in skip:
            continue
        p = F(s, 0, d)
        b.corinthian(p[0], p[2], y0, y1, r, b.m[("pinkg", "gran", "vein", "pinkg", "gran", "gran", "vein")[(i + seed) % 7]], 14)


def arcade(b, F, ss, base, spring, top, t, rear=True, back=None):
    """Arches from column to column, mouldings round each, a long carved cornice."""
    k, m = b.k, b.m
    W, Q = m["old"], m["old2"]
    for i, (a, c) in enumerate(zip(ss, ss[1:])):
        mid, r = (a + c) / 2, (c - a) / 2 - 0.42
        k.arch(W, F, a, c, spring, top, mid, r, spring, None, t, 14, None, back if back and i not in () else None, rear, Q)
        for g, w, u in ((0.0, 0.2, 0.1), (0.2, 0.2, 0.16), (0.4, 0.13, 0.24)):
            b.ring(Q, F, mid, r + g, spring, w, 0.0, u, 14)
            if rear:
                G = facing(F(0, 0, -t)[0], F(0, 0, -t)[2], -F.n[0], -F.n[1])
                b.ring(Q, G, -mid, r + g, spring, w, 0.0, u, 14)
    s0, s1 = ss[0] - 0.6, ss[-1] + 0.6
    for a, c in ((s0, ss[0]), (ss[-1], s1)):
        k.box(W, (c - a, top - spring, t), ((a + c) / 2, spring, -t / 2), F)
    n = max(2, round((s1 - s0) / 3))
    for sgn in ((1, -1) if rear else (1,)):
        H = F if sgn > 0 else facing(F(0, 0, -t)[0], F(0, 0, -t)[2], -F.n[0], -F.n[1])
        u0, u1 = (s0, s1) if sgn > 0 else (-s1, -s0)
        k.grid(Q, [[H(mix(u0, u1, i / n), y, d) for i in range(n + 1)] for d, y in ((0.0, top - 0.02), (0.12, top + 0.05), (0.12, top + 0.3), (0.3, top + 0.42), (0.5, top + 0.75), (0.55, top + 0.95), (0.0, top + 1.05))], angle=20)
        b.teeth(H, u0, u1, top + 0.42, 0.26, 0.22, 0.12, 0.3, Q)
    k.poly(Q, F(s0, top + 1.04, 0.1), F(s1, top + 1.04, 0.1), F(s1, top + 1.04, -t - 0.1), F(s0, top + 1.04, -t - 0.1))


def peristil():
    # x to the west, z to the north; its middle at 0, 0. y 0 is its paving.
    b = Split()
    k, m = b.k, b.m
    W, Q = m["old"], m["old2"]
    rnd = random.Random(5)
    k.box(m["cobble"], (13.0, 0.5, 33.0), (0, -0.46, 0.5))
    ss = [-15.0 + 5.15 * i for i in range(7)]

    # East: six open arches on seven columns, the tomb and the tower behind them. West: the same, houses grown into them.
    E, G = facing(-6.4, 0, 1, 0), facing(6.5, 0, -1, 0)
    column_row(b, E, ss, 0.72, 6.3, -0.5, 0.37, 0)
    arcade(b, E, ss, 0.7, 6.3, 9.0, 1.0)
    for j in range(3):
        k.box(Q, (32.4, 0.24, 1.5 + 0.38 * (2 - j) * 2), (0.45, 0.24 * j, -0.5), E)
    ww = [-s for s in ss[::-1]]
    column_row(b, G, ww, 0.24, 6.0, 0.1, 0.37, 3)
    k.box(Q, (32.4, 0.24, 1.3), (-0.45, 0, 0.05), G)
    arcade(b, G, ww, 0.2, 6.0, 8.7, 0.5, False)
    for i, (a, c) in enumerate(zip(ww, ww[1:])):
        if i == 4:
            continue
        mid, r = (a + c) / 2, (c - a) / 2 - 0.42
        k.poly(m[("cream", "brac", "old", "cream", "brac", "old")[i]], G(a, 0, -0.5), G(c, 0, -0.5), *[G(mid + r * 1.02 * math.cos(math.pi * j / 14), 6.0 + r * 1.02 * math.sin(math.pi * j / 14), -0.5) for j in range(15)])
        if i in (0, 2, 5):
            b.arch("wood", G, mid, 0.2, 0.85, 2.5, -0.44, 8)
            b.ring(Q, G, mid, 0.85, 2.5, 0.28, -0.46, -0.3, 8, 0.2)
        else:
            b.pane(G, mid, 1.3, 0.75, 1.9, -0.48, "old2")
        for e in (-1, 1):
            b.pane(G, mid + e * 0.72, 4.6, 0.42, 1.9, -0.48, "old2", "round", True, None, False)
        k.box(Q, (2.9, 0.16, 0.5), (mid, 4.3, -0.3), G)
    # The black sphinx from Egypt, cushions laid out along the steps.
    X = m["sphinx"]
    k.box(X, (0.95, 0.42, 2.5), (-5.6, 0.72, 2.9))
    k.grid(X, [[(-5.6 + w * math.cos(TAU * j / 10), 1.12 + h * max(0.0, 0.5 + 0.62 * math.sin(TAU * j / 10)), z) for j in range(10)] for z, w, h in ((1.75, 0.2, 0.4), (1.95, 0.36, 0.72), (2.6, 0.32, 0.62), (3.3, 0.33, 0.72), (3.7, 0.3, 0.9), (3.85, 0.12, 0.8))], True, 50, True)
    for e in (-1, 1):
        k.box(X, (0.17, 0.2, 1.0), (-5.6 + e * 0.24, 1.12, 3.95))
    k.ball(X, 0.26, (-5.6, 2.1, 3.75), (0.9, 1.1, 1.0), 10, 7)
    k.grid(X, [[(-5.6 + w * u, y, 3.62 + d) for u in (-1, 0, 1)] for y, w, d in ((1.72, 0.42, 0.1), (2.1, 0.36, 0.0), (2.4, 0.2, 0.0))], angle=60)
    for z in (-12.6, -11.4, -7.4, -6.2, 7.0, 8.4, 11.8, 13.0, 14.2):
        k.box(m[rnd.choice(("flagr", "flagr", "wood"))], (0.42, 0.09, 0.42), (-5.05, 0.5, z), None, 0.92)
        if rnd.random() < 0.5:
            k.box(m["wood"], (0.34, 0.36, 0.34), (-5.05, 0.5, z + 0.6))
            k.ball(m["brac2"], 0.07, (-5.05, 0.95, z + 0.6), segs=6, rings=4)

    # South: the porch of the emperor's rooms: four red columns, a gable whose middle is an arch, chapels between, steps.
    F = facing(0, -15.6, 0, 1)
    f0, y1, y2 = 1.5, 8.4, 9.6
    for s in (-6.15, -2.45, 2.45, 6.15):
        p = F(s, 0, -0.4)
        k.box(Q, (1.3, 0.35, 1.3), (s, f0 - 0.35, -0.4), F)
        b.corinthian(p[0], p[2], f0, y1, 0.42, m["pinkg"], 14)
    for i in range(6):
        k.box(Q, (4.4, 0.25, 0.4 + 0.36), (0, 0.25 * i, 1.9 - 0.36 * i), F)
    k.box(W, (13.6, f0, 6.2), (0, 0.0, -2.9), F)
    k.band(Q, [(-6.8, -21.6), (6.8, -21.6), (6.8, -15.4), (-6.8, -15.4)], [(0.0, f0 - 0.35), (0.25, f0 - 0.2), (0.25, f0), (-0.05, f0 + 0.03)])
    r0, apex, half = 2.05, 13.3, 7.0
    rake = lambda s: y2 + (apex - y2) * (1 - abs(s) / half)  # noqa: E731
    for d in (0.05, -0.85):
        for e in (-1, 1):
            k.poly(W, F(e * r0, y1, d), F(e * half, y1, d), F(e * half, y2, d), F(e * r0, rake(r0), d))
        arc = [(r0 * math.cos(math.pi * i / 14), y1 + r0 * math.sin(math.pi * i / 14)) for i in range(15)]
        k.grid(W, [[F(s, v, d) for s, v in arc], [F(s, rake(s), d) for s, _ in arc]], angle=20)
    k.grid(Q, [[F(s, v, d) for s, v in arc] for d in (0.05, -0.85)], angle=40)
    for g, w, u in ((0.0, 0.3, 0.12), (0.3, 0.3, 0.2), (0.6, 0.16, 0.34)):
        b.ring(Q, F, 0, r0 + g, y1, w, 0.04, 0.05 + u, 16)
    for e in (-1, 1):
        a, c = sorted((e * (r0 + 0.76), e * (half + 0.0)))
        for y, h, u in ((y1, 0.34, 0.1), (y1 + 0.34, 0.34, 0.18), (y1 + 0.95, 0.26, 0.42)):
            ledge(k, Q, F, a, c, y, h, 0, 0.05 + u)
        b.teeth(F, a, c, y1 + 0.7, 0.22, 0.2, 0.05, 0.28, Q)
        k.grid(Q, [[F(e * (half + 0.35), y2 - 0.15 + v, d), F(0, apex - 0.0 + v, d)] for v, d in ((0.0, 0.05), (0.05, 0.5), (0.42, 0.62), (0.5, -6.1))], angle=20)
        for i in range(12):
            s = e * (half * (i + 0.5) / 12)
            k.box(Q, (0.2, 0.22, 0.34), (s, rake(s) - 0.12, 0.2), F)
        # The chapels in the side bays, little balustrades before them.
        q = e * 4.3
        wall(k, m["brac"], F, q - 1.5, q + 1.5, f0, 6.4, -1.0, 2)
        b.arch("dark", F, q, f0, 0.75, f0 + 2.0, -0.95, 8)
        b.ring(Q, F, q, 0.75, f0 + 2.0, 0.26, -0.98, -0.78, 8, f0)
        ledge(k, Q, F, q - 1.5, q + 1.5, 6.3, 0.35, -1.0, -0.65)
        k.poly(Q, F(q - 1.5, 6.6, -0.8), F(q + 1.5, 6.6, -0.8), F(q, 7.7, -0.8))
        for i in range(7):
            p = F(q - 1.3 + 2.6 * i / 6, 0, -0.35)
            k.turned(Q, [(0.09, f0), (0.06, f0 + 0.2), (0.12, f0 + 0.42), (0.06, f0 + 0.72), (0.09, f0 + 0.85)], 6, (p[0], 0, p[2]), angle=50)
        k.box(Q, (2.9, 0.15, 0.26), (q, f0 + 0.85, -0.35), F)
    # Its back wall with the great door, then the round hall in its square block, open to the sky.
    B = facing(0, -21.5, 0, 1)
    wall(k, W, B, -7.6, 7.6, 0, 13.8, 0, 3)
    b.arch("dark", B, 0, f0, 1.6, 6.2, 0.05, 12)
    b.ring(Q, B, 0, 1.6, 6.2, 0.5, 0.0, 0.3, 12, f0)
    V = m["worn"]
    b.prism("worn", [(-8.3, -37.6), (7.0, -37.6), (7.0, -21.6), (-8.3, -21.6)], -2, 13.6, None, 3.2)
    cx, cz, R = -0.65, -29.6, 6.1
    n = 32
    edge = []
    for i in range(n):
        t = TAU * i / n
        u, v = math.cos(t), math.sin(t)
        q = min(7.65 / max(1e-6, abs(u)), 8.0 / max(1e-6, abs(v)))
        edge.append((cx + u * q, cz + v * q))
    rim = [13.8 + rnd.uniform(-0.25, 0.5) for _ in range(n)]
    k.grid(V, [[(x, 13.6, z) for x, z in edge], [(cx + (R + 0.9) * math.cos(TAU * i / n), rim[i] + 0.9, cz + (R + 0.9) * math.sin(TAU * i / n)) for i in range(n)], [(cx + R * math.cos(TAU * i / n), rim[i] + 1.0, cz + R * math.sin(TAU * i / n)) for i in range(n)], [(cx + R * 1.1 * math.cos(TAU * i / n), 4.0, cz + R * 1.1 * math.sin(TAU * i / n)) for i in range(n)]], True, 25)
    k.poly(m["worn2"], *[(cx + R * 1.1 * math.cos(TAU * i / n), 4.0, cz + R * 1.1 * math.sin(TAU * i / n)) for i in range(n)])

    # North-east: St Roch's little chapel, its front a half circle with a round window and an open bell arch.
    A = facing(-6.3, 18.3, 1, 0)
    for F2, h in ((facing(-10.3, 20.9, 0, 1), 4.0), (facing(-10.3, 15.7, 0, -1), 4.0)):
        wall(k, W, F2, -h, h, 0, 6.2, 0, 2.6)
    wall(k, m["brac"], A, -2.6, 2.6, 0, 6.2, 0, 2.6)
    k.poly(m["brac"], *[A(2.6 * math.cos(math.pi * i / 16), 6.2 + 2.6 * math.sin(math.pi * i / 16), 0) for i in range(17)])
    k.grid(m["otile"], [[(-6.4 if e else -14.3, 6.2 + 2.45 * math.sin(math.pi * i / 12), 18.3 + 2.6 * math.cos(math.pi * i / 12)) for i in range(13)] for e in (0, 1)], angle=30)
    b.ring(Q, A, 0, 2.55, 6.2, 0.3, -0.3, 0.25, 16)
    ledge(k, Q, A, -2.85, 2.85, 5.9, 0.3, 0, 0.3)
    rose(k, A, Q, m["dark"], 0.72, 7.3, 0, 6, 16)
    b.rect("shut2", A, -0.65, 0.65, 0.3, 2.9, 0.06)
    for e in (-1, 1):
        k.box(Q, (0.24, 2.9, 0.2), (e * 0.78, 0, 0.08), A)
        b.pane(A, e * 1.75, 1.3, 0.42, 1.3, 0, "old2")
        k.box(Q, (0.24, 1.35, 0.3), (e * 0.5, 8.95, -0.1), A)
        k.ball(Q, 0.2, A(e * 1.5, 8.55, 0.0), segs=8, rings=5)
        k.ball(Q, 0.2, A(e * 2.35, 7.6, 0.0), segs=8, rings=5)
    k.box(Q, (1.9, 0.18, 0.36), (0, 2.95, 0.12), A)
    k.box(Q, (1.7, 0.25, 0.5), (0, 8.75, -0.1), A)
    b.ring(Q, A, 0, 0.38, 10.25, 0.22, -0.25, 0.05, 8)
    k.poly(Q, A(-0.85, 10.6, 0.08), A(0.85, 10.6, 0.08), A(0, 11.25, 0.08))
    k.poly(Q, A(-0.85, 10.6, -0.28), A(0.85, 10.6, -0.28), A(0, 11.25, -0.28))
    for e in (-1, 1):
        k.grid(Q, [[A(e * 0.95, 10.55, d), A(0, 11.35, d)] for d in (0.12, -0.32)], angle=20)
    # (Its middle for the map is in the round hall, 28 m further south: a start inside the Peristyle is then far enough from it.)
    k.bent({}, lambda x, y, z: (x, y, z + 28))
    return b.node("peristil", 9.0)


# ------------------------------------------------------------------------ Republic Square's red arcades
def prokurative():
    # x to the west, z to the north; open to the sea towards -z. y 0 is the square's paving.
    b = Split()
    k, m = b.k, b.m
    R, T, C = m["rosy"], m["white"], m["cream"]
    S0, SPR, FLOOR, EAVE = 4.9, 4.9, 7.9, 15.4

    def twin_window(F, s, y, half, m0="shut"):
        """Two green shutters under round heads in one round frame, a roundel between, a carved panel under them."""
        spring = y + 3.5
        q = half / 2 - 0.05
        b.arch("white", F, s, y, half, spring, 0.04, 12)
        b.ring("white", F, s, half, spring, 0.3, 0.0, 0.22, 12, y)
        for e in (-1, 1):
            c = s + e * (q + 0.07)
            b.arch(m0, F, c, y, q, spring - 0.25, 0.07, 8)
            for v in (0.8, 1.6, 2.4):
                b.rect("shut2", F, c - q, c + q, y + v, y + v + 0.06, 0.085)
        k.grid(T, [disc(F, r, 0.08, s, spring + half * 0.52, 10) for r in (half * 0.16, half * 0.3)], True, 25)
        b.rect("dark", F, s - half * 0.13, s + half * 0.13, spring + half * 0.42, spring + half * 0.62, 0.075)
        p = F(s, 0, 0.12)
        k.turned(T, [(0.13, y), (0.09, y + 0.2), (0.09, spring - 0.6), (0.16, spring - 0.3)], 6, (p[0], 0, p[2]), angle=40)
        k.box(T, (2 * half + 0.7, 0.85, 0.16), (s, y - 0.95, 0.06), F)
        for e in (-1, 1):
            b.rect("brac3", F, s + e * half * 0.55 - half * 0.42, s + e * half * 0.55 + half * 0.42, y - 0.8, y - 0.25, 0.15)
        k.box(T, (2 * half + 0.8, 0.14, 0.34), (s, y - 0.1, 0.12), F)

    def wing(F, s0, s1, n, seed):
        """A stretch of the red front: an open arcade below, twin windows above, white bands and rings between them."""
        rnd = random.Random(seed)
        w = (s1 - s0) / n
        r = w / 2 - 0.4
        for i in range(n):
            a, c = s0 + w * i, s0 + w * (i + 1)
            mid = (a + c) / 2
            k.arch(R, F, a, c, SPR, FLOOR - 0.35, mid, r, SPR, None, 0.75, 12, None, None, False, T)
            b.ring("white", F, mid, r, SPR, 0.3, 0.0, 0.12, 12)
            k.box(T, (0.8, S0 - 0.3, 0.75), (a, 0, -0.37), F)
            k.box(T, (1.0, 0.35, 0.95), (a, 0, -0.37), F)
            k.box(T, (1.0, 0.32, 0.95), (a, S0 - 0.32, -0.37), F)
            wall(k, R, F, a, c, FLOOR, EAVE - 1.0, 0, 4)
            twin_window(F, mid, FLOOR + 1.15, 1.08, "shut")
            # The painted rings between one window's head and the next.
            for v, q in ((EAVE - 1.75, 0.3), (EAVE - 2.75, 0.2)):
                k.grid(T, [disc(F, g, 0.03, a, v, 10) for g in (q * 0.62, q)], True, 25)
            for g, h in ((a - 0.05, a + 0.05),):
                b.rect("white", F, g, h, FLOOR + 0.2, EAVE - 3.0, 0.03)
            # Behind the arches: a pale wall, doors, small windows over them.
            b.arch("dark", F, mid, 0, 0.95, 2.7, -4.12, 8)
            b.ring("white", F, mid, 0.95, 2.7, 0.2, -4.17, -4.05, 8, 0)
            if rnd.random() < 0.55:
                k.box(m["shut2"], (2 * r - 0.1, 1.9, 0.06), (mid, 0.02, -0.6), F)
            b.rect("pane", F, mid - 0.4, mid + 0.4, 4.6, 5.7, -4.12)
        k.box(T, (0.8, S0, 0.75), (s1, 0, -0.37), F)
        wall(k, m["inside"], F, s0, s1, 0, FLOOR, -4.2, 5)
        k.poly(m["inside"], F(s0, FLOOR - 0.6, -0.7), F(s1, FLOOR - 0.6, -0.7), F(s1, FLOOR - 0.6, -4.2), F(s0, FLOOR - 0.6, -4.2))
        k.poly(m["cobble"], F(s0, 0.06, 0.3), F(s1, 0.06, 0.3), F(s1, 0.06, -4.2), F(s0, 0.06, -4.2))
        cn = max(2, round((s1 - s0) / 5))
        for y, h, u in ((FLOOR - 0.35, 0.35, 0.28), (EAVE - 1.0, 0.12, 0.1)):
            ledge(k, T, F, s0, s1, y, h, 0, u)
        k.grid(m["brac3"], [[F(mix(s0, s1, i / cn), y, d) for i in range(cn + 1)] for d, y in ((0, EAVE - 0.9), (0.02, EAVE - 0.45), (0.7, EAVE - 0.12), (0.72, EAVE + 0.02))], angle=20)
        for i in range(round((s1 - s0) / 1.4)):
            k.box(T, (0.2, 0.34, 0.5), (s0 + 1.4 * (i + 0.5), EAVE - 0.6, 0.25), F)

    def pavilion(F, half):
        """The pale stone end of a wing, towards the sea or the square."""
        wall(k, C, F, -half, half, 0, EAVE - 0.6, 0, 3.5)
        n = max(1, round(half * 2 / 4.6))
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            b.arch("dark", F, s, 0.1, 0.95, 3.0, 0.05, 10)
            b.ring("white", F, s, 0.95, 3.0, 0.3, 0.0, 0.18, 10, 0)
            b.arch("shut2", F, s, 5.1, 0.6, 6.4, 0.05, 8)
            b.ring("white", F, s, 0.6, 6.4, 0.2, 0.0, 0.14, 8, 5.1)
            twin_window(F, s, FLOOR + 1.15, 1.0)
        for y, h, u in ((4.5, 0.3, 0.24), (FLOOR - 0.35, 0.35, 0.3), (EAVE - 0.6, 0.6, 0.6)):
            ledge(k, T, F, -half - 0.1, half + 0.1, y, h, 0, u)
        for e in (-1, 1):
            for i in range(9):
                k.box(T, (0.8 if i % 2 else 0.55, 0.62, 0.12), (e * (half - 0.35), 0.3 + 1.6 * i, 0.03), F)

    def plain(F, half, m0):
        wall(k, m[m0], F, -half, half, 0, EAVE - 0.6, 0, 4)
        n = round(half * 2 / 4.4)
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            b.arch("dark" if i % 3 else "wood", F, s, 0.1, 1.05, 2.6, 0.04, 8)
            b.ring("white", F, s, 1.05, 2.6, 0.22, 0.0, 0.12, 8, 0)
            for y in (5.0, 9.4, 12.2):
                b.rect("white", F, s - 0.72, s + 0.72, y - 0.15, y + 1.85, 0.04)
                b.rect("shut", F, s - 0.5, s + 0.5, y, y + 1.65, 0.07)
        for y, h, u in ((4.0, 0.25, 0.2), (EAVE - 0.6, 0.6, 0.55)):
            ledge(k, T, F, -half, half, y, h, 0, u)

    # The two long wings and the one across their far end.
    west, east = facing(13.0, 0, -1, 0), facing(-17.5, 0, 1, 0)
    wing(west, -47.9, 41.2, 21, 3)
    wing(east, -41.2, 47.9, 21, 4)
    wing(facing(-2.25, 48.0, 0, -1), -15.25, 15.25, 7, 5)
    for x0, x1 in ((13.0, 27.4), (-32.0, -17.5)):
        c, h = (x0 + x1) / 2, (x1 - x0) / 2
        pavilion(facing(c, -48.4, 0, -1), h)
        f = facing(13.0, -44.8, -1, 0) if x0 > 0 else facing(-17.5, -44.8, 1, 0)
        pavilion(f, 3.6)
        plain(facing(27.4, 4.0, 1, 0) if x0 > 0 else facing(-32.0, 4.0, -1, 0), 52.4, "rosy2" if x0 > 0 else "cream")
        k.poly(m["dark"], (x0, EAVE - 0.7, -48.3), (x1, EAVE - 0.7, -48.3), (x1, EAVE - 0.7, 56.4), (x0, EAVE - 0.7, 56.4))
        mark = k.mark()
        b.hip(m["otile"], -48.4, 56.4, x0, x1, EAVE, EAVE + 2.9, 7, 7, 0.75)
        k.bent(mark, lambda x, y, z: (z, y, x))
    b.hip(m["otile"], -20.0, 15.5, 48.0, 56.4, EAVE, EAVE + 2.0, 0, 0, 0.75)
    plain(facing(-2.25, 56.4, 0, 1), 29.6, "rosy2")
    # A flight of broad steps down towards the sea, lamp posts along the square.
    for x in (-13.5, 9.0):
        for z in (-38, -18, 2, 22):
            k.turned(m["iron"], [(0.22, 0), (0.12, 0.5), (0.07, 1.0), (0.05, 3.6)], 8, (x, 0, z), angle=40)
            for e in (-1, 0, 1):
                k.ball(m["glow"], 0.2, (x + e * 0.5, 3.75 + (0.35 if e == 0 else 0), z), segs=8, rings=6)
            k.box(m["iron"], (1.0, 0.06, 0.06), (x, 3.55, z))
    return b.node("prokurative", 9.0)


BUILD = {"sveti-duje": duje, "peristil": peristil, "prokurative": prokurative}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

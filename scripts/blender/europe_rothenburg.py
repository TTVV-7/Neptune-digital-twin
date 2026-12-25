"""City Drive's Rothenburg ob der Tauber: the Plönlein and its two towers, the Markusturm with the Röderbogen, the town hall, the
councillors' tavern and St James's.

A model's x runs along its `heading` ( the gate towers: along the road through them ), z to the right of that, y up, metres.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, lancet, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_york import buttress  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, statue  # noqa: E402


def stones():
    return {
        "rubble": mat("ro_rubble", 0xA89A80, 0.96), "quoin": mat("ro_quoin", 0xB9A98B, 0.94), "white": mat("ro_white", 0xEEE9DC, 0.92), "sand": mat("ro_stone", 0xD6BC8A, 0.93),
        "trim": mat("ro_trim", 0xE0CCA2, 0.92), "tile": mat("ro_tile", 0x96523A, 0.9), "tile2": mat("ro_tile2", 0x7E4735, 0.92), "copper": mat("ro_copper", 0x6FA58C, 0.6, 0.25),
        "slate": mat("ro_slate", 0x3E4246, 0.7), "church": mat("ro_pale", 0xC9BA96, 0.94), "old": mat("ro_old", 0xB5A684, 0.95), "tan": mat("ro_tan", 0xE6B98C, 0.92), "beam": mat("ro_beam", 0x7D7468, 0.9), "pane": mat("ro_pane", 0x2A3238, 0.35, 0.25), "sash": mat("ro_sash", 0xF1EEE4, 0.8), "dark": mat("ro_dark", 0x201C19, 0.95),
        "iron": mat("ro_iron", 0x26282A, 0.6, 0.4), "wood": mat("ro_wood", 0x6A4632, 0.9), "red": mat("ro_redwood", 0x7A2F28, 0.9), "ochre": mat("ro_ochre", 0xE0AE55, 0.92),
        "green": mat("ro_lime", 0xC6C994, 0.92), "cream": mat("ro_cream", 0xEFE0B4, 0.92), "pink": mat("ro_pink", 0xDDB9A6, 0.92), "orange": mat("ro_orange", 0xDC9C55, 0.92),
        "teal": mat("ro_teal", 0x6FA396, 0.85), "leaf": mat("ro_leaf", 0x4E7337, 1.0), "bloom": mat("ro_bloom", 0xC4283A, 0.9), "gold": mat("ro_gold", 0xD8A63C, 0.35, 0.8),
        "dial": mat("ro_dial", 0xE9E6DD, 0.7), "blue": mat("ro_blue", 0x5A7FA8, 0.7), "walk": mat("ro_walk", 0xA79E8E, 0.95), "shutter": mat("ro_shutter", 0xA82E2E, 0.85),
    }


class Burg:
    """Plaster, timber and rubble, in whatever plan is handy; `move` takes it to its own middle at the end."""

    def __init__(self):
        self.k, self.m = Kit(), stones()

    def node(self, name, reach, move=(0, 0), floor=0.44, rays=18):
        ox, oz = move
        if ox or oz:
            for part in self.k.parts.values():
                part[1][:] = [(p[0] - ox, p[1], p[2] - oz) for p in part[1]]
        return self.k.node(name, reach, floor, rays, broad=True)

    def put(self, other, heading, x, z, y=0.0):
        """Another piece, built on its own axes, set down here."""
        c, s = math.cos(math.radians(heading)), math.sin(math.radians(heading))
        for (_, angle), (m, verts, faces) in other.k.parts.items():
            self.k.add(m, [(x + p[0] * c - p[2] * s, y + p[1], z + p[0] * s + p[2] * c) for p in verts], faces, angle)

    def bar(self, F, a, b, w=0.2, d=0.05, m=None, base=0.0):
        """A timber in a wall, from ( s, y ) to ( s, y )."""
        q = math.dist(a, b) or 1
        nx, ny = -(b[1] - a[1]) / q * w / 2, (b[0] - a[0]) / q * w / 2
        rows = [[F(p[0] + e * nx, p[1] + e * ny, base + o) for p in (a, b)] for e, o in ((-1, 0), (-1, d), (1, d), (1, 0))]
        self.k.grid(m or self.m["wood"], rows, angle=20)

    def window(self, F, s, y, w=0.95, h=1.35, d=0.0, frame=None, bars=(1, 2), sill=True):
        """A window of small panes in a pale frame."""
        k, sash = self.k, frame or self.m["sash"]
        q = lambda a, b, c, e, o, mm: k.poly(mm, F(s + a, y + c, d + o), F(s + b, y + c, d + o), F(s + b, y + e, d + o), F(s + a, y + e, d + o))  # noqa: E731
        q(-w / 2, w / 2, 0, h, 0.03, self.m["pane"])
        for a, b, c, e in ((-w / 2, -w / 2 + 0.09, 0, h), (w / 2 - 0.09, w / 2, 0, h), (-w / 2, w / 2, 0, 0.09), (-w / 2, w / 2, h - 0.09, h)):
            q(a, b, c, e, 0.07, sash)
        for i in range(1, bars[0] + 1):
            c = -w / 2 + w * i / (bars[0] + 1)
            q(c - 0.035, c + 0.035, 0, h, 0.07, sash)
        for i in range(1, bars[1] + 1):
            c = h * i / (bars[1] + 1)
            q(-w / 2, w / 2, c - 0.025, c + 0.025, 0.065, sash)
        if sill:
            k.box(self.m["sash"] if frame is None else frame, (w + 0.16, 0.07, 0.14), (s, y - 0.07, d + 0.07), F)

    def shutters(self, F, s, y, w, h, m, d=0.0):
        for e in (-1, 1):
            self.k.box(m, (w * 0.5, h, 0.05), (s + e * (w * 0.76), y, d + 0.05), F)

    def flowers(self, F, s0, s1, y, rnd, d=0.0):
        """A window box: geraniums hanging over its edge."""
        k = self.k
        k.box(self.m["wood"], (s1 - s0, 0.18, 0.2), ((s0 + s1) / 2, y - 0.06, d + 0.16), F)
        n = max(3, round((s1 - s0) / 0.2))
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            k.ball(self.m["leaf"] if i % 3 == 0 else self.m["bloom"], rnd.uniform(0.11, 0.18), F(s, y + rnd.uniform(-0.12, 0.2), d + rnd.uniform(0.2, 0.34)), segs=5, rings=3)

    def gable(self, F, half, deep, y0, eave, apex, plaster, tile, over=0.55, kick=0.28, low=(0.0, 0.0), back=None, board=None, front=True):
        """A house, gable to the front: walls, and a steep roof that flattens at its feet. low: how far each eave comes down below `eave`."""
        k = self.k
        back = back or plaster
        if front:
            wall(k, plaster, F, -half, half, y0, eave, 0, 3)
        for e in (-1, 1):
            for j in range(max(1, round(deep / 4))):
                n = max(1, round(deep / 4))
                a, b = -deep * j / n, -deep * (j + 1) / n
                rows = max(1, round((eave - y0) / 4))
                for r in range(rows):
                    p, q = mix(y0, eave, r / rows), mix(y0, eave, (r + 1) / rows)
                    k.poly(plaster, F(e * half, p, a), F(e * half, p, b), F(e * half, q, b), F(e * half, q, a))
        k.poly(back, F(-half, y0, -deep), F(half, y0, -deep), F(half, eave, -deep), F(-half, eave, -deep))
        shape = lambda e: [(e * (half + over), eave - 0.3 - low[0 if e < 0 else 1]), (e * half * 0.74, mix(eave, apex, kick)), (0, apex)]  # noqa: E731
        for d, mm in ((0.0, plaster), (-deep, back)):
            if d == 0.0 and not front:
                continue
            k.poly(mm, F(-half, eave, d), F(half, eave, d), F(half * 0.74, mix(eave, apex, kick), d), F(0, apex, d), F(-half * 0.74, mix(eave, apex, kick), d))
        for e in (-1, 1):
            line = shape(e)
            n = max(1, round(deep / 5))
            ds = [0.42 - (deep + 0.7) * i / n for i in range(n + 1)]
            k.grid(tile, [[F(s, y + 0.16, d) for d in ds] for s, y in line], angle=15)
            k.grid(tile, [[F(line[0][0], line[0][1] + q, d) for d in ds] for q in (0.16, -0.02)], angle=15)
            for d in (0.42, -deep - 0.28):
                k.grid(board or self.m["wood"], [[F(s, y + 0.18, d) for s, y in line], [F(s, y - 0.16, d) for s, y in line]], angle=15)
            k.grid(board or self.m["wood"], [[F(s, y - 0.02, d) for s, y in line] for d in (0.42, 0.0)], angle=15)
        k.pipe(tile, [F(0, apex + 0.2, 0.45), F(0, apex + 0.2, -deep - 0.3)], 0.13, 6)

    def chimney(self, x, z, y0, y1, w=0.8, l=1.0):
        self.k.box(self.m["pink"], (w, y1 - y0, l), (x, y0, z))
        self.k.box(self.m["quoin"], (w + 0.24, 0.2, l + 0.24), (x, y1, z))

    def dormer(self, F, s, y, d, w=0.95, h=0.9, m=None, cap=None):
        """A small dormer on a roof: its window's foot at ( s, y, d )."""
        k = self.k
        k.box(m or self.m["tile2"], (w, h, 1.3), (s, y, d - 0.65), F)
        self.window(F, s, y + 0.1, w * 0.62, h * 0.72, d, bars=(1, 0), sill=False)
        cap = cap or self.m["tile"]
        for e in (-1, 1):
            k.poly(cap, F(s + e * (w / 2 + 0.16), y + h - 0.04, d + 0.2), F(s, y + h + 0.42, d + 0.2), F(s, y + h + 0.42, d - 1.7), F(s + e * (w / 2 + 0.16), y + h - 0.04, d - 1.3))
        k.poly(m or self.m["tile2"], F(s - w / 2, y + h, d), F(s + w / 2, y + h, d), F(s, y + h + 0.4, d))

    def cupola(self, x, y, z, r, m, n=8, posts=True, gold=True):
        """An open lantern with an onion on it; r at its foot."""
        k = self.k
        c = (x, 0, z)
        if posts:
            k.turned(m, [(r * 1.25, y), (r * 1.1, y + r * 0.25), (r * 0.95, y + r * 0.3)], n, c, turn=math.pi / n, angle=20)
            for j in range(n):
                a = TAU * (j + 0.5) / n
                k.box(m, (0.16 * r + 0.06, r * 1.7, 0.16 * r + 0.06), (x + math.cos(a) * r * 0.85, y + r * 0.28, z + math.sin(a) * r * 0.85))
            k.turned(m, [(r * 0.42, y + r * 0.28), (r * 0.42, y + r * 1.9)], 8, c, angle=20)
            k.turned(m, [(r * 0.9, y + r * 1.85), (r * 1.2, y + r * 2.0), (r * 1.2, y + r * 2.12)], n, c, turn=math.pi / n, angle=20)
            y += r * 2.1
        k.turned(m, [(r * 1.18, y), (r * 1.3, y + r * 0.3), (r * 1.2, y + r * 0.7), (r * 0.72, y + r * 1.15), (r * 0.3, y + r * 1.45), (r * 0.2, y + r * 1.8), (r * 0.1, y + r * 2.2)], 12, c, angle=30)
        g = self.m["gold"] if gold else m
        k.turned(g, [(0.02, y + r * 2.1), (r * 0.17, y + r * 2.35), (0.02, y + r * 2.6)], 8, c, angle=60)
        k.pipe(self.m["iron"], [(x, y + r * 2.2, z), (x, y + r * 3.5, z)], 0.035, 4)
        k.box(g, (0.5, 0.26, 0.04), (x + 0.27, y + r * 3.1, z))


def gate(b, wide, long, eave, half, spring, sides, roof, foot=-5.0, corner=0.9):
    """A gate tower with its road through it along x. sides: { 'n' ( +x ), 's', 'e', 'w' : how that wall is drawn }; roof( top of the walls )."""
    k, m = b.k, b.m
    X, Z = long / 2, wide / 2
    for side, nx in (("n", 1), ("s", -1)):
        F = facing(nx * X, 0, nx, 0)
        plain = sides[side]
        top = spring + half + 1.3
        for a, c in ((-Z, -half - 0.02), (half + 0.02, Z)):
            wall(k, m["rubble"], F, a, c, foot, top, 0, 3)
        k.arch(m["rubble"], F, -half - 0.02, half + 0.02, -0.4, top, 0, half, spring, -0.4, X, 12, (0.42, 0.1), None, False, m["rubble"])
        if plain == "rubble":
            wall(k, m["rubble"], F, -Z, Z, top, eave, 0, 3)
        else:
            for a, c in ((-Z, -Z + corner), (Z - corner, Z)):
                wall(k, m["quoin"], F, a, c, top, eave, 0, 3)
            wall(k, m[plain], F, -Z + corner, Z - corner, top, eave, 0.02, 3)
            n = round((eave - top) / 0.95)     # the corner stones, long and short
            for i in range(n):
                for e in (-1, 1):
                    k.box(m["quoin"], (0.5, 0.5, 0.06), (e * (Z - corner - 0.12 * (i % 2)), top + 0.2 + i * 0.95, 0.03), F)
    for side, nz in (("e", 1), ("w", -1)):
        F = facing(0, nz * Z, 0, nz)
        wall(k, m[sides[side]], F, -X, X, foot, eave, 0, 3)
        for y in (eave * 0.42, eave * 0.66, eave - 2.4):
            b.window(F, 0.3, y, 0.6, 0.9, bars=(0, 0), frame=m["quoin"])
    box = [(X, -Z), (X, Z), (-X, Z), (-X, -Z)]
    k.band(m["quoin"], box, [(0, eave - 0.45), (0.2, eave - 0.25), (0.35, eave), (0, eave + 0.1)])
    roof(eave)


def swept(b, X, Z, y, rows, m=None):
    """A roof over a box: rows of ( how much of the box is left, height over y )."""
    b.k.grid(m or b.m["tile"], [[(x * q + (0.5 if x > 0 else -0.5) * o, y + h, z * q + (0.5 if z > 0 else -0.5) * o) for x, z in ((X, -Z), (X, Z), (-X, Z), (-X, -Z))] for q, h, o in rows], True, 15)


def siebersturm():
    b = Burg()
    k, m = b.k, b.m
    W, L, E = 8.7, 8.4, 23.4

    def roof(y):
        swept(b, L / 2, W / 2, y, [(1, -0.1, 1.2), (0.62, 1.7, 0), (0.36, 3.3, 0), (0.2, 4.7, 0)])
        k.box(m["slate"], (1.9, 0.5, 1.9), (0, y + 4.4, 0))
        b.cupola(0, y + 4.8, 0, 0.85, m["slate"])
    gate(b, W, L, E, 2.35, 3.1, {"n": "white", "s": "rubble", "e": "rubble", "w": "rubble"}, roof)
    F, G = facing(L / 2, 0, 1, 0), facing(-L / 2, 0, -1, 0)
    for y in (9.0, 19.6):
        b.window(F, 0, y, 0.95, 1.5, 0.03, m["wood"], (1, 1))
    for H, y in ((F, 15.6), (G, 15.2)):
        k.box(m["dial"], (2.9, 2.9, 0.12), (0, y - 1.45, 0.06), H)
        k.grid(m["pink"], [[H(math.cos(TAU * i / 24) * r, y + math.sin(TAU * i / 24) * r, 0.14) for i in range(24)] for r in (1.38, 1.05)], True, 20)
        clockface(k, m["blue"], m["gold"], m["gold"], H, y, 0.72, 0.14)
        for i in range(12):
            a = TAU * i / 12
            b.bar(H, (math.sin(a) * 1.1, y + math.cos(a) * 1.1), (math.sin(a) * 1.33, y + math.cos(a) * 1.33), 0.09, 0.03, m["iron"], 0.14)
        for e in (-1, 1):
            k.box(m["dark"], (0.55, 0.75, 0.05), (e * 2.0, y - 0.45, 0.03), H)
            k.box(m["quoin"], (0.85, 0.16, 0.12), (e * 2.0, y - 0.62, 0.06), H)
    for e in (-1, 1):
        b.window(G, e * 1.6, 20.6, 0.6, 0.8, bars=(0, 0), frame=m["quoin"])
        k.box(m["quoin"], (0.7, 0.5, 0.5), (e * 2.2, 18.9, 0.25), G)
    k.box(m["gold"], (0.85, 1.05, 0.1), (0.9, 9.6, 0.05), G)
    k.pipe(m["iron"], [F(0, 6.6, 0.1), F(0, 6.9, 0.9)], 0.04, 4)
    k.box(m["copper"], (0.36, 0.6, 0.36), (0, 6.1, 0.9), F)
    return b.node("siebersturm", 6)


def kobolzeller():
    b = Burg()
    k, m = b.k, b.m
    W, L, E = 6.3, 5.4, 17.2

    def roof(y):
        swept(b, L / 2, W / 2, y, [(1, -0.1, 0.7), (0.93, 0.5, 0.2), (0.78, 3.0, 0)])
        swept(b, L / 2, W / 2, y + 2.95, [(0.86, 0, 0.3), (0.66, 0.5, 0), (0.06, 4.6, 0)])
        for F in (facing(L / 2 - 0.35, 0, 1, 0), facing(-L / 2 + 0.35, 0, -1, 0)):
            b.dormer(F, 0, y + 0.7, 0.1, 1.0, 1.15)
        k.turned(m["iron"], [(0.1, y + 7.4), (0.05, y + 8.6), (0.16, y + 8.8), (0.02, y + 9.0), (0.02, y + 9.8)], 6, angle=40)
        b.chimney(-0.4, 1.6, y + 2.0, y + 5.4, 0.6, 0.6)
    gate(b, W, L, E, 1.75, 2.5, {"n": "cream", "s": "rubble", "e": "cream", "w": "rubble"}, roof, -6.0, 0.7)
    F = facing(L / 2, 0, 1, 0)
    for y in (6.4, 8.9, 11.5, 14.1):
        b.window(F, 0, y, 0.75, 1.0, 0.03, m["wood"], (1, 1))
    return b.node("kobolzeller-tor", 5)


def ploenlein():
    """The crooked yellow house where the road forks, and what stands round it. Plan from 49.37425, 10.1799 ( x north, z east ); y 0 is the upper road."""
    b = Burg()
    k, m = b.k, b.m
    rnd = random.Random(1385)
    LOW = -8.5

    # ---- the yellow house, its front to the north
    half, deep = 4.05, 9.0
    F = facing(16.2, 11.9, 1, 0)
    b.gable(F, half, deep, LOW, 7.0, 14.6, m["ochre"], m["tile2"], 0.6, 0.27, (0.0, 0.7))
    W = m["wood"]
    for y in (0.3, 3.35, 4.2, 7.0):
        b.bar(F, (-half, y), (half, y), 0.24)
    for s in (-half + 0.12, half - 0.12):
        b.bar(F, (s, 0.2), (s, 7.0), 0.26)
    for s in (-2.45, 2.45, -0.8, 0.8):
        b.bar(F, (s, 0.3), (s, 3.35), 0.18)
    for s in (-2.0, 0.0, 2.0):
        b.bar(F, (s, 4.2), (s, 7.0), 0.18)
    for i, s in enumerate((-1.62, 0.0, 1.62)):
        b.window(F, s, 1.35, 1.2, 1.55, 0, None, (1, 2))
    for e in (-1, 1):
        k.box(m["teal"], (1.0, 1.6, 0.07), (e * 3.05, 1.3, 0.05), F)
    b.flowers(F, -2.4, 2.4, 1.15, rnd)
    for i in range(4):                  # the St Andrew's crosses under the upper row
        c = -3.0 + 2.0 * i
        b.bar(F, (c - 0.85, 3.4), (c + 0.85, 4.9), 0.17)
        b.bar(F, (c + 0.85, 3.4), (c - 0.85, 4.9), 0.17)
    for s in (-2.72, -0.93, 0.93, 2.72):
        b.window(F, s, 5.25, 1.3, 1.4, 0, None, (2, 1))
    b.flowers(F, -3.5, 3.5, 5.05, rnd)
    # the timbers of its gable
    at = lambda y: half * (1 - (y - 7.0) / 7.6) if y > 9.05 else half * mix(1, 0.74, (y - 7.0) / 2.05)  # noqa: E731
    for y in (7.75, 9.55, 11.2, 12.7):
        b.bar(F, (-at(y) + 0.1, y), (at(y) - 0.1, y), 0.2)
    for s, y0, y1 in ((-1.35, 7.0, 9.55), (1.35, 7.0, 9.55), (-2.6, 7.0, 9.3), (2.6, 7.0, 9.3), (0, 7.0, 11.2), (-0.75, 11.2, 12.7), (0.75, 11.2, 12.7), (-1.5, 9.55, 11.2), (1.5, 9.55, 11.2), (0, 12.7, 14.2)):
        b.bar(F, (s, y0), (s, y1), 0.16)
    for e in (-1, 1):
        b.bar(F, (e * 3.3, 7.05), (e * 2.0, 9.5), 0.16)
        b.bar(F, (e * 2.3, 9.6), (e * 0.9, 11.15), 0.16)
        b.bar(F, (e * 0.15, 9.6), (e * 1.4, 11.1), 0.14)
        b.bar(F, (e * 1.15, 11.25), (e * 0.25, 12.65), 0.14)
        b.window(F, e * 0.68, 7.95, 0.95, 1.35, 0.01, None, (1, 1))
    b.window(F, 0, 11.4, 0.85, 1.1, 0.01, None, (1, 1))
    k.turned(m["copper"], [(0.09, 14.7), (0.05, 15.2), (0.2, 15.4), (0.05, 15.65), (0.02, 16.2)], 8, (16.3, 0, 11.9), angle=50)
    # its two sides: plaster over the lower road, a door below
    for z, nz in ((11.9 - half, -1), (11.9 + half, 1)):
        S = facing(16.2 - deep / 2, z, 0, nz)
        for i in range(3):
            s = mix(-deep / 2, deep / 2, (i + 0.5) / 3)
            b.window(S, s, 5.0, 0.9, 1.3, 0, None, (1, 1))
            b.shutters(S, s, 5.0, 0.9, 1.3, m["teal"])
            b.window(S, s, 1.4, 0.8, 1.2, 0, m["wood"], (1, 1))
        if nz < 0:
            k.box(m["teal"], (1.1, 2.1, 0.08), (2.4, -3.0, 0.04), S)
            b.window(S, -1.6, -1.6, 0.9, 1.2, 0, None, (1, 1))
            for y in (3.7, -0.1):          # the little tiled weather roofs over each floor
                k.poly(m["tile2"], S(-deep / 2, y, 0.55), S(deep / 2, y, 0.55), S(deep / 2, y + 0.4, 0), S(-deep / 2, y + 0.4, 0))
            for i in range(26):            # ivy
                k.ball(m["leaf"], rnd.uniform(0.25, 0.5), S(3.6 + rnd.uniform(-0.8, 0.7), rnd.uniform(-2.6, 0.2), 0.1), scale=(1, 1, 0.5), segs=5, rings=3)
    b.chimney(12.4, 9.9, 9.0, 13.2, 0.75, 0.85)

    # ---- the taller pink house behind it
    P = facing(7.3, 11.7, 1, 0)
    b.gable(P, 5.1, 14.0, LOW, 9.0, 17.2, m["pink"], m["tile2"], 0.5, 0.25)
    k.box(m["tile2"], (3.0, 0.2, 0.2), (0, 14.6, 0.05), P)
    b.chimney(4.0, 13.4, 12.0, 17.8)
    for z, nz in ((6.6, -1), (16.8, 1)):
        S = facing(0.4, z, 0, nz)
        for i in range(5):
            for y in (0.9, 3.7, 6.5):
                b.window(S, -5.6 + 2.8 * i, y, 0.95, 1.4, 0, None, (1, 2))
                if nz < 0:
                    b.shutters(S, -5.6 + 2.8 * i, y, 0.95, 1.4, m["shutter"])
        k.box(m["wood"], (1.2, 2.2, 0.1), (4.2, -1.9 if nz > 0 else -4.0, 0.05), S)

    # ---- the green house and the red one, their gables to the lower road
    def neighbour(x, z, half, deep, floor, eave, apex, fill, below, timber, rows, tile):
        G = facing(x, z, 0, 1)
        b.gable(G, half, deep, LOW, eave, apex, fill, tile, 0.5, 0.25, board=timber)
        wall(k, below, G, -half - 0.03, half + 0.03, LOW, floor + 3.1, 0.06, 3)
        rise = apex - eave
        edge = lambda y: half * (1 - (y - eave) / rise) if y > eave + rise * 0.25 else half * mix(1, 0.74, (y - eave) / (rise * 0.25))  # noqa: E731
        levels = [floor + 3.15] + rows + [eave]
        for y in levels:
            b.bar(G, (-half, y), (half, y), 0.26, 0.09, timber)
        for y0, y1 in zip(levels, levels[1:]):
            n = max(3, round(half / 0.95))
            for i in range(n + 1):
                s = mix(-half + 0.12, half - 0.12, i / n)
                b.bar(G, (s, y0), (s, y1), 0.18, 0.06, timber)
            if y1 - y0 < 1.3:            # a band of crosses under the sills
                for i in range(n):
                    p, q = mix(-half + 0.12, half - 0.12, i / n), mix(-half + 0.12, half - 0.12, (i + 1) / n)
                    b.bar(G, (p, y0), (q, y1), 0.14, 0.05, timber)
                    b.bar(G, (q, y0), (p, y1), 0.14, 0.05, timber)
            else:
                for e in (-1, 1):
                    b.bar(G, (e * (half - 0.15), y0), (e * (half - 1.5), y1), 0.17, 0.05, timber)
                for i in range(1, n - 1):
                    b.window(G, mix(-half + 0.12, half - 0.12, (i + 0.5) / n), y0 + 0.35, 2 * half / n - 0.36, min(1.45, y1 - y0 - 0.6), 0.01, timber if timber is m["red"] else None, (1, 2))
        for i in range(1, 4):
            y = eave + rise * 0.22 * i
            b.bar(G, (-edge(y), y), (edge(y), y), 0.2, 0.06, timber)
        for e in (-1, 1):
            b.bar(G, (e * half * 0.78, eave), (e * half * 0.42, eave + rise * 0.42), 0.17, 0.05, timber)
            b.bar(G, (e * half * 0.36, eave), (e * half * 0.36, eave + rise * 0.6), 0.17, 0.05, timber)
            b.bar(G, (e * half * 0.32, eave + rise * 0.44), (0, eave + rise * 0.86), 0.15, 0.05, timber)
            b.window(G, e * half * 0.17, eave + rise * 0.05, half * 0.3, 1.3, 0.01, None, (1, 1))
        b.window(G, 0, eave + rise * 0.47, half * 0.4, 1.15, 0.01, None, (1, 1))
        return G
    G = neighbour(18.4, 4.75, 4.75, 17.0, -3.7, 3.3, 11.8, m["green"], m["green"], m["red"], [], m["tile2"])
    k.box(m["red"], (2.4, 0.5, 0.12), (-2.0, -1.35, 0.1), G)
    b.window(G, -2.0, -3.4, 1.9, 1.9, 0.07, m["wood"], (2, 0))
    k.arch(m["green"], G, 0.4, 3.6, -3.9, -0.9, 2.0, 1.0, -2.2, -3.8, 0.4, 8, (0.25, 0.1), m["pane"])
    b.flowers(G, -3.2, 0.2, 0.0, rnd, 0.05)
    b.flowers(G, 0.6, 3.4, 0.0, rnd, 0.05)
    G = neighbour(26.6, 4.5, 3.75, 19.0, -2.6, 4.6, 12.8, m["cream"], m["orange"], m["red"], [1.6], m["tile"])
    for s in (-1.75, 1.0):
        b.window(G, s, -2.2, 2.0, 2.0, 0.07, m["wood"], (1, 0))
    k.box(m["copper"], (6.6, 0.12, 0.7), (-0.3, 0.05, 0.35), G)
    for x in (18.4, 26.6):
        k.turned(m["iron"], [(0.08, 11.8 if x < 20 else 12.9), (0.18, 12.6 if x < 20 else 13.6), (0.02, 13.0 if x < 20 else 14.0)], 8, (x, 0, 4.9), angle=50)

    # ---- the well before the yellow house: a round stone basin's railing, its column, and the flowers
    c = (19.6, 0, 11.4)
    k.turned(m["quoin"], [(2.55, LOW), (2.5, 0.75), (2.62, 0.8), (2.62, 0.98), (2.2, 0.98), (2.2, 0.6), (0, 0.6)], 10, c, turn=0.3, angle=25)
    for j in range(30):
        a = TAU * j / 30
        k.box(m["iron"], (0.04, 1.15, 0.04), (c[0] + math.cos(a) * 2.4, 0.95, c[2] + math.sin(a) * 2.4))
    for y in (1.15, 2.0):
        k.turned(m["iron"], [(2.42, y), (2.42, y + 0.05), (2.36, y + 0.05), (2.36, y), (2.42, y)], 20, c, angle=30)
    k.turned(m["quoin"], [(0.42, 0.6), (0.42, 1.1), (0.27, 1.25), (0.24, 2.9), (0.4, 3.05), (0.4, 3.35), (0.25, 3.5), (0.34, 3.75), (0.15, 4.1), (0, 4.25)], 10, c, angle=35)
    for i in range(44):
        a, q = rnd.uniform(0, TAU), rnd.uniform(0.9, 2.1)
        k.ball(m["leaf"] if i % 2 else m["bloom"], rnd.uniform(0.16, 0.3), (c[0] + math.cos(a) * q, rnd.uniform(0.85, 1.3), c[2] + math.sin(a) * q), segs=5, rings=3)

    # ---- the long stone trough with its gabled lid, down between the two roads, then posts and a rail
    a, e = (22.6, 12.4), (30.4, 12.3)
    q = math.dist(a, e)
    F = facing((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, -(e[1] - a[1]) / q, (e[0] - a[0]) / q)
    for d in (-0.85, 0.85):
        wall(k, m["rubble"], F, -q / 2, q / 2, LOW, 0.75, d, 3)
        n = 7
        for i in range(n):
            s0, s1 = mix(-q / 2 - 0.1, q / 2 + 0.1, (i + 0.02) / n), mix(-q / 2 - 0.1, q / 2 + 0.1, (i + 0.98) / n)
            k.poly(m["walk"], F(s0, 0.68, d * 1.25), F(s1, 0.68, d * 1.25), F(s1, 1.5, 0), F(s0, 1.5, 0))
    for s in (-q / 2, q / 2):
        k.poly(m["rubble"], F(s, LOW, -0.85), F(s, LOW, 0.85), F(s, 0.75, 0.85), F(s, 1.42, 0), F(s, 0.75, -0.85))
    post = [(32.2, 12.3), (34.2, 12.2), (36.2, 12.0), (38.2, 11.8)]
    for i, (x, z) in enumerate(post):
        k.box(m["quoin"], (0.42, 1.25, 0.42), (x, -0.1, z))
        k.turned(m["quoin"], [(0.3, 1.15), (0.28, 1.25), (0, 1.36)], 4, (x, 0, z), turn=math.pi / 4, angle=20)
    for y in (0.55, 0.95):
        k.pipe(m["iron"], [(x, y, z) for x, z in [(30.4, 12.3)] + post], 0.035, 5)
    for x, z in ((22.2, 14.6), (23.9, 14.4)):       # barrels planted with green things
        k.turned(m["wood"], [(0.42, -0.6), (0.52, 0.45), (0.44, 1.0), (0.38, 1.0), (0.36, 0.9), (0, 0.9)], 12, (x, 0, z), angle=30)
        for y in (0.12, 0.45, 0.78):
            k.turned(m["iron"], [(0.53, y), (0.54, y + 0.07), (0.5, y + 0.07)], 12, (x, 0, z), angle=30)
        for i in range(8):
            k.ball(m["leaf"], rnd.uniform(0.14, 0.26), (x + rnd.uniform(-0.3, 0.3), 1.05 + rnd.uniform(0, 0.3), z + rnd.uniform(-0.3, 0.3)), segs=5, rings=3)
    return b.node("ploenlein", 4.5, (10.0, 10.0))


def markusturm():
    """The Markusturm ( the first wall's own tower ) and the arch beside it with its clock turret. x north, z east; the road runs along z."""
    b = Burg()
    k, m = b.k, b.m
    # the tower
    X0, X1, Z0, Z1, E = -4.0, 3.6, -4.0, 3.8, 20.5
    cx, cz = (X0 + X1) / 2, (Z0 + Z1) / 2
    for x, z, nx, nz, half in ((X1, cz, 1, 0, 3.9), (X0, cz, -1, 0, 3.9), (cx, Z1, 0, 1, 3.8), (cx, Z0, 0, -1, 3.8)):
        F = facing(x, z, nx, nz)
        wall(k, m["rubble"], F, -half, half, -4, E, 0, 3)
        n = 24
        for i in range(n):
            for e in (-1, 1):
                k.box(m["quoin"], (0.75 if i % 2 else 0.5, 0.62, 0.1), (e * (half - (0.375 if i % 2 else 0.25)), mix(0, E - 0.8, i / n), 0.05), F)
        for s, y in ((-1.7, E - 2.2), (1.5, E - 2.2), (0.4, 12.6)):
            b.window(F, s, y, 0.7, 1.0, 0, m["quoin"], (1, 1))
    box = [(X1, Z0), (X1, Z1), (X0, Z1), (X0, Z0)]
    k.band(m["tile2"], box, [(0, E - 0.2), (0.45, E - 0.05), (0.45, E + 0.12), (0, E + 0.3)])
    rows = [(1.0, E + 0.05, 0.55), (0.9, E + 0.9, 0.0), (0.36, E + 6.9, 0.0)]
    k.grid(m["tile"], [[(cx + (x - cx) * q + (o if x > cx else -o), y, cz + (z - cz) * q + (o if z > cz else -o)) for x, z in box] for q, y, o in rows], True, 15)
    k.poly(m["tile2"], *[(cx + (x - cx) * 0.36, E + 6.9, cz + (z - cz) * 0.36) for x, z in box])
    b.chimney(cx + 0.1, cz + 2.35, E + 1.6, E + 5.2, 0.75, 0.6)
    rnd = random.Random(3)                                                   # the storks' nest
    k.turned(m["wood"], [(0.9, E + 7.0), (1.35, E + 7.5), (1.3, E + 7.75), (0.7, E + 7.6), (0, E + 7.55)], 14, (cx, 0, cz), angle=20)
    for i in range(26):
        a = rnd.uniform(0, TAU)
        k.box(m["wood"], (rnd.uniform(0.6, 1.1), 0.05, 0.05), (cx, E + rnd.uniform(7.1, 7.75), cz), lambda s, y, d, a=a, t=rnd.uniform(-0.5, 0.5): (cx + math.cos(a) * 1.25 + math.cos(a + 1.3 + t) * (s - cx), y, cz + math.sin(a) * 1.25 + math.sin(a + 1.3 + t) * (s - cx) + d - cz))
    # the arch over the road
    A0, A1, ZA, ZB, H = -10.6, -4.0, 3.2, 7.4, 12.6
    mid = (A0 + A1) / 2
    for z, nz in ((ZB, 1), (ZA, -1)):
        F = facing(mid, z, 0, nz)
        half = (A1 - A0) / 2
        k.arch(m["pink"], F, -half, half, -4, 7.0, 0, 2.5, 3.0, -4, (ZB - ZA) / 2, 14, (0.5, 0.12), None, False, m["rubble"])
        wall(k, m["pink"], F, -half, half, 7.0, H, 0, 3)
        for e in (-1, 1):
            n = 7
            for i in range(n):
                k.box(m["quoin"], (0.55 if i % 2 else 0.8, 0.5, 0.08), (e * (half - 0.3), mix(-0.5, 6.4, i / n), 0.04), F)
        b.window(F, 0, 8.4, 0.95, 1.2, 0, m["quoin"], (2, 2))
        k.box(m["quoin"], (2.4, 1.0, 0.1), (0, 11.0, 0.05), F)
    for x, nx in ((A0, -1), (A1, 1)):
        wall(k, m["pink"], facing(x, (ZA + ZB) / 2, nx, 0), -(ZB - ZA) / 2, (ZB - ZA) / 2, -4, H, 0, 3)
    c = (mid, 0, (ZA + ZB) / 2)
    ridge, over = (ZA + ZB) / 2, 0.4
    for z in (ZA - over, ZB + over):
        k.poly(m["tile"], (A0 - 0.3, H - 0.05, z), (A1 + 0.3, H - 0.05, z), (A1 + 0.3, H + 1.7, ridge), (A0 - 0.3, H + 1.7, ridge))
    for x in (A0, A1):
        k.poly(m["pink"], (x, H, ZA), (x, H, ZB), (x, H + 1.6, ridge))
    # its turret: a square stage with the dials, an eight-sided one, the copper cap
    S = 1.75
    for z, x, nx, nz in ((ridge + S, mid, 0, 1), (ridge - S, mid, 0, -1), (ridge, mid + S, 1, 0), (ridge, mid - S, -1, 0)):
        F = facing(x, z, nx, nz)
        wall(k, m["quoin"], F, -S, S, H - 0.4, H + 3.2, 0, 3)
        if nz:
            k.box(m["dial"], (2.9, 2.9, 0.1), (0, H + 0.1, 0.05), F)
            clockface(k, m["dial"], m["gold"], m["gold"], F, H + 1.55, 1.12, 0.12)
            for i in range(12):
                a = TAU * i / 12
                b.bar(F, (math.sin(a) * 0.82, H + 1.55 + math.cos(a) * 0.82), (math.sin(a) * 1.05, H + 1.55 + math.cos(a) * 1.05), 0.09, 0.03, m["iron"], 0.12)
    k.turned(m["copper"], [(2.75, H + 3.05), (2.7, H + 3.2), (1.75, H + 3.9)], 4, c, turn=math.pi / 4, angle=20)
    k.turned(m["cream"], [(1.55, H + 3.7), (1.55, H + 6.1)], 8, c, turn=math.pi / 8, angle=20)
    for j in (0, 2, 4, 6):
        b.window(around(TAU * j / 8, 1.55 * math.cos(math.pi / 8), 0, c[0], c[2]), 0, H + 4.5, 0.5, 0.75, 0, m["wood"], (0, 0), False)
    k.turned(m["copper"], [(1.95, H + 6.0), (1.9, H + 6.15), (1.1, H + 7.2), (0.85, H + 7.4)], 8, c, turn=math.pi / 8, angle=20)
    b.cupola(c[0], H + 7.3, c[2], 0.78, m["copper"])
    # the watch house at its foot, on the market side: rubble below, timber above, a hipped roof against the tower
    XA, XB, ZW = -4.1, 3.4, -7.2
    for x, z, nx, nz, half in (((XA + XB) / 2, ZW, 0, -1, (XB - XA) / 2), (XA, (ZW - 4.0) / 2, -1, 0, (-4.0 - ZW) / 2), (XB, (ZW - 4.0) / 2, 1, 0, (-4.0 - ZW) / 2)):
        F = facing(x, z, nx, nz)
        wall(k, m["rubble"], F, -half, half, -4, 3.3, 0, 3)
        wall(k, m["ochre"], F, -half, half, 3.3, 6.2, 0.02, 3)
        for y in (3.4, 6.05):
            b.bar(F, (-half, y), (half, y), 0.24, 0.07)
        n = 6 if nz else 2
        for i in range(n + 1):
            s = mix(-half + 0.12, half - 0.12, i / n)
            b.bar(F, (s, 3.4), (s, 6.1), 0.2, 0.06)
        for a, c in ((-1, 0), (1, 0)) if nz else ():
            b.bar(F, (a * half * 0.31, 3.5), (c, 6.0), 0.2, 0.06)
        if nz:
            b.bar(F, (-half, 4.75), (half, 4.75), 0.18, 0.06)
            for e in (-1, 1):
                k.box(m["dark"], (1.05, 1.15, 0.05), (e * half * 0.5, 4.8, 0.09), F)
                for q in range(5):
                    k.box(m["iron"], (0.05, 1.15, 0.05), (e * half * 0.5 - 0.42 + q * 0.21, 4.8, 0.12), F)
            k.poly(m["wood"], *[F(2.6 + math.cos(math.pi * t / 8) * 0.5, 1.7 + math.sin(math.pi * t / 8) * 0.5, 0.04) for t in range(9)], F(2.1, -0.3, 0.04), F(3.1, -0.3, 0.04))
            k.box(m["quoin"], (2.3, 0.16, 0.5), (-0.7, 0.42, 0.45), F)
            for s in (-1.6, 0.2):
                k.box(m["quoin"], (0.3, 0.75, 0.4), (s, -0.3, 0.45), F)
                k.box(m["dark"], (0.14, 0.8, 0.04), (s, 1.4, 0.02), F)
    foot = [(XB + 0.5, 5.95, -4.0), (XB + 0.5, 5.95, ZW - 0.5), (XA - 0.5, 5.95, ZW - 0.5), (XA - 0.5, 5.95, -4.0)]
    k.grid(m["tile"], [foot, [(XB - 1.4, 9.2, -4.0), (XB - 1.4, 9.2, -4.01), (XA + 2.0, 9.2, -4.01), (XA + 2.0, 9.2, -4.0)]], True, 15)
    b.chimney(0.6, -5.4, 7.2, 10.4, 0.8, 0.7)
    # the inn on its other side, gable to the street: cream plaster, red shutters, window boxes
    a, e = (-3.4, 7.45), (-1.1, 18.9)
    q = math.dist(a, e)
    F = facing((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, -(e[1] - a[1]) / q, (e[0] - a[0]) / q)
    b.gable(F, q / 2, 9.3, -4, 6.9, 15.6, m["cream"], m["tile"], 0.5, 0.2, board=m["wood"])
    for y in (3.35, 6.6, 9.6):
        half = q / 2 if y < 7 else q / 2 * 0.62
        k.box(m["wood"], (half * 2, 0.16, 0.14), (0, y, 0.07), F)
    for y, row, h in ((0.9, (-4.3, -2.6, 3.9), 1.6), (3.95, (-4.4, -1.5, 1.5, 4.4), 1.5), (7.2, (-2.7, 0.0, 2.7), 1.4), (10.4, (-1.0, 1.0), 1.2)):
        for s in row:
            b.window(F, s, y, 1.05, h, 0, None, (1, 2))
            if y > 3:
                b.shutters(F, s, y, 1.0, h, m["shutter"])
            if y < 9:
                b.flowers(F, s - 0.65, s + 0.65, y - 0.15, rnd)
    k.arch(m["quoin"], F, 0.0, 2.6, -0.4, 3.2, 1.3, 0.75, 1.7, -0.4, 0.35, 10, (0.25, 0.08), m["wood"])
    S = lambda s, y, d: F(-q / 2 - d, y, -4.65 + s)  # noqa: E731
    for s in (-3.0, 0.0, 3.0):
        for y in (1.0, 4.0):
            b.window(S, s, y, 1.05, 1.5, 0.02, None, (1, 2))
            b.shutters(S, s, y, 1.0, 1.5, m["shutter"], 0.02)
        b.flowers(S, s - 0.65, s + 0.65, 3.85, rnd)
    for d, y in ((-2.6, 9.0), (-6.0, 9.0), (-4.3, 11.8)):              # dormers in its long roof
        t = 0.74 * (1 - (y - 8.64) / 6.96) * q / 2
        b.dormer(lambda s, yy, o, d=d, t=t: F(-(t + 0.75 + o), yy, d + s), 0, y, 0, 1.2, 1.0, m["cream"])
    return b.node("markusturm", 5)


def rathaus():
    """The town hall: the Renaissance wing on the square with its terrace, the white Gothic one behind with the tower, and the councillors' tavern
    beside them. x north ( 353.7 ), z east; y 0 is the arcade's floor."""
    b = Burg()
    k, m = b.k, b.m
    rnd = random.Random(1572)
    S, T = m["sand"], m["trim"]
    X0, X1, D, E, R = -23.1, 18.5, 13.0, 13.0, 22.0
    mid = (X0 + X1) / 2
    lights = lambda F, s, y, n, h, d=0.0: [b.window(F, s + (i - (n - 1) / 2) * 1.02, y, 0.86, h, d, T, (0, 1), False) for i in range(n)] + [k.box(T, (n * 1.02 + 0.3, 0.16, 0.22), (s, y - 0.16, d + 0.11), F), k.box(T, (n * 1.02 + 0.3, 0.2, 0.26), (s, y + h, d + 0.13), F)]  # noqa: E731

    # ---- the wing on the square: its long front
    F = facing(mid, D, 0, 1)
    L = (X1 - X0) / 2
    wall(k, S, F, -L, L, -5, E, 0, 3.2)
    B = facing(mid, 0, 0, -1)
    wall(k, S, B, -L, L, -5, E, 0, 4)
    k.cornice(T, F, -L, L, [(0, 9.9), (0.16, 10.0), (0.2, 10.2), (0, 10.3)])
    k.cornice(T, F, -L, L, [(0, 12.35), (0.25, 12.6), (0.5, 12.95), (0.5, 13.1), (0, 13.15)])
    at = lambda x: mid - x  # noqa: E731   ( along F, s runs south )
    for y, h in ((7.75, 1.75), (10.65, 1.5)):
        for x, n in ((-19.4, 3), (-15.2, 3), (-10.9, 2), (-6.6, 3), (5.4, 3), (9.7, 2), (13.4, 2), (16.5, 2)):
            lights(F, at(x), y, n, h)
    for j in range(9):                                        # what is seen through the arches
        x = -0.4 + (j - 4) * 4.24
        if j % 2:
            k.box(m["wood"], (1.7, 2.9, 0.1), (at(x), 0, 0.05), F)
        else:
            lights(F, at(x), 1.1, 2, 1.9)
    # the terrace over nine rusticated arches
    A = facing(-0.4, 16.2, 0, 1)
    P = 4.24
    for j in range(9):
        c = (j - 4) * P
        k.arch(S, A, c - P / 2, c + P / 2, -5, 5.55, c, 1.38, 2.75, 0, 0.9, 12, (0.34, 0.1), None, True, m["quoin"])
        k.box(T, (0.42, 0.62, 0.3), (c, 3.95, 0.15), A)
        for i in range(6):
            for e in (-1, 1):
                k.box(T, (0.62, 0.3, 0.12), (c + e * (P / 2 - 0.32), 0.1 + i * 0.52, 0.06), A)
        if j == 4:
            k.box(m["wood"], (2.5, 3.9, 0.1), (c, 0, -0.55), A)
    W = 4.5 * P
    k.cornice(T, A, -W, W, [(0, 5.3), (0.12, 5.4), (0.3, 5.75), (0.36, 6.0), (0, 6.05)])
    k.poly(m["quoin"], A(-W, 6.02, 0.1), A(W, 6.02, 0.1), A(W, 6.02, -3.2), A(-W, 6.02, -3.2))
    k.poly(m["quoin"], A(-W, 5.5, -3.2), A(W, 5.5, -3.2), A(W, 5.5, 0), A(-W, 5.5, 0))
    for e in (-1, 1):
        k.arch(S, facing(-0.4 + e * W, 14.6, e, 0), -1.6, 1.6, -5, 6.0, 0, 0.95, 2.6, 0, 0.5, 8, (0.25, 0.08), None, True, m["quoin"])
        k.box(T, (0.2, 1.3, 3.0), (-0.4 + e * W, 6.0, 14.7))
    k.box(T, (2 * W, 0.16, 0.34), (0, 6.03, 0.0), A)
    k.box(T, (2 * W, 0.2, 0.42), (0, 7.12, 0.0), A)
    for j in range(10):
        k.box(S, (0.5, 1.4, 0.46), ((j - 4.5) * P, 6.0, 0.02), A)
        k.ball(T, 0.26, A((j - 4.5) * P, 7.62, 0.02), segs=8, rings=5)
    for j in range(9):
        for i in range(9):
            k.box(T, (0.16, 0.95, 0.16), ((j - 4) * P + (i - 4) * 0.42, 6.18, 0.0), A)
    k.poly(T, A(-2.4, 5.95, 0.42), A(2.4, 5.95, 0.42), A(0, 7.7, 0.42))         # the pediment over the middle door
    for e in (-1, 1):
        k.grid(T, [[A(e * 2.5, 5.95, d) for d in (0.0, 0.55)], [A(0, 7.85, d) for d in (0.0, 0.55)]], angle=20)
    k.ball(m["quoin"], 0.42, A(0, 6.6, 0.45), scale=(1, 1.2, 0.5), segs=10, rings=6)
    for i in range(18):                                       # the long steps down to the square
        k.box(m["walk"], (2 * W + 0.6, 0.18, 0.34), (0, -0.18 * (i + 1), 0.17 + 0.32 * i), A)
        k.box(m["walk"], (0.32, 0.18, 3.6), (-0.4 - W - 0.16 - 0.32 * i, -0.18 * (i + 1), 14.6))

    # its roof, red tiles with two rows of little green-hatted dormers
    rx = [mix(X0 + 0.5, X1 - 0.5, i / 9) for i in range(10)]
    for e in (-1, 1):
        k.grid(m["tile"], [[(x, y, D / 2 + e * d) for x in rx] for d, y in ((D / 2 + 0.55, E + 0.08), (D / 2 - 0.6, E + 1.3), (D / 4, (E + R) / 2 + 0.3), (0, R))], angle=15)
    k.pipe(m["tile"], [(X0 + 0.5, R + 0.05, D / 2), (X1 - 0.5, R + 0.05, D / 2)], 0.15, 6)
    for y, xs in ((14.9, (-19.0, -14.6, -10.2, -5.8, 4.6, 8.6, 12.6, 16.2)), (17.7, (-17.0, -12.6, -8.2, 6.4, 10.4, 14.2))):
        z = D / 2 + (R - y) / (R - E) * D / 2 + 0.25
        for x in xs:
            G = facing(x, z, 0, 1)
            k.box(S, (0.95, 0.95, 1.4), (0, y, -0.7), G)
            b.window(G, 0, y + 0.12, 0.6, 0.68, 0.0, m["wood"], (1, 0), False)
            k.turned(m["copper"], [(0.85, y + 0.93), (0.8, y + 1.05), (0.35, y + 1.35), (0.12, y + 1.6), (0.04, y + 2.0)], 8, (x, 0, z - 0.45), turn=math.pi / 8, angle=30)

    # ---- its two gables: orders of pilasters, scrolls and spikes, a figure on the top
    def gablet(G, half, front):
        wall(k, S, G, -half, half, -5, E, 0, 3.2)
        for y0, y1 in ((9.9, 10.3), (12.55, 13.15), (6.55, 6.95)):
            k.cornice(T, G, -half, half, [(0, y0), (0.2, y0 + 0.12), (0.34, y1), (0, y1 + 0.05)])
        for y, h in ((7.75, 1.75), (10.65, 1.5)):
            for s, n in ((-3.9, 3), (0.0, 3), (3.9, 3)):
                lights(G, s, y, n, h)
        for s in (-half + 0.35, -2.0, 2.0, half - 0.35):
            for y0, y1 in ((7.0, 9.9), (10.3, 12.55)):
                k.box(T, (0.42, y1 - y0, 0.16), (s, y0, 0.08), G)
        for s, y in ((-4.2, 3.6), (4.2, 3.6), (0.6, 3.6)) if front else ():
            lights(G, s, y - 0.4, 2, 2.0)
        if front:                                             # the south door between its columns
            c = 1.6
            k.box(m["wood"], (1.9, 3.4, 0.12), (c, -2.4, 0.06), G)
            for e in (-1, 1):
                k.box(T, (0.55, 3.6, 0.5), (c + e * 1.4, -2.4, 0.25), G)
            k.box(T, (3.8, 0.5, 0.65), (c, 1.2, 0.32), G)
            k.poly(T, G(c - 1.95, 1.7, 0.6), G(c + 1.95, 1.7, 0.6), G(c, 2.8, 0.6))
            for e in (-1, 1):
                k.grid(T, [[G(c + e * 2.0, 1.68, d) for d in (0.0, 0.7)], [G(c, 2.88, d) for d in (0.0, 0.7)]], angle=20)
        tiers = [(5.55, 13.15, 15.75), (4.05, 15.75, 18.3), (2.6, 18.3, 20.7), (1.3, 20.7, 22.7)]
        last = half
        for i, (w, y0, y1) in enumerate(tiers):
            k.box(S, (2 * w, y1 - y0, 0.8), (0, y0, -0.4), G)
            k.box(T, (2 * w + 0.5, 0.34, 1.1), (0, y1 - 0.3, -0.35), G)
            n = 6 - i if i < 3 else 2
            for j in range(n + 1 if i < 3 else 3):
                s = mix(-w + 0.22, w - 0.22, j / (n if i < 3 else 2))
                k.box(T, (0.34, y1 - y0 - 0.3, 0.14), (s, y0, 0.07), G)
            for j in range(n):
                if i < 3:
                    b.window(G, mix(-w + 0.22, w - 0.22, (j + 0.5) / n), y0 + 0.5, 0.95, 1.25, 0.01, T, (1, 1), False)
            for e in (-1, 1):                                 # a scroll and a spike at each end
                r = last - w
                line = [(w, y0), (last - 0.1, y0), (last - 0.08, y0 + 0.45), (last - r * 0.45, y0 + 0.62), (w + r * 0.28, y0 + 1.15), (w + 0.1, y1 - 0.75), (w, y1 - 0.5)]
                for d in (-0.05, -0.65):
                    k.poly(T, *[G(e * s, y, d) for s, y in line])
                k.grid(T, [[G(e * s, y, d) for s, y in line[1:]] for d in (-0.05, -0.65)], angle=40)
                k.pipe(T, [G(e * (last - 0.42), y0 + 0.5, 0.04), G(e * (last - 0.42), y0 + 0.5, -0.74)], 0.36, 10)
                k.turned(T, [(0.2, y1), (0.2, y1 + 0.25), (0.1, y1 + 0.35), (0.16, y1 + 0.5), (0.02, y1 + 1.35)], 6, G(e * (w - 0.1), 0, -0.3), angle=30)
            last = w
        k.poly(T, G(-1.5, 22.72, 0.12), G(1.5, 22.72, 0.12), G(0, 23.5, 0.12))
        for e in (-1, 1):
            k.grid(T, [[G(e * 1.6, 22.68, d) for d in (0.2, -0.8)], [G(0, 23.56, d) for d in (0.2, -0.8)]], angle=20)
    G = facing(X0, D / 2, -1, 0)
    gablet(G, D / 2, True)
    q = G(0, 23.4, -0.3)
    statue(k, m["quoin"], q, 1.9, math.pi, triangles=360)
    N = facing(X1, D / 2, 1, 0)
    gablet(N, D / 2, False)

    # the eight-sided oriel on the corner to the square
    o = (X0 + 0.1, 0, D - 0.1)
    rings = [(0.15, 2.0), (0.5, 2.5), (0.7, 2.6), (1.25, 3.7), (1.45, 3.8), (2.0, 4.9), (2.05, 5.2)]
    k.turned(T, rings, 16, o, angle=40)
    tall = [5.2, 7.5, 9.9, 12.4, 15.4, 18.3]
    k.turned(S, [(2.05, y) for y in tall], 8, o, turn=math.pi / 8, angle=20)
    for y in (6.6, 9.9, 12.6, 15.2):
        k.turned(T, [(2.06, y), (2.26, y + 0.12), (2.3, y + 0.3), (2.06, y + 0.38)], 8, o, turn=math.pi / 8, angle=30)
    k.turned(T, [(2.06, 17.8), (2.3, 18.0), (2.5, 18.3), (2.5, 18.45), (2.0, 18.5)], 8, o, turn=math.pi / 8, angle=30)
    for j in (1, 2, 3, 4, 5):
        H = around(TAU * j / 8, 2.05 * math.cos(math.pi / 8), 0, o[0], o[2])
        for y, h in ((7.75, 1.7), (10.65, 1.5), (13.4, 1.4), (15.9, 1.5)):
            b.window(H, 0, y, 0.95, h, 0, T, (1, 1), False)
    k.turned(m["copper"], [(2.45, 18.4), (2.5, 18.9), (2.35, 19.6), (1.7, 20.4), (0.85, 20.9), (0.45, 21.3), (0.3, 21.8), (0.12, 22.2)], 16, o, angle=35)
    k.turned(m["gold"], [(0.02, 22.1), (0.24, 22.4), (0.02, 22.7)], 8, o, angle=60)
    k.pipe(m["iron"], [(o[0], 22.4, o[2]), (o[0], 25.0, o[2])], 0.05, 5)

    # the stair tower in the middle of the front, five storeys of slanting windows and a green helmet
    c = (-0.4, 0, D + 0.35)
    r = 2.95
    k.turned(S, [(r, y) for y in (-3, 0, 3, 6.05, 8.8, 11.6, 14.4, 17.2, 19.0)], 8, c, turn=math.pi / 8, angle=20)
    for y in (10.0, 13.0, 16.2):
        k.turned(T, [(r, y), (r + 0.18, y + 0.12), (r + 0.18, y + 0.3), (r, y + 0.36)], 8, c, turn=math.pi / 8, angle=30)
    k.turned(T, [(r, 18.6), (r + 0.25, 18.8), (r + 0.5, 19.2), (r + 0.5, 19.4), (r - 0.4, 19.5)], 8, c, turn=math.pi / 8, angle=30)
    for j in (0, 1, 2, 3, 4):
        H = around(TAU * j / 8, r * math.cos(math.pi / 8), 0, c[0], c[2])
        for i, y in enumerate((7.7, 10.9, 14.0, 16.8)):
            if i < 2 and j in (0, 4):
                continue
            b.window(H, 0, y + (0.25 if j % 2 else 0), 1.25, 1.5, 0, T, (1, 1))
    k.turned(m["copper"], [(r + 0.35, 19.4), (r + 0.3, 19.9), (r - 0.25, 20.9), (r - 1.2, 21.7), (1.05, 22.1), (0.95, 22.3)], 16, c, angle=30)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        k.ball(m["copper"], 0.3, (c[0] + math.cos(a) * (r + 0.25), 19.8, c[2] + math.sin(a) * (r + 0.25)), segs=6, rings=4)
    b.cupola(c[0], 22.2, c[2], 0.85, m["copper"])

    # ---- the white Gothic wing behind, and the tower that stands on its gable
    G = facing(-23.5, -10.2, -1, 0)
    b.gable(G, 9.2, 46.3, -5, 14.0, 30.0, m["white"], m["tile2"], 0.2, 0.26, board=m["quoin"])
    for y, row, h in ((2.6, (-6.6, -3.4, 0.2, 3.6, 6.8), 1.5), (6.4, (-6.8, -3.6, 0, 3.6, 6.8), 1.5), (10.2, (-6.8, -3.6, 0, 3.6, 6.8), 1.5), (14.6, (-5.6, -3.7, 3.7, 5.6), 1.2), (18.4, (-3.9, 3.9), 1.1)):
        for s in row:
            b.window(G, s, y, 1.1, h, 0.0, m["quoin"], (1, 1))
    k.arch(m["quoin"], G, 2.2, 5.6, -4, 1.9, 3.9, 1.1, -0.4, -4, 0.4, 8, (0.35, 0.1), m["wood"], rise=1.35)
    for e, z in ((-1, -19.4), (1, -1.0)):
        for i in range(12):
            b.window(facing(-20 + i * 3.7, z, 0, e), 0, 10.4, 1.0, 1.5, 0, m["quoin"], (1, 1))
    cx, cz, w = -20.9, -10.2, 2.65
    for nx, nz in ((-1, 0), (1, 0), (0, 1), (0, -1)):
        H = facing(cx + nx * w, cz + nz * w, nx, nz)
        wall(k, m["white"], H, -w, w, 14, 46.4, 0.0 if nx >= 0 else 0.02, 3)
        for e in (-1, 1):
            k.box(m["quoin"], (0.32, 32.2, 0.1), (e * (w - 0.16), 14.2, 0.05), H)
        for y in (30.4, 36.6):
            k.box(m["quoin"], (2 * w + 0.3, 0.3, 0.24), (0, y, 0.12), H)
        for s in (-0.95, 0.95):                               # tall blind windows under the gallery
            lancet(k, m["quoin"], m["pane"], H, s, 38.6, 42.6, 0.5, 0.04, 0.12)
        b.window(H, 0, 32.4, 0.7, 1.8, 0.02, m["quoin"], (0, 1))
        b.window(H, 0, 25.6, 0.6, 1.4, 0.02, m["quoin"], (0, 1))
        for j in range(7):
            k.box(m["quoin"], (0.3, 0.7, 0.6), (mix(-w + 0.15, w - 0.15, j / 6), 45.7, 0.3), H)
        k.box(m["quoin"], (2 * w + 1.5, 0.3, 0.8), (0, 46.4, 0.35), H)
        k.box(m["quoin"], (2 * w + 1.5, 0.2, 0.22), (0, 47.7, 0.64), H)
        for j in range(12):
            k.box(m["quoin"], (0.13, 1.05, 0.13), (mix(-w - 0.6, w + 0.6, j / 11), 46.7, 0.64), H)
        for e in (-1, 1):
            k.turned(m["quoin"], [(0.26, 46.7), (0.26, 48.1), (0.34, 48.2), (0.02, 49.5)], 4, H(e * (w + 0.64), 0, 0.64), turn=math.pi / 4, angle=20)
    k.poly(m["quoin"], *[(cx + a * (w + 0.7), 46.7, cz + e * (w + 0.7)) for a, e in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
    t = (cx, 0, cz)
    k.turned(m["white"], [(2.0, 46.6), (2.0, 49.6), (2.0, 52.4)], 8, t, turn=math.pi / 8, angle=20)
    for j in range(8):
        H = around(TAU * j / 8, 2.0 * math.cos(math.pi / 8), 0, cx, cz)
        lancet(k, m["quoin"], m["pane"], H, 0, 48.6, 51.2, 0.42, 0.04, 0.12)
    k.turned(m["quoin"], [(2.0, 52.2), (2.35, 52.5), (2.35, 52.75), (1.9, 52.8)], 8, t, turn=math.pi / 8, angle=30)
    k.turned(m["slate"], [(2.3, 52.7), (2.35, 53.3), (2.0, 54.3), (1.3, 55.0), (1.1, 55.3)], 16, t, angle=30)
    b.cupola(cx, 55.2, cz, 0.95, m["slate"])

    # ---- the councillors' tavern across the way: white, stepped in curves, three dials and a green bell-cote
    F = facing(14.6, 32.7, -1, 0)
    half = 6.35
    W = m["white"]
    line = [(half, 8.9), (half, 9.6), (5.95, 10.1), (5.75, 11.3), (5.1, 12.0), (4.75, 12.2), (4.65, 13.2), (3.9, 14.6), (3.4, 14.9), (3.3, 15.8), (2.5, 17.2), (2.0, 17.5), (1.8, 18.5), (1.1, 19.4)]
    wall(k, W, F, -half, half, -5, 8.9, 0, 3)
    for (s0, y0), (s1, y1) in zip(line, line[1:]):
        if y1 > y0:
            for a in range(4):
                p, q = -1 + a / 2, -0.5 + a / 2
                k.poly(W, F(p * s0, y0, 0), F(q * s0, y0, 0), F(q * s1, y1, 0), F(p * s1, y1, 0))
    for e in (-1, 1):
        k.grid(m["quoin"], [[F(e * s, y, d) for s, y in line] for d in (0.1, -0.7)], angle=25)
        k.grid(m["quoin"], [[F(e * (s + o), y, 0.1) for s, y in line] for o in (0, -0.24)], angle=25)
    for y, s in ((4.6, half), (6.4, half), (8.8, half), (12.05, 5.0), (14.75, 3.7), (17.35, 2.3)):
        k.box(m["quoin"], (2 * s, 0.2, 0.2), (0, y, 0.1), F)
    for s in (-4.1, 0, 4.1):
        for i in (-1, 0, 1):
            b.window(F, s + i * 0.98, 1.3, 0.9, 2.3, 0, None, (0, 1), i == 0)
    for i in range(8):
        s = -4.9 + 1.4 * i
        b.window(F, s, 6.85, 0.95, 1.4, 0, None, (1, 1))
        b.flowers(F, s - 0.55, s + 0.55, 6.72, rnd)
    for y, row in ((9.4, (-3.9, 3.9)), (12.6, (-2.9, 2.9)), (15.1, (-1.95, 1.95))):
        for s in row:
            b.window(F, s, y, 0.85, 1.25, 0, None, (1, 1))
    for y, r, rim in ((16.2, 1.05, "slate"), (13.4, 0.85, "dial"), (10.6, 1.15, "slate")):
        clockface(k, m[rim], m["gold"], m["gold"], F, y, r, 0.1)
        for i in range(12):
            a = TAU * i / 12
            b.bar(F, (math.sin(a) * r * 0.74, y + math.cos(a) * r * 0.74), (math.sin(a) * r * 0.92, y + math.cos(a) * r * 0.92), 0.08, 0.03, m["gold"] if rim == "slate" else m["iron"], 0.12)
    for z, nz in ((32.7 - half, -1), (32.7 + half, 1)):
        H = facing(23.3, z, 0, nz)
        wall(k, W, H, -8.7, 8.7, -5, 8.9, 0, 4)
        for i in range(6):
            for y, h in ((1.4, 1.9), (6.0, 1.5)):
                b.window(H, -7.2 + 2.9 * i, y, 1.0, h, 0, None, (1, 1))
    back = facing(32.0, 32.7, 1, 0)
    k.poly(W, back(-half, -5, 0), back(half, -5, 0), back(half, 8.9, 0), back(0, 18.6, 0), back(-half, 8.9, 0))
    for e in (-1, 1):
        k.grid(m["tile"], [[(x, y, 32.7 + e * s) for x in (15.2, 19, 23, 27, 32.3)] for s, y in ((half + 0.4, 8.7), (half * 0.75, 11.4), (0, 18.6))], angle=15)
    k.box(W, (1.9, 1.0, 1.9), (15.4, 18.9, 32.7))
    b.cupola(15.4, 19.8, 32.7, 1.0, m["copper"])
    return b.node("rothenburg-rathaus", 24, (0, 0))


def cage(b, X, Z, y, tall, n, fill="cream", timber="beam", over=0.3):
    """A tower's timbered top storey: posts, rails, small windows; a corbelled bay in the middle of each side."""
    k, m = b.k, b.m
    X, Z = X + over, Z + over
    k.box(m[timber], (2 * X, 0.3, 2 * Z), (0, y - 0.15, 0))
    for x, z, nx, nz, half in ((X, 0, 1, 0, Z), (-X, 0, -1, 0, Z), (0, Z, 0, 1, X), (0, -Z, 0, -1, X)):
        F = facing(x, z, nx, nz)
        wall(k, m[fill], F, -half, half, y, y + tall, 0, 3)
        for h in (0.1, tall * 0.38, tall - 0.12):
            b.bar(F, (-half, y + h), (half, y + h), 0.22, 0.06, m[timber])
        for i in range(2 * n + 1):
            s = mix(-half + 0.1, half - 0.1, i / (2 * n))
            b.bar(F, (s, y), (s, y + tall), 0.18, 0.05, m[timber])
        for i in range(n):
            s = mix(-half + 0.1, half - 0.1, (i + 0.5) / n)
            b.window(F, s, y + tall * 0.44, 0.8, tall * 0.4, 0.02, m[timber], (1, 1), False)
        k.box(m["quoin"], (1.5, 0.5, 0.5), (0, y - 0.7, 0.1), F)
        k.box(m["quoin"], (0.9, 0.5, 0.35), (0, y - 1.2, 0.05), F)


def rodertor():
    """The Rödertor: the tower in the wall, its timbered fore-gate, the bridge, the second gate and the arch between two round toll houses.
    Plan from 49.376869, 10.183986, x north, z east."""
    b = Burg()
    k, m = b.k, b.m
    # ---- the tower and its fore-gate, on the road's own axis
    t = Burg()
    E = 26.0

    def top(y):
        cage(t, 4.3, 4.1, y, 3.4, 3)
        swept(t, 4.6, 4.4, y + 3.3, [(1, 0, 0.6), (0.7, 1.7, 0), (0.05, 7.2, 0)])
        for nx, nz, d in ((1, 0, 4.4), (-1, 0, 4.4), (0, 1, 4.2), (0, -1, 4.2)):
            F = facing(nx * d, nz * d, nx, nz)
            t.dormer(F, 0, y + 3.4, 0.1, 1.5, 0.9, t.m["cream"])
        t.k.turned(t.m["iron"], [(0.12, y + 10.3), (0.05, y + 11.4), (0.2, y + 11.7), (0.03, y + 11.95), (0.03, y + 13.4)], 8, angle=40)
    gate(t, 8.2, 8.6, E, 1.95, 2.6, {"n": "rubble", "s": "rubble", "e": "rubble", "w": "rubble"}, top)
    F = facing(4.3, 0, 1, 0)
    for y in (13.2, 21.0):
        t.window(F, 0, y, 0.6, 1.1, 0, m["quoin"], (0, 0))
    for s, y in ((0, 16.4), (-1.9, 15.0), (1.9, 15.0)):
        t.k.box(t.m["gold"] if s == 0 else t.m["shutter"], (0.8, 1.0, 0.1), (s, y, 0.05), F)
    # the fore-gate
    x0, x1, half, z0 = 4.3, 14.1, 3.5, 0.6
    G = facing(x1, z0, 1, 0)
    t.k.arch(t.m["quoin"], G, -half, half, -4, 4.3, 0, 1.95, 2.3, -4, 1.0, 12, (0.35, 0.08), None, False, t.m["rubble"])
    for e in (-1, 1):
        H = facing((x0 + x1) / 2, z0 + e * half, 0, e)
        wall(t.k, t.m["rubble"], H, -(x1 - x0) / 2, (x1 - x0) / 2, -4, 4.3, 0, 3)
        for h in (4.3, 7.2):
            t.bar(H, (-(x1 - x0) / 2, h), ((x1 - x0) / 2, h), 0.26, 0.08, t.m["beam"])
        wall(t.k, t.m["cream"], H, -(x1 - x0) / 2, (x1 - x0) / 2, 4.3, 7.3, 0.02, 3)
        for i in range(7):
            s = mix(-(x1 - x0) / 2 + 0.1, (x1 - x0) / 2 - 0.1, i / 6)
            t.bar(H, (s, 4.3), (s, 7.3), 0.2, 0.06, t.m["beam"])
    wall(t.k, t.m["cream"], G, -half, half, 4.3, 7.3, 0.02, 3)
    for h in (4.35, 5.3, 7.15):
        t.bar(G, (-half, h), (half, h), 0.26, 0.08, t.m["beam"])
    for i in range(8):
        s = mix(-half + 0.12, half - 0.12, i / 7)
        t.bar(G, (s, 4.3), (s, 7.3), 0.2, 0.06, t.m["beam"])
    for s in (-1.9, -0.9, 1.7):
        t.window(G, s, 5.45, 0.8, 1.3, 0.03, None, (1, 1))
        for i in range(6):                                    # shutters striped in the town's red and white
            for e in ((-1,) if s < -1.5 else (1,) if s < 0 else (-1, 1)):
                t.k.box(t.m["shutter"] if i % 2 else t.m["sash"], (0.42, 0.217, 0.05), (s + e * 0.64, 5.45 + i * 0.217, 0.07), G)
    ex, ez = half + 0.6, (x0, x1 + 0.6)
    t.k.grid(t.m["tile"], [[(ez[0], 7.15, z0 - ex), (ez[1], 7.15, z0 - ex), (ez[1], 7.15, z0 + ex), (ez[0], 7.15, z0 + ex)], [(ez[0], 8.1, z0 - ex + 0.9), (ez[1] - 1.0, 8.1, z0 - ex + 0.9), (ez[1] - 1.0, 8.1, z0 + ex - 0.9), (ez[0], 8.1, z0 + ex - 0.9)], [(ez[0], 12.9, z0 - 0.02), (x1 - 3.0, 12.9, z0 - 0.02), (x1 - 3.0, 12.9, z0 + 0.02), (ez[0], 12.9, z0 + 0.02)]], True, 15)
    t.chimney(9.0, z0 + 1.2, 10.0, 14.0, 0.6, 0.8)
    b.put(t, 115.3, 0.1, -0.25)

    # ---- the bridge over the moat: its parapets
    def low(a, c, high, thick=0.5, cap="quoin", foot=-4.0, peak=0.0):
        q = math.dist(a, c)
        F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -(c[1] - a[1]) / q, (c[0] - a[0]) / q)
        for d in (-thick / 2, thick / 2):
            wall(k, m["rubble"], F, -q / 2, q / 2, foot, high, d, 4)
        for s in (-q / 2, q / 2):
            k.poly(m["rubble"], F(s, foot, -thick / 2), F(s, foot, thick / 2), F(s, high, thick / 2), F(s, high, -thick / 2))
        if peak:
            for e in (-1, 1):
                k.poly(m[cap], F(-q / 2 - 0.1, high - 0.12, e * (thick / 2 + 0.3)), F(q / 2 + 0.1, high - 0.12, e * (thick / 2 + 0.3)), F(q / 2 + 0.1, high + peak, 0), F(-q / 2 - 0.1, high + peak, 0))
        else:
            k.box(m[cap], (q + 0.1, 0.18, thick + 0.16), (0, high, 0), F)
    ux, uz = -0.545, 0.838
    for e in (-1, 1):
        off = (-uz * e * 3.35, ux * e * 3.35)
        low((-7.9 + off[0], 13.9 + off[1]), (-16.6 + off[0], 27.3 + off[1]), 0.95)

    # ---- the walls of the forecourt and the second gate, timbered over its arch
    for a, c in (((-13.6, 30.2), (-15.3, 43.0)), ((-15.3, 43.0), (-27.2, 42.8)), ((-32.6, 38.8), (-37.4, 35.9)), ((-37.4, 35.9), (-48.4, 31.8))):
        low(a, c, 3.3, 0.8, "tile", -4.0, 0.6)
    g = Burg()
    H = 3.25
    for nx in (1, -1):
        F = facing(nx * 2.35, 0, nx, 0)
        g.k.arch(g.m["quoin"], F, -H, H, -3, 4.2, 0, 2.0, 2.0, -3, 2.35, 12, (0.35, 0.08), None, False, g.m["rubble"])
        wall(g.k, g.m["cream"], F, -H, H, 4.2, 7.0, 0.02, 3)
        for h in (4.25, 5.2, 6.9):
            g.bar(F, (-H, h), (H, h), 0.24, 0.07, g.m["red"])
        for i in range(7):
            s = mix(-H + 0.1, H - 0.1, i / 6)
            g.bar(F, (s, 4.2), (s, 7.0), 0.19, 0.06, g.m["red"])
        for i in (0, 2, 5):
            s = mix(-H + 0.1, H - 0.1, (i + 0.5) / 6)
            g.window(F, s, 5.3, 0.78, 1.3, 0.03, None, (1, 1))
        for e in (-1, 1):
            wall(g.k, g.m["cream"], facing(0, e * H, 0, e), -2.35, 2.35, -3, 7.0, 0, 3)
    swept(g, 2.35, H, 7.0, [(1, -0.1, 0.6), (0.72, 1.2, 0), (0.1, 4.2, 0)])
    b.put(g, 130.0, -30.1, 40.8)

    # ---- the outer gate: a round toll house on either hand, and the great arch with the small one beside it
    def lodge(pts, side):
        cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        ring = []
        for i, a in enumerate(pts):
            c = pts[(i + 1) % len(pts)]
            n = max(1, round(math.dist(a, c) / 1.3))
            ring += [(mix(a[0], c[0], j / n), mix(a[1], c[1], j / n)) for j in range(n)]
        sh = lambda q, o=0.0: [(cx + (x - cx) * q + (x - cx) / max(0.01, math.dist((x, z), (cx, cz))) * o, cz + (z - cz) * q + (z - cz) / max(0.01, math.dist((x, z), (cx, cz))) * o) for x, z in ring]  # noqa: E731
        k.grid(m["tan"], [[(x, y, z) for x, z in ring] for y in (-3, 0.3, 1.8, 3.4)], True, 25)
        k.grid(m["quoin"], [[(x, y, z) for x, z in sh(1, o)] for y, o in ((-3, 0.06), (0.25, 0.06), (0.3, 0.0))], True, 25)
        k.grid(m["tile"], [[(x, y, z) for x, z in sh(q, o)] for q, y, o in ((1, 3.25, 0.5), (0.82, 4.5, 0.0), (0.56, 6.5, 0.0), (0.32, 8.8, 0.0), (0.05, 12.0, 0.0))], True, 28)
        for i in range(0, len(ring), 2):
            row = [sh(q, o)[i] for q, o in ((1, 0.5), (0.82, 0), (0.56, 0), (0.32, 0), (0.05, 0))]
            k.pipe(m["tile2"], [(p[0], y + 0.05, p[1]) for p, y in zip(row, (3.25, 4.5, 6.5, 8.8, 12.0))], 0.13, 5)
        k.turned(m["iron"], [(0.3, 11.7), (0.13, 12.2), (0.1, 12.9), (0.28, 13.2), (0.1, 13.5), (0.03, 13.7), (0.03, 14.5)], 8, (cx, 0, cz), angle=40)
        for i, (a, c) in enumerate(zip(pts, pts[1:] + pts[:1])):          # a small window in every wall
            q = math.dist(a, c)
            nx, nz = -(c[1] - a[1]) / q, (c[0] - a[0]) / q
            if nx * ((a[0] + c[0]) / 2 - cx) + nz * ((a[1] + c[1]) / 2 - cz) < 0:
                nx, nz = -nx, -nz
            F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, nx, nz)
            if q > 2.0:
                b.window(F, 0, 1.15, 0.8, 1.1, 0.02, m["quoin"], (1, 1))
                k.box(m["shutter"], (0.55, 1.1, 0.06), (0.75, 1.15, 0.06), F)
        return cx, cz
    lodge([(-43.6, 49.3), (-47.7, 55.5), (-49.3, 54.6), (-50.5, 52.3), (-50.9, 49.9), (-49.7, 46.2)], -1)
    x, z = lodge([(-32.3, 54.9), (-34.2, 57.2), (-36.9, 59.1), (-39.6, 59.5), (-42.5, 58.7), (-38.2, 52.0)], 1)
    b.chimney(x + 1.5, z - 1.5, 4.5, 8.6, 0.7, 0.8)
    nx, nz = -0.52, 0.854
    F = facing(-45.25 + nx * 0.7, 57.25 + nz * 0.7, nx, nz)
    S = m["quoin"]
    k.arch(S, F, -3.3, 3.6, -3, 7.0, 0.15, 2.45, 3.1, -3, 1.5, 14, None, None, True, S)
    k.box(m["walk"], (7.4, 0.35, 2.0), (0.15, 7.0, -0.75), F)
    k.arch(S, F, -6.0, -3.3, -3, 5.0, -4.7, 0.85, 2.3, -3, 1.2, 10, None, None, True, S)
    k.box(m["walk"], (3.2, 0.3, 1.7), (-4.65, 5.0, -0.6), F)
    k.poly(m["walk"], F(-6.2, 5.3, 0.1), F(-3.3, 5.3, 0.1), F(-3.9, 6.0, 0.1), F(-4.75, 6.4, 0.1), F(-5.6, 6.0, 0.1))
    k.poly(m["walk"], F(-6.2, 5.3, -0.5), F(-3.3, 5.3, -0.5), F(-3.9, 6.0, -0.5), F(-4.75, 6.4, -0.5), F(-5.6, 6.0, -0.5))
    for c, r, spring, n, wide in ((0.15, 2.45, 3.1, 13, 1.25), (-4.7, 0.85, 2.3, 9, 0.7)):     # its rough wedge stones
        for i in range(n):
            a0, a1 = math.pi * (i + 0.06) / n, math.pi * (i + 0.94) / n
            q = r + wide * (1.0 if i % 2 else 0.8)
            pts = [(c + math.cos(a) * w, spring + math.sin(a) * w) for a, w in ((a0, r), (a1, r), (a1, q), (a0, q))]
            pts = [(s, min(y, 6.85 if r > 1 else 4.9)) for s, y in pts]
            mid = (sum(p[0] for p in pts) / 4, sum(p[1] for p in pts) / 4)
            for j in range(4):                                # cut to a point, as diamonds are
                k.poly(S, F(*pts[j], 0.02), F(*pts[(j + 1) % 4], 0.02), F(*mid, 0.3))
        for e in (-1, 1):
            for i in range(round(spring / 0.55)):
                w = 0.75 if i % 2 else 0.95
                w = min(w, wide)
                k.box(S, (w, 0.5, 0.2), (c + e * (r + w / 2), i * 0.55, 0.1), F, 0.8)
    return b.node("rodertor", 7, (-22.0, 26.0))


def weisser():
    """The Weißer Turm: rubble below, plaster and a clock above, a green lantern. The road runs through it along x."""
    b = Burg()
    k, m = b.k, b.m
    X, Z = 3.05, 3.0

    def roof(y):
        for x, z, nx, nz, half in ((X, 0, 1, 0, Z), (-X, 0, -1, 0, Z), (0, Z, 0, 1, X), (0, -Z, 0, -1, X)):
            F = facing(x, z, nx, nz)
            wall(k, m["cream"], F, -half, half, y, y + 5.6, 0.02, 3)
            for e in (-1, 1):
                for i in range(6):
                    k.box(m["quoin"], (0.7 if i % 2 else 0.5, 0.6, 0.1), (e * (half - 0.3), y + 0.2 + i * 0.9, 0.05), F)
            b.window(F, 0, y + 2.2, 0.8, 1.3, 0.02, m["quoin"], (1, 1))
        swept(b, X, Z, y + 5.6, [(1, -0.1, 0.9), (0.94, 0.75, 0)], m["tile2"])
        x, z = X * 0.92, Z * 0.92
        y += 6.1
        for px, pz, nx, nz, half in ((x, 0, 1, 0, z), (-x, 0, -1, 0, z), (0, z, 0, 1, x), (0, -z, 0, -1, x)):
            F = facing(px, pz, nx, nz)
            wall(k, m["cream"], F, -half, half, y, y + 3.6, 0, 3)
            for e in (-1, 1):
                b.window(F, e * 1.95, y + 1.3, 0.7, 1.15, 0, m["quoin"], (1, 1))
            clockface(k, m["dial"], m["blue"], m["gold"], F, y + 1.9, 1.1, 0.06)
            k.grid(m["blue"], [[F(math.cos(TAU * i / 24) * r, y + 1.9 + math.sin(TAU * i / 24) * r, 0.1) for i in range(24)] for r in (1.1, 0.78)], True, 20)
            for i in range(12):
                a = TAU * i / 12
                b.bar(F, (math.sin(a) * 0.82, y + 1.9 + math.cos(a) * 0.82), (math.sin(a) * 1.05, y + 1.9 + math.cos(a) * 1.05), 0.09, 0.03, m["gold"], 0.1)
        swept(b, x, z, y + 3.6, [(1, -0.1, 0.9), (0.5, 1.3, 0), (0.3, 2.2, 0)], m["tile2"])
        k.box(m["copper"], (1.9, 0.4, 1.9), (0, y + 5.6, 0))
        b.cupola(0, y + 5.9, 0, 0.92, m["copper"])
    gate(b, 2 * Z, 2 * X, 16.8, 1.85, 2.6, {"n": "rubble", "s": "rubble", "e": "rubble", "w": "rubble"}, roof, -4)
    for nx in (1, -1):
        F = facing(nx * X, 0, nx, 0)
        for s, y in ((-1.2, 14.8), (0.3, 14.9), (1.3, 14.8), (0.9, 9.2)):
            b.window(F, s, y, 0.5, 0.75, 0, m["quoin"], (0, 0))
        b.window(F, 0.1, 6.8, 0.5, 1.4, 0, m["quoin"], (0, 0), False)
    return b.node("weisser-turm", 5)


def jakob():
    """St James's: two choirs, a long steep roof, two square towers with openwork spires, and the street that goes under the western choir.
    x to the east ( 80.9 ), z to the south."""
    b = Burg()
    k, m = b.k, b.m
    S, T, O = m["church"], m["quoin"], m["old"]
    LOW, EV, RI, H = -6.0, 23.5, 33.0, 5.9
    gothic = lambda F, s, y0, y1, half, bars=2: lancet(k, T, m["pane"], F, s, y0, y1, half, 0.05, 0.24, bars, tuple(mix(y0, y1, t) for t in (0.3, 0.55)))  # noqa: E731

    def strut(F, s, top, w=0.95, d=1.7):
        buttress(k, S, F, s, w, [(LOW, 6.0, d + 0.25), (6.0, 13.0, d), (13.0, top - 2.2, d * 0.62)])
        q = F(s, 0, d * 0.42)
        crocket(k, T, q[0], top - 3.4, q[2], 0.34, 6.2, 4)
    # the two choirs: ( straight from, to, apse's points )
    for x0, x1, e in ((22.3, 38.5, 1), (-24.0, -37.0, -1)):
        nose = [(x1, -H), (x1 + e * 3.45, -2.45), (x1 + e * 3.45, 2.45), (x1, H)]
        bays = 4 if e > 0 else 3
        for side in (-1, 1):
            F = facing((x0 + x1) / 2, side * H, 0, side)
            L = abs(x1 - x0) / 2
            if e > 0:
                wall(k, S, F, -L, L, LOW, EV, 0, 3.4)
            else:                                             # over the street
                F0 = F
                mid = -27.7 - (x0 + x1) / 2
                at = lambda x: (x - (x0 + x1) / 2) * (1 if F0.t[0] > 0 else -1)  # noqa: E731,B023
                c = at(-27.7)
                k.arch(S, F, c - 3.0, c + 3.0, LOW, 7.0, c, 2.1, 2.5, LOW, H, 12, (0.45, 0.12), None, False, m["rubble"])
                wall(k, S, F, -L, c - 3.0, LOW, 7.0, 0, 3.4) if c - 3.0 > -L + 0.05 else None
                wall(k, S, F, c + 3.0, L, LOW, 7.0, 0, 3.4) if c + 3.0 < L - 0.05 else None
                wall(k, S, F, -L, L, 7.0, EV, 0, 3.4)
            step = 2 * L / bays
            for i in range(bays):
                gothic(F, -L + step * (i + 0.5), 8.5 if e > 0 else 11.5, 20.8, 1.05)
            for i in range(bays + 1):
                s = -L + step * i
                if e > 0 and (F(s, 0, 0)[0] < x0 + 0.5) or e < 0 and (F(s, 0, 0)[0] > x0 - 0.5 or abs(F(s, 0, 0)[0] + 27.7) < 2.4):
                    continue
                strut(F, s, EV)
        for a, c in zip(nose, nose[1:]):
            q = math.dist(a, c)
            nx, nz = (c[1] - a[1]) / q * e, -(c[0] - a[0]) / q * e
            F = facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, nx, nz)
            wall(k, S, F, -q / 2, q / 2, LOW, EV, 0, 2.6)
            gothic(F, 0, 8.5, 20.8, 1.05)
        for x, z in nose[1:3]:
            q = math.hypot(x - x1, z)
            strut(facing(x, z, (x - x1) / q, z / q), 0, EV)
        rim = [(x0, -H)] + nose + [(x0, H)]
        band = lambda y0, y1, d: k.band(T, rim if e > 0 else rim[::-1], [(0, y0), (d, y0 + 0.15), (d, y1), (0, y1 + 0.15)])  # noqa: E731,B023
        for y0, y1, d in ((7.4, 7.7, 0.25), (EV - 0.7, EV, 0.4)):
            pts = rim
            for a, c in zip(pts, pts[1:]):
                q = math.dist(a, c)
                nx, nz = (c[1] - a[1]) / q * e, -(c[0] - a[0]) / q * e
                k.box(T, (q + d, y1 - y0, d + 0.1), (0, y0, d / 2 - 0.05), facing((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, nx, nz))
        # its roof, hipped round the end
        apex = x1 - e * 0.6
        out = [(x0, -H - 0.5), (x1 + e * 0.2, -H - 0.5), (x1 + e * 3.95, -2.6), (x1 + e * 3.95, 2.6), (x1 + e * 0.2, H + 0.5), (x0, H + 0.5)]
        k.grid(m["tile"], [[(x, EV + 0.05, z) for x, z in out], [(mix(x, x0 if i in (0, 5) else apex, 0.5), (EV + RI) / 2 + 0.2, z / 2) for i, (x, z) in enumerate(out)], [(x0 if i in (0, 5) else apex, RI, 0) for i in range(6)]], angle=15)
        k.turned(m["iron"], [(0.16, RI - 0.2), (0.08, RI + 1.6), (0.3, RI + 2.0), (0.06, RI + 2.3), (0.03, RI + 4.0)], 8, (apex, 0, 0), angle=40)
    # the nave: its upper walls and windows, the aisles with their long lean-to roofs
    x0, x1, A = -24.0, 22.3, 13.2
    L = (x1 - x0) / 2
    for side in (-1, 1):
        F = facing((x0 + x1) / 2, side * H, 0, side)
        wall(k, S, F, -L, L, 14.5, EV, 0, 3.6)
        xa = 15.65                                            # ( the aisles stop at the towers )
        M = (xa - x0) / 2
        G = facing((x0 + xa) / 2, side * A, 0, side)
        wall(k, S, G, -M, M, LOW, 11.2, 0, 3.6)
        k.box(T, (2 * M, 0.5, 0.5), (0, 10.8, 0.2), G)
        k.box(T, (2 * L, 0.5, 0.45), (0, EV - 0.5, 0.18), F)
        bays = 7
        D = facing((x0 + xa) / 2, side * H, 0, side)
        for i in range(bays):
            s = -M + 2 * M * (i + 0.5) / bays
            gothic(D, s, 17.4, 22.2, 0.8, 1)
            gothic(G, s, 2.6, 9.6, 1.0)
        for i in range(bays + 1):
            s = -M + 2 * M * i / bays
            if G(s, 0, 0)[0] < 15.2:
                buttress(k, S, G, s, 0.9, [(LOW, 5.0, 1.6), (5.0, 9.8, 1.2)])
                q = G(s, 0, 0.5)
                crocket(k, T, q[0], 9.4, q[2], 0.34, 5.6, 4)
                k.pipe(S, [G(s, 12.6, 0.4), D(s, 18.8, 0.0)], 0.34, 4, caps=False)          # a flying arch over the aisle
        k.poly(m["tile"], (x0 - 0.2, 11.2, side * (A + 0.45)), (xa, 11.2, side * (A + 0.45)), (xa, 15.8, side * H), (x0 - 0.2, 15.8, side * H))
        for x, nx in ((x0, -1), (xa, 1)):
            E = facing(x, side * (A + H) / 2, nx, 0)
            w = (A - H) / 2
            wall(k, S, E, -w, w, LOW, 11.2, 0, 3.6)
            up = 1 if E(1, 0, 0)[2] * side < E(-1, 0, 0)[2] * side else -1
            k.poly(S, E(-w, 11.2, 0), E(w, 11.2, 0), E(up * w, 15.8, 0))
            if x < 0:
                gothic(E, 0, 3.0, 9.4, 1.1)
        for e in (0, 1):
            k.grid(m["tile"], [[(mix(x0, x1, i / 8), y, side * z) for i in range(9)] for z, y in ((H + 0.5, EV + 0.05), (H / 2, (EV + RI) / 2 + 0.2), (0, RI))], angle=15) if e == 0 else None
    k.pipe(m["tile2"], [(-36.4, RI + 0.05, 0), (37.9, RI + 0.05, 0)], 0.17, 6)
    # the south porch between the tower and the choir, with its own little roof
    F = facing(25.4, 11.0, 0, 1)
    k.arch(S, F, -2.8, 2.8, LOW, 4.6, 0, 1.6, 2.2, LOW, 2.4, 10, (0.35, 0.1), None, False, m["rubble"], rise=1.3)
    for x, nx in ((22.6, -1), (28.2, 1)):
        wall(k, S, facing(x, 8.5, nx, 0), -2.5, 2.5, LOW, 4.6, 0, 3)
    k.grid(m["tile"], [[(22.2, 4.5, 11.5), (28.7, 4.5, 11.5), (28.7, 4.5, 6.0), (22.2, 4.5, 6.0)], [(24.4, 9.4, 6.4), (26.4, 9.4, 6.4), (26.4, 9.4, 6.0), (24.4, 9.4, 6.0)]], True, 15)
    # the towers
    R = 3.35
    for side, top, tall in ((1, 44.0, 12.8), (-1, 41.8, 12.6)):
        cx, cz = 19.0, side * 9.0
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(cx + nx * R, cz + nz * R, nx, nz)
            wall(k, O, F, -R, R, LOW, 24.5, 0, 3.4)
            wall(k, S, F, -R + 0.12, R - 0.12, 24.5, top, -0.12, 3.2)
            for y in (6.4, 13.0, 19.0, 24.3, 34.0, top - 0.5):
                k.box(T, (2 * R + 0.44, 0.36, 0.34), (0, y, 0.05), F)
            for e in (-1, 1):
                k.box(S, (0.7, top - 25.0, 0.34), (e * (R - 0.4), 24.6, 0.02), F)
                for y0, y1 in ((25.2, 33.6), (34.8, top - 0.9)):
                    lancet(k, T, m["dark"], F, e * 1.12, y0, y1, 0.62, -0.08, 0.16, 1)
            k.box(S, (0.34, top - 25.0, 0.3), (0, 24.6, 0.0), F)
            b.window(F, 0, 15.4, 0.6, 1.7, 0, T, (0, 0))
            if nz == side:
                for s in (-1.6, 1.6):
                    k.box(T, (0.9, 0.3, 0.6), (s, 8.0, 0.3), F)
                    statue(k, T, F(s, 8.3, 0.3), 1.9, math.atan2(nz, nx), triangles=300)
                    crocket(k, T, F(s, 0, 0.3)[0], 10.5, F(s, 0, 0.3)[2], 0.3, 2.3, 2)
            # an openwork parapet
            k.box(T, (2 * R + 0.7, 0.2, 0.24), (0, top + 1.25, 0.2), F)
            for i in range(9):
                c = mix(-R, R, (i + 0.5) / 9)
                k.pipe(T, [F(c - 0.36, top - 0.1, 0.2), F(c, top + 1.2, 0.2), F(c + 0.36, top - 0.1, 0.2)], 0.09, 4, caps=False)
        for a in (-1, 1):
            for e in (-1, 1):
                crocket(k, T, cx + a * (R + 0.05), top - 0.4, cz + e * (R + 0.05), 0.3, 4.4, 3)
        k.poly(m["slate"], *[(cx + a * R, top + 0.05, cz + e * R) for a, e in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
        # the spire: eight ribs with leaves up them, tied by rings of tracery
        r = R * 0.94
        for j in range(8):
            a = TAU * (j + 0.5) / 8
            line = [(cx + math.cos(a) * r * q, top + tall * t, cz + math.sin(a) * r * q) for t, q in ((0, 1), (0.25, 0.72), (0.5, 0.47), (0.75, 0.24), (0.97, 0.05))]
            k.pipe(T, line, [0.24, 0.21, 0.18, 0.15, 0.1], 5)
            for i in range(9):
                t = (i + 0.7) / 9.6
                q = mix(1, 0.05, t) * 0.99 - 0.04 * math.sin(math.pi * t)
                k.turned(T, [(0.02, -0.16), (0.2, 0.02), (0.02, 0.24)], 4, (cx + math.cos(a) * (r * q + 0.24), top + tall * t, cz + math.sin(a) * (r * q + 0.24)), angle=20)
        for t, q in ((0.02, 0.98), (0.2, 0.77), (0.36, 0.605), (0.5, 0.47), (0.64, 0.34), (0.78, 0.215)):
            ring = [(cx + math.cos(TAU * (j + 0.5) / 8) * r * q, top + tall * t, cz + math.sin(TAU * (j + 0.5) / 8) * r * q) for j in range(9)]
            for p, c in zip(ring, ring[1:]):
                k.pipe(T, [p, ((p[0] + c[0]) / 2, p[1] + 0.75 * q + 0.2, (p[2] + c[2]) / 2), c], 0.1, 4, caps=False)
                k.pipe(T, [p, c], 0.1, 4, caps=False)
        k.turned(T, [(0.12, top + tall * 0.95), (0.5, top + tall * 0.975), (0.55, top + tall * 0.99), (0.2, top + tall), (0.3, top + tall + 0.35), (0.02, top + tall + 0.8)], 8, (cx, 0, cz), angle=40)
    return b.node("st-jakob", 16)


BUILD = {"ploenlein": ploenlein, "siebersturm": siebersturm, "kobolzeller-tor": kobolzeller, "markusturm": markusturm, "rothenburg-rathaus": rathaus, "rodertor": rodertor, "weisser-turm": weisser, "st-jakob": jakob}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1274)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

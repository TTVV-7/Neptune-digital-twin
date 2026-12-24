"""City Drive's Avignon: the Popes' Palace, the cathedral beside it and what is left of the Pont Saint-Bénézet.

The palace and the cathedral are drawn in one plan ( x north, z east, from 43.9512, 4.8066 ) and moved to their own middles at the end.
y up, metres; y 0 is 22.5 m above the sea for the palace, 29 m for the cathedral and the river for the bridge.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import level  # noqa: E402
from europe_flanders import lancet, wall  # noqa: E402
from europe_neva import spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, statue  # noqa: E402

MIDDLE = {"palais-des-papes": (-52.0, 76.0), "notre-dame-des-doms": (39.0, 84.0)}


def stones():
    return {
        "stone": mat("av_stone", 0xD6C6A4, 0.94), "old": mat("av_old", 0xBFAE8D, 0.96), "trim": mat("av_quoin", 0xDCCEB0, 0.92), "back": mat("av_inner", 0xC4B391, 0.96),
        "pane": mat("av_pane", 0x2C3236, 0.4, 0.25), "dark": mat("av_dark", 0x1E1C1A, 0.95), "door": mat("av_door", 0x5A2E22, 0.85), "tile": mat("av_tile", 0xB98A66, 0.92),
        "slab": mat("av_slate", 0xA79C86, 0.95), "gold": mat("av_gold", 0xD9A53A, 0.35, 0.85), "iron": mat("av_iron", 0x2A2C2E, 0.6, 0.4), "walk": mat("av_walk", 0xB7AC96, 0.95),
        "shutter": mat("av_shutter", 0xD9DAD2, 0.85), "rubble": mat("av_rubble", 0xC3B596, 0.96),
    }


def pointed(half, n=5, sharp=0.35):
    """A pointed head from its left springing to its right one: ( along, up )."""
    c, r = half * sharp, half * (1 + sharp)
    end = math.acos(c / r)
    left = [(c - r * math.cos(end * i / n), r * math.sin(end * i / n)) for i in range(n + 1)]
    return left + [(-x, y) for x, y in left[-2::-1]]


class Works:
    """Big plain walls with blind arches, battlements and small windows, in the plan's own measures."""

    def __init__(self):
        self.k, self.m = Kit(), stones()

    def to(self, name, reach, floor=0.42, rays=18):
        ox, oz = MIDDLE[name]
        for part in self.k.parts.values():
            part[1][:] = [(p[0] - ox, p[1], p[2] - oz) for p in part[1]]
        return self.k.node(name, reach, floor, rays, broad=True)

    @staticmethod
    def side(a, b, within):
        """The frame of a wall from a to b, facing away from the point `within`, and half its length."""
        cx, cz, q = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.dist(a, b)
        nx, nz = -(b[1] - a[1]) / q, (b[0] - a[0]) / q
        if (cx - within[0]) * nx + (cz - within[1]) * nz < 0:
            nx, nz = -nx, -nz
        return facing(cx, cz, nx, nz), q / 2

    def niche(self, F, s0, s1, y0, y1, c, half, spring, deep=1.1, foot=None, m=None, back=None, step=4.5):
        """A stretch of wall with a tall blind arch sunk in it, pointed at its head."""
        k, m = self.k, m or self.m["stone"]
        foot = y0 if foot is None else foot
        head = [(c + x, spring + y) for x, y in pointed(half)]
        for a, b in ((s0, c - half), (c + half, s1)):
            if b - a > 0.02:
                wall(k, m, F, a, b, y0, y1, 0, step)
        if foot > y0 + 0.02:
            wall(k, m, F, c - half, c + half, y0, foot, 0, step)
            k.poly(m, F(c - half, foot, 0), F(c + half, foot, 0), F(c + half, foot, -deep), F(c - half, foot, -deep))
        k.grid(m, [[F(s, mix(y, y1, t), 0) for s, y in head] for t in (0, 0.5, 1)], angle=20)
        ring = [(c - half, foot), (c - half, mix(foot, spring, 0.5))] + head + [(c + half, mix(foot, spring, 0.5)), (c + half, foot)]
        k.grid(m, [[F(s, y, 0) for s, y in ring], [F(s, y, -deep) for s, y in ring]], angle=30)
        n = max(1, round((spring - foot) / step))
        for j in range(n):
            a, b = mix(foot, spring, j / n), mix(foot, spring, (j + 1) / n)
            k.poly(back or self.m["back"], F(c - half, a, -deep), F(c + half, a, -deep), F(c + half, b, -deep), F(c - half, b, -deep))
        k.poly(back or self.m["back"], *[F(s, y, -deep) for s, y in head])

    def arcade(self, F, s0, s1, y0, y1, arches, deep=1.1, m=None, back=None):
        """Blind arches side by side: [ ( middle, half, springing ) ] in order."""
        cuts = [s0] + [(a[0] + a[1] + b[0] - b[1]) / 2 for a, b in zip(arches, arches[1:])] + [s1]
        for (c, half, spring, *more), a, b in zip(arches, cuts, cuts[1:]):
            self.niche(F, a, b, y0, y1, c, half, spring, deep, more[0] if more else None, m, back)

    def teeth(self, F, half, y, d=0.0, high=1.35, wide=1.55, gap=1.15, thick=0.65, rail=0.9, m=None, slits=False):
        """A parapet and its merlons."""
        k, m = self.k, m or self.m["stone"]
        k.box(m, (2 * half, rail, thick), (0, y, d - thick / 2), F)
        n = max(1, round((2 * half + gap) / (wide + gap)))
        w = (2 * half - gap * (n - 1)) / n
        for i in range(n):
            s = -half + w / 2 + i * (w + gap)
            k.box(m, (w, high, thick), (s, y + rail, d - thick / 2), F)
            if slits and i % 2:
                k.poly(self.m["dark"], F(s - 0.06, y + rail, d + 0.03), F(s + 0.06, y + rail, d + 0.03), F(s + 0.06, y + rail + 0.9, d + 0.03), F(s - 0.06, y + rail + 0.9, d + 0.03))

    def corbelled(self, F, half, y, out=0.75, high=1.9, step=1.75, m=None):
        """A parapet carried out on corbels with small arches between them; its foot at y."""
        k, m = self.k, m or self.m["stone"]
        n = max(2, round(2 * (half + out) / step))
        g = 2 * (half + out) / n
        for i in range(n + 1):
            s = -half - out + g * i
            for j in range(3):
                k.box(m, (0.42, high / 3, out * (j + 1) / 3), (s, y + high * j / 3, out * (j + 1) / 6), F)
        for i in range(n):
            s = -half - out + g * (i + 0.5)
            h = g / 2 - 0.2
            head = [(s + x, y + high - h * 1.35 + v) for x, v in pointed(h, 3)]
            top = [(q, y + high + 0.35) for q, _ in head]
            k.grid(m, [[F(q, v, out) for q, v in head], [F(q, v, out) for q, v in top]], angle=20)
            k.grid(m, [[F(q, v, out) for q, v in head], [F(q, v, 0.0) for q, v in head]], angle=30)
        self.teeth(F, half + out, y + high + 0.3, out, m=m, slits=True)

    def window(self, F, s, y, w=0.95, h=1.5, d=0.0, cross=True, m=None):
        """A small square window with a stone cross in it."""
        k, m = self.k, m or self.m["trim"]
        q = lambda a, b, c, e, o, mm: k.poly(mm, F(s + a, y + c, d + o), F(s + b, y + c, d + o), F(s + b, y + e, d + o), F(s + a, y + e, d + o))  # noqa: E731
        q(-w / 2, w / 2, 0, h, 0.03, self.m["pane"])
        for a, b, c, e in ((-w / 2 - 0.16, -w / 2, -0.16, h + 0.16), (w / 2, w / 2 + 0.16, -0.16, h + 0.16), (-w / 2, w / 2, -0.16, 0), (-w / 2, w / 2, h, h + 0.16)):
            q(a, b, c, e, 0.06, m)
        k.box(m, (w + 0.5, 0.13, 0.16), (s, y - 0.29, d + 0.08), F)
        if cross:
            q(-0.05, 0.05, 0, h, 0.07, m)
            q(-w / 2, w / 2, h * 0.6, h * 0.6 + 0.1, 0.07, m)

    def slit(self, F, s, y, h=1.3, d=0.0, cross=False):
        k = self.k
        k.poly(self.m["dark"], F(s - 0.08, y, d + 0.03), F(s + 0.08, y, d + 0.03), F(s + 0.08, y + h, d + 0.03), F(s - 0.08, y + h, d + 0.03))
        if cross:
            k.poly(self.m["dark"], F(s - 0.3, y + h * 0.55, d + 0.03), F(s + 0.3, y + h * 0.55, d + 0.03), F(s + 0.3, y + h * 0.55 + 0.13, d + 0.03), F(s - 0.3, y + h * 0.55 + 0.13, d + 0.03))

    def tracery(self, F, s, y0, y1, half, d=0.0, bars=1, gable=False):
        """A Gothic window; gable: a hood with leaves up it."""
        lancet(self.k, self.m["trim"], self.m["pane"], F, s, y0, y1, half, d + 0.03, 0.2, bars)
        if gable:
            k, m = self.k, self.m["trim"]
            for e in (-1, 1):
                k.pipe(m, [F(s + e * (half + 0.45), y1 - half * 1.1, d + 0.2), F(s, y1 + half * 0.95, d + 0.25)], 0.12, 5)
                for i in range(4):
                    t = (i + 0.6) / 4.4
                    k.box(m, (0.24, 0.24, 0.24), (s + e * (half + 0.5) * (1 - t), mix(y1 - half * 1.1, y1 + half * 0.95, t) + 0.08, d + 0.22), F)
            k.box(m, (0.3, 0.5, 0.3), (s, y1 + half * 0.95, d + 0.25), F)

    def mass(self, pts, y0, y1, faces=(), top=(), roof="slab", step=4.5, m=None):
        """A building over a plan: its sides plain, or drawn by faces[ i ]( F, half ); battlements ( 't' ) or corbelled ones ( 'c' ) by side."""
        k = self.k
        within = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
        faces, top = dict(faces), dict(top)
        for i, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
            F, half = self.side(a, b, within)
            if i in faces:
                if faces[i]:
                    faces[i](F, half)
            else:
                wall(k, m or self.m["stone"], F, -half, half, y0, y1, 0, step)
            how = top.get(i, top.get("all"))
            if how == "t":
                self.teeth(F, half, y1 - 0.02)
            elif how == "c":
                self.corbelled(F, half, y1 - 1.9)
        if roof:
            y = y1 + (0.55 if top else 0.0)
            if roof == "hip":
                c = [(mix(p[0], within[0], 0.55), y + 2.4, mix(p[1], within[1], 0.55)) for p in pts]
                k.grid(self.m["tile"], [[(p[0], y, p[1]) for p in pts], c], True, 20)
                k.poly(self.m["tile"], *c)
            else:
                k.poly(self.m[roof], *[(p[0], y, p[1]) for p in pts])
        return within


def spire(k, m, x, z, y, r, tall, n=8, knobs=7, turn=0.0):
    """An eight-sided stone spire with leaves up every edge."""
    k.turned(m, [(r * 1.16, y - 0.35), (r * 1.2, y - 0.05), (r * 1.08, y + 0.1), (r * 0.55, y + tall * 0.5), (0.1, y + tall * 0.94), (0.2, y + tall * 0.95), (0.18, y + tall * 0.98), (0.02, y + tall)], n, (x, 0, z), turn=turn, angle=15)
    for j in range(n):
        a = turn + TAU * j / n
        for i in range(knobs):
            t = (i + 0.7) / (knobs + 0.6)
            q = mix(r * 1.08, 0.1, t / 0.94) + 0.06
            F = around(a, q, y + tall * t, x, z)
            k.poly(m, F(-0.1, -0.12, 0), F(0.1, -0.12, 0), F(0.09, 0.14, 0.2), F(-0.09, 0.14, 0.2))
            k.poly(m, F(-0.09, 0.14, 0.2), F(0.09, 0.14, 0.2), F(0.05, 0.2, -0.05), F(-0.05, 0.2, -0.05))


def bartizan(w, x, z, y0, y1, r, n=8, turn=0.0, cone=2.8, m=None, teeth=True, slits=3):
    """A turret hung on a corner: its ribbed cone, its shaft, its own small battlements."""
    k, m = w.k, m or w.m["stone"]
    rings = [(0.12, y0 - cone)]
    for i in range(6):
        q = r * math.sin(math.pi / 2 * (i + 1) / 6)
        rings += [(q, y0 - cone * (1 - (i + 0.6) / 6)), (q + 0.09, y0 - cone * (1 - (i + 1) / 6))]
    k.turned(m, rings, 16, (x, 0, z), angle=30)
    k.turned(m, [(r, mix(y0, y1, i / 4)) for i in range(5)], n, (x, 0, z), turn=turn, angle=20)
    for j in range(n):
        F = around(turn + TAU * (j + 0.5) / n, r * math.cos(math.pi / n), 0, x, z)
        for i in range(slits):
            if (i + j) % 2 == 0:
                w.slit(F, 0, mix(y0, y1, (i + 0.5) / slits), 1.1)
    if teeth:
        k.turned(m, [(r, y1 - 0.4), (r + 0.25, y1), (r + 0.25, y1 + 0.8), (r - 0.3, y1 + 0.8), (r - 0.3, y1)], n, (x, 0, z), turn=turn, angle=20)
        k.poly(w.m["slab"], *[(x + math.cos(turn + TAU * i / n) * r, y1 + 0.1, z + math.sin(turn + TAU * i / n) * r) for i in range(n)])
        for j in range(n):
            F = around(turn + TAU * (j + 0.5) / n, (r + 0.25) * math.cos(math.pi / n), 0, x, z)
            k.box(m, (r * 0.45, 0.85, 0.4), (0, y1 + 0.78, -0.2), F)


def palace():
    """Le Palais des Papes."""
    w = Works()
    k, m = w.k, w.m
    LOW, SILL, STRING = -6.0, 2.6, 13.4

    # ---- the west front of Clement VI's palace: from the angle tower south ( s runs along x, so north is + ).
    a, b = (-42.4, 27.0), (-79.5, 17.0)
    back = [(-75.6, 32.4), (-38.4, 42.4)]

    def front(F, half):
        # u: metres from the angle tower
        at = lambda u: half - u  # noqa: E731
        GATE = 12.8
        rows = [(1.9, 1.75), (7.0, 1.75), (GATE, 2.55), (18.5, 1.85), (23.4, 1.75), (28.3, 1.75), (32.9, 1.75), (36.9, 1.2)]
        arches = [(at(u), h, 12.0 - h * 1.3) for u, h in rows][::-1]
        w.arcade(F, -half, half, LOW, STRING, arches, 1.25)
        wall(k, m["stone"], F, -half, half, STRING, 23.4, 0, 4.5)
        k.cornice(m["trim"], F, -half, half, [(0, STRING - 0.25), (0.28, STRING - 0.05), (0.28, STRING + 0.12), (0, STRING + 0.3)], False)
        w.teeth(F, half, 23.35)
        # the darker, rained-on foot of it
        for u, h in rows:
            if u != GATE:
                w.window(F, at(u), 7.2 if round(u) % 2 else 5.4, 0.8, 1.3, -1.25, cross=False)
        w.tracery(F, at(32.9), 4.4, 9.0, 0.85, -1.25, 1, True)
        # the gate: three orders of moulding, the leaves of the door, the window over it
        c = at(GATE)
        for i, (h, d) in enumerate(((1.6, -1.2), (1.95, -0.95), (2.25, -0.7))):
            ring = [(c - h, SILL)] + [(c + x, SILL + 2.7 + y) for x, y in pointed(h)] + [(c + h, SILL)]
            out = [(c - h - 0.32, SILL)] + [(c + x, SILL + 2.7 + y) for x, y in pointed(h + 0.32)] + [(c + h + 0.32, SILL)]
            k.grid(m["trim"], [[F(s, y, -1.25) for s, y in ring], [F(s, y, d) for s, y in ring], [F(s, y, d) for s, y in out], [F(s, y, -1.25) for s, y in out]], angle=30)
            if i == 0:
                k.poly(m["door"], *[F(s, y, -1.2) for s, y in ring])
                k.box(m["dark"], (0.06, 4.3, 0.06), (c, SILL, -1.16), F)
                for y in (3.6, 4.8, 6.0):
                    k.box(m["iron"], (2.9 if y < 5.5 else 2.3, 0.09, 0.05), (c, y, -1.16), F)
        k.box(m["trim"], (1.5, 1.5, 0.22), (c, 8.05, -1.2), F)
        w.window(F, c, 9.75, 1.5, 1.5, -1.25)
        # the windows with their gables, and the small ones
        for u in (4.2, 20.6):
            w.tracery(F, at(u), 15.3, 19.4, 0.95, 0, 1, True)
        for u, y in ((24.4, 15.7), (29.6, 18.6), (34.0, 15.4), (8.0, 20.2)):
            w.window(F, at(u), y, 0.85, 1.4, cross=False)
        # between the turrets: a box on four little arches, for dropping things on people
        for i in range(5):
            s = c - 1.72 + 0.86 * i
            for j in range(3):
                k.box(m["trim"], (0.3, 0.42, 0.28 * (j + 1)), (s, 14.4 + 0.42 * j, 0.14 * (j + 1)), F)
        for i in range(4):
            s = c - 1.29 + 0.86 * i
            head = [(s + x, 15.55 + y) for x, y in pointed(0.29, 3)]
            k.grid(m["stone"], [[F(q, y, 0.85) for q, y in head], [F(q, 16.3, 0.85) for q, y in head]], angle=20)
            k.grid(m["stone"], [[F(q, y, 0.85) for q, y in head], [F(q, y, 0) for q, y in head]], angle=20)
        k.box(m["stone"], (3.8, 3.3, 0.85), (c, 16.2, 0.425), F)
        k.box(m["trim"], (4.0, 0.25, 1.0), (c, 19.5, 0.5), F)
        for e in (-0.85, 0.85):
            w.slit(F, c + e, 17.2, 1.5, 0.85, True)
        w.tracery(F, c, 20.1, 22.6, 0.75, 0, 1, True)
        # the two turrets, their stone spires
        for e in (-1, 1):
            x, _, z = F(c + e * 3.25, 0, 0.35)
            turn = math.atan2(F.n[1], F.n[0]) + math.pi / 8
            bartizan(w, x, z, 14.0, 27.0, 1.62, turn=turn, cone=3.5, teeth=False, slits=4)
            for j in range(8):
                G = around(turn + TAU * j / 8, 1.62, 0, x, z)
                k.box(m["trim"], (0.22, 13.0, 0.16), (0, 14.0, 0), G)
            k.turned(m["trim"], [(1.62, 25.6), (1.8, 26.0), (1.8, 26.6), (1.95, 27.0)], 8, (x, 0, z), turn=turn, angle=20)
            spire(k, m["old"], x, z, 27.2, 1.68, 6.6, turn=turn)

    w.mass([a, b, *back], LOW, 23.4, {0: front, 1: None, 3: None}, {2: "t"})

    # ---- the angle tower north of it
    def bastion(F, half):
        w.arcade(F, -half, half, LOW, 14.6, [(-0.3, 3.15, 9.6)], 1.3)
        w.niche(F, -half, half, 14.6, 28.0, -0.3, 1.7, 19.4, 0.9, 17.2)
        w.window(F, -0.3, 17.4, 1.0, 1.9, -0.9)
        w.window(F, -0.6, 6.6, 1.0, 1.4, -1.3, cross=False)
        w.slit(F, 3.0, 16.0)
        w.slit(F, 2.6, 23.2)

    def flank(F, half):
        n = 3
        w.arcade(F, -half, half, LOW, 14.6, [(mix(-half, half, (i + 0.5) / n), 2.3, 9.4) for i in range(n)], 1.2)
        wall(k, m["stone"], F, -half, half, 14.6, 28.0, 0, 4.5)
        for i in range(n):
            w.window(F, mix(-half, half, (i + 0.5) / n), 17.6, 1.0, 1.7)
            w.window(F, mix(-half, half, (i + 0.5) / n), 5.4, 0.8, 1.3, -1.2, cross=False)

    tower = [(-29.1, 25.2), (-39.4, 22.5), (-42.9, 27.3), (-46.4, 43.0), (-33.6, 47.0)]
    w.mass(tower, LOW, 28.0, {0: bastion, 4: flank}, {"all": "t"})
    bartizan(w, -29.1, 25.4, 12.6, 28.4, 1.75, cone=3.6, turn=math.pi / 8)

    # ---- the Grande Audience and the Great Chapel over it: the tall south block
    def west(F, half):
        n = 3
        w.arcade(F, -half, half, LOW, STRING + 0.6, [(mix(-half, half, (i + 0.5) / n), 3.05, 8.6) for i in range(n)], 1.6)
        wall(k, m["stone"], F, -half, half, STRING + 0.6, 30.5, 0, 4.5)
        k.cornice(m["trim"], F, -half, half, [(0, STRING + 0.35), (0.3, STRING + 0.55), (0.3, STRING + 0.72), (0, STRING + 0.9)], False)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            w.tracery(F, s, 3.6, 8.8, 1.05, -1.6, 1, i == 1)
            w.window(F, s - 1.5, 17.2, 1.1, 1.8)
            w.window(F, s + 1.7, 21.6, 1.0, 1.6)
        w.tracery(F, 0, 19.4, 27.2, 1.7, 0, 3, False)
        for s, d in ((half - 0.9, 1.0), (-half + 0.9, 1.0)):
            k.box(m["stone"], (1.8, 34.0, d), (s, LOW, d / 2), F)
            k.box(m["trim"], (2.0, 0.4, d + 0.2), (s, 28.0, d / 2), F)

    def south(F, half):
        # four bays between the buttresses, two rows of windows in each
        n = 4
        w.arcade(F, -half, half, LOW, 30.5, [(mix(-half, half, (i + 0.5) / n), 2.75, 23.2) for i in range(n)], 1.7)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            w.tracery(F, s, 15.2, 23.6, 1.15, -1.7, 2)
            w.tracery(F, s, 4.6, 10.4, 1.25, -1.7, 2)
            w.window(F, s, 0.6, 1.0, 1.7, -1.7, cross=False)
            if i:
                q = mix(-half, half, i / n)
                k.box(m["stone"], (1.3, 30.0, 1.0), (q, LOW, 0.5), F)
                k.poly(m["trim"], F(q - 0.65, 24.0, 1.0), F(q + 0.65, 24.0, 1.0), F(q + 0.65, 26.0, 0), F(q - 0.65, 26.0, 0))

    def east(F, half):
        w.arcade(F, -half, half, LOW, 30.5, [(mix(-half, half, (i + 0.5) / 3), 3.2, 22.0) for i in range(3)], 1.4)
        w.tracery(F, 0, 12.0, 23.0, 1.9, -1.4, 3)
        for e in (-1, 1):
            w.window(F, e * half * 0.667, 15.0, 1.1, 1.9, -1.4)
            w.window(F, e * half * 0.667, 7.0, 1.1, 1.9, -1.4)

    w.mass([(-79.5, 16.4), (-107.3, 8.9), (-115.9, 40.3), (-123.3, 67.0), (-95.4, 74.4)], LOW, 30.5, {0: west, 1: south, 3: east}, {0: "t", 1: "t", 2: "t", 3: "t"}, roof="hip")

    # ---- the tower of Saint-Laurent at its south-east corner
    def tall(n, spring, rows=2):
        def draw(F, half, y1=36.5):
            h = min(2.4, half / n * 0.62)
            w.arcade(F, -half, half, LOW, y1, [(mix(-half, half, (i + 0.5) / n), h, spring) for i in range(n)], 1.2)
            for i in range(n):
                for j in range(rows):
                    w.window(F, mix(-half, half, (i + 0.5) / n), mix(9.0, spring - 2.0, j / max(1, rows - 1)), 0.9, 1.7, -1.2)
        return draw
    w.mass([(-116.2, 41.0), (-124.4, 45.0), (-128.7, 51.0), (-131.7, 64.7), (-121.4, 67.4)], LOW, 36.5, {1: None, 2: tall(1, 27.5, 1), 3: tall(1, 27.5, 3)}, {"all": "c"})
    F, half = w.side((-124.4, 45.0), (-128.7, 51.0), (-122.0, 56.0))
    wall(k, m["stone"], F, -half, half, LOW, 36.5, 0, 4.5)

    # ---- Benedict XII's palace: the recessed wing, the Campane tower, the chapel, Trouillas, the wings round the cloister
    def familiers(F, half):
        n = 8
        w.arcade(F, -half, half, LOW, 24.4, [(mix(-half, half, (i + 0.5) / n), 1.25, 19.6, 9.5) for i in range(n)], 0.8)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            w.window(F, s, 14.6, 0.75, 1.2, -0.8, cross=False)
            if i % 2:
                w.window(F, s, 6.4, 0.9, 1.5)
            else:
                w.slit(F, s, 11.0, 1.2, -0.8)
    w.mass([(0.3, 56.7), (-34.9, 52.7), (-36.2, 64.0), (-1.0, 68.0)], LOW, 24.4, {0: familiers}, {0: "t"})

    def campane(F, half):
        wall(k, m["stone"], F, -half, half, LOW, 38.0, 0, 4.5)
        w.window(F, 1.2, 15.4, 1.0, 1.7)
        w.window(F, 1.0, 22.0, 1.0, 1.7)
        w.window(F, -0.5, 30.6, 0.9, 1.5)
        w.slit(F, -3.2, 9.0, 1.4)
        w.slit(F, 2.8, 27.0, 1.4)
    w.mass([(0.3, 56.7), (14.7, 58.3), (13.0, 75.3), (-1.4, 73.6)], LOW, 38.0, {i: campane for i in range(4)}, {"all": "c"})

    def chapel(F, half):
        n = 5
        w.arcade(F, -half, half, LOW, 27.0, [(mix(-half, half, (i + 0.5) / n), 2.3, 20.0) for i in range(n)], 1.6)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            w.tracery(F, s, 12.0, 20.4, 0.9, -1.6, 1)
            q = mix(-half, half, i / n)
            if i:
                k.box(m["stone"], (1.5, 27.0, 1.5), (q, LOW, 0.75), F)
                k.poly(m["trim"], F(q - 0.75, 21.0, 1.5), F(q + 0.75, 21.0, 1.5), F(q + 0.75, 23.6, 0), F(q - 0.75, 23.6, 0))
    w.mass([(13.0, 75.3), (12.6, 119.0), (0.0, 118.0), (0.2, 74.0)], LOW, 27.0, {0: chapel}, {0: "t"}, roof="hip")

    def trouillas(F, half):
        n = max(2, round(half / 3.4))
        w.arcade(F, -half, half, LOW, 42.0, [(mix(-half, half, (i + 0.5) / n), half / n * 0.6, 33.0) for i in range(n)], 1.3)
        for i in range(n):
            w.window(F, mix(-half, half, (i + 0.5) / n), 22.0, 0.9, 1.6, -1.3)
            w.window(F, mix(-half, half, (i + 0.5) / n), 11.0, 0.9, 1.6, -1.3)
    w.mass([(12.8, 119.0), (24.6, 130.9), (20.4, 147.8), (3.6, 142.5), (1.0, 121.0)], LOW, 42.0, {i: trouillas for i in range(5)}, {"all": "c"})

    def garden(F, half):
        n = 11
        w.arcade(F, -half, half, LOW, 25.6, [(mix(-half, half, (i + 0.5) / n), 2.2, 18.6) for i in range(n)], 1.2)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            for y in (8.4, 13.4):
                w.window(F, s, y, 1.0, 1.8, -1.2)
    w.mass([(1.4, 121.0), (3.4, 142.0), (-75.0, 116.6), (-75.5, 96.0)], LOW, 25.6, {1: garden}, {1: "t"}, roof="hip")
    w.mass([(-34.9, 52.7), (-46.4, 43.6), (-57.0, 101.0), (-45.0, 104.0)], LOW, 23.6, (), {1: "t", 3: "t"}, roof="hip")

    def angels(F, half):
        w.arcade(F, -half, half, LOW, 43.5, [(e * half * 0.5, half * 0.33, 34.5) for e in (-1, 1)], 1.3)
        for e in (-1, 1):
            for y in (10.0, 17.0, 26.0):
                w.window(F, e * half * 0.5, y, 1.0, 1.8, -1.3)
    w.mass([(-76.5, 95.0), (-95.6, 95.0), (-94.4, 117.6), (-76.0, 118.6)], LOW, 43.5, {i: angels for i in range(4)}, {"all": "c"})
    # the lower tower between it and the chapel
    w.mass([(-84.0, 74.0), (-101.0, 71.6), (-99.1, 95.0), (-82.0, 95.0)], LOW, 28.0, {1: lambda F, half: tall(3, 20.0, 2)(F, half, 28.0)}, {"all": "t"})
    # the garden terrace on the east, held up by its own wall
    w.mass([(3.6, 142.2), (-11.5, 137.4), (-20.1, 148.4), (-94.6, 118.2), (-75.0, 117.2)], LOW, 6.4, (), {1: "t", 2: "t"}, roof="walk")

    # ---- the court of honour, and the terrace before the gate with its steps
    k.poly(m["walk"], (-40.0, 3.4, 44.0), (-76.0, 3.4, 33.0), (-92.0, 3.4, 73.0), (-80.0, 3.4, 96.0), (-57.0, 3.4, 100.0))
    F, half = w.side(a, b, back[0])
    at = lambda u: half - u  # noqa: E731
    s0, s1, deep = at(25.5), at(-0.5), 7.6
    k.poly(m["walk"], F(s0, SILL, 0), F(s1, SILL, 0), F(s1, SILL, deep), F(s0, SILL, deep))
    G = lambda s, y, d=0.0: F(s, y, d + deep)  # noqa: E731
    wall(k, m["old"], G, s0, s1, LOW, SILL + 0.95, 0, 3.0)
    wall(k, m["old"], G, s0, s1, SILL, SILL + 0.95, -0.45, 6.0)
    k.box(m["trim"], (s1 - s0 + 0.3, 0.18, 0.7), ((s0 + s1) / 2, SILL + 0.93, -0.22), G)
    n = 15
    for i in range(n):
        y = SILL - (i + 1) * (SILL + 0.9) / n
        k.box(m["walk"], (0.42, y - LOW, deep - 0.6), (s0 - 0.21 - i * 0.42, LOW, deep / 2), F)
    top = [(s0, SILL + 0.95), (s0 - n * 0.42, 0.1)]
    for d in (deep, deep - 0.5):
        k.poly(m["old"], F(top[0][0], LOW, d), F(top[1][0], LOW, d), F(top[1][0], top[1][1], d), F(top[0][0], top[0][1], d))
    k.poly(m["trim"], F(top[0][0], top[0][1], deep), F(top[1][0], top[1][1], deep), F(top[1][0], top[1][1], deep - 0.5), F(top[0][0], top[0][1], deep - 0.5))
    return w.to("palais-des-papes", 9.0)


def doms():
    """Notre-Dame des Doms: the Romanesque tower with the gold Virgin, the porch, the nave and its lantern."""
    w = Works()
    k, m = w.k, w.m
    LOW = -7.0

    def round_window(F, s, y, half, high, d=0.0, louvres=False):
        head = [(s - half * math.cos(math.pi * i / 8), y + high - half + half * math.sin(math.pi * i / 8)) for i in range(9)]
        k.poly(m["dark"] if louvres else m["pane"], F(s - half, y, d + 0.03), *[F(q, v, d + 0.03) for q, v in head], F(s + half, y, d + 0.03))
        out = [(s - (half + 0.24) * math.cos(math.pi * i / 8), y + high - half + (half + 0.24) * math.sin(math.pi * i / 8)) for i in range(9)]
        rim, far = [(s - half, y)] + head + [(s + half, y)], [(s - half - 0.24, y)] + out + [(s + half + 0.24, y)]
        k.grid(m["trim"], [[F(q, v, d + 0.03) for q, v in rim], [F(q, v, d + 0.16) for q, v in rim], [F(q, v, d + 0.16) for q, v in far], [F(q, v, d) for q, v in far]], angle=30)
        if louvres:
            for i in range(5):
                k.box(m["slab"], (half * 1.9, 0.07, 0.16), (s, y + (high - half) * (i + 0.5) / 5, d + 0.09), F)

    def ledge(F, half, y, out=0.35, high=0.45):
        k.cornice(m["trim"], F, -half - out, half + out, [(0, y - high), (out * 0.5, y - high * 0.6), (out, y - high * 0.2), (out, y), (0, y + 0.12)], True)

    def lean(F, s0, s1, y0, y1, deep, kind="tile"):
        k.poly(m[kind], F(s0, y0, 0.4), F(s1, y0, 0.4), F(s1, y1, -deep), F(s0, y1, -deep))

    # the tower
    X0, X1, Z0, Z1 = 32.6, 45.4, 55.0, 65.4
    pts = [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)]
    mid = ((X0 + X1) / 2, (Z0 + Z1) / 2)
    w.mass(pts, LOW, 32.0, roof=None)
    for i, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
        F, half = w.side(a, b, mid)
        for y in (17.6, 21.6, 25.7, 29.6, 32.0):
            ledge(F, half, y, 0.5 if y > 31 else 0.3)
        for y in (22.4, 26.5):
            for e in (-1, 1):
                round_window(F, e * half * 0.33, y, 0.72, 2.7, 0, True)
        for s in (-half + 0.45, -half * 0.66, 0, half * 0.66, half - 0.45):      # flat pilasters up the bell stages
            k.box(m["trim"], (0.55, 3.7, 0.16), (s, 17.7, 0.08), F)
            for y in (21.7, 25.8):
                k.box(m["trim"], (0.5, 3.6, 0.14), (s, y, 0.07), F)
        for e in (-1, 1):                 # carved panels beside the lower windows
            k.box(m["trim"], (0.9, 0.9, 0.12), (e * half * 0.83, 24.4, 0.06), F)
    c = (mid[0], 0, mid[1])
    k.turned(m["slab"], [(7.4, 32.1), (3.6, 33.4), (3.4, 33.4)], 4, c, (1.05, 0.92), turn=math.pi / 4, angle=15)
    k.turned(m["trim"], [(3.0, 33.0), (3.0, 34.0), (2.55, 34.2), (2.3, 34.4), (2.3, 37.8), (2.5, 38.0), (2.9, 38.4), (2.95, 38.9), (2.4, 39.2), (1.7, 39.5), (1.5, 40.4), (0, 40.5)], 8, c, turn=math.pi / 8, angle=20)
    for j in range(8):
        F = around(TAU * j / 8, 2.3 * math.cos(math.pi / 8), 0, c[0], c[2])
        round_window(F, 0, 34.9, 0.42, 2.4, 0, True)
        G = around(TAU * (j + 0.5) / 8, 2.32, 0, c[0], c[2])
        k.column(m["trim"], G, 0, 0.05, 34.4, 37.9, 0.17, 6)
    statue(k, m["gold"], (c[0], 40.45, c[2]), 5.8, math.pi, triangles=900)
    k.turned(m["gold"], [(0.62, 45.75), (0.72, 45.8), (0.62, 45.85)], 12, c, angle=60)

    # its shoulders, and the two tall buttresses on the front
    for x0, x1, y1, z0, z1 in ((24.2, X0, 15.8, 59.2, 67.0), (X1, 53.4, 16.4, 57.0, 66.0)):
        w.mass([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], LOW, y1)
        F, half = w.side((x0, z0), (x1, z0), ((x0 + x1) / 2, z1))
        ledge(F, half, y1, 0.3)
        round_window(F, 0, 5.2, 0.6, 2.8)
    F, half = w.side(pts[0], pts[1], mid)
    for e in (-1, 1):
        s = e * (half - 1.1)
        k.box(m["old"], (1.9, 18.6, 1.5), (s, LOW, 0.75), F)
        k.poly(m["trim"], F(s - 0.95, 11.6, 1.5), F(s + 0.95, 11.6, 1.5), F(s + 0.95, 13.8, 0), F(s - 0.95, 13.8, 0))
        for q in (-0.95, 0.95):
            k.poly(m["old"], F(s + q, 11.6, 1.5), F(s + q, 13.8, 0), F(s + q, 11.6, 0))

    # the porch: a Roman temple's front, more or less, round an arch
    P, ph = facing(39.0, 49.4, 0, -1), 5.8
    k.arch(m["stone"], P, -ph, ph, LOW, 7.4, 0, 2.5, 3.6, LOW, 1.4, 10, (0.5, 0.2), None, False, m["back"])
    k.poly(m["dark"], *[P(q, y, -4.4) for q, y in ((-2.6, LOW), (2.6, LOW), (2.6, 6.2), (-2.6, 6.2))])
    k.box(m["door"], (2.9, 4.6, 0.2), (0, 0, -4.2), P)
    for e in (-1, 1):
        k.column(m["trim"], P, e * (ph - 0.55), 0.28, -0.4, 6.5, 0.46, 12)
        k.box(m["trim"], (1.3, 0.7, 0.8), (e * (ph - 0.55), 6.5, 0.3), P)
        x = 39.0 + e * ph
        S = facing(x, 52.6, e, 0)
        wall(k, m["stone"], S, -3.2, 3.2, LOW, 7.4, 0, 4)
        round_window(S, 0, 2.0, 0.7, 3.2)
    k.cornice(m["trim"], P, -ph - 0.4, ph + 0.4, [(0, 7.1), (0.35, 7.3), (0.55, 7.7), (0.55, 7.95), (0, 8.1)], True)
    k.poly(m["stone"], P(-ph, 7.9, 0), P(ph, 7.9, 0), P(0, 11.6, 0))
    ring = lambda r, d: [P(math.cos(TAU * i / 16) * r, 9.3 + math.sin(TAU * i / 16) * r, d) for i in range(16)]  # noqa: E731
    k.poly(m["dark"], *ring(0.62, 0.06))
    k.grid(m["trim"], [ring(0.62, 0.06), ring(0.62, 0.25), ring(1.0, 0.25), ring(1.0, 0)], True, 30)
    for e in (-1, 1):
        k.grid(m["trim"], [[P(e * (ph + 0.6), 7.9 + v, d), P(0, 11.7 + v, d)] for d, v in ((0, -0.1), (0.4, 0.1), (0.5, 0.45), (0, 0.6))], angle=20)
        k.poly(m["slab"], P(e * (ph + 0.6), 8.5, 0.4), P(0, 12.3, 0.4), P(0, 12.3, -6.0), P(e * (ph + 0.6), 8.5, -6.0))
    for i in range(15):                  # the steps up to it
        k.box(m["walk"], (11.6 + i * 0.36, 5.0 - i * 0.18, 0.4), (0, -5.0, 0.6 + i * 0.38), P)

    # the nave, its apse, the lantern over its east end
    N0, N1, E, R = 33.2, 45.0, 19.0, 22.6
    for x, nx in ((N0, -1), (N1, 1)):
        F = facing(x, (Z1 + 112) / 2, nx, 0)
        half = (112 - Z1) / 2
        wall(k, m["stone"], F, -half, half, LOW, E, 0, 4.5)
        ledge(F, half, E, 0.35)
        for i in range(6):
            s = mix(-half, half, (i + 0.5) / 6)
            round_window(F, s, 13.6, 0.55, 2.8)
            k.box(m["old"], (0.9, 7.4, 0.9), (mix(-half, half, i / 6) + 0.5, 11.0, 0.45), F)
    ridge = (N0 + N1) / 2
    for x, nx in ((N0, -1), (N1, 1)):
        F = facing(x, (Z1 + 112) / 2, nx, 0)
        half, run = (112 - Z1) / 2, abs(ridge - x)
        k.grid(m["tile"], [[F(mix(-half, half, i / 8), y, d) for i in range(9)] for y, d in ((E + 0.05, 0.5), (mix(E, R, 0.5), -run / 2), (R, -run))], angle=15)
    apse = [(ridge + math.cos(TAU * i / 10 + math.pi * 0.0) * 5.9, 112 + math.sin(TAU * i / 10) * 6.6) for i in range(6)]
    for i, (a, b) in enumerate(zip(apse, apse[1:])):
        F, half = w.side(a, b, (ridge, 112))
        wall(k, m["stone"], F, -half, half, LOW, E - 1.2, 0, 4)
        ledge(F, half, E - 1.2, 0.3)
        k.poly(m["tile"], F(-half - 0.2, E - 1.1, 0.4), F(half + 0.2, E - 1.1, 0.4), (ridge, R - 0.4, 112))
        k.box(m["old"], (1.1, 20.0, 1.0), (-half, LOW, 0.3), F)
        lancet(k, m["trim"], m["pane"], F, 0, 6.8, 14.0, 0.85, 0.03, 0.22, 1)
    L = (ridge, 0, 98.0)
    k.turned(m["stone"], [(6.3, 20.0), (6.3, 23.2), (5.4, 24.0)], 4, L, turn=math.pi / 4, angle=15)
    k.turned(m["stone"], [(4.3, 23.2), (4.3, 25.2), (4.3, 29.2)], 8, L, turn=math.pi / 8, angle=15)
    k.turned(m["trim"], [(4.3, 28.8), (4.6, 29.1), (4.75, 29.5), (4.3, 29.7)], 8, L, turn=math.pi / 8, angle=15)
    k.turned(m["slab"], [(4.75, 29.6), (2.4, 31.2), (0.12, 32.4), (0.1, 33.0), (0.28, 33.2), (0.1, 33.5), (0.03, 35.6)], 8, L, turn=math.pi / 8, angle=15)
    for j in range(8):
        F = around(TAU * j / 8, 4.3 * math.cos(math.pi / 8), 0, L[0], L[2])
        round_window(F, 0, 25.2, 0.55, 2.9)
        G = around(TAU * (j + 0.5) / 8, 4.28, 0, L[0], L[2])
        k.column(m["trim"], G, 0, 0.06, 24.6, 28.9, 0.26, 7)

    # the chapels along both sides, with their buttresses
    for x, nx, z0, z1, wide, y1 in ((56.6, 1, 69.0, 116.0, N1 - 56.6, 10.8), (22.4, -1, 72.0, 106.6, 22.4 - N0, 10.2)):
        half, deep = (z1 - z0) / 2, abs(wide)
        F = facing(x, (z0 + z1) / 2, nx, 0)
        wall(k, m["stone"], F, -half, half, LOW, y1, 0, 4.5)
        ledge(F, half, y1, 0.35)
        lean(F, -half, half, y1 + 0.05, y1 + 2.4, deep)
        n = round(half / 3.4)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            round_window(F, s, 3.2, 0.95, 4.8)
        for i in range(n + 1):
            s = mix(-half + 0.5, half - 0.5, i / n)
            k.box(m["old"], (1.0, y1 - LOW - 1.6, 1.3), (s, LOW, 0.65), F)
            k.poly(m["trim"], F(s - 0.5, y1 - 1.6, 1.3), F(s + 0.5, y1 - 1.6, 1.3), F(s + 0.5, y1 - 0.4, 0), F(s - 0.5, y1 - 0.4, 0))
        for z, nz in ((z0, -1), (z1, 1)):
            G = facing(x + (N1 - x if nx > 0 else N0 - x) / 2, z, 0, nz)
            wall(k, m["stone"], G, -deep / 2, deep / 2, LOW, y1, 0, 4)
            up = [(x, y1), ((N1 if nx > 0 else N0), y1 + 2.4), ((N1 if nx > 0 else N0), y1)]
            k.poly(m["stone"], *[(q, v, z) for q, v in up])

    # the priests' house at the north-east, with its pale shutters
    H = [(51.6, 117.0), (60.4, 117.0), (60.8, 139.0), (52.0, 139.0)]
    w.mass(H, LOW, 7.6, roof=None)
    c = (56.2, 128.0)
    k.grid(m["tile"], [[(mix(c[0], p[0], 1.08), 7.6, mix(c[1], p[1], 1.04)) for p in H], [(c[0] + (0.1 if i in (1, 2) else -0.1), 10.0, 121.0 if i < 2 else 135.0) for i in range(4)]], True, 20)
    F, half = w.side(H[1], H[2], c)
    for i in range(5):
        s = mix(-half, half, (i + 0.5) / 5)
        for y in (0.6, 4.2):
            w.window(F, s, y, 1.0, 1.9)
            for e in (-1, 1):
                k.box(m["shutter"], (0.52, 1.95, 0.06), (s + e * 0.86, y - 0.02, 0.06), F)
    return w.to("notre-dame-des-doms", 7.0)


def benezet():
    """What the Rhone has left of the Pont Saint-Bénézet: four arches, the chapel on the second pier, the gatehouse at the town's end.

    x runs out over the river, z upstream; y 0 is the water.
    """
    w = Works()
    k, m = w.k, w.m
    rnd = random.Random(1185)
    W, END = 2.5, 92.0
    at = level(90.5, 13.6, 12, 13.6, 1)
    ARCHES = [(-68.0, -36.5), (-28.0, 3.0), (13.0, 45.0), (53.0, 84.0)]
    iron = m["iron"]

    def curve(a, b, n=26, up=0.0):
        """The arch's own line: a little flatter than half a circle, 1.15 m of stone over its crown."""
        c, half = (a + b) / 2, (b - a) / 2
        rise = at(c) - 1.25 - 0.4
        r = (half * half + rise * rise) / (2 * rise)
        turn = math.asin(min(1, half / r)) if rise < half else math.pi - math.asin(half / r)
        o = 0.4 + rise - r
        return [(c + (r + up) * math.sin(mix(-turn, turn, i / n)), o + (r + up) * math.cos(mix(-turn, turn, i / n))) for i in range(n + 1)]

    for a, b in ARCHES:
        line = curve(a, b)
        k.grid(m["back"], [[(x, y, z) for x, y in line] for z in (-W, -W / 3, W / 3, W)], angle=40)
        for i in range(1, 4):              # the ribs it was built on
            z = mix(-W, W, i / 4)
            k.grid(m["old"], [[(x, y - e, z + d) for x, y in line] for d, e in ((-0.32, 0), (-0.32, 0.12), (0.32, 0.12), (0.32, 0))], angle=30)
        over = curve(a, b, up=0.85)
        for e in (-1, 1):
            k.grid(m["stone"], [[(x, mix(y, at(x), t), e * W) for x, y in line] for t in (0, 0.4, 1)], angle=20)
            k.grid(m["trim"], [[(x, y, e * W) for x, y in line], [(x, y, e * (W + 0.1)) for x, y in line], [(x, min(y, at(x) - 0.15), e * (W + 0.1)) for x, y in over], [(x, min(y, at(x) - 0.15), e * W) for x, y in over]], angle=30)

    # the piers between, some with a small arch right through, to let the floods by
    def pier(a, b, hole=None):
        for e in (-1, 1):
            F = facing((a + b) / 2, e * W, 0, e)
            half, top = (b - a) / 2, at((a + b) / 2)
            if hole:
                y, r, h = hole
                k.arch(m["stone"], F, -half, half, -4, top, 0, r, y + h - r, y, 2 * W if e > 0 else 0.02, 10, (0.35, 0.08), None, False, m["back"])
            else:
                wall(k, m["stone"], F, -half, half, -4, top, 0, 3.5)
    pier(-70.5, -68.0)
    pier(-36.5, -28.0, (6.0, 1.2, 3.6))
    pier(3.0, 13.0)
    pier(45.0, 53.0, (6.0, 1.55, 4.6))
    pier(84.0, END, (6.3, 1.45, 4.2))

    # their feet: low blocks in the water, sharp upstream
    def foot(a, b, down, up, y, point=4.0):
        pts = [(a, -down), (b, -down), (b, up), ((a + b) / 2, up + point), (a, up)]
        w.mass(pts, -4, y, roof="walk", step=2.6, m=m["old"])
        for i, (p, q) in enumerate(zip(pts, pts[1:] + pts[:1])):
            F, half = w.side(p, q, ((a + b) / 2, 0))
            k.box(m["trim"], (2 * half, 0.3, 0.18), (0, y - 0.32, 0.09), F)
    foot(-38.0, -26.6, 4.6, 6.0, 1.4)
    foot(1.6, 14.4, 5.6, 9.0, 2.7)
    foot(43.6, 54.4, 5.0, 6.5, 2.6)
    foot(82.6, END + 1.4, 5.2, 7.2, 3.0, 3.0)

    # the road over it, worn flags, and the iron rail along both sides
    xs = spread(-90.5, END, 3.0)
    k.grid(m["walk"], [[(x, at(x), z) for x in xs] for z in (-W, 0, W)], angle=20)
    for e in (-1, 1):
        k.grid(m["trim"], [[(x, at(x) - q, e * z) for x in xs if x >= -70.5] for q, z in ((0.32, W), (0.28, W + 0.22), (0.02, W + 0.22), (-0.03, W - 0.3), (0.0, W - 0.3))], angle=20)
    posts = [x for x in spread(-69.0, END - 0.4, 2.6)]
    for e in (-1, 1):
        if e > 0:
            runs = [[x for x in posts if x < 2.6], [x for x in posts if x > 12.6 and x < 69.5], [x for x in posts if x > 72.0]]
        else:
            runs = [posts]
        for line in runs:
            for q in (0.35, 0.68, 1.02):
                k.pipe(iron, [(x, at(x) + q, e * (W - 0.12)) for x in line], 0.026, 4)
            for x in line:
                k.box(iron, (0.07, 1.06, 0.07), (x, at(x), e * (W - 0.12)))
                k.ball(iron, 0.075, (x, at(x) + 1.1, e * (W - 0.12)), segs=6, rings=4)
    zs = [-W + 0.12, 0, W - 0.12]
    for q in (0.35, 0.68, 1.02):
        k.pipe(iron, [(END - 0.4, at(END) + q, z) for z in zs], 0.026, 4)

    # where the fifth arch broke away: the pier's rough end
    F = facing(END, 0, 1, 0)
    ny, nz = 11, 7
    rows = []
    for j in range(ny + 1):
        y = mix(-4, at(END) - 0.02, j / ny)
        rows.append([(END + (0 if i in (0, nz) and j in (0, ny) else rnd.uniform(-0.15, 0.55)), y, mix(-W, W, i / nz)) for i in range(nz + 1)])
    k.grid(m["rubble"], rows, angle=10)
    for j in range(ny):
        for i in range(nz):
            if rnd.random() < 0.42:
                k.box(m["old"] if rnd.random() < 0.5 else m["stone"], (rnd.uniform(0.45, 0.72), rnd.uniform(0.4, 0.7), rnd.uniform(0.3, 0.8)), (mix(-W + 0.4, W - 0.4, i / (nz - 1)), mix(0.4, at(END) - 1.2, j / ny), 0.2), F)

    # the steps down its upstream side to the platform
    n = 30
    for i in range(n):
        x, y = 70.0 + i * 0.5, at(70) - (i + 1) * (at(70) - 3.4) / n
        k.box(m["walk"], (0.52, 0.42, 1.25), (x + 0.25, y - 0.42, W + 0.62))
        if i % 4 == 0:
            k.box(iron, (0.06, 1.0, 0.06), (x + 0.25, y, W + 1.18))
    k.pipe(iron, [(70.25, at(70) + 0.6, W + 1.18), (70.0 + n * 0.5, 4.4, W + 1.18)], 0.03, 4)

    # the chapel of Saint Nicholas, on the second pier: two storeys, a many-sided end over the water
    D = at(8)
    apse = [(3.4, 1.6), (12.4, 1.6), (12.4, 8.0), (10.2, 11.2), (5.6, 11.2), (3.4, 8.0)]
    inner = (7.9, 6.0)
    for i, (a, b) in enumerate(zip(apse, apse[1:] + apse[:1])):
        F, half = w.side(a, b, inner)
        if i == 0:
            continue
        wall(k, m["stone"], F, -half, half, -4, D + 2.7, 0, 3.2)
        k.cornice(m["trim"], F, -half - 0.1, half + 0.1, [(0, D + 2.35), (0.3, D + 2.55), (0.3, D + 2.8), (0, D + 2.9)], False)
        if i in (2, 3, 4):
            w.slit(F, 0, D - 0.8, 2.0)
            w.slit(F, 0, 6.4, 1.8)
        else:
            w.tracery(F, 0, D - 0.4, D + 1.9, 0.4, 0, 0)
            w.window(F, 0.6, 6.6, 0.7, 1.2, cross=False)
    for i in range(6):                     # shallow pilasters at its corners
        x, z = apse[i]
        k.box(m["trim"], (0.55, D + 6.4, 0.55), (x, -4, z))
    top = [(mix(inner[0], x, 1.05), D + 2.85, mix(inner[1], z, 1.05)) for x, z in apse]
    ridge = [(7.9 + (0.02 if x > 7.9 else -0.02), D + 5.1, max(1.6, min(8.2, z))) for x, z in apse]
    k.grid(m["slab"], [top, ridge], True, 15)
    F = facing(7.9, 1.6, 0, -1)
    k.arch(m["stone"], F, -4.5, 4.5, D - 0.2, D + 2.9, 0, 1.25, D + 1.5, D, 0.7, 12, (0.35, 0.12), None, False, m["back"])
    k.poly(m["dark"], F(-1.3, D, -3.4), F(1.3, D, -3.4), F(1.3, D + 2.8, -3.4), F(-1.3, D + 2.8, -3.4))
    k.poly(m["walk"], F(-4.4, D + 0.02, 0), F(4.4, D + 0.02, 0), F(4.4, D + 0.02, -3.4), F(-4.4, D + 0.02, -3.4))
    k.poly(m["stone"], F(-4.5, D + 2.85, 0), F(4.5, D + 2.85, 0), F(0, D + 5.2, 0))
    k.arch(m["stone"], F, -1.15, 1.15, D + 4.6, D + 7.4, 0, 0.55, D + 6.3, D + 5.2, 0.6, 8, None, None, True)      # the bell's own gable
    for q in (0.0, -0.6):
        k.poly(m["stone"], F(-1.15, D + 7.4, q), F(1.15, D + 7.4, q), F(0, D + 8.6, q))
    for e in (-1, 1):
        k.poly(m["slab"], F(e * 1.35, D + 7.25, 0.1), F(0, D + 8.75, 0.1), F(0, D + 8.75, -0.7), F(e * 1.35, D + 7.25, -0.7))
        k.poly(m["stone"], F(e * 1.15, D + 4.6, 0), F(e * 1.15, D + 7.4, 0), F(e * 1.15, D + 7.4, -0.6), F(e * 1.15, D + 4.6, -0.6))
    k.turned(m["iron"], [(0.36, D + 5.45), (0.3, D + 5.6), (0.22, D + 6.0), (0.12, D + 6.2), (0, D + 6.25)], 10, (7.9, 0, 1.9), angle=40)
    F = facing(8.0, -W, 0, -1)
    for s, r, y, h in ((-3.3, 0.85, 7.4, 3.0), (3.3, 0.85, 7.4, 3.0), (0, 1.25, 6.4, 4.2)):      # arches in the pier's other side
        head = [(s - r * math.cos(math.pi * i / 10), y + h - r + r * math.sin(math.pi * i / 10)) for i in range(11)]
        rim = [(s - r, y)] + head + [(s + r, y)]
        k.poly(m["dark"], *[F(q, v, 0.03) for q, v in rim])
        far = [(s - r - 0.3, y)] + [(s - (r + 0.3) * math.cos(math.pi * i / 10), y + h - r + (r + 0.3) * math.sin(math.pi * i / 10)) for i in range(11)] + [(s + r + 0.3, y)]
        k.grid(m["trim"], [[F(q, v, d) for q, v in line] for line, d in ((rim, 0.03), (rim, 0.12), (far, 0.12), (far, 0))], angle=30)

    # the gatehouse
    X0, X1, Z, T = -83.5, -70.5, 8.2, 22.4
    g = at(X1)
    for x, nx in ((X1, 1), (X0, -1)):
        F = facing(x, 0, nx, 0)
        for a, b in ((-Z, -4.0), (4.0, Z)):
            wall(k, m["stone"], F, a, b, -4, T, 0, 3.4)
        wall(k, m["stone"], F, -4.0, 4.0, -4, g - 0.3, 0, 3.4)
        k.arch(m["stone"], F, -4.0, 4.0, g - 0.3, T, 0, 2.3, g + 2.6, g - 0.3, (X1 - X0) / 2, 12, (0.4, 0.14), None, False, m["back"])
        for e in (-1, 1):
            w.window(F, e * 3.1, g + 5.6, 0.75, 1.1, cross=False)
            for i in range(1, 4):
                k.box(iron, (0.05, 1.2, 0.05), (e * 3.1 - 0.4 + i * 0.2, g + 5.55, 0.12), F)
                k.box(iron, (0.9, 0.05, 0.05), (e * 3.1, g + 5.5 + i * 0.3, 0.12), F)
        k.box(m["trim"], (1.0, 1.1, 0.16), (0.2, g + 7.2, 0.08), F)
        for i in range(12):                # the foot of the portcullis, drawn up
            s = mix(-2.1, 2.1, i / 11)
            k.box(iron, (0.09, math.sqrt(max(0.05, 2.3 ** 2 - s * s)) + 0.05, 0.09), (s, g + 2.75, -0.7), F)
    F = facing(X1, 0, 1, 0)
    for s in (-1.9, -1.4, 1.5):            # the drawbridge's chains
        k.pipe(iron, [F(s, g + 2.6, 0.5), F(s, g + 5.6, 0.12)], 0.045, 4)
        k.poly(m["dark"], F(s - 0.12, g + 5.4, 0.03), F(s + 0.12, g + 5.4, 0.03), F(s + 0.12, g + 6.0, 0.03), F(s - 0.12, g + 6.0, 0.03))
    for z, nz in ((Z, 1), (-Z, -1)):
        F = facing((X0 + X1) / 2, z, 0, nz)
        half = (X1 - X0) / 2
        wall(k, m["stone"], F, -half, half, -4, T, 0, 3.4)
        w.window(F, 1.6, g + 4.6, 0.8, 1.3)
        w.window(F, -2.4, g + 1.2, 0.8, 1.3)
    box = [(X0, -Z), (X1, -Z), (X1, Z), (X0, Z)]
    k.band(m["trim"], box, [(0, T - 0.7), (0.3, T - 0.45), (0.3, T - 0.2), (0.55, T), (0.55, T + 1.0), (0.05, T + 1.0), (0.05, T)])
    k.grid(m["tile"], [[(x, T + 0.1, z) for x, z in box], [(mix(-77.0, x, 0.1), T + 1.7, z * 0.55) for x, z in box]], True, 15)
    for z in (-Z, Z):                      # the round corners of the river front, on their corbels
        k.turned(m["stone"], [(0.3, T - 4.4), (0.9, T - 3.9), (0.95, T - 3.6), (1.35, T - 3.3), (1.4, T - 3.0), (1.75, T - 2.7), (1.75, T - 0.7), (2.0, T - 0.45), (2.0, T - 0.2), (2.2, T), (2.2, T + 1.02), (1.6, T + 1.02), (1.6, T)], 16, (X1 - 0.5, 0, z * 0.95), angle=30)
    k.turned(m["old"], [(1.25, T), (1.25, T + 2.6), (1.32, T + 4.0), (0.85, T + 4.0), (0.85, T + 3.2)], 12, (-72.4, 0, -6.1), angle=30)
    for i in range(6):
        if i not in (2, 5):
            G = around(TAU * i / 6, 1.32, 0, -72.4, -6.1)
            k.box(m["old"], (0.85, 0.75, 0.42), (0, T + 3.98, -0.21), G)
    return k.node("pont-saint-benezet", 6.0, 0.42, 18)


BUILD = {"palais-des-papes": palace, "notre-dame-des-doms": doms, "pont-saint-benezet": benezet}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1309)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

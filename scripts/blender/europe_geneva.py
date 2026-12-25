"""Geneva for City Drive, as europe.py: the jet of water, the cathedral, the Brunswick monument, the lighthouse on its jetty, the Russian church, the opera.
  python europe_geneva.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import water  # noqa: E402
from europe_antwerp import Hall  # noqa: E402
from europe_flanders import crocket, lancet, ogive, wall  # noqa: E402
from europe_york import buttress, great  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def stones():
    return {
        "stone": mat("gv_stone", 0xB9B098, 0.94), "trim": mat("gv_pale", 0xE2DCCB, 0.9), "white": mat("gv_front", 0xE8E3D5, 0.88), "dim": mat("gv_wall", 0x9C947F, 0.95), "slate": mat("gv_slate", 0x3F444B, 0.75), "lead": mat("gv_lead", 0x7D8A90, 0.6, 0.25),
        "tile": mat("gv_tile", 0x6E4A38, 0.9), "tile2": mat("gv2_tile", 0xA8522F, 0.9), "tile3": mat("gv3_tile", 0xC9A24A, 0.9), "green": mat("gv_green", 0x63A68E, 0.65, 0.2), "pane": mat("gv_pane", 0x232A30, 0.3, 0.25), "dark": mat("gv_dark", 0x15161A, 0.95),
        "gold": mat("gv_gilt", 0xE6B53A, 0.24, 0.9), "sash": mat("gv_sash", 0xCFC9B8, 0.75), "iron": mat("gv_iron", 0x23272B, 0.6, 0.4), "wood": mat("gv_wood", 0x5A3B26, 0.8), "sage": mat("gv2_stone", 0xB6B998, 0.93), "sage2": mat("gv_quoin", 0xA6AA8A, 0.94),
        "marble": mat("gv3_front", 0xEDE9DF, 0.7), "rose": mat("gv_rose", 0xD0AF9A, 0.65), "rose2": mat("gv2_base", 0xC6A48F, 0.85), "wine": mat("gv_wine", 0x6A2F2B, 0.4), "rock": mat("gv_rubble", 0x7E776B, 0.97), "zinc": mat("gv2_lead", 0x9BA6A8, 0.5, 0.3),
        "paint": mat("gv_paint", 0xEDEFEE, 0.55), "box": mat("gv4_front", 0xCDC9BA, 0.9), "black": mat("gv_black", 0x2B2B2E, 0.85), "jet": mat("gv_jet", 0xF4F9FB, 0.5, 0, 0xE8F4F8, 0.35), "mist": mat("gv_mist", 0xE4EEF2, 0.8, 0, 0xE4EEF2, 0.25, 0.5),
        "core": mat("gv_core", 0xF7FBFC, 0.7, 0, 0xEAF4F8, 0.5), "bronze": mat("gv_bronze", 0x4E6E5E, 0.6, 0.3), "relief": mat("gv_relief", 0xD8D2C0, 0.85), "steel": mat("gv_steel", 0x8D979C, 0.4, 0.6),
    }


class Geneva(Hall):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def corinth(self, F, s, y0, y1, r, d, m="marble", sides=12):
        """A column: its foot, its shaft swelling a little, its leafy head."""
        k, m = self.k, self.m[m]
        k.box(m, (r * 2.8, r * 0.7, r * 2.8), (s, y0, d), F)
        k.turned(m, [(r * 1.35, y0 + r * 0.7), (r * 1.3, y0 + r * 1.2), (r, y0 + r * 1.5), (r, mix(y0, y1, 0.4)), (r * 0.84, y1 - r * 2.5), (r * 0.95, y1 - r * 2.4), (r * 1.0, y1 - r * 1.5), (r * 1.45, y1 - r * 0.45)], sides, F(s, 0, d), angle=35)
        k.box(m, (r * 2.9, r * 0.45, r * 2.9), (s, y1 - r * 0.45, d), F)

    def gable(self, F, w, y0, h, d, back, m="marble", field="stone", s0=0.0, rim=0.7):
        """A low triangle on a cornice, its field set back."""
        k, m, f = self.k, self.m[m], self.m[field]
        k.poly(f, F(s0 - w, y0, d - 0.5), F(s0 + w, y0, d - 0.5), F(s0, y0 + h, d - 0.5))
        for e in (-1, 1):
            k.grid(m, [[F(s0 + e * w, y0 + b, q), F(s0, y0 + h + b, q)] for b, q in ((-rim * 0.4, d - 0.5), (-rim * 0.4, d + 0.35), (rim * 0.6, d + 0.5), (rim * 0.6, back))], angle=20)

    def hip(self, m, x0, x1, z0, z1, y0, y1, a, b, over=0.4):
        """A roof with a ridge along x, its ends sloping in by a and b."""
        k, c = self.k, (z0 + z1) / 2
        x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
        for z in (z0, z1):
            k.grid(m, [[(mix(x0, x1, i / 6), y0, z) for i in range(7)], [(mix(x0 + a, x1 - b, i / 6), y1, c) for i in range(7)]], angle=20)
        k.poly(m, (x0, y0, z0), (x0, y0, z1), (x0 + a, y1, c))
        k.poly(m, (x1, y0, z0), (x1, y0, z1), (x1 - b, y1, c))


# ------------------------------------------------------------------------ the jet of water
def jet_deau():
    # A hundred and forty metres of water thrown up from the end of a stone jetty. x runs on out from the shore.
    b = Geneva()
    k, m = b.k, b.m
    J, M = m["jet"], m["mist"]
    rnd = random.Random(4)
    n = 14

    def plume(mm, rows, wob, seed, lean, sides=n):
        rnd.seed(seed)
        ring = [[rnd.uniform(1 - wob, 1 + wob) for _ in range(sides)] for _ in rows]
        k.grid(mm, [[(lean * (y / 140) ** 2.4 + math.cos(TAU * i / sides) * r * q[i], y, lean * 0.5 * (y / 140) ** 2.4 + math.sin(TAU * i / sides) * r * q[i]) for i in range(sides)] for (y, r), q in zip(rows, ring)], True, 70)
    plume(J, [(1.6, 0.16), (12, 0.42), (30, 0.8), (55, 1.3), (80, 1.8), (102, 2.1), (120, 1.9), (131, 1.3), (137, 0.7), (140, 0.1)], 0.12, 1, 5)
    plume(m["core"], [(1.6, 0.14), (30, 0.55), (70, 1.0), (104, 1.25), (124, 0.95), (135, 0.4), (138, 0.05)], 0.1, 5, 5, 9)
    plume(J, [(8, 0.9), (35, 2.2), (60, 3.4), (85, 4.2), (105, 4.0), (122, 2.9), (134, 1.6), (141, 0.3)], 0.25, 2, 6)
    plume(M, [(6, 1.2), (35, 3.0), (60, 4.6), (85, 5.6), (105, 5.2), (122, 3.7), (134, 2.0), (141.5, 0.3)], 0.3, 8, 7)
    # what the wind takes of it, falling away on one side in feathers
    for q in range(11):
        top, reach = rnd.uniform(90, 136), rnd.uniform(4, 21)
        foot, wide, side = rnd.choice((0.3, 0.3, 8, 22, 40)), rnd.uniform(1.6, 3.4), rnd.uniform(-6, 6)
        rows = []
        for j in range(9):
            t = j / 8
            y, out = mix(top, foot, t ** 1.5), 5 * (top / 140) ** 2.4 + reach * (1 - (1 - t) ** 1.6)
            w = wide * (0.55 + 1.5 * t * (1 - t) * 2 - 0.45 * t)
            rows.append([(out + rnd.uniform(-1, 1) * (0.5 + t), max(0.3, y + rnd.uniform(-2, 2) * (t < 0.95)), out * 0.5 + side * t + mix(-w, w, i / 4) + rnd.uniform(-0.5, 0.5)) for i in range(5)])
        k.grid(M, rows, angle=70)
    for i in range(7):                                                               # where it comes down, the lake boils
        a = TAU * i / 7
        k.turned(M, [(3.4, 0.05), (2.6, 1.0), (0.5, 2.6)], 7, (24 + math.cos(a) * 9, 0, 11 + math.sin(a) * 8))
    # the end of the jetty, its low house for the pumps' valve, the nozzle, railings
    k.box(m["rock"], (22, 5.6, 6.6), (-9.5, -4.4, 0))
    k.box(m["white"], (22.4, 0.35, 7.0), (-9.5, 1.1, 0))
    k.turned(m["rock"], [(4.6, -4.4), (4.4, 1.2)], 18, (0, 0, 0))
    k.turned(m["white"], [(4.6, 1.1), (4.7, 1.5), (0.4, 1.5)], 18, (0, 0, 0), angle=30)
    k.turned(m["steel"], [(0.9, 1.4), (0.8, 1.9), (0.35, 2.1), (0.2, 2.7), (0.12, 2.7)], 12, (0, 0, 0), angle=30)
    for e in (-1, 1):
        k.turned(m["steel"], [(0.24, 1.4), (0.24, 2.2), (0.1, 2.3)], 8, (-1.6, 0, e * 1.2), angle=30)
    for z in (-3.2, 3.2):
        for x in range(-20, -3, 2):
            k.box(m["iron"], (0.07, 1.05, 0.07), (x, 1.4, z))
        for y in (1.9, 2.42):
            k.box(m["iron"], (16.4, 0.06, 0.06), (-12, y, z))
    for x in range(-19, -4, 5):
        k.turned(m["iron"], [(0.12, 1.4), (0.07, 1.8), (0.06, 5.0), (0.2, 5.1)], 6, (x, 0, -3.0))
        k.ball(m["paint"], 0.24, (x, 5.35, -3.0), segs=8, rings=6)
    return b.node("jet-deau", 22.0)


# ------------------------------------------------------------------------ Saint-Pierre
def saint_pierre():
    # heading 292.3: x to the portico in the west; z+ is the lake's side.
    b = Geneva()
    k, m = b.k, b.m
    S, T, W, G = m["stone"], m["trim"], m["white"], m["green"]
    C = 1.5

    def arch(F, s, y0, half, spring, d=0.0, back="pane", ring=0.42, mm="trim", deep=0.5):
        """A round-headed window laid on a wall: the glass, a deep moulding, two little shafts."""
        n = 9
        arc = lambda q, o: [F(s + q * math.cos(math.pi * i / n), spring + q * math.sin(math.pi * i / n), o) for i in range(n + 1)]  # noqa: E731
        k.poly(m[back], F(s + half, y0, d + 0.04), *arc(half, d + 0.04), F(s - half, y0, d + 0.04))
        edge = lambda q, o: [F(s + q, y0, o), *arc(q, o), F(s - q, y0, o)]  # noqa: E731
        k.grid(m[mm], [edge(half, d + 0.04), edge(half, d + 0.3), edge(half + ring, d + 0.3), edge(half + ring, d)], angle=30)
        k.box(m[mm], (2 * half + 2 * ring + 0.3, 0.3, 0.55), (s, y0 - 0.3, d + 0.15), F)

    # ---- the nave between its aisles
    for e in (-1, 1):
        z = 13.5 if e > 0 else -10.5
        F = facing(3.0, z, 0, e)                                                      # ( s = -x at z+, +x at z- )
        L0, L1 = (-15.0, 15.0) if e > 0 else (-15.0, 10.0)
        wall(k, S, F, L0, L1, 0, 11.2, 0, 3)
        k.box(m["dim"], (L1 - L0, 1.4, 0.4), ((L0 + L1) / 2, 0, 0.15), F)
        n = 4 if e > 0 else 3
        for i in range(n + 1):
            s = mix(L0 + 0.8, L1 - 0.8, i / n)
            buttress(k, S, F, s, 1.5, ((0, 6.0, 2.0), (6.0, 11.6, 1.2)))
            if i < n:
                arch(F, mix(L0 + 0.8, L1 - 0.8, (i + 0.5) / n), 3.6, 1.15, 7.6)
        b.corbels(T, F, L0, L1, 10.6, 0.7, 0.5, 0.95)
        k.grid(m["tile"], [[(x, y, C + e * q) for x in (-12, -4, 4, 12, 18)] for y, q in ((11.6, 12.4), (15.0, 5.6))], angle=20)
        U = facing(3.0, C + e * 5.6, 0, e)
        wall(k, S, U, -15, 15, 14.6, 20.6, 0, 3)
        for i in range(4):
            c = mix(-15, 15, (i + 0.5) / 4)
            for q in (-1.5, 0, 1.5):
                arch(U, c + q, 16.0, 0.5, 18.3 if q else 18.9, 0, "pane", 0.24)
            buttress(k, S, U, mix(-15, 15, i / 4) + 0.1, 1.0, ((14.6, 20.2, 0.9),))
        b.corbels(T, U, -15, 15, 20.2, 0.7, 0.5, 0.95)
    b.tent(m["tile"], -20, 24, C - 5.6, C + 5.6, 20.9, 27.6, "x", 0.7)
    # ---- the portico: six great columns, a triangle over them, a flight of steps
    F = facing(34.0, C, 1, 0)
    k.box(W, (26.4, 1.9, 11.0), (0, 0, -5.4), F)
    for i in range(9):
        k.box(W, (19.0, 1.9 * (9 - i) / 9, 0.42), (0, 0, 0.3 + i * 0.4), F)
    for e in (-1, 1):
        k.box(W, (3.6, 1.9, 4.0), (e * 11.4, 0, 2.0), F)
    for i in range(6):
        b.corinth(F, mix(-10.0, 10.0, i / 5), 1.9, 14.4, 0.82, -1.2, "marble", 14)
    for e in (-1, 1):
        b.flat(facing(28.5, C + e * 12.6, 0, e), -5.5, 5.5, 0, 14.4, [], "sage2", 0, 2.6)
        for q in (-4.6, 4.6):
            b.pilaster(facing(28.5, C + e * 12.6, 0, e), q, 1.9, 14.4, 0.05, 1.5, "marble")
        k.box(m["marble"], (1.5, 12.5, 1.6), (e * 11.9, 1.9, -1.2), F)
    B = facing(28.6, C, 1, 0)
    b.flat(B, -12.6, 12.6, 1.9, 14.4, [[-1.9, 1.9, 1.9, 9.4], [-8.6, -6.2, 1.9, 7.0], [6.2, 8.6, 1.9, 7.0]], "sage2", 0, 2.6)
    for s, h, y in ((0, 1.9, 9.4), (-7.4, 1.2, 7.0), (7.4, 1.2, 7.0)):
        k.box(m["wood"], (2 * h, y - 1.9, 0.2), (s, 1.9, -0.4), B)
        k.box(m["marble"], (2 * h + 1.2, 0.7, 0.7), (s, y, 0.2), B)
        for e in (-1, 1):
            k.box(m["marble"], (0.5, y - 1.9, 0.5), (s + e * (h + 0.25), 1.9, 0.1), B)
    k.box(m["marble"], (25.8, 1.2, 11.4), (0, 14.4, -5.5), F)
    k.box(m["marble"], (25.6, 1.3, 11.2), (0, 15.6, -5.5), F)
    n = 34
    for i in range(n):
        k.box(m["marble"], (0.4, 0.36, 0.5), (mix(-12.6, 12.6, i / (n - 1)), 16.55, 0.3), F)
    ledge(k, m["marble"], F, -13.3, 13.3, 16.9, 0.5, -0.3, 0.9)
    b.gable(F, 13.3, 17.4, 5.2, 0.2, -0.9, "marble", "white")
    k.grid(m["relief"], [disc(F, q, 0.0, 0, 19.4, 14) for q in (0.9, 1.2)], True, 30)
    k.turned(m["bronze"], [(0.7, 18.7), (0.8, 19.6), (0.2, 20.4)], 8, F(0, 0, -0.2), angle=40)
    for e in (-1, 1):
        k.grid(m["lead"], [[(x, 17.6, C + e * 13.3) for x in (22.8, 34.6)], [(x, 22.8, C) for x in (22.8, 34.6)]], angle=20)
    k.poly(m["white"], (22.9, 17.4, C - 13.2), (22.9, 17.4, C + 13.2), (22.9, 22.7, C))
    wall(k, m["sage2"], facing(23.0, C, -1, 0), -12.6, 12.6, 0, 17.4, 0, 3)
    # ---- the chapel of the Maccabees at its south-west corner: flamboyant windows, a steep brown roof
    x0, x1, z0, z1 = 13.4, 32.4, -20.0, -11.0
    for (F, half, n) in ((facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2, 3), (facing(x1, (z0 + z1) / 2, 1, 0), 4.5, 1), (facing(x0, (z0 + z1) / 2, -1, 0), 4.5, 1)):
        wall(k, S, F, -half, half, 0, 16.6, 0, 3)
        k.box(m["dim"], (2 * half, 1.6, 0.4), (0, 0, 0.15), F)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            great(k, T, m["pane"], F, s, 3.6, 12.6, 1.6, 4, 0.06, (6.0, 8.2))
            k.pipe(T, ogive(F, s, 9.0, 13.3, 2.05, 0.3), 0.16, 5, caps=False)
            for t in range(4):
                for e in (-1, 1):
                    k.ball(T, 0.2, F(s + e * mix(1.95, 0.3, t / 3), mix(11.2, 13.7, t / 3), 0.36), segs=5, rings=4)
            k.turned(T, [(0.18, 13.5), (0.4, 14.2), (0.14, 14.6), (0.34, 15.0), (0.05, 15.5)], 6, F(s, 0, 0.35), angle=40)
        for i in range(n + 1):
            buttress(k, S, F, mix(-half + 0.5, half - 0.5, i / n), 1.3, ((0, 7.4, 2.0), (7.4, 13.2, 1.4)))
        b.corbels(T, F, -half, half, 13.4, 0.5, 0.35, 0.7)
        for i in range(n * 2):
            s = mix(-half, half, (i + 0.5) / (2 * n))
            k.poly(m["dark"], F(s - 0.3, 14.9, 0.04), F(s + 0.3, 14.9, 0.04), F(s + 0.3, 15.8, 0.04), F(s - 0.3, 15.8, 0.04))
        ledge(k, T, F, -half - 0.3, half + 0.3, 16.4, 0.4, 0, 0.55)
    b.hip(m["tile"], x0, x1, z0, z1, 16.8, 25.6, 4.6, 3.6, 0.6)
    for x in (x0 + 4.0, x1 - 3.0):
        k.turned(G, [(0.2, 25.4), (0.3, 26.0), (0.05, 27.6)], 6, (x, 0, (z0 + z1) / 2), angle=40)
    # ---- the arms and the round east end
    for e in (-1, 1):
        F = facing(-19.5, C + e * 11.5, 0, e)
        wall(k, S, F, -7.5, 7.5, 0, 20.6, 0, 3)
    for x, ax in ((-27.2, -1), (-12.0, 1)):
        F = facing(x, C, ax, 0)
        wall(k, S, F, -11.6, 11.6, 0, 20.6, 0, 3)
        for s in (-8.4, 8.4):
            arch(F, s, 12.6, 0.95, 16.0)
            if ax < 0:
                arch(F, s, 4.0, 0.95, 7.6)
        b.corbels(T, F, -11.6, 11.6, 20.2, 0.7, 0.5, 0.95)
    b.tent(m["tile"], -27.2, -12.0, C - 11.6, C + 11.6, 20.9, 28.2, "z", 0.6)
    n, R = 7, 6.8
    ring = [(-31.0 - math.sin(math.pi * i / n) * R, C - 1.0 + math.cos(math.pi * i / n) * R) for i in range(n + 1)]
    for (xa, za), (xb, zb) in [((-27.0, C - 1.0 + R), ring[0]), *zip(ring, ring[1:]), (ring[-1], (-27.0, C - 1.0 - R))]:
        dx, dz, l = xb - xa, zb - za, math.hypot(xb - xa, zb - za)
        nx, nz = -dz / l, dx / l
        if nx * ((xa + xb) / 2 + 29) + nz * ((za + zb) / 2 - C + 1) < 0:
            nx, nz = -nx, -nz
        F = facing((xa + xb) / 2, (za + zb) / 2, nx, nz)
        wall(k, S, F, -l / 2, l / 2, 0, 18.4, 0, 3)
        arch(F, 0, 3.6, 0.75, 7.4)
        arch(F, 0, 11.4, 0.75, 14.6)
        buttress(k, S, F, l / 2, 0.9, ((0, 9.0, 1.4), (9.0, 16.6, 0.8)))
        b.corbels(T, F, -l / 2, l / 2, 17.8, 0.6, 0.45, 0.9)
        k.poly(m["tile"], (xa + nx * 0.5, 18.6, za + nz * 0.5), (xb + nx * 0.5, 18.6, zb + nz * 0.5), (-31.0 if xb < -30.9 or xa < -30.9 else -26, 24.4, C - 1.0), (-31.0 if xa < -30.9 else -26, 24.4, C - 1.0))
    # ---- the towers: the northern one with gabled corners and a patterned roof, the southern one with a wheel, a parapet and little turret roofs
    def shaft(x, z, h, top, mm):
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(x + ax * h, z + az * h, ax, az)
            wall(k, mm, F, -h, h, 0, top, 0, 3)
            k.box(m["dim"], (2 * h, 1.4, 0.5), (0, 0, 0.2), F)
            for s in (-h + 0.7, h - 0.7):
                buttress(k, W, F, s, 1.7, ((0, 11.6, 1.8), (11.6, 21.4, 1.3), (21.4, top - 1.0, 0.7)))
            for y in (11.4, 21.2, top - 9.6):
                ledge(k, T, F, -h, h, y, 0.4, 0, 0.35)
            yield F

    x, z, h, top = -19.6, 18.0, 5.4, 36.4
    for F in shaft(x, z, h, top, S):
        arch(F, 0, 5.0, 0.95, 8.6)
        arch(F, 0, 14.4, 0.85, 17.6)
        k.poly(m["dark"], F(-0.35, 23.2, 0.05), F(0.35, 23.2, 0.05), F(0.35, 24.6, 0.05), F(-0.35, 24.6, 0.05))
        for s in (-2.3, 0, 2.3):
            arch(F, s, 28.4, 0.8, 32.0, 0, "dark", 0.36, "white")
        b.corbels(W, F, -h, h, top - 1.4, 0.8, 0.5, 0.8)
        b.crown(W, F, -h + 1, h - 1, top - 0.2, 0.9, 1.0, 0.5, 0.35)
    for ax in (-1, 1):
        for az in (-1, 1):
            cx, cz = x + ax * (h + 0.1), z + az * (h + 0.1)
            k.box(W, (1.7, 5.6, 1.7), (cx, top - 2.6, cz))
            for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                Q = facing(cx + u * 0.86, cz + v * 0.86, u, v)
                k.poly(m["dark"], *ogive(Q, 0, top + 0.6, top + 2.4, 0.36, 0.04))
                k.poly(W, Q(-0.95, top + 2.9, 0.1), Q(0.95, top + 2.9, 0.1), Q(0, top + 4.4, 0.1))
            crocket(k, W, cx, top + 2.4, cz, 0.5, 3.6, 3)
    apex = top + 10.4
    for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)):                                   # diamonds of red and yellow tiles
        Q = lambda s, t, o=0.0, u=u, v=v: (x + u * ((h - 0.5) * (1 - t) + o) - v * s, mix(top + 0.3, apex, t) + o * 0.5, z + v * ((h - 0.5) * (1 - t) + o) + u * s)  # noqa: E731
        w = h - 0.5
        k.poly(m["tile"], Q(-w, 0), Q(w, 0), Q(0, 1))
        for r in range(5):
            t = 0.09 + r * 0.16
            half = w * (1 - t) - 0.5
            c = max(1, round(half * 2 / 1.9))
            for i in range(c):
                s = mix(-half, half, (i + 0.5) / c)
                for mm, q, o in ((m["tile2"], 0.72, 0.04), (m["tile3"], 0.36, 0.07)):
                    k.poly(mm, Q(s - q, t, o), Q(s, t - q * 0.075, o), Q(s + q, t, o), Q(s, t + q * 0.075, o))
    k.turned(G, [(0.4, apex - 0.6), (0.2, apex + 0.4), (0.36, apex + 0.9), (0.05, apex + 1.4), (0.04, apex + 3.2)], 6, (x, 0, z), angle=40)
    x, z, h, top = -19.0, -15.8, 5.9, 38.4
    for i, F in enumerate(shaft(x, z, h, top, W)):
        arch(F, 0, 5.4, 0.7, 8.8)
        arch(F, 0, 15.0, 0.7, 18.2)
        if i == 3:                                                                   # the wheel over the south wall
            k.poly(m["dark"], *disc(F, 2.7, 0.05, 0, 32.6, 24))
            k.grid(T, [disc(F, q, d, 0, 32.6, 24) for q, d in ((2.7, 0.05), (2.7, 0.4), (3.2, 0.4), (3.2, 0))], True, 30)
            for j in range(8):
                a = TAU * j / 8
                k.pipe(T, [F(math.cos(a) * 0.5, 32.6 + math.sin(a) * 0.5, 0.2), F(math.cos(a) * 2.7, 32.6 + math.sin(a) * 2.7, 0.2)], 0.12, 4)
                k.grid(T, [disc(F, q, 0.22, math.cos(a + TAU / 16) * 1.9, 32.6 + math.sin(a + TAU / 16) * 1.9, 8) for q in (0.5, 0.64)], True, 20)
            k.grid(T, [disc(F, q, 0.24, 0, 32.6, 10) for q in (0.4, 0.62)], True, 20)
        else:
            for s in (-2.6, 0, 2.6):
                arch(F, s, 29.6, 0.95, 34.0, 0, "dark", 0.34)
        b.corbels(T, F, -h, h, top - 1.0, 0.7, 0.7, 0.8)
        for s in range(-5, 6):                                                       # a pierced parapet
            k.grid(T, [disc(F, q, 0.7, s * 1.06, top + 0.7, 6) for q in (0.32, 0.5)], True, 20)
        for y in (top, top + 1.2):
            k.box(T, (2 * h + 1.4, 0.24, 0.3), (0, y, 0.7), F)
    over = h + 1.5
    Y = top + 2.0
    k.grid(m["tile"], [[(x + a * q, y, z + c * q) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for q, y in ((over, Y - 0.2), (h - 0.6, Y + 1.2), (2.2, Y + 5.4))], True, 20)
    k.poly(m["dark"], *[(x + a * over, Y - 0.25, z + c * over) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.box(m["tile"], (4.4, 1.0, 4.4), (x, Y + 5.2, z), taper=0.8)
    k.poly(m["lead"], *[(x + a * 1.9, Y + 6.2, z + c * 1.9) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        k.turned(m["tile"], [(1.5, Y - 0.1), (0.9, Y + 1.2), (0.2, Y + 2.6)], 6, (x + a * (over - 0.7), 0, z + c * (over - 0.7)))
        k.turned(G, [(0.12, Y + 2.4), (0.3, Y + 3.0), (0.04, Y + 4.2)], 6, (x + a * (over - 0.7), 0, z + c * (over - 0.7)), angle=40)
        k.turned(G, [(0.12, Y + 6.2), (0.28, Y + 6.8), (0.04, Y + 7.8)], 6, (x + a * 1.8, 0, z + c * 1.8), angle=40)
    k.pipe(G, [(x, Y + 6.0, z), (x, Y + 10.6, z)], 0.07, 5)
    k.poly(m["gold"], (x, Y + 9.0, z), (x + 1.8, Y + 9.2, z), (x + 1.8, Y + 10.0, z), (x, Y + 10.2, z))
    # ---- the spire over the crossing, all green copper
    x, z = -19.5, C
    k.turned(G, [(3.3, 25.0), (3.1, 30.4), (3.5, 30.8), (3.5, 31.3)], 8, (x, 0, z), turn=TAU / 16, angle=25)
    for F, w, a in b.prism(G, x, z, 2.9, 8, 31.0, 36.6, TAU / 16):
        lancet(k, G, m["dark"], F, 0, 31.8, 35.8, 0.72, 0.05, 0.16, 1, (33.6,))
        k.poly(G, F(-1.15, 36.4, 0.15), F(1.15, 36.4, 0.15), F(0, 39.6, 0.0))
        q = F(w, 0, 0.55)
        crocket(k, G, q[0], 27.0, q[2], 0.24, 11.4, 3, 4)
        for y in (26.4, 28.6):
            k.grid(G, [ogive(F, 0, y, y + 1.9, 0.6, o) for o in (0.3, 0.45)], angle=30)
    k.turned(G, [(2.9, 36.4), (2.2, 38.4), (1.7, 42.4), (1.25, 48.0), (0.75, 55.0), (0.3, 61.6), (0.2, 62.4)], 8, (x, 0, z), turn=TAU / 16, angle=25)
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        for j in range(9):
            t = j / 9
            y, r = mix(39.5, 60.5, t), mix(2.05, 0.38, t)
            k.ball(G, 0.17, (x + math.cos(a) * r, y, z + math.sin(a) * r), (1, 1.3, 1), 5, 4)
    k.turned(G, [(0.2, 62.2), (0.6, 63.0), (0.2, 63.6), (0.45, 64.2), (0.08, 65.0), (0.05, 69.0)], 8, (x, 0, z), angle=40)
    b.cross(G, x, 66.4, z, 2.0)
    return b.node("saint-pierre-geneva", 12.0)


# ------------------------------------------------------------------------ the Brunswick monument
def brunswick():
    # Six-sided, after the Scaligers' tombs in Verona: a railed base, a canopy on twisted columns over the duke's tomb, six little spires round it with a man in each.
    b = Geneva()
    k, m = b.k, b.m
    P, Q, W = m["rose"], m["rose2"], m["marble"]
    for r, y0, y1 in ((8.2, -0.8, 0.3), (7.4, 0.3, 0.65), (6.8, 0.65, 1.0)):
        k.turned(Q, [(r, y0), (r, y1), (0.2, y1)], 6, (0, 0, 0), angle=20)
    sides = b.prism(Q, 0, 0, 5.8, 6, 1.0, 3.1, 0.0)
    for F, w, a in sides:
        ledge(k, P, F, -w, w, 3.0, 0.3, -0.1, 0.25)
        k.box(P, (w * 1.3, 1.2, 0.1), (0, 1.5, 0.0), F)
        # the iron net between the posts, thorny along the top
        for i in range(9):
            s = mix(-w + 0.7, w - 0.7, i / 8)
            k.box(m["iron"], (0.05, 3.0, 0.05), (s, 3.3, -0.2), F)
            k.turned(m["iron"], [(0.13, 6.2), (0.02, 7.0)], 4, F(s, 0, -0.2))
        for j in range(7):
            k.box(m["iron"], (2 * w - 1.2, 0.05, 0.05), (0, 3.4 + j * 0.44, -0.2), F)
        for i in range(8):
            for j in range(6):
                k.grid(m["iron"], [disc(F, u, -0.18, mix(-w + 0.7, w - 0.7, (i + 0.5) / 8), 3.62 + j * 0.44, 4) for u in (0.12, 0.18)], True, 20)
    for i in range(6):
        a = TAU * i / 6
        x, z = math.cos(a) * 5.6, math.sin(a) * 5.6
        k.turned(P, [(0.72, 1.0), (0.72, 3.2), (0.52, 3.4), (0.5, 6.3), (0.62, 6.5), (0.8, 7.2), (0.95, 7.3), (0.95, 7.7)], 8, (x, 0, z), angle=30)
        statue(k, W, (x, 7.7, z), 2.3, a, False, None, 220)
        for j in range(4):
            u = a + TAU * (j + 0.5) / 4
            px, pz = x + math.cos(u) * 0.82, z + math.sin(u) * 0.82
            k.pipe(Q, [(px, 7.7, pz), (px, 10.6, pz)], 0.1, 5)
            k.turned(W, [(0.16, 10.5), (0.18, 11.2), (0.02, 12.4)], 4, (px, 0, pz))
            V = facing(x + math.cos(a + TAU * j / 4) * 0.62, z + math.sin(a + TAU * j / 4) * 0.62, math.cos(a + TAU * j / 4), math.sin(a + TAU * j / 4))
            k.poly(W, V(-0.6, 10.6, 0), V(0.6, 10.6, 0), V(0, 12.2, 0))
        k.turned(Q, [(0.72, 10.6), (0.5, 11.4), (0.06, 14.2), (0.16, 14.3), (0.03, 14.6)], 6, (x, 0, z), angle=25)
        k.pipe(m["iron"], [(x * 0.92, 9.6, z * 0.92), (math.cos(a) * 3.0, 9.9, math.sin(a) * 3.0)], 0.04, 4)
    # the tomb on its floor, under the canopy
    k.turned(P, [(3.6, 1.0), (3.6, 6.6), (3.9, 6.8), (3.9, 7.1), (0.2, 7.1)], 6, (0, 0, 0), angle=20)
    for F, w, a in b.prism(m["dark"], 0, 0, 3.66, 6, 3.2, 6.0, 0.0):
        k.box(P, (0.4, 2.8, 0.5), (w, 3.2, 0.05), F)
    k.box(W, (3.4, 1.5, 1.6), (0, 7.1, 0))
    k.box(W, (3.7, 0.25, 1.9), (0, 8.6, 0))
    k.pipe(W, [(-1.5, 9.0, 0), (-0.4, 9.15, 0), (0.8, 9.1, 0), (1.5, 9.1, 0)], [0.28, 0.36, 0.3, 0.2], 8)
    for i in range(6):                                                               # six twisted columns
        a = TAU * i / 6
        x, z = math.cos(a) * 3.1, math.sin(a) * 3.1
        for t in range(3):
            k.pipe(W, [(x + math.cos(TAU * (j / 6 + t / 3)) * 0.13, mix(7.4, 10.8, j / 12), z + math.sin(TAU * (j / 6 + t / 3)) * 0.13) for j in range(13)], 0.17, 5, caps=False)
        k.turned(W, [(0.42, 7.1), (0.36, 7.5)], 8, (x, 0, z), angle=30)
        k.turned(W, [(0.3, 10.7), (0.34, 11.0), (0.52, 11.5), (0.55, 11.7)], 8, (x, 0, z), angle=30)
    for F, w, a in [(facing(math.cos(TAU * (i + 0.5) / 6) * 2.95, math.sin(TAU * (i + 0.5) / 6) * 2.95, math.cos(TAU * (i + 0.5) / 6), math.sin(TAU * (i + 0.5) / 6)), 1.72, 0) for i in range(6)]:
        n = 9                                                                        # lobed arches
        arc = [(1.35 * math.cos(math.pi * i / n) * (0.93 if i % 2 else 1.04), 11.6 + 1.75 * math.sin(math.pi * i / n) * (0.93 if i % 2 else 1.04)) for i in range(n + 1)]
        for d in (0.12, -0.4):
            k.grid(W, [[F(s, y, d) for s, y in arc], [F(mix(w, -w, i / n), 14.0, d) for i in range(n + 1)]], angle=20)
            for e, (s, y) in ((1, arc[0]), (-1, arc[-1])):
                k.poly(W, F(s, y, d), F(e * w, y, d), F(e * w, 14.0, d))
        k.grid(W, [[F(s, y, d) for s, y in arc] for d in (0.12, -0.4)], angle=40)
        for e in (-1, 1):
            k.grid(P, [disc(F, q, 0.16, e * 1.25, 13.35, 8) for q in (0.2, 0.3)], True, 20)
        ledge(k, W, F, -w - 0.2, w + 0.2, 13.9, 0.5, -0.4, 0.5)
        b.corbels(W, F, -w, w, 13.4, 0.5, 0.3, 0.45)
        for i in range(2):
            k.box(W, (2 * w, 1.0, 0.3), (0, 14.4, 0.05), F) if i else None
        # a gable on each side with a man on a throne in it, a crown on its tip
        k.poly(W, F(-1.05, 15.2, 0.1), F(1.05, 15.2, 0.1), F(0, 19.4, 0.1))
        k.poly(W, F(-1.05, 15.2, -0.25), F(1.05, 15.2, -0.25), F(0, 19.4, -0.25))
        k.poly(m["dark"], *ogive(F, 0, 15.4, 17.0, 0.5, 0.13))
        k.pipe(W, [F(0, 15.4, 0.25), F(0, 16.0, 0.3), F(0, 16.5, 0.22)], [0.36, 0.26, 0.14], 6)
        for e in (-1, 1):
            k.pipe(P, [F(e * 1.15, 15.1, 0.14), F(0, 19.5, 0.14)], 0.1, 4)
            for j in range(4):
                t = (j + 0.6) / 4.6
                k.ball(W, 0.15, F(e * mix(1.2, 0.05, t), mix(15.1, 19.5, t) + 0.1, 0.16), segs=5, rings=4)
        k.turned(m["gold"], [(0.14, 19.4), (0.3, 19.7), (0.24, 20.0), (0.3, 20.2)], 8, F(0, 0, 0), angle=40)
    for i in range(6):                                                               # and a niche with a saint on each corner
        a = TAU * i / 6
        x, z = math.cos(a) * 3.35, math.sin(a) * 3.35
        k.turned(W, [(0.2, 13.4), (0.62, 14.2), (0.62, 14.9)], 6, (x, 0, z), angle=25)
        statue(k, W, (x, 14.9, z), 1.9, a, False, None, 180)
        for j in range(4):
            u = a + TAU * (j + 0.5) / 4
            px, pz = x + math.cos(u) * 0.6, z + math.sin(u) * 0.6
            k.pipe(Q, [(px, 14.9, pz), (px, 17.3, pz)], 0.07, 4)
            k.turned(W, [(0.12, 17.2), (0.14, 17.7), (0.02, 18.6)], 4, (px, 0, pz))
        k.turned(W, [(0.6, 17.3), (0.4, 18.0), (0.05, 19.8)], 6, (x, 0, z), angle=25)
        b.cross(m["iron"], x, 19.8, z, 0.7)
    # the pyramid with leaves up its edges, the open lantern on it
    k.turned(W, [(2.7, 14.9), (2.6, 15.6), (0.95, 21.8), (1.25, 22.2), (1.3, 22.6), (0.9, 22.7)], 6, (0, 0, 0), angle=20)
    for i in range(6):
        a = TAU * i / 6
        for j in range(8):
            t = j / 8
            k.ball(m["bronze"], 0.17, (math.cos(a) * mix(2.6, 1.0, t), mix(15.8, 21.6, t), math.sin(a) * mix(2.6, 1.0, t)), segs=5, rings=4)
        x, z = math.cos(a) * 0.72, math.sin(a) * 0.72
        k.pipe(m["bronze"], [(x, 22.6, z), (x, 25.0, z)], 0.09, 5)
        crocket(k, m["bronze"], x * 1.15, 24.6, z * 1.15, 0.1, 1.8, 2, 4)
    k.turned(m["bronze"], [(0.85, 24.8), (0.9, 25.1), (0.5, 26.0), (0.08, 28.6), (0.2, 28.7), (0.03, 29.2)], 6, (0, 0, 0), angle=25)
    # ( drawn a little too tall, and a corner to the lake: twenty-four metres to its tip, a side to the lake )
    c, n = math.cos(TAU / 12), math.sin(TAU / 12)
    for _, verts, _ in k.parts.values():
        verts[:] = [(x * c - z * n, y * 0.84, x * n + z * c) for x, y, z in verts]
    # two lions on high blocks before it, a balustrade between
    for e in (-1, 1):
        x, z = 13.0, e * 10.0
        k.box(P, (4.6, 0.6, 2.7), (x, -0.6, z))
        k.box(P, (4.2, 2.8, 2.3), (x, 0, z))
        k.box(P, (4.6, 0.35, 2.7), (x, 2.8, z))
        for v in (-1, 1):
            V = facing(x, z + v * 1.15, 0, v)
            k.grid(Q, [disc(V, q, 0.06, 0, 1.5, 16) for q in (0.7, 0.95)], True, 20)
        lion(k, P, (x, 3.15, z), 0.0, 4.2)
        k.box(P, (0.7, 1.4, 0.7), (x, -0.2, z - e * 3.0))
    V = facing(13.0, 0, 1, 0)
    b.balusters(V, -7.0, 7.0, 0.1, 1.05, 0, 0.55, "rose")
    k.box(P, (14.0, 0.5, 0.6), (0, -0.4, 0), V)
    return b.node("brunswick-monument", 8.0)


# ------------------------------------------------------------------------ the lighthouse on its jetty
def phare():
    # White iron and stone, eight sides, at the very end of the baths' long jetty. x runs out into the lake.
    b = Geneva()
    k, m = b.k, b.m
    W, G = m["paint"], m["zinc"]
    rnd = random.Random(9)
    k.turned(m["rock"], [(9.4, -3.6), (7.6, -0.4), (5.8, 0.35), (0.3, 0.4)], 16, (0, 0, 0), angle=30)
    for i in range(46):
        a, r = rnd.uniform(0, TAU), rnd.uniform(5.2, 8.8)
        q = rnd.uniform(0.7, 1.5)
        k.box(m["rock"], (q * 1.5, q, q), (math.cos(a) * r, -0.5 + (8.8 - r) * 0.12, math.sin(a) * r), angle=rnd.uniform(0, 3)) if False else k.ball(m["rock"], q * 0.8, (math.cos(a) * r, -0.05 + (8.8 - r) * 0.1, math.sin(a) * r), (rnd.uniform(0.8, 1.5), rnd.uniform(0.5, 0.8), rnd.uniform(0.8, 1.4)), 6, 4, 15)
    k.turned(m["white"], [(3.4, 0.2), (3.3, 0.9), (2.9, 1.0), (2.75, 4.4), (3.1, 4.6), (3.1, 5.0), (2.6, 5.1)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    F0 = b.prism(m["white"], 0, 0, 2.86, 8, 1.0, 4.4, TAU / 16)
    for i, (F, w, a) in enumerate(F0):
        for j in range(4):
            k.box(m["trim"], (2 * w - 0.3, 0.1, 0.12), (0, 1.5 + j * 0.75, 0.02), F)
        if i == 4:
            k.box(m["wood"], (1.0, 2.4, 0.12), (0, 1.0, 0.05), F)
    shaft = [(2.3, 5.0), (2.2, 7.6), (1.95, 8.0), (1.75, 14.4)]
    k.turned(W, shaft, 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):                                                               # iron ribs up its corners, crossed laths, slits of windows
        a = TAU * i / 8 + TAU / 16
        k.pipe(W, [(math.cos(a) * (r + 0.05), y, math.sin(a) * (r + 0.05)) for r, y in shaft], 0.11, 4)
        t = TAU * i / 8
        ap = 1.95 * math.cos(math.pi / 8)
        F = facing(math.cos(t) * ap, math.sin(t) * ap, math.cos(t), math.sin(t))
        if i % 2 == 0:
            for y in (6.0, 9.8, 12.2):
                k.poly(m["pane"], F(-0.28, y, 0.14 if y < 8 else 0.02), F(0.28, y, 0.14 if y < 8 else 0.02), F(0.28, y + 1.2, 0.1 if y < 8 else 0.0), F(-0.28, y + 1.2, 0.1 if y < 8 else 0.0))
                k.box(W, (0.9, 0.12, 0.2), (0, y + 1.25, 0.1), F)
        else:
            for y in (8.6, 11.4):
                for e in (-1, 1):
                    k.pipe(W, [F(-e * 0.6, y, 0.02), F(e * 0.55, y + 2.4, -0.06)], 0.05, 4)
        k.pipe(W, [(math.cos(a) * 1.8, 13.6, math.sin(a) * 1.8), (math.cos(a) * 2.1, 14.5, math.sin(a) * 2.1), (math.cos(a) * 2.9, 15.0, math.sin(a) * 2.9)], 0.12, 4)
    k.turned(W, [(1.8, 14.3), (2.9, 14.9), (3.1, 15.0), (3.1, 15.3), (0.2, 15.35)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(24):
        a = TAU * i / 24
        k.box(W, (0.05, 1.1, 0.05), (math.cos(a) * 2.95, 15.3, math.sin(a) * 2.95))
    for y in (15.85, 16.4):
        k.pipe(W, [(math.cos(TAU * i / 24) * 2.95, y, math.sin(TAU * i / 24) * 2.95) for i in range(25)], 0.045, 4, caps=False)
    k.turned(W, [(1.7, 15.3), (1.7, 16.5), (1.9, 16.6), (1.9, 16.8)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    k.turned(m["pane"], [(1.55, 16.8), (1.55, 19.0)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    k.turned(mat("gv_lamp", 0xFFF3CF, 0.3, 0, 0xFFE9A8, 1.2), [(0.3, 16.9), (0.6, 17.4), (0.6, 18.4), (0.3, 18.9)], 10, (0, 0, 0))
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        k.box(W, (0.12, 2.2, 0.12), (math.cos(a) * 1.58, 16.8, math.sin(a) * 1.58))
    k.turned(W, [(1.9, 18.95), (2.1, 19.2), (2.1, 19.45), (1.8, 19.6)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    k.turned(G, [(1.85, 19.5), (1.6, 20.4), (0.9, 21.2), (0.4, 21.5), (0.4, 22.0), (0.1, 22.3)], 12, (0, 0, 0), angle=40)
    k.pipe(m["iron"], [(0, 22.2, 0), (0, 25.6, 0)], 0.05, 5)
    for y, l in ((23.4, 0.9), (24.6, 0.6)):
        k.box(m["iron"], (l * 2, 0.06, 0.06), (0, y, 0))
        k.box(m["iron"], (0.06, 0.06, l * 2), (0, y, 0))
    return b.node("phare-des-paquis", 6.0)


# ------------------------------------------------------------------------ the Russian church
def russian():
    # heading 225: x to the porch in the south-west. White stone, a cube on a lower ring, gilt onions on carved drums.
    b = Geneva()
    k, m = b.k, b.m
    W, S = m["marble"], m["white"]

    def striped(F, s, y0, half, spring, d=0.0, back="pane", ring=0.5, n=13, deep=0.35):
        """A round arch of white stones and black by turns."""
        k.poly(m[back], F(s + half, y0, d + 0.04), *[F(s + half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n), d + 0.04) for i in range(n + 1)], F(s - half, y0, d + 0.04))
        for i in range(n):
            a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
            k.grid(m["black"] if i % 2 else W, [[F(s + q * math.cos(a), spring + q * math.sin(a), o) for a in (a0, a1)] for q, o in ((half, d + 0.04), (half, d + deep), (half + ring, d + deep), (half + ring, d))], angle=30)
        k.pipe(W, [F(s + (half + ring + 0.1) * math.cos(math.pi * i / 12), spring + (half + ring + 0.1) * math.sin(math.pi * i / 12), d + deep * 0.6) for i in range(13)], 0.09, 4, caps=False)
        for e in (-1, 1):
            k.box(W, (ring, spring - y0, deep), (s + e * (half + ring / 2), y0, d + deep / 2), F)

    def lace(F, s0, s1, y, d=0.0, high=0.7):
        b.corbels(W, F, s0, s1, y, high * 0.6, 0.3, 0.42, d)
        ledge(k, W, F, s0 - 0.2, s1 + 0.2, y + high, 0.3, d, d + 0.55)

    # ---- the low ring round it
    ring = [(facing(-0.6, 8.6, 0, 1), 8.6), (facing(-0.6, -8.6, 0, -1), 8.6), (facing(-9.2, 0, -1, 0), 8.6), (facing(8.0, 0, 1, 0), 8.6)]
    for q, (F, w) in enumerate(ring):
        wall(k, S, F, -w, w, 0, 7.6, 0, 2)
        k.box(m["dim"], (2 * w + 0.4, 1.5, 0.3), (0, 0, 0.1), F)
        ledge(k, W, F, -w - 0.2, w + 0.2, 1.4, 0.2, 0, 0.35)
        for s in (-5.4, 0, 5.4) if q < 2 else (-6.0, 6.0):
            for e in (-0.75, 0.75) if q < 2 else (0,):
                striped(F, s + e, 2.4, 0.5, 4.7, 0, "pane", 0.28, 9, 0.25)
        for s in (-w + 1.0, w - 1.0):                                                 # a cross cut in the wall by each corner
            k.poly(m["dark"], F(s - 0.07, 2.8, 0.03), F(s + 0.07, 2.8, 0.03), F(s + 0.07, 5.2, 0.03), F(s - 0.07, 5.2, 0.03))
            k.poly(m["dark"], F(s - 0.5, 4.3, 0.03), F(s + 0.5, 4.3, 0.03), F(s + 0.5, 4.45, 0.03), F(s - 0.5, 4.45, 0.03))
        lace(F, -w, w, 6.9)
    k.grid(m["lead"], [[(-0.6 + a * x, y, c * z) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for x, z, y in ((9.1, 9.1, 7.85), (6.6, 6.6, 8.9))], True, 20)
    # the apse at the back
    for F, w, a in b.prism(S, -9.2, 0, 3.4, 8, 0, 6.8, TAU / 16):
        if math.cos(a) < 0.1:
            striped(F, 0, 2.4, 0.42, 4.4, 0, "pane", 0.26, 9, 0.25)
            lace(F, -w, w, 6.0)
    k.turned(m["lead"], [(3.7, 6.9), (0.3, 8.6)], 8, (-9.2, 0, 0), turn=TAU / 16)
    # ---- the cube, carved all over
    H = 6.3
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(-0.6 + ax * H, az * H, ax, az)
        wall(k, S, F, -H, H, 7.6, 14.6, 0, 2)
        for s in (-4.1, 0, 4.1):
            n = 12
            for q, o in ((1.65, 0.3), (1.3, 0.22)):
                k.pipe(W, [F(s + q * math.cos(math.pi * i / n), 11.5 + q * math.sin(math.pi * i / n), o) for i in range(n + 1)], 0.13, 5, caps=False)
            for i in range(9):
                a = math.pi * (i + 0.5) / 9
                k.box(W, (0.28, 0.28, 0.2), (s + 1.48 * math.cos(a), 11.36 + 1.48 * math.sin(a), 0.12), F)
            if s:
                k.poly(m["dark"], *[F(s + 0.42 * math.cos(TAU * i / 10), 11.95 + 0.42 * math.sin(TAU * i / 10), 0.04) for i in range(10)])
                for i in range(7):
                    a = math.pi * (i + 0.5) / 7
                    k.pipe(W, [F(s + 0.5 * math.cos(a), 11.7 + 0.5 * math.sin(a), 0.1), F(s + 1.15 * math.cos(a), 11.7 + 1.1 * math.sin(a), 0.1)], 0.07, 4)
                ledge(k, W, F, s - 1.7, s + 1.7, 11.2, 0.25, 0, 0.3)
            else:
                striped(F, 0, 9.3, 0.55, 11.6, 0, "pane", 0.3, 9, 0.28)
        for s in (-6.05, -2.05, 2.05, 6.05):                                          # bundles of little columns
            for e in (-0.24, 0, 0.24):
                k.pipe(W, [F(s + e, 8.4, 0.22), F(s + e, 11.0, 0.22)], 0.12, 6)
            k.box(W, (0.95, 0.35, 0.55), (s, 11.0, 0.2), F)
            k.box(W, (0.95, 0.3, 0.5), (s, 8.2, 0.2), F)
        lace(F, -H, H, 13.6, 0, 0.9)
    k.grid(m["lead"], [[(-0.6 + a * r, y, c * r) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, y in ((6.9, 14.75), (2.2, 17.4))], True, 20)
    k.poly(m["lead"], *[(-0.6 + a * 2.2, 17.4, c * 2.2) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])

    def onion(x, z, y, r):
        """A carved drum with a gilt bulb on it, a crescent and a cross, chained."""
        u = r
        k.turned(W, [(1.35 * u, y - 0.8), (1.3 * u, y + 0.5 * u), (1.12 * u, y + 0.7 * u), (1.0 * u, y + 1.0 * u), (0.9 * u, y + 3.0 * u), (1.05 * u, y + 3.15 * u), (1.08 * u, y + 3.4 * u), (0.9 * u, y + 3.45 * u)], 12, (x, 0, z), angle=30)
        for i in range(8):
            a = TAU * i / 8
            Q = facing(x + math.cos(a) * u * 0.97, z + math.sin(a) * u * 0.97, math.cos(a), math.sin(a))
            k.pipe(W, [Q(0.4 * u * math.cos(math.pi * j / 6), y + 0.55 * u + 0.45 * u * math.sin(math.pi * j / 6), 0.2 * u) for j in range(7)], 0.07 * u, 4)
            k.poly(m["dark"], Q(-0.11 * u, y + 1.7 * u, 0.02), Q(0.11 * u, y + 1.7 * u, 0.02), Q(0.11 * u, y + 2.4 * u, 0.0), Q(-0.11 * u, y + 2.4 * u, 0.0))
        k.turned(m["gold"], [(0.98 * u, y + 3.4 * u), (1.2 * u, y + 3.75 * u), (1.32 * u, y + 4.2 * u), (1.22 * u, y + 4.7 * u), (0.85 * u, y + 5.15 * u), (0.42 * u, y + 5.55 * u), (0.2 * u, y + 6.1 * u), (0.12 * u, y + 6.7 * u), (0.26 * u, y + 6.9 * u), (0.26 * u, y + 7.1 * u), (0.06 * u, y + 7.3 * u)], 18, (x, 0, z), angle=50)
        k.pipe(m["gold"], [(x, y + (7.65 + 0.32 * math.sin(t)) * u, z + 0.34 * u * math.cos(t)) for t in [math.pi * (1 + j / 8) for j in range(9)]], 0.06 * u, 4)
        b.cross(m["gold"], x, y + 7.3 * u, z, 1.9 * u)
        k.box(m["gold"], (0.09 * u, 0.09 * u, 0.5 * u), (x, y + 8.85 * u, z))
        for e in (-1, 1):
            k.pipe(m["gold"], [(x, y + 8.45 * u, z + e * 0.45 * u), (x, y + 6.6 * u, z + e * 0.8 * u), (x, y + 4.7 * u, z + e * 1.2 * u)], 0.02, 3)

    onion(-0.6, 0, 17.0, 1.45)
    for ax in (-1, 1):
        for az in (-1, 1):
            onion(-0.6 + ax * 4.3, az * 4.3, 15.4, 1.0)
    # ---- the porch: three striped arches on fat carved columns, a belfry with its own onion over them, steps
    P0, P1, w = 7.6, 12.4, 5.0
    for F, h, wide in ((facing(P1, 0, 1, 0), w, 1.9), (facing((P0 + P1) / 2, w, 0, 1), 2.4, 1.3), (facing((P0 + P1) / 2, -w, 0, -1), 2.4, 1.3)):
        spring = 4.6 if wide > 1.5 else 4.3
        striped(F, 0, 1.4, wide, spring, 0.02, "dark", 0.6, 15, 0.5)
        n = 12
        arc = [(q * math.cos(math.pi * i / n), spring + q * math.sin(math.pi * i / n)) for q in (wide + 0.6,) for i in range(n + 1)]
        k.grid(S, [[F(a, c, 0.0) for a, c in arc], [F(max(-h, min(h, a * 1.0)), 7.6, 0.0) for a, c in arc]], angle=20)
        for e in (-1, 1):
            k.poly(S, F(e * (wide + 0.6), 1.4, 0), F(e * h, 1.4, 0), F(e * h, 7.6, 0), F(e * (wide + 0.6), 7.6, 0)) if h > wide + 0.7 else None
            q = F(e * (wide + 0.35), 0, 0.15)
            k.turned(W, [(0.55, 1.4), (0.5, 2.0), (0.34, 2.2), (0.52, 2.9), (0.34, 3.5), (0.3, 3.7), (0.46, 4.0), (0.6, 4.5)], 10, (q[0], 0, q[2]), angle=40)
        lace(F, -h, h, 6.9)
    if True:
        F = facing(P1, 0, 1, 0)
        for s in (-4.2, 4.2):
            striped(F, s, 2.4, 0.42, 4.5, 0.02, "dark", 0.24, 9, 0.25)
        k.pipe(W, [F(3.1 * math.cos(math.pi * i / 14), 5.4 + 3.1 * math.sin(math.pi * i / 14), 0.4) for i in range(15)], 0.2, 5, caps=False)
        k.box(m["wood"], (2.4, 4.0, 0.15), (0, 1.4, 0.1), F)
        for i in range(7):
            k.box(S, (4.6, 1.4 * (7 - i) / 7, 0.4), (0, 0, 0.6 + i * 0.36), F)
        for e in (-1, 1):
            k.box(S, (0.7, 1.5, 3.2), (e * 2.65, 0, 1.7), F)
    k.box(S, (4.9, 1.4, 10.0), ((P0 + P1) / 2, 0, 0))
    k.grid(m["lead"], [[(mix(P0, P1, 0.5) + a * x, y, c * z) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for x, z, y in ((2.9, 5.5, 7.85), (2.0, 2.4, 8.7))], True, 20)
    cx = 9.4
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(cx + ax * 2.5, az * 2.5, ax, az)
        b.flat(F, -2.5, 2.5, 8.0, 12.0, [b.round(F, s, 9.4, 0.44, 10.6, 0, 0.35, "dark", 0.2, 0.08, 8, 7, "white", "white") for s in (-1.3, 0, 1.3)], "white", 0, 2.2)
        lace(F, -2.5, 2.5, 11.2, 0, 0.8)
        for s in (-2.3, 2.3):
            k.pipe(W, [F(s, 8.3, 0.1), F(s, 11.2, 0.1)], 0.16, 6)
    k.grid(m["lead"], [[(cx + a * r, y, c * r) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, y in ((3.1, 12.25), (0.9, 13.6))], True, 20)
    onion(cx, 0, 13.4, 0.9)
    # the railing along the street
    for F, h in ((facing(17.5, 0, 1, 0), 13.0),):
        for a, c in ((-h, -2.6), (2.6, h)):
            k.box(m["dim"], (c - a, 0.6, 0.4), ((a + c) / 2, 0, 0), F)
            n = round((c - a) / 0.42)
            for i in range(n + 1):
                s = mix(a, c, i / n)
                k.box(m["paint"], (0.05, 1.5, 0.05), (s, 0.6, 0), F)
                k.turned(m["gold"], [(0.07, 2.05), (0.01, 2.35)], 4, F(s, 0, 0))
            for y in (0.8, 1.9):
                k.box(m["paint"], (c - a, 0.06, 0.06), ((a + c) / 2, y, 0), F)
    return b.node("russian-church-geneva", 10.0)


# ------------------------------------------------------------------------ the opera
def theatre():
    # heading 153.4: x to the Place de Neuve. Green-grey stone, white columns, a curved gable with a winged figure on it; the stage's plain tower behind.
    b = Geneva()
    k, m = b.k, b.m
    S, S2, W, R = m["sage"], m["sage2"], m["marble"], m["slate"]
    A, B2, C, D = 7.2, 15.6, 17.6, 19.0                                               # floor, cornice, attic, top

    def ground(F, s0, s1, at, door=False):
        w = 1.25
        b.bands(F, s0, s1, 0, A - 0.6, [b.round(F, s, 1.0 if not door else 0.0, w, 4.4, 0, 0.7, "pane", 0.5, 0.12, 8, 9, "sage2", "sage", 0) for s in at], 0, 1.3, 0.5, S, S2)
        for s in at:
            k.box(m["wood"], (0.12, 5.4, 0.1), (s, 0.4, -0.6), F)
            k.box(m["wood"], (2 * w, 0.16, 0.12), (s, 4.3, -0.6), F)
        k.box(S2, (s1 - s0, 0.9, 0.25), ((s0 + s1) / 2, 0, 0.1), F)
        ledge(k, W, F, s0, s1, A - 0.6, 0.6, 0, 0.45)

    def upper(F, s0, s1, at, heads=True, busts=True):
        w = 0.95
        b.flat(F, s0, s1, A, B2, [[s - w, s + w, A + 1.0, A + 4.6] for s in at], "sage", 0, 2.6)
        for s in at:
            k.poly(m["pane"], F(s - w, A + 1.0, -0.4), F(s + w, A + 1.0, -0.4), F(s + w, A + 4.6, -0.4), F(s - w, A + 4.6, -0.4))
            k.box(m["wood"], (0.12, 3.6, 0.1), (s, A + 1.0, -0.36), F)
            k.box(m["wood"], (2 * w, 0.14, 0.1), (s, A + 3.4, -0.36), F)
            for e in (-1, 1):
                k.box(m["trim"], (0.32, 3.9, 0.5), (s + e * (w + 0.12), A + 0.8, 0.0), F)
            k.box(m["trim"], (2 * w + 1.3, 0.4, 0.6), (s, A + 4.6, 0.15), F)
            if heads:
                k.poly(m["relief"], F(s - w - 0.6, A + 5.0, 0.12), F(s + w + 0.6, A + 5.0, 0.12), F(s, A + 6.0, 0.12))
                for e in (-1, 1):
                    k.pipe(m["trim"], [F(s + e * (w + 0.7), A + 5.0, 0.25), F(s, A + 6.1, 0.25)], 0.12, 4)
            b.balusters(F, s - w, s + w, A, 0.95, 0.2, 0.4, "trim")
            if busts:                                                                # a head in a round, garlands beside it
                k.poly(m["wine"], *disc(F, 0.55, 0.04, s, A + 6.9, 14))
                k.grid(m["trim"], [disc(F, q, d, s, A + 6.9, 14) for q, d in ((0.55, 0.05), (0.55, 0.22), (0.76, 0.22), (0.76, 0))], True, 30)
                k.ball(W, 0.27, F(s, A + 7.02, 0.16), (1, 1.25, 0.9), 8, 6)
                k.box(W, (0.6, 0.3, 0.24), (s, A + 6.5, 0.12), F)
        cornice(F, s0, s1)

    def cornice(F, s0, s1, d=0.0, sign=True):
        ledge(k, m["trim"], F, s0, s1, B2 - 0.1, 0.4, d, d + 0.3)
        b.flat(F, s0, s1, B2 + 0.3, B2 + 1.2, [], "sage", d + 0.05, 3)
        if sign:
            k.box(m["wine"], (min(6.0, (s1 - s0) * 0.5), 0.7, 0.1), ((s0 + s1) / 2, B2 + 0.4, d + 0.08), F)
        n = max(2, round((s1 - s0) / 0.85))
        for i in range(n):
            k.box(m["trim"], (0.4, 0.36, 0.7), (mix(s0, s1, (i + 0.5) / n), B2 + 1.2, d + 0.35), F)
        ledge(k, m["trim"], F, s0 - 0.2, s1 + 0.2, B2 + 1.55, 0.45, d, d + 1.0)

    def pil(F, at, d=0.0):
        for s in at:
            b.pilaster(F, s, A, B2, d, 0.8, "sage2")

    # ---- the front: two bays, the three between white columns, two bays
    F = facing(38.4, 0, 1, 0)
    for e in (-1, 1):
        a = sorted((e * 11.2, e * 20.5))
        at = [e * 13.6, e * 18.1]
        ground(F, *a, at)
        upper(F, *a, at)
        pil(F, [e * 11.8, e * 15.85, e * 20.1])
    E = facing(39.8, 0, 1, 0)
    ground(E, -11.2, 11.2, (-6.6, 0, 6.6), True)
    for e in (-1, 1):
        wall(k, S, facing(39.1, e * 11.2, 0, e), -0.7, 0.7, 0, B2 + 1.4, 0, 3)
        for s in (3.3, 9.9):
            q = E(e * s, 0, 1.0)
            k.box(W, (1.3, 1.5, 1.3), (e * s, 0, 1.0), E)
            statue(k, W, (q[0], 1.5, q[2]), 2.7, 0.0, False, None, 280)
    b.flat(facing(38.4, 0, 1, 0), -11.2, 11.2, A, B2, [[s - 1.1, s + 1.1, A + 0.2, A + 5.0] for s in (-6.6, 0, 6.6)], "sage", 0, 2.6)
    for s in (-6.6, 0, 6.6):
        k.poly(m["pane"], F(s - 1.1, A + 0.2, -0.4), F(s + 1.1, A + 0.2, -0.4), F(s + 1.1, A + 5.0, -0.4), F(s - 1.1, A + 5.0, -0.4))
        k.box(m["wood"], (0.12, 4.8, 0.1), (s, A + 0.2, -0.36), F)
        k.box(m["wood"], (2.2, 0.14, 0.1), (s, A + 3.6, -0.36), F)
        for e in (-1, 1):
            b.corinth(F, s + e * 1.6, A + 0.1, A + 5.2, 0.24, 0.4, "marble", 8)
        k.box(m["trim"], (4.2, 0.45, 0.9), (s, A + 5.2, 0.4), F)
        k.poly(m["relief"], *[F(s + 1.9 * math.cos(math.pi * i / 8), A + 5.6 + 1.2 * math.sin(math.pi * i / 8), 0.5) for i in range(9)])
        k.pipe(m["trim"], [F(s + 1.95 * math.cos(math.pi * i / 8), A + 5.65 + 1.25 * math.sin(math.pi * i / 8), 0.6) for i in range(9)], 0.16, 4)
        k.ball(W, 0.4, F(s, A + 6.3, 0.65), (1, 1.2, 0.8), 8, 6)
        b.balusters(E, s - 1.9, s + 1.9, A, 0.95, 0.1, 0.4, "marble")
    for s in (-10.2, -9.0, -4.0, -2.7, 2.7, 4.0, 9.0, 10.2):
        b.corinth(E, s, A, B2, 0.5, -0.45, "marble", 12)
        k.box(W, (1.2, 0.95, 1.2), (s, A - 0.1, -0.45), E)
    k.box(m["dim"], (22.4, 0.4, 1.6), (0, B2 - 0.2, -0.7), E)
    cornice(E, -11.2, 11.2, 0.1, False)
    for s in (-6.6, 0, 6.6):
        k.box(m["wine"], (3.9, 0.7, 0.1), (s, B2 + 0.4, 0.2), E)
        for i in range(9):
            k.box(m["gold"], (0.22, 0.34, 0.05), (s - 1.4 + i * 0.35, B2 + 0.58, 0.27), E)
    # the attic's rail, the curved gable with its crowd, the winged figure, a group at each end
    b.balusters(E, -11.2, -5.6, C, 1.0, 0.2, 0.42, "marble")
    b.balusters(E, 5.6, 11.2, C, 1.0, 0.2, 0.42, "marble")
    n = 14
    seg = [(5.4 * math.cos(math.pi * i / n), C + 0.3 + 3.3 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    k.poly(S, *[E(a, c, -0.1) for a, c in seg])
    k.grid(m["trim"], [[E(a * u, C + 0.3 + (c - C - 0.3) * u, d) for a, c in seg] for u, d in ((0.88, -0.1), (0.88, 0.5), (1.0, 0.8), (1.09, 0.8), (1.09, -2.4))], angle=30)
    k.grid(R, [[E(a * 1.0, C + 0.2 + (c - C - 0.3) * 1.0, d) for a, c in seg] for d in (-2.0, -8.0)], angle=40)
    k.box(m["trim"], (11.6, 0.4, 1.0), (0, C, 0.1), E)
    k.grid(W, [disc(E, q, 0.2, 0, C + 1.8, 10) for q in (0.5, 0.8)], True, 30)
    for e in (-1, 1):
        for s, y, h in ((1.4, 0.6, 1.7), (2.5, 0.5, 1.2), (3.5, 0.45, 0.8)):
            k.pipe(W, [E(e * s, C + y - 0.1, 0.15), E(e * (s - 0.1), C + y + h * 0.5, 0.3), E(e * (s - 0.2), C + y + h * 0.8, 0.25)], [0.36, 0.28, 0.16], 6)
            k.ball(W, 0.17, E(e * (s - 0.22), C + y + h, 0.28), segs=6, rings=5)
        q = E(e * 9.8, 0, -0.3)
        k.box(W, (2.2, 1.4, 1.6), (e * 9.8, C, -0.3), E)
        for u in (-0.6, 0.6):
            statue(k, W, (q[0], C + 1.4, q[2] + u), 2.0, 0.3 * u, False, None, 200)
        k.poly(W, *[(q[0] - 0.3, C + 1.4 + y, q[2] + e * s) for s, y in ((0.3, 1.0), (1.2, 2.3), (1.5, 1.6), (1.2, 0.9))])
    k.box(W, (2.0, 1.2, 1.6), (0, C + 3.6, -0.2), E)
    q = E(0, 0, -0.2)
    statue(k, W, (q[0], C + 4.8, q[2]), 3.0, 0.0, True, None, 460)
    # the steps up to the doors
    for i in range(8):
        k.box(W, (23.0, 1.0 * (8 - i) / 8, 0.42), (0, 0, 0.2 + i * 0.4), E) if i < 8 else None
    # ---- the sides: a wing in the middle standing out, windows all along
    for e in (-1, 1):
        G = facing(18.0, e * 20.4, 0, e)
        sg = -1 if e > 0 else 1                                                      # ( s = sg * ( x - 18 ) )
        for x0, x1, xs in ((28.2, 38.4, (31.0, 35.6)), (-2.2, 19.6, (0.6, 4.6, 8.6, 12.6, 16.6))):
            a = sorted((sg * (x0 - 18), sg * (x1 - 18)))
            at = [sg * (x - 18) for x in xs]
            ground(G, *a, at)
            upper(G, *a, at, True, x0 > 20)
        V = facing(23.9, e * 23.2, 0, e)
        ground(V, -4.3, 4.3, (0,))
        upper(V, -4.3, 4.3, (0,), True, True)
        for q in (-3.7, -2.4, 2.4, 3.7):
            b.pilaster(V, q, A, B2, 0.02, 0.8, "sage2")
        for x, ax in ((19.6, -1), (28.2, 1)):
            wall(k, S, facing(x, e * 21.8, ax, 0), -1.4, 1.4, 0, B2 + 1.4, 0, 3)
        sg2 = [(3.9 * math.cos(math.pi * i / 10), C + 0.1 + 2.2 * math.sin(math.pi * i / 10)) for i in range(11)]
        k.poly(S, *[V(a, c, 0.0) for a, c in sg2])
        k.grid(m["trim"], [[V(a * u, C + 0.1 + (c - C - 0.1) * u, d) for a, c in sg2] for u, d in ((0.9, 0.0), (0.9, 0.5), (1.08, 0.6), (1.08, -6.0))], angle=30)
    # ---- roofs: slate mansards round the front, a zinc drum over the hall, the tower over the stage
    base = [(39.0, 21.2), (39.0, -21.2), (-2.4, -21.2), (-2.4, 21.2)]
    top = [(32.4, 14.8), (32.4, -14.8), (-2.4, -14.8), (-2.4, 14.8)]
    for i in range(4):
        if i == 2:
            continue
        p, q, u, v = base[i], base[(i + 1) % 4], top[(i + 1) % 4], top[i]
        k.grid(R, [[(mix(p[0], q[0], t / 6), C - 0.1, mix(p[1], q[1], t / 6)) for t in range(7)], [(mix(v[0], u[0], t / 6), C + 4.6, mix(v[1], u[1], t / 6)) for t in range(7)]], angle=20)
    k.poly(m["lead"], *[(x, C + 4.6, z) for x, z in top])
    for (x0, z0), (x1, z1) in zip(top, top[1:]):
        k.box(m["zinc"], (max(0.3, abs(x1 - x0)), 0.35, max(0.3, abs(z1 - z0))), ((x0 + x1) / 2, C + 4.5, (z0 + z1) / 2))
    drum = [(27.0, 11.4), (29.0, 6.0), (29.6, 0), (29.0, -6.0), (27.0, -11.4), (-2.0, -11.4), (-2.0, 11.4)]
    b.solid(m["box"], [(x, C + 7.8, z) for x, z in drum], [(x, C + 4.4, z) for x, z in drum], m["zinc"])
    b.solid(m["zinc"], [(x * 0.94 + 0.6, C + 9.4, z * 0.88) for x, z in drum], [(x + 0.7, C + 7.8, z * 1.05) for x, z in drum], m["zinc"])
    for i in range(16):
        x = mix(0, 26, i / 15)
        for e in (-1, 1):
            k.box(m["dark"], (0.9, 1.9, 0.1), (x, C + 5.1, e * 11.42))
    for ax, az, out, half in ((1, 0, -2.2, 24.8), (-1, 0, 35.8, 24.8), (0, 1, 24.8, 16.8), (0, -1, 24.8, 16.8)):
        G = facing(-19.0 + ax * 16.8, az * 24.8, ax, az)
        b.flat(G, -half, half, 0, B2 + 1.4, [], "sage", 0, 3)
        if ax <= 0:
            nn = 9 if ax else 6
            for i in range(nn):
                s = mix(-half + 2.6, half - 2.6, i / (nn - 1))
                for y in (1.4, 6.2, 11.0):
                    k.poly(m["pane"], G(s - 0.8, y, 0.03), G(s + 0.8, y, 0.03), G(s + 0.8, y + 2.8, 0.03), G(s - 0.8, y + 2.8, 0.03))
                    k.box(m["trim"], (2.2, 0.3, 0.4), (s, y + 2.8, 0.12), G)
                    k.box(m["trim"], (2.0, 0.22, 0.4), (s, y - 0.22, 0.12), G)
        cornice(G, -half, half, 0, False)
        H = facing(-19.0 + ax * 13.0, az * 15.0, ax, az)
        hh = 15.0 if ax else 13.0
        wall(k, m["box"], H, -hh, hh, C - 0.2, 32.0, 0, 3)
        ledge(k, m["zinc"], H, -hh - 0.9, hh + 0.9, 31.6, 0.6, -0.4, 1.0)
        for y in (21.6, 26.6):
            k.box(S2, (2 * hh, 0.12, 0.1), (0, y, 0.02), H)
    k.poly(R, *[(-19.0 + a * 17.4, C, c * 25.4) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.poly(m["lead"], *[(-19.0 + a * 13.4, 32.3, c * 15.4) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.pipe(m["paint"], [(26, C + 9, 0), (26, C + 21, 0)], 0.09, 5)
    k.grid(m["paint"], [[(26 - t * 2.6, C + y + 0.3 * math.sin(t * 5), 0.3 * math.sin(t * 6)) for t in (0, 0.33, 0.66, 1)] for y in (18.8, 20.7)], angle=60)
    return b.node("grand-theatre-geneva", 16.0)


BUILD = {"jet-deau": jet_deau, "saint-pierre-geneva": saint_pierre, "brunswick-monument": brunswick, "phare-des-paquis": phare, "russian-church-geneva": russian, "grand-theatre-geneva": theatre}
if __name__ == "__main__":
    OUT, WANT = sys.argv[1], sys.argv[2:] or list(BUILD)
    os.makedirs(OUT, exist_ok=True)
    for name in WANT:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])

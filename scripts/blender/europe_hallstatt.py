"""City Drive's Hallstatt: the church with the needle spire, the parish church on its ledge, the boat sheds and the market's column.

A model's x runs along its `heading`, z to the right of that, y up, metres ( icon-places.js ).
  python europe_hallstatt.py OUT id...
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import lancet, wall  # noqa: E402
from europe_rothenburg import Burg  # noqa: E402
from europe_valletta import pierced  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def stones():
    return {
        "stone": mat("hs_stone", 0xBDB0A0, 0.95), "warm": mat("hs_old", 0xB4937A, 0.95), "cool": mat("hs_base", 0x9C968E, 0.96), "trim": mat("hs_pale", 0xCFC5B4, 0.93),
        "shingle": mat("hs_slate", 0x5B5148, 0.92), "needle": mat("hs_roof", 0x48403A, 0.9), "flash": mat("hs_lead", 0xA9B4B0, 0.55, 0.35), "white": mat("hs_white", 0xEAE4D8, 0.93),
        "cast": mat("hs_cast", 0xC2B39E, 0.96), "rough": mat("hs_rubble", 0x9E9688, 0.97), "board": mat("hs_board", 0x4F3D30, 0.93), "plank": mat("hs_plank", 0x6B5442, 0.94),
        "grey": mat("hs_grey", 0x7C7167, 0.95), "post": mat("hs_post", 0x3D3029, 0.95), "pane": mat("hs_pane", 0x2A3238, 0.3, 0.25), "dark": mat("hs_dark", 0x1C1815, 0.95),
        "red": mat("hs_red", 0x9A4A38, 0.88), "face": mat("hs_face", 0xE9E3D4, 0.8), "blue": mat("hs_blue", 0x27404F, 0.6), "gilt": mat("hs_gilt", 0xD6A63C, 0.35, 0.75),
        "cover": mat("hs_cover", 0x2F6FA8, 0.8), "hull": mat("hs_hull", 0xE4E1DA, 0.5), "marble": mat("hs_marble", 0xC7A28E, 0.85), "brown": mat("hs_brown", 0x7A4A30, 0.9),
    }


class Dorf(Burg):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def blocks(self, F, s0, s1, y0, y1, n, ms=("warm", "cool", "trim", "warm")):
        """Stones of other colours in a wall."""
        for i in range(n):
            w = random.uniform(0.4, 1.4)
            s, y = random.uniform(s0 + 0.75, s1 - 0.75), y0 + 0.42 * int(max(0.0, y1 - y0 - 0.5) * random.random() / 0.42)
            self.k.poly(self.m[ms[i % len(ms)]], F(s - w / 2, y, 0.03), F(s + w / 2, y, 0.03), F(s + w / 2, y + 0.4, 0.03), F(s - w / 2, y + 0.4, 0.03))

    def clock(self, F, s, y, r, d=0.0):
        """A dial in a painted square: pale ring, dark middle, gilded hands."""
        k, m = self.k, self.m
        k.box(m["red"], (r * 2.35, r * 2.35, 0.1), (s, y - r * 1.175, d + 0.05), F)
        k.poly(m["face"], *disc(F, r, d + 0.14, s, y, 24))
        k.poly(m["blue"], *disc(F, r * 0.56, d + 0.17, s, y, 20))
        for i in range(12):
            a = TAU * i / 12
            k.pipe(m["dark"], [F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.17) for q in (0.66, 0.94)], r * 0.05, 4)
        for a, q in ((2.2, 0.62), (0.35, 0.86)):
            k.pipe(m["gilt"], [F(s, y, d + 0.21), F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.21)], r * 0.055, 4)

    def rounded(self, F, s, y0, y1, half, d=0.05, w=0.22, bars=(2, 5), trim=None):
        """A round-headed window: glass, a frame of dressed stones and small panes."""
        k, m = self.k, self.m
        spring, n = y1 - half, 9
        ring = lambda q, o: [F(s - half - q, y0, o)] + [F(s - (half + q) * math.cos(math.pi * i / n), spring + (half + q) * math.sin(math.pi * i / n), o) for i in range(n + 1)] + [F(s + half + q, y0, o)]  # noqa: E731
        k.poly(m["pane"], *ring(0, d))
        k.grid(trim or m["trim"], [ring(0, d), ring(0, d + 0.14), ring(w, d + 0.14), ring(w, 0)], angle=30)
        k.box(trim or m["trim"], (2 * half + 2 * w, 0.16, 0.24), (s, y0 - 0.16, d + 0.06), F)
        for i in range(1, bars[0] + 1):
            q = -half + 2 * half * i / (bars[0] + 1)
            top = spring + math.sqrt(max(0.0, half * half - q * q))
            k.box(m["white"], (0.07, top - y0, 0.05), (s + q, y0, d + 0.04), F)
        for i in range(1, bars[1] + 1):
            y = mix(y0, spring, i / bars[1])
            k.box(m["white"], (2 * half, 0.06, 0.05), (s, y - 0.03, d + 0.04), F)


# ------------------------------------------------------------------------ the church with the needle spire
def christ():
    # heading 343.2: x along the lake to the north, z to the water; its three gables look at the market.
    b = Dorf()
    k, m = b.k, b.m
    S, T, R = m["stone"], m["trim"], m["shingle"]
    LOW, X0, X1, H, VAL, APEX, RI = -1.5, -12.3, 10.9, 7.95, 11.2, 15.3, 18.6
    slope = (RI - VAL - 0.2) / H
    # ---- the side to the market: three gables
    W = facing(0, -H, 0, -1)                                                        # s = x
    n, x1 = 3, 7.6
    bay = (x1 - X0) / n
    for i in range(n):
        a, c = X0 + bay * i, X0 + bay * (i + 1)
        q = (a + c) / 2
        pierced(k, S, W, a, c, LOW, VAL, [], 3.0)
        k.poly(S, W(a, VAL, 0), W(c, VAL, 0), W(q, APEX, 0))
        b.blocks(W, a, c, 0.2, VAL, 46)
        b.rounded(W, q, 12.0, 13.5, 0.34, 0.03, 0.14, (0, 0))
        if i == 1:
            k.poly(m["pane"], *disc(W, 1.25, 0.05, q, 7.9, 24))
            k.grid(T, [disc(W, r, d, q, 7.9, 24) for r, d in ((1.25, 0.05), (1.25, 0.18), (1.6, 0.18), (1.6, 0.0))], True, 30)
            for j in range(4):
                g = TAU * j / 4
                k.grid(T, [disc(W, r, d, q + math.cos(g) * 0.6, 7.9 + math.sin(g) * 0.6, 12) for r, d in ((0.44, 0.06), (0.44, 0.14), (0.58, 0.14), (0.58, 0.06))], True, 30)
            b.rounded(W, q, 0.1, 3.6, 0.95, 0.03, 0.34, (1, 0))
            k.box(m["board"], (1.7, 2.7, 0.08), (q, 0.1, 0.1), W)
        else:
            b.rounded(W, q, 3.0, 8.6, 0.95, 0.03, 0.32, (2, 6))
        # its little roof runs back into the great one
        zr = -(RI - APEX) / slope
        for e, v in ((-1, a), (1, c)):
            tip = (q, APEX + 0.16, -H - 0.42)
            foot = (v + e * 0.12, VAL - 0.05, -H - 0.42)
            k.poly(R, foot, (v + e * 0.12, VAL + 0.12, -H + 0.3), (q, APEX + 0.16, zr), tip)
            k.grid(m["board"], [[foot, tip], [(foot[0], foot[1] - 0.26, foot[2]), (q, tip[1] - 0.3, tip[2])]], angle=20)
            k.pipe(T, [(v, VAL + 0.0, -H - 0.1), (q, APEX + 0.0, -H - 0.1)], 0.12, 4)
        for v in (a, c):
            k.poly(m["flash"], (v - 0.5, VAL + 0.28, -H - 0.3), (v + 0.5, VAL + 0.28, -H - 0.3), (v + 1.0, VAL + 2.2, -H + 1.9), (v - 1.0, VAL + 2.2, -H + 1.9))
            if v < x1 - 1:
                k.pipe(m["post"], [W(v, 0.0, 0.14), W(v, VAL - 0.3, 0.14)], 0.07, 5)
                k.ball(m["post"], 0.2, W(v, VAL - 0.2, 0.18), segs=6, rings=4)
    # ---- the great roof, and the wall to the lake
    E = facing((X0 + X1) / 2, H, 0, 1)
    L = (X1 - X0) / 2
    wall(k, S, E, -L, L, LOW, VAL + 0.6, 0, 3.0)
    b.blocks(E, -L, L, 0.2, VAL, 120)
    for e in (-1, 1):
        rows = [[(mix(X0 - 0.35, X1 + 0.35, i / 7), RI - slope * t * (H + (0.45 if e > 0 else 0.0)), e * t * (H + (0.45 if e > 0 else 0.0))) for i in range(8)] for t in (0, 0.33, 0.66, 1)]
        k.grid(R, rows, angle=15)
    k.pipe(R, [(X0 - 0.35, RI + 0.03, 0), (X1 + 0.35, RI + 0.03, 0)], 0.16, 6)
    k.grid(m["post"], [[E(-L, VAL - 0.15, 0.35), E(L, VAL - 0.15, 0.35)], [E(-L, VAL + 0.1, 0.5), E(L, VAL + 0.1, 0.5)]], angle=15)
    for s in (-8.2, 6.2, 9.6):
        b.rounded(E, s, 3.0, 8.4, 0.9, 0.03, 0.3, (2, 6))
    for x in (-6.0, 1.5):
        for q in (-3.0,):
            y = RI - slope * abs(q)
            k.box(m["flash"], (0.6, 0.7, 1.1), (x, y - 0.35, q + 0.3))
    # its two end walls
    for x, nx in ((X1, 1), (X0, -1)):
        F = facing(x, 0, nx, 0)                                                     # s = z * nx
        wall(k, S, F, -H, H, LOW, VAL, 0, 3.0)
        k.poly(S, F(-H, VAL, 0), F(H, VAL, 0), F(0, RI - 0.05, 0))
        b.blocks(F, -H, H, 0.2, VAL, 70)
        b.blocks(F, -3.2, 3.2, VAL, 14.6, 12)
        b.rounded(F, 0, 13.0, 15.2, 0.4, 0.03, 0.16, (0, 0))
        for e in (-1, 1):
            k.pipe(T, [F(e * (H + 0.1), VAL + 0.1, 0.12), F(0, RI + 0.12, 0.12)], 0.2, 4)
            if nx < 0:                                                              # the two shouldered corners toward the inn
                q = F(e * (H - 0.35), 0, 0.05)
                k.box(S, (1.1, 3.0, 1.1), (q[0], VAL - 1.0, q[2]))
                k.turned(R, [(1.05, VAL + 2.0), (0.9, VAL + 2.15), (0.05, VAL + 2.75)], 4, (q[0], 0, q[2]), turn=math.pi / 4, angle=20)
        for s in ((-3.6, 3.6) if nx < 0 else (3.4,)):
            b.rounded(F, s, 3.2, 8.2, 0.85, 0.03, 0.3, (2, 6))
        c = F(0, 0, 0.1)
        k.box(m["post"], (0.09, 1.5, 0.09), (c[0], RI + 0.1, 0))
        k.box(m["post"], (0.09, 0.09, 0.8), (c[0], RI + 1.05, 0))
    # ---- the choir's five sides over the lake
    ring = [(-3.9, H), (-3.0, 9.9), (-0.6, 10.9), (1.8, 9.9), (2.7, H)]
    for (xa, za), (xc, zc) in zip(ring, ring[1:]):
        q = math.dist((xa, za), (xc, zc))
        nx, nz = -(zc - za) / q, (xc - xa) / q
        F = facing((xa + xc) / 2, (za + zc) / 2, nx, nz)
        wall(k, S, F, -q / 2, q / 2, LOW, 8.6, 0, 3)
        b.blocks(F, -q / 2, q / 2, 0.2, 8.4, 12)
        b.rounded(F, 0, 3.0, 7.2, 0.55, 0.03, 0.2, (1, 5))
        k.poly(R, F(-q / 2 - 0.2, 8.4, 0.35), F(q / 2 + 0.2, 8.4, 0.35), (-0.6, 12.6, H - 0.1))
    k.box(T, (X1 - X0 + 0.3, 0.9 - LOW, 2 * H + 0.3), ((X0 + X1) / 2, LOW, 0))
    # ---- the tower
    cx, cz, w = 10.3, -5.15, 2.95
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F, U = facing(cx + nx * w, cz + nz * w, nx, nz), facing(cx + nx * (w - 0.14), cz + nz * (w - 0.14), nx, nz)
        u = w - 0.14
        wall(k, S, F, -w, w, LOW, 13.0, 0, 3)
        b.blocks(F, -w, w, 0.2, 12.8, 30)
        ledge(k, T, F, -w - 0.12, w + 0.12, 12.9, 0.3, -0.2, 0.14)
        holes = [(c - 0.44, c + 0.44, 20.2, 22.9) for c in (-1.16, 0, 1.16)]
        pierced(k, S, U, -u, u, 13.0, 25.4, holes, 3)
        for c in (-1.16, 0, 1.16):
            k.arch(S, U, c - 0.44, c + 0.44, 20.2, 22.9, c, 0.4, 22.42, 20.2, 0.9, 8, None, m["dark"], False, m["warm"])
            for y in (20.5, 20.95, 21.4, 21.85, 22.3):
                k.box(m["board"], (0.78, 0.08, 0.3), (c, y, -0.55), U)
        for c in (-0.58, 0.58):
            q = U(c, 0, -0.1)
            k.turned(T, [(0.2, 20.2), (0.2, 20.35), (0.12, 20.45), (0.12, 22.1), (0.22, 22.35), (0.24, 22.5)], 8, (q[0], 0, q[2]), angle=40)
        k.box(T, (3.6, 0.22, 0.3), (0, 19.98, 0.06), U)
        b.blocks(U, -u, u, 13.6, 19.6, 18)
        for y in (3.4, 9.2, 16.0):
            k.poly(m["dark"], *(f(a, c, 0.05) for f, a, c in ((F if y < 13 else U, -0.16, y), (F if y < 13 else U, 0.16, y), (F if y < 13 else U, 0.16, y + 1.3), (F if y < 13 else U, -0.16, y + 1.3))))
        k.poly(S, U(-u, 25.4, 0), U(u, 25.4, 0), U(0, 31.0, 0))
        b.clock(U, 0, 25.5, 1.16)
        k.box(m["dark"], (0.16, 0.9, 0.04), (0, 27.9, 0.03), U)
        for e in (-1, 1):
            k.pipe(T, [U(e * (u + 0.12), 25.3, 0.1), U(0, 31.1, 0.1)], 0.17, 4)
            k.box(T, (0.5, 0.5, 0.5), (e * (u + 0.05), 24.95, 0.0), U)
    q, g = w + 0.16, w + 0.12                                                       # corners low between the gables, their tips high
    corner = [(cx + a * q, 25.35, cz + c * q) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    tips = [(cx, 31.2, cz + g), (cx - g, 31.2, cz), (cx, 31.2, cz - g), (cx + g, 31.2, cz)]
    top = (cx, 49.0, cz)
    for i in range(4):
        for t in (tips[i], tips[i - 1]):
            seg = 5
            side = [[tuple(mix(p, o, (j / seg)) for p, o in zip(point, top)) for j in range(seg + 1)] for point in (corner[i], t)]
            k.grid(m["needle"], side, angle=12)
    k.turned(m["gilt"], [(0.1, 48.7), (0.14, 49.0), (0.42, 49.25), (0.5, 49.6), (0.42, 49.95), (0.1, 50.2)], 14, (cx, 0, cz), angle=60)
    k.box(m["gilt"], (0.12, 2.2, 0.12), (cx, 50.1, cz))
    k.box(m["gilt"], (0.12, 0.12, 1.3), (cx, 51.4, cz))
    return b.node("christuskirche-hallstatt", 12, rays=16)


# ------------------------------------------------------------------------ the parish church, on its ledge over the roofs
def maria():
    # heading 9.5: x to the north, z to the lake, where its choir stands over the village.
    b = Dorf()
    k, m = b.k, b.m
    P, C, R = m["white"], m["cast"], m["shingle"]
    LOW, EV, RI = -1.5, 10.2, 20.2
    ring = [(7.0, -16.6), (7.0, 12.2), (3.8, 15.4), (-4.8, 15.5), (-7.8, 12.9), (-8.1, -16.5)]
    mid = -0.5
    for i, ((xa, za), (xc, zc)) in enumerate(zip(ring, ring[1:] + ring[:1])):
        q = math.dist((xa, za), (xc, zc))
        nx, nz = (zc - za) / q, -(xc - xa) / q
        if (xa + xc) / 2 * nx - (xc - xa) * 0 + (za + zc) / 2 * nz < 0:
            nx, nz = -nx, -nz
        F = facing((xa + xc) / 2, (za + zc) / 2, nx, nz)
        wall(k, P, F, -q / 2, q / 2, LOW, EV, 0, 3)
        k.box(C, (q + 0.2, 1.2 - LOW, 0.16), (0, LOW, 0.04), F)
        ledge(k, P, F, -q / 2, q / 2, EV - 0.5, 0.4, 0, 0.3)
        if i in (1, 2, 3):                                                          # the choir: tall pointed lights
            for s in ((0,) if i != 2 else (-2.1, 2.1)):
                lancet(k, C, m["pane"], F, s, 2.4, 9.2, 0.62, 0.05, 0.2, 1, (4.2, 6.0))
        elif i in (0, 4):
            f = 1 if i == 4 else -1
            for z in ((9.0, 4.6) if i == 0 else (10.4, 5.4)):
                s = [a for a in (-1, 1) if abs(F(a * 5, 0, 0)[2] - (F(0, 0, 0)[2] + 5)) < 0.3][0] * (z - (za + zc) / 2)
                lancet(k, C, m["pane"], F, s, 3.4 if i == 4 else 7.0, 9.2, 0.6, 0.05, 0.2, 1, (6.0,) if i == 4 else ())
        else:
            b.rounded(F, 0, 5.4, 8.4, 0.9, 0.04, 0.24, (2, 3), C)
            k.box(m["board"], (2.2, 3.2, 0.12), (0, 0.0, 0.06), F)
            k.poly(P, F(-q / 2, EV, 0), F(q / 2, EV, 0), F(0, RI - 0.1, 0))
    for x, z, a in ((7.0, 12.2, 0.55), (3.8, 15.4, 1.15), (-4.8, 15.5, 2.0), (-7.8, 12.9, 2.65)):      # buttresses at its corners
        F = facing(x, z, math.cos(a), math.sin(a))
        for y0, y1, d in ((LOW, 5.0, 1.0), (5.0, 8.6, 0.6)):
            k.box(P, (0.9, y1 - y0, d), (0, y0, d / 2), F)
            k.poly(R, F(-0.55, y1 - 0.02, d + 0.1), F(0.55, y1 - 0.02, d + 0.1), F(0.55, y1 + 0.55, 0), F(-0.55, y1 + 0.55, 0))
    # the roof: a steep ridge to the lake, hipped round over the choir
    over = [(7.6, -17.0), (7.6, 12.5), (4.1, 16.0), (-5.0, 16.1), (-8.4, 13.2), (-8.7, -17.0)]
    ey, zh = EV - 0.35, 7.4
    A, Z = (mid, RI, -17.0), (mid, RI, zh)
    kick = lambda p, t, z: (mix(p[0], mid, t), mix(ey, RI, t ** 0.94), mix(p[1], z, t))  # noqa: E731
    for p, o, za, zc in ((over[0], over[1], -17.0, zh), (over[4], over[5], zh, -17.0)):
        k.grid(R, [[tuple(mix(u, v, j / 7) for u, v in zip(kick(p, t, za), kick(o, t, zc))) for j in range(8)] for t in (0, 0.12, 0.35, 0.65, 1)], angle=15)
    for p, o in zip(over[1:4], over[2:5]):
        k.grid(R, [[tuple(mix(u, v, j / 2) for u, v in zip(kick(p, t, zh), kick(o, t, zh))) for j in range(3)] for t in (0, 0.12, 0.35, 0.65, 0.999)], angle=15)
    for p, o in zip(over, over[1:]):
        k.grid(m["board"], [[(*p[:1], ey, p[1]), (o[0], ey, o[1])], [(p[0] * 0.95, ey - 0.1, p[1] * 0.965), (o[0] * 0.95, ey - 0.1, o[1] * 0.965)]], angle=20)
    k.pipe(R, [(mid, RI + 0.06, -17.0), (mid, RI + 0.06, zh)], 0.17, 6)
    k.box(m["gilt"], (0.09, 1.6, 0.09), (mid, RI, zh - 0.2))
    k.box(m["gilt"], (0.7, 0.09, 0.09), (mid, RI + 1.05, zh - 0.2))
    # the aisle and chapels to the north, and the low sacristy by the tower
    for x0, x1, z0, z1, e, wl, top in ((7.0, 12.6, -5.0, 9.4, 1, 5.4, 9.4), (-8.0, -11.8, 3.0, 7.7, -1, 4.4, 7.0)):
        F = facing(x1, (z0 + z1) / 2, e, 0)
        h = (z1 - z0) / 2
        wall(k, P, F, -h, h, LOW, wl, 0, 3)
        for z, f in ((z0, -1), (z1, 1)):
            k.poly(P, (x0, LOW, z), (x1, LOW, z), (x1, wl, z), (x0, top, z))
        g = 0.5 * (1 if x1 > x0 else -1)
        k.grid(R, [[(mix(x0, x1 + g, t), mix(top, wl - 0.3, t), z) for z in (z0 - 0.4, (z0 + z1) / 2, z1 + 0.4)] for t in (0, 0.5, 1)], angle=15)
        k.grid(m["board"], [[(x1 + g, wl - 0.3, z0 - 0.4), (x1 + g, wl - 0.3, z1 + 0.4)], [(x1, wl - 0.35, z0 - 0.4), (x1, wl - 0.35, z1 + 0.4)]], angle=20)
        for s in ((-4.4, 0.0, 4.4) if e > 0 else (0.0,)):
            b.rounded(F, s, 1.8, 4.0, 0.6, 0.04, 0.2, (1, 2), C)
    c = (9.9, 0, 10.6)                                                              # the round chapel with its own cap
    k.turned(P, [(2.6, LOW), (2.6, 5.6), (2.85, 5.7), (2.85, 5.95)], 16, c, angle=25)
    k.turned(R, [(3.2, 5.8), (2.5, 6.9), (1.1, 8.2), (0.3, 9.6), (0.05, 10.2)], 16, c, angle=25)
    k.ball(m["gilt"], 0.2, (c[0], 10.35, c[2]), segs=8, rings=6)
    for a in (0.2, 1.2):
        F = facing(c[0] + math.cos(a) * 2.6, c[2] + math.sin(a) * 2.6, math.cos(a), math.sin(a))
        b.rounded(F, 0, 2.0, 4.3, 0.45, 0.04, 0.16, (1, 2), C)
    # ---- the tower with its pagoda of shingles
    tx, tz, hx, hz = -11.2, -0.95, 3.0, 3.85
    for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        h, d = (hz, hx) if nx else (hx, hz)
        F = facing(tx + nx * d, tz + nz * d, nx, nz)
        holes = [(c - 0.42, c + 0.42, 18.4, 21.2) for c in (-1.0, 0, 1.0)]
        pierced(k, P, F, -h, h, LOW, 24.9, holes, 3)
        for c in (-1.0, 0, 1.0):
            k.arch(P, F, c - 0.42, c + 0.42, 18.4, 21.2, c, 0.36, 20.7, 18.4, 0.7, 8, None, m["dark"], False, P)
        for y0, y1 in ((1.6, 8.6), (10.0, 16.4), (17.4, 22.0)):                     # rough-cast panels with bitten corners, white between
            a, r = h - 0.75, 0.55
            pts = []
            for ex, ey2 in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
                bow = [(ex * (a - r + r * (1 - math.cos(t))) if False else ex * (a - r * math.cos(t)), (y0 if ey2 < 0 else y1) - ey2 * r * math.sin(t)) for t in (0.0, 0.4, 0.8, 1.18, math.pi / 2)]
                pts += bow if ex * ey2 < 0 else bow[::-1]
            if y0 < 17:
                k.poly(C, *[F(s, y, 0.03) for s, y in pts])
            else:
                for s0, s1 in ((-a, -1.62), (1.62, a)):
                    if s1 - s0 > 0.3:
                        k.poly(C, F(s0, y0, 0.03), F(s1, y0, 0.03), F(s1, y1, 0.03), F(s0, y1, 0.03))
        for y in (9.2, 16.8):
            ledge(k, P, F, -h - 0.1, h + 0.1, y, 0.28, 0, 0.12)
        # the clock, under an eyebrow of the eaves
        k.box(P, (2.7, 2.6, 0.06), (0, 23.6, 0.02), F)
        k.poly(P, *disc(F, 1.32, 0.1, 0, 25.2, 24))
        k.poly(m["face"], *disc(F, 1.05, 0.13, 0, 25.2, 24))
        k.grid(m["dark"], [disc(F, r, 0.15, 0, 25.2, 24) for r in (0.98, 1.08)], True, 30)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(m["dark"], [F(math.cos(a) * q, 25.2 + math.sin(a) * q, 0.16) for q in (0.72, 0.92)], 0.045, 4)
        for a, q in ((2.4, 0.6), (0.3, 0.85)):
            k.pipe(m["dark"], [F(0, 25.2, 0.19), F(math.cos(a) * q, 25.2 + math.sin(a) * q, 0.19)], 0.05, 4)
        # the first roof: its lower edge bows up over the dial
        n = 16
        brow = lambda s: 24.9 + 2.0 * max(0.0, math.cos(min(1.0, abs(s) / 2.05) * math.pi / 2)) ** 0.8  # noqa: E731
        rows = []
        for t, out, y in ((0, 0.95, None), (0.3, 0.45, None), (0.62, -0.35, 27.5), (1, -0.95, 28.4)):
            row = []
            for i in range(n + 1):
                f = -1 + 2 * i / n
                s = f * (h + out)
                base = brow(s) if abs(s) < 2.05 else 24.9
                yy = base + (0.0 if t == 0 else 0.75) if y is None else max(y, base * 0 + y)
                row.append(F(s, yy, out))
            rows.append(row)
        k.grid(R, rows, angle=22)
        k.grid(m["board"], [rows[0], [F((-1 + 2 * i / n) * (h + 0.9), (brow((-1 + 2 * i / n) * (h + 0.95)) if abs((-1 + 2 * i / n) * (h + 0.95)) < 2.05 else 24.9) - 0.22, 0.9) for i in range(n + 1)], [F((-1 + 2 * i / n) * h, 24.8 if abs((-1 + 2 * i / n) * h) > 1.6 else 26.2, 0) for i in range(n + 1)]], angle=22)
        # a band of boards, the second roof, a second band, and the cap
        for a, y0, y1 in ((0.98, 28.3, 29.3), (1.72, 31.3, 32.0)):
            G = facing(tx + nx * (d - a), tz + nz * (d - a), nx, nz)
            wall(k, m["brown"], G, -(h - a), h - a, y0, y1, 0, 2)
        for prof in (((0.35, 29.05), (0.7, 29.7), (1.3, 30.5), (1.75, 31.4)), ((1.3, 31.8), (1.65, 32.5), (2.3, 33.4), (2.92, 34.9))):
            k.grid(R, [[F(f * max(0.03, h - a), y, -a) for f in (-1, 0, 1)] for a, y in prof], angle=22)
            a, y = prof[0]
            k.grid(m["board"], [[F(f * (h - a), y, -a) for f in (-1, 1)], [F(f * (h - a - 0.7), y + 0.05, -a - 0.7) for f in (-1, 1)]], angle=22)
    k.pipe(m["post"], [(tx, 34.6, tz - 0.8), (tx, 35.0, tz + 0.8)], 0.1, 4)
    k.turned(m["gilt"], [(0.05, 34.8), (0.28, 35.1), (0.3, 35.35), (0.05, 35.6)], 10, (tx, 0, tz), angle=60)
    k.box(m["gilt"], (0.1, 1.5, 0.1), (tx, 35.5, tz))
    k.box(m["gilt"], (0.1, 0.1, 0.8), (tx, 36.35, tz))
    # ---- St Michael's chapel, where the painted skulls are
    o = Dorf()
    F = facing(0, 0, 0, 1)
    o.gable(F, 3.1, 8.6, LOW, 4.0, 8.6, m["white"], m["shingle"], 0.4, 0.1)
    o.rounded(F, 0, 0.0, 2.6, 0.65, 0.04, 0.2, (1, 0), m["cast"])
    o.k.box(o.m["board"], (1.2, 2.2, 0.06), (0, 0, 0.08), F)
    o.k.poly(m["pane"], *disc(F, 0.6, 0.05, 0, 5.2, 16))
    for e in (-1, 1):
        G = facing(e * 3.1, -4.3, e, 0)
        for s in (-2.2, 2.2):
            lancet(o.k, m["cast"], m["pane"], G, s, 1.4, 3.6, 0.4, 0.04, 0.14, 0)
    o.k.turned(m["shingle"], [(0.8, 8.6), (0.7, 9.2), (0.55, 10.2), (0.75, 10.3), (0.35, 11.2), (0.04, 12.6)], 8, (0, 0, -1.6), angle=20)
    b.put(o, 0, 21.6, -9.6)
    # ---- the terrace: a high wall of rough stone over the roofs, and the churchyard's iron crosses
    V = m["rough"]
    line = [(-17.6, -4.0), (-17.6, 14.5), (-11.0, 20.0), (12.0, 20.0), (17.0, 16.5), (30.0, 12.0)]
    for (xa, za), (xc, zc) in zip(line, line[1:]):
        q = math.dist((xa, za), (xc, zc))
        nx, nz = -(zc - za) / q, (xc - xa) / q
        F = facing((xa + xc) / 2, (za + zc) / 2, nx, nz)
        k.grid(V, [[F(mix(-q / 2, q / 2, i / max(2, round(q / 3))), y, d) for i in range(max(2, round(q / 3)) + 1)] for y, d in ((-15.0, 1.3), (-10, 0.9), (-5, 0.45), (0.0, 0.05), (1.0, 0.0))], angle=20)
        k.box(m["trim"], (q + 0.3, 0.16, 0.6), (0, 1.0, -0.2), F)
        wall(k, V, facing((xa + xc) / 2 - nx * 0.45, (za + zc) / 2 - nz * 0.45, -nx, -nz), -q / 2, q / 2, -0.3, 1.0, 0, 3)
    rnd = random.Random(7)
    for i in range(26):
        x, z = 14.6 + (i % 7) * 2.05, -5.2 + (i // 7) * 3.7
        if z > 13.6 - max(0.0, x - 17) * 0.4:
            continue
        y = 0.0
        k.box(m["leaf"], (1.5, 0.28, 0.8), (x, y - 0.1, z + 0.6))
        k.box(m["bloom"] if i % 3 else m["white"], (1.1, 0.16, 0.5), (x, y + 0.16, z + 0.6))
        k.box(m["board"] if i % 2 else m["post"], (0.1, 1.4, 0.1), (x, y, z))
        k.box(m["board"] if i % 2 else m["post"], (0.7, 0.1, 0.08), (x, y + 0.95, z))
        for e in (-1, 1):
            k.poly(m["board"], (x, y + 1.62, z + 0.14), (x + e * 0.5, y + 1.2 + rnd.uniform(-0.03, 0.03), z + 0.14), (x + e * 0.5, y + 1.2, z - 0.14), (x, y + 1.62, z - 0.14))
    return b.node("maria-am-berg", 12, rays=16)


# ------------------------------------------------------------------------ the row of boat sheds on the lake
def sheds():
    # heading 180: x out over the water; the sheds stand side by side along z, their mouths to the lake.
    b = Dorf()
    k, m = b.k, b.m
    rnd = random.Random(1311)
    z = -23.5
    plan = [(5.2, 13.0, 5.4, 0.0), (4.4, 11.0, 4.9, -0.8), (5.6, 14.5, 6.3, 0.9), (4.6, 12.0, 5.0, -0.4), (6.6, 15.0, 7.6, 0.6), (4.8, 12.0, 5.2, -0.9), (5.0, 13.5, 5.9, 0.4), (4.4, 11.0, 4.8, -0.6), (5.8, 14.0, 6.6, 0.7)]
    skins = [m["board"], m["plank"], m["board"], m["grey"], m["board"], m["plank"], m["grey"], m["board"], m["plank"]]
    for i, (w, long, ridge, out) in enumerate(plan):
        zc, h, skin = z + w / 2, w / 2 - 0.12, skins[i]
        x1, x0 = 6.5 + out, 6.5 + out - long
        eave = ridge - h * 0.72
        F = facing(x1, zc, 1, 0)                                                    # s = z - zc
        foot = 1.05
        # its sides and back, of upright boards over the water
        for e in (-1, 1):
            G = facing((x0 + x1) / 2, zc + e * h, 0, e)
            n = round(long / 1.1)
            for j in range(n):
                a, c = -long / 2 + long * j / n, -long / 2 + long * (j + 1) / n
                k.box(skin, (c - a - 0.05, eave - foot + 0.2, 0.08), ((a + c) / 2, foot - rnd.uniform(0, 0.12), rnd.uniform(-0.02, 0.03)), G)
            for x in (x0 + 0.2, (x0 + x1) / 2, x1 - 0.15):
                k.box(m["post"], (0.26, eave + 2.5, 0.26), (x, -2.4, zc + e * h))
        B = facing(x0, zc, -1, 0)
        wall(k, skin, B, -h, h, foot - 0.8, eave, 0, 2)
        k.poly(skin, B(-h, eave, 0), B(h, eave, 0), B(0, ridge, 0))
        # the mouth: a boarded gable over a dark opening with bent corners
        spring, half = eave - 0.55, h - 0.32
        k.poly(m["dark"], F(-h, 0.0, -long * 0.62), F(h, 0.0, -long * 0.62), F(h, eave, -long * 0.62), F(0, ridge, -long * 0.62), F(-h, eave, -long * 0.62))
        n = max(8, round(2 * h / 0.3))
        for j in range(n):
            a, c = -h + 2 * h * j / n, -h + 2 * h * (j + 1) / n
            low = lambda s: spring + min(0.75, 1.1 * max(0.0, half - abs(s))) if abs(s) < half else foot - 0.5  # noqa: E731
            top = lambda s: ridge - 0.05 - abs(s) * (ridge - eave) / h  # noqa: E731
            q = (a + c) / 2
            k.poly(skin, F(a + 0.02, low(q), 0.02), F(c - 0.02, low(q), 0.02), F(c - 0.02, top(c), 0.02), F(a + 0.02, top(a), 0.02))
        for e in (-1, 1):
            k.box(m["post"], (0.3, spring + 2.6, 0.3), (e * half, -2.4, 0.0), F)
            b.bar(F, (e * half, spring - 0.6), (e * (half - 0.85), spring + 0.75), 0.2, 0.12, m["post"], -0.05)
            # the roof: rows of shingles, their edges ragged
            R = m["shingle"] if i % 3 else m["grey"]
            up = lambda t, xx, dy=0.0: (xx, mix(eave - 0.38, ridge + 0.1, t) + dy, zc + e * mix(h + 0.5, 0, t))  # noqa: E731
            rows = 6
            for r in range(rows):
                p, q = r / rows, (r + 1) / rows + 0.02
                k.grid(R, [[up(p, x, 0.1 + rnd.uniform(-0.02, 0.02)) for x in (x0 - 0.3, (x0 + x1) / 2, x1 + 0.75)], [up(min(1, q), x, 0.02) for x in (x0 - 0.3, (x0 + x1) / 2, x1 + 0.75)]], angle=10)
            k.grid(m["board"], [[up(0, x1 + 0.77, 0.12), up(1, x1 + 0.77, 0.12)], [up(0, x1 + 0.77, -0.14), up(1, x1 + 0.77, -0.14)]], angle=10)
            k.grid(m["dark"], [[up(0, x0, -0.02), up(0, x1 + 0.7, -0.02)], [up(1, x0, -0.1), up(1, x1 + 0.7, -0.1)]], angle=10)
        k.pipe(m["post"], [(x0 - 0.3, ridge + 0.14, zc), (x1 + 0.78, ridge + 0.14, zc)], 0.09, 5)
        k.box(m["post"], (2 * half, 0.2, 0.2), (0, spring + 0.72, 0.05), F)
        if i in (2, 4, 8):                                                          # a loft's small window
            k.box(m["trim"], (0.8, 0.8, 0.08), (0, ridge - 1.55, 0.06), F)
            k.poly(m["pane"], *[F(s, y, 0.12) for s, y in ((-0.3, ridge - 1.45), (0.3, ridge - 1.45), (0.3, ridge - 0.85), (-0.3, ridge - 0.85))])
        # a jetty inside, and a boat at most of them
        k.box(m["plank"], (long * 0.62, 0.12, 0.8), ((x0 + x1) / 2 + long * 0.18, 0.75, zc - h + 0.5))
        if i not in (1, 5):
            L, B2, xb = rnd.uniform(4.6, 6.0), min(1.7, 2 * half - 1.4), x1 - rnd.uniform(1.4, 3.0)
            hull = [m["hull"], m["brown"], m["hull"], m["blue"]][i % 4]
            ribs = []
            for t in (0, 0.12, 0.3, 0.55, 0.8, 1.0):
                b2 = B2 / 2 * (math.sin(math.pi * min(1, 0.18 + t * 0.62)) ** 0.8 if t < 1 else 0.05)
                y = 0.62 + 0.28 * t ** 2
                ribs.append([(xb - L + L * t, yy, zc + 0.35 + ww) for ww, yy in ((-b2, y), (-b2 * 0.86, 0.12), (0, -0.15), (b2 * 0.86, 0.12), (b2, y))])
            k.grid(hull, ribs, angle=30)
            if i % 2 == 0:                                                          # under its tarpaulin
                k.grid(m["cover"] if i % 4 == 0 else m["cast"], [[r[0], (r[2][0], r[0][1] + 0.38 * math.sin(math.pi * min(0.9, 0.15 + j / 5)), r[2][2]), r[4]] for j, r in enumerate(ribs)], angle=30)
            else:
                for t in (0.35, 0.65):
                    k.box(m["plank"], (0.3, 0.06, B2 * 0.8), (xb - L + L * t, 0.55, zc + 0.35))
        z += w
    # a boardwalk along their backs, and mooring posts out in the lake
    k.box(m["plank"], (2.0, 0.16, 47.0), (-8.4, 0.9, 0))
    for q in (-22, -14.5, -5.5, 2.5, 11.5, 20.5):
        x = 9.5 + rnd.uniform(0.0, 2.4)
        k.pipe(m["post"], [(x, -2.5, q), (x + rnd.uniform(-0.12, 0.12), 1.5 + rnd.uniform(0, 0.5), q)], 0.13, 6)
    return k.node("boathouses-hallstatt", 6, 0.44, 16, ground=False, broad=True)


# ------------------------------------------------------------------------ the market's column
def trinity():
    # heading 0: x north. Steps, a fountain's ring of carved marble, and the pillar of clouds.
    b = Dorf()
    k, m = b.k, b.m
    G, M, T = m["cool"], m["marble"], m["trim"]
    for i, (r, y0, y1) in enumerate(((4.7, -0.5, 0.24), (4.2, 0.24, 0.48), (3.7, 0.48, 0.72), (3.25, 0.72, 0.96))):
        k.turned(G, [(r, y0), (r, y1), (0.2, y1)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    ap = math.cos(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        R = 2.75
        F = facing(math.cos(a) * R * ap, math.sin(a) * R * ap, math.cos(a), math.sin(a))
        h = R * math.sin(math.pi / 8)
        k.box(M, (2 * h, 0.26, 0.36), (0, 0.96, -0.1), F)
        k.box(M, (2 * h + 0.06, 0.2, 0.46), (0, 2.0, -0.1), F)
        n = 3
        for j in range(n):
            s = -h + 2 * h * (j + 0.5) / n
            k.grid(M, [[F(s + math.cos(TAU * q / 12) * r, 1.61 + math.sin(TAU * q / 12) * r * 1.12, d) for q in range(12)] for r, d in ((0.22, -0.2), (0.22, 0.02), (0.35, 0.02), (0.35, -0.2))], True, 40)
            if j:
                k.box(M, (0.12, 0.8, 0.2), (-h + 2 * h * j / n, 1.21, -0.1), F)
        q = (math.cos(a + math.pi / 8) * R, 0, math.sin(a + math.pi / 8) * R)
        k.box(M, (0.42, 1.26, 0.42), (q[0] * 0.98, 0.96, q[2] * 0.98))
        k.ball(M, 0.2, (q[0] * 0.98, 2.4, q[2] * 0.98), segs=8, rings=6)
    k.turned(m["pane"], [(2.5, 1.35), (0.5, 1.35)], 8, (0, 0, 0), turn=math.pi / 8)
    k.turned(T, [(1.25, 0.96), (1.25, 2.0), (1.4, 2.1), (1.4, 2.3), (1.0, 2.5), (0.85, 2.7), (0.85, 4.0), (1.0, 4.15), (1.12, 4.3), (1.12, 4.45), (0.7, 4.6)], 4, (0, 0, 0), turn=math.pi / 4, angle=25)
    # the pillar: clouds winding up it, with small angels, and gold at the top
    k.turned(T, [(0.42, 4.5), (0.36, 6.5), (0.28, 8.6), (0.2, 9.6)], 10, angle=50)
    rnd = random.Random(1744)
    for i in range(110):
        t = i / 110
        a = TAU * t * 5.2 + rnd.uniform(-0.5, 0.5)
        r = mix(0.40, 0.17, t) + rnd.uniform(-0.05, 0.05)
        k.ball(T, rnd.uniform(0.17, 0.3) * mix(1.1, 0.75, t), (math.cos(a) * r, mix(4.6, 9.7, t), math.sin(a) * r), segs=7, rings=5)
    for i, (a, y) in enumerate(((0.4, 5.3), (2.6, 6.1), (4.4, 6.9), (0.9, 7.7))):
        statue(k, T, (math.cos(a) * 0.62, y, math.sin(a) * 0.62), 1.0, a)
    for i in range(4):
        a = TAU * i / 4 + math.pi / 4
        statue(k, T, (math.cos(a) * 1.05, 2.45, math.sin(a) * 1.05), 1.5, a)
    k.turned(m["gilt"], [(0.05, 9.6), (0.3, 9.8), (0.34, 10.05), (0.05, 10.35)], 10, angle=60)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(m["gilt"], [(0, 10.75, 0), (0, 10.75 + math.sin(a) * (0.62 if i % 2 else 0.45), math.cos(a) * (0.62 if i % 2 else 0.45))], 0.03, 4)
    k.ball(m["gilt"], 0.2, (0, 10.75, 0), segs=8, rings=6)
    # the round stone trough beside it, with a small spout
    c = (7.6, 0, 1.8)
    k.turned(M, [(1.75, -0.4), (1.75, 0.15), (1.6, 0.3), (1.7, 0.85), (1.82, 0.95), (1.6, 0.95), (1.5, 0.6), (0.1, 0.6)], 12, c, angle=25)
    k.turned(m["pane"], [(1.55, 0.78), (0.05, 0.78)], 12, c)
    k.turned(M, [(0.3, 0.6), (0.24, 1.7), (0.36, 1.85), (0.36, 2.0), (0.15, 2.3), (0.05, 2.6)], 8, c, angle=30)
    for e in (-1, 1):
        k.pipe(m["iron"], [(c[0], 1.5, c[2]), (c[0] + e * 0.55, 1.5, c[2]), (c[0] + e * 0.7, 1.3, c[2])], 0.04, 5)
    return b.node("trinity-hallstatt", 4)


BUILD = {"christuskirche-hallstatt": christ, "maria-am-berg": maria, "boathouses-hallstatt": sheds, "trinity-hallstatt": trinity}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1505)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

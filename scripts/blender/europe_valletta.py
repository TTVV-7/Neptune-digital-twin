"""City Drive's Valletta: the Carmelite church and its great oval dome, St Paul's and its spire, St John's Co-Cathedral, the arches of the Upper Barrakka.

x runs along the town's long streets, north-east to the sea ( heading 52.4 ), z to the right of that; y up, metres, y 0 the street.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, statue  # noqa: E402


def stones():
    return {
        "stone": mat("va_stone", 0xDFC997, 0.94), "trim": mat("va_quoin", 0xE8D7AE, 0.92), "old": mat("va_old", 0xCDB985, 0.96), "pale": mat("va_pale", 0xDDCFAB, 0.95),
        "pane": mat("va_pane", 0x2A3036, 0.4, 0.25), "dark": mat("va_dark", 0x201D19, 0.95), "door": mat("va_door", 0x4A3324, 0.85), "slate": mat("va_slate", 0x5E5A55, 0.85),
        "iron": mat("va_iron", 0x24272A, 0.6, 0.4), "bell": mat("va_bell", 0x5D7A68, 0.6, 0.5), "face": mat("va_face", 0xF0EADB, 0.8), "roof": mat("va_roof", 0xC7BB9E, 0.95),
        "louvre": mat("va_louvre", 0x6B4A34, 0.85), "step": mat("va_step", 0xD5C8A8, 0.95),
    }


def box4(x0, x1, z0, z1):
    """A rectangle's corners, the way round Kit.band wants them."""
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def sides(x0, x1, z0, z1):
    """Its four walls: a frame facing out from the middle of each, and half its length."""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    return {"+x": (facing(x1, cz, 1, 0), (z1 - z0) / 2), "-x": (facing(x0, cz, -1, 0), (z1 - z0) / 2), "+z": (facing(cx, z1, 0, 1), (x1 - x0) / 2), "-z": (facing(cx, z0, 0, -1), (x1 - x0) / 2)}


def pierced(k, m, F, s0, s1, y0, y1, holes, step=3.4):
    """A wall with holes left in it: [ s0, s1, y0, y1 ] each, for an arch or a door to stand in."""
    ss, ys = sorted({s0, s1, *(v for a in holes for v in a[:2])}), sorted({y0, y1, *(v for a in holes for v in a[2:])})
    for a, b in zip(ss, ss[1:]):
        for c, d in zip(ys, ys[1:]):
            if not any(h[0] < (a + b) / 2 < h[1] and h[2] < (c + d) / 2 < h[3] for h in holes):
                wall(k, m, F, a, b, c, d, 0, step)


def pilaster(k, m, F, s, y0, y1, w=0.9, d=0.22):
    k.box(m, (w, y1 - y0, d), (s, y0, d / 2), F)
    k.box(m, (w + 0.24, 0.45, d + 0.12), (s, y0, (d + 0.12) / 2), F)
    k.box(m, (w + 0.2, 0.3, d + 0.12), (s, y1 - 0.42, (d + 0.12) / 2), F)


def opening(k, m, F, s, y0, y1, half, d=0.02, bars=True, round_=True, hood=True):
    """A window in a plain wall: its glass, its frame, a round head or a flat one with a ledge over it."""
    n = 8
    if round_:
        spring = y1 - half
        ring = [(s - half, y0)] + [(s - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(s + half, y0)]
        rim = [(s - half - 0.2, y0)] + [(s - (half + 0.2) * math.cos(math.pi * i / n), spring + (half + 0.2) * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(s + half + 0.2, y0)]
    else:
        ring = [(s - half, y0), (s - half, y1), (s + half, y1), (s + half, y0)]
        rim = [(s - half - 0.2, y0), (s - half - 0.2, y1 + 0.2), (s + half + 0.2, y1 + 0.2), (s + half + 0.2, y0)]
    k.poly(m["pane"], *[F(a, b, d) for a, b in ring])
    k.grid(m["trim"], [[F(a, b, d) for a, b in ring], [F(a, b, d + 0.14) for a, b in ring], [F(a, b, d + 0.14) for a, b in rim], [F(a, b, 0) for a, b in rim]], angle=25)
    k.box(m["trim"], (2 * half + 0.7, 0.16, 0.3), (s, y0 - 0.16, d + 0.13), F)
    if hood and not round_:
        k.box(m["trim"], (2 * half + 0.8, 0.18, 0.42), (s, y1 + 0.32, d + 0.2), F)
    if bars:
        k.box(m["trim"], (0.07, y1 - y0 - 0.05, 0.05), (s, y0, d + 0.03), F)
        for t in (0.36, 0.68):
            k.box(m["trim"], (2 * half, 0.07, 0.05), (s, mix(y0, y1, t), d + 0.03), F)


def cornice(high, out):
    """A classical cornice's section, its foot at y 0."""
    return [(0, 0), (out * 0.25, high * 0.12), (out * 0.25, high * 0.34), (out * 0.6, high * 0.5), (out * 0.95, high * 0.6), (out, high * 0.86), (out * 0.9, high), (0, high)]


def up(section, y):
    return [(d, y + q) for d, q in section]


def oval(a, b, cx=0.0, cz=0.0):
    """A point of an oval at an angle, and the frame of a wall touching it there."""
    def at(t, more=0.0):
        nx, nz = math.cos(t) / a, math.sin(t) / b
        q = math.hypot(nx, nz)
        return facing(cx + a * math.cos(t) + nx / q * more, cz + b * math.sin(t) + nz / q * more, nx / q, nz / q)
    return at


def belfry(k, m, x, z, w, y0, y1, half, foot, spring, bell=True, thick=0.9):
    """A square stage open on all four sides through round arches, a bell in it."""
    for F, h in sides(x - w / 2, x + w / 2, z - w / 2, z + w / 2).values():
        k.arch(m["stone"], F, -h, h, y0, y1, 0, half, spring, foot, thick, 8, (0.22, 0.12))
        for e in (-1, 1):
            pilaster(k, m["trim"], F, e * (h - 0.42), y0, y1, 0.7, 0.16)
    k.poly(m["old"], *[(x + a * (w / 2 - 0.1), foot + 0.02, z + b * (w / 2 - 0.1)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    if bell:
        r = half * 0.72
        k.turned(m["bell"], [(r * 1.05, 0), (r, 0.12), (r * 0.78, r * 0.7), (r * 0.62, r * 1.35), (r * 0.3, r * 1.62), (0.03, r * 1.66)], 12, (x, spring - r * 1.05, z))
        k.box(m["louvre"], (w * 0.9, 0.2, 0.2), (x, spring + r * 0.62, z))


# ------------------------------------------------------------------------ the Carmelite church
def carmelite():
    k, m = Kit(), stones()
    X, Z, T = 23.1, 11.75, 15.4
    # The church's walls: two orders of pilasters, small windows, a cornice; its front looks back up the street ( -x ).
    for name, (F, h) in sides(-X, X, -Z, Z).items():
        pierced(k, m["stone"], F, -h, h, 0, T, [(-2.6, 2.6, 0, 7.2)] if name == "-x" else [], 3.6)
        k.box(m["old"], (2 * h + 0.3, 5.5, 0.3), (0, -4.5, 0.05), F)
        if name in ("+z", "-z"):
            n = 9
            for i in range(n + 1):
                pilaster(k, m["trim"], F, -h + 0.6 + (2 * h - 1.2) * i / n, 1.0, T - 1.6, 1.0)
            for i in range(n):
                s = -h + 0.6 + (2 * h - 1.2) * (i + 0.5) / n
                opening(k, m, F, s, 9.2, 12.0, 0.62)
                if i % 3 == 1:
                    k.poly(m["door"], F(s - 0.8, 0.05, 0.05), F(s + 0.8, 0.05, 0.05), F(s + 0.8, 3.1, 0.05), F(s - 0.8, 3.1, 0.05))
                    k.box(m["trim"], (2.3, 0.3, 0.4), (s, 3.2, 0.2), F)
                else:
                    opening(k, m, F, s, 2.4, 5.4, 0.62, round_=False)
        elif name == "+x":
            for s in (-7.6, -2.6, 2.6):
                opening(k, m, F, s, 3, 6, 0.7, round_=False)
                opening(k, m, F, s, 9.2, 12, 0.62)
    box = box4(-X, X, -Z, Z)
    k.band(m["trim"], box, [(0, 7.0), (0.25, 7.15), (0.35, 7.5), (0, 7.6)])
    k.band(m["trim"], box, up(cornice(1.6, 0.95), T - 1.6))
    k.band(m["stone"], box, [(0, T), (0, T + 1.1), (0.12, T + 1.15), (0.12, T + 1.35), (-0.4, T + 1.35), (-0.4, T + 0.1)])
    k.poly(m["roof"], (-X, T + 0.1, -Z), (X, T + 0.1, -Z), (X, T + 0.1, Z), (-X, T + 0.1, Z))
    # Its front: a door between columns, a round window over it, a gable with scrolls against the sky.
    F, h = sides(-X, X, -Z, Z)["-x"]
    for s in (-10.6, -6.6, 6.6, 10.6):
        k.column(m["trim"], F, s, 0.55, 1.0, 7.0, 0.48, 12)
        k.column(m["trim"], F, s, 0.5, 7.7, T - 1.6, 0.42, 12)
        k.box(m["trim"], (1.5, 1.0, 1.3), (s, 0, 0.6), F)
    for s in (-3.4, 3.4):
        k.column(m["trim"], F, s, 0.9, 1.0, 7.2, 0.55, 12)
        k.box(m["trim"], (1.6, 1.0, 1.8), (s, 0, 0.8), F)
    k.box(m["trim"], (9.4, 1.0, 1.9), (0, 7.2, 0.9), F)
    k.grid(m["trim"], [[F(-4.9, 8.2, d), F(0, 10.4, d), F(4.9, 8.2, d)] for d in (1.9, 0)], angle=20)
    k.poly(m["stone"], F(-4.7, 8.2, 1.7), F(4.7, 8.2, 1.7), F(0, 10.2, 1.7))
    k.arch(m["stone"], F, -2.6, 2.6, 0, 7.2, 0, 1.35, 4.2, None, 0.3, 10, (0.25, 0.3), m["door"])
    for s in (-8.6, 8.6):
        opening(k, m, F, s, 2.4, 5.4, 0.75, round_=False)
        opening(k, m, F, s, 9.4, 12.2, 0.7)
    opening(k, m, F, 0, 10.8, 13.2, 0.9)
    for i in range(12):                    # (The street falls away to the harbour, so the way in is up a flight of steps.)
        k.box(m["step"], (8.0, 0.2, 2.4 + 0.3 * i), (0, -0.2 * (i + 1), (2.4 + 0.3 * i) / 2), F)
    out = [(-9.0, T), (-7.6, T + 0.4), (-6.2, T + 1.6), (-5.4, T + 3.2), (0, T + 5.4), (5.4, T + 3.2), (6.2, T + 1.6), (7.6, T + 0.4), (9.0, T)]
    k.poly(m["stone"], *[F(s, y, 0.3) for s, y in out])
    k.poly(m["stone"], *[F(s, y, -0.7) for s, y in out])
    k.grid(m["trim"], [[F(s, y, 0.65) for s, y in out], [F(s * 1.02, y + 0.45, 0.65) for s, y in out], [F(s * 1.02, y + 0.45, -0.9) for s, y in out]], angle=30)
    statue(k, m["trim"], tuple(F(0, T + 5.8, -0.1)), 2.4, math.pi)
    # The drum: an oval of twenty-four windows, two slim columns between every pair of them.
    cx, D, a, b, N = -3.0, 16.4, 15.1, 11.35, 24
    k.grid(m["old"], [[(cx + math.cos(TAU * i / 48) * q * a, y, math.sin(TAU * i / 48) * q * b) for i in range(48)] for q, y in ((1.05, T), (1.05, D - 0.2), (1.02, D + 0.6))], True, 30)
    at = oval(a, b, cx)
    ends = [(cx + a * math.cos(TAU * (i - 0.5) / N), b * math.sin(TAU * (i - 0.5) / N)) for i in range(N)]
    for i in range(N):
        p, q = ends[i], ends[(i + 1) % N]
        long, mx, mz = math.dist(p, q), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        nx, nz = (q[1] - p[1]) / long, -(q[0] - p[0]) / long
        if (mx - cx) * nx + mz * nz < 0:
            nx, nz = -nx, -nz
        G = facing(mx, mz, nx, nz)
        k.arch(m["stone"], G, -long / 2, long / 2, D, 25.2, 0, 0.72, 22.4, 18.5, 0.55, 8, (0.24, 0.16), m["pane"])
        k.box(m["trim"], (1.9, 0.22, 0.34), (0, 18.28, 0.16), G)
        k.box(m["trim"], (0.08, 4.4, 0.06), (0, 18.5, -0.5), G)
        for y in (19.8, 21.2, 22.4):
            k.box(m["trim"], (1.44, 0.08, 0.06), (0, y, -0.5), G)
        H = at(TAU * (i - 0.5) / N)
        for s in (-0.42, 0.42):
            k.column(m["trim"], H, s, 0.32, D + 0.9, 25.1, 0.27, 8)
        k.box(m["trim"], (1.75, 1.0, 0.95), (0, D, 0.3), H)
        k.box(m["trim"], (1.7, 1.0, 0.86), (0, 25.1, 0.3), H)
    ring = lambda q, n=72: [(cx + (a + q) * math.cos(TAU * i / n), (b + q) * math.sin(TAU * i / n)) for i in range(n)]  # noqa: E731
    course = lambda mm, section, n=72, angle=22: k.grid(mm, [[(x, y, z) for x, z in ring(q, n)] for q, y in section], True, angle)  # noqa: E731
    course(m["trim"], [(0, 25.2), (0.35, 25.3), (0.35, 25.9), (0.7, 26.1), (1.05, 26.35), (1.1, 26.65), (0.4, 26.75)])
    for i in range(N):                     # the balustrade, a pier over every pair of columns
        H = at(TAU * (i - 0.5) / N)
        k.box(m["trim"], (0.9, 1.35, 0.5), (0, 26.7, 0.45), H)
        for j in range(1, 6):
            G = at(TAU * (i - 0.5 + j / 6) / N)
            k.box(m["trim"], (0.2, 0.95, 0.2), (0, 26.75, 0.45), G)
    course(m["trim"], [(0.27, 27.68), (0.62, 27.68), (0.62, 27.95), (0.27, 27.95), (0.27, 27.68)])
    # The dome: broad flat ribs, one over every pair of columns, running up to the lantern.
    foot, rise, r0, stop = 27.0, 14.6, 2.55, math.radians(76)
    rows = []
    for j in range(17):
        t = stop * (j / 16) ** 0.92
        q = (math.cos(t) - math.cos(stop)) / (1 - math.cos(stop))
        y = foot + rise * math.sin(t) / math.sin(stop)
        row = []
        for i in range(N):
            for f, o in ((-0.62, 0.0), (-0.585, 0.3), (-0.415, 0.3), (-0.38, 0.0), (-0.12, 0.07)):
                w = TAU * (i + f) / N
                lift = o * (0.35 + 0.65 * q)
                row.append((cx + math.cos(w) * (r0 + (a - 0.75 - r0) * q + lift), y, math.sin(w) * (r0 + (b - 0.75 - r0) * q + lift)))
        rows.append(row)
    k.grid(m["pale"], rows, True, 28)
    # The lantern, its little columns, its cap, the ball and the cross.
    L = foot + rise
    k.turned(m["trim"], [(3.0, L - 0.5), (3.05, L + 0.1), (2.75, L + 0.3), (2.6, L + 1.4), (2.8, L + 1.6), (2.8, L + 1.9), (0.1, L + 1.95)], 24, (cx, 0, 0), angle=25)
    for i in range(8):
        G = around(TAU * i / 8, 1.62, 0, cx, 0)
        k.arch(m["stone"], G, -0.68, 0.68, L + 1.9, L + 7.0, 0, 0.36, L + 5.4, L + 2.5, 0.2, 6, (0.12, 0.08), m["pane"])
        H = around(TAU * (i + 0.5) / 8, 1.7, 0, cx, 0)
        k.column(m["trim"], H, 0, 0.42, L + 1.9, L + 7.0, 0.24, 8)
    k.turned(m["trim"], [(1.6, L + 6.9), (2.35, L + 7.05), (2.35, L + 7.4), (2.7, L + 7.7), (2.7, L + 7.95), (1.5, L + 8.05)], 24, (cx, 0, 0), angle=25)
    for i in range(8):
        H = around(TAU * (i + 0.5) / 8, 1.2, 0, cx, 0)
        k.add(m["trim"], [H(s, y, d) for s in (-0.14, 0.14) for d, y in ((0, L + 8.0), (1.15, L + 8.0), (0.75, L + 8.7), (0.35, L + 9.6), (0, L + 10.0))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4)], 30)
    k.turned(m["pale"], [(1.35, L + 8.0), (1.3, L + 10.0), (1.6, L + 10.2), (1.6, L + 10.45), (1.25, L + 10.7), (0.95, L + 11.5), (0.42, L + 12.3), (0.32, L + 12.9), (0.6, L + 13.2), (0.62, L + 13.5), (0.3, L + 13.9), (0.05, L + 14.1)], 16, (cx, 0, 0), angle=35)
    k.box(m["pale"], (0.24, 3.0, 0.24), (cx, L + 13.9, 0))
    k.box(m["pale"], (0.24, 0.24, 1.7), (cx, L + 15.6, 0))
    # The bell tower at the back corner by the street, open through two storeys.
    x, z, w = 18.7, 8.0, 5.6
    cube(k, m["stone"], x - w / 2, x + w / 2, z - w / 2, z + w / 2, T, 20.0, 3.0, False)
    k.band(m["trim"], box4(x - w / 2, x + w / 2, z - w / 2, z + w / 2), up(cornice(0.8, 0.45), 19.4))
    belfry(k, m, x, z, w, 20.2, 27.0, 1.15, 20.9, 24.8)
    k.band(m["trim"], box4(x - w / 2, x + w / 2, z - w / 2, z + w / 2), up(cornice(0.8, 0.5), 26.7))
    belfry(k, m, x, z, w, 27.5, 33.6, 1.15, 28.2, 31.4, False)
    k.band(m["trim"], box4(x - w / 2, x + w / 2, z - w / 2, z + w / 2), up(cornice(1.1, 0.7), 33.4))
    cube(k, m["stone"], x - w / 2 + 0.2, x + w / 2 - 0.2, z - w / 2 + 0.2, z + w / 2 - 0.2, 34.4, 35.4)
    return k.node("carmelite-dome", 7.0, 0.42, 18, broad=True)


# ------------------------------------------------------------------------ St Paul's, and its spire
def st_pauls():
    k, m = Kit(), stones()
    # The church is a plain temple in the Greek manner: a long hall under a low dark roof, six Ionic columns on the square ( +x ).
    x0, x1, z0, z1, T = -15.0, 20.4, -15.8, 15.8, 11.6
    for name, (F, h) in sides(x0, x1, z0, z1).items():
        pierced(k, m["stone"], F, -h, h, 0, T, [(-2.2, 2.2, 1.2, 9.4)] if name == "+x" else [], 3.6)
        k.box(m["old"], (2 * h + 0.3, 2.9, 0.3), (0, -1.8, 0.05), F)
        n = 6 if name in ("+z", "-z") else 5
        for i in range(n + 1):
            pilaster(k, m["trim"], F, -h + 0.6 + (2 * h - 1.2) * i / n, 1.1, T - 1.5, 1.05)
        for i in range(n):
            s = -h + 0.6 + (2 * h - 1.2) * (i + 0.5) / n
            if name != "+x" or i in (0, n - 1):
                opening(k, m, F, s, 4.0, 8.6, 0.95)
    box = box4(x0, x1, z0, z1)
    k.band(m["trim"], box, up(cornice(1.5, 0.85), T - 1.5))
    k.band(m["stone"], box, [(0.1, T), (0.1, T + 0.9), (-0.4, T + 0.9), (-0.4, T)])
    k.poly(m["roof"], (x0, T + 0.05, z0), (x1, T + 0.05, z0), (x1, T + 0.05, z1), (x0, T + 0.05, z1))
    # (The nave stands up over its aisles, its roof of dark slates.)
    a, U = 9.6, 14.6
    cube(k, m["stone"], x0 + 0.4, x1 - 0.4, -a, a, T, U, 3.6, False)
    k.band(m["trim"], box4(x0 + 0.4, x1 - 0.4, -a, a), up(cornice(0.7, 0.5), U - 0.6))
    for e in (-1, 1):
        k.grid(m["slate"], [[(mix(x0, x1, i / 8), y, e * z) for i in range(9)] for z, y in ((a + 0.7, U - 0.05), (0, U + 3.6))], angle=20)
    for x in (x0 + 0.4, x1 - 0.4):
        k.poly(m["stone"], (x, U, -a), (x, U, a), (x, U + 3.5, 0))
    F = facing(x1, 0, 1, 0)
    w, deep, high = 9.4, 4.6, 11.0
    for i in range(6):
        s = -w + 0.7 + (2 * w - 1.4) * i / 5
        k.column(m["trim"], F, s, deep - 0.8, 1.2, high, 0.6, 14, False)
        k.box(m["trim"], (1.5, 0.35, 1.5), (s, 1.2, deep - 0.8), F)
        k.box(m["trim"], (1.5, 0.22, 1.35), (s, high - 0.24, deep - 0.8), F)
        for e in (-1, 1):                  # an Ionic capital's scrolls
            k.pipe(m["trim"], [F(s + e * 0.62, high - 0.5, deep - 0.8 + q) for q in (-0.62, 0.62)], 0.3, 8)
    for i in range(6):
        k.box(m["step"], (2 * w + 1.4 + 0.7 * (6 - i), 0.2, deep + 0.35 * (6 - i)), (0, 0.2 * i, (deep + 0.35 * (6 - i)) / 2), F)
    k.box(m["trim"], (2 * w + 0.4, 1.7, deep - 0.1), (0, high, deep / 2), F)
    k.box(m["trim"], (2 * w + 1.4, 0.45, deep + 0.6), (0, high + 1.7, (deep + 0.6) / 2), F)
    k.poly(m["stone"], F(-w, high + 2.1, deep - 0.3), F(w, high + 2.1, deep - 0.3), F(0, high + 5.4, deep - 0.3))
    k.grid(m["trim"], [[F(-w - 0.7, high + 2.1, d), F(0, high + 5.4, d), F(w + 0.7, high + 2.1, d)] for d in (deep + 0.3,)] + [[F(-w - 0.7, high + 2.6, d), F(0, high + 6.0, d), F(w + 0.7, high + 2.6, d)] for d in (deep + 0.3, 0)], angle=20)
    k.arch(m["stone"], F, -2.2, 2.2, 1.2, 9.4, 0, 1.4, 6.2, None, 0.25, 10, (0.3, 0.25), m["door"])
    for s in (-5.2, 5.2):
        opening(k, m, F, s, 4.0, 8.2, 0.9)
    # The low rooms behind.
    cube(k, m["stone"], -24.3, x0, -7.6, z1, 0, 8.4, 3.6)
    k.band(m["trim"], box4(-24.3, x0, -7.6, z1), up(cornice(0.7, 0.4), 7.8))
    F, h = sides(-24.3, x0, -7.6, z1)["-x"]
    for s in (-9.0, -5.4, -1.8, 1.8, 5.4, 9.0):
        opening(k, m, F, s, 1.6, 4.0, 0.6, round_=False)
        opening(k, m, F, s, 5.4, 7.2, 0.5, round_=False, hood=False)
    # The tower: plain below, a disc on each side of the middle stage, tall louvred openings between pilasters for the bells.
    x, z, w = -19.9, -11.7, 8.2
    q = w / 2
    box = box4(x - q, x + q, z - q, z + q)
    for name, (F, h) in sides(x - q, x + q, z - q, z + q).items():
        wall(k, m["stone"], F, -h, h, 0, 31.0, 0, 3.0)
        k.box(m["old"], (w + 0.5, 1.4, 0.4), (0, 0, 0.05), F)
        for y0, y1 in ((3.0, 6.4), (11.0, 15.2)):
            opening(k, m, F, 0, y0, y1, 0.85)
        for e in (-1, 1):
            for j in range(9):             # quoins, long and short
                k.box(m["trim"], (1.3 if j % 2 else 0.9, 0.92, 0.16), (e * (h - (0.65 if j % 2 else 0.45)), 1.6 + j * 1.0, 0.02), F)
            pilaster(k, m["trim"], F, e * (h - 0.75), 11.0, 20.0, 1.1, 0.2)
        k.grid(m["trim"], [[F(math.cos(TAU * i / 20) * r, 24.6 + math.sin(TAU * i / 20) * r, d) for i in range(20)] for r, d in ((1.75, 0), (1.75, 0.25), (1.35, 0.25), (1.35, 0.06))], True, 25)
        k.poly(m["pale"], *[F(math.cos(TAU * i / 20) * 1.36, 24.6 + math.sin(TAU * i / 20) * 1.36, 0.05) for i in range(20)])
        for e in (-1, 1):
            pilaster(k, m["trim"], F, e * (h - 0.6), 21.3, 27.6, 0.95, 0.18)
        # The bells' stage.
        k.arch(m["stone"], F, -h + 0.35, h - 0.35, 28.9, 39.0, 0, 1.15, 35.2, 30.2, 0.7, 10, (0.3, 0.2), m["dark"])
        for j in range(9):
            y = 30.4 + j * 0.62
            k.poly(m["louvre"], F(-1.15, y, -0.25), F(1.15, y, -0.25), F(1.15, y + 0.42, -0.6), F(-1.15, y + 0.42, -0.6))
        for e in (-1, 1):
            for s in (h - 0.85, h - 2.0):
                pilaster(k, m["trim"], F, e * s, 29.2, 38.8, 0.72, 0.24)
        # (A scrolled gablet over the cornice, on each side.)
        g = [(-1.7, 40.6), (-1.5, 41.5), (-0.8, 42.0), (-0.45, 43.0), (0, 43.5), (0.45, 43.0), (0.8, 42.0), (1.5, 41.5), (1.7, 40.6)]
        k.poly(m["trim"], *[F(s, y, 0.05) for s, y in g])
        k.grid(m["trim"], [[F(s, y, 0.05) for s, y in g], [F(s, y, -0.7) for s, y in g]], angle=30)
    k.band(m["trim"], box, [(0, 10.2), (0.3, 10.35), (0.35, 10.8), (0, 10.95)])
    k.band(m["trim"], box, up(cornice(1.2, 0.6), 20.0))
    k.band(m["trim"], box, up(cornice(1.3, 0.6), 27.6))
    inner = box4(x - q + 0.35, x + q - 0.35, z - q + 0.35, z + q - 0.35)
    k.poly(m["roof"], *[(a, 28.9, b) for a, b in box])
    k.band(m["trim"], inner, up(cornice(1.8, 1.0), 38.9))
    k.poly(m["roof"], *[(a, 40.6, b) for a, b in inner])
    for a in (-1, 1):
        for b in (-1, 1):                  # urns on the corners
            k.turned(m["trim"], [(0.62, 40.6), (0.62, 41.5), (0.75, 41.6), (0.4, 41.9), (0.3, 42.2), (0.62, 42.8), (0.55, 43.3), (0.2, 43.8), (0.26, 44.0), (0.03, 44.6)], 8, (x + a * (q - 0.95), 0, z + b * (q - 0.95)), angle=35)
    # The spire: eight sides, leaves up its edges, a little window on every other one.
    base, tip, r = 40.6, 64.0, 3.35
    k.turned(m["pale"], [(r, base), (r, base + 1.6), (r * 0.94, base + 1.9)] + [(mix(r * 0.92, 0.16, t), mix(base + 1.9, tip, t)) for t in (0, 0.17, 0.34, 0.5, 0.67, 0.84, 1)], 8, (x, 0, z), turn=TAU / 16, angle=15)
    for i in range(8):
        for j in range(1, 11):
            t = j / 11.5
            G = around(TAU * (i + 0.5) / 8, mix(r * 0.92, 0.16, t), mix(base + 1.9, tip, t), x, z)
            c = 0.3 - 0.12 * t
            k.box(m["trim"], (c, c * 1.1, c * 1.7), (0, 0, c * 0.4), G, 0.5)
    for i in range(4):
        G = around(TAU * i / 4, r * 0.86 * math.cos(TAU / 16), 0, x, z)
        k.box(m["trim"], (1.35, 2.5, 1.0), (0, base + 2.6, -0.1), G)
        k.poly(m["dark"], G(-0.34, base + 2.9, 0.42), G(0.34, base + 2.9, 0.42), G(0.34, base + 4.4, 0.42), G(0, base + 4.9, 0.42), G(-0.34, base + 4.4, 0.42))
        k.add(m["trim"], [G(-0.85, base + 5.0, 0.55), G(0.85, base + 5.0, 0.55), G(0, base + 6.7, 0.55), G(-0.85, base + 5.0, -1.0), G(0.85, base + 5.0, -1.0), G(0, base + 6.7, -1.0)], [(0, 1, 2), (1, 4, 5, 2), (0, 2, 5, 3)], 20)
    k.ball(m["trim"], 0.34, (x, tip, z), segs=8, rings=6)
    k.box(m["iron"], (0.1, 1.8, 0.1), (x, tip + 0.2, z))
    k.box(m["iron"], (0.1, 0.1, 0.9), (x, tip + 1.2, z))
    return k.node("st-pauls-valletta", 7.0, 0.42, 18, broad=True)


# ------------------------------------------------------------------------ St John's Co-Cathedral
def st_johns():
    k, m = Kit(), stones()
    # Its front looks down St John's Square ( -x ): two square towers, the middle set back a little between them, a porch with a balcony.
    X, W, T = 31.5, 17.4, 15.6
    cube(k, m["stone"], -X + 9.4, X, -9.0, 9.0, 0, T, 3.8, False)
    k.grid(m["roof"], [[(x, T - 0.6 + 2.2 * math.sin(math.pi * j / 8), -9.0 * math.cos(math.pi * j / 8)) for x in (-X + 1.2, 0, X)] for j in range(9)], angle=40)
    k.band(m["trim"], box4(-X + 9.4, X, -9.0, 9.0), up(cornice(1.0, 0.6), T - 0.9))
    for z0, z1 in ((-W, -9.0), (9.0, W + 3.4)):
        cube(k, m["stone"], -X + 9.4, X - (0 if z0 < 0 else 6), z0, z1, 0, 10.8, 3.8)
        k.band(m["trim"], box4(-X + 9.4, X - (0 if z0 < 0 else 6), z0, z1), up(cornice(0.8, 0.45), 10.2))
    for e in (-1, 1):
        far = W if e < 0 else W + 3.4
        F = facing(3.0, e * far, 0, e)
        for i in range(7):
            s = -21 + i * 6.6
            if e > 0 and abs(s) > 18.5:
                continue
            k.box(m["trim"], (1.5, 9.6, 0.7), (s, 0, 0.25), F)
            opening(k, m, F, s + 3.3, 5.6, 8.4, 0.75)
    F = facing(-X, 0, -1, 0)
    # The middle: tall pilasters, two niches, the porch, the great round moulding over its window, a gable.
    half, back = 8.0, -0.9
    M = lambda s, y, d: F(s, y, d + back)  # noqa: E731
    pierced(k, m["stone"], M, -half, half, 1.4, 16.4, [(-2.2, 2.2, 1.4, 8.0), (-6.6, -4.7, 3.6, 8.2), (4.7, 6.6, 3.6, 8.2)])
    for s in (-7.4, -3.9, 3.9, 7.4):
        pilaster(k, m["trim"], M, s, 1.4, 10.4, 1.0, 0.25)
        pilaster(k, m["trim"], M, s, 11.6, 15.4, 1.0, 0.2)
    for y, h, o in ((10.4, 1.2, 0.5), (15.4, 1.1, 0.8)):
        k.cornice(m["trim"], M, -half, half, up(cornice(h, o), y), False)
    k.poly(m["roof"], M(-half, 16.45, 0.5), M(half, 16.45, 0.5), M(half, 16.45, -9), M(-half, 16.45, -9))
    k.poly(m["stone"], M(-4.6, 16.5, 0.1), M(4.6, 16.5, 0.1), M(0, 18.6, 0.1))
    k.grid(m["trim"], [[M(-5.2, 16.45, d), M(0, 18.75, d), M(5.2, 16.45, d)] for d in (0.75,)] + [[M(-5.2, 16.95, d), M(0, 19.3, d), M(5.2, 16.95, d)] for d in (0.75, -1.5)], angle=20)
    k.pipe(m["face"], [M(0, 18.8, -0.4), M(0, 26.0, -0.4)], 0.07, 6)
    k.box(m["bell"], (0.9, 1.1, 0.3), (0, 16.9, 0.25), M, 0.6)
    for s in (-5.65, 5.65):                # the niches
        k.arch(m["stone"], M, s - 0.95, s + 0.95, 3.6, 8.2, s, 0.72, 6.3, 4.0, 0.6, 8, (0.2, 0.2), m["old"])
        k.box(m["trim"], (2.0, 0.25, 0.5), (s, 3.7, 0.2), M)
    r = 2.55
    k.grid(m["trim"], [[M(math.cos(math.pi * i / 16) * q, 11.3 + math.sin(math.pi * i / 16) * q, d) for i in range(17)] for q, d in ((r, 0.02), (r, 0.45), (r + 0.55, 0.45), (r + 0.6, 0.0))], angle=30)
    opening(k, m, M, 0, 10.3, 12.6, 0.85, 0.05, True, False)
    # The porch: a pair of columns either side of the door, a balcony on them.
    k.arch(m["stone"], M, -2.2, 2.2, 1.4, 8.0, 0, 1.45, 4.9, None, 0.5, 10, (0.25, 0.2), m["door"])
    for s in (-2.75, 2.75):
        k.box(m["trim"], (1.2, 1.1, 1.9), (s, 1.4, 0.95), M)
        k.column(m["pale"], M, s, 1.3, 2.5, 7.6, 0.45, 14)
        k.box(m["trim"], (1.0, 5.1, 0.3), (s, 2.5, 0.15), M)
    k.box(m["trim"], (6.9, 0.95, 2.0), (0, 7.6, 1.0), M)
    k.box(m["trim"], (7.4, 0.3, 2.4), (0, 8.55, 1.2), M)
    for s in [-3.4 + i * 0.36 for i in range(20)]:
        k.box(m["trim"], (0.16, 0.8, 0.16), (s, 8.85, 2.15), M)
    for e in (-1, 1):
        for d in (0.5, 1.05, 1.6):
            k.box(m["trim"], (0.16, 0.8, 0.16), (e * 3.45, 8.85, d), M)
        k.box(m["trim"], (0.3, 0.2, 2.2), (e * 3.45, 9.65, 1.15), M)
    k.box(m["trim"], (7.2, 0.2, 0.32), (0, 9.65, 2.15), M)
    # Broad steps all across the front, an iron rail at their head.
    for i in range(7):
        d = 3.4 + 0.42 * (7 - i)
        k.box(m["step"], (2 * half + 3.0 - 0.0 * i, 0.2, d + 0.9), (0, 0.2 * i, d / 2 - 0.45), F)
    # The towers.
    w = 9.4
    for e in (-1, 1):
        x, z = -X + w / 2, e * (half + w / 2)
        q = w / 2
        box = box4(x - q, x + q, z - q, z + q)
        for name, (G, h) in sides(x - q, x + q, z - q, z + q).items():
            wall(k, m["stone"], G, -h, h, 0, 20.4, 0, 3.1)
            k.box(m["old"], (w + 0.4, 1.5, 0.35), (0, 0, 0.05), G)
            for c in (-1, 1):
                pilaster(k, m["trim"], G, c * (h - 0.6), 1.5, 10.4, 1.1, 0.24)
                pilaster(k, m["trim"], G, c * (h - 0.55), 12.0, 19.2, 1.0, 0.2)
            if name in ("-x", "+z" if e > 0 else "-z"):
                opening(k, m, G, 0, 3.0, 4.0, 0.4, round_=False, hood=False)
                opening(k, m, G, 0, 12.4, 13.7, 0.4)
                if name == "-x" and e < 0 or name != "-x":
                    opening(k, m, G, 0, 15.4, 17.4, 0.55)
        k.band(m["trim"], box, up(cornice(1.4, 0.6), 10.4))
        k.band(m["trim"], box, up(cornice(1.2, 0.6), 19.2))
        k.poly(m["roof"], *[(a, 20.4, b) for a, b in box])
        belfry(k, m, x, z, w - 1.0, 20.4, 26.6, 1.25, 21.4, 24.2)
        top = box4(x - q + 0.5, x + q - 0.5, z - q + 0.5, z + q - 0.5)
        k.band(m["trim"], top, up(cornice(1.2, 0.8), 26.4))
        k.poly(m["roof"], *[(a, 27.5, b) for a, b in top])
        if e < 0:
            k.turned(m["trim"], [(1.6, 27.4), (1.6, 28.1), (1.35, 28.2), (0.16, 32.4), (0.3, 32.6), (0.3, 32.9), (0.05, 33.1)], 4, (x, 0, z), turn=math.pi / 4, angle=20)
            k.pipe(m["iron"], [(x, 33.0, z), (x, 35.2, z)], 0.06, 5)
            k.box(m["iron"], (0.08, 0.08, 1.0), (x, 34.3, z))
        else:
            # The great clock with a small dial either side under it, and three bells hung in a frame of stone on top.
            G = facing(x - q, z, -1, 0)
            clockface(k, m["face"], m["trim"], m["iron"], G, 16.9, 1.55, 0.12)
            for s in (-1.7, 1.7):
                clockface(k, m["face"], m["trim"], m["iron"], G, 14.5, 0.8, 0.12, s)
            for a in (-1, 1):
                for b in (-1, 1):
                    k.box(m["trim"], (0.7, 3.4, 0.7), (x + a * 1.5, 27.5, z + b * 1.5), None, 0.85)
                    k.turned(m["trim"], [(0.35, 31.2), (0.42, 31.5), (0.2, 31.9), (0.05, 32.4)], 8, (x + a * 1.5, 0, z + b * 1.5))
            for a in (-1, 1):
                k.box(m["trim"], (0.6, 0.55, 3.6), (x + a * 1.5, 30.7, z))
                k.box(m["trim"], (3.6, 0.55, 0.6), (x, 30.7, z + a * 1.5))
            k.turned(m["bell"], [(1.0, 28.6), (0.95, 28.75), (0.72, 29.5), (0.55, 30.2), (0.1, 30.6)], 14, (x, 0, z))
    return k.node("st-johns-valletta", 7.0, 0.42, 18, broad=True)


BUILD = {"carmelite-dome": carmelite, "st-pauls-valletta": st_pauls, "st-johns-valletta": st_johns}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1566)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

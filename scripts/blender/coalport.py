"""Roberts Bank's coal terminal for City Drive, and the big gearless bulk carriers that load there.
  python coalport.py OUT deltaport-coal|deltaport-bulk|port-collier|port-collier-red [preview]
Written on the port's own axes: +x along compass 121.6, z to the right of it, from 49.0215, -123.1590; heights over the sea, metres.
deltaport-coal is the yard (its middle at YARD, y 0 its ground), deltaport-bulk the surge tower, the jetty and both berths (SEA, y 0 the water); a ship: +x the bow.
Where each thing stands and how high is off Canada's 1 m lidar and the open map; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import bmesh  # noqa: E402
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from portkit import plates, shell, stage  # noqa: E402
from sulphur import bar, guard, ribbed  # noqa: E402

YARD, SEA, GROUND = (-50.0, 590.0), (420.0, 900.0), 4.0
BERMS = (502.0, 667.0)
# The heaps' ridges: from and to along the yard, how far across it, how high they stand.
HEAPS = [(-468, -345, 459, 17), (-215, -70, 459, 20), (165, 385, 459, 14), (-470, -300, 546, 21), (-150, 15, 546, 12), (205, 392, 546, 22),
         (-365, -190, 624, 15), (-70, 95, 624, 21), (255, 395, 624, 18), (-335, -160, 710, 20), (-45, 125, 710, 14), (205, 330, 710, 21)]
MASTS = [(436, 470), (436, 548), (431, 594), (426, 642), (398, 722), (119, 430), (152, 586), (-250, 584), (7, 752), (-452, 743), (-270, 432), (-497, 418), (-470, 703)]


def paints():
    m = lambda n, *a: mat("rb_" + n, *a)  # noqa: E731
    return {"tan": m("tan", 0xc4a27a, 0.65, 0.1), "brown": m("brown", 0x74523d, 0.7, 0.1), "dark": m("dark", 0x25272a, 0.75), "grey": m("grey", 0x8d9192, 0.8), "teal": m("teal", 0x7c9d96, 0.6, 0.1),
            "conc": m("conc", 0xa5a196, 0.95), "rust": m("rust", 0x9a5b41, 0.8), "dust": m("dust", 0x67645f, 0.95), "dusty": m("dusty", 0x413f3d, 0.95), "belt": m("belt", 0x1c1d1f, 0.9), "yellow": m("yellow", 0xd9ab2c, 0.6), "white": m("white", 0xe4e5e0, 0.6),
            "steel": m("steel", 0x4b4f52, 0.7, 0.2), "ballast": m("ballast", 0x6d6a65, 0.95), "tyre": m("tyre", 0x18191a, 0.95), "pane": m("pane", 0x24333d, 0.2, 0.3)}


def coal_paint():
    """Black, with the brown and grey bands it falls in, streaked down where it has run."""
    rnd = np.random.default_rng(21)
    N = 512
    c = np.ones((N, N, 3)) * rgb(0x2b2a2b)
    c *= (1 + 0.20 * noise((N, N), 70, 5, rnd) + 0.10 * noise((N, N), 5, 5, rnd) + 0.10 * noise((N, N), 90, 90, rnd))[..., None]
    c += (rgb(0x55504b) - c) * (np.clip(noise((N, N), 60, 14, rnd) - 0.8, 0, 1) * 0.45)[..., None]
    return picture("rb_coal", np.clip(c, 0, 1), 0.92)


def frame(o, turn):
    """o's own axes: s ahead, y up, d to the right of it."""
    u, v = (math.cos(turn), math.sin(turn)), (-math.sin(turn), math.cos(turn))
    return lambda s, y, d: (o[0] + u[0] * s + v[0] * d, y, o[1] + u[1] * s + v[1] * d)


def lattice(k, m, F, a, b, wide, high, bay, thick=0.4, low=None):
    """A box of lattice from a = ( s, y ) to b, its foot on that line: four chords, the sides' zigzag, struts across."""
    n = max(2, round(math.dist(a, b) / bay))
    at = lambda t, h, d: F(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, d)  # noqa: E731
    for d in (-wide / 2, wide / 2):
        bar(k, m, at(0, 0, d), at(1, 0, d), thick)
        bar(k, m, at(0, high, d), at(1, high, d), thick)
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            bar(k, low or m, at(t0, high if i % 2 else 0, d), at(t1, 0 if i % 2 else high, d), thick * 0.55)
    for i in range(n + 1):
        bar(k, m, at(i / n, 0, -wide / 2), at(i / n, 0, wide / 2), thick * 0.7)
        if i % 2 == 0:
            bar(k, m, at(i / n, high, -wide / 2), at(i / n, high, wide / 2), thick * 0.6)


def gallery(k, p, a, b, wide=3.6, high=2.6, bay=6.0, m="steel", bents=24.0, foot=GROUND, hood=True):
    """A conveyor on its trusses from ( x, z, height of its floor ) to another, a hood over the belt and a walk beside it, on trestles."""
    long = math.dist(a[:2], b[:2])
    F = frame(a[:2], math.atan2(b[1] - a[1], b[0] - a[0]))
    lattice(k, p[m], F, (0, a[2]), (long, b[2]), wide, high, bay, 0.3)
    q = lambda s, h, d: F(s, a[2] + (b[2] - a[2]) * s / long + h, d)  # noqa: E731
    w = wide / 2
    for face in ([(0, 0.05, -w), (0, 0.05, w), (long, 0.05, w), (long, 0.05, -w)], [(0, -0.05, -w), (long, -0.05, -w), (long, -0.05, w), (0, -0.05, w)]):
        k.poly(p["grey"], *[q(*c) for c in face])
    bar(k, p["belt"], q(0, 0.9, 0.3), q(long, 0.9, 0.3), 1.6, 0.35)
    if hood:                                                                                    # a half round of sheet over the belt
        arc = [(w + 0.12, high), (w * 0.7, high + 0.75), (0, high + 1.05), (-w * 0.7, high + 0.75), (-w - 0.12, high)]
        for (d0, h0), (d1, h1) in zip(arc, arc[1:]):
            k.poly(p["steel"], q(0, h0, d0), q(long, h0, d0), q(long, h1, d1), q(0, h1, d1))
            k.poly(p["steel"], q(0, h1, d1), q(long, h1, d1), q(long, h0, d0), q(0, h0, d0))
    n = max(1, round(long / bents))
    for i in range(n):
        s = long * (i + 0.5) / n
        top = a[2] + (b[2] - a[2]) * s / long
        if top - foot < 2.0:
            continue
        for d in (-1, 1):
            bar(k, p[m], F(s, foot, d * (w + 0.09 * (top - foot))), F(s, top, d * w), 0.45)
            k.box(p["conc"], (1.5, 0.7, 1.5), (s, foot - 0.2, d * (w + 0.09 * (top - foot))), F)
        for j in range(max(1, round((top - foot) / 6))):
            h = foot + 6.0 * j
            if h + 5 < top:
                e = lambda y: w + 0.09 * (top - y)  # noqa: E731
                bar(k, p[m], F(s, h, -e(h)), F(s, min(top, h + 6), e(min(top, h + 6))), 0.22)
                bar(k, p[m], F(s, h, e(h)), F(s, min(top, h + 6), -e(min(top, h + 6))), 0.22)
    return F


def house(k, p, skin, x, z, w, d, y0, y1, open_to=None, foot=GROUND):
    """A transfer tower: ribbed steel, on open legs as far up as open_to, a rail round its roof."""
    r = [(x - w / 2, z - d / 2), (x + w / 2, z - d / 2), (x + w / 2, z + d / 2), (x - w / 2, z + d / 2)]
    skin.walls(r[::-1], open_to or y0, y1)
    k.box(p["grey"], (w + 0.5, 0.25, d + 0.5), (x, y1, z))
    guard(k, p["yellow"], [(a, y1 + 0.25, b) for a, b in r + r[:1]], 3.5)
    k.box(p["steel"], (1.8, 1.5, 1.8), (x + w * 0.2, y1 + 0.25, z))
    if open_to:
        for a, b in r:
            bar(k, p["steel"], (a, foot, b), (a, open_to, b), 0.5)
            k.box(p["conc"], (1.5, 0.7, 1.5), (a, foot - 0.2, b))
        for q in range(4):
            (a, b), (c, e) = r[q], r[(q + 1) % 4]
            bar(k, p["steel"], (a, foot, b), (c, open_to, e), 0.25)
            bar(k, p["steel"], (c, foot, e), (a, open_to, b), 0.25)
            bar(k, p["steel"], (a, open_to, b), (c, open_to, e), 0.4)


def machine(k, p, x, z, aim, tip, tail, wheel=True):
    """A stacker-reclaimer astride its berm: ways off its boom ( degrees from along the yard ), its tip's height, and which way its feeder trails."""
    g = GROUND + 1.5
    F = frame((x, z), 0)
    T = p["tan"]
    for s in (-5.5, 5.5):
        for d in (-4.6, 4.6):
            bar(k, T, F(s, g + 1.4, d), F(s * 0.62, g + 9.5, d * 0.75), 1.1)
            bar(k, p["brown"], F(s - 2.6, g + 1.0, d), F(s + 2.6, g + 1.0, d), 1.0, 1.0)
            for e in (-1.9, -0.6, 0.6, 1.9):
                k.pipe(p["dark"], [F(s + e, g + 0.5, d - 0.3), F(s + e, g + 0.5, d + 0.3)], 0.5, 8)
    for d in (-4.6, 4.6):
        bar(k, T, F(-5.5, g + 2.2, d), F(5.5, g + 2.2, d), 0.8, 1.0)
        bar(k, T, F(-4.4, g + 6.0, d * 0.86), F(4.4, g + 6.0, d * 0.86), 0.5)
    k.box(T, (9.0, 1.4, 9.0), (0, g + 9.3, 0), F)
    k.turned(p["brown"], [(3.6, g + 10.7), (3.6, g + 12.4), (0, g + 12.4)], 18, (x, 0, z))
    B = frame((x, z), math.radians(aim))
    y = g + 12.4
    k.box(T, (9.5, 2.2, 6.4), (0, y, 0), B)
    # The mast: a frame leaning over the slew ring, the boom's and the weight's ties from its head.
    head = y + 19.5
    for d in (-1, 1):
        bar(k, T, B(3.6, y + 2, d * 2.9), B(-1.0, head, d * 1.4), 0.85)
        bar(k, T, B(-5.0, y + 2, d * 2.9), B(-1.8, head, d * 1.4), 0.7)
        bar(k, T, B(1.8, y + 9, d * 2.35), B(-3.7, y + 9, d * 2.35), 0.4)
        bar(k, T, B(3.6, y + 2, d * 2.9), B(-3.7, y + 9, d * 2.35), 0.3)
        bar(k, T, B(-1.0, head, d * 1.4), B(-24.0, y + 7.0, d * 2.4), 0.34)
        for s in (22.0, 41.0):
            bar(k, T, B(-1.0, head, d * 1.4), B(s, y + (tip - y) * s / 50 + 3.0, d * 1.7), 0.3)
    k.box(T, (3.0, 0.9, 4.4), (-1.4, head, 0), B)
    guard(k, p["yellow"], [B(-3.2, head + 0.9, -2.4), B(0.4, head + 0.9, -2.4), B(0.4, head + 0.9, 2.4), B(-3.2, head + 0.9, 2.4), B(-3.2, head + 0.9, -2.4)], 3.0)
    lattice(k, T, B, (4.0, y + 0.4), (50.0, tip), 3.6, 3.0, 4.2, 0.42)
    bar(k, p["belt"], B(-2, y + 1.6, 0), B(50, tip + 1.2, 0), 1.7, 0.4)
    bar(k, p["grey"], B(4, y + 1.2, 2.7), B(48, tip + 0.6, 2.7), 1.1, 0.12)
    guard(k, p["yellow"], [B(4, y + 1.2, 3.25), B(48, tip + 0.6, 3.25)], 5.0)
    lattice(k, T, B, (-4.0, y + 1.0), (-22.0, y + 3.2), 4.6, 3.2, 4.4, 0.5)
    k.box(p["brown"], (6.0, 6.0, 7.0), (-24.5, y + 0.6, 0), B)
    k.box(p["teal"], (5.0, 3.4, 5.0), (-12.5, y + 5.6, 0), B)
    k.box(p["white"], (2.6, 2.6, 2.4), (30, y + (tip - y) * 0.6 + 0.2, -3.2), B)
    k.box(p["pane"], (2.66, 1.1, 2.46), (30, y + (tip - y) * 0.6 + 1.3, -3.2), B)
    if wheel:                                                                                   # the bucket wheel, turning across the boom's side
        c = (51.5, tip + 0.8)
        n = 9
        for i in range(18):
            a0, a1 = 2 * math.pi * i / 18, 2 * math.pi * (i + 1) / 18
            for d in (-2.6, -1.5):
                bar(k, T, B(c[0] + 3.3 * math.cos(a0), c[1] + 3.3 * math.sin(a0), d), B(c[0] + 3.3 * math.cos(a1), c[1] + 3.3 * math.sin(a1), d), 0.35, 0.7)
        for i in range(n):
            a = 2 * math.pi * i / n
            bar(k, T, B(*c, -2.05), B(c[0] + 3.2 * math.cos(a), c[1] + 3.2 * math.sin(a), -2.05), 0.35)
            q = (c[0] + 4.1 * math.cos(a), c[1] + 4.1 * math.sin(a))
            bar(k, p["dark"], B(q[0] - 0.7 * math.sin(a), q[1] + 0.7 * math.cos(a), -2.05), B(q[0] + 0.7 * math.sin(a), q[1] - 0.7 * math.cos(a), -2.05), 1.6, 1.3)
        k.pipe(p["brown"], [B(*c, -3.0), B(*c, 1.6)], 0.8, 12)
    else:
        bar(k, p["dark"], B(50.5, tip + 1.8, 0), B(50.5, tip - 3.0, 0), 1.6)
    # Its feeder: the yard's belt lifted up to it off the berm behind.
    lattice(k, T, F, (tail * 6.0, g + 12.0), (tail * 46.0, g + 0.6), 3.0, 1.6, 4.4, 0.34)
    bar(k, p["belt"], F(tail * 3.0, g + 13.6, 0), F(tail * 48.0, g + 1.2, 0), 1.6, 0.3)
    for s in (17.0, 31.0):
        h = g + 12.0 - (s - 6) * 11.4 / 40
        for d in (-1, 1):
            bar(k, T, F(tail * s, g + 0.6, d * 4.2), F(tail * s, h, d * 1.5), 0.45)
        bar(k, T, F(tail * s, g + 0.9, -4.4), F(tail * s, g + 0.9, 4.4), 0.5)


def moved(o, at, up=0.0):
    """The model set back about its own middle, y 0 its ground."""
    for v in o.data.vertices:
        v.co.x -= at[0]
        v.co.y += at[1]
        v.co.z -= up
    return o


def coal(name):
    k, p, roll = Kit(), paints(), random.Random(11)
    heap, clad = Skin(coal_paint(), 1.0), Skin(ribbed("rb_clad", 0x7c9d96), 6.0)
    g = GROUND
    # The heaps: cones run together along each ridge, some ends dug back in steps.
    for h, (x0, x1, zc, top) in enumerate(HEAPS):
        n = max(2, round((x1 - x0) / 21))
        dug = roll.random() < 0.45
        for spread, up, tone in ((13.0, 0.16, "dust"), (5.0, 0.26, "dusty")):                       # black dust trodden out round its foot
            r, bend = top * 1.36 + spread, [roll.uniform(0, 6.28) for _ in range(3)]
            ring = []
            for q in range(44):
                a = 2 * math.pi * q / 44
                w = r + 2.6 * math.sin(5 * a + bend[0]) + 1.8 * math.sin(9 * a + bend[1]) + 1.2 * math.sin(16 * a + bend[2])
                ring.append(((x1 if math.cos(a) > 0 else x0) + w * math.cos(a), g + up, zc + max(-top * 1.36 - 7, min(top * 1.36 + 7, w * math.sin(a)))))
            mid = lambda q: (x1 if math.cos(2 * math.pi * (q % 44) / 44) > 0 else x0, g + up, zc)  # noqa: E731
            for q in range(44):
                c = [ring[(q + 1) % 44], ring[q], mid(q)] + ([mid(q + 1)] if mid(q) != mid(q + 1) else [])
                k.poly(p[tone], *c)
        cones = []
        for i in range(n + 1):
            t = i / n
            c = top * roll.uniform(0.84, 1.03) * (0.55 + 0.45 * min(1, 2.2 * (1 - t)) if dug else 1)
            cones.append((x0 + (x1 - x0) * t + roll.uniform(-3, 3), zc + roll.uniform(-3, 3), c))
        reach = top * 1.45
        nx, nz = round((x1 - x0 + 2 * reach) / 4.3), round(2 * reach / 4.3)
        P = {}
        for i in range(nx + 1):
            for j in range(nz + 1):
                x, z = x0 - reach + 4.3 * i, zc - reach + 4.3 * j
                y = max(c - 0.74 * (math.sqrt((x - a) ** 2 + (z - b) ** 2 + 5) - 1.6) for a, b, c in cones)
                y += 0.35 * math.sin(x * 0.31 + h) * math.cos(z * 0.27) + roll.uniform(-0.15, 0.15)
                if dug and x > x1 - 26:
                    y = min(y, top * (0.62 if z < zc else 0.4))
                P[i, j] = (x, g + max(y, -0.8), z)
        for i in range(nx):
            for j in range(nz):
                q = [P[i, j], P[i, j + 1], P[i + 1, j + 1], P[i + 1, j]]
                if max(c[1] for c in q) < g + 0.05:
                    continue
                m = len(heap.pts)
                heap.pts += q
                heap.at += [((c[0] * 0.8 + c[2] * 0.6) / 34, (c[1] - g) / 17 + (c[2] - zc) * 0.004) for c in q]
                heap.faces.append((m, m + 1, m + 2, m + 3))
    # Two berms the length of the yard, the belt down each, rails for the machines that ride them.
    for z in BERMS:
        k.poly(p["ballast"], (-545, g + 1.5, z - 7), (-545, g + 1.5, z + 7), (380, g + 1.5, z + 7), (380, g + 1.5, z - 7))
        for s in (-1, 1):
            q = [(-545, g + 1.5, z + s * 7), (380, g + 1.5, z + s * 7), (380, g - 0.3, z + s * 10), (-545, g - 0.3, z + s * 10)]
            k.poly(p["ballast"], *(q[::-1] if s > 0 else q))
            bar(k, p["steel"], (-540, g + 1.62, z + s * 4.6), (376, g + 1.62, z + s * 4.6), 0.22)
            bar(k, p["grey"], (-545, g + 2.5, z + s * 1.15), (380, g + 2.5, z + s * 1.15), 0.16, 0.4)
        bar(k, p["belt"], (-545, g + 2.7, z), (380, g + 2.7, z), 1.9, 0.18)
        for i in range(62):
            k.box(p["steel"], (0.3, 1.1, 2.5), (-540 + 15 * i, g + 1.5, z))
    gallery(k, p, (380, 502, 5.9), (459, 504, 14.6), foot=g)
    gallery(k, p, (380, 667, 5.9), (446, 671, 13.4), foot=g)
    # The west end: from the car dumper, along the shore and up the yard's head to both berms.
    gallery(k, p, (-300, 797, 5.0), (-548, 797, 16.6), foot=g)
    gallery(k, p, (-553, 791, 15.6), (-553, 672, 11.0), foot=g)
    gallery(k, p, (-553, 662, 15.6), (-553, 508, 11.6), foot=g)
    gallery(k, p, (464, 541, 17.4), (464, 508, 13.6), foot=g)
    gallery(k, p, (464, 553, 17.4), (453, 666, 12.4), foot=g)
    for x, z, w, d, y1, up in ((-553, 797, 11, 11, 21, 10), (-553, 667, 11, 9, 19.8, 9), (-553, 502, 11, 11, 17, 8), (464, 502, 10, 11, 18.4, 9), (464, 547, 10, 10, 21.6, 10), (451, 671, 10, 10, 17.6, 8)):
        house(k, p, clad, x, z, w, d, g, y1, up)
    # The car dumper: a long pale shed over two tracks, open at both ends.
    shed = Skin(ribbed("rb_shed", 0xb9beb8), 6.0)
    for z, s in ((785, -1), (816, 1)):
        q = [(-284, g, z), (-231, g, z), (-231, g + 9.5, z), (-284, g + 9.5, z)]
        shed.poly(*(q if s > 0 else q[::-1]))
        q = [(-284, g + 9.5, z), (-231, g + 9.5, z), (-231, g + 12.2, 800.5), (-284, g + 12.2, 800.5)]
        shed.poly(*(q if s > 0 else q[::-1]))
        q = [(-284, g + 9.4, z), (-231, g + 9.4, z), (-231, g + 12.1, 800.5), (-284, g + 12.1, 800.5)]
        k.poly(p["dark"], *(q[::-1] if s > 0 else q))
        q = [(-284, g, z - s * 0.12), (-231, g, z - s * 0.12), (-231, g + 9.4, z - s * 0.12), (-284, g + 9.4, z - s * 0.12)]
        k.poly(p["dark"], *(q[::-1] if s > 0 else q))
    for x, s in ((-284, -1), (-231, 1)):
        q = [(x, g + 7.4, 785), (x, g + 7.4, 816), (x, g + 9.5, 816), (x, g + 12.2, 800.5), (x, g + 9.5, 785)]
        shed.poly(*(q[::-1] if s > 0 else q))
        k.poly(p["dark"], *[(a - s * 0.1, b, c) for a, b, c in (q if s > 0 else q[::-1])])
        for z in (785.5, 795, 806, 815.5):
            k.box(p["steel"], (0.6, 7.4, 0.6), (x, g, z))
    # The machines on the berms, where the lidar caught them.
    machine(k, p, -262, 502, 62, 23.0, -1)
    machine(k, p, 140, 502, -52, 24.0, -1)
    machine(k, p, -250, 667, 1, 21.5, -1)
    machine(k, p, -47, 667, 44, 22.5, -1)
    # The tall spray masts, their arms held out by wires; lamps.
    for x, z in MASTS:
        k.pipe(p["rust"], [(x, g - 0.2, z), (x, g + 34, z), (x, g + 40, z)], [0.42, 0.26, 0.06], 7)
        k.box(p["conc"], (2.2, 1.2, 2.2), (x, g - 0.2, z))
        for a in (0.4, 2.0, 3.55, 5.1):
            e = (x + 12 * math.cos(a), g + 34.6, z + 12 * math.sin(a))
            bar(k, p["steel"], (x, g + 33.6, z), e, 0.12)
            bar(k, p["steel"], (x, g + 37.6, z), e, 0.06)
    rest = moved(join([clad.solid("clad"), shed.solid("shed"), k.node("kit", 0.01, 1.0, 1, ground=False)], name), YARD, GROUND)
    shade(rest, 7.0, 0.5, 9, True)
    soft = moved(heap.solid("heaps"), YARD, GROUND)                                              # the heaps run smooth, with no facets
    b = bmesh.new()
    b.from_mesh(soft.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.01)
    for f in b.faces:
        f.smooth = True
    for e in b.edges:
        e.smooth = True
    b.to_mesh(soft.data)
    b.free()
    shade(soft, 12.0, 0.6, 12, True, False)
    return join([rest, soft], name)


def pile(k, p, x, z, y, r=0.5):
    k.pipe(p["steel"], [(x, -6.0, z), (x, y, z)], r, 6)


def berths(name):
    k, p = Kit(), paints()
    clad = Skin(ribbed("rb_clad", 0x7c9d96), 6.0)
    # The surge tower: its landward half clad to the foot, the rest a box held up over two round bins.
    k.box(p["conc"], (27, 1.6, 40), (423, 3.0, 819))
    for x in (412, 419, 427, 434):
        for z in (802, 810, 818, 827, 836):
            k.pipe(p["conc"], [(x, -6, z), (x, 3.0, z)], 0.8, 8)
    a, b = [(412, 804), (434, 804), (434, 815), (412, 815)], [(412, 815.05), (428, 815.05), (428, 832), (412, 832)]
    clad.walls(a[::-1], 4.6, 43.4)
    clad.walls(b[::-1], 26.0, 42.6)
    k.box(p["teal"], (22.6, 0.4, 11.5), (423, 43.4, 809.5))
    k.box(p["teal"], (16.4, 0.4, 17.2), (420, 42.6, 823.6))
    k.poly(p["dark"], (412, 26, 815), (428, 26, 815), (428, 26, 832), (412, 26, 832))
    guard(k, p["yellow"], [(412, 43.8, 804), (434, 43.8, 804), (434, 43.8, 815), (412, 43.8, 815), (412, 43.8, 804)], 3.6)
    k.box(p["grey"], (2.2, 2.4, 3.0), (430, 43.8, 806.5))
    k.box(p["dark"], (0.12, 2.4, 3.2), (434.05, 39.0, 811.5))
    for x in (412.5, 427.5):
        for z in (816, 823.5, 831.5):
            bar(k, p["steel"], (x, 4.6, z), (x, 26, z), 0.8)
        for z0, z1 in ((816, 823.5), (823.5, 831.5)):
            bar(k, p["steel"], (x, 4.6, z0), (x, 14, z1), 0.35)
            bar(k, p["steel"], (x, 14, z0), (x, 14, z1), 0.5)
    for z in (819.6, 827.8):
        k.turned(p["grey"], [(0.9, 7.4), (3.8, 13.5), (3.8, 26.0)], 20, (420, 0, z))
        for y in (15, 19, 23):
            k.turned(p["steel"], [(3.8, y), (3.98, y), (3.98, y + 0.35), (3.8, y + 0.35)], 20, (420, 0, z))
    gallery(k, p, (447.5, 676, 11.0), (425, 804, 36.6), 4.0, 2.8, bents=32, foot=4.0)
    # The jetty: a road and a belt on concrete bents, the other belt carried over it.
    J0, J1 = (443.0, 745.0), (359.0, 1246.0)
    F = frame(J0, math.atan2(J1[1] - J0[1], J1[0] - J0[0]))
    long = math.dist(J0, J1)
    k.box(p["conc"], (long + 8, 0.9, 12.0), (long / 2, 4.1, 0), F)
    for d in (-5.7, 5.7):
        k.box(p["steel"], (long + 8, 1.2, 0.5), (long / 2, 3.2, d), F)
        guard(k, p["yellow"], [F(0, 5.0, d), F(long, 5.0, d)], 6.0)
    for i in range(int(long // 21) + 1):
        s = 8 + 21 * i
        k.box(p["conc"], (2.0, 1.6, 12.6), (s, 2.5, 0), F)
        for d in (-4.4, 4.4):
            q = F(s, 0, d)
            k.pipe(p["conc"], [(q[0], -6, q[2]), (q[0], 2.6, q[2])], 0.85, 10)
    s0 = 92.0
    a, b = F(s0, 0, 2.6), F(long, 0, 2.6)
    gallery(k, p, (a[0], a[2], 8.6), (b[0], b[2], 13.4), 3.4, 2.4, bents=21, foot=5.0)
    gallery(k, p, (420, 826, 7.6), (a[0], a[2], 8.6), 3.4, 2.4, bents=21, foot=5.0)
    # Where the belts meet at the jetty's end: an open steel tower.
    x, z = J1
    for i in (-5, 5):
        for j in (-5, 5):
            bar(k, p["rust"], (x + i, 5, z + j), (x + i, 22, z + j), 0.55)
    for y in (10.5, 16, 22):
        for i in (-5, 5):
            bar(k, p["rust"], (x - 5, y, z + i), (x + 5, y, z + i), 0.4)
            bar(k, p["rust"], (x + i, y, z - 5), (x + i, y, z + 5), 0.4)
        stage(k, p["grey"], p["yellow"], x - 5.6, x + 5.6, y, z - 5.6, z + 5.6)
    clad.walls([(x - 3.5, z - 3.5), (x + 3.5, z - 3.5), (x + 3.5, z + 3.5), (x - 3.5, z + 3.5)][::-1], 10.6, 19.0)
    k.box(p["teal"], (7.4, 0.3, 7.4), (x, 19.0, z))
    # The outer berth, 300 m along the deep water: a deck on piles, its rails, and the loader that runs the length of it.
    turn = math.atan2(-0.2266, 0.974)
    Q = frame((197.0, 1318.5), turn)                                                              # s along it to the east, d out to sea from its face
    k.box(p["conc"], (298, 1.3, 32), (0, 3.7, -16), Q)
    k.box(p["conc"], (40, 1.3, 26), (150, 3.62, -36), Q)
    for i in range(25):
        s = -144 + 12 * i
        for d in (-29, -20, -10, -2):
            q = Q(s, 0, d)
            pile(k, p, q[0], q[2], 3.8, 0.55)
    for i in range(13):                                                                           # fenders, bollards
        s = -138 + 23 * i
        k.box(p["conc"], (4.6, 3.4, 1.0), (s, 1.7, 0.5), Q)
        k.pipe(p["tyre"], [Q(s - 1.2, 3.0, 1.9), Q(s + 1.2, 3.0, 1.9)], 1.0, 10)
        k.pipe(p["yellow"], [Q(s + 6, 5.0, -1.2), Q(s + 6, 5.8, -1.2)], [0.3, 0.45], 8)
    guard(k, p["yellow"], [Q(-149, 5.0, -32), Q(128, 5.0, -32)], 6.0)
    for d in (-6.0, -21.0):
        bar(k, p["steel"], Q(-140, 5.08, d), Q(128, 5.08, d), 0.25)
    e = Q(146, 0, -27)
    f = Q(-140, 0, -27)
    gallery(k, p, (e[0], e[2], 7.4), (f[0], f[2], 7.4), 3.2, 1.4, bents=15, foot=5.0, hood=False, m="brown")
    gallery(k, p, (x, z, 11.5), (e[0], e[2], 7.6), 3.4, 2.4, foot=5.0)
    T = p["tan"]
    L = 8.0
    P = lambda s, y, d: Q(L + s, y, d)  # noqa: E731                                            the loader's own middle
    for s in (-8, 8):
        for d in (-6.0, -21.0):
            bar(k, p["brown"], P(s - 3, 6.0, d), P(s + 3, 6.0, d), 1.1, 1.2)
            for w in (-2.2, -0.7, 0.7, 2.2):
                k.pipe(p["dark"], [P(s + w, 5.5, d - 0.35), P(s + w, 5.5, d + 0.35)], 0.5, 8)
            bar(k, T, P(s, 6.4, d), P(s * 0.8, 19.0, d), 1.3)
        bar(k, T, P(s * 0.8, 18.6, -22.5), P(s * 0.8, 18.6, -4.0), 1.2, 1.8)
        bar(k, T, P(s, 7.0, -21.0), P(s * 0.8, 18.0, -6.0), 0.6)
        for d in (-6.0, -21.0):                                                                   # the great A over it
            bar(k, T, P(s * 0.8, 19.4, d), P(s * 0.16, 49.0, -11.5), 1.0)
        bar(k, T, P(s * 0.5, 33.5, -8.7), P(s * 0.5, 33.5, -16.5), 0.6)
    for d in (-6.0, -21.0):
        bar(k, T, P(-6.4, 18.8, d), P(6.4, 18.8, d), 1.1, 1.7)
        bar(k, T, P(-4.1, 33.5, d * 0.62 - 4.4), P(4.1, 33.5, d * 0.62 - 4.4), 0.6)
        bar(k, T, P(-8, 7.2, d), P(8, 7.2, d), 0.9)
    k.box(T, (5.0, 1.6, 4.0), (0, 48.8, -11.5), P)
    guard(k, p["yellow"], [P(-3.4, 50.4, -14.5), P(3.4, 50.4, -14.5), P(3.4, 50.4, -8.5), P(-3.4, 50.4, -8.5), P(-3.4, 50.4, -14.5)], 3.0)
    for w in (-1, 1):
        k.pipe(p["yellow"], [P(w * 1.4 - 0.3, 51.4, -10), P(w * 1.4 + 0.3, 51.4, -10)], 1.1, 12)
    y0, y1 = 21.0, 27.0
    for w in (-2.4, 2.4):                                                                         # the boom: two deep plates, its belt between
        bar(k, p["brown"], P(w, y0, -20), P(w, y1, 38), 0.6, 2.8)
        for d, y in ((20.0, y1 - 0.8), (35.0, y1 + 0.8)):
            bar(k, p["grey"], P(w * 0.4, 49.6, -11), P(w, y, d), 0.24)
        bar(k, T, P(w * 0.4, 49.0, -12), P(w, 23, -31), 0.4)
    for i in range(12):
        t = i / 11
        bar(k, p["brown"], P(-2.4, y0 + 6 * t - 1.0, -20 + 58 * t), P(2.4, y0 + 6 * t - 1.0, -20 + 58 * t), 0.5)
    bar(k, p["belt"], P(0, y0 + 0.4, -22), P(0, y1 + 0.4, 38), 2.0, 0.4)
    bar(k, p["grey"], P(3.7, y0 - 0.2, -18), P(3.7, y1 - 0.2, 37), 1.2, 0.14)
    guard(k, p["yellow"], [P(4.3, y0 - 0.1, -18), P(4.3, y1 - 0.1, 37)], 5.0)
    k.box(p["teal"], (7.5, 5.6, 9.0), (0, 21.0, -30), P)
    k.box(p["grey"], (7.9, 0.3, 9.4), (0, 26.6, -30), P)
    k.box(p["white"], (2.6, 2.6, 2.6), (-4.4, y1 - 3.2, 31), P)
    k.box(p["pane"], (2.66, 1.1, 2.66), (-4.4, y1 - 2.1, 31), P)
    k.pipe(p["brown"], [P(0, y1, 37), P(0, 18.0, 37)], [1.6, 1.0], 12)
    R = lambda s, y, d: Q(s, y, d - 27.0)  # noqa: E731                                           its feeder, lifting the berth's belt up to the boom's tail
    lattice(k, T, R, (L + 3, 21.0), (L + 52, 8.8), 3.0, 1.6, 4.4, 0.34)
    bar(k, p["belt"], R(L, 22.4, 0), R(L + 54, 9.6, 0), 1.7, 0.3)
    for s, h in ((20.0, 16.6), (36.0, 12.7)):
        for d in (-1, 1):
            bar(k, T, R(L + s, 5.0, d * 3.0), R(L + s, h, d * 1.5), 0.45)
    # The inner berth: two loaders that swing about seats on the bank, their feet on curved tracks out in the water.
    gallery(k, p, (470, 547, 18.4), (522, 547, 23.6), 4.0, 2.8, bents=20, foot=3.5)
    for z in (502, 593):
        gallery(k, p, (524.5, 547 + (6 if z > 547 else -6), 21.0), (524.5, z, 18.6), 3.4, 2.4, bents=26, foot=2.0)
    house(k, p, clad, 525, 547, 9, 11, 3, 28, 15, 2.0)
    for (px, pz), aim, lo, hi in (((521, 502), 8.0, -28, 52), ((522, 593), 2.0, -50, 44)):
        k.box(p["conc"], (10, 3.0, 10), (px, 1.5, pz))
        for i in (-4, 4):
            for j in (-4, 4):
                pile(k, p, px + i, pz + j, 1.6, 0.7)
        k.turned(p["brown"], [(3.4, 4.5), (3.0, 15.0), (3.6, 15.0), (3.6, 17.0), (0, 17.0)], 16, (px, 0, pz))
        S = frame((px, pz), math.radians(aim))
        lattice(k, T, S, (-14.0, 17.2), (54.0, 20.8), 6.4, 4.2, 5.4, 0.55)
        lattice(k, p["brown"], S, (30.0, 21.6), (90.0, 24.0), 3.6, 2.8, 5.0, 0.45)                 # the shuttle, run out over the ship
        bar(k, p["belt"], S(-12, 18.6, 0), S(52, 22.2, 0), 2.0, 0.4)
        bar(k, p["belt"], S(32, 23.0, 0), S(90, 25.4, 0), 1.9, 0.35)
        bar(k, p["grey"], S(-12, 18.4, 4.0), S(52, 21.9, 4.0), 1.3, 0.14)
        guard(k, p["yellow"], [S(-12, 18.5, 4.6), S(52, 22.0, 4.6)], 5.0)
        k.box(p["teal"], (7.0, 4.0, 6.0), (-9, 21.6, 0), S)
        k.pipe(p["brown"], [S(89, 25.0, 0), S(89, 15.6, 0)], [1.5, 0.95], 12)
        k.box(p["white"], (2.6, 2.6, 2.4), (74, 21.0, -3.4), S)
        k.box(p["pane"], (2.66, 1.1, 2.46), (74, 22.1, -3.4), S)
        for d in (-1, 1):                                                                         # the mast over its outer feet
            bar(k, T, S(40, 22.6, d * 3.2), S(34, 37.0, d * 1.6), 0.8)
            bar(k, T, S(24, 22.0, d * 3.2), S(33, 37.0, d * 1.6), 0.6)
            bar(k, p["grey"], S(34, 37.4, d * 1.6), S(76, 26.2, d * 1.7), 0.24)
            bar(k, p["grey"], S(33, 37.4, d * 1.6), S(-8, 22.4, d * 3.0), 0.24)
            for s in (37.5, 46.5):
                bar(k, T, S(42, 20.0, d * 3.2), S(s, 7.6, d * 7.5), 0.9)
            bar(k, T, S(37.0, 7.4, d * 7.5), S(47.0, 7.4, d * 7.5), 0.9, 1.1)
            for s in (38, 46):
                k.box(p["dark"], (1.8, 1.1, 2.4), (s, 5.8, d * 7.5), S)
        bar(k, T, S(42, 11.5, -6.2), S(42, 11.5, 6.2), 0.7)
        k.box(T, (3.0, 0.9, 4.6), (33.5, 37.0, 0), S)
        n = 14
        for r in (38.0, 46.0):
            for i in range(n):
                a0, a1 = (math.radians(lo + (hi - lo) * q / n) for q in (i, i + 1))
                u0, u1 = (px + r * math.cos(a0), pz + r * math.sin(a0)), (px + r * math.cos(a1), pz + r * math.sin(a1))
                bar(k, p["conc"], (u0[0], 4.9, u0[1]), (u1[0], 4.9, u1[1]), 2.0, 1.5)
                pile(k, p, *u0, 4.4, 0.6)
            pile(k, p, *u1, 4.4, 0.6)
    # The dolphins the ship lies against, a catwalk along them and one in to the bank.
    for z in range(430, 676, 35):
        k.box(p["conc"], (8.0, 1.8, 8.0), (570, 3.4, z))
        for i in (-2.8, 2.8):
            for j in (-2.8, 2.8):
                pile(k, p, 570 + i, z + j, 3.6, 0.55)
        k.box(p["dark"], (0.9, 3.2, 3.0), (574.5, 1.8, z))
        k.pipe(p["yellow"], [(572, 5.2, z + 2), (572, 6.0, z + 2)], [0.3, 0.45], 8)
    for a, b in (((569, 430), (569, 675)), ((531, 547), (566, 547))):
        W = frame(a, math.atan2(b[1] - a[1], b[0] - a[0]))
        w = math.dist(a, b)
        lattice(k, p["steel"], W, (0, 5.3), (w, 5.3), 1.8, 1.2, 4.0, 0.16)
        k.poly(p["grey"], W(0, 5.4, -0.9), W(0, 5.4, 0.9), W(w, 5.4, 0.9), W(w, 5.4, -0.9))
    o = join([clad.solid("clad"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    moved(o, SEA)
    shade(o, 7.0, 0.5, 9, False)
    return o


def collier(name):
    """250 m, seven holds, no cranes of her own; riding high, waiting for her coal."""
    red = name.endswith("red")
    LONG, B, D = 250.0, 43.0, 14.0
    k = Kit()
    m = lambda n, *a: mat("pc_" + n, *a)  # noqa: E731
    paint, foot = (0xc23a35, 0x8c3f3c) if red else (0x1d232b, 0x8a3a3a)
    tag = "red" if red else "black"
    hull = Skin(plates(f"pc_side_{tag}", paint, foot, 7.0), 1.0)
    white, dark, grey, pane = m("white", 0xe2e3de, 0.55), m("dark", 0x23262a, 0.7), m("grey", 0x8b9196, 0.7, 0.2), m("pane", 0x24333d, 0.2, 0.3)
    deck, hatch, orange, side = m("deck", 0x84433a, 0.85), m("hatch", 0x7a3b34, 0.8), m("boat", 0xe0581f, 0.5), m(f"plain_{tag}", paint, 0.55)
    A, F = -LONG / 2, LONG / 2
    wide, deck_at, rim = shell(k, hull, deck, side, LONG, B, D, 58.0)
    for z in (-13, -4.5, 4.5, 13):
        k.box(dark, (0.12, 1.9, 4.0), (A - 0.02, 10.6, z))
    for s in (-1, 1):
        guard(k, white, [(x, y, s * (w - 0.15)) for x, y, w in rim if x < F - 34], 6.0)
        for a, b in zip(rim, rim[1:]):
            if a[0] >= F - 34 and a[2] > 0.3:
                k.poly(side, (a[0], a[1] - 0.1, s * a[2]), (b[0], b[1] - 0.1, s * b[2]), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.15)), (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.15)))
                k.poly(side, (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.13)), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.13)), (b[0], b[1] - 0.1, s * (b[2] - 0.05)), (a[0], a[1] - 0.1, s * (a[2] - 0.05)))
        k.box(white, (2.2, 0.6, 0.6), (F - 9.0, 9.6, s * 4.6))                                   # an anchor's pale pocket
        k.box(dark, (0.6, 2.2, 0.7), (F - 9.0, 7.6, s * 4.4))
        k.pipe(grey, [(A + 46, D + 0.7, s * 17.5), (F - 44, D + 0.7, s * 17.5)], 0.22, 5)        # pipes along the deck
    k.pipe(white, [(F - 13, 17.0, 0), (F - 13, 29, 0)], [0.5, 0.2], 6)
    k.box(white, (0.4, 0.3, 3.4), (F - 13, 25.5, 0))
    for z in (-5, 5):
        k.pipe(grey, [(F - 20, 17.8, z - 1.4), (F - 20, 17.8, z + 1.4)], 0.9, 8)
    n = 7
    for i in range(n):                                                                           # hatches, their covers slid out to both sides on the ones being filled
        x = A + 57 + 25.6 * i
        long, w = 17.0, (19.0 if i < n - 1 else 15.0)
        k.box(hatch, (long, 2.0, w), (x, D - 0.05, 0))
        gape = i in (2, 5)
        if gape:
            k.poly(dark, (x - long / 2 + 0.4, D + 1.98, -w / 2 + 0.4), (x - long / 2 + 0.4, D + 1.98, w / 2 - 0.4), (x + long / 2 - 0.4, D + 1.98, w / 2 - 0.4), (x + long / 2 - 0.4, D + 1.98, -w / 2 + 0.4))
        for s in (-1, 1):
            c = s * (w / 4 + (w / 2 if gape else 0.05))
            k.box(hatch, (long + 0.8, 0.95, w / 2 - 0.1), (x, D + 2.05, c))
            for q in range(5):
                k.box(deck, (0.28, 0.2, w / 2 - 0.4), (x + (q - 2) * long / 5, D + 3.0, c))
            for q in range(7):
                k.box(hatch, (0.3, 1.9, 0.8), (x + (q - 3) * long / 7, D - 0.05, s * (w / 2 + 0.4)))
        k.box(grey, (1.6, 1.8, 1.6), (x + 12.6, D, 6.0))
    H = A + 26.0
    y = D
    for i in range(6):                                                                           # the house, right aft
        d, w = (15.0 - i * 0.6), (34.0 if i == 0 else 24.0)
        k.box(white, (d, 2.75, w), (H, y, 0))
        k.box(white, (d + 1.6, 0.14, w + 1.8), (H, y + 2.7, 0))
        for s in (-1, 1):
            c = int(w / 2.6)
            for j in range(c):
                k.box(pane, (0.1, 0.8, 0.9), (H + s * (d / 2 + 0.02), y + 1.25, (j - (c - 1) / 2) * 2.6))
            for j in range(4):
                k.box(pane, (0.9, 0.8, 0.1), (H + (j - 1.5) * 2.8, y + 1.25, s * (w / 2 + 0.02)))
            guard(k, white, [(H - d / 2 - 0.7, y + 2.84, s * (w / 2 + 0.85)), (H + d / 2 + 0.7, y + 2.84, s * (w / 2 + 0.85))], 2.8)
        y += 2.8
    k.box(white, (8.0, 2.9, 20.0), (H + 2.0, y, 0))
    k.box(pane, (8.1, 1.15, 20.1), (H + 2.0, y + 1.2, 0))
    for s in (-1, 1):                                                                            # the wings, right out to the ship's side, on a strut
        k.box(white, (3.2, 1.3, 11.6), (H + 3.6, y - 0.1, s * 15.6))
        bar(k, white, (H + 3.6, y, s * 20.6), (H + 3.6, y - 7.6, s * 12.0), 0.8, 1.4)
        k.pipe(orange, [(H - 5.4, D + 7.4, s * 14.8), (H - 4.4, D + 7.2, s * 14.8), (H + 1.0, D + 7.2, s * 14.8), (H + 2.0, D + 7.6, s * 14.8)], [0.6, 1.3, 1.3, 0.5], 10)
        for q in (-4, 1):
            bar(k, white, (H + q, D + 5.4, s * 12.2), (H + q, D + 9.4, s * 15.0), 0.3)
    k.box(white, (8.8, 0.2, 21.0), (H + 2.0, y + 2.9, 0))
    k.pipe(white, [(H + 1, y + 3.0, 0), (H + 1, y + 12, 0)], [0.5, 0.2], 6)
    for q, w in ((5.6, 5.4), (8.2, 3.4)):
        k.box(white, (0.3, 0.25, w), (H + 1, y + q, 0))
        k.box(grey, (0.4, 0.35, w * 0.7), (H + 1.7, y + q + 0.5, 0))
    fx = H - 12.0
    k.box(white, (7.4, 14.0, 10.0), (fx, D, 0))
    k.box(m(f"funnel_{tag}", 0xd8d3c4 if red else 0x24507f, 0.5), (6.0, 6.0, 6.6), (fx, D + 14.0, 0), None, 0.94)
    k.box(dark, (5.8, 0.9, 6.3), (fx, D + 20.0, 0))
    for z in (-1.8, 0, 1.8):
        k.pipe(dark, [(fx, D + 20.8, z), (fx, D + 23.0, z), (fx - 0.7, D + 23.6, z)], 0.45, 8)
    o = join([hull.solid("hull"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


BUILD = {"deltaport-coal": coal, "deltaport-bulk": berths, "port-collier": collier, "port-collier-red": collier}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        if "collier" in name:
            look(sys.argv[3], (0, 11, 0), 150, ((40, 10), (90, 5), (125, 22), (300, 14)), 900)
        elif name == "deltaport-coal":
            look(sys.argv[3], (0, 5, 0), 520, ((25, 28), (120, 12), (200, 28)), 1100)
            look(sys.argv[3] + "n", (-190, 12, -60), 95, ((40, 14),), 1000)
        else:
            look(sys.argv[3], (-60, 10, 120), 380, ((30, 14), (100, 8), (330, 25)), 1100)
            look(sys.argv[3] + "n", (-215, 20, 390), 80, ((20, 10),), 1000)

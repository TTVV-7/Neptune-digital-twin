"""The two bridges at Vancouver's Second Narrows for City Drive.
  python narrows.py OUT second-narrows-bridge|second-narrows-rail [preview]
The road bridge: six lanes on a tan steel truss that swells down to a point at each of the two piers in the water, straight trusses on tall
concrete piers to the north shore, concrete beams past them. The railway's: through trusses on concrete piers, and a span that lifts between two towers.
x along each to the north, z to the east, y 0 the water. Metres. The slope, towers' and trusses' heights are off Canada's 1 m lidar, the
piers' places off the open map, the look off photos, looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from burrard import concrete  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look  # noqa: E402
from sulphur import bar  # noqa: E402

on = lambda line, x: float(np.interp(x, [p[0] for p in line], [p[1] for p in line]))  # noqa: E731


def block(s, x0, x1, y0, y1, z0, z1, top=1.0, cap=True):
    """A block of concrete on a Skin, its head narrower than its foot by `top`."""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    low = [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]
    up = [(cx + (x - cx) * top, cz + (z - cz) * top) for x, z in low]
    for i in range(4):
        j = (i + 1) % 4
        s.poly((low[i][0], y0, low[i][1]), (low[j][0], y0, low[j][1]), (up[j][0], y1, up[j][1]), (up[i][0], y1, up[i][1]))
    if cap:
        s.poly(*[(x, y1, z) for x, z in up])


# --- the road bridge. Its own x is 552 m north of the lidar's middle, turned to the north: x = -552 - z there.
MAIN, HALF = (-87.0, -423.0), 13.3
ROAD = [(-598, 48.0), (-420, 56.9), (-340, 60.6), (-300, 61.7), (-250, 62.4), (-215, 62.2), (-172, 61.1), (-120, 58.7), (598, 22.8)]
ANCHOR = (56.0, -565.0)
SPANS = [56.0, 143.0, 230.0, 317.0, 404.0]                                                     # the straight trusses to the north, pier to pier
DEEP = [(0, 46.6), (14, 36.2), (28, 28.2), (42, 22.8), (56, 19.4), (70, 17.4), (84, 16.2), (98, 15.4), (112, 15.0), (400, 14.6)]
TOP = 3.0                                                                                      # from the road down to the truss's upper chord
PLANE = 8.2


def road(x):
    return on(ROAD, x)


def crossing(name):
    k = Kit()
    m = lambda n, *a: mat("nr_" + n, *a)  # noqa: E731
    tan, shadow, rail, grey, lamp = m("tan", 0xb39a62, 0.65, 0.1), m("shadow", 0x7d7257, 0.75, 0.1), m("rail", 0x587672, 0.6, 0.15), m("grey", 0x9ea3a0, 0.8), m("lamp", 0xb9bfc0, 0.5, 0.3)
    lane, walk, line, glow = m("lane", 0x5d5e60, 0.95), m("walk", 0xa3a19a, 0.95), m("line", 0xd8d6cc, 0.9), m("glow", 0xfff0cf, 0.4)
    conc, foot = Skin(concrete("nr_conc", 0xb8b3a5, 0x77736a, 3), 6.0), Skin(concrete("nr_foot", 0x918c7e, 0x4f4c42, 2), 6.0)
    deck = Skin(concrete("nr_deck", 0xa09d94, 0x6a675f, 5), 6.0)

    def depth(x):
        """How far under the road the truss's lower chord is."""
        if x > ANCHOR[0] or x < ANCHOR[1]:
            return 13.6
        return on(DEEP, min(abs(x - MAIN[0]), abs(x - MAIN[1])))

    # The deck: slab, brackets, barriers, walks and rails, lamps.
    xs = list(np.arange(-598, 598.1, 13.0))
    for a, b in zip(xs, xs[1:]):
        ya, yb = road(a), road(b)
        q = lambda z0, h0, z1, h1: [(a, ya + h0, z0), (b, yb + h0, z0), (b, yb + h1, z1), (a, ya + h1, z1)]  # noqa: E731,B023
        k.poly(lane, *q(-10.7, -0.06, 10.7, -0.06)[::-1])
        deck.poly(*q(-HALF, -0.9, HALF, -0.9))
        for s in (-1, 1):
            f = lambda m_, z0, h0, z1, h1, flip=1, s=s: k.poly(m_, *(q(z0 * s, h0, z1 * s, h1) if s * flip > 0 else q(z0 * s, h0, z1 * s, h1)[::-1]))  # noqa: E731,B023
            f(walk, 11.0, 0.3, HALF - 0.1, 0.3, -1)
            for w, t in ((10.7, -1), (11.0, 1)):
                f(grey, w, -0.06 if t < 0 else 0.3, w, 0.95, -t)
            f(grey, 10.7, 0.95, 11.0, 0.95, -1)
            r = q(s * HALF, -0.9, s * HALF, 0.3)
            deck.poly(*(r if s > 0 else r[::-1]))
            f(line, 10.25, -0.03, 10.38, -0.03, -1)
            f(line, 0.62, -0.03, 0.74, -0.03, -1)
            f(grey, 0.32, -0.06, 0.14, 0.85, -1)
        f = lambda z0, h0, z1, h1: k.poly(grey, *q(z0, h0, z1, h1)[::-1])  # noqa: E731,B023
        f(-0.14, 0.85, 0.14, 0.85)
        for z in (HALF - 0.15, 0.15 - HALF):
            for h, w in ((1.45, 0.11), (0.95, 0.06), (0.55, 0.06)):
                bar(k, rail, (a, ya + h, z), (b, yb + h, z), w)
            for i in range(5):
                x = a + (b - a) * i / 5
                bar(k, rail, (x, road(x) + 0.3, z), (x, road(x) + 1.45, z), 0.1)
    for i, x in enumerate(np.arange(-575, 590, 47.0)):
        for s in (-1, 1):
            X = float(x) + (0 if s > 0 else 23.5)
            if X > 595:
                continue
            y = road(X)
            k.pipe(lamp, [(X, y + 0.3, s * 11.25), (X, y + 9.6, s * 11.2), (X, y + 10.6, s * 10.7), (X, y + 10.9, s * 9.0)], 0.1, 5, 0.07)
            k.box(lamp, (0.36, 0.18, 0.95), (X, y + 10.78, s * 8.7))
            k.box(glow, (0.26, 0.05, 0.7), (X, y + 10.74, s * 8.7))

    # The trusses. Each span's panels: [ x ... ].
    def panels(a, b, n):
        return [a + (b - a) * i / n for i in range(n + 1)]
    runs = [panels(ANCHOR[0], MAIN[0], 10)[::-1], panels(*MAIN, 24)[::-1], panels(MAIN[1], ANCHOR[1], 10)[::-1]]
    T = lambda x, z: np.array((x, road(x) - TOP, z))  # noqa: E731
    B = lambda x, z: np.array((x, road(x) - depth(x), z))  # noqa: E731
    for r, run in enumerate(runs):                                                              # the great spans
        for i, (a, b) in enumerate(zip(run, run[1:])):
            for z in (-PLANE, PLANE):
                bar(k, tan, T(a, z), T(b, z), 0.7, 0.9)
                bar(k, tan, B(a, z), B(b, z), 0.75, 1.0)
                near = min(abs(a - t) for t in MAIN) if r == 1 else abs(a - MAIN[1 if r == 0 else 0]) if False else min(abs(a - t) for t in MAIN)
                far = min(abs(b - t) for t in MAIN)
                # The heavy slanted ones rise toward the pier; a light one crosses each in the shallow part.
                lo, hi = (a, b) if far < near else (b, a)
                mid = r == 1 and abs((a + b) / 2 + 255) < 0.1
                bar(k, tan, B(lo, z), T(hi, z), 0.5, 0.62)
                if min(near, far) > 40:
                    bar(k, shadow, T(lo, z), B(hi, z), 0.14)
                elif max(near, far) > 1 and depth(a) + depth(b) > 60:                          # (by the pier each panel's halved)
                    c, d = (T(lo, z) + T(hi, z)) / 2, (B(lo, z) + T(hi, z)) / 2
                    bar(k, tan, c, d, 0.35)
                    bar(k, tan, d, (B(hi, z) + T(hi, z)) / 2, 0.35)
                del mid
            if i:
                for z in (-PLANE, PLANE):
                    bar(k, tan, T(a, z), B(a, z), 0.5, 0.6)
            # Across, from one side's to the other's.
            y0, y1 = B(a, 0)[1], T(a, 0)[1]
            bar(k, shadow, (a, y1, -HALF + 0.6), (a, y1, HALF - 0.6), 0.5, 0.9)
            bar(k, shadow, (a, y0, -PLANE), (a, y0, PLANE), 0.4)
            bar(k, shadow, B(a, -PLANE), B(b, PLANE), 0.26)
            bar(k, shadow, B(a, PLANE), B(b, -PLANE), 0.26)
            if y1 - y0 > 16:
                n = max(1, round((y1 - y0) / 15))
                for j in range(n):
                    p, q = y0 + (y1 - y0) * j / n, y0 + (y1 - y0) * (j + 1) / n
                    bar(k, shadow, (a, p, -PLANE), (a, q, PLANE), 0.26)
                    bar(k, shadow, (a, p, PLANE), (a, q, -PLANE), 0.26)
                    if j:
                        bar(k, shadow, (a, p, -PLANE), (a, p, PLANE), 0.3)
            else:
                bar(k, shadow, (a, y0, -PLANE), (a, y1, 0), 0.22)
                bar(k, shadow, (a, y0, PLANE), (a, y1, 0), 0.22)
    for x in MAIN:                                                                              # the post over each main pier, and the shoe it stands on
        for z in (-PLANE, PLANE):
            bar(k, tan, T(x, z), B(x, z), 1.0, 1.1)
            k.box(shadow, (4.2, 1.6, 2.6), (x, road(x) - depth(x) - 1.6, z))
            for s in (-1, 1):                                                                   # the plates at its foot
                p = road(x) - depth(x)
                k.box(tan, (5.4, 3.4, 0.12), (x, p - 0.4, z + s * 0.52))
    for a, b in zip(SPANS, SPANS[1:]):                                                          # the straight ones: triangles
        run = panels(a, b, 12)
        for i, (p, q) in enumerate(zip(run, run[1:])):
            for z in (-PLANE, PLANE):
                bar(k, tan, T(p, z), T(q, z), 0.6, 0.8)
                bar(k, tan, *((B(p, z), T(q, z)) if i % 2 == 0 else (T(p, z), B(q, z))), 0.42, 0.52)
                if i % 2 == 0:
                    bar(k, tan, B(p, z), B(run[i + 2], z), 0.6, 0.8)
                else:
                    bar(k, tan, T(p, z), (B(run[i - 1], z) + B(q, z)) / 2, 0.24)
            bar(k, shadow, T(p, 0) - (0, 0, HALF - 0.6), T(p, 0) + (0, 0, HALF - 0.6), 0.45, 0.8)
            if i % 2 == 0:
                for s in (-1, 1):
                    bar(k, shadow, B(p, -PLANE * s), B(run[i + 2], PLANE * s), 0.24)
                    bar(k, shadow, B(p, PLANE * s), T(p, 0), 0.22)
                bar(k, shadow, B(p, -PLANE), B(p, PLANE), 0.35)
        for z in (-PLANE, PLANE):
            bar(k, tan, T(a + 0.6, z), B(a + 0.6, z), 0.55)
            bar(k, tan, T(b - 0.6, z), B(b - 0.6, z), 0.55)
    for x in np.arange(-592, 404, 7.1):                                                         # beams along under the slab, in short: its brackets
        y = road(x)
        for s in (-1, 1):
            bar(k, shadow, (x, y - 1.05, s * (HALF - 0.4)), (x, y - TOP + 0.2, s * PLANE), 0.22, 0.4)
    for a, b in zip(xs, xs[1:]):
        if b < -566 or a > 404:
            continue
        for z in (-9.6, -5.0, 0.0, 5.0, 9.6):
            bar(k, shadow, (a, road(a) - 1.5, z), (b, road(b) - 1.5, z), 0.35, 1.2)

    # The piers: the two great low ones in the water, the tall pairs of posts, and the concrete beams' own past the trusses.
    for x in MAIN:
        y = road(x) - depth(x) - 1.6
        block(foot, x - 10.5, x + 10.5, -9, 3.4, -19.5, 19.5, 0.97)
        block(conc, x - 7.5, x + 7.5, 3.4, y, -14.5, 14.5, 0.93)
    for x in (*ANCHOR, *SPANS[1:]):
        y = road(x) - 13.6 - 0.5
        great = x in ANCHOR
        w = 2.6 if great else 1.9
        if great:
            block(foot, x - 5.5, x + 5.5, -8, 3.2, -16.5, 16.5, 0.98)
        for s in (-1, 1):
            lo, hi = sorted((s * (PLANE - 2.4), s * (PLANE + 2.4)))
            block(conc, x - w, x + w, -8, y - 0.6, lo, hi, 0.86)
            block(conc, x - w, x + w, y - 0.6, y + 0.1, lo + 0.1, hi - 0.1)
        if great:
            block(conc, x - w * 0.8, x + w * 0.8, y - 5.0, y - 0.7, 2.4 - PLANE, PLANE - 2.4)
            conc.poly((x - w * 0.8, y - 5.0, 2.4 - PLANE), (x + w * 0.8, y - 5.0, 2.4 - PLANE), (x + w * 0.8, y - 5.0, PLANE - 2.4), (x - w * 0.8, y - 5.0, PLANE - 2.4))
    ends = [404 + i * 32.33 for i in range(7)]
    for a, b in ((ends[0], ends[-1]), (-598, ANCHOR[1])):
        n = max(1, round((b - a) / 32.33))
        for i in range(n):
            p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            for z in (-10, -5, 0, 5, 10):
                c = [(p, road(p) - 0.9, z - 0.45), (p, road(p) - 0.9, z + 0.45), (p, road(p) - 3.1, z + 0.45), (p, road(p) - 3.1, z - 0.45)]
                d = [(q, road(q) + v[1] - road(p), v[2]) for v in c]
                for i0, i1 in ((1, 2), (2, 3), (3, 0)):
                    conc.poly(c[i0], c[i1], d[i1], d[i0])
    for x in (*ends, -597):
        y = road(x) - 3.1
        block(conc, x - 1.3, x + 1.3, y - 2.0, y, -11.4, 11.4)
        conc.poly((x - 1.3, y - 2.0, -11.4), (x + 1.3, y - 2.0, -11.4), (x + 1.3, y - 2.0, 11.4), (x - 1.3, y - 2.0, 11.4))
        for s in (-1, 1):
            block(conc, x - 1.15, x + 1.15, -4, y - 1.9, s * 7 - 1.8, s * 7 + 1.8, 0.94, cap=False)
    o = join([conc.solid("conc"), foot.solid("foot"), deck.solid("deck"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 10, False)
    return o


# --- the railway's. x = -417.5 - the lidar's z; its rails:
RAIL = [(-331, 17.0), (-193, 17.0), (-41, 17.0), (36, 16.4), (331, 12.9)]
PIERS = [-270.5, 114.5, 190.5, 269.5]
TOWER = (-193.5, -41.5)


def railway(name):
    k = Kit()
    m = lambda n, *a: mat("nl_" + n, *a)  # noqa: E731
    steel, dark, tie, grey, white = m("steel", 0x68726f, 0.7, 0.15), m("dark", 0x4a514f, 0.8, 0.1), m("tie", 0x4d443a, 0.95), m("grey", 0x9a9d99, 0.8), m("cabin", 0xc9ccc6, 0.7)
    pane, red = m("pane", 0x2b363c, 0.3, 0.2), m("red", 0xb5382c, 0.6)
    conc = Skin(concrete("nl_conc", 0x9d978a, 0x57534a, 2), 6.0)
    Y = lambda x: on(RAIL, x)  # noqa: E731
    low = 1.6                                                                                   # the lower chord, under the rails

    def floor(a, b, w):
        n = max(1, round((b - a) / 6.5))
        for z in (-0.9, 0.9):
            bar(k, dark, (a, Y(a) - 0.95, z), (b, Y(b) - 0.95, z), 0.4, 0.8)
        for i in range(n + 1):
            x = a + (b - a) * i / n
            bar(k, dark, (x, Y(x) - 1.35, -w), (x, Y(x) - 1.35, w), 0.4, 0.8)
        n = round((b - a) / 1.3)
        for i in range(n):
            x = a + (b - a) * (i + 0.5) / n
            k.box(tie, (0.3, 0.24, 3.0), (x, Y(x) - 0.46, 0))
        for s in (-1, 1):                                                                       # the walk by the track, its rail
            z = s * (w - 0.95)
            k.poly(grey, *[(p, Y(p) - 0.3, zz) for p, zz in ((a, z - 0.42), (a, z + 0.42), (b, z + 0.42), (b, z - 0.42))])

    def truss(a, b, n, w, high, thick=0.5):
        """A through truss from a to b; `high( t )`: how far over the rails its top runs."""
        H = lambda x: Y(x) + high((x - a) / (b - a))  # noqa: E731
        L = lambda x: Y(x) - low  # noqa: E731
        xs = [a + (b - a) * i / n for i in range(n + 1)]
        for z in (-w, w):
            bar(k, steel, (a, L(a), z), (b, L(b), z), thick, thick * 1.25)
            bar(k, steel, (xs[0], L(a), z), (xs[1], H(xs[1]), z), thick * 1.1)
            bar(k, steel, (xs[-1], L(b), z), (xs[-2], H(xs[-2]), z), thick * 1.1)
            for i in range(1, n - 1):
                bar(k, steel, (xs[i], H(xs[i]), z), (xs[i + 1], H(xs[i + 1]), z), thick, thick * 1.2)
            for i in range(1, n):
                bar(k, steel, (xs[i], L(xs[i]), z), (xs[i], H(xs[i]), z), thick * 0.62)
                if i < n - 1:
                    up = i >= n / 2
                    p, q = xs[i], xs[i + 1]
                    bar(k, steel, *(((p, H(p), z), (q, L(q), z)) if not up else ((p, L(p), z), (q, H(q), z))), thick * 0.6)
                    if abs(i + 0.5 - n / 2) < 1.6:
                        bar(k, steel, *(((p, L(p), z), (q, H(q), z)) if not up else ((p, H(p), z), (q, L(q), z))), thick * 0.35)
        for i in range(1, n):                                                                   # over the track, from side to side
            bar(k, dark, (xs[i], H(xs[i]), -w), (xs[i], H(xs[i]), w), 0.35)
            bar(k, dark, (xs[i], H(xs[i]) - 1.7, -w), (xs[i], H(xs[i]) - 1.7, w), 0.22)
            for s in (-1, 1):
                bar(k, dark, (xs[i], H(xs[i]) - 1.7, s * w), (xs[i], H(xs[i]), 0), 0.16)
                if i < n - 1:
                    bar(k, dark, (xs[i], H(xs[i]), s * w), (xs[i + 1], H(xs[i + 1]), -s * w), 0.18)
        floor(a, b, w)

    flat = lambda t: 8.6  # noqa: E731
    for a, b, n in ((-331, -270.5, 8), (-270.5, -201, 9), (-34, 36.5, 9), (36.5, 114.5, 10), (114.5, 190.5, 10), (190.5, 269.5, 10), (269.5, 331, 8)):
        truss(a + 0.7, b - 0.7, n, 3.4 if not (-202 < b < 37) else 3.7, flat if not (-202 < b < 37) else (lambda t: 10.0))
    truss(TOWER[0] + 6.4, TOWER[1] - 6.4, 20, 3.9, lambda t: 10.5 + 10.2 * (1 - (2 * t - 1) ** 2), 0.75)
    floor(TOWER[0] - 7.5, TOWER[0] + 6.4, 3.4)
    floor(TOWER[1] - 6.4, TOWER[1] + 7.5, 3.4)
    # The towers: four latticed legs, the two behind leaning back to their feet; the wheels and house at the head, the weight hung between.
    for x, f in ((TOWER[0], 1), (TOWER[1], -1)):                                                # f: the way to the span
        base, head = Y(x) - low, 72.0
        w = 4.9
        front, back = x + f * 4.6, x - f * 4.2
        heel = x - f * 13.5
        for z in (-w, w):
            legs = lambda y: (front, back + (heel - back) * max(0.0, (46 - y) / (46 - base)) ** 1.0)  # noqa: E731,B023
            bar(k, steel, (front, base, z), (front, head, z), 1.0, 0.9)
            bar(k, steel, (back, 46, z), (back, head, z), 0.85, 0.8)
            bar(k, steel, (heel, base, z), (back, 46, z), 0.85, 0.8)
            ys = [base + 10.5, 34, 41, 48, 54.5, 61, 67, head]
            for y in ys:
                p, q = legs(y)
                bar(k, steel, (p, y, z), (q, y, z), 0.42)
            for i, (y0, y1) in enumerate(zip([base] + ys, ys)):
                (p0, q0), (p1, q1) = legs(y0), legs(y1)
                if i:
                    bar(k, steel, (p0, y0, z), (q1, y1, z), 0.32)
                bar(k, steel, (q0, y0, z), (p1, y1, z), 0.32)
        for y0, y1 in zip([base + 10.5, 34, 41, 48, 54.5, 61, 67], [34, 41, 48, 54.5, 61, 67, head]):
            for X in (0, 1):
                a, b = (front, back + (heel - back) * max(0.0, (46 - y0) / (46 - base)))[X], (front, back + (heel - back) * max(0.0, (46 - y1) / (46 - base)))[X]
                bar(k, steel, (a, y0, -w), (a, y0, w), 0.42)
                bar(k, steel, (a, y0, -w), (b, y1, w), 0.28)
                bar(k, steel, (a, y0, w), (b, y1, -w), 0.28)
        k.box(grey, (13.6, 0.3, 14.2), (x, head, 0))
        for z in (-3.9, 3.9):                                                                   # the great wheels
            F = lambda s, y, d, z=z: (x + s, y, z + d)  # noqa: E731,B023
            n = 20
            for i in range(n):
                a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                bar(k, dark, F(2.2 * math.cos(a), head + 1.2 + 2.2 * math.sin(a), 0), F(2.2 * math.cos(b), head + 1.2 + 2.2 * math.sin(b), 0), 0.45, 0.35)
            for i in range(4):
                a = math.pi * i / 4
                bar(k, dark, F(2.1 * math.cos(a), head + 1.2 + 2.1 * math.sin(a), 0), F(-2.1 * math.cos(a), head + 1.2 - 2.1 * math.sin(a), 0), 0.2)
            for q in (-0.35, 0.35):                                                             # its ropes: to the span one side, the weight the other
                bar(k, dark, F(f * 2.25, head + 1.2, q), (x + f * 5.6, Y(x) + 10.5, z + q), 0.12)
                bar(k, dark, F(-f * 2.25, head + 1.2, q), (x - f * 1.6, 62, z + q), 0.12)
        k.box(white, (5.0, 3.0, 4.2), (x, head + 0.3, 0))
        k.box(pane, (5.1, 0.9, 1.6), (x, head + 1.5, 0))
        k.box(dark, (4.6, 11.0, 7.6), (x - f * 0.2, 51.0, 0))                                  # the counterweight, up while the span's down
        for z in (-7.0, 7.0):
            for a, b in ((-6.6, 6.6),):
                for h in (0.7, 1.25):
                    bar(k, grey, (x + a, head + 0.3 + h, z), (x + b, head + 0.3 + h, z), 0.08)
        k.pipe(red, [(x, head + 3.3, 0), (x, head + 6.5, 0)], 0.12, 5)
        k.ball(red, 0.35, (x, head + 6.7, 0), segs=6, rings=4)
        block(conc, x - 11.5, x + 11.5, -10, 2.8, -11.5, 11.5, 0.98)
        block(conc, x - 7.5 - 6 * (f > 0), x + 7.5 + 6 * (f < 0), 2.8, base - 0.7, -6.6, 6.6, 0.96)
    X = (TOWER[0] + TOWER[1]) / 2                                                               # the lift's own house, over the span's middle
    k.box(white, (8.0, 3.2, 5.6), (X, Y(X) + 21.0, 0))
    k.box(pane, (8.1, 1.0, 4.0), (X, Y(X) + 22.4, 0))
    k.box(pane, (6.0, 1.0, 5.7), (X, Y(X) + 22.4, 0))
    k.box(grey, (8.6, 0.25, 6.2), (X, Y(X) + 24.2, 0))
    for x in PIERS + [36.5]:
        y = Y(x) - low - 0.7
        great = x == 36.5
        block(conc, x - 3.4 - great, x + 3.4 + great, -10, 2.2, -7.6 - great * 3, 7.6 + great * 3, 0.98)
        block(conc, x - 2.3 - great, x + 2.3 + great, 2.2, y, -5.6 - great * 1.5, 5.6 + great * 1.5, 0.92)
    for x, s in ((-331, 1), (331, -1)):
        block(conc, x - 2.5, x + 2.5, -3, Y(x) - low - 0.4, -5.5, 5.5)
    o = join([conc.solid("conc"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 10, False)
    return o


BUILD = {"second-narrows-bridge": crossing, "second-narrows-rail": railway}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        if name == "second-narrows-bridge":
            look(sys.argv[3], (-120, 35, 0), 260, ((250, 4), (300, 14)), 1000)
            look(sys.argv[3] + "n", (-87, 40, 0), 60, ((235, 20),), 1000)
        else:
            look(sys.argv[3], (-117, 40, 0), 130, ((270, 3), (300, 16)), 1000)
            look(sys.argv[3] + "n", (-41, 45, 0), 45, ((235, 12),), 1000)

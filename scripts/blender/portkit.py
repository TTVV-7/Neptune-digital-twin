"""A container port's big things for City Drive: the ship-to-shore crane, the yard's rubber-tyred crane, the ships, and stacks of boxes.
  python portkit.py OUT port-crane|port-crane-up|port-crane-white|port-crane-white-up|port-yard-crane|port-ship-pale|port-ship-black [preview]
Crane: +x out to sea, y 0 the quay, its middle between its rails. Ship: +x the bow, y 0 the water. Metres.
Shapes measured off photos of Vancouver's own docks, looked at only. No names, no line's marks. One model each, set down at every berth ( icon-places.js, `as` )."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

LONG, WIDE, HIGH = 12.19, 2.44, 2.59
PAINT = (0x8d4133, 0x7a3a31, 0xa3a5a1, 0x80888c, 0x33527b, 0x28374f, 0x476f60, 0xa8643e, 0xbfbdb5, 0x674a3f, 0x5b8196, 0x863632)
ROWS = len(PAINT)


def boxes_paint():
    """Every colour's long side, its doors, its blind end and its roof: a row each."""
    rnd = np.random.default_rng(3)
    H, W = 64, 1024
    out = np.zeros((H * ROWS, W, 3))
    y, x = np.mgrid[0:H, 0:W]
    for i, paint in enumerate(PAINT):
        base = rgb(paint)
        t = np.ones((H, W))
        wave = (x % 11) / 11
        ribs = np.where(wave < 0.3, 1.09, np.where(wave < 0.42, 0.84, np.where(wave < 0.78, 0.97, 1.03)))
        t *= np.where((y > 5) & (y < 58), ribs, 1.0)
        door = (x >= 640) & (x < 736)
        q = x - 640
        t[door] = 1.0
        t[door & (np.abs(q - 48) < 1.5)] = 0.5
        for a in (14, 34, 62, 82):
            t[door & (np.abs(q - a) < 1.5) & (y > 4) & (y < 60)] = 1.28
            t[door & (np.abs(q - a - 2.5) < 1) & (y > 4) & (y < 60)] = 0.68
        for a in (18, 32, 46):
            t[door & (np.abs(y - a) < 1)] *= 0.8
        t[(y < 4) | (y > 59)] = 0.8                                                      # the rails and corner posts round each face
        for a, b in ((0, 640), (640, 736), (736, 832), (832, 1024)):
            t[((x >= a) & (x < a + 4)) | ((x < b) & (x >= b - 4))] = 0.78
        t *= 1 + 0.05 * noise((H, W), 26, 60, rnd)
        streak = np.clip(noise((H, W), 60, 4, rnd) - 0.45, 0, 1)
        c = base * t[..., None]
        c += (rgb(0x5d3a26) - c) * (streak * 0.55)[..., None]
        for a in (560, 575, 590):                                                             # the small print by the doors, no more than marks
            g = (np.abs(x - a) < 5) & (y > 10) & (y < 15 + (a % 7))
            c[g] = c[g] * 0.4 + 0.55 * (1 if base.mean() < 0.55 else 0.1)
        out[i * H:(i + 1) * H] = c
    return picture("port_boxes", np.clip(out, 0, 1), 0.72, 0.05)


SIDE, DOOR, BLIND, ROOF = (0.0, 0.625), (0.625, 0.71875), (0.71875, 0.8125), (0.004, 0.62)


def put(s, quad, uv, out):
    """Four corners round a face that looks `out`, turned the right way whichever way they come."""
    p = [np.array(q, float) for q in quad]
    if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), out) < 0:
        quad, uv = quad[::-1], uv[::-1]
    n = len(s.pts)
    s.pts += [tuple(q) for q in quad]
    s.at += list(uv)
    s.faces.append(tuple(range(n, n + len(quad))))


def stack(s, c, u, n, wide, heights, y=0.0, gap=0.55, side=0.12, colour=None, roll=None):
    """Boxes in rows: heights( i, j ) of them at the i-th along u and the j-th across; only the faces that show."""
    v = (-u[1], u[0])
    roll = roll or random.Random(1)
    lp, wp = LONG + gap, WIDE + side
    h = [[max(0, int(heights(i, j))) for j in range(wide)] for i in range(n)]

    def at(a, b, up):
        return (c[0] + u[0] * a + v[0] * b, y + up, c[1] + u[1] * a + v[1] * b)

    def get(i, j):
        return h[i][j] if 0 <= i < n and 0 <= j < wide else 0
    for i in range(n):
        run = roll.randrange(ROWS)
        for j in range(wide):
            a = (i - (n - 1) / 2) * lp
            b = (j - (wide - 1) / 2) * wp
            a0, a1, b0, b1 = a - LONG / 2, a + LONG / 2, b - WIDE / 2, b + WIDE / 2
            for k in range(h[i][j]):
                if roll.random() < 0.6:
                    run = roll.randrange(ROWS)
                row = colour(i, j, k) if colour else run
                y0, y1 = k * HIGH, (k + 1) * HIGH - (0.03 if k == h[i][j] - 1 else 0)
                lo, hi = 1 - (row + 0.985) / ROWS, 1 - (row + 0.015) / ROWS

                def uv(strip, flip=False):
                    p, q = strip[::-1] if flip else strip
                    return [(p, lo), (q, lo), (q, hi), (p, hi)]
                if get(i, j - 1) <= k:
                    put(s, [at(a0, b0, y0), at(a1, b0, y0), at(a1, b0, y1), at(a0, b0, y1)], uv(SIDE), (-v[0], 0, -v[1]))
                if get(i, j + 1) <= k:
                    put(s, [at(a0, b1, y0), at(a1, b1, y0), at(a1, b1, y1), at(a0, b1, y1)], uv(SIDE, True), (v[0], 0, v[1]))
                put(s, [at(a1, b0, y0), at(a1, b1, y0), at(a1, b1, y1), at(a1, b0, y1)], uv(DOOR), (u[0], 0, u[1])) if get(i + 1, j) <= k or gap > 1.2 else None
                put(s, [at(a0, b0, y0), at(a0, b1, y0), at(a0, b1, y1), at(a0, b0, y1)], uv(BLIND), (-u[0], 0, -u[1])) if get(i - 1, j) <= k or gap > 1.2 else None
                if k == h[i][j] - 1:
                    put(s, [at(a0, b0, y1), at(a1, b0, y1), at(a1, b1, y1), at(a0, b1, y1)], uv(ROOF), (0, 1, 0))


def bar(k, m, a, b, w, h=None):
    """A square-sided member from a to b: w level, h the other way."""
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    up = np.array((0, 1.0, 0)) if abs(d[1]) < 0.95 else np.array((1.0, 0, 0))
    s = np.cross(d, up)
    s /= np.linalg.norm(s)
    up = np.cross(s, d)
    h = w if h is None else h
    r = [s * x * w / 2 + up * y * h / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    k.add(m, [tuple(a + q) for q in r] + [tuple(b + q) for q in r], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def guard(k, m, pts, every=3.0, high=1.15, t=0.09):
    """A railing along points at its foot."""
    for a, b in zip(pts, pts[1:]):
        a, b = np.array(a, float), np.array(b, float)
        for h in (high, high * 0.5):
            bar(k, m, a + (0, h, 0), b + (0, h, 0), t)
        n = max(1, round(np.linalg.norm(b - a) / every))
        for i in range(n + 1):
            p = a + (b - a) * i / n
            bar(k, m, p, p + (0, high, 0), t)


def stage(k, floor, rail, x0, x1, y, z0, z1, sides="nsew"):
    """A walkway's plate with a rail round the sides asked for."""
    k.box(floor, (x1 - x0, 0.14, z1 - z0), ((x0 + x1) / 2, y - 0.14, (z0 + z1) / 2))
    for s, a, b in (("n", (x0, y, z0), (x1, y, z0)), ("s", (x0, y, z1), (x1, y, z1)), ("w", (x0, y, z0), (x0, y, z1)), ("e", (x1, y, z0), (x1, y, z1))):
        if s in sides:
            guard(k, rail, [a, b])


def crane(name, up=False, pale=False, blue=False):
    k = Kit()
    m = lambda n, *a: mat("pk_" + n, *a)  # noqa: E731
    red, deep, yellow = m("red", 0xcf5232, 0.55, 0.1), m("deep", 0xb8402a, 0.6, 0.1), m("yellow", 0xe3b11f, 0.6)
    white, dark, pane, wire, grey = m("white", 0xe9e9e4, 0.5), m("dark", 0x23262a, 0.7), m("pane", 0x24333d, 0.2, 0.3), m("wire", 0x3a3d40, 0.6, 0.4), m("grey", 0x8b9196, 0.7, 0.2)
    house, rib = red, deep
    if pale:                                                                                    # Roberts Bank's: white all over, a blue machinery house
        red, deep, yellow, house = m("chalk", 0xe3e7e9, 0.55, 0.1), m("chalky", 0xc9cfd3, 0.6, 0.1), m("rails", 0xb9bfc2, 0.6), m("house", 0x2f4f8f, 0.6)
        rib = m("rib", 0x274478, 0.6)
    legs = red
    if blue:                                                                                    # Prince Rupert's: legs, house and back reach blue; mast, stays and boom red
        legs, house, rib, deep = m("azure", 0x456aa8, 0.55, 0.1), m("azure", 0x456aa8, 0.55, 0.1), m("azurely", 0x38578c, 0.6, 0.1), m("azurely", 0x38578c, 0.6, 0.1)
        yellow = m("rails2", 0x9aa7b8, 0.6)
    S, L, W = 12.0, -12.0, 9.0                                                                  # sea rail, land rail, half its breadth along the quay
    G = 36.0                                                                                    # the girder's foot
    for x in (S, L):
        bar(k, legs, (x, 3.1, -W - 1.4), (x, 3.1, W + 1.4), 1.3, 1.5)                            # the sill
        for z in (-W, W):
            bar(k, deep, (x, 2.0, z - 3.6), (x, 2.0, z + 3.6), 0.8, 0.9)
            for q in (-2.7, -0.9, 0.9, 2.7):                                                    # bogies, their wheels
                k.box(deep, (0.95, 0.75, 1.45), (x, 0.75, z + q))
                k.pipe(dark, [(x - 0.25, 0.45, z + q), (x + 0.25, 0.45, z + q)], 0.45, 8)
            k.box(yellow, (0.5, 0.7, 0.4), (x, 1.0, z + math.copysign(3.8, z)))
    for z in (-W, W):
        bar(k, legs, (S, 3.4, z), (S, 40.5, z), 1.5, 1.7)
        bar(k, legs, (L, 3.4, z), (L, 40.5, z), 1.2, 1.4)
        bar(k, legs, (L, 14.0, z), (S, 14.0, z), 1.2, 2.3)                                       # the portal
        bar(k, legs, (S, 15.0, z), (L, 35.0, z), 0.9)                                            # the great diagonal
        bar(k, legs, (L, 34.6, z), (S, 34.6, z), 0.9, 1.3)
        stage(k, grey, yellow, L - 0.4, S + 0.4, 15.3, z + math.copysign(0.7, z) - 0.6, z + math.copysign(0.7, z) + 0.6, "ns")
    for x in (S, L):
        bar(k, legs, (x, 14.0, -W), (x, 14.0, W), 1.1, 1.9)
        bar(k, legs, (x, 38.6, -W), (x, 38.6, W), 1.3, 1.7)
    bar(k, legs, (L, 26.5, -W), (L, 26.5, W), 0.8, 1.0)
    # The mast over the sea legs, leaning together to the sheaves at its top; its back legs.
    top = (10.0, 58.5)
    for z in (-1, 1):
        bar(k, red, (S, 40.0, z * W), (top[0], top[1], z * 2.6), 1.15, 1.35)
        bar(k, red, (top[0] - 0.4, top[1] - 0.6, z * 2.6), (L, 39.4, z * 7.4), 0.75)
        bar(k, red, (top[0] - 0.4, top[1] - 0.4, z * 2.4), (-37.0, G + 2.2, z * 3.1), 0.42)
        bar(k, red, (11.2, 47.5, z * 6.0), (L, 39.6, z * 6.4), 0.42)
    for y, z in ((46.5, 6.2), (52.5, 4.2)):
        bar(k, red, (S - (y - 40) / 9.2, y, -z), (S - (y - 40) / 9.2, y, z), 0.7)
        stage(k, grey, yellow, 8.6, 12.4, y + 0.5, -z - 0.9, z + 0.9)
    k.box(deep, (3.2, 1.6, 6.4), (top[0], top[1] - 0.5, 0))
    stage(k, grey, yellow, 7.6, 12.6, top[1] + 1.2, -3.9, 3.9)
    for z in (-1.7, 1.7):
        k.pipe(yellow, [(top[0], top[1] + 1.9, z - 0.25), (top[0], top[1] + 1.9, z + 0.25)], 0.95, 12)
    bar(k, white, (top[0], top[1] + 1.2, 0), (top[0], top[1] + 6.5, 0), 0.14)
    # The girders, back reach to hinge; the boom beyond it, out over the ship or stood up.
    H, B = 15.5, 54.0
    turn = math.radians(80 if up else 0)

    def out(d, y, z):                                                                          # d out from the hinge, y over the girder's foot
        return (H + d * math.cos(turn) - (y - 1.2) * math.sin(turn), G + 1.2 + d * math.sin(turn) + (y - 1.2) * math.cos(turn), z)
    for z in (-3.1, 3.1):
        bar(k, legs, (-49.0, G + 1.2, z), (H - 0.3, G + 1.2, z), 1.15, 2.3)
        bar(k, red, out(0.3, 1.2, z), out(B, 1.2, z), 1.05, 2.1)
        bar(k, grey, (-49.0, G + 2.45, z), (H - 0.3, G + 2.45, z), 0.2)
        k.box(yellow, (1.5, 2.9, 0.5), (H, G - 0.2, z * 1.24))
        w = math.copysign(1.15, z)
        if not up:
            stage(k, grey, yellow, H, H + B, G + 0.4, *sorted((z + w * 0.5, z + w * 1.45)), "s" if z > 0 else "n")
        else:
            bar(k, yellow, out(2, 1.4, z + w), out(B, 1.4, z + w), 0.12)
        stage(k, grey, yellow, -49.0, L - 1, G + 0.4, *sorted((z + w * 0.5, z + w * 1.45)), "s" if z > 0 else "n")
    for d in range(6, int(B), 9):
        bar(k, red, out(d, 2.0, -3.1), out(d, 2.0, 3.1), 0.45)
    bar(k, red, out(B - 0.4, 1.2, -4.2), out(B - 0.4, 1.2, 4.2), 1.2, 2.2)
    for x in range(-48, 12, 10):
        bar(k, legs, (x, G + 2.0, -3.1), (x, G + 2.0, 3.1), 0.45)
    if not up:
        stage(k, yellow, yellow, H + B - 3.5, H + B + 1.6, G + 2.4, -4.8, 4.8)
        stage(k, yellow, yellow, H + B - 2.5, H + B + 1.6, G - 1.6, -4.2, 4.2)
    stage(k, yellow, yellow, -51.0, -43.0, G + 2.4, -4.8, 4.8)
    stage(k, yellow, yellow, -50.0, -45.0, G - 2.6, -4.2, 4.2)
    for x in (-50, -45):
        for z in (-4.1, 4.1):
            bar(k, yellow, (x, G - 2.6, z), (x, G + 1, z), 0.16)
    for i in range(9):                                                                          # the trolley's cables, looped under the back reach
        x = -46 + i * 3.4
        k.pipe(dark, [(x, G - 0.1, 4.6), (x + 0.7, G - 2.0, 4.6), (x + 1.7, G - 2.7, 4.6), (x + 2.7, G - 2.0, 4.6), (x + 3.4, G - 0.1, 4.6)], 0.1, 4)
    for z in (-1, 1):                                                                           # the stays that hold the boom
        for d in (20.0, 45.0):
            foot = out(d, 2.4, z * 3.1)
            if up:                                                                              # folded: slack between mast and boom
                mid = ((top[0] + foot[0]) / 2 + 2.5, (top[1] + foot[1]) / 2 - 3.0, z * 2.8)
                bar(k, red, (top[0], top[1] - 0.2, z * 2.4), mid, 0.34)
                bar(k, red, mid, foot, 0.34)
            else:
                bar(k, red, (top[0], top[1] - 0.2, z * 2.4), foot, 0.4)
        k.pipe(wire, [(top[0], top[1] + 2.0, z * 1.6), out(B - 5, 2.6, z * 1.6)], 0.09, 4)
        k.pipe(wire, [(top[0], top[1] + 2.0, z * 1.6), (-9.0, 45.0, z * 1.6)], 0.09, 4)
    # The machinery house: a ribbed box on the girders, between the legs and just behind.
    k.box(house, (15.0, 6.2, 9.0), (-8.5, G + 3.4, 0))
    for i in range(11):
        x = -15.6 + i * 1.42
        for z in (-4.56, 4.56):
            k.box(rib, (0.4, 5.4, 0.14), (x, G + 3.8, z))
    for z in (-3, -1, 1, 3):
        for x in (-16.06, -0.94):
            k.box(rib, (0.14, 5.4, 0.4), (x, G + 3.8, z))
    k.box(rib, (15.5, 0.3, 9.5), (-8.5, G + 9.6, 0))
    stage(k, grey, yellow, -17.6, 0.6, G + 3.3, -6.1, 6.1)
    for x in (-12.5, -5.0):
        k.box(grey, (1.8, 1.0, 1.8), (x, G + 9.9, 1.5))
    # The trolley and the driver's cab under the boom, the spreader hung from it with a box in its grip.
    t = -4.0 if up else 29.0
    k.box(deep, (6.4, 0.7, 6.6), (t, G - 0.75, 0))
    k.box(white, (2.6, 2.7, 2.4), (t - 4.6, G - 3.6, 1.8))
    k.box(pane, (2.66, 1.1, 2.46), (t - 4.6, G - 2.6, 1.8))
    k.box(pane, (2.2, 0.06, 2.0), (t - 4.6, G - 3.65, 1.8))
    hang = 24.0 if up else 21.0
    for x in (-1.0, 1.0):
        for z in (-2.4, 2.4):
            k.pipe(wire, [(t + x * 1.6, G - 0.5, z), (t + x * 0.9, hang + 1.3, z)], 0.07, 4)
    k.box(yellow, (1.6, 0.9, 5.4), (t, hang + 0.5, 0))
    k.box(yellow, (0.7, 0.5, 12.2), (t, hang + 0.05, 0))
    for z in (-6.0, 6.0):
        k.box(yellow, (2.4, 0.5, 0.4), (t, hang, z))
    # The lift's tower on one land leg, stairs up a sea leg.
    for a in (-0.9, 0.9):
        for b in (-0.9, 0.9):
            bar(k, yellow, (L - 2.0 + a, 3.0, W + b), (L - 2.0 + a, 38.5, W + b), 0.16)
    for i in range(12):
        y = 3.4 + i * 3.0
        for a, b in (((-0.9, -0.9), (0.9, -0.9)), ((-0.9, 0.9), (0.9, 0.9)), ((-0.9, -0.9), (-0.9, 0.9))):
            bar(k, yellow, (L - 2.0 + a[0], y, W + a[1]), (L - 2.0 + b[0], y, W + b[1]), 0.11)
            bar(k, yellow, (L - 2.0 + a[0], y, W + a[1]), (L - 2.0 + b[0], y + 3.0, W + b[1]), 0.09)
    k.box(white, (1.5, 2.3, 1.5), (L - 2.0, 15.4, W))
    for i in range(6):
        y, a, b = 16 + i * 3.4, (S + 1.3), (-W - 2.6 if i % 2 else -W + 1.8)
        c = -W + 1.8 if i % 2 else -W - 2.6
        for dx in (0, 0.9):
            bar(k, yellow, (a + dx, y, b), (a + dx, y + 3.4, c), 0.12, 0.28)
            bar(k, yellow, (a + dx, y + 1.1, b), (a + dx, y + 4.5, c), 0.07)
        k.box(grey, (1.4, 0.12, 1.1), (a + 0.45, y + 3.3, c + (0.5 if i % 2 else -0.5)))
    for z in (-W - 0.72, W + 0.72):                                                             # blank boards on the portal
        for x in (-6.0, 0.0, 6.0):
            k.box(white, (2.4, 1.0, 0.1), (x, 13.4, z))
    for x in (-40, -25, 30, 45) if not up else (-40, -25):
        k.box(white, (0.9, 0.35, 0.6), (x, G - 0.4, 4.4))
    return k.node(name, 9.0, 0.5, 14, ground=False)


def yard_crane(name):
    """On rubber tyres over a row of boxes: +x along the row, six boxes and a truck's lane between its legs."""
    k = Kit()
    m = lambda n, *a: mat("pk_" + n, *a)  # noqa: E731
    red, deep, yellow = m("red", 0xcf5232, 0.55, 0.1), m("deep", 0xb8402a, 0.6, 0.1), m("yellow", 0xe3b11f, 0.6)
    white, dark, pane, wire, grey = m("white", 0xe9e9e4, 0.5), m("dark", 0x23262a, 0.7), m("pane", 0x24333d, 0.2, 0.3), m("wire", 0x3a3d40, 0.6, 0.4), m("grey", 0x8b9196, 0.7, 0.2)
    Z, X, T = 11.8, 3.6, 20.5
    for z in (-Z, Z):
        bar(k, red, (-6.0, 2.3, z), (6.0, 2.3, z), 1.0, 1.1)
        for x in (-5.0, 5.0):
            k.box(deep, (2.2, 0.9, 0.9), (x, 1.0, z))
            for q in (-0.95, 0.95):
                k.pipe(dark, [(x + q, 0.8, z - 0.4), (x + q, 0.8, z + 0.4)], 0.8, 12)
                k.pipe(yellow, [(x + q, 0.8, z - 0.43), (x + q, 0.8, z + 0.43)], 0.34, 8)
        for x in (-X, X):
            bar(k, red, (x, 2.6, z), (x, T, z), 0.95, 0.8)
        bar(k, red, (-X, T - 1.2, z), (X, T - 1.2, z), 0.7, 0.9)
        k.box(white if z > 0 else grey, (4.4, 2.0, 1.5), (0, 2.9, z + math.copysign(0.3, z)))    # its engine; its switches
        stage(k, grey, yellow, -X - 1, X + 1, T + 1.4, *sorted((z, z + math.copysign(1.4, z))))
    for x in (-X, X):
        bar(k, red, (x, T + 0.5, -Z - 1.2), (x, T + 0.5, Z + 1.2), 0.9, 1.7)
        a = math.copysign(0.95, x)
        stage(k, grey, yellow, *sorted((x + a * 0.5, x + a * 1.5)), T + 0.6, -Z, Z, "e" if x > 0 else "w")
    t = 3.2
    k.box(deep, (8.4, 0.8, 5.0), (0, T + 1.35, t))
    k.box(red, (4.6, 1.9, 3.2), (-0.6, T + 2.15, t))
    k.pipe(yellow, [(2.6, T + 2.9, t - 1.6), (2.6, T + 2.9, t + 1.6)], 0.7, 10)
    stage(k, yellow, yellow, -4.4, 4.4, T + 2.2, t - 2.7, t + 2.7)
    k.box(white, (2.0, 2.4, 2.0), (-2.9, T - 3.0, t + 3.6))
    k.box(pane, (2.06, 1.3, 2.06), (-2.9, T - 2.5, t + 3.6))
    for x in (-2.4, 2.4):
        for z in (-0.9, 0.9):
            k.pipe(wire, [(x * 0.8, T + 1.3, t + z), (x, 14.6, t + z)], 0.06, 4)
    k.box(yellow, (5.4, 0.7, 1.5), (0, 14.0, t))
    k.box(yellow, (12.2, 0.42, 0.6), (0, 13.6, t))
    for x in (-6.0, 6.0):
        k.box(yellow, (0.35, 0.45, 2.4), (x, 13.5, t))
    for i in range(7):                                                                          # a ladder up one leg, hooped
        bar(k, yellow, (X + 0.7, 3 + i * 2.5, Z - 0.5), (X + 0.7, 3 + i * 2.5, Z + 0.5), 0.1)
    for b in (-0.5, 0.5):
        bar(k, yellow, (X + 0.7, 2.4, Z + b), (X + 0.7, T + 0.6, Z + b), 0.1)
    return k.node(name, 6.0, 0.5, 14, ground=False)


HULLS = {"port-ship-blue": (0x3f8fc4, 0x7a2a22, 0xb7462c), "port-ship-pale": (0xb4c3cd, 0x39505f, 0x1f4a86), "port-ship-black": (0x23272d, 0x7a2a22, 0xb7462c)}
SHIP, BEAM, DECK = 262.0, 32.2, 12.6


def plates(name, colour, foot, line=1.5):
    """The ship's side, stern to bow, from 2 m under the water to 16 over it: its plates, its streaks, its foot's paint."""
    rnd = np.random.default_rng(8)
    W, H = 2048, 256
    y, x = np.mgrid[0:H, 0:W]
    up = 18 * (1 - (y + 0.5) / H) - 2
    c = np.ones((H, W, 3)) * rgb(colour)
    t = 1 + 0.03 * noise((H, W), 60, 160, rnd) + 0.025 * noise((H, W), 9, 26, rnd)
    t[(x % 92 < 1) | (y % 36 < 1)] *= 0.93
    c *= t[..., None]
    low = up + 0.12 * noise((H, W), 300, 40, rnd) < line
    c[low] = (rgb(foot) * (1 + 0.1 * noise((H, W), 12, 60, rnd))[..., None])[low]
    rust = np.clip(noise((H, W), 90, 5, rnd) - 0.35, 0, 1) * np.clip(1.4 - np.abs(up - 4) / 7, 0, 1) + np.clip(noise((H, W), 10, 90, rnd) - 0.3, 0, 1) * (np.abs(up - line - 0.1) < 0.8)
    c += (rgb(0x7b4527) - c) * np.clip(rust * 0.38, 0, 0.6)[..., None]
    for a in range(60, W - 60, 118):                                                           # scuppers and their weeping
        g = (np.abs(x - a) < 2.5) & (np.abs(up - 11.2) < 0.25)
        c[g] = 0.05
        g = (np.abs(x - a - 0.6) < 1.6) & (up < 11) & (up > 11 - 3 - (a * 7 % 40) / 10)
        c[g] = c[g] * 0.85 + rgb(0x7b4527) * 0.11
    return picture(name, np.clip(c, 0, 1), 0.55, 0.05)


def shell(k, hull, deck, side, SHIP, BEAM, DECK, fine=92.0):
    """A ship's hull, its deck and transom: ( half its breadth at x and a height, its deck's height at x, its rim )."""
    A, F, half = -SHIP / 2, SHIP / 2, BEAM / 2

    def prow(y):
        """Where the stem is at a height: it rakes out to the top."""
        return F - max(0.0, 13.0 - y * 0.95)

    def wide(x, y):
        """Half its breadth at x and a height: a fine foot forward that flares to the deck, a stern cut up from below."""
        fore = (prow(y) - x) / (fine - 6 - 2.6 * max(0.0, y))                        # how far aft of the stem, which rakes out
        fwd = math.sin(min(1.0, max(0.0, fore)) * math.pi / 2) ** (1.05 - 0.032 * max(0.0, y))
        aft = min(1.0, max(0.0, (x - A) / 52.0))
        low = 0.985 - 0.72 * (1 - aft) ** 1.7 * min(1.0, max(0.0, (7.0 - y) / 7.5))
        return half * fwd * low

    def deck_at(x):
        return DECK + 3.4 * max(0.0, (x - (F - 34)) / 34) ** 0.6 if x > F - 34 else DECK
    xs = [A + 0.0, A + 5, A + 12, A + 22, A + 36, A + 52] + [A + 52 + (SHIP - 52 - fine) * i / 5 for i in range(1, 6)] + [F - fine + fine * (1 - (1 - i / 17) ** 1.25) for i in range(1, 18)]
    ys = [-1.6, 0.4, 1.8, 3.6, 5.6, 7.8, 10.2, None]
    for s in (-1, 1):
        rows = []
        for x in xs:
            row = []
            for y in ys:
                yy = deck_at(x) if y is None else y
                xx = min(x, prow(yy))
                row.append((xx, yy, s * wide(xx, yy)))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for j in range(len(ys) - 1):
                q = [a[j], b[j], b[j + 1], a[j + 1]]
                if np.linalg.norm(np.cross(np.subtract(q[1], q[0]), np.subtract(q[2], q[0]))) + np.linalg.norm(np.cross(np.subtract(q[2], q[0]), np.subtract(q[3], q[0]))) < 1e-3:
                    continue
                n = len(hull.pts)
                hull.pts += q
                hull.at += [((p[0] - A) / SHIP, min(0.995, max(0.005, (p[1] + 2) / 18))) for p in q]
                hull.faces.append((n, n + 1, n + 2, n + 3) if s > 0 else (n + 3, n + 2, n + 1, n))
    rim = [(x, deck_at(x), wide(x, deck_at(x))) for x in xs]
    for a, b in zip(rim, rim[1:]):                                                              # the deck
        k.poly(deck, (a[0], a[1] - 0.05, -a[2]), (a[0], a[1] - 0.05, a[2]), (b[0], b[1] - 0.05, b[2]), (b[0], b[1] - 0.05, -b[2]))
    st = [(A, y if y is not None else DECK, wide(A, y if y is not None else DECK)) for y in ys]
    k.poly(side, *([(A, y, -w) for _, y, w in st] + [(A, y, w) for _, y, w in st[::-1]]))        # the transom, its mooring deck's openings
    return wide, deck_at, rim


def ship(name):
    paint, foot, band = HULLS[name]
    k, roll = Kit(), random.Random(len(name) * 3)
    m = lambda n, *a: mat("pk_" + n, *a)  # noqa: E731
    hull, crate = Skin(plates(name.replace("-", "_") + "_side", paint, foot), 1.0), Skin(boxes_paint(), 1.0)
    white, dark, deck, grey, pane = m("white", 0xe9e9e4, 0.5), m("dark", 0x23262a, 0.7), m("deck", 0x7b3f33, 0.85), m("grey", 0x8b9196, 0.7, 0.2), m("pane", 0x24333d, 0.2, 0.3)
    orange, stack_, side = m("boat", 0xe0581f, 0.5), mat(name + "_funnel", band, 0.5), mat(name + "_plain", paint, 0.55, 0.05)
    A, F = -SHIP / 2, SHIP / 2
    wide, deck_at, rim = shell(k, hull, deck, side, SHIP, BEAM, DECK)
    for z in (-11.6, -5.8, 0, 5.8, 11.6):
        k.box(dark, (0.12, 1.9, 3.9), (A - 0.02, 9.0, z))
        k.box(white, (0.16, 0.12, 3.9), (A - 0.06, 9.9, z))
    for s in (-1, 1):
        guard(k, white, [(x, y, s * (w - 0.15)) for x, y, w in rim if x < F - 34], 6.0)
        for a, b in zip(rim, rim[1:]):                                                          # the bulwark round the bow
            if a[0] >= F - 34 and a[2] > 0.3:
                k.poly(side, (a[0], a[1] - 0.1, s * a[2]), (b[0], b[1] - 0.1, s * b[2]), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.15)), (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.15)))
                k.poly(side, (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.13)), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.13)), (b[0], b[1] - 0.1, s * (b[2] - 0.05)), (a[0], a[1] - 0.1, s * (a[2] - 0.05)))
        k.pipe(dark, [(F - 9.5, 9.6, s * 3.7), (F - 9.0, 7.6, s * 3.9)], 0.35, 6)                # an anchor in its pocket
        k.box(dark, (2.2, 0.5, 0.5), (F - 9.2, 7.2, s * 3.9))
    k.pipe(white, [(F - 14, 15.6, 0), (F - 14, 27, 0)], [0.4, 0.18], 6)                          # the foremast; winches
    k.box(white, (0.4, 0.3, 3.4), (F - 14, 24, 0))
    for z in (-4, 4):
        k.pipe(grey, [(F - 20, 16.4, z - 1.4), (F - 20, 16.4, z + 1.4)], 0.8, 8)
    # Hatches and lashing bridges, the boxes on them in bays; the house and funnel two thirds aft.
    house = A + 70.0
    bays, x = [], A + 11.0
    while x < F - 44:
        if abs(x - house) > 17.5:
            bays.append(x)
        x += 14.6
    for i, x in enumerate(bays):
        w = min(wide(x - 7, DECK), wide(x + 7, DECK))
        n = int((w * 2 - 1.0) / (WIDE + 0.1))
        k.box(grey, (13.0, 1.7, min(w * 2 - 2.2, n * 2.55)), (x, DECK - 0.05, 0))
        full = 5 if x < F - 75 else 4 if x < F - 58 else 3
        full -= roll.choice((0, 0, 1, 2)) if i % 4 == 2 else roll.choice((0, 0, 0, 1))
        hue = [roll.choice(range(ROWS)) for _ in range(6)]
        tiers = [max(1, full - (1 if roll.random() < 0.16 else 0) - (2 if roll.random() < 0.05 else 0)) for _ in range(n)]
        stack(crate, (x, 0), (1, 0), 1, n, lambda _, j, t=tiers: t[j], DECK + 1.75, 2.4, 0.11, lambda a, j, c, h=hue: h[c % 6] if roll.random() < 0.62 else roll.randrange(ROWS))
        for s in (-1, 1):
            for q in (-1, 0, 1):
                bar(k, side, (x + q * 5.6, DECK, s * (w - 1.0)), (x + q * 5.6, DECK + 2.0, s * (w - 1.0)), 0.5)
        lash = x + 7.3
        if x + 14.6 in bays or True:
            for z in np.linspace(-w + 1.0, w - 1.0, 8):
                bar(k, side, (lash, DECK, z), (lash, DECK + 7.2, z), 0.26)
            for y in (DECK + 4.4, DECK + 7.0):
                bar(k, side, (lash, y, -w + 1.0), (lash, y, w - 1.0), 0.9, 0.16)
    y = DECK
    for i in range(8):                                                                          # the house, a deck at a time
        d = 13.0 - i * 0.35
        w = 24.0 if i < 2 else 19.0
        k.box(white, (d, 2.75, w), (house, y, 0))
        k.box(white, (d + 1.8, 0.14, w + 2.0), (house, y + 2.7, 0))
        if i:
            for s in (-1, 1):
                n = int(w / 2.3)
                for j in range(n):
                    k.box(pane, (0.1, 0.8, 0.95), (house + s * (d / 2 + 0.02), y + 1.25, (j - (n - 1) / 2) * 2.3))
                for j in range(4):
                    k.box(pane, (0.95, 0.8, 0.1), (house + (j - 1.5) * 2.7, y + 1.25, s * (w / 2 + 0.02)))
                guard(k, white, [(house - d / 2 - 0.8, y + 2.84, s * (w / 2 + 0.95)), (house + d / 2 + 0.8, y + 2.84, s * (w / 2 + 0.95))], 2.6)
        y += 2.8
    k.box(white, (8.5, 3.0, 18.0), (house + 1.2, y, 0))                                         # the bridge, its wings out to the ship's side
    k.box(pane, (8.6, 1.15, 18.1), (house + 1.2, y + 1.25, 0))
    for s in (-1, 1):
        k.box(white, (3.4, 1.25, 7.6), (house + 3.2, y - 0.1, s * 12.4))
        bar(k, white, (house + 3.2, y, s * 15.6), (house + 3.2, y - 7.0, s * 9.4), 0.9, 1.6)
        k.box(white, (3.2, 2.4, 0.2), (house + 3.2, y, s * 16.1))
    k.box(white, (9.4, 0.2, 19.0), (house + 1.2, y + 3.0, 0))
    guard(k, white, [(house - 3.4, y + 3.2, -9.3), (house + 5.8, y + 3.2, -9.3), (house + 5.8, y + 3.2, 9.3), (house - 3.4, y + 3.2, 9.3)], 2.6)
    k.pipe(white, [(house + 0.5, y + 3.2, 0), (house + 0.5, y + 12.5, 0)], [0.5, 0.2], 6)
    for q, w in ((6.0, 5.0), (8.6, 3.4)):
        k.box(white, (0.3, 0.25, w), (house + 0.5, y + q, 0))
        k.box(grey, (0.4, 0.35, w * 0.7), (house + 1.2, y + q + 0.5, 0))
    for z in (-6, 6):
        k.ball(white, 1.0, (house - 1.5, y + 4.2, z), segs=10, rings=7)
    fx = house - 11.5                                                                           # the funnel's casing behind it
    k.box(white, (8.0, 21.0, 10.0), (fx, DECK, 0))
    k.box(stack_, (7.0, 6.0, 8.4), (fx, DECK + 21.0, 0), None, 0.94)
    for z in (-3.4, -1.2, 1.2, 3.4):
        for y0 in (12.0, 15.0, 18.0):
            for s in (-1, 1):
                k.box(dark, (0.1, 1.9, 1.5), (fx - 4.02, DECK + y0, z))
    for q, z in ((-1.6, -2), (-1.6, 0), (-1.6, 2), (1.2, -1.2), (1.2, 1.2)):
        k.pipe(dark, [(fx + q, DECK + 26.5, z), (fx + q, DECK + 29.4, z), (fx + q - 0.7, DECK + 30.1, z)], 0.5, 8)
    for s in (-1, 1):                                                                           # a lifeboat each side, under its arms
        z = s * 13.4
        k.pipe(orange, [(house - 4.6, DECK + 7.2, z), (house - 3.6, DECK + 7.0, z), (house + 2.4, DECK + 7.0, z), (house + 3.6, DECK + 7.4, z)], [0.7, 1.45, 1.45, 0.5], 10)
        for q in (-3.4, 2.2):
            bar(k, white, (house + q, DECK + 5.2, s * 12.0), (house + q, DECK + 9.4, s * 13.6), 0.3)
    o = join([hull.solid("hull"), crate.solid("boxes"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


BUILD = {"port-crane": lambda n: crane(n), "port-crane-up": lambda n: crane(n, True), "port-crane-white": lambda n: crane(n, False, True), "port-crane-white-up": lambda n: crane(n, True, True), "port-crane-blue": lambda n: crane(n, False, False, True), "port-yard-crane": yard_crane, "port-ship-blue": ship, "port-ship-pale": ship, "port-ship-black": ship}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        far = {"port-ship-pale": 150, "port-ship-black": 150, "port-ship-blue": 150, "port-yard-crane": 34}.get(name, 88)
        look(sys.argv[3], (0, 11 if far != 88 else 32, 0), far, ((40, 8), (90, 5), (125, 22), (300, 14)), 900)

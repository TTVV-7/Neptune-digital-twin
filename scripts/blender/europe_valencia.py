"""Valencia's City of Arts and Sciences for City Drive, as europe.py: the Hemisferic, the opera house under its plume, the
science museum, the Umbracle's arches, the Agora, the harp of a bridge beside it; and the old city's Serranos gate.
  python europe_valencia.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from europe_neva import spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import facing  # noqa: E402

RAD = math.pi / 180


def at(rows, v):
    if v <= rows[0][0]:
        return rows[0][1]
    for (a, p), (b, q) in zip(rows, rows[1:]):
        if v <= b:
            return mix(p, q, (v - a) / (b - a))
    return rows[-1][1]


def eased(a, b, n):
    """From a to b, closer together towards both ends."""
    return [mix(a, b, 0.5 - 0.5 * math.cos(math.pi * i / n)) for i in range(n + 1)]


def bar(k, m, pts, wide, sides=4):
    """A white concrete limb through points, as thick at each as `wide` says there."""
    k.pipe(m, pts, wide, sides, angle=30 if sides < 6 else 50)


def base():
    return (mat("va_white", 0xF1F0EB, 0.72), mat("va_shade", 0xD9D8D2, 0.85), mat("va_glass", 0x3B5C68, 0.14, 0.4), mat("va_dark", 0x27343B, 0.3, 0.3))


# ------------------------------------------------------------------------ L'Hemisferic
def hemisferic():
    # An eye 100 m long ( x ) and 46 m wide in its pool: the lid of grey metal, the glass under it, white frames at its corners.
    k = Kit()
    white, shade, glass, dark = base()
    pale = mat("va_pane", 0x7FA6A4, 0.18, 0.3)
    lids = [mat("va_lid", 0x5F6166, 0.42, 0.5), mat("va_lid2", 0x6A6C70, 0.45, 0.5), mat("va_lid3", 0x55575C, 0.42, 0.5)]
    rnd = random.Random(3)
    L, W, H = 50.0, 23.0, 26.5
    wide = lambda x: W * (1 - min(1, (x / L) ** 2)) ** 0.62  # noqa: E731
    high = lambda x: 0.4 + H * (1 - min(1, (x / (L + 1.5)) ** 2)) ** 0.62  # noqa: E731
    P = lambda x, t, q=1.0: (x, high(x) * math.sin(t * RAD) * q, wide(x) * math.cos(t * RAD) * q)  # noqa: E731
    # the lid: its middle over the glass, its two ends down to the frames
    n = 26
    for x0, x1, t0, m in ((-34, 34, 61, n), (34, L, 37, 8), (-34, -L, 37, 8)):
        xs = [mix(x0, x1, i / m) for i in range(m + 1)] if m == n else [mix(x0, x1, 1 - (1 - i / m) ** 1.6) for i in range(m + 1)]
        q = 12
        rows = [[P(x, mix(t0, 180 - t0, j / q)) for j in range(q + 1)] for x in xs]
        for i in range(0, m, 2):
            for j in range(0, q, 3):
                k.grid(rnd.choice(lids), [r[j:j + 4] for r in rows[i:i + 3]], angle=60)
    for e in (0, 1):
        T = lambda t: 180 - t if e else t  # noqa: E731
        xs = [mix(-34, 34, i / 26) for i in range(27)]
        # two bands of glass, raked outwards, a white bar between every pane
        k.grid(glass, [[P(x, T(t), 0.985) for x in xs] for t in (38, 46, 54, 61)], angle=60)
        k.grid(pale, [[P(x, T(t), 0.985) for x in xs] for t in (0, 10, 20, 30, 38)], angle=60)
        for i, x in enumerate(xs):
            bar(k, white, [P(x, T(38)), P(x, T(61))], 0.17, 3)
            bar(k, white, [P(x, T(0)), P(x, T(19)), P(x, T(38))], 0.13, 3)
        for t in (7.6, 15.2, 22.8, 30.4):
            bar(k, shade, [P(x, T(t)) for x in xs[::2]], 0.1, 3)
        bar(k, white, [P(x, T(38), 1.005) for x in xs[::2]], 0.42)
        bar(k, white, [P(x, T(61.5), 1.01) for x in xs[::2]], 0.5)
        for s in (-1, 1):
            # a frame at each corner: up from the pool, over, and down to the tip
            a, b, c = P(s * 33, T(0), 1.02), P(s * 36, T(38), 1.03), (s * 51.5, 0.3, (1 - 2 * e) * 1.6)
            bar(k, white, [(a[0], -1.5, a[2]), a, P(s * 34, T(20), 1.03), b], [1.25, 1.15, 0.95, 1.0])
            m = P(s * 44, T(37), 1.02)
            bar(k, white, [b, m, c, (c[0] + s, -1.5, c[2])], [1.0, 0.85, 1.1, 1.2])
            bar(k, white, [P(s * 34, T(24), 1.0), P(s * 41, T(24), 0.97), P(s * 46, T(12), 0.96)], 0.4)
            k.poly(dark, P(s * 34, T(1), 0.9), P(s * 48, T(1), 0.9), P(s * 45, T(30), 0.9), P(s * 41, T(36), 0.92), P(s * 36, T(37), 0.95))
    # the walk round it, just out of the water
    ring = [(math.cos(TAU * i / 40), math.sin(TAU * i / 40)) for i in range(40)]
    k.grid(shade, [[(c * r * 53, y, s * r * 26) for c, s in ring] for r, y in ((1.0, -2), (1.0, 0.35), (0.6, 0.36))], True, 30)
    return k.node("hemisferic", 6.0, 0.5, 12)


# ------------------------------------------------------------------------ the Palau de les Arts
def palau_arts():
    # 180 m of white shell ( x, its leg at the back end ), 86 wide, a plume 75 m up from end to end of it.
    k = Kit()
    white, shade, glass, dark = base()
    tile = mat("va_tile", 0xE9E8E3, 0.55)
    wide = lambda x: 43 * (1 - min(1, (x / 91) ** 2)) ** 0.62  # noqa: E731
    high = lambda x: 60 * (1 - min(1, (x / 97) ** 2)) ** 0.4  # noqa: E731
    low = ((-82, 41), (-72, 36), (-60, 30), (-44, 20), (-28, 8), (-16, 0), (22, 0), (40, 3), (56, 9), (70, 16), (82, 24))
    xs = [-82, -76, -69, -61, -52, -43, -34, -25, -16, -6, 4, 14, 24, 34, 44, 54, 63, 71, 77, 82]
    top = 80.0

    def P(x, t, e, q=1.0):
        return (x, high(x) * math.sin(t * RAD) * q, e * wide(x) * math.cos(t * RAD) ** 0.9 * q)

    for e in (-1, 1):
        lo = {x: math.degrees(math.asin(min(0.94, at(low, x) / high(x)))) for x in xs + [-66, -54, -42, -30, 48, 60, 70]}
        rows = [[P(x, mix(lo[x], top, j / 9), e) for j in range(10)] for x in xs]
        k.grid(tile, rows, angle=60)
        k.grid(shade, [[P(x, mix(lo[x], top, j / 9), e, 0.965) for j in range(10)] for x in xs], angle=60)
        k.grid(white, [[P(x, lo[x], e) for x in xs], [P(x, lo[x], e, 0.965) for x in xs]], angle=40)
        k.grid(white, [[P(x, top, e) for x in xs], [P(x, top, e, 0.965) for x in xs]], angle=40)
        bar(k, white, [P(x, lo[x], e, 0.985) for x in xs], 0.8)
        # the ribs of the terraces' ends
        for x in (-66, -54, -42, -30, 48, 60, 70):
            bar(k, shade, [P(x, 4, e, 0.8), P(x, max(8, lo[x] - 2), e, 0.93)], 0.5)
    # the floors inside: dark glass behind, a white edge to every one, longer than the shells at both ends
    core = lambda x, y, q: wide(x) * math.cos(math.asin(min(0.985, y / high(x)))) * q  # noqa: E731
    lines = [(-1.5, 0.72), (6, 0.8), (13, 0.84), (20, 0.86), (27, 0.86), (34, 0.86), (41, 0.84), (47.5, 0.8)]
    for i, (y, q) in enumerate(lines):
        long = 84 - max(0, y - 6) * 0.42
        us = eased(-long, long, 22)
        edge = [(x, core(x, max(0, y), q)) for x in us]
        ring = [(x, -z) for x, z in edge] + [(x, z) for x, z in edge[::-1][1:-1]]
        if i:
            k.grid(white, [[(x * s, y + d, z * s) for x, z in ring] for s, d in ((0.93, -1.0), (1.0, -0.2), (1.0, 0.9), (0.9, 0.95))], True, 40)
        if i < len(lines) - 1:
            up = lines[i + 1][0]
            k.grid(glass if i % 2 else dark, [[(x * 0.9, h, z * 0.88) for x, z in ring] for h in (y, up)], True, 60)
    # the plume: up from the plaza on one leg, open like a tail at its height, down again to a point over the pool
    spine = ((-50, 66, 3.2, 0.2), (-40, 71.5, 7.5, 1.2), (-26, 74.6, 9.6, 1.5), (-10, 75.4, 10.2, 1.4), (8, 73.6, 9.8, 1.2), (26, 69, 8.6, 1.0), (44, 62, 6.9, 0.8), (62, 53, 4.9, 0.5), (78, 43.5, 2.8, 0.2), (94, 33, 0.3, 0.0))
    for d, m in ((0.0, white), (-1.6, shade)):
        k.grid(m, [[(x, y + d * (0.2 + 0.8 * min(1, w / 6)) + c * abs(j) ** 2 * 1.6, j * (w - (0.6 if d else 0))) for j in (-1, -0.6, -0.2, 0.2, 0.6, 1)] for x, y, w, c in spine], angle=60)
    for e in (-1, 1):
        k.grid(white, [[(x, y + c * 1.6, e * w), (x, y - 1.6 * (0.2 + 0.8 * min(1, w / 6)) + c * 1.6, e * (w - 0.6))] for x, y, w, c in spine], angle=40)
        horn = ((-38, 71.6, 7.4, 2.6), (-46, 73.6, 7.6, 2.3), (-53, 76.4, 8.6, 1.7), (-59, 80, 10.4, 0.9), (-62.5, 83, 12.0, 0.15))
        for d in (0, -0.9):
            k.grid(white if not d else shade, [[(x, y + d, e * (z - w)), (x, y + d + w * 0.35, e * (z + w))] for x, y, z, w in horn], angle=50)
        k.grid(white, [[(x, y + s * w * 0.35 + d, e * (z + s * w)) for d in (0, -0.9)] for x, y, z, w in horn for s in (1,)], angle=40)
        # what holds it up off the shells
        for x in (-20, 4, 26):
            bar(k, white, [P(x, 79, e), (x + 2, at([(p[0], p[1]) for p in spine], x + 2) - 1.2, e * 5)], 0.7)
    leg = ((-106, -2, 7.6, 5.0), (-105, 0.6, 7.2, 4.6), (-101, 7, 4.6, 3.3), (-95, 16.5, 3.3, 2.7), (-86, 29.5, 2.5, 2.4), (-75, 43.5, 2.1, 2.1), (-63, 56, 2.2, 1.7), (-51, 66, 3.0, 1.3), (-42, 70.6, 5.2, 0.8))
    rows = []
    for i, (x, y, w, t) in enumerate(leg):
        p, q = leg[max(0, i - 1)], leg[min(len(leg) - 1, i + 1)]
        dx, dy = q[0] - p[0], q[1] - p[1]
        l = math.hypot(dx, dy)
        nx, ny = -dy / l, dx / l
        rows.append([(x + nx * t * math.sin(a), y + ny * t * math.sin(a), w * math.cos(a)) for a in [TAU * j / 12 for j in range(12)]])
    k.grid(tile, rows, True, 60, True)
    k.turned(shade, [(8.8, -2), (8.8, 0.25), (6.5, 0.5)], 20, (-105, 0, 0))
    # the rim of the pool under it
    us = eased(-91, 91, 24)
    ring = [(x, -wide(x) * 1.02) for x in us] + [(x, wide(x) * 1.02) for x in us[::-1][1:-1]]
    k.grid(shade, [[(x * s, y, z * s) for x, z in ring] for s, y in ((1, -3), (1, 0.3), (0.7, 0.32))], True, 30)
    return k.node("palau-arts", 9.0, 0.45, 12)


# ------------------------------------------------------------------------ the science museum
def museu_ciencies():
    # 200 m long ( x ). Its south-west side ( +z ) stands on forked white trees over the pool; its roof runs up and over to the north-east.
    k = Kit()
    white, shade, glass, dark = base()
    pane, panel = mat("va_curtain", 0x5D7F8C, 0.16, 0.35), mat("va_roof", 0xE6E5E0, 0.7)
    n, half = 26, 97.0
    p = 2 * half / n
    line = ((30, 31.5), (18, 34.5), (4, 38), (-12, 42), (-28, 45.6), (-44, 48.4), (-58, 49.8), (-66, 49.5))
    # the roof, a rib over every bay
    k.grid(panel, [[(mix(-half, half, i / n), y, z) for i in range(0, n + 1, 2)] for z, y in line], angle=60)
    for i in range(n + 1):
        x = -half + i * p
        bar(k, white, [(x, y + 0.35, z) for z, y in line[::2] + line[-1:]], 0.42, 3)
    for i in range(n + 1):
        x = -half + i * p
        # --- the pool's side: a forked tree, the deck it carries, a rib that kinks out and ends in a fin
        if i < n:
            m = x + p / 2
            for s in (-1, 1):
                bar(k, white, [(m - s * 0.5, -1, 33.5), (m + s * p * 0.24, 6.5, 32.2), (m + s * p * 0.5, 13.6, 30.6)], [0.85, 0.7, 0.55])
            bar(k, white, [(m, -1, 22), (m, 13.6, 25)], 0.6)
        bar(k, white, [(x, 16, 31.2), (x, 22.5, 34.4), (x, 27, 32.4), (x, 33.5, 30.2)], [0.6, 0.55, 0.5, 0.4])
        for s in (-1, 1):
            k.poly(white, (x + s * 0.28, 26.5, 30.6), (x + s * 0.28, 32.8, 38.4), (x + s * 0.28, 34.2, 30))
        k.grid(white, [[(x - 0.28, 26.5, 30.6), (x + 0.28, 26.5, 30.6)], [(x - 0.28, 32.8, 38.4), (x + 0.28, 32.8, 38.4)], [(x - 0.28, 34.2, 30), (x + 0.28, 34.2, 30)]], angle=20)
        if i < n:
            m = x + p / 2
            for a in (x, x + p):
                k.grid(pane, [[(a, 16, 30.4), (m, 16, 27.4)], [(a, 22.5, 33.4), (m, 22.5, 29.4)], [(a, 27, 31.4), (m, 27, 27.8)], [(a, 33, 29.4), (m, 33.6, 27)]], angle=30)
            for a, b in ((x, m), (m, x + p)):
                z0, z1 = (33.4, 29.4) if a == x else (29.4, 33.4)
                bar(k, white, [(a, 22.5, z0 + 0.1), (b, 22.5, z1 + 0.1)], 0.2, 3)
        # --- the park's side: tall folded glass between ribs, points along its top
        bar(k, white, [(x, -1, -62), (x, 14, -65.6), (x, 32, -68.4), (x, 47, -67.4)], [0.6, 0.5, 0.45, 0.35])
        if i < n:
            for a in (x, x + p):
                k.grid(pane, [[(a, h, z + 0.3), (m, h, z + 3.4)] for h, z in ((0, -62.4), (14, -65.6), (32, -68.4), (48, -67.2))], angle=30)
            for h, z in ((7, -64), (14, -65.6), (20, -66.6), (26, -67.5), (32, -68.4), (38, -68), (43, -67.6)):
                bar(k, white, [(x, h, z), (m, h, z + 3.2), (x + p, h, z)], 0.13, 3)
            k.poly(white, (x + 0.4, 47, -66.6), (x + p - 0.4, 47, -66.6), (m, 54.5, -71))
            k.poly(shade, (x + 0.4, 47, -66.2), (x + p - 0.4, 47, -66.2), (m, 54.4, -70.8))
    # the deck along the pool, the dark hall behind the trees
    k.box(white, (2 * half + 4, 2.4, 7), (0, 13.6, 28.5))
    W = facing(0, 20, 0, 1)
    wall(k, dark, W, -half + 3, half - 3, 0, 13.6, 0, 8)
    for s in spread(-half + 3, half - 3, p / 2):
        upright(k, shade, W, s, 0, 13.6, 0.3, 0, 0.3)
    # --- the ends: glass set back, and a fan of leaning struts from the ground up to the roof's line
    for e in (-1, 1):
        x = e * (half - 7)
        k.poly(dark, (x, 0, 28), *[(x, y - 0.6, z) for z, y in line], (x, 0, -62))
        for h in (10, 19, 28, 37):
            bar(k, shade, [(x + e * 0.3, h, 28 if h < 30 else 10), (x + e * 0.3, h, -64)], 0.3, 3)
        for z in spread(-62, 28, 5):
            bar(k, shade, [(x + e * 0.3, 0, z), (x + e * 0.3, at(tuple(reversed([(b, y) for b, y in line])), z) - 0.7, z)], 0.16, 3)
        for i in range(8):
            z = mix(24, -60, i / 7)
            y = at(tuple(reversed(line)), z)
            foot = mix(20, -42, i / 7)
            for d in (-2.0, 2.0):
                bar(k, white, [(e * (half + 11), -1, foot + d * 0.4), (e * (half + 5.5), y * 0.5, mix(foot, z, 0.5) + d), (e * half, y - 0.2, z + d * 1.6)], [0.95, 0.8, 0.5])
        bar(k, white, [(e * (half + 0.4), y, z) for z, y in line], 0.95)
        # a low arch from the deck's end down to the far side of the pool
        for d in (0, 5.5):
            bar(k, white, [(e * (half - 26 + d), 15, 33), (e * (half - 10 + d * 0.6), 13.2, 41), (e * (half - 2 + d * 0.4), 9, 52), (e * (half + 1 + d * 0.2), 4, 62), (e * (half + 1), -1, 69)], [0.7, 0.9, 1.1, 1.2, 1.4])
        bar(k, white, [(e * (half - 9), 13, 41), (e * (half - 22), 5, 44), (e * (half - 30), -1, 46)], [1.0, 0.8, 1.0])
    k.box(shade, (2 * half + 26, 1.4, 104), (0, -1.1, -18))
    return k.node("museu-ciencies", 8.0, 0.5, 10)


# ------------------------------------------------------------------------ the Umbracle
def umbracle():
    # 270 m of white arches ( x ) over a garden of palms, on a wall of leaning fins inlaid with blue ( the pool's side, -z ).
    k = Kit()
    white, shade, glass, dark = base()
    blue, leaf = mat("va_blue", 0x2B2F8E, 0.35, 0.1), mat("va_leaf", 0x4E7A3C, 0.95)
    trunk, floor = mat("va_trunk", 0x8A7458, 0.95), mat("va_floor", 0xCFC3AC, 0.95)
    rnd = random.Random(11)
    half, w, up = 134.0, 17.6, 2.4
    k.box(white, (2 * half, up + 6, 37), (0, -6, 1.5))
    k.poly(floor, (-half + 1, up + 0.03, -16.5), (half - 1, up + 0.03, -16.5), (half - 1, up + 0.03, 19.5), (-half + 1, up + 0.03, 19.5))
    n = 54
    curve = [(1.5 + w * math.cos(math.pi * i / 10), 17.0 * math.sin(math.pi * i / 10) ** 0.82) for i in range(11)]
    for i in range(n + 1):
        x = -half + 2 + (2 * half - 4) * i / n
        bar(k, white, [(x, up + y, z) for z, y in curve], [0.34 if 0 < j < 10 else 0.5 for j in range(11)], 4)
    for i in range(n):
        x = -half + 2 + (2 * half - 4) * (i + 0.5) / n
        bar(k, white, [(x, up + y, z) for z, y in curve[2:9]], 0.14, 3)
    for z, y in curve[1:10]:
        bar(k, white, [(-half + 2, up + y, z), (half - 2, up + y, z)], 0.13, 3)
    # the fins on the pool's side, each a slice of blue between white edges
    for i in range(n):
        x = -half + 3 + (2 * half - 6) * i / (n - 1)
        a = [(-6.0, -20.6), (0.2, -20.4), (up + 1.2, -18.0)]
        for d in (-0.35, 0.35):
            k.poly(blue if d > 0 else white, *[(x + d, y, z) for y, z in a], (x + d, up + 1.2, -17), (x + d, -6, -17))
        k.grid(white, [[(x - 0.35, y, z), (x + 0.35, y, z)] for y, z in a + [(up + 1.2, -17)]], angle=30)
    for z in (-16.8, 19.8):
        k.box(white, (2 * half, 0.9, 0.5), (0, up, z))
    # palms and beds under the arches
    for i in range(34):
        x, z = -half + 8 + (2 * half - 16) * (i + 0.5) / 34 + rnd.uniform(-1.5, 1.5), (-11, 0, 11)[i % 3] + rnd.uniform(-2, 2)
        tall = rnd.uniform(5.5, 9.5) - abs(z) * 0.12
        bar(k, trunk, [(x, up, z), (x + rnd.uniform(-0.5, 0.5), up + tall, z + rnd.uniform(-0.5, 0.5))], [0.24, 0.17], 5)
        a0 = rnd.uniform(0, TAU)
        for j in range(9):
            a, r = a0 + TAU * j / 9, rnd.uniform(2.2, 2.9)
            c, s = math.cos(a), math.sin(a)
            y = up + tall
            k.grid(leaf, [[(x + c * r * u - s * v, y + h, z + s * r * u + c * v) for v in (-b, b)] for u, h, b in ((0, 0, 0.12), (0.45, 0.8, 0.42), (0.8, 0.45, 0.34), (1.05, -0.5, 0.05))], angle=60)
    for i in range(40):
        x, z = rnd.uniform(-half + 5, half - 5), rnd.choice((-14, 16.4, -5.5, 5.5)) + rnd.uniform(-1, 1)
        k.ball(leaf, rnd.uniform(0.9, 1.7), (x, up + 0.4, z), (1.5, 0.75, 1), 7, 4)
    return k.node("umbracle", 5.0, 0.55, 10)


# ------------------------------------------------------------------------ the Agora
def agora():
    # A tall almond 104 m long ( x ), 66 wide and 72 high: blue to its shoulder, glass between white ribs above, a comb of white along its back.
    k = Kit()
    white, shade, glass, dark = base()
    blue, sea = mat("va_blue", 0x2A3390, 0.32, 0.15), mat("va_sea", 0x35707C, 0.16, 0.4)
    wide = lambda x: 32.5 * (1 - min(1, (x / 52.5) ** 2)) ** 0.72  # noqa: E731
    high = lambda x: 71 * (1 - min(1, (x / 55) ** 2)) ** 0.52  # noqa: E731
    P = lambda x, t, e, q=1.0: (x, high(x) * math.sin(t * RAD) * q, e * wide(x) * math.cos(t * RAD) * q)  # noqa: E731
    xs = eased(-52, 52, 34)
    for e in (-1, 1):
        # the blue shoulders come up higher towards both ends, in points
        mid = {x: 26 + 38 * (abs(x) / 52) ** 1.7 for x in xs}
        k.grid(blue, [[P(x, mid[x] * j / 4, e) for x in xs] for j in range(5)], angle=60)
        k.grid(sea, [[P(x, mix(mid[x], 90, j / 7), e, 0.985) for x in xs] for j in range(8)], angle=60)
        for i, x in enumerate(xs[1:-1]):
            bar(k, white, [P(x, 0, e, 1.0), P(x, mid[x] * 0.5, e, 1.012), P(x, mid[x], e, 1.012)], 0.24, 3)
            bar(k, white, [P(x, mix(mid[x], 90, j / 5), e, 1.004) for j in range(6)], 0.2, 3)
        for j in (1, 2, 3, 4, 5, 6):
            bar(k, shade, [P(x, mix(mid[x], 90, j / 7), e, 0.995) for x in xs[2:-2:2]], 0.16, 3)
        bar(k, white, [P(x, mid[x], e, 1.01) for x in xs], 0.55)
        bar(k, white, [P(x, 0.4, e, 1.0) for x in xs], 0.7)
    for i, x in enumerate(xs[3:-3]):
        y = high(x)
        for e in (-1, 1):
            k.poly(white, (x - 0.7, y - 1, 0), (x + 0.7, y - 1, 0), (x, y + 4.6, e * 5.2))
    bar(k, white, [(x, high(x), 0) for x in xs], 0.9)
    for e in (-1, 1):
        for d in (-1, 1):
            bar(k, white, [(e * 49, 8, d * 2.5), (e * 57, 0, d * 5), (e * 58, -2, d * 5)], [0.8, 1.1, 1.2])
    ring = [(x, -wide(x)) for x in xs] + [(x, wide(x)) for x in xs[::-1][1:-1]]
    k.grid(shade, [[(x * s, y, z * s) for x, z in ring] for s, y in ((1.08, -3), (1.08, 0.3), (0.95, 0.32))], True, 30)
    return k.node("agora", 8.0, 0.5, 12)


# ------------------------------------------------------------------------ the Assut de l'Or bridge
def assut_or():
    # Its mast ( at 0, 0 ) leans back from the road it holds, 125 m up; the road goes off along +x under 29 cables.
    k = Kit()
    white, shade, glass, dark = base()
    mast = [(5.5, -2), (3.2, 12), (0.2, 28), (-3.4, 46), (-7.4, 64), (-11.6, 82), (-15.6, 100), (-18.0, 113), (-18.6, 121), (-17.4, 125)]
    size = [3.3, 3.1, 2.9, 2.7, 2.5, 2.2, 1.9, 1.6, 1.2, 0.5]
    rows = []
    for (x, y), r in zip(mast, size):
        rows.append([(x + math.cos(a) * r * 1.25, y, math.sin(a) * r * 0.62) for a in [TAU * (j + 0.5) / 8 for j in range(8)]])
    k.grid(white, rows, True, 50, True)
    n = 29
    up = lambda y: at([(b, a) for a, b in mast], y)  # noqa: E731
    for i in range(n):
        y = mix(40, 119, (i / (n - 1)) ** 0.9)
        x = mix(30, 172, i / (n - 1))
        bar(k, shade, [(up(y) + 1.2, y, 0), (x, 1.6, 0)], 0.1, 3)
    for z in (-1.1, 1.1):
        for y in (113, 117, 121):
            bar(k, shade, [(-18.4, y, z), (-22 - (y - 113) * 0.3, 0, z * 1.4)], 0.16, 4)
    k.box(white, (7, 3, 4.2), (-22, -1.8, 0))
    # the spine the cables hold, between its two roads
    k.box(white, (176, 1.6, 1.6), (88, 0, 0))
    return k.node("assut-or", 6.0, 0.6, 10)


# ------------------------------------------------------------------------ the Serranos gate
def serranos():
    # Two towers, five sides of eight each, that face ( -z ) out over the old river bed; the gate and its tracery between.
    k = Kit()
    stone, trim = mat("sr_stone", 0xC6A97F, 0.95), mat("sr_trim", 0xD6BD97, 0.92)
    worn, dark = mat("sr_worn", 0xB0936B, 0.97), mat("sr_dark", 0x2E261F, 0.95)
    door, pole = mat("sr_door", 0x5B4028, 0.85), mat("sr_pole", 0x8E8E8A, 0.5, 0.4)
    red, yellow = mat("sr_red", 0xC8352B, 0.8), mat("sr_yellow", 0xF0B62E, 0.8)
    TOP, WALK = 33.0, 24.0
    for cx in (-18.5, 18.5):
        c = (cx, -4.0)
        R = 10.4
        corners = [(c[0] + R * math.cos(a), c[1] + R * math.sin(a)) for a in [TAU * (j + 0.5) / 8 for j in range(8)]]
        for j in range(8):
            a, b = corners[j], corners[(j + 1) % 8]
            m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            q = math.atan2(m[1] - c[1], m[0] - c[0])
            h = math.dist(a, b) / 2
            F = facing(m[0], m[1], math.cos(q), math.sin(q))
            if math.sin(q) > 0.9:
                # its back is open: vaulted rooms one over the other, as the city wanted it
                for y0, y1 in ((0, 11), (11, 22), (22, TOP)):
                    k.arch(stone, F, -h, h, y0, y1, 0, h * 0.66, y1 - 5.6, y0 + 0.6, 1.4, 9, (0.4, 0.2), dark, rise=1.15)
                continue
            # a battered foot, a string course, the wall
            k.grid(worn, [[F(-h - 0.7, 0, 1.6), F(h + 0.7, 0, 1.6)], [F(-h, 5.4, 0), F(h, 5.4, 0)]], angle=20)
            wall(k, stone, F, -h, h, 5.4, TOP - 1.6, 0, 3)
            ledge(k, trim, F, -h - 0.2, h + 0.2, 5.4, 0.45, 0, 0.4)
            ledge(k, trim, F, -h - 0.2, h + 0.2, 14.6, 0.45, 0, 0.4)
            for y in (9.5, 18.4):
                k.box(dark, (0.35, 1.9, 0.1), (0, y, 0.02), F)
            # the walk held out on corbels round it, at two thirds of its height
            if math.sin(q) < 0.8:
                g = h + 0.75
                for s in spread(-h, h, 1.55):
                    k.grid(trim, [[F(s - 0.4, WALK - 2.6, 0), F(s + 0.4, WALK - 2.6, 0)], [F(s - 0.4, WALK - 1.2, 1.5), F(s + 0.4, WALK - 1.2, 1.5)], [F(s - 0.4, WALK, 1.8), F(s + 0.4, WALK, 1.8)]], angle=20)
                    for t in (-0.4, 0.4):
                        k.poly(trim, F(s + t, WALK - 2.6, 0), F(s + t, WALK - 1.2, 1.5), F(s + t, WALK, 1.8), F(s + t, WALK, 0))
                k.grid(stone, [[F(-h, WALK, 0), F(h, WALK, 0)], [F(-g, WALK, 1.9), F(g, WALK, 1.9)], [F(-g, WALK + 1.5, 1.9), F(g, WALK + 1.5, 1.9)], [F(-g + 0.25, WALK + 1.5, 1.4), F(g - 0.25, WALK + 1.5, 1.4)], [F(-g + 0.25, WALK + 0.2, 1.4), F(g - 0.25, WALK + 0.2, 1.4)], [F(-h, WALK + 0.2, 0), F(h, WALK + 0.2, 0)]], angle=20)
                for s in spread(-g, g, 2.1):
                    k.box(stone, (1.05, 1.3, 0.5), (s, WALK + 1.5, 1.65), F)
            for s in spread(-h, h, 2.0):
                k.box(stone, (1.1, 1.5, 0.7), (s, TOP - 0.1, -0.35), F)
            ledge(k, trim, F, -h, h, TOP - 1.7, 0.3, 0, 0.25)
            k.grid(stone, [[F(-h, TOP - 1.6, 0), F(h, TOP - 1.6, 0)], [F(-h, TOP - 0.1, 0), F(h, TOP - 0.1, 0)], [F(-h, TOP - 0.1, -0.7), F(h, TOP - 0.1, -0.7)]], angle=20)
        k.poly(worn, *[(x, TOP - 1.5, z) for x, z in corners])
        k.grid(worn, [[(c[0] + (x - c[0]) * 0.93, y, c[1] + (z - c[1]) * 0.93) for x, z in corners] for y in (TOP - 1.5, TOP - 0.1)], True, 20)
    # --- between them: the gate, a blind arcade of tracery over it, its own corbelled walk
    F = facing(0, -6.2, 0, -1)
    h = 9.2
    k.arch(stone, F, -h, h, 0, 12.4, 0, 2.7, 4.2, 0, 3.0, 12, (0.9, 0.3), door)
    k.arch(trim, F, -3.9, 3.9, 0, 8.4, 0, 2.7, 4.2, 0, 0.6, 12, (0.5, 0.45), None)
    wall(k, stone, F, -h, h, 12.4, 25, 0, 3)
    ledge(k, trim, F, -h, h, 11.6, 0.5, 0, 0.5)
    for s in spread(-h, h, 1.42):
        k.arch(trim, off_(F, 0.3), s - 0.71, s + 0.71, 12.4, 18.2, s, 0.45, 16.4, 12.6, 0.28, 6, None, worn, rise=1.5)
    ledge(k, trim, F, -h, h, 18.2, 0.5, 0, 0.6)
    for s in spread(-h, h, 1.5):
        k.box(trim, (0.55, 1.5, 1.3), (s, 20.0, 0.6), F)
    k.box(stone, (2 * h, 1.9, 0.5), (0, 21.5, 1.3), F)
    k.box(stone, (2 * h, 0.4, 1.6), (0, 21.3, 0.7), F)
    for s in spread(-h, h, 2.0):
        k.box(stone, (1.05, 1.2, 0.5), (s, 23.4, 1.3), F)
        k.box(stone, (1.05, 1.3, 0.6), (s, 25, -0.3), F)
    B = facing(0, 3.6, 0, 1)
    k.arch(stone, B, -h, h, 0, 11, 0, 2.7, 4.6, 0, 3.0, 12, (0.5, 0.3), dark)
    k.arch(stone, B, -h, h, 11, 25, 0, 4.4, 17, 11.8, 5.0, 12, (0.5, 0.3), dark, rise=1.1)
    k.poly(worn, (-h, 25, -6.2), (h, 25, -6.2), (h, 25, 3.6), (-h, 25, 3.6))
    # the stairs up the back, and the city's flag
    for i in range(12):
        k.box(stone, (1.0, 0.75 * (i + 1), 4.6), (-7.0 + i * 1.0 - 4, 0, 8.4))
    k.pipe(pole, [(-10, TOP - 1, -5), (-10, TOP + 8, -5)], 0.09, 6)
    for i in range(5):
        k.grid(red if i % 2 else yellow, [[(-10 + u * 3.6, TOP + 5.6 + (i + v) * 0.44 + 0.18 * math.sin(u * 5), -5 + 0.3 * math.sin(u * 6)) for u in (0, 0.25, 0.5, 0.75, 1)] for v in (0, 1)], angle=60)
    return k.node("serranos", 5.0, 0.45, 14)


def off_(F, d):
    return lambda s, y, q=0.0: F(s, y, q + d)


BUILD = {"hemisferic": hemisferic, "palau-arts": palau_arts, "museu-ciencies": museu_ciencies, "umbracle": umbracle, "agora": agora, "assut-or": assut_or, "serranos": serranos}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

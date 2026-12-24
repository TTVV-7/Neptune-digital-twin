"""More of New York's best-known buildings for City Drive (new-york.py makes them): the Guggenheim, Lincoln Center and the like.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND, bronze, horse, limbs, person, plume, pool, put, ring, spray, water  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, clamp, ease, mix  # noqa: E402
from paris import disc, facing, pinnacle, rail, rose, statue, temple_front  # noqa: E402
from vancouver import oblong, wall  # noqa: E402

g = GROUND
RECT = lambda x0, x1, z0, z1: [(x1, z0), (x1, z1), (x0, z1), (x0, z0)]  # noqa: E731  (the way round that Kit.band's mouldings stand out from)


def walls(k, m, pts, y0, y1, roof=None, wide=14.0, high=9.0):
    """A plain block on an outline, its walls cut into pieces small enough for the shade in its corners to stay there."""
    line = []
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]
        n = max(1, math.ceil(math.dist(p, q) / wide))
        line += [(mix(p[0], q[0], j / n), mix(p[1], q[1], j / n)) for j in range(n)]
    n = max(1, math.ceil((y1 - y0) / high))
    k.grid(m, [[(x, mix(y0, y1, i / n), z) for x, z in line] for i in range(n + 1)], True, 20)
    k.poly(roof or m, *[(x, y1, z) for x, z in pts])


def guggenheim():
    # The Guggenheim, its front to Fifth Avenue: the great white coil widening as it climbs, dark slots of window between its
    # turns, the long parapet along the avenue, the smaller round wing at the north end, and the limestone slab behind.
    k = Kit()
    white, shade, dark = mat("gg_white", 0xE6E1D5, 0.8), mat("gg_shade", 0xC9C4B8, 0.85), mat("gg_glass", 0x252B30, 0.2, 0.3)
    slab, line, sky, pave = mat("gg_slab", 0xC9BEA8, 0.88), mat("gg_line", 0xB1A68F, 0.9), mat("gg_sky", 0x9FB8C4, 0.15, 0.3), mat("gg_pave", 0xA9A69D, 0.92)
    cx, cz = -8.5, -7.5
    # The parapet along the avenue: a smooth line round the coil's foot, then straight on to the north corner.
    run = [(-16, -26.0), (-9, -26.0), (-1.5, -24.6), (5, -21.4), (9.2, -16.6), (11, -11), (11.2, -5), (10.0, 0.5), (8.4, 4.5), (7.6, 9), (7.4, 16), (7.4, 26), (7.0, 31), (5.0, 34.2), (1, 35.4), (-10, 35.4)]
    fine = []
    for i in range(len(run) - 1):
        a, b, c, d = run[max(0, i - 1)], run[i], run[i + 1], run[min(len(run) - 1, i + 2)]
        for j in range(4):
            u = j / 4
            fine.append(tuple(0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3) for p, q, r, s in zip(a, b, c, d)))
    fine.append(run[-1])
    n = len(fine)
    # (How high its two edges are: the north end steps up round the smaller wing.)
    low = lambda i: g + 4.3 - 0.5 * ease((i / n - 0.55) / 0.2)  # noqa: E731
    top = lambda i: g + 9.3 + 0.9 * ease((i / n - 0.62) / 0.12)  # noqa: E731

    def inset(o):
        out = []
        for i, (x, z) in enumerate(fine):
            p, q = fine[max(0, i - 1)], fine[min(n - 1, i + 1)]
            w = math.dist(p, q)
            out.append((x - (q[1] - p[1]) / w * o, z + (q[0] - p[0]) / w * o))
        return out
    edge, back, deep = fine, inset(0.5), inset(5.2)
    k.grid(white, [[(x, low(i), z) for i, (x, z) in enumerate(deep)], [(x, low(i), z) for i, (x, z) in enumerate(edge)], [(x, top(i), z) for i, (x, z) in enumerate(edge)], [(x, top(i), z) for i, (x, z) in enumerate(back)], [(x, g + 8.4, z) for x, z in back]], angle=24)
    k.poly(shade, *[(x, g + 8.4, z) for x, z in back], (-20, g + 8.4, 35), (-20, g + 8.4, -26))
    # Under it, set well back: glass and plain wall, doors in the middle.
    k.grid(shade, [[(x, y, z) for x, z in deep] for y in (-1.5, g + 4.4)], angle=30)
    for i in range(8, n - 6, 3):
        (x0, z0), (x1, z1) = deep[i], deep[i + 2]
        F, h = wall((x0, z0), (x1, z1), (-15, 5))
        k.box(dark, (2 * h * 0.9, 3.1, 0.12), (0, g + 0.2, 0.05), F)
    k.grid(white, [[(x, y, z) for x, z in inset(1.6)[:30]] for y in (-1.5, g + 1.1)] + [[(x, g + 1.1, z) for x, z in inset(2.0)[:30]]], angle=30)
    # The coil: one band climbing four times round, each turn wider than the last, the slot of glass under it set back.
    turns, per, pitch, tall = 3.9, 48, 4.55, 3.15
    steps = round(turns * per)
    a0 = math.radians(150)
    rows = [[] for _ in range(6)]
    glass_ = [[], []]
    for i in range(steps + 1):
        t = i / per
        a = a0 + TAU * t
        r = 14.4 + 1.18 * t
        y = g + 9.4 + pitch * min(t, 3.12) + (0.25 * pitch * ease((t - 3.12) / 0.8) if t > 3.12 else 0)
        c, s = math.cos(a), math.sin(a)
        at = lambda q, h: (cx + c * q, h, cz + s * q)  # noqa: E731
        up = tall + 0.55 * ease((t - 2.9) / 0.6)
        for row, (q, h) in zip(rows, ((r - 1.7, y + 0.05), (r - 0.12, y), (r + 0.42, y + up), (r - 0.1, y + up), (r - 0.12, y + up - 0.35), (r - 1.9, y + up - 0.3))):
            row.append(at(q, h))
        for row, h in zip(glass_, (y - 1.9, y + 0.6)):
            row.append(at(r - 1.75, h))
    k.grid(white, rows, angle=30)
    k.grid(dark, glass_, angle=60)
    k.turned(shade, [(13.0, g + 8.4), (13.0, g + 12)], 40, (cx, 0, cz))
    ry = g + 9.4 + pitch * 3.12 + 0.25 * pitch + tall - 0.4
    k.turned(shade, [(17.6, ry), (10.4, ry), (10.2, ry + 0.9), (9.4, ry + 1.0)], 40, (cx, 0, cz))
    k.turned(sky, [(9.4, ry + 1.0), (6.2, ry + 2.3), (2.4, ry + 3.0), (0.01, ry + 3.1)], 12, (cx, 0, cz), angle=20)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(white, [(cx + math.cos(a) * r, y, cz + math.sin(a) * r) for r, y in ((9.4, ry + 1.05), (6.2, ry + 2.36), (2.4, ry + 3.06))], 0.13, 4, caps=False)
    # The block of stairs between the coil and the small wing, its corners cut.
    core = [(-9, 8.2), (-6.4, 10.4), (-6.4, 15.0), (-9, 17.2), (-15.5, 17.2), (-18, 15), (-18, 10.4), (-15.5, 8.2)]
    walls(k, white, core, g + 8, g + 31.2, shade)
    # The small wing: an angled white tray, a ring of windows with arched heads, and a dark-edged disc for a roof.
    mx, mz = -4.6, 23.6
    tray = [(mx + math.cos(a) * r, mz + math.sin(a) * r) for a, r in [(math.radians(d), q) for d, q in ((-100, 10.2), (-62, 11.2), (-30, 11.6), (0, 11.2), (30, 11.6), (62, 11.2), (100, 10.2), (150, 9.6), (-150, 9.6))]]
    small = lambda q, h: [(mx + (x - mx) * q, h, mz + (z - mz) * q) for x, z in tray]  # noqa: E731
    k.grid(white, [small(0.86, g + 12.2), small(1.0, g + 12.0), small(1.03, g + 14.6), small(0.98, g + 14.6), small(0.98, g + 14.0)], True, 24)
    k.poly(shade, *small(0.98, g + 14.0))
    k.turned(dark, [(8.8, g + 8.4), (8.8, g + 12.3)], 32, (mx, 0, mz))
    k.turned(dark, [(8.3, g + 14), (8.3, g + 17.2)], 32, (mx, 0, mz))
    for y, r, m in ((g + 9.4, 8.95, 28), (g + 14.0, 8.45, 28)):
        for i in range(m):
            a = TAU * i / m
            k.box(white, (0.3, 2.9, 0.25), (0, y, 0), Frame((mx + math.cos(a) * r, 0, mz + math.sin(a) * r), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a))))
    k.turned(white, [(8.2, g + 16.9), (10.4, g + 17.0), (10.4, g + 17.35)], 40, (mx, 0, mz))
    k.turned(dark, [(10.45, g + 17.35), (10.45, g + 17.95), (9.7, g + 18.0)], 40, (mx, 0, mz))
    k.turned(shade, [(9.7, g + 18.0), (4.0, g + 18.6), (0.01, g + 18.8)], 40, (mx, 0, mz))
    # The slab behind: limestone laid in a grid, a few rows of slits.
    x0, x1, z0, z1, h = -28.5, -16.5, 4.5, 35.2, g + 41.5
    for (ax, az), half, far, bays in (((1, 0), (z1 - z0) / 2, x1, 10), ((0, 1), (x1 - x0) / 2, z1, 4), ((0, -1), (x1 - x0) / 2, -z0, 4), ((-1, 0), (z1 - z0) / 2, -x0, 10)):
        F = facing(far * ax if ax else (x0 + x1) / 2, far * az if az else (z0 + z1) / 2, ax, az)
        k.poly(slab, F(-half, -1.5), F(half, -1.5), F(half, h), F(-half, h))
        for i in range(1, bays):
            k.box(line, (0.12, h - 10, 0.08), (mix(-half, half, i / bays), g + 9.6, 0.02), F)
        for i in range(11):
            k.box(line, (2 * half, 0.12, 0.08), (0, g + 9.6 + i * 3.1, 0.02), F)
        for i in range(8):
            for s0, s1 in ((-0.92, -0.62),) if ax else ((-0.6, 0.6),):
                k.box(dark, ((s1 - s0) * half, 0.75, 0.1), ((s0 + s1) / 2 * half, g + 12.2 + i * 3.1, 0.02), F)
    k.poly(shade, *[(x, h, z) for x, z in oblong(x0, x1, z0, z1)])
    k.box(slab, (6, 3.4, 12), (-22, h, 20))
    k.poly(shade, *[(x, g + 8.4, z) for x, z in oblong(-28, -16, -26, 6)])
    k.poly(shade, (-28, -1.5, -26), (-16, -1.5, -26), (-16, g + 8.4, -26), (-28, g + 8.4, -26))
    k.poly(pave, *[(x, g + 0.05, z) for x, z in edge], (-14, g + 0.05, 35), (-14, g + 0.05, -26))
    return k.node("guggenheim", 7.0, 0.5, 14, True, True)


def lincoln_center():
    # Lincoln Center from Columbus Avenue: the Metropolitan Opera's five tall arches at the back of the plaza, the ballet's
    # theatre on the left, the concert hall and its ring of slender piers on the right, and the fountain between them.
    k = Kit()
    stone, trim, glass_, frame = mat("lc_travertine", 0xDDD5C4, 0.82), mat("lc_trim", 0xE9E3D6, 0.78), mat("lc_glass", 0x35302A, 0.16, 0.25), mat("lc_frame", 0xCDBE9C, 0.5, 0.2)
    roof, black, wet, foam = mat("lc_roof", 0x9C998F, 0.92), mat("lc_black", 0x1D1F21, 0.25, 0.2), water(), spray()
    red, yellow, blue, carpet = mat("lc_red", 0xB4322A, 0.8), mat("lc_yellow", 0xE0A93A, 0.8), mat("lc_blue", 0x3F5F9A, 0.8), mat("lc_carpet", 0x8E1F26, 0.85)
    pave, light = mat("lc_pave", 0x77746E, 0.92), mat("lc_line", 0xC9C2B2, 0.9)
    rnd = random.Random(5)
    # The opera house.
    F, half, H = Frame((-38, 0, 14.5), (0, 1), (1, 0)), 26.5, g + 29.4
    bay = 10.3
    for i in range(5):
        m = (i - 2) * bay
        k.arch(trim, F, m - bay / 2, m + bay / 2, -1.5, H, m, 4.62, g + 23.2, -1.5, 6.0, 18, None, glass_)
        G = Frame((-43.6, 0, 14.5), (0, 1), (1, 0))
        # Bronze bars set as a pattern of odd panes, the balconies behind them, a great painting each end.
        cols = [-4.6, -3.1, -1.4, 0.3, 1.9, 3.3, 4.6]
        for s in cols:
            k.box(frame, (0.13, 27.4 - 0.5 * s * s / 2.2, 0.16), (m + s, g, 0.0), G)
        for a, b in zip(cols, cols[1:]):
            y = g + 1.6 + rnd.random() * 2
            while y < g + 24.5:
                k.box(frame, (b - a, 0.13, 0.14), (m + (a + b) / 2, y, 0.0), G)
                y += 1.6 + rnd.random() * 3.0
        for y in (g + 5.6, g + 11.0):
            k.box(trim, (9.2, 0.9, 0.5), (m, y, -0.3), G)
            k.box(carpet, (9.2, 0.5, 0.4), (m, y + 1.0, -0.35), G)
        if abs(i - 2) == 2:
            base, marks = (red, (yellow, blue, trim)) if i == 0 else (yellow, (red, blue, trim))
            k.poly(base, G(m - 4.3, g + 13.4, -0.25), G(m + 4.3, g + 13.4, -0.25), G(m + 4.3, g + 23.6, -0.25), G(m, g + 27, -0.25), G(m - 4.3, g + 23.6, -0.25))
            for j in range(16):
                r, s, y = 0.35 + rnd.random() * 0.95, m - 3.2 + rnd.random() * 6.4, g + 14.6 + rnd.random() * 9
                q = rnd.random() * 0.8 + 0.5
                k.poly(marks[j % 3], *[G(s + math.cos(TAU * v / 9 + q) * r * q, y + math.sin(TAU * v / 9) * r / q, -0.2 + j * 0.006) for v in range(9)])
    for e in (-1, 1):
        k.box(trim, (half - 2.5 * bay, H + 1.5, 6.0), (e * (half + 2.5 * bay) / 2, -1.5, -3.0), F)
    k.box(trim, (51.5, 0.8, 2.2), (0, g + 5.0, -3.6), F)
    k.box(roof, (6.2, 0.3, 2 * half), (-41, H, 14.5))
    k.cornice(trim, F, -half, half, [(0, H - 0.2), (0.12, H), (0.12, H + 0.9), (-0.6, H + 0.9), (-0.6, H)])
    for z, out in ((-12.0, -1), (41.0, 1)):
        S = facing(-79.5, z, 0, out)
        k.poly(glass_, S(-35.5, -1.5, -1.2), S(35.5, -1.5, -1.2), S(35.5, H, -1.2), S(-35.5, H, -1.2))
        for i in range(27):
            k.box(trim, (0.62, H + 1.5, 1.3), (mix(-35.2, 35.2, i / 26), -1.5, -0.65), S)
        for y in (g + 5.4, g + 11.2, g + 17, g + 22.8, H - 0.9):
            k.box(stone, (71, 0.9, 0.5), (0, y, -1.0), S)
        k.box(trim, (71, 1.6, 1.4), (0, H - 0.7, -0.7), S)
    walls(k, stone, RECT(-176, -115, -12, 50), -1.5, g + 24.0, roof)
    k.poly(roof, *[(x, H, z) for x, z in oblong(-115, -44, -12, 41)])
    k.poly(stone, *[(-115, y, z) for y, z in ((g + 20, -12), (g + 20, 41), (H, 41), (H, -12))])
    walls(k, stone, RECT(-150, -98, -5, 35), g + 20, g + 37.8, roof)
    k.band(trim, RECT(-150, -98, -5, 35), [(0, g + 37), (0.2, g + 37), (0.2, g + 38.6), (-0.5, g + 38.6), (-0.5, g + 37.8)])

    # The ballet's theatre: a plain wall with the doors in it, a terrace over them, pairs of thin columns, glass behind, a heavy top.
    K, w, Kh = facing(18.5, 40, 0, -1), 29.5, g + 31.4
    k.poly(stone, K(-w, -1.5, -0.6), K(w, -1.5, -0.6), K(w, g + 7.0, -0.6), K(-w, g + 7.0, -0.6))
    for i in range(7):
        k.box(glass_, (5.2, 4.6, 0.2), (mix(-24.6, 24.6, i / 6), g + 0.1, -0.55), K)
        for q in (-1.3, 0, 1.3):
            k.box(frame, (0.14, 4.6, 0.12), (mix(-24.6, 24.6, i / 6) + q, g + 0.1, -0.4), K)
    k.box(trim, (2 * w, 1.0, 6.4), (0, g + 6.6, -2.6), K)
    rail(k, frame, K, -w, w, g + 7.6, 1.1, 0.3, 1.6)
    k.poly(glass_, K(-w, g + 7.6, -5.6), K(w, g + 7.6, -5.6), K(w, g + 26.4, -5.6), K(-w, g + 26.4, -5.6))
    for i in range(31):
        k.box(frame, (0.16, 18.8, 0.3), (mix(-w, w, i / 30), g + 7.6, -5.4), K)
    for y in (g + 11.5, g + 15.4, g + 19.3):
        k.box(trim, (2 * w, 0.8, 0.5), (0, y, -5.4), K)
    for i in range(5):
        s = mix(-23.6, 23.6, i / 4)
        for q in (-1.05, 1.05):
            k.box(trim, (0.95, 18.9, 1.1), (s + q, g + 7.5, -0.5), K, 0.86)
        k.box(trim, (3.6, 0.7, 1.5), (s, g + 25.7, -0.5), K)
    for e in (-1, 1):
        k.box(stone, (1.6, Kh + 1.5, 6.0), (e * (w - 0.8), -1.5, -3.0), K)
    k.box(stone, (2 * w, Kh - g - 26.3, 6.2), (0, g + 26.3, -3.0), K)
    k.box(trim, (2 * w + 0.5, 0.5, 6.6), (0, Kh - 0.4, -3.0), K)
    walls(k, stone, RECT(-11, 48, 46, 120), -1.5, Kh, roof)
    for z0, z1 in ((46, 120),):
        for x, out in ((-11, -1), (48, 1)):
            S = facing(x, (z0 + z1) / 2, out, 0)
            for i in range(1, 15):
                k.box(trim, (0.25, Kh - g, 0.2), (mix(-37, 37, i / 15), g, 0.0), S)
            for y in (g + 7, g + 26):
                k.box(trim, (74, 0.6, 0.35), (0, y, 0.05), S)

    # The concert hall: tapering piers all round, up into a flat roof; behind them five floors of glass.
    x0, x1, z0, z1, Gh = -11, 48, -91, -11, g + 27.4
    ins = 4.8
    for (ax, az), long, far, n in (((0, 1), 59, z1, 7), ((0, -1), 59, -z0, 7), ((1, 0), 80, x1, 10), ((-1, 0), 80, -x0, 10)):
        S = facing(ax * far if ax else 18.5, az * far if az else -51, ax, az)
        h = long / 2
        k.poly(glass_, S(-h + ins, -1.5, -ins), S(h - ins, -1.5, -ins), S(h - ins, Gh - 2.4, -ins), S(-h + ins, Gh - 2.4, -ins))
        for i in range(n * 3 + 1):
            k.box(frame, (0.16, Gh - g - 2.6, 0.24), (mix(-h + ins, h - ins, i / (n * 3)), g, -ins + 0.12), S)
        for y in (g + 5.4, g + 10.2, g + 15.0, g + 19.8):
            k.box(trim, (long - 2 * ins, 1.1, 0.7), (0, y, -ins + 0.2), S)
            rail(k, frame, S, -h + ins, h - ins, y + 1.1, 1.0, -ins + 0.4, 3.2)
        for i in range(n + 1):
            s = mix(-h + 0.6, h - 0.6, i / n)
            if i < n:
                k.box(trim, (1.35, 14.0, 1.35), (s, -1.5, -0.7), S, 0.62)
                rows = [[S(s + a * q, y, -0.7 + b * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, q in ((12.5, 0.42), (g + 20.5, 0.5), (g + 24.0, 0.95), (Gh - 2.2, 1.7))]
                k.grid(trim, rows, True, 30)
        k.box(trim, (long, 2.4, 1.0), (0, Gh - 2.4, -0.5), S)
    k.poly(trim, *[(x, Gh - 2.3, z) for x, z in oblong(x0, x1, z0, z1)])
    k.poly(roof, *[(x, Gh, z) for x, z in oblong(x0, x1, z0, z1)])
    walls(k, stone, RECT(2, 35, -80, -22), Gh, Gh + 4.5, roof)

    # The plaza: rings and spokes of pale stone in grey, the fountain's black ring in the middle of them.
    fx, fz = 17.0, 14.5
    k.poly(pave, *[(x, g + 0.04, z) for x, z in oblong(-38, 60, -11, 40)])
    for r in (13.5, 19.5, 25.0):
        k.turned(light, [(r - 0.55, g + 0.09), (r + 0.3, g + 0.09)], 60, (fx, 0, fz))
    for i in range(24):
        a = TAU * i / 24
        c, s = math.cos(a), math.sin(a)
        k.poly(light, *[(fx + c * r - s * q, g + 0.08, fz + s * r + c * q) for r, q in ((13.5, -0.3), (25, -0.5), (25, 0.5), (13.5, 0.3))])
    for i in range(6):
        k.box(light, (0.7, 0.05, 51), (-36 + i * 5.2, g + 0.04, 14.5))
        k.box(light, (0.7, 0.05, 51), (43.5 + i * 3.1, g + 0.04, 14.5))
    ring(k, black, [(9.0, g + 0.55), (11.6, g + 0.55), (11.6, g + 0.95), (9.0, g + 0.95)], n=56, at=(fx, 0, fz))
    ring(k, trim, [(9.6, g), (10.6, g), (10.6, g + 0.55), (9.6, g + 0.55)], n=40, at=(fx, 0, fz))
    pool(k, wet, 0, 9.6, g + 0.5, n=40, at=(fx, 0, fz))
    for r, n, tall in ((7.4, 26, 1.6), (4.6, 16, 3.2), (1.9, 8, 6.0)):
        for i in range(n):
            a = TAU * i / n
            plume(k, foam, (fx + math.cos(a) * r, g + 0.5, fz + math.sin(a) * r), tall * (0.85 + 0.3 * rnd.random()), 0.13)
    plume(k, foam, (fx, g + 0.5, fz), 8.5, 0.2)
    return k.node("lincoln-center", 9.0, 0.5, 10, True, True)


def grand_army_arch():
    # The Soldiers' and Sailors' Arch at the head of Prospect Park, 24.4 m each way: granite, a coffered vault, bronze crowds
    # for the army and the navy on its two pedestals, and a chariot with four horses over all.
    k = Kit()
    stone, trim, base, metal = mat("ga_granite", 0xC9C3B5, 0.86), mat("ga_trim", 0xD3CDC0, 0.84), mat("ga_base", 0x8E8B84, 0.85), bronze()
    W, D, half, spring, top = 12.0, 3.75, 5.35, g + 9.9, g + 18.6
    F = facing(D, 0, 1, 0)
    k.arch(stone, F, -W, W, -1.5, top - 1.7, 0, half, spring, -1.5, 2 * D, 22, (1.0, 0.35), None, True, False)
    B = facing(-D, 0, -1, 0)
    k.grid(trim, [[B(-(half + w) * math.cos(math.pi * i / 22), spring + (half + w) * math.sin(math.pi * i / 22), p) for i in range(23)] for w, p in ((0, 0), (0, 0.35), (1.0, 0.35), (1.0, 0))], angle=30)
    k.panels(stone, lambda u, v, d: ((v - 0.5) * 2 * D, spring + math.sin(math.pi * u) * (half - d), -math.cos(math.pi * u) * (half - d)), 13, 6, 0.16, 0.4, trim)
    for e in (-1, 1):
        J = facing(0, e * half, 0, -e)
        k.poly(stone, J(-D, -1.5), J(D, -1.5), J(D, spring), J(-D, spring))
        k.box(metal, (4.2, 4.0, 0.3), (0, g + 2.6, 0.1), J)
        k.box(trim, (5.0, 0.4, 0.5), (0, g + 6.8, 0.1), J)
        k.cornice(trim, J, -D, D, [(0, spring - 0.8), (0.3, spring - 0.6), (0.3, spring - 0.1), (0, spring)], False)
        S = facing(0, e * W, 0, e)
        k.poly(stone, S(-D, -1.5), S(D, -1.5), S(D, top), S(-D, top))
        k.box(trim, (4.2, 7.0, 0.25), (0, g + 9.5, 0), S)
        k.box(base, (2.2, 3.4, 0.3), (0, g + 1.2, 0), S)
        z0, z1 = sorted((e * (half + 0.1), e * (W + 0.35)))
        k.box(base, (2 * D + 0.7, g + 2.4, z1 - z0), (0, -1.5, (z0 + z1) / 2))
    around_ = RECT(-D, D, -W, W)
    k.band(trim, around_, [(0, top - 1.6), (0.25, top - 1.5), (0.25, top - 0.4), (0.9, top + 0.1), (1.05, top + 0.55), (0.1, top + 0.8)])
    for e in (-1, 1):
        k.band(trim, RECT(-D, D, *sorted((e * (half + 1.05), e * W))), [(0, g + 10.0), (0.3, g + 10.15), (0.3, g + 10.6), (0, g + 10.75)])
    # The attic, standing forward over the piers.
    walls(k, stone, RECT(-D + 0.2, D - 0.2, -W + 0.3, W - 0.3), top, g + 23.4, None, 3.0, 1.5)
    for e in (-1, 1):
        k.box(stone, (2 * D + 0.5, 4.8, 5.6), (0, top + 0.1, e * 8.9))
        k.box(trim, (2 * D + 1.3, 0.55, 6.3), (0, g + 23.4, e * 8.9))
        for x in (-1, 1):
            k.box(trim, (0.2, 3.0, 4.0), (x * (D + 0.25), top + 1.2, e * 8.9))
    k.box(trim, (2 * D + 0.6, 0.5, 12.6), (0, g + 23.4, 0))
    for i in range(22):
        s = mix(-W + 0.6, W - 0.6, i / 21)
        for x in (-1, 1):
            k.box(trim, (0.5, 0.5, 0.5), (x * (D + (0.75 if abs(s) > 6 else 0.4)), g + 23.95, s))
    # A winged Fame in relief each side of the arch, reaching in over it with a wreath.
    for T, turn in ((F, 0), (B, math.pi)):
        for e in (-1, 1):
            person(k, trim, T(e * 7.0, g + 12.6, 0.12), turn, 3.9, ((0.1, 0.95, 0.3), (0.1, 0.9, -0.3)), 0, True, 0.8)
            k.ball(trim, 0.45, T(e * 5.6, g + 16.0, 0.25), (1, 1, 1), 8, 5)
    for front, T in ((True, F), (False, B)):
        for e in (-1, 1):
            m = e * 8.75
            k.box(base, (5.6, g + 2.2, 2.5), (m, -1.5, 1.0), T)
            k.box(stone, (4.3, 7.6, 1.6), (m, g + 0.8, 0.7), T)
            for i in range(4):
                k.column(trim, T, m - 1.8 + i * 1.2, 1.75, g + 1.6, g + 8.3, 0.3, 10)
            k.box(trim, (4.9, 0.8, 2.3), (m, g + 8.3, 1.05), T)
            k.box(trim, (5.4, 0.45, 2.8), (m, g + 9.1, 1.2), T)
            if not front:
                continue
            # The crowd on it: figures pressing forward three deep, one with wings over them, their colours and rifles.
            rnd = random.Random(3 + e)
            for i, (s, y, d, tall) in enumerate(((-1.6, 0, 1.9, 2.5), (-0.5, 0, 2.2, 2.7), (0.7, 0, 2.1, 2.6), (1.7, 0, 1.8, 2.5), (-1.1, 1.3, 1.2, 2.5), (0.2, 1.4, 1.3, 2.7), (1.3, 1.3, 1.1, 2.5))):
                P = T(m + s, g + 9.55 + y, d)
                person(k, metal, P, rnd.random() * 0.9 - 0.45, tall, ((0.3, 0.55 + rnd.random() * 0.5, 0.25), (0.28, 0.5 + rnd.random() * 0.3, -0.3)), rnd.random() * 0.14)
            person(k, metal, T(m, g + 12.4, 0.7), 0, 3.2, ((0.4, 1.05, 0.3), (0.2, 0.9, -0.5)), 0, True, 1.1)
            for i in range(5):
                s = m - 1.9 + i * 0.9
                k.pipe(metal, [T(s, g + 11.2, 1.0), T(s + 0.35 * e, g + 15.6 + 0.3 * (i % 2), 0.6)], 0.05, 4)
            k.box(metal, (4.2, 1.6, 1.3), (m, g + 9.5, 0.75), T)
            k.box(metal, (3.4, 3.2, 0.5), (m, g + 10.8, 0.35), T, 0.7)
    # Over the arch: Columbia in her chariot, four horses abreast, and a winged trumpeter leading each pair.
    y = g + 24.0
    k.box(trim, (7.0, 1.0, 9.0), (0, y - 0.4, 0))
    y += 0.6
    k.box(metal, (2.0, 0.25, 1.9), (-1.7, y + 0.8, 0))
    for e in (-1, 1):
        k.box(metal, (1.9, 1.3, 0.14), (-1.7, y + 1.0, e * 0.95), None, 0.8)
        T = facing(-1.9, e * 1.1, 0, e)
        k.grid(metal, [disc(T, r, d, 0, y + 0.85, 16) for r, d in ((0.85, 0), (0.85, 0.16), (0.68, 0.16), (0.68, 0))], True, 30)
        for i in range(4):
            a = math.pi * i / 4
            k.pipe(metal, [T(math.cos(a) * 0.8, y + 0.85 + math.sin(a) * 0.8, 0.08), T(-math.cos(a) * 0.8, y + 0.85 - math.sin(a) * 0.8, 0.08)], 0.05, 4)
        for z in (0.75, 2.2):
            horse(k, metal, (1.3 + (0.35 if z < 1 else 0), y, e * z), e * (z - 0.75) * 0.22, 1.18)
        person(k, metal, (2.0, y, e * 3.9), e * 0.3, 2.9, ((0.55, 0.98, 0.05), (0.4, 0.6, -0.3)), 0.16, True, 1.0)
        k.pipe(metal, [(2.0 + 0.3, y + 2.65, e * 3.95), (2.0 + 2.3, y + 3.5, e * 4.5)], [0.04, 0.16], 7)
    k.box(metal, (0.14, 1.4, 1.9), (-0.75, y + 1.0, 0), None, 0.8)
    person(k, metal, (-1.6, y + 1.05, 0), 0, 3.4, ((0.35, 0.75, 0.3), (0.3, 0.95, -0.35)), 0.05, True)
    k.pipe(metal, [(-0.7, y + 1.0, -1.15), (-0.5, y + 6.4, -1.25)], 0.055, 5)
    k.ball(metal, 0.3, (-0.5, y + 6.5, -1.25), (0.5, 1, 1.4), 8, 6)
    return k.node("grand-army-arch", 6.0, 0.48, 14)


def steps(k, m, F, w, n, rise, tread, y=g, d=0.0, side=None):
    """A flight coming down out of a wall's frame: n steps, the top one level with y + n * rise, ending at d."""
    for i in range(n):
        k.box(m, (w, (i + 1) * rise + 1.5, tread + 0.02), (0, y - 1.5, d + (n - 1 - i + 0.5) * tread), F)


def orders(k, trim, F, s, half, spring, foot, rise, n, deep, back, at=0.0, step=0.55, segs=12):
    """A church door's nested arches, each smaller and further in than the one before; the door's wall at the back."""
    for i in range(n):
        q = half - i * step
        head = lambda r: [(s - r, foot)] + [(s - r * math.cos(math.pi * j / segs), spring + r * rise * math.sin(math.pi * j / segs)) for j in range(segs + 1)] + [(s + r, foot)]  # noqa: E731
        d = at - i * deep
        k.grid(trim, [[F(a, y, d) for a, y in head(q)], [F(a, y, d) for a, y in head(q - step)], [F(a, y, d - deep) for a, y in head(q - step)]], angle=30)
    r = half - n * step
    k.poly(back, *[F(s + a, y, at - n * deep) for a, y in [(-r, foot)] + [(-r * math.cos(math.pi * j / segs), spring + r * rise * math.sin(math.pi * j / segs)) for j in range(segs + 1)] + [(r, foot)]])


def saint_john():
    # The Cathedral of St John the Divine, its front to Amsterdam Avenue: five deep doors, the great rose under its gable, two
    # towers that were never finished (the right one a third taller), a long nave in buttresses, the crossing under the tile
    # dome that was to be there for ten years, and the choir with its ring of chapels.
    k = Kit()
    stone, trim, dark = mat("sj_stone", 0xCBC2AF, 0.92), mat("sj_trim", 0xD9D1C0, 0.9), mat("sj_glass", 0x2B3038, 0.3, 0.2)
    lit, door, lead, tile = mat("sj_rose", 0x3C4A78, 0.35, 0.15), mat("sj_door", 0x6E5130, 0.6, 0.25), mat("sj_lead", 0x6D7274, 0.75, 0.1), mat("sj_tile", 0x857B70, 0.92)
    rough = mat("sj_rough", 0xA99F8E, 0.95)
    X, zc = 90.0, -4.0

    def lancet(F, s, half, y0, spring, y1, s0, s1, foot, deep=0.7, hood=(0.25, 0.2), m=stone):
        k.arch(m, F, s0, s1, y0, y1, s, half, spring, foot, deep, 6, hood, dark, rise=1.6)
        k.box(trim, (0.2, spring + half * 1.2 - foot, 0.25), (s, foot, -deep + 0.15), F)

    F = facing(X, zc, 1, 0)
    base = g + 1.8
    steps(k, trim, F, 52, 6, 0.3, 0.6, g, 0.2)
    # The five bays: tower, side, middle, side, tower.
    for s, w, half, spring in ((0, 9.2, 5.9, 8.2), (-14.0, 4.8, 3.0, 6.4), (14.0, 4.8, 3.0, 6.4), (-24.0, 5.2, 3.0, 6.0), (24.0, 5.2, 3.0, 6.0)):
        s0, s1, y1 = s - w, s + w, g + 23
        n = 5 if s == 0 else 3
        k.arch(stone, F, s0, s1, -1.5, y1, s, half, base + spring, base, 0.6, 12, (0.7, 0.45), None, rise=1.5)
        orders(k, trim, F, s, half, base + spring, base, 1.5, n, 0.8, stone, -0.6, 0.62 if s == 0 else 0.55)
        r = half - n * (0.62 if s == 0 else 0.55)
        for e in (-1, 1):
            k.poly(door, *[F(s + a, y, -0.55 - n * 0.8) for a, y in ((e * 0.18, base), (e * r * 0.94, base), (e * r * 0.94, base + 5.2), (e * 0.18, base + 5.2))])
        # Carved figures standing in the door's sides.
        for e in (-1, 1):
            for i in range(n):
                statue(k, trim, F(s + e * (half - 0.1 - i * (0.62 if s == 0 else 0.55)), base + 1.9, -0.75 - i * 0.8), 2.9)
        # A gable over it.
        a, b = half + 1.0, base + spring + half * 1.5 + (3.4 if s == 0 else 2.0)
        for e in (-1, 1):
            k.add(trim, [F(s + e * a, base + spring + 2.2, 0.7), F(s, b + 1.0, 0.7), F(s, b, 0.7), F(s + e * a, base + spring + 1.2, 0.7), F(s + e * a, base + spring + 2.2, 0), F(s, b + 1.0, 0), F(s, b, 0), F(s + e * a, base + spring + 1.2, 0)], [(0, 1, 2, 3), (0, 1, 5, 4), (3, 2, 6, 7)], 20)
    rose(k, F, trim, lit, 2.1, base + 8.6, -4.55, 12, 20)
    k.box(trim, (5.4, 0.5, 0.4), (0, base + 5.7, -4.45), F)
    k.box(trim, (59, 0.9, 1.4), (0, g + 23, 0.4), F)
    rail(k, trim, F, -29, 29, g + 23.9, 1.4, 0.7, 1.4)
    # Buttresses between the bays, stepping in as they climb, a pinnacle on each.
    for s in (-29.2, -18.9, -9.2, 9.2, 18.9, 29.2):
        tall = 47 if abs(s) < 10 else 40
        for y0, y1, w, d in ((-1.5, 15, 2.5, 3.4), (15, 28, 2.2, 2.7), (28, tall, 1.9, 2.0)):
            k.box(stone, (w, y1 - y0, d), (s, y0, d / 2 - 0.6), F, 0.96)
            k.box(trim, (w + 0.3, 0.5, d + 0.3), (s, y1 - 0.3, d / 2 - 0.6), F)
            k.arch(trim, facing(X + d - 0.6 + 0.02, zc - s, 1, 0), -w * 0.42, w * 0.42, y0 + 2.4, y1 - 1.0, 0, w * 0.27, y1 - 3.0, y0 + 3.0, 0.3, 6, None, stone, rise=1.5)
        pinnacle(k, trim, F, s, tall, 0.6, 1.5, 8.5 if abs(s) < 10 else 6)
    # Over the doors: the great rose under its gable, tall windows either side of it, a row of niches between.
    k.poly(stone, F(-9.2, g + 23), F(9.2, g + 23), F(9.2, g + 46), F(0, g + 55.5), F(-9.2, g + 46))
    rose(k, F, trim, lit, 6.3, g + 34.8, 0.1, 24, 36)
    k.arch(trim, F, -8.2, 8.2, g + 27.5, g + 43.6, 0, 7.4, g + 35.2, g + 27.6, 0.3, 16, None, None, inside=False)
    for i in range(9):
        s = (i - 4) * 1.9
        k.column(trim, F, s - 0.95, 0.5, g + 24.2, g + 27.0, 0.13, 5, False)
        statue(k, trim, F(s, g + 24.1, 0.35), 2.6)
    k.column(trim, F, 8.6, 0.5, g + 24.2, g + 27.0, 0.13, 5, False)
    k.box(trim, (18.0, 0.6, 1.0), (0, g + 27.0, 0.4), F)
    for e in (-1, 1):
        k.add(trim, [F(e * 9.9, g + 45.4, 0.8), F(0, g + 56.8, 0.8), F(0, g + 55.4, 0.8), F(e * 9.9, g + 44.0, 0.8), F(e * 9.9, g + 45.4, -1), F(0, g + 56.8, -1), F(0, g + 55.4, 0), F(e * 9.9, g + 44, 0)], [(0, 1, 2, 3), (0, 1, 5, 4), (3, 2, 6, 7)], 20)
    k.box(trim, (0.5, 3.6, 0.5), (0, g + 56.4, 0), F)
    k.box(trim, (2.0, 0.5, 0.5), (0, g + 58.2, 0), F)
    for s in (-14, 14):
        for q in (-2.1, 2.1):
            lancet(F, s + q, 1.25, g + 23, g + 32, g + 41, s + min(0, q * 2.3), s + max(0, q * 2.3), g + 25.4, 0.8)
        rail(k, trim, F, s - 4.6, s + 4.6, g + 41, 1.4, 0.2, 1.2)
    # The towers: the north one stops at the parapet, the south one (on the right) goes up another stage.
    for e, top in ((1, g + 43), (-1, g + 60)):
        z, half = zc + e * 24.3, 5.6
        cx = X - half
        for ax, az in ((1, 0), (0, 1), (0, -1), (-1, 0)):
            G = facing(cx + ax * half, z + az * half, ax, az)
            if ax != 1:
                k.poly(stone, G(-half, -1.5), G(half, -1.5), G(half, g + 23), G(-half, g + 23))
            y = g + 23
            for s in (-2.45, 2.45):
                lancet(G, s, 1.25, y, g + 33.5, g + 42, min(0, s * half / 2.45), max(0, s * half / 2.45), g + 25.6, 1.0)
            k.box(trim, (2 * half + 0.8, 0.8, 0.8), (0, g + 41.6, 0.2), G)
            if e < 0:
                for s in (-2.45, 2.45):
                    lancet(G, s, 1.35, g + 42, g + 53, g + 60, min(0, s * half / 2.45), max(0, s * half / 2.45), g + 44, 1.2)
            for s in (-half, half):
                if ax != 1:
                    k.box(stone, (2.0, top + 1.5, 1.8), (s * 0.94, -1.5, 0.3), G, 0.92)
                elif top > g + 45:
                    k.box(stone, (1.9, top - g - 39, 1.6), (s * 0.94, g + 40, 0.3), G, 0.92)
            # (Its top left raw: blocks standing where the next course would go.)
            for i in range(5):
                k.box(rough, (1.3, 1.2 + (i * 7 + int(e + 1) * 3) % 5 * 0.5, 1.2), (-half + 0.8 + i * 2.4, top, -0.7), G)
        k.poly(lead, *[(x, top - 0.6, q) for x, q in oblong(cx - half, cx + half, z - half, z + half)])
    walls(k, stone, RECT(74, 85, zc - 18.9, zc + 18.9), -1.5, g + 40.6, lead)
    # The nave: aisles, tall windows between buttresses, flyers up to the main wall, a steep roof.
    x0, x1, n = 14.0, 76.0, 8
    pitch = (x1 - x0) / n
    for e in (-1, 1):
        low, high = facing((x0 + x1) / 2, zc + e * 21, 0, e), facing((x0 + x1) / 2, zc + e * 11.5, 0, e)
        # (Along each wall: s runs with x on one side and against it on the other.)
        for i in range(n):
            a, b = -31 + i * pitch, -31 + (i + 1) * pitch
            m = (a + b) / 2
            lancet(low, m, 2.1, -1.5, g + 14, g + 21.5, a, b, g + 5.5, 1.0)
            lancet(high, m, 2.5, g + 21, g + 33, g + 41, a, b, g + 25, 0.9)
        for i in range(n + 1):
            s = -31 + i * pitch
            k.box(stone, (1.7, g + 27, 3.4), (s, -1.5, 1.2), low, 0.94)
            pinnacle(k, trim, low, s, g + 25.4, 1.2, 1.8, 9)
            k.add(stone, [low(s + q, y, d) for q in (-0.45, 0.45) for y, d in ((g + 24, 0.4), (g + 26, 0.4), (g + 36.4, -9.4), (g + 34, -9.4))], [(0, 1, 2, 3), (4, 5, 6, 7), (1, 2, 6, 5), (0, 3, 7, 4)], 20)
            k.box(stone, (1.3, 19, 1.0), (s, g + 23, 0.4), high)
        rail(k, trim, high, -31, 31, g + 41, 1.4, 0.2, 1.3)
        k.poly(lead, (x0, g + 21.5, zc + e * 21), (x1, g + 21.5, zc + e * 21), (x1, g + 24, zc + e * 11.5), (x0, g + 24, zc + e * 11.5))
        k.poly(lead, (x0, g + 41.4, zc + e * 11.6), (X - 1, g + 41.4, zc + e * 11.6), (X - 1, g + 53, zc), (x0, g + 53, zc))
    k.poly(stone, *[(x0, y, zc + z) for y, z in ((g + 41.4, -11.6), (g + 53, 0), (g + 41.4, 11.6))])
    # The crossing: four plain rough walls never faced, each with its great blocked arch, and the tile dome.
    cx, half = -12.0, 18.5
    for ax, az in ((1, 0), (0, 1), (0, -1), (-1, 0)):
        G = facing(cx + ax * half, zc + az * half, ax, az)
        k.arch(rough, G, -half, half, -1.5, g + 41, 0, 13.0, g + 22, -1.5, 1.6, 18, (1.4, 0.4), stone)
        for s in (-half, half):
            k.box(rough, (4.6, g + 44, 4.6), (s, -1.5, 0), G, 0.92)
    k.poly(lead, *[(x, g + 41, z) for x, z in oblong(cx - half, cx + half, zc - half, zc + half)])
    k.turned(tile, [(17.4, g + 41), (17.2, g + 42.6), (16.6, g + 44.6), (14.6, g + 47.6), (11.2, g + 50.4), (6.4, g + 52.4), (0.01, g + 53.2)], 36, (cx, 0, zc), angle=40)
    k.box(tile, (2.4, 2.6, 2.4), (cx, g + 52.6, zc))
    # The stub of the south transept, and the baptistry on the north.
    walls(k, rough, RECT(-34, 8, zc - 29.5, zc - 18), -1.5, g + 17, lead)
    walls(k, stone, RECT(-32, 2, zc + 18, zc + 32), -1.5, g + 21, lead)
    # The choir and its round end, seven chapels about it.
    ex = -58.0
    for e in (-1, 1):
        G = facing((ex - 31) / 2, zc + e * 20.5, 0, e)
        H = facing((ex - 31) / 2, zc + e * 11, 0, e)
        for i in range(3):
            a, b = -13.5 + i * 9, -4.5 + i * 9
            lancet(G, (a + b) / 2, 2.0, -1.5, g + 12, g + 19, a, b, g + 5, 0.9, m=rough)
            lancet(H, (a + b) / 2, 1.9, g + 18, g + 30, g + 37, a, b, g + 23, 0.8)
        for i in range(4):
            k.box(stone, (1.6, g + 24, 2.6), (-13.5 + i * 9, -1.5, 1.0), G, 0.94)
            pinnacle(k, trim, G, -13.5 + i * 9, g + 22.4, 1.0, 1.6, 8)
        k.poly(lead, (ex, g + 19, zc + e * 20.5), (-31, g + 19, zc + e * 20.5), (-31, g + 22, zc + e * 11), (ex, g + 22, zc + e * 11))
        k.poly(lead, (ex, g + 37, zc + e * 11.2), (-30, g + 37, zc + e * 11.2), (-30, g + 46, zc), (ex, g + 46, zc))
    back_ = lambda i, n: math.pi / 2 + math.pi * i / n  # noqa: E731
    k.grid(stone, [[(ex + math.cos(back_(i, 14)) * 11.2, y, zc + math.sin(back_(i, 14)) * 11.2) for i in range(15)] for y in (g + 14, g + 25, g + 37)], angle=20)
    k.grid(lead, [[(ex + math.cos(back_(i, 14)) * r, y, zc + math.sin(back_(i, 14)) * r) for i in range(15)] for r, y in ((11.4, g + 37), (0.05, g + 46))], angle=30)
    for i in range(7):
        a = back_(i + 0.5, 7)
        O = Frame((ex + math.cos(a) * 11.2, 0, zc + math.sin(a) * 11.2), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        k.arch(trim, O, -1.7, 1.7, g + 23.4, g + 34.6, 0, 1.3, g + 31, g + 24, 0.2, 6, (0.25, 0.3), dark, rise=1.5)
        c = Frame((ex + math.cos(a) * 21.5, 0, zc + math.sin(a) * 21.5), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        k.turned(rough, [(5.4, -1.5), (5.4, g + 13.6), (5.8, g + 14.4), (0.05, g + 18)], 8, tuple(c(0, 0, 0)), turn=a + math.pi / 8)
        for q in (-0.7, 0.7):
            C = Frame(tuple(c(0, 0, 0)), (-math.sin(a + q), math.cos(a + q)), (math.cos(a + q), math.sin(a + q)))
            k.arch(trim, C, -1.5, 1.5, g + 4.4, g + 12.6, 0, 1.0, g + 9.6, g + 4.8, 0.1, 6, None, dark, rise=1.5)
        k.box(stone, (1.4, g + 22, 9.0), (4.9, -1.5, -4.5), c, 0.94)
    k.turned(rough, [(20.5, -1.5), (20.5, g + 13), (11.2, g + 19)], 14, (ex, 0, zc), a0=math.pi / 2, a1=1.5 * math.pi, angle=20)
    return k.node("saint-john", 9.0, 0.45, 10, True, True)


def low_library():
    # Low Memorial Library at the head of Columbia's steps: ten great columns, wings cutting back at the corners into a cross,
    # an eight-sided drum with a half-round window in each main face, and a shallow stepped dome; Alma Mater before it.
    k = Kit()
    stone, trim, dark, roof = mat("ll_stone", 0xC6BCA6, 0.88), mat("ll_trim", 0xD6CDB9, 0.85), mat("ll_glass", 0x2A2E33, 0.25, 0.2), mat("ll_roof", 0x9B9486, 0.92)
    step, metal, wet, foam, granite = mat("ll_step", 0xB9B1A0, 0.92), bronze(), water(), spray(), mat("ll_pink", 0xB98F7A, 0.75)
    f = g + 4.6                                 # (The floor behind the columns.)
    plan = [(30, 14.5), (29, 14.5), (29, 17), (22, 17), (17, 21.5), (17, 30), (-17, 30), (-17, 21.5), (-22, 17), (-30, 17), (-30, -17), (-22, -17), (-17, -21.5), (-17, -30), (17, -30), (17, -21.5), (22, -17), (29, -17), (29, -14.5), (30, -14.5)]
    inner = [(25, 16.9), (22, 17), (17, 21.5), (17, 30), (-17, 30), (-17, 21.5), (-22, 17), (-30, 17), (-30, -17), (-22, -17), (-17, -21.5), (-17, -30), (17, -30), (17, -21.5), (22, -17), (25, -16.9)]
    top = g + 18.8
    walls(k, stone, inner, -1.5, top, None)
    walls(k, step, [(x * 1.02, z * 1.02) for x, z in plan], -1.5, f, step)
    out = [(29.6, 17.2), (22, 17.2), (17.2, 21.6), (17.2, 30.2), (-17.2, 30.2), (-17.2, 21.6), (-22, 17.2), (-30.2, 17.2), (-30.2, -17.2), (-22, -17.2), (-17.2, -21.6), (-17.2, -30.2), (17.2, -30.2), (17.2, -21.6), (22, -17.2), (29.6, -17.2)]
    out = out[::-1]                             # (Its mouldings stand outward.)
    out = out if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(out, out[1:] + out[:1])) > 0 else out[::-1]
    k.band(trim, out, [(-0.6, f + 10.9), (0.0, f + 10.9), (0.0, f + 12.0), (0.15, f + 12.1), (0.15, f + 13.2), (0.9, f + 13.9), (1.0, f + 14.5), (0.0, f + 14.7), (0.0, f + 17.2), (0.2, f + 17.3), (0.2, f + 17.8), (-0.8, f + 17.8), (-0.8, f + 17.0)])
    k.poly(roof, *[(x, f + 17.0, z) for x, z in out])
    k.poly(trim, *[(x, f + 10.95, z) for x, z in ((29.6, 17.1), (22, 17.1), (22, -17.1), (29.6, -17.1))])
    F = facing(28.4, 0, 1, 0)
    for i in range(10):
        s = mix(-15.4, 15.4, i / 9)
        k.turned(trim, [(1.05, f), (1.05, f + 0.3), (0.85, f + 0.6), (0.78, f + 0.7), (0.76, f + 4), (0.66, f + 10.0), (0.66, f + 10.2), (0.95, f + 10.5), (0.95, f + 10.95)], 12, tuple(F(s, 0, -0.4)))
        for e in (-1, 1):
            k.ball(trim, 0.32, tuple(F(s + e * 0.7, f + 10.25, 0.25)), (1, 1, 1), 6, 4)
    W = facing(24.95, 0, 1, 0)
    k.box(dark, (3.0, 6.6, 0.3), (0, f, 0), W)
    k.box(trim, (4.4, 0.7, 0.7), (0, f + 6.7, 0.2), W)
    for i in (-3, -2, -1, 1, 2, 3):
        k.box(dark, (1.6, 4.4, 0.2), (i * 3.42, f + 0.6, 0.02), W)
        k.box(dark, (1.6, 2.4, 0.2), (i * 3.42, f + 6.6, 0.02), W)
    # Windows round the wings: two rows, framed, the lower with a ledge.
    for i in range(len(inner)):
        p, q = inner[i], inner[(i + 1) % len(inner)]
        if min(p[0], q[0]) > 21 or math.dist(p, q) < 5:
            continue
        G, h = wall(p, q, (0, 0))
        n = max(1, round(2 * h / 5.2))
        for j in range(n):
            s = mix(-h, h, (j + 0.5) / n)
            for y, tall in ((f + 1.2, 3.6), (f + 7.0, 2.6)):
                k.box(trim, (2.3, tall + 0.7, 0.18), (s, y - 0.35, 0), G)
                k.box(dark, (1.6, tall, 0.24), (s, y, 0.02), G)
            if tall and y:
                k.box(trim, (2.7, 0.4, 0.5), (s, f + 5.2, 0.2), G)
        for y in (f - 0.1, f + 5.9):
            k.box(trim, (2 * h, 0.35, 0.3), (0, y, 0.05), G)
    # The drum, eight-sided, long on the four main faces; a lunette in each of those.
    drum = [(17.4, 9.6), (9.6, 17.4), (-9.6, 17.4), (-17.4, 9.6), (-17.4, -9.6), (-9.6, -17.4), (9.6, -17.4), (17.4, -9.6)][::-1]
    drum = drum if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(drum, drum[1:] + drum[:1])) > 0 else drum[::-1]
    y0, y1 = f + 17.0, f + 23.4
    walls(k, stone, drum, y0, y1, roof, 6.0, 4.0)
    k.band(trim, drum, [(0, y1 - 1.6), (0.2, y1 - 1.5), (0.7, y1 - 0.8), (0.75, y1 - 0.2), (0.1, y1), (0.1, y1 + 0.8), (-0.6, y1 + 0.8), (-0.6, y1)])
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        G = facing(ax * 17.4, az * 17.4, ax, az)
        half = [(-5.2 * math.cos(math.pi * j / 16), y0 + 0.5 + 4.6 * math.sin(math.pi * j / 16)) for j in range(17)]
        k.poly(dark, *[G(s, y, 0.06) for s, y in half])
        k.grid(trim, [[G(s * q, y0 + 0.5 + (y - y0 - 0.5) * q, d) for s, y in half] for q, d in ((1.0, 0.06), (1.0, 0.4), (1.12, 0.4), (1.12, 0))], angle=30)
        for a in (0.27, 0.5, 0.73):
            k.pipe(trim, [G(0, y0 + 0.5, 0.15), G(-5.2 * math.cos(math.pi * a), y0 + 0.5 + 4.6 * math.sin(math.pi * a), 0.15)], 0.1, 4)
    y = y1 + 0.4
    k.turned(roof, [(16.6, y), (16.6, y + 0.8), (15.9, y + 0.85), (15.9, y + 1.6), (15.2, y + 1.65), (14.6, y + 2.9), (12.6, y + 4.6), (9.6, y + 6.1), (5.4, y + 7.2), (0.01, y + 7.6)], 40, angle=25)
    # The steps, in two flights with a landing between, walls at their ends, lamps and Alma Mater.
    A = facing(30.5, 0, 1, 0)
    steps(k, step, A, 40, 13, 0.18, 0.42, g + 2.26, 0)
    k.box(step, (46, g + 2.26 + 1.5, 6.5), (0, -1.5, 13 * 0.42 + 3.25), A)
    steps(k, step, A, 52, 13, 0.174, 0.42, g, 13 * 0.42 + 6.5)
    for e in (-1, 1):
        k.box(stone, (2.4, f + 0.9 + 1.5, 6.6), (e * 21.2, -1.5, 3.0), A)
        k.box(stone, (3.2, g + 3.4 + 1.5, 7.5), (e * 25.6, -1.5, 9.5), A)
        P = tuple(A(e * 21.2, f + 0.9, 4.6))
        k.turned(metal, [(0.55, P[1]), (0.5, P[1] + 0.6), (0.2, P[1] + 0.9), (0.18, P[1] + 2.6), (0.5, P[1] + 2.9), (0.5, P[1] + 3.1)], 8, (P[0], 0, P[2]))
        k.ball(trim, 0.5, (P[0], P[1] + 3.55, P[2]), (1, 1, 1), 8, 6)
        # A granite bowl on a stem, water spilling from it, out on the plaza.
        c = (66.0, 0, e * 24.0)
        k.turned(granite, [(4.6, g), (4.6, g + 0.5), (4.2, g + 0.5), (4.2, g + 0.2)], 24, c)
        k.turned(wet, [(4.2, g + 0.35), (0.6, g + 0.35)], 24, c)
        k.turned(granite, [(0.9, g + 0.2), (0.55, g + 0.8), (0.5, g + 1.9), (1.0, g + 2.3), (2.6, g + 2.8), (2.7, g + 3.05), (2.4, g + 3.05), (0.05, g + 2.8)], 20, c)
        k.turned(wet, [(2.4, g + 2.98), (0.05, g + 2.98)], 20, c)
        plume(k, foam, (c[0], g + 2.95, c[2]), 1.5, 0.14)
    y = g + 2.26
    c = 30.5 + 13 * 0.42 + 4.6
    k.box(granite, (3.2, 1.5, 2.6), (c, y, 0))
    k.box(metal, (1.5, 1.7, 1.9), (c - 0.4, y + 1.5, 0))
    k.box(metal, (0.4, 3.0, 2.0), (c - 1.0, y + 1.5, 0), None, 0.85)
    k.grid(metal, [[(c + x + math.cos(TAU * j / 12) * r, y + h, math.sin(TAU * j / 12) * r * 1.15) for j in range(12)] for h, x, r in ((1.5, 0.6, 0.95), (2.4, 0.45, 0.85), (3.2, 0.2, 0.75), (3.6, -0.3, 0.55), (4.6, -0.35, 0.5), (4.95, -0.35, 0.2))], True, 60, True)
    k.ball(metal, 0.3, (c - 0.3, y + 5.3, 0), (0.9, 1.15, 0.9), 10, 8)
    for e in (-1, 1):
        k.pipe(metal, [(c - 0.3, y + 4.6, e * 0.45), (c + 0.1, y + 4.2, e * 1.15), (c + 0.45, y + 5.2, e * 1.35)], [0.18, 0.13, 0.09], 6)
    return k.node("low-library", 7.0, 0.48, 14, True, True)


def grants_tomb():
    # Grant's Tomb: a plain granite cube with a porch of columns, a ring of forty more in the drum above, and a stepped cone.
    k = Kit()
    stone, trim, dark, roof = mat("gt_granite", 0xD2CEC3, 0.85), mat("gt_trim", 0xDCD8CE, 0.82), mat("gt_dark", 0x3A3936, 0.6), mat("gt_roof", 0xB6B2A7, 0.9)
    f, H, h = g + 2.6, g + 21.5, 12.9
    walls(k, stone, RECT(-h - 0.7, h + 0.7, -h - 0.7, h + 0.7), -1.5, f, stone)
    walls(k, stone, RECT(-h, h, -h, h), f, H, roof)
    ring_ = RECT(-h, h, -h, h)
    k.band(trim, ring_, [(0, f + 11.2), (0.15, f + 11.3), (0.15, f + 12.6), (0.25, f + 12.7), (0.25, f + 14.0), (1.0, f + 14.7), (1.1, f + 15.3), (0.1, f + 15.5)])
    k.band(trim, ring_, [(0, H - 0.7), (0.4, H - 0.4), (0.4, H + 0.5), (-0.9, H + 0.5), (-0.9, H)])
    for ax, az in ((-1, 0), (0, 1), (0, -1)):
        G = facing(ax * h, az * h, ax, az)
        for i in range(6):
            s = mix(-9.2, 9.2, i / 5)
            k.box(trim, (1.35, 11.2, 0.35), (s, f, 0.1), G)
            k.box(trim, (1.7, 0.6, 0.6), (s, f + 10.6, 0.15), G)
        for i in range(5):
            k.box(dark, (1.2, 3.0, 0.1), (mix(-7.36, 7.36, i / 4), f + 5.2, 0.02), G)
    # The porch: six columns across, two deep, their own entablature and parapet standing forward of the wall.
    F = facing(h, 0, 1, 0)
    for d in (4.7, 1.5):
        for i in range(6):
            s = mix(-7.6, 7.6, i / 5)
            if d < 2 and 0 < i < 5:
                continue
            k.turned(trim, [(1.0, f), (0.92, f + 0.2), (0.82, f + 0.5), (0.8, f + 4), (0.68, f + 10.2), (0.95, f + 10.6), (1.0, f + 10.7), (1.0, f + 11.2)], 14, tuple(F(s, 0, d)))
    k.box(stone, (17.4, f + 1.5, 6.4), (0, -1.5, 3.0), F)
    k.box(trim, (17.6, 2.9, 5.9), (0, f + 11.2, 2.85), F)
    k.box(trim, (19.0, 0.9, 6.8), (0, f + 14.1, 3.0), F)
    k.box(stone, (17.0, 2.4, 5.6), (0, f + 15.0, 2.8), F)
    for e in (-1, 1):                           # (The two reclining figures over its middle.)
        person(k, trim, F(e * 1.7, f + 15.2, 5.75), 0, 2.4, ((0.3, 0.4, 0.3), (0.2, 0.7, -0.3)), 0.1, True, 0, 0.1)
    k.box(trim, (3.4, 1.8, 0.4), (0, f + 15.2, 5.7), F)
    k.box(dark, (3.2, 7.0, 0.2), (0, f, 0.05), F)
    k.box(trim, (4.4, 0.8, 0.6), (0, f + 7.0, 0.1), F)
    for i in (-2, -1, 1, 2):
        k.box(dark, (1.1, 3.0, 0.1), (i * 3.05, f + 3.4, 0.02), F)
    steps(k, stone, F, 21, 13, 0.2, 0.42, g, 6.2)
    for e in (-1, 1):
        k.box(stone, (3.0, g + 3.2 + 1.5, 4.6), (e * 12.2, -1.5, 9.4), F)
        P = F(e * 12.2, g + 3.2, 9.6)
        # An eagle on each side of the steps.
        k.box(trim, (1.6, 1.0, 1.6), tuple(P))
        k.grid(trim, [[(P[0] + x + math.cos(TAU * j / 8) * r, P[1] + y, P[2] + math.sin(TAU * j / 8) * r) for j in range(8)] for y, x, r in ((1.0, 0, 0.35), (1.7, 0, 0.62), (2.4, 0.05, 0.5), (2.9, 0.15, 0.26), (3.25, 0.3, 0.2))], True, 60, True)
        k.pipe(trim, [(P[0] + 0.35, P[1] + 3.15, P[2]), (P[0] + 0.75, P[1] + 3.0, P[2])], [0.14, 0.03], 5)
        for q in (-1, 1):
            k.add(trim, [(P[0] + x, P[1] + y, P[2] + q * z) for x, y, z in ((0.1, 2.6, 0.35), (-0.1, 3.9, 1.5), (-0.3, 2.4, 1.6), (-0.3, 1.2, 0.8), (-0.35, 2.6, 0.3))], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], 30)
    # The drum: a plain ring, forty columns, a gallery, a smaller ring of windows, and the stepped cone.
    k.box(stone, (22.6, 1.6, 22.6), (0, H, 0))
    y = H + 1.6
    k.turned(stone, [(10.7, y), (10.7, y + 2.4), (11.0, y + 2.5), (11.0, y + 3.0), (8.4, y + 3.0), (8.4, y + 10.6)], 40, angle=25)
    for i in range(40):
        a = TAU * i / 40
        c, s = math.cos(a), math.sin(a)
        k.turned(trim, [(0.42, y + 3.0), (0.36, y + 3.3), (0.3, y + 9.6), (0.44, y + 9.9), (0.44, y + 10.2)], 7, (c * 10.2, 0, s * 10.2))
        if i % 2 == 0:
            G = Frame((c * 8.4, 0, s * 8.4), (-s, c), (c, s))
            k.box(dark, (0.8, 4.4, 0.12), (0, y + 4.0, 0), G)
    k.turned(trim, [(9.4, y + 10.2), (10.8, y + 10.2), (10.8, y + 11.6), (11.5, y + 12.1), (11.5, y + 12.6), (10.4, y + 12.7), (10.4, y + 13.4), (9.5, y + 13.4), (9.5, y + 12.8)], 40, angle=25)
    k.turned(stone, [(9.5, y + 12.8), (8.9, y + 12.8), (8.9, y + 15.0), (9.3, y + 15.3), (9.3, y + 15.7)], 40, angle=25)
    rows = [(9.3, y + 15.7)]
    for i in range(9):
        r = 8.8 - i * 0.92
        rows += [(r, y + 15.7 + i * 0.68), (r, y + 16.38 + i * 0.68)]
    k.turned(roof, rows + [(0.9, y + 22.4), (0.9, y + 23.2), (0.01, y + 23.5)], 32, angle=20)
    return k.node("grants-tomb", 6.0, 0.48, 14, True, True)


# The museum's halls that a car drives through ( new_york_museum.py ): where each stands inside it and how high it goes over the ground.
MUSEUM = [(60.9, 103.4, -26.8, -2.2, 28.7), (10.6, 61.0, -33.8, 4.8, 13.9), (35.4, 44.6, -55.0, -29.5, 8.2), (15.4, 24.6, 0.5, 16.5, 8.2), (-35.2, 29.2, 13.0, 62.8, 15.2), (-13.0, 0.0, 62.0, 101.0, 5.4)]


def shell(k, m, x0, x1, z0, z1, y1, roof=None, y0=-1.5, voids=MUSEUM, wide=14.0, high=9.0):
    """A plain block round some halls: where one passes through a wall of its, that's only there from the hall's top up, and so is its roof."""
    for fixed, a, b, across in ((x0, z0, z1, 0), (x1, z0, z1, 0), (z0, x0, x1, 1), (z1, x0, x1, 1)):
        met = [(v[0:2], v[2:4], g + v[4]) if across else (v[2:4], v[0:2], g + v[4]) for v in voids]
        met = [(max(a, s0), min(b, s1), top) for (s0, s1), (t0, t1), top in met if t0 < fixed < t1 and s1 > a and s0 < b]
        cuts = sorted({a, b, *[q for s0, s1, _ in met for q in (s0, s1)]})
        cuts = [c for i, (p, q) in enumerate(zip(cuts, cuts[1:])) for c in [mix(p, q, j / max(1, math.ceil((q - p) / wide))) for j in range(max(1, math.ceil((q - p) / wide)))]] + [b]
        for p, q in zip(cuts, cuts[1:]):
            foot = max([y0] + [top for s0, s1, top in met if s0 - 1e-6 < (p + q) / 2 < s1 + 1e-6])
            if foot < y1 - 0.05:
                n = max(1, math.ceil((y1 - foot) / high))
                k.grid(m, [[(s, mix(foot, y1, i / n), fixed) if across else (fixed, mix(foot, y1, i / n), s) for s in (p, q)] for i in range(n + 1)], angle=20)
    # (The roof, in squares, without those a higher hall stands up through.)
    over = [v for v in voids if g + v[4] > y1]
    xs = sorted({x0, x1, *[q for v in over for q in v[0:2] if x0 < q < x1]})
    zs = sorted({z0, z1, *[q for v in over for q in v[2:4] if z0 < q < z1]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if not any(v[0] < (a + b) / 2 < v[1] and v[2] < (c + d) / 2 < v[3] for v in over):
                k.poly(roof or m, *[(x, y1, z) for x, z in RECT(a, b, c, d)])


def planet(k, m, at, r, bands=(), tilt=0.0, rings=None, segs=22):
    """A planet hung in the glass cube: its bands [ ( latitude from, to, -1..1, material ) ], its rings ( from, to, material )."""
    c, s = math.cos(tilt), math.sin(tilt)
    put_ = lambda x, y, z: (at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z)  # noqa: E731
    cuts = sorted({-1.0, 1.0, *[q for b in bands for q in b[:2]]})
    fine = []
    for a, b in zip(cuts, cuts[1:]):
        n = max(1, math.ceil((math.asin(b) - math.asin(a)) / 0.3))
        fine.append((a, b, [math.sin(mix(math.asin(a), math.asin(b), i / n)) for i in range(n + 1)]))
    for a, b, line in fine:
        own = next((q[2] for q in bands if q[0] <= (a + b) / 2 <= q[1]), m)
        k.grid(own, [[put_(math.cos(TAU * j / segs) * r * math.sqrt(max(0.0, 1 - v * v)), v * r, math.sin(TAU * j / segs) * r * math.sqrt(max(0.0, 1 - v * v))) for j in range(segs)] for v in line], True, 80)
    for a, b, ring_ in rings or ():
        k.grid(ring_, [[put_(math.cos(TAU * j / 40) * r * q, 0.0, math.sin(TAU * j / 40) * r * q) for j in range(40)] for q in (a, b)], True, 20)


def natural_history():
    # The American Museum of Natural History: the brown-pink Romanesque front on 77th Street, round towers with pointed roofs
    # and an arcade over the carriage arch; the granite triumphal arch on Central Park West with its four columns; the glass
    # cube with a white ball in it on 81st Street; and the new cave-like wing on Columbus Avenue. +x is Central Park West.
    # (Three of its doors stand open: one can drive in, see MUSEUM.)
    k = Kit()
    brown, band_, tile, dark = mat("nh_brown", 0xB08A7A, 0.92), mat("nh_band", 0xC19C8B, 0.9), mat("nh_tile", 0x8A4F43, 0.85), mat("nh_glass", 0x2C3136, 0.25, 0.2)
    pale, trim, brick, roof = mat("nh_granite", 0xCDBFB2, 0.86), mat("nh_trim", 0xDCD0C4, 0.84), mat("nh_brick", 0x9C7F6F, 0.92), mat("nh_roof", 0x7D7A74, 0.92)
    copper, metal, steel = mat("nh_copper", 0x7FA592, 0.65, 0.1), bronze(), mat("nh_steel", 0xB9C2C8, 0.35, 0.4)
    clear_, ball, cave = mat("nh_clear", 0xA9CBD8, 0.08, 0.1, alpha=0.32), mat("nh_ball_flood_blue", 0xEDEFEF, 0.55), mat("nh_cave", 0xD2BDB0, 0.9)

    def romanesque(F, s0, s1, H, bays, dormers=True):
        """A stretch of the 77th Street front: a rough base, two floors of paired windows, one of round-headed ones, a cornice."""
        k.facade(brown, dark, F, s0, s1, g + 1.6, g + 6.6, bays * 2, 1, (0.26, 0.24), 0.45)
        k.facade(brown, dark, F, s0, s1, g + 7.4, g + 19.0, bays * 2, 2, (0.2, 0.17), 0.5)
        w = (s1 - s0) / bays / 2
        for i in range(bays * 2):
            a = s0 + i * w
            k.arch(brown, F, a, a + w, g + 19.0, H - 1.4, a + w / 2, w * 0.31, g + 23.0, g + 20.0, 0.5, 6, (0.35, 0.18), dark)
        k.box(brown, (s1 - s0, g + 1.7 + 1.5, 0.7), ((s0 + s1) / 2, -1.5, 0.1), F)
        for y, h, d in ((g + 6.6, 0.8, 0.6), (g + 13.0, 0.3, 0.35), (g + 18.8, 0.5, 0.5)):
            k.box(band_, (s1 - s0, h, d), ((s0 + s1) / 2, y, 0.1), F)
        for i in range(bays + 1):
            k.box(brown, (0.9, H - g - 7.0, 0.7), (mix(s0, s1, i / bays), g + 6.6, 0.15), F)
        k.cornice(band_, F, s0, s1, [(0, H - 1.4), (0.4, H - 1.2), (0.7, H - 0.3), (0.7, H), (-0.8, H)])
        for i in range(bays if dormers else 0):
            s = mix(s0, s1, (i + 0.5) / bays)
            k.box(brown, (2.6, 3.6, 2.8), (s, H, -1.6), F)
            k.box(dark, (1.4, 1.9, 0.2), (s, H + 0.9, -0.18), F)
            k.add(tile, [F(s - 1.6, H + 3.5, 0), F(s + 1.6, H + 3.5, 0), F(s, H + 5.4, 0), F(s - 1.6, H + 3.5, -4), F(s + 1.6, H + 3.5, -4), F(s, H + 5.4, -4)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)

    def hipped(x0, x1, z0, z1, y, rise, run):
        k.add(tile, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), (x0 + run, y + rise, z0 + run), (x1 - run, y + rise, z0 + run), (x1 - run, y + rise, z1 - run), (x0 + run, y + rise, z1 - run)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 20)

    def turret(x, z, r, H, cone, n=14):
        """A round tower: windows between ribs, a gallery standing out on corbels, a pointed roof with a green ball on it."""
        k.turned(brown, [(r + 0.5, -1.5), (r + 0.5, g + 1.8), (r, g + 2.4), (r, H - 5.6), (r + 0.9, H - 4.6), (r + 0.9, H - 0.8), (r + 1.3, H - 0.4), (r + 1.3, H)], 28, (x, 0, z), angle=30)
        for y in (g + 6.6, g + 13.0, g + 18.8, H - 5.8):
            k.turned(band_, [(r, y), (r + 0.3, y + 0.05), (r + 0.3, y + 0.6), (r, y + 0.65)], 28, (x, 0, z), angle=30)
        k.turned(tile, [(r + 1.3, H), (r * 0.62, H + cone * 0.42), (r * 0.12, H + cone * 0.96), (0.01, H + cone)], 20, (x, 0, z), angle=30)
        k.ball(copper, r * 0.13, (x, H + cone + 0.5, z), (1, 1.5, 1), 8, 6)
        for i in range(n):
            a = TAU * i / n
            O = Frame((x + math.cos(a) * r, 0, z + math.sin(a) * r), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
            w = TAU * r / n * 0.52
            for y, h, d in ((g + 3.0, 2.8, 0), (g + 8.4, 3.6, 0), (g + 14.0, 3.6, 0), (g + 20.0, 3.4, 0), (H - 3.9, 2.4, 0.9)):
                if y + h < H - 5.8 or d:
                    k.box(dark, (w, h, 0.16), (0, y, d), O)
            k.box(band_, (0.5, 1.2, 0.8), (TAU * r / n / 2, H - 6.0, 0.35), O)

    # 77th Street: two long wings, the middle between its two towers, a tower at each corner.
    H = g + 26.0
    for x0, x1, bays in ((-101, -34, 9), (22, 82, 8)):
        romanesque(facing((x0 + x1) / 2, 84, 0, 1), -(x1 - x0) / 2, (x1 - x0) / 2, H, bays)
        k.poly(brown, *[(x, y, 84) for x, y in ((x0, g + 6.6), (x1, g + 6.6), (x1, g + 7.4), (x0, g + 7.4))])
        hipped(x0, x1, 62, 84.2, H, 8.5, 7.5)
        shell(k, brick, x0, x1, 62, 83, H)
    for x, z, r, top, cone in ((-104, 85, 7.0, g + 36, 13), (86, 80, 8.0, g + 38, 14.5), (15.5, 88, 6.4, g + 33, 13), (-28.5, 88, 6.4, g + 33, 13)):
        turret(x, z, r, top, cone)
    F = facing(-6.5, 90, 0, 1)
    shell(k, brown, -23, 10, 63, 88, H + 4)
    k.box(brown, (31.2, H + 4 - g - 25.5, 2.2), (0, g + 25.5, -1.1), F)
    k.facade(brown, dark, F, -15.5, 15.5, g + 14.4, g + 25.5, 7, 2, (0.24, 0.18), 0.5)
    for i in range(7):                          # (The arcade at the head of the stairs.)
        s = mix(-15.5, 15.5, (i + 0.5) / 7)
        k.arch(brown, F, s - 2.22, s + 2.22, g + 6.4, g + 14.4, s, 1.7, g + 10.6, g + 6.4, 1.6, 8, (0.45, 0.25), dark)
        for q in (-2.2, 2.2):
            k.column(band_, F, s + q, 0.3, g + 6.4, g + 10.6, 0.32, 8)
    k.box(band_, (32, 0.7, 1.0), (0, g + 14.1, 0.2), F)
    k.cornice(band_, F, -16.5, 16.5, [(0, H + 2.4), (0.5, H + 2.7), (0.9, H + 3.7), (0.9, H + 4.1), (-1, H + 4.1)])
    hipped(-23, 10, 63, 90.5, H + 4, 13, 10)
    k.box(brown, (6.2, 6.5, 3.6), (0, H + 4, -2.2), F)
    k.add(tile, [F(-3.6, H + 10.4, -0.2), F(3.6, H + 10.4, -0.2), F(0, H + 14.6, -0.2), F(-3.6, H + 10.4, -9), F(3.6, H + 10.4, -9), F(0, H + 14.6, -9)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
    k.box(dark, (3.4, 3.6, 0.2), (0, H + 5.4, -0.36), F)
    # The great arch under the stairs' landing, and the two flights sweeping down from it.
    k.arch(brown, facing(-6.5, 101, 0, 1), -9, 9, -1.5, g + 6.4, 0, 6.2, g + 0.2, -1.5, 0.7, 14, (1.0, 0.3), None, rise=0.86)
    for e in (-1, 1):                           # (Between that and the narrower way in behind it, which is open.)
        k.box(dark, (1.3, 6.6, 0.3), (e * 5.72, -1.5, -0.62), facing(-6.5, 101, 0, 1))
        k.poly(brown, *[(-6.5 + e * 9, y, z) for y, z in ((-1.5, 88), (-1.5, 101), (g + 6.4, 101), (g + 6.4, 88))])
    k.box(dark, (12.4, 0.8, 0.3), (0, g + 5.0, -0.62), facing(-6.5, 101, 0, 1))
    k.poly(band_, *[(x, g + 6.4, z) for x, z in oblong(-15.5, 2.5, 90, 101)])
    rail(k, band_, facing(-6.5, 101, 0, 1), -9, 9, g + 6.4, 1.1, 0.0, 1.2)
    for e in (-1, 1):
        for i in range(16):
            t = (i + 0.5) / 16
            y = g + 6.4 * (1 - (i + 1) / 16.0)
            k.box(band_, (1.02, y + 1.5 + 0.35, 5.0), (-6.5 + e * (9 + i * 0.98 + 0.5), -1.5, 97.6 + 3.2 * t * t))
        k.pipe(band_, [(-6.5 + e * (9 + 15.7 * t), g + 6.4 * (1 - t) + 1.3, 100.4 + 3.2 * t * t) for t in (0, 0.25, 0.5, 0.75, 1)], 0.28, 5)

    # Central Park West: pale granite, a plain wing each side with a colonnade let into it, the great arch in the middle.
    P = g + 25.5
    shell(k, pale, 58, 89.4, -92, 66, P, roof)
    for z0, z1, bays in ((-91, -44, 8), (15, 66, 8)):
        G = facing(90, (z0 + z1) / 2, 1, 0)
        h = (z1 - z0) / 2
        k.box(pale, (2 * h, g + 6.2 + 1.5, 1.2), (0, -1.5, -0.2), G)
        k.box(trim, (2 * h, 0.5, 1.6), (0, g + 6.0, -0.2), G)
        for i in range(bays):
            s = mix(-h, h, (i + 0.5) / bays)
            k.box(dark, (1.9, 2.8, 0.1), (s, g + 1.9, 0.42), G)
            k.box(dark, (2.6, 6.4, 0.2), (s, g + 7.4, -0.5), G)
            k.box(metal, (2.6, 1.2, 0.25), (s, g + 13.8, -0.5), G)
            k.box(dark, (2.6, 3.4, 0.2), (s, g + 15.0, -0.5), G)
        for i in range(bays + 1):
            k.box(trim, (1.9, 12.6, 0.9), (mix(-h + 0.9, h - 0.9, i / bays), g + 6.5, -0.2), G)
        k.box(pale, (2 * h, 3.0, 1.4), (0, g + 19.0, -0.2), G)
        k.cornice(trim, G, -h, h, [(0.5, g + 21.6), (1.3, g + 22.3), (1.4, g + 22.9), (0.3, g + 23.1), (0.3, P + 0.6), (-0.6, P + 0.6), (-0.6, P)])
    k.facade(pale, dark, facing(74, -92.7, 0, -1), -15.4, 15.4, g + 1.5, g + 21.5, 7, 4, (0.3, 0.22), 0.5)
    k.box(trim, (31.5, 3.2, 1.2), (74, g + 21.5, -92.4))
    zm, T = -14.5, g + 30.5
    shell(k, pale, 89.4, 95, zm - 29, zm + 29, g + 25.2, roof)
    shell(k, pale, 60.4, 101, zm - 13, zm + 13, T, roof, g + 24.0, ())   # (The bones' hall, up through the roof.)
    M = facing(103, zm, 1, 0)
    k.arch(pale, M, -18.5, 18.5, -1.5, g + 24.0, 0, 5.4, g + 14.5, g + 2.4, 3.6, 18, (1.1, 0.35), None)
    k.box(pale, (37, T - g - 24.0, 2.2), (0, g + 24.0, -1.1), M)
    for e in (-1, 1):
        k.box(pale, (5.5, T - g - 24.0, 13), (e * 15.75, g + 24.0, -6.5), M)
    for e in (-1, 1):
        S = facing(94, zm + e * 18.5, 0, e)
        k.poly(pale, S(-9, -1.5), S(9, -1.5), S(9, T), S(-9, T))
    # (Its great window; and under that the doors, folded back.)
    k.poly(dark, *[M(s, y, -3.6) for s, y in ((-5.4, g + 7.2), (5.4, g + 7.2), (5.4, g + 20), (-5.4, g + 20))])
    for i in range(-3, 4):
        k.box(metal, (0.22, 12.6, 0.25), (i * 1.5, g + 7.4, -3.4), M)
    for y in (g + 11.4, g + 14.8):
        k.box(metal, (10.8, 0.35, 0.3), (0, y, -3.4), M)
    k.box(trim, (10.8, 1.2, 1.2), (0, g + 7.0, -3.2), M)
    for e in (-1, 1):
        k.box(metal, (0.2, 4.6, 2.2), (e * 5.2, g + 2.4, -2.3), M)
        k.box(metal, (0.7, 4.6, 0.2), (e * 5.05, g + 2.4, -3.5), M)
    for e in (-1, 1):
        for s in (8.2, 14.6):
            C = tuple(M(e * s, 0, 1.9))
            k.box(trim, (3.4, g + 4.4 + 1.5, 3.2), (e * s, -1.5, 1.6), M)
            k.turned(trim, [(1.25, g + 4.4), (1.2, g + 4.9), (0.98, g + 5.2), (0.96, g + 9), (0.82, g + 17.0), (0.84, g + 17.4), (1.3, g + 18.2), (1.35, g + 18.7)], 14, C)
            k.box(trim, (3.0, 2.6, 3.0), (e * s, g + 18.7, 1.6), M)
            statue(k, trim, M(e * s, g + 21.3, 1.9), 4.6)
        k.box(dark, (2.4, 4.6, 0.1), (e * 11.4, g + 4.0, 0.02), M)
        k.relief(trim, M, e * 11.4 - 1.5, e * 11.4 + 1.5, g + 11.5, g + 15.5, 8, 8, lambda s, y: 0.25 * abs(math.sin(s * 2.1) * math.sin(y * 1.7)))
    k.box(trim, (37.6, 1.1, 1.0), (0, g + 20.9, 0.1), M)
    k.box(trim, (15, 4.4, 0.35), (0, g + 24.8, 0), M)
    k.cornice(trim, M, -18.5, 18.5, [(0, T - 1.4), (0.8, T - 0.7), (0.9, T), (0.1, T + 0.1), (0.1, T + 1.0), (-0.8, T + 1.0), (-0.8, T)])
    k.poly(roof, *[(x, T, z) for x, z in oblong(85, 103, zm - 18.5, zm + 18.5)])
    steps(k, trim, M, 34, 16, 0.15, 0.66, g, 0.0)
    k.poly(trim, *[M(s, g + 2.4, d) for s, d in ((-17, 0), (17, 0), (17, -0.5), (-17, -0.5))])
    for e in (-1, 1):
        k.box(trim, (2.6, g + 2.6 + 1.5, 7.4), (e * 18.2, -1.5, 6.6), M)

    # 81st Street: the glass cube over its granite foot, a white ball standing in it on three legs, the low arch of the way in.
    x0, x1, z0, z1, y0, y1 = 22.0, 58.0, -90.0, -54.0, g + 7.4, g + 36.0
    N = facing((x0 + x1) / 2, -95, 0, -1)
    k.arch(pale, N, -22, 22, -1.5, y0, 0, 13.5, g + 0.6, -1.5, 5, 20, (0.6, 0.15), None, True, rise=0.36)
    for a, b, c, d in ((18, 62, -95, z0), (18, 62, z1, -48), (18, x0, z0, z1), (x1, 62, z0, z1)):
        k.poly(pale, *[(x, y0, z) for x, z in RECT(a, b, c, d)])
    for x in (18, 62):
        k.poly(pale, *[(x, y, z) for y, z in ((-1.5, -95), (-1.5, -48), (y0, -48), (y0, -95))])
    # Inside it: a dark polished floor with the planets' ways laid round it, plain walls, the way in from the halls ( new_york_museum.py ).
    cx, cz, R = (x0 + x1) / 2, (z0 + z1) / 2, 13.2
    space, way, deck = mat("nh_space_floor", 0x5C6472, 0.35), mat("nh_orbit_beam_w", 0xD6E2F2, 0.5), mat("nh_ramp_floor", 0xD9DEE4, 0.6)
    k.poly(space, *[(x, g + 0.6, z) for x, z in RECT(x0, x1, z0, z1 + 0.05)])
    k.poly(space, *[(x, y, z) for x, y, z in ((x0 + 4, g + 0.6, z0), (x1 - 4, g + 0.6, z0), (x1 - 4, g + 0.03, z0 - 8), (x0 + 4, g + 0.03, z0 - 8))])
    for r in (4.4, 8.2, 10.6, 17.4):
        k.grid(way, [[(cx + math.cos(TAU * j / 48) * q, g + 0.615, cz + math.sin(TAU * j / 48) * q) for j in range(48)] for q in (r, r + 0.16)], True, 20)
    inside = mat("nh_plaster", 0xF1F2F0, 0.9)
    for x, e in ((x0, 0.02), (x1, -0.02)):
        k.poly(inside, *[(x + e, y, z) for y, z in ((g + 0.5, z0), (g + 0.5, z1), (y0, z1), (y0, z0))])
    for a, b, c in ((x0, 35.6, g + 0.5), (44.4, x1, g + 0.5), (35.6, 44.4, g + 5.8)):
        k.poly(inside, *[(x, y, z1) for x, y in ((a, c), (b, c), (b, g + 27), (a, g + 27))])
    # A way up round the ball, once about, from beside the arch to a deck over it that looks out on the street: 4 m wide, room for a car.
    turns, start, rise = math.radians(365), math.radians(-75), 14.0
    lift = lambda t: g + 0.6 + rise * t  # noqa: E731
    n = 60
    at = lambda t, r, y=0.0: (cx + math.cos(start + turns * t) * r, lift(t) + y, cz + math.sin(start + turns * t) * r)  # noqa: E731
    lo, hi = 13.35, 17.35
    k.grid(deck, [[at(i / n, lo), at(i / n, hi)] for i in range(n + 1)], angle=60)
    k.grid(ball, [[at(i / n, lo, -0.02), at(i / n, lo + 0.5, -0.45 if i > 3 else -0.02), at(i / n, hi - 0.5, -0.45 if i > 3 else -0.02), at(i / n, hi, -0.02)] for i in range(n + 1)], angle=60)
    glow = mat("nh_edge_beam_w", 0xCFE0FF, 0.5)
    for r, e in ((lo, 1), (hi, -1)):
        k.grid(steel, [[at(i / n, r, 0.0), at(i / n, r, 0.42), at(i / n, r + 0.12, 0.42), at(i / n, r + 0.12, 0.0)] for i in range(2, n + 1)], angle=60)
        k.grid(glow, [[at(i / n, r + (0.14 if e > 0 else -0.02), v) for v in (0.24, 0.32)] for i in range(2, n + 1)], angle=60)
        k.pipe(steel, [at(i / n, r + 0.06, 0.95) for i in range(2, n + 1)], 0.045, 4)
    for i in range(3, n + 1, 3):
        for r in (lo, hi):
            k.pipe(steel, [at(i / n, r + 0.06, 0.4), at(i / n, r + 0.06, 0.95)], 0.03, 4, caps=False)
    for i in range(10, n + 1, 9):               # (What it stands on: slim posts, out by its edge.)
        x, y, z = at(i / n, hi - 0.35, -0.4)
        t = math.atan2(z - cz, x - cx)
        if all(abs(math.sin((t - q) / 2)) > 0.24 for q in (math.pi / 2, -math.pi / 2)):
            k.pipe(steel, [(x, g + 0.5, z), (x, y, z)], 0.14, 8)
    # (The deck, in the corner by the street. Its far end's open: a long way down.)
    top, near = lift(1.0), [(cx + math.cos(math.radians(q)) * lo, cz + math.sin(math.radians(q)) * lo) for q in (-70, -60, -48, -37)]
    out = [at(1.0, hi)[::2], (x0 + 27.0, z0 + 0.4), (x1 - 0.4, z0 + 0.4), (x1 - 0.4, near[-1][1])]
    for m, y in ((deck, 0.0), (ball, -0.45)):
        k.grid(m, [[(x, top + y, z) for x, z in line] for line in (near, out)], angle=20)
    k.grid(steel, [[(x, top + y, z) for x, z in near] for y in (-0.45, 0.42)], angle=20)
    k.grid(steel, [[(x, top + y, z) for x, z in out[:3]] for y in (-0.45, 0.42)], angle=20)
    k.poly(steel, *[(x, top + y, z) for (x, z), y in ((near[-1], -0.45), (out[-1], -0.45), (out[-1], 0.0), (near[-1], 0.0))])
    # The ball itself, and its three legs.
    k.ball(ball, R, (cx, y0 + 1.2 + R, cz), (1, 1, 1), 32, 20)
    for i in range(1, 8):                       # (The seams of its panels.)
        y = y0 + 1.2 + R - R * math.cos(math.pi * i / 8)
        r = R * math.sin(math.pi * i / 8) + 0.03
        k.pipe(steel, [(cx + math.cos(TAU * j / 28) * r, y, cz + math.sin(TAU * j / 28) * r) for j in range(29)], 0.05, 3, caps=False)
    for i in range(3):
        a = TAU * i / 3
        k.pipe(ball, [(cx + math.cos(a) * 12.2, g + 0.5, cz + math.sin(a) * 12.2), (cx + math.cos(a) * 11.6, y0 + 3.0, cz + math.sin(a) * 11.6), (cx + math.cos(a) * 9.6, y0 + 6.6, cz + math.sin(a) * 9.6)], [0.75, 0.62, 0.5], 10)
    # The planets, hung round it.
    sand_, tan_, rust_, sea, land, ice = mat("nh_planet_sand", 0xD9BE8C, 0.7), mat("nh_planet_tan", 0xA9764A, 0.7), mat("nh_planet_rust", 0xB0532F, 0.8), mat("nh_planet_sea", 0x2C62B4, 0.5), mat("nh_planet_land", 0x5E8A4A, 0.8), mat("nh_planet_ice", 0x8FD0DC, 0.6)
    planet(k, sand_, (cx - 13.4, g + 27.0, cz - 13.4), 3.2, [(-0.95, -0.72, tan_), (-0.5, -0.24, tan_), (0.08, 0.34, rust_), (0.52, 0.66, tan_), (0.84, 0.97, tan_)], 0.06)
    planet(k, sand_, (cx + 13.0, g + 24.5, cz - 13.0), 2.1, [(-0.7, -0.4, tan_), (0.2, 0.45, tan_)], 0.42, [(1.32, 1.66, tan_), (1.72, 2.15, sand_)])
    planet(k, sea, (cx + 14.6, g + 29.5, cz + 13.6), 1.7, [(0.9, 1.0, ball), (-1.0, -0.92, ball), (0.32, 0.62, land), (-0.5, -0.12, land)], 0.4)
    planet(k, rust_, (cx - 15.0, g + 25.0, cz + 6.5), 1.15, [(0.93, 1.0, ball), (-0.3, 0.05, tan_)], 0.4, segs=16)
    planet(k, ice, (cx - 14.6, g + 31.5, cz + 14.4), 1.9, [(-0.2, 0.2, ball)], 1.5, segs=18)
    planet(k, sea, (cx + 15.0, g + 20.0, cz + 2.5), 1.35, [(-0.35, -0.1, ice)], 0.5, segs=16)
    for x, y, z in ((-13.4, 30.2, -13.4), (13.0, 26.6, -13.0), (14.6, 31.2, 13.6), (-15.0, 26.1, 6.5), (-14.6, 33.4, 14.4), (15.0, 21.3, 2.5)):
        k.pipe(steel, [(cx + x, g + y, cz + z), (cx + x, y1, cz + z)], 0.03, 3, caps=False)
    k.poly(clear_, *[(x, y1, z) for x, z in oblong(x0, x1, z0, z1)])
    for ax, az in ((0, -1), (1, 0), (-1, 0)):
        O = facing(cx + ax * 18, cz + az * 18, ax, az)
        k.poly(clear_, O(-18, y0), O(18, y0), O(18, y1), O(-18, y1))
        for i in range(13):
            k.box(steel, (0.16 if i % 12 else 0.6, y1 - y0, 0.2 if i % 12 else 0.6), (mix(-18, 18, i / 12), y0, 0), O)
        for i in range(1, 11):
            k.box(steel, (36, 0.1, 0.12), (0, mix(y0, y1, i / 10) - 0.05, 0), O)
        for i in range(4):                      # (The bracing behind the glass, near the top.)
            s = -18 + i * 9
            k.pipe(steel, [O(s, y1, -2), O(s + 4.5, y1 - 3.4, -2), O(s + 9, y1, -2)], 0.16, 4)
        k.box(steel, (36, 0.3, 0.3), (0, y1 - 3.5, -2), O)
    shell(k, brick, 18, 60, -53.8, -44, g + 27, roof)

    # Behind: the older wings and courts, plain brick; the north-west block.
    for x0, x1, z0, z1, h in ((-47, 19, -91.5, -50, 7.4), (-60, 60, -46, -12, 23), (-75, 58, 24, 62, 25), (-20, 20, -12, 24, 21), (-99.5, -76, 0, 63, 24)):
        shell(k, brick, x0, x1, z0, z1, g + h, roof)
    W = facing(-101, 31, -1, 0)
    k.facade(brown, dark, W, -31, 40, g + 2.0, g + 22.5, 14, 4, (0.28, 0.22), 0.4)
    k.box(brown, (72, g + 2 + 1.5, 0.8), (4.5, -1.5, 0), W)
    k.cornice(band_, W, -31, 41, [(0, g + 22.5), (0.6, g + 23.2), (0.6, g + 24.4), (-0.6, g + 24.4), (-0.6, g + 23.9)])
    k.facade(brick, dark, facing(-14, -92, 0, -1), -33, 33, g + 0.5, g + 6.5, 12, 1, (0.3, 0.3), 0.3)

    # Columbus Avenue: a front like a canyon wall, worn into curves, with great soft-cornered windows in it.
    def cliff(u, v):
        z = mix(-50, 1, u)
        out = 86 + 7.0 * math.sin(u * 7.4 + 0.6) * (0.5 + 0.5 * v) + 4.0 * math.sin(u * 12.6 + v * 2.2 + 1.0) - 3.5 * v
        return (-out, mix(-1.5, g + 25.5, v), z)
    nu, nv = 84, 26
    holes = [(0.16, 0.55, 0.085, 0.24), (0.36, 0.34, 0.12, 0.27), (0.36, 0.8, 0.075, 0.11), (0.62, 0.62, 0.11, 0.25), (0.86, 0.42, 0.07, 0.24), (0.84, 0.82, 0.05, 0.09)]
    rows = []
    glazed = []
    for i in range(nv + 1):
        for j in range(nu + 1):
            u, v = j / nu, i / nv
            x, y, z = cliff(u, v)
            q = min(((u - a) / c) ** 4 + ((v - b) / d) ** 4 for a, b, c, d in holes)
            rows.append((x + 2.6 * (1 - ease((q - 0.35) / 0.9)), y, z))
            glazed.append(q)
    faces, panes = [], []
    for i in range(nv):
        for j in range(nu):
            f = (i * (nu + 1) + j, i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j)
            (panes if sum(glazed[v] for v in f) / 4 < 0.62 else faces).append(f)
    k.add(cave, rows, faces, 60)
    k.add(dark, rows, panes, 60)
    k.poly(cave, *[(rows[nv * (nu + 1) + j][0], g + 25.5, rows[nv * (nu + 1) + j][2]) for j in range(nu + 1)], (-60, g + 25.5, 1), (-60, g + 25.5, -50))
    for z in (-50, 1):
        x = rows[0 if z < 0 else nu][0]
        k.poly(cave, (x, -1.5, z), (-60, -1.5, z), (-60, g + 25.5, z), (cliff(0 if z < 0 else 1, 1)[0], g + 25.5, z))
    return k.node("natural-history", 9.0, 0.48, 10, True, True)


def warbird(k, body, dark, at, turn, size=1.0, swept=0.5, tail=None, prop=False):
    """A navy aircraft parked on its wheels: a rounded body, wings, tail and canopy."""
    P = put(at, turn, size)
    tail = tail or body
    y = 1.9
    secs = ((8.0, 0.06, 0.0), (6.2, 0.55, 0.0), (3.6, 0.85, 0.05), (0, 0.98, 0.1), (-4, 0.9, 0.1), (-7.4, 0.62, 0.15)) if not prop else ((4.4, 0.4, 0), (4.0, 0.8, 0), (2.4, 0.85, 0), (-0.5, 0.75, 0.1), (-4.6, 0.25, 0.3))
    k.grid(body, [[P(x, y + up + math.cos(TAU * j / 8) * r, math.sin(TAU * j / 8) * r) for j in range(8)] for x, r, up in secs], True, 50, True)
    a, b, span = (2.4, -2.6, 5.6) if not prop else (2.0, -0.4, 5.8)
    for e in (-1, 1):
        for m, x0, x1, z0, z1, sweep, yy in ((body, a, b, 0.5, span, swept * 6.5 if not prop else 0.4, y - 0.1), (tail, secs[-1][0] + 2.4, secs[-1][0] + 0.2, 0.3, 2.5, 1.4, y + 0.25)):
            tip = (x0 - x1) * 0.38
            k.add(m, [P(x0, yy, e * z0), P(x0 - sweep, yy, e * z1), P(x0 - sweep - tip, yy, e * z1), P(x1, yy, e * z0), P(x0 - 0.3, yy - 0.18, e * z0), P(x1 + 0.3, yy - 0.18, e * z0)], [(0, 1, 2, 3), (4, 1, 2, 5)], 30)
        k.box(dark, (0.3 * size, 1.2 * size, 0.25 * size), P(-1.2, 0, e * 1.3))
    x = secs[-1][0]
    k.add(tail, [P(x + 3.0, y + 0.8, 0.08), P(x + 0.6, y + 3.6, 0.03), P(x - 0.6, y + 3.6, 0.03), P(x + 0.1, y + 0.5, 0.08), P(x + 3.0, y + 0.8, -0.08), P(x + 0.6, y + 3.6, -0.03), P(x - 0.6, y + 3.6, -0.03), P(x + 0.1, y + 0.5, -0.08)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2)], 30)
    c = 3.9 if not prop else 0.9
    k.grid(dark, [[P(c + dx + math.cos(TAU * j / 8) * r * 1.9, y + h, math.sin(TAU * j / 8) * r) for j in range(8)] for h, r, dx in ((0.6, 0.62, 0), (1.15, 0.5, -0.1), (1.45, 0.18, -0.2))], True, 50, True)
    k.box(dark, (0.25 * size, 1.3 * size, 0.25 * size), P(secs[1][0] - 1.0, 0, 0))


def intrepid():
    # The aircraft carrier Intrepid at its pier, bow to the city: the flared bow under the flight deck, the slanted landing deck
    # out over its left side, the island with its masts and dishes, jets on the deck, and the white shed with the space shuttle.
    k = Kit()
    grey, light, dark, deck_ = mat("in_grey", 0x8E959B, 0.7, 0.15), mat("in_light", 0xA9AFB4, 0.7, 0.1), mat("in_dark", 0x2E3236, 0.6, 0.2), mat("in_deck", 0x6A6C6C, 0.92)
    red, line, white, tent = mat("in_red", 0x7A3630, 0.8), mat("in_line", 0xDAD8CF, 0.85), mat("in_white", 0xE6E7E6, 0.5), mat("in_tent", 0xE9EAE8, 0.75)
    blue, tan, pier = mat("in_blue", 0x33496E, 0.45, 0.2), mat("in_orange", 0xC4552E, 0.6), mat("in_pier", 0x9C9A92, 0.92)
    D = g + 16.6                                # (The flight deck, over the water.)
    # The hull: rounds of points from the keel up to the hangar deck's edge, stern to bow; the bow leans out over the water.
    def hull(x, w0, w1, low=0.0):
        """w0: half its width at the water, w1: at the top. """
        pts = [(w0 * 0.86, -1.6), (w0, g), (w0 + (w1 - w0) * 0.25, g + 4), (w0 + (w1 - w0) * 0.6, g + 8.5), (w1, g + 12.6)]
        return [(x + low * (g + 12.6 - y) / 12, y, e * w) for e, seq in ((-1, pts[::-1]), (1, pts)) for w, y in seq]
    stations = [(-129, 7.0, 12.0, 5.0), (-122, 10.5, 13.5, 3.0), (-100, 13.4, 14.3, 0), (-50, 14.0, 14.4, 0), (40, 14.0, 14.4, 0), (72, 12.0, 14.2, 0), (98, 8.2, 13.6, -1), (118, 4.0, 12.2, -4), (130, 1.2, 9.8, -9), (137.5, 0.15, 6.5, -14)]
    k.grid(grey, [hull(*s) for s in stations], angle=40)
    for s in (stations[0], stations[-1]):
        k.poly(grey, *hull(*s))
    k.grid(red, [[(p[0], y, p[2] * 1.004) for y, p in ((g - 0.4, h[3]), (g + 0.9, h[3]))] for h in (hull(*s) for s in stations)], angle=40)
    k.grid(red, [[(p[0], y, p[2] * 1.004) for y, p in ((g - 0.4, h[-4]), (g + 0.9, h[-4]))] for h in (hull(*s) for s in stations)], angle=40)
    for e in (-1, 1):                           # (Its anchors, and rows of ports along the hull.)
        k.box(dark, (0.5, 3.0, 0.5), (124.2, g + 7.6, e * 6.9), None, 0.9)
        k.box(dark, (2.2, 0.6, 0.6), (124.0, g + 7.2, e * 6.7))
        S = facing(-10, e * 14.2, 0, e)
        for i in range(34):
            k.box(dark, (0.7, 0.7, 0.3), (mix(-92, 58, i / 33) * (1 if e < 0 else -1), g + 9.8, -0.1), S)
    # The hangar's sides, set back under the deck, with its big roller doors; the gallery hung along the deck's edge.
    walls(k, light, RECT(-124, 122, -13.6, 13.6), g + 12.4, D - 0.9)
    for e in (-1, 1):
        S = facing(-10, e * 13.62, 0, e)
        for i in range(12):
            k.box(dark, (9.0, 2.6, 0.14), (mix(-104, 104, i / 11), g + 12.9, 0), S)
        k.box(grey, (212, 0.9, 1.8), (0, g + 12.2, 0.8), S)
        for i in range(9):                      # (Tubs for the guns, hung out from it.)
            s = mix(-98, 98, i / 8)
            x, z = -10 + (s if e > 0 else -s), e * 16.4
            k.turned(grey, [(0.6, D - 4.4), (2.0, D - 3.0), (2.2, D - 1.8), (2.0, D - 1.8), (2.0, D - 2.8), (0.05, D - 2.8)], 10, (x, 0, z))
            k.pipe(dark, [(x, D - 2.4, z), (x + 0.6, D - 1.0, z + e * 2.2)], 0.09, 4)
    # The flight deck, on its mapped line.
    edge = [(-131, -10), (-127, 18), (-112, 17), (-95, 17), (-80, 17.5), (-73, 30), (-56, 30), (-56, 24), (-36, 21), (-8, 19), (20, 19), (40, 19.5), (52, 17.5), (100, 18), (118, 17), (134, 17), (138, 15), (138.5, -12.5), (134, -15), (30, -16), (28, -28), (3, -29.5), (-20, -28.5), (-70, -21), (-110, -14)]
    for y in (D,):
        k.poly(deck_, *[(x, y, z) for x, z in edge])
        k.poly(dark, *[(x, y - 1.5, z) for x, z in edge])
    k.grid(light, [[(x, y, z) for x, z in edge] for y in (D - 1.5, D)], True, 20)
    k.grid(light, [[(x * q, y, z * q) for x, z in edge[13:20]] for y, q in ((D - 1.5, 1.0), (g + 12.6, 0.955))], angle=30)
    for x, z0, z1 in ((138.4, 9.6, 11.4), (138.4, -8.0, -6.2)):
        k.add(light, [(x, D - 0.1, z0), (x, D - 0.1, z1), (x + 8.5, D - 1.2, (z0 + z1) / 2 + 0.3), (x + 8.5, D - 1.2, (z0 + z1) / 2 - 0.3), (x, D - 1.4, z0), (x, D - 1.4, z1)], [(0, 1, 2, 3), (4, 5, 2, 3), (0, 4, 3), (1, 5, 2)], 20)
    # Its painted lines: the slanted landing strip, the two catapults at the bow.
    def stripe(a, b, w):
        t = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
        k.poly(line, *[(p[0] - t[1] * q, D + 0.05, p[1] + t[0] * q) for p, q in ((a, -w), (b, -w), (b, w), (a, w))])
    for q in (-9.5, 0, 9.5):
        stripe((-122, 3 + q), (22, -16.5 + q), 0.45 if q else 0.25)
    for z in (-7.2, 9.6):
        stripe((66, z), (136, z), 0.35)
    # The island: bridge decks stepping up, the funnel, a lattice mast with its dishes and a tall pole.
    def deckhouse(x0, x1, z0, z1, y0, y1, windows=False):
        walls(k, light, RECT(x0, x1, z0, z1), y0, y1, grey)
        k.band(grey, RECT(x0, x1, z0, z1), [(0, y1 - 0.2), (0.7, y1 - 0.1), (0.7, y1 + 0.1), (0, y1 + 0.1)])
        if windows:
            k.band(dark, RECT(x0, x1, z0, z1), [(0.02, y1 - 1.6), (0.04, y1 - 1.6), (0.04, y1 - 0.7), (0.02, y1 - 0.7)])
    deckhouse(-3, 34, 9.5, 18, D, D + 3.2)
    deckhouse(0, 32, 10, 17.6, D + 3.2, D + 6.4)
    deckhouse(12, 31, 10.2, 17.2, D + 6.4, D + 9.4, True)
    deckhouse(17, 29, 10.8, 16.6, D + 9.4, D + 12.2, True)
    k.box(grey, (11, 8.6, 5.6), (4.5, D + 6.4, 13.8), None, 0.86)
    k.box(dark, (8.6, 0.5, 4.2), (4.5, D + 15.0, 13.8))
    for e in (-1, 1):
        for q in (-1, 1):
            k.pipe(light, [(15 + e * 1.8, D + 9.4, 13.8 + q * 1.8), (15 + e * 0.4, D + 27, 13.8 + q * 0.4)], 0.16, 4)
    for y in (13, 16.5, 20, 23.5):
        r = mix(1.8, 0.4, (y - 9.4) / 17.6)
        k.pipe(light, [(15 + a * r, D + y, 13.8 + b * r) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))], 0.1, 4)
    for y, w, h in ((21.5, 6.5, 2.4), (25.5, 4.2, 1.6)):
        k.box(dark, (0.35, h, w), (16.2, D + y, 13.8))
        k.box(light, (3.6, 0.25, 3.6), (15, D + y - 0.8, 13.8))
    k.box(light, (0.3, 0.3, 11), (15, D + 19, 13.8))
    k.pipe(light, [(15, D + 27, 13.8), (15, D + 34, 13.8)], [0.2, 0.06], 5)
    k.turned(dark, [(0.1, D + 13.2), (1.6, D + 13.6), (2.0, D + 14.6), (1.9, D + 14.6), (0.1, D + 13.8)], 12, (24, 0, 13.8))
    # The two twin guns fore and aft of it.
    for x in (40, -10):
        k.box(grey, (4.6, 2.6, 4.0), (x, D, 14.4), None, 0.9)
        for q in (-0.7, 0.7):
            k.pipe(grey, [(x + (2 if x > 0 else -2), D + 1.7, 14.4 + q), (x + (7 if x > 0 else -7), D + 2.6, 14.4 + q)], 0.14, 5)
    # The shuttle's shed on the after deck, ribbed white cloth over an arch; a smaller cover before it.
    T = [(-13.8, 0), (-13.8, 6.0), (-10.4, 10.4), (-4, 12.6), (3, 12.6), (9.0, 10.4), (12.4, 6.0), (12.4, 0)]
    for i in range(9):
        x = mix(-124, -58, i / 8)
        k.grid(light, [[(x + e, D + y * 1.01, z * 1.006) for z, y in T] for e in (-0.18, 0.18)], angle=20)
    k.grid(tent, [[(x, D + y, z) for z, y in T] for x in (-124, -102, -80, -58)], angle=20)
    for x in (-124, -58):
        k.poly(tent, *[(x, D + y, z) for z, y in T])
    k.box(tent, (30, 5.4, 15), (-29, D, 7.6), None, 0.96)
    # What stands on the deck.
    for x, z, turn, size, m, t, sw, prop in (
            (126, 8, 0.25, 1.0, white, tan, 0.6, False), (124, -6, -0.2, 1.05, light, blue, 0.55, False), (108, 10, 0.7, 0.95, blue, blue, 0.2, True), (106, -8, -0.6, 1.0, white, blue, 0.7, False),
            (90, 9, 0.6, 1.0, light, red, 0.5, False), (88, -9, -0.7, 0.9, blue, line, 0.2, True), (72, 9.5, 0.7, 1.0, white, red, 0.6, False), (70, -8, -0.6, 1.1, light, dark, 0.7, False),
            (52, 9, 0.8, 0.95, light, tan, 0.5, False), (50, -8.5, -0.6, 1.0, white, blue, 0.6, False), (32, -6, -0.7, 1.0, blue, blue, 0.2, True), (12, -12, -0.5, 1.05, light, red, 0.7, False), (-8, -14, -0.4, 1.0, white, tan, 0.5, False), (-30, -12, -0.4, 1.0, light, blue, 0.5, False)):
        warbird(k, m, dark, (x, D, z), turn, size, sw, t, prop)
    # The pier alongside, its long shed; on its far end a white needle-nosed airliner; the black submarine beyond.
    k.box(pier, (276, g + 1.6 + 1.5, 26), (0, -1.5, -45))
    P = put((-86, g + 1.6, -46), 0, 1.0)
    y = 5.6
    k.grid(white, [[P(x, y + up + math.cos(TAU * j / 10) * r, math.sin(TAU * j / 10) * r) for j in range(10)] for x, r, up in ((31, 0.05, -1.2), (27, 0.7, -0.5), (22, 1.35, 0), (0, 1.45, 0), (-18, 1.4, 0.1), (-31, 0.15, 0.9))], True, 50, True)
    for e in (-1, 1):
        k.add(white, [P(x, y - 0.7, e * z) for x, z in ((15, 1.0), (6, 3.4), (-6, 6.6), (-15, 12.4), (-19, 12.8), (-22, 1.0))], [(0, 1, 2, 3, 4, 5)], 30)
        for q in (5.0, 7.2):
            k.box(light, (8.5, 1.5, 1.9), P(-15.5, y - 2.5, e * q))
        k.pipe(dark, [P(-8, 0, e * 3.8), P(-8, y - 0.8, e * 3.8)], 0.3, 5)
    k.pipe(dark, [P(14, 0, 0), P(14, y - 1, 0)], 0.25, 5)
    k.add(white, [P(x, y + h, e) for e in (0.14, -0.14) for x, h in ((-13, 1.3), (-24, 8.6), (-28, 8.6), (-29, 1.0))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2)], 30)
    k.grid(dark, [[(x, g + up + math.cos(TAU * j / 10) * r, -70 + math.sin(TAU * j / 10) * r) for j in range(10)] for x, r, up in ((110, 0.3, 0.6), (104, 2.4, 0.4), (88, 4.0, 0.0), (40, 4.0, 0.0), (26, 2.2, 0.2), (15, 0.3, 0.4))], True, 50, True)
    k.box(dark, (9, 5.4, 1.8), (62, g + 3.0, -70), None, 0.86)
    k.box(dark, (14, 3.6, 4.4), (92, g + 2.4, -70), None, 0.7)
    for x in (60, 63):
        k.pipe(dark, [(x, g + 8, -70), (x, g + 12.5, -70)], 0.12, 5)
    return k.node("intrepid", 7.0, 0.5, 10, False, True)

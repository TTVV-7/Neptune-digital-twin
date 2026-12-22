"""Vancouver's landmarks for City Drive, one node each, which src/drive-app/city/landmarks.js puts
where OpenStreetMap has them (in place of their plain footprints).

    ~/bl/bin/python scripts/blender/city-landmarks.py OUT_DIR/landmarks.glb
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit OUT_DIR/landmarks.glb

Each is modelled from its real size, standing on y = 0, its long side along x, in metres:
- lions_gate_tower: one of the Lions Gate Bridge's two green steel towers, 111 m from the water,
  its legs either side of the deck (the deck and cables are drawn by the page from the city file).
- harbour_centre: the 146 m tower with the round lookout on top, on its podium.
- canada_place: the cruise ship pier: the terminal along it, the five white sails, the hotel.
- science_world: the geodesic dome on its base by False Creek.
- bc_place: the stadium: its bowl, the fabric roof and the ring of masts that holds it up.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, clamp, ease, mix  # noqa: E402

from mathutils import Vector  # noqa: E402

OUT = sys.argv[-1] if sys.argv[-1].endswith(".glb") else "landmarks.glb"


def lions_gate_tower():
    k = Kit()
    green = mat("bridge_green", 0x5F9474, 0.55, 0.1)
    dark = mat("bridge_dark", 0x47705A, 0.6, 0.1)
    pier = mat("pier", 0xB9B5AA, 0.9)
    across, foot, top = 9.5, 9.0, 111.0
    wide = lambda y: mix(2.3, 1.5, (y - foot) / (top - foot))  # noqa: E731
    deep = lambda y: mix(1.7, 1.15, (y - foot) / (top - foot))  # noqa: E731
    k.box(pier, (10, 4, 28), (0, 0, 0), taper=0.96)
    for z in (-across, across):
        k.box(pier, (8, 5, 6.6), (0, 4, z), taper=0.84)
        # A leg: four corner angles standing proud of recessed plates, a joint every few metres.
        levels = [foot + (top - foot) * i / 17 for i in range(18)]
        section = lambda y: [(a * wide(y) * p, b * deep(y) * q) for a, b, p, q in ((-1, -1, 1, 1), (-1, -1, 0.55, 1), (-1, -1, 0.55, 0.86), (1, -1, 0.55, 0.86), (1, -1, 0.55, 1), (1, -1, 1, 1), (1, -1, 1, 0.5), (1, -1, 0.9, 0.5), (1, 1, 0.9, 0.5), (1, 1, 1, 0.5), (1, 1, 1, 1), (1, 1, 0.55, 1), (1, 1, 0.55, 0.86), (-1, 1, 0.55, 0.86), (-1, 1, 0.55, 1), (-1, 1, 1, 1), (-1, 1, 1, 0.5), (-1, 1, 0.9, 0.5), (-1, -1, 0.9, 0.5), (-1, -1, 1, 0.5))]  # noqa: E731
        k.grid(green, [[(x, y, z + d) for x, d in section(y)] for y in levels], True, 20)
        for y in levels[1:-1]:
            k.box(dark, (wide(y) * 2 + 0.24, 0.45, deep(y) * 2 + 0.24), (0, y - 0.2, z))
        k.box(green, (5.4, 1.2, 4.4), (0, foot, z))
        # The saddle and its stepped cap.
        k.box(dark, (4.0, 1.2, 3.3), (0, top, z))
        k.box(green, (3.4, 1.5, 2.8), (0, top + 1.2, z), taper=0.8)
        k.pipe(dark, [(0, top + 2.7, z), (0, top + 5.2, z)], 0.18, 6, 0.08)

    def strut(y, h):
        # A portal between the legs: its two chords and the lattice between, curved braces under it.
        z = across - deep(y)
        for e in (-1.05, 1.05):
            for v in (0, h):
                k.box(green, (0.5, 0.6, z * 2), (e, y + v - 0.3, 0))
            n = 6
            for i in range(n):
                a, b = mix(-z, z, i / n), mix(-z, z, (i + 1) / n)
                k.pipe(green, [(e, y, a), (e, y + h, b)], 0.17, 4)
                k.pipe(green, [(e, y + h, a), (e, y, b)], 0.17, 4)
        for v in (0, h):
            k.box(dark, (2.4, 0.2, z * 2), (0, y + v - 0.1, 0))
        for s in (-1, 1):
            curve = [(0, y - 3.6 * (1 - math.sin(q)), s * (z - 3.6 * (1 - math.cos(q)))) for q in [math.pi / 2 * j / 6 for j in range(7)]]
            for e in (-0.9, 0.9):
                k.pipe(green, [(e, b, c) for _, b, c in curve], 0.26, 4)

    def cross(y0, y1):
        for e in (-0.8, 0.8):
            for s in (-1, 1):
                k.pipe(green, [(e, y0, s * (across - deep(y0))), (e, y1, -s * (across - deep(y1)))], 0.42, 4, angle=30)
        k.box(dark, (2.1, 1.8, 1.8), (0, (y0 + y1) / 2 - 0.9, 0))

    for y, h in ((30, 2.4), (49, 3.4), (79, 3.0), (94, 2.4), (106, 3.4)):
        strut(y, h)
    for y0, y1 in ((10.5, 29.6), (32.8, 48.6), (82.4, 93.6), (96.8, 105.6)):
        cross(y0, y1)
    return k.node("lions_gate_tower", 5.0, 0.45, 14)


def harbour_centre():
    k = Kit()
    concrete = mat("hc_concrete", 0xD0C8B8, 0.85)
    glass = mat("hc_glass", 0x5F7D8E, 0.12, 0.4)
    white = mat("hc_white", 0xECEAE4, 0.6)
    lookout = mat("hc_lookout", 0x3A4C58, 0.12, 0.5)
    bronze = mat("hc_gold", 0xB9915A, 0.4, 0.3)
    roof = mat("hc_roof", 0x8E8A82, 0.95)
    dark = mat("hc_dark", 0x35383A, 0.8)
    # The podium: the shops' glass at the street, the old store's floors over it, the terrace.
    k.tower(white, glass, (80, 6, 78), (0, 0, 0), 14, 14, 1, (0.05, 0.1), 0.9)
    k.tower(concrete, glass, (81, 18, 79), (0, 6, 0), 20, 20, 4, (0.17, 0.24), 0.45, roof=roof)
    k.box(white, (83, 0.7, 81), (0, 5.8, 0))
    k.tower(concrete, glass, (56, 9, 54), (0, 24, 0), 14, 13, 2, (0.12, 0.22), 0.4, roof=roof)
    rnd = random.Random(3)
    for _ in range(16):
        x, z = rnd.choice([(rnd.uniform(-37, 37), rnd.choice([-1, 1]) * rnd.uniform(30, 36)), (rnd.choice([-1, 1]) * rnd.uniform(31, 37), rnd.uniform(-35, 35))])
        k.box(dark if rnd.random() < 0.3 else white, (rnd.uniform(1.5, 4), rnd.uniform(1, 2.2), rnd.uniform(1.5, 4)), (x, 24, z))
    # The tower: ribs of concrete the whole way up, windows set back between them.
    w, l, high = 30.0, 25.0, 76.0
    k.tower(concrete, glass, (w, high, l), (0, 33, 0), 11, 9, 22, (0.15, 0.17), 0.7, roof=roof)
    for F, half, n in ((Frame((w / 2, 33, 0), (0, 1), (1, 0)), l / 2, 9), (Frame((-w / 2, 33, 0), (0, 1), (-1, 0)), l / 2, 9), (Frame((0, 33, l / 2), (1, 0), (0, 1)), w / 2, 11), (Frame((0, 33, -l / 2), (1, 0), (0, -1)), w / 2, 11)):
        for i in range(n + 1):
            k.box(concrete, (0.75, high + 1.6, 0.8), (mix(-half, half, i / n), 0, 0.35), F)
    k.box(concrete, (19, 6, 16), (0, 109, 0))
    # The shaft over it that carries the lookout, its lifts running up outside in glass.
    k.turned(concrete, [(6.6, 109), (6.6, 131)], 8, turn=math.pi / 8, angle=20)
    for z in (-1, 1):
        k.box(glass, (4.4, 125, 2.4), (0, 9, z * (l / 2 + 1.7)))
        for x in (-2.3, 0, 2.3):
            k.box(white, (0.35, 126, 0.35), (x, 9, z * (l / 2 + 3.0)))
        for y in range(14, 134, 6):
            k.box(white, (5.0, 0.35, 2.9), (0, y, z * (l / 2 + 1.7)))
        k.box(white, (5.4, 1.4, 6.0), (0, 134, z * (l / 2 + 0.2)))
        k.box(bronze, (3.6, 3.2, 2.6), (0, 62 if z > 0 else 101, z * (l / 2 + 1.9)))
    # The lookout: a saucer 41 m across, two decks of leaning glass between rings, lights under its rim.
    n = 48
    k.turned(concrete, [(6.6, 129), (9, 130.5), (14.5, 131.6)], n)
    k.turned(white, [(14.5, 131.6), (19.6, 133.4), (20.3, 133.8), (20.3, 134.5), (19.6, 134.6)], n)
    k.turned(lookout, [(19.4, 134.6), (20.0, 137.2)], n)
    k.turned(white, [(19.9, 137.2), (20.7, 137.3), (20.7, 138.0), (19.7, 138.1)], n)
    k.turned(lookout, [(19.4, 138.1), (18.6, 140.8)], n)
    k.turned(white, [(18.6, 140.8), (19.3, 140.9), (19.3, 141.6), (17, 141.9)], n)
    k.turned(roof, [(17, 141.9), (10, 142.6), (9, 142.6)], n)
    k.turned(white, [(9, 142.6), (9, 145.4), (8.4, 145.8), (0, 146)], 24)
    for i in range(n):
        F = around(TAU * i / n, 0)
        k.pipe(white, [F(0, 134.5, 19.55), F(0, 137.3, 20.12)], 0.11, 4)
        k.pipe(white, [F(0, 138.0, 19.5), F(0, 140.9, 18.7)], 0.11, 4)
        if i % 2:
            k.pipe(concrete, [F(0, 129.4, 7), F(0, 131.2, 14.2), F(0, 133.2, 19)], 0.3, 4)
    k.pipe(white, [(0, 146, 0), (0, 152, 0), (0, 162, 0)], [0.7, 0.42, 0.1], 8)
    for a in range(5):
        F = around(TAU * a / 5, 5.5)
        k.pipe(white, [F(0, 145.8, 0), F(0, 149 + a % 3, 0)], 0.12, 4)
    return k.node("harbour_centre", 5.0, 0.42, 14)


def canada_place():
    k = Kit()
    white = mat("cp_white", 0xF1F1EC, 0.7)
    cloth = mat("cp_sail", 0xFCFCF9, 0.6)
    grey = mat("cp_grey", 0xB4B8BA, 0.75)
    glass = mat("cp_glass", 0x4B6B7A, 0.12, 0.45)
    dark = mat("cp_dark", 0x33393D, 0.7)
    steel = mat("cp_mast", 0xE8E8E4, 0.45, 0.2)
    deck = mat("cp_deck", 0xB7A88E, 0.95)
    roof = mat("cp_roof", 0xC9CBC8, 0.95)
    # The pier on its piles, the ships' berth floor behind columns, the hall's long glass over it.
    x0, x1 = -250.0, 246.0
    k.box(grey, (x1 - x0, 5.0, 92), ((x0 + x1) / 2, -2.2, 0))
    for s in (-1, 1):
        F = Frame((0, 0, s * 44), (1, 0), (0, s))
        k.poly(dark, F(x0, 2.8, 0), F(x1, 2.8, 0), F(x1, 8.2, 0), F(x0, 8.2, 0))
        n = 62
        for i in range(n + 1):
            k.box(white, (0.9, 5.4, 0.9), (mix(x0 + 1, x1 - 1, i / n), 2.8, 2.4), F)
        k.box(white, (x1 - x0, 0.9, 4.4), ((x0 + x1) / 2, 8.2, 1.4), F)
        k.facade(white, glass, F, x0, x1, 9.1, 14.2, 82, 1, (0.05, 0.1), 0.5)
        k.box(white, (x1 - x0 + 4, 0.8, 8), ((x0 + x1) / 2, 14.2, 1.8), F)
        # The promenade's rail and its lamps.
        k.pipe(steel, [F(x0, 16.2, 5.4), F(x1, 16.2, 5.4)], 0.07, 4)
        k.pipe(steel, [F(x0, 15.6, 5.4), F(x1, 15.6, 5.4)], 0.04, 3)
        for i in range(100):
            k.box(steel, (0.09, 1.2, 0.09), (mix(x0, x1, i / 99), 15.0, 5.4), F)
        for i in range(18):
            q = mix(x0 + 14, x1 - 14, i / 17)
            k.pipe(steel, [F(q, 15, 4.4), F(q, 20, 4.4)], 0.09, 4)
            k.ball(white, 0.42, F(q, 20.3, 4.4), segs=6, rings=4)
    k.poly(deck, (x0, 15.12, -49), (x1, 15.12, -49), (x1, 15.12, 49), (x0, 15.12, 49))
    # Its bow: rounded like a ship's, decks one over another.
    for y, r, m in ((2.8, 45, grey), (8.2, 47, white), (14.2, 49, white)):
        k.turned(m, [(0, y), (1, y), (1, y + 0.9), (0, y + 0.9)], 28, (x1, 0, 0), (9.5 if r > 45 else 8, r), -math.pi / 2, math.pi / 2)
    for y0, y1 in ((3.6, 8.2), (9.1, 14.2)):
        k.turned(glass, [(0.92, y0), (0.92, y1)], 28, (x1, 0, 0), (8, 45), -math.pi / 2, math.pi / 2)
    rim = [(x1 + math.cos(a) * 9.2, 16.2, math.sin(a) * 48.4) for a in [mix(-math.pi / 2, math.pi / 2, i / 28) for i in range(29)]]
    k.pipe(steel, rim, 0.07, 4)
    for x, y, z in rim:
        k.box(steel, (0.09, 1.2, 0.09), (x, 15, z))
    # The hall under the sails: glass between white frames, a flat roof out to its eaves.
    k.tower(white, glass, (190, 7.0, 58), (150, 15.0, 0), 44, 14, 1, (0.05, 0.12), 0.5, roof=roof)
    k.tower(white, glass, (210, 5.4, 60), (-62, 15.0, 0), 46, 14, 1, (0.08, 0.25), 0.4, roof=roof)
    for i in range(14):
        k.box(grey, (5, 1.6, 3), (-155 + i * 14.5, 20.4, 12 if i % 2 else -14))
    # The five sails: each pulled up at a pair of masts, sagging between them, falling in a hollow
    # curve to the valleys it shares with its neighbours and to its scalloped edges.
    half, run, mast, edge = 17.5, 66, 14.0, 33.0
    first = 80.0
    for c in range(5):
        xc = first + c * half * 2
        rows = []
        for i in range(29):
            e = -1 + 2 * i / 28
            row = []
            for j in range(41):
                q = -1 + 2 * j / 40
                z = q * edge
                a = abs(z)
                along = 1 - 0.24 * (1 - (a / mast) ** 2) if a < mast else ((edge - a) / (edge - mast)) ** 1.55
                peak = (1 - abs(e)) ** (1.75 if a < mast else mix(1.75, 1.25, (a - mast) / (edge - mast)))
                valley = 5.0 * (1 - max(0, (a - mast) / (edge - mast)) ** 1.4) + 1.6
                # Its outer edges cut in between the corners.
                pull = max(0, (a - mast) / (edge - mast)) ** 3
                row.append((xc + e * half, 21.8 + valley + 23.5 * peak * along * (1 - 0.0 * pull), z * (1 - 0.13 * pull * (1 - e * e))))
            rows.append(row)
        k.grid(cloth, rows, angle=80)
        for s in (-1, 1):
            k.pipe(steel, [(xc, 22, s * mast), (xc, 54.5, s * mast)], 0.55, 8, 0.3)
            k.ball(steel, 0.5, (xc, 54.6, s * mast), segs=8, rings=5)
            for e in (-1, 1):
                k.pipe(steel, [(xc, 53.8, s * mast), (xc + e * half * 0.96, 22.2, s * (edge + 1))], 0.09, 3)
                k.pipe(steel, [(xc + e * half, 23.4, s * edge), (xc + e * half, 15, s * (edge + 7))], 0.2, 4)
            k.pipe(steel, [(xc, 54, s * mast), (xc, 15, s * (edge + 9))], 0.11, 3)
        # The seams of the cloth.
        for e in (-0.5, 0.5):
            i = round((e + 1) * 14)
            k.pipe(cloth, [(x, y + 0.08, z) for x, y, z in rows[i][::2]], 0.12, 3)
    for e in range(6):
        k.pipe(steel, [(first - half + e * half * 2, 28.4 if a < mast else 21.8 + 5.0 * (1 - ((a - mast) / (edge - mast)) ** 1.4) + 1.6, z) for z in [mix(-edge, edge, i / 16) for i in range(17)] for a in [abs(z)]], 0.18, 4)
    # The hotel at the land end: a white slab of bays, its ends stepped down, and the office tower by it.
    k.tower(white, glass, (52, 60, 24), (-214, 15, 20), 16, 7, 19, (0.1, 0.22), 0.8, roof=roof)
    k.tower(white, glass, (38, 66, 18), (-214, 15, 20), 12, 5, 21, (0.1, 0.22), 0.6, roof=roof)
    k.tower(white, glass, (12, 44, 26), (-184, 15, 20), 4, 8, 14, (0.1, 0.22), 0.8, roof=roof)
    k.turned(white, [(8.4, 15), (8.4, 20)], 20, (-214, 0, 33))
    for f in range(18):
        y = 20 + f * 3.0
        k.turned(glass, [(7.6, y), (7.6, y + 2.2)], 20, (-214, 0, 32))
        k.turned(white, [(7.6, y + 2.2), (8.1, y + 2.2), (8.1, y + 3.0), (7.6, y + 3.0)], 20, (-214, 0, 32))
    k.turned(white, [(8.1, 74), (5, 75), (0, 75.5)], 20, (-214, 0, 32))
    k.tower(grey, glass, (44, 40, 22), (-212, 15, -24), 14, 7, 12, (0.03, 0.16), 0.25, roof=roof)
    for x, z in ((-222, 18), (-206, 22), (-218, -22), (-205, -26)):
        k.box(grey, (7, 3.2, 6), (x, 81 if z > 0 else 55, z))
    return k.node("canada_place", 7.0, 0.45, 12)


def science_world():
    k = Kit()
    rnd = random.Random(5)
    tones = [mat("sw_silver", 0xD3D9DD, 0.22, 0.35), mat("sw_silver2", 0xB4BEC5, 0.2, 0.4), mat("sw_silver3", 0xE6EAEC, 0.28, 0.25)]
    frame = mat("sw_strut", 0x9AA3A8, 0.4, 0.2)
    lamp = mat("sw_lamp", 0xFFF4DC, 0.4, 0, 0xFFE9BE, 0.6)
    white = mat("sw_base", 0xE9E9E4, 0.7)
    glass = mat("sw_glass", 0x4F7486, 0.12, 0.45)
    blue = mat("sw_blue", 0x2F6FA5, 0.5)
    roof = mat("sw_roof", 0xBFC1BD, 0.95)
    # The dome: a twenty-sided solid with each side cut in six, pushed out to a ball 47 m across. Every
    # triangle is a shallow pyramid of polished steel in its frame, a lamp at every corner.
    R, up = 23.5, 30.0
    t = (1 + math.sqrt(5)) / 2
    V = [Vector(p).normalized() for p in ((-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1))]
    sides = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    n = 6
    corners = {}
    at = lambda v: (v.x, v.y + up, v.z)  # noqa: E731
    for a, b, c in sides:
        P = lambda i, j, a=a, b=b, c=c: ((V[a] * (n - i - j) + V[b] * i + V[c] * j) / n).normalized() * R  # noqa: E731
        cells = [(P(i, j), P(i + 1, j), P(i, j + 1)) for i in range(n) for j in range(n - i)] + [(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)) for i in range(n) for j in range(n - i - 1)]
        for tri in cells:
            mid = sum(tri, Vector()) / 3
            for v in tri:
                corners[tuple(round(e, 2) for e in v)] = v
            if mid.y < -R * 0.86:
                continue
            inner = [mid + (v - mid) * 0.9 for v in tri]
            for q in range(3):
                w = (q + 1) % 3
                k.poly(frame, at(tri[q] * 1.004), at(tri[w] * 1.004), at(inner[w] * 0.998), at(inner[q] * 0.998))
            peak = mid * 1.022
            m = rnd.choice(tones)
            for q in range(3):
                k.poly(m, at(inner[q] * 0.998), at(inner[(q + 1) % 3] * 0.998), at(peak))
    for v in corners.values():
        if v.y > -R * 0.8:
            k.ball(lamp, 0.36, at(v * 1.012), segs=5, rings=3)
    # What it stands on: a ring of legs, the round hall under it, the wings round about, the glass front.
    for i in range(16):
        F = around(TAU * i / 16, 0)
        k.pipe(white, [F(0, 0, 21), F(0, 13.6, 17.5)], 0.6, 8)
    k.turned(glass, [(17, 7), (17, 12)], 48)
    k.turned(white, [(17, 12), (19, 12.2), (19, 13.2), (14, 13.4)], 48)
    k.turned(white, [(33.5, 0), (33.5, 1.0)], 48)
    n = 32
    for i in range(n):
        F = around(TAU * i / n, 33 * math.cos(math.pi / n))
        w = 33 * math.sin(math.pi / n)
        k.facade(white, glass if i % 8 else blue, F, -w, w, 0.6, 7.4, 2, 1, (0.05, 0.08), 0.4)
    k.turned(white, [(33, 7.4), (34.4, 7.5), (34.4, 8.4), (33.6, 8.5), (33.6, 8.1)], 64)
    k.turned(roof, [(33.6, 8.1), (0, 8.2)], 48)
    k.tower(white, glass, (26, 6.4, 34), (36, 0, 4), 7, 9, 1, (0.05, 0.1), 0.4, turn=0.12, roof=roof)
    k.tower(blue, glass, (20, 9, 16), (-34, 0, 14), 5, 4, 2, (0.08, 0.14), 0.4, turn=-0.3, roof=roof)
    k.box(white, (12, 0.6, 9), (0, 5.2, 36))
    for x in (-5, 5):
        k.pipe(white, [(x, 0, 39.4), (x, 5.2, 39.4)], 0.22, 8)
    for i in range(8):
        a = TAU * (i + 0.3) / 8
        k.box(frame, (3, 1.5, 2.2), (math.cos(a) * 26.5, 8.2, math.sin(a) * 26.5))
    # The rail along its deck by the water.
    for i in range(60):
        a = TAU * i / 60
        k.box(frame, (0.1, 1.1, 0.1), (math.cos(a) * 34, 8.4, math.sin(a) * 34))
    k.turned(frame, [(33.95, 9.45), (34.05, 9.55), (33.95, 9.6)], 60)
    return k.node("science_world", 6.0, 0.5, 14)


def bc_place():
    k = Kit()
    cloth = mat("bc_white", 0xF6F6F2, 0.55)
    grey = mat("bc_grey", 0xB6B4AE, 0.85)
    glass = mat("bc_glass", 0x4C6E80, 0.12, 0.45)
    panel = mat("bc_panel", 0xD7DEE2, 0.35, 0.1)
    dark = mat("bc_dark", 0x3A3E41, 0.8)
    mast = mat("bc_mast", 0xECECE8, 0.45, 0.2)
    a, b = 112.0, 94.0
    n = 72
    scale = (a, b)

    def bay(i, q=1.0, of=n):
        t0, t1 = TAU * i / of, TAU * (i + 1) / of
        p, r = (math.cos(t0) * a * q, math.sin(t0) * b * q), (math.cos(t1) * a * q, math.sin(t1) * b * q)
        w = math.dist(p, r)
        t = ((r[0] - p[0]) / w, (r[1] - p[1]) / w)
        return Frame(((p[0] + r[0]) / 2, 0, (p[1] + r[1]) / 2), t, (t[1], -t[0])), w

    # The bowl: the concourse's glass at the street behind leaning piers, a deep concrete ring, the
    # lit panels that wrap it, the ring beam.
    k.turned(dark, [(0.93, 0), (0.93, 9)], n, scale=scale)
    for i in range(n):
        F, w = bay(i, 0.95)
        k.facade(grey, glass, F, -w / 2, w / 2, 0.2, 8.4, 3, 2, (0.05, 0.07), 0.3)
        F, w = bay(i)
        k.facade(panel, glass if i % 3 == 0 else panel, F, -w / 2, w / 2, 13.2, 25.6, 3, 4, (0.05, 0.05), 0.22)
        for s in (-0.5, 0.0):
            lean = lambda e, y, d, F=F, s=s, w=w: F(s * w + e, y, d + mix(1.6, -0.4, y / 30))  # noqa: E731
            k.box(grey, (0.9, 30.5, 1.5), (0, 0, 0.3), lean)
    k.turned(grey, [(0.93, 8.6), (1.012, 8.8), (1.012, 10.2), (0.995, 10.4), (0.995, 12.6), (1.012, 12.8), (1.012, 13.3), (0.99, 13.4)], n, scale=scale)
    k.turned(grey, [(0.99, 25.5), (1.02, 25.8), (1.02, 27.2), (0.985, 27.4)], n, scale=scale)
    k.turned(glass, [(0.975, 27.4), (0.975, 30.4)], n, scale=scale)
    k.turned(cloth, [(0.96, 30.2), (1.035, 30.6), (1.045, 31.6), (1.035, 32.4), (0.96, 32.6)], n, scale=scale)
    # The four corner ramps, round drums of slabs.
    for t in (0.72, math.pi - 0.72, math.pi + 0.72, -0.72):
        c = (math.cos(t) * a * 1.02, 0, math.sin(t) * b * 1.02)
        k.turned(dark, [(5.4, 0), (5.4, 24)], 20, c)
        for f in range(7):
            k.turned(grey, [(5, f * 3.9), (8.6, f * 3.9), (8.6, f * 3.9 + 1.5), (8.3, f * 3.9 + 1.5), (8.3, f * 3.9 + 0.5), (5, f * 3.9 + 0.5)], 20, c)
    # The roof: cloth in 36 bays, drawn down to a valley between each pair of cables, up to the ring
    # round the opening; the pillows drawn over that.
    m, per = 36, 6
    rows = []
    for j in range(15):
        t = j / 14
        r = mix(0.98, 0.3, t)
        y = 32.4 + 11.5 * math.sin(t * math.pi / 2) ** 1.1
        row = []
        for i in range(m * per):
            q = abs(((i / per) % 1) - 0.5) * 2
            dip = 2.2 * (1 - q ** 1.5) * math.sin(math.pi * clamp(t * 0.9 + 0.1)) ** 0.7
            an = TAU * i / (m * per)
            row.append((math.cos(an) * a * r, y - dip, math.sin(an) * b * r))
        rows.append(row)
    k.grid(cloth, rows, True, 50)
    k.turned(mast, [(0.3, 43.4), (0.31, 43.6), (0.31, 45.2), (0.29, 45.4), (0.285, 44)], n, scale=scale)
    pillow = []
    for j in range(9):
        t = j / 8
        row = []
        for i in range(m * 4):
            q = abs(((i / 4) % 1) - 0.5) * 2
            an = TAU * i / (m * 4)
            row.append((math.cos(an) * a * 0.29 * (1 - t), 44.4 + 4.2 * math.sin(t * math.pi / 2) + 1.3 * (1 - q ** 2) * math.sin(math.pi * t) ** 0.6, math.sin(an) * b * 0.29 * (1 - t)))
        pillow.append(row)
    k.grid(cloth, pillow, True, 60)
    # The 36 masts: a pair of legs to each, drawn together at a tip 47 m over the ring, stays out to
    # the ring and in to the roof's crown.
    for i in range(m):
        an = TAU * i / m
        F = around(math.atan2(math.sin(an) * b, math.cos(an) * a), 0)
        x, z = math.cos(an) * a, math.sin(an) * b
        out = Vector((math.cos(an) / a, 0, math.sin(an) / b)).normalized()
        side = Vector((-out.z, 0, out.x))
        foot = Vector((x, 31.5, z)) + out * 1.6
        tip = foot + out * 3.2 + Vector((0, 47.5, 0))
        for s in (-1, 1):
            k.pipe(mast, [tuple(foot + side * 1.5 * s), tuple(foot.lerp(tip, 0.5) + side * 1.1 * s), tuple(tip)], [0.42, 0.42, 0.24], 6)
        for q in range(1, 7):
            p = foot.lerp(tip, q / 8)
            spread = 1.5 * (1 - (q / 8) ** 2)
            k.pipe(mast, [tuple(p - side * spread), tuple(p + side * spread)], 0.14, 4)
        k.box(mast, (1.2, 1.6, 1.2), (tip.x, tip.y - 0.5, tip.z), taper=0.6)
        crown = (x * 0.31, 45.2, z * 0.31)
        k.pipe(mast, [tuple(tip), crown], 0.17, 4)
        k.pipe(mast, [tuple(foot), crown], 0.1, 3)
        for q in (0.35, 0.65):
            hi, lo = tip.lerp(Vector(crown), q), foot.lerp(Vector(crown), q)
            k.pipe(mast, [tuple(hi), tuple(lo)], 0.07, 3)
        k.pipe(mast, [tuple(tip), (x * 1.045, 31.6, z * 1.045)], 0.11, 3)
    return k.node("bc_place", 8.0, 0.45, 12)


def main():
    reset()
    export(OUT, [lions_gate_tower(), harbour_centre(), canada_place(), science_world(), bc_place()])


main()

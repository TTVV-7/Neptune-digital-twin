"""Inside the Oculus, the station hall at the World Trade Center, for City Drive to drive through: in at the street, onto a balcony, down a
ramp to the white marble floor two storeys below, across it and up the other end. new-york.py makes it; new_york_sites.py's oculus is the
outside, and its lines (oc_foot, oc_ridge, oc_rib) are both's. Metres, y up, +x along its heading, +z to the right. Drawn from photos anyone
may look at. Everything named "_indoor" is lit by the hall's own light (src/drive-app/city/halls.js), not by the city's sky.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Kit, clamp, mix  # noqa: E402
from new_york_sites import OC_DOOR, OC_L, OC_RIBS, g, oc_foot, oc_rib, oc_ridge  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

# How far under the street the floor is, and the storey between them.
DEEP, MIDDLE = 8.0, 4.05
# The balcony at each end: its edge, where the ramp leaves it, where that comes down, and half the ramp's width.
EDGE, TOP, FOOT, HALF = 36.0, 40.0, 15.0, 4.3
END = 43.0                       # (Where the floor stops, under the balconies.)


def y(v):
    """A height over the marble floor."""
    return g + 0.07 - DEEP + v


def slope(x):
    """How high the ramp is at x along it: level at both ends, and round where it leaves them."""
    t = clamp((abs(x) - FOOT) / (TOP - FOOT))
    e = 0.12
    v = t * t / (2 * e) if t < e else 1 - e - (1 - t) ** 2 / (2 * e) if t > 1 - e else t - e / 2
    return DEEP * v / (1 - e)


def oculus_hall():
    k = Kit()
    rib, white, shade = mat("oh_rib_indoor", 0xF3F2EE, 0.5), mat("oh_white_indoor", 0xEFEDE8, 0.6), mat("oh_shade_indoor", 0xD9D7D2, 0.7)
    pane, floor, room = mat("oh_veil_indoor", 0xB4C6C6, 0.3), mat("oh_floor_indoor", 0xC6C2BA, 0.2), mat("oh_room_indoor", 0xFFE3BC, 0.8)
    strip, dark, text = mat("oh_strip_lamp_indoor", 0xFFF0D8, 0.4), mat("oh_dark_indoor", 0x23272C, 0.7), mat("oh_text_lamp_indoor", 0xF4F6F8, 0.5)
    red, blue, green, tan = mat("oh_red_indoor", 0xB3202B, 0.8), mat("oh_blue_indoor", 0x243A78, 0.8), mat("oh_green_indoor", 0x2F6B46, 0.8), mat("oh_tan_indoor", 0xB98F5E, 0.8)
    rnd = random.Random(2016)
    gap = OC_RIBS[1] - OC_RIBS[0]
    inside = lambda u, less=0.9: [(o - less, v) for o, v in oc_rib(u, 11)]  # noqa: E731

    # ---------------------------------------------------------------- The ribs, the glass between them, and the slot of sky along the top.
    # (Twice as many as stand outside: from in here it's nearly all ribs.)
    close = [mix(OC_RIBS[0], OC_RIBS[-1], i / 78) for i in range(79)]
    for i, u in enumerate(close):
        line = inside(u)
        for side in (1, -1):
            rows = []
            for j, (o, v) in enumerate(line):
                a, b = line[max(0, j - 1)], line[min(len(line) - 1, j + 1)]
                w = math.dist(a, b) or 1
                nx, ny = -(b[1] - a[1]) / w, (b[0] - a[0]) / w
                if nx > 0:
                    nx, ny = -nx, -ny
                t = j / (len(line) - 1)
                deep, thick = mix(1.25, 0.5, t), mix(0.17, 0.13, t)
                rows.append([(u + e * thick, v + ny * f * deep, side * (o + nx * f * deep)) for e, f in ((-1, 0), (-1, 1), (1, 1), (1, 0))])
            k.grid(rib, rows, angle=30)
    for side in (1, -1):
        k.grid(pane, [[(u, v, side * o) for o, v in inside(u, 0.88)] for u in OC_RIBS], angle=60)
        k.grid(rib, [[(u, oc_ridge(u) + v, side * z) for v, z in ((-0.1, 1.15), (-0.55, 1.15), (-1.0, 1.55), (-0.9, 2.2))] for u in OC_RIBS], angle=40)
    k.grid(pane, [[(u, oc_ridge(u) - 0.1, z) for z in (-1.2, 1.2)] for u in OC_RIBS], angle=60)
    for u in OC_RIBS[::2]:
        k.box(rib, (0.16, 0.22, 2.4), (u, oc_ridge(u) - 0.35, 0))
    # The ends: white, closing in under the first rib, a door wide open in each.
    for way in (1, -1):
        u = way * (OC_L - 3.2)
        line = [(max(0.3, o), v) for o, v in inside(abs(u), 0.78)]
        head = y(DEEP + 3.85)
        across = lambda v, o: [(u, v, o * q / 6) for q in range(-6, 7)]  # noqa: E731
        k.grid(white, [across(head, line[0][0])] + [across(v, o) for o, v in line if v > head + 0.3], angle=30)
        for side in (1, -1):
            k.poly(white, *[(u, v, side * z) for v, z in ((y(DEEP) - 0.1, 6.5), (y(DEEP) - 0.1, 9.0), (head, 9.0), (head, 6.5))])
            k.poly(pane, *[(u - way * 0.05, v, side * z) for v, z in ((y(DEEP), OC_DOOR + 0.1), (y(DEEP), 6.5), (head, 6.5), (head, OC_DOOR + 0.1))])
            k.box(white, (0.5, head - y(DEEP) + 0.1, 0.3), (u, y(DEEP) - 0.1, side * (OC_DOOR + 0.12)))
        k.box(white, (0.7, 0.4, 13.4), (u, head - 0.1, 0))

    # ---------------------------------------------------------------- Below the street: the beam the ribs stand on, the leaning posts under it, two storeys of shops.
    us = [u for u in OC_RIBS if abs(u) < END - 0.4]
    rim = lambda u: oc_foot(u) - 0.65  # noqa: E731
    long = [-END] + us + [END]
    for side in (1, -1):
        F_ = lambda pts: [[(u, y(v), side * (rim(u) + z)) for v, z in pts] for u in long]  # noqa: E731, B023
        k.grid(white, F_(((9.15, 0.1), (9.2, -0.5), (9.0, -1.0), (8.1, -1.45), (7.35, -1.3), (7.2, -0.6), (7.25, 3.0))), angle=30)
        k.grid(strip, F_(((7.27, -1.27), (7.17, -0.95))), angle=30)
        # The storey between: its floor, white edge, the rail, and its ceiling's lamps.
        k.grid(white, F_(((MIDDLE + 0.02, 3.0), (MIDDLE + 0.02, -1.75), (MIDDLE - 0.1, -1.95), (MIDDLE - 0.45, -1.9), (MIDDLE - 0.55, -1.4), (MIDDLE - 0.55, 3.0))), angle=30)
        k.grid(strip, F_(((MIDDLE - 0.5, -1.86), (MIDDLE - 0.58, -1.5))), angle=30)
        k.grid(white, F_(((MIDDLE + 1.06, -1.6), (MIDDLE + 1.1, -1.7), (MIDDLE + 1.02, -1.76), (MIDDLE + 0.98, -1.66))), angle=30)
        k.grid(shade, F_(((MIDDLE + 0.02, -1.72), (MIDDLE + 0.5, -1.72), (MIDDLE + 0.5, -1.64))), angle=30)
        for u in us:
            line = [(rim(u) - 1.2, 7.7), (rim(u) - 1.75, 5.2), (rim(u) - 2.35, 2.4), (rim(u) - 2.8, 0.0)]
            k.grid(rib, [[(u + e * mix(0.24, 0.2, j / 3), y(v), side * (z + f * mix(0.75, 0.34, j / 3))) for e, f in ((-1, 1), (-1, -1), (1, -1), (1, 1))] for j, (z, v) in enumerate(line)], True, 30)
        # The shops: each two ribs wide, white between, some of what they sell in the light.
        for a, b in zip(long, long[1:]):
            if b - a < 1.5:
                continue
            for low, high in ((0.0, MIDDLE - 0.55), (MIDDLE, 7.25)):
                at = lambda t, v, d=0.0: (mix(a, b, t), y(v), side * (mix(rim(a), rim(b), t) + 3.0 - d))  # noqa: E731, B023
                k.poly(white, at(0, low), at(1, low), at(1, high), at(0, high))
                k.poly(room, *[at(t, v, 0.06) for t, v in ((0.06, low + 0.12), (0.94, low + 0.12), (0.94, high - 0.75), (0.06, high - 0.75))])
                k.poly(dark, *[at(t, v, 0.08) for t, v in ((0.06, high - 0.75), (0.94, high - 0.75), (0.94, high - 0.32), (0.06, high - 0.32))])
                # (What's on their shelves.)
                for shelf in range(3):
                    v, t = low + 0.35 + shelf * 0.78, 0.1 + rnd.uniform(0, 0.08)
                    k.poly(shade, *[at(q, v + e, 0.09) for q, e in ((0.08, -0.05), (0.92, -0.05), (0.92, 0.0), (0.08, 0.0))])
                    while t < 0.84:
                        w, h = rnd.uniform(0.05, 0.13), rnd.uniform(0.28, 0.58)
                        k.poly(rnd.choice((red, blue, green, tan, white, dark, shade, white)), *[at(q, v + e, 0.1) for q, e in ((t, 0), (t + w, 0), (t + w, h), (t, h))])
                        t += w + rnd.uniform(0.02, 0.09)

    # ---------------------------------------------------------------- The marble floor, and the ends of the hall under the balconies.
    n = 36
    k.grid(floor, [[(u, y(0), q / 6 * (rim(u) + 3.0)) for q in range(-6, 7)] for u in (mix(-END, END, i / n) for i in range(n + 1))], angle=20)
    for way in (1, -1):
        wide = rim(END) + 3.0
        k.poly(white, *[(way * END, y(v), z) for v, z in ((0, -wide), (0, wide), (7.4, wide), (7.4, -wide))])
        F = facing(way * END, 0, -way, 0)
        for s in (-9.6, 9.6):
            k.poly(room, *[F(s + a * 2.6, y(v), 0.05) for a, v in ((-1, 0), (1, 0), (1, 3.4), (-1, 3.4))])
            k.poly(dark, *[F(s + a * 2.9, y(v), 0.09) for a, v in ((-1, 3.45), (1, 3.45), (1, 4.35), (-1, 4.35))])
            letters(k, text, F, "TRAINS", s, y(3.66), 0.46, 0.13, None, 1)
            for a in (-2.7, 0.0, 2.7):
                k.box(white, (0.16, 3.5, 0.2), (s + a, y(0), 0.1), F)

    # ---------------------------------------------------------------- The balconies, their round fronts and white rails, and the ramps down from them.
    for way in (1, -1):
        X = lambda x: way * x  # noqa: E731, B023
        lip = lambda z: EDGE - 1.6 * (1 - clamp((abs(z) - HALF) / (rim(EDGE) - 1.2 - HALF)) ** 2)  # noqa: E731  (how far out it comes)
        k.grid(floor, [[(X(x), y(DEEP), mix(-1, 1, q / 8) * w) for q in range(9)] for x, w in ((OC_L + 0.6, 6.6), (OC_L - 3, 8.7), (46.5, rim(46.5) - 0.2), (43, rim(43) - 0.7), (TOP, rim(TOP) - 0.9))], angle=20)
        for side in (1, -1):
            zs = [mix(HALF, rim(EDGE) - 0.9, q / 8) for q in range(9)]
            k.grid(floor, [[(X(TOP), y(DEEP), side * z) for z in zs], [(X(lip(z)), y(DEEP), side * z) for z in zs]], angle=20)
            front = [(X(lip(z)), side * z) for z in zs]
            # (Its white front: a deep edge that rolls under, and the rail standing on it.)
            k.grid(rib, [[(x + way * d, y(DEEP + v), z) for x, z in front] for v, d in ((1.05, 0.3), (1.1, 0.0), (1.02, -0.12), (0.2, -0.1), (-0.35, 0.0), (-0.85, 0.7), (-1.0, 2.2), (-1.0, 9.0))], angle=40)
            k.grid(strip, [[(x + way * d, y(DEEP + v), z) for x, z in front] for v, d in ((-0.4, -0.02), (-0.52, 0.08))], angle=30)
            k.grid(rib, [[(x + way * 0.3, y(DEEP + v), z) for x, z in front] for v in (1.05, 0.0)], angle=30)
            # The ramp's own sides: solid white to the floor, a rail along the top of them.
            xs = [mix(FOOT - 0.6, TOP, j / 16) for j in range(17)] + [TOP + 0.8]
            k.grid(white, [[(X(x), v, side * (HALF + d)) for v, d in ((y(slope(x)) + 0.0, 0.0), (y(slope(x)) + 0.92, 0.02), (y(slope(x)) + 0.98, 0.12), (y(slope(x)) + 0.92, 0.24), (y(max(0.0, slope(x) - 0.55)) if x < EDGE else y(slope(x)), 0.24), (y(0), 0.24))] for x in xs], angle=30)
            k.grid(strip, [[(X(x), y(slope(x)) + v, side * (HALF - 0.012)) for v in (0.08, 0.15)] for x in xs[1:-1]], angle=30)
        k.grid(floor, [[(X(x), y(slope(x)), HALF * q / 3) for q in range(-3, 4)] for x in (mix(FOOT, TOP, j / 22) for j in range(23))], angle=50)
        k.poly(white, *[(X(EDGE + 0.6), y(v), z) for v, z in ((0, -HALF), (0, HALF), (6.8, HALF), (6.8, -HALF))])

    # The flag that hangs over the balcony at the Church Street end.
    x, w, h, top = -39.5, 5.4, 10.2, 26.5
    F = facing(x, 0, 1, 0)
    at = lambda s, v: F(s * w / 2 + 0.0, y(top - v * h), 0.16 * math.sin(v * 5.0 + s * 1.5))  # noqa: E731
    for d in (0.0, -0.03):
        G = lambda s, v: tuple(p + (d if i == 0 else 0) for i, p in enumerate(at(s, v)))  # noqa: E731, B023
        for j in range(13):
            a, b = mix(-1, 1, j / 13), mix(-1, 1, (j + 1) / 13)
            v0 = 0.4 if a < 1 / 13 - 1e-6 else 0.0
            k.grid(red if j % 2 == 0 else white, [[G(s, mix(v0, 1, q / 8)) for s in (a, b)] for q in range(9)], angle=60)
        k.grid(blue, [[G(s, mix(0, 0.4, q / 4)) for s in (-1, 1 / 13)] for q in range(5)], angle=60)
    for r in range(9):
        for c in range(6 if r % 2 == 0 else 5):
            s, v = mix(-1, 1 / 13, (c + (0.5 if r % 2 == 0 else 1.0)) / 6), 0.4 * (r + 0.7) / 9.4
            sx, sy, sz = at(s, v)
            k.poly(white, *[(sx + 0.03, sy + math.cos(TAU * i / 10) * q, sz + math.sin(TAU * i / 10) * q) for i, q in ((i, 0.13 if i % 2 == 0 else 0.05) for i in range(10))])
    k.pipe(white, [F(-w / 2 - 0.2, y(top + 0.05)), F(w / 2 + 0.2, y(top + 0.05))], 0.05, 5)
    for s in (-2.0, 2.0):
        k.pipe(white, [F(s, y(top)), F(s * 0.4, oc_ridge(x) - 0.4)], 0.02, 3, caps=False)
    return k.node("oculus-hall", 7.0, 0.4, 14, False, True)

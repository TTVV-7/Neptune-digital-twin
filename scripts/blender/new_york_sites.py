"""New York's newer sights for City Drive (new-york.py makes them): Hudson Yards' Vessel and its Shed, the Oculus, the memorial
where the towers stood, and the arena and museum in Brooklyn.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND, person, spray  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, clamp, ease, mix  # noqa: E402
from new_york_more import RECT, walls  # noqa: E402
from paris import facing, temple_front  # noqa: E402
from vancouver import wall  # noqa: E402

g = GROUND


def curve(P, n):
    """n + 1 points along the bend that four corners pull a line into."""
    a, b, c, d = P
    return [tuple((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * q + 3 * (1 - t) * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d)) for t in (i / n for i in range(n + 1))]


def smooth_ring(points, parts=6):
    """A closed run of corners as one smooth line through them."""
    out, n = [], len(points)
    for i in range(n):
        p, q, r, s = points[i - 1], points[i], points[(i + 1) % n], points[(i + 2) % n]
        for j in range(parts):
            t = j / parts
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, q, r, s)))
    return out


def outward(ring):
    """Which way is out at each corner of a closed run."""
    n, out = len(ring), []
    area = sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(n))
    for i in range(n):
        (ax, az), (bx, bz) = ring[i - 1], ring[(i + 1) % n]
        w = math.dist((ax, az), (bx, bz)) or 1
        out.append(((bz - az) / w * math.copysign(1, area), -(bx - ax) / w * math.copysign(1, area)))
    return out


def vessel():
    # The Vessel: sixteen storeys of landings, five to a storey and each storey's between the last one's, joined by flights of
    # stairs into a great open vase; copper underneath, glass and steel rails above, on a square paved like a fish's scales.
    k = Kit()
    copper, dusk, deck, steel = mat("vs_copper", 0xC98764, 0.3, 0.25), mat("vs_copper_deep", 0x9A5D42, 0.35, 0.25), mat("vs_deck", 0x4A4642, 0.85), mat("vs_steel", 0xD3D8DA, 0.35, 0.3)
    paves = [mat(f"vs_pave_{i}", c, 0.92) for i, c in enumerate((0xACAAA5, 0x9A9893, 0x858480))]
    wide = [(0, 8.4), (0.1, 11.6), (0.2, 14.0), (0.35, 17.0), (0.5, 19.3), (0.7, 21.8), (0.85, 23.0), (1, 23.2)]
    levels, storey, half = 16, 2.87, math.radians(8.5)
    radius = lambda L: next(mix(r0, r1, (L / (levels - 1) - t0) / (t1 - t0)) for (t0, r0), (t1, r1) in zip(wide, wide[1:]) if L / (levels - 1) <= t1)  # noqa: E731
    high = lambda L: g + 1.0 + L * storey  # noqa: E731
    at = lambda a, r, y: (math.cos(a) * r, y, math.sin(a) * r)  # noqa: E731
    deep = 2.65

    def section(a, r, y, d):
        return [at(a, q, h) for q, h in ((r, y + 0.1), (r - 0.12, y - 1.0), (r - d * 0.45, y - 1.45), (r - d + 0.1, y - 1.0), (r - d, y + 0.1))]

    def rails(a0, r0, y0, a1, r1, y1):
        p, q = at(a0, r0, y0 + 0.1), at(a1, r1, y1 + 0.1)
        up = lambda s, h: (s[0], s[1] + h, s[2])  # noqa: E731
        k.pipe(steel, [up(p, 1.12), up(q, 1.12)], 0.06, 4, caps=False)
        k.pipe(steel, [up(p, 0.6), up(q, 0.6)], 0.03, 3, caps=False)
        n = max(1, round(math.dist(p, q) / 2.2))
        for i in range(n):
            s = tuple(mix(u, w, i / n) for u, w in zip(p, q))
            k.pipe(steel, [s, up(s, 1.12)], 0.03, 3, caps=False)

    def flight(a0, L0, a1, L1, inner):
        off = deep - 0.1 if inner else 0
        r0, r1, y0, y1 = radius(L0) - off, radius(L1) - off, high(L0), high(L1)
        m, A, B = dusk if inner else copper, section(a0, r0, y0, deep), section(a1, r1, y1, deep)
        k.grid(m, [A, B], angle=20)
        k.poly(deck, A[0], B[0], B[4], A[4])
        rails(a0, r0 - 0.05, y0, a1, r1 - 0.05, y1)
        rails(a0, r0 - deep + 0.05, y0, a1, r1 - deep + 0.05, y1)

    for L in range(levels):
        r, y = radius(L), high(L)
        for i in range(5):
            a = TAU * i / 5 + math.radians(36) * (L % 2)
            A, B = section(a - half, r, y, 2 * deep - 0.1), section(a + half, r, y, 2 * deep - 0.1)
            k.grid(copper, [A, B], angle=20)
            k.poly(deck, A[0], B[0], B[4], A[4])
            for s in (A, B):
                k.poly(dusk, *s)
            rails(a - half, r - 0.05, y, a + half, r - 0.05, y)
            rails(a - half, r - 2 * deep + 0.15, y, a + half, r - 2 * deep + 0.15, y)
            if L < levels - 1:
                for way in (-1, 1):
                    flight(a + way * half, L, a + way * (math.radians(36) - half), L + 1, L % 2 == 1)
    # What it stands on: the five lowest landings come down onto a ring, with a step up to each.
    k.turned(dusk, [(8.6, g), (8.6, g + 0.55), (3.2, g + 0.55)], 40, angle=20)
    for i in range(5):
        a = TAU * i / 5
        F = Frame(at(a, 5.8, 0), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        k.box(dusk, (2.2, 0.9, 5.0), (0, g + 0.1, 0), F)
        for j in range(3):
            k.box(deck, (3.4, 0.2 + 0.2 * j, 0.5), (0, g, 4.2 - 0.45 * j), F)
    # The square round it: stones in rings, turning from pale to dark and back as they go out.
    n, rnd = 60, random.Random(5)
    for i in range(22):
        r0, r1 = 3.0 + i * 1.75, 3.0 + (i + 1) * 1.75
        for j in range(n):
            a0, a1 = TAU * (j + 0.5 * (i % 2)) / n, TAU * (j + 1 + 0.5 * (i % 2)) / n
            v = 0.5 + 0.38 * math.sin(a0 * 10 + i * 0.55) + 0.24 * (rnd.random() - 0.5)
            m = paves[min(2, int(v * 3))]
            k.poly(m, *[(math.cos(a) * r, g + 0.06, math.sin(a) * r) for a, r in ((a0, r0), (a1, r0), (a1, r1), (a0, r1))])
    k.turned(paves[1], [(41.5, g + 0.06), (41.9, g - 0.5)], 60)
    return k.node("vessel", 5.0, 0.5, 14, True, True)


def the_shed():
    # The Shed: a plain glass block, and rolled out from over it the great steel shell in its quilt of clear cushions, on wheels.
    k = Kit()
    glass, band, white, quilt, seam, wheel = mat("sd_glass", 0x4D5B66, 0.15, 0.35), mat("sd_band", 0x8D9297, 0.5, 0.3), mat("sd_white", 0xD9DCDE, 0.6), mat("sd_quilt", 0xC5CFD6, 0.28, 0.2), mat("sd_seam", 0x8B959D, 0.5, 0.3), mat("sd_wheel", 0x39424A, 0.6, 0.4)
    X, z0, z1, H = 21.6, -41.0, -5.4, g + 36.5
    for ax, az, half, far, n in ((1, 0, (z1 - z0) / 2, X, 9), (-1, 0, (z1 - z0) / 2, X, 9), (0, -1, X, -z0, 11)):
        F = facing(ax * far, az * far if az else (z0 + z1) / 2, ax, az)
        k.facade(band, glass, F, -half, half, 0, H, n, 8, (0.03, 0.06), 0.25)
    k.poly(band, *[(x, H, z) for x, z in RECT(-X, X, z0, z1)])
    k.box(band, (24, 3.2, 20), (0, H, (z0 + z1) / 2))
    # The shell: one line up a side, in at the shoulder, over the top and down again, run along its length.
    x, a, b, top, sh = 22.0, -7.0, 41.6, g + 37.5, g + 29.0
    rib = [(x, g + 1.6), (x, sh), (x - 6.5, top), (-x + 6.5, top), (-x, sh), (-x, g + 1.6)]

    def quilted(wide, tall, place, half=None):
        """A panel wide by tall in cushions between slanting seams, each puffed up in its middle; place( s, t, out ): where a
        spot of it is. half( t ): half its width there, about its middle, for one that isn't square."""
        su, sv, n = 7.6, 8.6, 4

        def at(d1, d2):
            s, t = (d1 + d2) / 2 * su, clamp((d1 - d2) / 2 * sv, 0, tall)
            lo, hi = (wide / 2 - half(t), wide / 2 + half(t)) if half else (0, wide)
            s = clamp(s, lo, hi)
            puff = (abs(math.sin(math.pi * (s / su + t / sv))) * abs(math.sin(math.pi * (s / su - t / sv)))) ** 0.55 * 1.1
            return s, t, puff * ease(min(1, (s - lo) / 1.0, (hi - s) / 1.0, t / 1.0, (tall - t) / 1.0))
        for i in range(0, math.ceil(wide / su + tall / sv)):
            for j in range(math.floor(-tall / sv), math.ceil(wide / su)):
                spots = [[at(i + p / n, j + q / n) for q in range(n + 1)] for p in range(n + 1)]
                flat = [c for row in spots for c in row]
                if max(c[0] for c in flat) - min(c[0] for c in flat) < 0.05 or max(c[1] for c in flat) - min(c[1] for c in flat) < 0.05:
                    continue
                k.grid(quilt, [[place(*c) for c in row] for row in spots], angle=45)
                for run in ([row[0] for row in spots], spots[0]):
                    if math.dist(run[0][:2], run[-1][:2]) > 0.3:
                        k.pipe(seam, [place(c[0], c[1], 0.04) for c in (run[0], run[-1])], 0.12, 4, caps=False)

    for p, q in zip(rib, rib[1:]):
        w = math.dist(p, q)
        ox, oy = (q[1] - p[1]) / w, -(q[0] - p[0]) / w
        quilted(b - a, w, lambda s, t, o: (mix(p[0], q[0], t / w) + ox * o, mix(p[1], q[1], t / w) + oy * o, a + s))  # noqa: B023
    # Its far end, the same quilt over tall glass, the shoulders cut off.
    end = [(-x, g + 9.5), (x, g + 9.5), (x, sh), (x - 6.5, top), (-x + 6.5, top), (-x, sh)]
    quilted(2 * x, top - g - 9.5, lambda s, t, o: (s - x, g + 9.5 + t, b + o), lambda t: x - 6.5 * clamp((t + g + 9.5 - sh) / (top - sh)))
    k.poly(seam, *[(s, y, a) for s, y in [(-x, g + 1.6), (x, g + 1.6)] + end[2:]])
    F = facing(0, b - 0.4, 0, 1)
    k.facade(seam, glass, F, -x + 0.5, x - 0.5, g, g + 9.5, 12, 3, (0.03, 0.05), 0.2)
    k.box(seam, (2 * x, 0.6, 0.8), (0, g + 9.1, b))
    # The rails it rolls on and its six great wheels.
    for sx in (-1, 1):
        k.box(seam, (0.9, 1.0, b - a), (sx * x, g + 1.0, (a + b) / 2))
        k.box(wheel, (0.6, 0.12, b - a + 6), (sx * x, g + 0.02, (a + b) / 2))
        for z in (a + 3, a + 8, b - 8, b - 3):
            k.grid(wheel, [[(sx * x + o, g + 0.95 + math.sin(TAU * i / 14) * 0.92, z + math.cos(TAU * i / 14) * 0.92) for i in range(14)] for o in (-0.35, 0.35)], True, 40, True)
        F = facing(sx * (x - 0.5), (a + b) / 2, sx, 0)
        k.poly(glass, F(-(b - a) / 2, g), F((b - a) / 2, g), F((b - a) / 2, g + 1.7), F(-(b - a) / 2, g + 1.7))
    k.poly(white, *[(s, g + 0.05, z) for s, z in RECT(-x, x, a, b)])
    return k.node("the-shed", 7.0, 0.5, 12, True, True)


# The Oculus' lines, the outside's and the hall's (new_york_oculus.py): how far along it runs, how wide, how far out a rib stands at u along it,
# how high the ridge is there, the rib's own bend, half its doors, and where the floor at the street's level stops.
OC_L, OC_W, OC_DOOR, OC_END = 53.0, 17.6, 3.7, 41.0
OC_RIBS = [mix(-OC_L + 2.5, OC_L - 2.5, i / 39) for i in range(40)]


def oc_round(u):
    return math.sqrt(max(0.0, 1 - (u / (OC_L + 2.5)) ** 2))


def oc_foot(u):
    return 2.0 + (OC_W - 2.0) * oc_round(u) ** 0.9


def oc_ridge(u):
    return g + 8.5 + 19.5 * oc_round(u)


def oc_rib(u, n=9):
    w, r = oc_foot(u), oc_ridge(u)
    return curve(((w, g - 0.3), (w + 1.2, mix(g, r, 0.42)), (w * 0.72, mix(g, r, 0.93)), (2.1, r)), n)


def oc_hole(a):
    """The edge of what's open in the pavement, on the way out from the middle at an angle."""
    c, s = math.cos(a), math.sin(a)
    lo, hi = 0.0, 60.0
    for _ in range(24):
        r = (lo + hi) / 2
        lo, hi = (r, hi) if abs(r * c) < OC_END and abs(r * s) < oc_foot(r * c) - 0.7 else (lo, r)
    return lo * c, lo * s


def oculus():
    # The Oculus: white steel ribs standing in an oval, bending over to a glass ridge and out again past it as two great wings;
    # its two ends smooth white, with the way in under them.
    k = Kit()
    white, inner, glass, dark, pave = mat("oc_white", 0xF1F1EE, 0.45), mat("oc_shade", 0xD5D7D6, 0.6), mat("oc_glass", 0x3C4A54, 0.12, 0.35), mat("oc_dark", 0x2A3036, 0.3), mat("oc_pave", 0xA5A49F, 0.92)
    L, W, s, foot, ridge, us = OC_L, OC_W, oc_round, oc_foot, oc_ridge, OC_RIBS
    ribs = len(us)
    tip = lambda u: g + 37.5 + 11.0 * s(u)  # noqa: E731
    reach = lambda u: 24.0 + 9.0 * s(u)  # noqa: E731

    def blade(m, line, thick, deep, u, side):
        """A flat rib along a line ( out, up ) at u along the hall: thick along the hall, deep across its own line."""
        rows = []
        for i, (o, y) in enumerate(line):
            a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
            w = math.dist(a, b) or 1
            nx, ny = -(b[1] - a[1]) / w, (b[0] - a[0]) / w
            t = i / (len(line) - 1)
            h, d = thick(t) / 2, deep(t) / 2
            rows.append([(u + e * h, y + ny * f * d, side * (o + nx * f * d)) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.grid(m, rows, True, 30, True)

    sheets = {1: [], -1: []}
    for i, u in enumerate(us):
        w, r, t = foot(u), ridge(u), tip(u)
        last = i in (0, ribs - 1)
        up = oc_rib(u)
        out = curve(((2.1, r - 0.4), (6.0, r + 2.2), (mix(6, reach(u), 0.5), mix(r, t, 0.36)), (reach(u), t)), 9)
        for side in (1, -1):
            if last:
                blade(white, up, lambda q: 0.9, lambda q: 1.5, u, side)
            else:
                blade(white, up, lambda q: 0.42, lambda q: mix(1.1, 1.7, q), u, side)
                blade(white, out, lambda q: mix(0.75, 0.32, q), lambda q: mix(2.6, 0.45, q), u, side)
            sheets[side].append([(u, y, side * (o - 0.55)) for o, y in up])
    for side in (1, -1):
        k.grid(glass, sheets[side], angle=60)
        # The two arches the ribs meet at, and the low wall they stand on.
        k.grid(white, [[(u, ridge(u) + y, side * z) for y, z in ((0.9, 1.5), (0.9, 2.9), (-0.9, 3.0), (-1.1, 1.5))] for u in us], angle=40)
        k.grid(inner, [[(u, y, side * z) for y, z in ((g - 0.5, foot(u) + 0.9), (g + 0.9, foot(u) + 0.8), (g + 0.9, foot(u) - 0.6))] for u in us], angle=30)
    # The glass along the ridge between them, a bar over it at every other rib.
    k.grid(glass, [[(u, ridge(u) + 0.6, z) for z in (-1.55, 0, 1.55)] for u in us], angle=60)
    for u in us[::2]:
        k.box(white, (0.3, 0.35, 3.2), (u, ridge(u) + 0.6, 0))
    # The ends: two smooth white legs that spread as they climb into the first rib of either wing, a beak swelling out between
    # them under the end of the ridge, and the doors below.
    for way in (1, -1):
        u0 = way * (L - 2.5)
        w, r, t = foot(u0), ridge(u0), tip(u0)
        door, neck = g + 3.9, g + 7.2
        low = curve(((w + 0.3, neck), (w + 1.0, neck + 5.5), (mix(w, reach(u0), 0.5), mix(neck, t, 0.5)), (reach(u0), t - 0.5)), 14)
        top = curve(((1.2, r + 1.4), (4.5, r + 4.2), (mix(4, reach(u0), 0.5), mix(r, t, 0.44)), (reach(u0) + 0.4, t)), 14)
        bulge = lambda f, q: 0.8 + 3.4 * math.sin(math.pi * clamp(f)) * (1 - q) ** 2  # noqa: E731
        for side in (1, -1):
            front, back = [], []
            for i in range(15):
                q = i / 14
                front.append([(u0 + way * bulge(f, q), mix(low[i][1], top[i][1], f), side * mix(low[i][0], top[i][0], f)) for f in (j / 5 for j in range(6))])
                back.append([(u0 - way * mix(3.2, 0.1, ease(q * 1.3)), mix(low[i][1], top[i][1], f), side * mix(low[i][0], top[i][0], f)) for f in (1, 0)])
            k.grid(white, [f + b_ for f, b_ in zip(front, back)], True, 50, True)
        beak = []
        for j in range(9):
            f = j / 8
            half_, y = mix(w + 0.3, 1.2, f), mix(neck, r + 1.4, f)
            beak.append([(u0 + way * (bulge(f, 0) + 2.6 * (1 - abs(q) ** 2.2) * math.sin(math.pi * mix(0.18, 0.8, f))), y, half_ * q) for q in (mix(-1, 1, i / 16) for i in range(17))])
        k.grid(white, beak, angle=60)
        k.grid(white, [beak[-1], [(u0 - way * 3, r + 1.0, z) for _, _, z in beak[-1]]], angle=60)
        k.grid(white, [[(u0 + way * (0.8 + 0.7 * (1 - abs(q) ** 2.2)), door, (w + 0.3) * q) for q in (mix(-1, 1, i / 16) for i in range(17))], beak[0]], angle=60)
        k.grid(inner, [[(u0 + way * (0.8 + 0.7 * (1 - abs(q) ** 2.2)), door, (w + 0.3) * q) for q in (mix(-1, 1, i / 16) for i in range(17))], [(u0 - way * 1.5, door, (w + 0.3) * q) for q in (mix(-1, 1, i / 16) for i in range(17))]], angle=60)
        F = facing(u0 - way * 0.2, 0, way, 0)
        for sz in (-1, 1):
            k.box(white, (w - 5.9, door - g + 0.5, 2.2), (sz * (w + 6.5) / 2, g - 0.3, 0.0), F)
        # (Wide open in the middle: the hall inside is new_york_oculus.py's.)
        for a, b in ((-6.4, -OC_DOOR), (OC_DOOR, 6.4)):
            k.facade(inner, dark, F, a, b, g, door, 1, 1, (0.05, 0.05), 0.2)
    # The pavement round it, open where the hall goes down.
    n = 60
    out_ = lambda a: (math.cos(a) * (L + 4), math.sin(a) * (W + 4))  # noqa: E731
    k.grid(pave, [[(x, g + 0.05, z) for x, z in (out_(TAU * i / n), oc_hole(TAU * i / n))] for i in range(n + 1)], angle=30)
    return k.node("oculus", 7.0, 0.55, 14, True, True)


def world_trade_memorial():
    # The memorial where the two towers stood: two square pools let into the ground on their footprints, water falling down all
    # four sides and again into a dark square in the middle, the bronze round each; the museum's slanting pavilion between them,
    # and the marble cube of the theatre to the north.
    k = Kit()
    bronze, stone, fall, wet, deep_, black, lip = mat("wt_bronze", 0x3F3A34, 0.35, 0.5), mat("wt_stone", 0x56585A, 0.7), spray(), mat("wt_water", 0x33454A, 0.1, 0.1), mat("wt_granite", 0x3A3E40, 0.6), mat("wt_black", 0x101214, 0.7), mat("wt_lip", 0x6E7274, 0.6)
    pave, strip = mat("wt_pave", 0x9C9B97, 0.92), mat("wt_strip", 0x84837F, 0.92)
    rnd = random.Random(11)
    for cx, cz in ((59.0, -40.0), (-45.0, 26.8)):
        sq = lambda h: [(cx + x, cz + z) for x, z in RECT(-h, h, -h, h)]  # noqa: E731, B023
        level = lambda m, h0, h1, y: k.grid(m, [[(x, y, z) for x, z in sq(h)] for h in (h0, h1)], True, 20)  # noqa: E731, B023
        # The paving round it, in long stones.
        level(strip, 31.6, 29.6, g + 0.07)
        level(pave, 29.6, 27.2, g + 0.07)
        k.grid(strip, [[(x, y, z) for x, z in sq(31.6)] for y in (g + 0.07, g - 0.4)], True, 20)
        # The parapet: a foot set back in the dark, and the slab of bronze with the names leaning over the water.
        k.band(deep_, sq(27.7), [(0.0, g - 0.6), (0.0, g + 0.55), (0.9, g + 0.55), (0.9, g)])
        k.band(bronze, sq(27.1), [(0.0, g + 0.62), (0.05, g + 0.8), (1.75, g + 1.1), (1.8, g + 0.98), (1.7, g + 0.55), (0.0, g + 0.62)])
        # The channel the water comes from, and the four walls it runs down.
        level(wet, 27.7, 24.9, g - 0.35)
        top, floor, foot = g - 0.35, g - 7.6, 24.6
        k.grid(deep_, [[(x, y, z) for x, z in [(mix(a[0], b[0], i / 10), mix(a[1], b[1], i / 10)) for a, b in zip(sq(h), sq(h)[1:] + sq(h)[:1]) for i in range(10)]] for h, y in ((24.9, top), (24.75, mix(top, floor, 0.5)), (foot, floor))], True, 40)
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = Frame((cx + ax * 24.9, 0, cz + az * 24.9), (-az, ax), (-ax, -az))
            s = -24.3
            while s < 24.2:
                w = rnd.uniform(0.05, 0.24)
                k.poly(fall, F(s, top + 0.02, 0.05), F(s + w, top + 0.02, 0.05), F(s + w * 0.7, floor, 0.42), F(s + w * 0.2, floor, 0.42))
                s += w + rnd.uniform(0.12, 0.5)
            k.box(fall, (49.0, 0.14, 0.9), (0, floor, 0.75), F)
        level(wet, foot, 7.3, floor + 0.05)
        level(lip, 7.3, 6.3, floor + 0.09)
        k.grid(black, [[(x, y, z) for x, z in sq(6.3)] for y in (floor + 0.09, floor - 3.2)], True, 20)
        k.poly(black, *[(x, floor - 3.2, z) for x, z in sq(6.3)])
    # The museum's pavilion: steel in long stripes, low at one end and leaning up to a glass prow at the other.
    steel, line, glass, roof = mat("wt_steel", 0xB7BCBF, 0.35, 0.35), mat("wt_line", 0x878D91, 0.45, 0.35), mat("wt_glass", 0x46545F, 0.12, 0.35), mat("wt_roof", 0x9BA0A3, 0.6, 0.2)
    ring_ = [(38.7, 50.6, 8.5), (30.6, 33.4, 12.5), (22.5, 18.7, 20.0), (16.4, -2.7, 22.5), (2.8, -4.9, 16.5), (1.6, 14.0, 11.5), (1.2, 32.0, 9.5), (3.0, 59.1, 7.5)]
    n = len(ring_)
    for i in range(n):
        (x0, z0, h0), (x1, z1, h1) = ring_[i], ring_[(i + 1) % n]
        rows, prow = 11, i in (2, 3)
        for j in range(rows):
            quad = [(x, g - 0.3 + (h + 0.3) * q, z) for x, z, h, q in ((x0, z0, h0, j / rows), (x1, z1, h1, j / rows), (x1, z1, h1, (j + 1) / rows), (x0, z0, h0, (j + 1) / rows))]
            k.poly(glass if prow else (steel if j % 2 else line), *quad)
        if prow:
            F, half = wall((x0, z0), (x1, z1), (18, 25))
            for q in range(1, 6):
                s = mix(-1, 1, q / 6)
                k.box(steel, (0.22, mix(h0, h1, 0.5) - 1, 0.18), (s * half, g, 0.05), F)
    mx, mz, mh = 17, 26, 13.5
    for (x0, z0, h0), (x1, z1, h1) in zip(ring_, ring_[1:] + ring_[:1]):
        k.poly(roof, (x0, g + h0, z0), (x1, g + h1, z1), (mx, g + mh, mz))
    # The theatre: a cube in marble cut thin, its veins matched so each side is the same from its middle out, on a dark foot.
    marbles = [mat(f"wt_marble_{i}", c, 0.5) for i, c in enumerate((0xE2DDD3, 0xDAD3C6, 0xD1C8B8, 0xC6BBA8))]
    corners = [(158.4, -30.1), (170.6, 16.3), (124.9, 28.2), (112.9, -17.9)]
    base, high = g + 6.6, g + 42.0
    for i in range(4):
        F, half = wall(corners[i], corners[(i + 1) % 4], (141.7, -0.9))
        nu, nv = 20, 20
        for a in range(nu):
            for b in range(nv):
                u, v = abs((a + 0.5) / nu * 2 - 1), abs((b + 0.5) / nv * 2 - 1)
                f = 0.5 + 0.5 * math.sin(7.5 * u + 4.2 * math.sin(3.1 * v + 1.7 * i) + 2.2 * v)
                f = f * 0.75 + 0.25 * (0.5 + 0.5 * math.sin(23 * u * v + 5 * v))
                k.poly(marbles[min(3, int(f ** 1.7 * 4))], *[F(mix(-half, half, (a + p) / nu), mix(base, high, (b + q) / nv)) for p, q in ((0, 0), (1, 0), (1, 1), (0, 1))])
        k.box(deep_, (2 * half - 5, base - g + 0.4, 0.5), (0, g - 0.3, -2.6), F)
        k.facade(line, glass, F, -half * 0.45, half * 0.45, g + 0.6, base - 0.8, 8, 1, (0.04, 0.05), 0.2) if i == 2 else None
    k.poly(marbles[0], *[(x, high, z) for x, z in corners])
    k.poly(deep_, *[(x, base, z) for x, z in corners])
    return k.node("world-trade-memorial", 6.0, 0.5, 14, True, True)


def rounded(points, times=3):
    """A closed run of corners with each cut off again and again, till it's a curve."""
    for _ in range(times):
        points = [tuple(mix(a, b, t) for a, b in zip(p, q)) for p, q in zip(points, points[1:] + points[:1]) for t in (0.25, 0.75)]
    return points


def evenly(ring, step):
    """The same closed line, its points every `step` m or so."""
    ring = ring + ring[:1]
    far = [0.0]
    for p, q in zip(ring, ring[1:]):
        far.append(far[-1] + math.dist(p, q))
    n, out, i = round(far[-1] / step), [], 0
    for j in range(n):
        d = far[-1] * j / n
        while far[i + 1] < d:
            i += 1
        t = (d - far[i]) / max(1e-9, far[i + 1] - far[i])
        out.append((mix(ring[i][0], ring[i + 1][0], t), mix(ring[i][1], ring[i + 1][1], t)))
    return out


def brooklyn_arena():
    # The arena at Atlantic Avenue: two great belts of rusted steel slats wrapped round it, glass between them, the lower one
    # sweeping out over the square in front with a hole through it to the sky, and a low dome of grass on top.
    k = Kit()
    rust = [mat(f"ba_rust_{i}", c, 0.75, 0.15) for i, c in enumerate((0xB0714C, 0x97593F, 0xC28259))]
    under, glass, frame, lit = mat("ba_under", 0x7A5F54, 0.8), mat("ba_glass", 0x36424C, 0.12, 0.35), mat("ba_frame", 0x5C6166, 0.5, 0.3), mat("ba_lit", 0x2F6FB4, 0.4, emit=0x2F6FB4, strength=0.7)
    grass = [mat(f"ba_grass_{i}", c, 0.95) for i, c in enumerate((0x7F8A4A, 0x878F50))]
    rnd = random.Random(3)
    outer = evenly(rounded([(110, -2), (106, 24), (94, 49), (-46, 83), (-77, 46), (-93, 10), (-96, -49), (-70, -66), (-14, -80)]), 3.0)
    body = evenly(rounded([(69, -30), (80, -4), (75, 36), (58, 55), (-44, 79), (-73, 44), (-89, 10), (-91, -46), (-69, -61), (-14, -74)]), 3.0)
    lift = lambda x: ease((x - 18) / 46)  # noqa: E731

    def belt(ring, low, high, rows, lean, slat=0.42):
        """Slats round a line: each row's top edge standing out over the one under it."""
        out, n = outward(ring), len(ring)
        spot = lambda i, t, d: (ring[i % n][0] + out[i % n][0] * d, mix(low(ring[i % n]), high(ring[i % n]), t), ring[i % n][1] + out[i % n][1] * d)  # noqa: E731
        for r in range(rows):
            a, b = r / rows, (r + 1) / rows
            da, db = lean(a), lean(b) + slat
            for i in range(r % 2, n + r % 2, 2):
                m = rust[min(2, int(rnd.random() * 3.0))]
                k.grid(m, [[spot(j, a, da) for j in (i, i + 1, i + 2)], [spot(j, b - 0.02, db) for j in (i, i + 1, i + 2)], [spot(j, b, lean(b)) for j in (i, i + 1, i + 2)]], angle=20)
        return spot

    lower = (lambda p: mix(g + 2.8, g + 8.2, lift(p[0])), lambda p: mix(g + 11.2, g + 14.8, lift(p[0])))
    lean1 = lambda t: -2.2 * (1 - t) ** 2 - 0.9 * t ** 3  # noqa: E731
    spot1 = belt(outer, *lower, 9, lean1)
    upper = (lambda p: g + 14.6 + 0.8 * lift(p[0]), lambda p: g + 21.5 + 2.6 * ease((p[0] + 10) / 90) * (1 - 0.5 * lift(p[0])))
    lean2 = lambda t: -1.6 * (1 - t) ** 2 - 1.6 * t ** 2  # noqa: E731
    spot2 = belt(body, *upper, 8, lean2)
    # Glass from the street to the lower belt, and between the two.
    n = len(body)
    out = outward(body)
    inset = lambda d: [(x + a * d, z + b * d) for (x, z), (a, b) in zip(body, out)]  # noqa: E731
    k.grid(glass, [[(x, y, z) for x, z in inset(-2.4)] for y in (g - 0.5, g + 5.0, g + 10.0, g + 15.2)], True, 40)
    for i in range(0, n, 2):
        (x, z), (a, b) = inset(-2.3)[i], out[i]
        F = Frame((x, 0, z), (-b, a), (a, b))
        k.box(frame, (0.22, 14.6, 0.3), (0, g, 0), F)
    for y in (g + 4.6, g + 9.6):
        k.grid(frame, [[(x, y + h, z) for x, z in inset(d)] for d, h in ((-2.4, 0), (-2.1, 0), (-2.1, 0.3), (-2.4, 0.3))], True, 20)
    # Between the belts, back from the lower one's edge: its flat top.
    m = len(outer)
    near = lambda p, ring: min(range(len(ring)), key=lambda j: math.dist(p, ring[j]))  # noqa: E731
    side = [i for i in range(m) if outer[i][0] < 44]
    first = next(i for i in side if (i - 1) % m not in side)
    order = [(first + j) % m for j in range(len(side))]
    k.grid(under, [[spot1(i, 1, lean1(1)) for i in order], [(lambda q: (q[0], lower[1](outer[i]) - 0.2, q[1]))(inset(-2.4)[near(outer[i], body)]) for i in order]], angle=40)
    k.grid(under, [[spot1(i, 0, lean1(0)) for i in order], [(lambda q: (q[0], lower[0](outer[i]) + 0.2, q[1]))(inset(-2.4)[near(outer[i], body)]) for i in order]], angle=40)
    # The part over the square: from the hole through it out to its edge, flat above and below.
    cx, cz, ax, az = 86.5, 16.0, 8.6, 16.5
    turn, rays = math.radians(14), 56
    hole = lambda a, q=1.0: (cx + (math.cos(a) * ax * math.cos(turn) - math.sin(a) * az * math.sin(turn)) * q, cz + (math.cos(a) * ax * math.sin(turn) + math.sin(a) * az * math.cos(turn)) * q)  # noqa: E731
    tip_ = [spot1(i, 0.5, -1.2) for i in range(m)]
    edge = [(x, z) for x, _, z in tip_]

    def reach_(a):
        """Where the way from the hole's middle through its rim at `a` meets the belt, or the arena's own wall."""
        px, pz = hole(a)
        dx, dz = px - cx, pz - cz
        best = None
        for p, q in zip(edge, edge[1:] + edge[:1]):
            ex, ez = q[0] - p[0], q[1] - p[1]
            det = dx * ez - dz * ex
            if abs(det) < 1e-9:
                continue
            t = ((p[0] - cx) * ez - (p[1] - cz) * ex) / det
            u = ((p[0] - cx) * dz - (p[1] - cz) * dx) / det
            if t > 0 and 0 <= u <= 1 and (best is None or t < best):
                best = t
        x, z = cx + dx * best, cz + dz * best
        if x < 58:
            f = (cx - 58) / (cx - x)
            x, z = 58, cz + dz * best * f
        return x, z
    angles = [TAU * i / rays for i in range(rays)]
    rim, far = [hole(a) for a in angles], [reach_(a) for a in angles]
    for y, m_ in ((g + 8.3, under), (g + 14.5, rust[1])):
        k.grid(m_, [[(mix(p[0], q[0], t), y, mix(p[1], q[1], t)) for p, q in zip(rim, far)] for t in (0, 0.33, 0.66, 1)], True, 40)
    k.grid(lit, [[(x, y, z) for x, z in rim] for y in (g + 9.4, g + 12.4)], True, 40)
    for y0, y1 in ((8.3, 9.4), (12.4, 14.5)):
        k.grid(rust[0], [[(x, g + y, z) for x, z in rim] for y in (y0, y1)], True, 40)
    # The roof: a rim behind the upper belt, then grass over a low dome, in long strips.
    ring0 = [spot2(i, 1, lean2(1)) for i in range(n)]
    mx, mz = -4.0, 6.0
    dome = lambda q: [(mix(mx, x, q), mix(y, g + 34.5, 1 - q ** 2.2), mix(mz, z, q)) for x, y, z in ring0]  # noqa: E731
    k.grid(under, [ring0, [(x, y - 0.9, z) for x, y, z in dome(0.985)], [(x, y - 0.9, z) for x, y, z in dome(0.95)], dome(0.95)], True, 30)
    levels = [0.95, 0.85, 0.74, 0.62, 0.5, 0.37, 0.24, 0.12, 0.001]
    for i, (a, b) in enumerate(zip(levels, levels[1:])):
        A, B = dome(a), dome(b)
        for j in range(0, n, 4):
            idx = [(j + q) % n for q in range(5)] if j + 4 <= n else [q % n for q in range(j, n + 1)]
            k.grid(grass[(j // 4) % 2], [[A[q] for q in idx], [B[q] for q in idx]], angle=60)
    # The way down to the subway on the square: a wedge of steel and glass under a slope of the same grass, open to the arena.
    foot = rounded([(127, 44.5), (122.5, 43.5), (121.8, 40), (124.4, 26.4), (127.5, 23.8), (133.5, 24), (136.5, 26.4), (142, 35), (148, 40.5), (146, 44)], 2)
    slope = lambda x, up=0.0: mix(g + 6.0, g + 0.7, clamp((x - 121.8) / 26, 0, 1)) + up  # noqa: E731
    lip = [(x + a * 0.5, z + b * 0.5) for (x, z), (a, b) in zip(foot, outward(foot))]
    k.poly(grass[0], *[(x, slope(x, 0.35), z) for x, z in lip])
    k.grid(rust[1], [[(x, slope(x, up), z) for x, z in lip] for up in (-0.25, 0.35)], True, 40)
    k.poly(under, *[(x, slope(x, -0.25), z) for x, z in reversed(lip)])
    k.grid(glass, [[(x, g - 0.4, z) for x, z in foot], [(x, slope(x, -0.2), z) for x, z in foot]], True, 40)
    for i in range(0, len(foot), 2):
        x, z = foot[i]
        k.pipe(frame, [(x, g, z), (x, slope(x, -0.2), z)], 0.1, 4, caps=False)
    return k.node("brooklyn-arena", 8.0, 0.5, 12, True, True)


def brooklyn_museum():
    # The Brooklyn Museum on Eastern Parkway: a long limestone front in tall pilasters with a statue over each, the portico and
    # its carved pediment in the middle, the shallow dome behind, and the half-round of glass steps at its foot.
    k = Kit()
    stone, trim, dark, roof = mat("bm_stone", 0xDBCFB6, 0.9), mat("bm_trim", 0xE6DCC6, 0.86), mat("bm_glass", 0x272C33, 0.25, 0.25), mat("bm_roof", 0xA59C8A, 0.92)
    clear_, steel, step = mat("bm_clear", 0xA3C2BA, 0.12, 0.15), mat("bm_steel", 0xC9CFD0, 0.4, 0.35), mat("bm_step", 0xBDB7A9, 0.92)
    b, o, e, t = g + 5.2, g + 18.4, g + 20.9, g + 25.0      # (The tops of the basement, the pilasters, the frieze and the attic.)

    def front(p, q, inside, bays, figures=True, rich=True):
        """A length of the outside: basement, tall windows with small ones over them between pilasters, frieze, attic."""
        F, h = wall(p, q, inside)
        k.box(stone, (2 * h, b - g + 0.3, 0.5), (0, g - 0.3, 0), F)
        k.cornice(trim, F, -h, h, [(0.25, b - 0.2), (0.6, b), (0.6, b + 0.35), (0, b + 0.5)])
        k.cornice(trim, F, -h - 0.4, h + 0.4, [(0, o), (0.4, o + 0.1), (0.4, o + 0.8), (0.5, o + 0.9), (0.5, o + 1.5), (1.3, o + 2.1), (1.4, e), (0.1, e + 0.1)])
        k.cornice(trim, F, -h - 0.2, h + 0.2, [(0, t - 0.9), (0.6, t - 0.5), (0.7, t), (-0.2, t)])
        w = 2 * h / bays
        for i in range(bays):
            s = -h + (i + 0.5) * w
            for y, tall, ww in ((g + 1.6, 1.9, 1.5), (b + 1.3, 5.2, 2.5), (b + 9.0, 2.7, 2.1)):
                k.box(trim, (ww + 0.7, tall + 0.7, 0.2), (s, y - 0.35, 0.16 if y < b else 0), F)
                k.box(dark, (ww, tall, 0.26), (s, y, 0.18 if y < b else 0.02), F)
                if rich:
                    for a in (-1, 1):
                        k.box(trim, (0.08, tall, 0.1), (s + a * ww / 6, y, 0.3 if y < b else 0.15), F)
                    k.box(trim, (ww, 0.08, 0.1), (s, y + tall * 0.5, 0.3 if y < b else 0.15), F)
            k.box(trim, (3.5, 0.45, 0.6), (s, b + 7.0, 0.2), F)
        for i in range(bays + 1):
            s = clamp(-h + i * w, -h + 0.6, h - 0.6)
            k.box(trim, (1.15, o - b - 0.4, 0.55), (s, b + 0.4, 0.2), F)
            k.box(trim, (1.5, 0.7, 0.75), (s, o - 0.75, 0.25), F)
            k.box(trim, (1.4, 0.5, 0.7), (s, b + 0.4, 0.25), F)
            if figures and 0 < i < bays:
                k.box(trim, (1.2, 0.3, 0.9), (s, e + 0.1, 0.4), F)
                person(k, trim, tuple(F(s, e + 0.35, 0.5)), math.atan2(F(0, 0, 1)[2] - F(0, 0, 0)[2], F(0, 0, 1)[0] - F(0, 0, 0)[0]), 3.0, gown=True)
        # The cresting along the top.
        for i in range(max(2, round(2 * h / 1.7))):
            s = -h + (i + 0.5) * 2 * h / max(2, round(2 * h / 1.7))
            k.box(trim, (0.75, 0.85, 0.25), (s, t, 0.45), F, 0.45)

    # What stands: the front range, the block the dome is on, the wing behind and the court's far side.
    walls(k, stone, RECT(-20, 0, -72, 76.5), g - 0.4, t, roof)
    walls(k, stone, RECT(-27.5, -19, -21, 13), g - 0.4, t, roof)
    walls(k, stone, RECT(-79.2, -19.9, 13.2, 78), g - 0.4, t - 1.5, roof)
    walls(k, stone, RECT(-61.5, -20.1, 77.9, 92.8), g - 0.4, t - 8, roof)
    walls(k, stone, RECT(-15, 1.4, -72.8, -57), g - 0.4, t + 0.2, roof)
    walls(k, stone, RECT(-15, 1.4, 61, 76.9), g - 0.4, t + 0.2, roof)
    mid = (-10, 1.6)
    front((0, -57), (0, -13.5), mid, 7)
    front((0, 16.7), (0, 61), mid, 7)
    for z0, z1 in ((-72.8, -57), (61, 76.9)):
        front((1.4, z0), (1.4, z1), mid, 3, False)
        F = facing(1.4, (z0 + z1) / 2, 1, 0)
        for s in (-7.0, -2.6, 2.6, 7.0):
            k.column(trim, F, s, 0.75, b + 0.4, o, 0.62, 10)
    front((-20, -72.8), (1.4, -72.8), mid, 4, False)
    front((-20, 76.9), (1.4, 76.9), mid, 4, False)
    front((-79.2, 13.2), (-79.2, 78), (-40, 40), 9, False, False)
    front((-78, 13.2), (-28, 13.2), (-40, 40), 7, False, False)
    front((-79.2, 78), (-62, 78), (-40, 40), 2, False, False)
    front((-20, -72), (-20, -22), (-10, 0), 7, False, False)
    # The middle block, higher than the rest, and the dome.
    c = 1.6
    hi = g + 30.0
    block = RECT(-27, 0.8, c - 16.5, c + 16.5)
    walls(k, stone, block, t - 6, hi, roof)
    k.band(trim, block, [(0, hi - 5.4), (0.3, hi - 5.3), (0.3, hi - 4.6), (0, hi - 4.5)])
    k.band(trim, block, [(0, hi - 1.5), (0.7, hi - 1.0), (0.9, hi - 0.4), (0.9, hi), (-0.3, hi)])
    for (p, q) in zip(block, block[1:] + block[:1]):
        F, h = wall(p, q, (-13, c))
        n = round(2 * h / 2.0)
        for i in range(n):
            k.box(trim, (0.9, 1.0, 0.3), (-h + (i + 0.5) * 2 * h / n, hi, 0.5), F, 0.4)
    k.turned(stone, [(13.6, hi - 0.2), (13.6, hi + 1.4), (13.0, hi + 1.5), (13.0, hi + 2.4), (12.3, hi + 2.5), (12.3, hi + 3.3)], 40, (-13, 0, c), angle=20)
    k.turned(roof, [(12.3, hi + 3.3), (11.2, hi + 5.0), (9.2, hi + 6.7), (6.4, hi + 8.1), (3.3, hi + 8.9), (2.2, hi + 9.0), (2.2, hi + 9.6), (0.01, hi + 9.9)], 40, (-13, 0, c), angle=30)
    # The portico: six great columns on a high floor, the wall and its doors behind them, the pediment over.
    P, f, w = facing(12.0, c, 1, 0), g + 7.6, 13.6
    k.box(stone, (2 * w + 0.6, f - g + 0.3, 12.8), (0, g - 0.3, -5.6), P)
    for i in range(6):
        s = mix(-12.3, 12.3, i / 5)
        k.turned(trim, [(1.0, f), (1.0, f + 0.25), (0.86, f + 0.55), (0.78, f + 0.7), (0.76, f + 4.4), (0.66, o - 0.9), (0.66, o - 0.75), (0.85, o - 0.5), (0.9, o - 0.1)], 14, tuple(P(s, 0, -0.6)))
        for a in (-1, 1):
            k.ball(trim, 0.34, tuple(P(s + a * 0.72, o - 0.55, 0.05)), (1, 1, 1.4), 7, 5)
        k.box(trim, (2.0, 0.22, 1.9), (s, o - 0.12, -0.6), P)
    for s in (-12.3, 12.3):
        for d in (-4.4, -8.2):
            k.turned(trim, [(0.86, f), (0.78, f + 0.7), (0.66, o - 0.8), (0.9, o)], 12, tuple(P(s, 0, d)))
    k.box(stone, (2 * w, e - o, 12.4), (0, o, -5.4), P)
    k.cornice(trim, P, -w - 0.4, w + 0.4, [(0.8, o), (0.95, o + 0.9), (1.05, o + 1.0), (1.05, o + 1.6), (1.9, o + 2.1), (2.0, e), (0.2, e + 0.1)])
    temple_front(k, stone, trim, P, w, e, 5.0, 11.6)
    for i in range(-6, 7):
        s = i * 2.1
        k.box(trim, (0.8, 0.9, 0.3), (s, e + 0.95 + 5.0 * (1 - abs(s) / w), 0.6), P, 0.4)
    k.poly(roof, P(-w, e + 0.1, 0), P(0, e + 5.0, 0), P(0, e + 5.0, -11.6), P(-w, e + 0.1, -11.6))
    k.poly(roof, P(w, e + 0.1, 0), P(0, e + 5.0, 0), P(0, e + 5.0, -11.6), P(w, e + 0.1, -11.6))
    W = facing(0.9, c, 1, 0)
    k.box(dark, (3.0, 7.0, 0.3), (0, f, 0), W)
    k.box(trim, (4.6, 0.8, 0.8), (0, f + 7.0, 0.2), W)
    for s in (-9.8, -4.9, 4.9, 9.8):
        k.box(dark, (1.9, 5.0, 0.2), (s, f + 0.8, 0.02), W)
    # The half-round of glass: a wall of it at the street, a rim of steel over that, and the roof in steps up to the portico.
    span = math.radians(84)
    at = lambda r, y, a: (1.5 + math.cos(a) * r, y, c + math.sin(a) * r)  # noqa: E731
    arc = [mix(-span, span, i / 40) for i in range(41)]
    k.grid(dark, [[at(26.5, y, a) for a in arc] for y in (g, g + 4.4)], angle=40)
    for i, a in enumerate(arc):
        if i % 2 == 0:
            k.pipe(steel, [at(26.7, g, a), at(26.7, g + 4.4, a)], 0.12, 5, caps=False)
            k.pipe(steel, [at(26.7, g + 4.2, a), at(33.2, g + 5.0, a)], 0.1, 4, caps=False)
    k.grid(steel, [[at(r, y, a) for a in arc] for r, y in ((26.4, g + 4.4), (33.4, g + 4.9), (33.4, g + 5.4), (28.6, g + 5.5))], angle=30)
    r0, y0 = 28.6, g + 5.5
    for i in range(6):
        r1, y1 = r0 - 2.5, y0 + 0.62
        k.grid(clear_, [[at(r, y, a) for a in arc] for r, y in ((r0, y0), (r0, y0 + 0.36), (r1, y1))], angle=20)
        k.grid(steel, [[at(r, y, a) for a in arc] for r, y in ((r0 + 0.08, y0 + 0.28), (r0 + 0.08, y0 + 0.42), (r0 - 0.2, y0 + 0.46))], angle=20)
        r0, y0 = r1, y1
    for h in (0.55, 1.1):
        k.pipe(steel, [at(33.2, g + 5.4 + h, a) for a in arc], 0.05, 4)
    for a in arc[::2]:
        k.pipe(steel, [at(33.2, g + 5.4, a), at(33.2, g + 6.5, a)], 0.05, 4, caps=False)
    # Low steps of stone round the square before it, open in the middle.
    for sgn in (-1, 1):
        bit = [sgn * mix(math.radians(20), math.radians(74), i / 16) for i in range(17)]
        for i in range(3):
            r, y = 38.0 + i * 1.3, g + 0.36 * (i + 1)
            k.grid(step, [[at(q, h, a) for a in bit] for q, h in ((r, g - 0.4 if i == 0 else y - 0.36), (r, y), (r + 1.3, y))], angle=20)
        k.grid(step, [[at(q, h, a) for a in bit] for q, h in ((41.9, g + 1.08), (43.0, g + 1.08), (43.0, g - 0.4))], angle=20)
        for a in (bit[0], bit[-1]):
            k.poly(step, *[at(q, h, a) for q, h in ((38.0, g - 0.4), (38.0, g + 0.36), (39.3, g + 0.36), (39.3, g + 0.72), (40.6, g + 0.72), (40.6, g + 1.08), (43.0, g + 1.08), (43.0, g - 0.4))])
    return k.node("brooklyn-museum", 6.0, 0.5, 12, True, True)


def red_lighthouse():
    # The little red lighthouse under the George Washington Bridge: twelve metres of red iron on a drum of stone, a railed
    # gallery round its lantern, and an iron fence at its foot.
    k = Kit()
    red, dark, white = mat("rl_red", 0xC2262E, 0.45, 0.1), mat("rl_seam", 0x93191F, 0.6), mat("rl_white", 0xDADDDD, 0.4, 0.2)
    stone, iron, glass, lamp = mat("rl_stone", 0xA79C88, 0.95), mat("rl_iron", 0x23262A, 0.55, 0.4), mat("rl_glass", 0xAFC6CF, 0.1, 0.2), mat("rl_lamp", 0xFFF1C4, 0.4, emit=0xFFE9A8, strength=1.2)
    b = g + 1.1
    k.turned(stone, [(4.5, g - 2.5), (4.5, g + 0.5), (4.35, g + 0.6), (4.2, b), (0.01, b)], 28, (0, 0, 0), angle=20)
    at = lambda y: mix(2.45, 1.72, (y - b) / 8.6)  # noqa: E731
    k.turned(red, [(2.6, b), (2.6, b + 0.25), (at(b + 0.3), b + 0.3), (at(b + 8.6), b + 8.6)], 36, (0, 0, 0), angle=20)
    for y in (2.1, 4.3, 6.5):
        k.turned(dark, [(at(b + y) + 0.005, b + y), (at(b + y) + 0.035, b + y + 0.02), (at(b + y) + 0.03, b + y + 0.08), (at(b + y) - 0.005, b + y + 0.1)], 36, (0, 0, 0), angle=20)
    # The gallery on its brackets, and the white rail round it.
    k.turned(red, [(1.7, b + 8.2), (1.78, b + 8.5), (2.35, b + 9.0), (2.42, b + 9.05), (2.42, b + 9.22), (1.2, b + 9.25)], 36, (0, 0, 0), angle=20)
    for i in range(16):
        a = TAU * i / 16
        c, s = math.cos(a), math.sin(a)
        k.pipe(dark, [(c * 1.7, b + 7.9, s * 1.7), (c * 1.84, b + 8.45, s * 1.84), (c * 2.3, b + 8.96, s * 2.3)], 0.06, 4)
        k.pipe(white, [(c * 2.34, b + 9.2, s * 2.34), (c * 2.34, b + 10.25, s * 2.34)], 0.03, 4, caps=False)
    for y in (9.5, 9.75, 10.0, 10.25):
        k.pipe(white, [(math.cos(TAU * i / 32) * 2.34, b + y, math.sin(TAU * i / 32) * 2.34) for i in range(33)], 0.03, 4, caps=False)
    # The lantern: a low red wall, eight panes, the lamp inside, a dark cap with a ball on it.
    k.turned(white, [(1.22, b + 9.2), (1.22, b + 9.7), (1.28, b + 9.72), (1.28, b + 9.8), (1.1, b + 9.82)], 16, (0, 0, 0), angle=20)
    k.turned(lamp, [(0.01, b + 9.8), (0.3, b + 9.9), (0.34, b + 10.4), (0.2, b + 10.8), (0.01, b + 10.85)], 12, (0, 0, 0))
    k.turned(glass, [(0.62, b + 9.8), (0.62, b + 11.0)], 8, (0, 0, 0), angle=10)
    for i in range(8):
        a = TAU * i / 8
        c, s = math.cos(a) * 1.18, math.sin(a) * 1.18
        k.pipe(white, [(c, b + 9.8, s), (c, b + 11.1, s)], 0.05, 4, caps=False)
    k.turned(iron, [(1.0, b + 11.05), (1.42, b + 11.05), (1.4, b + 11.18), (0.75, b + 11.75), (0.22, b + 12.0), (0.18, b + 12.15)], 16, (0, 0, 0), angle=30)
    k.ball(iron, 0.24, (0, b + 12.35, 0), (1, 1, 1), 10, 7)
    k.pipe(iron, [(0, b + 12.5, 0), (0, b + 13.1, 0)], 0.025, 4)
    # Its door toward the path, and a round window with a hood over it on each side, higher up.
    for ax, az, y, w, h in ((-0.75, 0.66, b + 0.3, 1.0, 2.0),):
        n = math.hypot(ax, az)
        F = facing(ax / n * (at(y + 1) - 0.02), az / n * (at(y + 1) - 0.02), ax / n, az / n)
        k.box(dark, (w + 0.3, h + 0.2, 0.16), (0, y, 0.02), F)
        k.box(red, (w, h, 0.2), (0, y, 0.04), F)
    for q, y in ((0.75, 5.3), (0.25, 5.3), (0.0, 3.4), (0.5, 5.3)):
        a = TAU * q + 0.72
        c, s = math.cos(a), math.sin(a)
        r = at(b + y)
        F = facing(c * r, s * r, c, s)
        k.box(red, (0.86, 1.05, 0.16), (0, b + y - 0.55, 0), F)
        k.box(dark, (1.1, 0.12, 0.3), (0, b + y + 0.5, 0.04), F)
        k.box(dark, (1.0, 0.1, 0.24), (0, b + y - 0.62, 0.02), F)
        ring = [tuple(F(math.cos(TAU * j / 14) * 0.26, b + y - 0.02 + math.sin(TAU * j / 14) * 0.26, 0.1)) for j in range(15)]
        k.pipe(dark, ring, 0.05, 5, caps=False)
        k.poly(iron, *ring[:-1])
    # The fence.
    for i in range(48):
        a = TAU * (i + 0.5) / 48
        c, s = math.cos(a) * 3.9, math.sin(a) * 3.9
        k.pipe(iron, [(c, b, s), (c, b + 2.1, s)], 0.028 if i % 6 else 0.05, 4, caps=False)
    for y in (0.35, 1.8):
        k.pipe(iron, [(math.cos(TAU * i / 48) * 3.9, b + y, math.sin(TAU * i / 48) * 3.9) for i in range(49)], 0.035, 4, caps=False)
    return k.node("red-lighthouse", 5.0, 0.5, 12, True, True)


# Little Island's edge, m north and east of its middle, and its hills (icon-places.js's `isle` has the same).
ISLE = [(66.6, -36.8), (61.2, -26), (57.6, -22.4), (53.1, -10.6), (48.6, -7), (45, 3.9), (39.5, 8.4), (36.8, 19.2), (32.3, 22.8), (31.4, 28.3), (19.6, 48.1), (11.5, 42.7), (1.6, 39.1), (-2.9, 34.6), (-13.8, 30.1), (-18.3, 26.4), (-37.3, 18.3), (-49, 9.3), (-66.2, 1.1), (-35.5, -54), (-30.1, -59.4), (-27.4, -69.4), (-22.8, -73.9), (-19.2, -83.8), (-0.2, -73.9), (4.3, -69.4), (16, -66.7), (19.6, -62.1), (25.1, -62.1), (40.4, -54)]
ISLE_HIGH, ISLE_HILLS = 4.4, [(-22, -76, 50, 14), (62, -34, 44, 7.5), (-58, 2, 42, 8)]


def little_island():
    # Little Island: a park on a hundred and more tulips of pale concrete standing in the Hudson, tall at three of its corners.
    k = Kit()
    shell = [mat(f"li_shell_{i}", c, 0.85) for i, c in enumerate((0xC4C0B6, 0xB6B2A8, 0xCFCBC2))]
    dim, soil, wood, rust, lawn = mat("li_dim", 0x35352F, 0.95), mat("li_soil", 0x4C4636, 0.95), mat("li_wood", 0x4B4238, 0.95), mat("li_rust", 0x5C3F2C, 0.85), mat("li_lawn", 0x5E7F3E, 0.95)
    leaf = [mat(f"li_leaf_{i}", c, 0.95) for i, c in enumerate((0x5E7336, 0x74853F, 0x4B6231, 0x8A7D45))]
    rnd = random.Random(55)
    hill = lambda x, z: sum(m * (0.5 + 0.5 * math.cos(math.pi * math.hypot(x - u, z - v) / r)) for u, v, r, m in ISLE_HILLS if math.hypot(x - u, z - v) < r)  # noqa: E731
    low = g - ISLE_HIGH
    edge = evenly(ISLE, 5.0)
    out = outward(edge)
    # (Its two bridges come in here.)
    gate = lambda x, z: math.hypot(x - 38, z - 13) < 5.5 or math.hypot(x + 38, z - 19) < 5.5  # noqa: E731

    def tulip(x, z, wide, m):
        """One of them: a stem out of the water, opening to a squarish cup whose lip stands a little over the ground in it."""
        cols, turn = 12, rnd.random() * TAU
        top = lambda a: g + hill(x + math.cos(a) * wide * 0.7, z + math.sin(a) * wide * 0.7) + 0.8 + 0.22 * math.cos(2 * a + x)  # noqa: E731
        square = lambda a: (abs(math.cos(a - turn)) ** 3.4 + abs(math.sin(a - turn)) ** 3.4) ** (-1 / 3.4)  # noqa: E731
        flare = min(5.2, (g + hill(x, z) - low) * 0.8 + 1.0)
        rows = []
        for t in (-1.0, 0.0, 0.18, 0.36, 0.54, 0.7, 0.84, 0.94, 1.0):
            row = []
            for i in range(cols):
                a = TAU * i / cols
                r = 0.5 if t <= 0 else mix(0.5, wide * mix(1, square(a), 0.8), 1 - (1 - t ** 1.7) ** 0.62)
                row.append((x + math.cos(a) * r, low - 2.0 if t < 0 else mix(top(a) - flare, top(a), t), z + math.sin(a) * r))
            rows.append(row)
        k.grid(m, rows, True, 50)
        lip = [(x + (p[0] - x) * 0.88, p[1], z + (p[2] - z) * 0.88) for p in rows[-1]]
        k.grid(m, [rows[-1], lip, [(p[0], p[1] - 0.5, p[2]) for p in lip]], True, 20)
        k.poly(soil, *[(p[0], p[1] - 0.45, p[2]) for p in reversed(lip)])
        for _ in range(3):
            a, r, c = rnd.random() * TAU, wide * (0.45 + rnd.random() * 0.4), 0.55 + rnd.random() * 0.75
            k.ball(rnd.choice(leaf), c, (x + math.cos(a) * r, top(a) - 0.2 + c * 0.2, z + math.sin(a) * r), (1.25, 0.8 + rnd.random() * 0.5, 1.25), 7, 5)

    for (x, z), (a, b) in zip(edge, out):
        if not gate(x, z):
            tulip(x + a * 0.5, z + b * 0.5, 2.75 + rnd.random() * 0.45, shell[int(rnd.random() * 3)])
    # A second rank between them, a step in and lower, and the dark under the ground behind.
    mid = [((x + p) / 2 - (a + c) * 0.9, (z + q) / 2 - (b + d) * 0.9) for (x, z), (p, q), (a, b), (c, d) in zip(edge, edge[1:] + edge[:1], out, out[1:] + out[:1])]
    for x, z in mid:
        h = g + hill(x, z)
        k.turned(shell[1], [(0.42, low - 2), (0.42, h - 4.6), (0.7, h - 3.2), (1.5, h - 1.8), (2.3, h - 0.7)], 8, (x, 0, z), angle=50)
    at = lambda d: [(x + a * d, z + b * d) for (x, z), (a, b) in zip(edge, out)]  # noqa: E731
    k.grid(dim, [[(x, y(x, z), z) for x, z in at(-3.4)] for y in (lambda x, z: low - 1, lambda x, z: g + hill(x, z) - 0.6)], True, 60)
    # The lawn along the edge, over where the game's own ground falls away to the river.
    k.grid(lawn, [[(x, g + hill(x, z) + up, z) for x, z in at(d)] for d, up in ((-1.9, 0.07), (-4.5, 0.07), (-7.5, 0.07), (-10.5, 0.07), (-13, -0.25))], True, 60)
    for d, n, big in ((-3.6, 1, 0.9), (-6.5, 2, 1.0), (-9.5, 3, 0.8)):
        for (x, z), (u, v) in list(zip(at(d), at(d - 1)))[::n]:
            if hill(x, z) < 0.6 or gate(x, z) or rnd.random() < 0.35:
                continue
            c = big * (0.6 + rnd.random() * 0.7)
            k.ball(rnd.choice(leaf), c, (x + rnd.random(), g + hill(x, z) + c * 0.35, z + rnd.random()), (1.2, 0.85, 1.2), 7, 5)
    # Small trees, on the hills most.
    for (x, z) in at(-7)[::2] + at(-11)[1::3]:
        if math.hypot(x - 38, z - 13) < 11 or math.hypot(x + 38, z - 19) < 11 or rnd.random() < (0.15 if hill(x, z) > 1.5 else 0.6):
            continue
        h, t, m = g + hill(x, z), 2.0 + rnd.random() * 1.4, rnd.choice(leaf[:3])
        k.pipe(wood, [(x, h - 0.2, z), (x + rnd.random() * 0.4, h + t, z)], 0.12, 5)
        for _ in range(4):
            a, r, c = rnd.random() * TAU, rnd.random() * 0.9, 0.9 + rnd.random() * 0.7
            k.ball(m, c, (x + math.cos(a) * r, h + t + rnd.random() * 1.5, z + math.sin(a) * r), (1.1, 0.85, 1.1), 7, 5)
    # A fence along the overlooks.
    rail = [(x - a * 2.9, z - b * 2.9) for (x, z), (a, b) in zip(edge, out)]
    for p, q in zip(rail, rail[1:] + rail[:1]):
        if hill(*p) < 1.6 or hill(*q) < 1.6:
            continue
        for h in (0.55, 1.15):
            k.pipe(rust, [(p[0], g + hill(*p) + h, p[1]), (q[0], g + hill(*q) + h, q[1])], 0.05, 4, caps=False)
        for t in (0, 0.33, 0.66):
            x, z = mix(p[0], q[0], t), mix(p[1], q[1], t)
            k.pipe(rust, [(x, g + hill(x, z) - 0.3, z), (x, g + hill(x, z) + 1.2, z)], 0.05, 4)
    # What's left of the old pier: posts standing in the water south and west of it.
    for _ in range(150):
        x, z = round((-74 + rnd.random() * 62) / 3.2) * 3.2 + rnd.random() * 0.5, round((-104 + rnd.random() * 74) / 3.2) * 3.2 + rnd.random() * 0.5
        if min(math.dist((x, z), p) for p in edge) < 6 or x + 0.65 * z > -60:
            continue
        k.pipe(wood, [(x, low - 1.5, z), (x + rnd.random() * 0.2, low + 0.5 + rnd.random() * 1.3, z)], 0.16, 5)
    return k.node("little-island", 8.0, 0.5, 12, True, True)

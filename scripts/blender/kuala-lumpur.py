"""Kuala Lumpur's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places-southeast.js says where, and which mapped
buildings each takes the place of).

    ~/bl/bin/python scripts/blender/kuala-lumpur.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places-southeast.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from tokyo import SIDES, facing, skirt, gabled  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402
from india import battlements, dome, niches, solid  # noqa: E402
from shanghai import loft, metal, stone  # noqa: E402
from singapore import own  # noqa: E402
from towers import banded, ccw, cut, fins, out_of, prism, rounded  # noqa: E402
from southeast import arches, build, canopy_tower, sides_of  # noqa: E402


def horseshoe(k, wall, trim, dark, F, s0, s1, y0, y1, n, fill=0.66, head=0.62):
    """A row of banded round arches, dark behind, white round their heads."""
    arches(k, wall, F, s0, s1, y0, y1, n, fill, head, 0.8, (0.32, 0.14), dark, trim)


# ------------------------------------------------------------------ the towers

def star(r, arc=3):
    """The towers' plan: two squares laid across one another, a round bay in each of the eight angles between."""
    pts = []
    for i in range(8):
        a = TAU * i / 8
        pts.append((math.cos(a) * r, math.sin(a) * r))
        m = a + TAU / 16
        q = r * 0.79
        for j in range(arc):
            t = m + (j - (arc - 1) / 2) / arc * 1.9
            pts.append((math.cos(m) * q + math.cos(t) * r * 0.165, math.sin(m) * q + math.sin(t) * r * 0.165))
    return pts


def petronas():
    # 1998: two towers 452 m high, 88 floors, joined by a bridge at the forty-first; a round tower of 44 floors at the hip of each; the shopping centre at
    # their feet. +x runs from the west tower to the east one, -z is the way they face, over the fountains to Jalan Ampang.
    k = Kit()
    steel, pane, dark = metal("klcc_steel", 0xB9C2C6, 0.32, 0.55), glass(0x6C8794), metal("klcc_line", 0x8D989D, 0.4, 0.5)
    for s in (-1, 1):
        x = s * 54.3
        at = lambda pts, x=x: [(x + a, b) for a, b in pts]  # noqa: E731
        for r, y0, y1, f in ((27, 0, 22, 7.3), (25.6, 22, 244, 7.4), (22.6, 244, 292, 6.9), (19.4, 292, 336, 7.3), (15.6, 336, 358, 7.3)):
            banded(k, steel, pane, at(star(r)), y0, y1, f, 0.46, 0.55, steel, 25, 1.2)
        # The crown: rings that close in on the mast, a ball, the needle.
        prof = [(14.2, 358), (14.2, 361), (12.4, 361.6), (12.2, 367), (10.4, 368), (10.0, 374), (7.8, 375.4), (7.4, 381), (5.4, 383), (4.8, 389), (3.2, 392), (2.6, 402), (1.6, 404), (1.2, 415)]
        k.turned(steel, prof, 16, (x, 0, 0), angle=25)
        for y, r in ((361.8, 12.6), (368.2, 10.6), (375.6, 8.0), (383.2, 5.6)):
            k.turned(pane, [(r, y), (r - 0.2, y + 3.6)], 16, (x, 0, 0), angle=25)
            k.turned(steel, [(r + 0.9, y + 3.6), (r + 0.9, y + 4.2), (r - 0.8, y + 4.6)], 16, (x, 0, 0), angle=25)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(steel, [(x + math.cos(a) * 14.6, 357, math.sin(a) * 14.6), (x + math.cos(a) * 8.4, 378, math.sin(a) * 8.4), (x + math.cos(a) * 1.4, 404, math.sin(a) * 1.4)], 0.5, 4)
        k.ball(steel, 2.6, (x, 417, 0), (1, 1, 1), 12, 8)
        k.pipe(steel, [(x, 418, 0), (x, 452, 0)], 0.75, 6, 0.12)
        # Its companion.
        c = (x - s * 4, -41.5)
        ring = [(c[0] + math.cos(TAU * i / 28) * 13.8, c[1] + math.sin(TAU * i / 28) * 13.8) for i in range(28)]
        banded(k, steel, pane, ring, 0, 178, 7.4, 0.46, 0.5, steel, 40, 1.4)
        k.turned(steel, [(12, 178), (11.4, 182), (0.1, 183)], 24, (c[0], 0, c[1]))
        k.box(steel, (14, 170, 18), (c[0] + s * 1.5, 0, -30))
        k.turned(dark, [(30.5, 0), (30.5, 5.4), (29, 5.8)], 32, (x, 0, 0))
    # The bridge, two storeys, on its two long legs.
    for y in (170, 175.4):
        k.box(steel, (58, 1.2, 5.2), (0, y, 0))
    k.box(pane, (58, 9, 4.6), (0, 170.6, 0))
    k.box(steel, (58, 0.8, 5.4), (0, 179.6, 0))
    k.turned(steel, [(3.0, 0), (3.6, 1), (3.6, 4), (3.0, 5)], 12, (0, 166.4, 0))
    for s in (-1, 1):
        k.pipe(steel, [(s * 27.5, 122, 0), (s * 0.8, 168, 0)], 1.15, 8)
    # The mall behind and between: a stone hall with a round glazed front to the plaza.
    here = lambda pts: [own(3.157391 + (a * math.cos(math.radians(3)) - b * math.sin(math.radians(3))) / 111195, 101.7122 + (a * math.sin(math.radians(3)) + b * math.cos(math.radians(3))) / (111195 * math.cos(math.radians(3.157))), 3.157925, 101.711796, 50) for a, b in pts]  # noqa: E731
    mall = ccw(here([(-13, 108), (-18, 51), (-53, 12), (-108, 12), (-117, 5), (-115, -69), (-51, -70), (-50, -118), (-9, -118), (-2, -103), (-5, -85), (4, -64), (24, -61), (37, -40), (60, -10), (70, 10), (78, 30), (76, 75), (62, 110), (39, 118)]))
    white = stone("klcc_stone", 0xD8D2C6)
    banded(k, white, pane, mall, 0, 27, 6.75, 0.5, 0.3, stone("klcc_roof", 0xA9A9A2), 25, 1.2)
    k.turned(pane, [(16, 27), (14.5, 31), (9, 35), (0.1, 37)], 20, (0, 0, 58), angle=50)
    for y, z in ((0, -33), (6.4, -31)):
        k.box(steel, (52, 0.8, 9), (0, y + 6, z))
    k.box(pane, (50, 13, 1), (0, 0, -27))
    return k.node("petronas-towers", 14.0, 0.5, 6)


def merdeka():
    # 2023: 679 m to the tip of its mast, the second tallest anywhere: long triangles of blue glass folded round one another, in at the waist and out again.
    k = Kit()
    pane, line, cap = glass(0x5B87A6), metal("mdk_line", 0xC9D5DB, 0.3, 0.6), metal("mdk_cap", 0x9DB1BC, 0.35, 0.5)
    c = (4, 1)
    base = [(-24, -12), (4, -40), (19, -37), (34, 4), (16, 24), (-6, 42)]
    ring = lambda q, half=0: [(c[0] + (mix(base[i][0], base[(i + 1) % 6][0], half) - c[0]) * q, c[1] + (mix(base[i][1], base[(i + 1) % 6][1], half) - c[1]) * q) for i in range(6)]  # noqa: E731
    levels = [(0, ring(1.12), 0), (190, ring(0.98, 0.5), 1), (350, ring(0.72), 0), (505, ring(0.86, 0.5), 1)]
    edges = []
    for (y0, A, h0), (y1, B, _) in zip(levels, levels[1:]):
        tri = []
        for i in range(6):
            j = (i + 1) % 6
            if h0 == 0:  # B's i lies between A's i and i + 1
                tri += [((A[i], y0), (A[j], y0), (B[i], y1)), ((B[i], y1), (A[j], y0), (B[j], y1))]
                edges += [((A[i], y0), (B[i], y1)), ((A[j], y0), (B[i], y1))]
            else:        # A's i lies between B's i and i + 1
                tri += [((A[i], y0), (B[j], y1), (B[i], y1)), ((A[i], y0), (A[j], y0), (B[j], y1))]
                edges += [((A[i], y0), (B[i], y1)), ((A[i], y0), (B[j], y1))]
        for t in tri:
            k.poly(pane, *[(p[0], y, p[1]) for p, y in t])
        # The floors, as fine lines round it, four together.
        rows = round((y1 - y0) / 13)
        for q in range(1, rows + 1):
            t = q / rows
            loop = []
            for i in range(6):
                j = (i + 1) % 6
                pair = ((A[i], B[i]), (A[j], B[i])) if h0 == 0 else ((A[i], B[i]), (A[i], B[j]))
                loop += [(mix(a[0], b[0], t), mix(a[1], b[1], t)) for a, b in pair]
            y = mix(y0, y1, t)
            loop = ccw(loop)
            k.grid(line, [[(x, y - 0.35, z) for x, z in out_of(loop, 0.12)], [(x, y + 0.35, z) for x, z in out_of(loop, 0.12)]], True, 20)
    for (a, ya), (b, yb) in edges:
        k.pipe(line, [(a[0], ya, a[1]), (b[0], yb, b[1])], 0.5, 4, caps=False)
    top = levels[-1][1]
    # The top slopes up to the side the mast stands on.
    up = [(x, 505 + max(0, (-z - 2)) * 0.75, z) for x, z in top]
    k.grid(pane, [[(x, 505, z) for x, z in top], up], True, 10)
    k.poly(cap, *up)
    k.pipe(line, up + up[:1], 0.5, 4, caps=False)
    m = (9, -30)
    k.pipe(cap, [(m[0], 500, m[1] + 6), (m[0], 545, m[1] + 4), (m[0], 600, m[1] + 3), (m[0], 679, m[1] + 2.4)], [3.4, 2.4, 1.5, 0.3], 8)
    for i in range(6):
        k.turned(line, [(2.7 - i * 0.3, 545 + i * 15), (2.7 - i * 0.3, 546.4 + i * 15)], 8, (m[0], 0, m[1] + 3.6))
    # The hall at its foot, folded glass too.
    foot = ccw([(6, 82), (-9, 82), (-37, 75), (-43, 68), (-26, 42), (-36, -10), (-16, -59), (-28, -73), (-26, -79), (0, -82), (12, -82), (43, -73), (38, 76)])
    banded(k, cap, pane, foot, 0, 26, 6.5, 0.24, 0.2, cap, 20, 1)
    for i in range(6):
        j = (i + 1) % 6
        A = ring(1.12)
        p = ((A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2)
        o = (c[0] + (p[0] - c[0]) * 1.5, c[1] + (p[1] - c[1]) * 1.5)
        k.poly(pane, (A[i][0], 26, A[i][1]), (o[0], 26, o[1]), (p[0], 78, p[1]))
        k.poly(pane, (A[j][0], 26, A[j][1]), (o[0], 26, o[1]), (p[0], 78, p[1]))
        k.pipe(line, [(o[0], 26, o[1]), (p[0], 78, p[1])], 0.4, 4)
    return k.node("merdeka-118", 20.0, 0.55, 6)


def kl_tower():
    # 1995: 421 m to its tip, a white fluted shaft, a head like a spinning top: rings of glass stepping out over a red bowl.
    k = Kit()
    white, red, pane, steel = stone("klt_white", 0xDCDCD6), stone("klt_red", 0xA5624F, 0.7), glass(0x47606C), metal("klt_steel", 0xB4BABC)
    n = 48
    rows = []
    for r, y in ((14.5, 0), (13.4, 12), (12.2, 40), (10.6, 120), (9.4, 200), (8.6, 262), (8.6, 270)):
        rows.append([(math.cos(TAU * i / n) * r * (1 if i % 4 < 2 else 0.94), y, math.sin(TAU * i / n) * r * (1 if i % 4 < 2 else 0.94)) for i in range(n)])
    k.grid(white, rows, True, 25)
    k.turned(red, [(8.8, 262), (10, 268), (13, 274), (16.4, 279), (17.4, 281)], 40, angle=50)
    for i in range(20):
        a = TAU * i / 20
        k.pipe(white, [(math.cos(a) * r, y, math.sin(a) * r) for r, y in ((9.1, 262), (10.3, 268), (13.3, 274), (16.8, 279.4))], 0.28, 4)
    for i, (r, y) in enumerate(((18.6, 281), (20.8, 287), (22.6, 293), (23.6, 299), (23.2, 305), (20.4, 311))):
        k.turned(white, [(r - 2.4, y), (r, y), (r + 0.2, y + 1.6), (r - 0.6, y + 1.8)], 44, angle=25)
        k.turned(pane, [(r - 1.0, y + 1.6), (r - 0.4, y + 6)], 44, angle=40)
        for j in range(22):
            a = TAU * (j + 0.5 * (i % 2)) / 22
            k.pipe(steel, [(math.cos(a) * (r - 0.3), y + 1.6, math.sin(a) * (r - 0.3)), (math.cos(a) * (r + 0.2), y + 6, math.sin(a) * (r + 0.2))], 0.16, 4, caps=False)
    k.turned(white, [(20, 317), (20.4, 317), (20.4, 318.4), (15, 319), (14, 323), (9, 324), (8.4, 331), (6, 332), (5.4, 338), (3.6, 339), (3.2, 350), (0.2, 350.4)], 40, angle=25)
    k.pipe(red, [(0, 350, 0), (0, 372, 0)], 1.7, 8)
    k.pipe(white, [(0, 372, 0), (0, 392, 0)], 1.2, 8)
    k.pipe(red, [(0, 392, 0), (0, 408, 0)], 0.8, 6)
    k.pipe(white, [(0, 408, 0), (0, 421, 0)], 0.45, 6, 0.1)
    # The hall at its foot, twelve blunt points round.
    star12 = ccw([(math.cos(TAU * i / 24) * (29 if i % 2 else 24), math.sin(TAU * i / 24) * (29 if i % 2 else 24)) for i in range(24)])
    prism(k, white, star12, 0, 6.4, stone("klt_roof", 0x9FA39F))
    prism(k, pane, out_of(star12, 0.12), 1.2, 4.6, False)
    return k.node("kl-tower", 9.0, 0.45, 8)


def exchange():
    # 2019: 454 m of glass, its corners cut, a crown twelve storeys high that's lit from within.
    k = Kit()
    skin, pane, crown = metal("trx_line", 0xA9B8C0, 0.3, 0.6), glass(0x5C7F92), mat("trx_crown", 0xBFD3DC, 0.25, 0.3, 0xBFD8E8, 0.25)

    def plan(h):
        a, b, c, d = 29.5 * h, 33.5 * h, 7.0, 3.0
        return ccw([(a, b - c), (a - d, b - c), (a - d, b - d), (a - c, b - d), (a - c, b), (-a + c, b), (-a + c, b - d), (-a + d, b - d), (-a + d, b - c), (-a, b - c), (-a, -b + c), (-a + d, -b + c), (-a + d, -b + d), (-a + c, -b + d), (-a + c, -b), (a - c, -b), (a - c, -b + d), (a - d, -b + d), (a - d, -b + c), (a, -b + c)])
    banded(k, skin, pane, plan(1.05), 0, 24, 8, 0.2, 0.3, skin, 20)
    banded(k, skin, pane, lambda y: plan(1.0 - 0.07 * max(0, (y - 200) / 206)), 24, 406, 8.4, 0.2, 0.22, skin, 20)
    fins(k, skin, lambda y: plan(1.0 - 0.07 * max(0, (y - 200) / 206)), 24, 406, 7.5, 0.35, 0.7, 2)
    banded(k, skin, crown, plan(0.9), 406, 454, 6, 0.14, 0.25, skin, 20, 2.0)
    for x in (-1, 1):
        k.box(skin, (1.2, 460, 1.2), (x * 26.6, 0, 0))
    return k.node("exchange-106", 16.0, 0.5, 6)


def maybank():
    # 1988: two square blocks 244 m high set corner into corner, each sliced off at a slant at its top, a sloping skirt at its foot.
    k = Kit()
    skin, pane, roof = stone("mbb_white", 0xDEDFDC, 0.6), glass(0x3F4E58), metal("mbb_roof", 0x8E9AA2, 0.45, 0.4)
    for s, a0, a1, H in ((1, -5, 34, 244), (-1, -5, 33, 236)):
        P = lambda u, v, s=s: (u * s, v * s)  # noqa: E731
        box = ccw([P(a0, a0), P(a1, a0), P(a1, a1), P(a0, a1)])
        top = lambda x, z, s=s, H=H: H - 30 * max(0, ((x + z) * s - 2 * a0) / (2 * (a1 - a0)))  # noqa: E731
        low = H - 30
        banded(k, skin, pane, box, 0, low, 4.1, 0.42, 0.25, False, 20)
        for F, h in sides_of(box):
            n = 13
            for i in range(1, n):
                k.box(skin, (0.55, low, 0.5), (mix(-h, h, i / n), 0, 0.1), F)
            p, q = F(-h, 0), F(h, 0)
            k.poly(skin, F(-h, low), F(h, low), F(h, top(q[0], q[2])), F(-h, top(p[0], p[2])))
            for i in (0, n):
                k.box(skin, (1.6, low, 0.8), (mix(-h, h, i / n), 0, 0.2), F)
        k.poly(roof, *[(x, top(x, z) + 0.05, z) for x, z in box])
        # The skirt: a triangle of glass that leans back against the outer corner.
        o, e = P(49, 49), 46
        k.poly(pane, (*(o[0], 0), o[1]), (P(a1, 14)[0] + s * 14, 0, P(a1, 14)[1]), (P(a1, a1)[0], e, P(a1, a1)[1]))
        k.poly(pane, (*(o[0], 0), o[1]), (P(14, a1)[0], 0, P(14, a1)[1] + s * 14), (P(a1, a1)[0], e, P(a1, a1)[1]))
        k.poly(skin, (P(a1, 14)[0] + s * 14, 0, P(a1, 14)[1]), (P(a1, 6)[0], 0, P(a1, 6)[1]), (P(a1, a1)[0], e, P(a1, a1)[1]))
        k.poly(skin, (P(14, a1)[0], 0, P(14, a1)[1] + s * 14), (P(6, a1)[0], 0, P(6, a1)[1]), (P(a1, a1)[0], e, P(a1, a1)[1]))
    block(k, skin, pane, oblong(-29, -4, -3, 48), 0, 16, 5, 5.3, (0.2, 0.24), 0.5)
    block(k, skin, pane, oblong(-4, 48, -30, -5), 0, 16, 5, 5.3, (0.2, 0.24), 0.5)
    return k.node("menara-maybank", 12.0, 0.48, 6)


def tabung():
    # 1984: a drum of a tower, 152 m: narrow at the waist, wide at the top, five great ribs up it for the five pillars.
    k = Kit()
    skin, pane = stone("th_white", 0xE6E4DB, 0.7), glass(0x35505E)
    r = lambda y: 24.5 - 5.6 * math.sin(math.pi * min(1, y / 104)) + 2.2 * max(0, (y - 104) / 40)  # noqa: E731
    ring = lambda y, d=0.0: [(math.cos(TAU * i / 40) * (r(y) + d), math.sin(TAU * i / 40) * (r(y) + d)) for i in range(40)]  # noqa: E731
    banded(k, skin, pane, ring, 8, 144, 4.3, 0.46, 0.4, skin, 40)
    for i in range(5):
        a = TAU * i / 5 + 0.3
        for d in (-0.075, 0.075):
            k.pipe(skin, [(math.cos(a + d) * (r(y) + 1), y, math.sin(a + d) * (r(y) + 1)) for y in (0, 20, 45, 70, 95, 120, 146)], 1.1, 5)
        k.grid(skin, [[(math.cos(a + d) * (r(y) + 0.9), y, math.sin(a + d) * (r(y) + 0.9)) for y in (0, 20, 45, 70, 95, 120, 146)] for d in (-0.075, 0.075)], angle=60)
    k.turned(skin, [(27.4, 143), (28.6, 144.5), (28.6, 149), (27, 150), (24, 150.4), (23, 153), (0.1, 154)], 40, angle=25)
    k.turned(pane, [(23, 0), (23, 8)], 40)
    k.turned(skin, [(28, 6.6), (29, 7.2), (29, 8.6), (23, 9)], 40, angle=20)
    return k.node("menara-tabung-haji", 10.0, 0.45, 8)


def dayabumi():
    # 1984: 158 m of white screens: a many-cornered tower that begins and ends in pointed arches, an eight-pointed star in its roof.
    k = Kit()
    white, pane, dark, green = stone("db_white", 0xE4E3DC, 0.8), glass(0x50606A), stone("db_shade", 0x8D9092), metal("db_green", 0x4E8A72, 0.5, 0.2)
    c = (-10, -58)
    H = 152
    ring = [(12, 21), (20, 13)]
    pts = []
    for q in range(4):
        a, b = ((1, 0), (0, 1), (-1, 0), (0, -1))[q]
        for x, z in ((21, -9), (21, 9), (15, 9), (15, 15)):
            pts.append((c[0] + x * a - z * b, c[1] + x * b + z * a))
    plan = ccw(pts)
    prism(k, dark, out_of(plan, -0.7), 0, H, white)
    for F, h in sides_of(plan):
        if h > 8:
            n = 3
            w = 2 * h / n
            for i in range(n):
                s = -h + (i + 0.5) * w
                k.box(pane, (w * 0.5, H - 30, 0.12), (s, 15, -0.5), F)
                for j in range(24):
                    # The screen: a lattice, storey by storey.
                    y = 16 + j * 5
                    k.poly(white, F(s - w * 0.27, y, -0.1), F(s + w * 0.27, y, -0.1), F(s + w * 0.16, y + 1.9, -0.1), F(s - w * 0.16, y + 1.9, -0.1))
                arches(k, white, F, s - w / 2, s + w / 2, 0, 16, 1, 0.62, 0.62, 1.6, None, pane, white, 1.7)
                arches(k, white, F, s - w / 2, s + w / 2, H - 15, H, 1, 0.62, 0.5, 1.2, None, pane, white, 1.5)
            for i in range(n + 1):
                k.box(white, (w * 0.42 if 0 < i < n else w * 0.24, H + 4, 1.4), (mix(-h + w * 0.1, h - w * 0.1, i / n), 0, 0.2), F)
        else:
            k.box(white, (2 * h, H, 0.4), (0, 0, -0.3), F)
            k.box(pane, (1.2, H - 24, 0.2), (0, 12, 0), F)
    k.box(white, (30, 5, 30), (c[0], H, c[1]))
    k.box(white, (24, 3, 24), (c[0], H + 5, c[1]))
    # The long hall beside it under a run of glass vaults on green ribs.
    block(k, white, pane, ccw([(9, 28), (23, 27), (23, 39), (58, 76), (52, 88), (-30, 14), (-32, -24), (1, -28)]), 0, 13, 6, 6, (0.14, 0.2), 0.5)
    for i in range(7):
        z = -26 + i * 0.0
        x0 = 24 + i * 5.2
        k.pipe(green, [(x0 - 24 + math.cos(math.pi * j / 10) * 13, 13 + math.sin(math.pi * j / 10) * 7, -20 + i * 9.4) for j in range(11)], 0.35, 5)
    k.grid(pane, [[(-24 + 24 + q * 5.2 + math.cos(math.pi * j / 10) * 12.8, 13 + math.sin(math.pi * j / 10) * 6.8, -20 + q * 9.4) for j in range(11)] for q in range(7)], angle=60)
    return k.node("menara-dayabumi", 9.0, 0.48, 8)


# ------------------------------------------------------------------ round the padang

def abdul_samad():
    # 1897: the government's offices facing the padang: brick and plaster in bands, two floors of arches, a clock tower 41 m high with a copper dome,
    # a round stair tower under a dome of its own either side of it. -x is the front.
    k = Kit()
    brick, trim, copper, dark, roof, face = stone("sas_brick", 0xC4937A), stone("sas_trim", 0xEFE4D2, 0.85), metal("sas_copper", 0xA8563A, 0.42, 0.45), stone("sas_dark", 0x3A2E2A), stone("sas_roof", 0xA65B42), stone("clock", 0xF1EFE6, 0.5)

    def wing(x0, x1, z0, z1, h=13.5, bay=4.3, which=SIDES):
        for ax, az in which:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            q = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * q / bay))
            horseshoe(k, brick, trim, dark, F, -q, q, 0, h * 0.5, n, 0.7, 0.55)
            horseshoe(k, brick, trim, dark, F, -q, q, h * 0.5, h, 2 * n if ax < 0 and x0 < -30 else n, 0.6, 0.6)
            for y, t in ((h * 0.5 - 0.3, 0.6), (h - 0.3, 0.6), (h * 0.2, 0.22), (h * 0.33, 0.22), (h * 0.7, 0.22)):
                k.box(trim, (2 * q + 0.5, t, 0.4 if t > 0.5 else 0.08), (0, y, 0.12 if t > 0.5 else 0.03), F)
            battlements(k, trim, F, -q, q, h + 0.3, 1.5, 1.1, 0.3)
        k.poly(roof, (x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1))
        a, b = (x1 - x0) / 2 - 1.6, (z1 - z0) / 2 - 1.6
        if min(a, b) > 3:
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            r = min(a, b)
            pts = [(-a, -b), (a, -b), (a, b), (-a, b)]
            ridge = [(-a + r, 0), (a - r, 0)] if a > b else [(0, -b + r), (0, b - r)]
            y = h + 0.1
            P = [(cx + x, y, cz + z) for x, z in pts]
            R = [(cx + x, y + r * 0.55, cz + z) for x, z in ridge]
            if a > b:
                for f in ((P[0], P[1], R[1], R[0]), (P[2], P[3], R[0], R[1]), (P[1], P[2], R[1]), (P[3], P[0], R[0])):
                    k.poly(roof, *f)
            else:
                for f in ((P[1], P[2], R[1], R[0]), (P[3], P[0], R[0], R[1]), (P[0], P[1], R[0]), (P[2], P[3], R[1])):
                    k.poly(roof, *f)

    wing(-36, -18, -80, 34)
    wing(-18, 14, 15, 30, bay=4.6)
    wing(-16, 4, -80, -50, bay=4.6)
    wing(13, 30, -27, 26, bay=4.8)
    wing(-38, -17, -113, -88, 14.5)
    wing(-41, -16, 45, 112, 14.5)
    # The arcade's bridge over the lane, on both sides.
    for z0, z1 in ((-88, -80), (34, 45)):
        F = facing(-37, (z0 + z1) / 2, -1, 0)
        arches(k, brick, F, -(z1 - z0) / 2, (z1 - z0) / 2, 0, 8, 1, 0.7, 0.5, 16, (0.5, 0.2), None, trim)
        k.box(trim, (z1 - z0, 0.6, 2.4), (0, 8, -1.2), F)
    # The clock tower.
    c = (-36, -6)
    a = 3.7
    solid(k, brick, c[0] - a, c[0] + a, c[1] - a, c[1] + a, 0, 31)
    for ax, az in SIDES:
        F = facing(c[0] + ax * a, c[1] + az * a, ax, az)
        for s in (-1, 1):
            k.box(trim, (1.1, 31, 0.7), (s * (a - 0.4), 0, 0.1), F)
        for y in (13.4, 19.6, 24.4):
            k.box(trim, (2 * a + 0.8, 0.5, 0.8), (0, y, 0.1), F)
        for s in (-1.2, 1.2):
            k.box(dark, (0.9, 4.2, 0.1), (s, 14.6, 0.03), F)
            k.box(trim, (0.24, 5, 0.3), (s + 0.7, 14.2, 0.1), F)
        k.poly(trim, *[F(math.cos(TAU * i / 24) * 2.15, 27.6 + math.sin(TAU * i / 24) * 2.15, 0.3) for i in range(24)])
        k.poly(face, *[F(math.cos(TAU * i / 24) * 1.8, 27.6 + math.sin(TAU * i / 24) * 1.8, 0.36) for i in range(24)])
        for t, r in ((0.9, 1.5), (2.5, 1.0)):
            k.pipe(dark, [F(0, 27.6, 0.42), F(math.cos(t) * r, 27.6 + math.sin(t) * r, 0.42)], 0.09, 4)
        k.box(trim, (2 * a + 1.8, 0.9, 1.4), (0, 30.4, 0.1), F)
        for s in (-1, 1):
            k.turned(trim, [(0.5, 31.2), (0.5, 33), (0.7, 33.2), (0.1, 34.6)], 8, F(s * a, 0, 0))
    k.turned(trim, [(3.4, 31.2), (3.4, 33)], 16, (c[0], 0, c[1]))
    dome(k, copper, (c[0], 32.8, c[1]), 3.5, 5.2, 1.08, 0.1, 20, copper, 2.8)
    # The round stairs.
    for z in (-39.5, 25):
        x = -39.5
        for i in range(12):
            t = TAU * i / 12
            F = facing(x + math.cos(t) * 4.6, z + math.sin(t) * 4.6, math.cos(t), math.sin(t))
            for y0, y1 in ((0, 5.4), (5.8, 10.6), (11, 15.8)):
                arches(k, brick, F, -1.24, 1.24, y0, y1, 1, 0.6, 0.55, 0.5, (0.22, 0.1), dark, trim)
        for y in (5.3, 10.5, 15.7):
            k.turned(trim, [(4.7, y), (5.3, y + 0.2), (5.3, y + 0.6), (4.6, y + 0.7)], 24, (x, 0, z), angle=20)
        k.turned(trim, [(4.2, 16.3), (4.2, 17.6)], 20, (x, 0, z))
        dome(k, copper, (x, 17.2, z), 4.5, 5.4, 1.06, 0.08, 20, copper, 2.2)
    # The porch under the clock.
    F = facing(-44, -6, -1, 0)
    arches(k, brick, F, -6, 6, 0, 7.6, 3, 0.66, 0.6, 7, (0.4, 0.2), None, trim)
    for s in (-1, 1):
        G = facing(-40, -6 + s * 6, 0, s)
        arches(k, brick, G, -4, 4, 0, 7.6, 1, 0.6, 0.6, 0.8, (0.4, 0.2), dark, trim)
        k.turned(trim, [(0.6, 7.6), (0.6, 10.4), (0.8, 10.6), (0.1, 12.6)], 8, (-43.6, 0, -6 + s * 5.6))
    k.box(trim, (8.6, 0.6, 12.8), (-40, 7.6, -6))
    battlements(k, trim, F, -6.2, 6.2, 8.2, 0.9, 1.0, 0.3)
    return k.node("sultan-abdul-samad-building", 5.0, 0.45, 6)


def flagpole():
    # A mast 95 m high at the padang's end, the country's flag on it.
    k = Kit()
    steel, m, red, white, blue, gold = metal("fp_steel", 0xB9BEC0, 0.35, 0.5), stone("fp_base", 0x55585A, 0.5), mat("fp_red", 0xC21F2B, 0.75), mat("fp_white", 0xF2F2EE, 0.75), mat("fp_blue", 0x14206A, 0.75), mat("fp_gold", 0xF2C21E, 0.6)
    k.turned(m, [(5.4, 0), (5.4, 0.5), (4.4, 0.5), (4.4, 1.1), (3.2, 1.1), (3.0, 2.2), (0.1, 2.2)], 32)
    k.pipe(steel, [(0, 1.5, 0), (0, 95, 0)], 0.62, 12, 0.26)
    k.ball(gold, 0.6, (0, 95.4, 0))
    W, H, n = 19, 9.8, 14
    P = lambda u, v, d=0.0: (0.4 + u * W, 94 - v * H - u * u * 1.6, math.sin(u * 8.5) * 0.9 * u ** 0.6 + d)  # noqa: E731
    for i in range(14):
        m0 = red if i % 2 == 0 else white
        u0 = 0.5 if i < 8 else 0
        k.grid(m0, [[P(mix(u0, 1, j / n), v / 14) for j in range(n + 1)] for v in (i, i + 1)], angle=60)
    k.grid(blue, [[P(0.5 * j / 8, v) for j in range(9)] for v in (0, 8 / 14)], angle=60)
    for d in (-0.06, 0.06):
        moon = [(0.2 + math.cos(t) * 0.085, 0.285 + math.sin(t) * 0.165) for t in [0.7 + (TAU - 1.4) * i / 14 for i in range(15)]]
        inner = [(0.225 + math.cos(t) * 0.07, 0.285 + math.sin(t) * 0.137) for t in [0.7 + (TAU - 1.4) * i / 14 for i in range(15)]]
        k.grid(gold, [[P(*p, d) for p in moon], [P(*p, d) for p in inner]], angle=60)
        k.poly(gold, *[P(0.315 + math.cos(TAU * i / 28) * (0.062 if i % 2 else 0.034), 0.285 + math.sin(TAU * i / 28) * (0.12 if i % 2 else 0.066), d) for i in range(28)])
    return k.node("merdeka-square-flagpole", 3.0, 0.5, 8)


def jamek():
    # 1909: where the two rivers meet: three white onion domes behind arcades of scalloped arches, brick and plaster in bands, two minarets at the
    # corners of the court. +x is the court's side.
    k = Kit()
    brick, white, dark, grey = stone("jam_brick", 0xB9604A), stone("jam_white", 0xEDEBE4, 0.8), stone("jam_dark", 0x3B3A3A), stone("jam_grey", 0x7F929B)

    def cusped(F, s0, s1, y1, n):
        w = (s1 - s0) / n
        for i in range(n):
            s = s0 + (i + 0.5) * w
            h = w * 0.4
            line = [(s - h, 0.7), (s - h, 2.3), (s - h * 0.72, 2.75), (s - h * 0.78, 3.2), (s - h * 0.42, 3.5), (s - h * 0.36, 3.95), (s, 4.6)]
            line += [(2 * s - a, b) for a, b in line[-2::-1]]
            k.poly(dark, *[F(a, b, -1.6) for a, b in line])
            k.grid(white, [[F(a, b, 0) for a, b in line], [F(s0 + i * w if a < s else s0 + (i + 1) * w if a > s else s, 4.9 if a == s else min(4.9, b + 0.6), 0) for a, b in line]], angle=10)
            k.grid(white, [[F(a, b, 0) for a, b in line], [F(a, b, -1.6) for a, b in line]], angle=30)
            k.column(white, F, s0 + i * w, 0.05, 0.7, 2.6, 0.24, 8)
        k.box(brick, (s1 - s0, y1 - 4.7, 0.5), ((s0 + s1) / 2, 4.7, -0.2), F)
        k.box(grey, (s1 - s0, 0.7, 1.6), ((s0 + s1) / 2, 0, -0.6), F)
        k.box(grey, (s1 - s0 + 0.5, 0.3, 0.6), ((s0 + s1) / 2, y1 - 0.2, 0), F)
        battlements(k, white, F, s0, s1, y1 + 0.1, 0.7, 1.0, 0.3)

    X, Z = 15, 16.5
    for ax, az in SIDES:
        F = facing(ax * X, az * Z, ax, az)
        h = Z if ax else X
        cusped(F, -h, h, 6.6, 9)
    k.poly(grey, (-X, 6.4, -Z), (X, 6.4, -Z), (X, 6.4, Z), (-X, 6.4, Z))
    for z, r, h in ((-11.4, 4.2, 6.0), (0, 5.2, 7.6), (11.4, 4.2, 6.0)):
        x = -8
        k.turned(white, [(r * 1.12, 6.4), (r * 1.12, 8.6), (r * 1.2, 8.8), (r * 1.2, 9.3), (r, 9.4)], 24, (x, 0, z), angle=20)
        for i in range(12):
            t = TAU * i / 12
            k.box(dark, (r * 0.28, 1.4, 0.1), (0, 6.9, 0.05), facing(x + math.cos(t) * r * 1.12, z + math.sin(t) * r * 1.12, math.cos(t), math.sin(t)))
        dome(k, white, (x, 9.2, z), r, h, 1.1, 0.06, 28, white, 3.0)
        for i in range(14):
            t = TAU * i / 14
            k.pipe(white, [(x + math.cos(t) * r * w, 9.2 + h * v, z + math.sin(t) * r * w) for w, v in ((1.03, 0.1), (1.1, 0.3), (0.98, 0.55), (0.66, 0.78), (0.2, 0.95))], 0.12, 4, caps=False)

    def pinnacle(x, z, y, s=1.0):
        k.turned(white, [(0.62 * s, y - 2), (0.62 * s, y + 1.6 * s), (0.9 * s, y + 1.8 * s), (0.9 * s, y + 2.1 * s), (0.5 * s, y + 2.2 * s), (0.5 * s, y + 3.2 * s), (0.85 * s, y + 3.4 * s), (0.6 * s, y + 4.2 * s), (0.1 * s, y + 5.0 * s), (0.02, y + 5.8 * s)], 8, (x, 0, z), angle=25)

    for x in (-X, X):
        for z in (-Z, -5.6, 5.6, Z):
            pinnacle(x, z, 6.6)

    def minaret(x, z):
        n = 13
        for i in range(n):
            y = i * 1.35
            k.turned(brick if i % 2 else white, [(1.75, y), (1.75, y + 1.35)], 8, (x, 0, z), angle=20)
        y = n * 1.35
        k.turned(white, [(1.75, y), (2.7, y + 0.5), (2.7, y + 1.5), (2.5, y + 1.5), (2.5, y + 0.8), (1.4, y + 0.8)], 8, (x, 0, z), angle=20)
        for i in range(8):
            t = TAU * (i + 0.5) / 8
            k.pipe(white, [(x + math.cos(t) * 1.5, y + 0.8, z + math.sin(t) * 1.5), (x + math.cos(t) * 1.5, y + 4.6, z + math.sin(t) * 1.5)], 0.17, 5)
        k.turned(brick, [(0.9, y + 0.8), (0.9, y + 4.6)], 8, (x, 0, z))
        k.turned(white, [(1.5, y + 4.4), (2.3, y + 4.9), (2.3, y + 5.2), (1.6, y + 5.6)], 8, (x, 0, z), angle=20)
        dome(k, white, (x, y + 5.5, z), 1.6, 2.4, 1.12, 0.05, 16, white, 1.6)

    # The court, its low arcade, and the minarets at its corners.
    for s in (-1, 1):
        minaret(35, s * 19)
        for x0 in (17.5, 26):
            canopy_tower(k, white, grey, (x0, s * 9), 4.0, 6.4)
        F = facing(26, s * 19.6, 0, s)
        cusped(F, -8, 8, 6.0, 4)
        cusped(facing(26, s * 18, 0, -s), -8, 8, 6.0, 4)
    k.box(stone("jam_court", 0xB9A99A), (21, 0.5, 38), (25, 0, 0))
    F = facing(35.4, 0, 1, 0)
    cusped(F, -17, 17, 6.0, 8)
    cusped(facing(33.8, 0, -1, 0), -17, 17, 6.0, 8)
    return k.node("masjid-jamek", 4.0, 0.45, 8)


def station():
    # 1911: the old terminus: white as icing, three floors of Moorish arches, a chhatri on every tower. -x is the street.
    k = Kit()
    w, dark, roof, iron = stone("stn_white", 0xEEECE5, 0.8), stone("stn_dark", 0x4A4844), stone("stn_roof", 0xC5C6C2), metal("stn_iron", 0x6E7776, 0.6, 0.2)
    from india import chhatri

    def front(x0, x1, z0, z1, floors, bay=3.9, which=SIDES):
        H = 5.2 * floors
        for ax, az in which:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            q = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * q / bay))
            for f in range(floors):
                arches(k, w, F, -q, q, f * 5.2, (f + 1) * 5.2, n, 0.62 if f else 0.74, 0.56, 1.1, (0.2, 0.12), dark, w, 1.25)
                k.box(w, (2 * q + 0.7, 0.4, 0.8), (0, (f + 1) * 5.2 - 0.3, 0.2), F)
            k.box(w, (2 * q, 1.0, 0.3), (0, H, 0), F)
            battlements(k, w, F, -q, q, H + 1.0, 0.8, 0.8, 0.3)
        k.poly(roof, (x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1))
        return H

    def tower(x, z, y, r, big=True):
        k.turned(w, [(r, 0), (r, y)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        for i in range(8):
            t = TAU * i / 8
            F = facing(x + math.cos(t) * r * 0.924, z + math.sin(t) * r * 0.924, math.cos(t), math.sin(t))
            for yy in range(1, int(y // 5.2) + 1):
                k.box(dark, (r * 0.3, 2.6, 0.1), (0, yy * 5.2 - 3.8, 0.03), F)
        for yy in range(1, int(y // 5.2) + 1):
            k.turned(w, [(r, yy * 5.2 - 0.3), (r + 0.35, yy * 5.2 - 0.2), (r + 0.35, yy * 5.2 + 0.2), (r, yy * 5.2 + 0.3)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        chhatri(k, w, w, (x, y, z), r * 1.05, r * 3.1, 8, w)

    # The hotel block in the middle, the long wings, the arched hall for carriages.
    H = front(-58, -24, -14, 44, 3)
    for x in (-57, -25):
        for z in (-13, 43):
            tower(x, z, H + (5.4 if x < -50 else 2.6), 2.9 if x < -50 else 2.0)
    front(-44, -22, 44, 92, 2)
    front(-46, -22, -92, -14, 2)
    tower(-46, 91, 13, 2.0)
    tower(-45, -91, 15.5, 2.7)
    tower(-24, -91, 12, 1.8)
    # The way in: a tall gabled screen with its pinnacles.
    F = facing(-47.5, -52, -1, 0)
    arches(k, w, F, -11, 11, 0, 13.4, 3, 0.7, 0.55, 3.0, (0.4, 0.25), dark, w, 1.1)
    k.box(w, (23, 0.7, 4), (0, 13.2, -1.2), F)
    k.poly(w, F(-5, 13.8, 0.2), F(5, 13.8, 0.2), F(4.2, 16.4, 0.2), F(1.8, 17.2, 0.2), F(0, 18.4, 0.2), F(-1.8, 17.2, 0.2), F(-4.2, 16.4, 0.2))
    k.poly(w, F(-5, 13.8, -0.2), F(5, 13.8, -0.2), F(4.2, 16.4, -0.2), F(1.8, 17.2, -0.2), F(0, 18.4, -0.2), F(-1.8, 17.2, -0.2), F(-4.2, 16.4, -0.2))
    for s in (-11, -5, 5, 11):
        k.turned(w, [(0.95, 0), (0.95, 15.6), (1.2, 15.8), (1.2, 16.2), (0.6, 16.4), (0.6, 18.6), (1.0, 18.8), (0.7, 19.8), (0.05, 22)], 8, F(s, 0, 0.6), angle=20)
    # The train shed: two long spans of glass and iron.
    for z0 in (-90,):
        for x0, x1 in ((-21, 1), (1, 23)):
            mid = (x0 + x1) / 2
            prof = [(x0, 8.0), (mid - 3, 12.4), (mid - 2, 13.6), (mid, 14.2), (mid + 2, 13.6), (mid + 3, 12.4), (x1, 8.0)]
            k.grid(roof, [[(x, y, z) for x, y in prof] for z in (-90, 90)], angle=10)
            k.grid(roof, [[(x, y - 0.15, z) for x, y in prof] for z in (-90, 90)], angle=10)
            for i in range(19):
                z = -90 + i * 10
                k.pipe(iron, [(x0, 7.6, z), (mid, 9.4, z), (x1, 7.6, z)], 0.14, 4)
                k.box(iron, (0.4, 8, 0.4), (x1 - 0.2, 0, z))
    F = facing(24, 0, 1, 0)
    arches(k, w, F, -90, 90, 0, 8, 22, 0.8, 0.5, 1.2, None, None, w)
    for i in range(12):
        k.turned(w, [(0.4, 8), (0.4, 10), (0.6, 10.2), (0.05, 12)], 6, F(-90 + i * 180 / 11, 0, -0.5))
    return k.node("kl-railway-station", 5.0, 0.48, 6)


def ktm():
    # 1917: the railway's own offices over the road: grey stone, deep arcades of pointed arches, a big dome in the middle and five little ones. +x the front.
    k = Kit()
    m, trim, dark, lead = stone("ktm_stone", 0xB49A80), stone("ktm_trim", 0xCDBBA2), stone("ktm_dark", 0x3A3029), stone("ktm_dome", 0xD9D3C4)

    def range_(x0, x1, z0, z1, H=17, bay=3.6, turn=None):
        c = ((x0 + x1) / 2, (z0 + z1) / 2)
        for ax, az in SIDES:
            q, far = ((z1 - z0) / 2, (x1 - x0) / 2) if ax else ((x1 - x0) / 2, (z1 - z0) / 2)
            F = facing(c[0] + ax * far, c[1] + az * far, ax, az)
            n = max(1, round(2 * q / bay))
            for f in range(3):
                h = H / 3
                arches(k, m, F, -q, q, f * h, (f + 1) * h, n, 0.62, 0.5, 1.6 if f < 2 else 0.8, None, dark, trim, 1.45)
                k.box(trim, (2 * q + 0.6, 0.5, 0.7), (0, (f + 1) * h - 0.4, 0.15), F)
            for i in range(n + 1):
                k.box(trim, (0.55, H, 0.4), (mix(-q, q, i / n), 0, 0.1), F)
            battlements(k, trim, F, -q, q, H + 0.1, 0.8, 0.9, 0.3)
        k.poly(trim, (x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1))

    range_(-12, 11, -30, 30)
    for s in (-1, 1):
        # The wings, eight-sided, turned to the corners.
        prof = [(24 * 0.98, 0), (24 * 0.98, 16)]
        c = (0, s * 51)
        ring = ccw([(c[0] + math.cos(TAU * i / 8 + TAU / 16) * 21, c[1] + math.sin(TAU * i / 8 + TAU / 16) * 21) for i in range(8)])
        prism(k, m, ring, 0, 17, trim)
        for F, h in sides_of(ring):
            for f in range(3):
                arches(k, m, facing_out(F, 0.3), -h, h, f * 17 / 3, (f + 1) * 17 / 3, 4, 0.62, 0.5, 0.25, None, dark, trim, 1.45)
                k.box(trim, (2 * h + 0.6, 0.5, 0.8), (0, (f + 1) * 17 / 3 - 0.4, 0.4), F)
            battlements(k, trim, F, -h, h, 17.1, 0.8, 0.9, 0.3)
    # The gatehouse and its dome.
    for x, z, a, y in ((-1, 0, 6.4, 27),):
        solid(k, m, x - a, x + a, z - a, z + a, 17, y)
        for ax, az in SIDES:
            F = facing(x + ax * a, z + az * a, ax, az)
            arches(k, m, facing_out(F, 0.2), -a, a, 18, y - 1, 3, 0.6, 0.55, 0.15, None, dark, trim, 1.4)
            k.box(trim, (2 * a + 1.4, 0.8, 1.2), (0, y - 0.6, 0.2), F)
            for s in (-1, 1):
                k.turned(trim, [(0.9, y), (0.9, y + 2.6), (1.2, y + 2.8), (1.0, y + 3.8), (0.05, y + 5.2)], 8, F(s * a, 0, -0.4), angle=25)
        k.turned(trim, [(5.6, y), (5.6, y + 2.2), (6.0, y + 2.4)], 16, (x, 0, z), angle=20)
        dome(k, lead, (x, y + 2.2, z), 5.6, 8.4, 1.1, 0.06, 24, lead, 3.4)
    F = facing(16, 0, 1, 0)
    k.box(m, (11, 12, 6), (0, 0, -3), F)
    arches(k, m, facing_out(F, 0.2), -5.5, 5.5, 0, 12, 1, 0.66, 0.5, 0.2, (0.5, 0.2), dark, trim, 1.3)
    battlements(k, trim, F, -5.5, 5.5, 12, 0.9, 1.0, 0.3)
    for x in (-11.5, 10.5):
        for z in (-31, 31):
            k.turned(m, [(2.2, 0), (2.2, 21), (2.6, 21.3), (2.6, 21.9), (2.0, 22)], 8, (x, 0, z), angle=15)
            dome(k, lead, (x, 21.8, z), 2.1, 3.4, 1.12, 0.05, 16, lead, 1.8)
    return k.node("ktm-headquarters", 5.0, 0.42, 6)


def facing_out(F, d):
    """The same wall, moved out by d."""
    return Frame((F.o[0] + F.n[0] * d, F.o[1], F.o[2] + F.n[1] * d), F.t, F.n)


def central_market():
    # 1937: a market hall in pale blue with white piers and stepped tops, a kite of coloured glass over each door.
    k = Kit()
    blue, white, pane, roof, red, yellow = stone("cm_blue", 0x7FB2D0, 0.8), stone("cm_white", 0xEFF0EC, 0.8), glass(0x7E99A3), stone("cm_roof", 0xBFC3C0), mat("cm_red", 0xC23B32, 0.5), mat("cm_yellow", 0xE8B93A, 0.5)
    plan = ccw([(1, 63), (-28, 62), (-31, 56), (-21, -63), (26, -63), (30, 34), (31, 57), (26, 63)])
    prism(k, blue, plan, 0, 11, roof)
    for F, h in sides_of(plan):
        n = max(1, round(2 * h / 5.6))
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.box(pane, (h / n * 1.5, 4.4, 0.14), (s, 4.8, 0.04), F)
            k.box(stone("cm_shop", 0x54606A), (h / n * 1.5, 3.4, 0.14), (s, 0.3, 0.04), F)
            for j in (-0.25, 0.25):
                k.box(white, (0.16, 4.4, 0.2), (s + j * h / n * 1.5, 4.8, 0.08), F)
        for i in range(n + 1):
            s = mix(-h, h, i / n)
            k.box(white, (0.9, 12.6 if i % 3 == 0 else 11.6, 0.8), (s, 0, 0.1), F)
        for y, t, d in ((3.9, 0.5, 1.6), (9.7, 0.4, 0.6), (11, 0.7, 0.5)):
            k.box(white, (2 * h, t, d), (0, y, d / 2 - 0.2), F)
    for x, z, ax, az in ((2.5, -63, 0, -1), (0, 62.5, 0, 1), (-26, 0, -1, -0.085), (28.5, 0, 1, -0.04)):
        l = math.hypot(ax, az)
        F = facing(x, z, ax / l, az / l)
        for q, y in ((7.5, 13.4), (5.2, 15.4), (3.0, 17.2)):
            k.box(blue if q > 5 else white, (2 * q, y, 1.4), (0, 0, 0.6), F)
        for i, m in enumerate((red, yellow, red)):
            k.box(m, (3.4, 2.6, 0.2), (0, 5 + i * 2.9, 1.36), F)
        k.box(pane, (3.4, 3.8, 0.2), (0, 0.3, 1.4), F)
        k.box(white, (12, 0.5, 4), (0, 4.2, 3), F)
    for i in range(5):
        z = -46 + i * 22
        k.box(white, (30, 2.2, 7), (2, 11, z))
        k.box(pane, (28, 1.5, 7.2), (2, 11.3, z))
        k.box(roof, (31, 0.5, 8), (2, 13.2, z))
    return k.node("central-market-kl", 5.0, 0.45, 8)


# ------------------------------------------------------------------ mosques, temples, palaces

def masjid_negara():
    # 1965: the national mosque: a folded umbrella of blue-green tiles over a white hall of screens, a minaret 73 m high like a shut parasol, pools round it.
    k = Kit()
    white, tile, dark, gold, pool, floor_ = stone("mn_white", 0xE6E6E0, 0.8), mat("mn_tile", 0x4FA9AB, 0.35, 0.1), stone("mn_dark", 0x3C4548), mat("cn_gold", 0xD2A23C, 0.32, 0.75), mat("mn_pool", 0x1F4E8C, 0.12, 0.2), stone("mn_floor", 0xCFCBC0)

    def pavilion(x0, x1, z0, z1, y0=5.2, y1=11.4, over=3.2, posts=6.0, screens=True):
        k.box(floor_, (x1 - x0, 1.0, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
        solid(k, dark, x0 + 2.4, x1 - 2.4, z0 + 2.4, z1 - 2.4, 1.0, y0)
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / posts))
            for i in range(n + 1):
                k.box(white, (0.6, y1, 0.6), (mix(-h + 0.4, h - 0.4, i / n), 0, -0.4), F)
            k.box(white, (2 * h, 0.7, 1.4), (0, y0 - 0.5, -0.4), F)
            if screens:
                k.poly(dark, F(-h, y0 + 0.2, -0.4), F(h, y0 + 0.2, -0.4), F(h, y1 - 0.2, -0.4), F(-h, y1 - 0.2, -0.4))
                # The screens: a net of white diamonds.
                m = round(2 * h / 2.9)
                for i in range(m):
                    a, b = mix(-h, h, i / m), mix(-h, h, (i + 1) / m)
                    for p, q in (((a, y0 + 0.2), (b, y1 - 0.2)), ((b, y0 + 0.2), (a, y1 - 0.2))):
                        k.pipe(white, [F(*p, -0.2), F(*q, -0.2)], 0.17, 4, caps=False)
                    k.pipe(white, [F(a, (y0 + y1) / 2, -0.2), F((a + b) / 2, y1 - 0.2, -0.2), F(b, (y0 + y1) / 2, -0.2), F((a + b) / 2, y0 + 0.2, -0.2), F(a, (y0 + y1) / 2, -0.2)], 0.13, 4, caps=False)
            G = facing_out(F, over)
            H = h + over
            k.poly(white, G(-H, y1, 0), G(H, y1, 0), G(H, y1 + 1.1, 0), G(-H, y1 + 1.1, 0))
            battlements(k, white, G, -H, H, y1 + 1.0, 1.3, 1.0, 0.3)
        a = (x0 - over, x1 + over, z0 - over, z1 + over)
        for y in (y1, y1 + 1.0):
            k.poly(white, (a[0], y, a[2]), (a[1], y, a[2]), (a[1], y, a[3]), (a[0], y, a[3]))

    k.box(pool, (116, 0.4, 84), (5, 0, -5))
    pavilion(-49, 58, -40, 30)
    pavilion(-10, 47, -86, -44, 4.6, 8.6, 1.6, 7, False)
    pavilion(-40, 48, 36, 86, 4.6, 8.6, 1.6, 7, False)
    pavilion(-74, -52, 45, 57, 4.6, 8.0, 1.4, 6, False)
    # The umbrella: eighteen folds.
    n, c = 18, (4, -5)
    rim, half, crown = [], [], []
    for i in range(2 * n):
        a = TAU * i / (2 * n)
        up = i % 2
        rim.append((c[0] + math.cos(a) * (31.5 if up else 29.5), 12.6 if up else 16.6, c[1] + math.sin(a) * (31.5 if up else 29.5)))
        half.append((c[0] + math.cos(a) * 15, 20.4 if up else 22.2, c[1] + math.sin(a) * 15))
        crown.append((c[0] + math.cos(a) * 0.8, 28.0, c[1] + math.sin(a) * 0.8))
    k.grid(tile, [rim, half, crown], True, 5)
    for i in range(n):
        k.pipe(gold, [rim[2 * i], half[2 * i], crown[2 * i]], 0.28, 4)
        k.poly(dark, rim[2 * i - 1], rim[2 * i], rim[(2 * i + 1) % (2 * n)], (c[0] + math.cos(TAU * i / n) * 29, 12.4, c[1] + math.sin(TAU * i / n) * 29))
    k.pipe(gold, [(c[0], 27.5, c[1]), (c[0], 34, c[1])], 0.4, 6, 0.05)
    k.turned(white, [(30, 11), (30, 12.8)], 36, (c[0], 0, c[1]))
    # The minaret.
    x, z = 24, 39
    k.box(white, (6.4, 42, 6.4), (x, 0, z))
    for ax, az in SIDES:
        F = facing(x + ax * 3.2, z + az * 3.2, ax, az)
        for s in (-2, 0, 2):
            k.box(dark, (0.5, 36, 0.1), (s, 4, 0.03), F)
    k.turned(white, [(3.4, 42), (5.4, 45), (5.4, 46.6), (3.2, 46.8), (3.0, 51), (4.4, 52.4)], 16, (x, 0, z), angle=20)
    fold = [[(x + math.cos(TAU * i / 32) * r * (1 if i % 2 else 0.7), y, z + math.sin(TAU * i / 32) * r * (1 if i % 2 else 0.7)) for i in range(32)] for r, y in ((4.6, 52), (3.6, 55), (2.2, 61), (0.9, 69), (0.1, 73))]
    k.grid(white, fold, True, 10)
    k.pipe(gold, [(x, 72, z), (x, 76, z)], 0.16, 5)
    # The heroes' tomb: a small folded dome of its own.
    t = (-84, -27)
    k.box(floor_, (26, 0.8, 22), (t[0], 0, t[1]))
    for i in range(7):
        a, b = TAU * i / 7, TAU * (i + 1) / 7
        P = lambda q, r, y: (t[0] + math.cos(q) * r, y, t[1] + math.sin(q) * r)  # noqa: E731
        k.poly(white, P(a, 10, 0.8), P((a + b) / 2, 9, 6.0), P((a + b) / 2, 0.4, 9.4))
        k.poly(white, P(b, 10, 0.8), P((a + b) / 2, 9, 6.0), P((a + b) / 2, 0.4, 9.4))
        k.poly(tile, P(a, 10, 1.0), P((a + b) / 2, 8.7, 5.8), P(b, 10, 1.0))
    return k.node("masjid-negara", 5.0, 0.48, 8)


def wilayah():
    # 2000: the federal territory's mosque: a blue dome 45 m high, twenty-one more round it, four minarets, a moat. +x is the way in.
    k = Kit()
    wall, trim, blue, gold, dark, pool = stone("mw_wall", 0xD9D2C2), stone("mw_trim", 0xEDE8DB, 0.85), mat("mw_blue", 0x2E7F9E, 0.35, 0.15), mat("cn_gold", 0xD2A23C, 0.32, 0.75), stone("mw_dark", 0x3A4650), mat("mw_pool", 0x3D6F80, 0.12, 0.2)
    k.box(pool, (190, 0.3, 156), (0, 0, 0))

    def hall(x0, x1, z0, z1, y1, bay=6.0):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / bay))
            fl = 1 if y1 < 9 else 2
            for f in range(fl):
                arches(k, wall, F, -h, h, f * y1 / fl, (f + 1) * y1 / fl, n, 0.58, 0.55, 0.9, (0.3, 0.12), dark, trim, 1.35)
                k.box(trim, (2 * h + 0.7, 0.6, 0.9), (0, (f + 1) * y1 / fl - 0.4, 0.2), F)
            battlements(k, trim, F, -h, h, y1 + 0.2, 1.0, 0.8, 0.3)
        k.poly(trim, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))

    def cap(x, z, y, r, drum=1.6, n=20, m=blue):
        k.turned(trim, [(r * 1.04, y), (r * 1.04, y + drum), (r * 1.12, y + drum + 0.2), (r * 1.12, y + drum + 0.6), (r, y + drum + 0.7)], n, (x, 0, z), angle=20)
        k.turned(m, [(r * math.cos(i / 7 * math.pi / 2) + 0.02, y + drum + 0.7 + r * 0.86 * math.sin(i / 7 * math.pi / 2)) for i in range(8)], n, (x, 0, z), angle=60)
        k.pipe(gold, [(x, y + drum + r * 0.86, z), (x, y + drum + r * 1.2 + 1.2, z)], 0.05 * r ** 0.6 + 0.05, 5, 0.03)

    hall(-88, 88, -52, 48, 8, 6.5)
    hall(-50, 16, -64, 62, 13)
    hall(-42, 8, -26, 26, 19)
    c = (-17, 0)
    # The great dome on its half domes.
    k.turned(wall, [(20, 19), (20, 25)], 24, (c[0], 0, c[1]), angle=20)
    for ax, az in SIDES:
        x, z = c[0] + ax * 14, c[1] + az * 14
        k.turned(blue, [(11.5 * math.cos(i / 6 * math.pi / 2) + 0.02, 19.4 + 8.4 * math.sin(i / 6 * math.pi / 2)) for i in range(7)], 20, (x, 0, z), angle=60)
    k.turned(trim, [(16, 24), (16, 30.4), (17, 30.8), (17, 31.6), (15.6, 31.8)], 32, (c[0], 0, c[1]), angle=20)
    for i in range(24):
        t = TAU * i / 24
        k.box(dark, (1.7, 3.6, 0.14), (0, 26, 0.04), facing(c[0] + math.cos(t) * 16, c[1] + math.sin(t) * 16, math.cos(t), math.sin(t)))
    k.turned(blue, [(15.6 * math.cos(i / 10 * math.pi / 2) + 0.02, 31.6 + 13.4 * math.sin(i / 10 * math.pi / 2)) for i in range(11)], 36, (c[0], 0, c[1]), angle=60)
    for i in range(18):
        t = TAU * i / 18
        k.pipe(trim, [(c[0] + math.cos(t) * 15.75 * math.cos(q), 31.6 + 13.5 * math.sin(q), c[1] + math.sin(t) * 15.75 * math.cos(q)) for q in (0, 0.35, 0.7, 1.05, 1.35)], 0.16, 4, caps=False)
    k.pipe(gold, [(c[0], 44.5, c[1]), (c[0], 52, c[1])], 0.42, 6, 0.05)
    for x in (-39, 5):
        for z in (-23, 23):
            cap(x, z, 19, 4.2)
    for x, z in ((-44, -44), (10, -44), (-44, 44), (10, 44), (-17, -52), (-17, 52)):
        cap(x, z, 13, 5.2)
    for x in (34, 58, 80):
        for z in (-42, 38):
            cap(x, z, 8, 4.2, 1.2, 16)
    for z in (-20, 0, 20):
        cap(82, z, 8, 5.0 if z else 7.0, 1.4, 18)
    # The court.
    k.box(trim, (50, 0.4, 56), (48, 8.0, -2))
    for x in (-43, 8):
        for z in (-71, 69):
            k.box(wall, (9, 15, 9), (x, 0, z))
            k.turned(trim, [(3.4, 15), (3.0, 17), (3.0, 38), (4.6, 39.4), (4.6, 41), (2.7, 41.2), (2.6, 56), (4.0, 57.2), (4.0, 58.6), (2.3, 58.8), (2.2, 68)], 16, (x, 0, z), angle=22)
            k.turned(blue, [(2.6, 68), (1.4, 74), (0.1, 80)], 16, (x, 0, z), angle=40)
            k.pipe(gold, [(x, 79, z), (x, 83, z)], 0.14, 5)
    return k.node("masjid-wilayah", 8.0, 0.48, 6)


def muzium():
    # 1963: the national museum: a long hall under a sweeping Minangkabau roof, a taller hall across its middle, two walls of mosaic in earth colours.
    k = Kit()
    wall, tile, wood, pane = stone("mz_wall", 0xDAD3C4), mat("mz_tile", 0x6E4F4B, 0.75), mat("mz_wood", 0x3C2A22, 0.8), glass(0x4F5A5E)
    mosaic = [stone("mz_m%d" % i, c) for i, c in enumerate((0x8A5A32, 0xB07A3C, 0x5E4632, 0x9A4A32, 0xC79A5A, 0x4C5A48))]
    rnd = random.Random(5)

    def saddle(cx, cz, half, a, y, rise, lift, along):
        # A ridge that sags in the middle and rises at both ends, its gables leaning out.
        V = (lambda s, h, d: (cx + d, h, cz + s)) if along else (lambda s, h, d: (cx + s, h, cz + d))
        n = 14
        for sg in (-1, 1):
            rows = []
            for t in (0, 0.5, 1):
                rows.append([V(mix(-half, half, i / n) * (1 + 0.09 * (1 - t)), y + mix(rise + lift * abs(2 * i / n - 1) ** 2.2, 0, t) - math.sin(math.pi * t) * rise * 0.08, sg * a * t) for i in range(n + 1)])
            k.grid(tile, rows, angle=40)
            k.grid(wood, [[(p[0], p[1] - 0.5, p[2]) for p in rows[2]], rows[2]], angle=20)
        for e in (-1, 1):
            top = V(e * half * 1.09, y + rise + lift, 0)
            k.poly(wood, V(e * (half - 1.6), y, -a * 0.94), V(e * (half - 1.6), y, a * 0.94), V(e * (half - 0.2), y + (rise + lift) * 0.93, 0))
            for sg in (-1, 1):
                k.pipe(wood, [V(e * half, y - 0.2, sg * a), V(e * half * 1.045, y + (rise + lift * 1.0) * 0.46, sg * a * 0.5), top, V(e * (half * 1.09 + 0.6), y + rise + lift + 2.2, -sg * 1.2)], 0.24, 4)

    k.box(stone("mz_base", 0xB9B2A2), (36, 2.0, 112), (0, 0, 0))
    for s in (-1, 1):
        solid(k, wall, -11, 11, min(s * 13, s * 53), max(s * 13, s * 53), 2, 11)
        for d in (-1, 1):
            F = facing(d * 11, s * 33, d, 0)
            # The mosaics, a hundred and fifteen feet each.
            for i in range(26):
                for j in range(4):
                    k.box(mosaic[rnd.randrange(6)], (1.36, 1.5, 0.12 + rnd.random() * 0.12), (mix(-17, 17, (i + 0.5) / 26), 3.4 + j * 1.55, 0.05), F)
            k.box(wood, (35.4, 0.3, 0.4), (0, 3.0, 0.1), F)
            k.box(pane, (38, 1.1, 0.1), (0, 9.9, 0.03), F)
        saddle(0, s * 33.5, 22, 14.5, 11, 7.5, 1.5, True)
    solid(k, wall, -14.5, 14.5, -9, 9, 2, 17)
    saddle(0, 0, 19, 12.5, 17, 11.5, 4.2, False)
    for d in (-1, 1):
        F = facing(d * 14.5, 0, d, 0)
        for s in (-3.2, 0, 3.2):
            k.box(pane, (1.5, 9.4, 0.12), (s, 7.4, 0.04), F)
            k.box(wall, (0.5, 10, 0.9), (s + 1.2, 7.0, 0.3), F)
            k.poly(stone("mz_white", 0xF0EDE4), F(s - 1.5, 2.4, 0.9), F(s + 1.5, 2.4, 0.9), F(s, 6.6, 0.9))
        k.poly(wall, F(-9, 17, 0), F(9, 17, 0), F(0, 27, 0))
        for i in range(8):
            k.box(stone("mz_base", 0xB9B2A2), (15, 2.0 - i * 0.25, 0.5), (0, 0, 3.6 + i * 0.5), F)
    return k.node("muzium-negara", 5.0, 0.45, 8)


def thean_hou():
    # 1987: the temple of the Heavenly Queen: tiers of orange tile turned up at every corner over red posts and white rails, lanterns in rows. -z is the front.
    k = Kit()
    tile, red, white, green, gold, dark, blue = mat("cn_tile_orange", 0xC8712E, 0.45, 0.08), mat("cn_red", 0x9C2A20, 0.7), stone("marble", 0xE3E0D6, 0.8), mat("cn_green", 0x2F6A62, 0.7), mat("cn_gold", 0xD2A23C, 0.35, 0.7), mat("cn_dark", 0x2A1D17, 0.9), mat("th_blue2", 0x2F5C86, 0.6)
    lantern = mat("lantern_red", 0xD2281E, 0.55, 0, 0xD2281E, 0.35)

    def rail(x0, x1, z0, z1, y):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.box(white, (2 * h, 0.9, 0.2), (0, y, 0), F)
            n = max(1, round(2 * h / 2.6))
            for i in range(n + 1):
                k.box(white, (0.36, 1.5, 0.36), (mix(-h, h, i / n), y, 0), F)

    def storey(x0, x1, z0, z1, y0, y1, over=2.2, n=3.4, lit=True):
        solid(k, dark, x0 + 1.8, x1 - 1.8, z0 + 1.8, z1 - 1.8, y0, y1)
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            m = max(1, round(2 * h / n))
            for i in range(m + 1):
                k.pipe(red, [F(mix(-h + 0.3, h - 0.3, i / m), y0, -0.3), F(mix(-h + 0.3, h - 0.3, i / m), y1, -0.3)], 0.3, 7, caps=False)
            for y, t, mm in ((y1 - 1.5, 0.7, blue), (y1 - 0.8, 0.8, green)):
                k.box(mm, (2 * h, t, 0.7), (0, y, -0.2), F)
            if lit:
                for i in range(round(2 * (h + over) / 1.5)):
                    s = -h - over * 0.6 + i * 1.5
                    if s < h + over * 0.6:
                        k.ball(lantern, 0.36, F(s, y1 - 1.0, over * 0.7), (1, 1.1, 1), 6, 4)

    def ridge_dragons(x0, x1, z, y):
        for s, x in ((-1, x0), (1, x1)):
            k.pipe(green, [(x - s * 2.6, y + 0.3, z), (x - s * 1.4, y + 1.2, z), (x - s * 0.4, y + 0.7, z), (x + s * 0.4, y + 1.9, z)], 0.24, 5, 0.1)

    # The lower halls and the terrace over them.
    solid(k, white, -26, 26, -8, 20, 0, 6.6)
    solid(k, white, -13, 13, -28, 36, 0, 6.6)
    storey(-25, 25, -8.4, 20.4, 0, 5.6, 1.6)
    storey(-13.4, 13.4, -28.4, 36.4, 0, 5.6, 1.6)
    k.box(white, (54, 0.6, 30), (0, 6.2, 6))
    k.box(white, (28, 0.6, 66), (0, 6.2, 4))
    rail(-26.6, 26.6, -8.6, 20.6, 6.8)
    skirt(k, tile, red, 15.6, 17, 13.4, 14.8, 5.0, 6.8, (0, -14), 0.5, 1.2, 3, 1.3, 0.35)
    # The great hall over it, two roofs.
    storey(-15, 15, -11, 17, 6.8, 13, 2.6)
    skirt(k, tile, red, 18.4, 17.4, 12.4, 10.4, 13, 16.4, (0, 3), 1.5, 1.0, 5, 1.5, 0.4)
    storey(-11.4, 11.4, -6.6, 12.6, 15.4, 19, 2.0, 3.4, False)
    skirt(k, tile, red, 14.4, 12.6, 5.4, 9.0, 19, 23, (0, 3), 1.8, 1.0, 5, 1.6, 0.4)
    k.grid(tile, [[(x, y, z) for x, y in ((-5.4, 23), (0, 26.6), (5.4, 23))] for z in (-6.6, 12.6)], angle=10)
    for z in (-6, 12):
        k.poly(red, (-5.2, 22.9, z), (5.2, 22.9, z), (0, 26.3, z))
    k.box(tile, (0.7, 0.8, 19.6), (0, 26.3, 3))
    for s in (-1, 1):
        k.pipe(green, [(0, 27, 3 + s * 5), (0, 28.2, 3 + s * 6.4), (0, 27.6, 3 + s * 7.8), (0, 29.2, 3 + s * 9.4)], 0.3, 5, 0.1)
    k.ball(gold, 0.7, (0, 28, 3))
    # Two pagodas on the terrace's ends, eight sides each, two roofs.
    for s in (-1, 1):
        c = (s * 21, -2)
        for r, y0, y1 in ((3.6, 6.8, 11), (2.7, 13, 16)):
            for i in range(8):
                t = TAU * (i + 0.5) / 8
                k.pipe(red, [(c[0] + math.cos(t) * r, y0, c[1] + math.sin(t) * r), (c[0] + math.cos(t) * r, y1, c[1] + math.sin(t) * r)], 0.24, 6)
            k.turned(green, [(r + 0.15, y1 - 0.9), (r + 0.15, y1)], 8, (c[0], 0, c[1]), turn=TAU / 16)
            k.turned(dark, [(r * 0.6, y0), (r * 0.6, y1)], 8, (c[0], 0, c[1]))
            rows = []
            for q, y in ((r + 2.2, y1 + 0.1), (r + 1.0, y1 + 0.7), (r * 0.7, y1 + 2.0)) if y0 < 10 else ((r + 2.2, y1 + 0.1), (r + 0.8, y1 + 1.0), (0.3, y1 + 4.2)):
                rows.append([(c[0] + math.cos(TAU * i / 16 + TAU / 16) * q, y + (0.9 if i % 2 == 0 and q > r + 2 else 0), c[1] + math.sin(TAU * i / 16 + TAU / 16) * q) for i in range(16)])
            k.grid(tile, rows, True, 25)
            for i in range(8):
                t = TAU * (i + 0.5) / 8
                k.ball(lantern, 0.36, (c[0] + math.cos(t) * (r + 1.8), y1 - 0.4, c[1] + math.sin(t) * (r + 1.8)), (1, 1.1, 1), 6, 4)
        k.turned(gold, [(0.4, 20), (0.6, 20.6), (0.2, 21), (0.3, 21.5), (0.02, 22.6)], 8, (c[0], 0, c[1]))
    # The stair up its front, a carved dragon between the flights.
    F = facing(0, -28.4, 0, -1)
    for s in (-1, 1):
        for i in range(14):
            k.box(white, (4, 6.6 * (14 - i) / 14, 0.62), (s * 5, 0, 0.3 + i * 0.6), F)
        for q in (2.8, 7.2):
            k.grid(white, [[F(s * q, 7.8, 0), F(s * q, 1.2, 8.8)], [F(s * q, 0, 0), F(s * q, 0, 8.8)]])
    k.poly(blue, F(-2.6, 6.6, 0.2), F(2.6, 6.6, 0.2), F(2.6, 0.2, 8.8), F(-2.6, 0.2, 8.8))
    k.pipe(gold, [F(math.sin(i * 1.1) * 1.4, mix(6.3, 0.8, i / 9) + 0.25, mix(0.4, 8.2, i / 9)) for i in range(10)], 0.34, 5)
    # Strings of lanterns out over the court behind.
    for i in range(7):
        x = -12 + i * 4
        for j in range(9):
            t = j / 8
            k.ball(mat("lantern_yellow", 0xE8B21E, 0.55, 0, 0xE8B21E, 0.25), 0.32, (x * (1 + 0.5 * t), 8.4 - math.sin(math.pi * t) * 2.2, 21 + t * 14), (1, 1.1, 1), 6, 4)
    return k.node("thean-hou-temple", 4.0, 0.42, 6)


def istana():
    # 2011: the king's palace on its hill: white halls in ranks under gilded domes, a great porch between. +x is the front.
    k = Kit()
    wall, trim, gold, dark, roof = stone("is_wall", 0xE3DFD2), stone("is_trim", 0xF2EFE6, 0.85), mat("is_gold", 0xD9A93A, 0.35, 0.6), stone("is_dark", 0x4C5358), stone("is_roof", 0xB9B6AA)

    def hall(x0, x1, z0, z1, H=13, bay=6.2):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / bay))
            arches(k, wall, F, -h, h, 0, H * 0.52, n, 0.5, 0.55, 0.7, (0.3, 0.15), dark, trim, 1.3)
            arches(k, wall, F, -h, h, H * 0.52, H, n, 0.44, 0.5, 0.5, None, dark, trim, 1.3)
            for y in (H * 0.52 - 0.3, H - 0.4):
                k.box(trim, (2 * h + 0.9, 0.7, 1.1), (0, y, 0.2), F)
        k.poly(roof, (x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1))

    def cap(x, z, y, r, drum):
        k.turned(trim, [(r * 1.02, y), (r * 1.02, y + drum), (r * 1.12, y + drum + 0.3), (r * 1.12, y + drum + 0.8), (r, y + drum + 0.9)], 24, (x, 0, z), angle=20)
        for i in range(12):
            t = TAU * i / 12
            k.box(dark, (r * 0.22, drum * 0.6, 0.12), (0, y + drum * 0.2, 0.04), facing(x + math.cos(t) * r * 1.02, z + math.sin(t) * r * 1.02, math.cos(t), math.sin(t)))
        dome(k, gold, (x, y + drum + 0.7, z), r, r * 1.15, 1.05, 0.04, 24, gold, r * 0.5)

    hall(-60, 56, -108, 95, 13)
    hall(56, 82, -83, -46)
    hall(56, 82, 26, 92)
    hall(-28, 40, 96, 150)
    hall(-62, 68, -165, -108)
    hall(-90, -56, -40, 25)
    hall(20, 66, -34, 14, 19)
    cap(38, -10, 19, 11.5, 6)
    for x, z in ((68, -64), (68, 60)):
        cap(x, z, 13, 8.2, 4)
    for x, z in ((6, 124), (6, -136), (-74, -8), (-30, -60), (-30, 50)):
        cap(x, z, 13, 6.4, 3)
    for x in (60, 78):
        for z in (-79, -50, 30, 88):
            cap(x, z, 13, 1.9, 1.4)
    F = facing(66, -10, 1, 0)
    k.box(trim, (30, 1.2, 16), (0, 10.4, 7), F)
    for i in range(6):
        for d in (3, 13.6):
            k.column(trim, F, mix(-13.4, 13.4, i / 5), d, 0, 10.4, 0.8, 10)
    k.poly(trim, F(-15, 11.6, 15), F(15, 11.6, 15), F(0, 16, 15))
    k.grid(gold, [[F(-15, 11.6, d), F(0, 16, d), F(15, 11.6, d)] for d in (15, 0)], angle=10)
    return k.node("istana-negara-kl", 7.0, 0.5, 5)


def parliament():
    # 1963: seventeen floors behind a white screen cut like a pineapple's skin, a long low house beside it with a row of sharp gables over the chamber.
    k = Kit()
    white, dark, pane = stone("pl_white", 0xE9E9E4, 0.8), stone("pl_dark", 0x51585B), glass(0x4C5E66)
    c, a, b, H = (-16.5, 50), 12.6, 10.6, 74
    solid(k, dark, c[0] - a, c[0] + a, c[1] - b, c[1] + b, 0, H, white)
    for ax, az in SIDES:
        h, far = (b, a) if ax else (a, b)
        F = facing(c[0] + ax * far, c[1] + az * far, ax, az)
        n, m = round(2 * h / 2.6), 21
        for j in range(m):
            y0, y1 = 9 + j * (H - 9) / m, 9 + (j + 1) * (H - 9) / m
            for i in range(n):
                s0, s1 = mix(-h - 0.6, h + 0.6, i / n), mix(-h - 0.6, h + 0.6, (i + 1) / n)
                s, y = (s0 + s1) / 2, (y0 + y1) / 2
                # Each stud: a frame round an eye, coming forward.
                O = [F(s0, y0, 0.5), F(s1, y0, 0.5), F(s1, y1, 0.5), F(s0, y1, 0.5)]
                I = [F(mix(s, p, 0.52), mix(y, q, 0.5), 1.2) for p, q in ((s0, y0), (s1, y0), (s1, y1), (s0, y1))]
                k.add(white, O + I, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 10)
        k.box(white, (2 * h + 2.4, 1.2, 1.8), (0, H - 0.4, 0.4), F)
        k.box(white, (2 * h + 1.6, 1.0, 1.4), (0, 8, 0.4), F)
    block(k, white, pane, oblong(-34, 3, 15, 71), 0, 8, 4, 4, (0.12, 0.2), 0.5)
    block(k, white, pane, oblong(-61, 52, -71, 15), 0, 12, 4.6, 4, (0.1, 0.24), 0.6)
    for i in range(11):
        z0 = -52 + i * 3.7
        z1, zm = z0 + 3.7, z0 + 1.85
        for f in (((-33, 12.2, z0), (-7, 12.2, z0), (-7, 24, zm), (-33, 24, zm)), ((-33, 12.2, z1), (-7, 12.2, z1), (-7, 24, zm), (-33, 24, zm)), ((-33, 12.2, z0), (-33, 12.2, z1), (-33, 24, zm)), ((-7, 12.2, z0), (-7, 12.2, z1), (-7, 24, zm))):
            k.poly(white, *f)
    k.box(white, (18, 0.8, 14), (60, 6, -22))
    for x in (54, 67):
        for z in (-28, -16):
            k.box(white, (0.7, 6, 0.7), (x, 0, z))
    return k.node("parliament-house-kl", 5.0, 0.42, 6)


def murugan():
    # 2006: the god of Batu Caves, 42.7 m, gilded from crown to foot, a spear in his right hand; the painted stair that starts beside him, up to the cave.
    # +x is the way he looks ( south ).
    k = Kit()
    gold, deep, base_, rock, green = mat("mur_gold", 0xD8A32C, 0.36, 0.65), mat("mur_shade", 0xA9761C, 0.45, 0.55), stone("mur_base", 0xC9A48A), stone("mur_rock", 0xA9A79C), mat("mur_bush", 0x48652F, 0.95)
    for a, b, y0, y1 in ((9, 9, 0, 2.2), (7.6, 7.6, 2.2, 4.0)):
        k.box(base_, (2 * a, y1 - y0, 2 * b), (0, y0, 0))
    k.turned(gold, [(6.4, 4), (6.8, 4.6), (6.0, 5.4), (6.4, 6.0), (0.1, 6.0)], 24, angle=30)
    # His robe, legs, sash, chest, arms.
    k.turned(gold, [(3.9, 6), (3.6, 9), (3.4, 14), (3.8, 20), (4.3, 24), (3.5, 26.4)], 24, scale=(0.72, 1.0), angle=60)
    for s in (-1, 1):
        k.pipe(gold, [(0.5, 6.2, s * 1.9), (0.6, 14, s * 1.8), (0.3, 24, s * 1.9)], [1.9, 1.75, 2.2], 12)
        k.pipe(deep, [(1.6, 24, s * 0.7), (2.5, 16, s * 1.1), (2.4, 8.4, s * 1.4)], [0.7, 0.9, 1.1], 8)
        for y in (8.4, 11.6, 14.8):
            k.turned(deep, [(2.15, 0), (2.25, 0.35), (2.15, 0.7)], 14, (0.5, y, s * 1.85))
    k.turned(deep, [(3.8, 24), (4.1, 24.6), (4.0, 26), (3.5, 26.4)], 24, scale=(0.78, 1.0))
    k.turned(gold, [(3.4, 26), (3.2, 27.6), (3.9, 30.6), (4.3, 32.8), (3.4, 34.4), (1.3, 35.2), (1.2, 36.2)], 24, scale=(0.66, 1.0), angle=60)
    for i in range(4):
        k.pipe(deep, [(2.4 - i * 0.1, 34 - i * 0.3, -2.4 + i * 0.4), (3.0, 31.5 - i * 1.3, 0), (2.4 - i * 0.1, 34 - i * 0.3, 2.4 - i * 0.4)], 0.26, 6)
    k.ball(gold, 1.95, (0.3, 37.8, 0), (0.95, 1.15, 0.9), 18, 12)
    k.ball(gold, 0.36, (2.15, 37.6, 0), (1, 1.3, 0.8), 8, 6)
    k.turned(deep, [(2.3, 38.6), (2.5, 39.2), (2.1, 39.6), (2.2, 40.2), (1.5, 40.7), (1.6, 41.2), (0.8, 41.8), (0.7, 42.3), (0.05, 43.2)], 18, angle=30)
    for s in (-1, 1):
        k.ball(deep, 0.8, (0, 37.2, s * 2.0), (0.5, 1.3, 0.6), 8, 6)
        k.ball(gold, 1.5, (0, 33.4, s * 4.0), (0.9, 1, 1), 12, 8)
    # One arm out to the spear, one on his hip.
    k.pipe(gold, [(0, 33.2, -4.2), (0.8, 29, -5.4), (2.6, 28.6, -7.0)], [1.15, 1.0, 0.75], 10)
    k.pipe(gold, [(0, 33.2, 4.2), (-0.4, 29, 6.2), (1.2, 26, 4.2)], [1.15, 1.0, 0.75], 10)
    k.pipe(deep, [(2.8, 5.4, -7.2), (2.8, 36, -7.2)], 0.32, 8)
    k.grid(gold, [[(2.8, y, -7.2 + s * w) for y, w in ((35, 0.4), (36.4, 1.4), (38, 1.9), (39.6, 1.5), (42.4, 0.05))] for s in (-1, 1)], angle=40)
    k.pipe(gold, [(2.8, 35, -7.2), (2.8, 42.4, -7.2)], 0.36, 6, 0.05)
    # The stair in its colours, up a cliff of limestone.
    hues = [mat("mur_s%d" % i, c, 0.7) for i, c in enumerate((0xC94A3A, 0xE39A34, 0xE3C93E, 0x5DA05A, 0x3E86B4, 0x8058A0))]
    n = 44
    for i in range(n):
        y, x = 34 * (i + 1) / n, -2 - i * 1.15
        for j in range(3):
            k.box(hues[(i // 3 + j * 2) % 6], (1.2, 0.8, 4.4), (x, y - 0.8, 14 + j * 4.7))
    for j in range(4):
        k.pipe(base_, [(-1, 1.4, 11.7 + j * 4.7), (-2 - n * 1.15, 35.6, 11.7 + j * 4.7)], 0.28, 5)
        for i in range(0, n, 4):
            k.box(base_, (0.3, 1.6, 0.3), (-2 - i * 1.15, 34 * (i + 1) / n - 0.2, 11.7 + j * 4.7))
    for s in (0, 1):
        k.poly(base_, (-1, 0, 11.6 + s * 14.3), (-2 - n * 1.15, 34, 11.6 + s * 14.3), (-2 - n * 1.15, 0, 11.6 + s * 14.3))
    k.box(rock, (16, 34, 30), (-61, 0, 18))
    rnd = random.Random(9)
    cols = 17
    for x0, lean, top in ((-22, 4, 30), (-50, 10, 66), (-66, 14, 88)):
        rows = []
        for y in (0, 0.2, 0.42, 0.63, 0.82, 1.0):
            rows.append([(x0 - y * lean + rnd.uniform(-3.4, 3.4) * (1 if y else 0.3), y * top * (0.92 + 0.09 * math.sin(j * 1.9 + x0)), mix(-60, 74, j / cols) + rnd.uniform(-1.5, 1.5)) for j in range(cols + 1)])
        if x0 > -30:
            rows = [[p for p in r if p[2] < 8] for r in rows]
            m = min(len(r) for r in rows)
            rows = [r[:m] for r in rows]
        k.grid(rock, rows, angle=30)
        k.grid(green, [rows[-1], [(p[0] - 14, p[1] + rnd.uniform(-1, 5), p[2]) for p in rows[-1]], [(p[0] - 34, p[1] * 0.3, p[2]) for p in rows[-1]]], angle=50)
    for _ in range(110):
        x0, top, z = rnd.choice(((-24, 28, rnd.uniform(-58, 4)), (-58, 64, rnd.uniform(-56, 70)), (-76, 86, rnd.uniform(-56, 70))))
        k.ball(green, rnd.uniform(3, 6.4), (x0 + rnd.uniform(-4, 1), top * rnd.uniform(0.5, 1.02), z), (1, 0.8, 1), 7, 5)
    k.poly(mat("cn_dark", 0x2A1D17, 0.9), *[(-52.4, 34 + math.sin(math.pi * i / 10) * 19, 18.6 + math.cos(math.pi * i / 10) * 11) for i in range(11)])
    k.grid(rock, [[(d, 34 + math.sin(math.pi * i / 10) * 19 * q, 18.6 + math.cos(math.pi * i / 10) * 11 * q) for i in range(11)] for d, q in ((-52, 1.0), (-49.6, 1.12), (-54, 1.5))], angle=40)
    return k.node("batu-caves-murugan", 6.0, 0.42, 8)


def petaling():
    # The market street of Chinatown: red posts down both sides, trusses over the way, lanterns in strings and a cloth of many colours
    # along each side, a green-tiled arch at both ends. +x along the street. (Nothing flat over the middle: a car is let down from above.)
    k = Kit()
    red, dark, gold, green = mat("pt_red", 0xB3202A, 0.55), mat("pt_dark", 0x7A1A20, 0.6), mat("pt_gold", 0xE0AE3C, 0.4, 0.5), mat("pt_tile", 0x2F7A5A, 0.45, 0.1)
    glow = mat("pt_lamp", 0xD8281E, 0.6)
    hues = [mat("pt_c%d" % i, c, 0.85) for i, c in enumerate((0xE8E4D8, 0xD8392E, 0xF0B429, 0x2E8FC0, 0x3FA060))]
    W, Y, xs = 4.7, 7.6, [-45.5 + 13 * i for i in range(8)]
    for x in xs:
        for s in (-1, 1):
            k.box(dark, (0.7, 0.5, 0.7), (x, 0, s * W))
            k.box(red, (0.3, Y, 0.3), (x, 0.4, s * W))
            k.pipe(red, [(x, Y - 2.2, s * W), (x, Y, s * (W - 2))], 0.08, 5)
        k.pipe(red, [(x, Y, -W), (x, Y, W)], 0.13, 6)
        k.pipe(red, [(x, Y, -W), (x, Y + 1.5, 0), (x, Y, W)], 0.11, 6)
        for z in (-2.3, 0, 2.3):
            k.pipe(red, [(x, Y, z), (x, Y + 1.5 * (1 - abs(z) / W), z)], 0.07, 4)
    for s in (-1, 1):
        k.pipe(red, [(xs[0], Y, s * W), (xs[-1], Y, s * W)], 0.12, 6)
    for i, x in enumerate(xs):
        for z in (-3.1, 0, 3.1):
            k.pipe(gold, [(x, Y, z), (x, Y - 0.6, z)], 0.02, 3)
            k.turned(glow, [(0.02, Y - 1.36), (0.24, Y - 1.3), (0.4, Y - 1.0), (0.24, Y - 0.7), (0.02, Y - 0.62)], 10, (x, 0, z))
            k.pipe(gold, [(x, Y - 1.36, z), (x, Y - 1.8, z)], 0.05, 4)
        if i < len(xs) - 1:
            for s in (-1, 1):
                for j in range(6):
                    a, b = x + 0.6 + j * 2, x + 2.3 + j * 2
                    k.box(hues[(i * 5 + j * 3 + (s > 0) * 2) % 5], (1.7, 0.05, 1.6), ((a + b) / 2, Y + 0.45, s * 3.7))
    for s in (-1, 1):
        x = s * 50
        for z in (-W, W):
            k.turned(red, [(0.45, 0), (0.45, 0.6), (0.32, 0.8), (0.32, Y + 1.4)], 12, (x, 0, z))
        k.box(dark, (0.7, 1.5, 2 * W + 1.4), (x, Y - 0.6, 0))
        for q in (-1, 1):
            k.box(gold, (0.06, 0.9, 5.4), (x + q * 0.38, Y - 0.3, 0))
            for i in range(4):
                k.box(red, (0.05, 0.6, 0.6), (x + q * 0.43, Y - 0.15, -1.95 + i * 1.3))
        skirt(k, green, dark, 1.5, W + 1.3, 0.15, W - 0.2, Y + 1.0, Y + 2.3, (x, 0), 0.5, 0.5, 5, 1.0, 0.2)
        k.box(green, (0.35, 0.4, 2 * W), (x, Y + 2.2, 0))
    return k.node("petaling-street-canopy", 2.0, 0.5, 8)


NAMES = {"petaling": "petaling-street-canopy", "petronas": "petronas-towers", "merdeka": "merdeka-118", "exchange": "exchange-106", "maybank": "menara-maybank", "tabung": "menara-tabung-haji", "dayabumi": "menara-dayabumi", "abdul_samad": "sultan-abdul-samad-building",
         "flagpole": "merdeka-square-flagpole", "jamek": "masjid-jamek", "station": "kl-railway-station", "ktm": "ktm-headquarters", "central_market": "central-market-kl", "wilayah": "masjid-wilayah", "muzium": "muzium-negara",
         "thean_hou": "thean-hou-temple", "istana": "istana-negara-kl", "parliament": "parliament-house-kl", "murugan": "batu-caves-murugan"}

if __name__ == "__main__":
    build(NAMES, (petronas, merdeka, kl_tower, exchange, maybank, tabung, dayabumi, abdul_samad, flagpole, jamek, station, ktm, central_market, masjid_negara, wilayah, muzium, thean_hou, istana, parliament, murugan, petaling), sys.argv[1:])

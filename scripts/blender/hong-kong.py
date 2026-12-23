"""Hong Kong's best-known buildings for City Drive, one file each (dubai.py says how these are read and packed):

    ~/bl/bin/python scripts/blender/hong-kong.py OUT_DIR [id ...]

Each is worked from its own footprint on the open map (metres, y up, +x along the heading icon-places.js gives it, +z to
the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, mix, table  # noqa: E402
from towers import banded, ccw, cut, dome, fins, out_of, oval, prism, rounded, turned_plan, walls  # noqa: E402
from vancouver import glass, oblong  # noqa: E402


def ribs(k, m, plan, ys, proud=0.35, high=0.5):
    """A thin band round a plan at each of `ys`."""
    o = out_of(plan, proud)
    for y in ys:
        k.grid(m, [[(x, h, z) for x, z in o] for h in (y, y + high)], True, 25)


def bank_of_china():
    # Four three-sided shafts of silver glass in one square, each stopping at its own height under a slanted top, laced
    # with white crosses four storeys thick; the one furthest from the harbour goes on to two masts. ( +x toward the harbour. )
    k = Kit()
    pane = mat("bc_glass", 0x8FA9B8, 0.12, 0.55)
    seam = mat("bc_seam", 0xB9C6CC, 0.3, 0.5)
    white = mat("bc_white", 0xE9EEEF, 0.35, 0.3)
    stone = mat("bc_stone", 0xB5B0A6, 0.9)
    A, M, Y0 = 26.0, 52.0, 18.0
    C = [(A, -A), (A, A), (-A, A), (-A, -A)]
    # (Each side's shaft: how many of the 52 m bays its outer wall goes up; its top slants on up half a bay to the middle.)
    bays = [2, 4, 5.25, 3]
    k.box(stone, (2 * A + 2, Y0, 2 * A + 2), (0, 0, 0))
    for i, n in enumerate(bays):
        p, q = C[i], C[(i + 1) % 4]
        F, half = walls([p, q, (0, 0)])[0]
        top = Y0 + n * M
        out = F(0, 0, 1)
        if out[0] * (p[0] + q[0]) + out[2] * (p[1] + q[1]) < 0:
            F, half = walls([q, p, (0, 0)])[0]
        mid = top + M * 0.5 if n < 5 else top + 24
        k.poly(pane, F(-half, Y0, 0), F(half, Y0, 0), F(half, top, 0), F(-half, top, 0))
        k.poly(pane, (p[0], top, p[1]), (q[0], top, q[1]), (0, mid, 0))
        for e in (p, q):
            k.poly(pane, (e[0], Y0, e[1]), (0, Y0, 0), (0, mid, 0), (e[0], top, e[1]))
            k.pipe(white, [(e[0], top, e[1]), (0, mid, 0)], 0.8, 4, caps=False)
        k.pipe(white, [(p[0], top, p[1]), (q[0], top, q[1])], 0.9, 4, caps=False)
        # Its floors, faint, then the great crosses and the corner posts.
        for j in range(int((top - Y0) / 4)):
            k.box(seam, (2 * half, 0.35, 0.12), (0, Y0 + j * 4, 0.02), F)
        for s in range(1, 13):
            k.box(seam, (0.2, top - Y0, 0.12), (mix(-half, half, s / 13), Y0, 0.02), F)
        for b in range(int(math.ceil(n))):
            y0, y1 = Y0 + b * M, min(top, Y0 + (b + 1) * M)
            f = (y1 - y0) / M
            for s in (-1, 1):
                k.pipe(white, [F(s * half, y0, 0.25), F(s * half * (1 - 2 * f), y1, 0.25)], 0.85, 4, caps=False)
        for s in (-1, 1):
            k.box(white, (1.7, top - Y0, 1.0), (s * (half - 0.6), Y0, 0.1), F)
    top = Y0 + 5.25 * M + 20
    for z in (-4.5, 4.5):
        k.pipe(white, [(-7, top - 14, z), (-7, 340, z), (-7, 367, z)], [1.1, 0.8, 0.25], 8)
    return k.node("bank-of-china", 12.0, 0.55, 8)


def ifc2():
    # The taller of the harbour's pair: 416 m of pale glass ribbed top to bottom, drawing in by steps near its head and
    # finishing in a ring of white claws.
    k = Kit()
    skin = mat("if_skin", 0xD9DEDF, 0.35, 0.35)
    pane = mat("if_glass", 0x9FB3BC, 0.14, 0.5)
    base = ccw([(-27.7, 12.2), (-28.9, 0), (-27.5, -15), (-22.6, -25.8), (-12.1, -27.2), (0, -28.9), (15.2, -26.8), (26.6, -23), (26.8, -12.4), (28.9, 0), (27.9, 15.2), (23.3, 25.2), (12.8, 26.6), (0, 28.9), (-15.6, 27.6), (-26.4, 22.7)])
    steps = [(0, 210, 1.0), (210, 285, 0.955), (285, 340, 0.9), (340, 375, 0.83), (375, 392, 0.75)]
    for y0, y1, q in steps:
        plan = [(x * q, z * q) for x, z in base]
        banded(k, skin, pane, plan, y0, y1, 8.4, 0.16, 0.12, skin, 40)
        fins(k, skin, plan, y0, y1 + 2.5, 3.1, 0.3, 0.55)
    # The claws: tall blades round the last floors, each bending in at its tip.
    for q, y0, y1, n in ((0.80, 368, 404, 28), (0.70, 388, 415.8, 24)):
        pts = cut([(x * q, z * q) for x, z in base], 6)
        for i, (x, z) in enumerate(pts):
            r = math.hypot(x, z)
            u, w = x / r, z / r
            tall = y1 - (3.5 if i % 2 else 0)
            k.pipe(skin, [(x, y0, z), (x + u * 0.8, mix(y0, tall, 0.6), z + w * 0.8), (x - u * 1.8, tall, z - w * 1.8)], [0.9, 0.75, 0.3], 4)
    prism(k, pane, [(x * 0.62, z * 0.62) for x, z in base], 392, 402, skin, 40)
    return k.node("ifc2", 12.0, 0.55, 8)


def icc():
    # The tallest, over the water: 484 m, a square with its corners notched, silver scales of glass that flare out like a
    # skirt at the foot and run on past the roof at the top.
    k = Kit()
    pane = mat("ic_glass", 0x9DB2BD, 0.12, 0.55)
    skin = mat("ic_skin", 0xC9D2D5, 0.3, 0.45)
    dark = mat("ic_dark", 0x5C6970, 0.5, 0.2)
    N, W = 25.6, 30.6
    half = lambda y: table([(0, 1.0), (120, 1.0), (300, 0.965), (440, 0.92), (484, 0.90)], y)[0]  # noqa: E731
    core = lambda y: [(x * half(y), z * half(y)) for x, z in ccw(oblong(-N, N, -N, N))]  # noqa: E731
    banded(k, dark, pane, core, 0, 470, 9.4, 0.2, 0.05, dark, 25)
    for t in range(4):
        c, s = round(math.cos(TAU * t / 4)), round(math.sin(TAU * t / 4))
        put = lambda out, along, y: (out * c - along * s, y, out * s + along * c)  # noqa: E731,B023
        ys = [0, 3, 7, 12, 18, 25] + [25 + i * 9.0 for i in range(1, 51)] + [484]
        flare = lambda y: 9.0 * max(0, 1 - y / 25) ** 2  # noqa: E731
        w = lambda y: 24.4 * half(y)  # noqa: E731
        o = lambda y: W * half(y) + flare(y)  # noqa: E731
        for a, b in zip(ys, ys[1:]):
            # A course of scales, each leaning out a little over the one below.
            k.poly(pane, put(o(a), -w(a), a), put(o(a), w(a), a), put(o(b) + 0.35, w(b), b), put(o(b) + 0.35, -w(b), b))
            k.poly(skin, put(o(b) + 0.35, -w(b), b), put(o(b) + 0.35, w(b), b), put(o(b), w(b), b), put(o(b), -w(b), b))
            for e in (-1, 1):
                k.poly(skin, put(o(a), e * w(a), a), put(o(b), e * w(b), b), put(N * half(b) * 0.98, e * w(b), b), put(N * half(a) * 0.98, e * w(a), a))
        k.poly(skin, put(o(484), -w(484), 484), put(o(484), w(484), 484), put(o(484) - 1, w(484), 470), put(o(484) - 1, -w(484), 470))
        for e in (-0.667, -0.333, 0, 0.333, 0.667, -1, 1):
            k.pipe(skin, [put(o(y) + 0.25, e * w(y), y) for y in (0, 3, 7, 12, 18, 25, 120, 240, 360, 484)], 0.28, 4, caps=False)
    return k.node("icc", 12.0, 0.55, 8)


def central_plaza():
    # Wan Chai's three-sided tower: gold and silver glass in upright stripes, a stepped crown, a glass pyramid and a mast.
    k = Kit()
    silver = mat("cp_silver", 0xB9BDB9, 0.25, 0.5)
    gold = mat("cp_gold", 0xB89455, 0.22, 0.6)
    grey = mat("cp_grey", 0x6F6A5E, 0.4, 0.3)
    stone = mat("cp_stone", 0xB8AD9C, 0.9)
    plan = ccw([(23.9, 27.3), (-24.2, 27.3), (-24.4, 22.3), (-27.3, 17.1), (-31.5, 14.6), (-7.8, -27.3), (-3.6, -24.8), (3.6, -24.8), (7.7, -27.2), (31.5, 14.5), (27.5, 17), (24.3, 22.3)])
    mid = (0.0, 7.0)
    at = lambda q: [(mid[0] + (x - mid[0]) * q, mid[1] + (z - mid[1]) * q) for x, z in plan]  # noqa: E731
    prism(k, stone, at(1.05), 0, 30)
    banded(k, gold, silver, plan, 30, 292, 7.2, 0.2, 0.1, grey, 25)
    for F, h in walls(plan):
        n = max(1, round(2 * h / 4.6))
        for i in range(n):
            k.box(gold if i % 2 else grey, (1.0, 262, 0.35), (mix(-h, h, (i + 0.5) / n), 30, 0.1), F)
    for q, y0, y1 in ((0.94, 292, 299), (0.84, 299, 305), (0.7, 305, 310)):
        banded(k, gold, silver, at(q), y0, y1, 3.5, 0.3, 0.2, grey)
    tri = at(0.58)
    k.grid(gold, [[(x, 310, z) for x, z in tri], [(mix(x, mid[0], 0.93), 340, mix(z, mid[1], 0.93)) for x, z in tri]], True, 25)
    k.pipe(silver, [(mid[0], 336, mid[1]), (mid[0], 356, mid[1]), (mid[0], 374, mid[1])], [1.3, 0.8, 0.25], 8)
    for y in (344, 350, 356, 362):
        k.turned(gold, [(1.9, y), (1.9, y + 1.4)], 10, (mid[0], 0, mid[1]))
    return k.node("central-plaza", 12.0, 0.55, 8)


def convention_centre():
    # The convention centre's hall in the harbour: a glass front under three great roofs of silver, each the wing of a bird
    # coming down to the water. ( +x out over the harbour. )
    k = Kit()
    roof = mat("cc_roof", 0xD5D9DA, 0.35, 0.35)
    under = mat("cc_under", 0xEDEBE4, 0.8)
    pane = glass(0x4E6E7C)
    stone = mat("cc_stone", 0xC5BDAE, 0.9)
    hall = ccw([(-68, -84), (-14, -86), (22, -82), (70, -69), (104, -54), (126, -44), (134, -32), (135, -16), (117, 7), (92, 22), (71, 47), (44, 67), (9, 82), (-28, 86), (-72, 82), (-104, 69), (-124, 51), (-136, -20)])
    banded(k, stone, pane, hall, 0, 22, 7.3, 0.2, 0.5, stone, 25)
    inner = [(x * 0.74 - 6, z * 0.6) for x, z in hall]
    prism(k, pane, inner, 22, 32, stone)

    def wing(x0, x1, wide0, wide1, y0, ridge, tip, thick=1.6):
        """A roof running from its back ( x0 ) to its beak ( x1 ): high along its middle, its two sides sweeping down and out, and turned up at the edge."""
        rows, low = [], []
        for i in range(15):
            t = i / 14
            x = mix(x0, x1, t)
            wide = mix(wide0, wide1, t ** 1.6) * (1 - 0.75 * max(0, (t - 0.72) / 0.28) ** 1.7)
            crest = y0 + (ridge - y0) * math.sin(math.pi * min(1, 0.25 + t * 0.72)) + tip * t ** 3
            row = []
            for j in range(17):
                s = 2 * j / 16 - 1
                drop = (abs(s) ** 1.5) * (crest - y0) * 0.95 - 3.6 * max(0, abs(s) - 0.7) / 0.3
                row.append((x - 16 * abs(s) ** 2, crest - drop, s * wide))
            rows.append(row)
            low.append([(a, b - thick, c) for a, b, c in row])
        k.grid(roof, rows, False, 40)
        k.grid(under, low, False, 40)
        for edge in ([r[0] for r in rows], [r[-1] for r in rows], rows[0], rows[-1]):
            k.grid(roof, [edge, [(a, b - thick, c) for a, b, c in edge]], False, 40)
        for i in range(1, 14, 2):
            k.pipe(roof, [(a, b + 0.15, c) for a, b, c in rows[i]], 0.35, 4, caps=False)

    wing(-128, 92, 70, 78, 27, 50, 0)
    wing(-60, 118, 52, 66, 23, 42, -4)
    wing(10, 142, 40, 58, 17, 32, -5)
    # The tall glass front under the beak.
    k.grid(pane, [[(110 + 14 * math.cos(a), y, 46 * math.sin(a) - 12) for a in (-1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4)] for y in (0, 21)], False, 40)
    return k.node("hk-convention-centre", 14.0, 0.5, 9)


def the_center():
    # A star of polished steel and glass, sixteen-sided, stepping in at its head to a mast.
    k = Kit()
    steel = mat("ce_steel", 0xC6CCCE, 0.25, 0.55)
    pane = glass(0x3F525C)
    star = ccw([(-27.8, -11.5), (-16.3, -16.4), (-11.8, -27.9), (0, -22.9), (12.1, -27.9), (16.6, -16.1), (27.9, -11.3), (23.3, 0), (27.9, 11.9), (16.3, 16.4), (11.8, 27.9), (0, 23.2), (-11.8, 27.7), (-16.5, 15.8), (-27.9, 11.2), (-23.3, 0)])
    at = lambda q: [(x * q, z * q) for x, z in star]  # noqa: E731
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(steel, [(math.cos(a) * 21, 0, math.sin(a) * 21), (math.cos(a) * 21, 16, math.sin(a) * 21)], 1.3, 10)
    prism(k, pane, at(0.6), 0, 15)
    k.poly(steel, *[(x, 15, z) for x, z in star])
    banded(k, steel, pane, star, 15, 272, 4.1, 0.46, 0.12, steel, 25)
    for x, z in [p for i, p in enumerate(star) if math.hypot(*p) > 26]:
        k.pipe(steel, [(x, 15, z), (x, 274, z)], 0.7, 6)
    for q, y0, y1 in ((0.86, 272, 281), (0.68, 281, 290), (0.46, 290, 298)):
        banded(k, steel, pane, at(q), y0, y1, 4.4, 0.4, 0.2, steel)
    k.pipe(steel, [(0, 296, 0), (0, 320, 0), (0, 346, 0)], [2.0, 1.1, 0.25], 8)
    for y in (300, 306, 312):
        k.turned(steel, [(3.4 - (y - 300) * 0.12, y), (3.4 - (y - 300) * 0.12, y + 1.6)], 10)
    return k.node("the-center", 12.0, 0.55, 8)


def jardine_house():
    # The building of a thousand portholes: fifty-two floors of round windows in pale panels.
    k = Kit()
    skin = mat("jh_skin", 0xD6D8D6, 0.45, 0.25)
    ring = mat("jh_ring", 0xB4B9BA, 0.35, 0.4)
    pane = glass(0x2F3E47)
    plan = ccw([(-15.8, -27.1), (15.8, -27.1), (17.8, -25.1), (17.8, 25.1), (15.8, 27.1), (-15.8, 27.1), (-17.8, 25.1), (-17.8, -25.1)])
    prism(k, pane, [(x * 0.84, z * 0.86) for x, z in plan], 0, 9)
    k.poly(skin, *[(x, 9, z) for x, z in plan])
    prism(k, skin, plan, 9, 176, ring)
    floors = 45
    for F, h in walls(plan):
        if h < 5:
            continue
        n = round(2 * h / 3.55)
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.box(skin, (0.9, 9.4, 0.9), (mix(-h, h, i / n), 0, -0.5), F)
            for j in range(floors):
                y = 9 + (j + 0.5) * 167 / floors
                k.poly(pane, *[F(s + math.cos(TAU * a / 8) * 1.22, y + math.sin(TAU * a / 8) * 1.22, 0.07) for a in range(8)])
        for j in range(0, floors + 1, 3):
            k.box(ring, (2 * h, 0.14, 0.1), (0, 9 + j * 167 / floors, 0), F)
    prism(k, ring, [(x * 0.8, z * 0.8) for x, z in plan], 176, 178.5)
    return k.node("jardine-house", 10.0, 0.6, 6)


def hopewell():
    # A round tower of sixty-odd floors, ribbed all the way up, its turning restaurant a dark band near the top.
    k = Kit()
    skin = mat("hw_skin", 0xE4DFD3, 0.7)
    pane = glass(0x45545C)
    R = 22.4
    plan = oval(R, R, 40)
    banded(k, skin, pane, plan, 0, 190, 3.9, 0.34, 0.25, skin, 60)
    for i in range(40):
        k.box(skin, (1.0, 190, 1.0), (0, 0, 0), around(TAU * (i + 0.5) / 40, R * 0.997))
    k.turned(skin, [(R + 0.5, 190), (R + 1.4, 192), (R + 1.4, 194)], 40, angle=60)
    k.turned(pane, [(R + 0.9, 194), (R + 0.9, 199)], 40, angle=60)
    k.turned(skin, [(R + 1.4, 199), (R + 1.4, 201.5), (R - 3, 201.5), (R - 3, 208), (R - 4, 208.5), (0, 208.6)], 40, angle=40)
    k.pipe(skin, [(0, 208, 0), (0, 216, 0)], 0.5, 6, 0.2)
    return k.node("hopewell-centre", 10.0, 0.55, 8)


def lippo_centre():
    # Two eight-sided towers of dark mirror glass with bays hugging their sides three times on the way up, like koalas on a tree.
    # ( +x along heading 38: the towers stand either side, corner to corner. )
    k = Kit()
    pane = mat("li_glass", 0x55707F, 0.1, 0.6)
    line = mat("li_line", 0x9FB0B7, 0.3, 0.5)
    dark = mat("li_dark", 0x3B444A, 0.5, 0.2)
    stone = mat("li_stone", 0xB9B4AA, 0.9)
    oct_ = lambda a, c: [(a, -c), (a, c), (c, a), (-c, a), (-a, c), (-a, -c), (-c, -a), (c, -a)]  # noqa: E731
    prism(k, stone, ccw([(-22, -45), (24, -45), (25, 7), (20, 13), (20, 46), (-24, 45), (-25, 15), (-14, 4), (-14, -5), (-25, -17)]), 0, 13)
    for cx, cz, h, turn in ((TOWERS[0][0], TOWERS[0][1], 186, 46.5), (TOWERS[1][0], TOWERS[1][1], 172, 48.5)):
        a0 = math.radians(turn)
        core = turned_plan(oct_(16.5, 7.5), a0, 1, (cx, cz))
        banded(k, line, pane, ccw(core), 13, h - 6, 4.0, 0.09, 0.04, line, 25)
        prism(k, dark, ccw(turned_plan(oct_(11, 5), a0, 1, (cx, cz))), h - 6, h)
        # The bays: on each of four sides a C of glass standing three and a half metres out, turning a quarter at each stage.
        bands = [(26, 62), (70, 108), (116, h - 16)]
        for j, (y0, y1) in enumerate(bands):
            for i in range(8):
                if (i + j) % 2:
                    continue
                a = a0 + TAU * i / 8
                w = 7.4 if i % 2 == 0 else 6.2
                r = 16.5 if i % 2 == 0 else 16.9
                block = ccw([(cx + math.cos(a) * u - math.sin(a) * v, cz + math.sin(a) * u + math.cos(a) * v) for u, v in ((r - 1, -w), (r + 3.4, -w), (r + 3.4, w), (r - 1, w))])
                k.poly(line, *[(x, y0, z) for x, z in block])
                banded(k, line, pane, block, y0, y1, 4.0, 0.09, 0.04, line, 25)
    return k.node("lippo-centre", 10.0, 0.5, 9)


# (Lippo's two, from the middle of the pair in its own axes: heading 38, by the map's two outlines.)
def _own(lat, lon, lat0, lon0, h):
    e, n = (lon - lon0) * 111195 * math.cos(math.radians(lat0)), (lat - lat0) * 111195
    s, c = math.sin(math.radians(h)), math.cos(math.radians(h))
    return (e * s + n * c, e * c - n * s)


TOWERS = [_own(22.279487, 114.163316, 22.279345, 114.1635, 38), _own(22.279203, 114.163685, 22.279345, 114.1635, 38)]


def hsbc():
    # The bank hung from its own bones: three slabs of different heights one behind the other, slung on pairs of steel masts
    # by five tiers of great coat-hangers, open right through at the ground. ( +x toward the square and the harbour. )
    k = Kit()
    steel = mat("hs_steel", 0x9BA2A5, 0.4, 0.35)
    pale = mat("hs_pale", 0xC3C8C9, 0.4, 0.3)
    pane = glass(0x4F626C)
    dark = mat("hs_dark", 0x4B5256, 0.6, 0.2)
    tiers = [40, 74, 105, 133, 157, 179]
    bays = [(11.2, 27.5, 126), (-11.4, 11.2, 176), (-27.5, -11.4, 150)]
    Z = 26.0
    for x0, x1, top in bays:
        plan = ccw(oblong(x0, x1, -Z, Z))
        k.poly(dark, *[(x, 12, z) for x, z in plan])
        banded(k, pale, pane, plan, 12, top, 3.95, 0.3, 0.12, dark, 25)
    for x, top in ((28.3, 130), (11.4, 179), (-11.6, 179), (-28.3, 154)):
        # Its masts, in pairs of tubes tied like ladders.
        for z in (-17.5, 17.5):
            for a in (-2.4, 2.4):
                k.pipe(steel, [(x, 0, z + a), (x, top, z + a)], 0.75, 8)
            y = 6
            while y < top:
                k.box(steel, (1.0, 0.8, 4.8), (x, y, z))
                y += 7.8
        if abs(x) < 20:
            continue
        for y in tiers:
            if y > top:
                break
            # The hangers: from each mast's head arms go down and out, two to a side, and a rod from their ends.
            for z in (-17.5, 17.5):
                for s in (-1, 1):
                    end = z + s * (15.5 if s * z > 0 else 15.1)
                    k.pipe(steel, [(x, y, z + s * 2.4), (x, y - 8.5, end)], 0.8, 6)
                    k.pipe(steel, [(x, y - 8.5, z + s * 2.4), (x, y - 8.5, end)], 0.55, 6)
                    k.pipe(steel, [(x, y - 8.5, end), (x, max(12, y - 36), end)], 0.35, 5, caps=False)
            k.pipe(steel, [(x, y - 8.5, -1.8), (x, y - 8.5, 1.8)], 0.5, 5)
    # The stairs' and lifts' towers at each end, the cranes on the roof.
    for s in (-1, 1):
        for x, top in ((19, 130), (0, 178), (-19, 154)):
            k.box(pale, (9.5, top, 6.6), (x, 0, s * 29.6))
            for y in range(8, int(top), 8):
                k.box(steel, (9.8, 0.5, 6.9), (x, y, s * 29.6))
    for z in (-14, 14):
        k.pipe(steel, [(0, 176, z), (6, 184, z), (13, 181, z)], 0.6, 6)
    k.box(dark, (18, 5, 20), (0, 176, 0))
    k.box(mat("hs_floor", 0xB5B2AA, 0.9), (57, 0.3, 66), (0, 0, 0))
    return k.node("hsbc-building", 10.0, 0.48, 10)


def clock_tower():
    # What's left of the old railway station by the ferry: red brick and granite, four clocks, a little eight-sided lantern and dome.
    k = Kit()
    brick = mat("ct_brick", 0x9A4F3C, 0.9)
    stone = mat("ct_stone", 0xD3CBBB, 0.9)
    face = mat("ct_face", 0xF1EEE4, 0.6)
    dark = mat("ct_dark", 0x2D2A28, 0.7)
    A = 3.6
    k.box(stone, (8.8, 2.2, 8.8), (0, 0, 0))
    k.box(brick, (2 * A, 27, 2 * A), (0, 2.2, 0))
    for i in range(4):
        F = around(TAU * i / 4, A)
        for s in (-1, 1):
            for j in range(18):
                k.box(stone, (1.25 if j % 2 else 0.85, 0.75, 0.5), (s * (A - (0.55 if j % 2 else 0.4)), 2.2 + j * 1.5, 0.0), F)
        for y in (5, 11, 17):
            k.arch(stone, Frame(F(0, 0, 0.3), (F(1, 0, 0)[0] - F(0, 0, 0)[0], F(1, 0, 0)[2] - F(0, 0, 0)[2]), (F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2])), -1.1, 1.1, y, y + 4.2, 0, 0.6, y + 2.8, y + 0.6, 0.35, 6, (0.2, 0.12), dark)
        k.box(stone, (2 * A + 1.0, 0.7, 0.9), (0, 21.6, 0), F)
        k.poly(stone, *[F(math.cos(TAU * a / 24) * 2.1, 25.5 + math.sin(TAU * a / 24) * 2.1, 0.16) for a in range(24)])
        k.poly(face, *[F(math.cos(TAU * a / 24) * 1.75, 25.5 + math.sin(TAU * a / 24) * 1.75, 0.24) for a in range(24)])
        k.box(dark, (0.16, 1.35, 0.05), (0, 25.5, 0.28), F)
        k.box(dark, (0.95, 0.16, 0.05), (0.42, 25.45, 0.28), F)
        k.cornice(stone, F, -A - 0.9, A + 0.9, [(0, 28.8), (0.5, 29.2), (0.9, 29.9), (0.9, 30.4), (0, 30.4)], False)
    k.box(stone, (8.6, 0.5, 8.6), (0, 30.0, 0))
    for r, y0, y1 in ((2.9, 30.5, 36.5),):
        for i in range(8):
            F = around(TAU * i / 8, r * 0.924)
            k.arch(stone, F, -r * 0.4, r * 0.4, y0, y1, 0, 0.62, y0 + 3.7, y0 + 0.8, 0.5, 6, (0.18, 0.12), dark)
            a = TAU * (i + 0.5) / 8
            k.pipe(stone, [(math.cos(a) * (r + 0.35), y0, math.sin(a) * (r + 0.35)), (math.cos(a) * (r + 0.35), y1 - 0.6, math.sin(a) * (r + 0.35))], 0.26, 6)
    k.turned(stone, [(3.2, 36.3), (3.7, 36.8), (3.7, 37.2), (2.7, 37.3)], 16)
    dome(k, stone, 2.7, (0, 37.2, 0), 1.1, 20)
    k.turned(stone, [(0.7, 40), (0.7, 41.2), (0.2, 41.8)], 8)
    k.pipe(dark, [(0, 41.5, 0), (0, 47, 0)], 0.09, 5, 0.04)
    return k.node("tst-clock-tower", 4.0, 0.5, 14)


def cultural_centre():
    # The concert halls on the point: no windows, pale pink tiles, one great roof that sweeps down between two peaks like a
    # ski jump, over a walk of leaning buttresses.
    k = Kit()
    tile = mat("cu_tile", 0xD9B9A2, 0.75)
    seam = mat("cu_seam", 0xC4A28B, 0.8)
    dark = mat("cu_dark", 0x4A423D, 0.8)
    ring = [(46.2, -57.3), (62, -32.9), (62.1, 56.7), (20, 57.3), (3.9, 16.3), (-2.5, 5.2), (-13.8, -5.6), (-30.8, -14.8), (-62.1, -24.9), (-60.7, -56.9)]
    # ( Its two ends high: the far -x end, the big hall's, and the +z end; low at the corner between, by ( 46, -40 ). )
    def high(x, z):
        a = max(0.0, min(1.0, (46 - x) / 108))
        b = max(0.0, min(1.0, (z + 40) / 97))
        return 17 + 32 * a ** 1.8 + 27 * b ** 1.8
    pts = cut(ccw(ring), 7)
    k.grid(tile, [[(x, 7, z) for x, z in pts], [(x, high(x, z), z) for x, z in pts]], True, 25)
    for f in (0.3, 0.55, 0.8):
        o = out_of(pts, 0.12)
        k.grid(seam, [[(x, mix(7, high(x, z), f) + d, z) for x, z in o] for d in (0, 0.35)], True, 25)
    # The roof, in strips from the outer walls to the inner ones.
    outer = [(-60.7, -56.9), (-30, -57.1), (0, -57.2), (25, -57.3), (46.2, -57.3), (54, -45), (62, -32.9), (62, -5), (62, 25), (62.1, 56.7)]
    inner = [(-62.1, -24.9), (-46, -20), (-30.8, -14.8), (-21.7, -10.7), (-13.8, -5.6), (-7.6, -0.2), (-2.5, 5.2), (3.9, 16.3), (12, 37), (20, 57.3)]
    rows = [[(mix(a[0], b[0], j / 6), high(mix(a[0], b[0], j / 6), mix(a[1], b[1], j / 6)), mix(a[1], b[1], j / 6)) for j in range(7)] for a, b in zip(outer, inner)]
    k.grid(tile, rows, False, 40)
    prism(k, dark, out_of(ccw(ring), -4), 0, 7, False)
    k.poly(tile, *[(x, 7, z) for x, z in ccw(ring)])
    for x, z in cut(ccw(ring), 8.5):
        r = math.hypot(x, z) or 1
        k.pipe(tile, [(x + x / r * 5.5, 0, z + z / r * 5.5), (x, 13, z)], 0.85, 4, caps=False)
    return k.node("hk-cultural-centre", 10.0, 0.5, 10)


def wheel():
    # The white wheel on the harbour front, sixty metres high, forty-two cabins.
    k = Kit()
    white, cab, pane = mat("hw_white", 0xF4F5F4, 0.45, 0.1), mat("hw_cab", 0xE9EDEE, 0.4, 0.1), glass(0x3F6072)
    c, r = 32.0, 26.5
    for s in (-1, 1):
        for z in (-12, 12):
            k.pipe(white, [(s * 7.5, 1.2, z), (s * 2.2, c, 0)], 0.75, 8, 0.5)
        rim = [(s * 1.5, c + math.cos(TAU * i / 84) * r, math.sin(TAU * i / 84) * r) for i in range(85)]
        k.pipe(white, rim, 0.28, 5, caps=False)
        for i in range(42):
            t = TAU * i / 42
            k.pipe(white, [(s * 1.2, c, 0), (s * 1.5, c + math.cos(t) * r, math.sin(t) * r)], 0.055, 3, caps=False)
    k.pipe(white, [(-3.2, c, 0), (3.2, c, 0)], 1.1, 14)
    for i in range(42):
        t = TAU * i / 42
        k.pipe(white, [(-1.5, c + math.cos(t) * r, math.sin(t) * r), (1.5, c + math.cos(t) * r, math.sin(t) * r)], 0.12, 4, caps=False)
        y, z = c + math.cos(t) * (r + 1.7), math.sin(t) * (r + 1.7)
        k.ball(cab, 1.0, (0, y - 0.35, z), (1.05, 0.75, 0.95), 8, 6)
        k.ball(pane, 1.0, (0, y + 0.1, z), (1.0, 0.95, 0.9), 8, 6)
        k.box(cab, (1.3, 0.25, 1.2), (0, y + 0.85, z))
    k.box(mat("hw_deck", 0xB9B4A9, 0.9), (22, 1.2, 32), (0, 0, 0))
    k.box(white, (6, 3.4, 5), (8, 1.2, 0))
    return k.node("hk-wheel", 6.0, 0.55, 8)


def peak_tower():
    # The lookout on the Peak: a bowl of silver held up over the gap in the hills on two stone legs. ( Its length along z. )
    k = Kit()
    silver = mat("pt_silver", 0xCBD0D2, 0.35, 0.35)
    rail = mat("pt_rail", 0x8FA3AB, 0.25, 0.3)
    stone = mat("pt_stone", 0xC9BFAE, 0.9)
    pane = glass(0x466070)
    banded(k, stone, pane, ccw(oblong(-13, 13, -21, 21)), 0, 14, 4.6, 0.36, 0.4, stone)
    for s in (-1, 1):
        k.box(stone, (22, 12, 7), (0, 12, s * 12))
    k.box(pane, (18, 11, 17), (0, 13, 0))
    rows, lip = [], []
    n = 21
    for i in range(n):
        z = mix(-34, 34, i / (n - 1))
        u = z / 34
        low, top = 21.5 + 10.5 * abs(u) ** 2.2, 33.5 + 2.2 * u * u
        half = 13.8 * math.sqrt(max(0.02, 1 - (abs(u) ** 6) * 0.45))
        rows.append([(x * half, mix(low, top, abs(x) ** 2.4), z) for x in (-1, -0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86, 1)])
        lip.append((half, top))
    k.grid(silver, rows, False, 50)
    for e in (0, -1):
        k.poly(silver, *rows[e])
    zs = [mix(-34, 34, i / (n - 1)) for i in range(n)]
    k.grid(stone, [[(-h, t - 0.4, z) for (h, t), z in zip(lip, zs)], [(h, t - 0.4, z) for (h, t), z in zip(lip, zs)]], False, 40)
    for s in (-1, 1):
        k.grid(rail, [[(s * h, t - 0.4, z) for (h, t), z in zip(lip, zs)], [(s * h, t + 1.1, z) for (h, t), z in zip(lip, zs)]], False, 40)
        for f in (0.35, 0.62):
            k.pipe(pane, [(s * (h * (0.86 + 0.13 * f) + 0.1), mix(21.5 + 10.5 * abs(z / 34) ** 2.2, t, f * 0.9), z) for (h, t), z in zip(lip, zs)][4:-4], 0.5, 4, caps=False)
    k.box(silver, (9, 3.4, 12), (0, 33.2, 0))
    return k.node("peak-tower", 6.0, 0.48, 12)


def old_court():
    # The old court of law on Statue Square: two floors of granite columns all round, a pediment on the garden's side, a
    # dome with a little lantern. ( Its length along x; its front to +z... the square. )
    k = Kit()
    stone = mat("oc_stone", 0xCFC8B8, 0.9)
    trim = mat("oc_trim", 0xBDB5A4, 0.9)
    dark = mat("oc_dark", 0x35332F, 0.7)
    roof = mat("oc_roof", 0x7E5A4A, 0.85)
    cap = mat("oc_dome", 0x9AA39F, 0.5, 0.2)
    A, B = 34.6, 18.6
    k.box(stone, (2 * A - 7, 15.5, 2 * B - 7), (0, 0, 0))
    k.box(trim, (2 * A + 2, 0.9, 2 * B + 2), (0, 0, 0))
    for (x, z, ax, az, half) in ((0, B, 0, 1, A), (0, -B, 0, -1, A), (A, 0, 1, 0, B), (-A, 0, -1, 0, B)):
        F = Frame((x, 0, z), (-az, ax), (ax, az))
        n = round(2 * half / 4.3)
        for i in range(n + 1):
            s = mix(-half + 0.8, half - 0.8, i / n)
            k.box(stone, (1.5, 6.4, 1.5), (s, 0.9, -0.8), F)
            k.column(stone, F, s, -0.8, 8.0, 14.6, 0.55, 8)
            if i < n:
                m = mix(-half + 0.8, half - 0.8, (i + 0.5) / n)
                k.arch(stone, F, m - 1.5, m + 1.5, 0.9, 7.3, m, 1.25, 4.6, None, 0.8, 7, (0.2, 0.1))
                k.box(dark, (1.7, 4.0, 0.1), (m, 1.2, -3.4), F)
                k.box(dark, (1.7, 4.4, 0.1), (m, 8.8, -3.4), F)
                k.box(trim, (2.9, 0.9, 0.25), (m, 8.0, -0.6), F)
        k.box(trim, (2 * half + 0.6, 0.8, 3.8), (0, 7.2, -1.6), F)
        k.box(stone, (2 * half + 0.4, 1.5, 3.8), (0, 14.6, -1.6), F)
        k.cornice(trim, F, -half - 0.8, half + 0.8, [(0.2, 15.6), (0.9, 16.1), (0.9, 16.6), (0.2, 16.6)], False)
        k.box(stone, (2 * half - 1, 1.1, 0.4), (0, 16.5, -0.9), F)
    k.poly(trim, (-A, 16.5, -B), (A, 16.5, -B), (A, 16.5, B), (-A, 16.5, B))
    for s in (-1, 1):
        k.grid(roof, [[(s * 11, 16.6, -14), (s * 31, 16.6, -14), (s * 31, 16.6, 14), (s * 11, 16.6, 14)], [(s * 14, 21, 0), (s * 28, 21, 0), (s * 28, 21, 0), (s * 14, 21, 0)]], True, 25)
    for s in (-1, 1):
        F = Frame((0, 0, s * (B + 0.8)), (-s, 0), (0, s))
        for y in (0,):
            for q in (-7.2, -2.6, 2.6, 7.2):
                k.column(stone, F, q, 0.3, 8.0, 14.6, 0.6, 10)
                k.box(stone, (1.6, 7.1, 1.6), (q, 0.9, 0.3), F)
        k.box(stone, (17.4, 1.9, 1.8), (0, 14.6, 0.2), F)
        k.poly(stone, F(-9, 16.5, 1.1), F(9, 16.5, 1.1), F(0, 20.6, 1.1))
        for t in (-1, 1):
            k.poly(trim, F(t * 9.4, 16.5, 1.6), F(0, 21, 1.6), F(0, 21, -6), F(t * 9.4, 16.5, -6))
            k.poly(trim, F(t * 9.4, 16.5, 1.6), F(0, 21, 1.6), F(0, 20.4, 1.6), F(t * 8.4, 16.5, 1.6))
        k.pipe(stone, [F(0, 20.8, 0.6), F(0, 24.2, 0.6)], [0.55, 0.3], 7)
        k.ball(stone, 0.42, F(0, 24.6, 0.6))
    k.box(stone, (18, 4.0, 18), (0, 16.5, 0))
    k.turned(stone, [(8.4, 20.5), (8.4, 21.3), (7.6, 21.5), (7.6, 26.0), (8.2, 26.4), (8.2, 27.0)], 32)
    for i in range(16):
        F = around(TAU * i / 16, 7.6)
        k.box(dark, (1.2, 2.9, 0.15), (0, 22.2, 0), F)
        k.box(stone, (0.5, 4.4, 0.5), (1.5, 21.5, 0), F)
    dome(k, cap, 7.7, (0, 27, 0), 0.92, 32)
    k.turned(stone, [(1.5, 33.6), (1.5, 36.2), (1.8, 36.5), (0.4, 37.8)], 10)
    k.pipe(trim, [(0, 37.6, 0), (0, 41, 0)], 0.1, 5)
    return k.node("old-supreme-court", 6.0, 0.48, 12)


def space_museum():
    # Half an egg by the water: a white shell of small tiles, a low wing of halls beside it.
    k = Kit()
    shell = mat("sm_shell", 0xE3E1DA, 0.6)
    seam = mat("sm_seam", 0xCBC8BF, 0.7)
    stone = mat("sm_stone", 0xC9C2B4, 0.9)
    pane = glass(0x45555E)
    prof = lambda t: (19.5 * math.cos(t * math.pi / 2) ** 0.78, 0.6 + 21.0 * math.sin(t * math.pi / 2))  # noqa: E731
    k.turned(shell, [(19.7, 0)] + [prof(i / 14) for i in range(15)], 48, angle=60)
    for i in range(1, 11):
        r, y = prof(i / 13)
        k.turned(seam, [(r + 0.05, y), (r + 0.02, y + 0.18)], 48)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(seam, [(math.cos(a) * (prof(j / 10)[0] + 0.02), prof(j / 10)[1], math.sin(a) * (prof(j / 10)[0] + 0.02)) for j in range(9)], 0.1, 3, caps=False)
    k.turned(stone, [(22.5, 0), (22.5, 1.0), (19.5, 1.1)], 40)
    return k.node("hk-space-museum", 6.0, 0.5, 12)


BUILD = {
    "bank-of-china": bank_of_china, "ifc2": ifc2, "icc": icc, "central-plaza": central_plaza, "hk-convention-centre": convention_centre, "the-center": the_center,
    "jardine-house": jardine_house, "hopewell-centre": hopewell, "lippo-centre": lippo_centre, "hsbc-building": hsbc, "tst-clock-tower": clock_tower,
    "hk-cultural-centre": cultural_centre, "hk-wheel": wheel, "peak-tower": peak_tower, "old-supreme-court": old_court, "hk-space-museum": space_museum,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

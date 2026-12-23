"""Dubai's best-known buildings for City Drive, one file each, which stand wherever a place is built round them from the
open map (src/drive-app/city/icon-places.js says where, and which mapped buildings each takes the place of).

    ~/bl/bin/python scripts/blender/dubai.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading icon-places.js gives it, +z to
the right of that), its known height, and what it's known to look like.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix, table  # noqa: E402
from towers import banded, ccw, cut, dome, fins, out_of, oval, prism, rounded, turned_plan, walls  # noqa: E402
from vancouver import glass, oblong  # noqa: E402

SAND = 0xD9C3A0


def burj_khalifa():
    # Eight hundred and twenty-eight metres: three wings round a core, each stepping back in its turn as the tower winds
    # up, all of it steel fins and silver glass; dark bands where its machines are; then the spire.
    k = Kit()
    pane = mat("bk_glass", 0xA3B6C2, 0.16, 0.45)
    steel = mat("bk_steel", 0xC3CBD0, 0.32, 0.55)
    dark = mat("bk_dark", 0x59636B, 0.5, 0.3)
    foot = mat("bk_foot", 0xC9BFAE, 0.8)
    lengths = [58, 53, 48.5, 44, 39.5, 35, 30.5, 26, 21, 15.5]
    steps = 9

    def nose(long, wide, a):
        """A wing's outline: from the core out to a round nose."""
        pts = [(0, -wide / 2)] + [(long - wide * 0.42 + math.cos(t) * wide * 0.42, math.sin(t) * wide / 2) for t in (-1.5708, -1.0, -0.5, 0, 0.5, 1.0, 1.5708)] + [(0, wide / 2)]
        return ccw(turned_plan(pts, a))

    ways = [math.pi, math.pi / 3, -math.pi / 3]
    for w, a in enumerate(ways):
        y = 0.0
        for j in range(steps):
            top = 96 + (3 * j + w) * 18.6
            long = lengths[j]
            for wide, less, high in ((mix(25, 15, j / steps), 0, 0), (mix(14, 9, j / steps), -4.6, 9)):
                plan = nose(long - less, wide, a)
                y1 = top + high
                k.grid(pane, [[(x, y, z) for x, z in plan], [(x, y1, z) for x, z in plan]], True, 40)
                k.poly(steel, *[(x, y1, z) for x, z in plan])
                fins(k, steel, plan, y, y1, 2.6, 0.32, 0.55)
                n = max(1, round((y1 - y) / 11))
                for i in range(1, n + 1):
                    b = mix(y, y1, i / n)
                    o = out_of(plan, 0.42)
                    m = dark if i == n - 1 and j % 2 else steel
                    h = 5.5 if m is dark else 0.8
                    k.grid(m, [[(x, b - h, z) for x, z in o], [(x, b, z) for x, z in o]], True, 40)
            y = top - 0.5
    # The core, on up past the last wing, and the spire in its sleeves.
    for r, y0, y1 in ((13, 300, 590), (10.5, 590, 612), (8.0, 612, 640), (6.0, 640, 672), (4.6, 672, 706), (3.3, 706, 742), (2.2, 742, 778), (1.3, 778, 806)):
        k.turned(pane if y1 < 700 else steel, [(r, y0), (r, y1), (r * 0.7, y1 + 3)], 12)
        for i in range(12):
            F = around(TAU * i / 12, r)
            k.box(steel, (0.34, y1 - y0, 0.5), (0, y0, 0.2), F)
        for y in (y1 - 1.2, (y0 + y1) / 2):
            k.turned(steel, [(r + 0.5, y), (r + 0.5, y + 1.2), (r, y + 1.2)], 12)
    k.pipe(steel, [(0, 806, 0), (0, 828, 0)], 0.9, 6, 0.2)
    # The low wings at its foot, and the three glass entrances.
    for a in ways:
        plan = nose(66, 34, a)
        banded(k, foot, pane, plan, 0, 9.5, 4.7, 0.3, 0.3, foot, 40, 1.0)
    for a in (0, 2 * math.pi / 3, -2 * math.pi / 3):
        c, s = math.cos(a), math.sin(a)
        k.turned(pane, [(11, 0), (11, 8), (9, 9.5), (0, 10.5)], 18, (c * 30, 0, s * 30))
        k.turned(steel, [(11.6, 7.4), (11.6, 8.4), (10.8, 8.8)], 18, (c * 30, 0, s * 30))
    return k.node("burj-khalifa", 14.0, 0.5, 8)


def burj_al_arab():
    # The sail: a mast at the back ( -x, over the sea ), two wings opening from it in a V, and between them a bowed wall of
    # white cloth in twelve panels; crossed steel up each side, a disc to land on near the top.
    k = Kit()
    white = mat("ba_white", 0xF3F4F2, 0.5, 0.05)
    cloth = mat("ba_cloth", 0xF0EEE6, 0.75)
    pane = glass(0x3F6F8C)
    band = mat("ba_band", 0xDDE4E6, 0.4, 0.2)
    stone = mat("ba_stone", 0xD8CDB8, 0.9)
    prof = [(0, 1.0), (30, 1.02), (70, 1.0), (110, 0.93), (150, 0.82), (190, 0.64), (225, 0.43), (255, 0.22), (275, 0.09), (285, 0.05)]
    reach = lambda y: table(prof, y)[0]  # noqa: E731
    X0, END, HALF = -52.0, 41.0, 38.8

    def tip(y, s, o=0.0):
        q = reach(y)
        return (X0 + (END - X0) * q + o, s * (HALF * q + 1.6))

    ys = [6 + i * 9.0 for i in range(31)]
    for s in (-1, 1):
        # A wing: its outer wall of dark glass in white bands, and its inner one to the atrium behind the cloth.
        for y0, y1 in zip(ys, ys[1:]):
            for a, b, m, d in ((y0, y0 + 1.6, white, 0.5), (y0 + 1.6, y0 + 4.5, pane, 0), (y0 + 4.5, y0 + 5.7, band, 0.3), (y0 + 5.7, y1, pane, 0)):
                p, q = tip(a, s), tip(b, s)
                k.poly(m, (X0, a, s * (3 + d)), (p[0], a, p[1] + s * d), (q[0], b, q[1] + s * d), (X0, b, s * (3 + d)))
                if d:
                    k.poly(m, (X0, a, s * 3), (p[0], a, p[1]), (p[0], a, p[1] + s * d), (X0, a, s * (3 + d)))
                    k.poly(m, (X0, b, s * 3), (q[0], b, q[1]), (q[0], b, q[1] + s * d), (X0, b, s * (3 + d)))
        # The great curved leg down its edge, a box of white steel, and the bow braces that cross to the mast.
        leg = [(tip(y, s, 2.2)[0], y, tip(y, s)[1] + s * 1.2) for y in [0, 20, 45, 70, 95, 120, 145, 170, 195, 215, 235, 255, 270, 285]]
        k.pipe(white, leg, [3.6] * 8 + [3.2, 2.8, 2.4, 2.0, 1.6, 1.2], 8)
        for a, b in ((8, 96), (96, 178), (178, 250)):
            for t0, t1, u0, u1 in ((0.98, 0.0, a, b), (0.0, 0.98, a, b)):
                pts = []
                for i in range(7):
                    t = i / 6
                    y = mix(u0, u1, t)
                    q = tip(y, s)
                    f = mix(t0, t1, t)
                    pts.append((mix(X0, q[0], f), y, mix(s * 3, q[1], f) + s * (2.0 + 2.2 * math.sin(math.pi * t))))
                k.pipe(white, pts, 1.25, 6)
            q = tip(b, s)
            k.pipe(white, [(X0, b, s * 3.6), (q[0], b, q[1] + s * 1.0)], 1.1, 6)
    # The cloth: bowed out between the legs and toward the shore, in panels, each with its own belly.
    n, m = 12, 14
    for i in range(n):
        y0, y1 = 12 + i * 19.6, 12 + (i + 1) * 19.6
        rows = []
        for r in range(4):
            t = r / 3
            y = mix(y0, y1, t)
            q = tip(y, 1)
            belly = 14.5 * reach(y) + 1.3 * math.sin(math.pi * t)
            rows.append([(q[0] + belly * (1 - (2 * j / m - 1) ** 2), y, mix(-q[1], q[1], j / m)) for j in range(m + 1)])
        k.grid(cloth, rows, False, 25)
        q = tip(y1, 1)
        k.pipe(white, [(q[0] + 14.5 * reach(y1) * (1 - (2 * j / m - 1) ** 2) + 0.3, y1, mix(-q[1], q[1], j / m)) for j in range(m + 1)], 0.5, 4, caps=False)
    # The lobby's glass under it.
    q = tip(6, 1)
    k.grid(pane, [[(q[0] + 14.5 * (1 - (2 * j / m - 1) ** 2), y, mix(-q[1], q[1], j / m)) for j in range(m + 1)] for y in (0, 12)], False, 25)
    # The mast, the restaurant across its head, the disc.
    k.box(white, (9, 262, 7), (X0 - 2.5, 0, 0))
    k.pipe(white, [(X0 - 4, 255, 0), (X0 - 4, 300, 0), (X0 - 4, 321, 0)], [2.6, 1.8, 0.4], 10)
    k.pipe(white, [(X0 + 8, 262, 0), (X0 - 4, 296, 0)], 1.0, 6)
    for a, b, m2 in ((196, 198.5, white), (198.5, 203, pane), (203, 205.6, white)):
        g_ = 0.0 if m2 is pane else 0.8
        prism(k, m2, ccw([(x + X0 - 9, z) for x, z in rounded(9 + g_, 27 + g_, 5)]), a, b, white)
    for sy in (-1, 1):
        k.pipe(white, [(X0 - 6, 186, sy * 3), (X0 - 9, 196, sy * 18)], 1.0, 6)
    q = tip(212, 1)
    k.turned(white, [(2, 206.5), (11.5, 210.5), (12.3, 211), (12.3, 212), (0, 212.05)], 28, (q[0] + 9, 0, 0))
    k.turned(mat("ba_deck", 0x4C7A5C, 0.9), [(11.2, 212.12), (0, 212.14)], 28, (q[0] + 9, 0, 0))
    k.turned(white, [(8.2, 212.2), (7.6, 212.2)], 28, (q[0] + 9, 0, 0))
    for sy in (-1, 1):
        k.pipe(white, [(q[0] - 1, 196, sy * 4), (q[0] + 9, 208, sy * 6)], 0.8, 6)
    # Its island's edge: a low triangle of stone and its steps.
    base = ccw([(-62, 0), (-50, -14), (44, -50), (62, -30), (66, 0), (62, 30), (44, 50), (-50, 14)])
    prism(k, stone, base, 0, 2.2)
    prism(k, white, ccw([(-60, 0), (-50, -9), (38, -43), (50, -26), (56, 0), (50, 26), (38, 43), (-50, 9)]), 2.2, 6.2)
    return k.node("burj-al-arab", 12.0, 0.52, 10)


def emirates_towers():
    # Two three-sided towers a street apart, the office's 355 m and the hotel's 309: silver skin ruled by dark strips, one
    # edge of each a curve of blue glass, the top cut to a leaning peak with a needle. ( x east, z south. )
    k = Kit()
    skin = mat("et_skin", 0xC9CED1, 0.35, 0.45)
    pane = glass(0x3E5868)
    blue = glass(0x5C8AA6)
    stone = mat("et_stone", 0xC7B79C, 0.9)

    def one(cx, cz, turn, r, roof, peak, tip):
        """A tower: r from its middle to a corner; its walls to `roof`, then the crest up to `peak` at one corner."""
        tri = [(math.cos(turn + TAU * i / 3) * r, math.sin(turn + TAU * i / 3) * r) for i in range(3)]
        # (Each corner cut a little.)
        plan = []
        for i in range(3):
            p, a, b = tri[i], tri[i - 1], tri[(i + 1) % 3]
            for q in (a, b):
                plan.append((mix(p[0], q[0], 0.06), mix(p[1], q[1], 0.06)))
        plan = ccw([(cx + x, cz + z) for x, z in plan])
        banded(k, skin, pane, plan, 9, roof, 7.2, 0.44, 0.2, skin)
        for F, h in walls(plan):
            if h > 6:
                for s in (-0.72, 0.72):
                    k.box(skin, (2.0, roof - 9, 0.9), (h * s, 9, 0.2), F)
                # (A round-fronted bay of glass up the middle of each face.)
                k.grid(blue, [[F(h * 0.2 * math.sin(t), y, 1.6 * math.cos(t)) for t in (-1.571, -1.05, -0.52, 0, 0.52, 1.05, 1.571)] for y in (9, roof - 26)], False, 60)
        # Its crest: the walls run on, sloping down from the peak's corner.
        far = tri[0]
        L = [(x, z, roof + (peak - roof) * max(0, ((x - cx) * far[0] + (z - cz) * far[1]) / (r * r) * 0.667 + 0.333)) for x, z in plan]
        k.grid(skin, [[(x, roof, z) for x, z, _ in L], [(x, y, z) for x, z, y in L]], True, 25)
        k.poly(blue, *[(x, y - 0.6, z) for x, z, y in L])
        k.pipe(skin, [(cx + far[0] * 0.8, peak - 8, cz + far[1] * 0.8), (cx + far[0] * 0.8, tip, cz + far[1] * 0.8)], 0.9, 6, 0.2)
        k.turned(stone, [(r * 0.86, 0), (r * 0.86, 8.4), (r * 0.8, 9.2), (0, 9.4)], 24, (cx, 0, cz))
        for i in range(12):
            F = around(TAU * i / 12, r * 0.86, 0, cx, cz)
            k.box(pane, (7.5, 6, 0.4), (0, 1, 0), F)

    one(-59.7, 1.0, math.radians(180), 31, 300, 330, 355)
    one(59.7, -4.0, math.radians(-60.5), 31, 252, 284, 309)
    # The low hall between them.
    banded(k, stone, pane, ccw([(-34, -8), (34, -14), (34, 10), (-34, 14)]), 0, 13, 4.3, 0.3, 0.3, stone, 25, 0.8)
    return k.node("emirates-towers", 12.0, 0.5, 9)


def dubai_frame():
    # A picture frame a hundred and fifty metres high, gold all over in a pattern of rings, a glass floor along its top.
    k = Kit()
    gold = mat("df_gold", 0xD9A83C, 0.32, 0.6)
    pale = mat("df_pale", 0xF0CF72, 0.35, 0.5)
    pane = glass(0x6D8288)
    dark = mat("df_dark", 0xA9822F, 0.5, 0.4)
    A, B, H = 7.4, 46.4, 150.0
    for s in (-1, 1):
        z0, z1 = s * B, s * (B - 17.8)
        lo, hi = min(z0, z1), max(z0, z1)
        k.box(dark, (2 * A - 1.0, H - 10, hi - lo - 1.0), (0, 0, (lo + hi) / 2))
        for sx in (-1, 1):
            # Its face: a gold border, a strip of glass up the middle, ring on ring either side.
            F = Frame((sx * A, 0, (lo + hi) / 2), (0, 1), (sx, 0))
            k.box(pane, (4.0, H - 12, 0.3), (0, 2, -0.35), F)
            for t in (-8.4, -2.4, 2.4, 8.4):
                k.box(gold, (1.0 if abs(t) > 5 else 0.7, H, 0.9), (t, 0, -0.3), F)
            for i in range(26):
                y = 3.4 + i * 5.55
                for t in (-5.4, 5.4):
                    rings(k, pale, gold, F, t, y, 2.55)
        for ex, zz in ((1, hi), (-1, lo)):
            F = Frame((0, 0, zz), (-ex, 0), (0, ex))
            for t in (-6.9, 0, 6.9):
                k.box(gold, (1.0, H, 0.9), (t, 0, -0.3), F)
            for i in range(26):
                for t in (-3.45, 3.45):
                    rings(k, pale, gold, F, t, 3.4 + i * 5.55, 2.7)
    # The bridge along the top, its windows, and the bar at the foot.
    k.box(dark, (2 * A - 1, 9.4, 2 * B - 2), (0, H - 10, 0))
    for sx in (-1, 1):
        F = Frame((sx * A, 0, 0), (0, 1), (sx, 0))
        k.box(pane, (56, 4.6, 0.4), (0, H - 7.2, -0.2), F)
        for y in (H - 10.2, H - 2.2, H - 0.6):
            k.box(gold, (2 * B, 1.0 if y < H - 1 else 0.7, 1.0), (0, y, -0.2), F)
        for i in range(22):
            k.box(gold, (0.4, 5, 0.7), (mix(-27, 27, i / 21), H - 7.4, -0.1), F)
    k.box(gold, (2 * A, 0.6, 2 * B), (0, H - 0.2, 0))
    k.box(gold, (2 * A + 1, 0.8, 57), (0, H - 10.6, 0))
    banded(k, gold, pane, ccw(oblong(-A - 3, A + 3, -29, 29)), 0, 9, 4.5, 0.3, 0.2, dark, 25, 0.8)
    return k.node("dubai-frame", 6.0, 0.5, 8)


def rings(k, a, b, F, s, y, r):
    """The Frame's pattern: a thin ring with a six-petalled star in it."""
    n = 10
    for m, q0, q1, d in ((a, 0.8, 1.0, 0.35), (b, 0.3, 0.46, 0.3)):
        k.grid(m, [[F(s + math.cos(TAU * i / n) * r * q, y + math.sin(TAU * i / n) * r * q, d) for i in range(n)] for q in (q0, q1)], True, 60)
    for i in range(3):
        t = TAU * i / 6
        c, w = (math.cos(t), math.sin(t)), 0.13 * r
        k.poly(a, *[F(s + c[0] * r * u - c[1] * w * v, y + c[1] * r * u + c[0] * w * v, 0.3) for u, v in ((-0.85, -1), (0.85, -1), (0.85, 1), (-0.85, 1))])


def museum_of_the_future():
    # A ring of steel standing on a green hill, seventy-seven metres to its top, lopsided as an eye, its windows strokes of
    # flowing script ( strokes only, no words ).
    k = Kit()
    steel = mat("mf_steel", 0xC4CBD0, 0.22, 0.75)
    ink = mat("mf_ink", 0x0C1218, 0.35, 0.0, 0xCFE6F2, 0.04)
    turf = mat("mf_turf", 0x6E9A4A, 1.0)
    stone = mat("mf_stone", 0xDAD6CC, 0.9)
    pane = glass(0x5A7683)
    cy = 45.5

    def skin(u, v, o=0.0):
        """u round the ring, v round its section."""
        c, s = math.cos(u), math.sin(u)
        # (Its middle line is an oval, thicker at one side; the hole sits high and to one side.)
        X, Y = 43.0 * c + 2.5, 26.5 * s
        fat = 9.5 + 5.5 * (0.5 - 0.5 * s) + 2.6 * c
        deep = 14.5 + 3.5 * (0.5 - 0.5 * s)
        nx, ny = c / 43, s / 26.5
        w = math.hypot(nx, ny)
        nx, ny = nx / w, ny / w
        p, q = math.cos(v), math.sin(v)
        f = (p * p) ** 0.42 * (1 if p > 0 else -1)
        g = (q * q) ** 0.46 * (1 if q > 0 else -1)
        return (X + nx * (fat * f + o * p), cy + Y + ny * (fat * f + o * p), g * deep + o * q)

    n, m = 72, 28
    k.grid(steel, [[skin(TAU * i / n, TAU * j / m) for j in range(m)] for i in range(n + 1)], True, 60)
    rnd = random.Random(7)
    # Strokes: rows of a pen's letters round it ( bowls, loops with tails, teeth, tall uprights, diamonds for dots ), close
    # together on every side of it. ( Letters' shapes only: they spell nothing. )
    arc = lambda x, y, r, a0, a1, q=1.0, n=9: [(x + math.cos(math.radians(mix(a0, a1, i / n))) * r, y + math.sin(math.radians(mix(a0, a1, i / n))) * r * q) for i in range(n + 1)]  # noqa: E731
    letters = (
        (6.6, [arc(3.2, 2.6, 2.9, 170, 385, 0.95)], [(3.1, 3.6)]),
        (3.0, [[(2.3, 7.4), (1.7, 5.6), (1.4, 3.0), (1.7, 0.4)]], []),
        (6.2, [arc(3.6, 4.0, 1.25, -60, 270, 1.0, 8) + [(4.9, 3.2), (4.4, 1.0), (2.4, -0.7), (0.0, -0.9)]], [(1.0, 5.0)]),
        (9.0, [[(0, 3.4), (0.5, 1.9), (1.5, 1.8), (2.0, 3.1), (2.5, 1.9), (3.4, 1.8), (3.9, 3.2)] + arc(6.2, 2.0, 2.3, 170, 380, 1.0, 8)], [(1.6, 5.2), (2.9, 5.2), (2.25, 6.4)]),
        (8.0, [[(0.6, 5.4), (2.2, 6.3), (4.2, 5.6), (6.6, 5.7), (3.6, 4.6), (1.3, 2.6), (1.5, 0.2), (3.8, -1.2), (7.2, -0.6)]], [(4.3, 2.0)]),
        (5.6, [[(4.8, 7.6), (4.3, 5.0), (4.0, 2.4), (2.8, 0.9), (0.9, 1.0), (0.0, 2.3)]], [(1.6, 4.0)]),
        (7.2, [[(0, 1.5), (1.8, 1.0), (3.4, 1.2), (4.6, 2.3)] + arc(5.4, 3.2, 1.3, 230, -80, 1.0, 8) + [(6.6, 1.2), (7.2, 0.9)]], [(1.8, 3.4), (3.1, 3.4)]),
    )
    for row in range(10):
        v0, u = TAU * row / 10, rnd.random() * 0.1
        while u < TAU - 0.1:
            wide, lines, dots = rnd.choice(letters)
            big, lift = 0.94 + rnd.random() * 0.3, (rnd.random() - 0.5) * 1.6
            # ( A metre along it is more of a turn round the hole than round the outside. )
            along = max(20.0, 36 + 9 * math.cos(v0))
            put = lambda x, y: (u + x * big / along, v0 + (y * big - 3.2 + lift) / 14)  # noqa: E731
            for line in lines:
                stroke(k, ink, skin, [put(*q) for q in line], 0.95)
            for x, y in dots:
                k.poly(ink, *[skin(*put(x + a, y + b), 0.16) for a, b in ((0, -0.95), (0.72, 0), (0, 0.95), (-0.72, 0))])
            if rnd.random() < 0.6:
                x = rnd.random() * wide
                stroke(k, ink, skin, [put(x, 7.2), (put(x + 0.9, 7.9)), put(x + 1.9, 7.3)], 0.6)
            u += (wide * big + 0.7) / along
    # The hill, terraced lawns up to the ring's foot, and the hall in it.
    rows = []
    for t, y in ((1.0, 0), (0.97, 2.2), (0.86, 6.5), (0.72, 11), (0.55, 14.5), (0.35, 16.5), (0.0, 17)):
        rows.append([(math.cos(TAU * j / 40) * 68 * t, y, math.sin(TAU * j / 40) * 36 * t) for j in range(40)])
    k.grid(turf, rows, True, 60)
    for t, y in ((0.985, 1.4), (0.88, 6.0), (0.735, 10.6)):
        k.pipe(stone, [(math.cos(TAU * j / 40) * 68 * t, y, math.sin(TAU * j / 40) * 36 * t) for j in range(41)], 0.5, 4, caps=False)
    for s in (-1, 1):
        k.box(pane, (26, 6.5, 6), (0, 0, s * 33))
        k.box(stone, (29, 0.9, 8), (0, 6.5, s * 33))
    # The bridge in from the station.
    k.box(stone, (60, 0.8, 5), (-70, 6.2, 8))
    return k.node("museum-of-the-future", 9.0, 0.5, 10)


def stroke(k, m, skin, pts, wide):
    """A pen's stroke laid on the ring: broad in its middle, fine at its ends."""
    a, b = [], []
    n = len(pts) - 1
    for i, (u, v) in enumerate(pts):
        du, dv = pts[min(n, i + 1)][0] - pts[max(0, i - 1)][0], pts[min(n, i + 1)][1] - pts[max(0, i - 1)][1]
        w = wide * (0.35 + 0.65 * math.sin(math.pi * (0.12 + 0.76 * i / n)))
        # ( Metres across the ring's section, and along it. )
        L = math.hypot(du * 36, dv * 13) or 1
        ou, ov = -dv * 13 / L * w / 36, du * 36 / L * w / 13
        a.append(skin(u - ou, v - ov, 0.16))
        b.append(skin(u + ou, v + ov, 0.16))
    k.grid(m, [a, b], False, 60)


def cayan_tower():
    # Three hundred and six metres turning a quarter of the way round between the ground and the roof, balconies all up it.
    k = Kit()
    skin = mat("ct_skin", 0xD8D3C8, 0.7)
    pane = glass(0x4E6876)
    plan = ccw(cut([(20, -9), (12, -18.6), (-14, -18.6), (-20, -12), (-20, 9), (-12, 18.6), (14, 18.6), (20, 12)], 4.4))
    turn = lambda y: math.radians(90) * y / 300  # noqa: E731
    at = lambda y: turned_plan(plan, turn(y))  # noqa: E731
    banded(k, skin, pane, at, 0, 300, 4.0, 0.36, 0.55, skin, 40, 3.0)
    fins(k, skin, at, 4, 302, 4.4, 1.0, 0.7, 24)
    k.turned(skin, [(8, 300), (8, 306), (0, 306)], 8)
    banded(k, skin, pane, ccw(oblong(-27, 27, -25, 25)), 0, 14, 4.6, 0.35, 0.3, skin, 25, 1.0)
    return k.node("cayan-tower", 9.0, 0.5, 8)


def atlantis():
    # The hotel at the head of the Palm: two great pink wings stepping down from a pair of square towers, a small lantern
    # with a dark little cap on each, and between those towers a keyhole arch thirteen storeys high with a bridge of rooms
    # over it. ( +x along it, +z the garden side. )
    k = Kit()
    wall = mat("at_wall", 0xD9A78E, 0.85)
    pale = mat("at_pale", 0xE6BFA8, 0.85)
    pane = glass(0x4F6E7C)
    roof = mat("at_roof", 0x6F8F90, 0.6, 0.2)
    cap = mat("at_cap", 0x35504E, 0.6, 0.2)
    gold = pale

    def tower(x, z, half, top, lantern):
        """A square tower: narrow windows up its middle, and on top a lantern in two steps with a cap and a spike."""
        plan = ccw(oblong(x - half, x + half, z - half, z + half))
        k.box(pale, (2 * half, top, 2 * half), (x, 0, z))
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = Frame((x + ax * half, 0, z + az * half), (-az, ax), (ax, az))
            k.facade(pale, pane, F, -half * 0.45, half * 0.45, 4, top - 4, int((top - 8) / 3.7), 2, (0.2, 0.24), 0.4)
        y = top
        for r, h in ((1.12, 1.2), (0.78, lantern * 0.42), (0.95, 0.9), (0.5, lantern * 0.3), (0.64, 0.7)):
            k.box(pale if h > 1.2 else wall, (2 * half * r, h, 2 * half * r), (x, y, z))
            if h > 1.2:
                for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    k.box(pane, (half * r * (0.9 if az else 0.08) , h * 0.6, half * r * (0.9 if ax else 0.08)), (x + ax * half * r, y + h * 0.18, z + az * half * r))
            y += h
        for ox in (-1, 1):
            for oz in (-1, 1):
                k.turned(cap, [(0.5, top + 1.2), (0.7, top + 2.4), (0.0, top + 4.6)], 6, (x + ox * half * 0.95, 0, z + oz * half * 0.95))
        k.turned(cap, [(half * 0.62, y), (half * 0.42, y + 1.6), (half * 0.12, y + 3.0), (half * 0.16, y + 4), (0, y + 7)], 8, (x, 0, z))

    for s in (-1, 1):
        for x0, x1, top, z0, z1 in ((31, 63, 66, -11, 13), (70, 103, 47, -9, 13)):
            plan = ccw(oblong(min(s * x0, s * x1), max(s * x0, s * x1), z0, z1))
            banded(k, wall, pane, plan, 0, top, 3.7, 0.42, 0.35, roof, 25, 1.2)
            fins(k, pale, plan, 0, top, 5.6, 1.3, 0.7)
        for sz in (-1, 1):
            c = (s * 118, sz * 34 - 3)
            plan = [(c[0] + x, c[1] + z) for x, z in turned_plan(oblong(-11, 11, -30, 30), sz * s * -0.5)]
            banded(k, wall, pane, ccw(plan), 0, 34, 3.7, 0.42, 0.35, roof, 25, 1.2)
            fins(k, pale, ccw(plan), 0, 34, 5.6, 1.3, 0.7)
            tower(s * 27, 1 + sz * 8, 5.4, 85, 13)
            tower(s * 67, 2 + sz * 8.5, 4.2, 70, 10)
        tower(s * 107, 2, 5.0, 47, 9)
        k.box(wall, (8, 84, 18), (s * 27, 0, 1))
        k.box(wall, (7, 69, 17), (s * 67, 0, 2))
    # The arch: its opening pointed, the rooms over it.
    n = 12
    for z, d in ((-11, -1), (13, 1)):
        F = Frame((0, 0, z), (-d, 0), (0, d))
        head = []
        for i in range(n + 1):
            t = i / n * 2 - 1
            head.append((16.5 * t, 34 + 26 * (1 - abs(t) ** 1.45) ** 0.86))
        k.grid(pale, [[F(s, y, 0) for s, y in head], [F(s, 60, 0) for s, y in head]], False, 20)
        k.grid(gold, [[F(s * q, 34 + (y - 34) * q, 0.4) for s, y in head] for q in (1.0, 1.08)], False, 60)
        for sx in (-1, 1):
            k.poly(pale, F(sx * 16.5, 0, 0), F(sx * 22, 0, 0), F(sx * 22, 60, 0), F(sx * 16.5, 60, 0), F(sx * 16.5, 30, 0))
        k.facade(wall, pane, F, -22, 22, 60, 78, 9, 5, (0.16, 0.24), 0.5)
    ring = [(16.5, 0)] + [(16.5 * (1 - 2 * i / n), 34 + 26 * (1 - abs(1 - 2 * i / n) ** 1.45) ** 0.86) for i in range(n + 1)] + [(-16.5, 0)]
    k.grid(wall, [[(s, y, z) for s, y in ring] for z in (-11, 13)], False, 40)
    k.poly(roof, (-22, 78, -11), (22, 78, -11), (22, 78, 13), (-22, 78, 13))
    k.box(pale, (46, 1.2, 26), (0, 78, 1))
    k.turned(pale, [(6.5, 79), (6.5, 82), (7.2, 82.4), (7.2, 83)], 16, (0, 0, 1))
    k.turned(cap, [(6.8, 83), (5, 85.4), (1.6, 87), (1.4, 89), (0, 93)], 16, (0, 0, 1), angle=60)
    banded(k, pale, pane, ccw(oblong(-34, 34, 13, 40)), 0, 13, 4.3, 0.4, 0.3, roof, 25, 1.2)
    dome(k, roof, 11, (0, 13, 27), 0.9, 20, 0.08)
    return k.node("atlantis", 10.0, 0.5, 9)


def ain_dubai():
    # The biggest wheel there is, two hundred and fifty metres: four great legs, a hub like a turbine, cables as spokes,
    # forty-eight cabins. ( The wheel lies along z. )
    k = Kit()
    white = mat("ad_white", 0xF1F2F0, 0.45, 0.1)
    steel = mat("ad_steel", 0xC9CFD3, 0.4, 0.4)
    pane = glass(0x587584)
    grey = mat("ad_grey", 0xBFBBB2, 0.9)
    Y, R = 127.0, 116.0
    P = lambda a, r, x=0.0: (x, Y + math.sin(a) * r, math.cos(a) * r)  # noqa: E731
    n = 72
    for x, r, q in ((-3.6, R + 1.5, 1.5), (3.6, R + 1.5, 1.5), (0, R - 6, 1.7)):
        k.pipe(white, [P(TAU * i / n, r, x) for i in range(n + 1)], q, 6, caps=False)
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 0.5) / n
        for x in (-3.6, 3.6):
            k.pipe(steel, [P(a, R + 1.5, x), P(b, R - 6, 0)], 0.45, 4, caps=False)
            k.pipe(steel, [P(b, R - 6, 0), P(TAU * (i + 1) / n, R + 1.5, x)], 0.45, 4, caps=False)
        k.pipe(steel, [P(a, R + 1.5, -3.6), P(a, R + 1.5, 3.6)], 0.45, 4, caps=False)
    for i in range(48):
        a = TAU * i / 48
        for x in (-9.0, 9.0):
            if (i % 2 == 0) == (x > 0):
                k.pipe(steel, [P(a, 5, x), P(a, R - 6, 0)], 0.22, 3, caps=False)
        p = P(a, R + 8.5)
        k.ball(pane, 3.4, p, (0.95, 0.72, 1.25), 10, 6)
        k.turned(white, [(3.3, -0.5), (3.7, 0), (3.3, 0.5)], 10, p, (0.98, 1.2))
        k.pipe(white, [P(a, R + 1.5), P(a, R + 6)], 0.7, 4, caps=False)
    # The hub and the legs.
    k.pipe(white, [(-21, Y, 0), (-13, Y, 0), (-12, Y, 0), (12, Y, 0), (13, Y, 0), (21, Y, 0)], [6.4, 6.4, 5.0, 5.0, 6.4, 6.4], 20)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(white, [(sx * 34, 0, sz * 44), (sx * 26, Y * 0.5, sz * 22), (sx * 18.5, Y, sz * 1.5)], [4.6, 3.9, 3.0], 12)
            k.box(grey, (15, 5, 15), (sx * 34, 0, sz * 44), taper=0.85)
        k.pipe(white, [(sx * 26, Y * 0.5, -22), (sx * 26, Y * 0.5, 22)], 1.6, 8)
    # The boarding hall under it.
    banded(k, white, pane, ccw(rounded(16, 48, 10)), 0, 9, 4.5, 0.3, 0.4, grey, 40, 0.8)
    return k.node("ain-dubai", 9.0, 0.55, 8)


def dubai_opera():
    # A dhow in glass: a long hull that leans out as it rises, higher at the bow ( -z ), a flat roof sailing past its walls.
    k = Kit()
    frame = mat("do_frame", 0x9A7B58, 0.5, 0.35)
    pane = glass(0x4B4A48)
    roof = mat("do_roof", 0xC9C2B4, 0.8)
    plan = ccw([(24.2, 56.6), (15.6, 64.8), (3.7, 63.3), (-13.1, 46.9), (-29.3, 20.6), (-37.4, -5.8), (-38.8, -22.5), (-35.8, -48.1), (-23.4, -61.7), (-5.9, -65.6), (12.4, -65.7), (29.8, -63.3), (37.5, -35.2), (38.8, -12), (37.5, 10.2), (32.8, 32.4)])
    plan = cut(plan, 4.6)
    high = lambda z: mix(33, 24, (z + 66) / 131)  # noqa: E731
    rows = 7
    P = lambda i, t, d=0.0: (lambda x, z: (x * mix(0.8, 1.0, t ** 0.7) * (1 + d), high(z) * t, z * mix(0.86, 1.0, t ** 0.7) * (1 + d)))(*plan[i % len(plan)])  # noqa: E731
    n = len(plan)
    k.grid(pane, [[P(i, r / rows) for i in range(n)] for r in range(rows + 1)], True, 40)
    for i in range(n):
        k.pipe(frame, [P(i, r / rows, 0.006) for r in range(rows + 1)], 0.42, 4, caps=False)
    for r in range(1, rows + 1):
        k.pipe(frame, [P(i, r / rows, 0.006) for i in range(n + 1)], 0.2 if r < rows else 0.7, 4, caps=False)
    lid = out_of(plan, 3.4)
    k.grid(roof, [[(x, high(z) + y, z) for x, z in q] for q, y in ((plan, 0), (lid, 0.7), (lid, 2.1), (out_of(plan, -2), 2.6))], True, 25)
    k.poly(roof, *[(x, high(z) + 2.6, z) for x, z in out_of(plan, -2)])
    # The stage tower and the terrace.
    k.box(roof, (34, 14, 40), (0, 28, -20))
    k.box(frame, (35, 0.8, 41), (0, 42, -20))
    prism(k, roof, out_of([(x * 0.9, z * 0.92) for x, z in plan], 5), 0, 0.5)
    return k.node("dubai-opera", 8.0, 0.45, 12)


def marriott_marquis():
    # Two towers alike, 355 m, ribbed as a palm's trunk: storeys in stacks, each flaring a little past the one below, a
    # pointed crown. ( The hall they stand on in the middle; each turned as the map has it. )
    k = Kit()
    skin = mat("mm_skin", 0xB9BDC0, 0.5, 0.25)
    pane = glass(0x44606F)
    lead = mat("mm_lead", 0x7B868E, 0.45, 0.4)
    for cx, cz, turn in ((45.1, -5.9, 34), (-51.6, -6.1, -37.5)):
        base = ccw(cut([(30, 0), (22, -8.5), (8, -13.5), (-8, -13.5), (-22, -8.5), (-30, 0), (-22, 8.5), (-8, 13.5), (8, 13.5), (22, 8.5)], 9))
        a = math.radians(turn)

        def at(y, b=base, a=a, c=(cx, cz)):
            t = (y / 36) % 1
            return turned_plan(b, a, mix(0.93, 1.02, t) * mix(1.0, 0.93, y / 320), c)

        y = 20.0
        while y < 305:
            banded(k, skin, pane, lambda v, y=y: at(max(y + 0.01, min(y + 35.99, v))), y, y + 34.5, 4.3, 0.34, 0.3, skin, 40)
            plan = at(y + 34.5)
            k.grid(lead, [[(x, y + h, z) for x, z in q] for q, h in ((plan, 34.5), (out_of(plan, 0.9), 34.8), (out_of(plan, -0.6), 36))], True, 40)
            y += 36
        top = y
        for i in range(5):
            q = turned_plan(base, a, mix(0.86, 0.3, i / 4), (cx, cz))
            prism(k, pane if i % 2 else lead, q, top + i * 6 - 4, top + i * 6 + 5, skin)
        k.pipe(lead, [(cx, top + 24, cz), (cx, 355, cz)], 1.3, 6, 0.3)
    banded(k, skin, pane, ccw(turned_plan([(37.9, -23.5), (52.4, -18.6), (70.7, -1.5), (74.5, 5.8), (64.5, 19), (29.6, 23.3), (-50.6, 23.6), (-65.5, 19.1), (-74.5, 5.6), (-61.3, -13.1), (-38.4, -23.6)], math.radians(0))), 0, 22, 4.4, 0.36, 0.3, skin, 25, 1.0)
    return k.node("marriott-marquis", 10.0, 0.5, 8)


def one_zaabeel():
    # Two plain glass towers either side of a main road and, a hundred metres over it, a flat box of glass laid across
    # both that runs on sixty metres past the second into the air. ( +x from the tall one toward the other. )
    k = Kit()
    skin = mat("oz_skin", 0x9FA8AD, 0.4, 0.4)
    pane = glass(0x4A5E68)
    steel = mat("oz_steel", 0xD5D9DA, 0.4, 0.4)
    for x, a, b, h, turn in ((0, 27.8, 18.4, 305, -60.3), (113, 27.8, 13.9, 235, -61.8)):
        plan = ccw(turned_plan(oblong(-b, b, -a, a), math.radians(turn), at=(x, 0)))
        banded(k, skin, pane, plan, 0, h, 4.1, 0.22, 0.15, skin, 25, 2.5)
        fins(k, steel, plan, 0, h + 1, 3.4, 0.28, 0.5)
        prism(k, skin, ccw(turned_plan(oblong(-b * 0.6, b * 0.6, -a * 0.6, a * 0.6), math.radians(turn), at=(x, 0))), h, h + 6)
    x0, x1 = -24, 204
    k.box(steel, (x1 - x0, 1.4, 30), ((x0 + x1) / 2, 98, 0))
    k.box(steel, (x1 - x0, 1.4, 30), ((x0 + x1) / 2, 112.5, 0))
    k.box(pane, (x1 - x0 - 2, 13.2, 28), ((x0 + x1) / 2, 99.4, 0))
    # (Its truss: big diamonds along each side.)
    for z in (-14.6, 14.6):
        n = 24
        for i in range(n):
            a, b = mix(x0, x1, i / n), mix(x0, x1, (i + 1) / n)
            for p, q in ((99, 112.6), (112.6, 99)):
                k.pipe(steel, [(a, p, z), (b, q, z)], 0.5, 4, caps=False)
    for x in (x0, x1):
        for z in (-14.6, 0, 14.6):
            k.pipe(steel, [(x, 98, z), (x, 113, z)], 0.6, 4)
    return k.node("one-zaabeel", 12.0, 0.5, 9)


def difc_gate():
    # The financial centre's Gate: a hollow cube fifteen storeys high, a square arch you can see right through ( along x ).
    k = Kit()
    stone = mat("dg_stone", 0xC9C2B4, 0.8)
    grey = mat("dg_grey", 0x8E9294, 0.6, 0.2)
    pane = glass(0x47606C)
    A, H = 31.0, 52.0
    for s in (-1, 1):
        plan = ccw(oblong(-A, A, min(s * 13.5, s * A), max(s * 13.5, s * A)))
        for F, h in walls(plan):
            n = max(3, round(2 * h / 4.4))
            k.facade(stone, pane, F, -h, h, 0, 37, n, 9, (0.2, 0.16), 0.9)
    for F, h in walls(ccw(oblong(-A, A, -A, A))):
        k.facade(stone, pane, F, -h, h, 40, H - 3, 28, 3, (0.2, 0.1), 0.9)
        k.box(grey, (2 * h, 3, 0.6), (0, 37, -0.2), F)
        k.box(stone, (2 * h + 1.6, 3.4, 1.6), (0, H - 3, 0), F)
    k.poly(grey, (-A, 37.0, -13.5), (A, 37.0, -13.5), (A, 37.0, 13.5), (-A, 37.0, 13.5))
    k.poly(grey, (-A, H, -A), (A, H, -A), (A, H, A), (-A, H, A))
    k.box(stone, (2 * A + 8, 0.5, 2 * A + 8), (0, 0, 0))
    return k.node("difc-gate", 8.0, 0.45, 12)


def jumeirah_mosque():
    # White-gold stone in the old Egyptian manner: a big ribbed dome over the hall, two minarets at the front, every wall
    # cut with pointed arches. ( +x the front. )
    k = Kit()
    stone = mat("jm_stone", 0xEADBBE, 0.9)
    warm = mat("jm_warm", 0xD9C39C, 0.9)
    dark = mat("jm_dark", 0x4A4238, 0.8)
    gold = mat("jm_gold", 0xD0A94E, 0.35, 0.6)
    hall = ccw(oblong(-12.5, 9.5, -12, 12))
    porch = ccw(oblong(9.5, 15.5, -9.5, 5.0))
    for plan, h, r in ((hall, 11.5, 0.5), (porch, 7.6, 0.4)):
        for F, half in walls(plan):
            n = max(1, round(2 * half / 3.7))
            for i in range(n):
                a, b = mix(-half, half, i / n), mix(-half, half, (i + 1) / n)
                w = (b - a) * 0.27
                k.arch(stone, F, a, b, 0, h, (a + b) / 2, w, h * 0.56, 1.0 if plan is hall else 0.0, 0.7, 8, (0.35, 0.18), dark, rise=1.35)
            k.cornice(warm, F, -half - 0.2, half + 0.2, [(0, h - 0.7), (0.4, h - 0.4), (0.4, h + 0.1), (0, h + 0.1)], False)
            m = max(4, round(2 * half / 1.1))
            for i in range(m):
                k.box(stone, (0.62, 1.1, 0.4), (mix(-half, half, (i + 0.5) / m), h + 0.1, -0.1), F, 0.35)
        k.poly(warm, *[(x, h, z) for x, z in plan])
    # Its dome on a drum with little windows, its ribs.
    k.turned(stone, [(6.9, 11.5), (6.9, 12.6), (6.3, 12.8), (6.3, 16.2), (6.7, 16.5), (6.7, 17.0)], 24, (-2, 0, 0))
    for i in range(16):
        F = around(TAU * i / 16, 6.3, 0, -2, 0)
        k.box(dark, (0.7, 2.0, 0.2), (0, 13.6, 0), F)
    dome(k, stone, 6.4, (-2, 17.0, 0), 1.06, 32, 0.05, 10)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(warm, [(-2 + math.cos(a) * 6.5 * math.cos(t), 17 + 6.8 * math.sin(t), math.sin(a) * 6.5 * math.cos(t)) for t in (0, 0.3, 0.6, 0.9, 1.2, 1.5)], 0.16, 4)
    k.pipe(gold, [(-2, 23.6, 0), (-2, 26.4, 0)], 0.16, 6, 0.06)
    for x, z in ((6.5, -9), (6.5, 9), (-10, -9), (-10, 9)):
        k.turned(stone, [(1.7, 11.5), (1.7, 13.4)], 12, (x, 0, z))
        dome(k, stone, 1.7, (x, 13.4, z), 1.1, 12, 0.06, 6)
        k.pipe(gold, [(x, 15.2, z), (x, 16.2, z)], 0.08, 4)
    # The minarets: square, then eight-sided, then round, a balcony at each change.
    for z in (-10.6, 6.6):
        x = 13.4
        k.box(stone, (4.2, 17, 4.2), (x, 0, z))
        for ax, az in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            F = Frame((x + ax * 2.16, 0, z + az * 2.16), (-az, ax), (ax, az))
            for y in (4, 9.5):
                k.arch(warm, F, -1.5, 1.5, y, y + 4.6, 0, 0.55, y + 2.4, y + 0.6, 0.35, 6, (0.2, 0.12), dark, rise=1.4)
        for r, y0, y1, n in ((1.75, 17, 25, 8), (1.25, 26.2, 31, 14)):
            k.turned(stone, [(r, y0), (r, y1), (r + 0.5, y1 + 0.4), (r + 0.95, y1 + 0.9), (r + 0.95, y1 + 1.9), (r + 0.75, y1 + 1.9), (r + 0.75, y1 + 1.0), (0, y1 + 1.0)], n, (x, 0, z), turn=TAU / 16)
        k.turned(stone, [(2.9, 16.4), (3.0, 17.0), (3.0, 18.1), (2.8, 18.1), (2.8, 17.2)], 4, (x, 0, z), turn=TAU / 8)
        k.turned(stone, [(0.85, 31), (0.85, 34.2)], 10, (x, 0, z))
        dome(k, stone, 1.05, (x, 34.2, z), 1.5, 12, 0.12, 7)
        k.pipe(gold, [(x, 35.8, z), (x, 37.6, z)], 0.1, 5)
    # The courtyard's low wall.
    for F, half in walls(ccw(oblong(-15, 17.5, 12, 24))):
        k.box(stone, (2 * half, 4.6, 0.5), (0, 0, -0.25), F)
    return k.node("jumeirah-mosque", 5.0, 0.42, 14)


BUILD = {f.__name__.replace("_", "-"): f for f in (burj_khalifa, burj_al_arab, emirates_towers, dubai_frame, museum_of_the_future, cayan_tower, atlantis, ain_dubai, dubai_opera, marriott_marquis, one_zaabeel, difc_gate, jumeirah_mosque)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

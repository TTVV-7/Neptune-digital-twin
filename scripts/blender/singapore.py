"""Singapore's best-known buildings for City Drive, one file each (dubai.py says how these are read and packed):

    ~/bl/bin/python scripts/blender/singapore.py OUT_DIR [id ...]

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
from towers import banded, ccw, cut, dome, out_of, oval, prism, turned_plan, walls  # noqa: E402
from vancouver import glass, oblong  # noqa: E402

GREENS = (0x4F7A35, 0x3E6A2E, 0x6B8F3E)


def own(lat, lon, lat0, lon0, h):
    """A place in a landmark's own axes: x along its heading, z to the right of that."""
    e, n = (lon - lon0) * 111195 * math.cos(math.radians(lat0)), (lat - lat0) * 111195
    s, c = math.sin(math.radians(h)), math.cos(math.radians(h))
    return (e * s + n * c, e * c - n * s)


def tuft(k, m, at, r, rnd, tall=0.8):
    k.ball(m, r, at, (1, tall * rnd.uniform(0.85, 1.2), 1), 6, 4)


def marina_bay_sands():
    # Three hotels, each of two slabs that lean together like a hand of cards, and one long garden like a ship set down
    # across their heads, its bow out in the air past the last. ( +x along the bay to the north; the bay on -z. )
    k = Kit()
    rnd = random.Random(4)
    pane = mat("ms_glass", 0x7F98A5, 0.14, 0.45)
    line = mat("ms_line", 0xDADDDC, 0.4, 0.2)
    leaf = mat("ms_leaf", 0x6E8A58, 0.95)
    hull = mat("ms_hull", 0xE3E3DF, 0.5, 0.15)
    deck = mat("ms_deck", 0xB9A98E, 0.9)
    water = mat("ms_water", 0x3E9BB0, 0.08, 0.2)
    green = [mat("ms_green%d" % i, c, 0.95) for i, c in enumerate(GREENS)]
    O = (1.28369, 103.860667)
    H = 193.0
    # The garden's side leg swings out at its foot; the bay's stands nearly straight.
    east = lambda y, foot: 13.5 + foot * max(0.0, 1 - y / 125) ** 1.75  # noqa: E731
    for lat, lon, h, half, foot in ((1.282672, 103.860185, 35, 29.2, 22), (1.283589, 103.860691, 25, 30.4, 17), (1.284491, 103.860971, 15.5, 27.4, 11)):
        cx, cz = own(lat, lon, *O, 25.5)
        a = math.radians(h - 25.5)
        c, s = math.cos(a), math.sin(a)
        P = lambda x, y, z: (cx + x * c - z * s, y, cz + x * s + z * c)  # noqa: E731,B023
        ys = [H * i / 26 for i in range(27)]
        shift = 0.0
        bay = lambda y: -13.5 - 6.5 * max(0.0, 1 - y / 150) ** 1.5 + shift  # noqa: E731,B023
        sea = lambda y: east(y, foot) + shift  # noqa: E731,B023
        k.grid(pane, [[P(-half, y, bay(y)), P(half, y, bay(y))] for y in ys], False, 30)
        k.grid(leaf, [[P(-half, y, sea(y)), P(half, y, sea(y))] for y in ys], False, 30)
        for q in range(1, 55):
            y = H * q / 55
            k.poly(line, P(-half, y, bay(y) - 0.45), P(half, y, bay(y) - 0.45), P(half, y + 0.55, bay(y) - 0.45), P(-half, y + 0.55, bay(y) - 0.45))
            k.poly(line, P(-half, y, bay(y) - 0.45), P(half, y, bay(y) - 0.45), P(half, y, bay(y)), P(-half, y, bay(y)))
            # The rooms' balconies on the garden's side, planted.
            z = sea(y)
            k.poly(line, P(-half, y, z + 1.3), P(half, y, z + 1.3), P(half, y + 1.25, z + 1.3), P(-half, y + 1.25, z + 1.3))
            k.poly(line, P(-half, y, z + 1.3), P(half, y, z + 1.3), P(half, y, z), P(-half, y, z))
        for n in range(15):
            x = mix(-half, half, n / 14)
            k.pipe(line, [P(x, y, bay(y) - 0.3) for y in ys[::3] + [H]], 0.28, 4, caps=False)
            for y0, y1 in zip(ys[::2], ys[2::2]):
                k.poly(line, P(x, y0, sea(y0)), P(x, y0, sea(y0) + 1.3), P(x, y1, sea(y1) + 1.3), P(x, y1, sea(y1)))
        # The two ends: each slab's own white edge, the gap between glazed.
        thick = 11.0
        inner_e = lambda y: max(0.0 + shift, sea(y) - thick - 2)  # noqa: E731,B023
        inner_b = lambda y: min(0.0 + shift, bay(y) + thick + 2)  # noqa: E731,B023
        for e in (-half, half):
            o = 0.7 if e > 0 else -0.7
            k.grid(hull, [[P(e + o, y, bay(y) - 0.5), P(e + o, y, inner_b(y))] for y in ys], False, 30)
            k.grid(hull, [[P(e + o, y, inner_e(y)), P(e + o, y, sea(y) + 1.4)] for y in ys], False, 30)
            k.grid(pane, [[P(e, y, inner_b(y)), P(e, y, inner_e(y))] for y in ys], False, 30)
            for z in (inner_b, inner_e, bay, sea):
                k.grid(hull, [[P(e + o, y, z(y)), P(e, y, z(y))] for y in ys], False, 30)
            for y in range(8, 110, 9):
                k.poly(line, P(e, y, inner_b(y)), P(e, y, inner_e(y)), P(e, y + 0.6, inner_e(y)), P(e, y + 0.6, inner_b(y)))
        k.poly(hull, P(-half, H, bay(H)), P(half, H, bay(H)), P(half, H, sea(H)), P(-half, H, sea(H)))
        for x in (-half * 0.7, -half * 0.25, half * 0.25, half * 0.7):
            for z in (-8, 8):
                k.pipe(line, [P(x, H - 1, z), P(x + (4 if x > 0 else -4), 200, z * 1.25)], 0.9, 6)
    # The garden in the sky: a hull, its rim, its lawns and palms, the long pool on the bay's side.
    ring = ccw([(151.8, -29.2), (158.4, -29.1), (165.1, -27.7), (168, -25.7), (170.6, -20.3), (169.4, -15.9), (167.2, -12.2), (163.1, -8.2), (145.1, 3.7), (102.1, 16.2), (56.6, 24.7), (27.2, 28.2), (-8, 29.2), (-42.4, 29), (-113.3, 21.9), (-168.2, 9.1), (-170.6, -5.6), (-167.2, -17.8), (-159.5, -28.1), (-134.1, -21.7), (-85.9, -13.6), (-63.5, -11.1), (-24.4, -9.3), (9.5, -10.3), (47.2, -13.1), (83.8, -17.9), (113.5, -23.6), (136.5, -26.6)])
    pts = cut(ring, 9)
    side = lambda x: (table([(-170, -28), (-134, -21.7), (-86, -13.6), (-24, -9.3), (9.5, -10.3), (47, -13.1), (84, -17.9), (113, -23.6), (152, -29.2), (171, -22)], x)[0], table([(-170, 8), (-113, 21.9), (-42, 29), (27, 28.2), (57, 24.7), (102, 16.2), (145, 3.7), (171, -20)], x)[0])  # noqa: E731
    mid = lambda x: sum(side(x)) / 2  # noqa: E731
    k.grid(hull, [[(x, y, mid(x) + (z - mid(x)) * q) for x, z in pts] for y, q in ((197.5, 0.45), (198.6, 0.72), (200.5, 0.9), (203.5, 0.985), (206.3, 1.0), (207.2, 1.0))], True, 50)
    k.poly(hull, *[(x, 197.5, mid(x) + (z - mid(x)) * 0.45) for x, z in pts])
    k.poly(deck, *[(x, 206.0, z) for x, z in ring])
    xs = [mix(-150, 42, i / 24) for i in range(25)]
    k.grid(water, [[(x, 207.0, side(x)[0] + 1.0) for x in xs], [(x, 207.0, side(x)[0] + 10.5) for x in xs]], False, 30)
    k.grid(hull, [[(x, 206, side(x)[0] + 10.6) for x in xs], [(x, 207.1, side(x)[0] + 10.6) for x in xs]], False, 30)
    for i in range(110):
        x = rnd.uniform(-160, 150)
        lo, hi = side(x)
        z = rnd.uniform(lo + (13 if x < 45 else 5), hi - 3)
        if z < lo + 3:
            continue
        tuft(k, rnd.choice(green), (x, 207.5, z), rnd.uniform(1.6, 3.0), rnd)
        if i % 3 == 0:
            k.pipe(deck, [(x, 206, z), (x, 212, z)], 0.25, 4)
            tuft(k, rnd.choice(green), (x, 212.6, z), 2.6, rnd, 0.45)
    for x, long, tall in ((-128, 20, 8), (-20, 24, 9), (72, 20, 8), (112, 14, 6)):
        k.box(hull, (long, tall, 9), (x, 206, mid(x) + 6))
        k.box(pane, (long + 0.3, tall * 0.45, 9.3), (x, 207.5, mid(x) + 6))
        k.box(hull, (long + 3, 0.6, 12), (x, 206 + tall, mid(x) + 6))
    return k.node("marina-bay-sands", 14.0, 0.52, 9)


def artscience():
    # An open hand, or a lotus: ten white fingers of different heights growing out of one round bowl, each cut off slanting
    # with a skylight at its tip, over a pond.
    k = Kit()
    skin = mat("as_skin", 0xEFEFEC, 0.4, 0.1)
    seam = mat("as_seam", 0xC9CCCB, 0.5)
    pane = glass(0x3F5A66)
    water = mat("as_water", 0x5E8C86, 0.1, 0.2)
    steel = mat("as_steel", 0x8E979B, 0.5, 0.3)
    k.turned(water, [(38, 0.25), (0, 0.3)], 32)
    k.turned(steel, [(39, 0), (39, 0.6), (38, 0.6)], 32)
    talls = [56, 50, 40, 31, 25, 23, 27, 34, 43, 52]
    for i, h in enumerate(talls):
        a = TAU * i / 10 + 0.15
        c, s = math.cos(a), math.sin(a)
        far = mix(27, 36, (h - 23) / 33)
        rows, rim = [], []
        for j in range(11):
            t = j / 10
            # The middle of its back, going out first and then up; the finger narrows to its tip.
            r = 5 + (far - 5) * math.sin(t * 1.35) / math.sin(1.35)
            y = 5.5 + (h - 5.5) * (1 - math.cos(t * 1.45)) / (1 - math.cos(1.45))
            wide = mix(3.0, 8.2, math.sin(min(1, t * 1.25) * math.pi / 2)) * (1 - 0.25 * max(0, t - 0.7) / 0.3)
            deep = mix(3.5, 9.5, math.sin(min(1, t * 1.1) * math.pi / 2)) * (1 - 0.3 * max(0, t - 0.75) / 0.25)
            sec = []
            for u, v in ((-1, 0.0), (-0.95, 0.45), (-0.6, 0.85), (0, 1.0), (0.6, 0.85), (0.95, 0.45), (1, 0.0), (0.55, -0.12), (0, -0.16), (-0.55, -0.12)):
                # ( u across; v out: its back rounded, its inner face near flat. )
                q = math.sin(t * 1.35) * 0.75
                rr = r + (v * deep * (1 - q * 0.35)) - deep * 0.5
                yy = y - v * deep * q * 0.75 + (deep * 0.35 if t == 1 and v < 0.5 else 0)
                x, z = rr, u * wide
                sec.append((x * c - z * s, yy, x * s + z * c))
            rows.append(sec)
        k.grid(skin, rows, True, 55)
        k.poly(pane, *rows[-1])
        for e in (1, 3, 5):
            k.pipe(seam, [r[e] for r in rows[1:]], 0.14, 4, caps=False)
    k.turned(skin, [(3.5, 4.5), (9, 4.8), (13, 8), (12, 12), (0, 12)], 24)
    for i in range(10):
        a = TAU * (i + 0.5) / 10
        k.pipe(steel, [(math.cos(a) * 13, 0, math.sin(a) * 13), (math.cos(a + 0.35) * 9, 9, math.sin(a + 0.35) * 9)], 0.45, 6)
        k.pipe(steel, [(math.cos(a) * 13, 0, math.sin(a) * 13), (math.cos(a - 0.35) * 9, 9, math.sin(a - 0.35) * 9)], 0.45, 6)
    k.turned(pane, [(7, 0), (7, 5)], 16)
    return k.node("artscience-museum", 8.0, 0.5, 12)


def merlion():
    # Half lion, half fish, on a crest of waves, spouting into the bay ( +x ).
    k = Kit()
    white = mat("me_white", 0xF1EFE8, 0.7)
    line = mat("me_line", 0xC8C5BC, 0.8)
    dark = mat("me_dark", 0x5A5852, 0.7)
    jet = mat("me_jet", 0xE6F2F5, 0.15, 0.1)
    stone = mat("me_stone", 0xA9A297, 0.9)
    k.box(stone, (12, 1.2, 12), (-1, 0, 0))
    for i in range(14):
        a = TAU * i / 14
        k.pipe(white, [(math.cos(a) * 2.2, 1.0, math.sin(a) * 2.2), (math.cos(a) * 2.9, 1.9, math.sin(a) * 2.9), (math.cos(a) * 2.5, 2.7, math.sin(a) * 2.5)], [0.8, 0.6, 0.15], 6)
    # The body: a fish on end, its back curving, scales in rows.
    ys = [(1.2, -0.3, 1.75), (2.5, -0.15, 1.65), (3.8, 0.05, 1.5), (5.0, 0.1, 1.45), (6.0, 0.15, 1.6)]
    k.grid(white, [[(x + math.cos(TAU * j / 18) * r, y, math.sin(TAU * j / 18) * r * 0.88) for j in range(18)] for y, x, r in ys], True, 60)
    for row in range(8):
        y = 1.9 + row * 0.5
        x, r = table([(a, b, c) for a, b, c in ys], y)[:2]
        for j in range(12):
            a = TAU * (j + 0.5 * (row % 2)) / 12
            k.ball(line, 0.36, (x + math.cos(a) * (r - 0.05), y, math.sin(a) * (r - 0.05) * 0.88), (0.6, 0.75, 1) if abs(math.cos(a)) > 0.7 else (1, 0.75, 0.6), 6, 4)
    k.pipe(white, [(-1.4, 1.4, 0), (-2.9, 1.9, 0), (-3.6, 3.4, 0), (-3.2, 4.6, 0)], [0.9, 0.7, 0.5, 0.15], 8)
    for s in (-1, 1):
        k.pipe(white, [(-3.4, 3.4, 0), (-3.9, 4.3, s * 0.9), (-3.6, 5.2, s * 1.5)], [0.4, 0.35, 0.08], 6)
    # The head: mane, brow, muzzle, open mouth, ears.
    k.ball(white, 1.55, (0.3, 7.0, 0), (0.95, 1.05, 1.0), 14, 10)
    for tier, (r, y0) in enumerate(((1.6, 7.6), (1.75, 6.9), (1.65, 6.1), (1.4, 5.4))):
        for j in range(11):
            a = math.pi * (0.32 + 1.36 * j / 10)
            c, s = math.cos(a), math.sin(a)
            k.pipe(white, [(0.2 + c * r * 0.75, y0 + 0.5, s * r * 0.8), (0.1 + c * r * 1.05, y0, s * r * 1.08), (0.1 + c * r * 1.05, y0 - 0.75, s * r * 1.1)], [0.42, 0.36, 0.1], 6)
    k.ball(white, 0.95, (1.45, 6.85, 0), (1.0, 0.6, 0.85), 10, 8)
    k.ball(white, 0.6, (1.35, 6.05, 0), (1.05, 0.42, 0.85), 10, 8)
    k.ball(dark, 0.52, (1.6, 6.42, 0), (0.95, 0.5, 0.85), 8, 6)
    k.ball(dark, 0.24, (2.32, 7.12, 0), (0.6, 0.6, 1.1), 6, 5)
    for s in (-1, 1):
        k.ball(line, 0.24, (1.55, 7.55, s * 0.55), segs=8, rings=6)
        k.ball(white, 0.42, (0.2, 8.35, s * 0.95), (0.6, 1, 0.8), 8, 6)
        k.pipe(white, [(1.75, 7.75, s * 0.25), (1.3, 7.95, s * 0.9)], 0.2, 5)
    arc = [(2.0 + t * 13, 6.45 + t * 1.6 - t * t * 8.0 * 1.0, 0) for t in [i / 12 for i in range(13)]]
    k.pipe(jet, [(x, max(-0.4, y), z) for x, y, z in arc], [0.13 + 0.24 * i / 12 for i in range(13)], 6)
    k.ball(jet, 1.3, (15, 0.0, 0), (1.3, 0.35, 1.3), 8, 5)
    return k.node("merlion", 2.5, 0.55, 14)


def esplanade():
    # The two durians: rounded shells of glass under thousands of pointed sunshades, which open one way and close another.
    k = Kit()
    shade = mat("es_shade", 0xC3BFB2, 0.45, 0.35)
    pane = mat("es_glass", 0x6B7C80, 0.15, 0.4)
    stone = mat("es_stone", 0xC9BEA9, 0.9)
    O = (1.289790, 103.855370)
    for lat, lon, h, a, b, tall in ((1.289388, 103.85517, 68, 48, 31, 27), (1.29022, 103.855555, 66, 31.5, 53.5, 29)):
        cx, cz = own(lat, lon, *O, 68)
        base = 8.0
        turn = math.radians(h - 68)
        def P(u, v, d=0.0):  # noqa: E306
            """u round it, v up it from the rim ( 0 ) to its crown ( 1 )."""
            t = v * math.pi / 2
            q, y = math.cos(t) ** 0.72, math.sin(t) ** 0.92
            f = lambda w: math.copysign(abs(w) ** 0.86, w)  # noqa: E731
            x, z = f(math.cos(u)) * (a + d) * q, f(math.sin(u)) * (b + d) * q  # noqa: B023
            return (cx + x * math.cos(turn) - z * math.sin(turn), base + y * (tall + d), cz + x * math.sin(turn) + z * math.cos(turn))  # noqa: B023
        N, M = 48, 13
        k.grid(pane, [[P(TAU * j / N, i / M) for j in range(N)] for i in range(M + 1)], True, 60)
        k.grid(stone, [[(p[0], y, p[2]) for p in (P(TAU * j / N, 0) for j in range(N))] for y in (0, base)], True, 40)
        for i in range(M):
            for j in range(N if i < 10 else N // 2):
                n = N if i < 10 else N // 2
                u0, u1 = TAU * (j + 0.5 * (i % 2)) / n, TAU * (j + 1 + 0.5 * (i % 2)) / n
                um = (u0 + u1) / 2
                open_ = 0.9 + 0.8 * max(0, math.cos(um - 0.8))
                v0, v1 = i / M, min(1, (i + 1.15) / M)
                tip = P(um, mix(v0, v1, 0.18), 1.2 + open_)
                L, R, T = P(u0, mix(v0, v1, 0.5), 0.1), P(u1, mix(v0, v1, 0.5), 0.1), P(um, v1, 0.15)
                k.poly(shade, L, tip, T)
                k.poly(shade, tip, R, T)
    return k.node("esplanade", 8.0, 0.5, 10)


def flyer():
    # The Flyer: a wheel a hundred and fifty metres across held between two pairs of leaning legs over a round three-storey
    # hall with a garden in its middle. ( The wheel runs along x. )
    k = Kit()
    white = mat("fl_white", 0xE9ECEC, 0.4, 0.2)
    cab = mat("fl_cab", 0xD8DEE0, 0.3, 0.3)
    pane = glass(0x44606E)
    stone = mat("fl_stone", 0xCFCAC0, 0.8)
    c, R = 90.0, 73.0
    ox, oz = own(1.289409, 103.863126, 1.289313, 103.863242, 52)
    P = lambda x, y, z: (ox + x, y, oz + z)  # noqa: E731
    for s in (-1, 1):
        rim = [P(math.cos(TAU * i / 84) * R, c + math.sin(TAU * i / 84) * R, s * 1.6) for i in range(85)]
        k.pipe(white, rim, 0.45, 5, caps=False)
        for i in range(56):
            t = TAU * i / 56
            k.pipe(white, [P(0, c, s * 6.5), P(math.cos(t) * R, c + math.sin(t) * R, s * (1.6 if i % 2 else -1.6))], 0.09, 3, caps=False)
        for x in (-1, 1):
            k.pipe(white, [P(x * 27, 0, s * 19), P(x * 3, c - 1, s * 7.5)], [1.55, 1.15], 10)
    inner = [P(math.cos(TAU * i / 84) * (R - 3.2), c + math.sin(TAU * i / 84) * (R - 3.2), 0) for i in range(85)]
    k.pipe(white, inner, 0.4, 5, caps=False)
    for i in range(84):
        t = TAU * i / 84
        for s in (-1, 1):
            k.pipe(white, [P(math.cos(t) * R, c + math.sin(t) * R, s * 1.6), P(math.cos(t + TAU / 168) * (R - 3.2), c + math.sin(t + TAU / 168) * (R - 3.2), 0)], 0.16, 3, caps=False)
    k.pipe(white, [P(0, c, -9), P(0, c, 9)], 2.4, 16)
    for i in range(28):
        t = TAU * i / 28
        x, y = math.cos(t) * (R + 3.3), c + math.sin(t) * (R + 3.3)
        k.pipe(cab, [P(x, y, -3.6), P(x, y, 3.6)], 2.0, 12)
        k.pipe(pane, [P(x, y, -2.9), P(x, y, 2.9)], 2.06, 12, caps=False)
        for z in (-3.0, 0, 3.0):
            k.pipe(white, [P(x + math.cos(TAU * j / 12) * 2.12, y + math.sin(TAU * j / 12) * 2.12, z) for j in range(13)], 0.12, 3, caps=False)
    ring = ccw([(math.cos(TAU * i / 40) * 44, math.sin(TAU * i / 40) * 44) for i in range(40)])
    banded(k, stone, pane, ring, 0, 14.4, 4.8, 0.3, 1.0, stone, 60)
    k.turned(mat("fl_lawn", 0x5E8240, 0.95), [(26, 14.6), (0, 15.2)], 32)
    k.turned(stone, [(44.5, 14.3), (44.5, 15.4), (43.9, 15.4), (43.9, 14.5)], 40)
    return k.node("singapore-flyer", 10.0, 0.55, 8)


def supertrees():
    # The Supertree Grove: concrete trunks wrapped in planted steel, opening at the top into bare wire branches; the tallest
    # in the middle fifty metres high, a yellow walkway slung between two others.
    k = Kit()
    rnd = random.Random(9)
    rod = mat("st_rod", 0x9A5C86, 0.5, 0.2)
    core = mat("st_core", 0x8E8880, 0.9)
    leafs = [mat("st_leaf%d" % i, c, 0.95) for i, c in enumerate((0x4B7436, 0x3D6430, 0x6D8C40, 0x8C5566))]
    walk = mat("st_walk", 0xE8B93A, 0.5)
    pane = glass(0x45606A)
    stone = mat("st_stone", 0xC7BFB0, 0.9)
    # ( east, north of the middle one; its height )
    trees = [(0, 0, 50), (61, 28, 30), (25, 42, 42), (-10, 55, 33), (22, -32, 30), (-52, 7, 33), (53, -21, 25), (-30, -71, 36), (-23, -40, 42), (-38, 40, 33), (56, 3, 28), (-58, -30, 27)]
    for n, (x, z_, h) in enumerate(trees):
        z = -z_
        r = 2.4 + h * 0.055
        head = h * 0.36
        k.turned(core, [(r * 0.75, 0), (r * 0.62, h * 0.66)], 10, (x, 0, z))
        skin = [(r * 1.45, 0), (r * 1.08, h * 0.12), (r * 0.92, h * 0.35), (r * 0.95, h * 0.52), (r * 1.15, h * 0.62)]
        k.turned(leafs[n % 2], skin, 14, (x, 0, z))
        for i in range(38 if h > 35 else 24):
            a, t = rnd.uniform(0, TAU), rnd.uniform(0.02, 0.6)
            q = table([(y / h, w) for w, y in skin], t)[0]
            tuft(k, rnd.choice(leafs), (x + math.cos(a) * q, t * h, z + math.sin(a) * q), rnd.uniform(0.6, 1.15), rnd, 0.9)
        # Its branches: fans of rods, forking twice on the way out.
        m = 16
        prof = [(r * 0.98, h * 0.5), (r * 1.25, h * 0.68), (r * 2.0, h * 0.83), (r * 3.1, h * 0.94), (r * 4.1, h * 1.0)]
        for i in range(m):
            a = TAU * i / m
            for d in (-1, 1):
                pts = [(x + math.cos(a + d * f) * q, y, z + math.sin(a + d * f) * q) for (q, y), f in zip(prof, (0, 0.02, 0.07, 0.13, 0.19))]
                k.pipe(rod, pts, [0.17, 0.16, 0.13, 0.11, 0.07], 3, caps=False)
            k.pipe(rod, [(x + math.cos(a) * skin[0][0], 0, z + math.sin(a) * skin[0][0])] + [(x + math.cos(a) * (q + 0.35), y, z + math.sin(a) * (q + 0.35)) for q, y in skin[1:]], 0.13, 4, caps=False)
        for q, y in prof[2:]:
            k.pipe(rod, [(x + math.cos(TAU * i / 24) * q, y, z + math.sin(TAU * i / 24) * q) for i in range(25)], 0.08, 3, caps=False)
    x, h = 0, 50
    k.turned(stone, [(8.5, h * 0.88), (11.5, h * 0.92), (11.5, h * 0.94)], 24)
    k.turned(pane, [(11, h * 0.94), (11, h * 0.99)], 24)
    k.turned(stone, [(12.4, h * 0.99), (12.4, h * 1.005), (0, h * 1.02)], 24)
    # The walkway, from one tree round to another, twenty-two metres up.
    a, b = (25, -42), (-23, 40)
    pts = []
    for i in range(25):
        t = i / 24
        bow = math.sin(t * math.pi) * 24
        d = (b[0] - a[0], b[1] - a[1])
        L = math.hypot(*d)
        pts.append((mix(a[0], b[0], t) + d[1] / L * bow, 22, mix(a[1], b[1], t) - d[0] / L * bow))
    for p, q in zip(pts, pts[1:]):
        d = (q[0] - p[0], q[2] - p[2])
        L = math.hypot(*d) or 1
        w = (-d[1] / L * 1.1, d[0] / L * 1.1)
        k.poly(walk, (p[0] - w[0], 22, p[2] - w[1]), (q[0] - w[0], 22, q[2] - w[1]), (q[0] + w[0], 22, q[2] + w[1]), (p[0] + w[0], 22, p[2] + w[1]))
        for s in (-1, 1):
            k.poly(walk, (p[0] + s * w[0], 21.6, p[2] + s * w[1]), (q[0] + s * w[0], 21.6, q[2] + s * w[1]), (q[0] + s * w[0], 23.1, q[2] + s * w[1]), (p[0] + s * w[0], 23.1, p[2] + s * w[1]))
    for i in range(2, 23, 2):
        p = pts[i]
        t = trees[2] if i < 12 else trees[8]
        k.pipe(rod, [p, (t[0], 34, -t[1])], 0.06, 3, caps=False)
    return k.node("supertree-grove", 7.0, 0.5, 9)


def shell(k, ring, tall, lean, name, ribs, waterfall=False):
    """One of the garden's two glasshouses: a shell of glass held from outside by white ribs that spring over it."""
    pane = mat("gd_glass", 0x9DB9BE, 0.1, 0.35)
    bar = mat("gd_bar", 0xE9ECEA, 0.4, 0.1)
    fine = mat("gd_fine", 0xB9C6C8, 0.4, 0.2)
    ring = ccw(ring)
    pts = cut(ring, 6)
    n = len(pts)
    cx, cz = lean

    def P(j, t, out=0.0):
        """Up the shell: from its rim ( t 0 ) to its crest ( t 1 )."""
        x, z = pts[j % n]
        q = math.cos(t * math.pi / 2) ** 0.85
        y = tall * math.sin(t * math.pi / 2) ** 0.9
        o = 1 + out / max(20, math.hypot(x, z))
        return (cx + (x - cx) * q * o, y * (1 + out / tall), cz + (z - cz) * q * o)

    k.grid(pane, [[P(j, i / 10) for j in range(n)] for i in range(11)], True, 60)
    for i in range(1, 10):
        k.pipe(fine, [P(j, i / 10, 0.05) for j in range(n + 1)], 0.13, 3, caps=False)
    for j in range(n):
        k.pipe(fine, [P(j, i / 10, 0.05) for i in range(10)], 0.11, 3, caps=False)
    step = max(1, round(n / ribs))
    for j in range(0, n, step):
        k.pipe(bar, [P(j, 0, 2.6)] + [P(j, i / 9, 1.9) for i in range(1, 10)], [0.85] * 5 + [0.7] * 5, 6, caps=False)
    return k, pane, bar


def flower_dome():
    k = Kit()
    ring = [(-43, 62.7), (-43.6, 61.4), (-50.7, 35.8), (-51.9, 8.9), (-47.1, -10.2), (-31, -30.5), (22, -60.2), (34, -62.7), (42.9, -61.5), (48.3, -46.6), (51.9, -23.2), (50.7, -1.2), (45.9, 22), (32.2, 53.7), (25.6, 62.7)]
    shell(k, ring, 38, (2, 8), "flower-dome", 18)
    return k.node("flower-dome", 9.0, 0.6, 9)


def cloud_forest():
    k = Kit()
    rnd = random.Random(2)
    ring = [(-40.4, 24.4), (-47.5, 6.5), (-49.6, -12.8), (-49.2, -24.7), (-48.1, -31.7), (-43.9, -38.6), (-40, -42.5), (-33.1, -45.6), (-25.9, -46.7), (-18.1, -46.1), (-2.8, -43.2), (13.4, -36.5), (28.2, -26.9), (36.4, -18), (43.4, -7.8), (46.9, 0.8), (48.7, 8.2), (49.6, 27.9), (48.1, 39.2), (45.3, 43.1), (37.3, 46.7), (6.8, 46.7), (-2.7, 46), (-23.8, 40.7), (-31.2, 35.9)]
    shell(k, ring, 58, (-8, -6), "cloud-forest", 16)
    return k.node("cloud-forest", 9.0, 0.6, 9)


def classical(k, stone, dark, pane, F, h, y0, floors, floor, bay, top, giant=None, trim=None):
    """A stretch of old stone front in a wall's frame: windows floor by floor, and with giant ( y0, y1, r, out ) columns before them."""
    trim = trim or stone
    n = max(1, round(2 * h / bay))
    for i in range(n):
        s = mix(-h, h, (i + 0.5) / n)
        for j in range(floors):
            y = y0 + j * floor
            k.box(dark, (bay * 0.5, floor * 0.62, 0.12), (s, y + floor * 0.2, 0.03), F)
            k.box(trim, (bay * 0.62, 0.28, 0.4), (s, y + floor * 0.12, 0.1), F)
            k.box(trim, (bay * 0.03 + 0.1, floor * 0.62, 0.16), (s, y + floor * 0.2, 0.08), F)
            k.box(trim, (bay * 0.62, 0.3, 0.35), (s, y + floor * 0.84, 0.1), F)
    if giant:
        a, b, r, out = giant
        for i in range(n + 1):
            k.column(stone, F, mix(-h + r, h - r, i / n), out, a, b, r, 10)
    k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, top - 1.6), (0.7, top - 1.0), (1.1, top - 0.6), (1.1, top), (0, top)], False)


def fullerton():
    # The old General Post Office at the river's mouth: grey granite, eight floors, rows of two-storey Doric columns.
    k = Kit()
    stone = mat("fu_stone", 0xC7C5BC, 0.9)
    trim = mat("fu_trim", 0xDAD8CF, 0.85)
    dark = mat("fu_dark", 0x39434A, 0.35)
    plan = ccw([(-9.3, -37.1), (-2.9, -40.3), (46.2, -36.3), (53.8, -34.1), (61.4, -17.2), (60.9, -7.6), (37.1, 7.9), (39.5, 12.7), (37.9, 22.8), (32.7, 28.6), (24.7, 33.9), (14.3, 38.3), (2.5, 40.1), (-8.9, 33), (-38.3, 40.5), (-48.7, 39.8), (-61.4, 23.4), (-59.7, 17.3), (-52.7, 4.6), (-24.6, -29)])
    k.grid(stone, [[(x, y, z) for x, z in plan] for y in (0, 33)], True, 20)
    k.poly(stone, *[(x, 33, z) for x, z in plan])
    o = out_of(plan, 0.8)
    k.grid(trim, [[(x, y, z) for x, z in o] for y in (0, 1.2)], True, 20)
    k.grid(trim, [[(x, y, z) for x, z in q] for q, y in ((plan, 1.2), (o, 1.2))], True, 20)
    for F, h in walls(plan):
        if h < 3:
            continue
        classical(k, stone, dark, dark, F, h, 1.4, 2, 4.3, 5.4, 10.6, None, trim)
        big = h > 9
        classical(k, stone, dark, dark, F, h, 10.8, 4, 3.9, 5.4, 28.0, (10.8, 26.6, 0.85, 1.3) if big else None, trim)
        if big:
            k.box(trim, (2 * h, 0.9, 2.6), (0, 10.0, 1.1), F)
            k.box(trim, (2 * h, 1.5, 2.8), (0, 26.6, 1.0), F)
        classical(k, stone, dark, dark, F, h, 28.4, 1, 4.0, 5.4, 33.6, None, trim)
        k.box(trim, (2 * h, 1.0, 0.5), (0, 33.6, -0.2), F)
    prism(k, stone, [(x * 0.72, z * 0.72) for x, z in plan], 33, 37, trim)
    return k.node("fullerton-hotel", 7.0, 0.48, 10)


def national_gallery():
    # The old Supreme Court, with its green dome, and the old City Hall beside it, with its eighteen great columns, joined by
    # a veil of glass. ( Both look over the Padang, on +z... their steps run along it. )
    k = Kit()
    stone = mat("ng_stone", 0xCDC9BD, 0.9)
    trim = mat("ng_trim", 0xDFDCD2, 0.85)
    dark = mat("ng_dark", 0x3A434A, 0.35)
    green = mat("ng_dome", 0x7FA596, 0.6)
    veil = mat("ng_veil", 0xC9B88F, 0.35, 0.4)
    O, H = (1.290230, 103.851470), 29.5
    # City Hall.
    cx, cz = own(1.290617, 103.851692, *O, H)
    k.box(stone, (130, 21, 60), (cx, 0, cz))
    for (x, z, ax, az, half) in ((0, 30, 0, 1, 65), (0, -30, 0, -1, 65), (65, 0, 1, 0, 30), (-65, 0, -1, 0, 30)):
        F = Frame((cx + x, 0, cz + z), (-az, ax), (ax, az))
        front = az == 1
        classical(k, stone, dark, dark, F, half, 1.0, 1, 4.6, 5.4, 6.2, None, trim)
        classical(k, stone, dark, dark, F, half, 6.4, 3, 4.2, 5.4, 21.4, (6.4, 18.8, 0.75, 1.2) if front else None, trim)
        if front:
            k.box(trim, (2 * half * 0.8, 1.0, 4), (0, 5.4, 1.6), F)
            k.box(trim, (2 * half, 1.6, 3.0), (0, 18.8, 1.0), F)
            for i in range(9):
                k.box(trim, (46, 0.6, 1.0), (0, 0.6 * (8 - i) - 0.1, 3.5 + i * 0.75), F)
        k.box(trim, (2 * half, 1.4, 0.6), (0, 21.2, -0.2), F)
    k.box(stone, (96, 4, 36), (cx, 21, cz - 4))
    # The Court.
    ex, ez = own(1.289768, 103.851236, *O, H)
    k.box(stone, (80, 20, 62), (ex, 0, ez))
    for (x, z, ax, az, half) in ((0, 31, 0, 1, 40), (0, -31, 0, -1, 40), (40, 0, 1, 0, 31), (-40, 0, -1, 0, 31)):
        F = Frame((ex + x, 0, ez + z), (-az, ax), (ax, az))
        classical(k, stone, dark, dark, F, half, 1.0, 1, 4.6, 4.8, 6.2, None, trim)
        classical(k, stone, dark, dark, F, half, 6.4, 3, 4.0, 4.8, 20.4, None, trim)
        k.box(trim, (2 * half, 1.3, 0.6), (0, 20.2, -0.2), F)
    F = Frame((ex, 0, ez + 31), (-1, 0), (0, 1))
    k.box(stone, (30, 6, 7), (0, 0, 2.5), F)
    for i in range(6):
        k.column(stone, F, -12.5 + 5 * i, 4.6, 6, 17.6, 0.85, 12)
    k.box(trim, (29, 1.9, 7), (0, 17.6, 2.5), F)
    k.poly(stone, F(-14, 19.5, 5.2), F(14, 19.5, 5.2), F(0, 25, 5.2))
    for s in (-1, 1):
        k.poly(trim, F(s * 14.8, 19.4, 6.2), F(0, 25.6, 6.2), F(0, 25.6, -4), F(s * 14.8, 19.4, -4))
        k.poly(trim, F(s * 14.8, 19.4, 6.2), F(0, 25.6, 6.2), F(0, 24.8, 6.2), F(s * 13.2, 19.4, 6.2))
    for i in range(7):
        k.pipe(trim, [F(-9 + i * 3, 19.6, 5.5), F(-9 + i * 3, 21.2 + 2.2 * (1 - abs(i - 3) / 3), 5.5)], 0.45, 6, 0.25)
    k.box(stone, (22, 5, 22), (ex, 20, ez))
    k.turned(stone, [(9.6, 25), (9.6, 26), (8.4, 26.2), (8.4, 34), (9.2, 34.6), (9.2, 35.4)], 32, (ex, 0, ez))
    for i in range(16):
        a = TAU * i / 16
        k.pipe(trim, [(ex + math.cos(a) * 9.0, 26, ez + math.sin(a) * 9.0), (ex + math.cos(a) * 9.0, 34.4, ez + math.sin(a) * 9.0)], 0.42, 8)
        b = a + TAU / 32
        k.pipe(dark, [(ex + math.cos(b) * 8.2, 27.5, ez + math.sin(b) * 8.2), (ex + math.cos(b) * 8.2, 32.5, ez + math.sin(b) * 8.2)], 0.65, 5)
    dome(k, green, 8.7, (ex, 35.4, ez), 0.95, 32)
    k.turned(trim, [(1.6, 43), (1.6, 46.5), (2.0, 46.9), (0.4, 48.6)], 10, (ex, 0, ez))
    dome(k, green, 4.4, (ex, 25, ez - 21), 0.9, 20)
    # The veil between them.
    x0, x1 = ex + 40, cx - 65
    if x1 > x0:
        zs = [mix(-26, 26, i / 8) for i in range(9)]
        k.grid(veil, [[(x, 23 + 2.5 * math.cos((z / 26) * 1.4), (ez + cz) / 2 + z) for z in zs] for x in (x0 - 3, x1 + 3)], False, 50)
        k.box(dark, (x1 - x0, 20, 48), ((x0 + x1) / 2, 0, (ez + cz) / 2))
    return k.node("sg-national-gallery", 7.0, 0.48, 10)


def raffles_hotel():
    # Raffles: three white floors of verandas under red tile, the main house in the middle, a wing to each side coming forward.
    # ( Its front and the drive to -x... it runs along z. )
    k = Kit()
    white = mat("rh_white", 0xF3F0E8, 0.8)
    trim = mat("rh_trim", 0xFFFDF6, 0.75)
    dark = mat("rh_dark", 0x4A4A44, 0.6)
    tile = mat("rh_tile", 0x9C5B40, 0.85)
    front = -1

    def block(x0, x1, z0, z1, tall, floors, hip=5.0, sides="NSEW"):
        k.box(white, (x1 - x0 - 4, tall, z1 - z0 - 4), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
        for (x, z, ax, az, half) in (((x0 + x1) / 2, z1, 0, 1, (x1 - x0) / 2), ((x0 + x1) / 2, z0, 0, -1, (x1 - x0) / 2), (x1, (z0 + z1) / 2, 1, 0, (z1 - z0) / 2), (x0, (z0 + z1) / 2, -1, 0, (z1 - z0) / 2)):
            F = Frame((x, 0, z), (-az, ax), (ax, az))
            n = max(2, round(2 * half / 3.4))
            fl = tall / floors
            for j in range(floors):
                y = j * fl
                for i in range(n):
                    s = mix(-half, half, (i + 0.5) / n)
                    k.arch(white, F, mix(-half, half, i / n), mix(-half, half, (i + 1) / n), y, y + fl - 0.35, s, half / n * 0.72, y + fl * 0.58, None, 0.5, 6, (0.16, 0.08))
                    k.box(dark, (1.5, fl * 0.66, 0.1), (s, y + 0.1, -1.95), F)
                    if j:
                        k.box(trim, (2 * half / n * 0.76, 0.85, 0.14), (s, y + 0.05, -0.2), F)
                k.box(trim, (2 * half + 0.5, 0.36, 2.4), (0, y + fl - 0.36, -0.9), F)
        a, b = (x1 - x0) / 2 + 1.1, (z1 - z0) / 2 + 1.1
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        m = min(a, b)
        k.grid(tile, [[(cx + sx * (a - q * m), tall + q * hip, cz + sz * (b - q * m)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q in (0, 1)], True, 20)
        k.poly(trim, *[(cx + sx * a, tall, cz + sz * b) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    block(-15, 15, -20, 20, 16.5, 3, 6.5)
    block(-13, 13, -54, -20, 13, 3)
    block(-13, 13, 20, 55, 13, 3)
    # The middle of the front, with its gable and portico.
    F = Frame((front * 15.2, 0, 0), (0, front), (front, 0)) if front > 0 else Frame((-15.2, 0, 0), (0, -1), (-1, 0))
    k.box(white, (13, 17.5, 1.6), (0, 0, -0.2), F)
    for j, y in enumerate((5.8, 11.4)):
        for s in (-4, 0, 4):
            k.box(dark, (2.0, 3.4, 0.15), (s, y + 0.7, 0.65), F)
            k.box(trim, (2.6, 0.3, 0.5), (s, y + 4.2, 0.7), F)
    k.poly(white, F(-7.4, 17.4, 0.7), F(7.4, 17.4, 0.7), F(0, 23, 0.7))
    for s in (-1, 1):
        k.poly(tile, F(s * 8, 17.2, 1.4), F(0, 23.5, 1.4), F(0, 23.5, -9), F(s * 8, 17.2, -9))
        k.poly(trim, F(s * 8, 17.2, 1.45), F(0, 23.5, 1.45), F(0, 22.7, 1.45), F(s * 7, 17.2, 1.45))
    k.box(tile, (11, 0.5, 9), (0, 5.4, 5), F)
    k.box(trim, (11.4, 0.7, 9.4), (0, 4.7, 5), F)
    for s in (-4.8, -1.8, 1.8, 4.8):
        k.column(trim, F, s, 9, 0, 4.7, 0.34, 8)
    return k.node("raffles-hotel", 5.0, 0.5, 10)


def sultan_mosque():
    # The gold-domed mosque of Kampong Glam: cream walls and pointed arches, a great onion dome at each end on a band of
    # dark glass, slim minarets at the corners. ( +x along heading 24.5. )
    k = Kit()
    wall = mat("su_wall", 0xEADFC4, 0.85)
    trim = mat("su_trim", 0xF6F0DF, 0.8)
    gold = mat("su_gold", 0xD8A032, 0.3, 0.65)
    dark = mat("su_dark", 0x2E3A34, 0.4)
    A, B = 16.0, 21.0
    k.box(wall, (2 * A, 15, 2 * B), (0, 0, 0))
    for (x, z, ax, az, half) in ((0, B, 0, 1, A), (0, -B, 0, -1, A), (A, 0, 1, 0, B), (-A, 0, -1, 0, B)):
        F = Frame((x, 0, z), (-az, ax), (ax, az))
        n = round(2 * half / 4.4)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            for y, t, w in ((0.6, 5.6, 1.35), (7.8, 5.0, 1.2)):
                pts = [(s - w, y), (s + w, y), (s + w, y + t * 0.66), (s + w * 0.72, y + t * 0.84), (s, y + t), (s - w * 0.72, y + t * 0.84), (s - w, y + t * 0.66)]
                k.poly(trim, *[F(s + (a - s) * 1.25, y + (b - y) * 1.09 - 0.1, 0.05) for a, b in pts])
                k.poly(dark, *[F(a, b, 0.1) for a, b in pts])
        for i in range(n + 1):
            k.box(trim, (0.5, 15, 0.4), (mix(-half, half, i / n), 0, 0.1), F)
        k.box(trim, (2 * half + 0.8, 0.6, 0.9), (0, 7.0, 0.1), F)
        k.cornice(trim, F, -half - 0.8, half + 0.8, [(0, 14.2), (0.8, 14.7), (0.8, 15.3), (0, 15.3)], False)
        for i in range(round(2 * half / 1.25)):
            s = mix(-half, half, (i + 0.5) / round(2 * half / 1.25))
            k.poly(trim, F(s - 0.45, 15.3, 0.3), F(s + 0.45, 15.3, 0.3), F(s + 0.45, 16.0, 0.3), F(s, 16.9, 0.3), F(s - 0.45, 16.0, 0.3))

    def minaret(x, z, y0, y1, r):
        k.turned(wall, [(r, y0), (r, y1 - 3.4)], 8, (x, 0, z))
        for y in (y0 + (y1 - y0) * 0.5, y1 - 3.6):
            k.turned(trim, [(r, y - 0.5), (r + 0.5, y), (r + 0.5, y + 0.4), (r, y + 0.4)], 8, (x, 0, z))
        k.turned(dark, [(r * 0.7, y1 - 3.2), (r * 0.7, y1 - 1.2)], 8, (x, 0, z))
        for i in range(8):
            a = TAU * i / 8
            k.pipe(trim, [(x + math.cos(a) * r * 0.85, y1 - 3.2, z + math.sin(a) * r * 0.85), (x + math.cos(a) * r * 0.85, y1 - 1.1, z + math.sin(a) * r * 0.85)], 0.12, 4)
        k.turned(trim, [(r * 1.05, y1 - 1.2), (r * 1.05, y1 - 0.8)], 8, (x, 0, z))
        dome(k, gold, r * 0.85, (x, y1 - 0.8, z), 1.3, 12, 0.18)
        k.pipe(gold, [(x, y1 + r * 0.7, z), (x, y1 + r * 0.7 + 1.4, z)], 0.07, 4)

    for x in (-A, A):
        for z in (-B, B):
            minaret(x, z, 0, 23.5, 1.5)
    for z, front in ((-B + 5, -1), (B - 5, 1)):
        # Each end: a tall porch, its dome on an eight-sided drum, a ring of dark bottles' ends under the gold.
        F = Frame((0, 0, front * (B + 2.2)), (-front, 0), (0, front))
        k.box(wall, (15, 18.4, 13), (0, 0, z + front * 0.5))
        for s, w, t in ((0, 2.6, 13.0), (-5.6, 1.1, 8.5), (5.6, 1.1, 8.5)):
            pts = [(s - w, 0.3), (s + w, 0.3), (s + w, t * 0.7), (s + w * 0.7, t * 0.87), (s, t), (s - w * 0.7, t * 0.87), (s - w, t * 0.7)]
            G = lambda a, b, d: F(a, b, d - (front * (B + 2.2) - (z + front * 7.0)) * front)  # noqa: E731,B023
            k.poly(trim, *[G(s + (a - s) * 1.18, b * 1.05, 0.05) for a, b in pts])
            k.poly(dark, *[G(a, b, 0.1) for a, b in pts])
        for x in (-7.2, 7.2):
            minaret(x, z + front * 6.4, 0, 22.5, 1.0)
        k.turned(wall, [(7.2, 18.4), (7.2, 20.2), (6.7, 20.4), (6.7, 23.4), (7.1, 23.8)], 24, (0, 0, z))
        k.turned(dark, [(7.0, 23.8), (6.9, 24.8)], 32, (0, 0, z))
        dome(k, gold, 6.7, (0, 24.8, z), 1.12, 32, 0.12, 12)
        k.turned(gold, [(0.5, 32.4), (0.65, 33.1), (0.15, 33.8)], 8, (0, 0, z))
        k.pipe(gold, [(0, 33.5, z), (0, 36, z)], 0.1, 5)
    return k.node("sultan-mosque", 5.0, 0.5, 12)


def tooth_relic():
    # The Buddha Tooth Relic Temple: a Tang hall in red and cream, five floors, dark tiled roofs one above another,
    # a small pagoda in the garden on top. ( Its length along z. )
    from tokyo import brackets, gabled, hall, skirt
    k = Kit()
    red = mat("tr_red", 0xA5382B, 0.7)
    white = mat("tr_white", 0xEBDFC6, 0.85)
    dark = mat("tr_dark", 0x3A2A24, 0.7)
    tile = mat("tr_tile", 0x5A5450, 0.7)
    green = mat("tr_green", 0x2F6A54, 0.6)
    gold = mat("tr_gold", 0xC99A3C, 0.4, 0.5)
    stone = mat("tr_stone", 0xC2BAAB, 0.9)
    k.box(stone, (33, 1.4, 79), (0, 0, 0))
    y = 1.4
    for a, b, tall, over in ((13.5, 36, 6.6, 3.0), (12.6, 34.5, 5.4, 2.6), (11.6, 32.5, 5.2, 2.6)):
        hall(k, red, white, dark, a, b, y, y + tall, 7, 17, r=0.42)
        # Between its posts: green lattice windows in red frames, over a white rail.
        for F, h, n in ((Frame((a, 0, 0), (0, 1), (1, 0)), b, 16), (Frame((-a, 0, 0), (0, -1), (-1, 0)), b, 16), (Frame((0, 0, b), (-1, 0), (0, 1)), a, 6), (Frame((0, 0, -b), (1, 0), (0, -1)), a, 6)):
            for i in range(n):
                s, w = mix(-h, h, (i + 0.5) / n), 2 * h / n
                if i % 3 != 1:
                    k.box(red, (w * 0.62, tall * 0.44, 0.16), (s, y + tall * 0.3, 0.06), F)
                    k.box(green, (w * 0.5, tall * 0.37, 0.1), (s, y + tall * 0.335, 0.14), F)
                    k.box(red, (0.12, tall * 0.37, 0.08), (s, y + tall * 0.335, 0.2), F)
                k.box(red, (w * 0.86, 0.14, 0.14), (s, y + tall * 0.2, 0.5), F)
                k.box(white, (w * 0.86, tall * 0.13, 0.08), (s, y + 0.1, 0.5), F)
        brackets(k, red, white, a, b, y + tall, step=3.2, out=1.0, high=1.0)
        skirt(k, tile, red, a + over, b + over, a - 0.8, b - 0.8, y + tall + 0.8, y + tall + 2.7, lift=0.8, rib=1.6)
        y += tall + 1.7
    # The top hall across each end, with its own great roof.
    for z in (-21, 21):
        hall(k, red, white, dark, 9.5, 8.5, y, y + 4.4, 5, 5, at=(0, z), r=0.36)
        brackets(k, red, white, 9.5, 8.5, y + 4.4, at=(0, z), step=2.6, out=1.0, high=0.9)
        skirt(k, tile, red, 12.6, 11.6, 6.2, 5.6, y + 5.2, y + 8.0, at=(0, z), lift=1.0, rib=1.3)
        gabled(k, tile, white, red, 6.6, 6.0, y + 7.9, 3.4, at=(0, z), rib=1.3, gold=gold)
    k.box(stone, (22, 0.5, 26), (0, y, 0))
    hall(k, red, white, dark, 3.2, 3.2, y + 0.5, y + 4.2, 3, 3, r=0.22)
    skirt(k, tile, red, 5.2, 5.2, 0.5, 0.5, y + 4.4, y + 7.6, lift=0.8, rib=0.9)
    k.turned(gold, [(0.5, y + 7.4), (0.7, y + 8.0), (0.3, y + 8.6), (0.35, y + 9.4), (0.05, y + 10.8)], 8)
    # Gate houses at each end: steps, doors and lanterns.
    for s in (-1, 1):
        F = Frame((0, 0, s * 36), (-s, 0), (0, s))
        for i in range(5):
            k.box(stone, (13, 0.28 * (5 - i), 0.5), (0, 0, 3.6 + i * 0.5), F)
        for x in (-4.6, 0, 4.6):
            k.box(dark, (2.6, 4.2, 0.2), (x, 1.5, 0.5), F)
            for q in (-0.7, 0.7):
                for r in range(4):
                    k.box(gold, (0.14, 0.14, 0.1), (x + q, 2.2 + r * 0.9, 0.66), F)
        k.box(red, (7, 1.6, 0.4), (0, 6.2, 0.7), F)
        k.box(gold, (6, 0.9, 0.15), (0, 6.55, 0.95), F)
    return k.node("buddha-tooth-temple", 5.0, 0.48, 10)


def st_andrews():
    # The white Gothic cathedral on its lawn: a tower and spire at the west end ( -x ), a steep-roofed nave between low aisles,
    # short arms, a polygonal east end; pinnacles everywhere.
    k = Kit()
    white = mat("sa_white", 0xF4F2EC, 0.8)
    roof = mat("sa_roof", 0x6B6F73, 0.8)
    dark = mat("sa_dark", 0x3B434B, 0.45)

    def lancet(F, s, y, w, t, d=0.08):
        pts = [(s - w, y), (s + w, y), (s + w, y + t * 0.68), (s + w * 0.62, y + t * 0.87), (s, y + t), (s - w * 0.62, y + t * 0.87), (s - w, y + t * 0.68)]
        k.poly(white, *[F(s + (a - s) * 1.3, y + (b - y) * 1.07 - 0.12, d) for a, b in pts])
        k.poly(dark, *[F(a, b, d + 0.06) for a, b in pts])

    def pinnacle(x, z, y0, y1, r=0.45):
        k.box(white, (r * 2, y1 - y0, r * 2), (x, y0, z))
        k.turned(white, [(r * 1.5, y1), (0.02, y1 + r * 6)], 4, (x, 0, z), turn=TAU / 8)

    def ridge(x0, x1, z0, half, y0, rise, along="x"):
        P = (lambda u, y, v: (u, y, v)) if along == "x" else (lambda u, y, v: (v, y, u))
        for s in (-1, 1):
            k.poly(roof, P(x0, y0 - 0.3, z0 + s * (half + 0.5)), P(x1, y0 - 0.3, z0 + s * (half + 0.5)), P(x1, y0 + rise, z0), P(x0, y0 + rise, z0))
        for x in (x0, x1):
            k.poly(white, P(x, y0 - 0.2, z0 - half), P(x, y0 - 0.2, z0 + half), P(x, y0 + rise, z0))

    # Nave, aisles, choir.
    k.box(white, (56, 15, 11), (-2, 0, 0))
    ridge(-30, 26, 0, 5.5, 15, 7)
    for s in (-1, 1):
        k.box(white, (46, 7.5, 5.5), (-6, 0, s * 8.2))
        k.poly(roof, (-29, 7.4, s * 11.3), (17, 7.4, s * 11.3), (17, 10.2, s * 5.5), (-29, 10.2, s * 5.5))
        F = Frame((-6, 0, s * 10.95), (-s, 0), (0, s))
        G = Frame((-6, 0, s * 5.5), (-s, 0), (0, s))
        for i in range(9):
            x = mix(-23, 23, (i + 0.5) / 9)
            lancet(F, x, 1.6, 0.85, 4.6)
            lancet(G, x, 10.6, 0.7, 3.4)
        for i in range(10):
            x = -6 - s * mix(-23, 23, i / 9)
            k.box(white, (0.8, 6.8, 1.3), (x, 0, s * 11.4))
            pinnacle(x, s * 11.2, 6.6, 9.0, 0.36)
            pinnacle(x, s * 5.6, 14.6, 16.6, 0.34)
    # The arms.
    k.box(white, (10, 13, 46), (11, 0, 0))
    ridge(-23, 23, 11, 5, 13, 6.5, "z")
    for s in (-1, 1):
        F = Frame((11, 0, s * 23), (-s, 0), (0, s))
        lancet(F, 0, 3, 1.5, 9)
        for q in (-3.2, 3.2):
            lancet(F, q, 3, 0.8, 6.5)
        for q in (-5, 5):
            pinnacle(11 + q, s * 22.8, 0, 16.5, 0.6)
        k.box(white, (7, 5, 7), (11, 0, s * 26.5))
        k.poly(roof, (7, 5, s * 30.2), (15, 5, s * 30.2), (11, 8.4, s * 30.2))
        for t in (-1, 1):
            k.poly(roof, (11 + t * 4, 5, s * 30.3), (11, 8.4, s * 30.3), (11, 8.4, s * 23), (11 + t * 4, 5, s * 23))
    apse = [(26 + math.cos(t) * 8, math.sin(t) * 5.6) for t in (-1.5708, -0.9, -0.3, 0.3, 0.9, 1.5708)]
    k.grid(white, [[(x, y, z) for x, z in apse] for y in (0, 14)], False, 15)
    k.grid(roof, [[(x, 14, z) for x, z in apse], [(26, 20, 0)] * 6], False, 15)
    for p, q in zip(apse, apse[1:]):
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        L = math.dist(p, q)
        t = ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
        lancet(Frame((m[0], 0, m[1]), t, (t[1], -t[0])), 0, 3, 0.8, 8)
        pinnacle(*p, 0, 15.6, 0.45)
    # The tower and its spire.
    X, W = -33.0, 4.6
    k.box(white, (2 * W, 31, 2 * W), (X, 0, 0))
    for i in range(4):
        F = Frame((X, 0, 0), (1, 0), (0, 1))
        G = around(TAU * i / 4, W)
        F = lambda s, y, d=0.0, G=G: (G(s, y, d)[0] + X, y, G(s, y, d)[2])  # noqa: E731
        lancet(F, 0, 6, 1.5, 8)
        for s in (-1.7, 1.7):
            lancet(F, s, 19.5, 0.85, 8.5)
        k.box(white, (2 * W + 0.8, 0.6, 0.5), (0, 17, 0.1), F)
        k.box(white, (2 * W + 1.0, 0.8, 0.7), (0, 30.4, 0.1), F)
        for q in (-1, 1):
            k.box(white, (1.3, 27, 1.1), (q * (W - 0.3), 0, 0.3), F)
        # Gabled lights at the spire's foot.
        k.poly(white, F(-1.2, 31, -0.7), F(1.2, 31, -0.7), F(1.2, 35, -0.7), F(0, 37.6, -0.7), F(-1.2, 35, -0.7))
        k.poly(dark, F(-0.6, 31.5, -0.6), F(0.6, 31.5, -0.6), F(0.6, 34.4, -0.6), F(0, 35.8, -0.6), F(-0.6, 34.4, -0.6))
    for sx in (-1, 1):
        for sz in (-1, 1):
            pinnacle(X + sx * W, sz * W, 27, 34.5, 0.75)
    k.turned(white, [(4.5, 31.2), (0.12, 62.5)], 8, (X, 0, 0), turn=TAU / 16)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(white, [(X + math.cos(a) * 4.5, 31.2, math.sin(a) * 4.5), (X, 62.5, 0)], [0.24, 0.08], 4, caps=False)
    k.pipe(dark, [(X, 62, 0), (X, 65, 0)], 0.09, 4)
    k.box(dark, (0.12, 0.14, 1.3), (X, 64, 0))
    k.box(white, (6, 7, 8), (X - 7, 0, 0))
    ridge(X - 10.2, X - 4, 0, 4, 7, 4)
    lancet(Frame((X - 10.05, 0, 0), (0, -1), (-1, 0)), 0, 0.3, 1.5, 6.4)
    return k.node("st-andrews-cathedral", 5.0, 0.52, 12)


def hill_street():
    # The old police station with nine hundred and twenty-seven windows, every shutter painted: six floors, green to red.
    k = Kit()
    wall = mat("hs_wall", 0xD9D4C8, 0.85)
    trim = mat("hs_trim", 0xEDEAE1, 0.8)
    dark = mat("hs_glass", 0x3A4348, 0.4)
    paint = [mat("hs_paint%d" % i, c, 0.6) for i, c in enumerate((0x3E9A56, 0x3A7FB5, 0x5B4FA0, 0xC9473F, 0xE0852F, 0xE6C23A))]
    plan = ccw([(-44, 23), (-51.5, 15), (-51.5, -49.9), (-38.7, -50), (-39.1, 0.2), (-10, 0.2), (-10, -5), (1.5, -5), (1.7, -1.9), (48.9, -2), (51.3, 0), (51.5, 50), (-17.5, 49.5), (-26, 41)])
    fl, floors = 4.1, 6
    top = 1.5 + fl * floors
    k.grid(wall, [[(x, y, z) for x, z in plan] for y in (0, top)], True, 20)
    k.poly(wall, *[(x, top, z) for x, z in plan])
    for F, h in walls(plan):
        if h < 2:
            continue
        n = max(1, round(2 * h / 2.9))
        for j in range(floors):
            y = 1.5 + j * fl
            for i in range(n):
                s = mix(-h, h, (i + 0.5) / n)
                if j == 0:
                    k.box(dark, (1.7, 3.1, 0.1), (s, 0.3, 0.03), F)
                    continue
                k.box(dark, (1.0, 2.1, 0.08), (s, y + 0.9, 0.03), F)
                for q in (-1, 1):
                    k.box(paint[j - 1], (0.62, 2.2, 0.1), (s + q * 0.86, y + 0.85, 0.12), F)
            if j:
                k.box(trim, (2 * h + 0.3, 0.3, 0.5), (0, y - 0.05, 0.1), F)
            if j in (2, 4) and h > 8:
                k.box(trim, (2 * h * 0.55, 1.0, 1.5), (0, y + 0.1, 0.7), F)
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, top - 0.6), (0.9, top - 0.1), (0.9, top + 0.5), (0, top + 0.5)], False)
        k.box(wall, (2 * h, 1.3, 0.4), (0, top + 0.4, -0.2), F)
    return k.node("old-hill-street", 5.0, 0.52, 8)


BUILD = {
    "marina-bay-sands": marina_bay_sands, "artscience-museum": artscience, "merlion": merlion, "esplanade": esplanade, "singapore-flyer": flyer, "supertree-grove": supertrees,
    "flower-dome": flower_dome, "cloud-forest": cloud_forest, "fullerton-hotel": fullerton, "sg-national-gallery": national_gallery, "raffles-hotel": raffles_hotel,
    "sultan-mosque": sultan_mosque, "buddha-tooth-temple": tooth_relic, "st-andrews-cathedral": st_andrews, "old-hill-street": hill_street,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

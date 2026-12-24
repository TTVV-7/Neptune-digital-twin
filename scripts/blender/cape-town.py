"""Cape Town's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=cape-town bl/bin/python scripts/blender/cape-town.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Frame, Kit, SIDES, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, portico, rail, statue, tone  # noqa: E402
from towers import banded, ccw, fins, out_of, oval, prism, walls  # noqa: E402

FLAG = (0xD8352A, 0xF4F4F0, 0x1F8A5A, 0xF4F4F0, 0x24408E)


def clock(k, F, s, y, r, d=0.1):
    k.poly(tone("clk_face", 0xF6F2E4, 0.6), *disc(F, r, d + 0.1, s, y, 18))
    k.grid(tone("clk_rim", 0x3A3A36, 0.6), [disc(F, q, d + e, s, y, 18) for q, e in ((r * 1.14, 0), (r * 1.14, 0.22), (r * 0.96, 0.22))], True, 25)
    for a, q in ((1.1, 0.8), (2.4, 0.55)):
        k.pipe(tone("clk_rim", 0x3A3A36, 0.6), [F(s, y, d + 0.18), F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.18)], r * 0.05, 4)


def clipped(shape, box):
    """A flat shape ( s, y ) cut to an oblong ( s0, s1, y0, y1 )."""
    s0, s1, y0, y1 = box
    for axis, edge, keep in ((0, s0, 1), (0, s1, -1), (1, y0, 1), (1, y1, -1)):
        out = []
        for a, b in zip(shape, shape[1:] + shape[:1]):
            p, q = (a[axis] - edge) * keep, (b[axis] - edge) * keep
            if p >= 0:
                out.append(a)
            if p * q < 0:
                t = p / (p - q)
                out.append((mix(a[0], b[0], t), mix(a[1], b[1], t)))
        shape = out
        if len(shape) < 3:
            return []
    return shape


def city_hall():
    # 1905: honey-coloured stone, a portico over the balcony Mandela spoke from, French roofs at the corners and a clock tower of five stages.
    k = Kit()
    stone, trim, pane, slate, copper = tone("ch_stone", 0xD2A862), tone("ch_trim", 0xE8CB92), glass(0x3E454B), tone("ch_slate", 0x5E6468), tone("ch_lead", 0x9AA39A, 0.7)
    rows = [(0, 6.2, "arch"), (6.2, 13.6, "arch"), (13.6, 18.4, "sq")]
    mass(k, stone, trim, pane, (-19, 21, -39, 40), rows, 4.6, 0.44, 0.6, slate, 1.7, (6.2, 18.4, 0.42))
    hipped(k, slate, (-16, 18, -36, 37), 18.6, 24, 9)
    for e in (-1, 1):
        z = sorted((1 + e * 28.4, 1 + e * 41.4))
        mass(k, stone, trim, pane, (12, 26, *z), rows, 4.4, 0.44, 0.6, None, 1.4, (0, 18.4, 0.5))
        hipped(k, slate, (12.6, 25.4, z[0] + 0.6, z[1] - 0.6), 18.8, 27.5, 3.2)
        F = facing(26, (z[0] + z[1]) / 2, 1, 0)
        k.arch(trim, F, -2.6, 2.6, 18.6, 24.4, 0, 1.2, 21.6, 19.8, 0.8, 8, (0.4, 0.3), pane)
        k.poly(trim, F(-2.6, 24.4), F(2.6, 24.4), F(0, 26.4))
        for a in (15.2, 22.8):
            k.pipe(copper, [(a, 27.4, sum(z) / 2), (a, 30.4, sum(z) / 2)], [0.14, 0.03], 4)
    # The middle: the balcony on its arches, tall columns over it, the pediment.
    mass(k, stone, trim, pane, (14, 23.6, -10, 12), rows + [(18.4, 20.4, "blank")], 4.4, 0.5, 0.7, slate, 1.2)
    F = facing(23.6, 1, 1, 0)
    for i in range(5):
        k.arch(trim, F, -11 + i * 4.4, -6.6 + i * 4.4, 0, 6.4, -8.8 + i * 4.4, 1.5, 4.0, 0, 3.6, 8, (0.3, 0.2), None)
    k.box(trim, (22.4, 0.6, 4.4), (0, 6.3, 2.0), F)
    rail(k, trim, F, -11, 11, 6.9, 1.1, 4.0, 0.8)
    for i in range(6):
        k.column(trim, F, -10 + i * 4, 2.6, 6.9, 17.4, 0.6, 10)
    k.box(trim, (22.6, 1.9, 3.8), (0, 17.4, 1.9), F)
    G = lambda s, y, d=0.0: F(s, y, d + 3.6)  # noqa: E731
    k.poly(stone, G(-11.6, 19.3), G(11.6, 19.3), G(0, 24.2))
    k.relief(trim, G, -6.4, 6.4, 19.6, 22.4, 26, 5, lambda s, y: 0.05 + 0.5 * max(0, 1 - abs(s) / 6.4 - (y - 19.6) / 6) ** 0.4 * abs(math.sin(s * 2.1)))
    for e in (-1, 1):
        k.add(trim, [G(e * 12, 19.3, 0.5), G(e * 12, 20, 0.5), G(0, 25.2, 0.5), G(0, 24.3, 0.5), G(e * 12, 20, -8), G(0, 25.2, -8)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
    # The tower.
    x, z = 4, 1
    y = 18.4
    for w, y1, kind in ((5.6, 30.5, "arch"), (4.9, 37.0, "clock"), (4.2, 45.5, "open")):
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            if kind == "arch":
                front(k, stone, trim, pane, T, -w, w, [(y, 24, "blank"), (24, y1, "arch")], w, 0.42, 0.6, (24, y1, 0.45))
            elif kind == "clock":
                k.poly(stone, T(-w, y), T(w, y), T(w, y1), T(-w, y1))
                clock(k, T, 0, (y + y1) / 2 + 0.2, 2.1)
            else:
                k.arch(stone, T, -w, w, y, y1, 0, 1.8, y + 5.2, y + 0.8, 0.9, 8, (0.35, 0.25), tone("shade", 0x4A3F30))
                for e in (-1, 1):
                    k.column(trim, T, e * 2.7, 0.5, y + 0.6, y1 - 1.2, 0.36, 8)
            ledge(k, trim, T, -w - 0.7, w + 0.7, y1 - 0.5, 0.8, 0.9)
            pinnacle_at = T(w, y1, 0)
            k.turned(trim, [(0.5, y1), (0.5, y1 + 1.2), (0.7, y1 + 1.4), (0.2, y1 + 2.8), (0.03, y1 + 3.4)], 6, (pinnacle_at[0], 0, pinnacle_at[2]))
        k.poly(stone, *[(x + a * w, y1, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        y = y1
    k.turned(stone, [(3.5, 45.5), (3.5, 50.4)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        T = facing(x + math.cos(TAU * i / 8) * 3.24, z + math.sin(TAU * i / 8) * 3.24, math.cos(TAU * i / 8), math.sin(TAU * i / 8))
        k.poly(tone("shade", 0x4A3F30), *[T(s, v, 0.05) for s, v in ((-0.7, 46.4), (0.7, 46.4), (0.7, 48.6), (0.4, 49.2), (-0.4, 49.2), (-0.7, 48.6))])
        k.column(trim, T, 1.34, 0.35, 45.8, 49.8, 0.24, 6)
    k.turned(trim, [(3.5, 50.2), (4.2, 50.5), (4.2, 50.9), (3.3, 51.1)], 16, (x, 0, z), angle=25)
    cupola(k, stone, (x, z), 3.2, 51.0, 4.2, 8, trim, 4.4, trim, 16)
    return k.node("city-hall-cape-town", 7.0, 0.45, 12)


RAMPARTS = [(71, -35), (79, -2), (93, -6), (116, 23), (112, 29), (78, 37), (70, 26), (17, 64), (26, 77), (2, 111), (-22, 76), (-14, 65), (-67, 26), (-75, 38), (-116, 25), (-90, -7), (-77, -4), (-56, -66), (-69, -70), (-70, -111), (-31, -97), (-31, -83), (34, -83), (34, -96), (74, -111), (73, -69), (60, -65)]


def castle():
    # The Castle of Good Hope, 1679: a star of five bastions in dark stone, low yellow ranges round its courts, a bell over its gate.
    k = Kit()
    rock = [tone("cg_rock%d" % i, c, 0.95) for i, c in enumerate((0x7D7264, 0x6F6558, 0x8B7F6E))]
    cap, turf, yard, lawn = tone("cg_cap", 0x9A8D78), tone("cg_turf", 0x7E8C54), tone("cg_yard", 0xB5A892), tone("cg_lawn", 0x6D9A48)
    wall, trim, green, roof = tone("cg_yellow", 0xE3B95A), tone("cg_trim", 0xF1DDA8), tone("cg_green", 0x2F5A40), tone("cg_roof", 0x8A7F72)
    pts = ccw(RAMPARTS)
    H = 7.6
    foot, top = out_of(pts, 0.9), pts
    rnd = random.Random(2)
    n = len(pts)
    for i in range(n):
        a, b, c, d = foot[i], foot[(i + 1) % n], top[(i + 1) % n], top[i]
        m = max(1, round(math.dist(a, b) / 9))
        for j in range(m):
            for r in range(3):
                q = lambda u, v, a=a, b=b, c=c, d=d: (mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v), -0.4 + v * (H + 0.4), mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v))  # noqa: E731
                k.poly(rock[rnd.randrange(3)], q(j / m, r / 3), q((j + 1) / m, r / 3), q((j + 1) / m, (r + 1) / 3), q(j / m, (r + 1) / 3))
    lip, back = out_of(pts, 0.25), out_of(pts, -1.0)
    k.grid(cap, [[(x, y, z) for x, z in r] for r, y in ((pts, H - 0.3), (lip, H - 0.3), (lip, H + 0.1), (pts, H + 0.1), (pts, H + 1.3), (back, H + 1.3), (back, H))], True, 20)
    # The walk behind the parapet: over the whole star, but for its courts.
    court = [(60, -30), (62, 20), (17, 51), (-14, 51), (-58, 18), (-66, -4), (-48, -64), (-30, -72), (34, -72), (50, -58)]
    inner = ccw(court)
    deck = ccw(back)
    k.grid(wall, [[(x, 0, z) for x, z in inner], [(x, H, z) for x, z in inner]], True, 20)
    # (The deck as a fan of quads from each of the star's points to the court's nearest.)
    near = [min(range(len(inner)), key=lambda j: math.dist(p, inner[j])) for p in deck]
    m = len(inner)
    for i in range(n):
        p, q, a, b = deck[i], deck[(i + 1) % n], near[i], near[(i + 1) % n]
        tri = [(p, H), (q, H)]
        j = b
        while True:
            tri.append((inner[j], H))
            if j == a:
                break
            j = (j - 1) % m
        k.poly(turf if math.dist(p, inner[a]) > 24 or math.dist(q, inner[b]) > 24 else yard, *[(x, y, z) for (x, z), y in tri])
    k.poly(yard, *[(x, 0.25, z) for x, z in inner])
    k.poly(lawn, (-46, 0.3, 4), (-10, 0.3, 28), (6, 0.3, 36), (24, 0.3, 34), (-40, 0.3, -8))
    k.poly(lawn, (-34, 0.3, -56), (-44, 0.3, -30), (20, 0.3, 6), (40, 0.3, -10), (36, 0.3, -56))

    def house(a, b, deep, h, bay=4.6):
        """A yellow range from a to b, `deep` to the right of that, green shutters, a flat roof behind a parapet."""
        w = math.dist(a, b)
        t = ((b[0] - a[0]) / w, (b[1] - a[1]) / w)
        o = (t[1], -t[0])
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        for s, d in ((1, 0), (-1, deep)):
            F = Frame((mid[0] - o[0] * d, 0, mid[1] - o[1] * d), (t[0] * s, t[1] * s), (o[0] * s, o[1] * s))
            front(k, wall, trim, glass(0x3A4245), F, -w / 2, w / 2, [(0, h * 0.5, "sq"), (h * 0.5, h - 0.9, "sq"), (h - 0.9, h, "blank")], bay, 0.3, 0.3, None, False)
            for i in range(max(1, round(w / bay))):
                c = -w / 2 + (i + 0.5) * w / max(1, round(w / bay))
                for y in (h * 0.1, h * 0.5 + (h * 0.5 - 0.9) * 0.2):
                    for e in (-1, 1):
                        k.box(green, (0.62, h * 0.29, 0.1), (c + e * 1.02, y, 0.04), F)
            ledge(k, trim, F, -w / 2 - 0.2, w / 2 + 0.2, h - 0.5, 0.5, 0.3)
        for e in (-1, 1):
            c = (mid[0] + t[0] * e * w / 2 - o[0] * deep / 2, mid[1] + t[1] * e * w / 2 - o[1] * deep / 2)
            S = facing(c[0], c[1], t[0] * e, t[1] * e)
            k.poly(wall, S(-deep / 2, 0), S(deep / 2, 0), S(deep / 2, h), S(-deep / 2, h))
        p = [a, b, (b[0] - o[0] * deep, b[1] - o[1] * deep), (a[0] - o[0] * deep, a[1] - o[1] * deep)]
        k.poly(roof, *[(x, h - 0.4, z) for x, z in p])

    for a, b in zip(inner, inner[1:] + inner[:1]):
        if math.dist(a, b) > 30:
            w = math.dist(a, b)
            t = ((b[0] - a[0]) / w, (b[1] - a[1]) / w)
            # (Set in from the wall, looking into the court.)
            i = (-t[1], t[0])
            e = 5
            p, q = (a[0] + t[0] * e + i[0] * 8, a[1] + t[1] * e + i[1] * 8), (b[0] - t[0] * e + i[0] * 8, b[1] - t[1] * e + i[1] * 8)
            house(q, p, 7.6, 10.6)
    # The Kat across the middle, higher, with the balcony at its front.
    house((-50, -21), (38, 34), 10, 12.4)
    w = math.dist((-50, -21), (38, 34))
    t = (88 / w, 55 / w)
    K = Frame((-6, 0, 6.5), t, (t[1], -t[0]))
    k.box(tone("cg_step", 0xA59A88), (9, 2.4, 3.4), (0, 0, 1.7), K)
    for i in range(6):
        k.box(tone("cg_step", 0xA59A88), (7 + i * 0.7, 2.4 - i * 0.4 - 0.4, 0.45), (0, 0, 3.6 + i * 0.45), K)
    for i in range(4):
        k.column(trim, K, -3.8 + i * 2.53, 3.0, 2.4, 6.4, 0.24, 8)
    k.box(trim, (9.2, 0.5, 3.6), (0, 6.4, 1.8), K)
    rail(k, green, K, -4.2, 4.2, 2.4, 1.0, 3.3, 0.6)
    # The gate: pale pillars and a pediment in the dark wall, a bell tower over it.
    P = facing(71.5, -25, 0.971, -0.237)
    k.box(wall, (13, 10.6, 9), (0, 0, -4.2), P)
    for e in (-1, 1):
        for q in (3.0, 4.6):
            k.column(trim, P, e * q, 0.7, 0, 7.4, 0.42, 8)
    k.poly(tone("shade", 0x2F2A24), *[P(s, y, 0.34) for s, y in [(-1.9, 0), (1.9, 0), (1.9, 4.0)] + [(1.9 * math.cos(math.pi * i / 8), 4 + 1.9 * math.sin(math.pi * i / 8)) for i in range(1, 8)] + [(-1.9, 4.0)]])
    k.box(trim, (12.4, 1.2, 1.4), (0, 7.4, 0.6), P)
    k.poly(trim, P(-6.2, 8.6, 1.2), P(6.2, 8.6, 1.2), P(0, 11.4, 1.2))
    for e in (-1, 1):
        k.poly(trim, P(e * 6.2, 8.6, 1.2), P(0, 11.4, 1.2), P(0, 11.4, -1), P(e * 6.2, 8.6, -1))
    c = P(0, 0, -4.2)
    k.turned(wall, [(3.0, 10.4), (3.0, 12.6), (3.3, 12.7), (3.3, 13.0), (2.4, 13.1)], 8, (c[0], 0, c[2]), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(c[0] + math.cos(a) * 2.0, 13, c[2] + math.sin(a) * 2.0), (c[0] + math.cos(a) * 2.0, 16, c[2] + math.sin(a) * 2.0)], 0.24, 6)
    k.turned(tone("cg_bell", 0x6B5A35, 0.5, 0.5), [(0.8, 13.7), (0.5, 14.7), (0.1, 15.0)], 10, (c[0], 0, c[2]))
    k.turned(trim, [(2.3, 15.9), (2.6, 16.1), (2.6, 16.5)], 8, (c[0], 0, c[2]), angle=20)
    cupola(k, green, (c[0], c[2]), 2.4, 16.5, 2.2, 0, None, 1.2, trim, 12)
    flagpole(k, (92, H, 14), 12, FLAG, w=4.4, t=2.8)
    return k.node("castle-of-good-hope", 9.0, 0.45, 10)


def clock_tower():
    # The port captain's tower, 1882: eight sides of dark red with white lines and window frames, a grey pointed roof, on the quay.
    k = Kit()
    red, white, grey, pane, stone = tone("ct_red", 0xA62A24), tone("ct_white", 0xF1EEE6), tone("ct_grey", 0x7E868C), glass(0x39424A), tone("ct_stone", 0x8D857A)
    turn = TAU / 16

    def stage(r, y0, y1, lights, m=red):
        k.turned(m, [(r, y0), (r, y1)], 8, turn=turn, angle=15)
        for i in range(8):
            a = TAU * i / 8
            d = r * math.cos(TAU / 16)
            F = facing(math.cos(a) * d, math.sin(a) * d, math.cos(a), math.sin(a))
            w = r * math.sin(TAU / 16)
            for e in (-1, 1):
                k.box(white, (0.26, y1 - y0, 0.14), (e * (w - 0.14), y0, 0.03), F)
            for y, h in lights:
                s = 0.62
                k.poly(white, *[F(p, q, 0.06) for p, q in ((-s - 0.22, y - 0.2), (s + 0.22, y - 0.2), (s + 0.22, y + h + 0.1), (0, y + h + 0.75), (-s - 0.22, y + h + 0.1))])
                k.poly(pane, *[F(p, q, 0.1) for p, q in ((-s, y), (s, y), (s, y + h), (0, y + h + 0.45), (-s, y + h))])
                k.box(white, (0.08, h, 0.06), (0, y, 0.13), F)
        k.turned(white, [(r, y1 - 0.35), (r + 0.4, y1 - 0.2), (r + 0.4, y1 + 0.15), (r - 0.1, y1 + 0.2)], 8, turn=turn, angle=15)

    k.turned(stone, [(5.2, -0.5), (5.0, 1.2), (4.7, 1.3)], 8, turn=turn, angle=15)
    k.poly(stone, *[(math.cos(turn + TAU * i / 8) * 4.7, 1.3, math.sin(turn + TAU * i / 8) * 4.7) for i in range(8)])
    stage(4.5, 1.2, 6.2, [(2.4, 2.0)])
    stage(4.3, 6.2, 11.4, [(7.4, 2.2)])
    # The gallery all round, and the smaller room over it.
    k.turned(white, [(4.3, 11.3), (5.3, 11.5), (5.3, 11.7), (3.2, 11.75)], 8, turn=turn, angle=15)
    for i in range(8):
        a = TAU * i / 8
        d = 5.15 * math.cos(TAU / 16)
        rail(k, white, facing(math.cos(a) * d, math.sin(a) * d, math.cos(a), math.sin(a)), -1.95, 1.95, 11.7, 1.0, 0, 0.42)
    stage(3.2, 11.7, 15.4, [(12.9, 1.3)])
    for i in range(4):
        a = TAU * i / 4
        d = 3.2 * math.cos(TAU / 16) + 0.12
        clock(k, facing(math.cos(a) * d, math.sin(a) * d, math.cos(a), math.sin(a)), 0, 13.7, 1.0)
    k.turned(grey, [(3.8, 15.4), (2.9, 16.4), (1.7, 17.8), (1.0, 19.2)], 8, turn=turn, angle=15)
    k.turned(white, [(1.0, 19.1), (1.0, 20.2), (1.35, 20.3)], 8, turn=turn, angle=15)
    k.turned(grey, [(1.35, 20.3), (0.7, 21.2), (0.08, 22.6), (0.05, 24)], 8, turn=turn, angle=15)
    return k.node("clock-tower-cape-town", 4.0, 0.5, 14)


def zeitz_mocaa():
    # A grain silo of 1924: its tower of raw concrete with bulging windows of faceted glass set into the frame's upper floors, and forty-two tubes of concrete beside it.
    k = Kit()
    conc, dark, steel, pane = tone("zm_conc", 0xA9A49A), tone("zm_dark", 0x8D887E), tone("zm_steel", 0x33383C, 0.5, 0.3), glass(0x5F87A8)
    lit = glass(0x86A9C2)
    x0, x1, z0, z1 = -18.5, 18.5, -31, -14
    top, sill = 57, 33
    k.poly(conc, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))
    for i, (ax, az) in enumerate(SIDES):
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        F = facing(ax * 18.5, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
        # The plain shaft, grooved, tall thin windows low down.
        n = 3 if ax else 6
        w = 2 * h / n
        k.poly(conc, F(-h, 0), F(h, 0), F(h, sill), F(-h, sill))
        for j in range(n + 1):
            k.box(dark, (1.0, top, 0.7), (-h + j * w, 0, 0.1), F)
        for j in range(n):
            c = -h + (j + 0.5) * w
            k.poly(steel, F(c - 1.0, 0.4, 0.06), F(c + 1.0, 0.4, 0.06), F(c + 1.0, 8, 0.06), F(c - 1.0, 8, 0.06))
            for y in (12, 18, 24):
                k.poly(steel, F(c - 0.5, y, 0.06), F(c + 0.5, y, 0.06), F(c + 0.5, y + 2.6, 0.06), F(c - 0.5, y + 2.6, 0.06))
        # Pillow windows: each a bulge of flat panes.
        rows = 4
        hh = (top - 1.6 - sill) / rows
        for r in range(rows):
            y = sill + r * hh
            k.box(dark, (2 * h, 1.0, 0.7), (0, y - 0.5, 0.1), F)
            for j in range(n):
                a, b = -h + j * w + 0.6, -h + (j + 1) * w - 0.6
                cols, lines = 4, 4
                P = lambda u, v, a=a, b=b, y=y: F(mix(a, b, u), mix(y + 0.6, y + hh - 0.6, v), -0.2 + 1.5 * (1 - (2 * u - 1) ** 2) ** 0.5 * (1 - (2 * v - 1) ** 2) ** 0.5)  # noqa: E731
                g = [[P(u / cols, v / lines) for u in range(cols + 1)] for v in range(lines + 1)]
                for p in range(lines):
                    for q in range(cols):
                        A, B, C, D = g[p][q], g[p][q + 1], g[p + 1][q + 1], g[p + 1][q]
                        if (p + q) % 2:
                            k.poly(pane, A, B, C)
                            k.poly(lit, A, C, D)
                        else:
                            k.poly(lit, A, B, D)
                            k.poly(pane, B, C, D)
                for p in range(lines + 1):
                    k.pipe(steel, g[p], 0.09, 4, caps=False)
                for q in range(cols + 1):
                    k.pipe(steel, [g[p][q] for p in range(lines + 1)], 0.09, 4, caps=False)
        k.box(conc, (2 * h + 1.2, 1.7, 1.0), (0, top - 1.1, 0.2), F)
    k.box(conc, (14, 4, 9), (0, top, -22))
    for a in (-8, 0, 8):
        k.box(steel, (0.3, 3, 0.3), (a, top, -16))
    # The tubes: seven along, six across, their round sides out, and a glass room on their roof.
    R = 3.2
    for i in range(5):
        for j in range(7):
            if i in (0, 4) or j == 6:
                x, z = -12.8 + i * 6.4, -10.6 + j * 6.4
                k.turned(conc, [(R, 0), (R, 30)], 14, (x, 0, z))
                k.turned(dark, [(R + 0.12, 29.4), (R + 0.12, 30.3), (R - 0.3, 30.3)], 14, (x, 0, z), angle=20)
    k.box(conc, (25.6, 30.2, 38), (0, 0, 7.8))
    k.facade(steel, lit, facing(13.4, 9, 1, 0), -18, 18, 30.3, 34.5, 12, 1, (0.05, 0.08), 0.1)
    k.facade(steel, lit, facing(-13.4, 9, -1, 0), -18, 18, 30.3, 34.5, 12, 1, (0.05, 0.08), 0.1)
    k.facade(steel, lit, facing(0, 27, 0, 1), -13.4, 13.4, 30.3, 34.5, 9, 1, (0.05, 0.08), 0.1)
    k.box(steel, (28, 0.5, 37.4), (0, 34.5, 9))
    # The sawtooth canopy at the door.
    for i in range(6):
        a = -15 + i * 6
        F = facing(0, -31, 0, -1)
        k.add(steel, [F(a - 3, 4.6), F(a + 3, 4.6), F(a + 3, 7.6), F(a - 3, 4.6, 4.5), F(a + 3, 4.6, 4.5), F(a + 3, 7.6, 4.5)], [(0, 1, 2), (3, 4, 5), (0, 2, 5, 3), (1, 2, 5, 4), (0, 1, 4, 3)], 10)
    return k.node("zeitz-mocaa", 7.0, 0.45, 12)


def lighthouse():
    # Green Point, 1824: a square white tower with red stripes slanting round it, on a white house by the sea.
    k = Kit()
    white, red, pane, roof, grey = tone("lh_white", 0xF6F4EE), tone("lh_red", 0xD2262A), glass(0x39434A), tone("lh_roof", 0x8E9599), tone("lh_iron", 0x5F666B, 0.5, 0.4)
    mass(k, white, white, pane, (-10.5, 10.5, -4.2, 4.2), [(0, 4.4, "sq")], 3.4, 0.36, 0.3, roof, 0.8, None)
    hipped(k, roof, (-10.2, 4, -4, 4), 5.0, 7.0, 3.8)
    for e in (-1, 1):
        k.box(red, (21.2, 0.35, 0.2), (0, 0.6, 4.25 * e))
    # The tower: narrower as it goes up.
    x, w0, w1, y1 = 5.6, 3.7, 2.7, 16.4
    for ax, az in SIDES:
        def F(s, y, d=0.0, ax=ax, az=az):
            w = mix(w0, w1, y / y1)
            return facing(x + ax * w, az * w, ax, az)(s * w, y, d)
        k.poly(white, F(-1, 0), F(1, 0), F(1, y1), F(-1, y1))
        for i in range(-1, 5):
            a = -1.0 + i * 5.4
            shape = clipped([(-1, a), (1, a + 7.6), (1, a + 10.3), (-1, a + 2.7)], (-1, 1, 0, y1 - 0.2))
            if shape:
                k.poly(red, *[F(s, y, 0.05) for s, y in shape])
        for y in (6.4, 11.6):
            k.poly(white, *[F(s, v, 0.08) for s, v in ((-0.26, y - 0.2), (0.26, y - 0.2), (0.26, y + 1.7), (-0.26, y + 1.7))])
            k.poly(pane, *[F(s, v, 0.12) for s, v in ((-0.18, y), (0.18, y), (0.18, y + 1.5), (-0.18, y + 1.5))])
        G = facing(x + ax * 3.3, az * 3.3, ax, az)
        k.box(white, (7.2, 0.5, 1.4), (0, y1 - 0.4, -0.5), G)
        rail(k, white, G, -3.3, 3.3, y1 + 0.1, 1.0, 0.05, 0.55)
    k.poly(white, *[(x + a * 3.4, y1 + 0.1, b * 3.4) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.turned(white, [(1.7, y1), (1.7, y1 + 1.6), (1.95, y1 + 1.7)], 12, (x, 0, 0), angle=20)
    k.turned(glass(0xCFE3EA), [(1.55, y1 + 1.6), (1.55, y1 + 3.6)], 12, (x, 0, 0), angle=20)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(white, [(x + math.cos(a) * 1.6, y1 + 1.6, math.sin(a) * 1.6), (x + math.cos(a) * 1.6, y1 + 3.6, math.sin(a) * 1.6)], 0.06, 4)
    k.turned(tone("lh_lens", 0xFFF3C4, 0.3), [(0.5, y1 + 1.7), (0.7, y1 + 2.6), (0.5, y1 + 3.5)], 10, (x, 0, 0))
    k.turned(white, [(1.95, y1 + 3.6), (1.6, y1 + 4.2), (0.7, y1 + 4.9), (0.25, y1 + 5.1), (0.25, y1 + 5.5), (0.02, y1 + 6.6)], 12, (x, 0, 0), angle=40)
    return k.node("green-point-lighthouse", 4.0, 0.5, 14)


def stadium():
    # 2009: a bowl in a skin of pale woven glass cloth, its rim rising and falling, a roof of glass hung from it like a wheel on its side. x along the pitch.
    k = Kit()
    skin, line, steel, roof, conc = tone("cs_skin", 0xE4E6E6, 0.6), tone("cs_line", 0xC9CDCF, 0.6), tone("cs_steel", 0xAAB0B4, 0.45, 0.3), tone("cs_roof", 0xBFD0D8, 0.35, 0.1), tone("cs_conc", 0xC2BFB8)
    seats = [tone("cs_s%d" % i, c, 0.8) for i, c in enumerate((0xE6E6E2, 0x9AA0A4, 0xC4C8CA, 0x7C8388))]
    N = 96
    A, B = 139, 132.5
    rim = lambda t: 41.5 + 6.0 * math.cos(2 * t)  # noqa: E731

    def at(t, q, y):
        return (math.cos(t) * A * q, y, math.sin(t) * B * q)

    # The skin: seven bands, each a little further out than the one under it, bent like a bowl.
    bands = 14
    prof = [(0.845 + 0.155 * math.sin(v / bands * math.pi / 2) ** 0.8, v / bands) for v in range(bands + 1)]
    for j in range(bands):
        (q0, v0), (q1, v1) = prof[j], prof[j + 1]
        rows = []
        for q, v, o in ((q0, v0, 0.0), (q0, v0, 0.006), (q1, v0 + (v1 - v0) * 0.93, 0.004), (q1, v1, -0.004)):
            rows.append([at(TAU * i / N, q + o, 5 + v * (rim(TAU * i / N) - 5)) for i in range(N)])
        k.grid(skin if j % 2 else line, rows, True, 30)
    for i in range(N // 2):
        t = TAU * i / (N // 2)
        k.pipe(line, [at(t, q + 0.007, 5 + v * (rim(t) - 5)) for q, v in prof[::2]], 0.3, 4, caps=False)
    k.grid(tone("cs_glass", 0x5C6A72, 0.35, 0.1), [[at(TAU * i / N, 0.83, 0) for i in range(N)], [at(TAU * i / N, 0.845, 5.4) for i in range(N)]], True, 40)
    for i in range(48):
        t = TAU * i / 48
        k.pipe(conc, [at(t, 0.86, 0), at(t, 0.85, 5.4)], 0.6, 5)
    # The roof: in from the rim, dipping toward the open middle.
    def ring(q, drop, p=0.0):
        out = []
        for i in range(N):
            t = TAU * i / N
            c = at(t, q, rim(t) - drop)
            if p:
                o = (math.copysign(abs(math.cos(t)) ** 0.8, math.cos(t)) * 66, math.copysign(abs(math.sin(t)) ** 0.8, math.sin(t)) * 48)
                c = (mix(c[0], o[0], p), mix(rim(t) - drop, 36.0, p * 0.7), mix(c[2], o[1], p))
            out.append(c)
        return out
    k.grid(line, [ring(1.0, 0), ring(1.004, -1.0), ring(0.985, -1.0), ring(0.98, 0.4)], True, 25)
    k.grid(roof, [ring(0.98, 0.4), ring(0.98, 2.4, 0.5), ring(0.98, 3.0, 1.0)], True, 50)
    k.grid(steel, [ring(0.98, 3.0, 1.0), ring(0.98, 5.2, 1.0), ring(0.98, 4.6, 0.5), ring(0.98, 3, 0)], True, 50)
    for i in range(72):
        t = TAU * i / 72
        o = (math.copysign(abs(math.cos(t)) ** 0.8, math.cos(t)) * 66, math.copysign(abs(math.sin(t)) ** 0.8, math.sin(t)) * 48)
        c = at(t, 0.98, rim(t) - 0.2)
        e = (o[0], mix(rim(t) - 3.0, 36, 0.7) + 0.4, o[1])
        k.pipe(steel, [c, (mix(c[0], e[0], 0.5), mix(rim(t) - 2.4, 36, 0.35) + 0.5, mix(c[2], e[2], 0.5)), e], 0.26, 4, caps=False)
    # The stands and the pitch.
    for j, (a0, b0, a1, b1, y0, y1) in enumerate(((63, 45, 84, 68, 1.5, 9.5), (86, 70, 101, 88, 12, 20.5), (102, 89, 116, 106, 22.5, 33.5))):
        for i in range(32):
            t0, t1 = TAU * (i + 0.04) / 32, TAU * (i + 0.96) / 32
            f = lambda t, a, b: (math.copysign(abs(math.cos(t)) ** 0.75, math.cos(t)) * a, math.copysign(abs(math.sin(t)) ** 0.75, math.sin(t)) * b)  # noqa: E731
            rows = []
            for a, b, y in ((a0, b0, y0), (a1, b1, y1)):
                rows.append([(p[0], y, p[1]) for p in (f(mix(t0, t1, u / 3), a, b) for u in range(4))])
            k.grid(seats[(i * 7 + j * 3 + i // 3) % 4], rows, angle=60)
        R = [f(TAU * i / 64, a1, b1) for i in range(64)]
        Q = [f(TAU * i / 64, a0, b0) for i in range(64)]
        k.grid(conc, [[(x, y0 - 1.6, z) for x, z in Q], [(x * 0.996, y0 + 0.8, z * 0.996) for x, z in Q], [(x, y0 - 0.2, z) for x, z in Q], [(x, y1 - 0.2, z) for x, z in R], [(x, y1 + 2.6, z) for x, z in R]], True, 30)
    k.poly(tone("cs_apron", 0x7C8A80), *[(x, 0.3, z) for x, z in oval(64, 46, 40, 3.2)])
    for i in range(12):
        a = -56 + i * 112 / 12
        k.poly(tone("cs_g%d" % (i % 2), (0x5B9A45, 0x4E8A3B)[i % 2]), (a, 0.36, -36), (a + 112 / 12, 0.36, -36), (a + 112 / 12, 0.36, 36), (a, 0.36, 36))
    white = tone("cs_white", 0xF4F4F0)
    for p, q in (((-52, -34), (52, -34)), ((-52, 34), (52, 34)), ((-52, -34), (-52, 34)), ((52, -34), (52, 34)), ((0, -34), (0, 34))):
        k.pipe(white, [(p[0], 0.4, p[1]), (q[0], 0.4, q[1])], 0.12, 3)
    k.pipe(white, [(math.cos(TAU * i / 24) * 9.1, 0.4, math.sin(TAU * i / 24) * 9.1) for i in range(25)], 0.12, 3)
    return k.node("cape-town-stadium", 14.0, 0.5, 8)


def wheel():
    # The big white wheel on the waterfront: forty metres, thirty-six cabins. x along its axle.
    k = Kit()
    white, dark, pane = tone("wh_white", 0xF4F5F5, 0.45), tone("wh_dark", 0x3E454B, 0.5), glass(0x2F3F4C)
    R, c = 18.6, 21.6
    P = lambda t, r, x: (x, c + math.sin(t) * r, math.cos(t) * r)  # noqa: E731
    for x in (-1.0, 1.0):
        for r, w in ((R, 0.17), (R - 2.2, 0.12)):
            k.pipe(white, [P(TAU * i / 54, r, x) for i in range(55)], w, 4, caps=False)
        for i in range(18):
            t = TAU * i / 18
            k.pipe(white, [P(t, 1.2, x * 1.5), P(t, R, x)], 0.11, 4, caps=False)
            k.pipe(white, [P(t, R - 2.2, x), P(t + TAU / 36, R, x), P(t + TAU / 18, R - 2.2, x)], 0.07, 3, caps=False)
    for i in range(36):
        t = TAU * i / 36
        k.pipe(white, [P(t, R, -1), P(t, R, 1)], 0.08, 4, caps=False)
        x, y, z = P(t, R + 0.9, 0)
        # A cabin hangs upright whichever way round it is.
        k.pipe(white, [(-1, y + 0.6, z), (1, y + 0.6, z)], 0.08, 4)
        k.box(white, (1.7, 0.5, 1.3), (0, y - 1.6, z))
        k.box(pane, (1.6, 1.25, 1.2), (0, y - 1.1, z))
        k.box(white, (1.8, 0.22, 1.4), (0, y + 0.15, z))
        k.box(white, (0.1, 0.6, 0.1), (0, y + 0.3, z))
    k.turned(white, [(0.1, -2.4), (1.5, -2.2), (1.5, 2.2), (0.1, 2.4)], 16, (0, 0, 0)) if False else None
    k.pipe(white, [(-3.0, c, 0), (3.0, c, 0)], 0.8, 12)
    for e in (-1, 1):
        k.poly(tone("wh_blue", 0x4F9BD0, 0.4), *[(e * 2.2, c + math.sin(TAU * i / 20) * 2.6, math.cos(TAU * i / 20) * 2.6) for i in range(20)][::e])
        for s in (-1, 1):
            k.pipe(white, [(e * 2.8, c, 0), (e * 4.4, 0.8, s * 8.5)], [0.36, 0.5], 6)
        k.pipe(white, [(e * 3.7, 9.6, -4.9), (e * 3.7, 9.6, 4.9)], 0.22, 5)
        k.pipe(white, [(e * 2.8, c, 0), (e * 8.6, 0.8, 0)], 0.26, 5)
    k.box(white, (15, 0.9, 19), (0, 0, 0))
    k.box(tone("wh_deck", 0x9A9C9C), (14.4, 0.06, 18.4), (0, 0.9, 0))
    for e in (-1, 1):
        rail(k, white, facing(e * 7.4, 0, e, 0), -9.3, 9.3, 0.9, 1.1, 0, 0.7)
    k.box(white, (3, 2.6, 4), (-5.4, 0.9, -6.4))
    k.box(dark, (3.1, 1.1, 3.2), (-5.4, 1.9, -6.4))
    return k.node("cape-wheel", 4.0, 0.6, 8)


def parliament():
    # The Houses of Parliament, 1885 and after: red brick with everything else on it white, columns two floors high at each front and a low dome.
    k = Kit()
    brick, white, pane, slate = tone("pc_brick", 0xA6493A), tone("pc_white", 0xF4F2EC), glass(0x3E474D), tone("pc_slate", 0x737A7E)
    rows = [(0, 5.0, "sq"), (5.0, 10.6, "arch"), (10.6, 15.2, "sq")]
    base = [(0, 5.0, "sq")]
    for box in ((-34, 33, -36, 31), (28, 40, -21, 15)):
        x0, x1, z0, z1 = box
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            if box[0] == 28 and ax < 0:
                continue
            front(k, white, white, pane, F, -h, h, base, 4.6, 0.4, 0.5)
            front(k, brick, white, pane, F, -h, h, rows[1:], 4.6, 0.38, 0.5, (5.0, 15.2, 0.4))
            k.cornice(white, F, -h - 0.9, h + 0.9, [(0, 14.6), (0.5, 14.8), (0.9, 15.2), (0.9, 15.6), (0.1, 15.7), (0.1, 17), (-0.4, 17), (-0.4, 15.2)], False)
            for i in range(max(2, round(2 * h / 4.6)) + 1):
                k.box(white, (0.9, 0.5, 0.9), (-h + i * 2 * h / max(2, round(2 * h / 4.6)), 17, -0.2), F)
        k.poly(slate, (x0, 15.4, z0), (x1, 15.4, z0), (x1, 15.4, z1), (x0, 15.4, z1))
    hipped(k, slate, (-24, 24, -28, 24), 15.6, 20, 12)
    # The porticoes: the great one, steps before it, and those on the garden and either end.
    for x, z, ax, az, half, n in ((40, -3, 1, 0, 12.5, 8), (-34, -3, -1, 0, 10, 6), (0, 31, 0, 1, 9, 6), (0, -36, 0, -1, 9, 6)):
        F = facing(x, z, ax, az)
        portico(k, white, F, half, 4.6, 5.0 if ax < 0 or az else 2.4, 14.2, n, 0.62, 1.6, 8 if ax > 0 else 0, 4.4, white)
        if not ax > 0:
            for e in (-1, 1):
                k.box(white, (1.6, 5, 0.6), (e * (half - 0.8), 0, 4.62), F)
    drum(k, white, white, pane, (0, -3), 7.4, 18.5, 22.4, 12)
    cupola(k, tone("pc_lead", 0x9BA6A6, 0.7), (0, -3), 7.4, 22.9, 5.4, 12, white, 3.6, white, 24)
    flagpole(k, (34, 17, -3), 9, FLAG, w=4, t=2.6)
    return k.node("parliament-cape-town", 7.0, 0.45, 12)


def sa_museum():
    # 1897: a pale front at the top of the Company's Garden, a tower to either side of a curved Cape gable, a planetarium's dome behind.
    k = Kit()
    wall, trim, pane, slate, green = tone("sm_wall", 0xE9DFC8), tone("sm_trim", 0xF6F1E2), glass(0x3E464B), tone("sm_slate", 0x8B4B3A), tone("sm_green", 0x7F9A86)
    rows = [(0, 5.6, "arch"), (5.6, 11.2, "sq")]
    mass(k, wall, trim, pane, (14, 36, -33, 31), rows, 4.6, 0.42, 0.5, None, 1.4, (0, 11.2, 0.4))
    hipped(k, slate, (14.4, 35.6, -32.6, 30.6), 11.6, 17)
    mass(k, wall, trim, pane, (-39, 14, -36, 37), [(0, 5.6, "blank"), (5.6, 9.6, "sq")], 6, 0.4, 0.3, tone("sm_flat", 0xA7A79F), 1.0)
    F = facing(38.5, 0, 1, 0)
    k.box(wall, (15, 12.4, 6), (0, 0, -3), F)
    # The gable: scrolls stepping up to a rounded head.
    edge = [(7.5, 12.4), (7.3, 14), (6.2, 14.6), (5.6, 16.4), (4.2, 17.0), (3.6, 19), (2.4, 20.4), (0.9, 21.1)]
    k.poly(trim, *[F(s, y, 0.1) for s, y in edge], *[F(-s, y, 0.1) for s, y in reversed(edge)])
    k.poly(trim, *[F(-s, y, -0.8) for s, y in edge], *[F(s, y, -0.8) for s, y in reversed(edge)])
    for e in (-1, 1):
        k.grid(trim, [[F(e * s, y, 0.1) for s, y in edge], [F(e * s, y, -0.8) for s, y in edge]], angle=30)
    k.poly(pane, *disc(F, 1.7, 0.16, 0, 16.4, 18))
    for i in range(3):
        k.arch(trim, F, -7.5 + i * 5, -2.5 + i * 5, 0, 6.6, -5 + i * 5, 1.7, 4.0, 0, 2.4, 10, (0.35, 0.2), tone("sm_door", 0x4A3426))
        k.poly(pane, *[F(-5 + i * 5 + s, y, 0.08) for s, y in ((-1.2, 7.8), (1.2, 7.8), (1.2, 11.2), (-1.2, 11.2))])
        k.box(trim, (3.2, 0.4, 0.4), (-5 + i * 5, 11.3, 0.1), F)
    ledge(k, trim, F, -7.8, 7.8, 6.7, 0.5, 0.5)
    ledge(k, trim, F, -7.8, 7.8, 12.2, 0.6, 0.7)
    for i in range(6):
        k.box(tone("sm_step", 0xB9B2A2), (17 - i * 0.6, 0.9 - i * 0.15, 0.45), (0, 0, 0.4 + i * 0.45), F)
    for e in (-1, 1):
        # The towers.
        x, z, w = 35.4, e * 11, 3.1
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            front(k, wall, trim, pane, T, -w, w, [(0, 5.6, "sq"), (5.6, 11.2, "sq"), (11.2, 14.4, "blank"), (14.4, 19.6, "arch")], 2 * w, 0.34, 0.5)
            ledge(k, trim, T, -w - 0.5, w + 0.5, 19.4, 0.6, 0.7)
        k.turned(trim, [(w * 1.36, 19.9), (w * 1.36, 20.4)], 4, (x, 0, z), turn=TAU / 8, angle=20)
        cupola(k, green, (x, z), 3.0, 20.3, 3.6, 8, trim, 2.8, trim, 16)
        mass(k, wall, trim, pane, (30, 40, *sorted((e * 25, e * 33))), rows + [(11.2, 13, "blank")], 4, 0.42, 0.5, slate, 1.2)
        hipped(k, slate, (30.4, 39.6, *sorted((e * 25.4, e * 32.6))), 13.6, 18)
    cupola(k, tone("sm_dome", 0xD9DAD4, 0.6), (-18, 14), 11.5, 10, 8.5, 0, None, None, None, 28)
    return k.node("south-african-museum", 7.0, 0.45, 12)


def groote_kerk():
    # The mother church, 1841: a wide plain hall between pinnacled buttresses, beside it the old church's tower of 1703.
    k = Kit()
    wall, trim, pane, roof = tone("gk_wall", 0xEDE8DA), tone("gk_trim", 0xFAF7EE), glass(0x4A5258), tone("gk_roof", 0x7F8486)
    x0, x1, z0, z1 = -16.4, 9.6, -22, 22
    for ax, az in SIDES:
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, az * h if ax == 0 else 0, ax, az) if ax else facing((x0 + x1) / 2, az * 22, ax, az)
        n = max(3, round(2 * h / 6))
        w = 2 * h / n
        for i in range(n):
            a = -h + i * w
            k.arch(wall, F, a, a + w, 0, 14, a + w / 2, 1.35, 8.4, 2.4, 0.6, 8, (0.35, 0.2), pane, rise=1.5)
        for i in range(n + 1):
            k.box(trim, (1.3, 15.4, 1.2), (-h + i * w, 0, 0.4), F, 0.9)
            p = F(-h + i * w, 0, 0.4)
            k.turned(trim, [(0.6, 15.3), (0.85, 15.6), (0.3, 17.2), (0.03, 19.4)], 6, (p[0], 0, p[2]))
        k.box(trim, (2 * h + 0.8, 0.9, 0.7), (0, 13.6, 0.1), F)
        k.poly(trim, F(-h, 14.4), F(h, 14.4), F(h, 15.4), F(-h, 15.4))
    hipped(k, roof, (x0, x1, z0, z1), 14.4, 19.5)
    # The tower: square, then eight-sided and arched, a little dome.
    x, w = 13.2, 3.5
    for ax, az in SIDES:
        T = facing(x + ax * w, az * w, ax, az)
        front(k, wall, trim, pane, T, -w, w, [(0, 6, "door" if ax > 0 else "blank"), (6, 12, "arch"), (12, 18, "arch")], 2 * w, 0.32, 0.5)
        clock(k, T, 0, 20.2, 1.3)
        k.poly(wall, T(-w, 18), T(w, 18), T(w, 22.4), T(-w, 22.4))
        ledge(k, trim, T, -w - 0.6, w + 0.6, 22.2, 0.6, 0.8)
        q = T(w - 0.1, 0, -0.1)
        k.turned(trim, [(0.4, 22.6), (0.5, 23.6), (0.15, 24.6), (0.03, 25.2)], 6, (q[0], 0, q[2]))
    k.poly(trim, *[(x + a * w, 22.6, b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    drum(k, wall, trim, tone("shade", 0x4A443A), (x, 0), 2.6, 22.6, 28, 8)
    cupola(k, roof, (x, 0), 2.7, 28.4, 3.0, 8, trim, 3.4, roof, 16)
    return k.node("groote-kerk", 6.0, 0.45, 12)


def civic_centre():
    # 1978: a slab of concrete and glass a hundred and eighty metres long and twenty-six floors high, the road through a gap under it.
    k = Kit()
    conc, pane, dark = tone("cc_conc", 0xCFC9BC), glass(0x4A5862), tone("cc_dark", 0x8A857A)
    for z0, z1, x0, x1 in ((-10, 8, -84, 84),):
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing(ax * 84, (z0 + z1) / 2 + az * 9, ax, az)
            if ax:
                k.poly(conc, F(-h, 0), F(h, 0), F(h, 97), F(-h, 97))
                k.box(dark, (2.2, 97, 0.5), (0, 0, 0.1), F)
                continue
            k.facade(conc, pane, F, -h, h, 13, 95, 56, 24, (0.16, 0.4), 0.7)
            for i in range(15):
                k.box(conc, (0.9, 84, 0.9), (-h + i * 2 * h / 14, 12, 0.3), F)
            k.poly(conc, F(-h, 95), F(h, 95), F(h, 97), F(-h, 97))
            k.box(conc, (2 * h, 1.4, 1.4), (0, 11.8, 0.2), F)
            for a, b in ((-84, -34), (-14, 84)):
                k.facade(dark, pane, F, a * az if az > 0 else -b, b if az > 0 else -a, 0, 12, 12, 2, (0.08, 0.16), 1.6)
    k.poly(dark, (-84, 97, -10), (84, 97, -10), (84, 97, 8), (-84, 97, 8))
    k.poly(dark, (-34, 12, -10), (-14, 12, -10), (-14, 12, 8), (-34, 12, 8))
    for x in (-34, -14):
        k.poly(conc, (x, 0, -10), (x, 12, -10), (x, 12, 8), (x, 0, 8))
    for x0, x1 in ((-90, -78), (-33, -20), (79, 91)):
        # The lift towers, blank, higher than the roof.
        for ax, az in SIDES:
            h = 12 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, -0.5 + az * 12, ax, az)
            lo = 12 if x0 == -33 else 0
            k.poly(conc, F(-h, lo), F(h, lo), F(h, 103), F(-h, 103))
            for i in range(1, 4):
                k.box(dark, (0.4, 103 - lo, 0.2), (-h + i * h / 2, lo, 0), F)
        k.poly(dark, (x0, 103, -12.5), (x1, 103, -12.5), (x1, 103, 11.5), (x0, 103, 11.5))
    return k.node("civic-centre-cape-town", 9.0, 0.45, 10)


def portside():
    # 2014, the city's tallest: a block of glass 136 m high, its top cut off on the slant, white frames folding round it.
    k = Kit()
    pane, line, white, conc = glass(0x6E8CA0), tone("ps_line", 0x9FB0BA, 0.5, 0.2), tone("ps_white", 0xEEF0F0, 0.6), tone("ps_conc", 0xC4C1BA)
    low = [(25, -37), (25, -29), (37, -29), (42, -12), (42, 20), (36, 26), (24, 37), (-38, 37), (-42, 32), (-42, -36)]
    banded(k, conc, glass(0x4F5F6A), ccw(low), 0, 27, 4.5, 0.45, 0.25)
    pts = ccw([(-11, -27), (18, -36), (30, -29), (41, -12), (41, 20), (32, 26), (-12, 26)])
    top = lambda x, z: 118 + (x + 12) / 53 * 18 + (26 - z) / 62 * 4  # noqa: E731
    n = 26
    for i in range(n):
        y = lambda v, p: 27 + (top(*p) - 27) * v  # noqa: E731
        a, b = i / n, (i + 0.8) / n
        k.grid(pane, [[(x, y(a, (x, z)), z) for x, z in pts], [(x, y(b, (x, z)), z) for x, z in pts]], True, 20)
        out = out_of(pts, 0.25)
        k.grid(line, [[(x, y(b, p), z) for (x, z), p in zip(o, pts)] for o in (pts, out)] + [[(x, y((i + 1) / n, p), z) for (x, z), p in zip(o, pts)] for o in (out, pts)], True, 20)
    k.poly(conc, *[(x, top(x, z) - 0.4, z) for x, z in pts])
    # The frames: broad white bands up the corners, across the top and zigzag down two faces.
    m = len(pts)
    for i in range(m):
        a, b = pts[i], pts[(i + 1) % m]
        o = out_of(pts, 0.7)
        p, q = o[i], o[(i + 1) % m]
        ya, yb = top(*a), top(*b)
        k.pipe(white, [(p[0], ya + 0.3, p[1]), (q[0], yb + 0.3, q[1])], 0.75, 4)
        k.pipe(white, [(p[0], 27, p[1]), (p[0], ya + 0.3, p[1])], 0.7, 4)
        if math.dist(a, b) > 28:
            for v0, v1, s in ((0, 0.36, 0), (0.36, 0.7, 1), (0.7, 1, 0)):
                e, f = (p, q) if s else (q, p)
                k.pipe(white, [(e[0], mix(27, ya, v0), e[1]), (f[0], mix(27, yb, v1), f[1])], 0.55, 4)
    return k.node("portside-tower", 9.0, 0.45, 10)


def mount_nelson():
    # The pink hotel under the mountain, 1899: long wings of rose stucco with white frames and arcades, grey-green roofs.
    k = Kit()
    pink, white, pane, roof = tone("mn_pink", 0xE8A9A0), tone("mn_white", 0xFAF6F0), glass(0x4A5358), tone("mn_roof", 0x9A5A4A)
    rows = [(0, 4.4, "arch"), (4.4, 8.4, "sq"), (8.4, 12.2, "sq")]
    for box in ((-22, 14, -20, 50), (-30, 28, -17, 6), (-20, -4, -60, -20), (-22, 14, 62, 75), (-12, 12, 50, 63), (-24, -8, -84, -60)):
        mass(k, pink, white, pane, box, rows, 4.2, 0.42, 0.45, None, 0.7, None)
        hipped(k, roof, (box[0] - 0.5, box[1] + 0.5, box[2] - 0.5, box[3] + 0.5), 12.4, 12.4 + min(5.5, min(box[1] - box[0], box[3] - box[2]) * 0.3))
    # The middle: a gable between two bays and a porch of columns.
    F = facing(28, -5.5, 1, 0)
    for e in (-1, 1):
        c = F(e * 8, 0, 0)
        k.turned(pink, [(3.2, 0), (3.2, 13)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
        for y in (1.2, 5.2, 9.2):
            for i in (-1, 0, 1):
                T = facing(c[0] + math.cos(i * TAU / 8) * 2.96, c[2] + math.sin(i * TAU / 8) * 2.96, math.cos(i * TAU / 8), math.sin(i * TAU / 8))
                k.poly(white, *[T(s, v, 0.04) for s, v in ((-0.8, y - 0.2), (0.8, y - 0.2), (0.8, y + 2.5), (-0.8, y + 2.5))])
                k.poly(pane, *[T(s, v, 0.08) for s, v in ((-0.62, y), (0.62, y), (0.62, y + 2.3), (-0.62, y + 2.3))])
        k.turned(white, [(3.2, 12.8), (3.7, 13), (3.7, 13.4)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
        k.turned(roof, [(3.6, 13.4), (0.1, 18)], 8, (c[0], 0, c[2]), turn=TAU / 16, angle=20)
    k.arch(white, F, -4.6, 4.6, 12.2, 17, 0, 1.4, 14.4, 13, 0.6, 8, (0.3, 0.2), pane)
    k.poly(white, F(-4.6, 17), F(4.6, 17), F(1.4, 19.4), F(-1.4, 19.4))
    portico(k, white, F, 6.4, 5.5, 0.6, 4.6, 4, 0.34, 0.8, 2, 0, white)
    rail(k, white, F, -6.2, 6.2, 6.4, 1.0, 5.3, 0.6)
    flagpole(k, (24, 18, -5.5), 8, FLAG, w=3.4, t=2.2)
    return k.node("mount-nelson", 7.0, 0.45, 12)


def good_hope_centre():
    # 1977: four sheets of concrete vault leaning together over a square hall, great arches of glass between their edges.
    k = Kit()
    conc, rib, pane, base = tone("gh_conc", 0xCBC6BA), tone("gh_rib", 0xB3AEA2), glass(0x4F5D66), tone("gh_base", 0xA7A297)
    cz, h, top = -31.5, 38, 36
    n = 16
    # A cross vault: two barrels through one another; and ribs along where they meet.
    def up(u, v):
        a, b = 1 - u * u, 1 - v * v
        return 5 + (top - 5) * max(a, b) ** 0.72 * (0.82 + 0.18 * (1 - max(abs(u), abs(v)) ** 2))
    pts = [[(u * h, up(u, v), cz + v * h) for u in (2 * i / n - 1 for i in range(n + 1))] for v in (2 * j / n - 1 for j in range(n + 1))]
    k.grid(conc, pts, angle=22)
    for s in (-1, 1):
        k.pipe(rib, [(2 * i / n * h - h, up(2 * i / n - 1, s * (2 * i / n - 1)) + 0.1, cz + s * (2 * i / n * h - h)) for i in range(n + 1)], 0.7, 5)
    for ax, az in SIDES:
        F = facing(ax * h, cz + az * h, ax, az)
        line = [(2 * i / n - 1, up(1, 2 * i / n - 1)) for i in range(n + 1)]
        k.poly(pane, *[F(s * h, y, -2.4) for s, y in line], F(h, 0, -2.4), F(-h, 0, -2.4))
        k.pipe(rib, [F(s * h, y, 0) for s, y in line], 1.0, 5)
        for i in range(1, 12):
            s = i / 6 - 1
            k.box(rib, (0.35, up(1, s), 0.4), (s * h, 0, -2.2), F)
        for y in (8, 16, 24):
            q = max((abs(s) for s, v in line if v > y), default=0)
            k.box(rib, (2 * q * h, 0.3, 0.3), (0, y, -2.2), F)
        for e in (-1, 1):
            k.box(base, (4.5, 7, 4.5), (e * (h - 1.5), -0.3, -1.4), F, 0.7)
    # The low hall behind it.
    mass(k, base, rib, pane, (-18, 21, 8, 72), [(0, 4, "blank"), (4, 8.6, "sq")], 6, 0.6, 0.4, tone("gh_roof", 0x9A968C), 0.9)
    return k.node("good-hope-centre", 8.0, 0.45, 12)


def cable_station_top():
    # The upper cable station: a round-ended house of the mountain's own stone on the edge of the cliff, a mouth for the cars, one hanging before it.
    k = Kit()
    stone, trim, pane, roof, steel = tone("cu_stone", 0x9A9284), tone("cu_trim", 0xC9C2B2), glass(0x3E484F), tone("cu_roof", 0x6F6E68), tone("cu_steel", 0x70787E, 0.45, 0.4)
    mass(k, stone, trim, pane, (-7, 15, -8, 8), [(-3, 0, "blank"), (0, 5.2, "arch"), (5.2, 8.4, "sq")], 3.8, 0.42, 0.5, roof, 0.8)
    k.turned(stone, [(8, -3), (8, 8.4), (8.5, 8.6), (8.5, 9.4), (7.8, 9.4)], 20, (-7, 0, 0), a0=TAU / 4, a1=TAU * 3 / 4, angle=20)
    k.poly(roof, *[(-7 + math.cos(TAU / 4 + math.pi * i / 12) * 8, 8.6, math.sin(TAU / 4 + math.pi * i / 12) * 8) for i in range(13)])
    F = facing(-15, 0, -1, 0)
    k.box(tone("cu_dark", 0x2D3134), (9, 6, 1.0), (0, 1.0, -0.1), F)
    for e in (-1, 1):
        k.pipe(steel, [F(e * 2.6, 7.4, -1), F(e * 2.6, 3.0, 60)], 0.07, 4)
        k.box(steel, (0.6, 1.0, 5), (e * 2.6, 7.0, 0), F)
    car(k, F(2.6, 5.4, 26))
    return k.node("table-mountain-station", 6.0, 0.45, 12)


def car(k, at):
    """A round cable car, turning as it goes."""
    x, y, z = at
    white, pane, steel = tone("cb_white", 0xEFF1F1, 0.45), glass(0x35505F), tone("cu_steel", 0x70787E, 0.45, 0.4)
    k.turned(white, [(0.4, y - 5.2), (2.0, y - 5.0), (2.5, y - 4.3)], 20, (x, 0, z))
    k.turned(pane, [(2.5, y - 4.3), (2.5, y - 2.7)], 20, (x, 0, z))
    k.turned(white, [(2.5, y - 2.7), (2.3, y - 2.2), (0.3, y - 2.0)], 20, (x, 0, z))
    k.pipe(steel, [(x, y - 2.0, z), (x, y, z)], 0.14, 5)
    k.box(steel, (0.5, 0.5, 2.6), (x, y - 0.1, z))


def cable_station_foot():
    # The lower station on Tafelberg Road: white walls and stone, its car about to leave up the wires.
    k = Kit()
    white, stone, pane, roof, steel = tone("cl_white", 0xEFEBE0), tone("cl_stone", 0x978C7C), glass(0x3E484F), tone("cl_roof", 0x9C5240), tone("cu_steel", 0x70787E, 0.45, 0.4)
    mass(k, stone, white, pane, (-11, 6, -18, 10), [(-3, 0, "blank"), (0, 4.6, "arch")], 4, 0.46, 0.5, None, 0.6)
    mass(k, white, white, pane, (-11, 6, -18, 10), [(4.6, 9, "sq")], 4, 0.5, 0.4, None, 0.8)
    hipped(k, roof, (-11.6, 6.6, -18.6, 10.6), 9.4, 13.6)
    mass(k, white, white, pane, (-6, 9, 8, 18), [(-3, 0, "blank"), (0, 4.6, "arch"), (4.6, 12, "sq")], 4.6, 0.5, 0.4, None, 0.8)
    hipped(k, roof, (-6.5, 9.5, 7.5, 18.5), 12.4, 15)
    # (The mountain is south: the wires go up that way, model -x.)
    F = facing(-11, -6, -1, 0)
    k.box(tone("cu_dark", 0x2D3134), (8, 6.4, 0.6), (0, 2, 0), F)
    for e in (-1, 1):
        k.pipe(steel, [F(e * 2.4, 8, 0), F(e * 2.4, 36, 50)], 0.07, 4)
    car(k, F(-2.4, 19.2, 20))
    return k.node("table-mountain-lower-station", 6.0, 0.45, 12)


def rhodes_memorial():
    # 1912: a temple of the mountain's granite open to the view, on forty-nine steps with bronze lions down either side.
    k = Kit()
    stone, trim, bronze, paving = tone("rm_stone", 0xA9A294), tone("rm_trim", 0xBDB6A8), tone("rm_bronze", 0x4F6B5C, 0.55, 0.4), tone("rm_pave", 0x9A9384)
    B = 7.0
    # The terrace on top, its walls going down.
    k.box(paving, (30, B + 6, 34), (-15, -6, 0))
    # A back wall and two wings, columns all along the inside and the front.
    for box in ((-28, -21, -14, 14), (-21, -6, -14, -7.5), (-21, -6, 7.5, 14)):
        x0, x1, z0, z1 = box
        k.box(trim, (x1 - x0 + 0.8, 1.9, z1 - z0 + 0.8), ((x0 + x1) / 2, B + 6.4, (z0 + z1) / 2))
        k.box(trim, (x1 - x0 + 1.8, 0.4, z1 - z0 + 1.8), ((x0 + x1) / 2, B + 8.3, (z0 + z1) / 2))
        k.box(stone, (x1 - x0, 0.9, z1 - z0), ((x0 + x1) / 2, B + 8.7, (z0 + z1) / 2))
    k.box(stone, (1.0, 6.4, 28), (-27.4, B, 0))
    for e in (-1, 1):
        k.box(stone, (21, 6.4, 1.0), (-17, B, e * 13.4))
        F = facing(-13.5, e * 7.9, 0, -e)
        for i in range(5):
            k.column(trim, F, -6.6 + i * 3.3, 0, B, B + 6.4, 0.62, 12)
        E = facing(-6.6, e * 10.8, 1, 0)
        for s in (-2.6, 0, 2.6):
            k.column(trim, E, s, 0, B, B + 6.4, 0.62, 12)
    M = facing(-21.6, 0, 1, 0)
    for i in range(4):
        k.column(trim, M, -4.6 + i * 3.07, 0, B, B + 6.4, 0.62, 12)
    k.poly(trim, M(-2, B + 1.4, -5.2), M(2, B + 1.4, -5.2), M(2, B + 5.4, -5.2), M(-2, B + 5.4, -5.2))
    # The steps in flights, lions at every landing.
    x, y = 0.0, B
    for f in range(4):
        for i in range(8):
            y1 = y - 0.22
            k.box(trim if i % 2 else paving, (0.42, y1 + 4, 15), (x + 0.21, -4, 0))
            x, y = x + 0.42, y1
        k.box(paving, (2.6, y + 4, 15), (x + 1.3, -4, 0))
        for e in (-1, 1):
            k.box(stone, (4.6, y + 1.9 + 4, 3), (x + 0.4, -4, e * 9))
            q = y + 1.9
            # A lion lying down, its head up.
            k.ball(bronze, 0.62, (x + 0.1, q + 0.55, e * 9), (2.3, 0.9, 1.0), 10, 7)
            k.ball(bronze, 0.62, (x + 1.45, q + 1.25, e * 9), (0.9, 1.05, 1.0), 10, 7)
            k.ball(bronze, 0.34, (x + 1.98, q + 1.2, e * 9), (1, 0.8, 0.8), 8, 5)
            for s in (-1, 1):
                k.pipe(bronze, [(x + 0.9, q + 0.2, e * 9 + s * 0.42), (x + 2.2, q + 0.16, e * 9 + s * 0.42)], 0.17, 5)
                k.ball(bronze, 0.42, (x - 0.9, q + 0.4, e * 9 + s * 0.4), (1.3, 1, 0.7), 8, 5)
            k.pipe(bronze, [(x - 1.4, q + 0.3, e * 9), (x - 1.9, q + 0.1, e * 9 + 0.5)], 0.07, 4)
        x += 2.6
    # The horse and its rider at the foot, looking to the horizon.
    k.box(stone, (6, 4.6, 3.6), (x + 5, -3, 0))
    q, c = 1.6, x + 5
    k.ball(bronze, 0.95, (c, q + 2.5, 0), (1.75, 0.95, 0.8), 12, 8)
    k.pipe(bronze, [(c + 1.2, q + 2.8, 0), (c + 2.1, q + 4.2, 0)], [0.55, 0.32], 7)
    k.ball(bronze, 0.42, (c + 2.55, q + 4.2, 0), (1.6, 0.8, 0.7), 8, 6)
    for a, b in ((1.1, 0.4), (1.1, -0.4), (-1.2, 0.4), (-1.2, -0.4)):
        lift = 0.9 if (a, b) == (1.1, 0.4) else 0
        k.pipe(bronze, [(c + a, q + 2.2, b), (c + a + (0.7 if lift else 0.1), q + 1.2 + lift * 0.4, b), (c + a + (0.3 if lift else 0), q + lift, b)], [0.32, 0.18, 0.14], 6)
    k.pipe(bronze, [(c - 1.5, q + 2.7, 0), (c - 2.1, q + 1.2, 0)], [0.24, 0.1], 5)
    k.pipe(bronze, [(c, q + 3.2, 0), (c - 0.1, q + 4.9, 0)], [0.42, 0.5], 7)
    k.ball(bronze, 0.34, (c, q + 5.4, 0), segs=8, rings=6)
    k.pipe(bronze, [(c, q + 4.7, 0.4), (c + 0.7, q + 5.4, 0.7)], 0.14, 5)
    for e in (-1, 1):
        k.pipe(bronze, [(c, q + 3.2, e * 0.4), (c + 0.5, q + 2.2, e * 0.9), (c + 0.2, q + 1.3, e * 0.9)], 0.2, 5)
    return k.node("rhodes-memorial", 5.0, 0.45, 14)


BUILD = {
    "city-hall-cape-town": city_hall, "castle-of-good-hope": castle, "clock-tower-cape-town": clock_tower, "zeitz-mocaa": zeitz_mocaa, "green-point-lighthouse": lighthouse,
    "cape-town-stadium": stadium, "cape-wheel": wheel, "parliament-cape-town": parliament, "south-african-museum": sa_museum, "groote-kerk": groote_kerk,
    "civic-centre-cape-town": civic_centre, "portside-tower": portside, "mount-nelson": mount_nelson, "good-hope-centre": good_hope_centre,
    "table-mountain-station": cable_station_top, "table-mountain-lower-station": cable_station_foot, "rhodes-memorial": rhodes_memorial,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

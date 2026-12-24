"""Chicago's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/chicago.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that: with a heading of 89, +x is east and +z south),
its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from london import lion  # noqa: E402
from usa import (SIDES, TAU, Kit, board, colonnade, cover, curtain, facing, glass, loft, main, mast, mat, middle, mix, oblong, openings, oval, pediment, plain, pyramid, round_head, scaled, sides, steps, strip, swept, upright, write)  # noqa: E402

LIME, GRANITE, GRAVEL = 0xCFC4AE, 0x9C968C, 0x9A968C


def stone(tone=LIME, name="ch_lime"):
    return mat(name, tone, 0.9)


def gravel():
    return mat("ch_roof", GRAVEL, 0.95)


def lamp(name, tone, power=1.2):
    return mat("ch_lit_" + name, tone, 0.4, 0, tone, power)


def willis_tower():
    # Nine black tubes bundled together, which stop one after another: two at 50 floors, two at 66, three at 90, and the last two carry the aerials.
    k = Kit()
    black, pane, louvre = mat("ch_blacksteel", 0x3B3E42, 0.5, 0.2), glass(0x4E5A62), mat("ch_louvre", 0x15171A, 0.8)
    white, red = mat("ch_mast", 0xE9E9E6, 0.6), mat("ch_mastred", 0xB4382C, 0.6)
    cx, cz, t = 5.3, -16.5, 22.9
    tall = {(-1, -1): 205, (1, 1): 205, (1, -1): 270, (-1, 1): 270, (0, -1): 368, (1, 0): 368, (0, 1): 368, (0, 0): 442, (-1, 0): 442}
    h = lambda i, j: tall.get((i, j), 0)  # noqa: E731
    for (i, j), top in tall.items():
        x, z = cx + i * t, cz + j * t
        for ax, az in SIDES:
            low = h(i + ax, j + az)
            if low >= top:
                continue
            F = facing(x + ax * t / 2, z + az * t / 2, ax, az)
            k.grid(pane, [[F(-t / 2, y), F(t / 2, y)] for y in (low, min(low + 12, top), top)], angle=20)
            n = round((top - low) / 7.9)
            for f in range(n):
                y = mix(low, top, f / n)
                strip(k, black, F, -t / 2, t / 2, y, y + 2.7, 0.22)
                strip(k, black, F, -t / 2, t / 2, y + 3.95, y + 5.3, 0.18)
            for b in range(6):
                upright(k, black, F, mix(-t / 2, t / 2, b / 5), low, top + 1.2, 1.1 if b in (0, 5) else 0.8, 0.5)
            for y0, y1 in ((118, 127), (262, 270), (358, 368), (428, 442)):
                a, b = max(low, y0), min(top, y1)
                if b - a > 2:
                    k.poly(louvre, *[F(s, y, 0.36) for s, y in ((-t / 2, a), (t / 2, a), (t / 2, b), (-t / 2, b))])
        cover(k, black, oblong(x - t / 2, x + t / 2, z - t / 2, z + t / 2), top)
    for i in (0, -1):
        x, z = cx + i * t, cz
        k.turned(white, [(3.2, 442), (3.2, 456), (2.4, 457), (2.0, 484)], 12, (x, 0, z))
        mast(k, white, x, z, 484, 527, 1.0, red)
    # The glass boxes that stand out of the west wall, a hundred and three floors up.
    for z in (-6, -1.5, 3, 7.5):
        k.box(glass(0x9FC4D2), (1.3, 3.2, 3.2), (cx - 1.5 * t - 0.6, 412, cz + z * 0.9))
    # Its new foot: three floors of black steel and glass round it, a garden on its roof.
    foot = oblong(-46, 46, -59, 59)
    curtain(k, black, pane, foot, 0, 16, 5.3, 4.6, 0.16, 0.5, 0.5, 0.6, mat("ch_garden", 0x6C8050, 1.0), 1.0)
    pale = stone()
    for F, hh in sides(foot):
        openings(k, lamp("lobby", 0xFFDFA8, 0.5), F, [(mix(-hh, hh, (i + 0.5) / 12), 2 * hh / 12 - 1.6) for i in range(12)], 0.4, 4.2, 0.2)
        k.box(pale, (2 * hh, 0.4, 0.7), (0, 0, 0.3), F)
    return k.node("willis-tower", 14.0, 0.5, 8)


def tapered(k, x, z, y, tall, a0, b0, a1, b1):
    """Walls that lean in: for each side a function ( u -1..1, y, out ) and which way it faces."""
    out = []
    for ax, az in SIDES:
        def P(u, yy, d=0.0, ax=ax, az=az):
            t = (yy - y) / tall
            a, b = mix(a0, a1, t) + (d if ax else 0), mix(b0, b1, t) + (d if az else 0)
            return (x + (ax * a if ax else u * a), yy, z + (az * b if az else u * b))
        out.append((P, ax != 0))
    return out


def hancock_tower():
    # 875 North Michigan: a black slab leaning in as it goes up, with five and a half great Xs across every side.
    k = Kit()
    black, pane, white, red = mat("ch_blacksteel", 0x35383C, 0.5, 0.2), glass(0x4E5A62), mat("ch_mast", 0xE9E9E6, 0.6), mat("ch_mastred", 0xB4382C, 0.6)
    lit, louvre = lamp("crown", 0xFFF4DC, 1.0), mat("ch_louvre", 0x15171A, 0.8)
    top = 344
    brace = mat("ch_brace", 0x54585D, 0.5, 0.2)
    levels = [0, 65, 129, 192, 252, 309, 344]
    for P, narrow in tapered(k, 0, 0, 0, top, 40.5, 25.5, 24.4, 15.4):
        k.grid(pane, [[P(-1, y), P(1, y)] for y in (0, 12, 120, 240, top)], angle=20)
        for f in range(86):
            y = 12 + f * 3.8
            a, b = y, y + 1.35
            k.grid(black, [[P(-1, q, d), P(1, q, d)] for q, d in ((a, 0), (a, 0.25), (b, 0.25), (b, 0))], angle=20)
        cols = 5 if narrow else 8
        for i in range(cols + 1):
            u = mix(-1, 1, i / cols)
            w = 0.045 if i in (0, cols) else 0.022
            u = max(-1 + w, min(1 - w, u))
            k.grid(black, [[P(u + s, 0, d), P(u + s, top + 1.5, d)] for s, d in ((-w, 0), (-w, 0.7), (w, 0.7), (w, 0))], angle=20)
        for i, (a, b) in enumerate(zip(levels, levels[1:])):
            half = i == len(levels) - 2
            for s in (-1, 1):
                y1 = b if not half else a + (b - a)
                u1 = -s if not half else s * 0.02
                v = 1.7
                k.grid(brace, [[P(s, a + o, d), P(u1, y1 + o, d)] for o, d in ((-v, 0.2), (-v, 0.95), (v, 0.95), (v, 0.2))], angle=20)
            k.grid(brace, [[P(-1, a + o, d), P(1, a + o, d)] for o, d in ((-1.2, 0), (-1.2, 0.9), (1.2, 0.9), (1.2, 0))], angle=20)
        for a, b, m in ((326, 331, louvre), (331.5, 333.5, lit), (334, 344, louvre)):
            k.poly(m, P(-1, a, 0.5), P(1, a, 0.5), P(1, b, 0.5), P(-1, b, 0.5))
    cover(k, black, oblong(-24.4, 24.4, -15.4, 15.4), top)
    plain(k, louvre, oblong(-15, 15, -9, 9), top, top + 6)
    for x in (-13, 13):
        k.turned(white, [(2.0, top + 6), (2.0, top + 32), (1.3, top + 33), (1.3, top + 60)], 10, (x, 0, 0))
        mast(k, white, x, 0, top + 60, 457, 0.8, red)
    pale = stone(0xD9D2C2, "ch_trav")
    for F, h in sides(oblong(-41.2, 41.2, -26.2, 26.2)):
        strip(k, pale, F, -h, h, 0, 1.2, 0.3)
        openings(k, lamp("lobby", 0xFFDFA8, 0.5), F, [(mix(-h, h, (i + 0.5) / 8), 2 * h / 8 - 2.2) for i in range(8)], 1.3, 5.2, 0.1)
    return k.node("hancock-tower", 14.0, 0.5, 8)


def marina_city():
    # One of the two corncobs: nineteen turns of a parking ramp, cars nose out, then forty floors of round balconies.
    k = Kit()
    pale, pane, dark = mat("ch_concrete", 0xC9C3B6, 0.92), glass(0x4A555A), mat("ch_shade", 0x2B2B2A, 0.95)
    # Sixteen petals from the 21st floor up.
    petal = []
    for i in range(16):
        c = TAU * i / 16
        for j in range(5):
            a = math.pi * (j / 5 - 0.5)
            r, side = 16.3 + 3.2 * math.cos(a), 3.25 * math.sin(a)
            petal.append((math.cos(c) * r - math.sin(c) * side, math.sin(c) * r + math.cos(c) * side))
    inner = oval(15.6, 15.6, 32)
    k.grid(pane, [[(x, y, z) for x, z in inner] for y in (62, 72, 168)], True, 30)
    for f in range(40):
        y = 66 + f * 2.56
        loft(k, pale, [(scaled(petal, 0.86, (0, 0)), y), (petal, y), (petal, y + 0.32)], 40)
        loft(k, pale, [(scaled(petal, 0.985, (0, 0)), y + 0.32), (scaled(petal, 0.985, (0, 0)), y + 1.12)], 40)
    loft(k, pale, [(petal, 168.4), (petal, 169.2), (scaled(petal, 0.6, (0, 0)), 169.3)], 40)
    for i in range(16):
        c = TAU * (i + 0.5) / 16
        F = facing(math.cos(c) * 16.2, math.sin(c) * 16.2, math.cos(c), math.sin(c))
        upright(k, pale, F, 0, 0, 168, 0.75, 0.6)
    # The ramp, with somebody's car at the edge of every bay.
    paints = [mat("ch_car%d" % i, t, 0.35, 0.3) for i, t in enumerate((0xB8BCC0, 0x2A2D33, 0xE8E8E4, 0x8E2A25, 0x31506E))]
    k.grid(dark, [[(x * 0.7, y, z * 0.7) for x, z in inner] for y in (0, 62)], True, 30)
    n = 48
    for f in range(19):
        rows = [[], [], [], [], []]
        for i in range(n + 1):
            a, y = TAU * i / n, 6 + (f + i / n) * 2.9
            for row, (r, up) in zip(rows, ((10.8, 0), (17.6, 0), (17.6, 0.28), (17.3, 0.28), (17.3, 0.62))):
                row.append((math.cos(a) * r, y + up, math.sin(a) * r))
        k.grid(pale, rows, False, 30)
        for i in range(32):
            if (i * 7 + f * 5) % 9 == 0:
                continue
            a = TAU * (i + 0.5) / 32
            y = 6 + (f + (i + 0.5) / 32) * 2.9 + 0.3
            F = facing(math.cos(a) * 15.6, math.sin(a) * 15.6, math.cos(a), math.sin(a))
            m = paints[(i * 5 + f * 3) % 5]
            k.box(m, (1.75, 0.75, 3.2), (0, y + 0.25, 0), F)
    k.turned(pale, [(5.3, 168), (5.3, 179), (5.6, 179), (5.6, 180)], 16)
    cover(k, pale, oval(5.3, 5.3, 16), 179.5)
    k.turned(mat("ch_mast", 0xE9E9E6, 0.6), [(0.5, 180), (0.3, 196), (0.05, 205)], 6)
    k.turned(pane, [(13, 0), (13, 5.6)], 24)
    k.turned(pale, [(17.6, 5.4), (17.6, 6.4)], 32)
    return k.node("marina-city", 7.0, 0.42, 8)


def tribune_tower():
    # The cathedral of newspapers, 1925: a limestone shaft of unbroken piers, and a lantern on top held by flying buttresses.
    k = Kit()
    lime, pale, pane, roof = stone(0xC9BEA8, "ch_tribune"), stone(0xD8CFBB, "ch_tribpale"), glass(0x4A5254), gravel()
    # The low wings round it.
    curtain(k, lime, pane, [(-15, 33), (45.5, 33.5), (45, -33.5), (-45.5, -33), (-45, -11), (-24.5, -11.5), (-24.5, 2.5), (-15, 5)], 0, 22, 4.2, 3.4, 0.4, 0.35, 1.0, 0.6, roof, 1.6)
    curtain(k, lime, pane, oblong(-14, 45, 6, 33), 22, 44, 3.9, 3.4, 0.4, 0.35, 1.0, 0.6, roof, 1.6)
    cx, cz, a, b = -30.2, 18, 15.2, 15.4
    c = 4
    shaft = lambda q: [(cx - a * q, cz - b * q + c), (cx - a * q + c, cz - b * q), (cx + a * q - c, cz - b * q), (cx + a * q, cz - b * q + c), (cx + a * q, cz + b * q - c), (cx + a * q - c, cz + b * q), (cx - a * q + c, cz + b * q), (cx - a * q, cz + b * q - c)]  # noqa: E731
    curtain(k, lime, pane, shaft(1), 0, 96, 3.75, 2.5, 0.42, 0.3, 0.85, 0.75, roof, 2.0)
    # Heavier piers at the quarters, pinnacles over each.
    for F, h in sides(shaft(1)):
        for s in ((-h, 0, h) if h > 5 else ()):
            upright(k, pale, F, s, 0, 103, 1.5, 1.3)
            k.box(pale, (1.5, 5, 1.5), (s, 103, 0.5), F, 0.1)
    # Its great arched door on the avenue.
    F = facing(cx - a, cz, -1, 0)
    k.box(pale, (11, 15, 1.8), (0, 0, 0.5), F)
    round_head(k, mat("ch_shade", 0x2B2B2A, 0.95), F, 0, 3.0, 0, 8.5, 1.45, 8, lime, 1.0, 2.0)
    openings(k, lamp("lobby", 0xFFDFA8, 0.6), F, [(-1.2, 1.9), (1.2, 1.9)], 0, 3.2, 1.5)
    # The octagon, and the buttresses that lean on it.
    curtain(k, pale, pane, shaft(0.72), 96, 118, 7.3, 2.6, 0.2, 0.3, 0.8, 0.7, roof, 2.0)
    curtain(k, pale, pane, shaft(0.56), 118, 133, 7.5, 2.4, 0.18, 0.3, 0.8, 0.7, roof, 2.6)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        dx, dz = math.cos(t), math.sin(t)
        k.box(pale, (2.2, 23, 2.2), (cx + dx * 14.6, 96, cz + dz * 14.6))
        k.box(pale, (1.8, 6.5, 1.8), (cx + dx * 14.6, 119, cz + dz * 14.6), None, 0.05)
        F = facing(cx, cz, -dz, dx)
        arc = [(14.0, 108), (12.6, 113), (11, 116), (9.2, 117.6)]
        k.grid(pale, [[F(-s, y + up, d) for s, y in arc] for up, d in ((0, -0.5), (0, 0.5), (2.2, 0.5), (2.2, -0.5), (0, -0.5))], angle=30)
        k.box(pale, (1.1, 5.5, 1.1), (cx + dx * 9.6, 133, cz + dz * 9.6), None, 0.05)
    plain(k, lime, shaft(0.36), 133, 138.5, roof, 0.8)
    k.pipe(mat("ch_mast", 0xE9E9E6, 0.6), [(cx, 138, cz), (cx, 150, cz)], 0.2, 5)
    return k.node("tribune-tower", 9.0, 0.45, 8)


def clock(k, F, y, r, face, dark, rim, at=(10, 10)):
    ring = lambda q, d: [F(math.cos(TAU * i / 28) * q, y + math.sin(TAU * i / 28) * q, d) for i in range(28)]  # noqa: E731
    k.poly(face, *ring(r, 0.3))
    k.grid(rim, [ring(r, 0.1), ring(r, 0.5), ring(r * 1.12, 0.5), ring(r * 1.12, 0)], True, 30)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(dark, [F(math.cos(t) * r * q, y + math.sin(t) * r * q, 0.36) for q in (0.8, 0.94)], r * 0.03, 4)
    for t, q in ((TAU * 0.4, 0.5), (TAU * 0.09, 0.8)):
        k.pipe(dark, [F(0, y, 0.42), F(math.cos(t) * r * q, y + math.sin(t) * r * q, 0.42)], r * 0.035, 4)


def wrigley_building():
    # Two white terracotta blocks at the head of the Magnificent Mile, the river one with a clock tower after Seville's; a bridge joins them.
    k = Kit()
    white, trim, pane, roof = mat("ch_terra", 0xECE8DC, 0.55), mat("ch_terra2", 0xF6F3EA, 0.5), glass(0x55626A), gravel()
    dark, face = mat("ch_hands", 0x1E2226, 0.6), lamp("clock", 0xFFF6DF, 0.8)
    south = [(-34, 35.5), (12, 26), (4.5, 38), (-2.5, 48), (-11.5, 60), (-34, 62.5)]
    north = [(-34, -18.5), (33.5, -18.5), (34.5, -16), (25, 6.5), (-34, 18.5)]
    for pts, tall in ((south, 62), (north, 72)):
        curtain(k, white, pane, pts, 0, 9, 4.5, 4.6, 0.3, 0.4, 1.4, 0.7, roof, 0.8)
        curtain(k, white, pane, pts, 9, tall - 8, 3.7, 2.9, 0.4, 0.3, 1.15, 0.5, roof, 0.4)
        curtain(k, trim, pane, pts, tall - 8, tall, 4, 2.9, 0.36, 0.35, 0.9, 0.6, roof, 0.4)
        for F, h in sides(pts):
            k.cornice(trim, F, -h - 1.0, h + 1.0, [(0, tall - 1.4), (0.8, tall - 0.6), (1.4, tall), (1.4, tall + 0.9), (0, tall + 0.9)])
            for i in range(max(2, round(h / 2.2))):
                s = mix(-h, h, i / (max(2, round(h / 2.2)) - 1))
                k.box(trim, (0.7, 2.0, 0.7), (s, tall + 0.9, 0.2), F)
            strip(k, trim, F, -h, h, tall + 2.0, tall + 2.5, 0.35, -0.1)
    # The tower, over the block's river corner.
    c, q = (-5.5, 41.5), 8.2
    turn = math.atan2(31 - 41, -5 + 12.5)
    d = [(math.cos(turn + TAU * i / 4), math.sin(turn + TAU * i / 4)) for i in range(4)]
    sq = lambda r: [(c[0] + (d[i][0] + d[(i + 1) % 4][0]) * r, c[1] + (d[i][1] + d[(i + 1) % 4][1]) * r) for i in range(4)]  # noqa: E731
    curtain(k, white, pane, sq(q), 62, 94, 3.8, 2.7, 0.4, 0.3, 1.1, 0.5, roof, 1.0)
    for i in range(4):
        F = facing(c[0] + d[i][0] * q, c[1] + d[i][1] * q, *d[i])
        k.box(trim, (15.2, 12, 0.9), (0, 86, 0.2), F)
        clock(k, F.__class__(F(0, 0, 0.6), F.t, F.n), 92, 3.2, face, dark, trim)
        k.cornice(trim, F, -9.4, 9.4, [(0, 98), (1.2, 99), (1.2, 100), (0, 100)])
        for s in (-7.4, 7.4):
            k.box(trim, (1.6, 6, 1.6), (s, 100, -0.8), F, 0.1)
    plain(k, white, sq(q), 94, 99.6, roof)
    for r, y0, y1, n in ((6.2, 100, 109, 3), (4.6, 110, 117.5, 3)):
        plain(k, white, sq(r), y0, y1, roof)
        for i in range(4):
            F = facing(c[0] + d[i][0] * r, c[1] + d[i][1] * r, *d[i])
            for j in range(n):
                s = mix(-r, r, (j + 0.5) / n)
                round_head(k, pane, F, s, r / n * 0.62, y0 + 1, y1 - 3.4, 0.08, 6, trim, 0.35, 0.4)
            k.cornice(trim, F, -r - 0.8, r + 0.8, [(0, y1 - 0.8), (0.8, y1), (0.8, y1 + 0.7), (0, y1 + 0.7)])
    k.turned(trim, [(4.0, 118), (4.0, 121.5), (4.6, 122), (4.6, 122.6)], 16, (c[0], 0, c[1]))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(trim, [(c[0] + math.cos(t) * 3.3, 122.5, c[1] + math.sin(t) * 3.3), (c[0] + math.cos(t) * 3.3, 126.5, c[1] + math.sin(t) * 3.3)], 0.35, 6)
    k.turned(trim, [(3.9, 126.5), (3.9, 127.2), (3.0, 128.8), (1.5, 130.4), (0.4, 131), (0.3, 134), (0.05, 136)], 16, (c[0], 0, c[1]))
    # The bridges between the two.
    for y in (9.5, 50):
        k.box(trim, (7, 3.6, 24), (-24, y, 26))
        k.box(pane, (7.2, 1.6, 23), (-24, y + 1.2, 26))
    for pts in (south, north):
        for F, h in sides(pts):
            openings(k, lamp("shop", 0xFFE3B0, 0.6), F, [(mix(-h, h, (i + 0.5) / max(1, round(h / 2.5))), 3.4) for i in range(max(1, round(h / 2.5)))], 0.6, 4.4, 0.42)
    return k.node("wrigley-building", 9.0, 0.5, 8)


def merchandise_mart():
    # Once the world's largest building: a cliff of limestone piers along the river, with low towers at its corners and a taller one in its middle.
    k = Kit()
    lime, trim, pane, roof = stone(0xCBBFA9, "ch_mart"), stone(0xD9CFBC, "ch_mart2"), glass(0x4B565A), gravel()
    pts = [(-105, 49), (-110, 44), (-110, -44.5), (-105, -49.5), (105, -50), (110, -45), (110, 44), (105, 49.5)]
    curtain(k, trim, pane, scaled(pts, 1.004), 0, 9.5, 9.5, 7.2, 0.14, 0.5, 1.6, 0.7, roof, 0.7)
    curtain(k, lime, pane, pts, 9.5, 74, 4.05, 3.6, 0.42, 0.18, 1.35, 0.5, roof, 1.4)
    for x in (-104, 104):
        for z in (-43, 43):
            curtain(k, lime, pane, oblong(x - 7, x + 7, z - 7, z + 7), 74, 83, 4.2, 3.4, 0.36, 0.2, 1.4, 0.5, roof, 1.4)
    curtain(k, lime, pane, oblong(-24, 60, -20, 48), 74, 83, 4.2, 3.6, 0.4, 0.2, 1.4, 0.5, roof, 1.4)
    # (The tower, on the river side: x 4 to 35.)
    c = 5
    tower = [(3.5 + c, 5.5), (35.5 - c, 5.5), (35.5, 5.5 + c), (35.5, 50 - c), (35.5 - c, 50), (3.5 + c, 50), (3.5, 50 - c), (3.5, 5.5 + c)]
    curtain(k, lime, pane, tower, 9.5, 99, 4.05, 3.4, 0.4, 0.2, 1.3, 0.6, roof, 1.6)
    curtain(k, trim, pane, scaled(tower, 0.78), 99, 105, 6, 3.2, 0.24, 0.2, 1.2, 0.5, mat("ch_copper", 0x6E9C8A, 0.6, 0.1), 1.6)
    F = facing(19.5, 50, 0, 1)
    k.box(trim, (16, 13, 2.4), (0, 0, 0.8), F)
    openings(k, mat("ch_shade", 0x2B2B2A, 0.95), F, [(-4.6, 3.6), (0, 3.6), (4.6, 3.6)], 0, 10, 2.05)
    # The line of heads on posts along the river: eight merchants, in bronze.
    bronze = mat("ch_bronze", 0x5C4B33, 0.5, 0.5)
    for i in range(8):
        x = 19.5 + (i - 3.5) * 11
        k.box(trim, (1.0, 5.5, 1.0), (x, 0, 62), None, 0.85)
        k.ball(bronze, 0.75, (x, 6.6, 62), (0.85, 1.15, 0.95), 8, 6)
    return k.node("merchandise-mart", 10.0, 0.5, 8)


def board_of_trade():
    # The wall at the foot of LaSalle Street, 1930: limestone set back in steps to a roof like a pyramid, with a goddess of grain on it who has no face.
    k = Kit()
    lime, trim, pane, roof = stone(0xBDB29D, "ch_bot"), stone(0xCFC5B1, "ch_bot2"), glass(0x41494C), gravel()
    green, steel = mat("ch_copper", 0x6E8F86, 0.55, 0.2), mat("ch_steel", 0xC6CCD0, 0.3, 0.8)
    dark, face = mat("ch_hands", 0x1E2226, 0.6), lamp("clock", 0xFFF1CF, 0.8)
    # Nine floors, two wings and the deep front between them.
    curtain(k, lime, pane, oblong(-67.5, -14.5, -60.5, 7), 0, 42, 4.3, 3.6, 0.36, 0.25, 1.4, 0.55, roof, 1.5)
    for x0, x1 in ((-67.5, -50), (-32.5, -14.5)):
        curtain(k, lime, pane, oblong(x0, x1, -52, 4), 42, 62, 4.1, 3.4, 0.36, 0.25, 1.4, 0.55, roof, 1.5)
        curtain(k, lime, pane, oblong(x0 + 2, x1 - 2, -36, 2), 62, 82, 4.1, 3.4, 0.36, 0.25, 1.4, 0.55, roof, 1.5)
    curtain(k, lime, pane, oblong(-61, -20.5, -24.5, 2), 42, 140, 3.95, 3.3, 0.34, 0.22, 1.4, 0.7, roof, 2.0)
    curtain(k, trim, pane, oblong(-57.5, -24, -21, -1.5), 140, 158, 4.4, 3.3, 0.3, 0.22, 1.5, 0.7, roof, 2.2)
    pyramid(k, green, oblong(-56, -25.5, -19.8, -2.8), 160, 174, None, 0.18)
    k.box(green, (7, 2.4, 4), (-40.7, 174, -11.3))
    # Ceres: thirty-one feet of aluminium.
    k.turned(steel, [(1.35, 176.4), (1.2, 179), (0.95, 181), (1.15, 183.2), (0.5, 184.2), (0.62, 185.2), (0.4, 186), (0.05, 186.3)], 10, (-40.7, 0, -11.3))
    k.pipe(steel, [(-39.6, 183, -11.3), (-38.9, 180.5, -11.6), (-39.2, 179.5, -12.4)], 0.32, 6)
    # The clock over the door, hooded figures either side of it.
    F = facing(-41, -60.5, 0, -1)
    k.box(trim, (15, 48, 1.4), (0, 0, 0.3), F)
    openings(k, pane, F, [(-4.6, 2.2), (0, 2.6), (4.6, 2.2)], 11, 35, 1.06)
    k.box(trim, (12, 7, 2.6), (0, 38, 0.6), F)
    clock(k, F.__class__(F(0, 0, 1.7), F.t, F.n), 42, 2.8, face, dark, steel)
    for s in (-5.2, 5.2):
        k.box(trim, (2.2, 7.5, 2), (s, 40, 1.6), F, 0.5)
    k.box(mat("ch_shade", 0x2B2B2A, 0.95), (11, 7.4, 1), (0, 0, 0.7), F)
    openings(k, lamp("lobby", 0xFFDFA8, 0.6), F, [(-3.6, 2.6), (0, 2.6), (3.6, 2.6)], 0.2, 5.5, 1.3)
    # The addition behind, 1980: silver and black, and its own pyramid.
    silver, blue = mat("ch_silver", 0xB9BEC0, 0.4, 0.4), glass(0x3E5560)
    curtain(k, silver, blue, oblong(-60.5, -13, 9, 60), 0, 78, 4.0, 3.2, 0.26, 0.15, 0.3, 0.25, roof, 1)
    pyramid(k, blue, oblong(-56, -17, 14, 55), 78, 104, None, 0.1)
    curtain(k, silver, blue, oblong(-12.5, 72, -14, 60), 0, 22, 4.4, 4.0, 0.3, 0.2, 0.4, 0.3, roof, 1)
    return k.node("board-of-trade", 10.0, 0.45, 8)


def lake_point_tower():
    # Three curved wings of bronze glass out by the lake, sixty-nine floors of them on a brick deck with a garden on it.
    k = Kit()
    bronze, pane, brick = mat("ch_bronzebar", 0x4A3B2A, 0.45, 0.5), glass(0x5A4A38), mat("ch_brick", 0x7C5140, 0.92)
    c, pts = (39, 3.5), []
    for i in range(72):
        t = TAU * i / 72
        r = 21.5 + 13.0 * math.cos(3 * (t + math.pi / 2)) + 2.6 * math.cos(6 * (t + math.pi / 2))
        pts.append((c[0] + math.cos(t) * r, c[1] + math.sin(t) * r))
    loft(k, pane, [(pts, 14), (pts, 24), (pts, 190)], 40)
    out = scaled(pts, 1.012, c)
    for f in range(66):
        y = 14 + f * 2.68
        loft(k, bronze, [(pts, y), (out, y), (out, y + 0.75), (pts, y + 0.75)], 40)
    for i in range(0, 72, 2):
        (x, z), (x1, z1) = pts[i], pts[(i + 1) % 72]
        w = math.dist((x, z), (x1, z1))
        F = facing(x, z, (z1 - z) / w, -(x1 - x) / w)
        upright(k, bronze, F, 0, 14, 191, 0.45, 0.65)
    loft(k, bronze, [(pts, 190), (out, 190), (out, 192), (pts, 192)], 40)
    cover(k, bronze, pts, 191)
    k.turned(bronze, [(9.5, 191), (9.5, 198), (0, 198)], 24, (c[0], 0, c[1]))
    curtain(k, brick, pane, oblong(-82, 82, -33, 33), 0, 13, 4.3, 5.5, 0.6, 0.2, 1.6, 0.3, mat("ch_garden", 0x6C8050, 1.0), 1.4)
    leaf = mat("ch_leaf", 0x4F7038, 1.0)
    for i in range(26):
        x, z = -78 + (i * 37 % 82), -28 + (i * 23 % 57)
        k.ball(leaf, 2.4 + i % 3 * 0.5, (x, 15.6, z), (1, 0.9, 1), 7, 5)
    k.ball(mat("ch_pond", 0x4C7A86, 0.1, 0.2), 9, (-40, 13.05, 4), (1.6, 0.01, 1), 18, 4)
    return k.node("lake-point-tower", 12.0, 0.5, 8)


def art_institute():
    # The Beaux-Arts front on Michigan Avenue, 1893: five arches over the steps, a row of arches either side, and two green lions.
    k = Kit()
    lime, trim, dark, roof = stone(0xC6BBA5, "ch_art"), stone(0xD6CCB8, "ch_art2"), mat("ch_shade", 0x2F2E2C, 0.95), gravel()
    pane, green, white, steel = glass(0x55666C), mat("ch_lion", 0x5F9380, 0.6, 0.2), mat("ch_modern", 0xE7E4DB, 0.8), mat("ch_white", 0xEDEEEC, 0.5, 0.2)
    plain(k, lime, oblong(-118, -64, -51.5, 47.5), 0, 19, roof, 1.6, trim)
    plain(k, lime, oblong(-105, -76, -40, 36), 19, 24, pane, 0.6, trim)
    plain(k, lime, oblong(-65, -48.5, -115, 110), 0, 13, roof, 1.0, trim)
    plain(k, lime, oblong(-49, 11, -12, 6), 5, 14, roof, 0.8, trim)
    plain(k, lime, [(14.5, 120), (14.5, 20), (10.5, -12), (10, -42), (14, -82), (41, -82), (41, -63), (52, -63), (52, -27), (92, -27), (92, 60), (60, 60), (60, 120)], 0, 17, roof, 1.0, trim)
    F = facing(-118, -2, -1, 0)
    for s in (-49, 49):
        k.box(trim, (3, 19, 0.8), (s, 0, 0.1), F)
    strip(k, trim, F, -49.5, 49.5, 0, 1.6, 0.8)
    strip(k, trim, F, -49.5, 49.5, 8.2, 9.2, 0.6)
    strip(k, trim, F, -49.5, 49.5, 15.6, 16.6, 0.5)
    # Its wings: a blind arcade above, square windows below.
    for sgn in (-1, 1):
        for i in range(5):
            s = sgn * (16.5 + i * 7.2)
            round_head(k, trim, F, s, 2.2, 9.6, 12.6, 0.05, 8, trim, 0.5, 0.45)
            openings(k, dark, F, [(s, 2.0)], 3.4, 6.6)
            k.column(trim, F, s - 3.6, 0.3, 9.3, 15.5, 0.38, 6)
    # The middle stands forward: three doors, five tall arches, a pediment.
    G = facing(-122.6, -2, -1, 0)
    plain(k, lime, oblong(-122.6, -110, -16, 12), 0, 19, roof)
    strip(k, trim, G, -14.4, 14.4, 8.2, 9.2, 0.6)
    for s in (-7.2, 0, 7.2):
        round_head(k, dark, G, s, 1.9, 3.0, 5.4, 0.06, 8, trim, 0.45, 0.5)
    for i in range(5):
        s = (i - 2) * 5.2
        round_head(k, dark, G, s, 1.75, 9.6, 13.2, 0.06, 8, trim, 0.4, 0.45)
    for i in range(6):
        for e in (-0.42, 0.42):
            k.column(trim, G, (i - 2.5) * 5.2 + e, 0.55, 9.3, 15.6, 0.32, 8)
    k.cornice(trim, G, -14.8, 14.8, [(0, 15.8), (1.0, 16.4), (1.0, 17.4), (1.6, 18), (1.6, 18.6), (0, 18.6)])
    pediment(k, trim, G, -14.8, 14.8, 18.6, 5.4, -14, 1.5, lime)
    banner = [mat("ch_ban%d" % i, t, 0.9) for i, t in enumerate((0xB23B2E, 0x2F5E86, 0xD59A32))]
    for i, s in enumerate((-10.8, 10.8)):
        k.box(banner[i], (2.0, 6.4, 0.1), (s, 9.4, 1.1), G)
    # The steps, and the lions on their blocks.
    steps(k, trim, G, 11, 17, 0.4, 0.176, 0.42)
    for s in (-14.2, 14.2):
        k.box(trim, (4.4, 3.4, 8.4), (s, 0, 5.2), G)
        k.box(trim, (4.9, 0.5, 8.9), (s, 3.4, 5.2), G)
        x, y, z = G(s, 3.9, 5.2)
        # (These stand.)
        lion(k, green, (x, y + 0.9, z), math.pi, 5.2)
        for a in (-1.5, 1.7):
            for e in (-0.6, 0.6):
                k.pipe(green, [(x + a, y, z + e), (x + a * 0.92, y + 1.8, z + e * 0.8)], 0.3, 6)
    # The Modern Wing: glass and a white blade of a roof that floats over it.
    curtain(k, white, pane, oblong(41, 104, -114, -82), 0, 18, 6, 3.4, 0.12, 0.2, 0.25, 0.4, roof, 0.6)
    k.box(steel, (76, 0.5, 58), (72, 22, -100))
    for x in range(8):
        k.box(steel, (0.5, 1.0, 58), (36 + x * 10.3, 21.4, -100))
    for x in (42, 72, 102):
        for z in (-124, -112, -84):
            k.pipe(steel, [(x, 0 if z < -114 else 18, z), (x, 21.6, z)], 0.3, 6)
    return k.node("art-institute", 8.0, 0.45, 10)


def field_museum():
    # White Georgia marble by the lake: a long temple with a porch of Ionic columns in the middle of each long side and wings lined with them.
    k = Kit()
    white, trim, dark, roof = mat("ch_marble", 0xDEDACE, 0.7), mat("ch_marble2", 0xEBE7DC, 0.65), mat("ch_shade2", 0x4A4943, 0.95), mat("ch_roofwhite", 0xBDB9AE, 0.95)
    plain(k, white, oblong(-110, 95, -47, 47), 0, 22, roof, 1.4, trim)
    plain(k, white, oblong(-44, 19, -58, 58), 0, 25, roof, 1.6, trim)
    plain(k, white, oblong(-30, 5, -47, 47), 25, 31, glass(0x7C8F94), 1.0, trim)
    plain(k, white, oblong(-119, -108, -13, 13), 0, 16, roof, 1.0, trim)
    plain(k, white, oblong(93, 119, -13, 13), 0, 16, roof, 1.0, trim)
    for zz in (-1, 1):
        # (Seen from the front, s runs along x.)
        F = facing(-12.5, zz * 47, 0, zz)
        for x0, x1 in ((-107, -46), (21, 92)):
            a, b = sorted((F.t[0] * (x0 + 12.5), F.t[0] * (x1 + 12.5)))
            for i in range(11):
                s = mix(a + 2.5, b - 2.5, i / 10)
                k.column(trim, F, s, 1.1, 5.4, 18.2, 0.72, 10)
                if i < 10:
                    m = s + (b - a - 5) / 20
                    openings(k, dark, F, [(m, 3.2)], 6.2, 15.6, 0.05)
            strip(k, trim, F, a, b, 0, 5.4, 2.0, 0, True)
            strip(k, trim, F, a, b, 18.2, 21.2, 2.0, 0, True)
        for x0 in (-110, 95):
            s = F.t[0] * (x0 + 12.5) * 0.985
            k.box(trim, (4.5, 21.2, 2.4), (s, 0, 0.6), F)
        G = facing(-12.5, zz * 58, 0, zz)
        openings(k, dark, G, [(-9, 4), (0, 5), (9, 4)], 5.6, 14.5, 0.06)
        k.box(trim, (40, 5.4, 10), (0, 0, 5), G)
        for i in range(6):
            k.column(trim, G, (i - 2.5) * 6.4, 8.4, 5.4, 19.4, 0.95, 12)
        for s in (-13, 13):
            k.column(trim, G, s * 1.23, 2.5, 5.4, 19.4, 0.95, 12)
        k.box(trim, (36, 3.4, 10), (0, 19.4, 5), G)
        pediment(k, trim, G, -18.4, 18.4, 22.8, 6.0, -8, 10.4, white)
        steps(k, trim, G, 17, 24, 10, 0.225, 0.5)
    return k.node("field-museum", 9.0, 0.5, 9)


def shedd_aquarium():
    # An eight-sided house of white marble, a Doric porch, a glass dome in a stone ring; and the long curved glass of the whales' hall on the lake.
    k = Kit()
    white, trim, dark, roof = mat("ch_marble", 0xDAD6CA, 0.7), mat("ch_marble2", 0xE9E5DA, 0.65), mat("ch_shade2", 0x4A4943, 0.95), mat("ch_roofwhite", 0xBDB9AE, 0.95)
    pane, green = glass(0x6A8D97), mat("ch_copper", 0x6E9C8A, 0.6, 0.1)
    c = (-12.5, -31)
    eight = lambda r: [(c[0] + math.cos(TAU * (i + 0.5) / 8 - 0.02) * r, c[1] + math.sin(TAU * (i + 0.5) / 8 - 0.02) * r) for i in range(8)]  # noqa: E731
    plain(k, white, eight(48), 0, 13, roof, 1.2, trim)
    for F, h in sides(eight(48)):
        strip(k, trim, F, -h, h, 0, 2.2, 0.7)
        strip(k, trim, F, -h, h, 10.4, 11.2, 0.5)
        openings(k, dark, F, [(mix(-h, h, (i + 0.5) / 5), 2.4) for i in range(5)], 3.6, 9.2)
    plain(k, white, eight(26), 13, 18, roof, 1.0, trim)
    k.turned(green, [(15.5, 18), (15.5, 20), (14, 23), (10, 26.4), (5, 28.4), (2, 28.8), (2, 30.4), (0.1, 31.2)], 32, (c[0], 0, c[1]))
    # Its porch looks up the drive to the city.
    a = -math.pi / 2 - 0.02
    a = math.pi + 0.0
    F = facing(c[0] + math.cos(a) * 44.3, c[1] + math.sin(a) * 44.3, math.cos(a), math.sin(a))
    k.box(trim, (24, 2.4, 9), (0, 0, 4.5), F)
    for i in range(6):
        k.column(trim, F, (i - 2.5) * 4.2, 7.4, 2.4, 10.8, 0.75, 10)
    k.box(trim, (24, 2.4, 9.4), (0, 10.8, 4.6), F)
    pediment(k, trim, F, -12.2, 12.2, 13.2, 3.8, -6, 9.4, white)
    openings(k, dark, F, [(-5, 2.8), (0, 3.4), (5, 2.8)], 2.4, 8.6, 0.08)
    steps(k, trim, F, 11, 13, 9, 0.185, 0.45)
    # The Oceanarium.
    arc = [(-53, 58), (-44, 68), (-34, 73.5), (-18, 78.5), (-2.5, 81), (12, 79.5), (28, 73.5), (43, 63.5), (54, 51.5), (61, 39), (63, 32)]
    back = [(-38, 28), (-31, 30), (-23, 31.5), (-15, 32.5), (-8, 32), (-1, 31.5), (6, 29), (13, 26), (20, 22), (27, 18), (32, 12)]
    k.grid(pane, [[(x, y, z) for x, z in arc] for y in (1.5, 9)], angle=20)
    k.grid(roof, [[(x, 9.4, z) for x, z in arc], [(x, 14, z) for x, z in back]], angle=20)
    for (x, z), (x1, z1) in zip(arc, arc[1:]):
        for t in (0, 0.5):
            k.pipe(trim, [(mix(x, x1, t), 0, mix(z, z1, t)), (mix(x, x1, t), 9.4, mix(z, z1, t))], 0.3, 5)
        k.pipe(trim, [(x, 9.4, z), (x1, 9.4, z1)], 0.5, 4)
        k.pipe(trim, [(x, 0.8, z), (x1, 0.8, z1)], 0.9, 4)
    return k.node("shedd-aquarium", 8.0, 0.5, 9)


def adler_planetarium():
    # Twelve sides of dark red granite in three steps, and the first copper dome in the hemisphere to show the stars.
    k = Kit()
    red, copper, dark, pane = mat("ch_rainbow", 0x7D5F57, 0.6), mat("ch_adler", 0x5E8478, 0.55, 0.2), mat("ch_shade", 0x2B2B2A, 0.95), glass(0x6A8D97)
    twelve = lambda r: [(math.cos(TAU * (i + 0.5) / 12) * r, math.sin(TAU * (i + 0.5) / 12) * r) for i in range(12)]  # noqa: E731
    y = 0
    for r, h in ((24, 9.5), (19, 5), (14.5, 3.5)):
        plain(k, red, twelve(r), y, y + h, red, 0.8)
        for F, hh in sides(twelve(r)):
            for s in (-hh, hh):
                k.box(red, (0.9, h + 1.0, 0.9), (s, y, 0), F)
            if r == 24:
                openings(k, dark, F, [(0, 1.8)], 2.4, 7)
        y += h
    k.turned(copper, [(12, y), (12, y + 1.2), (11.4, y + 3.8), (9.4, y + 6.8), (6, y + 9.2), (2, y + 10.4), (0.05, y + 10.6)], 36)
    # The sky pavilion wrapped round its lake side ( +z: east ).
    outer = [(math.cos(t) * 40, math.sin(t) * 40) for t in (mix(0.1, math.pi - 0.1, i / 16) for i in range(17))]
    inner = [(x * 0.62, z * 0.62) for x, z in outer]
    k.grid(pane, [[(x, 0.6, z) for x, z in outer], [(x * 0.93, 8.5, z * 0.93) for x, z in outer]], angle=20)
    k.grid(copper, [[(x * 0.93, 8.6, z * 0.93) for x, z in outer], [(x, 10, z) for x, z in inner]], angle=20)
    for x, z in outer:
        k.pipe(mat("ch_white", 0xEDEEEC, 0.5, 0.2), [(x, 0, z), (x * 0.93, 8.6, z * 0.93)], 0.2, 4)
    F = facing(0, -23.2, 0, -1)
    k.box(red, (9, 9, 4), (0, 0, 2), F)
    openings(k, dark, F, [(-2, 2.6), (2, 2.6)], 0.8, 5.4, 4.05)
    steps(k, red, F, 6, 8, 4, 0.18, 0.5)
    return k.node("adler-planetarium", 7.0, 0.45, 10)


def soldier_field():
    # A glass and steel bowl set down in 2003 inside the old stadium's two rows of Doric columns.
    k = Kit()
    lime, trim, pane, steel = stone(0xC9C1AF, "ch_soldier"), stone(0xD8D1C0, "ch_soldier2"), glass(0x5F7C88), mat("ch_bowl", 0xC3C8CA, 0.4, 0.4)
    seats, grey, grass, line = mat("ch_seats", 0x35506E, 0.8), mat("ch_concrete", 0xB3AFA5, 0.95), mat("ch_turf", 0x4C7F3A, 1.0), mat("ch_line", 0xF1F1EC, 0.9)
    n = 64
    ring = lambda a, b, p=2.6: oval(a, b, n, (0, 0), p)  # noqa: E731
    # Tall over the sides, low at the ends: the west higher.
    def rim(i):
        t = TAU * i / n
        c = math.cos(t)
        return 17 + 27 * abs(c) ** 1.6 * (1.08 if c < 0 else 1.0)

    def skin(m, rows):
        k.grid(m, [[(x, y(i) if callable(y) else y, z) for i, (x, z) in enumerate(pts)] for pts, y in rows], True, 40)
    skin(grey, [(ring(37, 68), 1.2), (ring(37, 68), 2.5), (ring(38, 69), 2.6)])
    skin(grey, [(ring(51.6, 83.6), 9.7), (ring(52, 84), 12)])
    skin(seats, [(ring(38, 69), 2.6), (ring(51.6, 83.6), 9.7)])
    skin(seats, [(ring(52, 84), 12), (ring(74, 104), lambda i: rim(i) - 1.5)])
    skin(steel, [(ring(74, 104), lambda i: rim(i) - 1.5), (ring(75, 105), rim), (ring(82, 107), lambda i: rim(i) - 0.5), (ring(80, 106), lambda i: rim(i) - 3)])
    skin(pane, [(ring(80, 106), lambda i: rim(i) - 3), (ring(66, 99), 11)])
    skin(grey, [(ring(66, 99), 11), (ring(64, 98), 0)])
    hi, lo = ring(80.4, 106.4), ring(66.3, 99.3)
    for i in range(0, n):
        k.pipe(steel, [(lo[i][0], 11, lo[i][1]), (hi[i][0], rim(i) - 3, hi[i][1])], 0.3, 4)
    for q in (0.33, 0.66):
        skin(steel, [([(mix(a[0], b[0], q + e), mix(a[1], b[1], q + e)) for a, b in zip(ring(66.4, 99.4), ring(80.5, 106.5))], lambda i, q=q, e=e: mix(11, rim(i) - 3, q + e)) for e in (0, 0.05)])
    cover(k, grass, ring(39, 70), 1.0)
    for i in range(11):
        k.box(line, (48.8, 0.03, 0.35), (0, 1.02, (i - 5) * 9.14))
    for z in (-54.9, 54.9):
        k.box(line, (48.8, 0.03, 0.6), (0, 1.02, z))
        k.pipe(mat("ch_yellow", 0xE8C33B, 0.6), [(0, 1, z), (0, 4, z), (-2.8, 4, z), (-2.8, 13, z)], 0.14, 5)
        k.pipe(mat("ch_yellow", 0xE8C33B, 0.6), [(0, 4, z), (2.8, 4, z), (2.8, 13, z)], 0.14, 5)
    lit = lamp("screen", 0x86B6E8, 0.6)
    for z in (-1, 1):
        k.box(steel, (34, 12, 2), (0, 19, z * 101))
        F = facing(0, z * 99.9, 0, -z)
        k.poly(lit, F(-15.5, 20.2), F(15.5, 20.2), F(15.5, 29.8), F(-15.5, 29.8))
    # The old colonnades, along either side.
    for sgn in (-1, 1):
        x = sgn * 91
        F = facing(x, 0, sgn, 0)
        plain(k, lime, oblong(x - 7, x + 7, -54, 54), 0, 12.5, grey, 0.6, trim)
        for i in range(8):
            openings(k, mat("ch_shade", 0x2B2B2A, 0.95), facing(x + sgn * 7, 0, sgn, 0), [((i - 3.5) * 13, 3.4)], 0, 5.2)
        for d in (-4.6, 4.6):
            for i in range(17):
                k.column(trim, F, (i - 8) * 5.0, d, 12.6, 23, 0.72, 8)
        k.box(trim, (88, 2.8, 12), (0, 23, 0), F)
        for e in (-1, 1):
            k.box(trim, (12, 15, 14), (e * 48, 12.5, 0), F)
            k.box(trim, (13, 1.0, 15), (e * 48, 27.5, 0), F)
            pediment(k, trim, F, e * 48 - 6.5, e * 48 + 6.5, 28.5, 2.4, -7.5, 7.5, lime)
    return k.node("soldier-field", 10.0, 0.5, 8)


def chicago_theatre():
    # The Wonder Theatre of 1921: a white terracotta triumphal arch, a red marquee under it, and the city's name down a sign six floors high.
    k = Kit()
    white, trim, pane, roof = mat("ch_terra3", 0xE2DAC8, 0.6), mat("ch_terra4", 0xF0EADA, 0.55), glass(0x59646A), gravel()
    red, gold, tube, bulb = mat("ch_marqred", 0xA8221F, 0.5), mat("ch_gold", 0xD9A441, 0.35, 0.6), lamp("letters", 0xFFF3D6, 1.8), lamp("bulbs", 0xFFC964, 1.5)
    brick, dark = mat("ch_brick2", 0x8A6A58, 0.92), mat("ch_shade", 0x2B2B2A, 0.95)
    plain(k, brick, oblong(-25.5, 25.5, -14, 34), 0, 27, roof, 1.0)
    plain(k, brick, oblong(-25.5, -7.5, -34.5, -14), 0, 28, roof, 0.6)
    F = facing(-16.5, -34.5, 0, -1)
    H = 9.2
    k.box(white, (2 * H, 29, 0.8), (0, 0, 0.2), F)
    # The arch: a window six floors high, with a grid of bars and a horseshoe of light behind it.
    round_head(k, pane, F, 0, 5.4, 8.8, 18.6, 0.66, 14, trim, 1.1, 1.2)
    for s in (-3.6, -1.8, 0, 1.8, 3.6):
        k.box(trim, (0.22, 9.8 + math.sqrt(29 - s * s), 0.25), (s, 8.8, 0.75), F)
    for y in (11.4, 14, 16.6, 19.2, 21.6):
        w = 5.4 if y < 18.6 else math.sqrt(29.16 - (y - 18.6) ** 2)
        k.box(trim, (2 * w, 0.22, 0.25), (0, y, 0.75), F)
    k.ball(mat("ch_medal", 0x9C4A3A, 0.6), 1.5, F(0, 19.6, 1.0), (1, 1, 0.25), 14, 8)
    for s in (-7.8, 7.8):
        k.box(trim, (1.4, 17, 0.7), (s, 8, 0.8), F)
        k.box(trim, (2.0, 1.2, 1.0), (s, 25, 0.8), F)
    k.cornice(trim, F, -H - 0.4, H + 0.4, [(0.6, 26.2), (1.4, 27), (1.9, 27.4), (1.9, 28.2), (0.4, 28.2)])
    k.box(trim, (2 * H, 2.4, 0.8), (0, 28.2, 0.3), F)
    for i in range(9):
        k.box(trim, (0.7, 1.4, 0.7), ((i - 4) * 2.2, 30.6, 0.3), F, 0.4)
    # The marquee.
    k.box(red, (17.4, 3.6, 5.4), (0, 4.6, 3.6), F)
    k.box(gold, (17.8, 0.35, 5.8), (0, 4.4, 3.6), F)
    k.box(gold, (17.8, 0.35, 5.8), (0, 8.1, 3.6), F)
    M = facing(-16.5, -34.5 - 6.32, 0, -1)
    k.poly(lamp("board", 0xFFF8E6, 0.7), M(-7.6, 4.95, 0.02), M(7.6, 4.95, 0.02), M(7.6, 6.3, 0.02), M(-7.6, 6.3, 0.02))
    board(k, tube, M, "CHICAGO", 0, 7.2, 1.2, 0.06, 0.24)
    for i in range(30):
        k.ball(bulb, 0.13, M((i - 14.5) * 0.6, 8.3, 0.25), (1, 1, 1), 5, 4)
        k.ball(bulb, 0.13, M((i - 14.5) * 0.6, 4.55, 0.25), (1, 1, 1), 5, 4)
    openings(k, lamp("lobby", 0xFFDFA8, 0.7), F, [((i - 2.5) * 2.7, 2.2) for i in range(6)], 0.2, 3.4, 0.66)
    k.box(red, (17, 0.7, 0.3), (0, 3.6, 0.7), F)
    # The sign: seven letters over six floors, standing out over the pavement at the arch's left.
    x, z, w = -16.5 - 9.4, -34.5 - 2.4, 0.45
    k.box(red, (2 * w, 24, 3.6), (x + 0.6, 9.5, z))
    k.box(gold, (2 * w + 0.2, 24.6, 0.35), (x + 0.6, 9.2, z - 1.95))
    k.box(gold, (2 * w + 0.2, 24.6, 0.35), (x + 0.6, 9.2, z + 1.95))
    k.box(gold, (2 * w + 0.4, 1.8, 3.0), (x + 0.6, 33.6, z), None, 0.4)
    for sgn in (-1, 1):
        G = facing(x + 0.6 + sgn * (w + 0.04), z, sgn, 0)
        board(k, tube, G, "CHICAGO", 0, 21.5, 2.45, 0.05, 0.5, True, 1.3, 0.9)
        for i in range(34):
            for e in (-1.72, 1.72):
                k.ball(bulb, 0.13, G(e, 9.8 + i * 0.7, 0.1), (1, 1, 1), 4, 3)
    k.box(dark, (0.6, 0.6, 2), (x + 1.2, 12, z + 1.5))
    return k.node("chicago-theatre", 6.0, 0.5, 9)


def cloud_gate():
    # The Bean: a hundred and ten tonnes of polished steel, thirty-three feet high, that you can walk under.
    k = Kit()
    steel, pave = mat("ch_mirror", 0xE6EAEC, 0.04, 1.0), mat("ch_pave", 0xB6B1A6, 0.9)
    rows = []
    n, m = 40, 22
    for i in range(m + 1):
        v = -math.pi / 2 + math.pi * i / m
        row = []
        for j in range(n):
            u = TAU * j / n
            # Long along x; its middle lifted off the ground into an arch, its ends resting on it.
            c, q = math.cos(v) ** 0.62, math.sin(v)
            x, z = 10.0 * c * math.cos(u), 6.4 * c * math.sin(u)
            y = 5.1 + (5.0 if q < 0 else 4.9 * (1 - 0.2 * (x / 10) ** 2)) * math.copysign(abs(q) ** 0.85, q)
            if v < 0:
                y += 3.6 * max(0.0, 1 - (x / 6.0) ** 2) * abs(q)
            row.append((x, max(0.12, y), z))
        rows.append(row)
    k.grid(steel, rows, True, 80, True)
    k.box(pave, (26, 0.12, 18), (0, 0, 0))
    return k.node("cloud-gate", 3.0, 0.75, 14)


def pritzker_pavilion():
    # The bandshell in Millennium Park: billows of brushed steel round a stage of warm wood, and a net of steel arches over the lawn.
    k = Kit()
    steel, wood, dark, pipe = mat("ch_ribbon", 0xD3D7D9, 0.28, 0.85), mat("ch_fir", 0xB07A45, 0.7), mat("ch_shade", 0x2B2B2A, 0.95), mat("ch_trellis", 0xC2C7C9, 0.4, 0.6)
    F = facing(0, 6, 0, 1)
    k.box(dark, (60, 20, 14), (0, 0, -9), F)
    k.poly(wood, F(-17, 1.5, -0.5), F(17, 1.5, -0.5), F(15, 15, -0.5), F(-15, 15, -0.5))
    for i in range(-7, 8):
        k.box(mat("ch_fir2", 0x8E5E33, 0.7), (0.5, 13, 0.6), (i * 2.1, 1.6, -0.3), F)
    k.box(wood, (36, 1.5, 9), (0, 0, 3.5), F)
    # Each billow: a sheet curling out and back from the stage's edge.
    sheets = [
        (-17, 4, -34, 9, 14, 0.2), (-16.5, 9, -44, 20, 12, 0.5), (-15.5, 14, -37, 31, 11, 0.9), (-10, 16, -21, 39, 9, 1.3), (-3, 16.6, -5, 42, 8, 1.6),
        (4, 16.4, 11, 40, 8, 1.4), (11, 16, 25, 36, 9, 1.1), (15.5, 13, 40, 28, 11, 0.8), (16.5, 8, 45, 17, 12, 0.5), (17, 3.5, 35, 7, 14, 0.2),
    ]
    for s0, y0, s1, y1, wide, up in sheets:
        dx, dy = s1 - s0, y1 - y0
        q = math.hypot(dx, dy)
        nx, ny = -dy / q, dx / q
        rows = []
        for i in range(11):
            t = i / 10
            # Out over the crowd, then curling back over itself.
            a = t * 2.5
            along, out = q * (0.98 * math.sin(a * 0.75)), 1.5 + 11 * t * (1.25 - t) * 1.6 - (3.5 * (t - 0.75) if t > 0.75 else 0)
            row = []
            for j in range(7):
                e = (j / 6 - 0.5) * wide * (0.55 + 0.6 * math.sin(t * 2.4))
                bow = 1.6 * (1 - (2 * j / 6 - 1) ** 2)
                row.append(F(s0 + dx / q * along + nx * e, max(0.4, y0 + dy / q * along + ny * e), out + bow))
            rows.append(row)
        k.grid(steel, rows, False, 60)
    # The trellis: arches of pipe both ways over the lawn, carrying the speakers.
    A, B, top = 48, 96, 18.5
    over = lambda x, z: top * max(0.0, 1 - (x / A) ** 2) ** 0.42 * (1 - 0.16 * ((z - 60) / 52) ** 2)  # noqa: E731
    for lean in (-1, 1):
        for c in range(-6, 7):
            pts = []
            for i in range(17):
                x = mix(-A, A, i / 16)
                z = 62 + c * 13 + lean * x * 0.42
                if 14 <= z <= 14 + B:
                    pts.append((x, over(x, z), z))
            if len(pts) > 2:
                k.pipe(pipe, pts, 0.26, 5, caps=False)
    for c in range(-2, 3):
        for z in range(24, 108, 20):
            k.box(dark, (0.9, 1.3, 0.7), (c * 14, over(c * 14, z) - 1.7, z))
    return k.node("pritzker-pavilion", 7.0, 0.55, 9)


def water_tower():
    # The little yellow castle that stood through the fire of 1871, all battlements and turrets, with a green cap.
    k = Kit()
    lime, trim, dark, copper = mat("ch_joliet", 0xD3C39A, 0.92), mat("ch_joliet2", 0xE2D6B4, 0.9), mat("ch_shade2", 0x4A4943, 0.95), mat("ch_copper", 0x6E9C8A, 0.6, 0.1)

    def teeth(pts, y, w=0.55, h=0.8, step=1.15):
        for F, half in sides(pts):
            n = max(2, round(2 * half / step))
            for i in range(n):
                k.box(trim, (w, h, 0.45), (mix(-half, half, (i + 0.5) / n), y, -0.1), F)
            strip(k, trim, F, -half - 0.2, half + 0.2, y - 0.6, y, 0.28, -0.3)

    def turret(x, z, y0, y1, r):
        k.turned(lime, [(r, y0), (r, y1 - 0.9), (r * 1.25, y1 - 0.5), (r * 1.25, y1)], 8, (x, 0, z), turn=TAU / 16)
        for i in range(8):
            t = TAU * i / 8
            k.box(trim, (r * 0.42, 0.7, r * 0.42), (x + math.cos(t) * r * 1.1, y1, z + math.sin(t) * r * 1.1))
        k.turned(trim, [(r * 0.8, y1), (r * 0.3, y1 + 1.6), (0.05, y1 + 2.6)], 8, (x, 0, z))
    for a, y0, y1, r in ((6.9, 0, 8.4, 0.85), (5.6, 8.4, 14.6, 0.7), (4.1, 14.6, 20, 0.55)):
        sq = oblong(-a, a, -a, a)
        plain(k, lime, sq, y0, y1, trim)
        teeth(sq, y1)
        for ax, az in SIDES:
            F = facing(ax * a, az * a, ax, az)
            openings(k, dark, F, [(s * a, 0.9) for s in (-0.55, 0.55)] if a > 5 else [(0, 1.0)], y0 + 2.6, y1 - 2.2)
            for s in (-0.55, 0.55) if a > 5 else (0,):
                strip(k, trim, F, s * a - 0.8, s * a + 0.8, y1 - 2.2, y1 - 1.8, 0.25, 0, True)
        for sx in (-1, 1):
            for sz in (-1, 1):
                turret(sx * a, sz * a, y0, y1 + 1.6, r)
    F = facing(-6.9, 0, -1, 0)
    for ax, az in SIDES:
        G = facing(ax * 6.9, az * 6.9, ax, az)
        k.box(trim, (3.6, 6.6, 0.7), (0, 0, 0.2), G)
        round_head(k, dark, G, 0, 1.0, 0.4, 3.0, 0.58, 8, lime, 0.35, 0.8)
    # The shaft round the standpipe, and its cap.
    k.turned(lime, [(2.6, 20), (2.35, 41), (3.0, 42.2), (3.0, 43)], 8, turn=TAU / 16)
    for y in (26, 32, 38):
        k.turned(trim, [(2.5, y), (2.75, y + 0.1), (2.75, y + 0.4), (2.5, y + 0.5)], 8, turn=TAU / 16)
        for i in range(8):
            t = TAU * i / 8
            openings(k, dark, facing(math.cos(t) * 2.32, math.sin(t) * 2.32, math.cos(t), math.sin(t)), [(0, 0.45)], y - 3.6, y - 1.4, 0.08)
    for i in range(8):
        t = TAU * i / 8
        k.box(trim, (0.8, 0.9, 0.8), (math.cos(t) * 2.8, 43, math.sin(t) * 2.8))
    k.turned(lime, [(2.0, 43), (2.0, 46.5), (2.4, 46.9), (2.4, 47.3)], 8, turn=TAU / 16)
    k.turned(copper, [(2.3, 47.3), (2.2, 48.6), (1.6, 50.2), (0.7, 51.3), (0.35, 51.8), (0.35, 53), (0.05, 55)], 12)
    return k.node("chicago-water-tower", 5.0, 0.42, 12)




def wrigley_field():
    # The friendly confines, 1914: a green steel grandstand bent round home plate, ivy on the outfield wall, a scoreboard worked by hand, and a red marquee at the corner.
    k = Kit()
    green, cream, grey = mat("ch_wfgreen", 0x2F5A44, 0.7), mat("ch_wfcream", 0xE4DFD0, 0.8), mat("ch_concrete", 0xB3AFA5, 0.95)
    seats, roof, grass, dirt = mat("ch_wfseats", 0x2C5547, 0.8), mat("ch_wfroof", 0x8F9995, 0.8), mat("ch_turf", 0x4F8A3C, 1.0), mat("ch_dirt", 0xB07F55, 1.0)
    ivy, line, dark, red = mat("ch_ivy", 0x3E6B2C, 1.0), mat("ch_line", 0xF1F1EC, 0.9), mat("ch_shade", 0x2B2B2A, 0.95), mat("ch_marqred", 0xB3221E, 0.45)
    # ( Home is at the south-west: x east, z south. ) Round the stands from left field's corner to right field's.
    path = [(-88, -62), (-89, -45), (-90, -28), (-91, -10), (-90, 8), (-88, 28), (-85, 46), (-79, 61), (-69, 73), (-56, 82), (-42, 88), (-26, 90), (-8, 90), (10, 89), (28, 84), (46, 77), (64, 70), (80, 63)]
    path = path[::-1]
    # Outside: a wall of cream panels in green steel.
    swept(k, cream, path, [(0, 0), (0, 13)], angle=60)
    for i, F_h in enumerate(sides(path, False)):
        F, h = F_h
        for y0, y1 in ((0, 0.8), (5.4, 6.2), (10.2, 11), (13, 14)):
            strip(k, green, F, -h, h, y0, y1, 0.3)
        n = max(1, round(h / 3))
        for j in range(n):
            s = mix(-h, h, (j + 0.5) / n)
            upright(k, green, F, s, 0, 21.5, 0.5, 0.5)
            openings(k, dark, F, [(s + h / n * 0.98, 2 * h / n - 1.4)], 0.8, 4.4, 0.08)
            openings(k, dark, F, [(s + h / n * 0.98, 2 * h / n - 1.6)], 7, 9.4, 0.08)
    swept(k, seats, path, [(43, 1.2), (12, 10.2)], angle=40)
    swept(k, grey, path, [(43, 0), (43, 1.4)], angle=40)
    swept(k, seats, path, [(22, 12.6), (3, 21.2)], angle=40)
    swept(k, grey, path, [(22, 11.6), (22, 12.7)], angle=40)
    swept(k, green, path, [(22.2, 11.6), (3, 20.4), (0.2, 14)], angle=40)
    swept(k, roof, path, [(23, 25.2), (-1.5, 23.6)], angle=40)
    swept(k, green, path, [(23, 24.0), (23.1, 25.3)], angle=40)
    swept(k, green, path, [(-1.5, 22.8), (-1.6, 23.7)], angle=40)
    swept(k, line, path, [(23.2, 25.3), (23.2, 25.7)], angle=40)
    for x, z in path[1:-1]:
        q = math.hypot(x, z)
        k.pipe(green, [(x * (1 - 21 / q), 12, z * (1 - 21 / q)), (x * (1 - 21 / q), 24.4, z * (1 - 21 / q))], 0.22, 5)
    # The field.
    cover(k, grass, [(-58, -80), (-52, 38), (-40, 52), (30, 48), (76, 40), (78, -20), (62, -62), (20, -80)], 0.25)
    home, deg = (-42, 42), math.pi / 180
    at = lambda r, a: (home[0] + r * math.cos(a * deg), home[1] - r * math.sin(a * deg))  # noqa: E731
    cover(k, dirt, [at(4, 0), at(29, 0), *[at(29 + 14 * math.sin(math.pi * i / 10), 90 * i / 10) for i in range(11)], at(4, 90)], 0.29)
    cover(k, grass, [at(5.5, 45), at(24, 12), at(24.5 * 1.36, 45), at(24, 78)], 0.32)
    k.turned(dirt, [(5.5, 0.3), (0, 0.32)], 16, (*[home[0]], 0, home[1]))
    k.turned(dirt, [(2.8, 0.33), (1.2, 0.6), (0, 0.62)], 12, (at(18.4, 45)[0], 0, at(18.4, 45)[1]))
    for a in (0, 90):
        p, q = at(1, a), at(108, a)
        k.pipe(line, [(p[0], 0.33, p[1]), (q[0], 0.33, q[1])], 0.09, 4)
        k.box(line, (0.5, 0.12, 0.5), (at(27.4, a)[0], 0.32, at(27.4, a)[1]))
    k.box(line, (0.5, 0.12, 0.5), (at(38.8, 45)[0], 0.32, at(38.8, 45)[1]))
    # The outfield wall in its ivy, and the bleachers over it.
    wall_ = [at(108, 1), at(110, 12), at(113, 24), at(118, 36), at(122, 45), at(119, 54), at(114, 66), at(110, 78), at(108, 89)]
    k.grid(ivy, [[(x, y, z) for x, z in wall_] for y in (0.2, 3.5)], angle=60)
    back = [(94, 41), (95, 22), (95, 0), (95, -28), (91, -72), (70, -91), (28, -93), (-12, -93), (-44, -93)]
    k.grid(seats, [[(x, 3.5, z) for x, z in wall_], [(x, 11.5, z) for x, z in back]], angle=60)
    k.grid(cream, [[(x, y, z) for x, z in back] for y in (0, 12.4)], angle=60)
    for y in (0.2, 5, 11.6):
        k.pipe(green, [(x, y, z) for x, z in back], 0.35, 4, caps=False)
    # The scoreboard over centre field, its clock, its flags.
    x, z, t = 82, -82, math.atan2(home[1] + 82, home[0] - 82)
    n = (math.cos(t), math.sin(t))
    F = facing(x, z, *n)
    k.box(green, (23, 8.5, 2.6), (0, 14.5, -1.3), F)
    for s in (-8, 0, 8):
        k.box(green, (0.8, 14.5, 0.8), (s, 0, -1.6), F)
    for row in range(6):
        for s in (-6.2, 6.2):
            k.box(dark, (9.6, 0.9, 0.1), (s, 15.2 + row * 1.2, 0.04), F)
            for i in range(9):
                if (row * 5 + i * 3) % 4:
                    k.box(line, (0.45, 0.6, 0.06), (s + (i - 4) * 1.0, 15.35 + row * 1.2, 0.12), F)
    k.turned(green, [(2.1, 0), (2.1, 0.01)], 4, F(0, 24.6, -1))
    ring = [F(math.cos(TAU * i / 20) * 1.8, 24.9 + math.sin(TAU * i / 20) * 1.8, 0.05) for i in range(20)]
    k.poly(line, *ring)
    k.box(green, (4.2, 4.2, 1.2), (0, 22.8, -0.7), F)
    for a in (0.3, 2.0):
        k.pipe(dark, [F(0, 24.9, 0.14), F(math.cos(a) * 1.3, 24.9 + math.sin(a) * 1.3, 0.14)], 0.09, 4)
    k.pipe(line, [F(0, 27, -1.3), F(0, 37, -1.3)], 0.13, 5)
    # Lights on the roof.
    glow = lamp("flood", 0xFFFBEA, 0.7)
    for i in (2, 5, 8, 11, 14):
        px, pz = path[i]
        q = math.hypot(px, pz)
        G = facing(px * 0.92, pz * 0.92, -px / q, -pz / q)
        for s in (-4, 4):
            k.pipe(green, [G(s, 24, 0), G(s, 32, 0)], 0.25, 4)
        k.box(green, (12, 5, 0.6), (0, 32, 0), G)
        k.poly(glow, G(-5.7, 32.3, 0.34), G(5.7, 32.3, 0.34), G(5.7, 36.7, 0.34), G(-5.7, 36.7, 0.34))
    # The marquee at the corner: fan-shaped, red, white letters.
    t = math.atan2(81, -62)
    F = facing(-66, 79, math.cos(t), math.sin(t))
    k.box(cream, (22, 14, 5), (0, 0, -2.2), F)
    k.box(red, (12.5, 6.4, 1.3), (0, 6.2, 1.6), F)
    k.box(line, (12.9, 0.25, 1.5), (0, 6.0, 1.6), F)
    k.box(line, (12.9, 0.25, 1.5), (0, 12.6, 1.6), F)
    k.box(red, (7, 1.3, 1.3), (0, 12.8, 1.6), F, 0.7)
    white = lamp("letters", 0xFFF3D6, 1.2)
    G = facing(*[F(0, 0, 2.27)[i] for i in (0, 2)], *F.n)
    board(k, white, G, "THE HOME OF", 0, 11.6, 0.8, 0.03, 0.14)
    board(k, white, G, "CHICAGO", 0, 10.0, 1.35, 0.03, 0.26)
    board(k, white, G, "BASEBALL", 0, 8.3, 1.2, 0.03, 0.23)
    k.poly(lamp("board", 0xF6B93B, 0.8), G(-5.6, 6.5, 0.03), G(5.6, 6.5, 0.03), G(5.6, 7.4, 0.03), G(-5.6, 7.4, 0.03))
    openings(k, dark, facing(*[F(0, 0, 0.3)[i] for i in (0, 2)], *F.n), [((i - 2) * 3.8, 2.8) for i in range(5)], 0, 4, 0.05)
    return k.node("wrigley-field", 9.0, 0.5, 8)


def aqua_tower():
    # Eighty-two floors of glass behind white balconies, no two the same, that ripple over it like water.
    k = Kit()
    white, pane, pool, roof = mat("ch_slab", 0xE6E6E2, 0.7), glass(0x4F7F90), mat("ch_pond", 0x4C7A86, 0.1, 0.2), gravel()
    x0, x1, z0, z1 = -46.5, 7.5, -36, -6.8
    curtain(k, white, pane, oblong(x0, x1, z0, z1), 18, 258, 6, 3.2, 0, 0, 0.16, 0.12, roof, 0)
    edge = []
    for (ax, az), (bx, bz), out in (((x0, z0), (x1, z0), (0, -1)), ((x1, z0), (x1, z1), (1, 0)), ((x1, z1), (x0, z1), (0, 1)), ((x0, z1), (x0, z0), (-1, 0))):
        n = 18 if out[1] else 9
        for i in range(n):
            t = i / n
            edge.append((mix(ax, bx, t), mix(az, bz, t), *out, 0 if i else 1))
    for f in range(79):
        y = 18 + f * 3.04
        pts = []
        for i, (x, z, ox, oz, corner) in enumerate(edge):
            u = x * 0.115 + z * 0.15 + (2.1 if oz > 0 else 0) + (4.0 if ox > 0 else 0)
            w = math.sin(u + y * 0.021) + 0.8 * math.sin(u * 0.62 - y * 0.034 + 1.3) + 0.5 * math.sin(u * 1.7 + y * 0.055)
            d = 0.35 + 1.65 * max(0.0, 0.42 + 0.5 * w)
            if corner:
                px, pz, qx, qz = *edge[i - 1][2:4], ox, oz
                pts.append((x + (px + qx) * d * 0.8, z + (pz + qz) * d * 0.8))
            else:
                pts.append((x + ox * d, z + oz * d))
        base = [(x, z) for x, z, *_ in edge]
        loft(k, white, [(base, y), (pts, y), (pts, y + 0.28), (base, y + 0.28)], 60)
    plain(k, white, oblong(x0 + 8, x1 - 8, z0 + 5, z1 - 5), 258, 263, roof, 0.6)
    pod = [(49, -47.5), (49, 47.5), (-49, 47.5), (-48.5, -32.5), (-45.5, -40.5), (-40, -45), (-30, -46.5), (9, -38.5), (19, -47)]
    curtain(k, white, pane, pod, 0, 16, 4, 4.4, 0.34, 0.4, 0.4, 0.4, mat("ch_garden", 0x6C8050, 1.0), 1.2)
    k.ball(pool, 9, (28, 16.05, 14), (1.2, 0.01, 0.7), 20, 4)
    return k.node("aqua-tower", 9.0, 0.5, 8)


def wabash_tower():
    # The tall silver tower on the river's bend: rounded ends, brushed steel fins, stepping back at the heights of its older neighbours, a mast on top.
    k = Kit()
    steel, pane, roof = mat("ch_riversteel", 0xBFC7CC, 0.25, 0.75), glass(0x7FA0B2), mat("ch_silver", 0xB9BEC0, 0.4, 0.4)
    # ( +x runs up the river. )
    a = [(-35, -19), (-32.5, -21.5), (43, -21.5), (50, -18), (53, -13.5), (54, -8), (53, -4), (42, 9), (42.5, 11), (32.5, 21.5), (-45, 21), (-50, 19), (-54, 11.5), (-54, 6), (-52, 2), (-43, -8)]
    b = [(-35, 4), (-25, -7.5), (-17, -18), (1, -18), (9, -21.5), (24.5, -20), (30.5, -17.5), (36, -8.5), (35, -4), (24, 8.5), (16, 20), (-45, 21), (-50, 19), (-54, 11.5), (-54, 6), (-46, 4)]
    c = [(-27, 18.5), (-33.5, 14.5), (-36, 9), (-35, 4), (-25, -7.5), (-17, -17.5), (1, -18), (11.5, -20), (24.5, -20), (30.5, -17.5), (36, -8.5), (35, -4), (24, 8.5), (16, 18.5)]
    d = [(-27, 18.5), (-33.5, 14.5), (-36, 9), (-35, 4), (-25, -7.5), (-17, -17.5), (1, -18), (11.5, -16.5), (15, -11.5), (16.5, -5.5), (13.5, 0.5), (6.5, 7.5), (-1.5, 18.5)]
    e = [(12.5, -0.5), (6, 2.5), (-8, 2.5), (-11.5, -2), (-10.5, -4.5), (-0.5, -15), (3.5, -17), (9, -16), (13, -12.5), (14.5, -7)]
    for pts, y0, y1 in ((a, 0, 65), (b, 65, 135), (c, 135, 200), (d, 200, 340), (e, 340, 357)):
        curtain(k, steel, pane, pts, y0, y1, 3.9, 2.4, 0.2, 0.22, 0.14, 0.45, roof, 1.6)
    k.turned(steel, [(3.4, 357), (3.0, 366), (1.4, 372), (1.1, 400), (0.4, 415), (0.05, 423)], 12, (2, 0, -7))
    return k.node("wabash-tower", 12.0, 0.55, 8)


def carbide_building():
    # Black granite, dark green terracotta and real gold leaf, 1929: said to be a champagne bottle in its foil.
    k = Kit()
    green, black, gold, pane, roof = mat("ch_carbide", 0x2D4A3E, 0.55), mat("ch_blackgran", 0x24262A, 0.3), mat("ch_goldleaf", 0xD6A63C, 0.3, 0.75), glass(0x3E4A48), gravel()
    base = [(-19, -23), (19.5, -22.5), (19.5, 23), (-19, 23)]
    curtain(k, black, pane, base, 0, 12, 5.8, 3.6, 0.24, 0.3, 1.2, 0.5, roof, 0.8)
    curtain(k, green, pane, base, 12, 92, 3.7, 2.7, 0.36, 0.2, 1.1, 0.5, roof, 1.0)
    shaft = oblong(-14, 14, -15, 15)
    curtain(k, green, pane, shaft, 92, 137, 3.7, 2.7, 0.36, 0.2, 1.2, 0.5, roof, 1.0)
    curtain(k, green, pane, scaled(shaft, 0.74), 137, 148, 3.7, 2.6, 0.3, 0.2, 1.2, 0.5, gold, 1.0)
    curtain(k, gold, pane, scaled(shaft, 0.46), 148, 153, 5, 2.4, 0.3, 0.2, 0.9, 0.4, gold, 0.6)
    pyramid(k, gold, scaled(shaft, 0.4), 153, 156, None, 0.3)
    for pts, y in ((base, 92), (shaft, 137), (scaled(shaft, 0.74), 148)):
        for F, h in sides(pts):
            strip(k, gold, F, -h, h, y - 2.2, y - 0.8, 0.75)
            for i in range(round(h / 2.7) * 2 + 1):
                s = mix(-h, h, i / (round(h / 2.7) * 2))
                k.box(gold, (0.7, 3.0, 0.5), (s, y - 1, 0.4), F, 0.4)
    F = facing(-19.2, 0, -1, 0)
    k.box(black, (9, 14, 1), (0, 0, 0.3), F)
    k.box(gold, (6.4, 11, 0.4), (0, 0, 0.8), F)
    openings(k, pane, F, [(0, 5.4)], 0, 10, 1.05)
    return k.node("carbide-building", 8.0, 0.45, 10)


def aon_center():
    # A plain white shaft of 1973, granite now, that goes straight up for eighty-three floors with its corners notched.
    k = Kit()
    white, pane = mat("ch_aon", 0xD9D8D2, 0.75), glass(0x3E474C)
    plan = [(-29, 21.5), (-29, -21.5), (-24, -24), (-21, -29.5), (21, -29.5), (24, -24), (29, -21.5), (29, 21.5), (24, 24), (21, 29.5), (-21, 29.5), (-24, 24)]
    for F, h in sides(plan):
        k.grid(pane if h > 10 else white, [[F(-h, y), F(h, y)] for y in (0, 12, 346)], angle=20)
        if h < 10:
            continue
        n = 14
        for i in range(n + 1):
            upright(k, white, F, mix(-h, h, i / n), 0 if i % 2 == 0 else 10, 347, 1.75, 1.0)
        for f in range(84):
            y = 10 + f * 4.0
            strip(k, white, F, -h, h, y, y + 1.5, 0.35)
        for y, t in ((106, 5), (232, 5), (336, 11)):
            k.poly(mat("ch_louvre", 0x30333A, 0.8), F(-h, y, 0.45), F(h, y, 0.45), F(h, y + t, 0.45), F(-h, y + t, 0.45))
    cover(k, white, plan, 346)
    return k.node("aon-center", 12.0, 0.55, 8)


def two_prudential():
    # The tower with the diamond top, 1990: grey and red granite, chevrons stacked up its two faces to a spire.
    k = Kit()
    grey, red, pane = mat("ch_pru", 0x8E8C8D, 0.6), mat("ch_pru2", 0x7A5A52, 0.6), glass(0x44535C)
    curtain(k, grey, pane, oblong(-20.5, 20.5, -28, 28), 0, 190, 3.95, 3.0, 0.32, 0.18, 0.7, 0.35, None, 0.6)
    for ax in (-1, 1):
        F = facing(ax * 20.5, 0, ax, 0)
        for s in (-17, -9, 9, 17):
            upright(k, red, F, s, 0, 190, 1.0, 0.9)
    # Each step up narrows along the long side, ending in a gable.
    y, half = 190, 24
    for i in range(5):
        h2, a = half - 4.4, 20.5 - i * 2.4
        curtain(k, grey, pane, oblong(-a, a, -half, half), y, y + 9, 4.5, 3.0, 0.3, 0.18, 0.7, 0.35, None, 0)
        for ax in (-1, 1):
            F = facing(ax * a, 0, ax, 0)
            k.poly(pane, F(-half, y + 9), F(half, y + 9), F(0, y + 9 + half * 0.9))
            for s in (-1, 1):
                k.grid(red, [[F(s * half, y + 9 + o, d), F(0, y + 9 + half * 0.9 + o, d)] for o, d in ((-0.9, 0), (-0.9, 0.5), (0.9, 0.5), (0.9, -a))], angle=20)
        y, half = y + 9, h2
    pyramid(k, grey, oblong(-9, 9, -6, 6), y, y + 26)
    k.pipe(mat("ch_mast", 0xE9E9E6, 0.6), [(0, y + 10, 0), (0, 303, 0)], [0.9, 0.12], 6)
    return k.node("two-prudential", 11.0, 0.5, 8)


def harold_library():
    # The Harold Washington Library, 1991: granite and red brick with arches five floors high, and a green roof of leaves with an owl at every corner.
    k = Kit()
    brick, granite, trim, pane, dark = mat("ch_libbrick", 0x9A4B3C, 0.9), mat("ch_libgran", 0x8D7F78, 0.85), mat("ch_libtrim", 0xC4AD98, 0.85), glass(0x4C5C5F), mat("ch_shade", 0x2B2B2A, 0.95)
    green, roof = mat("ch_owlgreen", 0x4E8E7E, 0.55, 0.15), mat("ch_libroof", 0x5E8F84, 0.6, 0.1)
    plan = oblong(-31, 31, -54, 54)
    plain(k, granite, scaled(plan, 1.012), 0, 13, trim, 0.8, trim)
    plain(k, brick, plan, 13, 41, roof)
    for F, h in sides(plan):
        n = 5 if h > 40 else 3
        w = 2 * h * 0.92 / n
        for y in (2.5, 5.5, 8.5):
            strip(k, granite, F, -h - 0.6, h + 0.6, y, y + 1.9, 1.0)
        for i in range(n):
            s = (i - (n - 1) / 2) * w
            round_head(k, pane, F, s, w * 0.3, 15, 31, 0.06, 12, trim, 1.0, 0.9)
            for q in (-0.15, 0, 0.15):
                k.box(green, (0.35, 21, 0.3), (s + q * w, 15, 0.12), F)
            for j in range(5):
                k.box(green, (w * 0.6, 0.6, 0.3), (s, 18.5 + j * 3.2, 0.12), F)
            openings(k, lamp("lobby", 0xFFDFA8, 0.5), F, [(s, w * 0.4)], 0.6, 5.0, 1.1)
        for i in range(n + 1):
            s = (i - n / 2) * w
            k.box(brick, (3.0, 26, 1.0), (s, 13, 0.4), F)
            k.turned(trim, [(1.5, 0), (1.5, 0.01)], 4, F(s, 36.4, 0.9))
        k.cornice(trim, F, -h - 1.4, h + 1.4, [(0, 38.4), (1.2, 39.4), (1.6, 40), (1.6, 41.2), (0, 41.2)])
        # The green gable over each side, and leaves along the eaves.
        g = h * 0.62
        k.box(pane, (2 * g, 8, 0.4), (0, 41.2, -2.4), F)
        for i in range(9):
            k.box(green, (0.6, 8, 0.7), (mix(-g, g, i / 8), 41.2, -2), F)
        pediment(k, green, F, -g - 2, g + 2, 49.2, g * 0.24, -12, -1.4, mat("ch_libroof", 0x5E8F84, 0.6, 0.1))
        k.turned(green, [(0.3, 0), (2.2, 2.4), (2.9, 5), (1.6, 6), (0.1, 6.6)], 9, F(0, 49.4 + g * 0.24, -2))
        for i in range(round(h / 1.6)):
            k.box(green, (1.1, 2.0, 0.4), (mix(-h, h, (i + 0.5) / round(h / 1.6)), 41.2, 1.0), F, 0.2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 30, sz * 53
            k.box(trim, (4.6, 3, 4.6), (x, 41.2, z))
            k.turned(green, [(1.8, 44.2), (2.3, 46.5), (2.1, 48.6), (1.7, 49.6), (1.9, 50.8), (1.2, 52), (0.1, 52.4)], 10, (x, 0, z))
            t = math.atan2(sz, sx)
            for e in (-0.75, 0.75):
                a = t + e
                k.pipe(green, [(x + math.cos(a) * 1.6, 48.5, z + math.sin(a) * 1.6), (x + math.cos(a + e) * 4.6, 51.5, z + math.sin(a + e) * 4.6), (x + math.cos(a + e) * 5.6, 47.5, z + math.sin(a + e) * 5.6)], [0.9, 0.7, 0.2], 6, squash=0.4)
                k.box(green, (0.5, 1.3, 0.5), (x + math.cos(t + e * 0.7) * 1.2, 51.6, z + math.sin(t + e * 0.7) * 1.2), None, 0.1)
    return k.node("harold-washington-library", 8.0, 0.45, 10)


def wacker_333():
    # The green glass curve that follows the river's bend, 1983, and gives its colour back.
    k = Kit()
    bar, pane, green, grey = mat("ch_wackbar", 0x6F9A8C, 0.3, 0.5), glass(0x4E9080), mat("ch_marblegreen", 0x3E5A4C, 0.5), mat("ch_wackgran", 0x9A9C98, 0.8)
    # ( Its curve is toward -z?: the river's to the north-west. ) The plan's long flat side is the city's.
    curve = [(-47, -8.5), (-40, -11.5), (-33, -14.5), (-21.5, -17.5), (-13, -19.5), (0.5, -20), (12.5, -19), (21.5, -17.5), (30, -15), (47, -8)]
    plan = curve + [(19, 20), (-19.5, 20)]
    for i, (F, h) in enumerate(sides(scaled(plan, 0.985))):
        for j in range(8):
            strip(k, green if j % 2 else grey, F, -h, h, j * 1.5, j * 1.5 + 1.5, 0.05 + 0.1 * (j % 2))
        strip(k, grey, F, -h, h, 12, 16, 1.0)
        openings(k, mat("ch_shade", 0x2B2B2A, 0.95), F, [(0, h * 1.1)], 4, 11.5, 0.25)
    curtain(k, bar, pane, plan, 16, 143, 3.85, 1.6, 0.1, 0.1, 0.1, 0.14, grey, 0.5)
    cover(k, grey, plan, 143)
    return k.node("wacker-333", 11.0, 0.6, 8)


def navy_pier_wheel():
    # The Centennial Wheel on Navy Pier, two hundred feet high, its blue cabins on a white rim.
    k = Kit()
    white, cab, pane, lit = mat("ch_white", 0xEDEEEC, 0.5, 0.2), mat("ch_cab", 0x2F5FA6, 0.4, 0.1), glass(0x3F6072), lamp("wheel", 0x9FD0FF, 1.1)
    c, r = 32.5, 26.5
    n = 42
    for s in (-1, 1):
        for x in (-13, 13):
            k.pipe(white, [(x, 1.0, s * 8), (0, c, s * 2.4)], 0.85, 8, 0.6)
        rim = [(math.cos(TAU * i / 84) * r, c + math.sin(TAU * i / 84) * r, s * 1.5) for i in range(85)]
        k.pipe(white, rim, 0.28, 5, caps=False)
        k.pipe(lit, [(x * 0.985, c + (y - c) * 0.985, z * 1.15) for x, y, z in rim], 0.08, 4, caps=False)
        for i in range(n // 2):
            t = TAU * i / (n // 2)
            k.pipe(white, [(0, c, s * 1.3), (math.cos(t) * r, c + math.sin(t) * r, s * 1.5)], 0.09, 3, caps=False)
    k.pipe(white, [(0, c, -3.4), (0, c, 3.4)], 1.2, 14)
    for i in range(n):
        t = TAU * i / n
        x, y = math.cos(t) * (r + 1.8), c + math.sin(t) * (r + 1.8)
        k.pipe(white, [(math.cos(t) * r, c + math.sin(t) * r, -1.5), (math.cos(t) * r, c + math.sin(t) * r, 1.5)], 0.13, 4, caps=False)
        k.box(cab, (1.9, 0.9, 2.5), (x, y - 1.3, 0))
        k.box(pane, (1.8, 1.2, 2.4), (x, y - 0.4, 0))
        k.box(cab, (2.0, 0.25, 2.6), (x, y + 0.8, 0))
    k.box(mat("ch_deck", 0xA9A399, 0.9), (34, 1.0, 20), (0, 0, 0))
    k.box(white, (6, 3.4, 4), (10, 1.0, 7))
    return k.node("navy-pier-wheel", 6.0, 0.55, 8)


def buckingham_fountain():
    # Pink Georgia marble in Grant Park, 1927: three basins like a wedding cake, four pairs of sea-horses, a jet that goes up as high as a house of fifteen floors.
    k = Kit()
    pink, water, foam, green = mat("ch_pink", 0xD9B7A6, 0.75), mat("ch_pond", 0x6FA3AE, 0.08, 0.2), mat("ch_foam", 0xF4FAFB, 0.6, 0, 0xE8F4F6, 0.25), mat("ch_horse", 0x5D8D7C, 0.55, 0.3)
    k.turned(pink, [(43.5, 0), (43.5, 1.0), (43.1, 1.2), (42.2, 1.2), (42, 0.5)], 64)
    k.turned(water, [(42.1, 0.75), (0, 0.76)], 64)
    for r, y, h in ((15.7, 0.7, 2.6), (9.1, 3.3, 2.6), (3.7, 5.9, 2.2)):
        k.turned(pink, [(r * 0.78, y), (r * 0.8, y + h * 0.5), (r * 0.97, y + h * 0.86), (r, y + h), (r * 0.985, y + h + 0.25), (r * 0.93, y + h + 0.2), (r * 0.92, y + h - 0.1)], 40)
        k.turned(water, [(r * 0.93, y + h), (0, y + h + 0.02)], 40)
        for i in range(24):
            t = TAU * i / 24
            c, s = math.cos(t), math.sin(t)
            k.pipe(foam, [(c * r * q, y + h + u, s * r * q) for q, u in ((0.95, 0), (1.02, 0.1), (1.1, -h * 0.4), (1.13, -h * 0.95))], 0.14, 4)
    # The plume, and the arcs thrown in from the horses.
    k.turned(foam, [(0.9, 8), (0.55, 16), (0.7, 24), (1.2, 30), (1.5, 34), (1.1, 37), (0.2, 39)], 10)
    for i in range(12):
        t = TAU * i / 12
        c, s = math.cos(t), math.sin(t)
        k.pipe(foam, [(c * q, u, s * q) for q, u in ((2.4, 8.2), (2.7, 13), (3.4, 16), (4.4, 14), (5.4, 6.4))], [0.16, 0.2, 0.26, 0.3, 0.2], 4)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        for e in (-0.14, 0.14):
            c, s = math.cos(t + e), math.sin(t + e)
            k.pipe(green, [(c * 25, 0.6, s * 25), (c * 26.5, 1.6, s * 26.5), (c * 28, 2.6, s * 28), (c * 29.4, 4.2, s * 29.4)], [0.35, 0.8, 0.85, 0.55], 7)
            k.pipe(green, [(c * 29.2, 4.3, s * 29.2), (c * 30.6, 4.4, s * 30.6), (c * 31.2, 3.8, s * 31.2)], [0.55, 0.42, 0.26], 6)
            for j in (-0.03, 0.03):
                a, b = math.cos(t + e + j), math.sin(t + e + j)
                k.pipe(green, [(a * 28.6, 2.6, b * 28.6), (a * 30.6, 2.6, b * 30.6), (a * 31, 1.6, b * 31)], 0.2, 5)
            k.pipe(foam, [(c * q, u, s * q) for q, u in ((30.8, 4.2), (27, 8.5), (22, 9.6), (17, 7.4), (13.5, 3.6))], [0.1, 0.14, 0.2, 0.26, 0.3], 4)
    return k.node("buckingham-fountain", 5.0, 0.55, 10)


NAMES = {"water_tower": "chicago-water-tower", "harold_library": "harold-washington-library"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (
    willis_tower, hancock_tower, marina_city, tribune_tower, wrigley_building, merchandise_mart, board_of_trade, lake_point_tower, art_institute, field_museum, shedd_aquarium, adler_planetarium, soldier_field,
    chicago_theatre, cloud_gate, pritzker_pavilion, water_tower, wrigley_field, aqua_tower, wabash_tower, carbide_building, aon_center, two_prudential, harold_library, wacker_333, navy_pier_wheel, buckingham_fountain)}

if __name__ == "__main__":
    main(BUILD)
